// Animals of the 3D block worlds, all from boxes: one plan for everything on two or four legs, one for fish. They walk, run and peck.
import { Kit, T, chance, isPixel } from './bloke-kit.js';

const { sin, abs } = Math;
// long, high, wide: the body; leg: its length; neck: how long; coat, face, foot: colours; and what else the animal has
const KINDS = {
  chicken: { long: 0.9, high: 0.7, wide: 0.6, leg: 0.36, neck: 0.3, head: 0.36, two: true, coat: '#c4602a', face: '#e08a3c', foot: '#ffb92e', beak: '#ffc93b', comb: true, wings: '#8a3f1e', tail: 'up' },
  duck: { long: 1, high: 0.6, wide: 0.7, leg: 0.24, neck: 0.4, head: 0.4, two: true, coat: '#f4f1e8', face: '#f4f1e8', foot: '#ff9a2e', beak: '#ff9a2e', wings: '#dcd8cc', tail: 'up' },
  bird: { long: 0.8, high: 0.5, wide: 0.5, leg: 0.24, neck: 0.1, head: 0.42, two: true, coat: '#3f8fe0', face: '#6fb4f4', foot: '#4a3f5a', beak: '#ffc93b', wings: '#2a68b4', tail: 'back' },
  emu: { long: 1.7, high: 1.2, wide: 1.2, leg: 1.2, neck: 1.3, head: 0.5, two: true, coat: '#8a5c34', face: '#a8cbe4', foot: '#6f6a74', beak: '#5a4636', tail: 'back', shaggy: true },
  dog: { long: 1.3, high: 0.6, wide: 0.56, leg: 0.6, neck: 0.2, head: 0.6, coat: '#c98d4f', face: '#dca868', foot: '#a5703a', snout: '#f1dcc0', ears: 'down', tail: 'up' },
  cat: { long: 1.1, high: 0.5, wide: 0.46, leg: 0.46, neck: 0.14, head: 0.54, coat: '#f0983c', face: '#f0983c', foot: '#fff', snout: '#fff', ears: 'up', tail: 'up' },
  cow: { long: 2.2, high: 1.2, wide: 1.1, leg: 0.9, neck: 0.2, head: 0.9, coat: '#f2eee6', face: '#4a3a36', foot: '#4a3a36', snout: '#f0b8a8', horns: '#e6dcc4', spots: '#4a3a36', tail: 'back' },
  carabao: { long: 2.4, high: 1.3, wide: 1.2, leg: 0.9, neck: 0.24, head: 0.9, coat: '#5a5a6c', face: '#4c4c5e', foot: '#3a3a48', snout: '#7a7a8c', horns: '#2c2a36', wideHorns: true, tail: 'back' },
  pig: { long: 1.6, high: 0.9, wide: 0.9, leg: 0.5, neck: 0.05, head: 0.8, coat: '#f4a8a8', face: '#f4a8a8', foot: '#d47c84', snout: '#e07c88', ears: 'up', tail: 'up' },
  goat: { long: 1.4, high: 0.8, wide: 0.7, leg: 0.8, neck: 0.4, head: 0.6, coat: '#f2eee6', face: '#f2eee6', foot: '#6a5a50', snout: '#e0d4c4', horns: '#8a7a66', ears: 'down', tail: 'up' },
  horse: { long: 2.2, high: 1.1, wide: 0.9, leg: 1.4, neck: 0.8, head: 0.7, coat: '#8a4f2a', face: '#8a4f2a', foot: '#3a2a26', snout: '#6a3a22', ears: 'up', mane: '#2c1f1c', tail: 'back' },
  mouse: { long: 0.7, high: 0.4, wide: 0.4, leg: 0.16, neck: 0, head: 0.4, coat: '#8f8a9a', face: '#8f8a9a', foot: '#e8a8a8', snout: '#e8a8a8', ears: 'up', tail: 'back' },
  lion: { long: 2, high: 1, wide: 0.9, leg: 0.9, neck: 0.16, head: 0.9, coat: '#e0a040', face: '#ecb45c', foot: '#c48830', snout: '#fbe4b8', ruff: '#8a4a1e', tail: 'back' },
  monkey: { long: 0.9, high: 0.8, wide: 0.7, leg: 0.6, neck: 0.06, head: 0.8, coat: '#7a4a2c', face: '#e8b88a', foot: '#5a341e', snout: '#e8b88a', ears: 'up', tail: 'up' },
  rabbit: { long: 0.9, high: 0.6, wide: 0.52, leg: 0.34, neck: 0.1, head: 0.56, coat: '#f1ece4', face: '#f8f4ee', foot: '#e2d8cc', snout: '#ffffff', ears: 'long', tail: 'back' },
  crocodile: { long: 2.3, high: 0.5, wide: 0.9, leg: 0.28, neck: 0, head: 0.62, coat: '#4f8a46', face: '#5a9a50', foot: '#3f7038', snout: '#6bab5f', jaw: true, tail: 'long' },
  bear: { long: 1.8, high: 1.2, wide: 1.1, leg: 0.6, neck: 0.1, head: 0.9, coat: '#7a4a2c', face: '#8a5634', foot: '#5a341e', snout: '#d8b088', ears: 'up', tail: 'up' },
  turtle: { long: 1.3, high: 0.34, wide: 0.9, leg: 0.24, neck: 0.1, head: 0.46, coat: '#7fae5a', face: '#8fc067', foot: '#6b9a4a', shell: '#5f7a34', tail: 'back' },
  snake: { snake: true, coat: '#4fae4a', belly: '#d8e88a' },
  fish: { fish: true, coat: '#3fa4e8', belly: '#d8f0ff' }, 
};
export { beastIn } from './beast-words.js';

