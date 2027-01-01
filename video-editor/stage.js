// The flat drawn scenes: a place with its hour and weather, people who do what the line says, and the things it is about.
// The script names them (scene.draw); without that they are read from the words.
import { doingIn } from './doings.js';
import { bring, guess, keyOf, kindOf, loadArt, stamp } from './art.js';
import { dress, folk } from './folk.js';
import { CLOTH, HAIRS, SKINS } from './komiks-cast.js';
import { NEAR, PEOPLE, PLACES, REAL } from './scene-words.js';
import { box, clamp, ease, oval, pop } from './things.js';

export { PLACES };

const { abs, floor, max, min, sin, PI } = Math;
const INSIDE = new Set(['home', 'kitchen', 'school', 'office', 'hospital']);
const OLD = { room: 'home', field: 'farm', sea: 'beach', night: 'city' }; // names of older scenes, and of the other styles
export const toOld = (place, time) => (time === 'night' && !INSIDE.has(place) ? 'night' : { home: 'room', kitchen: 'room', school: 'room', office: 'room', hospital: 'room', market: 'city', street: 'city', city: 'city', village: 'field', farm: 'field', forest: 'field', mountain: 'field', beach: 'sea', sea: 'sea', sky: 'sea', space: 'night', plain: 'plain' }[place]);

const has = (list, v) => (list.includes(v) ? v : '');
const WHERE = [
  ['pool', /\b(swimming ?pool|(?:sa|the|by the) pool)\b/], ['zoo', /\b(zoo|zoological)\b/], ['library', /\b(library|aklatan|silid-?aklatan)\b/], ['salon', /\b(salon|parlor|barberya|barber ?shop|pagupitan)\b/], ['court', /\b(korte|hukuman|husgado|courtroom|courthouse|hukom)\b/], ['bank', /\b(bangko|bank teller|(?:the|a) bank)\b/],
  ['mall', /\b(mall|shopping (?:mall|center)|department store)\b/], ['airport', /\b(airport|paliparan|piloto|pilot|landed the plane)\b/], ['plane', /\b((?:loob|sakay|nakasakay|sumakay) (?:\S+ )?(?:ng|sa) eroplano|inside (?:a|the) (?:air)?plane|on (?:a|the) (?:air)?plane|flight attendant)\b/], ['desert', /\b(disyerto|desert|sahara)\b/], ['cinema', /\b(sinehan|cinema|movie theat(?:er|re))\b/], ['fair', /\b(perya|peryahan|karnabal|carnival|amusement park|ferris wheel)\b/], ['park', /\b(parke|palaruan|playground|(?:the|a) park)\b/], ['bathroom', /\b(banyo|kubeta|palikuran|cr|comfort room|bathroom|toilet|shower)\b/], ['jail', /\b(selda|rehas|kulungan|bilangguan|prison cell|jail|prison)\b/], ['gym', /\b(gym|nag-?gym|workout)\b/], ['ship', /\b(barko|ferry|cruise|(?:the|a) ship)\b/], ['site', /\b(construction|ginagawang gusali)\b/],
  ['obby', /\b(obby|parkour|obstacle course)\b/], ['lobby', /\b(game lobby|roblox lobby|spawn|tycoon)\b/], ['store', /\b(sari-?sari|convenience store|small store)\b/], ['eatery', /\b(restaurant|restawran|restoran|carinderia|karinderya|karenderia|eatery|diner|kainan)\b/], ['bedroom', /\b(bedroom|kuwarto|kwarto|silid|kama)\b/], ['mansion', /\b(mansion|palace|grand hall|mansyon|palasyo|hacienda)\b/], ['church', /\b(church|chapel|altar|simbahan|kapilya|kasalan)\b/], ['police', /\b(police station|precinct|presinto)\b/], ['basketball', /\b(basketball|court side|liga)\b/], ['terminal', /\b(terminal|bus stop|jeepney stop|paradahan|sakayan)\b/], ['graveyard', /\b(graveyards?|cemetery|sementeryo|libingan|nitso|puntod)\b/], ['haunted', /\b(haunted|abandoned house|lumang bahay|multo)\b/], ['rooftop', /\b(rooftop|bubungan)\b/], ['hallway', /\b(hallway|corridor|pasilyo)\b/], ['train', /\b(train|subway|tren|mrt|lrt)\b/], ['lab', /\b(laboratory|laboratoryo)\b/], ['river', /\b(river|creek|ilog|sapa|tulay)\b/], ['cave', /\b(caves?|cavern|kuweba|yungib)\b/],
  ['space', /\b(outer space|spaces?hip|astronaut|planets?|galaxy|kalawakan|planeta)\b/], ['sea', /\b(underwater|coral|ocean floor|ilalim ng dagat)\b/], ['kitchen', /\b(kitchen|stove|cook(s|ing)?|saucepan|counter ?top|kusina|luto|magluto|niluluto|kawali|ulam)\b/],
  ['market', /\b(market|grocery|stall|vendor|palengke|tindahan|tindera|mamimili|bilihin)\b/], ['hospital', /\b(hospital|clinic|doctor|nurse|ospital|doktor|gamot)\b/], ['school', /\b(school|classroom|student|blackboard|paaralan|eskwela|klase|guro)\b/], ['park', /\b(sa ilalim ng (?:buwan|mga bituin)|under the (?:moon|stars|moonlight))\b/], ['office', /\b(lobby|keyboard|office|laptop|meeting|opisina|negosyo)\b/],
  ['beach', /\b(beach|shore|seaside|sea|ocean|boat|island|fisherman|dagat|baybay|isla|bangka|mangingisda|isda)\b/], ['forest', /\b(forest|jungle|woods|gubat|kagubatan)\b/], ['mountain', /\b(mountains?|cliff|volcano|bundok|bulkan)\b/], ['farm', /\b(farm(er|land)?|rice fields?|plantation|crops?|garden|bukid|bukirin|sakahan|taniman|palayan|magsasaka)\b/],
  ['village', /\b(village|barrio|hut|nipa|province|baryo|barangay|kubo|probinsya|nayon)\b/], ['street', /\b(kariton|kanto|bangketa|street|road|sidewalk|lane|kalye|kalsada|daan)\b/], ['city', /\b(city|cityscape|skyline|buildings?|traffic|lungsod|siyudad)\b/], ['home', /\b(home|house|living room|bedroom|sofa|bahay|sala|kwarto|kuwarto|tahanan)\b/], ['sky', /\b(sky|clouds?|flying|langit|ulap|lumilipad)\b/],
];
const first = (rules, text) => rules.find(([, words]) => words.test(text))?.[0] || '';
// 'night', 'sunset' or nothing.
export const hasNight = (text) => (/\b(night|moonlit|gabi|gabing|kinagabihan|kagabi|hatinggabi|madaling-?araw)\b/i.test(text) ? 'night' : /\b(sunset|dusk|dapithapon|takipsilim)\b/i.test(text) ? 'sunset' : '');
export const placeIn = (text) => first(WHERE, text.toLowerCase().replace(/\b(?:after|before|from) school\b|\bpagkatapos ng (?:klase|eskwela)\b|\babout (?:the |a )?\w+|\btungkol sa \S+/g, ' '));
const WHOM = [['grandmother', /\b(grandmother|old woman|elderly woman|lola)\b/], ['grandfather', /\b(grandfather|old man|elderly man|lolo)\b/], ['farmer', /\b(farmer|magsasaka)\b/], ['cook', /\b(chef|kusinero|kusinera)\b/], ['teacher', /\b(teacher|guro|titser)\b/], ['student', /\b(student|estudyante|mag-aaral)\b/], ['doctor', /\b(doctor|nurse|doktor|nars)\b/], ['worker', /\b(construction|engineer|karpintero|manggagawa)\b/],
  ['girl', /\b(girl|dalaginding)\b/], ['boy', /\b(boy|child|kid|bata|batang)\b/], ['woman', /\b(woman|mother|lady|she|her|babae|nanay|ate|ina|tita)\b/], ['man', /\b(man|father|he|his|lalaki|tatay|kuya|ama|tito)\b/]];
