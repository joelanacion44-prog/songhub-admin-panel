// "Gayahin": measures another video on this device and turns what it finds into a recipe. It copies the way of editing, not the footage.
import { findBeat } from './beats.js';
import { soundRanges } from './timeline.js';
import { recipeOf } from './recipes.js';
import { describe, paletteLike, readShots } from './copystyle.js';

const WIDE = 96;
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
// The five colours that are seen most, apart from each other; strong ones count more. pictures: [{ data }].
export function coloursIn(pictures) {
  const bins = new Map();
  for (const { data } of pictures) for (let i = 0; i < data.length; i += 16) {
    const [r, g, b] = [data[i], data[i + 1], data[i + 2]];
    const key = ((r >> 5) << 6) | ((g >> 5) << 3) | (b >> 5);
    const bin = bins.get(key) || [0, 0, 0, 0];
    bin[0] += r; bin[1] += g; bin[2] += b; bin[3]++;
    bins.set(key, bin);
  }
  const list = [...bins.values()].map(([r, g, b, n]) => { const c = [r / n, g / n, b / n]; return { c, weight: n * (0.25 + (Math.max(...c) - Math.min(...c)) / 160) }; }).sort((a, b) => b.weight - a.weight);
  const kept = [];
  for (const { c } of list) if (kept.length < 5 && kept.every((k) => Math.hypot(...k.map((v, i) => v - c[i])) > 70)) kept.push(c);
  return kept.map((c) => `#${c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`);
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
    ...base, person: null, id: 'copy', name: `Gaya ng ${name}`, about: `Cut kada ${shot.toFixed(1)} segundo`, filter, tones: null, match: look, aspect,
    effect: look.bars ? 'cinema' : 'none', every: Math.max(1.5, Math.min(8, shot)), jump: shot < 4 ? 1.12 : shot < 7 ? 1.06 : 0,
    pause: talk > 0.93 ? [0.3, 0.06] : talk > 0.8 ? [0.5, 0.12] : [0.9, 0.3],
    moves: motion > 0.05 ? ['punch', 'zoomIn', 'pulse'] : shot < 4 ? ['punch', 'zoomIn'] : ['zoomIn'],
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

// Something that comes into the picture while the rest stays: a title, a number, a sticker. frames: small pictures at even times; cuts: the times of the cuts. Gives { at, x, y, w, h } in seconds and percent. Pure, so it can be tested.
export function popsIn(frames, cuts) {
  const [COLS, ROWS] = [8, 12]; if (frames.length < 4) return []; const { width: w, height: h } = frames[0];
  const cells = (a, b) => { const sum = new Float32Array(COLS * ROWS); const many = new Float32Array(COLS * ROWS); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4; const c = Math.floor((y * ROWS) / h) * COLS + Math.floor((x * COLS) / w); sum[c] += (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2])) / 3; many[c]++; } return sum.map((v, i) => v / many[i]); };
  const out = []; const gone = []; let quiet = -1;
  for (let i = 1; i < frames.length - 2; i++) {
    const at = frames[i].time; if (i <= quiet || cuts.some((c) => Math.abs(c - at) < 0.45) || at < 0.25) continue; const far = Math.min(frames.length - 1, i + 2); const now = cells(frames[i - 1].data, frames[far].data); const order = [...now].sort((a, b) => a - b); const calm = order[Math.floor(order.length * 0.5)]; const line = Math.max(20, calm * 3.2); const on = [...now.keys()].filter((c) => now[c] > line);
    if (calm > 11 || !on.length || on.length > COLS * ROWS * 0.42) continue; const after = frames[Math.min(frames.length - 1, far + 2)]; const later = cells(frames[far].data, after.data); const stays = on.filter((c) => later[c] < now[c] * 0.5).length; if (stays < on.length * 0.7) continue; // it has come, and it stays
    const [xs, ys] = [on.map((c) => c % COLS), on.map((c) => Math.floor(c / COLS))]; const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs) + 1, Math.min(...ys), Math.max(...ys) + 1]; const box = { at: Math.round(at * 100) / 100, x: Math.round(((x0 + x1) / 2 / COLS) * 100), y: Math.round(((y0 + y1) / 2 / ROWS) * 100), w: Math.round(((x1 - x0) / COLS) * 100), h: Math.round(((y1 - y0) / ROWS) * 100) }; quiet = far + 1;
    const was = out.findLast((o) => Math.abs(o.x - box.x) < 16 && Math.abs(o.y - box.y) < 12 && !gone.includes(o)); if (was && box.at - was.at < 9) { gone.push(was); continue; } out.push(box); // the same place again: it went away
  }
  return out.slice(0, 40);
}

// Six pictures of the video side by side, for the AI that looks at the words.
async function sheetOf(video, go, shots, seconds) {
  const [w, h] = [300, Math.round((300 * video.videoHeight) / video.videoWidth)];
  const page = Object.assign(document.createElement('canvas'), { width: w * 3, height: h * 2 }).getContext('2d');
  for (let i = 0; i < 6; i++) {
    const shot = shots.length >= 6 ? shots[Math.floor(((i + 0.5) * shots.length) / 6)] : null;
    await go(shot ? shot.start + shot.seconds * 0.6 : ((i + 0.5) / 6) * seconds);
    page.drawImage(video, (i % 3) * w, Math.floor(i / 3) * h, w, h);
  }
  return page.canvas.toDataURL('image/jpeg', 0.72);
}

