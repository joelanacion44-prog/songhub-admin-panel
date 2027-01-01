// The people of "Cinematic block": figures as in an animated film. Round heads with real eyes, lids and brows, elbows, knees and hands, and the hair, clothes and things that were chosen for the character.
// Feet at 0, hips at 1, neck at 2.16, eyes at 2.6: the same as the people of the block world, so that its cameras fit.
import { Kit, T, board, chance, isToy } from './bloke-kit.js';
import { busy } from './doings-3d.js';
import { feelAt, springAt } from './acting.js';
import { swinging } from './gestures.js';

const { sin, cos, abs, min, max, PI, floor } = Math;
const DARK = '#241c2e';
const mixed = (a, b, k) => `#${new T.Color(a).lerp(new T.Color(b), k).getHexString()}`;

/* ---------- shapes ---------- */

// Between a box and a ball. sharp: 1 is a ball, 0.3 almost a box. taper: how much narrower the top is.
function soft(w, h, d, { sharp = 0.6, taper = 0, fine = 1 } = {}) {
  const g = new T.SphereGeometry(1, fine > 1 ? 52 : 32, fine > 1 ? 36 : 22); const p = g.attributes.position; const to = (v) => Math.sign(v) * abs(v) ** sharp;
  for (let i = 0; i < p.count; i++) { const [x, y, z] = [to(p.getX(i)), to(p.getY(i)), to(p.getZ(i))]; const k = 1 - taper * (y + 1) * 0.5; p.setXYZ(i, (x * w * k) / 2, (y * h) / 2, (z * d * k) / 2); }
  g.computeVertexNormals(); return seamless(g);
}
// The two edges of a ball meet at the back, and all corners at its poles are one: they share their direction.
function seamless(g) {
  const [p, n] = [g.attributes.position, g.attributes.normal]; const sums = new Map(); const key = (i) => `${Math.round(p.getX(i) * 2e3)},${Math.round(p.getY(i) * 2e3)},${Math.round(p.getZ(i) * 2e3)}`;
  for (let i = 0; i < p.count; i++) { const k = key(i); const s = sums.get(k) || [0, 0, 0]; s[0] += n.getX(i); s[1] += n.getY(i); s[2] += n.getZ(i); sums.set(k, s); }
  for (let i = 0; i < p.count; i++) { const s = sums.get(key(i)); const l = Math.hypot(...s) || 1; n.setXYZ(i, s[0] / l, s[1] / l, s[2] / l); }
  return g;
}
const put = (k, g, x, y, z, color, more = {}) => k.add(g, { at: [x, y, z], color, ink: false, ...more });
const blob = (k, x, y, z, w, h, d, color, { turn, skin, tile, ...more } = {}) => { const g = soft(w, h, d, more); if (skin) { const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * tile[0], uv.getY(i) * tile[1]); } return put(k, g, x, y, z, color, { turn, skin }); };
// A limb from the joint downwards.
const limb = (k, r, long, color, r2 = r) => { const g = new T.CapsuleGeometry(1, long / r, 10, 24); const p = g.attributes.position; const half = long / r / 2 + 1; for (let i = 0; i < p.count; i++) { const s = r2 + (r - r2) * ((p.getY(i) / half + 1) / 2); p.setXYZ(i, p.getX(i) * s, p.getY(i) * r, p.getZ(i) * s); } g.computeVertexNormals(); return put(k, seamless(g), 0, -long / 2, 0, color); };
const made = (build) => { const k = new Kit(); build(k); return k.done(); };
const at = (parent, x, y, z, build) => { const g = new T.Group(); g.position.set(x, y, z); if (build) g.add(made(build)); parent.add(g); return g; };

/* ---------- the mouth, on a sheet of four openings ---------- */

