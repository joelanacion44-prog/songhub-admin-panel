// Pictures that move with the sound of the video: the whole mix is measured, every thirtieth of a second, in low to high tones.
import { startOf, totalOf } from './timeline.js';

const RATE = 16000; const SIZE = 1024; export const BANDS = 32;
const { sin, cos, PI, max, min } = Math;
export const SOUND_LOOKS = { bars: 'Mga bar', salamin: 'Bar na may salamin', alon: 'Alon', bilog: 'Bilog na tumitibok', tuldok: 'Mga tuldok na sumasabog' };
export const SOUND_COLOURS = { neon: ['#23f0c7', '#7c5cff', '#ff4fa3'], ginto: ['#fff1b0', '#ffc93b', '#ff8a1f'], apoy: ['#ffe14a', '#ff7a1a', '#ff2a4a'], yelo: ['#e8fbff', '#6fd3ff', '#3f7dff'], puti: ['#ffffff', '#ffffff', '#ffffff'] };

// All that is heard, in one row of numbers: the clips, the music and the narrator.
export async function mixOf(ed) {
  const total = totalOf(ed.clips); const out = new Float32Array(Math.ceil(total * RATE));
  for (const [i, c] of ed.clips.entries()) {
    const mono = c.kind === 'video' && c.volume > 0 && await ed.monoOf(c.src); if (!mono) continue;
    const at = Math.round(startOf(ed.clips, i) * RATE); const long = Math.round(((c.out - c.in) / c.speed) * RATE);
    for (let n = 0; n < long && at + n < out.length; n++) out[at + n] += (mono[Math.floor(c.in * RATE + n * c.speed)] || 0) * min(1.5, c.volume);
  }
  const lay = (buffer, start, from, level, loop) => { const data = buffer.getChannelData(0); const step = buffer.sampleRate / RATE; const head = from * buffer.sampleRate; for (let n = Math.max(0, Math.round(start * RATE)); n < out.length; n++) { let k = head + (n - start * RATE) * step; if (k >= data.length) { if (!loop) break; k = head + ((k - head) % (data.length - head)); } out[n] += data[Math.floor(k)] * level; } };
  if (ed.music?.buffer) lay(ed.music.buffer, ed.song.start, ed.song.from, 0.5, true);
  if (ed.voice?.buffer) lay(ed.voice.buffer, ed.voice.start || 0, 0, 1, false);
  return out;
}
function fft(re, im) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) { let bit = n >> 1; for (; j & bit; bit >>= 1) j ^= bit; j ^= bit; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; } }
  for (let long = 2; long <= n; long <<= 1) { const a = (-2 * PI) / long; for (let i = 0; i < n; i += long) for (let k = 0; k < long / 2; k++) { const [c, s] = [cos(a * k), sin(a * k)]; const q = i + k + long / 2; const x = re[q] * c - im[q] * s; const y = re[q] * s + im[q] * c; re[q] = re[i + k] - x; im[q] = im[i + k] - y; re[i + k] += x; im[i + k] += y; } }
}
// How loud every tone is at a moment, 0 to 1. at(time) must be asked in order.
export function listener(samples) {
  const re = new Float32Array(SIZE); const im = new Float32Array(SIZE); const now = new Float32Array(BANDS); let top = 0.02;
  const edges = Array.from({ length: BANDS + 1 }, (_, i) => max(1, Math.round(((60 * (6800 / 60) ** (i / BANDS)) / RATE) * SIZE)));
  let slow = 0;
  return (time) => {
    const from = Math.round(time * RATE) - SIZE / 2;
    for (let i = 0; i < SIZE; i++) { re[i] = (samples[from + i] || 0) * (0.5 - 0.5 * cos((2 * PI * i) / SIZE)); im[i] = 0; }
    fft(re, im);
    let most = 0; const raw = now.map((_, b) => { let n = 0; for (let k = edges[b]; k < max(edges[b] + 1, edges[b + 1]); k++) n = max(n, Math.hypot(re[k], im[k])); n *= 0.5 + (1.6 * b) / BANDS; most = max(most, n); return n; });
    top = max(top * 0.995, most, 0.6); // quiet videos move as well as loud ones
    for (let b = 0; b < BANDS; b++) { const v = min(1, (raw[b] / top) ** 0.7); now[b] = v > now[b] ? now[b] + (v - now[b]) * 0.7 : now[b] * 0.86; }
    const bass = (now[0] + now[1] + now[2] + now[3] + now[4]) / 5; const hit = max(0, bass - slow); slow += (bass - slow) * 0.12;
    return { tones: now, bass, hit, wave: samples.subarray(max(0, from), max(0, from) + SIZE) };
  };
}
// Drawn on black; the video mixes it in as light. [width, height] of every look:
export const soundSize = (look) => (['bilog', 'tuldok'].includes(look) ? [720, 720] : [1080, 400]);
export function soundPainter(look, colours) {
  const [a, b, c] = SOUND_COLOURS[colours]; const bits = [];
  return (ctx, i, heard) => {
    const { width: w, height: h } = ctx.canvas; const { tones, bass, hit, wave } = heard;
    ctx.globalCompositeOperation = 'source-over'; ctx.shadowBlur = 0; ctx.globalAlpha = 1; ctx.fillStyle = '#000'; ctx.fillRect(0, 0, w, h); ctx.lineCap = ctx.lineJoin = 'round';
    const fill = (x0, y0, x1, y1) => { const g = ctx.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, a); g.addColorStop(0.5, b); g.addColorStop(1, c); return g; };
    if (look === 'bars' || look === 'salamin') {
      ctx.fillStyle = fill(0, 0, w, 0); ctx.shadowColor = b; ctx.shadowBlur = 24; const step = w / BANDS;
      tones.forEach((v, n) => { const high = max(10, v * h * (look === 'bars' ? 0.86 : 0.8)); const x = n * step + step * 0.17; ctx.beginPath(); ctx.roundRect(x, look === 'bars' ? h - 16 - high : h / 2 - high / 2, step * 0.66, high, step * 0.33); ctx.fill(); });
    } else if (look === 'alon') {
      ctx.strokeStyle = fill(0, 0, w, 0); ctx.shadowColor = b;
      for (const [width, blur, alpha, off] of [[9, 28, 1, 0], [5, 12, 0.6, 26], [4, 8, 0.4, -26]]) { ctx.lineWidth = width; ctx.shadowBlur = blur; ctx.globalAlpha = alpha; ctx.beginPath(); for (let n = 0; n <= 90; n++) { const p = n / 90; const k = Math.floor(p * (wave.length - 9)); let v = 0; for (let q = 0; q < 8; q++) v += wave[k + q] || 0; ctx.lineTo(p * w, h / 2 + max(-1, min(1, (v / 8) * 3.4)) * h * 0.42 * sin(p * PI) + sin(p * 9 + i * 0.12) * off * (0.25 + bass)); } ctx.stroke(); }
    } else if (look === 'bilog') {
      const r = w * (0.2 + hit * 0.09); ctx.translate(w / 2, h / 2); ctx.rotate(i * 0.006); ctx.strokeStyle = fill(-r, -r, r, r); ctx.shadowColor = b; ctx.shadowBlur = 26; ctx.lineWidth = 13;
      for (let n = 0; n < BANDS * 2; n++) { const v = tones[n < BANDS ? n : BANDS * 2 - 1 - n]; const q = (n / (BANDS * 2)) * PI * 2 - PI / 2; const far = r + 14 + v * w * 0.2; ctx.beginPath(); ctx.moveTo(cos(q) * (r + 12), sin(q) * (r + 12)); ctx.lineTo(cos(q) * far, sin(q) * far); ctx.stroke(); }
      ctx.lineWidth = 9 + bass * 16; ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.stroke(); ctx.setTransform(1, 0, 0, 1, 0, 0);
    } else {
      if (hit > 0.1 || i % 9 === 0) for (let n = 0; n < 12 + hit * 90; n++) { const q = ((i * 7 + n * 2.399) % 6.283); const go = 3 + ((n * 37) % 10) * 0.8 + bass * 6 + hit * 30; bits.push({ x: w / 2, y: h / 2, dx: cos(q) * go, dy: sin(q) * go, life: 1, size: 6 + ((n * 13) % 10), colour: [a, b, c][n % 3] }); }
      while (bits.length > 520) bits.shift();
      ctx.shadowBlur = 14; for (const p of bits) { p.x += p.dx; p.y += p.dy; p.dx *= 0.975; p.dy *= 0.975; p.life *= 0.965; ctx.globalAlpha = p.life; ctx.fillStyle = ctx.shadowColor = p.colour; ctx.beginPath(); ctx.arc(p.x, p.y, p.size * (0.5 + p.life + bass), 0, 7); ctx.fill(); }
      const g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w * (0.1 + bass * 0.16)); g.addColorStop(0, a); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.globalAlpha = 0.85; ctx.shadowBlur = 0; ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    }
    ctx.globalAlpha = 1; ctx.shadowBlur = 0;
  };
}
