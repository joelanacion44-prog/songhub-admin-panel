// Reads words aloud with an AI voice and puts them on a video: for the narrator of the Live editor and for the bots of the office.
import { deliver, keptManner, orderOf, tagOf } from './delivery.js';
import { encodeWav, groupWords, splitScript } from './captions.js';
import { bufferOf, geminiKey, speakTagalog } from './gemini.js';
import { loadVoice, soundLike } from './myvoice.js';
import { evenLoudness } from './resound.js';
import { timeWords } from './story.js';

const PASSWORD = 'editor-password';
const RATE = 24000;
const GAP = 0.18; // seconds between the lines

export async function call(path, body, signal) {
  const response = await fetch(`/api/${path}`, { method: 'POST', signal, headers: { 'content-type': 'application/json', 'x-editor-password': encodeURIComponent(sessionStorage.getItem(PASSWORD) || '') }, body: JSON.stringify(body) }).catch((error) => { throw error.name === 'AbortError' ? error : new Error('Hindi maabot ang server. I-check ang internet.'); });
  if (response.ok) return response;
  if (response.status === 401) sessionStorage.removeItem(PASSWORD);
  throw new Error((await response.json().catch(() => ({}))).error || `Hindi nagawa ang boses (${response.status}).`);
}
export async function sound(blob) {
  const context = new OfflineAudioContext(1, 1, RATE);
  const buffer = await context.decodeAudioData(await blob.arrayBuffer());
  if (buffer.numberOfChannels === 1) return buffer;
  const one = context.createBuffer(1, buffer.length, RATE);
  const [a, b] = [buffer.getChannelData(0), buffer.getChannelData(1)];
  one.copyToChannel(a.map((v, i) => (v + b[i]) / 2), 0);
  return one;
}
export const toWav = (samples) => new Blob([encodeWav(samples, RATE)], { type: 'audio/wav' });
// parts: [{ text, buffer }], the lines one after the other from start. Returns { blob, words, seconds }.
export function joinLines(parts, start = 0, hard = 0) { // hard: a firm reader waits less between the lines
  const gap = Math.round(GAP * (1 - hard / 150) * RATE);
  const all = new Float32Array(parts.reduce((n, p) => n + p.buffer.length + gap, 0));
  const words = [];
  let at = 0;
  for (const { text, buffer } of parts) {
    all.set(evenLoudness(buffer.getChannelData(0)), at);
    words.push(...timeWords(text, start + at / RATE, buffer.duration));
    at += buffer.length + gap;
  }
  return { blob: toWav(all), words, seconds: all.length / RATE };
}
// How long a script has to be for this video.
export const lengthFor = (seconds) => [15, 30, 60, 90].find((s) => s >= seconds * 0.85) || 90;

/* ---------- asked for in the office ---------- */

