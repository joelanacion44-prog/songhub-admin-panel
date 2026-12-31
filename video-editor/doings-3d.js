// The joints of the 3D people for what doings.js says, and the things that belong to it: a chair, a bed, a table with food, a broom.
import { deep } from './doings.js';
import { flowing } from './gestures.js';
import { Kit, T } from './bloke-kit.js';
import { choreThings } from './chore-things.js';

const { sin, cos, PI } = Math;
const WOOD = '#a86a3c'; const DEEP = '#7a4a30';
const group = (build) => { const k = new Kit(); build(k); return k.done(); };
const chair = () => group((k) => { k.box(0, 0.4, -0.05, 0.98, 0.1, 0.86, WOOD, '', { round: 0.03 }).box(0, 0.5, -0.44, 0.98, 1.06, 0.1, WOOD, '', { round: 0.03 }); for (const x of [-0.42, 0.42]) for (const z of [-0.42, 0.3]) k.box(x, 0, z, 0.11, 0.42, 0.11, DEEP); });
const table = (high, z, wide = 1.9) => (k) => { k.box(0, high - 0.09, z, wide, 0.1, 0.92, '#c98d55', '', { round: 0.03 }); for (const x of [-1, 1]) for (const d of [-0.36, 0.36]) k.box(x * (wide / 2 - 0.12), 0, z + d, 0.11, high - 0.09, 0.11, DEEP); };
const stick = (long, color, thick = 0.035) => (k, y = 0) => k.drum(0, y, 0, thick, thick, long, color, { sides: 8 });
// at: 'floor' stands still beside the person, 'body' goes with the upper body, 'hand' is in the right hand.
const THINGS = { ...choreThings({ group, chair, table, stick }),
  sit: [['floor', chair]], sit_down: [['floor', chair]], stand_up: [['floor', chair]],
  sleep: [['floor', () => group((k) => { k.box(0.1, 0.1, -0.02, 3.9, 0.28, 1.5, DEEP, '', { round: 0.05 }).box(0.1, 0.36, -0.02, 3.8, 0.22, 1.42, '#eef0f8', '', { round: 0.08 }).box(-1.8, 0.1, -0.02, 0.16, 1.3, 1.5, WOOD, '', { round: 0.05 }).box(-1.22, 0.54, 0, 0.9, 0.2, 1.1, '#ffffff', '', { round: 0.09 }); })], ['floor', () => group((k) => k.box(0.95, 0.52, 0.04, 2.05, 0.78, 1.36, '#5b82d6', '', { round: 0.2 }).box(-0.06, 0.6, 0.05, 0.22, 0.72, 1.38, '#dfe8ff', '', { round: 0.08 }))]],
  eat: [['floor', chair], ['floor', () => group((k) => { table(1.02, 1.02)(k); k.drum(0.02, 1.02, 0.92, 0.34, 0.2, 0.17, '#f4f6ff').ball(0.02, 1.17, 0.92, 0.25, '#ffffff', { scale: [1, 0.5, 1] }).drum(0.62, 1.02, 0.95, 0.1, 0.09, 0.26, '#7fc4ee'); })], ['hand', () => group((k) => { stick(0.36, '#c9d0dc', 0.022)(k, -0.05); k.ball(0, 0.34, 0, 0.075, '#dfe5ee', { scale: [1, 1, 0.5] }); }), [0, 0.02, 0.04], [-0.9, 0, 0], 'upright']],
  drink: [['hand', () => group((k) => k.drum(0, -0.14, 0, 0.13, 0.1, 0.3, '#f2f4fb').drum(0, 0.13, 0, 0.115, 0.115, 0.03, '#7a4326')), [0, 0.02, 0.15], [0, 0, 0], 'upright']],
  phone: [['hand', () => group((k) => k.box(0, -0.17, 0, 0.25, 0.48, 0.035, '#1c2033', '', { round: 0.012 }).box(0, -0.15, 0.022, 0.21, 0.42, 0.008, '#8fe0ff').box(-0.07, 0.2, -0.022, 0.07, 0.07, 0.012, '#8a94a8')), [0, 0.16, 0.05], [0.35, PI, 0], 'upright']],
  call: [['hand', () => group((k) => k.box(0, -0.17, 0, 0.2, 0.4, 0.04, '#1c2033', '', { round: 0.012 })), [0, 0.1, 0.02], [0, 0, 0], 'upright']],
  read: [['floor', chair], ['body', () => group((k) => { for (const s of [-1, 1]) k.box(s * 0.25, -0.33, 0, 0.5, 0.66, 0.05, '#c23b4e', '', { turn: [0, s * -0.22, 0] }).box(s * 0.24, -0.3, -0.04, 0.45, 0.6, 0.04, '#fffaf0', '', { turn: [0, s * -0.22, 0] }); }), [0, 1.66, 0.9], [0.45, 0, 0]]],
  write: [['floor', chair], ['floor', () => group((k) => { table(1.02, 1.02)(k); k.box(0.12, 1.02, 0.94, 0.52, 0.02, 0.62, '#fffdf5', '', { turn: [0, 0.12, 0] }); })], ['hand', () => group((k) => k.drum(0, -0.05, 0, 0.022, 0.012, 0.36, '#2f6fd6', { sides: 8 })), [0, -0.16, 0.05], [0.7, 0, 0.2]]],
  type: [['floor', chair], ['floor', () => group((k) => { table(1.02, 1.02)(k); k.box(0, 1.02, 0.98, 0.86, 0.04, 0.5, '#4a5268', '', { round: 0.01 }).box(0, 1.05, 1.24, 0.86, 0.58, 0.04, '#39415a', '', { turn: [0.2, 0, 0], round: 0.012 }).box(0, 1.09, 1.215, 0.78, 0.49, 0.01, '#9fe4ff', '', { turn: [0.2, 0, 0] }); })]],
  cook: [['floor', () => group((k) => { k.box(0, 0.06, 1.12, 1.9, 1.16, 0.86, '#dfe2e4', '', { round: 0.04 }).box(0, 0, 1.1, 1.8, 0.08, 0.78, '#26262c').box(0, 1.2, 1.12, 1.94, 0.05, 0.9, '#b9bfc4', '', { round: 0.02 }).box(0, 0.16, 1.56, 1.76, 0.7, 0.03, '#c9ced2', '', { round: 0.02 }).box(0, 0.25, 1.58, 1.3, 0.46, 0.02, '#1c1d24', '', { round: 0.02 }).drum(0, 0.83, 1.64, 0.03, 0.03, 1.5, '#8d9296', { turn: [0, 0, PI / 2], sides: 12 }); for (let i = 0; i < 5; i++) k.drum(-0.7 + i * 0.35, 1.03, 1.55, 0.065, 0.075, 0.07, '#26262c', { turn: [PI / 2, 0, 0], sides: 18 }); for (const s of [-0.62, 0.62]) k.drum(s, 1.25, 1.2, 0.22, 0.22, 0.025, '#26262c', { sides: 20 }); // a gas range with an oven
    k.drum(0.06, 1.27, 0.98, 0.42, 0.36, 0.17, '#2c3042').drum(0.06, 1.4, 0.98, 0.36, 0.36, 0.035, '#e89a3c').drum(-0.62, 1.31, 0.98, 0.04, 0.04, 0.5, '#2c3042', { turn: [0, 0, PI / 2], sides: 8 }); })], ['hand', () => group((k) => { stick(0.6, '#c98d55', 0.028)(k, -0.45); k.ball(0, -0.47, 0, 0.09, '#c98d55', { scale: [1, 0.6, 1] }); }), [0, -0.14, 0.06], [-0.55, 0, 0]]],
  sweep: [['floor', () => group((k) => { stick(2, '#c98d55', 0.035)(k, 0.42); k.drum(0, 0.32, 0, 0.09, 0.13, 0.2, '#c23b4e', { sides: 10 }).drum(0, 0, 0, 0.13, 0.34, 0.36, '#e6c56a', { sides: 12 }); }), [0, 0, 0], [0, 0, 0], 'broom']],
  wash: [['floor', () => group((k) => k.drum(0, 0, 1.02, 0.66, 0.5, 0.36, '#3f9bd6').drum(0, 0.31, 1.02, 0.58, 0.58, 0.05, '#e8f6ff').ball(-0.22, 0.38, 0.94, 0.17, '#ffffff').ball(0.18, 0.38, 1.12, 0.21, '#ffffff').ball(0.1, 0.4, 0.86, 0.13, '#d8f0ff'))], ['body', () => group((k) => k.box(0, -0.14, 0, 0.5, 0.26, 0.2, '#ee6b82', '', { round: 0.07 })), [0, 0.88, 0.98], [0, 0, 0]]],
  dig: [['body', () => group((k) => { stick(1.9, '#a86a3c', 0.04)(k, -0.35); k.box(0, 1.46, 0.16, 0.36, 0.07, 0.46, '#8a94a8', '', { turn: [0.25, 0, 0], round: 0.01 }); }), [0.02, 1.2, 0.7], [0.9, 0, 0], 'hoe']],
  carry: [['body', () => group((k) => k.box(0, -0.42, 0, 1.12, 0.84, 0.78, '#d09a5c', '', { round: 0.03 }).box(0, -0.42, 0, 0.16, 0.85, 0.8, '#efdcae')), [0, 1.32, 0.86], [0, 0, 0]]],
  knock: [['floor', () => group((k) => k.box(0, 0, 1.42, 1.5, 3.5, 0.12, '#8a5230', '', { round: 0.03 }).box(-0.72, 0, 1.4, 0.14, 3.6, 0.2, DEEP).box(0.72, 0, 1.4, 0.14, 3.6, 0.2, DEEP).box(0, 3.5, 1.4, 1.6, 0.16, 0.22, DEEP).box(0, 0.3, 1.35, 1, 1.1, 0.05, '#9c6238').box(0, 1.8, 1.35, 1, 1.2, 0.05, '#9c6238').ball(-0.5, 1.55, 1.3, 0.08, '#e3b04a')), [0, 0, 0], [0, 0, 0], 'door']],
};
// Gives a body its upper part that bends at the hips, and returns do(act, t, seed, talks): true when this doing moves the body. joints: { body, head, armL, armR, legL, legR, elbowL.., kneeL.. }.
export function busy(root, joints, act, { film = false } = {}) {
  const { body, head, armL, armR, legL, legR, elbowL, elbowR, kneeL, kneeR, handL, handR } = joints; const rig = new T.Group(); const hips = new T.Group(); const upper = new T.Group(); hips.position.y = 1; upper.position.y = -1; root.add(rig); rig.add(legL, legR, hips); hips.add(upper); upper.add(body, armL, armR, head);
  const own = []; const bring = (what) => { for (const [where, build, at = [0, 0, 0], turn = [0, 0, 0], name = ''] of THINGS[what] || []) { const g = new T.Group(); g.add(build()); g.position.set(...at); g.rotation.set(...turn); g.userData = { act: what, name, off: at, lean: turn[0], spin: turn[1] }; (where === 'floor' ? root : where === 'body' ? upper : handR || armR).add(g); own.push(g); } }; if (act) bring(act);
  const arm = (a, e, h, side, [x, z, bend, twist = 0]) => { a.rotation.set(x, 0, side * z); if (e) e.rotation.set(-bend, -side * twist, 0, 'YXZ'); if (h) h.rotation.x = 0; };
  const calm = { y: 0, x: 0, tilt: 0, lean: 0, turn: 0 };
  root.userData.joints = { ...joints, film }; const flow = flowing(); const bends = Boolean(elbowL); root.userData.eye = [0, 0, 0]; // how far the face is from where it is on somebody who stands
  return (what, t, seed, talks) => {
    const p = flow(!bends && ['surprised', 'think', 'sad', 'point'].includes(what) ? null : deep(what, t, seed, talks), `${what}${talks}`, t); for (const g of own) g.visible = Boolean(p) && g.userData.act === what;
    const { y, x, tilt, lean, turn } = p || calm; rig.position.set(x, y, 0); rig.rotation.z = tilt; hips.rotation.set(lean, turn, 0);
    const [up, fore] = [1 + 1.45 * cos(lean), 1.45 * sin(lean)]; root.userData.eye = [x - up * sin(tilt), y + up * cos(tilt) - 2.45, fore]; root.userData.asleep_ = Boolean(p?.shut);
    if (!p) return null;
    for (const [l, k, [f, out, bend], s] of [[legL, kneeL, p.legL, -1], [legR, kneeR, p.legR, 1]]) { l.rotation.set(-f, 0, s * out); if (k) k.rotation.x = bend; }
    arm(armL, elbowL, handL, -1, p.armL); arm(armR, elbowR, handR, 1, p.armR); head.rotation.x += p.head[0]; head.rotation.y += p.head[1] - (Math.abs(tilt) > 0.5 ? 0 : p.yaw * (p.down > 0.5 ? 0.25 : 0.55)); head.rotation.z += p.head[2]; body.rotation.set(0, 0, 0);
    for (const g of own) g.visible && g.children[0].userData.go?.(t); for (const g of own) { if (g.userData.name === 'broom') { g.position.set(0.1 + p.swing * 0.55, 0, 1.12); g.rotation.set(-0.32, 0, p.swing * 0.3); } if (g.userData.name === 'hoe') { const a = p.swing; g.position.set(0.02, 1.02 + a * 1.15, 0.86 - a * 0.42); g.rotation.x = 1.55 - a * 1.95; } }
    for (const g of own) { if (g.userData.name === 'door') { g.visible = !root.userData.near; g.position.x = root.rotation.y < 0 ? -0.62 : 0.62; } if (g.userData.name === 'upright') { const [ox, oy, oz] = g.userData.off; const a = p.armR[2] - p.armR[0] - lean; g.rotation.set(a + g.userData.lean, g.userData.spin, 0); g.position.set(ox, -0.15 + oy * cos(a) - oz * sin(a), oy * sin(a) + oz * cos(a)); } }
    if (film && handL && ['eat', 'read', 'carry'].includes(what)) handL.rotation.x = -0.2;
    return p;
  };
}
