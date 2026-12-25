// The colour room: wheels for the dark, middle and bright parts, curves, warmth, the colours of another picture and LUT files. All of it becomes one table of
// 17 x 17 x 17 colours, which the graphics chip looks up, so ten changes cost as much as one. The first part needs no page and can be tested.
import { curveOf } from './photo-grade.js';

export const N = 17;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const EMPTY = { lift: [0, 0, 0], gamma: [0, 0, 0], gain: [0, 0, 0], curve: {}, temp: 0, tint: 0, sat: 0, contrast: 0, power: 100 };
export const LOOKS = [
  ['sine', 'Sine', { lift: [-0.14, -0.05, -0.03], gain: [0.14, 0.07, 0.03], contrast: 14, sat: -6 }], ['teal', 'Teal at kahel', { lift: [-0.28, -0.06, -0.04], gain: [0.26, 0.13, 0.02], contrast: 18, sat: 10 }],
  ['ginto', 'Gintong oras', { gamma: [0.12, 0.1, 0.05], gain: [0.14, 0.12, 0.04], temp: 26, sat: 12, contrast: 6 }], ['umaga', 'Malamig na umaga', { lift: [-0.06, -0.12, 0.05], gamma: [-0.06, -0.08, 0.03], temp: -24, sat: -14 }],
  ['lumang', 'Lumang film', { lift: [0.05, 0.02, 0.11], gain: [0.08, 0.1, -0.07], curve: { all: [9, 1, 0, 2, -7] }, sat: -20, temp: 8 }], ['kdrama', 'K-drama', { gamma: [0.04, -0.02, 0.12], gain: [0.03, -0.01, 0.05], contrast: -12, sat: -8, tint: 5 }],
  ['gabi', 'Itim na gabi', { lift: [-0.1, -0.2, -0.08], gamma: [-0.06, -0.12, -0.14], temp: -18, contrast: 20, sat: -16 }], ['kendi', 'Kendi', { gamma: [0.05, -0.03, 0.08], sat: 44, contrast: 6, tint: 7 }],
  ['dokyu', 'Dokumentaryo', { sat: -36, contrast: 22, gamma: [0.02, 0.02, 0] }], ['pastel', 'Pastel', { lift: [0.03, -0.03, 0.16], curve: { all: [12, 7, 3, 0, -5] }, sat: -18, contrast: -8 }],
  ['noir', 'Noir', { sat: -100, contrast: 40, lift: [0, 0, -0.05] }], ['gubat', 'Gubat', { lift: [-0.12, 0.06, -0.02], gamma: [-0.1, 0.1, 0.02], gain: [0.06, 0.08, 0.02], sat: 4, contrast: 10 }],
];

