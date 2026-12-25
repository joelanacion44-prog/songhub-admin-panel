// Drawings on the video: lines of a pen that write themselves. A drawing is kept among the texts, with kind 'ink', so it is saved, cut, moved and exported like them.
// ink: [{ style, colour, wide, a, b, p }]: a and b are the seconds when a line begins and is ready, p its points from the middle, in tenths of a percent of the
// short side of the picture; n instead of p is a numbered step.
export const STYLES = [['pen', 'Marker'], ['neon', 'Neon'], ['chalk', 'Chalk'], ['light', 'Highlighter'], ['brush', 'Brush'], ['laser', 'Laser']];
export const SHAPES = [['free', 'Malaya'], ['arrow', 'Arrow'], ['line', 'Guhit'], ['circle', 'Bilog'], ['box', 'Kahon'], ['cross', 'Ekis'], ['check', 'Tsek'], ['wave', 'Alon'], ['step', 'Numero']];
export const isInk = (kind) => kind === 'ink';
const dice = (seed) => { const x = Math.sin(seed * 127.1) * 43758.5453; return x - Math.floor(x); };

// The points of a shape between two places, as lines. Nothing is quite straight, so that it looks drawn by hand.
export function shapeOf(kind, [x0, y0], [x1, y1]) {
  const [dx, dy] = [x1 - x0, y1 - y0]; const far = Math.hypot(dx, dy) || 1; const line = (a, b, bend = 0) => Array.from({ length: 17 }, (_, i) => { const t = i / 16; const s = Math.sin(t * Math.PI) * bend; const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [a[0] + (b[0] - a[0]) * t - (b[1] - a[1]) / l * s, a[1] + (b[1] - a[1]) * t + (b[0] - a[0]) / l * s]; });
  if (kind === 'arrow') { const body = line([x0, y0], [x1, y1], far * 0.13); const [px, py] = body[13]; const turn = Math.atan2(y1 - py, x1 - px); const head = Math.min(far * 0.32, 9 + far * 0.1); const tip = (a) => [x1 - Math.cos(turn + a) * head, y1 - Math.sin(turn + a) * head]; return [body, [...line(tip(0.55), [x1, y1], head * 0.05), ...line([x1, y1], tip(-0.55), head * 0.05)]]; }
  if (kind === 'line') return [line([x0, y0], [x1, y1], far * 0.012)];
  if (kind === 'circle') { const [cx, cy, rx, ry] = [(x0 + x1) / 2, (y0 + y1) / 2, Math.abs(dx) / 2, Math.abs(dy) / 2]; return [Array.from({ length: 49 }, (_, i) => { const a = -2 + (i / 48) * 6.75; const k = 1 + (i / 48 - 0.5) * 0.07; return [cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]; })]; }
  if (kind === 'box') { const c = [[x0, y0], [x1, y0], [x1, y1], [x0, y1], [x0, y0]]; return [c.slice(1).flatMap((p, i) => line(c[i], p, Math.min(1, far * 0.01) * (i % 2 ? 1 : -1)))]; }
  if (kind === 'cross') return [line([x0, y0], [x1, y1], far * 0.03), line([x1, y0], [x0, y1], far * 0.03)];
  if (kind === 'check') return [[...line([x0, y0 + dy * 0.55], [x0 + dx * 0.36, y1], far * 0.02), ...line([x0 + dx * 0.36, y1], [x1, y0], far * 0.03)]];
  if (kind === 'wave') return [Array.from({ length: 65 }, (_, i) => { const t = i / 64; const s = Math.sin(t * Math.PI * 2 * Math.max(2, Math.round(far / 9))) * 1.5; return [x0 + dx * t - dy / far * s, y0 + dy * t + dx / far * s]; })];
  return [[[x0, y0], [x1, y1]]];
}
// Fewer points where the hand went straight.
export function thinOut(points, off = 0.22) {
  if (points.length < 3) return points; const [a, b] = [points[0], points.at(-1)]; const l = Math.hypot(b[0] - a[0], b[1] - a[1]); let [far, at] = [0, 0];
  for (let i = 1; i < points.length - 1; i++) { const p = points[i]; const d = l ? Math.abs((b[0] - a[0]) * (a[1] - p[1]) - (a[0] - p[0]) * (b[1] - a[1])) / l : Math.hypot(p[0] - a[0], p[1] - a[1]); if (d > far) [far, at] = [d, i]; }
  return far > off ? [...thinOut(points.slice(0, at + 1), off).slice(0, -1), ...thinOut(points.slice(at), off)] : [a, b];
}
// lines: [{ style, colour, wide, points | n + at, a, b }] in percent of the short side from the left top corner. real: keeps a and b; otherwise the lines are written one after another.
export function inkOf(lines, { wide, high, real = false, speed = 1 }) {
  const all = lines.flatMap((l) => l.points || [l.at]); const xs = all.map((p) => p[0]); const ys = all.map((p) => p[1]); const [cx, cy] = [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2]; const base = Math.min(wide, high) / 100; let t = 0;
  const ink = lines.map((l) => { const far = l.points ? l.points.slice(1).reduce((n, p, i) => n + Math.hypot(p[0] - l.points[i][0], p[1] - l.points[i][1]), 0) : 0; const long = (l.points ? Math.min(1.1, 0.16 + far * 0.0065) : 0.3) / speed; const [a, b] = real ? [l.a, l.b] : [t, t + long]; t = b + 0.06 / speed; const r = (v) => Math.round(v * 1000) / 1000; return { style: l.style, colour: l.colour, wide: l.wide, a: r(a), b: r(b), ...(l.points ? { p: l.points.flatMap(([x, y]) => [Math.round((x - cx) * 10), Math.round((y - cy) * 10)]) } : { n: l.n, p: [Math.round((l.at[0] - cx) * 10), Math.round((l.at[1] - cy) * 10)] }) }; });
  return { ink, x: Math.round(cx * base / wide * 1e4) / 100, y: Math.round(cy * base / high * 1e4) / 100, size: 20, took: Math.max(...ink.map((l) => l.b)) };
}

