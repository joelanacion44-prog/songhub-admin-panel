// Simple orders in words, read without AI: they cost nothing of the free requests of the day and are done at once.
// Only an order that is understood whole is taken; everything else goes to the AI.
import { EXTRA } from './effects.js';
import { MOOD_NAMES } from './music.js';

const plain = (text) => text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’'"“”!?]/g, '').replace(/\s+/g, ' ').trim();
const FILLER = /\b(paki|please|pls|naman|nga|po|sana|mo|nyo|ninyo|na lang|lang|konti|kaunti|medyo|pa|yung|yong|iyong)\b-?/g;
const ACTION = { text: '', find: '', number: 0, from: 0, to: 0 };
const act = (action, more = {}) => ({ actions: [{ ...ACTION, action, ...more }] });
const tool = (name, clip = -1, more = {}) => ({ tools: [{ name, clip, second: 0, words: '', off: false, ...more }] });
const no = (cannot) => ({ cannot });
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

const VIDEO = '(?: (?:ng |sa )?(?:ang |mga )*(?:(?:buong|lahat ng) )?(?:video|clips?))?';
const CAPTIONS = '(?:mga )?(?:captions?|subtitles?|subs)';
const MUSIC = '(?:mga )?(?:musika|music|tugtog|bgm|background music)';
const MOODS = { ...Object.fromEntries(MOOD_NAMES.map(([id, name]) => [plain(name), id])), ...Object.fromEntries(MOOD_NAMES.map(([id]) => [id, id])), 'hip hop': 'hiphop', masayang: 'masaya', happy: 'masaya', sad: 'malungkot', malungkot: 'malungkot', nakakarelax: 'relax', nakakatakot: 'suspense', funny: 'nakakatawa', nakakatawang: 'nakakatawa', dance: 'sayaw' };
const MOOD = `(${Object.keys(MOODS).sort((a, b) => b.length - a.length).join('|')})`;
const JOINS = { paghahalo: 'dissolve', dissolve: 'dissolve', fade: 'fade', flash: 'flash', slide: 'slide' };
const EFFECTS = new Map([...EXTRA.map(([id, name]) => [plain(name), id]), ['vignette', 'vignette'], ['vhs', 'vhs'], ['glitch', 'glitch'], ['film grain', 'grain'], ['snow', 'snow'], ['niyebe', 'snow'], ['ulan', 'rain'], ['confetti', 'confetti']]);
const seconds = (m, s) => Number(m) * 60 + Number(s);
const re = (body) => new RegExp(`^(?:${body})$`);

