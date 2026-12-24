// What the owner orders in the chat of the office, read without AI, so that the bots obey at once and also when the free AI is used up.
const plain = (text) => text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’']/g, '').replace(/[^\w\s/:.,?-]/g, ' ').replace(/\s+/g, ' ').trim();
const count = (text) => text.split(' ').filter(Boolean).length;

const PLAY = /\b(\w*laro\w*|mag-?lalaro|nag-?lalaro|play|pahinga|mag-?pahinga|break)\b/;
const NO_MORE = /\b(wag|huwag|tigil\w*|itigil|tumigil|tama na|hinto|ihinto|huminto|bawal|stop|puro|bakit|lagi\w*|ayaw|ayoko|hindi|di|instead|quit)\b/;
const DESK = /\b(balik|bumalik|magbalik|punta|pumunta|upo|umupo|maupo|diretso|pwesto|pumwesto|bumaba|pasok|pumasok)\b.*\b(mesa|lamesa|pwesto|puwesto|desk|trabaho|work|opisina|office|upuan|computer)\b/;
const AT_DESK = /^(sa |mga )?(mesa|lamesa|pwesto|puwesto|desk)\b/;
const WORK = /^((sige|cge|oy|hoy|ok|okay|guys|mga bot|lahat|hala|please|paki) )*(mag-?trabaho|mag-?tatrabaho|trabaho|work|mag-?work|kilos|kumilos|galaw|gumawa|gawa|gawin|simulan|umpisahan|start|go|ituloy|tuloy|tapusin|run)( (na|nyo|ninyo|mo|kayo|ka|kayong|lahat|po|muna|ulit|ngayon|now|bot|bots|office|mga|yan|iyan|nga|naman|ang|gawain|gagawin|trabaho|naghihintay|video|to|get))*[.!]*$/;
const STOP = /^((sige|oy|hoy|ok|okay|guys|please|paki) )*(itigil|tigil|tumigil|stop|hinto|ihinto|huminto|cancel|kanselahin|i-cancel|tama na)( (na|mo|nyo|ninyo|muna|yan|iyan|po|lahat|kayo|ka|ang|edit|video|ginagawa|gawa|ito|nga))*[.!]*$/;
const STATUS = /\b(ano|anong|kumusta|kamusta|musta)\b.*\b(ginagawa|gawa|balita|update)\b|\b(tapos na ba|nasaan na|asan na|matagal pa ba|gaano pa katagal)\b/;
const FILL = '(?:ka|kayo|mo|nyo|ninyo|ako|nga|po|na|naman|ng|nang|sana|please|a|an|the|me|us|isa|isang|one|ai|bago|bagong|new|maikli|maikling|short|animated|animation|cartoon|2d|tagalog|english|\\d+[ -]?(?:segundo|seconds?|minuto|minutes?|sec|min|s)(?:ng)?|content|youtube|tiktok|facebook|reels?)';
const MAKE = new RegExp(`\\b(?:gumawa|gawa|gawan|igawa|gagawa|gawin|make|create|generate)(?: ${FILL})* (?:na )?(?:videos?|vid|reels?|animation|shorts?)\\b(.*)$`);
const ELSEWHERE = /\b(24\/7|cloud|bukas|mamaya|schedule\w*|i-?skedyul\w*|i-?post|ipost|post mo|upload|lunes|martes|miyerkules|huwebes|biyernes|sabado|linggo|mga video|videos)\b|\b([2-9]|\d\d|dalawa\w*|tatlo\w*|apat|lima\w*) (na |bagong |maikling |ai )*(video|vid|reel)/;

