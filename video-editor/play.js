// What makes the office live: the robots walk, swing, ride the lift, nod at their work and play outside. Each one is a small picture of its own over the
// empty rooms (cast.js, art/go-cast-*.webp). Only what is on the screen moves, 24 times a second, and slower while a video is being made.
import { CAST } from './cast.js';

const WIDE = 1156; // units across; the sheets have two pixels for each
const HIGH = 2175; // of the whole scene
const TAU = Math.PI * 2;
const { sin, cos, abs, floor, min, max, atan2 } = Math;
const clamp = (v, a = 0, b = 1) => min(b, max(a, v));
const ease = (p) => p * p * (3 - 2 * p);
const mix = (a, b, p) => a + (b - a) * p;
const deg = (r) => (r * 180) / Math.PI;
// Where somebody is that goes from a to b and back, with a rest at both ends: [place, 1 or -1, whether it goes].
function stroll(t, a, b, speed, rest, start) {
  const go = (b - a) / speed;
  const way = (go + rest) * 2;
  const u = (((t + start * way) % way) + way) % way;
  if (u < go) return [mix(a, b, u / go), 1, true];
  if (u < go + rest) return [b, u < go + rest * 0.6 ? 1 : -1, false];
  if (u < go * 2 + rest) return [mix(b, a, (u - go - rest) / go), -1, true];
  return [a, u < way - rest * 0.4 ? -1 : 1, false];
}
// Values at times: [[time, …values], …]; u is somewhere between them.
function along(keys, u) {
  let i = 0;
  while (i < keys.length - 2 && u > keys[i + 1][0]) i++;
  const [a, b] = [keys[i], keys[i + 1]];
  const p = ease(clamp((u - a[0]) / (b[0] - a[0] || 1)));
  return a.slice(1).map((v, n) => mix(v, b[n + 1], p));
}

/* ---------- in the building ---------- */

// Every motion gets the time and gives { x, y } in units from its own place, r in degrees, s its size, flip, step (the other foot), o how visible.
const walker = (from, to, speed, start, home, looks) => (t) => {
  const [x, way, going] = stroll(t, from, to, speed, 2.4, start);
  const beat = t * 7.5 + start * 9;
  return { x: x - home, y: going ? -abs(sin(beat)) * 2.4 : -abs(sin(t * 2)) * 0.6, r: going ? sin(beat) * 3.5 : 0, flip: way !== looks, step: going && floor(beat / Math.PI) % 2 === 1 };
};
const nod = (start, speed = 1.5, most = 3.4) => (t, busy) => {
  const u = t * speed * (busy ? 2.4 : 1) + start * 5;
  const look = sin(t * 0.37 + start * 11);
  return { r: sin(u) * most * 0.55 + (look > 0.55 ? 3.5 : look < -0.6 ? -3 : 0) * ease(clamp((abs(look) - 0.55) * 4)), y: abs(sin(u)) * -1.3, x: look * 0.9 };
};
const STOPS = [0, -197, -430, -659, -430, -197, 0, 210, 401, 210]; // the lift: how far each floor is from the third
const RIDE = STOPS.flatMap((y, i) => { const next = STOPS[(i + 1) % STOPS.length]; return [[2.6, y, y], [abs(next - y) / 105 + 0.5, y, next]]; });
const ROUND = RIDE.reduce((sum, [long]) => sum + long, 0);
function lift(t) {
  let u = t % ROUND;
  for (const [long, a, b] of RIDE) { if (u < long) return { y: mix(a, b, ease(u / long)), r: a === b ? sin(t * 2) * 1.5 : 0 }; u -= long; }
  return { y: 0 };
}
const SLIDE = [[0, 33, -62, 0.45, 0, 24], [0.5, 32, -56, 0.55, 1, 20], [1.4, 22, -26, 0.85, 1, 8], [2.1, 0, 0, 1, 1, 0], [2.6, -11, 17, 1, 1, -9], [3, -11, 9, 1, 1, 6], [3.4, -11, 15, 1, 1, -5], [6.6, -11, 15, 1, 1, 5], [7, -11, 15, 1, 0, 0], [7.6, 33, -62, 0.45, 0, 24]];
const INSIDE = {
  night: (t) => ({ r: sin(t * 1.75) * 15 }),
  music: (t) => { const u = t % 7.6; const [x, y, s, o, r] = along(SLIDE, u); const plays = u > 3.4 && u < 6.6; return { x, y: y - (plays ? abs(sin(u * 5)) * 5 : 0), s, o, r: plays ? sin(u * 6) * 8 : r }; },
  sfx: (t) => { const p = (1 - cos(t * 0.55)) / 2; return { y: mix(20, -36, p), x: mix(-2.5, 4, p), r: sin(t * 5) * 5 * abs(sin(t * 0.55)) }; },
  gen: (t) => { const x = sin(t * 0.42) * 52; const u = (t % 2.8) / 2.8; const hop = u < 0.55 ? 4 * (u / 0.55) * (1 - u / 0.55) : 0; return { x, y: x * x * 0.0046 - hop * 17, r: sin(t * 1.9) * 7, flip: cos(t * 0.42) < 0 }; },
  revise: walker(408, 628, 24, 0.55, 606, 1),
  posting: lift,
  research: walker(150, 690, 30, 0.12, 220, 1),
  translate: walker(170, 610, 37, 0.7, 338, 1),
  schedule: walker(470, 890, 42, 0.42, 790, -1),
  export: (t) => { const [x, way, going] = stroll(t, 190, 860, 115, 3.2, 0.3); return { x: x - 484, y: going ? sin(t * 31) * 0.6 : 0, r: going ? way * -1.6 : 0, flip: way > 0 }; },
  ...Object.fromEntries(['broll', 'repurpose', 'seo', 'analysis', 'security', 'it', 'admin', 'ads', 'manager', 'comment', 'caption', 'editor', 'edit', 'dm'].map((id, i) => [id, nod((i * 0.37) % 1, 1.2 + (i % 5) * 0.16, id === 'dm' ? 5 : 3.4)])),
};

