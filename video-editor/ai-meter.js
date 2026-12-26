// How much of the free AI is left, on every page. Each answer of the site brings the numbers of Groq along (see api/_meter.js), so looking costs nothing.
import { key, make } from './pins.js';
import { dollars, falKey, limit as falLimit, spent } from './paid.js';

const KEY = 'ai-meter'; const DAY = 86400;
export const NAMES = {
  'openai/gpt-oss-120b': ['Pangunahing AI', 'Script, ideya, plano ng edit'], 'qwen/qwen3.8-27b': ['Pamalit na AI', 'Sumasalo kapag naubos ang una'], 'openai/gpt-oss-20b': ['Mabilis na AI', 'Title, tags, description'],
  'whisper-large-v3-turbo': ['Captions', 'Nakikinig sa video'], 'whisper-large-v3': ['Captions', 'Nakikinig sa video'], 'canopylabs/orpheus-v1-english': ['Boses na English', 'Nagbabasa ng script'],
};
const MAIN = Object.keys(NAMES).slice(0, 3);
const today = (n = 0) => { const d = new Date(Date.now() - n * DAY * 1000); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const read = () => { try { const s = JSON.parse(localStorage.getItem(KEY)) || {}; return { models: s.models || {}, days: s.days || {} }; } catch { return { models: {}, days: {} }; } };
// The day of Groq has no midnight: the questions come back one by one, a hundred of them in 24 hours.
export function leftNow(m, now = Date.now()) {
  if (!m || !(m.limit > 0)) return null; if (m.out && now < m.at + m.out * 1000) return { left: 0, limit: m.limit, back: Math.round((m.at + m.out * 1000 - now) / 1000), words: Boolean(m.words) };
  const step = DAY / m.limit; const left = Math.min(m.limit, m.left + Math.floor((now - m.at) / 1000 / step)); return { left, limit: m.limit, back: left ? 0 : Math.ceil(step), full: Math.round((m.limit - left) * step) };
}
export const span = (s) => (s >= 5400 ? `${Math.round(s / 3600)} oras` : s >= 90 ? `${Math.round(s / 60)} minuto` : '1 minuto');

function write(change) { const s = read(); change(s); const keep = Object.keys(s.days).sort().slice(-7); s.days = Object.fromEntries(keep.map((d) => [d, s.days[d]])); try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* full: the meter can wait */ } show(); }
const add = (s, id, n) => { const d = (s.days[today()] ||= {}); d[id] = (d[id] || 0) + n; };
export function take(text) { let list; try { list = JSON.parse(text); } catch { return; } if (Array.isArray(list)) write((s) => { for (const x of list) { if (typeof x?.m !== 'string') continue; const old = s.models[x.m] || {}; s.models[x.m] = { left: x.left ?? old.left ?? 0, limit: x.limit ?? old.limit ?? 0, at: Date.now(), ...(x.out && { out: x.out, words: x.words }) }; add(s, x.m, x.n || 1); } }); }

const real = window.fetch;
window.fetch = async (...given) => {
  const answer = await real.apply(window, given);
  try { const used = answer.headers.get('x-ai-used'); if (used) take(used); else if (/generativelanguage\.googleapis\.com.*generateContent/i.test(String(given[0]?.url || given[0]))) write((s) => add(s, 'google', 1)); } catch { /* only counting */ }
  return answer;
};

/* ---------- the button and its window ---------- */

