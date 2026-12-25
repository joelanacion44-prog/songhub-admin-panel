// The way a part looks, without what it shows: copied to other parts, or kept under a name for the next videos.
import { DETAILS } from './detail.js';

const CUT = ['cut', 'keyColor', 'keyRange', 'keySoft', 'keyTrim', 'keySpill'];
const FIELDS = {
  clips: ['look', 'light', 'contrast', 'color', 'warm', 'tone', 'tonePower', 'edge', ...DETAILS.map(([id]) => id), 'grade', 'room', 'lab', 'multi', 'edging', 'fx', 'mask', 'maskSize', 'maskSoft', ...CUT, 'fill', 'fillColor', 'rim', 'clones'],
  graphics: ['font', 'color', 'accent', 'back', 'backColor', 'enter', 'size', 'x', 'y', 'angle', 'behind'],
  overlays: ['size', 'x', 'y', 'angle', 'opacity', 'shape', 'enter', 'border', 'borderColor', 'shadow', 'blend', ...CUT],
};
const WHERE = { clips: 'clips', graphics: 'texts', overlays: 'overlays' };
export const laneOf = (lane) => (lane === 'camera' ? 'clips' : lane);
export const canCopy = (lane, part) => Boolean(FIELDS[laneOf(lane)] && part && part.kind !== 'cover' && !part.tall);

// A field that is not there is kept as null, so that it is taken away from the part that gets the look.
export function lookFrom(lane, part) {
  const own = laneOf(lane);
  return { lane: own, values: Object.fromEntries(FIELDS[own].map((k) => [k, part[k] ?? null])) };
}
function dressed(part, { lane, values }) {
  const next = { ...part };
  for (const k of FIELDS[lane]) { // only what is known: a kept look may be from another version of the site
    if (!Object.hasOwn(values, k)) continue;
    if (values[k] === null) delete next[k]; else next[k] = values[k];
  }
  if (lane === 'clips' && next.fill === 'image') next.fill = 'blur'; // that picture belongs to the other project
  if (part.keys?.length && lane !== 'clips') Object.assign(next, { x: part.x, y: part.y, size: part.size, angle: part.angle }); // its own movement stays
  return next;
}
// pick(part, index): which parts get it. Returns how many did.
export function dress(ed, look, pick) {
  const kind = WHERE[look.lane];
  let count = 0;
  const list = ed[kind].map((p, i) => (canCopy(look.lane, p) && pick(p, i) ? (count++, dressed(p, look)) : p));
  if (count) ed.put({ [kind]: list });
  return count;
}

/* ---------- kept on this device ---------- */

const KEPT = 'live-looks';
const MOST = 30;
export function keptLooks(lane) {
  try {
    const all = JSON.parse(localStorage.getItem(KEPT)) || [];
    return all.filter((l) => l?.name && l.values && FIELDS[l.lane] && (!lane || l.lane === laneOf(lane)));
  } catch { return []; }
}
const write = (list) => { try { localStorage.setItem(KEPT, JSON.stringify(list)); return true; } catch { return false; } };
export function keepLook(name, look) {
  const others = keptLooks().filter((l) => l.lane !== look.lane || l.name !== name);
  if (others.length >= MOST) return false;
  return write([...others, { name, ...look }]);
}
export const forgetLook = (name, lane) => write(keptLooks().filter((l) => l.lane !== laneOf(lane) || l.name !== name));
