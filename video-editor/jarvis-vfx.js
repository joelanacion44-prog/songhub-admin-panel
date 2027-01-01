// The library of effects of Jarvis: what is switched on, how strong each one is, and the choices of the owner, which are kept on the device. Each amount goes from 0 to 100; the stage and the panels ask with strength(id).
// Only what is on is built and drawn. At most LIMIT of the added ones are on together, so that nobody can switch on a hundred and freeze the phone: one more takes away the one that was switched on first.
import { LIST } from './jarvis-vfx-list.js';

const KEY = 'jarvis-vfx';
export const GROUPS = [['style', '3D Style'], ['energy', 'Enerhiya'], ['holo', 'Hologram'], ['ai', 'AI at Quantum'], ['air', 'Hangin at kalawakan'], ['move', 'Galaw at camera']];
export const EFFECTS = LIST; const ids = EFFECTS.map(([id]) => id); const usual = Object.fromEntries(EFFECTS.map(([id, , n]) => [id, n])); const nameOf = Object.fromEntries(EFFECTS.map(([id, name]) => [id, name]));
// What was there from the start and is on without being asked for; all others are added ones.
const FIRST = ['globe', 'hud', 'projection', 'circuit', 'glass', 'panels', 'net', 'pulse', 'core', 'particles', 'trails', 'light', 'crew', 'depth', 'scan']; const first = new Set([...FIRST, 'reveal']); export const isAdded = (id) => !first.has(id);
// One at a time: what he is made of, and from where he is seen.
const MADE_OF = ['holo3d', 'volume', 'wire3d', 'point3d', 'liquid', 'metal', 'glass3d', 'chrome', 'neon', 'molecule3d', 'robot', 'abstract']; const SEEN = ['iso', 'cine3d', 'spatial']; export const LOOKS = MADE_OF; const rivals = (id) => (MADE_OF.includes(id) ? MADE_OF : SEEN.includes(id) ? SEEN : []);
export const PLAYS = new Set(EFFECTS.filter((e) => e[5]).map(([id]) => id));
export const LIMIT = globalThis.matchMedia?.('(max-width:860px)').matches ? 9 : 14;
const mix = (base, more = {}) => ({ ...Object.fromEntries(base.map((id) => [id, usual[id]])), ...more }); const CALM = ['net', 'pulse', 'core', 'light', 'glass', 'depth'];
export const PRESETS = [
  ['balanse', 'Balanse', mix([...first])],
  ['todo', 'Todo', { ...Object.fromEntries([...first].map((id) => [id, 100])), chrome: 90, erings: 90, stars: 90, sparks: 90, hscan: 50, ambient: 45, flare: 35, brain: 80, burst: 50 }],
  ['sine', 'Sinehan', mix([...CALM, 'circuit', 'trails', 'reveal', 'zoom', 'cine3d', 'metal', 'god', 'dust', 'dof', 'flare'], { circuit: 100, hud: 30 })],
  ['kidlat', 'Kidlat', mix([...CALM, 'circuit', 'neon', 'bolts', 'eair', 'plasma', 'sparks', 'shock', 'shake', 'chroma'])],
  ['quantum', 'Quantum AI', mix([...CALM, 'crew', 'holo3d', 'brain', 'synapse', 'qcore', 'nflow', 'waves', 'npulse', 'entangle'])],
  ['kalawakan', 'Kalawakan', mix([...CALM, 'trails', 'chrome', 'nebula', 'stars', 'portal', 'erings', 'embers'])],
  ['cyber', 'Cyber', mix([...CALM, 'circuit', 'scan', 'panels', 'robot', 'rain', 'glitch', 'cyber', 'otrack', 'radar3'])],
  ['plano', 'Blueprint', mix([...CALM, 'wire3d', 'blue', 'mtrack', 'hscan', 'bars', 'spin'])],
  ['likido', 'Likido', mix([...CALM, 'particles', 'liquid', 'fog', 'ewaves', 'ambient', 'vortex'])],
  ['malinis', 'Malinis', { net: 80, core: 50, pulse: 50, light: 60, glass: 70, depth: 40 }], ['magaan', 'Magaan', { net: 100, core: 60, light: 40 }],
];
// { id: { n: 0 to 100, on, mine, at } }. What is not known or not a number is as usual. Pure with given text.
export function parse(text) { let kept = {}; try { kept = JSON.parse(text) || {}; } catch { /* nothing kept yet */ } return Object.fromEntries(ids.map((id) => { const k = kept[id]; const n = Number(k?.n); return [id, { n: k && Number.isFinite(n) ? Math.round(Math.min(100, Math.max(0, n))) : usual[id], on: k ? k.on !== false : first.has(id), mine: Boolean(k?.mine), at: Number(k?.at) || 0 }]; })); }
let now = null; export const state = () => { if (!now) { let text = ''; try { text = localStorage.getItem(KEY) || ''; } catch { /* no storage */ } now = parse(text); } return now; };
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(now)); } catch { /* until the page is closed */ } };
export const strength = (id) => { const e = state()[id]; return e.on ? e.n / 100 : 0; };
let count = 0;
// Returns the names that were switched off to make room.
export function set(id, change) {
  const e = state()[id]; const was = e.on; Object.assign(e, change, { mine: true }); if (change.on && !e.n) e.n = usual[id]; const gone = [];
  if (e.on && !was) { e.at = Date.now() + (count += 1); for (const other of rivals(id)) if (other !== id && now[other].on) { now[other].on = false; gone.push(nameOf[other]); } if (isAdded(id)) { const on = ids.filter((i) => isAdded(i) && now[i].on).sort((a, b) => now[a].at - now[b].at); for (const old of on.slice(0, Math.max(0, on.length - LIMIT))) { now[old].on = false; gone.push(nameOf[old]); } } }
  keep(); return gone;
}
export function preset(name) { const p = PRESETS.find(([id]) => id === name); if (!p) return; state(); for (const id of ids) now[id] = { n: p[2][id] || usual[id], on: p[2][id] > 0, mine: name === 'todo', at: 0 }; keep(); }
export const presetNow = () => PRESETS.find(([, , p]) => ids.every((id) => Math.round(strength(id) * 100) === (p[id] || 0)))?.[0] || '';
// The amounts that the style sheet needs.
export function dress() { const { style } = document.documentElement; style.setProperty('--vg', String(strength('glass'))); style.setProperty('--vs', String(strength('scan'))); }
// "patayin ang globe", "globe 80", "lakasan ang circuit", "vfx kidlat", "god rays on": { id, on, n, by } or { preset } or { open }, or null
const plain = (s) => String(s).toLowerCase().replace(/[^a-z0-9% ]/g, ' ').replace(/\s+/g, ' ').trim();
const ALSO = { globe: /\bglobe|globo|mundo\b/, hud: /\bhud\b/, projection: /\bprojection|projector|sinag\b/, circuit: /\bcircuit\b/, glass: /\bglass|salamin\b/, net: /\bneural|network|mga linya\b/, pulse: /\bpulse|alon\b/, core: /\b(energy )?core|reactor\b/, particles: /\bparticles?|tuldok\b/, trails: /\btrails?|buntot\b/, light: /\b(reactive )?light(ing)?|ilaw\b/, crew: /\bmaliliit na bot|mini bots?|small bots?\b/, depth: /\bdepth|parallax|lalim\b/, scan: /\bscan ?lines?|guhit\b/, bolts: /\bkidlat|lightning\b/, stars: /\bbituin|stars?\b/, rain: /\brain|ulan\b/, snow: /\bsnow|niyebe\b/, smoke: /\bsmoke|usok\b/, fog: /\bfog|ulap\b/, brain: /\bbrain|utak\b/, shield: /\bshield|panangga\b/, chrome: /\bchrome\b/, neon: /\bneon\b/, liquid: /\bliquid|likido\b/, shake: /\bshake|yanig\b/, portal: /\bportal\b/, laser: /\blasers?\b/ };
const byName = EFFECTS.map(([id, name]) => [id, plain(name)]).sort((a, b) => b[1].length - a[1].length); const LAST = ['light', 'pulse', 'core', 'particles', 'net', 'glass', 'depth']; const loose = Object.entries(ALSO).sort(([a], [b]) => LAST.includes(a) - LAST.includes(b));
export function vfxIn(text) {
  const said = plain(text); if (said.split(' ').length > 8 || /\b(video|gawa|tungkol|about|make)\b/.test(said)) return null;
  const asks = /\b(vfx|effects?|epekto)\b/.test(said); if (asks) { const p = PRESETS.find(([id, name]) => said.split(' ').includes(id) || said.includes(name.toLowerCase())); if (p) return { preset: p[0], name: p[1] }; }
  const full = byName.find(([, name]) => ` ${said} `.includes(` ${name} `))?.[0]; const found = full || loose.find(([, words]) => words.test(said))?.[0]; const off = /\b(patayin|patay|alisin|off|hide|remove|itago|walang)\b/.test(said); const on = /\b(buhayin|buksan|on|show|ilabas|ipakita|lagyan)\b/.test(said); const up = /\b(lakasan|dagdagan|more|stronger|increase|taasan)\b/.test(said); const down = /\b(hinaan|bawasan|less|weaker|lower|babaan)\b/.test(said); const n = said.replace(/\b3d\b/g, '').match(/\b(\d{1,3}) ?%?/);
  if (found && (full || off || on || up || down || (n && Number(n[1]) <= 100))) return { id: found, name: nameOf[found], ...(off ? { on: false } : { on: true }), ...(n && !off ? { n: Number(n[1]) } : {}), by: up ? 25 : down ? -25 : 0 }; return asks && !found ? { open: true } : null;
}
