// Turns the edit plan of the AI into keyframes, transitions and sounds.
import { locate, poseAt, splitAt, startOf } from './timeline.js';
import { SOUNDS } from './sfx.js';
import { CATALOG, palettes } from './styles.js';
import { LATEST, NEWEST, TRANSITIONS } from './transitions.js';

export const MOVES = ['punch', 'zoomIn', 'shake', 'pulse'];
// Only designs with an outline or a box, because nobody checks whether the others are readable on this footage.
export const DESIGN_IDS = ['classic', 'pop', 'pill', 'box', 'comic', 'news', 'karaoke', 'single', 'jump', 'sticker', 'soft'];
export const PALETTE_NAMES = palettes.map(([, name]) => name);
export const TRANSITION_IDS = Object.keys(TRANSITIONS).filter((id) => !NEWEST[id] && !LATEST[id]); // the newest are left out, to keep the question to the AI short
const kindOf = (sound) => sound.name.replace(/ \d+$/, '');
export const SOUND_KINDS = [...new Set(SOUNDS.map(kindOf))];

const STILL = { zoom: 1, x: 0, y: 0, angle: 0, opacity: 1 };

// Points of a move: [seconds from its start, pose]. Every move starts and ends in the normal position.
function pointsOf(move, seconds) {
  const last = seconds - 0.01;
  if (move === 'zoomIn') return [[0, {}], [seconds * 0.85, { zoom: 1.22 }], [last, {}]];
  if (move === 'pulse') return [[0, {}], [0.15, { zoom: 1.12 }], [0.35, {}], [0.5, { zoom: 1.12 }], [0.7, {}]];
  if (move === 'shake') {
    const wobble = Array.from({ length: 8 }, (_, i) => [0.06 + i * 0.06, { zoom: 1.14, x: ((i * 47) % 100) * 1.6 - 80, y: ((i * 71) % 100) * 1.6 - 80 }]);
    return [[0, {}], ...wobble, [0.6, {}]];
  }
  return [[0, {}], [0.12, { zoom: 1.2 }], [seconds - 0.2, { zoom: 1.24 }], [last, {}]];
}

const SHIFT = Math.floor(Math.random() * 10);
// The sound of a kind, another one each time (n), or null when the kind does not exist.
export function soundOf(kind, n, start, volume, newId) {
  const all = SOUNDS.filter((s) => kindOf(s) === kind);
  if (!all.length) return null;
  const pick = all[(n * 3 + SHIFT + Math.floor(Date.now() / 600000)) % all.length]; // not the same variation in every video
  return { id: newId(), key: pick.id, name: pick.name, start, end: start + 0.05, volume };
}

// Adds lines to the moments of the AI until there is one about every `every` seconds. Nothing is added right after another moment.
export function denser(moments, lines, every, moves) {
  const all = moments.filter((m) => lines[m.line]).sort((a, b) => a.line - b.line);
  let last = -every;
  for (const [line, { start }] of lines.entries()) {
    const next = all.find((m) => m.line >= line);
    if (next?.line === line) { last = start; continue; }
    if (start - last < every || (next && lines[next.line].start - start < every * 0.7)) continue;
    all.push({ line, move: moves[all.length % moves.length], sound: 'none' });
    last = start;
    all.sort((a, b) => a.line - b.line);
  }
  return all;
}

const COUNT = /(?:[₱$€£]\s?)?\d[\d,]*(?:\.\d+)?\s?(?:%|k\b|x\b)?/i;
export const FACTS = ['count', 'list', 'bars', 'quote', 'big'];
// Graphics by plain rules, for when the AI gives none: numbers become counters and a few long lines become quotes.
export function simpleFacts(lines) {
  const out = [];
  for (const [line, { text, start }] of lines.entries()) {
    if (start < 3 || start - (out.at(-1)?.start ?? 0) < 4) continue;
    const number = text.match(COUNT)?.[0].trim();
    const words = text.split(/\s+/);
    if (number && number.replace(/\D/g, '').length > 1) {
      out.push({ line, start, kind: 'count', text: `${number}\n${text.replace(number, '').replace(/\s+/g, ' ').replace(/^[\s,.]+|[\s,.]+$/g, '').split(' ').slice(0, 4).join(' ')}` });
    } else if (words.length >= 3 && words.length <= 8 && start - (out.at(-1)?.start ?? 0) > 9) out.push({ line, start, kind: 'quote', text: text.replace(/[,.;:]+$/, '') });
  }
  return out.slice(0, 8).map(({ start, ...g }) => g);
}
// Drops graphics that would look wrong: a counter without a number, a chart without two numbers, a list of one.
export function checkFacts(graphics, count) {
  return graphics.filter((g) => {
    const lines = String(g.text).split('\n').map((l) => l.trim()).filter(Boolean);
    if (!FACTS.includes(g.kind) || !(g.line >= 0 && g.line < count) || !lines.length || lines.length > 5 || lines.some((l) => l.length > 60)) return false;
    if (g.kind === 'count') return /\d/.test(lines[0]) && lines[0].length < 16;
    if (g.kind === 'bars') return lines.length > 1 && lines.every((l) => /\d/.test(l));
    return g.kind !== 'list' || lines.length > 1;
  });
}

