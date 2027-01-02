// The room around the preview of the Editor: Cybernetic Lab, Metaverse OS, quantum particles, smoke, a storm, a portal. It is only the workspace: it lies behind the picture, is never drawn on the video and is not in the export.
// It rests while the video plays or is exported, so that the phone has its power for that.
import { next as nextPicture } from './pace.js';

const KEY = 'editor-room'; const TAU = Math.PI * 2;
export const ROOMS = [['cinema', 'Cinematic dark'], ['lab', 'Cybernetic Lab'], ['metaverse', 'Metaverse OS'], ['quantum', 'Quantum particles'], ['smoke', 'Holographic smoke'], ['storm', 'Kidlat at shockwave'], ['portal', 'Dimensional portal']];
const rnd = (n) => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
const glow = (c, x, y, r, colour, power) => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${colour},${power})`); g.addColorStop(1, `rgba(${colour},0)`); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); };
const ring = (c, x, y, r, from, long, wide, colour) => { c.beginPath(); c.arc(x, y, r, from, from + long); c.lineWidth = wide; c.strokeStyle = colour; c.stroke(); };
// Each: (ctx, width, height, seconds). The middle belongs to the picture, so what is worth seeing stands at its sides.
const DRAW = {
  lab(c, w, h, t) {
    c.strokeStyle = 'rgba(63,224,255,.13)'; c.lineWidth = 1; c.beginPath(); for (let x = (w / 2) % 28; x < w; x += 28) { c.moveTo(x, 0); c.lineTo(x, h); } for (let y = 0; y < h; y += 28) { c.moveTo(0, y); c.lineTo(w, y); } c.stroke();
    const scan = ((t * 0.09) % 1.2) * h; const g = c.createLinearGradient(0, scan - 50, 0, scan); g.addColorStop(0, 'rgba(63,224,255,0)'); g.addColorStop(1, 'rgba(63,224,255,.13)'); c.fillStyle = g; c.fillRect(0, scan - 50, w, 50);
    for (const side of [0.15, 0.85]) { const [x, y, r] = [w * side, h * 0.42, Math.min(w * 0.11, h * 0.24)]; glow(c, x, y, r * 1.7, '63,224,255', 0.16); ring(c, x, y, r, t * 0.3, 4.4, 2, 'rgba(127,234,255,.75)'); ring(c, x, y, r * 0.78, -t * 0.5, 2.3, 1.5, 'rgba(255,196,90,.7)'); ring(c, x, y, r * 0.56, t * 0.8, 3.4, 1, 'rgba(127,234,255,.55)'); for (let i = 0; i < 24; i++) { const a = (i / 24) * TAU; const k = 1.07 + 0.09 * rnd(i + Math.floor(t * 2)); c.beginPath(); c.moveTo(x + Math.cos(a) * r * 1.05, y + Math.sin(a) * r * 1.05); c.lineTo(x + Math.cos(a) * r * k, y + Math.sin(a) * r * k); c.strokeStyle = 'rgba(63,224,255,.55)'; c.stroke(); } }
  },
  metaverse(c, w, h, t) {
    const low = h * 0.6; glow(c, w / 2, low, w * 0.5, '120,90,255', 0.3); c.strokeStyle = 'rgba(88,184,255,.42)'; c.lineWidth = 1; c.beginPath(); for (let i = -12; i <= 12; i++) { c.moveTo(w / 2 + i * w * 0.028, low); c.lineTo(w / 2 + i * w * 0.2, h); } for (let i = 0; i < 9; i++) { const z = ((i + t * 0.25) % 9) / 9; const y = low + (h - low) * z * z; c.moveTo(0, y); c.lineTo(w, y); } c.stroke();
    for (let i = 0; i < 6; i++) { const side = i % 2; const [x, y, bw, bh] = [side ? w * (0.79 + 0.04 * rnd(i)) : w * (0.04 + 0.04 * rnd(i)), h * (0.08 + 0.17 * Math.floor(i / 2)) + Math.sin(t * 0.7 + i) * 4, w * 0.13, h * 0.12]; c.fillStyle = 'rgba(70,110,220,.14)'; c.fillRect(x, y, bw, bh); c.strokeStyle = 'rgba(126,190,255,.5)'; c.strokeRect(x, y, bw, bh); c.fillStyle = 'rgba(150,205,255,.42)'; for (let k = 0; k < 3; k++) c.fillRect(x + 6, y + 6 + k * (bh / 3.6), (bw - 12) * (0.35 + 0.6 * rnd(i * 7 + k + Math.floor(t * 0.6))), 2.5); }
  },
  quantum(c, w, h, t) {
    const at = (i) => [w * rnd(i) + Math.sin(t * 0.3 + i) * 14, h * rnd(i + 90) + Math.cos(t * 0.26 + i * 1.7) * 14]; const many = Math.min(54, Math.round(w / 15)); const all = Array.from({ length: many }, (_, i) => at(i)); c.lineWidth = 1;
    for (let i = 0; i < many; i++) for (let k = i + 1; k < many; k++) { const d = Math.hypot(all[i][0] - all[k][0], all[i][1] - all[k][1]); if (d < 74) { c.strokeStyle = `rgba(77,216,255,${(0.34 * (1 - d / 74)).toFixed(3)})`; c.beginPath(); c.moveTo(...all[i]); c.lineTo(...all[k]); c.stroke(); } }
    all.forEach(([x, y], i) => { const k = 0.5 + 0.5 * Math.sin(t * 1.4 + i * 2); glow(c, x, y, 7 + 5 * k, i % 5 ? '77,216,255' : '200,120,255', 0.55); c.fillStyle = '#dff8ff'; c.fillRect(x - 1, y - 1, 2, 2); });
  },
  smoke(c, w, h, t) { c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 16; i++) { const k = (rnd(i) + t * (0.012 + 0.014 * rnd(i + 5))) % 1; const x = (i % 2 ? w * (0.72 + 0.3 * rnd(i + 20)) : w * (0.28 * rnd(i + 20))) + Math.sin(t * 0.25 + i) * 22; glow(c, x, h * (1.1 - k * 1.15), Math.min(w, h) * (0.16 + 0.3 * k), i % 3 ? '69,190,255' : '230,110,220', 0.2 * Math.sin(Math.PI * k)); } },
  storm(c, w, h, t) { // slow and soft: nothing blinks
    glow(c, w * 0.12, 0, w * 0.3, '90,130,255', 0.2); glow(c, w * 0.88, 0, w * 0.3, '90,130,255', 0.2); for (const side of [0, 1]) { const turn = (t + side * 2.6) / 5.2; const n = Math.floor(turn) + side * 31; const k = turn % 1; const power = Math.sin(Math.PI * Math.min(1, k * 2)) ** 2; if (k > 0.5) continue; let [x, y] = [side ? w * (0.8 + 0.14 * rnd(n)) : w * (0.06 + 0.14 * rnd(n)), 0]; c.beginPath(); c.moveTo(x, y); for (let i = 1; i < 13; i++) { x += (rnd(n * 13 + i) - 0.5) * w * 0.055; y = (h * 0.8 * i) / 12; c.lineTo(x, y); } c.lineJoin = 'round'; c.strokeStyle = `rgba(110,150,255,${0.28 * power})`; c.lineWidth = 7; c.stroke(); c.strokeStyle = `rgba(226,236,255,${0.85 * power})`; c.lineWidth = 1.6; c.stroke(); glow(c, x, y, 46, '150,180,255', 0.3 * power); }
    for (let i = 0; i < 3; i++) { const k = (t / 7 + i / 3) % 1; c.beginPath(); c.ellipse(w / 2, h * 0.86, w * 0.62 * k, h * 0.2 * k, 0, 0, TAU); c.strokeStyle = `rgba(111,214,255,${0.5 * (1 - k)})`; c.lineWidth = 2; c.stroke(); }
  },
  portal(c, w, h, t) { const [x, y] = [w / 2, h * 0.47]; c.globalCompositeOperation = 'lighter'; glow(c, x, y, h * 0.75, '150,80,255', 0.34); for (let i = 0; i < 9; i++) { c.save(); c.translate(x, y); c.rotate(Math.sin(t * 0.1) * 0.1); c.scale(1.5, 1); const r = h * (0.4 + 0.028 * i); c.beginPath(); for (let k = 0; k <= 60; k++) { const a = (k / 60) * TAU; const q = r + Math.sin(a * 5 + t * 0.9 + i) * 4 + Math.sin(a * 9 - t * 0.7 + i * 2) * 3; if (k) c.lineTo(Math.cos(a) * q, Math.sin(a) * q); else c.moveTo(Math.cos(a) * q, Math.sin(a) * q); } c.restore(); c.strokeStyle = `rgba(${i % 2 ? '190,110,255' : '90,190,255'},${0.34 - i * 0.03})`; c.lineWidth = 2; c.stroke(); } },
};
// For the tests and the small samples.
export function drawRoom(c, id, t) { const { width: w, height: h } = c.canvas; c.save(); c.clearRect(0, 0, w, h); DRAW[id]?.(c, w, h, t); c.restore(); }

export function createRoom({ ed, home }) {
  const stage = ed.canvas.parentElement; const canvas = document.createElement('canvas'); canvas.className = 'ed-room'; canvas.setAttribute('aria-hidden', 'true'); stage.prepend(canvas); const c = canvas.getContext('2d'); const calm = matchMedia('(prefers-reduced-motion:reduce)');
  let room = 'cinema'; try { const was = localStorage.getItem(KEY); if (ROOMS.some(([id]) => id === was)) room = was; } catch { /* the usual one */ } let last = 0; let time = 3; let going = false;
  const fit = () => { const w = Math.round(Math.min(860, stage.clientWidth)); const h = Math.round((w * stage.clientHeight) / Math.max(1, stage.clientWidth)); if (!w || (canvas.width === w && canvas.height === h)) return; Object.assign(canvas, { width: w, height: h || 1 }); drawRoom(c, room, time); };
  function loop(now) { if (room === 'cinema' || calm.matches) { going = false; return; } nextPicture(loop, 62, canvas); if (now - last < 55) return; const by = Math.min(0.1, (now - last) / 1000); last = now; if (ed.player.playing || document.querySelector('.tools')?.disabled || document.querySelector('dialog[open]')) return; time += by; drawRoom(c, room, time); }
  const start = () => { drawRoom(c, room, time); if (!going && room !== 'cinema') { going = true; requestAnimationFrame(loop); } };
  const list = home;
  for (const [id, name] of ROOMS) { const b = Object.assign(document.createElement('button'), { type: 'button' }); const s = Object.assign(document.createElement('canvas'), { width: 200, height: 112 }); drawRoom(s.getContext('2d'), id, 4.2); b.append(s, name); b.setAttribute('aria-pressed', String(id === room)); b.addEventListener('click', () => { room = id; try { localStorage.setItem(KEY, id); } catch { /* until the page is closed */ } for (const o of list.children) o.setAttribute('aria-pressed', String(o === b)); start(); }); list.append(b); }
  new ResizeObserver(fit).observe(stage); fit(); start(); return { get room() { return room; } };
}
