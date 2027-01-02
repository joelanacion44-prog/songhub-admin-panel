import { drawPro } from './pro-shader.js';
import { besideAt, captionAt } from './captions.js';
import { drawBorder } from './borders.js';
import { cutOut } from './cutout.js';
import { detailed, refine } from './detail.js';
import { drawMulti, isMulti } from './multi.js';
import { drawScene } from './scenes.js';
import { drawExtra } from './effects.js';
import { drawCover, isCover } from './cover.js';
import { moved } from './glide.js';
import { carry } from './pin.js';
import { drawTone, toned } from './tone.js';
import { drawGraphic, isGraphic } from './graphics.js';
import { drawInk, isInk } from './ink.js';
import { drawRoom } from './room.js';
import { drawSkill } from './skill-draw.js';
import { drawVfx, isVfx, vfxOf } from './vfx.js';
import { drawReal, isReal } from './vfx-real.js';
import { fontOf } from './styles.js';
import { drawClipLab } from './kit-lab.js';
import { LOOKS_MORE } from './looks.js';
import { boxOf, SQUARE } from './overlays.js';
import { steadyAt } from './steady.js';
import { poseAt } from './timeline.js';
import { drawTransition, TRANSITIONS } from './transitions.js';

export const FILTERS = {
  none: 'none',
  vivid: 'saturate(1.35) contrast(1.08)',
  cinema: 'contrast(1.18) saturate(0.82) brightness(0.94)',
  warm: 'sepia(0.28) saturate(1.25)',
  cool: 'hue-rotate(-12deg) saturate(1.05) brightness(1.03)',
  mono: 'grayscale(1) contrast(1.1)',
  noir: 'grayscale(1) contrast(1.5) brightness(0.9)',
  sepia: 'sepia(0.8) contrast(1.05)',
  faded: 'contrast(0.82) brightness(1.1) saturate(0.8)',
  dream: 'brightness(1.12) saturate(1.2) contrast(0.92)',
  sunset: 'sepia(0.35) saturate(1.6) hue-rotate(-12deg)',
  night: 'brightness(0.72) saturate(0.75) hue-rotate(14deg) contrast(1.15)',
  punch: 'saturate(1.7) contrast(1.2)',
  negative: 'invert(1)',
  ...Object.fromEntries(LOOKS_MORE.map(([id, , css]) => [id, css])),
};
const INK = '#140a20';

function wrap(ctx, items, gap, maxWidth) {
  const lines = [{ items: [], width: 0 }];
  for (const item of items) {
    const width = ctx.measureText(item.text).width;
    let line = lines.at(-1);
    if (line.items.length && line.width + gap + width > maxWidth) lines.push(line = { items: [], width: 0 });
    const x = line.items.length ? line.width + gap : 0;
    line.items.push({ ...item, x, width });
    line.width = x + width;
  }
  return lines;
}

function box(ctx, x, y, w, h, r) {
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(x, y, w, h, r); else ctx.rect(x, y, w, h);
  ctx.fill();
}

// The second language, on one line under the captions.
function drawSecond(ctx, s, size) {
  const line = besideAt(s.second, s.time);
  if (!line) return;
  const { width, height } = ctx.canvas;
  ctx.save();
  ctx.font = fontOf(s.font, size);
  const wide = ctx.measureText(line.text).width;
  if (wide > width * 0.86) { size *= (width * 0.86) / wide; ctx.font = fontOf(s.font, size); }
  ctx.textAlign = 'center';
  ctx.lineJoin = 'round';
  ctx.lineWidth = size * 0.24;
  ctx.strokeStyle = '#0b0b0d';
  ctx.fillStyle = '#ffffff';
  const y = (height * s.position) / 100;
  ctx.strokeText(line.text, width / 2, y);
  ctx.fillText(line.text, width / 2, y);
  ctx.restore();
}

function drawCaption(ctx, s) {
  const hit = captionAt(s.captions, s.time);
  if (!hit) return -1;
  const { look } = s;
  const { width, height } = ctx.canvas;
  const words = s.captions[hit.index];
  const size = (Math.min(width, height) * s.size * (look.scale || 1)) / 100;
  const paletteOf = { color: s.color, highlight: s.highlight, ink: look.ink };
  const base = paletteOf[look.text || 'color'];
  const accent = paletteOf[look.activeText || 'highlight'];
  const started = words.filter((w) => w.start <= s.time + 0.001).length;
  if (s.second?.length) drawSecond(ctx, s, size * 0.62);
  let items = words.map((w, i) => ({
    text: s.upper ? w.word.toUpperCase() : w.word, active: i === hit.active, said: i < started, shown: look.enter !== 'type' || i < started,
  }));
  if (look.enter === 'single') items = [{ ...items[Math.max(0, started - 1)], active: true }];

  ctx.save();
  ctx.font = `${look.slant ? 'italic ' : ''}${fontOf(s.font, size)}`;
  ctx.textAlign = 'left';
  ctx.lineWidth = size * (look.outline || 0);
  const lines = wrap(ctx, items, size * 0.3, width * 0.86);
  const lead = size * (look.line ? 1.45 : 1.2);
  const under = s.second?.length ? size * 0.62 : 0; // room for the second language, also when it is silent, so nothing jumps
  const bottom = (height * s.position) / 100 - under * 1.5;
  const middle = bottom - ((lines.length - 1) * lead) / 2 - size * 0.35;
  const enter = Math.min(1, (s.time - words[0].start) / 0.16);
  if (look.enter === 'fade') ctx.globalAlpha = Math.max(0.05, enter);
  if (look.enter === 'pop' && enter < 1) {
    const grow = 0.6 + 0.4 * Math.sin(enter * 2) / Math.sin(2);
    ctx.translate(width / 2, middle);
    ctx.scale(grow, grow);
    ctx.translate(-width / 2, -middle);
  }
  const each = (paint) => lines.forEach((line, row) => paint(line, (width - line.width) / 2, bottom - (lines.length - 1 - row) * lead));
  const every = (paint) => each((line, left, y) => line.items.forEach((w) => { if (w.shown) paint(w, left + w.x, y); }));

  if (look.line) {
    ctx.save();
    ctx.globalAlpha *= look.line === 'ink' ? 0.84 : 0.95;
    ctx.fillStyle = paletteOf[look.line];
    each((line, x, y) => box(ctx, x - size * 0.35, y - size, line.width + size * 0.7, size * 1.4, size * (look.id?.startsWith('soft') ? 0.6 : 0.2)));
    ctx.restore();
  }
  // Marks behind the spoken word.
  every((w, x, y) => {
    if (!w.active) return;
    if (look.active === 'pill') { ctx.fillStyle = s.highlight; box(ctx, x - size * 0.16, y - size * 0.92, w.width + size * 0.32, size * 1.18, size * 0.18); }
    if (look.active === 'inverse') { ctx.fillStyle = look.ink; box(ctx, x - size * 0.12, y - size * 0.92, w.width + size * 0.24, size * 1.16, size * 0.1); }
    if (look.active === 'marker') { ctx.fillStyle = s.highlight; box(ctx, x - size * 0.1, y - size * 0.42, w.width + size * 0.2, size * 0.5, size * 0.06); }
    if (look.active === 'underline') { ctx.fillStyle = s.highlight; box(ctx, x, y + size * 0.14, w.width, size * 0.12, size * 0.06); }
  });
  // Moves and scales the spoken word where the design asks for it.
  const placed = (w, x, y, paint) => {
    if (w.active && look.active === 'jump') return paint(x, y - size * 0.16);
    if (!w.active || look.active !== 'pop') return paint(x, y);
    ctx.save();
    ctx.translate(x + w.width / 2, y - size * 0.35);
    ctx.scale(1.14, 1.14);
    paint(-w.width / 2, size * 0.35);
    ctx.restore();
  };
  const layer = (paint) => { // the spoken word goes on top of its neighbours
    every((w, x, y) => { if (!w.active) placed(w, x, y, (px, py) => paint(w, px, py)); });
    every((w, x, y) => { if (w.active) placed(w, x, y, (px, py) => paint(w, px, py)); });
  };
  for (let step = look.steps || 0; step > 0; step--) {
    const off = step * size * (look.steps > 1 ? 0.045 : 0.1);
    ctx.fillStyle = ctx.strokeStyle = paletteOf[look.stepColor || 'ink'];
    layer((w, x, y) => { if (look.outline) ctx.strokeText(w.text, x + off, y + off); ctx.fillText(w.text, x + off, y + off); });
  }
  if (look.outline) {
    ctx.strokeStyle = paletteOf[look.outlineColor || 'ink'];
    layer((w, x, y) => ctx.strokeText(w.text, x, y));
  }
  if (look.glow) {
    ctx.shadowColor = look.glow === 'ink' ? 'rgba(0,0,0,.85)' : s.highlight;
    ctx.shadowBlur = size * (look.glow === 'ink' ? 0.22 : 0.5);
  }
  layer((w, x, y) => {
    const lit = w.active || (look.active === 'karaoke' && w.said);
    if (look.hollow && !lit) {
      ctx.lineWidth = size * 0.05;
      ctx.strokeStyle = s.color;
      ctx.strokeText(w.text, x, y);
      return;
    }
    ctx.fillStyle = lit ? accent : base;
    if (lit && (look.active === 'pill' || look.active === 'inverse' || (look.active === 'marker' && !look.activeText))) ctx.fillStyle = s.color;
    if (look.gradient) {
      const fill = ctx.createLinearGradient(0, y - size * 0.85, 0, y);
      fill.addColorStop(0.2, lit ? s.highlight : s.color);
      fill.addColorStop(1, lit ? s.color : s.highlight);
      ctx.fillStyle = fill;
    }
    ctx.fillText(w.text, x, y);
  });
  ctx.restore();
  return hit.index;
}

