// Motion graphics: moving titles, counters, lists, charts and marks. They are texts of the timeline with a `kind`,
// so they are saved, undone, cut and exported like any other text. Lines of the text are the parts of the graphic.
import { fontOf } from './styles.js';

export const GRAPHICS = [
  ['big', 'Dambuhalang salita'], ['kinetic', 'Lumilipad na mga salita'], ['count', 'Bilang na umaakyat'], ['list', 'Listahan'], ['bars', 'Tsart'],
  ['quote', 'May guhit ng marker'], ['lower', 'Pangalan sa ibaba'], ['arrow', 'Arrow'], ['circle', 'Bilog'],
];
export const isGraphic = (kind) => GRAPHICS.some(([id]) => id === kind);
const INK = '#140a20';
const part = (from, seconds, now) => Math.max(0, Math.min(1, (now - from) / seconds));
const out = (p) => 1 - (1 - p) ** 4;
const back = (p) => 1 + 2.4 * (p - 1) ** 3 + 1.4 * (p - 1) ** 2;

function plate(ctx, x, y, w, h, r) {
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(x, y, Math.max(0, w), h, Math.min(r, Math.max(0, w) / 2)); else ctx.rect(x, y, Math.max(0, w), h);
  ctx.fill();
}
// The largest size up to `size` at which every line fits in `room`.
function fit(ctx, font, lines, size, room) {
  ctx.font = fontOf(font, size);
  const wide = Math.max(1, ...lines.map((l) => ctx.measureText(l).width));
  const fitting = Math.min(size, (size * room) / wide);
  ctx.font = fontOf(font, fitting);
  return fitting;
}
function solid(ctx, text, x, y, size, color) {
  ctx.lineWidth = size * 0.16;
  ctx.strokeStyle = INK;
  ctx.strokeText(text, x, y);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}
// "₱1,250.50" at half of its way is "₱625.25": the marks around the number and its decimals stay.
export function countTo(text, p) {
  return text.replace(/\d[\d,]*(\.\d+)?/, (found, decimals) => {
    const value = Number(found.replaceAll(',', '')) * p;
    const places = decimals ? decimals.length - 1 : 0;
    return found.includes(',') ? value.toLocaleString('en-US', { minimumFractionDigits: places, maximumFractionDigits: places }) : value.toFixed(places);
  });
}

