// The places and the things of the 3D block world. A person is three units high and stands at the origin; the camera looks from +z.
import { makeReal, realOf } from './real-things.js';
import { Kit, T, board, chance, inNature, isPixel, natural, words, isToy } from './bloke-kit.js';
import { meadow, palmCrown } from './nature.js';
import { REAL_ROOMS } from './real-rooms.js';
import { GAME_PLACES, TOY_SETS } from './toy-places.js';
import { realFacade, realStreet, realTowers } from './real-town.js';
import { beast } from './bloke-beasts.js';
import { dotted, PIXEL_SETS } from './bloke-pixel.js';
import { pictureOf, shapeOf } from './art.js';
import { MORE_INSIDE, morePlaces } from './bloke-places.js';
import { CITY_INSIDE, cityPlaces } from './city-places.js';
import { NEW_INSIDE, newPlaces } from './new-places.js';
import { livelier, REAL_PLACES } from './real-places.js';

const { sin, cos, PI } = Math;
const INDOORS = new Set(['home', 'kitchen', 'school', 'office', 'hospital', ...MORE_INSIDE, ...NEW_INSIDE, ...CITY_INSIDE]);
export const isIndoors = (at) => INDOORS.has(at);

/* ---------- things; each stands on 0,0,0 and says how large it is ---------- */

