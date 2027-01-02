// The people of the 3D block world: a square head with a drawn face, a body, arms and legs that turn at the joints.
import { feelAt, springAt, TURN } from './acting.js';
import { HAIRS } from './komiks-cast.js';
import { Kit, T, board, isFilm, isPixel, isToy } from './bloke-kit.js';
import { toyBody } from './toy-folk.js';
import { filmBody } from './film-folk.js';
import { busy } from './doings-3d.js';

const { sin, cos, abs, PI } = Math;
const INK = '#191531';
const TOPS = ['#6f86d6', '#e2542f', '#2fb39a', '#8a5bd0', '#e8a52c', '#3f8f4f', '#c43a5c'];
const HAIR = ['#2b1d2e', '#4a2a22', '#2b1d2e', '#e2542f', '#6b3d1f'];

/* ---------- faces: eight drawings on one sheet; open or shut eyes, and the mouth in four steps ---------- */

const CELL = 256;
function faceSheet(feel, old) {
  return (c) => {
    for (let row = 0; row < 2; row++) for (let col = 0; col < 4; col++) {
      c.save(); c.translate(col * CELL + CELL / 2, row * CELL + CELL / 2);
      Object.assign(c, { strokeStyle: INK, lineCap: 'round', lineJoin: 'round', lineWidth: 8 });
      const path = (...p) => { c.beginPath(); c.moveTo(p[0], p[1]); if (p.length === 6) c.quadraticCurveTo(p[2], p[3], p[4], p[5]); else c.lineTo(p[2], p[3]); c.stroke(); };
      for (const s of [-1, 1]) {
        const x = s * 50;
        if (feel === 'happy') path(x - 20, -8, x, -34, x + 20, -8);
        else if (row) path(x - 20, -14, x, -4, x + 20, -14);
        else {
          const r = feel === 'shock' ? 31 : 24;
          c.fillStyle = '#fff'; c.lineWidth = 6; c.beginPath(); c.arc(x, -16, r, 0, 7); c.fill(); c.stroke();
          c.fillStyle = INK; c.beginPath(); c.arc(x + (feel === 'doubt' ? 7 : 0), -16 + (feel === 'sad' ? 6 : 0), feel === 'shock' ? 7 : 10, 0, 7); c.fill();
          if (feel === 'angry' || feel === 'doubt') { c.fillStyle = 'rgba(25,21,49,.92)'; c.beginPath(); c.arc(x, -16, r, PI * 1.08, PI * 1.92); c.fill(); }
          c.lineWidth = 8;
        }
        const inner = { fear: -14, sad: -11, angry: 13, shock: -4, doubt: s > 0 ? -7 : 5 }[feel] || 0; // how far the end near the nose goes down
        const up = feel === 'shock' ? -70 : -56;
        path(x - s * 22, up + inner, x + s * 22, up - inner * 0.5);
        if (old) { c.lineWidth = 4; path(x - 18, 18, x, 25, x + 18, 18); c.lineWidth = 8; }
      }
      // the mouth: shut, a little, half, wide
      const o = [0, 9, 19, 30][col];
      const [w, y] = [feel === 'happy' ? 38 : 24, 46];
      if (!o) { if (feel === 'happy') path(-w, y - 8, 0, y + 20, w, y - 8); else if (feel === 'sad') path(-w, y + 12, 0, y - 10, w, y + 12); else if (feel === 'fear') path(-w * 0.8, y + 8, 0, y - 5, w * 0.8, y + 8); else path(-w * 0.7, y, w * 0.7, y); } else {
        c.fillStyle = '#7c1f3a'; c.beginPath();
        if (feel === 'happy') { c.moveTo(-w, y - 10); c.lineTo(w, y - 10); c.quadraticCurveTo(w * 0.8, y + o * 1.5, 0, y + o * 1.5); c.quadraticCurveTo(-w * 0.8, y + o * 1.5, -w, y - 10); } else c.ellipse(0, y + o * 0.3, w * 0.82, o, 0, 0, 7);
        c.closePath(); c.fill(); c.stroke(); c.save(); c.clip(); c.fillStyle = '#fff'; c.fillRect(-w, y - 40, w * 2, feel === 'happy' ? 38 : 30 - o * 0.4); c.fillStyle = '#ee6b82'; c.beginPath(); c.ellipse(0, y + o * 1.25, w * 0.6, o * 0.55, 0, 0, 7); c.fill(); c.restore();
      }
      if (feel === 'sad') { c.fillStyle = '#6cc4ff'; c.lineWidth = 5; c.beginPath(); c.ellipse(58, 26 + col * 9, 8, 12, 0, 0, 7); c.fill(); c.stroke(); }
      c.restore();
    }
  };
}

/* ---------- somebody ---------- */

