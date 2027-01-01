// The body of Jarvis, one for every place where the assistant stands: the home page, the Nodes and the middle of the bot office. A robot of light with a face that looks and blinks, a mouth for the voice,
// a heart that turns and two hands for gestures. Shapes that move together are one shape for the graphics chip, so the whole body is some thirty of them.
import { join } from './hall-bots.js';

const { PI, sin, min, max, abs } = Math; const rnd = (n) => abs((sin(n * 127.1) * 43758.5453) % 1);
export const light = (T, o) => ({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, ...o });
// Tools for shapes of light: add(parent, shape, look, place, size), glow(colour, strength), arc(radius, thickness, length), bake(group): everything in it that does not move by itself becomes one shape for each look.
export function lightKit(T) {
  const kept = new Map(); const add = (parent, shape, look, [x, y, z] = [0, 0, 0], [a, b, c] = [1, 1, 1]) => { const m = new T.Mesh(shape, look); m.position.set(x, y, z); m.scale.set(a, b, c); parent.add(m); return m; };
  const glow = (color, opacity = 1) => { const key = `${color}${opacity}`; if (!kept.has(key)) kept.set(key, new T.MeshBasicMaterial(light(T, { color, opacity, side: T.DoubleSide, toneMapped: false }))); return kept.get(key); };
  const arc = (r, tube, long = 2 * PI, sides = 72) => new T.TorusGeometry(r, tube, 8, sides, long);
  function bake(group, alive = []) {
    const sets = new Map(); const gone = []; const walk = (o, matrix) => { for (const c of o.children) { if (alive.includes(c)) continue; c.updateMatrix(); const m = matrix.clone().multiply(c.matrix); if (c.isMesh) { const g = (c.geometry.index ? c.geometry.toNonIndexed() : c.geometry.clone()).applyMatrix4(m); if (!sets.has(c.material)) sets.set(c.material, []); sets.get(c.material).push(g); } walk(c, m); if (o === group) gone.push(c); } };
    walk(group, new T.Matrix4()); for (const c of gone) group.remove(c); for (const [look, list] of sets) { const m = new T.Mesh(join(T, list), look); m.frustumCulled = false; group.add(m); list.forEach((g) => g.dispose()); } return group;
  }
  return { add, glow, arc, bake };
}