// Draws a style on a small canvas for the style picker.
// A style sample: two words on a plain background, or the given words on what the canvas already shows.
export function drawSample(ctx, look, line) {
  const { width, height } = ctx.canvas;
  if (!line) {
    ctx.fillStyle = '#4a5a78';
    ctx.fillRect(0, 0, width, height);
  }
  ctx.save();
  ctx.lineJoin = 'round';
  const captions = [(line?.words || ['Ito', 'ang']).map((word, i) => ({ word, start: i, end: i + 1 }))];
  const size = line ? 11 : 38;
  drawCaption(ctx, { look, captions, time: line?.time ?? 1.5, font: look.font, size: look.scale ? size * 0.9 : size, position: line ? 78 : 64, color: look.color, highlight: look.highlight, upper: look.upper });
  ctx.restore();
}

// Fifteen more ways of appearing: [dx, dy, grow, turn, alpha] at a moment. since: seconds; p and ease: the first 0.4 seconds.
const settle = (since, fast = 12, soft = 5) => Math.exp(-since * soft) * Math.cos(since * fast);
export const ENTER_NAMES = [
  ['drop', 'Bagsak mula sa itaas'], ['bounce', 'Talbog'], ['slam', 'Lagapak'], ['elastic', 'Goma'], ['roll', 'Gulong papasok'], ['spin', 'Ikot papasok'], ['tilt', 'Tumatabingi'], ['heart', 'Tibok'],
  ['jumpIn', 'Luksong papasok'], ['skid', 'Dulas na may preno'], ['corner', 'Mula sa sulok'], ['spiral', 'Paikot na pasok'], ['deep', 'Mula sa malayo'], ['flicker', 'Sirang ilaw'], ['pendulum', 'Palawit'], ['pant', 'Hingal'], ['orbit', 'Umiikot sa puwesto'], ['sea', 'Alon pataas-baba'],
  ['driftR', 'Anod pakanan'], ['driftL', 'Anod pakaliwa'], ['rise', 'Dahan-dahang umaangat'], ['sink', 'Dahan-dahang bumababa'], ['nervy', 'Kabadong text'], ['hop', 'Patalon-talon'], ['knock', 'Tatlong katok'], ['steps', 'Hakbang papasok'], ['boomerang', 'Boomerang'], ['parachute', 'Parachute'], ['rocketUp', 'Lipad mula sa ibaba'], ['compass', 'Kompas'],
  ['float', 'Lumulutang'], ['blink', 'Kumukurap'], ['wobble', 'Alog'], ['grow', 'Dahan-dahang lumalaki'], ['down', 'Lubog pababa'], ['throw', 'Hagis pahilis'], ['tick', 'Tik ng orasan'],
];
const ENTER = {
  drop: (s, p, e, w, h, l) => [0, (e - 1) * h * 0.6, 1, 0, l],
  bounce: (s, p, e, w, h, l) => [0, -Math.abs(Math.cos(s * 9)) * Math.exp(-s * 4) * h * 0.3, 1, 0, l],
  slam: (s, p, e, w, h, l) => [s < 0.35 && p > 0.3 ? Math.sin(s * 90) * w * 0.008 : 0, 0, 1 + (1 - Math.min(1, s / 0.13)) * 3, 0, Math.min(l, s / 0.08)],
  elastic: (s, p, e, w, h, l) => [0, 0, Math.max(0.05, 1 - settle(s, 14, 5)), 0, l],
  roll: (s, p, e, w, h, l) => [(e - 1) * w, 0, 1, (1 - e) * -6, l],
  spin: (s, p, e, w, h, l) => [0, 0, Math.max(0.05, e), (1 - e) * 6.3, l],
  tilt: (s, p, e, w, h, l) => [0, 0, 1, settle(s, 11, 3) * 0.5, l],
  heart: (s) => [0, 0, 1 + 0.12 * Math.max(0, Math.sin(s * 7)) ** 3 + 0.07 * Math.max(0, Math.sin(s * 7 - 1.1)) ** 3],
  jumpIn: (s, p, e, w, h, l) => { const q = Math.min(1, s / 0.55); return [(q - 1) * w * 0.9, -Math.sin(q * Math.PI) * h * 0.22, 1, (1 - q) * -0.4, l]; },
  skid: (s, p, e, w, h, l) => [s < 0.3 ? (s / 0.3 - 1) * w : settle(s - 0.3, 16, 7) * w * 0.05, 0, 1, s < 0.3 ? -0.18 : -0.18 * settle(s - 0.3, 10, 7), l],
  corner: (s, p, e, w, h, l) => [(e - 1) * w * 0.8, (e - 1) * h * 0.5, 1, 0, l],
  spiral: (s, p, e, w, h, l) => { const q = Math.min(1, s / 0.8); const r = (1 - q) ** 2 * w * 0.5; return [Math.cos(q * 9) * r, Math.sin(q * 9) * r, 0.2 + 0.8 * q, (1 - q) * 5, l]; },
  deep: (s, p, e, w, h, l) => [0, 0, Math.max(0.02, Math.min(1, s / 0.7) ** 3), 0, Math.min(l, s / 0.3)],
  flicker: (s, p, e, w, h, l) => [0, 0, 1, 0, l * (s < 0.9 ? (Math.sin(s * 61) * Math.sin(s * 23) > -0.1 ? 1 : 0.08) : Math.sin(s * 3.1) > 0.985 ? 0.3 : 1)],
  pendulum: (s, p, e, w, h, l) => [Math.sin(s * 3.2) * w * 0.07 * Math.exp(-s * 0.35), 0, 1, Math.sin(s * 3.2) * 0.28 * Math.exp(-s * 0.35), l],
  pant: (s) => [0, 0, 1 + 0.045 * Math.sin(s * 3)],
  orbit: (s, p, e, w, h) => [Math.cos(s * 2.6) * w * 0.03, Math.sin(s * 2.6) * w * 0.03],
  sea: (s, p, e, w, h) => [0, Math.sin(s * 2.2) * h * 0.02, 1, Math.cos(s * 2.2) * 0.04],
  driftR: (s, p, e, w) => [Math.min(0.16, s * 0.035) * w - w * 0.06],
  driftL: (s, p, e, w) => [w * 0.06 - Math.min(0.16, s * 0.035) * w],
  rise: (s, p, e, w, h) => [0, h * 0.04 - Math.min(0.1, s * 0.022) * h],
  sink: (s, p, e, w, h) => [0, Math.min(0.1, s * 0.022) * h - h * 0.04],
  nervy: (s, p, e, w) => [Math.sin(s * 53) * w * 0.004, Math.cos(s * 71) * w * 0.004, 1, Math.sin(s * 43) * 0.012],
  hop: (s, p, e, w, h) => [0, -Math.abs(Math.sin(s * 4.6)) * h * 0.035, 1 + 0.03 * Math.cos(s * 9.2)],
  knock: (s, p, e, w, h, l) => [0, 0, 1 + 0.2 * [0, 0.28, 0.56].reduce((n, at) => n + (s > at ? Math.exp(-(s - at) * 14) : 0), 0), 0, l],
  steps: (s, p, e, w, h, l) => [(Math.min(5, Math.floor(s / 0.1)) / 5 - 1) * w * 0.7, 0, 1, 0, l],
  boomerang: (s, p, e, w, h, l) => { const q = Math.min(1, s / 0.9); return [Math.sin(q * Math.PI * 1.5) * -w * 0.45 * (1 - q), 0, 1, (1 - q) * 12, l]; },
  parachute: (s, p, e, w, h, l) => { const q = Math.min(1, s / 1.6); return [Math.sin(s * 3) * w * 0.05 * (1 - q * 0.8), (q - 1) * h * 0.55, 1, Math.sin(s * 3) * 0.12 * (1 - q * 0.8), l]; },
  rocketUp: (s, p, e, w, h, l) => [s < 0.4 ? Math.sin(s * 80) * w * 0.004 : 0, (1 - Math.min(1, (s / 0.4) ** 2)) * h * 0.7, 1, 0, l],
  compass: (s, p, e, w, h, l) => [0, 0, 1, settle(s, 7, 1.6) * 1.3, l],
  float: (s, p, e, w, h) => [Math.sin(s * 1.1) * w * 0.012, Math.sin(s * 1.9) * h * 0.012],
  blink: (s, p, e, w, h, l) => [0, 0, 1, 0, l * (s % 0.8 < 0.5 ? 1 : 0.15)],
  wobble: (s) => [0, 0, 1 + 0.03 * Math.sin(s * 9), 0.05 * Math.sin(s * 11)],
  grow: (s) => [0, 0, 0.85 + Math.min(0.35, s * 0.09)],
  down: (s, p, e, w, h) => [0, (e - 1) * h * 0.12],
  throw: (s, p, e, w, h, l) => [(1 - e) * w * 0.8, (1 - e) * h * 0.5, 0.4 + 0.6 * e, (1 - e) * 1.4, l],
  tick: (s) => [0, 0, 1, (Math.floor(s * 2) % 2 ? 0.05 : -0.05) * (1 - Math.min(1, (s * 2) % 1 * 0.3))],
};

