// What the tab "High tech" and the nodes of the same name do to a video. Every job makes a new file and puts it in the project.
import { openPart, remake, writeVideo } from './tech-bake.js';
import { apart, Clearer, Mover } from './tech-chip.js';
import { SOUND_LOOKS, TIME_EFFECTS } from './tech-names.js';
import { depthOf, readyDepth, readyTime, timeEffect } from './tech-time.js';
import { listener, mixOf, soundPainter, soundSize } from './tech-sound.js';
import { createTitle, isLight } from './tech-title.js';
import { lengthOf, locate, splitAt, startOf, totalOf } from './timeline.js';

export const MOST = { slow: 20, clear: 60, depth: 30, time: 60 }; // seconds of a clip, because every picture is worked on
export const partOf = (clip) => (clip.kind === 'image' ? [0, lengthOf(clip) * clip.speed] : [clip.in, clip.out]);
// tell(text); stopped(): whether the owner wants it to end. A job gets the id of its clip and what was chosen, and returns what it did in words.
export function techJobs(ed, { tell, stopped }) {
  const halted = () => Object.assign(new Error('Itinigil.'), { name: 'AbortError', stopped: true });
  const here = (id) => { const clip = ed.clips.find((c) => c.id === id); return { clip, source: ed.sources.get(clip.src) }; };
  // Puts a made file in the place of the clip. rate: how many times longer the file is than the part it was made from.
  async function replace(id, file, rate = 1, speed = 0) {
    if (!file) throw halted();
    const clip = ed.clips.find((c) => c.id === id);
    const { src, source } = await ed.openFile(file);
    const long = Math.min(source.duration, (clip.out - clip.in) * rate);
    const fresh = { ...clip, id: ed.newId(), src, kind: 'video', in: 0, out: long, volume: rate === 1 ? clip.volume : 0, ...(speed && { speed }), ...(clip.keys && { keys: clip.keys.map((k) => ({ ...k, t: (k.t - clip.in) * rate })) }) };
    delete fresh.steady; // it was measured from the old pictures
    ed.put({ clips: ed.clips.map((c) => (c.id === id ? fresh : c)) });
    ed.player.setClips(ed.clips, startOf(ed.clips, ed.clips.findIndex((c) => c.id === fresh.id)) + 0.05);
  }
  const say = (text) => (p) => tell(`${text}: ${Math.round(p * 100)}%`);

  return {
    async slow(id, { times }) {
      const { clip, source } = here(id); if (clip.kind === 'image') throw new Error('Larawan ang clip na ito, kaya walang pababagalin.');
      const by = Number(times); const [from, to] = partOf(clip); const part = await openPart(source, from, to, 1280); let mover = null;
      try {
        mover = new Mover(part.width, part.height);
        const step = 1 / Math.min(30, part.rate); const all = Math.max(2, Math.floor((to - from) / step) + 1);
        const frames = part.at(Array.from({ length: all }, (_, i) => Math.min(to - from - 0.002, i * step)));
        let a = (await frames.next()).value; let b = (await frames.next()).value || a; let at = 0; let split = apart(a, b); mover.pace(a, b); mover.look(a, b);
        const file = await writeVideo({ width: part.width, height: part.height, seconds: (to - from) * by, name: `Slow ${by}x` }, async (ctx, i, time) => {
          const place = Math.min(all - 1.001, time / by / step);
          while (Math.floor(place) > at) { const next = (await frames.next()).value; if (!next) break; a = b; b = next; at++; split = apart(a, b); if (!split) mover.look(a, b); }
          const t = Math.min(1, Math.max(0, place - at)); ctx.drawImage(split ? (t < 0.5 ? a : b) : t < 0.02 ? a : mover.between(t), 0, 0, part.width, part.height);
        }, say('Gumagawa ng mga bagong frame'), stopped);
        if (!file) throw halted();
        // First the timeline becomes longer, so that captions, sounds and pictures move along; then the smooth pictures take their place.
        ed.setClips(ed.clips.map((c) => (c.id === clip.id ? { ...c, speed: c.speed / by } : c)), startOf(ed.clips, ed.clips.findIndex((c) => c.id === clip.id)) + 0.01);
        await replace(clip.id, file, by, clip.speed);
      } finally { mover?.close(); part.close(); }
      return `${by}x na mas mabagal na ang clip, at makinis.`;
    },
    async clear(id, { power, grain }) {
      const { clip, source } = here(id); if (clip.kind === 'image') throw new Error('Para sa video ito. May Upscale ang Photo editor para sa larawan.');
      const [from, to] = partOf(clip); let clearer = null; let size = '';
      try {
        const file = await remake(source, from, to, { name: 'Linaw HD', longest: 1920, size: (w, h) => { const by = Math.min(2, Math.max(1, 1920 / Math.max(w, h))); return [w, h].map((n) => Math.round((n * by) / 2) * 2); }, prepare: async (part, w, h) => { clearer = new Clearer(part.width, part.height, w, h, { power: Number(power), grain: Number(grain) }); size = `${w}×${h}`; } },
          (ctx, picture) => ctx.drawImage(clearer.draw(picture), 0, 0), say('Pinapalinaw'), stopped);
        await replace(clip.id, file);
      } finally { clearer?.close(); }
      return `Malinaw na ang clip: ${size}.`;
    },
    async depth(id, { move, power }) {
      const { clip, source } = here(id); const [from, to] = partOf(clip); tell('Binubuksan ang AI na humahanap ng tao'); await readyDepth(); let draw = null;
      const file = await remake(source, from, to, { name: '3D na lalim', longest: 1280, prepare: async (_, w, h) => { draw = depthOf(move, w, h, to - from, Number(power)); } }, (ctx, picture, i, time, part) => draw(ctx, picture, i, time, part), say('Nilalagyan ng lalim'), stopped);
      await replace(clip.id, file); return 'May lalim na ang clip.';
    },
    async time(id, { kind, power }) {
      const { clip, source } = here(id); if (clip.kind === 'image') throw new Error('Larawan ang clip na ito. Kailangan ng effect ang gumagalaw na video.');
      const [from, to] = partOf(clip); await readyTime(kind); let draw = null;
      const file = await remake(source, from, to, { name: TIME_EFFECTS[kind][0], longest: 1280, prepare: async (_, w, h) => { draw = timeEffect(kind, w, h, Number(power)); } }, (ctx, picture, i, time) => draw(ctx, picture, i, time), say(TIME_EFFECTS[kind][0]), stopped);
      await replace(clip.id, file); return `Nailagay ang ${TIME_EFFECTS[kind][0]}.`;
    },
    async sound(id, { look, colour, spot }) {
      const total = Math.min(180, totalOf(ed.clips)); tell('Pinakikinggan ang video'); const mix = await mixOf(ed);
      if (!mix.some((v) => Math.abs(v) > 0.004)) throw new Error('Walang tunog ang video, kaya walang masasabayan. Maglagay muna ng musika o boses.');
      const hear = listener(mix); const paint = soundPainter(look, colour); const [width, height] = soundSize(look);
      const file = await writeVideo({ width, height, seconds: total, name: SOUND_LOOKS[look], rate: 5e6 }, (ctx, i, time) => paint(ctx, i, hear(time)), say('Sinasabayan ang tunog'), stopped);
      if (!file) throw halted();
      const { src } = await ed.openFile(file); const round = width === height;
      ed.put({ overlays: [...ed.overlays, { id: ed.newId(), src, kind: 'video', start: 0, end: total, in: 0, x: 50, y: Number(spot), size: round ? 62 : 100, angle: 0, opacity: 1, shape: 'none', border: false, enter: 'none', volume: 0, cut: 'none', blend: 'lighter' }] });
      return 'Sumasabay na sa tunog ang graphics.';
    },
    async title(id, { text, look, move, long, spot, font = '', colour, deep }) {
      if (!text.trim()) throw new Error('Isulat muna ang pamagat.');
      const total = totalOf(ed.clips); const start = Math.min(ed.player.time, Math.max(0, total - 1)); const seconds = Math.min(Number(long), total - start); const [width, height] = [1080, 608];
      const title = await createTitle(text.slice(0, 40), look, move, width, height, { font, ...(colour && { colour }), ...(deep && { deep: Number(deep) }) });
      try {
        const file = await writeVideo({ width, height, seconds, name: `3D ${text.slice(0, 20)}`, rate: 9e6 }, (ctx, i, time) => title.draw(ctx, time, seconds), say('Hinuhulma ang mga letra'), stopped);
        if (!file) throw halted();
        const { src } = await ed.openFile(file);
        ed.put({ overlays: [...ed.overlays, { id: ed.newId(), src, kind: 'video', start, end: start + seconds, in: 0, x: 50, y: Number(spot), size: ed.canvas.width > ed.canvas.height ? 60 : 100, angle: 0, opacity: 1, shape: 'none', border: false, enter: 'none', volume: 0, ...(isLight(look) ? { cut: 'none', blend: 'screen' } : { cut: 'green', keyColor: '#00ff00', keyRange: 70, keySoft: 40, keyTrim: 0.8, keySpill: 100 }) }] });
        ed.player.seek(Math.min(total - 0.05, start + Math.min(1.4, seconds * 0.6)));
      } finally { title.close(); }
      return 'Nailagay ang 3D na pamagat. Hilahin sa preview para ilipat.';
    },
  };
}
// The liveliest moment of the video, `seconds` long, where nobody speaks: { start, speaks }. bare: small pixels of a moment.
export async function liveliestMoment(ed, seconds, { bare, tell = () => {}, stopped = () => false }) {
  const total = totalOf(ed.clips); const step = Math.max(0.2, total / 90); const words = ed.captions.flat(); const moves = [];
  await ed.withPictures(async (mediaAt) => {
    let last = null; let of = '';
    for (let t = 0.02; t < total - 0.02 && !stopped(); t += step) {
      const { index } = locate(ed.clips, t); const clip = ed.clips[index];
      const { data } = bare(await mediaAt(t), t, clip, 48); let n = 0;
      if (last && of === clip.id) { for (let i = 0; i < data.length; i += 4) n += Math.abs(data[i + 1] - last[i + 1]); n /= data.length / 4; }
      moves.push({ t, n: clip.kind === 'image' || n > 60 ? 0 : n, clip }); last = data; of = clip.id; tell(t / total);
    }
  });
  let best = null;
  for (const { clip } of new Map(moves.map((m) => [m.clip.id, m])).values()) {
    if (clip.kind === 'image') continue;
    const from = startOf(ed.clips, ed.clips.indexOf(clip)); const to = from + lengthOf(clip);
    for (let start = from; start <= Math.max(from, to - seconds) + 0.001; start += step) {
      const end = Math.min(to, start + seconds); if (end - start < Math.min(0.8, seconds)) continue;
      const inside = moves.filter((m) => m.t >= start && m.t < end); const n = inside.reduce((a, m) => a + m.n, 0) / Math.max(1, inside.length);
      const speaks = words.some((w) => w.start < end && w.end > start);
      if (!best || (best.speaks && !speaks) || (best.speaks === speaks && n > best.n)) best = { start, end, n, speaks };
    }
  }
  return best;
}
// Makes one part of the video a clip of its own, and returns its id.
export function cutPart(ed, start, end) {
  let clips = ed.clips;
  for (const t of [start, end]) clips = splitAt(clips, t, ed.newId) || clips;
  if (clips !== ed.clips) ed.setClips(clips, start + 0.01);
  return ed.clips[locate(ed.clips, (start + end) / 2).index].id;
}
