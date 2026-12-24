// What makes the office live. Every bot has a desk of its own with a chair and a computer. With work it sits there; without it, it goes out to play or rest.
// The robots are small pictures (cast.js) over the empty rooms. Only what is on the screen moves, and slower while a video is being made.
import { CAST } from './cast.js';

export const WIDE = 1156; // units of the scene; the sheets have two pixels for each
export const HIGH = 2175;
const PARK = 1609; // where the park begins
const { sin, cos, abs, floor, min, max, atan2, hypot, PI } = Math;
const clamp = (v, a = 0, b = 1) => min(b, max(a, v));
const ease = (p) => p * p * (3 - 2 * p);
const mix = (a, b, p) => a + (b - a) * p;
const deg = (r) => (r * 180) / PI;
const wrap = (t, long) => ((t % long) + long) % long;

/* ---------- the desks ---------- */

// Left side and floor of each desk. These bots have the furniture of the picture itself instead: art is how they look at it.
const DESKS = {
  ...Object.fromEntries(['broll', 'gen', 'music', 'sfx', 'export'].map((id, i) => [id, [74 + i * 134, 601]])),
  ...Object.fromEntries(['seo', 'analysis', 'security', 'research', 'schedule', 'night'].map((id, i) => [id, [78 + i * 152, 827]])),
  ...Object.fromEntries(['it', 'revise', 'translate', 'comment', 'posting'].map((id, i) => [id, [82 + i * 187, 1029]])),
  manager: [392, 1244], ads: [592, 1244],
};
const PLACED = ['repurpose', 'caption', 'editor', 'edit'];
const STAY = ['admin', 'dm']; // the boss and the receptionist never leave
const artAt = (name) => { const [, , , w, h, x, y] = CAST[name]; return [x / 2 + w / 4, y / 2 + h / 2]; }; // the middle of its lower side

/* ---------- where they are without work ---------- */

// Every pose gives the middle of the feet { x, y }, and as needed: r degrees, s size, flip, step (the other foot), o how visible, wear another picture, z what it stands before.
// natural: the side to which the picture looks, 1 is right.
function stroll(t, a, b, speed, rest, start) {
  const go = (b - a) / speed;
  const u = wrap(t + start * (go + rest) * 2, (go + rest) * 2);
  if (u < go) return [mix(a, b, u / go), 1, true];
  if (u < go + rest) return [b, u < go + rest * 0.6 ? 1 : -1, false];
  if (u < go * 2 + rest) return [mix(b, a, (u - go - rest) / go), -1, true];
  return [a, u < (go + rest) * 2 - rest * 0.4 ? -1 : 1, false];
}
const walker = (y, from, to, speed, start, natural) => (t) => {
  const [x, way, going] = stroll(t, from, to, speed, 2.4, start);
  const beat = t * 7.5 + start * 9;
  return { x, y: y - (going ? abs(sin(beat)) * 2.4 : 0), ground: y, r: going ? sin(beat) * 3.5 : sin(t * 2) * 1.2, flip: way !== natural, step: going && floor(beat / PI) % 2 === 1 };
};
function along(keys, u) {
  let i = 0;
  while (i < keys.length - 2 && u > keys[i + 1][0]) i++;
  const [a, b] = [keys[i], keys[i + 1]];
  const p = ease(clamp((u - a[0]) / (b[0] - a[0] || 1)));
  return a.slice(1).map((v, n) => mix(v, b[n + 1], p));
}
const STOPS = [0, -197, -430, -659, -430, -197, 0, 210, 401, 210]; // the lift: how far each floor is from the third
const RIDE = STOPS.flatMap((y, i) => { const next = STOPS[(i + 1) % STOPS.length]; return [[2.6, y, y], [abs(next - y) / 105 + 0.5, y, next]]; });
const ROUND = RIDE.reduce((sum, [long]) => sum + long, 0);
function lift(t) {
  let u = t % ROUND;
  for (const [long, a, b] of RIDE) { if (u < long) return mix(a, b, ease(u / long)); u -= long; }
  return 0;
}
const SLIDE = [[0, 33, -62, 0.45, 0, 24], [0.5, 32, -56, 0.55, 1, 20], [1.4, 22, -26, 0.85, 1, 8], [2.1, 0, 0, 1, 1, 0], [2.6, -11, 17, 1, 1, -9], [3, -11, 9, 1, 1, 6], [3.4, -11, 15, 1, 1, -5], [6.6, -11, 15, 1, 1, 5], [7, -11, 15, 1, 0, 0], [7.6, 33, -62, 0.45, 0, 24]];

