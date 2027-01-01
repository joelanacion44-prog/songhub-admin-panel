// The stick people of the paper world: round white heads, thick black arms and legs, and one strong colour that tells who they are. They do the same things as the others (doings.js).
// The measure is that of komiks-cast.js: feet at 0, hips at -118, shoulders at -222, the head around -334; the face looks to +x.
import { flat } from './doings.js';
import { createThings } from './doings-2d.js';
const { sin, cos, abs, max } = Math; const INK = '#15131c'; const SHEET = '#fffdf8';
const TINT = { red: '#e5352f', orange: '#f07a1c', yellow: '#f5b301', green: '#16a765', teal: '#0fa3ae', blue: '#2b6bf0', navy: '#2b4aa8', purple: '#8246e0', pink: '#ee5598', brown: '#a8622e', white: '#e5352f', grey: '#5b6bd0', black: '#e5352f' };
const LONG = new Set(['woman', 'girl', 'grandmother', 'teacher']);
const line = (c, pts, w, color = INK) => { Object.assign(c, { strokeStyle: color, lineWidth: w, lineCap: 'round', lineJoin: 'round' }); c.beginPath(); c.moveTo(...pts[0]); if (pts.length === 3) c.quadraticCurveTo(...pts[1], ...pts[2]); else for (const p of pts.slice(1)) c.lineTo(...p); c.stroke(); };
const shape = (c, draw, color, w = 9) => { c.beginPath(); draw(); if (color) { c.fillStyle = color; c.fill(); } if (w) { Object.assign(c, { strokeStyle: INK, lineWidth: w, lineJoin: 'round' }); c.stroke(); } };
const oval = (c, x, y, rx, ry, color, w = 9, turn = 0) => shape(c, () => c.ellipse(x, y, rx, ry, turn, 0, 7), color, w);
const things = createThings({ line, shape, oval });
const limb = (c, a, b, d) => line(c, [a, [b[0] * 1.5 - (a[0] + d[0]) * 0.25, b[1] * 1.5 - (a[1] + d[1]) * 0.25], d], 17);

