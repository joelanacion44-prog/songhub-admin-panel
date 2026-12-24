// Hears the owner: records until there is silence and gives it as a small WAV file. Works in every browser with a microphone.
import { encodeWav } from './captions.js';

const RATE = 16000;
// level(0 to 1): how loud it is now. Null when nothing was said. Throws when the microphone is closed.
export async function hear({ signal, level = () => {}, most = 25, patience = 8 }) {
  let stream;
  try { stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } }); } catch (error) { console.warn(error); throw new Error('Hindi mabuksan ang mikropono. Payagan ito sa settings ng browser.'); }
  const context = new AudioContext();
  const meter = context.createAnalyser();
  meter.fftSize = 1024;
  context.createMediaStreamSource(stream).connect(meter);
  const recorder = new MediaRecorder(stream);
  const chunks = [];
  recorder.ondataavailable = (e) => chunks.push(e.data);
  const done = new Promise((ok) => { recorder.onstop = ok; });
  const values = new Float32Array(1024);
  let [noise, spokenFor, silent, said] = [0.004, 0, 0, false];
  recorder.start();
  const began = performance.now();
  let last = began;
  try {
    for (;;) {
      await new Promise((ok) => { setTimeout(ok, 50); });
      if (signal?.aborted) return null;
      const now = performance.now();
      const step = (now - last) / 1000;
      last = now;
      meter.getFloatTimeDomainData(values);
      const loud = Math.sqrt(values.reduce((n, v) => n + v * v, 0) / values.length);
      level(Math.min(1, loud * 7));
      if (loud < noise * 2) noise = noise * 0.95 + loud * 0.05; // the hum of the room
      if (loud > Math.max(0.011, noise * 3.2)) { spokenFor += step; silent = 0; } else silent += step;
      if (spokenFor > 0.25) said = true;
      if (said && silent > 1.3) break;
      const seconds = (now - began) / 1000;
      if (seconds > most || (!said && seconds > patience)) break;
    }
  } finally {
    level(0);
    if (recorder.state !== 'inactive') recorder.stop();
    await done;
    stream.getTracks().forEach((t) => t.stop());
    context.close();
  }
  if (!said) return null;
  const buffer = await new OfflineAudioContext(1, 1, RATE).decodeAudioData(await new Blob(chunks, { type: recorder.mimeType }).arrayBuffer());
  return encodeWav(buffer.getChannelData(0), RATE);
}
// What a machine writes when it hears only noise.
export const isNoise = (text) => !/[\p{L}]{2}/u.test(text) || /^\W*(thank you( for watching)?|thanks for watching|salamat sa panonood|you|bye|subscribe.*|\[.*\]|\(.*\))\W*$/i.test(text);
