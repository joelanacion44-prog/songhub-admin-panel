// Pure timeline logic. A clip is { id, src, kind, in, out, speed, volume, fit };
// `in` and `out` are seconds in the source file. Images use in = 0 and out = seconds shown.

export const lengthOf = (c) => (c.out - c.in) / c.speed;
export const totalOf = (clips) => clips.reduce((n, c) => n + lengthOf(c), 0);

export function startOf(clips, index) {
  return totalOf(clips.slice(0, index));
}

// Finds the clip shown at a timeline time, and the matching time in its source file.
export function locate(clips, time) {
  let start = 0;
  for (let i = 0; i < clips.length; i++) {
    const end = start + lengthOf(clips[i]);
    if (time < end || i === clips.length - 1) {
      const at = clips[i].in + (time - start) * clips[i].speed;
      return { index: i, start, end, source: Math.min(clips[i].out, Math.max(clips[i].in, at)) };
    }
    start = end;
  }
  return null;
}

export function splitAt(clips, time, newId, min = 0.1) {
  const at = locate(clips, time);
  if (!at) return clips;
  const c = clips[at.index];
  if (at.source - c.in < min || c.out - at.source < min) return clips;
  const right = c.kind === 'image'
    ? { ...c, id: newId, out: c.out - at.source, ...(c.keys && { keys: c.keys.map((k) => ({ ...k, t: k.t - at.source })) }) }
    : { ...c, id: newId, in: at.source };
  if (right.transition) delete right.transition; // it belongs to the start of the original clip
  return [...clips.slice(0, at.index), ...keepFades(c, [{ ...c, out: at.source }, right]), ...clips.slice(at.index + 1)];
}

// Removes a stretch of the timeline. What is left stays in the same order; new pieces follow each other without a transition.
export function dropRange(clips, from, to, newId) {
  const known = new Set(clips.map((c) => c.id));
  const cut = splitAt(splitAt(clips, to, newId(), 0.03), from, newId(), 0.03);
  const kept = cut.filter((c, i) => { const middle = startOf(cut, i) + lengthOf(c) / 2; return middle < from || middle > to; });
  return kept.length ? kept.map((c) => (known.has(c.id) ? c : { ...c, transition: 'none' })) : clips;
}

// The silent parts of a clip as [from, to] in seconds of its source; ranges are the parts with sound, from soundRanges().
export function gapsOf(clip, ranges) {
  const gaps = [];
  let at = 0;
  for (const [a, b] of [...ranges, [clip.out - clip.in, 0]]) {
    if (a - at > 0.05) gaps.push([clip.in + at, clip.in + a]);
    at = b;
  }
  return gaps;
}

// Where a moment of a source file is on the timeline, or null.
export function timeOf(clips, src, source) {
  const i = clips.findIndex((c) => c.src === src && source >= c.in - 0.001 && source <= c.out + 0.001);
  return i < 0 ? null : startOf(clips, i) + Math.max(0, source - clips[i].in) / clips[i].speed;
}

// Returns a function that finds where a moment of the old timeline ended up, or null when it was cut.
function placer(before, after) {
  return (time) => {
    const from = locate(before, time);
    const old = from && before[from.index];
    if (!old) return null;
    const holds = (c) => c.src === old.src && from.source >= c.in && from.source < c.out;
    let index = after.findIndex((c) => c.id === old.id && holds(c));
    if (index < 0) index = after.findIndex(holds);
    if (index < 0) return null;
    return { index, time: startOf(after, index) + (from.source - after[index].in) / after[index].speed, rate: old.speed / after[index].speed };
  };
}

// Moves captions along with the footage they were spoken in, and drops those that were cut.
export function remap(before, after, captions) {
  const place = placer(before, after);
  const out = [];
  for (const caption of captions) {
    let last = null;
    for (const w of caption) {
      const middle = (w.start + w.end) / 2;
      const at = place(middle);
      if (!at) { last = null; continue; }
      const clipStart = startOf(after, at.index);
      const clipEnd = clipStart + lengthOf(after[at.index]);
      const word = {
        word: w.word,
        start: Math.max(clipStart, at.time - (middle - w.start) * at.rate),
        end: Math.min(clipEnd, at.time + (w.end - middle) * at.rate),
      };
      if (last !== at.index) out.push([]);
      out.at(-1).push(word);
      last = at.index;
    }
  }
  return out.sort((a, b) => a[0].start - b[0].start);
}

