// "Komiks na kuwento": one drawn scene as several shots, the way short story videos are cut. A wide view, the person, a thing or a screen from close by, the face:
// hard cuts on the phrases, about one and a half seconds each, and a camera that always comes a little closer.
// The people have round white heads with thick ink lines, black thin arms and legs, and clothes in one strong colour.
import { viewFor } from './camera.js';
import { bring, keyOf, pictureOf, shapeOf } from './art.js';
import { createCast, lying } from './komiks-cast.js';
import { FACE_OF, flat, TRAVELS } from './doings.js';
import { drawPlace } from './stage.js';

const INK = '#15131c';
const { sin, cos, abs, min, max, PI } = Math;
const ease = (p) => { const x = min(1, max(0, p)); return x * x * (3 - 2 * x); };
const chance = (n) => { const v = sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };

/* ---------- numbers in the words ---------- */

const UNITS = { isa: 1, dalawa: 2, tatlo: 3, apat: 4, lima: 5, anim: 6, pito: 7, walo: 8, siyam: 9, sampu: 10, dalawampu: 20, tatlumpu: 30, apatnapu: 40, limampu: 50, singkwenta: 50, animnapu: 60, pitumpu: 70, walumpu: 80, siyamnapu: 90 };
const SCALES = { daan: 100, raan: 100, libo: 1000, milyon: 1e6, hundred: 100, thousand: 1000, million: 1e6 };
// The first amount that is said, as it would stand on a screen: "tatlong libo" -> "3,000". Empty when there is none.
export function amountIn(text) {
  const digits = text.match(/\d[\d,]*(?:\.\d+)?/)?.[0];
  if (digits) return digits;
  let [sum, part, seen, scaled] = [0, 0, false, false];
  for (const raw of text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').split(/[^a-z]+/)) {
    const word = [raw, raw.replace(/g$/, ''), raw.replace(/ng$/, '')].find((w) => UNITS[w] || SCALES[w]) || raw; // "dalawang", "daang"
    if (UNITS[word]) { part += UNITS[word]; seen = true; } else if (SCALES[raw] || SCALES[word]) { if (!seen) continue; const by = SCALES[raw] || SCALES[word]; if (by === 100) part = (part || 1) * 100; else { sum += (part || 1) * by; part = 0; } scaled = true; } else if (seen && !['na', 'at', 'piso', 'pesos', ''].includes(raw)) break;
  }
  const n = sum + part;
  return seen && scaled ? n.toLocaleString('en-US') : '';
}

/* ---------- which shots ---------- */

// Where the phrases of a line end, as parts of its length, reckoned by letters.
function breaksIn(say) {
  const out = [];
  let at = 0;
  for (const m of say.matchAll(/[^\s]+\s*/g)) { at += m[0].length; if (/[.,!?;:…]\s*$/.test(m[0]) && at < say.length) out.push(at / say.length); }
  return out;
}
// [{ from, to, kind, n }]: wide, mid, insert, face. A cut goes to the end of a phrase when one is near.
export function shotsOf({ say = '', n = 0, items = [], act = 'talk' }, seconds) {
  const count = max(1, Math.round(seconds / 1.5));
  const breaks = breaksIn(say).map((p) => p * seconds);
  const cuts = [0];
  for (let i = 1; i < count; i++) {
    const usual = (seconds * i) / count;
    const near = breaks.filter((b) => abs(b - usual) < 0.55 && b - cuts.at(-1) > 0.7 && seconds - b > 0.6).sort((a, b) => abs(a - usual) - abs(b - usual))[0];
    const at = near ?? usual;
    if (at - cuts.at(-1) > 0.6) cuts.push(at);
  }
  const shows = items.length > 0 || amountIn(say);
  const strong = ['surprised', 'sad', 'cheer', 'think'].includes(act);
  const order = n % 3 === 0 ? ['wide', 'mid', 'insert', 'face'] : n % 3 === 1 ? ['mid', 'insert', 'face', 'wide'] : ['insert', 'mid', 'face', 'mid'];
  const few = order.slice(0, cuts.length);
  if (shows && cuts.length < 3 && !few.includes('insert')) order[0] = 'insert'; // a short scene must show what it is about
  if (strong && cuts.length > 1) order.splice(cuts.length - 1, order.length, 'face');
  let last = '';
  return cuts.map((from, i) => {
    let kind = order[i % order.length];
    if (kind === 'insert' && !shows) kind = 'face';
    if (kind === last) kind = kind === 'face' ? 'mid' : 'face'; // never the same view twice
    last = kind;
    return { from, to: cuts[i + 1] ?? seconds, n: n * 7 + i, kind };
  });
}

/* ---------- the place, once drawn and then inked ---------- */

