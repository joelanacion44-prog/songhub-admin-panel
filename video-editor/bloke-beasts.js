// Animals of the 3D block worlds, all from boxes: one plan for everything on two or four legs, one for fish. They walk, run and peck.
import { Kit, T, chance } from './bloke-kit.js';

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
  fish: { fish: true, coat: '#3fa4e8', belly: '#d8f0ff' }, 
};
const NAMES = [['chicken', /\b(manok|tandang|inahin|sisiw|chickens?|roosters?|hens?)\b/i, '🐓🐔🐤🐥🐣'], ['duck', /\b(pato|bibe|itik|ducks?)\b/i, '🦆'], ['emu', /\b(emus?|ostrich\w*|abestrus)\b/i, '🦤'], ['bird', /\b(ibon|maya|kalapati|birds?|parrots?)\b/i, '🐦🦜🦅🕊'], ['dog', /\b(aso|tuta|dogs?|pupp\w+)\b/i, '🐕🐶'], ['cat', /\b(pusa|kuting|cats?|kittens?)\b/i, '🐈🐱'],
  ['carabao', /\b(kalabaw|carabaos?|buffalo\w*)\b/i, '🐃'], ['cow', /\b(baka|cows?|bulls?)\b/i, '🐄🐂'], ['pig', /\b(baboy|biik|pigs?)\b/i, '🐖🐷'], ['goat', /\b(kambing|tupa|goats?|sheep)\b/i, '🐐🐑'], ['horse', /\b(kabayo|horses?)\b/i, '🐎🐴'], ['mouse', /\b(daga|mouse|mice|rats?)\b/i, '🐁🐀🐭'], ['lion', /\b(leon|tigre|lions?|tigers?)\b/i, '🦁🐅'], ['monkey', /\b(unggoy|monkeys?)\b/i, '🐒🐵'], ['fish', /\b(isda|bangus|tilapia|fish\w*)\b/i, '🐟🐠🐡']];
// Which animal a line is about, and whether there are many. "baka" also means "maybe", so it needs a picture or a word beside it.
export function beastIn(said, items = []) { const say = String(said).replace(/\b((?:nag-?i?ihaw|inihaw|nagprito|nagluto|niluto|kumain|kumakain|bumili|naghiwa|nagtinda|nagtitinda|ulam\w*|grill\w*|ate|cook\w*|fried)\b(?: \S+){0,3}? (?:ng|na|si|ang|the|some)? ?(?:mga )?(?:isda|manok|baboy|baka|bangus|tilapia|kambing|pato|fish|chicken|pork|beef)|fish\s?ball\w*|squid\s?ball\w*|hot\s?dog\w*|kwek-?kwek|fried chicken|litson\w*|lechon\w*|tinola|adobong \w+|bulalo|tapa)\b/gi, ''); // food is no animal
  const found = NAMES.find(([kind, words, pictures]) => items.some((k) => pictures.includes(k)) || (words.test(say) && (kind !== 'cow' || /\b(ang|mga|isang|ng|sa) baka(ng)?\b|\b(cows?|bulls?)\b/i.test(say))));
  if (!found) return null;
  return { kind: found[0], many: /\b(mga|libo\w*|daan-daan|maraming?|lahat|kawan|dumagsa|sumugod|thousands?|hundreds?|many|herd|flock)\b|\d{2,}/i.test(say) || /\b(emus|birds|dogs|cats|cows|pigs|goats|horses|ducks|chickens|lions|monkeys|mice|rats)\b/i.test(say) };
}

