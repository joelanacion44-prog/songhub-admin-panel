// The sound of a drawn scene: short sounds of what happens in it. Nothing goes on under the whole scene and nothing is longer than a second: the owner does not want long sounds. All of it is made on the device, so nothing is fetched and nothing has to be paid.
import { halvesOf } from './two-beats.js';
import { heardAt } from './doings.js';
import { moveOf } from './held.js';
import { RATE as SFX, SOUND_KINDS, synth } from './sfx.js';
const RATE = 48000;

// What is heard, from the plan of stage.js. Pure, so it can be tested: { events: [[seconds, name]] }.
export function soundsOf(plan, seconds) {
  const { at = 'plain', act, items = [] } = plan;
  const events = [];
  const beat = (i) => 0.35 + i * Math.min(1.15, seconds * 0.19); // when stage.js shows the things
  items.forEach((key, i) => {
    const own = [[/🐕|🐶|🐩/u, 'bark'], [/🐈|🐱/u, 'meow'], [/🐖/u, 'oink'], [/🐐|🐑|🐏/u, 'baa'], [/🐸/u, 'ribbit'], [/🦆/u, 'quack'], [/🚗|🚌|🚕|🛺|🚚|🏍|🛵/u, 'horn'], [/🪙|💰/u, 'coin'], [/💧|🚿|☔/u, 'drop'], [/🐘/u, 'trumpet'], [/🐦|🐤|🐥|🦜|🦅|🦉/u, 'chirp'],
      [/📱|📞|☎/u, 'ring'], [/🌊|🐋|🐳|🐬|🐟|🐠|🦈/u, 'splash'], [/🎁|🏆|💎|👑|❤|🌟|⭐|✨/u, 'shine'], [/🎵|🎶|🎸|🎹|🎤|🎷|🎺|🎻|🥁/u, 'tune'], [/🔨|🪓|🪵|🚪/u, 'knock'], [/📖|📚|📝|📄|📰|🧾/u, 'paper']].find(([words]) => words.test(key))?.[1];
    if (!plan.quiet) events.push([beat(i), 'pop']); // a story with sounds of its own needs no cartoon pops
    if (own && !plan.quiet && beat(i) + 0.5 < seconds) events.push([beat(i) + 0.3, own]);
  });
  if (at !== 'sky' && at !== 'space') events.push(...heardAt(act, seconds)); if (!plan.host) events.push(...deedsHeard(plan, seconds));
  return { events: plan.tail ? [] : events.sort((a, b) => a[0] - b[0]) }; // the last scene ends without steps, bangs and pops
}

