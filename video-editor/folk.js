// The people of the drawn scenes: who they are is shown by their clothes, what they do by their arms, legs and face.
import { stamp } from './art.js';
import { box, limb, oval } from './things.js';

const { abs, cos, hypot, max, min, sin, PI } = Math;
const SKIN = ['#d79a6c', '#c5824f', '#e6b184', '#b8733f'];
const SHADE = ['#c4855a', '#b27141', '#d59d70', '#a56234'];
const TOPS = ['#ff7a59', '#4f7fe0', '#36ab7c', '#f2b632', '#a06ee0', '#ee6a93'];
const GREY = '#d5d3dc';
const LOOK = { // hair, clothes and what else somebody wears; tall: compared with a grown-up
  man: { hair: 'short' }, woman: { hair: 'long' }, boy: { hair: 'short', tall: 0.74, cap: true }, girl: { hair: 'tails', tall: 0.74, skirt: true },
  grandfather: { hair: 'bald', grey: true, glasses: true, tall: 0.95 }, grandmother: { hair: 'bun', grey: true, glasses: true, skirt: true, tall: 0.92 },
  farmer: { hair: 'short', hat: 'straw', check: true }, cook: { hair: 'short', hat: 'cook', apron: true, top: '#ffffff' }, teacher: { hair: 'long', glasses: true, collar: true, skirt: true },
  student: { hair: 'short', tall: 0.84, top: '#ffffff', legs: '#2f4a86', collar: true, straps: true }, doctor: { hair: 'long', coat: true, top: '#7cc7d9' }, worker: { hair: 'short', hat: 'hard', vest: true, top: '#5a6b8f' },
};
export function dress(who, seed, female) {
  const look = LOOK[who] || LOOK.man;
  const n = seed % SKIN.length;
  const hair = who === 'man' || who === 'woman' || !female ? look.hair : { farmer: 'long', cook: 'bun', worker: 'long', student: 'long' }[who] || look.hair;
  return { who, ...look, hair, skin: SKIN[n], shade: SHADE[n], ink: look.grey ? GREY : ['#2a1f2b', '#3d271f'][seed % 2], top: look.top || TOPS[(seed >>> 3) % TOPS.length], legs: look.legs || ['#34405f', '#5b4636', '#3d5a80'][(seed >>> 5) % 3], tall: look.tall || 1 };
}

// The elbow between a shoulder and a hand: it hangs down, and points outwards when the hand is up.
function bend(ax, ay, bx, by, long, side) {
  const d = min(hypot(bx - ax, by - ay), long * 2 - 1) || 1;
  const h = Math.sqrt(max(0, long * long - (d * d) / 4));
  const [mx, my, nx, ny] = [(ax + bx) / 2, (ay + by) / 2, (h * (by - ay)) / d, (h * (bx - ax)) / d];
  const both = [[mx + nx, my - ny], [mx - nx, my + ny]];
  const worth = ([x, y]) => (by < -360 ? x * side : y + x * side * 0.5);
  return worth(both[0]) > worth(both[1]) ? both[0] : both[1];
}
const POSES = { // the hands, and what the face does
  talk: (t) => ({ r: [104 + sin(t * 3.1) * 14, -252 + sin(t * 4.2) * 20], l: [-92 + sin(t * 2.3) * 8, -214 + sin(t * 3.4 + 1) * 14] }),
  point: (t) => ({ r: [150 + sin(t * 4) * 5, -338 + sin(t * 4) * 6], l: [-84, -184] }),
  think: (t) => ({ r: [36, -326 + sin(t * 2) * 2], l: [34, -214], face: 'think' }),
  hold: (t) => ({ r: [112, -330 + sin(t * 2.2) * 6], l: [-84, -186] }),
  work: (t) => ({ r: [66 + sin(t * 7) * 20, -216 + cos(t * 7) * 10], l: [-54 + sin(t * 3) * 6, -210] }),
  cheer: (t) => ({ r: [104, -440 + sin(t * 9) * 12], l: [-104, -440 + cos(t * 9) * 12], face: 'glad' }),
  sad: () => ({ r: [66, -150], l: [-66, -150], face: 'sad' }),
  surprised: () => ({ r: [64, -352], l: [-64, -352], face: 'wow' }),
  listen: (t) => ({ r: [70, -170 + sin(t * 2) * 3], l: [-70, -170 + sin(t * 2) * 3], face: 'smile' }),
};

