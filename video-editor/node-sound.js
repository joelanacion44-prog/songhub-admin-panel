// The sounds of the Nodes page in the hacker look: short, soft, made on the device out of plain tones. They play in a sound graph of their own, so nothing of them can come into a video.
const KEY = 'nodes-sound'; const LEVELS = { off: 0, low: 0.18, mid: 0.4, high: 0.8 }; const NEXT = { low: 'mid', mid: 'high', high: 'off', off: 'low' }; export const NAMES = { off: 'Patay', low: 'Mahina', mid: 'Katamtaman', high: 'Malakas' };
export const levelNow = () => { try { const v = localStorage.getItem(KEY); return Object.hasOwn(LEVELS, v ?? '') ? v : 'mid'; } catch { return 'mid'; } };
// Each sound: [shape, from Hz, to Hz, begins at, lasts, how loud]. 'noise' is a breath of noise, from and to are what the filter lets through.
export const SOUNDS = {
  key: [['square', 1900, 1500, 0, 0.018, 0.16], ['noise', 5200, 3800, 0, 0.014, 0.2]], tap: [['square', 980, 1240, 0, 0.035, 0.2]],
  start: [['sawtooth', 90, 520, 0, 0.42, 0.2], ['square', 440, 440, 0.4, 0.07, 0.2], ['square', 660, 660, 0.49, 0.07, 0.2], ['square', 990, 990, 0.58, 0.14, 0.22]],
  now: [['square', 520, 780, 0, 0.05, 0.22], ['square', 780, 780, 0.07, 0.03, 0.14]], ok: [['triangle', 880, 880, 0, 0.07, 0.5], ['triangle', 1320, 1320, 0.075, 0.13, 0.5]],
  bad: [['sawtooth', 196, 150, 0, 0.16, 0.32], ['sawtooth', 147, 104, 0.19, 0.26, 0.34]], ping: [['sine', 1560, 1480, 0, 0.17, 0.5], ['sine', 780, 760, 0, 0.09, 0.22]],
  done: [[523, 0], [659, 0.1], [784, 0.2], [1047, 0.3], [1568, 0.44]].map(([f, at], i) => ['triangle', f, f, at, i === 4 ? 0.42 : 0.13, 0.52]).concat([['noise', 1200, 7000, 0.28, 0.4, 0.07]]),
  warn: [['triangle', 740, 740, 0, 0.1, 0.45], ['triangle', 740, 740, 0.16, 0.14, 0.45]], stop: [['sawtooth', 420, 70, 0, 0.36, 0.22]],
};
export const longOf = (name) => Math.max(...SOUNDS[name].map(([, , , at, long]) => at + long));
let hiss = null;
export function build(ctx, out, name, when) {
  for (const [shape, from, to, at, long, loud] of SOUNDS[name]) {
    const t = when + at; const gain = ctx.createGain(); gain.gain.setValueAtTime(0.0001, t); gain.gain.exponentialRampToValueAtTime(loud, t + Math.min(0.006, long / 4)); gain.gain.exponentialRampToValueAtTime(0.0001, t + long); gain.connect(out); let source;
    if (shape === 'noise') { if (hiss?.sampleRate !== ctx.sampleRate) { hiss = new AudioBuffer({ length: ctx.sampleRate, sampleRate: ctx.sampleRate }); const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } source = ctx.createBufferSource(); source.buffer = hiss; const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 0.9; f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + long); source.connect(f); f.connect(gain); }
    else { source = ctx.createOscillator(); source.type = shape; source.frequency.setValueAtTime(from, t); source.frequency.exponentialRampToValueAtTime(to, t + long); const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = shape === 'sine' || shape === 'triangle' ? 9000 : 3200; source.connect(f); f.connect(gain); }
    source.start(t); source.stop(t + long + 0.02);
  }
}
let ctx = null; let master = null; let allowed = () => true; const last = {}; const GAP = { key: 35, tap: 60, ping: 70, now: 220 };
// A page may only sound after somebody touched it, so the graph is made then.
function wake() { if (ctx || levelNow() === 'off') { if (ctx?.state === 'suspended') ctx.resume().catch(() => {}); return; } try { ctx = new AudioContext({ latencyHint: 'interactive' }); master = ctx.createGain(); const calm = ctx.createDynamicsCompressor(); master.connect(calm); calm.connect(ctx.destination); master.gain.value = LEVELS[levelNow()]; } catch { ctx = null; } }
export function play(name) {
  if (!ctx || levelNow() === 'off' || !allowed() || ctx.state !== 'running') return false; if (document.hidden && !['done', 'bad'].includes(name)) return false; // out of sight it only tells how it ended
  if ([...document.querySelectorAll('video,audio')].some((v) => !v.paused && !v.muted && v.volume)) return false; /* never over a video that is being watched */ const now = performance.now(); if (now - (last[name] || -1e4) < (GAP[name] || 120)) return false; last[name] = now;
  build(ctx, master, name, ctx.currentTime + 0.01); if (['done', 'bad'].includes(name)) navigator.vibrate?.(name === 'done' ? [30, 50, 30] : 80); return true;
}
export function nextLevel() { const now = NEXT[levelNow()]; try { localStorage.setItem(KEY, now); } catch { /* only for now */ } wake(); if (master) master.gain.value = LEVELS[now]; if (now !== 'off') ctx?.resume().then(() => play('ok')).catch(() => {}); return now; }
export function setOff(off) { try { localStorage.setItem(KEY, off ? 'off' : 'mid'); } catch { /* only for now */ } if (!off) { wake(); if (master) master.gain.value = LEVELS.mid; } }
// when(): the page says whether the sounds belong to its look now.
export function startSounds(when) {
  if (window.top !== window || sessionStorage.getItem('editor-cloud')) return; allowed = when; for (const name of ['pointerdown', 'keydown']) addEventListener(name, wake, { capture: true, passive: true });
  document.addEventListener('click', (e) => { if (e.target.closest('.nodebar button,#viewAs button,.console-keys button,.step-switch,.sheet-tabs button,.steps button,.acts button,.node .open,.step-open,.more-list > *')) play('tap'); }, { capture: true });
}
