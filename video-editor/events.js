// What happens around the people of a line: a house on fire, a flood, a ghost, a funeral, somebody who is arrested, a child that is born. Only what the line itself says, and nothing that the owner chose is changed. No page and no 3D; event-things.js draws them.
const w = (s) => new RegExp(`\\b(?:${s})\\b`, 'i');
const EVENTS = [
  ['fire', w('nasunog|nasusunog|nagliyab|nagliliyab|natupok|may sunog|sumiklab ang (?:apoy|sunog)|on fire|burn(?:ed|t|ing) down|caught fire'), w('(?:nasunog|sunog) (?:\\S+ )?(?:ang|na) (?:\\S+ )?(?:kanin|ulam|pagkain|niluto\\w*|balat|tinapay|sinaing|isda|calories)|burn(?:ed|t) (?:the )?(?:rice|food|toast)')],
  ['flood', w('bumaha|binaha|nagbaha|baha|lumubog sa baha|flood(?:s|ed|ing)?'), w('bumaha ng|flooded with')],
  ['ghost', w('multo(?:ng)?|white lady|kaluluwa(?:ng)?|aswang|ghosts?'), w('walang (?:multo|aswang|kaluluwa)|hindi (?:\\S+ )?multo|parang multo|takot sa multo|no ghosts?|like a ghost|kaluluwa (?:ko|niya|mo)')],
  ['funeral', w('inilibing|ililibing|nilibing|libing|lamay|ibinurol|kabaong|funeral|coffin|buried'), w('kabaong na walang')],
  ['baby', w('isinilang|ipinanganak|nanganak|bagong silang|sanggol|newborn|gave birth|baby (?:boy|girl)'), w('(?:ako|siya|sila) ay (?:ipinanganak|isinilang)|ipinanganak (?:siya|ako|akong|siyang)|was born')],
  ['arrest', w('(?:nahuli|hinuli|inaresto|dinakip|nadakip|pinosasan)(?: \\S+){0,3} (?:ng|ng mga) pulis|(?:inaresto|dinakip|pinosasan) (?:siya|sila|ako)|(?:was |were |got )?arrested'), null],
  ['rainbath', w('(?:naligo|naliligo|maligo|nagtampisaw|naglaro|naglalaro|sumayaw)(?: \\S+){0,2} sa ulan|(?:played?|playing|dancing|danced) in the rain'), null],
];
export const eventOf = (say) => EVENTS.find(([, yes, no]) => yes.test(say) && !(no && no.test(say)))?.[0] || '';
const CALM = new Set(['', 'talk', 'point', 'think', 'hold', 'walk', 'cheer', 'work', 'look', 'swim', 'open']); const isInside = (at) => ['home', 'kitchen', 'school', 'office', 'hospital'].includes(at);
// Changes the scene for what happens in it. cop(): a police officer for the scene.
export function happens(stage, say, { fixed = false, cop } = {}) {
  const event = eventOf(say); if (!event) return ''; stage.event = event; const calm = CALM.has(stage.act); const act = (to) => { if (calm) stage.act = to; };
  if (event === 'fire') { act('surprised'); stage.feeling ??= 'shock'; stage.show = stage.show.filter((e) => !/🔥|🏠|🏡/u.test(e)); if (!fixed && isInside(stage.at)) stage.at = stage.spot = 'village'; }
  if (event === 'flood') { act('walk'); stage.feeling ??= 'shock'; stage.show = stage.show.filter((e) => !/🌊|💧|🏠/u.test(e)); if (!fixed && isInside(stage.at)) stage.at = stage.spot = 'village'; }
  if (event === 'ghost') { act('tremble'); stage.feeling ??= 'shock'; stage.show = stage.show.filter((e) => !/👻/u.test(e)); if (!fixed) stage.time = 'night'; }
  if (event === 'funeral') { act('sad'); stage.feeling ??= 'sad'; stage.show = stage.show.filter((e) => !/⚰|🪦|💐/u.test(e)); if (!fixed && !['church', 'graveyard', 'home'].includes(stage.spot)) stage.at = stage.spot = 'graveyard'; }
  if (event === 'baby') { act('hold'); stage.feeling ??= 'happy'; stage.show = ['👶']; }
  if (event === 'arrest') { stage.act = 'sad'; stage.feeling ??= 'sad'; stage.pair = stage.meet = true; stage.mate = 'scold'; stage.other = cop(); stage.show = []; }
  if (event === 'rainbath') { stage.act = 'dance'; stage.feeling ??= 'happy'; stage.weather = 'rain'; stage.show = stage.show.filter((e) => !/☂|☔|🌂/u.test(e)); if (!fixed && isInside(stage.at)) stage.at = stage.spot = 'street'; }
  return event;
}
// "Sila": two are seen, not one. Those who go, go one behind the other; the rest stand together.
const THEY = /\b(sila|silang|sina|kami|kaming|tayo|tayong|magkaibigan|magkakaibigan|mag-asawa|magkasintahan|magkapatid|mag-ina|mag-ama|pamilya|they|we|the couple|both of them)\b/i; const SHARED = { cheer: 'cheer', laugh: 'laugh', cry: 'cry', dance: 'dance', walk: 'walk', run: 'run', surprised: 'surprised', sad: 'sad', jump: 'jump', clap: 'clap', wave: 'wave', tremble: 'tremble', pray: 'pray', talk: '', point: '', hold: '', think: '', sing: 'clap', look: 'look' };
export function shareIt(stage, say) { if (stage.pair || !THEY.test(say) || !Object.hasOwn(SHARED, stage.act) || stage.event === 'funeral') return; stage.pair = true; stage.mate = SHARED[stage.act]; if (!['walk', 'run'].includes(stage.act)) stage.meet = true; }
