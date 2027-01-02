// What somebody means who talks to Jarvis as to a person, in Tagalog, English or both: a question about the work, or one of the orders of the console said in other words.
// What is not surely one of these is left as it was said. Pure, for the tests; the answers are made from the real state of the nodes.
const plain = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9ñ ]+/g, ' ').replace(/\s+/g, ' ').trim();
const MAKES = /\b(gawa|gawan|gawin|gumawa|magawa|make|create|tungkol|about|kwento|kuwento|story)\b/;
const ASKS = [
  ['thanks', /^(maraming )?(salamat|thank you|thanks|thank u)\b/],
  ['hello', /^(hello|hi|hey|hoy|kumusta|kamusta|musta|good (morning|afternoon|evening)|magandang (umaga|hapon|gabi|tanghali)|nandiyan ka ba|are you there)( ka| na)?$/],
  ['who', /^(sino ka|who are you|ano ka|what are you$|ano (ang )?pangalan mo|what is your name|what s your name)\b/],
  ['can', /\b(kaya mo|magagawa mo|can you do|ano ang (mga )?utos|what can i say|paano ka gamitin)\b/],
  ['left', /\b(ilang (minuto|oras|segundo)|gaano (pa )?katagal|matagal pa|malapit na ba|how (long|much longer|many minutes)|time left|kailan matatapos|when will)\b/],
  ['trouble', /\b(may (problema|mali|kulang|error|sira)|ano (ang |yung |yong )?(problema|mali|kulang|sira|error)|bakit (ayaw|hindi|huminto|tumigil)|any (problem|error)s?|(is|are) there (a |any )?(problem|error)s?|what s? ?(is )?(wrong|missing|the problem)|why (did|won|is|does))\b/],
  ['done', /\b(tapos (na|ka na) ?(ba)?|are you (done|finished)|is it (done|finished|ready)|ilan na (ang )?(tapos|nagawa)|how (far|many are done)|nasaan na)\b/],
  ['doing', /\b(ano (na )?(ang |yung |yong )?(ginagawa|nangyayari|gawa mo)|anong (ginagawa|nangyayari)|what (are you doing|is happening|s happening|are you working)|sino (ang )?(gumagawa|nagtatrabaho)|who is working)\b/],
  ['count', /^(ilan(g)? (ang |mga )?(node|nodes|bot|bots)|how many (nodes|bots))\b/],
  ['clock', /^(anong oras na|what time is it|oras na ba)\b/],
];
const EXTRA = /\b(mo|nga|po|please|pls|paki|ang|yung|yong|the|it|natin|lang|muna|naman|just|can you|could you|now|ngayon|ninyo|nyo|na|ka|up)\b/g;
const ALL = '(?: (?:video|lahat|all|everything|gawa|paggawa|trabaho|work|mga node|nodes))?';
const ORDERS = [
  [new RegExp(`^(?:simulan|simula|umpisahan|umpisa|magsimula|begin|start|run|patakbuhin|takbo|ituloy|go|let s go|tara|sige)${ALL}$`), () => 'simulan'],
  [new RegExp(`^(?:itigil|tigil|stop|hinto|ihinto|cancel|tumigil|huminto|pause|wag|huwag)${ALL}$`), () => 'itigil'],
  [/^(?:(?:buksan|ipakita|patingin|tingnan|panoorin|show|show me|open|play|watch|see|makita|nasaan|where is)(?: ng| sa)? )?(?:result|resulta|tapos video|finished video|video ko|my video|video)$/, () => 'resulta'],
  [/^(?:(?:buksan|ipakita|pumunta|punta|lumipat|show|show me|open|go to|switch to)(?: sa)? )(?:mapa|map)$/, () => 'mapa'],
  [/^(?:(?:buksan|ipakita|pumunta|punta|show|show me|open|go to)(?: sa)? )(?:storyboard|eksena|mga eksena|scenes)$/, () => 'storyboard'],
  [/^(?:ayusin|ayos|ayusin mga|fix|repair|kumpunihin)(?: (?:mali|mga mali|problema|problem|problems|error|errors|sira|kulang))?$/, () => 'ayusin'],
  [/^(?:i undo|undo|ibalik|ibalik dati|bawiin|take back)$/, () => 'undo'],
  [/^(?:turn off|switch off|patayin|i off|disable|huwag gamitin|wag gamitin|alisin)(?: node)? (.+)$/, (m) => `patayin ${m[1]}`],
  [/^(?:turn on|switch on|buhayin|i on|enable|gamitin)(?: node)? (.+)$/, (m) => `buhayin ${m[1]}`],
  [/^(?:buksan|open|ipakita|show|show me|puntahan|go to|pumunta sa|tingnan)(?: node| settings ng)? (.+)$/, (m) => `buksan ${m[1]}`],
  [/^(?:subukan|try|test)(?: node)? (.+)$/, (m) => `subukan ${m[1]}`],
];
const NUMBER = { isa: 1, one: 1, dalawa: 2, two: 2, tatlo: 3, three: 3, apat: 4, four: 4, lima: 5, five: 5, anim: 6, six: 6, pito: 7, seven: 7, walo: 8, eight: 8, siyam: 9, nine: 9, sampu: 10, ten: 10 };
// Gives { ask } for a question, { order } for an order in the words of the console, or {} when it is neither. knows(name): is there a node of that name?
export function meanOf(text, knows = () => true) {
  const said = plain(text).replace(/^(?:(?:hey|hi|ok|okay|hoy) )?(?:jarvis|jervis|garvis|jarvi)\b ?/, ''); if (!said) return { ask: 'hello' }; if (said.split(' ').length > 9) return {};
  const makes = MAKES.test(said); for (const [ask, words] of ASKS) if (words.test(said) && !(makes && ask !== 'can' && ask !== 'left' && ask !== 'doing')) return { ask };
  const short = said.replace(EXTRA, ' ').replace(/\s+/g, ' ').trim(); for (const [words, order] of ORDERS) { const m = short.match(words); if (!m) continue; if (m[1]) { const name = NUMBER[m[1]] ? String(NUMBER[m[1]]) : m[1]; if (!knows(name)) continue; m[1] = name; } return { order: order(m) }; }
  return {};
}
// f: { running, now, say, left, lack: [text], bad: [name], done, all, bots, result, clock }. One or two short sentences.
export function answerTo(ask, f) {
  if (ask === 'hello') return f.running ? 'Narito ako. Gumagawa ako ng video ngayon.' : 'Narito ako. Ano ang gagawin ko?'; if (ask === 'thanks') return 'Walang anuman. Sabihin lang kung may ipapagawa ka.'; if (ask === 'who') return 'Ako si Jarvis, ang katulong mo sa paggawa ng video.'; if (ask === 'clock') return `${f.clock} na.`;
  if (ask === 'can') return 'Sabihin mo: simulan, itigil, buksan ang thumbnail, ayusin ang mali, o gawa ka ng video tungkol sa gusto mo.'; if (ask === 'count') return `${f.all} node ang gagamitin, at ${f.bots} bot ang may gawain.`;
  if (ask === 'left') return f.running ? (f.left ? `${f.left}.` : 'Hindi ko pa alam. Unang beses ko itong gagawin sa device na ito.') : f.left ? `Kapag sinimulan: ${f.left}.` : 'Malalaman ko ang tagal pagkatapos ng unang takbo.';
  if (ask === 'doing') return f.running ? (f.now ? `${f.now}: ${f.say || 'Gumagawa'}` : 'Naghahanda ako.') : f.result ? 'Tapos na ang video. Naghihintay ako ng utos.' : 'Wala pa akong ginagawa. Pindutin ang Simulan.';
  if (ask === 'trouble') return f.bad.length ? `Hindi natuloy: ${f.bad[0]}. Sabihin mong ayusin.` : f.lack.length ? `${f.lack[0]}.` : f.running ? 'Walang problema. Tuloy ang gawa.' : 'Walang problema. Puwede nang simulan.';
  return f.running ? `${f.done} sa ${f.all} node ang tapos na.` : f.result ? 'Oo, tapos na ang video. Sabihin mong ipakita ang video.' : 'Hindi pa. Wala pang nasisimulan.';
}