// A game of the bots that is asked for by name, or ''.
const GAMES = [['chase', /\b(mag)?(hahabulan|habulan|habol|chase|tag|taya-?tayaan)\b/], ['hide', /\b(mag)?(tataguan|taguan|tago|hide and seek|bulaga)\b/], ['dance', /\b(mag|su)?(sasayaw|mayaw|sayaw|sayawan|dance|party)\b/], ['train', /\b(pila|pumila|magpila|tren|parada|karera|magkarera|race)\b/], ['ball', /\b(mag)?(bola|bobola|volleyball|basketball)\b/], ['talk', /\b(mag)?(-?usap-?usap|kuwentuhan|kwentuhan|kukuwentuhan|chismis\w*|tsismis\w*|usap)( na| muna)? (kayo|kayong lahat|kayong dalawa)\b|\b(magkuwentuhan|magkwentuhan|magusap)\b/]];
export function gameIn(text) {
  const t = plain(text);
  if (count(t) > 8 || NO_MORE.test(t) || /\b(video|gawan|gumawa|edit|tungkol|musika|music|script)\b/.test(t)) return '';
  return GAMES.find(([, test]) => test.test(t))?.[0] || '';
}
// { kind: 'desk' | 'play' | 'work' | 'stop' | 'status' | 'make', topic }, or null when the AI has to read it.
export function orderIn(text) {
  const t = plain(text);
  const words = count(t);
  if (!t) return null;
  if (STOP.test(t)) return { kind: 'stop' };
  if (words <= 16 && NO_MORE.test(t) && PLAY.test(t)) return { kind: 'desk' };
  if (words <= 12 && (DESK.test(t) || (AT_DESK.test(t) && words <= 5))) return { kind: 'desk' };
  if (WORK.test(t)) return { kind: 'work' };
  if (words <= 7 && PLAY.test(t) && !NO_MORE.test(t) && !/\b(video|music|musika|edit|play button|tungkol)\b/.test(t)) return { kind: 'play' };
  const made = t.match(MAKE);
  if (made && !ELSEWHERE.test(t)) return { kind: 'make', topic: topicOf(text) };
  if (words <= 9 && STATUS.test(t)) return { kind: 'status' };
  return null;
}
// An automation in words: "gumawa araw-araw ng video tungkol sa pag-iipon tuwing 7 pm". Returns null, { off: true } or { topic, days, hour, trend }.
const DAY_NAMES = [/\blinggo\b/, /\blunes\b/, /\bmartes\b/, /\bmiyerkules\b/, /\bhuwebes\b/, /\bbiyernes\b/, /\bsabado\b/];
const AGAIN = /\b(araw[ -]?araw|gabi[ -]?gabi|umaga[ -]?umaga|(bawat|kada|tuwing|every) (araw|gabi|umaga|hapon|tanghali|linggo|lunes|martes|miyerkules|huwebes|biyernes|sabado|day|night)|everyday|daily|automation|i-?automate|automatic\w*)\b/;
export function autoIn(text) {
  const t = plain(text);
  if (!AGAIN.test(t.replace(/\baraw[ -]araw na (?!video|gawa|gumawa)/g, ' '))) return null; // "ang araw-araw na buhay" is a subject
  if (/\b(itigil|patayin|i-?off|ihinto|stop|turn off)\b/.test(t)) return { off: true };
  if (/^\W*(ano|paano|bakit|kailan|ilan|may|what|how|when)\b/.test(t) || !/\b(video|videos|vid|reels?|shorts?|animation)\b/.test(t)) return null;
  const [, h, half] = t.match(/\b(?:alas ?|ng |at |tuwing |sa )?(\d{1,2})(?::\d\d)? ?(am|pm|a\.m|p\.m|ng umaga|ng hapon|ng gabi|ng tanghali|umaga|hapon|gabi)\b/) || [];
  const late = /p|hapon|gabi/.test(half || '');
  const hour = h ? (Number(h) % 12) + (late || (half?.includes('tanghali')) ? 12 : 0) : /\bumaga\b/.test(t) ? 8 : /\btanghali\b/.test(t) ? 12 : /\bhapon\b/.test(t) ? 15 : 18;
  const named = /\b(bawat|kada|tuwing|every)\b/.test(t) ? DAY_NAMES.flatMap((test, i) => (test.test(t) ? [i] : [])) : [];
  // The time and the days are not what the video is about.
  const about = topicOf(text.replace(/[,.]?\s*\b(tuwing|bawat|kada|every|alas|sa|ng|at)?\s*\d{1,2}(:\d\d)?\s*(am|pm|ng umaga|ng hapon|ng gabi|ng tanghali)\b/gi, ' ').replace(/[,.]?\s*\b(tuwing|bawat|kada|every)\s+(araw|gabi|umaga|hapon|tanghali|linggo|lunes|martes|miyerkules|huwebes|biyernes|sabado|day|night)(\s*(,|at)\s*(linggo|lunes|martes|miyerkules|huwebes|biyernes|sabado))*\b/gi, ' ').replace(/\b(araw[ -]?araw|gabi[ -]?gabi|everyday|daily|automatic\w*|i-?automate|automation)\b/gi, ' '));
  const trend = !about || /\b(uso|trend\w*)\b/i.test(about);
  return { topic: trend ? '' : about, trend, days: named.length ? named : [0, 1, 2, 3, 4, 5, 6], hour: hour % 24 };
}
// What a video is about: "gumawa ka ng video tungkol sa pag-iipon" -> "pag-iipon". Empty when it is not said.
export function topicOf(text) {
  const all = text.replace(/\s+/g, ' ').trim();
  const about = all.match(/\b(?:tungkol|patungkol|ukol|about)\s+(?:(?:sa|kay|kina|the)\s+)?(.+)$/i)?.[1];
  const rest = about || all.match(/\b(?:videos?|vid|reels?|animation|shorts?)\b\s*(?:(?:na|ng|nang|kung|for|para sa|of|sa|po|nga|naman|please|:|-)\s*)*(.*)$/i)?.[1] || '';
  const clean = rest.replace(/[\s.,!]+$/, '').replace(/^(po|nga|naman|please|na|ulit|ngayon|lang)$/i, '').trim();
  return clean.length > 2 ? clean.slice(0, 500) : '';
}
// How long, for which screen, and in which language, when that is said.
export function wishesIn(text) {
  const t = plain(text);
  const [, n, unit] = t.match(/\b(\d+)[ -]?(segundo|seconds?|sec|s|minuto|minutes?|min)\b/) || [];
  const long = n ? Number(n) * (/^m/.test(unit) ? 60 : 1) : /\bisang minuto\b/.test(t) ? 60 : 0;
  return {
    ...(long && { seconds: [15, 30, 60].reduce((a, b) => (Math.abs(b - long) < Math.abs(a - long) ? b : a)) }),
    ...(/\b(16:9|pahalang|landscape)\b|\byoutube(?! shorts?)\b/.test(t) ? { shape: '16:9' } : /\b(1:1|parisukat|square)\b/.test(t) ? { shape: '1:1' } : /\b(9:16|patayo|tiktok|reels?|shorts?)\b/.test(t) ? { shape: '9:16' } : {}),
    ...(/\b(sa|in|na) english\b|\benglish (video|na video)\b/.test(t) ? { to: 'en' } : /\btagalog\b/.test(t) ? { to: 'tl' } : {}),
  };
}

