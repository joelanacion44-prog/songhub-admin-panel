// The shape of a sound, for the timeline.
const A_SECOND = 40; // values kept for a second

export function peaksOf(samples, rate) {
  const step = rate / A_SECOND;
  const out = new Float32Array(Math.ceil(samples.length / step));
  let top = 0.02;
  for (let i = 0; i < out.length; i++) {
    const to = Math.min(samples.length, Math.round((i + 1) * step));
    let most = 0;
    for (let j = Math.round(i * step); j < to; j += 3) { const v = Math.abs(samples[j]); if (v > most) most = v; }
    out[i] = most;
    if (most > top) top = most;
  }
  for (let i = 0; i < out.length; i++) out[i] /= top;
  return out;
}
// Draws seconds from..to of it as bars. width in pixels of the page.
export function wave(peaks, from, to, width, height, color) {
  const canvas = Object.assign(document.createElement('canvas'), { width: Math.max(1, Math.min(4000, Math.round(width))), height, className: 'wave' });
  canvas.setAttribute('aria-hidden', 'true');
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = color;
  const rate = ((to - from) * A_SECOND) / canvas.width;
  for (let x = 0; x < canvas.width; x += 3) {
    let most = 0;
    for (let i = Math.floor(from * A_SECOND + x * rate); i <= from * A_SECOND + (x + 3) * rate; i++) if (peaks[i] > most) most = peaks[i];
    const h = Math.max(1, most * height);
    ctx.fillRect(x, height - h, 2, h);
  }
  return canvas;
}