// How light and how coloured a picture is: means and spreads of the light, of red against green, and of yellow against blue.
export function statsOf(data) {
  const s = [0, 0, 0]; const q = [0, 0, 0]; let n = 0;
  for (let i = 0; i < data.length; i += 4) { if (data[i + 3] < 128) continue; const [r, g, b] = [data[i] / 255, data[i + 1] / 255, data[i + 2] / 255]; const v = [(r + g + b) / 3, r - g, (r + g) / 2 - b]; for (let k = 0; k < 3; k++) { s[k] += v[k]; q[k] += v[k] * v[k]; } n++; }
  return s.map((x, k) => [x / Math.max(1, n), Math.sqrt(Math.max(0, q[k] / Math.max(1, n) - (x / Math.max(1, n)) ** 2))]).flat().map((v) => Math.round(v * 1e4) / 1e4);
}
// A wheel is [x, y, light]: right is red, up left is green, down left is blue.
const push = ([x, y, l]) => { const c = [x, -0.5 * x + 0.866 * y, -0.5 * x - 0.866 * y]; return c.map((v) => v + l); };
const cubes = new Map();
export function pack(bytes) { let s = ''; for (let i = 0; i < bytes.length; i += 4096) s += String.fromCharCode(...bytes.subarray(i, i + 4096)); return btoa(s); }
const unpack = (text) => { if (!cubes.has(text)) { if (cubes.size > 6) cubes.clear(); cubes.set(text, Uint8Array.from(atob(text), (c) => c.charCodeAt(0))); } return cubes.get(text); };
function look(cube, r, g, b) { // between eight colours of the table
  const at = [r, g, b].map((v) => clamp(v) * (N - 1)); const lo = at.map((v) => Math.min(N - 2, Math.floor(v))); const f = at.map((v, i) => v - lo[i]); const out = [0, 0, 0];
  for (let c = 0; c < 8; c++) { const [x, y, z] = [c & 1, (c >> 1) & 1, c >> 2]; const w = (x ? f[0] : 1 - f[0]) * (y ? f[1] : 1 - f[1]) * (z ? f[2] : 1 - f[2]); if (!w) continue; const i = ((lo[2] + z) * N * N + (lo[1] + y) * N + lo[0] + x) * 3; for (let k = 0; k < 3; k++) out[k] += cube[i + k] / 255 * w; }
  return out;
}
export const isRoom = (room) => Boolean(room && (room.lut || room.match || ['temp', 'tint', 'sat', 'contrast'].some((k) => room[k]) || ['lift', 'gamma', 'gain'].some((k) => room[k]?.some(Boolean)) || Object.values(room.curve || {}).some((c) => c?.some(Boolean))));
// The table: N * N * N colours of three bytes, red runs fastest.
export function tableOf(given) {
  const room = { ...EMPTY, ...given }; const [lift, gamma, gain] = [push(room.lift).map((v) => v * 0.28), push(room.gamma).map((v) => 2 ** (-v * 1.5)), push(room.gain).map((v) => 1 + v * 0.7)];
  const all = curveOf(room.curve.all); const own = ['r', 'g', 'b'].map((k) => curveOf(room.curve[k])); const m = room.match; const cube = room.lut?.data && unpack(room.lut.data); const mix = clamp(room.power / 100); const hard = 1 + room.contrast / 100; const out = new Uint8Array(N ** 3 * 3); let i = 0;
  const bend = (list, v) => { const x = clamp(v) * 255; const k = Math.min(254, Math.floor(x)); return (list[k] + (list[k + 1] - list[k]) * (x - k)) / 255; };
  for (let b = 0; b < N; b++) for (let g = 0; g < N; g++) for (let r = 0; r < N; r++) {
    const raw = [r, g, b].map((v) => v / (N - 1)); let c = [...raw];
    if (m) { const [a, z] = [m.from, m.to]; const rate = (k) => clamp((z[k] + 0.02) / (a[k] + 0.02), 0.6, 1.7); const l = (c[0] + c[1] + c[2]) / 3; const nl = l + ((l - a[0]) * rate(1) + z[0] - l) * 0.85; const rg = c[0] - c[1]; const yb = (c[0] + c[1]) / 2 - c[2]; const [p, q] = [rg + ((rg - a[2]) * rate(3) + z[2] - rg) * 0.85, yb + ((yb - a[4]) * rate(5) + z[4] - yb) * 0.85]; const base = nl + q / 3; c = [base + p / 2, base - p / 2, base - q]; }
    c = [c[0] * (1 + room.temp * 0.0032) + room.tint * 0.0006, c[1] * (1 - room.tint * 0.0028), c[2] * (1 - room.temp * 0.0036) + room.tint * 0.0006];
    c = c.map((v, k) => clamp(v * gain[k] + lift[k] * (1 - clamp(v))) ** gamma[k]).map((v) => clamp(0.5 + (v - 0.46) * hard - 0.04 * (2 - hard)));
    c = c.map((v, k) => bend(own[k], bend(all, v))); const y = c[0] * 0.299 + c[1] * 0.587 + c[2] * 0.114; c = c.map((v) => clamp(y + (v - y) * (1 + room.sat / 100)));
    if (cube) c = look(cube, ...c);
    for (let k = 0; k < 3; k++) out[i++] = Math.round(clamp(raw[k] + (c[k] - raw[k]) * mix) * 255);
  }
  return out;
}
// A .cube file of any size, made to 17 steps. Returns { name, data } or throws words for the owner.
export function readCube(text, name) {
  const size3 = Number(text.match(/^\s*LUT_3D_SIZE\s+(\d+)/m)?.[1]); const size1 = Number(text.match(/^\s*LUT_1D_SIZE\s+(\d+)/m)?.[1]); const size = size3 || size1; if (!size || size < 2 || size3 > 129 || size1 > 65536) throw new Error('Hindi ito LUT na .cube.');
  const nums = (key, usual) => { const m = text.match(new RegExp(`^\\s*${key}\\s+(\\S+)\\s+(\\S+)\\s+(\\S+)`, 'm')); return m ? m.slice(1).map(Number) : usual; }; const [low, high] = [nums('DOMAIN_MIN', [0, 0, 0]), nums('DOMAIN_MAX', [1, 1, 1])];
  const rows = []; for (const line of text.split(/\r?\n/)) if (/^\s*[-+.\d]/.test(line)) { const v = line.trim().split(/\s+/).map(Number); if (v.length >= 3 && v.every(Number.isFinite)) rows.push(v[0], v[1], v[2]); }
  if (rows.length !== (size3 ? size ** 3 : size) * 3) throw new Error('Kulang ang laman ng LUT na ito.');
  const out = new Uint8Array(N ** 3 * 3); let i = 0;
  for (let b = 0; b < N; b++) for (let g = 0; g < N; g++) for (let r = 0; r < N; r++) {
    const at = [r, g, b].map((v, k) => clamp((v / (N - 1) - low[k]) / ((high[k] - low[k]) || 1)) * (size - 1)); const lo = at.map((v) => Math.min(size - 2, Math.floor(v))); const f = at.map((v, k) => v - lo[k]); const c = [0, 0, 0];
    if (size3) for (let e = 0; e < 8; e++) { const [x, y, z] = [e & 1, (e >> 1) & 1, e >> 2]; const w = (x ? f[0] : 1 - f[0]) * (y ? f[1] : 1 - f[1]) * (z ? f[2] : 1 - f[2]); const at3 = ((lo[2] + z) * size * size + (lo[1] + y) * size + lo[0] + x) * 3; for (let k = 0; k < 3; k++) c[k] += rows[at3 + k] * w; } else for (let k = 0; k < 3; k++) c[k] = rows[lo[k] * 3 + k] * (1 - f[k]) + rows[(lo[k] + 1) * 3 + k] * f[k];
    for (let k = 0; k < 3; k++) out[i++] = Math.round(clamp(c[k]) * 255);
  }
  return { name: name.replace(/\.cube$/i, '').slice(0, 40), data: pack(out) };
}