// Where a text is, so many seconds after it came: for the samples on the tools.
export function enterPose(id, since, width, height) {
  const p = Math.min(1, since / 0.4);
  const [dx = 0, dy = 0, grow = 1, turn = 0, alpha = 1] = ENTER[id](since, p, 1 - (1 - p) ** 3, width, height, 1);
  return [dx, dy, grow, turn, alpha];
}

// Draws one timed text with its own way of appearing.
export function drawText(ctx, s, given) {
  const t = moved(given, s.time);
  const tilt = ((t.angle || 0) * Math.PI) / 180;
  if (isInk(t.kind)) {
    const base = Math.min(ctx.canvas.width, ctx.canvas.height); const [x, y] = [((t.x ?? 50) / 100) * ctx.canvas.width, (t.y / 100) * ctx.canvas.height];
    ctx.save(); ctx.translate(x, y); ctx.rotate(tilt); ctx.globalAlpha = Math.max(0, Math.min(1, (t.end - s.time) / 0.25)); const [wide, high] = drawInk(ctx, t.ink || [], (base / 100) * (t.size / 20), s.time - t.start, t.boil); ctx.restore();
    s.spots?.push({ t: given, angle: t.angle || 0, x, y, wide, high });
    return;
  }
  if (isVfx(t.kind)) {
    const [x, y] = [((t.x ?? 50) / 100) * ctx.canvas.width, (t.y / 100) * ctx.canvas.height]; const near = Math.min(ctx.canvas.width, ctx.canvas.height);
    if (isReal(t.fx)) { const R = near * t.size / 200; drawReal(ctx, t.fx, { x, y, R, angle: -tilt, since: s.time - t.start, lasts: t.end - t.start, colour: t.color || vfxOf(t.fx)[3], seed: Math.round(t.start * 7), body: t.body }); s.spots?.push({ t: given, angle: t.angle || 0, x, y, wide: R * 2, high: R * 2 }); return; }
    ctx.save(); ctx.translate(x, y); ctx.rotate(tilt); if (t.flip) ctx.scale(-1, 1);
    const [wide, high] = drawVfx(ctx, t, s.time - t.start, t.end - t.start, Math.min(ctx.canvas.width, ctx.canvas.height)); ctx.restore(); s.spots?.push({ t: given, angle: t.angle || 0, x, y, wide, high });
    return;
  }
  if (t.kind === 'skill') { const spot = drawSkill(ctx, t, s.time); s.spots?.push({ t: given, angle: t.angle || 0, ...spot }); return; } // drawn first: an export has no spots
  if (isGraphic(t.kind)) {
    ctx.save();
    if (tilt) {
      const [x, y] = [((t.x ?? 50) / 100) * ctx.canvas.width, (t.y / 100) * ctx.canvas.height];
      ctx.translate(x, y);
      ctx.rotate(tilt);
      ctx.translate(-x, -y);
    }
    const spot = drawGraphic(ctx, s, t);
    ctx.restore();
    s.spots?.push({ t: given, angle: t.angle || 0, ...spot });
    return;
  }
  const { width, height } = ctx.canvas;
  const size = (Math.min(width, height) * t.size) / 100;
  const y = (height * t.y) / 100;
  const since = s.time - t.start;
  const p = Math.min(1, since / 0.4);
  const ease = 1 - (1 - p) ** 3;
  const leaving = Math.max(0, Math.min(1, (t.end - s.time) / 0.3));
  let { text } = t;
  let alpha = fade(since + 0.05, t.end - s.time);
  let [dx, dy, grow, turn] = [0, 0, 1, 0];
  if (t.enter === 'none') alpha = 1;
  else if (t.enter === 'pop') grow = p < 1 ? 0.3 + 0.7 * (Math.sin(p * 2.2) / Math.sin(2.2)) : 1;
  else if (t.enter === 'left') [dx, alpha] = [(ease - 1) * width, leaving];
  else if (t.enter === 'right') [dx, alpha] = [(1 - ease) * width, leaving];
  else if (t.enter === 'up') dy = (1 - ease) * height * 0.15;
  else if (t.enter === 'zoom') grow = 1 + (1 - ease) * 1.5;
  else if (t.enter === 'pulse') grow = 1 + 0.06 * Math.sin(since * 7);
  else if (t.enter === 'swing') turn = 0.07 * Math.sin(since * 4);
  else if (t.enter === 'shake') [dx, dy] = [Math.sin(since * 47) * size * 0.05, Math.cos(since * 61) * size * 0.05];
  else if (Object.hasOwn(ENTER, t.enter)) [dx = 0, dy = 0, grow = 1, turn = 0, alpha = alpha] = ENTER[t.enter](since, p, ease, width, height, leaving);
  else if (t.enter === 'type') {
    const letters = [...text.trim()];
    // All letters are out before two thirds of the time, so the text can still be read.
    text = letters.slice(0, Math.ceil(letters.length * Math.min(1, (since + 0.02) / Math.min(letters.length * 0.06, (t.end - t.start) * 0.66)))).join('');
    alpha = leaving;
  }
  ctx.save();
  ctx.translate(width / 2 + dx + (((t.x ?? 50) - 50) / 100) * width, y + dy);
  ctx.rotate(turn + tilt);
  ctx.scale(grow, grow);
  ctx.translate(-width / 2, -y);
  const [wide, high] = drawBlock(ctx, t.font ? { ...s, font: t.font } : s, text, size, y, alpha, t.color, t.back ? t.backColor || INK : null, t.text);
  ctx.restore();
  s.spots?.push({ t: given, angle: t.angle || 0, x: ((t.x ?? 50) / 100) * width, y, wide, high });
}

