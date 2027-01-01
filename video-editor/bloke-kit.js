// The building kit of the 3D block world: boxes, drums, cones and balls in ink and flat light, joined into a few big shapes so that an old computer can draw them.
// THREE is fetched only when somebody uses this style.
import { foliage, giveThree, groundOf, roughen, tufts, water, whatIs } from './nature.js';
export let T = null;
let loading = null;
export const loadThree = () => (loading ??= import('./vendor/three.js').then((m) => { T = m; giveThree(m); }).catch((error) => { loading = null; throw error; }));

// Three looks from one kit: 'ink' draws smooth blocks with lines, 'pixel' builds everything from small cubes with coarse dots, 'film' has round edges, soft light and no lines.
// clean: surfaces without scratches and stains, for the style engine.
let look = 'ink'; let clean = false;
export const setLook = (name, tidy = false) => { look = name; clean = tidy; };
export const isFilm = () => look === 'film' || look === 'cine' || look === 'toy';
export const isToy = () => look === 'toy'; // shining plastic, and a floor of building plates
export const isPixel = () => look === 'pixel';
// Places and their things may look natural (nature.js) while the people stay drawn: allowed says whether this world does, inNature is wrapped around what builds a place.
let allowed = false; let within = false; export const allowNature = (on) => { allowed = on && ['ink', 'film', 'cine'].includes(look); }; export const natural = () => allowed && within; export const nature = () => allowed;
export const inNature = (build) => { const before = within; within = true; try { return build(); } finally { within = before; } };
// Colours of paint become colours of earth, leaves and stone.
const tamed = (colour) => { const c = new T.Color(colour); const o = {}; c.getHSL(o); const h = o.h * 360; if (h > 72 && h < 172 && o.s > 0.2) c.setHSL((h * 0.55 + 41) / 360, o.s * 0.78, o.l * 0.84); else if (h > 222 && h < 315) c.setHSL(o.s < 0.32 ? 0.09 : o.h, o.s * (o.s < 0.32 ? 0.3 : 0.5), o.l * 0.98); else c.setHSL(o.h, o.s * 0.9, o.l * 0.97); return c; };
const INK = '#191531';
export const chance = (n) => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };

/* ---------- surfaces: light grey drawings that take the colour of the shape ---------- */

