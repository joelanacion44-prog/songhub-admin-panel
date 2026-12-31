// What people do in a scene: sitting down, walking, eating, sleeping and so on, as numbers for the 3D people (deep) and for the drawn ones (flat). No page and no 3D here, so the server and the tests can read it.
import { deepMove, flatMove, MOVE_WORDS, MOVES, MOVES_ALIKE, MOVES_FACE } from './feelings-move.js';
import { deepGesture, flatGesture } from './gestures.js';
import { CHORE_WORDS, CHORES, CHORES_ALIKE, CHORES_FACE, deepChore, flatChore, isChore, PLAIN_WORDS } from './chores.js';
import { LAST_WORDS, ROOT_WORDS } from './roots.js';
import { DAILY_WORDS, deepRide, flatRide, known as isRiding, RIDE_WORDS, RIDES, RIDES_ALIKE, RIDES_FACE, RIDES_SPEED } from './rides.js';

const { sin, cos, abs, min, max, PI, floor } = Math;
export const DOINGS = {
  sit: 'Nakaupo', sit_down: 'Umuupo', stand_up: 'Tumatayo', run: 'Tumatakbo', jump: 'Tumatalon', dance: 'Sumasayaw', wave: 'Kumakaway', sleep: 'Natutulog', eat: 'Kumakain', drink: 'Umiinom', phone: 'Nagse-cellphone', call: 'May kausap sa telepono', read: 'Nagbabasa', write: 'Nagsusulat', type: 'Nagko-computer', cook: 'Nagluluto', sweep: 'Nagwawalis', wash: 'Naglalaba', dig: 'Nagbubungkal ng lupa', carry: 'May buhat', pray: 'Nagdarasal', hide: 'Nagtatago', knock: 'Kumakatok', laugh: 'Tumatawa', cry: 'Umiiyak', fall: 'Natutumba', ...MOVES, ...RIDES, ...CHORES,
};
// The nearest old movement, for the styles that cannot do them.
export const ALIKE = { sit: 'talk', sit_down: 'talk', stand_up: 'talk', run: 'walk', jump: 'cheer', dance: 'cheer', wave: 'cheer', sleep: 'think', eat: 'hold', drink: 'hold', phone: 'hold', call: 'talk', read: 'hold', write: 'work', type: 'work', cook: 'work', sweep: 'work', wash: 'work', dig: 'work', carry: 'hold', pray: 'think', hide: 'surprised', knock: 'point', laugh: 'cheer', cry: 'sad', fall: 'surprised', ...MOVES_ALIKE, ...RIDES_ALIKE, ...CHORES_ALIKE };
// The face that belongs to a doing, when nothing else is known.
export const FACE_OF = { dance: 'happy', jump: 'happy', wave: 'happy', laugh: 'happy', cry: 'sad', hide: 'shock', fall: 'shock', ...MOVES_FACE, ...RIDES_FACE, ...CHORES_FACE };
export const FEELINGS = ['happy', 'sad', 'shock', 'angry', 'doubt', 'plain'];
// Words of a line or a picture that say what somebody does; the first that fits.
export const DOING_WORDS = [
  ...RIDE_WORDS, ...CHORE_WORDS, ...DAILY_WORDS, ...MOVE_WORDS,
  ['sit_down', /\b(umupo|naupo|uupo|sat down|sits down)\b/], ['stand_up', /\b(tumayo|tatayo|bumangon|stood up|stands up|gets up)\b/], ['sleep', /\b(natutulog|natulog|nakatulog|himbing|nakahiga|humiga|asleep|sleeping|sleeps|lying in bed)\b/], ['run', /\b(tumakbo|tumatakbo|tatakbo|kumaripas|sprint\w*|running|runs|ran)\b/], ['cry', /\b(umiyak|umiiyak|humagulgol|humahagulgol|crying|cries|sobbing|weeping)\b/], ['laugh', /\b(tumawa|tumatawa|humalakhak|humahalakhak|laugh\w*)\b/], ['knock', /\b(kumatok|kumakatok|knock\w*)\b/], ['hide', /\b(nagtago|nagtatago|hiding|hides|hid)\b/], ['pray', /\b(nagdasal|nagdarasal|lumuhod|nakaluhod|pray\w*|kneel\w*)\b/], ['fall', /\b(natumba|nadapa|nadulas|bumagsak siya|fell down|collapsed|trips over)\b/],
  ['call', /\b(tumawag|tumatawag|kausap sa telepono|on the phone with|calling)\b/], ['phone', /\b(nag-?(?:text|scroll|cellphone|chat)|nagti-?text|texting|scrolling|looking at (?:his|her|the) phone)\b/], ['type', /\b(nagta-?type|nagko-?computer|typing|at (?:his|her|the) (?:laptop|computer))\b/], ['read', /\b(nagbasa|nagbabasa|binasa|binabasa|reading|reads)\b/], ['write', /\b(nagsulat|nagsusulat|sinulat|isinulat|writing|writes)\b/], ['cook', /\b(nagluto|nagluluto|niluto|nilaga|nagprito|cooking|cooks|frying|stirring)\b/], ['eat', /\b(kumain|kumakain|sumubo|eating|eats|ate)\b/], ['drink', /\b(uminom|umiinom|humigop|drinking|drinks)\b/], ['sweep', /\b(nagwalis|nagwawalis|sweeping|sweeps)\b/], ['wash', /\b(naglaba|naglalaba|naghugas|naghuhugas|washing|laundry)\b/], ['dig', /\b(naghukay|naghuhukay|nagbungkal|nagtanim|nagtatanim|digging|digs|planting|hoeing)\b/], ['carry', /\b(nagbuhat|nagbubuhat|binuhat|pasan|carrying|carries)\b/], ['dance', /\b(sumayaw|sumasayaw|danc(?:e|es|ing))\b/], ['jump', /\b(tumalon|tumatalon|lumundag|jump\w*)\b/], ['wave', /\b(kumaway|kumakaway|waving|waves (?:goodbye|hello))\b/], ['sit', /\b(nakaupo|sitting|seated|sits)\b/], ...PLAIN_WORDS, ...ROOT_WORDS, ...LAST_WORDS,
];
export const doingIn = (text) => DOING_WORDS.find(([, words]) => words.test(text))?.[0] || '';
// Those who move from one spot to another.
export const TRAVELS = { walk: 1, run: 2.1, carry: 0.7, sneak: 0.46, bike: 1.7, motor: 2.1, drive: 2.1, ride: 1.9, boat: 0.6, swim: 0.6 };
// The same in units of the 3D world for a second, as far as the steps really reach, so that no foot slides.
export const SPEED = { walk: 1.65, run: 4.4, carry: 1.3, sneak: 0.85, ...RIDES_SPEED };

