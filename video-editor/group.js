// Several parts of the timeline at once. picks is [{ lane, id }]; texts and captions go by their number. Every change here is one step to undo.
import { spanOf } from './hands.js';
import { lengthOf, startOf, totalOf } from './timeline.js';

const PARTS = ['clips', 'graphics', 'captions', 'sounds', 'overlays'];
export const canPick = (lane) => PARTS.includes(lane);
const has = (picks, lane, id) => picks.some((p) => p.lane === lane && p.id === String(id));
export const there = (ed, picks) => picks.filter((p) => spanOf(ed, p.lane, p.id));

// Everything that begins at or after a time.
export function after(ed, time) {
  const of = (lane, ids) => ids.map((id) => ({ lane, id: String(id) })).filter((p) => spanOf(ed, lane, p.id).start >= time - 0.01);
  return [...of('clips', ed.clips.map((c) => c.id)), ...of('graphics', ed.texts.map((_, i) => i)), ...of('captions', ed.captions.map((_, i) => i)), ...of('sounds', ed.sounds.map((s) => s.id)), ...of('overlays', ed.overlays.map((o) => o.id))];
}
export function removeAll(ed, picks) {
  const clips = ed.clips.filter((c) => !has(picks, 'clips', c.id));
  if (!clips.length) return 'Kailangan ng kahit isang clip na matitira.';
  const rest = {
    texts: ed.texts.filter((_, i) => !has(picks, 'graphics', i)), captions: ed.captions.filter((_, i) => !has(picks, 'captions', i)),
    sounds: ed.sounds.filter((s) => !has(picks, 'sounds', s.id)), overlays: ed.overlays.filter((o) => !has(picks, 'overlays', o.id)),
  };
  if (clips.length === ed.clips.length) ed.put(rest);
  else { ed.sketch(rest); ed.setClips(clips, Math.min(ed.player.time, totalOf(clips) - 0.05)); }
  return '';
}
// How far the group may go to the left and to the right. Clips stay where they are; they always follow each other.
export function room(ed, picks) {
  const total = totalOf(ed.clips);
  let [low, high] = [-Infinity, Infinity];
  for (const { lane, id } of picks) {
    if (lane === 'clips') continue;
    const { start, end, from, to, last } = spanOf(ed, lane, id);
    const n = Number(id);
    const [left, right] = lane === 'captions' ? [has(picks, lane, n - 1) ? 0 : from, has(picks, lane, n + 1) ? total : to] : [from, last === undefined ? to : total];
    low = Math.max(low, left - start);
    high = Math.min(high, last === undefined ? right - end : last - start);
  }
  return low === -Infinity ? [0, 0] : [Math.min(0, low), Math.max(0, high)];
}
export function moveAll(ed, picks, by) {
  const [low, high] = room(ed, picks);
  const step = Math.min(high, Math.max(low, by));
  if (Math.abs(step) < 0.005) return 0;
  const on = (p) => ({ ...p, start: p.start + step, end: p.end + step });
  ed.put({
    texts: ed.texts.map((t, i) => (has(picks, 'graphics', i) ? on(t) : t)), sounds: ed.sounds.map((s) => (has(picks, 'sounds', s.id) ? on(s) : s)),
    overlays: ed.overlays.map((o) => (has(picks, 'overlays', o.id) ? on(o) : o)), captions: ed.captions.map((c, i) => (has(picks, 'captions', i) ? c.map(on) : c)),
  });
  return step;
}
// The copies of clips come after the last of them, with what lies on them; without clips the copies come right after the group. Captions are not copied.
export function doubleAll(ed, picks) {
  const clips = ed.clips.filter((c) => has(picks, 'clips', c.id));
  const parts = [['texts', ed.texts.filter((_, i) => has(picks, 'graphics', i))], ['sounds', ed.sounds.filter((s) => has(picks, 'sounds', s.id))], ['overlays', ed.overlays.filter((o) => has(picks, 'overlays', o.id))]];
  const others = parts.flatMap(([, list]) => list);
  if (!clips.length && !others.length) return null;
  const copy = (kind, p, start) => ({ ...structuredClone(p), ...(kind !== 'texts' && { id: ed.newId() }), start, end: start + p.end - p.start });
  if (!clips.length) {
    const total = totalOf(ed.clips);
    const [from, to] = [Math.min(...others.map((p) => p.start)), Math.max(...others.map((p) => p.end))];
    const by = Math.min(to - from, total - to);
    if (by < 0.05) return null;
    const before = ed.texts.length;
    const made = parts.map(([kind, list]) => [kind, list.map((p) => copy(kind, p, p.start + by))]);
    ed.put(Object.fromEntries(made.map(([kind, list]) => [kind, [...ed[kind], ...list]])));
    return made.flatMap(([kind, list]) => list.map((p, i) => ({ lane: kind === 'texts' ? 'graphics' : kind, id: kind === 'texts' ? String(before + i) : p.id })));
  }
  const at = ed.clips.indexOf(clips.at(-1)) + 1;
  const fresh = clips.map((c) => ({ ...structuredClone(c), id: ed.newId() }));
  const next = [...ed.clips.slice(0, at), ...fresh, ...ed.clips.slice(at)];
  const made = parts.map(([kind, list]) => [kind, list.flatMap((p) => {
    const i = clips.findIndex((c) => { const s = startOf(ed.clips, ed.clips.indexOf(c)); return p.start >= s - 0.01 && p.start < s + lengthOf(c); });
    return i < 0 ? [] : [copy(kind, p, startOf(next, at + i) + p.start - startOf(ed.clips, ed.clips.indexOf(clips[i])))];
  })]);
  ed.setClips(next, startOf(next, at) + 0.001, Object.fromEntries(made));
  return fresh.map((c) => ({ lane: 'clips', id: c.id }));
}

