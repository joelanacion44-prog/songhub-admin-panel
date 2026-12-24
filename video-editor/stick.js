// Stickman v3: thick ink lines that move like a hand drawing, on paper under a warm lamp.
import { shapeOf } from './art.js';
import { around } from './craft.js';
import { castOf, ease, INK, paint, pathOf, THINGS } from './things.js';

const PAPER = { room: ['#fbe9cf', '#f0cfa4'], city: ['#e6e3f4', '#c3bfe0'], field: ['#e4f4dc', '#b9dfae'], sea: ['#dff2fb', '#a9d8ee'], night: ['#39406e', '#232849'], plain: ['#fdf1d8', '#f6d58f'] };
const wobble = (n) => { const v = Math.sin(n * 127.1) * 43758.5453; return (v - Math.floor(v)) * 2 - 1; };

// A line through points, bent and a little different in every drawing (beat).
function ink(ctx, points, width, beat, color = INK) {
  Object.assign(ctx, { strokeStyle: color, lineWidth: width, lineCap: 'round', lineJoin: 'round' });
  const p = points.map(([x, y], i) => [x + wobble(beat + i * 3.1 + x) * 1.6, y + wobble(beat + i * 5.7 + y) * 1.6]);
  ctx.beginPath();
  ctx.moveTo(...p[0]);
  for (let i = 1; i < p.length - 1; i++) ctx.quadraticCurveTo(...p[i], ...(i === p.length - 2 ? p[i + 1] : [(p[i][0] + p[i + 1][0]) / 2, (p[i][1] + p[i + 1][1]) / 2]));
  if (p.length === 2) ctx.lineTo(...p[1]);
  ctx.stroke();
}
function blob(ctx, x, y, rx, ry, beat, fill, width = 9) {
  ctx.beginPath();
  for (let i = 0; i <= 18; i++) {
    const a = i / 18 * Math.PI * 2;
    const r = 1 + wobble(beat + (i % 18)) * 0.012;
    ctx.lineTo(x + Math.cos(a) * rx * r, y + Math.sin(a) * ry * r);
  }
  ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (width) { Object.assign(ctx, { strokeStyle: INK, lineWidth: width, lineJoin: 'round' }); ctx.stroke(); }
}

function sketch(ctx, { name, x, y, size, turn }, beat) {
  if (size <= 0) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(turn + wobble(beat) * 0.012);
  ctx.scale(size / 100, size / 100);
  ctx.translate(-50, -50);
  Object.assign(ctx, { lineJoin: 'round', lineCap: 'round', strokeStyle: INK });
  // One thick line around the whole thing, then thin lines inside.
  ctx.lineWidth = 11;
  if (!THINGS[name]) { around(ctx, shapeOf(name, INK), 3.5); paint(ctx, name); ctx.restore(); return; }
  for (const [, d] of THINGS[name]) ctx.stroke(pathOf(d));
  for (const [color, d] of THINGS[name]) { ctx.fillStyle = color; ctx.fill(pathOf(d)); ctx.lineWidth = 1.8; ctx.stroke(pathOf(d)); }
  ctx.restore();
}

