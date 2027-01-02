import { turn as breathe } from './breath.js';
import { duckPoints, fadesOf, lengthOf, startOf, totalOf } from './timeline.js';
import { isOn } from './overlays.js';
import { songFades, songOf, startSong } from './song.js';
import { stretch } from './stretch.js';
import { openDisk } from './disk.js';

const RATE = 48000;
export const MAX_SECONDS = 20 * 60; // the sound of the whole video is kept in memory
const BIG = { bytes: 60e6, seconds: 5 * 60 }; // of such a file only the sound that is used is read
const BREATH = 16; // ms of work before the page may do something else

export class Unsupported extends Error {}

// The sound between two moments of a large file, or null when there is none.
async function soundBetween(mb, context, input, from, to) {
  const track = await input.getPrimaryAudioTrack();
  if (!track || !await track.canDecode()) return null;
  let piece = null;
  for await (const { buffer, timestamp } of new mb.AudioBufferSink(track).buffers(Math.max(0, from), to)) {
    piece ??= context.createBuffer(Math.min(2, buffer.numberOfChannels), Math.max(1, Math.ceil((to - from) * buffer.sampleRate)), buffer.sampleRate);
    const at = Math.round((timestamp - from) * piece.sampleRate);
    if (at >= piece.length) continue;
    for (let c = 0; c < piece.numberOfChannels; c++) {
      const data = buffer.getChannelData(Math.min(c, buffer.numberOfChannels - 1));
      piece.copyToChannel(at < 0 ? data.subarray(Math.min(data.length, -at)) : data, c, Math.max(0, at));
    }
  }
  return piece;
}

// The whole sound of the timeline, for an export that makes the pictures elsewhere (film-native.js).
export async function soundOf(given) {
  const mb = await import('./vendor/mediabunny.js'); const inputs = new Map();
  try {
    for (const c of [...given.clips, ...given.overlays]) { const source = given.sources.get(c.src); if (source.kind !== 'image' && !inputs.has(c.src)) inputs.set(c.src, new mb.Input({ formats: mb.ALL_FORMATS, source: new mb.BlobSource(new Blob([source.file])) })); }
    return await renderSound({ mb, inputs, ...given });
  } finally { for (const input of inputs.values()) input.dispose(); }
}

async function renderSound({ mb, inputs, clips, sources, voice, music, song, sounds, overlays, levels, talk }) {
  const total = totalOf(clips);
  const context = new OfflineAudioContext(2, Math.ceil(total * RATE), RATE);
  const limiter = context.createDynamicsCompressor(); // same settings as the preview
  limiter.threshold.value = -3;
  limiter.ratio.value = 20;
  limiter.attack.value = 0.002;
  limiter.connect(context.destination);
  const gain = (value, output) => {
    const node = context.createGain();
    node.gain.value = value;
    node.connect(output);
    return node;
  };
  const play = (buffer, output) => {
    const node = context.createBufferSource();
    node.buffer = buffer;
    node.connect(output);
    return node;
  };

  const channel = gain(levels.volume, limiter);
  const decoded = new Map();
  const isBig = (id) => { const { file, duration } = sources.get(id); return inputs.has(id) && (file.size > BIG.bytes || duration > BIG.seconds); };
  for (const [i, clip] of clips.entries()) {
    if (clip.kind === 'image' || clip.volume === 0 || levels.volume === 0) continue;
    const big = isBig(clip.src);
    if (!big && !decoded.has(clip.src)) {
      const bytes = await sources.get(clip.src).file.arrayBuffer();
      decoded.set(clip.src, await context.decodeAudioData(bytes).catch(() => null)); // null: no sound
    }
    const buffer = big ? await soundBetween(mb, context, inputs.get(clip.src), clip.in, clip.out) : decoded.get(clip.src);
    const begin = big ? 0 : clip.in; // where the clip starts in that sound
    if (!buffer) continue;
    const output = gain(clip.volume, channel);
    const [fadeIn, fadeOut] = fadesOf(clip);
    const from = startOf(clips, i);
    const end = from + lengthOf(clip);
    if (fadeIn) {
      output.gain.setValueAtTime(0, from);
      output.gain.linearRampToValueAtTime(clip.volume, from + fadeIn);
    }
    if (fadeOut) {
      output.gain.setValueAtTime(clip.volume, end - fadeOut);
      output.gain.linearRampToValueAtTime(0, end);
    }
    if (clip.speed === 1) {
      play(buffer, output).start(startOf(clips, i), begin, clip.out - clip.in);
      continue;
    }
    const parts = Array.from({ length: buffer.numberOfChannels }, (_, c) => buffer.getChannelData(c)
      .subarray(Math.round(begin * buffer.sampleRate), Math.round((begin + clip.out - clip.in) * buffer.sampleRate)));
    if (!parts[0].length) continue;
    const changed = stretch(parts, clip.speed, buffer.sampleRate);
    const piece = context.createBuffer(changed.length, changed[0].length, buffer.sampleRate);
    changed.forEach((data, c) => piece.copyToChannel(data, c));
    play(piece, output).start(startOf(clips, i));
  }
  for (const o of overlays) {
    if (o.kind === 'image' || !o.volume || o.start >= total || levels.volume === 0) continue;
    if (isBig(o.src)) {
      const part = await soundBetween(mb, context, inputs.get(o.src), o.in, o.in + Math.min(o.end, total) - o.start);
      if (part) play(part, gain(o.volume, channel)).start(o.start);
      continue;
    }
    if (!decoded.has(o.src)) decoded.set(o.src, await context.decodeAudioData(await sources.get(o.src).file.arrayBuffer()).catch(() => null));
    const buffer = decoded.get(o.src);
    if (buffer) play(buffer, gain(o.volume, channel)).start(o.start, o.in, o.end - o.start);
  }
  if (voice && voice.start < total) play(voice.buffer, gain(levels.voiceVolume, limiter)).start(voice.start);
  const effects = gain(levels.sfxVolume, limiter);
  for (const { buffer, start, volume } of sounds) if (start < total) play(buffer, gain(volume, effects)).start(start);
  if (music) {
    const duck = gain(1, gain(levels.musicVolume, limiter));
    for (const [time, value] of duckPoints(talk, 0)) duck.gain.linearRampToValueAtTime(value, Math.max(0, time));
    const fade = gain(1, duck);
    const how = songOf(song, music.buffer.duration, total);
    songFades(how, total, 0).forEach(([time, value], i) => { if (i) fade.gain.linearRampToValueAtTime(value, time); else fade.gain.setValueAtTime(value, time); });
    startSong(play(music.buffer, fade), how, 0, 0);
  }
  return context.startRendering();
}

