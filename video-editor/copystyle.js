// "Copy style": reads another video shot by shot and edits yours the same way. It takes the rhythm, the camera, the joins, the colour and the look
// of the words; the pictures and the sound of that video are not used.
import { freshTrack } from './music.js';
import { change, lookOf as numbersOf, meanLook } from './mimic.js';
import { readableStyle, soundOf } from './plan.js';
import { MOST_STYLES } from './style-merge.js';
import { palettes, CATALOG } from './styles.js';
import { lengthOf, splitAt, startOf, totalOf } from './timeline.js';
import { matchTo } from './tone.js';

const MOST = 80; // shots that are read one by one
const mean = (list) => list.reduce((n, v) => n + v, 0) / Math.max(1, list.length);
const middleOf = (list) => [...list].sort((a, b) => a - b)[list.length >> 1] ?? 0;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const PARTS = [['cuts', 'Bilis ng cut'], ['moves', 'Galaw ng camera'], ['joins', 'Transition'], ['look', 'Kulay'], ['words', 'Estilo ng captions'], ['music', 'Musika'], ['effects', 'Effects'], ['sounds', 'Sound effects']];
export const MOVE_NAMES = { still: 'walang galaw', in: 'palapit', out: 'palayo', left: 'pakaliwa', right: 'pakanan', up: 'pataas', down: 'pababa', shake: 'yugyog', punch: 'biglang zoom' };

/* ---------- reading ---------- */