export function lookOf(p, seed) { // colours for a person of the script
  const old = ['grandmother', 'grandfather'].includes(p.who);
  return { she: Boolean(p.look?.she), who: p.who || 'man', top: p.top === '#ffffff' ? '#eef0ff' : p.top || TOPS[seed % TOPS.length], legs: p.legs || '#3b4a78', skin: p.skin || '#f0c49c', hair: p.look ? HAIRS[p.look.hair_colour][0] : old ? '#cfccdc' : HAIR[seed % HAIR.length], old, ...(p.look && { wear: p.look.wear, cut: p.look.hair, clothes: p.look.clothes }) };
}
// Gives a body its movements. neck: how high the head begins.
export function comeAlive(root, joints, { feel, seed, neck, deed = '' }) {
  const { body, head, armL, armR, legL, legR, face, before, elbowL, elbowR, kneeL, kneeR } = joints; const does = busy(root, joints, deed);
  const tilt = (a, x, z = 0) => { a.rotation.x = x; a.rotation.z = z; };
  // act: what the body does; talks: the mouth goes; at: a time in seconds.
  root.userData.move = (t, act, talks, walk = 0) => {
    const b = t * 2.2 + seed;
    body.scale.y = 1 + sin(b) * 0.008; head.position.y = neck + sin(b) * 0.012;
    head.rotation.set(sin(b * 0.7) * 0.04 + (feel === 'sad' ? 0.2 : 0), sin(b * 0.45) * 0.13, sin(b * 0.6) * 0.035);
    root.position.y = 0;
    const step = walk ? sin(t * 8.5) * 0.75 * walk : 0;
    legL.rotation.set(step, 0, 0); legR.rotation.set(-step, 0, 0); for (const j of [elbowL, elbowR, kneeL, kneeR]) j?.rotation.set(0, 0, 0); body.rotation.set(0, 0, 0);
    tilt(armL, -step * 0.9 + sin(b) * 0.05, -0.07); tilt(armR, step * 0.9 - sin(b) * 0.05, 0.07);
    const shake = sin(t * 9);
    if (act === 'cheer') { tilt(armL, -2.75 + shake * 0.22, -0.28); tilt(armR, -2.75 - shake * 0.22, 0.28); root.position.y = abs(sin(t * 7 + seed)) * 0.26; } else if (act === 'surprised') { tilt(armL, -2.5 + sin(t * 24) * 0.04, -0.42); tilt(armR, -2.5 + cos(t * 24) * 0.04, 0.42); head.rotation.x -= 0.1; } else if (act === 'point') tilt(armR, -1.5 + shake * 0.05, -0.12); else if (act === 'think') { tilt(armR, -1.7, -0.5); head.rotation.z += 0.12; } else if (act === 'hold') { tilt(armL, -1.25, 0.24); tilt(armR, -1.25, -0.24); } else if (act === 'work') { tilt(armL, -1.1 + sin(t * 10) * 0.3, 0.2); tilt(armR, -1.1 + cos(t * 10) * 0.3, -0.2); } else if (act === 'sad') { tilt(armL, -0.25, 0.05); tilt(armR, -0.25, -0.05); } else if (!walk && talks) { tilt(armR, -0.85 + sin(t * 3.1) * 0.35, 0.22 + sin(t * 2.3) * 0.12); tilt(armL, -0.3 + sin(t * 2.4 + 1) * 0.25, -0.16); }
    const p = does(act, t, seed, talks); if (['cry', 'sleep', 'pray'].includes(act)) talks = false; else if (act === 'laugh') talks = true;
    const open = root.userData.mouth !== undefined && act !== 'laugh' ? (talks ? Math.min(3, Math.round(root.userData.mouth * 3.2)) : act === 'surprised' ? 2 : feel === 'shock' ? 1 : 0) : talks ? Math.min(3, Math.floor(abs(sin(t * 10.5) * 0.7 + sin(t * 6.1) * 0.4) * 3.6)) : act === 'surprised' ? 3 : feel === 'shock' ? 1 : 0;
    const early = Boolean(before) && root.userData.acts && feelAt(feel, t) !== feel; if (before) { before.visible = early; face.visible = !early; }
    (early ? before : face).material.map.offset.set(open * 0.25, (t + seed * 0.7) % 2.9 > 2.76 && (early || feel !== 'shock') || root.userData.asleep || p?.shut ? 0 : 0.5);
    if (root.userData.acts) root.position.y += springAt(feel, t).up;
  };
}
// The face of a moment before the feeling comes (acting.js), for those whose feeling comes suddenly.
const earlier = (feel, face, make) => { if (!Object.hasOwn(TURN, feel)) return null; const f = make(feelAt(feel, 0)); f.material.map.repeat.copy(face.material.map.repeat); f.position.copy(face.position); f.receiveShadow = false; f.visible = false; face.parent.add(f); return f; };
const palm = (arm, y) => { const g = new T.Group(); g.position.set(0, y, 0.06); arm.add(g); return g; }; // where a thing is held
export function somebody(look, feel, seed = 0, deed = '') {
  if (isPixel()) return pixelBody(look, feel, seed, deed); if (isToy()) return toyBody(look, feel, seed, deed); if (isFilm()) return filmBody(look, feel, seed, deed);
  const { who, top, legs, skin, hair, old, wear, cut } = look;
  const female = ['woman', 'girl', 'teacher', 'grandmother'].includes(who) || Boolean(look.she);
  const long = female && !old;
  const root = new T.Group();
  const part = (y, x, build) => { const k = new Kit(); build(k); const g = k.done(); g.position.set(x, y, 0); root.add(g); return g; };
  const below = (g, y, build) => { const k = new Kit(); build(k); const one = k.done(); one.position.set(0, y, 0); g.add(one); return one; }; // the shin and the forearm
  const cloth = female && !old ? skin : legs; const leg = (side) => { const g = part(1, side * 0.29, (k) => k.box(0, -0.46, 0, 0.55, 0.48, 0.6, cloth, '', { round: 0.05 })); return [g, below(g, -0.44, (k) => k.box(0, -0.42, 0, 0.54, 0.46, 0.58, cloth, '', { round: 0.05 }).box(0, -0.56, 0.05, 0.58, 0.2, 0.72, who === 'girl' ? '#c43a5c' : '#3a2433', '', { round: 0.04 }))]; };
  const [legL, kneeL] = leg(-1); const [legR, kneeR] = leg(1);
  const body = part(1, 0, (k) => {
    k.box(0, -0.04, 0, 1.18, 1.18, 0.64, top, '', { round: 0.06 });
    if (female) k.box(0, -0.52, 0, 1.3, 0.62, 0.76, old ? '#7d6bb0' : top, '', { round: 0.06 }); else k.box(0, 0, 0, 1.22, 0.14, 0.7, '#2e2338', '', { round: 0.03 }).box(0, -0.01, 0.35, 0.22, 0.17, 0.06, '#e8a52c');
    k.box(0, 1.04, 0, 0.7, 0.14, 0.7, { doctor: '#eef0ff', teacher: '#e8a52c', girl: '#ffd257' }[who] || '#ffffff', '', { round: 0.04 });
    if (['man', 'worker', 'farmer', 'grandfather'].includes(who)) { // an open shirt over a lighter one, with pockets
      k.box(0, 0.16, 0.31, 0.34, 0.9, 0.05, who === 'worker' ? '#f4a11e' : '#fff4dc').box(-0.38, 0.52, 0.32, 0.26, 0.26, 0.05, top).box(0.38, 0.52, 0.32, 0.26, 0.26, 0.05, top);
    }
    if (who === 'cook') k.box(0, -0.3, 0.33, 0.8, 1.1, 0.05, '#ffffff');
    if (who === 'doctor') k.box(-0.28, 0.1, 0.32, 0.5, 1, 0.05, '#ffffff').box(0.28, 0.1, 0.32, 0.5, 1, 0.05, '#ffffff').box(0.3, 0.7, 0.36, 0.18, 0.06, 0.03, '#e23b45').box(0.3, 0.64, 0.36, 0.06, 0.18, 0.03, '#e23b45');
    if (who === 'student' || who === 'boy') k.box(-0.32, 0.1, 0.32, 0.12, 0.96, 0.05, '#2f4a86').box(0.32, 0.1, 0.32, 0.12, 0.96, 0.05, '#2f4a86').box(0, 0.05, -0.46, 0.9, 0.9, 0.3, '#e2542f', '', { round: 0.06 });
    if (who === 'grandmother') k.box(0, 0.78, 0, 1.28, 0.34, 0.74, '#c46a9a', '', { round: 0.06 });
  });
  const arm = (side) => { const g = part(2.06, side * 0.87, (k) => k.box(0, -0.5, 0, 0.54, 0.6, 0.6, top, '', { round: 0.06 })); return [g, below(g, -0.48, (k) => k.box(0, -0.24, 0, 0.53, 0.26, 0.59, top, '', { round: 0.05 }).box(0, -0.6, 0, 0.5, 0.38, 0.56, skin, '', { round: 0.05 }))]; };
  const [armL, elbowL] = arm(-1); const [armR, elbowR] = arm(1); const handR = palm(elbowR, -0.52);
  const head = part(2.16, 0, (k) => {
    k.box(0, 0, 0, 0.96, 0.88, 0.88, skin, '', { round: 0.12 });
    const side = (h, y) => { for (const s of [-1, 1]) k.box(s * 0.5, y, -0.12, 0.14, h, 0.6, hair, '', { round: 0.04 }); };
    if (who === 'cook') k.box(0, 0.8, 0, 1.04, 0.2, 0.98, '#fff', '', { round: 0.04 }).box(0, 0.98, 0, 1.2, 0.42, 1.12, '#fff', '', { round: 0.16 });
    else if (who === 'farmer') { side(0.4, 0.4); k.drum(0, 0.74, 0, 0.98, 1.04, 0.1, '#e6bd5a', { sides: 18 }).drum(0, 0.8, 0, 0.36, 0.6, 0.42, '#e6bd5a', { sides: 14 }).drum(0, 0.84, 0, 0.57, 0.6, 0.1, '#a5432f', { sides: 14 }); } else if (who === 'worker') { side(0.3, 0.42); k.box(0, 0.7, 0, 1.12, 0.36, 1.06, '#f7c21e', '', { round: 0.14 }).box(0, 0.68, 0.2, 1.22, 0.1, 1.2, '#f7c21e', '', { round: 0.03 }).box(0, 1.02, 0, 0.24, 0.1, 1, '#ffde6b'); } else if (who === 'grandfather') { side(0.4, 0.2); k.box(0, 0.26, -0.42, 0.98, 0.4, 0.14, hair, '', { round: 0.04 }); } else {
      k.box(0, 0.76, -0.02, 1.08, 0.26, 1.02, hair, '', { round: 0.08 }).box(0, 0.1, -0.42, 1.04, 0.72, 0.18, hair, '', { round: 0.05 });
      side(long ? 0.5 : 0.36, long ? 0.34 : 0.46);
      if (long) for (const s of [-1, 1]) for (let i = 0; i < 3; i++) k.ball(s * (0.56 + (who === 'girl' ? 0.08 : 0)), 0.3 - i * 0.23, 0.02, 0.17, hair);
      if (who === 'grandmother') k.ball(0, 1.14, -0.16, 0.3, hair);
      if (cut === 'curly') for (let i = 0; i < 9; i++) k.ball(Math.cos(i * 0.7) * 0.42, 1 + (i % 2) * 0.1, Math.sin(i * 0.7) * 0.4, 0.25, hair); if (cut === 'spiky') for (let i = 0; i < 5; i++) k.drum(-0.4 + i * 0.2, 0.98, (i % 2) * 0.24 - 0.1, 0.01, 0.16, 0.36, hair, { sides: 6 }); if (cut === 'bun' && who !== 'grandmother') k.ball(0, 1.16, -0.16, 0.28, hair);
      if (wear ? wear.includes('cap') : !female && seed % 2 === 0 && who !== 'student' && who !== 'doctor') k.box(0, 0.72, -0.02, 1.12, 0.34, 1.06, '#d1342f', '', { round: 0.1 }).box(0, 0.7, 0.68, 0.96, 0.08, 0.52, '#d1342f', '', { round: 0.03 }); // a cap
    }
  });
  if (wear?.includes('glasses')) { const k = new Kit(); for (const x of [-0.21, 0.21]) k.add(new T.TorusGeometry(0.17, 0.018, 8, 36), { at: [x, 0.5, 0.5], color: '#2a2438' }); k.box(0, 0.49, 0.5, 0.1, 0.04, 0.04, '#2a2438', '', { ink: false }); head.add(k.done()); }
  head.children[0].receiveShadow = false; // a hat would leave the face in the dark
  const face = board(0.86, 0.86, CELL * 4, CELL * 2, faceSheet(feel, old), { clear: true });
  face.material.map.repeat.set(0.25, 0.5); face.position.set(0, 0.42, 0.452); face.receiveShadow = false; head.add(face);
  if (old || who === 'teacher') { const glasses = board(0.86, 0.86, 256, 256, (c) => { Object.assign(c, { strokeStyle: old ? '#5a4a8a' : INK, lineWidth: 9 }); for (const s of [-1, 1]) { c.beginPath(); c.arc(128 + s * 50, 112, 38, 0, 7); c.stroke(); } c.beginPath(); c.moveTo(116, 108); c.lineTo(140, 108); c.stroke(); }, { clear: true }); glasses.position.set(0, 0.42, 0.47); head.add(glasses); }
  if (['boy', 'girl'].includes(who)) { root.scale.setScalar(0.74); head.scale.setScalar(1.16); }
  if (who === 'student') root.scale.setScalar(0.86);
  comeAlive(root, { body, head, armL, armR, legL, legR, face, before: earlier(feel, face, (f) => board(0.86, 0.86, CELL * 4, CELL * 2, faceSheet(f, old), { clear: true })), elbowL, elbowR, kneeL, kneeR, handR }, { feel, seed, neck: 2.16, deed });
  return root;
}
/* ---------- the same people in the pixel look: a cube for a head and long straight limbs, with a coarse face ---------- */

