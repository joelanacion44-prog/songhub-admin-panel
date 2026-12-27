// Editing styles that are put on a finished or half-finished video in one go: in the Live editor and as a node. No AI service is asked.
// "Kuwentista" follows what was measured in short story videos: the camera moves most of the time, comes closer in about half of its moves, goes back in a fifth,
// reaches its subject on a word, rests for less than half a second and never stands quite still; scenes melt into each other in a moment.
import { freshTrack } from './music.js';
import { EDITS } from './edits.js';
import { hitCuts } from './copystyle.js';
import { groupWords } from './captions.js';
import { clearDead, EARS, findDead } from './dead-air.js';
import { readableStyle } from './plan.js';
import { lengthOf, startOf, totalOf } from './timeline.js';

export const EDIT_PARTS = [['gaps', 'Alisin ang patlang'], ['camera', 'Galaw ng kamera'], ['joins', 'Transition'], ['captions', 'Estilo ng captions'], ['look', 'Kulay'], ['music', 'Musika'], ['sounds', 'Sound effects']];
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

// The moments the camera goes for: the beginning of a sentence or a line, never closer together than `least` seconds.
export function beatsOf(captions, from, to, least) {
  const beats = [];
  for (const line of captions) { const at = line[0].start; if (at > from + 0.25 && at < to - 0.7 && at - (beats.at(-1) ?? from) >= least) beats.push(at); }
  for (let at = (beats.at(-1) ?? from) + least * 1.5; at < to - 1; at += least * 1.5) beats.push(at); // nobody speaks there, or it is long
  return beats;
}
// Of eight moves four come closer, two go back, one tilts and one goes sideways.
const PATH = ['in', 'out', 'in', 'tilt', 'in', 'out', 'side', 'in'];
// The points of the camera for one clip that stands from `from` in the video. f: strength, 0 to 1. n: its number.
export function cameraKeys(clip, from, captions, kind, f, n = 0) {
  const long = lengthOf(clip);
  const base = clip.kind === 'image' ? 0 : clip.in;
  const key = (at, { zoom = 1, x = 0, y = 0 } = {}) => ({ t: base + clamp(at, 0, long) * clip.speed, zoom: Math.round(zoom * 1000) / 1000, x: Math.round(x), y: Math.round(y), angle: 0, opacity: 1 });
  const tidy = (keys) => keys.filter((k, i) => !i || k.t - keys[i - 1].t > 0.02);
  if (long < 0.5) return [];
  if (kind === 'slow') return [key(0), key(long, { zoom: 1.06 + 0.12 * f })];
  if (kind === 'calm') return n % 2 ? [key(0, { zoom: 1.04 + 0.05 * f }), key(long)] : [key(0), key(long, { zoom: 1.04 + 0.05 * f })];
  const near = 1.08 + 0.2 * f;
  if (kind === 'shots') { // one picture cut into views, about one and a half seconds each, on the phrases
    const cuts = [0, ...beatsOf(captions, from, from + long, 1.15).map((at) => at - from)];
    const views = [{ zoom: 1.02 }, { zoom: 1.16 + 0.16 * f, y: -18 }, { zoom: 1.3 + 0.34 * f, x: n % 2 ? 24 : -24, y: -30 }, { zoom: 1.12 + 0.1 * f, x: n % 2 ? -46 : 46 }];
    return tidy(cuts.flatMap((at, i) => { const v = views[(i + n) % views.length]; const end = (cuts[i + 1] ?? long + 0.04) - 0.04; return [key(at, v), key(end, { ...v, zoom: v.zoom * 1.055 })]; }));
  }
  if (kind === 'story') {
    const beats = [0, ...beatsOf(captions, from, from + long, 1.9).map((at) => at - from)];
    const keys = [];
    let pose = { zoom: n % 2 ? near : 1.03, x: 0, y: 0 };
    keys.push(key(0, pose));
    beats.forEach((at, i) => {
      const move = i || !(n % 2) ? PATH[(i + n * 3) % PATH.length] : 'out';
      const goal = move === 'in' ? { zoom: pose.zoom > near - 0.02 ? near + 0.08 * f : near, x: pose.x * 0.4, y: -12 * f } : move === 'out' ? { zoom: 1.03, x: 0, y: 0 }
        : move === 'tilt' ? { zoom: 1.1 + 0.08 * f, x: pose.x, y: pose.y > 0 ? -40 * f : 40 * f } : { zoom: 1.12 + 0.08 * f, x: (n + i) % 2 ? 55 * f : -55 * f, y: 0 };
      const next = beats[i + 1] ?? long;
      const end = Math.min(at + 1.25, at + (next - at) * 0.62);
      if (i) keys.push(key(at, pose));
      keys.push(key(end, goal));
      pose = { ...goal, zoom: goal.zoom + 0.018 }; // it goes on creeping until the next word
    });
    keys.push(key(long, pose));
    return tidy(keys);
  }
  const beats = beatsOf(captions, from, from + long, kind === 'talk' ? 3 : kind === 'bounce' ? 2.4 : 1.5).map((at) => at - from);
  if (kind === 'talk') { // like two cameras: near and far by turns
    let close = n % 2 === 1;
    const zoom = () => (close ? 1.06 + 0.14 * f : 1);
    const keys = [key(0, { zoom: zoom() })];
    for (const at of beats) { keys.push(key(at - 0.04, { zoom: zoom() + 0.015 })); close = !close; keys.push(key(at, { zoom: zoom() })); }
    keys.push(key(long, { zoom: zoom() + 0.015 }));
    return tidy(keys);
  }
  const [up, down] = kind === 'bounce' ? [0.16, 0.7] : [0.1, 0.45];
  const keys = [key(0)];
  for (const at of beats) keys.push(key(at), key(at + up, { zoom: 1.08 + 0.16 * f }), key(at + down, { zoom: 1.02 }));
  keys.push(key(long, { zoom: 1.02 }));
  return tidy(keys);
}
// Puts a style on the open project. parts: a set of ids from EDIT_PARTS; strength 0 to 100. Returns what was done, in words.
export async function applyEdit(ed, id, { parts = new Set(EDIT_PARTS.map(([p]) => p)), strength = 60, drawn = false, tell = () => {}, signal } = {}) { // drawn: the clips are drawn scenes that have their own shots
  const style = typeof id === 'string' ? EDITS[id] : id; // or a style of one's own, from customStyle
  if (!style) throw new Error('Pumili ng istilo.');
  const f = clamp(Number(strength) || 0, 0, 100) / 100;
  const did = [];
  const stopped = () => signal?.throwIfAborted();
  const talking = ed.captions.length > 0 || Boolean(ed.voice);
  if (parts.has('gaps') && style.gaps && !ed.voice) { // with a voice over the words do not come from the clips
    tell('Hinahanap ang mga patlang');
    const { dead } = await findDead(ed, { min: style.gaps[0], drop: EARS.usual, tell, signal });
    const saved = clearDead(ed, dead, 'cut', style.gaps[1]);
    if (saved > 0.05) did.push(`bawas ${saved.toFixed(1)}s na patlang`);
  }
  stopped();
  let next = ed.clips;
  if (parts.has('camera') && style.camera !== 'none') {
    tell('Inaayos ang kamera');
    next = next.map((c, i) => ({ ...c, keys: drawn ? [] : cameraKeys(c, startOf(ed.clips, i), ed.captions, style.camera, f, i) }));
    if (!drawn) did.push('galaw ng kamera');
  }
  if (parts.has('joins')) {
    ed.set({ transition: style.join[0], transitionSeconds: style.join[1] });
    next = next.map(({ transition, ...c }) => c);
    if (next.length > 1) did.push('transition');
  }
  if (parts.has('look')) {
    const more = (value, by, low, high) => clamp((value ?? 100) + by * (0.4 + f), low, high);
    const g = style.grade;
    // From the colours the owner gave, not from those of an earlier style.
    next = next.map((c) => { const own = c.editFrom || { light: c.light ?? 100, contrast: c.contrast ?? 100, color: c.color ?? 100, warm: c.warm ?? 0 }; return { ...c, editFrom: own, light: more(own.light, g.light || 0, 50, 160), contrast: more(own.contrast, g.contrast || 0, 50, 160), color: more(own.color, g.color || 0, 0, 200), warm: clamp(own.warm + (g.warm || 0) * (0.4 + f), -100, 100) }; });
    ed.set({ effect: style.effect, bar: style.bar || 'none' });
    did.push('kulay');
  }
  if (next !== ed.clips) ed.setClips(next, 0);
  if (parts.has('captions') && style.caption && ed.captions.length) {
    ed.chooseStyle(style.exact || readableStyle(...style.caption, [])); // what the owner chose is taken as it is
    ed.set({ position: style.y, size: style.size });
    ed.put({ captions: groupWords(ed.captions.flat(), style.words) });
    did.push('captions');
  }
  stopped();
  if (parts.has('music') && style.music !== 'none') {
    // Music of the owner stays; that of an earlier style makes way.
    if (!ed.music || ed.music.name === ed.styleMusic) { tell('Gumagawa ng musika'); await ed.makeMusic(freshTrack(style.music)); ed.styleMusic = ed.music.name; }
    ed.set({ musicVolume: talking ? style.level : 60 });
    did.push('musika');
  }
  if (parts.has('sounds')) {
    const n = hitCuts(ed, { hit: style.hit || 'none', hitLevel: style.loud }); // well under the voice
    if (n) did.push(`${n} sound effect`);
  }
  ed.commit();
  return did;
}

