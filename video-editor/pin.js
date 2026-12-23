// Keeps covers, and parts that follow something, on the footage they were put on when the clips change.
import { moved } from './glide.js';
import { steadyAt } from './steady.js';
import { lengthOf, poseAt, startOf, totalOf } from './timeline.js';
import { thin } from './track.js';

export const sticks = (part) => part.kind === 'cover' || Boolean(part.keys?.some((k) => k.line));
const STEP = 0.05;
const TINY = 0.0005;

// Returns, for a moment of the new timeline, the moment of the old one that showed the same footage, or null.
// made: { clip id: { at, rate } } for new clips that came from the footage of the old timeline: a still picture or a clip that was reversed.
function backOf(before, after, made) {
  const starts = before.map((_, i) => startOf(before, i));
  return (clip, elapsed) => {
    if (made[clip.id]) return made[clip.id].at + elapsed * made[clip.id].rate;
    const source = clip.in + elapsed * clip.speed;
    let [found, best] = [-1, Infinity];
    before.forEach((c, i) => {
      if (c.src !== clip.src) return;
      // A clip that was made longer shows more than there was: the nearest moment is used, because something hidden must stay hidden.
      const far = Math.max(0, c.in - source, source - c.out) + (c.id === clip.id ? 0 : 1e-5);
      if (far < best) [found, best] = [i, far];
    });
    if (found < 0) return null;
    const old = before[found];
    return starts[found] + Math.min(lengthOf(old) - TINY, Math.max(0, (source - old.in) / old.speed));
  };
}

// part -> the parts it becomes. newId is given for parts that have an id.
export function stick(before, after, parts, { made = {}, newId } = {}) {
  const back = backOf(before, after, made);
  const total = totalOf(after);
  return parts.flatMap((part) => {
    if (!sticks(part)) return [part];
    const covers = (old) => old !== null && old >= part.start - 1e-6 && old < part.end - 1e-6;
    const runs = [];
    let run = null;
    after.forEach((clip, i) => {
      const [start, long] = [startOf(after, i), lengthOf(clip)];
      const put = (e) => run.push({ time: start + e, old: back(clip, e) });
      const edge = (a, b, on) => { let [lo, hi] = [a, b]; for (let n = 0; n < 12; n++) { const m = (lo + hi) / 2; if (covers(back(clip, m)) === on) lo = m; else hi = m; } return on ? lo : hi; };
      let last = null;
      const count = Math.max(1, Math.ceil(long / STEP));
      for (let n = 0; n <= count; n++) {
        const e = Math.min(long - TINY, (n * long) / count);
        const on = covers(back(clip, e));
        if (on && !run) { runs.push(run = []); if (last !== null) put(edge(last, e, false)); }
        if (!on && run) { if (last !== null) put(edge(last, e, true)); run = null; }
        if (run) put(e);
        last = e;
      }
    });
    return runs.filter((r) => r.at(-1).time - r[0].time > 0.01).map((r, n) => {
      const [first, last] = [r[0], r.at(-1)];
      const start = first.time < 0.002 ? 0 : first.time;
      const end = Math.min(total, last.time + TINY);
      const by = first.time - first.old;
      const own = n ? { id: newId?.() } : {};
      if (r.every((p) => Math.abs(p.time - p.old - by) < 0.004)) { // the same piece, maybe somewhere else or shorter
        const whole = Math.abs(first.old - part.start) < 0.004 && Math.abs(last.old - part.end) < 0.004;
        if (whole && Math.abs(by) < 0.004) return part;
        if (!part.keys?.length) return { ...part, ...(part.id && own), ...(part.kind !== 'image' && part.in !== undefined && { in: part.in + first.old - part.start }), start, end };
      }
      const keys = part.keys?.length ? thin(r.map((p) => { const { x, y, size, angle = 0, opacity = 1 } = moved(part, p.old); return { t: p.time - start, x, y, size, angle, opacity, line: true }; }), { x: 0.15, y: 0.15, size: 0.15, angle: 0.5, opacity: 0.02 }) : part.keys;
      return { ...part, ...(part.id && own), ...(part.kind !== 'image' && part.in !== undefined && { in: Math.max(0, part.in + first.old - part.start) }), start, end, ...(keys && { keys }) };
    });
  });
}

/* ---------- where it is on the picture of the clip ---------- */