function scenery(ctx, { place }, w, h, ground, u, t, beat) {
  const [light, dark] = PAPER[place];
  const lamp = ctx.createRadialGradient(w * 0.5, ground * 0.55, 0, w * 0.5, ground * 0.6, Math.max(w, h) * 0.75);
  lamp.addColorStop(0, light);
  lamp.addColorStop(1, dark);
  ctx.fillStyle = lamp;
  ctx.fillRect(-w, -h, w * 3, h * 3);
  const line = place === 'night' ? '#9aa3dd' : 'rgba(29,26,32,.38)';
  const pen = (points, width = 5) => ink(ctx, points.map(([x, y]) => [x, y]), width * u, beat, line);
  const at = (x, y) => [w * x, ground - y * u];
  if (place === 'room') {
    pen([at(0.6, 560), at(0.92, 560)]); pen([at(0.92, 560), at(0.92, 330)]); pen([at(0.92, 330), at(0.6, 330)]); pen([at(0.6, 330), at(0.6, 560)]); pen([at(0.76, 560), at(0.76, 330)]); pen([at(0.6, 445), at(0.92, 445)]);
    pen([at(0.05, 470), at(0.33, 470)], 7);
    for (let i = 0; i < 4; i++) { const x = 0.08 + i * 0.055; pen([at(x, 475), at(x, 550 + (i % 2) * 24)]); pen([at(x, 550 + (i % 2) * 24), at(x + 0.04, 550 + (i % 2) * 24)]); pen([at(x + 0.04, 550 + (i % 2) * 24), at(x + 0.04, 475)]); }
  } else if (place === 'city') {
    for (let i = 0; i < 6; i++) {
      const [x, tall] = [i / 6 + 0.012, 230 + (i * 137) % 260];
      pen([at(x, 0), at(x, tall)]); pen([at(x, tall), at(x + 0.14, tall)]); pen([at(x + 0.14, tall), at(x + 0.14, 0)]);
      for (let y = 50; y < tall - 40; y += 62) for (const k of [0.035, 0.09]) pen([at(x + k, y), at(x + k, y + 22)], 9);
    }
  } else if (place === 'field') {
    pen([at(-0.05, 90), at(0.18, 270), at(0.45, 110)]); pen([at(0.38, 120), at(0.72, 330), at(1.06, 80)]);
    for (const x of [0.1, 0.9]) { pen([at(x, 0), at(x, 150)], 9); blob(ctx, ...at(x, 220), 62 * u, 82 * u, beat, 'rgba(109,190,120,.55)', 5 * u); }
  } else if (place === 'sea') {
    for (let k = 0; k < 3; k++) { const p = []; for (let i = -1; i < 16; i++) p.push(at(i / 13 + Math.sin(t + k) * 0.01, 60 + k * 46 + (i % 2) * 24)); pen(p, 6); }
  } else if (place === 'night') {
    for (let i = 0; i < 16; i++) { const [x, y, r] = [(i * 0.377) % 1, 330 + (i * 97) % 520, 5 + (i % 3) * 3 + Math.sin(t * 3 + i) * 2]; pen([at(x, y - r), at(x, y + r)], 3); pen([[w * x - r * u, ground - y * u], [w * x + r * u, ground - y * u]], 3); }
    blob(ctx, w * 0.8, ground - 640 * u, 56 * u, 56 * u, beat, '#fff3c4', 0);
  } else for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2 + 0.2; const c = [w / 2, ground - 300 * u]; pen([[c[0] + Math.cos(a) * 400 * u, c[1] + Math.sin(a) * 400 * u], [c[0] + Math.cos(a) * 640 * u, c[1] + Math.sin(a) * 640 * u]], 6); }
  if (place === 'sea' || place === 'field') blob(ctx, w * 0.82, ground - 650 * u, 50 * u, 50 * u, beat, '#ffd968', 5 * u);
  const floor = []; for (let i = -1; i < 13; i++) floor.push([w * i / 11, ground + 6 * u]);
  ink(ctx, floor, 8 * u, beat, place === 'night' ? '#c5ccff' : INK);
}

