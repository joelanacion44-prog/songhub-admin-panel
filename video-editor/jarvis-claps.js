// Two claps, two snaps of the fingers or one whistle start Jarvis. The sound is measured on this device only: it is not kept and not sent anywhere. It listens only after it was switched on,
// only while it can be seen, and not while a video is being made or played.
const KEY = 'jarvis-claps'; const { abs, max, min, sqrt } = Math;
export const clapsOn = () => { try { return localStorage.getItem(KEY) === 'on'; } catch { return false; } };

// Takes the sound in pieces and gives 'clap', 'snap' or 'whistle' when one is complete. Pure, for the tests.
// A clap or snap is a knock that comes out of quiet, is over at once and is made of high sound; the thump of a table is low, and a spoken p or t goes on into a vowel. A whistle is one clean high tone that is held.
export function createDetector(rate) {
  const SIZE = Math.round(rate * 0.005); let block = new Float32Array(SIZE); let fill = 0; let before = 0; const past = []; let floor = 0.004; let n = 0; let knock = null; let first = null; let tone = { from: 0, last: 0, f: 0 }; let quiet = 0;
  function measure(b) { let sum = 0; let steep = 0; let crossings = 0; let prev = before; for (const v of b) { sum += v * v; steep += (v - prev) ** 2; if (v >= 0 !== prev >= 0) crossings += 1; prev = v; } before = prev; return { loud: sqrt(sum / b.length), high: sum > 0 ? sqrt(steep / sum) : 0, crossings }; }
  // high: 2 sin(pi f / rate) for a tone of f, so it tells how high the sound is as a whole
  const pitch = (high) => (Math.asin(min(1, high / 2)) * rate) / Math.PI;
  function step(m) {
    n += 1; const at = n * 0.005; past.push(m); if (past.length > 80) past.shift(); let out = '';
    /* a whistle: 60 ms at a time */
    if (n % 12 === 0 && past.length >= 12) { const last = past.slice(-12); const f = last.reduce((s, x) => s + x.crossings, 0) / 2 / 0.06; const as = pitch(last.reduce((s, x) => s + x.high * x.loud, 0) / max(1e-9, last.reduce((s, x) => s + x.loud, 0))); const loud = last.reduce((s, x) => s + x.loud, 0) / 12; const least = min(...last.map((x) => x.loud)); const clean = f > 750 && f < 3600 && abs(as - f) < f * 0.16 && loud > max(0.015, floor * 3) && least > loud * 0.35;
      if (clean && tone.from && at - tone.last < 0.13 && abs(f - tone.f) < tone.f * 0.3) { tone.last = at; tone.f = f; if (at - tone.from > 0.36 && at > quiet) { out = 'whistle'; quiet = at + 2; tone = { from: 0, last: 0, f: 0 }; first = null; } } else tone = clean ? { from: at, last: at, f } : { from: 0, last: 0, f: 0 }; }
    /* a knock: first the rise, then what is left of it a little later */
    const calm = past.slice(-7, -2).reduce((s, x) => max(s, x.loud), 0); if (!knock && m.loud > max(0.028, floor * 6) && calm < m.loud * 0.3) knock = { at, peak: m.loud, sum: 0, high: 0 };
    if (knock) { const age = at - knock.at; if (age < 0.02) { knock.peak = max(knock.peak, m.loud); knock.sum += m.loud; knock.high += m.high * m.loud; } if (age >= 0.09) { const rest = past.slice(-5).reduce((s, x) => s + x.loud, 0) / 5; const f = pitch(knock.high / max(1e-9, knock.sum)); const real = rest < knock.peak * 0.22 && f > 900; const k = knock; knock = null;
      if (real && at > quiet && !tone.from) { const gap = first ? k.at - first.at : 9; if (gap > 0.13 && gap < 0.9 && k.peak > first.peak * 0.25 && k.peak < first.peak * 4) { out = (f + first.f) / 2 > 3300 ? 'snap' : 'clap'; quiet = at + 2; first = null; } else first = { at: k.at, peak: k.peak, f }; } } }
    if (!knock) floor += (min(m.loud, 0.1) - floor) * (m.loud < floor ? 0.02 : 0.002); return out;
  }
  return { push(samples) { const out = []; for (const v of samples) { block[fill++] = v; if (fill === SIZE) { const got = step(measure(block)); if (got) out.push(got); fill = 0; } } return out; } };
}

// api: { heard(kind), failed(text), busy(): not now, changed() }. want(seen): called when the page is shown or hidden and when the work begins or ends.
export function createClaps(api) {
  let live = null; let opening = false; let seen = false; let lock = null;
  const playing = () => [...document.querySelectorAll('video,audio')].some((m) => !m.paused && !m.muted && m.currentTime > 0);
  function close() { live?.stream.getTracks().forEach((t) => t.stop()); live?.context.close(); live = null; lock?.release?.().catch(() => {}); lock = null; }
  async function open(asked) {
    if (live || opening) return; opening = true; let stream = null;
    try {
      if (!navigator.mediaDevices?.getUserMedia || !window.AudioWorkletNode) throw new Error('Hindi kaya ng browser na ito ang mikropono.');
      if (!asked) { const may = await navigator.permissions?.query({ name: 'microphone' }).catch(() => null); if (may && may.state !== 'granted') return; } // never a question by itself
      try { stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } }); } catch { throw new Error('Hindi mabuksan ang mikropono. Payagan ito sa browser.'); }
      const context = new AudioContext(); await context.audioWorklet.addModule('claps-worklet.js'); const detector = createDetector(context.sampleRate); const node = new AudioWorkletNode(context, 'claps', { numberOfOutputs: 0 }); node.port.onmessage = ({ data }) => { for (const kind of detector.push(data)) if (!api.busy() && !playing()) api.heard(kind); }; context.createMediaStreamSource(stream).connect(node);
      live = { stream, context }; if (context.state !== 'running') { const wake = () => context.resume().catch(() => {}); addEventListener('pointerdown', wake, { once: true }); } stream.getTracks()[0].addEventListener('ended', () => { close(); api.changed(); }); lock = await navigator.wakeLock?.request('screen').catch(() => null); if (!clapsOn() || !seen || document.hidden) close();
    } catch (error) { stream?.getTracks().forEach((t) => t.stop()); close(); if (asked) { localStorage.removeItem(KEY); api.failed(error.message); } else console.warn(error); } finally { opening = false; api.changed(); }
  }
  const want = (yes = seen) => { seen = yes; if (seen && clapsOn() && !document.hidden) open(false); else close(); }; document.addEventListener('visibilitychange', () => want());
  return { want, live: () => Boolean(live), async toggle() { if (clapsOn()) { localStorage.removeItem(KEY); close(); api.changed(); return; } localStorage.setItem(KEY, 'on'); seen = true; await open(true); } };
}