const TILE = 256;
const strokes = (c, n, long, dark, across = true) => { if (clean && n < 200) return; c.strokeStyle = `rgba(25,21,49,${dark})`; for (let i = 0; i < n; i++) { const [x, y] = [chance(i * 3.1) * TILE, chance(i * 7.7) * TILE]; const l = long * (0.4 + chance(i * 1.9)); c.lineWidth = 1 + chance(i) * 2; c.beginPath(); c.moveTo(x, y); c.lineTo(across ? x + l : x + chance(i * 5) * 6, across ? y + chance(i * 5) * 3 : y + l); c.stroke(); } };
const PAINT = {
  brick: (c) => { for (let r = 0; r < 8; r++) for (let k = -1; k < 5; k++) { const v = 214 + chance(r * 9 + k + 3) * 41; c.fillStyle = `rgb(${v},${v},${v})`; c.fillRect(k * 64 + (r % 2) * 32 + 3, r * 32 + 3, 58, 26); } strokes(c, 60, 18, 0.16); },
  stone: (c) => { for (let r = 0; r < 4; r++) for (let k = -1; k < 3; k++) { const v = 200 + chance(r * 5 + k + 9) * 55; c.fillStyle = `rgb(${v},${v},${v})`; c.beginPath(); c.roundRect(k * 128 + (r % 2) * 64 + 3, r * 64 + 3, 122, 58, 5); c.fill(); } strokes(c, 130, 34, 0.24); },
  plank: (c) => { for (let k = 0; k < 4; k++) { const v = 208 + chance(k + 2) * 47; c.fillStyle = `rgb(${v},${v},${v})`; c.fillRect(k * 64 + 2, 0, 60, TILE); } strokes(c, 90, 70, 0.2, false); },
  plaster: (c) => { c.fillStyle = '#fff'; c.fillRect(0, 0, TILE, TILE); for (let i = 0; i < (clean ? 0 : 26); i++) { c.fillStyle = `rgba(60,60,120,${0.02 + chance(i) * 0.05})`; c.beginPath(); c.arc(chance(i * 2) * TILE, chance(i * 3) * TILE, 14 + chance(i * 4) * 40, 0, 7); c.fill(); } strokes(c, 26, 16, 0.14); },
  roof: (c) => { for (let r = 0; r < 6; r++) for (let k = 0; k < 7; k++) { const v = 205 + chance(r * 7 + k) * 50; c.fillStyle = `rgb(${v},${v},${v})`; c.beginPath(); c.roundRect(k * 43 - (r % 2) * 21 + 2, r * 43, 39, 41, [0, 0, 16, 16]); c.fill(); } },
  nipa: (c) => { c.fillStyle = '#eee'; c.fillRect(0, 0, TILE, TILE); strokes(c, 260, 46, 0.32, false); for (let r = 0; r < 4; r++) { c.fillStyle = 'rgba(25,21,49,.42)'; c.fillRect(0, r * 64, TILE, 5); } },
  grass: (c) => { c.fillStyle = '#fff'; c.fillRect(0, 0, TILE, TILE); for (let i = 0; i < 90; i++) { c.fillStyle = i % 2 ? (clean ? 'rgba(20,90,50,.035)' : 'rgba(20,70,60,.13)') : (clean ? 'rgba(255,255,170,.1)' : 'rgba(255,255,160,.2)'); c.beginPath(); c.ellipse(chance(i * 2) * TILE, chance(i * 3) * TILE, 8 + chance(i * 4) * 18, 5 + chance(i) * 9, 0, 0, 7); c.fill(); } strokes(c, 70, 10, 0.25, false); },
  // cloth, for the people of the film look
  stripes: (c) => { for (let r = 0; r < 4; r++) { c.fillStyle = r % 2 ? '#8f8f8f' : '#ffffff'; c.fillRect(0, r * 64, TILE, 64); } },
  checks: (c) => { c.fillStyle = '#ffffff'; c.fillRect(0, 0, TILE, TILE); c.fillStyle = 'rgba(20,16,40,.32)'; for (const i of [0, 1]) { c.fillRect(i * 128, 0, 62, TILE); c.fillRect(0, i * 128, TILE, 62); } },
  flowers: (c) => { c.fillStyle = '#a6a6a6'; c.fillRect(0, 0, TILE, TILE); c.fillStyle = '#ffffff'; for (const [x, y] of [[64, 64], [192, 192]]) { for (let i = 0; i < 5; i++) { c.beginPath(); c.arc(x + Math.cos(i * 1.257) * 17, y + Math.sin(i * 1.257) * 17, 13, 0, 7); c.fill(); } } for (const [x, y] of [[192, 64], [64, 192]]) { c.beginPath(); c.arc(x, y, 9, 0, 7); c.fill(); } },
  // a building plate: four by four round studs with light on one side
  studs: (c) => { c.fillStyle = '#e9e9e9'; c.fillRect(0, 0, TILE, TILE); for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) { const [x, y] = [k * 64 + 32, r * 64 + 32]; c.fillStyle = 'rgba(0,0,0,.2)'; c.beginPath(); c.arc(x + 3, y + 4, 21, 0, 7); c.fill(); c.fillStyle = '#ffffff'; c.beginPath(); c.arc(x, y, 20, 0, 7); c.fill(); c.fillStyle = '#ededed'; c.beginPath(); c.arc(x + 1, y + 1, 16, 0, 7); c.fill(); } c.strokeStyle = 'rgba(0,0,0,.1)'; c.lineWidth = 2; c.strokeRect(0, 0, TILE, TILE); },
  sand: (c) => PAINT.plaster(c), asphalt: (c) => PAINT.plaster(c),
  tile: (c) => { for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) { const v = (r + k) % 2 ? 255 : 218; c.fillStyle = `rgb(${v},${v},${v})`; c.fillRect(k * 64 + 2, r * 64 + 2, 60, 60); } strokes(c, 20, 14, 0.12); },
};
// The same surfaces in coarse dots: 32 of them for two units; the ground has 128 for eight.
const dots = (c, side, shade) => { const image = c.createImageData(side, side); for (let y = 0; y < side; y++) for (let x = 0; x < side; x++) { const v = shade(x, y, chance(x * 3.7 + y * 91.3)); image.data.set(typeof v === 'number' ? [v, v, v, 255] : [...v, 255], (y * side + x) * 4); } c.putImageData(image, 0, 0); };
const COARSE = {
  '': (c) => dots(c, 32, (x, y, r) => 232 + r * 23),
  brick: (c) => dots(c, 32, (x, y, r) => (y % 8 === 0 || (x + (Math.floor(y / 8) % 2) * 8) % 16 === 0 ? 170 : 215 + r * 40)),
  stone: (c) => dots(c, 32, (x, y, r) => { const v = chance(Math.floor(x / 4) * 7 + Math.floor(y / 4) * 31); return x % 16 === 0 || y % 16 === 0 ? 176 : 192 + v * 38 + r * 25; }),
  plank: (c) => dots(c, 32, (x, y, r) => (y % 8 === 7 ? 164 : 212 + chance(Math.floor(x / 6) + y * 13) * 26 + r * 15)),
  plaster: (c) => dots(c, 32, (x, y, r) => 226 + r * 29),
  roof: (c) => dots(c, 32, (x, y, r) => (y % 8 === 7 ? 160 : x % 4 === 0 ? 205 : 224 + r * 31)),
  nipa: (c) => dots(c, 32, (x, y, r) => (y % 8 === 7 ? 150 : 178 + chance(x * 5 + Math.floor(y / 4)) * 60 + r * 16)),
  grass: (c) => dots(c, 32, (x, y, r) => 196 + r * 59),
  leaf: (c) => dots(c, 32, (x, y, r) => (r > 0.8 ? 150 : 196 + r * 59)),
  tile: (c) => dots(c, 32, (x, y, r) => ((Math.floor(x / 16) + Math.floor(y / 16)) % 2 ? 236 : 200) + r * 19),
  // wide floors
  'wide-grass': (c) => dots(c, 128, (x, y, r) => { const n = chance(Math.floor(x / 16) * 3 + Math.floor(y / 16) * 17 + 2); return n > 0.86 ? [226 - r * 60, 118 - r * 34, 52] : [150 + r * 90, 212 + r * 43, 80 + r * 60]; }),
  'wide-soil': (c) => dots(c, 128, (x, y, r) => { const n = chance(Math.floor(x / 16) * 5 + Math.floor(y / 16) * 11 + 4); if (n > 0.9) return [130 + r * 40, 214 + r * 41, 74]; return r > 0.955 && y % 2 ? [214, 210, 214] : [214 + r * 40, 128 + r * 36, 62 + r * 26]; }),
  'wide-stone': (c) => dots(c, 128, (x, y, r) => { const v = chance(Math.floor(x / 5) * 7 + Math.floor(y / 5) * 13); return x % 16 === 0 || y % 16 === 0 ? 168 : 186 + v * 40 + r * 24; }),
  'wide-plank': (c) => dots(c, 128, (x, y, r) => (y % 8 === 7 ? 160 : 210 + chance(Math.floor(x / 6) + y * 13) * 28 + r * 15)),
  'wide-plaster': (c) => dots(c, 128, (x, y, r) => 214 + r * 41),
};
const made = new Map();
function coarse(name) {
  const key = `pixel ${name}`;
  if (!made.has(key)) {
    const side = name.startsWith('wide-') ? 128 : 32;
    const canvas = Object.assign(document.createElement('canvas'), { width: side, height: side });
    COARSE[name](canvas.getContext('2d'));
    const map = new T.CanvasTexture(canvas);
    Object.assign(map, { wrapS: T.RepeatWrapping, wrapT: T.RepeatWrapping, colorSpace: T.SRGBColorSpace, magFilter: T.NearestFilter, minFilter: T.NearestMipmapLinearFilter, anisotropy: 8 });
    made.set(key, map);
  }
  return made.get(key);
}
function surface(name) {
  const key = `${look === 'craft'}${clean ? 'clean ' : ''}${name}`;
  if (!made.has(key)) {
    const canvas = Object.assign(document.createElement('canvas'), { width: TILE, height: TILE });
    const c = canvas.getContext('2d');
    c.fillStyle = clean ? '#9a97ae' : '#4d4a78'; c.fillRect(0, 0, TILE, TILE); // the joints
    if (PAINT[name]) PAINT[name](c); else { c.fillStyle = '#fff'; c.fillRect(0, 0, TILE, TILE); }
    if (look === 'craft') fibres(c);
    const map = new T.CanvasTexture(canvas);
    Object.assign(map, { wrapS: T.RepeatWrapping, wrapT: T.RepeatWrapping, colorSpace: T.SRGBColorSpace, anisotropy: 8 });
    made.set(key, map);
  }
  return made.get(key);
}
// Paper: short fibres, light and dark.
function fibres(c) { for (let i = 0; i < 900; i++) { const [x, y, a] = [chance(i * 2.3) * TILE, chance(i * 5.9) * TILE, chance(i * 9.1) * 6.3]; const l = 4 + chance(i * 1.7) * 13; c.strokeStyle = i % 2 ? `rgba(60,40,30,${0.05 + chance(i) * 0.09})` : 'rgba(255,255,255,.34)'; c.lineWidth = 0.8 + chance(i * 3) * 1.1; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke(); } }
// A world of water colours on white paper: everything has its own colour, only soft; strong red and yellow stay as they are.
const pale = (mat) => { mat.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n{ vec3 c = diffuseColor.rgb; float hi = max(c.r, max(c.g, c.b)); float lo = min(c.r, min(c.g, c.b)); float strong = smoothstep(.5, .75, hi - lo) * step(c.b, c.r * .3) * step(c.b, c.g + .02); vec3 grey = vec3(dot(c, vec3(.3, .59, .11))); vec3 sheet = mix(vec3(.97, .965, .94), mix(grey, c, 1.25), .58 + .36 * (1. - smoothstep(.02, .3, grey.r))); sheet *= .86 + .14 * smoothstep(0., .5, grey.r); diffuseColor.rgb = mix(sheet, c, strong * .9); }'); }; mat.customProgramCacheKey = () => 'pale'; return mat; };
// Three steps of light instead of a soft fall: that is what makes it look drawn.
let steps = null;
function ramp() {
  if (!steps) { steps = new T.DataTexture(new Uint8Array([120, 120, 205, 255]), 4, 1, T.RedFormat); Object.assign(steps, { minFilter: T.NearestFilter, magFilter: T.NearestFilter, needsUpdate: true }); }
  return steps;
}
const mats = new Map();
export function matOf(name, pixel = false) {
  if (pixel) {
    const key = `pixel ${name}`;
    if (!mats.has(key)) mats.set(key, new T.MeshLambertMaterial({ vertexColors: true, map: coarse(COARSE[name] ? name : '') }));
    return mats.get(key);
  }
  if (natural()) return groundOf(name);
  const key = `${look} ${clean} ${name}`;
  if (!mats.has(key)) mats.set(key, isFilm() ? new T.MeshStandardMaterial({ vertexColors: true, roughness: isToy() ? (name ? 0.92 : 0.42) : 0.72, metalness: 0, map: name ? surface(name) : null }) : look === 'craft' ? new T.MeshLambertMaterial({ vertexColors: true, map: surface(name || '') }) : look === 'sketch' ? pale(new T.MeshToonMaterial({ vertexColors: true, gradientMap: ramp(), map: name ? surface(name) : null })) : new T.MeshToonMaterial({ vertexColors: true, gradientMap: ramp(), map: name ? surface(name) : null }));
  return mats.get(key);
}
// The line around everything: the same shape a little larger, seen from inside. As wide close by as far away, within limits.
let line = null;
export function inkMat() {
  line ??= new T.ShaderMaterial({
    side: T.BackSide, uniforms: { color: { value: new T.Color(INK) }, wide: { value: 1 } },
    vertexShader: 'attribute vec3 hull; uniform float wide; void main(){ vec4 p = modelViewMatrix * vec4(position, 1.); vec3 n = normalize(mat3(modelViewMatrix) * hull); float d = clamp(-p.z, 2., 26.); p.xyz += n * d * .0036 * wide; gl_Position = projectionMatrix * p; }',
    fragmentShader: 'uniform vec3 color; void main(){ gl_FragColor = vec4(color, 1.); }',
  });
  return line;
}

/* ---------- shapes ---------- */

// The direction in which every corner moves for the line: the mean of the sides that meet there.
function hullOf(g) {
  const [p, n] = [g.attributes.position, g.attributes.normal];
  const sums = new Map();
  const key = (i) => `${Math.round(p.getX(i) * 500)},${Math.round(p.getY(i) * 500)},${Math.round(p.getZ(i) * 500)}`;
  for (let i = 0; i < p.count; i++) { const k = key(i); const s = sums.get(k) || [0, 0, 0]; s[0] += n.getX(i); s[1] += n.getY(i); s[2] += n.getZ(i); sums.set(k, s); }
  const out = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) { const s = sums.get(key(i)); const l = Math.hypot(...s) || 1; out.set([s[0] / l, s[1] / l, s[2] / l], i * 3); }
  return out;
}
// A box with cut edges, so that light catches them.
function bevelled(w, h, d, r) {
  const s = new T.Shape();
  const [x, y] = [w / 2 - r, h / 2 - r];
  s.moveTo(-x, -h / 2); s.lineTo(x, -h / 2); s.quadraticCurveTo(w / 2, -h / 2, w / 2, -y); s.lineTo(w / 2, y); s.quadraticCurveTo(w / 2, h / 2, x, h / 2); s.lineTo(-x, h / 2); s.quadraticCurveTo(-w / 2, h / 2, -w / 2, y); s.lineTo(-w / 2, -y); s.quadraticCurveTo(-w / 2, -h / 2, -x, -h / 2);
  const inner = new T.ExtrudeGeometry(s, { depth: d - r * 2, bevelEnabled: true, bevelThickness: r, bevelSize: r * 0.6, bevelOffset: -r * 0.6, bevelSegments: 2, curveSegments: 3 });
  inner.translate(0, 0, -(d / 2 - r));
  return inner;
}
// Collects shapes and joins those with the same surface. y is always the bottom of a shape.
export class Kit {
  // lines: whether the pixel look draws a line around it, as it does for people
  constructor({ lines = false } = {}) { this.parts = new Map(); this.pixel = isPixel(); this.nature = natural(); this.leaves = []; this.stalks = []; this.more = []; this.lines = (!this.nature && ['ink', 'craft', 'sketch'].includes(look)) || (this.pixel && lines); }

