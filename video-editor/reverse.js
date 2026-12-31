import { pacer } from './breath.js';
// Makes a new video file that plays a part of another one backwards, with its sound backwards too when that is asked for.
const FPS = 30;
const LONGEST_SIDE = 1920;

// The sound of a part, backwards, and the way it can be written; null when there is none.
async function backSound(mb, input, from, to) {
  const track = await input.getPrimaryAudioTrack();
  if (!track || !await track.canDecode()) return null;
  let made = null;
  let channels = 1;
  for await (const { buffer, timestamp } of new mb.AudioBufferSink(track).buffers(Math.max(0, from), to)) {
    channels = Math.min(2, buffer.numberOfChannels);
    made ??= new AudioBuffer({ numberOfChannels: channels, sampleRate: buffer.sampleRate, length: Math.max(1, Math.round((to - from) * buffer.sampleRate)) });
    const at = Math.round((timestamp - from) * buffer.sampleRate);
    for (let c = 0; c < channels; c++) {
      const data = buffer.getChannelData(c);
      const cut = Math.max(0, -at);
      const piece = data.subarray(cut, Math.min(data.length, cut + made.length - Math.max(0, at)));
      if (piece.length && Math.max(0, at) < made.length) made.copyToChannel(piece, c, Math.max(0, at));
    }
  }
  if (!made) return null;
  for (let c = 0; c < channels; c++) made.getChannelData(c).reverse();
  const kind = { numberOfChannels: channels, sampleRate: made.sampleRate, bitrate: 160e3 };
  const codec = await mb.canEncodeAudio('aac', kind) ? 'aac' : await mb.canEncodeAudio('opus', kind) ? 'opus' : '';
  return codec ? { buffer: made, codec } : null;
}

export async function reverseVideo(file, from, to, { onProgress, cancelled = () => false, sound = false }) {
  if (!('VideoEncoder' in window) || !('VideoDecoder' in window)) throw new Error('Hindi kaya ng browser na ito ang pabaliktad. Subukan ang Chrome.');
  const mb = await import('./vendor/mediabunny.js');
  const input = new mb.Input({ formats: mb.ALL_FORMATS, source: new mb.BlobSource(new Blob([file])) });
  let output = null;
  try {
    const track = await input.getPrimaryVideoTrack();
    if (!track || !await track.canDecode()) throw new Error('Hindi mabasa ng browser ang video na ito para baliktarin.');
    const first = await track.getFirstTimestamp();
    const { displayWidth: w, displayHeight: h } = track;
    const scale = Math.min(1, LONGEST_SIDE / Math.max(w, h));
    const [width, height] = [w, h].map((n) => Math.max(2, Math.round((n * scale) / 2) * 2));
    const bitrate = Math.min(16e6, Math.max(3e6, width * height * 6));
    if (!await mb.canEncodeVideo('avc', { width, height, bitrate })) throw new Error('Hindi kaya ng browser na ito ang pabaliktad. Subukan ang Chrome.');
    const canvas = Object.assign(document.createElement('canvas'), { width, height });
    const ctx = canvas.getContext('2d');
    const target = new mb.BufferTarget();
    output = new mb.Output({ format: new mb.Mp4OutputFormat({ fastStart: 'in-memory' }), target });
    const video = new mb.CanvasSource(canvas, { codec: 'avc', bitrate });
    output.addVideoTrack(video, { frameRate: FPS });
    const back = sound ? await backSound(mb, input, first + from, first + to).catch((error) => { console.warn('reverse sound', error); return null; }) : null; // a picture without sound is better than nothing
    let audio = null;
    if (back) { audio = new mb.AudioBufferSource({ codec: back.codec, bitrate: 160e3 }); output.addAudioTrack(audio); }
    await output.start();
    if (audio) { await audio.add(back.buffer); audio.close(); }

    const total = Math.max(1, Math.round((to - from) * FPS));
    // Files are read forwards, so a short piece is held in memory and written from its end.
    const piece = Math.max(4, Math.min(20, Math.floor(40e6 / (width * height))));
    const sink = new mb.CanvasSink(track, { width, height, fit: 'fill', poolSize: 0 });
    let written = 0;
    const rest = pacer();
    for (let end = total; end > 0; end -= piece) {
      const start = Math.max(0, end - piece);
      const times = Array.from({ length: end - start }, (_, i) => Math.max(first, Math.min(to - 0.001, from + (start + i) / FPS)));
      const frames = [];
      for await (const frame of sink.canvasesAtTimestamps(times)) {
        if (cancelled()) return null;
        frames.push(frame || frames.at(-1));
      }
      for (const frame of frames.reverse()) {
        if (frame) ctx.drawImage(frame.canvas, 0, 0, width, height);
        await video.add(written / FPS, 1 / FPS);
        written++;
        await rest();
      }
      onProgress(written / total);
    }
    await output.finalize();
    output = null;
    return new File([target.buffer], 'baligtad.mp4', { type: 'video/mp4' });
  } finally {
    if (output && output.state !== 'finalized') await output.cancel().catch(() => {});
    input.dispose();
  }
}
