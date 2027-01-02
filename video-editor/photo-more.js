// The photo editor: the order of its tools, the line between before and after, the steps that were made, and the first page.
import { TABS } from './photo-panels.js';
const $ = (id) => document.getElementById(id);
const make = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
const icon = (path) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg>`;
const pathOf = (id) => TABS.find(([tab]) => tab === id)[2];

/* ---------- the tools, in six groups: a dock on a phone, headings on a computer ---------- */

export const PARTS = [
  ['ai', 'AI', ['ai']], ['pick', 'Pumili', ['select']], ['look', 'Itsura', ['adjust', 'tune', 'filter', 'lab', 'fx']], ['clean', 'Retoke', ['touch', 'warp', 'cut']], ['shape', 'Hugis', ['crop', 'size', 'grid']], ['add', 'Idagdag', ['text', 'sticker', 'fill', 'draw']], ['all', 'Layers', ['layers', 'style', 'past']],
];
export function createRail(go) {
  const last = {}; const tabs = $('tabs'); const dock = $('dock');
  for (const [part, name, ids] of PARTS) {
    if (ids.length > 1) { const head = make('span', { className: 'rail-head', textContent: part === 'all' ? 'Iba pa' : name }); head.setAttribute('role', 'presentation'); tabs.append(head); }
    for (const id of ids) { const b = make('button', { type: 'button', id: `tab-${id}` }); b.dataset.part = part; b.setAttribute('role', 'tab'); b.innerHTML = `${icon(pathOf(id))}${TABS.find(([tab]) => tab === id)[1]}`; b.addEventListener('click', () => go(id)); tabs.append(b); }
    const d = make('button', { type: 'button', id: `dock-${part}` }); d.innerHTML = `${icon(pathOf(ids[0]))}${name}`; d.addEventListener('click', () => go(last[part] || ids[0])); dock.append(d);
  }
  return (id) => {
    const [part, , ids] = PARTS.find((p) => p[2].includes(id)); last[part] = id; tabs.dataset.part = part; tabs.classList.toggle('single', ids.length < 2);
    for (const b of tabs.querySelectorAll('button')) { b.setAttribute('aria-selected', String(b.id === `tab-${id}`)); b.classList.toggle('here', b.dataset.part === part); }
    for (const b of dock.children) b.setAttribute('aria-pressed', String(b.id === `dock-${part}`));
  };
}

/* ---------- half before, half after ---------- */

// old(): the photo as it was opened, as a canvas, or null when its shape is no longer the same.
export function createSplit(sheet, button, old, say) {
  const canvas = make('canvas', { id: 'oldPhoto', hidden: true }); const bar = make('div', { id: 'splitBar', hidden: true, tabIndex: 0 }, make('i')); const names = [make('b', { textContent: 'Dati' }), make('b', { textContent: 'Pagkatapos' })];
  canvas.setAttribute('aria-hidden', 'true'); bar.append(...names); bar.setAttribute('role', 'slider'); bar.setAttribute('aria-label', 'Hati ng dati at bago'); bar.setAttribute('aria-valuemin', '0'); bar.setAttribute('aria-valuemax', '100'); sheet.append(canvas, bar);
  let on = false; let at = 50; let held = false;
  const put = (v) => { at = Math.min(100, Math.max(0, v)); canvas.style.clipPath = `inset(0 ${100 - at}% 0 0)`; bar.style.left = `${at}%`; bar.setAttribute('aria-valuenow', String(Math.round(at))); };
  function set(now) {
    if (now) { const from = old(); if (!from) { say('Iba na ang hugis ng larawan. Pindutin nang matagal ang Tingnan ang dati.'); now = false; } else { Object.assign(canvas, { width: from.width, height: from.height }); canvas.getContext('2d').drawImage(from, 0, 0); put(50); } }
    on = now; canvas.hidden = bar.hidden = !on; button.setAttribute('aria-pressed', String(on));
  }
  const move = (e) => { const r = sheet.getBoundingClientRect(); put(((e.clientX - r.left) / r.width) * 100); };
  bar.addEventListener('pointerdown', (e) => { e.stopPropagation(); e.preventDefault(); held = true; bar.setPointerCapture(e.pointerId); bar.focus({ preventScroll: true }); });
  bar.addEventListener('pointermove', (e) => { if (held) { e.stopPropagation(); move(e); } });
  for (const name of ['pointerup', 'pointercancel']) bar.addEventListener(name, (e) => { held = false; e.stopPropagation(); });
  bar.addEventListener('keydown', (e) => { const by = { ArrowLeft: -5, ArrowRight: 5 }[e.key]; if (by) { e.preventDefault(); e.stopPropagation(); put(at + by); } if (e.key === 'Escape') { e.stopPropagation(); set(false); button.focus(); } });
  button.addEventListener('click', () => set(!on));
  return { off: () => { if (on) set(false); }, get on() { return on; } };
}

/* ---------- the first page: what do you want to do, and the engine at work on a picture ---------- */

export const STARTS = [
  ['nice', 'Pagandahin', 'Awtomatikong ilaw at kulay', pathOf('ai'), '#ffc53d'], ['cut', 'Alisin ang likod', 'Tao lang ang matitira', pathOf('cut'), '#4cc3ff'], ['id', 'ID picture', 'Puting likod, 2 × 2 in', 'M4 5h16v14H4zM9 9.500a2 2 0 1 0 .01 0M6 16c.4-2 1.500-3 3-3s2.600 1 3 3M15 10h3M15 14h3', '#6ddba6'],
  ['thumb', 'YouTube thumbnail', '1280 × 720 at may text', 'M3 6h18v12H3zM10 9.500v5l4.500-2.500z', '#ff6b78'], ['text', 'Lagyan ng text', '12 istilo ng sulat', pathOf('text'), '#c79bff'], ['grid', 'Collage', 'Ilang larawan sa isa', pathOf('grid'), '#ff9a5c'],
];
const DEMOS = [['HDR', { shade: 45, shine: -45, sharp: 40, vivid: 60, contrast: 108 }], ['Golden hour', { look: 'golden', warm: 25, vivid: 30 }], ['Itim at puti', { look: 'noir' }], ['Gabi', { look: 'night' }]];
// paint(clip): the picture of the first page with those settings, drawn by the editor itself.
export function createStart(choose, load) {
  $('starts').append(...STARTS.map(([id, name, about, path, tone]) => { const b = make('button', { type: 'button', id: `start-${id}` }); b.style.setProperty('--tone', tone); b.innerHTML = icon(path); b.append(make('span', {}, make('strong', { textContent: name }), make('small', { textContent: about }))); b.addEventListener('click', () => choose(id)); return b; }));
  const range = $('demoAt'); const box = $('demo'); const set = () => box.style.setProperty('--at', `${range.value}%`); range.addEventListener('input', set); set();
  load().then((paint) => {
    const after = $('demoAfter'); const show = (clip, b) => { const from = paint(clip); Object.assign(after, { width: from.width, height: from.height }); after.getContext('2d').drawImage(from, 0, 0); for (const o of $('demoLooks').children) o.setAttribute('aria-pressed', String(o === b)); };
    $('demoLooks').append(...DEMOS.map(([name, clip]) => { const b = make('button', { type: 'button', textContent: name }); b.addEventListener('click', () => show(clip, b)); return b; })); show(DEMOS[0][1], $('demoLooks').firstChild); box.classList.add('ready');
  }).catch((error) => { console.warn('demo', error); });
}