/* ---------- outside ---------- */

// Badminton: the four hit in turn. hand: where the racket is held; rest: how it is held; long: from the hand to the middle of the strings.
const RACKETS = { bpR: { hand: [210, 97], rest: 32, long: 33 }, bbR: { hand: [358, 99], rest: -34, long: 33 }, bgR: { hand: [156, 179], rest: 70, long: 37 }, boR: { hand: [412, 145], rest: -20, long: 39 } };
const TURNS = ['bpR', 'bbR', 'bgR', 'boR'];
const FLIGHT = 1.15;
const hitAt = (id) => { const { hand, rest, long } = RACKETS[id]; const a = (rest * Math.PI) / 180; return [hand[0] + sin(a) * long, hand[1] - cos(a) * long]; };
const nearHit = (t, i) => { const round = FLIGHT * 4; const u = (((t - i * FLIGHT) % round) + round) % round; return u > round / 2 ? u - round : u; }; // seconds from the moment this one hits
const swing = (n) => (n < -0.42 || n > 0.45 ? 0 : n < 0 ? -ease((n + 0.42) / 0.42) * (n > -0.12 ? -n / 0.12 : 1) : ease(1 - n / 0.45) * sin(clamp(n / 0.12) * (Math.PI / 2)));
const player = (i) => (t) => { const n = nearHit(t, i); const jump = abs(n) < 0.3 ? cos((n / 0.3) * (Math.PI / 2)) : 0; return { y: -jump * 11 - abs(sin(t * 4 + i)) * 1.4, x: sin(t * 1.1 + i * 2) * 5, r: sin(t * 2.2 + i) * 2.5, step: jump > 0.1 || floor(t * 3 + i) % 2 === 1 }; };
const racket = (id) => { const i = TURNS.indexOf(id); const way = RACKETS[id].rest > 0 ? 1 : -1; return (t) => { const m = player(i)(t); return { x: m.x, y: m.y, r: RACKETS[id].rest + way * swing(nearHit(t, i)) * 62 }; }; };
function shuttle(t) {
  const u = (t % (FLIGHT * 4)) / FLIGHT;
  const i = floor(u);
  const p = u - i;
  const [a, b] = [hitAt(TURNS[i]), hitAt(TURNS[(i + 1) % 4])];
  const [x, y] = [mix(a[0], b[0], p), mix(a[1], b[1], p) - 4 * 62 * p * (1 - p)];
  return { at: [x, y], r: deg(atan2(b[1] - a[1] - 248 * (1 - 2 * p), b[0] - a[0])) + 90 + 180 };
}
// Basketball: he dribbles, jumps and scores; the one on the right gets the ball and throws it back.
const HOOP = [865, 20];
const GAME = 8.4;
function ball(t) {
  const u = t % GAME;
  const arc = (a, b, p, up) => [mix(a[0], b[0], p), mix(a[1], b[1], p) - 4 * up * p * (1 - p)];
  if (u < 1.6) return { at: [812, 136 - abs(cos(u * 7.85)) * 34], r: u * 90 };
  if (u < 1.95) return { at: arc([812, 104], [822, 32], ease((u - 1.6) / 0.35), 0) };
  if (u < 2.75) return { at: arc([822, 32], HOOP, (u - 1.95) / 0.8, 34), r: u * 300 };
  if (u < 3.15) return { at: arc(HOOP, [867, 116], ((u - 2.75) / 0.4) ** 1.7, 0) };
  if (u < 4) return { at: arc([867, 116], [998, 200], (u - 3.15) / 0.85, 30), r: u * 400 };
  if (u < 6.6) return { at: [996, 214 - abs(cos((u - 4) * 6.65)) * 36], r: u * 90 };
  if (u < 7.6) return { at: arc([996, 180], [812, 104], u - 6.6, 46), r: u * -300 };
  return { at: [812, 104 + sin((u - 7.6) * 4) * 2] };
}
// Ping-pong: over the net and once on the table of the other.
const PONG = 1.3;
function pong(t) {
  const u = (t % PONG) / PONG;
  const back = u >= 0.5;
  const p = (u % 0.5) * 2;
  const x = mix(506, 650, back ? 1 - p : p);
  const y = p < 0.68 ? mix(386, 414, p / 0.68) - 4 * 24 * (p / 0.68) * (1 - p / 0.68) : 414 - 4 * 15 * ((p - 0.68) / 0.64) * (1 - (p - 0.68) / 0.64);
  return { at: [x, y] };
}
const paddle = (hit, way, rest) => (t) => { const u = ((((t % PONG) / PONG - hit + 0.5) % 1) + 1) % 1 - 0.5; return { r: rest + way * (abs(u) < 0.17 ? cos((u / 0.17) * (Math.PI / 2)) * 42 : 0), y: sin(t * 3) * 1.2 }; };
// Soccer: a run, a shot, and the keeper dives, once up and once down.
const SHOT = 5.2;
const corner = (t) => (floor(t / SHOT) % 2 ? [1046, 392] : [1040, 462]);
function soccer(t) {
  const u = t % SHOT;
  const [cx, cy] = corner(t);
  if (u < 1.2) return { at: [900, 469] };
  if (u < 1.85) { const p = (u - 1.2) / 0.65; return { at: [mix(900, cx, p), mix(469, cy, p) - 4 * 14 * p * (1 - p)], r: p * 540 }; }
  if (u < 2.7) return { at: [cx, cy + sin(clamp((u - 1.85) * 3) * Math.PI) * 3], r: 540 };
  if (u < 4.3) { const p = ease((u - 2.7) / 1.6); return { at: [mix(cx, 900, p), mix(cy, 469, p) - abs(sin(p * 9)) * (1 - p) * 16], r: 540 - p * 720 }; }
  return { at: [900, 469] };
}
const float = (start, wide) => (t) => ({ x: sin(t * 0.31 + start) * wide, y: cos(t * 0.43 + start) * 6 + sin(t * 1.7 + start) * 1.6, r: sin(t * 1.1 + start) * 3.5 });
const OUTSIDE = {
  bp: player(0), bb: player(1), bg: player(2), bo: player(3), bpR: racket('bpR'), bbR: racket('bbR'), bgR: racket('bgR'), boR: racket('boR'), shuttle,
  ko: (t) => { const u = t % GAME; const jump = u > 1.55 && u < 2.45 ? 4 * ((u - 1.55) / 0.9) * (1 - (u - 1.55) / 0.9) : 0; const glad = u > 2.8 && u < 4.4; return { y: -jump * 34 - (glad ? abs(sin(u * 8)) * 9 : abs(sin(t * 3)) * 1.6), r: glad ? sin(u * 9) * 8 : sin(t * 2) * 2 }; },
  kv: (t) => { const u = t % GAME; const jump = u > 1.75 && u < 2.55 ? 4 * ((u - 1.75) / 0.8) * (1 - (u - 1.75) / 0.8) : 0; return { y: -jump * 26 - abs(sin(t * 3.4)) * 1.8, x: sin(t * 0.9) * 13, r: sin(t * 2.4) * 4 }; },
  kb: (t) => ({ y: -abs(sin(t * 3.3)) * 2, x: sin(t * 0.7) * 5, r: sin(t * 3.3) * 2.5, step: floor(t * 3.3 / Math.PI) % 2 === 1 }),
  kg: walker(655, 780, 40, 0.2, 691, 1), km: (t) => ({ r: sin(t * 1.4) * 3, y: -abs(sin(t * 1.4)) * 1.2 }), ball,
  po: float(0, 42), pp: float(2.2, 46), pb: float(4.1, 34), beach: (t) => ({ x: sin(t * 0.5) * 60, y: cos(t * 0.8) * 12 - abs(sin(t * 1.6)) * 7, r: t * 34 }),
  tp: (t) => ({ x: sin(t * 2.4) * 3, y: -abs(sin(t * 4.8)) * 2, r: sin(t * 2.4) * 2.5 }), tg: (t) => ({ x: sin(t * 2.4 + 2) * 3, y: -abs(sin(t * 4.8 + 1)) * 2, r: sin(t * 2.4 + 2) * 2.5 }), tpR: paddle(0, 1, 20), tgR: paddle(0.5, -1, -30), pong,
  sr: (t) => { const u = t % SHOT; const x = u < 0.35 ? -34 : u < 1.2 ? mix(-34, 26, ease((u - 0.35) / 0.85)) : u < 2 ? 26 : mix(26, -34, ease(clamp((u - 2) / 2.2))); const runs = (u > 0.35 && u < 1.2) || (u > 2 && u < 4.2); return { x, y: runs ? -abs(sin(t * 10)) * 4 : 0, r: runs ? sin(t * 10) * 4 : 0, flip: u < 2, step: runs && floor((t * 10) / Math.PI) % 2 === 1 }; },
  sg: (t) => { const u = t % SHOT; const up = floor(t / SHOT) % 2 === 1; const p = u < 1.35 || u > 3.2 ? 0 : u < 1.8 ? ease((u - 1.35) / 0.45) : u < 2.6 ? 1 : 1 - ease((u - 2.6) / 0.6); return { x: sin(t * 2.6) * 5 * (1 - p) - p * 6, y: (up ? -34 : 12) * p - abs(sin(t * 5)) * 2 * (1 - p), r: (up ? 16 : -38) * p + sin(t * 2.6) * 3 * (1 - p) }; },
  sp: walker(790, 1000, 46, 0.6, 795, 1), soccer,
};
const FEET = new Set(['revise', 'research', 'translate', 'schedule', 'bp', 'bb', 'bg', 'kb', 'kg', 'sr', 'sp']); // their legs change places as they go
const SHADE = new Set([...FEET, 'export', 'gen', 'bo', 'ko', 'kv', 'km', 'tp', 'tg', 'sg']);
const TURNING = { night: '50% -5%', shuttle: '50% 50%', bpR: '50% 86.500%', bbR: '50% 86.500%', bgR: '50% 86.500%', boR: '50% 86.500%', tpR: '50% 86.500%', tgR: '50% 86.500%' };
const ROUND_ONES = new Set(['ball', 'beach', 'soccer', 'pong']);

