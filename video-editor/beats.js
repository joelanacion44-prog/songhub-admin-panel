import { lengthOf } from './timeline.js';

// Finds a steady beat in music: { period, first } in seconds, or null.
export function findBeat(samples, rate) {
  const hop = Math.round(rate / 100);
  const rises = [];
  let before = 0;
  for (let i = 0; i + hop <= samples.length && rises.length < 6000; i += hop) {
    let energy = 0;
    for (let j = i; j < i + hop; j++) energy += samples[j] ** 2;
    const now = Math.log(1e-5 + energy / hop);
    rises.push(Math.max(0, now - before));
    before = now;
  }
  rises[0] = 0;
  const mean = rises.reduce((n, x) => n + x, 0) / rises.length;
  if (rises.length < 200 || mean < 1e-3) return null;
  const flux = rises.map((x) => x - mean);
  const at = (i) => { // value between two frames
    const n = Math.floor(i);
    return (flux[n] || 0) * (1 - i + n) + (flux[n + 1] || 0) * (i - n);
  };
  let best = { score: 0 };
  for (let lag = 33; lag <= 100; lag += 0.1) { // 60 to 180 beats a minute
    let score = 0;
    let count = 0;
    for (const m of [1, 2, 4]) for (let i = 0; i + lag * m < flux.length; i += 1) { score += flux[i] * at(i + lag * m); count++; }
    score = (score / count) * Math.exp(-0.5 * (Math.log2(lag / 50) / 0.9) ** 2); // prefer usual tempos
    if (score > best.score) best = { score, lag };
  }
  if (!best.lag) return null;
  // A tiny error in the tempo adds up over a song, so settle tempo and start together over the whole length.
  let phase = { score: -Infinity };
  for (let step = -60; step <= 60; step++) {
    const lag = best.lag + step / 100;
    for (let from = 0; from < lag; from++) {
      let score = 0;
      for (let i = from; i < flux.length; i += lag) score += at(i) + 0.5 * at(i + 1) + 0.5 * at(i - 1);
      if (score > phase.score) phase = { score, from, lag };
    }
  }
  return { period: phase.lag / 100, first: phase.from / 100 };
}

// Cuts footage into slices of `beats` beats, each with the next speed of `speeds`, so every cut falls on a beat. The leftover end of a clip is dropped.
export function slice(clips, { period, first }, beats, speeds, newId) {
  const out = [];
  let lead = first % period; // the first slice also covers the time before the first beat
  for (const clip of clips) {
    let at = clip.in;
    for (let n = 0; ; n++) {
      const speed = clip.kind === 'image' ? 1 : speeds[out.length % speeds.length];
      const seconds = beats * period + lead;
      const room = clip.kind === 'image' ? (n ? 0 : Infinity) : (clip.out - at) / speed;
      const length = Math.min(seconds, n ? room : Math.max(period, Math.floor((room - lead) / period) * period + lead));
      if (n && room < seconds - 0.001) break;
      if (length > room + 0.001) { if (!n) out.push({ ...clip }); break; }
      out.push({ ...clip, id: n ? newId() : clip.id, in: at, out: at + length * speed, speed, transition: out.length ? 'none' : clip.transition });
      lead = 0;
      at += length * speed;
    }
  }
  return out;
}

// Shortens clips (and stretches photos) so every cut falls on a beat. A clip that is too short keeps fewer beats.
export function onBeat(clips, { period, first }, beats) {
  let lead = first; // the first clip also covers the time before the first beat
  return clips.map((clip) => {
    let n = beats;
    const room = clip.kind === 'image' ? Infinity : lengthOf(clip);
    while (n > 1 && lead + n * period > room + 1e-6) n--;
    const length = Math.min(room, lead + n * period);
    lead = 0;
    return { ...clip, out: clip.in + length * clip.speed };
  });
}
