// Effects that need more than one moment of a video: trails, light that stays, a picture whose rows come from different moments, colours that come one after
// the other, only what moves, and copies of a person along their way. And a picture with depth, where the camera goes around the person.
import { cutOut, loadPerson } from './cutout.js';
import { surface } from './tech-bake.js';

const { sin, cos, max, min, PI } = Math;
export const TIME_EFFECTS = {
  bakas: ['Bakas ng galaw', 'May naiiwang anino ang bawat galaw'],
  ilaw: ['Guhit ng ilaw', 'Nananatili ang liwanag, parang long exposure'],
  hiwaoras: ['Baluktot na oras', 'Bawat hanay ng larawan ay galing sa ibang sandali'],
  kulayoras: ['Kulay na nahuhuli', 'Pula, berde at asul na magkakasunod'],
  galawlang: ['Gumagalaw lang ang may kulay', 'Itim at puti ang lahat ng nakatigil'],
  kopya: ['Mga kopya ng sarili', 'Naiiwan ang kopya ng tao sa dinaanan niya'],
};
export async function readyTime(kind) { if (kind === 'kopya') await loadPerson(); }
export function timeEffect(kind, width, height, power = 0.6) {
  const past = []; const most = kind === 'hiwaoras' ? 26 : 9;
  const keepPast = (picture) => { const c = past.length >= most ? past.shift() : surface(width, height); c.globalCompositeOperation = 'copy'; c.drawImage(picture, 0, 0, width, height); past.push(c); };
  const stay = surface(width, height); const extra = surface(width, height);
  const small = surface(96, Math.max(8, Math.round((96 * height) / width)), { willReadFrequently: true }); let before = null; let heat = null;
  const mask = surface(small.canvas.width, small.canvas.height);
  const copies = [];
  return (ctx, picture, i, time) => {
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.filter = 'none';
    if (kind === 'bakas') {
      ctx.drawImage(picture, 0, 0, width, height); keepPast(picture);
      ctx.globalCompositeOperation = 'lighten';
      past.slice(0, -1).forEach((c, n) => { if ((past.length - 1 - n) % 2) return; ctx.globalAlpha = (0.2 + 0.55 * power) * ((n + 1) / past.length); ctx.drawImage(c.canvas, 0, 0); });
    } else if (kind === 'ilaw') {
      stay.globalCompositeOperation = 'source-over'; stay.globalAlpha = 1; stay.fillStyle = `rgba(0,0,0,${0.09 - 0.075 * power})`; stay.fillRect(0, 0, width, height);
      stay.globalCompositeOperation = 'lighten'; stay.drawImage(picture, 0, 0, width, height); ctx.drawImage(stay.canvas, 0, 0);
    } else if (kind === 'hiwaoras') {
      keepPast(picture); const n = max(2, Math.round(most * (0.35 + 0.65 * power))); const strip = height / (n * 3);
      for (let y = 0; y < n * 3; y++) { const back = (y / 3 / n) * (n - 1); const c = past[max(0, past.length - 1 - Math.round(back))]; ctx.drawImage(c.canvas, 0, y * strip, width, strip + 1, 0, y * strip, width, strip + 1); }
    } else if (kind === 'kulayoras') {
      keepPast(picture); const gap = 1 + Math.round(3 * power); ctx.fillStyle = '#000'; ctx.fillRect(0, 0, width, height);
      ['#ff0000', '#00ff00', '#0000ff'].forEach((colour, n) => { const c = past[max(0, past.length - 1 - n * gap)]; extra.globalCompositeOperation = 'copy'; extra.drawImage(c.canvas, 0, 0); extra.globalCompositeOperation = 'multiply'; extra.fillStyle = colour; extra.fillRect(0, 0, width, height); ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(extra.canvas, 0, 0); });
    } else if (kind === 'galawlang') {
      const [w, h] = [small.canvas.width, small.canvas.height]; small.drawImage(picture, 0, 0, w, h); const now = small.getImageData(0, 0, w, h).data;
      heat ??= new Float32Array(w * h); const image = mask.createImageData(w, h);
      for (let k = 0; k < heat.length; k++) { const d = before ? Math.abs(now[k * 4] - before[k * 4]) + Math.abs(now[k * 4 + 1] - before[k * 4 + 1]) + Math.abs(now[k * 4 + 2] - before[k * 4 + 2]) : 0; heat[k] = max(heat[k] * 0.9, min(1, max(0, d - 14) / 34)); image.data[k * 4 + 3] = heat[k] * 255; }
      before = now; mask.putImageData(image, 0, 0);
      ctx.filter = `grayscale(1) brightness(${1 - 0.35 * power})`; ctx.drawImage(picture, 0, 0, width, height); ctx.filter = 'none';
      extra.globalCompositeOperation = 'copy'; extra.filter = `blur(${width / 70}px)`; extra.drawImage(mask.canvas, 0, 0, width, height); extra.filter = 'none'; extra.drawImage(extra.canvas, 0, 0); extra.globalCompositeOperation = 'source-in'; extra.drawImage(picture, 0, 0, width, height); extra.globalCompositeOperation = 'source-over';
      ctx.drawImage(extra.canvas, 0, 0);
    } else if (kind === 'kopya') {
      const person = cutOut({ clip: { id: 'tech-copy', cut: 'person' }, el: picture, w: width, h: height, stamp: time });
      ctx.drawImage(picture, 0, 0, width, height);
      copies.forEach((c, n) => { ctx.globalAlpha = (0.35 + 0.5 * power) * ((n + 1) / copies.length) ** 0.6; ctx.drawImage(c.canvas, 0, 0); }); ctx.globalAlpha = 1;
      ctx.drawImage(person, 0, 0, width, height);
      if (i % 12 === 0) { const c = copies.length > 5 ? copies.shift() : surface(width, height); c.globalCompositeOperation = 'copy'; c.drawImage(person, 0, 0, width, height); copies.push(c); }
    }
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  };
}

