// Every transition draws `a` (the last picture of the previous clip) turning into `b`; p runs from 0 to 1.
import { more } from './transitions-more.js';
const ease = (p) => p * p * (3 - 2 * p);

function clipped(ctx, path, paint) {
  ctx.save();
  ctx.beginPath();
  path();
  ctx.clip();
  paint();
  ctx.restore();
}
function around(ctx, w, h, scale, angle, paint) {
  ctx.save();
  ctx.translate(w / 2, h / 2);
  ctx.rotate(angle);
  ctx.scale(scale, scale);
  ctx.translate(-w / 2, -h / 2);
  paint();
  ctx.restore();
}
const alpha = (ctx, value, paint) => {
  ctx.save();
  ctx.globalAlpha *= Math.min(1, Math.max(0, value));
  paint();
  ctx.restore();
};
const through = (color) => (ctx, a, b, p, w, h) => {
  ctx.drawImage(p < 0.5 ? a : b, 0, 0);
  alpha(ctx, 1 - Math.abs(p * 2 - 1), () => { ctx.fillStyle = color; ctx.fillRect(0, 0, w, h); });
};
const push = (dx, dy) => (ctx, a, b, p, w, h) => {
  const e = ease(p);
  ctx.drawImage(a, dx * e * w, dy * e * h);
  ctx.drawImage(b, dx * (e - 1) * w, dy * (e - 1) * h);
};
const cover = (dx, dy) => (ctx, a, b, p, w, h) => {
  const e = ease(p);
  ctx.drawImage(a, 0, 0);
  ctx.drawImage(b, dx * (e - 1) * w, dy * (e - 1) * h);
};
const reveal = (path) => (ctx, a, b, p, w, h) => {
  ctx.drawImage(a, 0, 0);
  clipped(ctx, () => path(ctx, ease(p), w, h), () => ctx.drawImage(b, 0, 0));
};
const polygon = (ctx, points) => {
  points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
};

const noise = (n) => Math.abs(Math.sin(n * 78.233 + 1.7) * 43758.5453) % 1;
// The picture in strips that move in turns to one side and the other.
function strips(ctx, a, b, e, w, h, count, upright) {
  for (let i = 0; i < count; i++) {
    const side = i % 2 ? 1 : -1;
    const box = upright ? [(i * w) / count, 0, w / count + 0.5, h] : [0, (i * h) / count, w, h / count + 0.5];
    clipped(ctx, () => ctx.rect(...box), () => {
      const [x, y] = upright ? [0, side * h] : [side * w, 0];
      ctx.drawImage(a, x * e, y * e);
      ctx.drawImage(b, x * (e - 1), y * (e - 1));
    });
  }
}
// Like a card: the first half shows a getting thin, the second half b getting wide.
function turned(ctx, a, b, p, w, h, sideways) {
  const thin = Math.abs(Math.cos(ease(p) * Math.PI));
  const [wide, high] = sideways ? [w * thin, h * (0.86 + 0.14 * thin)] : [w * (0.86 + 0.14 * thin), h * thin];
  ctx.fillStyle = '#0c0a0d';
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(p < 0.5 ? a : b, (w - wide) / 2, (h - high) / 2, wide, high);
}

