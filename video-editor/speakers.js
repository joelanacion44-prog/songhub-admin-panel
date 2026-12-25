// Who says what in a script, and which voice each one gets. Plain functions, for the node "Boses ng bawat tauhan" and the tests.
import { TTS_VOICES } from './tts-voices.js';

export const NARRATOR = 'Narrator';
const VOICES = {
  babae: { bata: ['leda', 'zephyr', 'laomedeia'], matanda: ['gacrux', 'vindemiatrix'], '': ['aoede', 'sulafat', 'despina', 'erinome', 'autonoe', 'callirrhoe', 'pulcherrima', 'achernar', 'kore'] },
  lalaki: { bata: ['puck', 'achird', 'sadachbia'], matanda: ['algenib', 'sadaltager', 'rasalgethi'], '': ['orus', 'iapetus', 'fenrir', 'umbriel', 'schedar', 'algieba', 'zubenelgenubi', 'charon', 'alnilam'] },
};
const known = new Set(TTS_VOICES.map(([id]) => id));
const bare = (text) => text.toLowerCase().normalize('NFD').replace(/[^\p{L}\p{N}]/gu, '');
// The same words in the same order, whatever the marks between them are.
export const sameWords = (parts, line) => bare(parts.map((p) => p.text).join(' ')) === bare(line);

const WOMAN = /\b(lola|nanay|ina|inay|ate|tita|aling|babae|dalaga|reyna|prinsesa|misis|ginang|asawang babae|anak na babae)\b/i;
const OLD = /\b(lolo|lola|matanda|mang|aling|tandang)\b/i; const YOUNG = /\b(bata|anak|bunso|apo|totoy|nene|kuting|tuta)\b/i;
export const guessPerson = (name) => ({ name, sex: WOMAN.test(name) || /a$/i.test(name.split(' ').at(-1)) && !/\b(kuya|bata|lola?|papa|kapitbahay)\b/i.test(name) ? 'babae' : 'lalaki', age: OLD.test(name) ? 'matanda' : YOUNG.test(name) ? 'bata' : '', how: '' });
// Without the AI: what stands between quotation marks is said by a character. The name is looked for beside it.
export function splitQuotes(line) {
  const out = []; let at = 0;
  for (const m of line.matchAll(/["“”]([^"“”]{2,})["“”]/g)) {
    const before = line.slice(at, m.index); const after = line.slice(m.index + m[0].length);
    const who = after.match(/^[\s,]*(?:\p{L}+\s)?(?:sabi|sigaw|tanong|sagot|bulong|wika|reklamo|said|asked|shouted)\s+(?:ni|ng|nina|si)\s+((?:(?:Mang|Aling|Lola|Lolo|Tita|Tito|Kuya|Ate)\s)?\p{L}+)/iu) || before.match(/(?:sabi|sigaw|tanong|sagot|bulong|wika)\s+(?:ni|ng|nina)\s+((?:(?:Mang|Aling|Lola|Lolo|Tita|Tito|Kuya|Ate)\s)?\p{L}+)[\s,:]*$/iu) || before.match(/(\p{Lu}\p{L}+)\s*:\s*$/u);
    if (before.trim()) out.push({ by: NARRATOR, text: before.trim() });
    const near = [...before.matchAll(/\bsi\s+((?:(?:Mang|Aling|Lola|Lolo|Tita|Tito|Kuya|Ate)\s)?\p{Lu}\p{L}+)/gu)].at(-1); // "Umiling si Ana." stands before what she says
    const name = who ? who[1].trim() : near ? near[1] : out.findLast((p) => p.by !== NARRATOR)?.by || 'Tauhan'; out.push({ by: name[0].toUpperCase() + name.slice(1), text: m[1].trim() }); at = m.index + m[0].length;
  }
  const rest = line.slice(at).trim(); if (/[\p{L}\p{N}]/u.test(rest) || !out.length) out.push({ by: NARRATOR, text: rest || line });
  return out;
}

// The voice of everybody: { name: voice id }. chosen: what the owner chose; most: how many characters get a voice of their own, those who speak most; the others share one.
export function giveVoices(lines, people, { narrator, chosen = {}, most = 3 }) {
  const said = new Map(); for (const p of lines.flat()) if (p.by !== NARRATOR) said.set(p.by, (said.get(p.by) || 0) + p.text.length);
  const order = [...new Set([...people.map((p) => p.name).filter((n) => !said.has(n) || people.length > 0), ...said.keys()])].filter((n) => said.has(n) || people.some((p) => p.name === n)).sort((a, b) => (said.get(b) || 0) - (said.get(a) || 0));
  const voices = { [NARRATOR]: narrator }; const used = new Set([narrator, ...Object.values(chosen)]); const main = [];
  for (const name of order) {
    const who = people.find((p) => p.name === name) || guessPerson(name);
    if (known.has(chosen[name])) { voices[name] = chosen[name]; if (main.length < most) main.push([who.sex, chosen[name]]); continue; }
    if (main.length < most) {
      const list = VOICES[who.sex] || VOICES.lalaki; const wish = [...(list[who.age] || []), ...list['']]; const voice = wish.find((v) => !used.has(v)) || wish[0];
      used.add(voice); main.push([who.sex, voice]); voices[name] = voice;
    } else voices[name] = (main.find(([sex]) => sex === who.sex) || main[0])[1];
  }
  return voices;
}
export const readChosen = (text) => { try { const v = JSON.parse(text); return v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).filter(([name, id]) => name.length <= 40 && known.has(id)).slice(0, 20)) : {}; } catch { return {}; } };
