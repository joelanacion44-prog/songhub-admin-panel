// Drawn and 3D scenes over a video: which sentences get one, how they are filmed, and somebody in the corner who tells it. For the Live editor and the nodes.
import { beastIn } from './bloke-beasts.js';
import { propFor } from './bloke-world.js';
import { amountIn } from './komiks.js';
import { placeIn } from './stage.js';
import { drawToon, filmOf, makeToon, planScene, readyScene } from './toon.js';
import { WAYS } from './tech-names.js';
import { totalOf } from './timeline.js';

export { WAYS };
export const LONGEST = 120; // seconds of somebody in the corner
export const slim = (n) => Math.round(n * 100) / 100;

/* ---------- which parts of the video get a scene ---------- */

// The captions as spoken sentences: { text, start, end }. A long one is cut at a comma or a breath.
export function sentencesOf(captions) {
  const out = [];
  let now = null;
  for (const w of captions.flat()) {
    if (now && (w.start - now.end > 0.7 || w.end - now.start > 6.5)) { out.push(now); now = null; }
    if (now) { now.text += ` ${w.word}`; now.end = w.end; } else now = { text: w.word, start: w.start, end: w.end };
    if (/[.!?…]["”']?$/.test(w.word) || (/[,;:]$/.test(w.word) && now.end - now.start > 3)) { out.push(now); now = null; }
  }
  if (now) out.push(now);
  return out.reduce((list, s) => { const last = list.at(-1); if (last && (s.end - s.start < 0.85 || last.end - last.start < 0.85) && s.start - last.end < 0.7 && s.end - last.start < 7) { last.text += ` ${s.text}`; last.end = s.end; } else list.push({ ...s }); return list; }, []);
}
// How much there is to see in a sentence.
export function worthOf(text) {
  const t = text.toLowerCase();
  let n = 0;
  if (beastIn(text)) n += 3;
  if (propFor(text)) n += 2.5;
  if (amountIn(text)) n += 2;
  if (placeIn(t)) n += 1.5;
  if (/\b(umiyak|tumawa|nagalit|nagulat|biglang?|takot|masaya|malungkot|nanalo|natalo|tumakbo|sumigaw|cried|laughed|suddenly|angry|won|lost|ran|shouted)\b/.test(t)) n += 1.5;
  if (/\b(subscribe|follow|like|share|comment|link|bio)\b/.test(t)) n -= 4; // there the owner looks into the camera
  return n;
}
// share: how much of the video, 0 to 1. busy: [{ start, end }] that have a scene already. With 1 everything gets one.
export function partsFor(captions, total, share, busy = []) {
  const free = sentencesOf(captions).filter((s) => s.end - s.start > 0.7 && !busy.some((b) => s.start < b.end - 0.05 && s.end > b.start + 0.05));
  const all = free.map((s, i) => ({ ...s, end: Math.min(total, s.end), worth: worthOf(s.text), i }));
  let picked = all;
  if (share < 1) {
    let left = total * share;
    picked = [];
    for (const s of [...all].filter((p) => p.start > 1.2 && p.worth > 0).sort((a, b) => b.worth - a.worth || a.start - b.start)) {
      const long = s.end - s.start;
      if (left < long * 0.6 || (share < 0.6 && picked.some((p) => Math.abs(p.i - s.i) === 1))) continue; // the owner is seen between two scenes
      picked.push(s); left -= long;
    }
  }
  picked.sort((a, b) => a.start - b.start);
  if (share === 1 && picked.length && total - picked.at(-1).end < 4 && !busy.some((b) => b.end > picked.at(-1).end)) picked.at(-1).end = total;
  return picked.map((s, i) => ({ text: s.text, start: slim(share === 1 && !i ? Math.min(s.start, busy.some((b) => b.start < s.start) ? s.start : 0) : s.start), end: slim(picked[i + 1] && picked[i + 1].start - s.end < 0.8 ? picked[i + 1].start : Math.min(total, s.end + 0.15)) }));
}
// The scenes of one story: the same person everywhere, and the place of the line before when a line names none.
export function plansFor(lines, style, who = '') {
  const story = lines.map((l) => l.text).join(' ');
  let at = '';
  return lines.map((l, i) => {
    at = l.set?.place || placeIn(l.text) || at;
    return planScene({ say: l.text, picture: '', draw: { show: [], place: at, time: l.set?.time || '', weather: '', who: l.set?.who || who, act: l.set?.act || '', own: Boolean(l.set?.act) } }, i, lines.length + 1, story, '', style);
  });
}

// Where a scene lies on the video.
const LAID = {
  full: { x: 50, y: 50, size: 100, tall: 100 }, top: { x: 50, y: 25, size: 100, tall: 50, main: [0, 50, 100, 50] }, bottom: { x: 50, y: 75, size: 100, tall: 50, main: [0, 0, 100, 50] },
  circle: { x: 80, y: 18, size: 34, shape: 'circle', border: true, enter: 'pop' },
};
const small = (e) => [...e].slice(0, 34).join('');
const halted = () => Object.assign(new Error('Itinigil.'), { name: 'AbortError', stopped: true });
export const shapeFor = (ed, way) => { if (way !== 'full' && way !== 'clip') return way === 'circle' ? 'maliit' : '1:1'; const { width, height } = ed.canvas; return width > height * 1.2 ? '16:9' : height > width * 1.2 ? '9:16' : '1:1'; };
export async function filmScene(ed, plan, way, seconds, text, onPart, stopped) {
  const blob = await makeToon(plan, shapeFor(ed, way), seconds, (_, part) => onPart(part), stopped, true);
  if (!blob) throw halted();
  return ed.openFile(new File([blob], `${small(text)}.mp4`, { type: 'video/mp4' }));
}
export const layerOf = (ed, src, line, way, style) => ({ id: ed.newId(), src, kind: 'video', start: line.start, end: line.end, in: 0, angle: 0, opacity: 1, shape: 'none', border: false, enter: 'none', volume: 0, cut: 'none', ...LAID[way], scene: { text: line.text, set: line.set || null, way, style } });
// Films all lines; returns the layers. What is ready stays when it is stopped halfway.
export async function filmAll(ed, lines, style, wayOf, { tell, clock, stopped }) {
  const plans = plansFor(lines, style); const made = []; const began = Date.now();
  for (const [i, line] of lines.entries()) {
    const about = () => { const done = made.length; return done ? `, mga ${clock(((Date.now() - began) / done) * (lines.length - done) / 1000)} pa` : ''; };
    try {
      const { src } = await filmScene(ed, plans[i], wayOf(line), line.end - line.start, line.text, (part) => tell(`Eksena ${i + 1} sa ${lines.length}: ${Math.round(part * 100)}%${about()}`), stopped);
      made.push(layerOf(ed, src, line, wayOf(line), style));
    } catch (error) { if (error.name === 'AbortError') break; throw error; }
  }
  return made;
}
// Somebody in a corner whose mouth goes while there is speech. values: { who, place, spot: 'x,y', size, style }
export async function putHost(ed, { who, place, spot, size, style }, { tell, stopped }) {
  const words = ed.captions.flat(); const total = Math.min(LONGEST, totalOf(ed.clips));
  if (!words.length) throw new Error('Kailangan ng captions para malaman kung kailan nagsasalita.');
  const one = planScene({ say: '', picture: '', draw: { show: [], place, time: 'day', weather: 'clear', who, act: 'talk', own: true } }, 0, 2, who, '', style);
  const spokenAt = words.map((w) => [w.start - 0.05, w.end + 0.1]);
  one.host = { talks: (t) => spokenAt.some(([a, b]) => t >= a && t < b) };
  await readyScene(one);
  const blob = await filmOf((ctx, w, h, t) => drawToon(ctx, w, h, t, total, one), 'maliit', total, (_, part) => tell(`Ginagawa ang tagapagsalita: ${Math.round(part * 100)}%`), stopped);
  if (!blob) throw halted();
  const { src } = await ed.openFile(new File([blob], 'Tagapagsalita.mp4', { type: 'video/mp4' }));
  const [x, y] = spot.split(',').map(Number);
  ed.put({ overlays: [...ed.overlays.filter((o) => !o.host), { ...layerOf(ed, src, { text: 'Tagapagsalita', start: 0, end: total }, 'circle', style), x, y, size: Number(size), scene: undefined, host: true }] });
  return total;
}