// Badminton: whoever is there plays, one side after the other. feet, hand: where the racket is held, rest: how, long: to the middle of the strings.
const SIDE = {
  translate: { left: true, feet: [186, 139], hand: [24, -42], rest: 32, long: 33, prop: 'bpR' }, research: { left: true, feet: [123, 234], hand: [33, -55], rest: 66, long: 37, prop: 'bgR' },
  schedule: { left: false, feet: [385, 144], hand: [-27, -45], rest: -34, long: 33, prop: 'bbR' }, security: { left: false, feet: [462, 224], hand: [-30, -46], rest: -28, long: 39, prop: 'boR' },
};
const FLIGHT = 1.15;
function turns(here) {
  const [l, r] = [true, false].map((left) => Object.keys(SIDE).filter((id) => SIDE[id].left === left && here(id)));
  return l.length && r.length ? Array.from({ length: max(l.length, r.length) }, (_, i) => [l[i % l.length], r[i % r.length]]).flat() : [];
}
const hitAt = (id) => { const { feet, hand, rest, long } = SIDE[id]; const a = (rest * PI) / 180; return [feet[0] + hand[0] + sin(a) * long, feet[1] + hand[1] - cos(a) * long]; };
function nearHit(t, id, order) { // seconds from the nearest moment this one hits
  const round = FLIGHT * order.length;
  return order.reduce((best, who, i) => { if (who !== id) return best; const u = wrap(t - i * FLIGHT, round); const n = u > round / 2 ? u - round : u; return abs(n) < abs(best) ? n : best; }, 99);
}
const swing = (n) => (n < -0.42 || n > 0.45 ? 0 : n < 0 ? -ease((n + 0.42) / 0.42) * (n > -0.12 ? -n / 0.12 : 1) : ease(1 - n / 0.45) * sin(clamp(n / 0.12) * (PI / 2)));
const player = (id, i) => (t, game) => {
  const { feet, left } = SIDE[id];
  const n = nearHit(t, id, game.rally);
  const jump = abs(n) < 0.3 ? cos((n / 0.3) * (PI / 2)) : 0;
  return { x: feet[0] + sin(t * 1.1 + i * 2) * 5, y: PARK + feet[1] - jump * 11 - abs(sin(t * 4 + i)) * 1.4, ground: PARK + feet[1], r: sin(t * 2.2 + i) * 2.5, flip: false, step: jump > 0.1 || (left && floor(t * 3 + i) % 2 === 1) };
};
// Basketball: one dribbles, jumps and scores; another gets the ball and throws it back, or it is fetched when nobody is there.
const HOOP = [865, 20];
const GAME = 8.4;
const PONG = 1.3;
const SHOT = 5.2;
const corner = (t) => (floor(t / SHOT) % 2 ? [1046, 392] : [1040, 462]);
const float = (x, y, start, wide) => (t) => ({ x: x + sin(t * 0.31 + start) * wide, y: PARK + y + cos(t * 0.43 + start) * 6 + sin(t * 1.7 + start) * 1.6, r: sin(t * 1.1 + start) * 3.5, half: true });
const nod = (start, most = 3.4) => (t, busy) => {
  const u = t * 1.4 * (busy ? 2.4 : 1) + start * 5;
  const look = sin(t * 0.37 + start * 11);
  return { r: sin(u) * most * 0.55 + (look > 0.55 ? 3.5 : look < -0.6 ? -3 : 0) * ease(clamp((abs(look) - 0.55) * 4)), dy: abs(sin(u)) * -1.3, dx: look * 0.9 };
};

