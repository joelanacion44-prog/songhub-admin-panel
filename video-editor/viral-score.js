// How well a video holds people, measured on the timeline and without an AI: something new has to happen every few seconds. Pure, so that it can be tested.
import { startOf, totalOf } from './timeline.js';

const LEAST = 3; // seconds without anything new before people look away
// Everything new that happens: [second, how strong, what]
export function eventsOf({ clips, captions = [], texts = [], sounds = [], overlays = [] }) {
  const list = [];
  clips.forEach((c, i) => {
    const from = startOf(clips, i); if (i) list.push([from, 1, 'hiwa']);
    const keys = c.keys || []; const base = c.kind === 'image' ? 0 : c.in;
    keys.forEach((k, j) => { const b = keys[j - 1]; if (!b) return; const moved = Math.abs((k.zoom || 1) - (b.zoom || 1)) * 4 + (Math.abs((k.x || 0) - (b.x || 0)) + Math.abs((k.y || 0) - (b.y || 0))) / 90 + Math.abs((k.angle || 0) - (b.angle || 0)) / 12; const quick = moved / Math.max(0.25, (k.t - b.t) / c.speed); if (quick > 0.35) list.push([from + (b.t - base) / c.speed, Math.min(0.9, 0.35 + quick * 0.3), 'galaw']); });
  });
  for (const t of texts) list.push([t.start, t.kind === 'vfx' ? 0.9 : 0.7, t.kind === 'vfx' ? 'VFX' : 'text']);
  for (const o of overlays) list.push([o.start, 0.9, 'larawan sa ibabaw'], [o.end, 0.5, 'larawan sa ibabaw']);
  for (const s of sounds) list.push([s.start, 0.45, 'tunog']);
  captions.forEach((c) => list.push([c[0].start, 0.16, 'salita']));
  return list.filter(([t]) => t >= 0).sort((a, b) => a[0] - b[0]);
}
// { score 0-100, bins: [0..1 for every half second], weak: [{ from, to, why }], marks: [{ id, name, value, say }] }
export function scoreOf(project) {
  const total = totalOf(project.clips); if (!total) return { score: 0, bins: [], weak: [], marks: [] };
  const events = eventsOf(project); const words = (project.captions || []).flat(); const step = 0.5; const n = Math.max(1, Math.ceil(total / step)); const bins = [];
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) * step; let v = 0;
    for (const [at, strong] of events) { const ago = t - at; if (ago >= -0.25 && ago < 6) v += strong * Math.exp(-Math.max(0, ago) / 1.9); }
    if (!at0(project, t)) v += 0.12; bins.push(Math.min(1, v / 1.25));
  }
  const weak = []; const strongOnes = events.filter(([, s]) => s >= 0.4).map(([t]) => t); let last = 0;
  for (const t of [...strongOnes, total]) { if (t - last > LEAST) weak.push({ from: last, to: t, why: `${(t - last).toFixed(1)} segundo na walang bago` }); last = Math.max(last, t); }
  const speech = words.length ? [words[0].start, ...words.slice(1).map((w, i) => w.start - words[i].end)] : []; words.forEach((w, i) => { const gap = i ? w.start - words[i - 1].end : w.start; if (gap > 1.4 && !weak.some((x) => x.from < w.start && x.to > w.start - gap)) weak.push({ from: w.start - gap, to: w.start, why: `${gap.toFixed(1)} segundo na tahimik` }); });
  const early = events.filter(([t, s]) => t < 2.6 && s >= 0.4).length + (project.texts || []).filter((t) => t.start < 1.5).length; const mean = bins.reduce((a, b) => a + b, 0) / bins.length;
  const mark = (id, name, value, say) => ({ id, name, value: Math.round(Math.min(1, Math.max(0, value)) * 100), say });
  const marks = [
    mark('hook', 'Hook, unang 3 segundo', early / 3, early >= 3 ? 'Malakas ang simula' : 'Lagyan ng hook at galaw ang simula'),
    mark('pace', 'Bilis at pagbabago', mean * 1.25, weak.length ? `${weak.length} bahagi ang matamlay` : 'Laging may bago'),
    mark('words', 'Captions', words.length ? 0.6 + Math.min(0.4, words.length / total / 5) : 0, words.length ? 'May captions' : 'Marami ang nanonood nang walang tunog. Lagyan ng captions'),
    mark('sound', 'Tunog at musika', (project.music ? 0.5 : 0) + Math.min(0.5, ((project.sounds || []).length / total) * 4), project.music ? ((project.sounds || []).length ? 'May musika at tunog' : 'Dagdagan ng sound effects') : 'Wala pang musika'),
    mark('end', 'Dulo', (project.texts || []).some((t) => t.end > total - 1.2 && t.start > total - 6) ? 1 : 0.3, 'Tawag sa manonood sa huling mga segundo'),
    mark('length', 'Haba', total <= 60 ? 1 : total <= 180 ? 0.75 : 0.5, `${Math.round(total)} segundo`),
  ];
  const w = { hook: 0.27, pace: 0.31, words: 0.15, sound: 0.13, end: 0.07, length: 0.07 };
  return { score: Math.round(marks.reduce((a, m) => a + m.value * w[m.id], 0)), bins, weak: weak.sort((a, b) => a.from - b.from), marks, quiet: speech.length ? Math.max(...speech) : 0 };
}
const at0 = (p, t) => !(p.captions || []).some((c) => t >= c[0].start - 0.2 && t <= c.at(-1).end + 0.3);
// Where to put something new inside a weak part: one spot about every two and a half seconds, on the start of a word when there is one.
export function spotsIn({ from, to }, words = []) {
  const n = Math.max(1, Math.round((to - from) / 2.5) - 1) || 1; return Array.from({ length: n }, (_, i) => { const at = from + ((to - from) * (i + 1)) / (n + 1); const near = words.filter((w) => Math.abs(w.start - at) < 0.8).sort((a, b) => Math.abs(a.start - at) - Math.abs(b.start - at))[0]; return Math.round((near ? near.start : at) * 100) / 100; });
}