// Returns { clips, sounds, moments } with the plan applied. Lines that do not exist or are too close together are ignored.
export function applyPlan(plan, clips, captions, newId) {
  const real = (list) => [...new Map(list.filter((m) => captions[m.line]).map((m) => [m.line, m])).values()].sort((a, b) => a.line - b.line);
  const startsAt = (m) => captions[m.line][0].start;
  let next = clips.map((c, i) => (i && !c.transition ? { ...c, transition: 'none' } : c)); // plain cuts stay plain
  const sounds = [];
  const add = (kind, start, volume) => { const sound = soundOf(kind, sounds.length, start, volume, newId); if (sound) sounds.push(sound); };

  let before = 0;
  for (const s of real(plan.sections)) {
    const at = startsAt(s);
    if (at - before < 4) continue;
    before = at;
    const split = splitAt(next, at, newId());
    // Without a split there is already a cut close to this moment.
    const index = split === next ? next.findIndex((_, i) => i && Math.abs(startOf(next, i) - at) <= 0.11) : locate(split, at + 0.001).index;
    if (index < 1) continue;
    next = split.map((c, i) => (i === index ? { ...c, transition: s.transition } : c));
    add('Whoosh', Math.max(0, at - 0.1), 0.5);
  }

  const moments = [];
  const effects = new Map(); // clip -> its new keyframes
  let free = 0;
  for (const m of real(plan.moments)) {
    const at = startsAt(m);
    if (at < free) continue;
    const { index, source, end } = locate(next, at);
    const clip = next[index];
    const caption = captions[m.line];
    const seconds = Math.min(end - at, m.move === 'zoomIn' ? 3.5 : 2.5, Math.max(1, caption.at(-1).end - at));
    if (seconds < 0.8) continue;
    const keys = pointsOf(m.move, seconds).map(([t, pose]) => ({ t: source + t * clip.speed, ...STILL, ...pose }));
    effects.set(clip, [...(effects.get(clip) || []), ...keys]);
    if (m.sound !== 'none') add(m.sound, at, 0.45);
    moments.push(m);
    free = at + Math.max(seconds + 0.1, 2.5);
  }
  next = next.map((c) => (effects.has(c) ? { ...c, keys: joined(c, effects.get(c)) } : c));
  return { clips: next, sounds: sounds.sort((a, b) => a.start - b.start), moments };
}

// Puts new moves on top of where the picture already is, for example when it follows a person.
function joined(clip, keys) {
  const times = [...new Set([...(clip.keys || []), ...keys].map((k) => k.t))].sort((a, b) => a - b);
  const side = (n) => Math.max(-100, Math.min(100, n));
  return times.map((t) => {
    const [base, move] = [poseAt(clip, t), poseAt({ keys }, t)];
    return { t, zoom: base.zoom * move.zoom, x: side(base.x + move.x), y: side(base.y + move.y), angle: base.angle + move.angle, opacity: base.opacity * move.opacity };
  });
}

// A plan by plain rules, for when the free AI is used up: a move about every five seconds and the first words as hook.
export function simplePlan(lines) {
  const moments = [];
  for (const [line, { start }] of lines.entries()) {
    if (start - (moments.at(-1)?.start ?? -5) < 5) continue;
    moments.push({ line, start, move: moments.length % 2 ? 'zoomIn' : 'punch', sound: moments.length % 2 ? 'none' : 'Whoosh' });
  }
  const words = (line, count) => lines[line].text.split(/\s+/).slice(0, count).join(' ').replace(/[,.;:]+$/, '');
  const line = Math.floor(lines.length / 4);
  return { design: 'pop', palette: 'Dilaw', music: 'kuwento', hook: words(0, 6), moments: moments.map(({ start, ...m }) => m), sections: [], thumbnail: { line, text: words(line, 4) } };
}

// The feeling of the whole edit, chosen by the user. It changes the plan of the AI, so it costs no extra AI.
export const LOOKS = { '': 'Kusang piliin', masigla: 'Masigla', malinis: 'Malinis', kuwento: 'Pangkuwento' };
export function dress(plan, look) {
  if (look === 'masigla') {
    const moves = ['punch', 'shake', 'zoomIn', 'pulse'];
    return { ...plan, design: 'comic', moments: plan.moments.map((m, i) => ({ ...m, move: moves[i % 4], sound: m.sound === 'none' ? 'Whoosh' : m.sound })) };
  }
  if (look === 'malinis') {
    return { ...plan, design: 'soft', moments: plan.moments.filter((_, i) => i % 2 === 0).map((m) => ({ ...m, move: 'zoomIn', sound: 'none' })), sections: plan.sections.map((s) => ({ ...s, transition: 'fade' })) };
  }
  if (look === 'kuwento') return { ...plan, design: 'karaoke', moments: plan.moments.map((m) => ({ ...m, move: 'zoomIn', sound: 'none' })) };
  return plan;
}

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

// Returns the wanted style, or the same design in the colour that stands out most when it would blend into the footage.
export function readableStyle(design, paletteName, footage) {
  if (['komiks', 'isa'].includes(design)) return `${design}-${palettes.find(([, name]) => name === 'Puti')[0]}`; // plain white with a thick line: no word is marked
  // The spoken word must also differ from the other words.
  const apart = (a, b) => Math.hypot(...rgb(a).map((v, i) => v - rgb(b)[i]));
  const known = DESIGN_IDS.includes(design) ? design : 'pop';
  const all = CATALOG.filter((s) => s.design === known && apart(s.highlight, s.color) >= 130);
  const wanted = all.find((s) => String(s.palette) === palettes.find(([, name]) => name === paletteName)?.[0]) || all[0];
  const contrast = (s) => Math.min(...footage.map((c) => Math.hypot(...rgb(s.highlight).map((v, i) => v - c[i]))));
  if (!footage.length || contrast(wanted) >= 170) return wanted.id;
  return all.reduce((a, b) => (contrast(b) > contrast(a) ? b : a)).id;
}
