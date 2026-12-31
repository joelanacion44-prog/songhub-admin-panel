// One account as the owner sees it: who, where, what was edited, the user ID and password, and what can be done with it. On the home page and on the Control page.
import { askBox } from './publish.js';
import { cityOf, invitation, key, make, mapsLink, newPassword, PAGES, spotOf, when } from './pins.js';
import { watchScreen } from './screen-view.js';

export const STATE = { wait: 'Naghihintay', in: 'Active', stop: 'Naka-block' };
const ASK = {
  out: (p) => (p.state === 'wait' ? '' : `Burahin ang account ni ${p.name} at ang lahat ng tala tungkol dito? Hindi na ito maibabalik.`),
  stop: (p) => `I-block si ${p.name}? Masa-sign out siya agad at hindi makakapasok hangga't hindi mo ina-unblock.`, end: (p) => `I-sign out si ${p.name} sa lahat ng device?`, unface: (p) => `Alisin ang Face lock ni ${p.name}? Password na lang ulit ang kailangan. Siguraduhing siya talaga ang humihingi.`,
};
const DONE = { in: 'Puwede nang pumasok si', out: 'Nabura ang account ni', stop: 'Naka-block na si', end: 'Na-sign out si', unface: 'Inalis ang Face lock ni' };
const day = (t) => new Date(t).toLocaleDateString('fil-PH', { dateStyle: 'medium' });
const long = (s) => (s ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : 'larawan');
const copy = (text, b) => navigator.clipboard.writeText(text).then(() => { const was = b.textContent; b.textContent = 'Nakopya'; setTimeout(() => { b.textContent = was; }, 1500); }, () => {});

