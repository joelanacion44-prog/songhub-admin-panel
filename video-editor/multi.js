// Multi frame. PANES shows one clip in many frames; GRIDS puts other videos and pictures next to it.
const surface = () => document.createElement('canvas').getContext('2d');
let whole = null;
let cell = null;
let mist = null;
const box = (ctx, x, y, w, h, r) => { ctx.beginPath(); if (r && ctx.roundRect) ctx.roundRect(x, y, w, h, r); else ctx.rect(x, y, w, h); };

export const LEAN = 0.32; // what does not fit is cut mostly from below, because faces are above the middle
// Draws a part of the picture so that it fills a frame. o: zoom, dx (part of the picture), flip, high (upside down), filter, angle, round, edge, path
function pane(ctx, from, x, y, w, h, o = {}) {
  const { width: W, height: H } = from;
  const scale = Math.max(w / W, h / H) * (o.zoom || 1);
  const [sw, sh] = [w / scale, h / scale];
  const sx = Math.max(0, Math.min(W - sw, (W - sw) / 2 + (o.dx || 0) * W));
  const sy = Math.max(0, Math.min(H - sh, (H - sh) * LEAN));
  ctx.save();
  ctx.translate(x + w / 2, y + h / 2);
  if (o.angle) ctx.rotate(o.angle);
  if (o.edge) {
    // Three pale layers look like a shadow and cost much less than a real one.
    ctx.fillStyle = 'rgba(0,0,0,.13)';
    for (const wide of [1.6, 2.3, 3]) { const s = o.edge * wide; box(ctx, -w / 2 - s, -h / 2 - s + o.edge, w + s * 2, h + s * 2, (o.round || 0) + s); ctx.fill(); }
    ctx.fillStyle = o.colour || '#ffffff';
    box(ctx, -w / 2 - o.edge, -h / 2 - o.edge, w + o.edge * 2, h + o.edge * (o.foot || 2), o.round ? o.round + o.edge : 0); ctx.fill();
  }
  if (o.path) { ctx.beginPath(); o.path(ctx, w, h); ctx.clip(); } else if (o.round) { box(ctx, -w / 2, -h / 2, w, h, o.round); ctx.clip(); }
  ctx.scale(o.flip ? -1 : 1, o.high ? -1 : 1);
  if (o.filter) { // on a canvas of the size of the frame, so the filter has little to do
    cell ||= surface();
    Object.assign(cell.canvas, { width: Math.ceil(w), height: Math.ceil(h) });
    cell.filter = o.filter;
    cell.drawImage(from, sx, sy, sw, sh, 0, 0, w, h);
    ctx.drawImage(cell.canvas, 0, 0, w, h, -w / 2, -h / 2, w, h);
  } else ctx.drawImage(from, sx, sy, sw, sh, -w / 2, -h / 2, w, h);
  ctx.restore();
}
const dark = (ctx, w, h, colour = '#0b0a0e') => { ctx.fillStyle = colour; ctx.fillRect(0, 0, w, h); };
const soft = (ctx, from, w, h) => { // shrinking and enlarging blurs cheaply
  mist ||= surface();
  Object.assign(mist.canvas, { width: 36, height: Math.max(1, Math.round((36 * h) / w)) });
  mist.drawImage(from, 0, 0, 36, mist.canvas.height);
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(mist.canvas, 0, 0, w, h);
  ctx.fillStyle = 'rgba(0,0,0,.4)';
  ctx.fillRect(0, 0, w, h);
};
const grid = (cols, rows, each = () => ({}), gap = 0.012) => (ctx, from, w, h, b, time) => {
  dark(ctx, w, h);
  const g = b * gap;
  const [cw, ch] = [(w - g * (cols + 1)) / cols, (h - g * (rows + 1)) / rows];
  for (let i = 0; i < cols * rows; i++) {
    const [c, r] = [i % cols, Math.floor(i / cols)];
    const o = each(i, c, r, time);
    if (o) pane(ctx, from, g + c * (cw + g), g + r * (ch + g), cw, ch, o);
  }
};
// parts in percent: [x, y, w, h, options]
const parts = (list, gap = 0.007) => (ctx, from, w, h, b) => { dark(ctx, w, h); const g = b * gap; for (const [x, y, pw, ph, o] of list) pane(ctx, from, (x * w) / 100 + g, (y * h) / 100 + g, (pw * w) / 100 - g * 2, (ph * h) / 100 - g * 2, o); };
const POP = ['sepia(1) saturate(4) hue-rotate(290deg)', 'sepia(1) saturate(4) hue-rotate(150deg)', 'sepia(1) saturate(4) hue-rotate(15deg)', 'sepia(1) saturate(4) hue-rotate(220deg)', 'grayscale(1) contrast(1.4)', 'sepia(1) saturate(4) hue-rotate(80deg)'];
const slab = (points) => (ctx, from, w, h, b) => {
  dark(ctx, w, h, '#ffffff');
  points.forEach(([poly, o]) => {
    ctx.save(); ctx.beginPath(); poly.forEach(([x, y], i) => ctx[i ? 'lineTo' : 'moveTo'](x * w, y * h)); ctx.closePath(); ctx.clip();
    const [xs, ys] = [poly.map((p) => p[0]), poly.map((p) => p[1])]; const [x0, y0] = [Math.max(0, Math.min(...xs)), Math.max(0, Math.min(...ys))];
    pane(ctx, from, x0 * w, y0 * h, (Math.min(1, Math.max(...xs)) - x0) * w, (Math.min(1, Math.max(...ys)) - y0) * h, o); ctx.restore();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = b * 0.014; ctx.beginPath(); poly.forEach(([x, y], i) => ctx[i ? 'lineTo' : 'moveTo'](x * w, y * h)); ctx.closePath(); ctx.stroke();
  });
};
const card = (ctx, from, w, h, b, size, o) => { const [cw, ch] = [w * size, h * size]; pane(ctx, from, (w - cw) / 2, (h - ch) / 2, cw, ch, o); };
const arrive = (time, i, each) => { const p = Math.max(0, Math.min(1, (time - i * each) / 0.25)); return 1 - (1 - p) ** 3; };

