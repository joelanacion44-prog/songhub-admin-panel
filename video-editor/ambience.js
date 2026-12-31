// The sound of a drawn scene: its place, its weather and what happens in it. All of it is made on the device, so nothing is fetched and nothing has to be paid.
import { heardAt } from './doings.js';
import { moveOf } from './held.js';
import { RATE as SFX, SOUND_KINDS, synth } from './sfx.js';
const RATE = 48000;
const INSIDE = new Set(['home', 'kitchen', 'school', 'office', 'hospital']);

// What is heard, from the plan of stage.js. Pure, so it can be tested: { beds: [name], events: [[seconds, name]] }.
export function soundsOf(plan, seconds) {
  const { at = 'plain', time, weather, act, items = [] } = plan;
  const wet = weather === 'rain' || weather === 'storm';
  const inside = INSIDE.has(at);
  const beds = []; const events = [];
  if (at === 'sea') beds.push('under'); else if (at === 'space') beds.push('space'); else if (wet) beds.push(inside ? 'rainFar' : 'rain');
  if (at === 'beach') beds.push('waves');
  if (at === 'market') beds.push('crowd');
  if (['street', 'city'].includes(at)) beds.push('traffic');
  if (['mountain', 'sky'].includes(at) || weather === 'snow') beds.push('wind');
  if (['farm', 'village', 'forest', 'mountain', 'beach'].includes(at) && !wet) beds.push(time === 'night' ? 'crickets' : at === 'beach' ? '' : 'birds');
  if (act === 'work' && (at === 'kitchen' || items.some((k) => /[🍳🍲🥘]/u.test(k)))) beds.push('sizzle');
  if ((act === 'work' && at === 'office') || act === 'type') beds.push('keys');
  if (act === 'cook') beds.push('sizzle');
  if (plan.hear) beds.splice(0, beds.length, ...(plan.hear === 'none' ? [] : [plan.hear, ...(wet && !plan.hear.startsWith('rain') ? [inside ? 'rainFar' : 'rain'] : [])])); // chosen for this scene
  const beat = (i) => 0.35 + i * Math.min(1.15, seconds * 0.19); // when stage.js shows the things
  items.forEach((key, i) => {
    const own = [[/🐓|🐔/u, 'rooster'], [/🐕|🐶|🐩/u, 'bark'], [/🐈|🐱/u, 'meow'], [/🐄|🐃|🐂/u, 'moo'], [/🐖/u, 'oink'], [/🐐|🐑|🐏/u, 'baa'], [/🐸/u, 'ribbit'], [/🦆/u, 'quack'], [/🚗|🚌|🚕|🛺|🚚|🏍|🛵/u, 'horn'], [/🔔|🛎|🏫|⛪/u, 'bell'], [/🪙|💰/u, 'coin'], [/⏰|⌛|⏱|⏲|🕰/u, 'tick'], [/⚡|🌩|⛈/u, 'thunder'], [/💧|🚿|☔/u, 'drop'], [/🐘/u, 'trumpet'], [/🦁|🐅|🐆|🐻|🦖|🐉/u, 'roar'], [/🐦|🐤|🐥|🦜|🦅|🦉/u, 'chirp'], [/🐝|🦟/u, 'buzz'], [/🚜|🚤/u, 'motor'], [/✈|🚀|🛸|🚁|💨|🌪/u, 'rush'], [/🚢|⛴/u, 'ship'],
      [/📱|📞|☎/u, 'ring'], [/🔥|🌋/u, 'fire'], [/🌊|🐋|🐳|🐬|🐟|🐠|🦈/u, 'splash'], [/🎁|🏆|💎|👑|❤|🌟|⭐|✨/u, 'shine'], [/🎵|🎶|🎸|🎹|🎤|🎷|🎺|🎻|🥁/u, 'tune'], [/🔨|🪓|🪵|🚪/u, 'knock'], [/📖|📚|📝|📄|📰|🧾/u, 'paper']].find(([words]) => words.test(key))?.[1];
    if (!plan.quiet) events.push([beat(i), 'pop']); // a story with sounds of its own needs no cartoon pops
    if (own && !plan.quiet && beat(i) + 0.5 < seconds) events.push([beat(i) + 0.3, own]);
  });
  if (weather === 'storm') for (let t = 0.1; t < seconds - 0.4; t += 2.7 * 2) events.push([t, 'thunder']);
  if (act === 'cheer' && !plan.quiet) events.push([0.15, 'tada'], [0.5, 'clap']);
  if (at !== 'sky' && at !== 'space') events.push(...heardAt(act, seconds)); if (!plan.host) events.push(...deedsHeard(plan, seconds));
  return { beds: [...new Set(beds.filter(Boolean))], events: plan.tail ? [] : events.sort((a, b) => a[0] - b[0]) }; // the last scene ends without steps, bangs and pops
}

