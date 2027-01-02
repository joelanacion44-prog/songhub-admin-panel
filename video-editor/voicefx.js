// Changes how a voiceover sounds. Every effect keeps the timing, so captions stay in step.
import { stretch } from './stretch.js';

export const VOICE_EFFECTS = [
  ['', 'Wala'], ['clean', 'Linisin ang ingay'], ['chipmunk', 'Chipmunk'], ['high', 'Mataas'], ['bata', 'Boses ng bata'], ['low', 'Mababa'],
  ['monster', 'Halimaw'], ['robot', 'Robot'], ['phone', 'Telepono'], ['radio', 'Lumang radyo'], ['echo', 'Echo'], ['hall', 'Malaking kuwarto'],
];
export const VOICES_MORE = [
  ['trailer', 'Boses ng trailer'], ['ghost', 'Multo'], ['alien', 'Alien'], ['water', 'Nasa ilalim ng tubig'], ['cave', 'Nasa kuweba'], ['choir', 'Koro'], ['mega', 'Megaphone'], ['shaky', 'Nanginginig'],
];
// Studio sound.
export const VOICES_PRO = [
  ['podcast', 'Boses ng podcast'], ['lessS', 'Bawasan ang matinis na S'], ['warm', 'Malalim at mainit'], ['tune', 'Auto-tune'], ['whisper', 'Bulong'], ['tape', 'Lumang cassette'], ['stadium', 'Stadium'], ['nextdoor', 'Nasa kabilang kuwarto'],
];
VOICE_EFFECTS.push(...VOICES_MORE, ...VOICES_PRO);
const PITCH = { chipmunk: 1.6, high: 1.22, bata: 1.34, low: 0.84, monster: 0.62, trailer: 0.78, ghost: 0.9, alien: 1.32 };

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

// Only the breath of the voice: every moment keeps its colour but loses its tone.
function whisper(samples) {
  const hop = SIZE / 4;
  const window = Float32Array.from({ length: SIZE }, (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / SIZE));
  const [re, im] = [new Float32Array(SIZE), new Float32Array(SIZE)];
  const out = new Float32Array(samples.length);
  let seed = 11;
  for (let from = -SIZE; from < samples.length; from += hop) {
    for (let i = 0; i < SIZE; i++) { re[i] = (samples[from + i] || 0) * window[i]; im[i] = 0; }
    fourier(re, im);
    for (let i = 0; i <= SIZE / 2; i++) {
      seed = (seed * 16807) % 2147483647;
      const turn = (seed / 2147483647) * 2 * Math.PI;
      const loud = Math.hypot(re[i], im[i]) * Math.min(1.6, 0.35 + i / 90); // a whisper has little low sound
      re[i] = loud * Math.cos(turn);
      im[i] = i && i < SIZE / 2 ? loud * Math.sin(turn) : 0;
      if (i && i < SIZE / 2) { re[SIZE - i] = re[i]; im[SIZE - i] = -im[i]; }
    }
    for (let i = 0; i < SIZE; i++) im[i] = -im[i];
    fourier(re, im);
    for (let i = 0; i < SIZE; i++) { const at = from + i; if (at >= 0 && at < out.length) out[at] += (re[i] / SIZE) * window[i] * 1.5; }
  }
  return out;
}
// Pulls every moment to the nearest note of a scale, in short overlapping pieces that are laid on each other where they fit best.
const NOTES = [0, 2, 4, 7, 9]; // of C, five notes that always sound well together
function tune(samples, rate) {
  const [low, high] = [Math.floor(rate / 420), Math.ceil(rate / 75)];
  const hop = Math.round(rate * 0.02);
  const size = hop * 2;
  const pitchAt = (from) => {
    let own = 0;
    for (let i = 0; i < high * 2; i += 3) own += (samples[from + i] || 0) ** 2;
    if (own < 2e-3) return 0;
    let [best, lagged] = [0, 0];
    const score = new Float32Array(high + 1);
    for (let lag = low; lag <= high; lag++) {
      let [both, other] = [0, 0];
      for (let i = 0; i < high * 2; i += 3) { const [a, b] = [samples[from + i] || 0, samples[from + i + lag] || 0]; both += a * b; other += b * b; }
      score[lag] = both / Math.sqrt(own * other + 1e-9);
      if (score[lag] > best) { best = score[lag]; lagged = lag; }
    }
    if (best < 0.7) return 0;
    for (let lag = low + 1; lag < lagged; lag++) if (score[lag] > best * 0.92 && score[lag] >= score[lag - 1] && score[lag] >= score[lag + 1]) return rate / lag;
    return rate / lagged;
  };
  const out = new Float32Array(samples.length + size);
  for (let at = 0; at < samples.length; at += hop) {
    const pitch = pitchAt(at);
    let ratio = 1;
    if (pitch) {
      const note = 69 + 12 * Math.log2(pitch / 440);
      const near = Array.from({ length: 5 }, (_, i) => Math.round(note) - 2 + i).filter((n) => NOTES.includes(((n % 12) + 12) % 12)).sort((a, b) => Math.abs(a - note) - Math.abs(b - note))[0];
      ratio = 2 ** ((near - note) / 12);
    }
    const read = (i, shift) => { const p = at + shift + i * ratio; const n = Math.floor(p); return n < 0 || n + 1 >= samples.length ? 0 : samples[n] + (samples[n + 1] - samples[n]) * (p - n); };
    let [shift, top] = [0, -Infinity];
    const reach = pitch ? Math.round(rate / pitch / 2) : 0;
    for (let s = -reach; s <= reach; s += 2) { let sum = 0; for (let i = 0; i < hop; i += 4) sum += out[at + i] * read(i, s); if (sum > top) { top = sum; shift = s; } }
    for (let i = 0; i < size; i++) out[at + i] += read(i, shift) * (0.5 - 0.5 * Math.cos((2 * Math.PI * (i + 0.5)) / size));
  }
  return out.slice(0, samples.length);
}

