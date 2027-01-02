// What the owner has taught the bots: the language, rules that always hold, words and what they mean, orders in the owner's own words, and which skill belongs to which word.
// It has a place of its own in this browser, because the Editor and every project write over the settings; bridge.js and Mine.java hand it between the app and its pages.
// The server reads the same text (api/_teach.js). Nothing of a page at import.
const KEY = 'editor-teach'; const OLD = 'editor-settings'; // where the first version kept it
export const LANGS = [['auto', 'Kung ano ang wika ko'], ['tl', 'Tagalog'], ['en', 'English'], ['mix', 'Taglish']];
export const MOST = { rules: 12, words: 40, acts: 15, skills: 60 };
export const PARTS = { hand: 'kamay', hands: 'mga kamay', finger: 'daliri', eyes: 'mata', mouth: 'bibig', head: 'ulo', face: 'mukha', body: 'katawan', behind: 'likod' }; // where a skill may be told to go: [word, skill, part]
export const EMPTY = { lang: 'auto', call: '', rules: [], words: [], acts: [], skills: [], team: {}, edit: {} }; // team: { cursor: { on, much, tint, fav, ban } }; edit: { style, camera, music, … }, see teach-edit.js
const line = (v, most) => String(v ?? '').replace(/[\u0000-\u001f\u007f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, most);
const list = (v, most, make) => (Array.isArray(v) ? v : []).map(make).filter(Boolean).slice(0, most);
const isId = (v) => typeof v === 'string' && /^[\w-]{1,30}$/.test(v); const rows = (o, most) => Object.entries(o && typeof o === 'object' && !Array.isArray(o) ? o : {}).filter(([k]) => isId(k) && k !== '__proto__').slice(0, most);
const teamFrom = (o) => Object.fromEntries(rows(o, 9).filter(([, c]) => c && typeof c === 'object').map(([id, c]) => [id, { on: c.on === 0 || c.on === false ? 0 : 1, much: [0, 1, 2].includes(c.much) ? c.much : 1, tint: /^#[0-9a-f]{6}$/i.test(c.tint) ? c.tint.toLowerCase() : '', fav: list(c.fav, 6, (s) => isId(s) && s), ban: list(c.ban, 20, (s) => isId(s) && s) }]));
const editFrom = (o) => Object.fromEntries(rows(o, 12).filter(([, v]) => typeof v === 'string' && v && /^[\w ,-]{1,30}$/.test(v)));
// Only what is right stays, whatever was written there. given: an object or its text.
export function cleanTeach(given) {
  let o = given; if (typeof given === 'string') { if (given.length > 16000) return { ...EMPTY }; try { o = JSON.parse(given); } catch { o = null; } } if (!o || typeof o !== 'object') return { ...EMPTY };
  const pair = (a, b) => (r) => { const [x, y] = Array.isArray(r) ? r : []; const one = line(x, a); const two = line(y, b); return one && two ? [one, two] : null; };
  return { lang: LANGS.some(([id]) => id === o.lang) ? o.lang : 'auto', call: line(o.call, 30), rules: list(o.rules, MOST.rules, (r) => { const t = line(Array.isArray(r) ? r[0] : r, 200); return t ? [t, Array.isArray(r) ? r[1] !== 0 : 1].map((x, i) => (i ? (x ? 1 : 0) : x)) : null; }), words: list(o.words, MOST.words, pair(40, 100)), acts: list(o.acts, MOST.acts, pair(60, 200)), skills: list(o.skills, MOST.skills, (r) => { const two = pair(40, 40)(r); return two && Object.hasOwn(PARTS, r[2]) ? [...two, r[2]] : two; }), team: teamFrom(o.team), edit: editFrom(o.edit) };
}
export function readTeach() { try { const kept = localStorage.getItem(KEY); return cleanTeach(kept ?? JSON.parse(localStorage.getItem(OLD) || '{}').teach); } catch { return { ...EMPTY }; } }
export function saveTeach(teach) { localStorage.setItem(KEY, JSON.stringify(cleanTeach(teach))); if (globalThis.eksenaApp) localStorage.setItem('mine-at', String(Date.now())); /* newer than what the app knows */ globalThis.dispatchEvent?.(new Event('teach-saved')); }
export const isTaught = (t) => t.lang !== 'auto' || Boolean(t.call || t.rules.some(([, on]) => on) || t.words.length || t.acts.length || t.skills.length || Object.keys(t.team).length || Object.keys(t.edit).length);
// What goes along with a question to the AI: '' when nothing was taught.
export const teachText = () => { const t = readTeach(); return isTaught(t) ? JSON.stringify({ lang: t.lang, call: t.call, rules: t.rules.filter(([, on]) => on), words: t.words }) : ''; };
// The rules go along where the AI plans an edit, a first line or a thumbnail.
export const withTeach = (path, values) => { if (!(path === 'edit' || (path === 'post' && ['first', 'hook', 'cover'].includes(values?.kind))) || values.teach) return values; const teach = teachText(); return teach ? { ...values, teach } : values; };
const plain = (t) => ` ${String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim()} `;
// The order that the owner has taught for these words: { words, does }, or null. The longest one that is said wins.
export function taughtAct(text, t = readTeach()) { const said = plain(text); const hit = t.acts.filter(([w]) => plain(w).trim() && said.includes(plain(w))).sort((a, b) => b[0].length - a[0].length)[0]; return hit ? { words: hit[0], does: hit[1] } : null; }
// Which skill belongs to what is said: [{ word, skill, at }]. captions: lines of { word, start, end }.
export function taughtSkills(captions, t = readTeach()) {
  const all = captions.flat().filter((w) => w?.word); const out = []; for (const [word, skill, part] of t.skills) { const want = plain(word).trim().split(' '); for (let i = 0; i + want.length <= all.length; i++) if (want.every((w, k) => plain(all[i + k].word).trim() === w)) out.push({ word, skill, ...(part && { part }), at: all[i].start, said: all.slice(i, i + want.length).map((w) => w.word.trim()).join(' ') }); } return out.sort((a, b) => a.at - b.at);
}
