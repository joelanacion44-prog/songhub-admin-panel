// Which thumbnail would people press? The AI looks at the choices as small as they are on a phone; without it the picture itself is measured.
const WIDE = 250; const TALL = 330; // one place on the sheet
const canvasOf = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
// How well a picture stands out when it is tiny: light against dark, colour, and not too full. Pure.
export function standsOut(data) {
  let sum = 0; let two = 0; let colour = 0; const n = data.length / 4;
  for (let i = 0; i < data.length; i += 4) { const y = data[i] * 0.3 + data[i + 1] * 0.59 + data[i + 2] * 0.11; sum += y; two += y * y; colour += Math.max(data[i], data[i + 1], data[i + 2]) - Math.min(data[i], data[i + 1], data[i + 2]); }
  const mean = sum / n; return Math.sqrt(Math.max(0, two / n - mean * mean)) + (colour / n) * 0.4 - Math.abs(mean - 105) * 0.2;
}
// blobs: the choices. ask(values): the AI that looks. Returns { best, scores, why, by } with the numbers from 0.
export async function pickCover(blobs, { ask, about = '', signal }) {
  const pictures = await Promise.all(blobs.map((b) => createImageBitmap(b))); const n = pictures.length;
  const sheet = canvasOf(n * WIDE, TALL + 34); const ctx = sheet.getContext('2d'); ctx.fillStyle = '#101010'; ctx.fillRect(0, 0, sheet.width, sheet.height); ctx.fillStyle = '#fff'; ctx.font = 'bold 26px sans-serif'; ctx.textAlign = 'center';
  const small = canvasOf(48, 48).getContext('2d', { willReadFrequently: true });
  const plain = pictures.map((p, i) => { const k = Math.min((WIDE - 10) / p.width, TALL / p.height); ctx.fillText(String(i + 1), (i + 0.5) * WIDE, 26); ctx.drawImage(p, (i + 0.5) * WIDE - (p.width * k) / 2, 34, p.width * k, p.height * k); small.drawImage(p, 0, 0, 48, 48); return standsOut(small.getImageData(0, 0, 48, 48).data); });
  pictures.forEach((p) => p.close());
  const top = (list) => list.reduce((a, v, i) => (v > list[a] ? i : a), 0);
  try {
    const { scores, why } = await ask({ ask: 'covers', image: sheet.toDataURL('image/jpeg', 0.86), count: n, about: about.slice(0, 1200) });
    const all = scores.map((s, i) => s + plain[i] / 1000); const best = top(all); // equal ones: the one that stands out more
    return { best, scores, why, by: 'AI' };
  } catch (error) { if (signal?.aborted) throw error; console.warn(error); return { best: top(plain), scores: [], why: '', by: 'sukat' }; }
}
