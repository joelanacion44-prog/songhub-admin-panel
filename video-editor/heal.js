// Fills a hole in a picture with what is around it, so that a thing or a spot looks as if it was never there.
// It looks for patches that fit, first in a tiny copy and then in larger ones, and copies the real pixels from there.
const R = 3; // a patch is 7 x 7
let seed = 7;
const chance = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };

const half = ({ rgb, hole, w, h }) => {
  const [W, H] = [w >> 1, h >> 1];
  const out = { rgb: new Float32Array(W * H * 3), hole: new Uint8Array(W * H), w: W, h: H };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const sum = [0, 0, 0];
    let n = 0;
    for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
      const i = (y * 2 + dy) * w + x * 2 + dx;
      if (hole[i]) { out.hole[y * W + x] = 1; continue; }
      n++;
      for (let k = 0; k < 3; k++) sum[k] += rgb[i * 3 + k];
    }
    for (let k = 0; k < 3; k++) out.rgb[(y * W + x) * 3 + k] = n ? sum[k] / n : 0;
  }
  return out;
};
// From the edge inwards, every pixel the mean of what is known next to it.
function spread({ rgb, hole, w, h }) {
  const known = Uint8Array.from(hole, (v) => 1 - v);
  for (let left = true; left;) {
    left = false;
    const now = [];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (known[i]) continue;
      const sum = [0, 0, 0];
      let n = 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const [a, b] = [x + dx, y + dy];
        if (a < 0 || b < 0 || a >= w || b >= h || !known[b * w + a]) continue;
        for (let k = 0; k < 3; k++) sum[k] += rgb[(b * w + a) * 3 + k];
        n++;
      }
      if (n) now.push([i, sum.map((v) => v / n)]);
    }
    for (const [i, c] of now) { rgb.set(c, i * 3); known[i] = 1; left = true; }
  }
}

function search(level, near) {
  const { rgb, hole, w, h } = level;
  const inside = (x, y) => x >= R && y >= R && x < w - R && y < h - R;
  // Good places to copy from: the whole patch is known.
  const good = new Uint8Array(w * h);
  const places = [];
  const count = new Int32Array((w + 1) * (h + 1));
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) count[(y + 1) * (w + 1) + x + 1] = hole[y * w + x] + count[y * (w + 1) + x + 1] + count[(y + 1) * (w + 1) + x] - count[y * (w + 1) + x];
  const holes = (x0, y0, x1, y1) => count[y1 * (w + 1) + x1] - count[y0 * (w + 1) + x1] - count[y1 * (w + 1) + x0] + count[y0 * (w + 1) + x0];
  for (let y = R; y < h - R; y++) for (let x = R; x < w - R; x++) if (!holes(x - R, y - R, x + R + 1, y + R + 1)) { good[y * w + x] = 1; places.push(y * w + x); }
  if (places.length < 12) return null;
  const targets = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (holes(Math.max(0, x - R), Math.max(0, y - R), Math.min(w, x + R + 1), Math.min(h, y + R + 1))) targets.push(y * w + x);
  const map = near || new Int32Array(w * h).fill(-1);
  const cost = new Float32Array(w * h);
  const far = (t, s, most) => {
    const [tx, ty, sx, sy] = [t % w, Math.floor(t / w), s % w, Math.floor(s / w)];
    let [sum, n] = [0, 0];
    for (let dy = -R; dy <= R; dy++) {
      const y = ty + dy;
      if (y < 0 || y >= h) continue;
      for (let dx = -R; dx <= R; dx++) {
        const x = tx + dx;
        if (x < 0 || x >= w) continue;
        const [a, b] = [(y * w + x) * 3, ((sy + dy) * w + sx + dx) * 3];
        const f = hole[y * w + x] ? 0.6 : 1.6; // what is really there counts more than what was guessed
        sum += f * ((rgb[a] - rgb[b]) ** 2 + (rgb[a + 1] - rgb[b + 1]) ** 2 + (rgb[a + 2] - rgb[b + 2]) ** 2);
        n += f;
      }
      if (sum / 78 > most) return Infinity;
    }
    return sum / n;
  };
  for (const t of targets) { if (map[t] < 0 || !good[map[t]]) map[t] = places[Math.floor(chance() * places.length)]; }
  const rounds = near ? 3 : 7;
  for (let round = 0; round < rounds; round++) {
    for (const t of targets) cost[t] = far(t, map[t], Infinity);
    for (let pass = 0; pass < 3; pass++) {
      const back = pass % 2;
      const step = back ? 1 : -1;
      for (let n = 0; n < targets.length; n++) {
        const t = targets[back ? targets.length - 1 - n : n];
        const attempt = (s) => { if (s >= 0 && s < good.length && good[s] && s !== map[t]) { const c = far(t, s, cost[t]); if (c < cost[t]) { cost[t] = c; map[t] = s; } } };
        for (const by of [step, step * w]) { const next = t + by; if (next >= 0 && next < map.length && map[next] >= 0) attempt(map[next] - by); }
        for (let reach = Math.max(w, h); reach >= 1; reach /= 2) {
          const [x, y] = [Math.round((map[t] % w) + (chance() * 2 - 1) * reach), Math.round(Math.floor(map[t] / w) + (chance() * 2 - 1) * reach)];
          if (inside(x, y)) attempt(y * w + x);
        }
      }
    }
    // Every pixel of the hole becomes what the patches over it say.
    const [sum, all] = [new Float32Array(rgb.length), new Float32Array(w * h)];
    for (const t of targets) {
      const [tx, ty] = [t % w, Math.floor(t / w)];
      const f = 1 / (30 + cost[t]);
      for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
        const [x, y] = [tx + dx, ty + dy];
        if (x < 0 || y < 0 || x >= w || y >= h) continue;
        const i = y * w + x;
        if (!hole[i]) continue;
        const s = (map[t] + dy * w + dx) * 3;
        for (let k = 0; k < 3; k++) sum[i * 3 + k] += rgb[s + k] * f;
        all[i] += f;
      }
    }
    for (let i = 0; i < all.length; i++) if (hole[i] && all[i]) for (let k = 0; k < 3; k++) rgb[i * 3 + k] = sum[i * 3 + k] / all[i];
  }
  return map;
}