export function beast(kind, seed = 0) {
  const b = KINDS[kind];
  const root = new T.Group();
  if (b.fish) {
    const k = new Kit(); k.box(0, 0.2, 0, 1.3, 0.8, 0.4, b.coat, '', { round: 0.1 }).box(0, 0.16, 0, 1, 0.24, 0.42, b.belly).box(-0.2, 0.98, 0, 0.5, 0.24, 0.1, b.coat).box(0.7, 0.4, 0, 0.24, 0.4, 0.34, b.coat);
    for (const s of [-1, 1]) k.box(0.44, 0.64, s * 0.2, 0.2, 0.2, 0.06, '#fff').box(0.48, 0.66, s * 0.22, 0.1, 0.12, 0.06, '#191531', '', { ink: false });
    const body = k.done(); const f = new Kit(); f.box(-0.3, -0.45, 0, 0.44, 0.9, 0.12, b.coat); const tail = f.done(); tail.position.set(-0.6, 0.6, 0); root.add(body, tail);
    root.userData.move = (t) => { tail.rotation.y = sin(t * 9 + seed) * 0.6; root.rotation.x = sin(t * 5 + seed) * 0.1; };
    root.userData.size = 2; return root;
  }
  const { long, high, wide, leg, neck, head } = b;
  // the front is at +x
  const k = new Kit();
  if (b.shaggy && k.pixel) k.cubes(0, leg - 0.1, 0, 0.17, [10, 8, 7], (i, j, l) => ((i - 4.5) / 5) ** 2 + ((j - 3.5) / 4) ** 2 + ((l - 3) / 3.6) ** 2 < 1.05, b.coat, 'leaf'); else k.box(0, leg, 0, long, high, wide, b.coat, '', { round: 0.08 });
  if (b.wings) for (const s of [-1, 1]) k.box(-0.05, leg + high * 0.25, s * (wide / 2 + 0.04), long * 0.6, high * 0.5, 0.1, b.wings);
  if (b.spots) k.box(long * 0.1, leg + high * 0.4, 0, long * 0.34, high * 0.62, wide + 0.03, b.spots, '', { ink: false }).box(-long * 0.36, leg + high * 0.2, 0, long * 0.2, high * 0.5, wide + 0.03, b.spots, '', { ink: false });
  if (b.tail === 'up') k.box(-long / 2 - 0.05, leg + high * 0.7, 0, 0.18, high * 0.7, 0.18, b.wings || b.coat); else k.box(-long / 2 - 0.1, leg + high * 0.3, 0, 0.3, high * 0.6, 0.2, b.mane || b.coat);
  const body = k.done(); root.add(body);
  const h = new Kit();
  if (neck) h.box(0, -0.1, 0, head * 0.62, neck + 0.2, head * 0.62, b.two && b.shaggy ? b.face : b.coat);
  if (b.shaggy) h.box(0, neck * 0.3, 0, head * 0.64, neck * 0.16, head * 0.64, b.coat, '', { ink: false });
  h.box(head * 0.2, neck, 0, head, head * 0.9, head * 0.9, b.face, '', { round: 0.05 });
  if (b.ruff) h.box(-head * 0.1, neck - head * 0.25, 0, head * 0.5, head * 1.5, head * 1.5, b.ruff);
  if (b.beak) h.box(head * 0.85, neck + head * 0.24, 0, head * 0.5, head * 0.3, head * 0.46, b.beak);
  if (b.snout) h.box(head * 0.8, neck + head * 0.06, 0, head * 0.36, head * 0.42, head * 0.6, b.snout);
  if (b.snout) h.box(head * 0.98, neck + head * 0.32, 0, head * 0.06, head * 0.14, head * 0.24, '#3a2430', '', { ink: false });
  if (b.comb) h.box(head * 0.2, neck + head * 0.9, 0, head * 0.7, head * 0.3, head * 0.2, '#e0302a').box(head * 0.8, neck - head * 0.1, 0, head * 0.2, head * 0.34, head * 0.24, '#e0302a');
  if (b.shaggy) h.box(head * 0.1, neck + head * 0.8, 0, head * 0.9, head * 0.2, head * 0.96, b.beak);
  if (b.mane) h.box(-head * 0.38, neck * 0.1, 0, head * 0.2, neck + head * 0.7, head * 0.3, b.mane);
  for (const s of [-1, 1]) {
    h.box(head * 0.36, neck + head * 0.44, s * head * 0.44, head * 0.26, head * 0.26, head * 0.06, '#ffffff', '', { ink: false }).box(head * 0.42, neck + head * 0.46, s * head * 0.46, head * 0.13, head * 0.2, head * 0.06, '#191531', '', { ink: false });
    if (b.ears === 'up') h.box(0, neck + head * 0.86, s * head * 0.3, head * 0.18, head * 0.3, head * 0.24, b.coat); if (b.ears === 'down') h.box(0, neck + head * 0.3, s * head * 0.52, head * 0.24, head * 0.5, head * 0.12, b.foot);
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
  root.userData.size = Math.max(long + head, leg + high + neck + head);
  return root;
}
// Where the animals of a herd are: around the person, never on the same spot.
export const spotOf = (i, seed) => [(chance(i * 3.3 + seed) - 0.5) * 17, -2.6 - chance(i * 5.9 + seed) * 13];
