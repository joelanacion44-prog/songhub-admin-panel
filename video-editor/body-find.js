// Finds a hand or the face of the person in the video and follows it, with a small AI that runs on this device (MediaPipe). The pictures go nowhere.
import { bareOf } from './kit-panel.js';
import { thin } from './track.js';
import { ringOf } from './vfx-true.js';

const LIBRARY = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.5.0'; const MODELS = 'https://storage.googleapis.com/mediapipe-models';
const SHORT = 360; const STEP = 0.1; const MOST = 220; // the short side of a picture, seconds between two looks, looks for one order
const made = {};
async function start(kind) {
  const { FilesetResolver, HandLandmarker, FaceDetector } = await import(`${LIBRARY}/vision_bundle.mjs`); const files = await FilesetResolver.forVisionTasks(`${LIBRARY}/wasm`);
  const make = (delegate) => (kind === 'hand' ? HandLandmarker.createFromOptions(files, { baseOptions: { modelAssetPath: `${MODELS}/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task`, delegate }, runningMode: 'IMAGE', numHands: 2, minHandDetectionConfidence: 0.4, minHandPresenceConfidence: 0.4 }) : FaceDetector.createFromOptions(files, { baseOptions: { modelAssetPath: `${MODELS}/face_detector/blaze_face_short_range/float16/1/blaze_face_short_range.tflite`, delegate }, runningMode: 'IMAGE', minDetectionConfidence: 0.45 }));
  return make('GPU').catch(() => make('CPU'));
}
const ready = (kind) => { made[kind] ??= start(kind).catch((error) => { made[kind] = null; throw Object.assign(new Error('Hindi makuha ang AI na humahanap ng kamay at mukha. Kailangan ng internet sa unang gamit.'), { cause: error }); }); return made[kind]; };
const mean = (...p) => p.reduce((s, q) => [s[0] + q[0] / p.length, s[1] + q[1] / p.length], [0, 0]);

/** Where the part is in one picture: [{ x, y (% of the picture), size (% of its short side), right }]. */
export function spotsOf(part, result, width, height) {
  const near = Math.min(width, height);
  if (['hand', 'hands', 'finger'].includes(part)) return (result.landmarks || []).map((l, i) => {
    const p = (n) => [l[n].x * width, l[n].y * height]; const palm = mean(p(0), p(5), p(9), p(13), p(17)); const long = Math.hypot(p(0)[0] - p(9)[0], p(0)[1] - p(9)[1]); const wide = Math.hypot(p(5)[0] - p(17)[0], p(5)[1] - p(17)[1]); const big = Math.max(long, wide * 1.3); const [x, y] = part === 'finger' ? p(8) : palm;
    return { x: (x / width) * 100, y: (y / height) * 100, size: ((part === 'finger' ? big * 0.5 : big * 1.15) / near) * 100, pts: l.flatMap((q) => [q.x * 100, q.y * 100]), right: (result.handedness || result.handednesses)?.[i]?.[0]?.categoryName === 'Left' }; // the model takes every picture for one in a mirror
  });
  return (result.detections || []).map(({ boundingBox: b, keypoints: k }) => {
    const p = (n) => [k[n].x * width, k[n].y * height]; const middle = [b.originX + b.width / 2, b.originY + b.height / 2]; let at = middle; let size = b.height; let oval = [b.width * 0.56, b.height * 0.72];
    if (part === 'eyes') { at = mean(p(0), p(1)); size *= 0.45; oval = [b.width * 0.46, b.height * 0.13]; } else if (part === 'mouth') { at = p(3); size *= 0.4; oval = [b.width * 0.2, b.height * 0.1]; } else if (part === 'head') { at = [middle[0], b.originY - b.height * 0.2]; size *= 0.95; oval = [b.width * 0.6, b.height * 0.36]; } else if (part === 'body') { at = [middle[0], b.originY + b.height * 2.1]; size *= 1.5; oval = [b.width * 1.05, b.height * 1.05]; } else if (part === 'behind') { at = [middle[0], b.originY + b.height * 0.9]; size *= 2.4; }
    return { x: (at[0] / width) * 100, y: (at[1] / height) * 100, size: (size / near) * 100, pts: ringOf(...at, ...oval).flatMap(([a, c]) => [(a / width) * 100, (c / height) * 100]), right: false };
  }).sort((a, b) => b.size - a.size);
}

/**
 * Follows a part from a moment on. Gives the lines of points, one for each hand when both are wanted: [{ start, end, points: [{ time, x, y, size }] }], or [] when it is not to be seen.
 * When nothing is there at that moment, the first moment after it counts at which it is, and then any before it (only with look: true).
 */
