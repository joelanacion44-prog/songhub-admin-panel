// The ear of Jarvis, for every page where the assistant stands: it listens only after the button is pressed, stops by itself after the last word, draws the voice as a wave,
// and gives the sound to who can turn it into words. Nothing is kept.
import { encodeWav } from './captions.js';
import { tint } from './jarvis-themes.js';
import { play } from './node-sound.js';

const put = (el, text) => { if (el.textContent !== text) el.textContent = text; }; const MOST = 8; const RATE = 16000;
// The words of a sound, by the server of the site. word: the password of this tab.
export async function wordsOf(wav, word) { const r = await fetch('/api/transcribe', { method: 'POST', headers: { 'content-type': 'audio/wav', 'x-editor-password': encodeURIComponent(word) }, body: wav }).catch(() => { throw new Error('Hindi maabot ang server. I-check ang internet.'); }); const body = await r.json().catch(() => ({})); if (!r.ok) throw new Error(body.error || `Nagka-error ang server (${r.status}).`); return (body.words || []).map((w) => w.word).join(' '); }
// api: { mic: button, wave: canvas 440 x 44, note(text, seconds), voice(0 to 1), hear(wav): text, heard(text), changed() }
export function createEar(api) {
  const { mic, wave } = api; let heard = null;
  const line = wave.getContext('2d'); let waveAt = 0; function still() { line.clearRect(0, 0, 440, 44); line.fillStyle = `${tint('#39cfff')}66`; for (let i = 0; i < 55; i++) line.fillRect(i * 8 + 2, 21, 4, 2); } still();
  async function listen() {
    if (heard) return heard.stop(); if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) return api.note('Hindi kaya ng browser na ito ang mikropono. I-type na lang ang utos.');
    let stream; heard = { stop() {} }; try { stream = await navigator.mediaDevices.getUserMedia({ audio: { noiseSuppression: true, echoCancellation: true } }); } catch { heard = null; return api.note('Hindi mabuksan ang mikropono. Payagan ito sa browser.'); }
    const ctx = new AudioContext(); const ear = ctx.createAnalyser(); ear.fftSize = 512; ear.smoothingTimeConstant = 0.6; ctx.createMediaStreamSource(stream).connect(ear); const bins = new Uint8Array(ear.frequencyBinCount); const recorder = new MediaRecorder(stream); const parts = []; recorder.addEventListener('dataavailable', (e) => parts.push(e.data)); const began = Date.now(); let spoke = 0; let over = false;
    const end = () => { if (over) return; over = true; recorder.stop(); }; heard = { stop: end }; put(mic, 'Tapos na'); mic.setAttribute('aria-pressed', 'true'); api.note('Nakikinig. Sabihin ang utos.', MOST + 2); play('tap'); api.changed?.();
    const look = () => { if (over) return; waveAt = requestAnimationFrame(look); ear.getByteFrequencyData(bins); let sum = 0; line.clearRect(0, 0, 440, 44); for (let i = 0; i < 55; i++) { const v = bins[2 + Math.floor(Math.abs(i - 27) * 2.4)] / 255; sum += v; const h = Math.max(2, v * 42); line.fillStyle = v > 0.55 ? tint('#ffc45a') : tint('#39cfff'); line.fillRect(i * 8 + 2, 22 - h / 2, 4, h); } const loud = sum / 55; api.voice(Math.min(1, loud * 1.9)); if (loud > 0.2) spoke = Date.now(); if (Date.now() - began > MOST * 1000 || (spoke && Date.now() - spoke > 1300)) end(); }; look(); // it stops by itself after the last word
    const ended = new Promise((ok) => { recorder.addEventListener('stop', ok, { once: true }); }); recorder.start(); const guard = setTimeout(end, (MOST + 1) * 1000);
    try {
      await ended; stream.getTracks().forEach((x) => x.stop()); cancelAnimationFrame(waveAt); still(); api.voice(0); put(mic, 'Iniintindi…'); mic.disabled = true; if (!spoke) return api.note('Wala akong narinig. Lumapit nang kaunti at subukan ulit.');
      const sound = await ctx.decodeAudioData(await new Blob(parts, { type: recorder.mimeType }).arrayBuffer()); const off = new OfflineAudioContext(1, Math.ceil(sound.duration * RATE), RATE); const from = off.createBufferSource(); from.buffer = sound; from.connect(off.destination); from.start(); const text = (await api.hear(new Blob([encodeWav((await off.startRendering()).getChannelData(0), RATE)], { type: 'audio/wav' }))).replace(/[.!?,]+$/, '').trim();
      if (!text) return api.note('Hindi ko naintindihan. Subukan ulit, o i-type ang utos.'); api.heard(text);
    } catch (error) { console.warn(error); api.note(error.message || 'Hindi ko naintindihan. Subukan ulit.'); } finally { clearTimeout(guard); stream.getTracks().forEach((x) => x.stop()); ctx.close(); heard = null; mic.disabled = false; put(mic, 'Magsalita'); mic.setAttribute('aria-pressed', 'false'); api.changed?.(); }
  }
  return { listen, on: () => Boolean(heard), stop: () => heard?.stop() };
}