const FREE = {
  night: (t) => { const [x, y] = artAt('swing'); return { x, y, r: sin(t * 1.75) * 15, wear: 'swing', z: 300 }; },
  music: (t) => { const [hx, hy] = artAt('slide'); const u = t % 7.6; const [x, y, s, o, r] = along(SLIDE, u); const plays = u > 3.4 && u < 6.6; return { x: hx + x, y: hy + y - (plays ? abs(sin(u * 5)) * 5 : 0), s, o, r: plays ? sin(u * 6) * 8 : r, wear: 'slide', z: 340 }; },
  sfx: (t) => { const [x, y] = artAt('climb'); const p = (1 - cos(t * 0.55)) / 2; return { y: y + mix(20, -36, p), x: x + mix(-2.5, 4, p), r: sin(t * 5) * 5 * abs(sin(t * 0.55)), wear: 'climb', z: 340 }; },
  comment: (t) => { const [x, y] = artAt('sit_comment'); return { x, y, r: sin(t * 1.1) * 1.8, wear: 'sit_comment', z: 1200 }; },
  posting: (t) => ({ x: 1030, y: 1003 + lift(t), r: sin(t * 2) * 1.2, z: 2300 }),
  export: (t) => { const [x, way, going] = stroll(t, 190, 860, 115, 3.2, 0.3); return { x, y: 1544 + (going ? sin(t * 31) * 0.6 : 0), ground: 1544, r: going ? way * -1.6 : 0, flip: way > 0, wear: 'scooter' }; },
  revise: walker(1501, 150, 880, 33, 0.3, 1),
  it: walker(PARK + 304, 70, 1085, 38, 0.62, 1),
  ...Object.fromEntries(Object.keys(SIDE).map((id, i) => [id, player(id, i)])),
  gen: (t) => { const u = t % GAME; const jump = u > 1.55 && u < 2.45 ? 4 * ((u - 1.55) / 0.9) * (1 - (u - 1.55) / 0.9) : 0; const glad = u > 2.8 && u < 4.4; return { x: 776, y: PARK + 160 - jump * 34 - (glad ? abs(sin(u * 8)) * 9 : abs(sin(t * 3)) * 1.6), ground: PARK + 160, r: glad ? sin(u * 9) * 8 : sin(t * 2) * 2 }; },
  analysis: (t) => { const u = t % GAME; const jump = u > 1.75 && u < 2.55 ? 4 * ((u - 1.75) / 0.8) * (1 - (u - 1.75) / 0.8) : 0; return { x: 950 + sin(t * 0.9) * 13, y: PARK + 178 - jump * 26 - abs(sin(t * 3.4)) * 1.8, ground: PARK + 178, r: sin(t * 2.4) * 4, flip: true }; },
  broll: (t) => ({ x: 1035 + sin(t * 0.7) * 5, y: PARK + 226 - abs(sin(t * 3.3)) * 2, ground: PARK + 226, r: sin(t * 3.3) * 2.5, flip: true, step: floor((t * 3.3) / PI) % 2 === 1 }),
  seo: (t) => ({ x: 462 + sin(t * 2.4) * 3, y: PARK + 459 - abs(sin(t * 4.8)) * 2, ground: PARK + 459, r: sin(t * 2.4) * 2.5 }),
  edit: (t) => ({ x: 688 + sin(t * 2.4 + 2) * 3, y: PARK + 460 - abs(sin(t * 4.8 + 1)) * 2, ground: PARK + 460, r: sin(t * 2.4 + 2) * 2.5 }),
  editor: (t) => { const u = t % SHOT; const x = u < 0.35 ? -34 : u < 1.2 ? mix(-34, 26, ease((u - 0.35) / 0.85)) : u < 2 ? 26 : mix(26, -34, ease(clamp((u - 2) / 2.2))); const runs = (u > 0.35 && u < 1.2) || (u > 2 && u < 4.2); return { x: 846 + x, y: PARK + 480 - (runs ? abs(sin(t * 10)) * 4 : 0), ground: PARK + 480, r: runs ? sin(t * 10) * 4 : 0, flip: u >= 2 && u < 4.6, step: runs && floor((t * 10) / PI) % 2 === 1 }; },
  manager: (t) => { const u = t % SHOT; const up = floor(t / SHOT) % 2 === 1; const p = u < 1.35 || u > 3.2 ? 0 : u < 1.8 ? ease((u - 1.35) / 0.45) : u < 2.6 ? 1 : 1 - ease((u - 2.6) / 0.6); return { x: 1052 + sin(t * 2.6) * 5 * (1 - p) - p * 6, y: PARK + 460 + (up ? -34 : 12) * p - abs(sin(t * 5)) * 2 * (1 - p), ground: PARK + 460, r: (up ? 16 : -38) * p + sin(t * 2.6) * 3 * (1 - p), flip: true }; },
  caption: float(150, 415, 0, 40), ads: float(295, 466, 2.2, 44), repurpose: float(322, 393, 4.1, 30),
};
const RINGS = { caption: 'r1', ads: 'r2', repurpose: 'r3' };
const STEPS = new Set(['night', 'music', 'sfx', 'broll', 'repurpose', 'seo', 'security', 'ads', 'caption', 'editor', 'edit', 'research', 'translate', 'export', 'schedule']); // those with a picture of walking legs
const LEFT = new Set(['night', 'security', 'caption', 'edit', 'schedule']); // their picture looks to the left