function hairBehind(ctx, p) {
  if (p.hair === 'long') { box(ctx, -72, -458, 144, 184, p.ink, 62); }
  if (p.hair === 'tails') for (const s of [-1, 1]) { oval(ctx, s * 78, -392, 25, 46, p.ink); oval(ctx, s * 64, -424, 10, 10, '#ff6f91'); }
  if (p.hair === 'bun') oval(ctx, 0, -478, 32, 28, p.ink);
}
function hairFront(ctx, p) {
  ctx.fillStyle = p.ink;
  ctx.beginPath();
  if (p.hair === 'bald') { for (const s of [-1, 1]) oval(ctx, s * 58, -392, 13, 27, p.ink); return; }
  ctx.moveTo(-66, -388);
  ctx.bezierCurveTo(-80, -484, 80, -488, 66, -388);
  if (p.hair === 'short') { ctx.bezierCurveTo(58, -420, 44, -432, 20, -430); ctx.bezierCurveTo(-8, -426, -30, -440, -44, -428); ctx.bezierCurveTo(-56, -418, -60, -404, -66, -388); } else { ctx.bezierCurveTo(56, -424, 30, -444, 4, -446); ctx.bezierCurveTo(-24, -440, -56, -424, -66, -388); }
  ctx.fill();
}
function face(ctx, p, t, mood, talks) {
  oval(ctx, 0, -388, 61, 64, p.skin);
  for (const s of [-1, 1]) { oval(ctx, s * 60, -382, 11, 15, p.skin); oval(ctx, s * 60, -381, 5, 8, p.shade); }
  hairFront(ctx, p);
  const blink = t % 3.3 > 3.18 && mood !== 'wow';
  const [lx, ly] = { think: [5, -5], sad: [0, 4] }[mood] || [sin(t * 0.7) * 2.5, 0];
  for (const s of [-1, 1]) {
    const x = s * 23;
    if (blink || mood === 'glad') { ctx.beginPath(); ctx.arc(x, -382, 9, mood === 'glad' ? PI * 1.1 : 0.1 * PI, mood === 'glad' ? PI * 1.9 : 0.9 * PI); Object.assign(ctx, { strokeStyle: '#1d1a20', lineWidth: 5, lineCap: 'round' }); ctx.stroke(); } else {
      const big = mood === 'wow' ? 1.35 : 1;
      if (mood === 'wow') oval(ctx, x, -386, 14, 16, '#fff');
      oval(ctx, x + lx, -386 + ly, 8 * (mood === 'wow' ? 0.8 : big), 10.5 * (mood === 'wow' ? 0.8 : big), '#1d1a20');
      oval(ctx, x + lx + 3, -390 + ly, 2.8, 3.2, '#fff');
    }
    const lift = { wow: -9, sad: 0, think: s > 0 ? -7 : 2, glad: -4 }[mood] || sin(t * 1.7) * 1.5;
    const slope = mood === 'sad' ? s * 7 : mood === 'angry' ? -s * 7 : 0;
    limb(ctx, [[x - 12, -411 + lift + (s < 0 ? slope : -slope) * -0.9], [x + 12, -411 + lift + (s < 0 ? slope : -slope) * 0.9]], 5.500, p.grey ? '#b9b6c4' : p.ink);
    oval(ctx, s * 38, -362, 11, 7, 'rgba(235,90,80,.28)');
  }
  limb(ctx, [[-2, -374], [4, -368], [-2, -366]], 3.5, p.shade);
  if (p.glasses) { Object.assign(ctx, { strokeStyle: '#3a3340', lineWidth: 4 }); for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(s * 23, -386, 18, 0, 7); ctx.stroke(); } limb(ctx, [[-5, -388], [5, -388]], 4, '#3a3340'); }
  const open = talks ? abs(sin(t * 8.500) * 0.7 + sin(t * 13.1) * 0.3) : 0;
  Object.assign(ctx, { strokeStyle: '#7a2c2c', lineWidth: 5, lineCap: 'round' });
  if (mood === 'wow') oval(ctx, 0, -347, 11, 15, '#6b1f24');
  else if (mood === 'sad') { ctx.beginPath(); ctx.arc(0, -336, 14, PI * 1.2, PI * 1.8); ctx.stroke(); const drop = (t * 0.6) % 1; oval(ctx, 26, -372 + drop * 40, 5, 8, `rgba(110,190,255,${1 - drop})`); } else if (mood === 'glad' || open > 0.25) {
    const h = mood === 'glad' ? 22 : 8 + open * 13;
    ctx.fillStyle = '#6b1f24';
    ctx.beginPath(); ctx.moveTo(-18, -356); ctx.quadraticCurveTo(0, -352, 18, -356); ctx.quadraticCurveTo(13, -356 + h * 1.35, 0, -355 + h * 1.35); ctx.quadraticCurveTo(-13, -356 + h * 1.35, -18, -356); ctx.fill();
    ctx.save(); ctx.clip(); box(ctx, -20, -360, 40, 9, '#fff'); oval(ctx, 0, -352 + h * 1.2, 10, 7, '#e0605f'); ctx.restore();
  } else { ctx.beginPath(); ctx.arc(0, -364, 16, PI * 0.2, PI * 0.8); ctx.stroke(); }
  if (p.who === 'grandfather') for (const s of [-1, 1]) oval(ctx, s * 11, -359, 13, 5.500, p.ink);
}
function hats(ctx, p) {
  if (p.hat === 'straw') {
    oval(ctx, 0, -432, 104, 19, '#c99a4a');
    ctx.fillStyle = '#e8c06c'; ctx.beginPath(); ctx.moveTo(-100, -434); ctx.quadraticCurveTo(-30, -480, 0, -506); ctx.quadraticCurveTo(30, -480, 100, -434); ctx.quadraticCurveTo(0, -416, -100, -434); ctx.fill();
    Object.assign(ctx, { strokeStyle: 'rgba(160,110,40,.45)', lineWidth: 3 }); for (const k of [-0.6, -0.2, 0.2, 0.6]) { ctx.beginPath(); ctx.moveTo(0, -502); ctx.lineTo(k * 130, -428); ctx.stroke(); }
  } else if (p.hat === 'cook') { for (const [x, y, r] of [[-30, -492, 32], [30, -492, 32], [0, -506, 38]]) oval(ctx, x, y, r, r, '#fff'); box(ctx, -48, -480, 96, 44, '#f3f1f6', 8); box(ctx, -48, -446, 96, 10, '#dcd8e4', 4); } else if (p.hat === 'hard') {
    ctx.fillStyle = '#ffc531'; ctx.beginPath(); ctx.arc(0, -430, 66, PI, 0); ctx.fill(); box(ctx, -80, -436, 160, 15, '#f0ae12', 8); box(ctx, -9, -498, 18, 62, '#ffdc75', 8);
  } else if (p.cap) { ctx.fillStyle = '#e2574c'; ctx.beginPath(); ctx.arc(0, -424, 66, PI, 0); ctx.fill(); box(ctx, 10, -432, 92, 14, '#c8453b', 7); oval(ctx, 0, -490, 7, 5, '#c8453b'); }
}