export const PANES = [
  ['twoSide', 'Dalawa, magkatabi', grid(2, 1)], ['twoUp', 'Dalawa, taas at baba', grid(1, 2)],
  ['threeCol', 'Tatlong hanay', grid(3, 1)], ['threeRow', 'Tatlong patong', grid(1, 3)],
  ['six', 'Anim na frame', grid(2, 3)], ['sixteen', 'Labing-anim na frame', grid(4, 4, undefined, 0.006)],
  ['bigSide', 'Malaki at tatlo sa gilid', parts([[0, 0, 70, 100], [70, 0, 30, 33.3, { zoom: 1.3 }], [70, 33.3, 30, 33.4, { zoom: 1.7 }], [70, 66.7, 30, 33.3, { zoom: 2.2 }]])],
  ['bigFoot', 'Malaki at tatlo sa ibaba', parts([[0, 0, 100, 72], [0, 72, 33.3, 28, { zoom: 1.3 }], [33.3, 72, 33.4, 28, { zoom: 1.7 }], [66.7, 72, 33.3, 28, { zoom: 2.2 }]])],
  ['bigTwo', 'Malaki at dalawa', parts([[0, 0, 100, 60], [0, 60, 50, 40, { zoom: 1.6, dx: -0.12 }], [50, 60, 50, 40, { zoom: 1.6, dx: 0.12 }]])],
  ['nearRow', 'Malayo, gitna, malapit', grid(1, 3, (i) => ({ zoom: [1, 1.5, 2.3][i] }))],
  ['nearCol', 'Tatlong layo, patayo', grid(3, 1, (i) => ({ zoom: [1, 1.4, 1.9][i] }))],
  ['popFour', 'Pop art, apat', grid(2, 2, (i) => ({ filter: POP[i] }), 0)], ['popNine', 'Pop art, siyam', grid(3, 3, (i) => ({ filter: POP[(i * 5) % 6] }), 0)],
  ['twinSide', 'Magkaharap', grid(2, 1, (i) => ({ flip: i === 1 }), 0)], ['twinUp', 'Baraha', grid(1, 2, (i) => ({ high: i === 1, flip: i === 1 }), 0)],
  ['closeBox', 'Close-up sa sulok', (ctx, from, w, h, b) => { pane(ctx, from, 0, 0, w, h); const s = b * 0.36; pane(ctx, from, w - s - b * 0.05, b * 0.05, s, s, { zoom: 1.9, round: b * 0.03, edge: b * 0.009 }); }],
  ['closeRound', 'Bilog na close-up', (ctx, from, w, h, b) => { pane(ctx, from, 0, 0, w, h); const s = b * 0.4; pane(ctx, from, b * 0.05, h - s - b * 0.05, s, s, { zoom: 2, round: s / 2, edge: b * 0.01, colour: '#ffd968' }); }],
  ['centreCard', 'Card sa malabong likod', (ctx, from, w, h, b) => { soft(ctx, from, w, h); card(ctx, from, w, h, b, 0.78, { round: b * 0.045, edge: b * 0.006 }); }],
  ['softRows', 'Tatlong card sa malabo', (ctx, from, w, h, b) => { soft(ctx, from, w, h); for (let i = 0; i < 3; i++) pane(ctx, from, w * 0.08, h * (0.05 + i * 0.31), w * 0.84, h * 0.28, { zoom: 1 + i * 0.35, round: b * 0.03, edge: b * 0.005 }); }],
  ['slashTwo', 'Hating pahilis', slab([[[[-0.1, -0.1], [1.1, -0.1], [1.1, 0.36], [-0.1, 0.64]], { zoom: 1.1 }], [[[-0.1, 0.64], [1.1, 0.36], [1.1, 1.1], [-0.1, 1.1]], { zoom: 1.5, flip: true }]])],
  ['slashThree', 'Tatlong pahilis', slab([[[[-0.1, -0.1], [1.1, -0.1], [1.1, 0.27], [-0.1, 0.4]]], [[[-0.1, 0.4], [1.1, 0.27], [1.1, 0.6], [-0.1, 0.73]], { zoom: 1.4 }], [[[-0.1, 0.73], [1.1, 0.6], [1.1, 1.1], [-0.1, 1.1]], { zoom: 1.9 }]])],
  ['manga', 'Pahina ng manga', slab([[[[0.02, 0.02], [0.62, 0.02], [0.5, 0.4], [0.02, 0.4]], { zoom: 1.6 }], [[[0.66, 0.02], [0.98, 0.02], [0.98, 0.4], [0.54, 0.4]], { zoom: 2.2 }], [[[0.02, 0.43], [0.98, 0.43], [0.98, 0.68], [0.02, 0.74]]], [[[0.02, 0.77], [0.98, 0.71], [0.98, 0.98], [0.02, 0.98]], { zoom: 1.3, flip: true }]])],
  ['reel', 'Tumatakbong film', (ctx, from, w, h, b, time) => { dark(ctx, w, h); const ch = h * 0.42; const by = (time * 0.35 * ch) % ch; for (let i = -1; i < 3; i++) pane(ctx, from, w * 0.12, i * ch + by, w * 0.76, ch * 0.94); ctx.fillStyle = '#f3efe6'; const hole = h * 0.052; for (let y = -hole * 2; y < h + hole; y += hole * 1.75) for (const x of [0.03, 0.91]) { box(ctx, w * x, y + (by % (hole * 1.75)), w * 0.06, hole, hole * 0.2); ctx.fill(); } }],
  ['stack', 'Patong na litrato', (ctx, from, w, h, b) => { soft(ctx, from, w, h); [[-0.16, 0.62], [0.11, 0.62], [-0.03, 0.62]].forEach(([angle, s]) => card(ctx, from, w, h, b, s, { angle, edge: b * 0.02 })); }],
  ['scatter', 'Kalat na litrato', (ctx, from, w, h, b) => { dark(ctx, w, h, '#6b4a34'); [[0.04, 0.05, -0.1], [0.5, 0.03, 0.08], [0.08, 0.37, 0.07], [0.49, 0.36, -0.06], [0.03, 0.69, -0.05], [0.5, 0.68, 0.1]].forEach(([x, y, angle], i) => pane(ctx, from, x * w, y * h, w * 0.43, h * 0.24, { angle, edge: b * 0.014, foot: 4, zoom: 1 + (i % 3) * 0.4 })); }],
  ['hive', 'Bahay-pukyutan', (ctx, from, w, h, b) => { dark(ctx, w, h, '#1d1207'); const s = w / 2.6; for (let r = -1; r < h / (s * 0.86) + 1; r++) for (let c = -1; c < 4; c++) pane(ctx, from, c * s + (r % 2 ? s / 2 : 0) - s * 0.2, r * s * 0.87 - s * 0.1, s, s * 1.15, { zoom: 1 + ((r + c + 4) % 3) * 0.35, path: (k, pw, ph) => { for (let i = 0; i < 6; i++) k.lineTo(Math.sin((i * Math.PI) / 3) * pw * 0.55, Math.cos((i * Math.PI) / 3) * ph * 0.485); } }); }],
  ['rings', 'Mga bilog', (ctx, from, w, h, b) => { soft(ctx, from, w, h); const s = Math.min(w * 0.62, h * 0.29); for (let i = 0; i < 3; i++) pane(ctx, from, i % 2 ? w * 0.95 - s : w * 0.05, h * (0.05 + i * 0.31), s, s, { zoom: 1 + i * 0.4, round: s / 2, edge: b * 0.01 }); }],
  ['checker', 'Kulay at walang kulay', grid(3, 3, (i) => ({ filter: i % 2 ? 'grayscale(1)' : 'saturate(1.35)' }), 0.004)],
  ['puzzle', 'Pira-pirasong larawan', (ctx, from, w, h, b, time) => { dark(ctx, w, h); const g = b * 0.02; for (let i = 0; i < 12; i++) { const [c, r] = [i % 3, Math.floor(i / 3)]; const off = Math.sin(time * 1.2 + i * 1.9) * g * 0.7; const [cw, ch] = [w / 3, h / 4]; ctx.drawImage(from, c * cw, r * ch, cw, ch, c * cw + g / 2, r * ch + g / 2 + off, cw - g, ch - g); } }],
  ['popping', 'Isa-isang lilitaw', (ctx, from, w, h, b, time) => { dark(ctx, w, h); const now = time % 3.2; for (let i = 0; i < 6; i++) { const p = arrive(now, i, 0.3); if (p <= 0) continue; const [cw, ch] = [w / 2, h / 3]; const g = b * 0.008; pane(ctx, from, (i % 2) * cw + g + (cw * (1 - p)) / 2, Math.floor(i / 2) * ch + g + (ch * (1 - p)) / 2, (cw - g * 2) * p, (ch - g * 2) * p, { zoom: 1 + (i % 3) * 0.35 }); } }],
];
const known = new Map(PANES.map(([id, , paint]) => [id, paint]));
export const isMulti = (clip) => known.has(clip.multi);
export function drawMulti(ctx, id, time) {
  const paint = known.get(id);
  if (!paint) return;
  const { width, height } = ctx.canvas;
  whole ||= surface();
  Object.assign(whole.canvas, { width, height });
  whole.drawImage(ctx.canvas, 0, 0);
  ctx.save();
  ctx.globalAlpha = 1;
  paint(ctx, whole.canvas, width, height, Math.min(width, height), time);
  ctx.restore();
}

