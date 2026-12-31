// The desk of the AI chat: earlier chats at the side, what was kept, the wishes under the field, the look of a script and of a post.
import { gradeOf, hookCheck } from './hook-rules.js';
const make = (tag, className = '', text = '') => Object.assign(document.createElement(tag), { className, textContent: text });
const key = (text, className, task) => { const b = Object.assign(make('button', className, text), { type: 'button' }); b.addEventListener('click', () => task(b)); return b; };

/* ---------- the wishes: length, mood and language, sent along with a message ---------- */

const WISHES = [
  ['long', 'Haba', [['15', '15 segundo', '15 segundo ang haba'], ['30', '30 segundo', '30 segundo ang haba'], ['60', '1 minuto', '60 segundo ang haba'], ['180', '3 minuto', '3 minuto ang haba']]],
  ['mood', 'Tono', [['drama', 'Madrama', 'madrama ang tono'], ['fun', 'Nakakatawa', 'nakakatawa ang tono'], ['fear', 'Nakakakilabot', 'nakakakilabot ang tono'], ['warm', 'Nakaka-inspire', 'nakaka-inspire ang tono'], ['fact', 'Nagtuturo', 'nagtuturo at malinaw ang tono'], ['sell', 'Pangbenta', 'pangbenta ang tono']]],
  ['tongue', 'Wika', [['tl', 'Tagalog', 'isulat sa Tagalog'], ['mix', 'Taglish', 'isulat sa Taglish'], ['en', 'English', 'isulat sa English'], ['bis', 'Bisaya', 'isulat sa Bisaya']]],
];
const KEPT = 'chat-wishes';
export function createWishes(home) {
  let now = {}; try { now = JSON.parse(localStorage.getItem(KEPT)) || {}; } catch { /* the usual */ }
  for (const [id, name, list] of WISHES) {
    if (!list.some(([v]) => v === now[id])) delete now[id];
    const s = make('select', 'wish'); s.setAttribute('aria-label', name); s.append(new Option(name, ''), ...list.map(([v, words]) => new Option(words, v))); s.value = now[id] || ''; s.classList.toggle('on', Boolean(s.value));
    s.addEventListener('change', () => { if (s.value) now[id] = s.value; else delete now[id]; s.classList.toggle('on', Boolean(s.value)); try { localStorage.setItem(KEPT, JSON.stringify(now)); } catch { /* only for now */ } }); home.append(s);
  }
  const chosen = () => WISHES.flatMap(([id, , list]) => list.filter(([v]) => v === now[id]));
  return { names: () => chosen().map(([, name]) => name), words: () => chosen().map(([, , words]) => words).join(', ') };
}

/* ---------- what was kept with the star ---------- */

const STARS = 'chat-saved'; const MOST = 60;
const same = (a, b) => a.kind === b.kind && a.title === b.title && a.text === b.text;
export const saved = { list() { try { const l = JSON.parse(localStorage.getItem(STARS)); return Array.isArray(l) ? l.filter((c) => typeof c?.text === 'string') : []; } catch { return []; } }, has: (card) => saved.list().some((c) => same(c, card)), put(list) { try { localStorage.setItem(STARS, JSON.stringify(list.slice(0, MOST))); return true; } catch { return false; } } };
export function starOf(card, changed) {
  const b = key('', 'star', () => { const on = saved.has(card); const list = saved.list(); saved.put(on ? list.filter((c) => !same(c, card)) : [{ kind: card.kind, title: card.title, text: card.text }, ...list]); show(); changed(); });
  const show = () => { const on = saved.has(card); b.setAttribute('aria-pressed', String(on)); b.title = on ? 'Alisin sa naka-save' : 'Itabi ito'; b.setAttribute('aria-label', b.title); }; b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4h10v16l-5-4-5 4z"/></svg>'; show(); return b;
}

/* ---------- a script and a post ---------- */

// The strength of the first line, by the fixed rules: free and at once. send(words) asks the AI for a stronger one.
export function hookOf(text, send) {
  const { score, checks } = hookCheck(text); const [grade, tone] = gradeOf(score); const box = make('details', `hook-strip ${tone}`); const head = make('summary'); const ring = make('i'); ring.style.setProperty('--score', `${score}%`); ring.append(make('b', '', String(score))); const words = make('span'); words.append(make('strong', '', grade), make('small', '', 'Lakas ng unang linya')); head.append(ring, words);
  const list = make('ul'); list.append(...checks.map((c) => make('li', c.ok ? 'good' : 'low', c.ok ? c.good : c.bad))); box.append(head, list);
  if (score < 80 && send) box.append(key('Palakasin ang unang linya', 'to-script', () => send(`Palakasin ang unang linya ng script. Ayusin ito: ${checks.filter((c) => !c.ok).map((c) => c.bad.replace(/\.$/, '')).join('; ')}. Ibigay ulit ang buong script.`)));
  return box;
}
// The title, the caption and the hashtags of a post, each with its own key to copy. Null when the text is not such a post.
export function postParts(card) {
  const lines = card.text.split('\n').map((l) => l.trim()).filter(Boolean); const isTags = (l) => /^(#[^\s#]+[\s,]*)+$/u.test(l); const tags = lines.filter(isTags); const rest = lines.filter((l) => !isTags(l)); if (!tags.length || !rest.length) return null;
  const clean = (l) => l.replace(/^(title|pamagat|caption|description)\s*:\s*/i, ''); const [first, ...more] = rest.map(clean); return [...(more.length ? [['Title', first], ['Caption', more.join('\n')]] : [['Caption', first]]), ['Hashtags', tags.join(' ')]];
}
export function postOf(parts, copy) { const box = make('dl', 'post-parts'); box.append(...parts.map(([name, text]) => { const d = make('div'); const v = make('dd', '', text); v.translate = false; d.append(make('dt', '', name), v, key('Kopyahin', '', (b) => copy(text, b))); return d; })); return box; }

/* ---------- earlier chats, in the order of the days ---------- */

const day = (at) => { const start = new Date(); start.setHours(0, 0, 0, 0); return at >= +start ? 'Ngayon' : at >= +start - 864e5 ? 'Kahapon' : at >= +start - 6 * 864e5 ? 'Sa linggong ito' : 'Mas luma'; };
// at: { chats, now, open(chat), gone(chat) }
export function chatRows(home, wish, { chats, now, open, gone }) {
  const plain = (t) => t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); const words = plain(wish).split(/\s+/).filter(Boolean); const fits = chats.filter((c) => { const all = plain(`${c.name} ${c.turns.map((t) => `${t.text || ''} ${(t.cards || []).map((k) => `${k.title} ${k.text}`).join(' ')}`).join(' ')}`); return words.every((w) => all.includes(w)); }); let last = '';
  home.replaceChildren(...fits.flatMap((chat) => {
    const li = make('li'); const go = key('', chat === now ? 'here' : '', () => open(chat)); const name = make('strong', '', chat.name); name.translate = false; go.append(name, make('small', '', new Date(chat.at).toLocaleString('fil-PH', { dateStyle: 'medium', timeStyle: 'short' }))); const bin = key('Burahin', 'bin', () => gone(chat)); bin.setAttribute('aria-label', `Burahin ang ${chat.name}`); li.append(go, bin);
    const head = day(chat.at); if (head === last) return [li]; last = head; return [make('li', 'day', head), li];
  }), ...(fits.length ? [] : [make('li', 'day', words.length ? 'Walang ganyang chat' : 'Wala pang chat')]));
}
