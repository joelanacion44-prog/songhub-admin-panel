// The people of the toy look, in the manner of the block games children play: a body and limbs of rounded plastic blocks that bend at elbow and knee, a head like a short round tin, and a face that is a printed picture.
// Feet at 0, hips at 1, neck at 2.16, eyes near 2.6: the same as the other people of the block world, so that its cameras and its doings fit.
import { board, Kit, T } from './bloke-kit.js';
import { comeAlive } from './bloke-folk.js';
import { feelAt, TURN } from './acting.js';
import { CLOTHES, CUTS, SKIRTS, wearOn } from './film-folk.js';
import { swinging } from './gestures.js';

const { sin, cos, PI } = Math; const CELL = 256; const DARK = '#1b1822'; const R = 0.52; // of the head
const mixed = (a, b, k) => `#${new T.Color(a).lerp(new T.Color(b), k).getHexString()}`;
const made = (build) => { const k = new Kit(); build(k); return k.done(); };
const at = (parent, x, y, z, build) => { const g = new T.Group(); g.position.set(x, y, z); if (build) g.add(made(build)); parent.add(g); return g; };

// The printed face: four openings of the mouth, with open eyes above and closed ones below.
const faces = (feel, { girl, old, brow }) => (c) => {
  for (let row = 0; row < 2; row++) for (let col = 0; col < 4; col++) {
    c.save(); c.translate(col * CELL + 128, row * CELL + 128); Object.assign(c, { lineCap: 'round', lineJoin: 'round' });
    for (const s of [-1, 1]) {
      const x = s * 47; const big = feel === 'shock' ? 1.2 : feel === 'happy' ? 1.02 : 1;
      if (row) { c.strokeStyle = DARK; c.lineWidth = 8; c.beginPath(); c.arc(x, feel === 'happy' ? -10 : -30, 19, feel === 'happy' ? PI * 1.12 : PI * 0.12, feel === 'happy' ? PI * 1.88 : PI * 0.88); c.stroke(); } else {
        if (feel === 'shock') { c.fillStyle = '#ffffff'; c.beginPath(); c.ellipse(x, -20, 26, 34, 0, 0, 7); c.fill(); c.strokeStyle = DARK; c.lineWidth = 6; c.stroke(); }
        c.fillStyle = DARK; c.beginPath(); c.ellipse(x, -20, feel === 'shock' ? 11 : 16 * big, feel === 'shock' ? 15 : 26 * big, 0, 0, 7); c.fill(); c.fillStyle = '#ffffff'; c.beginPath(); c.ellipse(x - 5, -30, feel === 'shock' ? 4 : 6, feel === 'shock' ? 5 : 9, 0, 0, 7); c.fill();
      }
      if (girl && !old) { c.strokeStyle = DARK; c.lineWidth = 6; for (const n of [0, 1]) { c.beginPath(); c.moveTo(x + s * (14 + n * 2), (row ? -24 : -34) + n * 11); c.lineTo(x + s * (27 + n), (row ? -30 : -44) + n * 14); c.stroke(); } }
      const [out, inner] = { fear: [-58, -80], angry: [-68, -50], sad: [-54, -72], shock: [-76, -84], doubt: s > 0 ? [-78, -72] : [-60, -58], happy: [-66, -72] }[feel] || [-64, -66]; c.strokeStyle = brow; c.lineWidth = girl ? 8 : 11; c.beginPath(); c.moveTo(x + s * 23, out); c.quadraticCurveTo(x, (out + inner) / 2 - (feel === 'angry' ? 0 : 6), x - s * 19, inner); c.stroke();
      if (feel === 'happy' || girl) { c.fillStyle = 'rgba(240,96,96,.3)'; c.beginPath(); c.ellipse(s * 78, 18, 17, 11, 0, 0, 7); c.fill(); }
    }
    const o = [0, 13, 25, 38][col]; const w = { happy: 40, shock: 20, sad: 26, angry: 28 }[feel] || 27; c.strokeStyle = DARK; c.lineWidth = 8; c.beginPath();
    if (!o) { if (feel === 'happy') { c.moveTo(-w, 34); c.quadraticCurveTo(0, 74, w, 34); } else if (feel === 'sad') { c.moveTo(-w, 60); c.quadraticCurveTo(0, 32, w, 60); } else if (feel === 'angry') { c.moveTo(-w, 52); c.lineTo(w, 46); } else if (feel === 'shock') c.ellipse(0, 52, 9, 11, 0, 0, 7); else if (feel === 'fear') { c.moveTo(-w * 0.8, 58); c.quadraticCurveTo(0, 38, w * 0.8, 58); } else if (feel === 'doubt') { c.moveTo(-w, 50); c.quadraticCurveTo(-4, 40, w, 52); } else { c.moveTo(-w, 42); c.quadraticCurveTo(0, 60, w, 42); } c.stroke(); } else {
      if (['shock', 'sad', 'fear'].includes(feel)) c.ellipse(0, 52, w * 0.9, 7 + o * 0.62, 0, 0, 7); else { c.moveTo(-w, 36); c.quadraticCurveTo(0, 44, w, 36); c.quadraticCurveTo(w * 0.85, 40 + o * 1.35, 0, 42 + o * 1.35); c.quadraticCurveTo(-w * 0.85, 40 + o * 1.35, -w, 36); }
      c.closePath(); c.fillStyle = '#6b1626'; c.fill(); c.save(); c.clip(); c.fillStyle = '#ffffff'; if (feel !== 'shock') c.fillRect(-w, 28, w * 2, 17); c.fillStyle = '#ee6b7c'; c.beginPath(); c.ellipse(0, 50 + o * 1.05, w * 0.6, o * 0.5, 0, 0, 7); c.fill(); c.restore(); c.stroke();
    }
    if (old) { c.strokeStyle = 'rgba(60,30,20,.35)'; c.lineWidth = 4; for (const s of [-1, 1]) { c.beginPath(); c.arc(s * 47, 8, 18, 0.35, PI - 0.35); c.stroke(); } }
    if (feel === 'sad') { c.fillStyle = '#6cc8ff'; c.beginPath(); c.ellipse(56, 16 + col * 10, 7, 11, 0, 0, 7); c.fill(); }
    c.restore();
  }
};
// It lies round the head.
function printed(feel, more) {
  const m = board(0.96, 0.96, CELL * 4, CELL * 2, faces(feel, more), { clear: true }); m.geometry.dispose(); m.geometry = new T.PlaneGeometry(0.96, 0.96, 20, 1); const p = m.geometry.attributes.position;
  for (let i = 0; i < p.count; i++) { const a = p.getX(i) / R; p.setXYZ(i, sin(a) * (R + 0.006), p.getY(i), cos(a) * (R + 0.006)); } m.geometry.computeVertexNormals(); m.material.map.repeat.set(0.25, 0.5); m.receiveShadow = false; m.renderOrder = 1; return m;
}
// The head: a tin with soft edges.
function tin(r, h, soft) { const pts = [new T.Vector2(0, 0)]; for (let i = 0; i <= 6; i++) { const a = -PI / 2 + (i / 6) * (PI / 2); pts.push(new T.Vector2(r - soft + cos(a) * soft, soft + sin(a) * soft)); } for (let i = 0; i <= 6; i++) { const a = (i / 6) * (PI / 2); pts.push(new T.Vector2(r - soft + cos(a) * soft, h - soft + sin(a) * soft)); } pts.push(new T.Vector2(0, h)); return new T.LatheGeometry(pts, 40); }