// `full` is the finished text: it sets the lines, so words do not jump while they are being typed.
function drawBlock(ctx, s, text, size, centerY, alpha, color = s.highlight, back = null, full = text) {
  ctx.globalAlpha = alpha;
  ctx.font = fontOf(s.font, size);
  ctx.textAlign = 'left';
  ctx.lineWidth = size * 0.2;
  ctx.strokeStyle = INK;
  let left = [...text.trim().replace(/\s+/g, ' ')].length;
  const items = full.trim().split(/\s+/).map((t) => ({ text: t }));
  const lines = wrap(ctx, items, size * 0.28, ctx.canvas.width * 0.84);
  const top = centerY - ((lines.length - 1) * size * 1.15) / 2 + size * 0.35;
  for (const w of lines.flatMap((line) => line.items)) {
    const letters = [...w.text];
    w.text = letters.slice(0, Math.max(0, left)).join('');
    left -= letters.length + 1;
  }
  const wide = Math.max(...lines.map((line) => line.width)) + size * 0.7;
  const high = lines.length * size * 1.15 + size * 0.35;
  if (back) {
    ctx.fillStyle = back;
    box(ctx, (ctx.canvas.width - wide) / 2, centerY - high / 2, wide, high, size * 0.22);
  }
  for (const outline of back ? [false] : [true, false]) {
    lines.forEach((line, row) => line.items.forEach((w) => {
      const x = (ctx.canvas.width - line.width) / 2 + w.x;
      const y = top + row * size * 1.15;
      ctx.fillStyle = color;
      if (outline) ctx.strokeText(w.text, x, y); else ctx.fillText(w.text, x, y);
    }));
  }
  return [wide, high];
}

const fade = (elapsed, left) => Math.max(0, Math.min(1, elapsed / 0.3, left / 0.3));

const surface = () => document.createElement('canvas').getContext('2d');
const tiny = surface();
const layer = surface();
const mask = surface();
const tint = surface();

// The colours of one clip; the filter in Itsura goes over the whole video.
export function colourOf({ look, light = 100, contrast = 100, color = 100, warm = 0 }) {
  const parts = FILTERS[look] && look !== 'none' ? [FILTERS[look]] : [];
  if (light !== 100) parts.push(`brightness(${light / 100})`);
  if (contrast !== 100) parts.push(`contrast(${contrast / 100})`);
  if (warm > 0) parts.push(`sepia(${warm / 200}) saturate(${1 + warm / 200})`);
  if (warm < 0) parts.push(`hue-rotate(${warm / 5}deg) saturate(${1 + warm / 400})`);
  if (color !== 100) parts.push(`saturate(${color / 100})`);
  return parts.join(' ');
}

const closeness = (pose) => pose.zoom * (pose.steady?.zoom || 1);
// Where the clip is at this moment. A video may be a frame behind the line, so the frame that is there says how much it shook.
function poseOf(m) {
  const { clip } = m;
  const source = clip.in + m.elapsed * clip.speed;
  const pose = poseAt(clip, source);
  pose.zoom *= m.zoom;
  pose.steady = steadyAt(clip, typeof m.stamp === 'number' && clip.kind !== 'image' && clip.steady ? m.stamp : source, m.w, m.h);
  return pose;
}

// Draws the clip centred, with its own zoom, position, rotation and mirroring.
function place(ctx, el, m, fill, { zoom, x = 0, y = 0, angle = 0, steady = null }) {
  const { width: w, height: h } = ctx.canvas;
  const { rotate = 0, flip = false } = m.clip;
  const side = rotate % 180 !== 0;
  const mw = side ? m.h : m.w;
  const mh = side ? m.w : m.h;
  const scale = (fill ? Math.max(w / mw, h / mh) : Math.min(w / mw, h / mh)) * zoom;
  ctx.save();
  // 100 moves the picture exactly to the edge, so no empty strip can appear.
  ctx.translate(
    w / 2 + ((x / 100) * Math.abs(mw * scale - w)) / 2,
    h / 2 + ((y / 100) * Math.abs(mh * scale - h)) / 2,
  );
  ctx.rotate((angle * Math.PI) / 180);
  if (flip) ctx.scale(-1, 1);
  ctx.rotate((rotate * Math.PI) / 180);
  if (steady) { // against the shaking of the camera; pin.js has the same steps
    if (!fill) { ctx.beginPath(); ctx.rect((-m.w * scale) / 2, (-m.h * scale) / 2, m.w * scale, m.h * scale); ctx.clip(); }
    ctx.scale(steady.zoom, steady.zoom);
    ctx.translate(steady.x * m.w * scale, steady.y * m.w * scale);
    ctx.rotate(steady.a);
  }
  const colour = colourOf(m.clip);
  if (colour) ctx.filter = colour;
  ctx.drawImage(el, (-m.w * scale) / 2, (-m.h * scale) / 2, m.w * scale, m.h * scale);
  ctx.restore();
}

// The background of the clip itself, changed: it stays exactly behind the person.
const SAME = { gray: () => 'grayscale(1) contrast(1.1)', dark: () => 'brightness(.3)', hue: () => 'hue-rotate(150deg) saturate(1.7)', soft: (base) => `blur(${Math.max(1, base * 0.013)}px)`, pixel: () => 'none' };
export const SAME_NAMES = [['same:gray', 'Itim at puting likod'], ['same:dark', 'Madilim na likod'], ['same:hue', 'Ibang kulay ng likod'], ['same:soft', 'Portrait mode'], ['same:pixel', 'Pixel na likod']];
const rear = surface();
function sameBehind(ctx, m, how, pose) {
  const { width, height } = ctx.canvas;
  const base = Math.min(width, height);
  rear.canvas.width = width;
  rear.canvas.height = height;
  rear.fillStyle = '#000000';
  rear.fillRect(0, 0, width, height);
  place(rear, refine(m.el, m, ctx.canvas, closeness(pose)), m, m.clip.fit !== 'blur', pose);
  if (how === 'pixel') {
    const cell = base / 26;
    tiny.canvas.width = Math.round(width / cell);
    tiny.canvas.height = Math.round(height / cell);
    tiny.drawImage(rear.canvas, 0, 0, tiny.canvas.width, tiny.canvas.height);
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(tiny.canvas, 0, 0, width, height);
    ctx.restore();
    return;
  }
  if (how === 'soft') ctx.drawImage(rear.canvas, 0, 0); // a blur fades towards the edges of the picture
  ctx.save();
  ctx.filter = (SAME[how] || SAME.gray)(base);
  ctx.drawImage(rear.canvas, 0, 0);
  ctx.restore();
}
function backdrop(ctx, m, s, pose) {
  const { width, height } = ctx.canvas;
  const { clip } = m;
  const fill = clip.fill || (clip.fit === 'blur' ? 'blur' : 'black');
  if (fill === 'clear') return; // a photo that is saved without a background
  if (fill.startsWith('scene:')) { drawScene(ctx, fill.slice(6), s.time || 0); return; }
  if (fill.startsWith('same:')) { sameBehind(ctx, m, fill.slice(5), pose); return; }
  if (fill === 'image' && s.backdrop) {
    const { naturalWidth: iw, naturalHeight: ih } = s.backdrop;
    const scale = Math.max(width / iw, height / ih);
    ctx.drawImage(s.backdrop, (width - iw * scale) / 2, (height - ih * scale) / 2, iw * scale, ih * scale);
    return;
  }
  if (fill !== 'blur') {
    ctx.fillStyle = fill === 'color' ? clip.fillColor || '#5b2be0' : '#000000';
    ctx.fillRect(0, 0, width, height);
    return;
  }
  // Shrinking and enlarging blurs cheaply and works in browsers without canvas filters.
  const low = Math.max(1, Math.round((40 * height) / width)); const small = ctx.tape ? ctx.tape.second('T', 40, low) : tiny;
  small.canvas.width = 40;
  small.canvas.height = low;
  place(small, m.el, m, true, { zoom: 1.1 });
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(small.canvas, 0, 0, width, height);
  ctx.fillStyle = 'rgba(0,0,0,.35)';
  ctx.fillRect(0, 0, width, height);
}

