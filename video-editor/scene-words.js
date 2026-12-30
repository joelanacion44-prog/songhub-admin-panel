// What a drawn scene is made of, with the names on the page. The script of the server, the chat and stage.js use the same lists.
import { DOINGS, FEELINGS } from './doings.js';
export const PLACES = { home: 'Bahay', kitchen: 'Kusina', school: 'Paaralan', office: 'Opisina', market: 'Palengke', hospital: 'Ospital', street: 'Kalye', city: 'Lungsod', village: 'Baryo', farm: 'Bukid', forest: 'Gubat', mountain: 'Bundok', beach: 'Tabing-dagat', sea: 'Ilalim ng dagat', sky: 'Langit', space: 'Kalawakan', store: 'Sari-sari store', eatery: 'Karinderya', bedroom: 'Kuwarto', mansion: 'Mansyon', church: 'Simbahan', police: 'Presinto', basketball: 'Basketball court', terminal: 'Terminal ng jeep', haunted: 'Lumang bahay, nakakatakot', cave: 'Kuweba', graveyard: 'Sementeryo', river: 'Ilog at tulay', rooftop: 'Bubungan sa lungsod', hallway: 'Mahabang pasilyo', train: 'Loob ng tren', lab: 'Laboratoryo', plain: 'Simpleng kulay' };
// What the flat styles draw for a place that only the 3D styles have.
export const NEAR = { store: 'market', eatery: 'kitchen', bedroom: 'home', mansion: 'home', church: 'plain', police: 'office', basketball: 'street', terminal: 'street', haunted: 'forest', cave: 'mountain', graveyard: 'forest', river: 'forest', rooftop: 'city', hallway: 'school', train: 'office', lab: 'hospital' };
// The places in English, for the AI that makes pictures and for a search of films.
export const IN_ENGLISH = { home: 'living room of a home', kitchen: 'kitchen', school: 'classroom', office: 'office', market: 'wet market', hospital: 'hospital', street: 'street', city: 'city', village: 'rural village', farm: 'rice field', forest: 'forest', mountain: 'mountain', beach: 'beach', sea: 'under the sea', sky: 'sky', space: 'outer space', store: 'small neighbourhood store', eatery: 'small local restaurant', bedroom: 'bedroom', mansion: 'grand mansion hall', church: 'church', police: 'police station', basketball: 'outdoor basketball court', terminal: 'jeepney terminal', haunted: 'old abandoned house at night', cave: 'cave', graveyard: 'old cemetery', river: 'river with a wooden bridge', rooftop: 'rooftop above the city', hallway: 'long empty corridor', train: 'inside a train carriage', lab: 'science laboratory' };
export const TIMES = { day: 'Umaga', sunset: 'Dapithapon', night: 'Gabi' };
export const WEATHERS = { clear: 'Maaliwalas', rain: 'Ulan', storm: 'Bagyo', snow: 'Niyebe', rainbow: 'Bahaghari' };
export const PEOPLE = { man: 'Lalaki', woman: 'Babae', boy: 'Batang lalaki', girl: 'Batang babae', grandfather: 'Lolo', grandmother: 'Lola', farmer: 'Magsasaka', cook: 'Kusinero', teacher: 'Guro', student: 'Estudyante', doctor: 'Doktor', worker: 'Manggagawa', nobody: 'Walang tao' };
export const ACTS = { talk: 'Nagsasalita', point: 'Nagtuturo', think: 'Nag-iisip', walk: 'Naglalakad', hold: 'May hawak', work: 'May ginagawa', cheer: 'Masaya', sad: 'Malungkot', surprised: 'Nagulat', together: 'Nag-uusap ang dalawa', ...DOINGS };
export const LISTS = { place: PLACES, time: TIMES, weather: WEATHERS, who: PEOPLE, act: ACTS };
export const MOST_THINGS = 4;
// The look of a character, and what a scene has besides its place. The names are those of komiks-cast.js, air.js and ambience.js.
export const LOOKS = {
  skin: ['fair', 'tan', 'brown', 'dark'], hair: ['short', 'side', 'spiky', 'curly', 'long', 'wavy', 'bob', 'ponytail', 'pigtails', 'bun', 'bald'], hair_colour: ['black', 'brown', 'red', 'blond', 'grey', 'white', 'blue', 'pink'],
  clothes: ['shirt', 'striped', 'checkered', 'polo', 'uniform', 'hoodie', 'jacket', 'coat', 'barong', 'dress', 'duster'], colour: ['red', 'orange', 'yellow', 'green', 'teal', 'blue', 'navy', 'purple', 'pink', 'brown', 'white', 'grey', 'black'],
};
export const WORN = ['glasses', 'beard', 'moustache', 'cap', 'straw_hat', 'headscarf', 'hood', 'crown', 'headphones', 'earrings', 'bow', 'eyepatch'];
export const AIR_NAMES = ['fog', 'dust', 'rays', 'fireflies', 'embers', 'leaves', 'petals', 'smoke', 'sparkles', 'bokeh', 'flicker'];
export const FRONT_NAMES = ['leaves', 'window', 'door', 'bars', 'grass', 'curtain', 'shelf'];
export const HEARD = ['rain', 'rainFar', 'waves', 'wind', 'under', 'space', 'traffic', 'crowd', 'birds', 'crickets', 'sizzle', 'keys', 'fire', 'drone', 'hum', 'drip', 'clock', 'none'];
const USUAL = { man: ['short', 'shirt', 'blue'], woman: ['long', 'shirt', 'pink'], boy: ['spiky', 'striped', 'red'], girl: ['pigtails', 'dress', 'yellow'], grandfather: ['bald', 'checkered', 'brown'], grandmother: ['bun', 'duster', 'purple'], farmer: ['short', 'checkered', 'green'], cook: ['short', 'polo', 'white'], teacher: ['bun', 'polo', 'teal'], student: ['side', 'uniform', 'white'], doctor: ['side', 'coat', 'white'], worker: ['short', 'jacket', 'orange'] };
// Only what is known; what is missing is chosen by who it is. Null for nobody.
export function cleanLook(look, who = 'man') {
  if (!look || typeof look !== 'object') return null; const of = (key, usual) => (LOOKS[key].includes(look[key]) ? look[key] : usual); const [hair, clothes, colour] = USUAL[who] || USUAL.man; const old = who.startsWith('grand');
  return { skin: of('skin', 'tan'), hair: of('hair', hair), hair_colour: of('hair_colour', old ? 'grey' : 'black'), clothes: of('clothes', clothes), colour: of('colour', colour), wear: (Array.isArray(look.wear) ? look.wear : { grandfather: ['glasses'], farmer: ['straw_hat'], teacher: ['glasses'] }[who] || []).filter((x) => WORN.includes(x)).slice(0, 4) };
}
// A look for somebody whom the script does not describe: by who it is, and by the story, so that it is the same person in every scene and another one in the next video.
const MORE = {
  man: { hair: ['short', 'side', 'spiky', 'curly'], clothes: ['shirt', 'hoodie', 'polo', 'jacket', 'checkered'], wear: [[], [], ['cap'], ['beard'], ['moustache']] }, woman: { hair: ['bob', 'wavy', 'ponytail', 'bun'], clothes: ['shirt', 'jacket', 'dress', 'polo', 'hoodie'], wear: [['earrings'], [], ['earrings'], ['glasses']] },
  boy: { hair: ['spiky', 'curly', 'short', 'side'], clothes: ['striped', 'hoodie', 'shirt'], wear: [[], [], ['cap'], ['headphones']] }, girl: { hair: ['bob', 'pigtails', 'ponytail'], clothes: ['dress', 'striped', 'shirt'], wear: [['bow'], [], ['bow']] },
  grandfather: { hair: ['bald', 'short'], clothes: ['checkered', 'polo', 'barong'], wear: [['glasses'], ['glasses', 'moustache'], ['moustache']] }, grandmother: { hair: ['bun'], clothes: ['duster', 'dress'], wear: [[], ['glasses'], ['headscarf']] }, student: { hair: ['side', 'ponytail', 'short'] }, teacher: { hair: ['bun', 'bob'] }, worker: { hair: ['short'], wear: [['cap'], ['moustache']] },
};
const BRIGHT = ['red', 'orange', 'yellow', 'green', 'teal', 'blue', 'purple', 'pink'];
export function lookFrom(who, seed) {
  const some = MORE[who] || {}; const of = (list, by) => list?.[(seed >>> by) % list.length]; const fixed = ['student', 'cook', 'doctor'].includes(who);
  return cleanLook({ skin: ['tan', 'brown', 'tan', 'fair', 'dark'][(seed >>> 2) % 5], hair: of(some.hair, 4), clothes: of(some.clothes, 7), ...(!fixed && { colour: of(BRIGHT, 10) }), ...(!who.startsWith('grand') && { hair_colour: of(some.hair, 4) === 'wavy' ? 'brown' : ['black', 'black', 'brown'][(seed >>> 13) % 3] }), ...(some.wear && { wear: of(some.wear, 15) }) }, who);
}
// One word of a list. The AI now and then gives two ("walk, think"): the first that is known counts, the more special one when both are.
const known = (list, v) => { if (Object.hasOwn(list, v ?? '')) return v; const all = String(v ?? '').toLowerCase().split(/[^a-z_]+/).filter((w) => w && Object.hasOwn(list, w)); return (list === ACTS && all.find((w) => Object.hasOwn(DOINGS, w))) || all[0] || ''; };
// Only what is in the lists; own: chosen by the owner, so nothing is changed to suit the story.
export function cleanDraw(draw, own = false) {
  const show = (Array.isArray(draw?.show) ? draw.show : []).map((e) => String(e).trim()).filter((e) => e && e.length <= 16).slice(0, MOST_THINGS);
  const base = { show, ...Object.fromEntries(Object.entries(LISTS).map(([key, list]) => [key, known(list, draw?.[key])])), ...(own && { own }) };
  if (!own) return base; const look = cleanLook(draw?.look, base.who || 'man'); const mate = Object.hasOwn(PEOPLE, draw?.mate?.who) ? { who: draw.mate.who, look: cleanLook(draw.mate.look, draw.mate.who), ...(Object.hasOwn(ACTS, draw.mate.act ?? '') && { act: draw.mate.act }) } : null; const of = (list, v) => (list.includes(v) ? v : '');
  return { ...base, ...(look && { look }), ...(mate && { mate }), ...(of(AIR_NAMES, draw?.air) && { air: draw.air }), ...(of(FRONT_NAMES, draw?.front) && { front: draw.front }), ...(of(HEARD, draw?.hear) && { hear: draw.hear }), ...(draw?.quiet === true && { quiet: true }), ...(draw?.simple === true && { simple: true }), ...(of(FEELINGS, draw?.feeling) && { feeling: draw.feeling }) };
}