  // Cubes that fill a shape: only the sides that can be seen. inside(i, j, k) tells which cubes are there.
  cubes(x, y, z, side, count, inside, color, skin = '') {
    const [position, normal, uv, tints] = [[], [], [], []];
    const SIDES = [[[1, 0, 0], [1, 0, 1], [1, 0, 0], [1, 1, 0], [1, 1, 1]], [[-1, 0, 0], [0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]], [[0, 1, 0], [0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]], [[0, -1, 0], [0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]], [[0, 0, 1], [0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]], [[0, 0, -1], [1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0]]];
    const [a, b, c] = count;
    for (let i = 0; i < a; i++) for (let j = 0; j < b; j++) for (let k = 0; k < c; k++) {
      if (!inside(i, j, k)) continue;
      const tint = 0.84 + chance(i * 13.1 + j * 7.3 + k * 29.7) * 0.2;
      for (const [n, ...p] of SIDES) {
        const [u, v, w] = [i + n[0], j + n[1], k + n[2]];
        if (u >= 0 && v >= 0 && w >= 0 && u < a && v < b && w < c && inside(u, v, w)) continue;
        for (const q of [0, 1, 2, 0, 2, 3]) { position.push(x + (i + p[q][0] - a / 2) * side, y + (j + p[q][1]) * side, z + (k + p[q][2] - c / 2) * side); normal.push(...n); const e = [[0, 0], [1, 0], [1, 1], [0, 1]][q]; uv.push((e[0] + i) * side * 0.5, (e[1] + j) * side * 0.5); tints.push(tint); }
      }
    }
    const list = this.parts.get(skin) || [];
    list.push({ position, normal, uv, tints, color: new T.Color(color), n: position.length / 3 });
    this.parts.set(skin, list);
    return this;
  }

