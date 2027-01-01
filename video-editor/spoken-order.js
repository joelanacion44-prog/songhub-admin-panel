// The order that goes to a voice of an AI, and what to do when the voice reads the order itself. Pure, so it can be tested.
const EN = new Set('the a an of to and in is it his her he she was were with that this for on at they their them but from by as be are not you your who what when into out had has have would could one then there him its it\'s will'.split(' '));
const TL = new Set('ang ng mga sa si ni na ay at kay niya siya sila nila ako mo ko ka kung pero may isang isa hindi wala nang kaya dahil para ito iyon yung yun lang din rin naman pala sina nina kanyang kaniyang'.split(' '));
// The language in which the lines are really written; `other` when it cannot be told.
export function writtenInEnglish(lines, other = false) {
  const words = lines.join(' ').toLowerCase().match(/[\p{L}']+/gu) || []; const en = words.filter((w) => EN.has(w)).length; const tl = words.filter((w) => TL.has(w)).length; return en + tl < 3 || en === tl ? other : en > tl;
}
export const orderText = (lines, how, english) => `Synthesize speech in ${english ? 'English' : 'Filipino (Tagalog)'}. Voice: ${how}. Pause between paragraphs. Speak only the transcript.\n\n### TRANSCRIPT\n${lines.join('\n\n')}`;
const key = (w) => String(w).toLowerCase().normalize('NFD').replace(/[^a-z]/g, '');
const ORDER = /^(synthes\w*|speech|filipino\w*|tagalog|voice|natural|telling|story|friend|pause|between|paragraphs?|speak|only|transcripts?|transcripsyon|firm|serious|direct|stressed|rests?|tone)$/;
// How many seconds at the start are the order and not the script; 0 when it was not read.
export function orderHeard(words, lines) {
  const own = new Set(lines.join(' ').split(/\s+/).map(key)); const head = words.slice(0, 70); const hits = head.map((w, i) => [key(w.word), i]).filter(([k]) => ORDER.test(k) && !own.has(k)); if (hits.length < 4 || hits[0][1] > 4) return 0;
  let last = hits[0][1]; for (const [, i] of hits) { if (i - last > 14) break; last = i; } const next = words[last + 1]; return next ? Math.max(words[last].end, next.start - 0.06) : words[last].end;
}