function hair(c, l, back) {
  const grey = ['grey', 'white'].includes(l.hair_colour); const color = grey ? '#b9b6c4' : INK; const kind = l.hair || 'short'; if (kind === 'bald') { if (!back && grey) for (const s of [-1, 1]) oval(c, s * 82, 4, 17, 30, color, 5); return; }
  if (back) { const low = { long: 118, wavy: 110, bob: 62 }[kind]; if (low) shape(c, () => { c.moveTo(-84, -40); c.quadraticCurveTo(-104, low * 0.6, -84, low); c.lineTo(66, low); c.quadraticCurveTo(100, low * 0.4, 84, -40); }, color, 6); if (kind === 'ponytail') line(c, [[-66, -50], [-132, -30], [-112, 66]], 30, color); if (kind === 'pigtails') for (const s of [-1, 1]) line(c, [[s * 78, -20], [s * 122, 6], [s * 108, 74]], 28, color); if (kind === 'bun') oval(c, -10, -104, 34, 30, color, 0); return; }
  if (kind === 'spiky') { for (const [x, y, tx, ty] of [[-62, -56, -104, -100], [-34, -74, -56, -132], [0, -80, 0, -146], [34, -74, 58, -132], [62, -56, 104, -98]]) shape(c, () => { c.moveTo(x - 20, y + 12); c.lineTo(tx, ty); c.lineTo(x + 20, y + 12); }, color, 4); }
  if (kind === 'curly') { for (let i = 0; i < 9; i++) { const a = Math.PI * (1.02 + i * 0.12); oval(c, cos(a) * 82, sin(a) * 80 - 4, 28, 28, color, 0); } }
  else shape(c, () => { c.moveTo(-86, -10); c.bezierCurveTo(-94, -112, 90, -116, 86, -18); if (kind === 'side') { c.quadraticCurveTo(60, -66, -20, -54); c.quadraticCurveTo(-66, -46, -86, -10); } else { c.quadraticCurveTo(48, -62, 0, -58); c.quadraticCurveTo(-54, -58, -86, -10); } }, color, 5);
}
function face(c, p, feel, t, talks, tint) {
  const l = p.look || {}; const blink = t % 3.1 > 2.97 && feel !== 'shock'; const look = sin(t * 0.8) * 3;
  for (const [x, s] of [[-14, -1], [44, 1]]) {
    if (feel === 'happy' || blink) line(c, feel === 'happy' ? [[x - 13, 10], [x, -14], [x + 13, 10]] : [[x - 12, 4], [x + 12, 4]], 9);
    else if (feel === 'shock') { oval(c, x, 2, 23, 28, '#fff', 7); oval(c, x + 2 + sin(t * 30), 3, 7, 8, INK, 0); } else { oval(c, x + look, 4, 9, feel === 'angry' ? 11 : 15, INK, 0); oval(c, x + look + 3, -2, 3, 4, '#fff', 0); }
    const lift = { fear: s * 13, sad: s * 11, angry: -s * 13, doubt: s > 0 ? -10 : 4 }[feel] || 0; const y = feel === 'shock' ? -46 : -30; line(c, [[x - 17, y - lift], [x + 17, y + lift]], 8);
  }
  const open = p.mouth !== undefined ? (talks ? p.mouth : 0) : talks ? max(0, sin(t * 9.4) * 0.6 + sin(t * 14.3) * 0.4) : 0;
  if (feel === 'shock' || open > 0.12) { oval(c, 17, 48, 12 + open * 5, feel === 'shock' && open < 0.3 ? 17 : 6 + open * 17, '#8e1f2c', 7); } else if (['sad', 'angry', 'fear'].includes(feel)) line(c, [[-4, 54], [16, 40], [38, 54]], 8); else if (feel === 'doubt') line(c, [[0, 48], [36, 43]], 8); else line(c, [[-6, 46], [16, feel === 'happy' ? 76 : 62], [40, 46]], 8);
  if (feel === 'sad') { const d = (t * 0.8) % 1; c.globalAlpha = 1 - d * 0.5; oval(c, 58, 26 + d * 52, 8, 12, '#4fb4f2', 4); c.globalAlpha = 1; }
  const w = l.wear || []; if (w.includes('glasses')) { for (const x of [-14, 44]) oval(c, x, 3, 28, 27, 'rgba(160,210,255,.22)', 7); line(c, [[-42, 0], [-80, -8]], 7); }
  if (w.includes('beard')) shape(c, () => { c.moveTo(-60, 46); c.quadraticCurveTo(14, 26, 78, 42); c.quadraticCurveTo(50, 116, 4, 112); c.quadraticCurveTo(-50, 104, -60, 46); }, '#2a2733', 5); if (w.includes('moustache')) { const m = [[-16, 40], [16, 22], [48, 40]]; line(c, m, 19); if (['grey', 'white'].includes(l.hair_colour)) line(c, m, 11, '#c9c6d2'); }
  if (w.includes('eyepatch')) { oval(c, 44, 3, 22, 24, INK, 0); line(c, [[-70, -44], [80, 4]], 7); }
  if (w.includes('cap')) { shape(c, () => { c.moveTo(-86, -30); c.bezierCurveTo(-84, -122, 84, -122, 84, -34); c.closePath(); }, tint, 9); shape(c, () => c.roundRect(20, -46, 116, 20, 10), tint, 8); }
  if (w.includes('straw_hat')) { shape(c, () => { c.moveTo(-140, -34); c.quadraticCurveTo(0, -160, 146, -34); c.closePath(); }, '#efcf7a', 9); } if (w.includes('crown')) shape(c, () => { c.moveTo(-62, -58); c.lineTo(-72, -128); c.lineTo(-30, -96); c.lineTo(2, -142); c.lineTo(34, -96); c.lineTo(76, -128); c.lineTo(64, -58); c.closePath(); }, '#f5b301', 8);
  if (w.includes('bow')) { for (const s of [-1, 1]) shape(c, () => { c.moveTo(46, -86); c.lineTo(46 + s * 42, -112); c.lineTo(46 + s * 42, -62); c.closePath(); }, tint, 7); oval(c, 46, -86, 10, 10, tint, 6); }
}
export function drawStickman(c, p, { flip = false, act = 'talk', feel = 'plain', talks = false, seed = 0 }, t) {
  const child = ['boy', 'girl', 'student'].includes(p.who); const k = child ? 0.77 : 1; const l = p.look || {}; const tint = TINT[l.colour] || TINT.red; const skirt = (LONG.has(p.who) || Boolean(l.she)); const does = p.does || flat(act, t, seed, talks); if (does && ['cry', 'sleep', 'pray'].includes(act)) talks = false;
  const sway = sin(t * 2.1 + seed) * 3; const hop = does ? does.hop : act === 'cheer' ? abs(sin(t * 7)) * 26 : 0; const low = does?.low || 0;
  c.save(); c.fillStyle = 'rgba(20,20,50,.28)'; c.beginPath(); c.ellipse(0, 4, max(36, 84 - hop * 0.5 + (does?.lie || 0) * 170) * k, 14 * k, 0, 0, 7); c.fill(); c.scale(flip ? -k : k, k); if (does) things.behind(c, act, does);
  c.save(); if (does?.lie) { c.translate(130 * does.lie, (act === 'sleep' ? -160 : -104) * does.lie); c.rotate(-Math.PI / 2 * does.lie); } c.translate(0, -hop);
  const legs = does ? does.legs : [[[-20, -66], [-28, -12]], [[20, -66], [28, -12]]]; legs.forEach(([knee, foot], i) => { limb(c, [i ? 9 : -9, -118 + low], knee, foot); line(c, [foot, [foot[0] + 20, foot[1] + 3]], 17); });
  c.save(); if (does) { c.translate(0, low - 118); c.rotate(does.lean); c.translate(0, 118); }
  const arms = does ? does.arms : { cheer: [[-96, -250], [-118, -366 + sin(t * 9) * 14], [96, -250], [118, -366 + cos(t * 9) * 14]], think: [[-60, -176], [6, -158], [84, -176], [40, -256]], surprised: [[-100, -200], [-88, -296], [100, -200], [92, -296]], sad: [[-56, -170], [-50, -112], [54, -170], [48, -112]], point: [[-62, -172], [-50, -124], [86, -236], [156, -268 + sin(t * 5) * 6]], hold: [[-60, -168], [26, -186], [78, -180], [90, -232 + sway]], work: [[-60, -170], [30 + sin(t * 8) * 12, -172], [78, -178], [84 + sin(t * 8) * 14, -172]] }[act] || [[-66, -174], [-54, -122], [84, -190], [108 + sin(t * 4.3) * 12, -236 + cos(t * 4.3) * 14]];
  const [e1, h1, e2, h2] = arms; const neck = [0, -232];
  if (!p.away) { c.save(); c.translate(sway * 0.6, -334); c.rotate(does?.nod || 0); hair(c, l, true); c.restore(); }
  limb(c, neck, e1, h1); oval(c, ...h1, 12, 12, INK, 0); line(c, [[0, -118], [0, -246]], 21);
  // the one strong colour: a skirt or a cape and a scarf that move a little behind
  const go = act === 'run' ? 1 : act === 'walk' ? 0.55 : 0.18; const wave = sin(t * (6 + go * 7)) * 12;
  if (skirt) shape(c, () => { c.moveTo(-12, -190); c.lineTo(12, -190); c.quadraticCurveTo(34, -150, 58 + sway, -88 + low * 0.3); c.quadraticCurveTo(0, -70 + low * 0.3, -58 + sway, -88 + low * 0.3); c.quadraticCurveTo(-34, -150, -12, -190); }, tint, 8);
  shape(c, () => { c.moveTo(-10, -246); c.quadraticCurveTo(-60 - go * 60, -238 + wave, -74 - go * 92, -196 + wave * 1.6 + (1 - go) * 34); c.lineTo(-52 - go * 84, -176 + wave * 1.4 + (1 - go) * 34); c.quadraticCurveTo(-40, -212 + wave * 0.6, 4, -222); c.closePath(); }, tint, 8); shape(c, () => c.roundRect(-32, -254, 66, 28, 14), tint, 8);
  c.save(); c.translate(sway * 0.6, -334 + sin(t * 2.6) * 2); c.rotate((does ? does.nod : feel === 'sad' ? 0.1 : 0) + sin(t * 1.7 + seed) * 0.025); oval(c, 0, 0, 86, 84, SHEET, 12);
  if (p.away) { hair(c, l, true); if (l.hair === 'bald' && ['grey', 'white'].includes(l.hair_colour)) shape(c, () => { c.moveTo(-84, 8); c.quadraticCurveTo(0, 34, 84, 8); c.quadraticCurveTo(70, 66, 0, 70); c.quadraticCurveTo(-70, 66, -84, 8); }, '#b9b6c4', 5); if (l.hair !== 'bald') oval(c, 0, -14, 84, 72, ['grey', 'white'].includes(l.hair_colour) ? '#b9b6c4' : INK, 0); } else { hair(c, l, false); face(c, p, does?.shut ? 'plain' : feel, does?.shut ? 3.05 : t, talks || act === 'laugh', tint); } c.restore();
  if (does && ['read', 'carry'].includes(act)) things.held(c, act, does, h2, h1); limb(c, neck, e2, h2); if (does && !['read', 'carry'].includes(act)) things.held(c, act, does, h2, h1); oval(c, ...h2, 12, 12, INK, 0); if (p.palm) p.palm(c.getTransform().transformPoint({ x: h2[0], y: h2[1] }));
  c.restore(); c.restore(); if (does) things.before(c, act, does, t); c.restore();
}
