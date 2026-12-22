// Keeps the person in the picture when a video is cropped to another shape.
import { poseAt } from './timeline.js';

// How far to move the picture (-100 to 100) so that a point of it, 0 to 1 along one side, comes to the middle. size: that side of the picture as drawn; frame: that side of the video.
export const shiftFor = (point, size, frame) => (size - frame < 1 ? 0 : Math.max(-100, Math.min(100, (-(point - 0.5) * size * 200) / (size - frame))));

const STILL = 14; // smaller moves are left alone, so that the picture does not sway
const PAN = 0.7; // seconds

// samples: [{ t, x, y }] in source seconds, null where nobody was seen. Returns the clip with keyframes.
export function followClip(clip, samples) {
  const seen = samples.filter((s) => s.x !== null);
  if (!seen.length) return clip;
  const middle = (list) => [...list].sort((a, b) => a - b)[Math.floor(list.length / 2)];
  // The middle of three neighbours, against single wrong answers.
  const calm = seen.map((s, i) => { const near = seen.slice(Math.max(0, i - 1), i + 2); return { t: s.t, x: middle(near.map((n) => n.x)), y: middle(near.map((n) => n.y)) }; });
  let now = calm[0];
  const path = [{ ...now, t: clip.in }];
  for (const [i, s] of calm.entries()) {
    const far = Math.max(Math.abs(s.x - now.x), Math.abs(s.y - now.y));
    if (far < STILL) continue;
    const before = calm[i - 1]?.t ?? clip.in;
    // A big jump is a cut in the footage or another speaker: the picture jumps too.
    const start = Math.max(path.at(-1).t + 0.02, far > 70 ? s.t - 0.06 : before);
    path.push({ ...now, t: start }, { ...s, t: Math.max(start + 0.04, far > 70 ? s.t : start + PAN) });
    now = s;
  }
  const last = path.filter((p) => p.t <= clip.out);
  if (last.length === 1 && !clip.keys?.length) return { ...clip, x: last[0].x, y: last[0].y };
  const at = (t) => poseAt({ keys: last.map(({ t: time, x, y }) => ({ t: time, x, y })) }, t);
  const times = [...new Set([...last.map((p) => p.t), ...(clip.keys || []).map((k) => k.t)])].sort((a, b) => a - b);
  return { ...clip, keys: times.map((t) => { const { x, y } = at(t); return { ...poseAt(clip, t), x, y, t }; }) };
}