  add(g, { at = [0, 0, 0], turn = [0, 0, 0], color = '#fff', skin = '', ink = true, size = 1, scale = null }) {
    if (!this.lines) ink = false;
    let geo = g.index ? g.toNonIndexed() : g;
    if (scale) geo.scale(...scale);
    const hull = ink ? hullOf(geo) : null;
    const m = new T.Matrix4().compose(new T.Vector3(...at), new T.Quaternion().setFromEuler(new T.Euler(...turn)), new T.Vector3(size, size, size));
    geo.applyMatrix4(m);
    const n = geo.attributes.position.count;
    if (hull) { geo.setAttribute('hull', new T.BufferAttribute(hull, 3)); geo.attributes.hull.applyMatrix4(new T.Matrix4().extractRotation(m)); }
    const c = this.nature ? tamed(color) : new T.Color(color); if (look === 'toy') { const o = {}; c.getHSL(o); if (o.s > 0.06) c.setHSL(o.h, Math.min(1, o.s * (o.s < 0.45 ? 1.5 : 1.12)), o.l); }
    const list = this.parts.get(skin) || [];
    list.push({ position: geo.attributes.position.array, normal: geo.attributes.normal.array, uv: geo.attributes.uv.array, hull: geo.attributes.hull?.array, color: c, n });
    this.parts.set(skin, list);
    geo = null;
    return this;
  }