/* ---------- on the page ---------- */

// levels: id of the picture -> its element; seats: id of the bot -> its button, which goes along with a robot that walks. scene holds everything.
export function createPlay(scene, levels, seats, still) {
  const actors = [];
  const sheets = Object.fromEntries(['bots', 'park'].map((name) => { const img = Object.assign(new Image(), { decoding: 'async' }); return [name, { img, url: `art/go-cast-${name}.webp`, list: [] }]; }));
  const over = Object.assign(document.createElement('div'), { className: 'riding' });
  scene.append(over);
  for (const [id, [level, x, y, w, h, sx, sy]] of Object.entries(CAST)) {
    const rides = id === 'posting';
    const high = Number(levels[level].dataset.high);
    const [home, tall] = rides ? [over, HIGH] : [levels[level], high];
    const top = y / 2 + (rides ? 840 : 0);
    const el = Object.assign(document.createElement('canvas'), { className: 'one', width: w, height: h });
    const foot = top + h / 2;
    const own = { left: `${(x / 2 / WIDE) * 100}%`, top: `${(top / tall) * 100}%`, width: `${(w / 2 / WIDE) * 100}%`, height: `${(h / 2 / tall) * 100}%`, zIndex: Math.round(['shuttle', 'ball', 'pong', 'soccer'].includes(id) || id.endsWith('R') ? foot + 60 : foot) };
    Object.assign(el.style, own, { transformOrigin: TURNING[id] || (ROUND_ONES.has(id) ? '50% 50%' : '50% 92%') });
    home.append(el);
    let shade = null;
    if (SHADE.has(id)) { shade = Object.assign(document.createElement('i'), { className: 'shade' }); Object.assign(shade.style, { left: own.left, width: own.width, top: `${((top + h / 2 - 5) / tall) * 100}%`, zIndex: Math.max(0, own.zIndex - 1) }); home.append(shade); }
    const move = INSIDE[id] || OUTSIDE[id];
    const one = { id, el, shade, level, move, middle: [x / 2 + w / 4, top + h / 4], seat: rides || FEET.has(id) || ['export', 'gen', 'music', 'sfx'].includes(id) ? seats.get(id) : null, look: seats.get(id), step: false, cut: [sx, sy, w, h], sheet: sheets[level === 'park' ? 'park' : 'bots'] };
    if (rides && one.seat) { Object.assign(one.seat.style, { top: `${(840 + parseFloat(one.seat.dataset.y)) / HIGH * 100}%`, height: `${parseFloat(one.seat.dataset.h) / HIGH * 100}%` }); over.append(one.seat); }
    one.sheet.list.push(one);
    if (move) actors.push(one);
  }
  // One robot on its own small canvas; with the other foot in front, the legs are drawn the other way around.
  function draw({ el, cut: [sx, sy, w, h], sheet: { img }, step }) {
    const c = el.getContext('2d');
    c.clearRect(0, 0, w, h);
    if (!step) { c.drawImage(img, sx, sy, w, h, 0, 0, w, h); return; }
    const hip = Math.round(h * 0.765);
    c.drawImage(img, sx, sy, w, hip, 0, 0, w, hip);
    c.save();
    c.translate(w, 0);
    c.scale(-1, 1);
    c.drawImage(img, sx, sy + hip, w, h - hip, 0, hip, w, h - hip);
    c.restore();
  }
  let unit = 1;
  function pose(one, t) {
    const { x = 0, y = 0, r = 0, s = 1, o = 1, flip = false, step = false, at } = one.move(t, one.look?.classList.contains('working'));
    const [dx, dy] = at ? [at[0] - one.middle[0], at[1] - one.middle[1]] : [x, y];
    one.el.style.transform = `translate(${(dx * unit).toFixed(1)}px,${(dy * unit).toFixed(1)}px) rotate(${r.toFixed(1)}deg) scale(${flip ? -s : s},${s})`;
    if (one.o !== o) { one.o = o; one.el.style.opacity = o; }
    if (one.shade) one.shade.style.transform = `translate(${(dx * unit).toFixed(1)}px,0) scale(${clamp(1 + dy / 60, 0.45).toFixed(2)})`;
    if (one.seat) one.seat.style.transform = `translate(${(dx * unit).toFixed(1)}px,${(dy * unit).toFixed(1)}px)`;
    if (one.step !== step && FEET.has(one.id)) { one.step = step; draw(one); }
  }

  const seen = new Set();
  let resting = still;
  let clock = 20; // they are already busy when the page opens
  let last = 0;
  let timer = 0;
  const here = (one) => (one.id === 'posting' ? seen.size > 0 : seen.has(one.level));
  const all = (some = here) => { for (const one of actors) if (some(one) && one.sheet.ready) pose(one, clock); };
  function tick(now) {
    timer = 0;
    const gap = Math.min(0.2, (now - last) / 1000);
    last = now;
    clock += gap;
    all();
    next();
  }
  function next() {
    if (resting || timer || !seen.size) return;
    const busy = scene.parentElement.classList.contains('busy');
    timer = setTimeout(() => requestAnimationFrame(tick), busy ? 110 : 30); // a video that is being made comes first
  }
  const nearBy = new IntersectionObserver((entries) => {
    for (const e of entries) { const id = e.target.dataset.floor; if (e.isIntersecting) seen.add(id); else seen.delete(id); }
    for (const sheet of [seen.size && sheets.bots, seen.has('park') && sheets.park]) {
      if (!sheet || sheet.asked) continue;
      sheet.asked = true;
      sheet.img.onload = () => { sheet.ready = true; sheet.list.forEach(draw); all((one) => one.sheet === sheet); };
      sheet.img.src = sheet.url;
    }
    last = performance.now();
    next();
  }, { rootMargin: '120px 0px' });
  for (const level of Object.values(levels)) nearBy.observe(level);
  new ResizeObserver(() => { unit = scene.clientWidth / WIDE; all(() => true); }).observe(scene);
  return { still(on) { resting = on; last = performance.now(); if (!on) next(); } };
}
