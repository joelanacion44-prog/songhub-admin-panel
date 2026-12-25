// The Control page, for the owner only: who has an account, on which devices and in which city it is used, and who tried to get in. The server refuses everybody else.
import { role } from './owner.js';
import { askBox } from './publish.js';
import { createMap } from './live-map.js';
import { deviceOf, make, pinsOf, when } from './pins.js';
import { createDefense } from './defense.js';
import { userCard } from './user-card.js';

const $ = (id) => document.getElementById(id);
const tell = (text = '', bad = false) => { $('controlNote').textContent = text; $('controlNote').classList.toggle('bad', bad); };
const SEEN = { open: 'Bumisita', wrong: 'Maling password', in: 'Bagong device na nakapasok' };
let data = { people: [], seen: [], here: null, events: [] }; let filter = ''; let who = ''; let map = null; let now = [];
const wall = createDefense($('defense'), { seen: () => data.seen, drawn: () => {} });

/* ---------- the map ---------- */

const hereOf = (id) => now.find((p) => p.id === id);
const placesNow = () => pinsOf([...data.people.flatMap((p) => (hereOf(p.id)?.devices || p.devices).map((d) => ({ ...d, name: p.name, id: p.id, tone: hereOf(p.id) ? 'live' : d.gps ? 'gps' : 'user', what: `${p.name}, ${deviceOf(d)}` }))), ...data.seen.map((d) => ({ ...d, tone: d.kind, what: `${SEEN[d.kind] || d.kind}: ${deviceOf(d)}` }))]
  .filter((d) => (!filter || (filter === 'user' ? d.id : d.kind === filter)) && (!who || d.id === who)));
function drawMap() {
  const places = placesNow(); map?.set(places); map?.people(data.people.filter((p) => p.state !== 'wait').map((p) => ({ id: p.id, name: p.name, live: Boolean(hereOf(p.id)), at: p.at })));
  $('mapSay').textContent = places.length ? `${places.length} lugar${who ? ` ni ${data.people.find((p) => p.id === who)?.name}` : ''}. Pindutin ang pangalan sa mapa para sa detalye.` : 'Wala pang lugar na maipapakita. Lalabas dito ang mga user at bisita mula sa ibang device.';
}
for (const b of $('mapFilter').children) b.addEventListener('click', () => { filter = b.dataset.kind; who = ''; for (const o of $('mapFilter').children) o.setAttribute('aria-pressed', o === b); drawMap(); });

/* ---------- the people ---------- */

const card = (p) => userCard(p, { live: hereOf(p.id), tell, open: opened.has(p.id), changed: (next) => { data.people = next; render(); }, toMap: () => { who = p.id; drawMap(); $('globe').scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); const pin = placesNow()[0]; if (pin) map?.focus(pin); } });
let opened = new Set();
function render() {
  wall.draw(); const { people, seen, events } = data; const wait = people.filter((p) => p.state === 'wait' || p.asks?.length).length; const first = (p) => p.state === 'wait' || p.asks?.length > 0; const wish = $('userFind').value.trim().toLowerCase();
  const count = { statUsers: people.filter((p) => p.state === 'in').length, statNow: now.length, statWait: wait, statDevices: people.reduce((n, p) => n + p.devices.length, 0), statWrong: seen.filter((e) => e.kind === 'wrong').reduce((n, e) => n + e.n, 0) };
  for (const [id, n] of Object.entries(count)) $(id).textContent = n;
  $('statWait').parentElement.classList.toggle('hot', wait > 0);
  const list = people.filter((p) => !wish || `${p.name} ${p.id} ${p.devices.map((d) => `${d.city} ${d.model} ${d.who}`).join(' ')}`.toLowerCase().includes(wish)).sort((a, b) => first(b) - first(a) || (b.devices[0]?.at || b.at) - (a.devices[0]?.at || a.at));
  opened = new Set([...$('userList').querySelectorAll('details[open]')].map((d) => d.closest('li').dataset.id));
  $('userList').replaceChildren(...(list.length ? list.map(card) : [make('li', people.length ? 'Walang tumugma.' : 'Wala pang account. Ibigay ang link ng site sa mga gusto mong papasukin; makikita nila sa Home ang “Gumawa ng account”.', 'none')]));
  $('controlEvents').replaceChildren(...(events.length ? events.slice(0, 14).map((e) => { const li = make('li', '', e.level); li.append(make('strong', e.text), make('small', `${when(e.at)}${e.n > 1 ? `, ${e.n} beses` : ''}`)); return li; }) : [make('li', 'Tahimik pa. Wala pang naitala.')]));
  drawMap();
}
$('userFind').addEventListener('input', render);
async function live() { try { now = (await askBox({ action: 'nowList' })).now; return true; } catch (error) { console.warn(error); return false; } }
async function load() {
  data = await askBox({ action: 'control' }); $('locked').hidden = true; $('ownerInside').hidden = false;
  map ||= createMap($('globe'), (id) => { $('userFind').value = id; render(); }); if (!map.works) $('mapSay').textContent = 'Walang 3D ang browser na ito. Nasa Security ang patag na mapa.';
  await live(); render(); await wall.load().catch((error) => tell(error.message, true));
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
let mark = ''; setInterval(async () => { // drawn again only when somebody came, left or went to another page
  if (document.hidden || $('ownerInside').hidden || !await live()) return; const is = JSON.stringify(now.map((p) => [p.id, p.show, p.devices.map((d) => [d.page, d.city, d.gps?.lat, d.gps?.lon])])); if (is === mark) return; mark = is; if ($('userList').contains(document.activeElement) || $('userList').querySelector('details[open]')) { drawMap(); $('statNow').textContent = now.length; } else render();
}, 12e3);
