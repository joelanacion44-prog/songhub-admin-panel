// Text to speech with the free voices of Google AI Studio: lines in, a sound for each line out. One or two voices, each with one request.
import { orderOf } from './delivery.js';
import { bufferOf, speakTagalog } from './gemini.js';
import { orderFor } from './tts-voices.js';

export const DUO = /^\s*([AB12])\s*[:.)-]\s*/i; // "A: ..." and "B: ..." say who talks
// Which voice reads a line: what is written before it, else by turns. Gives { say, second }.
export function parted(lines, two) {
  const named = two && lines.some((l) => DUO.test(l));
  return lines.map((line, i) => {
    const mark = line.match(DUO)?.[1];
    return { say: two && mark ? line.replace(DUO, '') : line, second: Boolean(two) && (named ? /[B2]/i.test(mark || '') : i % 2 === 1) };
  });
}
// values: { voice, second: another voice or '', mood, language: 'tl' or 'en' }; hard: how firm, from a Speed speech node after it. Gives an AudioBuffer for each line.
export async function speakLines(lines, { voice, second = '', mood = '', language = 'tl' }, { hard = 0, signal, tell = () => {} } = {}) {
  const english = language === 'en';
  // With a mood only "clear and direct" is added: the firmest order has a mood of its own.
  const manner = [orderFor(mood, english), !english && mood !== 'matigas' && orderOf(mood ? Math.min(hard, 50) : hard)].filter(Boolean).join(english ? ', ' : ', at ');
  const parts = parted(lines, second);
  const out = [];
  for (const [who, name] of [[false, voice], [true, second]]) {
    const mine = parts.map((p, i) => [p.say, i]).filter(([, i]) => parts[i].second === who);
    if (!mine.length) continue;
    tell(second ? `Ginagawa ang boses ni ${name}` : 'Ginagawa ang boses');
    const { rate, parts: sounds } = await speakTagalog(mine.map(([say]) => say), name, signal, true, manner, english);
    mine.forEach(([, i], k) => { out[i] = bufferOf(sounds[k], rate); });
  }
  return out;
}