const star = (points, inner) => Array.from({ length: points * 2 }, (_, i) => {
  const r = i % 2 ? inner : 1;
  const a = (Math.PI * i) / points - Math.PI / 2;
  return [Math.cos(a) * r, Math.sin(a) * r];
});
const round = (n, turn = 0) => Array.from({ length: n }, (_, i) => { const a = turn - Math.PI / 2 + (i / n) * Math.PI * 2; return [Math.cos(a), Math.sin(a)]; });
const POLYGONS = {
  diamond: [[0, -1], [1, 0], [0, 1], [-1, 0]],
  triangle: [[0, -0.9], [1, 0.8], [-1, 0.8]],
  hexagon: star(3, 1),
  star: star(5, 0.45),
  pentagon: round(5), octagon: round(8, Math.PI / 8), spark4: star(4, 0.32), star6: star(6, 0.58), seal: star(16, 0.86), burst: star(12, 0.62),
  arrow: [[-1, -0.42], [0.1, -0.42], [0.1, -0.9], [1, 0], [0.1, 0.9], [0.1, 0.42], [-1, 0.42]], plus: [[-0.36, -1], [0.36, -1], [0.36, -0.36], [1, -0.36], [1, 0.36], [0.36, 0.36], [0.36, 1], [-0.36, 1], [-0.36, 0.36], [-1, 0.36], [-1, -0.36], [-0.36, -0.36]],
  shield: [[-0.85, -0.8], [0, -1], [0.85, -0.8], [0.85, 0.05], [0.62, 0.52], [0, 1], [-0.62, 0.52], [-0.85, 0.05]], house: [[0, -1], [1, -0.15], [0.78, -0.15], [0.78, 0.9], [-0.78, 0.9], [-0.78, -0.15], [-1, -0.15]],
  flower: Array.from({ length: 96 }, (_, i) => { const a = (i / 96) * Math.PI * 2; const r = 0.74 + 0.26 * Math.cos(a * 6); return [Math.cos(a) * r, Math.sin(a) * r]; }),
  gear: Array.from({ length: 48 }, (_, i) => { const a = (i / 48) * Math.PI * 2; const r = i % 4 < 2 ? 1 : 0.8; return [Math.cos(a) * r, Math.sin(a) * r]; }),
};
export const MASKS_MORE = [['pentagon', 'Pentagono'], ['octagon', 'Oktagono'], ['spark4', 'Kislap na hugis'], ['star6', 'Bituing anim ang dulo'], ['seal', 'Selyong bilog'], ['burst', 'Putok na hugis'], ['arrow', 'Palaso'], ['plus', 'Krus na hugis'], ['shield', 'Kalasag'], ['house', 'Hugis-bahay'], ['flower', 'Bulaklak na hugis'], ['gear', 'Gear']];

export function maskPath(ctx, ...how) { tracePath(ctx, ...how); ctx.fill(); }
function tracePath(ctx, shape, w, h, size) {
  const r = (Math.min(w, h) / 2) * size;
  ctx.beginPath();
  if (shape === 'circle') ctx.arc(0, 0, r, 0, 7);
  else if (shape === 'square') ctx.rect(-r, -r, r * 2, r * 2);
  else if (shape === 'rounded') {
    const [rw, rh] = [(w / 2) * size, (h / 2) * size];
    if (ctx.roundRect) ctx.roundRect(-rw, -rh, rw * 2, rh * 2, Math.min(w, h) * 0.08); else ctx.rect(-rw, -rh, rw * 2, rh * 2);
  } else if (shape === 'wide') ctx.rect(-w, (-h / 2) * size, w * 2, h * size);
  else if (shape === 'tall') ctx.rect((-w / 2) * size, -h, w * size, h * 2);
  else if (shape === 'heart') {
    ctx.moveTo(0, r * 0.9);
    ctx.bezierCurveTo(-r * 1.5, -r * 0.1, -r * 0.8, -r * 1.15, 0, -r * 0.45);
    ctx.bezierCurveTo(r * 0.8, -r * 1.15, r * 1.5, -r * 0.1, 0, r * 0.9);
  } else {
    (POLYGONS[shape] || POLYGONS.diamond).forEach(([x, y], i) => (i ? ctx.lineTo(x * r, y * r) : ctx.moveTo(x * r, y * r)));
    ctx.closePath();
  }
}

// The person, with a line around it like a paper sticker when the clip asks for one.
function figure(ctx, el, m, fill, pose) {
  const { rim } = m.clip;
  if (rim) {
    const scale = 480 / Math.max(el.width, el.height); // the line does not need more detail
    tint.canvas.width = Math.round(el.width * scale);
    tint.canvas.height = Math.round(el.height * scale);
    tint.drawImage(el, 0, 0, tint.canvas.width, tint.canvas.height);
    tint.globalCompositeOperation = 'source-in';
    tint.fillStyle = rim;
    tint.fillRect(0, 0, tint.canvas.width, tint.canvas.height);
    const wide = Math.min(ctx.canvas.width, ctx.canvas.height) * 0.014;
    const plain = { ...m, clip: { rotate: m.clip.rotate, flip: m.clip.flip } };
    for (let i = 0; i < 12; i++) {
      ctx.save();
      ctx.translate(Math.cos((i * Math.PI) / 6) * wide, Math.sin((i * Math.PI) / 6) * wide);
      place(ctx, tint.canvas, plain, fill, pose);
      ctx.restore();
    }
  }
  place(ctx, el, m, fill, pose);
}

