// The bots of the office: heads that fly. With work they are at their desks; when the owner calls they come and wait in front;
// otherwise they are where the owner looks, and chase each other, talk, dance, fly in a row, play ball or hide.
// Only what is on the screen moves, and slower while a video is being made.
import { CAST } from './cast.js';
import { DIALOGUES, INVITES, TAGGED } from './chatter.js';

export const WIDE = 1156; // units of the scene; the sheets have two pixels for each
export const HIGH = 2175;
const { sin, cos, abs, floor, min, max, hypot, PI, random } = Math;
const clamp = (v, a = 0, b = 1) => min(b, max(a, v));
const pick = (list) => list[floor(random() * list.length)];
const mixed = (list) => { const all = [...list]; for (let i = all.length - 1; i > 0; i--) { const k = floor(random() * (i + 1)); [all[i], all[k]] = [all[k], all[i]]; } return all; };

// Left side and floor of each desk. The last ones have the furniture of the picture itself: the middle of the head there.
const DESKS = {
  ...Object.fromEntries(['broll', 'gen', 'music', 'sfx', 'export'].map((id, i) => [id, [74 + i * 134, 601]])),
  ...Object.fromEntries(['seo', 'analysis', 'security', 'research', 'schedule', 'night'].map((id, i) => [id, [78 + i * 152, 827]])),
  ...Object.fromEntries(['it', 'revise', 'translate', 'comment', 'posting'].map((id, i) => [id, [82 + i * 187, 1029]])),
  manager: [392, 1244], ads: [592, 1244],
};
const PLACED = { repurpose: [826, 524], caption: [222, 1370], editor: [340, 1355], edit: [434, 1362], admin: [224, 1158], dm: [880, 1332] };
const deskOf = (id) => PLACED[id] || [DESKS[id][0] + 40, DESKS[id][1] - 92];
const artAt = (name) => { const [, , , w, h, x, y] = CAST[name]; return [x / 2 + w / 4, y / 2 + h / 2]; }; // the middle of its lower side
const SIZE = 64; // of a head, in units
export const GAMES = ['chase', 'talk', 'dance', 'train', 'ball', 'hide'];
const NAMES = { chase: 14, talk: 13, dance: 11, train: 12, ball: 14, hide: 12 }; // seconds

