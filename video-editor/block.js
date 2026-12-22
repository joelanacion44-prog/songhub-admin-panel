// Cinematic block: a small world of cubes in real 3D, with sunlight, soft shadows and haze. Needs WebGL 2, which every current phone has.
import { castOf, ease, pathOf, THINGS } from './things.js';

const SHADOW = 1536;
const CORNERS = `const vec3 P[36]=vec3[36](vec3(-1,-1,1),vec3(1,-1,1),vec3(1,1,1),vec3(-1,-1,1),vec3(1,1,1),vec3(-1,1,1), vec3(1,-1,-1),vec3(-1,-1,-1),vec3(-1,1,-1),vec3(1,-1,-1),vec3(-1,1,-1),vec3(1,1,-1),
 vec3(1,-1,1),vec3(1,-1,-1),vec3(1,1,-1),vec3(1,-1,1),vec3(1,1,-1),vec3(1,1,1), vec3(-1,-1,-1),vec3(-1,-1,1),vec3(-1,1,1),vec3(-1,-1,-1),vec3(-1,1,1),vec3(-1,1,-1),
 vec3(-1,1,1),vec3(1,1,1),vec3(1,1,-1),vec3(-1,1,1),vec3(1,1,-1),vec3(-1,1,-1), vec3(-1,-1,-1),vec3(1,-1,-1),vec3(1,-1,1),vec3(-1,-1,-1),vec3(1,-1,1),vec3(-1,-1,1));
const vec3 N[6]=vec3[6](vec3(0,0,1),vec3(0,0,-1),vec3(1,0,0),vec3(-1,0,0),vec3(0,1,0),vec3(0,-1,0));
layout(location=0) in vec4 a; layout(location=1) in vec4 b; layout(location=2) in vec4 c; layout(location=3) in vec4 color; `; // three rows of the matrix; color.a: how much it glows
const VERTEX = `#version 300 es
${CORNERS} uniform mat4 eye, sun; out vec3 n, at, local; out vec4 inSun; flat out vec4 tint; flat out vec3 size;
void main(){ vec3 p=P[gl_VertexID]*.5; vec4 q=vec4(p,1.); at=vec3(dot(a,q),dot(b,q),dot(c,q)); vec3 m=N[gl_VertexID/6]; size=vec3(length(vec3(a.x,b.x,c.x)),length(vec3(a.y,b.y,c.y)),length(vec3(a.z,b.z,c.z)));
 n=normalize(vec3(dot(a.xyz,m/size),dot(b.xyz,m/size),dot(c.xyz,m/size))); local=p; tint=color; inSun=sun*vec4(at+n*.02,1.); gl_Position=eye*vec4(at,1.); }`;
const FRAGMENT = `#version 300 es
precision highp float; precision highp sampler2DShadow; in vec3 n, at, local; in vec4 inSun; flat in vec4 tint; flat in vec3 size; uniform sampler2DShadow shade; uniform vec3 toSun, sunColor, skyColor, haze, eyeAt; uniform float grain; out vec4 o;
float lit(){ vec3 p=inSun.xyz/inSun.w*.5+.5; if(any(lessThan(p,vec3(0.)))||any(greaterThan(p,vec3(1.)))) return 1.; float s=0.; for(int x=-2;x<=2;x++) for(int y=-2;y<=2;y++) s+=texture(shade,vec3(p.xy+vec2(x,y)*1.3/${SHADOW}.,p.z-.0016)); return s/25.; }
void main(){ vec3 base=pow(tint.rgb,vec3(2.2)); vec3 cell=floor((local+.5)*size*9.+.001); float r=fract(sin(dot(cell+floor(size*31.),vec3(12.98,78.23,37.71)))*43758.5); base*=1.+(r-.5)*grain;
 vec3 m=normalize(n); float d=max(dot(m,toSun),0.); vec3 v=normalize(eyeAt-at); float rim=pow(1.-max(dot(m,v),0.),3.);
 vec3 light=skyColor*(.62+.38*m.y)+sunColor*d*lit()+skyColor*rim*.5; light*=mix(.62,1.,smoothstep(-.02,.5,at.y+max(m.y,0.)));
 vec3 c=base*mix(light,vec3(1.7),tint.a); float far=1.-exp(-pow(max(distance(at,eyeAt)-6.,0.)*.055,1.4)); c=mix(c,pow(haze,vec3(2.2)),far*(1.-tint.a*.5));
 c*=.62; c=c*(2.51*c+.03)/(c*(2.43*c+.59)+.14); o=vec4(pow(clamp(c*1.12,0.,1.),vec3(1./2.2)),1.); }`;
