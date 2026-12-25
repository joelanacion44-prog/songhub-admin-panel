// Makes a finished video shorter without losing the time: the pictures, the narrator, the captions, the texts and the sounds are cut together.
import { bestParts, chooseUnits, keepOnly, unitsOf } from './best-parts.js';
import { encodeWav, groupWords } from './captions.js';
import { eventsOf } from './viral-score.js';
import { startOf, totalOf } from './timeline.js';

// Ranges in order, joined where they touch, inside the video.
export function tidyRanges(keep, total) {
  const out = []; for (const [a, b] of [...keep].map(([x, y]) => [Math.max(0, x), Math.min(total, y)]).filter(([x, y]) => y - x > 0.12).sort((x, y) => x[0] - y[0])) { const last = out.at(-1); if (last && a - last[1] < 0.07) last[1] = Math.max(last[1], b); else out.push([a, b]); } return out;
}
// Where a moment ends up, or null when it is cut away.
export function movedTo(keep, time) { let at = 0; for (const [a, b] of keep) { if (time >= a && time < b) return at + time - a; at += b - a; } return null; }
export function wordsKept(keep, captions) {
  const size = Math.max(1, ...captions.map((c) => c.length)); const out = []; let at = 0;
  for (const [a, b] of keep) { const now = at; const words = captions.flat().filter((w) => (w.start + w.end) / 2 >= a && (w.start + w.end) / 2 < b).map((w) => ({ ...w, start: now + Math.max(0, w.start - a), end: now + Math.min(b - a, w.end - a) })); if (words.length) out.push(...(size > 1 ? groupWords(words, size) : words.map((w) => [w]))); at += b - a; }
  return out;
}
// The sound of a voice with only these ranges, each with soft ends so that nothing clicks. start: where the voice begins on the timeline.
export function cutSound(samples, rate, start, keep) {
  const soft = Math.round(rate * 0.012); const parts = keep.map(([a, b]) => [Math.round((a - start) * rate), Math.round((b - start) * rate)]); const out = new Float32Array(keep.reduce((n, [a, b]) => n + Math.round(b * rate) - Math.round(a * rate), 0) + keep.length); let at = 0;
  for (const [from, to] of parts) { const long = to - from; for (let i = 0; i < long && at + i < out.length; i++) { const v = samples[from + i]; if (v !== undefined) out[at + i] = v * Math.min(1, i / soft, (long - 1 - i) / soft); } at += long; }
  return out.subarray(0, at);
}
const monoOf = (buffer) => { const out = Float32Array.from(buffer.getChannelData(0)); for (let c = 1; c < buffer.numberOfChannels; c++) { const more = buffer.getChannelData(c); for (let i = 0; i < out.length; i++) out[i] += more[i]; } if (buffer.numberOfChannels > 1) for (let i = 0; i < out.length; i++) out[i] /= buffer.numberOfChannels; return out; };

// Only these ranges of the video stay. What belongs to the beginning (the hook) and to the end (follow, subscribe) moves along to the new beginning and end.
export const keepParts = (ed, ranges) => ed.together(() => keepNow(ed, ranges));
async function keepNow(ed, ranges) {
  const total = totalOf(ed.clips); const keep = tidyRanges(ranges, total); if (!keep.length) throw new Error('Walang matitira sa video.');
  const { captions, captionsFrom, voice } = ed; const hook = (x) => x.by === 'hook'; const last = (x) => !hook(x) && x.start > total - 7 && x.end > total - 1.6;
  const start = { texts: ed.texts.filter(hook), sounds: ed.sounds.filter(hook), overlays: ed.overlays.filter(hook) }; const end = ed.texts.filter(last);
  ed.setClips(keepOnly(ed.clips, keep, ed.newId), 0); const now = totalOf(ed.clips); const free = Math.max(0, now - 0.1);
  ed.put({
    texts: [...start.texts, ...ed.texts.filter((t) => !hook(t) && !end.some((e) => e.kind === t.kind && e.text === t.text)), ...end.map((t) => ({ ...t, start: Math.max(0, now - (total - t.start)), end: Math.min(now, now - (total - t.end)) }))].filter((t) => t.start < free),
    sounds: [...start.sounds, ...ed.sounds.filter((s) => !hook(s))], overlays: [...start.overlays, ...ed.overlays.filter((o) => !hook(o))],
    ...(captionsFrom !== 'video' && { captions: wordsKept(keep, captions) }),
  });
  if (voice) { const rate = voice.buffer.sampleRate; await ed.narrate(new Blob([encodeWav(cutSound(monoOf(voice.buffer), rate, voice.start, keep), rate)], { type: 'audio/wav' }), 0, voice.name, null); }
  ed.commit(); return { before: total, after: now };
}

/* ---------- what stays ---------- */

