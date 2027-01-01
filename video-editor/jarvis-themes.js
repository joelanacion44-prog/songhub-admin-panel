// The looks of Jarvis. Each is two hues and how strong they are; every blue of the site is counted from the first (skins.css, jarvis.css, the 3D shapes), and what was gold from the second.
// lang.js puts the numbers on the page before it is seen. Pure but for now() and wear().
const KEY = 'jarvis-theme';
// h: the main light; a: the second; s: how much colour; b: how much lighter its strong colours are, so that dark letters can be read on them; nodes: the two hues of the net; about: in a few words
export const THEMES = [
  { id: 'jarvis', name: 'Jarvis', h: 196, a: 42, s: 1, nodes: [268, 212], about: 'Electric blue at ginto' },
  { id: 'omega', name: 'Omega Intelligence', h: 216, a: 188, s: 1, b: 5, nodes: [216, 188], about: 'Malalim na asul at cyan' },
  { id: 'genesis', name: 'Cyber Genesis', h: 176, a: 316, s: 1, nodes: [176, 316], about: 'Turkesa at magenta' },
  { id: 'obsidian', name: 'Obsidian Elite', h: 214, a: 42, s: 0.16, nodes: [42, 214], about: 'Itim, pilak at ginto' },
  { id: 'tactical', name: 'Tactical Vision', h: 150, a: 28, s: 0.85, nodes: [150, 28], about: 'Berde at kahel na HUD' },
  { id: 'metaverse', name: 'Metaverse Control', h: 266, a: 190, s: 1, b: 13, nodes: [266, 190], about: 'Lila at electric blue' },
  { id: 'singularity', name: 'Singularity X', h: 236, a: 18, s: 1, b: 14, nodes: [236, 18], about: 'Indigo at nagbabagang kahel' },
];
export const themeOf = (id) => THEMES.find((t) => t.id === id) || THEMES[0];
export const now = () => { try { return themeOf(localStorage.getItem(KEY)); } catch { return THEMES[0]; } };
function toHsl(hex) { const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255); const [hi, lo] = [Math.max(r, g, b), Math.min(r, g, b)]; const l = (hi + lo) / 2; const d = hi - lo; if (!d) return [0, 0, l]; const s = d / (1 - Math.abs(2 * l - 1)); const h = hi === r ? ((g - b) / d + 6) % 6 : hi === g ? (b - r) / d + 2 : (r - g) / d + 4; return [h * 60, s, l]; }
const toHex = (h, s, l) => `#${[0, 8, 4].map((n) => { const k = (n + h / 30) % 12; return Math.round(255 * (l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1)))).toString(16).padStart(2, '0'); }).join('')}`;
// A colour of the first look as it is in another one: blues turn with h, golds with a, all others stay.
export function tint(hex, theme = now()) { if (theme.id === 'jarvis') return hex; const [h, s, l] = toHsl(hex); if (s < 0.06) return hex; if (h > 165 && h < 240) return toHex((h - 196 + theme.h + 360) % 360, Math.min(1, s * theme.s), s > 0.6 && l > 0.44 && l < 0.73 ? l + (theme.b || 0) / 100 : l); if (h > 22 && h < 58) return toHex((h - 42 + theme.a + 360) % 360, s, l); return hex; }
export const nodeTones = (theme = now()) => theme.nodes.map((h, i) => toHex(h, Math.max(0.5, theme.id === 'obsidian' && i ? 0.14 : 0.95), 0.62));
export const numbers = (t) => `${t.h} ${t.a} ${t.s} ${t.b || 0}`;
export function wear(id) { const t = themeOf(id); try { localStorage.setItem(KEY, t.id); localStorage.setItem('jarvis-hue', numbers(t)); } catch { /* until the page is closed */ } const { style } = document.documentElement; style.setProperty('--jh', String(t.h)); style.setProperty('--ja', String(t.a)); style.setProperty('--js', String(t.s)); style.setProperty('--jb', String(t.b || 0)); return t; }
// "tema omega", "omega intelligence", "obsidian": which look is meant, or null
export function themeIn(text) { const said = String(text).toLowerCase().replace(/[^a-z ]/g, ' ').replace(/\s+/g, ' ').trim(); const bare = said.replace(/\b(tema|theme|style|itsura|gawing|gawin|palitan|ng|na|sa|ang|mo|change|to|the|use|set|lagay|look|jarvis style)\b/g, ' ').replace(/\s+/g, ' ').trim(); const asks = /\b(tema|theme|itsura|look)\b/.test(said); if (!asks && /^jarvis$/.test(said)) return null; return THEMES.find((t) => { const words = t.name.toLowerCase().split(' '); return bare === t.name.toLowerCase() || (asks && words.some((w) => w.length > 3 && bare.split(' ').includes(w))) || (t.id !== 'jarvis' && bare === words[0]); }) || null; }
