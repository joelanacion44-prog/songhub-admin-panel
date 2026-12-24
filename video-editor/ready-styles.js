// Styles that are there from the beginning in the list of copied ones, measured from videos that the owner gave as examples. Only numbers: no picture, no sound.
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
// A film in a world of blocks: one word at a time, straight cuts, the camera flies.
const BLOCKS = [
  [1.1, 'punch', 0.1, 126, 39, 86, -52],
  [1.13, 'punch', 0.1, 126, 39, 86, -52],
  [1.44, 'in', 0.38, 121, 42, 52, -25],
  [1.73, 'in', 0.08, 99, 39, 53, -21],
  [0.7, 'in', 0.16, 157, 51, 54, 18],
  [1.1, 'in', 0.08, 130, 43, 79, -10],
  [1.4, 'in', 0.08, 156, 53, 55, 7],
  [1.63, 'in', 0.08, 127, 46, 77, -14],
  [1.97, 'punch', 0.08, 115, 45, 57, -29],
  [1.2, 'in', 0.08, 90, 35, 75, 56],
  [2.4, 'in', 0.08, 122, 40, 42, -38],
  [2.1, 'in', 0.08, 122, 40, 42, -38],
  [1.25, 'in', 0.26, 126, 43, 65, 1],
  [0.65, 'in', 0.08, 115, 37, 72, -54],
  [1.0, 'punch', 0.14, 118, 50, 43, -26],
  [1.8, 'punch', 0.14, 118, 50, 43, -26],
  [1.53, 'punch', 0.14, 118, 50, 43, -26],
  [1.1, 'in', 0.12, 123, 50, 68, -23],
  [1.07, 'down', 0.08, 120, 47, 59, 0],
];
// A film in a world of small cubes: high above the land, low on the ground, strong sun.
const PIXELS = [
  [2.47, 'up', 0.3, 162, 32, 139, 66],
  [1.5, 'in', 0.08, 152, 59, 134, 37],
  [0.83, 'punch', 0.08, 137, 55, 106, 30],
  [1.37, 'punch', 0.08, 146, 51, 125, 17],
  [1.26, 'punch', 0.08, 146, 51, 125, 17],
  [0.84, 'in', 0.08, 138, 51, 156, -92],
  [0.83, 'punch', 0.1, 130, 58, 95, 23],
  [1.8, 'in', 0.08, 136, 31, 146, 137],
  [0.9, 'punch', 0.12, 104, 64, 78, 24],
  [1.4, 'in', 0.24, 114, 64, 77, 10],
  [0.97, 'in', 0.06, 162, 45, 88, 8],
  [1.0, 'in', 0.08, 153, 42, 125, 80],
  [1.4, 'in', 0.08, 153, 42, 125, 80],
  [0.91, 'in', 0.08, 121, 65, 76, 5],
  [3.19, 'in', 0.08, 159, 38, 135, 107],
];
const shotsFrom = (rows) => { let at = 0; return rows.map(([seconds, move, amount, light, contrast, colour, warm]) => { const start = at; at += seconds; return { start, seconds, join: 'none', joinSeconds: 0.3, move, amount, look: { light, contrast, colour, warm, bars: false }, edge: 0 }; }); };
export const READY = [{
  id: 'copy', name: 'Komiks na kuwento', about: '30 shot mula sa reference mo', words: 'Pang-lima na yon', design: 'komiks', palette: 'Puti', filter: 'none', pause: [0.3, 0.06], every: 1.62, jump: 1.12, moves: ['punch', 'zoomIn'], hook: 'big', facts: true,
  transition: 'none', bar: 'none', music: 'suspense', hits: ['Swoosh', 'Pop', 'Sub drop'], pops: false, slices: [3, [1]], person: null, tones: null, aspect: '9:16', effect: 'none', pulse: false, at: AT, made: AT,
  match: { light: 128, contrast: 61, colour: 58, warm: -5, bars: false },
  style: {
    aspect: '9:16', mood: 'suspense', custom: { size: 11 }, words: { shown: true, design: 'komiks', palette: 'Puti', y: 66 }, colours: ['#5273b1', '#eaecf0', '#2a3451', '#ef162f', '#14abf1'],
    shots: shotsFrom(SHOTS),
  },
}, {
  id: 'copy', name: '3D bloke na kuwento', about: '19 shot mula sa reference mo', words: 'mas malaki sa langit.', design: 'isa', palette: 'Puti', filter: 'none', pause: [0.3, 0.06], every: 1.38, jump: 1.12, moves: ['zoomIn'], hook: 'big', facts: false,
  transition: 'none', bar: 'none', music: 'epic', hits: ['Swoosh', 'Sub drop', 'Pop'], pops: false, slices: [1, [1]], person: null, tones: null, aspect: '9:16', effect: 'none', pulse: false, at: AT + 1, made: AT + 1,
  match: { light: 118, contrast: 42, colour: 58, warm: -17, bars: false },
  style: { aspect: '9:16', mood: 'epic', custom: { size: 7 }, words: { shown: true, design: 'isa', palette: 'Puti', y: 69 }, colours: ['#334a8d', '#7887b1', '#2d284c', '#d4acb1', '#01b1c8'], shots: shotsFrom(BLOCKS) },
}, {
  id: 'copy', name: '3D piksel na kuwento', about: '15 shot mula sa reference mo', words: '20,000 na gutom', design: 'isa', palette: 'Puti', filter: 'none', pause: [0.3, 0.06], every: 1.38, jump: 1.12, moves: ['zoomIn', 'punch'], hook: 'big', facts: false,
  transition: 'none', bar: 'none', music: 'nakakatawa', hits: ['Swoosh', 'Pop', 'Sub drop'], pops: false, slices: [1, [1]], person: null, tones: null, aspect: '9:16', effect: 'none', pulse: false, at: AT + 2, made: AT + 2,
  match: { light: 144, contrast: 45, colour: 119, warm: 45, bars: false },
  style: { aspect: '9:16', mood: 'nakakatawa', custom: { size: 10 }, words: { shown: true, design: 'isa', palette: 'Puti', y: 69 }, colours: ['#eb9037', '#2f8ff8', '#71abf7', '#b1920e', '#fad26a'], shots: shotsFrom(PIXELS) },
}];
const FLAG = 'ready-styles'; // how many of them were brought already
// Puts each in the list once; what the owner removes stays away.
export function bringReady() {
  try {
    const had = Number(localStorage.getItem(FLAG)) || 0;
    if (had >= READY.length) return;
    const [kept, gone] = [keptStyles(), goneStyles()];
    const fresh = READY.slice(had).reverse().filter((r) => !kept.some((k) => k.name === r.name) && !gone.some((g) => g.name === r.name));
    if (fresh.length) putStyles({ styles: [...fresh, ...kept], gone });
    localStorage.setItem(FLAG, String(READY.length));
  } catch { /* no storage */ }
}
