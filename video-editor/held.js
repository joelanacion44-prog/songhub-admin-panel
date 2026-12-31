// Who has a thing in the hand and where the others stand: a person holds what the line is about, whatever they do, unless the line says that it is somewhere; everything else is put on a table, a bed or a shelf that is there, or on the ground.
import { T } from './bloke-kit.js';

const { abs, max, min, sin } = Math;
// How a thing is held. grip: the point of it that is in the hand; size: how large it is there; hang: with the arm down; both: with two hands before the body; no: never.
const DEEP = 0; const HOW = {
  '🔦': { grip: [-0.2, 0.27, 0], size: 0.72 }, '🔪': { grip: [-0.5, 0.12, 0], size: 0.7 }, '🎒': { hang: 1, size: 0.72 }, '👜': { hang: 1, top: 1.16, size: 0.72 }, '💼': { hang: 1, size: 0.78 }, '🧳': { hang: 1, size: 0.62 }, '🪣': { hang: 1, size: 0.72 }, '🏮': { hang: 1, top: 1.32, size: 0.62 },
  '☂': { grip: [0, 0.5, 0], size: 0.92 }, '🎈': { grip: [0, 0.55, 0], size: 0.8 }, '🎸': { grip: [0, 1.3, -0.12], size: 0.74, tilt: 0.5 }, '🎤': { grip: [0, 0.22, 0], size: 1 }, '🧹': { grip: [0, 1.45, 0], size: 0.86 }, '🪓': { grip: [0, 0.5, 0], size: 0.8 }, '🗡': { grip: [0, 0.22, 0], size: 0.8 },
  '📦': { both: 1, size: 0.52 }, '🎁': { both: 1, size: 0.72 }, '💻': { both: 1, size: 0.62 }, '📻': { both: 1, size: 0.6 }, '🎂': { both: 1, size: 0.62 }, '🍜': { both: 1, size: 0.62 }, '🤖': { both: 1, size: 0.5 }, '🪴': { both: 1, size: 0.55 }, '💐': { grip: [0, 0.25, 0], size: 0.62 }, '🖼': { both: 1, size: 0.5 }, '🧪': { both: 1, size: 0.6 }, '🔮': { both: 1, size: 0.62 }, '🏆': { grip: [0, 0.2, 0], size: 0.58 }, '⚽': { size: 0.7 }, '🏀': { size: 0.7 }, '🗺': { size: 0.6 }, '📜': { size: 0.6 }, '🕯': { size: 0.6 }, '📖': { size: 0.62 }, '🔑': { size: 0.9 }, '💍': { size: 0.75 }, '🪙': { size: 0.55 },
};
const STAYS = new Set(['🪞', '🪟', '🚪', '🛏', '🪑', '🛋', '🕰', '⚰', '🪦', '💡', '☎', '🗄', '🔥', '🚲', '🪜', '🛒', '🚀', '🛸', '⛺', '🌀', '🔭', '💎']);
const plain = (key) => String(key).replace(/\uFE0F/g, '');
// Words that say that it is in a hand, and words that say where it is instead.
const TAKEN = /\b(hawak\w*|hinawakan|hinahawakan|dala|dala-dala|dinala|bitbit|binitbit|kinuha|kukunin|kunin|dinampot|pinulot|inabot|iniabot|ibinigay|binigay|tinanggap|natanggap|ipinakita|ginamit|gamit|sinindihan|binuhat|buhat|yakap|niyakap|itinutok|itinaas|suot|bumili|binili|holds?|holding|carr(?:y|ies|ied|ying)|took|takes|picked up|grabbed|with (?:his|her|a))\b/i;
const PLACED = /\b(nasa|nakapatong|nakalapag|ipinatong|inilapag|nilapag|iniwan|naiwan|nakita|natagpuan|natuklasan|tumunog|tumutunog|nahulog|nalaglag|nawala|nawawala|nakasabit|lumapag|lumutang|bumukas|sumabog|sa (?:ibabaw|ilalim|loob|tabi|harap|likod) ng|sa (?:mesa|lamesa|sahig|kama|istante|damo|lupa|kalsada)|on the|under the|left (?:his|her|the)|rang|ringing|found|fell)\b/i;
// What the person does with both hands or lying down; those have things of their own.
const BUSY = new Set(['eat', 'drink', 'phone', 'call', 'read', 'write', 'type', 'cook', 'sweep', 'wash', 'dig', 'carry', 'pray', 'sleep', 'fall', 'knock', 'hide', 'work', 'view', 'together']);
export function isHeld({ key = '', say = '', act = '', size = 1, floor = false } = {}) {
  const k = plain(key); if (STAYS.has(k) || BUSY.has(act) || size > 3.7 || (floor && !HOW[k])) return false; if (act === 'hold') return true;
  const taken = say.search(TAKEN); const placed = say.search(PLACED); return taken >= 0 ? placed < 0 || taken < placed : placed < 0;
}
// The words after "hawak", "dala", "kinuha": what somebody has, when the pictures of the scene do not say it. find(word) gives a picture or nothing.
export function namedInHand(say, find) {
  const at = say.search(TAKEN); if (at < 0) return ''; const after = say.slice(at).split(/[.,!?;:"”]/)[0].split(/\s+/).slice(1, 8);
  for (const w of after) { const word = w.toLowerCase().replace(/[^\p{L}-]/gu, ''); if (word.length < 3 || /^(ang|mga|niya|nila|nito|kanyang|kaniyang|isang|yung|yong|ito|iyon|the|his|her|kay|para|habang|papunta|pauwi|sa|ng|ni|si|lola|lolo|nanay|tatay|bata|ate|kuya)$/.test(word) || /^\p{Lu}/u.test(w)) continue; const got = find(word); if (got) return got; }
  return '';
}
export const howOf = (key) => HOW[plain(key)] || {};

// Puts it in the hand of a person of any style, after the person has moved. steady: for a shot from close by the hand is still.
const CALM = new Set(['', 'talk', 'think', 'sad', 'walk', 'sit', 'sit_down', 'stand_up', 'point', 'hold', 'cry', 'run']);
export function intoHand(hero, item, t, act, steady = false) {
  const { grip = [0, 0, 0], size = 0.66, hang, both, tilt = 0 } = item.userData.how; const u = hero.userData; const j = u.joints; const top = item.userData.how.top || item.userData.size; const y = hang ? top : grip[1]; const wide = item.userData.span * size;
  if (item.parent !== hero) hero.add(item); item.scale.setScalar(size); item.rotation.set(0, steady ? 0.25 : -0.12 + sin(t * 1.1) * 0.05, tilt);
  let at; let deep = 0.16;
  if (u.paper) { at = u.grip ? [u.grip[0], u.grip[1]] : [0.75, 1.55]; if (both) at[0] *= 0.45; at.push(0.1 + wide * 0.18); deep = 0; } else {
    if (steady || CALM.has(act) || hang || both) { const go = ['walk', 'run'].includes(act) && !steady ? sin(t * 7.6) * 0.1 : sin(t * 1.7) * 0.03; const [x, out, bend] = hang ? [-0.12 + go, 0.2, 0.12] : [(j.film ? -0.34 : -0.56) + go, both ? 0 : j.film ? 0.1 : -0.2, j.film ? 0.98 : 1.12]; const set = (a, e, side) => { a.rotation.set(j.elbowR ? x : x - 0.75, 0, side * out); e?.rotation.set(-bend, both ? -side * 0.32 : 0, 0, 'YXZ'); }; set(j.armR, j.elbowR, 1); if (both) set(j.armL, j.elbowL, -1); if (j.handR) j.handR.rotation.x = 0; }
    hero.updateMatrixWorld(true); const p = hero.worldToLocal((j.handR || j.armR).getWorldPosition(new T.Vector3())); at = both ? [0, p.y, p.z] : [p.x, p.y, p.z]; if (!hang) deep = both ? 0.12 : 0.2; else deep = 0.05;
  }
  const lift = hang || grip[1] ? 0 : u.paper ? 0.04 : 0.12; const c = Math.cos(tilt); const s = sin(tilt);
  item.position.set(at[0] - (grip[0] * c - y * s) * size, at[1] + lift - (grip[0] * s + y * c) * size, at[2] + deep + (grip[2] || DEEP) * size); u.gripped = true;
}
// Where it is in the world, for the camera.
export function whereHeld(item) { const p = item.getWorldPosition(new T.Vector3()); return [p.x, p.y, p.z]; }

/* ---------- places to put something ---------- */

// Flat tops between the height of a knee and that of a shoulder: tables, beds, shelves. root: a place with its meshes. Gives [x, y, z] of free spots, the best to see first.
export function topsOf(root, most = 6) {
  root.updateMatrixWorld(true); const tops = []; const above = []; const [a, b, c, n, e] = Array.from({ length: 5 }, () => new T.Vector3());
  root.traverse((m) => {
    const pos = m.isMesh && !m.isInstancedMesh && !m.geometry.attributes.hull && m.geometry.attributes.position; if (!pos) return; const index = m.geometry.index; const count = index ? index.count : pos.count; if (count > 400000) return;
    for (let i = 0; i + 2 < count; i += 3) {
      const at = (k) => (index ? index.getX(i + k) : i + k); a.fromBufferAttribute(pos, at(0)).applyMatrix4(m.matrixWorld); if (abs(a.x) > 4.2 || a.z > 1.4 || a.z < -5.6 || a.y < 0.55 || a.y > 2.9) continue;
      b.fromBufferAttribute(pos, at(1)).applyMatrix4(m.matrixWorld); c.fromBufferAttribute(pos, at(2)).applyMatrix4(m.matrixWorld); const box = [min(a.x, b.x, c.x), max(a.x, b.x, c.x), min(a.z, b.z, c.z), max(a.z, b.z, c.z)]; n.copy(b).sub(a).cross(e.copy(c).sub(a)); const area = n.length() / 2; const y = (a.y + b.y + c.y) / 3;
      if (area > 0.1 && n.y / (area * 2) > 0.985 && y > 0.62 && y < 1.75) { const same = tops.find((q) => abs(q.y - y) < 0.03 && box[0] < q.box[1] + 0.06 && box[1] > q.box[0] - 0.06 && box[2] < q.box[3] + 0.06 && box[3] > q.box[2] - 0.06); if (same) { same.box = [min(same.box[0], box[0]), max(same.box[1], box[1]), min(same.box[2], box[2]), max(same.box[3], box[3])]; same.area += area; } else tops.push({ y, box, area }); }
      above.push([y, ...box]);
    }
  });
  const out = [];
  for (const { y, box: [x0, x1, z0, z1], area } of tops) {
    if (x1 - x0 < 0.5 || z1 - z0 < 0.36 || area < (x1 - x0) * (z1 - z0) * 0.6) continue; const over = above.filter((q) => q[0] > y + 0.05 && q[0] < y + 1.1 && q[1] < x1 && q[2] > x0 && q[3] < z1 && q[4] > z0);
    for (let x = x0 + 0.28; x <= x1 - 0.27; x += 0.3) for (let z = z0 + 0.19; z <= z1 - 0.18; z += 0.24) { if (abs(x) > 3 || over.some((q) => q[1] < x + 0.3 && q[2] > x - 0.3 && q[3] < z + 0.24 && q[4] > z - 0.24)) continue; out.push([x, y, z, abs(abs(x) - 1.5) * 0.8 + abs(z + 1.6) * 0.45 + (abs(x) < 0.75 && z > -1.4 ? 4 : 0)]); }
  }
  out.sort((p, q) => p[3] - q[3]); const free = []; for (const p of out) if (free.length < most && free.every((q) => Math.hypot(p[0] - q[0], p[2] - q[2]) > 0.72 || abs(p[1] - q[1]) > 0.5)) free.push(p.slice(0, 3)); return free;
}
