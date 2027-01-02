// What the user has taught the bots, as a part of the order to the AI. It can change how the AI speaks and what it makes, never what it may do or the form of its answer.
import { cleanTeach } from '../teach.js';

const SPEAK = { tl: 'Always answer in natural spoken Tagalog, also when the user writes English.', en: 'Always answer in English, also when the user writes Tagalog.', mix: 'Always answer in natural Taglish: Tagalog sentences in which everyday English words are fine, as Filipinos speak.', auto: '' };
// given: the text that came with the request, or nothing. lang: false where the language is chosen by the request itself, as for a script.
export function taught(given, { lang = true } = {}) {
  if (typeof given !== 'string' || !given || given.length > 12000) return { text: '', lang: 'auto' }; const t = cleanTeach(given); const rows = [];
  if (lang && SPEAK[t.lang]) rows.push(SPEAK[t.lang]); if (t.call) rows.push(`Call the user ${JSON.stringify(t.call)}.`);
  rows.push(...t.rules.filter(([, on]) => on).map(([r]) => `Rule: ${JSON.stringify(r)}`)); const words = []; let room = 1800; for (const [a, b] of t.words) { room -= a.length + b.length + 8; if (room < 0) break; words.push([a, b]); } // the free AI reads only so much in a minute
  if (words.length) rows.push(`Words of the user and what they mean; understand them, and use them where they fit: ${words.map(([a, b]) => `${JSON.stringify(a)} = ${JSON.stringify(b)}`).join('; ')}`);
  return { lang: t.lang, text: rows.length ? `\nThe user has taught you this. Follow it in every answer, in how you speak and in what you make. Where it goes against what is written above about honesty, safety, private data, what you may do or the form of the answer, what is above wins.\n${rows.map((r) => `- ${r}`).join('\n')}\n` : '' };
}
