// The library of effects of Jarvis: what there is, how strong each one is, and the choices of the owner, which are kept on the device. Each amount goes from 0 to 100; the stage and the panels ask with strength(id).
// An effect that the owner touched is his: a slow device does not take it away by itself.
const KEY = 'jarvis-vfx';
// [id, name, about, usual amount, where: 'scene' (in 3D) or 'panel', what Jarvis calls it]
export const EFFECTS = [
  ['globe', 'Holographic Globe', 'Umiikot na mundo sa likod ni Jarvis', 65, 'scene', /\bglobe|globo|mundo\b/],
  ['hud', 'Holographic HUD', 'Mga bilog at sukatan na parang target', 60, 'scene', /\bhud\b/],
  ['projection', '3D Projection', 'Sinag mula sa sahig at kutitap ng hologram', 50, 'scene', /\b(3d )?projection|projector|sinag\b/],
  ['circuit', 'Cyber Circuit', 'Mga daan ng ilaw sa sahig', 85, 'scene', /\bcircuit\b/],
  ['glass', 'Transparent Glass', 'Salaming panel at mga lumulutang na salamin', 60, 'panel', /\bglass|salamin\b/],
  ['net', 'Neural Network', 'Liwanag ng mga node at linya', 100, 'scene', /\bneural|network|mga linya\b/],
  ['pulse', 'Energy Pulse', 'Alon ng ilaw kapag may nangyari', 90, 'scene', /\bpulse|alon\b/],
  ['core', 'Energy Core', 'Liwanag at bilis ng reactor', 70, 'scene', /\b(energy )?core|reactor\b/],
  ['particles', 'Particle Flow', 'Mga tuldok ng ilaw na umaakyat', 80, 'scene', /\bparticles?|tuldok\b/],
  ['trails', 'Light Trails', 'Mga buntot ng ilaw sa paligid', 80, 'scene', /\b(light )?trails?|buntot\b/],
  ['light', 'Reactive Lighting', 'Ilaw sa katawan na sumusunod sa boses at gawa', 80, 'scene', /\b(reactive )?light(ing)?|ilaw\b/],
  ['crew', 'Maliliit na bot', 'Naglalakad at nagtatrabaho sa paligid', 100, 'scene', /\bmaliliit na bot|mini bots?|small bots?\b/],
  ['depth', '3D Depth', 'Galaw ng tanawin sa mouse o pagtagilid ng phone', 70, 'scene', /\bdepth|parallax|lalim\b/],
  ['scan', 'Digital Scanlines', 'Mga guhit ng screen sa panel at kay Jarvis', 55, 'panel', /\bscan ?lines?|guhit\b/],
];
const ids = EFFECTS.map(([id]) => id); const usual = Object.fromEntries(EFFECTS.map(([id, , , n]) => [id, n])); const all = (f) => Object.fromEntries(ids.map((id) => [id, f(id)]));
export const PRESETS = [
  ['balanse', 'Balanse', all((id) => usual[id])], ['todo', 'Todo', all(() => 100)], ['sine', 'Sinehan', { ...all((id) => usual[id]), globe: 90, hud: 35, projection: 80, circuit: 100, trails: 100, light: 100, depth: 100, scan: 20 }],
  ['malinis', 'Malinis', { ...all(() => 0), net: 80, core: 50, pulse: 50, light: 60, glass: 70, depth: 40 }], ['magaan', 'Magaan', { ...all(() => 0), net: 100, core: 60, light: 40, crew: 0 }],
];
// { id: { n: 0 to 100, on, mine } }. What is not known or not a number is as usual. Pure with given text.
export function parse(text) { let kept = {}; try { kept = JSON.parse(text) || {}; } catch { /* nothing kept yet */ } return all((id) => { const k = kept[id]; const n = Number(k?.n); return { n: k && Number.isFinite(n) ? Math.round(Math.min(100, Math.max(0, n))) : usual[id], on: k ? k.on !== false : true, mine: Boolean(k?.mine) }; }); }
let now = null; export const state = () => { if (!now) { let text = ''; try { text = localStorage.getItem(KEY) || ''; } catch { /* no storage */ } now = parse(text); } return now; };
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(now)); } catch { /* until the page is closed */ } };
export const strength = (id) => { const e = state()[id]; return e.on ? e.n / 100 : 0; };
export function set(id, change) { const e = state()[id]; Object.assign(e, change, { mine: true }); if (change.on && !e.n) e.n = usual[id]; keep(); return e; }
export function preset(name) { const p = PRESETS.find(([id]) => id === name); if (!p) return; state(); for (const id of ids) now[id] = { n: p[2][id] || usual[id], on: p[2][id] > 0, mine: name === 'todo' }; keep(); }
export const presetNow = () => PRESETS.find(([, , p]) => ids.every((id) => Math.round(strength(id) * 100) === p[id]))?.[0] || '';
// The amounts that the style sheet needs.
export function dress() { const { style } = document.documentElement; style.setProperty('--vg', String(strength('glass'))); style.setProperty('--vs', String(strength('scan'))); }
// "patayin ang globe", "globe 80", "lakasan ang circuit", "vfx todo": { id, on, n, by } or { preset } or { open }, or null
export function vfxIn(text) {
  const said = String(text).toLowerCase().replace(/[^a-z0-9% ]/g, ' ').replace(/\s+/g, ' ').trim(); if (said.split(' ').length > 7 || /\b(video|gawa|tungkol|about|make)\b/.test(said)) return null;
  const asks = /\b(vfx|effects?|epekto)\b/.test(said); if (asks) { const p = PRESETS.find(([id, name]) => said.split(' ').includes(id) || said.includes(name.toLowerCase())); if (p) return { preset: p[0], name: p[1] }; }
  const found = EFFECTS.find(([, , , , , words]) => words.test(said)); const off = /\b(patayin|patay|alisin|off|hide|remove|itago|walang)\b/.test(said); const on = /\b(buhayin|buksan|on|show|ilabas|ipakita|i on)\b/.test(said); const up = /\b(lakasan|dagdagan|more|stronger|increase|taasan)\b/.test(said); const down = /\b(hinaan|bawasan|less|weaker|lower|babaan)\b/.test(said); const n = said.match(/\b(\d{1,3}) ?%?/);
  if (found && (off || on || up || down || (n && Number(n[1]) <= 100))) return { id: found[0], name: found[1], ...(off ? { on: false } : { on: true }), ...(n && !off ? { n: Number(n[1]) } : {}), by: up ? 25 : down ? -25 : 0 }; return asks && !found ? { open: true } : null;
}
