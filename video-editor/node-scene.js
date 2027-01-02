// The small picture on a node: what it will make or how it is set, not only a sign. The chosen style, the hour, the length, the voice as waves.
import { icon } from './icons.js';
import { robotOn } from './nodes-hud.js';

const make = (tag, className = '', text = '') => Object.assign(document.createElement(tag), { className, textContent: text });
export const STYLES = ['komiks', 'cine', 'craft', 'stick', 'block', 'roblox', 'bloke', 'piksel', '']; // as they stand in styles.webp
const WAVES = new Set('voice myvoice cast tts narrator dub speech podcast music sfx soundfx clean'.split(' '));
const APPS = new Set('youtube facebook instagram tiktok'.split(' '));
const long = (s) => (Number(s) >= 120 ? [`${Math.round(Number(s) / 60)}`, 'min'] : Number(s) ? [`${s}`, 'sec'] : null);
const hour = (h) => [`${Number(h) % 12 || 12}`, Number(h) < 12 ? 'AM' : 'PM'];
const FACTS = {
  script: (v) => long(v.seconds), best: (v) => long(v.seconds), short: (v) => long(v.seconds), fit: (v) => long(v.seconds), schedule: (v) => (v.hour ? hour(v.hour) : null), slowmo: (v) => [`${v.times || 4}x`, 'slow'], translate: (v) => [String(v.to || 'en').slice(0, 2).toUpperCase(), ''],
  shape: (v) => (/^\d+:\d+$/.test(v.shape) ? [v.shape, ''] : null), series: (v) => [String(v.n || 1).slice(0, 3), 'EP'], calendar: () => [String(new Date().getDate()), ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'][new Date().getMonth()]], tags: (v) => (Number(v.many) ? [`#${v.many}`, 'tags'] : null),
};
// Which of the drawn styles a node uses, or -1.
export function styleOf(node) {
  const v = node.values; if (node.type === 'toon' ? v.show : !['host3d', 'broll3d'].includes(node.type)) return -1;
  return STYLES.indexOf(v.style ?? 'komiks');
}
export function sceneOf(node, robot = true) {
  const { type, values } = node; const scene = make('span', '', ''); scene.className = 'node-art'; scene.setAttribute('aria-hidden', 'true');
  const style = styleOf(node); const fact = style < 0 && FACTS[type]?.(values);
  if (style >= 0) { const p = make('i', 'look'); p.style.backgroundPositionX = `${(style / (STYLES.length - 1)) * 100}%`; scene.classList.add('drawn'); scene.append(p); }
  else if (fact) { const f = make('span', 'fact'); f.setAttribute('translate', 'no'); f.append(make('b', '', fact[0]), ...(fact[1] ? [make('small', '', fact[1])] : [])); if (fact[0].length > 3) f.classList.add('wide'); scene.append(f); }
  else if (WAVES.has(type)) { const w = make('span', 'waves'); w.append(...[36, 70, 100, 58, 88, 44, 74].map((h, i) => { const b = make('i'); b.style.height = `${h}%`; b.style.animationDelay = `${-i * 0.17}s`; return b; })); scene.append(w); }
  else { const s = make('i', 'sign'); s.append(icon(type)); scene.append(s); if (APPS.has(type)) scene.classList.add(`app-${type}`); }
  if (robot) scene.append(robotOn(type)); return scene;
}
