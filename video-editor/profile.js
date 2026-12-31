// The profile of the owner: who may open the site, and the ways to sign in.
import { OWNER, remember } from './owner.js';
import './crew.js';
import { agreeFirst, canFace, deviceName, faceAdd, faceIn, sendNew, SENT, whereAmI, waitAllowed } from './account.js';
import { askBox } from './publish.js';
import { finishGoogle, googleButton } from './google-in.js';
import { showCard } from './avatar.js';
import { onMe, showCardOf } from './me-page.js';
import { hideTop, openTab, showTop } from './profile-top.js';

const $ = (id) => document.getElementById(id);
const PASSWORD = 'editor-password';
const make = (tag, text = '', className = '') => Object.assign(document.createElement(tag), { textContent: text, className });
const tell = (id, text = '', bad = false) => { $(id).textContent = text; $(id).classList.toggle('bad', bad); };
const MONTH = 30 * 24 * 3600e3;
const NOTES = {
  pasok: ['Naka-sign in ka na.'], hindi: ['Hindi natuloy ang pag-sign in. Subukan ulit.', true], luma: ['Matagal na ang pag-sign in na iyon. Subukan ulit.', true],
  'hindi-may-ari': ['Email iyan ng may-ari, pero hindi pa nakakabit. Mag-sign in muna gamit ang User ID, tapos ikabit ang Google sa Profile.', true], 'ibang-email': ['Iba ang email ng account na iyon sa naka-save dito. Piliin ang tamang account.', true],
};
const canKey = Boolean(window.PublicKeyCredential && navigator.credentials);
const pack = (buffer) => btoa(String.fromCharCode(...new Uint8Array(buffer))).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
const unpack = (text) => Uint8Array.from(atob(text.replaceAll('-', '+').replaceAll('_', '/')), (c) => c.charCodeAt(0));

const on = (id, note, work) => $(id).addEventListener($(id).tagName === 'FORM' ? 'submit' : 'click', async (event) => {
  event.preventDefault();
  const button = event.submitter || event.currentTarget;
  tell(note);
  button.disabled = true;
  try { await work(); } catch (error) {
    console.warn(error);
    tell(note, error.name === 'NotAllowedError' ? 'Hindi natuloy. Subukan ulit at sundin ang lalabas sa phone o computer.' : error.name === 'InvalidStateError' ? 'Naka-save na ang device na ito.' : error.message, true);
  }
  button.disabled = false;
});

/* ---------- signing in ---------- */

let state = { ways: {} };
async function welcome(until) {
  remember(until);
  const next = sessionStorage.getItem('owner-next');
  sessionStorage.removeItem('owner-next');
  if (next && next.startsWith('/') && !next.startsWith('//')) { location.href = next; return; }
  await show();
}
async function byKey() {
  const { challenge, site, keys } = await askBox({ action: 'ownerKey' });
  const got = await navigator.credentials.get({ publicKey: { challenge: unpack(challenge), rpId: site, userVerification: 'required', timeout: 60e3, allowCredentials: keys.map((id) => ({ type: 'public-key', id: unpack(id) })) } });
  const { until } = await askBox({ action: 'ownerIn', id: pack(got.rawId), client: pack(got.response.clientDataJSON), auth: pack(got.response.authenticatorData), sign: pack(got.response.signature), remember: $('stay').checked });
  await welcome(until);
}
on('inKey', 'inNote', byKey);
const byFace = async () => { await welcome((await faceIn($('stay').checked)).until); };
on('inFace', 'inNote', byFace);
for (const [id, way] of [['inFacebook', 'facebook']]) on(id, 'inNote', async () => { location.href = (await askBox({ action: 'ownerGo', way, remember: $('stay').checked })).url; });
$('idSee').addEventListener('change', () => { $('idPassword').type = $('idSee').checked ? 'text' : 'password'; });
async function enter(agree = false) {
  const device = await deviceName(); const ask = () => askBox({ action: 'ownerLogin', id: $('idName').value, password: $('idPassword').value, code: $('idCode').value.trim(), remember: $('stay').checked, device, agree });
  let got = await ask(); if (got.needs === 'approve') got = await waitAllowed(ask, (text) => tell('inNote', text));
  if (got.needs === 'agree') { if (await agreeFirst(got.name)) await enter(true); else tell('inNote', 'Hindi ka pumasok. Puwede kang bumalik kapag handa ka na.'); return; }
  if (got.needs === 'face') { tell('inNote', 'Tama ang password. Ipakita naman ang mukha o daliri mo.'); await byFace(); return; }
  if (got.needs) {
    $('idSecond').hidden = false;
    $('idCode').focus();
    tell('inNote', 'Tama ang password. Ilagay naman ang code mula sa authenticator app.');
    return;
  }
  $('idPassword').value = $('idCode').value = '';
  await welcome(got.until);
}
on('idForm', 'inNote', () => enter());
/* ---------- a new account ---------- */