const DRAW = {
  big(ctx, g) {
    const text = g.lines.join(' ').toUpperCase();
    const words = text.split(' ');
    const rows = words.length > 2 ? [words.slice(0, Math.ceil(words.length / 2)).join(' '), words.slice(Math.ceil(words.length / 2)).join(' ')] : [text];
    const size = fit(ctx, g.font, rows, g.size * 2.6, g.width * 0.94);
    const p = part(0, 0.32, g.since);
    ctx.scale(2.2 - 1.2 * out(p), 2.2 - 1.2 * out(p));
    ctx.globalAlpha *= Math.min(1, p * 2);
    ctx.textAlign = 'center';
    ctx.shadowColor = 'rgba(0,0,0,.45)';
    ctx.shadowBlur = size * 0.12;
    ctx.fillStyle = g.color;
    rows.forEach((row, i) => ctx.fillText(row, 0, (i - (rows.length - 1) / 2) * size * 0.95 + size * 0.35));
    return [g.width * 0.94, rows.length * size];
  },
  kinetic(ctx, g) {
    const words = g.lines.join(' ').toUpperCase().split(' ');
    const rows = [];
    for (const word of words) { // short words share a row
      if (rows.length && rows.at(-1).length + word.length < 9) rows[rows.length - 1] += ` ${word}`; else rows.push(word);
    }
    const sizes = rows.map((row) => fit(ctx, g.font, [row], g.size * 2.1, g.width * 0.7));
    const high = sizes.reduce((n, s) => n + s * 0.98, 0);
    const pace = Math.min(0.22, (g.seconds * 0.5) / rows.length);
    let y = -high / 2;
    ctx.textAlign = 'center';
    rows.forEach((row, i) => {
      const p = part(i * pace, 0.28, g.since);
      y += sizes[i] * 0.98;
      if (!p) return;
      ctx.save();
      ctx.translate((1 - out(p)) * g.width * (i % 2 ? 0.8 : -0.8), y - sizes[i] * 0.16);
      ctx.rotate((1 - out(p)) * (i % 2 ? 0.3 : -0.3));
      ctx.font = fontOf(g.font, sizes[i]);
      solid(ctx, row, 0, 0, sizes[i], i % 2 ? g.accent : g.color);
      ctx.restore();
    });
    return [g.width * 0.7, high];
  },
  count(ctx, g) {
    const [number, label = ''] = g.lines;
    const p = out(part(0.1, 1.1, g.since));
    const size = fit(ctx, g.font, [number], g.size * 2.2, g.width * 0.8);
    const pop = back(part(0, 0.35, g.since));
    ctx.textAlign = 'center';
    ctx.save();
    ctx.scale(pop, pop);
    solid(ctx, countTo(number, p), 0, size * 0.3, size, g.accent);
    ctx.restore();
    if (label) {
      const small = fit(ctx, g.font, [label], g.size * 0.8, g.width * 0.76);
      const q = out(part(0.35, 0.35, g.since));
      const wide = ctx.measureText(label).width + small * 1.1;
      ctx.globalAlpha *= q;
      ctx.fillStyle = INK;
      plate(ctx, (-wide / 2) * q, size * 0.5, wide * q, small * 1.6, small * 0.35);
      ctx.fillStyle = g.color;
      ctx.fillText(label, 0, size * 0.5 + small * 1.13);
    }
    return [g.width * 0.8, size * 1.8];
  },
  list(ctx, g) {
    const size = fit(ctx, g.font, g.lines, g.size * 0.85, g.width * 0.62);
    const lead = size * 1.75;
    const wide = Math.max(...g.lines.map((l) => ctx.measureText(l).width)) + size * 2.5;
    const pace = Math.min(0.7, (g.seconds * 0.6) / g.lines.length);
    const top = (-g.lines.length * lead) / 2;
    ctx.textAlign = 'left';
    g.lines.forEach((line, i) => {
      const p = part(i * pace, 0.3, g.since);
      if (!p) return;
      ctx.save();
      ctx.translate((out(p) - 1) * g.width * 0.4 - wide / 2, top + i * lead);
      ctx.globalAlpha *= p;
      ctx.fillStyle = INK;
      plate(ctx, 0, 0, wide, lead * 0.86, size * 0.4);
      const mark = back(part(i * pace + 0.15, 0.25, g.since));
      ctx.fillStyle = g.accent;
      ctx.beginPath();
      ctx.arc(size * 0.95, lead * 0.43, size * 0.5 * mark, 0, 7);
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = size * 0.15;
      ctx.beginPath();
      ctx.moveTo(size * 0.73, lead * 0.44);
      ctx.lineTo(size * 0.9, lead * 0.44 + size * 0.16);
      ctx.lineTo(size * 1.19, lead * 0.44 - size * 0.18);
      ctx.stroke();
      ctx.fillStyle = g.color;
      ctx.fillText(line, size * 1.8, lead * 0.43 + size * 0.35);
      ctx.restore();
    });
    return [wide, g.lines.length * lead];
  },
  bars(ctx, g) {
    const rows = g.lines.map((line) => ({ line, value: Number(line.match(/\d[\d,]*(\.\d+)?/g)?.at(-1).replaceAll(',', '')) || 0 }));
    const most = Math.max(1, ...rows.map((r) => r.value));
    const size = fit(ctx, g.font, g.lines, g.size * 0.7, g.width * 0.72);
    const lead = size * 2.5;
    const wide = g.width * 0.78;
    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(20,10,32,.86)';
    ctx.globalAlpha *= part(0, 0.25, g.since);
    plate(ctx, -wide / 2 - size, (-rows.length * lead) / 2 - size * 0.5, wide + size * 2, rows.length * lead + size, size * 0.6);
    rows.forEach(({ line, value }, i) => {
      const y = (i - rows.length / 2) * lead;
      ctx.fillStyle = g.color;
      ctx.fillText(line, -wide / 2, y + size * 1.05);
      ctx.fillStyle = 'rgba(255,255,255,.18)';
      plate(ctx, -wide / 2, y + size * 1.4, wide, size * 0.62, size * 0.31);
      ctx.fillStyle = g.accent;
      plate(ctx, -wide / 2, y + size * 1.4, (wide * value * out(part(0.2 + i * 0.18, 0.8, g.since))) / most, size * 0.62, size * 0.31);
    });
    return [wide, rows.length * lead];
  },
  quote(ctx, g) {
    const words = g.lines.join(' ').split(' ');
    const size = fit(ctx, g.font, [words.reduce((a, b) => (b.length > a.length ? b : a))], g.size * 1.05, g.width * 0.8);
    const rows = [''];
    for (const word of words) {
      const longer = `${rows.at(-1)} ${word}`.trim();
      if (rows.at(-1) && ctx.measureText(longer).width > g.width * 0.78) rows.push(word); else rows[rows.length - 1] = longer;
    }
    const lead = size * 1.4;
    ctx.textAlign = 'left';
    rows.forEach((row, i) => {
      const wide = ctx.measureText(row).width;
      const y = (i - (rows.length - 1) / 2) * lead;
      ctx.fillStyle = g.accent;
      ctx.globalAlpha = g.alpha;
      plate(ctx, -wide / 2 - size * 0.25, y - size * 0.68, (wide + size * 0.5) * out(part(i * 0.22, 0.4, g.since)), size * 1.3, size * 0.1);
      ctx.globalAlpha = g.alpha * part(i * 0.22 + 0.12, 0.2, g.since);
      ctx.fillStyle = INK;
      ctx.fillText(row, -wide / 2, y + size * 0.33);
    });
    return [g.width * 0.8, rows.length * lead];
  },
  lower(ctx, g) {
    const [name, about = ''] = g.lines;
    const size = fit(ctx, g.font, [name], g.size * 0.95, g.width * 0.62);
    const wide = Math.max(ctx.measureText(name).width, about ? (ctx.font = fontOf(g.font, size * 0.6), ctx.measureText(about).width) : 0) + size * 1.3;
    const high = size * (about ? 2.3 : 1.6);
    const p = out(part(0, 0.45, g.since)) * out(Math.min(1, g.left / 0.35));
    const left = -g.shift - g.width * 0.44;
    ctx.textAlign = 'left';
    ctx.fillStyle = g.accent;
    plate(ctx, left, -high / 2, size * 0.2, high * p, 0);
    ctx.save();
    ctx.beginPath();
    ctx.rect(left + size * 0.2, -high / 2, wide * p, high);
    ctx.clip();
    ctx.fillStyle = 'rgba(20,10,32,.9)';
    ctx.fillRect(left + size * 0.2, -high / 2, wide, high);
    ctx.font = fontOf(g.font, size);
    ctx.fillStyle = g.color;
    ctx.fillText(name, left + size * 0.75, -high / 2 + size * 1.12);
    ctx.font = fontOf(g.font, size * 0.6);
    ctx.fillStyle = g.accent;
    ctx.fillText(about, left + size * 0.75, -high / 2 + size * 1.92);
    ctx.restore();
    return [wide, high];
  },
  arrow(ctx, g) { // its point is at the place of the graphic
    const long = g.size * 3.2;
    const p = out(part(0, 0.45, g.since));
    const nudge = Math.sin(g.since * 7) * g.size * 0.12;
    const at = (t) => [-long * 0.75 * (1 - t) ** 2 - long * 0.5 * t * (1 - t), -long * (1 - t) - g.size * 0.35 + nudge];
    ctx.lineCap = 'round';
    for (const [color, wide] of [[INK, 0.62], [g.accent, 0.36]]) {
      ctx.strokeStyle = color;
      ctx.lineWidth = g.size * wide;
      ctx.beginPath();
      for (let i = 0; i <= 20; i++) ctx.lineTo(...at((i / 20) * p));
      if (p > 0.9) {
        const [x, y] = at(1);
        ctx.moveTo(x - g.size * 0.85, y - g.size * 0.45);
        ctx.lineTo(x, y);
        ctx.lineTo(x + g.size * 0.35, y - g.size * 0.95);
      }
      ctx.stroke();
    }
    return [long, long];
  },
  circle(ctx, g) {
    const r = g.size * 2;
    const p = out(part(0, 0.55, g.since));
    ctx.lineCap = 'round';
    for (const [color, wide] of [[INK, 0.42], [g.accent, 0.24]]) {
      ctx.strokeStyle = color;
      ctx.lineWidth = g.size * wide;
      ctx.beginPath();
      for (let i = 0; i <= 60 * p; i++) { // goes a little past its start, like a circle made by hand
        const a = -2 + (i / 60) * 6.9;
        const k = 1 + 0.06 * (i / 60);
        ctx.lineTo(Math.cos(a) * r * 1.15 * k, Math.sin(a) * r * 0.9 * k);
      }
      ctx.stroke();
    }
    return [r * 2.3, r * 1.8];
  },
};

