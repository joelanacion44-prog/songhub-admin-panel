// The tab "Viral" of the Live editor: how well the video holds people, where it goes slack, and what helps, with one press.
import { loosen } from './live-board.js';
import { loudOf } from './funny.js';
import { soundOf } from './plan.js';
import { cameraKeys, CTAS, putCta } from './style-edit.js';
import { roleOf, thrillSounds } from './thrill.js';
import { lengthOf, startOf, totalOf } from './timeline.js';
import { strongStart } from './hook-start.js';
import { scoreOf, spotsIn } from './viral-score.js';

const $ = (id) => document.getElementById(id);
const make = (tag, className = '', text = '') => Object.assign(document.createElement(tag), { className, textContent: text });
const key = (text, act, className = '') => { const b = Object.assign(make('button', className, text), { type: 'button' }); b.addEventListener('click', () => act(b)); return b; };
const card = (name, ...inside) => { const s = make('section', 'smart-card'); s.append(make('h3', '', name), ...inside); return s; };
const clock = (s) => `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, '0')}`;
const HOOKS = ['Hindi siya tao', 'Huwag mong buksan!', 'May kasama siya', 'Bakit nawala siya?', 'Huli na ang lahat', 'Mali ang akala niya', 'Walang naniwala', 'Isang mali lang', 'Sino ang nasa likod?', 'Bawal itong malaman'];
const POPS = ['Pop', 'Swoosh', 'Boom', 'Whoosh', 'Ding'];

