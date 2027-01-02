// Every voice of the site behind one door: readLines(lines, who) gives the sound of each line.
// hannah, troy, daniel: free, English. kore, leda, puck, orus: Tagalog, with a free Google key. like: like the owner's sample. copy: the paid copy at ElevenLabs.
import { splitScript } from './captions.js';
import { orderOf, tagOf } from './delivery.js';
import { bufferOf, geminiKey, geminiReady, GEMINI_VOICES, speakTagalog } from './gemini.js';
import { loadVoice, soundLike } from './myvoice.js';
import { canPhone, PHONE, phoneLines, phoneNow } from './phone-voice.js';
import { call, joinLines, sound } from './voiceover.js';

export const VOICE_CHOICES = [
  ['kore', 'AI na babae, Tagalog'], ['puck', 'AI na lalaki, Tagalog'], ['hannah', 'AI na babae, English'], ['troy', 'AI na lalaki, English'],
  ['like', 'Gaya ng boses ko'], ['copy', 'Kopya ng boses ko (ElevenLabs)'],
];
export const isGoogle = (who) => Object.hasOwn(GEMINI_VOICES, who);
// Whether this voice needs the Google key: the Tagalog ones, and one like the owner's for a Tagalog script.
export const needsGoogle = (who, tagalog) => isGoogle(who) || (who === 'like' && tagalog);
// Asks for the key when it is needed. A voice like the owner's can go on without it, in the English voice with an accent.
export const voiceReady = (who, tagalog, skip = '') => (!phoneNow() && needsGoogle(who, tagalog) && !geminiKey() ? geminiReady(who === 'like' ? 'Ituloy nang may accent' : skip) : Promise.resolve(true));
export const choicesFor = (language) => [...VOICE_CHOICES, ...(canPhone() ? [[PHONE, 'Boses ng phone (kahit offline)']] : [])].filter(([id]) => (language === 'tl' ? !['hannah', 'troy'].includes(id) : !isGoogle(id)));


// hard: 0 to 100, how firm the voice should read; the paid copy reads as it does. onStep(i) tells which line is being made; onLine(i, blob) gives each as soon as it is there.
export async function readLines(lines, who, { tagalog = false, hard = 0, signal, onStep = () => {}, onLine = () => {} } = {}) {
  const me = who === 'like' ? loadVoice() : null;
  if (who === 'like' && !me) throw new Error('Mag-upload o mag-record muna ng boses mo.');
  const deep = me && me.pitch < 165;
  const out = [];
  const done = async (i, parts) => { out[i] = joinLines(me ? await Promise.all(parts.map(async (p) => ({ ...p, buffer: await soundLike(p.buffer, me) }))) : parts).blob; await onLine(i, out[i]); };
  if (who === PHONE || phoneNow()) { // the phone reads
    if (!canPhone()) throw new Error('Sa Android app lang ang boses ng phone. Pumili ng ibang boses.'); for (const [i, text] of lines.entries()) { onStep(i); const { rate, parts } = await phoneLines([text], me || who, signal, !tagalog && ['hannah', 'troy'].includes(who)); await done(i, [{ text, buffer: bufferOf(parts[0], rate) }]); } return out;
  }
  if (needsGoogle(who, tagalog) && geminiKey()) {
    onStep(0);
    const { rate, parts } = await speakTagalog(lines, me || who, signal, true, orderOf(hard));
    for (const [i, text] of lines.entries()) { onStep(i); await done(i, [{ text, buffer: bufferOf(parts[i], rate) }]); }
    return out;
  }
  if (isGoogle(who)) throw new Error('Ilagay muna ang libreng Google key.');
  const tag = who === 'copy' ? '' : tagOf(hard);
  for (const [i, line] of lines.entries()) {
    onStep(i);
    const parts = [];
    for (const text of splitScript(line, who === 'copy' ? 280 : tag ? 175 : 200)) {
      const answer = who === 'copy' ? await call('box', { action: 'voiceSay', text }, signal) : await call('speak', { text: `${tag} ${text}`.trim(), voice: me ? (deep ? 'daniel' : 'hannah') : who }, signal);
      parts.push({ text, buffer: await sound(await answer.blob()) });
    }
    if (!parts.length) throw new Error('Walang babasahin sa isang eksena.');
    await done(i, parts);
  }
  return out;
}