/* ---------- on the beat ---------- */

// The beats of the whole video. The music starts again when it is shorter than the video.
export function beatsOf({ period, first }, long, total, start = 0) {
  const out = [];
  for (let from = start; from < total && long > 0.5; from += long) for (let t = first; t < long - 0.02 && from + t < total; t += period) out.push(from + t);
  return out;
}
export function splitOnBeats(ed, beats, split, zooms) {
  let { clips } = ed;
  let n = 0;
  for (const beat of beats) {
    const next = split(clips, beat, ed.newId(), 0.12);
    if (next === clips) continue;
    const old = new Set(clips.map((c) => c.id));
    clips = next.map((c) => (old.has(c.id) ? c : { ...c, transition: 'none' }));
    n++;
  }
  if (zooms) clips = clips.map((c, i) => (c.keys?.length ? c : { ...c, zoom: i % 2 ? Math.max(1.14, c.zoom || 1) : c.zoom === 1.14 ? 1 : c.zoom || 1 }));
  if (n || zooms) ed.setClips(clips, ed.player.time);
  return n;
}
// Texts, sounds and pictures begin on the nearest beat. Parts farther from a beat than half a second stay.
export function pullToBeats(ed, beats) {
  const total = totalOf(ed.clips);
  let n = 0;
  const pull = (p) => {
    const best = beats.reduce((a, b) => (Math.abs(b - p.start) < Math.abs(a - p.start) ? b : a), Infinity);
    const by = best - p.start;
    if (Math.abs(by) > 0.5 || Math.abs(by) < 0.005 || best > total - 0.1) return p;
    n++;
    const end = Math.min(total, p.end + by);
    return { ...p, start: best, end: Math.max(best + 0.1, end) };
  };
  const next = { texts: ed.texts.map(pull), overlays: ed.overlays.map(pull), sounds: ed.sounds.map(pull) };
  if (n) ed.put(next);
  return n;
}