const DEPTH = `#version 300 es
${CORNERS} uniform mat4 sun; void main(){ vec4 q=vec4(P[gl_VertexID]*.5,1.); gl_Position=sun*vec4(dot(a,q),dot(b,q),dot(c,q),1.); }`;

/* matrices: three rows of four numbers, for places; four columns for cameras */
const ONE = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0];
const times = (m, k) => { const o = []; for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) o.push(m[r * 4] * k[c] + m[r * 4 + 1] * k[4 + c] + m[r * 4 + 2] * k[8 + c] + (c === 3 ? m[r * 4 + 3] : 0)); return o; };
const move = (m, x, y, z) => times(m, [1, 0, 0, x, 0, 1, 0, y, 0, 0, 1, z]);
const turnX = (m, a) => { const [s, c] = [Math.sin(a), Math.cos(a)]; return times(m, [1, 0, 0, 0, 0, c, -s, 0, 0, s, c, 0]); };
const turnY = (m, a) => { const [s, c] = [Math.sin(a), Math.cos(a)]; return times(m, [c, 0, s, 0, 0, 1, 0, 0, -s, 0, c, 0]); };
const turnZ = (m, a) => { const [s, c] = [Math.sin(a), Math.cos(a)]; return times(m, [c, -s, 0, 0, s, c, 0, 0, 0, 0, 1, 0]); };
const grow = (m, k) => times(m, [k, 0, 0, 0, 0, k, 0, 0, 0, 0, k, 0]);
const unit = (v) => { const l = Math.hypot(...v); return v.map((x) => x / l); };
const cross = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]];
const dot = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2];
function view(eye, target) {
  const z = unit(eye.map((v, i) => v - target[i]));
  const x = unit(cross([0, 1, 0], z));
  const y = cross(z, x);
  return [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, eye), -dot(y, eye), -dot(z, eye), 1];
}
const mul = (p, q) => Array.from({ length: 16 }, (_, i) => [0, 1, 2, 3].reduce((n, k) => n + p[k * 4 + i % 4] * q[Math.floor(i / 4) * 4 + k], 0));
const lens = (angle, aspect, near, far) => { const f = 1 / Math.tan(angle / 2); return [f / aspect, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) / (near - far), -1, 0, 0, 2 * far * near / (near - far), 0]; };
const flat = (r, near, far) => [1 / r, 0, 0, 0, 0, 1 / r, 0, 0, 0, 0, -2 / (far - near), 0, 0, 0, -(far + near) / (far - near), 1];
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);

/* the cubes of a picture */
let cubes = [];
const cube = (m, x, y, z, w, h, d, color, glow = 0) => { // the middle of the cube and its size
  const q = times(m, [w, 0, 0, x, 0, h, 0, y, 0, 0, d, z]);
  const c = typeof color === 'string' ? rgb(color) : color;
  cubes.push(...q, c[0], c[1], c[2], glow);
};
const noise = (n) => { const v = Math.sin(n * 91.7) * 43758.5453; return v - Math.floor(v); };

const voxels = new Map(); // a thing as a picture of 16 by 16
function voxelsOf(name) {
  if (voxels.has(name)) return voxels.get(name);
  const canvas = Object.assign(document.createElement('canvas'), { width: 64, height: 64 });
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.scale(0.64, 0.64);
  for (const [color, d] of THINGS[name]) { ctx.fillStyle = color; ctx.fill(pathOf(d)); }
  const { data } = ctx.getImageData(0, 0, 64, 64);
  const cells = [];
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const i = ((y * 4 + 2) * 64 + x * 4 + 2) * 4;
    if (data[i + 3] > 120) cells.push([(x - 7.5) / 16, (7.5 - y) / 16, [data[i] / 255, data[i + 1] / 255, data[i + 2] / 255]]);
  }
  voxels.set(name, cells);
  return cells;
}

