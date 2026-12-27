// Cinematic craft: a little theatre of cut paper. Layers stand behind each other, things hang on threads and puppets move twelve times a second.
import { shapeOf } from './art.js';
import { castOf, ease, INK, paint, pathOf, THINGS } from './things.js';

const canvasOf = (w, h) => Object.assign(document.createElement('canvas'), { width: Math.ceil(w), height: Math.ceil(h) });
const noise = (n) => { const v = Math.sin(n * 91.7) * 43758.5453; return v - Math.floor(v); };

let grain = null; // the fibres of paper, laid over everything
function paper() {
  if (grain) return grain;
  grain = canvasOf(256, 256);
  const ctx = grain.getContext('2d');
  const data = ctx.createImageData(256, 256);
  for (let i = 0; i < 65536; i++) { const v = 226 + noise(i) * 29; data.data.set([v, v, v * 0.985, 255], i * 4); }
  ctx.putImageData(data, 0, 0);
  for (let i = 0; i < 170; i++) { ctx.strokeStyle = i % 2 ? 'rgba(255,255,255,.5)' : 'rgba(110,90,70,.13)'; ctx.beginPath(); const [x, y] = [noise(i) * 256, noise(i + 400) * 256]; ctx.moveTo(x, y); ctx.lineTo(x + noise(i + 7) * 20 - 10, y + noise(i + 9) * 20 - 10); ctx.stroke(); }
  return grain;
}

// Cuts a piece: shadow below, a light cut edge, the colour, and light from the upper left.
function piece(ctx, path, color, u, lift = 1, edge = 6) {
  ctx.save();
  Object.assign(ctx, { shadowColor: 'rgba(35,18,12,.42)', shadowBlur: 16 * lift * u, shadowOffsetX: 6 * lift * u, shadowOffsetY: 10 * lift * u, lineJoin: 'round', strokeStyle: '#fffaf2', lineWidth: edge });
  if (edge) ctx.stroke(path);
  ctx.fillStyle = color;
  if (edge) ctx.shadowColor = 'transparent';
  ctx.fill(path);
  ctx.restore();
}
function hills(w, base, height, bumps, seed) {
  const p = new Path2D();
  p.moveTo(-w, base + 3000);
  p.lineTo(-w, base);
  for (let i = 0; i <= bumps * 3; i++) { const x = -w + i * w / bumps; p.quadraticCurveTo(x + w / bumps / 2, base - height * (0.5 + noise(seed + i)), x + w / bumps, base - height * 0.2 * noise(seed + i + 50)); }
  p.lineTo(w * 2, base + 3000);
  p.closePath();
  return p;
}
const rect = (x, y, w, h, r = 0) => { const p = new Path2D(); p.roundRect(x, y, w, h, r); return p; };
const disc = (x, y, r) => { const p = new Path2D(); p.arc(x, y, r, 0, 7); return p; };
function cloud(x, y, r) { const p = new Path2D(); for (const [dx, dy, k] of [[-1.2, 0.1, 0.72], [0, -0.25, 1], [1.2, 0.1, 0.75]]) { p.moveTo(x + dx * r + r * k, y + dy * r); p.arc(x + dx * r, y + dy * r, r * k, 0, 7); } p.roundRect(x - 1.8 * r, y, 3.6 * r, r * 0.8, r * 0.4); return p; }