const POSES = {
  // left hand, right hand: elbow and hand from the shoulder
  point: (t) => [[-52, 58, -34, 112], [62, 10, 132, -46 + Math.sin(t * 4) * 8]],
  think: (t) => [[-58, 62, 6, 92], [66, 58, 30, -30 + Math.sin(t * 3) * 4]],
  cheer: (t) => [[-70, -28, -66 + Math.sin(t * 10) * 14, -116], [70, -28, 66 + Math.sin(t * 10 + 1) * 14, -116]],
};
function stickman(ctx, p, { x, y, scale, mood }, t, beat, night) {
  const s = scale * (p.child ? 0.78 : 1);
  const step = t * 8;
  const walk = mood === 'walk';
  const jump = mood === 'cheer' ? Math.abs(Math.sin(t * 5)) * 46 : 0;
  const breathe = Math.sin(t * 2.4) * 3;
  const line = night ? '#f3f1ff' : INK;
  ctx.fillStyle = `rgba(0,0,0,${0.2 - jump / 500})`;
  ctx.beginPath(); ctx.ellipse(x, y + 10 * s, (84 - jump * 0.6) * s, 13 * s, 0, 0, 7); ctx.fill();
  ctx.save();
  ctx.translate(x, y - jump * s);
  ctx.scale(s, s);
  const lean = walk ? 14 : 0;
  const [hip, neck] = [[0, -166 + breathe / 2], [lean, -300 + breathe]];
  const draw = (points, width = 15) => ink(ctx, points, width, beat, line);
  for (const side of [-1, 1]) {
    const swing = Math.sin(step + (side > 0 ? Math.PI : 0));
    const foot = walk ? [swing * 62, -4 - Math.max(0, Math.cos(step + (side > 0 ? Math.PI : 0))) * 34] : [side * 32, -4];
    const knee = walk ? [foot[0] / 2 + 20, -88] : [side * (jump ? 40 : 24), -84];
    draw([hip, knee, foot]);
    draw([foot, [foot[0] + (walk ? 24 : side * 24), foot[1]]]);
  }
  draw([hip, [lean / 2, -232], neck], 17);
  // A scarf in the colour of the shirt, so that the same person is known everywhere.
  const scarf = p.shirt === '#ffffff' ? '#ff7352' : p.shirt;
  const flow = walk ? -70 : -34;
  ink(ctx, [[neck[0] - 4, neck[1] + 6], [neck[0] + flow / 2, neck[1] + 20 + Math.sin(t * 6) * 6], [neck[0] + flow, neck[1] + 38 + Math.sin(t * 6 + 1) * 10]], 17, beat, scarf);
  const arms = walk ? [-1, 1].map((side) => { const k = Math.sin(step + (side > 0 ? 0 : Math.PI)); return [k * 34 - 6, 58, k * 66 + 12, 96]; }) : POSES[mood](t);
  const shoulder = [neck[0], neck[1] + 26];
  for (const [ex, ey, hx, hy] of arms) {
    draw([shoulder, [shoulder[0] + ex, shoulder[1] + ey], [shoulder[0] + hx, shoulder[1] + hy]]);
    blob(ctx, shoulder[0] + hx, shoulder[1] + hy, 11, 11, beat, '#fff', 7);
  }
  const head = [neck[0] + (walk ? 6 : 0), neck[1] - 72];
  if (p.long) { ctx.fillStyle = p.hair; ctx.beginPath(); ctx.ellipse(head[0] - 6, head[1] + 20, 82, 92, 0, 0, 7); ctx.fill(); }
  blob(ctx, ...head, 74, 72, beat, '#fff', 13);
  ink(ctx, [[neck[0] - 24, neck[1] + 4], [neck[0], neck[1] + 13], [neck[0] + 24, neck[1] + 4]], 18, beat, scarf);
  // hair
  if (p.long) { ctx.fillStyle = p.hair; ctx.beginPath(); ctx.moveTo(head[0] - 78, head[1] - 4); ctx.quadraticCurveTo(head[0] - 66, head[1] - 88, head[0] + 4, head[1] - 82); ctx.quadraticCurveTo(head[0] + 70, head[1] - 84, head[0] + 78, head[1] - 4); ctx.quadraticCurveTo(head[0] + 44, head[1] - 46, head[0] - 6, head[1] - 46); ctx.quadraticCurveTo(head[0] - 54, head[1] - 40, head[0] - 78, head[1] - 4); ctx.fill(); } else for (const [dx, dy] of [[-26, -26], [-4, -38], [22, -30]]) ink(ctx, [[head[0] + dx * 0.5, head[1] - 68], [head[0] + dx, head[1] - 72 + dy * 0.6]], 11, beat, night ? '#f3f1ff' : p.hair);
  const look = { point: 14, walk: 18, think: 8, cheer: 0 }[mood];
  const up = mood === 'think' ? -8 : 0;
  const shut = t % 2.9 > 2.77;
  for (const side of [-1, 1]) {
    const ex = head[0] + look + side * 25;
    if (mood === 'cheer') ink(ctx, [[ex - 12, head[1]], [ex, head[1] - 14], [ex + 12, head[1]]], 8, beat);
    else if (shut) ink(ctx, [[ex - 10, head[1] - 4], [ex + 10, head[1] - 4]], 7, beat);
    else { blob(ctx, ex, head[1] - 6 + up, 9, 14, beat, INK, 0); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(ex + 3, head[1] - 11 + up, 3.5, 0, 7); ctx.fill(); }
    ink(ctx, [[ex - 12, head[1] - 32 + (mood === 'think' ? side * -6 : 0) + up], [ex + 12, head[1] - 34 + (mood === 'think' ? side * 4 : 0) + up]], 6, beat);
  }
  const open = mood === 'cheer' ? 15 : 3 + Math.abs(Math.sin(t * 9)) * 10;
  blob(ctx, head[0] + look, head[1] + 32, 15, open, beat, '#8c2f37', 5);
  ctx.restore();
}