const CELL = 256;
const mouths = (feel, skin, girl) => (c) => {
  const lip = isToy() ? mixed(skin, '#8a2f3a', girl ? 0.7 : 0.45) : mixed(skin, girl ? '#7a1830' : '#571420', 0.74); // seen on every skin
  for (let i = 0; i < 4; i++) {
    c.save(); c.translate(i * CELL + 128, 118); Object.assign(c, { lineCap: 'round', lineJoin: 'round', strokeStyle: lip, lineWidth: isToy() ? 9 : 11 });
    for (const s of [-1, 1]) { const g = c.createRadialGradient(s * 88, -22, 2, s * 88, -22, 36); g.addColorStop(0, `rgba(240,92,92,${girl ? 0.42 : 0.24})`); g.addColorStop(1, 'rgba(240,92,92,0)'); c.fillStyle = g; c.fillRect(s * 88 - 38, -60, 76, 76); }
    const o = [0, 12, 26, 42][i]; const w = { happy: 48, shock: 25, sad: 32, angry: 34 }[feel] || 32;
    if (!o) { c.beginPath(); if (feel === 'happy') { c.moveTo(-w, -6); c.quadraticCurveTo(0, 42, w, -6); } else if (feel === 'fear') { c.moveTo(-w * 0.75, 16); c.quadraticCurveTo(0, -2, w * 0.75, 16); } else if (feel === 'sad') { c.moveTo(-w, 22); c.quadraticCurveTo(0, -8, w, 22); } else if (feel === 'angry') { c.moveTo(-w, 10); c.lineTo(w, 6); } else if (feel === 'plain' && !isToy()) { c.moveTo(-w * 1.05, 0); c.quadraticCurveTo(0, 27, w * 1.05, -2); } else { c.moveTo(-w * 0.8, 6); c.quadraticCurveTo(0, 16, w * 0.9, 2); } c.stroke(); c.restore(); continue; }
    c.beginPath(); if (feel === 'happy') { c.moveTo(-w, -8); c.quadraticCurveTo(0, 4, w, -8); c.quadraticCurveTo(w * 0.75, o * 1.5 + 6, 0, o * 1.5 + 6); c.quadraticCurveTo(-w * 0.75, o * 1.5 + 6, -w, -8); } else if (feel === 'sad') { c.moveTo(-w, o * 0.9 + 4); c.quadraticCurveTo(-w * 0.6, -14, 0, -14); c.quadraticCurveTo(w * 0.6, -14, w, o * 0.9 + 4); c.quadraticCurveTo(0, o * 0.7, -w, o * 0.9 + 4); } else c.ellipse(0, 8, w * (feel === 'shock' ? 1 : 0.9), o * (feel === 'shock' ? 1 : 0.72), 0, 0, 7);
    c.closePath(); const inside = new Path2D(); inside.rect(-120, -120, 240, 240); c.fillStyle = '#5a1424'; c.fill(); c.stroke(); c.save(); c.clip(); c.fillStyle = '#fffaf2'; c.beginPath(); c.roundRect(-w * 0.8, -40, w * 1.6, feel === 'happy' ? 46 : 32, 8); c.fill(); c.fillStyle = '#e4606e'; c.beginPath(); c.ellipse(0, o * 1.35 + 14, w * 0.7, o * 0.62, 0, 0, 7); c.fill(); c.restore(); c.restore();
  }
};

/* ---------- hair ---------- */

// The upper part of a head, a little larger than it: the hair that lies on it. low: how far it comes down, tilt: how far the front is lifted.
function shell(w, h, d, low, tilt) {
  const g = new T.SphereGeometry(1, 40, 18, 0, PI * 2, 0, PI * low); const p = g.attributes.position; const to = (v) => Math.sign(v) * abs(v) ** 0.66;
  for (let i = 0; i < p.count; i++) p.setXYZ(i, (to(p.getX(i)) * w) / 2, (to(p.getY(i)) * h) / 2, (to(p.getZ(i)) * d) / 2);
  g.computeVertexNormals(); seamless(g); g.rotateX(-tilt); return g;
}
// loose: where the hair goes that hangs down and swings.
function hairOn(k, cut, hair, girl, loose = k) {
  const Y = 0.5; const light = mixed(hair, '#ffffff', isToy() ? 0.025 : 0.05);
  if (cut === 'bald') { for (const s of [-1, 1]) blob(k, s * 0.5, 0.42, -0.16, 0.16, 0.34, 0.42, hair); blob(k, 0, 0.38, -0.44, 0.86, 0.32, 0.2, hair); return; }
  put(k, shell(1.17, 1.14, 1.13, 0.485, 0.36), 0, Y + 0.03, -0.02, hair); blob(k, 0, 0.44, -0.4, 1, 0.6, 0.34, hair, { sharp: 0.66 });
  // Locks over the forehead, each lying a little on the next one.
  const locks = { side: [[-0.34, 0.86, 0.36, 0.5, -0.5], [-0.05, 0.9, 0.42, 0.56, -0.42], [0.27, 0.93, 0.36, 0.4, -0.3]], bob: [[-0.3, 0.8, 0.4, 0.34, 0.1], [0, 0.8, 0.45, 0.36, 0], [0.3, 0.8, 0.4, 0.34, -0.1]], short: [[-0.26, 0.9, 0.4, 0.3, 0.25], [0.02, 0.93, 0.45, 0.3, 0], [0.28, 0.9, 0.4, 0.3, -0.25]] }[cut] || (girl ? [[-0.3, 0.87, 0.38, 0.52, 0.62], [0.12, 0.91, 0.4, 0.56, -0.5], [0.36, 0.84, 0.33, 0.44, -0.8]] : [[-0.2, 0.9, 0.42, 0.42, 0.3], [0.18, 0.91, 0.42, 0.42, -0.3]]);
  if (!['spiky', 'curly'].includes(cut)) locks.forEach(([x, y, z, w, turn], i) => blob(k, x, y + 0.06, z - 0.02, w, 0.22, 0.2, i % 2 ? light : hair, { turn: [0.35, x * 0.7, turn], sharp: 0.85 }));
  if (cut === 'spiky') for (let i = 0; i < 17; i++) { const a = i * 2.39996; const r = Math.sqrt((i + 0.5) / 17); const [x, z] = [cos(a) * r * 0.5, sin(a) * r * 0.46]; put(k, new T.ConeGeometry(0.15, 0.42, 9), x, 1.08 - r * r * 0.24, z, i % 3 ? hair : light, { turn: [z * 1.7 + 0.15, 0, -x * 1.7] }); }
  if (cut === 'curly') for (let i = 0; i < 40; i++) { const a = i * 2.39996; const y = 1 - (i / 40) * 1.12; const r = Math.sqrt(max(0, 1 - y * y)); const z = sin(a) * r; if (z > 0.45 && y < 0.55) continue; put(k, new T.IcosahedronGeometry(0.17 + chance(i) * 0.05, 2), cos(a) * r * 0.6, Y + 0.08 + y * 0.6, z * 0.56 - 0.03, i % 3 ? hair : light); }
  const down = (low, wide) => { blob(loose, 0, (0.9 + low) / 2, -0.4, 1.08, 0.9 - low, 0.36, hair, { sharp: 0.62 }); for (const s of [-1, 1]) blob(loose, s * 0.51, (0.84 + low) / 2, -0.1, wide, 0.84 - low, 0.46, s > 0 ? light : hair, { sharp: 0.7 }); };
  if (cut === 'bob') down(-0.04, 0.24);
  if (cut === 'long') down(-0.52, 0.22);
  if (cut === 'wavy') { down(-0.2, 0.22); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) put(loose, new T.SphereGeometry(0.17 - i * 0.012, 14, 10), s * (0.52 + (i % 2) * 0.07), 0.12 - i * 0.2, 0.02 - (i % 2) * 0.05, i % 2 ? light : hair); }
  if (['ponytail', 'pigtails'].includes(cut)) for (const s of cut === 'pigtails' ? [-1, 1] : [0]) { const [x, y, z] = s ? [s * 0.62, 0.62, -0.12] : [0, 0.94, -0.56]; put(loose, new T.TorusGeometry(0.1, 0.045, 12, 52), x, y, z, '#e84a72', { turn: s ? [0, PI / 2, 0] : [0.7, 0, 0] }); for (let i = 0; i < 5; i++) put(loose, new T.SphereGeometry(0.17 - abs(i - 1.4) * 0.022, 14, 10), x + s * (0.1 + sin(i * 0.8) * 0.06), y - i * 0.17 + (s ? 0 : 0.02), z - (s ? 0 : 0.1 + sin(i * 0.7) * 0.1), i % 2 ? light : hair); }
  if (cut === 'bun') { put(k, new T.SphereGeometry(0.27, 40, 24), 0, 1.2, -0.2, hair); put(k, new T.TorusGeometry(0.2, 0.045, 12, 52), 0, 1.03, -0.16, light, { turn: [PI / 2 - 0.2, 0, 0] }); }
}

