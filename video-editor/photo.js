// The photo editor: opening, the stage with the fingers on it, undo, saving. photo-panels.js makes the panels; photo-draw.js draws.
import { cutOut, loadPerson } from './cutout.js';
import { autoOf, maskStroke, stroke, wand } from './photo-brush.js';
import { carried, cellsOf, drawPhoto, fresh, STRAIGHT, surface, turned } from './photo-draw.js';
import { createHelpers } from './photo-ai.js';
import { createRail, createSplit, createStart } from './photo-more.js';
import { createFind } from './photo-find.js';
import { createOut } from './photo-out.js';
import { BLENDS, createPanels } from './photo-panels.js';
import { createParts, createStack } from './photo-pro-panels.js';
import { usualOf } from './photo-pro.js';
import { createSelection } from './photo-select.js';
import * as store from './store.js';
import { loadFont } from './styles.js';

const $ = (id) => document.getElementById(id);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const small = Math.min(screen.width, screen.height) < 600;
const MOST = (navigator.deviceMemory || 8) <= 4 || small ? 3200 : 4096; // the longest side that is kept, so that the memory of a phone is enough
const SMALL = 1500; // the copy that is used while editing
let count = 0;
const newId = () => `p${Date.now().toString(36)}${(count++).toString(36)}`;

/* ---------- pictures ---------- */

const pics = new Map(); // id -> { canvas, small, w, h, version, clear, blob }
function shrink(canvas) {
  const k = SMALL / Math.max(canvas.width, canvas.height);
  if (k >= 1) return canvas;
  const ctx = surface(Math.round(canvas.width * k), Math.round(canvas.height * k));
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(canvas, 0, 0, ctx.canvas.width, ctx.canvas.height);
  return ctx.canvas;
}
function addPic(canvas, clear = false) {
  const id = newId();
  pics.set(id, { canvas, small: shrink(canvas), w: canvas.width, h: canvas.height, version: 0, clear });
  return id;
}
// Two lookups: the small pictures for the stage and the full ones for saving. Both join a picture with its mask.
function finder(full) {
  const joined = new Map();
  return (id, mask) => {
    const pic = pics.get(id);
    if (!pic) return null;
    const el = full ? pic.canvas : pic.small;
    el.naturalWidth = el.width;
    el.naturalHeight = el.height;
    const cover = mask && pics.get(mask);
    if (!cover) return { el, w: pic.w, h: pic.h, stamp: `${id}.${pic.version}`, image: el };
    const stamp = `${id}.${pic.version}.${mask}.${cover.version}`;
    let entry = joined.get(`${id}${mask}`);
    if (entry?.stamp !== stamp) {
      const ctx = entry?.ctx || surface();
      Object.assign(ctx.canvas, { width: el.width, height: el.height });
      ctx.drawImage(el, 0, 0);
      ctx.globalCompositeOperation = 'destination-in';
      ctx.drawImage(cover.canvas, 0, 0, el.width, el.height);
      if (joined.size > 4) joined.delete(joined.keys().next().value);
      joined.set(`${id}${mask}`, entry = { ctx, stamp });
    }
    return { el: entry.ctx.canvas, w: pic.w, h: pic.h, stamp };
  };
}
const find = finder(false);

async function readPicture(file) {
  let picture;
  try { picture = await createImageBitmap(file, { imageOrientation: 'from-image' }); } catch {
    picture = new Image();
    picture.src = URL.createObjectURL(file);
    await picture.decode().finally(() => URL.revokeObjectURL(picture.src));
  }
  const [w, h] = [picture.width, picture.height];
  const k = Math.min(1, MOST / Math.max(w, h));
  const ctx = surface(Math.max(1, Math.round(w * k)), Math.max(1, Math.round(h * k)));
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(picture, 0, 0, ctx.canvas.width, ctx.canvas.height);
  picture.close?.();
  let clear = false;
  if (file.type !== 'image/jpeg') {
    const look = surface(64, 64);
    look.drawImage(ctx.canvas, 0, 0, 64, 64);
    clear = look.getImageData(0, 0, 64, 64).data.some((v, i) => i % 4 === 3 && v < 250);
  }
  if (k < 1) say(`Pinaliit sa ${ctx.canvas.width} × ${ctx.canvas.height} para kayanin ng device.`);
  return addPic(ctx.canvas, clear);
}

/* ---------- the photo and its history ---------- */

let doc = null;
let past = [];
let at = -1;
let chosen = ''; // the layer, or 'cell:1' in a collage
let tab = 'adjust';
let crop = null; // { g, rect, ratio } while cropping
let brush = null; // what one finger does instead of moving things: { kind, size, power, … }
let picking = null; // takes the colour that is tapped next
let view = { z: 1, x: 0, y: 0 };
let spots = [];
let comparing = false;
let busy = false; // the five are working: nothing else may change the photo
let hole = null; // what one of them is painting over, before it is filled

const usedBy = (d) => [d.pic, d.mask, d.back, ...(d.grid?.cells || []).map((c) => c?.pic), ...d.layers.flatMap((l) => [l.pic, l.mask, l.veil])].filter(Boolean);
function tidy() {
  const weight = () => { const ids = new Set(past.flatMap(usedBy)); return [...ids].reduce((sum, id) => sum + (pics.has(id) ? pics.get(id).w * pics.get(id).h * 4 : 0), 0); };
  while (past.length > 60 || (past.length > 2 && at > 1 && weight() > (small ? 260e6 : 700e6))) { past.shift(); at--; }
  const used = new Set([...past.flatMap(usedBy), ...usedBy(doc)]);
  for (const id of pics.keys()) if (!used.has(id)) pics.delete(id);
}
const app = {
  get doc() { return doc; }, get chosen() { return chosen; }, get crop() { return crop; }, get brush() { return brush; }, pics, find, say,
  layer: () => doc?.layers.find((l) => l.id === chosen),
  // sketch() shows a change; put() also makes it a step that can be undone.
  sketch(patch) { doc = { ...doc, ...patch }; render(); },
  put(patch = {}) {
    doc = { ...doc, ...patch };
    past = [...past.slice(0, at + 1), doc];
    at = past.length - 1;
    tidy();
    refresh();
    keep();
  },
  setLayer(patch, done = true) { app[done ? 'put' : 'sketch']({ layers: doc.layers.map((l) => (l.id === chosen ? { ...l, ...patch } : l)) }); },
  addLayer(layer) {
    const l = { id: newId(), x: 50, y: 50, angle: 0, opacity: 100, ...layer };
    if (l.type !== 'draw') { chosen = l.id; brush = null; }
    app.put({ layers: [...doc.layers, l] });
    if (l.font) loadFont(l.font).then(render);
    return l.id;
  },
  choose(id) { chosen = id; refresh(); },
  // For the five of the AI tab, who work on the photo as it is and make one step of all of it.
  get at() { return past[at]; }, get paper() { return paper; },
  setBusy(on) { busy = on; if (on) { chosen = ''; brush = null; picking = null; $('spot').hidden = $('ring').hidden = true; } for (const id of ['tabs', 'acts']) $(id).inert = on; document.body.classList.toggle('helping', on); refresh(); },
  showHole(canvas) { hole = canvas; render(); },
  ownPic() { const old = pics.get(doc.pic); const c = surface(old.w, old.h); c.drawImage(old.canvas, 0, 0); const id = addPic(c.canvas, old.clear); doc = { ...doc, pic: id }; return pics.get(id); },
  stroke, maskStroke, wand, freshen: (pic, a, b, wide) => update(pic, a, b, wide),
  endCrop() { crop = null; layout(); render(); },
  // The pixels of the photo, with a change when given, small: for the AI and for measuring.
  pixels(most, patch = {}, only = false) { const d = { ...doc, ...patch, ...(only && { layers: [], lab: [], fx: 'none', multi: 'none', edging: '', grain: 0 }) }; const [w, h] = sizeOf(d); const k = Math.min(1, most / Math.max(w, h)); const c = surface(Math.max(1, Math.round(w * k)), Math.max(1, Math.round(h * k))); drawPhoto(c, d, find); return c; },
  setBrush(b) { brush = b; $('spot').hidden = !b?.source; if (b) chosen = ''; layout(); refresh(); },
  // For the tools: the photo at its full size with a change, with or without its layers; the photo as it was opened; a new picture.
  full(patch = {}, layers = true) {
    const d = { ...doc, ...patch, ...(!layers && { layers: [], edging: '' }) };
    const [w, h] = sizeOf(d);
    const k = Math.min(1, MOST / Math.max(w, h));
    const c = surface(Math.round(w * k), Math.round(h * k));
    drawPhoto(c, d, finder(true));
    return c;
  },
  first: () => past[0], addPic,
  // The steps that were made: how many, which one is shown, a small picture of each, and going to one.
  steps: () => ({ many: past.length, at }), goStep: (i) => step(i),
  stepThumb(i) { const [w, h] = sizeOf(past[i]); const k = 150 / Math.max(w, h); const c = surface(Math.max(1, Math.round(w * k)), Math.max(1, Math.round(h * k))); drawPhoto(c, past[i], find); return c.canvas; },
  pickPlace(done) { picking = Object.assign((_, p) => done(p), { place: true }); say('Pindutin sa larawan kung saan ang gitna.'); },
  pickColour(done) { picking = done; say('Pindutin sa larawan ang kulay na gusto mo.'); },
  setCrop(patch) { crop = { ...crop, ...patch }; render(); },
  keepCrop, startCrop, removePerson, startMask, autoOf: () => autoOf(find(doc.pic).el), addPictures, go, newId, size: sizeOf, render, thumb,
};

