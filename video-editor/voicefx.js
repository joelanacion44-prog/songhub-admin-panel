// Changes how a voiceover sounds. Every effect keeps the timing, so captions stay in step.
import { stretch } from './stretch.js';

export const VOICE_EFFECTS = [
  ['', 'Wala'], ['clean', 'Linisin ang ingay'], ['chipmunk', 'Chipmunk'], ['high', 'Mataas'], ['low', 'Mababa'],
  ['monster', 'Halimaw'], ['robot', 'Robot'], ['phone', 'Telepono'], ['radio', 'Lumang radyo'], ['echo', 'Echo'], ['hall', 'Malaking kuwarto'],
];
const PITCH = { chipmunk: 1.6, high: 1.22, low: 0.84, monster: 0.62 };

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
  if (effect === 'clean') samples = gate(samples, rate);
  const context = new OfflineAudioContext(1, length, rate);
  const input = context.createBuffer(1, length, rate);
  input.copyToChannel(samples, 0);
  const node = context.createBufferSource();
  node.buffer = input;
  const chain = (...nodes) => nodes.reduce((from, to) => { from.connect(to); return to; }, node).connect(context.destination);
  const pass = (type, frequency) => { const f = context.createBiquadFilter(); f.type = type; f.frequency.value = frequency; return f; };
  const gain = (value) => { const g = context.createGain(); g.gain.value = value; return g; };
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
  } else if (effect === 'hall') {
    const room = context.createConvolver();
    const tail = context.createBuffer(1, Math.round(rate * 1.8), rate);
    const data = tail.getChannelData(0);
    let seed = 7; // the same room every time, so preview and export match
    for (let i = 0; i < data.length; i++) {
      seed = (seed * 16807) % 2147483647;
      data[i] = ((seed / 2147483647) * 2 - 1) * (1 - i / data.length) ** 3;
    }
    room.buffer = tail;
    node.connect(gain(0.75)).connect(context.destination);
    node.connect(room).connect(gain(0.5)).connect(context.destination);
  } else {
    node.connect(context.destination);
  }
  node.start();
  return context.startRendering();
}
