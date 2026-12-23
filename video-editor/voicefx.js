// Changes how a voiceover sounds. Every effect keeps the timing, so captions stay in step.
import { stretch } from './stretch.js';

export const VOICE_EFFECTS = [
  ['', 'Wala'], ['clean', 'Linisin ang ingay'], ['chipmunk', 'Chipmunk'], ['high', 'Mataas'], ['low', 'Mababa'],
  ['monster', 'Halimaw'], ['robot', 'Robot'], ['phone', 'Telepono'], ['radio', 'Lumang radyo'], ['echo', 'Echo'], ['hall', 'Malaking kuwarto'],
];
export const VOICES_MORE = [
  ['trailer', 'Boses ng trailer'], ['ghost', 'Multo'], ['alien', 'Alien'], ['water', 'Nasa ilalim ng tubig'], ['cave', 'Nasa kuweba'], ['choir', 'Koro'], ['mega', 'Megaphone'], ['shaky', 'Nanginginig'],
];
VOICE_EFFECTS.push(...VOICES_MORE);
const PITCH = { chipmunk: 1.6, high: 1.22, low: 0.84, monster: 0.62, trailer: 0.78, ghost: 0.9, alien: 1.32 };

// Reads the sound faster or slower, then stretches it back to its old length.
export function shiftPitch(samples, pitch, rate) {
  const quick = new Float32Array(Math.floor(samples.length / pitch));
  for (let i = 0; i < quick.length; i++) {
    const at = i * pitch;
    const k = Math.floor(at);
    quick[i] = samples[k] + ((samples[k + 1] ?? 0) - samples[k]) * (at - k);
  }
  return stretch([quick], quick.length / samples.length, rate)[0];
}

/* ---------- noise ---------- */
const SIZE = 1024;

// In-place Fourier transform of SIZE points.
function fourier(re, im) {
  for (let i = 1, j = 0; i < SIZE; i++) {
    let bit = SIZE >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; }
  }
  for (let len = 2; len <= SIZE; len <<= 1) {
    const half = len >> 1;
    for (let k = 0; k < half; k++) {
      const c = Math.cos((-2 * Math.PI * k) / len);
      const s = Math.sin((-2 * Math.PI * k) / len);
      for (let a = k; a < SIZE; a += len) {
        const b = a + half;
        const x = re[b] * c - im[b] * s;
        const y = re[b] * s + im[b] * c;
        re[b] = re[a] - x; im[b] = im[a] - y;
        re[a] += x; im[a] += y;
      }
    }
  }
}

// Learns the hiss and hum from the quietest moments and takes it out of every moment, also from under the voice.
export async function denoise(samples) {
  const hop = SIZE / 2;
  const frames = Math.floor(samples.length / hop) + 1;
  const loud = new Float32Array(frames);
  for (let f = 0; f < frames; f++) {
    let sum = 0;
    for (let i = f * hop; i < Math.min(samples.length, f * hop + hop); i++) sum += samples[i] ** 2;
    loud[f] = Math.sqrt(sum / hop);
  }
  const sorted = loud.filter((x) => x > 1e-5).sort(); // digital silence teaches nothing
  const quiet = sorted[Math.floor(sorted.length * 0.12)] || 0;
  if (!quiet || sorted[Math.floor(sorted.length * 0.95)] < quiet * 3) return samples.slice(); // no pauses to learn from
  const window = Float32Array.from({ length: SIZE }, (_, i) => Math.sin((Math.PI * (i + 0.5)) / SIZE));
  const re = new Float32Array(SIZE);
  const im = new Float32Array(SIZE);
  const load = (f) => { for (let i = 0; i < SIZE; i++) { re[i] = (samples[(f - 1) * hop + i] || 0) * window[i]; im[i] = 0; } fourier(re, im); };
  const noise = new Float32Array(hop + 1);
  const calm = [];
  for (let f = 1; f < frames; f++) if (loud[f] > 1e-5 && loud[f] <= quiet && loud[f - 1] <= quiet * 1.3) calm.push(f);
  if (!calm.length) return samples.slice();
  const step = Math.ceil(calm.length / 400);
  let used = 0;
  for (let k = 0; k < calm.length; k += step) { load(calm[k]); used++; for (let i = 0; i <= hop; i++) noise[i] += re[i] ** 2 + im[i] ** 2; }
  for (let i = 0; i <= hop; i++) noise[i] = (noise[i] / used) * 2.5;
  const out = new Float32Array(samples.length);
  const gain = new Float32Array(hop + 1).fill(0.1);
  const raw = new Float32Array(hop + 1);
  for (let f = 0; f <= frames; f++) {
    if (f % 1500 === 1499) await new Promise((done) => { setTimeout(done); }); // keeps the page alive
    load(f);
    for (let i = 0; i <= hop; i++) raw[i] = Math.max(0.1, 1 - noise[i] / (re[i] ** 2 + im[i] ** 2 + 1e-12));
    for (let i = 0; i <= hop; i++) {
      const wanted = (raw[Math.max(0, i - 1)] + 2 * raw[i] + raw[Math.min(hop, i + 1)]) / 4;
      gain[i] += (wanted - gain[i]) * (wanted > gain[i] ? 0.8 : 0.35);
      re[i] *= gain[i]; im[i] *= gain[i];
      if (i && i < hop) { re[SIZE - i] = re[i]; im[SIZE - i] = -im[i]; }
    }
    for (let i = 0; i < SIZE; i++) im[i] = -im[i]; // the way back is the same transform, mirrored
    fourier(re, im);
    for (let i = 0; i < SIZE; i++) { const at = (f - 1) * hop + i; if (at >= 0 && at < out.length) out[at] += (re[i] / SIZE) * window[i]; }
  }
  return out;
}