/* ---------- depth ---------- */

export const DEPTH_MOVES = { ikot: ['Ikot sa paligid', 'Umiikot ang kamera sa tao'], palapit: ['Palapit na may lalim', 'Mas mabilis lumapit ang tao kaysa sa likod'], vertigo: ['Vertigo', 'Lumalapit ang tao, lumalayo ang likod'], lutang: ['Lutang', 'Banayad na galaw, parang buhay na litrato'] };
export const readyDepth = loadPerson;
export function depthOf(kind, width, height, seconds, power = 0.6) {
  const back = surface(width, height); const soft = [8, 24, 64].map((n) => surface(max(2, Math.round(width / n)), max(2, Math.round(height / n))));
  const hole = surface(width, height); let still = null;
  return (ctx, picture, i, time, part) => {
    if (!(part.still && still)) {
      const person = cutOut({ clip: { id: 'tech-depth', cut: 'person' }, el: picture, w: width, h: height, stamp: time }); still = person;
      // What is behind the person: the place without them, filled from the sides inwards with ever coarser copies of itself.
      hole.globalCompositeOperation = 'copy'; hole.filter = `blur(${width / 90}px)`; hole.drawImage(person, 0, 0, width, height); hole.filter = 'none'; hole.globalCompositeOperation = 'source-over'; for (let n = 0; n < 5; n++) hole.drawImage(hole.canvas, 0, 0);
      back.globalCompositeOperation = 'copy'; back.drawImage(picture, 0, 0, width, height); back.globalCompositeOperation = 'destination-out'; back.drawImage(hole.canvas, 0, 0);
      for (const s of soft) { s.globalCompositeOperation = 'copy'; s.drawImage(back.canvas, 0, 0, s.canvas.width, s.canvas.height); s.globalCompositeOperation = 'source-over'; for (let n = 0; n < 7; n++) s.drawImage(s.canvas, 0, 0); }
      back.globalCompositeOperation = 'destination-over'; for (const s of soft) back.drawImage(s.canvas, 0, 0, width, height); back.fillStyle = '#222'; back.fillRect(0, 0, width, height); back.globalCompositeOperation = 'source-over';
    }
    const p = min(1, time / max(0.5, seconds)); const e = p * p * (3 - 2 * p); const k = 0.5 + power;
    const [x, y, near, far] = { ikot: [sin(p * PI * 2) * 0.05, cos(p * PI * 2) * 0.012, 1.05, 1.14], palapit: [0, -0.01 * e, 1 + 0.26 * e * k, 1.03 + 0.07 * e * k], vertigo: [0, 0, 1 + 0.2 * e * k, 1.34 - 0.27 * e], lutang: [sin(time * 1.1) * 0.018, sin(time * 0.8 + 1) * 0.012, 1.03 + 0.012 * sin(time * 0.6), 1.09] }[kind];
    const lay = (el, scale, dx, dy) => ctx.drawImage(el, width / 2 - (width * scale) / 2 + dx * width, height * 0.6 - height * scale * 0.6 + dy * height, width * scale, height * scale);
    ctx.globalAlpha = 1; ctx.filter = power > 0.75 ? `blur(${(width / 420) * power}px)` : 'none'; lay(back.canvas, far, -x * k * 0.75, -y * k * 0.75); ctx.filter = 'none';
    ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.42)'; ctx.shadowBlur = width / 26; ctx.shadowOffsetX = -x * width * 0.4; ctx.shadowOffsetY = height / 130; lay(still, near, x * k, y * k); ctx.restore();
  };
}
