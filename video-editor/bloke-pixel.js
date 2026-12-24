// The open places of the pixel look, where fields, trees and hills are made of cubes. The rooms and streets are those of the ink look, built from cubes.
import { Kit, T, chance } from './bloke-kit.js';

const { max } = Math;
// Plants as flat pictures that stand in rows both ways, so that a field looks full from every side.
let crops = null;
function cropMat() {
  if (crops) return crops;
  const canvas = Object.assign(document.createElement('canvas'), { width: 64, height: 32 });
  const c = canvas.getContext('2d');
  for (let i = 0; i < 16; i++) { const x = i * 4 + Math.floor(chance(i) * 2); const top = Math.floor(chance(i * 3) * 7); const young = chance(i * 7) > 0.72; for (let y = 31; y > top; y--) { c.fillStyle = young ? ['#4fae2a', '#6fd23a'][y % 2] : y < top + 10 ? ['#ffd83a', '#e6b41e', '#c8921a'][(x + y) % 3] : ['#d8a820', '#a5b52a'][y % 2]; c.fillRect(x + (y < top + 10 && y % 2 ? -1 : 0), y, y < top + 10 ? 3 : 1, 1); } }
  const map = new T.CanvasTexture(canvas); Object.assign(map, { wrapS: T.RepeatWrapping, colorSpace: T.SRGBColorSpace, magFilter: T.NearestFilter, minFilter: T.NearestMipmapLinearFilter });
  crops = new T.MeshLambertMaterial({ map, alphaTest: 0.4, side: T.DoubleSide, vertexColors: true });
  return crops;
}
function field(x0, x1, z0, z1, high = 1.3, step = 0.62) {
  const [position, normal, uv, color] = [[], [], [], []];
  const wall = (a, b, c, d) => { const long = Math.hypot(c - a, d - b) / 4; const off = chance(a * 7 + b * 3); const tint = 0.82 + chance(a + b * 5) * 0.2; for (const [p, q] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) { position.push(p ? c : a, q * high, p ? d : b); normal.push(0, 1, 0.2); uv.push(off + p * long, q); color.push(tint, tint, tint); } };
  for (let z = z0; z <= z1; z += step) wall(x0, z, x1, z);
  for (let x = x0; x <= x1; x += step * 1.5) wall(x, z0, x, z1);
  const g = new T.BufferGeometry();
  for (const [name, list, wide] of [['position', position, 3], ['normal', normal, 3], ['uv', uv, 2], ['color', color, 3]]) g.setAttribute(name, new T.BufferAttribute(new Float32Array(list), wide));
  const mesh = new T.Mesh(g, cropMat()); mesh.receiveShadow = true;
  return mesh;
}
const tree = (k, x, z, s = 1, color = '#5ccc22') => { k.box(x, 0, z, 0.5 * s, 2.6 * s, 0.5 * s, '#8a5a34', 'plank'); k.ball(x, 3.5 * s, z, 1.5 * s, color, { scale: [1.25, 0.7, 1.25] }).ball(x + 0.9 * s, 3 * s, z + 0.3 * s, 0.9 * s, color, { scale: [1.1, 0.7, 1.1] }); };
const fence = (k, x0, x1, z) => { for (let x = x0; x <= x1; x += 1) k.box(x, 0, z, 0.24, 1.15, 0.24, '#e0a84a', 'plank').box(x + 0.5, 0.75, z, 1, 0.18, 0.12, '#e0a84a', 'plank').box(x + 0.5, 0.35, z, 1, 0.18, 0.12, '#e0a84a', 'plank'); };
const mesas = (k, color = '#f1e3bd') => { for (let i = 0; i < 13; i++) { const h = 2.2 + Math.floor(chance(i * 5) * 5); k.box(-48 + i * 8, 0, -44 - chance(i) * 6, 8.4, h, 8, color, 'plaster').box(-48 + i * 8 + 1.5, h, -45, 4, 1, 5, color, 'plaster'); } };
const steps = (k, color) => { for (let i = 0; i < 9; i++) k.box(-32 + i * 8, 0, -31 - (i % 2) * 2, 8, 0.7 + (i % 3) * 0.6, 5, color, 'grass'); };