// Turns down everything that is not much louder than the quietest part of the recording.
export function gate(samples, rate) {
  const size = Math.round(rate * 0.02);
  const loud = Array.from({ length: Math.ceil(samples.length / size) }, (_, k) => {
    let sum = 0;
    const end = Math.min(samples.length, (k + 1) * size);
    for (let i = k * size; i < end; i++) sum += samples[i] ** 2;
    return Math.sqrt(sum / (end - k * size));
  });
  const sorted = [...loud].sort((a, b) => a - b);
  const floor = sorted[Math.floor(sorted.length * 0.1)] || 0;
  const peak = sorted[Math.floor(sorted.length * 0.95)] || 0;
  if (peak < floor * 4) return samples.slice(); // no quiet parts to learn the noise from
  const limit = Math.min(floor * 3, peak * 0.2);
  // Words fade in and out, so the sound stays open a little before and after each one.
  const open = loud.map((_, k) => loud.slice(Math.max(0, k - 5), k + 4).some((v) => v > limit));
  const out = new Float32Array(samples.length);
  let gain = open[0] ? 1 : 0.08;
  for (let i = 0; i < samples.length; i++) {
    const wanted = open[Math.floor(i / size)] ? 1 : 0.08;
    gain += (wanted - gain) * (wanted > gain ? 0.004 : 0.0006);
    out[i] = samples[i] * gain;
  }
  return out;
}

