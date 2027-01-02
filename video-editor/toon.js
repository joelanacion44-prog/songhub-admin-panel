// Animated 2D scenes made on this device: no key, no queue, no cost. The words of a scene choose the place, the person and the things.
import { CARRIED, chasedByPet, FIREWORKS, goTogether, IN_WATER, inSky, isVehicle, napsAboard, ON_WHEELS, PLACE_DEEDS, petSleeps, wheelsOf } from './rides.js';
import { happens, shareIt } from './events.js';
import { comerOf, commutes, isAlone, isEerie, isWarm } from './story-sense.js';
import { aheadBloke, drawBloke, drawHost, readyBloke, setLive } from './bloke.js';
export { setLive };
import { pacer } from './breath.js';
import { drawAir, drawFront } from './air.js';
import { ambienceOf } from './ambience.js';
import { LIT, lookFor } from './style-engine.js';
import { ALIKE, doingIn, DOINGS, FACE_OF } from './doings.js';
import { keyOf } from './art.js';
import { duoOf, otherOf, PANTS, peopleIn } from './characters.js';
import { drawStage, PLACES as STAGES, looked, planStage, prepare, toOld } from './stage.js';
import { cleanLook, lookFrom } from './scene-words.js';
import { ANIMAL_ACTS, namesBeast, suffers } from './story-beasts.js';
import { dress } from './folk.js';
import { grown } from './life.js';
import { childIn } from './arrive.js';
import { beatOf } from './two-beats.js';
import { clamp } from './things.js';

const FPS = 30;
export const SIZES = { maliit: [480, 480], '9:16': [720, 1280], '16:9': [1280, 720], '1:1': [960, 960], 'tingin 9:16': [360, 640], 'tingin 16:9': [640, 360], 'tingin 1:1': [480, 480] }; // tingin: only to look at before the film is made

// First match first: [words, thing]
const WORDS = [
  [/coin|barya|sav(e|ing)|ipon/i, 'coin'], [/piggy|alkansya|ipon/i, 'bank'], [/\b(?:money|cash|bills?|pera|perang|pesos?|rich|wealth\w*|yaman|\w*yaman|kita|kinita|sweldo|salary|sahod)\b/i, 'bill'], [/stock|invest|chart|graph|growth|profit|negosyo|business|sales|benta/i, 'chart'],
  [/house|home|bahay|estate|apartment|property/i, 'house'], [/book|stud(y|ent)|learn|read|school|aral|matuto|libro|eskwela/i, 'book'], [/phone|cellphone|mobile|app|social|tiktok|facebook/i, 'phone'], [/laptop|computer|code|online|internet|desk|work|trabaho/i, 'laptop'],
  [/food|cook|kitchen|meal|rice|eat|luto|pagkain|kain|ulam|bowl|dish/i, 'food'], [/love|heart|family|puso|mahal|pamilya|couple|friend/i, 'heart'], [/\bclock|alarm|\bhours?\b|oras|araw-araw|daily|deadline|every ?day/i, 'clock'], [/car|drive|road|traffic|kotse|sasakyan|jeep/i, 'car'],
  [/fish|isda|dolphin|whale/i, 'fish'], [/boat|ship|bangka|barko|sail/i, 'boat'], [/tree|forest|plant|farm|garden|puno|halaman|bukid|gubat/i, 'tree'], [/win|trophy|success|goal|champion|panalo|tagumpay|pangarap/i, 'trophy'],
  [/idea|think|tip|secret|bright|solution|ideya|isip|sikreto/i, 'bulb'], [/gift|christmas|birthday|regalo|pasko|kaarawan/i, 'gift'], [/travel|plane|trip|vacation|airport|biyahe|lakbay/i, 'plane'], [/music|song|sing|dance|kanta|musika|sayaw/i, 'note'],
  [/gym|exercise|workout|muscle|fitness|run|ehersisyo/i, 'weight'], [/camera|photo|video|film|vlog/i, 'camera'], [/shop|buy|market|store|bili|tinda|palengke/i, 'bag'], [/water|rain|drink|tubig|ulan|inom/i, 'drop'], [/safe|protect|health|doctor|ligtas|kalusugan|ingat/i, 'shield'],
];
const PLACES = [
  [/sea|ocean|beach|boat|fish|island|dagat|isda|bangka/i, 'sea'], [/night|moon|dark|star|gabi|buwan|ghost|multo/i, 'night'], [/forest|field|farm|mountain|garden|park|tree|bukid|bundok|gubat|village|probinsya/i, 'field'],
  [/city|street|building|traffic|car|office tower|urban|lungsod|kalsada/i, 'city'], [/room|kitchen|home|house|desk|office|school|table|sofa|bahay|kusina|kwarto|laptop/i, 'room'],
];
const COLORS = [['#ffd968', '#f5c23f'], ['#8fd0ff', '#6fbcf2'], ['#ffb29c', '#ff9478'], ['#a9e8c9', '#83d6ae'], ['#d5c6ff', '#bba6f5']];

