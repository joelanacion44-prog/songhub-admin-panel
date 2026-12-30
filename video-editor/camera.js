// The angles of the camera, for the scenes that are made and for any video. No page, so that the server can read the names.
export const ANGLES = {
  sinematik: 'Sari-sari, parang sine', mababa: 'Mababa, nakatingala', mataas: 'Mataas, nakayuko', likod: 'Sa likod ng balikat', tagilid: 'Tagiliran', tabingi: 'Nakatabingi, may kaba', ikot: 'Umiikot sa tauhan', drone: 'Drone mula sa itaas', mukha: 'Sobrang lapit sa mukha', kamay: 'Hawak-kamay, nanginginig',
};
export const LIGHTS = { sine: 'Sine, teal at orange', dilim: 'Madilim, may kaba', pula: 'Pulang panganib', ginto: 'Ginintuang hapon', neon: 'Neon sa gabi', multo: 'Malamig na multo' };
const { abs, cos, floor, max, min, PI, sin } = Math;
const ease = (t) => { const k = min(1, max(0, t)); return k * k * (3 - 2 * k); };
// Which angle a scene gets. With "sinematik" the story decides: close at the hook, uneasy before the peak, from above at the end.
export function angleOf(choice, i, n) {
  if (choice !== 'sinematik') return Object.hasOwn(ANGLES, choice) ? choice : '';
  if (i === 0) return 'mukha'; if (i === n - 1 && n > 2) return 'drone'; if (n > 3 && i === floor(n * 0.65)) return 'tabingi';
  return ['mababa', 'tagilid', 'ikot', 'mataas', 'likod', 'kamay'][(i - 1) % 6];
}
// Where a real camera stands in the 3D world, p: 0 to 1 through the shot. The person stands at 0,0,0 and looks to +z, the eyes at 2.4. roll in radians; back: the person looks away.
export function placeFor(angle, p, side, inside) {
  const k = ease(p); const go = (a, b) => a.map((v, i) => v + (b[i] - v) * k); const s = side; const near = inside ? 0.8 : 1;
  if (angle === 'mababa') return { eye: go([s * 1.5, inside ? 1 : 0.4, 4.7], [s * 0.7, inside ? 0.95 : 0.32, 3.7]), see: [0, inside ? 2 : 2.35, 0] };
  if (angle === 'mataas') return { eye: go([s * 2.3, 6.3 * near, 4.6], [s * 1.3, 5.4 * near, 3.9]), see: [0, 1.3, 0] };
  if (angle === 'likod') return { eye: go([s * 1.5, 2.95, 3.7], [s * 1.25, 2.9, 3.4]), see: [s * -1, 2.05, -5], back: true };
  if (angle === 'tagilid') return { eye: go([s * 4.2 * near, 2.2, 1], [s * 3.5 * near, 2.35, 0.7]), see: [0, 2.15, 0] };
  if (angle === 'tabingi') return { eye: go([s * 1.7, 1.5, 4.8], [s * 1, 1.75, 3.7]), see: [0, 2.15, 0], roll: s * (0.2 + 0.08 * k) };
  if (angle === 'ikot') { const a = s * (-1.05 + 2.1 * p); const far = 4.7 * near; return { eye: [sin(a) * far, 2.2 + 0.4 * sin(p * PI), cos(a) * far], see: [0, 2.05, 0] }; }
  if (angle === 'drone') return { eye: inside ? go([s * 2.6, 5.2, 6.2], [s * 1.2, 3.6, 5.4]) : go([s * 6, 13, 12.5], [s * 2.2, 6.6, 8.6]), see: [0, 1.1, -0.8] };
  if (angle === 'mukha') return { eye: go([s * 0.8, 2.5, 3.4], [s * 0.3, 2.5, 2.75]), see: [0, 2.42, 0] };
  if (angle === 'kamay') return { eye: go([s * 1.8, 2.1, 5.4], [s * 1.2, 2.2, 4.5]), see: [0, 2, 0], shaky: 1 };
  return null;
}
// The kind of view of the ink cartoon that belongs to an angle.
export const viewFor = (angle, kind) => ({ mukha: 'face', drone: 'wide', mababa: 'mid', tabingi: 'mid', kamay: 'mid', likod: 'mid', tagilid: 'mid', mataas: 'wide' }[angle] || kind);

