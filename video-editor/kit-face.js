// The faces of the tools in the Live editor: an icon for each group and tool, and a small moving sample of the camera moves, the text moves and the speeds.
import { enterPose } from './draw.js';
import { MOVES_MORE } from './moves.js';
import { RAMPS } from './timeline.js';

// Drawn with one line on 24 x 24.
const ICONS = {
  cut: 'M6.5 9a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM6.5 20a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM8.7 7.800L20 17M8.7 16.200L20 7',
  wand: 'M4 20L15 9M17 3v4M15 5h4M19 11v3M17.5 12.500h3M9 4v2M8 5h2', sun: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2.500v2M12 19.500v2M2.5 12h2M19.5 12h2M5.3 5.300l1.4 1.400M17.3 17.300l1.4 1.400M18.7 5.300l-1.4 1.400M6.7 17.300l-1.4 1.4',
  drop: 'M12 3.500c4 4.5 6 7.3 6 10.300a6 6 0 0 1-12 0c0-3 2-5.8 6-10.300z', lamp: 'M8 3h8l3 9H5zM12 12v6M8 21h8M12 18v3', brush: 'M20 4L10 14M9 13c-3 0-4 2-4 4s-1 3-2 3c5 1.5 9 0 9-4 0-1.5-1.5-3-3-3z', tv: 'M4 7h16v12H4zM8 3l4 4 4-4M8 11v4M11 11v4',
  sliders: 'M5 4v7M5 15v5M12 4v3M12 11v9M19 4v9M19 17v3M3 13h4M10 9h4M17 15h4', cube: 'M12 3l8 4.500v9L12 21l-8-4.500v-9zM4 7.500l8 4.5 8-4.500M12 12v9', mic: 'M12 3.500a3 3 0 0 1 3 3V11a3 3 0 0 1-6 0V6.500a3 3 0 0 1 3-3zM5.5 11a6.5 6.5 0 0 0 13 0M12 17.500V21',
  grid: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z', films: 'M3 6h12v9H3zM9 18h12V9', key: 'M4 5h16v14H4zM9 19v-3a3 3 0 0 1 6 0v3M12 13a2.2 2.2 0 1 0 0-4.4 2.2 2.2 0 0 0 0 4.400z', photo: 'M4 5h16v14H4zM4 16l5-5 4 4 2.5-2.500L20 17M15.5 9.500h.01', frame: 'M3 3h18v18H3zM7 7h10v10H7z',
  ghost: 'M5 20V11a7 7 0 0 1 14 0v9l-2.3-2-2.3 2-2.4-2-2.4 2-2.3-2zM9.5 11h.01M14.5 11h.01', copy: 'M9 9h11v11H9zM5 15H4V4h11v1', target: 'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16zM12 2v5M12 17v5M2 12h5M17 12h5', gauge: 'M4 18a9 9 0 1 1 16 0M12 14l4-5M12 14h.01',
  move: 'M12 3v18M3 12h18M9 6l3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3', spark: 'M12 3l1.9 5.600L19.5 10.500l-5.6 1.900L12 18l-1.9-5.600L4.5 10.500l5.6-1.900zM19 16v4M17 18h4', person: 'M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.5 21a7.5 7.5 0 0 1 15 0', captions: 'M3 5h18v14H3zM7 11h4M13 11h4M7 15h7',
  text: 'M5 7V5h14v2M12 5v14M9 19h6', filter: 'M9 4a5.5 5.5 0 1 0 0 11A5.5 5.5 0 0 0 9 4zM15 9a5.5 5.5 0 1 0 0 11 5.5 5.5 0 0 0 0-11z', join: 'M4 5h7v14H4zM13 5h7v14h-7zM8 12h8M13.5 9.500L16 12l-2.5 2.5', shape: 'M12 3l5 8H7zM4 14h7v7H4zM17 14a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7z', textmove: 'M4 6V4h9v2M8.5 4v11M3 20h15M15 17l3 3-3 3M17 8l3 3-3 3',
  heart: 'M12 20S4 15.2 4 9.500A4.3 4.3 0 0 1 12 7a4.3 4.3 0 0 1 8 2.500C20 15.2 12 20 12 20z', note: 'M9 18V5l11-2v13M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0zM20 16a3 3 0 1 1-6 0 3 3 0 0 1 6 0z',
  trimL: 'M12 3v18M16 7h4v10h-4M8 12H3M5.5 9.500L3 12l2.5 2.5', trimR: 'M12 3v18M8 7H4v10h4M16 12h5M18.5 9.500L21 12l-2.5 2.5', left: 'M20 12H5M11 6l-6 6 6 6', right: 'M4 12h15M13 6l6 6-6 6', replay: 'M5 5v5h5M5.5 10A7.5 7.5 0 1 1 4.5 14', beat: 'M3 12h4l2.5-7 4 14 2.5-7h5', half: 'M4 5h16v14H4zM12 3v18', third: 'M3 5h18v14H3zM9 5v14M15 5v14',
  shuffle: 'M3 7h4l10 10h4M3 17h4l3-3M14 10l3-3h4M18.5 4.500L21 7l-2.5 2.500M18.5 14.500L21 17l-2.5 2.5', mute: 'M4 9.500h3.500L12 5.500v13l-4.5-4H4zM16 10l5 5M21 10l-5 5', fade: 'M4 9.500h3.500L12 5.500v13l-4.5-4H4zM16 9v6M19 11v2', turn: 'M19 5v5h-5M18.5 10A7.5 7.5 0 1 0 19.5 14', gap: 'M3 5h5v14H3zM16 5h5v14h-5zM11 12h2',
  zoom: 'M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13zM15.3 15.300L20.5 20.500M10.5 8v5M8 10.500h5', fit: 'M4 12h16M7 9l-3 3 3 3M17 9l3 3-3 3M2 5v14M22 5v14', even: 'M3 8h5v8H3zM9.5 8h5v8h-5zM16 8h5v8h-5z', eye: 'M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12zM12 9.500a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z', loop: 'M17 3l3 3-3 3M4 11V9a3 3 0 0 1 3-3h13M7 21l-3-3 3-3M20 13v2a3 3 0 0 1-3 3H4',
  bell: 'M4 9.500h3.500L12 5.500v13l-4.5-4H4zM15.5 9a4 4 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11', up: 'M4 19L20 6v13z', down: 'M4 6l16 13H4z', pulse: 'M4 12a8 8 0 0 1 16 0M8 12a4 4 0 0 1 8 0M12 12h.01M4 17h16', begin: 'M4 4v16M8 12h12M8 12l4-4M8 12l4 4', end: 'M20 4v16M16 12H4M16 12l-4-4M16 12l-4 4', trash: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5',
  point: 'M8 21l1-5-5-3 2-2 5 2V4.500a1.7 1.7 0 0 1 3.4 0V11l5 1.5-1 8.500z', less: 'M5 12h14', more: 'M12 5v14M5 12h14', smile: 'M12 3.500a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17zM8.5 14a4.3 4.3 0 0 0 7 0M9 9.500h.01M15 9.500h.01', freeze: 'M9 5v14M15 5v14', reverse: 'M11 6l-7 6 7 6zM20 6l-7 6 7 6z', flip: 'M12 3v18M9 7L3 17h6zM15 7l6 10h-6z',
};
const GROUPS = {
  Hiwa: 'cut', 'Kusang edit': 'wand', 'Pro na kulay at ilaw': 'sun', 'Studio: kulay at liwanag': 'drop', 'Studio: ilaw at lente': 'lamp', 'Studio: sining': 'brush', 'Studio: retro at hugis': 'tv', 'Lakas ng studio': 'sliders', '3D at istilo': 'cube', 'Pro na tunog': 'mic', 'Multi frame': 'grid', 'Maraming video': 'films', 'Green screen': 'key',
  Background: 'photo', Border: 'frame', Boses: 'ghost', 'Copy style': 'copy', 'Tatag at linaw': 'target', Bilis: 'gauge', Galaw: 'move', Effects: 'spark', 'Kulay at likod': 'person', 'Estilo ng captions': 'captions', 'Text at tunog': 'text', Filter: 'filter', Transition: 'join', Hugis: 'shape', 'Galaw ng text': 'textmove', Graphics: 'heart', Musika: 'note',
};
const TOOLS = {
  Hiwa: { before: 'trimL', after: 'trimR', copy: 'copy', left: 'left', right: 'right', replay: 'replay', beat: 'beat', half: 'half', third: 'third', startOff: 'trimL', endOff: 'trimR', shuffle: 'shuffle', mute: 'mute', fades: 'fade', turn: 'turn' },
  'Kusang edit': { scenes: 'films', perLine: 'captions', gaps: 'gap', jumpZoom: 'zoom', fit: 'fit', even: 'even', teaser: 'eye', loop: 'loop', cutSounds: 'bell', mixJoins: 'join' },
  'Lakas ng studio': { labIn: 'up', labOut: 'down', labPulse: 'pulse', labStart: 'begin', labEnd: 'end', labEvery: 'copy', labClear: 'trash' },
  'Green screen': { keyAuto: 'wand', keyPoint: 'point', keyLess: 'less', keyMore: 'more', keySoft: 'drop', keySharp: 'cut', keyTrim: 'frame', keySpill: 'brush', keyOver: 'films' },
  'Copy style': { styleNew: 'copy', styleAll: 'replay', stylecuts: 'cut', stylemoves: 'move', stylejoins: 'join', stylelook: 'drop', stylewords: 'captions', stylemusic: 'note' },
  Bilis: { freeze: 'freeze', reverse: 'reverse' }, Galaw: { flip: 'flip', follow: 'person' },
  'Kulay at likod': { auto: 'wand', mono: 'filter', blur: 'drop', three: 'films', ownBack: 'photo', colourBack: 'photo' }, 'Text at tunog': { title: 'text', emoji: 'smile', sound: 'bell', clean: 'mic', bleep: 'mute' },
};
// A colour that says what the tool does.
const COLOURS = { keyGreen: '#2fbf5b', keyBlue: '#2f80ed', keyRed: '#e5484d', keyWhite: '#ffffff', keyBlack: '#000000', rimYellow: '#ffd05e', rimPink: '#ff6fb5', rimBlack: '#000000' };
const STEADY = { slow: 0.5, quick: 2, slowest: 0.25, lazy: 0.75, brisk: 1.5, triple: 3, rush: 4 };
const FIRST = { // the moves that are not in moves.js
  zoomIn: () => [[0, {}], [1, { zoom: 1.35 }]], zoomOut: () => [[0, { zoom: 1.35 }], [1, {}]], spinIn: () => [[0, { zoom: 0.3, angle: -180, opacity: 0 }], [0.3, {}], [1, {}]],
  pulse: () => Array.from({ length: 5 }, (_, i) => [i / 4, { zoom: i % 2 ? 1.15 : 1 }]), shake: () => Array.from({ length: 24 }, (_, i) => [i / 23, { zoom: 1.12, x: ((i * 47) % 100) * 2 - 100, y: ((i * 71) % 100) * 2 - 100 }]),
};
const SVG = 'http://www.w3.org/2000/svg';
function draw(d, box = '0 0 24 24') {
  const svg = document.createElementNS(SVG, 'svg');
  const path = document.createElementNS(SVG, 'path');
  svg.setAttribute('viewBox', box);
  svg.setAttribute('aria-hidden', 'true');
  path.setAttribute('d', d);
  svg.append(path);
  return svg;
}
export const groupIcon = (name) => draw(ICONS[GROUPS[name] || 'spark']);

