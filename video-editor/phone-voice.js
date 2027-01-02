// The voice of the phone itself, in the Android app: free, and without internet. On the website there is none (canPhone() is false) and everything stays as it was.
// The app gives window.eksenaApp.speak({ text, pitch, voice, lang }): a WAV file as a Blob.
import { TTS_VOICES } from './tts-voices.js';

export const PHONE = 'phone';
export const canPhone = () => typeof globalThis.eksenaApp?.speak === 'function';
// Without internet the voices of Google and of the server cannot be reached: then the phone reads.
export const phoneNow = () => canPhone() && globalThis.navigator?.onLine === false;
const MEN = new Set([...TTS_VOICES.filter(([, , who]) => who === 'lalaki').map(([id]) => id), 'troy', 'daniel', 'austin']);
// Every name gets its own place in the row of voices and its own pitch, so that the people of a story do not all sound alike. Pure.
export function toneOf(voice) { const id = typeof voice === 'object' ? (voice?.pitch < 165 ? 'orus' : 'leda') : String(voice || ''); if (!id || id === PHONE) return { voice: -1, pitch: 0 }; const n = Math.max(0, TTS_VOICES.findIndex(([v]) => v === id)); return { voice: n, pitch: (MEN.has(id) ? 0.82 : 1.1) + (n % 5) * 0.03 }; }
// Gives { rate, parts: Float32Array[] }, one part for each line, like speakTagalog of gemini.js.
export async function phoneLines(lines, voice, signal, english = false) {
  const tone = toneOf(voice); const rate = 24000; const parts = []; const context = new OfflineAudioContext(1, 1, rate);
  for (const text of lines) { signal?.throwIfAborted(); const blob = await globalThis.eksenaApp.speak({ text, ...tone, lang: english ? 'en' : 'tl' }); const buffer = await context.decodeAudioData(await blob.arrayBuffer()); parts.push(buffer.getChannelData(0)); }
  return { rate, parts };
}
