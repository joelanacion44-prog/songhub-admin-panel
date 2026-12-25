// The finished design of a thumbnail: a dark stage with one strong light, a subject that stands out, letters with depth, and one thing to look at.
import { FONTS } from './styles.js';

const { cos, max, min, PI, sin, ceil } = Math;
const TAU = PI * 2;
export const canvasOf = (w, h) => Object.assign(document.createElement('canvas'), { width: ceil(w), height: ceil(h) });
// [the light behind, the strong word from, to, the block, the depth of the letters]
export const LOOKS = [
  { light: '#ff5a1f', from: '#fff36b', to: '#ffb300', block: '#e5122e', deep: '#5c0a00', dark: '#14050a' },
  { light: '#19c8ff', from: '#ffffff', to: '#8ff0ff', block: '#0a6cff', deep: '#04256b', dark: '#030a1f' },
  { light: '#b13bff', from: '#fff36b', to: '#ff9d2e', block: '#c4138f', deep: '#3d0554', dark: '#0d0420' },
  { light: '#23d977', from: '#f4ff6b', to: '#b7f000', block: '#0b8f4d', deep: '#043d22', dark: '#03120c' },
  { light: '#ff1f2e', from: '#ffffff', to: '#ffd0c8', block: '#b3001b', deep: '#3a0008', dark: '#050103' },
];
const rnd = (n) => { const v = sin(n * 91.7 + 47.3) * 43758.5453; return v - Math.floor(v); };