function sizeOf(d = doc) {
  if (d.size) return [d.size.w, d.size.h];
  const pic = pics.get(d.pic);
  return [pic.w, pic.h];
}
function step(to) {
  if (to < 0 || to >= past.length) return;
  at = to;
  doc = past[at];
  if (crop) crop = { g: { ...STRAIGHT }, rect: { x: 0, y: 0, w: 1, h: 1 }, ratio: 'free' };
  if (!app.layer() && !chosen.startsWith('cell')) chosen = '';
  refresh();
  keep();
}

/* ---------- drawing ---------- */

const canvas = $('photo');
const ctx = canvas.getContext('2d');
let asked = 0;
function render() { asked ||= requestAnimationFrame(paint); }
// While the picture itself is worked on, it lies alone on the stage, so that a finger is where the pixel is.
const alone = () => brush && !['draw', 'select', 'veil'].includes(brush.kind);
const shown = () => (alone() ? { ...doc, size: null, grid: null, layers: [], lab: [], fx: 'none', multi: 'none', edging: '', clip: { ...doc.clip, zoom: 1, x: 0, y: 0, angle: 0, fit: 'cover', mask: 'none' } } : doc);
let paper = [1, 1]; // the size of what is on the stage, in its own pixels
function paint() {
  asked = 0;
  if (!doc) return;
  if (crop || brush || comparing || busy || chosen) split.off();
  if (crop) {
    const pic = find(doc.pic, doc.mask);
    const picture = turned(pic.el, pic.el.width, pic.el.height, crop.g, 1100);
    const [w, h] = [picture.width, picture.height];
    setPaper(...(crop.g.turn % 2 ? [pic.h, pic.w] : [pic.w, pic.h]));
    Object.assign(canvas, { width: w, height: h });
    ctx.drawImage(picture, 0, 0);
    const box = $('cropBox').style;
    for (const [k, v] of [['left', crop.rect.x], ['top', crop.rect.y], ['width', crop.rect.w], ['height', crop.rect.h]]) box[k] = `${v * 100}%`;
    showFrame();
    return;
  }
  const d = comparing ? { ...fresh(past[0].pic), size: null } : shown();
  const [w, h] = sizeOf(d);
  setPaper(w, h);
  const wanted = Math.min(1, SMALL / Math.max(w, h), (Math.max(sheetSize[0], 320) * Math.min(2, devicePixelRatio || 1) * Math.min(3, view.z)) / w);
  const [cw, ch] = [Math.max(1, Math.round(w * wanted)), Math.max(1, Math.round(h * wanted))];
  if (canvas.width !== cw || canvas.height !== ch) Object.assign(canvas, { width: cw, height: ch });
  spots = [];
  drawPhoto(ctx, d, find, spots);
  const painted = held?.job?.hole || hole;
  if (painted) { ctx.save(); ctx.globalAlpha = 0.5; ctx.drawImage(painted, 0, 0, cw, ch); ctx.restore(); }
  showFrame();
}
// A small picture of the photo with a change, for the buttons.
function thumb(patch, clip) {
  const [w, h] = sizeOf();
  const k = 120 / Math.min(w, h);
  const c = surface(Math.round(Math.min(220, w * k)), Math.round(Math.min(220, h * k)));
  const d = { ...doc, layers: [], grid: null, lab: [], fx: 'none', multi: 'none', edging: '', ...patch, clip: { ...doc.clip, ...clip } };
  drawPhoto(c, d, find);
  return c.canvas;
}

let sheetSize = [1, 1];
let foot = 0;
function setPaper(w, h) { if (paper[0] !== w || paper[1] !== h) { paper = [w, h]; layout(); } }
function layout() {
  const { clientWidth: sw, clientHeight: sh } = $('board');
  if (!sw) return;
  const room = crop ? 26 : 10;
  foot = crop ? 0 : 50; // the buttons below the picture
  const k = Math.min((sw - room * 2) / paper[0], (sh - foot - room * 2) / paper[1]);
  sheetSize = [paper[0] * k, paper[1] * k];
  if (crop) view = { z: 1, x: 0, y: 0 };
  Object.assign($('sheet').style, {
    width: `${sheetSize[0]}px`, height: `${sheetSize[1]}px`,
    transform: `translate(${sw / 2 - (sheetSize[0] * view.z) / 2 + view.x}px,${(sh - foot) / 2 - (sheetSize[1] * view.z) / 2 + view.y}px) scale(${view.z})`,
  });
  $('sheet').style.setProperty('--z', view.z);
  $('sheet').style.background = crop ? '#000' : '';
}
new ResizeObserver(() => { layout(); render(); }).observe($('board'));
function look(z, x = view.x, y = view.y) {
  z = clamp(z, 1, 10);
  view = z === 1 ? { z, x: 0, y: 0 } : { z, x: clamp(x, (-sheetSize[0] * z) / 2, (sheetSize[0] * z) / 2), y: clamp(y, (-sheetSize[1] * z) / 2, (sheetSize[1] * z) / 2) };
  layout();
  render();
}
$('smaller').addEventListener('click', () => look(view.z / 1.5, view.x / 1.5, view.y / 1.5));
$('larger').addEventListener('click', () => look(view.z * 1.5, view.x * 1.5, view.y * 1.5));
$('fit').addEventListener('click', () => look(1));