// Where somebody wants to go who speaks on the home page: { place } is a page, { idea } a video to be made, {} neither. The first that fits wins.
export const PLACES = { nodes: ['nodes.html', 'Nodes', true], live: ['live.html', 'Live editor'], editor: ['./#editor', 'Editor'], office: ['office.html', 'Mga bot', true], chat: ['chat.html', 'AI chat'], photo: ['photo.html', 'Photo'], box: ['box.html', '24/7', true], record: ['record.html', 'Mag-record'], projects: ['projects.html', 'Mga project'], characters: ['characters.html', 'Mga tauhan'], teach: ['teach.html', 'Instructions'], calendar: ['calendar.html', 'Kalendaryo', true], youtube: ['youtube.html', 'YouTube', true], inbox: ['inbox.html', 'Inbox', true], control: ['control.html', 'Control', true], security: ['security.html', 'Security'], settings: ['settings.html', 'Settings'], profile: ['profile.html', 'Profile'] }; // the third: only for the owner
const GO = [
  ['calendar', /\b(calendar|kalendaryo|schedule|iskedyul)\b/], ['youtube', /\b(youtube|views|view|subscribers?|analytics|flop|bagsak)\b/], ['box', /\b(24 7|twenty four seven|bente kwatro|habang tulog|automation|auto edit)\b/], ['live', /\b(live editor|live|copy style)\b/], ['record', /\b(mag ?record|record|recording|camera|screen)\b/], ['photo', /\b(photos?|litrato|larawan|pictures?|thumbnail|collage)\b/], ['inbox', /\b(inbox|comments?|messages?|mensahe)\b/], ['office', /\b(office|opisina|bots?|robots?)\b/], ['characters', /\b(characters?|tauhan|mga tauhan|stickman)\b/], ['projects', /\b(projects?|proyekto|huling gawa|last video)\b/], ['control', /\b(control|users?|mga tao)\b/], ['security', /\b(security|seguridad)\b/], ['profile', /\b(profile|account|sign in|log ?in)\b/], ['settings', /\b(settings?|itsura|kulay ng site)\b/], ['chat', /\b(chat|script|title|hook|hooks|ideas?|ideya|kausap)\b/], ['nodes', /\b(nodes?|jarvis mode)\b/], ['editor', /\b(editor|edit|i edit|mag edit)\b/],
];
const WANTS = /\b(gawa|gawan|gumawa|make|create|generate|gusto ko ng)\b.*\b(video|kwento|kuwento|story|animation|animated|reel|short|tiktok|tungkol|about)\b/;
export const wantsVideo = (text) => MAKES.test(plain(text)) && !/^(bakit|paano|pano|ano|anong|alin|why|how|what|which|sino|kailan|saan)\b/.test(plain(text));
// careful: somebody who knows more stands behind, so only what is surely a page is taken.
export function placeOf(text, careful = false) { const said = plain(text); if (!said) return {}; if (WANTS.test(said) && !/^(paano|pano|bakit|how|why)\b/.test(said)) return { idea: String(text).trim() }; if (careful && !/^(paki )?(buksan|open|pumunta|punta|go|ipakita|show|dalhin)\b/.test(said) && (said.split(' ').length > 4 || /^(bakit|paano|pano|ano|anong|why|how|what|sino|who)\b/.test(said))) return {}; const hit = said.split(' ').length < 10 && GO.find(([, words]) => words.test(said)); return hit ? { place: hit[0] } : {}; }
