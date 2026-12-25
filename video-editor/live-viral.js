// The tab "Viral" of the Live editor: how well the video holds people, where it goes slack, and what helps, with one press.
import { loosen } from './live-board.js';
import { soundOf } from './plan.js';
import { cameraKeys, CTAS, putCta } from './style-edit.js';
import { calmDown, shorten, trimEnds } from './shorten.js';
import { roleOf, thrillSounds } from './thrill.js';
import { lengthOf, startOf, totalOf } from './timeline.js';
import { feelTest } from './feel-test.js';
import { bestWords, tongueOf } from './cover-cast.js';
import { wakeUp } from './hook-start.js';
import { openStrong } from './live-finish.js';
import { scoreOf, spotsIn } from './viral-score.js';

const $ = (id) => document.getElementById(id);
const make = (tag, className = '', text = '') => Object.assign(document.createElement(tag), { className, textContent: text });
const key = (text, act, className = '') => { const b = Object.assign(make('button', className, text), { type: 'button' }); b.addEventListener('click', () => act(b)); return b; };
const card = (name, ...inside) => { const s = make('section', 'smart-card'); s.append(make('h3', '', name), ...inside); return s; };
const clock = (s) => `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, '0')}`;
const HOOKS = ['Hindi siya tao', 'Huwag mong buksan!', 'May kasama siya', 'Bakit nawala siya?', 'Huli na ang lahat', 'Mali ang akala niya', 'Walang naniwala', 'Isang mali lang', 'Sino ang nasa likod?', 'Bawal itong malaman'];

