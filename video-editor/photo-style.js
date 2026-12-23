// "Copy style" for photos: measures the light and the colours of an example, and finds the settings that bring them to another photo.
// Only settings change, so everything stays adjustable. The parts without a canvas are pure, so they can be tested.
const STEPS = 32;
const AT = [0, 0.25, 0.5, 0.75, 1];
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

// The pixels in numbers: how light every part of each colour is, how strong the colours are, and how dark the corners.
export function readStyle({ data, width, height }) {
  const lists = [[], [], [], []]; // r, g, b, light
  let [colour, n, corner, corners, middle, middles] = [0, 0, 0, 0, 0, 0];
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 128) continue;
    const [r, g, b] = [data[i], data[i + 1], data[i + 2]];
    const light = r * 0.299 + g * 0.587 + b * 0.114;
    [r, g, b, light].forEach((v, k) => lists[k].push(v / 255));
    colour += Math.max(r, g, b) - Math.min(r, g, b);
    n++;
    const [x, y] = [((i / 4) % width) / width - 0.5, Math.floor(i / 4 / width) / height - 0.5];
    const far = Math.hypot(x, y);
    if (far > 0.58) { corner += light; corners++; } else if (far < 0.3) { middle += light; middles++; }
  }
  const parts = lists.map((list) => { list.sort((a, b) => a - b); return Array.from({ length: STEPS + 1 }, (_, i) => Math.round((list[Math.round(((list.length - 1) * i) / STEPS)] ?? 0) * 1000) / 1000); });
  return { parts, colour: Math.round((colour / Math.max(1, n)) * 10) / 10, corners: corners && middles ? Math.round((corner / corners / Math.max(1, middle / middles)) * 100) / 100 : 1 };
}
// Where the value v of the one lies in the other: as many pixels are darker.
function across(from, to, v) {
  if (v < from[0]) return Math.max(0, to[0] - (from[0] - v)); // nothing is that dark or that light: it moves along with the nearest
  if (v > from[STEPS]) return Math.min(1, to[STEPS] + (v - from[STEPS]));
  let i = from.findIndex((x) => x >= v);
  if (i < 0) i = STEPS;
  const low = i ? from[i - 1] : 0;
  const p = i && from[i] > low ? i - 1 + (v - low) / (from[i] - low) : i;
  const k = Math.min(STEPS - 1, Math.floor(p));
  return to[k] + (to[k + 1] - to[k]) * (p - k);
}
// The five points of the curves that bring one picture to the other. The light follows fully, a cast of colour less, because the pictures show other things.
export function curvesTo(own, goal, cast = 0.7) {
  const move = (k) => AT.map((x) => across(own.parts[k], goal.parts[k], x) - x);
  const light = move(3);
  const smooth = (list, most) => list.map((v) => clamp(Math.round(v * 1000) / 10, -most, most));
  const rows = [0, 1, 2].map((k) => smooth(move(k).map((v, i) => (v - light[i]) * cast), 14));
  return { all: smooth(light.map((v) => v * 0.8), 25), r: rows[0], g: rows[1], b: rows[2] };
}
// render(values) gives the pixels of the photo with { color, curve }. Tries, looks and tries again.
export function copyStyle(goal, render) {
  const grey = goal.colour < 7;
  let color = grey ? 0 : 100;
  let curve = {};
  const plain = readStyle(render({ color: 100, curve: {} }));
  let best = null;
  for (let i = 0; i < 5; i++) {
    curve = curvesTo(readStyle(render({ color, curve: {} })), goal, grey ? 1 : 0.7);
    const seen = readStyle(render({ color, curve }));
    const far = Math.abs(seen.colour - goal.colour);
    if (!best || far < best.far) best = { far, color, curve };
    if (grey || far < 2) break;
    color = clamp(Math.round(color * clamp((goal.colour + 4) / (seen.colour + 4), 0.6, 1.6)), 30, 155);
  }
  return { color: best.color, curve: best.curve, edge: goal.corners < 0.62 && plain.corners > goal.corners * 1.25 ? clamp(Math.round((plain.corners - goal.corners) * 70), 15, 45) : 0 };
}
