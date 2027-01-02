// Draws a photo of the photo editor: the picture with its colours and background, then the effects, then the layers. The same steps make the preview and the saved file.
import { drawBorder } from './borders.js';
import { drawCover } from './cover.js';
import { drawEffect, drawFrame, drawOverlay, drawText, maskPath } from './draw.js';
import { drawExtra } from './effects.js';
import { drawMulti, GRIDS } from './multi.js';
import { grade } from './photo-grade.js';
import { drawLab } from './photo-lab.js';
import { drawAdjust, drawFill, drawStyled } from './photo-pro.js';
import { fontOf } from './styles.js';

export const EMOJI_FONT = '"Noto Color Emoji","Apple Color Emoji","Segoe UI Emoji",sans-serif';
export const PLAIN_CLIP = { zoom: 1, x: 0, y: 0, angle: 0, opacity: 1, fit: 'cover', look: 'none', lookPower: 100, light: 100, contrast: 100, color: 100, warm: 0, sharp: 0, clean: 0, shade: 0, shine: 0, vivid: 0, tint: 0, tone: 'none', tonePower: 60, edge: 0, mask: 'none', maskSize: 80, maskSoft: 0, fill: 'clear', fillColor: '#ffffff', rim: '' };
export const fresh = (pic) => ({ pic, mask: '', size: null, clip: { ...PLAIN_CLIP }, mix: {}, curve: {}, grain: 0, haze: 0, lab: [], fx: 'none', multi: 'none', edging: '', moment: 2.3, grid: null, back: '', layers: [] });

export const surface = (width = 1, height = 1) => Object.assign(document.createElement('canvas'), { width, height }).getContext('2d');
const [base, other, person, sheet] = [0, 1, 2, 3].map(() => surface());
const clear = (ctx, width, height) => { Object.assign(ctx.canvas, { width, height }); return ctx; };

const NOTHING = { overlays: [], texts: [], captions: [], filter: 'none', brightness: 100, contrast: 100, saturate: 100, effect: 'none', transition: 'none', transitionSeconds: 0.01, introText: '', introSeconds: 0, outroText: '', outroSeconds: 0, handle: '', logo: null, bar: 'none', total: 100, font: 'Archivo', highlight: '#ffd968', color: '#ffffff' };

// One picture that fills the canvas, with the colours of the photo. find(id, mask): { el, w, h, stamp }
function drawPicture(ctx, doc, find, clip, pic, mask) {
  const got = find(pic);
  if (!got) return;
  const cut = mask ? find(pic, mask) : null;
  const m = { el: got.el, w: got.w, h: got.h, stamp: `${got.stamp}${cut?.stamp || ''}`, person: cut?.el, elapsed: 1, left: 90, first: true, last: true, index: 0, zoom: 1 };
  const own = { ...clip, id: 'photo', kind: 'image', src: pic, in: 0, out: 100, speed: 1, cut: cut ? 'person' : 'none' };
  const paint = (target, c) => drawFrame(target, { ...m, clip: c }, { ...NOTHING, time: doc.moment, backdrop: doc.back && find(doc.back)?.image });
  const power = (clip.lookPower ?? 100) / 100;
  const mixed = clip.look !== 'none' && power < 1;
  paint(ctx, mixed ? { ...own, look: 'none' } : own);
  if (mixed) {
    paint(clear(other, ctx.canvas.width, ctx.canvas.height), own);
    ctx.save();
    ctx.globalAlpha = power;
    ctx.globalCompositeOperation = own.fill === 'clear' ? 'source-atop' : 'source-over';
    ctx.drawImage(other.canvas, 0, 0);
    ctx.restore();
  }
  // Colours over the whole canvas must not fill what is empty.
  if (own.fill === 'clear' && (own.edge || own.tone !== 'none')) {
    paint(clear(other, ctx.canvas.width, ctx.canvas.height), { ...own, edge: 0, tone: 'none' });
    ctx.save();
    ctx.globalCompositeOperation = 'destination-in';
    ctx.drawImage(other.canvas, 0, 0);
    ctx.restore();
  }
}

