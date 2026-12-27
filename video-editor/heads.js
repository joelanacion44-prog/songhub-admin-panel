// The bots of the office: heads that walk. With work they sit at their desks; when the owner calls they come and stand in front;
// otherwise they are on the floors where the owner looks, and chase each other, talk, dance, walk in a row, play ball or hide behind the desks.
// They stay on the ground and take the lift to another floor. Only what is on the screen moves, and slower while a video is being made.
import { CAST } from './cast.js';
import { DESK, drawChair, drawDesk, drawLive, SEAT, SHARP } from './desk.js';
import { DIALOGUES, INVITES, TAGGED } from './chatter.js';

export const WIDE = 1156; // units of the scene; the sheets have two pixels for each
export const HIGH = 2175;
const { sin, cos, abs, floor, min, max, hypot, PI, random } = Math;
const clamp = (v, a = 0, b = 1) => min(b, max(a, v));
const pick = (list) => list[floor(random() * list.length)];
const mixed = (list) => { const all = [...list]; for (let i = all.length - 1; i > 0; i--) { const k = floor(random() * (i + 1)); [all[i], all[k]] = [all[k], all[i]]; } return all; };

// Left side and floor of each desk. The others have the furniture of the picture itself: where the chin is on their chair.
const DESKS = {
  ...Object.fromEntries(['broll', 'gen', 'music', 'sfx', 'export'].map((id, i) => [id, [78 + i * 134, 598]])),
  ...Object.fromEntries(['seo', 'analysis', 'security', 'research', 'schedule', 'night'].map((id, i) => [id, [84 + i * 152, 824]])),
  ...Object.fromEntries(['it', 'revise', 'translate', 'comment', 'posting'].map((id, i) => [id, [86 + i * 187, 1026]])),
  manager: [392, 1241], ads: [592, 1241],
  ...Object.fromEntries(['caption', 'editor', 'edit'].map((id, i) => [id, [94 + i * 142, 1444]])),
};
const PLACED = { repurpose: [822, 580], admin: [190, 1197], dm: [884, 1379] };
const chairOf = (id) => PLACED[id] || [DESKS[id][0] + SEAT.x, DESKS[id][1] - SEAT.y];
// Where the face ends in each picture, as a part of its height: this point stands on the ground, and what is under it (a neck) is not shown.
const CHIN = { admin: 0.850, ads: 0.806, analysis: 0.787, broll: 0.906, caption: 0.869, comment: 0.812, dm: 0.838, edit: 0.831, editor: 0.819, export: 0.869, gen: 0.850, it: 0.819, manager: 0.806, music: 0.912, night: 0.887, posting: 0.831, repurpose: 0.900, research: 0.856, revise: 0.838, schedule: 0.881, security: 0.775, seo: 0.825, sfx: 0.931, translate: 0.869 };
// The floors, from the top: the line on which they walk; the last two are places with some depth. lift: where its door is.
const LIFT = 1028;
const FLOORS = [
  { y: [371, 371], x: [84, 962] }, { y: [604, 604], x: [84, 962] }, { y: [830, 830], x: [84, 962] }, { y: [1032, 1032], x: [84, 962] }, { y: [1247, 1247], x: [84, 962] },
  { y: [1468, 1530], x: [150, 905], lift: 1438 }, { y: [1712, 1900], x: [70, 1090] },
];
const [GROUND, PARK] = [5, 6];
const floorOf = (y) => FLOORS.findIndex((f, i) => i === PARK || y <= f.y[1] + 6);
const surface = (width, height) => Object.assign(document.createElement('canvas'), { width, height }).getContext('2d');
const artAt = (name) => { const [, , , w, h, x, y] = CAST[name]; return [x / 2 + w / 4, y / 2 + h / 2]; }; // the middle of its lower side
const SIZE = 64; // of a head, in units
export const GAMES = ['chase', 'talk', 'dance', 'train', 'ball', 'hide'];

