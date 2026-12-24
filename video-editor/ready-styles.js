// Styles that are there from the beginning in the list of copied ones, measured from a video that the owner gave as an example. Only numbers: no picture, no sound.
import { goneStyles, keptStyles, putStyles } from './copystyle.js';

// Every shot: seconds, movement, how far, and the light, contrast, colour and warmth of its picture. The camera of the example never stands quite still.
const SHOTS = [
  [2.01, "in", 0.06, 141, 47, 41, 31],
  [1.54, "punch", 0.1, 179, 40, 30, 24],
  [0.97, "in", 0.06, 216, 37, 22, 22],
  [1.86, "in", 0.06, 88, 54, 45, -32],
  [2.33, "in", 0.24, 126, 67, 79, 19],
  [1.74, "in", 0.06, 122, 58, 48, -18],
  [2.12, "in", 0.12, 137, 66, 109, -95],
  [1.68, "in", 0.22, 107, 63, 41, -36],
  [2.02, "in", 0.06, 117, 54, 63, -17],
  [1.94, "in", 0.06, 129, 65, 59, -9],
  [1.56, "in", 0.06, 89, 55, 89, -38],
  [1.64, "in", 0.22, 136, 66, 54, -11],
  [3.9, "in", 0.06, 141, 62, 49, -23],
  [1.07, "in", 0.2, 100, 46, 78, -51],
  [0.97, "in", 0.06, 71, 42, 61, 50],
  [1.46, "in", 0.06, 129, 66, 53, -13],
  [1.68, "punch", 0.08, 112, 49, 56, 33],
  [0.95, "in", 0.14, 101, 64, 81, -26],
  [1.11, "in", 0.22, 134, 62, 58, -11],
  [1.13, "in", 0.06, 89, 59, 94, -27],
  [1.07, "in", 0.38, 142, 66, 57, -12],
  [2.12, "in", 0.16, 158, 68, 90, 59],
  [1.17, "in", 0.06, 117, 80, 66, -10],
  [0.99, "in", 0.06, 147, 69, 55, -21],
  [1.44, "in", 0.06, 134, 61, 55, -20],
  [1.38, "punch", 0.08, 81, 50, 70, 56],
  [1.44, "punch", 0.08, 100, 67, 36, 19],
  [1.6, "in", 0.06, 111, 89, 47, -25],
  [1.44, "in", 0.24, 161, 54, 44, 37],
  [2.21, "in", 0.06, 209, 48, 29, 24],
];
const AT = 1798125976326; // one time for all devices, so that a style that was removed on one stays away on the other
let at = 0;
export const READY = [{
  id: 'copy', name: 'Komiks na kuwento', about: '30 shot mula sa reference mo', words: 'Pang-lima na yon', design: 'komiks', palette: 'Puti', filter: 'none', pause: [0.3, 0.06], every: 1.62, jump: 1.12, moves: ['punch', 'zoomIn'], hook: 'big', facts: true,
  transition: 'none', bar: 'none', music: 'suspense', hits: ['Swoosh', 'Pop', 'Sub drop'], pops: false, slices: [3, [1]], person: null, tones: null, aspect: '9:16', effect: 'none', pulse: false, at: AT, made: AT,
  match: { light: 128, contrast: 61, colour: 58, warm: -5, bars: false },
  style: {
    aspect: '9:16', mood: 'suspense', custom: { size: 11 }, words: { shown: true, design: 'komiks', palette: 'Puti', y: 66 }, colours: ['#5273b1', '#eaecf0', '#2a3451', '#ef162f', '#14abf1'],
    shots: SHOTS.map(([seconds, move, amount, light, contrast, colour, warm]) => { const start = at; at += seconds; return { start, seconds, join: 'none', joinSeconds: 0.3, move, amount, look: { light, contrast, colour, warm, bars: false }, edge: 0 }; }),
  },
}];
const FLAG = 'ready-styles';
// Puts them in the list once; what the owner removes stays away.
export function bringReady() {
  try {
    if (localStorage.getItem(FLAG) === '1') return;
    const [kept, gone] = [keptStyles(), goneStyles()];
    const fresh = READY.filter((r) => !kept.some((k) => k.name === r.name) && !gone.some((g) => g.name === r.name));
    if (fresh.length) putStyles({ styles: [...fresh, ...kept], gone });
    localStorage.setItem(FLAG, '1');
  } catch { /* no storage */ }
}
