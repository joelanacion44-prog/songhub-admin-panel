// What makes a video look mass produced: lines that everybody uses, scenes that repeat, and a story that was told before. Rules without AI, for the orders of Claude (api/_mcp.js) and the tests.
const plain = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9ñ\s]/g, ' ').replace(/\s+/g, ' ').trim();
const wordsIn = (t) => plain(t).split(' ').filter(Boolean);
// Phrases that stand in thousands of videos. They say nothing about this story.
const WORN_OUT = [
  'isang araw', 'noong unang panahon', 'sa mundong ito', 'sa mundo kung saan', 'hindi mo aakalain', 'hindi ka maniniwala', 'hindi nila alam na', 'lingid sa kanyang kaalaman', 'ang hindi niya alam', 'manood hanggang dulo', 'panoorin hanggang dulo', 'tapusin mo ang video', 'huwag kalimutang mag', 'wag kalimutang mag', 'i like at i share', 'mind blowing', 'nakakagulat na katotohanan', 'nakakakilabot na katotohanan', 'alam mo ba na', 'alam nyo ba na', 'handa ka na ba', 'magugulat ka', 'mabibigla ka', 'at doon nagsimula ang lahat', 'at iyon ang aral', 'ang aral ng kwento', 'ang aral ng kuwento', 'maraming salamat sa panonood',
  'in a world where', 'once upon a time', 'little did he know', 'little did she know', 'little did they know', 'you wont believe', 'you won t believe', 'what happened next', 'will shock you', 'but thats not all', 'but that s not all', 'watch until the end', 'watch till the end', 'dont forget to like', 'don t forget to like', 'like and subscribe', 'did you know that', 'buckle up', 'the truth will', 'and that s when everything changed', 'nothing would ever be the same', 'a chilling reminder', 'the moral of the story', 'dive into', 'let that sink in',
];
const setOf = (list) => new Set(list);
const share = (a, b) => { if (!a.size || !b.size) return 0; let n = 0; for (const x of a) if (b.has(x)) n++; return n / Math.min(a.size, b.size); };
const code = (t) => { let h = 2166136261; for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619); return h >>> 0; };
const triples = (list) => { const out = []; for (let i = 0; i + 2 < list.length; i++) out.push(code(list.slice(i, i + 3).join(' '))); return [...new Set(out)]; };

// What is wrong inside one video, in words for Claude. said: the user wrote these words, so only the pictures and sounds are looked at.
export function sameInside({ scenes = [], design = {}, title = '' }, { said = false } = {}) {
  const out = []; const lines = scenes.map((s) => wordsIn(s.say));
  if (!said) for (const [i, l] of lines.entries()) { const t = ` ${l.join(' ')} `; const hit = WORN_OUT.find((p) => t.includes(` ${p} `) || (p.endsWith(' mag') && t.includes(` ${p}`))); if (hit) out.push(`scene ${i + 1} uses "${hit}", which stands in thousands of videos; say what happens in this story instead`); }
  for (let i = 0; i < scenes.length; i++) for (let k = i + 1; k < scenes.length; k++) {
    if (lines[i].length > 3 && lines[k].length > 3 && share(setOf(lines[i]), setOf(lines[k])) > 0.75) out.push(`scenes ${i + 1} and ${k + 1} say almost the same`);
    const look = (s) => [s.place, s.person, s.doing, s.air, s.front, [...(s.show || []), ...(s.things || [])].sort().join()].map((x) => x || '').join('|'); if (scenes[i].place && look(scenes[i]) === look(scenes[k])) out.push(`scenes ${i + 1} and ${k + 1} are the same picture; change at least two of place, doing, show, air and front`);
    if (scenes[i].picture && plain(scenes[i].picture) === plain(scenes[k].picture)) out.push(`scenes ${i + 1} and ${k + 1} have the same picture text`);
  }
  const heard = new Map(); for (const s of scenes) for (const { sound } of s.sounds || []) heard.set(sound, (heard.get(sound) || 0) + 1); for (const [sound, n] of heard) if (n > 2) out.push(`the sound ${sound} is used ${n} times; twice is the most`);
  const three = [['title', title], ['opening_words', design.opening_words], ['thumbnail_words', design.thumbnail_words]].filter(([, t]) => t); for (let i = 0; i < three.length; i++) for (let k = i + 1; k < three.length; k++) if (plain(three[i][1]) === plain(three[k][1])) out.push(`${three[i][0]} and ${three[k][0]} are the same words`);
  return [...new Set(out)];
}
// What is kept of a video, to compare the next ones with it: no sentences, only numbers made from them.
export function markOf(given, at = Date.now()) {
  const d = given.design || {}; const first = given.scenes?.[0] || {};
  return { at, title: String(given.title || '').slice(0, 80), t: triples(wordsIn(given.scenes?.map((s) => s.say).join(' ') || '')).slice(0, 220), o: code(plain(d.opening_words)), c: code(plain(d.thumbnail_words)), hasO: Boolean(d.opening_words), hasC: Boolean(d.thumbnail_words), look: [given.style, given.music, d.light, d.first_second, first.place, first.doing].map((x) => x || '').join('|') };
}
// Why it is too close to what was made before; empty when it is new. Newest last in marks.
export function sameAsBefore(given, marks = []) {
  const now = markOf(given); const out = []; const mine = setOf(now.t);
  const near = marks.map((m) => ({ m, part: share(mine, setOf(m.t || [])) })).filter(({ part }) => part > 0.3).sort((a, b) => b.part - a.part)[0]; if (near && now.t.length > 5) out.push(`${Math.round(near.part * 100)} percent of the words were already in "${near.m.title}"; tell another story, not the same one in other clothes`);
  const title = setOf(wordsIn(given.title)); const twin = marks.find((m) => title.size > 1 && wordsIn(m.title).length > 1 && share(title, setOf(wordsIn(m.title))) === 1); if (twin && !near) out.push(`the title is like that of "${twin.title}"`);
  if (now.hasO && marks.some((m) => m.hasO && m.o === now.o)) out.push('opening_words were used in an earlier video'); if (now.hasC && marks.some((m) => m.hasC && m.c === now.c)) out.push('thumbnail_words were used in an earlier video');
  const last = marks.slice(-2); if (last.length === 2 && last.every((m) => m.look === now.look)) out.push('the last two videos had the same style, music, light, first second, first place and first feeling; change at least two of them');
  return out;
}
