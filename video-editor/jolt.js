// The second hook: most people who stay after the first second leave between second 4 and 10, where a story explains itself. A short shot in which something is there that must not be there keeps them.
import { loudOf } from './funny.js';
import { soundOf } from './plan.js';
import { drawnBase, filmBase, DRAWN } from './first-shot.js';
import { filmOf, setLens } from './toon.js';

export const LONG = 1;
export const JOLTS = { tabi: 'May nakatayo sa tabi niya', eyes: 'Maraming mata sa dilim', scare: 'Biglang sumulpot na mukha', torn: 'Nasira ang signal' };
const { cos, floor, hypot, max, min, PI, sin } = Math;
const rnd = (n) => { const v = sin(n * 73.3 + 19.1) * 43758.5453; return v - floor(v); };
const out3 = (t) => 1 - (1 - min(1, max(0, t))) ** 3;
export const orderFor = (i, seed = 0) => Object.keys(JOLTS)[(i + seed) % 4];

export function paintJolt(ctx, w, h, t, base, kind) {
  const u = min(w, h) / 100; const far = hypot(w, h); const lay = (zoom, x = 0, y = 0) => { ctx.save(); ctx.translate(w / 2 + x, h * 0.45 + y); ctx.scale(zoom, zoom); ctx.drawImage(base, -w / 2, -h * 0.45, w, h); ctx.restore(); }; const dark = (a) => { ctx.fillStyle = `rgba(2,3,12,${a})`; ctx.fillRect(0, 0, w, h); };
  ctx.save(); ctx.fillStyle = '#03040b'; ctx.fillRect(0, 0, w, h);
  if (kind === 'tabi') { // the light goes out twice; each time the figure is nearer
    const near = t >= 0.54; const here = t >= 0.2; const off = (t > 0.12 && t < 0.2) || (t > 0.46 && t < 0.54); lay(1.08 + t * 0.1 + (near ? 0.12 : 0), near ? w * -0.05 : 0); dark(here ? 0.42 : 0.12); if (here) figure(ctx, w * (near ? 0.8 : 0.85), h * (near ? 1 : 0.8), u * (near ? 1.75 : 1.05), t); if (off) dark(0.95); const g = ctx.createRadialGradient(w * 0.42, h * 0.42, u * 20, w * 0.42, h * 0.42, far * 0.6); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(2,3,12,.85)'); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  } else if (kind === 'eyes') {
    lay(1.1 + t * 0.12); const g = ctx.createRadialGradient(w / 2, h * 0.44, u * 14, w / 2, h * 0.44, u * (92 - 40 * out3(t / 0.5))); g.addColorStop(0, 'rgba(2,3,12,.05)'); g.addColorStop(1, 'rgba(2,3,12,.97)'); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    for (let k = 0; k < 17; k++) { const a = (k / 17) * PI * 2 + rnd(k) * 0.3; const r = u * (47 + rnd(k * 3) * 30); const [x, y] = [w / 2 + cos(a) * r * 0.94, h * 0.45 + sin(a) * r * 1.35]; const open = min(1, max(0, t - 0.06 - rnd(k * 7) * 0.45) / 0.09); if (open) pair(ctx, x, y, u * (2.4 + rnd(k * 5) * 2.4), open, (rnd(k * 11) - 0.5) * 0.5, w / 2, h * 0.45); }
  } else if (kind === 'scare') {
    const go = out3((t - 0.16) / 0.26); lay(1.06 + t * 0.08, sin(t * 60) * u * 1.4 * go); dark(0.2 + 0.6 * go); if (t > 0.16) { const s = 0.16 + 1.5 * go + max(0, t - 0.42) * 0.35; mask(ctx, w / 2 + sin(t * 71) * u * 1.8 * go, h * 0.5 + cos(t * 67) * u * 1.6 * go, u * 27 * s, t); }
  } else { // the picture tears like a bad signal, and for a moment it is somebody else's
    const wild = t < 0.75 ? 1 : (1 - t) * 4; lay(1.1); const rows = 15; for (let k = 0; k < rows; k++) { const beat = floor(t * 14); const shift = rnd(k * 3 + beat * 7) > 0.45 ? (rnd(k + beat * 13) - 0.5) * w * 0.34 * wild : 0; const y = (k / rows) * h; ctx.drawImage(base, 0, (k / rows) * base.height, base.width, base.height / rows, shift, y, w, h / rows + 1); }
    ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.35 * wild; for (const [c, d] of [['#ff003c', 1], ['#00e5ff', -1]]) { ctx.save(); ctx.translate(d * u * 2.6 * wild, 0); ctx.globalAlpha = 0.16 * wild; ctx.fillStyle = c; ctx.fillRect(0, 0, w, h); ctx.restore(); } ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; if ((t > 0.3 && t < 0.42) || (t > 0.6 && t < 0.68)) { dark(0.8); mask(ctx, w / 2, h * 0.46, u * 30, t); } ctx.fillStyle = 'rgba(0,0,0,.2)'; for (let y = 0; y < h; y += 6) ctx.fillRect(0, y, w, 2);
  }
  ctx.restore();
}
function pair(ctx, x, y, r, open, turn, tx, ty) { ctx.save(); ctx.translate(x, y); ctx.rotate(turn); for (const s of [-1, 1]) { ctx.shadowColor = '#ffd9a0'; ctx.shadowBlur = r * 1.6; ctx.fillStyle = '#fff3d6'; ctx.beginPath(); ctx.ellipse(s * r * 1.25, 0, r, r * 0.72 * open, s * 0.25, 0, PI * 2); ctx.fill(); ctx.shadowBlur = 0; ctx.fillStyle = '#0a0508'; const d = hypot(tx - x, ty - y) || 1; ctx.beginPath(); ctx.ellipse(s * r * 1.25 + ((tx - x) / d) * r * 0.35, ((ty - y) / d) * r * 0.2, r * 0.26, r * 0.55 * open, 0, 0, PI * 2); ctx.fill(); } ctx.restore(); }
// A shadow that stands up: thin as a stick, arms down to the knees, two points of light in a round head. x, y: where its feet are.
function figure(ctx, x, y, u, t) {
  const sway = sin(t * 7) * u * 0.9; ctx.save(); ctx.translate(x, y); ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = '#04050d'; ctx.fillStyle = '#04050d'; ctx.shadowColor = 'rgba(120,170,255,.6)'; ctx.shadowBlur = u * 2; const line = (wide, ...p) => { ctx.lineWidth = u * wide; ctx.beginPath(); p.forEach(([a, b], i) => (i ? ctx.lineTo(a * u + sway * min(1, -b / 60), b * u) : ctx.moveTo(a * u + sway * min(1, -b / 60), b * u))); ctx.stroke(); };
  line(4.4, [-6, 0], [-4, -22], [-2.5, -44]); line(4.4, [6, 0], [4, -22], [2.5, -44]); line(9, [0, -45], [0, -66]); line(3.2, [0, -66], [0, -76]);
  for (const s of [-1, 1]) { line(3.6, [s * 4, -67], [s * 12, -52], [s * 10, -30]); for (let k = -1; k < 2; k++) line(1.3, [s * 10, -30], [s * (10 + k * 3), -20]); }
  ctx.beginPath(); ctx.ellipse(sway * 1.3, -u * 83, u * 8, u * 9.5, 0, 0, PI * 2); ctx.fill(); ctx.shadowColor = '#fff'; ctx.shadowBlur = u * 3; ctx.fillStyle = '#fff'; for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(sway * 1.3 + s * u * 3.1, -u * 84, u * 1.35, 0, PI * 2); ctx.fill(); } ctx.restore();
}
// A pale face like a mask, with a mouth that is far too wide. Nothing bloody.
function mask(ctx, x, y, r, t) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(sin(t * 38) * 0.05); let g = ctx.createRadialGradient(0, -r * 0.2, r * 0.1, 0, 0, r * 1.35); g.addColorStop(0, '#f4f1ea'); g.addColorStop(0.7, '#b9b7c4'); g.addColorStop(1, '#4a4c63'); ctx.shadowColor = '#000'; ctx.shadowBlur = r * 0.5; ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(0, 0, r * 0.86, r * 1.22, 0, 0, PI * 2); ctx.fill(); ctx.shadowBlur = 0;
  for (const s of [-1, 1]) { ctx.fillStyle = '#05050c'; ctx.beginPath(); ctx.ellipse(s * r * 0.36, -r * 0.3, r * 0.25, r * 0.33, s * -0.14, 0, PI * 2); ctx.fill(); ctx.fillStyle = '#fff'; ctx.shadowColor = '#fff'; ctx.shadowBlur = r * 0.12; ctx.beginPath(); ctx.arc(s * r * 0.36, -r * 0.28, r * 0.055, 0, PI * 2); ctx.fill(); ctx.shadowBlur = 0; }
  ctx.fillStyle = '#07060d'; ctx.beginPath(); ctx.moveTo(-r * 0.62, r * 0.2); ctx.quadraticCurveTo(0, r * 0.46, r * 0.62, r * 0.2); ctx.quadraticCurveTo(r * 0.36, r * 1.06, 0, r * 1.06); ctx.quadraticCurveTo(-r * 0.36, r * 1.06, -r * 0.62, r * 0.2); ctx.fill(); ctx.fillStyle = '#e8e5dc'; for (let k = -4; k <= 4; k++) { const tx = k * r * 0.125; const ty = r * (0.335 - (k * k) * 0.0075); ctx.beginPath(); ctx.moveTo(tx - r * 0.052, ty); ctx.lineTo(tx + r * 0.052, ty); ctx.lineTo(tx, ty + r * 0.13); ctx.fill(); } ctx.restore();
}
const HEARD = { tabi: [['Boom', 0.19, 0.7], ['Dun dun dun', 0.52, 0.9]], eyes: [['Sub drop', 0, 0.8], ['Tibok ng puso', 0.2, 0.9]], scare: [['Boom', 0.2, 1], ['Dun dun dun', 0.3, 0.7]], torn: [['Scratch ng plaka', 0, 0.7], ['Boom', 0.3, 0.8]] };
// Where they belong: before the viewers leave, and again later, always at the beginning of a word and never near another one, the first shot or the end.
export function spotsFor(total, count, words = [], first = 4.2) { const list = []; const places = [first, total * 0.52, total * 0.76].slice(0, count); for (const want of places) { const near = words.filter((w) => Math.abs(w.start - want) < 0.9).sort((a, b) => Math.abs(a.start - want) - Math.abs(b.start - want))[0]; const at = near ? near.start : want; if (at > 2 && at < total - 3.4 && list.every((x) => at - x > 2.6)) list.push(Math.round(at * 100) / 100); } return list; }