// main: the place of the clip; cells: the places of the other files, [x, y, w, h] in percent. small: [x, y, width, shape] over the whole clip.
const third = 100 / 3;
export const GRIDS = [
  { id: 'gSides', name: 'Magkatabi', main: [0, 0, 50, 100], cells: [[50, 0, 50, 100]] },
  { id: 'gUpDown', name: 'Taas at baba', main: [0, 0, 100, 50], cells: [[0, 50, 100, 50]] },
  { id: 'gReact', name: 'Reaction, ako sa ibaba', main: [0, 62, 100, 38], cells: [[0, 0, 100, 62]] },
  { id: 'gGame', name: 'Reaction, ako sa itaas', main: [0, 0, 100, 38], cells: [[0, 38, 100, 62]] },
  { id: 'gRows', name: 'Tatlong video, patong', main: [0, 0, 100, third], cells: [[0, third, 100, third], [0, third * 2, 100, third]] },
  { id: 'gCols', name: 'Tatlong video, hanay', main: [0, 0, third, 100], cells: [[third, 0, third, 100], [third * 2, 0, third, 100]] },
  { id: 'gLeftBig', name: 'Malaki sa kaliwa', main: [0, 0, 64, 100], cells: [[64, 0, 36, 50], [64, 50, 36, 50]] },
  { id: 'gRightBig', name: 'Malaki sa kanan', main: [36, 0, 64, 100], cells: [[0, 0, 36, 50], [0, 50, 36, 50]] },
  { id: 'gTopBig', name: 'Malaki sa itaas', main: [0, 0, 100, 62], cells: [[0, 62, 50, 38], [50, 62, 50, 38]] },
  { id: 'gFootBig', name: 'Malaki sa ibaba', main: [0, 38, 100, 62], cells: [[0, 0, 50, 38], [50, 0, 50, 38]] },
  { id: 'gFour', name: 'Apat na kahon', main: [0, 0, 50, 50], cells: [[50, 0, 50, 50], [0, 50, 50, 50], [50, 50, 50, 50]] },
  { id: 'gOneThree', name: 'Isa at tatlo', main: [0, 0, 100, 66], cells: [0, 1, 2].map((i) => [i * third, 66, third, 34]) },
  { id: 'gSix', name: 'Anim na kahon', main: [0, 0, 50, third], cells: [1, 2, 3, 4, 5].map((i) => [(i % 2) * 50, Math.floor(i / 2) * third, 50, third]) },
  { id: 'gNine', name: 'Siyam na kahon', main: [third, third, third, third], cells: [0, 1, 2, 3, 5, 6, 7, 8].map((i) => [(i % 3) * third, Math.floor(i / 3) * third, third, third]) },
  { id: 'gBefore', name: 'Bago at pagkatapos', main: [0, 0, 50, 100], cells: [[50, 0, 50, 100]], words: ['BAGO', 'PAGKATAPOS'] },
  { id: 'gPipRight', name: 'Maliit, ibaba sa kanan', small: [[77, 78, 38, 'rounded']] },
  { id: 'gPipLeft', name: 'Maliit, itaas sa kaliwa', small: [[23, 20, 38, 'rounded']] },
  { id: 'gPipRound', name: 'Bilog, ibaba sa kaliwa', small: [[23, 80, 36, 'circle']] },
  { id: 'gPipTwo', name: 'Dalawang maliit sa ibaba', small: [[27, 80, 42, 'rounded'], [73, 80, 42, 'rounded']] },
  { id: 'gPipThree', name: 'Tatlong bilog sa ibaba', small: [[19, 84, 27, 'circle'], [50, 84, 27, 'circle'], [81, 84, 27, 'circle']] },
];
export const countOf = (g) => (g.cells || g.small).length;
// A small drawing of a layout for its button.
export function drawGrid(ctx, id) {
  const { width: w, height: h } = ctx.canvas;
  const g = GRIDS.find((x) => x.id === id);
  if (g.cells) {
    const old = Object.assign(document.createElement('canvas'), { width: w, height: h });
    old.getContext('2d').drawImage(ctx.canvas, 0, 0);
    dark(ctx, w, h);
    const put = ([x, y, pw, ph], paint) => paint((x * w) / 100 + 1, (y * h) / 100 + 1, (pw * w) / 100 - 2, (ph * h) / 100 - 2);
    put(g.main, (...at) => pane(ctx, old, ...at));
    g.cells.forEach((c, i) => put(c, (...at) => { ctx.fillStyle = ['#ff7352', '#ffd968', '#6ddba6', '#8f93ff', '#ff8fc4'][i % 5]; ctx.fillRect(...at); }));
  } else g.small.forEach(([x, y, size, shape], i) => { const s = (size * w) / 100; const ph = shape === 'circle' ? s : s * 1.1; ctx.fillStyle = ['#ff7352', '#ffd968', '#6ddba6'][i]; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2; box(ctx, (x * w) / 100 - s / 2, (y * h) / 100 - ph / 2, s, ph, shape === 'circle' ? s / 2 : 5); ctx.fill(); ctx.stroke(); });
}
