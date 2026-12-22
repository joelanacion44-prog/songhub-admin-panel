import { captionAt } from './captions.js';

export const PRESETS = {
  classic: { color: '#ffffff', highlight: '#ffd73c', upper: true },
  pop: { color: '#ffffff', highlight: '#5dffa0', upper: true },
  pill: { color: '#ffffff', highlight: '#e8344e', upper: true },
  box: { color: '#ffffff', highlight: '#ffd73c', upper: false },
  clean: { color: '#ffffff', highlight: '#ffffff', upper: false },
};
export const FILTERS = {
  none: 'none',
  vivid: 'saturate(1.35) contrast(1.08)',
  cinema: 'contrast(1.18) saturate(0.82) brightness(0.94)',
  warm: 'sepia(0.28) saturate(1.25)',
  cool: 'hue-rotate(-12deg) saturate(1.05) brightness(1.03)',
  mono: 'grayscale(1) contrast(1.1)',
};
const WEIGHTS = { Archivo: 900, Poppins: 800, Anton: 400, Bangers: 400 };
export const fontOf = (family, size) => `${WEIGHTS[family] || 900} ${size}px "${family}", "Arial Black", sans-serif`;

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
  const { width, height } = ctx.canvas;
  const size = (Math.min(width, height) * s.size) / 100;
  ctx.font = fontOf(s.font, size);
  ctx.textAlign = 'left';
  ctx.lineWidth = size * 0.2;
  ctx.strokeStyle = INK;
  const items = s.captions[hit.index].map((w, i) => ({ text: s.upper ? w.word.toUpperCase() : w.word, active: i === hit.active }));
  const lines = wrap(ctx, items, size * 0.3, width * 0.86);
  const lead = size * (s.style === 'box' ? 1.45 : 1.18);
  const bottom = (height * s.position) / 100;
  const each = (paint) => lines.forEach((line, row) => {
    const y = bottom - (lines.length - 1 - row) * lead;
    paint(line, (width - line.width) / 2, y);
  });

  if (s.style === 'box') {
    ctx.fillStyle = 'rgba(12,10,18,.82)';
    each((line, x, y) => box(ctx, x - size * 0.35, y - size, line.width + size * 0.7, size * 1.4, size * 0.2));
  }
  const outlined = s.style === 'classic' || s.style === 'pop' || s.style === 'pill';
  const words = (paint) => each((line, left, y) => line.items.forEach((w) => paint(w, left + w.x, y)));
  // Outline everything first so one word's outline never covers its neighbour.
  if (outlined) words((w, x, y) => { if (!(w.active && s.style !== 'classic')) ctx.strokeText(w.text, x, y); });
  if (s.style === 'clean') { ctx.shadowColor = 'rgba(0,0,0,.85)'; ctx.shadowBlur = size * 0.22; }
  const paintWord = (w, x, y) => {
    ctx.fillStyle = w.active ? s.highlight : s.color;
    if (w.active && s.style === 'pop') {
      ctx.save();
      ctx.translate(x + w.width / 2, y - size * 0.35);
      ctx.scale(1.14, 1.14);
      ctx.strokeText(w.text, -w.width / 2, size * 0.35);
      ctx.fillText(w.text, -w.width / 2, size * 0.35);
      ctx.restore();
      return;
    }
    if (w.active && s.style === 'pill') {
      box(ctx, x - size * 0.16, y - size * 0.92, w.width + size * 0.32, size * 1.18, size * 0.18);
      ctx.fillStyle = s.color;
    }
    ctx.fillText(w.text, x, y);
  };
  words((w, x, y) => { if (!w.active) paintWord(w, x, y); });
  words((w, x, y) => { if (w.active) paintWord(w, x, y); });
  return hit.index;
}

