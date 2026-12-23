// Takes the shaking out of a video. The movement of the camera is measured once, frame by frame, and kept in the clip
// as short text; the strength only decides how much of it is smoothed away, so it can be changed at once.
export const POWERS = [['', 'Hindi'], ['soft', 'Banayad'], ['strong', 'Malakas'], ['lock', 'Parang may tripod']];
const HOW = { soft: [0.35, 1.12], strong: [1, 1.28], lock: [4, 1.5] }; // seconds that are smoothed together, and how far it may zoom in
export const LONGEST = 120; // seconds of footage

/* ---------- the path as text ---------- */

// path: [{ t, x, y, a }]: x and y are in widths of the picture, a in radians, all of them added up from the start.
const [TICK, FINE] = [10000, 40000];
export function pack(path) {
  const [base] = path;
  const numbers = new Int16Array(path.length * 4);
  const last = [0, 0, 0, 0];
  path.forEach((p, i) => [Math.round((p.t - base.t) * TICK), ...[p.x, p.y, p.a].map((v) => Math.round(v * FINE))].forEach((v, k) => {
    const step = Math.max(-32767, Math.min(32767, v - last[k]));
    numbers[i * 4 + k] = step;
    last[k] += step;
  }));
  const bytes = new Uint8Array(numbers.buffer);
  let text = '';
  for (let i = 0; i < bytes.length; i += 4096) text += String.fromCharCode(...bytes.subarray(i, i + 4096));
  return `${base.t.toFixed(4)}|${btoa(text)}`;
}
export function unpack(text) {
  const [base, data] = text.split('|');
  const numbers = new Int16Array(Uint8Array.from(atob(data), (c) => c.charCodeAt(0)).buffer);
  const sum = [0, 0, 0, 0];
  return Array.from({ length: numbers.length / 4 }, (_, i) => {
    for (let k = 0; k < 4; k++) sum[k] += numbers[i * 4 + k];
    return { t: Number(base) + sum[0] / TICK, x: sum[1] / FINE, y: sum[2] / FINE, a: sum[3] / FINE };
  });
}
// The path of the same footage played backwards; out is the end of the clip in the old file.
export function backwards(text, out) {
  const path = unpack(text);
  return pack(path.map((p, i) => ({ ...p, t: Math.max(0, out - (path[i + 1]?.t ?? p.t + 1 / 30)) })).reverse());
}

/* ---------- from the path to what is moved ---------- */

