// Nature for the 3D world: surfaces with grain, joints and stains, leaves and grass that move in the wind, rock with furrows, water that shines, and a sky with soft clouds.
// Everything is computed here from noise; no photo is used, so nothing has to be fetched and nothing belongs to somebody else.
const { sin, cos, abs, min, max, floor, sqrt, PI, hypot } = Math;
let T = null; export const giveThree = (three) => { T = three; };
const mix = (a, b, k) => a + (b - a) * k; const soft = (a, b, x) => { const k = min(1, max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
const dice = (x, y, s = 0) => { let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 974634777); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const wrap = (v, n) => ((v % n) + n) % n;
// Smooth noise that repeats after n steps: 0 to 1.
function noise(x, y, n, s = 0) { // called millions of times: no arrays, no functions inside
  const i = floor(x); const j = floor(y); const u = x - i; const v = y - j; const a = u * u * (3 - 2 * u); const b = v * v * (3 - 2 * v); const l = wrap(i, n); const r = wrap(i + 1, n); const t = wrap(j, n); const d = wrap(j + 1, n); const p = dice(l, t, s); const q = dice(l, d, s); const top = p + (dice(r, t, s) - p) * a; return top + (q + (dice(r, d, s) - q) * a - top) * b;
}
export function cloudy(x, y, n = 8, times = 4, s = 0) { let sum = 0; let part = 0.5; let all = 0; for (let i = 0; i < times; i++) { sum += noise(x * n, y * n, n, s + i) * part; all += part; part *= 0.5; n *= 2; } return sum / all; }

/* ---------- surfaces: colour and, in the last channel, how high each point lies ---------- */

const SIDE = 256;
// u, v: 0 to 1 over one tile. Gives [red, green, blue, height], each about 0 to 1; the colour of the shape is multiplied with it.
const grey = (v, h, warm = 0) => [v + warm, v, v - warm, h];
const MADE_OF = {
  '': (u, v) => { const a = cloudy(u, v, 5, 3, 1); const b = noise(u * 90, v * 90, 90, 3); return grey(0.9 + (a - 0.5) * 0.16 + (b - 0.5) * 0.05, 0.5 + (b - 0.5) * 0.1); },
  grass: (u, v) => { const a = cloudy(u, v, 4, 4, 5); const b = noise(u * 100, v * 34, 100, 7) * 0.6 + noise(u * 40, v * 90, 40, 8) * 0.4; const dry = soft(0.52, 0.8, cloudy(u, v, 6, 3, 11)); const l = 0.5 + a * 0.42 + (b - 0.5) * 0.42; return [l * (1 + dry * 0.5), l * (1 + dry * 0.1), l * (1 - dry * 0.3), b]; },
  sand: (u, v) => { const a = cloudy(u, v, 4, 4, 21); const wave = sin((v * 9 + cloudy(u, v, 3, 2, 22) * 1.6) * PI * 2) * 0.5 + 0.5; const g = noise(u * 128, v * 128, 128, 23); return grey(0.8 + a * 0.16 + (g - 0.5) * 0.16 + (wave - 0.5) * 0.035, wave * 0.5 + g * 0.3, 0.015); },
  asphalt: (u, v) => { const g = noise(u * 128, v * 128, 128, 31); const a = cloudy(u, v, 4, 4, 32); const crack = 1 - soft(0, 0.012, abs(cloudy(u, v, 5, 4, 33) - 0.5)); return grey(0.66 + a * 0.3 + (g - 0.5) * 0.3 - crack * 0.24, g * 0.6 - crack * 0.6); },
  plaster: (u, v) => { const a = cloudy(u, v, 4, 5, 41); const rain = cloudy(u * 1, v * 0.25, 16, 2, 42); const g = noise(u * 110, v * 110, 110, 43); const worn = soft(0.6, 0.72, cloudy(u, v, 6, 4, 44)); return grey(0.98 - abs(a - 0.5) * 0.3 - soft(0.55, 0.9, rain) * 0.16 + (g - 0.5) * 0.07 - worn * 0.13, 0.6 + a * 0.25 + g * 0.1 - worn * 0.35, worn * 0.02); },
  brick: (u, v) => { const row = floor(v * 8); const x = u * 4 + (row % 2) * 0.5 + (dice(row, 1, 50) - 0.5) * 0.16; const k = floor(x); const [a, b] = [x - k, v * 8 - row]; const rough = (noise(u * 30, v * 30, 30, 51) - 0.5) * 0.09; const edge = min(min(a, 1 - a) * 2, min(b, 1 - b)) + rough; const stone = soft(0.03, 0.13, edge); const tone = dice(wrap(k, 4), row, 52); const g = cloudy(u, v, 14, 3, 53); const moss = soft(0.6, 0.8, cloudy(u, v, 3, 4, 54)); const l = mix(0.5, 0.7 + tone * 0.32, stone) * (0.78 + g * 0.4); return [l * (1 - moss * 0.24), l * (1 - moss * 0.07), l * (1 - moss * 0.32), stone * (0.55 + g * 0.35 + tone * 0.1)]; },
  stone: (u, v) => { const row = floor(v * 4); const x = u * 2.0 + (row % 2) * 0.5; const k = floor(x); const [a, b] = [x - k, v * 4 - row]; const rough = (noise(u * 24, v * 24, 24, 61) - 0.5) * 0.09; const edge = min(min(a, 1 - a) * 2, min(b, 1 - b)) + rough; const flat = soft(0.015, 0.1, edge); const tone = dice(wrap(k, 2), row, 62); const g = cloudy(u, v, 12, 4, 63); const l = mix(0.42, 0.68 + tone * 0.26, flat) * (0.76 + g * 0.44); return grey(l, flat * (0.6 + g * 0.3), (tone - 0.5) * 0.05); },
  tile: (u, v) => { const [i, j] = [floor(u * 4), floor(v * 4)]; const [a, b] = [u * 4 - i, v * 4 - j]; const edge = min(min(a, 1 - a), min(b, 1 - b)); const flat = soft(0.012, 0.035, edge); const g = cloudy(u, v, 9, 4, 71); const l = mix(0.55, (i + j) % 2 ? 0.97 : 0.82, flat) * (0.88 + g * 0.2); return grey(l, flat * 0.7 + g * 0.05); },
  plank: (u, v) => { const i = floor(u * 4); const a = u * 4 - i; const edge = soft(0.02, 0.06, min(a, 1 - a)); const tone = dice(i, 3, 81); const grain = noise(u * 64 + sin(v * 6.28) * 0.5, v * 5 + tone * 9, 64, 82) * 0.55 + noise(u * 128, v * 8, 128, 83) * 0.45; const knot = soft(0.75, 0.9, noise(u * 8, v * 6, 24, 84)); const l = mix(0.35, 0.72 + tone * 0.22, edge) * (0.74 + grain * 0.42) - knot * 0.1; return grey(l, edge * (0.5 + grain * 0.4), 0.02); },
  roof: (u, v) => { const row = floor(v * 6); const x = u * 8; const k = floor(x); const [a, b] = [x - k, v * 6 - row]; const round = sqrt(max(0, 1 - (a * 2 - 1) ** 2)); const tone = dice(k, row, 91); const g = cloudy(u, v, 10, 4, 92); const lip = soft(0, 0.16, b); const l = (0.5 + round * 0.42) * (0.76 + tone * 0.3) * (0.76 + g * 0.42) * (0.62 + lip * 0.38); return grey(l, round * 0.8 * (0.5 + lip * 0.5)); },
  nipa: (u, v) => { const row = floor(v * 5); const b = v * 5 - row; const s = noise(u * 120, v * 7, 120, 101) * 0.6 + noise(u * 64, v * 12, 64, 102) * 0.4; const end = soft(0, 0.2, b + (s - 0.5) * 0.3); return grey((0.5 + s * 0.56) * (0.5 + end * 0.5), s * 0.7 * end + 0.1, 0.03); },
};
Object.assign(MADE_OF, {
  wood: (u, v) => { const ring = noise(u * 26 + sin(v * 6.28) * 0.7, v * 3, 26, 111); const fine = noise(u * 128, v * 6, 128, 112); const wave = sin((u * 13 + cloudy(u, v, 4, 3, 113) * 2.2) * PI * 2) * 0.5 + 0.5; const l = 0.68 + ring * 0.2 + fine * 0.1 + wave * 0.1; return [l * 1.02, l * 0.98, l * 0.94, 0.5 + fine * 0.2]; },
  cloth: (u, v) => { const long = noise(u * 90, v * 14, 90, 122); const across = noise(u * 14, v * 90, 14, 123); const g = cloudy(u, v, 6, 4, 121); return grey(0.84 + (long - 0.5) * 0.09 + (across - 0.5) * 0.09 + (g - 0.5) * 0.12, long * 0.3 + across * 0.3 + g * 0.3); }, // no even weave: small in the picture it would flicker
  wicker: (u, v) => { const [i, j] = [floor(u * 16), floor(v * 16)]; const [a, b] = [u * 16 - i, v * 16 - j]; const over = (i + j) % 2; const round = sin((over ? a : b) * PI); const l = 0.52 + round * 0.42 + dice(i, j, 131) * 0.1; return grey(l, round * 0.8, 0.02); },
});
const SPAN = { wood: 2.4, cloth: 1.3, wicker: 1.2, '': 3, grass: 5, sand: 4, asphalt: 4, plaster: 4, brick: 2.4, stone: 3, tile: 3.2, plank: 2.2, roof: 2.4, nipa: 1.9 }; // how many units one tile covers
const ROUGH = { wood: 0.42, cloth: 0.98, tile: 0.36, asphalt: 0.86, plank: 0.7, '': 0.66, stone: 0.78 }; const DEEP = { wood: 0.16, cloth: 0.22, '': 0.12, plaster: 0.35, grass: 0.8, sand: 0.4, tile: 0.35 };
export const paints = Object.keys(MADE_OF);
export function pixelsOf(name, side = SIDE) { const f = MADE_OF[name] || MADE_OF['']; const out = new Uint8Array(side * side * 4); for (let y = 0; y < side; y++) for (let x = 0; x < side; x++) { const c = f((x + 0.5) / side, (y + 0.5) / side); for (let i = 0; i < 4; i++) out[(y * side + x) * 4 + i] = max(0, min(255, c[i] * 255)); } return out; }
// The surfaces are computed in a helper beside the page (nature-paint.js), once; where that does not work, here when they are needed.
const painted = new Map(); let helper = null;
export const paintsReady = () => helper ??= new Promise((done) => {
  if (typeof Worker === 'undefined' || typeof document === 'undefined') { done(); return; } let left = paints.length; const late = setTimeout(done, 8000);
  try { const w = new Worker(new URL('./nature-paint.js', import.meta.url), { type: 'module' }); const end = () => { clearTimeout(late); w.terminate(); done(); }; w.onmessage = ({ data: [name, pixels] }) => { painted.set(name, pixels); if (!(left -= 1)) end(); }; w.onerror = (e) => { e.preventDefault?.(); console.warn('Paint helper', e.message || ''); end(); }; w.postMessage(paints); } catch (error) { console.warn('Paint helper', error); clearTimeout(late); done(); }
});
const maps = new Map(); const mats = new Map();
function mapOf(given, plain = false) { const name = plain ? `lite ${given}` : given; if (!maps.has(name)) { const t = new T.DataTexture(maps.get(given)?.image.data || painted.get(given) || pixelsOf(given), SIDE, SIDE, T.RGBAFormat); Object.assign(t, { wrapS: T.RepeatWrapping, wrapT: T.RepeatWrapping, magFilter: T.LinearFilter, minFilter: plain ? T.LinearMipmapNearestFilter : T.LinearMipmapLinearFilter, generateMipmaps: true, anisotropy: plain ? 1 : 4, needsUpdate: true }); maps.set(name, t); } return maps.get(name); }
// The surface lies on a shape from its three sides, so that no shape needs a pattern of its own; a second, larger look at it hides that it repeats.
const LAY = `
vec3 w3 = pow(abs(vNor3), vec3(5.)); w3 /= w3.x + w3.y + w3.z; vec3 q3 = vPos3 / span3;
vec3 gx = dFdx(q3), gy = dFdy(q3); vec4 s3 = vec4(0.); float w0 = 0.;
if (w3.x > .04) { s3 += textureGrad(grain3, q3.zy, gx.zy, gy.zy) * w3.x; w0 += w3.x; } if (w3.y > .04) { s3 += textureGrad(grain3, q3.xz, gx.xz, gy.xz) * w3.y; w0 += w3.y; } if (w3.z > .04) { s3 += textureGrad(grain3, q3.xy, gx.xy, gy.xy) * w3.z; w0 += w3.z; } s3 /= w0;
float far3 = texture2D(grain3, (w3.y > .5 ? q3.xz : w3.x > .5 ? q3.zy : q3.xy) * .137 + .3).g;
diffuseColor.rgb *= s3.rgb * (.74 + far3 * .4) * 1.14; diffuseColor.rgb = max(vec3(0.), mix(vec3(dot(diffuseColor.rgb, vec3(.3, .59, .11))), diffuseColor.rgb, 1.16));`;
// For a slow device: one look at the surface, no relief, and the plainest light.
const LITE = `
vec3 w3 = abs(vNor3); vec3 q3 = vPos3 / span3; vec4 s3 = texture2D(grain3, w3.y > w3.x && w3.y > w3.z ? q3.xz : w3.x > w3.z ? q3.zy : q3.xy); diffuseColor.rgb *= s3.rgb * 1.06;`;
const RISE = `
{ vec2 d3 = vec2(dFdx(s3.a), dFdy(s3.a)) * deep3 * .16; vec3 px = dFdx(-vViewPosition); vec3 py = dFdy(-vViewPosition); vec3 r1 = cross(py, normal); vec3 r2 = cross(normal, px); float det = dot(px, r1) * faceDirection; float near3 = smoothstep(26., 5., length(vViewPosition)); vec3 g3 = sign(det) * (d3.x * r1 + d3.y * r2); normal = normalize(abs(det) * normal - g3 * near3); }`;
function lay(mat, name, key, plain = false) {
  mat.userData.nature = name;
  const own = { grain3: { value: mapOf(name, plain) }, span3: { value: SPAN[name] || 3 }, deep3: { value: DEEP[name] ?? 0.7 } };
  mat.onBeforeCompile = (s) => { Object.assign(s.uniforms, own); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vPos3; varying vec3 vNor3;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPos3 = position; vNor3 = normal;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vPos3; varying vec3 vNor3; uniform sampler2D grain3; uniform float span3, deep3;').replace('#include <color_fragment>', `#include <color_fragment>${plain ? LITE : LAY}`).replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>${plain ? '' : RISE}`); };
  mat.customProgramCacheKey = () => key; return mat;
}
export function groundOf(name) { const n = MADE_OF[name] ? name : ''; if (!mats.has(n)) mats.set(n, lay(new T.MeshStandardMaterial({ vertexColors: true, roughness: ROUGH[n] ?? 0.92, metalness: 0 }), n, 'nature')); return mats.get(n); }
// The same surface that the haze does not swallow.
export function farOf(name) { const n = `far ${name}`; if (!mats.has(n)) mats.set(n, lay(new T.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0, fog: false }), MADE_OF[name] ? name : '', 'nature far')); return mats.get(n); }

// Everything of a world in its light form: for a device that draws slowly.
export function lighten(root) {
  root.traverse((o) => { if (o.isDirectionalLight && o.castShadow && o.shadow.mapSize.x > 1024) { o.shadow.mapSize.setScalar(1024); o.shadow.map?.dispose(); o.shadow.map = null; } if (o.userData.full) o.count = floor(o.userData.full * 0.35); const m = o.material; if (m?.userData?.nature === undefined || m.isMeshLambertMaterial) return; const key = `lite ${m.fog} ${m.userData.nature}`; if (!mats.has(key)) mats.set(key, lay(new T.MeshLambertMaterial({ vertexColors: true, fog: m.fog }), m.userData.nature, 'nature lite', true)); o.material = mats.get(key); });
}

/* ---------- wind, leaves and grass ---------- */

export const wind = { value: 0 }; export const heaven = { low: null, top: null }; // the hour of the wind, and the colours of the sky for the water
const BLOW = (much) => `{ vec4 r = instanceMatrix * vec4(0., 0., 0., 1.); float b = sin(wind * 1.7 + r.x * .7 + r.z * .5) * .6 + sin(wind * 3.9 + r.x * 2.1) * .25; ${much} }`;
let leafCard = null; let bladeCard = null; let frondCard = null;
const card = (w, h, draw) => { const c = Object.assign(document.createElement('canvas'), { width: w, height: h }); draw(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; };
const leaf = (c, x, y, long, wide, turn, colour, rib) => { c.save(); c.translate(x, y); c.rotate(turn); c.fillStyle = colour; c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(wide, -long * 0.3, wide * 0.8, -long * 0.75, 0, -long); c.bezierCurveTo(-wide * 0.8, -long * 0.75, -wide, -long * 0.3, 0, 0); c.fill(); c.strokeStyle = rib; c.lineWidth = 1.4; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -long * 0.9); c.stroke(); c.restore(); };
const leaves = () => (leafCard ??= card(256, 256, (c) => { c.strokeStyle = '#6f6250'; c.lineWidth = 4; for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(128, 236); c.quadraticCurveTo(128, 150, 44 + i * 42, 60 + abs(i - 2) * 26); c.stroke(); } for (let i = 0; i < 44; i++) { const a = dice(i, 1) * PI * 2; const r = sqrt(dice(i, 2)) * 92; const l = 205 + dice(i, 3) * 50; leaf(c, 128 + cos(a) * r, 128 + sin(a) * r + 16, 38 + dice(i, 4) * 24, 11 + dice(i, 5) * 7, a + PI / 2 + (dice(i, 6) - 0.5) * 1.6, `rgb(${l},${l},${l - 12})`, `rgba(90,90,80,.4)`); } }));
const blades = () => (bladeCard ??= card(128, 128, (c) => { for (let i = 0; i < 17; i++) { const x = 8 + i * 7; const top = 8 + dice(i, 1, 4) * 62; const lean = (dice(i, 2, 4) - 0.5) * 44; const l = 190 + dice(i, 3, 4) * 65; const g = c.createLinearGradient(0, 128, 0, top); g.addColorStop(0, `rgb(${l * 0.55},${l * 0.55},${l * 0.5})`); g.addColorStop(1, `rgb(${l},${l},${l * 0.82})`); c.fillStyle = g; c.beginPath(); c.moveTo(x - 3.4, 128); c.quadraticCurveTo(x - 1 + lean * 0.3, 70, x + lean, top); c.quadraticCurveTo(x + 3 + lean * 0.3, 74, x + 3.4, 128); c.fill(); } }));
const fronds = () => (frondCard ??= card(512, 192, (c, w, h) => { c.lineCap = 'round'; for (let i = 0; i < 58; i++) { const p = i / 57; const x = 14 + p * 470; const long = (sin(min(1, p * 1.25 + 0.16) * PI * 0.86) * 0.86 + 0.1) * 92; for (const s of [-1, 1]) { const l = 170 + dice(i, s + 2, 9) * 80; c.strokeStyle = `rgb(${l},${l},${l * 0.78})`; c.lineWidth = 6.4 - p * 2.6; c.beginPath(); c.moveTo(x, h / 2); c.quadraticCurveTo(x + long * 0.3, h / 2 + s * long * 0.55, x + long * 0.62, h / 2 + s * long); c.stroke(); } } c.strokeStyle = '#d8cf9a'; c.lineWidth = 7; c.beginPath(); c.moveTo(0, h / 2); c.lineTo(500, h / 2); c.stroke(); }));
const planted = new Map();
function plant(kind, map, much, up) {
  if (!planted.has(kind)) { const m = new T.MeshLambertMaterial({ map: map(), alphaTest: 0.42, side: T.DoubleSide }); m.onBeforeCompile = (s) => { s.uniforms.wind = wind; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float wind; attribute vec3 out3;').replace('#include <beginnormal_vertex>', `vec3 objectNormal = ${up};`).replace('#include <defaultnormal_vertex>', 'vec3 transformedNormal = normalize(normalMatrix * objectNormal);').replace('#include <begin_vertex>', `#include <begin_vertex>\n${BLOW(much)}`); s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'float faceDirection = 1.; vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;'); }; m.customProgramCacheKey = () => `plant ${kind}`; planted.set(kind, m); } return planted.get(kind);
}
const spread = (mesh, list, cast) => { const out = new Float32Array(list.length * 3); const m = new T.Matrix4(); const q = new T.Quaternion(); const e = new T.Euler(); const [p, s] = [new T.Vector3(), new T.Vector3()]; const c = new T.Color(); list.forEach((l, i) => { mesh.setMatrixAt(i, m.compose(p.set(...l.at), q.setFromEuler(e.set(...l.turn)), s.set(...l.size))); mesh.setColorAt(i, c.set(l.color).multiplyScalar(l.light)); out.set(l.out, i * 3); }); mesh.geometry.setAttribute('out3', new T.InstancedBufferAttribute(out, 3)); Object.assign(mesh, { castShadow: cast, receiveShadow: true, frustumCulled: false }); mesh.userData.full = list.length; return mesh; };
// clumps: [{ x, y, z, r, scale, color }]. Every ball of green becomes some dozens of twigs that look outwards; those inside and below are darker.
export function foliage(clumps) {
  const list = []; clumps.forEach(({ x, y, z, r, scale = [1, 1, 1], color }, n) => { const many = min(150, max(12, Math.round(r * r * 62 + 9))); const big = 0.62 * r ** 0.55 + 0.16; for (let i = 0; i < many; i++) { const k = 1 - (2 * (i + 0.5)) / many; const a = i * 2.39996 + n; const flat = sqrt(1 - k * k); const deep = 0.66 + dice(i, n, 3) * 0.42; const o = [cos(a) * flat, k, sin(a) * flat]; list.push({ at: [x + o[0] * r * deep * scale[0], y + o[1] * r * deep * scale[1], z + o[2] * r * deep * scale[2]], turn: [(dice(i, n, 5) - 0.5) * 1.5, a + (dice(i, n, 6) - 0.5) * 1.8, (dice(i, n, 7) - 0.5) * 2.4], size: [big, big, big].map((v) => v * (0.75 + dice(i, n, 8) * 0.55)), color, light: (0.62 + (o[1] + 1) * 0.24) * (0.8 + dice(i, n, 9) * 0.4) * (0.7 + (deep - 0.66) * 0.8), out: [o[0], o[1] * 0.8 + 0.45, o[2]] }); } });
  list.sort((a, b) => dice(a.at[0] * 99, a.at[2] * 99) - dice(b.at[0] * 99, b.at[2] * 99)); // in any order, so that a part of them can be left out
  return spread(new T.InstancedMesh(new T.PlaneGeometry(1, 1), plant('leaf', leaves, 'transformed.x += b * .11; transformed.y += b * .05;', 'normalize(out3)'), list.length), list, true);
}
// spots: [{ x, y, z, high, color }]
export function tufts(spots) {
  const g = new T.PlaneGeometry(1, 1); g.translate(0, 0.5, 0); const list = spots.map(({ x, y = 0, z, high, wide = high * 1.5, color }, i) => ({ at: [x, y - 0.02, z], turn: [0, dice(i, 1, 12) * PI, 0], size: [wide, high, 1], color, light: 0.78 + dice(i, 2, 12) * 0.42, out: [0, 1, 0.25] }));
  return spread(new T.InstancedMesh(g, plant('blade', blades, 'transformed.x += b * uv.y * uv.y * .3;', 'normalize(out3)'), list.length), list, false);
}
// A meadow around the person. free(x, z): where nothing grows; height(x, z): how high the ground is.
export function meadow({ n = 2300, wide = 30, from = -26, to = 5.5, high = 0.34, colors = ['#9ccf4e', '#7cbc48', '#b4cc5c', '#6dab46'], free = () => false } = {}) {
  const spots = []; for (let i = 0; spots.length < n && i < n * 3; i++) { const near = dice(i, 1, 40) ** 1.7; const z = to - near * (to - from); const x = (dice(i, 2, 40) - 0.5) * (wide * (0.42 + near * 0.8)); if (free(x, z)) continue; const at = hypot(x, z); const thick = cloudy(wrap(x / 40, 1), wrap(z / 40, 1), 8, 3, 41); if (thick < 0.42 && dice(i, 3, 40) > 0.3) continue; spots.push({ x, z, high: high * (0.55 + dice(i, 4, 40) * 0.85) * (at < 2 ? 0.45 : 1), color: colors[floor(dice(i, 5, 40) * colors.length)] }); } return tufts(spots);
}
// The crown of a coconut palm: long leaves that hang.
export function palmCrown(s = 1, green = ['#6d9a3a', '#557f33', '#86a545']) {
  const all = []; const part = new T.PlaneGeometry(1, 1, 9, 2); const p = part.attributes.position; const base = Float32Array.from(p.array); const make = (up, drop, long, wide) => { const g = part.clone(); const q = g.attributes.position; for (let i = 0; i < q.count; i++) { const [u, v] = [base[i * 3] + 0.5, base[i * 3 + 1]]; const out = u * long; q.setXYZ(i, out * cos(up) * (1 - u * u * 0.16), out * sin(up) - u * u * drop - abs(v) * wide * 0.42, v * wide * (0.94 - u * 0.2)); } g.computeVertexNormals(); return g; };
  const mat = new T.MeshLambertMaterial({ map: fronds(), alphaTest: 0.36, side: T.DoubleSide, vertexColors: false }); const group = new T.Group(); for (let i = 0; i < 17; i++) { const layer = i % 3; const g = make([0.75, 0.32, -0.12][layer], [2, 2.1, 1.9][layer] * s, (2.7 + dice(i, 1, 60) * 0.7) * s, 1.15 * s); g.rotateY(i * 2.39996); all.push(g); }
  for (const [k, colour] of green.entries()) { const mine = all.filter((_, i) => i % 3 === k); const m = mat.clone(); m.color.set(colour); const g = joined(mine); const mesh = new T.Mesh(g, m); mesh.castShadow = true; mesh.receiveShadow = true; group.add(mesh); } return group;
}
function joined(list) { const flat = list.map((g) => g.toNonIndexed()); const g = new T.BufferGeometry(); for (const [name, w] of [['position', 3], ['normal', 3], ['uv', 2]]) { const a = new Float32Array(flat.reduce((n, f) => n + f.attributes[name].array.length, 0)); let at = 0; for (const f of flat) { a.set(f.attributes[name].array, at); at += f.attributes[name].array.length; } g.setAttribute(name, new T.BufferAttribute(a, w)); } return g; }

/* ---------- rock, hills and mountains ---------- */

const lumpy = (x, y, z, k, s = 0) => cloudy(wrap((x + z * 0.6) * k + 0.5, 1), wrap((y + z * 0.8) * k + 0.5, 1), 8, 4, s) - 0.5;
// A shape whose surface is pushed in and out. much: how far, k: how fine.
export function roughen(g, much, k, s = 0, down = 0) { const p = g.attributes.position; const n = g.attributes.normal; for (let i = 0; i < p.count; i++) { const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)]; const v = (lumpy(x, y * (down ? 0.3 : 1), z, k, s) + lumpy(z, x, y * (down ? 0.3 : 1), k * 2.3, s + 7) * 0.45) * 2 * much; p.setXYZ(i, x + n.getX(i) * v, y + n.getY(i) * v * 0.6, z + n.getZ(i) * v); } g.computeVertexNormals(); return g; }
// A mountain from its foot (r, y) to its top (tip, y + high): furrows run down, and the colour changes with the height. colors: from below to above.
export function mountain({ x, y = 0, z, r, tip = 0.4, high, colors, furrows = 17, deep = 0.12, seed = 0, bend = 1.35, haze = true }) {
  const [across, up] = [110, 44]; const pos = []; const tint = []; const index = []; const palette = colors.map((c) => new T.Color(c)); const c = new T.Color();
  for (let j = 0; j <= up; j++) for (let i = 0; i <= across; i++) { const p = j / up; const a = (i % across) / across; const turn = a * PI * 2; const cut = abs(((noise(a * furrows, p * 1.4 + 3, furrows, seed) + noise(a * furrows * 2, p * 3 + 5, furrows * 2, seed + 1) * 0.5) % 1) - 0.5) * 2; const big = noise(a * 5, p * 2 + 1, 5, seed + 2) - 0.5; const wide = tip + (r - tip) * (1 - p) ** bend; const far = wide * (1 + big * 0.14 * (1 - p) - (1 - cut) * deep * sin(min(1, p * 1.15) * PI) ** 0.5); pos.push(x + cos(turn) * far, y + p * high + (cloudy(a, wrap(p * 0.5, 1), 12, 3, seed + 4) - 0.5) * high * 0.03, z + sin(turn) * far); const q = min(0.999, max(0, p + (cloudy(a, p * 0.5, 16, 3, seed + 6) - 0.5) * 0.3)) * (palette.length - 1); c.copy(palette[floor(q)]).lerp(palette[floor(q) + 1], soft(0.15, 0.85, q % 1)).multiplyScalar(0.68 + cut * 0.42); tint.push(c.r, c.g, c.b); }
  for (let j = 0; j < up; j++) for (let i = 0; i < across; i++) { const a = j * (across + 1) + i; const b = a + across + 1; index.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(tint, 3)); g.setIndex(index); g.computeVertexNormals(); const m = new T.Mesh(g, haze ? groundOf('plaster') : farOf('plaster')); m.receiveShadow = haze; return m;
}

