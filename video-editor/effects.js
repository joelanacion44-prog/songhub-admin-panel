import { drawers, MORE } from './effects-more.js';
import { drawers as drawNewest, NEWEST } from './effects-new.js';
import { drawPro, LOOKS_3D } from './pro-shader.js';

// A hundred and seven effects drawn over the finished footage, for one clip (its fx) or the whole video. Everything follows from the time, so the export is the same as the preview.
export const EXTRA = [
  ['snow', 'Niyebe'], ['rain', 'Ulan'], ['bokeh', 'Kumikinang na ilaw'], ['confetti', 'Confetti'], ['speed', 'Linya ng anime'],
  ['comic', 'Komiks'], ['pixel', 'Pixel'], ['mirror', 'Salamin'], ['kaleido', 'Kaleidoscope'], ['rec', 'REC camera'], ...MORE, ...NEWEST, ...LOOKS_3D,
];
export const isExtra = (name) => EXTRA.some(([id]) => id === name);

const chance = (a, b) => Math.abs(Math.sin(a * 12.9898 + b * 78.233) * 43758.5453) % 1;
const COLOURS = ['#ff7352', '#ffd968', '#6ddba6', '#8f93ff', '#ff8fc4', '#ffffff'];
let spare = null; // a copy of the picture
let small = null; // the picture in a few points
const sheet = (width, height, old) => {
  const ctx = old || document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  ctx.canvas.width = width; // also clears it
  ctx.canvas.height = height;
  return ctx;
};
function copyOf(ctx) {
  spare = sheet(ctx.canvas.width, ctx.canvas.height, spare);
  spare.drawImage(ctx.canvas, 0, 0);
  return spare.canvas;
}
function shrink(ctx, cell) {
  const { width, height } = ctx.canvas;
  small = sheet(Math.max(1, Math.round(width / cell)), Math.max(1, Math.round(height / cell)), small);
  small.drawImage(ctx.canvas, 0, 0, small.canvas.width, small.canvas.height);
  return small;
}

