// The people and the things of a story, remembered from scene to scene: who it is about and how old, who the other one is, and what is still in the hand. A line says "sila" or "ito" and means what came before. No page here.
import { sexOf, TITLED } from './names.js';

const w = (s) => new RegExp(`(?<![\\p{L}])(?:${s})(?![\\p{L}])`, 'giu');
const YOUNG = ['boy', 'girl', 'student']; const SHE = ['woman', 'girl', 'grandmother', 'teacher']; const isShe = (who) => SHE.includes(who);
const aged = (lead, old, young) => (YOUNG.includes(lead) ? young : old);
// Who somebody is to the person of the story: [words, (lead, story) => who].
const KIN = [
  ['nanay|inay|nay|mama|mommy|ina|ermat|mother|mom', (l) => aged(l, 'grandmother', 'woman')], ['tatay|itay|tay|papa|daddy|ama|erpat|father|dad', (l) => aged(l, 'grandfather', 'man')],
  ['anak na babae|daughter|dalaga', (l, s) => (/\b(dalaga|daughter)\b/i.test(s) || /^grand/.test(l) ? 'woman' : 'girl')], ['anak na lalaki|binata|son', (l, s) => (/\bbinata\b/i.test(s) || /^grand/.test(l) ? 'man' : 'boy')],
  ['anak|bunso|panganay|child', (l, s) => (/\bbinata\b/i.test(s) ? 'man' : /\bdalaga\b/i.test(s) ? 'woman' : /^grand/.test(l) ? 'man' : 'boy')], ['apo|grandson|grandchild', () => 'boy'], ['granddaughter', () => 'girl'],
  ['misis|nobya|girlfriend|wife', () => 'woman'], ['mister|nobyo|boyfriend|husband', () => 'man'], ['asawa|kasintahan|sinta', (l) => ({ grandfather: 'grandmother', grandmother: 'grandfather' }[l] || (isShe(l) ? 'man' : 'woman'))],
  ['kuya|brother', (l) => aged(l, 'man', 'boy')], ['ate|sister', (l) => aged(l, 'woman', 'girl')], ['kapatid|kaibigan|kaibigang|matalik na kaibigan|kaklase|katrabaho|kasama|friend|classmate', (l) => ({ grandfather: 'grandfather', grandmother: 'grandmother', boy: 'boy', student: 'student', girl: 'girl' }[l] || (isShe(l) ? 'woman' : 'man'))],
  ['lola|matandang babae|grandmother|grandma|old woman', () => 'grandmother'], ['lolo|matandang lalaki|grandfather|grandpa|old man', () => 'grandfather'], ['bumbero|firefighter|fireman', () => 'worker'], ['guro|titser|teacher', () => 'teacher'], ['doktor|doktora|nars|doctor|nurse', () => 'doctor'], ['boss|amo|may-ari|landlord', () => 'man'], ['kapitbahay|tindera|neighbou?r', () => 'woman'],
  ['batang babae|little girl', () => 'girl'], ['batang lalaki|bata|little boy', () => 'boy'], ['babae|babaeng|woman', () => 'woman'], ['lalaki|lalaking|estranghero|man|stranger', () => 'man'],
].map(([words, who]) => [w(words), who]);
// Who a story can be about, as its first lines say it.
const LEADS = [
  ['lola|aling lola|matandang babae|grandmother|old woman', 'grandmother'], ['lolo|matandang lalaki|grandfather|old man', 'grandfather'], ['batang babae|little girl', 'girl'], ['batang lalaki|batang|bata|little boy', 'boy'], ['estudyante|mag-aaral|student', 'student'], ['guro|titser|teacher', 'teacher'], ['doktor|doktora|nars|doctor|nurse', 'doctor'], ['magsasaka|farmer', 'farmer'], ['kusinero|kusinera|chef', 'cook'], ['karpintero|manggagawa|construction worker', 'worker'],
  ['aling|nanay|inay|ina|ate|babae|babaeng|dalaga|tindera|labandera|yaya|manang|misis|woman|mother', 'woman'], ['mang|tatay|itay|ama|kuya|lalaki|lalaking|binata|mangingisda|mangingisdang|tsuper|drayber|driver|manong|pulis|guwardiya|man|father|fisherman', 'man'],
].map(([words, who]) => [w(words), who]);
const OLD = w('matanda|matandang|uugod-ugod|ulyanin|elderly|old'); const HIS = /(?:niya|niyang|nila|nilang|kanyang|kaniyang|kanilang|his|her|their)\s+(?:\S+\s+)?$/iu; const CALLED = /^["“']?\s*(?:tay|nay|itay|inay|ma|pa|anak|kuya|ate|lola|lolo|apo|boss|mom|dad|son)\s*[,!]/iu;
const SAYS = /(?:sabi|sagot|tanong|wika|bulong|sigaw|iyak|tugon|said|asked|answered|whispered)\s+(?:ng|ni|sa kanya ng|the|his|her)\s+(?:\S+\s+){0,2}?$/iu;
const TOUCH = /\b(?:humawak|tumapik|kumalabit|kinalabit|hinawakan siya|tinapik|may kumapit|touched|tapped|grabbed)\b(?: \S+){0,3}? (?:sa|ang|niya|siya|his|her|him)\b/i;
const GETS = /\b(?:binigyan|inabutan|pinahiram|niregaluhan|pinabaunan) siya\b|\b(?:gave|handed) (?:him|her)\b/i; const GIVES = /\b(?:ibinigay|binigay|iniabot|inabot|ibinalik|binigyan|nagbigay|ipinasa)\b|\b(?:gives?|gave|handed)\b/i;
const OF_A_CHILD = /^\S+\s+(?:ng|ni)\s+(?:bata|batang|estudyante|sanggol)\b/iu;
const first = (list, text, skip) => { let best = null; for (const [words, who] of list) for (const m of text.matchAll(words)) if (!skip?.(text.slice(0, m.index), text.slice(m.index)) && (!best || m.index < best.at || m.index === best.at && m[0].length > best.word.length)) best = { at: m.index, who, word: m[0] }; return best; };
// Who the story is about, or nothing when the first lines do not say it.
const MINE = /^\S*\s+(?:niya|nila|niyang|nilang|nito|ni\s)/iu; // "ng nanay niya": somebody of the one the story is about
export function leadOf(says) {
  for (const say of says.slice(0, 3)) { const t = say.replace(CALLED, ' '); const got = first(LEADS, t, (before, after) => HIS.test(before) || SAYS.test(before) || MINE.test(after)); if (!got) continue; OLD.lastIndex = 0; return OLD.test(t) && ['man', 'woman', 'farmer'].includes(got.who) ? (got.who === 'woman' ? 'grandmother' : 'grandfather') : got.who; }
  return '';
}
const sameAs = (lead, who, word) => who === lead && /^(?:babae|babaeng|lalaki|lalaking|bata|batang \S+|matandang \S+|lola|lolo|man|woman|dalaga|binata|guro|doktor)$/iu.test(word); // "ang babae" in the story of a woman is she herself
const kinId = (n) => ([2, 3, 4].includes(n) ? 'child' : `k${n}`); // "anak" and "binata" are the same one
const NAMED = new RegExp(`(?<![\\p{L}])(?:si|ni|kay|sina|nina|kina|Si|Ni|Kay|Sina)\\s+((?:${TITLED.map((t) => `${t[0].toUpperCase()}${t.slice(1)}`).join('|')})\\.?\\s+)?(\\p{Lu}[\\p{L}]+)`, 'gu');
// The names of the story: { name: { who, id } }, and who it is about when a name alone says it. "May anak siyang si Jun": Jun is the child.
function namesOf(says, role, story) {
  const all = new Map(); let lead = null;
  says.forEach((say, i) => { for (const m of say.matchAll(NAMED)) { const name = m[2]; if (all.has(name) || lead?.name === name) continue; const before = say.slice(0, m.index).replace(/\s+(?:siyang|siya|niyang|niya|nilang|nila|na|nga)\s*$/iu, ' ').trim(); let kin = null; for (const [n, [words, who]] of KIN.entries()) for (const k of before.matchAll(words)) if (k.index + k[0].length >= before.length - 1) kin = { who: who(role || lead?.who || 'man', story), id: kinId(n) }; const sex = sexOf(name, m[1]?.trim());
    if (kin && (lead || role || i > 0)) all.set(name, kin); else if (!lead && i < 2) lead = { name, who: sex, at: i }; else all.set(name, { who: sex || 'man', id: `n${name}` }); } });
  return { all, lead };
}
function othersIn(say, lead, story, names) {
  const t = say.replace(CALLED, (m) => ' '.repeat(m.length)); const all = []; const add = (who, id, at, long, word) => { const before = t.slice(0, at); all.push({ who, id, at, long, word, speaks: SAYS.test(before), ...partOf(t, before, at) }); };
  for (const [n, [words, who]] of KIN.entries()) for (const m of t.matchAll(words)) { const is = OF_A_CHILD.test(t.slice(m.index)) ? who('boy', story) : who(lead || 'man', story); /* the mother of the child is no grandmother */ add(is, sameAs(lead, is, m[0]) ? '' : kinId(n), m.index, m[0].length, m[0]); }
  for (const m of t.matchAll(NAMED)) { const one = names.all.get(m[2]); if (one) { const at = m.index + m[0].search(/\s/) + 1; add(one.who, one.id, at, m.index + m[0].length - at, m[2]); } }
  const clean = all.filter((a) => !all.some((b) => b !== a && b.at <= a.at && b.at + b.long >= a.at + a.long && b.long > a.long)).filter((a) => a.id).sort((a, b) => a.at - b.at); return clean.find((a) => a.speaks) || clean.find((a) => a.part) || clean[0] || null;
}
// What somebody is in a line: 'acts' (nagkasakit si Jun), 'agent' (tinawanan siya ng amo), 'near' (sa harap ng amo), 'comes' (nandoon ang isang babae), or nothing when it is done to them. fresh: somebody who was not there before.
const COMES = /(?:nandoon|naroon|nakatayo|dumating|lumapit|lumitaw|bumungad|sumulpot|pumasok|nakita|napansin|nakasalubong|there was|appeared|stood)(?:\s+\S+){0,3}?\s*$/iu;
function partOf(t, before, at) {
  const clause = before.slice(Math.max(before.lastIndexOf(','), before.lastIndexOf('.'), before.lastIndexOf(';'), before.search(/\b(?:at|pero|ngunit|habang|nang)\s+(?=\S+\s+(?:si|ang)\b[^,]*$)/iu)) + 1); const fresh = /\b(?:isang|may)(?:\s+\S+)?\s*$/iu.test(before);
  if (/\b(?:sa harap|sa tabi|sa likod|kasama|kausap|kasabay)\s+(?:ng|ni|ang|si|kay)(?:\s+(?:kanyang|kaniyang|isang))?\s*$/iu.test(before)) return { part: 'near', fresh };
  if (/\bsiya(?:\s+\S+){0,2}?\s+(?:ng|ni)(?:\s+(?:kanyang|kaniyang|isang|mga))?\s*$/iu.test(clause)) return { part: 'agent', fresh };
  if (!/(?:\bsi|\bang(?:\s+(?:kanyang|kaniyang|isang|mga|matandang|batang|kawawang))?|\bisang)\s*$/iu.test(before)) return { part: '', fresh };
  if (COMES.test(clause.replace(/\b(?:si|ang|isang|ang isang|ang kanyang)\s*$/iu, '')) || /\b(?:nandoon|naroon)\b/iu.test(clause)) return { part: 'comes', fresh };
  if (/\b(?:niya|nila|nito|ko|mo|siya|siyang|niyang|sila)\b/iu.test(clause)) return { part: '', fresh }; // "niyakap niya ang nanay"
  return { part: at > 0 ? 'acts' : '', fresh };
}
// What somebody does for a living, and where.
const JOBS = [['labandera|labandero', 'wash', 'village'], ['magsasaka|farmer', 'dig', 'farm'], ['tindera|tindero|vendor', 'sell', 'market'], ['drayber|tsuper|driver', 'drive', 'street'], ['kusinero|kusinera|chef', 'cook', 'kitchen'], ['mananahi|modista', 'sew', 'home'], ['karpintero|mekaniko|mechanic', 'fix', 'street'], ['janitor|tagalinis|kasambahay|yaya|maid', 'sweep', 'home'], ['pintor|painter', 'paint', 'home'], ['estudyante|mag-aaral', 'read', 'school'], ['basurero|nangangalakal|scavenger', 'toss', 'street'], ['manunulat|writer', 'write', 'home'], ['mangingisda|fisherman', '', 'beach'], ['guro|titser|teacher', '', 'school'], ['doktor|doktora|nars', '', 'hospital'], ['pulis', '', 'police']].map(([words, act, place]) => [w(words), [act, place]]);
export const jobOf = (say) => { const got = first(JOBS, say, (before, after) => HIS.test(before) || SAYS.test(before) || MINE.test(after) || !/\b(?:ay|isang|siyang|na|bilang|was|is|an?)\b(?:\s+\S+){0,3}\s*$/iu.test(before)); return got ? got.who : null; };
// Things that are found, opened, read and carried from one scene to the next.
const THINGS = [['🍾', 'bote|boteng|botelya|bottle'], ['📜', 'sulat|liham|kasulatan|letter|testamento'], ['📦', 'kahon|kahong|box'], ['🔑', 'susi|key'], ['🖼', '(?<!\\b(?:took|take|takes|taking|snapped|kumuha ng|kinunan ng)\\s(?:a\\s|the\\s)?)(?:litrato|litratong|larawan|photo|picture)'], ['💍', 'singsing|ring'], ['📱', 'cellphone|telepono|selpon|phone'], ['📖', 'libro|diary|talaarawan|kuwaderno|book|ledger|journal|notebook'], ['🔦', 'flashlight'], ['💐', 'bulaklak|bouquet|flowers'], ['🎁', 'regalo|gift'], ['🗺', 'mapa|map'], ['🕯', 'kandila|candle'], ['🔪', 'kutsilyo|knife'], ['⌚', 'relo|relos|(?<=\\b(?:a|the|his|her|my|old|gold|golden|silver|pocket|wrist)\\s)watch'], ['☂', 'payong|umbrella'], ['🧸', 'manika|teddy bear|doll'], ['🧳', 'maleta|suitcase'], ['🎒', 'backpack|bag'], ['🏆', 'tropeo|trophy'], ['📻', 'radyo|radyong|radio'], ['👛', 'pitaka|pitakang|wallet|purse'], ['📷', 'kamera|kamerang|camera'], ['🎸', 'gitara|gitarang|guitar'], ['🏮', 'lampara|lamparang|lantern'], ['💻', 'laptop'], ['🍞', 'tinapay|pandesal|bread'], ['🔨', 'martilyo|hammer'], ['💊', 'gamot|medicine|pills'], ['🎈', 'lobo|balloon'], ['💰', 'bag ng pera|supot ng pera|bag of money']].map(([k, s]) => [w(s), k]);
const GONE = /\b(binasag|sinira|smashed|broke it|itinapon|tinapon|nagtapon|nahulog|nabasag|nawala|ninakaw|ibinigay|binigay|iniabot|ibinalik|inilapag|iniwan|sinunog|nasunog|ipinagbili|binenta|threw|dropped|lost|gave|left it)\b/i; const LATER = /\b(kinabukasan|makalipas|lumipas|mula noon|pagkaraan|isang taon|next (?:day|morning)|years? later|since then)\b/i;
const CARRIED = 3; // scenes
// scenes: [{ say, draw }]. Gives for each: { who, other, comes, act, show }.
export function castOf(scenes) {
  const says = scenes.map((s) => String(s.say || '')); const story = says.join(' '); let role = leadOf(says); { const called = namesOf(says, '', story).lead; if (called?.who && role && !leadOf(says.slice(0, called.at + 1))) role = ''; if (called?.who === 'woman' && role === 'boy') role = 'girl'; } /* "Mag-isa si Carlo. Nandoon ang isang babae.": it is about Carlo */ const names = namesOf(says, role, story); const lead = role || names.lead?.who || ''; const named = says.map((say) => othersIn(say, lead, story, names)); const ids = [...new Set(named.filter(Boolean).map((n) => n.id))];
  let last = null; let guest = null; let since = 9; let thing = ''; let left = 0;
  return says.map((say, i) => {
    let here = named[i]; const its = !here && guest && since < 3 && /\b(?:ito|nito|itong)\b/iu.test(say); const quoted = !here && guest && since < 3 && /\b(?:sabi|sagot|tanong|wika|bulong) (?:niya|nito)\b/iu.test(say) && /\b(?:ako|ko|po|kita|n'yo|ninyo|mo)\b/iu.test(say); // "ito" and "sabi niya" are the one who has just come
    if (its || quoted) here = { ...guest, speaks: quoted, part: quoted ? '' : /\b(?:niya|nila)\b/iu.test(say) ? 'near' : 'acts', fresh: false }; if (!here && guest && since < 3 && names.lead && new RegExp(`(?:sabi|tanong|sagot|wika|sigaw|bulong) ni ${names.lead.name}\\b`, 'iu').test(say)) here = { ...guest, speaks: false, part: 'near', fresh: false }; since++; if (here) { last = here; if (here.fresh && ['acts', 'comes', ''].includes(here.part) || its || quoted) { guest = here; since = 0; } }
    const next = named.slice(i + 1, i + 3).find(Boolean); const cold = /\b(?:may|isang|a)\s+(?:\S+\s+){0,3}(?:kamay|hand)\b/iu.test(say) && !here; const touch = TOUCH.test(say) && !cold; /* a hand out of the dark is nobody's */ const one = touch && !here && next ? next : here || last || next || null;
    const gets = Boolean(here) && GETS.test(say); const gives = Boolean(here) && !gets && !its && GIVES.test(say); const hands = its && /\b(?:inabot|iniabot|ibinigay|binigay)\b/iu.test(say); const part = here && !here.speaks && !touch && !gets && !gives && !hands ? here.part : ''; const comes = Boolean(here?.speaks || touch || gets || gives || hands || part === 'near');
    const now = first(THINGS, say); if (LATER.test(say)) left = 0; if (now) { thing = now.who; left = CARRIED; } const show = now || left > 0 ? [thing] : []; if (!now && left > 0) left--; if (GONE.test(say)) left = 0;
    return { who: lead, word: one?.word || '', other: one?.who || '', key: one ? Math.max(0, ids.indexOf(one.id)) : 0, comes, part, watches: /\b(?:siya|niya|siyang|niyang)\b/iu.test(say), job: i < 2 ? jobOf(say) : null, act: touch || gets || hands ? 'give' : gives ? 'take' : here?.speaks ? 'talk' : part === 'near' ? 'look' : '', mine: touch ? 'surprised' : gets || hands ? 'take' : gives ? 'give' : '', show, kept: !now && show.length > 0 };
  });
}