function smooth(values, times, sigma) {
  let from = 0;
  return values.map((_, i) => {
    while (times[i] - times[from] > sigma * 2.5) from++;
    let [sum, all] = [0, 0];
    for (let k = from; k < values.length && times[k] - times[i] <= sigma * 2.5; k++) {
      const w = Math.exp(-0.5 * ((times[k] - times[i]) / sigma) ** 2);
      sum += values[k] * w;
      all += w;
    }
    return sum / all;
  });
}
// How far a picture has to be enlarged so that no edge shows when it is moved like this. tall: height / width.
function needed({ x, y, a }, tall) {
  const [c, s] = [Math.cos(-a), Math.sin(-a)];
  let [low, high] = [1, 3];
  const fits = (z) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].every(([u, v]) => {
    const [px, py] = [u / 2 / z - x, (v * tall) / 2 / z - y];
    return Math.abs(px * c - py * s) <= 0.5 + 1e-6 && Math.abs(px * s + py * c) <= tall / 2 + 1e-6;
  });
  if (fits(1)) return 1;
  for (let i = 0; i < 12; i++) { const m = (low + high) / 2; if (fits(m)) high = m; else low = m; }
  return high;
}
export function plan(path, power, tall) {
  const [seconds, most] = HOW[power] || HOW.soft;
  const times = path.map((p) => p.t);
  const lanes = ['x', 'y', 'a'].map((k) => path.map((p) => p[k]));
  let moves = [];
  let zoom = 1;
  for (let sigma = seconds; sigma > 0.02; sigma *= 0.75) { // less smooth when it would zoom in too much
    const [x, y, a] = lanes.map((v) => { const s = smooth(v, times, sigma); return s.map((n, i) => n - v[i]); });
    moves = x.map((_, i) => ({ x: x[i], y: y[i], a: a[i] }));
    zoom = moves.reduce((n, m) => Math.max(n, needed(m, tall)), 1);
    if (zoom <= most) break;
  }
  if (zoom > most) { zoom = 1; moves = moves.map(() => ({ x: 0, y: 0, a: 0 })); }
  return { times, moves, zoom };
}
const plans = new Map();
// How the picture of a clip is moved at a time in its file: { x, y, a, zoom }, or null. A still picture keeps the one it was made with.
export function steadyAt(clip, source, w, h) {
  if (clip.held) return clip.held;
  if (!clip.steady || !clip.steadyPower || !w) return null;
  const key = `${clip.steadyPower} ${(h / w).toFixed(3)} ${clip.steady}`;
  let found = plans.get(key);
  if (!found) {
    try { found = plan(unpack(clip.steady), clip.steadyPower, h / w); } catch { found = { times: [] }; }
    if (plans.size > 40) plans.delete(plans.keys().next().value);
    plans.set(key, found);
  }
  const { times, moves, zoom } = found;
  if (!times.length) return null;
  let [low, high] = [0, times.length - 1];
  while (low < high) { const m = (low + high + 1) >> 1; if (times[m] <= source + 0.0006) low = m; else high = m - 1; } // the frame that is on screen
  return { ...moves[low], zoom };
}

/* ---------- measuring the camera ---------- */