function cellBox(i) { const [x, y, w, h] = cellsOf(doc.grid)[i]; return [(x + w / 2) / 100, (y + h / 2) / 100, w / 100, h / 100]; }
function showFrame() {
  const frame = $('frame');
  $('cropBox').hidden = !crop;
  $('board').classList.toggle('cropping', Boolean(crop));
  $('board').classList.toggle('brushing', Boolean(brush));
  const cell = chosen.startsWith('cell:') && doc.grid ? cellBox(Number(chosen.slice(5))) : null;
  const spot = spots.find((s) => s.id === chosen);
  frame.hidden = Boolean(crop || comparing || brush || !(cell || spot));
  $('grip').hidden = $('drop').hidden = Boolean(cell);
  if (frame.hidden) return;
  const [cx, cy, w, h, a] = cell ? [...cell, 0] : [spot.x / canvas.width, spot.y / canvas.height, spot.wide / canvas.width, spot.high / canvas.height, spot.angle];
  Object.assign(frame.style, { left: `${(cx - w / 2) * 100}%`, top: `${(cy - h / 2) * 100}%`, width: `${w * 100}%`, height: `${h * 100}%`, transform: `rotate(${a}deg)` });
}

/* ---------- fingers ---------- */

const fingers = new Map();
let held = null;
const place = (e) => { const r = $('sheet').getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; }; // 0 to 1 on the picture
function under([x, y]) {
  for (const s of spots.toReversed()) {
    const l = doc.layers.find((o) => o.id === s.id);
    if (!l || l.lock) continue;
    const a = (-s.angle * Math.PI) / 180;
    const [dx, dy] = [x * canvas.width - s.x, y * canvas.height - s.y];
    const pad = canvas.width * 0.015;
    if (Math.abs(dx * Math.cos(a) - dy * Math.sin(a)) < s.wide / 2 + pad && Math.abs(dx * Math.sin(a) + dy * Math.cos(a)) < s.high / 2 + pad) return s.id;
  }
  if (doc.grid) {
    const i = cellsOf(doc.grid).findIndex(([cx, cy, w, h]) => x * 100 >= cx && x * 100 < cx + w && y * 100 >= cy && y * 100 < cy + h);
    if (i >= 0) return `cell:${i}`;
  }
  return '';
}
const cellOf = (i) => (i ? doc.grid.cells?.[i - 1] || {} : doc.grid);
function setCell(i, patch) { // sketches a change of one place in the collage
  app.sketch({ grid: i ? { ...doc.grid, cells: cellsOf(doc.grid).slice(1).map((_, n) => (n === i - 1 ? { ...(doc.grid.cells?.[n] || {}), ...patch } : doc.grid.cells?.[n] || null)) } : { ...doc.grid, ...patch } });
}
app.cellOf = cellOf;
app.setCell = setCell;
const two = () => { const [a, b] = [...fingers.values()]; return { d: Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, a: Math.atan2(b[1] - a[1], b[0] - a[0]), x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2 }; };
const pixel = ([x, y], pic) => [x * pic.w, y * pic.h];
// The size of a brush in the pixels of the picture: a percentage of its shorter side, smaller when the view is larger.
const brushSize = (pic) => (Math.min(pic.w, pic.h) * brush.size) / 100 / Math.sqrt(view.z);

function beginBrush(p, e) {
  if (brush.kind === 'select') { const h = app.selection.begin(p.map((v) => clamp(v, 0, 1)), { ...brush, mode: e?.shiftKey && !['rect', 'oval'].includes(brush.way) ? 'add' : e?.altKey ? 'sub' : brush.mode }, e?.shiftKey); return h && { kind: 'pick', h }; }
  if (brush.kind === 'veil') {
    const l = doc.layers.find((o) => o.id === brush.layer); if (!l) return null; const before = doc; const old = pics.get(app.parts.veilOf(l)); const c = surface(old.w, old.h); c.drawImage(old.canvas, 0, 0); const id = addPic(c.canvas, true); pics.get(id).small = c.canvas; doc = { ...doc, layers: doc.layers.map((o) => (o.id === l.id ? { ...o, veil: id } : o)) };
    const job = maskStroke(c, { back: brush.way === 'show', size: brushSize(pics.get(id)) }); const from = pixel(p, pics.get(id)); job.move(from, from); update(pics.get(id)); return { kind: 'pixels', job, id, last: from, before };
  }
  if (brush.kind === 'draw') {
    const s = { pen: brush.pen, color: brush.color, size: brush.size / 4 / Math.sqrt(view.z), pts: [p[0] * 100, p[1] * 100] };
    const old = doc.layers.at(-1)?.type === 'draw' ? doc.layers.at(-1) : null;
    if (brush.pen === 'rub' && !old) { say('Gumuhit muna bago magbura.'); return null; }
    const id = old?.id || newId();
    const layers = old ? doc.layers : [...doc.layers, { id, type: 'draw', x: 50, y: 50, size: 100, opacity: 100, strokes: [] }];
    return { kind: 'ink', id, layers, s, before: doc };
  }
  const old = pics.get(doc.pic);
  if (['rub', 'back', 'wand'].includes(brush.kind)) {
    startMask();
    const mask = pics.get(doc.mask);
    const c = surface(mask.w, mask.h);
    c.drawImage(mask.canvas, 0, 0);
    const before = doc;
    const id = addPic(c.canvas);
    pics.get(id).small = c.canvas;
    app.sketch({ mask: id });
    if (brush.kind === 'wand') { wand(c, old.canvas, pixel(p, pics.get(id)), brush.power); pics.get(id).version++; app.put(); return null; }
    const job = maskStroke(c, { back: brush.kind === 'back', size: brushSize(pics.get(id)) });
    const from = pixel(p, pics.get(id));
    job.move(from, from);
    return { kind: 'pixels', job, id, last: from, before };
  }
  if (brush.kind === 'clone' && !brush.source) {
    brush = { ...brush, source: p, offset: null };
    Object.assign($('spot').style, { left: `${p[0] * 100}%`, top: `${p[1] * 100}%` });
    $('spot').hidden = false;
    say('Ngayon, pahiran kung saan ilalagay.');
    return null;
  }
  const c = surface(old.w, old.h);
  c.drawImage(old.canvas, 0, 0);
  const id = addPic(c.canvas, old.clear);
  const pic = pics.get(id);
  const from = pixel(p, pic);
  if (brush.kind === 'clone') brush.offset ||= [brush.source[0] - p[0], brush.source[1] - p[1]];
  const job = stroke(c, { kind: brush.kind, size: brushSize(pic), power: brush.power / 100, offset: brush.offset && [brush.offset[0] * pic.w, brush.offset[1] * pic.h] });
  if (brush.kind === 'clone') say('');
  const before = doc;
  doc = { ...doc, pic: id };
  job.move(from, from);
  return { kind: 'pixels', job, id, last: from, before, own: true };
}
function moveBrush(p) {
  if (held.kind === 'ink') {
    const { s } = held;
    if (['line', 'arrow', 'box', 'oval'].includes(s.pen)) s.pts = [s.pts[0], s.pts[1], p[0] * 100, p[1] * 100]; else s.pts = [...s.pts, p[0] * 100, p[1] * 100];
    app.sketch({ layers: held.layers.map((l) => (l.id === held.id ? { ...l, strokes: [...l.strokes, { ...s }] } : l)) });
    return;
  }
  const pic = pics.get(held.id);
  const to = pixel(p, pic);
  held.job.move(held.last, to);
  update(pic, held.last, to);
  held.last = to;
  if (brush.source) Object.assign($('spot').style, { left: `${(p[0] + brush.offset[0]) * 100}%`, top: `${(p[1] + brush.offset[1]) * 100}%` });
}
// Brings the small copy up to date where the brush went.
function update(pic, a, b, wide = a ? brushSize(pic) : 0) {
  if (pic.small !== pic.canvas) {
    const k = pic.small.width / pic.w;
    const r = wide / 2 + 6;
    const [x, y, w, h] = a ? [Math.min(a[0], b[0]) - r, Math.min(a[1], b[1]) - r, Math.abs(a[0] - b[0]) + r * 2, Math.abs(a[1] - b[1]) + r * 2] : [0, 0, pic.w, pic.h];
    const [x0, y0, x1, y1] = [Math.max(0, Math.floor(x * k)), Math.max(0, Math.floor(y * k)), Math.min(pic.small.width, Math.ceil((x + w) * k)), Math.min(pic.small.height, Math.ceil((y + h) * k))];
    if (x1 > x0 && y1 > y0) {
      const c = pic.small.getContext('2d');
      c.imageSmoothingQuality = 'high';
      c.clearRect(x0, y0, x1 - x0, y1 - y0);
      c.drawImage(pic.canvas, x0 / k, y0 / k, (x1 - x0) / k, (y1 - y0) / k, x0, y0, x1 - x0, y1 - y0);
    }
  }
  pic.version++;
  render();
}
async function endBrush(h) {
  if (h.kind === 'ink') {
    app.sketch({ layers: h.layers.map((l) => (l.id === h.id ? { ...l, strokes: [...l.strokes, { ...h.s }] } : l)) });
    app.put();
    return;
  }
  if (h.job.hole) { say('Binubura…'); await new Promise((r) => { setTimeout(r, 40); }); }
  const changed = h.job.end();
  if (!changed) { doc = h.before; render(); say('Masyadong malaki ang pinahiran. Unti-untiin ang pagbura.', true); return; }
  if (h.own && app.selection.on && !doc.size && !doc.grid && doc.clip.zoom === 1) { const [now, old] = [pics.get(h.id), pics.get(h.before.pic)]; const keep2 = surface(now.w, now.h); keep2.drawImage(old.canvas, 0, 0); keep2.globalCompositeOperation = 'destination-out'; keep2.drawImage(app.selection.canvas, 0, 0, now.w, now.h); const c = now.canvas.getContext('2d'); const inner = surface(now.w, now.h); inner.drawImage(now.canvas, 0, 0); inner.globalCompositeOperation = 'destination-in'; inner.drawImage(app.selection.canvas, 0, 0, now.w, now.h); c.clearRect(0, 0, now.w, now.h); c.drawImage(keep2.canvas, 0, 0); c.globalCompositeOperation = 'lighter'; c.drawImage(inner.canvas, 0, 0); c.globalCompositeOperation = 'source-over'; } // only inside what is chosen
  update(pics.get(h.id));
  if (h.job.hole) say('');
  app.put();
}
const cancelBrush = (h) => { doc = h.before; pics.delete(h.kind === 'pixels' ? h.id : ''); render(); };