export const cellsOf = (grid) => { const g = GRIDS.find((x) => x.id === grid.id); return [g.main, ...g.cells]; };
function drawCells(ctx, doc, find) {
  const { width, height } = ctx.canvas;
  const { grid } = doc;
  const gap = ((grid.gap ?? 2) / 100) * Math.min(width, height);
  ctx.fillStyle = grid.color || '#ffffff';
  ctx.fillRect(0, 0, width, height);
  cellsOf(grid).forEach(([x, y, w, h], i) => {
    const [cw, ch] = [Math.max(2, Math.round((w / 100) * (width - gap) - gap)), Math.max(2, Math.round((h / 100) * (height - gap) - gap))];
    const [left, top] = [gap + (x / 100) * (width - gap), gap + (y / 100) * (height - gap)];
    const cell = i ? grid.cells?.[i - 1] : { pic: doc.pic, zoom: grid.zoom, x: grid.x, y: grid.y };
    ctx.save();
    ctx.beginPath();
    const round = ((grid.round || 0) / 100) * Math.min(cw, ch);
    if (round && ctx.roundRect) ctx.roundRect(left, top, cw, ch, round); else ctx.rect(left, top, cw, ch);
    ctx.clip();
    if (cell?.pic && find(cell.pic)) {
      drawPicture(clear(sheet, cw, ch), doc, find, { ...doc.clip, fit: 'cover', mask: 'none', fill: i || doc.clip.fill === 'clear' ? 'clear' : doc.clip.fill, zoom: cell.zoom || 1, x: cell.x || 0, y: cell.y || 0, angle: 0 }, cell.pic, i ? '' : doc.mask);
      ctx.drawImage(sheet.canvas, left, top);
    } else {
      ctx.fillStyle = '#d9d2cc';
      ctx.fillRect(left, top, cw, ch);
      ctx.fillStyle = '#6b6470';
      const s = Math.min(cw, ch) * 0.09;
      ctx.fillRect(left + cw / 2 - s, top + ch / 2 - s / 8, s * 2, s / 4);
      ctx.fillRect(left + cw / 2 - s / 8, top + ch / 2 - s, s / 4, s * 2);
    }
    ctx.restore();
  });
}

/* ---------- layers: each draws itself and says where it is ---------- */

export function drawWords(ctx, l) {
  const { width, height } = ctx.canvas;
  const size = (Math.min(width, height) * l.size) / 100;
  const text = l.upper ? l.text.toUpperCase() : l.text;
  ctx.font = fontOf(l.font, size);
  ctx.lineJoin = 'round';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  const gap = ((l.space || 0) / 100) * size;
  const wideOf = (s) => ctx.measureText(s).width + gap * Math.max(0, [...s].length - 1);
  const room = (width * (l.room || 90)) / 100;
  const lines = [];
  for (const row of text.split('\n')) {
    let now = '';
    for (const word of row.split(/\s+/)) {
      const next = now ? `${now} ${word}` : word;
      if (now && wideOf(next) > room) { lines.push(now); now = word; } else now = next;
    }
    lines.push(now);
  }
  const wide = Math.max(size * 0.3, ...lines.map(wideOf));
  const lead = size * ((l.lead || 115) / 100);
  const high = lead * (lines.length - 1) + size * 1.1;
  // Letters one by one, so that they can be spread and bent.
  const letters = [];
  const bend = ((l.curve || 0) / 100) * Math.PI * 1.5;
  lines.forEach((line, row) => {
    const w = wideOf(line);
    let x = l.align === 'left' ? -wide / 2 : l.align === 'right' ? wide / 2 - w : -w / 2;
    const y = -high / 2 + size * 0.88 + row * lead;
    if (!bend && !gap) { letters.push([line, x, y, 0]); return; }
    for (const c of line) {
      const own = ctx.measureText(c).width;
      if (bend) {
        const radius = wide / bend;
        const a = (x + own / 2) / radius;
        const r = radius - y;
        letters.push([c, Math.sin(a) * r, radius - Math.cos(a) * r, a, own]);
      } else letters.push([c, x, y, 0]);
      x += own + gap;
    }
  });
  const each = (paint) => { for (const [c, x, y, a, own] of letters) { if (!a && !own) { paint(c, x, y); continue; } ctx.save(); ctx.translate(x, y); ctx.rotate(a); paint(c, -own / 2, 0); ctx.restore(); } };
  if (l.back) {
    ctx.fillStyle = l.backColor || '#140a20';
    const [px, py] = [size * 0.35, size * 0.18];
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(-wide / 2 - px, -high / 2 - py, wide + px * 2, high + py * 2, size * ((l.backRound ?? 25) / 100)); else ctx.rect(-wide / 2 - px, -high / 2 - py, wide + px * 2, high + py * 2);
    ctx.fill();
  }
  const shade = () => { if (l.shadow) Object.assign(ctx, { shadowColor: l.shadowColor || 'rgba(0,0,0,.75)', shadowBlur: size * (l.glow ? 0.45 : 0.12), shadowOffsetY: l.glow ? 0 : size * 0.07 }); };
  const plain = () => Object.assign(ctx, { shadowColor: 'transparent', shadowBlur: 0, shadowOffsetY: 0 });
  if (l.line) {
    ctx.strokeStyle = l.lineColor || '#140a20';
    ctx.lineWidth = (size * l.line) / 100;
    shade();
    each((c, x, y) => ctx.strokeText(c, x, y));
    plain();
  }
  if (!l.hollow) {
    ctx.fillStyle = l.color;
    if (l.color2) {
      const fill = ctx.createLinearGradient(0, -high / 2, 0, high / 2);
      fill.addColorStop(0.1, l.color);
      fill.addColorStop(0.9, l.color2);
      ctx.fillStyle = fill;
    }
    if (!l.line) shade();
    each((c, x, y) => ctx.fillText(c, x, y));
    plain();
  }
  return [wide + size * 0.3, Math.max(high, bend ? high + (wide / Math.abs(bend)) * (1 - Math.cos(bend / 2)) : 0)];
}