// What a scene shows. i: its number, count: of how many, story: words of all scenes, for the same person everywhere.
// style: a name from STYLES, or empty for flat. set: what the user chose for the scene, who: 'lalaki', 'babae' or 'bata' when chosen.
export const PLACE_NAMES = { ...STAGES, night: 'Gabi sa lungsod' };
export const LAYOUT_NAMES = { side: 'Nagtuturo', arc: 'Nag-iisip', hero: 'Malaking bagay', finish: 'Masaya, may confetti' };
export const THING_NAMES = { coin: 'Barya', bill: 'Pera', bank: 'Alkansya', chart: 'Paglago', house: 'Bahay', book: 'Libro', phone: 'Cellphone', laptop: 'Laptop', food: 'Pagkain', heart: 'Puso', clock: 'Orasan', car: 'Kotse', fish: 'Isda', boat: 'Bangka', tree: 'Puno', star: 'Bituin', trophy: 'Tropeo', bulb: 'Ideya', gift: 'Regalo', plane: 'Eroplano', note: 'Musika', weight: 'Ehersisyo', camera: 'Camera', bag: 'Pamimili', drop: 'Tubig', shield: 'Ligtas' };
export function planScene(scene, i, count, story = scene.picture || '', who_ = '', style = '') {
  const people = peopleIn(who_); const mine = people.lead; let who = people.who; // a character that the owner made (characters.js)
  if (scene.then) { // two sentences, two deeds, in the same place
    const { then, whole, ...one } = scene; if (!LIT.includes(style)) return planScene({ ...one, say: whole }, i, count, story, who_, style); const plan = planScene(one, i, count, story, who_, style); const d = one.draw || {}; const next = { ...then, draw: { ...then.draw, ...(d.fixed && { place: d.place, time: d.time, fixed: true }), ...(d.weather && { weather: d.weather }) } }; plan.then = planScene(next, i, count, story, who_, style); plan.then.n = plan.n + 5; return plan;
  }
  if (mine) who = scene.draw?.who === 'nobody' ? '' : mine.who;
  const { say = '', picture = '', motion = '', set = {} } = scene; const way = commutes(say) && !set.things?.length && !scene.draw?.own;
  const text = way ? picture.replace(/laptop|computer|work|office|desk/gi, '') : `${say} ${picture}`;
  const things = [...new Set(WORDS.filter(([re]) => re.test(text)).map(([, thing]) => thing))].slice(0, i ? 3 : 2); // the title is above the first scene
  if (!scene.draw?.own) for (const thing of ['star', 'bulb', 'heart']) if (things.length < 2 && !things.includes(thing)) things.push(thing);
  const place = PLACES.find(([re]) => re.test(picture))?.[1] || PLACES.find(([re]) => re.test(say))?.[1] || ['plain', 'city', 'room', 'field'][i % 4];
  const seed = [...story].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7);
  const stage = planStage(scene, i, count, story, who, seed);
  if (mine && who && !(scene.draw?.own && scene.draw.look)) { stage.person = looked({ ...stage.person, legs: PANTS[mine.pants] }, mine.look); stage.view ??= (seed + i * 3) % 7; }
  const second = people.all.length && !scene.draw?.own && !set.layout ? otherOf(people, say, scene.cast) : null; const asOwn = (c) => looked({ ...dress(c.who, seed + 13, ['woman', 'girl', 'grandmother'].includes(c.who)), legs: PANTS[c.pants] }, c.look); const asSecond = () => asOwn(second.one); const duo = second && duoOf(people, say); // others of the owner
  if (second) { stage.other = asSecond(); if (second.named && scene.cast && !scene.cast.other) scene = { ...scene, cast: { ...scene.cast, other: second.one.who, word: second.one.name } }; }
  const faceOf = (who_, more) => lookFrom(who_, (Math.imul((seed + more) ^ [...who_].reduce((n, c) => n * 31 + c.charCodeAt(0), 7), 2654435761) >>> 0)); // the same person looks the same in every scene
  const first_ = mine ? mine.look.colour : scene.cast?.life ? faceOf(scene.cast.life.born, 0).colour : ''; const apart = (look) => (look.colour === (first_ || stage.person.look?.colour) ? { ...look, colour: ['red', 'blue', 'green'].find((c) => c !== look.colour) } : look); /* by the clothes the one of the story began in, so that nobody changes when that one grows up */ // the two are told apart by their clothes
  if (LIT.includes(style) && !scene.draw?.simple) { // everybody has a face, hair and clothes, and every scene a real place seen from a side of its own
    for (const [key, more] of [['person', 0], ['other', 77]]) { const p = stage[key]; const life = scene.cast?.life; const once = more ? life?.other : life; const face = (w) => faceOf(w, more ? more + (scene.cast?.key || 0) * 53 : 0); if (p && !p.look) { const look = once && p.who === once.who && (once.who !== once.born || once.look || once.old) ? grown(face(once.born), face(p.who), { ...once, old: /^grand/.test(p.who), who: p.who }) : face(p.who); stage[key] = looked(p, more ? apart(look) : look); } }
    stage.view ??= (seed + i * 3) % 7; if (stage.spot === 'plain' && !scene.set?.place && !scene.draw?.own) stage.spot = stage.at = ['village', 'home', 'street', 'school'][seed % 4];
  }
  if (way) stage.show = [...new Set([...stage.show.filter((e) => !/💻|🖥|⌨/u.test(e)), '💼'])]; // on the way home nobody types, there is only the bag
  // On wheels, in the water or on the court: the place fits, and what one sits in is not lying about as well.
  const ownPlace = scene.draw?.own || set.place; if (LIT.includes(style)) {
    if (stage.act === 'sleep' && !scene.draw?.own && petSleeps(say)) { stage.act = 'look'; stage.dozes = true; stage.show = stage.show.filter((e) => !/[\u{1F400}-\u{1F43F}\u{1F980}-\u{1F9AE}]/u.test(e)); } stage.show = stage.show.filter((e) => !inSky(e) && !(isVehicle(e) && (CARRIED.includes(stage.act) || stage.act === 'ball')));
    if (stage.act === 'sleep' && !scene.draw?.own && napsAboard(say)) { stage.act = 'ride'; stage.naps = true; }
    if (chasedByPet(say) && !scene.draw?.own) { stage.act = 'run'; stage.chased = true; stage.show = stage.show.filter((e) => !/[\u{1F400}-\u{1F43F}\u{1F980}-\u{1F9AE}]/u.test(e)); }
    if (FIREWORKS.test(say)) { stage.fireworks = true; stage.show = stage.show.filter((e) => !/🎆|🎇|🧨/u.test(e)); if (!scene.draw?.own) { stage.time = 'night'; if (!['together', 'hug', 'dance'].includes(stage.act)) stage.act = 'cheer'; } } if (stage.act === 'sing' && !stage.show.some((e) => /🎤|🎙/u.test(e))) stage.show = ['🎤', ...stage.show]; if (stage.act === 'sell') stage.show = [];
    if (!scene.draw?.own && !stage.pair) { const two = stage.act === 'scold' && /\b(nag-?a?away|nagtata?lo|nagsi?sigawan|argu\w+|quarrel\w*)\b/i.test(say) || stage.act === 'dance' && goTogether(say) || stage.act === 'sad' && /\b(naghi?hiwalay|broke up)\b/i.test(say); if (two) { stage.pair = true; stage.mate = stage.act; } }
    const INSIDES = ['home', 'kitchen', 'school', 'office', 'hospital', 'bedroom', 'hallway', 'mansion', 'church', 'police', 'store', 'eatery', 'train', 'lobby', 'mall', 'plane', 'airport', 'cinema', 'bathroom', 'jail', 'gym', 'ship', 'bank', 'court', 'library', 'salon']; if (!ownPlace && ON_WHEELS.includes(stage.act) && (INSIDES.includes(stage.at) || INSIDES.includes(stage.spot) || ['sea', 'sky', 'space'].includes(stage.at))) stage.at = stage.spot = 'street'; if (!ownPlace && IN_WATER.includes(stage.act) && !['beach', 'river', 'boracay', 'palawan', ...(stage.act === 'swim' ? ['pool'] : [])].includes(stage.spot)) stage.at = stage.spot = 'beach'; if (!ownPlace && stage.act === 'ball') stage.at = stage.spot = 'basketball';
    if (stage.act === 'propose' && !stage.show.length) stage.show = ['💍']; if (stage.act === 'propose' && !stage.pair) { stage.pair = true; stage.mate = 'joy'; } if (CARRIED.includes(stage.act)) { stage.wheels = wheelsOf(say); const more = stage.act !== 'bike' && (goTogether(say) || stage.pair); stage.pair = more; if (more) stage.mate = { motor: 'aboard', drive: 'aboard', ride: 'ride', boat: 'aboard', swim: 'swim' }[stage.act]; }
    if (['rain', 'storm'].includes(stage.weather) && !scene.draw?.own && !stage.pair && !stage.show.length && ['talk', 'point', 'hold', 'think', 'walk'].includes(stage.act) && !INSIDES.includes(stage.at) && !/\b(basa|nabasa|walang payong|no umbrella|soaked)\b/i.test(say)) { stage.show = ['☂']; if (stage.act !== 'walk') stage.act = 'hold'; }
  }
  const cop = () => { const p = dress('man', seed + 91, false); return looked(p, cleanLook({ skin: 'tan', hair: 'short', clothes: 'polo', colour: 'blue', wear: ['cap'] }, 'man')); }; const event = LIT.includes(style) && !scene.draw?.own ? happens(stage, say, { fixed: Boolean(ownPlace), cop }) : '';
  // What the story says about the scene without a word in this line: fear, being alone, or somebody who comes.
  const told = `${story} ${say}`; const eerie = isEerie(told); const warm = isWarm(say); const outside = !['home', 'kitchen', 'school', 'office', 'hospital'].includes(stage.at); stage.alone = isAlone(say, eerie && !warm, outside && stage.time === 'night'); if (eerie && !warm) { stage.tense = 'fear'; if (stage.act === 'cheer' && !scene.draw?.own) stage.act = 'surprised'; }
  // Who speaks in this line, or lays a hand on the shoulder, is there as well: story-cast.js remembers who it is.
  if (scene.cast?.comes && scene.cast.other && !stage.pair && !scene.draw?.own && !set.layout && !['view', ...CARRIED].includes(stage.act)) { stage.pair = stage.meet = true; stage.mate = scene.cast.act; if (scene.cast.mine) stage.act = scene.cast.mine; else if (['talk', 'hold', 'point', 'think', ''].includes(stage.act)) stage.act = 'look'; }
  // Who it is that does something: the boss laughs and the one of the story is sad; the child is ill and not the mother; the stranger knocks.
  const part = event !== 'ghost' && !scene.draw?.own && !set.layout && !stage.pair && scene.cast?.other && (!scene.cast.who || mine || stage.person.who === scene.cast.who) ? (scene.cast.part === 'acts' && (/\bpala\b/i.test(say) || comerOf(say)) ? '' : scene.cast.part) : ''; // "ang nanay niya pala": both are there
  const byName = !scene.cast?.part && /^\p{Lu}[\p{L}]+$/u.test(scene.cast?.word || '') && new RegExp(`^\\S+\\s+ni\\s+(?:\\p{Lu}\\p{L}+\\s+)?${scene.cast.word}(?![\\p{L}])`, 'u').test(say); // "pinagalitan ni Ben si Carlo"
  if ((scene.cast?.part === 'agent' || byName) && !duo && stage.pair && !scene.draw?.own && !set.layout && ['scold', 'shout', 'punch', 'push'].includes(stage.act) && stage.mate !== stage.act) [stage.act, stage.mate] = [{ scold: 'sad', shout: 'ears', punch: 'hurt', push: 'stagger' }[stage.act], stage.act]; // "pinagalitan siya ng boss": the boss scolds, not the one of the story
  if (part === 'agent') { stage.pair = stage.meet = true; stage.mate = stage.act; stage.act = { laugh: 'sad', scold: 'sad', punch: 'hurt', push: 'stagger', shout: 'ears', hug: 'hug', give: 'take' }[stage.act] || 'look'; }
  if (part === 'comes') { stage.pair = stage.meet = true; stage.mate = ['cry', 'wave', 'laugh', 'look'].includes(stage.act) ? stage.act : 'talk'; stage.act = 'surprised'; }
  if (part === 'acts' && !CARRIED.includes(stage.act)) { [stage.person, stage.other] = [stage.other, stage.person]; if (['sleep', 'fall'].includes(stage.act)) { stage.pair = stage.meet = true; stage.mate = 'sad'; } }
  const comes = !stage.pair && part !== 'acts' && !scene.draw?.own && !set.layout && !['together', 'view', 'sleep', 'run', ...CARRIED].includes(stage.act) && comerOf(say); if (comes) { stage.pair = stage.meet = true; stage.mate = comes.found && warm || stage.act === 'wave' ? 'wave' : ''; const same = comes.who === stage.person.who; if (scene.cast?.other && !comes.cop) comes.who = scene.cast.other; stage.other = comes.cop ? cop() : second ? asSecond() : looked(dress(comes.who, seed + (same ? 41 : 13), ['woman', 'girl', 'grandmother'].includes(comes.who)), LIT.includes(style) ? apart(faceOf(comes.who, 77 + (scene.cast?.key || 0) * 53)) : undefined); if (comes.found && ['cheer', 'talk', 'point', 'hold', 'think', 'walk', 'look'].includes(stage.act)) stage.act = 'surprised'; }
  if (duo && !event && !CARRIED.includes(stage.act)) { [stage.person, stage.other] = duo.map(asOwn); if (!stage.pair) { stage.pair = stage.meet = true; stage.mate = stage.act === 'hug' ? 'hug' : 'talk'; } } else if (second?.named && !stage.pair && !event && LIT.includes(style) && !CARRIED.includes(stage.act) && stage.act !== 'view') { // both are called by name: both are seen
    const both = mine && new RegExp(`(?:si|sina) ${mine.name}\\s+at\\s+(?:si\\s+)?${second.one.name}|(?:si|sina) ${second.one.name}\\s+at\\s+(?:si\\s+)?${mine.name}`, 'i').test(say); const meets = scene.cast?.part !== 'acts' && ['talk', 'point', 'hold', 'think', 'look', 'work', ''].includes(stage.act);
    if (both) { if (part === 'acts') [stage.person, stage.other] = [stage.other, stage.person]; stage.pair = true; stage.mate = stage.act; } else if (meets) { stage.pair = stage.meet = true; stage.act = 'talk'; stage.mate = 'talk'; stage.guess = false; }
  }
  if (LIT.includes(style) && !scene.draw?.own && !set.layout) shareIt(stage, say);
  if (stage.wed) { const dressed = (p) => { if (!p?.look) return p; const she = ['woman', 'girl', 'grandmother', 'teacher'].includes(p.who); return looked(p, { ...p.look, clothes: she ? 'dress' : 'barong', colour: 'white', wear: (p.look.wear || []).filter((x) => x === 'glasses' || x === 'earrings' || x === 'moustache' || x === 'beard') }); }; stage.person = dressed(stage.person); stage.other = dressed(stage.other); }
  if (/\b(bangin|gusali|rooftop|cliff)\b/i.test(say) && stage.act === 'jump') stage.feeling ??= 'shock';
  stage.guess = !scene.draw?.own && !scene.draw?.act && !event && !stage.meet && !doingIn(say.toLowerCase()); // nothing told what is done here
  if (stage.guess && scene.cast?.job?.[0] && LIT.includes(style)) { [stage.act] = scene.cast.job; stage.guess = false; } // "isang labandera": she is seen at her work
  if (stage.guess && LIT.includes(style) && ['gym', 'cinema', 'plane', 'jail', 'desert'].includes(stage.spot) && ['talk', 'point', 'hold', 'think', 'cheer'].includes(stage.act) && !stage.pair && !stage.show.length) [stage.act] = PLACE_DEEDS[stage.spot]; // the likeliest deed of such a place
  // Nobody jumps for joy by himself: who is glad stands and smiles. Only a line that tells of a jump, or the owner, makes somebody jump.
  if (!scene.draw?.own && !set.layout) { if (stage.act === 'cheer' || stage.act === 'jump' && doingIn(say.toLowerCase()) !== 'jump') { stage.act = 'talk'; stage.feeling ??= 'happy'; } if (['cheer', 'jump'].includes(stage.mate)) stage.mate = 'talk'; }
  const small = LIT.includes(style) && !scene.draw?.own && !set.layout && !scene.star ? childIn(say) : ''; if (small) { stage.lifts = 'child'; stage.cargo = looked(dress(small, seed + 57, small === 'girl'), faceOf(small, 301)); stage.pair = stage.meet = false; stage.show = []; stage.act = 'take'; stage.guess = false; } // a child in the arms, not a box
  if (scene.cast?.kept && !scene.draw?.own && CARRIED.includes(stage.act)) stage.show = []; // on the motorcycle nothing old is held
  if (event === 'arrest' && scene.cast?.part === 'acts' && scene.cast.other) { const who = scene.cast.other; stage.person = second ? asSecond() : looked(dress(who, seed + 41, ['woman', 'girl', 'grandmother'].includes(who)), apart(faceOf(who, 77 + (scene.cast.key || 0) * 53))); } // "the boss was arrested": he is taken away, not the one of the story
  // How it feels: what the line says, or what is still left from the lines before. Who is somebody else than the one of the story only feels what this line says.
  const mood = LIT.includes(style) && !scene.draw?.own && !set.layout && !scene.star ? scene.cast?.mood : null; if (mood?.feel && (part !== 'acts' || mood.told)) { const face = FACE_OF[stage.act]; const free = !face || ['happy', 'plain', ...(mood.feel === 'happy' ? [] : ['doubt'])].includes(face); if (mood.feel === 'happy' ? !face : free && !['laugh', 'dance', 'sing', 'guitar', 'selfie'].includes(stage.act)) stage.feeling ??= mood.feel; }
  if (!scene.star && !scene.draw?.own && LIT.includes(style) && /\b(?:binuhat|buhat|kinarga|karga|niyakap|yakap|inakay|hawak|hinawakan|carried|picked up|grabbed|held|holding|clutch(?:ed|ing))\b/i.test(say) && namesBeast(say)) { stage.lifts = true; stage.pair = stage.meet = false; stage.show = []; stage.act = 'take'; } // the animal itself is in the arms
  if (scene.star && LIT.includes(style) && !scene.draw?.own && !set.layout) { stage.star = scene.star; stage.act = scene.star.act || (stage.act === 'together' ? 'nod' : stage.act === 'carry' ? 'walk' : ANIMAL_ACTS.includes(stage.act) ? stage.act : 'look'); if (stage.act === 'stagger') stage.act = 'scold'; stage.pair = Boolean(scene.star.with && !scene.star.with.many); stage.meet = stage.pair; stage.mate = stage.pair ? suffers(stage.act) : ''; stage.show = []; stage.wheels = ''; stage.event = ''; stage.guess = false; }
  return {
    ...stage, act: LIT.includes(style) ? stage.act : ALIKE[stage.act] || stage.act, engine: LIT.includes(style) ? lookFor(engine, { ...stage, say, seed }) : null, say, style, seed, chosen: set.things || [],
    things: set.things?.length ? set.things : things, place: set.place || scene.draw?.place ? toOld(stage.at, stage.time) : place, paper: COLORS[(seed + i) % COLORS.length],
    layout: set.layout || (i === count - 1 && count > 1 ? 'finish' : ['side', 'arc', 'hero'][i % 3]),
    camera: /pull|out|away/i.test(motion) ? 'out' : /side|left|right|pan|orbit/i.test(motion) ? 'pan' : 'in',
    who: {
      long: who ? /babae|woman|girl|grandmother|teacher|doctor/.test(who) : scene.draw ? /woman|grandmother|girl|teacher|doctor/.test(stage.person.who) : /\b(woman|girl|mother|lady|she|her|babae|nanay|ate|lola)\b/i.test(story), child: who ? /bata|boy|girl|student/.test(who) : scene.draw ? /boy|girl|student/.test(stage.person.who) : /\b(child|boy|girl|kid|bata)\b/i.test(story),
      skin: ['#c98a5e', '#b5764a', '#dca47a'][seed % 3], hair: ['#2b2026', '#4a2f24'][seed % 2], shirt: ['#ff7352', '#5b7bd6', '#3fae7c', '#ffffff'][seed % 4],
    },
  };
}