const ease = (p) => { const x = min(1, max(0, p)); return x * x * (3 - 2 * x); };
const mixed = (a, b, k) => (Array.isArray(a) ? a.map((v, i) => mixed(v, b[i], k)) : a + (b - a) * k);
const between = (a, b, k) => Object.fromEntries(Object.keys(b).map((n) => [n, typeof b[n] === 'number' || Array.isArray(b[n]) ? mixed(a[n] ?? (Array.isArray(b[n]) ? b[n].map(() => 0) : 0), b[n], k) : b[n]]));

/* ---------- the 3D people ---------- */

// y: how much lower the body is; tilt: lying to a side; x: sideways; lean, turn: of the upper body; legs: [forward, outwards, knee]; arms: [forward, outwards, elbow, inwards] with forward below 0; head: [down, to a side, tilted]; yaw: how far the person is turned from the camera; down: the eyes look down; shut: asleep.
const REST = { y: 0, x: 0, tilt: 0, lean: 0, turn: 0, legL: [0, 0, 0.02], legR: [0, 0, 0.02], armL: [0, 0.14, 0.22, 0], armR: [0, 0.14, 0.22, 0], head: [0, 0, 0], yaw: 0, down: 0 };
const CHAIR = { ...REST, y: -0.4, legL: [1.5, 0.08, 1.5], legR: [1.5, 0.08, 1.5], lean: 0.05, armL: [-0.16, 0.1, 0.86, 0.16], armR: [-0.16, 0.1, 0.86, 0.16], yaw: 0.5 }; // the hands lie on the thighs
// One leg through a step, from the moment the heel comes down: it stands for `stance` of the time and goes back as fast as the body goes forward, so that the foot does not slide; then it swings to the front with a bent knee.
// Gives [place from -1 behind to 1 in front, how far it is lifted from 0 to 1, how much of the stance is over].
export function stride(phase, stance = 0.6) { const p = ((phase % 1) + 1) % 1; if (p < stance) return [1 - (2 * p) / stance, 0, p / stance]; const q = (p - stance) / (1 - stance); return [-1 + 2 * ease(q), sin(PI * q ** 0.8), 1]; }
function planted(t, speed, wide, bend) {
  const at = (off) => { const [x, lift, over] = stride((t * speed - PI / 2 + off) / (2 * PI)); return [Math.asin(x * wide), 0, 0.05 + lift * bend + (lift ? 0 : 0.14 * sin(PI * Math.min(1, over * 2.2)) * (over < 0.4545 ? 1 : 0))]; };
  const legL = at(0); const legR = at(PI); return { legL, legR, s: sin(t * speed), low: max(cos(legL[0]) - (legL[2] > 0.2 ? 0.4 : 0), cos(legR[0]) - (legR[2] > 0.2 ? 0.4 : 0)) - 1 };
}
function steps(t, speed, wide, bend) { const s = sin(t * speed); return { legL: [s * wide, 0, max(0.03, sin(t * speed - 1.1 + PI)) * bend], legR: [-s * wide, 0, max(0.03, sin(t * speed - 1.1)) * bend], s, up: abs(cos(t * speed)) }; }
export function deep(act, t, seed = 0, talks = false) {
  if (isRiding(act)) return deepRide(act, t, seed, talks); if (isChore(act)) return deepChore(act, t, seed, talks);
  const quick = sin(t * 9); const slow = sin(t * 2.2 + seed); const bite = ease(sin(t * 2.1 - 0.9) * 0.9 + 0.35); // a hand on its way to the mouth and back
  const speaks = talks ? { armR: [-0.7 + slow * 0.16, 0.16, 1.3 + sin(t * 3.4) * 0.35, -0.2] } : {};
  switch (act) {
    case 'walk': { const { legL, legR, s, low } = planted(t, 5.6, 0.555, 1.05); const up = 1 + low * 6; return { ...REST, legL, legR, y: low * 0.85, x: -s * 0.02, tilt: cos(t * 5.6) * 0.028, lean: 0.06, turn: s * 0.17, armL: [s * 0.72, 0.1, 0.36 + max(0, -s) * 0.42, 0], armR: [-s * 0.72, 0.1, 0.36 + max(0, s) * 0.42, 0], head: [0.02 - up * 0.03, -s * 0.12, -cos(t * 5.6) * 0.028], yaw: 0.6 }; }
    case 'run': { const { legL, legR, s, up } = steps(t, 11.5, 1, 1.75); return { ...REST, legL, legR, y: up * 0.16 - 0.04, lean: 0.26, turn: s * 0.24, armL: [s * 1.15, 0.12, 1.65, 0.1], armR: [-s * 1.15, 0.12, 1.65, 0.1], head: [-0.16, 0, 0], yaw: 0.72 }; }
    case 'sit': { const w = max(-1, min(1, sin(t * 0.8 + seed) * 1.8)); const up = talks ? ease(sin(t * 1.5 + seed) * 1.6 + 0.35) : 0; const rest = { ...CHAIR, lean: 0.05 + sin(t * 2.1 + seed) * 0.012 + up * 0.05, turn: w * 0.09, head: [talks ? sin(t * 5.6) * 0.025 : 0, -w * 0.16, w * 0.04], legL: [1.5, 0.08, 1.5 - max(0, w) * 0.22], legR: [1.5, 0.1, 1.5 + max(0, -w) * 0.18] }; return { ...rest, armR: mixed(CHAIR.armR, [-0.62 + slow * 0.12, 0.16, 1.25 + sin(t * 3.4) * 0.25, -0.1], up), armL: mixed(CHAIR.armL, [-0.42, 0.12, 1.2, 0.2], up * ease(sin(t * 0.75 + seed) * 1.5 - 0.2)) }; }
    case 'sit_down': { const k = ease((t - 0.35) / 1); return { ...between({ ...REST, yaw: 0.5 }, { ...CHAIR, ...speaks }, k), lean: 0.05 * k + sin(k * PI) * 0.5, prop: k }; }
    case 'stand_up': { const k = 1 - ease((t - 0.45) / 1); return { ...between({ ...REST, yaw: 0.5, ...speaks }, CHAIR, k), lean: 0.05 * k + sin(k * PI) * 0.55, prop: k }; }
    case 'jump': { const p = (t * 1.15 + seed * 0.1) % 1; const air = p > 0.3 ? sin(((p - 0.3) / 0.7) * PI) : 0; const dip = p <= 0.3 ? sin((p / 0.3) * PI) : 0; return { ...REST, y: air * 0.75 - dip * 0.24, legL: [air * 0.5 + dip * 0.8, 0.06, air * 1.1 + dip * 1.5], legR: [air * 0.2 + dip * 0.8, 0.06, air * 0.7 + dip * 1.5], lean: dip * 0.3, armL: [-0.2 + dip * 0.7, 0.3 + air * 2.1, 0.3, 0], armR: [-0.2 + dip * 0.7, 0.3 + air * 2.1, 0.3, 0] }; }
    case 'dance': { const b = sin(t * 7); const c = cos(t * 3.5); return { ...REST, y: -abs(b) * 0.1, turn: c * 0.35, legL: [0.25 + b * 0.25, 0.1, 0.5 + b * 0.4], legR: [0.25 - b * 0.25, 0.1, 0.5 - b * 0.4], armL: [-0.5, 1.4 + 0.7 * max(-1, min(1, c * 2)), 0.9 + b * 0.3, 0], armR: [-0.5, 1.4 - 0.7 * max(-1, min(1, c * 2)), 0.9 - b * 0.3, 0], head: [0, 0, b * 0.12], yaw: c * 0.3 }; }
    case 'wave': return { ...REST, armR: [-0.2, 2.62, 0.3 + sin(t * 9) * 0.3, 0], armL: [0.02, 0.16, 0.25, 0], head: [0, 0, 0.07] };
    case 'sleep': return { ...REST, y: 0.9 + sin(t * 1.5) * 0.012, x: 1.55, tilt: PI / 2, legL: [0.35, 0, 0.7], legR: [0.2, 0, 0.45], armL: [-0.7, 0, 1.5, 0.3], armR: [-0.55, 0, 0.9 + sin(t * 1.5) * 0.03, 0.4], head: [0.1, 0, 0], shut: 1 };
    case 'fall': { const k = ease((t - 0.35) / 0.45) ** 2; const p = { ...REST, y: 0.34, x: 1.5, tilt: PI / 2 - 0.06, legL: [0.7, 0.1, 1], legR: [-0.2, 0.15, 0.3], armL: [-1.4, 0.4, 0.3, 0], armR: [-0.5, 0.9, 0.4, 0], head: [0.1, 0, 0.15] }; return { ...between({ ...REST, armL: [-1, 0.9, 0.4, 0], armR: [-1, 0.9, 0.4, 0] }, p, k), y: 0.34 * k + max(0, sin((t - 0.8) * 12)) * 0.08 * max(0, 1 - abs(t - 0.93) * 6) }; }
    case 'eat': return { ...CHAIR, lean: 0.1, yaw: 0.35, armL: [-0.72, 0.04, 0.8, 0.3], armR: mixed([-0.7, 0.02, 0.85, 0.3], [-0.95, 0.12, 2.05, 0.5], bite), head: [0.12 - bite * 0.08, 0, 0], down: 1 - bite };
    case 'drink': return { ...REST, armR: mixed([-0.55, 0.06, 1.2, 0.2], [-1.02, 0.12, 2.05, 0.5], bite), armL: [0, 0.12, 0.25, 0], head: [-bite * 0.2, 0, 0], yaw: 0.25 };
    case 'phone': return { ...REST, armR: [-0.62, 0.02, 1.5 + quick * 0.02, 0.4], armL: [-0.5, 0.02, 1.45, 0.65], head: [0.2, 0, 0.03], yaw: 0.3, down: 1 };
    case 'call': return { ...REST, armR: [-0.42, 0.5, 2.5, 0.1], armL: [-0.3 + slow * 0.2, 0.2, 1.1 + sin(t * 3) * 0.4, -0.1], head: [0, 0, 0.12], yaw: -0.2 };
    case 'read': return { ...CHAIR, armL: [-0.62, 0.02, 1.25, 0.3], armR: [-0.62, 0.02, 1.25, 0.3], head: [0.2, slow * 0.08, 0], yaw: 0.35, down: 1 };
    case 'write': return { ...CHAIR, lean: 0.2, yaw: 0.35, armL: [-0.72, 0.1, 0.75, 0.4], armR: [-0.74 + quick * 0.03, 0.04 + sin(t * 1.3) * 0.08, 0.85 + sin(t * 13) * 0.06, 0.35], head: [0.2, 0, -0.05], down: 1 };
    case 'type': return { ...CHAIR, lean: 0.1, yaw: 0.6, armL: [-0.7 + sin(t * 17) * 0.05, 0.04, 0.9, 0.1], armR: [-0.7 + cos(t * 19) * 0.05, 0.04, 0.9, 0.1], head: [0.1, 0, 0], down: 0.6 };
    case 'cook': return { ...REST, lean: 0.08, yaw: 0.3, armL: [-0.62, 0.1, 0.85, 0.1], armR: [-0.72 + sin(t * 5) * 0.1, 0.02 + cos(t * 5) * 0.14, 0.85, 0.25], head: [0.18, 0, 0], down: 1 };
    case 'sweep': { const s = sin(t * 3.4); return { ...REST, lean: 0.22, turn: s * 0.3, yaw: 0.35, legL: [0.16, 0.08, 0.2], legR: [-0.12, 0.08, 0.12], armL: [-0.98, -0.1, 0.85, 0.75], armR: [-0.72, -0.08, 0.62, 0.55], head: [0.16, 0, 0], down: 1, swing: s }; }
    case 'wash': { const s = sin(t * 8); return { ...REST, y: -0.52, lean: 0.38, yaw: 0.4, legL: [1.75, 0.4, 2.2], legR: [1.75, 0.4, 2.2], armL: [-0.95 + s * 0.14, 0, 0.5, 0.4], armR: [-0.95 - s * 0.14, 0, 0.5, 0.4], head: [0.05, 0, 0], down: 1 }; }
    case 'dig': { const p = (t * 0.75) % 1; const up = p < 0.55 ? ease(p / 0.55) : 1 - ease((p - 0.55) / 0.16); return { ...REST, lean: 0.42 - up * 0.42, yaw: 0.85, legL: [0.35, 0.1, 0.35], legR: [-0.3, 0.1, 0.2], armL: [-0.95 - up * 1.35, 0.02, 0.35 + up * 0.4, 0.3], armR: [-0.85 - up * 1.35, 0.02, 0.45 + up * 0.5, 0.3], head: [0.1 - up * 0.2, 0, 0], down: 1 - up, swing: up }; }
    case 'carry': { const { legL, legR, low } = planted(t, 5.2, 0.47, 0.85); return { ...REST, legL, legR, y: low * 0.85, lean: -0.08, armL: [-0.7, 0.06, 1, 0.05], armR: [-0.7, 0.06, 1, 0.05], yaw: 0.6 }; }
    case 'pray': return { ...REST, y: -0.4, lean: 0.08, yaw: 0.55, legL: [0.02, 0.07, 1.52], legR: [0.02, 0.07, 1.52], armL: [-0.68, -0.04, 1.5, 0.62], armR: [-0.68, -0.04, 1.5, 0.62], head: [0.24 + slow * 0.02, 0, 0], shut: 1 };
    case 'hide': { const s = sin(t * 26) * 0.014; return { ...REST, y: -0.52, x: s, lean: 0.36, yaw: 0.35, legL: [1.8, 0.1, 2.25], legR: [1.8, 0.1, 2.25], armL: [-1.05, 0.2, 2.1, 0.2], armR: [-1.05, 0.2, 2.1, 0.2], head: [-0.2, sin(t * 1.4) * 0.35, 0] }; }
    case 'knock': { const p = t % 1.7; const hit = p < 1.05 ? max(0, sin((p / 0.35) * PI * 2)) * (p % 0.35 < 0.175 ? 1 : 0) : 0; return { ...REST, yaw: 1.05, lean: 0.06, armR: [-1.05 - hit * 0.22, 0.04, 1.15 - hit * 0.35, 0.1], armL: [0, 0.12, 0.3, 0], legL: [0.12, 0.02, 0.1], legR: [-0.1, 0.02, 0.05] }; }
    case 'laugh': { const b = abs(sin(t * 8)); return { ...REST, y: -b * 0.03, lean: -0.1 + b * 0.05, armL: [-0.5, 0.05, 1.5, 0.75], armR: [-0.35, 0.35 + b * 0.1, 1.2, 0.2], head: [-0.16 + b * 0.09, 0, 0.06] }; }
    case 'cry': { const s = sin(t * 11) * 0.02; return { ...REST, lean: 0.14 + s, armL: [-0.85, 0.26, 2.15, 0.3], armR: [-0.85 + s, 0.26, 2.15, 0.3], head: [0.2 + s, 0, 0] }; }
    default: { const m = deepMove(act, t, seed, talks, planted); return m ? { ...REST, ...m } : deepGesture(act, t, seed, talks); }
  }
}