  box(x, y, z, w, h, d, color, skin = '', { turn, ink, round = 0, grain = 0.42 } = {}) {
    if (this.nature && !skin && ink === false && h < 0.5 && w * d > 24 && !turn && whatIs(color).blue) { this.more.push(water({ x, y: y + h, z, w, d })); return this; }
    if (this.nature && !round && !skin && Math.max(w, h, d) < 6 && Math.min(w, h, d) > 0.12) round = Math.min(0.05, Math.min(w, h, d) * 0.2);
    if (this.pixel) { round = 0; grain = 0.5; if (w >= 12 && d >= 12) { skin = `wide-${skin === 'tile' ? 'stone' : skin || 'plaster'}`; if (!COARSE[skin]) skin = 'wide-plaster'; if (skin === 'wide-grass' || skin === 'wide-soil') color = '#ffffff'; grain = 0.125; } }
    if (look === 'toy' && h < 0.5 && w * d > 24 && !turn && !whatIs(color).blue && skin !== 'asphalt') { skin = 'studs'; grain = 0.5; }
    if (isFilm() && !round && !skin && Math.max(w, h, d) < 6 && Math.min(w, h, d) > 0.09) round = Math.min(0.07, Math.min(w, h, d) * 0.24); // edges that catch the light
    const g = round ? bevelled(w, h, d, round) : new T.BoxGeometry(w, h, d);
    if (skin || this.pixel) { // the drawing keeps its size on every side
      const uv = g.attributes.uv; const size = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
      if (!round) for (let i = 0; i < uv.count; i++) { const [a, b] = size[Math.floor(i / 4)]; uv.setXY(i, uv.getX(i) * a * grain, uv.getY(i) * b * grain); }
    }
    return this.add(g, { at: [x, y + h / 2, z], turn, color, skin, ink });
  }