const SKY = { room: ['#f6c9a0', '#e79a76'], city: ['#ffd9a8', '#f2a08a'], field: ['#c4e8ee', '#8fcadb'], sea: ['#cfeef2', '#8dcfe0'], night: ['#3b3f7d', '#1d2050'], plain: ['#f9dc9d', '#efb06a'] };
// The layers of a place, from far to near: [depth, draw]. Depth 0 does not move, 1 moves with the person.
const PLACES = {
  room: (w, g, u) => [
    [0.35, (c) => { for (let i = -6; i < 24; i++) piece(c, rect(i * w / 9, -2000, w / 18, g + 2000), '#eeb58c', u, 0, 0); }],
    [0.6, (c) => { piece(c, rect(w * 0.58, g - 640 * u, 250 * u, 270 * u, 6), '#fff6e6', u); piece(c, rect(w * 0.58 + 20 * u, g - 620 * u, 210 * u, 230 * u), '#9fd7e8', u, 0, 0); piece(c, disc(w * 0.58 + 165 * u, g - 560 * u, 30 * u), '#ffd968', u, 0.4, 3); piece(c, rect(w * 0.58 + 119 * u, g - 620 * u, 12 * u, 230 * u), '#fff6e6', u, 0.4, 0); piece(c, rect(w * 0.04, g - 480 * u, 220 * u, 20 * u), '#a8643c', u); ['#d9573a', '#4f73c4', '#f6e7cf', '#3d9a70'].forEach((k, i) => piece(c, rect(w * 0.04 + (18 + i * 44) * u, g - (590 + (i % 2) * 22) * u, 36 * u, (106 + (i % 2) * 22) * u), k, u, 0.5, 3)); }],
    [1, (c) => piece(c, rect(-w, g, w * 3, 3000), '#b56b43', u)],
  ],
  city: (w, g, u) => [
    [0.2, (c) => piece(c, disc(w * 0.72, g - 560 * u, 90 * u), '#fff0c2', u)],
    ...[['#e58f7d', 0.3, 420, 1], ['#b9657a', 0.5, 300, 2], ['#6d4468', 0.75, 170, 3]].map(([color, depth, tall, seed]) => [depth, (c) => {
      for (let i = -6; i < 14; i++) {
        const [x, y] = [i * w / 6 + noise(i + seed) * 24 * u, g - (tall + noise(i * 3 + seed) * 200) * u];
        piece(c, rect(x, y, w / 6.6, 3000), color, u);
        for (let k = 0; k < 10; k++) if (noise(i * 9 + k + seed) > 0.35) piece(c, rect(x + (k % 2 ? 0.58 : 0.18) * w / 6.6, y + (28 + Math.floor(k / 2) * 52) * u, 20 * u, 26 * u), '#ffe3a1', u, 0, 0);
      }
    }]),
    [1, (c) => { piece(c, rect(-w, g, w * 3, 3000), '#4b3350', u); for (let i = -5; i < 12; i++) piece(c, rect(i * w / 4, g + 100 * u, w / 8, 14 * u), '#ffd968', u, 0.2, 2); }],
  ],
  field: (w, g, u) => [
    [0.15, (c) => { piece(c, disc(w * 0.78, g - 600 * u, 70 * u), '#ffd968', u); }],
    [0.25, (c) => { piece(c, cloud(w * 0.2, g - 640 * u, 52 * u), '#fffaf2', u, 1.4); piece(c, cloud(w * 0.86, g - 470 * u, 38 * u), '#fffaf2', u, 1.4); }],
    [0.4, (c) => piece(c, hills(w, g - 90 * u, 260 * u, 2, 3), '#7fc4a4', u)],
    [0.6, (c) => piece(c, hills(w, g - 40 * u, 170 * u, 3, 11), '#57a97f', u)],
    [0.8, (c) => { for (const [x, k] of [[0.05, 1], [0.95, 0.85]]) { piece(c, rect(w * x - 12 * u, g - 150 * u * k, 24 * u, 160 * u), '#8d5534', u); for (const [dy, r, color] of [[150, 86, '#2f8a62'], [215, 70, '#43a679'], [270, 50, '#66c394']]) piece(c, disc(w * x, g - dy * u * k, r * u * k), color, u); } }],
    [1, (c) => piece(c, hills(w, g + 14 * u, 34 * u, 7, 21), '#3d9468', u)],
  ],
  sea: (w, g, u) => [
    [0.15, (c) => piece(c, disc(w * 0.78, g - 600 * u, 74 * u), '#ffcf5c', u)],
    [0.25, (c) => { piece(c, cloud(w * 0.22, g - 610 * u, 50 * u), '#fffaf2', u, 1.4); piece(c, cloud(w * 0.9, g - 440 * u, 34 * u), '#fffaf2', u, 1.4); }],
    [0.4, (c) => piece(c, hills(w, g - 200 * u, 46 * u, 7, 5), '#5cb3cf', u)],
    [0.55, (c) => piece(c, hills(w, g - 130 * u, 46 * u, 6, 9), '#3b93b8', u)],
    [0.75, (c) => piece(c, hills(w, g - 60 * u, 46 * u, 7, 13), '#2b789f', u)],
    [1, (c) => piece(c, hills(w, g + 14 * u, 26 * u, 4, 17), '#efcf94', u)],
  ],
  night: (w, g, u) => [
    [0.1, (c) => { for (let i = 0; i < 34; i++) piece(c, disc(noise(i) * w * 1.4 - w * 0.2, g - (260 + noise(i + 90) * 700) * u, (3 + noise(i + 30) * 5) * u), '#ffeebb', u, 0.3, 0); }],
    [0.2, (c) => { piece(c, disc(w * 0.76, g - 610 * u, 80 * u), '#fff0bd', u, 1.6); piece(c, disc(w * 0.76 - 26 * u, g - 626 * u, 16 * u), '#ecd792', u, 0.2, 0); piece(c, disc(w * 0.76 + 26 * u, g - 590 * u, 22 * u), '#ecd792', u, 0.2, 0); }],
    [0.4, (c) => piece(c, hills(w, g - 90 * u, 260 * u, 2, 31), '#4a4f98', u)],
    [0.7, (c) => piece(c, hills(w, g - 30 * u, 150 * u, 3, 37), '#343979', u)],
    [1, (c) => piece(c, hills(w, g + 14 * u, 30 * u, 6, 41), '#25295c', u)],
  ],
  plain: (w, g, u) => [
    [0.3, (c) => { for (let i = 0; i < 18; i++) { const p = new Path2D(); const a = i * Math.PI / 9; p.moveTo(w / 2, g - 300 * u); p.arc(w / 2, g - 300 * u, 3000, a, a + Math.PI / 18); p.closePath(); piece(c, p, '#f3b565', u, 0.6, 0); } }],
    [1, (c) => piece(c, hills(w, g + 14 * u, 24 * u, 5, 51), '#d9764a', u)],
  ],
};