export const SHAPES = [['box', 'Parihaba'], ['round', 'Bilugang kahon'], ['circle', 'Bilog'], ['line', 'Linya'], ['arrow', 'Arrow'], ['heart', 'Puso'], ['star', 'Bituin'], ['triangle', 'Tatsulok'], ['diamond', 'Diyamante'], ['hexagon', 'Heksagono'], ['bubble', 'Speech bubble'], ['burst', 'Putok']];
function drawShape(ctx, l) {
  const { width } = ctx.canvas;
  const w = (width * l.size) / 100;
  const h = ['line', 'arrow'].includes(l.shape) ? w * 0.16 : w * (l.tall || 1);
  const thick = (Math.min(width, ctx.canvas.height) * (l.line || 1)) / 100;
  Object.assign(ctx, { fillStyle: l.color, strokeStyle: l.hollow ? l.color : l.lineColor || '#ffffff', lineWidth: thick, lineJoin: 'round', lineCap: 'round' });
  ctx.beginPath();
  if (l.shape === 'line') { ctx.moveTo(-w / 2, 0); ctx.lineTo(w / 2, 0); ctx.strokeStyle = l.color; ctx.lineWidth = thick * 1.6; ctx.stroke(); return [w, Math.max(h, thick * 2)]; }
  if (l.shape === 'arrow') {
    const head = Math.min(w * 0.3, thick * 6 + w * 0.06);
    ctx.strokeStyle = l.color;
    ctx.lineWidth = thick * 1.6;
    ctx.moveTo(-w / 2, 0); ctx.lineTo(w / 2, 0); ctx.moveTo(w / 2 - head, -head * 0.7); ctx.lineTo(w / 2, 0); ctx.lineTo(w / 2 - head, head * 0.7);
    ctx.stroke();
    return [w, head * 1.5];
  }
  if (l.shape === 'box') ctx.rect(-w / 2, -h / 2, w, h);
  else if (l.shape === 'round') { if (ctx.roundRect) ctx.roundRect(-w / 2, -h / 2, w, h, Math.min(w, h) * 0.2); else ctx.rect(-w / 2, -h / 2, w, h); }
  else if (l.shape === 'circle') ctx.ellipse(0, 0, w / 2, h / 2, 0, 0, 7);
  else if (l.shape === 'bubble') {
    const [r, b] = [Math.min(w, h) * 0.22, h * 0.32];
    ctx.moveTo(-w / 2 + r, -h / 2); ctx.arcTo(w / 2, -h / 2, w / 2, b, r); ctx.arcTo(w / 2, b, -w / 2, b, r); ctx.lineTo(-w * 0.12, b); ctx.lineTo(-w * 0.3, h / 2); ctx.lineTo(-w * 0.3, b); ctx.arcTo(-w / 2, b, -w / 2, -h / 2, r); ctx.arcTo(-w / 2, -h / 2, w / 2, -h / 2, r); ctx.closePath();
  } else if (l.shape === 'burst') { for (let i = 0; i < 28; i++) { const [k, a] = [i % 2 ? 0.74 : 1, (Math.PI * i) / 14]; ctx.lineTo((Math.cos(a) * w * k) / 2, (Math.sin(a) * h * k) / 2); } ctx.closePath(); }
  else { ctx.save(); ctx.scale(1, h / w); if (!l.hollow) maskPath(ctx, l.shape, w, w, 1); else { ctx.globalAlpha *= 0; maskPath(ctx, l.shape, w, w, 1); } ctx.restore(); }
  if (!l.hollow && ['box', 'round', 'circle', 'bubble', 'burst'].includes(l.shape)) ctx.fill();
  if (l.hollow || l.line) ctx.stroke();
  return [w, h];
}