function drawMedia(ctx, m, s) {
  const { width, height } = ctx.canvas;
  const { clip } = m;
  if (ctx.tape && ((clip.cut && clip.cut !== 'none') || (clip.mask && clip.mask !== 'none') || detailed(clip) || toned(clip))) ctx.tape.no('the chip of the page works on this clip'); // tape.js
  const pose = poseOf(m);
  const fill = clip.fit !== 'blur';
  const cut = clip.cut && clip.cut !== 'none' ? cutOut(m) : m.el;
  backdrop(ctx, m, s, pose);
  const alone = cut !== m.el; // the person without the background
  const el = refine(cut, m, ctx.canvas, closeness(pose));
  const paint = (target) => {
    for (const side of alone && clip.clones ? [-1, 1] : []) {
      target.save();
      target.translate(side * width * 0.27, height * 0.04);
      figure(target, el, m, fill, { ...pose, zoom: pose.zoom * 0.86 });
      target.restore();
    }
    if (alone) figure(target, el, m, fill, pose); else place(target, el, m, fill, pose);
  };
  const masked = clip.mask && clip.mask !== 'none';
  if (!masked) {
    ctx.save();
    ctx.globalAlpha *= pose.opacity;
    paint(ctx);
    ctx.restore();
    return;
  }
  for (const c of [layer, mask]) {
    c.canvas.width = width; // also clears it
    c.canvas.height = height;
  }
  paint(layer);
  const soft = ((clip.maskSoft || 0) / 100) * Math.min(width, height) * 0.4;
  if (soft) { // draw outside the canvas and keep only the blurred shadow
    mask.shadowColor = '#000000';
    mask.shadowBlur = soft;
    mask.shadowOffsetX = width * 4;
  }
  mask.translate(width / 2 - (soft ? width * 4 : 0), height / 2);
  maskPath(mask, clip.mask, width, height, (clip.maskSize ?? 80) / 100);
  layer.globalCompositeOperation = 'destination-in';
  layer.drawImage(mask.canvas, 0, 0);
  ctx.save();
  ctx.globalAlpha *= pose.opacity;
  ctx.drawImage(layer.canvas, 0, 0);
  ctx.restore();
}

const endings = new WeakMap(); // drawing context -> { id, canvas }: the last picture of the clip that is ending
const arriving = surface();

// The covers of this moment as [what was given, where it is now]. In a video of another shape the footage lies elsewhere, and the cover with it.
function coversOf({ canvas }, m, s) {
  const frame = canvas.width / canvas.height;
  return s.texts.filter((t) => isCover(t) && s.time >= t.start && s.time < t.end).map((given) => {
    const t = moved(given, s.time);
    if (!t.frame || Math.abs(t.frame - frame) < 0.005) return [given, t];
    const { clip } = m;
    const pose = poseOf(m);
    return [given, { ...t, ...carry(t, m, { clip, pose, frame: t.frame }, { clip, pose, frame }) }];
  });
}
// Hides on the footage itself, before a transition moves it or an effect copies it. What only shows something better is drawn once, at the end.
function hide(ctx, m, s) { for (const [, t] of coversOf(ctx, m, s)) if (!['light', 'lens'].includes(t.mode)) drawCover(ctx, t); }

// The grading and the studio effects of one clip.
function wearLooks(ctx, m, s) {
  if (m.clip.room) drawRoom(ctx, m.clip.room);
  if (m.clip.grade) drawPro(ctx, m.clip.grade, s.time);
  if (m.clip.lab?.length) drawClipLab(ctx, m, s.time);
}
// Returns whether a transition was drawn: then each of the two clips has its own looks already.
function drawFootage(ctx, m, s) {
  const { width, height } = ctx.canvas;
  const name = m.clip.transition || s.transition;
  const length = Math.min(s.transitionSeconds, (m.elapsed + m.left) / 2);
  const before = ctx.tape ? ctx.tape.ending : endings.get(ctx);
  const p = m.elapsed / length;
  const known = name === 'mix' || Object.hasOwn(TRANSITIONS, name);
  if (known && !m.first && p < 1 && before?.id === m.previous && sameCovers(before.covers, s.texts.filter(isCover)) && before.canvas.width === width && before.canvas.height === height) {
    const incoming = ctx.tape ? ctx.tape.second('B', width, height) : arriving;
    incoming.canvas.width = width;
    incoming.canvas.height = height;
    drawMedia(incoming, m, s);
    if (toned(m.clip)) drawTone(incoming, m.clip);
    hide(incoming, m, s);
    wearLooks(incoming, m, s);
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, width, height);
    drawTransition(ctx, name, before.canvas, incoming.canvas, Math.max(0, p), m.index);
    return true;
  }
  drawMedia(ctx, m, s);
  if (toned(m.clip)) drawTone(ctx, m.clip);
  hide(ctx, m, s);
  return false;
}

const sameCovers = (a, b) => a.length === b.length && a.every((t, i) => t === b[i]);
function rememberEnding(ctx, m, s) {
  if (m.last || m.left > 0.2) return;
  if (ctx.tape) { if (m.clip.room || m.clip.grade || m.clip.lab?.length) ctx.tape.no('looks at the end of a clip'); ctx.tape.keep(m.clip.id, s.texts.filter(isCover)); return; }
  let entry = endings.get(ctx);
  if (!entry) endings.set(ctx, entry = { canvas: document.createElement('canvas') });
  entry.id = m.clip.id;
  entry.covers = s.texts.filter(isCover);
  entry.canvas.width = ctx.canvas.width;
  entry.canvas.height = ctx.canvas.height;
  const kept = entry.canvas.getContext('2d');
  kept.drawImage(ctx.canvas, 0, 0);
  wearLooks(kept, m, s);
}

export function drawOverlay(ctx, given, time) {
  const o = moved(given, time);
  const { width, height } = ctx.canvas;
  const { cx, cy, bw, bh } = boxOf(o, width, height, o.w, o.h);
  if (ctx.tape && o.cut && o.cut !== 'none') ctx.tape.no('a cut-out over the clip');
  const el = o.cut && o.cut !== 'none' ? cutOut({ clip: o, el: o.el, w: o.w, h: o.h, stamp: o.stamp, person: o.person }) : o.el;
  const p = o.enter === 'none' ? 1 : Math.min(1, Math.max(0.02, (time - o.start) / 0.35));
  const q = o.enter === 'none' ? 1 : Math.min(1, Math.max(0, (o.end - time) / 0.25));
  const ease = 1 - (1 - p) ** 3;
  ctx.save();
  if (o.blend) ctx.globalCompositeOperation = o.blend;
  ctx.globalAlpha = o.opacity * q * (o.enter === 'slide' ? 1 : p);
  ctx.translate(cx + (o.enter === 'slide' ? (1 - ease) * (o.x < 50 ? -1 : 1) * width * 0.7 : 0), cy);
  ctx.rotate((o.angle * Math.PI) / 180);
  if (o.enter === 'pop') {
    const grow = p < 1 ? 0.4 + 0.6 * Math.sin(p * 2) / Math.sin(2) : 1;
    ctx.scale(grow, grow);
  }
  const shape = () => {
    ctx.beginPath();
    if (SQUARE.has(o.shape)) tracePath(ctx, o.shape, bw, bw, 1);
    else if (o.shape === 'rounded' && ctx.roundRect) ctx.roundRect(-bw / 2, -bh / 2, bw, bh, Math.min(bw, bh) * 0.12);
    else ctx.rect(-bw / 2, -bh / 2, bw, bh);
  };
  if (o.shadow) { // of the shape itself, or of what is left after the cut-out
    ctx.save();
    Object.assign(ctx, { shadowColor: 'rgba(0,0,0,.65)', shadowBlur: width * 0.035, shadowOffsetY: width * 0.012 });
    if (o.cut && o.cut !== 'none') ctx.drawImage(el, -bw / 2, -bh / 2, bw, bh); else { shape(); ctx.fillStyle = '#000000'; ctx.fill(); }
    ctx.restore();
  }
  ctx.save();
  if (o.shape !== 'none' || o.tall) { shape(); ctx.clip(); }
  if (o.flip) ctx.scale(-1, 1);
  // A circle or a split screen shows the middle of the picture; the other shapes show all of it.
  const scale = SQUARE.has(o.shape) || o.tall ? Math.max(bw / o.w, bh / o.h) : bw / o.w;
  ctx.drawImage(el, (-o.w * scale) / 2, o.tall ? -bh / 2 - (o.h * scale - bh) * (o.lean ?? 0.5) : (-o.h * scale) / 2, o.w * scale, o.h * scale);
  ctx.restore();
  if (o.border) {
    ctx.lineWidth = width * 0.012;
    ctx.strokeStyle = o.borderColor || '#ffffff';
    shape();
    ctx.stroke();
  }
  ctx.restore();
}

