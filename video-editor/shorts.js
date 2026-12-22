// Finds short clips in a long video. The AI chooses from numbered parts; this file prepares the parts and checks the answer.
import { textOf } from './captions.js';

export const SHORT_LENGTHS = [15, 30, 60];
export const SHORTS = 3; // how many are offered
const MOST = 14000; // characters sent to the free AI

// The captions joined into parts of a few seconds; longer parts when the video is long.
export function partsOf(captions) {
  for (let seconds = 4; ; seconds *= 1.5) {
    const parts = [];
    for (const words of captions) {
      const last = parts.at(-1);
      if (last && words.at(-1).end - last.start <= seconds) { last.end = words.at(-1).end; last.text += ` ${textOf(words)}`; } else parts.push({ start: words[0].start, end: words.at(-1).end, text: textOf(words) });
    }
    if (parts.reduce((n, p) => n + p.text.length + 12, 0) <= MOST || parts.length <= 1) return parts;
    if (seconds > 60) return parts.map((p) => ({ ...p, text: p.text.slice(0, Math.floor(MOST / parts.length)) }));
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