// onStep(part, picture) shows the work. readWords(sheet) asks the AI how the words look; without it that part is left out.
export async function studyVideo(file, onStep, signal, readWords) {
  const video = Object.assign(document.createElement('video'), { muted: true, playsInline: true, preload: 'auto', src: URL.createObjectURL(file) });
  const event = (name) => new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('Hindi mabasa ang video na gagayahin. Subukan ang MP4.')), 15000);
    video.addEventListener(name, () => { clearTimeout(timer); resolve(); }, { once: true });
    video.addEventListener('error', () => { clearTimeout(timer); reject(new Error('Hindi mabuksan ang video na gagayahin. Subukan ang MP4.')); }, { once: true });
  });
  try {
    if (video.readyState < 2) await event('loadeddata');
    if (video.duration === Infinity) { const known = event('durationchange'); video.currentTime = 1e7; await known; } // a recording made in a browser does not tell its length
    const { videoWidth: width, videoHeight: height } = video;
    if (!width) throw new Error('Walang larawan ang file na ito.');
    const seconds = Math.min(LONGEST, Number.isFinite(video.duration) ? video.duration : LONGEST);
    const ctx = Object.assign(document.createElement('canvas'), { width: WIDE, height: Math.max(8, Math.round((WIDE * height) / width)) }).getContext('2d', { willReadFrequently: true });
    ctx.imageSmoothingQuality = 'high'; // else fine patterns flicker and look like movement
    const looks = [];
    const steps = [];
    let before = null;
    const step = Math.max(0.1, seconds / 300);
    const frames = [];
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
      frames.push({ time, data: image.data, width: image.width, height: image.height });
      onStep((time / seconds) * 0.6, video);
    }
    const cuts = cutsIn(steps);
    const calm = steps.filter((s) => !cuts.includes(s.time));
    const motion = (calm.reduce((n, s) => n + s.points, 0) / Math.max(1, calm.length)) * (0.2 / step) ** 0.7;
    let [bpm, talk] = [0, 1];
    try {
      const sound = await new OfflineAudioContext(1, 1, 16000).decodeAudioData(await file.arrayBuffer());
      const samples = sound.getChannelData(0).subarray(0, LONGEST * 16000);
      const beat = findBeat(samples, 16000);
      bpm = beat ? Math.round(60 / beat.period) : 0;
      const ranges = soundRanges(samples, 16000, 0.3, 0.05);
      if (ranges) talk = ranges.reduce((n, [a, b]) => n + b - a, 0) / (samples.length / 16000);
    } catch { /* no sound */ }
    const go = async (time) => {
      if (signal?.aborted) throw Object.assign(new Error('Itinigil.'), { stopped: true });
      if (Math.abs(video.currentTime - time) < 0.001) return;
      const there = event('seeked');
      video.currentTime = time;
      await there;
    };
    const shots = await readShots(async (time) => {
      await go(time);
      ctx.drawImage(video, 0, 0, ctx.canvas.width, ctx.canvas.height);
      return ctx.getImageData(0, 0, ctx.canvas.width, ctx.canvas.height);
    }, frames, seconds, (part) => onStep(0.6 + part * 0.35, video));
    const thumbs = [];
    const small = Object.assign(document.createElement('canvas'), { height: 96, width: Math.max(40, Math.round((96 * width) / height)) }).getContext('2d');
    for (const s of shots.slice(0, 24)) { await go(s.start + s.seconds / 2); small.drawImage(video, 0, 0, small.canvas.width, 96); thumbs.push(small.canvas.toDataURL('image/jpeg', 0.6)); }
    let words = null;
    let wordsProblem = '';
    if (readWords) {
      try {
        const seen = await readWords(await sheetOf(video, go, shots, seconds));
        words = { shown: seen.shown, design: seen.design, palette: paletteLike(seen.color, seen.highlight), y: seen.y };
      } catch (error) { if (error.stopped || error.name === 'AbortError') throw error; wordsProblem = error.message; }
    }
    const { recipe, found } = recipeFrom({ seconds, cuts: shots.slice(1).map((s) => s.start), look: meanLook(looks), motion, bpm, talk, width, height }, file.name.replace(/\.[^.]+$/, '').slice(0, 24));
    const style = { shots: shots.map((s) => ({ ...s, start: +s.start.toFixed(3), seconds: +s.seconds.toFixed(3) })), aspect: recipe.aspect, words, mood: recipe.music, colours: coloursIn(frames.filter((_, i) => i % Math.ceil(frames.length / 40) === 0)) };
    Object.assign(style, { seconds: +seconds.toFixed(2), bars: meanLook(looks).bars, pops: popsIn(frames, shots.slice(1).map((s) => s.start)) });
    if (words?.shown) Object.assign(recipe, { design: words.design, palette: words.palette });
    return { recipe: { ...recipe, about: `${shots.length} shot na kinopya`, style }, found: [...describe(style), ...found.slice(1)], thumbs, wordsProblem };
  } finally {
    URL.revokeObjectURL(video.src);
    video.removeAttribute('src');
    video.load();
  }
}