$('board').addEventListener('pointerdown', (e) => {
  if (!doc || e.target.closest('#zoom,#looks2,#splitBar,#drop') || (e.pointerType === 'mouse' && e.button === 2)) return;
  if (busy || held?.busy) return;
  e.preventDefault();
  $('board').setPointerCapture(e.pointerId);
  fingers.set(e.pointerId, [e.clientX, e.clientY]);
  const p = place(e);
  if (fingers.size === 2) { // the first finger was not meant for the brush
    if (held?.kind === 'pick') held.h.cancel(); if (held && ['ink', 'pixels'].includes(held.kind)) cancelBrush(held);
    const l = app.layer();
    const cell = chosen.startsWith('cell:') ? Number(chosen.slice(5)) : -1;
    held = crop ? null : { kind: 'two', from: two(), view: { ...view }, layer: !brush && l && !l.lock ? l : null, cell: brush ? -1 : cell, was: cell >= 0 ? { ...cellOf(cell) } : null };
    return;
  }
  if (fingers.size > 2) return;
  if (picking) {
    const [r, g, b] = ctx.getImageData(clamp(Math.floor(p[0] * canvas.width), 0, canvas.width - 1), clamp(Math.floor(p[1] * canvas.height), 0, canvas.height - 1), 1, 1).data;
    const done = picking;
    picking = null;
    say('');
    done(`#${[r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('')}`, p.map((v) => Math.round(clamp(v, 0, 1) * 100)));
    return;
  }
  if (crop) {
    const handle = e.target.dataset?.at || (e.target.closest('#cropBox') ? 'move' : '');
    held = handle ? { kind: 'crop', handle, p, rect: { ...crop.rect } } : null;
    return;
  }
  if (brush) {
    if (e.button === 1) { held = { kind: 'view', at: [e.clientX, e.clientY], view: { ...view } }; return; }
    held = beginBrush(p, e);
    render();
    return;
  }
  if (e.target.id === 'grip') {
    const l = app.layer();
    const s = spots.find((o) => o.id === chosen);
    const r = $('sheet').getBoundingClientRect();
    const mid = [r.left + (s.x / canvas.width) * r.width, r.top + (s.y / canvas.height) * r.height];
    held = { kind: 'grip', layer: l, mid, d: Math.hypot(e.clientX - mid[0], e.clientY - mid[1]) || 1, a: Math.atan2(e.clientY - mid[1], e.clientX - mid[0]) };
    return;
  }
  const id = under(p);
  if (id !== chosen) app.choose(id);
  const l = app.layer();
  if (l) held = { kind: 'layer', layer: l, p, at: [e.clientX, e.clientY] };
  else if (id.startsWith('cell:')) held = { kind: 'cell', cell: Number(id.slice(5)), was: { ...cellOf(Number(id.slice(5))) }, p, at: [e.clientX, e.clientY] };
  else held = { kind: 'view', at: [e.clientX, e.clientY], view: { ...view } };
});
$('board').addEventListener('pointermove', (e) => {
  showRing(e);
  if (!fingers.has(e.pointerId)) return;
  fingers.set(e.pointerId, [e.clientX, e.clientY]);
  if (!held || held.busy) return;
  const p = place(e);
  if (held.kind === 'two') {
    if (fingers.size < 2) return;
    const now = two();
    const times = now.d / held.from.d;
    const r = $('sheet').getBoundingClientRect();
    held.moved = true;
    if (held.layer) app.setLayer({ size: clamp(held.layer.size * times, 1, 400), angle: around((held.layer.angle || 0) + ((now.a - held.from.a) * 180) / Math.PI), x: held.layer.x + ((now.x - held.from.x) / r.width) * 100, y: held.layer.y + ((now.y - held.from.y) / r.height) * 100 }, false);
    else if (held.cell >= 0) setCell(held.cell, { zoom: clamp((held.was.zoom || 1) * times, 1, 5) });
    else {
      const s = $('board').getBoundingClientRect(); // the place between the fingers stays between the fingers
      const [cx, cy] = [held.from.x - s.left - s.width / 2, held.from.y - s.top - (s.height - foot) / 2];
      const z = clamp(held.view.z * times, 1, 10);
      const k = z / held.view.z;
      look(z, cx - (cx - held.view.x) * k + now.x - held.from.x, cy - (cy - held.view.y) * k + now.y - held.from.y);
    }
    return;
  }
  if (held.kind === 'ink' || held.kind === 'pixels') { for (const one of e.getCoalescedEvents?.() || [e]) moveBrush(place(one)); if (!e.getCoalescedEvents?.().length) moveBrush(p); return; }
  if (held.kind === 'pick') { for (const one of e.getCoalescedEvents?.() || [e]) held.h.move(place(one).map((v) => clamp(v, 0, 1))); return; }
  if (held.kind === 'crop') { moveCrop(p); return; }
  if (held.kind === 'grip') {
    const [x, y] = [e.clientX - held.mid[0], e.clientY - held.mid[1]];
    held.moved = true;
    app.setLayer({ size: clamp((held.layer.size * Math.hypot(x, y)) / held.d, 1, 400), angle: around((held.layer.angle || 0) + ((Math.atan2(y, x) - held.a) * 180) / Math.PI) }, false);
    return;
  }
  if (!held.moved && Math.hypot(e.clientX - held.at[0], e.clientY - held.at[1]) < 4) return;
  held.moved = true;
  if (held.kind === 'view') { if (view.z > 1) look(view.z, held.view.x + e.clientX - held.at[0], held.view.y + e.clientY - held.at[1]); return; }
  const [dx, dy] = [(p[0] - held.p[0]) * 100, (p[1] - held.p[1]) * 100];
  if (held.kind === 'layer') {
    const near = (v) => (Math.abs(v - 50) < 1.2 ? 50 : v); // the middle holds it a little
    app.setLayer({ x: near(clamp(held.layer.x + dx, -30, 130)), y: near(clamp(held.layer.y + dy, -30, 130)) }, false);
  } else if (held.kind === 'cell') {
    const [, , w, h] = cellBox(held.cell);
    const zoom = held.was.zoom || 1;
    const k = 200 / Math.max(0.25, zoom - 0.6);
    setCell(held.cell, { x: clamp((held.was.x || 0) + ((dx / 100) * k) / w, -100, 100), y: clamp((held.was.y || 0) + ((dy / 100) * k) / h, -100, 100) });
  }
});
const around = (a) => { const v = ((((a + 180) % 360) + 360) % 360) - 180; return Math.abs(v) < 2 ? 0 : Math.abs(Math.abs(v) - 90) < 2 ? Math.sign(v) * 90 : Math.round(v * 10) / 10; };
async function lift(e) {
  if (!fingers.delete(e.pointerId)) return;
  const h = held;
  if (!h || h.busy) return;
  if (h.kind === 'two' && fingers.size) { if (h.moved && (h.layer || h.cell >= 0)) app.put(); held = null; return; }
  held = null;
  if (h.kind === 'pick') { if (e.type === 'pointercancel') h.h.cancel(); else h.h.end(); return; }
  if (e.type === 'pointercancel' && ['ink', 'pixels'].includes(h.kind)) { cancelBrush(h); return; }
  if (h.kind === 'ink' || h.kind === 'pixels') {
    held = { ...h, busy: true };
    try { await endBrush(h); } catch (error) { console.warn(error); doc = h.before; say('Kulang ang memory ng device. Isara ang ibang app at subukan ulit.', true); }
    held = null;
    render();
    return;
  }
  if (h.moved && h.kind !== 'view') app.put();
  if (h.kind === 'crop') panels.show(tab);
}
$('board').addEventListener('pointerup', lift);
$('board').addEventListener('pointercancel', lift);
$('board').addEventListener('pointerleave', () => { $('ring').hidden = true; });
$('board').addEventListener('dblclick', () => { if (app.layer()?.type === 'text') { go('text'); $('panel').querySelector('textarea')?.select(); } });
$('board').addEventListener('wheel', (e) => {
  if (!doc || crop) return;
  e.preventDefault();
  const s = $('board').getBoundingClientRect();
  const [cx, cy] = [e.clientX - s.left - s.width / 2, e.clientY - s.top - (s.height - foot) / 2];
  const z = clamp(view.z * Math.exp(-e.deltaY * 0.0016), 1, 10);
  look(z, cx - ((cx - view.x) * z) / view.z, cy - ((cy - view.y) * z) / view.z);
}, { passive: false });
function showRing(e) {
  const ring = $('ring');
  ring.hidden = !brush || brush.kind === 'wand' || (brush.kind === 'select' && brush.way !== 'brush') || e.target.closest?.('#zoom,#was');
  if (ring.hidden) return;
  const s = $('board').getBoundingClientRect();
  const short = Math.min(...sheetSize) * view.z;
  const d = Math.max(4, ((brush.kind === 'draw' ? brush.size / 4 : brush.size) / 100 / Math.sqrt(view.z)) * short);
  Object.assign(ring.style, { width: `${d}px`, height: `${d}px`, transform: `translate(${e.clientX - s.left - d / 2}px,${e.clientY - s.top - d / 2}px)` });
}
$('drop').addEventListener('click', () => removeLayer());
function removeLayer(id = chosen) { if (!doc.layers.some((l) => l.id === id)) return; if (chosen === id) chosen = ''; app.put({ layers: doc.layers.filter((l) => l.id !== id) }); }
app.removeLayer = removeLayer;

