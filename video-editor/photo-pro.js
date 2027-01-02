// Adjustment layers, fill layers, layer styles and layer masks of the photo editor: what professional programs do without touching the picture itself. Only drawing; photo-pro-panels.js makes the settings.
const surface = (width = 1, height = 1) => Object.assign(document.createElement('canvas'), { width, height }).getContext('2d');
const clamp = (v, a = 0, b = 255) => Math.min(b, Math.max(a, v));
const rgbOf = (hex) => [1, 3, 5].map((i) => parseInt(String(hex || '#000000').slice(i, i + 2), 16) || 0);
const lumaOf = (r, g, b) => 0.299 * r + 0.587 * g + 0.114 * b;
const table = (f) => Uint8ClampedArray.from({ length: 256 }, (_, i) => f(i));

/* ---------- adjustment layers ---------- */

// Each: id, name, settings [key, name, least, most, usual], colours [key, name, usual], and make(v): { matrix, tables, ramp, each }.
const turnHue = (deg, sat) => { // a turn of the colours that keeps the light
  const [c, s] = [Math.cos((deg * Math.PI) / 180), Math.sin((deg * Math.PI) / 180)]; const [R, G, B] = [0.213, 0.715, 0.072]; const k = 1 + sat / 100;
  const m = [[R + c * (1 - R) - s * R, G - c * G - s * G, B - c * B + s * (1 - B)], [R - c * R + s * 0.143, G + c * (1 - G) + s * 0.14, B - c * B - s * 0.283], [R - c * R - s * (1 - R), G - c * G + s * G, B + c * (1 - B) + s * B]];
  return m.map((row) => { const l = [R, G, B]; return row.map((v, i) => l[i] * (1 - k) + v * k); });
};
const mix3 = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const rampOf = (stops) => { const out = new Uint8ClampedArray(768); for (let i = 0; i < 256; i++) { const t = (i / 255) * (stops.length - 1); const n = Math.min(stops.length - 2, Math.floor(t)); out.set(mix3(stops[n], stops[n + 1], t - n), i * 3); } return out; };
export const ADJUSTS = [
  { id: 'bright', name: 'Liwanag at contrast', set: [['light', 'Liwanag', -100, 100, 0], ['contrast', 'Contrast', -100, 100, 0]], make: (v) => { const k = v.contrast >= 0 ? 1 + v.contrast / 60 : 1 + v.contrast / 125; const t = table((i) => (i - 128) * k + 128 + v.light * 1.1); return { tables: [t, t, t] }; } },
  { id: 'levels', name: 'Levels', histogram: true, set: [['black', 'Itim', 0, 200, 0], ['gamma', 'Gitna', 20, 300, 100], ['white', 'Puti', 55, 255, 255], ['low', 'Pinakamadilim na labas', 0, 150, 0], ['high', 'Pinakamaliwanag na labas', 105, 255, 255]], make: (v) => { const span = Math.max(1, v.white - v.black); const t = table((i) => v.low + (v.high - v.low) * clamp((i - v.black) / span, 0, 1) ** (100 / v.gamma)); return { tables: [t, t, t] }; } },
  { id: 'exposure', name: 'Exposure', set: [['stops', 'Exposure', -300, 300, 0], ['offset', 'Offset', -50, 50, 0], ['gamma', 'Gamma', 30, 250, 100]], make: (v) => { const t = table((i) => 255 * clamp((i / 255) ** 2.2 * 2 ** (v.stops / 100) + v.offset / 400, 0, 1) ** (100 / v.gamma / 2.2)); return { tables: [t, t, t] }; } },
  { id: 'vibrance', name: 'Vibrance', set: [['vibrance', 'Vibrance', -100, 100, 0], ['sat', 'Saturation', -100, 100, 0]], make: (v) => ({ each: (d, i) => { const [r, g, b] = [d[i], d[i + 1], d[i + 2]]; const [most, l] = [Math.max(r, g, b), lumaOf(r, g, b)]; const has = (most - Math.min(r, g, b)) / (most + 1); const k = Math.max(0, 1 + v.sat / 100 + (v.vibrance / 100) * (1 - has) * 1.3); d[i] = l + (r - l) * k; d[i + 1] = l + (g - l) * k; d[i + 2] = l + (b - l) * k; } }) },
  { id: 'huesat', name: 'Hue at saturation', set: [['hue', 'Hue', -180, 180, 0], ['sat', 'Saturation', -100, 100, 0], ['light', 'Lightness', -100, 100, 0]], make: (v) => { const t = table((i) => (v.light >= 0 ? i + (255 - i) * (v.light / 100) : i * (1 + v.light / 100))); return { matrix: turnHue(v.hue, v.sat), tables: [t, t, t] }; } },
  { id: 'balance', name: 'Color balance', set: [['dr', 'Madilim: cyan o pula', -100, 100, 0], ['dg', 'Madilim: magenta o berde', -100, 100, 0], ['db', 'Madilim: dilaw o asul', -100, 100, 0], ['mr', 'Gitna: cyan o pula', -100, 100, 0], ['mg', 'Gitna: magenta o berde', -100, 100, 0], ['mb', 'Gitna: dilaw o asul', -100, 100, 0], ['hr', 'Maliwanag: cyan o pula', -100, 100, 0], ['hg', 'Maliwanag: magenta o berde', -100, 100, 0], ['hb', 'Maliwanag: dilaw o asul', -100, 100, 0]], make: (v) => ({ tables: ['r', 'g', 'b'].map((c) => table((i) => { const t = i / 255; return i + 0.55 * (v[`d${c}`] * (1 - t) ** 2 * Math.min(1, t * 5 + 0.25) + v[`m${c}`] * 2 * t * (1 - t) + v[`h${c}`] * t * t * Math.min(1, (1 - t) * 5 + 0.25)); })) }) },
  { id: 'mono', name: 'Itim at puti', set: [['r', 'Pula', -50, 200, 40], ['g', 'Berde', -50, 200, 50], ['b', 'Asul', -50, 200, 10]], make: (v) => { const sum = Math.max(20, v.r + v.g + v.b); const row = [v.r / sum, v.g / sum, v.b / sum]; return { matrix: [row, row, row] }; } },
  { id: 'filter', name: 'Photo filter', colours: [['color', 'Kulay ng salamin', '#ec8a00']], set: [['density', 'Kapal', 0, 100, 30]], make: (v) => { const c = rgbOf(v.color); const k = v.density / 100; const l = lumaOf(...c) || 1; return { tables: c.map((n) => table((i) => i * (1 - k) + i * k * (n / l))) }; } },
  { id: 'mixer', name: 'Channel mixer', set: [['rr', 'Pula mula sa pula', -100, 200, 100], ['rg', 'Pula mula sa berde', -100, 200, 0], ['rb', 'Pula mula sa asul', -100, 200, 0], ['gr', 'Berde mula sa pula', -100, 200, 0], ['gg', 'Berde mula sa berde', -100, 200, 100], ['gb', 'Berde mula sa asul', -100, 200, 0], ['br', 'Asul mula sa pula', -100, 200, 0], ['bg', 'Asul mula sa berde', -100, 200, 0], ['bb', 'Asul mula sa asul', -100, 200, 100]], make: (v) => ({ matrix: ['r', 'g', 'b'].map((a) => ['r', 'g', 'b'].map((b) => v[a + b] / 100)) }) },
  { id: 'gradmap', name: 'Gradient map', colours: [['a', 'Kulay ng dilim', '#14213d'], ['b', 'Kulay ng gitna', '#c1446b'], ['c', 'Kulay ng liwanag', '#ffe8b8']], make: (v) => ({ ramp: rampOf([rgbOf(v.a), rgbOf(v.b), rgbOf(v.c)]) }) },
  { id: 'duo', name: 'Duotone', colours: [['a', 'Tinta', '#1c1b4b'], ['b', 'Papel', '#ffd9a0']], set: [['punch', 'Contrast', 50, 200, 110]], make: (v) => { const r = rampOf([rgbOf(v.a), rgbOf(v.b)]); const t = table((i) => (i - 128) * (v.punch / 100) + 128); return { tables: [t, t, t], ramp: r }; } },
  { id: 'split', name: 'Split toning', colours: [['a', 'Sa madidilim', '#1b6f8a'], ['b', 'Sa maliliwanag', '#ffb066']], set: [['power', 'Lakas', 0, 100, 45]], make: (v) => { const [a, b] = [rgbOf(v.a), rgbOf(v.b)]; const k = v.power / 100; return { each: (d, i) => { const l = lumaOf(d[i], d[i + 1], d[i + 2]) / 255; for (let c = 0; c < 3; c++) d[i + c] += k * 0.42 * ((a[c] - 110) * (1 - l) ** 1.6 * Math.min(1, l * 4 + 0.35) + (b[c] - 180) * l ** 1.6); } }; } },
  { id: 'threshold', name: 'Threshold', set: [['at', 'Hangganan', 1, 255, 128]], make: (v) => ({ ramp: Uint8ClampedArray.from({ length: 768 }, (_, i) => (Math.floor(i / 3) >= v.at ? 255 : 0)) }) },
  { id: 'posterize', name: 'Posterize', set: [['many', 'Ilang antas', 2, 24, 5]], make: (v) => { const t = table((i) => Math.round((i / 255) * (v.many - 1)) * (255 / (v.many - 1))); return { tables: [t, t, t] }; } },
  { id: 'invert', name: 'Invert', make: () => { const t = table((i) => 255 - i); return { tables: [t, t, t] }; } },
  { id: 'solar', name: 'Solarize', set: [['at', 'Hangganan', 40, 220, 128]], make: (v) => { const t = table((i) => (i < v.at ? i : 255 - i)); return { tables: [t, t, t] }; } },
  { id: 'replace', name: 'Palitan ang kulay', colours: [['from', 'Kulay na papalitan', '#2f7fd6'], ['to', 'Bagong kulay', '#e0413c']], set: [['near', 'Lawak', 5, 100, 38]], make: (v) => { // the light and the shade of the thing stay
    const [f, t] = [rgbOf(v.from), rgbOf(v.to)]; const chroma = (r, g, b) => { const s = r + g + b + 30; return [r / s, g / s]; }; const [fx, fy] = chroma(...f); const [fl, most] = [lumaOf(...f) + 12, (v.near / 100) * 0.22 + 0.015];
    return { each: (d, i) => { const [r, g, b] = [d[i], d[i + 1], d[i + 2]]; const [x, y] = chroma(r, g, b); const far = Math.hypot(x - fx, y - fy); if (far > most) return; const k = Math.min(1, (1 - far / most) * 2.2); const l = (lumaOf(r, g, b) + 12) / fl; for (let c = 0; c < 3; c++) d[i + c] += (t[c] * l - d[i + c]) * k; } }; } },
  { id: 'shadows', name: 'Shadows at highlights', set: [['dark', 'Iangat ang dilim', 0, 100, 35], ['bright', 'Ibaba ang liwanag', 0, 100, 25]], make: (v) => { const t = table((i) => { const x = i / 255; return 255 * clamp(x + (v.dark / 100) * 0.42 * x * (1 - x) ** 3 * 4 - (v.bright / 100) * 0.42 * (1 - x) * x ** 3 * 4, 0, 1); }); return { tables: [t, t, t] }; } },
];
export const adjustOf = (id) => ADJUSTS.find((a) => a.id === id);
export function usualOf(id) { const a = adjustOf(id); return Object.fromEntries([...(a.set || []).map(([k, , , , usual]) => [k, usual]), ...(a.colours || []).map(([k, , usual]) => [k, usual])]); }
// Changes the pixels of an ImageData. This is also what the tests call.
export function adjustPixels(data, id, values) {
  const own = adjustOf(id); if (!own) return data; const { matrix: m, tables: t, ramp, each } = own.make({ ...usualOf(id), ...values });
  for (let i = 0; i < data.length; i += 4) {
    if (!data[i + 3]) continue; if (each) { each(data, i); continue; }
    let [r, g, b] = [data[i], data[i + 1], data[i + 2]];
    if (m) [r, g, b] = [clamp(m[0][0] * r + m[0][1] * g + m[0][2] * b), clamp(m[1][0] * r + m[1][1] * g + m[1][2] * b), clamp(m[2][0] * r + m[2][1] * g + m[2][2] * b)];
    if (t) { r = t[0][Math.round(r)]; g = t[1][Math.round(g)]; b = t[2][Math.round(b)]; }
    if (ramp) { const l = Math.round(lumaOf(r, g, b)) * 3; r = ramp[l]; g = ramp[l + 1]; b = ramp[l + 2]; }
    data[i] = r; data[i + 1] = g; data[i + 2] = b;
  }
  return data;
}
const work = surface(); const part = surface();
const clean = (ctx, width, height) => { Object.assign(ctx.canvas, { width, height }); return ctx; };
// The layer changes everything that lies below it, or only what its mask shows.
export function drawAdjust(ctx, l, veil) {
  const { width, height } = ctx.canvas; clean(work, width, height);
  for (let top = 0; top < height; top += 512) { const high = Math.min(512, height - top); const piece = ctx.getImageData(0, top, width, high); adjustPixels(piece.data, l.kind, l.values); work.putImageData(piece, 0, top); } // in strips: a phone has little memory
  if (veil) { work.globalCompositeOperation = 'destination-in'; work.drawImage(veil, 0, 0, width, height); work.globalCompositeOperation = 'source-over'; }
  ctx.save(); ctx.globalAlpha = (l.opacity ?? 100) / 100; ctx.globalCompositeOperation = l.blend || 'source-atop'; ctx.drawImage(work.canvas, 0, 0); ctx.restore();
}