const ring = (part, className = '') => { const box = make('span', '', `ring ${className}`); const at = 94.25 * Math.max(0, Math.min(1, part)); box.innerHTML = `<svg viewBox="0 0 36 36" aria-hidden="true"><circle cx="18" cy="18" r="15"/>${at > 0.5 ? `<circle cx="18" cy="18" r="15" stroke-dasharray="${at.toFixed(1)} 200"/>` : ''}</svg>`; return box; };
const level = (n) => (!n ? '' : n.left / n.limit <= 0.1 ? 'low' : n.left / n.limit <= 0.35 ? 'half' : 'good');
let pill = null; let dialog = null;
function show() {
  if (!pill) return; const n = leftNow(read().models[MAIN[0]]); const face = ring(n ? n.left / n.limit : 0, level(n)); face.append(make('b', n ? String(n.left) : 'AI'));
  pill.replaceChildren(face, make('span', n ? 'AI ngayon' : 'AI meter', 'word')); pill.setAttribute('aria-label', n ? `Natitirang AI: ${n.left} sa ${n.limit}` : 'Gamit ng AI'); if (dialog?.open) fill();
}
function fill() {
  const s = read(); const known = MAIN.map((id) => leftNow(s.models[id])); const sum = known.reduce((a, n) => a + (n?.left || 0), 0); const seen = known.filter(Boolean).length;
  const top = make('div', '', 'meter-top'); const words = make('div'); words.append(make('h2', 'Gamit ng AI'), make('p', !seen ? 'Wala pang bilang. Lalabas ito pagkatapos ng unang tanong sa AI, o pindutin ang Basahin ngayon.' : sum ? `${sum} tanong pa ang libre ngayon.` : 'Ubos na ang libreng AI sa ngayon. Unti-unti itong bumabalik.')); top.append(words);
  const list = make('ul', '', 'meter-list');
  for (const id of [...MAIN, ...Object.keys(s.models).filter((m) => !MAIN.includes(m))]) {
    const n = leftNow(s.models[id]); if (!n && !MAIN.includes(id)) continue; const [name, about] = NAMES[id] || [id.split('/').at(-1), 'AI ng Groq']; const li = make('li'); const face = ring(n ? n.left / n.limit : 0, level(n)); face.append(make('b', n ? String(n.left) : '?'));
    const text = make('div'); text.append(make('strong', name), make('span', about), make('small', !n ? 'Hindi pa nababasa' : n.left === 0 ? `Babalik sa loob ng ${span(n.back)}` : n.left === n.limit ? `Puno, ${n.limit} bawat araw` : `${n.limit} bawat araw, puno ulit sa loob ng ${span(n.full)}`)); li.append(face, text); list.append(li);
  }
  const days = [6, 5, 4, 3, 2, 1, 0].map((n) => ({ n, sum: Object.entries(s.days[today(n)] || {}).filter(([id]) => id !== 'google').reduce((a, [, x]) => a + x, 0) })); const most = Math.max(1, ...days.map((d) => d.sum));
  const week = make('div', '', 'meter-week'); week.setAttribute('role', 'img'); week.setAttribute('aria-label', `Mga tanong sa device na ito ngayong araw: ${days.at(-1).sum}`);
  for (const d of days) { const c = make('div'); const bar = make('i'); bar.style.setProperty('--tall', `${Math.round((d.sum / most) * 100)}%`); c.append(make('b', String(d.sum)), bar, make('small', new Date(Date.now() - d.n * DAY * 1000).toLocaleDateString('fil-PH', { weekday: 'short' }))); week.append(c); }
  const more = make('ul', '', 'meter-more'); const line = (a, b) => { const li = make('li'); li.append(make('span', a), make('strong', b)); more.append(li); }; line('Boses ng Google ngayong araw', `${s.days[today()]?.google || 0} request`); if (falKey()) line('Gastos sa fal.ai ngayong araw', `${dollars(spent().sum)} sa ${dollars(falLimit())}`);
  const say = make('p', '', 'meter-say'); say.setAttribute('role', 'status'); const row = make('div', '', 'actions');
  row.append(key('Basahin ngayon', async (b) => { b.disabled = true; say.textContent = 'Tinatanong ang Groq…'; try { const { askBox } = await import('./publish.js'); await askBox({ action: 'aiLeft' }); dialog.querySelector('.meter-say').textContent = 'Nabasa na.'; } catch (error) { const at = dialog.querySelector('.meter-say'); at.textContent = error.message; dialog.querySelector('.actions button').disabled = false; } }, 'primary'), key('Isara', () => dialog.close()));
  dialog.replaceChildren(top, list, make('h3', 'Mga tanong mula sa device na ito'), week, more, make('p', 'Galing sa Groq mismo ang natitira, kasama ang nagamit ng 24/7. Ang Basahin ngayon ay gumagamit ng 1 tanong sa bawat AI.', 'hint'), say, row);
}
export function openMeter() { if (!dialog) { dialog = make('dialog', '', 'smart gauges'); dialog.setAttribute('aria-label', 'Gamit ng AI'); document.body.append(dialog); } fill(); if (!dialog.open) dialog.showModal(); }

const head = document.querySelector('body > header');
if (head && window.top === window && document.documentElement.dataset.role !== 'person') { pill = key('', openMeter, 'ai-pill'); const menu = head.querySelector('.menu'); if (menu) menu.before(pill); else head.append(pill); show(); addEventListener('storage', (e) => { if (e.key === KEY) show(); }); setInterval(show, 60000); }