const greyOf = ({ data, width, height }) => { const grey = new Float32Array(width * height); for (let i = 0; i < grey.length; i++) grey[i] = data[i * 4] * 0.3 + data[i * 4 + 1] * 0.59 + data[i * 4 + 2] * 0.11; return { grey, width, height }; };
const apart = (a, b) => { let n = 0; for (let i = 0; i < a.length; i += 4) n += Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]); return n / a.length / 0.75; };
const between = (a, b, p) => Float32Array.from(a, (v, i) => v + (b[i] - v) * p);
// How much bigger things are in b than in a: 1.1 is ten percent closer. The light of both is made equal first.
export function growth(a, b) {
  const { width: w, height: h } = a;
  const lift = mean(b.grey) - mean(a.grey);
  const miss = (scale) => {
    let [n, sum] = [0, 0];
    for (let y = Math.round(h * 0.15); y < h * 0.85; y++) for (let x = Math.round(w * 0.15); x < w * 0.85; x++) {
      const [u, v] = [w / 2 + (x - w / 2) / scale, h / 2 + (y - h / 2) / scale];
      if (u < 0 || v < 0 || u >= w - 1 || v >= h - 1) continue;
      const [iu, iv] = [Math.floor(u), Math.floor(v)];
      const [fu, fv, k] = [u - iu, v - iv, iv * w + iu];
      const seen = (a.grey[k] * (1 - fu) + a.grey[k + 1] * fu) * (1 - fv) + (a.grey[k + w] * (1 - fu) + a.grey[k + w + 1] * fu) * fv;
      sum += Math.min(60, Math.abs(seen + lift - b.grey[y * w + x]));
      n++;
    }
    return n > 50 ? sum / n : 99;
  };
  const still = miss(1);
  let best = [1, still];
  for (let s = 0.72; s < 1.4; s += 0.02) { const m = miss(s); if (m < best[1]) best = [s, m]; }
  return best[1] < still * 0.82 && still > 1.2 ? best[0] : 1;
}
// Where everything in a went in b, in widths, by trying every way: first on small pictures, then around the best one. sure: how much better it fits than standing still.
const smaller = ({ grey, width, height }) => { const [w, h] = [width >> 1, height >> 1]; const out = new Float32Array(w * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * 2 * width + x * 2; out[y * w + x] = (grey[i] + grey[i + 1] + grey[i + width] + grey[i + width + 1]) / 4; } return { grey: out, width: w, height: h }; };
export function shiftOf(a, b) {
  const missAt = (p, q) => {
    const { width: w, height: h } = p;
    const lift = mean(q.grey) - mean(p.grey);
    return (dx, dy) => {
      let [n, sum] = [0, 0];
      for (let y = Math.max(0, dy); y < Math.min(h, h + dy); y++) for (let x = Math.max(0, dx); x < Math.min(w, w + dx); x++) { sum += Math.min(60, Math.abs(p.grey[(y - dy) * w + x - dx] + lift - q.grey[y * w + x])); n++; }
      return sum / Math.max(1, n);
    };
  };
  const search = (miss, cx, cy, rx, ry) => {
    let best = [cx, cy, miss(cx, cy)];
    for (let dy = cy - ry; dy <= cy + ry; dy++) for (let dx = cx - rx; dx <= cx + rx; dx++) { const m = miss(dx, dy); if (m < best[2]) best = [dx, dy, m]; }
    return best;
  };
  const [p, q] = [smaller(a), smaller(b)];
  const rough = search(missAt(p, q), 0, 0, Math.ceil(p.width * 0.12), Math.ceil(p.width * 0.08));
  const miss = missAt(a, b);
  const [x, y, left] = search(miss, rough[0] * 2, rough[1] * 2, 1, 1);
  const still = miss(0, 0);
  const between1 = (l, m, r) => (l + r - 2 * m > 0.01 ? (l - r) / (2 * (l + r - 2 * m)) : 0); // the lowest point lies between two pixels
  return { x: (x + between1(miss(x - 1, y), left, miss(x + 1, y))) / a.width, y: (y + between1(miss(x, y - 1), left, miss(x, y + 1))) / a.width, sure: still > 0.8 ? 1 - left / still : 0, miss: left };
}
// Where one shot ends and the next begins: [{ time, join, joinSeconds }]. frames: small pictures at even times, in order. Pure, so it can be tested.
export function findCuts(frames) {
  const step = (frames.at(-1).time - frames[0].time) / Math.max(1, frames.length - 1);
  const light = frames.map((f) => numbersOf(f).light);
  const far = Math.max(2, Math.round(0.4 / step));
  const found = [];
  const free = (i, room) => found.every((c) => Math.abs(c.at - i) * step > room);
  for (let i = far; i < frames.length - far; i++) { // through black or white
    const [a, b] = [light[i - far], light[i + far]];
    const around = light.slice(i - 2, i + 3);
    if (light[i] === Math.min(...around) && light[i] < 0.42 * Math.min(a, b) && Math.min(a, b) > 26 && free(i, 0.5)) found.push({ at: i, time: frames[i].time, join: 'fade', joinSeconds: 0.6 });
    if (light[i] === Math.max(...around) && light[i] > 205 && light[i] > 1.3 * Math.max(a, b) && free(i, 0.5)) found.push({ at: i, time: frames[i].time, join: 'flash', joinSeconds: 0.4 });
  }
  const steps = frames.slice(1).map((f, i) => change(frames[i].data, f.data));
  const usual = middleOf(steps.map(([, points]) => points));
  for (const [i, [colours, points]] of steps.entries()) {
    const [before, after] = [steps[i - 1]?.[1] ?? 0, steps[i + 1]?.[1] ?? 0];
    const other = colours > 0.24 && points > Math.max(0.08, usual * 2.5);
    const jump = points > Math.max(0.07, usual * 5) && Math.max(before, after) < points * 0.45; // the same place, but suddenly closer or later
    if (!(other || jump) || points < Math.max(before, after) || !free(i + 1, found.some((c) => c.join !== 'none' && Math.abs(c.at - i) * step < 0.5) ? 0.45 : 0.22)) continue;
    const beside = steps[before > after ? i - 1 : i + 1];
    const pushed = other && beside?.[0] > 0.12 && beside[1] > Math.max(0.08, points * 0.45, usual * 2.5); // the change takes several steps
    found.push({ at: i + 1, time: frames[i + 1].time, ...(pushed ? { join: 'slide', joinSeconds: 0.4 } : { join: 'none', joinSeconds: 0.3 }) });
  }
  // Slowly: no single step stands out, but before and after are different pictures.
  const wide = frames.map((f, i) => { const [a, b] = [frames[i - far], frames[i + far]]; if (!a || !b) return 0; const [colours, points] = change(a.data, b.data); return colours > 0.24 && points > 0.08 ? colours * points : 0; });
  for (const i of wide.map((_, k) => k).filter((k) => wide[k]).sort((x, y) => wide[y] - wide[x])) {
    if (!free(i, 0.6)) continue;
    const [a, b] = [frames[i - far].data, frames[i + far].data];
    const all = apart(a, b);
    const row = frames.slice(i - far, i + far + 1);
    if (Math.max(...row.slice(1).map((f, k) => apart(f.data, row[k].data))) > all * 0.62) continue;
    // A mix of both pictures is a dissolve, everything else pushes the picture away.
    const mix = Math.min(...[-1, 0, 1].flatMap((k) => [0.3, 0.4, 0.5, 0.6, 0.7].map((p) => apart(frames[i + k].data, between(a, b, p)))));
    found.push({ at: i, time: frames[i].time, ...(mix < all * 0.45 ? { join: 'dissolve', joinSeconds: 0.6 } : { join: 'slide', joinSeconds: 0.4 }) });
  }
  return found.sort((x, y) => x.time - y.time);
}
// grab(time) gives the small picture at that time.
export async function readShots(grab, frames, seconds, onStep = () => {}) {
  const at = (t) => grab(clamp(t, 0.01, seconds - 0.03));
  const cuts = findCuts(frames).slice(0, MOST);
  for (const cut of cuts) { // the exact moment of a hard cut, by halving the time between the two pictures that differ
    if (cut.join !== 'none') continue;
    let [low, high] = [frames[cut.at - 1].time, cut.time];
    const [a, b] = [frames[cut.at - 1].data, frames[cut.at].data];
    for (let i = 0; i < 3; i++) { const half = (low + high) / 2; const m = (await at(half)).data; if (apart(m, a) < apart(m, b)) low = half; else high = half; }
    cut.time = high;
  }
  const real = cuts.filter((c) => c.time > 0.15 && c.time < seconds - 0.15);
  const shots = [];
  for (const [i, head] of [{ time: 0, join: 'none', joinSeconds: 0.3 }, ...real].entries()) {
    const start = head.time;
    const end = real[i]?.time ?? seconds;
    const long = end - start;
    const soft = (c) => (c && c.join !== 'none' ? c.joinSeconds / 2 + 0.04 : 0.04);
    const from = Math.min(start + soft(i && head), start + long * 0.3);
    const to = Math.max(Math.min(end - soft(real[i]) - 0.03, from + 4), start + long * 0.7);
    const middle = await at((from + to) / 2);
    const move = await moveIn(at, greyOf(await at(from)), greyOf(await at(to)), from, to);
    shots.push({ start, seconds: long, join: head.join, joinSeconds: head.joinSeconds, ...move, look: numbersOf(middle), edge: edgeOf(middle) });
    onStep((i + 1) / (real.length + 1));
  }
  return shots;
}
async function moveIn(at, first, last, from, to) {
  const long = to - from;
  if (long < 0.2) return { move: 'still', amount: 0 };
  if (long > 0.45) { // trembling: the way turns back again and again
    const list = [];
    for (let i = 0; i < 8; i++) list.push(greyOf(await at(from + Math.min(0.09, long / 9) * i)));
    const way = list.slice(1).map((p, i) => shiftOf(list[i], p)).map((m) => (m.sure > 0.15 ? m : { x: 0, y: 0 }));
    const size = mean(way.map((m) => Math.hypot(m.x, m.y)));
    const turns = way.slice(1).filter((m, i) => m.x * way[i].x + m.y * way[i].y < 0).length;
    if (size > 0.007 && turns >= 3) return { move: 'shake', amount: clamp(size * 6, 0.05, 0.3) };
  }
  if (long > 0.7) { // a quick zoom at the start, and then rest
    const early = growth(first, greyOf(await at(from + 0.35)));
    const rest = growth(greyOf(await at(from + 0.4)), last);
    if (Math.abs(early - 1) > 0.055 && Math.abs(rest - 1) < Math.abs(early - 1) * 0.5) return { move: 'punch', amount: clamp(Math.max(early, 1 / early) - 1, 0.08, 0.4) };
  }
  const grown = growth(first, last);
  if (Math.abs(grown - 1) > 0.035) return { move: grown > 1 ? 'in' : 'out', amount: clamp(Math.max(grown, 1 / grown) - 1, 0.04, 0.4) };
  // In small steps, because a long way at once is easily lost.
  const slid = { x: 0, y: 0, sure: 0 };
  const many = clamp(Math.round(long / 0.2), 3, 12);
  let before = first;
  for (let i = 1; i <= many; i++) {
    const next = i === many ? last : greyOf(await at(from + (long * i) / many));
    const m = shiftOf(before, next);
    if (m.sure > 0.12) { slid.x += m.x; slid.y += m.y; slid.sure++; }
    before = next;
  }
  if (slid.sure > many / 2 && Math.hypot(slid.x, slid.y) > 0.04) {
    const flat = Math.abs(slid.x) > Math.abs(slid.y);
    return { move: flat ? (slid.x > 0 ? 'left' : 'right') : slid.y > 0 ? 'up' : 'down', amount: clamp(Math.hypot(slid.x, slid.y), 0.04, 0.3) };
  }
  return { move: 'still', amount: 0 };
}
// Dark corners, 0 to 100.
function edgeOf({ data, width, height }) {
  const sums = [[0, 0], [0, 0]];
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const far = Math.hypot((x / width - 0.5) * 2, (y / height - 0.5) * 2);
    const k = far > 1.18 ? 1 : far < 0.6 ? 0 : -1;
    if (k < 0) continue;
    const i = (y * width + x) * 4;
    sums[k][0] += data[i] + data[i + 1] + data[i + 2];
    sums[k][1]++;
  }
  const [inner, outer] = sums.map(([sum, n]) => sum / Math.max(1, n));
  return inner > 90 ? clamp(Math.round((0.55 - outer / inner) * 180), 0, 80) : 0;
}

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
// The colours that the AI read, as the nearest set of ours.
export function paletteLike(color, highlight) {
  const far = (a, b) => Math.hypot(...rgb(a).map((v, i) => v - rgb(b)[i]));
  const list = palettes.map(([id, name]) => { const s = CATALOG.find((c) => String(c.palette) === id); return [name, far(s.highlight, highlight) + far(s.color, color) * 0.6]; });
  return list.sort((a, b) => a[1] - b[1])[0][0];
}
export function describe(style) {
  const { shots } = style;
  const count = (key) => Object.entries(shots.reduce((n, s) => ({ ...n, [s[key]]: (n[s[key]] || 0) + 1 }), {})).filter(([id]) => id !== 'none' && id !== 'still').sort((a, b) => b[1] - a[1]);
  const lengths = shots.map((s) => s.seconds);
  const joins = { fade: 'dahan-dahang dilim', flash: 'puting flash', dissolve: 'paghahalo', slide: 'pagdulas' };
  const [moves, turns] = [count('move'), count('join')];
  if (style.partial) return ['Kulay at text lang ang mula sa link', 'Karaniwan ang bilis at galaw', ...(style.words?.shown ? [`Text: ${style.words.palette}`] : [])];
  return [
    `${shots.length} shot: pinakamaikli ${Math.min(...lengths).toFixed(1)}s, pinakamahaba ${Math.max(...lengths).toFixed(1)}s`,
    moves.length ? `Camera: ${moves.map(([id, n]) => `${n} ${MOVE_NAMES[id]}`).join(', ')}` : 'Camera: walang galaw',
    turns.length ? `Transition: ${turns.map(([id, n]) => `${n} ${joins[id]}`).join(', ')}` : 'Transition: diretsong cut lahat',
    ...(style.words ? [style.words.shown ? `Text: ${style.words.palette}, nasa ${style.words.y < 35 ? 'taas' : style.words.y > 62 ? 'baba' : 'gitna'}` : 'Walang captions ang video na ito'] : []),
  ];
}

