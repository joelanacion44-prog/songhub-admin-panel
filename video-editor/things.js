// The things of the animations and the tools that every drawing style shares.
import { stamp } from './art.js';

export const INK = '#1d1a20';

// Things in a field of 100 by 100: pairs of colour and path.
export const THINGS = {
  coin: [['#e0ae33', 'M50 6a44 44 0 1 0 .1 0z'], ['#ffd968', 'M46 10a40 40 0 1 0 .1 0z'], ['#b98a1f', 'M38 28h14c18 0 18 26 0 26h-6v18h-8zM46 35v12h5c8 0 8-12 0-12z']],
  bill: [['#3fae7c', 'M4 24h92v54H4z'], ['#6ddba6', 'M10 30h80v42H10z'], ['#3fae7c', 'M50 36a15 15 0 1 0 .1 0z'], ['#f3eee9', 'M47 41h6v20h-6z']],
  bank: [['#ffa9c0', 'M20 34c18-20 56-16 62 8l10 4v16l-10 4c-3 6-6 9-10 11v13H58V80H42v10H28V76C8 66 8 46 20 34z'], ['#e07a98', 'M40 24h22v6H40zM88 48h6v12h-6z'], [INK, 'M70 42a4 4 0 1 0 .1 0z']],
  chart: [['#f3eee9', 'M4 8h92v84H4z'], ['#8fd0ff', 'M14 62h16v20H14z'], ['#ffd968', 'M36 48h16v34H36z'], ['#ff7352', 'M58 30h16v52H58z'], ['#3fae7c', 'M12 50l22-14 14 6 26-24-6-2 18-6-2 18-5-5-28 28-15-6-20 13z']],
  house: [['#f3eee9', 'M16 44h68v48H16z'], ['#ff7352', 'M50 6l46 42H4z'], ['#a8683f', 'M42 60h18v32H42z'], ['#8fd0ff', 'M22 54h14v14H22zM66 54h14v14H66z']],
  book: [['#d94e31', 'M8 18h40v68H8zM52 18h40v68H52z'], ['#fff', 'M12 14c14-4 28-2 36 6v60c-10-7-24-9-36-5zM88 14c-14-4-28-2-36 6v60c10-7 24-9 36-5z'], ['#c9c1ba', 'M18 28h22v4H18zM18 40h22v4H18zM18 52h16v4H18zM60 28h22v4H60zM60 40h22v4H60zM60 52h16v4H60z']],
  phone: [[INK, 'M26 4h48a8 8 0 0 1 8 8v76a8 8 0 0 1-8 8H26a8 8 0 0 1-8-8V12a8 8 0 0 1 8-8z'], ['#8fd0ff', 'M25 14h50v66H25z'], ['#ff7352', 'M50 60c-22-14-16-28-8-28 5 0 8 5 8 5s3-5 8-5c8 0 14 14-8 28z']],
  laptop: [['#c9c1ba', 'M14 16h72v52H14z'], ['#8fd0ff', 'M20 22h60v40H20z'], ['#f3eee9', 'M2 70h96l-6 12H8z'], ['#fff', 'M28 30h30v5H28zM28 42h44v5H28z']],
  food: [['#fff', 'M4 48h92c0 26-20 40-46 40S4 74 4 48z'], ['#ffd968', 'M14 48c4-22 24-26 36-20 14-8 32 0 36 20z'], ['#6ddba6', 'M30 34l10-8 6 10zM60 30l12-4-2 12z'], ['#ff7352', 'M48 36a7 7 0 1 0 .1 0z']],
  heart: [['#d94e31', 'M50 92C-10 52 8 10 32 10c12 0 18 12 18 12s6-12 18-12c24 0 42 42-18 82z'], ['#ff7352', 'M47 86C-6 50 10 14 32 14c12 0 18 12 18 12 2 20-3 40-3 60z']],
  clock: [[INK, 'M50 4a46 46 0 1 0 .1 0z'], ['#fff', 'M50 12a38 38 0 1 0 .1 0z'], [INK, 'M47 24h6v26l16 12-4 5-18-13z'], ['#ff7352', 'M50 45a5 5 0 1 0 .1 0z']],
  car: [['#8fd0ff', 'M28 30h36l16 22H18z'], ['#ff7352', 'M6 50h86a6 6 0 0 1 6 6v18H2V56z'], [INK, 'M24 62a13 13 0 1 0 .1 0zM76 62a13 13 0 1 0 .1 0z'], ['#c9c1ba', 'M24 69a6 6 0 1 0 .1 0zM76 69a6 6 0 1 0 .1 0z']],
  fish: [['#5fa6dd', 'M74 50l24-22v44z'], ['#8fd0ff', 'M4 50c16-32 52-34 76 0-24 34-60 32-76 0z'], ['#5fa6dd', 'M36 28l12-16 10 20zM40 48c8 0 14 6 14 6s-8 10-16 6z'], ['#fff', 'M22 38a7 7 0 1 0 .1 0z'], [INK, 'M21 42a3.500 3.500 0 1 0 .1 0z']],
  boat: [['#a8683f', 'M4 62h92L82 90H18z'], ['#d79a69', 'M4 62h92l-4 8H8z'], [INK, 'M47 8h5v54h-5z'], ['#fff', 'M55 12l32 42H55z'], ['#ffd968', 'M44 20v34H18z']],
  tree: [['#a8683f', 'M44 58h12v38H44z'], ['#3fae7c', 'M50 2c26 0 40 20 32 38 10 16-6 28-32 28S8 56 18 40C10 22 24 2 50 2z'], ['#6ddba6', 'M42 8c16 0 26 14 18 26 2 14-14 24-30 20C20 50 20 42 24 36 16 22 26 8 42 8z']],
  star: [['#e0ae33', 'M50 4l14 30 34 4-25 23 7 34-30-17-30 17 7-34L2 38l34-4z'], ['#ffd968', 'M50 4l14 30 34 4-25 23-23-1z']],
  trophy: [['#ffd968', 'M24 8h52v26c0 20-10 30-26 32-16-2-26-12-26-32z'], ['#e0ae33', 'M62 8h14v26c0 18-8 28-22 31 8-10 10-34 8-57zM45 64h10v14H45zM30 78h40v12H30z'], ['#e0ae33', 'M8 14h16v8h-8c0 12 4 18 12 20v8C12 48 8 34 8 14zM92 14H76v8h8c0 12-4 18-12 20v8c16-2 20-16 20-36z']],
  bulb: [['#ffd968', 'M50 4c22 0 34 16 34 32 0 18-14 24-16 38H32C30 60 16 54 16 36 16 20 28 4 50 4z'], ['#fff3c4', 'M44 12c-14 2-20 12-20 24h8c0-8 4-14 14-16z'], ['#8d9097', 'M34 78h32v7H34zM38 88h24v7H38z']],
  gift: [['#ff7352', 'M12 40h76v52H12z'], ['#d94e31', 'M6 28h88v14H6z'], ['#ffd968', 'M43 28h14v64H43z'], ['#ffd968', 'M50 28C30 28 20 8 34 6c10-2 16 14 16 22zM50 28c20 0 30-20 16-22-10-2-16 14-16 22z']],
  plane: [['#fff', 'M4 56l60-14L84 14c6-8 16-4 12 6L82 48l8 34-8 4-18-28-22 10-2 16-6 2-6-18-16-8z'], ['#8fd0ff', 'M64 42l20-28c6-8 16-4 12 6L82 48l8 34-8 4-18-28z']],
  note: [['#ffa9c0', 'M34 16l50-10v54H74V28l-30 6v44H34z'], ['#e07a98', 'M30 66a15 13 0 1 0 .1 0zM70 50a15 13 0 1 0 .1 0z']],
  weight: [[INK, 'M24 44h52v12H24z'], ['#5fa6dd', 'M14 24h14v52H14zM72 24h14v52H72z'], ['#8fd0ff', 'M4 34h10v32H4zM86 34h10v32H86z']],
  camera: [[INK, 'M8 28h20l8-12h28l8 12h20v56H8z'], ['#c9c1ba', 'M50 32a24 24 0 1 0 .1 0z'], ['#8fd0ff', 'M50 40a16 16 0 1 0 .1 0z'], ['#fff', 'M44 46a5 5 0 1 0 .1 0z']],
  bag: [['#5b7bd6', 'M12 32h76l6 60H6z'], ['#ffd968', 'M30 32c0-34 40-34 40 0h-7c0-22-26-22-26 0z'], ['#fff', 'M36 56h28v6H36z']],
  drop: [['#5fa6dd', 'M50 4c24 34 32 44 32 58a32 32 0 0 1-64 0C18 48 26 38 50 4z'], ['#d9f1ff', 'M34 50c-6 14 0 26 12 28-8-8-12-16-12-28z']],
  shield: [['#3fae7c', 'M50 4l38 12c2 40-10 64-38 80C22 80 10 56 12 16z'], ['#6ddba6', 'M50 4v92C22 80 10 56 12 16z'], ['#fff', 'M30 48l8-8 10 10 20-22 8 8-28 30z']],
};

