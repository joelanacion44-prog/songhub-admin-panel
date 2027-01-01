// The home page of the owner: make an account for somebody, and see on a live map who is on the site now.
import { askBox } from './publish.js';
import { invitation, make, newPassword, PAGES, pinsOf } from './pins.js';
import { createMap } from './live-map.js';
import { whenNear } from './pace.js';
import { userCard } from './user-card.js';

const $ = (id) => document.getElementById(id);
const tell = (id, text = '', bad = false) => { $(id).textContent = text; $(id).classList.toggle('bad', bad); };
// The panel is made here and not in the page, so that nobody else has it, not even hidden.
const PANEL = `
<h2 class="owner-title">Mga user mo</h2>
<section class="add-user" aria-labelledby="addTitle2">
    <h2 id="addTitle2">Magdagdag ng user</h2>
    <form id="addForm">
      <label>Pangalan <input id="addName" type="text" maxlength="40" autocomplete="off" required placeholder="Hal. Maria Santos"></label>
      <label>User ID <input id="addId" type="text" minlength="4" maxlength="24" autocomplete="off" autocapitalize="none" spellcheck="false" required></label>
      <label>Password <span class="add-pass"><input id="addPass" type="text" minlength="10" maxlength="200" autocomplete="off" autocapitalize="none" spellcheck="false" required><button id="addFresh" type="button">Bago</button></span></label>
      <label>Hanggang kailan? <select id="addDays"><option value="0">Walang katapusan</option><option value="1">1 araw</option><option value="7">7 araw</option><option value="30">30 araw</option><option value="90">90 araw</option></select></label>
      <button class="primary" type="submit">Gawin ang account</button>
    </form>
    <div id="addDone" hidden><h3></h3><p>Ipadala ito sa kanya. Nasa card niya sa ibaba ang User ID at password.</p><pre id="addWords" translate="no"></pre><div class="actions"><button id="addCopy" class="primary" type="button">Kopyahin</button><button id="addShare" type="button">Ipadala</button><button id="addMore" type="button">Magdagdag pa</button></div></div>
    <p id="addNote" role="status"></p>
  </section>
  <section class="now-map" aria-labelledby="nowTitle">
    <div class="map-head"><h2 id="nowTitle">Live map</h2><p id="nowCount"></p></div>
    <div id="homeMap" class="globe-box"></div>
    <a id="nowWait" href="control.html" hidden></a>
    <p id="nowNote" role="status"></p>
  </section>
  <ul id="nowList" class="now-list" aria-label="Mga user"></ul>`;
$('account').append(Object.assign(make('div', '', 'owner-home'), { id: 'ownerHome', innerHTML: PANEL }));
$('meProfile').before(Object.assign(make('a', 'Buksan ang Control', 'button primary'), { id: 'meControl', href: 'control.html' }));
let people = []; let now = []; let map = null; let stopped = false; let drawn = null; let failed = false;

/* ---------- a new account ---------- */

const idFrom = (name) => { const base = name.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '').slice(0, 16); return base ? `${base}${base.length < 4 ? crypto.getRandomValues(new Uint16Array(1))[0] % 900 + 100 : ''}` : ''; };
let own = false; $('addId').addEventListener('input', () => { own = $('addId').value !== ''; }); $('addName').addEventListener('input', () => { if (!own) $('addId').value = idFrom($('addName').value); });
$('addPass').value = newPassword(); $('addFresh').addEventListener('click', () => { $('addPass').value = newPassword(); });
$('addForm').addEventListener('submit', async (event) => {
  event.preventDefault(); const go = event.submitter; tell('addNote'); go.disabled = true; const [name, id, password] = [$('addName').value.trim(), $('addId').value.trim().toLowerCase(), $('addPass').value];
  try {
    people = (await askBox({ action: 'personAdd', name, id, password, days: Number($('addDays').value) })).people; const text = invitation(name, id, password);
    $('addWords').textContent = text; $('addDone').hidden = false; $('addShare').hidden = !navigator.share; $('addForm').hidden = true; $('addDone').querySelector('h3').textContent = `Handa na ang account ni ${name}`; draw();
  } catch (error) { tell('addNote', error.message, true); }
  go.disabled = false;
});
$('addCopy').addEventListener('click', () => navigator.clipboard.writeText($('addWords').textContent).then(() => tell('addNote', 'Nakopya. I-paste ito sa chat ninyo.'), () => tell('addNote', 'Hindi makopya. Piliin ang text at kopyahin.', true)));
$('addShare').addEventListener('click', () => navigator.share({ text: $('addWords').textContent }).catch(() => {}));
$('addMore').addEventListener('click', () => { $('addForm').reset(); own = false; $('addPass').value = newPassword(); $('addDone').hidden = true; $('addForm').hidden = false; tell('addNote'); $('addName').focus(); });