/* ---------- cropping ---------- */

function startCrop() { crop = { g: { ...STRAIGHT }, rect: { x: 0, y: 0, w: 1, h: 1 }, ratio: 'free' }; }
function moveCrop([x, y]) {
  const { handle, p, rect: r } = held;
  const [dx, dy] = [x - p[0], y - p[1]];
  if (handle === 'move') { app.setCrop({ rect: { ...r, x: clamp(r.x + dx, 0, 1 - r.w), y: clamp(r.y + dy, 0, 1 - r.h) } }); return; }
  let [x0, y0, x1, y1] = [r.x, r.y, r.x + r.w, r.y + r.h];
  const least = 0.04;
  if (handle.includes('w')) x0 = clamp(x0 + dx, 0, x1 - least);
  if (handle.includes('e')) x1 = clamp(x1 + dx, x0 + least, 1);
  if (handle.includes('n')) y0 = clamp(y0 + dy, 0, y1 - least);
  if (handle.includes('s')) y1 = clamp(y1 + dy, y0 + least, 1);
  if (crop.ratio !== 'free') {
    const k = (crop.ratio * paper[1]) / paper[0]; // width by height, in parts of the picture
    let [w, h] = [x1 - x0, y1 - y0];
    if (handle === 'n' || handle === 's') w = h * k; else h = w / k;
    const [mx, my] = [handle.includes('w') ? x1 : handle.includes('e') ? 1 - x0 : 2 * Math.min((x0 + x1) / 2, 1 - (x0 + x1) / 2), handle.includes('n') ? y1 : handle.includes('s') ? 1 - y0 : 2 * Math.min((y0 + y1) / 2, 1 - (y0 + y1) / 2)];
    const fit = Math.min(1, mx / w, my / h);
    [w, h] = [w * fit, h * fit];
    if (handle.includes('w')) x0 = x1 - w; else if (handle.includes('e')) x1 = x0 + w; else { const c = (x0 + x1) / 2; [x0, x1] = [c - w / 2, c + w / 2]; }
    if (handle.includes('n')) y0 = y1 - h; else if (handle.includes('s')) y1 = y0 + h; else { const c = (y0 + y1) / 2; [y0, y1] = [c - h / 2, c + h / 2]; }
  }
  app.setCrop({ rect: { x: x0, y: y0, w: x1 - x0, h: y1 - y0 } });
}
// The largest frame of this shape in the middle. ratio: width by height, or 'free'.
app.cropTo = (ratio) => {
  const pic = pics.get(doc.pic);
  const [w, h] = crop.g.turn % 2 ? [pic.h, pic.w] : [pic.w, pic.h];
  if (ratio === 'free') { app.setCrop({ ratio }); return; }
  const k = (ratio * h) / w;
  const [rw, rh] = k > 1 ? [1, 1 / k] : [k, 1];
  app.setCrop({ ratio, rect: { x: (1 - rw) / 2, y: (1 - rh) / 2, w: rw, h: rh } });
};
const cropped = () => crop && (JSON.stringify(crop.g) !== JSON.stringify(STRAIGHT) || crop.rect.w < 0.999 || crop.rect.h < 0.999);
function keepCrop(quiet = false) { // quiet: no step of its own
  if (!cropped()) return false;
  const { g, rect } = crop;
  const cut = (id) => {
    const pic = pics.get(id);
    const whole = turned(pic.canvas, pic.w, pic.h, g);
    const [w, h] = [Math.max(1, Math.round(whole.width * rect.w)), Math.max(1, Math.round(whole.height * rect.h))];
    const out = surface(w, h);
    out.drawImage(whole, Math.round(whole.width * rect.x), Math.round(whole.height * rect.y), w, h, 0, 0, w, h);
    return addPic(out.canvas, pic.clear);
  };
  const { w, h } = pics.get(doc.pic);
  app.selection.clear();
  startCrop();
  app[quiet ? 'sketch' : 'put']({ pic: cut(doc.pic), mask: doc.mask && cut(doc.mask), layers: doc.size ? doc.layers : carried(doc.layers, w, h, g, rect).map((l) => (l.veil ? { ...l, veil: cut(l.veil) } : l)) });
  return true;
}

