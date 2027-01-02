// "Gumawa ng instructions": the owner writes in a few words what they want, and gets a whole set of Instructions to look through before anything is kept. The AI writes it; without the AI this file does, from ready sets and the words of the wish.
import { CURSORS, SKILLS, skillOf } from './skills.js';
import { cleanTeach, EMPTY, MOST } from './teach.js';
import { clausesIn } from './skill-say.js';
import { fitsEdit } from './teach-edit.js';

const plain = (t) => ` ${String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim()} `;
const has = (text, words) => new RegExp(` (?:${words}) `, 'u').test(text);
// Subjects: what calls them, rules, skills for words, the style, and the cursors that rest.
const SETS = [
  [['negosyo|business|benta|tinda|tindahan|produkto|product|sales|online selling'], ['Ipakita agad ang produkto at ang presyo', 'Tapusin sa kung paano umorder'], [['presyo', 'produktopro'], ['order', 'kartpro'], ['piso', 'bilangpro'], ['mura', 'hambingpro']], { style: 'benta' }, []],
  [['horror|nakakatakot|multo|katatakutan|misteryo|mystery|krimen|crime'], ['Simulan sa pinakanakakatakot na sandali', 'Huwag ibunyag ang sikreto hanggang sa dulo'], [['biglang', 'bilislabo'], ['gabi', 'gabiasul'], ['sikreto', 'dilimlikod'], ['petsa', 'lugarpetsa']], { style: 'hyper', music: 'suspense' }, ['sticker']],
  [['kuwento|kwento|story|stories|drama|love story|pamilya'], ['Isang kuwento lang sa bawat video, may simula, gitna at dulo', 'Laging may aral sa dulo ng kuwento'], [['kabanata', 'kabanatapro'], ['sabi', 'sipiserif'], ['pagkalipas', 'oraspro']], { style: 'jarvis', music: 'kuwento' }, []],
  [['balita|news|ulat|update|chismis|showbiz'], ['Unahin ang sino, ano, saan at kailan', 'Huwag magdagdag ng hindi sigurado'], [['ngayon', 'nasaibaba'], ['ayon', 'dokumento'], ['porsyento', 'progresopro']], { style: 'balita' }, ['sticker']],
  [['dokumentaryo|documentary|kasaysayan|history|facts|kaalaman'], ['Magbigay ng petsa at lugar kapag alam', 'Kalmado at malinaw ang tono'], [['taon', 'timelinepro'], ['lugar', 'mapapro'], ['dyaryo', 'dokumento']], { style: 'prodoku' }, ['sticker']],
  [['tutorial|paano|turo|aral|lesson|guro|teacher|tips|how to'], ['Hatiin sa malinaw na hakbang', 'Isang bagay lang ang ituro sa bawat video'], [['una', 'hakbangpro'], ['tandaan', 'mahalaga'], ['mali', 'ekispro'], ['tama', 'tsekpro']], { style: 'guro' }, []],
  [['podcast|interview|usapan|nagsasalita|talking head'], ['Iwan ang pinakamalakas na linya sa simula'], [['mahalaga', 'sipiserif'], ['tanong', 'tanongmalinis']], { style: 'protalk' }, ['epekto']],
  [['pagkain|luto|recipe|cooking|food|mukbang'], ['Ipakita agad ang tapos na luto', 'Sabihin ang sukat ng bawat sangkap'], [['sangkap', 'tseklista'], ['minuto', 'orasbaba'], ['masarap', 'matingkadpro']], { style: 'vlog', look: 'warm' }, []],
  [['vlog|travel|biyahe|lakbay|pasyal'], ['Sabihin agad kung nasaan'], [['dito', 'lokasyonpro'], ['papunta', 'mapapro'], ['umaga', 'filmmainit']], { style: 'vlog' }, []],
  [['pera|ipon|finance|investment|kita|utang'], ['Magbigay ng totoong halimbawa na may bilang', 'Huwag mangako ng siguradong kita'], [['pera', 'donutpro'], ['ipon', 'barpro'], ['porsyento', 'progresopro'], ['tumaas', 'linyapro']], { style: 'protalk' }, ['sticker']],
];
const TINTS = [['pula|red', '#ff4d4d'], ['asul|blue', '#3c9dff'], ['dilaw|yellow', '#ffd400'], ['ginto|gold', '#f2b84b'], ['berde|green', '#38d47c'], ['rosas|pink', '#ff7ab8'], ['lila|violet|purple', '#a872ff'], ['kahel|orange', '#ff8a3c'], ['puti|white', '#ffffff']];
// Written by this phone itself, from the words of the wish. Gives the form of teach.js, and only what the wish gives reason for. Pure.
export function draft(wish) {
  const text = plain(wish); const out = { ...EMPTY, rules: [], words: [], acts: [], skills: [], team: {}, edit: {} }; const rule = (r) => { if (!out.rules.some(([x]) => x === r)) out.rules.push([r, 1]); };
  if (has(text, 'taglish')) out.lang = 'mix'; else if (has(text, 'english|ingles')) out.lang = 'en'; else if (has(text, 'tagalog|filipino')) out.lang = 'tl'; const call = wish.match(/tawagin (?:mo |nyo |ninyo |nila )?ako(?:ng| na| ng)?\s+([\p{L}]{2,20})/iu); if (call) out.call = call[1][0].toUpperCase() + call[1].slice(1);
  for (const [[calls], rules, skills, edit, rest] of SETS) { if (!has(text, calls)) continue; rules.forEach(rule); for (const s of skills) if (!out.skills.some(([w]) => w === s[0])) out.skills.push(s); out.edit = { ...edit, ...out.edit }; for (const id of rest) out.team[id] = { on: 0 }; }
  if (has(text, 'maikli|diretso|short|brief')) rule('Maikli at diretso ang sagot'); if (has(text, 'magalang|po|polite')) rule('Maging magalang, gumamit ng po at opo'); if (has(text, 'hook|unang segundo|simula')) rule('Lagyan ng hook ang unang 3 segundo ng bawat script'); if (has(text, 'simple|simpleng|madaling maintindihan|bata')) rule('Simpleng salita na maiintindihan ng bata'); if (has(text, 'nakakatawa|funny|comedy|patawa|masaya')) { rule('Lagyan ng kaunting biro'); out.edit.music ||= 'nakakatawa'; }
  if (has(text, 'propesyonal|professional|malinis|clean|minimalist')) { out.edit.style ||= 'proreels'; out.team.sticker ||= { on: 0 }; } if (has(text, 'mabilis|viral|tiktok|reels|shorts')) out.edit.style ||= 'hype';
  // One clause after the other: "huwag ang sticker", "kaunti lang ang titulo", "pulang salita".
  for (const part of wish.split(/[,.;\n]| pero | tapos | at (?=huwag|wag|walang|ayaw)/iu).map(plain)) {
    const not = has(part, 'huwag|wag|walang|wala|ayaw|ayoko|no|without|alisin|patayin|off'); const few = has(part, 'kaunti|konti|kaunting|konting|few|less'); const many = has(part, 'marami|maraming|damihan|lots|more|many'); const tint = TINTS.find(([w]) => w.split('|').some((c) => has(part, `${c}|${c}ng|${c} na`)));
    for (const [id, name] of CURSORS) { const more = { titulo: 'title|titles', salita: 'text|words', kamera: 'camera|zoom', frame: 'frames', sticker: 'stickers|emoji', datos: 'tsart|chart|data', kulay: 'filter|color', epekto: 'effects|effect|epekto', tawag: 'subscribe|follow|cta' }[id]; if (!has(part, `${plain(name).trim()}|${id}|${more}`)) continue; const own = { ...out.team[id] }; if (not) own.on = 0; else { if (few) own.much = 0; else if (many) own.much = 2; if (tint && id !== 'kulay') own.tint = tint[1]; if (Object.keys(own).length) own.on = 1; } if (Object.keys(own).length) out.team[id] = own; }
    if (has(part, 'musika|music|tugtog') && not) out.edit.music = 'none'; for (const [word, mood] of [['masaya|happy', 'masaya'], ['malungkot|sad', 'malungkot'], ['suspense', 'suspense'], ['epic', 'epic'], ['chill', 'chill'], ['hiphop|hip hop', 'hiphop'], ['relax', 'relax']]) if (!not && has(part, 'musika|music|tugtog') && has(part, word)) out.edit.music = mood;
    if (has(part, 'patlang|dead air|katahimikan|tahimik')) out.edit.gaps = 'fast'; if (has(part, 'captions?|caption')) { if (has(part, 'itaas|taas|top')) out.edit.spot = '24'; else if (has(part, 'gitna|middle')) out.edit.spot = '50'; if (tint) { const t = { '#ffd400': 'Dilaw', '#ffffff': 'Puti', '#ff4d4d': 'Pula', '#3c9dff': 'Asul', '#38d47c': 'Berde', '#f2b84b': 'Ginto' }[tint[1]]; if (t) out.edit.tint = t; } }
    if (!not && has(part, 'kamera|camera')) { if (has(part, 'mabagal|dahan dahan|kalmado|slow')) out.edit.camera = 'slow'; else if (has(part, 'mabilis|malikot|fast')) out.edit.camera = 'punch'; } if (has(part, 'pelikula|sine|cinematic|film')) out.edit.look ||= 'film'; if (has(part, 'itim at puti|black and white')) out.edit.look = 'grey';
  }
  for (const m of wish.matchAll(/kapag (?:sinabi ko(?:ng)?|sinabing)\s+["“']?([^"”',]{2,50}?)["”']?\s*,\s*([^.\n]{4,150})/giu)) out.acts.push([m[1].trim(), m[2].trim()]); for (const m of wish.matchAll(/["“']([^"”']{2,40})["”']\s*(?:ay|=|means?|ibig sabihin)\s*["“']?([^"”'.,\n]{3,90})/giu)) out.words.push([m[1].trim(), m[2].trim()]);
  // "Lagyan mo ng apoy sa kamay ko": from now on at that word, with its place.
  const told = clausesIn(wish).flat().filter((o) => o.sure && !o.away && o.of); out.skills = [...told.map((o) => [o.heard || o.call.replace(/^(?:na)?sa /, ''), o.of, ...(o.part ? [o.part] : [])]), ...out.skills].filter((s, i, all) => all.findIndex(([w]) => w === s[0]) === i);
  if (!Object.keys(out.edit).length && !out.rules.length && !out.skills.length && !Object.keys(out.team).length && !out.acts.length && !out.words.length && out.lang === 'auto') rule(wish.replace(/\s+/g, ' ').trim().slice(0, 200)); // at least what was asked, in the owner's words
  if (!out.skills.length) out.skills = [['mahalaga', 'mahalaga'], ['una', 'hakbangpro'], ['dito', 'lokasyonpro'], ['porsyento', 'progresopro']]; // words that come in every kind of video
  return sure(out);
}
// Only what the site knows stays, whoever wrote it.
export function sure(given) {
  const t = cleanTeach(given); t.skills = t.skills.filter(([, id]) => skillOf(id)); t.edit = Object.fromEntries(Object.entries(t.edit).filter(([k, v]) => fitsEdit(k, v))); t.team = Object.fromEntries(Object.entries(t.team).filter(([id]) => CURSORS.some(([c]) => c === id)).map(([id, c]) => [id, { ...c, fav: c.fav.filter((s) => skillOf(s)?.[1] === id), ban: c.ban.filter((s) => skillOf(s)?.[1] === id) }])); return t;
}
// The answer of the AI, whose lists are objects.
const bareId = (s) => String(s || '').split(/[/:]/).slice(0, 2).at(String(s).includes('/') ? 1 : 0).trim(); // the model now and then writes cursor/id
const usual = (c) => c.on !== 0 && c.much === 1 && !c.tint && !c.fav.length && !c.ban.length;
// What the AI wrote, with what the wish plainly says: "kaunting title" and "pulang salita" hold, also when the AI passed them over; an empty place gets what this device would have put.
export function together(ai, own) {
  const team = Object.fromEntries(Object.entries(ai.team).filter(([, c]) => !usual(c))); for (const [id, c] of Object.entries(own.team)) { const was = team[id]; team[id] = was ? { ...was, on: c.on, much: c.much !== 1 ? c.much : was.much, tint: c.tint || was.tint } : c; }
  return sure({ ...ai, lang: own.lang !== 'auto' ? own.lang : ai.lang, call: own.call || ai.call, team, edit: { ...own.edit, ...ai.edit }, skills: [...own.skills, ...ai.skills.filter(([w]) => !own.skills.some(([x]) => x === w.toLowerCase()))], rules: ai.rules.length ? ai.rules : own.rules, acts: [...own.acts, ...ai.acts.filter(([w]) => !own.acts.some(([x]) => x.toLowerCase() === w.toLowerCase()))], words: [...own.words, ...ai.words.filter(([w]) => !own.words.some(([x]) => x.toLowerCase() === w.toLowerCase()))] });
}
export const fromAi = (a) => sure({ lang: a?.lang, call: a?.call, rules: (a?.rules || []).map((r) => [r, 1]), words: (a?.words || []).map((w) => [w.word, w.meaning]), acts: (a?.acts || []).map((x) => [x.when, x.does]), skills: (a?.skills || []).map((s) => [s.word, bareId(s.skill)]), team: Object.fromEntries((a?.cursors || []).map((c) => [c.id, { on: c.on ? 1 : 0, much: { few: 0, usual: 1, many: 2 }[c.much], tint: c.color, fav: (c.fav || []).map(bareId), ban: (c.ban || []).map(bareId) }])), edit: Object.fromEntries((a?.edit || []).map((e) => [e.key, e.value])) });
// What the new set adds, one thing each, to look through: { key, kind, a, b, add(t) }.
export function partsOf(made, now) {
  const out = []; const put = (kind, a, b, add, part = '') => out.push({ kind, a, b, add, part }); const low = (s) => s.toLowerCase(); const join = (list, rows) => (t) => ({ ...t, [list]: [...t[list].filter((r) => !rows.some((n) => low(n[0]) === low(r[0]))), ...rows] });
  if (made.lang !== 'auto' && made.lang !== now.lang) put('lang', made.lang, '', (t) => ({ ...t, lang: made.lang })); if (made.call && made.call !== now.call) put('call', made.call, '', (t) => ({ ...t, call: made.call }));
  for (const list of ['rules', 'words', 'acts', 'skills']) for (const r of made[list]) if (!now[list].some((n) => low(n[0]) === low(r[0]) && (list === 'rules' || n[1] === r[1] && n[2] === r[2]))) put(list, r[0], list === 'rules' ? '' : r[1], join(list, [r]), r[2]);
  for (const [id, c] of Object.entries(made.team)) if (JSON.stringify(now.team[id]) !== JSON.stringify(c)) put('team', id, c, (t) => ({ ...t, team: { ...t.team, [id]: c } })); for (const [k, v] of Object.entries(made.edit)) if (now.edit[k] !== v) put('edit', k, v, (t) => ({ ...t, edit: { ...t.edit, [k]: v } })); return out;
}
export const room = (t) => ['rules', 'words', 'acts', 'skills'].filter((k) => t[k].length > MOST[k]);
export const KNOWN = SKILLS.length;
