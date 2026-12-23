// Makes an AI voice sound more like the owner. It measures how high the owner speaks and how bright the voice is, and moves the AI voice there.
// Everything happens on the device. It resembles the owner; it is not an exact copy.
import { shiftPitch } from './voicefx.js';

const KEY = 'editor-my-voice';
const BANDS = [160, 300, 550, 1000, 1800, 3200, 5500]; // Hz, the middle of each part of the sound
const SIZE = 2048;

export const loadVoice = () => { try { const v = JSON.parse(localStorage.getItem(KEY)); return v?.pitch > 0 && v.bands?.length === BANDS.length ? v : null; } catch { return null; } };
export const saveVoice = (profile) => localStorage.setItem(KEY, JSON.stringify(profile));
export const dropVoice = () => localStorage.removeItem(KEY);

// How many times a second the voice swings in one moment, or 0 when it is not a clear tone.
function pitchOf(x, from, rate) {
  const [low, high] = [Math.floor(rate / 400), Math.ceil(rate / 65)];
  const size = high * 2;
  if (from + size + high > x.length) return 0;
  let own = 0;
  for (let i = 0; i < size; i += 2) own += x[from + i] ** 2;
  if (own < 1e-4) return 0;
  const score = new Float32Array(high + 1);
  let best = 0;
  for (let lag = low; lag <= high; lag++) {
    let both = 0;
    let other = 0;
    for (let i = 0; i < size; i += 2) { both += x[from + i] * x[from + i + lag]; other += x[from + i + lag] ** 2; }
    score[lag] = both / Math.sqrt(own * other + 1e-9);
    if (score[lag] > score[best]) best = lag;
  }
  if (score[best] < 0.6) return 0;
  // The first strong swing is the voice itself; later ones are repeats of it.
  for (let lag = low + 1; lag < best; lag++) if (score[lag] > score[best] * 0.9 && score[lag] >= score[lag - 1] && score[lag] >= score[lag + 1]) return rate / lag;
  return rate / best;
}
// Loudness around one frequency (Goertzel), averaged over three neighbours.
function bandOf(x, from, rate, hz) {
  let sum = 0;
  for (const f of [hz * 0.8, hz, hz * 1.25]) {
    const c = 2 * Math.cos((2 * Math.PI * f) / rate);
    let [a, b] = [0, 0];
    for (let i = 0; i < SIZE; i++) { const v = x[from + i] * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / SIZE)) + c * a - b; b = a; a = v; }
    sum += a * a + b * b - c * a * b;
  }
  return sum;
}
// { pitch in Hz, bands in dB around their mean, seconds of speech }
export async function measureVoice(buffer) {
  const rate = 16000;
  const offline = new OfflineAudioContext(1, Math.max(1, Math.ceil(buffer.duration * rate)), rate);
  const node = offline.createBufferSource();
  node.buffer = buffer;
  node.connect(offline.destination);
  node.start();
  const x = (await offline.startRendering()).getChannelData(0);
  const starts = [];
  for (let at = 0; at + SIZE < x.length; at += 800) starts.push(at);
  const loud = starts.map((at) => { let s = 0; for (let i = 0; i < SIZE; i += 4) s += x[at + i] ** 2; return s; });
  const limit = [...loud].sort((a, b) => b - a)[Math.floor(loud.length * 0.1)] * 0.06;
  const voiced = starts.filter((_, i) => loud[i] > limit && loud[i] > 0.02);
  const step = Math.max(1, Math.floor(voiced.length / 260));
  const pitches = [];
  const sums = BANDS.map(() => 0);
  for (let i = 0; i < voiced.length; i += step) {
    const p = pitchOf(x, voiced[i], rate);
    if (p) pitches.push(p);
    BANDS.forEach((hz, b) => { sums[b] += bandOf(x, voiced[i], rate, hz); });
  }
  if (pitches.length < 8) return null;
  const db = sums.map((s) => 10 * Math.log10(s + 1e-9));
  const mean = db.reduce((a, b) => a + b) / db.length;
  return { pitch: pitches.sort((a, b) => a - b)[Math.floor(pitches.length / 2)], bands: db.map((v) => v - mean), seconds: voiced.length * 0.05 };
}
export async function soundLike(buffer, me) {
  const now = await measureVoice(buffer);
  if (!now) return buffer;
  const { sampleRate: rate, length } = buffer;
  const ratio = Math.min(1.45, Math.max(0.68, me.pitch / now.pitch));
  const context = new OfflineAudioContext(1, length, rate);
  const moved = context.createBuffer(1, length, rate);
  moved.copyToChannel(Math.abs(ratio - 1) < 0.03 ? buffer.getChannelData(0) : shiftPitch(buffer.getChannelData(0), ratio, rate), 0);
  const after = await measureVoice(moved) || now;
  const node = context.createBufferSource();
  node.buffer = moved;
  const last = BANDS.reduce((from, hz, i) => {
    const filter = context.createBiquadFilter();
    filter.type = 'peaking';
    filter.frequency.value = hz;
    filter.Q.value = 1.1;
    filter.gain.value = Math.min(9, Math.max(-9, (me.bands[i] - after.bands[i]) * 0.8));
    from.connect(filter);
    return filter;
  }, node);
  const even = context.createDynamicsCompressor();
  even.threshold.value = -20;
  even.ratio.value = 3;
  last.connect(even).connect(context.destination);
  node.start();
  return context.startRendering();
}

// How long a sound is, in seconds.
export const measureSeconds = async (blob) => (await new OfflineAudioContext(1, 1, 24000).decodeAudioData(await blob.arrayBuffer())).duration;
