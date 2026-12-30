// The first second of a video. A still thing or a smiling person loses the viewer at once, so a shot of its own stands there: a frightened face that comes at the viewer, with a hit in the sound, and the words above the eyes, not on them.
import { loudOf } from './funny.js';
import { soundOf } from './plan.js';
import { filmOf, drawToon, planScene, readyScene, setLens } from './toon.js';

export const LONG = 1.3;
export const FIRSTS = { rush: 'Bumubulusok sa mukha', hands: 'May kamay mula sa dilim', crack: 'Nababasag ang screen', eyes: 'Mata lang sa dilim', flip: 'Baligtad, tapos bumabalik' };
const { cos, exp, floor, hypot, max, min, PI, sin } = Math;
const rnd = (n) => { const v = sin(n * 91.7 + 47.3) * 43758.5453; return v - floor(v); };
const out3 = (t) => 1 - (1 - min(1, max(0, t))) ** 3;
// Which one belongs to the story.
export function kindFor(text) {
  const t = String(text || ''); if (/\b(anino|multo|dilim|kasama|likod|shadow|ghost|behind|follow\w*|dark\w*|haunt\w*)\b/i.test(t)) return 'hands'; if (/\b(salamin|cellphone|telepono|phone|screen|text|mensahe|message|tawag|call|mirror|glitch|basag\w*)\b/i.test(t)) return 'crack';
  if (/\b(tulog|gising|gumising|panaginip|dream\w*|sleep\w*|woke|wake|nakatingin|nanonood|watch\w*)\b/i.test(t)) return 'eyes'; if (/\b(bukas|kahapon|oras|baligtad|tomorrow|yesterday|time|clock|loop)\b/i.test(t)) return 'flip'; return 'rush';
}
// Works over a finished picture `base`. eye: where the eyes are, as parts of the frame.
export function paintFirst(ctx, w, h, t, base, kind, eye = { x: 0.5, y: 0.5 }) {
  const [ex, ey] = [eye.x * w, eye.y * h]; const far = hypot(w, h); const hitAt = { rush: 0.34, hands: 0.5, crack: 0.26, eyes: 0.42, flip: 0.46 }[kind] ?? 0.34; const since = t - hitAt; const hit = since < 0 ? 0 : exp(-since * 7); const slow = max(0, since) * 0.09;
  const lay = (zoom, turn = 0, alpha = 1) => { const x = sin(t * 63) * hit * w * 0.028; const y = cos(t * 57) * hit * w * 0.022; ctx.save(); ctx.globalAlpha = alpha; ctx.translate(ex + x, ey + y); ctx.rotate(turn + sin(t * 49) * hit * 0.02); ctx.scale(zoom, zoom); ctx.drawImage(base, -ex, -ey, w, h); ctx.restore(); };
  ctx.save(); ctx.fillStyle = '#04060e'; ctx.fillRect(0, 0, w, h);
  if (kind === 'flip') { const p = min(1, t / hitAt); const turn = PI * (1 - out3(p)); lay(1.42 + 0.35 * sin(p * PI) + slow, turn); }
  else if (kind === 'eyes') lay(1.5 - 0.22 * out3(t / hitAt) + hit * 0.16 + slow);
  else if (kind === 'hands') lay(1.06 + 0.13 * out3(t / hitAt) + hit * 0.1 + slow);
  else if (kind === 'crack') lay(1.05 + 0.05 * (t / LONG) + hit * 0.14 + slow);
  else { const p = out3(t / hitAt); const zoom = 1.02 + 0.44 * p + hit * 0.1 + slow; lay(zoom); if (p < 0.97) for (let k = 1; k <= 4; k++) lay(zoom * (1 + k * 0.045 * (1 - p)), 0, 0.22); }
  // The room goes dark around the face, so the eyes are the brightest place.
  let g = ctx.createRadialGradient(ex, ey, min(w, h) * 0.3, ex, ey, far * 0.62); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(2,3,12,.86)'); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h); g = ctx.createLinearGradient(0, 0, 0, h * 0.34); g.addColorStop(0, 'rgba(2,3,12,.82)'); g.addColorStop(1, 'rgba(2,3,12,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h * 0.34); // for the words
  if (kind === 'eyes') { const open = min(1, max(0, t - 0.12) / (hitAt - 0.12)); const tall = h * (0.075 + 0.95 * open ** 2.2); const soft = h * 0.03; for (const [a, b] of [[0, ey - tall], [ey + tall, h]]) { if (b - a > 0) { ctx.fillStyle = '#02030a'; ctx.fillRect(0, a, w, b - a); } } if (open < 1) for (const s of [-1, 1]) { const y = ey + s * tall; g = ctx.createLinearGradient(0, y, 0, y - s * soft); g.addColorStop(0, '#02030a'); g.addColorStop(1, 'rgba(2,3,10,0)'); ctx.fillStyle = g; ctx.fillRect(0, s > 0 ? y - soft : y, w, soft); } }
  if (kind === 'hands') for (const s of [-1, 1]) hand(ctx, w, h, t, s, ex, ey, hitAt);
  if (kind === 'crack' && since >= 0) crack(ctx, w, h, since, ex, ey, far);
  if (kind === 'rush' || kind === 'flip') { ctx.fillStyle = '#fff'; for (let k = 0; k < 40; k++) { const a = (k / 40) * PI * 2 + rnd(k) * 0.12; const from = far * (0.4 + rnd(k * 3) * 0.16); const wide = far * 0.008 * (0.4 + rnd(k * 7)); ctx.globalAlpha = min(0.7, (since < 0 ? t / hitAt : hit) * 0.7); ctx.beginPath(); ctx.moveTo(ex + cos(a) * from, ey + sin(a) * from); ctx.lineTo(ex + cos(a) * far - sin(a) * wide, ey + sin(a) * far + cos(a) * wide); ctx.lineTo(ex + cos(a) * far + sin(a) * wide, ey + sin(a) * far - cos(a) * wide); ctx.fill(); } }
  if (since >= 0 && since < 0.09) { ctx.globalAlpha = 0.2 * (1 - since / 0.09); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, w, h); } // one flash, no flicker
  ctx.restore();
}
// A dark hand with long fingers that closes around the face from the side.
function hand(ctx, w, h, t, s, ex, ey, hitAt) {
  const come = out3(t / hitAt); const u = (min(w, h) / 100) * 1.75; const x = ex + s * (w * 0.7 - w * 0.25 * come); const y = ey + h * 0.27; ctx.save(); ctx.translate(x, y + sin(t * 9 + s) * u * 0.5); ctx.scale(s, 1); ctx.strokeStyle = '#03040b'; ctx.fillStyle = '#03040b'; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.shadowColor = 'rgba(90,150,255,.55)'; ctx.shadowBlur = u * 1.1;
  ctx.beginPath(); ctx.ellipse(u * 8, 0, u * 13, u * 15, 0, 0, PI * 2); ctx.fill(); ctx.lineWidth = u * 17; ctx.beginPath(); ctx.moveTo(u * 10, u * 6); ctx.lineTo(u * 60, u * 46); ctx.stroke();
  for (let k = 0; k < 5; k++) { const a = -2.52 + k * 0.36; const curl = 0.25 + 0.4 * come + sin(t * 13 + k * 1.7) * 0.05; const long = u * [17, 22, 24, 21, 15][k]; const [x1, y1] = [u * 3 + cos(a) * long * 0.62, -u * 5 + k * u * 2.6 + sin(a) * long * 0.62]; const [x2, y2] = [x1 + cos(a - curl) * long * 0.7, y1 + sin(a - curl) * long * 0.7]; ctx.lineWidth = u * 6; ctx.beginPath(); ctx.moveTo(u * 5, -u * 4 + k * u * 3); ctx.lineTo(x1, y1); ctx.stroke(); ctx.lineWidth = u * 4.6; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); ctx.beginPath(); ctx.moveTo(x2 + u * 1.4, y2 + u); ctx.lineTo(x2 + cos(a - curl) * u * 6, y2 + sin(a - curl) * u * 6); ctx.lineTo(x2 - u * 1.4, y2 - u); ctx.fill(); }
  ctx.restore();
}
// The glass in front of the viewer breaks.
function crack(ctx, w, h, since, ex, ey, far) {
  const [cx, cy] = [ex + w * 0.14, ey + h * 0.12]; const grow = min(1, since / 0.07); ctx.save(); ctx.lineCap = 'round';
  const rays = Array.from({ length: 15 }, (_, k) => { const a = (k / 15) * PI * 2 + (rnd(k * 5) - 0.5) * 0.3; let [x, y, turn] = [cx, cy, a]; const path = [[x, y]]; for (let i = 1; i < 8; i++) { turn = a + (rnd(k * 17 + i) - 0.5) * 0.7; const step = far * 0.085 * grow * (0.7 + rnd(k + i * 3) * 0.6); x += cos(turn) * step; y += sin(turn) * step; path.push([x, y]); } return path; });
  const line = (path) => { ctx.beginPath(); path.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke(); };
  for (const [colour, wide, dx] of [['rgba(0,0,0,.75)', 0.0085, 0.0022], ['rgba(225,240,255,.95)', 0.0036, 0]]) { ctx.strokeStyle = colour; ctx.lineWidth = w * wide; ctx.save(); ctx.translate(w * dx, w * dx); rays.forEach(line); for (const ring of [1, 2, 4]) for (let k = 0; k < rays.length; k++) if (rnd(k * 7 + ring) > 0.28) line([rays[k][ring], rays[(k + 1) % rays.length][ring]]); ctx.restore(); }
  for (let k = 0; k < rays.length; k += 2) { const next = rays[(k + 1) % rays.length]; ctx.fillStyle = `rgba(200,225,255,${0.05 + rnd(k) * 0.13})`; ctx.beginPath(); ctx.moveTo(...rays[k][1]); ctx.lineTo(...rays[k][4]); ctx.lineTo(...next[4]); ctx.lineTo(...next[1]); ctx.fill(); } ctx.fillStyle = '#eaf4ff'; ctx.beginPath(); ctx.arc(cx, cy, w * 0.012, 0, PI * 2); ctx.fill(); ctx.restore();
}
// The sounds: loud from the first moment, and nothing falls silent before the story goes on.
const HEARD = { rush: [['Boom', 0, 0.7], ['Whoosh', 0, 0.8], ['Boom', 0.33, 1]], hands: [['Boom', 0, 0.9], ['Dun dun dun', 0.04, 0.7], ['Boom', 0.49, 0.8]], crack: [['Boom', 0, 0.85], ['Basag na salamin', 0.25, 1]], eyes: [['Sub drop', 0, 0.9], ['Boom', 0.41, 0.9]], flip: [['Boom', 0, 0.6], ['Baligtad', 0, 0.8], ['Boom', 0.45, 1]] };
export const heardFirst = (kind) => [...(HEARD[kind] || HEARD.rush), ['Tibok ng puso', 0.62, 0.7], ['Whoosh', LONG - 0.12, 0.55]];

