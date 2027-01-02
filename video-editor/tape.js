// A drawing surface that writes down instead of drawing: where the picture of a clip goes in every frame, and the words and shapes over it as a picture of their own.
// From that the app of Android makes the video itself (film-native.js, Film.java). What cannot be written down exactly throws NotNative, and the usual export does the work.
export class NotNative extends Error {}
const no = (why) => { throw new NotNative(why); };

/* ---------- colours: what a CSS filter does, as steps of 3 x 3 numbers and a shift ---------- */
const spun = (deg) => { const a = (deg * Math.PI) / 180; const c = Math.cos(a); const s = Math.sin(a); return [0.213 + c * 0.787 - s * 0.213, 0.715 - c * 0.715 - s * 0.715, 0.072 - c * 0.072 + s * 0.928, 0.213 - c * 0.213 + s * 0.143, 0.715 + c * 0.285 + s * 0.14, 0.072 - c * 0.072 - s * 0.283, 0.213 - c * 0.213 - s * 0.787, 0.715 - c * 0.715 + s * 0.715, 0.072 + c * 0.928 + s * 0.072]; };
const same = (k) => [k, 0, 0, 0, k, 0, 0, 0, k];
const STEPS = {
  brightness: (v) => [...same(v), 0], contrast: (v) => [...same(v), 0.5 - v / 2], invert: (v) => [...same(1 - 2 * Math.min(1, v)), Math.min(1, v)],
  saturate: (v) => [0.213 + 0.787 * v, 0.715 - 0.715 * v, 0.072 - 0.072 * v, 0.213 - 0.213 * v, 0.715 + 0.285 * v, 0.072 - 0.072 * v, 0.213 - 0.213 * v, 0.715 - 0.715 * v, 0.072 + 0.928 * v, 0],
  grayscale: (v) => { const k = 1 - Math.min(1, v); return [0.2126 + 0.7874 * k, 0.7152 - 0.7152 * k, 0.0722 - 0.0722 * k, 0.2126 - 0.2126 * k, 0.7152 + 0.2848 * k, 0.0722 - 0.0722 * k, 0.2126 - 0.2126 * k, 0.7152 - 0.7152 * k, 0.0722 + 0.9278 * k, 0]; },
  sepia: (v) => { const k = 1 - Math.min(1, v); return [0.393 + 0.607 * k, 0.769 - 0.769 * k, 0.189 - 0.189 * k, 0.349 - 0.349 * k, 0.686 + 0.314 * k, 0.168 - 0.168 * k, 0.272 - 0.272 * k, 0.534 - 0.534 * k, 0.131 + 0.869 * k, 0]; },
  'hue-rotate': (v) => [...spun(v), 0],
};
export const MOST_STEPS = 8;
export function colourSteps(filter) {
  if (!filter || filter === 'none') return [];
  const out = []; const rest = filter.replace(/([a-z-]+)\(\s*(-?[\d.]+(?:e-?\d+)?)(deg|%)?\s*\)/g, (_, name, v, unit) => { if (!Object.hasOwn(STEPS, name)) no(`filter ${name}`); out.push(STEPS[name](unit === '%' ? v / 100 : Number(v)).map((n) => Math.round(n * 1e5) / 1e5)); return ''; });
  if (rest.trim()) no(`filter ${filter}`); if (out.length > MOST_STEPS) no('filters'); return out;
}

const PATH = new Set(['moveTo', 'lineTo', 'closePath', 'rect', 'roundRect', 'arc', 'arcTo', 'ellipse', 'bezierCurveTo', 'quadraticCurveTo']);
const PAINT = new Set(['drawImage', 'fillRect', 'strokeRect', 'clearRect', 'fill', 'stroke', 'fillText', 'strokeText', 'putImageData']);
const short = (n) => Math.round(n * 1e4) / 1e4;

// A picture that only Android has: of a clip, or one that it made just before.
export class Shot { constructor(key, width, height) { this.key = key; this.width = width; this.height = height; } }