// from(at): { scene, style, who, count, story } of the scene at that time, or { film, at }. Returns how many were laid in.
export async function putJolts(ed, { spots, kind = '', seed = 0, shape, from, tell = () => {}, stopped = () => false }) {
  const made = []; const sounds = [];
  for (const [i, at] of spots.entries()) {
    const what = Object.hasOwn(JOLTS, kind) ? kind : orderFor(i, seed); const given = from(at); const base = given.scene && DRAWN.includes(given.style) ? await drawnBase(given.scene, given, 'mid') : given.film ? await filmBase(given.film, given.at) : null; if (!base) continue; const cut = document.createElement('canvas'); const c = cut.getContext('2d'); setLens(null);
    const blob = await filmOf((ctx, w, h, t) => { const { image, tall } = base.at(w, h, t); if (cut.width !== w || cut.height !== h) { cut.width = w; cut.height = h; } const k = tall ? 1 : max(w / image.width, h / image.height); if (tall) c.drawImage(image, 0, 0); else c.drawImage(image, (w - image.width * k) / 2, (h - image.height * k) / 2, image.width * k, image.height * k); paintJolt(ctx, w, h, t, cut, what); }, shape, LONG, (_, part) => tell(`Ginagawa ang pasabog ${i + 1} sa ${spots.length}: ${Math.round(part * 100)}%`), stopped, null); if (!blob) break;
    const { src } = await ed.openFile(new File([blob], `Pasabog ${i + 1}.mp4`, { type: 'video/mp4' })); made.push({ id: ed.newId(), src, kind: 'video', start: at, end: at + LONG, in: 0, x: 50, y: 50, size: 100, tall: 100, angle: 0, opacity: 1, shape: 'none', border: false, enter: 'none', volume: 0, cut: 'none', by: 'jolt', jolt: what });
    HEARD[what].forEach(([name, later, part], n) => { const s = soundOf(name, n, at + later, loudOf(name) * part, ed.newId); if (s) sounds.push({ ...s, by: 'jolt' }); });
  }
  if (made.length) ed.put({ overlays: [...ed.overlays.filter((o) => o.by !== 'jolt'), ...made], sounds: [...ed.sounds.filter((s) => s.by !== 'jolt'), ...sounds].sort((a, b) => a.start - b.start) }); return made;
}
// The end that runs into the beginning: the first shot comes back for a moment, so that a video that starts again seems to go on.
export function loopEnd(ed, total) {
  const first = ed.overlays.find((o) => o.first); const clip = ed.clips[0]; const long = 0.55; const start = Math.max(0, total - long); const src = first?.src || clip.src; const from = first ? 0 : clip.in; if (total < 6) return false;
  const whoosh = soundOf('Baligtad', 0, Math.max(0, total - 1.05), loudOf('Baligtad') * 0.8, ed.newId); ed.put({ overlays: [...ed.overlays.filter((o) => o.by !== 'loop'), { id: ed.newId(), src, kind: first ? 'video' : clip.kind, start, end: total, in: from, x: 50, y: 50, size: 100, tall: 100, angle: 0, opacity: 1, shape: 'none', border: false, enter: 'none', volume: 0, cut: 'none', speed: 0.2, by: 'loop' }], sounds: [...ed.sounds.filter((s) => s.by !== 'loop'), ...(whoosh ? [{ ...whoosh, by: 'loop' }] : [])].sort((a, b) => a.start - b.start), texts: ed.texts.map((t) => (t.by === 'cta' && t.end > start ? { ...t, start: Math.max(0, t.start - long), end: start } : t)) }); return true;
}
// The mark of a series: name and number in a corner, and at the end what comes next.
export function putSeries(ed, { name, n, next }, total) {
  const texts = ed.texts.filter((t) => t.by !== 'series'); const label = [name.trim().toUpperCase().slice(0, 30), Number(n) > 0 ? `CASE #${String(n).padStart(3, '0')}` : ''].filter(Boolean).join('  '); if (label) texts.push({ text: label, kind: '', start: 1.5, end: Math.min(5, total), x: 50, y: 9, size: 4.4, color: '#ffffff', by: 'series' }); if (next.trim() && total > 8) texts.push({ text: next.trim().slice(0, 60).toUpperCase(), kind: 'kinetic', start: total - 2.2, end: total - 0.5, x: 50, y: 14, size: 9, color: '#ffe04a', by: 'series' }); ed.put({ texts: next.trim() ? texts.filter((t) => !(t.by === 'cta' && t.end > total - 2.4)) : texts }); return label;
}
