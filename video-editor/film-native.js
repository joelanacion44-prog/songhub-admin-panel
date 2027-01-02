// The export of the app: the page only writes down where everything goes (tape.js) and mixes the sound; Android opens the videos, draws and encodes (Film.java), also while another app is on the screen.
import { turn as breathe } from './breath.js';
import { fastExport, MAX_SECONDS, soundOf } from './fast-export.js';
import { isOn } from './overlays.js';
import { NotNative, Shot, tape } from './tape.js';
import { lengthOf, startOf, totalOf } from './timeline.js';

const MOST_BAKED = 0.6; // when the page has to draw more than this part, it may as well do all of it
export { NotNative };

const packed = async (bytes) => new Blob([await new Response(new Blob([bytes]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer()]);
// The sound as 16 bit numbers, left and right in turns.
export function pcm(sound) {
  const out = []; const [left, right] = [sound.getChannelData(0), sound.getChannelData(1)]; const PART = 480000;
  for (let at = 0; at < sound.length; at += PART) { const n = Math.min(PART, sound.length - at); const part = new Int16Array(n * 2); for (let i = 0; i < n; i++) { part[i * 2] = Math.max(-32768, Math.min(32767, Math.round(left[at + i] * 32767))); part[i * 2 + 1] = Math.max(-32768, Math.min(32767, Math.round(right[at + i] * 32767))); } out.push(new Blob([part])); }
  return new Blob(out);
}

// Everything that Android needs: { spec, layers, pictures: Map(id -> Blob) }, or null when it was stopped.
// What cannot be written down (a skill that bends the whole picture) the page draws itself, only those moments: bake(numbers of the frames) gives them as a video.
export async function planFilm({ clips, sources, overlays, width, height, paint, bitrate, fps, seam = () => 0, bake = null, onProgress = () => {}, cancelled = () => false }) {
  const total = totalOf(clips); if (total > MAX_SECONDS) throw new NotNative('too long'); const frames = Math.max(1, Math.round(total * fps));
  const parts = []; const layers = []; let size = 0; const work = [];
  // The pixels are made small beside the drawing; the order of the parts is that of the numbers.
  const fresh = () => tape(width, height, (data, x, y, w, h) => { const n = layers.push([0, 0, x, y, w, h]) - 1; work.push(packed(data).then((b) => { parts[n] = b; })); return n; });
  let t = fresh(); const colours = []; const bad = new Map(); const shift = (ops, by) => (by ? ops.map((o) => (o[0] === '*' ? [o[0], o[1] && o[1] + by] : o.length > 4 && o[5] ? [...o.slice(0, 5), o[5] + by, ...o.slice(6)] : o)) : ops); let base = 0;
  const used = new Map(); const shot = (id, key) => { const s = sources.get(id); const k = s.kind === 'image' ? `i${id}` : key; if (!used.has(k)) used.set(k, id); return new Shot(k, s.w, s.h); };
  const videos = {}; const list = []; const shapes = []; const known = new Map(); let n = 0; let rested = performance.now();
  for (const [i, clip] of clips.entries()) {
    const start = startOf(clips, i); const long = lengthOf(clip); const end = start + long; const source = sources.get(clip.src); const still = clip.kind === 'image'; const el = shot(clip.src, `v${clip.src}`);
    for (; n < frames && (n / fps < end - 1e-6 || i === clips.length - 1); n++) {
      if (cancelled()) return null; const time = n / fps; const reads = []; if (!still) reads.push([el.key, Math.max(0, Math.min(clip.out - 0.001, clip.in + (time - start) * clip.speed))]);
      const over = overlays.filter((o) => isOn(o, time)).map((o) => { const s = sources.get(o.src); const pic = s.kind === 'image' ? s.image : shot(o.src, `o${o.id ?? overlays.indexOf(o)}`); if (s.kind !== 'image') reads.push([pic.key, Math.max(0, Math.min(s.duration - 0.001, o.in + time - o.start))]); return { ...o, el: pic, w: s.w, h: s.h, stamp: s.kind === 'image' ? 0 : `x${time}` }; });
      const media = { el, w: source.w, h: source.h, zoom: still && !clip.still ? 1 + 0.08 * ((time - start) / long) : 1, clip, index: i, previous: clips[i - 1]?.id, stamp: still ? 0 : `x${time}`, elapsed: time - start, left: end - time, first: i === 0, last: i === clips.length - 1 };
      let layer; let ops; try { [layer, ops] = t.frame((ctx) => paint(media, time, over, ctx)); } catch (error) { if (!bake) throw error instanceof NotNative ? error : new NotNative(error.message); bad.set(n, error.message); list.push(null); colours.push(...t.colours); base = colours.length; t = fresh(); continue; } // an error leaves the surface half done, so a new one goes on
      ops = shift(ops, base); const key = JSON.stringify(ops); let shape = known.get(key); if (shape === undefined) { shape = shapes.push(ops) - 1; known.set(key, shape); }
      list.push([shape, layer, ...reads.map(([k, at]) => [k, Math.round(at * 1e6)])]); onProgress(((n + 1) / frames) * 0.5);
      if (work.length > 24) await Promise.all(work.splice(0)); if (performance.now() - rested > 16) { await breathe(); rested = performance.now(); }
    }
  }
  colours.push(...t.colours);
  // A transition is made by one of the two from its beginning to its end, because it shows the last picture of the clip before.
  clips.forEach((c, i) => { if (!i) return; const at = startOf(clips, i); const last = Math.min(frames, Math.ceil((at + seam(c)) * fps) + 1); const from = Math.max(0, Math.floor((at - 0.25) * fps)); if (!seam(c)) return; let any = false; for (let k = from; k < last; k++) any ||= bad.has(k); if (any) for (let k = from; k < last; k++) if (!bad.has(k)) { bad.set(k, 'beside'); list[k] = null; } });
  const files = {}; if (bad.size) {
    if (bad.size > frames * MOST_BAKED) throw new NotNative([...new Set(bad.values())].join(', ')); const only = [...bad.keys()].sort((a, b) => a - b); const film = await bake(only, (p) => onProgress(0.5 + p * 0.5)); if (!film) return null; files.baked = film; videos.baked = { w: width, h: height };
    const shape = shapes.push([['F', 'baked', [width, 0, 0, height, 0, 0], [0, 0, 1, 1], 1, 0, 0, -1, 0]]) - 1; only.forEach((k, at) => { list[k] = [shape, -1, ['baked', Math.round(((at + 0.5) / fps) * 1e6)]]; });
  }
  await Promise.all(work); parts.forEach((b, k) => { layers[k][0] = size; layers[k][1] = b.size; size += b.size; });
  const pictures = new Map();
  for (const [key, id] of used) {
    const s = sources.get(id); if (s.kind !== 'image') { videos[key] = { id, w: s.w, h: s.h }; continue; }
    const most = Math.min(1, (Math.max(width, height) * 2) / Math.max(s.w, s.h)); const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(s.w * most)); c.height = Math.max(1, Math.round(s.h * most)); const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(s.image, 0, 0, c.width, c.height);
    pictures.set(key, await new Promise((done) => { c.toBlob(done, 'image/png'); }));
  }
  return { spec: { width, height, fps, bitrate: Math.round(bitrate), colours, layers, shapes, frames: list, videos }, layers: new Blob(parts), pictures, files, baked: bad };
}

/** app: what bridge.js gives (putFile, film). Gives the finished MP4, or null when it was stopped. */
export async function nativeExport(app, given) {
  const { clips, sources, canvas, paint, bitrate, fps, name, onProgress, cancelled } = given; const { width, height } = canvas; const keys = [];
  const put = async (blob, what) => { const key = await app.putFile(blob, what); keys.push(key); return key; };
  try {
    const plan = await planFilm({ clips, sources, overlays: given.overlays, width, height, paint, bitrate, fps, cancelled, onProgress: (p) => onProgress(p * 0.3),
      seam: given.seam, bake: (only, tell) => fastExport({ ...given, only, bitrate: Math.round(bitrate * 2.5), onProgress: tell }) }); if (!plan) return null;
    const files = {}; const got = new Map(); // one file for all the clips of it
    for (const [key, blob] of Object.entries(plan.files)) files[key] = await put(blob, 'video');
    for (const [key, { id }] of Object.entries(plan.spec.videos)) { if (files[key]) continue; if (!got.has(id)) got.set(id, await put(sources.get(id).file, 'video')); files[key] = got.get(id); if (cancelled()) return null; }
    for (const [key, blob] of plan.pictures) files[key] = await put(blob, 'picture');
    const sound = pcm(await soundOf(given)); if (cancelled()) return null;
    const [layers, heard] = [await put(plan.layers, 'layers'), await put(sound, 'sound')]; const spec = await put(new Blob([JSON.stringify({ ...plan.spec, files })]), 'spec');
    return await app.film({ spec, layers, sound: heard, name }, (p) => onProgress(0.3 + p * 0.7), cancelled);
  } finally { app.dropFiles(keys); }
}
