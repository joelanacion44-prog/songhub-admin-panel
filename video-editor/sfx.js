// 40 kinds of sound effect in 10 variations each: 400 sounds, computed on the device from oscillators and noise.
export const RATE = 44100;

// A layer is a tone (T) or filtered noise (N) that glides from one frequency to another.
const T = (from, to, d, gain = 1, o = {}) => ({ from, to, d, gain, wave: 'sine', shape: 'hit', at: 0, ...o });
const N = (from, to, d, gain = 1, o = {}) => ({ from, to, d, gain, wave: 'noise', shape: 'hit', at: 0, ...o });
const swell = { shape: 'swell' };
const rise = { shape: 'rise' };
const notes = (list, step, d, o = {}) => list.map((f, i) => T(f, f, d, 0.8, { ...o, at: i * step }));

const KINDS = [
  ['Transition', 'Whoosh', () => [N(300, 2500, 0.6, 1, swell)]],
  ['Transition', 'Swoosh', () => [N(1500, 6000, 0.35, 1, swell)]],
  ['Transition', 'Latigo', () => [N(800, 7000, 0.18, 1, swell), N(3200, 2600, 0.05, 0.8, { at: 0.16 })]],
  ['Transition', 'Paakyat', () => [T(110, 880, 1.6, 0.5, { wave: 'saw', ...rise }), N(400, 6000, 1.6, 0.6, rise)]],
  ['Transition', 'Pababa', () => [T(700, 60, 1.3, 0.5, { wave: 'saw', shape: 'flat' }), N(4000, 200, 1.3, 0.4, { shape: 'flat' })]],
  ['Transition', 'Baligtad', () => [N(5000, 800, 1, 0.8, rise), T(220, 220, 1, 0.4, rise)]],
  ['Transition', 'Tape stop', () => [T(330, 30, 0.9, 0.6, { wave: 'square', shape: 'flat' }), T(495, 45, 0.9, 0.4, { wave: 'saw', shape: 'flat' })]],
  ['Transition', 'Dumaan', () => [N(700, 260, 0.9, 1, swell), T(420, 210, 0.9, 0.35, { wave: 'saw', ...swell })]],
  ['Impact', 'Boom', () => [T(90, 35, 1.4), N(240, 80, 0.5, 0.5)]],
  ['Impact', 'Suntok', () => [T(160, 50, 0.2), N(1200, 300, 0.12, 0.8)]],
  ['Impact', 'Hampas', () => [T(120, 45, 0.5), N(2400, 200, 0.4, 0.9), N(5000, 3000, 0.06, 0.6)]],
  ['Impact', 'Kalabog', () => [T(110, 60, 0.28), N(300, 150, 0.12, 0.4)]],
  ['Impact', 'Sub drop', () => [T(130, 28, 1.8)]],
  ['Impact', 'Pagsabog', () => [N(900, 80, 1.8), T(70, 30, 1.2, 0.8)]],
  ['Impact', 'Tambol', () => [N(2600, 1800, 0.22, 0.7), T(190, 150, 0.14)]],
  ['Impact', 'Bakal', () => [523, 1187, 1763, 2491, 3307].map((f, i) => T(f, f, 1 - i * 0.12, 0.6 / (i + 1)))],
  ['Pindot', 'Click', () => [N(3000, 3000, 0.02), T(1800, 1200, 0.025, 0.6)]],
  ['Pindot', 'Pop', () => [T(300, 900, 0.09)]],
  ['Pindot', 'Bula', () => [T(400, 1400, 0.13), T(600, 1900, 0.11, 0.7, { at: 0.12 })]],
  ['Pindot', 'Tik', () => [T(2400, 2300, 0.035)]],
  ['Pindot', 'Switch', () => [N(2200, 2200, 0.025), N(3400, 3400, 0.03, 0.8, { at: 0.08 })]],
  ['Pindot', 'Keyboard', (r) => Array.from({ length: 6 }, (_, i) => N(1800 + r() * 2200, 1500, 0.03, 0.6 + r() * 0.4, { at: i * 0.1 + r() * 0.05 }))],
  ['Pindot', 'Shutter', () => [N(4200, 2500, 0.05), N(2600, 4200, 0.07, 0.8, { at: 0.1 })]],
  ['Paalala', 'Notification', () => notes([880, 1319], 0.12, 0.35)],
  ['Paalala', 'Ding', () => [T(1568, 1568, 1.3), T(3136, 3136, 0.7, 0.35), T(4704, 4704, 0.35, 0.15)]],
  ['Paalala', 'Tama', () => notes([523, 659, 784, 1047], 0.08, 0.4)],
  ['Paalala', 'Mali', () => [T(165, 155, 0.18, 0.7, { wave: 'square', shape: 'flat' }), T(165, 150, 0.3, 0.7, { wave: 'square', shape: 'flat', at: 0.22 })]],
  ['Laro', 'Barya', () => [T(988, 988, 0.08, 0.6, { wave: 'square' }), T(1319, 1319, 0.4, 0.6, { wave: 'square', at: 0.07 })]],
  ['Laro', 'Talon', () => [T(220, 660, 0.22, 0.7, { wave: 'square' })]],
  ['Laro', 'Laser', () => [T(1800, 180, 0.28, 0.7, { wave: 'saw' })]],
  ['Laro', 'Power up', () => notes([262, 330, 392, 523, 659, 784], 0.06, 0.16, { wave: 'square' })],
  ['Laro', 'Game over', () => notes([523, 415, 349, 262], 0.2, 0.32, { wave: 'square' })],
  ['Laro', 'Tinamaan', () => [N(1500, 300, 0.2, 0.8), T(400, 90, 0.2, 0.7, { wave: 'square' })]],
  ['Nakakatawa', 'Boing', () => [T(170, 330, 0.8, 1, { vibrato: 0.35, speed: 14 })]],
  ['Nakakatawa', 'Pito', () => [T(500, 1700, 0.65, 0.8, { shape: 'flat', vibrato: 0.02, speed: 7 })]],
  ['Nakakatawa', 'Womp womp', () => [311, 294, 277, 233].map((f, i) => T(f, f * 0.96, i === 3 ? 0.9 : 0.3, 0.6, { wave: 'saw', shape: 'flat', at: i * 0.34, vibrato: i === 3 ? 0.04 : 0, speed: 6 }))],
  ['Nakakatawa', 'Langitngit', () => [T(1200, 1900, 0.13, 0.8, swell), T(1700, 1300, 0.12, 0.7, { ...swell, at: 0.17 })]],
  ['Suspense', 'Tibok ng puso', () => [0, 0.28, 1, 1.28].map((at, i) => T(75, 40, 0.24, i % 2 ? 0.7 : 1, { at }))],
  ['Suspense', 'Kilabot', () => [220, 233, 311, 330, 466].map((f) => T(f, f * 1.03, 1.6, 0.35, { wave: 'saw', shape: 'flat', vibrato: 0.02, speed: 9 }))],
  ['Suspense', 'Orasan', () => [0, 0.5, 1, 1.5].map((at, i) => N(i % 2 ? 2300 : 3100, 2000, 0.035, 1, { at }))],
];