const PLACE = {
  // sky above, haze at the horizon, sun, light of the sky, floor (two colours), where the sun is
  room: { sky: ['#f0b784', '#f8dcb6'], sun: [2.7, 2.05, 1.45], air: [0.62, 0.5, 0.46], floor: ['#a4683e', '#935a35'], from: [-0.55, 0.85, 0.75] },
  city: { sky: ['#5b7fc4', '#f7c79b'], sun: [2.9, 2, 1.3], air: [0.5, 0.5, 0.68], floor: ['#6a6673', '#625e6b'], from: [-0.8, 0.62, 0.6] },
  field: { sky: ['#4c9bdf', '#d6ecf5'], sun: [2.8, 2.45, 1.8], air: [0.5, 0.62, 0.74], floor: ['#66b04c', '#5aa443'], from: [-0.6, 0.9, 0.6] },
  sea: { sky: ['#3f9bdc', '#f9dfb8'], sun: [2.9, 2.4, 1.7], air: [0.52, 0.62, 0.74], floor: ['#ecd49a', '#e3c98d'], from: [-0.6, 0.8, 0.6] },
  night: { sky: ['#0c1034', '#3b4384'], sun: [0.75, 0.95, 1.7], air: [0.26, 0.29, 0.52], floor: ['#4c6d5c', '#446454'], from: [0.6, 0.9, 0.5] },
  plain: { sky: ['#ef8f52', '#fbd99a'], sun: [2.7, 2.2, 1.6], air: [0.66, 0.54, 0.46], floor: ['#f0b04e', '#e7a443'], from: [-0.6, 0.9, 0.6] },
};
function tree(x, z, k) {
  const m = grow(move(ONE, x, 0, z), k);
  cube(m, 0, 0.5, 0, 0.3, 1, 0.3, '#7b4c2c');
  for (const [dx, y, dz, s] of [[0, 1.25, 0, 1.3], [0.35, 1.15, 0.3, 0.7], [-0.4, 1.3, 0.25, 0.7], [0, 1.95, 0, 0.8], [0.3, 1.8, -0.2, 0.55]]) cube(m, dx, y, dz, s, s * 0.8, s, y > 1.7 ? '#6cc065' : '#4aa14f');
}
function world(place, t) {
  const { floor } = PLACE[place];
  for (let x = -9; x < 9; x++) for (let z = -13; z < 5; z++) {
    if (place === 'sea' && z < -2) continue;
    const up = place === 'field' || place === 'night' ? Math.max(0, Math.round((-z - 4 + noise(x * 7 + z) * 2) / 2.4)) * 0.5 : 0;
    const road = place === 'city' && z < -1 && z > -4;
    cube(ONE, x + 0.5, up / 2 - 0.5, z + 0.5, 1, 1 + up, 1, road ? '#45424d' : floor[(x + z) & 1]);
  }
  if (place === 'field' || place === 'night') {
    for (const [x, z, k] of [[-2.7, -2.6, 1], [2.9, -3.2, 1.2], [-4.6, -5, 1.3], [4.9, -1.8, 1], [0.9, -5.6, 1.1]]) tree(x, z, k);
    for (let i = 0; i < 26; i++) { const [x, z] = [noise(i) * 9 - 4.5, noise(i + 60) * 5 - 2.2]; if (Math.abs(x) + Math.abs(z) < 1) continue; cube(ONE, x, 0.08, z, 0.05, 0.16, 0.05, '#4a9a44'); if (i % 2) cube(ONE, x, 0.19, z, 0.12, 0.1, 0.12, ['#ffd968', '#ff8f7a', '#ffffff'][i % 3]); }
  }
  if (place === 'field' || place === 'sea') for (let i = 0; i < 4; i++) { const x = ((i * 5.3 + t * 0.12) % 18) - 9; const y = 5 + (i % 3) * 0.9; for (const [dx, w] of [[0, 1.6], [0.9, 1], [-0.9, 0.9]]) cube(ONE, x + dx, y + (dx ? 0 : 0.18), -9, w, dx ? 0.45 : 0.75, 0.9, '#ffffff', 0.35); }
  if (place === 'city') {
    for (let i = 0; i < 16; i++) {
      const near = i < 8;
      const [x, z] = [(i % 8 - 3.5) * 2.1 + (near ? 0 : 1), near ? -6 : -9.5];
      const tall = 2.6 + noise(i * 3 + 1) * (near ? 3 : 5);
      cube(ONE, x, tall / 2, z, 1.75, tall, 1.6, ['#d98a68', '#7e90b8', '#e7c08b', '#9d6f86'][i % 4]);
      cube(ONE, x, tall + 0.08, z, 1.9, 0.16, 1.75, '#efe6da');
      for (let y = 0.7; y < tall - 0.4; y += 0.62) for (const dx of [-0.5, 0, 0.5]) { const on = noise(i * 31 + y * 7 + dx) > 0.55; cube(ONE, x + dx, y, z + 0.8, 0.28, 0.34, 0.06, on ? '#ffdf9a' : '#4a5a7c', on ? 0.7 : 0); }
    }
    for (let x = -8; x < 9; x += 1.6) cube(ONE, x + 0.4, 0.01, -2, 0.8, 0.03, 0.12, '#ffd968');
    for (const x of [-2.6, 2.6]) { cube(ONE, x, 1.3, -0.9, 0.1, 2.6, 0.1, '#33313b'); cube(ONE, x, 2.65, -0.9, 0.34, 0.26, 0.34, '#ffe9b0', 0.8); }
  }
  if (place === 'sea') {
    for (let x = -9; x < 9; x++) for (let z = -13; z < -2; z++) cube(ONE, x + 0.5, -0.62 + Math.sin(t * 1.6 + x * 0.8 + z * 0.6) * 0.06, z + 0.5, 1, 0.9, 1, (x + z) & 1 ? '#2f94c4' : '#38a0cd', 0.06);
    for (const [x, z] of [[-2.8, -1.4], [3, -1.7]]) { for (let i = 0; i < 6; i++) cube(ONE, x + i * i * 0.025, 0.2 + i * 0.42, z, 0.24, 0.44, 0.24, i % 2 ? '#a8713f' : '#96622f'); for (let i = 0; i < 6; i++) { const m = turnY(move(ONE, x + 0.65, 2.6, z), i * Math.PI / 3 + Math.sin(t) * 0.04); cube(m, 0.45, 0.02, 0, 0.8, 0.1, 0.26, '#4aa853'); cube(m, 0.95, -0.16, 0, 0.4, 0.1, 0.22, '#3f9648'); } }
  }
  if (place === 'room') {
    for (let x = -6; x < 6; x++) for (let y = 0; y < 6; y++) cube(ONE, x + 0.5, y + 0.5, -2.7, 1, 1, 0.3, (x + y) & 1 ? '#f0d3ad' : '#eccda5');
    cube(ONE, 0, 0.14, -2.5, 12, 0.28, 0.12, '#fff4e2');
    cube(ONE, 1.1, 2.5, -2.52, 1.7, 1.7, 0.12, '#fff4e2'); cube(ONE, 1.1, 2.5, -2.45, 1.45, 1.45, 0.08, '#a8dcf6', 0.75); cube(ONE, 1.1, 2.5, -2.4, 0.09, 1.45, 0.1, '#fff4e2'); cube(ONE, 1.1, 2.5, -2.4, 1.45, 0.09, 0.1, '#fff4e2');
    cube(ONE, -1.25, 2, -2.3, 1.5, 0.1, 0.5, '#8a5230'); ['#d9573a', '#4f73c4', '#ffd968', '#3d9a70', '#d9573a'].forEach((c, i) => cube(ONE, -1.8 + i * 0.22, 2.05 + (0.44 + (i % 3) * 0.08) / 2, -2.3, 0.18, 0.44 + (i % 3) * 0.08, 0.34, c));
    cube(ONE, 0, 0.02, 0, 3.6, 0.05, 2.4, '#c9563f'); cube(ONE, 0, 0.03, 0, 3.2, 0.05, 2, '#dd6c50');
    cube(ONE, -2.4, 0.3, -1.9, 0.5, 0.6, 0.5, '#efe6da'); for (const [x, y, s] of [[0, 0.85, 0.6], [0.2, 1.15, 0.4], [-0.2, 1.2, 0.36]]) cube(ONE, -2.4 + x, y, -1.9, s, s * 0.8, s, '#4aa14f');
  }
  if (place === 'plain') for (let i = 0; i < 22; i++) { const a = i / 22 * Math.PI * 2; const r = 6 + noise(i) * 3; const k = 0.5 + noise(i + 9); cube(turnY(move(ONE, Math.cos(a) * r, 0.5 + noise(i + 3) * 4 + Math.sin(t + i) * 0.15, -4 + Math.sin(a) * 3), t * 0.3 + i), 0, 0, 0, k, k, k, ['#ffffff', '#ff7352', '#ffe0a0', '#5b7bd6'][i % 4]); }
}

