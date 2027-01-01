// The people and the things of a story, remembered from scene to scene: who it is about and how old, who the other one is, and what is still in the hand. A line says "sila" or "ito" and means what came before. No page here.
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
  ['lola|matandang babae|grandmother|grandma|old woman', () => 'grandmother'], ['lolo|matandang lalaki|grandfather|grandpa|old man', () => 'grandfather'], ['guro|titser|teacher', () => 'teacher'], ['doktor|doktora|nars|doctor|nurse', () => 'doctor'], ['boss|amo|may-ari|landlord', () => 'man'], ['kapitbahay|tindera|neighbou?r', () => 'woman'],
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
const first = (list, text, skip) => { let best = null; for (const [words, who] of list) for (const m of text.matchAll(words)) if (!skip?.(text.slice(0, m.index)) && (!best || m.index < best.at || m.index === best.at && m[0].length > best.word.length)) best = { at: m.index, who, word: m[0] }; return best; };
// Who the story is about, or nothing when the first lines do not say it.
export function leadOf(says) {
  for (const say of says.slice(0, 3)) { const t = say.replace(CALLED, ' '); const got = first(LEADS, t, (before) => HIS.test(before) || SAYS.test(before)); if (!got) continue; OLD.lastIndex = 0; return OLD.test(t) && ['man', 'woman', 'farmer'].includes(got.who) ? (got.who === 'woman' ? 'grandmother' : 'grandfather') : got.who; }
  return '';
}
const sameAs = (lead, who, word) => who === lead && /^(?:babae|babaeng|lalaki|lalaking|bata|batang \S+|matandang \S+|lola|lolo|man|woman|dalaga|binata|guro|doktor)$/iu.test(word); // "ang babae" in the story of a woman is she herself
function othersIn(say, lead, story) {
  const t = say.replace(CALLED, (m) => ' '.repeat(m.length)); const all = []; for (const [words, who] of KIN) for (const m of t.matchAll(words)) { const is = who(lead || 'man', story); if (sameAs(lead, is, m[0])) continue; all.push({ who: is, at: m.index, long: m[0].length, speaks: SAYS.test(t.slice(0, m.index)) }); }
  const clean = all.filter((a) => !all.some((b) => b !== a && b.at <= a.at && b.at + b.long >= a.at + a.long && b.long > a.long)); return clean.find((a) => a.speaks) || clean.sort((a, b) => a.at - b.at)[0] || null;
}
// Things that are found, opened, read and carried from one scene to the next.
const THINGS = [['🍾', 'bote|boteng|botelya|bottle'], ['📜', 'sulat|liham|kasulatan|letter|testamento'], ['📦', 'kahon|kahong|box'], ['🔑', 'susi|key'], ['🖼', 'litrato|litratong|larawan|photo|picture'], ['💍', 'singsing|ring'], ['📱', 'cellphone|telepono|selpon|phone'], ['📖', 'libro|diary|talaarawan|kuwaderno|book'], ['🔦', 'flashlight'], ['💐', 'bulaklak|bouquet|flowers'], ['🎁', 'regalo|gift'], ['🗺', 'mapa|map'], ['🕯', 'kandila|candle'], ['🔪', 'kutsilyo|knife'], ['⌚', 'relo|relos|watch'], ['☂', 'payong|umbrella'], ['🧸', 'manika|teddy bear|doll'], ['🧳', 'maleta|suitcase'], ['🎒', 'backpack|bag'], ['🏆', 'tropeo|trophy']].map(([k, s]) => [w(s), k]);
const GONE = /\b(itinapon|tinapon|nagtapon|nahulog|nabasag|nawala|ninakaw|ibinigay|binigay|iniabot|ibinalik|inilapag|iniwan|sinunog|nasunog|ipinagbili|binenta|threw|dropped|lost|gave|left it)\b/i; const LATER = /\b(kinabukasan|makalipas|lumipas|mula noon|pagkaraan|isang taon|next (?:day|morning)|years? later|since then)\b/i;
const CARRIED = 3; // scenes
// scenes: [{ say, draw }]. Gives for each: { who, other, comes, act, show }.
export function castOf(scenes) {
  const says = scenes.map((s) => String(s.say || '')); const story = says.join(' '); const lead = leadOf(says); const named = says.map((say) => othersIn(say, lead, story)); let last = ''; let thing = ''; let left = 0;
  return says.map((say, i) => {
    const here = named[i]; if (here) last = here.who; const next = named.slice(i + 1, i + 3).find(Boolean); const other = here?.who || last || next?.who || ''; const touch = TOUCH.test(say); const gets = Boolean(here) && GETS.test(say); const gives = Boolean(here) && !gets && GIVES.test(say); const comes = Boolean(here?.speaks || touch || gets || gives);
    const now = first(THINGS, say); if (LATER.test(say)) left = 0; if (now) { thing = now.who; left = CARRIED; } const show = now || left > 0 ? [thing] : []; if (!now && left > 0) left--; if (GONE.test(say)) left = 0;
    return { who: lead, other: touch && !here && next ? next.who : other, comes, act: touch || gets ? 'give' : gives ? 'take' : here?.speaks ? 'talk' : '', mine: touch ? 'surprised' : gets ? 'take' : gives ? 'give' : '', show, kept: !now && show.length > 0 };
  });
}
