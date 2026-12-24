// How a voice speaks: how fast, and how firm. Works on the sound itself, so it is good for every voice, and tells the AI voices how to read.
import { stretch } from './stretch.js';

// What was measured in the video that the owner gave as an example: about 190 words a minute, hardly a pause, straight and firm.
export const EXAMPLE = { speed: 115, hard: 65 };
export const PLAIN = { speed: 100, hard: 0 };
export const PRESETS = [['Matigas at mabilis', EXAMPLE], ['Karaniwan', PLAIN], ['Kuwentista', { speed: 110, hard: 35 }], ['Balita', { speed: 108, hard: 40 }], ['Sobrang bilis', { speed: 140, hard: 70 }], ['Malumanay', { speed: 90, hard: 0 }]];
export const SPEED = { min: 80, max: 160, step: 5, unit: '%' };
export const HARD = { min: 0, max: 100, step: 5, unit: '%' };
const clamp = (v, { min, max }, usual) => (Number.isFinite(Number(v)) && v !== '' && v !== null ? Math.min(max, Math.max(min, Number(v))) : usual);
export const mannerOf = (given = {}) => ({ speed: clamp(given.speed, SPEED, 100), hard: clamp(given.hard, HARD, 0) });

// 0, 1 or 2: another reading is only asked for when the difference is large, because the free AI voices have a share a day.
export const levelOf = (hard) => (hard >= 55 ? 2 : hard >= 25 ? 1 : 0);
export const tagOf = (hard) => ['', '[firm]', '[firm and serious]'][levelOf(hard)]; // for the English voice; it does not read this aloud
export const orderOf = (hard) => ['', 'madiin at diretso', 'matigas, seryoso at diretso, madiin ang bawat salita, halos pantay ang tono, maiikli ang hinto at walang lambing'][levelOf(hard)]; // for the Tagalog voice

// Quiet stretches inside the words, made shorter. hard 0 to 1.
export function tighten(samples, rate, hard) {
  const size = Math.round(rate * 0.01);
  const levels = [];
  for (let i = 0; i + size <= samples.length; i += size) { let sum = 0; for (let j = i; j < i + size; j++) sum += samples[j] ** 2; levels.push(Math.sqrt(sum / size)); }
  if (!levels.length) return samples;
  const loud = [...levels].sort((a, b) => a - b)[Math.floor(levels.length * 0.9)];
  const quiet = Math.max(0.0015, loud * 0.06);
  const pieces = [];
  let at = 0;
  for (let i = 0; i < levels.length;) {
    if (levels[i] > quiet) { i++; continue; }
    let end = i;
    while (end < levels.length && levels[end] <= quiet) end++;
    const long = (end - i) * 0.01;
    const edge = i === 0 || end === levels.length;
    const keep = edge ? Math.min(long, 0.05) : Math.min(long, 0.12 + (long - 0.12) * (1 - 0.8 * hard));
    if (long - keep > 0.02) { // the middle of the pause goes, so its ends stay as they were
      const half = Math.round((keep * rate) / 2);
      pieces.push([at, i * size + half], [end * size - half, null]);
      at = null;
    }
    if (at === null) at = pieces.pop()[0];
    i = end;
  }
  pieces.push([at, samples.length]);
  const out = new Float32Array(pieces.reduce((n, [a, b]) => n + Math.max(0, b - a), 0));
  const fade = Math.round(rate * 0.004);
  let to = 0;
  for (const [a, b] of pieces) {
    if (b <= a) continue;
    out.set(samples.subarray(a, b), to);
    for (let i = 0; i < Math.min(fade, b - a); i++) { if (a > 0) out[to + i] *= i / fade; if (b < samples.length) out[to + b - a - 1 - i] *= i / fade; }
    to += b - a;
  }
  return out;
}
// buffer: a voice in one channel. Returns another one, faster or slower without another pitch, and firmer: short pauses, clear consonants, an even strong level.
export async function deliver(buffer, given) {
  const { speed, hard } = mannerOf(given);
  if (speed === 100 && !hard) return buffer;
  const rate = buffer.sampleRate;
  const f = hard / 100;
  let samples = buffer.getChannelData(0);
  if (f) samples = tighten(samples, rate, f);
  if (speed !== 100) [samples] = stretch([samples], speed / 100, rate);
  if (!samples.length) return buffer;
  const context = new OfflineAudioContext(1, samples.length, rate);
  const next = context.createBuffer(1, samples.length, rate);
  next.copyToChannel(samples, 0);
  if (!f) return next;
  const source = Object.assign(context.createBufferSource(), { buffer: next });
  const filter = (type, frequency, gain, q = 0.8) => { const n = context.createBiquadFilter(); n.type = type; n.frequency.value = frequency; n.gain.value = gain; n.Q.value = q; return n; };
  const press = context.createDynamicsCompressor();
  press.threshold.value = -20 - 12 * f;
  press.knee.value = 6;
  press.ratio.value = 1 + 5 * f;
  press.attack.value = 0.012; // the beginning of a word goes through first, that is what sounds firm
  press.release.value = 0.09;
  [filter('highpass', 75, 0), filter('peaking', 210, 3 * f), filter('peaking', 480, -2.5 * f), filter('peaking', 3000, 5 * f, 0.9), filter('highshelf', 7000, 1.5 * f), press, context.destination]
    .reduce((from, to) => { from.connect(to); return to; }, source);
  source.start();
  const made = await context.startRendering();
  const data = made.getChannelData(0);
  const level = (list) => { let sum = 0; for (const v of list) sum += v * v; return Math.sqrt(sum / list.length); };
  let peak = 0;
  for (const v of data) peak = Math.max(peak, Math.abs(v));
  const gain = Math.min(0.94 / (peak || 1), (level(samples) / (level(data) || 1)) * (1 + 0.25 * f)); // as loud as before and a little more, never too much
  for (let i = 0; i < data.length; i++) data[i] *= gain;
  return made;
}
// What the owner chose in the Live editor, for every narrator of the site.
const KEPT = 'narrate-manner';
export const keptManner = () => { try { return mannerOf(JSON.parse(localStorage.getItem(KEPT)) || EXAMPLE); } catch { return EXAMPLE; } };
export const keepManner = (manner) => { try { localStorage.setItem(KEPT, JSON.stringify(manner)); } catch { /* until the page is closed */ } };
export const pace = (text, seconds) => Math.round((text.split(/\s+/).filter(Boolean).length / Math.max(0.3, seconds)) * 60);