// x, y: between the feet. act: a name from POSES, or walk. holds: a picture in the raised hand. half: behind a table, so without legs.
export function folk(ctx, p, { x, y, scale = 1, flip = false, act = 'talk', holds = '', talks = true, half = false, grow = 1 }, t) {
  const s = scale * p.tall;
  const walk = act === 'walk';
  const beat = t * 7.2;
  const hop = act === 'cheer' ? abs(sin(t * 5.2)) * 34 : walk ? abs(sin(beat)) * 9 : 0;
  const breath = sin(t * 2.3) * 2.2;
  const pose = walk ? { r: [48 + sin(beat) * 52, -178 - abs(sin(beat)) * 12], l: [-48 - sin(beat) * 52, -178 - abs(sin(beat)) * 12] } : (POSES[act] || POSES.talk)(t);
  const mood = pose.face || 'smile';
  if (!half) { ctx.fillStyle = 'rgba(20,15,40,.2)'; ctx.beginPath(); ctx.ellipse(x, y + 4, 84 * s * (1 - hop / 120), 13 * s, 0, 0, 7); ctx.fill(); }
  ctx.save();
  ctx.translate(x, y);
  ctx.scale((flip ? -1 : 1) * s, s * grow);
  ctx.translate(0, -hop);
  if (!half) for (const [side, tone] of [[-1, 0.12], [1, 0]]) {
    const swing = walk ? sin(beat + (side > 0 ? 0 : PI)) : 0;
    const lift = walk ? max(0, cos(beat + (side > 0 ? 0 : PI))) : 0;
    const foot = [side * 25 + swing * 56, -14 - lift * 30 + (act === 'cheer' ? abs(sin(t * 5.2)) * 10 : 0)];
    const hip = [side * 21, -172];
    const knee = [(hip[0] + foot[0]) / 2 + lift * 22 + (walk ? 6 : side * 2), (hip[1] + foot[1]) / 2 - lift * 8];
    limb(ctx, [hip, knee, foot], p.skirt ? 24 : 36, p.skirt ? p.skin : p.legs);
    if (tone) limb(ctx, [hip, knee, foot], p.skirt ? 24 : 36, `rgba(0,0,0,${tone})`);
    ctx.fillStyle = '#2a2430'; ctx.beginPath(); ctx.roundRect(foot[0] - 18, foot[1] - 6, 52, 21, [12, 16, 6, 6]); ctx.fill();
  }
  ctx.translate(0, breath * 0.5);
  if (p.straps) box(ctx, -66, -322, 132, 128, '#e2574c', 26);
  hairBehind(ctx, p);
  const arm = (side, [hx, hy], over) => {
    const from = [side * 47, -300];
    const elbow = bend(from[0], from[1], hx, hy, 78, side);
    const cloth = p.coat ? '#ffffff' : p.top;
    limb(ctx, [from, elbow], 31, cloth);
    if (!over) limb(ctx, [from, elbow], 31, 'rgba(0,0,0,.1)');
    const wrist = [elbow[0] + (hx - elbow[0]) * 0.55, elbow[1] + (hy - elbow[1]) * 0.55];
    if (p.coat) limb(ctx, [elbow, wrist], 29, '#f4f4f8');
    limb(ctx, [p.coat ? wrist : elbow, [hx, hy]], 23, p.skin);
    oval(ctx, hx, hy, 17, 17, p.skin);
  };
  const crossed = act === 'think' || act === 'work';
  if (!crossed) arm(-1, pose.l, false);
  if (p.skirt) { ctx.fillStyle = p.who === 'teacher' ? '#3d4a75' : p.top; ctx.beginPath(); ctx.moveTo(-44, -206); ctx.lineTo(44, -206); ctx.quadraticCurveTo(70, -140, 74 + sin(t * 3) * 3, -96); ctx.quadraticCurveTo(0, -80, -74 + sin(t * 3) * 3, -96); ctx.quadraticCurveTo(-70, -140, -44, -206); ctx.fill(); }
  // The body: broad at the shoulders.
  const torso = new Path2D();
  torso.moveTo(-40, -326); torso.quadraticCurveTo(-64, -322, -62, -286); torso.lineTo(-50, -170); torso.quadraticCurveTo(0, -156, 50, -170); torso.lineTo(62, -286); torso.quadraticCurveTo(64, -322, 40, -326); torso.closePath();
  box(ctx, -16, -350, 32, 40, p.shade, 10);
  ctx.fillStyle = p.top; ctx.fill(torso);
  ctx.save();
  ctx.clip(torso);
  if (p.check) { ctx.fillStyle = 'rgba(255,255,255,.3)'; for (let i = -4; i < 5; i++) { ctx.fillRect(i * 28 - 4, -330, 9, 180); ctx.fillRect(-70, -200 + i * 28, 140, 9); } }
  if (p.coat) { box(ctx, -70, -330, 52, 180, '#fff'); box(ctx, 18, -330, 52, 180, '#fff'); }
  if (p.vest) { box(ctx, -70, -330, 54, 180, '#ff8a3c'); box(ctx, 16, -330, 54, 180, '#ff8a3c'); box(ctx, -70, -250, 140, 14, '#ffe27a'); }
  if (p.apron) { box(ctx, -40, -286, 80, 140, '#ff7a59', 12); box(ctx, -18, -236, 36, 30, '#ffe3d8', 6); }
  ctx.fillStyle = 'rgba(20,10,50,.1)'; ctx.fillRect(20, -330, 50, 180);
  ctx.restore();
  if (p.collar) { ctx.fillStyle = '#fff'; for (const side of [-1, 1]) { ctx.beginPath(); ctx.moveTo(0, -308); ctx.lineTo(side * 34, -330); ctx.lineTo(side * 26, -296); ctx.fill(); } }
  if (p.straps) for (const side of [-1, 1]) box(ctx, side * 34 - 7, -326, 14, 100, '#e2574c', 6);
  if (p.coat) { Object.assign(ctx, { strokeStyle: '#3b4a66', lineWidth: 5 }); ctx.beginPath(); ctx.arc(0, -316, 26, 0.1 * PI, 0.9 * PI); ctx.stroke(); limb(ctx, [[22, -304], [24, -262]], 5, '#3b4a66'); oval(ctx, 24, -258, 8, 8, '#9fb0c9'); }
  ctx.save();
  ctx.translate(0, -330);
  ctx.rotate(mood === 'sad' ? 0.1 : mood === 'think' ? 0.07 : sin(t * 1.9) * 0.035);
  ctx.translate(0, 330 + (mood === 'sad' ? 8 : 0));
  face(ctx, p, t, mood, talks && !['think', 'wow', 'sad', 'glad'].includes(mood));
  hats(ctx, p);
  ctx.restore();
  if (crossed) arm(-1, pose.l, true);
  if (holds) stamp(ctx, holds, pose.r[0] + 4, pose.r[1] - 84, 178, sin(t * 2.2) * 0.05, flip);
  arm(1, pose.r, true);
  ctx.restore();
}