onMe(showMe);
function side(create) {
  $('signIn').hidden = create;
  $('signUp').hidden = !create;
  $('hello').textContent = create ? 'Gumawa ng account' : 'Mag-sign in';
  $('helloSay').textContent = create ? 'Ang may-ari ng site ang magpapayag bago ka makapasok.' : 'Para sa may-ari at sa mga pinayagan.';
  $(create ? 'newName' : 'idName').focus();
}
$('toNew').addEventListener('click', () => { tell('newNote'); side(true); });
$('toIn').addEventListener('click', () => { tell('inNote'); side(false); });
on('newForm', 'newNote', async () => { const id = await sendNew(); side(false); $('idName').value = id; tell('inNote', SENT); });
on('guestOut', 'inNote', async () => { await askBox({ action: 'ownerOut' }); leave(); });

/* ---------- what somebody with an account sees ---------- */

function showMe(me) {
  showCardOf(me); $('hello').textContent = `Kumusta, ${me.name}`;
  $('faceState').textContent = me.keys.length ? (me.face ? 'Naka-on. Hindi sapat ang password lang.' : 'May naka-save na mukha o fingerprint.') : canFace ? 'Wala pa' : 'Hindi kaya ng browser na ito';
  $('faceState').classList.toggle('on', me.keys.length > 0); $('faceAdd').hidden = !canFace; $('faceOnly').checked = me.face; $('faceOnly').disabled = !me.keys.length;
  const line = (title, more, act) => { const li = make('li'); const words = make('span'); words.append(make('strong', title), make('small', more)); li.append(words, ...(act ? [act] : [])); return li; };
  $('faceKeys').replaceChildren(...me.keys.map((k) => { const off = Object.assign(make('button', 'Alisin'), { type: 'button' }); off.setAttribute('aria-label', `Alisin ang ${k.name}`); off.addEventListener('click', async () => { try { showMe((await askBox({ action: 'personKeyDrop', id: k.id })).me); } catch (error) { tell('faceNote', error.message, true); } }); return line(k.name, `Mula ${new Date(k.at).toLocaleDateString('fil-PH', { dateStyle: 'medium' })}`, off); }));
  $('dataList').replaceChildren(...me.devices.map((d) => line(d.model || d.who, [d.city || 'Hindi matukoy ang lungsod', new Date(d.at).toLocaleString('fil-PH', { dateStyle: 'medium', timeStyle: 'short' }), d.gps && 'may GPS'].filter(Boolean).join(', '))));
  $('placeOn').checked = me.place; if (!me.place) localStorage.removeItem('editor-share-place');
}
on('faceAdd', 'faceNote', async () => { showMe((await faceAdd()).me); tell('faceNote', 'Naka-save na. Sa susunod, mukha o daliri na lang ang kailangan.'); });
const flip = (id, note, work) => $(id).addEventListener('change', async () => { const box = $(id); const want = box.checked; box.disabled = true; tell(note, 'Sandali…'); try { showMe((await work(want)).me); tell(note, 'Na-save.'); } catch (error) { box.checked = !want; tell(note, error.message, true); } box.disabled = false; });
flip('faceOnly', 'faceNote', (want) => askBox({ action: 'personFace', on: want }));
flip('placeOn', 'dataNote', async (want) => askBox({ action: 'personPlace', on: want, device: await deviceName(), ...(want && { gps: await whereAmI() }) }).then((got) => { if (want) localStorage.setItem('editor-share-place', '1'); else localStorage.removeItem('editor-share-place'); return got; }));
on('passForm', 'passNote', async () => { await askBox({ action: 'personNewPass', old: $('passOld').value, password: $('passNew').value }); $('passForm').reset(); tell('passNote', 'Napalitan na. Na-sign out ang ibang device mo.'); });
on('leaveGo', 'dataNote', async () => { if (!confirm('Buburahin ang account mo at ang lahat ng tala tungkol dito. Hindi na ito maibabalik. Ituloy?')) return; await askBox({ action: 'personLeave' }); leave(); });

