// Puts the camera in a corner of the screen recording. It works here and not on the page, because the page stands still while the owner is in another tab.
let [screen, camera] = [null, null]; // the newest frames
let corner = 'right';
let ended = false;

async function follow(readable, keep) {
  const reader = readable.getReader();
  for (;;) {
    const { done, value } = await reader.read();
    if (done || ended) { value?.close(); return; }
    keep(value);
  }
}
const even = (n) => Math.max(2, Math.round(n / 2) * 2);

self.onmessage = ({ data }) => {
  if (data.corner) corner = data.corner;
  if (data.end) ended = true;
  if (!data.output) return;
  follow(data.screen, (frame) => { screen?.close(); screen = frame; }).then(() => { ended = true; }, () => { ended = true; });
  follow(data.camera, (frame) => { camera?.close(); camera = frame; }).catch(() => {}); // without it the screen goes on alone
  const writer = data.output.getWriter();
  let ctx = null;
  const started = performance.now();
  const timer = setInterval(() => {
    if (ended) {
      clearInterval(timer);
      screen?.close();
      camera?.close();
      writer.close().catch(() => {});
      return;
    }
    if (!screen || writer.desiredSize <= 0) return;
    if (!ctx) { // the size stays, also when the shared window changes: a recording has one size
      const times = Math.min(1, 1920 / Math.max(screen.displayWidth, screen.displayHeight));
      ctx = new OffscreenCanvas(even(screen.displayWidth * times), even(screen.displayHeight * times)).getContext('2d', { alpha: false });
    }
    const { width, height } = ctx.canvas;
    const fit = Math.min(width / screen.displayWidth, height / screen.displayHeight);
    const [w, h] = [screen.displayWidth * fit, screen.displayHeight * fit];
    if (w < width - 1 || h < height - 1) { ctx.fillStyle = '#000'; ctx.fillRect(0, 0, width, height); }
    ctx.drawImage(screen, (width - w) / 2, (height - h) / 2, w, h);
    if (camera && corner !== 'none') {
      const size = Math.min(width, height) * 0.27;
      const edge = Math.min(width, height) * 0.03;
      const [x, y] = [corner === 'left' ? edge : width - size - edge, height - size - edge];
      const side = Math.min(camera.displayWidth, camera.displayHeight);
      ctx.save();
      ctx.beginPath();
      ctx.arc(x + size / 2, y + size / 2, size / 2, 0, Math.PI * 2);
      ctx.fillStyle = '#fff';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(x + size / 2, y + size / 2, size / 2 - Math.max(3, size * 0.018), 0, Math.PI * 2);
      ctx.clip();
      ctx.drawImage(camera, (camera.displayWidth - side) / 2, (camera.displayHeight - side) / 2, side, side, x, y, size, size);
      ctx.restore();
    }
    const frame = new VideoFrame(ctx.canvas, { timestamp: Math.round((performance.now() - started) * 1000) });
    writer.write(frame).catch(() => { ended = true; });
  }, 1000 / 30);
};