const DOES = [['cheer', /\b(celebrat\w*|cheer\w*|win\w*|happy|joy\w*|masaya|tagumpay|panalo|yehey)\b/], ['sad', /\b(sad\w*|cry\w*|worried|lonely|malungkot|umiyak|umiiyak|problema|hirap)\b/], ['surprised', /\b(surprised?|shocked|amazed|wow|gulat|nagulat|grabe)\b/], ['think', /\b(think\w*|wonder\w*|ponder\w*|bakit|nagtataka|naisip|iniisip|isipin)\b/], ['walk', /\b(walk\w*|run\w*|travel\w*|journey|naglakad|naglalakad|pumunta|lumakad|tumakbo|biyahe)\b/],
  ['work', /\b(cook\w*|stir\w*|chop\w*|mak(e|ing)|build\w*|writ\w*|typing|gumawa|luto|ihalo|igisa|hiwain|isulat|gawin)\b/], ['hold', /\b(hold\w*|show\w*|hawak|ipakita|kunin)\b/], ['together', /\b(together|family|friends|couple|pamilya|magkaibigan|kaibigan|magkasama)\b/]];

// A real place that the line names wins over the general one it belongs to: "sa paanan ng Mayon" is not just any mountain.
const known = (place, text, own) => { const named = Object.keys(REAL).find((id) => REAL[id].test(text)); const given = has(Object.keys(PLACES), place); return named && !own && (!given || given === NEAR[named] || ['mountain', 'city', 'street', 'beach', 'church', 'village', 'farm', 'river', 'sea'].includes(given)) ? named : given; };
// Everything about the scene that does not need the pictures. text: say and picture.
export function planStage({ say = '', picture = '', draw = null, set = {}, cast = null }, i, count, story, who, seed) {
  const text = `${picture} ${say}`.toLowerCase();
  const d = draw || {};
  const wet = /\b(rain\w*|umuulan|ulan)\b/.test(text) || d.show?.some((e) => /🌧|☔|⛈/u.test(e));
  const at = set.place ? OLD[set.place] || has(Object.keys(PLACES), set.place) || 'plain' : known(d.place, text, d.own) || first(WHERE, text) || ['street', 'village', 'home', 'city'][(seed + i) % 4];
  const time = set.place === 'night' || (at === 'haunted' && !d.fixed) ? 'night' : has(['day', 'sunset', 'night'], d.time) || hasNight(text) || 'day';
  const weather = d.weather && d.weather !== 'clear' ? d.weather : /\b(rainbow|bahaghari)\b/.test(text) ? 'rainbow' : /\b(storm|bagyo|kidlat)\b/.test(text) ? 'storm' : wet ? 'rain' : 'clear';
  const chosen = { lalaki: 'man', babae: 'woman', bata: 'boy' }[who] || has(Object.keys(PEOPLE), who);
  const lead = first(WHOM, story.toLowerCase()) || ['woman', 'man'][seed % 2];
  const role = d.who || '';
  const one = chosen || (role && role !== 'nobody' ? role : lead);
  const layout = { side: 'point', arc: 'think', hero: 'view', finish: 'cheer' }[set.layout];
  let act = layout || ((d.own || d.sure) && d.act) || (['', 'talk', 'work', 'hold', 'walk', 'point', 'think', 'sad'].includes(d.act || '') && doingIn(say.toLowerCase())) || d.act || doingIn(text) || first(DOES, text) || ['talk', 'point', 'hold'][i % 3];
  if (!layout && !chosen && (role === 'nobody' || (!draw && /\b(close-?up|overhead view|wide view)\b/.test(text) && i % 2 === 1))) act = 'view';
  if (act === 'work' && at === 'sky' && !d.own) act = 'point';
  const female = /\b(woman|mother|she|her|girl|babae|nanay|lola|ate)\b/i.test(story);
  return { at: NEAR[at] || at, spot: at, time, weather, act, n: i, seed, ...(d.look && { view: (seed + i * 3) % 7 }), text: `${picture} ${say}`, show: d.show || [], kept: Boolean(d.own), person: looked(dress(one, seed, female), d.look), ...(d.air && { air: d.air }), ...(d.front && { front: d.front }), ...(d.hear && { hear: d.hear }), ...(d.quiet && { quiet: true }), ...(d.feeling && { feeling: d.feeling }), ...((d.mate || act === 'hug' || act === 'punch' || act === 'push' && ONE.test(say.toLowerCase()) || act === 'shout' && ONE.test(say.toLowerCase()) || SCOLDS.test(say.toLowerCase()) && act === 'scold') && { pair: true, mate: act === 'hug' ? 'hug' : !d.mate && MATES[act] ? MATES[act] : d.mate ? d.mate.act || '' : 'sad' }), other: d.mate ? looked(dress(d.mate.who, seed + 13, !female), d.mate.look) : dress(cast?.other || { man: 'woman', woman: 'man', boy: 'grandmother', girl: 'grandmother', grandmother: 'girl', grandfather: 'boy' }[one] || 'woman', seed + 13, !female), colors: ROOMS[(seed + (INSIDE.has(at) ? 0 : i)) % ROOMS.length] };
}
const MATES = { punch: 'hurt', push: 'stagger', shout: 'ears' }; const ONE = /\b(itinulak|tinulak|sinigawan|sumigaw|shouted at|pushed)\b.*\b(si|kay|siya|ang (?:lalaki|babae|bata|kaibigan|kapatid|anak|nanay|tatay|kaaway)|sa (?:lalaki|babae|bata|kaibigan|kapatid|anak)|him|her|the (?:man|woman|boy|girl))\b/; // what the other one does because of it
const SCOLDS = /\b(pinagalitan|sinigawan|scold\w*|yell(?:s|ed|ing) at)\b/; // somebody is scolded, so somebody stands there
// The look of a character for the flat people; the ink cartoon reads the look itself.
export function looked(p, look) {
  if (!look) return p; const [skin, shade] = SKINS[look.skin]; const wears = (x) => look.wear.includes(x); const hair = { wavy: 'long', bob: 'long', long: 'long', ponytail: 'tails', pigtails: 'tails', bun: 'bun', bald: 'bald' }[look.hair] || 'short';
  return { ...p, look, skin, shade, hair, ink: HAIRS[look.hair_colour][0], top: CLOTH[look.colour], grey: false, glasses: wears('glasses'), cap: wears('cap'), hat: wears('straw_hat') ? 'straw' : ['cook', 'hard'].includes(p.hat) ? p.hat : '', check: look.clothes === 'checkered', skirt: ['dress', 'duster'].includes(look.clothes), coat: look.clothes === 'coat', straps: false };
}
const ROOMS = [['#ffdf8e', '#f7c65b'], ['#bfe0ff', '#93c6f5'], ['#ffcbb8', '#ffa98d'], ['#c3efd8', '#93dcb8'], ['#e0d4ff', '#c0adf7']];
// What stands in a place besides the things of the line.
const EXTRAS = {
  home: ['🛋', '🖼', '🪴'], kitchen: ['🫙', '🍽', '🧂'], school: ['📚', '🌍', '🍎'], office: ['🖥', '🪴', '📈'], market: ['🍅', '🍌', '🐟', '🥭', '🥬', '🍍'], hospital: ['🛏', '🩺'], street: ['🚗', '🌳'], city: ['🚌', '🚗'], village: ['🛖', '🌴', '🐔'],
  farm: ['🌾', '🌳', '🚜'], forest: ['🌳', '🌲', '🍄', '🌿'], mountain: ['🌲'], beach: ['🌴', '🐚', '⛵'], sea: ['🪸', '🐠', '🐟'], sky: ['🐦'], space: ['🪐', '⭐'], plain: [],
};
export const ICONS = { coin: '🪙', bill: '💵', bank: '🐷', chart: '📈', house: '🏠', book: '📖', phone: '📱', laptop: '💻', food: '🍲', heart: '❤', clock: '⏰', car: '🚗', fish: '🐟', boat: '⛵', tree: '🌳', star: '⭐', trophy: '🏆', bulb: '💡', gift: '🎁', plane: '✈', note: '🎵', weight: '🏋', camera: '📷', bag: '🛍', drop: '💧', shield: '🛡' };
// On a farm grows what the scene is about.
async function crops(plan) { plan.crop = plan.items.find((k) => /[🍍🌽🍅🥕🍆🥔🥬🍓🍉🥦🌶🌻🌹🌷🍇]/u.test(k)); return plan.crop; }
// Fetches the pictures and settles what is shown. Until then the scene has no things.
export async function prepare(plan) {
  if (plan.items) return plan;
  await loadArt();
  const own = (plan.chosen || []).map((n) => keyOf(ICONS[n] || n)).filter(Boolean);
  const named = plan.show.map(keyOf).filter(Boolean);
  let list = own.length ? own : named.length || plan.kept ? named : guess(plan.text.replace(/\bpuno(?:ng)? (?:ng|na)\b/gi, ' ')).map(keyOf).filter((k) => !/[🚗🚙🚕🚌]/u.test(k) || /\b(?:kotse|sasakyan|taxi|bus|car|drive|drayber|daan|trapiko)\b/i.test(plan.text));
  if (!list.length && !plan.kept) list = (plan.things || []).map((n) => keyOf(ICONS[n] || '')).filter(Boolean);
  plan.items = [...new Set(list)].filter((k) => !(k === '🌈' && plan.weather === 'rainbow')).slice(0, 4); // that one is in the sky
  if (plan.at === 'farm' && !(await crops(plan))) plan.crop = keyOf('🌾');
  await bring([...plan.items, ...(EXTRAS[plan.at] || []).map(keyOf), keyOf('🌙'), keyOf('🪙')]);
  return plan;
}

