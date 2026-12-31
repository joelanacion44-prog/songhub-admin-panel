// Motion graphics: moving titles, counters, lists, charts and marks. They are texts of the timeline with a `kind`,
// so they are saved, undone, cut and exported like any other text. Lines of the text are the parts of the graphic.
import { fontOf } from './styles.js';

export const GRAPHICS = [
  ['big', 'Dambuhalang salita'], ['kinetic', 'Lumilipad na mga salita'], ['count', 'Bilang na umaakyat'], ['list', 'Listahan'], ['bars', 'Tsart'],
  ['quote', 'May guhit ng marker'], ['lower', 'Pangalan sa ibaba'], ['arrow', 'Arrow'], ['circle', 'Bilog'],
  ['subscribe', 'Subscribe button'], ['likes', 'Dumadaming puso'], ['timer', 'Countdown'], ['progress', 'Progress bar'], ['stamp', 'Tatak'], ['price', 'Presyo'],
  ['versus', 'Laban o VS'], ['chat', 'Chat bubble'], ['notice', 'Notification sa phone'], ['rating', 'Limang bituin'], ['ticker', 'Balitang tumatakbo'], ['search', 'Search bar'],
];
// What a new one says, and how high it stands.
export const WORDS = {
  subscribe: 'Subscribe\nNaka-subscribe', likes: '10,000 likes', timer: 'Abangan', progress: 'Tapos na 75%', stamp: 'APPROVED', price: '₱199\n₱399', versus: 'Ikaw\nAko',
  chat: 'Kumain ka na?\nHindi pa\nTara, kain tayo', notice: 'Paalala\nMay bago kang video', rating: '4.5 sa 5', ticker: 'BALITA\nIsulat ang balita mo rito\nAt ang kasunod', search: 'paano magluto ng munggo',
};
export const PLACE = { subscribe: 78, timer: 24, stamp: 30, price: 28, notice: 14, ticker: 90, search: 22, progress: 80, rating: 26, likes: 52, versus: 30, chat: 40 };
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
    const pace = Math.min(0.14, (g.seconds * 0.5) / rows.length);
    let y = -high / 2;
    ctx.textAlign = 'center';
    rows.forEach((row, i) => {
      const p = i && !g.first ? part((i - 1) * pace, 0.24, g.since + 0.04) : 1; // at the start of a video every word stands there whole in the very first frame: it is the picture people see before they decide
      y += sizes[i] * 0.98;
      if (!p) return;
      ctx.save(); if (!i && !g.first) { const pop = 1 + 0.16 * (1 - part(0, 0.3, g.since)); ctx.scale(pop, pop); }
      ctx.translate((1 - out(p)) * g.width * (i % 2 ? 0.8 : -0.8), y - sizes[i] * 0.16);
      ctx.rotate((1 - out(p)) * (i % 2 ? 0.3 : -0.3)); if (g.first) { const hit = g.since - 0.12 - i * 0.16; const pop = hit > 0 ? 1 + 0.13 * Math.exp(-hit * 9) * Math.min(1, hit / 0.03) : 1; ctx.scale(pop, pop); } // then one row after the other gives a jump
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

// Rows of words that fit in `room` at the font that is set.
function rowsOf(ctx, text, room) {
  const rows = [''];
  for (const word of text.split(' ')) {
    const longer = `${rows.at(-1)} ${word}`.trim();
    if (rows.at(-1) && ctx.measureText(longer).width > room) rows.push(word); else rows[rows.length - 1] = longer;
  }
  return rows;
}
const grow = (ctx, p) => ctx.scale(Math.max(0.01, back(p)), Math.max(0.01, back(p)));

Object.assign(DRAW, {
  subscribe(ctx, g) { // "Subscribe" is pressed after a moment and shows the second line
    const pressed = g.since > 1.3;
    const word = (pressed && g.lines[1]) || g.lines[0];
    const size = fit(ctx, g.font, g.lines, g.size, g.width * 0.6);
    const wide = ctx.measureText(word).width + size * 2.6;
    const push = 1 - 0.1 * Math.max(0, 1 - Math.abs(g.since - 1.3) / 0.14);
    grow(ctx, part(0, 0.35, g.since));
    ctx.scale(push, push);
    ctx.fillStyle = pressed ? '#3b3640' : '#e5172f';
    plate(ctx, -wide / 2, -size, wide, size * 2, size);
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'left';
    ctx.fillText(word, -wide / 2 + size * 1.75, size * 0.35);
    ctx.save();
    ctx.translate(-wide / 2 + size * 1.02, -size * 0.42);
    ctx.rotate(pressed ? 0.35 * Math.sin((g.since - 1.3) * 22) * Math.max(0, 1.4 - (g.since - 1.3)) : 0);
    ctx.beginPath(); // a bell
    ctx.arc(0, size * 0.32, size * 0.32, Math.PI, 0);
    ctx.lineTo(size * 0.45, size * 0.78);
    ctx.lineTo(-size * 0.45, size * 0.78);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, size * 0.86, size * 0.12, 0, 7);
    ctx.fill();
    ctx.restore();
    return [wide, size * 2];
  },
  likes(ctx, g) {
    const size = g.size * 1.6;
    const beat = 1 + 0.12 * Math.max(0, Math.sin(g.since * 8));
    const heart = (x, y, r, colour) => {
      ctx.fillStyle = colour;
      ctx.beginPath();
      ctx.moveTo(x, y + r * 0.85);
      ctx.bezierCurveTo(x - r * 1.5, y - r * 0.1, x - r * 0.8, y - r * 1.15, x, y - r * 0.4);
      ctx.bezierCurveTo(x + r * 0.8, y - r * 1.15, x + r * 1.5, y - r * 0.1, x, y + r * 0.85);
      ctx.fill();
    };
    const { alpha } = g;
    for (let i = 0; i < 7; i++) {
      const p = (g.since * 0.7 + i / 7) % 1;
      if (g.since * 0.7 < 1 - i / 7) continue;
      ctx.globalAlpha = alpha * (1 - p);
      heart(Math.sin(p * 6 + i) * size * 0.5, -size * 0.5 - p * size * 2.2, size * 0.2, i % 2 ? '#ff7fa4' : '#ff3d63');
    }
    ctx.globalAlpha = alpha;
    grow(ctx, part(0, 0.35, g.since));
    heart(0, 0, size * 0.62 * beat, '#ff3d63');
    const line = g.lines.join(' ');
    const small = fit(ctx, g.font, [line], g.size, g.width * 0.6);
    ctx.textAlign = 'center';
    solid(ctx, countTo(line, out(part(0.2, Math.max(1, g.seconds * 0.6), g.since))), 0, size * 0.85 + small, small, g.color);
    return [size * 1.8, size * 2.4 + small];
  },
  timer(ctx, g) { // counts the seconds that are left of the graphic
    const r = g.size * 1.7;
    const beat = g.left % 1;
    ctx.fillStyle = 'rgba(20,10,32,.82)';
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, 7);
    ctx.fill();
    ctx.lineWidth = r * 0.14;
    ctx.strokeStyle = 'rgba(255,255,255,.22)';
    ctx.stroke();
    ctx.strokeStyle = g.accent;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, 0, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.max(0, Math.min(1, g.left / g.seconds)));
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillStyle = g.color;
    ctx.font = fontOf(g.font, r * (0.95 + 0.25 * beat ** 4));
    ctx.fillText(String(Math.max(1, Math.ceil(g.left - 0.001))), 0, r * 0.34);
    const line = g.lines.join(' ');
    const size = fit(ctx, g.font, [line], g.size * 0.8, g.width * 0.8);
    solid(ctx, line, 0, r * 1.25 + size, size, g.color);
    return [r * 2.3, r * 2.5 + size];
  },
  progress(ctx, g) {
    const line = g.lines.join(' ');
    const share = Math.min(100, Number(line.match(/\d+(\.\d+)?(?=\s*%)/)?.[0] ?? 100)) / 100;
    const label = line.replace(/\d+(\.\d+)?\s*%/, '').trim();
    const wide = g.width * 0.74;
    const size = fit(ctx, g.font, [`${label} 100%`], g.size * 0.8, wide);
    const now = share * out(part(0.15, Math.min(1.6, g.seconds * 0.6), g.since));
    ctx.textAlign = 'left';
    solid(ctx, label, -wide / 2, -size * 0.55, size, g.color);
    ctx.textAlign = 'right';
    solid(ctx, `${Math.round(now * 100)}%`, wide / 2, -size * 0.55, size, g.accent);
    ctx.fillStyle = 'rgba(20,10,32,.85)';
    plate(ctx, -wide / 2, 0, wide, size * 1.1, size * 0.55);
    ctx.fillStyle = g.accent;
    plate(ctx, -wide / 2 + size * 0.12, size * 0.12, (wide - size * 0.24) * now, size * 0.86, size * 0.43);
    return [wide, size * 2.8];
  },
  stamp(ctx, g) {
    const p = part(0, 0.18, g.since);
    const rows = g.lines.map((l) => l.toUpperCase());
    const size = fit(ctx, g.font, rows, g.size * 1.5, g.width * 0.62);
    const wide = Math.max(...rows.map((r) => ctx.measureText(r).width)) + size * 0.9;
    const high = rows.length * size * 1.1 + size * 0.5;
    ctx.rotate(-0.17);
    ctx.scale(3 - 2 * out(p), 3 - 2 * out(p));
    ctx.globalAlpha *= p;
    ctx.fillStyle = g.accent;
    plate(ctx, -wide / 2, -high / 2, wide, high, size * 0.18);
    ctx.strokeStyle = INK;
    ctx.lineWidth = size * 0.1;
    ctx.strokeRect(-wide / 2 + size * 0.14, -high / 2 + size * 0.14, wide - size * 0.28, high - size * 0.28);
    ctx.textAlign = 'center';
    ctx.fillStyle = INK;
    rows.forEach((row, i) => ctx.fillText(row, 0, (i - (rows.length - 1) / 2) * size * 1.1 + size * 0.35));
    return [wide, high];
  },
  price(ctx, g) { // first line: the price; second line: the old price, crossed out
    const [now, old = ''] = g.lines;
    const size = fit(ctx, g.font, [now], g.size * 1.7, g.width * 0.6);
    const wide = ctx.measureText(now).width + size * 1.5;
    const high = size * (old ? 2.1 : 1.5);
    ctx.rotate(0.1 * Math.sin(g.since * 3) * Math.max(0.25, 1 - g.since));
    grow(ctx, part(0, 0.4, g.since));
    ctx.fillStyle = g.accent;
    ctx.beginPath();
    ctx.moveTo(-wide / 2 - size * 0.55, 0);
    ctx.lineTo(-wide / 2, -high / 2);
    ctx.lineTo(wide / 2, -high / 2);
    ctx.lineTo(wide / 2, high / 2);
    ctx.lineTo(-wide / 2, high / 2);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(-wide / 2 + size * 0.05, 0, size * 0.14, 0, 7);
    ctx.fill();
    ctx.textAlign = 'center';
    ctx.fillText(now, size * 0.15, old ? size * 0.75 : size * 0.35);
    if (old) {
      const small = size * 0.5;
      ctx.font = fontOf(g.font, small);
      ctx.fillText(old, size * 0.15, -high / 2 + small * 1.25);
      const half = (ctx.measureText(old).width / 2 + small * 0.2) * out(part(0.5, 0.3, g.since));
      ctx.fillStyle = '#d3112b';
      ctx.fillRect(size * 0.15 - half, -high / 2 + small * 0.84, half * 2, small * 0.12);
    }
    return [wide + size, high];
  },
  versus(ctx, g) {
    const [one, two = '?'] = g.lines;
    const size = fit(ctx, g.font, [one, two], g.size * 1.2, g.width * 0.3);
    const p = out(part(0, 0.4, g.since));
    const [wide, high] = [g.width * 0.44, size * 2.4];
    for (const [side, text, colour] of [[-1, one, g.accent], [1, two, g.color]]) {
      ctx.save();
      ctx.translate(side * (wide / 2 + (1 - p) * g.width * 0.6), 0);
      ctx.fillStyle = colour;
      plate(ctx, -wide / 2, -high / 2, wide, high, size * 0.3);
      ctx.fillStyle = INK;
      ctx.textAlign = 'center';
      ctx.font = fontOf(g.font, size);
      ctx.fillText(text, side * size * 0.35, size * 0.35);
      ctx.restore();
    }
    ctx.save();
    grow(ctx, part(0.3, 0.3, g.since));
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(0, 0, size * 0.95, 0, 7);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.font = fontOf(g.font, size * 0.8);
    ctx.fillText('VS', 0, size * 0.28);
    ctx.restore();
    return [wide * 2, high];
  },
  chat(ctx, g) { // the lines come one after the other, left and right
    const size = fit(ctx, g.font, [g.lines.join(' ').split(' ').reduce((a, b) => (b.length > a.length ? b : a))], g.size * 0.72, g.width * 0.5);
    const talks = g.lines.map((line) => rowsOf(ctx, line, g.width * 0.52));
    const lead = size * 1.3;
    const high = talks.reduce((n, rows) => n + rows.length * lead + size * 1.35, 0);
    const pace = Math.min(1.1, (g.seconds * 0.65) / talks.length);
    let y = -high / 2;
    talks.forEach((rows, i) => {
      const mine = i % 2 === 1;
      const tall = rows.length * lead + size * 0.9;
      const p = part(i * pace, 0.25, g.since);
      if (p) {
        const wide = Math.max(...rows.map((r) => ctx.measureText(r).width)) + size * 1.4;
        const edge = g.width * 0.38;
        ctx.save();
        ctx.translate(mine ? edge : -edge, y + tall);
        grow(ctx, p);
        ctx.fillStyle = mine ? g.accent : '#ffffff';
        plate(ctx, mine ? -wide : 0, -tall, wide, tall, size * 0.75);
        ctx.beginPath(); // the point of the bubble
        ctx.moveTo(mine ? -size * 0.9 : size * 0.9, -size * 0.3);
        ctx.lineTo(mine ? size * 0.3 : -size * 0.3, size * 0.12);
        ctx.lineTo(mine ? -size * 0.1 : size * 0.1, -size * 0.9);
        ctx.fill();
        ctx.fillStyle = INK;
        ctx.textAlign = 'left';
        rows.forEach((row, n) => ctx.fillText(row, (mine ? -wide : 0) + size * 0.7, -tall + size * 0.45 + lead * (n + 0.78)));
        ctx.restore();
      }
      y += tall + size * 0.45;
    });
    return [g.width * 0.76, high];
  },
  notice(ctx, g) {
    const [title, ...rest] = g.lines;
    const wide = g.width * 0.84;
    const size = fit(ctx, g.font, [title], g.size * 0.72, wide * 0.66);
    ctx.font = fontOf(g.font, size * 0.82);
    const rows = rowsOf(ctx, rest.join(' ') || ' ', wide * 0.72).slice(0, 3);
    const high = size * (1.9 + rows.length * 1.05);
    ctx.translate(0, (out(part(0, 0.4, g.since)) - 1) * high * 1.6);
    ctx.globalAlpha *= part(0, 0.2, g.since);
    ctx.fillStyle = 'rgba(250,247,242,.96)';
    plate(ctx, -wide / 2, -high / 2, wide, high, size * 0.7);
    ctx.fillStyle = g.accent;
    plate(ctx, -wide / 2 + size * 0.6, -size * 0.95, size * 1.9, size * 1.9, size * 0.45);
    ctx.fillStyle = INK;
    ctx.textAlign = 'center';
    ctx.font = fontOf(g.font, size * 1.2);
    ctx.fillText([...title][0].toUpperCase(), -wide / 2 + size * 1.55, size * 0.42);
    ctx.textAlign = 'left';
    ctx.font = fontOf(g.font, size);
    ctx.fillText(title, -wide / 2 + size * 3, -high / 2 + size * 1.35);
    ctx.font = fontOf(g.font, size * 0.82);
    ctx.fillStyle = '#5b5263';
    rows.forEach((row, i) => ctx.fillText(row, -wide / 2 + size * 3, -high / 2 + size * (2.35 + i * 1.02)));
    return [wide, high];
  },
  rating(ctx, g) { // "4.5" fills four stars and a half
    const line = g.lines.join(' ');
    const score = Math.max(0, Math.min(5, Number(line.match(/\d+(\.\d+)?/)?.[0] ?? 5)));
    const r = Math.min(g.size * 0.95, g.width * 0.075);
    const star = (x, k) => { ctx.beginPath(); for (let i = 0; i < 10; i++) { const a = (i * Math.PI) / 5 - Math.PI / 2; const q = (i % 2 ? 0.45 : 1) * r * k; ctx.lineTo(x + Math.cos(a) * q, Math.sin(a) * q); } ctx.closePath(); };
    for (let i = 0; i < 5; i++) {
      const x = (i - 2) * r * 2.2;
      const p = part(i * 0.16, 0.3, g.since);
      if (!p) continue;
      star(x, back(p));
      ctx.fillStyle = 'rgba(20,10,32,.8)';
      ctx.fill();
      ctx.save();
      ctx.beginPath();
      ctx.rect(x - r, -r, r * 2 * Math.max(0, Math.min(1, score - i)), r * 2);
      ctx.clip();
      star(x, back(p) * 0.88);
      ctx.fillStyle = g.accent;
      ctx.fill();
      ctx.restore();
    }
    const size = fit(ctx, g.font, [line], g.size * 0.8, g.width * 0.7);
    ctx.textAlign = 'center';
    ctx.globalAlpha *= part(0.7, 0.3, g.since);
    solid(ctx, line, 0, r * 1.2 + size, size, g.color);
    return [r * 11, r * 2.4 + size * 1.4];
  },
  ticker(ctx, g) { // first line: the label; the others run past it
    const [label, ...rest] = g.lines;
    const size = g.size * 0.75;
    const high = size * 1.9;
    const left = -g.shift - g.width / 2;
    const p = out(part(0, 0.4, g.since));
    ctx.font = fontOf(g.font, size);
    const text = `${rest.join('   •   ') || label}   •   `;
    const step = Math.max(1, ctx.measureText(text).width);
    ctx.save();
    ctx.beginPath();
    ctx.rect(left, -high / 2, g.width * p, high);
    ctx.clip();
    ctx.fillStyle = 'rgba(20,10,32,.92)';
    ctx.fillRect(left, -high / 2, g.width, high);
    ctx.fillStyle = g.color;
    ctx.textAlign = 'left';
    const tag = ctx.measureText(label).width + size * 1.2;
    for (let x = left + tag + size * 0.6 - ((g.since * size * 3.2) % step); x < left + g.width; x += step) ctx.fillText(text, x, size * 0.35);
    ctx.fillStyle = g.accent;
    ctx.fillRect(left, -high / 2, tag, high);
    ctx.fillStyle = INK;
    ctx.fillText(label, left + size * 0.6, size * 0.35);
    ctx.restore();
    return [g.width, high];
  },
  search(ctx, g) {
    const line = g.lines.join(' ');
    const wide = g.width * 0.82;
    const size = fit(ctx, g.font, [line], g.size * 0.8, wide * 0.72);
    const letters = [...line];
    const typed = letters.slice(0, Math.floor(letters.length * part(0.4, Math.min(letters.length * 0.09, g.seconds * 0.55), g.since))).join('');
    const p = back(part(0, 0.3, g.since));
    ctx.fillStyle = '#ffffff';
    plate(ctx, (-wide / 2) * p, -size * 1.05, wide * p, size * 2.1, size * 1.05);
    if (p < 0.9) return [wide, size * 2.1];
    ctx.strokeStyle = '#5b5263';
    ctx.lineWidth = size * 0.14;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(-wide / 2 + size * 1.1, -size * 0.08, size * 0.36, 0, 7);
    ctx.moveTo(-wide / 2 + size * 1.37, size * 0.2);
    ctx.lineTo(-wide / 2 + size * 1.62, size * 0.46);
    ctx.stroke();
    ctx.fillStyle = INK;
    ctx.textAlign = 'left';
    ctx.fillText(typed, -wide / 2 + size * 2.1, size * 0.35);
    if (g.since % 1 < 0.55) ctx.fillRect(-wide / 2 + size * 2.2 + ctx.measureText(typed).width, -size * 0.5, size * 0.08, size);
    return [wide, size * 2.1];
  },
});

// s: { time, font, highlight }. Returns the size of what was drawn.
const TALL = ['big', 'kinetic', 'chat'];
export function drawGraphic(ctx, s, t) {
  const { width, height } = ctx.canvas;
  const x = ((t.x ?? 50) / 100) * width;
  let y = (height * t.y) / 100;
  const left = t.end - s.time;
  const alpha = Math.max(0, Math.min(1, left / 0.25));
  const lines = t.text.split('\n').map((l) => l.trim()).filter(Boolean);
  const values = {
    lines: lines.length ? lines : [' '], width, height, alpha, left, first: t.start < 0.05, since: s.time - t.start, seconds: t.end - t.start, shift: x - width / 2,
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
