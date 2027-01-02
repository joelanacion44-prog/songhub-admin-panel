// The desk of the Editor page: one part of the settings at a time, a search over all of them, the first page, and the name of the project in the header.
import { list, load } from './projects.js';
const $ = (id) => document.getElementById(id);
const make = (tag, className = '', text = '') => Object.assign(document.createElement(tag), { className, textContent: text });
const words = (el) => (window.asWritten?.(el) ?? el.textContent).replace(/\s+/g, ' ').trim();
const plain = (t) => t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

/* ---------- one part at a time ---------- */

const ALL = 'editor-all'; // somebody who wants everything under one another, as before
const every = () => localStorage.getItem(ALL) === '1';
const partsOf = (panel) => [...panel.querySelectorAll('section')].filter((s) => s.closest('[role=tabpanel]') === panel);
const titled = (panel) => partsOf(panel).filter((s) => s.querySelector(':scope > h2'));
const chosen = new Map(); // panel -> the part that is shown
function draw(panel) {
  const nav = panel.querySelector('.jumps'); if (!nav) return; const list_ = titled(panel); const now = list_.includes(chosen.get(panel)) ? chosen.get(panel) : list_[0]; const all = every(); chosen.set(panel, now);
  for (const s of partsOf(panel)) s.classList.toggle('shut', !all && s !== now && !(now === list_[0] && !list_.includes(s)));
  [...nav.children].forEach((b, i) => { if (i < list_.length) b.setAttribute('aria-pressed', String(!all && list_[i] === now)); });
  nav.lastElementChild.setAttribute('aria-pressed', String(all)); if (!all) nav.children[list_.indexOf(now)]?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
}
// Brings the part in which el lies into view. The tab has to be open already.
export function reveal(el) { const panel = el?.closest('[role=tabpanel]'); const part = el?.closest('section'); if (!panel || !part || part === chosen.get(panel)) return; if (titled(panel).includes(part)) { chosen.set(panel, part); draw(panel); if (!every() && matchMedia('(min-width:860px)').matches) panel.scrollTop = 0; } }
function partsReady() {
  for (const panel of document.querySelectorAll('#editor .controls > [role=tabpanel]')) {
    const nav = panel.querySelector('.jumps'); if (!nav) continue; const list_ = titled(panel);
    [...nav.children].forEach((b, i) => b.addEventListener('click', () => { if (every()) return; chosen.set(panel, list_[i]); draw(panel); panel.scrollTop = 0; }));
    const b = Object.assign(make('button', 'jump-all', 'Lahat'), { type: 'button' }); b.title = 'Ipakita ang lahat ng bahagi'; b.addEventListener('click', () => { if (every()) localStorage.removeItem(ALL); else localStorage.setItem(ALL, '1'); for (const p of document.querySelectorAll('#editor .controls > [role=tabpanel]')) draw(p); }); nav.append(b); draw(panel);
  }
}

/* ---------- finding a setting ---------- */

