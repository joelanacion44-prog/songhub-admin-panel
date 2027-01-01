// What happens around the people of a line: a house on fire, a flood, a ghost, a funeral, somebody who is arrested, a child that is born. Only what the line itself says, and nothing that the owner chose is changed. No page and no 3D; event-things.js draws them.
import { arrivalIn } from './arrive.js';
import { isVehicle } from './rides.js';

const INDOORS = new Set(['home', 'kitchen', 'school', 'office', 'hospital', 'bedroom', 'hallway', 'mansion', 'church', 'police', 'store', 'eatery', 'mall', 'cinema', 'bathroom', 'jail', 'gym', 'bank', 'court', 'library', 'salon', 'airport', 'lab', 'haunted']);
const w = (s) => new RegExp(`\\b(?:${s})\\b`, 'i');
const EVENTS = [
  ['fire', w('nasunog|nasusunog|nagliyab|nagliliyab|natupok|may sunog|sumiklab ang (?:apoy|sunog)|on fire|burn(?:ed|t|ing) down|caught fire'), w('(?:nasunog|sunog) (?:\\S+ )?(?:ang|na) (?:\\S+ )?(?:kanin|ulam|pagkain|niluto\\w*|balat|tinapay|sinaing|isda|calories)|burn(?:ed|t) (?:the )?(?:rice|food|toast)')],
  ['flood', w('bumaha|binaha|nagbaha|baha|lumubog sa baha|flood(?:s|ed|ing)?'), w('bumaha ng|flooded with')],
  ['ghost', w('multo(?:ng)?|white lady|kaluluwa(?:ng)?|aswang|ghosts?|(?:wala|walang)(?: itong| siyang)? mukha|no face|faceless'), w('walang (?:multo|aswang|kaluluwa)|hindi (?:\\S+ )?multo|parang multo|takot sa multo|no ghosts?|like a ghost|kaluluwa (?:ko|niya|mo)')],
  ['funeral', w('inilibing|ililibing|nilibing|libing|lamay|ibinurol|kabaong|funeral|coffin|buried'), w('kabaong na walang')],
  ['baby', w('isinilang|ipinanganak|nanganak|bagong silang|sanggol|newborn|gave birth|baby (?:boy|girl)'), w('(?:ako|siya|sila) ay (?:ipinanganak|isinilang)|ipinanganak (?:siya|ako|akong|siyang)|was born')],
  ['arrest', w('(?:nahuli|hinuli|inaresto|dinakip|nadakip|pinosasan)(?: \\S+){0,3} (?:ng|ng mga) pulis|(?:inaresto|dinakip|pinosasan) (?:siya|sila|ako)|(?:was |were |got )?arrested'), null],
  ['crash', w('nabangga|nabunggo|bumangga|nabundol|naaksidente|nagkabanggaan|nagbanggaan|crash(?:ed|es)?(?! of (?:waves|thunder|the waves))|car accident'), w('nabangga (?:\\S+ )?(?:sa|ang) (?:pinto|mesa|pader|balikat)|waves? crash\\w*|crash\\w* (?:waves|thunder|on the shore)|crash of')],
  ['wedding', w('nagpakasal|ikinasal|ikakasal|kinasal|araw ng kasal|kasal nila|got married|wedding|married (?:him|her)'), w('(?:hindi|ayaw|gusto|bago) (?:\\S+ ){0,3}(?:magpakasal|kasal|ikinasal)')],
  ['treasure', w('kayamanan|baul ng ginto|gintong nakabaon|treasure|chest of gold'), w('kayamanan (?:ang|ay)|ang tunay na kayamanan|true treasure')],
  ['quake', w('lumindol|lumilindol|lindol|earthquake'), null], ['bolt', w('kinidlatan|kumidlat|tinamaan ng kidlat|kidlat|lightning'), w('parang kidlat|kasimbilis ng kidlat|like lightning')],
  ['rainbath', w('(?:naligo|naliligo|maligo|nagtampisaw|naglaro|naglalaro|sumayaw)(?: \\S+){0,2} sa ulan|(?:played?|playing|dancing|danced) in the rain'), null],
];
export const eventOf = (say) => EVENTS.find(([, yes, no]) => yes.test(say) && !(no && no.test(say)))?.[0] || '';
const CALM = new Set(['', 'talk', 'point', 'think', 'hold', 'walk', 'cheer', 'work', 'look', 'swim', 'open', 'drive', 'motor', 'ride']); const isInside = (at) => ['home', 'kitchen', 'school', 'office', 'hospital'].includes(at);
// Changes the scene for what happens in it. cop(): a police officer for the scene.
export function happens(stage, say, { fixed = false, cop } = {}) {
  const event = eventOf(say) || (arrivalIn(say) ? 'arrive' : ''); if (!event) return '';
  if (event === 'arrive') { stage.arrives = arrivalIn(say); stage.event = event; stage.show = stage.show.filter((e) => !isVehicle(e)); if (['drive', 'motor', 'ride', 'walk', 'talk', 'point', 'hold', 'think', 'work', 'stand_up', ''].includes(stage.act)) stage.act = 'look'; stage.wheels = ''; if (!fixed && (INDOORS.has(stage.spot) || INDOORS.has(stage.at))) { const sick = stage.spot === 'hospital' || stage.arrives.kind === 'ambulance' && stage.at === 'hospital'; stage.at = stage.spot = sick ? 'street' : 'village'; } return event; } stage.event = event; const calm = CALM.has(stage.act); const act = (to) => { if (calm) stage.act = to; };
  if (event === 'fire') { act('surprised'); stage.feeling ??= 'shock'; stage.show = stage.show.filter((e) => !/🔥|🏠|🏡/u.test(e)); if (!fixed && isInside(stage.at)) stage.at = stage.spot = 'village'; }
  if (event === 'flood') { act('walk'); stage.feeling ??= 'shock'; stage.show = stage.show.filter((e) => !/🌊|💧|🏠/u.test(e)); if (!fixed && isInside(stage.at)) stage.at = stage.spot = 'village'; }
  if (event === 'ghost') { act('tremble'); stage.feeling ??= 'shock'; stage.show = stage.show.filter((e) => !/👻/u.test(e)); if (!fixed) stage.time = 'night'; }
  if (event === 'funeral') { act('sad'); stage.feeling ??= 'sad'; stage.show = stage.show.filter((e) => !/⚰|🪦|💐/u.test(e)); if (!fixed && !['church', 'graveyard', 'home'].includes(stage.spot)) stage.at = stage.spot = 'graveyard'; }
  if (event === 'baby') { act('hold'); stage.feeling ??= 'happy'; stage.show = ['👶']; }
  if (event === 'arrest') { stage.act = 'sad'; stage.feeling ??= 'sad'; stage.pair = stage.meet = true; stage.mate = 'scold'; stage.other = cop(); stage.show = []; }
  if (event === 'crash') { act('surprised'); stage.feeling ??= 'shock'; stage.show = []; stage.wheels = ''; if (!fixed && (isInside(stage.at) || !['street', 'city', 'edsa', 'terminal'].includes(stage.spot))) stage.at = stage.spot = 'street'; if (['drive', 'motor', 'ride'].includes(stage.act)) stage.act = 'surprised'; }
  if (event === 'wedding') { stage.act = 'cheer'; stage.feeling ??= 'happy'; stage.pair = stage.meet = true; stage.mate = 'cheer'; stage.show = []; stage.wed = true; if (!fixed && isInside(stage.at) && stage.spot !== 'church') stage.at = stage.spot = 'church'; }
  if (event === 'treasure') { if (calm) stage.act = 'cheer'; stage.feeling ??= 'happy'; stage.show = []; }
  if (event === 'quake') { act('hide'); stage.feeling ??= 'shock'; }
  if (event === 'bolt') { act('surprised'); stage.feeling ??= 'shock'; stage.weather = stage.weather === 'clear' ? 'storm' : stage.weather; stage.show = stage.show.filter((e) => !/⚡|🌳|🌩/u.test(e)); if (!fixed && isInside(stage.at)) stage.at = stage.spot = 'village'; }
  if (event === 'rainbath') { stage.act = 'dance'; stage.feeling ??= 'happy'; stage.weather = 'rain'; stage.show = stage.show.filter((e) => !/☂|☔|🌂/u.test(e)); if (!fixed && isInside(stage.at)) stage.at = stage.spot = 'street'; }
  return event;
}
// "Sila": two are seen, not one. Those who go, go one behind the other; the rest stand together.
const THEY = /\b(sila|silang|sina|kami|kaming|tayo|tayong|magkaibigan|magkakaibigan|mag-asawa|magkasintahan|magkapatid|mag-ina|mag-ama|pamilya|they|we|the couple|both of them)\b/i; const SHARED = { cheer: 'cheer', laugh: 'laugh', cry: 'cry', dance: 'dance', walk: 'walk', run: 'run', surprised: 'surprised', sad: 'sad', jump: 'jump', clap: 'clap', wave: 'wave', tremble: 'tremble', pray: 'pray', talk: '', point: '', hold: '', think: '', sing: 'clap', look: 'look' };
export function shareIt(stage, say) { if (stage.pair || !THEY.test(say) || !Object.hasOwn(SHARED, stage.act) || stage.event === 'funeral') return; stage.pair = true; stage.mate = SHARED[stage.act]; if (!['walk', 'run'].includes(stage.act)) stage.meet = true; }
