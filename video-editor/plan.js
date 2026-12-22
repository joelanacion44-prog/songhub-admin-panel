// Turns the edit plan of the AI into keyframes, transitions and sounds.
import { locate, poseAt, splitAt, startOf } from './timeline.js';
import { SOUNDS } from './sfx.js';
import { CATALOG, palettes } from './styles.js';
import { TRANSITIONS } from './transitions.js';

export const MOVES = ['punch', 'zoomIn', 'shake', 'pulse'];
// Only designs with an outline or a box, because nobody checks whether the others are readable on this footage.
export const DESIGN_IDS = ['classic', 'pop', 'pill', 'box', 'comic', 'news', 'karaoke', 'single', 'jump', 'sticker', 'soft'];
export const PALETTE_NAMES = palettes.map(([, name]) => name);
export const TRANSITION_IDS = Object.keys(TRANSITIONS);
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

// Returns { clips, sounds, moments } with the plan applied. Lines that do not exist or are too close together are ignored.
export function applyPlan(plan, clips, captions, newId) {
  const real = (list) => [...new Map(list.filter((m) => captions[m.line]).map((m) => [m.line, m])).values()].sort((a, b) => a.line - b.line);
  const startsAt = (m) => captions[m.line][0].start;
  let next = clips.map((c, i) => (i && !c.transition ? { ...c, transition: 'none' } : c)); // plain cuts stay plain
  const sounds = [];
  const add = (kind, start, volume) => {
    const all = SOUNDS.filter((s) => kindOf(s) === kind);
    if (!all.length) return;
    const pick = all[(sounds.length * 3) % all.length];
    sounds.push({ id: newId(), key: pick.id, name: pick.name, start, end: start + 0.05, volume });
  };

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
  // The spoken word must also differ from the other words.
  const apart = (a, b) => Math.hypot(...rgb(a).map((v, i) => v - rgb(b)[i]));
  const known = DESIGN_IDS.includes(design) ? design : 'pop';
  const all = CATALOG.filter((s) => s.design === known && apart(s.highlight, s.color) >= 130);
  const wanted = all.find((s) => String(s.palette) === palettes.find(([, name]) => name === paletteName)?.[0]) || all[0];
  const contrast = (s) => Math.min(...footage.map((c) => Math.hypot(...rgb(s.highlight).map((v, i) => v - c[i]))));
  if (!footage.length || contrast(wanted) >= 170) return wanted.id;
  return all.reduce((a, b) => (contrast(b) > contrast(a) ? b : a)).id;
}