export function drawEffect(ctx, name, time) {
  const { width, height } = ctx.canvas;
  if (name === 'vignette') {
    const shade = ctx.createRadialGradient(width / 2, height / 2, Math.min(width, height) * 0.35, width / 2, height / 2, Math.hypot(width, height) / 2);
    shade.addColorStop(0, 'rgba(0,0,0,0)');
    shade.addColorStop(1, 'rgba(0,0,0,.75)');
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, width, height);
  } else if (name === 'cinema') {
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, width, height * 0.1);
    ctx.fillRect(0, height * 0.9, width, height * 0.1);
  } else if (name === 'scan') {
    ctx.fillStyle = 'rgba(0,0,0,.22)';
    const step = Math.max(4, Math.round(height / 240));
    for (let y = 0; y < height; y += step * 2) ctx.fillRect(0, y, width, step);
    ctx.fillStyle = 'rgba(255,255,255,.07)';
    ctx.fillRect(0, ((time * 0.35) % 1.2 - 0.1) * height, width, height * 0.08);
  } else if (name === 'glitch') {
    drawGlitch(ctx, time, false);
  } else if (name === 'vhs') {
    splitColours(ctx, 0.004);
    ctx.fillStyle = 'rgba(0,0,0,.18)';
    const step = Math.max(3, Math.round(height / 300));
    for (let y = 0; y < height; y += step * 2) ctx.fillRect(0, y, width, step);
    copy.canvas.width = width;
    copy.drawImage(ctx.canvas, 0, 0);
    const band = ((time * 0.23) % 1.3 - 0.15) * height; // the line that rolls over an old tape
    for (let i = 0; i < 10; i++) {
      const y = band + i * height * 0.008;
      if (y >= 0 && y < height * 0.99) ctx.drawImage(copy.canvas, 0, y, width, height * 0.008, (chance(Math.floor(time * 20), i) - 0.5) * width * 0.06, y, width, height * 0.008);
    }
    ctx.fillStyle = 'rgba(255,255,255,.75)';
    for (let i = 0; i < 26; i++) ctx.fillRect(chance(Math.floor(time * 20), i + 9) * width, height * (0.955 + 0.04 * chance(i, Math.floor(time * 20))), width * 0.05 * chance(i, 3), Math.max(1, height * 0.0015));
  } else if (name === 'grain') {
    const frame = Math.floor(time * 15);
    for (let i = 0; i < 900; i++) {
      const a = Math.abs(Math.sin(frame * 12.9 + i * 78.233) * 43758.5453) % 1;
      const b = Math.abs(Math.sin(frame * 39.3 + i * 11.135) * 24634.6345) % 1;
      ctx.fillStyle = i % 2 ? 'rgba(255,255,255,.16)' : 'rgba(0,0,0,.2)';
      ctx.fillRect(a * width, b * height, width / 360, width / 360);
    }
  } else if (name === 'light') {
    const x = width * (0.5 + 0.5 * Math.sin(time * 0.7));
    const glow = ctx.createRadialGradient(x, 0, 0, x, 0, Math.max(width, height) * 0.8);
    glow.addColorStop(0, 'rgba(255,150,60,.5)');
    glow.addColorStop(1, 'rgba(255,60,90,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, width, height);
  }
}

const trails = new WeakMap(); // drawing context -> { canvas, time }: what moved before
// Leaves a fading trail behind everything that moves.
function drawEcho(ctx, time) {
  const { width, height } = ctx.canvas;
  let trail = trails.get(ctx);
  if (!trail) trails.set(ctx, trail = { ctx: surface(), time: -9 });
  const { canvas } = trail.ctx;
  if (canvas.width === width && canvas.height === height && Math.abs(time - trail.time) < 0.25) {
    ctx.save();
    ctx.globalAlpha = 0.72;
    ctx.globalCompositeOperation = 'lighten';
    ctx.drawImage(canvas, 0, 0);
    ctx.restore();
  }
  canvas.width = width;
  canvas.height = height;
  trail.ctx.drawImage(ctx.canvas, 0, 0);
  trail.time = time;
}

const copy = surface();
const chance = (a, b) => Math.abs(Math.sin(a * 12.9898 + b * 78.233) * 43758.5453) % 1; // the same for the same frame
// Pulls the colours apart by `shift` of the width.
function splitColours(ctx, shift) {
  const { width, height } = ctx.canvas;
  for (const c of [copy, tint]) { c.canvas.width = width; c.canvas.height = height; }
  copy.drawImage(ctx.canvas, 0, 0);
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, width, height);
  for (const [color, side] of [['#ff0000', -1], ['#00ffff', 1]]) {
    tint.globalCompositeOperation = 'copy';
    tint.drawImage(copy.canvas, 0, 0);
    tint.globalCompositeOperation = 'multiply';
    tint.fillStyle = color;
    tint.fillRect(0, 0, width, height);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.drawImage(tint.canvas, side * shift * width, 0);
    ctx.restore();
  }
}
// always: for a clip that is all glitch; otherwise short bursts.
function drawGlitch(ctx, time, always) {
  const { width, height } = ctx.canvas;
  const burst = always ? 1 : time % 2.4 > 2.12 ? 1 : 0;
  const frame = Math.floor(time * 14);
  splitColours(ctx, burst ? 0.006 + 0.016 * chance(frame, 1) : 0.0025);
  if (!burst) return;
  copy.canvas.width = width;
  copy.drawImage(ctx.canvas, 0, 0);
  for (let i = 0; i < 9; i++) {
    const y = Math.floor(chance(frame, i + 2) * height);
    const h = Math.max(2, Math.floor(chance(frame, i + 20) * height * 0.07));
    ctx.drawImage(copy.canvas, 0, y, width, h, (chance(frame, i + 40) - 0.5) * width * 0.16, y, width, h);
  }
  ctx.fillStyle = `rgba(${frame % 2 ? '0,255,240' : '255,0,120'},.25)`;
  ctx.fillRect(0, chance(frame, 70) * height, width, height * 0.012);
}

// Texts that stand behind the person: the text goes over the footage and the person goes over the text.
function drawBehind(ctx, m, s, texts, filter) {
  for (const t of texts) drawText(ctx, s, t);
  const { clip } = m;
  const person = cutOut(clip.cut === 'person' ? m : { ...m, clip: { ...clip, id: `${clip.id}+`, cut: 'person' } });
  const sliding = !m.first && m.elapsed < s.transitionSeconds && (clip.transition || s.transition) !== 'none';
  if (person === m.el || sliding) return; // without the AI model the text stays in front
  layer.canvas.width = ctx.canvas.width;
  layer.canvas.height = ctx.canvas.height;
  const pose = poseOf(m);
  figure(layer, refine(person, m, ctx.canvas, closeness(pose)), m, clip.fit !== 'blur', pose);
  if (toned(clip)) { // only on the person
    mask.canvas.width = layer.canvas.width;
    mask.canvas.height = layer.canvas.height;
    mask.drawImage(layer.canvas, 0, 0);
    drawTone(layer, clip);
    layer.globalCompositeOperation = 'destination-in';
    layer.drawImage(mask.canvas, 0, 0);
    layer.globalCompositeOperation = 'source-over';
  }
  ctx.save();
  ctx.globalAlpha = pose.opacity;
  if (filter) ctx.filter = filter;
  ctx.drawImage(layer.canvas, 0, 0);
  ctx.restore();
}

const whole = surface();
const uncut = surface();