let index = null;
function indexNow() {
  const found = [];
  for (const panel of document.querySelectorAll('#editor .controls > [role=tabpanel]:not(#panel-kit)')) {
    const tab = $(panel.getAttribute('aria-labelledby')); const tabName = words(tab);
    for (const part of partsOf(panel)) {
      const head = part.querySelector(':scope > h2'); const title = head ? words(head) : ''; if (head) found.push({ tab, el: head, part, name: title, where: tabName });
      for (const el of part.querySelectorAll('label,button,summary')) { if (el.closest('li,[role=group],.styles,.stickers,.templates') || el.id === 'clipTitle') continue; const field = el.matches('label') ? el.querySelector('input,select,textarea') : null; if (el.matches('label') && !field) continue; const name = (field ? [...el.childNodes].filter((n) => n.nodeType === 3 || n.nodeType === 1 && !n.matches('input,select,textarea,output')).map((n) => (n.nodeType === 3 ? window.asWritten ? n.data : n.data : words(n))).join(' ') : words(el)).replace(/\s+/g, ' ').trim(); if (name.length < 2 || name.length > 70) continue; const more = field?.matches('select') && field.options.length < 60 ? [...field.options].map((o) => words(o)) : []; found.push({ tab, el: field || el, part, name, more, where: title && title !== name ? `${tabName}, ${title}` : tabName }); }
    }
  }
  return found;
}
let openTab = () => {};
function go(hit) { $('findBox').close(); openTab(hit.tab); hit.el.closest('details')?.setAttribute('open', ''); reveal(hit.el); requestAnimationFrame(() => { hit.el.scrollIntoView({ block: 'center' }); const spot = hit.el.closest('label') || hit.el; spot.classList.add('spotted'); setTimeout(() => spot.classList.remove('spotted'), 2200); hit.el.focus?.({ preventScroll: true }); }); }
function drawFound() {
  const wish = plain($('findText').value).trim().split(/\s+/).filter(Boolean); const seen = new Set(); const score = (h) => { const n = plain(h.name); return wish.reduce((s, w) => s + (n.startsWith(w) ? 3 : n.includes(` ${w}`) ? 2 : n.includes(w) ? 1 : 0), 0); };
  const hits = !wish.length ? index.filter((h) => h.el.matches('h2')) : index.filter((h) => wish.every((w) => plain(`${h.name} ${h.where} ${(h.more || []).join(' ')}`).includes(w))).sort((a, b) => score(b) - score(a)); const few = hits.filter((h) => { const k = `${h.name}|${h.where}`; if (seen.has(k)) return false; seen.add(k); return true; }).slice(0, 40);
  $('findList').replaceChildren(...few.map((h) => { const li = make('li'); const b = Object.assign(make('button'), { type: 'button' }); const inside = wish.length && !wish.every((w) => plain(`${h.name} ${h.where}`).includes(w)) && h.more?.find((o) => wish.some((w) => plain(o).includes(w))); b.append(make('strong', '', h.name), make('small', '', h.where), ...(inside ? [make('em', '', inside)] : [])); b.addEventListener('click', () => go(h)); li.append(b); return li; }));
  if (!few.length) $('findList').append(make('li', 'none', 'Walang ganyang setting. Subukan ang ibang salita, o ang Gamit.'));
}
function findOpen() { if ($('editor').hidden || document.querySelector('dialog[open]')) return; index = indexNow(); $('findText').value = ''; drawFound(); $('findBox').showModal(); $('findText').focus(); }

/* ---------- the first page of the editor ---------- */

