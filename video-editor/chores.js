// Deeds of every day that stories are full of: a guitar, a game, a watering can, a brush. The words that say them, and the numbers for the 3D people (deepChore) and the drawn ones (flatChore), in the measures of doings.js. Their things are in chore-things.js. No page and no 3D here.
const { sin, cos, abs, min, max, PI } = Math;
export const CHORES = { guitar: 'Naggigitara', game: 'Naglalaro ng video game', sprinkle: 'Nagdidilig', paint: 'Nagpipinta', sew: 'Nagtatahi', brush: 'Nagsisipilyo', comb: 'Nagsusuklay', count: 'Nagbibilang ng pera', fix: 'Nagkukumpuni', toss: 'Nagtatapon ng basura', speech: 'Nagtatalumpati', selfie: 'Nagse-selfie', give: 'Nag-aabot' };
export const CHORES_ALIKE = { guitar: 'hold', game: 'work', sprinkle: 'hold', paint: 'work', sew: 'work', brush: 'think', comb: 'think', count: 'hold', fix: 'work', toss: 'point', speech: 'talk', selfie: 'cheer', give: 'hold' };
export const CHORES_FACE = { guitar: 'happy', game: 'happy', selfie: 'happy', count: 'happy', give: 'happy' };
export const isChore = (act) => Object.hasOwn(CHORES, act);
const w = (s) => new RegExp(`\\b(?:${s})\\b`, 'i');
// Looked for before the older words.
export const CHORE_WORDS = [
  ['selfie', w('nag-?selfie|nagse-?selfie|nag-?picture sa sarili|tak(?:es|ing) a selfie|took a selfie')],
  ['guitar', w('nag-?gitara|naggi-?gitara|(?:tumugtog|tumutugtog|nagpatugtog) (?:\\S+ )?ng gitara|play(?:s|ed|ing)? (?:the |a |his |her )?guitar')],
  ['game', w('(?:naglaro|naglalaro|maglaro) (?:\\S+ )?(?:ng|sa) (?:video ?games?|computer games?|playstation|xbox|online games?|mobile legends|ml|roblox|minecraft)|nag-?(?:computer|online|video) ?games?|play(?:s|ed|ing)? (?:video|computer|online) ?games?|gaming')],
  ['sprinkle', w('nagdilig|nagdidilig|dinilig\\w*|dinidilig\\w*|water(?:s|ed|ing) (?:the|his|her) (?:plants?|garden|flowers?)')],
  ['paint', w('nagpinta|nagpipinta|nag-?drawing|nagdo-?drawing|gumuhit|gumuguhit|iginuhit|paint(?:s|ed|ing) (?:a|the|his|her)|dr(?:aws|ew|awing) (?:a|the)')],
  ['sew', w('nagtahi|nagtatahi|tinahi|tinatahi|sew(?:s|ed|ing)?|stitch(?:es|ed|ing)')],
  ['brush', w('nag-?sipilyo|nagsi-?sipilyo|nag-?toothbrush|nagto-?toothbrush|brush(?:es|ed|ing) (?:his|her|their) teeth')],
  ['comb', w('nag-?suklay|nagsu-?suklay|sinuklay|sinusuklay|comb(?:s|ed|ing) (?:his|her)|brush(?:es|ed|ing) (?:his|her) hair')],
  ['count', w('(?:binilang|binibilang|nagbilang|nagbibilang) (?:\\S+ ){0,3}(?:pera|salapi|kita|kinita|barya|sahod|ipon)|count(?:s|ed|ing) (?:the |his |her )?(?:money|cash|coins|bills)')],
  ['fix', w('nag-?kumpuni|nagku-?kumpuni|kinumpuni|kinukumpuni|(?:inayos|inaayos|nag-?ayos|nag-?aayos) (?:\\S+ ){0,3}(?:sira|sirang|motor|makina|kotse|gripo|bisikleta|electric fan|bubong|gulong)|(?:nagpalit|pinalitan) (?:\\S+ ){0,2}(?:ng|ang) gulong|(?:fix|repair)(?:es|s|ed|ing) (?:the|a|his|her)')],
  ['toss', w('(?:nagtapon|nagtatapon|itinapon|tinapon|itinatapon) (?:\\S+ ){0,3}(?:basura|kalat|kahon|papel|plastik|lahat)|(?:takes?|took|taking) out the (?:trash|garbage)|thr(?:ows|ew|owing) (?:it |the \\S+ )?away')],
  ['speech', w('nag-?talumpati|nagta-?talumpati|nag-?speech|nagsasalita (?:\\S+ )?sa harap|nagsalita (?:\\S+ )?sa harap|humarap sa (?:mga tao|maraming tao|madla)|(?:gives?|gave|giving|makes?|made) a speech')],
  ['count', w('nanalo (?:\\S+ )?sa lotto|tumama (?:\\S+ )?sa lotto|won the lottery')],
  ['give', w('nagbigay|nagbibigay|ibinigay|binigay|binigyan|nag-?abot|nag-?aabot|iniabot|inabot (?:niya )?(?:kay|sa)|nagbayad|nagbabayad|binayaran|pinakain|pinapakain|nagpakain|nagpapakain|namigay|namimigay|nag-?donate|gives?(?! up)|gave(?! up)|giving(?! up)|hand(?:s|ed) (?:him|her|it|the)|pa(?:ys|id|ying) (?:the|his|her|for)|feed(?:s|ing)|fed the')],
];
// Looked for after everything else: the plain words for what people do all day.
export const PLAIN_WORDS = [
  ['hurt', w('nasugatan|nasaktan|napaso|nabalian|napilay|(?:was|got) (?:hurt|injured|wounded|burned)')],
  ['shout', w('nag-?babala|nagbabala|binalaan|nanawagan|warn(?:s|ed|ing)')], ['run', w('nag-?agawan|nag-?aagawan|inilikas|lumikas|nagsilikas|tumakas|nakatakas|evacuat(?:es|ed)|escap(?:es|ed)')], ['surprised', w('gumuho|guguho|natapon|natabig|namatay ang (?:mga )?ilaw|nawalan ng kuryente|lights went out')], ['look', w('may (?:kumaluskos|kaluskos|narinig|tunog|lumangitngit|nagsalita)|kumaluskos|lumangitngit|napalingon|lumingon')], ['motor', w('rode|rides')], ['no', w('tumanggi|tinanggihan|refus(?:es|ed)|declin(?:es|ed)')],
  ['write', w('pumirma|pumipirma|pinirmahan|nagsagot ng exam|sign(?:s|ed|ing) (?:the|a|his|her)')], ['punch', w('sinampal|sinasampal|nanampal|slap(?:s|ped|ping)?')], ['pull', w('isinara|sinara|isinasara|clos(?:es|ed|ing) the')], ['cry', w('(?:nagpahid|pinahid|pinunasan|nagpunas) (?:\\S+ ){0,3}luha|napaluha|naluluha')], ['palm', w('pinagpawisan|pinagpapawisan|pawis na pawis|sumakit ang (?:kanyang )?ulo|masakit ang ulo|sweat(?:s|ed|ing)')],
  ['sit', w('(?:nagpagupit|nagpapagupit|nagpa-?salon|haircut)')], ['take', w('bumili|bumibili|binili|namili|namimili|nakatanggap|nag-?withdraw|bu(?:ys|ying)|bought|receiv(?:es|ed|ing)')], ['look', w('naghintay|naghihintay|hinintay|hinihintay|nag-?abang|nag-?aabang|hinanap|hinahanap|naghanap|naghahanap|nagmasid|nagmamasid|wait(?:s|ed|ing)|search(?:es|ed|ing)|look(?:s|ed|ing) for')], ['surprised', w('(?:nahulog|nalaglag|nabitawan|nabasag|nawala|nawalan) (?:\\S+ )?(?:ang|yung|ng)|dropped (?:his|her|the)|lost (?:his|her|the)')], ['hold', w('pinulot|dinampot|kinuha|napulot|picked up|grabbed')], ['sad', w('nagutom|nagugutom|gutom na gutom|nalungkot|nalulungkot|hungry|starving')], ['cheer', w('nanalo|nagwagi|won the')],
  ['together', w('bumulong|bumubulong|binulungan|nagkamay|nagkakamay|nag-?usap|nag-?uusap|nagkwentuhan|nagkukwentuhan|whisper(?:s|ed|ing)?|sh(?:ook|akes|aking) hands|talked to each other')], ['think', w('nag-?isip|nag-?iisip|napaisip|napapaisip|naalala|naaalala|nagplano|nagpaplano|wonder(?:s|ed|ing)?|remember(?:s|ed)|think(?:s|ing)|thought')], ['point', w('tinuro|itinuro|tinuturo|itinuturo|pointed|point(?:s|ing) (?:at|to)')], ['walk', w('dinala (?:niya|nila) ang|naglakad|naglalakad|pumunta|pumupunta|papunta|pumasok|pumapasok|umalis|umaalis|umuwi|umuuwi|pauwi|dumating|lumapit|lumalapit|bumalik|lumabas|naglakbay|nagpunta|naligaw|walk(?:s|ed|ing)?|went|goes|arriv(?:es|ed)|left the|return(?:s|ed)')],
];