/* ---------- editing the same way ---------- */

const pose = (more) => ({ zoom: 1, x: 0, y: 0, angle: 0, opacity: 1, ...more });
// room: how far the picture can move at zoom 1, in widths and heights of the video; { x: 0, y: 0 } when it fits exactly.
export function keysFor(clip, shot, { room = { x: 0, y: 0 }, talking = false } = {}) {
  const long = clip.out - clip.in;
  const base = clip.kind === 'image' ? 0 : clip.in;
  const amount = talking ? Math.min(shot.amount, 0.12) : shot.amount; // someone who talks stays in the picture
  const by = 1 + clamp(amount * 1.1, 0.06, 0.45);
  const wide = clamp(1 + amount * 1.7, 1.12, 1.5);
  const beats = clamp(Math.round(long / clip.speed / 0.07), 4, 60);
  const [rx, ry] = [amount / 2, (amount / 2) * (room.shape || 1)];
  const points = {
    in: [[0, {}], [1, { zoom: by }]], out: [[0, { zoom: by }], [1, {}]],
    left: [[0, { zoom: wide, x: -rx }], [1, { zoom: wide, x: rx }]], right: [[0, { zoom: wide, x: rx }], [1, { zoom: wide, x: -rx }]],
    up: [[0, { zoom: wide, y: -ry }], [1, { zoom: wide, y: ry }]], down: [[0, { zoom: wide, y: ry }], [1, { zoom: wide, y: -ry }]],
    punch: [[0, {}], [Math.min(0.5, (0.18 * clip.speed) / long), { zoom: by + 0.04 }], [1, { zoom: by + 0.06 }]],
    shake: Array.from({ length: beats }, (_, i) => [i / (beats - 1), { zoom: 1.12, x: (((i * 47) % 100) - 50) / 1000, y: (((i * 71) % 100) - 50) / 1000 }]),
  }[shot.move];
  if (!points) return [];
  // Where the picture was put before, for example with the person in the middle, stays the middle of the movement.
  const free = (axis, zoom) => ((1 + room[axis] * 2) * zoom - 1) / 2;
  const old = clip.keys?.length ? clip.keys : [{ zoom: clip.zoom || 1, x: clip.x || 0, y: clip.y || 0 }];
  const middle = (axis) => mean(old.map((k) => (k[axis] / 100) * free(axis, k.zoom)));
  const put = (axis, zoom, more) => { const f = free(axis, zoom); return f < 0.001 ? 0 : clamp(((middle(axis) + more) / f) * 100, -100, 100); };
  return points.map(([p, { zoom = 1, x = 0, y = 0 }]) => ({ t: base + p * long, ...pose({ zoom, x: put('x', zoom, x), y: put('y', zoom, y) }) }));
}
// Your footage in the rhythm of the other video: every shot has the length of the one it follows, and the pieces come from all over your files.
export function inRhythm(clips, shots, newId) {
  const usable = clips.filter((c) => c.kind === 'image' || c.out - c.in > 0.25);
  if (!usable.length || !shots.length) return clips;
  const rounds = Math.ceil(usable.length / shots.length);
  const wanted = Array.from({ length: Math.min(200, rounds * shots.length) }, (_, i) => shots[i % shots.length]);
  const share = usable.map((_, i) => wanted.filter((_w, k) => Math.floor((k * usable.length) / wanted.length) === i).length);
  const used = usable.map(() => 0);
  return wanted.map((shot, k) => {
    const i = Math.floor((k * usable.length) / wanted.length);
    const clip = usable[i];
    const n = used[i]++;
    const more = { ...clip, id: n ? newId() : clip.id, keys: [], zoom: 1, transition: 'none' };
    if (clip.kind === 'image') return { ...more, in: 0, out: shot.seconds, speed: 1 };
    const room = (clip.out - clip.in) / share[i];
    const speed = clamp(Math.min(clip.speed, room / shot.seconds), 0.5, 4); // short footage is slowed down a little
    const length = Math.min(room, shot.seconds * speed);
    const from = clip.in + n * room;
    // Without a jump in the footage nobody would see the cut, so every second one stands closer.
    return { ...more, in: from, out: from + length, speed, ...(share[i] > 1 && room - length < 0.4 && n % 2 && { zoom: 1.16 }) };
  });
}
// With somebody talking nothing is left out: the shots change between two words, near the times of the other video.
export function atWords(clips, shots, words, newId) {
  const total = totalOf(clips);
  let next = clips;
  let time = 0;
  let n = 0;
  for (; n < 200; n++) {
    time += shots[n % shots.length].seconds;
    if (time > total - 0.5) break;
    const near = words.length ? words.reduce((a, b) => (Math.abs(b - time) < Math.abs(a - time) ? b : a)) : time;
    const spot = Math.abs(near - time) < 0.8 ? near : time;
    next = splitAt(next, spot, newId(), 0.25);
    time = spot;
  }
  const known = new Set(clips.map((c) => c.id));
  return next.map((c, i) => ({ ...c, ...(!known.has(c.id) && { transition: 'none' }), ...(i % 2 && !c.keys?.length && !c.zoom && { zoom: 1.14 }) }));
}
const shotOf = (style, i) => style.shots[i % style.shots.length];
// keep: a shot without movement keeps the points it has, which put the person in the middle.
export function withMoves(ed, clips, style, { talking = false, keep = false } = {}) {
  return clips.map((c, i) => {
    const from = ed.sources.get(c.src);
    const { width, height } = ed.canvas;
    const [w, h] = (c.rotate || 0) % 180 ? [from.h, from.w] : [from.w, from.h];
    const fit = c.fit === 'blur' ? 0 : Math.max(width / w, height / h);
    const room = { x: Math.max(0, (w * fit) / width - 1) / 2, y: Math.max(0, (h * fit) / height - 1) / 2, shape: width / height };
    const keys = keysFor(c, shotOf(style, i), { room, talking });
    return keys.length ? { ...c, keys } : keep ? c : { ...c, keys: [] };
  });
}
export function withJoins(clips, style) {
  return clips.map((c, i) => {
    if (!i) return c;
    const shot = shotOf(style, i);
    const room = Math.min(lengthOf(c), lengthOf(clips[i - 1]));
    return { ...c, transition: (i % style.shots.length || style.custom?.join) && room > 0.5 ? shot.join : 'none' };
  });
}
// The colours. render(clip, values, time) gives the pixels of a clip with those values.
export async function withLook(ed, style, render, tell = () => {}) {
  const all = meanLook(style.shots.map((s) => s.look));
  const mono = (l) => l.colour < 9;
  const edge = middleOf(style.shots.map((s) => s.edge));
  const plain = { look: 'none', tone: 'none', edge: edge > 12 ? edge : 0 };
  const made = new Map();
  const pick = (c, i) => { const own = shotOf(style, i).look; const goal = mono(own) !== mono(all) ? own : all; return [`${c.src}|${mono(goal)}|${Math.round(c.in / 20)}`, goal]; };
  await ed.withPictures(async (mediaAt) => {
    for (const [i, c] of ed.clips.entries()) {
      const [key, goal] = pick(c, i);
      if (made.has(key) || made.size >= 24) continue;
      tell(`Kinokopya ang kulay, ${made.size + 1}`);
      const time = startOf(ed.clips, i) + lengthOf(c) / 2;
      const media = await mediaAt(time);
      const same = { ...plain, look: mono(goal) ? 'mono' : 'none' };
      const values = matchTo({ light: goal.light, contrast: goal.contrast, color: goal.colour, warm: goal.warm }, (v) => render(media, time, { ...c, ...same, ...v, keys: [], zoom: 1 }, 90), { light: 100, contrast: 100, color: 100, warm: 0 });
      // Only as far as skin and sky still look real.
      made.set(key, { ...same, light: clamp(values.light, 72, 130), contrast: clamp(values.contrast, 75, 130), color: clamp(values.color, 40, 160), warm: clamp(values.warm, -45, 45) });
    }
  });
  return (clips) => clips.map((c, i) => { const [key] = pick(c, i); return { ...c, ...(made.get(key) || [...made.values()][0]) }; });
}
// What the owner changed on a copied style: { pace: how fast, moves: how strong, join, light, contrast, colour, warm: more or less, mood, y, size,
// effect and where it is seen, hit: the sound on the cuts, hitLevel and musicLevel in percent }. Empty or 0: as it was copied.
export const USUAL = { pace: 100, moves: 100, join: '', light: 0, contrast: 0, colour: 0, warm: 0, mood: '', y: 0, size: 0, effect: '', where: 'all', hit: '', hitLevel: 40, musicLevel: 0 };
export function worn(style) {
  const c = { ...USUAL, ...style.custom };
  return {
    ...style, mood: c.mood === 'none' ? '' : c.mood || style.mood, words: style.words && { ...style.words, y: c.y || style.words.y },
    shots: style.shots.map((s) => ({ ...s, seconds: clamp((s.seconds * 100) / c.pace, 0.25, 60), ...(c.moves ? { amount: (s.amount * c.moves) / 100 } : { move: 'still', amount: 0 }), join: c.join || s.join })),
  };
}
// The colours of the owner over the copied ones.
export function tinted(clips, custom) {
  const c = { ...USUAL, ...custom };
  if (!c.light && !c.contrast && !c.colour && !c.warm) return clips;
  return clips.map((x) => ({ ...x, light: clamp((x.light ?? 100) + c.light, 40, 180), contrast: clamp((x.contrast ?? 100) + c.contrast, 40, 180), color: clamp((x.color ?? 100) + c.colour, 0, 220), warm: clamp((x.warm ?? 0) + c.warm, -100, 100) }));
}
// The effect that the owner chose: over the whole video, or on some of the clips.
export function withEffect(ed, clips, custom) {
  const { effect, where } = { ...USUAL, ...custom };
  if (!effect) return clips;
  ed.set({ effect: where === 'all' ? effect : 'none' });
  const on = (i) => effect !== 'none' && (where === 'other' ? i % 2 === 1 : where === 'fourth' ? i % 4 === 0 : false);
  return clips.map((c, i) => ({ ...c, fx: on(i) ? effect : '' }));
}
// The sound that the owner chose, on the cuts. What an earlier style put there goes first. Returns how many there are.
export function hitCuts(ed, custom) {
  const { hit, hitLevel } = { ...USUAL, ...custom };
  if (!hit) return 0;
  const rest = ed.sounds.filter((s) => !s.fromStyle);
  const made = [];
  let last = -1;
  for (let i = 1; hit !== 'none' && i < ed.clips.length && made.length < 40; i++) {
    const start = Math.max(0, startOf(ed.clips, i) - 0.05);
    if (start - last < 0.6) continue; // quick cuts would only make noise
    const sound = soundOf(hit, i, start, hitLevel / 100, ed.newId);
    if (sound) { made.push({ ...sound, fromStyle: true }); last = start; }
  }
  if (made.length || rest.length !== ed.sounds.length) ed.put({ sounds: [...rest, ...made] });
  return made.length;
}
// Everything at once on the project that is open. parts: a set of the ids in PARTS. Returns what was done.
export async function copyOnto(ed, given, parts, { render, tell = () => {}, signal } = {}) {
  const style = worn(given);
  const did = [];
  const talking = ed.captions.length > 0 || Boolean(ed.voice);
  const stopped = () => { if (signal?.aborted) throw Object.assign(new Error('Itinigil.'), { stopped: true }); };
  if (parts.has('cuts')) {
    ed.set({ aspect: style.aspect });
    const words = ed.captions.map((c) => c[0].start);
    ed.setClips(talking ? atWords(ed.clips, style.shots, words, ed.newId) : inRhythm(ed.clips, style.shots, ed.newId), 0);
    did.push(`${ed.clips.length} shot`);
  }
  stopped();
  let next = ed.clips; // together one step for Undo
  if (parts.has('look')) { const wear = await withLook(ed, style, render, tell); stopped(); next = tinted(wear(next), given.custom); did.push('kulay'); }
  if (parts.has('moves')) { next = withMoves(ed, next, style, { talking }); did.push('galaw'); }
  if (parts.has('joins')) { ed.set({ transition: 'none' }); next = withJoins(next, style); did.push('transition'); }
  if (parts.has('effects') && given.custom?.effect) { next = withEffect(ed, next, given.custom); did.push(given.custom.effect === 'none' ? 'walang effect' : 'effect'); }
  if (next !== ed.clips) ed.setClips(next, 0);
  if (parts.has('words') && style.words?.shown && ed.captions.length) { wearWords(ed, style); did.push('captions'); }
  if (parts.has('sounds') && given.custom?.hit) { const n = hitCuts(ed, given.custom); did.push(n ? `${n} sound effect` : 'walang sound effect'); }
  const level = given.custom?.musicLevel;
  if (parts.has('music') && level && ed.music) ed.set({ musicVolume: level });
  if (parts.has('music') && style.mood && (!ed.music || given.custom?.mood)) { tell('Gumagawa ng musika'); await ed.makeMusic(freshTrack(style.mood)); ed.set({ musicVolume: level || (talking ? 14 : 70) }); did.push('musika'); }
  return did;
}
export function wearWords(ed, given) {
  const style = worn(given);
  ed.chooseStyle(readableStyle(style.words.design, style.words.palette, []));
  ed.set({ position: clamp(Math.round(style.words.y), 10, 95), ...(style.custom?.size && { size: style.custom.size }) });
}

