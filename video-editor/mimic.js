// "Gayahin": measures another video on this device and turns what it finds into a recipe. It copies the way of editing, not the footage.
import { findBeat } from './beats.js';
import { soundRanges } from './timeline.js';
import { recipeOf } from './recipes.js';

const WIDE = 48;
const LONGEST = 60; // seconds that are looked at

// The numbers of one small picture: light, contrast, colour, warmth and whether it has black bars.
export function lookOf({ data, width, height }) {
  let [light, squares, colour, warm] = [0, 0, 0, 0];
  const rows = new Float64Array(height);
  for (let i = 0; i < data.length; i += 4) {
    const [r, g, b] = [data[i], data[i + 1], data[i + 2]];
    const y = 0.3 * r + 0.59 * g + 0.11 * b;
    light += y;
    squares += y * y;
    colour += Math.max(r, g, b) - Math.min(r, g, b);
    warm += r - b;
    rows[Math.floor(i / 4 / width)] += y / width;
  }
  const n = data.length / 4;
  const edge = Math.max(1, Math.round(height * 0.06));
  const dark = (list) => list.every((v) => v < 14);
  const bars = dark([...rows.slice(0, edge)]) && dark([...rows.slice(-edge)]) && light / n > 24;
  return { light: light / n, contrast: Math.sqrt(Math.max(0, squares / n - (light / n) ** 2)), colour: colour / n, warm: warm / n, bars };
}
export function meanLook(looks) {
  const mean = (key) => looks.reduce((sum, l) => sum + l[key], 0) / Math.max(1, looks.length);
  return { light: mean('light'), contrast: mean('contrast'), colour: mean('colour'), warm: mean('warm'), bars: looks.filter((l) => l.bars).length > looks.length * 0.6 };
}
// How different two small pictures are: [in colours, point by point], 0 to 1.
export function change(a, b) {
  const [ha, hb] = [new Float64Array(48), new Float64Array(48)];
  let points = 0;
  for (let i = 0; i < a.length; i += 4) for (let k = 0; k < 3; k++) {
    ha[k * 16 + (a[i + k] >> 4)]++;
    hb[k * 16 + (b[i + k] >> 4)]++;
    points += Math.abs(a[i + k] - b[i + k]);
  }
  const all = (a.length / 4) * 3;
  return [ha.reduce((n, v, i) => n + Math.abs(v - hb[i]), 0) / (2 * all), points / all / 255];
}
// Times of the cuts: a picture that is suddenly another one, not just movement.
export function cutsIn(steps) { // [{ time, colours, points }]
  const usual = [...steps].sort((a, b) => a.points - b.points)[Math.floor(steps.length / 2)]?.points || 0;
  const cuts = [];
  for (const s of steps) if (s.colours > 0.28 && s.points > Math.max(0.09, usual * 2.5) && s.time - (cuts.at(-1) ?? -1) > 0.25) cuts.push(s.time);
  return cuts;
}

const FILTERS = [[(l) => l.colour < 9, 'mono'], [(l) => l.warm > 42, 'warm'], [(l) => l.warm < -14, 'cool']];