function hero(p, x, y, k, face, t, mood) {
  const s = k * (p.child ? 0.78 : 1);
  const swing = mood === 'walk' ? Math.sin(t * 8) : 0;
  const jump = mood === 'cheer' ? Math.abs(Math.sin(t * 5)) * 0.22 : 0;
  const m = turnY(grow(move(ONE, x, jump * s, y), s), face);
  const breathe = Math.sin(t * 2.4) * 0.008;
  for (const side of [-1, 1]) {
    const leg = turnX(move(m, side * 0.15, 0.74, 0), side * swing * 0.7);
    cube(leg, 0, -0.29, 0, 0.27, 0.6, 0.28, '#3b4f80');
    cube(leg, 0, -0.65, 0.04, 0.29, 0.18, 0.38, '#f3eee9');
  }
  const body = move(m, 0, breathe, 0);
  cube(body, 0, 1.05, 0, 0.62, 0.66, 0.36, p.shirt);
  cube(body, 0, 0.75, 0, 0.64, 0.09, 0.38, '#33272c');
  cube(body, 0, 1.12, 0.185, 0.2, 0.2, 0.02, '#ffd968');
  // Turns of the arms: forwards, then sideways, then the elbow.
  const arms = {
    cheer: [[-2.7, 0.55 + Math.sin(t * 10) * 0.15, -0.2], [-2.7, -0.55 - Math.sin(t * 10) * 0.15, -0.2]],
    point: [[-0.1, -0.12, -0.3], [-1.5 + Math.sin(t * 4) * 0.05, 0.85, -0.1]],
    think: [[-0.7, 0.35, -1.1], [-0.95, -0.1, -1.75]],
    walk: [[swing * 0.8, -0.06, -0.35], [-swing * 0.8, 0.06, -0.35]],
  }[mood];
  for (const [i, [forward, out, elbow]] of arms.entries()) {
    const side = i ? 1 : -1;
    const arm = turnX(turnZ(move(body, side * 0.42, 1.3, 0), out), forward);
    cube(arm, 0, -0.13, 0, 0.23, 0.38, 0.25, p.shirt);
    const low = turnX(move(arm, 0, -0.32, 0), elbow);
    cube(low, 0, -0.13, 0, 0.21, 0.32, 0.22, p.skin);
  }
  const head = turnX(turnY(move(body, 0, 1.42, 0), Math.sin(t * 1.3) * 0.12 + (mood === 'point' ? 0.3 : 0)), mood === 'think' ? 0.1 : mood === 'cheer' ? -0.15 : 0);
  cube(head, 0, 0.3, 0, 0.62, 0.58, 0.58, p.skin);
  cube(head, 0, 0.6, -0.01, 0.68, 0.14, 0.64, p.hair);
  cube(head, 0, 0.36, -0.27, 0.68, 0.46, 0.14, p.hair);
  for (const side of [-1, 1]) cube(head, side * 0.32, 0.42, -0.06, 0.06, 0.26, 0.48, p.hair);
  cube(head, -0.1, 0.525, 0.29, 0.44, 0.06, 0.05, p.hair);
  if (p.long) { cube(head, 0, 0, -0.3, 0.68, 0.62, 0.14, p.hair); for (const side of [-1, 1]) cube(head, side * 0.33, 0.08, -0.1, 0.08, 0.56, 0.32, p.hair); }
  const shut = t % 3.1 > 2.95;
  for (const side of [-1, 1]) {
    cube(head, side * 0.145, 0.32, 0.292, 0.15, shut ? 0.03 : 0.15, 0.02, '#ffffff');
    if (!shut) cube(head, side * 0.145 + (mood === 'point' ? 0.03 : 0), mood === 'think' ? 0.35 : 0.315, 0.3, 0.075, 0.1, 0.02, '#2a1d22');
    cube(move(head, side * 0.15, mood === 'cheer' ? 0.455 : 0.44, 0), 0, 0, 0.297, 0.14, 0.026, 0.02, p.hair);
  }
  for (const side of [-1, 1]) cube(head, side * 0.24, 0.17, 0.291, 0.08, 0.06, 0.01, [0.93, 0.52, 0.42]);
  if (mood === 'cheer' || mood === 'walk') for (const side of [-1, 1]) cube(head, side * 0.105, 0.175, 0.293, 0.035, 0.035, 0.02, '#7c2b2f');
  cube(head, 0, 0.13, 0.295, 0.2, mood === 'cheer' ? 0.12 : 0.03 + Math.abs(Math.sin(t * 9)) * 0.08, 0.02, '#7c2b2f');
}

