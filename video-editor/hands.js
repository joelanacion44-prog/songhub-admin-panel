// The timeline of the Live editor by hand: drag to move, pull an edge to shorten or lengthen, zoom, copy and paste. The project changes when the finger lets go.
import { shiftPoints } from './glide.js';
import { lengthOf, startOf, totalOf } from './timeline.js';

const SHORTEST = 0.2;
export const MOVES = new Set(['music', 'clips', 'graphics', 'captions', 'sounds', 'overlays', 'voice']);
const PULLS = new Set(['clips', 'graphics', 'captions', 'overlays']);
export const canPull = (lane) => PULLS.has(lane);
const clamp = (v, from, to) => Math.min(Math.max(from, to), Math.max(from, v));

// Where a part begins and ends on the timeline, and how far it may go.
export function spanOf(ed, lane, id) {
  const total = totalOf(ed.clips);
  if (lane === 'clips') {
    const i = ed.clips.findIndex((c) => c.id === id);
    if (i < 0) return null;
    const start = startOf(ed.clips, i);
    return { i, start, end: start + lengthOf(ed.clips[i]), from: 0, to: total };
  }
  if (lane === 'captions') {
    const c = ed.captions[id];
    return c && { start: c[0].start, end: c.at(-1).end, from: ed.captions[id - 1]?.at(-1).end ?? 0, to: ed.captions[Number(id) + 1]?.[0].start ?? total };
  }
  if (lane === 'voice') return ed.voice && { start: ed.voice.start, end: ed.voice.start + ed.voice.buffer.duration, from: 0, to: Infinity, last: total - SHORTEST };
  if (lane === 'music') return ed.music && { start: ed.song.start, end: total, from: 0, to: Infinity, last: total - 0.5 };
  const part = lane === 'graphics' ? ed.texts[id] : ed[lane]?.find?.((p) => p.id === id);
  if (!part) return null;
  return lane === 'sounds' ? { start: part.start, end: part.start + 0.5, from: 0, to: Infinity, last: total - 0.05 } : { start: part.start, end: part.end, from: 0, to: total };
}
// how: 'move', 'left' or 'right'. Returns the new [start, end].
export function reach(span, how, by) {
  const { start, end, from, to, last = Infinity } = span;
  if (how === 'left') return [clamp(start + by, from, end - SHORTEST), end];
  if (how === 'right') return [start, clamp(end + by, start + SHORTEST, to)];
  const at = clamp(start + by, from, Math.min(to - (end - start), last));
  return [at, at + end - start];
}
// Puts it in the project. Returns what is selected after it, or null when nothing changed.
export function place(ed, lane, id, how, by, over = null) {
  const span = spanOf(ed, lane, id);
  if (!span) return null;
  if (lane === 'clips') {
    const clip = ed.clips[span.i];
    if (how === 'move') {
      if (over === null || over === span.i) return null;
      const rest = ed.clips.filter((c) => c !== clip);
      rest.splice(over, 0, clip);
      ed.setClips(rest, startOf(rest, over) + 0.001);
      return id;
    }
    const most = clip.kind === 'image' ? 60 : ed.sources.get(clip.src).duration;
    const gap = SHORTEST * clip.speed;
    const left = how === 'left' ? by * clip.speed : 0;
    const right = how === 'right' ? by * clip.speed : 0;
    const next = clip.kind === 'image' ? { ...clip, out: clamp(clip.out + right - left, gap, most) } : { ...clip, in: clamp(clip.in + left, 0, clip.out - gap), out: clamp(clip.out + right, clip.in + gap, most) };
    if (clip.kind === 'image' && how === 'left' && clip.keys) next.keys = clip.keys.map((k) => ({ ...k, t: k.t - left }));
    const clips = ed.clips.map((c) => (c === clip ? next : c));
    ed.setClips(clips, how === 'left' ? span.start + 0.001 : Math.max(span.start, span.start + lengthOf(next) - 0.05));
    return id;
  }
  const [start, end] = reach(span, how, by);
  if (Math.abs(start - span.start) + Math.abs(end - span.end) < 0.01) return null;
  if (lane === 'music') ed.tune({ song: { ...ed.rig.song, start } });
  else if (lane === 'voice') ed.moveVoice(start);
  else if (lane === 'captions') {
    const rate = (end - start) / (span.end - span.start);
    const at = (t) => start + (t - span.start) * rate;
    ed.put({ captions: ed.captions.map((c, i) => (i === Number(id) ? c.map((w) => ({ ...w, start: at(w.start), end: at(w.end) })) : c)) });
  } else if (lane === 'graphics') ed.put({ texts: ed.texts.map((t, i) => (i === Number(id) ? { ...t, start, end, ...(how === 'left' && shiftPoints(t, start - span.start)) } : t)) });
  else if (lane === 'sounds') ed.put({ sounds: ed.sounds.map((s) => (s.id === id ? { ...s, start, end: start + (s.end - s.start) } : s)) });
  else ed.put({ overlays: ed.overlays.map((o) => (o.id === id ? { ...o, start, end, ...(how === 'left' && shiftPoints(o, start - span.start)), ...(how === 'left' && o.kind === 'video' && { in: Math.max(0, (o.in || 0) + start - span.start) }) } : o)) });
  return id;
}
// Where a dragged clip would land, by the time under the pointer.
export function slotOf(clips, index, time) {
  const rest = clips.filter((_, i) => i !== index);
  let at = 0;
  for (let i = 0; i < rest.length; i++) {
    if (time < at + lengthOf(rest[i]) / 2 + (i >= index ? lengthOf(clips[index]) : 0)) return i;
    at += lengthOf(rest[i]);
  }
  return rest.length;
}