const half = ({ grey, width, height }) => {
  const [w, h] = [width >> 1, height >> 1];
  const out = new Float32Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * 2 * width + x * 2; out[y * w + x] = (grey[i] + grey[i + 1] + grey[i + width] + grey[i + width + 1]) / 4; }
  return { grey: out, width: w, height: h };
};
export function levelsOf(picture) { // from fine to rough
  const out = [picture];
  while (out.length < 4 && Math.min(out.at(-1).width, out.at(-1).height) >= 40) out.push(half(out.at(-1)));
  return out;
}
// Where everything in picture a went in picture b: { x, y, a } in widths and radians around the middle, and miss, how badly it fits.
// What moves by itself, like a person, counts less and less, so that the background decides.
export function motionBetween(a, b) {
  let [dx, dy, turn, miss] = [0, 0, 0, 0]; // dx and dy in widths
  for (let n = Math.min(a.length, b.length) - 1; n >= 0; n--) {
    const { grey: A, width: w, height: h } = a[n];
    const B = b[n].grey;
    const [mx, my] = [(w - 1) / 2, (h - 1) / 2];
    const edge = Math.max(2, Math.round(Math.min(w, h) * 0.06));
    let spread = 24;
    for (let round = 0; round < (n ? 7 : 5); round++) {
      const [c, s] = [Math.cos(turn), Math.sin(turn)];
      const m = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]; // sums for x, y, turn and brightness
      let [off, all] = [0, 0];
      for (let y = edge; y < h - edge; y++) for (let x = edge; x < w - edge; x++) {
        const [px, py] = [x - mx, y - my];
        const [u, v] = [c * px - s * py + mx + dx * w, s * px + c * py + my + dy * w];
        if (u < 0 || v < 0 || u >= w - 1 || v >= h - 1) continue;
        const [iu, iv] = [Math.floor(u), Math.floor(v)];
        const [fu, fv] = [u - iu, v - iv];
        const k = iv * w + iu;
        const seen = (B[k] * (1 - fu) + B[k + 1] * fu) * (1 - fv) + (B[k + w] * (1 - fu) + B[k + w + 1] * fu) * fv;
        const i = y * w + x;
        const gx = (B[k + 1] - B[k]) * (1 - fv) + (B[k + w + 1] - B[k + w]) * fv;
        const gy = (B[k + w] - B[k]) * (1 - fu) + (B[k + w + 1] - B[k + 1]) * fu;
        const r = seen - A[i];
        const gt = gx * (-s * px - c * py) + gy * (c * px - s * py);
        const q = 1 + (r / spread) ** 2;
        const f = 1 / (q * q);
        m[0] += f * gx * gx; m[1] += f * gx * gy; m[2] += f * gx * gt; m[3] += f * gx;
        m[4] += f * gy * gy; m[5] += f * gy * gt; m[6] += f * gy;
        m[7] += f * gt * gt; m[8] += f * gt; m[9] += f;
        m[10] += f * gx * r; m[11] += f * gy * r; m[12] += f * gt * r; m[13] += f * r;
        off += Math.min(60, Math.abs(r));
        all++;
      }
      if (!all) return { x: 0, y: 0, a: 0, miss: 99 };
      miss = off / all;
      const by = solve([[m[0], m[1], m[2], m[3], m[10]], [m[1], m[4], m[5], m[6], m[11]], [m[2], m[5], m[7], m[8], m[12]], [m[3], m[6], m[8], m[9], m[13]]]);
      if (!by) break; // nothing to hold on to
      dx -= by[0] / w; dy -= by[1] / w; turn -= by[2];
      spread = Math.max(5, Math.min(spread, miss * 2.2));
      if (Math.abs(by[0]) + Math.abs(by[1]) < 0.01 && Math.abs(by[2]) * w < 0.01) break;
    }
  }
  if (!(Math.abs(dx) < 0.35 && Math.abs(dy) < 0.35 && Math.abs(turn) < 0.35)) return { x: 0, y: 0, a: 0, miss: 99 };
  return { x: dx, y: dy, a: turn, miss };
}
function solve(rows) {
  const n = rows.length;
  for (let i = 0; i < n; i++) {
    let top = i;
    for (let k = i + 1; k < n; k++) if (Math.abs(rows[k][i]) > Math.abs(rows[top][i])) top = k;
    if (Math.abs(rows[top][i]) < 1e-3) return null;
    [rows[i], rows[top]] = [rows[top], rows[i]];
    for (let k = 0; k < n; k++) if (k !== i) { const f = rows[k][i] / rows[i][i]; for (let j = i; j <= n; j++) rows[k][j] -= f * rows[i][j]; }
  }
  return rows.map((r, i) => r[n] / r[i]);
}