export async function changeVoice(buffer, effect) {
  if (!effect) return buffer;
  const { sampleRate: rate, length } = buffer;
  let samples = buffer.getChannelData(0);
  if (PITCH[effect]) samples = shiftPitch(samples, PITCH[effect], rate);
  if (effect === 'clean') samples = gate(await denoise(samples), rate);
  const context = new OfflineAudioContext(1, length, rate);
  const input = context.createBuffer(1, length, rate);
  input.copyToChannel(samples, 0);
  const node = context.createBufferSource();
  node.buffer = input;
  const chain = (...nodes) => nodes.reduce((from, to) => { from.connect(to); return to; }, node).connect(context.destination);
  const pass = (type, frequency) => { const f = context.createBiquadFilter(); f.type = type; f.frequency.value = frequency; return f; };
  const gain = (value) => { const g = context.createGain(); g.gain.value = value; return g; };
  const wobble = (deep, fast) => { // the voice goes a little up and down
    const delay = context.createDelay(0.1);
    delay.delayTime.value = deep * 1.5;
    const wave = context.createOscillator();
    wave.frequency.value = fast;
    wave.connect(gain(deep)).connect(delay.delayTime);
    wave.start();
    return delay;
  };
  if (effect === 'clean') {
    const even = context.createDynamicsCompressor();
    even.threshold.value = -28;
    even.ratio.value = 3;
    chain(pass('highpass', 90), pass('lowpass', 11000), even);
  } else if (effect === 'phone') {
    chain(pass('highpass', 450), pass('highpass', 450), pass('lowpass', 2800), pass('lowpass', 2800), gain(1.1));
  } else if (effect === 'radio') {
    const rough = context.createWaveShaper();
    rough.curve = Float32Array.from({ length: 257 }, (_, i) => Math.tanh(((i - 128) / 128) * 6) * 0.6);
    chain(pass('highpass', 300), rough, pass('lowpass', 3500));
  } else if (effect === 'robot') {
    const ring = gain(0);
    const tone = context.createOscillator();
    tone.type = 'sawtooth';
    tone.frequency.value = 55;
    tone.connect(ring.gain);
    tone.start();
    chain(ring, pass('lowpass', 5000), gain(1.5));
    node.connect(gain(0.25)).connect(context.destination);
  } else if (effect === 'echo') {
    const delay = context.createDelay(1);
    delay.delayTime.value = 0.28;
    const again = gain(0.42);
    node.connect(context.destination);
    node.connect(delay).connect(again).connect(delay);
    again.connect(context.destination);
  } else if (effect === 'trailer') {
    const deep = pass('lowshelf', 180);
    deep.gain.value = 7;
    const even = context.createDynamicsCompressor();
    even.threshold.value = -30;
    even.ratio.value = 6;
    chain(deep, even, gain(1.15));
  } else if (effect === 'water') {
    chain(pass('lowpass', 520), pass('lowpass', 700), wobble(0.004, 2.6), gain(1.7));
  } else if (effect === 'cave') {
    node.connect(gain(0.8)).connect(context.destination);
    for (const [late, loud] of [[0.13, 0.4], [0.31, 0.3], [0.53, 0.22], [0.82, 0.14]]) {
      const delay = context.createDelay(1);
      delay.delayTime.value = late;
      node.connect(delay).connect(pass('lowpass', 2600 - late * 1800)).connect(gain(loud)).connect(context.destination);
    }
  } else if (effect === 'mega') {
    const rough = context.createWaveShaper();
    rough.curve = Float32Array.from({ length: 257 }, (_, i) => Math.tanh(((i - 128) / 128) * 9) * 0.5);
    const horn = pass('peaking', 1500);
    horn.gain.value = 10;
    chain(pass('highpass', 550), horn, rough, pass('lowpass', 4200));
  } else if (effect === 'shaky') {
    chain(wobble(0.0032, 6.5));
  } else if (effect === 'alien') {
    const ring = gain(0.35);
    const tone = context.createOscillator();
    tone.frequency.value = 38;
    tone.connect(ring.gain);
    tone.start();
    chain(ring, wobble(0.003, 9), gain(1.4));
  } else if (effect === 'choir') {
    node.connect(gain(0.55)).connect(context.destination);
    for (const [pitch, late] of [[1.018, 0.022], [0.982, 0.034], [1.5, 0.045], [0.75, 0.028]]) {
      const other = context.createBuffer(1, length, rate);
      other.copyToChannel(shiftPitch(samples, pitch, rate).subarray(0, length), 0);
      const voice = context.createBufferSource();
      voice.buffer = other;
      voice.connect(gain(pitch > 1.2 || pitch < 0.9 ? 0.16 : 0.3)).connect(context.destination);
      voice.start(late);
    }
  } else if (effect === 'hall' || effect === 'ghost') {
    const room = context.createConvolver();
    const tail = context.createBuffer(1, Math.round(rate * 1.8), rate);
    const data = tail.getChannelData(0);
    let seed = 7; // the same room every time, so preview and export match
    for (let i = 0; i < data.length; i++) {
      seed = (seed * 16807) % 2147483647;
      data[i] = ((seed / 2147483647) * 2 - 1) * (1 - i / data.length) ** 3;
    }
    room.buffer = tail;
    node.connect(gain(effect === 'ghost' ? 0.35 : 0.75)).connect(context.destination);
    node.connect(room).connect(gain(effect === 'ghost' ? 1.1 : 0.5)).connect(context.destination);
  } else {
    node.connect(context.destination);
  }
  node.start();
  return context.startRendering();
}