const MOST = 200; // the longer side of the copy in which it searches
// picture: ImageData; mask: ImageData of the same size, where the alpha says what goes away. Changes the picture.
export function fillHole(picture, mask) {
  seed = 7;
  const { data, width, height } = picture;
  const scale = Math.min(1, MOST / Math.max(width, height));
  const [w, h] = [Math.max(16, Math.round(width * scale)), Math.max(16, Math.round(height * scale))];
  const first = { rgb: new Float32Array(w * h * 3), hole: new Uint8Array(w * h), w, h };
  const seen = new Float32Array(w * h);
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const i = Math.min(h - 1, Math.floor((y * h) / height)) * w + Math.min(w - 1, Math.floor((x * w) / width));
    const from = (y * width + x) * 4;
    if (mask.data[from + 3] > 20) { first.hole[i] = 1; continue; }
    seen[i]++;
    for (let k = 0; k < 3; k++) first.rgb[i * 3 + k] += data[from + k];
  }
  for (let i = 0; i < seen.length; i++) if (seen[i]) for (let k = 0; k < 3; k++) first.rgb[i * 3 + k] /= seen[i];
  const levels = [first];
  while (Math.min(levels.at(-1).w, levels.at(-1).h) > 44) levels.push(half(levels.at(-1)));
  let map = null;
  for (let n = levels.length - 1; n >= 0; n--) {
    const level = levels[n];
    if (n === levels.length - 1 || !map) spread(level);
    let near = null;
    if (map) {
      const small = levels[n + 1];
      near = new Int32Array(level.w * level.h).fill(-1);
      for (let y = 0; y < level.h; y++) for (let x = 0; x < level.w; x++) {
        const from = map[Math.min(small.h - 1, y >> 1) * small.w + Math.min(small.w - 1, x >> 1)];
        const i = y * level.w + x;
        if (from >= 0) near[i] = Math.min(level.h - 1, Math.floor(from / small.w) * 2 + (y & 1)) * level.w + Math.min(level.w - 1, (from % small.w) * 2 + (x & 1));
        if (level.hole[i]) for (let k = 0; k < 3; k++) level.rgb[i * 3 + k] = small.rgb[(Math.min(small.h - 1, y >> 1) * small.w + Math.min(small.w - 1, x >> 1)) * 3 + k];
      }
    }
    map = search(level, near) || (n ? null : map);
  }
  // The real pixels from the places that were found; between two of them they flow into each other.
  const old = new Uint8ClampedArray(data);
  const [bx, by] = [width / w, height / h];
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const to = (y * width + x) * 4;
    if (mask.data[to + 3] <= 20) continue;
    const [u, v] = [(x + 0.5) / bx - 0.5, (y + 0.5) / by - 0.5];
    const [x0, y0] = [Math.floor(u), Math.floor(v)];
    const sum = [0, 0, 0];
    let all = 0;
    for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
      const [lx, ly] = [Math.max(0, Math.min(w - 1, x0 + dx)), Math.max(0, Math.min(h - 1, y0 + dy))];
      const f = (dx ? u - x0 : 1 - u + x0) * (dy ? v - y0 : 1 - v + y0) + 1e-4;
      const s = map ? map[ly * w + lx] : -1;
      const a = s < 0 ? 0 : Math.round(x + ((s % w) - lx) * bx);
      const b = s < 0 ? 0 : Math.round(y + (Math.floor(s / w) - ly) * by);
      const from = (b * width + a) * 4;
      const real = s >= 0 && scale < 0.999 && a >= 0 && b >= 0 && a < width && b < height && mask.data[from + 3] <= 20;
      for (let k = 0; k < 3; k++) sum[k] += f * (real ? old[from + k] : first.rgb[(ly * w + lx) * 3 + k]);
      all += f;
    }
    for (let k = 0; k < 3; k++) data[to + k] = sum[k] / all;
    data[to + 3] = 255;
  }
  return picture;
}
