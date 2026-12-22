// Makes a new video file that plays a part of another one backwards, without sound.
const FPS = 30;
const LONGEST_SIDE = 1920;

export async function reverseVideo(file, from, to, { onProgress, cancelled = () => false }) {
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
    await output.start();

    const total = Math.max(1, Math.round((to - from) * FPS));
    // Files are read forwards, so a short piece is held in memory and written from its end.
    const piece = Math.max(4, Math.min(20, Math.floor(40e6 / (width * height))));
    const sink = new mb.CanvasSink(track, { width, height, fit: 'fill', poolSize: 0 });
    let written = 0;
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