export const PIXEL_SETS = {
  farm: (k, g) => {
    k.box(0, -0.2, -14, 110, 0.2, 110, '#fff', 'soil', { ink: false }); steps(k, '#7ed63a'); mesas(k);
    k.box(-3, -0.14, 1, 3, 0.17, 2, '#8fe044', 'grass').box(3, -0.14, -0.6, 2, 0.17, 2, '#8fe044', 'grass').box(0, -0.12, 6, 60, 0.15, 2, '#f0c860', 'plaster');
    fence(k, -13, -2, -2.4); fence(k, 2, 13, -2.4); tree(k, -9, -24, 1.7); tree(k, -5.6, -25, 1.4); tree(k, 11, -23, 1.6); tree(k, 13, -4, 1.1);
    g?.add(field(-17, 17, -21, -3.2));
  },
  village: (k, g, night, prop) => {
    k.box(0, -0.2, -14, 110, 0.2, 110, '#fff', 'grass', { ink: false }); steps(k, '#7ed63a'); mesas(k, '#a9d07a');
    k.box(0, -0.13, -4, 3, 0.16, 36, '#d08a4a', 'plaster'); fence(k, -12, -3, -3); fence(k, 3, 12, -3); tree(k, -8.4, -9, 1.4); tree(k, 8.6, -14, 1.7); tree(k, 10, -3, 1.1); 
    if (!g) return; for (const [name, x, z, r, s] of [['hut', -5.2, -9, 0.3, 1], ['hut', 5, -15, -0.3, 1.1], ['store', 5.6, -6, -0.6, 0.9]]) { const p = prop(name); p.position.set(x, 0, z); p.rotation.y = r; p.scale.setScalar(s); g.add(p); } g.add(field(-22, -9, -22, -13));
  },
  forest: (k) => { k.box(0, -0.2, -14, 110, 0.2, 110, '#fff', 'grass', { ink: false }); for (let i = 0; i < 17; i++) tree(k, -13 + (i % 9) * 3.2 + chance(i), -5 - Math.floor(i / 9) * 6 - chance(i * 3) * 3, 1.1 + chance(i * 5) * 0.9, ['#3f9f2a', '#5ccc22', '#2f8a34'][i % 3]); for (let i = 0; i < 7; i++) k.box(-5 + i * 1.7, 0, -2.4 - chance(i) * 2, 0.2, 0.4, 0.2, '#fff4dc').box(-5 + i * 1.7, 0.4, -2.4 - chance(i) * 2, 0.6, 0.3, 0.6, '#e2402f'); },
  mountain: (k) => { k.box(0, -0.2, -14, 110, 0.2, 110, '#fff', 'grass', { ink: false }); for (let m = 0; m < 6; m++) { const [x, z, h] = [-24 + m * 10, -30 - chance(m) * 6, 8 + Math.floor(chance(m * 5) * 6)]; for (let i = 0; i < h; i++) { const w = 13 * (1 - i / h) + 1.6; k.box(x + (chance(i + m) - 0.5), i * 1.3, z, w, 1.3, w, i > h * 0.62 ? '#ffffff' : i < 2 ? '#7ed63a' : '#a49ca4', i > h * 0.62 ? 'plaster' : 'stone'); } } for (let i = 0; i < 8; i++) tree(k, -13 + i * 3.8, -9 - chance(i) * 6, 1 + chance(i * 2) * 0.6, '#3f9f2a'); for (let i = 0; i < 8; i++) k.box(-6 + i * 1.7, 0, -3 - chance(i) * 3, 0.6 + chance(i) * 0.5, 0.5, 0.7, '#a49ca4', 'stone'); },
};
// Flat clouds of blocks that drift by.
export function cloudsOf(seed) {
  const position = [];
  for (let n = 0; n < 15; n++) { const [x, y, z] = [(chance(n * 3 + seed) - 0.5) * 110, 17 + chance(n * 5) * 13, -22 - chance(n * 7) * 44]; for (let i = 0; i < 7; i++) { const [w, d] = [4 + Math.floor(chance(n + i * 3) * 5), 3 + Math.floor(chance(n * 2 + i) * 4)]; const g = new T.BoxGeometry(w, 1, d).toNonIndexed(); g.translate(x + Math.floor((chance(i * 5 + n) - 0.5) * 11), y, z + Math.floor((chance(i * 9 + n) - 0.5) * 8)); position.push(...g.attributes.position.array); } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(position), 3));
  return new T.Mesh(g, new T.MeshBasicMaterial({ color: '#ffffff', fog: false }));
}
// A thing from its picture: every dot becomes a cube.
export function dotted(picture, most = 26) {
  const canvas = Object.assign(document.createElement('canvas'), { width: most, height: most });
  const c = canvas.getContext('2d', { willReadFrequently: true }); c.imageSmoothingQuality = 'high'; c.drawImage(picture, 0, 0, most, most);
  const { data } = c.getImageData(0, 0, most, most);
  const k = new Kit(); const side = 2 / most;
  const at = (x, y) => (y * most + x) * 4;
  for (let y = 0; y < most; y++) for (let x = 0; x < most; x++) { // dots of one colour in a row become one bar
    const i = at(x, y); if (data[i + 3] < 120) continue;
    let n = 1; while (x + n < most && data[at(x + n, y) + 3] >= 120 && max(...[0, 1, 2].map((q) => Math.abs(data[at(x + n, y) + q] - data[i + q]))) < 9) n++;
    k.box((x + n / 2) * side - 1, 2 - (y + 1) * side, 0, n * side, side, side * 3, `rgb(${data[i]},${data[i + 1]},${data[i + 2]})`);
    x += n - 1;
  }
  return k.done();
}