/* ---------- titles and ends ---------- */

export const CTAS = { follow: ['I-follow para sa susunod', 'big'], subscribe: ['Subscribe\nNaka-subscribe', 'subscribe'], like: ['10,000 likes', 'likes'], comment: ['Ano sa tingin mo?\nI-comment sa baba', 'chat'], share: ['I-share sa kaibigan mo', 'kinetic'] };
export function putCta(ed, what, where, own = '') {
  const [text, kind] = CTAS[what] || CTAS.follow;
  const total = totalOf(ed.clips);
  const long = Math.min(2.6, total);
  const start = where === 'gitna' ? Math.max(0, total / 2 - long / 2) : where === 'simula' ? Math.min(3, Math.max(0, total - long)) : Math.max(0, total - long);
  ed.put({ texts: [...ed.texts.filter((t) => t.by !== 'cta'), { text: own.trim().slice(0, 80) || text, kind: own.trim() ? 'big' : kind, start, end: start + long, x: 50, y: own.trim() || ['big', 'kinetic'].includes(kind) ? 14 : kind === 'subscribe' ? 62 : 40, size: 8, color: '#ffffff', by: 'cta' }] });
  return `Nilagay sa ${where}: ${(own.trim() || text).split('\n')[0]}`;
}
// The name of the one who talks and the subject, at the beginning.
export function putNames(ed, lines) {
  const text = lines.map((l) => l.trim()).filter(Boolean).slice(0, 2).join('\n').slice(0, 120);
  if (!text) return '';
  ed.put({ texts: [...ed.texts.filter((t) => t.by !== 'names'), { text, kind: 'lower', start: 0.5, end: Math.min(5.5, totalOf(ed.clips)), x: 50, y: 62, size: 7, color: '#ffffff', by: 'names' }] });
  return `Pangalan: ${text.split('\n')[0]}`;
}
export function putTitle(ed, title) {
  if (!title.trim()) return '';
  ed.put({ texts: [...ed.texts.filter((t) => t.by !== 'title'), { text: title.trim().slice(0, 60), kind: 'kinetic', start: 0, end: Math.min(2.4, totalOf(ed.clips)), x: 50, y: 24, size: 10, color: '#ffffff', by: 'title' }] });
  return `Pamagat: ${title.trim()}`;
}
