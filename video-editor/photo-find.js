// One search over everything the photo editor can do: the tabs, the 120, the filters, the effects, the styles of words and the sizes. What only changes the look is put on the picture at once.
import { BORDERS } from './borders.js';
import { EXTRA } from './effects.js';
import { LAB, LAB_GROUPS, labStep } from './photo-lab.js';
import { FAST, LOOKS, OLDER, SHAPE_SIZES, SLIDERS, TABS, WORDSTYLES } from './photo-panels.js';
import { TOOLS } from './photo-tools.js';

const make = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
export const plain = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ');
const tabName = (id) => TABS.find(([tab]) => tab === id)[1];
// Everything there is: { name, where, tab, put(doc) | press }. put gives what changes in the document.
export const INDEX = [
  ...TABS.map(([tab, name]) => ({ name, where: 'Tab', tab, rank: 2 })),
  ...LAB.map((l) => ({ name: l.name, where: `120 gamit, ${LAB_GROUPS.find(([id]) => id === l.group)[1]}`, tab: 'lab', put: (d) => (d.lab.some((s) => s.id === l.id) ? null : d.lab.length >= 8 ? 'Walo ang pinakamarami. Mag-alis muna ng isa.' : { lab: [...d.lab, labStep(l.id)] }) })), ...TOOLS.map((t) => ({ name: t.name, where: `120 gamit, ${t.about}`, tab: 'lab', look: t.name })),
  ...LOOKS.filter(([id]) => id !== 'none').map(([id, name]) => ({ name, where: 'Filter', tab: 'filter', put: (d) => ({ clip: { ...d.clip, look: id, lookPower: 100 } }) })), ...[...OLDER, ...EXTRA].map(([id, name]) => ({ name, where: 'Epekto', tab: 'fx', put: () => ({ fx: id }) })), ...BORDERS.map(([id, name]) => ({ name, where: 'Border', tab: 'fx', put: () => ({ edging: id }) })),
  ...FAST.map(([name, more]) => ({ name, where: 'Ilaw at kulay, isang pindot', tab: 'adjust', put: (d) => ({ clip: { ...d.clip, ...more } }) })), ...SLIDERS.map((name) => ({ name, where: 'Ilaw at kulay', tab: 'adjust' })), ...WORDSTYLES.map(([name]) => ({ name, where: 'Istilo ng text', tab: 'text', press: name })), ...SHAPE_SIZES.map(([name]) => ({ name, where: 'Laki', tab: 'size', press: name })),
];
export function search(wish) {
  const all = plain(wish).trim().split(/\s+/).filter(Boolean); if (!all.length) return INDEX.filter((x) => x.rank); const text = (x) => ` ${plain(`${x.name} ${window.siteText ? window.siteText(x.name) : ''} ${x.where}`)}`; const starts = INDEX.filter((x) => all.every((w) => text(x).includes(` ${w}`))); const some = starts.length ? starts : INDEX.filter((x) => all.every((w) => text(x).includes(w)));
  const score = (x) => (x.rank || 0) + all.reduce((n, w) => { const name = ` ${plain(x.name).trim()} `; return n + (name === ` ${w} ` ? 6 : name.startsWith(` ${w}`) ? 4 : name.includes(` ${w}`) ? 2 : 0); }, 0); return [...some].sort((a, b) => score(b) - score(a)).slice(0, 40);
}
export function createFind({ app, go }) {
  const box = make('dialog', { id: 'photoFind' }); box.setAttribute('aria-label', 'Hanapin ang gamit'); const field = make('input', { type: 'search', placeholder: 'Hal. ulan, portrait, neon, YouTube', autocomplete: 'off' }); field.setAttribute('aria-label', 'Hanapin ang gamit'); const list = make('ul'); const shut = make('button', { type: 'button', className: 'find-shut', textContent: 'Isara' }); shut.addEventListener('click', () => box.close()); box.append(make('h2', { textContent: 'Ano ang hinahanap mo?' }), field, list, shut); document.body.append(box);
  function use(x) {
    box.close(); go(x.tab); if (x.put) { const next = x.put(app.doc); if (typeof next === 'string') { app.say(next, true); return; } if (next) app.put(next); app.say(`Inilagay ang ${x.name}. Puwede itong i-undo.`); }
    if (x.look) { const s = document.querySelector('#panel input[type=search]'); if (s) { s.value = x.look; s.dispatchEvent(new Event('input')); } } const name = x.press; if (!name) return; requestAnimationFrame(() => { const b = [...document.querySelectorAll('#panel button')].find((y) => (window.asWritten?.(y) ?? y.textContent).trim().startsWith(name)); if (!b) return; b.scrollIntoView({ block: 'center' }); b.classList.add('found-here'); setTimeout(() => b.classList.remove('found-here'), 2400); b.focus({ preventScroll: true }); });
  }
  const draw = () => { const hits = search(field.value); list.replaceChildren(...hits.map((x) => { const b = make('button', { type: 'button' }, make('strong', { textContent: x.name }), make('small', { textContent: x.where })); b.addEventListener('click', () => use(x)); return make('li', {}, b); })); if (!hits.length) list.append(make('li', { className: 'none', textContent: 'Walang tumugma. Subukan ang ibang salita, o ipagawa ito sa 5 AI.' })); };
  const open = () => { if (!app.doc || document.querySelector('dialog[open]')) return; field.value = ''; draw(); box.showModal(); field.focus(); };
  field.addEventListener('input', draw); box.addEventListener('keydown', (e) => { e.stopPropagation(); const all = [...list.querySelectorAll('button')]; if (e.key === 'Enter' && e.target === field) { e.preventDefault(); all[0]?.click(); } const by = { ArrowDown: 1, ArrowUp: -1 }[e.key]; if (by) { e.preventDefault(); const next = all[all.indexOf(document.activeElement) + by]; if (next) next.focus(); else if (by < 0) field.focus(); } });
  addEventListener('keydown', (e) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k' && app.doc) { e.preventDefault(); open(); } }); document.getElementById('photoSearch').addEventListener('click', open);
}