// Renders the timeline as fast as the device allows and returns an MP4 blob, or null when cancelled.
// Throws Unsupported when this browser or one of the files needs the real-time export instead.
export async function fastExport({ clips, sources, voice, music, song, sounds, overlays, levels, talk, canvas, paint, bitrate, fps: FPS = 30, gentle = false, only = null, onProgress, cancelled }) { // gentle: without the video chip, which some devices share badly; only: the numbers of the frames that are wanted, one after the other and without sound (film-native.js)
  if (!('VideoEncoder' in window) || !('VideoDecoder' in window)) throw new Unsupported('WebCodecs');
  const mb = await import('./vendor/mediabunny.js');
  const used = [...new Set([...clips, ...overlays].map((c) => c.src))].map((id) => [id, sources.get(id)]);
  const total = totalOf(clips);
  if (total > MAX_SECONDS) throw new Unsupported('too long');
  const { width, height } = canvas;
  const how = gentle && await mb.canEncodeVideo('avc', { width, height, bitrate, hardwareAcceleration: 'prefer-software' }) ? { hardwareAcceleration: 'prefer-software' } : {};
  if (!await mb.canEncodeVideo('avc', { width, height, bitrate, ...how })) throw new Unsupported('H.264');
  const sound = { numberOfChannels: 2, sampleRate: RATE, bitrate: 192000 };
  const audioCodec = await mb.canEncodeAudio('aac', sound) ? 'aac' : 'opus';
  if (audioCodec === 'opus' && !await mb.canEncodeAudio('opus', sound)) throw new Unsupported('audio');

  const inputs = new Map();
  const layers = []; // overlay videos: { o, frames, last }
  let output = null;
  let disk = null;
  let kept = false;
  try {
    // A picture much larger than the video needs (4K from a phone) is made smaller while it is read.
    const smaller = (id) => {
      const { w, h } = sources.get(id);
      const turned = [...clips, ...overlays].some((c) => c.src === id && (c.rotate || 0) % 180);
      const part = Math.max(width / w, height / h, ...(turned ? [height / w, width / h] : [])) * 1.25; // some room to zoom in
      return part < 0.8 ? { width: Math.round((w * part) / 2) * 2, height: Math.round((h * part) / 2) * 2, fit: 'fill' } : {};
    };
    const sinks = new Map();
    for (const [id, source] of used) {
      if (source.kind === 'image') continue;
      const input = new mb.Input({ formats: mb.ALL_FORMATS, source: new mb.BlobSource(new Blob([source.file])) });
      inputs.set(id, input);
      const track = await input.getPrimaryVideoTrack().catch(() => null);
      if (!track || !await track.canDecode()) throw new Unsupported('source codec');
      sinks.set(id, { track, sink: new mb.CanvasSink(track, { poolSize: 2, ...smaller(id) }), first: await track.getFirstTimestamp() });
    }
    const audio = only ? null : await renderSound({ mb, inputs, clips, sources, voice, music, song, sounds, overlays, levels, talk });
    if (cancelled()) return null;

    const frames = Math.max(1, Math.round(total * FPS));
    const wantedOnly = only && new Set(only); const count = only ? only.length : frames; let made = 0;
    disk = only ? null : await openDisk((total * (bitrate + sound.bitrate)) / 8);
    const target = disk ? new mb.StreamTarget(disk.stream, { chunked: true, chunkSize: 4 * 2 ** 20 }) : new mb.BufferTarget();
    output = new mb.Output({ format: new mb.Mp4OutputFormat({ fastStart: disk ? 'reserve' : 'in-memory' }), target });
    const video = new mb.CanvasSource(canvas, { codec: 'avc', bitrate, ...(only && { keyFrameInterval: 1 }), ...how });
    const track = new mb.AudioBufferSource({ codec: audioCodec, bitrate: sound.bitrate });
    output.addVideoTrack(video, { frameRate: FPS, maximumPacketCount: count + 10 });
    if (audio) output.addAudioTrack(track, { maximumPacketCount: Math.ceil(audio.length / 900) + 100 }); // one packet holds at least 960 samples
    await output.start();

    // Video and sound are added in step, so the file never has to hold back one of them.
    let heard = 0;
    const addSoundUntil = async (time) => {
      while (audio && heard < audio.length && heard < time * RATE) {
        const size = Math.min(RATE, audio.length - heard);
        const piece = new AudioBuffer({ numberOfChannels: 2, length: size, sampleRate: RATE });
        for (let c = 0; c < 2; c++) piece.copyToChannel(audio.getChannelData(c).subarray(heard, heard + size), c);
        await track.add(piece);
        heard += size;
      }
    };

    for (const o of overlays) {
      if (o.kind === 'image') { layers.push({ o, picture: sources.get(o.src) }); continue; }
      const { track: from, first } = sinks.get(o.src);
      const wanted = [];
      for (let k = 0; k < frames; k++) {
        if (isOn(o, k / FPS) && (!only || wantedOnly.has(k))) wanted.push(Math.max(first, Math.min(sources.get(o.src).duration - 0.001, o.in + k / FPS - o.start)));
      }
      layers.push({ o, frames: new mb.CanvasSink(from, { poolSize: 2, ...smaller(o.src) }).canvasesAtTimestamps(wanted), last: null });
    }
    const overlaysAt = async (time) => {
      const shown = [];
      for (const layer of layers) {
        if (!isOn(layer.o, time)) continue;
        if (layer.picture) {
          const { image, w, h } = layer.picture;
          shown.push({ ...layer.o, el: image, w, h, stamp: 0 });
          continue;
        }
        const { value } = await layer.frames.next();
        layer.last = value || layer.last;
        if (layer.last) shown.push({ ...layer.o, el: layer.last.canvas, w: layer.last.canvas.width, h: layer.last.canvas.height, stamp: `x${time}` });
      }
      return shown;
    };
    let n = 0;
    let rested = performance.now();
    for (const [i, clip] of clips.entries()) {
      const start = startOf(clips, i);
      const end = start + lengthOf(clip);
      const times = [];
      while (n < frames && (n / FPS < end - 1e-6 || i === clips.length - 1)) { if (!only || wantedOnly.has(n)) times.push(n / FPS); n++; }
      if (!times.length) continue;
      const source = sources.get(clip.src);
      const info = (time, el, w, h) => ({
        el, w, h,
        zoom: clip.kind === 'image' && !clip.still ? 1 + 0.08 * ((time - start) / lengthOf(clip)) : 1,
        clip,
        index: i,
        previous: clips[i - 1]?.id,
        stamp: clip.kind === 'image' ? 0 : `x${time}`,
        elapsed: time - start,
        left: end - time,
        first: i === 0,
        last: i === clips.length - 1,
      });
      const write = async (time, media) => {
        paint(media, time, await overlaysAt(time));
        await video.add(only ? made / FPS : time, 1 / FPS); made++;
        await addSoundUntil(time + 1);
        onProgress(made / count);
        if (performance.now() - rested > BREATH) { await breathe(); rested = performance.now(); }
      };
      if (clip.kind === 'image') {
        for (const time of times) {
          if (cancelled()) return null;
          await write(time, info(time, source.image, source.w, source.h));
        }
        continue;
      }
      const { sink, first } = sinks.get(clip.src);
      const wanted = times.map((time) => Math.max(first, Math.min(clip.out - 0.001, clip.in + (time - start) * clip.speed)));
      let k = 0;
      let last = null;
      for await (const frame of sink.canvasesAtTimestamps(wanted)) {
        if (cancelled()) return null;
        last = frame || last;
        if (last) await write(times[k], info(times[k], last.canvas, last.canvas.width, last.canvas.height));
        k++;
      }
    }
    await addSoundUntil(Infinity);
    await output.finalize();
    output = null;
    if (!disk) return new Blob([target.buffer], { type: 'video/mp4' });
    const file = await disk.done();
    kept = true;
    return file.slice(0, file.size, 'video/mp4');
  } finally {
    for (const layer of layers) await layer.frames?.return().catch(() => {});
    if (output && output.state !== 'finalized') await output.cancel().catch(() => {});
    for (const input of inputs.values()) input.dispose();
    if (disk && !kept) { await disk.stream.abort().catch(() => {}); await disk.drop(); }
  }
}