/* ---------- places ---------- */

const SKY = { day: ['#63b9f7', '#d8f1ff'], sunset: ['#f9785c', '#ffdf9e'], night: ['#141845', '#4a4a9c'], wet: ['#7c8fa8', '#c3ced9'] };
const shade = (ctx, y0, y1, a, b) => { const g = ctx.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, a); g.addColorStop(1, b); return g; };
const fill = (ctx, color, x, y, w, h) => { ctx.fillStyle = color; ctx.fillRect(x, y, w, h); };
function cloud(ctx, x, y, s, color = '#fff') { for (const [dx, dy, r] of [[-58, 8, 34], [-18, -14, 46], [32, -4, 40], [68, 12, 28]]) oval(ctx, x + dx * s, y + dy * s, r * 1.2 * s, r * s, color); box(ctx, x - 92 * s, y + 6 * s, 186 * s, 34 * s, color, 17 * s); }
function hills(ctx, W, y, high, color, shift, n = 3) { ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(-200, y + 40); for (let i = 0; i <= n * 8; i++) { const x = -200 + ((W + 400) * i) / (n * 8); ctx.lineTo(x, y - high * (0.55 + 0.45 * sin((x + shift) * 0.0062 * n))); } ctx.lineTo(W + 200, y + 40); ctx.fill(); }
function peak(ctx, x, y, w, h, color, dark, snow) {
  ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(x - w / 2, y); ctx.lineTo(x, y - h); ctx.lineTo(x + w / 2, y); ctx.fill();
  ctx.fillStyle = dark; ctx.beginPath(); ctx.moveTo(x, y - h); ctx.lineTo(x + w / 2, y); ctx.lineTo(x + w * 0.08, y); ctx.fill();
  if (snow) { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(x, y - h); ctx.lineTo(x - w * 0.13, y - h * 0.74); ctx.lineTo(x - w * 0.04, y - h * 0.8); ctx.lineTo(x + w * 0.03, y - h * 0.72); ctx.lineTo(x + w * 0.13, y - h * 0.74); ctx.fill(); }
}
function blocks(ctx, W, G, night, color, tall, off, n) {
  for (let i = 0; i < n; i++) {
    const w = (W + 300) / n;
    const x = -150 + i * w + off;
    const h = tall * (0.55 + ((i * 47 + n * 13) % 45) / 100);
    box(ctx, x, G - h, w - 14, h + 10, color, 6);
    if (i % 3 === 0) box(ctx, x + w * 0.3, G - h - 30, 12, 34, color);
    for (let y = G - h + 22; y < G - 36; y += 42) for (let k = 0; k < 3; k++) box(ctx, x + (0.13 + k * 0.27) * w, y, w * 0.15, 22, (i * 7 + floor(y) + k * 3) % 4 ? (night ? 'rgba(255,255,255,.12)' : 'rgba(255,255,255,.4)') : night ? '#ffe28a' : 'rgba(255,255,255,.75)', 3);
  }
}
const tile = (ctx, key, list, y, size, scroll, W, sway = 0, t = 0) => { for (const [i, x] of list.entries()) stamp(ctx, key, ((((x * W - scroll) % (W + 300)) + W + 450) % (W + 300)) - 150, y - size * 0.46, size, sway * sin(t * 1.3 + i)); };