export function beast(kind, seed = 0) {
  const b = KINDS[kind];
  const root = new T.Group();
  if (b.fish && !isPixel()) { // round, with fins and a tail that beats
    const k = new Kit(); k.ball(0, 0.62, 0, 0.5, b.coat, { scale: [1.45, 0.92, 0.62] }).ball(0.1, 0.48, 0, 0.42, b.belly, { scale: [1.4, 0.72, 0.64], ink: false }).ball(0.72, 0.56, 0, 0.1, '#f2a0a0', { scale: [0.6, 0.7, 1.5] }).ball(-0.05, 1.1, 0, 0.26, '#f4b53a', { scale: [1.3, 0.8, 0.22] }); for (const s of [-1, 1]) { k.ball(0.44, 0.74, s * 0.25, 0.13, '#ffffff', { scale: [1, 1, 0.5], ink: false }).ball(0.48, 0.74, s * 0.3, 0.075, '#191531', { scale: [1, 1, 0.5], ink: false }).ball(0.51, 0.78, s * 0.335, 0.025, '#ffffff', { ink: false }).ball(0.08, 0.5, s * 0.34, 0.2, '#f4b53a', { scale: [1.1, 0.7, 0.3] }); for (let i = 0; i < 3; i++) k.ball(-0.12 - i * 0.2, 0.68, s * (0.31 - i * 0.035), 0.05, '#8fd0ff', { scale: [1, 1.5, 0.4], ink: false }); }
    const body = k.done(); const f = new Kit(); f.ball(-0.24, 0.2, 0, 0.24, '#f4b53a', { scale: [1, 1.1, 0.24] }).ball(-0.24, -0.2, 0, 0.24, '#f4b53a', { scale: [1, 1.1, 0.24] }); const tail = f.done(); tail.position.set(-0.64, 0.62, 0); root.add(body, tail);
    root.userData.move = (t, speed = 0) => { tail.rotation.y = sin(t * (7 + speed * 6) + seed) * 0.6; body.rotation.y = sin(t * (7 + speed * 6) + seed + 1) * 0.08; root.rotation.x = sin(t * 3 + seed) * 0.06; }; root.userData.size = 1.9; root.userData.face = 0.9; return root;
  }
  if (b.fish) {
    const k = new Kit(); k.box(0, 0.2, 0, 1.3, 0.8, 0.4, b.coat, '', { round: 0.1 }).box(0, 0.16, 0, 1, 0.24, 0.42, b.belly).box(-0.2, 0.98, 0, 0.5, 0.24, 0.1, b.coat).box(0.7, 0.4, 0, 0.24, 0.4, 0.34, b.coat);
    for (const s of [-1, 1]) k.box(0.44, 0.64, s * 0.2, 0.2, 0.2, 0.06, '#fff').box(0.48, 0.66, s * 0.22, 0.1, 0.12, 0.06, '#191531', '', { ink: false });
    const body = k.done(); const f = new Kit(); f.box(-0.3, -0.45, 0, 0.44, 0.9, 0.12, b.coat); const tail = f.done(); tail.position.set(-0.6, 0.6, 0); root.add(body, tail);
    root.userData.move = (t) => { tail.rotation.y = sin(t * 9 + seed) * 0.6; root.rotation.x = sin(t * 5 + seed) * 0.1; };
    root.userData.size = 2; return root;
  }
  if (b.snake) { // rings that go in waves, and a head that is held up
    const rings = Array.from({ length: 13 }, (_, i) => { const k = new Kit(); const r = 0.2 - Math.max(0, i - 7) * 0.024; k.ball(0, 0, 0, r, i % 3 === 1 ? b.belly : b.coat); const g = k.done(); root.add(g); return [g, r, i]; });
    const h = new Kit(); h.ball(0.12, 0, 0, 0.27, b.coat, { scale: [1.25, 0.8, 1] }); for (const s of [-1, 1]) h.ball(0.24, 0.12, s * 0.15, 0.075, '#ffffff', { ink: false }).ball(0.3, 0.13, s * 0.17, 0.04, '#191531', { ink: false }); const top = h.done(); const f = new Kit(); f.box(0.12, -0.015, 0, 0.24, 0.03, 0.04, '#e0302a', '', { ink: false }).box(0.27, -0.015, 0.04, 0.1, 0.03, 0.03, '#e0302a', '', { ink: false }).box(0.27, -0.015, -0.04, 0.1, 0.03, 0.03, '#e0302a', '', { ink: false }); const tongue = f.done(); tongue.position.set(0.4, -0.04, 0); top.add(tongue); root.add(top);
    root.userData.move = (t, speed = 0) => { const beat = t * (2.2 + speed * 7) + seed; for (const [g, r, i] of rings) { const up = i < 4 ? (4 - i) * 0.24 * (1 - speed * 0.55) : 0; g.position.set(0.95 - i * 0.24 + (i < 4 ? (4 - i) * -0.06 : 0), r + up, sin(beat - i * 0.75) * 0.26 * (i < 3 ? 0.35 : 1)); } top.position.set(1.0, rings[0][0].position.y + 0.24, rings[0][0].position.z); top.rotation.set(0, sin(t * 1.3 + seed) * 0.3, sin(t * 2.1) * 0.06); tongue.scale.x = sin(t * 5.3 + seed) > 0.55 ? 1 : 0.05; };
    root.userData.parts = { top, legs: [], body: null }; root.userData.size = 2.4; root.userData.face = 1.35; return root;
  }
  if (!isPixel()) return softBeast(b, root, seed);
  const { long, high, wide, leg, neck, head } = b;
  // the front is at +x
  const k = new Kit();
  if (b.shaggy && k.pixel) k.cubes(0, leg - 0.1, 0, 0.17, [10, 8, 7], (i, j, l) => ((i - 4.5) / 5) ** 2 + ((j - 3.5) / 4) ** 2 + ((l - 3) / 3.6) ** 2 < 1.05, b.coat, 'leaf'); else k.box(0, leg, 0, long, high, wide, b.coat, '', { round: 0.08 });
  if (b.shell) k.ball(0, leg + high * 0.7, 0, 0.62, b.shell, { scale: [1.2, 0.78, 0.94] }).box(0, leg + high * 0.42, 0, long * 1.02, 0.14, wide * 1.24, '#8a9a4a', '', { round: 0.05 }); if (b.jaw) for (let i = 0; i < 6; i++) k.box(-long * 0.4 + i * long * 0.16, leg + high, 0, 0.16, 0.14, 0.2, b.foot, '', { ink: false }); if (b.tail === 'long') k.box(-long * 0.72, leg + 0.06, 0, long * 0.5, high * 0.6, wide * 0.4, b.coat).box(-long * 1.05, leg + 0.06, 0, long * 0.3, high * 0.36, wide * 0.22, b.coat);
  if (b.wings) for (const s of [-1, 1]) k.box(-0.05, leg + high * 0.25, s * (wide / 2 + 0.04), long * 0.6, high * 0.5, 0.1, b.wings);
  if (b.spots) k.box(long * 0.1, leg + high * 0.4, 0, long * 0.34, high * 0.62, wide + 0.03, b.spots, '', { ink: false }).box(-long * 0.36, leg + high * 0.2, 0, long * 0.2, high * 0.5, wide + 0.03, b.spots, '', { ink: false });
  if (b.tail === 'up') k.box(-long / 2 - 0.05, leg + high * 0.7, 0, 0.18, high * 0.7, 0.18, b.wings || b.coat); else if (b.tail !== 'long') k.box(-long / 2 - 0.1, leg + high * 0.3, 0, 0.3, high * 0.6, 0.2, b.mane || b.coat);
  const body = k.done(); root.add(body);
  const h = new Kit();
  if (neck) h.box(0, -0.1, 0, head * 0.62, neck + 0.2, head * 0.62, b.two && b.shaggy ? b.face : b.coat);
  if (b.shaggy) h.box(0, neck * 0.3, 0, head * 0.64, neck * 0.16, head * 0.64, b.coat, '', { ink: false });
  h.box(head * 0.2, neck, 0, head, head * 0.9, head * 0.9, b.face, '', { round: 0.05 });
  if (b.ruff) h.box(-head * 0.1, neck - head * 0.25, 0, head * 0.5, head * 1.5, head * 1.5, b.ruff);
  if (b.beak) h.box(head * 0.85, neck + head * 0.24, 0, head * 0.5, head * 0.3, head * 0.46, b.beak);
  if (b.snout) h.box(head * 0.8, neck + head * 0.06, 0, head * 0.36, head * 0.42, head * 0.6, b.snout);
  if (b.snout) h.box(head * 0.98, neck + head * 0.32, 0, head * 0.06, head * 0.14, head * 0.24, '#3a2430', '', { ink: false });
  if (b.jaw) h.box(head * 1.25, neck + head * 0.06, 0, head * 1.3, head * 0.3, head * 0.66, b.snout).box(head * 1.25, neck + head * 0.03, 0, head * 1.26, head * 0.05, head * 0.7, '#ffffff', '', { ink: false });
  if (b.comb) h.box(head * 0.2, neck + head * 0.9, 0, head * 0.7, head * 0.3, head * 0.2, '#e0302a').box(head * 0.8, neck - head * 0.1, 0, head * 0.2, head * 0.34, head * 0.24, '#e0302a');
  if (b.shaggy) h.box(head * 0.1, neck + head * 0.8, 0, head * 0.9, head * 0.2, head * 0.96, b.beak);
  if (b.mane) h.box(-head * 0.38, neck * 0.1, 0, head * 0.2, neck + head * 0.7, head * 0.3, b.mane);
  for (const s of [-1, 1]) {
    h.box(head * 0.36, neck + head * 0.44, s * head * 0.44, head * 0.26, head * 0.26, head * 0.06, '#ffffff', '', { ink: false }).box(head * 0.42, neck + head * 0.46, s * head * 0.46, head * 0.13, head * 0.2, head * 0.06, '#191531', '', { ink: false });
    if (b.ears === 'up') h.box(0, neck + head * 0.86, s * head * 0.3, head * 0.18, head * 0.3, head * 0.24, b.coat); if (b.ears === 'long') h.box(-head * 0.05, neck + head * 0.84, s * head * 0.24, head * 0.2, head * 0.95, head * 0.24, b.coat).box(head * 0.06, neck + head * 0.92, s * head * 0.24, head * 0.04, head * 0.7, head * 0.13, '#f2b8c0', '', { ink: false }); if (b.ears === 'down') h.box(0, neck + head * 0.3, s * head * 0.52, head * 0.24, head * 0.5, head * 0.12, b.foot);
    if (b.horns) h.box(0, neck + head * 0.8, s * head * (b.wideHorns ? 0.8 : 0.36), head * 0.16, head * (b.wideHorns ? 0.18 : 0.4), head * (b.wideHorns ? 0.9 : 0.16), b.horns); if (b.wideHorns) h.box(-head * 0.1, neck + head * 0.9, s * head * 1.2, head * 0.16, head * 0.4, head * 0.16, b.horns);
  }
  const top = h.done(); top.position.set(long / 2 - head * 0.2, leg + high * (neck ? 0.72 : 0.2), 0); root.add(top);
  const legs = [];
  for (const x of b.two ? [0] : [-1, 1]) for (const s of [-1, 1]) { const l = new Kit(); const w = b.two ? 0.16 : wide * 0.32; l.box(0, -leg, 0, w, leg + 0.1, w, b.foot); if (b.two) l.box(0.1, -leg, 0, 0.3, 0.08, 0.26, b.foot); const g = l.done(); g.position.set(x * (long / 2 - wide * 0.2), leg, s * wide * 0.28); root.add(g); legs.push(g); }
  // speed: 0 stands and eats, 1 runs
  root.userData.move = (t, speed = 0) => {
    const beat = t * (7 + speed * 7) + seed * 1.7;
    legs.forEach((g, i) => { g.rotation.z = speed ? sin(beat + (i % 2 ? Math.PI : 0) + (i > 1 ? 1.2 : 0)) * 0.75 : 0; });
    const eats = !speed && sin(t * 0.8 + seed * 2.3) > 0.45;
    top.rotation.z = eats ? -0.7 - abs(sin(t * 7)) * 0.2 : sin(t * 1.9 + seed) * 0.08; top.rotation.y = eats ? 0 : sin(t * 1.1 + seed) * 0.35;
    body.position.y = speed ? abs(sin(beat)) * 0.08 : 0; top.position.y = leg + high * (neck ? 0.72 : 0.2) + body.position.y;
  };
  // Asleep: it lies on its legs with the head low, and breathes.
  root.userData.sleep = (t) => { root.userData.move(0, 0); const b = sin(t * 1.6); root.position.y = -leg * 0.86; body.scale.y = 1 + b * 0.025; top.position.y = leg + high * 0.1; top.position.x = long / 2 + head * 0.1; top.rotation.set(0, 0.25, -0.12 + b * 0.015); };
  root.userData.parts = { body, top, legs }; root.userData.face = leg + high * (neck ? 0.72 : 0.2) + neck + head * 0.45;
  root.userData.size = Math.max(long + head, leg + high + neck + head);
  return root;
}
// The same animals in round shapes, for every look but the cubes: a full body, a large head with eyes that shine, soft paws. The same measures, parts and movements.
function softBeast(b, root, seed) {
  const { long, high, wide, leg, neck } = b; const head = b.head * (b.two || b.jaw ? 1.1 : 1.28); const r = high / 2; const up = leg + high * 0.5; const k = new Kit(); const dark = '#191531';
  k.ball(long * 0.2, up + high * 0.03, 0, r * 1.06, b.coat, { scale: [Math.max(1, (long * 0.62) / high), 1, (wide / high) * 1.02] }).ball(-long * 0.2, up, 0, r, b.coat, { scale: [Math.max(1, (long * 0.62) / high), 0.98, wide / high] });
  if (b.belly || b.snout) k.ball(long * 0.04, up - high * 0.16, 0, r * 0.86, b.belly || b.snout, { scale: [Math.max(1, (long * 0.7) / high), 0.8, (wide / high) * 0.86], ink: false });
  if (b.wings) for (const s of [-1, 1]) k.ball(-0.06, up + high * 0.04, s * wide * 0.47, r * 0.72, b.wings, { scale: [1.35, 0.9, 0.3] });
  if (b.spots) for (const [x, y, z, q] of [[0.28, 0.2, 1, 0.5], [-0.3, 0.05, 1, 0.42], [0.1, 0.16, -1, 0.5], [-0.34, 0.2, -1, 0.44]]) k.ball(long * x, up + high * y, z * wide * 0.33, r * q, b.spots, { scale: [1.1, 0.9, 0.62], ink: false });
  if (b.shell) k.ball(0, leg + high * 0.7, 0, 0.66, b.shell, { scale: [1.2, 0.78, 0.98] }).drum(0, leg + high * 0.42, 0, 0.74, 0.74, 0.12, '#a8b85a', { sides: 24 }); if (b.jaw) for (let i = 0; i < 6; i++) k.ball(-long * 0.4 + i * long * 0.16, leg + high * 0.98, 0, 0.11, b.foot, { ink: false });
  if (b.tail === 'long') for (let i = 0; i < 5; i++) k.ball(-long * (0.5 + i * 0.13), up - high * 0.14 - i * 0.012, 0, high * (0.42 - i * 0.065), b.coat, { scale: [1.5, 0.9, 1] }); else if (b.wings) for (let i = -1; i < 2; i++) k.ball(-long * 0.55, up + high * 0.3, i * 0.08, r * 0.5, b.wings, { scale: [0.9, b.tail === 'up' ? 1.4 : 0.6, 0.4] }); else if (b.tail === 'up') for (let i = 0; i < 4; i++) k.ball(-long * 0.48 - 0.04 - i * 0.05, up + high * 0.26 + i * high * 0.19, 0, 0.085 - i * 0.008, i === 3 && b.snout ? b.snout : b.coat); else for (let i = 0; i < 4; i++) k.ball(-long * 0.5 - 0.05 - i * 0.045, up + high * 0.2 - i * high * 0.2, 0, i === 3 ? 0.1 : 0.06, i === 3 ? b.mane || b.ruff || b.foot : b.mane || b.coat);
  const body = k.done(); root.add(body);
  const h = new Kit(); const y = neck + head * 0.45; const x = head * 0.2; if (neck) for (let i = 0; i < 4; i++) h.ball(x * (i / 4), (neck * i) / 4, 0, head * 0.34, b.two && b.shaggy ? b.face : b.coat, { ink: i === 0 });
  if (b.ruff) h.ball(-head * 0.12, y, 0, head * 0.72, b.ruff, { scale: [0.6, 1, 1] }); h.ball(x, y, 0, head * 0.5, b.face, { scale: [1, 0.96, 1] });
  if (b.beak) h.ball(x + head * 0.5, y - head * 0.06, 0, head * 0.2, b.beak, { scale: [1.5, 0.75, 0.95] }); if (b.jaw) h.ball(x + head * 0.85, y - head * 0.1, 0, head * 0.36, b.snout, { scale: [2.2, 0.52, 0.95] }).box(x + head * 0.85, y - head * 0.16, 0, head * 1.35, head * 0.06, head * 0.62, '#ffffff', '', { ink: false }); else if (b.snout) h.ball(x + head * 0.4, y - head * 0.13, 0, head * 0.25, b.snout, { scale: [1.15, 0.85, 1.15] }).ball(x + head * 0.66, y - head * 0.02, 0, head * 0.085, '#3a2430', { scale: [0.8, 0.8, 1.3], ink: false });
  if (b.comb) for (let i = -1; i < 2; i++) h.ball(x + i * head * 0.2, y + head * (0.52 - Math.abs(i) * 0.06), 0, head * 0.15, '#e0302a'); if (b.comb) h.ball(x + head * 0.5, y - head * 0.34, 0, head * 0.13, '#e0302a', { scale: [0.8, 1.3, 1] });
  if (b.mane) for (let i = 0; i < 6; i++) h.ball(x - head * 0.42 - i * 0.02, y + head * 0.42 - i * (neck + head * 0.5) * 0.18, 0, head * 0.2, b.mane);
  for (const s of [-1, 1]) {
    h.ball(x + head * 0.34, y + head * 0.14, s * head * 0.27, head * 0.165, '#ffffff', { scale: [0.7, 1, 1], ink: false }).ball(x + head * 0.42, y + head * 0.13, s * head * 0.285, head * 0.1, dark, { scale: [0.7, 1, 1], ink: false }).ball(x + head * 0.478, y + head * 0.185, s * head * 0.27, head * 0.034, '#ffffff', { ink: false });
    if (b.ears === 'up') h.ball(x - head * 0.06, y + head * 0.48, s * head * 0.3, head * 0.18, b.coat, { scale: [0.6, 1.25, 0.95] }).ball(x + head * 0.03, y + head * 0.47, s * head * 0.3, head * 0.1, '#f2b8c0', { scale: [0.5, 1.2, 0.9], ink: false }); if (b.ears === 'long') h.ball(x - head * 0.1, y + head * 0.86, s * head * 0.22, head * 0.17, b.coat, { scale: [0.6, 2.7, 0.95] }).ball(x - head * 0.02, y + head * 0.86, s * head * 0.22, head * 0.1, '#f2b8c0', { scale: [0.5, 3.2, 0.9], ink: false }); if (b.ears === 'down') h.ball(x - head * 0.04, y + head * 0.02, s * head * 0.49, head * 0.2, b.foot, { scale: [0.85, 1.6, 0.45] });
    if (b.horns && !b.wideHorns) for (let i = 0; i < 3; i++) h.ball(x - head * 0.04 - i * 0.02, y + head * (0.5 + i * 0.12), s * head * (0.24 + i * 0.03), head * (0.1 - i * 0.022), b.horns); if (b.wideHorns) for (let i = 0; i < 5; i++) h.ball(x - head * 0.06, y + head * (0.4 + (i * i) * 0.022), s * head * (0.38 + i * 0.16), head * (0.13 - i * 0.018), b.horns);
  }
  const top = h.done(); const base = [long / 2 - head * 0.16, leg + high * (neck ? 0.72 : 0.34), 0]; top.position.set(...base); root.add(top);
  const legs = []; for (const at of b.two ? [0] : [-1, 1]) for (const s of [-1, 1]) { const l = new Kit(); const w = b.two ? 0.06 : wide * 0.17; l.drum(0, -leg + w * 0.5, 0, w, w * 0.92, leg + 0.08, b.two ? b.foot : b.coat, { sides: 14 }); l.ball(w * 0.5, -leg + w * 0.62, 0, w * (b.two ? 1.7 : 1.2), b.foot, { scale: [1.35, 0.62, 1.1] }); const g = l.done(); g.position.set(at * (long / 2 - wide * 0.2), leg + 0.06, s * wide * 0.27); root.add(g); legs.push(g); }
  root.userData.move = (t, speed = 0) => { const beat = t * (7 + speed * 7) + seed * 1.7; legs.forEach((g, i) => { g.rotation.z = speed ? sin(beat + (i % 2 ? Math.PI : 0) + (i > 1 ? 1.2 : 0)) * 0.7 : 0; }); const eats = !speed && sin(t * 0.8 + seed * 2.3) > 0.45; top.position.x = base[0]; top.rotation.x = 0; top.rotation.z = eats ? -0.6 - abs(sin(t * 7)) * 0.18 : sin(t * 1.9 + seed) * 0.08; top.rotation.y = eats ? 0 : sin(t * 1.1 + seed) * 0.35; body.position.y = speed ? abs(sin(beat)) * 0.08 : 0; body.rotation.z = speed ? sin(beat) * 0.04 : 0; top.position.y = base[1] + body.position.y; for (const g of legs) g.visible = true; };
  root.userData.sleep = (t) => { root.userData.move(0, 0); const q = sin(t * 1.6); root.position.y = -leg * 0.8; body.scale.y = 1 + q * 0.03; top.position.y = leg + high * 0.2; top.rotation.set(0, 0.2, -0.1 + q * 0.015); for (const g of legs) g.visible = false; };
  root.userData.parts = { body, top, legs }; root.userData.face = base[1] + y; root.userData.size = Math.max(long + head, leg + high + neck + head); return root;
}
// Where the animals of a herd are: around the person, never on the same spot.
export const spotOf = (i, seed) => [(chance(i * 3.3 + seed) - 0.5) * 17, -2.6 - chance(i * 5.9 + seed) * 13];