/* ---------- on the graphics chip ---------- */

let gl = null; let textures = null; let worn = null; let plain = null; const tables = new Map();
const FRAGMENT = `#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec2 v;uniform sampler2D t,l;const float n=17.;
vec3 at(vec3 c,float z){return texture2D(l,vec2((z*n+c.r*(n-1.)+.5)/(n*n),(c.g*(n-1.)+.5)/n)).rgb;}
void main(){vec4 c=texture2D(t,v);vec3 p=c.rgb;float z=p.b*(n-1.);float a=floor(z);gl_FragColor=vec4(mix(at(p,a),at(p,min(n-1.,a+1.)),z-a),1.);}`;
function start() {
  gl = document.createElement('canvas').getContext('webgl', { alpha: false, preserveDrawingBuffer: true }); if (!gl) return false; const program = gl.createProgram();
  for (const [kind, text] of [[gl.VERTEX_SHADER, 'attribute vec2 p;varying vec2 v;void main(){v=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}'], [gl.FRAGMENT_SHADER, FRAGMENT]]) { const s = gl.createShader(kind); gl.shaderSource(s, text); gl.compileShader(s); gl.attachShader(program, s); }
  gl.bindAttribLocation(program, 0, 'p'); gl.linkProgram(program); if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return false; gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  textures = [0, 1].map((i) => { const x = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, x); for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return x; });
  gl.uniform1i(gl.getUniformLocation(program, 't'), 0); gl.uniform1i(gl.getUniformLocation(program, 'l'), 1); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); worn = null; return true;
}
function stripOf(room) { // the table as one wide picture: seventeen squares next to each other
  let found = tables.get(room); if (found) return found; const t = tableOf(room); found = new Uint8Array(N ** 3 * 4);
  for (let b = 0; b < N; b++) for (let g = 0; g < N; g++) for (let r = 0; r < N; r++) { const [i, o] = [((b * N + g) * N + r) * 3, (g * N * N + b * N + r) * 4]; found[o] = t[i]; found[o + 1] = t[i + 1]; found[o + 2] = t[i + 2]; found[o + 3] = 255; }
  if (tables.size > 40) tables.clear(); tables.set(room, found); return found;
}
// Colours what is on the canvas. Without a graphics chip it is done point by point, on a smaller picture.
export function drawRoom(ctx, room) {
  if (!isRoom(room)) return; const { width: w, height: h } = ctx.canvas; const strip = stripOf(room); let from = null;
  try {
    if (gl && gl.isContextLost()) gl = null; if (gl === null && !start()) gl = false;
    if (gl) {
      const { canvas } = gl; if (canvas.width !== w || canvas.height !== h) Object.assign(canvas, { width: w, height: h }); gl.viewport(0, 0, w, h); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, textures[0]); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, ctx.canvas);
      if (worn !== strip) { gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, textures[1]); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, N * N, N, 0, gl.RGBA, gl.UNSIGNED_BYTE, strip); worn = strip; }
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); if (!gl.getError()) from = canvas;
    }
  } catch (error) { console.warn('room', error); gl = false; }
  if (!from) {
    const k = Math.min(1, 480 / Math.max(w, h)); plain ??= document.createElement('canvas').getContext('2d', { willReadFrequently: true }); Object.assign(plain.canvas, { width: Math.max(1, Math.round(w * k)), height: Math.max(1, Math.round(h * k)) }); plain.drawImage(ctx.canvas, 0, 0, plain.canvas.width, plain.canvas.height); const p = plain.getImageData(0, 0, plain.canvas.width, plain.canvas.height); const d = p.data;
    for (let i = 0; i < d.length; i += 4) { const [r, g, b] = [0, 1, 2].map((j) => Math.round(d[i + j] / 255 * (N - 1))); const o = (g * N * N + b * N + r) * 4; d[i] = strip[o]; d[i + 1] = strip[o + 1]; d[i + 2] = strip[o + 2]; } plain.putImageData(p, 0, 0); from = plain.canvas;
  }
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.filter = 'none'; ctx.shadowBlur = 0; ctx.drawImage(from, 0, 0, w, h); ctx.restore();
}
