// Finds the strongest parts of a video on the device itself: movement, sharpness and loudness, measured part by part. No AI service is asked.
import { dropRange, lengthOf, locate, startOf, totalOf } from './timeline.js';

const mean = (list) => list.reduce((n, v) => n + v, 0) / Math.max(1, list.length);
// Numbers as "how far above the usual", so that different things can be added.
function level(list) {
  const m = mean(list);
  const spread = Math.sqrt(mean(list.map((v) => (v - m) ** 2))) || 1;
  return list.map((v) => Math.max(-2, Math.min(2.5, (v - m) / spread)));
}
// The parts that stay whole: what is said between two pauses, or stretches of about two seconds inside one clip.
export function unitsOf(clips, captions, total = totalOf(clips)) {
  if (captions.length > 2) {
    const units = [];
    for (const [i, line] of captions.entries()) {
      const [a, b] = [line[0].start, line.at(-1).end];
      const last = units.at(-1);
      const before = captions[i - 1]?.at(-1);
      if (last && a - before.end < 0.35 && !/[.!?…]$/.test(before.word) && b - last[0] < 6) last[1] = b; else units.push([a, b]);
    }
    return units.map(([a, b], i) => [i ? Math.max(units[i - 1][1], a - 0.15) : Math.max(0, a - 0.15), Math.min(total, units[i + 1]?.[0] ?? total, b + 0.2)]).filter(([a, b]) => b - a > 0.3);
  }
  return clips.flatMap((c, i) => {
    const from = startOf(clips, i);
    const long = lengthOf(c);
    const n = Math.max(1, Math.round(long / 2));
    return Array.from({ length: n }, (_, k) => [from + (long * k) / n, from + (long * (k + 1)) / n]);
  });
}
// Which units to keep for a length: the strongest ones, with a little preference for what lies next to a strong one.
export function chooseUnits(units, scores, seconds) {
  const eased = scores.map((s, i) => s * 0.75 + mean([scores[i - 1] ?? s, scores[i + 1] ?? s]) * 0.25 + (i === 0 ? 0.25 : 0));
  const order = units.map((_, i) => i).sort((a, b) => eased[b] - eased[a]);
  const kept = [];
  let sum = 0;
  for (const i of order) {
    const long = units[i][1] - units[i][0];
    if (sum + long > seconds * 1.05 && kept.length) continue;
    kept.push(i);
    sum += long;
  }
  return kept.sort((a, b) => a - b);
}
// bare(media, time, clip, short): the pixels of a clip. Returns { keep: [[from, to]], total }.
export async function bestParts(ed, seconds, { bare, tell = () => {}, signal }) {
  const total = totalOf(ed.clips);
  const units = unitsOf(ed.clips, ed.captions, total);
  const step = Math.max(0.4, total / 140);
  const [moves, edges, louds] = [units.map(() => []), units.map(() => []), units.map(() => [])];
  let last = null;
  await ed.withPictures(async (mediaAt) => {
    for (const [u, [a, b]] of units.entries()) {
      last = null;
      const n = Math.max(2, Math.round((b - a) / step));
      for (let k = 0; k < n; k++) {
        signal?.throwIfAborted();
        const time = a + ((b - a) * (k + 0.5)) / n;
        const { clip } = locateClip(ed, time);
        const { data, width } = bare(await mediaAt(time), time, clip, 48);
        const grey = new Float32Array(data.length / 4);
        for (let i = 0; i < grey.length; i++) grey[i] = data[i * 4] * 0.3 + data[i * 4 + 1] * 0.59 + data[i * 4 + 2] * 0.11;
        let edge = 0;
        for (let i = width; i < grey.length; i++) edge += Math.abs(grey[i] - grey[i - 1]) + Math.abs(grey[i] - grey[i - width]);
        const light = mean(grey);
        edges[u].push((edge / grey.length) * (light < 25 || light > 235 ? 0.3 : 1)); // black and burnt pictures count little
        if (last?.length === grey.length) moves[u].push(mean(grey.map((v, i) => Math.abs(v - last[i]))));
        last = grey;
      }
      tell((u + 1) / units.length);
    }
  });
  for (const [u, [a, b]] of units.entries()) {
    const { clip, index } = locateClip(ed, (a + b) / 2);
    const mono = clip.kind === 'video' && clip.volume !== 0 && await ed.monoOf(clip.src);
    if (!mono) continue;
    const from = clip.in + (a - startOf(ed.clips, index)) * clip.speed;
    const part = mono.subarray(Math.max(0, Math.round(from * 16000)), Math.round((from + (b - a) * clip.speed) * 16000));
    let sum = 0;
    for (let i = 0; i < part.length; i += 4) sum += part[i] ** 2;
    louds[u].push(Math.sqrt(sum / Math.max(1, part.length / 4)));
  }
  const [m, e, l] = [moves, edges, louds].map((list) => level(list.map(mean)));
  const kept = chooseUnits(units, units.map((_, i) => m[i] + e[i] * 0.6 + l[i] * 0.9), seconds);
  const keep = [];
  for (const i of kept) { const [a, b] = units[i]; if (keep.length && a - keep.at(-1)[1] < 0.05) keep.at(-1)[1] = b; else keep.push([a, b]); }
  return { keep, total };
}
function locateClip(ed, time) { const { index } = locate(ed.clips, time); return { index, clip: ed.clips[index] }; }
// Only these ranges of the video stay.
export function keepOnly(clips, keep, newId) {
  const total = totalOf(clips);
  const gaps = [];
  let at = 0;
  for (const [a, b] of keep) { if (a - at > 0.06) gaps.push([at, a]); at = b; }
  if (total - at > 0.06) gaps.push([at, total]);
  return gaps.reverse().reduce((list, [a, b]) => dropRange(list, a, b, newId), clips);
}