function outside(ctx, plan, W, H, G, t, scroll) {
  const { at, time, weather } = plan;
  const night = time === 'night' || at === 'space';
  const wet = weather === 'rain' || weather === 'storm';
  const [a, b] = night ? SKY.night : wet ? SKY.wet : SKY[time];
  fill(ctx, shade(ctx, -200, G, a, b), -400, -400, W + 800, G + 420);
  if (night) {
    for (let i = 0; i < 60; i++) oval(ctx, (i * 197.3) % (W + 100) - 50, (i * 83.7) % (G * 0.8), 1.6 + (i % 3), 1.6 + (i % 3), `rgba(255,255,255,${0.4 + 0.45 * sin(t * 2 + i)})`);
    if (at !== 'space') stamp(ctx, keyOf('🌙'), W * 0.8, G * 0.2, 130, -0.1);
  } else if (!wet && !plan.items?.some((k) => /[☀🌞]/u.test(k))) { const y = time === 'sunset' ? G * 0.6 : G * 0.2; oval(ctx, W * 0.8, y, 118 + sin(t) * 5, 118 + sin(t) * 5, 'rgba(255,240,180,.35)'); oval(ctx, W * 0.8, y, 76, 76, time === 'sunset' ? '#ffd27a' : '#ffe07a'); }
  if (weather === 'rainbow') ['#ff6b6b', '#ffb14d', '#ffe66d', '#6bd88f', '#5fb4ff', '#a585ff'].forEach((c, i) => { Object.assign(ctx, { strokeStyle: c, lineWidth: 24, globalAlpha: 0.75 }); ctx.beginPath(); ctx.arc(W * 0.46, G * 0.98, max(300, W * 0.62) - i * 24, PI, PI + PI * ease(t / 1.6)); ctx.stroke(); ctx.globalAlpha = 1; });
  const cloudy = wet ? '#8d9bb0' : night ? 'rgba(130,130,200,.4)' : time === 'sunset' ? '#ffe9d2' : '#ffffff';
  if (at !== 'space') for (let i = 0; i < (wet ? 6 : 3); i++) cloud(ctx, ((i * 0.41 + 0.1 + t * 0.008) % 1.3 - 0.15) * W, G * (0.13 + 0.11 * (i % 3)), 0.75 + (i % 2) * 0.35, cloudy);
  const green = night ? ['#2b3f6b', '#22345c', '#1b2b4d'] : time === 'sunset' ? ['#c9a05c', '#a8904f', '#7d8a48'] : ['#a5e0b4', '#7fd098', '#57bd7e'];
  const floorOf = (color, dark) => { fill(ctx, shade(ctx, G, H, color, dark), -400, G, W + 800, H - G + 400); };
  if (at === 'city' || at === 'street' || at === 'market') {
    blocks(ctx, W, G, night, night ? '#2b2d6b' : '#a9c9ea', 430, -scroll * 0.15, 8);
    blocks(ctx, W, G, night, night ? '#383a85' : '#7fa9d8', 270, 40 - scroll * 0.3, 6);
    floorOf(night ? '#3a3a5e' : '#6b6776', night ? '#26264a' : '#4d4a58');
    fill(ctx, night ? '#5a5a86' : '#c9c4cf', -400, G - 4, W + 800, 40);
    for (let i = -1; i < 8; i++) box(ctx, i * 220 - (scroll % 220), G + 132, 110, 14, '#ffe08a', 4);
    if (at === 'street') { tile(ctx, keyOf('🌳'), [0.06, 0.95], G + 8, 250, scroll * 0.7, W, 0.01, t); for (const x of [0.32, 0.86]) { const px = ((((x * W - scroll) % (W + 300)) + W + 450) % (W + 300)) - 150; box(ctx, px - 5, G - 330, 10, 335, '#4b4b66'); box(ctx, px - 6, G - 336, 62, 10, '#4b4b66', 5); if (night) oval(ctx, px + 50, G - 310, 44, 44, 'rgba(255,230,140,.3)'); oval(ctx, px + 50, G - 322, 16, 12, night ? '#ffe28a' : '#fff'); } }
    if (at === 'city') { const x = ((t * 150) % (W + 700)) - 350; stamp(ctx, keyOf('🚌'), x, G + 70, 190, 0, true); stamp(ctx, keyOf('🚗'), W - x * 1.2, G + 170, 170); }
    if (at === 'market') {
      const w = min(W * 0.96, 760); const x = (W - w) / 2;
      box(ctx, x + 12, G - 560, 14, 560, '#8a5a36'); box(ctx, x + w - 26, G - 560, 14, 560, '#8a5a36');
      fill(ctx, 'rgba(120,70,50,.35)', x + 24, G - 490, w - 48, 480);
      ['🥭', '🍌', '🥬', '🍅', '🍍', '🐟'].forEach((e, i) => { const bx = x + 90 + ((w - 180) * (i % 3)) / 2; const by = G - 330 + floor(i / 3) * 130; for (const k of [-34, 0, 34]) stamp(ctx, keyOf(e), bx + k, by - 34 - (k ? 0 : 22), 76); box(ctx, bx - 78, by - 14, 156, 40, '#b8793f', 8); box(ctx, bx - 78, by - 2, 156, 6, '#99602d'); });
      const n = 9; for (let i = 0; i < n; i++) { const s = w / n; ctx.fillStyle = i % 2 ? '#fff' : '#ff6f59'; ctx.beginPath(); ctx.roundRect(x + i * s, G - 610, s + 1, 110, [0, 0, s / 2, s / 2]); ctx.fill(); }
    }
  } else if (at === 'space') {
    stamp(ctx, keyOf('🪐'), W * 0.78, G * 0.24, 230, 0.1 + sin(t * 0.3) * 0.05);
    floorOf('#8f8bb8', '#5b5790'); for (let i = 0; i < 9; i++) oval(ctx, (i * 173) % W, G + 40 + ((i * 97) % 260), 46, 13, 'rgba(60,55,110,.45)');
  } else if (at === 'sea') {
    fill(ctx, shade(ctx, -200, H, '#59c8ec', '#0f5a94'), -400, -400, W + 800, H + 800);
    for (let i = 0; i < 5; i++) { ctx.fillStyle = 'rgba(255,255,255,.07)'; ctx.beginPath(); const x = W * (0.05 + i * 0.22) + sin(t * 0.5 + i) * 20; ctx.moveTo(x, -200); ctx.lineTo(x + 90, -200); ctx.lineTo(x + 10, G + 60); ctx.lineTo(x - 170, G + 60); ctx.fill(); }
    fill(ctx, shade(ctx, G, H, '#ecd49a', '#b99a5c'), -400, G, W + 800, H); tile(ctx, keyOf('🪸'), [0.07, 0.93, 0.5], G + 20, 170, scroll * 0.6, W, 0.03, t);
    stamp(ctx, keyOf('🐠'), W - ((t * 60) % (W + 200)) + 100, G * 0.34 + sin(t * 2) * 12, 96); stamp(ctx, keyOf('🐟'), ((t * 46 + 200) % (W + 200)) - 100, G * 0.2 + sin(t * 1.6) * 10, 80, 0, true);
    for (let i = 0; i < 16; i++) { const y = G - ((t * (50 + (i % 4) * 16) + i * 91) % (G + 60)); Object.assign(ctx, { strokeStyle: 'rgba(255,255,255,.55)', lineWidth: 3 }); ctx.beginPath(); ctx.arc((i * 139) % W + sin(t * 2 + i) * 9, y, 5 + (i % 4) * 3, 0, 7); ctx.stroke(); }
  } else if (at === 'beach') {
    fill(ctx, shade(ctx, G - 170, G, night ? '#1f3d78' : '#2f9fd8', night ? '#2b5796' : '#7fd6ee'), -400, G - 170, W + 800, 190);
    for (let i = 0; i < 12; i++) box(ctx, ((i * 0.23 + t * 0.018 * (i % 2 ? 1 : -1) + 1) % 1.2 - 0.1) * W, G - 150 + (i % 4) * 34, 90, 6, 'rgba(255,255,255,.6)', 3);
    stamp(ctx, keyOf('⛵'), W * 0.24 + sin(t * 0.4) * 30, G - 190 + sin(t * 1.8) * 4, 120, sin(t * 1.5) * 0.05);
    floorOf(night ? '#8a7f9c' : '#f7dfa4', night ? '#645c80' : '#e3bf78');
    ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.beginPath(); ctx.moveTo(-400, G - 6); for (let x = -400; x <= W + 400; x += 40) ctx.lineTo(x, G + 10 + sin(x * 0.018 + t * 1.6) * 9); ctx.lineTo(W + 400, G - 6); ctx.fill();
    tile(ctx, keyOf('🌴'), [0.02, 0.99], G + 50, 420, scroll * 0.7, W, 0.02, t); stamp(ctx, keyOf('🐚'), W * 0.84, G + 150, 60);
  } else if (at === 'sky') {
    for (let i = 0; i < 9; i++) cloud(ctx, ((i * 0.31 + 1.3 - t * 0.03 * (1 + (i % 3))) % 1.5 - 0.2) * W, G * (0.35 + (i % 5) * 0.16), 1 + (i % 3) * 0.4, i % 2 ? '#fff' : '#eef8ff');
    for (let i = 0; i < 9; i++) cloud(ctx, i * 130 - 60 + sin(t * 0.5 + i) * 10, G + 50 + (i % 2) * 26, 1.7, i % 2 ? '#fff' : '#e8f4ff'); fill(ctx, '#f4faff', -400, G + 100, W + 800, H);
    stamp(ctx, keyOf('🐦'), ((t * 70) % (W + 200)) - 100, G * 0.3 + sin(t * 3) * 16, 90, 0, true);
  } else if (at === 'plain') {
    const [base, dark] = plan.colors; fill(ctx, shade(ctx, -200, G, base, base), -400, -400, W + 800, G + 420); ctx.fillStyle = dark; ctx.globalAlpha = 0.55; for (let i = 0; i < 12; i++) { const r = (i * PI) / 6 + t * 0.06; ctx.beginPath(); ctx.moveTo(W / 2, G - 300); ctx.arc(W / 2, G - 300, W + H, r, r + PI / 12); ctx.fill(); } ctx.globalAlpha = 1; floorOf(dark, dark);
  } else {
    if (at === 'mountain') { const k = night ? ['#39427a', '#2d3566'] : ['#8fa6c9', '#6f88b0']; peak(ctx, W * 0.2, G - 60, 560, 480, k[0], k[1], true); peak(ctx, W * 0.75, G - 50, 700, 620, k[0], k[1], true); }
    hills(ctx, W, G - 70, 170, green[0], 100 + scroll * 0.2, 2);
    hills(ctx, W, G - 30, 110, green[1], 500 + scroll * 0.35, 3);
    if (at === 'forest') { for (const [i, x] of [0.02, 0.2, 0.4, 0.6, 0.82, 1].entries()) stamp(ctx, keyOf(i % 2 ? '🌲' : '🌳'), x * W - scroll * 0.3, G - 200, 360); fill(ctx, night ? 'rgba(15,25,60,.4)' : 'rgba(190,235,200,.35)', -400, G - 420, W + 800, 430); }
    floorOf(green[2], night ? '#14203c' : time === 'sunset' ? '#5c6b38' : '#38975f');
    if (at === 'forest') { tile(ctx, keyOf('🌳'), [0.0, 1.0], G + 40, 520, scroll * 0.8, W, 0.01, t); tile(ctx, keyOf('🍄'), [0.16, 0.88], G + 130, 70, scroll, W); tile(ctx, keyOf('🌿'), [0.05, 0.74], G + 60, 100, scroll, W, 0.05, t); }
    if (at === 'mountain') tile(ctx, keyOf('🌲'), [0.02, 0.14, 0.9, 1], G + 14, 230, scroll * 0.7, W, 0.01, t);
    if (at === 'village') { stamp(ctx, keyOf('🛖'), W * 0.16 - scroll * 0.6, G - 120, 330); stamp(ctx, keyOf('🛖'), W * 0.9 - scroll * 0.6, G - 90, 260); stamp(ctx, keyOf('🌴'), W * 0.99 - scroll * 0.6, G - 190, 460, sin(t) * 0.015); stamp(ctx, keyOf('🐔'), W * 0.88 + sin(t * 0.6) * 24, G + 96 - abs(sin(t * 5)) * 5, 84, 0, sin(t * 0.6 + 1.6) > 0); }
    if (at === 'farm') { stamp(ctx, keyOf('🚜'), W * 0.85 + sin(t * 0.3) * 30, G - 58, 170); for (let r = 0; r < 3; r++) for (let i = 0; i < 9; i++) stamp(ctx, plan.crop || keyOf('🌾'), i * (W / 7) - 40 + r * 46 - (scroll % (W / 7)), G + (plan.crop === '🌾' ? 60 : 96) + r * 105, (plan.crop === '🌾' ? 120 : 78) + r * 14, sin(t * 1.6 + i + r) * 0.06); }
  }
}

