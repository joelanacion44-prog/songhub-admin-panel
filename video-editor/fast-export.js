import { duckPoints, lengthOf, startOf, totalOf } from './timeline.js';
import { stretch } from './stretch.js';

const RATE = 48000;
const FPS = 30;
const MAX_SOURCE_SECONDS = 20 * 60; // decoded sound is kept in memory

export class Unsupported extends Error {}

async function renderSound({ clips, sources, voice, music, sounds, levels, talk }) {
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
  for (const [i, clip] of clips.entries()) {
    if (clip.kind === 'image' || clip.volume === 0 || levels.volume === 0) continue;
    if (!decoded.has(clip.src)) {
      const bytes = await sources.get(clip.src).file.arrayBuffer();
      decoded.set(clip.src, await context.decodeAudioData(bytes).catch(() => null)); // null: no sound
    }
    const buffer = decoded.get(clip.src);
    if (!buffer) continue;
    const output = gain(clip.volume, channel);
    if (clip.speed === 1) {
      play(buffer, output).start(startOf(clips, i), clip.in, clip.out - clip.in);
      continue;
    }
    const parts = Array.from({ length: buffer.numberOfChannels }, (_, c) => buffer.getChannelData(c)
      .subarray(Math.round(clip.in * RATE), Math.round(clip.out * RATE)));
    if (!parts[0].length) continue;
    const changed = stretch(parts, clip.speed, RATE);
    const piece = context.createBuffer(changed.length, changed[0].length, RATE);
    changed.forEach((data, c) => piece.copyToChannel(data, c));
    play(piece, output).start(startOf(clips, i));
  }
  if (voice && voice.start < total) play(voice.buffer, gain(levels.voiceVolume, limiter)).start(voice.start);
  const effects = gain(levels.sfxVolume, limiter);
  for (const { buffer, start, volume } of sounds) if (start < total) play(buffer, gain(volume, effects)).start(start);
  if (music) {
    const duck = gain(1, gain(levels.musicVolume, limiter));
    for (const [time, value] of duckPoints(talk, 0)) duck.gain.linearRampToValueAtTime(value, Math.max(0, time));
    const fade = gain(1, duck);
    fade.gain.setValueAtTime(1, Math.max(0, total - 1.5));
    fade.gain.linearRampToValueAtTime(0, total);
    const node = play(music.buffer, fade);
    node.loop = true;
    node.start();
  }
  return context.startRendering();
}

// Renders the timeline as fast as the device allows and returns an MP4 blob, or null when cancelled.
// Throws Unsupported when this browser or one of the files needs the real-time export instead.
export async function fastExport({ clips, sources, voice, music, sounds, levels, talk, canvas, paint, bitrate, onProgress, cancelled }) {
  if (!('VideoEncoder' in window) || !('VideoDecoder' in window)) throw new Unsupported('WebCodecs');
  const mb = await import('./vendor/mediabunny.js');
  const used = [...new Set(clips.map((c) => c.src))].map((id) => [id, sources.get(id)]);
  const seconds = used.reduce((n, [, s]) => n + (s.kind === 'video' ? s.duration : 0), 0);
  if (seconds > MAX_SOURCE_SECONDS) throw new Unsupported('too long');
  const { width, height } = canvas;
  if (!await mb.canEncodeVideo('avc', { width, height, bitrate })) throw new Unsupported('H.264');
  const sound = { numberOfChannels: 2, sampleRate: RATE, bitrate: 192000 };
  const audioCodec = await mb.canEncodeAudio('aac', sound) ? 'aac' : 'opus';
  if (audioCodec === 'opus' && !await mb.canEncodeAudio('opus', sound)) throw new Unsupported('audio');

  const inputs = [];
  let output = null;
  try {
    const sinks = new Map();
    for (const [id, source] of used) {
      if (source.kind === 'image') continue;
      const input = new mb.Input({ formats: mb.ALL_FORMATS, source: new mb.BlobSource(source.file) });
      inputs.push(input);
      const track = await input.getPrimaryVideoTrack().catch(() => null);
      if (!track || !await track.canDecode()) throw new Unsupported('source codec');
      sinks.set(id, { sink: new mb.CanvasSink(track, { poolSize: 2 }), first: await track.getFirstTimestamp() });
    }
    const audio = await renderSound({ clips, sources, voice, music, sounds, levels, talk });
    if (cancelled()) return null;

    const target = new mb.BufferTarget();
    output = new mb.Output({ format: new mb.Mp4OutputFormat({ fastStart: 'in-memory' }), target });
    const video = new mb.CanvasSource(canvas, { codec: 'avc', bitrate });
    const track = new mb.AudioBufferSource({ codec: audioCodec, bitrate: sound.bitrate });
    output.addVideoTrack(video, { frameRate: FPS });
    output.addAudioTrack(track);
    await output.start();

    // Video and sound are added in step, so the file never has to hold back one of them.
    let heard = 0;
    const addSoundUntil = async (time) => {
      while (heard < audio.length && heard < time * RATE) {
        const size = Math.min(RATE, audio.length - heard);
        const piece = new AudioBuffer({ numberOfChannels: 2, length: size, sampleRate: RATE });
        for (let c = 0; c < 2; c++) piece.copyToChannel(audio.getChannelData(c).subarray(heard, heard + size), c);
        await track.add(piece);
        heard += size;
      }
    };

    const frames = Math.max(1, Math.round(totalOf(clips) * FPS));
    let n = 0;
    for (const [i, clip] of clips.entries()) {
      const start = startOf(clips, i);
      const end = start + lengthOf(clip);
      const times = [];
      while (n < frames && (n / FPS < end - 1e-6 || i === clips.length - 1)) times.push(n++ / FPS);
      const source = sources.get(clip.src);
      const info = (time, el, w, h) => ({
        el, w, h,
        zoom: clip.kind === 'image' ? 1 + 0.08 * ((time - start) / lengthOf(clip)) : 1,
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
        paint(media, time);
        await video.add(time, 1 / FPS);
        await addSoundUntil(time + 1);
        onProgress((time * FPS + 1) / frames);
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
    return new Blob([target.buffer], { type: 'video/mp4' });
  } finally {
    if (output && output.state !== 'finalized') await output.cancel().catch(() => {});
    for (const input of inputs) input.dispose();
  }
}