// Rice terraces: a slope cut into steps that follow the hill, earth where it is steep, rice or water where it is flat.
export function terraces({ wide = 62, from = -8, to = -50, high = 15, step = 1.15, seed = 0 }) {
  const [nx, nz] = [190, 230]; const pos = []; const tint = []; const index = []; const c = new T.Color(); const FLAT = ['#7fbf45', '#a5cf52', '#93c94b', '#cfd35e', '#8fc6cf', '#6db046'].map((v) => new T.Color(v)); const [soil, dark] = [new T.Color('#86704a'), new T.Color('#5b6b36')];
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const p = j / nz; const x = (i / nx - 0.5) * wide; const z = from + (to - from) * p; const bulge = sin(x * 0.17 + 1.1) * 0.1 + sin(x * 0.33 + z * 0.09) * 0.045 + (cloudy(i / nx, wrap(p * 0.5, 1), 4, 2, seed) - 0.5) * 0.16; const raw = max(0, (p + bulge - 0.03) * 1.08) ** 1.18 * high; const at = raw / step; const k = floor(at); const f = at - k; const rise = soft(0.8, 0.97, f); const y = (k + rise) * step - (f < 0.8 ? 0.05 * sin((f / 0.8) * PI) : 0) - 0.12; pos.push(x, y, z); const field = floor(x / (11 + (k % 3) * 3) + dice(k, 1, 70) * 5); const lip = f > 0.72 && f < 0.82; c.copy(FLAT[floor(dice(k, field, 71) * FLAT.length)]); if (rise > 0.02) c.copy(soil).lerp(dark, 0.45 + cloudy(i / nx, p, 12, 2, 72) * 0.5).multiplyScalar(0.92); else if (lip) c.copy(FLAT[5]).multiplyScalar(0.72); tint.push(c.r, c.g, c.b); }
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i; const b = a + nx + 1; index.push(a, a + 1, b, b, a + 1, b + 1); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(tint, 3)); g.setIndex(index); g.computeVertexNormals(); const m = new T.Mesh(g, groundOf('grass')); m.castShadow = m.receiveShadow = true; return m;
}