// levels: the pictures from the top, { el, top, high }; seats: id of the bot -> its button, which is the head. say(id, text, ms): a bubble.
export function createHeads(scene, levels, seats, still, say) {
  const layer = Object.assign(document.createElement('div'), { className: 'riding' });
  scene.append(layer);
  const root = scene.parentElement;
  let unit = 1;
  let resting = still;

  /* ---------- the furniture ---------- */

  const men = { img: Object.assign(new Image(), { decoding: 'async' }), ready: false };
  const fixed = [];
  function fix(x, y, w, h, z, sharp = 2, kind = '') { // x: its middle, y: its foot
    const el = Object.assign(document.createElement('canvas'), { className: `one ${kind}`, width: w * sharp, height: h * sharp });
    el.style.zIndex = Math.round(z);
    layer.append(el);
    fixed.push({ el, x, y, w, h });
    return el.getContext('2d');
  }
  const desks = new Map();
  for (const [id, [x, y]] of Object.entries(DESKS)) {
    const at = [x + DESK.w / 2, y, DESK.w, DESK.h];
    const tone = seats.get(id).style.getPropertyValue('--tone').trim() || '#62a8ff';
    drawChair(fix(x + DESK.w / 2, y, DESK.w, DESK.h, y - 4, SHARP), tone);
    const halo = Object.assign(document.createElement('i'), { className: 'one halo' });
    halo.style.setProperty('--tone', tone);
    halo.style.zIndex = y - 3;
    layer.append(halo);
    drawDesk(fix(...at, y, SHARP), tone);
    const live = fix(...at, y + 1, SHARP);
    desks.set(id, { live, halo, tone, x, y, picture: null, own: 0, state: '', since: 0, done: -9, drawn: -1 });
  }
  const things = ['lamp0', 'lamp1', 'lamp2', 'lamp3', 'lamp4', 'bed'].map((name) => { const [x, y] = artAt(name); return [name, fix(x, y, CAST[name][3] / 2, CAST[name][4] / 2, y)]; });
  men.img.onload = () => { for (const [name, c] of things) { const [, sx, sy, w, h] = CAST[name]; c.drawImage(men.img, sx, sy, w, h, 0, 0, w, h); } };
  // The computers. Each has its own turn, so that not all are drawn at once.
  function glow(t) {
    for (const [id, d] of desks) {
      const { working, busy } = bots.get(id);
      const state = busy ? 'busy' : working ? 'ready' : 'off';
      if (d.state !== state) { if (d.state === 'busy') d.done = t; Object.assign(d, { state, since: d.state ? t : t - 9, drawn: -1 }); d.halo.dataset.on = state; }
      if (d.y < view.top - 30 || d.y - DESK.h > view.bottom + 30 || d.x > view.right || d.x + DESK.w < view.left) continue;
      if (d.drawn >= 0 && t - d.drawn < (busy ? 0.09 : 0.14)) continue;
      d.drawn = t + (d.x % 5) * 0.003;
      const picture = d.own > performance.now() ? d.picture : null;
      drawLive(d.live, id, d.tone, { state, since: t - d.since, done: t - d.done, picture }, t + (d.x % 17));
    }
  }

  /* ---------- sparks ---------- */

  const air = Object.assign(document.createElement('canvas'), { className: 'air' });
  layer.append(air);
  const paper = air.getContext('2d');
  let bits = [];
  let painted = false;
  const COLOURS = ['#ffd05e', '#62e6e6', '#ff7d3f', '#f06cc4', '#7cdca0', '#b78bff'];
  function bit(x, y, more = {}) { if (bits.length < 170) bits.push({ x, y, vx: 0, vy: 0, size: 5, colour: pick(COLOURS), fall: 0, ...more, all: more.life || 1, rest: more.life || 1 }); }
  const burst = (x, y, count, more = {}) => { for (let i = 0; i < count; i++) { const a = random() * PI * 2; const v = 60 + random() * 160; bit(x, y, { vx: cos(a) * v, vy: sin(a) * v, life: 0.5 + random() * 0.5, size: 3 + random() * 5, fall: 180, ...more }); } };
  const sign = (x, y, text, more = {}) => bit(x, y, { text, vy: -38, vx: (random() - 0.5) * 30, life: 1.4, size: 20, ...more });
  // Light that rises from a computer, with a small thing of light that turns in it.
  function beam(x, y, tone) {
    const t = time;
    const [w, h] = [21 * unit, 40 * unit];
    paper.save();
    paper.globalCompositeOperation = 'lighter';
    const g = paper.createLinearGradient(0, y, 0, y - h);
    g.addColorStop(0, `${tone}90`);
    g.addColorStop(1, `${tone}00`);
    paper.fillStyle = g;
    paper.beginPath(); paper.moveTo(x - w * 0.5, y); paper.lineTo(x + w * 0.5, y); paper.lineTo(x + w * 1.15, y - h); paper.lineTo(x - w * 1.15, y - h); paper.fill();
    const c = y - h * 0.55 + sin(t * 2.4) * 2 * unit;
    const r = 8 * unit;
    paper.lineWidth = 1.6 * unit;
    paper.strokeStyle = '#ffffff';
    for (let i = 0; i < 2; i++) { paper.beginPath(); paper.ellipse(x, c, r * 1.7, r * 0.5, i ? -0.5 : 0.5, 0, 7); paper.globalAlpha = 0.45; paper.stroke(); const a = t * 3.4 + i * PI; paper.globalAlpha = 1; paper.beginPath(); paper.arc(x + cos(a) * r * 1.6, c + sin(a) * r * 0.5 + cos(a) * (i ? -1 : 1) * r * 0.75, 2 * unit, 0, 7); paper.fillStyle = '#ffffff'; paper.fill(); }
    paper.fillStyle = tone;
    paper.beginPath();
    for (let i = 0; i < 4; i++) paper.lineTo(x + (i % 2 ? (i === 1 ? 1 : -1) * r * 0.62 * abs(cos(t * 1.8)) : 0), c + (i % 2 ? 0 : (i ? 1 : -1) * r * 0.8));
    paper.closePath(); paper.fill(); paper.stroke();
    paper.restore();
  }
  function sparks(dt) {
    const busy = [...desks].filter(([id, d]) => bots.get(id).busy && bots.get(id).sits && visible(d.y, 0));
    if (!bits.length && !painted && !ball && !busy.length) return;
    const left = view.left * unit;
    const top = view.top * unit;
    const [w, h] = [Math.ceil((view.right - view.left) * unit), Math.ceil((view.bottom - view.top) * unit)];
    if (air.width !== w || air.height !== h) Object.assign(air, { width: w, height: h });
    air.style.transform = `translate(${left.toFixed(0)}px,${top.toFixed(0)}px)`;
    paper.clearRect(0, 0, w, h);
    painted = bits.length > 0 || Boolean(ball) || busy.length > 0;
    for (const [, d] of busy) beam((d.x + 93.5) * unit - left, (d.y - 92) * unit - top, d.tone);
    for (const b of bits) {
      b.rest -= dt;
      b.vy += b.fall * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      const [x, y] = [b.x * unit - left, b.y * unit - top];
      paper.globalAlpha = clamp((b.rest / b.all) * 1.6);
      paper.fillStyle = b.colour;
      if (b.text) { paper.font = `800 ${b.size * unit}px Archivo, sans-serif`; paper.textAlign = 'center'; paper.fillText(b.text, x, y); } else { paper.beginPath(); paper.arc(x, y, max(0.5, b.size * unit * (b.grow ? 1.6 - b.rest / b.all : b.rest / b.all)), 0, 7); paper.fill(); }
    }
    bits = bits.filter((b) => b.rest > 0);
    if (ball) {
      const [x, y, r] = [ball.x * unit - left, ball.y * unit - top, 15 * unit];
      paper.globalAlpha = 1;
      paper.save();
      paper.translate(x, y);
      paper.rotate(ball.turn);
      for (let i = 0; i < 6; i++) { paper.fillStyle = ['#ff5a5a', '#ffffff', '#ffd05e', '#ffffff', '#4aa8ff', '#ffffff'][i]; paper.beginPath(); paper.moveTo(0, 0); paper.arc(0, 0, r, (i * PI) / 3, ((i + 1) * PI) / 3); paper.fill(); }
      paper.lineWidth = 2;
      paper.strokeStyle = '#0d0a1f';
      paper.beginPath(); paper.arc(0, 0, r, 0, 7); paper.stroke();
      paper.restore();
    }
    paper.globalAlpha = 1;
  }

  /* ---------- the heads ---------- */

  const view = { left: 0, right: WIDE, top: 0, bottom: 600 }; // what the owner sees, in units
  function lookAround() {
    const box = scene.getBoundingClientRect();
    const frame = root.getBoundingClientRect();
    const up = max(0, frame.top, parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--cover')) || 0);
    Object.assign(view, { left: clamp((frame.left - box.left) / unit, 0, WIDE), right: clamp((min(innerWidth, frame.right) - box.left) / unit, 0, WIDE), top: clamp((up - box.top) / unit, 0, HIGH), bottom: clamp((innerHeight - box.top) / unit, 0, HIGH) });
  }
  const visible = (y, more = 50) => y > view.top - more && y < view.bottom + more;
  // The part of a floor that the owner sees: { f, l, r, t, b }, or null.
  function stage(f) {
    const { x, y } = FLOORS[f];
    const [t, b] = [max(y[0], view.top + (f === PARK ? 190 : 150)), min(y[1], view.bottom - 12)];
    const [l, r] = [max(x[0], view.left + 34), min(x[1], view.right - 34)];
    return b < t || r - l < 150 ? null : { f, l, r, t, b };
  }
  // The floors in sight, the one in the middle of the screen first.
  const stages = () => { const middle = view.top * 0.45 + view.bottom * 0.55; return FLOORS.map((_, f) => stage(f)).filter(Boolean).sort((p, q) => abs((p.t + p.b) / 2 - middle) - abs((q.t + q.b) / 2 - middle)); };
  const spotOn = (s) => ({ f: s.f, x: s.l + random() * (s.r - s.l), y: s.t + random() * (s.b - s.t) });

  const bots = new Map();
  let n = 0;
  for (const [id, seat] of seats) {
    const shade = Object.assign(document.createElement('i'), { className: 'shade' });
    seat.prepend(shade);
    layer.append(seat);
    const [x, y] = chairOf(id);
    const chin = CHIN[id] ?? 0.86;
    const face = seat.querySelector('.face');
    face.style.transformOrigin = `50% ${chin * 100}%`;
    face.style.clipPath = `inset(-20% -20% ${(100 - chin * 100).toFixed(1)}% -20%)`;
    shade.style.top = `${chin * 100}%`;
    // sits: on the chair. way: the steps that are left to go. beat: how far the walk is. up: how high it is above the ground now.
    const b = { id, seat, face, shade, chin, x, y, f: floorOf(y), sits: true, way: [], goal: null, vx: 0, beat: n, up: 0, leap: null, seed: (n += 1) * 1.7, working: false, busy: false, until: 0, size: 1, held: false, front: 0, rest: 0 };
    for (const [on, names] of [[true, ['pointerenter', 'focus']], [false, ['pointerleave', 'blur']]]) for (const name of names) seat.addEventListener(name, () => { b.held = on; }); // easy to press
    bots.set(id, b);
  }
  const free = (b) => !b.working && b.until < performance.now();
  const chair = (id) => { const [x, y] = chairOf(id); return { f: floorOf(y), x, y, seat: true }; };

  /* ---------- walking ---------- */

  const same = (p, q) => p && q && p.f === q.f && Boolean(p.seat) === Boolean(q.seat) && abs(p.x - q.x) < 3 && abs(p.y - q.y) < 3;
  // The steps from where it is to { f, x, y, seat }: off the chair, along the floor, by the lift or the garden path, and onto the chair.
  function wayTo(b, to) {
    const steps = [];
    let { f } = b;
    const walk = (x, y) => steps.push({ x, y, f });
    const line = (i) => FLOORS[i].y[0];
    const door = (i) => FLOORS[i].lift ?? line(i);
    if (b.sits) steps.push({ hop: true, x: b.x, y: line(f), f });
    if (f !== to.f) {
      if (f === PARK) { walk(577, 1716); f = GROUND; walk(577, 1530); }
      if (to.f !== f) {
        const stop = to.f === PARK ? GROUND : to.f;
        if (f !== stop) {
          if (f === GROUND) walk(905, 1470);
          walk(LIFT, door(f));
          f = stop;
          steps.push({ lift: true, x: LIFT, y: door(f), f });
          if (f === GROUND) walk(905, 1470);
        }
        if (to.f === PARK) { walk(577, 1530); f = PARK; walk(577, 1716); }
      }
    }
    if (to.seat) { walk(to.x, line(f)); steps.push({ hop: true, sit: true, x: to.x, y: to.y, f }); } else walk(to.x, to.y);
    return steps;
  }
  const place = (b, { f, x, y, seat = false }) => Object.assign(b, { f, x, y, sits: seat, way: [], leap: null, up: 0, vx: 0 });
  // Sends it somewhere. What nobody sees goes at once; from out of sight it comes by the lift.
  function send(b, to) {
    if (same(b.goal, to) && (b.way.length || (abs(b.x - to.x) < 3 && abs(b.y - to.y) < 3))) return;
    b.goal = to;
    if (!visible(b.y) && !visible(to.y)) { place(b, to); return; }
    if (!visible(b.y) && b.f !== to.f && !to.seat) place(b, to.f === PARK ? { f: PARK, x: 577, y: 1712 } : { f: to.f, x: LIFT, y: FLOORS[to.f].lift ?? FLOORS[to.f].y[0] });
    b.way = wayTo(b, to);
  }
  function jump(b, high, long = 0.42) { if (!b.leap) b.leap = { at: time, high, long }; }
  // One step along the way. speed in units a second.
  function go(b, speed, dt) {
    const [now] = b.way;
    if (!now) { b.vx = 0; return; }
    if (b.held && !b.working && !now.lift && !now.hop) { b.vx = 0; return; }
    const [dx, dy] = [now.x - b.x, now.y - b.y];
    const far = hypot(dx, dy);
    if (now.hop) { // up to the chair or down from it, in a bow
      now.from ??= { x: b.x, y: b.y, at: time };
      const p = clamp((time - now.from.at) / 0.38);
      b.x = now.from.x + (now.x - now.from.x) * p;
      b.y = now.from.y + (now.y - now.from.y) * p;
      b.up = 4 * 14 * p * (1 - p);
      b.vx = 0;
      if (p >= 1) { Object.assign(b, { up: 0, sits: Boolean(now.sit), f: now.f }); b.way.shift(); }
      return;
    }
    const pace = now.lift ? 330 : speed;
    b.vx = now.lift ? 0 : (dx / (far || 1)) * pace || (far > 1 ? 1 : 0);
    if (far <= pace * dt) { Object.assign(b, { x: now.x, y: now.y, f: now.f }); b.way.shift(); if (!b.way.length) b.vx = 0; } else { b.x += (dx / far) * pace * dt; b.y += (dy / far) * pace * dt; }
    b.moves = now.lift ? 0 : pace;
    b.rides = Boolean(now.lift);
    if (!visible(b.y) && b.goal && !visible(b.goal.y)) place(b, b.goal);
  }
  // Straight over the floor it is on, for the games.
  function run(b, x, y, speed, dt) {
    b.goal = null;
    b.way = [];
    const [dx, dy] = [x - b.x, y - b.y];
    const far = hypot(dx, dy);
    if (far < 2 || b.held) { b.vx = 0; b.moves = 0; return; }
    const long = min(far, speed * dt);
    b.x += (dx / far) * long;
    b.y += (dy / far) * long;
    b.vx = (dx / far) * speed;
    b.moves = speed;
  }

  // Who is with the owner; the others sit at their desks and sleep. They take turns.
  let party = [];
  function gather() {
    const seen = stages();
    const most = view.right - view.left < 620 ? 7 : 12;
    const all = [...bots.values()].filter(free);
    if (!seen.length) { party = []; return; }
    const near = (b) => min(...seen.map((s) => abs((s.t + s.b) / 2 - b.y)));
    const stay = party.filter((b) => all.includes(b) && near(b) < 260);
    const fresh = mixed(all.filter((b) => !stay.includes(b))).sort((p, q) => near(p) - near(q) + (random() - 0.5) * 420);
    if (stay.length >= most && fresh.length) for (const b of mixed(stay).slice(0, 2)) stay.splice(stay.indexOf(b), 1); // two go to sleep, two others come
    party = [...stay, ...fresh].slice(0, most);
    for (const b of party) b.home = null;
  }

  /* ---------- games ---------- */

  let game = { kind: '' };
  let next = 0; // when something new begins
  let ball = null;
  let time = 20;
  let asked = 0; // when one of them spoke to the owner last
  const NEEDS = { chase: 3, talk: 2, dance: 3, train: 3, ball: 2, hide: 3 };
  const MOST = { chase: 5, talk: 3, dance: 7, train: 7, ball: 4, hide: 5 };
  function over() { game = { kind: '' }; ball = null; for (const b of party) Object.assign(b, { home: null, under: false }); }
  function start(kind = '', long = 0) {
    over();
    gather();
    const s = stages().find((o) => o.r - o.l > 240 && (kind !== 'hide' || (o.f > 0 && o.f < 5))) || stages()[0];
    if (!s || party.length < 2) { next = time + 4; return; }
    const able = GAMES.filter((g) => party.length >= NEEDS[g] && g !== start.last && (g !== 'hide' || (s.f > 0 && s.f < 5)));
    const which = kind && party.length >= NEEDS[kind] && (kind !== 'hide' || (s.f > 0 && s.f < 5)) ? kind : kind === 'hide' ? 'chase' : pick(able);
    if (!which) { next = time + 5; return; }
    start.last = which;
    const words = which === 'talk' && pick(DIALOGUES);
    const named = words?.who?.map((id) => party.find((b) => b.id === id)).filter(Boolean) || [];
    const count = words ? max(2, ...words.lines.map(([i]) => i + 1)) : min(MOST[which], floor((s.r - s.l) / (which === 'chase' ? 95 : 62)));
    const byWay = mixed(party).sort((p, q) => abs(p.y - s.b) - abs(q.y - s.b)); // the nearest first, so that it begins soon
    const group = [...named, ...byWay.filter((b) => !named.includes(b))].slice(0, max(NEEDS[which], count));
    game = { kind: which, s, group, ready: false, by: time + 9, long: long || { chase: 15, dance: 11, train: 13, ball: 15, hide: 16, talk: 60 }[which], words, y: s.t + (s.b - s.t) * 0.6 };
    group.forEach((b, i) => { b.home = { f: s.f, x: s.l + ((i + 0.5) / group.length) * (s.r - s.l), y: game.y }; if (which === 'talk') b.home.x = clamp((s.l + s.r) / 2 + (start.side = -(start.side || 1)) * 60, s.l + 100, s.r - 100) + (i - (group.length - 1) / 2) * 84; });
  }
  function begin() { // everybody is there
    Object.assign(game, { ready: true, at: time, end: time + game.long });
    const { kind, group, s } = game;
    const [first] = group;
    if (kind === 'chase') { game.it = first; say(first.id, pick(['Habulan! Ako ang taya!', 'Bilisan niyo, hahabulin ko kayo!', 'Isa, dalawa, tatlo… takbo!']), 2200); }
    if (kind === 'talk') Object.assign(game, { line: -1, turn: time + 0.5 });
    if (kind === 'dance') say(first.id, pick(['Sayawan na!', 'Tugtog na! 🎵', 'Sabay-sabay!']), 2000);
    if (kind === 'train') { game.way = 1; say(first.id, pick(['Pila tayo! Sundan niyo ako!', 'Tsug tsug! Tren tayo!', 'Isa-isa lang, walang tulakan!']), 2200); }
    if (kind === 'ball') { ball = { x: (s.l + s.r) / 2, y: game.y - 170, vx: 50, vy: 0, turn: 0 }; say(first.id, pick(['Salo!', 'Huwag niyong ihulog!', 'Akin na ang bola!']), 1800); }
    if (kind === 'hide') {
      game.it = first;
      say(first.id, 'Pagbilang ko ng tatlo, nakatago na kayo!', 2400);
      const desks = mixed(Object.values(DESKS).filter(([x, y]) => floorOf(y) === s.f && x + 66 > s.l && x + 66 < s.r));
      group.slice(1).forEach((b, i) => { const d = desks[i % desks.length]; Object.assign(b, { found: false, nest: [d[0] + 40 + (i >= desks.length ? 45 : 0), d[1]] }); });
    }
  }
  const rules = {
    chase(b, t, dt) {
      const { it, group, s } = game;
      if (b.dazed > t) return run(b, b.x, b.y, 0, dt);
      if (b === it) {
        const prey = group.filter((o) => o !== it && !(o.safe > t)).sort((p, q) => hypot(p.x - b.x, p.y - b.y) - hypot(q.x - b.x, q.y - b.y))[0];
        if (!prey) return run(b, b.x, b.y, 0, dt);
        if (hypot(prey.x - b.x, prey.y - b.y) < 44 && b.up < 22 && prey.up < 22) {
          burst((b.x + prey.x) / 2, b.y - 24, 14);
          sign(prey.x, prey.y - 62, '!', { size: 34, colour: '#fff04d' });
          b.safe = t + 2.2;
          prey.dazed = t + 1;
          game.it = prey;
          say(prey.id, pick(TAGGED), 1700);
        }
        return run(b, prey.x, prey.y, 158, dt);
      }
      const far = b.x - it.x;
      if (abs(far) > 230) return run(b, b.x, b.y, 0, dt);
      return run(b, clamp(b.x + (far > 0 ? 90 : -90), s.l, s.r), clamp(b.y + (s.b > s.t ? sin(t * 1.3 + b.seed) * 60 : 0), s.t, s.b), 132 + (b.seed % 1) * 16, dt);
    },
    talk(b, t) {
      b.vx = 0;
      if (b !== game.group[0] || t < game.turn) { if (b.speaks > t && random() < 0.02) jump(b, 4, 0.25); return; }
      const line = game.words.lines[(game.line += 1)];
      if (!line) { game.end = t + 0.4; game.turn = Infinity; return; }
      const who = game.group[line[0]];
      const ms = 1500 + line[1].length * 58;
      say(who.id, line[1], ms, true);
      who.speaks = t + ms / 1000;
      game.turn = t + ms / 1000 + 0.35;
      if (/ha{2,}|hehe/i.test(line[1])) for (const o of game.group) { sign(o.x, o.y - 58, 'HA!', { size: 15, colour: '#ffd05e' }); jump(o, 6); }
      if (/salamat|galing/i.test(line[1])) sign(who.x, who.y - 60, '♥', { colour: '#ff5a8a', size: 26 });
    },
    dance(b, t, dt) {
      const beat = (t - game.at) * 2.1;
      const step = floor(beat) % 8;
      if (floor(beat) !== floor(beat - dt * 2.1)) { if (step % 2 === 0) jump(b, 7, 0.3); if (random() < 0.35) sign(b.x, b.y - 58, pick(['♪', '♫']), { colour: pick(COLOURS) }); }
      run(b, b.home.x + (step < 4 ? 14 : -14), b.home.y, 90, dt);
      b.twist = sin(beat * PI) * 15;
    },
    train(b, t, dt) {
      const { group, s } = game;
      const head = game.way > 0 ? group[0] : group.at(-1);
      const i = game.way > 0 ? group.indexOf(b) : group.length - 1 - group.indexOf(b);
      if (b === head) {
        if (game.way > 0 ? b.x > s.r - 6 : b.x < s.l + 6) { game.way *= -1; jump(b, 6); return undefined; } // at the wall all turn around, and the last is the first
        return run(b, game.way > 0 ? s.r : s.l, b.home.y, 92, dt);
      }
      return run(b, clamp(head.x - game.way * i * 54, s.l - 10, s.r + 10), b.home.y, 128, dt);
    },
    ball(b, t, dt) {
      const { group, s } = game;
      const nearest = group.every((o) => abs(o.x - ball.x) >= abs(b.x - ball.x) - 0.01);
      const top = b.y - b.up - 52;
      if (nearest && ball.vy > 0 && ball.y > top - 14 && ball.y < top + 26 && abs(ball.x - b.x) < 40) {
        const to = pick(group.filter((o) => o !== b));
        const up = 300 + random() * 50;
        ball.vy = -up;
        ball.vx = clamp((to.x - ball.x) / ((2 * up) / 420), -230, 230);
        burst(ball.x, ball.y + 12, 6, { size: 4, life: 0.35 });
      }
      if (nearest && ball.vy > 0 && ball.y > top - 60 && abs(ball.x - b.x) < 40) jump(b, 12, 0.3);
      const lane = s.l + ((group.indexOf(b) + 0.5) / group.length) * (s.r - s.l);
      run(b, nearest ? ball.x : lane, b.home.y, nearest ? 215 : 90, dt);
    },
    hide(b, t, dt) {
      const on = t - game.at;
      if (b === game.it) {
        if (on < 3.6) { const c = floor(on / 1.1); if (game.count !== c && c < 3) { game.count = c; sign(b.x, b.y - 62, String(c + 1), { size: 34, colour: '#fff04d', life: 1 }); jump(b, 5); } return run(b, b.x, b.y, 0, dt); }
        const prey = game.group.filter((o) => o !== b && !o.found).sort((p, q) => abs(p.x - b.x) - abs(q.x - b.x))[0];
        if (!prey) { game.end = min(game.end, t + 1.6); return run(b, b.x, b.y, 0, dt); }
        if (abs(prey.x - b.x) < 40) { Object.assign(prey, { found: true, under: false }); jump(prey, 16, 0.4); burst(prey.x, prey.y - 40, 14); say(prey.id, pick(['Bulaga!', 'Ay, nahuli!', 'Paano mo nalaman?!', 'Daya, sumilip ka!']), 1500); }
        return run(b, prey.x, b.home.y, 84, dt);
      }
      if (b.found) return run(b, b.x, game.y, 60, dt);
      run(b, b.nest[0], game.y, 200, dt);
      if (abs(b.x - b.nest[0]) < 4) b.under = true; // behind the desk
      return undefined;
    },
  };

  /* ---------- every moment ---------- */

  function guide(b, t, dt) {
    if (b.working) { send(b, chair(b.id)); return go(b, 250, dt); }
    if (b.until > performance.now()) { send(b, b.call_ || chair(b.id)); return go(b, 260, dt); }
    if (!party.includes(b)) { send(b, chair(b.id)); return go(b, 90, dt); }
    if (game.kind && game.group.includes(b)) {
      if (game.ready) return rules[game.kind](b, t, dt);
      send(b, b.home);
      return go(b, 170, dt);
    }
    if (b.front > performance.now()) { b.vx = 0; if (b.sits || b.way[0]?.hop || b.way[0]?.lift) go(b, 170, dt); return undefined; }
    // A walk along the floors in sight, with a rest now and then.
    if (b.way.length) return go(b, 58 + (b.seed % 1) * 22, dt);
    if (b.rest > t) { b.vx = 0; return undefined; }
    const seen = stages();
    if (!seen.length) return undefined;
    const here_ = seen.find((s) => s.f === b.f);
    const s = here_ && random() < 0.86 ? here_ : pick(seen);
    const to = spotOn(s);
    b.rest = t + 1 + random() * 3;
    if (!b.sits && s.f === b.f && random() < 0.25) { b.vx = 0; return undefined; }
    if (s.f === b.f) to.x = clamp(b.x + (random() - 0.5) * 420, s.l, s.r);
    send(b, to);
    return undefined;
  }
  function put(b, still_ = false) {
    b.seat.style.transform = `translate(${((b.x - SIZE / 2) * unit).toFixed(1)}px,${((b.y - SIZE * b.chin) * unit).toFixed(1)}px)`;
    // What it says stays on the screen, also at the edge.
    const wide = 108 / unit;
    const aside = Math.round((clamp(b.x, view.left + wide, max(view.left + wide, view.right - wide)) - b.x) * unit / 6) * 6;
    if (b.aside !== aside) { b.aside = aside; b.seat.style.setProperty('--aside', `${aside}px`); }
    const lean = still_ ? 0 : b.angle || 0;
    const face = `translateY(${(-b.up * unit).toFixed(1)}px) rotate(${lean.toFixed(1)}deg) scale(${(b.size * (b.wide || 1)).toFixed(3)},${(b.size * (b.tall || 1)).toFixed(3)})`;
    if (b.drawn !== face) { b.drawn = face; b.face.style.transform = face; }
    const dark = b.sits || b.rides || b.under ? 0 : clamp(1 - b.up / 90, 0.25);
    if (b.dark !== dark) { b.dark = dark; b.shade.style.opacity = dark; b.shade.style.transform = `translate(-50%,-50%) scale(${(0.7 + dark * 0.3).toFixed(2)})`; }
    const z = b.under ? Math.round(b.nest[1] - 2) : 2700;
    if (b.z !== z) { b.z = z; b.seat.style.zIndex = z; }
  }
  function step(dt) {
    time += dt;
    const t = time;
    if (game.kind) {
      if (!stage(game.s.f)) { over(); next = t + 0.6; } // the owner looks elsewhere
      else if (!game.ready) {
        const there = game.group.filter((b) => !b.way.length && !b.sits && b.f === game.s.f && b.home && abs(b.x - b.home.x) < 6);
        if (there.length === game.group.length) begin(); else if (t > game.by) { if (there.length >= NEEDS[game.kind] && game.kind !== 'talk') { game.group = there; begin(); } else { over(); next = t + 2; } }
      } else if (t > game.end || game.group.length < 2) { over(); next = t + 4 + random() * 4; }
    } else if (t > next) {
      if (random() < 0.85) start(); else { gather(); next = t + 6; }
      // Now and then one of them turns to the owner.
      const idle = party.filter((b) => !game.group?.includes(b) && !b.sits && visible(b.y, -60));
      if (t - asked > 40 && idle.length && ![...bots.values()].some((b) => b.busy)) { asked = t; invite(pick(idle)); }
    }
    if (ball) {
      const { s } = game;
      ball.vy += 420 * dt;
      ball.x += ball.vx * dt;
      ball.y += ball.vy * dt;
      ball.turn += ball.vx * dt * 0.05;
      if (ball.x < s.l || ball.x > s.r) { ball.vx *= -1; ball.x = clamp(ball.x, s.l, s.r); }
      if (ball.y > game.y - 15) { ball.y = game.y - 15; ball.vy = -270; }
    }
    for (const b of bots.values()) {
      b.moves = 0;
      b.rides = false;
      const wasUp = b.up;
      guide(b, t, dt);
      if (b.leap) { const p = (t - b.leap.at) / b.leap.long; if (p >= 1) { b.leap = null; b.up = 0; bit(b.x - 14, b.y, { size: 4, life: 0.3, colour: '#ffffff90', vx: -30 }); bit(b.x + 14, b.y, { size: 4, life: 0.3, colour: '#ffffff90', vx: 30 }); } else b.up = 4 * b.leap.high * p * (1 - p); }
      if (!visible(b.y, 70)) { if (!b.off) { b.off = true; put(b); } continue; }
      b.off = false;
      // The walk: from side to side, with a small step; the faster, the quicker.
      const walks = b.moves > 0 && !b.sits;
      if (walks) b.beat += dt * (5 + b.moves * 0.055);
      const s = sin(b.beat * 2);
      if (walks && !b.leap) b.up = abs(s) * (1 + b.moves * 0.009); else if (!walks && !b.leap && !b.way[0]?.hop) b.up = wasUp > 0.4 ? wasUp * 0.6 : 0;
      const lean = walks ? s * (4 + b.moves * 0.022) + clamp(b.vx * 0.045, -9, 9) : b.dazed > t ? sin(t * 26) * 12 : b.busy ? sin(t * 7 + b.seed) * 3 : sin(t * 1.3 + b.seed) * 2.4;
      b.angle = (b.angle || 0) + ((b.twist || lean) - (b.angle || 0)) * min(1, dt * 16);
      b.twist = 0;
      const air_ = b.up > 6 ? 0.05 : 0;
      b.tall = 1 + air_ - (walks ? 0 : (1 + sin(t * 2.2 + b.seed)) * 0.012);
      b.wide = 1 - air_;
      const want = b.front > performance.now() && !b.sits ? 1.3 : 1;
      b.size += (want - b.size) * min(1, dt * 7);
      if (walks && b.moves > 140 && random() < dt * 9) bit(b.x - Math.sign(b.vx) * 20, b.y - 3, { size: 5, life: 0.4, colour: '#ffffff80', vy: -14, grow: true });
      if (b.busy && b.sits && random() < dt * 2.4) bit(b.x + 24 + random() * 14, b.y + 6, { vy: -60, vx: (random() - 0.5) * 50, size: 3.5, life: 0.7, colour: '#62e6e6' });
      if (b.sits && !b.working && free(b) && random() < dt * 0.3) sign(b.x + 14, b.y - 48, 'z', { size: 15, colour: '#d8e6ff', life: 2 });
      put(b);
    }
    sparks(dt);
    glow(t);
  }
  function invite(b) {
    b.front = performance.now() + 5200;
    b.way = [];
    b.goal = null;
    jump(b, 9);
    sign(b.x, b.y - 64, '★', { size: 26, colour: '#ffd05e' });
    say(b.id, pick(INVITES[b.id] ? [...INVITES[b.id], ...INVITES.all] : INVITES.all), 5000);
  }
  // The places in rows before the owner, over the floors in sight.
  function line() {
    const all = [...bots.values()].filter((b) => !b.working && b.until > performance.now());
    const rows = stages().flatMap((s) => { const deep = s.b - s.t > 60 ? 2 : 1; const many = max(1, floor((s.r - s.l) / 62)); return Array.from({ length: deep }, (_, k) => Array.from({ length: many }, (__, i) => ({ f: s.f, x: s.l + ((i + 0.5) / many) * (s.r - s.l), y: deep > 1 ? s.t + ((k + 0.7) / deep) * (s.b - s.t) : s.t }))).flat(); });
    // Who is on the floor already takes a place there; for the rest there is the chair.
    const left = [...rows];
    for (const b of all.sort((p, q) => (rows[0] ? abs(p.y - rows[0].y) - abs(q.y - rows[0].y) : 0))) {
      const i = left.length ? left.reduce((best, r, k) => (abs(r.y - b.y) * 3 + abs(r.x - b.x) < abs(left[best].y - b.y) * 3 + abs(left[best].x - b.x) ? k : best), 0) : -1;
      b.call_ = i < 0 ? null : left.splice(i, 1)[0];
    }
  }
  // Without moving: everybody at a quiet place.
  function settle() {
    lookAround();
    over();
    gather();
    const spots = stages().flatMap((s) => { const many = floor((s.r - s.l) / 90); return Array.from({ length: many }, (_, i) => ({ f: s.f, x: s.l + ((i + 0.5) / many) * (s.r - s.l), y: (s.t + s.b) / 2 })); });
    for (const b of bots.values()) {
      const i = party.indexOf(b);
      const to = !b.working && i >= 0 && spots[i] ? spots[(i * 5) % spots.length] : chair(b.id);
      if (to.seat || !spots.includes(to) || to.used) place(b, chair(b.id)); else { to.used = true; place(b, to); }
      Object.assign(b, { size: 1, goal: null });
      put(b, true);
    }
    bits = [];
    sparks(0);
    glow(time);
  }

  /* ---------- the clock ---------- */

  let last = 0;
  let timer = 0;
  let onScreen = false;
  let looked = 0;
  function tick(now) {
    timer = 0;
    if (resting || !onScreen) return;
    if (now - looked > 180) { looked = now; lookAround(); }
    step(clamp((now - last) / 1000, 0.001, 0.12));
    last = now;
    again();
  }
  function again() {
    if (resting || timer || !onScreen) return;
    timer = setTimeout(() => requestAnimationFrame(tick), document.body.classList.contains('embedded') ? 180 : root.classList.contains('busy') ? 100 : 22); // a video that is being made comes first
  }
  let first = true;
  new IntersectionObserver(([e]) => {
    onScreen = e.isIntersecting;
    if (onScreen && first) {
      first = false;
      men.img.src = 'art/ho-men.webp';
      settle();
      next = time + 2;
    }
    last = performance.now();
    again();
  }, { rootMargin: '60px 0px' }).observe(scene);
  new ResizeObserver(() => {
    unit = scene.clientWidth / WIDE;
    scene.style.setProperty('--u', `${unit}px`);
    for (const { el, x, y, w, h } of fixed) Object.assign(el.style, { width: `${w * unit}px`, height: `${h * unit}px`, transform: `translate(${((x - w / 2) * unit).toFixed(1)}px,${((y - h) * unit).toFixed(1)}px)` });
    for (const { halo, x, y } of desks.values()) Object.assign(halo.style, { left: `${(x + 40) * unit}px`, top: `${(y - 124) * unit}px`, width: `${108 * unit}px`, height: `${92 * unit}px` });
    lookAround();
    if (resting) settle(); else for (const b of bots.values()) put(b);
  }).observe(scene);
  let later = 0;
  addEventListener('scroll', () => { if (resting) { clearTimeout(later); later = setTimeout(settle, 160); } }, { passive: true });

  return {
    still(on) { resting = on; last = performance.now(); if (on) settle(); else again(); },
    // A bot gets work or has finished: it goes to its chair, or back to the others. busy: it is really making something.
    work(id, on, busy = on) {
      const b = bots.get(id);
      if (!b) return;
      if (b.busy && !busy && !resting) { burst(b.x, b.y - 30, 22); sign(b.x, b.y - 66, '✓', { size: 34, colour: '#7cdca0' }); }
      b.busy = busy;
      if (b.working === on) return;
      Object.assign(b, { working: on, under: false, goal: null, home: null });
      if (game.group) game.group = game.group.filter((o) => o !== b);
      if (game.kind && (game.it === b || game.group.length < 2)) { over(); next = time + 2; }
      if (resting) settle();
    },
    // The owner calls: they come and stand in front until then (ms of performance.now()). 0: they may go.
    call(id, until) { const b = bots.get(id); if (!b) return; Object.assign(b, { until, under: false, goal: null }); if (until && game.kind && game.group.includes(b)) { over(); next = time + 2; } if (until) line(); },
    // It speaks to the owner: it stops, or comes when it is out of sight. ms: how long.
    front(id, ms) {
      const b = bots.get(id);
      if (!b) return;
      b.front = performance.now() + ms;
      if (b.working || resting) return;
      if (!visible(b.y, -56) || b.y < view.top + 130) { const [s] = stages(); if (s) { if (!party.includes(b)) party = [b, ...party.slice(0, 11)]; send(b, { f: s.f, x: (s.l + s.r) / 2, y: (s.t + s.b) / 2 }); } } else if (!b.sits) jump(b, 7);
    },
    play(kind) { asked = time; for (const b of bots.values()) b.until = 0; if (!resting) start(kind, 24); return resting ? 0 : party.length; },
    kind: () => game.kind,
    // The middle of where a bot will be, in units.
    place(id) { const b = bots.get(id); const [x, y] = b.working ? chairOf(id) : [b.x, b.y]; return [x, y - 30]; },
    // What is being made, on the computer of the bot.
    screen(id, picture) {
      const d = desks.get(id);
      if (!d) return;
      const c = surface(150, 100);
      const k = min(150 / picture.width, 100 / picture.height); // its own copy: the picture that is given changes
      Object.assign(c.canvas, { width: max(1, Math.round(picture.width * k)), height: max(1, Math.round(picture.height * k)) });
      c.drawImage(picture, 0, 0, c.canvas.width, c.canvas.height);
      Object.assign(d, { picture: c.canvas, own: performance.now() + 3000 });
    },
  };
}