/* ---------- who is here now ---------- */

function draw() {
  const live = new Map(now.map((p) => [p.id, p])); const list = people.filter((p) => p.state !== 'wait').sort((a, b) => live.has(b.id) - live.has(a.id) || (b.devices[0]?.at || 0) - (a.devices[0]?.at || 0)); const wait = people.filter((p) => p.state === 'wait').length; dispatchEvent(new CustomEvent('home-people', { detail: { wait, users: list.length, online: now.length } }));
  $('nowCount').textContent = `${now.length} online, ${list.length} account`; $('nowWait').hidden = !wait; $('nowWait').textContent = `${wait} ang naghihintay ng pagpayag mo`;
  map?.set(pinsOf(list.flatMap((p) => { const here = live.get(p.id)?.devices; return (here || p.devices.slice(0, 1)).map((d) => ({ ...d, id: p.id, name: p.name, tone: here ? 'live' : d.gps ? 'gps' : 'user', what: `${p.name}, ${d.model || d.who}${here ? `, nasa ${PAGES[d.page] || 'site'}` : ''}` })); })));
  map?.people(list.map((p) => ({ id: p.id, name: p.name, live: live.has(p.id), at: p.at })));
  if ($('nowList').contains(document.activeElement) && drawn === people && document.activeElement.closest('details')) return; // somebody is reading there
  drawn = people; const opened = new Set([...$('nowList').querySelectorAll('details[open]')].map((d) => d.closest('li').dataset.id));
  $('nowList').replaceChildren(...(list.length ? list.map((p) => userCard(p, { live: live.get(p.id), open: opened.has(p.id), tell: (text, bad) => tell('nowNote', text, bad), changed: (next) => { people = next; draw(); }, toMap: () => { const pin = map?.pinOf(p.id); if (pin) map.focus(pin); $('homeMap').scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } })) : [make('li', 'Wala pang account. Gumawa ng una sa itaas.', 'none')]));
}
async function poll() { if (document.hidden || stopped || !$('homeMap').clientWidth) return; try { now = (await askBox({ action: 'nowList' })).now; draw(); if (failed) tell('nowNote'); failed = false; } catch (error) { failed = true; tell('nowNote', error.message, true); if (/may-ari/.test(error.message)) stopped = true; } }
export async function start() {
  whenNear($('homeMap'), () => { map = createMap($('homeMap'), (id) => { const li = $('nowList').querySelector(`[data-id="${CSS.escape(id)}"]`); li?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); li?.classList.add('found'); setTimeout(() => li?.classList.remove('found'), 1600); }); map.view('town'); drawn = null; draw(); }); // two worlds in 3D cost much: only for who scrolls to them
  try { people = (await askBox({ action: 'people' })).people; draw(); } catch (error) { tell('nowNote', error.message, true); return; }
  await poll(); setInterval(poll, 12e3); setInterval(() => { if (!document.hidden && !stopped) askBox({ action: 'people' }).then((r) => { people = r.people; draw(); }).catch(() => {}); }, 5 * 60e3);
}