// What is heard of a deed, and of a thing that is picked up, put down, given or dropped: at the very moment it is seen. [when it comes first, how often after that (0: once), the kind of sfx.js, how loud].
const DEEDS = { climb: [0.35, 0.65, 'Yabag sa kahoy', 0.32], sell: [0.2, 0, 'Prito', 0.34], grill: [0.2, 0, 'Prito', 0.34], sprinkle: [0.3, 0, 'Tubig', 0.3], count: [0.3, 1.18, 'Papel', 0.26], fix: [0.4, 1.5, 'Bakal', 0.26], toss: [1.75, 3.6, 'Kalabog', 0.36], selfie: [1, 0, 'Shutter', 0.42], game: [0.4, 0.9, 'Click', 0.22], sew: [0.4, 2.8, 'Damit', 0.24], give: [0.6, 0, 'Damit', 0.26], bike: [0.3, 0, 'Bell ng bisikleta', 0.3], motor: [0.1, 0, 'Dumaang motor', 0.42], drive: [0.1, 0, 'Umandar na kotse', 0.42], ride: [0.1, 0, 'Umandar na kotse', 0.42], boat: [0.4, 2.51, 'Tubig', 0.4], swim: [0.3, 1.85, 'Tubig', 0.42], ball: [0.02, 0, 'Plok', 0.3], propose: [0.9, 0, 'Magic', 0.3], hug: [0.35, 0, 'Yakap', 0.5], sit_down: [0.75, 0, 'Damit', 0.3], stand_up: [0.6, 0, 'Damit', 0.3], bow: [0.4, 0, 'Damit', 0.26], stretch: [0.3, 3.6, 'Damit', 0.26], sneak: [0.5, 1.96, 'Yabag sa kahoy', 0.3], punch: [0.36, 0.9, 'Suntok', 0.45], push: [0.25, 1.9, 'Tulak at hila', 0.4], pull: [0.25, 1.9, 'Tulak at hila', 0.4], open: [0.45, 0, 'Bumukas na pinto', 0.5], eat: [0.6, 3, 'Nguya', 0.24], drink: [1.1, 3, 'Lunok', 0.3], fall: [0.75, 0, 'Kalabog', 0.5], palm: [0.42, 0, 'Pop', 0.2] };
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
// Noise that goes on, and comes and goes so many times a second.
function startBed(c, out, level, slow, depth, ...filters) { const g = c.createGain(); g.gain.value = level; if (slow) { const o = c.createOscillator(); const d = c.createGain(); o.frequency.value = slow; d.gain.value = level * depth; o.connect(d).connect(g.gain); o.start(); } const n = noiseBuffer(c); chain(n, ...filters, g, out); n.start(); }
function pass(c, out, at) { // a car that comes and goes
  const g = c.createGain();
  g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(0.09, at + 0.9); g.gain.linearRampToValueAtTime(0, at + 2);
  const n = noiseBuffer(c);
  chain(n, filter(c, 'bandpass', 700, 0.6), g, out);
  n.start(at); n.stop(at + 2);
}
const BEDS = {
  rain: (c, o, s) => { startBed(c, o, 0.16, 0.3, 0.15, filter(c, 'highpass', 900), filter(c, 'lowpass', 7500)); startBed(c, o, 0.1, 0, 0, filter(c, 'lowpass', 420)); for (let t = 0.05; t < s - 0.1; t += 0.11 + ((t * 37) % 1) * 0.12) tone(c, o, t, 0.04, 0.035, [[0, 1500 + ((t * 911) % 1600)], [1, 700]]); },
  rainFar: (c, o) => startBed(c, o, 0.15, 0.25, 0.15, filter(c, 'highpass', 250), filter(c, 'lowpass', 1500)),
  waves: (c, o) => { startBed(c, o, 0.17, 0.17, 0.85, filter(c, 'lowpass', 900)); startBed(c, o, 0.035, 0.17, 0.95, filter(c, 'highpass', 2500)); },
  wind: (c, o) => startBed(c, o, 0.24, 0.22, 0.6, filter(c, 'bandpass', 380, 0.8)),
  under: (c, o, s) => { startBed(c, o, 0.4, 0.2, 0.3, filter(c, 'lowpass', 220)); for (let t = 0.3; t < s - 0.3; t += 0.5 + ((t * 13) % 1) * 0.7) for (let k = 0; k < 3; k++) tone(c, o, t + k * 0.07, 0.07, 0.07, [[0, 320 + k * 130], [1, 720 + k * 180]]); },
  space: (c, o, s) => { for (const [f, l] of [[55, 0.09], [82.6, 0.06], [165.4, 0.03]]) tone(c, o, 0, s * 1.8, l, [[0, f], [1, f * 1.01]], 'triangle'); },
  traffic: (c, o, s) => { startBed(c, o, 0.26, 0.15, 0.4, filter(c, 'lowpass', 260)); for (let t = 0.9; t < s - 1; t += 3.7) pass(c, o, t); },
  crowd: (c, o) => { for (const [f, r, l] of [[420, 3.1, 0.14], [640, 4.3, 0.1], [900, 2.4, 0.07], [1500, 5.2, 0.03]]) startBed(c, o, l, r, 0.7, filter(c, 'bandpass', f, 3)); },
  birds: (c, o, s) => { for (let t = 0.5; t < s - 0.5; t += 0.9 + ((t * 5.7) % 1) * 1.3) { const f = 2600 + ((t * 731) % 1500); for (let k = 0; k < 2 + (Math.floor(t * 3) % 3); k++) tone(c, o, t + k * 0.13, 0.09, 0.035, [[0, f], [0.5, f * 1.35], [1, f * 0.95]]); } },
  crickets: (c, o, s) => { for (let t = 0.1; t < s - 0.3; t += 0.62) for (let k = 0; k < 4; k++) tone(c, o, t + k * 0.055, 0.035, 0.03, [[0, 4300], [1, 4350]]); },
  sizzle: (c, o, s) => { startBed(c, o, 0.05, 6.5, 0.4, filter(c, 'highpass', 4200)); for (let t = 0.8; t < s - 0.2; t += 0.42) hush(c, o, t, 0.05, 0.16, filter(c, 'bandpass', 1300, 2)); },
  fire: (c, o, s) => { startBed(c, o, 0.14, 0.9, 0.35, filter(c, 'lowpass', 520)); for (let t = 0.1; t < s - 0.1; t += 0.09 + ((t * 17.3) % 1) * 0.22) hush(c, o, t, 0.03, 0.2, filter(c, 'highpass', 1800)); },
  drone: (c, o, s) => { for (const [f, l] of [[48, 0.13], [51.2, 0.1], [97, 0.035]]) tone(c, o, 0, s * 1.7, l, [[0, f], [1, f * 0.985]], 'triangle'); startBed(c, o, 0.1, 0.13, 0.7, filter(c, 'bandpass', 240, 1.2)); },
  hum: (c, o, s) => { for (const [f, l] of [[60, 0.05], [120, 0.035], [240, 0.012]]) tone(c, o, 0, s * 1.7, l, [[0, f], [1, f]], 'triangle'); startBed(c, o, 0.03, 0, 0, filter(c, 'bandpass', 900, 0.6)); },
  drip: (c, o, s) => { startBed(c, o, 0.05, 0.2, 0.4, filter(c, 'lowpass', 300)); for (let t = 0.4; t < s - 0.3; t += 1.1 + ((t * 3.7) % 1) * 0.9) { tone(c, o, t, 0.1, 0.11, [[0, 900], [1, 1700]]); tone(c, o, t + 0.16, 0.14, 0.03, [[0, 860], [1, 1500]]); } },
  clock: (c, o, s) => { for (let t = 0.2, k = 0; t < s - 0.1; t += 0.5, k++) hush(c, o, t, 0.035, 0.2, filter(c, 'bandpass', k % 2 ? 1800 : 2500, 5)); },
  keys: (c, o, s) => { for (let t = 0.3; t < s - 0.1; t += 0.12 + ((t * 9.1) % 1) * 0.12) hush(c, o, t, 0.03, 0.1, filter(c, 'bandpass', 2400, 1.6)); },
};
const EVENTS = {
  pop: (c, o, t) => tone(c, o, t, 0.1, 0.13, [[0, 420], [1, 980]]),
  step: (c, o, t) => hush(c, o, t, 0.08, 0.16, filter(c, 'lowpass', 520)),
  thunder: (c, o, t) => { hush(c, o, t, 0.25, 0.3, filter(c, 'lowpass', 1800)); hush(c, o, t + 0.1, 2.1, 0.75, filter(c, 'lowpass', 170)); },
  tada: (c, o, t) => [[0, 523], [0, 659], [0.14, 784], [0.14, 1047]].forEach(([d, f]) => tone(c, o, t + d, d ? 0.7 : 0.16, 0.07, [[0, f], [1, f]], 'triangle')),
  clap: (c, o, t) => { for (let k = 0; k < 26; k++) hush(c, o, t + k * 0.055 + ((k * 0.37) % 1) * 0.04, 0.035, 0.1 * (1 - k / 34), filter(c, 'bandpass', 1100 + ((k * 331) % 900), 1.2)); },
  rooster: (c, o, t) => [[0, 0.14, 620, 760], [0.18, 0.14, 700, 820], [0.36, 0.7, 860, 560]].forEach(([d, l, a, b]) => tone(c, o, t + d, l, 0.075, [[0, a], [0.35, b * 1.25], [1, b]], 'sawtooth', filter(c, 'bandpass', 1500, 1.2))),
  bark: (c, o, t) => [0, 0.27].forEach((d) => { tone(c, o, t + d, 0.13, 0.16, [[0, 330], [0.3, 520], [1, 210]], 'sawtooth', filter(c, 'bandpass', 800, 1.4)); hush(c, o, t + d, 0.1, 0.08, filter(c, 'bandpass', 1100, 1)); }),
  meow: (c, o, t) => tone(c, o, t, 0.6, 0.1, [[0, 520], [0.35, 820], [1, 430]], 'sawtooth', filter(c, 'bandpass', 1300, 2)),
  moo: (c, o, t) => tone(c, o, t, 1.1, 0.24, [[0, 125], [0.3, 165], [1, 112]], 'sawtooth', filter(c, 'lowpass', 620)),
  oink: (c, o, t) => [0, 0.22].forEach((d) => tone(c, o, t + d, 0.15, 0.14, [[0, 190], [0.5, 280], [1, 170]], 'square', filter(c, 'bandpass', 700, 1.6))),
  baa: (c, o, t) => { for (let k = 0; k < 7; k++) tone(c, o, t + k * 0.085, 0.08, 0.1, [[0, 410], [1, 370]], 'sawtooth', filter(c, 'bandpass', 1000, 1.6)); },
  ribbit: (c, o, t) => [0, 0.16].forEach((d) => { for (let k = 0; k < 5; k++) tone(c, o, t + d + k * 0.022, 0.02, 0.14, [[0, 260 + d * 500], [1, 300 + d * 500]], 'square', filter(c, 'lowpass', 1300)); }),
  quack: (c, o, t) => [0, 0.24].forEach((d) => tone(c, o, t + d, 0.16, 0.12, [[0, 420], [1, 260]], 'sawtooth', filter(c, 'bandpass', 1200, 3))),
  horn: (c, o, t) => [0, 0.24].forEach((d) => [392, 494].forEach((f) => tone(c, o, t + d, 0.17, 0.045, [[0, f], [1, f]], 'square', filter(c, 'lowpass', 1800)))),
  bell: (c, o, t) => [[880, 0.09], [1760, 0.04], [2637, 0.025]].forEach(([f, l]) => tone(c, o, t, 1.1, l, [[0, f], [1, f]])),
  coin: (c, o, t) => [[0, 988], [0.08, 1319]].forEach(([d, f]) => tone(c, o, t + d, d ? 0.4 : 0.09, 0.075, [[0, f], [1, f]], 'triangle')),
  tick: (c, o, t) => { for (let k = 0; k < 4; k++) hush(c, o, t + k * 0.5, 0.03, 0.2, filter(c, 'bandpass', k % 2 ? 1900 : 2600, 4)); },
  trumpet: (c, o, t) => { tone(c, o, t, 0.8, 0.11, [[0, 420], [0.3, 800], [0.7, 860], [1, 520]], 'sawtooth', filter(c, 'bandpass', 1500, 1)); hush(c, o, t, 0.6, 0.05, filter(c, 'bandpass', 1800, 1)); },
  roar: (c, o, t) => { tone(c, o, t, 1.1, 0.24, [[0, 95], [0.3, 150], [1, 65]], 'sawtooth', filter(c, 'lowpass', 480)); hush(c, o, t, 1, 0.2, filter(c, 'bandpass', 330, 0.9)); },
  chirp: (c, o, t) => [0, 0.14, 0.28].forEach((d) => tone(c, o, t + d, 0.1, 0.08, [[0, 2700], [0.5, 3700], [1, 2500]])),
  buzz: (c, o, t) => { for (let k = 0; k < 14; k++) tone(c, o, t + k * 0.065, 0.075, 0.05 + 0.02 * (k % 3), [[0, 205 + (k % 4) * 14], [1, 222]], 'sawtooth', filter(c, 'lowpass', 1500)); },
  motor: (c, o, t) => { for (let k = 0; k < 16; k++) hush(c, o, t + k * (0.085 - k * 0.0016), 0.07, 0.3, filter(c, 'lowpass', 300)); },
  rush: (c, o, t) => { const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.26, t + 0.7); g.gain.linearRampToValueAtTime(0, t + 1.5); const f = filter(c, 'bandpass', 300, 0.8); f.frequency.setValueAtTime(300, t); f.frequency.linearRampToValueAtTime(1500, t + 0.7); f.frequency.linearRampToValueAtTime(260, t + 1.5); const n = noiseBuffer(c); chain(n, f, g, o); n.start(t); n.stop(t + 1.5); },
  ship: (c, o, t) => [110, 138].forEach((f) => tone(c, o, t, 1.2, 0.1, [[0, f], [1, f * 0.98]], 'sawtooth', filter(c, 'lowpass', 420))),
  ring: (c, o, t) => { for (let k = 0; k < 8; k++) tone(c, o, t + k * 0.08, 0.075, 0.07, [[0, k % 2 ? 1250 : 1560], [1, k % 2 ? 1250 : 1560]]); },
  fire: (c, o, t) => { hush(c, o, t, 1.4, 0.16, filter(c, 'lowpass', 600)); for (let k = 0; k < 11; k++) hush(c, o, t + 0.05 + k * 0.11 + ((k * 0.61) % 1) * 0.06, 0.025, 0.24, filter(c, 'highpass', 1900)); },
  splash: (c, o, t) => { hush(c, o, t, 0.9, 0.24, filter(c, 'bandpass', 1300, 0.5)); [0.2, 0.33, 0.5].forEach((d) => tone(c, o, t + d, 0.08, 0.06, [[0, 500 + d * 900], [1, 1300]])); },
  shine: (c, o, t) => [1047, 1319, 1568, 2093].forEach((f, k) => tone(c, o, t + k * 0.07, 0.4, 0.045, [[0, f], [1, f]])),
  tune: (c, o, t) => [523, 659, 784, 659].forEach((f, k) => tone(c, o, t + k * 0.17, 0.26, 0.08, [[0, f], [1, f]], 'triangle')),
  knock: (c, o, t) => [0, 0.2].forEach((d) => { tone(c, o, t + d, 0.09, 0.26, [[0, 230], [1, 105]]); hush(c, o, t + d, 0.04, 0.14, filter(c, 'bandpass', 1300, 1)); }),
  paper: (c, o, t) => [0, 0.13].forEach((d) => hush(c, o, t + d, 0.15, 0.13, filter(c, 'highpass', 2700))),
  drop: (c, o, t) => [0, 0.21].forEach((d) => tone(c, o, t + d, 0.09, 0.12, [[0, 700], [1, 1500]])),
};

// The whole sound of a scene as one buffer, or null when nothing would be heard.
export async function ambienceOf(plan, seconds) {
  const { beds, events } = soundsOf(plan, seconds);
  if (!beds.length && !events.length) return null;
  const c = new OfflineAudioContext(2, Math.ceil(seconds * RATE), RATE);
  const out = c.createGain();
  out.gain.setValueAtTime(0, 0); out.gain.linearRampToValueAtTime(0.9, 0.12); // no click where two scenes meet
  out.gain.setValueAtTime(0.9, Math.max(0.12, seconds - 0.18)); out.gain.linearRampToValueAtTime(0, seconds);
  const limit = c.createDynamicsCompressor();
  limit.threshold.value = -10;
  chain(out, limit, c.destination);
  for (const name of beds) BEDS[name](c, out, seconds);
  events.forEach(([t, name], n) => { if (name.startsWith('~')) deedSound(c, out, t, name, n); else EVENTS[name](c, out, t); });
  return c.startRendering();
}