const ease = (p) => { const x = min(1, max(0, p)); return x * x * (3 - 2 * x); };
const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
const REST = { y: 0, x: 0, tilt: 0, lean: 0, turn: 0, legL: [0, 0.04, 0.02], legR: [0, 0.04, 0.02], armL: [0, 0.14, 0.22, 0], armR: [0, 0.14, 0.22, 0], head: [0, 0, 0], yaw: 0.3, down: 0 };
const SEATED = { ...REST, y: -0.4, legL: [1.5, 0.08, 1.5], legR: [1.5, 0.08, 1.5], lean: 0.08 };
// The bag: held, swung back, then through the air into the bin: 0 to 1 of its way.
export const tossAt = (t) => { const p = t % 3.6; return { back: ease((p - 0.5) / 0.5) * (1 - ease((p - 1.05) / 0.25)), go: ease((p - 1.05) / 0.25) * (1 - ease((p - 2.5) / 0.6)), fly: p < 1.2 ? 0 : min(1, (p - 1.2) / 0.55), gone: p > 1.75 && p < 3.1 }; };
export function deepChore(act, t, seed = 0, talks = false) {
  const looks = sin(t * 0.9 + seed) * 0.12;
  switch (act) {
    case 'guitar': { const s = sin(t * 7.4); const b = sin(t * 3.7); return { ...REST, tilt: b * 0.025, y: -abs(b) * 0.03, legL: [0.05, 0.1, 0.08 + max(0, b) * 0.14], legR: [0.05, 0.1, 0.08 + max(0, -b) * 0.14], armL: [-0.72, 0.52 + sin(t * 1.8) * 0.05, 1.05, -0.1], armR: [-0.34, 0.2, 1.42 + s * 0.16, 0.72], head: [0.1 + b * 0.05, -0.12, b * 0.05], yaw: 0.2 }; }
    case 'game': { const q = sin(t * 15); const lean = sin(t * 1.9) * 0.1; return { ...SEATED, lean: 0.16, tilt: lean * 0.4, armL: [-0.68 + q * 0.02, 0.02, 1.24, 0.46], armR: [-0.68 - q * 0.02, 0.02, 1.24, 0.46], head: [0.02, looks * 0.4, lean], yaw: 0.35 }; }
    case 'sprinkle': { const s = sin(t * 1.3); return { ...REST, lean: 0.14, turn: s * 0.16, armR: [-0.98, 0.1, 0.42, 0.1], armL: [-0.25, 0.2, 0.7, 0.2], head: [0.16, 0, 0], yaw: 0.5, down: 0.6 }; }
    case 'paint': { const a = t * 2.1; return { ...REST, armR: [-1.28 + sin(a) * 0.2, 0.06 + cos(a * 0.7) * 0.16, 0.5, 0.05], armL: [-0.55, 0.12, 1.15, 0.3], head: [0.02, sin(t * 0.7) * 0.08, 0.05], yaw: 0.7 }; }
    case 'sew': { const s = sin(t * 2.2); return { ...SEATED, lean: 0.2, armL: [-0.74 - s * 0.05, 0.04, 0.72, 0.2], armR: [-0.74 + s * 0.05, 0.04, 0.72, 0.2], head: [0.2, 0, 0], yaw: 0.4, down: 1 }; }
    case 'brush': { const s = sin(t * 11); return { ...REST, armR: [-1.42, 0.3 + s * 0.06, 1.92, 0.82], armL: [-0.1, 0.2, 0.5, 0.2], head: [-0.04, s * 0.025, 0.05], yaw: 0.15 }; }
    case 'comb': { const p = (t * 0.55) % 1; const k = p < 0.7 ? ease(p / 0.7) : 1 - ease((p - 0.7) / 0.3); return { ...REST, armR: mix([-1.95, 0.62, 1.75, 0.2], [-1.05, 0.62, 2.1, 0.1], k), armL: [-0.05, 0.16, 0.3, 0], head: [0.03, -0.08, 0.1], yaw: 0.2 }; }
    case 'count': { const p = (t * 1.7) % 1; const k = sin(p * PI); return { ...REST, armL: [-0.6, 0.02, 1.2, 0.5], armR: [-0.62 - k * 0.1, 0.02 + k * 0.2, 1.22, 0.5 - k * 0.3], head: [0.18, 0, 0.02], yaw: 0.25, down: 1 }; }
    case 'fix': { const s = sin(t * 4.2); return { ...REST, y: -0.5, lean: 0.3, legL: [1.52, 0.1, 1.5], legR: [0.02, 0.05, 1.56], armR: [-0.95 + s * 0.13, 0.08, 0.6, 0.2], armL: [-0.85, 0.08, 0.7, 0.2], head: [0.12, 0, s * 0.03], yaw: 0.55, down: 1 }; }
    case 'toss': { const { back, go } = tossAt(t); return { ...REST, lean: -0.05 * back + 0.16 * go, turn: 0.3 * back - 0.2 * go, legL: [0.2, 0.06, 0.12], legR: [-0.12, 0.06, 0.08], armR: mix(mix([-0.3, 0.14, 0.3, 0], [0.6, 0.2, 0.2, 0], back), [-1.45, 0.08, 0.15, 0], go), armL: [0.1, 0.25, 0.4, 0], head: [0.04, 0, 0], yaw: 0.8 }; }
    case 'speech': { const s = sin(t * 2.4 + seed); const up = talks ? ease(sin(t * 1.5) * 1.5 + 0.4) : 0; return { ...REST, lean: 0.05, armL: [-0.72, 0.2, 0.75, 0.1], armR: mix([-0.72, 0.2, 0.75, 0.1], [-1.35 + s * 0.2, 0.42, 1.0 + s * 0.2, -0.1], up), head: [-0.04, looks * 2, 0], yaw: 0.2 }; }
    case 'selfie': { const s = sin(t * 1.4) * 0.04; return { ...REST, tilt: 0.04, lean: -0.04, armR: [-1.72 + s, 0.72, 0.3, 0], armL: [-0.55, 0.7, 2.3, 0], head: [-0.1, 0.16, 0.12 + s], yaw: 0.1, legL: [0.08, 0.04, 0.3] }; }
    default: { const k = ease((t - 0.25) / 0.6); return { ...REST, lean: 0.12 * k, armR: mix(REST.armR, [-1.22, 0.02, 0.42, 0.1], k), armL: mix(REST.armL, [-1.02, 0.04, 0.72, 0.35], k), head: [0.06 + sin(t * 2.4) * 0.03, 0, 0.03], yaw: 0.55 }; }
  }
}