/* ---------- the shot ---------- */

// Where the eyes stand, and how much taller than the frame the picture is drawn, so that there is room for the words above.
export const SEEN = { komiks: { eye: { x: 0.5, y: 0.39 }, more: 1.2 }, bloke: { eye: { x: 0.5, y: 0.39 }, more: 1.2 }, piksel: { eye: { x: 0.61, y: 0.46 }, more: 1.42 }, block: { eye: { x: 0.5, y: 0.39 }, more: 1.2 } };
// The same person in the same place as in the first scene, drawn close and frightened. Taller than the frame and cut below, so that the head stands under the words.
export async function drawnBase(scene, { style, who, count, story }, view = 'face') {
  const plan = planScene({ ...scene, draw: { ...(scene.draw || {}), act: 'surprised' } }, 0, count, story, who, style); Object.assign(plan, { act: 'surprised', say: 'bigla', angle: style === 'komiks' || view !== 'face' ? '' : 'mukha', items: [], n: 1 }); if (plan.who?.kind === 'nobody') return null; plan.shots = new Proxy({}, { get: () => [{ ...(view === 'face' && style !== 'piksel' && { view }), kind: view, n: view === 'face' ? 1 : 0, from: 0, to: style === 'komiks' ? 1.3 : 40 }], set: () => true });
  await readyScene(plan); const c = document.createElement('canvas'); const x = c.getContext('2d'); const { eye, more } = view === 'face' ? SEEN[style] : { eye: { x: 0.5, y: 0.45 }, more: 1 }; return { eye, at: (w, h, t) => { const tall = Math.round(h * more); if (c.width !== w || c.height !== tall) { c.width = w; c.height = tall; } drawToon(x, w, tall, 0.5 + t, 4, plan); return { image: c, tall }; } };
}
// A moment of a film, moving, or a photo. at: from which second; without it a little after the middle.
export async function filmBase(src, at) {
  const mb = await import('./vendor/mediabunny.js'); const blob = src; let image; // a file, also one of another window
  if (blob.type.startsWith('image/')) image = await createImageBitmap(blob); else { const input = new mb.Input({ formats: mb.ALL_FORMATS, source: new mb.BlobSource(blob) }); const track = await input.getPrimaryVideoTrack(); if (!track) return null; const long = await track.computeDuration(); const from = Math.max(0, Math.min(long - LONG, at ?? long * 0.5)); const wide = await track.getDisplayWidth(); const list = []; for await (const f of new mb.CanvasSink(track, { width: Math.min(720, wide), poolSize: 0 }).canvases(from, from + LONG)) if (!list.length || f.timestamp - list.at(-1).t > 0.06) list.push({ t: f.timestamp, image: f.canvas }); if (!list.length) { const f = await new mb.CanvasSink(track, { poolSize: 0 }).getCanvas(from); if (f) list.push({ t: from, image: f.canvas }); } if (!list.length) return null; const zero = list[0].t; return { eye: { x: 0.5, y: 0.44 }, at: (w, h, t) => ({ image: (list.findLast((f) => f.t - zero <= t + 0.001) || list[0]).image, tall: 0 }) }; }
  return image ? { eye: { x: 0.5, y: 0.44 }, at: () => ({ image, tall: 0 }) } : null;
}
export const DRAWN = ['komiks', 'bloke', 'piksel', 'block']; // the styles that have a view of the face; the others give a still from the finished scene
// Makes the shot. from: { scene, style, who, count, story } for a drawing, or { film } for anything else. Returns the MP4, or null.
export async function filmFirst(from, { shape, kind, onFrame = () => {}, stopped = () => false }) {
  const base = from.scene && DRAWN.includes(from.style) ? await drawnBase(from.scene, from) : from.film ? await filmBase(from.film, from.at) : null; if (!base) return null; const cut = document.createElement('canvas'); const c = cut.getContext('2d'); setLens(null);
  return filmOf((ctx, w, h, t) => {
    const { image, tall } = base.at(w, h, t); if (cut.width !== w || cut.height !== h) { cut.width = w; cut.height = h; } const k = tall ? 1 : max(w / image.width, h / image.height); if (tall) c.drawImage(image, 0, 0); else c.drawImage(image, (w - image.width * k) / 2, (h - image.height * k) / 2, image.width * k, image.height * k);
    paintFirst(ctx, w, h, t, cut, kind, base.eye);
  }, shape, LONG, onFrame, stopped, null);
}
// Lays the shot over the beginning, with its sounds. The voice begins as before.
export async function putFirst(ed, blob, kind) {
  const { src } = await ed.openFile(new File([blob], 'Unang segundo.mp4', { type: 'video/mp4' })); const mine = (x) => x.by === 'hook'; const loud = (s) => s.start < LONG && ['thrill', 'hook'].includes(s.by);
  const sounds = heardFirst(kind).map(([name, at, part], i) => soundOf(name, i, at, loudOf(name) * part, ed.newId)).filter(Boolean).map((s) => ({ ...s, by: 'hook' }));
  ed.put({ overlays: [{ id: ed.newId(), src, kind: 'video', start: 0, end: LONG, in: 0, x: 50, y: 50, size: 100, tall: 100, angle: 0, opacity: 1, shape: 'none', border: false, enter: 'none', volume: 0, cut: 'none', by: 'hook', first: kind }, ...ed.overlays.filter((o) => !mine(o))], sounds: [...ed.sounds.filter((s) => !loud(s)), ...sounds].sort((a, b) => a.start - b.start) });
}

