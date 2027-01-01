// The style engine: how the world of a video is lit. The sky, the sun, the haze, the light on the edge of a person and the lens of the camera change; nothing is laid over the finished picture,
// so there is no grain, no paper, no lines and no faded colour. Only names and numbers, so that the server and the tests can read them too.
// sky: above and at the horizon; sun: colour, strength, where it stands; air: light from above and from below, strength; haze: where it begins and is full; rim: light from behind;
// body: the light and the shadow on a person that is drawn flat, and how much of them; glow: how much bright things shine.
export const LOOKS = {
  araw: { name: 'Maaraw', about: 'maliwanag at malinis', sky: ['#1f7be6', '#bfe6ff'], sun: ['#fff1cf', 3, [-6, 12, 9]], air: ['#bcd4ff', '#8f9a6a', 1.9], haze: [34, 110], rim: ['#fff6dc', 1.1], body: ['#fffaf0', '#c4cfee', 0.22], glow: 0.12 },
  umaga: { name: 'Umaga', about: 'sariwa, mababa ang araw', sky: ['#3f97ea', '#d6eeff'], sun: ['#ffe2a8', 3, [-10, 7, 7]], air: ['#cfe4ff', '#a08c6a', 1.8], haze: [24, 90], rim: ['#ffe9b8', 1.6], body: ['#fff3d6', '#b9c6ec', 0.25], glow: 0.2 },
  sine: { name: 'Sine', about: 'mainit na ilaw, asul-berdeng anino', sky: ['#0f4a5e', '#f3b67a'], sun: ['#ffc98a', 3.3, [-9, 8, 6]], air: ['#6fb4c4', '#2f5a66', 1.6], haze: [22, 80], rim: ['#5fd6e6', 2.2], body: ['#ffefd8', '#a9bdc8', 0.31], glow: 0.22 },
  ginto: { name: 'Ginintuang hapon', about: 'araw na papalubog, mahaba ang anino', sky: ['#e08a4a', '#ffe0a0'], sun: ['#ffb65a', 3.6, [-11, 5, 5]], air: ['#ffd9a8', '#8a5a5a', 1.6], haze: [20, 78], rim: ['#ffd27a', 2.6], body: ['#ffe3ae', '#c58f86', 0.31], glow: 0.3 },
  dapithapon: { name: 'Dapithapon', about: 'rosas at lila ang langit', sky: ['#41307f', '#ff9a86'], sun: ['#ffc8b0', 2.7, [-10, 6, 4]], air: ['#b6a4ff', '#5a3f7a', 1.8], haze: [20, 80], rim: ['#ff8fb0', 2.2], body: ['#ffd9d0', '#9a86cc', 0.31], glow: 0.25 },
  gabi: { name: 'Gabing may buwan', about: 'asul pero malinaw', sky: ['#0b1440', '#3f5fb4'], sun: ['#c4d6ff', 2.3, [6, 12, 6]], air: ['#7f9cf0', '#33407a', 1.7], haze: [22, 80], rim: ['#a9ccff', 2], body: ['#ebf0ff', '#97a3d4', 0.31], glow: 0.25 },
  dilim: { name: 'Katatakutan', about: 'madilim ang paligid, kita ang mukha', sky: ['#050a1c', '#24405a'], sun: ['#bcd8ff', 1.9, [5, 11, 5]], air: ['#4a6a96', '#141c38', 1.2], haze: [14, 54], rim: ['#8fd0ff', 2.8], body: ['#e6eeff', '#8290b8', 0.37], glow: 0.2 },
  multo: { name: 'Malamig na multo', about: 'maputlang hamog', sky: ['#24465f', '#8fbccb'], sun: ['#d8f2ff', 1.9, [4, 12, 4]], air: ['#a4c8d8', '#3a5260', 1.6], haze: [14, 62], rim: ['#d4f8ff', 2.4], body: ['#eef8ff', '#a9b9cc', 0.34], glow: 0.3 },
  pula: { name: 'Pulang panganib', about: 'pula ang langit at gilid', sky: ['#2a0618', '#d8452f'], sun: ['#ffd2bc', 2.3, [-7, 9, 6]], air: ['#d08a90', '#4a1c30', 1.4], haze: [16, 60], rim: ['#ff4a34', 3], body: ['#ffd8c4', '#a05068', 0.34], glow: 0.28 },
  neon: { name: 'Neon', about: 'gabi, rosas at asul na ilaw', sky: ['#0c0630', '#6a2ab0'], sun: ['#ffd0ee', 2.2, [-8, 9, 6]], air: ['#6a7cff', '#3a1470', 1.7], haze: [22, 84], rim: ['#2fe0ff', 3], body: ['#ffd8f4', '#6a5ce0', 0.31], glow: 0.45 },
  ulan: { name: 'Maulan', about: 'malambot na ulap, malamig', sky: ['#4a627e', '#b9c9d6'], sun: ['#e4eefb', 1.8, [-4, 13, 6]], air: ['#b4c6da', '#5a6676', 1.9], haze: [16, 62], rim: ['#d6e8fa', 1.5], body: ['#eef4fb', '#8698b4', 0.28], glow: 0.15 },
};
export const LOOK_NAMES = Object.entries(LOOKS).map(([id, { name, about }]) => [id, `${name}: ${about}`]);
// The styles of scenes whose world the engine can light. The others are flat drawings, photos and films.
export const LIT = ['komiks', 'bloke', 'piksel', 'block', 'roblox', 'cine', 'craft', 'stick'];
// Those with drawn people inside the 3D world.
export const DRAWN = ['komiks', 'cine', 'craft', 'stick'];

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)); const hex = (list) => `#${list.map((v) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, '0')).join('')}`;
// The same colour a few degrees further round the wheel.
export function turned(colour, degrees) {
  const [r, g, b] = rgb(colour); const a = (degrees * Math.PI) / 180; const [c, s] = [Math.cos(a), Math.sin(a) * Math.sqrt(1 / 3)]; const k = (1 - c) / 3;
  return hex([r * (c + k) + g * (k - s) + b * (k + s), r * (k + s) + g * (c + k) + b * (k - s), r * (k - s) + g * (k + s) + b * (c + k)]);
}
const FEAR = /\b(multo|aswang|kapre|patay|bangkay|dugo|sementeryo|kaluluwa|nilibing|inilibing|sumpa|halimaw|engkanto|katatakutan|ghost|dead|haunted|horror)\b/i;
const OFF = /\b(?:namatay|nawala|pumutok) ang (?:mga )?(?:ilaw|kuryente)|\bbrown-?out\b|\bwalang (?:ilaw|kuryente)|\blights? went out\b/i;
const FIRE = /\b(sunog|nasusunog|sumabog|giyera|demonyo|lindol|fire|explosion|war)\b/i;
// Which light belongs to a scene. choice: { look: 'auto' or a name, light: what was chosen as Ilaw, dark: a story of fear }.
export function pick({ look = 'auto', light = '', dark = false } = {}, { time = 'day', weather = '', say = '', seed = 0 } = {}) {
  if (Object.hasOwn(LOOKS, look)) return look; if (Object.hasOwn(LOOKS, light)) return light;
  if (FIRE.test(say)) return 'pula'; if (OFF.test(say)) return 'dilim'; const fear = dark || FEAR.test(say);
  if (['rain', 'storm'].includes(weather) && time !== 'night') return fear ? 'multo' : 'ulan';
  if (time === 'night') return fear ? 'dilim' : 'gabi'; if (time === 'sunset') return fear ? 'sine' : seed % 2 ? 'dapithapon' : 'ginto';
  return fear ? 'sine' : seed % 2 ? 'umaga' : 'araw';
}
// The light of one scene as numbers, or null when the engine is off. Every story turns it a little, always the same way: no two videos look exactly alike.
export function lookFor(choice, plan = {}) {
  if (!choice?.look) return null; const id = pick(choice, plan); const base = LOOKS[id]; const seed = plan.seed || 0; const by = ((seed % 13) - 6) * 1.2; const round = (((seed >>> 4) % 11) - 5) * 0.09; const [x, y, z] = base.sun[2]; const [c, s] = [Math.cos(round), Math.sin(round)];
  return { ...base, id, key: `${id}${seed % 13}.${(seed >>> 4) % 11}`, sky: base.sky.map((v) => turned(v, by)), sun: [base.sun[0], base.sun[1], [x * c + z * s, y, z * c - x * s]], rim: [turned(base.rim[0], by), base.rim[1]] };
}
// What the node Animation has chosen. Graphs from before the engine get it too.
export const choiceOf = ({ engine = 'auto', light = '' } = {}, dark = false) => (engine ? { look: engine, light, dark } : null);
