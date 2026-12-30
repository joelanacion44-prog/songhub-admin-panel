// The thrill in a scene: a camera that hits, pushes and shakes, and a red edge that beats at the peak, over any scene while it is made. Drawings, AI pictures and films all go through it.
const { sin, cos, PI, min, max, abs, floor } = Math;
const TAU = PI * 2;
const rnd = (n) => { const v = sin(n * 127.1 + 311.7) * 43758.5453; return v - floor(v); };
const out3 = (t) => 1 - (1 - min(1, max(0, t))) ** 3;

// What a scene does in the story: hook, build, peak (about three quarters on) or end.
export const roleOf = (i, n) => (i === 0 ? 'hook' : i === n - 1 && n > 2 ? 'end' : n > 3 && i >= floor(n * 0.6) && i <= floor(n * 0.6) + max(0, floor(n / 8)) ? 'peak' : 'build');

// Gives (ctx, w, h, t) that works over a finished frame. power: 1 for thrill, 0.4 for a little.
// calm: the scene has cuts and a camera of its own, so there is only one push at the beginning of the hook and of the peak.
export function lensOf({ i, n, seconds, power = 1, calm = false }) {
  const role = roleOf(i, n); const hot = role === 'peak' || role === 'hook'; const copy = document.createElement('canvas'); const c = copy.getContext('2d');
  const step = calm ? 999 : role === 'peak' ? 1.1 : role === 'hook' ? 1.35 : 2; const side = i % 2 ? 1 : -1;
  if (calm && (!hot || !i)) return () => {};
  return (ctx, w, h, t) => {
    if (copy.width !== w || copy.height !== h) { copy.width = w; copy.height = h; }
    c.drawImage(ctx.canvas, 0, 0);
    const beat = floor(t / step); const since = t - beat * step; const hit = beat === 0 ? (1 - out3(since / 0.42)) * (hot ? 1 : 0.6) : (1 - out3(since / 0.5)) * (hot ? 0.55 : 0.32);
    // Closer on every beat, never still, and thrown a little by each hit.
    const push = (role === 'end' ? 0.12 * (1 - t / seconds) : 0.13 * (t / seconds)) * power; const zoom = 1.03 + push + hit * 0.13 * power;
    const jolt = hit * (hot ? 0.02 : 0.009) * power; const breath = 0.0035 * power;
    const x = w * (sin(t * 1.3 + i) * breath + sin(t * 61) * jolt + side * 0.012 * power * sin((t / seconds) * PI)); const y = h * (cos(t * 1.7 + i) * breath + cos(t * 53) * jolt * 0.7);
    const turn = (sin(t * 0.8 + i) * 0.004 + sin(t * 47) * jolt * 0.35 + side * hit * 0.012) * power;
    ctx.save(); ctx.fillStyle = '#05070f'; ctx.fillRect(0, 0, w, h); ctx.translate(w / 2 + x, h / 2 + y); ctx.rotate(turn); const z = zoom + abs(turn) * 1.2; ctx.scale(z, z); ctx.drawImage(copy, -w / 2, -h / 2);
    if (hit > 0.25 && hot) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = (hit - 0.25) * 0.3 * power; const d = w * 0.02 * hit; ctx.drawImage(copy, -w / 2 - d, -h / 2); ctx.drawImage(copy, -w / 2 + d, -h / 2); }
    ctx.restore(); ctx.save();
    // Lines that rush to the middle with a hit.
    if (hit > 0.12 && (hot || beat === 0)) { ctx.globalCompositeOperation = 'source-over'; ctx.translate(w / 2, h * 0.46); ctx.fillStyle = '#fff'; const far = Math.hypot(w, h) / 2; for (let k = 0; k < 46; k++) { const a = (k / 46) * TAU + rnd(k + beat * 13) * 0.12; const from = far * (0.62 + rnd(k * 7 + beat) * 0.3); ctx.globalAlpha = min(0.75, hit * 0.8) * power; const wide = far * 0.011 * (0.4 + rnd(k * 3)); ctx.beginPath(); ctx.moveTo(cos(a) * from, sin(a) * from); ctx.lineTo(cos(a) * far * 1.1 - sin(a) * wide, sin(a) * far * 1.1 + cos(a) * wide); ctx.lineTo(cos(a) * far * 1.1 + sin(a) * wide, sin(a) * far * 1.1 - cos(a) * wide); ctx.fill(); } }
    ctx.restore(); ctx.save();
    // At the peak the edge beats like a heart, in red. Elsewhere nothing lies over the picture: no sparks, no tint, no dark corners.
    if (role === 'peak') { const pulse = max(0, sin(t * 7.2)) ** 6; const g = ctx.createRadialGradient(w / 2, h * 0.47, min(w, h) * 0.62, w / 2, h * 0.47, Math.hypot(w, h) * 0.58); g.addColorStop(0, 'rgba(190,0,16,0)'); g.addColorStop(1, `rgba(190,0,16,${0.12 + 0.4 * pulse})`); ctx.globalAlpha = power; ctx.fillStyle = g; ctx.fillRect(0, 0, w, h); }
    ctx.restore();
  };
}
// The sounds that go with it. starts: where each scene begins. Returns [{ kind, start, volume }].
export function thrillSounds(starts, total, power = 1) {
  const n = starts.length; const list = [{ kind: 'Boom', start: 0.02, volume: 0.6 }];
  starts.forEach((at, i) => { if (!i) return; const role = roleOf(i, n); if (role === 'peak' && roleOf(i - 1, n) !== 'peak') { list.push({ kind: 'Baligtad', start: max(0, at - 1.1), volume: 0.5 }, { kind: 'Sub drop', start: at, volume: 0.7 }, { kind: 'Tibok ng puso', start: at + 0.9, volume: 0.65 }); } else if (role === 'end') list.push({ kind: 'Dun dun dun', start: max(0, total - 1.9), volume: 0.45 }, { kind: 'Whoosh', start: max(0, at - 0.1), volume: 0.35 }); else list.push({ kind: i % 3 === 0 ? 'Boom' : 'Whoosh', start: max(0, at - 0.08), volume: 0.32 }); });
  return list.filter((s) => s.start < total - 0.2).map((s) => ({ ...s, volume: Math.round(s.volume * power * 100) / 100 }));
}
// Is it a story to be afraid in? Two different words of the kind have to be there, so that one "dark chocolate" in a recipe is not enough. Only then faces are frightened and something may jump out by itself; never in advice, news or for children.
const FEAR = ['anino', 'multo', 'aswang', 'dilim|madilim', 'patay|namatay|bangkay', 'nawala|naglaho|nawawala', 'kakaiba\\w*', 'lihim', 'misteryo\\w*', 'takot|natakot|nakakatakot', 'sumigaw|sigaw', 'kaluluwa', 'sumpa', 'bulong|bumulong', 'hatinggabi|hating-gabi', 'kabaong|sementeryo|libingan', 'sinundan|sumusunod', 'halimaw', 'duguan', 'huwag kang|huwag mong', 'shadows?', 'ghosts?', 'haunt\\w*', 'darkness|in the dark', 'vanish\\w*|disappear\\w*', 'secrets?', 'myster\\w*', 'scream\\w*', 'curse\\w*', 'whisper\\w*', 'midnight', 'monsters?', 'dead|died|corpse', 'creep\\w*|terrif\\w*|horr\\w*', 'detective', 'nobody|no one', 'missing', 'follow\\w*', 'erased?'].map((w) => new RegExp(`\\b(${w})\\b`, 'i'));
export const isDark = (text, content = '') => !['kids', 'news', 'tips', 'advice', 'recipe'].includes(content) && FEAR.filter((r) => r.test(text)).length >= 2;
