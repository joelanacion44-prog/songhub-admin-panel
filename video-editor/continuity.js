// The scenes of one story belong together: when a line names no place, the person is still where they were; when it names no hour, it is still that hour. Before, a line without a place got one by its number, and the story jumped from the street to a village to a home. No page here.
import { doingIn } from './doings.js';
import { hasNight, placeIn } from './stage.js';
import { castOf, jobOf } from './story-cast.js';

const INSIDE = new Set(['home', 'kitchen', 'bedroom', 'bathroom', 'school', 'office', 'hospital', 'mansion', 'church', 'police', 'store', 'eatery', 'mall', 'cinema', 'gym', 'bank', 'court', 'library', 'salon', 'airport', 'jail', 'hallway', 'lab']);
const HOUSE = ['home', 'bedroom', 'kitchen', 'bathroom', 'mansion'];
// Deeds that belong somewhere: [where it fits, where it goes otherwise]. The story goes back afterwards to where it was.
const BELONGS = { brush: [['bathroom'], 'bathroom'], comb: [['bathroom', 'bedroom', 'salon'], 'bedroom'], wake: [['bedroom', 'hospital'], 'bedroom'], sleep: [['bedroom', 'home', 'hospital', 'plane', 'train', 'park', 'haunted'], 'bedroom'], cook: [['kitchen', 'eatery'], 'kitchen'], game: [[...HOUSE, 'mall'], 'bedroom'], sew: [HOUSE, 'home'], lift: [['gym'], 'gym'], dig: [['farm', 'village', 'graveyard', 'forest', 'beach'], 'farm'], sprinkle: [['village', 'farm', 'park'], 'village'], toss: [['street', 'city', 'village', 'kitchen'], 'street'], grill: [['village', 'beach', 'park', 'street'], 'village'], type: [['office', ...HOUSE, 'library', 'school'], 'office'], speech: [['school', 'court', 'church', 'office', 'city'], 'school'], sell: [['market', 'street', 'store', 'fair', 'terminal'], 'market'] };
const HOMEWARD = /\b(umuwi|uuwi|umuuwi|pauwi|nakauwi|pag-?uwi|pagdating sa bahay|went home|came home|returned home)\b/i; const DOOR = /\b(?:sa pinto|ang pinto|at the door|the door)\b/i; const WET = /\b(?:sa ulan|sa gitna ng ulan|sa daan|in the rain)\b/i; const OUT = /\b(lumabas|lumalabas|umalis ng bahay|went out(?:side)?|left the house)\b/i;
const MORNING = /\b(kinabukasan|kinaumagahan|umaga|umagang|tanghali|hapon|sumikat ang araw|next (?:day|morning)|in the morning|noon)\b/i;
const INDOOR_FAMILY = /\b(bahay|nanay|tatay|pamilya|anak|asawa|lola|lolo|kapatid|mother|father|family|wife|husband|house|home)\b/i;
// scenes: [{ say, picture, draw }]. Gives for each one { place, time }, or null for a scene that says or was given both itself.
export function followed(scenes) {
  const told = scenes.map((s) => (s.set?.place ? null : s.draw?.place || placeIn(`${s.say || ''}`) || placeIn(s.picture || '') || '')); const all = scenes.map((s) => s.say || '').join(' ');
  let base = jobOf(String(scenes[0]?.say || ''))?.[1] || told.slice(0, 3).find(Boolean) || (INDOOR_FAMILY.test(all) ? 'home' : ['home', 'street', 'village'][[...all].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7) % 3]); let home = told.find((p) => HOUSE.includes(p)) || 'home'; let time = scenes.find((s) => s.draw?.time)?.draw.time || 'day';
  return scenes.map((s, i) => {
    const say = String(s.say || ''); if (s.draw?.own || s.set?.place) { if (s.draw?.place) base = s.draw.place; if (s.draw?.time) time = s.draw.time; return null; }
    const night = hasNight(`${s.picture || ''} ${say}`); if (s.draw?.time) time = s.draw.time; else if (MORNING.test(say)) time = 'day'; else if (night) time = night;
    let place = told[i]; if (place) { base = place; if (HOUSE.includes(place)) home = place; } else { const wet = WET.test(say) && INSIDE.has(base) ? 'street' : ''; if (HOMEWARD.test(say) || DOOR.test(say) && !INSIDE.has(base)) base = home; else if (OUT.test(say) && INSIDE.has(base)) base = 'street'; const own = BELONGS[doingIn(say.toLowerCase())]; place = wet || (HOMEWARD.test(say) && WET.test(say) ? 'street' : own && !own[0].includes(base) ? own[1] : base); }
    return { place, time };
  });
}
const kept = new WeakMap();
// The scene i of a list with what follows from the ones before it. What a line or its owner says itself is never changed.
export function inStory(scenes, i) {
  if (!kept.has(scenes)) kept.set(scenes, [followed(scenes), castOf(scenes)]); const [from, cast] = kept.get(scenes).map((all) => all[i]); const s = scenes[i]; if (!from) return { ...s, cast };
  return { ...s, cast, draw: { weather: '', act: '', ...s.draw, show: s.draw?.show?.length ? s.draw.show : cast.show, who: s.draw?.who || cast.who, place: s.draw?.place || from.place, time: s.draw?.time || from.time } };
}
