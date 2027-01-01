// The director of a drawn scene: which view follows which, the way short story videos are cut. Every cut stands somewhere else: the whole place, from behind, the thing itself, the face. No page and no 3D, so it can be tested.
const { max, min } = Math;
// Orders of views; a scene takes the one of its number, so that two scenes never begin alike.
const ORDERS = [
  ['wide', 'mid', 'insert', 'face', 'side', 'low'],
  ['back', 'face', 'insert', 'full', 'mid', 'high'],
  ['side', 'insert', 'mid', 'high', 'face', 'back'],
  ['low', 'mid', 'back', 'insert', 'face', 'full'],
  ['high', 'full', 'insert', 'side', 'face', 'mid'],
];
// Two people: both, then the one and the other in turn.
const PAIRS = [['two', 'face', 'them', 'insert', 'wide', 'face'], ['them', 'two', 'face', 'insert', 'two', 'them'], ['wide', 'them', 'face', 'two', 'insert', 'face'], ['face', 'them', 'two', 'insert', 'low', 'them']];
export const VIEWS = ['wide', 'full', 'mid', 'face', 'side', 'low', 'high', 'back', 'insert', 'two', 'them'];
const FIRST = { mukha: 'face', drone: 'high', mababa: 'low', mataas: 'high', likod: 'back', tagilid: 'side' }; // an angle that was chosen begins the scene
const STRONG = ['surprised', 'sad', 'cry', 'fall', 'hide', 'laugh', 'scold', 'tremble', 'shout', 'palm', 'ears'];
const LYING = ['sleep', 'fall'];
const TABLED = ['eat', 'write', 'type', 'cook', 'read', 'wash', 'bow', 'clap', 'no', 'nod', 'shrug', 'hug', 'tremble', 'scold', 'palm', 'ears', 'open', 'punch', 'push', 'pull', 'shout', 'peek'];
const OWN = { climb: ['wide', 'full', 'mid', 'side'], sing: ['full', 'mid', 'wide', 'face'], sell: ['wide', 'full', 'mid', 'high'], grill: ['wide', 'full', 'mid', 'high'], happens: ['wide', 'full', 'mid', 'face'], arrive: ['arrive', 'mid', 'arrive', 'face'], wake: ['full', 'mid', 'wide'], lift: ['full', 'wide', 'mid'], guitar: ['full', 'mid', 'wide', 'face'], game: ['mid', 'full', 'face'], sprinkle: ['full', 'mid', 'high'], paint: ['full', 'mid', 'wide'], sew: ['full', 'mid', 'high'], brush: ['mid', 'face', 'full'], comb: ['mid', 'full', 'face'], count: ['full', 'mid', 'face'], fix: ['full', 'wide', 'high'], toss: ['wide', 'full', 'high'], speech: ['full', 'mid', 'wide', 'face'], selfie: ['full', 'mid', 'wide'], give: ['full', 'mid', 'side'], pack: ['full', 'wide', 'mid'], wedding: ['full', 'wide', 'two', 'high'], chased: ['full', 'wide', 'mid'], sparks: ['low', 'full', 'wide', 'mid'], dozes: ['insert', 'full', 'mid'], bike: ['wide', 'full', 'side', 'mid'], motor: ['full', 'wide', 'side', 'mid'], drive: ['wide', 'full', 'mid', 'high'], ride: ['wide', 'full', 'mid', 'high'], boat: ['wide', 'high', 'full', 'mid'], swim: ['wide', 'high', 'full', 'mid'], ball: ['full', 'wide', 'mid'], propose: ['full', 'side', 'two', 'mid'], joy: ['mid', 'face', 'full'], hug: ['two', 'full', 'high'], hurt: ['full', 'side', 'mid'], bow: ['full', 'side', 'wide'], push: ['full', 'two', 'wide'], pull: ['full', 'side', 'wide'], punch: ['full', 'two', 'wide'], shout: ['full', 'two', 'mid'] }; // what has to be seen whole // from behind there is nothing to see of it
// Where a cut may be: on the end of a phrase, about one and a half seconds apart.
export function cutsFor(say, seconds, every = 1.55) {
  const count = max(1, Math.round(seconds / every)); const ends = []; let at = 0; const all = say.length || 1; for (const m of say.matchAll(/\S+\s*/g)) { at += m[0].length; if (at < all) ends.push([(at / all) * seconds, /[.,!?;:…]\s*$/.test(m[0])]); }
  const cuts = [0]; for (let i = 1; i < count; i++) { const usual = (seconds * i) / count; const near = ends.filter(([t]) => Math.abs(t - usual) < 0.5 && t - cuts.at(-1) > 0.75 && seconds - t > 0.7).sort((a, b) => Math.abs(a[0] - usual) - (a[1] ? 0.35 : 0) - Math.abs(b[0] - usual) + (b[1] ? 0.35 : 0))[0]; const t = near ? near[0] : usual; if (t - cuts.at(-1) > 0.7) cuts.push(t); }
  return cuts;
}
// [{ from, to, view, kind, n }]. kind: the older name, for what only knows those. things: whether there is a thing to show from close by.
export function directed({ say = '', n = 0, act = 'talk', angle = '', things = false, pair = false, grand = false }, seconds) {
  const cuts = cutsFor(say, seconds); let order = (pair ? PAIRS[n % PAIRS.length] : ORDERS[n % ORDERS.length]).filter((v) => (v !== 'insert' || things) && !(v === 'back' && TABLED.includes(act)));
  if (LYING.includes(act)) order = ['wide', 'mid', 'face', ...(things ? ['insert'] : [])]; const lead = FIRST[angle]; if (lead && order.includes(lead)) order = [lead, ...order.filter((v) => v !== lead)];
  if (['sit_down', 'stand_up', 'fall', 'walk', 'run', 'knock', 'hug', 'bow', 'sneak', 'stretch', 'clap', 'open', 'peek', 'shout'].includes(act) && ['face', 'insert'].includes(order[0])) order = [order[1], order[0], ...order.slice(2)]; // first it has to be seen
  if (grand && cuts.length > 1 && n % 2 === 0 && !lead) order = ['wide', ...order.filter((v) => v !== 'wide')]; // a famous place is shown first
  if (things && cuts.length > 1 && !order.slice(0, cuts.length).includes('insert')) order[1] = 'insert'; if (STRONG.includes(act) && cuts.length > 1 && !order.slice(0, cuts.length).includes('face')) order[order[cuts.length - 1] === 'insert' ? max(0, cuts.length - 2) : cuts.length - 1] = 'face';
  if (OWN[act]) order = OWN[act];
  let last = ''; return cuts.map((from, i) => { let view = order[i % order.length]; for (let k = 1; view === last && k < order.length; k++) view = order[(i + k) % order.length]; last = view; return { from, to: min(seconds, cuts[i + 1] ?? seconds), view, kind: { full: 'wide', side: 'mid', low: 'mid', high: 'wide', back: 'mid', two: 'wide', arrive: 'wide', them: 'face' }[view] || view, n: n * 7 + i }; });
}
// The last scene: the cuts are over with the last word, and then the camera slowly goes away from the person until the end.
export function closing(shots, seconds) { const last = shots.at(-1); const view = ['insert', 'back', 'face'].includes(last.view) ? 'mid' : last.view; return [...shots.slice(0, -1), { ...last, view, kind: { wide: 'wide', full: 'wide', high: 'wide', two: 'wide', them: 'face' }[view] || 'mid', to: seconds, path: 'pull' }]; }
// Where the camera stands: { from, to, see, back }. The person stands at 0,0,0 and looks to +z, the eyes at 2.45. s: the side, 1 or -1. It only glides; it is never tilted.
export function standFor(view, s, inside) {
  const k = inside ? 0.86 : 1; const at = (from, to, see, more) => ({ from, to, see, ...more });
  if (view === 'wide') return at([s * 3.9 * k, 3.7 * k, 10.4 * k], [s * 3 * k, 3.2 * k, 9.4 * k], [s * -0.2, 1.55, -0.8]);
  if (view === 'full') return at([s * -1.5, 1.8, 7.9 * k], [s * -0.9, 1.8, 7.3 * k], [s * 0.15, 1.6, 0]);
  if (view === 'two') return at([s * 1.1, 2.1, 6.5], [s * 0.7, 2.1, 6], [0, 1.75, 0]);
  if (view === 'mid') return at([s * 1.5, 2.3, 5.5], [s * 1.1, 2.3, 5.05], [s * 0.1, 1.95, 0]);
  if (view === 'side') return at([s * 4.1 * k, 2.2, 3], [s * 3.8 * k, 2.25, 2.5], [0, 1.95, 0]);
  if (view === 'low') return at([s * 1.7, 0.55, 5.3], [s * 1.4, 0.5, 4.8], [0, 2.15, 0]);
  if (view === 'high') return at([s * -2.9 * k, 5.5 * k, 6.9 * k], [s * -2.4 * k, 5.1 * k, 6.3 * k], [0, 1.25, -0.4]);
  if (view === 'back') return at([s * 1.7, 3, 4.6], [s * 1.5, 2.95, 4.2], [s * -0.7, 1.95, -4], { back: true });
  return at([s * 0.7, 2.55, 3.75], [s * 0.45, 2.55, 3.35], [0, 2.38, 0]);
}
// A real place as on a postcard: the person small below, what the place is known for whole behind. at: [x, y] to look at, how far back.
const CARDS = { mayon: [2.2, 5.6, 11.4], banaue: [0, 3.4, 12.5, 9.5], chocolate: [0, 1.6, 11.4, 5], vigan: [0, 4, 10.6], luneta: [0.2, 6.2, 11.6], intramuros: [0, 4.6, 11], boracay: [1.4, 3.9, 11], palawan: [0.4, 5.2, 11], edsa: [2.6, 4.4, 11.2], paoay: [1.2, 5.3, 11.4] };
export const isGrand = (place) => Object.hasOwn(CARDS, place);
export function cardFor(place, s) { const [x, y, far, high = 1.75] = CARDS[place]; const eye = [s * 1.7 + x * 0.3, high, far]; return { from: eye, to: eye, see: [x * 0.8, y, -10], card: true }; }
