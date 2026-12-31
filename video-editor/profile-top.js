// The head of the Profile page, the same for the owner and for everybody else: cover, picture, facts, the tabs, and how well the account is protected.
import { face } from './avatar.js';

const $ = (id) => document.getElementById(id);
const make = (tag, className = '', text = '') => Object.assign(document.createElement(tag), { className, textContent: text });
export const COVERS = [['f6', 'Palaruan'], ['f5', 'Studio'], ['f4', 'Control room'], ['f3', 'Laboratoryo'], ['f2b', 'Aklatan'], ['f1b', 'Lobby'], ['park', 'Mga court']];
const FACES = ['admin', 'manager', 'editor', 'night', 'music', 'research', 'broll', 'security'];
const coverOf = (id) => (COVERS.some(([c]) => c === id) ? id : 'f6');
let look = async () => {}; let now = {};
const tell = (text = '', bad = false) => { $('cardNote').textContent = text; $('cardNote').classList.toggle('bad', bad); };

// A square from the middle, small enough to keep.
export async function smallPhoto(file) {
  const picture = await createImageBitmap(file).catch(() => { throw new Error('Hindi mabuksan ang larawang iyan. Pumili ng JPG o PNG.'); }); const side = Math.min(picture.width, picture.height);
  for (const [size, quality] of [[256, 0.85], [224, 0.75], [176, 0.7], [128, 0.6]]) {
    const canvas = Object.assign(document.createElement('canvas'), { width: size, height: size }); const c = canvas.getContext('2d'); c.fillStyle = '#ffd968'; c.fillRect(0, 0, size, size); c.drawImage(picture, (picture.width - side) / 2, (picture.height - side) / 2, side, side, 0, 0, size, size);
    const data = canvas.toDataURL('image/jpeg', quality); if (data.length <= 27e3) return data;
  } throw new Error('Masyadong mabigat ang larawan. Pumili ng iba.');
}

/* ---------- picture and cover ---------- */

const box = $('lookDialog'); const said = $('lookNote');
async function save(b, get) {
  for (const x of box.querySelectorAll('button')) x.disabled = true; said.classList.remove('bad'); said.textContent = 'Sandali…';
  try { await look(await get()); said.textContent = 'Na-save.'; } catch (error) { said.classList.add('bad'); said.textContent = error.message; }
  for (const x of box.querySelectorAll('button')) x.disabled = false; marks(); b?.focus({ preventScroll: true });
}
function marks() { for (const b of $('covers').children) b.setAttribute('aria-pressed', String(b.value === coverOf(now.cover))); $('lookOff').hidden = !now.photo; for (const b of $('faces').children) b.setAttribute('aria-pressed', String(Boolean(now.robots) && !now.photo && b.value === now.face)); }
$('faces').append(...FACES.map((id, i) => { const b = Object.assign(make('button'), { type: 'button', value: id }); b.setAttribute('aria-label', `Robot ${i + 1}`); b.append(Object.assign(make('img'), { src: `art/hq-${id}.webp`, alt: '', loading: 'lazy' })); b.addEventListener('click', () => save(b, async () => (now.robots ? { face: id, photo: '' } : { photo: await smallPhoto(await (await fetch(`art/hq-${id}.webp`)).blob()) }))); return b; }));
$('covers').append(...COVERS.map(([id, name]) => { const b = Object.assign(make('button', `cover-${id}`), { type: 'button', value: id }); b.append(make('span', '', name)); b.addEventListener('click', () => save(b, async () => ({ cover: id }))); return b; }));
$('lookPick').addEventListener('click', () => $('photoFile').click());
$('photoFile').addEventListener('change', () => { const [file] = $('photoFile').files; $('photoFile').value = ''; if (file) save($('lookPick'), async () => ({ photo: await smallPhoto(file) })); });
$('lookOff').addEventListener('click', () => save($('lookPick'), async () => ({ photo: '' })));
for (const id of ['facePick', 'coverPick']) $(id).addEventListener('click', () => { said.textContent = ''; marks(); box.showModal(); $(id === 'coverPick' ? 'covers' : 'lookPick').scrollIntoView({ block: 'nearest' }); });