  drum(x, y, z, top, bottom, h, color, { skin = '', sides = 14, turn, ink } = {}) {
    if (this.nature) {
      const kind = whatIs(color); if (sides === 3 && ink === false) { this.stalks.push({ x, y, z, high: h * 1.25, color: tamed(color) }); return this; }
      if (kind.green && top < 0.12 && bottom > 0.5) { for (const [p, r] of [[0.1, 0.92], [0.42, 0.62], [0.74, 0.34]]) this.leaves.push({ x, y: y + h * p + bottom * 0.1, z, r: bottom * r, scale: [1, 0.5, 1], color: tamed(color) }); return this; } // a pine
      if (sides === 5 && h > 0.8 && top < 0.1) { for (let i = 0; i < 4; i++) this.stalks.push({ x: x + (chance(x + i) - 0.5) * 0.7, y, z: z + (chance(z + i * 3) - 0.5) * 0.7, high: h * (0.8 + chance(i + x * z) * 0.4), wide: 0.9, color: tamed(color) }); return this; }
      if (sides < 10 && sides > 5 && h > 5) return this.add(roughen(new T.CylinderGeometry(top, bottom, h, 30, 26), Math.max(top, bottom) * 0.2, 0.05, Math.round(chance(x + z) * 40), 1), { at: [x, y + h / 2, z], color, skin: 'plaster', ink: false }); // cliffs
      if (sides > 9) sides = Math.max(top, bottom) > 0.14 ? 44 : 28;
    }
    if (isFilm() && sides > 9) sides = Math.max(top, bottom) > 0.14 ? 44 : 26; // round also in Full HD and 4K
    if (this.pixel && !turn?.[0] && !turn?.[2]) {
      if (Math.abs(top - bottom) < Math.max(top, bottom) * 0.45) return this.box(x, y, z, (top + bottom) * 0.88, h, (top + bottom) * 0.88, color, skin, { turn, ink });
      const n = Math.max(2, Math.min(9, Math.round(h / 0.4))); // steps instead of a slope
      for (let i = 0; i < n; i++) { const r = bottom + (top - bottom) * ((i + 0.35) / n); this.box(x, y + (h * i) / n, z, Math.max(0.12, r * 1.7), h / n, Math.max(0.12, r * 1.7), color, skin, { ink }); }
      return this;
    }
    if (this.pixel) sides = 8;
    return this.add(new T.CylinderGeometry(top, bottom, h, sides), { at: [x, y + h / 2, z], turn, color, skin, ink });
  }