export const TRANSITIONS = {
  dissolve: ['Dissolve', (ctx, a, b, p) => { ctx.drawImage(a, 0, 0); alpha(ctx, p, () => ctx.drawImage(b, 0, 0)); }],
  fade: ['Dumilim', through('#000000')],
  flash: ['Puting flash', through('#ffffff')],
  slide: ['Slide pakaliwa', push(-1, 0)],
  pushRight: ['Slide pakanan', push(1, 0)],
  pushUp: ['Slide pataas', push(0, -1)],
  pushDown: ['Slide pababa', push(0, 1)],
  coverLeft: ['Takip pakaliwa', cover(-1, 0)],
  coverRight: ['Takip pakanan', cover(1, 0)],
  coverUp: ['Takip pataas', cover(0, -1)],
  coverDown: ['Takip pababa', cover(0, 1)],
  wipeLeft: ['Punas pakaliwa', reveal((c, e, w, h) => c.rect(w * (1 - e), 0, w * e, h))],
  wipeRight: ['Punas pakanan', reveal((c, e, w, h) => c.rect(0, 0, w * e, h))],
  wipeUp: ['Punas pataas', reveal((c, e, w, h) => c.rect(0, h * (1 - e), w, h * e))],
  wipeDown: ['Punas pababa', reveal((c, e, w, h) => c.rect(0, 0, w, h * e))],
  diagonal: ['Pahilis', reveal((c, e, w, h) => polygon(c, [[0, 0], [(w + h) * e, 0], [(w + h) * e - h, h], [-h, h]]))],
  circle: ['Bilog', reveal((c, e, w, h) => c.arc(w / 2, h / 2, (Math.hypot(w, h) / 2) * e, 0, 7))],
  circleClose: ['Bilog pasara', (ctx, a, b, p, w, h) => {
    ctx.drawImage(b, 0, 0);
    clipped(ctx, () => ctx.arc(w / 2, h / 2, (Math.hypot(w, h) / 2) * (1 - ease(p)), 0, 7), () => ctx.drawImage(a, 0, 0));
  }],
  diamond: ['Diyamante', reveal((c, e, w, h) => {
    const r = ((w + h) / 2) * e;
    polygon(c, [[w / 2, h / 2 - r], [w / 2 + r, h / 2], [w / 2, h / 2 + r], [w / 2 - r, h / 2]]);
  })],
  clock: ['Orasan', reveal((c, e, w, h) => {
    c.moveTo(w / 2, h / 2);
    c.arc(w / 2, h / 2, Math.hypot(w, h), -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * e);
    c.closePath();
  })],
  doors: ['Pinto', reveal((c, e, w, h) => c.rect((w / 2) * (1 - e), 0, w * e, h))],
  curtain: ['Kurtina', reveal((c, e, w, h) => c.rect(0, (h / 2) * (1 - e), w, h * e))],
  blinds: ['Persiyana', reveal((c, e, w, h) => { for (let i = 0; i < 8; i++) c.rect(0, (h / 8) * i, w, (h / 8) * e); })],
  bars: ['Mga guhit', reveal((c, e, w, h) => { for (let i = 0; i < 8; i++) c.rect((w / 8) * i, 0, (w / 8) * e, h); })],
  checker: ['Tsekered', reveal((c, e, w, h) => {
    const size = Math.max(w, h) / 8;
    for (let y = 0; y * size < h; y++) {
      for (let x = 0; x * size < w; x++) {
        const part = Math.min(1, Math.max(0, e * 2 - ((x + y) % 2)));
        c.rect(x * size, y * size, size * part, size);
      }
    }
  })],
  zoom: ['Zoom in', (ctx, a, b, p, w, h) => {
    around(ctx, w, h, 1 + 1.5 * ease(p), 0, () => ctx.drawImage(a, 0, 0));
    alpha(ctx, p * 2 - 0.5, () => around(ctx, w, h, 1.4 - 0.4 * ease(p), 0, () => ctx.drawImage(b, 0, 0)));
  }],
  zoomOut: ['Zoom out', (ctx, a, b, p, w, h) => {
    ctx.drawImage(b, 0, 0);
    alpha(ctx, 1.4 - p * 1.4, () => around(ctx, w, h, 1 - ease(p), 0, () => ctx.drawImage(a, 0, 0)));
  }],
  spin: ['Ikot', (ctx, a, b, p, w, h) => {
    const e = ease(p);
    if (e < 0.5) around(ctx, w, h, 1 + e * 2, e * Math.PI, () => ctx.drawImage(a, 0, 0));
    else around(ctx, w, h, 3 - e * 2, (e - 1) * Math.PI, () => ctx.drawImage(b, 0, 0));
  }],
  whip: ['Latigo', (ctx, a, b, p, w, h) => {
    const e = ease(p);
    for (let i = 0; i < 6; i++) { // a few shifted copies look like motion blur
      const x = (e + i * 0.03 * Math.sin(Math.PI * p)) * w;
      alpha(ctx, 1 / (i + 1), () => { ctx.drawImage(a, -x, 0); ctx.drawImage(b, w - x, 0); });
    }
  }],
  glitch: ['Glitch', (ctx, a, b, p, w, h) => {
    const strength = Math.sin(Math.PI * p);
    const step = Math.floor(p * 12);
    ctx.drawImage(p < 0.5 ? a : b, 0, 0);
    for (let i = 0; i < 14; i++) {
      const n = Math.abs(Math.sin((step + 1) * 78.2 + i * 37.7) * 43758.5) % 1;
      const bh = Math.ceil(h / 14);
      ctx.drawImage(n < p ? b : a, 0, i * bh, w, bh, (n - 0.5) * strength * w * 0.35, i * bh, w, bh);
    }
  }],
  pixel: ['Pixel', (ctx, a, b, p, w, h) => {
    const cells = Math.max(6, Math.round((w / 4) * (1 - Math.sin(Math.PI * p)) ** 2));
    const small = pixels.getContext('2d');
    pixels.width = cells;
    pixels.height = Math.max(1, Math.round((cells * h) / w));
    small.drawImage(p < 0.5 ? a : b, 0, 0, pixels.width, pixels.height);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(pixels, 0, 0, w, h);
    ctx.imageSmoothingEnabled = true;
  }],
  heart: ['Puso', reveal((c, e, w, h) => {
    const r = Math.hypot(w, h) * 1.15 * e;
    c.moveTo(w / 2, h / 2 + r * 0.9);
    c.bezierCurveTo(w / 2 - r * 1.5, h / 2 - r * 0.1, w / 2 - r * 0.8, h / 2 - r * 1.15, w / 2, h / 2 - r * 0.45);
    c.bezierCurveTo(w / 2 + r * 0.8, h / 2 - r * 1.15, w / 2 + r * 1.5, h / 2 - r * 0.1, w / 2, h / 2 + r * 0.9);
  })],
  star: ['Bituin', reveal((c, e, w, h) => {
    const r = Math.hypot(w, h) * 1.35 * e;
    polygon(c, Array.from({ length: 10 }, (_, i) => { const a = (i * Math.PI) / 5 - Math.PI / 2 + e; const k = i % 2 ? r * 0.45 : r; return [w / 2 + Math.cos(a) * k, h / 2 + Math.sin(a) * k]; }));
  })],
  cross: ['Krus', (ctx, a, b, p, w, h) => { // b opens from the middle lines; the four corners of a are what is left
    const e = ease(p);
    ctx.drawImage(b, 0, 0);
    clipped(ctx, () => { for (const x of [0, 1]) for (const y of [0, 1]) ctx.rect(x * (w / 2) * (1 + e), y * (h / 2) * (1 + e), (w / 2) * (1 - e), (h / 2) * (1 - e)); }, () => ctx.drawImage(a, 0, 0));
  }],
  corners: ['Hiwalay sa sulok', (ctx, a, b, p, w, h) => {
    const e = ease(p);
    ctx.drawImage(b, 0, 0);
    for (const x of [0, 1]) for (const y of [0, 1]) ctx.drawImage(a, (x * w) / 2, (y * h) / 2, w / 2, h / 2, (x * w) / 2 + ((x * 2 - 1) * e * w) / 2, (y * h) / 2 + ((y * 2 - 1) * e * h) / 2, w / 2, h / 2);
  }],
  stripes: ['Salisihang guhit', (ctx, a, b, p, w, h) => strips(ctx, a, b, ease(p), w, h, 6, true)],
  slices: ['Salisihang hiwa', (ctx, a, b, p, w, h) => strips(ctx, a, b, ease(p), w, h, 7, false)],
  shatter: ['Basag', (ctx, a, b, p, w, h) => {
    ctx.drawImage(b, 0, 0);
    const [across, down] = [6, 8];
    const [tw, th] = [w / across, h / down];
    for (let i = 0; i < across * down; i++) {
      const [x, y] = [i % across, Math.floor(i / across)];
      const late = Math.max(0, p * 1.5 - noise(i) * 0.5);
      alpha(ctx, 1.6 - late * 1.3, () => {
        ctx.translate((x + 0.5) * tw + (noise(i + 99) - 0.5) * late * w * 0.4, (y + 0.5) * th + late * late * h * 1.2);
        ctx.rotate((noise(i + 50) - 0.5) * late * 5);
        ctx.drawImage(a, x * tw, y * th, tw, th, -tw / 2, -th / 2, tw + 1, th + 1);
      });
    }
  }],
  flip: ['Baligtad na card', (ctx, a, b, p, w, h) => turned(ctx, a, b, p, w, h, true)],
  flipUp: ['Baligtad pataas', (ctx, a, b, p, w, h) => turned(ctx, a, b, p, w, h, false)],
  squeeze: ['Pisil', (ctx, a, b, p, w, h) => { const e = ease(p); ctx.drawImage(a, 0, 0, w * (1 - e), h); ctx.drawImage(b, w * (1 - e), 0, w * e, h); }],
  drop: ['Bagsak na may talbog', (ctx, a, b, p, w, h) => {
    const fall = p < 0.6 ? (p / 0.6) ** 2 : 1 - 0.12 * Math.sin(((p - 0.6) / 0.4) * Math.PI) * (1.2 - p);
    ctx.drawImage(a, 0, 0);
    ctx.drawImage(b, 0, (fall - 1) * h);
  }],
  shake: ['Yugyog', (ctx, a, b, p, w, h) => {
    const strong = Math.sin(Math.PI * p);
    const step = Math.floor(p * 14);
    ctx.save();
    ctx.translate((noise(step) - 0.5) * w * 0.12 * strong, (noise(step + 40) - 0.5) * h * 0.08 * strong);
    around(ctx, w, h, 1 + 0.16 * strong, (noise(step + 80) - 0.5) * 0.12 * strong, () => { ctx.drawImage(a, 0, 0); alpha(ctx, p * 3 - 1, () => ctx.drawImage(b, 0, 0)); });
    ctx.restore();
  }],
  burn: ['Sunog na film', (ctx, a, b, p, w, h) => {
    const strong = Math.sin(Math.PI * p);
    ctx.drawImage(a, 0, 0);
    alpha(ctx, p * 2.4 - 0.7, () => ctx.drawImage(b, 0, 0));
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    for (const [x, colour] of [[p * 1.6 - 0.3, '255,110,20'], [p * 1.5, '255,215,120']]) {
      const light = ctx.createRadialGradient(x * w, h * 0.4, 0, x * w, h * 0.4, Math.max(w, h) * 0.8);
      light.addColorStop(0, `rgba(${colour},${strong})`);
      light.addColorStop(1, `rgba(${colour},0)`);
      ctx.fillStyle = light;
      ctx.fillRect(0, 0, w, h);
    }
    ctx.restore();
  }],
  blur: ['Malabo', (ctx, a, b, p, w, h) => {
    ctx.drawImage(a, 0, 0);
    alpha(ctx, p * 2 - 0.5, () => ctx.drawImage(b, 0, 0));
    const soft = Math.sin(Math.PI * p);
    pixels.width = Math.max(8, Math.round(w / (2 + 40 * soft)));
    pixels.height = Math.max(8, Math.round((pixels.width * h) / w));
    pixels.getContext('2d').drawImage(ctx.canvas, 0, 0, pixels.width, pixels.height);
    alpha(ctx, soft * 3, () => { ctx.imageSmoothingQuality = 'high'; ctx.drawImage(pixels, 0, 0, w, h); });
  }],
  blocks: ['Mga bloke', reveal((c, e, w, h) => {
    const size = Math.max(w, h) / 10;
    for (let y = 0; y * size < h; y++) for (let x = 0; x * size < w; x++) if (noise(x * 13 + y * 57) < e * 1.001) c.rect(x * size, y * size, size + 0.5, size + 0.5);
  })],
  zigzag: ['Zigzag', reveal((c, e, w, h) => {
    const edge = e * (w * 1.2) - w * 0.1;
    polygon(c, [[-w, 0], ...Array.from({ length: 13 }, (_, i) => [edge + (i % 2 ? w * 0.1 : -w * 0.1), (i / 12) * h]), [-w, h]]);
  })],
  waves: ['Alon', reveal((c, e, w, h) => {
    const edge = h - e * (h * 1.16) + h * 0.08;
    polygon(c, [[0, h * 2], ...Array.from({ length: 33 }, (_, i) => [(i / 32) * w, edge + Math.sin((i / 32) * 12 + e * 9) * h * 0.04]), [w, h * 2]]);
  })],
  split: ['Hati sa gitna', (ctx, a, b, p, w, h) => { const e = ease(p); ctx.drawImage(b, 0, 0); ctx.drawImage(a, 0, 0, w, h / 2, 0, (-e * h) / 2, w, h / 2); ctx.drawImage(a, 0, h / 2, w, h / 2, 0, h / 2 + (e * h) / 2, w, h / 2); }],
  tv: ['Patay-bukas ng TV', (ctx, a, b, p, w, h) => {
    const open = Math.abs(p * 2 - 1);
    const [wide, high] = [w * Math.min(1, open * 4), h * Math.max(0.006, (open - 0.25) / 0.75)];
    ctx.fillStyle = '#050408';
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(p < 0.5 ? a : b, (w - wide) / 2, (h - high) / 2, wide, high);
    alpha(ctx, 1 - open, () => { ctx.fillStyle = '#ffffff'; ctx.fillRect((w - wide) / 2, (h - high) / 2, wide, high); });
  }],
  fan: ['Pamaypay', reveal((c, e, w, h) => { for (let i = 0; i < 8; i++) { const at = (i / 8) * Math.PI * 2; c.moveTo(w / 2, h / 2); c.arc(w / 2, h / 2, Math.hypot(w, h), at, at + (Math.PI / 4) * e); c.closePath(); } })],
};
// What a and b look like in small pieces that change one after another: when(c, r) from 0 to 1 is the turn of a piece.
const tiles = (cols, rows, when, piece) => (ctx, a, b, p, w, h) => {
  ctx.drawImage(a, 0, 0);
  const [cw, ch] = [w / cols, h / rows];
  for (let i = 0; i < cols * rows; i++) {
    const [c, r] = [i % cols, Math.floor(i / cols)];
    const q = Math.max(0, Math.min(1, p * 1.6 - when(c / (cols - 1 || 1), r / (rows - 1 || 1), i) * 0.6));
    if (q > 0) piece(ctx, b, c * cw, r * ch, cw, ch, ease(q), a);
  }
};
const plainTile = (ctx, b, x, y, w, h, e) => ctx.drawImage(b, x, y, w, h, x + (w * (1 - e)) / 2, y + (h * (1 - e)) / 2, w * e + 0.5, h * e + 0.5);
const flipTile = (ctx, b, x, y, w, h, e, a) => { const thin = Math.abs(Math.cos(e * Math.PI)); ctx.fillStyle = '#0c0a0d'; ctx.fillRect(x, y, w, h); ctx.drawImage(e < 0.5 ? a : b, x, y, w, h, x + (w * (1 - thin)) / 2, y, w * thin, h); };
const fadeTile = (ctx, b, x, y, w, h, e) => alpha(ctx, e, () => ctx.drawImage(b, x, y, w, h, x, y, w + 0.5, h + 0.5));
const hump = (p) => Math.sin(p * Math.PI);
export const NEWEST = {
  tilesGrow: ['Lumalaking kahon', tiles(5, 8, (c, r) => (c + r) / 2, plainTile)],
  tilesFlip: ['Bumabaligtad na kahon', tiles(4, 7, (c, r) => (c + r) / 2, flipTile)],
  tilesMix: ['Halong kahon', tiles(8, 14, (c, r, i) => noise(i), fadeTile)],
  tilesOut: ['Kahon mula gitna', tiles(7, 11, (c, r) => Math.min(1, Math.hypot(c - 0.5, r - 0.5) * 1.42), plainTile)],
  snake: ['Ahas', tiles(5, 8, (c, r) => (r * 7 + (Math.round(r * 7) % 2 ? 1 - c : c)) / 8, fadeTile)],
  checkers: ['Checkerboard', tiles(6, 10, (c, r, i) => ((i % 6) + Math.floor(i / 6)) % 2, plainTile)],
  triangle: ['Tatsulok', reveal((c, e, w, h) => { const s = Math.hypot(w, h) * 1.5 * e; polygon(c, [[w / 2, h / 2 - s], [w / 2 + s, h / 2 + s * 0.7], [w / 2 - s, h / 2 + s * 0.7]]); })],
  hexagon: ['Heksagono', reveal((c, e, w, h) => polygon(c, Array.from({ length: 6 }, (_, i) => [w / 2 + Math.cos((i * Math.PI) / 3) * Math.hypot(w, h) * 0.6 * e, h / 2 + Math.sin((i * Math.PI) / 3) * Math.hypot(w, h) * 0.6 * e])))],
  petals: ['Bulaklak', reveal((c, e, w, h) => polygon(c, Array.from({ length: 73 }, (_, i) => { const a = (i / 72) * Math.PI * 2; const r = Math.hypot(w, h) * 1.3 * e * (0.72 + 0.28 * Math.cos(a * 6 + e * 3)); return [w / 2 + Math.cos(a) * r, h / 2 + Math.sin(a) * r]; })))],
  spiral: ['Ikid', reveal((c, e, w, h) => { const far = Math.hypot(w, h) * 0.6; const turns = 4; for (let i = 0; i < 90; i++) { const q = i / 90; if (q > e * 1.05) break; const a = q * Math.PI * 2 * turns; const r = far * q; const s = (far / turns) * 0.75; c.moveTo(w / 2 + Math.cos(a) * r + s, h / 2 + Math.sin(a) * r); c.arc(w / 2 + Math.cos(a) * r, h / 2 + Math.sin(a) * r, s, 0, 7); } if (e > 0.93) c.rect(0, 0, w, h); })],
  drops: ['Patak-patak', reveal((c, e, w, h) => { for (let i = 0; i < 26; i++) { const q = Math.max(0, Math.min(1, e * 1.7 - noise(i + 3) * 0.7)); const [x, y] = [noise(i + 40) * w, noise(i + 80) * h]; c.moveTo(x, y); c.arc(x, y, Math.min(w, h) * 0.75 * q, 0, 7); } if (e > 0.96) c.rect(0, 0, w, h); })],
  curtainUp: ['Umaangat na kurtina', (ctx, a, b, p, w, h) => { ctx.drawImage(b, 0, 0); const n = 12; for (let i = 0; i < n; i++) { const up = ease(Math.min(1, Math.max(0, p * 1.3 - (Math.abs(i - (n - 1) / 2) / n) * 0.6))) * h * 1.02; ctx.drawImage(a, (i * w) / n, 0, w / n, h, (i * w) / n, -up, w / n + 0.5, h); } }],
  theatre: ['Bukas ng teatro', (ctx, a, b, p, w, h) => { const e = ease(p); ctx.drawImage(b, 0, 0); ctx.drawImage(a, 0, 0, w / 2, h, 0, 0, (w / 2) * (1 - e), h); ctx.drawImage(a, w / 2, 0, w / 2, h, w - (w / 2) * (1 - e), 0, (w / 2) * (1 - e), h); }],
  page: ['Buklat ng pahina', (ctx, a, b, p, w, h) => { const e = ease(p); ctx.drawImage(b, 0, 0); const x = w * (1 - e); clipped(ctx, () => ctx.rect(0, 0, x, h), () => ctx.drawImage(a, 0, 0)); const wide = Math.min(w * 0.22, w * e, x) ; const g = ctx.createLinearGradient(x - wide, 0, x + wide * 0.5, 0); g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(0.55, '#cfc9c0'); g.addColorStop(0.7, 'rgba(0,0,0,.45)'); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(x - wide, 0, wide * 1.5, h); }],
  fold: ['Tiklop', (ctx, a, b, p, w, h) => { const e = ease(p); ctx.drawImage(b, 0, 0); const n = 6; const now = (w * (1 - e)) / n; for (let i = 0; i < n; i++) { ctx.drawImage(a, (i * w) / n, 0, w / n, h, i * now, 0, now + 0.5, h); ctx.fillStyle = `rgba(0,0,0,${(i % 2 ? 0.5 : 0.12) * e})`; ctx.fillRect(i * now, 0, now + 0.5, h); } }],
  cards: ['Palit ng baraha', (ctx, a, b, p, w, h) => { ctx.fillStyle = '#17141c'; ctx.fillRect(0, 0, w, h); const s = 1 - 0.28 * hump(p); const x = hump(p) * w * 0.42; const draw = (from, side) => around(ctx, w, h, s, side * hump(p) * 0.12, () => ctx.drawImage(from, side * x, 0)); if (p < 0.5) { draw(b, 1); draw(a, -1); } else { draw(a, -1); draw(b, 1); } }],
  spinZoom: ['Ikot at lapit', (ctx, a, b, p, w, h) => { const first = p < 0.5; const q = first ? p * 2 : 2 - p * 2; around(ctx, w, h, 1 + q * q * 2.4, (first ? 1 : -1) * q * q * 1.6, () => ctx.drawImage(first ? a : b, 0, 0)); }],
  whipPan: ['Hagip ng kamera', (ctx, a, b, p, w, h) => { const e = ease(p); const blur = hump(p) * w * 0.09; for (let i = 0; i < 6; i++) { ctx.save(); ctx.globalAlpha *= 1 / (i + 1); const x = -e * w * 2 + (i - 2.5) * blur; [a, b, b].forEach((from, k) => { const at = x + k * w; if (at > -w && at < w) ctx.drawImage(from, at, 0); }); ctx.restore(); } }],
  bounce: ['Talbog pababa', (ctx, a, b, p, w, h) => { ctx.drawImage(a, 0, 0); const q = p < 0.55 ? (p / 0.55) ** 2 : 1 - Math.abs(Math.sin(((p - 0.55) / 0.45) * Math.PI * 2)) * 0.13 * (1 - p) * 2.2; ctx.drawImage(b, 0, (q - 1) * h); }],
  tear: ['Punit sa gitna', (ctx, a, b, p, w, h) => { const e = ease(p); ctx.drawImage(b, 0, 0); const edge = Array.from({ length: 25 }, (_, i) => [w / 2 + (noise(i + 9) - 0.5) * w * 0.1, (i / 24) * h]); for (const side of [-1, 1]) { ctx.save(); ctx.translate(side * e * w * 0.62, 0); ctx.rotate(side * e * 0.1); ctx.beginPath(); polygon(ctx, [[side < 0 ? -w : w * 2, 0], ...edge, [side < 0 ? -w : w * 2, h]]); ctx.save(); ctx.clip(); ctx.drawImage(a, 0, 0); ctx.restore(); ctx.strokeStyle = '#ffffff'; ctx.lineWidth = w * 0.014; ctx.beginPath(); edge.forEach(([x, y], i) => ctx[i ? 'lineTo' : 'moveTo'](x, y)); ctx.stroke(); ctx.restore(); } }],
  glitchCut: ['Glitch na putol', (ctx, a, b, p, w, h) => { ctx.drawImage(p < 0.5 ? a : b, 0, 0); const f = Math.floor(p * 14); const n = 16; for (let i = 0; i < n; i++) { if (noise(i * 5 + f) < 0.45) continue; const x = (noise(i + f * 31) - 0.5) * w * 0.5 * hump(p); ctx.drawImage(noise(i + f * 7) < p ? b : a, 0, (i * h) / n, w, h / n, x, (i * h) / n, w, h / n + 0.5); } alpha(ctx, hump(p) * 0.25, () => { ctx.fillStyle = f % 2 ? '#00fff0' : '#ff0078'; ctx.fillRect(0, noise(f) * h, w, h * 0.06); }); }],
  ink: ['Kalat ng tinta', reveal((c, e, w, h) => { const far = Math.hypot(w, h) * 0.75 * e; polygon(c, Array.from({ length: 80 }, (_, i) => { const t = (i / 80) * Math.PI * 2; const r = far * (0.8 + 0.12 * Math.sin(t * 5 + 1) + 0.09 * Math.sin(t * 11 + 2) + 0.06 * Math.sin(t * 23)); return [w / 2 + Math.cos(t) * r, h / 2 + Math.sin(t) * r]; })); if (e > 0.97) c.rect(0, 0, w, h); })],
  colourSlide: ['Tatlong kulay', (ctx, a, b, p, w, h) => { ctx.drawImage(a, 0, 0); ['#ff7352', '#ffd968', '#6ddba6'].forEach((c, i) => { const e = ease(Math.max(0, Math.min(1, p * 1.45 - i * 0.12))); ctx.fillStyle = c; ctx.fillRect(0, 0, w * e, h); }); const e = ease(Math.max(0, Math.min(1, p * 1.45 - 0.45))); clipped(ctx, () => ctx.rect(0, 0, w * e, h), () => ctx.drawImage(b, 0, 0)); }],
  eye: ['Pikit at dilat', (ctx, a, b, p, w, h) => { const open = Math.abs(p * 2 - 1); ctx.fillStyle = '#050408'; ctx.fillRect(0, 0, w, h); const high = h * 0.75 * open ** 1.4; if (high < 1) return; clipped(ctx, () => { if (open > 0.985) ctx.rect(0, 0, w, h); else { ctx.moveTo(-w * 0.3, h / 2); ctx.quadraticCurveTo(w / 2, h / 2 - high * 2, w * 1.3, h / 2); ctx.quadraticCurveTo(w / 2, h / 2 + high * 2, -w * 0.3, h / 2); } }, () => ctx.drawImage(p < 0.5 ? a : b, 0, 0)); }],
};
export const LATEST = more({ ease, clipped, around, alpha, reveal, polygon, noise, tiles, hump, plainTile });
Object.assign(TRANSITIONS, NEWEST, LATEST);
const pixels = globalThis.document?.createElement('canvas');
export const NEWER = ['heart', 'star', 'cross', 'corners', 'stripes', 'slices', 'shatter', 'flip', 'flipUp', 'squeeze', 'drop', 'shake', 'burn', 'blur', 'blocks', 'zigzag', 'waves', 'split', 'tv', 'fan'];
const names = Object.keys(TRANSITIONS).filter((id) => !NEWER.includes(id) && !NEWEST[id] && !LATEST[id]); // a saved video with the mix keeps the transitions that it had

export function drawTransition(ctx, name, a, b, p, seed) {
  const key = name === 'mix' ? names[(seed * 7 + 3) % names.length] : name;
  TRANSITIONS[key][1](ctx, a, b, p, ctx.canvas.width, ctx.canvas.height);
}