// Moves the finished footage into its part of a split screen, cropped around its middle.
// lean: how much of what does not fit goes off the top, 0.5 is the same above and below
function splitScreen(ctx, [x, y, w, h, lean = 0.5]) {
  const { width, height } = ctx.canvas;
  uncut.canvas.width = width;
  uncut.canvas.height = height;
  uncut.drawImage(ctx.canvas, 0, 0);
  const [cw, ch] = [(width * w) / 100, (height * h) / 100];
  const scale = Math.max(w, h) / 100;
  const [sw, sh] = [cw / scale, ch / scale];
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(uncut.canvas, (width - sw) / 2, (height - sh) * lean, sw, sh, (width * x) / 100, (height * y) / 100, cw, ch);
}

function filterOf(s) {
  const parts = [];
  if (s.filter !== 'none' && FILTERS[s.filter]) parts.push(FILTERS[s.filter]);
  for (const key of ['brightness', 'contrast', 'saturate']) if (s[key] !== 100) parts.push(`${key}(${s[key] / 100})`);
  return parts.join(' ');
}

// Draws one frame and returns the index of the visible caption, or -1.
export function drawFrame(ctx, media, given) {
  // What the brand puts at the beginning and the end keeps its own colours, and has no second logo on it.
  const s = media.clip.brand ? { ...given, filter: 'none', brightness: 100, contrast: 100, saturate: 100, effect: 'none', logo: null, handle: '' } : given;
  const { width, height } = ctx.canvas;
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.textBaseline = 'alphabetic';
  const filter = filterOf(s);
  let worn;
  if (ctx.tape) { worn = drawFootage(ctx, media, s); if (!worn) rememberEnding(ctx, media, s); ctx.tape.top(filter); } else if (filter) {
    // Filter the finished picture once; transitions and masks draw it in several steps.
    whole.canvas.width = width;
    whole.canvas.height = height;
    worn = drawFootage(whole, media, s);
    if (!worn) rememberEnding(whole, media, s);
    ctx.filter = filter;
    ctx.drawImage(whole.canvas, 0, 0);
    ctx.filter = 'none';
  } else {
    worn = drawFootage(ctx, media, s);
    if (!worn) rememberEnding(ctx, media, s);
  }
  const texts = s.texts.filter((t) => !isCover(t) && t.text.trim() && s.time >= t.start && s.time < t.end);
  const behind = texts.filter((t) => t.behind);
  if (behind.length && ctx.tape) ctx.tape.no('words behind the person');
  if (behind.length) { drawBehind(ctx, media, s, behind, filter); hide(ctx, media, s); }
  if (!worn) wearLooks(ctx, media, s);
  if (media.clip.fx === 'echo' || s.effect === 'echo') drawEcho(ctx, s.time);
  if (media.clip.fx === 'glitch') drawGlitch(ctx, s.time, true);
  drawExtra(ctx, media.clip.fx, s.time);
  drawEffect(ctx, s.effect, s.time);
  if (s.effect !== media.clip.fx) drawExtra(ctx, s.effect, s.time);
  const multi = isMulti(media.clip);
  if (multi) drawMulti(ctx, media.clip.multi, s.time);
  const main = s.overlays?.find((o) => o.main)?.main;
  if (main) splitScreen(ctx, main);
  for (const o of s.overlays || []) drawOverlay(ctx, o, s.time);
  for (const [given, t] of coversOf(ctx, media, s)) {
    // In a multi frame the covers are already in every frame, because hide() puts them on the footage.
    const unseen = multi && !['light', 'lens'].includes(t.mode);
    if (unseen) Object.assign(uncut.canvas, { width, height });
    const spot = drawCover(unseen ? uncut : ctx, t); // on a line of its own: an export has no spots
    s.spots?.push({ t: given, angle: t.angle || 0, ...spot });
  }

  if (media.clip.edging) drawBorder(ctx, media.clip.edging, s.time);
  const base = Math.min(width, height);
  const outro = s.outroText.trim() && s.time >= s.total - s.outroSeconds;
  if (outro) {
    const alpha = Math.min(1, (s.time - (s.total - s.outroSeconds)) / 0.3);
    ctx.globalAlpha = alpha * 0.7;
    ctx.fillStyle = '#0c0a12';
    ctx.fillRect(0, 0, width, height);
    drawBlock(ctx, s, s.outroText, base * 0.11, height / 2, alpha);
    ctx.globalAlpha = 1;
  }
  if (s.introText.trim() && s.time < s.introSeconds) {
    drawBlock(ctx, s, s.introText, base * 0.105, height * 0.2, fade(0.3, s.introSeconds - s.time));
    ctx.globalAlpha = 1;
  }
  for (const t of texts) if (!t.behind) drawText(ctx, s, t);
  if (s.logo) {
    const w = (base * s.logo.size) / 100;
    const h = (w * s.logo.image.naturalHeight) / s.logo.image.naturalWidth;
    const edge = base * 0.045;
    ctx.globalAlpha = s.logo.opacity;
    ctx.drawImage(
      s.logo.image,
      s.logo.corner.includes('left') ? edge : width - w - edge,
      s.logo.corner.includes('top') ? edge : height - h - edge,
      w,
      h,
    );
    ctx.globalAlpha = 1;
  }
  if (s.handle.trim()) {
    ctx.font = `600 ${base * 0.034}px Archivo, sans-serif`;
    ctx.textAlign = 'right';
    ctx.fillStyle = 'rgba(255,255,255,.85)';
    ctx.shadowColor = 'rgba(0,0,0,.8)';
    ctx.shadowBlur = base * 0.012;
    ctx.fillText(s.handle.trim(), width * 0.95, height * 0.06, width * 0.8);
    ctx.shadowBlur = 0;
  }
  const index = drawCaption(ctx, s);
  if (s.bar && s.bar !== 'none' && s.total) {
    const thick = Math.round(base * 0.014);
    const y = s.bar === 'top' ? 0 : height - thick;
    ctx.fillStyle = 'rgba(0,0,0,.4)';
    ctx.fillRect(0, y, width, thick);
    ctx.fillStyle = s.barColor;
    ctx.fillRect(0, y, width * Math.min(1, s.time / s.total), thick);
  }
  ctx.restore();
  return index;
}

// Draws a cover: the picture of the clip, darker towards the bottom, with a few large words.
export function drawThumbnail(ctx, media, s, text) {
  const { width, height } = ctx.canvas;
  drawFrame(ctx, media, { ...s, captions: [], texts: s.texts.filter(isCover), overlays: [], introText: '', outroText: '', handle: '', logo: null, effect: 'none', transition: 'none', bar: 'none' });
  if (!text.trim()) return;
  ctx.save();
  const shade = ctx.createLinearGradient(0, height * 0.45, 0, height);
  shade.addColorStop(0, 'rgba(0,0,0,0)');
  shade.addColorStop(1, 'rgba(0,0,0,.8)');
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, width, height);
  const words = text.trim().toUpperCase().split(/\s+/).map((t) => ({ text: t }));
  let size = Math.min(width, height) * 0.25;
  let lines;
  for (;; size *= 0.94) { // the largest size that fits
    ctx.font = fontOf(s.font, size);
    lines = wrap(ctx, words, size * 0.26, width * 0.86);
    if (size < 12 || (lines.length * size * 1.08 < height * 0.42 && lines.every((l) => l.width <= width * 0.86))) break;
  }
  const lead = size * 1.08;
  ctx.translate(width / 2, height * 0.93 - (lines.length * lead) / 2);
  ctx.rotate(-0.045);
  ctx.textAlign = 'left';
  ctx.lineJoin = 'round';
  ctx.lineWidth = size * 0.2;
  ctx.strokeStyle = INK;
  for (const outline of [true, false]) {
    lines.forEach((line, row) => line.items.forEach((w) => {
      const x = w.x - line.width / 2;
      const y = (row - (lines.length - 1) / 2) * lead + size * 0.35;
      ctx.fillStyle = row === lines.length - 1 ? s.highlight : '#ffffff';
      if (outline) ctx.strokeText(w.text, x, y); else ctx.fillText(w.text, x, y);
    }));
  }
  ctx.restore();
}
