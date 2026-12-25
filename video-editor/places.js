// The map on the Security page: where the site was opened and where a password was wrong.
import { askBox } from './publish.js';
import { blockButton, defense, isClaude, showDefense } from './defense.js';
import { PHILIPPINES, WORLD } from './worldmap.js';

const $ = (id) => document.getElementById(id);
const make = (tag, text = '', className = '') => Object.assign(document.createElement(tag), { textContent: text, className });
const draw = (tag, values, ...inside) => { const el = document.createElementNS('http://www.w3.org/2000/svg', tag); for (const [k, v] of Object.entries(values)) el.setAttribute(k, v); el.append(...inside); return el; };
const tell = (text = '', bad = false) => { $('placeNote').textContent = text; $('placeNote').classList.toggle('bad', bad); };
const when = (time) => new Date(time).toLocaleString('fil-PH', { dateStyle: 'medium', timeStyle: 'short' });
const KINDS = { wrong: 'Maling password', open: 'Nagbukas ng site', in: 'Nakapasok, bagong device' };
const PAGES = { home: 'Home', chat: 'AI chat', live: 'Live editor', photo: 'Photo editor', office: 'Mga bot', nodes: 'Nodes', box: '24/7', inbox: 'Inbox', security: 'Security', profile: 'Profile', settings: 'Settings', setup: 'Setup', projects: 'Mga project' };
const VIEWS = { ph: [122.4, -12.2, 20], world: [10, -20, 300] }; // middle x, middle y, width in degrees
let state = { seen: [], tell: true, here: null };
let kind = '';
let picked = null;
let view = [...VIEWS.ph];

/* ---------- the map ---------- */