// For drawings, AI pictures and films, where the camera cannot walk: the finished frame is bent, turned and moved as that angle would look. (ctx, w, h, t)
export function bendOf(angle, { i = 0, seconds = 5 } = {}) {
  if (!Object.hasOwn(ANGLES, angle) || angle === 'sinematik') return null; const copy = document.createElement('canvas'); const c = copy.getContext('2d'); const side = i % 2 ? -1 : 1; const STRIPS = 48;
  return (ctx, w, h, t) => {
    if (copy.width !== w || copy.height !== h) { copy.width = w; copy.height = h; } c.drawImage(ctx.canvas, 0, 0); const p = min(1, t / seconds); const k = ease(p); ctx.save(); ctx.fillStyle = '#05070f';
    const whole = (zoom, x = 0, y = 0, turn = 0) => { ctx.fillRect(0, 0, w, h); ctx.translate(w / 2 + x * w, h / 2 + y * h); ctx.rotate(turn); ctx.scale(zoom, zoom); ctx.drawImage(copy, -w / 2, -h / 2); };
    // Lines that run together: upwards when the camera looks up, downwards when it looks down, to a side when it stands there.
    const rows = (top, bottom) => { const s = h / STRIPS; for (let r = 0; r < STRIPS; r++) { const z = top + (bottom - top) * ((r + 0.5) / STRIPS); const wide = w / z; ctx.drawImage(copy, (w - wide) / 2, r * s, wide, s + 1, 0, r * s, w, s + 1); } };
    const columns = (left, right) => { const s = w / STRIPS; for (let r = 0; r < STRIPS; r++) { const z = left + (right - left) * ((r + 0.5) / STRIPS); const tall = h / z; ctx.drawImage(copy, r * s, (h - tall) / 2, s + 1, tall, r * s, 0, s + 1, h); } };
    if (angle === 'mababa') rows(1, 1.22 + 0.08 * k); else if (angle === 'mataas') rows(1.22 + 0.08 * k, 1); else if (angle === 'tagilid') columns(side > 0 ? 1.25 : 1, side > 0 ? 1 : 1.25);
    else if (angle === 'ikot') { const a = sin((p - 0.5) * PI) * side; columns(1 + 0.36 * max(0, a), 1 + 0.36 * max(0, -a)); }
    else if (angle === 'tabingi') whole(1.23, 0, 0, side * (0.08 + 0.045 * k)); else if (angle === 'mukha') whole(1.3 + 0.28 * k, 0, 0.1 + 0.05 * k); else if (angle === 'drone') whole(1.55 - 0.5 * k, 0, 0, side * 0.09 * (1 - k)); else if (angle === 'likod') whole(1.22 + 0.06 * k, side * 0.07, 0);
    else if (angle === 'kamay') whole(1.1, (sin(t * 5.3) + sin(t * 8.9 + 1)) * 0.006, (cos(t * 4.7) + sin(t * 9.7)) * 0.005, sin(t * 3.9) * 0.011);
    ctx.restore();
  };
}
// The light over a finished frame.
export function lightOver(kind) {
  if (!Object.hasOwn(LIGHTS, kind)) return null;
  return (ctx, w, h, t) => {
    const lay = (mode, alpha, fill) => { ctx.globalCompositeOperation = mode; ctx.globalAlpha = alpha; ctx.fillStyle = fill; ctx.fillRect(0, 0, w, h); }; const line = (list, x = 0, y = h) => { const g = ctx.createLinearGradient(0, 0, x, y); list.forEach(([at, colour]) => g.addColorStop(at, colour)); return g; }; const spot = (x, y, r, list) => { const g = ctx.createRadialGradient(x, y, 0, x, y, r); list.forEach(([at, colour]) => g.addColorStop(at, colour)); return g; }; ctx.save(); const far = Math.hypot(w, h);
    if (kind === 'sine') { lay('soft-light', 0.8, line([[0, '#ff9a3d'], [0.5, '#8a8a8a'], [1, '#0b6f86']])); lay('multiply', 0.3, spot(w / 2, h * 0.45, far * 0.6, [[0, '#ffffff'], [1, '#24364a']])); }
    if (kind === 'dilim') { lay('multiply', 0.86, spot(w * 0.5, h * 0.42, far * 0.52, [[0, '#f2e6d0'], [0.45, '#7682a8'], [1, '#0b1026']])); lay('soft-light', 0.4, '#203a7a'); }
    if (kind === 'pula') { const beat = 0.6 + 0.16 * abs(sin(t * 2.6)); lay('multiply', beat, line([[0, '#ff4a3a'], [0.55, '#a8202a'], [1, '#2a0410']])); lay('screen', 0.18, spot(w * 0.5, 0, h * 0.8, [[0, '#ff3b2a'], [1, '#00000000']])); }
    if (kind === 'ginto') { lay('soft-light', 0.85, line([[0, '#ffd27a'], [0.6, '#ff9d4a'], [1, '#7a3b52']])); lay('screen', 0.34, spot(w * 0.92, h * 0.08, far * 0.6, [[0, '#ffc46a'], [1, '#00000000']])); }
    if (kind === 'neon') { lay('multiply', 0.55, '#3b3a78'); lay('screen', 0.46, line([[0, '#ff2fa0'], [0.45, '#00000000']], w, 0)); lay('screen', 0.46, line([[0.55, '#00000000'], [1, '#12c8ff']], w, 0)); }
    if (kind === 'multo') { lay('saturation', 0.6, '#808080'); lay('multiply', 0.6, line([[0, '#cfe8ff'], [1, '#3a5a80']])); lay('screen', 0.2 + 0.05 * sin(t * 1.4), spot(w * 0.5, h, h * 0.7, [[0, '#9fd8ff'], [1, '#00000000']])); }
    ctx.restore();
  };
}