/* ---------- water and sky ---------- */

// Waves that wander, a colour that grows deeper towards the horizon, the sky in it and the sun on it.
export function water({ x = 0, y = -0.05, z = 0, w, d, near = '#4fd0c8', far = '#1477a8', calm = 1 }) {
  const m = new T.MeshStandardMaterial({ color: '#ffffff', roughness: 0.16, metalness: 0, transparent: true }); const own = { wind, near3: { value: new T.Color(near) }, far3: { value: new T.Color(far) }, sky3: { value: new T.Color(heaven.low || '#cfe6ff') }, top3: { value: new T.Color(heaven.top || '#5b9be0') }, calm3: { value: calm }, edge3: { value: d / 2 } };
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, own); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW3; varying vec2 vL3;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW3 = (modelMatrix * vec4(position, 1.)).xyz; vL3 = position.xy;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vW3; varying vec2 vL3; uniform float wind, calm3, edge3; uniform vec3 near3, far3, sky3, top3;
float h3(vec2 p){ p = fract(p * vec2(.1031, .11369)); p += dot(p, p.yx + 19.19); return fract((p.x + p.y) * p.x * 7.13); }
float n3(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h3(i), h3(i + vec2(1., 0.)), f.x), mix(h3(i + vec2(0., 1.)), h3(i + 1.), f.x), f.y); }
float sea3(vec2 p){ float t = wind; return n3(p * .8 + vec2(t * .22, t * .34)) * .5 + n3(p * 1.9 + vec2(-t * .4, t * .3)) * .3 + n3(p * 4.6 + vec2(t * .5, -t * .6)) * .14; }`)
      .replace('#include <color_fragment>', '#include <color_fragment>\nfloat out3 = clamp((edge3 - vL3.y) * 0. + (vL3.y + edge3) / 34., 0., 1.); vec3 body3 = mix(near3, far3, smoothstep(0., .8, out3)); diffuseColor.rgb = body3 * (.86 + sea3(vW3.xz) * .3); diffuseColor.a = mix(.8, 1., smoothstep(0., .1, out3));')
      .replace('#include <normal_fragment_maps>', '{ vec2 p = vW3.xz; float away = length(vViewPosition); float e = .06 + away * .004; float a = sea3(p); vec2 g = vec2(sea3(p + vec2(e, 0.)) - a, sea3(p + vec2(0., e)) - a) / e; g *= .34 * calm3 / (1. + away * .035); normal = normalize((viewMatrix * vec4(normalize(vec3(-g.x, 1., -g.y)), 0.)).xyz); }')
      .replace('#include <opaque_fragment>', 'float turn3 = pow(1. - clamp(dot(normal, normalize(vViewPosition)), 0., 1.), 3.2); outgoingLight = mix(outgoingLight, mix(sky3, top3, .35), .06 + turn3 * .5); diffuseColor.a = max(diffuseColor.a, turn3);\n#include <opaque_fragment>'); }; m.customProgramCacheKey = () => 'water';
  const mesh = new T.Mesh(new T.PlaneGeometry(w, d), m); mesh.rotation.x = -PI / 2; mesh.position.set(x, y, z); mesh.receiveShadow = true; return mesh;
}
// The sky on a canvas: soft clouds, thicker below, and a glow where the sun stands. top, low: colours; sun: colour, or empty.
export function paintSky(c, w, h, { top, low, sun = '', night = false, thick = 0.5, seed = 0 }) {
  const g = c.createLinearGradient(0, 0, 0, h * 0.53); g.addColorStop(0, top); g.addColorStop(1, low); c.fillStyle = g; c.fillRect(0, 0, w, h); if (sun) { const s = c.createRadialGradient(w * 0.78, h * 0.33, 0, w * 0.78, h * 0.33, w * 0.13); s.addColorStop(0, sun); s.addColorStop(0.035, sun); s.addColorStop(0.07, `${sun}66`); s.addColorStop(1, `${sun}00`); c.fillStyle = s; c.globalAlpha = 1; c.fillRect(0, 0, w, h); c.globalAlpha = 1; }
  const [sw, sh] = [512, 128]; const small = Object.assign(document.createElement('canvas'), { width: sw, height: sh }); const k = small.getContext('2d'); const image = k.createImageData(sw, sh); const field = new Float32Array(sw * sh); for (let y = 0; y < sh; y++) for (let x = 0; x < sw; x++) field[y * sw + x] = cloudy(wrap((x / sw) * 3, 1), wrap((y / sh) * (0.5 + (y / sh) * 0.9), 1), 4, 5, seed % 50); for (let y = 0; y < sh; y++) { const up = y / sh; for (let x = 0; x < sw; x++) { const n = field[y * sw + x]; const under = field[min(sh - 1, y + 5) * sw + x]; const a = soft(1 - thick, 1 - thick + 0.2, n + 0.03) * soft(0, 0.2, up) * (1 - soft(0.9, 1, up) * 0.6); const light = min(1, max(0.72, 0.93 + (n - under) * 2.2)); const i = (y * sw + x) * 4; image.data[i] = 255 * light; image.data[i + 1] = 255 * light; image.data[i + 2] = min(255, 255 * light + 8); image.data[i + 3] = 255 * a * (night ? 0.22 : 0.94); } }
  k.putImageData(image, 0, 0); c.imageSmoothingQuality = 'high'; c.drawImage(small, 0, 0, w, h * 0.52);
}
// Which balls and cones of a kit are leaves, and which are rock.
export function whatIs(colour) { const c = new T.Color(colour); const o = {}; c.getHSL(o); const h = o.h * 360; return { green: h > 72 && h < 172 && o.s > 0.2 && o.l < 0.72, blue: h > 172 && h < 230 && o.s > 0.35, dull: o.s < 0.2, brown: h > 18 && h < 44 && o.l < 0.55 }; }