on('login', 'inNote', async () => {
  const code = $('code').value.trim();
  sessionStorage.setItem(PASSWORD, $('password').value);
  if (code) {
    const { until } = await askBox({ action: 'ownerCode', code, remember: $('stay').checked });
    $('password').value = $('code').value = '';
    if (until) return welcome(until);
    return show();
  }
  if (state.only) { sessionStorage.removeItem(PASSWORD); throw new Error('Ilagay din ang 6 na numero mula sa authenticator, o isang recovery code.'); }
  await askBox({ action: 'accounts' }); // is it the right password?
  sessionStorage.removeItem('owner-next'); // came to set up the profile
  $('password').value = '';
  await show();
});

/* ---------- the profile ---------- */

let info = null;
let crowd = []; // the accounts of others
const LINKS = [['control.html', 'Control', 'Mga user, device at mapa', 'security'], ['youtube.html', 'YouTube', 'Views at Flop report', 'analysis'], ['calendar.html', 'Content calendar', 'Mga post sa isang buwan', 'schedule'], ['settings.html', 'Settings', 'Mga account at AI key', 'it']];
function showOwner() {
  const waits = crowd.filter((p) => p.state === 'wait').length;
  showTop({ name: info.name || 'May-ari', about: info.about, photo: info.photo, face: info.face, cover: info.cover, robots: true, chip: 'May-ari', links: LINKS,
    facts: [['Email', info.email || 'Wala pa', Boolean(info.email)], ['Mga user', crowd.filter((p) => p.state !== 'wait').length], ['Naghihintay', waits], ['May-ari lang', info.only ? 'Naka-on' : 'Naka-off']],
    tabs: [['ako', 'Ako'], ['pasok', 'Pag-sign in'], ['ligtas', 'Seguridad'], ['tao', 'Mga user', waits]],
    steps: [{ name: 'User ID at password', done: Boolean(info.login), why: 'Ang site ang gagawa ng mahirap hulaan', go: 'pasok' }, { name: 'Fingerprint o mukha', done: info.keys.length > 0, why: 'Isang hawak lang para pumasok', go: 'pasok' }, { name: 'Google', done: info.ways.google, why: 'Isang pindot lang para pumasok', go: 'pasok' }, { name: 'Google Authenticator', done: info.guard, why: 'Daan mo kung mawala ang phone', go: 'settings.html#security' }, { name: 'May-ari lang', done: info.only, why: 'Hindi na sapat ang password', go: 'ligtas' }],
  }, async (what) => { info = await askBox({ action: 'ownerLook', ...what }); render(); });
}
const count = (ways) => Object.values(ways).filter(Boolean).length;
function render() {
  const { ways } = info;
  $('loginSay').textContent = info.login ? `User ID mo: ${info.login.id}. Ginawa noong ${new Date(info.login.at).toLocaleDateString('fil-PH', { dateStyle: 'medium' })}.` : 'Ang site ang gagawa ng User ID at mahirap hulaang password para sa iyo.';
  $('loginMake').textContent = info.login ? 'Gumawa ng bago' : 'Gumawa ng User ID at password';
  $('loginMake').classList.toggle('primary', !info.login);
  $('loginOff').hidden = !info.login;
  const named = info.name || 'May-ari';
  $('hello').textContent = `Kumusta, ${named}`;
  $('helloSay').textContent = info.only ? 'Ikaw at ang mga pinayagan mo lang ang makakagamit ng site na ito.' : count(ways) ? 'May sarili ka nang pag-sign in. Buksan ang “May-ari lang” para ikaw lang ang makapasok.' : 'Gumawa ng User ID at password para sa pag-sign in mo.';
  showOwner(); showCard({ who: 'owner', name: named, photo: info.photo, face: info.face });
  $('name').value = info.name;
  $('email').value = info.email; $('about').value = info.about;
  $('ways').hidden = $('only').hidden = !info.set;
  const say = (id, text, good) => { $(id).textContent = text; $(id).classList.toggle('on', Boolean(good)); };
  say('keyState', info.keys.length ? `${info.keys.length} device` : canKey ? 'Wala pa' : 'Hindi kaya ng browser na ito', info.keys.length);
  $('keyAdd').hidden = !canKey;
  say('googleState', ways.google ? 'Naka-on' : info.ready.google ? 'Handa nang ikabit' : 'Kailangan ng Client ID', ways.google);
  $('googleAdd').hidden = ways.google;
  $('googleAdd').textContent = info.ready.google ? 'Ikabit' : 'I-set up';
  $('googleOff').hidden = !ways.google;
  $('googleBack').value = info.back.google;
  say('facebookState', ways.facebook ? `Naka-on${info.facebookName ? `, ${info.facebookName}` : ''}` : info.ready.facebook ? 'Handa nang ikabit' : 'I-connect muna ang Facebook sa Settings', ways.facebook);
  $('facebookAdd').hidden = ways.facebook || !info.ready.facebook;
  $('facebookOff').hidden = !ways.facebook;
  $('keys').replaceChildren(...info.keys.map((k) => {
    const li = make('li');
    const words = make('span');
    words.append(make('strong', k.name), make('small', `Mula ${new Date(k.at).toLocaleDateString('fil-PH', { dateStyle: 'medium' })}`));
    const off = Object.assign(make('button', 'Alisin'), { type: 'button' });
    off.setAttribute('aria-label', `Alisin ang ${k.name}`);
    off.addEventListener('click', () => drop({ way: 'passkey', id: k.id }));
    li.append(words, off);
    return li;
  }));
  const steps = [['May email ng may-ari', info.set], ['May isang paraan ng pag-sign in o higit pa', count(ways) > 0], ['Naka-sign in ka ngayon gamit iyon', info.inside], ['Naka-on ang Google Authenticator, para may daan ka kung mawala ang phone', info.guard]];
  $('onlySteps').replaceChildren(...steps.map(([text, done]) => { const li = make('li', text, done ? 'done' : ''); li.prepend(make('span', done ? 'Ayos: ' : 'Kulang: ', 'sr')); return li; }));
  $('onlySteps').hidden = info.only;
  $('onlyGo').textContent = info.only ? 'Patayin ang May-ari lang' : 'Buksan ang May-ari lang';
  $('onlyGo').classList.toggle('primary', !info.only);
  $('onlyGo').disabled = !info.only && !steps.every(([, done]) => done);
  say('onlyState', info.only ? 'Naka-on' : 'Naka-off', info.only);
  $('outAll').hidden = !info.set;
  $('out').hidden = !info.inside;
}
// The accounts of others: those who wait come first.
async function showPeople(given) {
  let people = given;
  try { people ||= (await askBox({ action: 'people' })).people; } catch (error) { tell('crowdNote', error.message, true); return; }
  crowd = people; showOwner();
  const say = { wait: 'Humihingi ng pahintulot', in: 'Pinayagan', stop: 'Pinahinto' };
  $('crowdList').replaceChildren(...people.sort((a, b) => (a.state === 'in') - (b.state === 'in') || b.at - a.at).map((p) => {
    const li = make('li');
    const words = make('span');
    words.append(make('strong', p.name), make('small', `${p.id}, ${say[p.state]}`));
    const act = (text, how, main) => {
      const b = Object.assign(make('button', text, main ? 'primary' : ''), { type: 'button' });
      b.setAttribute('aria-label', `${text}: ${p.name}`);
      b.addEventListener('click', async () => {
        if (how === 'out' && p.state === 'in' && !confirm(`Alisin ang account ni ${p.name}? Hindi na makakapasok ang account na ito.`)) return;
        b.disabled = true;
        tell('crowdNote');
        try { const got = await askBox({ action: 'peopleSet', id: p.id, how }); await showPeople(got.people); tell('crowdNote', how === 'in' ? `Puwede nang pumasok si ${p.name}.` : `Natanggal ang account ni ${p.name}.`); } catch (error) { tell('crowdNote', error.message, true); b.disabled = false; }
      });
      return b;
    };
    li.append(words, ...(p.state === 'wait' ? [act('Payagan', 'in', true), act('Tanggihan', 'out')] : [act('Alisin', 'out')]));
    return li;
  }));
  if (!people.length) $('crowdList').append(make('li', 'Wala pang humihingi ng account.', 'none'));
}
async function drop(what, note = 'waysNote') {
  tell(note);
  try { info = await askBox({ action: 'ownerDrop', ...what }); render(); tell(note, 'Natanggal.'); return true; } catch (error) { tell(note, error.message, true); return false; }
}
function hideLogin() { $('newId').textContent = $('newPassword').textContent = ''; $('loginNew').hidden = true; $('loginMake').hidden = false; $('loginOff').hidden = !info.login; }
on('loginMake', 'loginNote', async () => {
  if (info.login && !confirm('Hindi na gagana ang lumang User ID at password, at masa-sign out ang ibang device. Ituloy?')) return;
  const made = await askBox({ action: 'ownerLoginNew' });
  info = made.info;
  remember(made.until);
  render();
  $('newId').textContent = made.id;
  $('newPassword').textContent = made.password;
  $('loginNew').hidden = false;
  $('loginMake').hidden = $('loginOff').hidden = true;
});
const pair = () => `User ID: ${$('newId').textContent}\nPassword: ${$('newPassword').textContent}`;
on('loginCopy', 'loginNote', async () => { await navigator.clipboard.writeText(pair()); tell('loginNote', 'Nakopya. I-paste ito sa ligtas na lugar.'); });
on('loginFile', 'loginNote', async () => {
  const link = Object.assign(make('a'), { href: URL.createObjectURL(new Blob([`Eksena\n${location.origin}\n${pair()}\n`], { type: 'text/plain' })), download: 'eksena-login.txt' });
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 10e3);
  tell('loginNote', 'Nasa Downloads na. Huwag itong ipasa sa iba.');
});
on('loginDone', 'loginNote', async () => { hideLogin(); tell('loginNote', 'Sa susunod, ito na ang gamitin mo sa pag-sign in.'); });
on('loginOff', 'loginNote', async () => {
  if (confirm('Alisin ang User ID at password?') && await drop({ way: 'login' }, 'loginNote')) hideLogin();
});
const save = async (more = {}) => { info = await askBox({ action: 'ownerSave', email: $('email').value, name: $('name').value, about: $('about').value, face: info.face, ...more }); render(); };
on('aboutForm', 'aboutNote', async () => { await save(); tell('aboutNote', count(info.ways) ? 'Na-save.' : 'Na-save. Magdagdag ngayon ng paraan ng pag-sign in.'); });
on('keyAdd', 'waysNote', async () => {
  const made = await askBox({ action: 'ownerKeyNew' });
  const got = await navigator.credentials.create({ publicKey: {
    challenge: unpack(made.challenge), rp: { id: made.site, name: 'Eksena' }, user: { id: unpack(made.user), name: made.email, displayName: info.name || made.email },
    pubKeyCredParams: [-7, -257].map((alg) => ({ type: 'public-key', alg })), timeout: 60e3, attestation: 'none', excludeCredentials: made.keys.map((id) => ({ type: 'public-key', id: unpack(id) })),
    authenticatorSelection: { residentKey: 'preferred', userVerification: 'required' },
  } });
  info = await askBox({ action: 'ownerKeyAdd', id: pack(got.rawId), client: pack(got.response.clientDataJSON), auth: pack(got.response.getAuthenticatorData()), key: pack(got.response.getPublicKey()) });
  remember(info.until);
  render();
  tell('waysNote', 'Naka-save na. Sa susunod, daliri o mukha na lang ang kailangan sa device na ito.');
});
for (const way of ['google', 'facebook']) {
  on(`${way}Add`, 'waysNote', async () => {
    if (!info.ready[way]) { $('googleSetup').open = true; $('googleSetup').scrollIntoView({ block: 'nearest' }); return; }
    location.href = (await askBox({ action: 'ownerLink', way })).url; });
  $(`${way}Off`).addEventListener('click', () => drop({ way }));
}
on('googleForm', 'waysNote', async () => {
  await save({ googleId: $('googleId').value.trim(), googleKey: $('googleKey').value.trim() });
  $('googleKey').value = '';
  location.href = (await askBox({ action: 'ownerLink', way: 'google' })).url;
});
$('googleCopy').addEventListener('click', () => navigator.clipboard.writeText($('googleBack').value).then(() => tell('waysNote', 'Nakopya ang link.'), () => $('googleBack').select()));
on('onlyGo', 'onlyNote', async () => {
  if (!info.only && !confirm('Pagkatapos nito, hindi na sapat ang password. Papasok ka na gamit ang User ID, Google, Facebook, fingerprint o mukha. Ituloy?')) return;
  info = await askBox({ action: 'ownerOnly', on: !info.only });
  render();
  tell('onlyNote', info.only ? 'Naka-on. Ikaw at ang mga pinayagan mo lang ang makakapasok. Tuloy pa rin ang 24/7.' : 'Naka-off. Puwede na ulit ang password.');
});
on('out', 'outNote', async () => { await askBox({ action: 'ownerOut' }); leave(); });
on('outAll', 'outNote', async () => { await askBox({ action: 'ownerEnd' }); leave(); });
function leave() { remember(0); sessionStorage.removeItem(PASSWORD); location.reload(); }

