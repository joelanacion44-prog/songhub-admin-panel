// An animal that a story is about: it stands where the person would stand, turns and goes like one, and does what the line says with its own body. The same handles as the people: userData.move(t, act, talks).
import { beast } from './bloke-beasts.js';
import { T } from './bloke-kit.js';

const { sin, abs, max, PI } = Math;
// How high the face is, in the measure of the 3D people (their eyes are at 2.45): larger than in life, because it is the star.
const FACE = { mouse: 0.9, bird: 1.1, chicken: 1.25, duck: 1.2, rabbit: 1.3, turtle: 0.95, cat: 1.4, dog: 1.55, snake: 1.35, fish: 0.95, monkey: 1.55, pig: 1.4, goat: 1.75, crocodile: 0.95, lion: 1.75, bear: 1.9, emu: 2.5, cow: 1.9, carabao: 1.9, horse: 2.4 };
export function star(kind, seed = 0, feel = 'plain', shrink = 1) {
  const it = beast(kind, seed); const root = new T.Group(); const pivot = new T.Group(); root.add(pivot); pivot.add(it); it.rotation.y = -PI / 2; const size = (FACE[kind] || 1.5) / (it.userData.face || 0.9) * shrink; it.scale.setScalar(size); const { top, body } = it.userData.parts || {}; const low = ['sad', 'shock'].includes(feel);
  Object.assign(root.userData, { star: true, eye: [0, 0, 0], faceAt: (FACE[kind] || 1.5) * shrink,
    move(t, act = '', talks = false) {
      const fast = { run: 1, walk: 0.3, sneak: 0.15, carry: 0.25 }[act] || 0; const flat = act === 'sleep' && it.userData.sleep; it.position.set(0, 0, 0); pivot.rotation.set(0, fast ? 0 : 0.55, 0); pivot.position.set(0, 0, 0); if (body) body.scale.y = 1;
      if (flat) { it.userData.sleep(t); it.position.y *= size; return; } it.userData.move(t, fast); if (!top) { if (act === 'jump') it.position.y = abs(sin(t * 4)) * 0.5; return; }
      if (!fast) { top.rotation.y = sin(t * 1.1 + seed) * 0.3; top.rotation.z = low ? -0.22 + sin(t * 1.6) * 0.03 : sin(t * 1.9 + seed) * 0.06; }
      switch (act) {
        case 'shout': case 'scold': { const p = (t * 1.9) % 1; const k = p < 0.45 ? sin((p / 0.45) * PI) : 0; top.rotation.z = 0.12 + k * 0.38; top.rotation.y = 0; pivot.position.z = k * 0.12; pivot.rotation.x = -k * 0.05; break; }
        case 'punch': case 'push': { const p = (t * 0.9) % 1; const k = p < 0.3 ? sin((p / 0.3) * PI) : 0; pivot.position.z = k * 0.75; top.rotation.z = -k * 0.35; top.rotation.y = 0; break; }
        case 'tremble': case 'hide': case 'surprised': { const s = sin(t * 38) * 0.02; pivot.position.x = s; if (act !== 'surprised') pivot.scale.y = 0.86; top.rotation.z = act === 'surprised' ? 0.2 : -0.12; break; }
        case 'eat': case 'drink': case 'dig': top.rotation.z = -0.75 - abs(sin(t * 7)) * 0.2; top.rotation.y = 0; break;
        case 'cry': case 'sad': case 'hurt': case 'pray': top.rotation.z = -0.5 + sin(t * 2.2) * 0.04; top.rotation.y = 0; break;
        case 'fall': { const k = max(0, Math.min(1, (t - 0.4) / 0.4)); pivot.rotation.z = k * 1.35; pivot.position.y = k * 0.25; break; }
        case 'jump': case 'dance': pivot.position.y = abs(sin(t * 4.4)) * 0.38; break;
        case 'laugh': case 'clap': case 'wave': case 'nod': top.rotation.z = 0.1 + sin(t * 7) * 0.12; break;
        case 'look': top.rotation.y = sin(t * 1.5) * 0.75; break;
        default: if (talks) top.rotation.z += abs(sin(t * 8)) * 0.1;
      }
      if (!['tremble', 'hide'].includes(act)) pivot.scale.y = 1;
    } });
  root.userData.move(0, ''); return root;
}
