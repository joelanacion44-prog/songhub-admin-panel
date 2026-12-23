// The page of the Security bot and the IT bot: the alarm, the locks of Facebook and YouTube, phishing, and what happened.
import './crew.js';
import { patternPad, pinField } from './locks.js';
import { inspect } from './phish.js';
import { showPlaces } from './places.js';
import { askBox } from './publish.js';

const $ = (id) => document.getElementById(id);
const PASSWORD = 'editor-password';
const inside = () => Boolean(sessionStorage.getItem(PASSWORD));
const make = (tag, text = '', className = '') => Object.assign(document.createElement(tag), { textContent: text, className });
const tell = (id, text = '', bad = false) => { $(id).textContent = text; $(id).classList.toggle('bad', bad); };
const when = (time) => new Date(time).toLocaleString('fil-PH', { dateStyle: 'medium', timeStyle: 'short' });
const needPassword = () => { $('login').hidden = false; $('login').scrollIntoView({ block: 'center' }); $('password').focus(); throw new Error('Ilagay muna ang password sa itaas.'); };
// Runs the work of a button and shows its problem beside it.
const on = (id, note, work) => $(id).addEventListener(id.endsWith('Form') || id === 'login' ? 'submit' : 'click', async (event) => {
  event.preventDefault();
  const button = event.submitter || event.currentTarget;
  tell(note);
  button.disabled = true;
  try { await work(); } catch (error) { console.warn(error); tell(note, error.message, true); }
  button.disabled = false;
});

/* ---------- the alarm ---------- */