const map = $('map');
map.append(
  draw('path', { d: WORLD, transform: 'scale(.1)', class: 'land' }),
  draw('path', { d: PHILIPPINES, transform: 'scale(.01)', class: 'home-land' }),
  draw('g', { id: 'dots' }),
);
const nation = new Intl.DisplayNames(['fil'], { type: 'region' });
const country = (code) => { try { return code ? nation.of(code) : ''; } catch { return code; } };
const placeName = (e) => [e.city, country(e.country)].filter(Boolean).join(', ') || 'Hindi matukoy ang lugar';
const spotOf = (e) => e.gps || (Number.isFinite(e.lat) && Number.isFinite(e.lon) ? e : null);
const shown = () => state.seen.filter((e) => !kind || e.kind === kind);
function look() {
  const { width, height } = map.getBoundingClientRect();
  const w = view[2];
  const h = (w * (height || 1)) / (width || 1);
  view[0] = Math.max(-180, Math.min(180, view[0]));
  view[1] = Math.max(-80, Math.min(60, view[1]));
  map.setAttribute('viewBox', `${view[0] - w / 2} ${view[1] - h / 2} ${w} ${h}`);
  const one = w / (width || 1); // a pixel in degrees, so that the dots keep their size
  const groups = new Map(); // several visits from one city are one dot
  for (const e of shown()) {
    const spot = spotOf(e);
    if (!spot) continue;
    const key = `${Math.round(spot.lon / one / 14)}|${Math.round(spot.lat / one / 14)}`;
    groups.set(key, [...(groups.get(key) || []), e]);
  }
  const rank = (e) => (e.gps ? 3 : { wrong: 2, in: 1, open: 0 }[e.kind]);
  const named = [];
  const drawn = [...groups.values()].sort((a, b) => b.includes(picked) - a.includes(picked)).map((list) => {
    const top = [...list].sort((a, b) => rank(b) - rank(a))[0];
    const { lon, lat } = spotOf(top);
    const on = list.includes(picked);
    const dot = draw('g', { class: `dot ${top.gps ? 'gps' : top.kind}${on ? ' on' : ''}`, transform: `translate(${lon} ${-lat}) scale(${one})`, tabindex: 0, role: 'button', 'aria-label': `${placeName(top)}, ${list.length} talaan` },
      draw('circle', { r: 22, class: 'touch' }), draw('circle', { r: on ? 17 : 13, class: 'ring' }), draw('circle', { r: 6 }));
    // Names that would lie on top of each other are left out; the list has them all.
    if (on || !named.some(([x, y]) => Math.abs(x - lon) / one < 90 && Math.abs(y - lat) / one < 24)) {
      named.push([lon, lat]);
      const label = draw('text', { y: -20 });
      label.textContent = `${top.city || country(top.country)}${list.length > 1 ? ` (${list.length})` : ''}`;
      dot.append(label);
    }
    const open = () => choose(top, true);
    dot.addEventListener('click', () => { if (!moved) open(); });
    dot.addEventListener('keydown', (event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); open(); } });
    return dot;
  });
  $('dots').replaceChildren(...drawn.reverse());
}
function fit() { // everything that is on the list
  const spots = shown().map(spotOf).filter(Boolean);
  if (!spots.length || spots.every((s) => s.lat > 4 && s.lat < 21 && s.lon > 116 && s.lon < 127)) { view = [...VIEWS.ph]; return look(); }
  const [xs, ys] = [spots.map((s) => s.lon), spots.map((s) => -s.lat)];
  const middle = (list) => (Math.min(...list) + Math.max(...list)) / 2;
  const { width, height } = map.getBoundingClientRect();
  view = [middle(xs), middle(ys), Math.max(14, Math.min(360, 1.3 * Math.max(Math.max(...xs) - Math.min(...xs), ((Math.max(...ys) - Math.min(...ys)) * width) / (height || 1))))];
  return look();
}
const zoom = (by) => { view[2] = Math.max(0.6, Math.min(360, view[2] * by)); look(); };
$('mapZoom').addEventListener('click', (event) => {
  const to = event.target.dataset.view;
  if (VIEWS[to]) { view = [...VIEWS[to]]; look(); } else if (to) zoom(to === 'in' ? 0.55 : 1.8);
});
const fingers = new Map();
let moved = false;
map.addEventListener('pointerdown', (event) => { if (!fingers.size) moved = false; fingers.set(event.pointerId, [event.clientX, event.clientY]); });
map.addEventListener('pointermove', (event) => {
  const from = fingers.get(event.pointerId);
  if (!from) return;
  const now = [event.clientX, event.clientY];
  if (!moved && Math.hypot(now[0] - from[0], now[1] - from[1]) < 5) return;
  if (!moved) { moved = true; map.setPointerCapture(event.pointerId); }
  const one = view[2] / map.getBoundingClientRect().width;
  const [other] = [...fingers].filter(([id]) => id !== event.pointerId).map(([, at]) => at);
  if (other) view[2] = Math.max(0.6, Math.min(360, (view[2] * Math.hypot(from[0] - other[0], from[1] - other[1])) / Math.max(1, Math.hypot(now[0] - other[0], now[1] - other[1]))));
  const share = other ? 2 : 1;
  view[0] -= ((now[0] - from[0]) * one) / share;
  view[1] -= ((now[1] - from[1]) * one) / share;
  fingers.set(event.pointerId, now);
  look();
});
for (const end of ['pointerup', 'pointercancel']) map.addEventListener(end, (event) => fingers.delete(event.pointerId));
new ResizeObserver(look).observe(map);

/* ---------- the list ---------- */