  ball(x, y, z, r, color, { scale, ink, fine = 1 } = {}) {
    if (this.nature) {
      const kind = whatIs(color); if (kind.green && r >= 0.26 && r < 2.6) { this.leaves.push({ x, y, z, r, scale, color: tamed(color) }); return this; }
      if (r >= 2 || (r >= 0.5 && (kind.dull || kind.brown) && ink !== false)) return this.add(roughen(new T.SphereGeometry(r, r > 2 ? 48 : 30, r > 2 ? 32 : 20), r * (kind.dull && r < 2.6 ? 0.3 : 0.1), r > 4 ? 0.03 : 0.16, Math.round(chance(x * 3 + z) * 40)), { at: [x, y, z], color, scale, skin: kind.green || kind.brown ? 'grass' : 'plaster', ink: false });
      return this.add(new T.SphereGeometry(r, ...(r > 0.12 ? [32, 22] : [20, 14])), { at: [x, y, z], color, scale, ink });
    }
    if (isFilm()) return this.add(new T.SphereGeometry(r, ...(r > 0.12 ? [32, 22] : [18, 12])), { at: [x, y, z], color, scale, ink });
    if (this.pixel) {
      if (r < 0.3) return this.box(x, y - r * 0.8, z, r * 1.6, r * 1.6, r * 1.6, color, '', { ink });
      const side = r > 4 ? 1 : r > 0.75 ? 0.32 : r / 2.2;
      const s = scale || [1, 1, 1];
      const half = s.map((v) => Math.max(1, Math.round((r * v) / side)));
      return this.cubes(x, y - half[1] * side, z, side, half.map((n) => n * 2), (i, j, k) => ((i + 0.5 - half[0]) / half[0]) ** 2 + ((j + 0.5 - half[1]) / half[1]) ** 2 + ((k + 0.5 - half[2]) / half[2]) ** 2 < 1.02, color, 'leaf');
    }
    return this.add(new T.IcosahedronGeometry(r, fine), { at: [x, y, z], color, scale, ink });
  }