/* ---------- balls and rackets ---------- */

const arc = (a, b, p, up) => [mix(a[0], b[0], p), mix(a[1], b[1], p) - 4 * up * p * (1 - p)];
function basket(t, here) {
  if (!here('gen')) return here('broll') ? { at: [996, 208 - abs(cos(t * 6.65)) * 36], r: t * 90 } : null;
  const u = t % GAME;
  if (u < 1.6) return { at: [812, 136 - abs(cos(u * 7.85)) * 34], r: u * 90 };
  if (u < 1.95) return { at: arc([812, 104], [822, 32], ease((u - 1.6) / 0.35), 0) };
  if (u < 2.75) return { at: arc([822, 32], HOOP, (u - 1.95) / 0.8, 34), r: u * 300 };
  if (u < 3.15) return { at: arc(HOOP, [867, 116], ((u - 2.75) / 0.4) ** 1.7, 0) };
  if (!here('broll')) return { at: u < 5.4 ? arc([867, 116], [812, 136], (u - 3.15) / 2.25, 22 * abs(cos((u - 3.15) * 2.8))) : [812, 136 - abs(cos((u - 5.4) * 7.85)) * 34], r: u * -120 };
  if (u < 4) return { at: arc([867, 116], [998, 196], (u - 3.15) / 0.85, 30), r: u * 400 };
  if (u < 6.6) return { at: [996, 208 - abs(cos((u - 4) * 6.65)) * 36], r: u * 90 };
  if (u < 7.6) return { at: arc([996, 174], [812, 104], u - 6.6, 46), r: u * -300 };
  return { at: [812, 104 + sin((u - 7.6) * 4) * 2] };
}
function shuttle(t, here, game) {
  if (!game.rally.length) return null;
  const u = wrap(t, FLIGHT * game.rally.length) / FLIGHT;
  const p = u % 1;
  const [a, b] = [hitAt(game.rally[floor(u)]), hitAt(game.rally[(floor(u) + 1) % game.rally.length])];
  return { at: arc(a, b, p, 62), r: deg(atan2(b[1] - a[1] - 248 * (1 - 2 * p), b[0] - a[0])) + 270 };
}
function pong(t, here) {
  if (!here('seo') || !here('edit')) return null;
  const u = (t % PONG) / PONG;
  const p = (u % 0.5) * 2;
  return { at: [mix(506, 650, u >= 0.5 ? 1 - p : p), p < 0.68 ? mix(386, 414, p / 0.68) - 96 * (p / 0.68) * (1 - p / 0.68) : 414 - 60 * ((p - 0.68) / 0.64) * (1 - (p - 0.68) / 0.64)] };
}
function soccer(t, here) {
  if (!here('editor')) return null;
  const u = t % SHOT;
  const [cx, cy] = here('manager') ? corner(t) : [1082, 440]; // without a keeper it goes in
  if (u < 1.2) return { at: [900, 469] };
  if (u < 1.85) { const p = (u - 1.2) / 0.65; return { at: arc([900, 469], [cx, cy], p, 14), r: p * 540 }; }
  if (u < 2.7) return { at: [cx, cy + sin(clamp((u - 1.85) * 3) * PI) * 3], r: 540 };
  if (u < 4.3) { const p = ease((u - 2.7) / 1.6); return { at: [mix(cx, 900, p), mix(cy, 469, p) - abs(sin(p * 9)) * (1 - p) * 16], r: 540 - p * 720 }; }
  return { at: [900, 469] };
}
const paddle = (who, x, y, hit, way, rest) => (t, here) => { if (!here(who)) return null; const u = wrap((t % PONG) / PONG - hit + 0.5, 1) - 0.5; return { at: [x, y + sin(t * 3) * 1.2], r: rest + (here('seo') && here('edit') && abs(u) < 0.17 ? way * cos((u / 0.17) * (PI / 2)) * 42 : 0) }; };
const HELD = '50% 86.5%';
const THINGS = { // name -> [motion, where it turns, what it stands before]
  ball: [basket, '50% 50%', 230], shuttle: [shuttle, '50% 50%', 250], pong: [pong, '50% 50%', 470], soccer: [soccer, '50% 50%', 484], beach: [(t) => ({ at: [215 + sin(t * 0.5) * 60, 384 + cos(t * 0.8) * 12 - abs(sin(t * 1.6)) * 7], r: t * 34 }), '50% 50%', 380],
  tpR: [paddle('seo', 496, 410, 0, 1, 20), HELD, 470], tgR: [paddle('edit', 659, 414, 0.5, -1, -30), HELD, 470],
  ...Object.fromEntries(Object.entries(SIDE).map(([id, { feet, hand, rest, prop }], i) => [prop, [(t, here, game) => { if (!here(id)) return null; const n = nearHit(t, id, game.rally); const m = player(id, i)(t, game); return { at: [m.x + hand[0], m.y - PARK + hand[1]], r: rest + (rest > 0 ? 1 : -1) * swing(n) * 62 }; }, HELD, feet[1] + 30]])),
};

