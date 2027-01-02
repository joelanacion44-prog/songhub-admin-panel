// What the owner has taught the bots: the language, rules that always hold, words and what they mean, orders in the owner's own words, and which skill belongs to which word.
// It is kept with the other usual choices (mine.js), as one text, so that the app and the site have the same. The server reads the same text (api/_teach.js). Nothing of a page at import.
const KEY = 'editor-settings';
export const LANGS = [['auto', 'Kung ano ang wika ko'], ['tl', 'Tagalog'], ['en', 'English'], ['mix', 'Taglish']];
export const MOST = { rules: 12, words: 40, acts: 15, skills: 24 };
export const EMPTY = { lang: 'auto', call: '', rules: [], words: [], acts: [], skills: [] };
const line = (v, most) => String(v ?? '').replace(/[\u0000-\u001f\u007f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, most);
const list = (v, most, make) => (Array.isArray(v) ? v : []).map(make).filter(Boolean).slice(0, most);
// Only what is right stays, whatever was written there. given: an object or its text.
export function cleanTeach(given) {
  let o = given; if (typeof given === 'string') { if (given.length > 16000) return { ...EMPTY }; try { o = JSON.parse(given); } catch { o = null; } } if (!o || typeof o !== 'object') return { ...EMPTY };
  const pair = (a, b) => (r) => { const [x, y] = Array.isArray(r) ? r : []; const one = line(x, a); const two = line(y, b); return one && two ? [one, two] : null; };
  return { lang: LANGS.some(([id]) => id === o.lang) ? o.lang : 'auto', call: line(o.call, 30), rules: list(o.rules, MOST.rules, (r) => { const t = line(Array.isArray(r) ? r[0] : r, 200); return t ? [t, Array.isArray(r) ? r[1] !== 0 : 1].map((x, i) => (i ? (x ? 1 : 0) : x)) : null; }), words: list(o.words, MOST.words, pair(40, 100)), acts: list(o.acts, MOST.acts, pair(60, 200)), skills: list(o.skills, MOST.skills, pair(40, 40)) };
}
export function readTeach() { try { return cleanTeach(JSON.parse(localStorage.getItem(KEY) || '{}').teach); } catch { return { ...EMPTY }; } }
export function saveTeach(teach) { let all = {}; try { all = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { /* the first */ } localStorage.setItem(KEY, JSON.stringify({ ...all, teach: JSON.stringify(cleanTeach(teach)) })); }
export const isTaught = (t) => t.lang !== 'auto' || Boolean(t.call || t.rules.some(([, on]) => on) || t.words.length || t.acts.length || t.skills.length);
// What goes along with a question to the AI: '' when nothing was taught.
export const teachText = () => { const t = readTeach(); return isTaught(t) ? JSON.stringify({ lang: t.lang, call: t.call, rules: t.rules.filter(([, on]) => on), words: t.words }) : ''; };
const plain = (t) => ` ${String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim()} `;
// The order that the owner has taught for these words: { words, does }, or null. The longest one that is said wins.
export function taughtAct(text, t = readTeach()) { const said = plain(text); const hit = t.acts.filter(([w]) => plain(w).trim() && said.includes(plain(w))).sort((a, b) => b[0].length - a[0].length)[0]; return hit ? { words: hit[0], does: hit[1] } : null; }
// Which skill belongs to what is said: [{ word, skill, at }]. captions: lines of { word, start, end }.
export function taughtSkills(captions, t = readTeach()) {
  const all = captions.flat().filter((w) => w?.word); const out = []; for (const [word, skill] of t.skills) { const want = plain(word).trim().split(' '); for (let i = 0; i + want.length <= all.length; i++) if (want.every((w, k) => plain(all[i + k].word).trim() === w)) out.push({ word, skill, at: all[i].start, said: all.slice(i, i + want.length).map((w) => w.word.trim()).join(' ') }); } return out.sort((a, b) => a.at - b.at);
}
