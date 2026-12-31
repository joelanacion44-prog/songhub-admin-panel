// The Live editor: a search over every panel and tool, the name of the project in the header, and what the video still lacks before it is posted.
import { isCover } from './cover.js';
import { factsFor } from './hook-start.js';
import { KIT } from './kit.js';
import { TABS } from './live-panes.js';
import { scoreOf } from './viral-score.js';

const $ = (id) => document.getElementById(id);
const make = (tag, className = '', text = '') => Object.assign(document.createElement(tag), { className, textContent: text });
const key = (text, act, className = '') => { const b = Object.assign(make('button', className, text), { type: 'button' }); b.addEventListener('click', act); return b; };
const plain = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const words = (el) => (window.asWritten?.(el) ?? el.textContent).replace(/\s+/g, ' ').trim();

// What a video has and lacks: [{ id, name, ok, say, pane, at }]. project: the facts for the score, and cover: whether it has a thumbnail. Pure, for the tests.
export function lacksOf(project, cover = false) {
  const s = scoreOf(project); const mark = (id) => s.marks.find((m) => m.id === id); if (!s.marks.length) return { score: 0, list: [] }; const weak = s.weak.length;
  return { score: s.score, list: [
    { id: 'words', name: 'Captions', ok: project.captions.length > 0, say: project.captions.length ? 'May captions na' : 'Marami ang nanonood nang walang tunog', pane: 'text', at: 'readMake' },
    { id: 'hook', name: 'Malakas na simula', ok: mark('hook').value >= 75, say: mark('hook').say, pane: 'viral' },
    { id: 'pace', name: 'Walang matamlay na bahagi', ok: !weak && !/^Sobra/.test(mark('pace').say), say: mark('pace').say, pane: 'viral' },
    { id: 'music', name: 'Musika', ok: Boolean(project.music), say: project.music ? 'May musika na' : 'Wala pang musika', pane: 'media', at: 'mediaMusic' },
    { id: 'end', name: 'Tawag sa dulo', ok: mark('end').value >= 55, say: mark('end').value >= 55 ? 'May tawag sa manonood' : 'Lagyan ng follow, like o comment sa huling segundo', pane: 'viral' },
    { id: 'length', name: 'Tamang haba', ok: mark('length').value >= 50, say: mark('length').say, pane: 'viral' },
    { id: 'cover', name: 'Thumbnail', ok: cover, say: cover ? 'May thumbnail na' : 'Wala pang thumbnail', pane: 'cover' },
  ] };
}