// low and size: where its middle hangs in the room and how large it is; bright: how strong its light is in a lit room. clock: { value: seconds }, shared with the light of the place. calm(): no growing.
export function createBody(T, { clock, low = 0, size = 1, bright = 1, calm = () => false }) {
  const { add, glow, arc, bake } = lightKit(T);
  // The skin of a hologram: dark inside, light where it turns away from the eye, with fine lines that run upward; it fades out towards the bottom.
  const skin = (tone, { rim = 1, body = 0.8, fade = -9, base = 0.1 } = {}) => new T.ShaderMaterial({ transparent: true, uniforms: { t: clock, low: { value: low }, size: { value: size }, tone: { value: new T.Color(tone) }, rim: { value: rim }, body: { value: body }, fade: { value: fade }, base: { value: base } },
    vertexShader: 'varying vec3 n; varying vec3 p; varying float y; uniform float low; uniform float size; void main() { n = normalize(normalMatrix * normal); vec4 w = modelMatrix * vec4(position, 1.); y = (w.y - low) / size; vec4 v = viewMatrix * w; p = v.xyz; gl_Position = projectionMatrix * v; }',
    fragmentShader: `uniform float t; uniform vec3 tone; uniform float rim; uniform float body; uniform float fade; uniform float base; varying vec3 n; varying vec3 p; varying float y; void main() { float f = pow(1. - abs(dot(normalize(n), normalize(-p))), 2.); float top = max(0., n.y) * .22; float line = .84 + .16 * sin(y * 95. - t * 3.); float scan = smoothstep(.06, 0., abs(fract(y * .25 - t * .12) - .5)); vec3 c = tone * (base + top + f * 1.25 * rim + scan * .3) * line * ${bright.toFixed(2)}; float a = min(1., body + f) * smoothstep(fade, fade + .75, y); if (a < .1) discard; gl_FragColor = vec4(c, a); }` });
  const body = new T.Group(); const head = new T.Group(); head.position.y = 0.72; body.add(head); const ball = new T.SphereGeometry(1, 40, 28);
  const shell = skin('#39cfff'); const fading = skin('#2fb6ee', { fade: -1.3 }); const pale = skin('#bdf0ff', { rim: 0.8 }); const glove = skin('#4fd2ff', { rim: 0.9, body: 0.95, base: 0.38 });
  add(head, ball, shell, [0, 0, 0], [0.86, 0.8, 0.8]); add(head, ball, skin('#1a8fce', { rim: 0.85, body: 1 }), [0, -0.02, 0.2], [0.7, 0.52, 0.66]); // the helmet and its dark glass
  for (const side of [-1, 1]) { const ear = new T.Group(); ear.position.set(side * 0.86, -0.02, 0); ear.rotation.y = (side * PI) / 2; head.add(ear); add(ear, new T.CylinderGeometry(0.25, 0.3, 0.16, 28), shell).rotation.x = PI / 2; add(ear, arc(0.17, 0.022), glow('#8fe6ff'), [0, 0, 0.1]); add(head, new T.CylinderGeometry(0.014, 0.022, 0.42, 8), pale, [side * 0.9, 0.36, -0.04]).rotation.z = -side * 0.16; add(head, ball, glow('#ffc45a'), [side * 0.932, 0.58, -0.04], [0.034, 0.034, 0.034]); }
  const halo = add(head, arc(1.16, 0.011, PI * 1.5), glow('#39cfff', 0.75)); halo.rotation.x = PI / 2.25; const halo2 = add(head, arc(1.27, 0.007, PI * 0.9), glow('#ffc45a', 0.8)); halo2.rotation.x = PI / 2.25;
  const face = new T.Group(); face.position.z = 0.86; head.add(face); const eyeShape = new T.CapsuleGeometry(0.062, 0.1, 6, 16); const eyes = [-0.24, 0.24].map((x) => add(face, eyeShape, new T.MeshBasicMaterial({ color: '#d6f8ff' }), [x, 0.05, -0.02], [1, 1, 0.35])); const eyeGlow = [-0.24, 0.24].map((x) => add(face, new T.CircleGeometry(0.17, 28), new T.ShaderMaterial(light(T, { uniforms: {}, vertexShader: 'varying vec2 u; void main() { u = uv - .5; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec2 u; void main() { float d = max(0., 1. - length(u) * 2.); gl_FragColor = vec4(.2, .8, 1., d * d * .8); }' })), [x, 0.05, 0.01]));
  const mouth = Array.from({ length: 9 }, (_, i) => add(face, new T.PlaneGeometry(0.018, 0.13), glow('#7fe6ff', 0.95), [(i - 4) * 0.034, -0.2, -0.06 - abs(i - 4) * 0.008]));
  add(body, new T.CylinderGeometry(0.24, 0.33, 0.34, 28), fading, [0, -0.16, -0.05]); add(body, arc(0.3, 0.02), glow('#39cfff', 0.8), [0, -0.19, -0.05]).rotation.x = PI / 2;
  add(body, ball, fading, [0, -0.98, -0.06], [0.84, 0.74, 0.5]); for (const side of [-1, 1]) { add(body, ball, fading, [side * 0.96, -0.68, -0.08], [0.33, 0.33, 0.33]); add(body, new T.CapsuleGeometry(0.17, 0.5, 6, 18), fading, [side * 1.06, -1.16, -0.02]); add(body, arc(0.34, 0.012, PI), glow('#8fe6ff', 0.7), [side * 0.96, -0.68, -0.08]).rotation.y = PI / 2; }
  // Two hands that float beside the body, as on our robots: each has a place for every gesture and goes there softly.
  const hands = [-1, 1].map((side) => { const g = new T.Group(); add(g, ball, glove, [0, 0, 0], [0.17, 0.2, 0.13]); for (let i = 0; i < 3; i++) add(g, new T.CapsuleGeometry(0.048, 0.11, 5, 12), glove, [(i - 1) * 0.105, 0.235 - abs(i - 1) * 0.025, 0]).rotation.z = -(i - 1) * 0.13; add(g, new T.CapsuleGeometry(0.048, 0.08, 5, 12), glove, [-side * 0.19, 0.06, 0.03]).rotation.z = side * 0.95; const cuff = add(g, arc(0.125, 0.022), glow('#39cfff', 0.9), [0, -0.21, 0]); cuff.rotation.x = PI / 2; g.position.set(side * 1.2, -1.1, 0.35); body.add(g); return g; });
  const chest = new T.Group(); chest.position.set(0, -0.72, 0.47); chest.rotation.x = -0.28; body.add(chest); add(chest, new T.CircleGeometry(0.1, 32), glow('#e6fbff')); add(chest, arc(0.15, 0.016), glow('#8fe6ff')); const chestRing = new T.Group(); chest.add(chestRing); for (let i = 0; i < 8; i++) add(chestRing, arc(0.21, 0.02, 0.5, 8), glow('#39cfff')).rotation.z = (i * PI) / 4;
  bake(head, [halo, halo2, face]); hands.forEach((h) => bake(h)); bake(chestRing); bake(chest, [chestRing]); bake(body, [head, chest, ...hands]); body.position.y = low;

  let gesture = ''; let since = -9; let born = -1; let blink = 2.4; const LONG = { wave: 2.2, nod: 0.9, no: 1, cheer: 2.4, think: 2.2 }; const rest = [[1.2, -1.02, 0.3, 0], [1.2, -1.02, 0.3, 0]]; // how far out, how high, how near, how turned
  // mode: idle, work, hear, think or bad; eye: where it looks, each way from -1 to 1; loud: the voice, 0 to 1; busy: how fast the heart turns; shown: it points at a screen on its left hand.
  function step(t, dt, { mode = 'idle', eye, loud = 0, busy = 0, shown = false }) {
    body.position.y = sin(t * 1.15) * 0.06 * size + low; body.rotation.y = eye.x * 0.16; head.rotation.set(-eye.y * 0.22 + (mode === 'hear' ? 0.05 : 0), eye.x * 0.3, sin(t * 0.6) * 0.03 + (mode === 'hear' ? 0.11 : 0)); halo.rotation.z = t * 0.5; halo2.rotation.z = -t * 0.8;
    if (t > blink + 0.17) blink = t + 2 + rnd(t) * 3.4; const shut = t > blink ? max(0.08, abs((t - blink) / 0.085 - 1)) : 1; const big = mode === 'hear' ? 1.16 : mode === 'bad' ? 0.72 : 1; eyes.forEach((e, i) => { const x = (i ? 0.24 : -0.24) + eye.x * 0.08; const y = 0.05 + eye.y * 0.06; e.position.set(x, y, -0.02 - abs(eye.x) * 0.02); e.scale.y = shut * big; eyeGlow[i].position.set(x, y, 0.01); eyeGlow[i].scale.y = max(0.3, shut); });
    mouth.forEach((m, i) => { const at = 1 - abs(i - 4) / 5.5; m.scale.y = 0.14 + at * (loud * 2.3 * (0.6 + 0.4 * sin(t * 17 + i * 2.1)) + (mode === 'work' ? 0.2 + 0.16 * sin(t * 6 - i * 0.9) : 0.04)); });
    const g = t - since; const doing = g < (LONG[gesture] || 0) ? gesture : ''; const places = rest.map((r) => [...r]); places.forEach((p, i) => { p[1] += sin(t * 1.15 + 0.7 + i * 0.5) * 0.05; });
    if (shown) { places[1] = [1.02, -0.2 + sin(t * 1.7) * 0.08, 0.75, -0.75]; places[0] = [1.12, -0.72 + sin(t * 2.1) * 0.05, 0.6, 0.25]; } else if (mode === 'work') { places[0] = [0.72, -0.52 + sin(t * 5) * 0.07, 0.85, -0.2]; places[1] = [0.72, -0.52 - sin(t * 5) * 0.07, 0.85, -0.2]; } else if (mode === 'hear') places[1] = [1.18, 0.62, 0.35, 0.25]; else if (mode === 'think') { places[0] = [0.26, -0.14 + sin(t * 2.6) * 0.03, 1.02, -0.5]; places[1] = [1.15, -0.1 + sin(t * 2) * 0.1, 0.5, -0.3]; }
    if (doing === 'wave') places[1] = [1.3, 0.25, 0.5, sin(t * 9) * 0.45 - 0.1]; else if (doing === 'cheer') { places[0] = [1.15, 0.5 + sin(t * 8) * 0.07, 0.45, -0.25]; places[1] = [1.15, 0.5 + sin(t * 8) * 0.07, 0.45, -0.25]; } else if (doing === 'think') places[0] = [0.3, -0.12, 1.02, -0.5];
    hands.forEach((h, i) => { const side = i ? 1 : -1; const [x, y, z, turn] = places[i]; const k = min(1, dt * 7); h.position.x += (side * x - h.position.x) * k; h.position.y += (y - h.position.y) * k; h.position.z += (z - h.position.z) * k; h.rotation.z += (-side * turn - h.rotation.z) * min(1, dt * 11); });
    if (doing === 'nod') head.rotation.x += sin(g * 7) * 0.16; if (doing === 'no') head.rotation.y += sin(g * 13) * 0.24; if (doing === 'think') head.rotation.z += 0.12;
    if (born < 0) born = t; const grown = calm() ? 1 : 1 - (1 - min(1, (t - born) / 1.3)) ** 3; body.scale.setScalar(max(0.02, grown) * size);
    chestRing.rotation.z = t * (0.5 + busy * 1.6);
    return grown;
  }
  return { group: body, step, act(name) { gesture = name; since = clock.value; }, quiet: () => clock.value > since + 14, born: () => born };
}