// s: { time, font, highlight }. Returns the size of what was drawn.
const TALL = ['big', 'kinetic'];
export function drawGraphic(ctx, s, t) {
  const { width, height } = ctx.canvas;
  const x = ((t.x ?? 50) / 100) * width;
  let y = (height * t.y) / 100;
  const left = t.end - s.time;
  const alpha = Math.max(0, Math.min(1, left / 0.25));
  const lines = t.text.split('\n').map((l) => l.trim()).filter(Boolean);
  const values = {
    lines: lines.length ? lines : [' '], width, height, alpha, left, since: s.time - t.start, seconds: t.end - t.start, shift: x - width / 2,
    size: (Math.min(width, height) * t.size) / 100, font: t.font || s.font, color: t.color, accent: t.accent || s.highlight,
  };
  ctx.save();
  ctx.textBaseline = 'alphabetic';
  if (TALL.includes(t.kind)) { // the height is only known after drawing, so it is drawn once unseen to keep all of it in the picture
    ctx.save();
    ctx.globalAlpha = 0;
    const half = DRAW[t.kind](ctx, values)[1] / 2 + height * 0.03;
    ctx.restore();
    y = half * 2 > height ? height / 2 : Math.max(half, Math.min(height - half, y));
  }
  ctx.translate(x, y);
  ctx.globalAlpha = alpha;
  const [wide, high] = DRAW[t.kind](ctx, values);
  ctx.restore();
  return { x, y, wide, high };
}