/* ---------- the drawn people ---------- */

// In the measure of komiks-cast.js: feet at 0, hips at -118, shoulders at -222, head at -334, the face looks to +x. low: how much lower the hips are; legs: [knee, foot] for both; arms: [elbow, hand, elbow, hand]; lie: 1 lies on its side.
const STAND = { low: 0, lean: 0, hop: 0, legs: [[[-26, -66], [-27, -14]], [[26, -66], [27, -14]]], arms: [[-88, -178], [-70, -130], [90, -178], [76, -130]], nod: 0, lie: 0 };
const SEAT = { ...STAND, low: 50, seat: 1, legs: [[[52, -72], [44, -14]], [[84, -66], [88, -14]]], arms: [[-84, -172], [-18, -124], [92, -172], [78, -120]] };
const flatSteps = (t, speed, wide, high) => [PI, 0].map((o, i) => { const [at, up] = stride((t * speed + o - PI / 2) / (2 * PI)); const x = at * wide; const lift = up * high; return [[(i ? 12 : -12) + x * 0.55 + 10 + lift * 0.5, -68 - lift * 0.35], [(i ? 12 : -12) + x, -14 - lift]]; });
export function flat(act, t, seed = 0, talks = false) {
  if (isRiding(act)) return flatRide(act, t, seed, talks); if (isChore(act)) return flatChore(act, t, seed, talks);
  const slow = sin(t * 2.2 + seed); const quick = sin(t * 9); const bite = ease(sin(t * 2.1 - 0.9) * 0.9 + 0.35); const speak = [[98, -196], [112 + sin(t * 4.3) * 12, -240 + cos(t * 4.3) * 14]]; const arms = (e1, h1, e2, h2) => [e1, h1, e2, h2];
  switch (act) {
    case 'walk': { const s = sin(t * 5.6); return { ...STAND, hop: abs(cos(t * 5.6)) * 8, lean: 0.04, legs: flatSteps(t, 5.6, 55, 26), arms: arms([-76, -178], [-62 + s * 52, -134], [80, -178], [66 - s * 52, -134]) }; }
    case 'run': { const s = sin(t * 11.5); return { ...STAND, hop: abs(cos(t * 11.5)) * 22, lean: 0.2, legs: flatSteps(t, 11.5, 84, 66), arms: arms([-84 + s * 40, -172], [-40 + s * 96, -178 - s * 26], [84 - s * 40, -172], [62 - s * 96, -178 + s * 26]), nod: -0.08 }; }
    case 'sit': return { ...SEAT, ...(talks && { arms: arms([-84, -172], [-18, -124], ...speak) }) };
    case 'sit_down': { const k = ease((t - 0.35) / 1); return { ...between(STAND, SEAT, k), lean: sin(k * PI) * 0.34 }; }
    case 'stand_up': { const k = 1 - ease((t - 0.45) / 1); return { ...between(STAND, SEAT, k), lean: sin(k * PI) * 0.36 }; }
    case 'jump': { const p = (t * 1.15 + seed * 0.1) % 1; const air = p > 0.3 ? sin(((p - 0.3) / 0.7) * PI) : 0; const dip = p <= 0.3 ? sin((p / 0.3) * PI) : 0; return { ...STAND, hop: air * 120, low: dip * 30, legs: [[[-34 - air * 16, -66 + dip * 6], [-27 - air * 34, -14 + air * 4]], [[34 + air * 22, -70 + dip * 6], [27 + air * 4, -14 - air * 14]]], arms: arms([-100, -200 - air * 50], [-112, -150 - air * 220], [100, -200 - air * 50], [112, -150 - air * 220]) }; }
    case 'dance': { const b = sin(t * 7); const c = cos(t * 3.5); return { ...STAND, low: abs(b) * 10, lean: c * 0.1, legs: [[[-40 - b * 12, -70], [-34, -14 - max(0, b) * 26]], [[40 - b * 12, -70], [34, -14 - max(0, -b) * 26]]], arms: arms([-112, -230 - c * 34], [-96 + b * 14, -262 - c * 96], [112, -230 + c * 34], [96 + b * 14, -262 + c * 96]), nod: b * 0.08 }; }
    case 'wave': return { ...STAND, arms: arms([-88, -178], [-70, -130], [114, -262], [122 + sin(t * 9) * 30, -372]), nod: 0.05 };
    case 'sleep': return { ...STAND, lie: 1, legs: [[[-10, -70], [-34, -20]], [[30, -72], [4, -16]]], arms: arms([-60, -160], [10, -200], [70, -170], [40, -230]), shut: 1 };
    case 'fall': { const k = ease((t - 0.35) / 0.45) ** 2; return { ...STAND, lie: k, legs: [[[-40, -76], [-64, -30]], [[40, -66], [60, -10]]], arms: arms([-110, -250], [-130, -320], [110, -240], [140, -300]) }; }
    case 'eat': return { ...SEAT, table: 1, arms: arms([-84, -186], [-2, -186], [104, -190], mixed([78, -190], [40, -284], bite)), nod: 0.05 - bite * 0.05 };
    case 'drink': return { ...STAND, arms: arms([-88, -178], [-70, -130], [108, -206], mixed([84, -212], [46, -280], bite)), nod: -bite * 0.12 };
    case 'phone': return { ...STAND, arms: arms([-84, -174], [20, -196], [104, -184], [72, -222 + quick]), nod: 0.1 };
    case 'call': return { ...STAND, arms: arms([-88, -178], [-60 + slow * 10, -140], [128, -238], [104, -316]), nod: 0.06 };
    case 'read': return { ...SEAT, arms: arms([-80, -178], [4, -186], [106, -182], [98, -186]), nod: 0.1 };
    case 'write': return { ...SEAT, table: 1, lean: 0.1, arms: arms([-80, -190], [6, -190], [104, -192], [76 + sin(t * 1.3) * 16 + sin(t * 13) * 4, -190 + sin(t * 11) * 3]), nod: 0.1 };
    case 'type': return { ...SEAT, table: 1, arms: arms([-80, -190], [16, -190 + sin(t * 17) * 5], [102, -190], [72, -190 + cos(t * 19) * 5]), nod: 0.04 };
    case 'cook': return { ...STAND, table: 2, arms: arms([-86, -188], [-8, -176], [106, -196], [66 + cos(t * 5) * 20, -196 + sin(t * 5) * 7]), nod: 0.08 };
    case 'sweep': { const s = sin(t * 3.4); return { ...STAND, lean: 0.1, legs: [[[-30, -66], [-40, -14]], [[36, -66], [40, -14]]], arms: arms([-70, -184], [48 + s * 10, -222], [104, -176], [70 + s * 22, -158]), nod: 0.1, swing: s }; }
    case 'wash': { const s = sin(t * 8); return { ...STAND, low: 62, lean: 0.22, legs: [[[52, -86], [30, -14]], [[86, -80], [66, -14]]], arms: arms([-60, -160], [44 + s * 14, -128], [104, -170], [92 - s * 14, -124]), nod: 0.04 }; }
    case 'dig': { const p = (t * 0.75) % 1; const up = p < 0.55 ? ease(p / 0.55) : 1 - ease((p - 0.55) / 0.16); return { ...STAND, lean: 0.2 - up * 0.26, legs: [[[-36, -68], [-52, -14]], [[46, -72], [56, -14]]], arms: arms(mixed([-40, -170], [-40, -260], up), mixed([54, -160], [20, -340], up), mixed([108, -190], [116, -262], up), mixed([100, -140], [92, -332], up)), nod: 0.08 - up * 0.1, swing: up }; }
    case 'carry': return { ...STAND, hop: abs(cos(t * 5.2)) * 5, lean: -0.05, legs: flatSteps(t, 5.2, 47, 18), arms: arms([-84, -170], [6, -146], [112, -176], [118, -148]) };
    case 'pray': return { ...STAND, low: 54, legs: [[[-8, -22], [-74, -16]], [[30, -20], [-40, -12]]], arms: arms([-72, -176], [44, -226], [100, -178], [56, -224]), nod: 0.12, shut: 1 };
    case 'hide': return { ...STAND, low: 66, lean: 0.14 + sin(t * 26) * 0.006, legs: [[[54, -94], [34, -14]], [[88, -88], [70, -14]]], arms: arms([-104, -240], [-66, -300], [114, -236], [92, -300]) };
    case 'knock': { const p = t % 1.7; const hit = p < 1.05 && p % 0.35 < 0.13 ? 1 : 0; return { ...STAND, lean: 0.03, arms: arms([-88, -178], [-70, -130], [104, -214], [140 + hit * 16, -262]), knocks: hit }; }
    case 'laugh': { const b = abs(sin(t * 8)); return { ...STAND, low: b * 5, lean: -0.07, arms: arms([-88, -174], [4, -156], [102, -186], [34, -166]), nod: -0.1 + b * 0.05 }; }
    case 'cry': return { ...STAND, lean: 0.05, arms: arms([-104, -214], [-34, -304 + quick], [112, -214], [66, -304 - quick]), nod: 0.1 };
    default: return flatMove(act, t, seed, talks, flatSteps) || flatGesture(act, t, seed, talks);
  }
}
// Whole seconds at which something is heard while it is done: [seconds between, name of the sound in ambience.js].
export const HEARD_OF = { walk: [PI / 5.6, 'step'], run: [PI / 11.5, 'step'], carry: [PI / 5.2, 'step'], knock: [1.7, 'knock'], jump: [1 / 1.15, 'step'], dig: [1 / 0.75, 'step'] };
export const heardAt = (act, seconds) => { const [every, name] = HEARD_OF[act] || []; return every ? Array.from({ length: floor(max(0, seconds - 0.15) / every) + 1 }, (_, i) => [i * every + (act === 'knock' ? 0.02 : every * 0.5), name]).filter(([at]) => at < seconds - 0.1) : []; };