/* ---------- fill layers ---------- */

export const FILLS = [['solid', 'Isang kulay'], ['linear', 'Gradient'], ['radial', 'Bilog na gradient'], ['cone', 'Paikot'], ['stripes', 'Guhit-guhit'], ['dots', 'Tuldok'], ['checks', 'Parisukat'], ['grid', 'Grid'], ['rays', 'Sinag'], ['noise', 'Butil']];
export function drawFill(ctx, l) {
  const { width: w, height: h } = ctx.canvas; const [x, y] = [(l.x / 100) * w, (l.y / 100) * h]; const a = ((l.angle || 0) * Math.PI) / 180; const long = Math.hypot(w, h) * ((l.size || 100) / 100); const [one, two] = [l.color || '#3b8cff', l.color2 || '#ff8fc0'];
  const cell = Math.max(3, (Math.min(w, h) * (l.cell || 6)) / 100); const cover = (c) => { c.fillRect(-long * 2 - w, -long * 2 - h, long * 4 + w * 2, long * 4 + h * 2); };
  ctx.save();
  if (l.kind === 'solid') { ctx.fillStyle = one; ctx.fillRect(0, 0, w, h); } else if (l.kind === 'noise') {
    const n = surface(160, 160); const d = n.createImageData(160, 160); let seed = 7; for (let i = 0; i < d.data.length; i += 4) { seed = (seed * 16807) % 2147483647; d.data.fill((seed & 255), i, i + 3); d.data[i + 3] = 255; } n.putImageData(d, 0, 0); ctx.fillStyle = ctx.createPattern(n.canvas, 'repeat'); ctx.scale(cell / 24 + 0.6, cell / 24 + 0.6); ctx.fillRect(0, 0, w * 2, h * 2);
  } else if (['linear', 'radial', 'cone'].includes(l.kind)) {
    const g = l.kind === 'linear' ? ctx.createLinearGradient(x - (Math.cos(a) * long) / 2, y - (Math.sin(a) * long) / 2, x + (Math.cos(a) * long) / 2, y + (Math.sin(a) * long) / 2) : l.kind === 'radial' ? ctx.createRadialGradient(x, y, 0, x, y, long / 2) : ctx.createConicGradient(a, x, y);
    g.addColorStop(0, one); if (l.color3) g.addColorStop(0.5, l.color3); g.addColorStop(l.kind === 'cone' ? 0.5 : 1, l.clear ? `${two}00` : two); if (l.kind === 'cone') g.addColorStop(1, one); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  } else {
    if (!l.clear) { ctx.fillStyle = two; ctx.fillRect(0, 0, w, h); } ctx.translate(x, y); ctx.rotate(a); ctx.fillStyle = one;
    if (l.kind === 'rays') { const n = Math.max(6, Math.round(120 / (l.cell || 6))); for (let i = 0; i < n; i++) { ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, Math.hypot(w, h) * 2, (i / n) * 2 * Math.PI, ((i + 0.5) / n) * 2 * Math.PI); ctx.fill(); } } else {
      const k = surface(Math.ceil(cell) * 2, Math.ceil(cell) * 2); const s = k.canvas.width; k.fillStyle = one; if (l.kind === 'stripes') k.fillRect(0, 0, s, s / 2); else if (l.kind === 'grid') { k.fillRect(0, 0, s, Math.max(1, s / 14)); k.fillRect(0, 0, Math.max(1, s / 14), s); } else if (l.kind === 'checks') { k.fillRect(0, 0, s / 2, s / 2); k.fillRect(s / 2, s / 2, s / 2, s / 2); } else { k.beginPath(); k.arc(s / 2, s / 2, s * 0.24, 0, 7); k.fill(); }
      ctx.fillStyle = ctx.createPattern(k.canvas, 'repeat'); cover(ctx);
    }
  }
  ctx.restore();
}