const calm = matchMedia('(prefers-reduced-motion:reduce)');
const SECONDS = 2.4;
// Only the samples that are in sight move, and none while the video plays.
let quiet = false;
const seen = new Set();
const set = (el) => { for (const a of el.firstChild.getAnimations()) if (quiet || !seen.has(el)) a.pause(); else a.play(); };
const watcher = new IntersectionObserver((list) => { for (const { target, isIntersecting } of list) { if (isIntersecting) seen.add(target); else seen.delete(target); set(target); } });
export function hush(on) { if (on === quiet) return; quiet = on; for (const el of seen) set(el); }
export function clearFaces() { watcher.disconnect(); seen.clear(); }
function animate(el, frames) {
  const moving = el.animate(frames, { duration: SECONDS * 1000, iterations: Infinity });
  moving.pause();
  if (calm.matches) moving.currentTime = SECONDS * 400;
}
const box = (kind, child) => { const s = document.createElement('span'); s.className = `face ${kind}`; s.setAttribute('aria-hidden', 'true'); s.append(child); if (!calm.matches && ['camera', 'letters'].includes(kind)) watcher.observe(s); return s; }; // the box is watched: what is in it can be out of sight for a moment
function camera(points) {
  const el = document.createElement('i');
  animate(el, points.map(([offset, { zoom = 1, x = 0, y = 0, angle = 0, opacity = 1 }]) => ({ offset: Math.min(1, Math.max(0, offset)), opacity, transform: `translate(${(x * Math.max(0, zoom - 1)) / 2}%,${(y * Math.max(0, zoom - 1)) / 2}%) rotate(${angle}deg) scale(${zoom})` })));
  return box('camera', el);
}
function letters(id) {
  const el = document.createElement('b');
  el.dataset.say = 'Aa'; // drawn by the style sheet, so the name of the button stays its own
  animate(el, Array.from({ length: 49 }, (_, i) => { const [dx, dy, grow, turn, alpha] = enterPose(id, (i / 48) * SECONDS, 90, 110); return { offset: i / 48, opacity: Math.min(1, Math.max(0, alpha)), transform: `translate(${dx.toFixed(1)}px,${dy.toFixed(1)}px) rotate(${turn.toFixed(3)}rad) scale(${grow.toFixed(3)})` }; }));
  return box('letters', el);
}
function curve(speeds) { // higher is faster
  const at = (v) => 34 - (Math.log2(v / 0.25) / 4) * 28;
  const step = 72 / (speeds.length - 1 || 1);
  const d = speeds.map((v, i) => { const [x, y] = [4 + i * step, at(v)]; const before = 4 + (i - 0.5) * step; return i ? `C${before} ${at(speeds[i - 1]).toFixed(1)} ${before} ${y.toFixed(1)} ${x} ${y.toFixed(1)}` : `M4 ${y.toFixed(1)}`; }).join('');
  return box('curve', draw(d, '0 0 80 40'));
}
// What is shown on a tool that has no picture of its own.
export function face(id, group) {
  const points = group === 'Galaw' && (MOVES_MORE[id]?.[1] || FIRST[id]);
  if (points) return camera(points(SECONDS));
  if (group === 'Galaw ng text') return letters(id);
  if (group === 'Bilis' && (RAMPS[id] || STEADY[id])) return curve(RAMPS[id] || [STEADY[id], STEADY[id]]);
  if (COLOURS[id]) { const el = document.createElement('i'); el.style.background = COLOURS[id]; return box('colour', el); }
  return box('sign', draw(ICONS[TOOLS[group]?.[id] || GROUPS[group] || 'spark']));
}