// Returns the [start, end] ranges in seconds that contain sound, or null when nothing should be cut.
export function soundRanges(samples, rate, minSilence = 0.6, pad = 0.15) {
  const size = Math.round(rate * 0.05);
  const levels = [];
  for (let i = 0; i + size <= samples.length; i += size) {
    let energy = 0;
    for (let j = i; j < i + size; j++) energy += samples[j] ** 2;
    levels.push(10 * Math.log10(energy / size + 1e-10));
  }
  if (!levels.length) return null;
  const loud = [...levels].sort((a, b) => a - b)[Math.floor(levels.length * 0.95)];
  if (loud < -55) return null; // the whole clip is silent
  const limit = Math.max(-50, loud - 28);
  const total = samples.length / rate;
  const ranges = [];
  let start = 0;
  let quietFrom = null;
  for (let i = 0; i <= levels.length; i++) {
    const quiet = i < levels.length && levels[i] < limit;
    const at = i * 0.05;
    if (quiet && quietFrom === null) quietFrom = at;
    if (!quiet && quietFrom !== null) {
      const end = i === levels.length ? total : at;
      if (end - quietFrom >= minSilence) {
        const stop = quietFrom === 0 ? 0 : quietFrom + pad;
        if (stop - start >= 0.2) ranges.push([start, stop]);
        start = i === levels.length ? total : end - pad;
      }
      quietFrom = null;
    }
  }
  if (total - start >= 0.2) ranges.push([start, total]);
  const kept = ranges.reduce((n, [a, b]) => n + b - a, 0);
  return kept < total - 0.3 ? ranges : null;
}

// Moves timed texts with the footage below them. A text gets shorter when part of its footage is cut.
export function remapTexts(before, after, texts) {
  const place = placer(before, after);
  const step = 0.05;
  const total = totalOf(after);
  return texts.flatMap((t) => {
    let start = null;
    let seconds = 0;
    for (let at = t.start; at < t.end - 1e-6; at += step) {
      const spot = place(at);
      if (!spot) continue;
      start ??= spot.time;
      seconds += Math.min(step, t.end - at) * spot.rate;
    }
    if (start === null) return [];
    const same = Math.abs(start - t.start) < 0.01 && Math.abs(seconds - (t.end - t.start)) < 0.01;
    return [same ? t : { ...t, start, end: Math.min(start + seconds, Math.max(total, start + 0.1)) }];
  });
}

export const DUCKED = 0.3;

// Joins the times when someone talks into the stretches where the music should be quieter.
export function talkRanges(ranges) {
  const out = [];
  for (const [start, end] of [...ranges].sort((a, b) => a[0] - b[0])) {
    const last = out.at(-1);
    if (last && start - last[1] < 1) last[1] = Math.max(last[1], end);
    else out.push([start, end]);
  }
  return out;
}

// Returns [time, level] points for the music, from `from` to the end. Levels change linearly in between.
export function duckPoints(ranges, from) {
  const points = ranges.flatMap(([a, b]) => [[a - 0.25, 1], [a, DUCKED], [b, DUCKED], [b + 0.5, 1]]);
  const next = points.findIndex(([time]) => time > from);
  if (next < 0) return [[from, 1]];
  const [t1, l1] = points[next];
  const [t0, l0] = points[next - 1] || [from, 1];
  const now = t1 > t0 ? l0 + ((l1 - l0) * (from - t0)) / (t1 - t0) : l1;
  return [[from, next ? now : 1], ...points.slice(next)];
}

const POSE = { zoom: 1, x: 0, y: 0, angle: 0, opacity: 1 };

// Position, zoom, angle and opacity of a clip at a time in its source. Keyframes ({ t, ...pose }) are eased in between.
export function poseAt(clip, source) {
  const keys = clip.keys || [];
  if (!keys.length) return Object.fromEntries(Object.entries(POSE).map(([k, v]) => [k, clip[k] ?? v]));
  const next = keys.findIndex((k) => k.t > source);
  if (next === 0) return { ...POSE, ...keys[0] };
  if (next < 0) return { ...POSE, ...keys.at(-1) };
  const [a, b] = [keys[next - 1], keys[next]];
  const p = (source - a.t) / (b.t - a.t);
  const e = p * p * (3 - 2 * p);
  return Object.fromEntries(Object.keys(POSE).map((k) => [k, a[k] + (b[k] - a[k]) * e]));
}

// Adds a keyframe, or replaces the one that is already at that time.
export function withKey(clip, source, pose) {
  const { zoom, x, y, angle, opacity } = pose;
  const others = (clip.keys || []).filter((k) => Math.abs(k.t - source) > 0.05);
  return { ...clip, keys: [...others, { t: source, zoom, x, y, angle, opacity }].sort((a, b) => a.t - b.t) };
}