const backs = new Map();
function backdrop(plan, w, h) {
  const deep = plan.back3d ? (w > h ? plan.back3dWide : plan.back3d) : null;
  const key = [plan.spot || plan.at, plan.view || 0, plan.engine?.key, Boolean(deep), plan.time, plan.weather, w, h, plan.crop].join('|');
  if (backs.has(key)) return backs.get(key);
  if (backs.size > 3) backs.delete(backs.keys().next().value);
  const [bw, bh] = [Math.round(w * 1.2), Math.round(h * 1.2)];
  const canvas = Object.assign(document.createElement('canvas'), { width: bw, height: bh });
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (deep) { const k = max(bw / deep.width, bh / deep.height); ctx.drawImage(deep, (bw - deep.width * k) / 2, (bh - deep.height * k) / 2, deep.width * k, deep.height * k); backs.set(key, canvas); return canvas; } // it has its own ink
  drawPlace(ctx, bw, bh, 1.3, plan);
  const image = ctx.getImageData(0, 0, bw, bh);
  const { data } = image;
  const grey = new Float32Array(bw * bh);
  for (let i = 0; i < grey.length; i++) grey[i] = data[i * 4] * 0.3 + data[i * 4 + 1] * 0.59 + data[i * 4 + 2] * 0.11;
  const night = plan.time === 'night';
  for (let y = 2; y < bh - 2; y++) for (let x = 2; x < bw - 2; x++) {
    const i = y * bw + x;
    const edge = abs(grey[i + 2] - grey[i - 2]) + abs(grey[i + 2 * bw] - grey[i - 2 * bw]);
    const line = min(1, max(0, (edge - 26) / 46)) * 0.86; // dark lines where colours meet
    const weave = ((x + y) % 7 === 0 ? -5 : 0) + (chance(i % 9973) - 0.5) * 9; // a little rough, like paint on a wall
    const low = y / bh;
    for (let c = 0; c < 3; c++) {
      let v = data[i * 4 + c];
      v = (v - 128) * 1.1 + 118 + weave; // stronger and a little darker than the flat scenes
      v = v * (1 - low * 0.2) + [34, 40, 84][c] * low * 0.2; // cool and dark below
      if (night) v = v * 0.86 + [16, 20, 60][c] * 0.14;
      data[i * 4 + c] = v * (1 - line) + [21, 19, 28][c] * line;
    }
  }
  ctx.putImageData(image, 0, 0);
  backs.set(key, canvas);
  return canvas;
}

const EDGE = 0.09; // more of the place than is seen, because the camera moves
// The place as one view shows it, ready to be laid down: enlarging and softening it for every picture would take most of the time.
const views = new Map();
function kept(key, w, h, paint) {
  if (!views.has(key)) {
    if (views.size > 11) views.delete(views.keys().next().value);
    const canvas = Object.assign(document.createElement('canvas'), { width: Math.ceil(w), height: Math.ceil(h) });
    paint(canvas.getContext('2d'));
    views.set(key, canvas);
  }
  return views.get(key);
}
function behind(plan, w, h, kind, side) {
  const [cw, ch] = [w * (1 + EDGE * 2), h * (1 + EDGE * 2)];
  return kept(['place', plan.spot || plan.at, plan.view || 0, plan.engine?.key, Boolean(plan.back3d), plan.time, plan.weather, plan.crop, plan.colors?.[0], w, h, kind, side].join('|'), cw, ch, (ctx) => {
    const zoom = { wide: 1.02, mid: 1.45, face: 2.1, insert: 1.9 }[kind];
    const [bx, by] = { wide: [0.5, 0.5], mid: [0.5 + side * 0.12, 0.6], face: [0.5 - side * 0.16, 0.44], insert: [0.5 + side * 0.18, 0.74] }[kind];
    const [bw, bh] = [cw * zoom, ch * zoom];
    ctx.imageSmoothingQuality = 'high';
    if (kind !== 'wide') ctx.filter = `blur(${((kind === 'mid' ? 0.8 : kind === 'face' ? 3 : 4.5) * min(w, h * 0.7)) / 720}px)`; // what is behind is a little soft
    ctx.drawImage(backdrop(plan, w, h), min(0, max(cw - bw, cw / 2 - bw * bx)), min(0, max(ch - bh, ch * 0.55 - bh * by)), bw, bh);
  });
}
// Light from above on one side and a dark edge.
export const lightOf = (w, h, side, night) => kept(['light', w, h, side, night].join('|'), w, h, (ctx) => {
  const x = w * (side > 0 ? 0.85 : 0.15);
  const lamp = ctx.createRadialGradient(x, 0, 0, x, 0, h * 0.55);
  lamp.addColorStop(0, night ? 'rgba(255,236,150,.3)' : 'rgba(255,248,220,.24)'); lamp.addColorStop(1, 'rgba(255,248,220,0)');
  ctx.fillStyle = lamp; ctx.fillRect(0, 0, w, h);
  const edge = ctx.createRadialGradient(w / 2, h * 0.46, min(w, h) * 0.5, w / 2, h * 0.5, Math.hypot(w, h) * 0.6);
  edge.addColorStop(0, 'rgba(14,12,36,0)'); edge.addColorStop(1, 'rgba(14,12,36,.46)');
  ctx.fillStyle = edge; ctx.fillRect(0, 0, w, h);
});

/* ---------- people ---------- */

const line = (ctx, points, width, color = INK) => {
  Object.assign(ctx, { strokeStyle: color, lineWidth: width, lineCap: 'round', lineJoin: 'round' });
  ctx.beginPath(); ctx.moveTo(...points[0]);
  if (points.length === 3) ctx.quadraticCurveTo(...points[1], ...points[2]); else for (const p of points.slice(1)) ctx.lineTo(...p);
  ctx.stroke();
};
const shape = (ctx, draw, color, width = 9) => { ctx.beginPath(); draw(); if (color) { ctx.fillStyle = color; ctx.fill(); } if (width) { Object.assign(ctx, { strokeStyle: INK, lineWidth: width, lineJoin: 'round' }); ctx.stroke(); } };
const oval = (ctx, x, y, rx, ry, color, width = 9, turn = 0) => shape(ctx, () => ctx.ellipse(x, y, rx, ry, turn, 0, 7), color, width);