// The styles somebody can choose, besides flat.
const STYLES = Object.fromEntries(LIT.map((style) => [style, drawBloke]));

// Gets the pictures of a scene; before that a scene is drawn without its things.
export async function readyScene(plan) {
  if (plan.then) await readyScene(plan.then);
  await prepare(plan); if (LIT.includes(plan.style) && Object.hasOwn(DOINGS, plan.act) && !plan.show?.length && !plan.chosen.length) plan.items = []; // a doing brings its own things; guessed ones would only be in the way
  if (LIT.includes(plan.style)) await readyBloke(plan);
  if (plan.style && plan.items?.length && !plan.chosen.length) plan.things = plan.items.slice(0, 3).filter(keyOf);
  return plan;
}
// The picture of a scene at time t, of so many seconds.
export function drawToon(ctx, w, h, t_, seconds_, whole) {
  const [plan, t, seconds] = beatOf(whole, t_, seconds_);
  if (plan.host) { drawHost(ctx, w, h, t, plan); return; }
  if (STYLES[plan.style]) STYLES[plan.style](ctx, w, h, t, clamp(t / seconds), plan); else drawStage(ctx, w, h, t, seconds, plan);
  if (plan.air) drawAir(ctx, w, h, t, plan.air, plan.time === 'night');
  if (plan.front) drawFront(ctx, w, h, t, plan.front);
}

