// The tab "Kulay" of the Live editor: the colour room for the clip under the line, for some clips or for the whole video.
import { drawRoom, EMPTY, isRoom, LOOKS, readCube, statsOf } from './room.js';
import { curveOf } from './photo-grade.js';
import { lengthOf, locate, startOf, totalOf } from './timeline.js';

const $ = (id) => document.getElementById(id);
const make = (tag, className = '', text = '') => Object.assign(document.createElement(tag), { className, textContent: text });
const key = (text, act, className = '') => { const b = Object.assign(make('button', className, text), { type: 'button' }); b.addEventListener('click', () => act(b)); return b; };
const copy = (room) => ({ ...EMPTY, ...structuredClone(room || {}) });
const KEPT = 'live-rooms';
const kept = () => { try { return JSON.parse(localStorage.getItem(KEPT)) || []; } catch { return []; } };
const WHEELS = [['lift', 'Madilim'], ['gamma', 'Gitna'], ['gain', 'Maliwanag']]; const LINES = [['all', 'Lahat', '#e8eefc'], ['r', 'Pula', '#ff6b6b'], ['g', 'Berde', '#5fe08a'], ['b', 'Asul', '#6aa8ff']];
const SLIDES = [['temp', 'Init ng kulay', -100, 100], ['tint', 'Berde o rosas', -100, 100], ['contrast', 'Contrast', -60, 60], ['sat', 'Tingkad', -100, 100], ['power', 'Lakas ng lahat', 0, 100]];

