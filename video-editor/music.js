// Original background music, computed on the device: 10 moods in 5 versions to choose from, and any number of others: a video that is made by itself gets a track that no video had before. Every track loops without a gap.
export const RATE = 22050;

const MAJOR = [0, 2, 4, 5, 7, 9, 11];
const MINOR = [0, 2, 3, 5, 7, 8, 10];
// Patterns have 16 steps per bar. chords: scale steps, one per bar. busy: how often the melody plays.
const MOODS = {
  masaya: { name: 'Masaya', bpm: 116, scale: MAJOR, chords: [0, 4, 5, 3], pad: 0.5, pluck: 1, busy: 0.6, octave: 1, bass: 'x...x...x...x...', kick: 'x.......x.......', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.' },
  chill: { name: 'Chill', bpm: 78, scale: MAJOR, chords: [3, 4, 2, 5], pad: 0.8, pluck: 0.7, busy: 0.35, octave: 0, bass: 'x.....x...x.....', kick: 'x.....x...x.....', snare: '....x.......x...', hat: '..x...x...x...x.', swing: 0.3 },
  suspense: { name: 'Suspense', bpm: 84, scale: MINOR, chords: [0, 0, 5, 4], pad: 1, pluck: 0.6, busy: 0.25, octave: 0, bass: 'x.x.x.x.x.x.x.x.', kick: 'x..x............', snare: '................', hat: 'x...x...x...x...' },
  malungkot: { name: 'Malungkot', bpm: 66, scale: MINOR, chords: [0, 5, 2, 6], pad: 0.9, pluck: 1, busy: 0.4, octave: 0, bass: 'x...............', kick: '', snare: '', hat: '' },
  epic: { name: 'Epic', bpm: 100, scale: MINOR, chords: [0, 5, 2, 6], pad: 1.2, pluck: 0.4, busy: 0.3, octave: 0, bass: 'x.xxx.xxx.xxx.xx', kick: 'x..x..x.x..x..x.', snare: '............x.xx', hat: '' },
  hiphop: { name: 'Hip-hop', bpm: 88, scale: MINOR, chords: [0, 0, 3, 4], pad: 0.4, pluck: 0.8, busy: 0.4, octave: 0, bass: 'x......x..x.....', kick: 'x......x..x.....', snare: '....x.......x...', hat: 'x.x.x.xxx.x.x.x.', swing: 0.2 },
  sayaw: { name: 'Sayaw', bpm: 126, scale: MINOR, chords: [0, 5, 2, 6], pad: 0.6, pluck: 0.9, busy: 0.7, octave: 1, bass: '..x...x...x...x.', kick: 'x...x...x...x...', snare: '....x.......x...', hat: '..x...x...x...x.' },
  relax: { name: 'Relax', bpm: 60, scale: MAJOR, chords: [0, 3, 5, 4], pad: 1.2, pluck: 0.6, busy: 0.25, octave: 1, bass: 'x...............', kick: '', snare: '', hat: '' },
  nakakatawa: { name: 'Nakakatawa', bpm: 132, scale: MAJOR, chords: [0, 3, 4, 0], pad: 0, pluck: 1.1, busy: 0.55, octave: 1, bass: 'x...x...x...x...', kick: '', snare: '..x...x...x...x.', hat: 'x...x...x...x...', short: true },
  kuwento: { name: 'Kuwento', bpm: 92, scale: MAJOR, chords: [0, 5, 3, 4], pad: 0.7, pluck: 0.8, busy: 0.45, octave: 0, bass: 'x.......x.......', kick: 'x.......x.......', snare: '', hat: '....x.......x...' },
};
const KEYS = [0, -3, 2, 5, -5];
export const MOOD_NAMES = Object.entries(MOODS).map(([id, { name }]) => [id, name]);
export const trackName = (id) => {
  const [mood, version] = id.split('-');
  return Object.hasOwn(MOODS, mood) && /^\d{1,7}$/.test(version) ? `${MOODS[mood].name} ${Number(version) + 1}` : null;
};
// A track of this mood that was never made before.
export const freshTrack = (mood) => `${mood}-${5 + Math.floor(Math.random() * 9e5)}`;
// Other chords for the same feeling.
const WAYS = { major: [[0, 4, 5, 3], [0, 5, 3, 4], [3, 4, 2, 5], [0, 2, 3, 4], [5, 3, 0, 4], [0, 3, 0, 4], [0, 4, 3, 3]], minor: [[0, 5, 2, 6], [0, 0, 5, 4], [0, 3, 5, 4], [0, 6, 5, 6], [5, 6, 0, 0], [0, 2, 6, 3], [0, 0, 3, 4]] };

const rest = () => new Promise((resolve) => { const { port1, port2 } = new MessageChannel(); port1.onmessage = () => { port1.close(); resolve(); }; port2.postMessage(0); }); // a timer is slow in a hidden tab
// Returns mono samples of 16 bars. The same id always gives the same track. It rests after every bar, so that the page does not stand still.
export async function compose(id) {
  const [moodId, version] = id.split('-');
  const own = Number(version) > 4; const mood = { ...MOODS[moodId] };
  let seed = Object.keys(MOODS).indexOf(moodId) * 101 + Number(version) * 7919 + 1;
  const random = () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  if (own) { // everything that makes a tune: chords, how busy it is, how high, and where the drums fall
    const ways = WAYS[mood.scale === MAJOR ? 'major' : 'minor']; mood.chords = ways[Math.floor(random() * ways.length)]; mood.busy *= 0.75 + random() * 0.6; mood.pluck *= 0.8 + random() * 0.45; mood.pad *= 0.8 + random() * 0.4; if (random() < 0.3) mood.octave = 1 - mood.octave;
    const turned = (p, by) => (p ? p.slice(by) + p.slice(0, by) : p); const thin = (p) => [...p].map((x, i) => (x === 'x' && i % 4 && random() < 0.22 ? '.' : x)).join(''); mood.bass = thin(mood.bass); mood.hat = random() < 0.35 ? turned(mood.hat, 2) : thin(mood.hat); mood.kick = thin(mood.kick);
  }
  const step = 60 / (mood.bpm * (own ? 0.91 + random() * 0.18 : 1 + (Number(version) - 2) * 0.03)) / 4;
  const bars = 16;
  const out = new Float32Array(Math.round(bars * 16 * step * RATE));
  const root = 48 + (own ? Math.floor(random() * 12) - 5 : KEYS[version]);
  const pitch = (degree, octave = 0) => {
    const n = mood.scale[((degree % 7) + 7) % 7] + 12 * (Math.floor(degree / 7) + octave);
    return 440 * 2 ** ((root + n - 69) / 12);
  };
  // Adds a sound; what runs over the end continues at the start, so the loop has no gap.
  const add = (at, seconds, gain, wave) => {
    const from = Math.round(at * RATE);
    const n = Math.round(seconds * RATE);
    for (let i = 0; i < n; i++) out[(from + i) % out.length] += gain * wave(i / RATE, i / n);
  };
  const tone = (f, t, harmonics, fall) => {
    let v = 0;
    for (let h = 1; h <= harmonics && f * h < 9000; h++) v += Math.sin(2 * Math.PI * f * h * t) * h ** -fall;
    return v;
  };
  const time = (bar, s) => (bar * 16 + s + (s % 2 ? mood.swing || 0 : 0)) * step;
  const hits = (pattern, bar, play) => { for (let s = 0; s < pattern.length; s++) if (pattern[s] === 'x') play(time(bar, s), s); };

  const phrase = Array.from({ length: 64 }, (_, i) => (random() < mood.busy * (i % 4 ? 0.55 : 1.25) ? Math.floor(random() * 5) : null));
  const pads = new Map(); // frequency -> samples
  let last = 0;
  for (let bar = 0; bar < bars; bar++) {
    if (bar) await rest();
    const chord = mood.chords[(bar + (Number(version) % 2 && bar >= 8 ? 2 : 0)) % 4];
    const full = bar >= 2 || !mood.kick; // the drums join after two bars
    if (mood.pad) {
      for (const note of [0, 2, 4]) {
        const f = pitch(chord + note, chord + note > 6 ? 0 : 1);
        const seconds = 16 * step + 0.4;
        if (!pads.has(f)) { // the chords come back often
          const n = Math.round(seconds * RATE);
          pads.set(f, Float32Array.from({ length: n }, (_, i) => {
            const t = i / RATE;
            return (tone(f, t, 3, 1.7) + tone(f * 1.004, t, 2, 1.7)) * Math.min(1, t / 0.35) * Math.min(1, (1 - i / n) * 6);
          }));
        }
        const pad = pads.get(f);
        add(time(bar, 0), seconds, 0.055 * mood.pad, (t) => pad[Math.round(t * RATE)] || 0);
      }
    }
    hits(mood.bass, bar, (at) => {
      const f = pitch(chord, 0) / (chord > 3 ? 2 : 1);
      add(at, mood.short ? 0.2 : 0.5, 0.2, (t) => tone(f, t, 3, 1.5) * Math.min(1, t / 0.006) * Math.exp(-t * (mood.short ? 14 : 5)));
    });
    for (let s = 0; s < 16; s += 2) {
      const n = phrase[((bar % 4) * 16 + s + (bar >= 8 ? 8 : 0)) % 64];
      if (n === null) continue;
      // Strong beats use notes of the chord, the others move by step.
      last = s % 8 === 0 ? chord + [0, 2, 4, 7, 2][n] : last + [-1, 1, -2, 2, 1][n];
      last = Math.max(0, Math.min(11, last));
      const f = pitch(last, 1 + mood.octave);
      const long = mood.short ? 0.25 : 1.1;
      add(time(bar, s), long, 0.13 * mood.pluck, (t, x) => tone(f, t, 4, 1.6) * Math.min(1, t / 0.004) * Math.exp((-t * 4) / long) * Math.min(1, (1 - x) * 8));
    }
    if (!full) continue;
    hits(mood.kick, bar, (at) => add(at, 0.35, 0.5, (t) => Math.sin(2 * Math.PI * (48 * t + 5.5 * (1 - Math.exp(-t * 28)))) * Math.exp(-t * 11)));
    hits(mood.snare, bar, (at) => add(at, 0.2, 0.2, (t) => ((random() * 2 - 1) * 0.8 + Math.sin(2 * Math.PI * 190 * t) * 0.6) * Math.exp(-t * 22)));
    let before = 0;
    hits(mood.hat, bar, (at, s) => add(at, 0.06, s % 4 ? 0.06 : 0.09, (t) => {
      const noise = random() * 2 - 1;
      const high = noise - before; // keeps only the bright part
      before = noise;
      return high * Math.exp(-t * 70);
    }));
  }
  let peak = 0;
  let energy = 0;
  for (const v of out) { peak = Math.max(peak, Math.abs(v)); energy += v * v; }
  const gain = Math.min(0.95 / peak, 0.13 / Math.sqrt(energy / out.length)); // every track is about equally loud
  for (let i = 0; i < out.length; i++) out[i] *= gain;
  return out;
}

// The same work beside the page. null: this browser cannot, so the caller does it itself.
let helper = null;
const waiting = new Map();
function away(order, move = []) {
  if (helper === false || typeof Worker === 'undefined') return Promise.resolve(null);
  try {
    helper ??= new Worker(new URL('sound-worker.js', import.meta.url), { type: 'module' });
  } catch { helper = false; return Promise.resolve(null); }
  helper.onmessage = ({ data }) => { waiting.get(data.id)?.(data.error ? null : { made: data.made }); waiting.delete(data.id); };
  helper.onerror = () => { helper = false; for (const done of waiting.values()) done(null); waiting.clear(); };
  const id = Math.random();
  return new Promise((resolve) => { waiting.set(id, resolve); helper.postMessage({ id, ...order }, move); });
}
export const composeAway = async (track) => (await away({ track }))?.made ?? compose(track);
// null when there is no beat; undefined when it could not be looked for here.
export const beatAway = async (samples, rate) => (await away({ samples, rate }))?.made;