// Asks for that picture beforehand, so that the page does not stand still for it.
export const aheadToon = async (w, h, t_, seconds_, whole) => { const [plan, t, seconds] = beatOf(whole, t_, seconds_); if (STYLES[plan.style] && !plan.host) await aheadBloke(w, h, t, clamp(t / seconds), plan); };

// Makes the clip of a scene. onFrame(canvas, part) sees every picture; stopped() ends it early with null.
// quiet: without the sound of the place.
export const makeToon = async (plan, shape, seconds, onFrame, stopped, quiet = false) => {
  await readyScene(plan);
  const sound = quiet ? null : await ambienceOf(plan, seconds).catch((error) => { console.warn('No sound', error); return null; });
  const draw = (ctx, width, height, time) => drawToon(ctx, width, height, time, seconds, plan);
  if (STYLES[plan.style] && !plan.host) draw.ahead = (width, height, time) => aheadToon(width, height, time, seconds, plan); // the chip works while the page goes on
  return filmOf(draw, shape, seconds, onFrame, stopped, sound);
};
// Works over every finished frame of the films that begin from now on; null: nothing. See thrill.js.
let lens = null;
export const setLens = (next) => { lens = next; };
// How the worlds of the scenes that are planned from now on are lit: { look, light, dark } of style-engine.js, or null.
let engine = null;
export const setEngine = (next) => { engine = next; };
// How clear the films are that begin from now on: the short side in points, 720 to 2160. A device that cannot draw so much, or needs too long for a picture, goes one step down by itself and stays there.
const STEPS_ = [[2160, 3, 450], [1440, 2, 380], [1080, 1.5, 320]]; let steps = []; let drawn = 720; const phone = () => /Android|iPhone|iPad/i.test(navigator.userAgent) || (navigator.deviceMemory || 8) < 6;
export const setClear = (to) => { const want = Number(to) || 720; steps = STEPS_.filter(([side]) => side <= want && !(side > 1440 && phone())); }; // a telephone draws up to 1440 and the Export makes the rest: 4K needs more memory than its chip has for a 3D picture
export const drawnAt = () => drawn;
class Slow extends Error {}
// Any drawing as a video. draw(ctx, width, height, time) paints one frame.
export async function filmOf(...args) {
  while (steps.length) { const [side, scale, most] = steps[0]; try { const film = await filmAt(scale, most, ...args); drawn = side; return film; } catch (error) { if (!(error instanceof Slow)) console.warn(`Not at ${side}`, error); steps = steps.slice(1); } }
  drawn = 720; return filmAt(1, 0, ...args);
}
async function filmAt(scale, most, draw, shape, seconds, onFrame, stopped, sound = null) {
  if (!('VideoEncoder' in window)) throw new Error('Hindi kaya ng browser na ito ang animation. Gamitin ang bagong Brave, Chrome o Edge.');
  const over = lens; setLive(false); // a film waits for every picture
  const mb = await import('./vendor/mediabunny.js');
  const [width, height] = SIZES[shape].map((n) => Math.round((n * scale) / 2) * 2);
  const bitrate = Math.round(scale > 1 ? 14e6 * (scale / 1.5) ** 1.5 : 6e6);
  if (!await mb.canEncodeVideo('avc', { width, height, bitrate })) throw scale > 1 ? new Slow() : new Error('Hindi kaya ng device na ito ang gumawa ng MP4.');
  const canvas = Object.assign(document.createElement('canvas'), { width, height });
  const ctx = canvas.getContext('2d');
  const target = new mb.BufferTarget();
  const output = new mb.Output({ format: new mb.Mp4OutputFormat({ fastStart: 'in-memory' }), target });
  const video = new mb.CanvasSource(canvas, { codec: 'avc', bitrate });
  output.addVideoTrack(video, { frameRate: FPS });
  let voice = null;
  if (sound) {
    const kind = { numberOfChannels: 2, sampleRate: sound.sampleRate, bitrate: 128e3 };
    const codec = await mb.canEncodeAudio('aac', kind) ? 'aac' : await mb.canEncodeAudio('opus', kind) ? 'opus' : '';
    if (codec) { voice = new mb.AudioBufferSource({ codec, bitrate: kind.bitrate }); output.addAudioTrack(voice); }
  }
  await output.start();
  try {
    if (voice) { await voice.add(sound); voice.close(); }
    const frames = Math.round(seconds * FPS);
    let began = 0;
    const rest = pacer();
    let shown = 0;
    let next = null; // the picture after this one, already asked for
    for (let i = 0; i < frames; i++) {
      if (i === 3) began = performance.now(); // the first ones load things
      if (scale > 1 && i === 15 && (performance.now() - began) / 12 > most) throw new Slow();
      if (stopped()) { await output.cancel(); return null; }
      if (draw.ahead) await (next || draw.ahead(width, height, i / FPS));
      await draw(ctx, width, height, i / FPS);
      if (draw.ahead && i + 1 < frames) { next = draw.ahead(width, height, (i + 1) / FPS); next.catch(() => {}); }
      over?.(ctx, width, height, i / FPS);
      await video.add(i / FPS, 1 / FPS);
      if (performance.now() - shown > (document.hidden ? 1000 : 120)) { onFrame(canvas, i / frames); shown = performance.now(); }
      await rest(); // the page answers in between
    }
    await output.finalize();
  } catch (error) {
    if (output.state !== 'finalized') await output.cancel().catch(() => {});
    throw error;
  }
  return new Blob([target.buffer], { type: 'video/mp4' });
}