export function stage(ctx, W, H, look, [x, y], seed, drawn) {
  const u = min(W, H) / 1080; const copy = canvasOf(W, H); const c = copy.getContext('2d'); c.drawImage(ctx.canvas, 0, 0);
  if (drawn) { ctx.save(); ctx.filter = `blur(${7 * u}px) saturate(1.35) contrast(1.15) brightness(.62)`; ctx.drawImage(copy, -W * 0.03, -H * 0.03, W * 1.06, H * 1.06); ctx.restore(); }
  ctx.save(); ctx.globalCompositeOperation = 'multiply'; let g = ctx.createLinearGradient(0, 0, W * 0.3, H); g.addColorStop(0, look.dark); g.addColorStop(0.45, drawn ? '#a9a2c4' : '#ffffff'); g.addColorStop(1, look.dark); ctx.globalAlpha = drawn ? 0.85 : 0.35; ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.globalCompositeOperation = 'screen'; ctx.globalAlpha = drawn ? 1 : 0.22; g = ctx.createRadialGradient(x, y, 0, x, y, max(W, H) * 0.52); g.addColorStop(0, look.light); g.addColorStop(0.35, `${look.light}99`); g.addColorStop(1, `${look.light}00`); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  if (drawn) { ctx.globalAlpha = 0.16; ctx.fillStyle = '#fff'; for (let i = 0; i < 18; i++) { const a = (i / 18) * TAU + seed * 0.1; const wide = 0.05 + rnd(i + seed) * 0.07; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + cos(a) * (W + H), y + sin(a) * (W + H)); ctx.lineTo(x + cos(a + wide) * (W + H), y + sin(a + wide) * (W + H)); ctx.fill(); } }
  ctx.restore();
}
// Light at the rim of a figure and a shadow on its far side, a white edge and a glow around it.
export function figure(ctx, picture, x, y, w, h, look, u, { turn = 0, edge = 12, lit = 1 } = {}) {
  const pad = edge * u * 5; const own = canvasOf(w, h); const o = own.getContext('2d'); o.drawImage(picture, 0, 0, w, h);
  o.globalCompositeOperation = 'source-atop'; let g = o.createLinearGradient(lit > 0 ? 0 : w, 0, lit > 0 ? w : 0, h * 0.5); g.addColorStop(0, 'rgba(5,0,30,.5)'); g.addColorStop(0.5, 'rgba(5,0,30,0)'); g.addColorStop(0.8, `${look.light}00`); g.addColorStop(1, `${look.light}aa`); o.fillStyle = g; o.fillRect(0, 0, w, h); g = o.createLinearGradient(0, h * 0.55, 0, h); g.addColorStop(0, 'rgba(4,0,20,0)'); g.addColorStop(1, 'rgba(4,0,20,.6)'); o.fillStyle = g; o.fillRect(0, 0, w, h);
  const shape = canvasOf(w, h); const s = shape.getContext('2d'); s.drawImage(picture, 0, 0, w, h); s.globalCompositeOperation = 'source-in'; s.fillStyle = '#fff'; s.fillRect(0, 0, w, h);
  const all = canvasOf(w + pad * 2, h + pad * 2); const a = all.getContext('2d'); for (let i = 0; i < 28; i++) a.drawImage(shape, pad + cos((i / 28) * TAU) * edge * u, pad + sin((i / 28) * TAU) * edge * u); a.drawImage(own, pad, pad);
  ctx.save(); ctx.translate(x, y); ctx.rotate(turn); ctx.shadowColor = look.light; ctx.shadowBlur = 90 * u; ctx.drawImage(all, -all.width / 2, -all.height / 2); Object.assign(ctx, { shadowColor: 'rgba(0,0,0,.75)', shadowBlur: 46 * u, shadowOffsetX: -14 * u, shadowOffsetY: 24 * u }); ctx.drawImage(all, -all.width / 2, -all.height / 2); ctx.restore();
}
// Somebody who should not be there: a black shape behind the person, with eyes that glow. head: [x, y, how wide].
export function shadowOne(ctx, picture, x, y, w, h, [hx, hy, wide], look, u) {
  const c = canvasOf(w, h); const s = c.getContext('2d'); s.drawImage(picture, 0, 0, w, h); s.globalCompositeOperation = 'source-in'; s.fillStyle = '#030104'; s.fillRect(0, 0, w, h);
  ctx.save(); ctx.filter = `blur(${7 * u}px)`; Object.assign(ctx, { shadowColor: look.light, shadowBlur: 120 * u }); ctx.drawImage(c, x - w / 2, y - h / 2); ctx.filter = 'none'; ctx.shadowBlur = 0; ctx.globalAlpha = 0.9; ctx.drawImage(c, x - w / 2, y - h / 2); ctx.restore();
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (const side of [-1, 1]) { const [ex, ey] = [hx + side * wide * 0.21, hy]; const r = wide * 0.1; let g = ctx.createRadialGradient(ex, ey, 0, ex, ey, r * 2.6); g.addColorStop(0, `${look.light}cc`); g.addColorStop(1, `${look.light}00`); ctx.fillStyle = g; ctx.fillRect(ex - r * 5, ey - r * 5, r * 10, r * 10); ctx.save(); ctx.translate(ex, ey); ctx.rotate(side * 0.32); g = ctx.createRadialGradient(0, 0, 0, 0, 0, r * 1.5); g.addColorStop(0, '#ffffff'); g.addColorStop(0.45, '#ffe9a8'); g.addColorStop(1, look.light); ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(0, 0, r * 1.5, r * 0.62, 0, 0, TAU); ctx.fill(); ctx.restore(); }
  ctx.restore();
}
// A thick arrow, bent, from one point to another.
export function arrow(ctx, [x, y], [tx, ty], colour, u, bend = 0.3) {
  const [mx, my] = [(x + tx) / 2 - (ty - y) * bend, (y + ty) / 2 + (tx - x) * bend]; const a = Math.atan2(ty - my, tx - mx); const head = 78 * u; const [ex, ey] = [tx - cos(a) * head * 0.7, ty - sin(a) * head * 0.7];
  ctx.save(); Object.assign(ctx, { lineCap: 'round', lineJoin: 'round', shadowColor: 'rgba(0,0,0,.6)', shadowBlur: 20 * u, shadowOffsetY: 8 * u });
  for (const [c, more] of [['#ffffff', 16], [colour, 0]]) { ctx.strokeStyle = ctx.fillStyle = c; ctx.lineWidth = (40 + more) * u; ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(mx, my, ex, ey); ctx.stroke(); ctx.lineWidth = (more || 6) * u; ctx.beginPath(); ctx.moveTo(tx + cos(a) * 14 * u, ty + sin(a) * 14 * u); ctx.lineTo(tx - cos(a - 0.62) * head * 1.25, ty - sin(a - 0.62) * head * 1.25); ctx.lineTo(tx - cos(a + 0.62) * head * 1.25, ty - sin(a + 0.62) * head * 1.25); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.shadowColor = 'transparent'; }
  ctx.restore();
}
// A ring drawn by hand around the thing to look at.
export function ring(ctx, x, y, r, colour, u) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(-0.25); Object.assign(ctx, { lineCap: 'round', lineJoin: 'round', shadowColor: 'rgba(0,0,0,.6)', shadowBlur: 18 * u, shadowOffsetY: 7 * u });
  for (const [c, w] of [['#ffffff', 30], [colour, 19]]) { ctx.strokeStyle = c; ctx.lineWidth = w * u; ctx.beginPath(); for (let i = 0; i <= 70; i++) { const a = -0.4 + (i / 70) * (TAU + 0.45); const k = 1 + i * 0.0011; ctx.lineTo(cos(a) * r * 1.1 * k, sin(a) * r * 0.98 * k); } ctx.stroke(); ctx.shadowColor = 'transparent'; }
  ctx.restore();
}
// Light, sparks and a dark edge over everything but the words; then room for the words.
export function finish(ctx, W, H, look, seed, wide) {
  const u = min(W, H) / 1080; ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 46; i++) { const r = (1.2 + rnd(i + seed) ** 4 * 5) * u; const [x, y] = [rnd(i * 3 + seed) * W, H * (0.25 + rnd(i * 7 + seed) * 0.75)]; ctx.globalAlpha = 0.25 + rnd(i * 5) * 0.6; ctx.fillStyle = i % 3 ? '#ffd27a' : '#ff9a3d'; ctx.beginPath(); ctx.ellipse(x, y, r, r * (1 + rnd(i) * 3), 0.5, 0, TAU); ctx.fill(); ctx.globalAlpha *= 0.2; ctx.beginPath(); ctx.arc(x, y, r * 3.4, 0, TAU); ctx.fill(); }
  ctx.restore(); ctx.save(); let g = ctx.createRadialGradient(W / 2, H * 0.55, min(W, H) * 0.4, W / 2, H * 0.55, Math.hypot(W, H) * 0.58); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.72)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  g = wide ? ctx.createLinearGradient(0, 0, W * 0.68, 0) : ctx.createLinearGradient(0, 0, 0, H * 0.46); g.addColorStop(0, `${look.dark}ee`); g.addColorStop(0.55, `${look.dark}99`); g.addColorStop(1, `${look.dark}00`); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); ctx.restore();
}
// Letters with depth. The line with the strong word stands on a slanted block. box: [x, y, w, h].
export function title(ctx, text, font, [x, y, w, h], look, { most = 3, left = false, seed = 0 } = {}) {
  const list = text.toUpperCase().split(/\s+/).filter(Boolean); const weight = FONTS[font] || 900; let best = null;
  const cuts = (from, lines) => { if (from === list.length) { if (lines.length > 1 || list.length < 3 || most === 1) fit(lines); return; } if (lines.length === most) return; for (let to = from + 1; to <= list.length; to++) cuts(to, [...lines, list.slice(from, to).join(' ')]); };
  // Every line fills the width, so short words become large: that is what a designed title looks like.
  const fit = (lines) => { ctx.font = `${weight} 100px "${font}", sans-serif`; const sizes = lines.map((l) => (w / ctx.measureText(l).width) * 90); const small = min(...sizes); const got = sizes.map((s) => min(s, small * 1.75)); const tall = got.reduce((n, s) => n + s * 1.17, 0); const k = min(1, h / tall); const score = small * k * 2 + got.reduce((n, s) => n + s * k, 0) / lines.length; if (!best || score > best.score) best = { score, lines, sizes: got.map((s) => s * k), tall: tall * k }; };
  cuts(0, []); if (!best) return 0;
  const { lines, sizes, tall } = best; const strong = lines.reduce((b, l, i) => (/[\d?!]/.test(l) && !/[\d?!]/.test(lines[b]) ? i : /[\d?!]/.test(lines[b]) ? b : i), 0); const block = seed % 4 !== 3;
  ctx.save(); ctx.translate(left ? x : x + w / 2, y); ctx.rotate(-0.03); Object.assign(ctx, { textAlign: left ? 'left' : 'center', textBaseline: 'middle', lineJoin: 'round' }); let at = 0;
  const spots = sizes.map((size) => { const mid = at + size * 0.585; at += size * 1.17; return mid; });
  for (const front of [false, true]) lines.forEach((l, i) => {
    if ((i === strong && block) === front && lines.length > 1) return; // the block lies under the other lines, its words over them
    const size = sizes[i]; const mid = spots[i]; if (lines.length === 1 && front) return; ctx.font = `${weight} ${size}px "${font}", sans-serif`; const wide = ctx.measureText(l).width; const a = left ? 0 : -wide / 2; const on = i === strong;
    if (on && block) { ctx.save(); Object.assign(ctx, { shadowColor: 'rgba(0,0,0,.6)', shadowBlur: size * 0.16, shadowOffsetY: size * 0.08 }); const g = ctx.createLinearGradient(a, 0, a + wide, 0); g.addColorStop(0, look.block); g.addColorStop(1, look.light); ctx.fillStyle = g; const [p, q] = [size * 0.17, size * 0.56]; ctx.beginPath(); ctx.moveTo(a - p, mid - q); ctx.lineTo(a + wide + p * 1.7, mid - q * 1.04); ctx.lineTo(a + wide + p * 0.8, mid + q); ctx.lineTo(a - p * 1.6, mid + q * 1.04); ctx.fill(); ctx.restore(); }
    const deep = on && block ? 0 : ceil(size * 0.075); ctx.strokeStyle = '#07030d'; ctx.lineWidth = size * (on && block ? 0.045 : 0.17); ctx.save(); Object.assign(ctx, { shadowColor: 'rgba(0,0,0,.7)', shadowBlur: size * 0.14, shadowOffsetY: size * 0.09 }); ctx.strokeText(l, 0, mid + deep); ctx.restore();
    for (let d = deep; d > 0; d -= 1) { ctx.fillStyle = look.deep; ctx.strokeText(l, 0, mid + d); ctx.fillText(l, 0, mid + d); }
    ctx.strokeText(l, 0, mid); const g = ctx.createLinearGradient(0, mid - size * 0.42, 0, mid + size * 0.42); if (on && !block) { g.addColorStop(0, look.from); g.addColorStop(1, look.to); } else { g.addColorStop(0, '#ffffff'); g.addColorStop(0.55, '#ffffff'); g.addColorStop(1, '#cfd6ea'); } ctx.fillStyle = on && block ? '#fffbe0' : g; ctx.fillText(l, 0, mid);
    ctx.save(); ctx.globalAlpha = 0.5; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = size * 0.012; ctx.strokeText(l, 0, mid - size * 0.008); ctx.restore();
  });
  ctx.restore(); return tall;
}
export function badge(ctx, text, font, x, y, size, look) {
  if (!text) return; ctx.save(); ctx.font = `${FONTS[font] || 900} ${size}px "${font}", sans-serif`; const t = text.toUpperCase(); const w = ctx.measureText(t).width + size * 1.5; ctx.translate(x, y); ctx.rotate(-0.03); Object.assign(ctx, { shadowColor: 'rgba(0,0,0,.6)', shadowBlur: size * 0.4, shadowOffsetY: size * 0.12 }); ctx.fillStyle = look.from; ctx.beginPath(); ctx.moveTo(0, -size * 0.75); ctx.lineTo(w, -size * 0.75); ctx.lineTo(w - size * 0.4, size * 0.75); ctx.lineTo(-size * 0.4 + size * 0.2, size * 0.75); ctx.fill(); ctx.shadowColor = 'transparent'; ctx.fillStyle = '#12061c'; Object.assign(ctx, { textAlign: 'left', textBaseline: 'middle' }); ctx.fillText(t, size * 0.5, size * 0.05); ctx.restore();
}
export function frame(ctx, W, H, look) { const u = min(W, H) / 1080; const g = ctx.createLinearGradient(0, 0, W, H); g.addColorStop(0, look.from); g.addColorStop(0.5, look.light); g.addColorStop(1, look.block); ctx.save(); ctx.strokeStyle = g; ctx.lineWidth = 22 * u; ctx.strokeRect(11 * u, 11 * u, W - 22 * u, H - 22 * u); ctx.restore(); }