const NONE = { zoom: 1, x: 0, y: 0, angle: 0 };
// The same placing as in draw.js: from the middle of the footage to the frame of the video.
function placing(clip, size, given, W, H) {
  const pose = { ...NONE, ...given };
  const { rotate = 0, flip = false } = clip;
  const [mw, mh] = rotate % 180 ? [size.h, size.w] : [size.w, size.h];
  const scale = Math[clip.fit === 'blur' ? 'min' : 'max'](W / mw, H / mh) * pose.zoom;
  const [r, a] = [(rotate * Math.PI) / 180, (pose.angle * Math.PI) / 180];
  const f = flip ? -1 : 1;
  const [cr, sr, ca, sa] = [Math.cos(r), Math.sin(r), Math.cos(a), Math.sin(a)];
  const [x, y] = [W / 2 + ((pose.x / 100) * Math.abs(mw * scale - W)) / 2, H / 2 + ((pose.y / 100) * Math.abs(mh * scale - H)) / 2];
  const m = [ca * f * cr - sa * sr, -ca * f * sr - sa * cr, sa * f * cr + ca * sr, -sa * f * sr + ca * cr];
  const { steady } = pose;
  if (!steady) return { scale, x, y, m };
  const by = size.w * scale * steady.zoom;
  const [c, s] = [Math.cos(steady.a), Math.sin(steady.a)];
  return {
    scale: scale * steady.zoom, x: x + (m[0] * steady.x + m[1] * steady.y) * by, y: y + (m[2] * steady.x + m[3] * steady.y) * by,
    m: [m[0] * c + m[1] * s, m[1] * c - m[0] * s, m[2] * c + m[3] * s, m[3] * c - m[2] * s],
  };
}
// Puts { x, y, size, angle } where the same spot of the footage is. from, to: { clip, pose, frame }, frame is width / height of the video.
export function carry(spot, size, from, to) {
  const H = 1000;
  const [a, b] = [placing(from.clip, size, from.pose, from.frame * H, H), placing(to.clip, size, to.pose, to.frame * H, H)];
  const times = b.scale / (a.scale || 1e-6);
  // Both are only turned and mirrored, so the way back is the matrix on its side.
  const over = ([u, v]) => { const [p, q] = [a.m[0] * u + a.m[2] * v, a.m[1] * u + a.m[3] * v]; return [b.m[0] * p + b.m[1] * q, b.m[2] * p + b.m[3] * q]; };
  const [dx, dy] = over([((spot.x ?? 50) / 100) * from.frame * H - a.x, (spot.y / 100) * H - a.y]);
  const turn = ((spot.angle || 0) * Math.PI) / 180;
  const [ux, uy] = over([Math.cos(turn), Math.sin(turn)]);
  return { x: ((b.x + dx * times) / (to.frame * H)) * 100, y: ((b.y + dy * times) / H) * 100, size: (spot.size * times * from.frame) / to.frame, angle: Math.round((Math.atan2(uy, ux) * 1800) / Math.PI) / 10 };
}
// A cover without movement lies still over what shakes; on the steady picture it stays still too, and only grows with it.
const poseIn = (clip, source, { w, h }, still) => { const steady = steadyAt(clip, source, w, h); return { ...poseAt(clip, source), steady: steady && still ? { x: 0, y: 0, a: 0, zoom: steady.zoom } : steady }; };
const PLACED = ['zoom', 'x', 'y', 'angle', 'rotate', 'flip', 'fit', 'keys', 'steady', 'steadyPower', 'held'];
const known = new WeakMap();
const placedAs = (c) => { if (!known.has(c)) known.set(c, JSON.stringify(PLACED.map((k) => c[k] || null))); return known.get(c); };

// Moves the covers along when clips were zoomed, turned or moved, or when the video got another shape. sizeOf(src): { w, h }.
export function carryAll(before, after, parts, sizeOf, frame) {
  const olds = new Map(before.map((c) => [c.id, c]));
  if (after.every((c) => olds.has(c.id) && placedAs(olds.get(c.id)) === placedAs(c)) && parts.every((p) => !sticks(p) || p.frame === frame)) return parts;
  const oldOf = (c, source) => {
    const same = olds.get(c.id);
    // The points of a picture count from its start, so those of a shorter one or of a piece are not the same moments.
    if (c.kind === 'image' && same?.out !== c.out) return c;
     return same ? (same.src === c.src ? same : c) : before.find((o) => o.src === c.src && source >= o.in && source <= o.out) || c;
  };
  return parts.map((part) => {
    if (!sticks(part)) return part;
    const from = part.frame || frame;
    const shaped = Math.abs(from - frame) > 0.005;
    const points = [];
    let differs = shaped;
    after.forEach((clip, i) => {
      const start = startOf(after, i);
      const [a, b] = [Math.max(part.start, start), Math.min(part.end, start + lengthOf(clip)) - TINY];
      const size = sizeOf(clip.src);
      if (b <= a || !size) return;
      const many = Math.max(1, Math.ceil((b - a) / STEP));
      for (let n = 0; n <= many; n++) {
        const time = a + ((b - a) * n) / many;
        const source = clip.in + (time - start) * clip.speed;
        const old = oldOf(clip, source);
        const spot = moved(part, time);
        const same = !shaped && placedAs(old) === placedAs(clip);
        if (!same) differs = true;
        const now = same ? {} : carry(spot, size, { clip: old, pose: poseIn(old, source, size, !part.keys?.length), frame: from }, { clip, pose: poseIn(clip, source, size, !part.keys?.length), frame });
        const { x = 50, y, size: wide, angle = 0, opacity = 1 } = { ...spot, ...now };
        points.push({ t: time - part.start, x, y, size: wide, angle, opacity, line: true });
      }
    });
    if (!differs || !points.length) return part.frame === frame ? part : { ...part, frame };
    const [first] = points;
    const still = !part.keys?.length && points.every((p) => ['x', 'y', 'size', 'angle'].every((k) => Math.abs(p[k] - first[k]) < 0.05));
    const { x, y, size, angle } = first;
    return still ? { ...part, frame, x, y, size, angle } : { ...part, frame, keys: thin(points, { x: 0.15, y: 0.15, size: 0.15, angle: 0.5, opacity: 0.02 }) };
  });
}