// ask(body, signal): the server; ready(): the password; captions(): makes them when there are none; finish(signal): the whole rest of the edit.
export function createViral({ editor, work, tell, snapshot, signal, changed, seek, ask, ready, captions, finish, cover }) {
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
    const c = chart.getContext('2d'); const [W, H] = [900, 150]; c.clearRect(0, 0, W, H); c.fillStyle = '#071126'; c.fillRect(0, 0, W, H); for (const w of now.weak) { c.fillStyle = '#ff6a6a2e'; c.fillRect((w.from / total) * W, 0, ((w.to - w.from) / total) * W, H); }
    const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#4dffb0'); g.addColorStop(0.55, '#ffd257'); g.addColorStop(1, '#ff6a6a'); c.beginPath(); c.moveTo(0, H); bins.forEach((v, i) => c.lineTo(((i + 0.5) / bins.length) * W, H - 8 - v * (H - 20))); c.lineTo(W, H); c.closePath(); c.globalAlpha = 0.35; c.fillStyle = g; c.fill(); c.globalAlpha = 1; c.beginPath(); bins.forEach((v, i) => c.lineTo(((i + 0.5) / bins.length) * W, H - 8 - v * (H - 20))); c.strokeStyle = g; c.lineWidth = 4; c.lineJoin = 'round'; c.stroke();
    chart.setAttribute('aria-label', `Kapit sa manonood sa buong video, ${now.weak.length} bahagi ang matamlay`);
    marks.replaceChildren(...now.marks.map((m) => { const li = make('li'); const bar = make('i'); bar.style.setProperty('--part', `${m.value}%`); li.dataset.kind = m.value >= 70 ? 'high' : m.value >= 40 ? 'mid' : 'low'; li.append(make('span', '', m.name), make('b', '', m.value), bar, make('small', '', m.say)); return li; }));
    weak.replaceChildren(...now.weak.slice(0, 12).map((w) => { const li = make('li'); li.append(key(`${clock(w.from)}`, () => seek(w.from + 0.05), 'viral-at'), make('span', '', w.why), key('Ayusin', () => { if (signal()) return; const undoIt = snapshot(); const n = wake(w); did(undoIt, `${n} pampagising ang inilagay.`, Math.max(0, w.from)); })); return li; })); all.hidden = !now.weak.length; if (!now.weak.length) weak.append(make('li', '', 'Walang matamlay na bahagi.'));
  }
  // Something new in a part where nothing happens: the camera comes closer on a word, with a small sound. Returns how many.
  function wake(w) {
    const ed = editor(); const spots = spotsIn(w, ed.captions.flat()); const sounds = [];
    spots.forEach((at, i) => { const total = totalOf(ed.clips); const from = Math.min(at, total - 0.5); const long = Math.min(1.3, total - from); if (long > 0.45) { const n = loosen(ed, from, from + long); ed.setClips(ed.clips.map((c, k) => (k === n ? { ...c, keys: ed.moveKeys(c, i % 3 === 2 ? 'shake' : i % 2 ? 'zoomOut' : 'pulse') } : c))); } const kind = POPS[(Math.round(at) + i) % POPS.length]; const s = soundOf(kind, i, from, loudOf(kind) * 0.7, ed.newId); if (s) sounds.push(s); });
    if (sounds.length) ed.put({ sounds: [...ed.sounds, ...sounds].sort((a, b) => a.start - b.start) }); return spots.length;
  }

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
      const undoIt = snapshot(); let idea = null; if (said.length > 20) try { idea = await ask('post', { kind: 'cover', to: 'tl', about: said }, signal().signal); } catch (error) { if (signal().signal.aborted) throw error; console.warn(error); }
      const list = [...(idea?.hooks || []), idea?.text].filter(Boolean); const done = strongStart(ed, { text: list[0] || '' }); if (list.length) showHooks(list); let made = false;
      if (idea) { tell('Idinidisenyo ang thumbnail'); made = await cover(idea).catch((error) => { console.warn(error); return false; }); }
      did(undoIt, `Tapos na: ${done.join('; ')}.${made ? ' May bagong thumbnail na rin sa Cover.' : idea ? '' : ' Abala ang AI, kaya hindi nabago ang salita at thumbnail.'}`, 0);
    });
  }, 'primary');

  /* ---------- the hook and the end ---------- */
  const own = Object.assign(make('input'), { type: 'text', maxLength: 40, placeholder: 'Sariling hook' }); const hooks = make('div', 'ideas');
  const putHook = (text) => { const ed = editor(); if (signal() || !ed || !text.trim()) return; const undoIt = snapshot(); const boom = soundOf('Boom', 0, 0.1, 0.5, ed.newId); ed.put({ texts: [...ed.texts.filter((t) => t.by !== 'hook'), { text: text.trim().toUpperCase().slice(0, 40), kind: 'kinetic', start: 0, end: Math.min(2.6, totalOf(ed.clips)), x: 50, y: 24, size: 12, color: '#ffe04a', by: 'hook' }], ...(boom && { sounds: [...ed.sounds.filter((s) => s.by !== 'hook'), { ...boom, by: 'hook' }].sort((a, b) => a.start - b.start) }) }); did(undoIt, `Hook: ${text}. Hilahin sa preview para ilipat.`, 0.6); };
  const showHooks = (list) => hooks.replaceChildren(...list.map((h) => key(h, () => putHook(h)))); showHooks(HOOKS);
  const think = key('AI: hook para sa video na ito', async () => { const ed = editor(); if (signal() || !ed) return; const said = ed.captions.map((c) => c.map((w) => w.word).join(' ')).join(' ').slice(0, 4000); if (said.length < 20) { tell('Kailangan muna ng captions para mabasa ng AI ang video.'); return; } if (!await ready()) return; work('Nag-iisip ang AI ng hook', async () => { const { parts } = await ask('post', { kind: 'bot', bot: 'hooks', to: 'tl', task: 'Mga hook na 2 hanggang 5 salita lang, pang-screen.', video: said }, signal().signal); const list = parts.flatMap((p) => p.text.split('\n')).map((l) => l.replace(/^[\s\d.)•*-]+/, '').replace(/["“”]/g, '').trim()).filter((l) => l && l.length <= 46).slice(0, 8); if (!list.length) throw new Error('Walang maikling hook na naisip ang AI. Subukan ulit.'); showHooks(list); tell('Pumili ng hook. Ilalagay ito sa unang mga segundo.'); }); });
  const ends = make('div', 'ideas'); ends.append(...Object.entries({ follow: 'Follow', subscribe: 'Subscribe', like: 'Like', comment: 'Comment', share: 'Share' }).filter(([id]) => CTAS[id]).map(([id, name]) => key(name, () => { const ed = editor(); if (signal() || !ed) return; const undoIt = snapshot(); const say = putCta(ed, id, 'dulo'); did(undoIt, say, Math.max(0, totalOf(ed.clips) - 2)); })));

  /* ---------- all of it ---------- */
  const auto = key('Tapusin mo na, AI', async () => { if (signal() || !editor()?.clips.length || !await ready()) return; work('Tinatapos ng AI ang edit', async () => { const undoIt = snapshot(); const say = await finish(signal().signal); did(undoIt, `Tapos na: ${say}. I-play para makita, tapos i-export.`, 0); }); }, 'primary');
  const words = key('Lagyan ng captions', async () => { if (signal() || !await ready()) return; captions(); });
  const head = make('div', 'viral-head'); head.append(number, verdict); const top = make('div', 'lab-head'); top.append(make('p', 'lab-clip', 'Galaw, tunog, salita at haba lang ang nasusukat. Hindi ang kuwento.'), undo);
  const row = (...b) => { const d = make('div', 'actions'); d.append(...b); return d; }; const picks = make('div', 'scene-picks'); picks.append(label('Lakas', power)); const flags = make('div', 'vfx-flags'); flags.append(sw(heard, 'May mga tunog'), sw(dark, 'Madilim na gilid'));
  const line = make('div', 'viral-own'); line.append(own, key('Ilagay', () => putHook(own.value)));
  $('viral').replaceChildren(top, card('Kapit sa manonood', head, chart, marks), card('Malakas na simula', make('p', '', 'Sisilip muna ang pinakamatinding eksena, may malaking salita mula sa unang saglit, at galaw kada segundo. Gagawa rin ng thumbnail na katugma.'), row(strong)), card('Mga bahaging matamlay', weak, row(all)), card('Isang pindot', make('p', '', 'Titingnan ng AI ang video, saka idadagdag ang kulang: captions, musika, tunog, galaw, hook at tawag sa manonood.'), row(auto, words)), card('Thrill sa sarili mong video', make('p', '', 'Suntok at lapit ng kamera, mas matindi bago ang dulo, at mga tunog na sabay rito.'), picks, flags, row(thrill)), card('Hook sa unang 3 segundo', hooks, line, row(think)), card('Tawag sa manonood sa dulo', ends));
  $('toViral').addEventListener('click', show);
  return { show };
}
