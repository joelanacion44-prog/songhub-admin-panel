// What the bots of the 3D office do: sit and work, walk, meet and talk, touch things, play when they are told to. Pure: the scene only draws what stands here.
import { DIALOGUES, INVITES, TAGGED } from './chatter.js';
import { CORE, costAt, frontOf, pathTo, SEATS, SPOTS } from './hall-plan.js';

const { abs, cos, floor, hypot, max, min, PI, random, sin } = Math; const pick = (list) => list[floor(random() * list.length)]; const mixed = (list) => list.map((x) => [random(), x]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
export const turnTo = (a, b, most) => { const d = ((b - a + PI) % (2 * PI) + 2 * PI) % (2 * PI) - PI; return a + max(-most, min(most, d)); };
const SPEED = 1.35; const OUT = 8; // how many may be away from their desks when nobody needs them
const LONG = { drink: [7, 12], touch: [5, 9], look: [6, 12], write: [6, 10], water: [5, 8], portal: [1.7, 1.8] };

// say(id, words, ms): a bubble; spark(kind, from, to): something to see, such as a pulse of the core.
export function createMind(ids, { say = () => {}, spark = () => {} } = {}) {
  let time = 0; let still = false; let game = null; let meeting = null; let rest = 4; let busy = false;
  const bots = new Map(ids.map((id, i) => { const seat = SEATS.get(id) || { ...frontOf(i, ids.length) }; return [id, { id, i, seat, x: seat.x, z: seat.z, yaw: seat.yaw, sit: 1, path: [], goal: null, act: 'sit', until: 0, state: '', must: false, face: 'neutral', faceUntil: 0, blink: random() * 5, talk: 0, look: 0, speed: 0, seed: random() * 100, pause: random() * 20, holds: '', link: null }]; }));
  const all = [...bots.values()]; const free = (b) => !b.must && b.until < time && !(game && game.group.includes(b)) && !(meeting && meeting.group.includes(b));
  const feel = (b, face, long = 2.5) => { b.face = face; b.faceUntil = time + long; };
  function send(b, goal) { b.goal = goal; b.path = goal && hypot(goal.x - b.x, goal.z - b.z) > 0.06 ? pathTo([b.x, b.z], [goal.x, goal.z]) : []; b.arrived = 0; }
  const home = (b) => { if (b.goal?.kind !== 'seat') send(b, { kind: 'seat', x: b.seat.x, z: b.seat.z, yaw: b.seat.yaw, act: 'sit' }); };
  const seated = (b) => b.goal?.kind === 'seat' && !b.path.length;
  const speak = (b, words, ms) => { b.talk = time + ms / 1000; say(b.id, words, ms); if (/ha{2,}|hehe|yehey|galing/i.test(words)) feel(b, 'happy', ms / 1000 + 1); else if (/\?$/.test(words)) feel(b, 'wonder', ms / 1000); };

  /* ---------- by themselves ---------- */

  function wander(b) {
    const spot = pick(SPOTS.filter((s) => !all.some((o) => o.goal?.spot === s.id))); if (!spot) return home(b); const [a, z] = LONG[spot.act]; return send(b, { kind: 'spot', spot: spot.id, x: spot.x, z: spot.z, yaw: spot.yaw, act: spot.act, to: spot.to, long: a + random() * (z - a) });
  }
  function meet(words = null, group = null) {
    const talk = words || pick(DIALOGUES); const many = 1 + max(...talk.lines.map(([who]) => who)); const able = all.filter(free); if (able.length < many) return false; const suits = (talk.who || []).map((id) => bots.get(id)).filter((b) => b && free(b));
    const who = group || [...suits, ...mixed(able.filter((b) => !suits.includes(b)))].slice(0, many); const at = pick([[-1.3, 3.4], [1.5, 3.3], [-7.6, 3.7], [7.6, 3.7], [0, 9.6], [-7.4, 9.4], [7.4, 9.4], [-5.6, -2.1], [5.6, -2.1]]);
    meeting = { group: who, lines: talk.lines, line: -1, next: Infinity, by: time + 22 }; who.forEach((b, i) => { const a = (i / many) * 2 * PI + 0.6; const [x, z] = [at[0] + cos(a) * 0.62, at[1] + sin(a) * 0.62]; send(b, { kind: 'meet', x, z, yaw: Math.atan2(at[0] - x, at[1] - z), act: 'stand' }); }); return true;
  }
  function talkOn() {
    const m = meeting; if (!m) return; if (m.group.some((b) => b.must || b.until > time)) { for (const b of m.group) { b.link = null; if (!b.must) home(b); } meeting = null; return; }
    if (m.next === Infinity) { if (m.group.every((b) => !b.path.length)) m.next = time + 0.3; else if (time > m.by) { m.group.forEach(home); meeting = null; } return; }
    if (time < m.next) return; const line = m.lines[(m.line += 1)]; if (!line) { m.group.forEach((b) => { b.link = null; if (random() < 0.5) home(b); else wander(b); }); meeting = null; rest = time + 6 + random() * 8; return; }
    const b = m.group[line[0]] || m.group[0]; const ms = 1300 + line[1].length * 55; speak(b, line[1], ms); for (const o of m.group) { o.link = o === b ? m.group.find((x) => x !== b)?.id : null; if (o !== b && /ha{2,}/i.test(line[1])) feel(o, 'happy', 2.5); } m.next = time + ms / 1000 + 0.3;
  }
  function leisure() {
    if (meeting) talkOn(); if (game || still || busy === 'much') return; const away = all.filter((b) => b.goal && b.goal.kind !== 'seat').length;
    for (const b of all) {
      if (!free(b)) continue; if (!b.goal) home(b); if (b.path.length) continue;
      if (b.goal.kind === 'spot') { if (time - b.arrived > b.goal.long) { if (random() < 0.45 && away <= OUT) wander(b); else home(b); } } else if (b.goal.kind !== 'seat') home(b);
      else if (time > b.pause && away < OUT) { b.pause = time + 14 + random() * 40; if (random() < 0.7) { wander(b); return; } }
    }
    if (!meeting && time > rest) { rest = time + 10; meet(); }
    if (random() < 0.0006) { const b = pick(all.filter((x) => free(x) && !x.path.length)); if (b) speak(b, pick(INVITES[b.id] || INVITES.all), 4200); }
  }

  /* ---------- games ---------- */

  const NEEDS = { chase: 3, talk: 2, dance: 2, train: 3, ball: 3, hide: 3 };
  function play(kind, long = 24) {
    if (still) return 0; if (meeting) { meeting.group.forEach((b) => { b.link = null; }); meeting = null; } for (const b of all) b.until = 0; const group = mixed(all.filter((b) => !b.must)).slice(0, kind === 'talk' ? 8 : 14); if (group.length < NEEDS[kind]) return 0;
    game = { kind, group, at: time, end: time + long + 6, it: group[0], ready: false, count: 0, next: 0, ball: null }; group.forEach((b, i) => { const a = (i / group.length) * 2 * PI; send(b, { kind: 'game', a, x: CORE.x + sin(a) * CORE.ring, z: CORE.z + cos(a) * CORE.ring, yaw: a, act: 'stand' }); }); return group.length;
  }
  const over = () => { if (!game) return; for (const b of game.group) { b.act = 'stand'; b.crouch = 0; if (!b.must) home(b); } game = null; rest = time + 8; };
  // On the ring around the core: how far each may go in one step without a wall in the way.
  const onRing = (b, a, dt, fast) => { b.path = []; const [x, z] = [CORE.x + sin(a) * CORE.ring, CORE.z + cos(a) * CORE.ring]; const d = hypot(x - b.x, z - b.z); const go = min(d, fast * dt); if (d > 0.01) { b.x += ((x - b.x) / d) * go; b.z += ((z - b.z) / d) * go; if (go > 0.2 * fast * dt) b.yaw = turnTo(b.yaw, Math.atan2(x - b.x, z - b.z) || b.yaw, 9 * dt); } b.speed = go / max(dt, 1e-3); };
  function gaming(dt) {
    const g = game; g.group = g.group.filter((b) => !b.must); if (g.group.length < 2 || time > g.end) return over(); if (!g.ready) { if (g.group.every((b) => !b.path.length) || time - g.at > 9) { g.ready = true; g.at = time; const words = { chase: 'Habulan! Ako ang taya!', dance: 'Sayawan na!', train: 'Pila tayo! Sundan niyo ako!', ball: 'Salo!', hide: 'Magtago na kayo! Isa, dalawa…', talk: 'Kuwentuhan tayo!' }; speak(g.it, words[g.kind], 2200); for (const b of g.group) feel(b, 'happy', 6); } return undefined; }
    const t = time - g.at; const n = g.group.length;
    if (g.kind === 'dance') g.group.forEach((b, i) => { onRing(b, b.goal.a + sin(t * 0.5) * 0.5, dt, 1); b.yaw = turnTo(b.yaw, b.goal.a + (floor(t / 4) % 2 ? PI : 0) + sin(t * 2 + i) * 0.4, 6 * dt); b.act = 'dance'; });
    else if (g.kind === 'train') g.group.forEach((b, i) => { onRing(b, t * 0.5 - i * min(0.36, 6 / n), dt, 3.2); b.act = 'stand'; });
    else if (g.kind === 'chase') { g.group.forEach((b, i) => { b.run = (b.run ?? b.goal.a) + dt * (b === g.it ? 0.82 : 0.52 + 0.2 * sin(t * 0.8 + i * 2)); onRing(b, b.run, dt, 4); b.act = b === g.it ? 'reach' : 'stand'; }); if (time > g.next) for (const b of g.group) if (b !== g.it && hypot(b.x - g.it.x, b.z - g.it.z) < 0.55) { g.it = b; g.next = time + 2.5; speak(b, pick(TAGGED), 1500); feel(b, 'surprised', 1.5); break; } }
    else if (g.kind === 'ball') { g.group.forEach((b) => { onRing(b, b.goal.a, dt, 2); b.yaw = turnTo(b.yaw, b.goal.a + PI, 6 * dt); b.act = b === g.to ? 'reach' : 'stand'; }); if (!g.to || time > g.next) { g.from = g.to || g.it; g.to = pick(g.group.filter((b) => b !== g.from)); g.start = time; g.next = time + 1.5; } const p = min(1, (time - g.start) / 1.2); g.ball = [g.from.x + (g.to.x - g.from.x) * p, 1.4 + sin(p * PI) * 3.4, g.from.z + (g.to.z - g.from.z) * p]; }
    else if (g.kind === 'hide') {
      if (!g.hid) { g.hid = true; const places = mixed([...SEATS.values()].filter((s) => !s.back)).slice(0, n); g.group.forEach((b, i) => { if (b !== g.it && places[i]) send(b, { kind: 'game', a: 0, x: places[i].x + 0.55, z: places[i].z + 0.35, yaw: PI, act: 'crouch' }); }); }
      if (t > 7) { const left = g.group.filter((b) => b !== g.it && !b.found); if (!left.length || t > 40) { for (const b of g.group) b.found = false; return over(); } if (!g.prey || g.prey.found) { [g.prey] = left.sort((a, b) => hypot(a.x - g.it.x, a.z - g.it.z) - hypot(b.x - g.it.x, b.z - g.it.z)); send(g.it, { kind: 'game', a: 0, x: g.prey.x - 0.7, z: g.prey.z + 0.3, yaw: 0, act: 'reach' }); } if (!g.it.path.length || hypot(g.prey.x - g.it.x, g.prey.z - g.it.z) < 0.9) { g.prey.found = true; g.prey.goal.act = 'stand'; speak(g.prey, 'Nahuli ako!', 1400); feel(g.prey, 'surprised', 2); g.end = max(g.end, time + 8); } }
    } else if (time > g.next) { const line = pick(DIALOGUES).lines; const b = pick(g.group); const words = pick(line)[1]; speak(b, words, 1300 + words.length * 50); g.next = time + 1.8 + words.length * 0.05; for (const o of g.group) { o.yaw = turnTo(o.yaw, Math.atan2(CORE.x - o.x, CORE.z - o.z), PI); o.link = o === b ? pick(g.group.filter((x) => x !== b)).id : null; } }
    return undefined;
  }

  /* ---------- every moment ---------- */

  function step(dt) {
    dt = min(dt, 0.1); time += dt; if (still) { for (const b of all) { settle(b); mood(b); } return; }
    for (const b of all) { if (b.must) home(b); else if (b.until > time && b.goal?.kind !== 'front') { const row = all.filter((o) => o.until > time && !o.must); send(b, { kind: 'front', ...frontOf(row.indexOf(b), row.length), act: 'wave' }); } }
    if (game) gaming(dt); leisure();
    apart();
    for (const b of all) { if (!(game?.ready && game.kind !== 'hide' && game.group.includes(b))) move(b, dt); mood(b); }
  }
  function move(b, dt) {
    const g = b.goal; if (g?.act !== 'portal' || b.path.length) b.fade = min(1, (b.fade ?? 1) + dt * 2); if (!g) return; const inSeat = g.kind === 'seat' && !b.path.length;
    if (b.path.length && b.sit > 0.02) { b.sit = max(0, b.sit - dt * 2.4); b.speed = 0; return; } // gets up first
    if (b.path.length) {
      let [x, z] = b.path[0]; let d = hypot(x - b.x, z - b.z); if (d < 0.12 || (b.path.length > 1 && d < 0.3)) { b.path.shift(); if (!b.path.length) { b.arrived = time; if (g.kind !== 'game') { b.x = g.x; b.z = g.z; } } else { [x, z] = b.path[0]; d = hypot(x - b.x, z - b.z); } }
      if (b.path.length) {
        let [vx, vz] = [(x - b.x) / d, (z - b.z) / d]; let slow = 1; // others in the way: around them on the right, and slower when they are close
        for (const o of all) { if (o === b || o.sit > 0.5) continue; const [ox, oz] = [o.x - b.x, o.z - b.z]; const far = hypot(ox, oz); if (far > 1.1 || far < 1e-3) continue; const ahead = (ox * vx + oz * vz) / far; const push = (1.1 - far) / 1.1; vx -= (ox / far) * push * 0.9; vz -= (oz / far) * push * 0.9; if (ahead > 0.3) { vx += -vz * push * 0.9; vz += vx * push * 0.5; if (o.i < b.i) slow = min(slow, 0.35 + far * 0.5); } }
        const v = hypot(vx, vz) || 1; const want = Math.atan2(vx / v, vz / v); b.yaw = turnTo(b.yaw, want, 7 * dt); const go = (b.must || g.kind === 'front' ? 2.5 : SPEED) * slow; b.speed += (go - b.speed) * min(1, dt * 6); const [nx, nz] = [b.x + (vx / v) * b.speed * dt, b.z + (vz / v) * b.speed * dt];
        if (costAt(nx, nz) < 9 || costAt(b.x, b.z) === 9) { b.x = nx; b.z = nz; } else if (costAt(nx, b.z) < 9) b.x = nx; else if (costAt(b.x, nz) < 9) b.z = nz;
        const left = hypot(g.x - b.x, g.z - b.z); if (b.near === undefined || left < b.near - 0.05) { b.near = left; b.stuck = time; } else if (time - b.stuck > 2.5) { b.path = pathTo([b.x, b.z], [g.x, g.z]); b.near = undefined; b.stuck = time; } b.act = 'walk'; return;
      }
    }
    b.near = undefined; b.speed *= max(0, 1 - dt * 9); b.yaw = turnTo(b.yaw, g.yaw, 6 * dt); b.sit = inSeat && cos(b.yaw - g.yaw) > 0.92 ? min(1, b.sit + dt * 2.4) : max(0, b.sit - dt * 2.4); b.act = inSeat ? (b.state === 'working' ? 'type' : 'sit') : g.act;
    if (g.act === 'portal') through(b, g);
    b.holds = b.act === 'drink' ? 'mug' : ''; if (b.act === 'touch' && time > (b.tap || 0)) { b.tap = time + 1.6 + random() * 2; spark('core', b); }
  }
  // Nobody stands inside somebody else: the one that walks gives way.
  function apart() {
    for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) {
      const [a, b] = [all[i], all[j]]; if (a.sit > 0.5 || b.sit > 0.5) continue; const [dx, dz] = [b.x - a.x, b.z - a.z]; const d = hypot(dx, dz) || 0.01; if (d > 0.46) continue; const [wa, wb] = [a.path.length ? 1 : 0.05, b.path.length ? 1 : 0.05]; const push = (0.46 - d) * 0.5;
      for (const [o, k] of [[a, -wa / (wa + wb)], [b, wb / (wa + wb)]]) { const [x, z] = [o.x + (dx / d + (dx || 0.3) * 0.01) * push * k, o.z + (dz / d) * push * k]; if (costAt(x, z) < 9) { o.x = x; o.z = z; } }
    }
  }
  // Falls apart before the light, and comes together on the other side.
  function through(b, g) { const t = time - b.arrived; if (t < 0.8) { if (!g.gone) { g.gone = 1; spark('dust', b); } b.fade = max(0, 1 - t / 0.7); return; } if (g.gone === 1) { g.gone = 2; Object.assign(b, { x: g.to.x, z: g.to.z, yaw: 0 }); Object.assign(g, { x: g.to.x, z: g.to.z, yaw: 0 }); spark('dust', b); } b.fade = min(1, (t - 0.8) / 0.7); }
  function settle(b) { Object.assign(b, { fade: 1, x: b.seat.x, z: b.seat.z, yaw: b.seat.yaw, sit: 1, path: [], speed: 0, link: null, holds: '', act: b.state === 'working' ? 'type' : 'sit', goal: { kind: 'seat', x: b.seat.x, z: b.seat.z, yaw: b.seat.yaw, act: 'sit' } }); }
  function mood(b) {
    if (time > b.faceUntil) b.face = b.state === 'working' ? 'focus' : b.state === 'alert' ? 'surprised' : b.state === 'ready' ? 'happy' : ['wave', 'dance', 'drink'].includes(b.act) ? 'happy' : b.act === 'look' ? 'wonder' : 'neutral';
    if (time > b.blink) { b.shut = time + 0.13; b.blink = time + (random() < 0.15 ? 0.3 : 2.2 + random() * 4); } // now and then twice
    b.frame = time < (b.shut || 0) && b.face !== 'happy' ? 'blink' : b.talk > time ? (floor(time * 9 + b.seed) % 3 ? 'talk' : 'neutral') : b.face;
  }
  for (const b of all) settle(b);
  return {
    bots, step, get time() { return time; }, get game() { return game; }, get meeting() { return meeting; }, feel: (id, face, long) => feel(bots.get(id), face, long),
    still(on) { still = on; if (on) { game = null; meeting = null; all.forEach(settle); } }, load(much) { busy = much ? 'much' : false; },
    state(id, state, must) { const b = bots.get(id); if (b.state === 'working' && state !== 'working' && !still) { feel(b, 'happy', 4); b.cheer = time + 1.8; } if (state === 'working' && b.state !== state) b.faceUntil = 0; b.state = state; b.must = must; if (must) { b.until = 0; b.link = null; } },
    call(id, seconds) { const b = bots.get(id); if (!b) return; if (!seconds) { b.until = 0; return; } if (b.must) { feel(b, 'happy', 2); return; } if (game?.group.includes(b)) over(); const news = b.until < time; b.until = time + seconds; if (news) for (const o of all) if (o.goal?.kind === 'front') o.goal = null; feel(b, 'happy', 3); },
    speak(id, ms) { const b = bots.get(id); if (b) b.talk = time + ms / 1000; }, play, kind: () => game?.kind || '',
    // The owner looks at the computer of this bot: it comes back to its chair and stays a while.
    sit(id, seconds = 45) { const b = bots.get(id); if (!b || still) return; if (game?.group.includes(b)) over(); if (meeting?.group.includes(b)) { meeting.group.forEach((o) => { o.link = null; if (o !== b && !o.must) home(o); }); meeting = null; } b.until = 0; b.pause = time + seconds; if (b.goal?.act === 'portal') b.goal = null; home(b); },
    // A film is shown over the machine: those who are free come to look. on = false: they may go, and are glad.
    watch(on) {
      if (!on) { for (const b of all) if (b.goal?.film) { b.until = 0; b.goal.film = false; feel(b, 'happy', 3); b.cheer = time + 1.6; } return 0; } if (still) return 0; if (game) over(); const places = [...Array(6).keys()].map((i) => [4.35, (i - 2.5) * 0.33]).concat([...Array(8).keys()].map((i) => [5.45, (i - 3.5) * 0.24])).map(([r, a]) => [CORE.x + sin(a) * r, CORE.z + cos(a) * r, a]).filter(([x, z]) => costAt(x, z) < 9);
      const come = all.filter(free).sort((a, b) => hypot(a.x - CORE.x, a.z - 3) - hypot(b.x - CORE.x, b.z - 3)).slice(0, places.length); come.forEach((b, i) => { const [x, z, a] = places[i]; b.until = Infinity; send(b, { kind: 'front', film: true, x, z, yaw: a + PI, act: 'stand' }); }); return come.length;
    },
    // The owner holds a finger on the floor: those that are free come there. Returns how many.
    gather(x, z, seconds = 12) { if (still) return 0; const near = all.filter(free).sort((a, b) => hypot(a.x - x, a.z - z) - hypot(b.x - x, b.z - z)).slice(0, 7); near.forEach((b, i) => { const a = (i / near.length) * 2 * PI; const [px, pz] = [x + sin(a) * 0.95, z + cos(a) * 0.95]; if (costAt(px, pz) === 9) return; b.until = time + seconds; send(b, { kind: 'front', x: px, z: pz, yaw: Math.atan2(x - px, z - pz), act: 'wave' }); feel(b, 'happy', 4); }); return near.length; },
    // Two that work one after the other: a line of light between them for a while.
    link(a, b, seconds = 6) { const x = bots.get(a); if (x) { x.link = b; x.linkUntil = time + seconds; } },
  };
}
