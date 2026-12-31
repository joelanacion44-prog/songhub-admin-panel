// What people do with each other and out of feeling: a hug, applause, a nod, a "no", scolding, a shrug, tiptoes, a bow, a stretch, trembling, a look around.
// In the measures of doings.js: deepMove for the 3D people, flatMove for the drawn ones. No page and no 3D, so it can be tested.
import { deepGesture, flatGesture } from './gestures.js';

const { sin, abs, min, max } = Math;
export const MOVES = { hug: 'Niyayakap', clap: 'Pumapalakpak', nod: 'Tumatango', no: 'Umiiling', scold: 'Nagagalit', shrug: 'Nagkikibit-balikat', sneak: 'Dahan-dahang lumalakad', bow: 'Yumuyuko', stretch: 'Nag-iinat', tremble: 'Nanginginig', look: 'Lumilingon' };
export const MOVES_ALIKE = { hug: 'together', clap: 'cheer', nod: 'talk', no: 'talk', scold: 'point', shrug: 'think', sneak: 'walk', bow: 'sad', stretch: 'cheer', tremble: 'surprised', look: 'surprised' };
export const MOVES_FACE = { hug: 'happy', clap: 'happy', scold: 'angry', no: 'doubt', shrug: 'doubt', tremble: 'shock', sneak: 'doubt' };
export const MOVE_WORDS = [
  ['hug', /\b(niyakap|yumakap|niyayakap|nagyakapan|magkayakap|hugs?|hugged|hugging|embrac\w+)\b/], ['clap', /\b(pumalakpak|pumapalakpak|palakpakan|nagpalakpakan|clap\w*|applau\w+)\b/], ['nod', /\b(tumango|tumatango|napatango|nods?|nodded|nodding)\b/], ['no', /\b(umiling|umiiling|napailing|shakes? (?:his|her|their) head|shook (?:his|her|their) head)\b/],
  ['scold', /\b(nagalit|nagagalit|galit na galit|pinagalitan|sinigawan|sumigaw sa galit|scold\w*|yell(?:s|ed|ing) at|furious)\b/], ['shrug', /\b(nagkibit|kibit-balikat|ewan ko|shrug\w*)\b/], ['sneak', /\b(dahan-dahan(?:g)? (?:siyang )?(?:lumapit|lumakad|naglakad|pumasok|umakyat|bumaba)|palihim|patingkayad|tiptoe\w*|sneak\w*|crept|creeps?)\b/],
  ['bow', /\b(yumuko|yumuyuko|nagmano|bows?|bowed)\b/], ['stretch', /\b(nag-?inat|nag-?iinat|naghikab|stretch(?:es|ed|ing)?|yawn\w*)\b/], ['tremble', /\b(nanginginig|nanginig|nangatog|nangangatog|giniginaw|giniginaw na|trembl\w+|shiver\w*|shaking with)\b/], ['look', /\b(lumingon|lumilingon|napalingon|luminga-?linga|palinga-?linga|looks? around|looked around|turned around|looks? back)\b/],
];
const ease = (p) => { const x = min(1, max(0, p)); return x * x * (3 - 2 * x); };
// Something done for a while and then left for a moment, so that it is not a machine: 0 to 1.
const spell = (t, on, off) => { const p = t % (on + off); return ease(p / 0.25) * ease((on - p) / 0.3 + 0.0001); };
// Looks one way, waits, looks the other way: -1 to 1.
const around = (t, seed) => { const p = ((t + (seed % 3) * 0.2) % 3.6) / 3.6; return p < 0.12 ? ease(p / 0.12) : p < 0.42 ? 1 : p < 0.56 ? 1 - 2 * ease((p - 0.42) / 0.14) : p < 0.88 ? -1 : -1 + ease((p - 0.88) / 0.12); };
export function deepMove(act, t, seed, talks, planted) {
  if (!Object.hasOwn(MOVES, act)) return null; const rest = { y: 0, x: 0, tilt: 0, lean: 0, turn: 0, legL: [0, 0.03, 0.02], legR: [0, 0.03, 0.02], armL: [0, 0.14, 0.22, 0], armR: [0, 0.14, 0.22, 0], head: [0, 0, 0], yaw: 0, down: 0 }; const slow = sin(t * 1.9 + seed);
  switch (act) {
    case 'hug': { const k = ease((t - 0.15) / 0.6); const sway = sin(t * 1.5); return { ...rest, y: -0.03 * k, tilt: sway * 0.03 * k, lean: 0.1 * k, legL: [0.1 * k, 0.05, 0.06], legR: [-0.12 * k, 0.05, 0.06], armL: [-1.3 * k, 0.5 - 0.3 * k, 0.3 + 0.55 * k, 0.45 * k], armR: [-1.12 * k, 0.5 - 0.3 * k, 0.3 + 0.75 * k + abs(sin(t * 3.2)) * 0.08, 0.45 * k], head: [0.12 * k, 0, 0.2 * k], shut: k > 0.8 && talks === false ? 1 : 0 }; }
    case 'clap': { const on = spell(t, 3.4, 0.5); const c = abs(sin(t * 8.5)); return { ...rest, y: -c * 0.02, lean: 0.03, armL: [-0.95 * on, 0.05, 0.3 + 1.05 * on, (0.22 + (1 - c) * 0.42) * on], armR: [-0.95 * on, 0.05, 0.3 + 1.05 * on, (0.22 + (1 - c) * 0.42) * on], head: [-0.05 + c * 0.03, 0, slow * 0.05] }; }
    case 'nod': case 'no': { const base = deepGesture('talk', t, seed, talks) || rest; const on = spell(t, 1.5, 1.1); const s = sin(t * (act === 'nod' ? 9 : 8)); const calm = 0.45; return { ...base, armL: base.armL.map((v, i) => v * calm + rest.armL[i] * (1 - calm)), armR: act === 'no' ? [-0.75 * on, 0.2, 0.22 + 1.35 * on, -0.15 * on] : base.armR.map((v, i) => v * calm + rest.armR[i] * (1 - calm)), head: act === 'nod' ? [on * (0.12 + s * 0.17), 0, 0.02] : [0.03, on * s * 0.42, 0], turn: act === 'no' ? on * s * 0.05 : 0 }; }
    case 'scold': { const jab = max(0, sin(t * 7.5)); const on = spell(t, 2.2, 0.35); return { ...rest, y: -0.03, lean: 0.08 + jab * 0.05 * on, turn: 0.1, legL: [0.16, 0.08, 0.12], legR: [-0.14, 0.08, 0.05], armL: [0.05, 0.62, 1.5, 0.75], armR: [-1.1 - jab * 0.22 * on, 0.12, 0.85 - jab * 0.4 * on, 0.05], head: [0.02 + jab * 0.07 * on, sin(t * 3) * 0.06, 0] }; }
    case 'shrug': { const on = spell(t, 1.3, 1.2); return { ...rest, y: 0.02 * on, armL: [-0.55 * on, 0.14 + 0.28 * on, 0.22 + 1.05 * on, -0.45 * on], armR: [-0.55 * on, 0.14 + 0.28 * on, 0.22 + 1.05 * on, -0.45 * on], head: [-0.04 * on, 0, 0.2 * on] }; }
    case 'sneak': { const { legL, legR, s, low } = planted(t, 3.2, 0.5, 1.35); return { ...rest, legL: [legL[0] + 0.22, 0.04, legL[2] + 0.42], legR: [legR[0] + 0.22, 0.04, legR[2] + 0.42], y: low * 0.7 - 0.13, lean: 0.3, turn: s * 0.08, armL: [-0.8 + s * 0.14, 0.12, 1.5, 0.15], armR: [-0.8 - s * 0.14, 0.12, 1.5, 0.15], head: [-0.2, around(t, seed) * 0.4, 0], yaw: 0.55 }; }
    case 'bow': { const k = ease((t - 0.3) / 0.7) * (1 - 0.85 * ease((t - 2.1) / 0.7)); return { ...rest, lean: 0.62 * k, armL: [-0.28 * k, 0.1, 0.2, 0.1], armR: [-0.28 * k, 0.1, 0.2, 0.1], legL: [-0.06 * k, 0.03, 0.02], legR: [-0.06 * k, 0.03, 0.02], head: [0.22 * k, 0, 0], down: k, yaw: 0.45 }; }
    case 'stretch': { const k = ease((t % 3.6) / 0.8) * (1 - ease(((t % 3.6) - 2.5) / 0.7)); return { ...rest, y: 0.05 * k, lean: -0.14 * k, tilt: sin(t * 1.7) * 0.07 * k, armL: [-0.15 * k, 0.14 + 2.75 * k, 0.22 + 0.3 * k, 0], armR: [-0.15 * k, 0.14 + 2.55 * k, 0.22 + 0.55 * k, 0], head: [-0.2 * k, 0, sin(t * 1.7) * 0.08 * k], shut: k > 0.7 ? 1 : 0 }; }
    case 'tremble': { const q = sin(t * 34) * 0.016; return { ...rest, x: q, y: -0.09, lean: 0.14, turn: q * 2, legL: [0.12, -0.02, 0.3], legR: [0.12, -0.02, 0.3], armL: [-0.62 + q * 2, 0.02, 1.75, 0.85], armR: [-0.52 - q * 2, 0.02, 1.85, 0.85], head: [0.06 + q, around(t, seed) * 0.22, q] }; }
    default: { const a = around(t, seed); return { ...rest, turn: a * 0.34, x: a * 0.04, armL: [-0.12, 0.2, 0.45, 0], armR: [-0.12, 0.2, 0.45, 0], legL: [0.04, 0.05, 0.05], legR: [0.04, 0.05, 0.05], head: [-0.03, a * 0.72, 0], yaw: 0 }; }
  }
}
export function flatMove(act, t, seed, talks, flatSteps) {
  if (!Object.hasOwn(MOVES, act)) return null; const LEGS = [[[-26, -66], [-27, -14]], [[26, -66], [27, -14]]]; const rest = { low: 0, lean: 0, hop: 0, legs: LEGS, arms: [[-88, -178], [-70, -130], [90, -178], [76, -130]], nod: 0, lie: 0 };
  const mix = (a, b, k) => a.map((p, i) => [p[0] + (b[i][0] - p[0]) * k, p[1] + (b[i][1] - p[1]) * k]);
  switch (act) {
    case 'hug': { const k = ease((t - 0.15) / 0.6); return { ...rest, lean: (0.09 + sin(t * 1.5) * 0.02) * k, arms: mix(rest.arms, [[-30, -206], [92, -214], [96, -194], [150, -186 + sin(t * 3.2) * 6]], k), nod: 0.12 * k }; }
    case 'clap': { const on = spell(t, 3.4, 0.5); const c = 1 - abs(sin(t * 8.5)); return { ...rest, low: c * 3, arms: mix(rest.arms, [[-74, -188], [34 + c * 26, -226], [116, -190], [92 - c * 22, -232]], on), nod: -0.04 + c * 0.03 }; }
    case 'nod': case 'no': { const base = flatGesture('talk', t, seed, talks) || rest; const on = spell(t, 1.5, 1.1); const s = sin(t * (act === 'nod' ? 9 : 8)); return { ...base, ...(act === 'no' && { arms: mix(base.arms, [[-88, -178], [-70, -130], [104, -214], [128 + s * 16, -286]], on), lean: s * 0.03 * on }), nod: act === 'nod' ? on * (0.07 + s * 0.12) : on * s * 0.11 }; }
    case 'scold': { const jab = max(0, sin(t * 7.5)) * spell(t, 2.2, 0.35); return { ...rest, lean: 0.07 + jab * 0.05, legs: [[[-34, -66], [-42, -14]], [[36, -66], [40, -14]]], arms: [[-116, -178], [-52, -128], [108, -224], [152 + jab * 22, -252 + jab * 12]], nod: 0.03 + jab * 0.06 }; }
    case 'shrug': { const on = spell(t, 1.3, 1.2); return { ...rest, arms: mix(rest.arms, [[-104, -190], [-142, -240], [104, -190], [144, -242]], on), nod: 0.13 * on }; }
    case 'sneak': { const s = sin(t * 3.2); return { ...rest, low: 20, lean: 0.17, hop: 0, legs: flatSteps(t, 3.2, 46, 46), arms: [[-52, -196], [14 + s * 12, -214], [104, -200], [120 - s * 12, -232]], nod: -0.04 + around(t, seed) * 0.08 }; }
    case 'bow': { const k = ease((t - 0.3) / 0.7) * (1 - 0.85 * ease((t - 2.1) / 0.7)); return { ...rest, lean: 0.34 * k, low: 6 * k, arms: mix(rest.arms, [[-74, -160], [-20, -112], [84, -160], [70, -108]], k), nod: 0.16 * k }; }
    case 'stretch': { const p = t % 3.6; const k = ease(p / 0.8) * (1 - ease((p - 2.5) / 0.7)); return { ...rest, hop: 5 * k, lean: (-0.05 + sin(t * 1.7) * 0.06) * k, arms: mix(rest.arms, [[-112, -286], [-66, -406], [112, -286], [70, -410]], k), nod: -0.1 * k, shut: k > 0.7 ? 1 : 0 }; }
    case 'tremble': { const q = sin(t * 34); return { ...rest, low: 12, lean: 0.09 + q * 0.007, legs: [[[-10, -66], [-22, -14]], [[14, -66], [22, -14]]], arms: [[-82, -172], [28 + q * 3, -196], [96, -174], [-4 - q * 3, -206]], nod: 0.05 + q * 0.012 }; }
    default: { const a = around(t, seed); return { ...rest, lean: a * 0.05, arms: [[-96, -180], [-92 + a * 8, -140], [96, -180], [92 + a * 8, -140]], nod: a * 0.13, looks: a }; }
  }
}
export const isMove = (act) => Object.hasOwn(MOVES, act);