export const GOALS = [
  ['template', 'Gumamit ng template', 'YouTube, Facebook at propesyonal na istilo', 'tab-template', 'panel-template', '#f2b84b', 'M4 4h16v6H4zM4 14h7v6H4zM15 14h5v6h-5z'],
  ['copy', 'Gayahin ang ibang video', 'Bilis ng putol, kamera, kulay at mga title', 'tab-copy', 'panel-copy', '#b58cff', 'M8 8h12v12H8zM4 16V4h12M12 11.500l5 2.500-5 2.500z'],
  ['captions', 'Lagyan ng captions', 'Isusulat ng AI ang sinasabi', 'tab-captions', 'transcribe', '#4cc3ff', 'M4 5h16v14H4zM7.500 11h4M13.500 11h3M7.500 15h2M11.500 15h5'],
  ['gaps', 'Alisin ang patlang', 'Puputulin ang tahimik na bahagi', 'tab-clips', 'autoCut', '#ff8a5c', 'M4 12h4M16 12h4M10 6v12M14 6v12'],
  ['short', 'Short mula sa mahaba', 'Hahanapin ang magandang bahagi', 'tab-clips', 'findShorts', '#ffc53d', 'M8 3h8v18H8zM3 7v10M21 7v10'],
  ['all', 'Gawin lahat ng AI', 'Putol, captions, effects, thumbnail', 'tab-clips', 'runFlow', '#b69bff', 'M12 3l1.800 5.200L19 10l-5.200 1.800L12 17l-1.800-5.200L5 10l5.200-1.800zM18 16v5M15.500 18.500h5'],
  ['photos', 'Slideshow ng larawan', 'May transition at musika', 'tab-clips', 'transition', '#6ddba6', 'M4 6h13v12H4zM20 8v11H8M7 15l3-4 3 3 2-2 2 3'],
  ['order', 'Utusan ang AI', 'Isulat lang ang gusto mong baguhin', 'tab-clips', 'wish', '#ff8fc4', 'M4 5h16v11H9l-5 4zM8 9h8M8 12h5'],
];
let aim = null;
// show(tab, id) of the editor; called when the first clips are there.
export function arrived(show) { const g = aim; aim = null; $('editorStart').hidden = true; document.body.classList.remove('starting'); if (!g) return; show(g[3], g[4]); const el = $(g[4]); el.classList.add('spotted'); setTimeout(() => el.classList.remove('spotted'), 4000); }
export function aimAt(id, show) { const g = GOALS.find(([k]) => k === id); if (!g) return; aim = g; arrived((tab, el) => requestAnimationFrame(() => show(tab, el))); }
export async function startPage(pick, fresh) {
  const home = $('editorStart'); $('empty').hidden = true; home.hidden = false; document.body.classList.add('starting'); document.querySelector('.menu span').textContent = 'Editor'; scrollTo(0, 0);
  if (!home.dataset.ready) {
    home.dataset.ready = '1'; $('startPick').addEventListener('click', () => { aim = null; pick(); }); $('startFresh').addEventListener('click', () => { aim = null; fresh(); });
    $('startGoals').append(...GOALS.map((g, i) => { const [, name, about, , , , path] = g; const b = Object.assign(make('button', `goal-${i + 1}`), { type: 'button' }); b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg>`; const w = make('span'); w.append(make('strong', '', name), make('small', '', about)); b.append(w); b.addEventListener('click', () => { aim = g; pick(); }); return b; }));
  }
  const all = (await list().catch(() => [])).slice(0, 6); $('startOld').hidden = !all.length; const long = (s) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;
  $('startList').replaceChildren(...all.map((p) => { const li = make('li'); const b = Object.assign(make('button'), { type: 'button' }); const pic = make('i'); if (p.thumb) pic.style.backgroundImage = `url("${p.thumb}")`; pic.append(make('span', '', long(p.seconds))); const name = make('strong', '', p.name); name.translate = false; b.append(pic, name); b.addEventListener('click', async () => { b.disabled = true; try { await load(p.id); location.hash = '#huling'; location.reload(); } catch (error) { console.warn(error); location.href = 'projects.html'; } }); li.append(b); return li; }));
}

/* ---------- the header: the name, and whether it is saved ---------- */

export function savedNow(bad = false) { const s = $('savedSay'); if (!s) return; s.textContent = bad ? 'Hindi na-save' : 'Naka-save'; s.className = bad ? 'bad' : 'ok'; }
export function savingNow() { const s = $('savedSay'); if (s && s.textContent !== 'Sine-save…') { s.textContent = 'Sine-save…'; s.className = ''; } }
function headerReady() {
  const label = document.querySelector('.project-name'); const home = label.parentElement; const chip = make('div'); chip.id = 'nameChip'; const say = make('small'); say.id = 'savedSay'; say.setAttribute('role', 'status'); document.querySelector('body > header .quick').after(chip); const wide = matchMedia('(min-width:1100px)');
  const place = () => { if (wide.matches) chip.append(label, say); else { home.append(label); label.append(say); } }; place(); wide.addEventListener('change', place);
  for (const a of document.querySelectorAll('body > header .quick a')) a.title = words(a);
}

export function createDesk({ open }) {
  openTab = open; partsReady(); headerReady();
  $('findOpen').addEventListener('click', findOpen); $('findShut').addEventListener('click', () => $('findBox').close()); $('findText').addEventListener('input', drawFound); $('findText').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); $('findList').querySelector('button')?.click(); } });
  document.addEventListener('keydown', (e) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k' && !$('editor').hidden) { e.preventDefault(); findOpen(); } });
}
