// "Cinematic 2.5D": the drawn scenes in the light of a film. One warm sun from the side, cool shade on the other, light through the window with dust in it,
// a soft glow, far and near a little out of focus, and a camera that never stands quite still.
import { drawStage } from './stage.js';

const INSIDE = new Set(['home', 'kitchen', 'school', 'office', 'hospital']);
const canvases = {};
const sheet = (name, w, h) => { const c = (canvases[name] ??= document.createElement('canvas')); if (c.width !== w || c.height !== h) Object.assign(c, { width: w, height: h }); return c; };
const soft = (p) => p * p * (3 - 2 * p);
const chance = (i) => { const v = Math.sin(i * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };

export function drawCine(ctx, w, h, t, part, plan) {
  const seconds = part > 0.001 ? t / part : 6;
  const flat = sheet('flat', w, h);
  const one = flat.getContext('2d');
  one.setTransform(1, 0, 0, 1, 0, 0);
  one.clearRect(0, 0, w, h);
  drawStage(one, w, h, t, seconds, plan);
  const n = plan.n || 0;
  const night = plan.time === 'night';
  const inside = INSIDE.has(plan.at);
  const side = n % 2 ? -1 : 1; // the sun stays on one side for a whole scene
  // Closer on most scenes, back on every third, always moving.
  const p = soft(Math.min(1, part * 1.15));
  const zoom = n % 3 === 1 ? 1.13 - 0.09 * p : 1.03 + 0.1 * p;
  const drift = Math.sin(t * 0.45 + n) * w * 0.006;
  ctx.save();
  ctx.translate(w / 2 + drift + side * w * 0.012 * (part - 0.5), h / 2 + Math.cos(t * 0.38 + n) * h * 0.003);
  ctx.scale(zoom, zoom);
  ctx.translate(-w / 2, -h / 2);
  ctx.drawImage(flat, 0, 0);
  ctx.restore();
  // What is far above and near below is softer than the middle.
  const small = sheet('small', Math.round(w / 6), Math.round(h / 6));
  const two = small.getContext('2d');
  two.globalCompositeOperation = 'source-over';
  two.imageSmoothingQuality = 'high';
  two.drawImage(ctx.canvas, 0, 0, small.width, small.height);
  const glow = sheet('glow', small.width, small.height);
  const three = glow.getContext('2d');
  three.globalCompositeOperation = 'source-over';
  three.clearRect(0, 0, glow.width, glow.height);
  three.drawImage(small, 0, 0);
  three.globalCompositeOperation = 'destination-in';
  const band = three.createLinearGradient(0, 0, 0, glow.height);
  band.addColorStop(0, 'rgba(0,0,0,.8)'); band.addColorStop(0.24, 'rgba(0,0,0,0)'); band.addColorStop(0.88, 'rgba(0,0,0,0)'); band.addColorStop(1, 'rgba(0,0,0,.75)');
  three.fillStyle = band;
  three.fillRect(0, 0, glow.width, glow.height);
  ctx.save();
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(glow, 0, 0, w, h);
  ctx.globalCompositeOperation = 'screen'; ctx.globalAlpha = night ? 0.1 : 0.13;
  ctx.drawImage(small, 0, 0, w, h);
  ctx.restore();
  const paint = (mode, style, alpha = 1) => { ctx.save(); ctx.globalCompositeOperation = mode; ctx.globalAlpha = alpha; ctx.fillStyle = style; ctx.fillRect(0, 0, w, h); ctx.restore(); };
  const from = side > 0 ? 0 : w;
  const light = ctx.createLinearGradient(from, 0, w - from, h * 0.8);
  if (night) { light.addColorStop(0, '#8fa8ff'); light.addColorStop(0.5, '#6b6f9c'); light.addColorStop(1, '#1d1b46'); } else { light.addColorStop(0, '#ffd9a0'); light.addColorStop(0.5, '#a59a96'); light.addColorStop(1, '#4b5b8c'); }
  paint('soft-light', light, 0.62);
  // Shafts of light: from the window inside, from the sun outside by day.
  if (!night) {
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    for (let i = 0; i < 3; i++) {
      const x = from + side * w * (0.02 + i * 0.24);
      const wide = w * (0.1 + 0.03 * i);
      const beam = ctx.createLinearGradient(x, 0, x + side * w * 0.5, h * 0.85);
      const a = (inside ? 0.2 : 0.1) * (0.8 + 0.2 * Math.sin(t * 0.7 + i * 2));
      beam.addColorStop(0, `rgba(255,226,170,${a})`); beam.addColorStop(1, 'rgba(255,226,170,0)');
      ctx.fillStyle = beam;
      ctx.beginPath(); ctx.moveTo(x, -10); ctx.lineTo(x + side * wide, -10); ctx.lineTo(x + side * (w * 0.55 + wide * 1.7), h * 0.9); ctx.lineTo(x + side * w * 0.55, h * 0.9); ctx.fill();
    }
    ctx.restore();
  }
  // Dust in the light, or fireflies at night outside.
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  for (let i = 0; i < 34; i++) {
    const depth = 0.4 + chance(i) * 0.9;
    const x = (((chance(i + 50) * w * 1.1 + t * 9 * depth * side + Math.sin(t * 0.6 + i) * 14) % (w * 1.1)) + w * 1.1) % (w * 1.1) - w * 0.05;
    const y = (((chance(i + 99) * h - t * 11 * depth) % h) + h) % h;
    ctx.globalAlpha = (0.16 + 0.34 * chance(i + 7)) * (0.55 + 0.45 * Math.sin(t * 1.4 + i * 1.7));
    ctx.fillStyle = night ? '#ffe98a' : '#fff1cf';
    ctx.beginPath(); ctx.arc(x, y, Math.min(w, h) * 0.0032 * depth * (night ? 1.3 : 1), 0, 7); ctx.fill();
  }
  ctx.restore();
  const dark = ctx.createRadialGradient(w / 2, h * 0.46, Math.min(w, h) * 0.42, w / 2, h * 0.5, Math.hypot(w, h) * 0.6);
  dark.addColorStop(0, 'rgba(12,8,34,0)'); dark.addColorStop(1, 'rgba(12,8,34,.6)');
  paint('source-over', dark);
}