// Speed ramps: the clip is cut into equal parts, each with its own speed.
export const RAMP_NAMES = [
  ['double', 'Dalawang bagal'], ['triplet', 'Tatlong bagal'], ['gallop', 'Takbo ng kabayo'], ['brakeEnd', 'Bilis tapos preno'], ['dream', 'Parang panaginip'], ['rocketGo', 'Hintay tapos arangkada'], ['wave2', 'Alon ng bilis'], ['pinball', 'Pinball'], ['crescendo', 'Unti-unting bilis'], ['decrescendo', 'Unti-unting bagal'], ['freezeNear', 'Halos huminto sa gitna'], ['stopGo', 'Hinto at takbo'],
  ['launch', 'Lipad'], ['brake', 'Preno'], ['heart', 'Tibok'], ['stairs', 'Hagdan pabilis'], ['valley', 'Lambak'], ['peak', 'Tuktok'], ['stutter', 'Utal'], ['late', 'Bagal sa huli'], ['early', 'Bagal sa simula'], ['action', 'Aksiyon'],
];
export const RAMPS = {
  montage: [2, 2, 0.5, 0.5, 2, 2],
  hero: [2, 1, 0.4, 0.4, 1, 2],
  bullet: [3, 3, 0.3, 3, 3],
  slowEnd: [1.5, 1.2, 0.9, 0.6, 0.4],
  fastEnd: [0.5, 0.7, 1, 1.6, 2.5],
  jump: [0.5, 2.5, 0.5, 2.5, 0.5, 2.5],
  launch: [0.4, 0.4, 1, 3, 3], brake: [3, 3, 1, 0.4, 0.4], heart: [1, 0.5, 1, 0.5, 1, 0.5], stairs: [0.5, 0.8, 1.2, 1.8, 2.6, 3.5], valley: [2, 1.2, 0.5, 0.35, 0.5, 1.2, 2],
  double: [2.5, 0.4, 2.5, 2.5, 0.4, 2.5], triplet: [2.5, 0.35, 2.5, 0.35, 2.5, 0.35, 2.5], gallop: [2, 1, 2, 1, 2, 1, 2, 1], brakeEnd: [1, 1.5, 2.5, 3.5, 0.35], dream: [0.7, 0.55, 0.45, 0.45, 0.55, 0.7], rocketGo: [0.35, 0.35, 0.35, 4, 4], wave2: [1, 1.6, 1, 0.6, 1, 1.6, 1, 0.6], pinball: [3.5, 0.6, 3, 0.8, 3.5, 0.5, 3],
  crescendo: [0.4, 0.55, 0.75, 1, 1.4, 1.9, 2.6, 3.4], decrescendo: [3.4, 2.6, 1.9, 1.4, 1, 0.75, 0.55, 0.4], freezeNear: [1.5, 1.5, 0.25, 0.25, 1.5, 1.5], stopGo: [0.3, 3, 0.3, 3],
  peak: [0.6, 1, 2, 3, 2, 1, 0.6], stutter: [3, 0.4, 3, 0.4, 3, 0.4, 3, 0.4], late: [1, 1, 1, 0.35, 0.35], early: [0.35, 0.35, 1, 1, 1], action: [2.5, 0.35, 2.5, 1, 2.5, 0.35],
};
export function rampClip(clip, name, newId) {
  const speeds = RAMPS[name];
  const part = (clip.out - clip.in) / speeds.length;
  return keepFades(clip, speeds.map((speed, i) => ({
    ...clip,
    speed,
    in: clip.in + i * part,
    out: i === speeds.length - 1 ? clip.out : clip.in + (i + 1) * part,
    ...(i && { id: newId(), transition: 'none' }), // the parts are one shot, so nothing happens between them
  })));
}

// Puts a still picture into the timeline at a moment, cutting the clip there when needed.
export function freezeAt(clips, time, still, newId) {
  const cut = splitAt(clips, time, newId);
  const at = locate(clips, time);
  const clip = clips[at.index];
  if (cut !== clips) return [...cut.slice(0, at.index + 1), still, { ...cut[at.index + 1], transition: 'none' }, ...cut.slice(at.index + 2)];
  const late = at.source > (clip.in + clip.out) / 2;
  const place = at.index + (late ? 1 : 0);
  return [...clips.slice(0, place), late ? still : { ...still, transition: clip.transition }, ...clips.slice(place).map((c, i) => (i || late ? c : { ...c, transition: 'none' }))];
}

// When a clip is cut up, only its first piece fades in and only its last one fades out.
export function keepFades(clip, pieces) {
  if (!clip.fadeIn && !clip.fadeOut) return pieces;
  return pieces.map((p, i) => ({ ...p, fadeIn: i ? 0 : clip.fadeIn, fadeOut: i < pieces.length - 1 ? 0 : clip.fadeOut }));
}

// How long the sound of a clip fades, in timeline seconds. The two fades never overlap.
export function fadesOf(clip) {
  const half = lengthOf(clip) / 2;
  return [Math.min(clip.fadeIn || 0, half), Math.min(clip.fadeOut || 0, half)];
}
export function fadeAt(clip, elapsed) {
  const [start, end] = fadesOf(clip);
  const left = lengthOf(clip) - elapsed;
  return Math.max(0, Math.min(1, start ? elapsed / start : 1, end ? left / end : 1));
}
