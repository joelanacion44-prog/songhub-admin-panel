// How a video ends: after the last word it stays for a moment, says that it is over, and nothing bangs or whooshes there any more.
import { totalOf } from './timeline.js';

export const TAIL = 2.4; // seconds after the last word
const TOLD = ['aidrama', 'movie', 'comedy', 'romance', 'family', 'horror', 'mystery', 'action', 'fantasy', 'legend'];
const TEACHES = /\b(paano|tips?|hakbang|steps?|how to|balita|news|recipe|resipe|dahilan kung bakit|review)\b/i;
// Whether these scenes tell a story, which gets the word at its end; tips and news only stay a moment longer.
export const isStory = ({ content = '', way = '', topic = '', scenes = [] } = {}) => TOLD.includes(content) || (!content && !['podcast', 'vlog'].includes(way) && scenes.length > 2 && !TEACHES.test(topic));
// The last scene lasts a little longer, without words.
export const withTail = (scenes) => scenes.map((s, i) => (i === scenes.length - 1 ? { ...s, rest: (s.rest || 0) + TAIL, last: true } : s));
// Why a story has no end, or nothing. Of a series the last line may point to the next part.
const OPEN = /(\?|…|\.\.\.)\s*["”’]?\s*$|\b(abangan|itutuloy|susunod na (kabanata|bahagi|episode)|to be continued|part two|part 2)\b/i;
export function noEnd(scenes) { const last = String(scenes.at(-1)?.say || '').trim(); return scenes.length > 2 && OPEN.test(last) ? 'the story has no end: its last line only asks or puts off. Say in the last scene what happened in the end and to whom, as a finished sentence' : ''; }
// Before the film is made: no sound effects from the last scene on, the word for the end, and what the viewer is asked stands below it.
export const wordFor = (text) => (/\b(ang|ng|mga|sa|ko|niya|siya|ako|hindi|may|nang)\b/i.test(text) ? 'WAKAS' : 'THE END');
export function endWell(ed, { word = '', series = false, made = true } = {}) {
  const total = totalOf(ed.clips); if (total < 5 || !ed.clips.length) return ''; const said = Math.max(0, ...ed.captions.flat().map((w) => w.end || 0)); let n = ed.clips.length - 1; while (n > 0 && ed.clips[n].src !== undefined && ed.clips[n - 1].src === ed.clips[n].src) n--; // one scene may have been cut into several clips
  const quiet = made ? Math.max(total - 12, Math.min(totalOf(ed.clips.slice(0, n)), total - 3)) : total - 3; const loops = ed.overlays.some((o) => o.by === 'loop'); const did = [];
  const sounds = ed.sounds.filter((s) => s.start < quiet - 0.05); if (sounds.length < ed.sounds.length) did.push(`${ed.sounds.length - sounds.length} tunog sa dulo ang inalis`);
  const from = Math.min(total - 1.4, Math.max(said ? said + 0.15 : 0, total - TAIL)); const free = said && total - said > 1.3 && !loops; let texts = ed.texts.filter((t) => t.by !== 'end');
  if (free) { texts = texts.map((t) => (t.by === 'cta' && t.end > total - 3 ? { ...t, start: from + (word && !series ? 0.35 : 0), end: total, ...(word && !series && { y: 73, size: 6 }) } : t)); if (word && !series) { texts.push({ text: word, kind: 'kinetic', start: from, end: total, x: 50, y: 14, size: 13, color: '#ffffff', by: 'end' }); did.push(`nilagyan ng ${word}`); } }
  const overlays = ed.overlays.filter((o) => !(o.by === 'jolt' && o.start >= quiet - 0.05)); if (did.length || free) ed.put({ sounds, texts, overlays }); return did.join(', ');
}
