// Pictures and videos of the owner on the node Ideya: up to ten of each. They become the picture of the scenes, in the order in which they were chosen.
import { drawPan } from './pan.js';
import { filmOf } from './toon.js';

export const MOST = 10;
export const isPicture = (f) => f.type.startsWith('image/') || /\.(jpe?g|png|webp|gif|bmp|avif|heic|heif)$/i.test(f.name);
export const isFilm = (f) => !isPicture(f) && (f.type.startsWith('video/') || /\.(mp4|mov|m4v|webm|mkv|3gp)$/i.test(f.name));
export const keyOf = (list) => list.map((f) => f.size).join(','); // the same on this device and in the cloud, where the names are others

// Adds what was chosen now. Returns { list, why }.
export function addFiles(before, more) {
  const list = [...before]; let left = 0; let odd = 0;
  for (const f of more) {
    const kind = isPicture(f) ? isPicture : isFilm(f) ? isFilm : null;
    if (!kind) { odd++; continue; }
    if (list.some((g) => g.name === f.name && g.size === f.size && g.lastModified === f.lastModified)) continue;
    if (list.filter(kind).length >= MOST) left++; else list.push(f);
  }
  return { list, why: [left && `Hanggang ${MOST} picture at ${MOST} video lang. ${left} ang hindi naisama.`, odd && `${odd} file ang hindi picture o video.`].filter(Boolean).join(' ') };
}

// Which of them each scene shows: everything is used, in order. mix: only every second scene. [[0], [1, 2], ...]; empty: this scene is drawn.
export function shareMedia(scenes, count, mix) {
  const own = Array.from({ length: scenes }, (_, i) => i).filter((i) => !mix || i % 2 === 0);
  const out = Array.from({ length: scenes }, () => []);
  if (count) own.forEach((scene, i) => { const from = Math.floor((i * count) / own.length); const to = Math.max(from + 1, Math.floor(((i + 1) * count) / own.length)); for (let k = from; k < to; k++) out[scene].push(k); });
  return out;
}

const cover = (ctx, w, h, picture) => { const k = Math.max(w / picture.width, h / picture.height); ctx.drawImage(picture, (w - picture.width * k) / 2, (h - picture.height * k) / 2, picture.width * k, picture.height * k); };
async function openPicture(file) {
  try { return await createImageBitmap(file); } catch { throw new Error(`Hindi mabuksan ang picture na ${file.name}. Gawing JPG o PNG.`); }
}
export async function openFilm(file) {
  const mb = await import('./vendor/mediabunny.js');
  const bad = new Error(`Hindi mabuksan ang video na ${file.name}. Subukan ang MP4.`);
  try {
    const input = new mb.Input({ formats: mb.ALL_FORMATS, source: new mb.BlobSource(file) });
    const track = await input.getPrimaryVideoTrack();
    if (!track || !await track.canDecode()) throw bad;
    const first = await track.getFirstTimestamp();
    return { mb, track, first, long: Math.max(0.1, await track.computeDuration() - first) };
  } catch (error) { if (error !== bad) console.warn(error); throw bad; }
}

// One scene as a film. list: its files; numbers and again: which they are and how often each was shown before. The own sound of a video is left out, the narrator speaks there.
export async function filmFrom(list, { shape, seconds, numbers, again }, onFrame, stopped) {
  const part = seconds / list.length; const open = []; const close = [];
  try {
    for (const [i, file] of list.entries()) {
      if (isPicture(file)) { const picture = await openPicture(file); close.push(() => picture.close()); open.push((ctx, w, h, t) => drawPan(ctx, w, h, t, part, picture, numbers[i], again[i])); continue; }
      const { mb, track, first, long } = await openFilm(file);
      const speed = Math.min(1, Math.max(0.5, long / part)); const from = Math.min(again[i] * part, Math.max(0, long - part * speed)); // a video that comes back goes on where it was
      const sink = new mb.CanvasSink(track, { poolSize: 2 }); let next = 0; let frames = null; let last = null; const count = Math.ceil(part * 30) + 2;
      close.push(() => frames?.return?.());
      open.push(async (ctx, w, h, t) => {
        frames ??= sink.canvasesAtTimestamps(Array.from({ length: count }, (_, k) => first + Math.min(long - 0.03, from + (k / 30) * speed)));
        const want = Math.round(t * 30);
        while (next <= want) { const got = await frames.next(); next++; if (got.done) break; if (got.value) last = got.value.canvas; }
        ctx.fillStyle = '#000'; ctx.fillRect(0, 0, w, h); if (last) cover(ctx, w, h, last);
      });
    }
    return await filmOf((ctx, w, h, t) => { const i = Math.min(list.length - 1, Math.floor(t / part + 1e-6)); return open[i](ctx, w, h, t - i * part); }, shape, seconds, onFrame, stopped);
  } finally { for (const f of close) await f(); }
}

/* ---------- small pictures, for the card and for the AI ---------- */
async function small(file, side) {
  let picture; let done = () => {};
  if (isPicture(file)) { picture = await openPicture(file); done = () => picture.close(); } else { const { mb, track, first, long } = await openFilm(file); picture = (await new mb.CanvasSink(track, { poolSize: 0 }).getCanvas(first + long * 0.3)).canvas; }
  const c = Object.assign(document.createElement('canvas'), { width: side, height: side }); cover(c.getContext('2d'), side, side, picture); done(); return c;
}
const thumbs = new WeakMap();
export const thumbOf = (file) => { if (!thumbs.has(file)) thumbs.set(file, small(file, 120).then((c) => c.toDataURL('image/jpeg', 0.75))); return thumbs.get(file); };
// One sheet with all of them, numbered.
export async function sheetFor(list) {
  const side = 300; const across = Math.ceil(Math.sqrt(list.length)); const page = Object.assign(document.createElement('canvas'), { width: across * side, height: Math.ceil(list.length / across) * side }).getContext('2d');
  for (const [i, file] of list.entries()) { const [x, y] = [(i % across) * side, Math.floor(i / across) * side]; page.drawImage(await small(file, side), x, y); page.fillStyle = '#000'; page.fillRect(x, y, 44, 32); page.fillStyle = '#fff'; page.font = '700 23px sans-serif'; page.fillText(String(i + 1), x + 7, y + 25); }
  return page.canvas.toDataURL('image/jpeg', 0.78);
}