function drawBlock(ctx, s, text, size, centerY, alpha, color = s.highlight) {
  ctx.globalAlpha = alpha;
  ctx.font = fontOf(s.font, size);
  ctx.textAlign = 'left';
  ctx.lineWidth = size * 0.2;
  ctx.strokeStyle = INK;
  const items = text.trim().split(/\s+/).map((t) => ({ text: t }));
  const lines = wrap(ctx, items, size * 0.28, ctx.canvas.width * 0.84);
  const top = centerY - ((lines.length - 1) * size * 1.15) / 2 + size * 0.35;
  for (const outline of [true, false]) {
    lines.forEach((line, row) => line.items.forEach((w) => {
      const x = (ctx.canvas.width - line.width) / 2 + w.x;
      const y = top + row * size * 1.15;
      ctx.fillStyle = color;
      if (outline) ctx.strokeText(w.text, x, y); else ctx.fillText(w.text, x, y);
    }));
  }
}

const fade = (elapsed, left) => Math.max(0, Math.min(1, elapsed / 0.3, left / 0.3));

const tiny = document.createElement('canvas');
const tinyCtx = tiny.getContext('2d');

// Draws the clip centred, with its own zoom, position, rotation and mirroring.
function place(ctx, w, h, m, fill, zoom, { x = 0, y = 0, rotate = 0, flip = false }) {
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
  if (flip) ctx.scale(-1, 1);
  ctx.rotate((rotate * Math.PI) / 180);
  ctx.drawImage(m.el, (-m.w * scale) / 2, (-m.h * scale) / 2, m.w * scale, m.h * scale);
  ctx.restore();
}

function drawMedia(ctx, m) {
  const { width, height } = ctx.canvas;
  const { clip } = m;
  const zoom = m.zoom * (clip.zoom || 1);
  if (clip.fit !== 'blur') return place(ctx, width, height, m, true, zoom, clip);
  // Shrinking and enlarging blurs cheaply and works in browsers without canvas filters.
  tiny.width = 40;
  tiny.height = Math.max(1, Math.round((40 * height) / width));
  place(tinyCtx, tiny.width, tiny.height, m, true, 1.1, { rotate: clip.rotate, flip: clip.flip });
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(tiny, 0, 0, width, height);
  ctx.fillStyle = 'rgba(0,0,0,.35)';
  ctx.fillRect(0, 0, width, height);
  place(ctx, width, height, m, false, zoom, clip);
}

function filterOf(s) {
  const parts = [];
  if (s.filter !== 'none' && FILTERS[s.filter]) parts.push(FILTERS[s.filter]);
  for (const key of ['brightness', 'contrast', 'saturate']) if (s[key] !== 100) parts.push(`${key}(${s[key] / 100})`);
  return parts.join(' ');
}

const TRANSITIONS = { fade: '#000000', flash: '#ffffff' };

// Draws one frame and returns the index of the visible caption, or -1.
export function drawFrame(ctx, media, s) {
  const { width, height } = ctx.canvas;
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.textBaseline = 'alphabetic';
  const near = (seconds) => Math.max(0, 1 - seconds / 0.25);
  const entering = media.first ? 0 : near(media.elapsed);
  const leaving = media.last ? 0 : near(media.left);
  const cover = Math.max(entering, leaving);
  const filter = filterOf(s);
  if (filter) ctx.filter = filter;
  ctx.save();
  if (cover > 0 && s.transition === 'zoom') {
    const scale = 1 + 0.6 * cover ** 2;
    ctx.translate(width / 2, height / 2);
    ctx.scale(scale, scale);
    ctx.translate(-width / 2, -height / 2);
  }
  if (cover > 0 && s.transition === 'slide') {
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, width, height);
    ctx.translate((entering ** 2 - leaving ** 2) * width, 0);
    ctx.beginPath(); // a zoomed clip must not spill outside its own frame
    ctx.rect(0, 0, width, height);
    ctx.clip();
  }
  drawMedia(ctx, media);
  ctx.restore();
  if (filter) ctx.filter = 'none';
  if (TRANSITIONS[s.transition]) {
    if (cover > 0) {
      ctx.globalAlpha = cover;
      ctx.fillStyle = TRANSITIONS[s.transition];
      ctx.fillRect(0, 0, width, height);
      ctx.globalAlpha = 1;
    }
  }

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
    drawBlock(ctx, s, t.text, (base * t.size) / 100, (height * t.y) / 100, fade(s.time - t.start + 0.05, t.end - s.time), t.color);
    ctx.globalAlpha = 1;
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
  ctx.restore();
  return index;
}