// seen: { seconds, cuts, look, motion, bpm, talk (part of the time with sound), width, height }. Pure, so it can be tested.
export function recipeFrom(seen, name = 'video') {
  const { seconds, cuts, look, motion, bpm, talk, width, height } = seen;
  const shot = seconds / (cuts.length + 1);
  const base = recipeOf(look.bars ? 'cine' : shot < 1.2 && talk > 0.97 ? 'velocity' : look.light < 48 ? 'horror' : shot < 3 ? 'fast' : shot < 7 ? 'vlog' : 'podcast');
  const shapes = [['9:16', 9 / 16], ['4:5', 4 / 5], ['1:1', 1], ['16:9', 16 / 9]];
  const [aspect] = shapes.reduce((a, b) => (Math.abs(b[1] - width / height) < Math.abs(a[1] - width / height) ? b : a));
  const filter = FILTERS.find(([fits]) => fits(look))?.[1] || 'none';
  const beats = bpm ? Math.max(1, Math.min(8, Math.round(shot / (60 / bpm)))) : base.slices[0];
  const recipe = {
    ...base, id: 'copy', name: `Gaya ng ${name}`, about: `Cut kada ${shot.toFixed(1)} segundo`, filter, tones: null, match: look, aspect,
    effect: look.bars ? 'cinema' : 'none', every: Math.max(1.5, Math.min(8, shot)), jump: shot < 4 ? 1.12 : shot < 7 ? 1.06 : 0,
    pause: talk > 0.93 ? [0.3, 0.06] : talk > 0.8 ? [0.5, 0.12] : [0.9, 0.3],
    moves: motion > 0.05 ? ['punch', 'shake', 'zoomIn'] : shot < 4 ? ['punch', 'zoomIn'] : ['zoomIn'],
    music: !bpm ? '' : bpm > 125 ? 'sayaw' : bpm > 105 ? 'masaya' : bpm > 84 ? 'hiphop' : 'chill', slices: [beats, base.slices[1]], pulse: Boolean(bpm && shot < 2),
  };
  const found = [
    `${cuts.length} cut sa ${Math.round(seconds)} segundo, isa kada ${shot.toFixed(1)} segundo`,
    bpm ? `Musika na mga ${bpm} BPM` : 'Walang malinaw na beat ang tunog',
    `${look.light < 70 ? 'Madilim' : look.light > 150 ? 'Maliwanag' : 'Katamtaman ang liwanag'}, ${look.colour < 9 ? 'walang kulay' : look.colour < 32 ? 'kupas ang kulay' : 'matingkad ang kulay'}${look.warm > 42 ? ', mainit na tono' : look.warm < -14 ? ', malamig na tono' : ''}`,
    ...(look.bars ? ['May itim na guhit sa taas at baba'] : []),
    `Hugis ${aspect}`,
    motion > 0.05 ? 'Malikot ang kamera' : 'Panatag ang kamera',
  ];
  return { recipe, found };
}

// onStep(part, picture) shows the work.
export async function studyVideo(file, onStep, signal) {
  const video = Object.assign(document.createElement('video'), { muted: true, playsInline: true, preload: 'auto', src: URL.createObjectURL(file) });
  const event = (name) => new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('Hindi mabasa ang video na gagayahin. Subukan ang MP4.')), 15000);
    video.addEventListener(name, () => { clearTimeout(timer); resolve(); }, { once: true });
    video.addEventListener('error', () => { clearTimeout(timer); reject(new Error('Hindi mabuksan ang video na gagayahin. Subukan ang MP4.')); }, { once: true });
  });
  try {
    if (video.readyState < 2) await event('loadeddata');
    const { videoWidth: width, videoHeight: height } = video;
    if (!width) throw new Error('Walang larawan ang file na ito.');
    const seconds = Math.min(LONGEST, Number.isFinite(video.duration) ? video.duration : LONGEST);
    const ctx = Object.assign(document.createElement('canvas'), { width: WIDE, height: Math.max(8, Math.round((WIDE * height) / width)) }).getContext('2d', { willReadFrequently: true });
    const looks = [];
    const steps = [];
    let before = null;
    const step = Math.max(0.2, seconds / 220);
    for (let time = 0.01; time < seconds; time += step) {
      if (signal?.aborted) throw Object.assign(new Error('Itinigil.'), { stopped: true });
      const there = event('seeked');
      video.currentTime = time;
      await there;
      ctx.drawImage(video, 0, 0, ctx.canvas.width, ctx.canvas.height);
      const image = ctx.getImageData(0, 0, ctx.canvas.width, ctx.canvas.height);
      looks.push(lookOf(image));
      if (before) { const [colours, points] = change(before, image.data); steps.push({ time, colours, points }); }
      before = image.data;
      onStep(time / seconds, video);
    }
    const cuts = cutsIn(steps);
    const calm = steps.filter((s) => !cuts.includes(s.time));
    const motion = calm.reduce((n, s) => n + s.points, 0) / Math.max(1, calm.length);
    let [bpm, talk] = [0, 1];
    try {
      const sound = await new OfflineAudioContext(1, 1, 16000).decodeAudioData(await file.arrayBuffer());
      const samples = sound.getChannelData(0).subarray(0, LONGEST * 16000);
      const beat = findBeat(samples, 16000);
      bpm = beat ? Math.round(60 / beat.period) : 0;
      const ranges = soundRanges(samples, 16000, 0.3, 0.05);
      if (ranges) talk = ranges.reduce((n, [a, b]) => n + b - a, 0) / (samples.length / 16000);
    } catch { /* no sound */ }
    return recipeFrom({ seconds, cuts, look: meanLook(looks), motion, bpm, talk, width, height }, file.name.replace(/\.[^.]+$/, '').slice(0, 24));
  } finally {
    URL.revokeObjectURL(video.src);
    video.removeAttribute('src');
    video.load();
  }
}