const STAND = { low: 0, lean: 0, hop: 0, legs: [[[-26, -66], [-27, -14]], [[26, -66], [27, -14]]], arms: [[-88, -178], [-70, -130], [90, -178], [76, -130]], nod: 0, lie: 0 };
const SEAT = { ...STAND, low: 50, seat: 1, legs: [[[52, -72], [44, -14]], [[84, -66], [88, -14]]] };
export function flatChore(act, t, seed = 0, talks = false) {
  switch (act) {
    case 'guitar': { const s = sin(t * 7.4); const b = sin(t * 3.7); return { ...STAND, low: abs(b) * 4, lean: b * 0.03, arms: [[-104, -196], [-128, -212 + sin(t * 1.8) * 5], [96, -172], [34 + s * 5, -146 + s * 14]], nod: b * 0.05 }; }
    case 'game': { const q = sin(t * 15) * 2; return { ...SEAT, lean: 0.08 + sin(t * 1.9) * 0.04, arms: [[-74, -170], [28, -178 + q], [106, -174], [78, -178 - q]], nod: 0.02 }; }
    case 'sprinkle': return { ...STAND, lean: 0.06, arms: [[-88, -178], [-60, -136], [112, -196], [128, -192 + sin(t * 1.3) * 5]], nod: 0.08 };
    case 'paint': { const a = t * 2.1; return { ...STAND, arms: [[-78, -170], [-2, -168], [112, -214], [142 + cos(a * 0.7) * 10, -262 + sin(a) * 30]], nod: 0 }; }
    case 'sew': { const s = sin(t * 2.2) * 5; return { ...SEAT, table: 1, lean: 0.1, arms: [[-80, -190], [36 + s, -190], [104, -192], [84 + s, -190]], nod: 0.1 }; }
    case 'brush': { const s = sin(t * 11) * 9; return { ...STAND, arms: [[-88, -178], [-70, -130], [118, -226], [58 + s, -278]], nod: 0.02 }; }
    case 'comb': { const p = (t * 0.55) % 1; const k = p < 0.7 ? ease(p / 0.7) : 1 - ease((p - 0.7) / 0.3); return { ...STAND, arms: [[-88, -178], [-70, -130], [130, -262], mix([84, -424], [100, -318], k)], nod: 0.04 }; }
    case 'count': { const k = sin(((t * 1.7) % 1) * PI); return { ...STAND, arms: [[-84, -174], [10, -186], [104, -182], [54 + k * 34, -196 - k * 16]], nod: 0.1 }; }
    case 'fix': { const s = sin(t * 4.2) * 9; return { ...STAND, low: 56, lean: 0.18, legs: [[[-6, -20], [-72, -14]], [[66, -76], [66, -14]]], arms: [[-60, -160], [72, -128], [104, -170], [112, -118 + s]], nod: 0.06 }; }
    case 'toss': { const { back, go } = tossAt(t); return { ...STAND, lean: 0.1 * go - 0.05 * back, arms: [[-88, -178], [-70, -130], mix(mix([90, -178], [40, -170], back), [112, -210], go), mix(mix([80, -122], [-30, -128], back), [164, -222], go)], nod: 0.03 }; }
    case 'speech': { const s = sin(t * 4.3); const up = talks ? 1 : 0; return { ...STAND, arms: [[-80, -188], [10, -172], [106, -192], mix([96, -172], [128 + s * 10, -262 + cos(t * 4.3) * 12], up)], nod: 0.02 }; }
    case 'selfie': return { ...STAND, lean: -0.04, arms: [[-106, -218], [-64, -290], [112, -262], [138, -352 + sin(t * 1.4) * 4]], nod: -0.05 };
    default: { const k = ease((t - 0.25) / 0.6); return { ...STAND, lean: 0.07 * k, arms: [mix([-88, -178], [-20, -178], k), mix([-70, -130], [74, -186], k), mix([90, -178], [104, -196], k), mix([76, -130], [146, -206], k)], nod: 0.04 + sin(t * 2.4 + seed) * 0.02 }; }
  }
}