const STRONG = /bigla|hindi|wala|nawala|takot|patay|dugo|sigaw|lihim|bakit|sino|totoo|mali|huwag|never|suddenly|dead|secret|why|who|wrong|blood|scream|disappear|[?!]/i;
const textIn = (captions, [a, b]) => captions.flat().filter((w) => (w.start + w.end) / 2 >= a && (w.start + w.end) / 2 < b).map((w) => w.word).join(' ');
// Whole lines with their seconds. A line is a sentence where the captions have full stops.
export const linesOf = (ed) => unitsOf(ed.clips, ed.captions).map((r) => ({ range: r, seconds: r[1] - r[0], text: textIn(ed.captions, r) }));
// Without an AI: the beginning and the end stay, and between them the lines with the strongest words.
export function chooseLines(lines, seconds) {
  if (lines.length < 3) return lines.map((_, i) => i);
  const scores = lines.map((l, i) => (l.text.match(new RegExp(STRONG, 'gi')) || []).length / Math.max(1, l.seconds / 2) + (i === 0 ? 1 : 0)); const ends = lines.at(-1).seconds; const first = lines[0].seconds;
  const middle = chooseUnits(lines.slice(1, -1).map((l) => l.range), scores.slice(1, -1), Math.max(1, seconds - ends - first)).map((i) => i + 1); return first + ends + middle.reduce((n, i) => n + lines[i].seconds, 0) > seconds * 1.12 && middle.length > 1 ? [0, ...middle.slice(0, -1), lines.length - 1] : [0, ...middle, lines.length - 1];
}
// ask(body, signal): the server, or null for without an AI. Returns { before, after, by }.
export async function shorten(ed, seconds, { ask = null, bare = null, tell = () => {}, signal } = {}) {
  const total = totalOf(ed.clips); if (total <= seconds + 1) throw new Error(`${Math.round(total)} segundo lang ang video, kaya hindi na kailangang paikliin.`);
  if (ed.captions.length < 3) { if (!bare) throw new Error('Kailangan ng captions para malaman kung aling linya ang aalisin.'); if (ed.voice) throw new Error('Lagyan muna ng captions, para hindi maputol ang narrator sa gitna ng salita.'); tell('Hinahanap ang pinakamalakas na bahagi'); const { keep } = await bestParts(ed, seconds, { bare, signal, tell: () => {} }); return { ...await keepParts(ed, keep), by: 'galaw at tunog' }; }
  const lines = linesOf(ed); let keep = null; let by = 'AI';
  if (ask && lines.length >= 3) try { tell('Binabasa ng AI ang kuwento'); ({ keep } = await ask('post', { kind: 'trim', to: 'tl', seconds, lines: lines.map((l) => [l.seconds, l.text.slice(0, 390)]) }, signal)); } catch (error) { if (signal?.aborted) throw error; console.warn('Trim', error); }
  const long = (list) => list.reduce((n, i) => n + lines[i].seconds, 0);
  if (keep) { while (keep.length > 2 && long(keep) > seconds * 1.15) { const middle = keep.slice(1, -1); const weak = middle.reduce((a, b) => (STRONG.test(lines[a].text) <= STRONG.test(lines[b].text) ? a : b)); keep = keep.filter((i) => i !== weak); } } else { keep = chooseLines(lines, seconds); by = 'sariling pili, walang AI'; }
  tell('Pinuputol nang sabay ang larawan, boses at captions'); return { ...await keepParts(ed, keep.map((i) => lines[i].range)), by, lines: keep.length, of: lines.length };
}
// The quiet before the first word and after the last one.
export async function trimEnds(ed) {
  const words = ed.captions.flat(); const total = totalOf(ed.clips); if (!words.length) return 0;
  const [a, b] = [Math.max(0, words[0].start - 0.12), Math.min(total, words.at(-1).end + 0.45)]; if (a + total - b < 0.3) return 0; await keepParts(ed, [[a, b]]); return a + total - b;
}

/* ---------- too much ---------- */

// Takes away sounds that stand on top of each other and moves that never rest. The hook and the end stay. Returns what went, in words.
export function calmDown(ed) {
  const total = totalOf(ed.clips); const did = []; const kept = []; const rank = (s) => (s.by === 'hook' ? 3 : /boom|dun|suspense|ding|cash|yehey/i.test(s.name || '') ? 2 : 1);
  const most = Math.max(4, Math.round(total * 0.55)); for (const s of [...ed.sounds].sort((a, b) => rank(b) - rank(a) || a.start - b.start)) if (rank(s) === 3 || (kept.length < most && !kept.some((k) => Math.abs(k.start - s.start) < 1.1))) kept.push(s);
  if (kept.length < ed.sounds.length) { did.push(`${ed.sounds.length - kept.length} tunog ang inalis`); ed.put({ sounds: kept.sort((a, b) => a.start - b.start) }); }
  const jolts = () => eventsOf({ clips: ed.clips }).filter(([, , what]) => what === 'galaw').length / total; let gone = 0; let last = -9;
  if (jolts() > 0.8) { ed.setClips(ed.clips.map((c, i) => { const from = startOf(ed.clips, i); if (!c.keys?.length || from < 5) return c; if (from - last >= 3.2) { last = from; return c; } gone += 1; const { keys, ...still } = c; return still; })); if (gone) did.push(`${gone} galaw ang pinatahimik`); }
  ed.commit(); return did;
}