/* ---------- layer styles ---------- */

export const STYLES = [
  { id: 'shadow', name: 'Drop shadow', colour: '#000000', set: [['far', 'Layo', 0, 30, 5], ['soft', 'Lambot', 0, 40, 8], ['angle', 'Anggulo ng ilaw', 0, 360, 60], ['power', 'Lakas', 0, 100, 65]] },
  { id: 'glow', name: 'Outer glow', colour: '#45d0ff', set: [['soft', 'Lawak', 1, 50, 14], ['power', 'Lakas', 0, 100, 90]] },
  { id: 'stroke', name: 'Stroke', colour: '#ffffff', set: [['size', 'Kapal', 1, 24, 4]] },
  { id: 'paint', name: 'Color overlay', colour: '#3b8cff', set: [['power', 'Lakas', 0, 100, 100]] },
  { id: 'fade', name: 'Gradient overlay', colour: '#ffcf5a', second: '#ff5b7f', set: [['angle', 'Anggulo', 0, 360, 90], ['power', 'Lakas', 0, 100, 100]] },
  { id: 'inner', name: 'Inner shadow', colour: '#000000', set: [['far', 'Layo', 0, 20, 3], ['soft', 'Lambot', 0, 30, 5], ['power', 'Lakas', 0, 100, 70]] },
  { id: 'inglow', name: 'Inner glow', colour: '#ffffff', set: [['soft', 'Lawak', 1, 40, 8], ['power', 'Lakas', 0, 100, 80]] },
  { id: 'bevel', name: 'Bevel at emboss', colour: '#ffffff', set: [['size', 'Kapal', 1, 16, 3], ['soft', 'Lambot', 0, 12, 2], ['power', 'Lakas', 0, 100, 75]] },
  { id: 'satin', name: 'Kintab', colour: '#ffffff', set: [['power', 'Lakas', 0, 100, 45]] },
];
export const styleUsual = (id) => { const s = STYLES.find((x) => x.id === id); return { color: s.colour, ...(s.second && { color2: s.second }), ...Object.fromEntries(s.set.map(([k, , , , usual]) => [k, usual])) }; };
const sets = (o) => Object.fromEntries(Object.entries(o).map(([id, more]) => [id, { ...styleUsual(id), ...more }]));
export const STYLE_SETS = [
  ['Malinis na anino', sets({ shadow: {} })], ['Malambot', sets({ shadow: { far: 9, soft: 26, power: 50 } })], ['Sticker', sets({ stroke: { size: 6 }, shadow: { far: 3, soft: 6 } })], ['Neon', sets({ glow: { color: '#35d6ff', soft: 20 }, inglow: { color: '#e8fbff', soft: 4 } })],
  ['Ginto', sets({ fade: { color: '#fff1b8', color2: '#b8791f' }, bevel: { size: 3 }, shadow: { soft: 6 } })], ['Chrome', sets({ fade: { color: '#ffffff', color2: '#6d7f92' }, bevel: { size: 2, soft: 1 }, satin: {}, shadow: { soft: 5 } })], ['Nakaukit', sets({ inner: { far: 4, soft: 5, power: 85 }, paint: { color: '#8b8f96', power: 35 } })], ['Salamin', sets({ paint: { color: '#dff3ff', power: 55 }, bevel: { size: 2, soft: 2 }, satin: { power: 60 }, shadow: { soft: 14, power: 40 } })],
  ['Dobleng kulay', sets({ fade: { color: '#45d0ff', color2: '#b265ff' } })], ['Apoy', sets({ fade: { color: '#fff3a0', color2: '#ff3b1f' }, glow: { color: '#ff7a1f', soft: 18 } })], ['Papel', sets({ stroke: { size: 3, color: '#ffffff' }, shadow: { far: 2, soft: 10, power: 55 }, inner: { far: 1, soft: 3, power: 25 } })], ['Mahabang anino', sets({ shadow: { far: 22, soft: 2, power: 40 } })],
];
const [shape, tint, sum] = [0, 1, 2].map(() => surface());
// from: a canvas with only the layer. Gives a canvas with the layer and its styles.
export function styled(from, styles) {
  const { width: w, height: h } = from; const u = Math.min(w, h) / 200; const at = (a, far) => [-Math.cos((a * Math.PI) / 180) * far * u, Math.sin((a * Math.PI) / 180) * far * u]; clean(sum, w, h);
  const sil = (colour) => { clean(shape, w, h); shape.drawImage(from, 0, 0); shape.globalCompositeOperation = 'source-in'; shape.fillStyle = colour; shape.fillRect(0, 0, w, h); shape.globalCompositeOperation = 'source-over'; return shape.canvas; };
  const put = (el, dx, dy, blur, power) => { sum.save(); sum.globalAlpha = power / 100; if (blur) sum.filter = `blur(${Math.max(0.3, blur * u)}px)`; sum.drawImage(el, dx, dy); sum.restore(); };
  // Only inside the layer: paint(tint) draws, and what lies outside is taken away.
  const inside = (paint, power, blend = 'source-over') => { clean(tint, w, h); tint.save(); paint(tint); tint.restore(); tint.globalCompositeOperation = 'destination-in'; tint.drawImage(from, 0, 0); tint.globalCompositeOperation = 'source-over'; sum.save(); sum.globalAlpha = power / 100; sum.globalCompositeOperation = blend; sum.drawImage(tint.canvas, 0, 0); sum.restore(); };
  const rim = (colour, dx, dy, blur) => (c) => { const hole = surface(w, h); hole.fillStyle = colour; hole.fillRect(0, 0, w, h); hole.globalCompositeOperation = 'destination-out'; hole.drawImage(from, dx, dy); if (blur) c.filter = `blur(${Math.max(0.3, blur * u)}px)`; c.drawImage(hole.canvas, 0, 0); if (blur > 4) c.drawImage(hole.canvas, 0, 0); };
  const { shadow: s, glow: g, stroke: k, paint: p, fade: f, inner: n, inglow: i, bevel: b, satin: t } = styles;
  if (s) { const [dx, dy] = at(s.angle, s.far); put(sil(s.color), dx, dy, s.soft, s.power); }
  if (g) { const el = sil(g.color); put(el, 0, 0, g.soft, g.power); put(el, 0, 0, g.soft / 2.5, g.power); }
  if (k) { const el = sil(k.color); const r = k.size * u; const steps = Math.max(16, Math.min(48, Math.round(r * 3))); for (let q = 0; q < steps; q++) { const a = (q / steps) * 2 * Math.PI; sum.drawImage(el, Math.cos(a) * r, Math.sin(a) * r); } if (r > 5) sum.drawImage(el, 0, 0); }
  sum.drawImage(from, 0, 0);
  if (p) inside((c) => { c.fillStyle = p.color; c.fillRect(0, 0, w, h); }, p.power);
  if (f) inside((c) => { const [x0, y0, x1, y1] = boundsOf(from); const a = (f.angle * Math.PI) / 180; const [mx, my] = [(x0 + x1) / 2, (y0 + y1) / 2]; const half = (Math.abs(Math.cos(a)) * (x1 - x0) + Math.abs(Math.sin(a)) * (y1 - y0)) / 2 || 1; const grad = c.createLinearGradient(mx - Math.cos(a) * half, my - Math.sin(a) * half, mx + Math.cos(a) * half, my + Math.sin(a) * half); grad.addColorStop(0, f.color); grad.addColorStop(1, f.color2); c.fillStyle = grad; c.fillRect(0, 0, w, h); }, f.power);
  if (t) inside((c) => { const [x0, y0, x1, y1] = boundsOf(from); const grad = c.createLinearGradient(x0, y0, x0 + (y1 - y0) * 0.35, y1); for (const [q, a] of [[0, 0], [0.38, 0.9], [0.5, 1], [0.505, 0], [0.8, 0.15], [1, 0.6]]) grad.addColorStop(q, `${t.color}${Math.round(a * 200).toString(16).padStart(2, '0')}`); c.fillStyle = grad; c.fillRect(0, 0, w, h); }, t.power);
  if (n) { const [dx, dy] = at(s?.angle ?? 60, n.far); inside(rim(n.color, dx, dy, n.soft), n.power); }
  if (i) inside(rim(i.color, 0, 0, i.soft), i.power);
  if (b) { const r = b.size * 0.5; const [dx, dy] = at(s?.angle ?? 60, r); inside(rim(b.color, dx, dy, b.soft * 0.5), b.power); inside(rim('#000000', -dx, -dy, b.soft * 0.5), b.power * 0.7); }
  return sum.canvas;
}
const look = surface();
function boundsOf(el) { // where the layer is, measured on a small copy
  const k = 120 / Math.max(el.width, el.height); const [w, h] = [Math.max(1, Math.round(el.width * k)), Math.max(1, Math.round(el.height * k))]; clean(look, w, h); look.drawImage(el, 0, 0, w, h); const { data } = look.getImageData(0, 0, w, h); let [a, b, c, d] = [w, h, 0, 0];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (data[(y * w + x) * 4 + 3] > 20) { a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x + 1); d = Math.max(d, y + 1); }
  return c > a ? [a / k, b / k, c / k, d / k] : [0, 0, el.width, el.height];
}
const made = new Map(); // a layer that does not change is not made again
// paint(ctx): draws only the layer. veil: its mask, or null.
export function drawStyled(ctx, l, key, veil, paint) {
  const { width, height } = ctx.canvas; const name = `${key}|${width}x${height}|${JSON.stringify({ ...l, opacity: 0, blend: 0 })}`; let got = made.get(l.id);
  if (got?.name !== name) {
    const c = got?.c || surface(); clean(part, width, height); paint(part); if (veil) { part.globalCompositeOperation = 'destination-in'; part.drawImage(veil, 0, 0, width, height); part.globalCompositeOperation = 'source-over'; }
    clean(c, width, height); c.drawImage(l.styles && Object.keys(l.styles).length ? styled(part.canvas, l.styles) : part.canvas, 0, 0); made.delete(l.id); if (made.size > 5) made.delete(made.keys().next().value); made.set(l.id, got = { c, name });
  }
  ctx.save(); ctx.globalAlpha = (l.opacity ?? 100) / 100; ctx.globalCompositeOperation = l.blend || 'source-over'; ctx.drawImage(got.c.canvas, 0, 0); ctx.restore();
}