// Reads every frame of a part of a video. Returns the path as text.
export async function measure(file, from, to, { signal, onProgress }) {
  const sorry = (text) => { throw new Error(text); };
  if (!('VideoDecoder' in window)) sorry('Hindi kaya ng browser na ito ang pampatatag. Gamitin ang Chrome, Edge o Brave.');
  const mb = await import('./vendor/mediabunny.js');
  const input = new mb.Input({ formats: mb.ALL_FORMATS, source: new mb.BlobSource(new Blob([file])) });
  try {
    const track = await input.getPrimaryVideoTrack().catch(() => null);
    if (!track || !await track.canDecode()) sorry('Hindi mabasa ng browser ang bawat larawan ng video na ito.');
    const [w, h] = [track.displayWidth, track.displayHeight];
    const scale = 144 / Math.max(w, h);
    const ctx = Object.assign(document.createElement('canvas'), { width: Math.max(24, Math.round(w * scale)), height: Math.max(24, Math.round(h * scale)) }).getContext('2d', { willReadFrequently: true });
    const { width, height } = ctx.canvas;
    const sink = new mb.CanvasSink(track, { poolSize: 2, width: width * 2, height: height * 2, fit: 'fill' });
    const path = [];
    let before = null;
    let shown = performance.now();
    for await (const { canvas, timestamp } of sink.canvases(from, to)) {
      signal?.throwIfAborted();
      ctx.drawImage(canvas, 0, 0, width, height);
      const { data } = ctx.getImageData(0, 0, width, height);
      const grey = new Float32Array(width * height);
      for (let i = 0; i < grey.length; i++) grey[i] = data[i * 4] * 0.3 + data[i * 4 + 1] * 0.59 + data[i * 4 + 2] * 0.11;
      const now = levelsOf({ grey, width, height });
      const last = path.at(-1) || { x: 0, y: 0, a: 0 };
      const by = before ? motionBetween(before, now) : { x: 0, y: 0, a: 0, miss: 0 };
      const cut = by.miss > 28; // another shot: the camera did not move from one to the other
      path.push({ t: timestamp, x: last.x + (cut ? 0 : by.x), y: last.y + (cut ? 0 : by.y), a: last.a + (cut ? 0 : by.a) });
      before = now;
      if (performance.now() - shown > 120) { onProgress?.(Math.min(0.99, (timestamp - from) / (to - from))); await new Promise((r) => { setTimeout(r); }); shown = performance.now(); }
    }
    if (path.length < 3) sorry('Masyadong maikli ang clip para patatagin.');
    return pack(path);
  } finally { input.dispose(); }
}
// How much a path shakes, in thousandths of the width per frame.
export function shaking(text) {
  const path = unpack(text);
  let sum = 0;
  for (let i = 2; i < path.length; i++) sum += Math.hypot(path[i].x - 2 * path[i - 1].x + path[i - 2].x, path[i].y - 2 * path[i - 1].y + path[i - 2].y);
  return (sum / Math.max(1, path.length - 2)) * 1000;
}

// Measures the clips that need it and gives every one this strength. Returns { count, still }: still when there was little to take away.
const measured = new Map(); // file and part -> its path, for clips that are used twice or undone
export async function steadyClips(ed, ids, power, { signal, tell }) {
  const film = ed.clips.filter((c) => ids.includes(c.id) && c.kind === 'video');
  if (!film.length) throw new Error('Para sa video lang ito. Larawan ang nasa linya.');
  const paths = new Map();
  if (power) {
    if (film.some((c) => c.out - c.in > LONGEST)) throw new Error(`Hanggang ${LONGEST / 60} minuto bawat clip ang kayang patatagin. Hatiin muna ang clip.`);
    for (const [i, c] of film.entries()) {
      if (c.steady && covers(c)) { paths.set(c.id, c.steady); continue; }
      const key = `${c.src} ${c.in} ${c.out}`;
      if (!measured.has(key)) measured.set(key, await measure(ed.sources.get(c.src).file, c.in, c.out, { signal, onProgress: (p) => tell?.(`Sinusukat ang alog${film.length > 1 ? ` ng clip ${i + 1} sa ${film.length}` : ''}, ${Math.round(p * 100)}%`) }));
      paths.set(c.id, measured.get(key));
    }
  }
  signal?.throwIfAborted();
  ed.setClips(ed.clips.map((c) => (!film.some((f) => f.id === c.id) ? c : power ? { ...c, steady: paths.get(c.id), steadyPower: power } : { ...c, steady: '', steadyPower: '' })), ed.player.time);
  return { count: film.length, still: [...paths.values()].every((p) => shaking(p) < 0.5) };
}
function covers(c) {
  try { const path = unpack(c.steady); return path[0].t <= c.in + 0.1 && path.at(-1).t >= c.out - 0.15; } catch { return false; }
}
export const steadySay = ({ count, still }, power) => (!power ? 'Ibinalik ang dating galaw ng camera' : still ? 'Halos hindi maalog ang video na ito, kaya kaunti lang ang magbabago' : `Pinatatag${count > 1 ? ` ang ${count} clip` : ' ang video'}. Lumapit nang kaunti ang kuha para walang gilid na makita`);