export async function followBody(ed, { part, side = '', from, to, total, look = true, tell = () => {}, signal }) {
  const hand = ['hand', 'hands', 'finger'].includes(part); tell(hand ? 'Hinahanap ang kamay…' : 'Hinahanap ang mukha…'); const model = await ready(hand ? 'hand' : 'face'); const long = to - from; let out = [];
  await ed.withPictures(async (mediaAt) => {
    const see = async (time) => { signal?.throwIfAborted(); const media = await mediaAt(time); const image = bareOf(ed, media, time, ed.clips[media.index], SHORT); return spotsOf(part, model.detect(image), image.width, image.height); };
    let begin = -1; if ((await see(from)).length) begin = from; else { const tries = []; for (let t = from + 0.25; t < (look ? total : Math.min(total, from + 1.6)); t += tries.length < 12 ? 0.25 : 0.5) tries.push(t); if (look) for (let t = 0; t < from; t += 0.5) tries.push(t); for (const t of tries.slice(0, 90)) if ((await see(t)).length) { begin = t; break; } }
    if (begin < 0) return; const end = Math.min(total, begin + long); const step = Math.max(STEP, (end - begin) / MOST); const trail = new Trail(); let n = 0; const all = Math.ceil((end - begin) / step) + 1;
    for (let t = begin; t <= end + 1e-6; t += step) {
      const time = Math.min(t, total - 0.04); const spots = await see(time); n++; tell(`${hand ? 'Sinusundan ang kamay' : 'Sinusundan ang mukha'}, ${Math.min(99, Math.round((n / all) * 100))}%`);
      trail.see(time, spots);
    }
    out = trail.best(part === 'hands' ? 2 : 1, hand ? side : '').map((points) => ({ start: points[0].time, end: Math.min(end, points.at(-1).time + (points.at(-1).time > end - step * 1.5 ? step : 0.25)), points: smooth(points) }));
  }); return out;
}
/** Every hand keeps a line of its own, so that what follows one never leaps to the other. */
export class Trail {
  lines = [];
  see(time, spots) {
    const free = [...spots]; const pairs = this.lines.filter((l) => time - l.at(-1).time < 0.9).flatMap((l) => free.map((s) => ({ l, s, far: Math.hypot(s.x - l.at(-1).x, s.y - l.at(-1).y) }))).filter((p) => p.far < Math.min(22, 9 + 90 * (time - p.l.at(-1).time))).sort((a, b) => a.far - b.far); const done = new Set();
    for (const { l, s } of pairs) { if (done.has(l) || !free.includes(s)) continue; done.add(l); free.splice(free.indexOf(s), 1); l.push({ time, ...s }); } for (const s of free) this.lines.push([{ time, ...s }]);
  }
  // The ones that are seen longest; side: only of that hand when there is one.
  best(most, side) { const right = (l) => l.filter((p) => p.right).length * 2 > l.length; const all = this.lines.filter((l) => l.length > 1 || this.lines.length === 1); const mine = side ? all.filter((l) => right(l) === (side === 'right')) : all; return (mine.length ? mine : all).sort((a, b) => b.length - a.length || b[0].size - a[0].size).slice(0, most); }
}
// A shaking hand of the model is not a shaking effect.
export function smooth(points) { return points.map((p, i) => { const near = points.slice(Math.max(0, i - 2), i + 3).filter((q) => Math.abs(q.time - p.time) < 0.35); const w = near.map((q) => 1 / (1 + Math.abs(q.time - p.time) * 12)); const sum = w.reduce((a, b) => a + b, 0); const of = (k) => near.reduce((s, q, j) => s + q[k] * w[j], 0) / sum; return { ...p, x: of('x'), y: of('y'), size: of('size'), ...(p.pts && { pts: p.pts.map((_, n) => near.reduce((s, q, j) => s + q.pts[n] * w[j], 0) / sum) }) }; }); }
/** The shape of the hand or the head at every look, for an effect that wraps it: body of vfx-true.js. */
export const shapeIn = ({ start, points }, ring) => ({ ...(ring && { ring: true }), at: points.map((p) => [Math.round((p.time - start) * 1000) / 1000, ...p.pts.map((n) => Math.round(n * 10) / 10)]) });
/** The points as those of a part of the timeline. big: how large it is against the hand or the face. */
export const keysOf = ({ start, points }, big, lift = 0) => thin(points.map((p) => ({ t: p.time - start, x: p.x, y: p.y - p.size * lift, size: Math.max(2, p.size * big), angle: 0, opacity: 1, line: true })), { x: 0.5, y: 0.5, size: 0.8 });