/* ---------- tabs ---------- */

let open = '';
export function openTab(id) {
  const all = [...$('meTabs').children]; const b = all.find((x) => x.value === id) || all[0]; if (!b) return; open = b.value; sessionStorage.setItem('me-tab', open);
  for (const x of all) { if (x === b) x.setAttribute('aria-current', 'true'); else x.removeAttribute('aria-current'); } b.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  for (const p of document.querySelectorAll('[data-tab]')) p.classList.toggle('off', p.dataset.tab !== open);
}
// tabs: [[id, name, number of things that wait]]
function tabs(list) {
  $('meTabs').replaceChildren(...list.map(([id, name, waits]) => { const b = Object.assign(make('button', '', name), { type: 'button', value: id }); if (waits) { const n = make('b', '', String(waits)); n.setAttribute('aria-label', `${waits} naghihintay`); b.append(n); } b.addEventListener('click', () => openTab(id)); return b; }));
  openTab(open || sessionStorage.getItem('me-tab'));
}

/* ---------- how well it is protected ---------- */

// steps: [{ name, done, why, go }]; go: a tab of this page, or the address of another one.
function strength(steps) {
  const done = steps.filter((s) => s.done).length; const part = done / steps.length; const ring = make('div', '', ''); ring.className = `strong-ring ${part === 1 ? 'full' : part >= 0.5 ? 'some' : 'few'}`;
  ring.innerHTML = `<svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="52"/><circle cx="60" cy="60" r="52" pathLength="100" stroke-dasharray="${Math.round(part * 100)} 200"/></svg>`; ring.append(make('b', '', `${done}/${steps.length}`));
  const words = make('div', 'strong-say'); words.append(make('h2', '', 'Lakas ng account'), make('p', '', part === 1 ? 'Kumpleto na. Mahirap itong mapasok ng iba.' : 'Gawin ang mga kulang para mas mahirap mapasok ng iba.'));
  const list = make('ul', 'strong-list'); list.append(...steps.map((s) => { const li = make('li', s.done ? 'done' : ''); const text = make('span'); text.append(make('strong', '', s.name), make('small', '', s.done ? 'Ayos na' : s.why)); li.append(make('i'), text);
    if (!s.done) { const outside = s.go.includes('.html'); const b = Object.assign(make(outside ? 'a' : 'button', outside ? 'button' : '', 'Ayusin'), outside ? { href: s.go } : { type: 'button' }); b.setAttribute('aria-label', `Ayusin: ${s.name}`); if (!outside) b.addEventListener('click', () => { openTab(s.go); $('meTabs').scrollIntoView({ block: 'start' }); }); li.append(b); } return li; }));
  $('strength').replaceChildren(ring, words, list);
}
// card: { name, about, photo, face, cover, robots: whether a robot can be the picture by itself, chip, facts, tabs, steps, links }; change(what): saves the look.
export function showTop(card, change) {
  now = card; look = change; document.querySelector('.profile .field').hidden = true; $('top').hidden = false; $('cover').className = `cover cover-${coverOf(card.cover)}`;
  $('cardFace').replaceChildren(face(card)); $('cardName').textContent = card.name; $('cardChip').textContent = card.chip; $('cardAbout').textContent = card.about || 'Wala pang sinasabi tungkol sa sarili.'; $('cardAbout').classList.toggle('empty', !card.about);
  $('cardFacts').replaceChildren(...card.facts.map(([k, v, own]) => { const d = make('div'); const dd = make('dd', '', String(v)); if (own) dd.translate = false; d.append(make('dt', '', k), dd); return d; }));
  $('quickGo').replaceChildren(...card.links.map(([href, name, about, robot]) => { const a = Object.assign(make('a'), { href }); const w = make('span'); w.append(make('strong', '', name), make('small', '', about)); a.append(Object.assign(make('img'), { src: `art/hq-${robot}.webp`, alt: '', loading: 'lazy' }), w); return a; }));
  strength(card.steps); tabs(card.tabs); marks();
}
export function hideTop() { $('top').hidden = true; document.querySelector('.profile .field').hidden = false; open = ''; }
export { tell as tellTop };
