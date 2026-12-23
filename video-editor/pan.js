// A still picture as a film: the camera moves through it, on this device and for free.
import { filmOf } from './toon.js';

// [zoom, x, y] at the start and at the end. x and y: -1 to 1, the part of the room that the zoom leaves.
const WIDE = [[[1.02, 0, 0], [1.2, 0, -0.3]], [[1.22, 0, 0.2], [1.04, 0, 0]], [[1.16, -0.9, 0], [1.16, 0.9, -0.1]], [[1.16, 0.9, 0], [1.16, -0.9, 0]]];
const NEAR = [[[1.5, -0.5, -0.5], [1.38, 0.35, -0.3]], [[1.36, 0.6, 0.4], [1.55, 0.1, -0.2]], [[1.45, 0, 0.8], [1.45, 0, -0.6]]];
const soft = (t) => t * t * (3 - 2 * t);
const dust = Array.from({ length: 16 }, (_, i) => ({ x: (i * 0.618) % 1, y: (i * 0.377) % 1, size: 1 + (i % 3), speed: 0.012 + (i % 5) * 0.005 }));

export function drawPan(ctx, width, height, time, seconds, picture, number, again) {
  const list = again ? NEAR : WIDE;
  const [from, to] = list[(again ? number + again : number) % list.length];
  const part = soft(Math.min(1, time / seconds));
  const [zoom, x, y] = from.map((v, i) => v + (to[i] - v) * part);
  const scale = Math.max(width / picture.width, height / picture.height) * zoom;
  const [w, h] = [picture.width * scale, picture.height * scale];
  const sway = [Math.sin(time * 0.9 + number) * width * 0.003, Math.cos(time * 0.7 + number) * height * 0.002]; // as if held by hand
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(picture, Math.min(0, Math.max(width - w, ((width - w) / 2) * (1 + x) + sway[0])), Math.min(0, Math.max(height - h, ((height - h) / 2) * (1 + y) + sway[1])), w, h);
  const shade = ctx.createRadialGradient(width / 2, height / 2, Math.min(width, height) * 0.45, width / 2, height / 2, Math.max(width, height) * 0.72);
  shade.addColorStop(0, 'rgba(0,0,0,0)');
  shade.addColorStop(1, 'rgba(0,0,0,.34)');
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, width, height);
  for (const d of dust) {
    const up = (((d.y - time * d.speed) % 1) + 1) % 1;
    ctx.globalAlpha = 0.28 * Math.sin(up * Math.PI);
    ctx.fillStyle = '#fff6dc';
    ctx.beginPath();
    ctx.arc((d.x + Math.sin(time * 0.4 + d.y * 9) * 0.02) * width, up * height, (d.size * width) / 720, 0, 7);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

// again: how many scenes before this one show the same picture.
export async function movingPicture(blob, shape, seconds, number, again, onFrame, stopped) {
  const picture = await createImageBitmap(blob).catch(() => { throw new Error('Hindi mabuksan ang larawan mula sa AI.'); });
  try {
    return await filmOf((ctx, width, height, time) => drawPan(ctx, width, height, time, seconds, picture, number, again), shape, seconds, onFrame, stopped);
  } finally {
    picture.close();
  }
}