const VOICE = /\b(voice[\s-]*overs?|narrat\w*|narasyon|dubbing)\b|\b(lagyan|dagdag\w*|magdagdag|maglagay|lagay)\b.{0,24}\bboses\b/i; // only 'boses' is also what the captions are made of
const CHANGED = /\b(robot|trailer|halimaw|multo|alien|chipmunk|radyo|radio|telepono|phone|echo|effect)\b/i; // another sound for the voice that is there
const NOT = /\b(alis\w*|tanggal\w*|burah\w*|remove|delete|hina\w*|lakas\w*|volume|linis\w*|clean|mute|noise)\b/i;
// Splits a wish into what is about a voiceover and the rest.
export function voiceWish(wish) {
  const quoted = wish.match(/["“]([^"”]{3,})["”]/)?.[1];
  const parts = quoted ? [wish] : wish.split(/\s*(?:[,;\n]|\btapos\b|\bsaka\b|\bat(?=\s+(?:lagyan|gaw|laki|alis|palit|dagdag|putul|mag|i-)))\s*/i).filter(Boolean);
  const mine = parts.filter((p) => VOICE.test(p) && !NOT.test(p) && !(CHANGED.test(p) && !/over|narrat/i.test(p)));
  return mine.length ? { voice: mine.join(', '), quoted, rest: parts.filter((p) => !mine.includes(p)).join(', ') } : null;
}
const topicIn = (wish) => wish.match(/\b(?:tungkol sa|about|paksa:?|topic:?)\s+(.{3,200})/i)?.[1].trim() || '';
// Writes (unless the words were given) and reads a voiceover for the open video. The voice speaks Tagalog with the owner's copy or with the free key of Google, else English.
// say(text) tells what is going on. Returns { text } about what was done, or { text, script } when the owner has to read it.
export async function addVoice(ed, { voice, quoted = '' }, say, signal) {
  const copy = await call('box', { action: 'voiceState' }, signal).then((r) => r.json()).catch(() => ({}));
  const tagalog = /\b(tagalog|filipino|taglish)\b/i.test(voice);
  const mine = /\b(ako|akin|sarili|boses ko)\b/i.test(voice);
  const english = /\benglish\b/i.test(voice);
  const me = mine && !copy.name ? loadVoice() : null;
  const google = !copy.name && !english && Boolean(geminiKey()) && (!mine || me);
  const to = (copy.name && !english) || google || tagalog || mine ? 'tl' : 'en';
  let script = quoted;
  if (!script) {
    const heard = ed.captions.map((c) => c.map((w) => w.word).join(' ')).join(' ').slice(0, 320);
    const topic = topicIn(voice);
    if (!topic && !heard) throw new Error('Sabihin kung tungkol saan ang voice over. Halimbawa: lagyan ng voice over tungkol sa pag-iipon.');
    say('Isinusulat ang voice over…');
    script = (await (await call('script', { topic: `${topic || 'Ang laman ng video'}${heard ? `. Sinasabi sa video: ${heard}` : ''}`.slice(0, 500), to, seconds: lengthFor(ed.player.duration) }, signal)).json()).text;
  }
  if (!copy.name && !google && (tagalog || mine)) return { text: 'Isinulat ko ang voice over sa Tagalog. Para ako ang bumasa, ilagay ang libreng Google key sa Settings. O basahin mo ito, i-record sa phone, at ipadala rito ang recording. Ako ang maglalagay', script };
  const pieces = splitScript(script, 175);
  const manner = keptManner();
  const parts = [];
  if (google) {
    say('Ginagawa ang boses…');
    const made = await speakTagalog(pieces, me || (/\b(lalaki|male)\b/i.test(voice) ? 'puck' : 'kore'), signal, true, orderOf(manner.hard));
    for (const [i, text] of pieces.entries()) { const buffer = bufferOf(made.parts[i], made.rate); parts.push({ text, buffer: me ? await soundLike(buffer, me) : buffer }); }
  } else for (const [i, text] of pieces.entries()) {
    say(`Ginagawa ang boses, ${i + 1} sa ${pieces.length}…`);
    const blob = await (await (copy.name ? call('box', { action: 'voiceSay', text }, signal) : call('speak', { text: `${tagOf(manner.hard)} ${text}`.trim(), voice: /\b(lalaki|male)\b/i.test(voice) ? 'daniel' : 'hannah' }, signal))).blob();
    parts.push({ text, buffer: await sound(blob) });
  }
  const { blob, words, seconds } = joinLines(await Promise.all(parts.map(async (p) => ({ ...p, buffer: await deliver(p.buffer, manner) }))), 0, manner.hard);
  const captions = ed.captions.length ? null : groupWords(words.filter((w) => w.start < ed.player.duration), Number(ed.value('max')));
  await ed.narrate(blob, 0, copy.name ? 'Kopya ng boses ko' : 'Voice over', captions);
  const over = seconds - ed.player.duration;
  return { text: `Nailagay ang voice over${copy.name ? ' sa boses mo' : me ? ' na kahawig ng boses mo' : google ? ' sa Tagalog' : ' sa boses ng AI, English lang ang walang key'}${over > 0.5 ? `. Sobra ito ng ${over.toFixed(1)} segundo at mapuputol sa dulo` : ''}. Hininaan ang tunog ng video` };
}
// A recording of the owner.
export async function putVoice(ed, file) {
  await ed.narrate(file, 0, 'Boses ko', null);
  return { text: 'Nailagay ang boses mo sa video. Hininaan ang tunog ng video', changed: true };
}