export function drawStick(ctx, w, h, t, part, plan) {
  const cast = castOf(plan, w, h, t, part);
  const { u, ground } = cast;
  const beat = Math.floor(t * 8) % 4 * 11.3; // the lines are drawn again eight times in a second
  ctx.save();
  const zoom = { in: 1 + 0.16 * ease(part), out: 1.16 - 0.16 * ease(part), pan: 1.12 }[plan.camera];
  ctx.translate(w / 2 + (plan.camera === 'pan' ? (0.5 - part) * 0.1 * w : 0), ground * 0.72);
  ctx.scale(zoom, zoom);
  ctx.translate(-w / 2, -ground * 0.72);
  scenery(ctx, plan, w, h, ground, u, t, beat);
  const night = plan.place === 'night';
  if (cast.hero) for (let i = 0; i < 16; i++) { // rays around the big thing
    const a = i / 16 * Math.PI * 2 + t * 0.2;
    const far = 215 + (i % 2) * 26;
    ink(ctx, [[w / 2 + Math.cos(a) * 185 * u, ground - 420 * u + Math.sin(a) * 185 * u], [w / 2 + Math.cos(a) * far * u, ground - 420 * u + Math.sin(a) * far * u]], 7 * u, beat, '#ff7352');
  }
  if (cast.finish) for (let i = 0; i < 40; i++) {
    const y = (i * 61.7 + t * (170 + (i % 5) * 34)) % (ground / u) * u;
    const x = ((i * 137.5) % (w / u)) * u + Math.sin(t * 2 + i) * 14 * u;
    const a = t * 4 + i;
    ink(ctx, [[x, y], [x + Math.cos(a) * 18 * u, y + Math.sin(a) * 18 * u]], 8 * u, beat, ['#ff7352', '#5b7bd6', '#3fae7c', '#ffb727'][i % 4]);
  }
  for (const it of cast.things) sketch(ctx, it, beat);
  stickman(ctx, plan.person, cast.person, t, beat, night);
  ctx.restore();
  const edge = ctx.createRadialGradient(w / 2, h * 0.48, Math.min(w, h) * 0.5, w / 2, h * 0.5, Math.max(w, h) * 0.72);
  edge.addColorStop(0, 'rgba(40,20,10,0)');
  edge.addColorStop(1, 'rgba(40,20,10,.34)');
  ctx.fillStyle = edge;
  ctx.fillRect(0, 0, w, h);
}
