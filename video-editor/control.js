// The Control page, for the owner only: who has an account, on which devices and in which city it is used, and who tried to get in. The server refuses everybody else.
import { role } from './owner.js';
import { askBox } from './publish.js';
import { createGlobe, TONES } from './globe.js';

const $ = (id) => document.getElementById(id);
const make = (tag, text = '', className = '') => Object.assign(document.createElement(tag), { textContent: text, className });
const tell = (text = '', bad = false) => { $('controlNote').textContent = text; $('controlNote').classList.toggle('bad', bad); };
const when = (t) => new Date(t).toLocaleString('fil-PH', { dateStyle: 'medium', timeStyle: 'short' });
const nation = new Intl.DisplayNames(['fil'], { type: 'region' });
const country = (code) => { try { return code ? nation.of(code) : ''; } catch { return code; } };
const cityOf = (d) => [d.city, country(d.country)].filter(Boolean).join(', ') || 'Hindi matukoy ang lugar';
const deviceOf = (d) => [d.model, d.who].filter(Boolean).join(', ');
const spotOf = (d) => d.gps || (Number.isFinite(d.lat) && Number.isFinite(d.lon) ? d : null);
const STATE = { wait: 'Naghihintay', in: 'Pinayagan', stop: 'Pinahinto' };
const SEEN = { open: 'Bumisita', wrong: 'Maling password', in: 'Bagong device na nakapasok' };
let data = { people: [], seen: [], here: null, events: [] }; let filter = ''; let who = ''; let globe = null;

/* ---------- the map ---------- */

const RANK = { gps: 4, wrong: 3, user: 2, in: 1, open: 0 };
function placesNow() { // several devices in one city are one pin
  const all = [...data.people.flatMap((p) => p.devices.map((d) => ({ ...d, name: p.name, id: p.id, tone: d.gps ? 'gps' : 'user', what: `${p.name}, ${deviceOf(d)}` }))), ...data.seen.map((d) => ({ ...d, tone: d.kind, what: `${SEEN[d.kind] || d.kind}: ${deviceOf(d)}` }))]
    .filter((d) => spotOf(d) && (!filter || (filter === 'user' ? d.id : d.kind === filter)) && (!who || d.id === who));
  const pins = new Map();
  for (const d of all) { const s = spotOf(d); const key = `${s.lat.toFixed(d.gps ? 3 : 1)}|${s.lon.toFixed(d.gps ? 3 : 1)}`; const pin = pins.get(key) || { lat: s.lat, lon: s.lon, list: [], tone: d.tone }; pin.list.push(d); if (RANK[d.tone] > RANK[pin.tone]) pin.tone = d.tone; pins.set(key, pin); }
  return [...pins.values()].map((p) => { const names = [...new Set(p.list.filter((d) => d.name).map((d) => d.name))]; const city = p.list[0].city || country(p.list[0].country) || 'Hindi matukoy'; return { ...p, n: p.list.length, title: names.length === 1 ? `${names[0]}, ${city}` : names.length ? `${names.length} user, ${city}` : `${city}${p.list.length > 1 ? ` (${p.list.length})` : ''}` }; });
}
const mapsLink = (s) => Object.assign(make('a', 'Buksan sa Google Maps', 'button'), { href: `https://www.google.com/maps/search/?api=1&query=${s.lat},${s.lon}`, target: '_blank', rel: 'noopener noreferrer' });
function choose(pin) {
  $('spot').hidden = false;
  $('spotTitle').textContent = cityOf(pin.list[0]);
  $('spotList').replaceChildren(...pin.list.slice(0, 12).map((d) => { const li = make('li'); li.style.setProperty('--tone', TONES[d.tone]); li.append(make('strong', d.what), make('small', `${when(d.at)}${d.n > 1 ? `, ${d.n} beses` : ''}${d.ip ? `, IP ${d.ip}` : ''}`), ...(d.gps ? [make('small', `GPS: nasa loob ng ${d.gps.within > 999 ? `${(d.gps.within / 1000).toFixed(1)} km` : `${d.gps.within} metro`}`)] : [])); return li; }));
  $('spotLink').replaceChildren(mapsLink(pin));
}
$('spotClose').addEventListener('click', () => { $('spot').hidden = true; });
function drawMap() {
  const places = placesNow(); $('spot').hidden = true; globe?.set(places);
  $('mapSay').textContent = places.length ? `${places.length} lugar${who ? ` ni ${data.people.find((p) => p.id === who)?.name}` : ''}. Pindutin ang pangalan sa mapa para sa detalye.` : 'Wala pang lugar na maipapakita. Lalabas dito ang mga user at bisita mula sa ibang device.';
}
for (const b of $('mapFilter').children) b.addEventListener('click', () => { filter = b.dataset.kind; who = ''; for (const o of $('mapFilter').children) o.setAttribute('aria-pressed', o === b); drawMap(); });
$('mapViews').addEventListener('click', (e) => { const to = e.target.dataset.view; if (!to || !globe) return; if (to === 'in' || to === 'out') { globe.near(to === 'in' ? 0.75 : 1.33); return; } globe.view(to); for (const b of $('mapViews').querySelectorAll('[aria-pressed]')) b.setAttribute('aria-pressed', b.dataset.view === to); $('spot').hidden = true; });
const pressView = (to) => $('mapViews').querySelector(`[data-view=${to}]`).click();