export const SOUNDS = KINDS.flatMap(([group, name], k) => Array.from({ length: 10 }, (_, v) => ({ id: `${k}-${v}`, group, name: `${name} ${v + 1}` })));
export const soundName = (id) => SOUNDS.find((s) => s.id === id)?.name;

function random(seed) { // small seeded generator, so a sound is the same every time
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function level(shape, x, seconds, d) {
  if (shape === 'swell') return Math.sin(Math.PI * x) ** 2;
  if (shape === 'rise') return x ** 2;
  const attack = Math.min(1, seconds / 0.003);
  if (shape === 'flat') return attack * Math.min(1, (d - seconds) / 0.04);
  return attack * Math.exp(-5 * x);
}

// Returns the samples of one sound (mono, at RATE).
export function synth(id) {
  const [k, v] = id.split('-').map(Number);
  const r = random(k * 100 + v + 1);
  const pitch = 2 ** ((v - 4.5) / 7);
  const stretch = 0.75 + (((v * 3) % 10) / 9) * 0.6;
  const echo = v % 3 === 2 ? 0.16 : 0;
  const layers = KINDS[k][2](r);
  const end = Math.max(...layers.map((l) => (l.at + l.d) * stretch)) + (echo ? 0.4 : 0.02);
  const out = new Float32Array(Math.ceil(end * RATE));
  for (const l of layers) {
    const d = l.d * stretch;
    const from = Math.round(l.at * stretch * RATE);
    let phase = 0;
    let low = 0;
    let band = 0;
    for (let i = 0; i < d * RATE; i++) {
      const s = i / RATE;
      const x = s / d;
      let f = l.from * (l.to / l.from) ** x * pitch;
      if (l.vibrato) f *= 1 + l.vibrato * Math.sin(2 * Math.PI * l.speed * s) * (l.shape === 'hit' ? 1 - x : 1);
      let y;
      if (l.wave === 'noise') { // state variable band-pass filter
        const g = 2 * Math.sin((Math.PI * Math.min(f, RATE / 7)) / RATE);
        low += g * band;
        band += g * (r() * 2 - 1 - low - 0.7 * band);
        y = band;
      } else {
        phase = (phase + f / RATE) % 1;
        if (l.wave === 'sine') y = Math.sin(2 * Math.PI * phase);
        else if (l.wave === 'square') y = phase < 0.5 ? 0.6 : -0.6;
        else y = 1.4 * phase - 0.7;
      }
      out[from + i] += y * l.gain * level(l.shape, x, s, d);
    }
  }
  if (echo) for (let i = Math.round(echo * RATE); i < out.length; i++) out[i] += out[i - Math.round(echo * RATE)] * 0.35;
  const peak = out.reduce((m, y) => Math.max(m, Math.abs(y)), 0) || 1;
  const tail = Math.min(out.length, 400);
  for (let i = 0; i < out.length; i++) out[i] *= (0.8 / peak) * Math.min(1, (out.length - i) / tail);
  return out;
}