// Whether a wish is about the scenes of a drawn video: what is in them, not how it is edited.
const SCENES = /\b(eksena\w*|scenes?|tauhan|karakter|character|bida|stickman|block style|craft|papel|script|iskrip|kuwento|kwento|storya|istorya|dayalogo|linya)\b/;
const CHANGE = /\b(palit\w*|ipalit|gawin\w*|ilagay|lagyan|dagdag\w*|magdagdag|alis\w*|tanggal\w*|bura\w*|baguhin|ibahin|ilipat|change|replace|add|remove|make)\b/;
const PLACE_WORDS = /\b(lugar|background|bahay|kusina|paaralan|opisina|palengke|ospital|kalye|lungsod|baryo|bukid|gubat|bundok|dagat|langit|kalawakan|umuulan|bagyo|gabi|umaga|lola|lolo|magsasaka|guro|doktor)\b/;
const EDITING = /\b(captions?|subtitles?|musika|music|tugtog|sound|zoom|transition|voice ?over|title|pamagat|hashtags?|thumbnail|volume|bilis\w*|bagal\w*)\b/;
export function aboutScenes(text) { const t = plain(text); return CHANGE.test(t) && !EDITING.test(t) && (SCENES.test(t) || PLACE_WORDS.test(t)); }

// Who does what, from the words alone: used when the AI of the Manager cannot answer.
const WHO = [
  ['caption', /\b(captions?|subtitles?|subs?)\b/], ['music', /\b(musika|music|tugtog|kanta|bgm)\b/], ['sfx', /\b(sfx|sound ?effects?)\b/], ['broll', /\bb-?roll\b/],
  ['edit', /\b(effects?|zoom|transitions?|galaw|animation)\b/], ['translate', /\b(translate|isalin|i-?translate)\b/], ['revise', /\b(putulin|putul\w*|i-?cut|bilisan|bagalan|paikliin|haba\w*|kulay|liwanag\w*|alisin|tanggalin|9:16|16:9|voice ?over|text|teksto)\b/],
  ['seo', /\b(titles?|pamagat|seo|keywords?|hashtags?|description)\b/], ['research', /\b(research|ideya|ideas?|saliksik\w*|trend\w*)\b/], ['ads', /\b(ads?|patalastas|advertisement)\b/],
  ['schedule', /\b(schedule|iskedyul|i-?schedule)\b/], ['posting', /\b(i-?post|mag-?post|ipost)\b/],
];
export function stepsIn(text) {
  const order = orderIn(text);
  if (order?.kind === 'make' && order.topic) return [{ bot: 'gen', task: text.slice(0, 500) }];
  const t = plain(text);
  return WHO.filter(([, words]) => words.test(t)).map(([bot]) => ({ bot, task: text.slice(0, 1000) })).slice(0, 6);
}