const paths = new Map();
export const pathOf = (d) => {
  if (!paths.has(d)) paths.set(d, new Path2D(d));
  return paths.get(d);
};
// A thing in its field of 100 by 100: one of these, or a picture of art.js.
export function paint(ctx, name) { if (THINGS[name]) for (const [color, d] of THINGS[name]) { ctx.fillStyle = color; ctx.fill(pathOf(d)); } else stamp(ctx, name, 50, 50, 100); }
export const clamp = (n) => Math.min(1, Math.max(0, n));
export const pop = (t) => { const p = clamp(t) - 1; return Math.max(0, 1 + 2.7 * p ** 3 + 1.7 * p ** 2); }; // a little too far, then back
export const ease = (t) => { const p = clamp(t); return p * p * (3 - 2 * p); };

export function thing(ctx, name, x, y, size, turn = 0) {
  if (size <= 0) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(turn);
  ctx.scale(size / 100, size / 100);
  ctx.translate(-50, -50);
  paint(ctx, name);
  ctx.restore();
}
export const oval = (ctx, x, y, rx, ry, color) => { ctx.fillStyle = color; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, 7); ctx.fill(); };
export const box = (ctx, x, y, w, h, color, r = 0) => { ctx.fillStyle = color; ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill(); };
export function limb(ctx, points, width, color) {
  Object.assign(ctx, { strokeStyle: color, lineWidth: width, lineCap: 'round', lineJoin: 'round' });
  ctx.beginPath();
  points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.stroke();
}