/* ---------- the background ---------- */

function startMask() { // everything is there until something is taken away
  if (doc.mask) return;
  const pic = pics.get(doc.pic);
  const k = Math.min(1, 2048 / Math.max(pic.w, pic.h));
  const c = surface(Math.round(pic.w * k), Math.round(pic.h * k));
  c.fillRect(0, 0, c.canvas.width, c.canvas.height);
  doc = { ...doc, mask: addPic(c.canvas) };
}
// Finds the person with the model on the device. Gives the id of the mask, or ''.
async function removePerson(pic = doc.pic) {
  say('Hinahanap ang tao…');
  try { await loadPerson(); } catch (error) { console.warn(error); say('Hindi ma-load ang AI. I-check ang internet at subukan ulit.', true); return ''; }
  const p = pics.get(pic);
  const got = cutOut({ el: p.canvas, w: p.w, h: p.h, stamp: `${pic}.${p.version}`, clip: { id: 'photo-person', cut: 'person' } });
  if (got === p.canvas) return '';
  const c = surface(got.width, got.height);
  c.drawImage(got, 0, 0);
  const see = surface(64, 64);
  see.drawImage(got, 0, 0, 64, 64);
  const seen = see.getImageData(0, 0, 64, 64).data.reduce((n, v, i) => n + (i % 4 === 3 && v > 128 ? 1 : 0), 0);
  if (seen < 60) { say('Walang nakitang tao. Gamitin ang Isang kulay o Pambura sa ibaba.', true); return ''; }
  say('');
  return addPic(c.canvas);
}

/* ---------- opening and keeping ---------- */

async function begin(d) {
  doc = d;
  past = [d];
  at = 0;
  chosen = '';
  view = { z: 1, x: 0, y: 0 };
  crop = brush = null;
  app.selection.clear();
  $('start').hidden = true;
  $('studio').hidden = $('acts').hidden = false;
  document.body.classList.add('open');
  tidy();
  layout();
  helpers.forget();
  go('ai');
  keep();
  for (const l of d.layers) if (l.font) loadFont(l.font).then(render);
}
async function openFiles(files) {
  const list = [...files].filter((f) => f.type.startsWith('image/') || /\.(jpe?g|png|webp|gif|avif|bmp|heic)$/i.test(f.name));
  if (!list.length) { say('Larawan lang ang puwede rito. Para sa video, gamitin ang Editor.', true); return; }
  if (busy) return;
  if (doc) { addPictures(list); return; }
  say('Binubuksan…');
  try {
    const id = await readPicture(list[0]);
    if (!(window.asWritten?.($('say')) ?? $('say').textContent).startsWith('Pina')) say('');
    const what = aim;
    aim = '';
    begin(fresh(id));
    if (what === 'many') { outs.hold(list); go('adjust'); say('Ayusin ang larawang ito. Pagpindot ng I-save, ilalagay ang parehong ayos sa lahat.'); return; }
    if (what === 'grid' && list.length > 1) await collage(list.slice(1));
    else if (list.length > 1) await addPictures(list.slice(1));
    if (what) await doAim(what);
  } catch (error) { console.warn(error); say('Hindi mabuksan ang larawan. Subukan ang JPG o PNG.', true); }
}
// Several pictures at once from the first page: they lie in a collage right away.
async function collage(files) {
  const places = { 1: 'gSides', 2: 'gLeftBig', 3: 'gFour', 4: 'gSix', 5: 'gSix', 6: 'gNine', 7: 'gNine', 8: 'gNine' };
  const cells = [];
  for (const file of files.slice(0, 8)) { try { cells.push({ pic: await readPicture(file), zoom: 1, x: 0, y: 0 }); } catch (error) { console.warn(error); } }
  if (cells.length) app.put({ grid: { id: places[cells.length], gap: 2, round: 0, color: '#ffffff', cells }, size: { w: 1500, h: 1500 }, multi: 'none' });
}
let wanted = null; // what to do with the pictures that are picked next
async function addPictures(files, use) {
  if (!files) { wanted = use || null; $('file').click(); return; }
  for (const file of files) {
    try {
      const pic = await readPicture(file);
      if (use) { use(pic); if (!doc.grid) break; } else app.addLayer({ type: 'image', pic, size: 45, shape: 'none' });
    } catch (error) { console.warn(error); say(`Hindi mabuksan ang ${file.name}.`, true); }
  }
}
let aim = ''; // what was chosen on the first page, done as soon as the picture is open
$('open').addEventListener('click', () => { aim = ''; $('file').click(); });
$('shoot').addEventListener('click', () => { aim = ''; $('camera').click(); });
async function doAim(what) {
  if (what === 'nice') { app.put({ clip: { ...doc.clip, ...app.autoOf() } }); go('adjust'); say('Inayos na ang ilaw at kulay. Pindutin ang Hatiin para ihambing.'); }
  if (what === 'text') go('text');
  if (what === 'thumb') { app.put({ size: { w: 1280, h: 720 }, clip: { ...doc.clip, ...app.autoOf(), fit: 'cover' } }); go('text'); }
  if (what === 'grid') { go('grid'); if (doc.layers.length) return; say('Pumili ng hati, tapos magdagdag ng mga larawan.'); }
  if (what === 'cut' || what === 'id') {
    go(what === 'id' ? 'size' : 'cut');
    const from = doc.pic;
    const mask = pics.get(from).clear ? '' : await removePerson();
    if (doc?.pic !== from) return; // another picture was opened in the meantime
    const white = { fill: 'color', fillColor: '#ffffff' };
    if (what === 'id') app.put({ size: { w: 1200, h: 1200 }, ...(mask && { mask }), clip: { ...doc.clip, fit: 'cover', ...(mask && white) } });
    else if (mask) app.put({ mask, clip: { ...doc.clip, fill: 'clear' } });
  }
}
for (const input of [$('file'), $('camera')]) {
  input.addEventListener('change', () => {
    const files = [...input.files];
    input.value = '';
    const use = wanted;
    wanted = null;
    if (files.length) { if (doc && use) addPictures(files, use); else openFiles(files); }
  });
}
$('blank').addEventListener('click', () => {
  const c = surface(1080, 1080);
  c.fillStyle = '#ffffff';
  c.fillRect(0, 0, 1080, 1080);
  begin(fresh(addPic(c.canvas))).then(() => go('size'));
});
document.addEventListener('dragover', (e) => { e.preventDefault(); $('start').classList.add('drop'); });
document.addEventListener('dragleave', (e) => { if (!e.relatedTarget) $('start').classList.remove('drop'); });
document.addEventListener('drop', (e) => { e.preventDefault(); $('start').classList.remove('drop'); if (e.dataTransfer.files.length) openFiles(e.dataTransfer.files); });
document.addEventListener('paste', (e) => { const files = [...(e.clipboardData?.files || [])]; if (files.length) { e.preventDefault(); openFiles(files); } });

