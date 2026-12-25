// Long videos are made in parts of about three minutes. Each part is kept here until the film is whole, so a run that stops goes on where it was, and the parts are joined without making them again.
import { openDisk } from './disk.js';

let opening = null;
const open = () => (opening ??= new Promise((ok, no) => { const r = indexedDB.open('eksena-long', 1); r.onupgradeneeded = () => r.result.createObjectStore('parts'); r.onsuccess = () => ok(r.result); r.onerror = () => { opening = null; no(r.error); }; }));
const run = async (mode, act) => { const db = await open(); return new Promise((ok, no) => { const tx = db.transaction('parts', mode); const r = act(tx.objectStore('parts')); tx.oncomplete = () => ok(r?.result); tx.onerror = tx.onabort = () => no(tx.error || r?.error); }); };
export const partOf = (key) => run('readonly', (s) => s.get(key));
export const keepPart = (key, blobs) => run('readwrite', (s) => s.put(blobs, key));
// Everything that is not of this film goes.
export async function onlyFilm(name) { for (const key of await run('readonly', (s) => s.getAllKeys())) if (!name || !String(key).startsWith(`${name}:`)) await run('readwrite', (s) => s.delete(key)); }
export async function nameOf(things) { const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify(things))); return [...new Uint8Array(bytes)].slice(0, 9).map((b) => b.toString(16).padStart(2, '0')).join(''); }

export async function lengthsOf(blobs) {
  const mb = await import('./vendor/mediabunny.js'); const out = [];
  for (const blob of blobs) out.push(await new mb.Input({ formats: mb.ALL_FORMATS, source: new mb.BlobSource(blob) }).computeDuration());
  return out;
}
// The subtitles of the parts as one file. at: where each part begins, in seconds.
export function joinSrt(texts, at) {
  const ms = (t) => { const [h, m, s, x] = t.split(/[:,]/).map(Number); return ((h * 60 + m) * 60 + s) * 1000 + x; };
  const stamp = (n) => { const two = (v) => String(Math.floor(v)).padStart(2, '0'); return `${two(n / 3600000)}:${two((n / 60000) % 60)}:${two((n / 1000) % 60)},${String(Math.round(n) % 1000).padStart(3, '0')}`; };
  let n = 0;
  return texts.flatMap((text, i) => text.trim().split(/\n\s*\n/).filter(Boolean).map((block) => { const [, time, ...words] = block.split('\n'); const [a, b] = time.split(' --> ').map((t) => ms(t) + at[i] * 1000); n++; return `${n}\n${stamp(a)} --> ${stamp(b)}\n${words.join('\n')}\n`; })).join('\n');
}
const same = (a, b) => { if (!a || !b) return a === b; const [x, y] = [a, b].map((v) => new Uint8Array(v.buffer || v, v.byteOffset || 0, v.byteLength)); return x.length === y.length && x.every((v, i) => v === y[i]); };
// Joins films of the same size and kind by copying their packets. Returns one MP4.
export async function joinFilms(blobs, { tell = () => {}, signal } = {}) {
  if (blobs.length === 1) return blobs[0];
  const mb = await import('./vendor/mediabunny.js');
  const parts = [];
  for (const blob of blobs) {
    const input = new mb.Input({ formats: mb.ALL_FORMATS, source: new mb.BlobSource(blob) });
    const [video, audio] = [await input.getPrimaryVideoTrack(), await input.getPrimaryAudioTrack()];
    parts.push({ video, audio, vc: await video.getDecoderConfig(), ac: audio && await audio.getDecoderConfig(), long: await video.computeDuration() });
  }
  const [one] = parts;
  if (parts.some((p) => p.vc.codec !== one.vc.codec || !same(p.vc.description, one.vc.description) || Boolean(p.audio) !== Boolean(one.audio) || p.ac?.codec !== one.ac?.codec)) throw new Error('Magkakaiba ang mga bahagi, kaya hindi mapagdugtong.');
  const bytes = blobs.reduce((n, b) => n + b.size, 0);
  const disk = await openDisk(bytes);
  if (!disk && bytes > 1.5e9) throw new Error('Kulang ang bakanteng space ng browser para pagdugtungin ang mga bahagi.');
  const target = disk ? new mb.StreamTarget(disk.stream, { chunked: true, chunkSize: 4 * 2 ** 20 }) : new mb.BufferTarget();
  const output = new mb.Output({ format: new mb.Mp4OutputFormat({ fastStart: disk ? false : 'in-memory' }), target });
  const picture = new mb.EncodedVideoPacketSource(one.video.codec); output.addVideoTrack(picture);
  const sound = one.audio && new mb.EncodedAudioPacketSource(one.audio.codec); if (sound) output.addAudioTrack(sound);
  try {
    await output.start(); let from = 0;
    for (const [i, p] of parts.entries()) {
      tell(`Pinagdudugtong ang bahagi ${i + 1} ng ${parts.length}`, i / parts.length);
      const lanes = [[picture, p.video, p.vc], ...(sound ? [[sound, p.audio, p.ac]] : [])].map(([to, track, config]) => ({ to, config, list: new mb.EncodedPacketSink(track).packets(), first: true }));
      for (const l of lanes) l.now = (await l.list.next()).value;
      while (lanes.some((l) => l.now)) { // in step, so that neither has to wait in memory
        signal?.throwIfAborted();
        const l = lanes.filter((x) => x.now).reduce((a, b) => (b.now.timestamp < a.now.timestamp ? b : a));
        if (l.now.timestamp >= -1e-6 && l.now.timestamp < p.long + 0.001) { await l.to.add(l.now.clone({ timestamp: from + Math.max(0, l.now.timestamp) }), l.first && !i ? { decoderConfig: l.config } : undefined); l.first = false; }
        l.now = (await l.list.next()).value;
      }
      from += p.long;
    }
    await output.finalize();
    return disk ? new Blob([await disk.done()], { type: 'video/mp4' }) : new Blob([target.buffer], { type: 'video/mp4' });
  } catch (error) { if (output.state !== 'finalized') await output.cancel().catch(() => {}); await disk?.drop?.(); throw error; }
}