/* ---------- what is shown ---------- */

async function show() {
  state = await askBox({ action: 'ownerState' });
  if (state.inside && !(Number(localStorage.getItem('editor-owner')) > Date.now())) remember(Date.now() + MONTH); // back from Google or Facebook; the cookie decides how long it really lasts
  if (!state.inside && !state.person && sessionStorage.getItem(PASSWORD) === OWNER) remember(0);
  const may = state.inside || (!state.only && !state.person && Boolean(sessionStorage.getItem(PASSWORD)));
  $('inKey').hidden = !state.ways.passkey || !canKey;
  $('inFace').hidden = !canFace;
  const ways = document.querySelectorAll('.g-way'); ways.forEach((box, i) => { box.hidden = !state.google; if (state.google && !box.children.length) box.append(googleButton('Magpatuloy gamit ang Google', (text, bad) => tell(i ? 'newNote' : 'inNote', text, bad), { remember: () => $('stay').checked }), make('p', 'o kaya')); });
  $('inFacebook').hidden = !state.ways.facebook;
  $('byPassword').open = !count(state.ways) && !state.google;
  $('byPasswordSay').textContent = state.only ? 'Password at code ng authenticator' : 'Gamit ang password ng editor';
  if (may) {
    try { info = await askBox({ action: 'ownerInfo' }); } catch (error) { tell('inNote', error.message, true); info = null; }
  } else info = null;
  $('signIn').hidden = Boolean(info || state.person);
  $('signUp').hidden = true;
  $('mine').hidden = !info;
  $('guest').hidden = !state.person;
  if (!info && !state.person) hideTop();
  if (info) { render(); await showPeople(); } else if (state.person) { $('hello').textContent = `Kumusta, ${state.person}`; $('helloSay').textContent = 'Naka-sign in ka na.'; askBox({ action: 'personState' }).then((r) => showMe(r.me)).catch((error) => tell('dataNote', error.message, true)); } else { $('hello').textContent = 'Mag-sign in'; $('helloSay').textContent = state.google ? 'Google, o User ID at password. Ang may-ari ng site ang nagpapayag sa bawat bagong account.' : state.only ? 'May-ari lang ang puwedeng pumasok.' : count(state.ways) ? 'Para sa may-ari ng site na ito.' : 'Unang beses? Ilagay ang password ng editor. Pagkatapos, bibigyan ka ng site ng sarili mong User ID at password.'; }
}
const came = location.hash.slice(1);
if (Object.hasOwn(NOTES, came)) window.history.replaceState(null, '', location.pathname);
await show().catch((error) => { $('signIn').hidden = false; tell('inNote', error.message, true); });
if (came === 'google') { // back from Google with an account that is not the owner's
  window.history.replaceState(null, '', location.pathname); const inside = Boolean(state.person); const say = (text, bad) => { const id = inside ? 'cardNote' : 'inNote'; tell(id, text, bad); $(id).scrollIntoView({ block: 'center' }); };
  try { const got = await finishGoogle(say); if (got?.until) await welcome(got.until); else if (got?.me) { showMe(got.me); say('Nakakabit na ang Google. Sa susunod, isang pindot na lang.'); } else if (got?.face) { say('Tama ang Google account. Ipakita naman ang mukha o daliri mo.'); if (canFace) await byFace(); } } catch (error) { say(error.name === 'NotAllowedError' ? 'Pindutin ang Fingerprint o mukha ng user para ituloy.' : error.message, true); }
}
if (location.hash === '#bago' && !$('signIn').hidden) side(true);
if (state.inside && sessionStorage.getItem('owner-next')) await welcome(Date.now() + MONTH); // signed in, so on to the page that asked for it
if (NOTES[came] && info) openTab('pasok');
if (NOTES[came]) tell(info ? 'waysNote' : 'inNote', ...NOTES[came]);
