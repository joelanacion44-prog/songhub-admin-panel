// A strong beginning for a finished video: the most striking moment flashes first, large words stand there from the first frame, and something new comes every second.
import { loosen } from './live-board.js';
import { loudOf } from './funny.js';
import { soundOf } from './plan.js';
import { lengthOf, startOf, totalOf } from './timeline.js';
import { scoreOf, spotsIn } from './viral-score.js';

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
// shot: a shot of its own already stands in the first second (first-shot.js) and stays.
export function strongStart(ed, { text = '', teaser = true, shot = ed.overlays.some((o) => o.first) } = {}) {
  const total = totalOf(ed.clips); const did = []; if (total < 5) return did;
  if (ed.overlays.some((o) => o.three)) { // the 3s hook (hook3.js) stands there and stays; only its words may change
    const words = shortHook(text); const now = ed.texts.find((t) => t.by === 'hook' && t.start < 0.1); if (!words || !now || now.text === words) return did; ed.put({ texts: ed.texts.map((t) => (t === now ? { ...t, text: words } : t)) }); return [`malaking salita mula sa unang saglit: ${words}`];
  }
  const old = ed.texts.find((t) => t.by === 'hook'); const words = shortHook(text) || shortHook(old?.text);
  const ours = (x) => x.by === 'hook' && !(shot && x.first); let [texts, sounds, overlays] = [ed.texts.filter((t) => !ours(t)), ed.sounds.filter((s) => shot || !ours(s)), ed.overlays.filter((o) => !ours(o))];
  const put = (kind, at, loud) => { const s = soundOf(kind, 0, at, loudOf(kind) * loud, ed.newId); if (s) sounds.push({ ...s, by: 'hook' }); };
  const best = teaser && !shot && !overlays.some((o) => o.start < 1.5) && strikingOf({ clips: ed.clips, sounds: ed.sounds, texts: ed.texts });
  if (best && best.clip.src !== ed.clips[0].src || best && best.clip.kind === 'video' && Math.abs(best.clip.in - ed.clips[0].in) > 2) {
    const { clip } = best; const free = Math.max(0, lengthOf(clip) - 1.25);
    overlays = [{ id: ed.newId(), src: clip.src, kind: clip.kind, start: 0, end: 1.25, in: clip.kind === 'image' ? 0 : clip.in + Math.min(free, 0.5) * clip.speed, ...LAID, by: 'hook' }, ...overlays]; put('Whoosh', 1.15, 0.9); did.push('sumisilip muna ang pinakamatinding eksena');
  }
  if (!shot) put('Boom', 0.02, 1);
  if (words) { texts = [...texts.filter((t) => t.start > 2.4 || t.kind === 'vfx'), { text: words, kind: 'kinetic', start: 0, end: Math.min(shot ? 1.45 : 2.6, total), x: 50, y: shot ? 16 : 24, size: words.length < 16 ? 14 : 12, color: '#ffe04a', by: 'hook' }]; did.push(`malaking salita mula sa unang saglit: ${words}`); }
  ed.put({ texts, overlays, sounds: sounds.sort((a, b) => a.start - b.start) });
  // The camera hits right after the flash, and again before anybody looks away.
  for (const [at, move] of [[1.25, 'pulse'], [2.7, 'zoomIn'], [4, 'pulse']]) { const to = Math.min(at + 0.9, totalOf(ed.clips) - 0.2); if (to - at < 0.5) continue; const n = loosen(ed, at, to); ed.setClips(ed.clips.map((c, k) => (k === n ? { ...c, keys: ed.moveKeys(c, move) } : c))); }
  did.push('tatlong galaw sa unang 5 segundo'); return did;
}

/* ---------- the parts where nothing happens ---------- */

const POPS = ['Pop', 'Swoosh', 'Ding', 'Whoosh'];
// The camera comes closer on a word, with a small sound now and then. Returns how many.
export function wakeUp(ed, w) {
  const spots = spotsIn(w, ed.captions.flat()); const sounds = [];
  spots.forEach((at, i) => { const total = totalOf(ed.clips); const from = Math.min(at, total - 0.5); const long = Math.min(1.3, total - from); if (long > 0.45) { const n = loosen(ed, from, from + long); ed.setClips(ed.clips.map((c, k) => (k === n ? { ...c, keys: ed.moveKeys(c, i % 3 === 2 ? 'zoomIn' : i % 2 ? 'zoomOut' : 'pulse') } : c))); } const kind = POPS[(Math.round(at) + i) % POPS.length]; const s = !ed.sounds.some((x) => Math.abs(x.start - from) < 0.8) && soundOf(kind, i, from, loudOf(kind) * 0.7, ed.newId); if (s) sounds.push(s); });
  if (sounds.length) ed.put({ sounds: [...ed.sounds, ...sounds].sort((a, b) => a.start - b.start) }); return spots.length;
}
export const factsFor = (ed) => ({ clips: ed.clips, captions: ed.captions, texts: ed.texts, sounds: ed.sounds, overlays: ed.overlays, music: ed.music, upright: ed.canvas.height >= ed.canvas.width });
// Every slack part of a video, at most this many. Returns the score afterwards and how many were mended.
export function wakeAll(ed, most = 8) { const { weak } = scoreOf(factsFor(ed)); const list = weak.slice(0, most); for (const w of [...list].reverse()) wakeUp(ed, w); return { mended: list.length, ...scoreOf(factsFor(ed)) }; }