const canRing = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
let state = { events: [], devices: [], key: '' };
const mine = async () => { const work = await navigator.serviceWorker?.getRegistration(); return work?.pushManager?.getSubscription() ?? null; };
const MINE = 'editor-alarm'; // the id that the server gave to this device
async function showAlarm() {
  const here = canRing && await mine().catch(() => null) && state.devices.some((d) => d.id === localStorage.getItem(MINE));
  $('alarmState').textContent = !canRing ? 'Hindi kaya ng browser na ito. Buksan ang site sa Chrome, Edge o Brave.' : here ? 'Naka-on sa device na ito.' : Notification.permission === 'denied' ? 'Naka-block ang notifications. Pindutin ang kandado sa tabi ng address, tapos Permissions, at payagan ang Notifications.' : 'Naka-off sa device na ito.';
  $('alarmState').classList.toggle('on', Boolean(here));
  $('alarmOn').hidden = !canRing || Boolean(here);
  $('alarmTest').hidden = !state.devices.length;
  $('devices').replaceChildren(...state.devices.map((d) => {
    const li = make('li');
    const off = Object.assign(make('button', 'Patayin'), { type: 'button' });
    off.setAttribute('aria-label', `Patayin ang alarma sa ${d.name}`);
    off.addEventListener('click', async () => {
      off.disabled = true;
      try {
        state = await askBox({ action: 'watchOff', id: d.id });
        if (d.id === localStorage.getItem(MINE)) { localStorage.removeItem(MINE); await (await mine())?.unsubscribe(); }
        render();
      } catch (error) { off.disabled = false; tell('alarmNote', error.message, true); }
    });
    const words = make('span');
    words.append(make('strong', d.name), make('small', `Mula ${when(d.at)}`));
    li.append(words, off);
    return li;
  }));
}
on('alarmOn', 'alarmNote', async () => {
  // The browser only asks right after the press, so this comes before everything that waits.
  const allowed = await Notification.requestPermission();
  if (allowed !== 'granted') { await showAlarm(); throw new Error('Hindi pinayagan ang notifications, kaya hindi makakatunog ang phone.'); }
  if (!inside()) needPassword();
  tell('alarmNote', 'Binubuksan ang alarma…');
  const { key } = state.key ? state : await askBox({ action: 'watchState' });
  await navigator.serviceWorker.register('sw.js', { type: 'module' });
  const { pushManager } = await navigator.serviceWorker.ready;
  const applicationServerKey = Uint8Array.from(atob(key.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
  let sub;
  try {
    await (await pushManager.getSubscription())?.unsubscribe(); // it may belong to an older key
    sub = await pushManager.subscribe({ userVisibleOnly: true, applicationServerKey });
  } catch (error) {
    console.warn(error);
    throw new Error('Hindi mabuksan ang push ng browser. Sa Brave, buksan muna ang “Use Google services for push messaging”; nasa “Hindi tumutunog?” ang paraan.');
  }
  state = await askBox({ action: 'watchOn', sub: sub.toJSON() });
  localStorage.setItem(MINE, state.devices[0].id);
  render();
  tell('alarmNote', 'Naka-on na. Pindutin ang Subukan para marinig.');
});
on('alarmTest', 'alarmNote', async () => {
  tell('alarmNote', 'Ipinapadala ang pagsubok…');
  const { sent } = await askBox({ action: 'watchTest' });
  tell('alarmNote', `Naipadala sa ${sent} device. Tutunog ito sa loob ng ilang segundo. Isara ang notification para tumigil.`);
});

/* ---------- the locks ---------- */

let locks = [];
let guard = false;
const NAMES = { pin: 'PIN', pattern: 'Pattern' };
async function showLocks() {
  const now = await askBox({ action: 'guardState' });
  locks = now.locks;
  guard = now.on;
  $('codeState').textContent = guard ? 'Naka-on' : 'Naka-off';
  $('codeState').classList.toggle('on', guard);
  for (const kind of Object.keys(NAMES)) {
    const set = locks.includes(kind);
    $(`${kind}State`).textContent = set ? 'Naka-on' : 'Naka-off';
    $(`${kind}State`).classList.toggle('on', set);
    $(`${kind}Set`).textContent = set ? 'Palitan' : 'Ilagay';
    $(`${kind}Off`).hidden = !set;
  }
  $('lockForget').hidden = !locks.length;
}
// Asks for the new one twice, so that a slip of the finger locks nobody out.
function newLock(kind) {
  if (!inside()) needPassword();
  const form = $('lockForm');
  form.hidden = false;
  const field = () => { if (kind === 'pin') { const { el, input } = pinField('Bagong PIN, 6 na numero'); return { el, get value() { return input.value; }, focus: () => input.focus(), clear: () => { input.value = ''; } }; } const pad = patternPad('Iguhit ang bagong pattern'); return { el: pad.el, get value() { return pad.value; }, focus() {}, clear: () => pad.clear() }; };
  let first = '';
  const step = make('p', kind === 'pin' ? 'Pumili ng PIN na hindi birthday o sunod-sunod.' : 'Pagdugtungin ang 5 hanggang 9 na tuldok.', 'hint');
  const box = field();
  const go = make('button', 'Susunod', 'primary');
  const no = Object.assign(make('button', 'Huwag na lang'), { type: 'button' });
  no.addEventListener('click', () => { form.hidden = true; form.replaceChildren(); tell('lockNote'); });
  const actions = make('div', '', 'actions');
  actions.append(go, no);
  form.replaceChildren(make('h3', NAMES[kind]), step, box.el, actions);
  form.scrollIntoView({ block: 'nearest' });
  box.focus();
  form.onsubmit = async (event) => {
    event.preventDefault();
    tell('lockNote');
    const { value } = box;
    if (kind === 'pattern' && value.length < 5) return tell('lockNote', 'Kulang ang tuldok. Lima pataas.', true);
    if (!first) { first = value; box.clear(); box.focus(); step.textContent = 'Ulitin para sigurado.'; go.textContent = 'I-save'; return undefined; }
    if (value !== first) { first = ''; box.clear(); box.focus(); step.textContent = 'Hindi magkapareho. Magsimula ulit.'; go.textContent = 'Susunod'; return undefined; }
    go.disabled = true;
    try {
      await askBox({ action: 'lockSet', kind, value });
      form.hidden = true;
      form.replaceChildren();
      tell('lockNote', `Naka-on na ang ${NAMES[kind]}.`);
      await refresh();
    } catch (error) { tell('lockNote', error.message, true); first = ''; box.clear(); step.textContent = 'Pumili ulit.'; go.textContent = 'Susunod'; go.disabled = false; }
    return undefined;
  };
}
for (const kind of Object.keys(NAMES)) {
  $(`${kind}Set`).addEventListener('click', () => { try { newLock(kind); } catch (error) { tell('lockNote', error.message, true); } });
  on(`${kind}Off`, 'lockNote', async () => { await askBox({ action: 'lockOff', kind }); tell('lockNote', `Inalis ang ${NAMES[kind]}.`); await refresh(); });
}
on('lockForget', 'lockNote', async () => {
  if (guard) {
    const code = prompt('Ilagay ang 6 na numero ng Google Authenticator, o isang recovery code.');
    if (!code) return;
    await askBox({ action: 'lockForget', code });
  } else {
    if (!confirm('Aalisin ang PIN at pattern. Madidiskonekta rin ang Facebook at YouTube, para hindi ito magamit ng ibang may password. Ituloy?')) return;
    await askBox({ action: 'lockForget', disconnect: true });
  }
  tell('lockNote', 'Inalis na ang PIN at pattern. Maglagay ng bago.');
  await refresh();
});

/* ---------- phishing ---------- */

const LEVELS = { ok: 'Walang nakitang palatandaan ng phishing', doubt: 'Mag-ingat, kahina-hinala ito', danger: 'Phishing o scam ito' };
function showPhish(level, reasons, advice) {
  $('phishOut').hidden = false;
  $('phishOut').className = level;
  $('phishOut').querySelector('h3').textContent = LEVELS[level];
  $('phishOut').querySelector('ul').replaceChildren(...reasons.map((r) => make('li', r)));
  $('phishOut').querySelector('p').textContent = advice;
}
$('phishForm').addEventListener('submit', async (event) => {
  event.preventDefault();
  const text = $('phishText').value.trim();
  if (!text) return;
  const found = inspect(text); // at once and on this device
  const advice = { ok: 'Hindi ito garantiya. Huwag pa ring magbigay ng password o code.', doubt: 'Huwag munang pindutin ang link. Buksan nang diretso ang app o site.', danger: 'Huwag pindutin, huwag sumagot, at i-block ang nagpadala.' };
  showPhish(found.level, found.reasons, inside() ? 'Binabasa rin ng AI…' : advice[found.level]);
  if (!inside()) return;
  event.submitter.disabled = true;
  try {
    const { level, why, todo } = await askBox({ action: 'phishAsk', text });
    showPhish(level, [...found.reasons, ...(why ? [`AI: ${why}`] : [])], todo || advice[level]);
  } catch (error) { showPhish(found.level, found.reasons, `${advice[found.level]} (Hindi nabasa ng AI: ${error.message})`); }
  event.submitter.disabled = false;
});

/* ---------- the IT bot ---------- */

let checks = [];
const MARK = { ok: 'Ayos', warn: 'Tingnan', bad: 'Sira' };
async function check() {
  if (!inside()) needPassword();
  tell('checkNote', 'Tinitingnan…');
  ({ checks } = await askBox({ action: 'itCheck' }));
  $('checkList').replaceChildren(...checks.map(({ name, state: how, text }) => {
    const li = make('li', '', how);
    const words = make('span');
    words.append(make('strong', name), make('small', text));
    li.append(make('b', MARK[how]), words);
    return li;
  }));
  tell('checkNote', `Huling tingin: ${new Date().toLocaleTimeString('fil-PH', { timeStyle: 'short' })}`);
  verdict();
}
on('checkNow', 'checkNote', check);

/* ---------- what happened ---------- */

function verdict() {
  const day = Date.now() - 24 * 3600e3;
  const loud = state.events.filter((e) => e.level === 'alarm' && e.at > day);
  const broken = checks.filter((c) => c.state === 'bad');
  $('verdict').textContent = loud.length ? `${loud.length} alarma sa huling 24 oras` : broken.length ? `May sira: ${broken.map((c) => c.name).join(', ')}` : 'Walang umaatake ngayon';
  $('verdictSay').textContent = loud.length ? loud[0].text : locks.length || guard ? 'Nakabantay ang Security bot at IT bot sa site, Facebook at YouTube.' : 'Password pa lang ang harang ng Facebook at YouTube mo. Maglagay ng PIN o pattern sa ibaba.';
}
function render() {
  $('eventList').replaceChildren(...(state.events.length ? state.events.map((e) => {
    const li = make('li', '', e.level);
    const words = make('span');
    words.append(make('strong', e.text), make('small', `${when(e.at)}${e.n > 1 ? `, ${e.n} beses` : ''}`));
    li.append(words);
    return li;
  }) : [make('li', 'Wala pang naitala.')]));
  $('allOut').hidden = !guard;
  showAlarm();
  verdict();
}
on('allOut', 'eventNote', async () => { if (confirm('I-logout ang lahat ng device, pati ito?')) { await askBox({ action: 'guardEnd' }); tell('eventNote', 'Naka-logout na ang lahat.'); } });
async function refresh() {
  await showLocks();
  state = await askBox({ action: 'watchState' });
  render();
}
async function open() {
  try { await refresh(); $('login').hidden = true; } catch (error) {
    $('login').hidden = inside();
    if (!inside()) return tell('loginNote', error.message, true);
    return tell('eventNote', error.message, true);
  }
  showPlaces().catch((error) => { $('placeNote').textContent = error.message; });
  return check().catch((error) => tell('checkNote', error.message, true));
}
on('login', 'loginNote', async () => { sessionStorage.setItem(PASSWORD, $('password').value); tell('loginNote', 'Tinitingnan…'); await open(); });
showAlarm();
if (inside()) await open(); else { $('login').hidden = false; for (const id of ['codeState', 'pinState', 'patternState']) $(id).textContent = 'Ilagay muna ang password'; }
