// People on wheels, in the water and at play: numbers for the 3D people (deepRide) and the drawn ones (flatRide), and the words that say so. The things themselves are in ride-things.js. No page and no 3D here.
const { sin, cos, abs, min, max, PI, atan2, acos, hypot } = Math;
export const RIDES = { bike: 'Nagbibisikleta', motor: 'Nagmomotor', drive: 'Nagmamaneho', ride: 'Nakasakay sa jeep', boat: 'Namamangka', swim: 'Lumalangoy', ball: 'Nagba-basketball', propose: 'Nag-aalok ng singsing', joy: 'Umiiyak sa tuwa', climb: 'Umaakyat', sing: 'Kumakanta', sell: 'Nagtitinda', grill: 'Nag-iihaw' };
const HIDDEN = ['aboard', 'naps']; // sits in a vehicle, sleeps in one: never chosen by name
export const known = (act) => Object.hasOwn(RIDES, act) || HIDDEN.includes(act);
export const RIDES_ALIKE = { bike: 'walk', motor: 'walk', drive: 'walk', ride: 'talk', boat: 'work', swim: 'walk', ball: 'cheer', propose: 'hold', joy: 'cheer', climb: 'walk', sing: 'talk', sell: 'work', grill: 'work' };
export const RIDES_FACE = { joy: 'happy', propose: 'happy', ball: 'happy', sing: 'happy' };
export const RIDES_SPEED = { bike: 3.4, motor: 4.8, drive: 4.8, ride: 4, boat: 1.2, swim: 1.1 };
export const ON_WHEELS = ['bike', 'motor', 'drive', 'ride']; export const IN_WATER = ['boat', 'swim']; export const CARRIED = [...ON_WHEELS, ...IN_WATER];
const JEEP = '(?:jeep\\w*|dyip|bus|taxi|tricycle|traysikel|trike|van|uv express)'; const words = (s) => new RegExp(`\\b(?:${s})\\b`, 'i');
export const RIDE_WORDS = [
  ['joy', words('(?:umiyak|umiiyak|naluha|naiyak|naiiyak|lumuha)(?: \\S+){0,2} (?:sa|dahil sa) (?:tuwa|saya|galak)|luha ng (?:tuwa|saya)|tears of joy|cr(?:ied|ying) (?:with|from) (?:joy|happiness)')],
  ['propose', words('nag-?propose|nagpo-?propose|(?:lumuhod|nakaluhod|kneel\\w*|knelt)\\b.{0,60}\\b(?:singsing|ring)|(?:inalok|nag-?alok) (?:\\S+ ){0,2}(?:ng|ang) (?:kasal|singsing)|proposed|proposes')],
  ['bike', words('nagbisikleta|nagbibisikleta|nag-?bike|nagba-?bike|nagpedal|nagpepedal|(?:sakay|sumakay|nakasakay|sumasakay) (?:\\S+ )?(?:ng|sa) (?:\\S+ )?(?:bisikleta|bike)|(?:rides?|riding|rode) (?:his|her|a|the) (?:bike|bicycle)|cycling')],
  ['motor', words('nag-?motor|nagmomotor|nag-?motorsiklo|(?:sakay|sumakay|nakasakay|sumasakay|umangkas) (?:\\S+ )?(?:ng|sa) (?:\\S+ )?(?:motor|motorsiklo)|(?:rides?|riding|rode) (?:his|her|a|the) (?:motorcycle|motorbike|scooter)')],
  ['drive', words('nagmaneho|nagmamaneho|minaneho|minamaneho|(?:sakay|sumakay|nakasakay|sumasakay) (?:\\S+ )?(?:ng|sa) (?:\\S+ )?(?:kotse|sasakyan)|driv(?:es|ing) (?:his|her|a|the|home|to|through)|drove')],
  ['ride', words(`(?:sakay|sumakay|nakasakay|sumasakay|bumiyahe|pumara) (?:\\S+ ){0,2}(?:ng|sa) (?:\\S+ )?${JEEP}|(?:rides?|riding|rode|took|takes) (?:a|the) ${JEEP}`)],
  ['boat', words('namangka|namamangka|nagsagwan|nagsasagwan|(?:sakay|sumakay|nakasakay|sumasakay|pumalaot) (?:\\S+ )?(?:ng|sa) (?:\\S+ )?bangka|row(?:s|ed|ing) (?:his|her|a|the) boat')],
  ['swim', words('lumangoy|lumalangoy|naglangoy|nagtampisaw(?! sa ulan)|nagtatampisaw(?! sa ulan)|swims?|swam|swimming')],
  ['ball', words('(?:naglaro|naglalaro|maglaro) (?:\\S+ ){0,2}ng basketball|nag-?basketball|nagba-?basketball|nagdribol|nagdidribol|(?:plays?|played|playing) basketball|dribbl\\w+')],
];
// Everyday deeds under the many words that a story has for them.
export const DAILY_WORDS = [
  ['climb', words('(?:umakyat|umaakyat)(?! (?:na )?(?:ang|sa) (?:mga )?(?:presyo|bilihin|gasolina|sahod|views|halaga|bilang|temperatura|\\d))|inakyat|inaakyat|pumanhik|climb(?:s|ed|ing)?|(?:goes|went|going|walks?|walked) up(?:stairs| the stairs)')], ['sing', words('kumanta|kumakanta|umawit|umaawit|nagkanta|nagkakanta|nag-?videoke|nagvi-?videoke|nag-?karaoke|sings?|sang|singing')], ['grill', words('nag-?ihaw|nag-?iihaw|inihaw nila|inihaw niya|nag-?barbecue|nagba-?barbecue|grill(?:s|ed|ing)?|barbecuing')], ['sell', words('nagtinda|nagtitinda|naglako|naglalako|nagbenta|nagbebenta|sells|selling|sold')],
  ['fall', words('nahimatay|hinimatay|nawalan (?:siya )?ng malay|nabuwal|nadulas siya|faint(?:s|ed)|passed out')], ['scold', words('nag-?away|nag-?aaway|nagtalo|nagtatalo|nagsigawan|nagsisigawan|argu(?:e|es|ed|ing)|quarrel\\w*')], ['wave', words('nagpaalam|nagpapaalam|namaalam|kumaway|kumakaway|(?:said|says|saying|waved?) goodbye|waves?|waving')],
  ['sweep', words('naglinis|naglilinis|nag-?mop|nagma-?mop|nagpunas ng sahig|clean(?:s|ed|ing)? the|mopping')], ['dance', words('nagsayaw(?:an)?|nagsasayaw(?:an)?|sumayaw|sumasayaw|nag-?tiktok|dances?|danced|dancing')], ['read', words('nag-?aaral|nag-?aral|nagre-?review|nag-?review|stud(?:ies|ied|ying)')], ['run', words('hinabol|hinahabol|tumakas|tumatakas|chased|escap(?:es|ed|ing)')], ['sad', words('naghiwalay|naghihiwalay|nakipaghiwalay|iniwan siya|iniwan na siya|broke up|left (?:him|her) behind')],
];
export const napsAboard = (say) => /\b(?:nakatulog|natulog|natutulog|nakaidlip|fell asleep|asleep|sleeping)\b.{0,30}\b(?:bus|jeep\w*|dyip|taxi|taksi|kotse|sasakyan|tricycle|van|car)\b/i.test(say); export const FIREWORKS = /\b(?:fireworks?|paputok|kwitis|nagpaputok|nagpapaputok|bagong taon|new year)\b/i;
const CHASES = new RegExp(`\\b(?:hinabol|hinahabol|chased|chasing)\\b.{0,24}\\b(?:${'aso|kalabaw|baka|kambing|baboy|kabayo|manok|pato|gansa|unggoy|pusa|dog|cow|goat|pig|horse|goose|monkey|bull'})`, 'i'); export const chasedByPet = (say) => CHASES.test(say);
// What it is that somebody is taken by, and whether more than one goes along.
export const wheelsOf = (say) => (words('taxi|taksi|grab|cab').test(say) ? 'taxi' : words('tricycle|traysikel|trike|tuktuk').test(say) ? 'tricycle' : words('bus|van|uv express|minibus').test(say) ? 'bus' : 'jeep');
const PLURAL = words('sila|silang|kami|kaming|tayo|kayo|nila|magkaibigan|magkakaibigan|mag-asawa|magkasintahan|magkapatid|mag-ina|mag-ama|pamilya|dalawa|magkasama|they|we|together|friends|couple|family'); export const goTogether = (say) => PLURAL.test(say);
// Whose sleep it is: a cat on the roof is not the person of the story.
const PETS = 'pusa|aso|kuting|tuta|kalabaw|baka|kambing|baboy|kabayo|manok|pato|kuneho|cat|dog|kitten|puppy|cow|goat|pig|horse|chicken|duck|rabbit';
const DOZES = new RegExp(`\\b(?:natutulog|natulog|nakatulog|nakahiga|himbing|mahimbing)\\b(?: \\S+){0,3}? (?:ang|si|yung) (?:\\S+ )?(?:${PETS})\\b|\\b(?:the|his|her|a) (?:${PETS}) (?:is |was )?(?:sleeps?|slept|sleeping|asleep)\\b`, 'i'); export const petSleeps = (say) => DOZES.test(say);
// What is only in the sky, and what one sits in: never in a hand.
const plain = (k) => String(k).replace(/\uFE0F/g, ''); export const SKY_THINGS = new Set(['🌧', '☁', '⛈', '🌩', '🌦', '🌨', '🌤', '🌥', '⛅', '☀', '🌞', '🌙', '🌕', '🌛', '🌜', '🌈', '💨', '🌪', '🌊', '⚡', '🌅', '🌇', '🌃', '🌌', '💧', '💦']);
export const VEHICLES = new Set(['🚲', '🚴', '🚵', '🏍', '🛵', '🚗', '🚙', '🚕', '🚌', '🚐', '🚎', '🚍', '🚖', '🚘', '🛺', '🚚', '🚛', '🚜', '🚑', '🚓', '🚒', '🚆', '🚂', '🚢', '⛵', '🚤', '🛶', '🚣', '🏊', '🏀', '⛹', '✈', '🚁']); export const inSky = (k) => SKY_THINGS.has(plain(k)); export const isVehicle = (k) => VEHICLES.has(plain(k));