// editor(); work(text, job); tell(text, bad); signal(): the job that runs; changed(); before(on): shows the footage as it was.
export function createRoom({ editor, work, tell, signal, changed }) {
  let room = copy(); let line = 'all'; let shown = ''; let held = false; const whole = Object.assign(make('input'), { type: 'checkbox' });
  const under = () => { const ed = editor(); const { index } = locate(ed.clips, Math.min(ed.player.time, totalOf(ed.clips) - 0.01)); return { index, clip: ed.clips[index] }; };
  const mine = (c) => whole.checked || c.id === under().clip.id;
  // last: false while something is being dragged; at the end it is one step to undo.
  function put(last = true) { const ed = editor(); if (!ed?.clips.length || signal()) return; ed.player.pause(); const next = isRoom(room) ? structuredClone(room) : undefined; ed.sketch({ clips: ed.clips.map((c) => (mine(c) ? { ...c, room: next } : c)) }); if (last) { shown = under().clip.id + JSON.stringify(next || ''); ed.commit(); changed(); } }

  /* ---------- wheels ---------- */
  const wheels = make('div', 'wheels'); const drawn = [];
  for (const [id, name] of WHEELS) {
    const box = make('div', 'wheel'); const c = Object.assign(make('canvas'), { width: 220, height: 220, tabIndex: 0 }); c.setAttribute('role', 'slider'); c.setAttribute('aria-label', `${name}: kulay`); const x = c.getContext('2d'); const light = Object.assign(make('input'), { type: 'range', min: -100, max: 100, step: 1 }); light.setAttribute('aria-label', `${name}: liwanag`);
    const paint = () => {
      x.clearRect(0, 0, 220, 220); const ring = x.createConicGradient(0, 110, 110); for (let i = 0; i <= 12; i++) ring.addColorStop(i / 12, `hsl(${(360 - i * 30) % 360} 85% 56%)`); x.fillStyle = ring; x.beginPath(); x.arc(110, 110, 106, 0, 7); x.fill(); const fade = x.createRadialGradient(110, 110, 0, 110, 110, 98); fade.addColorStop(0, '#16233f'); fade.addColorStop(0.72, '#16233fe0'); fade.addColorStop(1, '#16233f66'); x.fillStyle = fade; x.beginPath(); x.arc(110, 110, 97, 0, 7); x.fill();
      x.strokeStyle = '#ffffff2e'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(110, 18); x.lineTo(110, 202); x.moveTo(18, 110); x.lineTo(202, 110); x.stroke(); const [px, py] = [110 + room[id][0] * 92, 110 - room[id][1] * 92]; x.fillStyle = '#fff'; x.strokeStyle = '#05102a'; x.lineWidth = 5; x.beginPath(); x.arc(px, py, 11, 0, 7); x.stroke(); x.fill(); light.value = Math.round(room[id][2] * 100); c.setAttribute('aria-valuetext', room[id][0] || room[id][1] ? `${Math.round(Math.hypot(room[id][0], room[id][1]) * 100)} porsiyento` : 'walang bago');
    };
    const to = (e, last) => { const r = c.getBoundingClientRect(); let [a, b] = [((e.clientX - r.left) / r.width * 220 - 110) / 92, -((e.clientY - r.top) / r.height * 220 - 110) / 92]; const l = Math.hypot(a, b); if (l > 1) [a, b] = [a / l, b / l]; if (l < 0.05) [a, b] = [0, 0]; room[id] = [Math.round(a * 1000) / 1000, Math.round(b * 1000) / 1000, room[id][2]]; paint(); put(last); };
    c.addEventListener('pointerdown', (e) => { held = true; c.setPointerCapture(e.pointerId); to(e, false); }); c.addEventListener('pointermove', (e) => { if (c.hasPointerCapture(e.pointerId)) to(e, false); }); c.addEventListener('pointerup', (e) => { if (held) { held = false; to(e, true); } }); c.addEventListener('pointercancel', () => { held = false; put(); }); c.addEventListener('dblclick', () => { room[id] = [0, 0, room[id][2]]; paint(); put(); });
    c.addEventListener('keydown', (e) => { const d = { ArrowLeft: [-0.05, 0], ArrowRight: [0.05, 0], ArrowUp: [0, 0.05], ArrowDown: [0, -0.05] }[e.key]; if (!d) return; e.preventDefault(); e.stopPropagation(); const [a, b] = [room[id][0] + d[0], room[id][1] + d[1]]; if (Math.hypot(a, b) <= 1) room[id] = [Math.round(a * 1000) / 1000, Math.round(b * 1000) / 1000, room[id][2]]; paint(); put(); });
    light.addEventListener('input', () => { room[id] = [room[id][0], room[id][1], Number(light.value) / 100]; put(false); }); light.addEventListener('change', () => put());
    box.append(make('strong', '', name), c, light); wheels.append(box); drawn.push(paint);
  }

  /* ---------- curves ---------- */
  const curve = make('div', 'curve'); const pick = make('div', 'curve-pick'); const plot = Object.assign(make('canvas'), { width: 520, height: 360 }); plot.setAttribute('role', 'img'); plot.setAttribute('aria-label', 'Curve: hilahin ang limang tuldok'); const g = plot.getContext('2d');
  const five = () => room.curve[line] || [0, 0, 0, 0, 0]; const [L, T, W, H] = [22, 18, 476, 324];
  function paintCurve() {
    g.clearRect(0, 0, 520, 360); g.strokeStyle = '#ffffff1f'; g.lineWidth = 1.5; for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(L + W * i / 4, T); g.lineTo(L + W * i / 4, T + H); g.moveTo(L, T + H * i / 4); g.lineTo(L + W, T + H * i / 4); g.stroke(); } g.strokeStyle = '#ffffff3a'; g.beginPath(); g.moveTo(L, T + H); g.lineTo(L + W, T); g.stroke();
    for (const [id, , colour] of LINES) { const on = id === line; if (!on && !room.curve[id]?.some(Boolean)) continue; const c = curveOf(room.curve[id]); g.strokeStyle = colour; g.globalAlpha = on ? 1 : 0.4; g.lineWidth = on ? 5 : 3; g.beginPath(); for (let i = 0; i < 256; i += 3) g.lineTo(L + W * i / 255, T + H * (1 - c[i] / 255)); g.lineTo(L + W, T + H * (1 - c[255] / 255)); g.stroke(); g.globalAlpha = 1; }
    const c = curveOf(five()); five().forEach((_, i) => { g.fillStyle = '#fff'; g.strokeStyle = '#05102a'; g.lineWidth = 5; g.beginPath(); g.arc(L + W * i / 4, T + H * (1 - c[Math.round(i * 63.75)] / 255), 11, 0, 7); g.stroke(); g.fill(); });
    for (const b of pick.children) b.setAttribute('aria-pressed', b.dataset.id === line);
  }
  let dot = -1; const bend = (e, last) => { const r = plot.getBoundingClientRect(); const y = 1 - ((e.clientY - r.top) / r.height * 360 - T) / H; const list = [...five()]; list[dot] = Math.round(Math.max(-25, Math.min(25, (y - dot / 4) * 100))); room.curve = { ...room.curve, [line]: list }; paintCurve(); put(last); };
  plot.addEventListener('pointerdown', (e) => { const r = plot.getBoundingClientRect(); dot = Math.max(0, Math.min(4, Math.round(((e.clientX - r.left) / r.width * 520 - L) / W * 4))); held = true; plot.setPointerCapture(e.pointerId); bend(e, false); }); plot.addEventListener('pointermove', (e) => { if (plot.hasPointerCapture(e.pointerId) && dot >= 0) bend(e, false); }); plot.addEventListener('pointerup', (e) => { if (dot >= 0) bend(e, true); dot = -1; held = false; }); plot.addEventListener('dblclick', () => { const { [line]: gone, ...rest } = room.curve; room.curve = gone ? rest : room.curve; paintCurve(); put(); });
  pick.append(...LINES.map(([id, name, colour]) => { const b = key(name, () => { line = id; paintCurve(); }); b.dataset.id = id; b.style.setProperty('--tone', colour); return b; })); curve.append(pick, plot, make('p', 'line', 'Hilahin ang tuldok. Doble pindot para ibalik.'));

  /* ---------- sliders ---------- */
  const slides = make('div', 'room-slides'); const fields = SLIDES.map(([id, name, min, max]) => { const l = make('label', '', name); const now = make('b'); const i = Object.assign(make('input'), { type: 'range', min, max, step: 1 }); const say = () => { now.textContent = i.value; }; i.addEventListener('input', () => { room[id] = Number(i.value); say(); put(false); }); i.addEventListener('change', () => put()); l.append(now, i); slides.append(l); return () => { i.value = room[id]; say(); }; });
  const lut = make('p', 'line room-has'); const paintAll = () => { drawn.forEach((f) => f()); fields.forEach((f) => f()); paintCurve(); const has = [room.match && 'kulay ng ibang larawan', room.lut && `LUT: ${room.lut.name}`].filter(Boolean); lut.replaceChildren(...(has.length ? [`May ${has.join(' at ')}. `, key('Alisin', () => { delete room.match; delete room.lut; paintAll(); put(); })] : [])); lut.hidden = !has.length; };

  /* ---------- ready looks ---------- */
  const looks = make('div', 'room-looks'); let still = null;
  async function pictureOf(clip) { const ed = editor(); let out = null; await ed.withPictures(async (mediaAt) => { const i = ed.clips.findIndex((c) => c.id === clip.id); const m = await mediaAt(startOf(ed.clips, i) + lengthOf(clip) * 0.4); const k = 160 / Math.max(m.w, m.h); const x = Object.assign(document.createElement('canvas'), { width: Math.round(m.w * k), height: Math.round(m.h * k) }).getContext('2d', { willReadFrequently: true }); x.drawImage(m.el, 0, 0, x.canvas.width, x.canvas.height); out = x; }); return out; }
  const thumb = (values) => { const x = Object.assign(make('canvas'), { width: 132, height: 92 }).getContext('2d'); if (still) { const k = Math.max(132 / still.canvas.width, 92 / still.canvas.height); x.drawImage(still.canvas, (132 - still.canvas.width * k) / 2, (92 - still.canvas.height * k) / 2, still.canvas.width * k, still.canvas.height * k); drawRoom(x, copy(values)); } return x.canvas; };
  function paintLooks() {
    const one = (name, values, drop) => { const li = make('div', 'room-look'); const b = key('', () => { const { match, lut: table } = room; room = copy(values); if (match && !values.match) room.match = match; if (table && !values.lut) room.lut = table; paintAll(); put(); tell(`${name}. Puwede mo pa itong baguhin sa ibaba.`); }); b.append(thumb(values), make('span', '', name)); li.append(b); if (drop) { const x = key('×', drop, 'drop'); x.setAttribute('aria-label', `Burahin ang ${name}`); li.append(x); } return li; };
    looks.replaceChildren(...LOOKS.map(([, name, values]) => one(name, values)), ...kept().map((k) => one(k.name, k.room, () => { localStorage.setItem(KEPT, JSON.stringify(kept().filter((o) => o.name !== k.name))); paintLooks(); })));
  }

  /* ---------- the colours of something else ---------- */
  const file = Object.assign(make('input'), { type: 'file', accept: 'image/*', hidden: true }); const cube = Object.assign(make('input'), { type: 'file', accept: '.cube', hidden: true });
  const pixels = (x) => x.getImageData(0, 0, x.canvas.width, x.canvas.height).data; const free = (job) => () => { if (!signal()) job(); };
  file.addEventListener('change', () => { const f = file.files[0]; file.value = ''; if (!f) return; work('Ginagaya ang kulay ng larawan', async () => {
    const map = await createImageBitmap(f).catch(() => { throw new Error('Hindi mabuksan ang larawan.'); }); const k = 200 / Math.max(map.width, map.height); const x = Object.assign(document.createElement('canvas'), { width: Math.max(1, Math.round(map.width * k)), height: Math.max(1, Math.round(map.height * k)) }).getContext('2d', { willReadFrequently: true }); x.drawImage(map, 0, 0, x.canvas.width, x.canvas.height); const to = statsOf(pixels(x)); const ed = editor(); const own = new Map(); for (const c of ed.clips.filter(mine)) own.set(c.id, statsOf(pixels(await pictureOf(c))));
    ed.setClips(ed.clips.map((c) => (own.has(c.id) ? { ...c, room: { ...copy(c.room), match: { from: own.get(c.id), to } } } : c))); shown = ''; follow(); changed(); tell('Nagaya ang kulay ng larawan. Bawasan sa “Lakas ng lahat” kung sobra.');
  }); });
  cube.addEventListener('change', async () => { const f = cube.files[0]; cube.value = ''; if (!f) return; try { if (f.size > 40e6) throw new Error('Masyadong malaki ang file na ito.'); room.lut = readCube(await f.text(), f.name); paintAll(); put(); tell(`Nilagay ang LUT na ${room.lut.name}.`); } catch (error) { tell(error.message, true); } });
  const even = () => work('Pinagtutugma ang kulay ng mga clip', async () => { // every clip gets the light and the colours of the one under the line
    const ed = editor(); const { clip } = under(); const to = statsOf(pixels(await pictureOf(clip))); const own = new Map(); for (const c of ed.clips) { if (c.id !== clip.id) own.set(c.id, statsOf(pixels(await pictureOf(c)))); tell(`Tinitingnan ang clip ${own.size} ng ${ed.clips.length - 1}…`); }
    ed.setClips(ed.clips.map((c) => (own.has(c.id) ? { ...c, room: { ...copy(clip.room), match: { from: own.get(c.id), to } } } : c))); changed(); tell(`Magkatugma na ang ${own.size + 1} clip.`);
  });
  const acts = make('div', 'actions'); acts.append(key('Gayahin ang kulay ng larawan', free(() => file.click()), 'primary'), key('Pagtugmain ang lahat ng clip', free(() => { if (editor().clips.length < 2) { tell('Isa lang ang clip. Magdagdag o maghati muna.', true); return; } even(); })), key('Magbukas ng LUT (.cube)', free(() => cube.click())), key('I-save ang kulay ko', () => { if (!isRoom(room)) { tell('Baguhin muna ang kulay bago i-save.', true); return; } const name = prompt('Ano ang pangalan ng kulay na ito?')?.trim().slice(0, 30); if (!name) return; try { localStorage.setItem(KEPT, JSON.stringify([...kept().filter((k) => k.name !== name), { name, room: { ...room, match: undefined } }].slice(-16))); paintLooks(); tell(`Na-save ang ${name}.`); } catch { tell('Puno na ang browser. Magbura muna ng isang na-save.', true); } }), key('Ibalik sa dati', () => { room = copy(); paintAll(); put(); tell('Naibalik ang orihinal na kulay.'); }), file, cube);
  const all = make('label', 'switch'); all.append(whole, ' Ilapat sa lahat ng clip'); const where = make('p', 'lab-clip');
  whole.addEventListener('change', () => { if (whole.checked && isRoom(room)) put(); });
  const card = (title, ...inside) => { const s = make('section', 'smart-card'); s.append(make('h3', '', title), ...inside); return s; };
  const top = make('div', 'lab-head'); top.append(where, all); $('room').replaceChildren(top, card('Handang kulay', looks), card('Color wheels', wheels), card('Curves', curve), card('Init, tingkad at lakas', slides, lut), card('Kumuha ng kulay sa iba', acts));

  // The panel follows the clip under the line.
  function follow() { const ed = editor(); if (!ed?.clips.length || held || signal()) return; const { index, clip } = under(); where.textContent = `Clip ${index + 1} ng ${ed.clips.length}`; const is = clip.id + JSON.stringify(clip.room || ''); if (is === shown) return; shown = is; room = copy(clip.room); paintAll(); }
  let looked = ''; const open = async () => { shown = ''; paintAll(); follow(); const { clip } = under(); if (looked === clip.src) return; looked = clip.src; paintLooks(); try { still = await pictureOf(clip); paintLooks(); } catch (error) { console.warn(error); } };
  $('toRoom').addEventListener('click', open); setInterval(() => { if (!$('room').hidden && !$('room').classList.contains('away')) follow(); }, 500);
}
