import { tooLong } from './ending.js';
import { soundOf } from './plan.js';
import { startOf, totalOf } from './timeline.js';

// Where a video wants a sound effect, read from its words, its cuts and its silences. No AI, no page: the Live editor, the nodes and the tests use it.
export const SOUND_MOODS = [
  ['auto', 'Kusa, ayon sa kuwento'], ['kuwento', 'Kuwento, parang sine'], ['nakakatawa', 'Nakakatawa'], ['meme', 'Meme'], ['suspense', 'Suspense'], ['laro', 'Laro'], ['malinis', 'Malinis, hiwa lang'],
];
export const HOW_MANY = [['0.5', 'Kaunti'], ['1', 'Katamtaman'], ['2', 'Marami']];

// [what is said, the sound, how much it matters]. A longer word is found by its beginning when it ends in *.
const WORDS = [
  ['haha* hehe* tawa* natawa* tumawa* nakakatawa* lol funny laugh*', 'Tawa', 3], ['halakhak* humalakhak*', 'Halakhak', 3], ['kinilig* kilig* crush', 'Hagikgik', 2],
  ['iyak* umiyak* umiiyak* naiyak* luha* lungkot* malungkot* cry* sad', 'Iyak', 3], ['aray* nasaktan* masakit sakit ouch', 'Aray', 3], ['hala naku nako patay lagot oops', 'Uh-oh', 3],
  ['wow grabe* ganda maganda* galing* magaling* amazing ang-ganda', 'Wow', 2], ['ano bakit huh paano what why', 'Ha?', 1], ['sigaw* sumigaw* takot* natakot* nakakatakot* multo* scary scream*', 'Sigaw', 3],
  ['tulog* natulog* natutulog* antok* inaantok* sleep*', 'Hilik', 3], ['busog* nabusog* dighay* dumighay*', 'Dighay', 3], ['utot* umutot* mabaho* baho kabaho*', 'Utot', 3], ['sipon* bahing* bumahing* sick', 'Bahing', 3],
  ['uhaw* inom* uminom* tubig drink', 'Lunok', 1], ['halik* hinalikan* mahal love kiss', 'Halik', 1], ['salamat* palakpak* thank* congrat*', 'Palakpakan', 2], ['panalo* nanalo* tagumpay* yehey win winner', 'Yehey', 3],
  ['talo* natalo* bigo* nabigo* fail*', 'Womp womp', 3], ['aso asong aso* tuta* dog', 'Kahol ng aso', 3], ['pusa* pusang kuting* cat', 'Ngiyaw ng pusa', 3], ['kalabaw* baka bakang cow', 'Unga ng kalabaw', 3], ['kambing* goat', 'Kambing', 3],
  ['pato* itik* bibe* duck*', 'Pato', 3], ['manok* itlog* inahin* chicken egg*', 'Putak ng manok', 3], ['umaga umagang tandang* gising* nagising* morning', 'Tilaok', 2], ['baboy* biik* pig', 'Baboy', 3], ['unggoy* matsing* monkey', 'Unggoy', 3],
  ['kabayo* horse', 'Kabayo', 3], ['palaka* frog', 'Palaka', 3], ['ibon* bird*', 'Huni ng ibon', 3], ['tahimik* gabi gabing quiet night', 'Kuliglig', 2],
  ['pera* perang piso* pesos bayad* binayaran* kita kumita* mura* tipid* ipon* mag-ipon money', 'Barya', 2], ['mali maling hindi huwag wag bawal* wrong', 'Mali', 1], ['tama tamang tumpak* correct', 'Tama', 2],
  ['nahulog* nadulas* natumba* bumagsak* bagsak* fall fell', 'Nadulas', 3], ['takbo* tumakbo* tumatakbo* mabilis* run fast', 'Takbong cartoon', 2], ['talon* tumalon* jump*', 'Boing', 2], ['suntok* sinuntok* away nag-away* punch*', 'Suntok', 3],
  ['sabog* sumabog* pumutok* explode*', 'Pagsabog', 3], ['basag* nabasag* sinira* nasira* broken', 'Basag na salamin', 3], ['magic mahika* himala* biglang', 'Magic', 2], ['kotse* sasakyan* jeep* car', 'Busina', 2], ['tricycle* motor* motorsiklo*', 'Tricycle', 3],
  ['pulis* sunog* ambulansya* police', 'Sirena', 3], ['tawag* tumawag* cellphone phone call', 'Ring ng phone', 2], ['pinto* kumatok* katok* door', 'Katok', 2], ['luto* nagluto* magluto* prito* ulam* cook*', 'Prito', 2],
  ['kamera litrato* picture photo', 'Shutter', 2], ['oras segundo minuto time', 'Orasan', 1], ['puso* kinabahan* kaba* heart', 'Tibok ng puso', 3], ['handa* simula* umpisa* start', 'Drumroll', 1], ['joke* biro* patawa*', 'Ba dum tss', 3],
  ['bumukas* binuksan* bumubukas* creak* opened opens', 'Bumukas na pinto', 3], ['yakap* niyakap* yumakap* hug*', 'Yakap', 2], ['dinampot* pinulot* kinuha* picked grabbed', 'Dinampot', 1], ['inilapag* ipinatong* inilagay*', 'Inilapag', 1], ['nabitawan* nalaglag* dropped', 'Nahulog ang gamit', 3],
  ['hacker* hack* code* computer* password*', 'Type ng hacker', 3], ['robot* makina* machine', 'Robot', 2], ['ulan umuulan* umulan* rain*', 'Buhos ng ulan', 3], ['kidlat* kumidlat* kulog* kumulog* lightning thunder*', 'Kidlat', 3], ['alon* dagat* waves sea', 'Alon sa dagat', 2], ['apoy* nasusunog* siga* fire*', 'Apoy', 3], ['dahon* gubat* kagubatan* forest leaves', 'Kaluskos ng dahon', 2],
  ['eroplano* airplane plane', 'Eroplano', 3], ['bisikleta* bike*', 'Bell ng bisikleta', 3], ['kape* tsaa* coffee', 'Ibinuhos na kape', 2], ['kumain* kumakain* nguya* ngumunguya* pagkain* eat*', 'Nguya', 1], ['susi* key keys', 'Susi', 2], ['bintana* window*', 'Bintana', 2], ['ilaw* light lights', 'Switch ng ilaw', 2],
  ['kadena* chain*', 'Kadena', 3], ['manika* doll*', 'Music box', 3], ['multong kaluluwa* ghost*', 'Multo', 3], ['humihinga* hininga* breath*', 'Mabigat na hinga', 2], ['kuko* kalmot* kinalmot* scratch*', 'Kalmot', 3], ['sahig* yabag* hagdan* footstep* stairs', 'Yabag sa kahoy', 3], ['hangin* wind windy', 'Whoosh', 2], ['anino* dilim* madilim* shadow* dark darkness bulong* bumulong* whisper*', 'Kilabot', 3], ['nawala* naglaho* vanish* disappear*', 'Baligtad', 3],
].flatMap(([words, kind, weight]) => words.split(' ').map((w) => ({ word: w.replace('*', ''), whole: !w.endsWith('*'), kind, weight })));
const CUTS = { kuwento: ['Whoosh', 'Swoosh', 'Dumaan'], nakakatawa: ['Swoosh', 'Pop', 'Slide pataas', 'Plok', 'Laruang goma'], meme: ['Scratch ng plaka', 'Swoosh', 'Boom', 'Pop'], suspense: ['Whoosh', 'Baligtad', 'Sub drop'], laro: ['Talon', 'Barya', 'Laser', 'Power up'], malinis: ['Whoosh', 'Swoosh'] };
const PAUSE = { kuwento: ['Tibok ng puso'], nakakatawa: ['Kuliglig', 'Ba dum tss', 'Tawa'], meme: ['Ba dum tss', 'Kuliglig', 'Dun dun dun'], suspense: ['Tibok ng puso', 'Orasan'], laro: [], malinis: [] };
const EMPTY = { kuwento: ['Whoosh', 'Sub drop'], nakakatawa: ['Boing', 'Tawa', 'Laruang goma', 'Hagikgik', 'Plok'], meme: ['Air horn', 'Uh-oh', 'Womp womp', 'Boom'], suspense: ['Kilabot', 'Tibok ng puso', 'Mabigat na hinga', 'Yabag sa kahoy', 'Dun dun dun'], laro: ['Barya', 'Tama', 'Power up'], malinis: [] };
const DARK = /Kilabot|Langitngit|Whoosh|Baligtad|Sigaw|Iyak|Tibok|Orasan|Basag|Katok|Kuliglig|Sirena|Kahol|Pagsabog|Ring|Suntok|Bumukas|Nahulog|Kidlat|ulan|hangin|Kaluskos|Kadena|Music box|Multo|hinga|Kalmot|Yabag|Malayong|Bintana|Susi|Switch|Apoy/; // the words that fit a story full of suspense
const END = { kuwento: 'Boom', nakakatawa: 'Tadaan', meme: 'Bida na', suspense: 'Dun dun dun', laro: 'Tama', malinis: '' };
const LOUD = { Whoosh: 0.55, Swoosh: 0.5, Kuliglig: 0.5, Mali: 0.6, 'Air horn': 0.55, Buzzer: 0.5, Sirena: 0.5, Orasan: 0.6, 'Tibok ng puso': 0.8, 'Buhos ng ulan': 0.45, 'Malakas na hangin': 0.5, 'Alon sa dagat': 0.5, Apoy: 0.5, Nguya: 0.45, Damit: 0.4, Yakap: 0.5, 'Type ng hacker': 0.5, 'Daloy ng data': 0.4 };
export const loudOf = (kind) => LOUD[kind] || 0.7;

