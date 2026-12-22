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
};
const pixels = globalThis.document?.createElement('canvas');
const names = Object.keys(TRANSITIONS);

export function drawTransition(ctx, name, a, b, p, seed) {
  const key = name === 'mix' ? names[(seed * 7 + 3) % names.length] : name;
  TRANSITIONS[key][1](ctx, a, b, p, ctx.canvas.width, ctx.canvas.height);
}
