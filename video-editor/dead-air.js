// Finds where nothing is said or shown: quiet stretches of the sound, black pictures and pictures that stand still.
import { dropRange, lengthOf, splitAt, startOf, totalOf } from './timeline.js';

const STEP = 0.02; // seconds of one measurement
// How much quieter than the voice a moment has to be, in dB.
export const EARS = { soft: 36, usual: 28, sharp: 21 };

// The quiet stretches of a sound as [from, to] in seconds, at least min long. Pure, so it can be tested. Null: there is no voice at all.
export function quietIn(samples, rate, { min = 0.6, drop = EARS.usual } = {}) {
  const size = Math.round(rate * STEP);
  const levels = [];
  for (let i = 0; i + size <= samples.length; i += size) {
    let sum = 0;
    for (let k = i; k < i + size; k++) sum += samples[k] ** 2;
    levels.push(10 * Math.log10(sum / size + 1e-10));
  }
  if (!levels.length) return null;
  const loud = [...levels].sort((a, b) => a - b)[Math.floor(levels.length * 0.92)];
  if (loud < -55) return null;
  const limit = Math.max(-56, loud - drop);
  const quiet = levels.map((v) => v < limit);
  // A click of less than 0.08 seconds in the middle of silence is not speech.
  for (let i = 0; i < quiet.length;) {
    if (quiet[i]) { i++; continue; }
    let end = i;
    while (end < quiet.length && !quiet[end]) end++;
    const calm = (from) => { let n = 0; for (let k = from; k < from + 8; k++) n += quiet[k] ? 1 : 0; return n === 8; };
    if (end - i < 4 && i >= 8 && calm(i - 8) && calm(end)) quiet.fill(true, i, end);
    i = end;
  }
  const out = [];
  for (let i = 0; i < quiet.length;) {
    if (!quiet[i]) { i++; continue; }
    let end = i;
    while (end < quiet.length && quiet[end]) end++;
    if ((end - i) * STEP >= min - 1e-6) out.push([i * STEP, end === quiet.length ? samples.length / rate : end * STEP]);
    i = end;
  }
  return out;
}
const joined = (list) => list.sort((a, b) => a.start - b.start).reduce((out, d) => { const last = out.at(-1); if (last && last.kind === d.kind && d.start - last.end < 0.05) last.end = Math.max(last.end, d.end); else out.push({ ...d }); return out; }, []);

// Every dead stretch of the video: { start, end, kind: 'quiet' | 'black' | 'still' } in seconds of the timeline.
export async function findDead(ed, { min, drop, pictures = false, tell = () => {}, signal }) {
  const found = [];
  let heard = false;
  for (const [i, c] of ed.clips.entries()) {
    signal?.throwIfAborted();
    tell(`Pinapakinggan ang clip ${i + 1} sa ${ed.clips.length}…`);
    const mono = c.kind === 'video' && c.volume !== 0 && await ed.monoOf(c.src);
    if (!mono) continue;
    // Measured against the whole file: a clip that is only silence is dead as a whole.
    const part = quietIn(mono, 16000, { min: 0.02, drop });
    if (!part) continue;
    heard = true;
    const from = startOf(ed.clips, i);
    for (const [a, b] of part) {
      const [low, high] = [Math.max(a, c.in), Math.min(b, c.out)];
      if (high - low > 0.02) found.push({ start: from + (low - c.in) / c.speed, end: from + (high - c.in) / c.speed, kind: 'quiet' });
    }
  }
  let dead = joined(found);
  if (ed.voice) dead = dead.flatMap((d) => { const [a, b] = [ed.voice.start, ed.voice.start + ed.voice.buffer.duration]; return [{ ...d, end: Math.min(d.end, a) }, { ...d, start: Math.max(d.start, b) }].filter((x) => x.end > x.start); }); // the narrator speaks there
  dead = dead.filter((d) => d.end - d.start >= min);
  if (pictures) dead.push(...await deadPictures(ed, tell, signal));
  return { dead: dead.sort((a, b) => a.start - b.start), heard };
}
async function deadPictures(ed, tell, signal) {
  const total = totalOf(ed.clips);
  const step = Math.max(0.4, total / 180);
  const ctx = Object.assign(document.createElement('canvas'), { width: 24, height: 24 }).getContext('2d', { willReadFrequently: true });
  const looks = [];
  await ed.withPictures(async (mediaAt) => {
    for (let time = 0.05; time < total - 0.02; time += step) {
      signal?.throwIfAborted();
      const m = await mediaAt(time);
      ctx.drawImage(m.el, 0, 0, 24, 24);
      const { data } = ctx.getImageData(0, 0, 24, 24);
      let top = 0;
      let far = 0;
      const last = looks.at(-1);
      for (let i = 0; i < data.length; i += 4) { top = Math.max(top, data[i], data[i + 1], data[i + 2]); if (last) far += Math.abs(data[i] - last.data[i]) + Math.abs(data[i + 1] - last.data[i + 1]) + Math.abs(data[i + 2] - last.data[i + 2]); }
      looks.push({ time, data, id: m.clip.id, black: top < 22, still: Boolean(last) && m.clip.kind !== 'image' && last.id === m.clip.id && far / 1728 < 0.35 });
      tell(`Tinitingnan ang larawan: ${Math.round((time / total) * 100)}%`);
    }
  });
  const runs = (test, kind, least) => { const out = []; for (const l of looks) { if (!test(l)) continue; const last = out.at(-1); if (last && l.time - last.to < step * 1.5) last.to = l.time; else out.push({ from: l.time, to: l.time }); } return out.map(({ from, to }) => ({ start: Math.max(0, from - step / 2), end: Math.min(total, to + step / 2), kind })).filter((d) => d.end - d.start >= least); };
  const black = runs((l) => l.black, 'black', 0.5);
  return [...black, ...runs((l) => l.still && !l.black, 'still', 2.5)];
}

// how: 'cut' takes them out, 'fast' runs through them. breath: seconds that stay at each end. Returns the seconds that are saved.
export function clearDead(ed, dead, how, breath) {
  const before = totalOf(ed.clips);
  let { clips } = ed;
  for (const d of [...dead].sort((a, b) => b.start - a.start)) { // the last first, so the times of the others stay right
    const [from, to] = [d.start <= 0.02 ? 0 : d.start + breath, d.end >= before - 0.02 ? before : d.end - breath];
    if (to - from < 0.08) continue;
    if (how === 'cut') { clips = dropRange(clips, from, to, ed.newId); continue; }
    const cut = splitAt(splitAt(clips, to, ed.newId(), 0.03), from, ed.newId(), 0.03);
    clips = cut.map((c, i) => { const middle = startOf(cut, i) + lengthOf(c) / 2; return middle > from && middle < to && c.kind === 'video' ? { ...c, speed: Math.min(4, c.speed * 4), volume: 0 } : c; });
  }
  const saved = before - totalOf(clips);
  if (saved > 0.05) ed.setClips(clips, 0);
  return saved;
}