/* ---------- on the page ---------- */

// levels: the pictures from the top, { el, top, high }; seats: id of the bot -> its button, which goes where the bot goes. scene holds everything.
export function createPlay(scene, levels, seats, still) {
  const layer = Object.assign(document.createElement('div'), { className: 'riding' });
  scene.append(layer);
  const sheets = Object.fromEntries(['men', 'play', 'desks'].map((name) => [name, { img: Object.assign(new Image(), { decoding: 'async' }), ready: false }]));
  let unit = 1;
  let clock = 20; // they are already busy when the page opens
  let resting = still;
  const seen = new Set();
  const levelOf = (y) => levels.findLastIndex((l) => y >= l.top);
  const shown = (y) => seen.has(levelOf(clamp(y, 0, HIGH - 1)));

  // One picture on its own small canvas. x and y are the middle of its lower side, in units.
  function add(name, z = 0, turns = '50% 92%') {
    const el = Object.assign(document.createElement('canvas'), { className: 'one' });
    Object.assign(el.style, { zIndex: z, transformOrigin: turns });
    layer.append(el);
    const one = { el, z, turns, name: '', step: false, half: false, key: '' };
    wear(one, name);
    return one;
  }
  function wear(one, name) {
    if (one.name === name) return;
    one.name = name;
    const [, , , w, h] = CAST[name];
    Object.assign(one, { w: w / 2, h: h / 2, drawn: '' });
    Object.assign(one.el, { width: w, height: h });
    measure(one);
    paint(one);
  }
  const measure = ({ el, w, h }) => Object.assign(el.style, { width: `${w * unit}px`, height: `${h * unit}px` });
  // With the other foot in front, the legs are drawn the other way around. half: what is under water is not there.
  function paint(one) {
    const [sheet, sx, sy, w, h] = CAST[one.name];
    const key = `${one.name}${one.step}${one.half}`;
    if (!sheets[sheet].ready || one.drawn === key) return;
    one.drawn = key;
    const c = one.el.getContext('2d');
    const { img } = sheets[sheet];
    c.clearRect(0, 0, w, h);
    const hip = Math.round(h * (one.half ? 0.72 : one.step ? 0.765 : 1));
    c.drawImage(img, sx, sy, w, hip, 0, 0, w, hip);
    if (!one.step || one.half) return;
    c.save();
    c.translate(w, 0);
    c.scale(-1, 1);
    c.drawImage(img, sx, sy + hip, w, h - hip, 0, hip, w, h - hip);
    c.restore();
  }
  function put(one, x, y, r = 0, sx = 1, sy = 1, o = 1) {
    const key = `translate(${((x - one.w / 2) * unit).toFixed(1)}px,${((y - one.h) * unit).toFixed(1)}px) rotate(${r.toFixed(1)}deg) scale(${sx.toFixed(2)},${sy.toFixed(2)})`;
    if (one.key !== key) { one.key = key; one.el.style.transform = key; }
    if (one.o !== o) { one.o = o; one.el.style.opacity = o; }
  }
  const order = (one, z) => { z = Math.round(z); if (one.z !== z) { one.z = z; one.el.style.zIndex = z; } };

  // What stands still: the desks, and what is in front on the pavement.
  const fixed = [];
  const fix = (name, x, y, z) => { const one = add(name, z); fixed.push([one, x, y]); return one; };
  const screens = new Map();
  for (const [id, [x, y]] of Object.entries(DESKS)) {
    for (const [part, z] of [['chair', -4], ['desk', 0]]) { const [, , , w, h, ox, oy] = CAST[`${part}_${id}`]; fix(`${part}_${id}`, x + ox / 2 + w / 4, y - 115 + oy / 2 + h / 2, y + z); }
    const el = Object.assign(document.createElement('canvas'), { className: 'one glass', width: 104, height: 66 });
    el.style.zIndex = y + 1;
    layer.append(el);
    screens.set(id, { el, x: x + 67.2, y: y - 115 + 13.6, w: 51.8, h: 32.6, own: 0, last: '' });
  }
  for (const name of ['lamp0', 'lamp1', 'lamp2', 'lamp3', 'lamp4', 'bed']) { const [x, y] = artAt(name); fix(name, x, y, y + (name === 'bed' ? 0 : 6)); }

  const bots = new Map();
  for (const [id, seat] of seats) {
    const stays = STAY.includes(id);
    const art = stays ? `head_${id}` : PLACED.includes(id) ? `sit_${id}` : '';
    const shade = Object.assign(document.createElement('i'), { className: 'shade' });
    if (!stays) layer.append(shade);
    layer.append(seat);
    bots.set(id, { id, seat, art, stays, shade, one: add(art || id), working: false, busy: false, at: stays ? 'desk' : 'free', since: 0, from: null, x: 0, y: 0, nod: nod((seats.size + bots.size * 0.37) % 1, stays ? 4 : 3) });
  }
  const rings = Object.fromEntries(Object.entries(RINGS).map(([id, name]) => [id, [add(`${name}B`, 0, '50% 50%'), add(`${name}F`, 0, '50% 0%')]]));
  const things = Object.entries(THINGS).map(([name, [move, turn, z]]) => ({ one: add(name, PARK + z, turn), move }));

  const here = (id) => bots.get(id)?.at === 'free';
  const game = { rally: [] };
  // At the desk: hidden behind it to the waist, and busy with the keys.
  function atDesk(bot, t) {
    if (bot.art) {
      const [x, y] = artAt(bot.art);
      const { r, dx, dy } = bot.nod(t, bot.busy);
      return { x: x + dx, y: y + dy, r: bot.stays ? r : r * 0.6, wear: bot.art, z: y + 20 };
    }
    const [x, y] = DESKS[bot.id];
    return { x: x + 39, y: y - 40 - (bot.busy ? abs(sin(t * 8)) * 1.3 : 0), r: bot.busy ? sin(t * 4) * 1.6 : bot.nod(t, false).r * 0.6, flip: LEFT.has(bot.id), z: y - 2 };
  }
  const WAY = 460; // units a second between the desk and the park
  function poseOf(bot, t) {
    if (bot.at === 'desk') return atDesk(bot, t);
    const free = () => FREE[bot.id](t, game);
    if (bot.at === 'free') return free();
    const to = bot.working ? atDesk(bot, t) : free();
    const goal = [to.x, to.ground ?? to.y];
    const long = clamp(hypot(goal[0] - bot.from[0], goal[1] - bot.from[1]) / WAY, 0.8, 2.6);
    const p = (t - bot.since) / long;
    if (p >= 1) { bot.at = bot.working ? 'desk' : 'free'; game.rally = turns(here); return poseOf(bot, t); }
    const beat = t * 15;
    const right = goal[0] > bot.from[0];
    return { x: mix(bot.from[0], goal[0], ease(p)), y: mix(bot.from[1], goal[1], ease(p)) - abs(sin(beat)) * 7, r: sin(beat) * 5, flip: right === LEFT.has(bot.id), step: floor(beat / PI) % 2 === 1, z: 2600 };
  }
  function pose(bot, t) {
    const { x, y, r = 0, s = 1, o = 1, flip = false, step = false, half = false, ground, z, wear: art } = poseOf(bot, t);
    const { one, seat, shade } = bot;
    Object.assign(bot, { x, y });
    wear(one, art || bot.id);
    if (one.turns !== (art === 'swing' ? '50% -5%' : '50% 92%')) { one.turns = art === 'swing' ? '50% -5%' : '50% 92%'; one.el.style.transformOrigin = one.turns; }
    const legs = step && !art && STEPS.has(bot.id);
    if (one.step !== legs || one.half !== half) { Object.assign(one, { step: legs, half }); paint(one); }
    order(one, z ?? ground ?? y);
    put(one, x, y + (half ? 25 : 0), r, flip ? -s : s, s, o);
    const box = `translate(${((x - 30) * unit).toFixed(1)}px,${((y - (bot.stays ? 42 : 74) + (half ? 20 : 0)) * unit).toFixed(1)}px)`;
    if (bot.box !== box) { bot.box = box; seat.style.transform = box; }
    const dark = ground !== undefined && bot.at === 'free';
    if (bot.dark !== dark) { bot.dark = dark; shade.hidden = !dark; }
    if (dark) { shade.style.transform = `translate(${((x - 24) * unit).toFixed(1)}px,${((ground - 5) * unit).toFixed(1)}px) scale(${clamp(1 + (y - ground) / 60, 0.45).toFixed(2)})`; if (bot.ground !== ground) { bot.ground = ground; shade.style.zIndex = Math.round(ground) - 2; } }
    const ring = rings[bot.id];
    if (ring) {
      const [back, front] = ring;
      if (back.off === half) { back.off = !half; back.el.hidden = front.el.hidden = !half; }
      if (half) { order(back, y - 2); order(front, y + 40); put(back, x, y + 26, r); put(front, x, y + 19, r); }
    }
  }
  // The computers: a quiet face, or the work going by.
  function glow(t) {
    for (const [id, s] of screens) {
      if (!shown(s.y) || s.own > performance.now()) continue;
      const { at, busy } = bots.get(id);
      const on = at === 'desk' && busy;
      const now = on ? `on${floor(t * 6)}` : at === 'desk' ? 'ready' : 'off';
      if (s.last === now) continue;
      s.last = now;
      const c = s.el.getContext('2d');
      c.fillStyle = on ? '#0b2a5e' : now === 'ready' ? '#0e5f8a' : '#0a1430';
      c.fillRect(0, 0, 104, 66);
      if (!on) { c.strokeStyle = now === 'ready' ? '#d8f6ff' : '#4f6fb8'; c.lineWidth = 4; c.lineCap = 'round'; for (const x of [38, 66]) { c.beginPath(); c.arc(x, 36, 8, PI * 1.1, PI * 1.9); c.stroke(); } continue; }
      const beat = floor(t * 6);
      if (['music', 'sfx', 'translate', 'comment'].includes(id)) { c.fillStyle = '#5cf08a'; for (let i = 0; i < 16; i++) { const h = 6 + abs(sin(i * 1.7 + beat * 0.8)) * 40; c.fillRect(6 + i * 6, 33 - h / 2, 4, h); } } else if (['analysis', 'seo', 'ads', 'schedule'].includes(id)) { ['#ffd23f', '#ff7ac0', '#6fe8ff', '#7cf06c', '#ff9a4a'].forEach((color, i) => { const h = 12 + abs(sin(i * 2.1 + beat * 0.25)) * 40; c.fillStyle = color; c.fillRect(10 + i * 18, 60 - h, 12, h); }); } else { for (let i = 0; i < 6; i++) { const n = i + beat; c.fillStyle = ['#6fe8ff', '#ff9ad0', '#ffd86a', '#9bf57c'][n % 4]; c.fillRect(8 + (n % 3) * 8, 6 + i * 10, 24 + ((n * 37) % 48), 5); } }
    }
  }

  function all(t, everybody = false) {
    if (!sheets.men.ready) return;
    for (const bot of bots.values()) if (everybody || bot.at === 'way' || shown(bot.y) || (bot.id === 'posting' && seen.size)) pose(bot, t);
    if (everybody || seen.has(levels.length - 1)) for (const { one, move } of things) {
      const m = move(t, here, game);
      if (one.off !== !m) { one.off = !m; one.el.hidden = !m; }
      if (m) { const [, oy] = one.turns.split(' ').map(parseFloat); put(one, m.at[0], PARK + m.at[1] + one.h * (1 - oy / 100), m.r || 0); }
    }
    glow(t);
  }
  let last = 0;
  let timer = 0;
  function tick(now) {
    timer = 0;
    clock += min(0.2, (now - last) / 1000);
    last = now;
    all(clock);
    next();
  }
  function next() {
    if (resting || timer || !seen.size) return;
    const busy = scene.parentElement.classList.contains('busy');
    timer = setTimeout(() => requestAnimationFrame(tick), busy ? 110 : 30); // a video that is being made comes first
  }
  let asked = false;
  const nearBy = new IntersectionObserver((entries) => {
    for (const e of entries) { const i = Number(e.target.dataset.level); if (e.isIntersecting) seen.add(i); else seen.delete(i); }
    if (seen.size && !asked) {
      asked = true;
      for (const [name, sheet] of Object.entries(sheets)) {
        sheet.img.onload = () => { sheet.ready = true; for (const one of [...fixed.map(([f]) => f), ...[...bots.values()].map((b) => b.one), ...Object.values(rings).flat(), ...things.map((o) => o.one)]) paint(one); all(clock, true); };
        sheet.img.src = `art/ho-${name}.webp`;
      }
    }
    if (resting) all(clock);
    last = performance.now();
    next();
  }, { rootMargin: '120px 0px' });
  levels.forEach(({ el }, i) => { el.dataset.level = i; nearBy.observe(el); });
  new ResizeObserver(() => {
    unit = scene.clientWidth / WIDE;
    scene.style.setProperty('--u', `${unit}px`);
    for (const [one, x, y] of fixed) { measure(one); put(one, x, y); }
    for (const one of [...[...bots.values()].map((b) => b.one), ...Object.values(rings).flat(), ...things.map((o) => o.one)]) measure(one);
    for (const s of screens.values()) Object.assign(s.el.style, { left: `${s.x * unit}px`, top: `${s.y * unit}px`, width: `${s.w * unit}px`, height: `${s.h * unit}px` });
    all(clock, true);
  }).observe(scene);

  return {
    still(on) { resting = on; last = performance.now(); if (!on) next(); },
    // A bot gets work, is called, or has finished: it goes to its desk, or out again. busy: it is really making something.
    work(id, on, busy = on) {
      const bot = bots.get(id);
      if (!bot) return;
      bot.busy = busy;
      if (bot.working === on) return;
      bot.working = on;
      if (bot.stays) return;
      const first = !sheets.men.ready;
      const go = () => { if (bot.working !== on || (bot.at === 'desk' && on)) return; if (resting || first) bot.at = on ? 'desk' : 'free'; else Object.assign(bot, { from: [bot.x, bot.y], since: clock, at: 'way' }); game.rally = turns(here); if (resting) all(clock, true); };
      if (on) go(); else setTimeout(go, 2500); // it looks at the work once more
    },
    // The middle of where a bot will be, in units.
    place(id) { const bot = bots.get(id); if (bot.stays || PLACED.includes(id)) return bot.working || bot.stays ? artAt(bot.art) : [bot.x, bot.y - 35]; return bot.working ? [DESKS[id][0] + 66, DESKS[id][1] - 60] : [bot.x, bot.y - 35]; },
    // What is being made, on the computer of the bot.
    screen(id, picture) {
      const s = screens.get(id);
      if (!s) return;
      const c = s.el.getContext('2d');
      const k = min(104 / picture.width, 66 / picture.height);
      c.fillStyle = '#05080f';
      c.fillRect(0, 0, 104, 66);
      c.drawImage(picture, (104 - picture.width * k) / 2, (66 - picture.height * k) / 2, picture.width * k, picture.height * k);
      Object.assign(s, { own: performance.now() + 3000, last: '' });
    },
    ready() { game.rally = turns(here); all(clock, true); },
  };
}