function trace(ctx, pts, from, to) { ctx.beginPath(); ctx.moveTo(pts[from][0], pts[from][1]); for (let i = from + 1; i < to; i++) { const [a, b] = [pts[i], pts[i + 1] || pts[i]]; ctx.quadraticCurveTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); } if (to > from) ctx.lineTo(pts[to][0], pts[to][1]); }
function stroke(ctx, l, unit, part, since, boil) {
  const w = l.wide * unit; let pts = []; for (let i = 0; i < l.p.length; i += 2) pts.push([l.p[i] / 10 * unit, l.p[i + 1] / 10 * unit]);
  if (boil) { const f = Math.floor(since * 7); pts = pts.map(([x, y], i) => [x + (dice(i * 3.1 + f * 17) - 0.5) * unit * 0.7, y + (dice(i * 5.7 + f * 29) - 0.5) * unit * 0.7]); }
  if (pts.length === 1) pts.push([pts[0][0] + 0.01, pts[0][1]]);
  const lens = [0]; for (let i = 1; i < pts.length; i++) lens.push(lens[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); const goal = lens.at(-1) * part; let end = 1; while (end < pts.length - 1 && lens[end] < goal) end++;
  const shown = pts.slice(0, end); const k = lens[end] > lens[end - 1] ? Math.min(1, (goal - lens[end - 1]) / (lens[end] - lens[end - 1])) : 1; shown.push([pts[end - 1][0] + (pts[end][0] - pts[end - 1][0]) * k, pts[end - 1][1] + (pts[end][1] - pts[end - 1][1]) * k]); const last = shown.length - 1;
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = l.colour; ctx.lineWidth = w;
  if (l.style === 'neon') { ctx.shadowColor = l.colour; ctx.shadowBlur = w * 2.6; trace(ctx, shown, 0, last); ctx.stroke(); ctx.stroke(); ctx.shadowBlur = w * 0.7; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = w * 0.42; ctx.stroke(); } else if (l.style === 'light') { ctx.globalAlpha *= 0.46; ctx.lineCap = 'butt'; ctx.lineWidth = w * 3.4; trace(ctx, shown, 0, last); ctx.stroke(); } else if (l.style === 'chalk') { ctx.globalAlpha *= 0.62; for (let j = 0; j < 4; j++) { ctx.lineWidth = w * (0.3 + dice(j + 3) * 0.35); ctx.setLineDash([w * (0.6 + dice(j) * 1.8), w * (0.12 + dice(j + 9) * 0.5)]); ctx.save(); ctx.translate((dice(j + 5) - 0.5) * w * 0.8, (dice(j + 7) - 0.5) * w * 0.8); trace(ctx, shown, 0, last); ctx.stroke(); ctx.restore(); } } else if (l.style === 'brush') { for (let i = 1; i <= last; i++) { const at = i / Math.max(1, last); ctx.lineWidth = w * (0.5 + 1.25 * Math.sin(Math.PI * Math.min(1, at * 0.9 + 0.08))); ctx.beginPath(); ctx.moveTo(...shown[i - 1]); ctx.lineTo(...shown[i]); ctx.stroke(); } } else if (l.style === 'laser') { const gone = Math.max(0, since - l.b); ctx.shadowColor = l.colour; ctx.shadowBlur = w * 2.4; for (let i = 1; i <= last; i++) { ctx.globalAlpha = Math.max(0, i / last - gone * 1.7); if (!ctx.globalAlpha) continue; ctx.lineWidth = w * (0.4 + 0.7 * i / last); ctx.beginPath(); ctx.moveTo(...shown[i - 1]); ctx.lineTo(...shown[i]); ctx.stroke(); } if (gone < 0.5) { ctx.globalAlpha = 1 - gone * 2; ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(...shown[last], w * 0.75, 0, 7); ctx.fill(); } } else { ctx.save(); ctx.strokeStyle = '#00000066'; ctx.lineWidth = w * 1.5; trace(ctx, shown, 0, last); ctx.stroke(); ctx.restore(); trace(ctx, shown, 0, last); ctx.stroke(); }
  ctx.restore();
}
// Draws the lines around the place of the drawing; ctx is moved to its middle already. unit: pixels of one percent. Returns [wide, high].
export function drawInk(ctx, ink, unit, since, boil) {
  let [x0, y0, x1, y1] = [0, 0, 0, 0];
  for (const l of ink) {
    for (let i = 0; i < l.p.length; i += 2) { x0 = Math.min(x0, l.p[i]); x1 = Math.max(x1, l.p[i]); y0 = Math.min(y0, l.p[i + 1]); y1 = Math.max(y1, l.p[i + 1]); }
    if (since < l.a) continue; const part = Math.min(1, (since - l.a) / Math.max(0.01, l.b - l.a)); const ease = 1 - (1 - part) ** 1.6;
    if (l.n) { const r = (3.2 + l.wide * 1.5) * unit * (part < 1 ? Math.sin(part * 2.2) / Math.sin(2.2) : 1); const [x, y] = [l.p[0] / 10 * unit, l.p[1] / 10 * unit]; ctx.save(); ctx.shadowColor = '#0008'; ctx.shadowBlur = r * 0.35; ctx.fillStyle = l.colour; ctx.beginPath(); ctx.arc(x, y, Math.max(0, r), 0, 7); ctx.fill(); ctx.shadowBlur = 0; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = r * 0.12; ctx.stroke(); const v = parseInt(l.colour.slice(1), 16); ctx.fillStyle = (v >> 16) * 0.3 + ((v >> 8) & 255) * 0.59 + (v & 255) * 0.11 > 150 ? '#10151f' : '#ffffff'; ctx.font = `800 ${Math.max(1, r * 1.2)}px Archivo, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(String(l.n), x, y + r * 0.06); ctx.restore(); } else stroke(ctx, l, unit, ease, since, boil);
  }
  const edge = 40; return [(Math.max(-x0, x1) * 2 + edge * 2) / 10 * unit, (Math.max(-y0, y1) * 2 + edge * 2) / 10 * unit];
}