// levels: the pictures from the top, { el, top, high }; seats: id of the bot -> its button, which is the head. say(id, text, ms): a bubble.
export function createHeads(scene, levels, seats, still, say) {
  const layer = Object.assign(document.createElement('div'), { className: 'riding' });
  scene.append(layer);
  const root = scene.parentElement;
  let unit = 1;
  let resting = still;

  /* ---------- the furniture ---------- */

  const sheets = Object.fromEntries(['men', 'desks'].map((name) => [name, { img: Object.assign(new Image(), { decoding: 'async' }), ready: false }]));
  const fixed = [];
  function fix(name, x, y, z) {
    const [, , , w, h] = CAST[name];
    const el = Object.assign(document.createElement('canvas'), { className: 'one', width: w, height: h });
    el.style.zIndex = Math.round(z);
    layer.append(el);
    fixed.push({ el, name, x, y, w: w / 2, h: h / 2 });
  }
  const screens = new Map();
  for (const [id, [x, y]] of Object.entries(DESKS)) {
    for (const [part, z] of [['chair', -4], ['desk', 0]]) { const [, , , w, h, ox, oy] = CAST[`${part}_${id}`]; fix(`${part}_${id}`, x + ox / 2 + w / 4, y - 115 + oy / 2 + h / 2, y + z); }
    const el = Object.assign(document.createElement('canvas'), { className: 'one glass', width: 104, height: 66 });
    el.style.zIndex = y + 1;
    layer.append(el);
    screens.set(id, { el, x: x + 67.2, y: y - 115 + 13.6, w: 51.8, h: 32.6, own: 0, last: '' });
  }
  for (const name of ['lamp0', 'lamp1', 'lamp2', 'lamp3', 'lamp4', 'bed']) { const [x, y] = artAt(name); fix(name, x, y, y); }
  function furnish() { for (const { el, name } of fixed) { const [sheet, sx, sy, w, h] = CAST[name]; if (sheets[sheet].ready) { const c = el.getContext('2d'); c.clearRect(0, 0, w, h); c.drawImage(sheets[sheet].img, sx, sy, w, h, 0, 0, w, h); } } }
  // The computers: a quiet face, or the work going by.
  function glow(t) {
    for (const [id, s] of screens) {
      if (s.own > performance.now() || s.y < view.top - 80 || s.y > view.bottom + 40) continue;
      const { working, busy } = bots.get(id);
      const now = busy ? `on${floor(t * 6)}` : working ? 'ready' : 'off';
      if (s.last === now) continue;
      s.last = now;
      const c = s.el.getContext('2d');
      c.fillStyle = busy ? '#0b2a5e' : working ? '#0e5f8a' : '#0a1430';
      c.fillRect(0, 0, 104, 66);
      if (!busy) { c.strokeStyle = working ? '#d8f6ff' : '#4f6fb8'; c.lineWidth = 4; c.lineCap = 'round'; for (const x of [38, 66]) { c.beginPath(); c.arc(x, 36, 8, PI * 1.1, PI * 1.9); c.stroke(); } continue; }
      const beat = floor(t * 6);
      c.fillStyle = '#5cf08a';
      if (['music', 'sfx', 'translate', 'comment'].includes(id)) for (let i = 0; i < 16; i++) { const h = 6 + abs(sin(i * 1.7 + beat * 0.8)) * 40; c.fillRect(6 + i * 6, 33 - h / 2, 4, h); }
      else for (let i = 0; i < 6; i++) { c.fillStyle = ['#5cf08a', '#7fd0ff', '#ffd05e'][(i + beat) % 3]; c.fillRect(8, 8 + i * 9, 18 + abs(sin((i + beat) * 2.3)) * 68, 4); }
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
  function sparks(dt) {
    if (!bits.length && !painted && !ball) return;
    const left = view.left * unit;
    const top = view.top * unit;
    const [w, h] = [Math.ceil((view.right - view.left) * unit), Math.ceil((view.bottom - view.top) * unit)];
    if (air.width !== w || air.height !== h) Object.assign(air, { width: w, height: h });
    air.style.transform = `translate(${left.toFixed(0)}px,${top.toFixed(0)}px)`;
    paper.clearRect(0, 0, w, h);
    painted = bits.length > 0 || Boolean(ball);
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
  const zone = () => { const pad = 44; return { l: view.left + pad, r: max(view.left + pad + 60, view.right - pad), t: min(view.top + 118, view.bottom - 190), b: max(view.top + 170, view.bottom - 128) }; };
  const somewhere = () => { const z = zone(); return [z.l + random() * (z.r - z.l), z.t + random() * (z.b - z.t)]; };

  const bots = new Map();
  let n = 0;
  for (const [id, seat] of seats) {
    layer.append(seat);
    const [x, y] = deskOf(id);
    const bot = { id, seat, face: seat.querySelector('.head'), x, y, vx: 0, vy: 0, seed: (n += 1) * 1.7, working: false, busy: false, until: 0, goal: null, size: 1, want: 1, seen: 1, held: false, front: 0 };
    for (const [on, names] of [[true, ['pointerenter', 'focus']], [false, ['pointerleave', 'blur']]]) for (const name of names) seat.addEventListener(name, () => { bot.held = on; }); // easy to press
    bots.set(id, bot);
  }
  const free = (b) => !b.working && b.until < performance.now();
  // Who is with the owner; the others float at their desks and sleep. They take turns.
  let party = [];
  const most = () => (view.right - view.left < 620 ? 8 : 13);
  function gather() {
    const all = [...bots.values()].filter(free);
    const stay = party.filter((b) => all.includes(b));
    const fresh = mixed(all.filter((b) => !stay.includes(b)));
    if (stay.length >= most() && fresh.length) for (const b of mixed(stay).slice(0, 3)) stay.splice(stay.indexOf(b), 1); // three go to sleep, three others come
    party = [...stay, ...fresh].slice(0, most());
  }

  /* ---------- games ---------- */

  let game = { kind: '', end: 0 };
  let ball = null;
  let time = 20;
  let asked = 0; // when one of them spoke to the owner last
  function start(kind = '') {
    gather();
    ball = null;
    for (const b of party) Object.assign(b, { want: 1, seen: 1, goal: null, dazed: 0 });
    const able = GAMES.filter((g) => party.length >= { chase: 3, talk: 2, dance: 4, train: 4, ball: 3, hide: 4 }[g] && g !== game.kind);
    const next = kind && party.length > 1 ? kind : pick(able);
    if (!next) { game = { kind: '', end: time + 6 }; return; }
    const group = mixed(party);
    game = { kind: next, end: time + (kind ? 24 : NAMES[next]), at: time, group };
    const [x, y] = somewhere();
    const z = zone();
    const middle = [clamp(x, z.l + 90, z.r - 90), clamp(y, z.t + 60, z.b - 60)];
    if (next === 'chase') { [game.it] = group; game.group = group.slice(0, 7); say(game.it.id, pick(['Habulan! Ako ang taya!', 'Bilisan niyo, hahabulin ko kayo!', 'Isa, dalawa, tatlo… takbo!']), 2200); }
    if (next === 'talk') {
      const words = pick(DIALOGUES);
      const named = words.who?.map((id) => party.find((b) => b.id === id)).filter(Boolean) || [];
      game.group = [...named, ...group.filter((b) => !named.includes(b))].slice(0, max(2, ...words.lines.map(([i]) => i + 1)));
      Object.assign(game, { lines: words.lines, line: -1, next: time + 1.4, middle, end: time + 60 });
    }
    if (next === 'dance') { Object.assign(game, { middle: [(z.l + z.r) / 2, (z.t + z.b) / 2], wide: min(150, (z.r - z.l) / 2 - 10, (z.b - z.t) / 2) }); say(group[0].id, pick(['Sayawan na!', 'Tugtog na! 🎵', 'Sabay-sabay, umikot!']), 2000); }
    if (next === 'train') { game.trail = []; say(group[0].id, pick(['Pila tayo! Sundan niyo ako!', 'Tsug tsug! Tren tayo!', 'Karera hanggang doon!']), 2200); }
    if (next === 'ball') { game.group = group.slice(0, 5); ball = { x: middle[0], y: z.t, vx: 40, vy: 0, turn: 0 }; say(group[0].id, pick(['Salo!', 'Huwag niyong ihulog!', 'Akin na ang bola!']), 1800); }
    if (next === 'hide') { [game.it] = group; say(game.it.id, 'Pagbilang ko ng tatlo, nakatago na kayo!', 2400); }
  }
  // Where a head wants to go now: [x, y, speed].
  const rules = {
    chase(b, t, dt) {
      const { it, group } = game;
      if (b.dazed > t) return [b.x, b.y, 40];
      if (b === it) {
        const prey = group.filter((o) => o !== it && !(o.safe > t)).sort((p, q) => hypot(p.x - b.x, p.y - b.y) - hypot(q.x - b.x, q.y - b.y))[0];
        if (!prey) return [...(b.goal ||= somewhere()), 120];
        if (random() < dt * 14) bit(b.x, b.y + 18, { colour: '#ff5a5a', size: 5, life: 0.5, grow: true });
        if (hypot(prey.x - b.x, prey.y - b.y) < 46) {
          burst((b.x + prey.x) / 2, (b.y + prey.y) / 2, 16);
          sign(prey.x, prey.y - 34, '!', { size: 34, colour: '#fff04d' });
          b.safe = t + 2.5;
          prey.dazed = t + 0.9;
          game.it = prey;
          say(prey.id, pick(TAGGED), 1700);
        }
        return [prey.x + prey.vx * 0.2, prey.y + prey.vy * 0.2, 235];
      }
      const z = zone();
      const [dx, dy] = [b.x - it.x, b.y - it.y];
      const far = hypot(dx, dy) || 1;
      if (far > 230) return [...(b.goal && hypot(b.goal[0] - b.x, b.goal[1] - b.y) > 30 ? b.goal : (b.goal = somewhere())), 90];
      if (random() < dt * 5) bit(b.x, b.y + 16, { colour: '#ffffffb0', size: 4, life: 0.4 });
      // Away from the one who is it, but along the wall when there is one.
      const push = (v, low, high) => (v < low + 50 ? 1 : v > high - 50 ? -1 : 0) * 1.5;
      return [b.x + (dx / far + push(b.x, z.l, z.r) + sin(t * 2 + b.seed) * 0.6) * 120, b.y + (dy / far + push(b.y, z.t, z.b) + cos(t * 1.7 + b.seed) * 0.6) * 120, 205];
    },
    talk(b, t) {
      const i = game.group.indexOf(b);
      if (b === game.group[0] && t > game.next) {
        const line = game.lines[++game.line];
        if (!line) { game.end = t + 0.5; game.next = Infinity; } else {
          const who = game.group[line[0]];
          const ms = 1500 + line[1].length * 58;
          say(who.id, line[1], ms, true);
          who.speaks = t + ms / 1000;
          game.next = t + ms / 1000 + 0.35;
          if (/ha{2,}|hehe|😂/i.test(line[1])) for (const o of game.group) sign(o.x, o.y - 30, 'HA!', { size: 15, colour: '#ffd05e' });
          if (/❤|salamat|galing|mahal/i.test(line[1])) sign(who.x, who.y - 34, '♥', { colour: '#ff5a8a', size: 26 });
        }
      }
      const apart = game.group.length > 2 ? [[-88, 0], [88, 0], [0, 74]][i] : [[-66, 0], [66, 0]][i];
      return [game.middle[0] + apart[0], game.middle[1] + apart[1] + (b.speaks > t ? sin(t * 13) * 5 : 0), 190];
    },
    dance(b, t, dt) {
      const i = game.group.indexOf(b);
      const a = (i / game.group.length) * PI * 2 + (t - game.at) * 0.9;
      const beat = abs(sin(t * 5.2 + (i % 2) * PI / 2));
      if (random() < dt * 0.7) sign(b.x, b.y - 28, pick(['♪', '♫']), { colour: pick(COLOURS) });
      return [game.middle[0] + cos(a) * game.wide * (0.86 + beat * 0.14) * 1.15, game.middle[1] + sin(a) * game.wide * 0.72 - beat * 16, 260];
    },
    train(b, t, dt) {
      const i = game.group.indexOf(b);
      const z = zone();
      if (!i) {
        const u = (t - game.at) * 0.55;
        game.trail.unshift([b.x, b.y]);
        game.trail.length = min(game.trail.length, 400);
        return [(z.l + z.r) / 2 + sin(u * 1.3) * (z.r - z.l) * 0.46, (z.t + z.b) / 2 + sin(u * 2.1 + 1) * (z.b - z.t) * 0.44, 230];
      }
      // Every one follows the way of the first, some distance behind.
      let left = i * 58;
      let spot = game.trail[0] || [b.x, b.y];
      for (const p of game.trail) { left -= hypot(p[0] - spot[0], p[1] - spot[1]); spot = p; if (left <= 0) break; }
      if (random() < dt * 3) bit(b.x, b.y + 14, { size: 4, life: 0.7, colour: COLOURS[i % 6] });
      return left > 0 ? [b.x, b.y, 60] : [...spot, 300];
    },
    ball(b, t) {
      const z = zone();
      const i = game.group.indexOf(b);
      const homeX = z.l + ((i + 0.5) / game.group.length) * (z.r - z.l);
      const nearest = game.group.every((o) => abs(o.x - ball.x) >= abs(b.x - ball.x) - 0.01);
      if (nearest && ball.vy > 0 && ball.y > b.y - 52 && ball.y < b.y + 20 && abs(ball.x - b.x) < 44) {
        const to = pick(game.group.filter((o) => o !== b));
        const up = 330 + random() * 60;
        ball.vy = -up;
        ball.vx = clamp((to.x - ball.x) / ((2 * up) / 420), -260, 260);
        burst(ball.x, ball.y + 12, 6, { size: 4, life: 0.35 });
      }
      return nearest ? [ball.x, z.b - 30 - (ball.y > z.b - 170 && ball.vy > 0 ? 34 : 0), 330] : [homeX, z.b - 26 - abs(sin(t * 3 + i)) * 8, 150];
    },
    hide(b, t) {
      const on = t - game.at;
      const z = zone();
      if (b === game.it) {
        if (on < 3.4) { const c = floor(on / 1.1); if (game.count !== c && c < 3) { game.count = c; sign(b.x, b.y - 38, String(c + 1), { size: 34, colour: '#fff04d', life: 1 }); } return [(z.l + z.r) / 2, z.t + 30, 200]; }
        const prey = game.group.find((o) => o !== b && !o.found);
        if (!prey) { game.end = min(game.end, t + 1.5); return [(z.l + z.r) / 2, (z.t + z.b) / 2, 160]; }
        if (hypot(prey.x - b.x, prey.y - b.y) < 52) { prey.found = true; Object.assign(prey, { want: 1.25, seen: 1 }); burst(prey.x, prey.y, 14); say(prey.id, pick(['Bulaga!', 'Ay, nahuli!', 'Paano mo nalaman?!', 'Daya, sumilip ka!']), 1500); }
        return [prey.x, prey.y, 210];
      }
      if (on < 0.05) b.found = false;
      if (!b.found) { b.goal ||= [random() < 0.5 ? z.l - 14 + random() * 60 : z.r + 14 - random() * 60, z.t + 40 + random() * (z.b - z.t - 40)]; if (on > 2.4) Object.assign(b, { want: 0.55, seen: 0.4 }); }
      return [...(b.goal || [b.x, b.y]), 240];
    },
  };

  /* ---------- moving ---------- */

  function goalOf(b, t, dt) {
    if (b.working) { const [x, y] = deskOf(b.id); return [x + sin(t * 1.3 + b.seed) * 2, y + sin(t * (b.busy ? 7 : 2) + b.seed) * (b.busy ? 3.5 : 2.5), 560]; }
    const z = zone();
    if (b.front > performance.now()) return [clamp((z.l + z.r) / 2 + b.side, z.l + 70, z.r - 70), z.t + (z.b - z.t) * 0.42, 420]; // speaks to the owner
    if (b.until > performance.now()) { // called: in rows before the owner
      const all = [...bots.values()].filter((o) => !o.working && o.until > performance.now());
      const i = all.indexOf(b);
      const row = clamp(floor((z.r - z.l + 20) / 74), 3, 9);
      const [r, c] = [floor(i / row), i % row];
      const inRow = min(row, all.length - r * row);
      return [(z.l + z.r) / 2 + (c - (inRow - 1) / 2) * 74, z.b - (Math.ceil(all.length / row) - 1 - r) * 66 + sin(t * 2.4 + b.seed) * 4, 480];
    }
    if (!party.includes(b)) { const [x, y] = deskOf(b.id); return [x, y + sin(t * 1.1 + b.seed) * 3, 200]; }
    if (game.kind && game.group.includes(b)) return rules[game.kind](b, t, dt);
    if (!b.goal || hypot(b.goal[0] - b.x, b.goal[1] - b.y) < 26 || random() < dt * 0.08 || b.goal[1] < view.top || b.goal[1] > view.bottom) b.goal = somewhere();
    return [...b.goal, 62];
  }
  const put = (b, r = 0, x = b.x, y = b.y) => {
    b.seat.style.transform = `translate(${((x - SIZE / 2) * unit).toFixed(1)}px,${((y - SIZE / 2) * unit).toFixed(1)}px)`;
    const face = `rotate(${r.toFixed(1)}deg) scale(${b.size.toFixed(3)})`;
    if (b.drawn !== face) { b.drawn = face; b.face.style.transform = face; }
    if (b.shown !== b.seen) { b.shown = b.seen; b.face.style.opacity = b.seen; }
  };
  function step(dt) {
    time += dt;
    const t = time;
    if (t > game.end) {
      if (!game.kind || random() < 0.8) start(); else { game = { kind: '', end: t + 5 }; ball = null; gather(); for (const b of party) Object.assign(b, { want: 1, seen: 1 }); }
      // Now and then one of them turns to the owner.
      if (t - asked > 38 && party.length && ![...bots.values()].some((b) => b.busy)) { asked = t; const b = pick(party.filter((o) => !game.group?.includes(o)).concat(party)); game.group = game.group?.filter((o) => o !== b); invite(b); }
    }
    if (ball) {
      const z = zone();
      ball.vy += 420 * dt;
      ball.x += ball.vx * dt;
      ball.y += ball.vy * dt;
      ball.turn += ball.vx * dt * 0.05;
      if (ball.x < z.l - 20 || ball.x > z.r + 20) { ball.vx *= -1; ball.x = clamp(ball.x, z.l - 20, z.r + 20); }
      if (ball.y > z.b + 14) { ball.y = z.b + 14; ball.vy = -300; }
    }
    const all = [...bots.values()];
    for (const b of all) {
      const [gx, gy, speed] = goalOf(b, t, dt);
      const [dx, dy] = [gx - b.x, gy - b.y];
      const far = hypot(dx, dy);
      const fast = far > 420 && !['chase'].includes(game.kind) ? speed + (far - 420) * 1.4 : speed;
      const v = min(fast, far * 5);
      let [wx, wy] = far > 0.5 ? [(dx / far) * v, (dy / far) * v] : [0, 0];
      if (b.held && !b.working) [wx, wy] = [0, 0];
      const near = !b.working && (party.includes(b) || b.until > performance.now());
      if (near) for (const o of all) if (o !== b && !o.working && abs(o.x - b.x) < 58 && abs(o.y - b.y) < 58) { const d = hypot(b.x - o.x, b.y - o.y) || 1; if (d < 58) { wx += ((b.x - o.x) / d) * (58 - d) * 4; wy += ((b.y - o.y) / d) * (58 - d) * 4; } }
      const k = min(1, dt * (b.held ? 14 : 5.5));
      b.vx += (wx - b.vx) * k;
      b.vy += (wy - b.vy) * k;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      const pace = hypot(b.vx, b.vy);
      const big = b.front > performance.now() ? 1.5 : b.want;
      b.size += (big - b.size) * min(1, dt * 6);
      if (b.y < view.top - 70 || b.y > view.bottom + 70) { if (b.off !== true) { b.off = true; put(b); } else if (floor(t * 4) !== floor((t - dt) * 4)) put(b); continue; }
      b.off = false;
      if (pace > 330 && random() < dt * 26) bit(b.x - b.vx * 0.05, b.y - b.vy * 0.05, { size: 7, life: 0.45, colour: getTone(b) });
      if (b.busy && random() < dt * 2.4) bit(b.x + 26 + random() * 14, b.y + 26, { vy: -60, vx: (random() - 0.5) * 50, size: 3.5, life: 0.7, colour: '#62e6e6' });
      if (!b.working && !near && random() < dt * 0.4) sign(b.x + 16, b.y - 26, 'z', { size: 15, colour: '#d8e6ff', life: 2 });
      put(b, clamp(b.vx * 0.055, -20, 20) + sin(t * 1.9 + b.seed) * 4 + (b.dazed > t ? sin(t * 26) * 14 : 0), b.x, b.y);
    }
    sparks(dt);
    glow(t);
  }
  const getTone = (b) => (b.tone ||= getComputedStyle(b.seat).getPropertyValue('--tone').trim() || '#62e6e6');
  function invite(b) {
    Object.assign(b, { front: performance.now() + 5200, side: 0 });
    sign(b.x, b.y - 40, '★', { size: 26, colour: '#ffd05e' });
    say(b.id, pick(INVITES[b.id] ? [...INVITES[b.id], ...INVITES.all] : INVITES.all), 5000);
  }
  // Without moving: everybody at a quiet place.
  function pause() {
    lookAround();
    gather();
    const z = zone();
    const row = clamp(floor((z.r - z.l) / 80), 3, 9);
    for (const b of bots.values()) {
      let [x, y] = deskOf(b.id);
      const i = party.indexOf(b);
      if (!b.working && i >= 0) [x, y] = [z.l + ((i % row) + 0.5) * ((z.r - z.l) / row), z.b - floor(i / row) * 78];
      Object.assign(b, { x, y, vx: 0, vy: 0, size: 1, seen: 1 });
      put(b);
    }
    ball = null;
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
    next();
  }
  function next() {
    if (resting || timer || !onScreen) return;
    timer = setTimeout(() => requestAnimationFrame(tick), root.classList.contains('busy') ? 100 : 22); // a video that is being made comes first
  }
  let first = true;
  new IntersectionObserver(([e]) => {
    onScreen = e.isIntersecting;
    if (onScreen && first) {
      first = false;
      for (const [name, sheet] of Object.entries(sheets)) { sheet.img.onload = () => { sheet.ready = true; furnish(); }; sheet.img.src = `art/ho-${name}.webp`; }
      pause();
    }
    last = performance.now();
    next();
  }, { rootMargin: '60px 0px' }).observe(scene);
  new ResizeObserver(() => {
    unit = scene.clientWidth / WIDE;
    scene.style.setProperty('--u', `${unit}px`);
    for (const { el, x, y, w, h } of fixed) Object.assign(el.style, { width: `${w * unit}px`, height: `${h * unit}px`, transform: `translate(${((x - w / 2) * unit).toFixed(1)}px,${((y - h) * unit).toFixed(1)}px)` });
    for (const s of screens.values()) Object.assign(s.el.style, { left: `${s.x * unit}px`, top: `${s.y * unit}px`, width: `${s.w * unit}px`, height: `${s.h * unit}px` });
    lookAround();
    if (resting) pause(); else for (const b of bots.values()) put(b);
  }).observe(scene);
  let settle = 0;
  addEventListener('scroll', () => { if (resting) { clearTimeout(settle); settle = setTimeout(pause, 160); } }, { passive: true });

  return {
    still(on) { resting = on; last = performance.now(); if (on) pause(); else next(); },
    // A bot gets work or has finished: it flies to its desk, or back to the others. busy: it is really making something.
    work(id, on, busy = on) {
      const b = bots.get(id);
      if (!b) return;
      if (b.busy && !busy && !resting) { burst(b.x, b.y, 22); sign(b.x, b.y - 40, '✓', { size: 34, colour: '#7cdca0' }); }
      b.busy = busy;
      if (b.working === on) return;
      b.working = on;
      Object.assign(b, { want: 1, seen: 1, goal: null });
      if (game.group) game.group = game.group.filter((o) => o !== b);
      if (game.it === b || (game.group && game.group.length < 2)) game.end = 0;
      if (resting) pause();
    },
    // The owner calls: they come and wait in front until then (ms of performance.now()). 0: they may go.
    call(id, until) { const b = bots.get(id); if (!b) return; Object.assign(b, { until, want: 1, seen: 1 }); if (game.group?.includes(b)) game.end = 0; },
    // One of them comes to the front to speak. ms: how long.
    front(id, ms) {
      const b = bots.get(id);
      if (!b || b.working) return;
      const others = [...bots.values()].filter((o) => o !== b && o.front > performance.now()).length;
      Object.assign(b, { front: performance.now() + ms, side: [0, -120, 120][others % 3] });
    },
    heart(id, text = '♥') { const b = bots.get(id); if (b && !resting) sign(b.x, b.y - 36, text, { colour: '#ff5a8a', size: 26 }); },
    play(kind) { asked = time; for (const b of bots.values()) b.until = 0; if (!resting) start(kind); return resting ? 0 : party.length; },
    kind: () => game.kind,
    // The middle of where a bot will be, in units.
    place(id) { const b = bots.get(id); return b.working ? deskOf(id) : [b.x, b.y]; },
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
  };
}