/* ---------- any video: moves on the clips ---------- */

export const MOVES = { sinematik: 'Sari-sari, parang sine', lapit: 'Dahan-dahang lapit', layo: 'Dahan-dahang layo', pan: 'Pan sa gilid', tabingi: 'Nakatabingi, may kaba', kamay: 'Hawak-kamay', orbit: 'Umiikot sa paksa (orbit)', drone: 'Bumababa mula sa itaas (crane)', dolly: 'Bumibilis na palapit (dolly)', latigo: 'Mabilis na hampas (whip)', suntok: 'Suntok sa bawat hiwa' };
// Keys for one clip. from: where it starts on the timeline; f: how strong, 0 to 1; each shot lasts about `every` seconds.
export function movesFor(kind, clip, long, f, n = 0, every = 3) {
  if (long < 0.5 || !Object.hasOwn(MOVES, kind)) return []; const base = clip.kind === 'image' ? 0 : clip.in; const key = (at, { zoom = 1, x = 0, y = 0, angle = 0 } = {}) => ({ t: base + min(long, max(0, at)) * clip.speed, zoom: Math.round(zoom * 1000) / 1000, x: Math.round(x), y: Math.round(y), angle: Math.round(angle * 10) / 10, opacity: 1 });
  const shots = max(1, Math.round(long / every)); const keys = []; const order = ['lapit', 'orbit', 'pan', 'drone', 'layo', 'dolly', 'tabingi', 'kamay'];
  for (let s = 0; s < shots; s++) {
    const [a, b] = [(long * s) / shots, (long * (s + 1)) / shots - (s < shots - 1 ? 0.04 : 0)]; const what = kind === 'sinematik' ? order[(n + s) % order.length] : kind; const side = (n + s) % 2 ? -1 : 1; const d = b - a;
    if (what === 'lapit') keys.push(key(a, { zoom: 1.04 }), key(b, { zoom: 1.1 + 0.34 * f, y: -14 * f }));
    else if (what === 'layo') keys.push(key(a, { zoom: 1.12 + 0.36 * f, y: -14 * f }), key(b, { zoom: 1.03 }));
    else if (what === 'pan') keys.push(key(a, { zoom: 1.2 + 0.14 * f, x: side * 90 * f }), key(b, { zoom: 1.2 + 0.14 * f, x: -side * 90 * f }));
    else if (what === 'tabingi') keys.push(key(a, { zoom: 1.18 + 0.22 * f, angle: side * 3 * f }), key(b, { zoom: 1.24 + 0.26 * f, angle: side * 9 * f }));
    else if (what === 'kamay') for (let i = 0, count = max(3, Math.round(d * 3)); i <= count; i++) keys.push(key(a + (d * i) / count, { zoom: 1.12, x: sin(i * 2.1 + n) * 16 * f, y: cos(i * 1.7 + s) * 13 * f, angle: sin(i * 1.3) * 1.3 * f }));
    else if (what === 'orbit') keys.push(key(a, { zoom: 1.24 + 0.16 * f, x: side * 80 * f, angle: side * 2.4 * f }), key(a + d / 2, { zoom: 1.3 + 0.24 * f }), key(b, { zoom: 1.24 + 0.16 * f, x: -side * 80 * f, angle: -side * 2.4 * f }));
    else if (what === 'drone') keys.push(key(a, { zoom: 1.3 + 0.26 * f, y: -100 * f }), key(b, { zoom: 1.12 + 0.06 * f, y: 26 * f }));
    else if (what === 'dolly') keys.push(key(a, { zoom: 1.04 }), key(a + d * 0.6, { zoom: 1.1 + 0.06 * f }), key(b, { zoom: 1.22 + 0.36 * f, y: -12 * f }));
    else if (what === 'latigo') keys.push(key(a, { zoom: 1.35, x: side * 260 * f }), key(a + min(0.22, d * 0.3), { zoom: 1.08 }), key(b, { zoom: 1.12 }));
    else keys.push(key(a, { zoom: 1.16 + 0.3 * f }), key(a + min(0.3, d * 0.4), { zoom: 1.03 }), key(b, { zoom: 1.08 }));
  }
  return keys.filter((k, i) => !i || k.t - keys[i - 1].t > 0.015);
}
// Which clips get the parallax look as well. A picture and a drawn scene need it; a filmed person moves by themself. depth: '' decides, 'all', 'off'.
export const deepens = (depth, clip, drawn) => depth !== 'off' && !clip.fx && !clip.cut && (depth === 'all' || clip.kind === 'image' || drawn);
