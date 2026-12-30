// What a body does while somebody talks, listens, thinks, points or is frightened: hands that say something else every second, weight that goes from one leg to the other, and poses that flow into each other.
// The measures are those of doings.js. No page and no 3D, so it can be tested.
const { sin, abs, min, max, floor } = Math;
const mix = (a, b, k) => (Array.isArray(b) ? b.map((v, i) => mix(a[i], v, k)) : a + (b - a) * k);
const ease = (p) => { const x = min(1, max(0, p)); return x * x * (3 - 2 * x); };
// A little too far, and back: what a hand does that stops.
const land = (p) => { const x = min(1, max(0, p)); return ease(x / 0.72) + 0.07 * sin(ease((x - 0.6) / 0.4) * Math.PI); };
const LEGS = [[[-26, -66], [-27, -14]], [[26, -66], [27, -14]]];
// Poses of the drawn people: [far elbow, far hand, near elbow, near hand], lean, nod.
const FLAT = {
  rest: [[[-88, -178], [-70, -130], [90, -178], [76, -130]], 0, 0], open: [[[-98, -186], [-136, -216], [98, -186], [138, -218]], -0.02, -0.03], explain: [[[-88, -178], [-44, -152], [100, -196], [116, -246]], 0.02, 0.02],
  chest: [[[-88, -178], [-70, -130], [98, -178], [42, -196]], -0.02, 0.05], count: [[[-86, -174], [-22, -164], [98, -202], [84, -258]], 0.02, 0.03], give: [[[-88, -178], [-66, -132], [106, -196], [152, -210]], 0.05, 0.02],
  both: [[[-90, -178], [-24, -178], [94, -180], [40, -184]], 0.02, 0.04], down: [[[-92, -178], [-84, -128], [94, -178], [88, -126]], 0.01, 0.03], folded: [[[-88, -172], [-18, -146], [92, -174], [28, -140]], 0, 0.02],
  chin: [[[-86, -178], [6, -158], [100, -180], [52, -262]], 0.01, 0.05], temple: [[[-86, -178], [2, -154], [116, -214], [94, -296]], -0.02, -0.05],
  fright: [[[-108, -192], [-88, -288], [108, -192], [94, -288]], -0.09, -0.06], gasp: [[[-100, -196], [-62, -262], [106, -204], [44, -272]], -0.05, -0.02], sunk: [[[-82, -176], [-44, -124], [84, -176], [48, -124]], 0.06, 0.12], wipe: [[[-82, -176], [-40, -124], [112, -214], [68, -302]], 0.05, 0.1],
  wound: [[[-88, -178], [-66, -134], [100, -190], [58, -206]], -0.05, 0], point: [[[-86, -176], [-54, -132], [100, -232], [160, -272]], 0.05, -0.02], show: [[[-84, -172], [18, -186], [96, -186], [94, -236]], 0, 0.03], near: [[[-84, -172], [30, -196], [104, -196], [120, -252]], 0.05, -0.02],
};
// The same of the 3D people: [left arm, right arm] as [forward, outwards, elbow, inwards], lean, head [down, aside, tilted].
const DEEP = {
  rest: [[[0, 0.14, 0.22, 0], [0, 0.14, 0.22, 0]], 0, [0, 0, 0]], open: [[[-0.55, 0.34, 1, -0.35], [-0.55, 0.34, 1, -0.35]], -0.02, [-0.05, 0, 0]], explain: [[[-0.34, 0.1, 1.25, 0.5], [-0.72, 0.16, 1.3, -0.2]], 0.03, [0, 0.05, 0.03]],
  chest: [[[0, 0.14, 0.25, 0], [-0.45, 0.1, 1.85, 0.75]], 0, [0.05, 0, 0.05]], count: [[[-0.4, 0.08, 1.3, 0.65], [-0.85, 0.1, 1.7, 0.1]], 0.03, [0.04, -0.05, 0]], give: [[[0, 0.14, 0.3, 0], [-0.95, 0.2, 0.55, -0.1]], 0.06, [0, 0.06, 0]],
  both: [[[-0.42, 0.08, 1.4, 0.6], [-0.42, 0.08, 1.4, 0.6]], 0.02, [0.05, 0, 0]], down: [[[0.06, 0.18, 0.15, 0], [0.06, 0.18, 0.15, 0]], 0, [0.03, 0, 0]], folded: [[[-0.25, 0.06, 1.1, 0.75], [-0.25, 0.06, 1.1, 0.75]], 0, [0.03, 0, 0]],
  chin: [[[-0.5, 0.05, 1.3, 1.1], [-0.98, 0.02, 2, 0.62]], 0, [-0.06, 0, 0.1]], temple: [[[-0.5, 0.05, 1.3, 1.1], [-1.05, 0.35, 2.25, 0.35]], -0.02, [-0.08, 0.1, -0.08]],
  fright: [[[-0.62, 0.5, 2.25, 0.1], [-0.62, 0.5, 2.25, 0.1]], -0.09, [-0.09, 0, 0]], gasp: [[[-0.55, 0.12, 1.9, 0.6], [-0.92, 0.08, 2.1, 0.55]], -0.05, [-0.03, 0, 0.03]], sunk: [[[-0.12, 0.04, 0.35, 0.1], [-0.12, 0.04, 0.35, 0.1]], 0.1, [0.2, 0, 0]], wipe: [[[-0.12, 0.04, 0.35, 0.1], [-0.95, 0.24, 2.2, 0.35]], 0.08, [0.16, 0, 0.05]],
  wound: [[[-0.1, 0.16, 0.6, 0.1], [-0.4, 0.25, 1.7, 0.35]], -0.05, [0, 0, 0]], point: [[[-0.3, 0.3, 1.4, 0.7], [-0.35, 1.25, 0.12, 0]], 0.03, [0, 0.24, 0]],
};
const WAYS = { talk: ['explain', 'open', 'chest', 'count', 'give', 'both', 'explain', 'down'], listen: ['rest', 'folded', 'rest', 'down'], think: ['chin', 'temple', 'chin'], sad: ['sunk', 'sunk', 'wipe'], hold: ['show', 'near'] };
const LONG = { talk: 1.15, listen: 2.6, think: 1.9, sad: 2.1, hold: 1.7 };
// Which two poses a moment lies between: [from, to, how far].
function placeIn(list, long, t, seed) { const at = t / long + (seed % 7) * 0.31; const i = floor(at); const pick = (n) => list[(((n * 5 + seed) % list.length) + list.length) % list.length]; const a = pick(i - 1); const b = pick(i); return [a, b, land(((at - i) * long) / 0.5)]; }
// A pose by its name, or one that lies between two others.
const poseOf = (table, p) => (typeof p === 'string' ? table[p] : mix(poseOf(table, p[0]), poseOf(table, p[1]), p[2]));
function posesAt(act, t, seed, talks) {
  if (act === 'surprised') { const s = t - 0.42; if (s < 0) return posesAt('talk', t, seed, talks); if (s < 1.5) return [posesAt('talk', 0.42, seed, talks), 'fright', land(s / 0.36)]; return ['fright', seed % 2 ? 'gasp' : 'open', ease((s - 1.5) / 0.5)]; }
  if (act === 'point') { const s = t % 2.7; return s < 0.28 ? [t < 2.7 ? 'rest' : 'point', 'wound', ease(s / 0.28)] : ['wound', 'point', land((s - 0.28) / 0.3)]; }
  const way = act === 'talk' || act === 'together' ? (talks ? 'talk' : 'listen') : act === '' ? 'listen' : Object.hasOwn(WAYS, act) ? act : ''; return way ? placeIn(WAYS[way], LONG[way], t, abs(floor(seed)) % 1000) : null;
}
// Weight on one leg, then on the other: -1 to 1, with a rest in between.
const weight = (t, seed) => { const w = sin(t * 1.15 + seed); return max(-1, min(1, w * 1.7)); };
export function flatGesture(act, t, seed = 0, talks = false) {
  const jump = act === 'cheer' ? abs(sin(t * 6.2)) : 0; const base = { low: 0, lean: 0, hop: 0, legs: LEGS, arms: FLAT.rest[0], nod: 0, lie: 0 };
  if (act === 'cheer') { const a = sin(t * 6.2 + 0.5); return { ...base, hop: jump * 34, low: max(0, 0.35 - jump) * 34, lean: sin(t * 3.1) * 0.05, legs: [[[-30 - jump * 8, -66], [-30 - jump * 20, -14 - jump * 6]], [[30 + jump * 10, -68], [30 + jump * 6, -14 - jump * 16]]], arms: [[-108, -250], [-126 - a * 10, -360 - a * 16], [108, -250], [128 + a * 10, -360 + a * 16]], nod: -0.05 + a * 0.04 }; }
  const at = posesAt(act, t, seed, talks); if (!at) return null; const [a, b, k] = [poseOf(FLAT, at[0]), FLAT[at[1]], at[2]]; const w = act === 'surprised' && t > 0.42 && t < 1.9 ? 0 : weight(t, seed); const beat = talks ? sin(t * 5.6) : sin(t * 2) * 0.4; const arms = mix(a[0], b[0], k).map((p) => [...p]); arms[3][1] += beat * 5; arms[1][1] -= beat * 3; arms[3][0] += w * 3; arms[1][0] += w * 3;
  const s = act === 'surprised' ? t - 0.42 : -1; const crouch = s >= 0 && s < 0.34 ? sin((s / 0.34) * Math.PI) * 13 : 0;
  return { ...base, arms, low: 2.5 + abs(w) * 3.5 + crouch, lean: mix(a[1], b[1], k) + w * 0.022, nod: mix(a[2], b[2], k) + beat * 0.018 - w * 0.02, legs: [[[-26 - max(0, w) * 9, -66], [-27 - max(0, w) * 5, -14]], [[26 + max(0, -w) * 10, -66], [27 + max(0, -w) * 6, -14]]] };
}
export function deepGesture(act, t, seed = 0, talks = false) {
  if (act === 'hold' || act === 'cheer') return null; const at = posesAt(act, t, seed, talks); if (!at) return null; const [a, b, k] = [poseOf(DEEP, at[0]), DEEP[at[1]], at[2]]; const w = weight(t, seed); const beat = talks ? sin(t * 5.6) : 0; const [armL, armR] = mix(a[0], b[0], k).map((p) => [...p]); armR[0] -= beat * 0.05; armL[0] += beat * 0.03;
  return { y: -abs(w) * 0.03, x: w * 0.075, tilt: -w * 0.04, turn: w * 0.1 + beat * 0.02, lean: mix(a[1], b[1], k), legL: [max(0, w) * 0.24, 0.05 + max(0, w) * 0.09, 0.02 + max(0, w) * 0.46], legR: [max(0, -w) * 0.24, 0.05 + max(0, -w) * 0.09, 0.02 + max(0, -w) * 0.46], armL, armR, head: mix(a[2], b[2], k).map((v, i) => v + (i === 0 ? beat * 0.025 : i === 2 ? w * 0.055 : 0)), yaw: 0, down: 0 };
}
// Poses that flow into each other whenever somebody begins something else: what was left of the old pose goes away in a quarter of a second. Gives (pose, key, t) => pose.
const PARTS = ['low', 'lean', 'hop', 'legs', 'arms', 'nod', 'y', 'x', 'tilt', 'turn', 'legL', 'legR', 'armL', 'armR', 'head', 'yaw'];
const less = (a, b) => (Array.isArray(b) ? b.map((v, i) => less(a[i], v)) : a - b); const plus = (a, d, k) => (Array.isArray(a) ? a.map((v, i) => plus(v, d[i], k)) : a + d * k);
// What hangs from a head comes later than the head, swings past and comes to rest: (t, aside, down, beat) => [aside, back].
export function swinging() {
  let at = [0, 0]; let speed = [0, 0]; let was = null; let before = 0; const most = 0.24;
  return (t, aside, down, beat = 0) => {
    const dt = t - before; before = t; const now = [aside, down]; if (!was || dt <= 0 || dt > 0.2) { was = now; at = [0, 0]; speed = [0, 0]; return [0, beat]; }
    const steps = Math.ceil(dt / 0.012); const h = dt / steps; at = at.map((v, i) => max(-most, min(most, v - (now[i] - was[i]) * 0.75))); was = now;
    for (let n = 0; n < steps; n++) for (const i of [0, 1]) { speed[i] += (-at[i] * 95 - speed[i] * 6.5) * h; at[i] += speed[i] * h; }
    return [at[0], at[1] + beat];
  };
}
export function flowing(long = 0.26) {
  let last = null; let left = null; let since = 0; let before = -9; let name = '';
  return (pose, key, t) => {
    if (!pose) { last = null; left = null; name = key; before = t; return pose; } const near = t >= before && t - before < 0.2;
    if (key !== name && last && near) { left = {}; for (const p of PARTS) if (p in pose && p in last) left[p] = less(last[p], pose[p]); since = before; } else if (!near) left = null;
    name = key; before = t; let now = pose; if (left) { const k = 1 - ease((t - since) / long); if (k <= 0) left = null; else { now = { ...pose }; for (const p of Object.keys(left)) if (p in pose) now[p] = plus(pose[p], left[p], k); } } last = now; return now;
  };
}