export async function showEdits(p) {
  const box = make('dialog', '', 'edits-box'); const title = make('h2', `Mga edit ni ${p.name}`); title.id = 'editsTitle'; box.setAttribute('aria-labelledby', title.id); const say = make('p', 'Kinukuha…'); say.setAttribute('role', 'status'); const list = make('ul', '', 'edits'); const shut = key('Isara', () => box.close(), 'primary'); box.append(title, say, list, shut); box.addEventListener('close', () => box.remove()); document.body.append(box); box.showModal();
  try {
    const { edits, total } = await askBox({ action: 'personEdits', id: p.id }); say.textContent = edits.length ? `${total} ang natapos niya. Pangalan at maliit na larawan lang ito; nasa device niya ang mismong video.` : 'Wala pa siyang na-export. Lalabas dito ang bawat video o larawang matatapos niya.';
    list.replaceChildren(...edits.map((e) => { const li = make('li'); li.append(e.picture ? Object.assign(make('img'), { src: e.picture, alt: '', loading: 'lazy' }) : make('span', 'Walang larawan', 'no-picture'), make('strong', e.name), make('small', `${e.where}, ${long(e.seconds)}`), make('small', when(e.at))); return li; }));
  } catch (error) { say.textContent = error.message; }
}
function given(p, password) {
  const box = make('dialog', '', 'given-box'); const title = make('h2', 'Bagong password'); title.id = 'givenTitle'; box.setAttribute('aria-labelledby', title.id); const text = invitation(p.name, p.id, password); const pre = make('pre', text, 'words'); pre.translate = false;
  const acts = make('div', '', 'actions'); acts.append(key('Kopyahin', (b) => copy(text, b), 'primary'), ...(navigator.share ? [key('Ipadala', () => navigator.share({ text }).catch(() => {}))] : []), key('Isara', () => box.close())); box.append(title, make('p', `Ipadala ito kay ${p.name}. Hindi na gagana ang dati.`), pre, acts); box.addEventListener('close', () => box.remove()); document.body.append(box); box.showModal();
}
// live: what nowList says about this person, or nothing; changed(people): the new list; tell(text, bad); toMap(p); open: the details are open already.
export function userCard(p, { live, changed, tell, toMap, open = false }) {
  const li = make('li', '', `user ${p.state}${live ? ' online' : ''}`); li.dataset.id = p.id; const last = live?.devices[0] || p.devices[0]; const head = make('div', '', 'user-head'); const words = make('div');
  words.append(make('strong', p.name), make('small', live ? `Online, nasa ${PAGES[last?.page] || 'site'}` : p.devices.length ? `Offline, huli ${when(p.devices[0].at)}` : p.state === 'wait' ? `Humihingi ng account mula ${day(p.at)}` : 'Hindi pa pumapasok')); head.append(make('span', p.name.trim()[0].toUpperCase(), 'user-mark'), words, make('span', p.until && p.until < Date.now() && p.state === 'in' ? 'Tapos na' : STATE[p.state], `chip ${p.state}`)); li.append(head);
  const pass = make('div', '', 'login'); const row = (name, value, act) => { const d = make('div'); const v = make('b', value); v.translate = false; d.append(make('span', name), v, ...(act ? [act] : [])); return d; };
  pass.append(row('User ID', p.id, key('Kopyahin', (b) => copy(p.id, b))));
  if (p.email) pass.append(row('Google', p.email));
  if (p.state !== 'wait') { if (p.temp) { const line = row('Password', '••••••••••••', key('Ipakita', (b) => { const v = line.querySelector('b'); const hidden = v.textContent.startsWith('•'); v.textContent = hidden ? p.temp : '••••••••••••'; b.textContent = hidden ? 'Itago' : 'Ipakita'; })); pass.append(line); } else pass.append(row('Password', p.nopass ? 'Wala, Google ang gamit' : 'Sarili niyang password, naka-encrypt')); }
  li.append(pass);
  const acts = make('div', '', 'actions'); const run = async (b, work) => { b.disabled = true; tell(''); try { await work(); } catch (error) { tell(error.message, true); } b.disabled = false; };
  const act = (text, how, className = '') => { const b = key(text, () => { const sure = ASK[how]?.(p); if (sure && !confirm(sure)) return; run(b, async () => { const got = await askBox({ action: 'peopleSet', id: p.id, how }); changed(got.people); tell(`${DONE[how]} ${p.name}.`); }); }, className); b.setAttribute('aria-label', `${text}: ${p.name}`); return b; };
  const named = (text, work, className) => { const b = key(text, () => run(b, work), className); b.setAttribute('aria-label', `${text}: ${p.name}`); return b; };
  if (p.state === 'wait') acts.append(act('Payagan', 'in', 'primary'), act('Tanggihan', 'out')); else {
    acts.append(named('Mga edit', () => showEdits(p))); if (last && spotOf(last)) acts.append(named('Mapa', async () => toMap(p))); if (live) acts.append(named('Hilingin ang screen', () => watchScreen(p.id, p.name)));
    acts.append(p.state === 'stop' ? act('I-unblock', 'in', 'primary') : act('I-block', 'stop'), act('Burahin', 'out', 'danger'));
  }
  li.append(acts);
  const device = (d, how, text, sure = '', className = '') => key(text, (b) => { if (sure && !confirm(sure)) return; run(b, async () => { changed((await askBox({ action: 'deviceSet', id: p.id, dev: d.dev, how })).people); tell(`${{ allow: 'Pinayagan ang device ni', deny: 'Tinanggihan ang device ni', block: 'Naka-block na ang device ni', unblock: 'Na-unblock ang device ni' }[how]} ${p.name}.`); }); }, className);
  for (const a of p.asks || []) { const box = make('div', '', 'device-ask'); const row_ = make('div', '', 'actions'); row_.append(device(a, 'allow', 'Payagan ang device', '', 'primary'), device(a, 'deny', 'Tanggihan'), device(a, 'block', 'I-block ang device')); box.append(make('strong', 'Bagong device, hinihintay ang OK mo'), make('small', `${a.what}, ${a.who}. ${cityOf(a)}. ${when(a.at)}`), row_); li.append(box); }
  const more = make('details'); more.open = open || p.state === 'wait'; more.append(make('summary', 'Device, lokasyon at iba pa')); const facts = make('dl'); const fact = (k, v) => { const d = make('div'); d.append(make('dt', k), make('dd', v)); facts.append(d); };
  fact('Device', last ? last.model || last.who : 'Wala pang tala'); fact('Lokasyon', last ? `${cityOf(last)}${last.gps ? ' (may GPS)' : ''}` : 'Wala pang tala'); fact('Screen', last?.screen || 'Kapag online'); fact('Face lock', p.face ? 'Naka-on, kailangan lagi' : p.keys.length ? `${p.keys.length} device` : 'Wala'); fact('Hanggang kailan', p.until ? day(p.until) : 'Walang katapusan'); fact('Ginawa', day(p.at)); more.append(facts);
  if (p.devices.length) { const list = make('ul'); list.append(...p.devices.map((d) => { const r = make('li'); r.append(make('strong', d.model || d.who), make('small', `${d.who}. ${cityOf(d)}. IP ${d.ip || 'hindi alam'}`), make('small', `Una: ${when(d.first)}. Huli: ${when(d.at)}. ${d.n} beses.`)); if (d.dev && !(p.no || []).some((x) => x.dev === d.dev)) r.append(device(d, 'block', 'I-block ang device', `I-block ang ${d.model || d.who} ni ${p.name}? Masa-sign out siya sa lahat ng device, pero makakapasok pa sa iba.`)); if (d.gps) r.append(make('small', `GPS mula ${when(d.gps.at)}, nasa loob ng ${d.gps.within} metro. Pinayagan ito ng user.`), mapsLink(d.gps)); return r; })); more.append(list); }
  if (p.no?.length) { const list = make('ul'); list.append(...p.no.map((d) => { const r = make('li'); r.append(make('strong', `Naka-block: ${d.what}`), make('small', `${cityOf(d)}. Mula ${when(d.at)}`), device(d, 'unblock', 'I-unblock ang device')); return r; })); more.append(list); }
  const tools = make('div', '', 'actions'); tools.append(named('Bagong password', async () => { if (!confirm(`Palitan ang password ni ${p.name}? Masa-sign out siya sa lahat ng device.`)) return; const password = newPassword(); const got = await askBox({ action: 'personPass', id: p.id, password }); changed(got.people); given(p, password); }), act('I-sign out', 'end'), ...(p.keys.length ? [act('Alisin ang Face lock', 'unface')] : [])); if (p.state === 'in') more.append(tools); li.append(more);
  return li;
}