const ease = (p) => { const x = min(1, max(0, p)); return x * x * (3 - 2 * x); };
// Thigh and knee so that the foot is on a point: y down from the hip, z to the front. In the measure of the 3D people.
export function reach(y, z, thigh = 0.46, shin = 0.5) { const d = min(thigh + shin - 0.001, max(0.12, hypot(y, z))); const bend = PI - acos((thigh * thigh + shin * shin - d * d) / (2 * thigh * shin)); return [atan2(z, -y) + acos(max(-1, min(1, (thigh * thigh + d * d - shin * shin) / (2 * thigh * d)))), 0.06, bend]; }
// Stairs: every step is 0.3 high and 0.334 deep; one foot does two of them in STEP seconds. up: how high somebody is after a while, and how far.
export const STEP = 1.3; const RISE = 0.6; export const climbed = (t) => { const up = min(2.7, max(0, (t * RISE) / STEP)); return [up, up * 1.11]; };
function stepAt(t, o) { const p = (((t / STEP + o) % 1) + 1) % 1; if (p < 0.6) { const k = p / 0.6; return [-0.58 - 0.36 * k, 0.36 - 0.4 * k]; } const k = ease((p - 0.6) / 0.4); return [-0.94 + 0.36 * k + 0.12 * sin(k * PI), -0.04 + 0.4 * k]; }
export const PEDAL = 6.2; const pedal = (t, side) => { const a = t * PEDAL + (side > 0 ? PI : 0); return [cos(a) * 0.17, sin(a) * -0.17]; }; // up, front; the wheel turns to the front
// The ball: dribbled, and now and then thrown. Gives where it is before the person: [x, y, z], and what the arms do.
export function ballAt(t) {
  const p = t % 4.4; if (p < 3) { const b = abs(cos(p * PI * 1.75)); return { x: 0.58, y: 0.3 + 0.92 * b, z: 0.62, hand: b, up: 0 }; }
  const q = (p - 3) / 1.4; const up = ease(q / 0.3); if (q < 0.42) return { x: 0.58 - 0.48 * up, y: 1.22 + 1.95 * up, z: 0.62 - 0.12 * up, hand: 1, up }; const f = (q - 0.42) / 0.58; return { x: 0.1, y: 3.17 + 3.4 * f - 3.6 * f * f, z: 0.5 + f * 4.6, hand: 0, up: 1 - ease((f - 0.45) / 0.5), thrown: true };
}
const REST = { y: 0, x: 0, tilt: 0, lean: 0, turn: 0, legL: [0, 0.03, 0.02], legR: [0, 0.03, 0.02], armL: [0, 0.14, 0.22, 0], armR: [0, 0.14, 0.22, 0], head: [0, 0, 0], yaw: 0, down: 0 };
const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
export function deepRide(act, t, seed = 0, talks = false) {
  if (!known(act)) return null; const bump = sin(t * 13) * 0.012 + sin(t * 5.3) * 0.014; const looks = sin(t * 0.9 + seed) * 0.16;
  switch (act) {
    case 'bike': { const leg = (s) => { const [u, f] = pedal(t, s); return reach(0.44 + u - 1.28, 0.26 + f); }; return { ...REST, y: 0.28, lean: 0.34, tilt: sin(t * PEDAL) * 0.025, legL: leg(-1), legR: leg(1), armL: [-1.02, 0.16, 0.24, 0.05], armR: [-1.02, 0.16, 0.24, 0.05], head: [-0.26, looks, 0] }; }
    case 'motor': return { ...REST, y: 0.12 + bump, lean: 0.2, legL: reach(-0.7, 0.42), legR: reach(-0.7, 0.42), armL: [-1.08, 0.2, 0.3, 0.05], armR: [-1.08, 0.2, 0.3 + sin(t * 2) * 0.03, 0.05], head: [-0.14, looks, 0] };
    case 'drive': { const w = sin(t * 1.7) * 0.16; return { ...REST, y: -0.02 + bump * 0.6, lean: 0.02, legL: [1.45, 0.06, 1], legR: [1.45, 0.06, 1], armL: [-1.02 + w, 0.1, 0.62, 0.12], armR: [-1.02 - w, 0.1, 0.62, 0.12], head: [0, looks * 0.7, w * 0.12] }; }
    case 'ride': { const up = talks ? 0.12 : 0; return { ...REST, y: 0.2 + bump, lean: 0.02 + up, tilt: sin(t * 2.6) * 0.03, legL: [1.5, 0.06, 1.5], legR: [1.5, 0.06, 1.5], armL: [-0.5 + (talks ? sin(t * 3.1) * 0.2 : 0), 0.12, 0.9, 0.25], armR: [-0.35, 2.5, 0.42 + sin(t * 2.6) * 0.06, 0], head: [0, looks * 1.6, -sin(t * 2.6) * 0.03] }; }
    case 'climb': { const foot = (o) => { const [y, z] = stepAt(t, o); return reach(y, z); }; const s = sin((t / STEP) * 2 * PI); return { ...REST, lean: 0.2, turn: s * 0.12, legL: foot(0), legR: foot(0.5), armL: [-0.5 - s * 0.4, 0.12, 0.7, 0], armR: [-1.15, 0.55, 0.5, -0.1], head: [-0.16, looks * 0.6, 0] }; }
    case 'sing': { const s = sin(t * 2.3); const high = ease(sin(t * 1.15) * 1.4); return { ...REST, tilt: s * 0.05, x: s * 0.05, lean: -0.04 - high * 0.07, legL: [0.05, 0.08, 0.08 + max(0, s) * 0.16], legR: [0.05, 0.08, 0.08 + max(0, -s) * 0.16], armR: [-1.0, 0.16, 1.98, 0.5], armL: [-0.3 - high * 0.5, 0.35 + high * 1.5, 0.75 - high * 0.4, 0], head: [-0.05 - high * 0.16, s * 0.1, s * 0.08], shut: high > 0.75 ? 1 : 0 }; }
    case 'grill': { const fan = sin(t * 9); return { ...REST, lean: 0.12, armR: [-1.02 + sin(t * 1.7) * 0.12, 0.1, 0.7, 0.12], armL: [-0.95 + fan * 0.12, 0.2, 0.72 + fan * 0.16, 0.25], head: [0.14, looks * 0.7, 0] }; }
    case 'sell': { const c = t * 3.1; const call = talks ? ease(sin(t * 1.4) * 1.5) : 0; return { ...REST, lean: 0.1, armR: [-1 + sin(c) * 0.1, 0.12 + cos(c) * 0.1, 0.72, 0.1], armL: mix([-0.85, 0.16, 0.72, 0.2], [-1.9, 0.55, 0.6, 0], call), head: [0.1 - call * 0.16, looks, 0] }; }
    case 'naps': return { ...REST, y: bump * 0.8, lean: 0.06, tilt: 0.04 + sin(t * 0.9) * 0.025, legL: [1.45, 0.06, 1.2], legR: [1.45, 0.06, 1.2], armL: [-0.4, 0.02, 0.9, 0.5], armR: [-0.4, 0.02, 0.9, 0.5], head: [0.34 + sin(t * 1.5) * 0.03, 0.1, 0.24 + sin(t * 0.9) * 0.04], shut: 1 };
    case 'aboard': return { ...REST, y: bump * 0.6, lean: 0.02, legL: [1.45, 0.06, 1.2], legR: [1.45, 0.06, 1.2], armL: [-0.45, 0.1, 0.85, 0.3], armR: [talks ? -0.8 + sin(t * 3.2) * 0.2 : -0.45, 0.1, 0.9, 0.25], head: [0, looks * 1.8, sin(t * 1.9) * 0.05] };
    case 'boat': { const p = t * 2.5; const s = sin(p); return { ...REST, y: -0.32 + sin(t * 1.6) * 0.035, tilt: sin(t * 1.6 + 1) * 0.035, lean: 0.16 + s * 0.2, turn: -0.12 + s * 0.12, legL: [1.4, 0.08, 1.1], legR: [1.4, 0.08, 1.1], armL: [-1.5 - s * 0.3, 0.05, 0.75 - s * 0.35, 0.45], armR: [-0.85 - s * 0.45, 0.22, 0.6 - s * 0.3, 0.05], head: [-0.12, looks, 0] }; }
    case 'swim': { const p = t * 3.4; const arm = (o) => { const a = p + o; const c = ((a % (2 * PI)) + 2 * PI) % (2 * PI); return [-1.9 - c + (c > PI ? 2 * PI : 0), 0.12, 0.15 + max(0, sin(c)) * 0.7, 0]; }; return { ...REST, y: -0.72 + sin(t * 3.4) * 0.03, lean: 1.02, turn: sin(p) * 0.26, legL: [-0.95 + sin(t * 11) * 0.2, 0.05, 0.12], legR: [-0.95 - sin(t * 11) * 0.2, 0.05, 0.12], armL: arm(0), armR: arm(PI), head: [-0.82, sin(p) * 0.22, 0] }; }
    case 'ball': { const b = ballAt(t); const low = [-0.62, 0.16, 1.35 - (1 - b.hand) * 0.75, 0]; const high = [-2.75, 0.12, 0.42, 0.18]; return { ...REST, y: b.thrown ? 0.2 * b.up : -0.13 + b.up * 0.2, lean: 0.18 * (1 - b.up), legL: [0.42 * (1 - b.up), 0.12, 0.5 * (1 - b.up)], legR: [-0.02, 0.14, 0.4 * (1 - b.up)], armL: mix([-0.5, 0.5, 0.9, 0], high, b.up), armR: mix(low, high, b.up), head: [-0.12 - 0.2 * b.up, looks, 0] }; }
    case 'propose': { const k = ease((t - 0.2) / 0.7); const give = ease((t - 0.9) / 0.5); return { ...REST, y: -0.5 * k, lean: 0.1 * k, legL: [1.52 * k, 0.06, 1.5 * k], legR: [0.02, 0.05, 1.56 * k], armL: [-0.95 * give, 0.05, 0.3 + 0.6 * give, 0.5 * give], armR: [-1.42 * give, 0.05, 0.3 + 0.12 * give, 0.2 * give], head: [-0.24 * k, 0, 0.05 * sin(t * 1.4)] }; }
    default: { const k = ease(t / 0.35); const b = abs(sin(t * 5.2)); return { ...REST, y: b * 0.05, lean: -0.03 + b * 0.05, armL: [-1.12 * k, 0.3, 0.22 + 2.1 * k, 0.42 * k], armR: [-1.12 * k, 0.3, 0.22 + 2.1 * k, 0.42 * k], legL: [0.1, 0.02, 0.18 - b * 0.1], legR: [0.02, 0.02, 0.1], head: [-0.06, sin(t * 2.6) * 0.07, sin(t * 1.7) * 0.1] }; }
  }
}
// How far a drawn person is lifted from the ground, in the measure of the 3D world: the drawing itself stands.
export const LIFT = { bike: 0.4, motor: 0.3, drive: 0.22, ride: 0.45, boat: 0.1, swim: -0.86 };
// A child is smaller, so it is lifted more: to the same seat, and in the water to the shoulders.
export const liftOf = (act, child) => (LIFT[act] || 0) + (child ? (act === 'swim' ? 0.37 : 0.2) : 0);
export function flatRide(act, t, seed = 0, talks = false) {
  if (!known(act)) return null; const rest = { low: 0, lean: 0, hop: 0, legs: [[[-26, -66], [-27, -14]], [[26, -66], [27, -14]]], arms: [[-88, -178], [-70, -130], [90, -178], [76, -130]], nod: 0, lie: 0 }; const bump = abs(sin(t * 6.5)) * 2.4;
  const sat = { ...rest, hop: bump, legs: [[[44, -104], [58, -44]], [[60, -100], [76, -42]]] };
  switch (act) {
    case 'bike': { const leg = (s, o) => { const [u, f] = pedal(t, s); const [x, y] = [44 + f * 125, -34 - u * 125]; return [[max(30, x * 0.5 + 38) + o, (y - 118) / 2 - 12], [x + o, y]]; }; return { ...rest, lean: 0.2, legs: [leg(-1, -6), leg(1, 6)], arms: [[-10, -196], [92, -196], [84, -198], [124, -194]], nod: -0.06 + sin(t * 1.3) * 0.02 }; }
    case 'motor': return { ...rest, hop: bump, lean: 0.12, legs: [[[52, -96], [46, -30]], [[64, -94], [58, -28]]], arms: [[-20, -192], [88, -188], [92, -196], [124, -188]], nod: -0.03 };
    case 'drive': { const w = sin(t * 1.7) * 10; return { ...sat, arms: [[-60, -176], [48, -190 + w], [106, -178], [98, -192 - w]], nod: 0.02 }; }
    case 'climb': { const foot = (o) => { const [y, z] = stepAt(t, o); return [y, z]; }; const leg = (o, dx) => { const [y, z] = foot(o); const fy = -118 - y * 118 + 0; const fx = z * 118 + dx; return [[fx * 0.6 + 26, (fy - 118) / 2 - 14], [fx, fy]]; }; return { ...rest, lean: 0.12, legs: [leg(0, -4), leg(0.5, 8)], arms: [[-78, -186], [-40, -140], [112, -200], [128, -226]], nod: -0.06 }; }
    case 'sing': { const s = sin(t * 2.3); const high = ease(sin(t * 1.15) * 1.4); return { ...rest, lean: s * 0.05, low: abs(s) * 4, arms: [mix([-88, -178], [-122, -250], high), mix([-78, -134], [-168, -318], high), [112, -212], [66, -268]], nod: -0.05 - high * 0.09, shut: high > 0.75 ? 1 : 0 }; }
    case 'grill': { const fan = sin(t * 9); return { ...rest, arms: [[-80, -190], [6 + fan * 12, -180 + fan * 8], [106, -192], [84 + sin(t * 1.7) * 14, -178]], nod: 0.06 }; }
    case 'sell': { const c = t * 3.1; const call = talks ? ease(sin(t * 1.4) * 1.5) : 0; return { ...rest, arms: [mix([-86, -188], [-116, -270], call), mix([-10, -172], [-96, -350], call), [106, -194], [78 + cos(c) * 16, -186 + sin(c) * 7]], nod: 0.05 - call * 0.1 }; }
    case 'naps': return { ...sat, arms: [[-74, -168], [6, -128], [92, -168], [30, -126]], nod: 0.24 + sin(t * 1.5) * 0.02, shut: 1 };
    case 'aboard': return { ...sat, arms: [[-84, -172], [-18, -132], [98, -176], [talks ? 96 : 52, talks ? -222 + sin(t * 4.3) * 12 : -134]], nod: sin(t * 1.9) * 0.03 };
    case 'ride': return { ...sat, lean: sin(t * 2.6) * 0.03, arms: [talks ? [-92, -190] : [-84, -172], talks ? [-60 + sin(t * 4) * 14, -232] : [-18, -132], [112, -270], [104, -372]], nod: 0.02 };
    case 'boat': { const s = sin(t * 2.5); return { ...sat, hop: sin(t * 1.6) * 4, lean: 0.12 + s * 0.12, arms: [[-30, -196], [70 + s * 26, -226 + s * 10], [108, -190], [92 + s * 34, -166 + s * 10]], nod: -0.03 }; }
    case 'swim': { const arm = (o, x) => { const a = t * 3.4 + o; return [[x + cos(a) * 34 + 20, -232 + sin(a) * 36], [x + cos(a) * 92 + 46, -232 + sin(a) * 78]]; }; const [a, b] = arm(0, -34); const [c, d] = arm(PI, 34); return { ...rest, hop: sin(t * 3.4) * 5, lean: 0.36, arms: [a, b, c, d], nod: -0.2 }; }
    case 'ball': { const b = ballAt(t); const k = b.up; return { ...rest, hop: b.thrown ? 26 * k : 0, low: 14 * (1 - k), lean: 0.1 * (1 - k), legs: [[[-40, -70], [-46, -14]], [[46, -72], [44, -14]]], arms: [...[[-104, -196], [-112, -150]].map((p, i) => mix(p, [[-52, -290], [-8, -374]][i], k)), ...[[104, -178], [92, -128 - b.hand * 38]].map((p, i) => mix(p, [[78, -290], [40, -380]][i], k))], nod: -0.06 * k }; }
    case 'propose': { const k = ease((t - 0.2) / 0.7); const g = ease((t - 0.9) / 0.5); return { ...rest, low: 54 * k, legs: [[mix([-26, -66], [-6, -20], k), mix([-27, -14], [-72, -14], k)], [mix([26, -66], [66, -76], k), mix([27, -14], [66, -14], k)]], arms: [[-70, -178], mix([-60, -130], [70, -206], g), mix([90, -178], [104, -206], g), mix([76, -130], [140, -234], g)], nod: -0.08 * k }; }
    default: { const b = abs(sin(t * 5.2)); return { ...rest, hop: b * 6, arms: [[-104, -218], [-62, -290], [108, -218], [66, -290]], nod: sin(t * 2.6) * 0.05 }; }
  }
}