// The hair with what is worn on the head and in the face; for heads about as large as these.
export function wearOn(k, { who, look, has, cut, hair, girl, shade }, loose) {
    const straw = has('straw_hat') || (who === 'farmer' && !look.wear);
    if (straw || who === 'cook' || who === 'worker' || has('cap') || has('hood')) { if (cut === 'bald') hairOn(k, cut, hair, girl, loose); else { for (const s of [-1, 1]) blob(k, s * 0.5, 0.56, -0.1, 0.13, 0.42, 0.5, hair, { sharp: 0.7 }); blob(k, 0, 0.5, -0.42, 1, 0.6, 0.24, hair, { sharp: 0.65 }); if (girl) hairOn(k, cut === 'bun' ? 'long' : cut, hair, girl); } } else hairOn(k, cut, hair, girl, loose);
    if (straw) { put(k, new T.CylinderGeometry(0.98, 1.06, 0.06, 40), 0, 0.86, 0, '#e8c46a', { turn: [-0.08, 0, 0] }); put(k, new T.SphereGeometry(0.6, 40, 24, 0, PI * 2, 0, PI / 2), 0, 0.86, 0, '#f0d080', { scale: [1, 0.86, 1] }); put(k, new T.CylinderGeometry(0.605, 0.61, 0.12, 32), 0, 0.94, 0, '#a5432f'); }
    if (who === 'cook') { put(k, new T.CylinderGeometry(0.54, 0.54, 0.26, 28), 0, 0.98, -0.02, '#ffffff'); for (let i = 0; i < 7; i++) put(k, new T.SphereGeometry(0.29, 40, 24), cos(i * 0.9) * 0.34, 1.26, sin(i * 0.9) * 0.34, '#ffffff'); put(k, new T.SphereGeometry(0.4, 40, 24), 0, 1.34, 0, '#ffffff'); }
    if (who === 'worker') { put(k, new T.SphereGeometry(0.62, 40, 24, 0, PI * 2, 0, PI / 2), 0, 0.74, 0, '#f7c21e'); put(k, new T.CylinderGeometry(0.68, 0.7, 0.05, 32), 0, 0.74, 0.08, '#f7c21e'); blob(k, 0, 1.18, 0, 0.18, 0.36, 1.02, '#ffde6b', { sharp: 0.7 }); }
    if (has('cap') && who !== 'worker') { put(k, new T.SphereGeometry(0.6, 40, 24, 0, PI * 2, 0, PI / 2), 0, 0.7, -0.02, '#d1342f', { scale: [1, 0.84, 1] }); blob(k, 0, 0.73, 0.6, 0.8, 0.07, 0.56, '#b52a26', { sharp: 0.75, turn: [0.12, 0, 0] }); put(k, new T.SphereGeometry(0.05, 20, 14), 0, 1.2, -0.02, '#ffffff'); }
    if (has('hood')) { put(k, shell(1.36, 1.36, 1.3, 0.62, 0.42), 0, 0.5, -0.06, shade); }
    if (has('headscarf')) { put(k, shell(1.23, 1.2, 1.18, 0.47, 0.42), 0, 0.53, -0.03, '#c23b5e'); blob(k, 0, 0.2, -0.56, 0.3, 0.2, 0.18, '#c23b5e'); }
    if (has('crown')) for (let i = 0; i < 9; i++) { const a = (i / 9) * PI * 2; put(k, new T.ConeGeometry(0.1, 0.3, 8), cos(a) * 0.42, 1.2, sin(a) * 0.42, '#f4c542'); if (!i) put(k, new T.CylinderGeometry(0.45, 0.45, 0.14, 28), 0, 1.06, 0, '#f4c542'); }
    if (has('headphones')) { put(k, new T.TorusGeometry(0.62, 0.05, 12, 52, PI), 0, 0.52, -0.04, '#2a2f45'); for (const s of [-1, 1]) blob(k, s * 0.63, 0.46, -0.04, 0.2, 0.36, 0.34, '#18b39a', { sharp: 0.8 }); }
    if (has('bow')) { const [x, y, z] = [0.36, 1.04, 0.3]; for (const s of [-1, 1]) put(k, new T.ConeGeometry(0.17, 0.3, 12), x + s * 0.15, y, z, '#ee4a78', { turn: [0, 0, s * PI / 2], scale: [1, 1, 0.55] }); put(k, new T.SphereGeometry(0.075, 20, 14), x, y, z + 0.03, '#ff86a8'); }
    if (has('earrings')) for (const s of [-1, 1]) put(k, new T.SphereGeometry(0.052, 20, 14), s * 0.56, 0.25, 0.02, '#ffd257');
    if (has('beard')) { blob(k, 0, 0.09, 0.12, 0.92, 0.36, 0.84, hair, { sharp: 0.74 }); for (const s of [-1, 1]) blob(k, s * 0.47, 0.32, 0.1, 0.12, 0.46, 0.3, hair, { sharp: 0.7 }); }
    if (has('moustache') || has('beard')) for (const s of [-1, 1]) blob(k, s * 0.11, 0.285, 0.51, 0.27, 0.1, 0.1, hair, { turn: [0, s * 0.25, s * -0.24], sharp: 0.85 });
    if (has('glasses')) { for (const s of [-1, 1]) { put(k, new T.TorusGeometry(0.19, 0.02, 12, 52), s * 0.22, 0.52, 0.56, '#2a2438', { turn: [0, s * 0.12, 0] }); put(k, new T.CapsuleGeometry(0.016, 0.44, 6, 16), s * 0.49, 0.54, 0.29, '#2a2438', { turn: [PI / 2, 0, s * 0.16] }); } put(k, new T.CapsuleGeometry(0.018, 0.06, 6, 16), 0, 0.54, 0.58, '#2a2438', { turn: [0, 0, PI / 2] }); }
}