function choose(e, far) {
  picked = e;
  const spot = spotOf(e);
  if (spot && !far) view = [spot.lon, -spot.lat, Math.min(view[2], e.gps ? 1.5 : 6)];
  showList();
  look();
  if (far) $('placeList').querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
}
function showList() {
  const list = shown();
  $('placeList').replaceChildren(...(list.length ? list.map((e) => {
    const li = make('li', '', e.gps ? 'gps' : e.kind);
    if (e === picked) li.setAttribute('aria-current', 'true');
    const spot = spotOf(e);
    const words = make('button');
    words.type = 'button';
    words.append(make('b', KINDS[e.kind] || e.kind), make('strong', placeName(e)), ...(isClaude(e.ip) ? [make('small', 'Si Claude ito: ang gumagawa ng 24/7 at ng connector mo')] : []), make('small', `${e.who}${e.kind === 'open' && PAGES[e.page] ? `, sa ${PAGES[e.page]}` : ''}`), make('small', `${when(e.at)}${e.n > 1 ? `, ${e.n} beses` : ''}`));
    words.addEventListener('click', () => choose(e));
    li.append(words);
    if (defense.blocked(e.ip)) words.append(make('small', 'Naka-block', 'is-blocked')); const block = e.ip && blockButton(e, { done: showList, tell }); if (block) { const acts = make('div', '', 'more'); acts.append(block); li.append(acts); }
    if (e === picked) {
      const more = make('div', '', 'more');
      if (e.ip) more.append(make('small', `IP address: ${e.ip}${e.ip === state.here?.ip ? ' (kapareho ng gamit mo ngayon)' : ''}`));
      if (e.gps) more.append(make('small', `GPS: nasa loob ng ${e.gps.within > 999 ? `${(e.gps.within / 1000).toFixed(1)} km` : `${e.gps.within} metro`}, ${when(e.gps.at)}`));
      if (spot) more.append(Object.assign(make('a', 'Buksan sa Google Maps', 'button'), { href: `https://www.google.com/maps/search/?api=1&query=${spot.lat},${spot.lon}`, target: '_blank', rel: 'noopener noreferrer' }));
      li.append(more);
    }
    return li;
  }) : [make('li', kind ? 'Walang ganito sa huling 30 araw.' : 'Wala pang naitala. Lalabas dito ang susunod na magbubukas ng site mula sa ibang device.')]));
}
function render() {
  const wrong = state.seen.filter((e) => e.kind === 'wrong');
  const cities = new Set(state.seen.map(placeName)).size;
  $('placesSay').textContent = state.seen.length ? `${state.seen.length} talaan mula sa ${cities} lugar sa huling 30 araw. ${wrong.length ? `${wrong.length} ang may maling password.` : 'Walang nagkamali ng password.'}` : 'Kung saan binuksan ang site at kung saan may nagkamali ng password.';
  $('placeTell').checked = state.tell;
  $('placeTell').disabled = false;
  $('placeClear').hidden = !state.seen.length;
  showList();
  fit();
}
export async function showPlaces() { [state] = await Promise.all([askBox({ action: 'placeState' }), showDefense(() => showList())]); picked = null; render(); }
$('placeKinds').addEventListener('click', (event) => {
  if (event.target.dataset.kind === undefined) return;
  kind = event.target.dataset.kind;
  for (const b of $('placeKinds').children) b.setAttribute('aria-pressed', b === event.target);
  showList();
  fit();
});
const press = (id, work) => $(id).addEventListener(id === 'placeTell' ? 'change' : 'click', async (event) => {
  const button = event.currentTarget;
  tell();
  button.disabled = true;
  try { await work(button); } catch (error) { tell(error.message, true); if (button.type === 'checkbox') button.checked = state.tell; }
  button.disabled = false;
});
press('placeNow', async () => { tell('Tinitingnan…'); await showPlaces(); tell(`Huling tingin: ${new Date().toLocaleTimeString('fil-PH', { timeStyle: 'short' })}`); });
press('placeTell', async (box) => { state = await askBox({ action: 'placeTell', on: box.checked }); tell(state.tell ? 'Aabisuhan ang mga phone na may alarma.' : 'Hindi na mag-aabiso. Itatala pa rin ang mga nagbukas.'); });
press('placeClear', async () => { if (!confirm('Buburahin ang lahat ng lokasyon sa listahan. Ituloy?')) return; state = await askBox({ action: 'placeClear' }); render(); });
