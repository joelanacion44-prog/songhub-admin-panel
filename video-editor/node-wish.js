// "Utusan ang AI" of the nodes: one sentence becomes a whole line of nodes. It is read here, without a request to an AI, so it is done at once and costs nothing.
import { LENGTHS } from './content.js';
import { chain, ORDER, TYPES } from './graph.js';

const plain = (text) => text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[“”"]/g, '').replace(/\s+/g, ' ').trim();
const near = (n, list) => list.reduce((best, x) => (Math.abs(x - n) < Math.abs(best - n) ? x : best));
const first = (text, list) => list.find(([words]) => words.test(text))?.[1] || '';

const NO = /\b(?:walang|wala ng|huwag(?: mo)? (?:ng )?(?:lagyan|maglagay|mag)?(?: ng| ang)?|wag (?:ng )?(?:lagyan|maglagay)?(?: ng)?|alisin ang|no)\s*(musika|music|captions?|subtitles?|sound ?effects?|tunog|sfx|thumbnail|title|boses|narrator)\b/g;
const SCENES = [[/pinoy drama|parang sine|family drama/, 'pinoy'], [/korean|k-?drama/, 'kdrama'], [/chinese|c-?drama/, 'cdrama'], [/animal drama|drama ng (?:mga )?hayop/, 'animal'], [/hyper-?realistic|makatotohanan/, 'hyper'], [/pi[kx]se?l|minecraft|kubiko/, 'piksel'], [/roblox|robloks/, 'roblox'], [/bloke|lego/, 'bloke'], [/komiks|comic/, 'komiks'], [/stick ?man/, 'stick'], [/cinematic ?block|block style/, 'block'], [/cinematic ?craft/, 'craft'], [/2\.5d|cine(?:matic)?/, 'cine'], [/ai (?:na )?(?:larawan|picture|image)|realistic/, 'larawan'], [/craft|papel/, 'craft'], [/3d|animation|cartoon/, 'piksel']];
const KIND_WORDS = [[/drama/, 'aidrama'], [/pelikula|movie/, 'movie'], [/nakakatawa|comedy|funny|katatawanan/, 'comedy'], [/love story|romance|pag-ibig/, 'romance'], [/horror|nakakatakot|katatakutan/, 'horror'], [/misteryo|mystery/, 'mystery'], [/aksiyon|action/, 'action'], [/pantasya|fantasy/, 'fantasy'], [/pambata|para sa bata/, 'kids'], [/alamat/, 'legend'], [/kasaysayan|history/, 'history'], [/dokumentaryo|documentary/, 'docu'], [/motivation/, 'motivation']];
const TUNES = [[/masaya(?:ng)? (?:na )?(?:musika|tugtog)|happy/, 'masaya'], [/suspense|nakakatakot|horror/, 'suspense'], [/malungkot|sad/, 'malungkot'], [/epic/, 'epic'], [/hip ?-?hop/, 'hiphop'], [/chill|lofi/, 'chill'], [/sayaw|dance/, 'sayaw'], [/relax/, 'relax'], [/nakakatawa|funny|katatawanan/, 'nakakatawa']];
const JOKES = [[/meme/, 'meme'], [/nakakatawa|funny|katatawanan|comedy|patawa/, 'nakakatawa'], [/suspense|nakakatakot|horror/, 'suspense'], [/pang-?laro|gaming/, 'laro']];
const APPS = [[/facebook|\bfb\b/, 'facebook'], [/youtube|\byt\b/, 'youtube'], [/tik ?tok/, 'tiktok'], [/instagram|\big\b|reels?\b/, 'instagram']];
const ASKS = [[/subscribe/, 'subscribe'], [/\bfollow/, 'follow'], [/\blike\b/, 'like'], [/mag-?comment|\bcta comment/, 'comment'], [/\bshare\b/, 'share']];
const END = '(?=$|[,.;\\n]| (?:gamit ang|sa google|na (?:may|naka|in|3d|\\d)|may |tapos|\\d+ ?(?:segundo|sec|s\\b|minuto|min)|gamit|sa (?:tagalog|english|ingles)|i-?post|and (?:then )?(?:post|upload|publish)|(?:in|using) (?:tagalog|english|roblox|3d|cinematic|pixel)|na (?:roblox|komiks|piksel|cinematic)|cinematic|lagyan|with|boses|na boses|estilo|style|(?:at|saka) (?:may|lagyan|i-?post|3d)|3d|piksel|bloke|roblox|komiks))';

// Returns { graph, parts: names in order, topic } or { why }.
export function graphFrom(wish) {
  const whole = plain(wish);
  if (whole.replace(/[^a-z0-9]/g, '').length < 4) return { why: 'Isulat ang gusto mong video. Hal. “60 segundong komiks tungkol sa pag-iipon, boses lalaki, nakakatawang tunog”.' };
  const not = new Set([...whole.matchAll(NO)].map((m) => m[1])); const off = (re) => [...not].some((n) => re.test(n));
  const text = whole.replace(NO, ' ');
  const asks = (re) => re.test(text);
  const own = asks(/\b(?:video|clips?|litrato|larawan|pictures?|photos?|footage|kuha)(?:ng)? (?:ko|namin|mula sa (?:device|gallery|phone))\b|\bi-?edit\b|\bmga (?:litrato|larawan) ko\b|(?:sarili|sariling|aking) (?:kong )?(?:video|litrato|kuha)|na-?upload/);
  const hours = text.match(/(\d+|isang) ?(?:oras|hours?|hrs?|h)\b/); const minutes = text.match(/(\d+) ?(?:minuto(?:ng)?|minutes?|mins?|m)\b/); const said = text.match(/(\d+) ?-?(?:segundo(?:ng)?|seconds?|sec|s)\b/);
  const seconds = hours ? (Number(hours[1]) || 1) * 3600 : said ? Number(said[1]) : minutes ? Number(minutes[1]) * 60 : 0;
  const english = asks(/\b(?:english|ingles)\b/) && !asks(/isalin|translate/);
  const joke = off(/sound|tunog|sfx/) ? '' : first(text, JOKES) || (asks(/sound ?effects?|sfx|mga tunog/) ? 'nakakatawa' : '');
  const list = []; const add = (type, values = {}) => { if (!list.some(([t]) => t === type)) list.push([type, values]); };
  let topic = '';

  if (own) {
    add('files');
    if (asks(/\bsuri|analy[sz]e|ikaw na(?:ng)? bahala|bahala ka na/)) add('smart');
    if (asks(/patlang|dead ?air|auto ?-?cut|hiwa(?:in)?|tahimik/)) add('cut');
    if (asks(/podcast/)) add('podcast'); if (asks(/\bvlog/)) add('vlog');
    if (!off(/caption|subtitle/) && !asks(/\bmga (?:litrato|larawan) ko\b/)) add('captions');
    if (asks(/linis|ingay|noise/)) add('clean', { what: 'voice' });
    if (seconds) add(seconds <= 60 ? 'best' : 'fit', { seconds: String(near(seconds, [15, 30, 60])) });
    if (asks(/3d (?:b-?roll|eksena)|b-?roll/)) add('broll3d', { style: first(text, SCENES.filter(([, id]) => ['piksel', 'bloke', 'roblox', 'komiks', 'cine', 'stick'].includes(id))) || 'piksel' });
    if (asks(/tagapagsalita|host/)) add('host3d'); if (asks(/lalim|depth|gumagalaw na litrato|(?:litrato|larawan)/)) add('depth3d');
  } else {
    const about = whole.match(new RegExp(`(?:tungkol (?=kay|kina)|tungkol sa|ukol sa|hinggil sa|about|paksa(?: ay)?:?|kuwento (?:ni|ng)|kwento (?:ni|ng)) ?(.+?)${END}`)) || whole.match(new RegExp(`\\b(paano .+?)${END}`));
    if (about) { const at = whole.indexOf(about[1]); const flat = wish.replace(/[“”"]/g, '').replace(/\s+/g, ' ').trim(); topic = flat.length === whole.length ? flat.slice(at, at + about[1].length) : about[1]; if (/^(?:kuwento|kwento) (?:ni|ng) /.test(about[0])) topic = `Kuwento ${about[0].match(/ (ni|ng) /)[1]} ${topic}`; }
    if (asks(/auto(?:mated|matic)? ?prompt|mag-?isip ka|ikaw (?:na )?(?:ang )?mag-?isip|ai (?:na )?(?:ang )?mag-?isip/)) add('prompt', { topic, content: first(text, KIND_WORDS) }); else if (!topic && asks(/uso|trend|viral/)) add('trend'); else add('idea', { topic });
    if (asks(/research|saliksik/)) add('research');
    const way = asks(/twist/) ? 'twist' : asks(/podcast|usapan/) ? 'podcast' : asks(/\bvlog/) ? 'vlog' : asks(/kuwento|kwento|story/) ? 'twist' : '';
    add('script', { seconds: String(near(seconds || 30, LENGTHS.map(([s]) => Number(s)))), to: english ? 'en' : 'tl', way, content: first(text, KIND_WORDS) });
    if (!off(/boses|narrator/)) {
      if (asks(/boses ko|sarili(?:ng)?(?: kong)? boses/)) add('voice', { who: 'ako' }); else if (asks(/(?:bawat|kada|lahat ng|each|every) (?:mga )?(?:tauhan|karakter|characters?)|(?:tauhan|karakter|characters?) (?:ay )?may (?:sarili(?:ng)? )?boses/)) { add('cast', { language: english ? 'en' : 'tl' }); add('speech', { speed: '105', hard: '0' }); } else {
        const woman = asks(/babae|\bgirl\b|female/); add('tts', { voice: woman ? 'kore' : 'alnilam', mood: asks(/malumanay|mahinahon|kalmado/) || woman ? '' : 'matigas', language: english ? 'en' : 'tl', ...(way === 'podcast' && { second: woman ? 'alnilam' : 'kore' }) });
        if (!asks(/malumanay|mahinahon|kalmado|mabagal/)) add('speech');
      }
    }
    const flow = asks(/google flow|\bveo\b|\bgflow\b/); const real = asks(/tunay na tao|totoong tao|real people|real person|totoong video|stock/); const style = first(text, SCENES); add('toon', { ...(flow ? { show: 'flow' } : real ? { show: 'tao' } : style === 'pinoy' && { show: 'ai' }), style, shape: asks(/16:9|pahalang|pahaba/) ? '16:9' : asks(/1:1|parisukat/) ? '1:1' : '9:16' });
    if (['piksel', 'bloke', 'roblox', 'komiks', 'pinoy', 'kdrama', 'cdrama', 'animal', 'hyper'].includes(style)) add('styleedit', { style: style === 'roblox' ? 'bloke' : style });
  }
  if (asks(/slow ?-?mo(?:tion)?|mabagal na galaw/)) add('slowmo'); if (asks(/linaw|\bhd\b|malinaw/)) add('hdclear'); if (asks(/bakas|light ?trail|effect ng oras/)) add('timefx');
  if (asks(/pelikula|hollywood|cinematic na kulay|pagandahin ang kulay/)) add('colour'); if (asks(/transition|\beffects?\b/) && !joke) add('effects');
  if (joke) add('sfx', { mood: joke, much: asks(/marami|maraming/) ? '2' : '1' });
  if (!off(/musika|music/) && !list.some(([t]) => t === 'smart') && (own || !list.some(([t]) => t === 'styleedit') || asks(/musika|music|tugtog/))) add('music', { track: first(text, TUNES) || 'ai' });
  if (asks(/3d (?:na )?(?:pamagat|title)/)) add('title3d'); if (asks(/visualizer|sabay sa tunog|sumasabay/)) add('soundfx');
  if (asks(/isalin|translate/)) add('translate', { to: asks(/(?:sa|to) (?:tagalog|filipino)/) ? 'tl' : 'en' });
  if (own && asks(/16:9|pahalang|9:16|patayo|1:1|parisukat/)) add('shape', { shape: asks(/16:9|pahalang/) ? '16:9' : asks(/1:1|parisukat/) ? '1:1' : '9:16' });
  const call = first(text, ASKS); if (call) add('cta', { what: call });

  const line = list.map(([type, values]) => [type, values]).sort((a, b) => ORDER.indexOf(a[0]) - ORDER.indexOf(b[0]));
  const wires = line.slice(1).map((_, i) => [i + 1, i + 2]); const last = line.length;
  const hang = (type, values = {}, from = last) => { line.push([type, values]); wires.push([from, line.length]); return line.length; };
  const worded = !own || line.some(([t]) => TYPES[t].name === 'Captions');
  if (!off(/thumbnail/) && worded) hang('thumb'); if (!off(/title/) && worded) hang('post', { to: english ? 'en' : 'tl' });
  if (worded && asks(/\bseo\b|keywords?/)) hang('seo'); if (worded && asks(/\btags?\b/)) hang('tags'); if (worded && asks(/unang comment|first comment/)) hang('firstcomment'); if (worded && asks(/\bhooks?\b/)) hang('hooks'); if (worded && asks(/\bsrt\b|subtitle file/)) hang('subtitle');
  const film = hang('export');
  const apps = asks(/i-?post|ipost|upload|publish/) ? APPS.filter(([re]) => asks(re)).map(([, id]) => id) : [];
  if (apps.length) { const post = hang('schedule', { when: 'ask' }, hang('check', {}, hang('flop', {}, film))); apps.forEach((a) => hang(a, {}, post)); }
  return { graph: chain(line, wires), topic, own, parts: line.map(([type]) => TYPES[type].name) };
}
