// The building kit of the 3D block world: boxes, drums, cones and balls in ink and flat light, joined into a few big shapes so that an old computer can draw them.
// THREE is fetched only when somebody uses this style.
export let T = null;
let loading = null;
export const loadThree = () => (loading ??= import('./vendor/three.js').then((m) => { T = m; }).catch((error) => { loading = null; throw error; }));

const INK = '#191531';
export const chance = (n) => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };

/* ---------- surfaces: light grey drawings that take the colour of the shape ---------- */

const TILE = 256;
const strokes = (c, n, long, dark, across = true) => { c.strokeStyle = `rgba(25,21,49,${dark})`; for (let i = 0; i < n; i++) { const [x, y] = [chance(i * 3.1) * TILE, chance(i * 7.7) * TILE]; const l = long * (0.4 + chance(i * 1.9)); c.lineWidth = 1 + chance(i) * 2; c.beginPath(); c.moveTo(x, y); c.lineTo(across ? x + l : x + chance(i * 5) * 6, across ? y + chance(i * 5) * 3 : y + l); c.stroke(); } };
const PAINT = {
  brick: (c) => { for (let r = 0; r < 8; r++) for (let k = -1; k < 5; k++) { const v = 214 + chance(r * 9 + k + 3) * 41; c.fillStyle = `rgb(${v},${v},${v})`; c.fillRect(k * 64 + (r % 2) * 32 + 3, r * 32 + 3, 58, 26); } strokes(c, 60, 18, 0.16); },
  stone: (c) => { for (let r = 0; r < 4; r++) for (let k = -1; k < 3; k++) { const v = 200 + chance(r * 5 + k + 9) * 55; c.fillStyle = `rgb(${v},${v},${v})`; c.beginPath(); c.roundRect(k * 128 + (r % 2) * 64 + 3, r * 64 + 3, 122, 58, 5); c.fill(); } strokes(c, 130, 34, 0.24); },
  plank: (c) => { for (let k = 0; k < 4; k++) { const v = 208 + chance(k + 2) * 47; c.fillStyle = `rgb(${v},${v},${v})`; c.fillRect(k * 64 + 2, 0, 60, TILE); } strokes(c, 90, 70, 0.2, false); },
  plaster: (c) => { c.fillStyle = '#fff'; c.fillRect(0, 0, TILE, TILE); for (let i = 0; i < 26; i++) { c.fillStyle = `rgba(60,60,120,${0.02 + chance(i) * 0.05})`; c.beginPath(); c.arc(chance(i * 2) * TILE, chance(i * 3) * TILE, 14 + chance(i * 4) * 40, 0, 7); c.fill(); } strokes(c, 26, 16, 0.14); },
  roof: (c) => { for (let r = 0; r < 6; r++) for (let k = 0; k < 7; k++) { const v = 205 + chance(r * 7 + k) * 50; c.fillStyle = `rgb(${v},${v},${v})`; c.beginPath(); c.roundRect(k * 43 - (r % 2) * 21 + 2, r * 43, 39, 41, [0, 0, 16, 16]); c.fill(); } },
  nipa: (c) => { c.fillStyle = '#eee'; c.fillRect(0, 0, TILE, TILE); strokes(c, 260, 46, 0.32, false); for (let r = 0; r < 4; r++) { c.fillStyle = 'rgba(25,21,49,.42)'; c.fillRect(0, r * 64, TILE, 5); } },
  grass: (c) => { c.fillStyle = '#fff'; c.fillRect(0, 0, TILE, TILE); for (let i = 0; i < 90; i++) { c.fillStyle = i % 2 ? 'rgba(20,70,60,.13)' : 'rgba(255,255,160,.2)'; c.beginPath(); c.ellipse(chance(i * 2) * TILE, chance(i * 3) * TILE, 8 + chance(i * 4) * 18, 5 + chance(i) * 9, 0, 0, 7); c.fill(); } strokes(c, 70, 10, 0.25, false); },
  tile: (c) => { for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) { const v = (r + k) % 2 ? 255 : 218; c.fillStyle = `rgb(${v},${v},${v})`; c.fillRect(k * 64 + 2, r * 64 + 2, 60, 60); } strokes(c, 20, 14, 0.12); },
};
const made = new Map();
function surface(name) {
  if (!made.has(name)) {
    const canvas = Object.assign(document.createElement('canvas'), { width: TILE, height: TILE });
    const c = canvas.getContext('2d');
    c.fillStyle = '#4d4a78'; c.fillRect(0, 0, TILE, TILE); // the joints
    PAINT[name](c);
    const map = new T.CanvasTexture(canvas);
    Object.assign(map, { wrapS: T.RepeatWrapping, wrapT: T.RepeatWrapping, colorSpace: T.SRGBColorSpace, anisotropy: 4 });
    made.set(name, map);
  }
  return made.get(name);
}
// Three steps of light instead of a soft fall: that is what makes it look drawn.
let steps = null;
function ramp() {
  if (!steps) { steps = new T.DataTexture(new Uint8Array([120, 120, 205, 255]), 4, 1, T.RedFormat); Object.assign(steps, { minFilter: T.NearestFilter, magFilter: T.NearestFilter, needsUpdate: true }); }
  return steps;
}
const mats = new Map();
export function matOf(name) {
  if (!mats.has(name)) mats.set(name, new T.MeshToonMaterial({ vertexColors: true, gradientMap: ramp(), map: name ? surface(name) : null }));
  return mats.get(name);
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
  constructor() { this.parts = new Map(); }

  add(g, { at = [0, 0, 0], turn = [0, 0, 0], color = '#fff', skin = '', ink = true, size = 1, scale = null }) {
    let geo = g.index ? g.toNonIndexed() : g;
    if (scale) geo.scale(...scale);
    const hull = ink ? hullOf(geo) : null;
    const m = new T.Matrix4().compose(new T.Vector3(...at), new T.Quaternion().setFromEuler(new T.Euler(...turn)), new T.Vector3(size, size, size));
    geo.applyMatrix4(m);
    const n = geo.attributes.position.count;
    if (hull) { geo.setAttribute('hull', new T.BufferAttribute(hull, 3)); geo.attributes.hull.applyMatrix4(new T.Matrix4().extractRotation(m)); }
    const c = new T.Color(color);
    const list = this.parts.get(skin) || [];
    list.push({ position: geo.attributes.position.array, normal: geo.attributes.normal.array, uv: geo.attributes.uv.array, hull: geo.attributes.hull?.array, color: c, n });
    this.parts.set(skin, list);
    geo = null;
    return this;
  }

  box(x, y, z, w, h, d, color, skin = '', { turn, ink, round = 0, grain = 0.42 } = {}) {
    const g = round ? bevelled(w, h, d, round) : new T.BoxGeometry(w, h, d);
    if (skin) { // the drawing keeps its size on every side
      const uv = g.attributes.uv; const size = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
      if (!round) for (let i = 0; i < uv.count; i++) { const [a, b] = size[Math.floor(i / 4)]; uv.setXY(i, uv.getX(i) * a * grain, uv.getY(i) * b * grain); }
    }
    return this.add(g, { at: [x, y + h / 2, z], turn, color, skin, ink });
  }

  drum(x, y, z, top, bottom, h, color, { skin = '', sides = 14, turn, ink } = {}) { return this.add(new T.CylinderGeometry(top, bottom, h, sides), { at: [x, y + h / 2, z], turn, color, skin, ink }); }

  ball(x, y, z, r, color, { scale, ink, fine = 1 } = {}) { return this.add(new T.IcosahedronGeometry(r, fine), { at: [x, y, z], color, scale, ink }); }

  // A roof with two sides; its ridge runs along x.
  gable(x, y, z, w, h, d, color, skin = 'roof', turn) {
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
      let at = 0; for (const p of list) for (let i = 0; i < p.n; i++) { colors.set([p.color.r, p.color.g, p.color.b], at); at += 3; }
      g.setAttribute('color', new T.BufferAttribute(colors, 3));
      const mesh = new T.Mesh(g, matOf(skin)); mesh.castShadow = cast; mesh.receiveShadow = true;
      group.add(mesh);
      lined.push(...list.filter((p) => p.hull));
    }
    if (lined.length) { const g = new T.BufferGeometry(); g.setAttribute('position', join(lined, 'position', 3)); g.setAttribute('hull', join(lined, 'hull', 3)); group.add(new T.Mesh(g, inkMat())); }
    return group;
  }
}
// A flat picture in the world: a sign, a screen, a face.
export function board(w, h, width, height, paint, { lit = false, clear = false } = {}) {
  const canvas = Object.assign(document.createElement('canvas'), { width, height });
  paint(canvas.getContext('2d'), width, height);
  const map = new T.CanvasTexture(canvas); map.colorSpace = T.SRGBColorSpace; map.anisotropy = 4;
  const kind = lit ? T.MeshBasicMaterial : T.MeshToonMaterial;
  const mat = new kind({ map, transparent: clear, alphaTest: clear ? 0.03 : 0, ...(lit ? {} : { gradientMap: ramp() }) });
  const mesh = new T.Mesh(new T.PlaneGeometry(w, h), mat);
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