export const PENS = [['pen', 'Pluma'], ['marker', 'Highlighter'], ['neon', 'Neon'], ['dash', 'Putol-putol'], ['chalk', 'Chalk'], ['line', 'Tuwid na linya'], ['arrow', 'Arrow'], ['box', 'Kahon'], ['oval', 'Bilog'], ['rub', 'Pambura']];
const strokes = surface();
function drawStroke(ctx, s, width, height) {
  const unit = Math.min(width, height) / 100;
  const at = (i) => [(s.pts[i] / 100) * width, (s.pts[i + 1] / 100) * height];
  const last = s.pts.length - 2;
  ctx.save();
  Object.assign(ctx, { lineWidth: s.size * unit, strokeStyle: s.color, lineCap: s.pen === 'marker' ? 'butt' : 'round', lineJoin: 'round' });
  if (s.pen === 'rub') ctx.globalCompositeOperation = 'destination-out';
  if (s.pen === 'marker') ctx.globalAlpha = 0.45;
  if (s.pen === 'dash') ctx.setLineDash([s.size * unit * 1.2, s.size * unit * 2]);
  if (s.pen === 'chalk') ctx.setLineDash([s.size * unit * 0.12, s.size * unit * 0.2]);
  ctx.beginPath();
  if (s.pen === 'box' || s.pen === 'oval') {
    const [[x, y], [a, b]] = [at(0), at(last)];
    if (s.pen === 'box') ctx.rect(Math.min(x, a), Math.min(y, b), Math.abs(a - x), Math.abs(b - y)); else ctx.ellipse((x + a) / 2, (y + b) / 2, Math.abs(a - x) / 2, Math.abs(b - y) / 2, 0, 0, 7);
  } else if (s.pen === 'line' || s.pen === 'arrow') {
    const [[x, y], [a, b]] = [at(0), at(last)];
    ctx.moveTo(x, y); ctx.lineTo(a, b);
    if (s.pen === 'arrow') { const [t, r] = [Math.atan2(b - y, a - x), s.size * unit * 3.4]; for (const k of [2.6, -2.6]) { ctx.moveTo(a, b); ctx.lineTo(a + Math.cos(t + k) * r, b + Math.sin(t + k) * r); } }
  } else {
    ctx.moveTo(...at(0));
    if (last < 2) ctx.lineTo(at(0)[0] + 0.1, at(0)[1]);
    for (let i = 2; i < last; i += 2) { const [[x, y], [a, b]] = [at(i), at(i + 2)]; ctx.quadraticCurveTo(x, y, (x + a) / 2, (y + b) / 2); } // through the middles, so that it bends smoothly
    if (last >= 2) ctx.lineTo(...at(last));
  }
  if (s.pen === 'neon') {
    Object.assign(ctx, { shadowColor: s.color, shadowBlur: s.size * unit * 2.2 });
    ctx.stroke();
    ctx.stroke();
    Object.assign(ctx, { shadowBlur: 0, strokeStyle: '#ffffff', lineWidth: s.size * unit * 0.45 });
  }
  ctx.stroke();
  ctx.restore();
}

