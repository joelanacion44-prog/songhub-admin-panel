// The home page of the owner: make an account for somebody, and see on a live map who is on the site now.
import { askBox } from './publish.js';
import { cityOf, invitation, key, make, newPassword, PAGES, pinsOf } from './pins.js';
import { createMap } from './live-map.js';
import { watchScreen } from './screen-view.js';

const $ = (id) => document.getElementById(id);
const tell = (id, text = '', bad = false) => { $(id).textContent = text; $(id).classList.toggle('bad', bad); };
let people = []; let now = []; let map = null; let stopped = false;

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
  const live = new Map(now.map((p) => [p.id, p])); const list = people.filter((p) => p.state !== 'wait').sort((a, b) => live.has(b.id) - live.has(a.id) || (b.devices[0]?.at || 0) - (a.devices[0]?.at || 0)); const wait = people.filter((p) => p.state === 'wait').length;
  $('nowCount').textContent = `${now.length} online, ${list.length} account`; $('nowWait').hidden = !wait; $('nowWait').textContent = `${wait} ang naghihintay ng pagpayag mo`;
  map.set(pinsOf(list.flatMap((p) => { const here = live.get(p.id)?.devices; return (here || p.devices.slice(0, 1)).map((d) => ({ ...d, id: p.id, name: p.name, tone: here ? 'live' : d.gps ? 'gps' : 'user', what: `${p.name}, ${d.model || d.who}${here ? `, nasa ${PAGES[d.page] || 'site'}` : ''}` })); })));
  $('nowList').replaceChildren(...(list.length ? list.map((p) => {
    const here = live.get(p.id); const d = here?.devices[0] || p.devices[0]; const li = make('li', '', here ? 'on' : ''); const words = make('div');
    words.append(make('strong', p.name), make('small', here ? `Online, nasa ${PAGES[d?.page] || 'site'}` : p.agreed ? 'Offline' : 'Hindi pa pumapasok'), ...(d ? [make('small', [d.model || d.who, cityOf(d), d.screen && `screen ${d.screen}`].filter(Boolean).join(', '))] : [])); li.append(words);
    const pin = map.pinOf(p.id); if (pin) { const b = key('Mapa', () => { map.focus(map.pinOf(p.id)); $('homeMap').scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }); b.setAttribute('aria-label', `Mapa: ${p.name}`); li.append(b); }
    if (here) { const b = key('Screen', async (el) => { el.disabled = true; tell('nowNote'); try { await watchScreen(p.id, p.name); } catch (error) { tell('nowNote', error.message, true); } el.disabled = false; }); b.setAttribute('aria-label', `Hilingin ang screen ni ${p.name}`); li.append(b); }
    return li;
  }) : [make('li', 'Wala pang account. Gumawa ng una sa itaas.', 'none')]));
}
async function poll() { if (document.hidden || stopped || !$('homeMap').clientWidth) return; try { now = (await askBox({ action: 'nowList' })).now; draw(); tell('nowNote'); } catch (error) { tell('nowNote', error.message, true); if (/may-ari/.test(error.message)) stopped = true; } }
export async function start() {
  map = createMap($('homeMap')); $('ownerHome').hidden = false;
  try { people = (await askBox({ action: 'people' })).people; draw(); } catch (error) { tell('nowNote', error.message, true); return; }
  await poll(); setInterval(poll, 12e3); setInterval(() => { if (!document.hidden && !stopped) askBox({ action: 'people' }).then((r) => { people = r.people; }).catch(() => {}); }, 5 * 60e3);
}
