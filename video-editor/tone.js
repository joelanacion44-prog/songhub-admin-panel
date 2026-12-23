// Colour for the dark and the bright parts of a clip, a dark edge, and making two clips look alike.
export const TONES = [
  ['none', 'Wala'], ['teal', 'Teal at orange', '#00323c', '#ffd2a0'], ['gold', 'Gintong hapon', '#2e1400', '#ffe08a'], ['cold', 'Malamig na gabi', '#001a40', '#cfe4ff'],
  ['film', 'Pelikula', '#0c2018', '#fff0cf'], ['old', 'Lumang litrato', '#33211a', '#ffe9c4'], ['neon', 'Neon', '#2c0048', '#ffc2ee'], ['wood', 'Gubat', '#04240c', '#eaffc4'], ['rose', 'Rosas', '#30101e', '#ffdbe2'],
];
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
export const toned = (clip) => Boolean((clip.tone && clip.tone !== 'none') || clip.edge);
export function drawTone(ctx, clip) {
  const { width, height } = ctx.canvas;
  const found = TONES.find(([id]) => id === clip.tone);
  const power = (clip.tonePower ?? 60) / 100;
  ctx.save();
  if (found?.[2]) {
    // A dark colour that is added shows in the dark parts; a light one that is multiplied shows in the bright parts.
    ctx.globalCompositeOperation = 'screen';
    ctx.fillStyle = `rgb(${rgb(found[2]).map((v) => Math.round(v * power * 1.4))})`;
    ctx.fillRect(0, 0, width, height);
    ctx.globalCompositeOperation = 'multiply';
    ctx.fillStyle = `rgb(${rgb(found[3]).map((v) => Math.round(255 - (255 - v) * power * 1.2))})`;
    ctx.fillRect(0, 0, width, height);
    ctx.globalCompositeOperation = 'source-over';
  }
  if (clip.edge) {
    const shade = ctx.createRadialGradient(width / 2, height / 2, Math.min(width, height) * 0.35, width / 2, height / 2, Math.hypot(width, height) / 2);
    shade.addColorStop(0, 'rgba(0,0,0,0)');
    shade.addColorStop(1, `rgba(0,0,0,${clip.edge / 105})`);
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, width, height);
  }
  ctx.restore();
}

// What a picture looks like in four numbers.
export function lookOf({ data }) {
  let [n, sum, square, colour, warm] = [0, 0, 0, 0, 0];
  for (let i = 0; i < data.length; i += 4) {
    const [r, g, b] = [data[i], data[i + 1], data[i + 2]];
    const light = r * 0.3 + g * 0.59 + b * 0.11;
    n++; sum += light; square += light * light; colour += Math.max(r, g, b) - Math.min(r, g, b); warm += r - b;
  }
  return { light: sum / n, contrast: Math.sqrt(Math.max(0, square / n - (sum / n) ** 2)), color: colour / n, warm: warm / n };
}
// render(values) gives the pixels of the clip with these settings. Tries, looks and tries again; keeps the closest.
export function matchTo(goal, render, start) {
  const clamp = (v, a, b) => Math.round(Math.min(b, Math.max(a, v)));
  const off = (l) => Math.abs(l.light - goal.light) + Math.abs(l.contrast - goal.contrast) + Math.abs(l.color - goal.color) * 0.7 + Math.abs(l.warm - goal.warm) * 0.7;
  let now = { ...start };
  let best = null;
  for (let i = 0; i < 9; i++) {
    const seen = lookOf(render(now));
    const far = off(seen);
    if (!best || far < best.far) best = { far, values: now };
    const by = (a, b) => Math.min(1.5, Math.max(0.66, (a + 4) / (b + 4))) ** 0.7;
    now = { light: clamp(now.light * by(goal.light, seen.light), 50, 150), contrast: clamp(now.contrast * by(goal.contrast, seen.contrast), 50, 150), color: clamp(now.color * by(goal.color, seen.color), 20, 200), warm: clamp(now.warm + (goal.warm - seen.warm) * 0.5, -100, 100) };
  }
  return best.values;
}
