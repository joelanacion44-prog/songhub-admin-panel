// Which part of the music plays, from when, and how it comes and goes. song: { from, start, in, out }: seconds in the file, seconds on the timeline, and the two fades.
const SONG = { from: 0, start: 0, in: 0, out: 1.5 };

export function songOf(song, long, total) {
  const s = { ...SONG, ...song };
  const start = Math.min(Math.max(0, s.start), Math.max(0, total - 0.1));
  const room = Math.max(0.1, total - start);
  const squeeze = Math.min(1, room / Math.max(0.01, s.in + s.out)); // both fades have to fit
  return { from: Math.min(Math.max(0, s.from), Math.max(0, long - 1)), start, in: s.in * squeeze, out: s.out * squeeze };
}
export const songGain = (s, total, time) => Math.max(0, Math.min(1, s.in ? (time - s.start) / s.in : 1, s.out ? (total - time) / s.out : 1));
// [[time, gain]] from a time on; between two of them the gain goes in a straight line.
export function songFades(s, total, from) {
  return [from, ...[s.start, s.start + s.in, total - s.out, total].filter((t) => t > from).sort((a, b) => a - b)].map((t) => [t, songGain(s, total, t)]);
}
// Starts the music at a moment of the timeline. at: that moment in the time of the audio context.
export function startSong(node, s, time, at) {
  const long = node.buffer.duration;
  node.loop = true;
  node.loopStart = s.from;
  node.loopEnd = long;
  const gone = time - s.start;
  node.start(at + Math.max(0, -gone), s.from + (Math.max(0, gone) % (long - s.from)));
}
// The beat as it is heard on the timeline.
export function beatOnTime({ period, first }, s) {
  const lead = (((first - s.from) % period) + period) % period;
  return { period, first: lead, on: (s.start + lead) % period };
}
// Where the liveliest stretch of a song begins: the loudest `seconds` of it, a little before it rises.
export function liveliest(samples, rate, seconds) {
  const step = Math.round(rate / 4);
  const power = [];
  for (let i = 0; i + step <= samples.length; i += step) { let n = 0; for (let j = i; j < i + step; j += 4) n += samples[j] ** 2; power.push(Math.sqrt(n)); }
  const size = Math.min(power.length, Math.max(4, Math.round(Math.min(seconds, 30) * 4)));
  let sum = power.slice(0, size).reduce((a, b) => a + b, 0);
  let best = [sum, 0];
  for (let i = size; i < power.length; i++) { sum += power[i] - power[i - size]; if (sum > best[0] * 1.001) best = [sum, i - size + 1]; }
  return best[1] / 4;
}