export async function changeVoice(buffer, effect) {
  if (!effect) return buffer;
  const { sampleRate: rate, length } = buffer;
  let samples = buffer.getChannelData(0);
  if (PITCH[effect]) samples = shiftPitch(samples, PITCH[effect], rate);
  if (effect === 'clean') samples = gate(await denoise(samples), rate);
  if (effect === 'podcast') samples = await denoise(samples);
  if (effect === 'whisper') samples = whisper(samples);
  if (effect === 'tune') samples = tune(samples, rate);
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
  } else if (effect === 'podcast') {
    const [body, words, even, last] = [pass('lowshelf', 160), pass('peaking', 3200), context.createDynamicsCompressor(), context.createDynamicsCompressor()];
    body.gain.value = 3;
    words.gain.value = 3.5;
    words.Q.value = 0.8;
    even.threshold.value = -30;
    even.ratio.value = 3.5;
    last.threshold.value = -8;
    last.ratio.value = 12;
    chain(pass('highpass', 75), body, words, even, gain(1.1), last);
  } else if (effect === 'lessS') { // only the sharp part is held back, and only when it is loud
    const hold = context.createDynamicsCompressor();
    hold.threshold.value = -48;
    hold.ratio.value = 14;
    hold.attack.value = 0.001;
    hold.release.value = 0.06;
    const [under, over] = [pass('lowpass', 4600), pass('highpass', 4600)];
    node.connect(under).connect(context.destination);
    node.connect(over).connect(hold).connect(gain(0.32)).connect(context.destination); // the compressor makes up its own loudness
  } else if (effect === 'warm') {
    const [deep, air, round] = [pass('lowshelf', 220), pass('highshelf', 5200), context.createWaveShaper()];
    deep.gain.value = 6.5;
    air.gain.value = -5;
    round.curve = Float32Array.from({ length: 257 }, (_, i) => Math.tanh(((i - 128) / 128) * 1.8) / Math.tanh(1.8));
    chain(pass('highpass', 60), deep, air, gain(0.8), round);
  } else if (effect === 'whisper') {
    chain(pass('highpass', 350), gain(1.5));
  } else if (effect === 'tape') {
    const round = context.createWaveShaper();
    round.curve = Float32Array.from({ length: 257 }, (_, i) => Math.tanh(((i - 128) / 128) * 2.6) * 0.8);
    chain(wobble(0.0016, 0.8), wobble(0.0003, 7), pass('highpass', 130), pass('lowpass', 4800), round);
  } else if (effect === 'nextdoor') {
    chain(pass('lowpass', 420), pass('lowpass', 520), gain(1.15));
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
  } else if (effect === 'hall' || effect === 'ghost' || effect === 'stadium') {
    const room = context.createConvolver();
    const tail = context.createBuffer(1, Math.round(rate * (effect === 'stadium' ? 3.2 : 1.8)), rate);
    const data = tail.getChannelData(0);
    let seed = 7; // the same room every time, so preview and export match
    for (let i = 0; i < data.length; i++) {
      seed = (seed * 16807) % 2147483647;
      data[i] = ((seed / 2147483647) * 2 - 1) * (1 - i / data.length) ** 3;
    }
    room.buffer = tail;
    if (effect === 'stadium') for (const [late, loud] of [[0.19, 0.4], [0.37, 0.26]]) { const delay = context.createDelay(1); delay.delayTime.value = late; node.connect(delay).connect(pass('lowpass', 2800)).connect(gain(loud)).connect(context.destination); }
    node.connect(gain(effect === 'ghost' ? 0.35 : 0.75)).connect(context.destination);
    node.connect(room).connect(gain(effect === 'ghost' ? 1.1 : 0.5)).connect(context.destination);
  } else {
    node.connect(context.destination);
  }
  node.start();
  return context.startRendering();
}
