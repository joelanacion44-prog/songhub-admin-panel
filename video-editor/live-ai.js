// The tab "AI Direktor" of the Live editor: an AI that looks at the video. It gives marks and advice that is carried out with one key,
// finds a scene by words, and makes a short version of the strongest parts.
import { bestParts, keepOnly } from './best-parts.js';
import { carryOut, factsOf, MARKS, MOVES, sheetOf } from './director.js';
import { CUSTOM, customStyle, EDITS, loadCustom, saveCustom } from './edits.js';
import { applyEdit, EDIT_PARTS } from './style-edit.js';
import { totalOf } from './timeline.js';

const $ = (id) => document.getElementById(id);
const make = (tag, className = '', text = '') => Object.assign(document.createElement(tag), { className, textContent: text });
const button = (text, className, click) => { const b = Object.assign(make('button', className, text), { type: 'button' }); b.addEventListener('click', click); return b; };

// editor(); clock(s); work(text, job): one job at a time; tell(text); snapshot(): the way back; signal(); bare: pixels of a clip; ready(): the password; more: what the tools need; changed().
export function createSmart({ editor, clock, work, tell, snapshot, signal, bare, ready, ask, more, changed }) {
  let back = null;
  let advice = null; // { tips, frames }
  const keepWay = (undo) => { back = undo; $('smartBack').hidden = false; };
  $('smartBack').addEventListener('click', () => { if (signal()) return; back?.(); back = null; $('smartBack').hidden = true; tell('Naibalik ang dating edit.'); changed(); });

  const sheet = (most, short) => sheetOf(editor(), most, short, { bare, tell, signal: signal()?.signal });

  /* ---------- the director ---------- */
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
      try { tip.said = await carryOut(editor(), tip, advice.frames, { ...more(), signal: signal().signal }); tip.state = 'done'; done++; } catch (error) { if (error.name === 'AbortError') throw error; console.warn(error); tip.state = 'bad'; tip.said = error.message; }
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
        facts: factsOf(ed),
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
  /* ---------- a whole style ---------- */
  const parts = new Set(EDIT_PARTS.map(([id]) => id));
  $('editParts').append(...EDIT_PARTS.map(([id, name]) => {
    const input = Object.assign(make('input'), { type: 'checkbox', checked: true });
    input.addEventListener('change', () => { if (input.checked) parts.add(id); else parts.delete(id); });
    const label = make('label', 'check');
    label.append(input, name);
    return label;
  }));
  const strong = () => { $('editStrongNow').textContent = `${$('editStrong').value}%`; };
  $('editStrong').addEventListener('input', strong);
  strong();
  // Custom: every part by hand. The choices are the same as on the node Style editing.
  const own = { ...Object.fromEntries(CUSTOM.map(([n, , , first]) => [n, first])), ...loadCustom() };
  const ownBox = Object.assign(make('div', 'own-style'), { hidden: true });
  ownBox.append(...CUSTOM.map(([n, label, all]) => { const l = make('label', '', label); const s = make('select'); s.append(...all.map(([v, t]) => new Option(t, v))); s.value = own[n]; if (s.selectedIndex < 0) s.value = own[n] = CUSTOM.find(([x]) => x === n)[3]; s.dataset.own = n; s.addEventListener('change', () => { own[n] = s.value; saveCustom(own); }); l.append(s); return l; }));
  $('editStyles').after(ownBox);
  const styles = { auto: { name: 'Suriin muna, tapos i-edit', about: 'Titingnan ng AI kung nakakatawa, drama o iba pa, at doon ibabagay ang lahat' }, custom: { name: 'Custom', about: 'Ikaw ang pipili ng kamera, captions, kulay, musika at tunog' }, ...EDITS };
  let go = null;
  $('editStyles').append(...Object.entries(styles).map(([id, { name, about }]) => {
    const run = async () => {
      const ed = editor();
      if (signal() || !ed || (id === 'auto' && !await ready())) return;
      if (!parts.size) { tell('Pumili ng kahit isang bahagi.'); return; }
      work(`Style editing: ${name}`, async () => {
        const undo = snapshot();
        if (id === 'auto') { const { lookAndEdit } = await import('./smart-look.js'); const { say } = await lookAndEdit(ed, { ask, bare, strength: $('editStrong').value, tell, signal: signal().signal }); keepWay(undo); ed.player.seek(0); changed(); tell(say); return; }
        const did = await applyEdit(ed, id === 'custom' ? customStyle(own) : id, { parts, strength: $('editStrong').value, tell, signal: signal().signal });
        keepWay(undo);
        for (const other of $('editStyles').children) other.setAttribute('aria-pressed', other === b);
        ed.player.seek(0);
        changed();
        tell(`${name}: ${did.join(', ')}. I-play para makita.`);
      });
    };
    const b = button('', '', () => { if (id !== 'custom') { run(); return; } ownBox.hidden = !ownBox.hidden; b.setAttribute('aria-expanded', String(!ownBox.hidden)); if (!ownBox.hidden) ownBox.scrollIntoView({ block: 'nearest' }); });
    b.setAttribute('aria-pressed', false);
    if (id === 'custom') { b.setAttribute('aria-expanded', 'false'); go = button('Ilapat ang Custom', 'primary', run); }
    b.append(make('strong', '', name), make('small', '', about));
    return b;
  }));
  ownBox.append(go);
  return { forget() { advice = null; back = null; $('smartResult').hidden = $('smartBack').hidden = $('smartCuts').hidden = true; $('smartFound').replaceChildren(); $('smartSaw').textContent = ''; } };
}