  // A roof with two sides; its ridge runs along x.
  gable(x, y, z, w, h, d, color, skin = 'roof', turn) {
    if (this.pixel) { const n = Math.max(3, Math.round(h / 0.35)); for (let i = 0; i < n; i++) this.box(x, y + (h * i) / n, z, w, h / n, (d * (n - i)) / n, color, skin, { turn }); return this; }
    const s = new T.Shape(); s.moveTo(-d / 2, 0); s.lineTo(d / 2, 0); s.lineTo(0, h); s.closePath();
    const g = new T.ExtrudeGeometry(s, { depth: w, bevelEnabled: false }); g.translate(0, 0, -w / 2); g.rotateY(Math.PI / 2);
    const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 0.4, uv.getY(i) * 0.4);
    return this.add(g, { at: [x, y, z], turn, color, skin });
  }

  // One group: a shape for every surface, and one for all lines.
  done({ cast = true } = {}) {
    const group = new T.Group();
    const join = (list, name, wide) => { const all = new Float32Array(list.reduce((n, p) => n + p.n * wide, 0)); let at = 0; for (const p of list) { all.set(p[name], at); at += p.n * wide; } return new T.BufferAttribute(all, wide); };
    const lined = [];
    for (const [skin, list] of this.parts) {
      const g = new T.BufferGeometry();
      for (const [name, wide] of [['position', 3], ['normal', 3], ['uv', 2]]) g.setAttribute(name, join(list, name, wide));
      const colors = new Float32Array(list.reduce((n, p) => n + p.n * 3, 0));
      let at = 0; for (const p of list) for (let i = 0; i < p.n; i++) { const v = p.tints?.[i] ?? 1; colors.set([p.color.r * v, p.color.g * v, p.color.b * v], at); at += 3; }
      g.setAttribute('color', new T.BufferAttribute(colors, 3));
      const mesh = new T.Mesh(g, matOf(skin, this.pixel)); mesh.castShadow = cast; mesh.receiveShadow = true;
      group.add(mesh);
      lined.push(...list.filter((p) => p.hull));
    }
    if (this.leaves.length) group.add(foliage(this.leaves)); if (this.stalks.length) group.add(tufts(this.stalks)); for (const m of this.more) group.add(m);
    if (lined.length) { const g = new T.BufferGeometry(); g.setAttribute('position', join(lined, 'position', 3)); g.setAttribute('hull', join(lined, 'hull', 3)); group.add(new T.Mesh(g, inkMat())); }
    return group;
  }
}
// A flat picture in the world: a sign, a screen, a face.
export function board(w, h, width, height, paint, { lit = false, clear = false, dotsPer = 64 } = {}) {
  const few = isPixel() ? dotsPer / Math.max(width / w, height / h) : 1; // the pixel look shows its dots
  const canvas = Object.assign(document.createElement('canvas'), { width: Math.round(width * few), height: Math.round(height * few) });
  const c = canvas.getContext('2d');
  c.scale(canvas.width / width, canvas.height / height);
  paint(c, width, height);
  const map = new T.CanvasTexture(canvas); map.colorSpace = T.SRGBColorSpace; map.anisotropy = 8;
  if (few < 1) map.magFilter = T.NearestFilter;
  const kind = lit ? T.MeshBasicMaterial : isFilm() ? T.MeshLambertMaterial : T.MeshToonMaterial;
  const mat = new kind({ map, transparent: clear, alphaTest: clear ? 0.03 : 0, ...(lit || isFilm() ? {} : { gradientMap: ramp() }) });
  if (look === 'sketch') pale(mat); const mesh = new T.Mesh(new T.PlaneGeometry(w, h), mat);
  mesh.receiveShadow = !lit;
  return mesh;
}
export const words = (c, text, x, y, size, color, most, line2 = '') => {
  const font = (s) => { c.font = `900 ${s}px Archivo,"Arial Black",sans-serif`; };
  font(size); font(size * Math.min(1, most / Math.max(1, c.measureText(text).width)));
  c.textAlign = 'center'; c.textBaseline = 'middle';
  if (line2) { c.strokeStyle = line2; c.lineWidth = size * 0.16; c.lineJoin = 'round'; c.strokeText(text, x, y); }
  c.fillStyle = color; c.fillText(text, x, y);
};
// Gives the memory of a thing back; the shared surfaces stay.
export function forget(root) { root.traverse((o) => { o.geometry?.dispose(); if (o.material?.map && !o.material.vertexColors) { o.material.map.dispose(); o.material.dispose(); } }); }