let kept = { key: '' }; // the layers and things of the scene that is being drawn
function layersOf(plan, w, h, u, ground) {
  const key = `${plan.place} ${w} ${h}`;
  if (kept.key === key) return kept;
  const [mx, my] = [w * 0.16, h * 0.12];
  const layers = PLACES[plan.place](w, ground, u).map(([depth, draw]) => {
    const layer = canvasOf(w + 2 * mx, h + 2 * my);
    const ctx = layer.getContext('2d');
    ctx.translate(mx, my);
    draw(ctx);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = 'source-atop'; // paper only where something was cut
    ctx.globalAlpha = 0.16;
    ctx.fillStyle = 'rgba(60,30,10,1)';
    const shade = ctx.createLinearGradient(0, 0, layer.width, layer.height);
    shade.addColorStop(0, 'rgba(255,240,210,1)');
    shade.addColorStop(1, 'rgba(60,20,30,1)');
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, layer.width, layer.height);
    return [depth, layer];
  });
  kept = { key, layers, mx, my, sprites: new Map() };
  return kept;
}
// A border around a picture, by drawing its shape a little to every side.
export function around(ctx, shape, wide) { if (shape) for (let i = 0; i < 16; i++) ctx.drawImage(shape, Math.cos(i * Math.PI / 8) * wide, Math.sin(i * Math.PI / 8) * wide, 100, 100); }
function spriteOf(name) {
  if (kept.sprites.has(name)) return kept.sprites.get(name);
  const sprite = canvasOf(420, 420);
  const ctx = sprite.getContext('2d');
  ctx.translate(60, 60);
  ctx.scale(3, 3);
  Object.assign(ctx, { lineJoin: 'round', strokeStyle: '#fffaf2', lineWidth: 9, shadowColor: 'rgba(35,18,12,.45)', shadowBlur: 22, shadowOffsetX: 10, shadowOffsetY: 16 });
  if (THINGS[name]) {
    const all = new Path2D();
    for (const [, d] of THINGS[name]) all.addPath(pathOf(d));
    ctx.stroke(all);
  } else around(ctx, shapeOf(name, '#fffaf2'), 5);
  Object.assign(ctx, { shadowBlur: 7, shadowOffsetX: 2, shadowOffsetY: 5, shadowColor: 'rgba(35,18,12,.36)' });
  paint(ctx, name);
  kept.sprites.set(name, sprite);
  return sprite;
}