// keep(data, x, y, w, h): stores the pixels of a layer and gives its number.
export function tape(width, height, keep) {
  const bare = (w, h, often) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c.getContext('2d', often ? { willReadFrequently: true } : undefined); };
  const top = bare(width, height, true); const stencil = bare(width, height, true);
  const colours = [[]]; const colourKeys = new Map([['none', 0]]);
  const colour = (filter) => { const key = filter || 'none'; if (!colourKeys.has(key)) { const steps = colourSteps(key); colourKeys.set(key, colours.length); colours.push(steps); } return colourKeys.get(key); };
  const pictures = new WeakMap(); let many = 0; const named = (o) => { if (!pictures.has(o)) pictures.set(o, many += 1); return pictures.get(o); };
  const seen = new Map(); const cut = new Map(); // what was drawn -> the number of its layer
  let ops; let over; let dirty; let log; let endings = null;

  // The pixels of a layer, only the part that has any.
  function layerOf(ctx, w, h) {
    const { data } = ctx.getImageData(0, 0, w, h); const dots = new Uint32Array(data.buffer); let [x0, y0, x1, y1] = [w, h, -1, -1];
    for (let y = 0; y < h; y++) { const row = y * w; let a = 0; while (a < w && !dots[row + a]) a++; if (a === w) continue; let b = w - 1; while (!dots[row + b]) b--; if (y0 === h) y0 = y; y1 = y; if (a < x0) x0 = a; if (b > x1) x1 = b; }
    if (x1 < 0) return -1;
    const [cw, ch] = [x1 - x0 + 1, y1 - y0 + 1]; const part = new Uint32Array(cw * ch); for (let y = 0; y < ch; y++) part.set(dots.subarray((y0 + y) * w + x0, (y0 + y) * w + x1 + 1), y * cw);
    return keep(new Uint8Array(part.buffer), x0, y0, cw, ch);
  }

  // One surface: the frame itself ('F'), a clip that is coming in ('B') or the small one that blurs ('T').
  function surface(to, real, w, h) {
    const made = new Map(); let path = []; let clips = [null, -1]; const stack = [];
    const box = to === 'F' ? { width: w, height: h } : new Shot(to, w, h);
    const matrix = () => { const m = real.getTransform(); return [m.a, m.b, m.c, m.d, m.e, m.f]; };
    const shadow = () => (real.shadowBlur || real.shadowOffsetX || real.shadowOffsetY) && !/^#000000$|^rgba\(\d+, \d+, \d+, 0\)$/.test(real.shadowColor) ? true : (real.shadowBlur || real.shadowOffsetX || real.shadowOffsetY) && real.shadowColor === '#000000';
    const quad = (key, x, y, qw, qh, uv, rgb) => { const [a, b, c, d, e, f] = matrix(); ops.push([to, key, [a * qw, b * qw, c * qh, d * qh, a * x + c * y + e, b * x + d * y + f].map(short), uv.map((n) => Math.round(n * 1e6) / 1e6), short(real.globalAlpha), rgb ? 0 : colour(real.filter), clips[0] ? clips[0].map(short) : 0, clips[1], rgb || 0]); };
    const plain = () => { const s = real.fillStyle; if (typeof s !== 'string') return null; const six = /^#([\da-f]{2})([\da-f]{2})([\da-f]{2})$/i.exec(s); if (six) return [...six.slice(1).map((n) => parseInt(n, 16) / 255), 1].map(short); const four = /^rgba\((\d+), (\d+), (\d+), ([\d.]+)\)$/.exec(s); return four ? [four[1] / 255, four[2] / 255, four[3] / 255, Number(four[4])].map(short) : null; };

    function clipped(args) {
      if (args.length && typeof args[0] === 'object') return no('clip path'); const at = (m, x, y) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
      if (path.length === 1 && path[0][0] === 'rect') {
        const [, [x, y, rw, rh], m] = path[0];
        if ((Math.abs(m[1]) < 1e-9 && Math.abs(m[2]) < 1e-9) || (Math.abs(m[0]) < 1e-9 && Math.abs(m[3]) < 1e-9)) { const [a, b] = [at(m, x, y), at(m, x + rw, y + rh)]; const r = [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[0], b[0]), Math.max(a[1], b[1])]; const was = clips[0]; clips = [was ? [Math.max(was[0], r[0]), Math.max(was[1], r[1]), Math.min(was[2], r[2]), Math.min(was[3], r[3])] : r, clips[1]]; return undefined; }
      }
      if (to === 'T') no('clip on the small one'); if (clips[1] >= 0) no('two shapes at once');
      const key = JSON.stringify([path, args]); if (!cut.has(key)) { // a shape: its stencil
        stencil.setTransform(1, 0, 0, 1, 0, 0); stencil.clearRect(0, 0, stencil.canvas.width, stencil.canvas.height); stencil.beginPath(); for (const [name, given, m] of path) { stencil.setTransform(...m); stencil[name](...given); } stencil.setTransform(1, 0, 0, 1, 0, 0); stencil.fillStyle = '#ffffff'; stencil.fill(...args); cut.set(key, layerOf(stencil, stencil.canvas.width, stencil.canvas.height));
      }
      const got = cut.get(key); if (got < 0) clips = [[0, 0, 0, 0], -1]; else clips = [clips[0], got]; return undefined;
    }
    function note(name, args) { if (over) log.push(name, ...args.map((a) => (a && typeof a === 'object' ? (Array.isArray(a) ? a.join() : a instanceof HTMLImageElement || a instanceof ImageBitmap ? `i${named(a)}` : a instanceof CanvasGradient ? 'g' : a instanceof DOMMatrix ? a.toString() : `?${many += 1}`) : a))); }
    function paint(name, args) {
      const [what] = args;
      if (name === 'drawImage' && what instanceof Shot) {
        if (dirty) no('a picture over the words'); if (shadow()) no('shadow'); const [sw, sh] = [what.width, what.height]; const [a, b, c, d, e, f, g, i] = args.slice(1);
        if (args.length === 9) quad(what.key, e, f, g, i, [a / sw, b / sh, (a + c) / sw, (b + d) / sh]); else quad(what.key, a, b, c ?? sw, d ?? sh, [0, 0, 1, 1]); return undefined;
      }
      if (!dirty && name === 'fillRect' && !shadow() && real.filter === 'none') { const rgb = plain(); if (rgb) { quad('#', ...args, [0, 0, 1, 1], rgb); return undefined; } }
      if (!over || to !== 'F') no(`${name} on the picture`); if (name === 'clearRect' || name === 'putImageData') no(name);
      dirty = true; note(name, args); return real[name](...args);
    }
    const does = (name) => {
      if (PAINT.has(name)) return (...args) => paint(name, args);
      if (name === 'getImageData' || name === 'createPattern' || name === 'reset' || name === 'isPointInPath') return () => no(name);
      return (...args) => {
        note(name, args);
        if (name === 'save') stack.push(clips); else if (name === 'restore') clips = stack.pop() || clips; else if (name === 'beginPath') path = []; else if (PATH.has(name)) path.push([name, args, matrix()]); else if (name === 'clip' && !dirty) clipped(args);
        const back = real[name](...args); if (back instanceof CanvasGradient) { const add = back.addColorStop; back.addColorStop = (...stop) => { note('stop', stop); add.apply(back, stop); }; } return back;
      };
    };
    const rec = { // what draw.js asks when it knows that it is written down
      top(filter) { if (filter) ops.push(['*', colour(filter)]); over = true; }, // from here on nothing belongs to the footage
      get ending() { return endings; },
      keep(id, covers) { endings = { id, covers, canvas: new Shot('A', width, height) }; ops.push(['A', 'F']); },
      second(name, sw, sh) { const r = bare(name === 'T' ? 2 : 1, 1); ops.push([name, '', sw, sh]); return surface(name, r, sw, sh); },
      no,
    };
    return new Proxy(real, {
      get(ctx, name) { if (name === 'canvas') return box; if (name === 'tape') return rec; const v = ctx[name]; if (typeof v !== 'function') return v; if (!made.has(name)) made.set(name, does(name)); return made.get(name); },
      set(ctx, name, v) { if (name === 'globalCompositeOperation' && v !== 'source-over') no(`blend ${v}`); ctx[name] = v; note(name, [v]); return true; },
    });
  }

  // Writes one frame down. paint(ctx) draws it; filter: the colours over the whole footage.
  return {
    colours, colour,
    frame(paint) {
      ops = []; over = false; dirty = false; log = []; top.setTransform(1, 0, 0, 1, 0, 0); top.clearRect(0, 0, width, height); top.save(); const deep = surface('F', top, width, height);
      try { paint(deep); } finally { top.restore(); }
      let layer = -1; if (dirty) { const key = log.join('|'); if (!seen.has(key)) seen.set(key, layerOf(top, width, height)); layer = seen.get(key); if (seen.size > 400) seen.delete(seen.keys().next().value); }
      return [layer, ops];
    },
  };
}