// panes: of live-panes.js; editor(): the editor under it; busy(): the bots work.
export function createMore({ panes, editor, busy }) {
  /* ---------- the search ---------- */
  const box = make('dialog'); box.id = 'liveFind'; box.setAttribute('aria-label', 'Hanapin ang gamit'); const field = Object.assign(make('input'), { type: 'search', placeholder: 'Hal. ulan, bilis, green screen, boses', autocomplete: 'off' }); field.setAttribute('aria-label', 'Hanapin ang gamit'); const found = make('ul'); box.append(make('h2', '', 'Ano ang hinahanap mo?'), field, found, key('Isara', () => box.close(), 'find-shut')); document.body.append(box);
  const tabOf = (pane) => $(Object.keys(TABS).find((t) => TABS[t] === pane)); let all = [];
  function index() {
    const out = []; for (const [tab, pane] of Object.entries(TABS)) if (!$(tab).hidden && !['edit', 'log'].includes(pane)) out.push({ pane, el: null, name: words($(tab)), where: 'Panel', rank: 2 });
    for (const part of document.querySelectorAll('#notes [data-in]')) {
      const pane = part.dataset.in; if (['edit', 'log', 'kit'].includes(pane) || tabOf(pane)?.hidden) continue; const where = words(tabOf(pane));
      for (const el of [...(part.matches('button') ? [part] : []), ...part.querySelectorAll('h3,summary,label,button')]) {
        if (el.hidden || el.closest('li,ol,[role=radiogroup],.ideas') || el.closest('[hidden]:not([data-in])')) continue; const input = el.matches('label') ? el.querySelector('input,select,textarea') : null; if (el.matches('label') && (!input || input.type === 'file')) continue;
        const name = (input ? [...el.childNodes].filter((n) => n.nodeType === 3 || (n.nodeType === 1 && !n.matches('input,select,textarea,output'))).map((n) => (n.nodeType === 3 ? n.data : words(n))).join(' ') : words(el.querySelector('strong') || el)).replace(/\s+/g, ' ').trim(); if (name.length < 3 || name.length > 60) continue;
        const more = input?.matches('select') && input.options.length < 60 ? [...input.options].map((o) => words(o)).join(' ') : el.querySelector('strong') ? words(el) : ''; out.push({ pane, el: input || el, name, where, more, rank: el.matches('h3,summary') ? 1 : 0 });
      }
    }
    if (!$('toKit').hidden) for (const g of KIT) for (const t of g.tools) out.push({ pane: 'kit', tool: t.name, name: t.name, where: g.name, rank: 0 }); return out;
  }
  function go(hit) {
    box.close(); panes.show(hit.pane, true); if (hit.tool) { $('kitFind').value = hit.tool; $('kitFind').dispatchEvent(new Event('input', { bubbles: true })); return; } if (!hit.el) return;
    for (let d = hit.el.closest('details'); d; d = d.parentElement.closest('details')) d.open = true; setTimeout(() => { const spot = hit.el.closest('label') || hit.el; spot.scrollIntoView({ block: 'center' }); spot.classList.add('found-here'); setTimeout(() => spot.classList.remove('found-here'), 2400); if (hit.el.matches('input,select,textarea,button,summary')) hit.el.focus({ preventScroll: true }); }, 60);
  }
  function sift() {
    const wish = plain(field.value).split(/\s+/).filter(Boolean); const score = (h) => { const n = plain(h.name); return h.rank + wish.reduce((s, w) => s + (n === w ? 6 : n.startsWith(w) ? 4 : n.includes(` ${w}`) ? 3 : n.includes(w) ? 1 : 0), 0); }; const seen = new Set();
    const text = (h) => ` ${plain(`${h.name} ${h.where} ${h.more || ''}`).replace(/[^\p{L}\p{N}]+/gu, ' ')}`; const starts = all.filter((h) => wish.every((w) => text(h).includes(` ${w}`))); // inside a word only when no word begins with it
    const hits = (wish.length ? (starts.length ? starts : all.filter((h) => wish.every((w) => text(h).includes(w)))).sort((a, b) => score(b) - score(a)) : all.filter((h) => h.rank === 2)).filter((h) => { const k = `${h.name}|${h.where}`; if (seen.has(k)) return false; seen.add(k); return true; }).slice(0, 40);
    found.replaceChildren(...hits.map((h) => { const li = make('li'); const b = key('', () => go(h)); b.append(make('strong', '', h.name), make('small', '', h.tool ? `Gamit, ${h.where}` : h.where)); li.append(b); return li; })); if (!hits.length) found.append(make('li', 'none', 'Walang tumugma. Subukan ang ibang salita, o isulat ito sa AI bot.'));
  }
  const openFind = () => { if (busy() || !editor() || $('stage').hidden || document.querySelector('dialog[open]')) return; all = index(); field.value = ''; sift(); box.showModal(); field.focus(); };
  field.addEventListener('input', sift); field.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') { e.preventDefault(); found.querySelector('button')?.click(); } else if (e.key === 'ArrowDown') { e.preventDefault(); found.querySelector('button')?.focus(); } });
  found.addEventListener('keydown', (e) => { e.stopPropagation(); const step = { ArrowDown: 1, ArrowUp: -1 }[e.key]; if (!step) return; e.preventDefault(); const list = [...found.querySelectorAll('button')]; const next = list[list.indexOf(document.activeElement) + step]; if (next) next.focus(); else if (step < 0) field.focus(); });
  addEventListener('keydown', (e) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k' && editor() && !$('stage').hidden) { e.preventDefault(); e.stopImmediatePropagation(); openFind(); } }, true);

  /* ---------- the header ---------- */
  const search = key('Hanapin', openFind); search.id = 'liveSearch'; search.title = 'Hanapin ang gamit (Ctrl K)'; search.setAttribute('aria-label', 'Hanapin ang gamit'); $('leave').before(search);
  const label = document.querySelector('#media .project-name'); const home = $('projectFacts'); const wide = matchMedia('(min-width:1100px)'); const place = () => { if (wide.matches) document.querySelector('body > header .home').after(label); else home.before(label); }; place(); wide.addEventListener('change', place);

  /* ---------- what is still missing ---------- */
  const card = $('postReady'); const chip = key('', () => { panes.show('export', true); }, ''); chip.id = 'readyChip'; const ring = make('i'); const count = make('b'); chip.append(ring, make('span', '', 'Handa sa post'), count); search.before(chip); let wait = 0; let last = '';
  function draw() {
    wait = 0; const ed = editor(); const off = !ed?.clips.length; chip.hidden = card.hidden = off; if (off) return; const { score, list } = lacksOf(factsFor(ed), ed.texts.some(isCover)); const good = list.filter((x) => x.ok).length; const as = JSON.stringify([score, list]); if (as === last) return; last = as;
    count.textContent = `${good}/${list.length}`; chip.style.setProperty('--part', good / list.length); chip.classList.toggle('full', good === list.length); $('groups').querySelector('.group-out')?.setAttribute('data-left', good === list.length ? '' : String(list.length - good));
    const head = make('div', 'ready-head'); const big = make('b', score >= 75 ? 'good' : score >= 55 ? 'fair' : 'weak', String(score)); const say = make('div'); say.append(make('h3', '', good === list.length ? 'Handa nang i-post' : `${list.length - good} pa ang puwedeng ayusin`), make('p', '', 'Kapit sa manonood, mula 0 hanggang 95. Payo lang ito, puwede ka nang mag-export.')); head.append(big, say);
    const ul = make('ul'); ul.append(...list.map((x) => { const li = make('li', x.ok ? 'ok' : ''); const w = make('div'); w.append(make('strong', '', x.name), make('small', '', x.say)); li.append(make('i'), w); if (!x.ok) li.append(key('Ayusin', () => go({ pane: x.pane, el: x.at && !$(x.at).hidden ? $(x.at) : null }))); return li; })); card.replaceChildren(head, ul);
  }
  return { changed() { if (!busy()) wait ||= setTimeout(draw, 500); } };
}
