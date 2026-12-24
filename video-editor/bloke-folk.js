// The people of the 3D block world: a square head with a drawn face, a body, arms and legs that turn at the joints.
import { Kit, T, board } from './bloke-kit.js';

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
        const inner = { sad: -11, angry: 13, shock: -4, doubt: s > 0 ? -7 : 5 }[feel] || 0; // how far the end near the nose goes down
        const up = feel === 'shock' ? -70 : -56;
        path(x - s * 22, up + inner, x + s * 22, up - inner * 0.5);
        if (old) { c.lineWidth = 4; path(x - 18, 18, x, 25, x + 18, 18); c.lineWidth = 8; }
      }
      // the mouth: shut, a little, half, wide
      const o = [0, 9, 19, 30][col];
      const [w, y] = [feel === 'happy' ? 38 : 24, 46];
      if (!o) { if (feel === 'happy') path(-w, y - 8, 0, y + 20, w, y - 8); else if (feel === 'sad') path(-w, y + 12, 0, y - 10, w, y + 12); else path(-w * 0.7, y, w * 0.7, y); } else {
        c.fillStyle = '#7c1f3a'; c.beginPath();
        if (feel === 'happy') { c.moveTo(-w, y - 10); c.lineTo(w, y - 10); c.quadraticCurveTo(w * 0.8, y + o * 1.5, 0, y + o * 1.5); c.quadraticCurveTo(-w * 0.8, y + o * 1.5, -w, y - 10); } else c.ellipse(0, y + o * 0.3, w * 0.82, o, 0, 0, 7);
        c.closePath(); c.fill(); c.save(); c.clip(); c.fillStyle = '#fff'; c.fillRect(-w, y - 40, w * 2, feel === 'happy' ? 38 : 30 - o * 0.4); c.fillStyle = '#ee6b82'; c.beginPath(); c.ellipse(0, y + o * 1.25, w * 0.6, o * 0.55, 0, 0, 7); c.fill(); c.restore(); c.stroke();
      }
      if (feel === 'sad') { c.fillStyle = '#6cc4ff'; c.lineWidth = 5; c.beginPath(); c.ellipse(58, 26 + col * 9, 8, 12, 0, 0, 7); c.fill(); c.stroke(); }
      c.restore();
    }
  };
}

/* ---------- somebody ---------- */

