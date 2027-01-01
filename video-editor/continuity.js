// The scenes of one story belong together: when a line names no place, the person is still where they were; when it names no hour, it is still that hour. Before, a line without a place got one by its number, and the story jumped from the street to a village to a home. No page here.
import { doingIn } from './doings.js';
import { hasNight, placeIn } from './stage.js';
import { castEnglish } from './english-cast.js';
import { lifeOf } from './life.js';
import { moodsOf } from './mood.js';
import { writtenInEnglish } from './spoken-order.js';
import { halves, sensible } from './two-beats.js';
import { beastsOf } from './story-beasts.js';
import { castOf, jobOf, leadOf } from './story-cast.js';

const INSIDE = new Set(['home', 'kitchen', 'bedroom', 'bathroom', 'school', 'office', 'hospital', 'mansion', 'church', 'police', 'store', 'eatery', 'mall', 'cinema', 'gym', 'bank', 'court', 'library', 'salon', 'airport', 'jail', 'hallway', 'lab']);
const HOUSE = ['home', 'bedroom', 'kitchen', 'bathroom', 'mansion'];
// Deeds that belong somewhere: [where it fits, where it goes otherwise]. The story goes back afterwards to where it was.
const BELONGS = { brush: [['bathroom'], 'bathroom'], comb: [['bathroom', 'bedroom', 'salon'], 'bedroom'], wake: [['bedroom', 'hospital'], 'bedroom'], sleep: [['bedroom', 'home', 'hospital', 'plane', 'train', 'park', 'haunted'], 'bedroom'], cook: [['kitchen', 'eatery'], 'kitchen'], game: [[...HOUSE, 'mall'], 'bedroom'], sew: [HOUSE, 'home'], lift: [['gym'], 'gym'], dig: [['farm', 'village', 'graveyard', 'forest', 'beach'], 'farm'], sprinkle: [['village', 'farm', 'park'], 'village'], toss: [['street', 'city', 'village', 'kitchen'], 'street'], grill: [['village', 'beach', 'park', 'street'], 'village'], type: [['office', ...HOUSE, 'library', 'school'], 'office'], speech: [['school', 'court', 'church', 'office', 'city'], 'school'], sell: [['market', 'street', 'store', 'fair', 'terminal'], 'market'] };
const COOKS = /\b(?:mag|nag|ni|i)?-?luto|niluluto|ulam|cook/i; const HABIT = /\b(?:gabi-gabi|tuwing gabi|every night|araw-araw|umaga at gabi)\b/i; const ANEW = /^\s*(?:isang (?:araw|umaga|hapon)|ngayon|makalipas|lumipas|pagkatapos|pagkaraan|mula noon|sa huli|one day|today|now|years? later)\b/i;
const HOMEWARD = /\b(umuwi|uuwi|umuuwi|pauwi|nakauwi|pag-?uwi|pagdating sa bahay|went home|came home|returned home)\b/i; const DOOR = /\b(?:sa pinto|ang pinto|at the door|the door)\b/i; const WET = /\b(?:sa ulan|sa gitna ng ulan|sa daan|in the rain)\b/i; const OUT = /\b(lumabas|lumalabas|umalis ng bahay|went out(?:side)?|left the house)\b/i;
const MORNING = /\b(kinabukasan|kinaumagahan|umaga|umagang|tanghali|hapon|sumikat ang araw|next (?:day|morning)|in the morning|noon)\b/i;
const INDOOR_FAMILY = /\b(bahay|nanay|tatay|pamilya|anak|asawa|lola|lolo|kapatid|mother|father|family|wife|husband|house|home)\b/i;
// The sea of the drawings is the bottom of it. Who is on a boat stands on deck, and who is only near the water on the beach.
const onWater = (place, text) => (place !== 'sea' || /\b(?:underwater|under the sea|dive[sd]?|diving|coral|ocean floor|sumisid|sisid|ilalim ng (?:dagat|tubig)|lumubog)\b/i.test(text) ? place : /\b(?:boat|ship|aboard|sail\w*|crew|deck|captain|bangka|barko|lantsa|naglayag|kapitan)\b/i.test(text) ? 'ship' : 'beach');
const wetPlace = (say, base) => (WET.test(say) && INSIDE.has(base) ? 'street' : base);
// scenes: [{ say, picture, draw }]. Gives for each one { place, time }, or null for a scene that says or was given both itself.
export function followed(scenes, life = null) {
  const told = scenes.map((s) => (s.set?.place ? null : s.draw?.place || placeIn(`${s.say || ''}`) || placeIn(s.picture || '') || '')); const all = scenes.map((s) => s.say || '').join(' ');
  let base = jobOf(String(scenes[0]?.say || ''))?.[1] || told.slice(0, 3).find(Boolean) || (INDOOR_FAMILY.test(all) ? 'home' : ['home', 'street', 'village'][[...all].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7) % 3]); let first = base; let home = told.find((p) => HOUSE.includes(p)) || 'home'; let time = scenes.find((s) => s.draw?.time)?.draw.time || 'day';
  return scenes.map((s, i) => {
    const say = String(s.say || ''); if (s.draw?.own || s.set?.place) { if (s.draw?.place) base = s.draw.place; if (s.draw?.time) time = s.draw.time; return null; }
    const night = hasNight(`${s.picture || ''} ${say}`); if (s.draw?.time) time = s.draw.time; else if (MORNING.test(say) || ANEW.test(say) && !night) time = 'day'; else if (night && !HABIT.test(say)) time = night; const hour = HABIT.test(say) && night && !s.draw?.time ? night : time; if (life?.[i]?.jump) first = life[i].place || told[i] || first; if (life?.[i]?.place && !told[i] && (life[i].jump || life[i].place !== life[i - 1]?.place)) base = first = life[i].place; else if (ANEW.test(say) && !told[i]) base = first;
    let place = told[i]; if (place) { if (!(place === 'kitchen' && !s.draw?.place && !/\b(?:kusina|kitchen)\b/i.test(say) && COOKS.test(say))) base = place; if (HOUSE.includes(place)) home = place; } else { const wet = WET.test(say) && INSIDE.has(base) ? 'street' : ''; if (HOMEWARD.test(say) || DOOR.test(say) && !INSIDE.has(base)) base = home; else if (OUT.test(say) && INSIDE.has(base)) base = 'street'; const own = BELONGS[doingIn(say.toLowerCase())]; place = wet || (HOMEWARD.test(say) && WET.test(say) ? 'street' : own && !own[0].includes(base) ? own[1] : base); }
    return { place, time: hour, base: told[i] || wetPlace(say, base) };
  });
}
// A scene of an English story: who it is and what they do comes from the line itself, since the AI that writes the scenes gives a deed a new face now and then.
function inEnglish(s, cast, from) {
  const d = s.draw || {}; const where = { place: d.place || from.place, time: d.time || from.time }; if (cast.star) return { ...s, cast, star: cast.star, draw: { weather: '', act: '', ...d, show: [], who: d.who || '', ...where, place: d.place || from.base || from.place } };
  return { ...s, cast, draw: { weather: '', act: '', ...d, ...(cast.deed && { act: cast.deed }), ...(cast.deed === 'talk' && !cast.comes && { sure: true }), ...(cast.feeling && !d.feeling && { feeling: cast.feeling }), show: cast.show.length && !cast.kept ? [...new Set([...cast.show, ...(d.show || [])])].slice(0, 3) : d.show?.length ? d.show : cast.show, who: d.who === 'nobody' ? d.who : cast.who || d.who || '', ...where } };
}
const kept = new WeakMap();
// The scene i of a list with what follows from the ones before it. What a line or its owner says itself is never changed.
function lineOf(scenes, i) {
  if (!kept.has(scenes)) { const says = scenes.map((s) => String(s.say || '')); const told = writtenInEnglish(says) ? castEnglish(says, scenes.map((s) => s.draw?.who || '')) : null; const wilds = told ? [] : beastsOf(says, Boolean(leadOf(says.slice(0, 1)))) || []; const people = told ? castOf(scenes).map((c, k) => ({ ...c, ...told[k], show: told[k].part === 'acts' && c.kept ? [] : c.show })) : castOf(scenes); const life = wilds.length ? null : lifeOf(says, ['boy', 'girl', 'student'].includes(scenes[0]?.draw?.who) && !/^grand/.test(people[0]?.who || '') ? scenes[0].draw.who : people[0]?.who, { mine: (k) => people[k].part !== 'acts', others: people.map((c) => ({ who: c.other, word: c.word })) }); const moods = moodsOf(says); kept.set(scenes, [followed(scenes, life), people.map((p, k) => ({ ...p, mood: moods[k] })).map((c, k) => (life ? { ...c, who: life[k].who, ...(life[k].other && { other: life[k].other.who }), life: life[k] } : c)), wilds]); } const [from, human, wild] = kept.get(scenes).map((all) => all[i]); const s = scenes[i]; if (human.english && from) return inEnglish(s, human, from); const cast = wild ? { ...human, who: wild.who, other: '', part: '', comes: false, job: null } : human; if (!from) return { ...s, cast }; if (wild?.star) return { ...s, cast, star: wild.star, draw: { weather: '', act: '', ...s.draw, show: [], who: s.draw?.who || '', place: s.draw?.place || from.base || from.place, time: s.draw?.time || from.time } };
  return { ...s, cast, draw: { weather: '', act: '', ...s.draw, show: cast.show.length && !cast.kept ? [...new Set([...cast.show, ...(s.draw?.show || [])])].slice(0, 3) : s.draw?.show?.length ? s.draw.show : cast.show, who: cast.life && s.draw?.who !== 'nobody' ? cast.who : s.draw?.who || cast.who, place: s.draw?.place || from.place, time: s.draw?.time || from.time } };
}
// Every scene as the lines it is made of: two when it has two sentences. The deed that the AI wrote goes to the sentence that tells it.
const spread = new WeakMap();
function linesOf(scenes) {
  if (spread.has(scenes)) return spread.get(scenes); const lines = []; const at = scenes.map((s) => {
    const from = lines.length; const two = s.draw?.own || s.set?.place || s.set?.layout || s.draw?.simple ? null : halves(s.say); const d = s.draw ? { ...s.draw, show: sensible(s.draw.show || [], s.say), place: s.draw.own ? s.draw.place : onWater(s.draw.place, `${s.say} ${s.picture || ''}`) } : s.draw; if (!two) { lines.push(d && !d.own ? { ...s, draw: d } : s); return [from]; }
    const [a, b] = two; const act = d?.act || ''; const later = act && doingIn(b.toLowerCase()) === act && doingIn(a.toLowerCase()) !== act; lines.push({ ...s, say: a, whole: s.say, ...(d && { draw: { ...d, act: later ? '' : act } }) }, { ...s, say: b, picture: '', ...(d && { draw: { ...d, act: later ? act : '', show: [] } }) }); return [from, from + 1]; });
  spread.set(scenes, { lines, at }); return spread.get(scenes);
}
export function inStory(scenes, i) { const { lines, at } = linesOf(scenes); const [a, b] = at[i]; const one = lineOf(lines, a); return b === undefined ? one : { ...one, whole: scenes[i].say, then: lineOf(lines, b) }; }