// Each rule: what the order looks like, and what it becomes. now: as the editor tells the AI.
const RULES = [
  // the whole look
  [re(`(?:pagandahin|ayusin|gandahan)(?: ang)? kulay${VIDEO}`), () => tool('colour/auto', 0)],
  [re(`(?:gawing )?(?:mas )?(?:maliwanag|paliwanagin|liwanagan)(?: na)?(?: ang)?(?: kulay)?${VIDEO}`), (m, now) => act('brightness', { number: clamp(now.brightness + 12, 50, 150) })],
  [re(`(?:gawing )?(?:mas )?(?:madilim|padilimin|diliman)(?: na)?(?: ang)?(?: kulay)?${VIDEO}`), (m, now) => act('brightness', { number: clamp(now.brightness - 12, 50, 150) })],
  [re(`(?:gawing )?(?:mas )?(?:matingkad|patingkarin|tingkaran)(?: na)?(?: ang)?(?: (?:mga )?kulay)?${VIDEO}`), (m, now) => act('saturate', { number: clamp(now.saturate + 20, 0, 200) })],
  [re(`(?:gawing )?(?:black and white|black & white|itim at puti|b&w)(?: ang)?${VIDEO}`), () => act('filter', { text: 'mono' })],
  [re(`(?:alisin|tanggalin)(?: ang)? (?:mga )?filter`), () => act('filter', { text: 'none' })],
  [re(`(?:alisin|tanggalin)(?: ang)? (?:mga )?(?:effects?|epekto)`), () => act('effect', { text: 'none' })],
  [re(`(?:lagyan|maglagay|dagdagan)(?: ng)?(?: effect na)? (.+?)(?: (?:ang )?buong video| na effect)?`), ([, name]) => (EFFECTS.has(name) ? act('effect', { text: EFFECTS.get(name) }) : null)],
  // speed and length
  [re(`(?:bilisan|pabilisin|mas mabilis)(?: ang)?${VIDEO}(?: (?:ng|nang) )?(?: ?(\\d(?:\\.\\d+)?) ?x)?`), ([, x], now) => act('speed', { number: clamp(Number(x) || Math.round(now.speed * 1.25 * 100) / 100, 0.5, 2) })],
  [re(`(?:bagalan|pabagalin|mas mabagal)(?: ang)?${VIDEO}(?: (?:ng|nang) )?(?: ?(\\d(?:\\.\\d+)?) ?x)?`), ([, x], now) => act('speed', { number: clamp(Number(x) || Math.round(now.speed * 0.8 * 100) / 100, 0.5, 2) })],
  [re(`(?:ibalik sa normal|gawing normal)(?: ang)? bilis${VIDEO}`), () => act('speed', { number: 1 })],
  [re(`ikasya(?:${VIDEO})? sa (15|30|60) ?(?:segundo|seconds?|sec|s)`), ([, n]) => tool('auto/fit', 0, { words: n })],
  [re(`(?:alisin|tanggalin|putulin|burahin)(?: ang)? (?:mga )?(?:patlang|dead ?air|tahimik na (?:parte|bahagi)|katahimikan)`), () => act('cutSilence')],
  [re(`(?:alisin|tanggalin|putulin|burahin)(?: ang)? unang (\\d+(?:\\.\\d+)?) ?(?:segundo|seconds?|sec|s)`), ([, n], now) => cut(0, Number(n), now)],
  [re(`(?:alisin|tanggalin|putulin|burahin)(?: ang)? huling (\\d+(?:\\.\\d+)?) ?(?:segundo|seconds?|sec|s)`), ([, n], now) => cut(now.seconds - Number(n), now.seconds, now)],
  [re('(?:alisin|tanggalin|putulin|burahin)(?: ang)?(?: (?:bahaging ito|parteng ito|bahagi|parte|video|ito))? ?\\(?(?:mula )?(?:sa )?(\\d{1,2}):([0-5]\\d) ?(?:hanggang|to|-|–) ?(?:sa )?(\\d{1,2}):([0-5]\\d)\\)?'), ([, a, b, c, d], now) => cut(seconds(a, b), seconds(c, d), now)],
  [re('(?:alisin|tanggalin|burahin)(?: ang)? (?:clip(?: na)? ito|itong clip|bahaging ito|parteng ito)'), (m, now) => { const at = now.clipTimes?.[now.clipUnderLine - 1]; return !at ? null : now.clips < 2 ? no('Iisa lang ang clip, kaya hindi ito puwedeng burahin. Hatiin muna, o isulat ang oras, hal. burahin ang 0:03 hanggang 0:06.') : cut(at[0], at[1], now); }],
  // captions and texts
  [re(`(?:lakihan|palakihin|mas malaking?)(?: ang)? ${CAPTIONS}`), captions((now) => act('captionSize', { number: clamp(now.captionSize + 1.5, 4, 13) }))],
  [re(`(?:liitan|paliitin|mas maliit(?: na)?)(?: ang)? ${CAPTIONS}`), captions((now) => act('captionSize', { number: clamp(now.captionSize - 1.5, 4, 13) }))],
  [re(`(?:itaas|iakyat|ilagay sa taas|ilipat sa taas)(?: ang)? ${CAPTIONS}`), captions(() => act('captionPosition', { number: 20 }))],
  [re(`(?:ibaba|ilagay sa baba|ilipat sa baba)(?: ang)? ${CAPTIONS}`), captions(() => act('captionPosition', { number: 77 }))],
  [re(`(?:ilagay|ilipat) sa gitna(?: ang)? ${CAPTIONS}`), captions(() => act('captionPosition', { number: 50 }))],
  [re(`(?:ilagay|ilipat)(?: ang)? ${CAPTIONS} sa (taas|itaas|gitna|baba|ibaba)`), ([, where], now) => captions(() => act('captionPosition', { number: /taas/.test(where) ? 20 : where === 'gitna' ? 50 : 77 }))(null, now)],
  [re(`(?:alisin|tanggalin|burahin)(?: ang)?(?: lahat ng)? ${CAPTIONS}`), captions(() => act('removeCaptions'))],
  [re('(?:alisin|tanggalin|burahin)(?: ang)?(?: lahat ng)? (?:mga )?(?:text|teksto|sulat)'), (m, now) => (now.texts.length ? act('removeTexts') : no('Wala namang text ang video.'))],
  // music and sounds
  [re(`(?:hinaan|pahinain|mas mahinang?)(?: ang)?(?: tunog ng)? ${MUSIC}`), music((now) => act('musicVolume', { number: clamp(Math.round(now.musicVolume * 0.6), 2, 100) }))],
  [re(`(?:lakasan|palakasin|mas malakas na)(?: ang)?(?: tunog ng)? ${MUSIC}`), music((now) => act('musicVolume', { number: clamp(Math.round(now.musicVolume * 1.5 + 2), 5, 100) }))],
  [re(`(?:alisin|tanggalin|burahin|patayin)(?: ang)? ${MUSIC}`), music(() => act('music', { text: 'none' }))],
  [re(`(?:palitan|lagyan|maglagay|dagdagan)(?: ang)?(?: ng)? ${MUSIC}(?: ng| na| nang)? ${MOOD}`), ([, m]) => act('music', { text: MOODS[m] })],
  [re(`(?:lagyan|maglagay|dagdagan)(?: ng)? ${MOOD}(?: na)? ${MUSIC}`), ([, m]) => act('music', { text: MOODS[m] })],
  [re(`gawing (?:mas )?${MOOD}(?: ang)? ${MUSIC}`), ([, m]) => act('music', { text: MOODS[m] })],
  [re('(?:alisin|tanggalin|burahin|patayin)(?: ang)? (?:tunog|audio|boses) ng (?:video|mga clip|clips?)'), () => act('clipVolume', { number: 0 })],
  [re('(?:hinaan|pahinain)(?: ang)? (?:tunog|audio|boses)(?: ng (?:video|mga clip|clips?))?'), (m, now) => act('clipVolume', { number: clamp(Math.round(now.clipVolume * 0.6), 5, 300) })],
  [re('(?:lakasan|palakasin)(?: ang)? (?:tunog|audio|boses)(?: ng (?:video|mga clip|clips?))?'), (m, now) => act('clipVolume', { number: clamp(Math.round(now.clipVolume * 1.4), 20, 300) })],
  [re('(?:alisin|tanggalin|burahin)(?: ang)?(?: lahat ng)? (?:mga )?sound ?effects?'), (m, now) => (now.soundEffects ? act('removeSounds') : no('Wala namang sound effect ang video.'))],
  [re(`(?:lagyan|maglagay|dagdagan)(?: ang)?${VIDEO}(?: ng)? (?:mga )?(nakakatawang?|funny|meme|suspense|laro|pang ?laro)(?: na)? (?:tunog|sound ?effects?|sfx)`), ([, m]) => tool('add/funny', -1, { words: /meme/.test(m) ? 'meme' : /susp/.test(m) ? 'suspense' : /laro/.test(m) ? 'laro' : 'nakakatawa' })],
  // joins, shape and bar
  [re('(?:alisin|tanggalin)(?: ang)?(?: lahat ng)? (?:mga )?transitions?'), () => act('transition', { text: 'none' })],
  [re(`(?:lagyan|maglagay|palitan)(?: ang)?(?: ng)? transitions?(?: ng| na)? (${Object.keys(JOINS).join('|')})`), ([, j]) => act('transition', { text: JOINS[j] })],
  [re(`(?:gawing|gawin)(?: ang)?${VIDEO} ?(9:16|16:9|1:1|4:5|patayo|pahalang|parisukat|pang ?tiktok|pang ?youtube)`), ([, s]) => act('aspect', { text: { patayo: '9:16', pahalang: '16:9', parisukat: '1:1' }[s] || (/tiktok/.test(s) ? '9:16' : /youtube/.test(s) ? '16:9' : s) })],
  [re('(?:gawing|gawin)(?: na)? (9:16|16:9|1:1|4:5|patayo|pahalang|parisukat)(?: ang)?(?: buong)? (?:video|clips?)'), ([, s]) => act('aspect', { text: { patayo: '9:16', pahalang: '16:9', parisukat: '1:1' }[s] || s })],
  [re('(?:lagyan|maglagay)(?: ng)? progress ?bar'), () => act('bar', { text: 'bottom' })],
  [re('(?:alisin|tanggalin)(?: ang)? progress ?bar'), () => act('bar', { text: 'none' })],
  // tools that are asked for often
  [re('dahan-?dahang lumapit(?: dito| sa clip na ito)?'), () => tool('camera/slowIn')],
  [re('dahan-?dahang lumayo(?: dito| sa clip na ito)?'), () => tool('camera/slowOut')],
  [re('(?:palabuin|i-?blur)(?: ang)? (?:likod|background)(?: ng tao)?'), () => tool('colour/blur')],
  [re('linisin(?: ang)? (?:boses|tunog|audio)'), () => tool('add/clean', 0)],
  [re('patatagin(?: ang)?(?: maalog(?: na)?)?(?: video| clip)?(?: ito)?'), () => tool('repair/steady', -1, { words: 'soft' })],
  [re('(?:lagyan|maglagay)(?: ng)? subscribe(?: button)?(?: sa (dulo|simula))?'), ([, where], now) => tool('graphic/subscribe', -1, { second: where === 'dulo' ? Math.max(0.1, now.seconds - 3) : where === 'simula' ? 0.1 : 0 })],
];
function captions(make) { return (m, now) => (now.captions.length ? make(now) : no('Wala pang captions ang video. Gumawa muna sa tab na Text.')); }
function music(make) { return (m, now) => (now.music !== 'none' ? make(now) : no('Wala pang musika ang video.')); }
function cut(from, to, now) {
  if (from >= now.seconds) return no(`Lampas sa dulo ng video ang bahaging iyan. ${now.seconds} segundo lang ito.`);
  return to - from > now.seconds - 0.5 ? no('Buong video na iyan, kaya hindi ko pinutol.') : act('cut', { from: Math.max(0, from), to: Math.min(to, now.seconds) });
}
const read = (part, now) => {
  for (const [looks, make] of RULES) { const m = part.match(looks); const made = m && make(m, now); if (made) return made; }
  return null;
};
// Returns { tools, actions, cannot, left }: left has the parts that only the AI can read.
export function quickOrder(wish, now) {
  const out = { tools: [], actions: [], cannot: '', left: [] };
  const whole = plain(wish).replace(FILLER, ' ').replace(/\s+/g, ' ').trim();
  const pieces = whole.split(/[;\n]+|[.,](?=\s|$)/).map((p) => p.trim().replace(/^(?:at|tapos|saka|pagkatapos) /, '')).filter(Boolean);
  const parts = pieces.flatMap((p) => { // "at" joins two orders, or belongs to one ("itim at puti")
    if (read(p, now)) return [p];
    const two = p.split(/ (?:at|tapos|saka|pagkatapos) /);
    return two.length > 1 && two.every((x) => read(x.trim(), now)) ? two.map((x) => x.trim()) : [p];
  });
  const state = { ...now };
  for (const part of parts) {
    const made = read(part, state);
    if (!made) { out.left.push(part); continue; }
    out.tools.push(...(made.tools || []));
    for (const a of made.actions || []) { out.actions.push(a); if (a.number && a.action in state) state[a.action] = a.number; } // "lakihan" twice is twice
    if (made.cannot) out.cannot = [out.cannot, made.cannot].filter(Boolean).join(' ');
  }
  return out;
}