/* ---------- copy and paste ---------- */

export function take(ed, lane, id) {
  const span = spanOf(ed, lane, id);
  if (!span || !['clips', 'graphics', 'sounds', 'overlays'].includes(lane)) return null;
  const part = lane === 'clips' ? ed.clips[span.i] : lane === 'graphics' ? ed.texts[id] : ed[lane]?.find?.((p) => p.id === id);
  return { lane, part: structuredClone(part) };
}
// A clip goes after the one under the line; the rest goes to the line itself. Returns the id of the new part.
export function paste(ed, { lane, part }, time, index) {
  const total = totalOf(ed.clips);
  if (lane === 'clips') {
    const id = ed.newId();
    const next = [...ed.clips.slice(0, index + 1), { ...structuredClone(part), id }, ...ed.clips.slice(index + 1)];
    ed.setClips(next, startOf(next, index + 1) + 0.001);
    return id;
  }
  const long = lane === 'sounds' ? 0 : Math.min(part.end - part.start, total);
  const start = clamp(time, 0, lane === 'sounds' ? total - 0.05 : total - long);
  if (lane === 'graphics') { ed.put({ texts: [...ed.texts, { ...structuredClone(part), start, end: start + long }] }); return String(ed.texts.length - 1); }
  const id = ed.newId();
  if (lane === 'sounds') ed.put({ sounds: [...ed.sounds, { ...part, id, start, end: start + part.end - part.start }] });
  else ed.put({ overlays: [...ed.overlays, { ...structuredClone(part), id, start, end: start + long }] });
  return id;
}

/* ---------- the finger or the mouse ---------- */

