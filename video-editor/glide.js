// Points of movement for texts and for pictures on top: keys is [{ t, x, y, size, angle, opacity }], t in seconds from the start of the part.
// Between two points everything moves smoothly. A clip has its own points, in timeline.js.
const NORMAL = { x: 50, y: 50, size: 10, angle: 0, opacity: 1 };
const MOVING = Object.keys(NORMAL);
const NEAR = 0.05;
const some = (part) => Object.fromEntries(MOVING.map((k) => [k, part[k] ?? NORMAL[k]]));

export function moved(part, time) {
  const { keys } = part;
  if (!keys?.length) return part;
  const at = time - part.start;
  const next = keys.findIndex((k) => k.t > at);
  if (next === 0) return { ...part, ...some(keys[0]) };
  if (next < 0) return { ...part, ...some(keys.at(-1)) };
  const [a, b] = [some(keys[next - 1]), some(keys[next])];
  const p = (at - keys[next - 1].t) / (keys[next].t - keys[next - 1].t);
  const e = keys[next].line ? p : p * p * (3 - 2 * p); // line: one of many points that follow something
  return { ...part, ...Object.fromEntries(MOVING.map((k) => [k, a[k] + (b[k] - a[k]) * e])) };
}
export const pointAt = (part, time) => part.keys?.find((k) => Math.abs(k.t - (time - part.start)) <= NEAR);
export function withPoint(part, time) {
  const t = Math.max(0, time - part.start);
  return { ...part, keys: [...(part.keys || []).filter((k) => Math.abs(k.t - t) > NEAR), { t, ...some(moved(part, time)), ...(part.keys?.some((k) => k.line) && { line: true }) }].sort((a, b) => a.t - b.t) };
}
// Without the last point the part stays the way it looks now.
export function withoutPoint(part, time) {
  const keys = (part.keys || []).filter((k) => k !== pointAt(part, time));
  return { ...part, ...(!keys.length && some(moved(part, time))), keys };
}
// Changes a part. What can move is written in the point of this moment when the part has points.
export function changed(part, values, time) {
  const moving = Object.entries(values).filter(([k]) => MOVING.includes(k));
  if (!part.keys?.length || !moving.length) return { ...part, ...values };
  const made = withPoint({ ...part, ...values }, time);
  const point = pointAt(made, Math.max(time, part.start));
  return { ...part, ...Object.fromEntries(Object.entries(values).filter(([k]) => !MOVING.includes(k))), keys: made.keys.map((k) => (k === point ? { ...some(moved(part, time)), ...Object.fromEntries(moving), t: k.t, ...(k.line && { line: true }) } : k)) };
}
export const shiftPoints = (part, by) => (part.keys?.length ? { keys: part.keys.map((k) => ({ ...k, t: k.t - by })) } : {});

export const GLIDES = [
  ['across', 'Tatawid pakanan', (n) => [[0, { x: 18 }], [n, { x: 82 }]]],
  ['back', 'Tatawid pakaliwa', (n) => [[0, { x: 82 }], [n, { x: 18 }]]],
  ['rise', 'Aakyat', (n, p) => [[0, { y: Math.min(95, p.y + 30) }], [n, {}]]],
  ['fall', 'Bababa', (n, p) => [[0, { y: Math.max(5, p.y - 30) }], [n, {}]]],
  ['grow', 'Lalaki', (n, p) => [[0, { size: p.size * 0.6 }], [n, { size: p.size * 1.25 }]]],
  ['shrink', 'Liliit', (n, p) => [[0, { size: p.size * 1.4 }], [n, { size: p.size * 0.8 }]]],
  ['roll', 'Iikot nang buo', (n, p) => [[0, { angle: p.angle }], [n, { angle: p.angle + 360 }]]],
  ['rock', 'Uugoy', (n) => [0, 1, 2, 3, 4].map((i) => [(n * i) / 4, { angle: [0, -12, 12, -12, 0][i] }])],
  ['bounce', 'Tatalon', (n, p) => [0, 1, 2, 3, 4].map((i) => [(n * i) / 4, { y: i % 2 ? Math.max(5, p.y - 14) : p.y }])],
  ['corners', 'Paikot sa screen', (n) => [[0, { x: 25, y: 25 }], [n / 4, { x: 75, y: 25 }], [n / 2, { x: 75, y: 75 }], [(n * 3) / 4, { x: 25, y: 75 }], [n, { x: 25, y: 25 }]]],
  ['heartbeat', 'Titibok', (n, p) => [0, 1, 2, 3, 4, 5, 6].map((i) => [(n * i) / 6, { size: p.size * (i % 2 ? 1.18 : 1) }])],
];
export function glide(part, name, time) {
  const now = some(moved(part, time));
  const long = Math.max(0.2, part.end - part.start - 0.05);
  return GLIDES.find(([id]) => id === name)[2](long, now).map(([t, to]) => ({ t, ...now, ...to }));
}

// Texts that look good at once.
export const LOOKS = [
  ['Malinis', { font: 'Poppins', color: '#ffffff', back: false, enter: 'fade' }],
  ['Balita', { font: 'Archivo', color: '#ffffff', back: true, backColor: '#d6202b', enter: 'left' }],
  ['Dilaw', { font: 'Anton', color: '#ffd93d', back: false, enter: 'pop' }],
  ['Tag', { font: 'Rubik', color: '#14121a', back: true, backColor: '#ffd93d', enter: 'pop' }],
  ['Komiks', { font: 'Bangers', color: '#ffef5a', back: false, enter: 'shake' }],
  ['Pang-sine', { font: 'Oswald', color: '#f4ead5', back: false, enter: 'zoom' }],
  ['Neon', { font: 'Fredoka', color: '#5dffe0', back: false, enter: 'pulse' }],
  ['Kendi', { font: 'Baloo 2', color: '#ff8fc8', back: false, enter: 'swing' }],
  ['Makina', { font: 'Barlow Condensed', color: '#7dff8a', back: true, backColor: '#0b1510', enter: 'type' }],
  ['Presyo', { font: 'Titan One', color: '#ffffff', back: true, backColor: '#0a8f4d', enter: 'pop' }],
  ['Puti', { font: 'Inter', color: '#14121a', back: true, backColor: '#ffffff', enter: 'up' }],
  ['Asul', { font: 'Bebas Neue', color: '#ffffff', back: true, backColor: '#1f4bff', enter: 'right' }],
];