function inside(ctx, plan, W, H, G, t) {
  const { at, colors: [base, dark], time, weather } = plan;
  const night = time === 'night';
  fill(ctx, shade(ctx, 0, G, base, night ? dark : base), -400, -400, W + 800, G + 420);
  ctx.globalAlpha = 0.28; for (let i = -3; i < W / 90 + 3; i++) fill(ctx, dark, i * 90, -400, 4, G + 400); ctx.globalAlpha = 1;
  const floor2 = { kitchen: ['#e9e2da', '#cfc4b8'], hospital: ['#dfe9ee', '#c3d3da'] }[at] || ['#b97a4b', '#94592f'];
  fill(ctx, shade(ctx, G, H, floor2[0], floor2[1]), -400, G, W + 800, H);
  ctx.globalAlpha = 0.35; for (let i = -4; i < 9; i++) { ctx.strokeStyle = floor2[1]; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(W / 2 + i * 130, G); ctx.lineTo(W / 2 + i * 330, H + 60); ctx.stroke(); } ctx.globalAlpha = 1;
  fill(ctx, '#fff', -400, G - 22, W + 800, 22); fill(ctx, 'rgba(0,0,0,.12)', -400, G - 3, W + 800, 4);
  const pane = (x, y, w, h) => {
    box(ctx, x - 14, y - 14, w + 28, h + 28, '#fff', 10);
    ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
    const wet = weather === 'rain' || weather === 'storm';
    fill(ctx, shade(ctx, y, y + h, ...(night ? SKY.night : wet ? SKY.wet : SKY[time])), x, y, w, h);
    if (night) stamp(ctx, keyOf('🌙'), x + w * 0.7, y + h * 0.3, 60); else cloud(ctx, x + ((t * 9) % (w + 160)) - 60, y + h * 0.35, 0.6);
    if (wet) { Object.assign(ctx, { strokeStyle: 'rgba(230,245,255,.8)', lineWidth: 3 }); for (let i = 0; i < 26; i++) { const px = x + ((i * 53) % w); const py = y + ((t * 520 + i * 71) % (h + 40)) - 30; ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px - 5, py + 26); ctx.stroke(); } }
    ctx.restore();
    box(ctx, x + w / 2 - 5, y, 10, h, '#fff'); box(ctx, x, y + h / 2 - 5, w, 10, '#fff');
  };
  const right = W / 2 + min(W * 0.5, 460);
  const left = W / 2 - min(W * 0.5, 460);
  if (at === 'home') { pane(right - 250, G - 590, 200, 210); stamp(ctx, keyOf('🖼'), left + 130, G - 520, 170); stamp(ctx, keyOf('🛋'), left + 170, G - 96, 330); stamp(ctx, keyOf('🪴'), right - 60, G - 78, 190); }
  if (at === 'kitchen') {
    pane(W / 2 - 100, G - 600, 200, 190);
    for (const x of [left + 10, right - 200]) { box(ctx, x, G - 650, 190, 170, '#fff8ee', 10); box(ctx, x + 92, G - 640, 5, 150, '#e2d3bf'); oval(ctx, x + 80, G - 560, 6, 6, '#c49a63'); oval(ctx, x + 110, G - 560, 6, 6, '#c49a63'); box(ctx, x, G - 420, 190, 12, '#c98d55', 4); }
    stamp(ctx, keyOf('🫙'), left + 60, G - 455, 80); stamp(ctx, keyOf('🧂'), left + 140, G - 450, 66); stamp(ctx, keyOf('🍽'), right - 110, G - 460, 96);
    box(ctx, -400, G - 220, W + 800, 210, '#f6efe4'); for (let i = -2; i < 9; i++) box(ctx, i * 170 + 10, G - 190, 150, 164, '#ffffff', 10); box(ctx, -400, G - 240, W + 800, 26, '#c98d55', 6);
  }
  if (at === 'school') { box(ctx, W / 2 - min(330, W * 0.44), G - 640, min(660, W * 0.88), 300, '#a86f3e', 12); box(ctx, W / 2 - min(312, W * 0.42), G - 622, min(624, W * 0.84), 264, '#2f6b56', 6); Object.assign(ctx, { strokeStyle: 'rgba(255,255,255,.55)', lineWidth: 6, lineCap: 'round' }); for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(W / 2 - 250, G - 570 + i * 48); ctx.lineTo(W / 2 - 250 + [330, 240, 390, 160][i] * ease((t - i * 0.5) / 0.9), G - 570 + i * 48); ctx.stroke(); } stamp(ctx, keyOf('🌍'), right - 80, G - 90, 150); stamp(ctx, keyOf('📚'), left + 80, G - 66, 150); }
  if (at === 'office') { pane(left + 40, G - 600, 210, 200); stamp(ctx, keyOf('📈'), right - 130, G - 520, 170); stamp(ctx, keyOf('🪴'), left + 60, G - 86, 190); }
  if (at === 'hospital') { box(ctx, W / 2 - 60, G - 640, 120, 120, '#fff', 16); box(ctx, W / 2 - 16, G - 622, 32, 84, '#ff6b6b', 5); box(ctx, W / 2 - 42, G - 596, 84, 32, '#ff6b6b', 5); pane(right - 220, G - 560, 170, 170); stamp(ctx, keyOf('🛏'), left + 160, G - 90, 300); }
}