// Where the things and the person of a scene are at time t; every drawing style uses the same places. u: pixels in one unit.
export function castOf(plan, w, h, t, part) {
  const u = Math.min(w, h * 0.8) / 720;
  const wide = w >= h;
  const ground = h * (wide ? 0.86 : 0.7);
  const bob = (i) => Math.sin(t * 2 + i * 1.7);
  const size = (i, big) => big * u * pop((t - 0.35 - i * 0.45) / 0.5);
  const spread = wide ? 1.5 : 1;
  const { layout } = plan;
  const cast = { u, wide, ground, finish: layout === 'finish', hero: layout === 'hero' };
  if (layout === 'hero') {
    cast.things = plan.things.map((name, i) => (i
      ? { name, x: w / 2 + (i > 1 ? 1 : -1) * 245 * u * spread, y: ground - 300 * u + bob(i) * 12 * u, size: size(i, 140), turn: bob(i - 1) * 0.1 }
      : { name, x: w / 2, y: ground - 420 * u + bob(0) * 10 * u, size: size(0, 290), turn: bob(0) * 0.05 }));
    cast.person = { x: w / 2 + (ease(part) - 0.5) * 340 * u, y: ground + 60 * u, scale: u * 0.62, mood: 'walk' };
  } else if (layout === 'side') {
    const spots = [[150, -430, 200], [235, -230, 160], [40, -600, 140]];
    cast.things = plan.things.map((name, i) => ({ name, x: w / 2 + spots[i][0] * u * spread, y: ground + spots[i][1] * u + bob(i) * 12 * u, size: size(i, spots[i][2]), turn: bob(i) * 0.08 }));
    cast.person = { x: w / 2 - 150 * u * spread - (1 - ease(t / 0.6)) * 400 * u, y: ground, scale: u, mood: t < 0.6 ? 'walk' : 'point' };
  } else {
    cast.things = plan.things.map((name, i) => {
      const a = Math.PI * (1.5 + (i - (plan.things.length - 1) / 2) * 0.27);
      return { name, x: w / 2 + Math.cos(a) * 300 * u * spread, y: ground - 330 * u + Math.sin(a) * 285 * u + bob(i) * 12 * u, size: size(i, 170), turn: bob(i) * 0.1 };
    });
    cast.person = { x: w / 2, y: ground, scale: u, mood: cast.finish ? 'cheer' : 'think' };
  }
  return cast;
}