// Returns [x, y, width, height] of the layer in pixels, before it is turned, or null for a drawing, which covers everything.
export function drawLayer(ctx, l, doc, find) {
  const veil = l.veil ? find(l.veil)?.el : null;
  if (l.type === 'adjust') { drawAdjust(ctx, l, veil); return null; }
  if (!veil && l.type !== 'fill' && !(l.styles && Object.keys(l.styles).length)) return drawPlain(ctx, l, doc, find);
  if (l.type === 'cover') { const c = surface(ctx.canvas.width, ctx.canvas.height); c.drawImage(ctx.canvas, 0, 0); const at = drawPlain(c, l, doc, find); if (veil) { c.globalCompositeOperation = 'destination-in'; c.drawImage(veil, 0, 0, c.canvas.width, c.canvas.height); } ctx.drawImage(c.canvas, 0, 0); return at; } // it works on what lies below it
  let box = boxes.get(l.id) || null; const stamp = `${find(l.pic, l.mask)?.stamp || ''}${l.veil ? find(l.veil)?.stamp : ''}${l.font ? document.fonts?.check?.(fontOf(l.font, 20)) : ''}`;
  drawStyled(ctx, l, stamp, veil, (c) => { if (l.type === 'fill') drawFill(c, l); else { box = drawPlain(c, { ...l, opacity: 100, blend: '' }, doc, find); if (boxes.size > 60) boxes.clear(); boxes.set(l.id, box && box.map((v, i) => v / (i % 2 ? c.canvas.height : c.canvas.width))); box = boxes.get(l.id); } });
  return box && box.map((v, i) => v * (i % 2 ? height(ctx) : width(ctx)));
}
const boxes = new Map(); const width = (c) => c.canvas.width; const height = (c) => c.canvas.height;
function drawPlain(ctx, l, doc, find) {
  const { width, height } = ctx.canvas;
  const [x, y] = [(l.x / 100) * width, (l.y / 100) * height];
  ctx.save();
  ctx.globalAlpha = (l.opacity ?? 100) / 100;
  if (l.blend) ctx.globalCompositeOperation = l.blend;
  try {
    if (l.type === 'draw') {
      clear(strokes, width, height);
      for (const s of l.strokes) drawStroke(strokes, s, width, height);
      ctx.drawImage(strokes.canvas, 0, 0);
      return null;
    }
    if (l.type === 'cover') {
      drawCover(ctx, l);
      return [x, y, (l.size / 100) * width, (l.size / 100) * width * (l.tall || 1)];
    }
    if (l.type === 'graphic') {
      const spots = [];
      drawText(ctx, { ...NOTHING, time: 5, spots }, { ...l, start: 0, end: 30, enter: 'none' });
      const s = spots[0];
      return s ? [s.x, s.y, s.wide, s.high] : [x, y, 40, 40];
    }
    if (l.type === 'image') {
      const got = find(l.pic, l.mask);
      if (!got) return [x, y, 40, 40];
      drawOverlay(ctx, { ...l, el: got.el, w: got.w, h: got.h, enter: 'none', start: 0, end: 100, opacity: (l.opacity ?? 100) / 100, cut: l.mask ? 'person' : 'none', person: got.el, stamp: got.stamp }, 5);
      const w = (l.size / 100) * width;
      return [x, y, w, ['circle', 'square', 'heart', 'star', 'hexagon', 'diamond'].includes(l.shape) ? w : (w * got.h) / got.w];
    }
    ctx.translate(x, y);
    ctx.rotate(((l.angle || 0) * Math.PI) / 180);
    if (l.flip) ctx.scale(-1, 1);
    if (l.type === 'emoji') {
      const size = (l.size / 100) * width;
      Object.assign(ctx, { font: `${size * 0.8}px ${EMOJI_FONT}`, textAlign: 'center', textBaseline: 'middle', fillStyle: '#ffffff' });
      if (l.shadow) Object.assign(ctx, { shadowColor: 'rgba(0,0,0,.5)', shadowBlur: size * 0.06, shadowOffsetY: size * 0.03 });
      const wide = Math.max(size * 0.8, ctx.measureText(l.text).width);
      ctx.fillText(l.text, 0, size * 0.04);
      return [x, y, wide, size];
    }
    return [x, y, ...(l.type === 'shape' ? drawShape(ctx, l) : drawWords(ctx, l))];
  } finally { ctx.restore(); }
}

// find(id, mask) gives the pictures; spots, when given, is filled with where the layers are.
export function drawPhoto(ctx, doc, find, spots) {
  const { width, height } = ctx.canvas;
  ctx.clearRect(0, 0, width, height);
  clear(base, width, height);
  if (doc.grid) drawCells(base, doc, find); else drawPicture(base, doc, find, doc.clip, doc.pic, doc.mask);
  const behind = doc.layers.filter((l) => l.behind && doc.mask && !doc.grid);
  const show = (l) => { if (l.hidden) return; const box = drawLayer(base, l, doc, find); if (box) spots?.push({ id: l.id, x: box[0], y: box[1], wide: box[2], high: box[3], angle: l.angle || 0 }); };
  behind.forEach(show);
  if (behind.length) {
    drawPicture(clear(person, width, height), doc, find, { ...doc.clip, fill: 'clear' }, doc.pic, doc.mask);
    base.drawImage(person.canvas, 0, 0);
  }
  grade(base, doc);
  if (doc.lab?.length) drawLab(base, doc.lab, doc.moment);
  if (doc.fx !== 'none') { drawEffect(base, doc.fx, doc.moment); drawExtra(base, doc.fx, doc.moment); }
  if (doc.multi !== 'none') drawMulti(base, doc.multi, doc.moment);
  for (const l of doc.layers) if (!behind.includes(l)) show(l);
  if (doc.edging) drawBorder(base, doc.edging, doc.moment);
  ctx.drawImage(base.canvas, 0, 0);
}