const plain = (text) => text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9-]/g, '');
export function soundFor(text) {
  const said = plain(text); if (!said) return null;
  return WORDS.filter((w) => (w.whole ? said === w.word : said.startsWith(w.word) && said.length - w.word.length < 6)).sort((a, b) => b.word.length - a.word.length)[0] || null;
}

// What the film is about, from its words: a scary one, a funny one, or a story. Without words only the cuts are heard.
const SCARY = /multo|takot|dilim|anino|aswang|patay|dugo|sigaw|bulong|libing|sumpa|horror|ghost|scar(y|ed)|dark|shadow|blood|dead|whisper|curse|kill/g; const FUNNY = /haha|hehe|tawa|joke|biro|prank|utot|kalokohan|funny|laugh|silly/g;
export function moodOf(text) { const t = text.toLowerCase(); const [scary, funny] = [SCARY, FUNNY].map((re) => (t.match(re) || []).length); return !t.trim() ? 'malinis' : funny >= 2 && funny > scary ? 'nakakatawa' : scary >= 2 ? 'suspense' : 'kuwento'; }
const SERIOUS = new RegExp(`${DARK.source}|Barya|Palakpakan|Busina|Tricycle|Shutter|Prito|Tilaok|Ngiyaw|Huni|Kabayo|Unga|Magic|Yehey|Yakap|Dinampot|Inilapag|hacker|Robot|Alon|Eroplano|Bell ng|kape|Nguya`); // a story does not burp
// The arc of a story: a hit under the hook, a rise into the turn, and a boom on it. The turn is the first line after two thirds, best after a silence.
function arcOf(lines, seconds) {
  if (seconds < 8 || lines.length < 3) return []; const late = lines.map((l, i) => ({ at: l[0].start, gap: i ? l[0].start - lines[i - 1].at(-1).end : 0 })).filter((l) => l.at > seconds * 0.55 && l.at < seconds * 0.88); if (!late.length) return [];
  const turn = late.reduce((a, b) => (b.gap > a.gap + 0.05 ? b : a)).at; return [['Sub drop', 0.04, 5, 'Hook'], ['Baligtad', Math.max(0, turn - 1.5), 6, 'Papunta sa bigla'], ['Boom', turn - 0.05, 7, 'Ang bigla']];
}