/* ---------- the people ---------- */

const ASK = {
  out: (p) => (p.state === 'wait' ? '' : `Burahin ang account ni ${p.name} at ang lahat ng tala tungkol dito? Hindi na ito maibabalik.`),
  stop: (p) => `Pahintuin ang account ni ${p.name}? Masa-sign out ito agad.`, end: (p) => `I-sign out si ${p.name} sa lahat ng device?`, unface: (p) => `Alisin ang Face lock ni ${p.name}? Password na lang ulit ang kailangan. Siguraduhing siya talaga ang humihingi.`,
};
const DONE = { in: 'Puwede nang pumasok si', out: 'Nabura ang account ni', stop: 'Pinahinto si', end: 'Na-sign out si', unface: 'Inalis ang Face lock ni' };
function card(p) {
  const li = make('li', '', `user ${p.state}`); const head = make('div', '', 'user-head'); const last = p.devices[0];
  const words = make('div'); words.append(make('strong', p.name), make('small', `${p.id}, mula ${new Date(p.at).toLocaleDateString('fil-PH', { dateStyle: 'medium' })}`));
  head.append(make('span', p.name.trim()[0].toUpperCase(), 'user-mark'), words, make('span', STATE[p.state], `chip ${p.state}`)); li.append(head);
  const facts = make('dl'); const fact = (k, v) => { const d = make('div'); d.append(make('dt', k), make('dd', v)); facts.append(d); };
  fact('Device', last ? last.model || last.who : 'Wala pang tala'); fact('Lokasyon', last ? `${cityOf(last)}${last.gps ? ' (may GPS)' : ''}` : 'Wala pang tala'); fact('Face lock', p.face ? 'Naka-on, kailangan lagi' : p.keys.length ? `${p.keys.length} device` : 'Wala'); fact('Huling pasok', last ? when(last.at) : 'Wala pa'); li.append(facts);
  if (p.devices.length) {
    const more = make('details'); more.append(make('summary', `${p.devices.length} device sa huling 30 araw`)); const list = make('ul');
    list.append(...p.devices.map((d) => { const row = make('li'); row.append(make('strong', d.model || d.who), make('small', `${d.who}. ${cityOf(d)}. IP ${d.ip || 'hindi alam'}`), make('small', `Una: ${when(d.first)}. Huli: ${when(d.at)}. ${d.n} beses.`)); if (d.gps) row.append(make('small', `GPS mula ${when(d.gps.at)}, nasa loob ng ${d.gps.within} metro. Pinayagan ito ng user.`), mapsLink(d.gps)); return row; }));
    more.append(list); li.append(more);
  }
  const acts = make('div', '', 'actions'); const act = (text, how, main) => {
    const b = Object.assign(make('button', text, main ? 'primary' : ''), { type: 'button' }); b.setAttribute('aria-label', `${text}: ${p.name}`);
    b.addEventListener('click', async () => { const sure = ASK[how]?.(p); if (sure && !confirm(sure)) return; b.disabled = true; tell(); try { data.people = (await askBox({ action: 'peopleSet', id: p.id, how })).people; render(); tell(`${DONE[how]} ${p.name}.`); } catch (error) { tell(error.message, true); b.disabled = false; } }); return b;
  };
  if (p.devices.some(spotOf)) { const b = Object.assign(make('button', 'Tingnan sa mapa'), { type: 'button' }); b.setAttribute('aria-label', `Tingnan sa mapa: ${p.name}`); b.addEventListener('click', () => { who = p.id; drawMap(); $('globe').scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); const pin = placesNow()[0]; if (pin) { globe?.focus(pin); choose(pin); } }); acts.append(b); }
  if (p.state === 'wait') acts.prepend(act('Payagan', 'in', true)); if (p.state === 'wait') acts.append(act('Tanggihan', 'out'));
  if (p.state === 'in') acts.append(act('Pahintuin', 'stop'), act('I-sign out', 'end'), ...(p.keys.length ? [act('Alisin ang Face lock', 'unface')] : []), act('Burahin', 'out'));
  if (p.state === 'stop') acts.append(act('Pabalikin', 'in', true), act('Burahin', 'out'));
  li.append(acts); return li;
}
function render() {
  const { people, seen, events } = data; const wait = people.filter((p) => p.state === 'wait').length; const wish = $('userFind').value.trim().toLowerCase();
  const count = { statUsers: people.filter((p) => p.state === 'in').length, statWait: wait, statDevices: people.reduce((n, p) => n + p.devices.length, 0), statWrong: seen.filter((e) => e.kind === 'wrong').reduce((n, e) => n + e.n, 0) };
  for (const [id, n] of Object.entries(count)) $(id).textContent = n;
  $('statWait').parentElement.classList.toggle('hot', wait > 0);
  const list = people.filter((p) => !wish || `${p.name} ${p.id} ${p.devices.map((d) => `${d.city} ${d.model} ${d.who}`).join(' ')}`.toLowerCase().includes(wish)).sort((a, b) => (b.state === 'wait') - (a.state === 'wait') || (b.devices[0]?.at || b.at) - (a.devices[0]?.at || a.at));
  $('userList').replaceChildren(...(list.length ? list.map(card) : [make('li', people.length ? 'Walang tumugma.' : 'Wala pang account. Ibigay ang link ng site sa mga gusto mong papasukin; makikita nila sa Home ang “Gumawa ng account”.', 'none')]));
  $('controlEvents').replaceChildren(...(events.length ? events.slice(0, 14).map((e) => { const li = make('li', '', e.level); li.append(make('strong', e.text), make('small', `${when(e.at)}${e.n > 1 ? `, ${e.n} beses` : ''}`)); return li; }) : [make('li', 'Tahimik pa. Wala pang naitala.')]));
  drawMap();
}
$('userFind').addEventListener('input', render);
async function load() {
  data = await askBox({ action: 'control' }); $('locked').hidden = true; $('ownerInside').hidden = false;
  if (!globe) try { globe = createGlobe($('globe'), choose); } catch (error) { console.warn(error); $('globe').classList.add('flat'); $('mapSay').textContent = 'Walang 3D ang browser na ito. Nasa Security ang patag na mapa.'; }
  render(); const spots = placesNow(); if (spots.length && spots.every((s) => s.lat > 4 && s.lat < 21.5 && s.lon > 116 && s.lon < 127.5)) pressView('ph');
}
$('controlFresh').addEventListener('click', async (e) => { const b = e.currentTarget; b.disabled = true; tell('Tinitingnan…'); try { await load(); tell(`Huling tingin: ${new Date().toLocaleTimeString('fil-PH', { timeStyle: 'short' })}`); } catch (error) { tell(error.message, true); } b.disabled = false; });

// Only the owner, or somebody with the password of the editor as long as the owner has no sign-in of their own.
const PASSWORD = 'editor-password';
const lock = (text) => { $('ownerInside').hidden = true; $('locked').hidden = false; $('lockedSay').textContent = text; };
const state = await role(true).catch(() => null);
if (state?.person) lock('Ang page na ito ay para lang sa may-ari ng site.');
else if (state && !state.inside && !sessionStorage.getItem(PASSWORD)) lock('Mag-sign in bilang may-ari para makita ang mga user, device at lokasyon.');
else await load().catch((error) => lock(error.message));
$('lockedGo').addEventListener('click', () => sessionStorage.setItem('owner-next', '/control.html'));