const toBlob = (c, type, quality) => new Promise((resolve, reject) => { c.toBlob((b) => (b ? resolve(b) : reject(new Error('toBlob'))), type, quality); });
let timer = 0;
let keeping = Promise.resolve();
function keep() { clearTimeout(timer); timer = setTimeout(() => { keeping = keeping.then(keepNow); }, 1500); }
async function keepNow() {
  if (!doc) return;
  try {
    const now = doc;
    const list = [];
    for (const id of new Set(usedBy(now))) {
      const pic = pics.get(id);
      if (!pic) continue;
      if (!pic.blob) {
        const isMask = id === now.mask || now.layers.some((l) => l.mask === id || l.veil === id);
        pic.blob = await toBlob(pic.canvas, isMask || pic.clear ? 'image/png' : 'image/jpeg', 0.95);
      }
      list.push([id, pic.blob, pic.clear]);
    }
    await store.write('photo', { doc: now, pics: list });
  } catch (error) { console.warn('keep', error); }
}
document.addEventListener('visibilitychange', () => { if (document.hidden && doc) { clearTimeout(timer); keeping = keeping.then(keepNow); } });
const last = store.read('photo').catch(() => null);
// From the list in the app: a picture that was chosen there, and what should happen to it.
if (/^#simula=\w*$/.test(location.hash)) { const want = location.hash.slice(8); history.replaceState(null, '', location.pathname); store.read('photoGiven').then(async (given) => { await store.erase('photoGiven').catch(() => {}); if (!given?.length) return; aim = want; const box = new DataTransfer(); for (const f of given) box.items.add(f); $('file').files = box.files; $('file').dispatchEvent(new Event('change')); }).catch((error) => console.warn(error)); }
last.then((saved) => { $('again').hidden = !saved?.doc; });
$('again').addEventListener('click', async () => {
  const saved = await last;
  say('Binubuksan…');
  try {
    for (const [id, blob, clear] of saved.pics) {
      const picture = await createImageBitmap(blob);
      const c = surface(picture.width, picture.height);
      c.drawImage(picture, 0, 0);
      picture.close();
      pics.set(id, { canvas: c.canvas, small: shrink(c.canvas), w: c.canvas.width, h: c.canvas.height, version: 0, clear, blob });
    }
    say('');
    begin(saved.doc);
  } catch (error) { console.warn(error); say('Hindi mabuksan ang huling larawan.', true); }
});

/* ---------- saving ---------- */

let made = null; // { blob, name }
let turn = 0;
function sizes() {
  const [w, h] = sizeOf();
  const long = Math.max(w, h);
  const list = [[1, 'Orihinal'], ...(long * 2 <= 8192 && w * h * 4 <= 40e6 ? [[2, 'Palakihin nang doble']] : []), ...[2048, 1080, 640].filter((n) => n < long).map((n) => [n / long, 'Paliitin'])];
  $('scale').replaceChildren(...list.map(([k, name]) => new Option(`${name}, ${Math.round(w * k)} × ${Math.round(h * k)}`, k)));
}
async function make() {
  const mine = ++turn;
  const type = $('kind').value;
  $('qualityPart').hidden = type === 'image/png';
  $('qualityIs').textContent = $('quality').value;
  $('result').textContent = 'Ginagawa ang file…';
  $('download').removeAttribute('href');
  made = null;
  await new Promise((r) => { setTimeout(r, 60); });
  if (mine !== turn) return;
  try {
    for (const l of doc.layers) if (l.font) await loadFont(l.font);
    const [w, h] = sizeOf();
    const k = Number($('scale').value);
    const out = surface(Math.round(w * k), Math.round(h * k));
    out.imageSmoothingQuality = 'high';
    drawPhoto(out, doc, finder(true));
    if (type === 'image/jpeg') { out.globalCompositeOperation = 'destination-over'; out.fillStyle = '#ffffff'; out.fillRect(0, 0, out.canvas.width, out.canvas.height); }
    const blob = await toBlob(out.canvas, type, Number($('quality').value) / 100);
    if (mine !== turn) return;
    const ending = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' }[blob.type] || 'png';
    made = { blob, name: `larawan-${new Date().toISOString().slice(0, 16).replace(/[T:]/g, '-')}.${ending}` };
    if ($('download').dataset.url) URL.revokeObjectURL($('download').dataset.url);
    const url = URL.createObjectURL(blob);
    Object.assign($('download'), { href: url, download: made.name });
    $('download').dataset.url = url;
    $('result').textContent = `${out.canvas.width} × ${out.canvas.height}, ${blob.size > 1e6 ? `${(blob.size / 1e6).toFixed(1)} MB` : `${Math.round(blob.size / 1000)} KB`}. Walang kasamang lokasyon ng kuha.`;
  } catch (error) { console.warn(error); if (mine === turn) $('result').textContent = 'Kulang ang memory. Pumili ng mas maliit na laki.'; }
}
$('download').addEventListener('click', () => { if (made) import('./edit-told.js').then((m) => m.tellEdit(made.blob, made.name, 'Photo')); });
$('save').addEventListener('click', () => {
  if (crop) go('adjust');
  if (doc.clip.fill === 'clear' && (doc.mask || pics.get(doc.pic).clear) && !doc.grid) $('kind').value = 'image/png';
  $('share').hidden = !navigator.canShare;
  $('copy').hidden = !window.ClipboardItem;
  sizes();
  outs.open();
  $('saveBox').showModal();
  make();
});
for (const id of ['kind', 'quality', 'scale']) $(id).addEventListener('change', make);
$('quality').addEventListener('input', () => { $('qualityIs').textContent = $('quality').value; });
$('closeSave').addEventListener('click', () => $('saveBox').close());
$('saveBox').addEventListener('close', () => outs.close());
async function paintOut(d, w, h, light) {
  for (const l of d.layers) if (l.font) await loadFont(l.font);
  const out = surface(w, h); out.imageSmoothingQuality = 'high'; drawPhoto(out, d, light ? find : finder(true)); return out.canvas;
}
const outs = createOut({ doc: () => doc, sizeOf: (d) => sizeOf(d), paint: paintOut, read: readPicture, drop: (id) => pics.delete(id), tellEdit: (blob, name) => import('./edit-told.js').then((m) => m.tellEdit(blob, name, 'Photo')) });
$('manyStart').addEventListener('click', () => { aim = 'many'; $('file').click(); });
$('download').addEventListener('click', (e) => { if (!made) e.preventDefault(); });
$('share').addEventListener('click', async () => {
  if (!made) return;
  const files = [new File([made.blob], made.name, { type: made.blob.type })];
  if (!navigator.canShare({ files })) { $('result').textContent = 'Hindi kaya ng browser na ito ang share. I-save muna.'; return; }
  await navigator.share({ files }).catch(() => {});
});
$('copy').addEventListener('click', async () => {
  try {
    const out = surface(...sizeOf());
    drawPhoto(out, doc, finder(true));
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': toBlob(out.canvas, 'image/png') })]);
    $('result').textContent = 'Nakopya na. Puwede mo nang i-paste.';
  } catch { $('result').textContent = 'Ayaw makopya ng browser. I-save na lang.'; }
});
$('toVideo').addEventListener('click', async () => {
  if (!made) return;
  try {
    clearTimeout(timer);
    await keeping;
    await keepNow();
    await store.write('photoOut', new File([made.blob], made.name, { type: made.blob.type }));
    location.href = './#larawan';
  } catch (error) { console.warn(error); $('result').textContent = 'Hindi maipasa. I-save muna at buksan sa Editor.'; }
});

/* ---------- the rest ---------- */

let quiet = 0;
function say(text, bad = false) {
  clearTimeout(quiet);
  Object.assign($('say'), { textContent: text, hidden: !text, className: bad ? 'bad' : '' });
  if (text && !text.endsWith('…')) quiet = setTimeout(() => { $('say').hidden = true; }, 5000);
}
const helpers = createHelpers(app, { sheet: $('sheet'), say });
app.helpers = helpers;
app.parts = createParts(app);
const panels = createPanels($('panel'), app);
const stack = createStack($('stack'), app, BLENDS);
const rail = createRail((id) => go(id));
const split = createSplit($('sheet'), $('half'), () => {
  const pic = pics.get(past[0].pic);
  const [w, h] = sizeOf();
  if (chosen) app.choose('');
  if (crop || brush || Math.abs(w / h - pic.w / pic.h) > 0.01 * (w / h)) return null;
  const k = Math.min(1, SMALL / Math.max(pic.w, pic.h));
  const c = surface(Math.round(pic.w * k), Math.round(pic.h * k));
  drawPhoto(c, { ...fresh(past[0].pic), size: null }, find);
  return c.canvas;
}, say);
function go(id) {
  if (crop && id !== 'crop') { keepCrop(); crop = null; layout(); }
  if (id !== tab) { brush = null; picking = null; $('spot').hidden = true; $('ring').hidden = true; }
  if (!$('say').textContent.endsWith('…')) say('');
  tab = id;
  if (id === 'crop' && !crop) { startCrop(); chosen = ''; layout(); }
  if (id === 'select' && !brush) { brush = { kind: 'select', way: 'rect', mode: 'new', power: 24, size: 8 }; chosen = ''; }
  rail(id);
  $(`tab-${id}`).scrollIntoView({ block: 'nearest', inline: 'nearest' });
  $('panel').setAttribute('aria-labelledby', `tab-${id}`);
  $('panel').scrollTop = 0;
  refresh();
}
let paperWas = '';
app.selection = createSelection($('sheet'), { paper: () => sizeOf(), picture: (w, h) => { const c = surface(w, h); drawPhoto(c, doc, find); return c; }, changed: () => { if (doc && tab === 'select') refresh(); } });
app.sheetOf = (d) => { const [w, h] = sizeOf(); const k = Math.min(1, 1400 / Math.max(w, h)); const c = surface(Math.round(w * k), Math.round(h * k)); drawPhoto(c, d, find); return c.canvas; };
app.editVeil = (id) => { const l = doc.layers.find((o) => o.id === id); if (!l) return; if (app.selection.on && !l.veil) { const veil = app.parts.veil(); app.selection.clear(); app.choose(id); app.setLayer({ veil }); say('Ang napili ang naging mask.'); return; } app.setBrush({ kind: 'veil', layer: id, way: 'hide', size: 12 }); };
app.turnVeil = (l) => { const old = pics.get(app.parts.veilOf(l)); const c = surface(old.w, old.h); c.fillRect(0, 0, old.w, old.h); c.globalCompositeOperation = 'destination-out'; c.drawImage(old.canvas, 0, 0); const veil = addPic(c.canvas, true); pics.get(veil).small = c.canvas; app.put({ layers: doc.layers.map((o) => (o.id === l.id ? { ...o, veil } : o)) }); };
function refresh() {
  $('undo').disabled = at < 1;
  $('redo').disabled = at >= past.length - 1;
  const sheetNow = doc && !crop ? sizeOf().join() : paperWas; if (sheetNow !== paperWas) { paperWas = sheetNow; if (app.selection.on) { paperWas = ''; app.selection.clear(); paperWas = sheetNow; } }
  panels.show(tab); stack.show(); $('board').classList.toggle('no-ants', Boolean(crop || (alone() && doc?.size)));
  render();
}
$('undo').addEventListener('click', () => step(at - 1));
$('redo').addEventListener('click', () => step(at + 1));
const compare = (on) => () => { if (doc && comparing !== on) { comparing = on; render(); } };
$('was').addEventListener('pointerdown', compare(true));
for (const name of ['pointerup', 'pointercancel', 'pointerleave']) $('was').addEventListener(name, compare(false));
$('was').addEventListener('contextmenu', (e) => e.preventDefault());
$('was').addEventListener('keydown', (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); compare(true)(); } });
$('was').addEventListener('keyup', compare(false));
const NEW = (kind) => ({ type: 'adjust', kind, values: usualOf(kind) });
document.addEventListener('keydown', (e) => {
  if (!doc || busy || $('saveBox').open) return;
  const writing = e.target.matches('textarea,select,input:not([type=range],[type=checkbox],[type=color])');
  if ((e.ctrlKey || e.metaKey) && !writing && ['z', 'y'].includes(e.key.toLowerCase())) { e.preventDefault(); step(at + (e.key.toLowerCase() === 'y' || e.shiftKey ? 1 : -1)); return; }
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { e.preventDefault(); $('save').click(); return; }
  const l = app.layer(); const key = e.key.toLowerCase(); const sel = app.selection;
  if (!writing && !document.querySelector('dialog[open]')) {
    if (e.ctrlKey || e.metaKey) { const jobs = { d: () => sel.clear(), a: () => { go('select'); sel.all(); }, j: () => (sel.on ? app.parts.copy(false) : l && app.addLayer({ ...l, id: newId() })), i: () => (e.shiftKey ? sel.invert() : app.parts.layer(NEW('invert'))), l: () => app.parts.layer(NEW('levels')), u: () => app.parts.layer(NEW('huesat')), b: () => app.parts.layer(NEW('balance')), m: () => go('adjust') }; if (jobs[key]) { e.preventDefault(); jobs[key](); return; } } else if (!e.altKey) {
      const way = (w) => () => { go('select'); app.setBrush({ kind: 'select', way: w, mode: 'new', power: 24, size: 8 }); }; const paint = (kind) => () => { go('touch'); app.setBrush({ kind, size: 7, power: 60 }); };
      const keys = { v: () => go('layers'), m: way('rect'), l: way('lasso'), w: way('wand'), q: way('thing'), c: () => go('crop'), j: paint('heal'), s: paint('clone'), o: paint('lighter'), b: () => { go('draw'); app.setBrush({ kind: 'draw', pen: 'pen', color: '#ff3b5c', size: 6 }); }, e: () => { go('cut'); app.setBrush({ kind: 'rub', size: 6, power: 20 }); }, g: () => go('fill'), t: () => go('text'), u: () => go('sticker') }; if (keys[key]) { e.preventDefault(); keys[key](); return; }
      if (brush && '[]'.includes(e.key)) { brush.size = clamp(brush.size * (e.key === ']' ? 1.2 : 1 / 1.2), 1, 60); refresh(); return; } if (sel.on && !l && (e.key === 'Delete' || e.key === 'Backspace')) { e.preventDefault(); app.parts.remove(); return; } if (e.key === 'Enter' && sel.corners > 2) { sel.closePoly(brush?.mode || 'new'); return; } if (e.key === 'Escape' && sel.on && !l) { sel.clear(); return; }
    }
  }
  if (writing || !l || e.target.matches('input')) return;
  const move = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
  if (move) { e.preventDefault(); app.setLayer({ x: l.x + move[0], y: l.y + move[1] }); }
  if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); removeLayer(); }
  if (e.key === 'Escape') app.choose('');
});
createStart((id) => { aim = id; $('file').click(); }, async () => {
  const picture = await createImageBitmap(await (await fetch('art/home-block.webp')).blob());
  const c = surface(picture.width, picture.height);
  c.drawImage(picture, 0, 0);
  return (clip) => { const id = addPic(c.canvas); const out = surface(c.canvas.width, c.canvas.height); drawPhoto(out, { ...fresh(id), clip: { ...fresh(id).clip, ...clip } }, find); pics.delete(id); return out.canvas; };
});
createFind({ app, go });
window.photoEditor = app; // for the tests