// A puppet: every part is a piece of card that turns around a pin.
function puppet(ctx, p, { x, y, scale, mood }, t) {
  const s = scale * (p.child ? 0.78 : 1);
  const swing = mood === 'walk' ? Math.sin(t * 8) : 0;
  const jump = mood === 'cheer' ? Math.abs(Math.sin(t * 5)) * 34 : 0;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.fillStyle = 'rgba(30,12,8,.3)';
  ctx.beginPath(); ctx.ellipse(8, 8, 92 - jump, 14, 0, 0, 7); ctx.fill();
  ctx.translate(0, -jump);
  const card = (path, color, lift = 0.7) => piece(ctx, path, color, s, lift, 5);
  const part = (px, py, turn, draw) => { ctx.save(); ctx.translate(px, py); ctx.rotate(turn); draw(); ctx.restore(); };
  const pin = () => { ctx.fillStyle = '#d6a23c'; ctx.beginPath(); ctx.arc(0, 0, 5, 0, 7); ctx.fill(); };
  for (const side of [-1, 1]) part(side * 26, -152, side * swing * 0.5 - (jump ? side * 0.16 : 0), () => { card(rect(-20, -14, 40, 150, 16), side < 0 ? '#33466f' : '#3e5483'); card(rect(-20, 122, 58, 28, 12), '#3a2430'); pin(); });
  if (p.long) card(rect(-74, -440, 148, 210, 60), p.hair);
  const [upper, lower] = { // turns of the arms at the shoulder and the elbow, left and right
    cheer: [[2.5 + Math.sin(t * 10) * 0.12, -2.5 - Math.sin(t * 10) * 0.12], [0.35, -0.35]],
    point: [[0.35, -1.62 + Math.sin(t * 4) * 0.05], [-0.5, -0.42]],
    think: [[0.5, -0.62], [-1.5, -2.05]],
    walk: [[0.15 - swing * 0.6, -0.15 + swing * 0.6], [-0.4, -0.4]],
  }[mood];
  const arm = (i) => part(i ? 58 : -58, -284, upper[i], () => {
    part(0, 82, lower[i], () => { card(rect(-14, -10, 28, 78, 14), p.skin); card(disc(0, 74, 18), p.skin, 0.4); });
    card(rect(-19, -16, 38, 112, 19), p.shirt); pin();
  });
  arm(0);
  const body = new Path2D();
  body.moveTo(-50, -318); body.lineTo(50, -318); body.quadraticCurveTo(72, -310, 70, -280); body.lineTo(60, -134); body.quadraticCurveTo(0, -122, -60, -134); body.lineTo(-70, -280); body.quadraticCurveTo(-72, -310, -50, -318);
  card(body, p.shirt);
  card(rect(-26, -262, 52, 40, 6), 'rgba(255,255,255,.35)', 0.2);
  if (mood !== 'think') arm(1);
  part(0, -322, Math.sin(t * 2.4) * 0.04 + (mood === 'think' ? 0.09 : 0), () => {
    card(rect(-18, -22, 36, 40, 8), p.skin);
    const face = new Path2D(); face.ellipse(0, -76, 66, 70, 0, 0, 7);
    card(face, p.skin);
    const hair = new Path2D(); hair.moveTo(-70, -72); hair.bezierCurveTo(-84, -172, 84, -178, 70, -72); hair.bezierCurveTo(54, -112, 16, -124, -22, -122); hair.bezierCurveTo(-48, -116, -62, -100, -70, -72);
    card(hair, p.hair, 0.5);
    const shut = t % 3.1 > 2.95;
    for (const side of [-1, 1]) {
      const eye = new Path2D(); eye.ellipse(side * 25 + 3, -72, 14, shut ? 2 : 16, 0, 0, 7);
      piece(ctx, eye, '#fffaf2', s, 0.25, 0);
      if (!shut) { ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(side * 25 + (mood === 'point' ? 8 : 5), mood === 'think' ? -78 : -71, 8, 0, 7); ctx.fill(); }
      piece(ctx, disc(side * 42, -46, 11), '#ee8f78', s, 0, 0);
    }
    const open = mood === 'cheer' ? 14 : 3 + Math.abs(Math.sin(t * 9)) * 9;
    const mouth = new Path2D(); mouth.ellipse(3, -36, 17, open, 0, 0, 7);
    piece(ctx, mouth, '#7c2b2f', s, 0.2, 0);
  });
  if (mood === 'think') arm(1); // the hand is in front of the chin
  ctx.restore();
}

