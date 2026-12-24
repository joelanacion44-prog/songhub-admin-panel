// The voices of the bots. The device reads the words, each bot in its own pitch and pace; without a usable voice they beep in syllables.
import { pickVoice } from './guide.js';

const KEY = 'bot-voice';
const speech = window.speechSynthesis;
export const MODES = [['1', 'Boses: sa akin lang'], ['2', 'Boses: lahat ng usapan'], ['0', 'Boses: patay']];
let mode = '1';
try { mode = localStorage.getItem(KEY) ?? '1'; } catch { /* only for this visit */ }
export const voiceMode = () => mode;
export function setMode(next) { mode = next; try { localStorage.setItem(KEY, next); } catch { /* only for this visit */ } if (next === '0') hush(); }

const hash = (id) => [...id].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7);
// 0.65 is deep, 1.75 is high; the pace is different too, so that nobody sounds like another.
export const toneFor = (id) => { const h = hash(id); return { pitch: 0.65 + ((h % 23) / 22) * 1.1, rate: 0.94 + ((h >> 5) % 6) * 0.045 }; };
speech?.getVoices(); // the list comes later
function voiceFor(id) {
  const all = speech?.getVoices() || [];
  const best = pickVoice(all);
  if (!best) return null;
  const same = all.filter((v) => v.lang.slice(0, 2) === best.lang.slice(0, 2)); // more than one: they are divided
  return same[hash(id) % same.length] || best;
}
// Emoji, links and signs are not read; a long answer ends after a sentence.
export function spoken(text, most = 320) {
  const plain = String(text).replace(/https?:\/\/\S+/g, '').replace(/[\p{Extended_Pictographic}\u{FE0F}♥♪★✓•*#_]/gu, ' ').replace(/\n+/g, '. ').replace(/\bAI\b/g, 'ey ay').replace(/2D/g, 'tu di').replace(/3D/g, 'tri di').replace(/\s+/g, ' ').trim();
  if (plain.length <= most) return plain;
  const cut = plain.slice(0, most);
  const end = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('! '), cut.lastIndexOf('? '));
  return end > 80 ? cut.slice(0, end + 1) : `${cut.slice(0, cut.lastIndexOf(' '))}…`;
}

let context = null;
// Browsers let a page sound only after a tap; call this in one.
export function unlock() {
  try { context ??= new AudioContext(); context.resume(); } catch { /* no sound here */ }
}
function beeps(id, text) {
  if (!context || context.state !== 'running') return Promise.resolve();
  const { pitch } = toneFor(id);
  const parts = Math.min(26, Math.max(3, (text.match(/[aeiou]/gi) || []).length));
  const start = context.currentTime + 0.03;
  for (let i = 0; i < parts; i++) {
    const tone = context.createOscillator();
    const loud = context.createGain();
    const at = start + i * 0.085;
    tone.type = 'triangle';
    const high = 260 * pitch * (1 + (((text.charCodeAt(i * 2 % text.length) || 60) % 9) - 4) * 0.055);
    tone.frequency.setValueAtTime(high, at);
    tone.frequency.linearRampToValueAtTime(high * 1.12, at + 0.06);
    loud.gain.setValueAtTime(0, at);
    loud.gain.linearRampToValueAtTime(0.07, at + 0.012);
    loud.gain.linearRampToValueAtTime(0, at + 0.072);
    tone.connect(loud).connect(context.destination);
    tone.start(at);
    tone.stop(at + 0.08);
  }
  return new Promise((ok) => { setTimeout(ok, parts * 85 + 80); });
}

const queue = [];
let going = false;
let ended = null; // ends the sentence that is heard now
export const speaking = () => going || queue.length > 0;
export function hush() { queue.length = 0; speech?.cancel(); ended?.(); }
function read(id, text) {
  const voice = voiceFor(id);
  if (!voice) return beeps(id, text);
  return new Promise((ok) => {
    const words = new SpeechSynthesisUtterance(text);
    Object.assign(words, { voice, lang: voice.lang, ...toneFor(id) });
    const late = setTimeout(() => ended?.(), 4000 + text.length * 130); // some browsers never tell that it is over
    ended = () => { clearTimeout(late); ended = null; ok(); };
    words.onend = words.onerror = () => ended?.();
    speech.speak(words);
  });
}
// own: said to the owner; the others are only heard when the owner wants to hear everything. on(true | false): while it is heard.
export async function speak(id, text, { own = true, on = () => {} } = {}) {
  const words = spoken(text);
  if (mode === '0' || (!own && mode !== '2') || !words || (!own && speaking())) return;
  queue.push({ id, words, on });
  if (going) return;
  going = true;
  while (queue.length) {
    const now = queue.shift();
    now.on(true);
    await read(now.id, now.words);
    now.on(false);
  }
  going = false;
}