export function toyBody(look, feel, seed = 0, deed = '') {
  const { who, top, legs, skin, hair, old } = look; const girl = ['woman', 'girl', 'teacher', 'grandmother'].includes(who) || Boolean(look.she); const wear = [...(look.wear || { grandfather: ['glasses', 'moustache'], grandmother: ['glasses'], teacher: ['glasses'] }[who] || [])]; const has = (x) => wear.includes(x);
  const own = !look.cut && !look.clothes; const from = (list) => list[(seed * 7 + who.length) % list.length]; const some = own ? from(girl ? ['long', 'wavy', 'bob', 'ponytail', 'bun', 'pigtails'] : ['short', 'spiky', 'side', 'curly', 'short']) : ''; if (own && !old && !wear.length) wear.push(...from([[], ['cap'], [], ['glasses'], ['headphones'], [], girl ? ['bow'] : ['cap'], ['crown']]));
  const cut = look.cut || (own && !old && some) || (who === 'man' && seed % 3 === 1 ? 'side' : CUTS[who]) || 'short'; const wearing = look.clothes || (own && !old && ['man', 'woman', 'boy', 'girl'].includes(who) ? from(['shirt', 'hoodie', 'striped', 'jacket', 'polo', 'checkered', girl ? 'dress' : 'shirt']) : '') || CLOTHES[who] || 'shirt'; const dress = SKIRTS.has(wearing); const shade = mixed(top, '#1a1430', 0.22); const pants = who === 'student' || wearing === 'uniform' ? '#2f3e6e' : legs; const sleeve = ['hoodie', 'jacket', 'coat', 'barong'].includes(wearing);
  const cloth = { striped: 'stripes', checkered: 'checks', duster: 'flowers' }[wearing] || ''; const bright = cloth ? mixed(top, '#ffffff', 0.1) : top; const shoe = { girl: '#d8486e', boy: '#f2f2f6', farmer: '#6b4a34' }[who] || '#26222e'; const E = { round: 0.06 };
  const root = new T.Group();
  const leg = (s) => { const g = at(root, s * 0.29, 1, 0, (k) => k.box(0, -0.5, 0, dress ? 0.46 : 0.55, 0.52, dress ? 0.42 : 0.56, dress ? skin : pants, '', E)); return [g, at(g, 0, -0.47, 0, (k) => k.box(0, -0.4, 0, dress ? 0.45 : 0.54, 0.44, dress ? 0.41 : 0.55, dress ? skin : pants, '', E).box(0, -0.53, 0.03, 0.57, 0.19, 0.63, shoe, '', E).box(0, -0.53, 0.03, 0.58, 0.05, 0.64, '#ffffff', '', { round: 0.02 }))]; };
  const [legL, kneeL] = leg(-1); const [legR, kneeR] = leg(1);
  const body = at(root, 0, 1, 0, (k) => {
    k.box(0, 0, 0, 1.15, 1.14, 0.58, bright, cloth, { ...E, grain: 0.9 }); if (dress) k.box(0, -0.4, 0, 1.26, 0.54, 0.86, bright, cloth, { ...E, grain: 0.9 }).box(0, 0.1, 0, 1.18, 0.1, 0.62, shade, '', { round: 0.03 }); else if (!sleeve) k.box(0, 0, 0, 1.17, 0.13, 0.6, '#2a2430', '', { round: 0.03 }).box(0, 0, 0.3, 0.2, 0.15, 0.04, '#f0b83a', '', { round: 0.015 });
    if (['polo', 'uniform', 'checkered', 'barong'].includes(wearing)) { const c = wearing === 'uniform' || wearing === 'barong' ? '#ffffff' : mixed(top, '#ffffff', 0.35); for (const s of [-1, 1]) k.box(s * 0.16, 0.97, 0.28, 0.27, 0.14, 0.06, c, '', { turn: [0, 0, s * -0.35], round: 0.025 }); for (let i = 0; i < 4; i++) k.box(0, 0.78 - i * 0.19, 0.285, 0.055, 0.055, 0.03, '#ffffff', '', { round: 0.01 }); }
    if (wearing === 'uniform') k.box(0, 0.42, 0.285, 0.13, 0.52, 0.035, '#27408f', '', { round: 0.015 });
    if (wearing === 'jacket' || wearing === 'coat') { k.box(0, 0.02, 0.27, 0.36, 1.1, 0.05, wearing === 'coat' ? '#8fc4e8' : '#f6f2ea', '', { round: 0.015 }); for (const s of [-1, 1]) k.box(s * 0.27, 0.62, 0.275, 0.2, 0.5, 0.06, mixed(top, '#ffffff', 0.22), '', { turn: [0, 0, s * 0.14], round: 0.02 }).box(s * 0.38, 0.2, 0.28, 0.24, 0.2, 0.04, shade, '', { round: 0.015 }); if (wearing === 'coat') k.box(0, -0.4, 0, 1.2, 0.46, 0.64, top, '', E); }
    if (wearing === 'hoodie') { k.box(0, 0.98, -0.1, 0.9, 0.26, 0.66, shade, '', { round: 0.1 }).box(0, 0.16, 0.27, 0.66, 0.3, 0.07, shade, '', { round: 0.03 }); for (const s of [-1, 1]) k.box(s * 0.12, 0.66, 0.29, 0.035, 0.28, 0.03, '#ffffff', '', { round: 0.01 }); }
    if (wearing === 'shirt' && !girl && who !== 'cook') k.box(0, 0.5, 0.29, 0.42, 0.42, 0.05, mixed(top, '#ffffff', 0.75), '', { round: 0.012, turn: [0, 0, 0.785] }); // a print on the chest
    if (who === 'cook') k.box(0, 0.02, 0.28, 0.82, 0.96, 0.05, '#ffffff', '', { round: 0.02 }); if (who === 'worker') for (const s of [-1, 1]) k.box(s * 0.31, 0, 0, 0.13, 1.15, 0.61, '#ffe14a', '', { round: 0.02 });
    if (who === 'doctor') k.box(0.32, 0.72, 0.31, 0.2, 0.07, 0.03, '#e23b45', '', { round: 0.01 }).box(0.32, 0.655, 0.31, 0.07, 0.2, 0.03, '#e23b45', '', { round: 0.01 });
    if (['boy', 'student'].includes(who)) { k.box(0, 0.1, -0.46, 0.84, 0.92, 0.36, '#e2542f', '', { round: 0.1 }).box(0, 0.16, -0.66, 0.6, 0.4, 0.1, '#b53c1e', '', { round: 0.04 }); for (const s of [-1, 1]) k.box(s * 0.4, 0.08, 0.015, 0.13, 1.08, 0.6, '#b53c1e', '', { round: 0.03 }); }
    k.drum(0, 1.1, 0, 0.24, 0.26, 0.12, skin, { sides: 24 });
  });
  const arm = (s) => { const g = at(root, s * 0.87, 2.06, 0, (k) => k.box(0, -0.46, 0, 0.54, 0.54, 0.56, bright, cloth, { ...E, grain: 0.9 })); return [g, at(g, 0, -0.45, 0, (k) => { k.box(0, -0.56, 0, 0.52, 0.58, 0.54, sleeve ? top : skin, '', E); if (sleeve) k.box(0, -0.6, 0, 0.5, 0.22, 0.52, skin, '', E).box(0, -0.4, 0, 0.55, 0.07, 0.57, shade, '', { round: 0.02 }); else k.box(0, -0.08, 0, 0.55, 0.12, 0.57, shade, '', { round: 0.03 }); })]; };
  const [armL, elbowL] = arm(-1); const [armR, elbowR] = arm(1); const handR = at(elbowR, 0, -0.5, 0.06);
  const loose = new Kit(); const head = at(root, 0, 2.16, 0, (k) => { k.add(tin(R, 0.96, 0.17), { at: [0, 0.02, 0], color: skin, ink: false }); wearOn(k, { who, look, has, cut, hair, girl, shade }, loose); }); for (const m of head.children[0].children) m.receiveShadow = false;
  const more = { girl, old, brow: old ? hair : mixed(hair, DARK, 0.4) }; const face = printed(feel, more); face.position.y = 0.47; head.add(face); let before = null; if (Object.hasOwn(TURN, feel)) { before = printed(feelAt(feel, 0), more); before.position.copy(face.position); before.visible = false; head.add(before); }
  const tail = new T.Group(); const hung = loose.done(); hung.position.set(0, -0.8, 0.1); tail.position.set(0, 0.8, -0.1); tail.add(hung); head.add(tail);
  if (['boy', 'girl'].includes(who)) { root.scale.setScalar(0.74); head.scale.setScalar(1.14); } if (who === 'student') root.scale.setScalar(0.88);
  comeAlive(root, { body, head, armL, armR, legL, legR, face, before, elbowL, elbowR, kneeL, kneeR, handR }, { feel, seed, neck: 2.16, deed });
  const { move } = root.userData; const swing = swinging(); root.userData.move = (t, act, talks, walk) => { move(t, act, talks, walk); const [aside, back] = swing(t, head.rotation.y + root.rotation.y * 0.5 + head.rotation.z, head.rotation.x + root.position.y * 1.6, ['run', 'jump', 'dance'].includes(act) ? 0.12 * sin(t * 23) : act === 'walk' ? 0.05 * sin(t * 11.2) : 0); tail.rotation.set(back, aside * 0.7, aside * 0.6); };
  root.userData.move(0, '', false); return root;
}