export function drawCraft(ctx, w, h, time, part, plan) {
  const t = Math.floor(time * 12 + 0.001) / 12; // stop motion
  const cast = castOf(plan, w, h, t, part);
  const { u, ground } = cast;
  const { layers, mx, my } = layersOf(plan, w, h, u, ground);
  const sky = ctx.createLinearGradient(0, 0, 0, ground);
  sky.addColorStop(0, SKY[plan.place][1]);
  sky.addColorStop(1, SKY[plan.place][0]);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);
  // The camera goes past the layers: near ones move and grow more than far ones.
  const zoom = { in: 0.14 * ease(part), out: 0.14 - 0.14 * ease(part), pan: 0.08 }[plan.camera];
  const slide = plan.camera === 'pan' ? (0.5 - ease(part)) * 0.14 * w : Math.sin(time * 0.5) * 0.012 * w;
  const at = (depth, draw) => {
    ctx.save();
    ctx.translate(w / 2 + slide * depth, ground * 0.8);
    ctx.scale(1 + zoom * depth, 1 + zoom * depth);
    ctx.translate(-w / 2, -ground * 0.8);
    draw();
    ctx.restore();
  };
  for (const [depth, layer] of layers) at(depth, () => ctx.drawImage(layer, -mx, -my));
  at(0.9, () => {
    if (cast.hero && cast.things[0]?.size > 0) piece(ctx, disc(w / 2, ground - 420 * u, 205 * u * Math.min(1, t / 0.4)), '#fff3dc', u, 1.4);
    for (const { name, x, y, size, turn } of cast.things) {
      if (size <= 0) continue;
      Object.assign(ctx, { strokeStyle: 'rgba(255,250,242,.8)', lineWidth: 2.5 * u });
      ctx.beginPath(); ctx.moveTo(x + turn * 60 * u, -h); ctx.lineTo(x, y - size * 0.4); ctx.stroke();
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(turn);
      ctx.drawImage(spriteOf(name), -size * 0.7, -size * 0.7, size * 1.4, size * 1.4);
      ctx.restore();
    }
  });
  at(1, () => puppet(ctx, plan.person, cast.person, t));
  if (cast.finish) at(1.2, () => {
    for (let i = 0; i < 34; i++) {
      ctx.save();
      ctx.translate(((i * 137.5) % (w / u)) * u + Math.sin(t * 2 + i) * 16 * u, (i * 61.7 + t * (150 + (i % 5) * 34)) % (h * 0.8 / u) * u);
      ctx.rotate(t * 3 + i);
      piece(ctx, rect(-10 * u, -6 * u, 20 * u, 12 * u), ['#e2583a', '#fff6e6', '#4f73c4', '#3d9a70', '#ffcf5c'][i % 5], u, 0.4, 0);
      ctx.restore();
    }
  });
  // Paper over all of it, a warm lamp at the upper left and dark corners.
  ctx.save();
  ctx.globalCompositeOperation = 'multiply';
  ctx.fillStyle = ctx.createPattern(paper(), 'repeat');
  ctx.fillRect(0, 0, w, h);
  const lamp = ctx.createRadialGradient(w * 0.36, h * 0.3, Math.min(w, h) * 0.3, w * 0.5, h * 0.46, Math.max(w, h) * 0.75);
  lamp.addColorStop(0, '#fff');
  lamp.addColorStop(1, plan.place === 'night' ? '#6a68a8' : '#a8776c');
  ctx.fillStyle = lamp;
  ctx.fillRect(0, 0, w, h);
  ctx.restore();
}