// captions: lines of words [{ word, start, end }]; cuts: seconds; taken: seconds that have a sound already.
// Returns [{ kind, start, volume, why }], in time order, never two close together and never the same joke again and again.
export function soundPlan({ captions = [], cuts = [], seconds, mood: asked = 'nakakatawa', much = 1, taken = [], chosen = false, picks = [] }) { // chosen: somebody has put sounds on the words already, so only the cuts and the arc of the story are filled in
  const mood = asked === 'auto' ? moodOf(captions.flat().map((w) => w.word).join(' ')) : asked;
  const gap = 1.3 / Math.max(0.4, Number(much)); const wishes = []; const add = (kind, start, weight, why) => { if (kind && start >= 0 && start < seconds - 0.15) wishes.push({ kind, start, weight, why }); };
  const turn = (list, i) => (picks.length ? picks : list)[i % (picks.length || list.length)]; // the sounds that the owner marked come first, wherever the words do not ask for another one
  cuts.forEach((at, i) => add(turn(CUTS[mood], i), at - 0.12, mood === 'malinis' ? 4 : 1.5, 'Paglipat ng clip'));
  const lines = captions.filter((l) => l.length);
  if (mood !== 'malinis') {
    if (!chosen) lines.flat().forEach((w) => { const hit = soundFor(w.word); if (hit && (mood !== 'suspense' || DARK.test(hit.kind)) && (mood !== 'kuwento' || SERIOUS.test(hit.kind))) add(hit.kind, Math.max(w.start, w.end - 0.12), hit.weight, `“${w.word.replace(/[.,!?“”"]/g, '')}”`); });
    lines.forEach((l, i) => { const end = l.at(-1).end; const next = lines[i + 1]?.[0].start ?? seconds; if (next - end > 0.9 && (PAUSE[mood].length || picks.length)) add(turn(PAUSE[mood], i), end + 0.12, 2.5, 'Tahimik na sandali'); });
    if (seconds > 5) add(END[mood], Math.max(0, seconds - 1.7), 2, 'Dulo ng video');
    if (['kuwento', 'suspense'].includes(mood)) for (const w of arcOf(lines, seconds)) add(...w);
    if (!lines.length) { const step = Math.max(2.4, gap * 2.2); for (let t = 1.2, i = 0; t < seconds - 1; t += step, i++) add(turn(EMPTY[mood], i), t, 1, 'Pampasigla'); }
  }
  const kept = []; const uses = new Map();
  for (const w of wishes.sort((a, b) => b.weight - a.weight || a.start - b.start)) {
    if (kept.some((k) => Math.abs(k.start - w.start) < gap) || taken.some((t) => Math.abs(t - w.start) < (chosen ? 1 : 0.35))) continue;
    const n = uses.get(w.kind) || 0; if (mood !== 'malinis' && n >= 2 + Math.floor(seconds / 45)) continue;
    uses.set(w.kind, n + 1); kept.push(w);
  }
  return kept.sort((a, b) => a.start - b.start).slice(0, 60).map(({ kind, start, why }) => ({ kind, start: Math.round(start * 100) / 100, volume: Math.round(loudOf(kind) * (['kuwento', 'suspense'].includes(mood) && lines.some((l) => l[0].start < start + 0.5 && l.at(-1).end > start) ? 0.62 : 1) * 100) / 100, why })); // softer while somebody speaks
}