const wheel = (k, x, z, r = 0.5) => k.drum(x, r - 0.16, z, r, r, 0.32, '#2a2438', { turn: [PI / 2, 0, 0], sides: 16 }).drum(x, r - 0.18, z, r * 0.5, r * 0.5, 0.36, '#c9cde0', { turn: [PI / 2, 0, 0], sides: 10 });
const PROPS = {
  jeep: { size: 5.6, build: (k) => { // a jeepney from the side; its nose is to the right
    k.box(-0.6, 0.55, 0, 4.2, 1.05, 1.9, '#d7dbea', '', { round: 0.08 }).box(-0.6, 0.78, 0, 4.24, 0.16, 1.96, '#d1342f').box(-0.6, 1.05, 0, 4.24, 0.14, 1.96, '#f4b51e').box(-0.6, 1.3, 0, 4.24, 0.12, 1.96, '#2f6fd6');
    k.box(-0.6, 2.5, 0, 4.5, 0.2, 2.04, '#d1342f', '', { round: 0.05 }).box(-0.8, 2.7, 0, 3.4, 0.14, 1.6, '#d7dbea').box(2.05, 0.55, 0, 1.2, 0.95, 1.5, '#d7dbea', '', { round: 0.1 }).box(2.68, 0.62, 0, 0.12, 0.72, 1.16, '#8f96b5');
    for (let i = 0; i < 6; i++) k.box(-2.5 + i * 0.72, 1.6, 0.92, 0.1, 0.92, 0.08, '#d7dbea').box(-2.5 + i * 0.72, 1.6, -0.92, 0.1, 0.92, 0.08, '#d7dbea');
    k.box(-0.6, 1.62, 0, 3.9, 0.86, 1.3, '#4a4a7c', '', { ink: false }).box(1.36, 1.6, 0, 0.08, 0.9, 1.7, '#8fd0ff');
    for (const s of [-1, 1]) { wheel(k, -1.9, s * 0.92); wheel(k, 1.8, s * 0.8); k.ball(2.72, 1.2, s * 0.52, 0.17, '#fff2a8').box(2.1, 1.5, s * 0.5, 0.1, 0.34, 0.1, '#f4b51e').ball(2.1, 1.92, s * 0.5, 0.13, '#f4b51e'); }
  }, signs: () => { const s = board(2.9, 0.5, 580, 100, (c, w, h) => { c.fillStyle = '#ffde59'; c.fillRect(0, 0, w, h); words(c, 'BIYAHENG BAYAN', w / 2, h / 2 + 3, 62, '#d1342f', 540); }); s.position.set(-0.8, 2.22, 1.05); return [s]; } },
  trike: { size: 3.6, build: (k) => { // a motorcycle with its side car
    k.box(0.2, 0.42, 0.3, 1.9, 1.1, 1.3, '#2f8f5b', '', { round: 0.12 }).box(0.2, 2.3, 0.3, 2.3, 0.16, 1.6, '#f4b51e', '', { round: 0.04 }).box(0.2, 0.9, 0.3, 1.94, 0.14, 1.36, '#f4b51e');
    for (const x of [-0.7, 1.1]) for (const z of [-0.28, 0.9]) k.box(x, 1.5, z, 0.09, 0.84, 0.09, '#d7dbea');
    k.box(0.05, 1.5, 0.3, 1.4, 0.3, 1, '#d1342f', '', { round: 0.05 }).box(0.2, 0.7, -1, 2, 0.36, 0.42, '#d1342f', '', { round: 0.1 }).box(-0.2, 1.05, -1, 1, 0.16, 0.4, '#2a2438', '', { round: 0.05 }).box(1, 1.1, -1, 0.12, 0.6, 0.12, '#8f96b5').box(1, 1.65, -1, 0.1, 0.1, 1, '#2a2438').ball(1.22, 1.35, -1, 0.17, '#fff2a8');
    wheel(k, -0.8, -1, 0.46); wheel(k, 1.3, -1, 0.46); wheel(k, 0.2, 1.02, 0.42);
  } },
  truck: { size: 5.6, build: (k) => { // an open truck; its nose is to the right
    k.box(-0.9, 0.8, 0, 3.6, 0.3, 2, '#9a6a34', 'plank'); for (const s of [-1, 1]) k.box(-0.9, 1.1, s * 0.95, 3.6, 0.6, 0.12, '#6f8a3a').box(-0.9, 1.3, s * 0.98, 3.4, 0.2, 0.12, '#9a6a34', '', { ink: false }); k.box(-2.66, 1.1, 0, 0.12, 0.6, 2, '#6f8a3a').box(1.5, 0.7, 0, 1.2, 1, 1.9, '#6f8a3a').box(1.4, 2.6, 0, 1.4, 0.16, 2, '#6f8a3a').box(2.6, 0.7, 0, 1.1, 0.8, 1.5, '#6f8a3a').box(3.16, 0.7, 0, 0.1, 0.76, 1.2, '#c9cde0'); for (const x of [0.8, 2]) for (const s of [-1, 1]) k.box(x, 1.6, s * 0.9, 0.12, 1.1, 0.12, '#6f8a3a'); for (const s of [-1, 1]) { wheel(k, -1.6, s * 0.95, 0.56); wheel(k, 2.4, s * 0.85, 0.56); k.box(3.2, 1.05, s * 0.55, 0.12, 0.3, 0.3, '#fff2a8'); }
  } },
  car: { size: 4.4, build: (k) => { k.box(0, 0.45, 0, 4.2, 0.8, 1.9, '#d1342f', '', { round: 0.16 }).box(-0.2, 1.2, 0, 2.4, 0.78, 1.66, '#d1342f', '', { round: 0.16 }).box(-0.2, 1.3, 0, 2.44, 0.5, 1.7, '#8fd0ff', '', { ink: false }).box(-0.2, 1.24, 0, 0.14, 0.66, 1.74, '#d1342f', '', { ink: false }); for (const s of [-1, 1]) { wheel(k, -1.3, s * 0.85, 0.46); wheel(k, 1.3, s * 0.85, 0.46); k.box(2.08, 0.82, s * 0.6, 0.08, 0.22, 0.36, '#fff2a8'); } } },
  fridge: { size: 3.4, build: (k) => k.box(0, 0.08, 0, 1.7, 3.1, 1.4, '#dfe6f4', '', { round: 0.1 }).box(0, 2.1, 0.68, 1.6, 1, 0.12, '#eef2fb', '', { round: 0.05 }).box(0, 0.16, 0.68, 1.6, 1.86, 0.12, '#eef2fb', '', { round: 0.05 }).box(-0.62, 2.3, 0.8, 0.1, 0.56, 0.1, '#8f96b5').box(-0.62, 1.2, 0.8, 0.1, 0.7, 0.1, '#8f96b5').box(0.3, 1.4, 0.76, 0.3, 0.3, 0.04, '#ffd257', '', { turn: [0, 0, 0.12] }).box(0.36, 2.6, 0.76, 0.24, 0.24, 0.04, '#e2542f') },
  store: { size: 6, build: (k) => { // a sari-sari store
    k.box(0, 0, -0.6, 5.2, 3.3, 2.4, '#4fae8f', 'plank').box(0, 1.25, 0.56, 3.9, 1.6, 0.2, '#3a2a4e', '', { ink: false }).box(0, 1.08, 0.86, 4.3, 0.16, 0.8, '#c98d55', 'plank').box(0, 0, -0.5, 5.4, 0.3, 2.6, '#8a7f96', 'stone');
    for (let i = 0; i < 9; i++) k.box(-1.9 + i * 0.475, 1.24, 0.74, 0.05, 1.6, 0.05, '#e6e9f5', '', { ink: false });
    for (let r = 0; r < 2; r++) for (let i = 0; i < 11; i++) k.box(-1.8 + i * 0.36, 2.34 - r * 0.44, 0.84 - r * 0.02, 0.25, 0.36, 0.05, ['#e2542f', '#ffd257', '#3f8f4f', '#2f6fd6', '#ee6a93', '#fff'][(i * 5 + r * 2) % 6], '', { turn: [0, 0, (chance(i + r * 9) - 0.5) * 0.24] });
    for (let i = 0; i < 5; i++) k.drum(-1.6 + i * 0.4, 1.24, 0.96, 0.13, 0.13, 0.36, ['#ffd257', '#ee6a93', '#8fd0ff'][i % 3], { sides: 10 });
    k.box(0, 3.1, 0.9, 5.7, 0.12, 2.2, '#d1342f', 'roof', { turn: [0.24, 0, 0] }).box(-2.05, 0, 1.5, 0.12, 3, 0.12, '#8a5a36').box(2.05, 0, 1.5, 0.12, 3, 0.12, '#8a5a36').box(1.5, 0.45, 2, 1.7, 0.14, 0.5, '#c98d55', 'plank').box(0.9, 0, 2, 0.14, 0.5, 0.4, '#8a5a36').box(2.1, 0, 2, 0.14, 0.5, 0.4, '#8a5a36');
  }, signs: () => { const s = board(4, 0.76, 800, 152, (c, w, h) => { c.fillStyle = '#ffde59'; c.fillRect(0, 0, w, h); c.strokeStyle = '#191531'; c.lineWidth = 12; c.strokeRect(0, 0, w, h); words(c, 'SARI-SARI STORE', w / 2, h / 2 + 4, 92, '#d1342f', 720); }); s.position.set(0, 3.72, 1.2); return [s]; } },
  hut: { size: 6, build: (k) => { // a kubo on its legs
    for (const x of [-1.8, 1.8]) for (const z of [-1.3, 1.3]) k.drum(x, 0, z, 0.13, 0.15, 1.2, '#8a5a36', { sides: 8 });
    k.box(0, 1.1, 0, 4.2, 0.2, 3.2, '#a5763f', 'plank').box(0, 1.3, 0, 3.8, 1.9, 2.8, '#dcae6a', 'nipa').box(-0.7, 1.3, 1.4, 0.9, 1.6, 0.08, '#4a2f34').box(0.9, 1.9, 1.4, 1, 0.8, 0.08, '#4a2f34').box(0.9, 2.76, 1.72, 1.2, 0.08, 0.8, '#b98a45', 'nipa', { turn: [0.5, 0, 0] });
    k.gable(0, 3.1, 0, 5, 1.9, 4.6, '#b98a45', 'nipa').drum(0, 2.4, 0, 0.13, 0.13, 5.1, '#8a5a36', { turn: [0, 0, PI / 2], sides: 8 });
    for (let i = 0; i < 3; i++) k.box(-0.7, 0.24 + i * 0.32, 2.4 - i * 0.3, 1, 0.1, 0.34, '#a5763f');
  } },
  house: { size: 5, build: (k, n = 0) => { const wall = ['#ef9d86', '#8fb2ee', '#f5d98c', '#b79be6', '#9fd6bf'][n % 5]; const roof = ['#a3303f', '#4d3b8f', '#1f7f8f', '#8a2f5c'][n % 4]; k.box(0, 0, 0, 3.8, 3, 3, wall, 'plaster').box(0, 0, 0, 3.95, 0.4, 3.15, '#9a93ad', 'stone').gable(0, 3, 0, 4.4, 1.7, 3.8, roof).box(-0.85, 0, 1.5, 0.96, 1.9, 0.12, '#6b3a36', 'plank'); for (const [x, y] of [[0.85, 1.2], [-0.95, 2.1], [0.95, 2.2]].slice(0, 2)) k.box(x, y, 1.5, 0.9, 0.8, 0.12, '#fff').box(x, y + 0.08, 1.54, 0.7, 0.64, 0.12, '#ffe58a', '', { ink: false }).box(x, y + 0.08, 1.6, 0.06, 0.64, 0.1, '#fff', '', { ink: false }); } },
  pot: { size: 2, build: (k) => { k.drum(0, 0, 0, 0.92, 0.8, 0.9, '#8f96b5', { sides: 20 }).drum(0, 0.86, 0, 1, 1, 0.1, '#c9cde0', { sides: 20 }).drum(0, 0.9, 0, 0.86, 0.86, 0.09, '#e07a2c', { sides: 20, ink: false }); for (const s of [-1, 1]) k.box(s * 1.05, 0.55, 0, 0.3, 0.16, 0.4, '#2a2438', '', { round: 0.03 }); for (let i = 0; i < 8; i++) k.ball(cos(i * 2.4) * 0.52, 1.0, sin(i * 2.4) * 0.52, 0.17, ['#3f8f4f', '#f4b51e', '#e2542f', '#fff4dc'][i % 4]); } },
  cash: { size: 2, build: (k) => { for (let i = 0; i < 6; i++) k.box((chance(i) - 0.5) * 0.12, i * 0.2, 0, 1.7, 0.18, 0.86, i % 2 ? '#7fc8a0' : '#6db8e0', '', { turn: [0, (chance(i + 4) - 0.5) * 0.24, 0] }).box((chance(i) - 0.5) * 0.12, i * 0.2 - 0.005, 0, 0.34, 0.195, 0.9, '#fff4dc', '', { turn: [0, (chance(i + 4) - 0.5) * 0.24, 0], ink: false }); for (let i = 0; i < 5; i++) k.drum(1.25, i * 0.1, 0.3, 0.3, 0.3, 0.09, '#ffc93b', { sides: 16 }); } },
  tv: { size: 2.4, build: (k) => k.box(0, 0.3, 0, 2.3, 1.5, 0.3, '#2a2438', '', { round: 0.06 }).box(0, 0.42, 0.14, 2.06, 1.24, 0.06, '#7cc8ff', '', { ink: false }).box(0, 0, 0, 0.9, 0.3, 0.5, '#2a2438') },
};
// Words of the line that name a thing we can build, and the pictures that stand for it.
const NAMED = [['truck', /\btrak\b|\btruck\w*/i], ['jeep', /\bjeep\w*|\bdyip\w*/i], ['trike', /\btricycle\w*|\btraysikel\w*/i], ['fridge', /\bfreezer\w*|\bref\b|\brefrigerator\w*|\bfridge/i], ['store', /\bsari-?sari\b|\btindahan\w*/i], ['hut', /\bkubo\b/i], ['tv', /\bTV\b|\btelebisyon\w*/i], ['pot', /\bkaldero\w*|\bpagluto|\bnagluto|\bsabaw|\bulam\b/i], ['cash', /\bpera\w*|\bpiso\b|\bsahod|\bsweldo|\bmoney\b/i], ['car', /\bkotse\w*|\bcar\b/i]];
const BY_PICTURE = { '🚙': 'jeep', '🚗': 'car', '🚚': 'truck', '🛻': 'truck', '🚕': 'car', '🏠': 'house', '🏡': 'house', '🛖': 'hut', '🍲': 'pot', '🥘': 'pot', '💵': 'cash', '💰': 'cash', '📺': 'tv', '🏪': 'store', '🧊': 'fridge' };
export const propFor = (say, [...items] = [], real = false) => { while (/[🎵🎶🎼]/u.test(items[0] || '')) items.shift(); return NAMED.find(([, re]) => re.test(say))?.[0] || BY_PICTURE[items[0]] || (real && realOf(items[0]) ? `real:${items[0]}` : '') || (items[0] === '📱' ? 'phone' : items[0] ? `picture:${items[0]}` : ''); };

