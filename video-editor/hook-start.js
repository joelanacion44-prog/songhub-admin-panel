// A strong beginning for a finished video: the most striking moment flashes first, large words stand there from the first frame, and something new comes every second.
import { loosen } from './live-board.js';
import { loudOf } from './funny.js';
import { soundOf } from './plan.js';
import { lengthOf, startOf, totalOf } from './timeline.js';

const LAID = { x: 50, y: 50, size: 100, tall: 100, angle: 0, opacity: 1, shape: 'none', border: false, enter: 'none', volume: 0, cut: 'none' };
const MOST = 34;
// Up to six words that are a thought of their own.
export const shortHook = (text) => { const words = String(text || '').replace(/["“”*#]/g, '').replace(/\s+/g, ' ').trim().replace(/[.,;:]+$/, '').split(' ').filter(Boolean); if (!words.length || words.length > 7) return ''; const all = words.join(' '); return all.length <= MOST ? all.toUpperCase() : ''; };
// The moment to show first: where most happens in the last two thirds, but never the end, which stays a secret.
export function strikingOf({ clips, sounds = [], texts = [] }) {
  const total = totalOf(clips); let best = null;
  clips.forEach((c, i) => {
    const from = startOf(clips, i); const long = lengthOf(c); const part = (from + long / 2) / total;
    if (part < 0.3 || part > 0.86 || long < 0.9 || !['video', 'image'].includes(c.kind)) return;
    const near = (t) => t >= from && t < from + long; const loud = sounds.filter((s) => near(s.start)).reduce((n, s) => n + (/boom|dun|impact|hit|sigaw|thunder|kulog|sabog|scream/i.test(s.name || '') ? 1.5 : 0.5), 0);
    const score = loud / Math.sqrt(long) + texts.filter((t) => near(t.start)).length * 0.5 + (c.keys?.length ? 0.4 : 0) + 1 - Math.abs(part - 0.68);
    if (!best || score > best.score) best = { score, index: i, clip: c };
  });
  return best;
}
// text: the words; without them the words that stand there stay. Returns what was done, in words. A second time takes the place of the first.
export function strongStart(ed, { text = '', teaser = true } = {}) {
  const total = totalOf(ed.clips); const did = []; if (total < 5) return did;
  const old = ed.texts.find((t) => t.by === 'hook'); const words = shortHook(text) || shortHook(old?.text);
  const ours = (x) => x.by === 'hook'; let [texts, sounds, overlays] = [ed.texts.filter((t) => !ours(t)), ed.sounds.filter((s) => !ours(s)), ed.overlays.filter((o) => !ours(o))];
  const put = (kind, at, loud) => { const s = soundOf(kind, 0, at, loudOf(kind) * loud, ed.newId); if (s) sounds.push({ ...s, by: 'hook' }); };
  const best = teaser && !overlays.some((o) => o.start < 1.5) && strikingOf({ clips: ed.clips, sounds: ed.sounds, texts: ed.texts });
  if (best && best.clip.src !== ed.clips[0].src || best && best.clip.kind === 'video' && Math.abs(best.clip.in - ed.clips[0].in) > 2) {
    const { clip } = best; const free = Math.max(0, lengthOf(clip) - 1.25);
    overlays = [{ id: ed.newId(), src: clip.src, kind: clip.kind, start: 0, end: 1.25, in: clip.kind === 'image' ? 0 : clip.in + Math.min(free, 0.5) * clip.speed, ...LAID, by: 'hook' }, ...overlays]; put('Whoosh', 1.15, 0.9); did.push('sumisilip muna ang pinakamatinding eksena');
  }
  put('Boom', 0.02, 1);
  if (words) { texts = [...texts.filter((t) => t.start > 2.4 || t.kind === 'vfx'), { text: words, kind: 'kinetic', start: 0, end: Math.min(2.6, total), x: 50, y: 24, size: words.length < 16 ? 14 : 12, color: '#ffe04a', by: 'hook' }]; did.push(`malaking salita mula sa unang saglit: ${words}`); }
  ed.put({ texts, overlays, sounds: sounds.sort((a, b) => a.start - b.start) });
  // The camera hits right after the flash, and again before anybody looks away.
  for (const [at, move] of [[1.25, 'pulse'], [2.7, 'shake'], [4, 'pulse']]) { const to = Math.min(at + 0.9, totalOf(ed.clips) - 0.2); if (to - at < 0.5) continue; const n = loosen(ed, at, to); ed.setClips(ed.clips.map((c, k) => (k === n ? { ...c, keys: ed.moveKeys(c, move) } : c))); }
  did.push('tatlong galaw sa unang 5 segundo'); return did;
}