// A real frame or picture as the stage: cropped to the subject, with strong light and dark. people: the person is cut out when the browser can do it, and stands before a darker, softer room.
export async function photo(ctx, W, H, image, look, seed, people, gloomy = false) {
  const u = min(W, H) / 1080; const k = max(W / image.width, H / image.height) * (W > H ? 1.1 : 1.24); const [w, h] = [image.width * k, image.height * k]; const wide = W > H && image.width < image.height; const [x, y] = [(W - w) / 2, wide ? (H - h) * 0.3 : W > H ? (H - h) * 0.12 : H * 0.1];
  let cut = null; if (people) try { const { loadPerson, cutPicture } = await import('./cutout.js'); await Promise.race([loadPerson(), new Promise((_, no) => { setTimeout(() => no(new Error('slow')), 15000); })]); cut = cutPicture(image); } catch (error) { console.info('No cut-out:', error.message); }
  if (wide) { // an upright picture on a wide stage: softly behind, and whole at the right side
    ctx.save(); ctx.filter = `blur(${26 * u}px) brightness(.5) saturate(1.4)`; ctx.drawImage(image, x - 40 * u, y - 40 * u, w + 80 * u, h + 80 * u); ctx.restore(); stage(ctx, W, H, look, [W * 0.74, H * 0.5], seed, false);
    const edge = () => { ctx.beginPath(); ctx.moveTo(W * 0.56, -40 * u); ctx.lineTo(W + 60 * u, -40 * u); ctx.lineTo(W + 60 * u, H + 40 * u); ctx.lineTo(W * 0.46, H + 40 * u); ctx.closePath(); };
    ctx.save(); Object.assign(ctx, { shadowColor: look.light, shadowBlur: 90 * u, strokeStyle: '#fff', lineWidth: 20 * u }); edge(); ctx.stroke(); ctx.restore(); ctx.save(); edge(); ctx.clip(); const f = (W * 0.56) / image.width; ctx.filter = 'contrast(1.2) saturate(1.4) brightness(1.06)'; ctx.drawImage(image, W * 0.45, (H - image.height * f) * 0.62, image.width * f, image.height * f); ctx.restore(); return;
  }
  ctx.save(); ctx.filter = cut ? `blur(${9 * u}px) contrast(1.15) saturate(1.3) brightness(${gloomy ? 0.34 : 0.55})` : gloomy ? 'contrast(1.2) saturate(1.2) brightness(.6)' : 'contrast(1.16) saturate(1.3) brightness(.92)'; if (y > 0) { ctx.drawImage(image, 0, 0, image.width, Math.max(1, image.height * 0.012), x, 0, w, y + 1); } ctx.drawImage(image, x, y, w, h); ctx.restore(); stage(ctx, W, H, look, [W / 2, H * 0.6], seed, false); // the room above takes the colours of its upper edge; the words stand on it
  if (cut) { const c = canvasOf(cut.width, cut.height).getContext('2d'); c.filter = 'contrast(1.12) saturate(1.2)'; c.drawImage(cut, 0, 0); figure(ctx, c.canvas, x + w / 2, y + h / 2, w, h, look, u, { edge: 9 }); }
}