/* ---------- kept on this device ---------- */

const KEPT = 'copied-styles';
const GONE = 'copied-styles-gone';
const fits = (s) => s && typeof s.name === 'string' && Array.isArray(s.style?.shots) && s.style.shots.length && s.style.shots.every((x) => x.seconds > 0 && MOVE_NAMES[x.move] && x.look);
export function keptStyles() { try { return JSON.parse(localStorage.getItem(KEPT)).filter(fits); } catch { return []; } }
// Styles that were removed here: { name, at }, so that another device does not bring them back.
export function goneStyles() { try { return JSON.parse(localStorage.getItem(GONE)).filter((g) => typeof g?.name === 'string' && g.at > 0); } catch { return []; } }
export function putStyles({ styles, gone }) {
  try { localStorage.setItem(KEPT, JSON.stringify(styles.slice(0, MOST_STYLES))); localStorage.setItem(GONE, JSON.stringify(gone)); } catch { /* it works until the page is closed */ }
}
const changed = (styles, gone = goneStyles()) => { putStyles({ styles, gone }); globalThis.dispatchEvent?.(new Event('styles-changed')); };
export function keepStyle(recipe) {
  recipe.at = Date.now();
  recipe.made = recipe.at;
  changed([recipe, ...keptStyles().filter((r) => r.name !== recipe.name)]);
}
export function updateStyle(recipe) {
  recipe.at = Date.now();
  changed(keptStyles().map((r) => (r.name === recipe.name ? recipe : r)));
}
export const forgetStyle = (name) => changed(keptStyles().filter((r) => r.name !== name), [{ name, at: Date.now() }, ...goneStyles().filter((g) => g.name !== name)]);