// Any other thing: its picture, cut out and made thick.
function cutOut(key) {
  const group = new T.Group();
  const map = (canvas) => { const m = new T.CanvasTexture(canvas); m.colorSpace = T.SRGBColorSpace; return m; };
  const [dark, light] = [shapeOf(key, '#191531'), pictureOf(key)];
  if (!light) return group;
  if (isPixel()) { group.add(dotted(light)); return group; }
  const [back, front] = [map(dark), map(light)];
  const plain = (m, tint = '#fff') => new T.MeshBasicMaterial({ map: m, color: tint, alphaTest: 0.5, side: T.DoubleSide });
  const flat = new T.PlaneGeometry(2, 2);
  const edge = plain(back);
  for (let i = 0; i < 9; i++) { const m = new T.Mesh(flat, edge); m.position.set(0, 1, -0.15 + i * 0.034); m.scale.setScalar(i === 4 ? 1.05 : 1.035); m.castShadow = i === 4; group.add(m); }
  for (const s of [-1, 1]) { const m = new T.Mesh(flat, plain(front)); m.position.set(0, 1, s * 0.17); group.add(m); }
  return group;
}
// A phone that shows the amount that is said, or a paper with a red ring around it.
function phone(amount, gold, key) {
  const k = new Kit(); k.box(0, 0, 0, 1.24, 2.3, 0.2, '#2a2438', '', { round: 0.07 });
  const g = k.done();
  const s = board(1.1, 2.12, 440, 848, (c, w, h) => {
    const fill = c.createLinearGradient(0, 0, 0, h); for (const [at, color] of gold ? [[0, '#fff3b0'], [0.45, '#ffd23b'], [1, '#e4541c']] : [[0, '#29b6f2'], [1, '#3b55d9']]) fill.addColorStop(at, color);
    c.fillStyle = fill; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(20,16,60,.4)'; c.fillRect(0, 0, w, 56);
    if (amount) { words(c, gold ? 'PANALO!' : 'BALANSE MO', w / 2, 180, 64, gold ? '#b3271a' : '#fff', 380); c.fillStyle = '#fff'; c.beginPath(); c.roundRect(30, 250, w - 60, 200, 26); c.fill(); words(c, `₱${amount}`, w / 2, 354, 96, gold ? '#d2401b' : '#1653c0', w - 100); }
    const y = amount ? 520 : 130; for (let r = 0; r < (amount ? 2 : 4); r++) for (let i = 0; i < 3; i++) { c.fillStyle = ['#ffd257', '#ff7a59', '#5dd39e', '#fff', '#b79be6'][(r * 3 + i) % 5]; c.beginPath(); c.roundRect(46 + i * 122, y + r * 130, 102, 102, 24); c.fill(); }
    const picture = !amount && key && key !== '📱' && pictureOf(key); if (picture) c.drawImage(picture, 100, 380, 240, 240);
  }, { lit: true });
  s.position.set(0, 1.15, 0.115); g.add(s);
  return g;
}
function paper(amount) {
  const k = new Kit(); k.box(0, 0, 0, 2.3, 1.9, 0.06, '#fdf3b4');
  const g = k.done();
  const s = board(2.24, 1.84, 672, 552, (c, w, h) => { c.fillStyle = '#fdf3b4'; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(60,60,140,.3)'; c.lineWidth = 4; for (let i = 1; i < 8; i++) { c.beginPath(); c.moveTo(30, i * 68); c.lineTo(w - 30, i * 68); c.stroke(); } words(c, `₱${amount}`, w / 2, h / 2, 150, '#191531', w - 170); c.strokeStyle = '#d8232c'; c.lineWidth = 15; c.beginPath(); c.ellipse(w / 2, h / 2, w * 0.43, h * 0.27, -0.05, 0.3, 6.9); c.stroke(); }, { lit: true });
  s.position.set(0, 0.95, 0.035); g.add(s);
  return g;
}
export const makeProp = (...given) => inNature(() => propOf(...given));
function propOf(name, { amount = '', gold = false, key = '', night = false, held = false } = {}) {
  if (name.startsWith('real:')) return makeReal(name.slice(5), night, held);
  const group = new T.Group();
  let size = 2.2;
  if (name.startsWith('beast:')) { const b = beast(name.slice(6)); group.add(b); group.userData.beast = b; size = b.userData.size; } else if (name === 'phone') group.add(phone(amount, gold, key)); else if (name === 'paper') group.add(paper(amount)); else if (name.startsWith('picture:')) group.add(cutOut(name.slice(8))); else {
    const p = PROPS[name]; const k = new Kit(); p.build(k); group.add(k.done()); for (const s of p.signs?.() || []) group.add(s); size = p.size;
  }
  group.userData.size = size;
  return group;
}

/* ---------- places ---------- */

const tree = (k, x, z, s = 1, color = '#4fbf3f') => { k.drum(x, 0, z, 0.2 * s, 0.3 * s, 1.9 * s, '#7a4c38', { sides: 8 }); for (const [a, b, c, r] of [[0, 2.7, 0, 1.15], [-0.75, 2.3, 0.2, 0.8], [0.75, 2.4, 0.1, 0.85], [0.1, 3.4, -0.1, 0.8]]) k.ball(x + a * s, b * s, z + c * s, r * s, color); };
const pine = (k, x, z, s = 1) => { k.drum(x, 0, z, 0.18 * s, 0.24 * s, 1 * s, '#6b4238', { sides: 7 }); for (let i = 0; i < 3; i++) k.drum(x, (0.8 + i * 1) * s, z, 0.05, (1.4 - i * 0.32) * s, 1.5 * s, ['#2f9a4c', '#38ab52', '#46bd58'][i], { sides: 9 }); };
const palm = (k, x, z, s = 1) => { if (natural()) { for (let i = 0; i < 9; i++) k.drum(x + i * i * 0.013 * s, i * 0.52 * s, z, 0.13 * s, 0.17 * s, 0.56 * s, '#8a7a62', { skin: 'plank' }); const top = palmCrown(s); top.position.set(x + 1.05 * s, 4.7 * s, z); k.more.push(top); return; } for (let i = 0; i < 6; i++) k.drum(x + i * i * 0.03 * s, i * 0.75 * s, z, 0.17 * s, 0.22 * s, 0.8 * s, '#a5763f', { sides: 8 }); for (let i = 0; i < 7; i++) { const a = i * 0.9; k.box(x + 0.9 * s + cos(a) * 1.05 * s, 4.45 * s, z + sin(a) * 1.05 * s, 2.3 * s, 0.09, 0.55 * s, i % 2 ? '#4fbf3f' : '#3aa84a', '', { turn: [0, -a, -0.34] }); } for (let i = 0; i < 3; i++) k.ball(x + 0.9 * s + cos(i * 2) * 0.3 * s, 4.25 * s, z + sin(i * 2) * 0.3 * s, 0.2 * s, '#8a5a36'); };
const bushes = (k, n, near, far, color = ['#4fbf3f', '#6bd04a', '#37a548']) => { for (let i = 0; i < n; i++) { const a = PI * (1.02 + chance(i) * 0.96); const r = near + chance(i * 3) * (far - near); k.ball(cos(a) * r, 0.2, sin(a) * r, 0.4 + chance(i * 7) * 0.7, color[i % 3]); } };
const blades = (k, n, spread) => { for (let i = 0; i < n; i++) { const [x, z] = [(chance(i * 2.3) - 0.5) * spread, -chance(i * 5.1) * spread * 0.6 + 3]; if (Math.abs(x) < 1.4 && z > -1.4) continue; k.drum(x, 0, z, 0.01, 0.07, 0.3 + chance(i) * 0.4, i % 2 ? '#4fbf3f' : '#7ddb4e', { sides: 3, ink: false, turn: [0, i, (chance(i * 9) - 0.5) * 0.6] }); } };
const lamp = (k, x, z) => k.drum(x, 0, z, 0.09, 0.14, 4.4, '#3a3558', { sides: 8 }).box(x, 4.3, z, 0.9, 0.12, 0.2, '#3a3558').ball(x + 0.4, 4.2, z, 0.24, '#fff2a8');
const facade = (k, x, z, w, h, color, n, turn = 0) => { // a town house that looks to the street
  if (natural()) { realFacade(k, x, z, w, h, n, turn, makeProp.night); return; }
  const at = (dx, dz) => [x + dx * cos(turn) + dz * sin(turn), z - dx * sin(turn) + dz * cos(turn)];
  const o = { turn: [0, turn, 0] };
  k.box(x, 0, z, w, h, 3, color, 'plaster', o).box(x, h, z, w + 0.3, 0.3, 3.3, '#eef0ff', '', o).gable(x, h + 0.3, z, w + 0.2, 1.4, 3.4, ['#a3303f', '#4d3b8f', '#1f7f8f'][n % 3], 'roof', [0, turn, 0]);
  for (let f = 0; f < Math.floor(h / 2.1); f++) for (let i = 0; i < 2; i++) { const [a, c] = at((i - 0.5) * w * 0.46, 1.5); if (!f && i === 0) { k.box(a, 0, c, 1, 2, 0.16, '#6b3a5c', 'plank', o); continue; } k.box(a, f * 2.1 + 0.85, c, 0.98, 1.1, 0.14, '#fff', '', o).box(a, f * 2.1 + 0.95, c, 0.76, 0.9, 0.22, chance(n * 3 + f + i) > 0.35 ? '#ffe07a' : '#6a78c8', '', { ...o, ink: false }); }
  if (n % 2) { const [a, c] = at(0, 1.9); k.box(a, 2.1, c, w * 0.9, 0.12, 1, ['#ee6a93', '#ffd257', '#5dd39e'][n % 3], 'plank', { turn: [0.3, turn, 0] }); }
};
const WALLS = ['#8fb2ee', '#ef9d86', '#b79be6', '#f5d98c', '#9fd6bf'];

const SETS = {
  street: (k, g, night) => {
    if (natural()) { realStreet(k, g, night, facade); if (g) { const j = makeProp('jeep'); j.position.set(1.7, 0, -11.5); j.rotation.y = 0.5; g.add(j); } return; }
    k.box(0, -0.2, -8, 60, 0.2, 60, '#7d7899', 'stone', { ink: false, grain: 0.22 });
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) facade(k, s * 6.4, 2.5 - i * 4.3, 4, 4.4 + chance(i + s) * 2.4, WALLS[(i * 2 + (s > 0 ? 1 : 0)) % 5], i * 2 + (s > 0 ? 1 : 0), -s * PI / 2);
    for (let i = 0; i < 4; i++) facade(k, -6.6 + i * 4.4, -16, 4, 5 + chance(i + 7) * 3, WALLS[(i + 2) % 5], i + 5);
    lamp(k, -3.7, -3); lamp(k, 3.4, -8); 
    for (let i = 0; i < 12; i++) k.box(-4.6 + i * 0.84, 5.4 - sin((i / 11) * PI) * 0.9, -6, 0.34, 0.42, 0.04, ['#e2542f', '#ffd257', '#5dd39e', '#6f86d6'][i % 4], '', { turn: [0, 0, 0.1] }); // little flags across
    for (const x of [-3.6, 3.7]) k.drum(x, 0, 0.4, 0.42, 0.3, 0.6, '#c46a4a', { sides: 10 }).ball(x, 0.9, 0.4, 0.5, '#4fbf3f');
    if (!g) return; const j = makeProp('jeep'); j.position.set(1.5, 0, -11); j.rotation.y = 0.35; g.add(j);
  },
  city: (k, g, night) => { SETS.street(k, g, night); if (natural()) { realTowers(k, night); return; } for (let i = 0; i < 9; i++) { const h = 13 + chance(i * 3) * 12; const x = -20 + i * 5; k.box(x, 0, -26 - chance(i) * 5, 4.2, h, 4, ['#6f7fc4', '#8a78c4', '#5f93bd'][i % 3], 'plaster'); for (let r = 0; r < 7; r++) for (let c = 0; c < 3; c++) k.box(x - 1.2 + c * 1.2, h - 1.8 - r * 1.7, -23.9, 0.7, 0.9, 0.3, chance(i * 9 + r * 3 + c) > 0.45 ? '#ffe07a' : '#4d5aa8', '', { ink: false }); } },
  market: (k, g) => {
    k.box(0, -0.2, -8, 60, 0.2, 60, natural() ? '#a39d90' : '#8f86a8', 'stone', { ink: false, grain: 0.22 });
    for (const [x, z, r, n] of [[-4.6, -3.4, 0.5, 0], [4.6, -3.4, -0.5, 1], [0, -8, 0, 2], [-7.4, -9, 0.3, 3], [7.4, -9, -0.3, 4]]) {
      const o = (dx, dz) => [x + dx * cos(r) + dz * sin(r), z - dx * sin(r) + dz * cos(r)];
      const t = { turn: [0, r, 0] };
      k.box(x, 0, z, 4, 1.1, 1.5, '#b9824f', 'plank', t);
      for (const s of [-1, 1]) { const [a, c] = o(s * 1.95, 0.7); k.box(a, 0, c, 0.12, 3.6, 0.12, '#8a5a36'); }
      for (let i = 0; i < 8; i++) { const [a, c] = o(-1.79 + i * 0.51, 0.3); k.box(a, 3.4, c, 0.51, 0.12, 2.6, i % 2 ? '#fff' : ['#e2542f', '#2f6fd6', '#3f8f4f'][n % 3], '', { turn: [0.22, r, 0] }); }
      for (let i = 0; i < 26; i++) { const [a, c] = o(-1.7 + (i % 9) * 0.42, 0.45 - Math.floor(i / 9) * 0.4); k.ball(a, 1.25, c, 0.21, [['#e2542f', '#ffd257', '#4fbf3f'], ['#ff9a3d', '#c43a5c', '#8a5bd0'], ['#ffd257', '#4fbf3f', '#e2542f']][n % 3][Math.floor((i % 9) / 3)]); }
    }
    for (let i = 0; i < 6; i++) facade(k, -13 + i * 5.2, -16, 4.6, 5 + chance(i) * 2, WALLS[i % 5], i);

  },
  village: (k, g) => {
    k.box(0, -0.2, -8, 90, 0.2, 90, '#5cc944', 'grass', { ink: false, grain: 0.12 }).box(0, -0.18, -4, 3.6, 0.2, 40, '#d9a86a', 'plaster', { ink: false });
    blades(k, 150, 26); bushes(k, 22, 12, 20); palm(k, -7.6, -5, 1.1); palm(k, 6.6, -9, 1.3); tree(k, 8, -3, 1.1); tree(k, -4, -13, 1.4);
    for (let i = 0; i < 7; i++) k.ball(-24 + i * 8, -3.4, -34, 9 + chance(i) * 3, ['#3f9f6a', '#4fae5c'][i % 2], { scale: [1, 0.8, 0.6], fine: 2 });
    for (let i = 0; i < 9; i++) k.box(2.6 + i * 0.8, 0, 0.2 - i * 0.42, 0.14, 1, 0.12, '#dcae6a').box(-2.6 - i * 0.8, 0, 0.2 - i * 0.42, 0.14, 1, 0.12, '#dcae6a');
    if (!g) return; const a = makeProp('hut'); a.position.set(-4.4, 0, -8); a.rotation.y = 0.4; const b = makeProp('hut'); b.position.set(4.4, 0, -12); b.rotation.y = -0.4; const s = makeProp('store'); s.position.set(5.4, 0, -4.4); s.rotation.y = -0.7; s.scale.setScalar(0.92); g.add(a, b, s);
  },
  farm: (k, g) => {
    k.box(0, -0.2, -8, 90, 0.2, 90, '#6bd04a', 'grass', { ink: false, grain: 0.12 });
    for (let r = 0; r < 6; r++) { k.box(0, -0.06, -3 - r * 2.1, 30, 0.18, 1, '#8a5a3f', 'plaster', { ink: false }); for (let i = 0; i < 17; i++) { const x = -12.5 + i * 1.55 + (r % 2) * 0.6; k.drum(x, 0, -3 - r * 2.1, 0.02, 0.28, 1.1 + chance(i + r * 9) * 0.5, i % 3 ? '#e8c04a' : '#9ed64a', { sides: 5 }); } }
    blades(k, 90, 18); tree(k, -8, -4, 1.3); tree(k, 9, -6, 1.4);
    for (let i = 0; i < 7; i++) k.ball(-24 + i * 8, -3.4, -36, 9 + chance(i) * 3, ['#3f9f6a', '#4fae5c'][i % 2], { scale: [1, 0.8, 0.6], fine: 2 });
    if (!g) return; const a = makeProp('hut'); a.position.set(4.6, 0, -17); a.rotation.y = -0.3; g.add(a);
  },
  forest: (k) => { k.box(0, -0.2, -8, 90, 0.2, 90, '#3fae4f', 'grass', { ink: false, grain: 0.12 }); blades(k, 150, 24); bushes(k, 26, 6, 16); for (let i = 0; i < 26; i++) { const a = PI * (1 + (i % 13) / 12); const r = 7 + Math.floor(i / 13) * 6 + chance(i) * 3; (i % 2 ? pine : tree)(k, cos(a) * r, sin(a) * r, 1.4 + chance(i * 3) * 1.1); } for (let i = 0; i < 6; i++) k.drum(-3 + i * 1.3, 0, -2.4 - chance(i) * 2, 0.1, 0.13, 0.4, '#fff4dc', { sides: 8 }).ball(-3 + i * 1.3, 0.42, -2.4 - chance(i) * 2, 0.3, '#e2542f', { scale: [1, 0.6, 1] }); },
  mountain: (k) => { k.box(0, -0.2, -8, 90, 0.2, 90, '#62bd55', 'grass', { ink: false, grain: 0.12 }); blades(k, 90, 22); for (let i = 0; i < 6; i++) { const [x, h, z] = [-22 + i * 9, 13 + chance(i * 5) * 10, -26 - chance(i) * 8]; k.drum(x, -1, z, 0.4, h * 0.62, h, ['#7a7fb8', '#8d86bd', '#6a74ad'][i % 3], { sides: 7 }).drum(x, h * 0.68 - 1, z, 0.42, h * 0.215, h * 0.33, '#ffffff', { sides: 7 }); } for (let i = 0; i < 10; i++) pine(k, -11 + i * 2.5, -8 - chance(i) * 6, 1 + chance(i * 2) * 0.7); for (let i = 0; i < 9; i++) k.ball(-6 + i * 1.6, 0.1, -3 - chance(i) * 3, 0.3 + chance(i * 2) * 0.5, '#9a9bb8', { fine: 0 }); },
  beach: (k) => { k.box(0, -0.2, 0, 90, 0.2, 26, '#ffdf9a', 'sand', { ink: false }).box(0, -0.3, -40, 120, 0.25, 58, '#2f9fe0', 'plaster', { ink: false }).box(0, -0.12, -11.4, 90, 0.08, 0.7, '#ffffff', '', { ink: false }).box(0, -0.12, -14, 60, 0.08, 0.3, '#bfeaff', '', { ink: false }); palm(k, -5.4, -4, 1.3); palm(k, 6, -6, 1.5); palm(k, 9, -3, 1.1); k.box(-1.6, 0.05, -14.5, 5, 0.6, 1.1, '#e2542f', '', { round: 0.2 }).box(-1.6, 0.6, -14.5, 0.12, 3.6, 0.12, '#8a5a36').add(new T.ConeGeometry(1.5, 3, 3), { at: [-1.2, 2.6, -14.5], color: '#fff4dc', scale: [1, 1, 0.1] }).box(-1.6, 0, -16.2, 5, 0.14, 0.14, '#dcae6a').box(-1.6, 0, -12.8, 5, 0.14, 0.14, '#dcae6a'); for (let i = 0; i < 8; i++) k.ball(-5 + i * 1.4, 0.02, -1.8 - chance(i) * 3, 0.16, ['#ffb0c4', '#fff', '#ffd257'][i % 3]); },
  sea: (k) => { k.box(0, -0.2, -8, 90, 0.2, 90, '#e8cf94', 'plaster', { ink: false }); for (let i = 0; i < 16; i++) { const a = PI * (1 + i / 15); const r = 6 + chance(i) * 6; for (let j = 0; j < 4; j++) k.drum(cos(a) * r + (j - 1.5) * 0.4, 0, sin(a) * r, 0.1, 0.2, 1.4 + chance(i * 3 + j) * 2.4, ['#ee6a93', '#ff9a3d', '#8a5bd0', '#5dd39e'][i % 4], { sides: 6, turn: [0, 0, (j - 1.5) * 0.2] }); } bushes(k, 12, 8, 14, ['#2f8fa8', '#5a6fc0', '#3fa89a']); for (let i = 0; i < 12; i++) { const [x, y, z] = [(chance(i * 2) - 0.5) * 14, 2 + chance(i * 3) * 6, -5 - chance(i) * 7]; k.ball(x, y, z, 0.34, ['#ff9a3d', '#ffd257', '#ee6a93'][i % 3], { scale: [1.4, 0.9, 0.5] }).add(new T.ConeGeometry(0.3, 0.44, 4), { at: [x - 0.6, y, z], turn: [0, 0, -PI / 2], color: ['#ff9a3d', '#ffd257', '#ee6a93'][i % 3], scale: [1, 1, 0.4] }); } },
  sky: (k) => { for (let i = 0; i < 44; i++) { const [x, z] = [(chance(i * 2) - 0.5) * 26, 5 - chance(i * 3) * 24]; k.ball(x, -1 - chance(i) * 0.5, z, 1.3 + chance(i * 5) * 0.8, i % 3 ? '#ffffff' : '#dfe8ff', { scale: [1.4, 0.7, 1.1] }); } for (let i = 0; i < 9; i++) for (let j = 0; j < 4; j++) k.ball(-16 + i * 4 + j * 1.1, 6 + chance(i) * 8 + (j % 2) * 0.5, -18 - chance(i * 3) * 8, 1.3, '#ffffff', { scale: [1.2, 0.7, 0.8] }); },
  space: (k) => { k.box(0, -0.2, -8, 90, 0.2, 90, '#8f86c0', 'plaster', { ink: false }); for (let i = 0; i < 14; i++) { const a = PI * (1 + chance(i)); const r = 4 + chance(i * 3) * 13; k.add(new T.TorusGeometry(0.6 + chance(i * 2), 0.2, 6, 16), { at: [cos(a) * r, 0, sin(a) * r], turn: [PI / 2, 0, 0], color: '#a79fd6' }); } k.ball(-9, 12, -26, 4.4, '#ff9a6a', { fine: 3 }).add(new T.TorusGeometry(6.6, 0.4, 5, 36), { at: [-9, 12, -26], turn: [1.2, 0.3, 0], color: '#ffd9a0', scale: [1, 1, 0.4] }).ball(9, 16, -30, 2.4, '#5dd3c8', { fine: 2 }); k.box(6, 0.6, -8, 2, 3.4, 2, '#eef0ff', '', { round: 0.4 }).drum(6, 4, -8, 0.05, 1.1, 1.8, '#e2542f', { sides: 12 }); for (let i = 0; i < 40; i++) k.ball((chance(i * 2) - 0.5) * 60, 6 + chance(i * 3) * 26, -34, 0.12, '#fff', { ink: false, fine: 0 }); },
  plain: (k) => { k.box(0, -0.2, -8, 60, 0.2, 60, '#8a94cc', 'stone', { ink: false, grain: 0.22 }).box(0, 0, -9, 40, 9, 1, '#a3addb', 'brick').box(0, 9, -9, 40, 0.7, 1.6, '#c4cbea', 'plaster'); for (let i = 0; i < 7; i++) if (i !== 3) k.box(-15 + i * 5, 0, -8.3, 1, 9, 0.7, '#c4cbea', 'plaster').box(-15 + i * 5, 0, -8.2, 1.3, 0.8, 1, '#c4cbea', 'plaster').box(-12.5 + i * 5, 9.7, -9, 1.5, 1.2, 1.4, '#c4cbea', 'plaster'); k.box(0, 0, -8.42, 3.4, 4, 0.3, '#2a2147', 'plank').drum(0, 2.3, -8.55, 1.7, 1.7, 0.5, '#2a2147', { turn: [PI / 2, 0, 0], sides: 24 }); for (let i = 0; i < 11; i++) { const a = (PI * i) / 10; k.box(cos(a) * 2.1, 3.7 + sin(a) * 2.1, -8.4, 0.7, 0.6, 0.6, '#c4cbea', 'plaster', { turn: [0, 0, a + PI / 2] }); } for (const x of [-3.4, 3.4]) for (let i = 0; i < 3; i++) k.drum(x + (i - 1) * 0.36, 0, -5 + (i % 2) * 0.3, 0.12, 0.13, 0.5 + chance(i + x) * 0.6, '#fff4dc', { sides: 8 }).ball(x + (i - 1) * 0.36, 0.72 + chance(i + x) * 0.6, -5 + (i % 2) * 0.3, 0.1, '#ffd257', { ink: false, scale: [1, 1.7, 1] }); },
};
// Rooms: two walls beside, one behind, and what stands there.
function room(k, wall, floor, skin) {
  k.box(0, -0.2, -1, 13, 0.2, 14, floor, skin, { ink: false, grain: skin === 'plank' ? 0.25 : 0.3 }).box(0, 0, -5.7, 13, 7, 0.4, wall, 'plaster').box(-6.3, 0, -1, 0.4, 7, 10, wall, 'plaster').box(6.3, 0, -1, 0.4, 7, 10, wall, 'plaster').box(0, 0, -5.45, 12.6, 0.36, 0.16, '#fff').box(0, 6.6, -5.45, 12.6, 0.3, 0.2, '#fff');
}
const pane = (k, x, y, night, z = -5.46) => { k.box(x, y, z, 2.3, 2.3, 0.16, '#fff').box(x, y + 0.16, z + 0.02, 1.96, 1.96, 0.16, night ? '#3a48b0' : '#8fd8ff', '', { ink: false }).box(x, y + 0.16, z + 0.06, 0.1, 1.96, 0.16, '#fff', '', { ink: false }).box(x, y + 1.1, z + 0.06, 1.96, 0.1, 0.16, '#fff', '', { ink: false }); for (const s of [-1, 1]) k.box(x + s * 1.35, y - 0.3, z + 0.16, 0.6, 2.9, 0.16, '#e2542f', 'plank'); };
Object.assign(SETS, {
  home: (k, g, night) => { room(k, '#9db8ea', '#c08552', 'plank'); pane(k, 2.7, 2.7, night); k.box(-3.1, 0, -4.4, 3.6, 0.9, 1.5, '#2f9a8f', '', { round: 0.12 }).box(-3.1, 0.7, -5, 3.6, 1.3, 0.5, '#2f9a8f', '', { round: 0.12 }); for (const x of [-4.8, -1.4]) k.box(x, 0, -4.4, 0.5, 1.3, 1.6, '#28867d', '', { round: 0.1 }); k.box(-3.8, 0.9, -4.6, 0.8, 0.7, 0.3, '#ffd257', '', { round: 0.08 }).box(-3.1, 3.4, -5.45, 1.8, 1.4, 0.14, '#8a5a36').box(-3.1, 3.52, -5.4, 1.56, 1.16, 0.14, '#ffe7a8', '', { ink: false }).ball(-3.4, 4.1, -5.32, 0.28, '#e2542f', { ink: false, scale: [1, 1, 0.2] }).box(0, -0.02, -0.6, 5, 0.06, 3.6, '#c46a9a', 'tile').drum(5, 0, -4.4, 0.44, 0.32, 0.7, '#c46a4a', { sides: 10 }).box(2.8, 0, -4.7, 2.4, 1.1, 0.9, '#a5763f', 'plank'); for (let i = 0; i < 7; i++) k.box(5 + cos(i) * 0.3, 0.7, -4.4 + sin(i) * 0.3, 0.2, 1.4, 0.08, '#4fbf3f', '', { turn: [sin(i) * 0.5, 0, cos(i) * 0.5] }); if (!g) return; const tv = makeProp('tv'); tv.scale.setScalar(0.7); tv.position.set(2.8, 1.1, -4.6); g.add(tv); },
  kitchen: (k, g, night) => { room(k, '#c9b7ec', '#d6d3e6', 'tile'); pane(k, 0, 3, night); k.box(-1.2, 0, -4.7, 7, 1.7, 1.3, '#f3efe6', 'plank').box(-1.2, 1.7, -4.65, 7.2, 0.18, 1.5, '#c98d55', 'plank'); for (let i = 0; i < 4; i++) k.box(-3.8 + i * 1.7, 0.2, -4.02, 1.4, 1.3, 0.08, '#ffffff').box(-3.3 + i * 1.7, 1, -3.94, 0.08, 0.3, 0.06, '#8f96b5'); k.box(-3.6, 4, -5.2, 2.7, 1.7, 0.9, '#ffffff', 'plank').box(-2, 1.88, -4.6, 1.5, 0.12, 1, '#2a2438'); for (let i = 0; i < 4; i++) k.drum(0.3 + i * 0.4, 1.88, -4.8, 0.14, 0.14, 0.42, ['#ffd257', '#e2542f', '#5dd39e', '#8a5bd0'][i], { sides: 10 }); if (!g) return; const f = makeProp('fridge'); f.position.set(4.4, 0, -4.4); f.scale.setScalar(1.24); const p = makeProp('pot'); p.position.set(-2, 2, -4.6); p.scale.setScalar(0.5); g.add(f, p); },
  school: (k, g) => { room(k, '#9fd6bf', '#c08552', 'plank'); for (const [x, z] of [[-3.7, -2.4], [3.7, -2.4], [-3.7, 0.2], [3.7, 0.2]]) k.box(x, 1.2, z, 1.7, 0.14, 1, '#dcae6a', 'plank').box(x - 0.7, 0, z, 0.12, 1.2, 0.8, '#5a5f8a').box(x + 0.7, 0, z, 0.12, 1.2, 0.8, '#5a5f8a').box(x, 1.34, z, 0.6, 0.14, 0.44, ['#e2542f', '#2f6fd6'][x > 0 ? 1 : 0]); if (!g) return; const b = board(6.4, 2.9, 960, 435, (c, w, h) => { c.fillStyle = '#a5763f'; c.fillRect(0, 0, w, h); c.fillStyle = '#23594a'; c.fillRect(22, 22, w - 44, h - 44); words(c, 'A B K D E', w / 2, 140, 110, '#eafff4', 760); words(c, '2 + 3 = 5', w / 2, 300, 84, '#ffe79a', 500); }); b.position.set(0, 4, -5.44); g.add(b); },
  office: (k, g, night) => { room(k, '#aeb9dc', '#7f86b8', 'tile'); pane(k, -3.4, 2.7, night); for (const x of [-3.4, 3.4]) { k.box(x, 1.5, -3.6, 3, 0.16, 1.4, '#dcae6a', 'plank').box(x - 1.3, 0, -3.6, 0.16, 1.5, 1.2, '#5a5f8a').box(x + 1.3, 0, -3.6, 0.16, 1.5, 1.2, '#5a5f8a').box(x, 1.95, -3.8, 1.5, 1, 0.12, '#2a2438').box(x, 2.03, -3.72, 1.34, 0.84, 0.08, '#7cc8ff', '', { ink: false }).box(x, 1.66, -3.8, 0.4, 0.3, 0.3, '#2a2438'); } k.box(3.4, 0, -5.2, 2, 5, 0.7, '#8a5a36', 'plank'); if (!g) return; const c = board(2.4, 1.6, 480, 320, (x, w, h) => { x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); [0.3, 0.5, 0.42, 0.7, 0.86].forEach((v, i) => { x.fillStyle = ['#6f86d6', '#e2542f', '#ffd257', '#5dd39e', '#8a5bd0'][i]; x.fillRect(40 + i * 84, h - 24 - v * 250, 62, v * 250); }); }); c.position.set(0, 4, -5.44); g.add(c); },
  hospital: (k, g, night) => { room(k, '#cfe4f5', '#dfe6f4', 'tile'); pane(k, 3.6, 2.8, night); k.box(-3.2, 0.7, -3.8, 4, 0.5, 1.9, '#ffffff', '', { round: 0.1 }).box(-4.4, 1.2, -3.8, 1.1, 0.34, 1.4, '#eaf2ff', '', { round: 0.1 }).box(-2.5, 1.1, -3.8, 2.6, 0.2, 2, '#6fc4c0', '', { round: 0.05 }).box(-5.2, 0, -3.8, 0.16, 2.2, 1.9, '#8f96b5'); for (const x of [-4.8, -1.6]) k.box(x, 0, -3.1, 0.14, 0.7, 0.14, '#8f96b5'); k.box(0, 3.6, -5.44, 1.5, 0.5, 0.12, '#e23b45').box(0, 3.1, -5.44, 0.5, 1.5, 0.12, '#e23b45').drum(-0.7, 0, -4, 0.05, 0.05, 3.6, '#8f96b5', { sides: 6 }).box(-0.7, 3, -4, 0.5, 0.7, 0.16, '#d8f0ff', '', { round: 0.05 }); },
});
Object.assign(SETS, morePlaces({ room, pane, tree, lamp, facade, blades, WALLS })); const NEW = { ...newPlaces({ room, pane, tree, lamp }), ...cityPlaces({ room, pane, tree }) }; Object.assign(SETS, NEW);
const GREEN = { forest: [], farm: [], village: [(x) => Math.abs(x) < 1.9], mountain: [], river: [], mayon: [], banaue: [(x, z) => z < -8], chocolate: [], paoay: [(x) => Math.abs(x) < 2.8], luneta: [(x) => Math.abs(x) < 6], graveyard: [], haunted: [] };
export const buildPlace = (at, night) => inNature(() => { makeProp.night = night; const [k, g, live] = [new Kit(), new T.Group(), []]; const room = GAME_PLACES[at] || (isToy() && TOY_SETS[at]) || ((natural() || isToy()) && REAL_ROOMS[at]); ((isPixel() && !GAME_PLACES[at] && PIXEL_SETS[at]) || room || SETS[at] || REAL_PLACES[at] || SETS.plain)(k, g, night, room || REAL_PLACES[at] || NEW[at] ? live : makeProp); g.add(k.done()); livelier(at, g, live); if (natural() && GREEN[at]) { const [free] = GREEN[at]; g.add(meadow({ free, n: at === 'luneta' ? 900 : 2300, high: at === 'forest' ? 0.42 : 0.32 })); } g.userData.live = (t) => { for (const go of live) go(t); }; g.userData.live(1.2); return g; });
export const CROWDED = new Set(['street', 'city', 'market', 'village', 'school', 'plain', 'eatery', 'terminal', 'basketball', 'church', 'lobby', 'mall', 'airport', 'park', 'fair', 'bank', 'court']);