/* ---------- actions: several steps in one press ---------- */

const adjust = (kind, values, more) => ({ type: 'adjust', kind, values: { ...usualOf(kind), ...values }, x: 50, y: 50, opacity: 100, ...more });
export const ACTIONS = [
  ['Cinematic na teal at kahel', [adjust('split', { a: '#0d6b80', b: '#ffad66', power: 60 }), adjust('levels', { black: 12, low: 8 })]], ['Magasin', [adjust('shadows', { dark: 30, bright: 15 }), adjust('vibrance', { vibrance: 35 }), adjust('bright', { contrast: 14 })]],
  ['Lumang film', [adjust('levels', { low: 28, high: 240 }), adjust('split', { a: '#2a5f6b', b: '#ffcf8a', power: 50 }), adjust('vibrance', { sat: -18 })]], ['Matapang na itim at puti', [adjust('mono', { r: 60, g: 35, b: 5 }), adjust('bright', { contrast: 32 })]],
  ['Maaliwalas', [adjust('exposure', { stops: 35 }), adjust('shadows', { dark: 50, bright: 0 }), adjust('filter', { color: '#ffb36b', density: 12 })]], ['Gabing asul', [adjust('exposure', { stops: -70 }), adjust('filter', { color: '#2f6bff', density: 45 }), adjust('bright', { contrast: 18 })]],
  ['Duotone na poster', [adjust('duo', {})]], ['Ginintuang hapon', [adjust('filter', { color: '#ff9a2e', density: 34 }), adjust('shadows', { dark: 25, bright: 20 }), adjust('vibrance', { vibrance: 25 })]],
  ['Malamig at moderno', [adjust('balance', { dr: -12, db: 16, hr: -6, hb: 10 }), adjust('bright', { contrast: 15, light: 4 })]], ['Kupas na moda', [adjust('levels', { low: 34 }), adjust('vibrance', { sat: -28 }), adjust('filter', { color: '#e6b8a2', density: 18 })]],
];