/* ---------- the things ---------- */

const SIZES = { '🐜': 110, '🐝': 110, '🦋': 120, '🐞': 100, '🕷': 110, '🐌': 110, '🐛': 110, '🦟': 90, '🐁': 120, '🐀': 130, '🐦': 130, '🐥': 110, '🐤': 110, '🐸': 130, '🦎': 130, '🐈': 170, '🐕': 190, '🐔': 170, '🐓': 180, '🦆': 160, '🐇': 150, '🐐': 220, '🐖': 220, '🐄': 300, '🐃': 320, '🐎': 320, '🐘': 380, '🦒': 420, '🦖': 420, '🦕': 420, '🐅': 280, '🦁': 280, '🐻': 260, '🌳': 400, '🌲': 400, '🌴': 420, '🌾': 170, '🌱': 150, '🌿': 160, '🌵': 220, '🍄': 150, '🚲': 230, '🛵': 230, '🏍': 240, '🚜': 290, '🏝': 380 };
const sizeOf = (key) => SIZES[key] || { a: 210, y: 130, w: 220, p: 200, f: 180, v: 300, b: 400, l: 430, s: 220 }[kindOf(key)] || 180;
const HOT = /🍲|🍳|🍜|🍚|☕|🍵|🍛|🥘|🍝|🫕|🍞|🍗/u;
const stands = (key, indoors = false) => (indoors ? 'ap' : 'apvbl').includes(kindOf(key));
function steam(ctx, x, y, t) { Object.assign(ctx, { lineWidth: 9, lineCap: 'round' }); for (let i = -1; i < 2; i++) { const u = (t * 0.55 + i * 0.33 + 1) % 1; ctx.strokeStyle = `rgba(255,255,255,${0.75 * sin(u * PI)})`; ctx.beginPath(); for (let k = 0; k < 7; k++) { const py = y - u * 80 - k * 9; ctx.lineTo(x + i * 28 + sin(k * 0.9 + t * 3 + i) * 9, py); } ctx.stroke(); } }
function burst(ctx, x, y, r, age) { if (age < 0 || age > 0.45) return; const p = age / 0.45; Object.assign(ctx, { strokeStyle: `rgba(255,255,255,${1 - p})`, lineWidth: 9 * (1 - p) + 2, lineCap: 'round' }); for (let i = 0; i < 10; i++) { const a = (i * PI) / 5; ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * r * (0.62 + p * 0.3), y + sin(a) * r * (0.62 + p * 0.3)); ctx.lineTo(x + Math.cos(a) * r * (0.75 + p * 0.55), y + sin(a) * r * (0.75 + p * 0.55)); ctx.stroke(); } }
// One thing, in its own way: animals hop, plants sway, cars drive in. foot: it stands on y; else y is its middle.
function show(ctx, key, x, y, size, t, from, { foot = false, disc = false, side = 1 } = {}) {
  const age = t - from;
  if (age < 0) return;
  const kind = kindOf(key);
  const grown = size * pop(age / 0.45);
  const mid = foot ? y - size * 0.45 : y;
  if (disc) { oval(ctx, x, mid, size * 0.74 * pop(age / 0.4), size * 0.74 * pop(age / 0.4), 'rgba(255,255,255,.5)'); oval(ctx, x, mid, size * 0.64 * pop(age / 0.4), size * 0.64 * pop(age / 0.4), 'rgba(255,255,255,.65)'); }
  if (foot && kind !== 'l') { ctx.fillStyle = 'rgba(20,15,40,.18)'; ctx.beginPath(); ctx.ellipse(x, y + 2, size * 0.36 * clamp(age / 0.4), size * 0.055, 0, 0, 7); ctx.fill(); }
  if (kind === 'v' && foot) { const go = 1 - ease(age / 0.8); stamp(ctx, key, x + side * go * 620, mid - abs(sin(t * 9)) * 3, size, sin(t * 9) * 0.008); return; }
  if (kind === 'a' && foot) { const h = max(0, sin(t * 2.6 + x)) ** 3; stamp(ctx, key, x, mid - h * 26, grown, sin(t * 2.6 + x) * 0.05, side < 0, 1 + h * 0.06); } else if (kind === 'p' && foot) stamp(ctx, key, x, mid, grown, sin(t * 1.4 + x) * 0.03);
  else if (kind === 'y' || kind === 'w') stamp(ctx, key, x + sin(t * 1.1) * 34, mid + sin(t * 2.3) * 20, grown, sin(t * 2.3) * 0.08, side < 0);
  else if (kind === 'b' || kind === 'l') stamp(ctx, key, x, mid, grown);
  else stamp(ctx, key, x, mid + sin(t * 2.1 + x) * (foot ? 0 : 9), grown, sin(t * 1.8 + x) * 0.045);
  if (HOT.test(key) && age > 0.4) steam(ctx, x, mid - size * 0.3, t);
  burst(ctx, x, mid, size, age - 0.08);
}
function bubble(ctx, x, y, w, h, p, tail, think) {
  if (p <= 0) return;
  ctx.save(); ctx.translate(x, y); ctx.scale(p, p); ctx.fillStyle = '#fff'; ctx.shadowColor = 'rgba(20,20,60,.18)'; ctx.shadowBlur = 22; ctx.shadowOffsetY = 8;
  ctx.beginPath(); if (think) { for (const [a, b, r] of [[-0.3, 0, 0.62], [0.3, 0, 0.62], [0, -0.16, 0.7], [0, 0.14, 0.66]]) { ctx.moveTo(a * w + (r * w) / 2, b * h); ctx.ellipse(a * w, b * h, (r * w) / 2, (r * h) / 1.7, 0, 0, 7); } } else ctx.roundRect(-w / 2, -h / 2, w, h, 40);
  ctx.fill(); ctx.shadowColor = 'transparent';
  if (think) for (const [k, r] of [[0.75, 22], [1.0, 14], [1.18, 8]]) oval(ctx, tail[0] * k * 0.8, h * 0.42 + tail[1] * (k - 0.6), r, r, '#fff'); else { ctx.beginPath(); ctx.moveTo(tail[0] - 26, h / 2 - 4); ctx.lineTo(tail[0] + tail[1], h / 2 + 46); ctx.lineTo(tail[0] + 26, h / 2 - 4); ctx.fill(); }
  ctx.restore();
}
function table(ctx, x, y, w, h, color = '#c98d55', dark = '#a56d3a') { box(ctx, x - w / 2 + 24, y - h, 24, h, dark, 4); box(ctx, x + w / 2 - 48, y - h, 24, h, dark, 4); box(ctx, x - w / 2, y - h - 24, w, 34, color, 10); box(ctx, x - w / 2, y - h + 2, w, 8, 'rgba(0,0,0,.14)', 4); }