export function lookOf(p, seed) { // colours for a person of the script
  const old = ['grandmother', 'grandfather'].includes(p.who);
  return { who: p.who || 'man', top: p.top === '#ffffff' ? '#eef0ff' : p.top || TOPS[seed % TOPS.length], legs: p.legs || '#3b4a78', skin: p.skin || '#f0c49c', hair: old ? '#cfccdc' : HAIR[seed % HAIR.length], old };
}
export function somebody(look, feel, seed = 0) {
  const { who, top, legs, skin, hair, old } = look;
  const female = ['woman', 'girl', 'teacher', 'grandmother'].includes(who);
  const long = female && !old;
  const root = new T.Group();
  const part = (y, x, build) => { const k = new Kit(); build(k); const g = k.done(); g.position.set(x, y, 0); root.add(g); return g; };
  const leg = (side) => part(1, side * 0.29, (k) => k.box(0, -0.84, 0, 0.55, 0.86, 0.6, female && !old ? skin : legs, '', { round: 0.05 }).box(0, -1, 0.05, 0.58, 0.2, 0.72, who === 'girl' ? '#c43a5c' : '#3a2433', '', { round: 0.04 }));
  const legL = leg(-1); const legR = leg(1);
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
  const arm = (side) => part(2.06, side * 0.87, (k) => k.box(0, -0.72, 0, 0.54, 0.82, 0.6, top, '', { round: 0.06 }).box(0, -1.08, 0, 0.5, 0.38, 0.56, skin, '', { round: 0.05 }));
  const armL = arm(-1); const armR = arm(1);
  const head = part(2.16, 0, (k) => {
    k.box(0, 0, 0, 0.96, 0.88, 0.88, skin, '', { round: 0.12 });
    const side = (h, y) => { for (const s of [-1, 1]) k.box(s * 0.5, y, -0.12, 0.14, h, 0.6, hair, '', { round: 0.04 }); };
    if (who === 'cook') k.box(0, 0.8, 0, 1.04, 0.2, 0.98, '#fff', '', { round: 0.04 }).box(0, 0.98, 0, 1.2, 0.42, 1.12, '#fff', '', { round: 0.16 });
    else if (who === 'farmer') { side(0.4, 0.4); k.drum(0, 0.74, 0, 0.98, 1.04, 0.1, '#e6bd5a', { sides: 18 }).drum(0, 0.8, 0, 0.36, 0.6, 0.42, '#e6bd5a', { sides: 14 }).drum(0, 0.84, 0, 0.57, 0.6, 0.1, '#a5432f', { sides: 14 }); } else if (who === 'worker') { side(0.3, 0.42); k.box(0, 0.7, 0, 1.12, 0.36, 1.06, '#f7c21e', '', { round: 0.14 }).box(0, 0.68, 0.2, 1.22, 0.1, 1.2, '#f7c21e', '', { round: 0.03 }).box(0, 1.02, 0, 0.24, 0.1, 1, '#ffde6b'); } else if (who === 'grandfather') { side(0.4, 0.2); k.box(0, 0.26, -0.42, 0.98, 0.4, 0.14, hair, '', { round: 0.04 }); } else {
      k.box(0, 0.76, -0.02, 1.08, 0.26, 1.02, hair, '', { round: 0.08 }).box(0, 0.1, -0.42, 1.04, 0.72, 0.18, hair, '', { round: 0.05 });
      side(long ? 0.5 : 0.36, long ? 0.34 : 0.46);
      if (long) for (const s of [-1, 1]) for (let i = 0; i < 3; i++) k.ball(s * (0.56 + (who === 'girl' ? 0.08 : 0)), 0.3 - i * 0.23, 0.02, 0.17, hair);
      if (who === 'grandmother') k.ball(0, 1.14, -0.16, 0.3, hair);
      if (!female && seed % 2 === 0 && who !== 'student' && who !== 'doctor') k.box(0, 0.72, -0.02, 1.12, 0.34, 1.06, '#d1342f', '', { round: 0.1 }).box(0, 0.7, 0.68, 0.96, 0.08, 0.52, '#d1342f', '', { round: 0.03 }); // a cap
    }
  });
  head.children[0].receiveShadow = false; // a hat would leave the face in the dark
  const face = board(0.86, 0.86, CELL * 4, CELL * 2, faceSheet(feel, old), { clear: true });
  face.material.map.repeat.set(0.25, 0.5); face.position.set(0, 0.42, 0.452); face.receiveShadow = false; head.add(face);
  if (old || who === 'teacher') { const glasses = board(0.86, 0.86, 256, 256, (c) => { Object.assign(c, { strokeStyle: old ? '#5a4a8a' : INK, lineWidth: 9 }); for (const s of [-1, 1]) { c.beginPath(); c.arc(128 + s * 50, 112, 38, 0, 7); c.stroke(); } c.beginPath(); c.moveTo(116, 108); c.lineTo(140, 108); c.stroke(); }, { clear: true }); glasses.position.set(0, 0.42, 0.47); head.add(glasses); }
  if (['boy', 'girl'].includes(who)) { root.scale.setScalar(0.74); head.scale.setScalar(1.16); }
  if (who === 'student') root.scale.setScalar(0.86);
  const tilt = (a, x, z = 0) => { a.rotation.x = x; a.rotation.z = z; };
  // act: what the body does; talks: the mouth goes; at: a time in seconds.
  root.userData.move = (t, act, talks, walk = 0) => {
    const b = t * 2.2 + seed;
    body.scale.y = 1 + sin(b) * 0.008; head.position.y = 2.16 + sin(b) * 0.012;
    head.rotation.set(sin(b * 0.7) * 0.04 + (feel === 'sad' ? 0.2 : 0), sin(b * 0.45) * 0.13, sin(b * 0.6) * 0.035);
    root.position.y = 0;
    const step = walk ? sin(t * 8.5) * 0.75 * walk : 0;
    legL.rotation.x = step; legR.rotation.x = -step;
    tilt(armL, -step * 0.9 + sin(b) * 0.05, -0.07); tilt(armR, step * 0.9 - sin(b) * 0.05, 0.07);
    const shake = sin(t * 9);
    if (act === 'cheer') { tilt(armL, -2.75 + shake * 0.22, -0.28); tilt(armR, -2.75 - shake * 0.22, 0.28); root.position.y = abs(sin(t * 7 + seed)) * 0.26; } else if (act === 'surprised') { tilt(armL, -2.5 + sin(t * 24) * 0.04, -0.42); tilt(armR, -2.5 + cos(t * 24) * 0.04, 0.42); head.rotation.x -= 0.1; } else if (act === 'point') tilt(armR, -1.5 + shake * 0.05, -0.12); else if (act === 'think') { tilt(armR, -1.7, -0.5); head.rotation.z += 0.12; } else if (act === 'hold') { tilt(armL, -1.25, 0.24); tilt(armR, -1.25, -0.24); } else if (act === 'work') { tilt(armL, -1.1 + sin(t * 10) * 0.3, 0.2); tilt(armR, -1.1 + cos(t * 10) * 0.3, -0.2); } else if (act === 'sad') { tilt(armL, -0.25, 0.05); tilt(armR, -0.25, -0.05); } else if (!walk && talks) { tilt(armR, -0.85 + sin(t * 3.1) * 0.35, 0.22 + sin(t * 2.3) * 0.12); tilt(armL, -0.3 + sin(t * 2.4 + 1) * 0.25, -0.16); }
    const open = talks ? Math.min(3, Math.floor(abs(sin(t * 10.5) * 0.7 + sin(t * 6.1) * 0.4) * 3.6)) : act === 'surprised' ? 3 : 0;
    face.material.map.offset.set(open * 0.25, (t + seed * 0.7) % 2.9 > 2.76 && feel !== 'shock' || root.userData.asleep ? 0 : 0.5);
  };
  return root;
}
// People in the background, all different.
export const extra = (n, feel) => somebody({ who: ['man', 'woman', 'boy', 'woman', 'student', 'girl', 'man'][n % 7], top: TOPS[(n * 3 + 1) % TOPS.length], legs: ['#3b4a78', '#5a3c4a', '#2f6d68'][n % 3], skin: ['#f0c49c', '#c98a5e', '#dca47a'][n % 3], hair: HAIR[(n * 5) % HAIR.length] }, feel, n * 2 + 1);
