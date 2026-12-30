// How a video ends: after the last word it stays for a moment, and nothing bangs or whooshes there any more. No word such as THE END is written over it: the owner does not want one.
import { totalOf } from './timeline.js';

export const TAIL = 2.4; // seconds after the last word
// The last scene lasts a little longer, without words.
export const withTail = (scenes) => scenes.map((s, i) => (i === scenes.length - 1 ? { ...s, rest: (s.rest || 0) + TAIL, last: true } : s));
// Why a story has no end, or nothing. Of a series the last line may point to the next part.
const OPEN = /(\?|…|\.\.\.)\s*["”’]?\s*$|\b(abangan|itutuloy|susunod na (kabanata|bahagi|episode)|to be continued|part two|part 2)\b/i;
export function noEnd(scenes) { const last = String(scenes.at(-1)?.say || '').trim(); return scenes.length > 2 && OPEN.test(last) ? 'the story has no end: its last line only asks or puts off. Say in the last scene what happened in the end and to whom, as a finished sentence' : ''; }
// Before the film is made: no sound effects from the last scene on, and what the viewer is asked stands in the quiet after the last word.
export function endWell(ed, { made = true } = {}) {
  const total = totalOf(ed.clips); if (total < 5 || !ed.clips.length) return ''; const said = Math.max(0, ...ed.captions.flat().map((w) => w.end || 0)); let n = ed.clips.length - 1; while (n > 0 && ed.clips[n].src !== undefined && ed.clips[n - 1].src === ed.clips[n].src) n--; // one scene may have been cut into several clips
  const quiet = made ? Math.max(total - 12, Math.min(totalOf(ed.clips.slice(0, n)), total - 3)) : total - 3; const loops = ed.overlays.some((o) => o.by === 'loop'); const did = [];
  const sounds = ed.sounds.filter((s) => s.start < quiet - 0.05); if (sounds.length < ed.sounds.length) did.push(`${ed.sounds.length - sounds.length} tunog sa dulo ang inalis`);
  const from = Math.min(total - 1.4, Math.max(said ? said + 0.15 : 0, total - TAIL)); const free = said && total - said > 1.3 && !loops; let texts = ed.texts.filter((t) => t.by !== 'end');
  if (free) texts = texts.map((t) => (t.by === 'cta' && t.end > total - 3 ? { ...t, start: from, end: total } : t));
  const overlays = ed.overlays.filter((o) => !(o.by === 'jolt' && o.start >= quiet - 0.05)); if (did.length || free) ed.put({ sounds, texts, overlays }); return did.join(', ');
}