// ask(body, signal): the server; ready(): the password; captions(): makes them when there are none; finish(signal): the whole rest of the edit.
export function createViral({ editor, work, tell, snapshot, signal, changed, seek, ask, ready, captions, finish, cover, bare, picture }) {
  let back = null; let now = null;
  const undo = key('Ibalik ang dati', () => { if (signal() || !back) return; back(); back = null; undo.hidden = true; changed(); show(); tell('Naibalik ang dati.'); }); undo.hidden = true;
  const did = (undoIt, say, at) => { back = undoIt; undo.hidden = false; editor().commit(); changed(); show(); if (at !== undefined) seek(at); tell(say); };
  const facts = () => { const ed = editor(); return { clips: ed.clips, captions: ed.captions, texts: ed.texts, sounds: ed.sounds, overlays: ed.overlays, music: ed.music, upright: ed.canvas.height >= ed.canvas.width }; };

  /* ---------- the measure ---------- */
  const number = make('strong', 'viral-number', '–'); const verdict = make('p'); const chart = Object.assign(make('canvas', 'viral-chart'), { width: 900, height: 150 }); chart.setAttribute('role', 'img'); const marks = make('ul', 'viral-marks'); const weak = make('ol', 'viral-weak'); const all = key('Ayusin lahat ng matamlay', () => { if (signal() || !now?.weak.length) return; const undoIt = snapshot(); let n = 0; for (const w of [...now.weak].reverse()) n += wake(w); did(undoIt, `${n} pampagising ang inilagay sa ${now.weak.length} bahagi. I-play para makita.`, 0); }, 'primary');
  chart.addEventListener('click', (e) => { const box = chart.getBoundingClientRect(); seek(((e.clientX - box.left) / box.width) * totalOf(editor().clips)); });
  function show() {
    const ed = editor(); if (!ed?.clips.length) return; now = scoreOf(facts()); const { score, bins } = now; const total = totalOf(ed.clips);
    number.textContent = score; number.dataset.kind = score >= 80 ? 'high' : score >= 55 ? 'mid' : 'low'; const worst = [...now.marks].sort((a, b) => a.value - b.value)[0]; verdict.textContent = score >= 80 ? 'Maayos ang pagkakagawa. Ikaw ang huhusga kung maganda ang kuwento.' : `${score >= 55 ? 'Hindi pa handa.' : 'Mabilis itong lalaktawan.'} Unahin: ${worst.name.toLowerCase()}. ${worst.say}.`;
    longSay.textContent = total > 37 ? `${Math.round(total)} segundo ang video. Sabay na mapuputol ang larawan, narrator, captions at tunog.` : `${Math.round(total)} segundo na lang ang video. Maayos na ang haba.`;
    const c = chart.getContext('2d'); const [W, H] = [900, 150]; c.clearRect(0, 0, W, H); c.fillStyle = '#071126'; c.fillRect(0, 0, W, H); for (const w of now.weak) { c.fillStyle = '#ff6a6a2e'; c.fillRect((w.from / total) * W, 0, ((w.to - w.from) / total) * W, H); }
    const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#4dffb0'); g.addColorStop(0.55, '#ffd257'); g.addColorStop(1, '#ff6a6a'); c.beginPath(); c.moveTo(0, H); bins.forEach((v, i) => c.lineTo(((i + 0.5) / bins.length) * W, H - 8 - v * (H - 20))); c.lineTo(W, H); c.closePath(); c.globalAlpha = 0.35; c.fillStyle = g; c.fill(); c.globalAlpha = 1; c.beginPath(); bins.forEach((v, i) => c.lineTo(((i + 0.5) / bins.length) * W, H - 8 - v * (H - 20))); c.strokeStyle = g; c.lineWidth = 4; c.lineJoin = 'round'; c.stroke();
    chart.setAttribute('aria-label', `Kapit sa manonood sa buong video, ${now.weak.length} bahagi ang matamlay`);
    marks.replaceChildren(...now.marks.map((m) => { const li = make('li'); const bar = make('i'); bar.style.setProperty('--part', `${m.value}%`); li.dataset.kind = m.value >= 70 ? 'high' : m.value >= 40 ? 'mid' : 'low'; li.append(make('span', '', m.name), make('b', '', m.value), bar, make('small', '', m.say)); return li; }));
    weak.replaceChildren(...now.weak.slice(0, 12).map((w) => { const li = make('li'); li.append(key(`${clock(w.from)}`, () => seek(w.from + 0.05), 'viral-at'), make('span', '', w.why), key('Ayusin', () => { if (signal()) return; const undoIt = snapshot(); const n = wake(w); did(undoIt, `${n} pampagising ang inilagay.`, Math.max(0, w.from)); })); return li; })); all.hidden = !now.weak.length; if (!now.weak.length) weak.append(make('li', '', 'Walang matamlay na bahagi.'));
  }
  const wake = (w) => wakeUp(editor(), w);

  /* ---------- thrill for a video of one's own ---------- */
  const power = Object.assign(make('input'), { type: 'range', min: 20, max: 100, value: 65 }); const heard = Object.assign(make('input'), { type: 'checkbox', checked: true }); const dark = Object.assign(make('input'), { type: 'checkbox', checked: true });
  const label = (text, el) => { const l = make('label', '', text); l.append(el); return l; }; const sw = (el, text) => { const l = make('label', 'switch'); l.append(el, ` ${text}`); return l; };
  const thrill = key('Lagyan ng thrill', () => {
    const ed = editor(); if (signal() || !ed?.clips.length) return; const undoIt = snapshot(); const f = Number(power.value) / 100; let clips = ed.clips;
    // One long shot is looked at as scenes of about five seconds, so that the story gets a beginning, a peak and an end.
    if (clips.length < 4 && totalOf(clips) > 9) { const total = totalOf(clips); const n = Math.min(8, Math.max(4, Math.round(total / 5))); for (let i = 1; i < n; i++) { const [at] = spotsIn({ from: (total * i) / n - 0.8, to: (total * i) / n + 0.8 }, ed.captions.flat()); loosen(ed, at, at + 0.01); } clips = ed.clips.filter((c) => lengthOf(c) > 0.05); if (clips.length !== ed.clips.length) ed.setClips(clips); clips = ed.clips; }
    const n = clips.length; ed.setClips(clips.map((c, i) => { const role = roleOf(i, n); return { ...c, keys: cameraKeys(c, startOf(clips, i), ed.captions, { hook: 'punch', peak: 'punch', end: 'slow' }[role] || (lengthOf(c) > 3.2 ? 'shots' : 'bounce'), role === 'peak' ? Math.min(1, f * 1.3) : f, i) }; }));
    if (dark.checked) ed.set({ effect: 'vignette' });
    if (heard.checked) { const starts = ed.clips.map((_, i) => startOf(ed.clips, i)); const made = thrillSounds(starts, totalOf(ed.clips), f + 0.2).flatMap((s, i) => { const one = soundOf(s.kind, i, s.start, s.volume, ed.newId); return one ? [{ ...one, by: 'thrill' }] : []; }); ed.put({ sounds: [...ed.sounds.filter((s) => s.by !== 'thrill'), ...made].sort((a, b) => a.start - b.start) }); }
    did(undoIt, `May thrill na: ${n} eksena, may simula, rurok at dulo. I-play para makita.`, 0);
  }, 'primary');

  /* ---------- a strong beginning and a thumbnail that says the same ---------- */
  const strong = key('Palakasin ang simula at thumbnail', async () => {
    const ed = editor(); if (signal() || !ed?.clips.length || !await ready()) return; const said = ed.captions.map((c) => c.map((w) => w.word).join(' ')).join(' ').slice(0, 5000);
    work('Pinapalakas ang simula', async () => {
      const undoIt = snapshot(); let idea = null; if (said.length > 20) try { idea = await ask('post', { kind: 'cover', to: tongueOf(said), about: said }, signal().signal); } catch (error) { if (signal().signal.aborted) throw error; console.warn(error); }
      const list = bestWords([...(idea?.hooks || []), idea?.text]); const done = await openStrong(ed, { hook: list[0] || '', kind: ed.overlays.find((o) => o.first)?.first || '', tell, signal: signal().signal }); if (list.length) showHooks(list); let made = false;
      if (idea) { tell('Idinidisenyo ang thumbnail'); made = await cover(idea).catch((error) => { console.warn(error); return false; }); }
      did(undoIt, `Tapos na: ${done}.${made ? ' May bagong thumbnail na rin sa Cover.' : idea ? '' : ' Abala ang AI, kaya hindi nabago ang salita at thumbnail.'}`, 0);
    });
  }, 'primary');

  /* ---------- the first second ---------- */
  const firstNumber = make('strong', 'viral-number', '–'); const firstList = make('ul', 'viral-first'); const firstSay = make('p', '', 'Isang segundo lang bago sila mag-swipe. Sukatin muna kung malakas ang simula.'); const from = make('select'); from.append(new Option('Pinakamatinding eksena, kusa', ''), new Option('Ang nakikita ngayon sa preview', 'now')); const firstWords = Object.assign(make('input'), { type: 'text', maxLength: 34, placeholder: 'Kusa mula sa hook' });
  // Looks at the finished picture five times in the first second.
  async function measure() {
    const ed = editor(); const { firstScore } = await import('./first-shot.js'); const small = Object.assign(make('canvas'), { width: 36, height: 64 }).getContext('2d', { willReadFrequently: true }); const looks = []; ed.player.pause();
    for (const t of [0, 0.2, 0.4, 0.7, 1]) { ed.player.seek(t); await new Promise((done) => { setTimeout(done, 320); }); small.drawImage(picture(), 0, 0, 36, 64); const d = small.getImageData(0, 0, 36, 64).data; looks.push(Array.from({ length: 36 * 64 }, (_, i) => d[i * 4] * 0.3 + d[i * 4 + 1] * 0.59 + d[i * 4 + 2] * 0.11)); } ed.player.seek(0);
    const moves = looks.slice(1).reduce((n, l, k) => n + l.reduce((a, v, i) => a + Math.abs(v - looks[k][i]), 0) / l.length / 255, 0) / 4; const spread = (l) => { const mean = l.reduce((a, b) => a + b, 0) / l.length; return Math.sqrt(l.reduce((a, b) => a + (b - mean) ** 2, 0) / l.length); }; const got = firstScore(facts(), { moves, light: looks.reduce((n, l) => n + spread(l), 0) / looks.length });
    firstNumber.textContent = got.score; firstNumber.dataset.kind = got.score >= 8 ? 'high' : got.score >= 5 ? 'mid' : 'low'; firstSay.textContent = got.score >= 8 ? 'Malakas ang unang segundo. Ang kuwento at tao na ang magpapasya.' : got.score >= 5 ? 'Puwede pang lumakas. Pumili ng simula sa ibaba.' : 'Mahina ang unang segundo. Pumili ng simula sa ibaba.'; firstList.replaceChildren(...got.list.map((x) => { const li = make('li', '', x.name); li.dataset.kind = ['low', 'mid', 'high'][x.points]; li.append(make('b', '', `${x.points} sa 2`)); if (x.why) li.append(make('small', '', x.why)); return li; })); return got.score;
  }
  const check = key('Sukatin ang unang segundo', () => { if (signal() || !editor()?.clips.length) return; work('Sinusukat ang unang segundo', async () => { const n = await measure(); tell(`Unang segundo: ${n} sa 10.`); }); });
  const kinds = make('div', 'ideas'); import('./first-shot.js').then(({ FIRSTS }) => kinds.replaceChildren(...[['', 'Kusa, ayon sa kuwento'], ...Object.entries(FIRSTS)].map(([id, name]) => key(name, () => openWith(id, name), id ? '' : 'primary')))).catch(console.warn);
  function openWith(kind, name) {
    const ed = editor(); if (signal() || !ed?.clips.length) return; if (totalOf(ed.clips) < 5) { tell('Masyadong maikli ang video. Kailangan ng 5 segundo pataas.'); return; }
    work('Ginagawa ang unang segundo', async () => {
      const undoIt = snapshot(); const hook = firstWords.value.trim() || ed.texts.find((t) => t.by === 'hook')?.text || ''; let film; if (from.value) { ed.put({ texts: [], overlays: ed.overlays.filter((o) => !o.first) }); await new Promise((done) => { setTimeout(done, 350); }); film = await new Promise((done) => { picture().toBlob(done, 'image/jpeg', 0.95); }); undoIt(); }
      const auto = kind || (await import('./first-shot.js')).kindFor(`${hook} ${ed.captions.flat().slice(0, 16).map((w) => w.word).join(' ')}`); const done = await openStrong(ed, { hook, kind: auto, film, tell, signal: signal().signal }); const n = await measure(); did(undoIt, `${name}: ${done}. Unang segundo: ${n} sa 10. I-play para makita.`, 0);
    });
  }
  const takeOff = key('Alisin ang kuha', () => { const ed = editor(); if (signal() || !ed?.overlays.some((o) => o.first)) return; const undoIt = snapshot(); ed.put({ overlays: ed.overlays.filter((o) => !o.first), sounds: ed.sounds.filter((s) => !(s.by === 'hook' && s.start < 1.35)) }); did(undoIt, 'Inalis ang kuha sa unang segundo.', 0); });

  /* ---------- shorter, and less ---------- */
  const howLong = make('select'); howLong.append(...[15, 20, 25, 30, 35, 45, 60].map((n) => new Option(`${n} segundo`, n))); howLong.value = '30'; const longSay = make('p');
  const cutIt = (clever) => async () => {
    const ed = editor(); if (signal() || !ed?.clips.length || (clever && !await ready())) return;
    work('Pinapaikli ang video', async () => { const undoIt = snapshot(); const got = await shorten(ed, Number(howLong.value), { ask: clever ? ask : null, bare, tell, signal: signal().signal }); did(undoIt, `Mula ${Math.round(got.before)} naging ${Math.round(got.after)} segundo${got.lines ? `, ${got.lines} sa ${got.of} linya ang natira` : ''} (${got.by}). Pakinggan nang buo kung buo pa ang kuwento.`, 0); });
  };
  const shortAI = key('Paikliin, AI ang pipili', cutIt(true), 'primary'); const shortOwn = key('Paikliin, walang AI', cutIt(false));
  const ends_ = key('Putulin ang patay na simula at dulo', () => { const ed = editor(); if (signal() || !ed?.clips.length) return; work('Pinuputol ang patay na bahagi', async () => { const undoIt = snapshot(); const gone = await trimEnds(ed); if (gone) did(undoIt, `${gone.toFixed(1)} segundo ang naalis sa simula at dulo.`, 0); else tell('Walang patay na bahagi sa simula at dulo.'); }); });
  const calm = key('Bawasan ang sobrang galaw at tunog', () => { const ed = editor(); if (signal() || !ed?.clips.length) return; const undoIt = snapshot(); const done = calmDown(ed); if (done.length) did(undoIt, `${done.join(', ')}. I-play para marinig.`, 0); else tell('Hindi naman sobra ang galaw at tunog.'); });
  const feel = key('Simulan ang test', () => { const ed = editor(); if (signal() || !ed?.clips.length) return; feelTest({ player: ed.player, picture: picture() }); }, 'primary');

  /* ---------- the hook and the end ---------- */
  const own = Object.assign(make('input'), { type: 'text', maxLength: 40, placeholder: 'Sariling hook' }); const hooks = make('div', 'ideas');
  const putHook = (text) => { const ed = editor(); if (signal() || !ed || !text.trim()) return; const undoIt = snapshot(); const boom = soundOf('Boom', 0, 0.1, 0.5, ed.newId); ed.put({ texts: [...ed.texts.filter((t) => t.by !== 'hook'), { text: text.trim().toUpperCase().slice(0, 40), kind: 'kinetic', start: 0, end: Math.min(2.6, totalOf(ed.clips)), x: 50, y: 24, size: 12, color: '#ffe04a', by: 'hook' }], ...(boom && { sounds: [...ed.sounds.filter((s) => s.by !== 'hook'), { ...boom, by: 'hook' }].sort((a, b) => a.start - b.start) }) }); did(undoIt, `Hook: ${text}. Hilahin sa preview para ilipat.`, 0.6); };
  const showHooks = (list) => hooks.replaceChildren(...list.map((h) => key(h, () => putHook(h)))); showHooks(HOOKS);
  const think = key('AI: hook para sa video na ito', async () => { const ed = editor(); if (signal() || !ed) return; const said = ed.captions.map((c) => c.map((w) => w.word).join(' ')).join(' ').slice(0, 4000); if (said.length < 20) { tell('Kailangan muna ng captions para mabasa ng AI ang video.'); return; } if (!await ready()) return; work('Nag-iisip ang AI ng hook', async () => { const { parts } = await ask('post', { kind: 'bot', bot: 'hooks', to: tongueOf(said), task: 'Mga hook na 2 hanggang 5 salita lang, pang-screen.', video: said }, signal().signal); const list = parts.flatMap((p) => p.text.split('\n')).map((l) => l.replace(/^[\s\d.)•*-]+/, '').replace(/["“”]/g, '').trim()).filter((l) => l && l.length <= 46).slice(0, 8); if (!list.length) throw new Error('Walang maikling hook na naisip ang AI. Subukan ulit.'); showHooks(list); tell('Pumili ng hook. Ilalagay ito sa unang mga segundo.'); }); });
  const ends = make('div', 'ideas'); ends.append(...Object.entries({ follow: 'Follow', subscribe: 'Subscribe', like: 'Like', comment: 'Comment', share: 'Share' }).filter(([id]) => CTAS[id]).map(([id, name]) => key(name, () => { const ed = editor(); if (signal() || !ed) return; const undoIt = snapshot(); const say = putCta(ed, id, 'dulo'); did(undoIt, say, Math.max(0, totalOf(ed.clips) - 2)); })));

  /* ---------- all of it ---------- */
  const auto = key('Tapusin mo na, AI', async () => { if (signal() || !editor()?.clips.length || !await ready()) return; work('Tinatapos ng AI ang edit', async () => { const undoIt = snapshot(); const say = await finish(signal().signal); did(undoIt, `Tapos na: ${say}. I-play para makita, tapos i-export.`, 0); }); }, 'primary');
  const words = key('Lagyan ng captions', async () => { if (signal() || !await ready()) return; captions(); });
  const head = make('div', 'viral-head'); head.append(number, verdict); const top = make('div', 'lab-head'); top.append(make('p', 'lab-clip', 'Galaw, tunog, salita at haba lang ang nasusukat. Hindi ang kuwento.'), undo);
  const row = (...b) => { const d = make('div', 'actions'); d.append(...b); return d; }; const picks = make('div', 'scene-picks'); picks.append(label('Lakas', power)); const flags = make('div', 'vfx-flags'); flags.append(sw(heard, 'May mga tunog'), sw(dark, 'Madilim na gilid'));
  const line = make('div', 'viral-own'); line.append(own, key('Ilagay', () => putHook(own.value)));
  const firstHead = make('div', 'viral-head'); firstHead.append(firstNumber, firstSay); const pickFirst = make('div', 'scene-picks'); pickFirst.append(label('Saan kukunin ang larawan?', from), label('Salita sa screen', firstWords));
  const pick = make('div', 'scene-picks'); pick.append(label('Gaano kahaba?', howLong));
  $('viral').replaceChildren(top, card('Kapit sa manonood', head, chart, marks), card('Unang segundo', firstHead, firstList, pickFirst, kinds, row(check, takeOff)), card('Paikliin ang video', longSay, pick, row(shortAI, shortOwn, ends_)), card('3 segundong test', make('p', '', 'Magpe-play ang unang 3 segundo na parang sa feed, tapos may tatlong tanong. Ito ang mas totoo kaysa sa score.'), row(feel)), card('Malakas na simula', make('p', '', 'Sariling kuha sa unang segundo, malaking salita mula sa unang saglit, tunog agad, at galaw kada segundo. Gagawa rin ng thumbnail na katugma.'), row(strong)), card('Mga bahaging matamlay', weak, row(all, calm)), card('Isang pindot', make('p', '', 'Titingnan ng AI ang video, saka idadagdag ang kulang: captions, musika, tunog, galaw, hook at tawag sa manonood.'), row(auto, words)), card('Thrill sa sarili mong video', make('p', '', 'Suntok at lapit ng kamera, mas matindi bago ang dulo, at mga tunog na sabay rito.'), picks, flags, row(thrill)), card('Hook sa unang 3 segundo', hooks, line, row(think)), card('Tawag sa manonood sa dulo', ends));
  $('toViral').addEventListener('click', show);
  return { show };
}