// Only the place, for a thumbnail.
export function drawPlace(ctx, w, h, t, plan) {
  const u = min(w, h * 0.8) / 720;
  const [W, H] = [w / u, h / u];
  const G = H * (w >= h ? 0.86 : 0.7);
  ctx.save();
  ctx.scale(u, u);
  if (INSIDE.has(plan.at)) inside(ctx, plan, W, H, G, t); else outside(ctx, plan, W, H, G, t, 0);
  ctx.restore();
}
// The scene at time t. Everything is in units: the person is about 470 high.
export function drawStage(ctx, w, h, t, seconds, plan) {
  const u = min(w, h * 0.8) / 720;
  const [W, H] = [w / u, h / u];
  const G = H * (w >= h ? 0.86 : 0.7);
  const part = clamp(t / seconds);
  const { act, at, n } = plan;
  const items = plan.items || [];
  const indoors = INSIDE.has(at);
  const up1 = (key) => stands(key, indoors);
  const cx = W / 2;
  const wide = min(1.7, W / 720);
  const dx = 165 * wide;
  const mirror = n % 2 ? -1 : 1; // every other scene the other way around
  const beat = (i) => 0.35 + i * min(1.15, seconds * 0.19);
  const counter = act === 'work' && !['walk'].includes(act);
  ctx.save();
  ctx.scale(u, u);
  // Cuts and a slow camera: the second half of a longer scene is closer, now at the person, now at the thing.
  const cut = seconds >= 3.6 && part > 0.52 && act !== 'walk' && act !== 'together';
  const thing = n % 3 === 1 && items.length && act !== 'cheer' && act !== 'view';
  const near = cut ? (counter || act === 'think' ? 1.2 : 1.14) : act === 'view' ? 1.02 : 1;
  const local = cut ? (part - 0.52) / 0.48 : part / (seconds >= 3.6 ? 0.52 : 1);
  const zoom = near * (1 + 0.07 * ease(local) * (n % 2 && !cut ? -1 : 1) + (n % 2 && !cut ? 0.07 : 0));
  const fx = cut ? (thing ? cx + mirror * dx * 0.2 : act === 'cheer' || counter || act === 'think' ? cx : cx - mirror * dx * 0.12) : cx;
  const fy = cut ? G - 330 : G - 260;
  ctx.translate(cx, min(G - 260, H * 0.5)); ctx.scale(zoom, zoom); ctx.translate(-fx, -(cut ? fy + 10 : min(G - 260, H * 0.5)));
  const scroll = act === 'walk' ? t * 120 * mirror : 0;
  if (INSIDE.has(at)) inside(ctx, plan, W, H, G, t); else outside(ctx, plan, W, H, G, t, scroll);

  const feet = G + 46;
  const main = items[0];
  const person = (x, more = {}) => folk(ctx, more.p || plan.person, { x, y: feet, flip: more.flip ?? mirror < 0, act: more.act || act, ...more }, t);
  const sky = items.filter((k) => kindOf(k) === 's');
  const rest = items.filter((k) => kindOf(k) !== 's');
  const up = (key, i, k) => show(ctx, key, cx + (i % 2 ? 1 : -1) * mirror * (150 + 40 * i) * wide * (k || 1), max(150, G - 690) + (i % 2) * 60, sizeOf(key), t, beat(i));
  if (act === 'view' || !main) {
    if (main) {
      const big = up1(main) ? max(400, sizeOf(main)) : 340;
      if ('syw'.includes(kindOf(main))) show(ctx, main, cx, G - (kindOf(main) === 's' ? 470 : 380), 380, t, 0.2); else if (up1(main)) show(ctx, main, cx, feet, big, t, 0.2, { foot: true, side: mirror }); else { table(ctx, cx, feet, min(W * 0.8, 520), 150); show(ctx, main, cx, feet - 172, big, t, 0.2, { foot: true }); }
      items.slice(1).forEach((key, i) => { const s = i % 2 ? 1 : -1; if (kindOf(key) === 's') up(key, i); else if (up1(key)) show(ctx, key, cx + s * 250 * wide, feet + 60, sizeOf(key) * 0.8, t, beat(i + 1), { foot: true, side: -s }); else show(ctx, key, cx + s * 215 * wide, G - 560 + i * 40, 170, t, beat(i + 1), { disc: true }); });
    } else person(cx, { act: act === 'view' ? 'talk' : act });
  } else if (counter) {
    // Behind a table with the things on it.
    const high = 176;
    const hot = plan.person.hat === 'cook' || at === 'kitchen';
    folk(ctx, plan.person, { x: cx - (hot ? 0 : 0), y: feet - 16, act: 'work', flip: mirror < 0 }, t);
    table(ctx, cx, feet + 46, min(W * 0.94, 760), high, hot ? '#f0e4d4' : '#c98d55', hot ? '#c98d55' : '#a56d3a');
    if (hot) box(ctx, cx - min(W * 0.94, 760) / 2 + 16, feet + 46 - high + 10, min(W * 0.94, 760) - 32, high - 10, '#e2a46a', 8);
    const on = rest.length ? rest : [main];
    const spots = [[1, 0.62], [-1, 0.62], [1, 1.18], [-1, 1.18]];
    on.slice(0, 4).forEach((key, i) => { const [s, k] = spots[i]; const size = min(210, sizeOf(key)) * (i > 1 ? 0.8 : 1); show(ctx, key, cx + s * mirror * k * 200 * min(wide, 1.35), feet + 46 - high - 20 + (i > 1 ? 6 : 0), size, t, beat(i), { foot: true }); });
    sky.forEach((key, i) => up(key, i));
  } else if (act === 'think') {
    person(cx - mirror * 70, { flip: mirror < 0 });
    const by = max(210, G - 640);
    bubble(ctx, cx + mirror * 20, by, 470, 250, pop((t - 0.25) / 0.45), [-mirror * 100, 130], true);
    const k = items.slice(0, 3); k.forEach((key, i) => show(ctx, key, cx + mirror * 20 + (i - (k.length - 1) / 2) * 140, by, k.length > 2 ? 125 : 160, t, beat(i) + 0.25));
  } else if (act === 'together') {
    person(cx - 175 * wide, { flip: false, act: floor(t / 2) % 2 ? 'listen' : 'talk', talks: floor(t / 2) % 2 === 0 });
    person(cx + 175 * wide, { p: plan.other, flip: true, act: floor(t / 2) % 2 ? 'talk' : 'listen', talks: floor(t / 2) % 2 === 1 });
    const by = max(170, G - 640);
    bubble(ctx, cx, by, min(W * 0.8, 170 * min(3, items.length) + 80), 210, pop((t - 0.25) / 0.45), [floor(t / 2) % 2 ? 90 : -90, 0], false);
    const k = items.slice(0, 3); k.forEach((key, i) => show(ctx, key, cx + (i - (k.length - 1) / 2) * 165, by, 150, t, beat(i) + 0.25));
  } else if (act === 'cheer') {
    const k = items.slice(0, 4);
    k.forEach((key, i) => { if (up1(key) && sizeOf(key) > 260) show(ctx, key, cx + (i % 2 ? 1 : -1) * 235 * wide, feet - 6, sizeOf(key) * 0.85, t, beat(i), { foot: true, side: i % 2 ? 1 : -1 }); });
    person(cx);
    k.forEach((key, i) => { if (up1(key) && sizeOf(key) > 260) return; const a = PI * (1.5 + (i - (k.length - 1) / 2) * (k.length < 3 ? 0.36 : 0.28)); show(ctx, key, cx + Math.cos(a) * 285 * wide, G - 340 + sin(a) * 330, min(190, sizeOf(key)), t, beat(i), { disc: true }); });
    for (let i = 0; i < 54; i++) { ctx.save(); ctx.translate((i * 137.5) % W + sin(t * 2 + i) * 14, ((i * 61.7 + t * (150 + (i % 5) * 34)) % (G + 60)) - 30); ctx.rotate(t * 3 + i); box(ctx, -8, -5, 16, 10, ['#ff7352', '#fff', '#5b7bd6', '#3fae7c', '#ffd968', '#ee6a93'][i % 6], 2); ctx.restore(); }
  } else if (act === 'walk') {
    rest.forEach((key, i) => { if (up1(key)) { const far = 260 + i * 330 - t * 95; show(ctx, key, cx + mirror * far, feet - 14, sizeOf(key), t, i * 0.2, { foot: true, side: mirror }); } });
    person(cx - mirror * (90 - part * 70), { act: 'walk' });
    items.forEach((key, i) => { if (up1(key)) return; if (kindOf(key) === 's') up(key, i); else show(ctx, key, cx + mirror * (120 + (i % 2) * 90) * wide, G - 590 + i * 110, min(190, sizeOf(key)), t, beat(i), { disc: true }); });
  } else {
    // Beside each other: the person and what it is about.
    const px = cx - mirror * dx;
    const ix = cx + mirror * dx;
    const [lead, ...more] = rest.length ? rest : [];
    const holds = act === 'hold' && lead && !up1(lead);
    if (lead && up1(lead)) show(ctx, lead, ix, feet - 4, max(230, sizeOf(lead)), t, beat(0), { foot: true, side: mirror });
    else if (lead && !holds) { if (kindOf(lead) === 'f' || INSIDE.has(at)) { table(ctx, ix, feet, 290, 170); show(ctx, lead, ix, feet - 192, max(220, sizeOf(lead)), t, beat(0), { foot: true }); } else show(ctx, lead, ix, G - 330, 250, t, beat(0), { disc: !(['sea', 'sky'].includes(at) && 'yw'.includes(kindOf(lead))) }); }
    person(px, { holds: holds && t > beat(0) ? lead : '' });
    more.slice(0, 3).forEach((key, i) => { const k = i + 1; if (up1(key)) show(ctx, key, holds && !i ? ix : cx + (i % 2 ? -1 : 1) * mirror * 285 * wide, feet + 70 + i * 24, sizeOf(key) * (holds && !i ? 1 : 0.72), t, beat(k), { foot: true, side: mirror }); else show(ctx, key, ix + (i % 2 ? -mirror * 150 : mirror * 20), G - (holds ? 330 : 590) - (i % 2) * 70 - (i > 1 ? 150 : 0), 165, t, beat(k), { disc: true }); });
    sky.forEach((key, i) => up(key, i));
  }
  if (!INSIDE.has(at)) {
    if (plan.weather === 'rain' || plan.weather === 'storm') { Object.assign(ctx, { strokeStyle: 'rgba(225,240,255,.6)', lineWidth: 4, lineCap: 'round' }); for (let i = 0; i < 90; i++) { const x = ((i * 97.3) % (W + 200)) - 60; const y = ((t * (900 + (i % 5) * 90) + i * 143) % (H + 120)) - 80; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 11, y + 48); ctx.stroke(); } for (let i = 0; i < 12; i++) { const p = (t * 1.8 + i * 0.37) % 1; Object.assign(ctx, { strokeStyle: `rgba(230,245,255,${0.7 * (1 - p)})`, lineWidth: 3 }); ctx.beginPath(); ctx.ellipse((i * 211) % W, G + 60 + ((i * 83) % 220), 34 * p, 9 * p, 0, 0, 7); ctx.stroke(); } }
    if (plan.weather === 'storm') { const f = t % 2.7; if (f < 0.09 || (f > 0.16 && f < 0.22)) fill(ctx, 'rgba(255,255,255,.5)', -400, -400, W + 800, H + 800); }
    if (plan.weather === 'snow') for (let i = 0; i < 70; i++) oval(ctx, ((i * 137) % (W + 60)) + sin(t + i) * 22 - 30, ((t * (70 + (i % 4) * 22) + i * 91) % (H + 60)) - 30, 4 + (i % 4) * 2, 4 + (i % 4) * 2, 'rgba(255,255,255,.9)');
    if (plan.time === 'sunset') fill(ctx, 'rgba(255,130,60,.1)', -400, -400, W + 800, H + 800);
    if (plan.time === 'night' && at !== 'space') fill(ctx, 'rgba(25,25,90,.16)', -400, -400, W + 800, H + 800);
  } else if (plan.time === 'night') fill(ctx, 'rgba(30,20,80,.2)', -400, -400, W + 800, H + 800);
  ctx.restore();
}