/* ---------- is the first second strong? ---------- */

// facts: the project; seen: { moves: how much the picture changes, 0 to 1; light: the spread of light and dark, 0 to 255 }. Five things, two points each. Pure.
export function firstScore({ texts = [], sounds = [], captions = [] }, seen) {
  const words = captions.flat(); const title = texts.find((t) => t.kind !== 'vfx' && t.start < 0.15 && t.text); const many = title ? String(title.text).trim().split(/\s+/).length : 0; const heard = [...sounds.map((s) => s.start), ...words.filter((w) => w.start < 1.3).map((w) => w.start)].filter((t) => t < 1.3).sort((a, b) => a - b); const gap = heard.length ? Math.max(heard[0], ...heard.slice(1).map((t, i) => t - heard[i]), 1.3 - heard.at(-1)) : 1.3;
  const list = [['Gumagalaw agad', seen.moves > 0.035 ? 2 : seen.moves > 0.015 ? 1 : 0, 'Halos hindi gumagalaw ang larawan'], ['Malinaw ang larawan', seen.light > 42 ? 2 : seen.light > 26 ? 1 : 0, 'Maputla o madilim lahat'], ['Malaking salita', many >= 2 && many <= 7 ? 2 : many ? 1 : 0, many ? 'Paikliin sa 2 hanggang 7 salita' : 'Walang salita sa unang saglit'], ['Tunog agad', heard[0] < 0.12 ? 2 : heard[0] < 0.4 ? 1 : 0, 'Tahimik ang unang saglit'], ['Walang patay na sandali', gap < 0.7 ? 2 : gap < 1 ? 1 : 0, 'May tahimik na bahagi sa unang segundo']];
  return { score: list.reduce((n, [, p]) => n + p, 0), list: list.map(([name, points, why]) => ({ name, points, why: points === 2 ? '' : why })) };
}