const P = 3 / 32; // one dot
function pixelFaces(feel, look) {
  return (c) => {
    for (let row = 0; row < 2; row++) for (let col = 0; col < 4; col++) {
      c.save(); c.translate(col * CELL, row * CELL); c.scale(CELL / 16, CELL / 16);
      const dot = (x, y, w, h, color) => { c.fillStyle = color; c.fillRect(x, y, w, h); };
      for (const s of [0, 1]) {
        const x = s ? 9 : 3;
        const in1 = s ? 9 : 5; // the dots next to the nose
        if (feel === 'happy' && row) dot(x, 7, 4, 1, INK);
        else if (row) dot(x, 8, 4, 1, INK);
        else { const tall = feel === 'shock' ? 4 : 3; dot(x, 9 - tall, 4, tall, '#fff'); dot(s ? 9 : 5, 9 - tall + (feel === 'shock' ? 1 : 0), 2, feel === 'shock' ? 2 : tall, s === 1 && look.old ? '#4a6a8a' : ['#3a6ad8', '#4a2f24', '#2f8f5b'][look.eyes % 3]); if (feel === 'doubt' || feel === 'angry') dot(x, 6, 4, 1, look.skinDark); }
        const y = { shock: 3, sad: 4, angry: 5, happy: 4 }[feel] || 4;
        dot(x, y, 4, 1, look.brow); if (feel === 'angry') dot(in1, y + 1, 2, 1, look.brow); if (['sad', 'shock', 'fear'].includes(feel)) dot(in1, y - 1, 2, 1, look.brow);
        if (look.old && !look.glasses) { dot(x - 1, 5, 6, 1, '#4b4668'); dot(x - 1, 9, 6, 1, '#4b4668'); dot(s ? 14 : 2, 5, 1, 5, '#4b4668'); }
      }
      dot(7, 9, 2, 1, look.skinDark);
      const o = [0, 1, 2, 3][col];
      const red = look.lip;
      if (['sad', 'fear'].includes(feel) && !o) { dot(5, 12, 6, 1, red); dot(4, 13, 1, 1, red); dot(11, 13, 1, 1, red); } else if (feel === 'happy') { dot(4, 11, 8, 1, o ? INK : red); if (!o) { dot(3, 10, 1, 1, red); dot(12, 10, 1, 1, red); } else { dot(5, 12, 6, 1, '#fff'); if (o > 1) dot(5, 13, 6, o - 1, '#c4404a'); } } else if (feel === 'plain' && !o) { dot(5, 12, 6, 1, red); dot(4, 11, 1, 1, red); dot(11, 11, 1, 1, red); } else { dot(5, 12, 6, 1, o ? INK : red); if (o) dot(5, 13, 6, Math.min(2, o), o > 1 ? '#7c1f2a' : INK); }
      if (feel === 'happy') { dot(1, 10, 2, 1, look.blush); dot(13, 10, 2, 1, look.blush); }
      if (feel === 'sad') dot(13, 9 + col, 1, 2, '#58b8ff');
      if (look.beard) { dot(2, 11, 2, 4, look.brow); dot(12, 11, 2, 4, look.brow); dot(4, 14, 8, 2, look.brow); }
      c.restore();
    }
  };
}
const darker = (color, by = 0.82) => `#${new T.Color(color).multiplyScalar(by).getHexString()}`;
function pixelBody(look, feel, seed, deed) {
  const { who, top, legs, skin, hair, old, wear, cut } = look;
  const female = ['woman', 'girl', 'teacher', 'grandmother'].includes(who) || Boolean(look.she);
  const army = who === 'soldier';
  const root = new T.Group();
  const part = (y, x, build) => { const k = new Kit({ lines: true }); build(k); const g = k.done(); g.position.set(x, y, 0); root.add(g); return g; };
  const shirt = army ? '#8a7a3c' : top; const pants = army ? '#7a6c34' : legs;
  const hips = 12 * P; const neck = 24 * P;
  const below = (g, y, build) => { const k = new Kit({ lines: true }); build(k); const one = k.done(); one.position.set(0, y, 0); g.add(one); return one; };
  const cloth = female && !old ? skin : pants; const leg = (side) => { const g = part(hips, side * 2 * P, (k) => k.box(0, -6 * P, 0, 3.96 * P, 6 * P, 4 * P, cloth)); return [g, below(g, -6 * P, (k) => k.box(0, -6 * P, 0, 3.96 * P, 6 * P, 4 * P, cloth).box(0, -6 * P, 0, 4.2 * P, 2.4 * P, 4.3 * P, '#4a3328'))]; };
  const [legL, kneeL] = leg(-1); const [legR, kneeR] = leg(1);
  const body = part(hips, 0, (k) => {
    k.box(0, 0, 0, 8 * P, 12 * P, 4 * P, shirt).box(0, 0, 0, 8.2 * P, 1.2 * P, 4.2 * P, female ? darker(shirt) : '#4a3328');
    if (female) k.box(0, -5 * P, 0, 8.8 * P, 6 * P, 5 * P, old ? '#7d6bb0' : darker(shirt, 0.92));
    if (['man', 'farmer', 'grandfather', 'soldier'].includes(who)) k.box(0, 1.4 * P, 2 * P, 2.2 * P, 10 * P, 0.3 * P, '#fff4dc', '', { ink: false }).box(-2.6 * P, 7 * P, 2 * P, 2 * P, 2 * P, 0.4 * P, darker(shirt), '', { ink: false }).box(2.6 * P, 7 * P, 2 * P, 2 * P, 2 * P, 0.4 * P, darker(shirt), '', { ink: false });
    if (who === 'farmer') k.box(0, 10.4 * P, 0, 8.6 * P, 2.2 * P, 4.8 * P, '#d8342a').box(1.2 * P, 5 * P, 2.2 * P, 2 * P, 6 * P, 0.6 * P, '#d8342a');
    if (who === 'worker') k.box(-2.4 * P, 0, 2 * P, 1.2 * P, 12 * P, 0.4 * P, '#ffe14a', '', { ink: false }).box(2.4 * P, 0, 2 * P, 1.2 * P, 12 * P, 0.4 * P, '#ffe14a', '', { ink: false }).box(0, 4 * P, 2 * P, 8 * P, 1.2 * P, 0.4 * P, '#ffe14a', '', { ink: false });
    if (who === 'cook') k.box(0, -4 * P, 2.1 * P, 6 * P, 13 * P, 0.4 * P, '#ffffff');
    if (who === 'doctor') k.box(-2.7 * P, 0, 2 * P, 2.7 * P, 12 * P, 0.4 * P, '#ffffff').box(2.7 * P, 0, 2 * P, 2.7 * P, 12 * P, 0.4 * P, '#ffffff').box(2.4 * P, 8 * P, 2.3 * P, 1.8 * P, 0.6 * P, 0.3 * P, '#e23b45', '', { ink: false }).box(2.4 * P, 7.4 * P, 2.3 * P, 0.6 * P, 1.8 * P, 0.3 * P, '#e23b45', '', { ink: false });
    if (['boy', 'student'].includes(who)) k.box(0, 1 * P, -3 * P, 6.4 * P, 9 * P, 3 * P, '#d8342a').box(-2.4 * P, 1 * P, 2 * P, 1 * P, 11 * P, 0.4 * P, '#a82a22', '', { ink: false }).box(2.4 * P, 1 * P, 2 * P, 1 * P, 11 * P, 0.4 * P, '#a82a22', '', { ink: false });
  });
  const arm = (side) => { const g = part(23 * P, side * 6 * P, (k) => k.box(0, -5 * P, 0, 4 * P, 6 * P, 4 * P, shirt)); return [g, below(g, -5 * P, (k) => k.box(0, -6 * P, 0, 3.9 * P, 6 * P, 3.9 * P, army || who === 'doctor' ? shirt : skin).box(0, -6.1 * P, 0, 3.95 * P, 2 * P, 3.95 * P, skin, '', { ink: false }))]; };
  const [armL, elbowL] = arm(-1); const [armR, elbowR] = arm(1); const handR = palm(elbowR, -5.4 * P);
  const head = part(neck, 0, (k) => {
    k.box(0, 0, 0, 8 * P, 8 * P, 8 * P, skin);
    const back = (low) => { k.box(0, low * P, -3.9 * P, 8.5 * P, (8.4 - low) * P, 1.2 * P, hair); for (const s of [-1, 1]) k.box(s * 4 * P, Math.max(low, 3) * P, -1 * P, 0.7 * P, (8 - Math.max(low, 3)) * P, 6 * P, hair, '', { ink: false }); };
    if (who === 'farmer') { back(3); k.box(0, 6.6 * P, 0, 15 * P, 1 * P, 15 * P, '#efd070', 'plank').box(0, 7.4 * P, 0, 8.8 * P, 3.4 * P, 8.8 * P, '#efd070', 'plank').box(0, 7.4 * P, 0, 9 * P, 1 * P, 9 * P, '#a5432f'); } else if (army) { back(4); k.box(0, 6.4 * P, 0, 9 * P, 2.8 * P, 9 * P, '#6f7a34').box(0, 6.2 * P, 2.4 * P, 9.4 * P, 0.8 * P, 8.4 * P, '#5a6429'); } else if (who === 'cook') { back(4); k.box(0, 7 * P, 0, 8.8 * P, 2 * P, 8.8 * P, '#fff').box(0, 9 * P, 0, 10 * P, 4 * P, 10 * P, '#fff'); } else if (who === 'worker') { back(4); k.box(0, 6.4 * P, 0, 9 * P, 3 * P, 9 * P, '#ffc81e').box(0, 6.2 * P, 1 * P, 10 * P, 0.8 * P, 10.6 * P, '#ffc81e'); } else if (who === 'grandfather') back(2); else {
      k.box(0, 7 * P, 0, 8.6 * P, 1.8 * P, 8.6 * P, hair).box(0, 6 * P, 3.8 * P, 8.6 * P, 1.6 * P, 1 * P, hair, '', { ink: false });
      back(female && !old ? -4 : 2);
      if (who === 'girl') for (const s of [-1, 1]) k.box(s * 5 * P, 0, -1 * P, 2 * P, 5 * P, 2 * P, hair).box(s * 5 * P, 5 * P, -1 * P, 2.2 * P, 1 * P, 2.2 * P, '#ee4a78');
      if (who === 'grandmother' || cut === 'bun') k.box(0, 8.6 * P, -1.6 * P, 4 * P, 3 * P, 4 * P, hair);
      if (cut === 'curly') for (const [x, y, z] of [[-3, 8, 2], [0, 8.6, 3], [3, 8, 2], [-3, 8.4, -2], [0.4, 9, -1], [3, 8.4, -2], [-4.4, 5.4, 0], [4.4, 5.4, 0], [-4.2, 6.6, -3], [4.2, 6.6, -3]]) k.box(x * P, y * P, z * P, 3 * P, 2.4 * P, 3 * P, hair, '', { ink: false });
      if (cut === 'spiky') for (const [x, z, h] of [[-3, 1, 2], [-1, 2.4, 3], [1.4, 1, 3.4], [3.2, 2, 2], [0, -2.4, 2.6], [-2.6, -2, 2]]) k.box(x * P, 8.4 * P, z * P, 1.6 * P, h * P, 1.6 * P, hair, '', { ink: false });
      if (wear?.includes('bow')) for (const s of [-1, 1]) k.box((2.6 + s * 1.3) * P, 8.4 * P, 2 * P, 2 * P, 2 * P, 1.2 * P, '#ee4a78', '', { ink: false });
      if (wear ? wear.includes('cap') : who === 'man' && seed % 2 === 0) k.box(0, 6.4 * P, 0, 9 * P, 3 * P, 9 * P, '#d8342a').box(0, 6.2 * P, 6 * P, 8 * P, 0.8 * P, 4 * P, '#d8342a');
    }
  });
  if (wear?.includes('glasses')) { const k = new Kit({ lines: true }); const rim = (x, y, w, h) => k.box(x * P, y * P, 4.5 * P, w * P, h * P, 0.5 * P, '#241f30', '', { ink: false }); for (const s of [-1, 1]) { rim(s * 2, 5.1, 3, 0.45); rim(s * 2, 2.7, 3, 0.45); rim(s * 0.7, 2.7, 0.45, 2.8); rim(s * 3.3, 2.7, 0.45, 2.8); k.box(s * 4.3 * P, 4.4 * P, 1.6 * P, 0.5 * P, 0.5 * P, 6 * P, '#241f30', '', { ink: false }); } rim(0, 4.3, 1.2, 0.45); head.add(k.done()); }
  if (look.clothes && !army) { // what somebody with a look of his own has on
    const k = new Kit({ lines: true }); const flat = { ink: false }; const c = look.clothes; const light = `#${new T.Color(shirt).lerp(new T.Color('#ffffff'), 0.55).getHexString()}`; const low = darker(shirt, 0.72);
    if (c === 'striped') for (const y of [2.4, 5.4, 8.4]) k.box(0, y * P, 0, 8.16 * P, 1.3 * P, 4.16 * P, light, '', flat);
    if (c === 'checkered') { for (const y of [3, 7]) k.box(0, y * P, 0, 8.14 * P, 0.9 * P, 4.14 * P, low, '', flat); for (const x of [-2.4, 2.4]) k.box(x * P, 1.2 * P, 0, 0.9 * P, 10.7 * P, 4.18 * P, low, '', flat); }
    if (c === 'hoodie') k.box(0, 10.4 * P, -0.9 * P, 8.8 * P, 2.4 * P, 4.6 * P, low).box(0, 2 * P, 2.1 * P, 5.4 * P, 3 * P, 0.5 * P, low, '', flat).box(-1 * P, 7.6 * P, 2.2 * P, 0.4 * P, 3 * P, 0.4 * P, '#ffffff', '', flat).box(1 * P, 7.6 * P, 2.2 * P, 0.4 * P, 3 * P, 0.4 * P, '#ffffff', '', flat);
    if (c === 'jacket' || c === 'coat') k.box(0, 1.3 * P, 2.05 * P, 2.4 * P, 10.6 * P, 0.4 * P, c === 'coat' ? '#8fc4e8' : '#f4f0e8', '', flat).box(-2 * P, 1.3 * P, 2.1 * P, 0.7 * P, 10.6 * P, 0.5 * P, low, '', flat).box(2 * P, 1.3 * P, 2.1 * P, 0.7 * P, 10.6 * P, 0.5 * P, low, '', flat);
    if (['polo', 'uniform', 'barong'].includes(c)) { k.box(0, 11 * P, 0, 5 * P, 1.1 * P, 4.5 * P, '#ffffff', '', flat); if (c === 'uniform') k.box(0, 5 * P, 2.1 * P, 1.2 * P, 6 * P, 0.4 * P, '#27408f', '', flat); else for (const y of [4, 6.4, 8.8]) k.box(0, y * P, 2.1 * P, 0.6 * P, 0.6 * P, 0.4 * P, c === 'barong' ? '#c8b27a' : '#ffffff', '', flat); }
    if (c === 'duster') for (const [x, y] of [[-2.6, 3], [0.4, 5], [2.8, 2.4], [-1.6, 8], [2.4, 8.6]]) k.box(x * P, y * P, 2.05 * P, 1.2 * P, 1.2 * P, 0.4 * P, '#ffe27a', '', flat);
    body.add(k.done());
  }
  if (wear?.length) {
    const k = new Kit({ lines: true }); const flat = { ink: false };
    if (wear.includes('straw_hat') && who !== 'farmer') k.box(0, 6.6 * P, 0, 14 * P, 1 * P, 14 * P, '#efd070', 'plank').box(0, 7.4 * P, 0, 9.4 * P, 3.4 * P, 9.4 * P, '#efd070', 'plank').box(0, 7.4 * P, 0, 9.6 * P, 1 * P, 9.6 * P, '#a5432f');
    if (wear.includes('crown')) { k.box(0, 8.6 * P, 0, 8.8 * P, 1.6 * P, 8.8 * P, '#f4c542'); for (const [x, z] of [[-3.6, 3.6], [0, 3.6], [3.6, 3.6], [-3.6, -3.6], [3.6, -3.6], [-3.6, 0], [3.6, 0]]) k.box(x * P, 10 * P, z * P, 1.5 * P, 2 * P, 1.5 * P, '#f4c542', '', flat); }
    if (wear.includes('headphones')) { k.box(0, 9 * P, 0, 10 * P, 1 * P, 1.6 * P, '#2a2f45'); for (const s of [-1, 1]) k.box(s * 4.8 * P, 3 * P, 0, 1.6 * P, 6.6 * P, 1.6 * P, '#2a2f45', '', flat).box(s * 5 * P, 2.2 * P, 0, 1.8 * P, 3.6 * P, 3.6 * P, '#18b39a'); }
    if (wear.includes('headscarf')) k.box(0, 6.4 * P, -0.2 * P, 9.2 * P, 2.7 * P, 9 * P, '#d8486e').box(0, -0.6 * P, -4.3 * P, 8.8 * P, 8 * P, 1.2 * P, '#d8486e');
    if (wear.includes('hood')) { k.box(0, 7 * P, -0.3 * P, 9.6 * P, 2.4 * P, 9.2 * P, darker(shirt)).box(0, -0.2 * P, -4.4 * P, 9.6 * P, 8 * P, 1.4 * P, darker(shirt)); for (const s of [-1, 1]) k.box(s * 4.6 * P, -0.2 * P, -0.8 * P, 0.9 * P, 8 * P, 7.6 * P, darker(shirt), '', flat); }
    if (wear.includes('beard') && who !== 'grandfather') { k.box(0, -0.4 * P, 4 * P, 7 * P, 1.7 * P, 0.9 * P, hair, '', flat); for (const s of [-1, 1]) k.box(s * 3.7 * P, 0.2 * P, 3.6 * P, 1 * P, 3.6 * P, 1.4 * P, hair, '', flat); }
    if (wear.includes('earrings')) for (const s of [-1, 1]) k.box(s * 4.3 * P, 1.6 * P, 0.6 * P, 0.7 * P, 1.1 * P, 0.7 * P, '#ffd257', '', flat);
    if (wear.includes('eyepatch')) k.box(2 * P, 2.8 * P, 4.4 * P, 3 * P, 2.6 * P, 0.5 * P, '#1d1a24', '', flat).box(0, 5 * P, 4.3 * P, 8.2 * P, 0.6 * P, 0.4 * P, '#1d1a24', '', flat);
    head.add(k.done());
  }
  if (wear?.includes('moustache')) { const k = new Kit({ lines: true }); k.box(0, 2.1 * P, 4.3 * P, 4 * P, 0.8 * P, 0.6 * P, hair, '', { ink: false }); head.add(k.done()); }
  head.children[0].receiveShadow = false;
  const faceOf_ = (f) => board(8 * P, 8 * P, CELL * 4, CELL * 2, pixelFaces(f, { old, skinDark: darker(skin), lip: `#${new T.Color(skin).lerp(new T.Color('#5e0f1c'), 0.72).getHexString()}`, blush: `#${new T.Color(skin).lerp(new T.Color('#ff6a6a'), 0.45).getHexString()}`, glasses: wear?.includes('glasses'), brow: old ? '#b9b4c4' : hair, eyes: seed, beard: who === 'grandfather' }), { clear: true, dotsPer: 32 / (8 * P) * 2 }); const face = faceOf_(feel);
  face.material.map.repeat.set(0.25, 0.5); face.position.set(0, 4 * P, 4.06 * P); face.receiveShadow = false; head.add(face);
  if (['boy', 'girl'].includes(who)) { root.scale.setScalar(0.72); head.scale.setScalar(1.2); }
  if (who === 'student') root.scale.setScalar(0.86);
  comeAlive(root, { body, head, armL, armR, legL, legR, face, before: earlier(feel, face, faceOf_), elbowL, elbowR, kneeL, kneeR, handR }, { feel, seed, neck, deed });
  return root;
}
// People in the background, all different.
export const extra = (n, feel, deed = '') => somebody({ who: ['man', 'woman', 'boy', 'woman', 'student', 'girl', 'man'][n % 7], top: TOPS[(n * 3 + 1) % TOPS.length], legs: ['#3b4a78', '#5a3c4a', '#2f6d68'][n % 3], skin: ['#f0c49c', '#c98a5e', '#dca47a'][n % 3], hair: HAIR[(n * 5) % HAIR.length] }, feel, n * 2 + 1, deed);