// What is heard of a deed, and of a thing that is picked up, put down, given or dropped: at the very moment it is seen. [when it comes first, how often after that (0: once), the kind of sfx.js, how loud].
const DEEDS = { sprinkle: [0.3, 0, 'Tubig', 0.3], count: [0.3, 1.18, 'Papel', 0.26], fix: [0.4, 1.5, 'Bakal', 0.26], toss: [1.75, 3.6, 'Kalabog', 0.36], selfie: [1, 0, 'Shutter', 0.42], game: [0.4, 0.9, 'Click', 0.22], sew: [0.4, 2.8, 'Damit', 0.24], give: [0.6, 0, 'Damit', 0.26], bike: [0.3, 0, 'Bell ng bisikleta', 0.3], boat: [0.4, 2.51, 'Tubig', 0.4], swim: [0.3, 1.85, 'Tubig', 0.42], ball: [0.02, 0, 'Plok', 0.3], hug: [0.35, 0, 'Yakap', 0.5], sit_down: [0.75, 0, 'Damit', 0.3], stand_up: [0.6, 0, 'Damit', 0.3], bow: [0.4, 0, 'Damit', 0.26], stretch: [0.3, 3.6, 'Damit', 0.26], punch: [0.36, 0.9, 'Suntok', 0.45], push: [0.25, 1.9, 'Tulak at hila', 0.4], pull: [0.25, 1.9, 'Tulak at hila', 0.4], open: [0.45, 0, 'Bumukas na pinto', 0.5], drink: [1.1, 3, 'Lunok', 0.3], fall: [0.75, 0, 'Kalabog', 0.5], palm: [0.42, 0, 'Pop', 0.2] };
const THINGS = { pick: ['Dinampot', 0.4], put: ['Inilapag', 0.5], give: ['Damit', 0.34], drop: ['Nahulog ang gamit', 0.55] }; const GLASS = /☕|🍵|🥛|🍷|🍶|🏺|🔮|🍽|🪞|🍼|🥤|🍺/u;
function deedsHeard(plan, seconds) {
  const out = []; const deed = DEEDS[plan.act]; if (deed) { const [from, every, kind, loud] = deed; for (let t = from; t < seconds - 0.25; t += every || 1e9) out.push([t, `~${kind}|${loud}`]); }
  const move = (plan.items || []).length ? moveOf(plan.say || '') : null; if (move) { const when = 0.25 + move.at * (plan.spoken || seconds * 0.8) + { pick: 0.05, put: 0.5, give: 0.4, drop: 0.58 }[move.kind]; const [kind, loud] = move.kind === 'drop' && GLASS.test(plan.items[0]) ? ['Basag na salamin', 0.5] : THINGS[move.kind]; if (when < seconds - 0.2) out.push([when, `~${kind}|${loud}`]); }
  return out;
}
function deedSound(c, out, at, name, n) { const [kind, loud] = name.slice(1).split('|'); const k = SOUND_KINDS.indexOf(kind); if (k < 0) return; const samples = synth(`${k}-${3 + (n % 4)}`); const buffer = new AudioBuffer({ length: samples.length, sampleRate: SFX }); buffer.copyToChannel(samples, 0); const g = c.createGain(); g.gain.value = Number(loud); const s = Object.assign(c.createBufferSource(), { buffer }); s.connect(g).connect(out); s.start(at); }
let noise = null; // two seconds of it, used by everything
function noiseBuffer(c) {
  if (!noise) {
    noise = new AudioBuffer({ length: RATE * 2, sampleRate: RATE });
    const d = noise.getChannelData(0);
    let seed = 7;
    for (let i = 0; i < d.length; i++) { seed = (seed * 16807) % 2147483647; d[i] = (seed / 2147483647) * 2 - 1; }
  }
  return Object.assign(c.createBufferSource(), { buffer: noise, loop: true });
}
const filter = (c, type, frequency, Q = 0.7) => { const f = c.createBiquadFilter(); f.type = type; f.frequency.value = frequency; f.Q.value = Q; return f; };
const chain = (...nodes) => nodes.reduce((a, b) => a.connect(b));
function hush(c, out, at, long, level, ...filters) { // a piece of noise with a soft end
  const g = c.createGain();
  g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(level, at + Math.min(0.02, long / 4)); g.gain.exponentialRampToValueAtTime(0.0005, at + long);
  const n = noiseBuffer(c);
  chain(n, ...filters, g, out);
  n.start(at, (at * 7.3) % 1.9); n.stop(at + long);
}
function tone(c, out, at, long, level, path, type = 'sine', ...filters) { // path: [[share of the time, frequency]]
  const o = c.createOscillator();
  o.type = type;
  path.forEach(([p, f], i) => (i ? o.frequency.exponentialRampToValueAtTime(f, at + p * long) : o.frequency.setValueAtTime(f, at)));
  const g = c.createGain();
  g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(level, at + Math.min(0.03, long / 5)); g.gain.setValueAtTime(level, at + long * 0.6); g.gain.exponentialRampToValueAtTime(0.0005, at + long);
  chain(o, ...filters, g, out);
  o.start(at); o.stop(at + long + 0.02);
}
const EVENTS = {
  pop: (c, o, t) => tone(c, o, t, 0.1, 0.13, [[0, 420], [1, 980]]),
  step: (c, o, t) => hush(c, o, t, 0.08, 0.16, filter(c, 'lowpass', 520)),
  bark: (c, o, t) => [0, 0.27].forEach((d) => { tone(c, o, t + d, 0.13, 0.16, [[0, 330], [0.3, 520], [1, 210]], 'sawtooth', filter(c, 'bandpass', 800, 1.4)); hush(c, o, t + d, 0.1, 0.08, filter(c, 'bandpass', 1100, 1)); }),
  meow: (c, o, t) => tone(c, o, t, 0.6, 0.1, [[0, 520], [0.35, 820], [1, 430]], 'sawtooth', filter(c, 'bandpass', 1300, 2)),
  oink: (c, o, t) => [0, 0.22].forEach((d) => tone(c, o, t + d, 0.15, 0.14, [[0, 190], [0.5, 280], [1, 170]], 'square', filter(c, 'bandpass', 700, 1.6))),
  baa: (c, o, t) => { for (let k = 0; k < 7; k++) tone(c, o, t + k * 0.085, 0.08, 0.1, [[0, 410], [1, 370]], 'sawtooth', filter(c, 'bandpass', 1000, 1.6)); },
  ribbit: (c, o, t) => [0, 0.16].forEach((d) => { for (let k = 0; k < 5; k++) tone(c, o, t + d + k * 0.022, 0.02, 0.14, [[0, 260 + d * 500], [1, 300 + d * 500]], 'square', filter(c, 'lowpass', 1300)); }),
  quack: (c, o, t) => [0, 0.24].forEach((d) => tone(c, o, t + d, 0.16, 0.12, [[0, 420], [1, 260]], 'sawtooth', filter(c, 'bandpass', 1200, 3))),
  horn: (c, o, t) => [0, 0.24].forEach((d) => [392, 494].forEach((f) => tone(c, o, t + d, 0.17, 0.045, [[0, f], [1, f]], 'square', filter(c, 'lowpass', 1800)))),
  coin: (c, o, t) => [[0, 988], [0.08, 1319]].forEach(([d, f]) => tone(c, o, t + d, d ? 0.4 : 0.09, 0.075, [[0, f], [1, f]], 'triangle')),
  trumpet: (c, o, t) => { tone(c, o, t, 0.8, 0.11, [[0, 420], [0.3, 800], [0.7, 860], [1, 520]], 'sawtooth', filter(c, 'bandpass', 1500, 1)); hush(c, o, t, 0.6, 0.05, filter(c, 'bandpass', 1800, 1)); },
  chirp: (c, o, t) => [0, 0.14, 0.28].forEach((d) => tone(c, o, t + d, 0.1, 0.08, [[0, 2700], [0.5, 3700], [1, 2500]])),
  ring: (c, o, t) => { for (let k = 0; k < 8; k++) tone(c, o, t + k * 0.08, 0.075, 0.07, [[0, k % 2 ? 1250 : 1560], [1, k % 2 ? 1250 : 1560]]); },
  splash: (c, o, t) => { hush(c, o, t, 0.9, 0.24, filter(c, 'bandpass', 1300, 0.5)); [0.2, 0.33, 0.5].forEach((d) => tone(c, o, t + d, 0.08, 0.06, [[0, 500 + d * 900], [1, 1300]])); },
  shine: (c, o, t) => [1047, 1319, 1568, 2093].forEach((f, k) => tone(c, o, t + k * 0.07, 0.4, 0.045, [[0, f], [1, f]])),
  tune: (c, o, t) => [523, 659, 784, 659].forEach((f, k) => tone(c, o, t + k * 0.17, 0.26, 0.08, [[0, f], [1, f]], 'triangle')),
  knock: (c, o, t) => [0, 0.2].forEach((d) => { tone(c, o, t + d, 0.09, 0.26, [[0, 230], [1, 105]]); hush(c, o, t + d, 0.04, 0.14, filter(c, 'bandpass', 1300, 1)); }),
  paper: (c, o, t) => [0, 0.13].forEach((d) => hush(c, o, t + d, 0.15, 0.13, filter(c, 'highpass', 2700))),
  drop: (c, o, t) => [0, 0.21].forEach((d) => tone(c, o, t + d, 0.09, 0.12, [[0, 700], [1, 1500]])),
};

// The whole sound of a scene as one buffer, or null when nothing would be heard.
export async function ambienceOf(plan, seconds) {
  const events = halvesOf(plan, seconds).flatMap(([half, from, long]) => soundsOf(half, long).events.map(([at, name]) => [at + from, name])); // the sounds of both halves, each in its time
  if (!events.length) return null;
  const c = new OfflineAudioContext(2, Math.ceil(seconds * RATE), RATE);
  const out = c.createGain();
  out.gain.setValueAtTime(0, 0); out.gain.linearRampToValueAtTime(0.9, 0.12); // no click where two scenes meet
  out.gain.setValueAtTime(0.9, Math.max(0.12, seconds - 0.18)); out.gain.linearRampToValueAtTime(0, seconds);
  const limit = c.createDynamicsCompressor();
  limit.threshold.value = -10;
  chain(out, limit, c.destination);
  events.forEach(([t, name], n) => { if (name.startsWith('~')) deedSound(c, out, t, name, n); else EVENTS[name](c, out, t); });
  return c.startRendering();
}
