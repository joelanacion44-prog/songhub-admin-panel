// Every transition draws `a` (the last picture of the previous clip) turning into `b`; p runs from 0 to 1.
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
const pixels = globalThis.document?.createElement('canvas');
export const NEWER = ['heart', 'star', 'cross', 'corners', 'stripes', 'slices', 'shatter', 'flip', 'flipUp', 'squeeze', 'drop', 'shake', 'burn', 'blur', 'blocks', 'zigzag', 'waves', 'split', 'tv', 'fan'];
const names = Object.keys(TRANSITIONS).filter((id) => !NEWER.includes(id)); // a saved video with the mix keeps the transitions that it had

export function drawTransition(ctx, name, a, b, p, seed) {
  const key = name === 'mix' ? names[(seed * 7 + 3) % names.length] : name;
  TRANSITIONS[key][1](ctx, a, b, p, ctx.canvas.width, ctx.canvas.height);
}