/* ---------- somebody ---------- */

export const CUTS = { woman: 'long', girl: 'pigtails', teacher: 'bun', grandmother: 'bun', grandfather: 'bald', boy: 'spiky', student: 'side', doctor: 'side' };
export const CLOTHES = { woman: 'shirt', girl: 'dress', grandmother: 'duster', grandfather: 'checkered', farmer: 'checkered', student: 'uniform', doctor: 'coat', worker: 'jacket', boy: 'striped', teacher: 'polo', cook: 'polo' };
export const SKIRTS = new Set(['dress', 'duster']);
export function filmBody(look, feel, seed = 0, deed = '') {
  const { who, legs, skin, hair, old } = look; const girl = ['woman', 'girl', 'teacher', 'grandmother'].includes(who) || Boolean(look.she); const child = ['boy', 'girl'].includes(who);
  const wear = look.wear || { grandfather: ['glasses', 'moustache'], grandmother: ['glasses'], teacher: ['glasses'] }[who] || []; const has = (x) => wear.includes(x);
  const cut = look.cut || (who === 'man' && seed % 3 === 1 ? 'side' : CUTS[who]) || 'short'; const wearing = look.clothes || CLOTHES[who] || (seed % 2 ? 'shirt' : 'striped'); const dress = SKIRTS.has(wearing); const top = look.top;
  const tone = mixed(skin, '#8a3a2a', 0.16); const sleeve = ['hoodie', 'jacket', 'coat', 'barong'].includes(wearing) ? 1 : 0; const shade = mixed(top, '#1a1430', 0.2); const pants = who === 'student' || wearing === 'uniform' ? '#2f3e6e' : legs;
  const root = new T.Group();

  // Legs with knees.
  const leg = (s) => { const g = at(root, s * 0.23, 1, 0, (k) => limb(k, 0.215, 0.42, dress ? skin : pants, 0.185)); const knee = at(g, 0, -0.45, 0, (k) => { limb(k, 0.185, 0.36, dress ? skin : pants, dress ? 0.135 : 0.175); if (dress) blob(k, 0, -0.36, 0, 0.3, 0.14, 0.3, '#ffffff', { sharp: 0.6 }); blob(k, 0, -0.45, 0.09, 0.36, 0.22, 0.58, { girl: '#c43a5c', boy: '#e8e6f0', farmer: '#6b4a34' }[who] || '#2f2433', { sharp: 0.68 }); blob(k, 0, -0.525, 0.09, 0.38, 0.07, 0.6, '#f4efe9', { sharp: 0.6 }); }); return [g, knee]; };
  const [legL, kneeL] = leg(-1); const [legR, kneeR] = leg(1);

  const cloth = { striped: ['stripes', [1, 5]], checkered: ['checks', [6, 4]], duster: ['flowers', [5, 3]] }[wearing]; const pattern = cloth ? { skin: cloth[0], tile: cloth[1] } : {}; const bright = cloth ? mixed(top, '#ffffff', 0.12) : top;
  const body = at(root, 0, 1, 0, (k) => {
    blob(k, 0, dress ? 0.66 : 0.56, 0, dress ? 0.94 : 1.02, dress ? 1.02 : 1.24, dress ? 0.6 : 0.66, bright, { sharp: 0.66, taper: dress ? 0.02 : 0.1, fine: 2, ...pattern });
    if (dress) { const g = new T.CylinderGeometry(0.4, 0.68, 0.82, 40, 6, true); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)); const low = 0.5 - p.getY(i) / 0.82; const f = 1 + sin(a * 9) * 0.045 * low; p.setXYZ(i, p.getX(i) * f, p.getY(i), p.getZ(i) * f * 0.84); } const uv = g.attributes.uv; if (cloth) for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 6, uv.getY(i) * 2); g.computeVertexNormals(); put(k, seamless(g), 0, 0.02, 0, bright, { skin: cloth?.[0] || '' }); put(k, new T.TorusGeometry(0.43, 0.05, 12, 52), 0, 0.36, 0, shade, { turn: [PI / 2, 0, 0], scale: [1, 0.78, 1] }); } else { blob(k, 0, 0.04, 0, 0.92, 0.36, 0.6, pants, { sharp: 0.6 }); if (!['hoodie', 'coat', 'jacket', 'barong'].includes(wearing)) { blob(k, 0, 0.13, 0, 0.96, 0.1, 0.63, '#3a2a2c', { sharp: 0.6 }); blob(k, 0, 0.13, 0.31, 0.15, 0.12, 0.05, '#e3b04a', { sharp: 0.4 }); } }
    const collar = (color) => { for (const s of [-1, 1]) blob(k, s * 0.14, 1.09, 0.23, 0.3, 0.1, 0.16, color, { turn: [0.5, s * 0.3, s * -0.5], sharp: 0.55 }); };
    const buttons = (color, n = 4) => { for (let i = 0; i < n; i++) put(k, new T.SphereGeometry(0.026, 20, 14), 0, 0.92 - i * 0.2, 0.325 - (i === 0 ? 0.025 : 0), color); };
    if (['polo', 'uniform', 'checkered'].includes(wearing)) { collar(wearing === 'uniform' ? '#ffffff' : mixed(top, '#ffffff', 0.3)); buttons('#f6f2ea', wearing === 'polo' ? 2 : 4); }
    if (wearing === 'uniform') { blob(k, 0, 0.84, 0.31, 0.12, 0.42, 0.05, '#27408f', { sharp: 0.5 }); }
    if (wearing === 'barong') { collar('#fffdf6'); for (const s of [-1, 1]) blob(k, s * 0.11, 0.6, 0.305, 0.035, 0.86, 0.05, '#d8c79a', { sharp: 0.5 }); buttons('#c8b27a', 5); }
    if (['jacket', 'coat'].includes(wearing)) { blob(k, 0, 0.62, 0.29, 0.34, 1, 0.1, wearing === 'coat' ? '#8fc4e8' : '#f4f0e8', { sharp: 0.5 }); for (const s of [-1, 1]) { blob(k, s * 0.22, 0.86, 0.3, 0.17, 0.5, 0.09, mixed(top, '#ffffff', 0.16), { turn: [0, 0, s * 0.2], sharp: 0.5 }); blob(k, s * 0.33, 0.34, 0.3, 0.22, 0.2, 0.06, shade, { sharp: 0.45 }); } if (wearing === 'coat') for (const s of [-1, 1]) blob(k, s * 0.3, -0.18, 0.02, 0.5, 0.7, 0.68, top, { sharp: 0.55 }); }
    if (wearing === 'hoodie') { put(k, new T.TorusGeometry(0.3, 0.12, 12, 52), 0, 1.1, -0.06, shade, { turn: [PI / 2 - 0.25, 0, 0] }); blob(k, 0, 0.34, 0.29, 0.56, 0.3, 0.12, shade, { sharp: 0.5 }); for (const s of [-1, 1]) put(k, new T.CapsuleGeometry(0.018, 0.24, 6, 16), s * 0.09, 0.88, 0.335, '#ffffff'); }
    if (who === 'cook') blob(k, 0, 0.36, 0.28, 0.74, 1, 0.14, '#ffffff', { sharp: 0.5 }); if (who === 'worker') for (const s of [-1, 1]) blob(k, s * 0.27, 0.6, 0.285, 0.1, 1.06, 0.1, '#ffe14a', { sharp: 0.5 });
    if (who === 'doctor') { put(k, new T.TorusGeometry(0.22, 0.022, 12, 52, PI), 0, 0.98, 0.3, '#3a4258', { turn: [0, 0, PI] }); put(k, new T.SphereGeometry(0.05, 20, 14), 0, 0.74, 0.34, '#c4ccd8'); }
    if (['boy', 'student'].includes(who)) { blob(k, 0, 0.66, -0.42, 0.72, 0.86, 0.36, '#e2542f', { sharp: 0.5 }); for (const s of [-1, 1]) blob(k, s * 0.31, 0.74, 0.25, 0.09, 0.8, 0.14, '#a83a22', { sharp: 0.5 }); }
    put(k, new T.CylinderGeometry(0.17, 0.2, 0.3, 18), 0, 1.2, -0.02, tone);
  });

  // Arms with elbows, and hands with fingers.
  const arm = (s) => {
    const g = at(root, s * 0.5, 2, 0, (k) => { put(k, new T.SphereGeometry(0.186, 40, 24), 0, -0.02, 0, shade); limb(k, 0.165, 0.36, sleeve ? top : skin, 0.14); if (!sleeve) { const c = new T.CapsuleGeometry(0.188, 0.16, 6, 28); if (cloth) { const uv = c.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 3, uv.getY(i) * 2); } put(k, c, 0, -0.1, 0, bright, { skin: cloth?.[0] || '' }); } });
    const elbow = at(g, 0, -0.42, 0, (k) => { limb(k, 0.14, 0.3, sleeve ? top : skin, 0.115); if (sleeve) put(k, new T.CylinderGeometry(0.135, 0.135, 0.09, 16), 0, -0.33, 0, shade); });
    const hand = at(elbow, 0, -0.42, 0, (k) => { blob(k, 0, -0.06, 0, 0.21, 0.23, 0.15, skin, { sharp: 0.72 }); for (let i = 0; i < 3; i++) put(k, new T.CapsuleGeometry(0.036, 0.1, 6, 16), (i - 1) * 0.064, -0.2, 0.012, skin, { turn: [0.16, 0, (i - 1) * 0.1] }); put(k, new T.CapsuleGeometry(0.038, 0.08, 6, 16), s * -0.12, -0.07, 0.05, skin, { turn: [0.3, 0, s * -0.7] }); });
    return [g, elbow, hand];
  };
  const [armL, elbowL, handL] = arm(-1); const [armR, elbowR, handR] = arm(1);

  // The head.
  const hatted = who === 'cook' || who === 'worker' || has('cap') || has('straw_hat') || has('headscarf') || has('hood') || (who === 'farmer' && !look.wear);
  const loose = new Kit(); const head = at(root, 0, 2.16, 0, (k) => {
    blob(k, 0, 0.5, 0, 1.06, 1.0, 0.98, skin, { sharp: 0.76, taper: -0.05, fine: 2 });
    for (const s of [-1, 1]) { blob(k, s * 0.53, 0.44, -0.04, 0.13, 0.24, 0.19, skin, { sharp: 0.9 }); blob(k, s * 0.565, 0.44, -0.02, 0.06, 0.13, 0.1, tone, { sharp: 0.9 }); }
    blob(k, 0, 0.38, 0.5, 0.15, 0.13, 0.14, mixed(skin, '#e0705a', 0.16), { sharp: 0.95 });
    wearOn(k, { who, look, has, cut, hair, girl, shade }, loose);
    if (old) for (const s of [-1, 1]) blob(k, s * 0.22, 0.37, 0.475, 0.2, 0.025, 0.03, tone, { turn: [0, s * 0.3, s * 0.15] });
  });
  for (const m of head.children[0].children) m.receiveShadow = !hatted; // a hat would leave the face in the dark
  // Eyes: a ball, an iris that looks around, and lids that close over them.
  const wide = feel === 'shock' ? 1.18 : feel === 'fear' ? 1.07 : 1; const iris = ['#5a3420', '#3a2418', '#4a3020', '#2f4a3a'][seed % 4]; const lid = mixed(skin, '#7a3a2a', 0.08);
  const eyes = [-1, 1].map((s) => {
    if (s > 0 && has('eyepatch')) { at(head, s * 0.22, 0.55, 0.46, (k) => { blob(k, 0, 0, 0.02, 0.36, 0.34, 0.12, DARK, { sharp: 0.8 }); put(k, new T.TorusGeometry(0.56, 0.018, 12, 52), -0.22, 0.12, -0.46, DARK, { turn: [PI / 2 - 0.25, 0, 0] }); }); return null; }
    const g = at(head, s * 0.215, 0.515, 0.405, (k) => put(k, new T.SphereGeometry(0.158, 40, 24), 0, 0, 0, '#fdfcff')); g.scale.set(wide, 1.16 * wide, 0.62); g.rotation.y = s * 0.13;
    const cap = (size, part) => new T.SphereGeometry(size, 44, 10, 0, PI * 2, 0, part).rotateX(PI / 2); const look_ = at(g, 0, 0, 0, (k) => { const r = feel === 'shock' ? 0.44 : feel === 'fear' ? 0.52 : 0.6; put(k, cap(0.1592, r), 0, 0, 0, mixed(iris, '#000000', 0.45)); put(k, cap(0.1602, r * 0.84), 0, 0, 0, iris); put(k, cap(0.1612, r * 0.5), 0, 0, 0, '#120c14'); }); at(g, 0, 0, 0, (k) => { put(k, cap(0.1625, 0.17), 0, 0, 0, '#ffffff', { turn: [-0.32, 0.26, 0] }); put(k, cap(0.1625, 0.08), 0, 0, 0, '#ffffff', { turn: [0.3, -0.24, 0] }); });
    const half = (up) => { const one = at(g, 0, 0, 0, (k) => put(k, new T.SphereGeometry(0.17, 40, 24, 0, PI * 2, 0, PI / 2), 0, 0, 0, lid)); one.rotation.x = up; return one; };
    const upper = half(0); const lower = half(PI); if (girl) upper.add(made((k) => put(k, new T.TorusGeometry(0.168, 0.016, 12, 52, PI), 0, 0, 0, DARK, { turn: [PI / 2, 0, 0] })));
    const brow = at(head, s * 0.225, 0.755, 0.478, (k) => put(k, new T.CapsuleGeometry(girl ? 0.028 : 0.042, 0.2, 6, 16), 0, 0, 0, old ? hair : mixed(hair, DARK, 0.35), { turn: [0, 0, PI / 2] })); const lash = at(head, s * 0.22, 0.5, 0.52, (k) => put(k, new T.TorusGeometry(0.13, 0.017, 6, 18, PI * 0.8), 0, 0.05, 0, DARK, { turn: [0, 0, PI * 1.1] })); return { lash, s, look_, upper, lower, brow };
  }).filter(Boolean);
  const mouth = board(0.72, 0.72, CELL * 4, CELL, mouths(feel, skin, girl && !old), { clear: true }); mouth.material.map.repeat.set(0.25, 1); mouth.position.set(0, 0.215, 0.492); mouth.rotation.x = 0.13; mouth.receiveShadow = false; mouth.renderOrder = 1; head.add(mouth);
  { const p = mouth.geometry; mouth.geometry = new T.PlaneGeometry(0.72, 0.72, 12, 6); p.dispose(); const q = mouth.geometry.attributes.position; for (let i = 0; i < q.count; i++) q.setZ(i, -(abs(q.getX(i)) ** 2.4) * 1.15); mouth.geometry.computeVertexNormals(); if (has('beard')) mouth.position.z = 0.565; }
  const tear = feel === 'sad' ? at(head, 0.27, 0.4, 0.5, (k) => put(k, new T.SphereGeometry(0.04, 20, 14), 0, 0, 0, '#8fd4ff', { scale: [1, 1.4, 0.7] })) : null;
  if (child) { root.scale.setScalar(0.74); head.scale.setScalar(1.2); } if (who === 'student') root.scale.setScalar(0.88);

  // act: what the body does; talks: the mouth goes; at a time in seconds. x of a joint is forwards when negative, z is outwards on both sides.
  const pose = (a, e, h, side, x, z, bend, twist = 0, wrist = 0) => { a.rotation.set(x, 0, side * z); e.rotation.set(-bend, -side * twist, 0, 'YXZ'); h.rotation.x = wrist; };
  const tail = new T.Group(); if (['bob', 'long', 'wavy', 'ponytail', 'pigtails'].includes(cut)) { const hung = loose.done(); hung.position.set(0, -0.8, 0.1); tail.position.set(0, 0.8, -0.1); tail.add(hung); head.add(tail); } const swing = swinging();
  const does = busy(root, { body, head, armL, armR, legL, legR, elbowL, elbowR, kneeL, kneeR, handL, handR }, deed, { film: true });
  root.userData.move = (t, act, talks, walk = 0) => {
    const mood = root.userData.acts ? feelAt(feel, t) : feel; const spring = root.userData.acts ? springAt(feel, t) : null;
    const b = t * 2.1 + seed; const L = (...p) => pose(armL, elbowL, handL, -1, ...p); const R = (...p) => pose(armR, elbowR, handR, 1, ...p); const slow = sin(t * 2.3 + seed); const quick = sin(t * 9);
    body.scale.set(1 + sin(b) * 0.006, 1 + sin(b) * 0.01, 1 + sin(b) * 0.014); body.rotation.set(0, sin(b * 0.4) * 0.04, sin(b * 0.45) * 0.012); root.position.y = 0;
    head.position.y = 2.16 + sin(b) * 0.012; head.rotation.set(sin(b * 0.7) * 0.035, sin(b * 0.42) * 0.12, sin(b * 0.55) * 0.03);
    const s = walk ? sin(t * 7.6) * 0.62 * walk : 0; legL.rotation.x = -s; legR.rotation.x = s; kneeL.rotation.x = walk ? max(0, sin(t * 7.6 - 1.1)) * 0.95 : 0.02; kneeR.rotation.x = walk ? max(0, -sin(t * 7.6 - 1.1)) * 0.95 : 0.02;
    if (walk) { root.position.y = abs(cos(t * 7.6)) * 0.05; body.rotation.y = s * 0.16; L(s * 1.1, 0.12, 0.55); R(-s * 1.1, 0.12, 0.55); } else { L(sin(b) * 0.03, 0.14, 0.22); R(-sin(b) * 0.03, 0.14, 0.22); }
    if (act === 'cheer') { L(-0.2, 2.5 + quick * 0.12, 0.35 + quick * 0.2); R(-0.2, 2.5 - quick * 0.12, 0.35 - quick * 0.2); root.position.y = abs(sin(t * 6.4 + seed)) * 0.2; const k = max(0, -sin(t * 12.8 + seed * 2)) * 0.22; legL.rotation.x = -k; legR.rotation.x = -k; kneeL.rotation.x = kneeR.rotation.x = k * 2; } else if (act === 'surprised') { const shiver = sin(t * 23) * 0.02; L(-0.62 + shiver, 0.5, 2.25, 0.1); R(-0.62 - shiver, 0.5, 2.25, -0.1); head.rotation.x -= 0.07; body.rotation.x = -0.05; } else if (act === 'point') { R(-0.35, 1.25 + slow * 0.06, 0.12 + quick * 0.03); L(-0.3, 0.3, 1.5, 0.7); head.rotation.y += 0.24; } else if (act === 'think') { R(-0.98, 0.02, 2.0, 0.62); L(-0.5, 0.05, 1.3, 1.1); head.rotation.z += 0.1; head.rotation.x -= 0.06; } else if (act === 'hold') { L(-0.6, -0.02, 0.85, 0.25); R(-0.6, -0.02, 0.85, 0.25); head.rotation.x += 0.1; } else if (act === 'work') { L(-0.7 + sin(t * 8) * 0.16, 0, 0.9, 0.3); R(-0.7 + cos(t * 8) * 0.16, 0, 0.9, 0.3); head.rotation.x += 0.16; } else if (act === 'sad') { L(-0.1, 0.06, 0.3); R(-0.1, 0.06, 0.3); body.rotation.x = 0.08; head.rotation.x += 0.24; } else if (!walk && talks) { R(-0.45 + slow * 0.22, 0.24 + sin(t * 1.7) * 0.1, 1.35 + sin(t * 3.4) * 0.4, -0.25); L(-0.2 + sin(t * 1.9 + 1) * 0.16, 0.2, 0.8 + sin(t * 2.6 + 2) * 0.35, -0.2); head.rotation.x += sin(t * 5.2) * 0.035; }
    const p = does(act, t, seed, talks); if (act === 'cry' || act === 'sleep' || act === 'pray') talks = false; else if (act === 'laugh') talks = true;
    const [aside, back] = swing(t, head.rotation.y + root.rotation.y * 0.5 + head.rotation.z, head.rotation.x + root.position.y * 1.6, ['walk', 'run', 'jump', 'dance'].includes(act) ? (act === 'walk' ? 0.05 : 0.13) * sin(t * (act === 'walk' ? 11.2 : 23)) : 0); tail.rotation.set(back - head.rotation.x * 0.35, aside * 0.7, aside * 0.6 - head.rotation.z * 0.5);
    // The face. The eyes jump from one point to the next, as real ones do.
    const glance = floor(t / 1.3 + seed * 0.37); const [gx, gy] = p?.down ? [0, 0.34 * p.down] : act === 'think' ? [0.3, -0.32] : act === 'sad' ? [0.05, 0.24] : ['hold', 'work'].includes(act) ? [0, 0.3] : act === 'point' ? [0.26, 0] : [(chance(glance * 3.1) - 0.5) * 0.36, (chance(glance * 7.7) - 0.5) * 0.16]; const since = (t + seed * 0.7) % 3.1; const shut = root.userData.asleep || p?.shut ? 1 : max(0, 1 - abs(since - 2.98) / 0.1);
    const over = { fear: -1.15, shock: -1.4, happy: -0.72, sad: -0.42, angry: -0.38, doubt: -0.45 }[mood] ?? (old ? -0.6 : -0.85); const under = mood === 'happy' ? (act === 'cheer' ? -0.12 : -0.5) : mood === 'angry' ? -0.7 : -1.15;
    for (const e of eyes) {
      e.lash.visible = shut > 0.8;
      e.look_.rotation.set(gy, gx, 0); e.upper.rotation.set(over + (1.5 - over) * shut, 0, { sad: e.s * -0.24, angry: e.s * 0.3 }[mood] || 0); e.lower.rotation.x = PI - under;
      const up = { fear: 0.045, shock: 0.055, sad: 0.015, angry: -0.05, happy: 0.03, doubt: e.s > 0 ? 0.05 : -0.03 }[mood] || 0; e.brow.position.y = 0.755 + up + (talks ? sin(t * 2.9) * 0.012 : 0) - shut * 0.02; e.brow.rotation.z = e.s * ({ fear: -0.36, sad: -0.34, angry: 0.42, shock: -0.14, happy: -0.08 }[mood] || 0.04); e.brow.rotation.y = e.s * 0.3;
    }
    const open = root.userData.mouth !== undefined && act !== 'laugh' ? (talks ? Math.min(3, Math.round(root.userData.mouth * 3.2)) : act === 'surprised' ? 2 : feel === 'shock' ? 1 : 0) : talks ? min(3, floor(abs(sin(t * 10.5) * 0.7 + sin(t * 6.1) * 0.4) * 3.6)) : act === 'surprised' ? 3 : feel === 'shock' ? 1 : 0; mouth.material.map.offset.x = open * 0.25;
    if (spring) { body.scale.x *= spring.wide; body.scale.y *= spring.tall; root.position.y += spring.up; }
    if (tear) { const p = (t * 0.55) % 1; tear.position.y = 0.42 - p * 0.3; tear.scale.setScalar(min(1, p * 5) * (1 - max(0, p - 0.8) * 5) + 0.001); }
  };
  root.userData.move(0, '', false); return root;
}
