// Finds short clips in a long video. The AI chooses from numbered parts; this file prepares the parts and checks the answer.
import { textOf } from './captions.js';

export const SHORT_LENGTHS = [15, 30, 60];
export const SHORTS = 3; // how many are offered
const MOST = 14000; // characters sent to the free AI

// The words as parts that end where a sentence ends, or else at a pause, so that a clip never starts in the middle of a sentence. Longer parts when the video is long.
export function partsOf(captions) {
  const words = captions.flat();
  for (let least = 1.5; ; least *= 1.5) {
    const parts = [];
    let part = [];
    words.forEach((w, i) => {
      part.push(w);
      const long = w.end - part[0].start;
      const next = words[i + 1];
      const ends = /[.?!…]["”')]*$/.test(w.word) && long >= least;
      const pause = next && next.start - w.end >= 0.45 && long >= least * 2;
      if (next && !ends && !pause && long < Math.max(8, least * 3)) return;
      parts.push({ start: part[0].start, end: w.end, text: textOf(part) });
      part = [];
    });
    if (parts.reduce((n, p) => n + p.text.length + 12, 0) <= MOST || parts.length <= 1) return parts;
    if (least > 40) return parts.map((p) => ({ ...p, text: p.text.slice(0, Math.floor(MOST / parts.length)) }));
  }
}

// The answer { clips: [{ from, to, title }] }, numbers of parts, as [{ start, end, title }] in seconds: right length, no overlap, always filled up as far as the video allows.
export function shortsFrom(answer, parts, seconds, duration) {
  const found = [];
  const add = (from, to, title) => {
    if (!Number.isInteger(from) || !Number.isInteger(to) || !parts[from] || !parts[to] || to < from) return;
    const taken = (i) => found.some((f) => parts[i].start < f.end && parts[i].end > f.start);
    if (taken(from)) return;
    let last = from;
    const lengthTo = (i) => parts[i].end - parts[from].start;
    while (last < to && lengthTo(last + 1) <= seconds * 1.15 && !taken(last + 1)) last++;
    while (lengthTo(last) < seconds * 0.7 && parts[last + 1] && lengthTo(last + 1) <= seconds * 1.15 && !taken(last + 1)) last++;
    if (lengthTo(last) < seconds * 0.4) return;
    // A little air, but never into the words next to it.
    const start = Math.max(0, parts[from].start - 0.15, Math.min(parts[from].start, parts[from - 1]?.end ?? 0));
    const end = Math.min(duration, parts[last].end + 0.3, Math.max(parts[last].end, parts[last + 1]?.start ?? duration));
    found.push({ start, end: Math.min(end, start + seconds * 1.2), title: String(title || parts[from].text).trim().slice(0, 60) });
  };
  for (const c of Array.isArray(answer?.clips) ? answer.clips : []) if (found.length < SHORTS) add(c?.from, c?.to, c?.title);
  // Without a usable answer: the stretches in which most is said.
  const rest = parts.map((p, from) => {
    let to = from;
    while (parts[to + 1] && parts[to + 1].end - p.start <= seconds) to++;
    return { from, to, words: parts.slice(from, to + 1).reduce((n, x) => n + x.text.split(' ').length, 0) };
  }).sort((a, b) => b.words - a.words);
  for (const { from, to } of rest) if (found.length < SHORTS) add(from, to, '');
  return found;
}
