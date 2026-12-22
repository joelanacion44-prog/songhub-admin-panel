import { captionAt } from './captions.js';
import { cutOut } from './cutout.js';
import { fontOf } from './styles.js';
import { boxOf } from './overlays.js';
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
  const bottom = (height * s.position) / 100;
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

// Draws one timed text with its own way of appearing.
function drawText(ctx, s, t) {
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
  else if (t.enter === 'type') {
    const letters = [...text.trim()];
    // All letters are out before two thirds of the time, so the text can still be read.
    text = letters.slice(0, Math.ceil(letters.length * Math.min(1, (since + 0.02) / Math.min(letters.length * 0.06, (t.end - t.start) * 0.66)))).join('');
    alpha = leaving;
  }
  ctx.save();
  ctx.translate(width / 2 + dx + (((t.x ?? 50) - 50) / 100) * width, y + dy);
  ctx.rotate(turn);
  ctx.scale(grow, grow);
  ctx.translate(-width / 2, -y);
  const [wide, high] = drawBlock(ctx, t.font ? { ...s, font: t.font } : s, text, size, y, alpha, t.color, t.back ? t.backColor || INK : null, t.text);
  ctx.restore();
  s.spots?.push({ t, x: ((t.x ?? 50) / 100) * width, y, wide, high });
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

// The colours of one clip; the filter in Itsura goes over the whole video.
function colourOf({ look, light = 100, contrast = 100, color = 100, warm = 0 }) {
  const parts = FILTERS[look] && look !== 'none' ? [FILTERS[look]] : [];
  if (light !== 100) parts.push(`brightness(${light / 100})`);
  if (contrast !== 100) parts.push(`contrast(${contrast / 100})`);
  if (warm > 0) parts.push(`sepia(${warm / 200}) saturate(${1 + warm / 200})`);
  if (warm < 0) parts.push(`hue-rotate(${warm / 5}deg) saturate(${1 + warm / 400})`);
  if (color !== 100) parts.push(`saturate(${color / 100})`);
  return parts.join(' ');
}

// Draws the clip centred, with its own zoom, position, rotation and mirroring.
function place(ctx, el, m, fill, { zoom, x = 0, y = 0, angle = 0 }) {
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
  const colour = colourOf(m.clip);
  if (colour) ctx.filter = colour;
  ctx.drawImage(el, (-m.w * scale) / 2, (-m.h * scale) / 2, m.w * scale, m.h * scale);
  ctx.restore();
}

function backdrop(ctx, m, s) {
  const { width, height } = ctx.canvas;
  const { clip } = m;
  const fill = clip.fill || (clip.fit === 'blur' ? 'blur' : 'black');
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
  tiny.canvas.width = 40;
  tiny.canvas.height = Math.max(1, Math.round((40 * height) / width));
  place(tiny, m.el, m, true, { zoom: 1.1 });
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(tiny.canvas, 0, 0, width, height);
  ctx.fillStyle = 'rgba(0,0,0,.35)';
  ctx.fillRect(0, 0, width, height);
}

const star = (points, inner) => Array.from({ length: points * 2 }, (_, i) => {
  const r = i % 2 ? inner : 1;
  const a = (Math.PI * i) / points - Math.PI / 2;
  return [Math.cos(a) * r, Math.sin(a) * r];
});
const POLYGONS = {
  diamond: [[0, -1], [1, 0], [0, 1], [-1, 0]],
  triangle: [[0, -0.9], [1, 0.8], [-1, 0.8]],
  hexagon: star(3, 1),
  star: star(5, 0.45),
};

function maskPath(ctx, shape, w, h, size) {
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
  ctx.fill();
}

function drawMedia(ctx, m, s) {
  const { width, height } = ctx.canvas;
  const { clip } = m;
  const pose = poseAt(clip, clip.in + m.elapsed * clip.speed);
  pose.zoom *= m.zoom;
  const fill = clip.fit !== 'blur';
  const el = clip.cut && clip.cut !== 'none' ? cutOut(m) : m.el;
  backdrop(ctx, m, s);
  const masked = clip.mask && clip.mask !== 'none';
  if (!masked) {
    ctx.save();
    ctx.globalAlpha *= pose.opacity;
    place(ctx, el, m, fill, pose);
    ctx.restore();
    return;
  }
  for (const c of [layer, mask]) {
    c.canvas.width = width; // also clears it
    c.canvas.height = height;
  }
  place(layer, el, m, fill, pose);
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
const incoming = surface();

function drawFootage(ctx, m, s) {
  const { width, height } = ctx.canvas;
  const name = m.clip.transition || s.transition;
  const length = Math.min(s.transitionSeconds, (m.elapsed + m.left) / 2);
  const before = endings.get(ctx);
  const p = m.elapsed / length;
  const known = name === 'mix' || Object.hasOwn(TRANSITIONS, name);
  if (known && !m.first && p < 1 && before?.id === m.previous && before.canvas.width === width && before.canvas.height === height) {
    incoming.canvas.width = width;
    incoming.canvas.height = height;
    drawMedia(incoming, m, s);
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, width, height);
    drawTransition(ctx, name, before.canvas, incoming.canvas, Math.max(0, p), m.index);
  } else {
    drawMedia(ctx, m, s);
  }
}

function rememberEnding(ctx, m) {
  if (m.last || m.left > 0.2) return;
  let entry = endings.get(ctx);
  if (!entry) endings.set(ctx, entry = { canvas: document.createElement('canvas') });
  entry.id = m.clip.id;
  entry.canvas.width = ctx.canvas.width;
  entry.canvas.height = ctx.canvas.height;
  entry.canvas.getContext('2d').drawImage(ctx.canvas, 0, 0);
}

function drawOverlay(ctx, o, time) {
  const { width, height } = ctx.canvas;
  const { cx, cy, bw, bh } = boxOf(o, width, height, o.w, o.h);
  const el = o.cut && o.cut !== 'none' ? cutOut({ clip: o, el: o.el, w: o.w, h: o.h, stamp: o.stamp }) : o.el;
  const p = o.enter === 'none' ? 1 : Math.min(1, Math.max(0.02, (time - o.start) / 0.35));
  const q = o.enter === 'none' ? 1 : Math.min(1, Math.max(0, (o.end - time) / 0.25));
  const ease = 1 - (1 - p) ** 3;
  ctx.save();
  ctx.globalAlpha = o.opacity * q * (o.enter === 'slide' ? 1 : p);
  ctx.translate(cx + (o.enter === 'slide' ? (1 - ease) * (o.x < 50 ? -1 : 1) * width * 0.7 : 0), cy);
  ctx.rotate((o.angle * Math.PI) / 180);
  if (o.enter === 'pop') {
    const grow = p < 1 ? 0.4 + 0.6 * Math.sin(p * 2) / Math.sin(2) : 1;
    ctx.scale(grow, grow);
  }
  const shape = () => {
    ctx.beginPath();
    if (o.shape === 'circle') ctx.arc(0, 0, bw / 2, 0, 7);
    else if (o.shape === 'rounded' && ctx.roundRect) ctx.roundRect(-bw / 2, -bh / 2, bw, bh, Math.min(bw, bh) * 0.12);
    else ctx.rect(-bw / 2, -bh / 2, bw, bh);
  };
  ctx.save();
  if (o.shape !== 'none' || o.tall) { shape(); ctx.clip(); }
  // A circle or a split screen shows the middle of the picture; the other shapes show all of it.
  const scale = o.shape === 'circle' || o.tall ? Math.max(bw / o.w, bh / o.h) : bw / o.w;
  ctx.drawImage(el, (-o.w * scale) / 2, (-o.h * scale) / 2, o.w * scale, o.h * scale);
  ctx.restore();
  if (o.border) {
    ctx.lineWidth = width * 0.012;
    ctx.strokeStyle = o.borderColor || '#ffffff';
    shape();
    ctx.stroke();
  }
  ctx.restore();
}

function drawEffect(ctx, name, time) {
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

const whole = surface();
const uncut = surface();

// Moves the finished footage into its part of a split screen, cropped around its middle.
function splitScreen(ctx, [x, y, w, h]) {
  const { width, height } = ctx.canvas;
  uncut.canvas.width = width;
  uncut.canvas.height = height;
  uncut.drawImage(ctx.canvas, 0, 0);
  const [cw, ch] = [(width * w) / 100, (height * h) / 100];
  const scale = Math.max(w, h) / 100;
  const [sw, sh] = [cw / scale, ch / scale];
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(uncut.canvas, (width - sw) / 2, (height - sh) / 2, sw, sh, (width * x) / 100, (height * y) / 100, cw, ch);
}

function filterOf(s) {
  const parts = [];
  if (s.filter !== 'none' && FILTERS[s.filter]) parts.push(FILTERS[s.filter]);
  for (const key of ['brightness', 'contrast', 'saturate']) if (s[key] !== 100) parts.push(`${key}(${s[key] / 100})`);
  return parts.join(' ');
}

// Draws one frame and returns the index of the visible caption, or -1.
export function drawFrame(ctx, media, s) {
  const { width, height } = ctx.canvas;
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.textBaseline = 'alphabetic';
  const filter = filterOf(s);
  if (filter) {
    // Filter the finished picture once; transitions and masks draw it in several steps.
    whole.canvas.width = width;
    whole.canvas.height = height;
    drawFootage(whole, media, s);
    rememberEnding(whole, media);
    ctx.filter = filter;
    ctx.drawImage(whole.canvas, 0, 0);
    ctx.filter = 'none';
  } else {
    drawFootage(ctx, media, s);
    rememberEnding(ctx, media);
  }
  drawEffect(ctx, s.effect, s.time);
  const main = s.overlays?.find((o) => o.main)?.main;
  if (main) splitScreen(ctx, main);
  for (const o of s.overlays || []) drawOverlay(ctx, o, s.time);

  const base = Math.min(width, height);
  const ending = s.outroText.trim() && s.time >= s.total - s.outroSeconds;
  if (ending) {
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
  for (const t of s.texts) {
    if (!t.text.trim() || s.time < t.start || s.time >= t.end) continue;
    drawText(ctx, s, t);
  }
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
  drawFrame(ctx, media, { ...s, captions: [], texts: [], overlays: [], introText: '', outroText: '', handle: '', logo: null, effect: 'none', transition: 'none', bar: 'none' });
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