// One tap: a joke made of a sound and what the picture does with it. tool: from the kit of the editor, used on a short part of the clip from the line on.
export const GAGS = [
  { id: 'boom', name: 'Boom zoom', about: 'Biglang lapit at malakas na boom', sound: 'Boom', part: 1, tool: 'punch2' },
  { id: 'fail', name: 'Fail', about: 'Dahan-dahang lumalayo habang womp womp', sound: 'Womp womp', part: 1.8, tool: 'slowOut' },
  { id: 'scratch', name: 'Teka lang', about: 'Scratch ng plaka at tigil ang larawan', sound: 'Scratch ng plaka', part: 0, tool: 'freeze' },
  { id: 'shakehorn', name: 'Air horn', about: 'Biglang lapit at busina ng meme', sound: 'Air horn', part: 1.4, tool: 'punch2' },
  { id: 'drama', name: 'Drama', about: 'Dahan-dahang lapit at dun dun dun', sound: 'Dun dun dun', part: 2.4, tool: 'slowIn' },
  { id: 'crickets', name: 'Walang tumawa', about: 'Kuliglig habang dahan-dahang lumalapit', sound: 'Kuliglig', part: 1.8, tool: 'slowIn' },
  { id: 'rimshot', name: 'Joke lang', about: 'Ba dum tss at tawanan', sound: 'Ba dum tss', then: 'Tawa', part: 0 },
  { id: 'boingy', name: 'Boing', about: 'Tumatalbog ang larawan', sound: 'Boing', part: 1, tool: 'bounceIn' },
  { id: 'dizzy', name: 'Nahilo', about: 'Lasing na camera at ikot ng ulo', sound: 'Ikot ng ulo', part: 1.6, tool: 'sway' },
  { id: 'hero', name: 'Bida', about: 'Epic na pasok, dahan-dahang lapit', sound: 'Bida na', part: 1.8, tool: 'slowIn' },
  { id: 'clap', name: 'Palakpakan', about: 'Yehey, palakpak at confetti', sound: 'Yehey', then: 'Palakpakan', part: 0 },
  { id: 'slip', name: 'Nadulas', about: 'Tumatagilid ang larawan at bagsak', sound: 'Nadulas', part: 1, tool: 'dutch' },
];

