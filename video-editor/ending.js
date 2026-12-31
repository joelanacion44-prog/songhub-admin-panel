// How a video ends: after the last word it stays for a moment, and nothing bangs or whooshes there any more. No word such as THE END is written over it: the owner does not want one.
import { RATE, synth } from './sfx.js';
import { totalOf } from './timeline.js';

export const TAIL = 2.4; // seconds after the last word
// The last scene lasts a little longer, without words.
export const withTail = (scenes) => scenes.map((s, i) => (i === scenes.length - 1 ? { ...s, rest: (s.rest || 0) + TAIL, last: true } : s));
// Why a story has no end, or nothing. Of a series the last line may point to the next part.
const OPEN = /(\?|…|\.\.\.)\s*["”’]?\s*$|\b(abangan|itutuloy|susunod na (kabanata|bahagi|episode)|to be continued|part two|part 2)\b/i;
export function noEnd(scenes) { const last = String(scenes.at(-1)?.say || '').trim(); return scenes.length > 2 && OPEN.test(last) ? 'the story has no end: its last line only asks or puts off. Say in the last scene what happened in the end and to whom, as a finished sentence' : ''; }
// What is put in by itself is short: nothing longer than about a second. What the owner picked in the node stays.
export const LONGEST = 1.05;
const heard = new Map(); // how long a sound is really heard: the silence at its end does not count
const heardOf = (key) => { if (!heard.has(key)) { const a = synth(key); let i = a.length - 1; while (i > 0 && Math.abs(a[i]) < 0.02) i--; heard.set(key, i / RATE); } return heard.get(key); };
export const tooLong = (s) => !s.picked && /^\d+-\d+$/.test(s.key || '') && heardOf(s.key) > LONGEST;
// Sound effects never cover the voice: a long one under words becomes soft, a short one on a word a little softer.
export function underVoice(sounds, captions, lengthOf = (s) => (/^\d+-\d+$/.test(s.key) ? synth(s.key).length / RATE : 0.5)) {
  const words = captions.flat().filter((w) => w.end > w.start); if (!words.length) return { sounds, n: 0 }; let n = 0;
  const next = sounds.map((s) => { if (s.voiced) return s; const long = lengthOf(s); const over = words.reduce((sum, w) => sum + Math.max(0, Math.min(w.end, s.start + long) - Math.max(w.start, s.start)), 0); const most = over < 0.1 ? 1 : long > 0.8 && over > 0.25 ? 0.22 : 0.45; if (s.volume <= most) return s; n++; return { ...s, volume: most, voiced: true }; });
  return { sounds: next, n };
}
// Before the film is made: no sound effects from the last scene on, and what the viewer is asked stands in the quiet after the last word.
export function endWell(ed, { made = true } = {}) {
  const total = totalOf(ed.clips); if (total < 5 || !ed.clips.length) return ''; const said = Math.max(0, ...ed.captions.flat().map((w) => w.end || 0)); let n = ed.clips.length - 1; while (n > 0 && ed.clips[n].src !== undefined && ed.clips[n - 1].src === ed.clips[n].src) n--; // one scene may have been cut into several clips
  const quiet = made ? Math.max(total - 12, Math.min(totalOf(ed.clips.slice(0, n)), total - 3)) : total - 3; const did = [];
  const loops = !(made && said) && ed.overlays.some((o) => o.by === 'loop'); // a story that is told has an end: half a second of the beginning after it looks like a fault
  const short = ed.sounds.filter((s) => !tooLong(s)); if (short.length < ed.sounds.length) did.push(`${ed.sounds.length - short.length} mahabang tunog ang inalis`);
  const kept = short.filter((s) => s.start < quiet - 0.05); if (kept.length < short.length) did.push(`${short.length - kept.length} tunog sa dulo ang inalis`); const { sounds, n: softer } = underVoice(kept, ed.captions); if (softer) did.push(`${softer} tunog ang hininaan sa ilalim ng boses`);
  const from = Math.min(total - 1.4, Math.max(said ? said + 0.15 : 0, total - TAIL)); const free = said && total - said > 1.3 && !loops; let texts = ed.texts.filter((t) => t.by !== 'end');
  if (free) texts = texts.map((t) => (t.by === 'cta' && t.end > total - 3 ? { ...t, start: from, end: total } : t));
  const overlays = ed.overlays.filter((o) => !(o.by === 'loop' && !loops) && !(o.by === 'jolt' && o.start >= quiet - 0.05)); if (did.length || free || overlays.length < ed.overlays.length) ed.put({ sounds, texts, overlays }); return did.join(', ');
}
