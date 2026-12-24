// The tab "AI Direktor" of the Live editor: an AI that looks at the video. It gives marks and advice that is carried out with one key,
// finds a scene by words, and makes a short version of the strongest parts.
import { bestParts, keepOnly } from './best-parts.js';
import { useStep } from './live-order.js';
import { MARKS, MOVES } from './smart-moves.js';
import { lengthOf, locate, startOf, totalOf } from './timeline.js';

const $ = (id) => document.getElementById(id);
const make = (tag, className = '', text = '') => Object.assign(document.createElement(tag), { className, textContent: text });
const button = (text, className, click) => { const b = Object.assign(make('button', className, text), { type: 'button' }); b.addEventListener('click', click); return b; };
const TOOL = { light: 'repair/lift', colour: 'colour/auto', sharp: 'repair/sharp', push: 'camera/slowIn', punch: 'camera/crash', pull: 'camera/slowOut', blur: 'colour/blur', follow: 'camera/follow', slow: 'speed/lazy', fast: 'speed/brisk' };

// editor(); clock(s); work(text, job): one job at a time; tell(text); snapshot(): the way back; signal(); bare: pixels of a clip; ready(): the password; more: what the tools need; changed().
export function createSmart({ editor, clock, work, tell, snapshot, signal, bare, ready, ask, more, changed }) {
  let back = null;
  let advice = null; // { tips, frames }
  const keepWay = (undo) => { back = undo; $('smartBack').hidden = false; };
  $('smartBack').addEventListener('click', () => { if (signal()) return; back?.(); back = null; $('smartBack').hidden = true; tell('Naibalik ang dating edit.'); changed(); });

  // Numbered pictures spread over the video, at least one of every clip when there is room: { image, frames: [{ time, clip, from, to, thumb }] }.
  async function sheet(most, short) {
    const ed = editor();
    const total = totalOf(ed.clips);
    const n = Math.max(3, Math.min(most, Math.max(ed.clips.length, Math.round(total / 1.5))));
    const times = ed.clips.length > 1 && ed.clips.length <= n
      ? ed.clips.flatMap((c, i) => { const k = Math.max(1, Math.floor((n * lengthOf(c)) / total)); return Array.from({ length: k }, (_, j) => startOf(ed.clips, i) + (lengthOf(c) * (j + 0.5)) / k); }).slice(0, most)
      : Array.from({ length: n }, (_, i) => (total * (i + 0.5)) / n);
    const frames = [];
    const pictures = [];
    await ed.withPictures(async (mediaAt) => {
      for (const [i, time] of times.entries()) {
        signal()?.signal.throwIfAborted();
        tell(`Tinitingnan ang larawan ${i + 1} sa ${times.length}`);
        const { index } = locate(ed.clips, time);
        pictures.push(bare(await mediaAt(time), time, ed.clips[index], short));
        const start = startOf(ed.clips, index);
        frames.push({ time, clip: ed.clips[index].id, from: Math.max(start, i ? (times[i - 1] + time) / 2 : 0), to: Math.min(start + lengthOf(ed.clips[index]), i < times.length - 1 ? (times[i + 1] + time) / 2 : total) });
      }
    });
    const [w, h] = [pictures[0].width, pictures[0].height];
    const across = Math.ceil(Math.sqrt((times.length * h) / w * 1.2)) || 1;
    const page = Object.assign(document.createElement('canvas'), { width: across * w, height: Math.ceil(times.length / across) * h }).getContext('2d');
    const one = Object.assign(document.createElement('canvas'), { width: w, height: h });
    pictures.forEach((p, i) => {
      one.getContext('2d').putImageData(p, 0, 0);
      frames[i].thumb = one.toDataURL('image/jpeg', 0.7);
      const [x, y] = [(i % across) * w, Math.floor(i / across) * h];
      page.putImageData(p, x, y);
      page.fillStyle = '#000'; page.fillRect(x, y, 34, 26);
      page.fillStyle = '#fff'; page.font = '700 19px sans-serif'; page.fillText(String(i + 1), x + 6, y + 20);
    });
    return { image: page.canvas.toDataURL('image/jpeg', 0.78), frames };
  }

  /* ---------- the director ---------- */
  async function carryOut(tip, frames) {
    const ed = editor();
    const frame = frames[tip.frame - 1];
    const index = ed.clips.findIndex((c) => c.id === frame.clip);
    if (MOVES[tip.do].clip && index < 0) throw new Error('Wala na ang clip na ito.');
    if (TOOL[tip.do]) return (await useStep(ed, { name: TOOL[tip.do], clip: index + 1, second: 0, words: '', off: false }, { ...more(), signal: signal().signal, time: startOf(ed.clips, index) + 0.02, pick: () => {} })).text;
    if (tip.do === 'drop') {
      if (ed.clips.length < 2) throw new Error('Iisa lang ang clip, kaya hindi ito maaalis.');
      ed.setClips(ed.clips.filter((c) => c.id !== frame.clip), 0);
      return 'Inalis ang clip';
    }
    if (tip.do === 'music') { await ed.reviseNow([{ action: 'music', text: tip.mood, find: '', number: 0, from: 0, to: 0 }]); return `Musika: ${ed.music.name}`; }
    ed.set(tip.do === 'join' ? { transition: 'dissolve' } : { effect: tip.do });
    ed.commit();
    return MOVES[tip.do].name;
  }
  function rows() {
    $('smartTips').replaceChildren(...advice.tips.map((tip) => {
      const li = make('li');
      li.dataset.state = tip.state || '';
      const frame = advice.frames[tip.frame - 1];
      const see = button('', 'smart-see', () => { if (!signal()) { editor().player.pause(); editor().player.seek(Math.min(frame.time, totalOf(editor().clips) - 0.05)); } });
      see.style.backgroundImage = `url(${frame.thumb})`;
      see.setAttribute('aria-label', `Tingnan ang ${clock(frame.time)}`);
      const body = make('div');
      body.append(make('strong', '', MOVES[tip.do].name), make('span', '', tip.state === 'bad' ? tip.said : `${clock(frame.time)}. ${tip.why}`));
      const go = button(tip.state === 'done' ? 'Nagawa' : 'Gawin', '', () => run([tip]));
      go.disabled = tip.state === 'done';
      li.append(see, body, go);
      return li;
    }));
    const left = advice.tips.filter((t) => !t.state && !MOVES[t.do].ask);
    $('smartAll').hidden = left.length < 2;
    $('smartAll').textContent = `Gawin ang ${left.length} na payo`;
  }
  const run = (tips) => work('AI Direktor: inaayos ang video', async () => {
    const undo = snapshot();
    let done = 0;
    for (const tip of tips) {
      signal().signal.throwIfAborted();
      tell(`AI Direktor: ${MOVES[tip.do].name}`);
      try { tip.said = await carryOut(tip, advice.frames); tip.state = 'done'; done++; } catch (error) { if (error.name === 'AbortError') throw error; console.warn(error); tip.state = 'bad'; tip.said = error.message; }
    }
    if (done) keepWay(undo);
    rows();
    changed();
    tell(done ? `Nagawa ang ${done} payo. I-play para makita.` : tips[0].said);
  });
  $('smartAll').addEventListener('click', () => run(advice.tips.filter((t) => !t.state && !MOVES[t.do].ask)));
  $('smartGo').addEventListener('click', async () => {
    if (signal() || !await ready()) return;
    work('AI Direktor: pinapanood ang video', async () => {
      const ed = editor();
      const { image, frames } = await sheet(12, 180);
      tell('AI Direktor: nag-iisip ng payo');
      const answer = await ask({
        ask: 'direct', image, count: frames.length,
        facts: { seconds: totalOf(ed.clips), clips: ed.clips.length, captions: ed.captions.length > 0, music: Boolean(ed.music), shape: ed.value('aspect'), said: ed.captions.map((c) => c.map((w) => w.word).join(' ')).join(' ').slice(0, 1500) },
      }, signal().signal);
      advice = { tips: answer.tips, frames };
      $('smartMarks').replaceChildren(...MARKS.map(([id, name]) => {
        const box = make('div', answer.marks[id] >= 8 ? 'high' : answer.marks[id] <= 4 ? 'low' : '');
        const bar = make('i');
        bar.style.setProperty('--part', `${answer.marks[id] * 10}%`);
        box.append(make('b', '', answer.marks[id]), make('span', '', name), bar);
        return box;
      }));
      $('smartGood').textContent = answer.good;
      $('smartHooks').replaceChildren(...answer.hooks.map((text) => button(text, '', () => {
        const undo = snapshot();
        ed.put({ texts: [...ed.texts, { text, start: 0, end: Math.min(2.6, ed.player.duration), x: 50, y: 24, size: 10, color: '#ffffff', kind: 'big', enter: 'pop' }] });
        keepWay(undo);
        ed.player.seek(0.9);
        changed();
        tell('Nilagay sa simula ang pamagat.');
      })));
      $('smartHook').hidden = !answer.hooks.length;
      $('smartResult').hidden = false;
      rows();
      tell(answer.tips.length ? `May ${answer.tips.length} payo ang AI Direktor.` : 'Walang nakitang kailangang ayusin ang AI.');
    });
  });

  /* ---------- a scene by words ---------- */
  $('smartFind').addEventListener('submit', async (e) => {
    e.preventDefault();
    const text = $('smartWords').value.trim();
    if (!text) { tell('Isulat muna ang hinahanap, hal. nakangiti.'); $('smartWords').focus(); return; }
    if (signal() || !await ready()) return;
    work('Hinahanap sa video', async () => {
      const { image, frames } = await sheet(20, 130);
      tell('Hinahanap ng AI');
      const { frames: hits, say } = await ask({ ask: 'find', image, count: frames.length, text }, signal().signal);
      const ranges = [];
      for (const n of hits) { const f = frames[n - 1]; const last = ranges.at(-1); if (last && f.from - last.to < 0.05) last.to = f.to; else ranges.push({ from: f.from, to: f.to, time: f.time, thumb: f.thumb }); }
      const total = totalOf(editor().clips);
      const of = JSON.stringify(editor().clips.map((c) => [c.id, c.in, c.out, c.speed]));
      const cut = (keep, said) => work(said, async () => {
        const ed = editor();
        if (JSON.stringify(ed.clips.map((c) => [c.id, c.in, c.out, c.speed])) !== of) throw new Error('Nagbago na ang video mula noong naghanap. Hanapin ulit.');
        const undo = snapshot();
        ed.setClips(keepOnly(ed.clips, keep, ed.newId), 0);
        keepWay(undo);
        $('smartFound').replaceChildren();
        $('smartCuts').hidden = true;
        changed();
        tell(`Tapos na. ${clock(totalOf(ed.clips))} na lang ang video.`);
      });
      const rest = [];
      let at = 0;
      for (const r of ranges) { if (r.from - at > 0.06) rest.push([at, r.from]); at = r.to; }
      if (total - at > 0.06) rest.push([at, total]);
      $('smartFound').replaceChildren(...ranges.map((r) => { const b = button(`${clock(r.from)} hanggang ${clock(r.to)}`, '', () => { if (!signal()) editor().watch(r.from, r.to - r.from); }); b.style.backgroundImage = `url(${r.thumb})`; const li = make('li'); li.append(b); return li; }));
      $('smartCuts').hidden = !ranges.length || !rest.length;
      $('smartKeep').onclick = () => cut(ranges.map((r) => [r.from, r.to]), 'Itinitira ang nahanap');
      $('smartDrop').onclick = () => cut(rest, 'Inaalis ang nahanap');
      $('smartSaw').textContent = ranges.length ? say : `Walang nakitang "${text}" sa video. ${say}`;
      if (ranges.length) editor().player.seek(ranges[0].time);
      tell(ranges.length ? `Nahanap sa ${ranges.length} bahagi.` : 'Walang nahanap.');
    });
  });

  /* ---------- the strongest parts ---------- */
  for (const b of $('smartBest').querySelectorAll('button')) b.addEventListener('click', () => {
    const seconds = Number(b.value);
    const ed = editor();
    if (signal() || !ed) return;
    if (totalOf(ed.clips) <= seconds + 1) { tell(`${clock(totalOf(ed.clips))} lang ang video, kaya kasya na ito sa ${seconds} segundo.`); return; }
    work('Hinahanap ang pinakamagandang bahagi', async () => {
      const { keep } = await bestParts(ed, seconds, { bare, signal: signal().signal, tell: (part) => tell(`Sinusukat ang bawat bahagi: ${Math.round(part * 100)}%`) });
      const undo = snapshot();
      ed.setClips(keepOnly(ed.clips, keep, ed.newId), 0);
      keepWay(undo);
      changed();
      tell(`Naiwan ang ${keep.length} pinakamagandang bahagi, ${clock(totalOf(ed.clips))} ang haba. I-play para makita.`);
    });
  });
  return { forget() { advice = null; back = null; $('smartResult').hidden = $('smartBack').hidden = $('smartCuts').hidden = true; $('smartFound').replaceChildren(); $('smartSaw').textContent = ''; } };
}
