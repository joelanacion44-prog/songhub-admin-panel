// Follows what is under a part from picture to picture, by looking for the same patch of grey near where it was.
const NEAR = 0.16; // how far it may go between two pictures, of the shorter side
const SURE = 0.5;

export function greyOf({ data, width, height }) {
  const out = new Float32Array(width * height);
  for (let i = 0; i < out.length; i++) out[i] = data[i * 4] * 0.3 + data[i * 4 + 1] * 0.59 + data[i * 4 + 2] * 0.11;
  return { grey: out, width, height };
}
const GRID = 18; // the patch is read at GRID x GRID places, whatever its size
function patch({ grey, width, height }, cx, cy, w, h) {
  const out = new Float32Array(GRID * GRID);
  let sum = 0;
  for (let j = 0; j < GRID; j++) for (let i = 0; i < GRID; i++) {
    const x = Math.min(width - 1, Math.max(0, Math.round(cx + ((i + 0.5) / GRID - 0.5) * w)));
    const y = Math.min(height - 1, Math.max(0, Math.round(cy + ((j + 0.5) / GRID - 0.5) * h)));
    sum += out[j * GRID + i] = grey[y * width + x];
  }
  const mean = sum / out.length;
  let power = 0;
  for (let i = 0; i < out.length; i++) { out[i] -= mean; power += out[i] ** 2; }
  const size = Math.sqrt(power);
  if (size > 1e-3) for (let i = 0; i < out.length; i++) out[i] /= size;
  return { values: out, flat: size / GRID < 3 };
}
const alike = (a, b) => { let n = 0; for (let i = 0; i < a.length; i++) n += a[i] * b[i]; return n; };

// start: { x, y, w, h } in pixels of the picture. follow(picture) gives { x, y, size, sure }; size is against the start.
export function createTracker(picture, start) {
  const first = patch(picture, start.x, start.y, start.w, start.h);
  let like = first.values;
  let [x, y, size] = [start.x, start.y, 1];
  let [vx, vy] = [0, 0];
  return {
    flat: first.flat, // nothing to hold on to
    follow(next) {
      const reach = Math.min(next.width, next.height) * NEAR;
      const at = (cx, cy, s) => {
        if (cx < 0 || cy < 0 || cx >= next.width || cy >= next.height) return -1;
        const p = patch(next, cx, cy, start.w * s, start.h * s);
        return alike(p.values, like) * 0.6 + alike(p.values, first.values) * 0.4 - (Math.hypot(cx - x - vx, cy - y - vy) / reach) * 0.05;
      };
      let best = [at(x + vx, y + vy, size), x + vx, y + vy, size];
      const look = (cx, cy, far, step, s, each) => { for (let dy = -far; dy <= far; dy += step) for (let dx = -far; dx <= far; dx += step) { const n = at(cx + dx, cy + dy, s); each?.push([n, cx + dx, cy + dy, s]); if (n > best[0]) best = [n, cx + dx, cy + dy, s]; } };
      const step = Math.max(1, Math.min(start.w, start.h, 40) * size * 0.08);
      const all = [];
      look(x + vx, y + vy, reach, step, size, all);
      // The best place can lie between two steps, so several good ones are looked at closely.
      const good = [];
      for (const p of all.sort((a, b) => b[0] - a[0])) { if (good.length === 6) break; if (good.every((q) => Math.hypot(p[1] - q[1], p[2] - q[2]) > step * 1.5)) good.push(p); }
      let winner = best;
      for (const p of good) { best = p; for (let s = step / 2; s >= 0.25; s /= 2) look(best[1], best[2], s, s, best[3]); if (best[0] > winner[0]) winner = best; }
      best = winner;
      for (const s of [0.95, 1.05]) look(best[1], best[2], 1, 1, Math.min(3, Math.max(0.33, size * s)));
      const sure = best[0];
      if (sure > SURE) {
        [vx, vy] = [(best[1] - x) * 0.6, (best[2] - y) * 0.6];
        [, x, y, size] = best;
        if (sure > 0.75) { // it changes slowly: a face that turns, other light
          const now = patch(next, x, y, start.w * size, start.h * size).values;
          like = like.map((v, i) => v * 0.85 + now[i] * 0.15);
          const long = Math.sqrt(like.reduce((n, v) => n + v * v, 0)) || 1;
          like = like.map((v) => v / long);
        }
      } else [vx, vy] = [0, 0];
      return { x, y, size, sure };
    },
  };
}
// Leaves out the points that a straight line between their neighbours already gives. fields: how far off is still right.
export function thin(points, fields) {
  if (points.length < 3) return points;
  const out = [points[0]];
  let from = 0;
  for (let i = 2; i < points.length; i++) {
    const [a, b] = [points[from], points[i]];
    const fits = points.slice(from + 1, i).every((p) => Object.entries(fields).every(([k, most]) => Math.abs(a[k] + ((b[k] - a[k]) * (p.t - a.t)) / (b.t - a.t) - p[k]) <= most));
    if (!fits) { out.push(points[i - 1]); from = i - 1; }
  }
  return [...out, points.at(-1)];
}
