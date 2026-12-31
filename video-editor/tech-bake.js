import { pacer } from './breath.js';
// Reads the pictures of a part of a video one by one, lets something be done with each, and writes them as a new video with the same sound.
const FPS = 30;
export const even = (n) => Math.max(2, Math.round(n / 2) * 2);
export const surface = (width, height, options) => Object.assign(document.createElement('canvas'), { width, height }).getContext('2d', options);
const load = () => import('./vendor/mediabunny.js');

// A video or a picture as something that gives its pictures: { width, height, rate, at(times): async generator of canvases or images, sound(), close() }
export async function openPart({ file, image, kind }, from, to, longest = 1280) {
  if (kind === 'image') {
    const scale = Math.min(1, longest / Math.max(image.naturalWidth, image.naturalHeight));
    const [width, height] = [even(image.naturalWidth * scale), even(image.naturalHeight * scale)];
    const still = surface(width, height); still.drawImage(image, 0, 0, width, height);
    return { width, height, rate: FPS, still: true, async* at(times) { for (let i = 0; i < times.length; i++) yield still.canvas; }, sound: async () => null, close() {} };
  }
  if (!('VideoDecoder' in window)) throw new Error('Hindi kaya ng browser na ito. Gamitin ang bagong Chrome, Brave o Edge.');
  const mb = await load();
  const input = new mb.Input({ formats: mb.ALL_FORMATS, source: new mb.BlobSource(new Blob([file])) });
  const track = await input.getPrimaryVideoTrack();
  if (!track || !await track.canDecode()) { input.dispose(); throw new Error('Hindi mabasa ng browser ang video na ito.'); }
  const first = await track.getFirstTimestamp();
  const { displayWidth: w, displayHeight: h } = track;
  const scale = Math.min(1, longest / Math.max(w, h));
  const [width, height] = [even(w * scale), even(h * scale)];
  const { averagePacketRate } = await track.computePacketStats(80);
  const sink = new mb.CanvasSink(track, { width, height, fit: 'fill', poolSize: 0 });
  return {
    width, height, rate: Math.min(60, Math.max(8, averagePacketRate || FPS)),
    async* at(times) {
      let last = null;
      for await (const frame of sink.canvasesAtTimestamps(times.map((t) => Math.max(first, Math.min(first + to - 0.002, first + from + t))))) { last = frame?.canvas || last; yield last; }
    },
    async sound() { // the sound of this part, as it is
      const heard = await input.getPrimaryAudioTrack();
      if (!heard || !await heard.canDecode()) return null;
      let made = null;
      for await (const { buffer, timestamp } of new mb.AudioBufferSink(heard).buffers(Math.max(0, first + from), first + to)) {
        const channels = Math.min(2, buffer.numberOfChannels);
        made ??= new AudioBuffer({ numberOfChannels: channels, sampleRate: buffer.sampleRate, length: Math.max(1, Math.round((to - from) * buffer.sampleRate)) });
        const at = Math.round((timestamp - first - from) * buffer.sampleRate);
        for (let c = 0; c < made.numberOfChannels; c++) {
          const piece = buffer.getChannelData(Math.min(c, channels - 1)).subarray(Math.max(0, -at), Math.max(0, made.length - at));
          if (piece.length && Math.max(0, at) < made.length) made.copyToChannel(piece.subarray(0, made.length - Math.max(0, at)), c, Math.max(0, at));
        }
      }
      return made;
    },
    close() { input.dispose(); },
  };
}

// paint(ctx, i, time) draws picture i; it may be slow. Returns a file, or null when stopped() says so.
export async function writeVideo({ width, height, seconds, name, sound = null, rate = 0 }, paint, onPart, stopped) {
  if (!('VideoEncoder' in window)) throw new Error('Hindi kaya ng browser na ito. Gamitin ang bagong Chrome, Brave o Edge.');
  const mb = await load();
  const bitrate = rate || Math.min(18e6, Math.max(4e6, width * height * 7));
  if (!await mb.canEncodeVideo('avc', { width, height, bitrate })) throw new Error('Hindi kaya ng device na ito ang ganito kalaking video.');
  const ctx = surface(width, height);
  const target = new mb.BufferTarget();
  const output = new mb.Output({ format: new mb.Mp4OutputFormat({ fastStart: 'in-memory' }), target });
  const video = new mb.CanvasSource(ctx.canvas, { codec: 'avc', bitrate });
  output.addVideoTrack(video, { frameRate: FPS });
  let audio = null;
  if (sound) {
    const kind = { numberOfChannels: sound.numberOfChannels, sampleRate: sound.sampleRate, bitrate: 160e3 };
    const codec = await mb.canEncodeAudio('aac', kind) ? 'aac' : await mb.canEncodeAudio('opus', kind) ? 'opus' : '';
    if (codec) { audio = new mb.AudioBufferSource({ codec, bitrate: 160e3 }); output.addAudioTrack(audio); }
  }
  await output.start();
  try {
    if (audio) { await audio.add(sound); audio.close(); }
    const total = Math.max(1, Math.round(seconds * FPS));
    const rest = pacer(); let told = 0;
    for (let i = 0; i < total; i++) {
      if (stopped()) { await output.cancel(); return null; }
      await paint(ctx, i, i / FPS);
      await video.add(i / FPS, 1 / FPS);
      if (performance.now() - told > 120) { onPart(i / total); told = performance.now(); }
      await rest();
    }
    await output.finalize();
  } finally { if (!['finalized', 'canceled'].includes(output.state)) await output.cancel().catch(() => {}); }
  return new File([target.buffer], `${name}.mp4`, { type: 'video/mp4' });
}
// Every picture of a part goes through change(ctx, picture, i, time, part); the length and the sound stay the same.
export async function remake(source, from, to, { name, longest, size = (w, h) => [w, h], prepare = async () => {} }, change, onPart, stopped) {
  const part = await openPart(source, from, to, longest);
  try {
    const seconds = to - from;
    const [width, height] = size(part.width, part.height);
    await prepare(part, width, height);
    const sound = await part.sound().catch((error) => { console.warn('sound', error); return null; });
    const frames = part.at(Array.from({ length: Math.max(1, Math.round(seconds * FPS)) }, (_, i) => i / FPS));
    return await writeVideo({ width, height, seconds, name, sound }, async (ctx, i, time) => { const { value } = await frames.next(); if (value) await change(ctx, value, i, time, part); }, onPart, stopped);
  } finally { part.close(); }
}