/* ---------- turning and cropping ---------- */

export const STRAIGHT = { turn: 0, flipX: false, flipY: false, angle: 0, tallness: 0, wideness: 0 };
// The whole picture, turned: quarter turns, mirrored, straightened (enlarged, so that no corner is empty) and leaned.
export function turned(el, w, h, g, most = Infinity) {
  const [tw, th] = g.turn % 2 ? [h, w] : [w, h];
  const k = Math.min(1, most / Math.max(tw, th));
  const [cw, ch] = [Math.max(1, Math.round(tw * k)), Math.max(1, Math.round(th * k))];
  let out = surface(cw, ch);
  const a = (g.angle * Math.PI) / 180;
  const grow = Math.cos(Math.abs(a)) + Math.sin(Math.abs(a)) * Math.max(cw / ch, ch / cw);
  out.imageSmoothingQuality = 'high';
  out.translate(cw / 2, ch / 2);
  out.rotate(a);
  out.scale(grow * (g.flipX ? -1 : 1), grow * (g.flipY ? -1 : 1));
  out.rotate((g.turn * Math.PI) / 2);
  out.drawImage(el, (-w * k) / 2, (-h * k) / 2, w * k, h * k);
  for (const [lean, across] of [[g.tallness, false], [g.wideness, true]]) {
    if (!lean) continue;
    const from = out.canvas;
    out = surface(cw, ch);
    out.imageSmoothingQuality = 'high';
    const n = across ? cw : ch;
    for (let i = 0; i < n; i++) {
      const f = 1 + (Math.abs(lean) + lean * ((i / n) * 2 - 1)) / 100;
      if (across) out.drawImage(from, i, 0, 1, ch, i, (ch - ch * f) / 2, 1, ch * f); else out.drawImage(from, 0, i, cw, 1, (cw - cw * f) / 2, i, cw * f, 1);
    }
  }
  return out.canvas;
}
// Where the layers are after the same step. rect: the part that is kept, from 0 to 1.
export function carried(layers, w, h, g, rect) {
  const [tw, th] = g.turn % 2 ? [h, w] : [w, h];
  const a = (g.angle * Math.PI) / 180;
  const grow = Math.cos(Math.abs(a)) + Math.sin(Math.abs(a)) * Math.max(tw / th, th / tw);
  const [nw, nh] = [tw * rect.w, th * rect.h];
  const q = (g.turn * Math.PI) / 2;
  const go = (px, py) => {
    let [x, y] = [(px / 100 - 0.5) * w, (py / 100 - 0.5) * h];
    [x, y] = [x * Math.cos(q) - y * Math.sin(q), x * Math.sin(q) + y * Math.cos(q)];
    [x, y] = [x * grow * (g.flipX ? -1 : 1), y * grow * (g.flipY ? -1 : 1)];
    [x, y] = [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
    return [((x + tw / 2 - rect.x * tw) / nw) * 100, ((y + th / 2 - rect.y * th) / nh) * 100];
  };
  const mirrored = g.flipX !== g.flipY;
  return layers.map((l) => {
    const byShort = l.type === 'text' || l.type === 'graphic';
    const times = byShort ? (Math.min(w, h) / Math.min(nw, nh)) * grow : (w / nw) * grow;
    if (l.type === 'draw') return { ...l, strokes: l.strokes.map((s) => ({ ...s, size: s.size * (Math.min(w, h) / Math.min(nw, nh)) * grow, pts: s.pts.flatMap((_, i) => (i % 2 ? [] : go(s.pts[i], s.pts[i + 1]))) })) };
    const [x, y] = go(l.x, l.y);
    // Words stay readable: a mirrored picture does not mirror them.
    const angle = ['text', 'graphic', 'emoji'].includes(l.type) && mirrored ? -(l.angle || 0) : ((mirrored ? -1 : 1) * ((l.angle || 0) + g.turn * 90)) + (g.flipY ? 180 : 0) + g.angle;
    return { ...l, x, y, size: l.size * times, angle: ((((angle + 180) % 360) + 360) % 360) - 180, ...(l.type === 'image' && mirrored && { flip: !l.flip }) };
  });
}