const DRAW = {
  snow(ctx, w, h, b, time) {
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 130; i++) {
      const near = chance(i, 1); // near flakes are larger and fall faster
      const y = ((chance(i, 2) + time * (0.05 + near * 0.13)) % 1.1) - 0.05;
      const x = chance(i, 3) + Math.sin(time * (0.5 + near) + i) * 0.03;
      ctx.globalAlpha = 0.45 + near * 0.5;
      ctx.beginPath();
      ctx.arc(x * w, y * h, b * (0.004 + near * 0.012), 0, 7);
      ctx.fill();
    }
  },
  rain(ctx, w, h, b, time) {
    ctx.fillStyle = 'rgba(12,28,56,.28)';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#dcecff';
    ctx.lineCap = 'round';
    for (let i = 0; i < 150; i++) {
      const near = chance(i, 5);
      const y = ((chance(i, 6) + time * (1.1 + near * 1.1)) % 1.25) - 0.15;
      const x = chance(i, 7) * 1.2 - y * 0.12;
      const long = 0.035 + near * 0.05;
      ctx.globalAlpha = 0.2 + near * 0.4;
      ctx.lineWidth = b * (0.0015 + near * 0.0025);
      ctx.beginPath();
      ctx.moveTo(x * w, y * h);
      ctx.lineTo(x * w - long * h * 0.12, (y + long) * h);
      ctx.stroke();
    }
  },
  bokeh(ctx, w, h, b, time) {
    ctx.globalCompositeOperation = 'screen';
    for (let i = 0; i < 22; i++) {
      const x = (chance(i, 8) + Math.sin(time * 0.35 + i) * 0.05) * w;
      const y = (((chance(i, 9) - time * 0.025 * (1 + chance(i, 10))) % 1.2 + 1.2) % 1.2 - 0.1) * h;
      const r = b * (0.03 + chance(i, 11) * 0.08);
      const glow = ctx.createRadialGradient(x, y, 0, x, y, r);
      const colour = ['255,190,110', '255,130,150', '150,190,255'][i % 3];
      glow.addColorStop(0, `rgba(${colour},.42)`);
      glow.addColorStop(0.82, `rgba(${colour},.5)`);
      glow.addColorStop(1, `rgba(${colour},0)`);
      ctx.globalAlpha = 0.45 + 0.4 * Math.sin(time * 1.3 + i * 2);
      ctx.fillStyle = glow;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
  },
  confetti(ctx, w, h, b, time) {
    for (let i = 0; i < 110; i++) {
      const y = ((chance(i, 12) + time * (0.16 + chance(i, 13) * 0.2)) % 1.15) - 0.07;
      const x = chance(i, 14) + Math.sin(time * 1.6 + i) * 0.03;
      const size = b * (0.022 + chance(i, 15) * 0.022);
      ctx.save();
      ctx.translate(x * w, y * h);
      ctx.rotate(time * (2 + chance(i, 16) * 3) + i);
      ctx.scale(1, Math.cos(time * 5 + i)); // turns over while it falls
      ctx.fillStyle = COLOURS[i % COLOURS.length];
      ctx.fillRect(-size / 2, -size / 3, size, size * 0.66);
      ctx.restore();
    }
  },
  speed(ctx, w, h, b, time) {
    const frame = Math.floor(time * 12);
    const far = Math.hypot(w, h) / 2;
    ctx.translate(w / 2, h / 2);
    for (let i = 0; i < 64; i++) {
      const angle = ((i + chance(frame, i)) / 64) * Math.PI * 2;
      const wide = 0.006 + 0.016 * chance(frame, i + 70);
      const [dx, dy] = [Math.cos(angle), Math.sin(angle)];
      const edge = Math.min(w / 2 / Math.max(0.001, Math.abs(dx)), h / 2 / Math.max(0.001, Math.abs(dy)));
      const from = edge * (0.58 + 0.3 * chance(frame, i + 140));
      ctx.fillStyle = i % 4 ? 'rgba(255,255,255,.88)' : 'rgba(10,8,14,.8)';
      ctx.beginPath();
      ctx.moveTo(dx * from, dy * from);
      ctx.lineTo(Math.cos(angle - wide) * far * 1.1, Math.sin(angle - wide) * far * 1.1);
      ctx.lineTo(Math.cos(angle + wide) * far * 1.1, Math.sin(angle + wide) * far * 1.1);
      ctx.fill();
    }
  },
  comic(ctx, w, h, b) {
    const cell = b / 64;
    const points = shrink(ctx, cell);
    const { data, width, height } = points.getImageData(0, 0, points.canvas.width, points.canvas.height);
    // Few, strong colours in blocks, with ink dots that grow where it is dark.
    const flat = new ImageData(width, height);
    ctx.beginPath();
    for (let i = 0; i < width * height; i++) {
      const [r, g, u] = [data[i * 4], data[i * 4 + 1], data[i * 4 + 2]];
      const grey = 0.3 * r + 0.59 * g + 0.11 * u;
      for (let k = 0; k < 3; k++) flat.data[i * 4 + k] = Math.round(Math.max(0, Math.min(255, (grey + (data[i * 4 + k] - grey) * 1.8) * 1.18 + 12)) / 51) * 51;
      flat.data[i * 4 + 3] = 255;
      const size = cell * 0.62 * Math.sqrt(Math.max(0, 1 - grey / 175));
      if (size < cell * 0.1) continue;
      const row = Math.floor(i / width);
      const x = ((i % width) + (row % 2 ? 1 : 0.5)) * (w / width);
      const y = (row + 0.5) * (h / height);
      ctx.moveTo(x + size, y);
      ctx.arc(x, y, size, 0, 7);
    }
    points.putImageData(flat, 0, 0);
    ctx.globalAlpha = 0.5;
    ctx.drawImage(points.canvas, 0, 0, w, h);
    ctx.globalAlpha = 0.72;
    ctx.fillStyle = '#160d24';
    ctx.fill();
  },
  pixel(ctx, w, h, b) {
    const points = shrink(ctx, b / 44);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(points.canvas, 0, 0, w, h);
  },
  mirror(ctx, w, h) {
    const picture = copyOf(ctx);
    // The middle half of the picture, once as it is and once turned around.
    ctx.drawImage(picture, w / 4, 0, w / 2, h, 0, 0, w / 2, h);
    ctx.translate(w, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(picture, w / 4, 0, w / 2, h, 0, 0, w / 2, h);
  },
  kaleido(ctx, w, h, b, time) {
    const picture = copyOf(ctx);
    const far = Math.hypot(w, h) / 2;
    const step = Math.PI / 5;
    ctx.translate(w / 2, h / 2);
    ctx.rotate(time * 0.15);
    for (let i = 0; i < 10; i++) {
      ctx.save();
      ctx.rotate(i * step);
      if (i % 2) { ctx.rotate(step); ctx.scale(1, -1); }
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(far * 1.1, -far * 0.006); // a little too wide, so no seam shows
      ctx.lineTo(Math.cos(step + 0.006) * far * 1.1, Math.sin(step + 0.006) * far * 1.1);
      ctx.clip();
      ctx.rotate(-time * 0.3);
      const scale = (far * 2.3) / b;
      ctx.scale(scale, scale);
      ctx.drawImage(picture, -w / 2, -h / 2);
      ctx.restore();
    }
  },
  rec(ctx, w, h, b, time) {
    const edge = b * 0.055;
    const long = b * 0.1;
    ctx.strokeStyle = ctx.fillStyle = '#ffffff';
    ctx.lineWidth = b * 0.007;
    ctx.beginPath();
    for (const [x, y, dx, dy] of [[edge, edge, 1, 1], [w - edge, edge, -1, 1], [edge, h - edge, 1, -1], [w - edge, h - edge, -1, -1]]) {
      ctx.moveTo(x + dx * long, y);
      ctx.lineTo(x, y);
      ctx.lineTo(x, y + dy * long);
    }
    ctx.stroke();
    ctx.font = `700 ${b * 0.045}px Archivo, sans-serif`;
    ctx.textBaseline = 'middle';
    ctx.shadowColor = 'rgba(0,0,0,.6)';
    ctx.shadowBlur = b * 0.01;
    const y = edge + b * 0.07;
    ctx.textAlign = 'left';
    ctx.fillText('REC', edge + b * 0.105, y);
    const two = (n) => String(Math.floor(n)).padStart(2, '0');
    ctx.fillText(`${two(time / 60)}:${two(time % 60)}:${two((time % 1) * 30)}`, edge + b * 0.04, h - edge - b * 0.05);
    if (time % 1 < 0.6) {
      ctx.fillStyle = '#ff2f3f';
      ctx.beginPath();
      ctx.arc(edge + b * 0.066, y, b * 0.02, 0, 7);
      ctx.fill();
    }
  },
};

Object.assign(DRAW, drawers({ chance, copyOf, shrink }), drawNewest({ chance, copyOf, shrink }));

export function drawExtra(ctx, name, time) {
  if (!isExtra(name)) return;
  const { width, height } = ctx.canvas;
  ctx.save();
  ctx.globalAlpha = 1;
  if (!drawPro(ctx, name, time)) DRAW[name]?.(ctx, width, height, Math.min(width, height), time);
  ctx.restore();
}
