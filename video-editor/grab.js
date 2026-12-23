// Moving things on the picture of the Live editor: one finger moves, two fingers (or the corner) change the size.
import { changed, moved } from './glide.js';
import { boxOf, hit } from './overlays.js';
import { locate, poseAt, withKey } from './timeline.js';

const clamp = (v, from, to) => Math.min(to, Math.max(from, v));
const LIMITS = { covers: [4, 120], graphics: [3, 40], overlays: [5, 150], clips: [0.2, 3] };

// canvas: the picture; home: the box around it; view(): { ed, busy, chosen }; choose(lane, id); edit(): puts the cursor in the words; done(text)
export function createGrab({ canvas, home, view, choose, edit, done }) {
  const make = (tag, className) => Object.assign(document.createElement(tag), { className, hidden: true });
  const frame = make('div', 'frame');
  const corner = document.createElement('i');
  frame.append(corner);
  const lines = [make('i', 'middle up'), make('i', 'middle across')];
  home.append(frame, ...lines);
  const fingers = new Map();
  let held = null; // { lane, id, from: what it was, at: where the fingers were, moved }
  let tapped = 0;

  function sizes() { // where the picture is inside its box
    const r = canvas.getBoundingClientRect();
    const fit = Math.min(r.width / canvas.width, r.height / canvas.height) || 1;
    return { left: r.left + (r.width - canvas.width * fit) / 2, top: r.top + (r.height - canvas.height * fit) / 2, fit };
  }
  const point = (e) => { const { left, top, fit } = sizes(); return [(e.clientX - left) / fit, (e.clientY - top) / fit]; };
  const spotOf = (ed, id) => { const t = ed.texts[id]; return t && ed.spots.find((s) => s.t === t); };
  const clipHere = (ed) => ed.clips[locate(ed.clips, ed.player.time).index];
  function under(ed, [x, y]) {
    const spot = ed.spots.findLast((s) => Math.abs(x - s.x) < s.wide / 2 + 6 && Math.abs(y - s.y) < s.high / 2 + 6);
    if (spot && ed.texts.includes(spot.t)) return ['graphics', String(ed.texts.indexOf(spot.t))];
    const over = hit(ed.shownOverlays.filter((o) => !o.tall), x, y, canvas.width, canvas.height);
    return over ? ['overlays', over.id] : null;
  }
  function valuesOf(ed, lane, id) {
    if (lane === 'graphics') { const t = ed.texts[id]; if (!t) return null; const m = moved(t, ed.player.time); return { x: m.x ?? 50, y: m.y, size: m.size, angle: m.angle || 0 }; }
    if (lane === 'overlays') { const found = ed.overlays.find((p) => p.id === id); const o = found && moved(found, ed.player.time); return o && { x: o.x, y: o.y, size: o.size, angle: o.angle }; }
    const c = clipHere(ed);
    if (!c) return null;
    const pose = poseAt(c, locate(ed.clips, ed.player.time).source);
    return { x: pose.x || 0, y: pose.y || 0, size: pose.zoom || 1, angle: pose.angle || 0 };
  }
  function set(ed, lane, id, { x, y, size, angle }) {
    if (lane === 'graphics') ed.sketch({ texts: ed.texts.map((t, i) => (i === Number(id) ? changed(t, { x, y, size, ...((angle || t.angle) && { angle }) }, ed.player.time) : t)) });
    else if (lane === 'overlays') ed.sketch({ overlays: ed.overlays.map((o) => (o.id === id ? changed(o, { x, y, size, angle }, ed.player.time) : o)) });
    else {
      const { source } = locate(ed.clips, ed.player.time);
      ed.sketch({ clips: ed.clips.map((c) => (c.id !== id ? c : c.keys?.length ? withKey(c, source, { ...poseAt(c, source), x, y, zoom: size }) : { ...c, x, y, zoom: size })) });
    }
  }
  // How far the picture of a clip can go, in pixels, for one unit of x and y.
  function room(ed, clip, zoom) {
    const { w, h } = ed.sources.get(clip.src);
    const [mw, mh] = (clip.rotate || 0) % 180 ? [h, w] : [w, h];
    const scale = Math[clip.fit === 'cover' ? 'max' : 'min'](canvas.width / mw, canvas.height / mh) * zoom;
    return [Math.abs(mw * scale - canvas.width) / 200, Math.abs(mh * scale - canvas.height) / 200];
  }
  function begin(ed, lane, id, corner = false) { held = { lane, id, corner, from: valuesOf(ed, lane, id), at: [...fingers.values()].map((p) => [...p]), moved: held?.moved || false }; if (!held.from) held = null; }

  function down(e) {
    const { ed, busy, chosen } = view();
    if (!ed || busy || e.button) return;
    fingers.set(e.pointerId, point(e));
    if (fingers.size > 2) return;
    if (fingers.size === 2) { // what is held, or the video itself
      if (held) begin(ed, held.lane, held.id); else { const c = clipHere(ed); choose('clips', c.id); begin(ed, 'clips', c.id); }
      e.preventDefault();
      return;
    }
    const isCorner = e.target === corner;
    const found = isCorner ? [chosen.lane, chosen.id] : under(ed, point(e));
    if (found) {
      ed.player.pause();
      if (chosen?.lane !== found[0] || chosen.id !== found[1]) choose(...found);
      begin(ed, ...found, isCorner);
    } else {
      const c = clipHere(ed);
      if (chosen?.lane === 'clips' && c && chosen.id === c.id && (valuesOf(ed, 'clips', c.id).size > 1.01)) begin(ed, 'clips', c.id);
      else tapped = -1;
    }
    e.target.setPointerCapture?.(e.pointerId);
  }
  function move(e) {
    if (!fingers.has(e.pointerId)) return;
    const { ed, busy } = view();
    fingers.set(e.pointerId, point(e));
    if (!held || busy) return;
    const now = [...fingers.values()];
    const { lane, id, from, at } = held;
    const { fit } = sizes();
    const middle = (p) => [p.reduce((s, q) => s + q[0], 0) / p.length, p.reduce((s, q) => s + q[1], 0) / p.length];
    const [[ax, ay], [bx, by]] = [middle(at), middle(now)];
    if (!held.moved && Math.hypot(now[0][0] - at[0][0], now[0][1] - at[0][1]) * fit < 4) return;
    held.moved = true;
    const next = { ...from };
    const [least, most] = LIMITS[lane === 'graphics' && ed.texts[id]?.kind === 'cover' ? 'covers' : lane];
    if (held.corner) {
      const [cx, cy] = [(from.x / 100) * canvas.width, (from.y / 100) * canvas.height];
      next.size = clamp(from.size * (Math.hypot(now[0][0] - cx, now[0][1] - cy) / Math.max(8, Math.hypot(at[0][0] - cx, at[0][1] - cy))), least, most);
    } else {
      if (now.length === 2 && at.length === 2) {
        const [a, b] = [at, now].map(([p, q]) => [Math.hypot(q[0] - p[0], q[1] - p[1]), Math.atan2(q[1] - p[1], q[0] - p[0])]);
        next.size = clamp(from.size * (b[0] / Math.max(8, a[0])), least, most);
        if (lane !== 'clips') { const turn = ((((from.angle + ((b[1] - a[1]) * 180) / Math.PI + 180) % 360) + 360) % 360) - 180; next.angle = Math.abs(turn) < 4 ? 0 : Math.round(turn); }
      }
      if (lane === 'clips') {
        const [rx, ry] = room(ed, clipHere(ed), next.size);
        next.x = rx > 0.05 ? clamp(from.x + (bx - ax) / rx, -100, 100) : 0;
        next.y = ry > 0.05 ? clamp(from.y + (by - ay) / ry, -100, 100) : 0;
      } else {
        const near = (v) => (Math.abs(v - 50) < 1.5 ? 50 : clamp(v, 0, 100)); // sticks to the middle
        next.x = near(from.x + ((bx - ax) / canvas.width) * 100);
        next.y = near(from.y + ((by - ay) / canvas.height) * 100);
      }
    }
    set(ed, lane, id, next);
    lines[0].hidden = lane === 'clips' || next.x !== 50;
    lines[1].hidden = lane === 'clips' || next.y !== 50;
  }
  function up(e) {
    if (!fingers.delete(e.pointerId)) return;
    const { ed } = view();
    if (fingers.size) { if (held) begin(ed, held.lane, held.id); return; }
    lines.forEach((l) => { l.hidden = true; });
    const was = held;
    held = null;
    if (was?.moved) { ed.commit(); done(was.lane === 'clips' ? 'Nabago ang puwesto ng video' : 'Nailipat'); tapped = 0; return; }
    if (e.type === 'pointercancel') return;
    if (was?.lane === 'graphics' && Date.now() - tapped < 400) { tapped = 0; edit(); return; }
    if (tapped === -1) choose(null);
    tapped = Date.now();
  }
  for (const el of [canvas, corner]) {
    el.addEventListener('pointerdown', down);
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    // Without this the page would scroll instead.
    for (const type of ['touchstart', 'touchmove']) el.addEventListener(type, (e) => { if (held && e.cancelable) e.preventDefault(); }, { passive: false });
  }
  return {
    get holding() { return Boolean(held?.moved); },
    draw() { // the line around what is chosen
      const { ed, chosen, busy } = view();
      let box = null;
      if (chosen?.lane === 'graphics') { const s = spotOf(ed, chosen.id); if (s) box = { cx: s.x, cy: s.y, bw: s.wide, bh: s.high, angle: s.angle }; } else if (chosen?.lane === 'overlays') {
        const o = ed.shownOverlays.find((p) => p.id === chosen.id && !p.tall);
        if (o) box = { ...boxOf(o, canvas.width, canvas.height, o.w, o.h), angle: o.angle };
      }
      frame.hidden = !box || busy || ed.player.playing;
      if (frame.hidden && lines.every((l) => l.hidden)) return;
      const { left, top, fit } = sizes();
      const base = home.getBoundingClientRect();
      const [x, y] = [left - base.left, top - base.top];
      if (box) Object.assign(frame.style, { left: `${x + box.cx * fit}px`, top: `${y + box.cy * fit}px`, width: `${box.bw * fit + 12}px`, height: `${box.bh * fit + 12}px`, transform: `translate(-50%,-50%) rotate(${box.angle}deg)` });
      Object.assign(lines[0].style, { left: `${x + (canvas.width * fit) / 2}px`, top: `${y}px`, height: `${canvas.height * fit}px` });
      Object.assign(lines[1].style, { left: `${x}px`, top: `${y + (canvas.height * fit) / 2}px`, width: `${canvas.width * fit}px` });
    },
  };
}