// box: what scrolls; view(): { ed, scale, label, busy, chosen }; choose(lane, id); done(lane, how, id) after a change; zoom(times, x)
export function createHands({ box, lanes, view, choose, done, zoom, draw }) {
  const guide = Object.assign(document.createElement('i'), { className: 'snap', hidden: true });
  const label = Object.assign(document.createElement('b'), { className: 'pull', hidden: true });
  lanes.append(guide, label);
  let held = null;
  let justMoved = false;
  const xIn = (e) => e.clientX - lanes.getBoundingClientRect().left;
  function edgesOf(ed, lane, id) {
    const edges = [0, totalOf(ed.clips), ed.player.time];
    ed.clips.forEach((c, i) => { if (!(lane === 'clips' && c.id === id)) edges.push(startOf(ed.clips, i), startOf(ed.clips, i) + lengthOf(c)); });
    ed.texts.forEach((t, i) => { if (!(lane === 'graphics' && i === Number(id))) edges.push(t.start, t.end); });
    for (const m of ed.rig.marks || []) edges.push(m.start);
    if (view().beats) edges.push(...view().beats);
    return edges;
  }
  box.addEventListener('pointerdown', (e) => {
    const { ed, busy, chosen } = view();
    const el = e.target.closest('[data-lane]');
    justMoved = false;
    if (!ed || busy || !el || e.button || held || !e.isPrimary || !MOVES.has(el.dataset.lane) || view().locked?.(el.dataset.lane)) return;
    const { lane, id } = el.dataset;
    const group = !e.target.dataset.pull && lane !== 'clips' ? view().group?.(lane, id) : null; // the parts that move along
    if (e.pointerType === 'touch' && !group && !(chosen?.lane === lane && chosen.id === id)) return; // a finger scrolls, until the part is chosen
    const span = spanOf(ed, lane, id);
    if (!span) return;
    held = { el, lane, id, span, how: e.target.dataset.pull || 'move', x: xIn(e), clientX: e.clientX, by: 0, moved: false, pointer: e.pointerId, edges: edgesOf(ed, lane, id), over: null, timer: 0, group };
  });
  function follow() {
    const { ed, scale } = view();
    const h = held;
    const x = h.clientX - lanes.getBoundingClientRect().left;
    let by = (x - h.x) / scale;
    guide.hidden = true;
    const ends = h.how === 'move' ? (h.lane === 'clips' ? [] : [h.span.start, h.span.end]) : [h.how === 'left' ? h.span.start : h.span.end];
    let best = view().snap === false ? 0 : 8 / scale;
    for (const end of ends) for (const edge of h.edges) {
      const off = edge - (end + (x - h.x) / scale);
      if (Math.abs(off) < best) { best = Math.abs(off); by = (x - h.x) / scale + off; guide.hidden = false; guide.style.left = `${view().label + edge * scale}px`; }
    }
    let [start, end] = [h.span.start + by, h.span.end + by];
    if (h.group) {
      const step = clamp(by, ...h.group.room);
      [start, end] = [h.span.start + step, h.span.end + step];
      for (const el of h.group.bars()) if (el !== h.el) el.style.transform = `translateX(${step * scale}px)`;
    } else if (h.lane !== 'clips') [start, end] = reach(h.span, h.how, by);
    else if (h.how !== 'move') {
      const clip = ed.clips[h.span.i];
      const most = clip.kind === 'image' ? Infinity : ed.sources.get(clip.src).duration;
      const back = clip.kind === 'image' ? Infinity : clip.in / clip.speed;
      start = h.how === 'left' ? clamp(start, h.span.start - back, h.span.end - SHORTEST) : h.span.start;
      end = h.how === 'right' ? clamp(end, h.span.start + SHORTEST, h.span.end + (most - clip.out) / clip.speed) : h.span.end;
    } else {
      h.over = slotOf(ed.clips, h.span.i, (x - view().label) / scale);
      const rest = ed.clips.filter((_, i) => i !== h.span.i);
      const at = startOf(rest, h.over) + (h.over >= h.span.i ? h.span.end - h.span.start : 0);
      guide.hidden = h.over === h.span.i;
      guide.style.left = `${view().label + at * scale}px`;
    }
    h.by = h.how === 'right' ? end - h.span.end : start - h.span.start;
    h.el.style.left = `${start * scale}px`;
    h.el.style.width = `${Math.max(5, (end - start) * scale - 2)}px`;
    label.textContent = h.how === 'move' ? (h.lane === 'clips' ? `Pang-${h.over + 1}` : `${Math.max(0, start).toFixed(1)}s`) : `${(end - start).toFixed(1)}s`;
    label.hidden = false;
    label.style.left = `${view().label + Math.max(0, h.how === 'right' ? end : start) * scale}px`;
    label.style.top = `${h.el.closest('.lane').offsetTop}px`;
  }
  const edge = () => { // the timeline moves along when the pointer is at its side
    if (!held?.moved) return;
    const r = box.getBoundingClientRect();
    const step = held.clientX > r.right - 34 ? 9 : held.clientX < r.left + view().label + 24 ? -9 : 0;
    if (step) { const before = box.scrollLeft; box.scrollLeft += step; if (box.scrollLeft !== before) follow(); }
    held.timer = requestAnimationFrame(edge);
  };
  addEventListener('pointermove', (e) => {
    if (!held || e.pointerId !== held.pointer) return;
    held.clientX = e.clientX;
    if (!held.moved) {
      if (Math.abs(xIn(e) - held.x) < 4) return;
      held.moved = true;
      held.el.classList.add('held');
      box.setPointerCapture?.(e.pointerId);
      view().ed.player.pause();
      held.timer = requestAnimationFrame(edge);
    }
    e.preventDefault();
    follow();
  });
  function end(e, keep) {
    if (!held || (e && e.pointerId !== held.pointer)) return;
    const { el, lane, id, how, by, over, moved, timer, group } = held;
    held = null;
    cancelAnimationFrame(timer);
    guide.hidden = label.hidden = true;
    el.classList.remove('held');
    if (!moved) return void draw();
    justMoved = true;
    setTimeout(() => { justMoved = false; }, 60);
    if (group) return void group.move(keep ? by : 0);
    const { ed } = view();
    const now = keep ? place(ed, lane, id, how, by, over) : null;
    choose(lane, id);
    if (now !== null) done(lane, how, id);
  }
  addEventListener('pointerup', (e) => end(e, true));
  addEventListener('pointercancel', (e) => end(e, false));
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && held) { held.moved = true; end(null, false); } });
  box.addEventListener('click', (e) => { if (justMoved) { justMoved = false; e.stopImmediatePropagation(); } }, true);

  box.addEventListener('wheel', (e) => { if (!e.ctrlKey && !e.metaKey) return; e.preventDefault(); zoom(e.deltaY < 0 ? 1.2 : 1 / 1.2, e.clientX); }, { passive: false });
  let apart = 0; // two fingers
  const gap = (t) => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
  box.addEventListener('touchstart', (e) => { apart = e.touches.length === 2 ? gap(e.touches) : 0; if (apart) end(null, false); }, { passive: true });
  box.addEventListener('touchmove', (e) => {
    if (!apart || e.touches.length !== 2) return;
    e.preventDefault();
    const now = gap(e.touches);
    if (Math.abs(now / apart - 1) < 0.04) return;
    zoom(now / apart, (e.touches[0].clientX + e.touches[1].clientX) / 2);
    apart = now;
  }, { passive: false });
  return { get holding() { return Boolean(held); } }; // the parts are not drawn anew then, or the finger loses the one it holds
}