const FEEL = { cheer: 'happy', sad: 'sad', surprised: 'shock', think: 'doubt', together: 'happy' };
export function feelingOf({ act, say = '', tense = '', kept: own = false, feeling = '' }) {
  if (feeling) return feeling; if (FACE_OF[act] && !(tense && ['happy', 'plain'].includes(FACE_OF[act]))) return FACE_OF[act];
  if (own && FEEL[act] && act !== 'together') return FEEL[act]; // what was chosen for the scene, not what a word suggests
  if (/\b(galit|nagalit|inis|bwisit|angry|mad)\b/i.test(say)) return 'angry';
  if (/\b(umiyak|iyak|natalo|naubos|nawala|hiya|malungkot|namatay|cr(?:y|ies|ied|ying)|(?<!\b(?:the|a|an|of|this|that|her|his|their|our)\s|['’]s\s|long-)lost)\b/i.test(say)) return 'sad';
  if (/\b(nanalo|panalo|masaya|yumaman|salamat|happy|won)\b/i.test(say)) return 'happy';
  if (/\b(nagulat|gulat|biglang|bigla|milyon|suddenly|million)\b/i.test(say)) return 'shock';
  return FEEL[act] || tense || 'plain'; // in a story with thrill nobody looks bored
}
let castOf = null; // the people with a look of their own
const cast = () => (castOf ??= createCast({ INK, line, shape, oval, inked, pictureOf }));
const HATS = ['#c8232c', '#2f6fd6', '#e08a1e', '#6b3fa8'];
function headOf(ctx, person, feel, t, talks, seed) { // around 0,0; the head is about 200 wide
  if (person.look) { cast().head(ctx, person, feel, t, talks); return; }
  const who = person.who || 'man';
  const hair = person.ink || '#26202c';
  if (['woman', 'girl', 'teacher', 'student'].includes(who)) shape(ctx, () => { ctx.moveTo(-104, -20); ctx.bezierCurveTo(-120, -130, 120, -130, 104, -20); ctx.lineTo(112, 96); ctx.quadraticCurveTo(92, 116, 74, 92); ctx.lineTo(-74, 92); ctx.quadraticCurveTo(-92, 116, -112, 96); ctx.closePath(); }, hair, 9);
  if (who === 'grandmother') oval(ctx, 0, -104, 40, 34, '#c9c4cc', 8);
  oval(ctx, 0, 0, 98, 88, '#fff', 12);
  ctx.save(); ctx.beginPath(); ctx.ellipse(0, 0, 92, 82, 0, 0, 7); ctx.clip(); ctx.fillStyle = 'rgba(120,130,170,.2)'; ctx.beginPath(); ctx.ellipse(-34, 26, 116, 96, 0, 0, 7); ctx.rect(200, -200, -400, 400); ctx.fill('evenodd'); ctx.restore();
  // what is on the head
  if (['grandmother', 'grandfather'].includes(who)) shape(ctx, () => { ctx.moveTo(-97, -16); ctx.bezierCurveTo(-104, -112, 104, -112, 97, -16); ctx.bezierCurveTo(60, -66, -60, -66, -97, -16); }, '#d3ced6', 9);
  else if (['woman', 'girl', 'teacher', 'student'].includes(who)) shape(ctx, () => { ctx.moveTo(-98, -8); ctx.bezierCurveTo(-108, -118, 108, -118, 98, -8); ctx.quadraticCurveTo(58, -30, 26, -62); ctx.quadraticCurveTo(-20, -24, -98, -8); }, hair, 9);
  else if (who === 'boy') { shape(ctx, () => { ctx.moveTo(-98, -14); ctx.bezierCurveTo(-106, -116, 106, -116, 98, -14); for (let i = 0; i < 6; i++) { ctx.lineTo(98 - i * 36 - 14, -44); ctx.lineTo(98 - (i + 1) * 36 + 8, -18 - (i % 2) * 8); } }, hair, 8); } else if (who === 'farmer') { shape(ctx, () => { ctx.moveTo(-66, -56); ctx.bezierCurveTo(-60, -140, 60, -140, 66, -56); }, '#e8c36a', 9); oval(ctx, 0, -54, 146, 24, '#e8c36a', 9); } else if (who === 'cook') { for (const [x, y, r] of [[-44, -122, 38], [44, -122, 38], [0, -142, 44]]) oval(ctx, x, y, r, r, '#fff', 9); shape(ctx, () => ctx.rect(-62, -112, 124, 58), '#fff', 9); } else if (who === 'worker') { shape(ctx, () => { ctx.moveTo(-92, -42); ctx.bezierCurveTo(-90, -142, 90, -142, 92, -42); ctx.closePath(); }, '#f4b51e', 10); shape(ctx, () => ctx.roundRect(-108, -52, 216, 18, 9), '#f4b51e', 9); } else { // a cap
    const cap = HATS[seed % HATS.length];
    shape(ctx, () => { ctx.moveTo(-98, -26); ctx.bezierCurveTo(-104, -128, 92, -136, 98, -34); ctx.closePath(); }, cap, 10);
    shape(ctx, () => { ctx.moveTo(-20, -38); ctx.bezierCurveTo(30, -62, 104, -58, 146, -22); ctx.bezierCurveTo(100, -28, 40, -20, -20, -38); }, cap, 9);
    line(ctx, [[-6, -112], [6, -84], [2, -48]], 5, 'rgba(21,19,28,.55)');
  }
  if (who === 'doctor') { shape(ctx, () => ctx.roundRect(-34, -98, 68, 34, 8), '#fff', 7); line(ctx, [[0, -92], [0, -70]], 8, '#e23b45'); line(ctx, [[-12, -81], [12, -81]], 8, '#e23b45'); }
  if (person.away) return; // seen from behind
  // the face looks a little to its right
  const blink = t % 2.7 > 2.58;
  const [lx, rx, ey] = [-14, 48, 2];
  for (const [x, side] of [[lx, -1], [rx, 1]]) {
    if (feel === 'happy') line(ctx, [[x - 14, ey + 5], [x, ey - 17], [x + 14, ey + 5]], 7);
    else if (blink) line(ctx, [[x - 12, ey], [x + 12, ey]], 7);
    else if (feel === 'shock') { oval(ctx, x, ey, 23, 26, '#fff', 7); oval(ctx, x + sin(t * 31) * 1.5, ey + cos(t * 27) * 1.5, 7, 8, INK, 0); } else {
      oval(ctx, x, ey, 9.5, 15, INK, 0); oval(ctx, x + 3, ey - 6, 3.4, 4, '#fff', 0);
      if (feel === 'doubt' || feel === 'angry') { ctx.fillStyle = '#fff'; ctx.fillRect(x - 15, ey - 22, 30, 16); line(ctx, [[x - 15, ey - 6], [x + 15, ey - 6]], 6); }
    }
    const lift = { fear: side * 13, sad: side * 12, angry: -side * 13, shock: 0, doubt: side > 0 ? -8 : 3, happy: 0, plain: 0 }[feel];
    const high = feel === 'shock' ? -46 : -31;
    line(ctx, [[x - 16, ey + high - lift / 2], [x + 16, ey + high + lift / 2]], 7);
  }
  const mx = 18;
  const open = person.mouth !== undefined ? person.mouth * 16 : talks ? 4 + abs(sin(t * 10.5)) * 12 : 0;
  if (feel === 'shock') oval(ctx, mx, 48, 15, 20, '#c8232c', 6);
  else if (feel === 'sad') { line(ctx, [[mx - 18, 52], [mx, 38], [mx + 18, 52]], 7); const drop = (t * 0.8) % 1; ctx.globalAlpha = 1 - drop * 0.6; oval(ctx, rx + 10, ey + 20 + drop * 46, 7, 10, '#63b6f0', 4); ctx.globalAlpha = 1; } else if (feel === 'happy') { if (talks) shape(ctx, () => { ctx.moveTo(mx - 22, 34); ctx.quadraticCurveTo(mx, 40, mx + 22, 34); ctx.quadraticCurveTo(mx, 52 + open * 1.6, mx - 22, 34); }, '#c8232c', 6); else line(ctx, [[mx - 22, 36], [mx, 56], [mx + 22, 36]], 7); } else if (open > 6) oval(ctx, mx, 46, 12, open * 0.8, '#c8232c', 5); else line(ctx, [[mx - 13, 46], [mx + 13, 45]], 7);
}
// A whole person. x, y: the feet; about 470 high at s 1. hold: a picture in the hand.
function person(ctx, p, { x, y, s = 1, flip = false, act = 'talk', feel = 'plain', talks = true, seed = 0, hold = '' }, t) {
  if (p.look) { cast().person(ctx, p, { x, y, s, flip, act, feel, talks, seed, hold }, t); return; }
  const child = ['boy', 'girl', 'student'].includes(p.who);
  const k = s * (child ? 0.74 : 1);
  const does = p.does || flat(act, t, seed, talks); if (does) talks &&= !['cry', 'sleep', 'pray'].includes(act) && (p.mouth !== undefined || Math.floor(t / 1.6) % 2 === 0); const { things } = cast();
  const hop = does ? does.hop : act === 'cheer' ? abs(sin(t * 7)) * 26 : 0;
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = 'rgba(12,12,34,.34)'; ctx.beginPath(); ctx.ellipse(-22 * k, 4 * k, max(40, 104 - hop + (does?.lie || 0) * 150) * k, 17 * k, 0, 0, 7); ctx.fill();
  ctx.scale(flip ? -k : k, k);
  if (does) things.behind(ctx, act, does);
  ctx.save(); if (does?.lie) lying(ctx, act, does.lie);
  ctx.translate(0, -hop);
  const sway = sin(t * 2.1 + seed) * 2.5;
  const step = 0;
  if (does) for (const [i, [knee, foot]] of does.legs.entries()) { line(ctx, [[i ? 20 : -20, -120 + does.low], knee, [foot[0], foot[1] + 6]], 13); oval(ctx, foot[0] + 10, foot[1] + 8, 20, 10, INK, 0); } else for (const side of [-1, 1]) { const fx = side * 24 + side * step; line(ctx, [[side * 20, -120], [side * 26 + side * step * 0.4, -60], [fx, -8]], 13); oval(ctx, fx + 10, -6, 20, 10, INK, 0); }
  const shirt = p.top === '#ffffff' ? '#e9e6ee' : p.top || '#1f9f7a';
  ctx.save(); if (does) { ctx.translate(0, does.low - 118); ctx.rotate(does.lean); ctx.translate(0, 118); }
  const arms = does ? does.arms : { cheer: [[-120, -236], [-142, -366 + sin(t * 9) * 14], [120, -236], [142, -366 + cos(t * 9) * 14]], think: [[-60, -190], [-18, -150], [104, -190], [62, -250]], surprised: [[-112, -196], [-108, -286], [112, -196], [104, -280]], sad: [[-62, -176], [-46, -118], [60, -176], [44, -118]], point: [[-60, -180], [-34, -138], [84, -246], [138, -270 + sin(t * 5) * 6]], hold: [[-56, -176], [30, -196], [74, -186], [92, -224 + sway]], work: [[-50, -178], [34 + sin(t * 8) * 12, -170], [78, -188], [84 + sin(t * 8) * 14, -168]], walk: [[-54, -186], [-46 - step, -140], [54, -186], [46 + step, -140]] }[act] || [[-62, -186], [-60, -134], [78, -206], [96 + sin(t * 4.3) * 12, -238 + cos(t * 4.3) * 14]];
  const [e1, h1, e2, h2] = arms;
  line(ctx, [[-44, -226], e1, h1], 14); oval(ctx, ...h1, 17, 17, INK, 0);
  // the body: a barrel with a dark side, a belt and a fold
  shape(ctx, () => { ctx.moveTo(-52, -238); ctx.quadraticCurveTo(0, -258, 52, -238); ctx.quadraticCurveTo(70, -170, 56, -106); ctx.quadraticCurveTo(0, -88, -56, -106); ctx.quadraticCurveTo(-70, -170, -52, -238); }, shirt, 0);
  ctx.save(); ctx.clip(); ctx.fillStyle = 'rgba(14,18,60,.3)'; ctx.beginPath(); ctx.moveTo(-90, -270); ctx.lineTo(-26, -270); ctx.quadraticCurveTo(-46, -170, -20, -80); ctx.lineTo(-90, -80); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.2)'; ctx.fillRect(30, -250, 10, 160); ctx.fillStyle = INK; ctx.fillRect(-80, -128, 160, 9); ctx.fillStyle = '#e7b52c'; ctx.fillRect(4, -132, 20, 17); ctx.restore();
  shape(ctx, () => { ctx.moveTo(-52, -238); ctx.quadraticCurveTo(0, -258, 52, -238); ctx.quadraticCurveTo(70, -170, 56, -106); ctx.quadraticCurveTo(0, -88, -56, -106); ctx.quadraticCurveTo(-70, -170, -52, -238); }, null, 9);
  ctx.save();
  ctx.translate(sway * 0.6, -326 + sin(t * 2.6) * 2);
  ctx.rotate((does ? does.nod : feel === 'sad' ? 0.07 : 0) + sin(t * 1.7 + seed) * 0.02);
  headOf(ctx, p, does?.shut ? 'plain' : feel, does?.shut ? 2.65 : t, talks, seed);
  ctx.restore(); if (does && ['read', 'carry'].includes(act)) things.held(ctx, act, does, h2, h1);
  // The near arm is in front of the head.
  line(ctx, [[44, -222], e2, h2], 14);
  if (does && !['read', 'carry'].includes(act)) things.held(ctx, act, does, h2, h1);
  if (hold && pictureOf(hold)) inked(ctx, hold, h2[0] + 10, h2[1] - 44, 116, sway * 0.02);
  oval(ctx, ...h2, 17, 17, INK, 0); if (p.palm) p.palm(ctx.getTransform().transformPoint({ x: h2[0], y: h2[1] }));
  ctx.restore(); ctx.restore(); if (does) things.before(ctx, act, does, t);
  ctx.restore();
}
// A picture of a thing with a thick line around it and a dark side.
function inked(ctx, key, x, y, size, turn = 0) {
  const [dark, picture] = [shapeOf(key, INK), pictureOf(key)];
  if (!picture) return;
  ctx.save(); ctx.translate(x, y); ctx.rotate(turn);
  const r = max(4, size * 0.022);
  if (dark) for (let i = 0; i < 12; i++) ctx.drawImage(dark, -size / 2 + cos((i * PI) / 6) * r, -size / 2 + sin((i * PI) / 6) * r, size, size);
  ctx.drawImage(picture, -size / 2, -size / 2, size, size);
  ctx.restore();
}

/* ---------- things from close by ---------- */

const words = (ctx, text, x, y, size, color, most, font = 'Archivo') => {
  ctx.font = `900 ${size}px "${font}","Arial Black",sans-serif`;
  const fit = min(1, most / max(1, ctx.measureText(text).width));
  ctx.font = `900 ${size * fit}px "${font}","Arial Black",sans-serif`;
  ctx.textAlign = 'center'; ctx.fillStyle = color; ctx.fillText(text, x, y);
};
function screen(ctx, plan, amount, item, t) { // a phone, 380 by 700 around the middle
  shape(ctx, () => ctx.roundRect(-205, -365, 410, 730, 34), '#7fb4ee', 11);
  const gold = feelingOf(plan) === 'happy' || /milyon|million|panalo|jackpot/i.test(plan.say);
  const g = ctx.createLinearGradient(0, -340, 0, 340);
  if (gold) { g.addColorStop(0, '#fff3b0'); g.addColorStop(0.45, '#ffd23b'); g.addColorStop(1, '#e4541c'); } else { g.addColorStop(0, '#29b6f2'); g.addColorStop(1, '#1477c9'); }
  shape(ctx, () => ctx.roundRect(-178, -338, 356, 676, 14), g, 6);
  ctx.fillStyle = 'rgba(8,30,80,.5)'; ctx.fillRect(-175, -335, 350, 36);
  words(ctx, gold ? 'PANALO!' : 'BALANSE MO', 0, -218, 50, gold ? '#b3271a' : '#fff', 310);
  shape(ctx, () => ctx.roundRect(-150, -168, 300, 190, 12), '#fff', 6);
  words(ctx, `₱${amount}`, 0, -46 + sin(t * 9) * (gold ? 4 : 0), 74, gold ? '#d2401b' : '#1653c0', 270);
  if (item && pictureOf(item)) inked(ctx, item, 0, 150, 190, sin(t * 2) * 0.05); else for (let i = 0; i < 4; i++) shape(ctx, () => ctx.roundRect(-150 + i * 78, 80, 64, 64, 10), '#fff', 5);
  ctx.fillStyle = 'rgba(255,255,255,.2)'; ctx.beginPath(); ctx.moveTo(-178, -338); ctx.lineTo(-20, -338); ctx.lineTo(-178, 120); ctx.fill();
  if (gold) for (let i = 0; i < 14; i++) { const p = (t * 0.9 + chance(i)) % 1; oval(ctx, (chance(i + 20) - 0.5) * 560, -420 + p * 900, 20, 20 * abs(cos(t * 6 + i)) + 3, '#ffd23b', 5); }
}
function note(ctx, amount, t, age) { // a paper with a red ring around the number
  shape(ctx, () => { ctx.moveTo(-230, -240); ctx.lineTo(236, -262); ctx.lineTo(246, 236); ctx.lineTo(-222, 250); ctx.closePath(); }, '#fdf3b4', 9);
  for (let i = 0; i < 6; i++) line(ctx, [[-180, -170 + i * 70], [190, -180 + i * 70]], 4, 'rgba(60,60,110,.28)');
  words(ctx, `₱${amount}`, 4, 44, 112, INK, 380, 'Permanent Marker');
  const p = ease((age - 0.25) / 0.5);
  if (p > 0) { Object.assign(ctx, { strokeStyle: '#d8232c', lineWidth: 13, lineCap: 'round' }); ctx.beginPath(); ctx.ellipse(4, 8, 214, 108, -0.06, -2.4, -2.4 + p * 6.6); ctx.stroke(); const a = -2.4 + p * 6.6; ctx.save(); ctx.translate(4 + cos(a) * 214, 8 + sin(a) * 108); ctx.rotate(0.75); shape(ctx, () => ctx.roundRect(-14, -8, 28, 190, 10), '#26232e', 7); shape(ctx, () => ctx.rect(-14, 120, 28, 62), '#d8232c', 6); ctx.restore(); }
}

/* ---------- a shot ---------- */

// A place that only the 3D world has is taken from there, so that the cartoon plays where the story plays.
export async function readyKomiks(plan) {
  if (plan.spot && (plan.spot !== plan.at || ((plan.person?.look || plan.engine) && !['plain', 'sky', 'space'].includes(plan.spot))) && plan.back3d === undefined) { const { spotPicture } = await import('./bloke.js'); plan.back3d = null; try { plan.back3d = await spotPicture(plan, 864, 1536); plan.back3dWide = await spotPicture(plan, 1536, 864); } catch (error) { console.warn('No place in 3D', error); } }
  await bring([keyOf('📱'), keyOf('💵')].filter(Boolean)); return plan;
}
// A person under the light of the style engine: the shadow side takes the colour of the air, and light from behind runs along the edge. Only the person, never the place.
let sheet = null; let mask = null;
const page = (c, w, h) => { const one = c || document.createElement('canvas').getContext('2d'); if (one.canvas.width !== w || one.canvas.height !== h) Object.assign(one.canvas, { width: w, height: h }); else { one.setTransform(1, 0, 0, 1, 0, 0); one.clearRect(0, 0, w, h); } return one; };
export { litBy as underLight, person as drawPerson };
function litBy(ctx, w, h, { body, rim, sun }, unit, draw) {
  sheet = page(sheet, w, h); sheet.setTransform(ctx.getTransform()); sheet.save(); draw(sheet); sheet.restore(); sheet.setTransform(1, 0, 0, 1, 0, 0);
  const from = sun[2][0] > 0 ? 1 : -1; const g = sheet.createLinearGradient(from > 0 ? w : 0, 0, from > 0 ? 0 : w, h * 0.7); g.addColorStop(0.15, body[0]); g.addColorStop(1, body[1]);
  const shape_ = (fill) => { mask = page(mask, w, h); mask.globalCompositeOperation = 'source-over'; mask.drawImage(sheet.canvas, 0, 0); if (fill) { mask.globalCompositeOperation = 'source-in'; mask.fillStyle = fill; mask.fillRect(0, 0, w, h); } };
  shape_(''); mask.globalCompositeOperation = 'destination-out'; mask.drawImage(sheet.canvas, from * 5 * unit, 3 * unit); mask.globalCompositeOperation = 'source-in'; mask.fillStyle = rim[0]; mask.fillRect(0, 0, w, h);
  sheet.globalAlpha = min(1, 0.3 + rim[1] * 0.2); sheet.drawImage(mask.canvas, 0, 0);
  shape_(g); sheet.globalCompositeOperation = 'multiply'; sheet.globalAlpha = body[2]; sheet.drawImage(mask.canvas, 0, 0); sheet.globalAlpha = 1; sheet.globalCompositeOperation = 'source-over'; mask.globalCompositeOperation = 'source-over'; // its own shape, so nothing beside it is touched
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(sheet.canvas, 0, 0); ctx.restore();
}
export function drawKomiks(ctx, w, h, t, part, plan) {
  const seconds = part > 0.001 ? t / part : 5;
  plan.shots ??= {};
  const shots = (plan.shots[Math.round(seconds * 20)] ??= shotsOf(plan, seconds));
  const shot = shots.findLast((s) => t >= s.from - 1e-6) || shots[0];
  const age = t - shot.from;
  const run = age / max(0.3, shot.to - shot.from);
  const { n } = shot; const kind = plan.angle && shot.kind !== 'insert' ? viewFor(plan.angle, shot.kind) : shot.kind;
  const side = n % 2 ? -1 : 1;
  const feel = feelingOf(plan);
  const u = min(w, h * 0.7) / 720;
  const upright = h > w;
  ctx.save();
  // The camera: a slow push with a little roll.
  const push = 1 + (kind === 'wide' ? 0.05 : 0.085) * ease(run * 0.5 + 0.02 + run * 0.4);
  ctx.translate(w / 2, h / 2);
  ctx.rotate(side * (kind === 'insert' ? 0.03 : 0.012) * (1 - run * 0.6));
  ctx.scale(push, push);
  ctx.translate(-w / 2 + side * run * w * 0.012, -h / 2);
  ctx.drawImage(behind(plan, w, h, kind, side), -w * EDGE - side * max(-1, min(1, TRAVELS[plan.act] ? (run - 0.5) * 2 : 0)) * w * EDGE * 0.85, -h * EDGE);
  const p = plan.person;
  const seed = plan.seed || 0;
  const alone = plan.act !== 'together';
  const item = plan.items?.find((k) => pictureOf(k)) || '';
  const act = plan.act === 'view' ? 'point' : plan.act; const does = flat(act, 9); const lies = Boolean(does?.lie); const goes = TRAVELS[act] ? (run - 0.5) * min(1.5, shot.to - shot.from) * TRAVELS[act] : 0; // who goes somewhere crosses the picture
  const lit = (draw) => (plan.engine ? litBy(ctx, w, h, plan.engine, u, draw) : draw(ctx));
  if (lies && kind !== 'insert' && kind !== 'wide') { // somebody who lies fills the width, not the height
    const s = u * (kind === 'face' ? 1.9 : 1.12); lit((c) => person(c, p, { x: w * (kind === 'face' ? 0.5 + side * 0.4 : 0.52), y: h * (upright ? (kind === 'face' ? 0.72 : 0.68) : 0.94), s, flip: side < 0, act, feel, seed }, t));
  } else if (kind === 'wide') {
    const floor = h * (upright ? 0.74 : 0.86);
    const s = u * (upright ? 1.12 : 1);
    if (item) inked(ctx, item, w * (side > 0 ? 0.76 : 0.24), floor - 120 * s, 260 * s);
    for (const [i, k] of (plan.items || []).filter((x) => x !== item && pictureOf(x)).slice(0, 2).entries()) inked(ctx, k, w * (side > 0 ? [0.9, 0.58][i] : [0.1, 0.42][i]), floor + [30, 64][i] * s, 150 * s, [0.1, -0.08][i]);
    if (!alone) lit((c) => person(c, plan.other, { x: w * (side > 0 ? 0.7 : 0.3), y: floor + 6 * s, s, flip: side > 0, act: 'talk', feel, talks: Math.floor(t * 0.8) % 2 === 1, seed: seed + 1 }, t + 1));
    lit((c) => person(c, p, { x: w * (lies ? 0.5 : (side > 0 ? 0.33 : 0.67) + side * goes * 0.2), y: floor, s, flip: side < 0, act, feel, seed }, t));
  } else if (kind === 'mid') {
    const s = u * 1.62;
    lit((c) => person(c, p, { x: w * (0.5 - side * (does?.table || act === 'knock' || act === 'sweep' || act === 'dig' ? 0.2 : 0.05) + side * goes * 0.09), y: h * (upright ? (does ? 0.86 : 0.93) : 1.3), s: does ? s * 0.88 : s, flip: side < 0, act, feel, seed, hold: act === 'hold' ? item : '' }, t));
    // Something dark and near at the edge gives depth.
    const near = kept(['near', w, h].join('|'), w * 0.6, h * 0.5, (c) => { c.filter = `blur(${7 * u}px)`; c.fillStyle = 'rgba(17,16,34,.82)'; c.beginPath(); c.ellipse(w * 0.3, h * 0.25, w * 0.2, h * 0.2, 0.3, 0, 7); c.fill(); });
    if (!plan.engine) ctx.drawImage(near, (side > 0 ? w * 1.03 : -w * 0.03) - w * 0.3, h * 0.75);
  } else if (kind === 'face') {
    ctx.save();
    ctx.translate(w * (0.5 - side * 0.02), h * (upright ? 0.4 : 0.48) + sin(t * 2.4) * 3 * u);
    const s = u * (feel === 'shock' ? 3.25 : 2.75);
    ctx.scale(side < 0 ? -s : s, s);
    if (p.look) lit((c) => cast().bust(c, p, feel, t)); else {
    shape(ctx, () => { ctx.moveTo(-54, 84); ctx.quadraticCurveTo(0, 66, 54, 84); ctx.quadraticCurveTo(78, 170, 74, 330); ctx.lineTo(-74, 330); ctx.quadraticCurveTo(-78, 170, -54, 84); }, p.top === '#ffffff' ? '#e9e6ee' : p.top || '#1f9f7a', 9);
    ctx.fillStyle = 'rgba(14,18,60,.28)'; ctx.beginPath(); ctx.moveTo(-50, 90); ctx.lineTo(-22, 84); ctx.quadraticCurveTo(-40, 180, -30, 330); ctx.lineTo(-70, 330); ctx.quadraticCurveTo(-74, 170, -50, 90); ctx.fill();
    for (const k of [-1, 1]) line(ctx, [[k * 58, 108], [k * 112, 180], [k * 96, 330]], 15);
    headOf(ctx, p, feel, t, true, seed);
    }
    ctx.restore();
  } else {
    // A table under what is shown, then the thing itself, tilted and from close by.
    const amount = amountIn(plan.say || '');
    ctx.fillStyle = 'rgba(16,14,34,.34)'; ctx.fillRect(-w, -h, w * 3, h * 3);
    ctx.save();
    ctx.translate(w / 2, h * (upright ? 0.42 : 0.5));
    const came = 1.12 - 0.12 * ease(age / 0.16); // it lands
    ctx.rotate(side * -0.07);
    ctx.scale(u * came, u * came);
    if (amount && /\b(phone|cellphone|gcash|app|online|bangko|bank|load|panalo|nanalo|milyon|screen|balance|balanse)\b/i.test(plan.say)) { ctx.scale(1.02, 1.02); screen(ctx, plan, amount, item, t); } else if (amount) { ctx.scale(1.12, 1.12); note(ctx, amount, t, age); } else {
      const glow = ctx.createRadialGradient(0, 0, 40, 0, 0, 420); glow.addColorStop(0, 'rgba(255,240,190,.62)'); glow.addColorStop(1, 'rgba(255,240,190,0)');
      ctx.fillStyle = glow; ctx.fillRect(-460, -460, 920, 920);
      ctx.fillStyle = 'rgba(12,10,30,.4)'; ctx.beginPath(); ctx.ellipse(-16, 226, 220, 34, 0, 0, 7); ctx.fill();
      inked(ctx, item, 0, 0, 500, sin(t * 1.6) * 0.02);
      const more = plan.items?.filter((k) => k !== item && pictureOf(k)).slice(0, 1) || [];
      for (const k of more) inked(ctx, k, 210, 250, 190, 0.1);
    }
    ctx.restore();
  }
  ctx.restore();
  if (!plan.engine) ctx.drawImage(lightOf(w, h, side, plan.time === 'night'), 0, 0);
}

// The head and shoulders of the person of this cartoon on an empty sheet, for a thumbnail. Returns { canvas, head: [x, y], wide }.
export function komiksFace(plan, size = 1100) {
  const canvas = Object.assign(document.createElement('canvas'), { width: size, height: Math.round(size * 1.25) }); const ctx = canvas.getContext('2d'); const k = size / 330; const p = plan.person; const feel = { surprised: 'shock', cheer: 'happy', sad: 'sad' }[plan.act] || 'shock'; const y = size * 0.43;
  ctx.translate(size / 2, y); ctx.scale(k, k); if (p.look) { cast().bust(ctx, p, feel, 0.4, 92); return { canvas, head: [size / 2, y], wide: 164 * k }; } const top = p.top === '#ffffff' ? '#e9e6ee' : p.top || '#1f9f7a';
  shape(ctx, () => { ctx.moveTo(-54, 84); ctx.quadraticCurveTo(0, 66, 54, 84); ctx.quadraticCurveTo(108, 130, 118, 330); ctx.lineTo(-118, 330); ctx.quadraticCurveTo(-108, 130, -54, 84); }, top, 9);
  ctx.fillStyle = 'rgba(14,18,60,.28)'; ctx.beginPath(); ctx.moveTo(-50, 90); ctx.lineTo(-22, 84); ctx.quadraticCurveTo(-52, 180, -46, 330); ctx.lineTo(-114, 330); ctx.quadraticCurveTo(-104, 140, -50, 90); ctx.fill();
  headOf(ctx, p, feel, 0.4, true, plan.seed || 0); return { canvas, head: [size / 2, y], wide: 164 * k };
}