let machine = null;
function engine() {
  if (machine && !machine.gl.isContextLost()) return machine;
  const canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: true, preserveDrawingBuffer: true });
  if (!gl) throw new Error('Hindi kaya ng device na ito ang Cinematic block. Pumili ng ibang style.');
  const build = (vertex, fragment) => {
    const program = gl.createProgram();
    for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) { const s = gl.createShader(type); gl.shaderSource(s, source); gl.compileShader(s); gl.attachShader(program, s); }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(`Hindi nagsimula ang Cinematic block. ${gl.getProgramInfoLog(program) || ''}`);
    return { program, at: (name) => gl.getUniformLocation(program, name) };
  };
  const main = build(VERTEX, FRAGMENT);
  const depth = build(DEPTH, '#version 300 es\nprecision mediump float; void main(){}');
  const buffer = gl.createBuffer();
  gl.bindVertexArray(gl.createVertexArray());
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  for (let i = 0; i < 4; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 64, i * 16); gl.vertexAttribDivisor(i, 1); }
  const map = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, map);
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, SHADOW, SHADOW);
  for (const [k, v] of [[gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  const frame = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, map, 0);
  gl.drawBuffers([gl.NONE]);
  gl.enable(gl.DEPTH_TEST);
  gl.enable(gl.CULL_FACE);
  machine = { canvas, gl, main, depth, frame };
  return machine;
}

export function drawBlocks(ctx, w, h, t, part, plan) {
  const { canvas, gl, main, depth, frame } = engine();
  if (canvas.width !== w || canvas.height !== h) Object.assign(canvas, { width: w, height: h });
  const cast = castOf(plan, w, h, t, part);
  const { u, ground, wide } = cast;
  const place = PLACE[plan.place];
  const toX = (x) => (x - w / 2) / (235 * u);
  const toY = (y) => (ground - y) / (235 * u);
  cubes = [];
  world(plan.place, t);
  for (const { name, x, y, size, turn } of cast.things) {
    if (size <= 0) continue;
    const m = turnZ(turnY(grow(move(ONE, toX(x), Math.max(0.35, toY(y)), 0.15), size / (235 * u)), Math.sin(t * 0.9 + x) * 0.55), -turn);
    for (const [vx, vy, color] of voxelsOf(name)) cube(m, vx, vy, 0, 1 / 16, 1 / 16, 0.15, color, 0.12);
  }
  const { person } = cast;
  const face = person.mood === 'walk' ? 1.15 : person.mood === 'point' ? 0.25 : 0;
  hero(plan.person, toX(person.x), cast.hero ? 0.7 : 0, person.scale / u, face, t, person.mood);
  if (cast.finish) for (let i = 0; i < 60; i++) cube(turnZ(turnY(move(ONE, noise(i) * 5 - 2.5, 4.2 - (noise(i + 80) * 4.2 + t * (0.8 + noise(i + 5))) % 4.2, noise(i + 40) * 2.4 - 1.2), t * 3 + i), t * 2 + i), 0, 0, 0, 0.09, 0.09, 0.03, ['#ff7352', '#ffffff', '#5b7bd6', '#3fae7c', '#ffd968'][i % 5], 0.3);

  // A camera that travels slowly around the person.
  const go = ease(part);
  const near = { in: 1.1 - 0.16 * go, out: 0.94 + 0.16 * go, pan: 1 }[plan.camera];
  const angle = plan.camera === 'pan' ? (go - 0.5) * 0.62 : (go - 0.5) * 0.26 * (plan.camera === 'in' ? 1 : -1);
  const tall = wide ? 3.95 : 5.45; // how much of the world fits in the height, where the person stands
  const away = tall / (2 * Math.tan(0.36)) * near;
  const target = [0, wide ? 1.4 : 1.12, 0];
  const eye = [Math.sin(angle) * away, target[1] + 0.75, Math.cos(angle) * away];
  const look = mul(lens(0.72, w / h, 0.5, 60), view(eye, target));
  const toSun = unit(place.from);
  const sun = mul(flat(6.5, 1, 30), view(toSun.map((v, i) => v * 15 + [0, 1, -1.5][i]), [0, 1, -1.5]));
  const count = cubes.length / 16;
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(cubes), gl.DYNAMIC_DRAW);
  gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
  gl.viewport(0, 0, SHADOW, SHADOW);
  gl.clear(gl.DEPTH_BUFFER_BIT);
  gl.useProgram(depth.program);
  gl.uniformMatrix4fv(depth.at('sun'), false, sun);
  gl.drawArraysInstanced(gl.TRIANGLES, 0, 36, count);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.viewport(0, 0, w, h);
  gl.clearColor(0, 0, 0, 0);
  gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  gl.useProgram(main.program);
  gl.uniformMatrix4fv(main.at('eye'), false, look);
  gl.uniformMatrix4fv(main.at('sun'), false, sun);
  for (const [name, value] of [['toSun', toSun], ['sunColor', place.sun], ['skyColor', place.air], ['haze', rgb(place.sky[1])], ['eyeAt', eye]]) gl.uniform3fv(main.at(name), value);
  gl.uniform1f(main.at('grain'), 0.16);
  gl.drawArraysInstanced(gl.TRIANGLES, 0, 36, count);

  const sky = ctx.createLinearGradient(0, 0, 0, ground * 0.86);
  sky.addColorStop(0, place.sky[0]);
  sky.addColorStop(1, place.sky[1]);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);
  if (plan.place === 'night') for (let i = 0; i < 70; i++) { ctx.fillStyle = `rgba(255,255,255,${0.35 + 0.4 * Math.abs(Math.sin(t + i))})`; const r = (2 + (i % 3)) * u; ctx.fillRect(noise(i) * w, noise(i + 200) * ground * 0.7, r, r); }
  if (plan.place !== 'room' && plan.place !== 'plain') { ctx.fillStyle = plan.place === 'night' ? '#f4f0d8' : '#fff1c2'; const r = 84 * u; ctx.fillRect(w * 0.74 - r / 2 - angle * w * 0.5, ground * 0.2, r, r); }
  ctx.drawImage(canvas, 0, 0);
  // Light that floats in from the side of the sun, dust and dark corners.
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  const side = place.from[0] < 0 ? 0 : w;
  const beam = ctx.createRadialGradient(side, 0, 0, side, 0, Math.max(w, h) * 0.8);
  beam.addColorStop(0, plan.place === 'night' ? 'rgba(90,110,220,.3)' : 'rgba(255,196,120,.42)');
  beam.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = beam;
  ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 26; i++) { ctx.fillStyle = `rgba(255,230,180,${0.18 + 0.16 * Math.sin(t * 1.5 + i * 2)})`; const r = (2 + noise(i + 3) * 4) * u; ctx.fillRect(((noise(i) + t * 0.012) % 1) * w, ((noise(i + 70) - t * 0.01 + 1) % 1) * h * 0.85, r, r); }
  ctx.restore();
  const edge = ctx.createRadialGradient(w / 2, h * 0.48, Math.min(w, h) * 0.5, w / 2, h * 0.5, Math.max(w, h) * 0.74);
  edge.addColorStop(0, 'rgba(12,6,20,0)');
  edge.addColorStop(1, 'rgba(12,6,20,.42)');
  ctx.fillStyle = edge;
  ctx.fillRect(0, 0, w, h);
}