// The sounds that were written for the scenes, on the word that was named. scenes: [{ from, to, cues: [{ sound, on, loud }] }] in seconds of the film.
const LEVEL = { soft: 0.55, normal: 1, strong: 1.35 };
export function putCues(ed, scenes) {
  const words = ed.captions.flat(); const made = [];
  for (const { from, to, cues = [] } of scenes) for (const { sound, on = '', loud = 'normal' } of cues) {
    const inside = words.filter((w) => w.start >= from - 0.15 && w.start < to); const wish = on.split(/\s+/).map(plain).filter(Boolean); let start = from + 0.05;
    if (on === 'end') start = to - 0.7; else if (wish.length && on !== 'start') { const i = inside.findIndex((_, n) => wish.every((w, k) => plain(inside[n + k]?.word || '') === w)); const hit = inside[i >= 0 ? i + wish.length - 1 : inside.findIndex((w) => plain(w.word).startsWith(wish[0]))]; if (!hit) continue; start = Math.max(hit.start, hit.end - 0.12); } // a word that is not said gets no sound
    if (made.some((m) => Math.abs(m.start - start) < 0.12 && m.kind === sound)) continue;
    const s = soundOf(sound, made.length, Math.max(0, start), Math.round(Math.min(1, loudOf(sound) * (LEVEL[loud] || 1) * 0.85) * 100) / 100, ed.newId); if (s) made.push({ id: s.id, kind: sound, start: s.start, sound: s });
  }
  if (made.length) ed.put({ sounds: [...ed.sounds, ...made.map((m) => m.sound)] });
  return made;
}
// Puts the sounds into an open editor. Returns what was put: [{ id, kind, start, why }].
export function putSounds(ed, { mood = 'nakakatawa', much = 1, chosen = false, picks = [] } = {}) {
  const cuts = ed.clips.slice(1).map((_, i) => startOf(ed.clips, i + 1));
  const plan = soundPlan({ captions: ed.captions, cuts, seconds: totalOf(ed.clips), mood, much, chosen, picks, taken: ed.sounds.map((s) => s.start) });
  const made = plan.map((p, i) => ({ ...p, sound: soundOf(p.kind, i, p.start, p.volume, ed.newId) })).filter((p) => p.sound).map((p) => (picks.includes(p.kind) ? { ...p, sound: { ...p.sound, picked: true } } : p)).filter((p) => !tooLong(p.sound));
  if (made.length) ed.put({ sounds: [...ed.sounds, ...made.map((p) => p.sound)].sort((a, b) => a.start - b.start) });
  return made.map(({ sound, kind, start, why }) => ({ id: sound.id, key: sound.key, kind, start, why }));
}
