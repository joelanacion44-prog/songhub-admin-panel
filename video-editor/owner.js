// Runs first on every page: a signed-in owner does not have to type the password. The sign-in itself is a cookie that no script can read;
// what is kept here only says until when it lasts. publish.js and the others send "@owner" where the password goes.
const PASSWORD = 'editor-password';
const UNTIL = 'editor-owner';
const DEVICE = 'editor-device'; // until when this device is known to the server; the proof itself is a cookie that no script can read
const isKnown = () => Number(localStorage.getItem(DEVICE)) > Date.now();
const forget = () => localStorage.removeItem(DEVICE);
export const OWNER = '@owner';
export function remember(until) {
  if (until - Date.now() > 2 * 864e5) keepDevice(OWNER); // an owner who asked to stay signed in is not asked for a password here either, even while the storage is closed
  if (until) { localStorage.setItem(UNTIL, until); sessionStorage.removeItem('me-card'); sessionStorage.setItem(PASSWORD, OWNER); return; }
  localStorage.removeItem(UNTIL);
  sessionStorage.removeItem('editor-role'); sessionStorage.removeItem('me-card');
  if (sessionStorage.getItem(PASSWORD) === OWNER) sessionStorage.removeItem(PASSWORD);
  if (isKnown() && !sessionStorage.getItem(PASSWORD)) sessionStorage.setItem(PASSWORD, OWNER);
}
if (Number(localStorage.getItem(UNTIL)) > Date.now()) { if (!sessionStorage.getItem(PASSWORD)) sessionStorage.setItem(PASSWORD, OWNER); } else remember(0);

const here = !location.pathname.endsWith('/profile.html');
const toProfile = () => { if (window.top === window) sessionStorage.setItem('owner-next', location.pathname + location.hash); };
function askOwner(text) {
  if (!here || document.getElementById('ownerDialog')) return;
  const box = Object.assign(document.createElement('dialog'), { id: 'ownerDialog' });
  const title = Object.assign(document.createElement('h2'), { textContent: 'Para sa may-ari', id: 'ownerTitle' });
  box.setAttribute('aria-labelledby', title.id);
  const actions = Object.assign(document.createElement('div'), { className: 'actions' });
  const go = Object.assign(document.createElement('a'), { className: 'button primary', href: 'profile.html', target: '_top', textContent: 'Mag-sign in' });
  go.addEventListener('click', toProfile);
  const no = Object.assign(document.createElement('button'), { type: 'button', textContent: 'Isara' });
  no.addEventListener('click', () => box.close());
  const create = Object.assign(document.createElement('a'), { className: 'button', href: 'profile.html#bago', target: '_top', textContent: 'Gumawa ng account' });
  actions.append(go, create, no);
  box.append(title, Object.assign(document.createElement('p'), { textContent: text }), actions);
  box.addEventListener('close', () => box.remove());
  document.body.append(box);
  box.showModal();
}
// After three wrong passwords the server wants to know where the device is. It is a question: without a yes nothing is sent, and the wait stays.
function askPlace() {
  if (document.getElementById('placeDialog')) return;
  const box = Object.assign(document.createElement('dialog'), { id: 'placeDialog' });
  const title = Object.assign(document.createElement('h2'), { textContent: 'Tatlong beses nang mali', id: 'placeTitle' });
  box.setAttribute('aria-labelledby', title.id);
  const text = Object.assign(document.createElement('p'), { textContent: 'Para makasubok ulit ngayon, ibahagi ang GPS ng device na ito. Makikita ito ng may-ari ng site at itatago nang 30 araw. Kung ayaw mo, maghintay ng 10 minuto.' });
  const note = document.createElement('p');
  note.setAttribute('role', 'status');
  const actions = Object.assign(document.createElement('div'), { className: 'actions' });
  const yes = Object.assign(document.createElement('button'), { type: 'button', className: 'primary', textContent: 'Ibahagi ang lokasyon' });
  const no = Object.assign(document.createElement('button'), { type: 'button', textContent: 'Maghihintay ako' });
  no.addEventListener('click', () => box.close());
  yes.addEventListener('click', async () => {
    yes.disabled = true;
    note.textContent = 'Kinukuha ang lokasyon…';
    try {
      const { coords } = await new Promise((done, stop) => { if (!navigator.geolocation) stop(new Error('Walang GPS ang browser na ito.')); else navigator.geolocation.getCurrentPosition(done, (e) => stop(new Error(e.code === 1 ? 'Hindi pinayagan ang lokasyon. Maghintay ng 10 minuto, o payagan ito sa kandado sa tabi ng address.' : 'Hindi makuha ang lokasyon. Buksan ang GPS at subukan ulit.')), { enableHighAccuracy: true, timeout: 20000 }); });
      const answer = await plain('/api/box', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action: 'placeShare', lat: coords.latitude, lon: coords.longitude, within: coords.accuracy }) });
      if (!answer.ok) throw new Error((await answer.json().catch(() => ({}))).error || 'Hindi naipadala. Subukan ulit.');
      text.textContent = 'Salamat. Puwede mo nang subukan ulit ang password.';
      note.textContent = '';
      yes.remove();
      no.textContent = 'Isara';
    } catch (error) { note.textContent = error instanceof TypeError ? 'Hindi maabot ang server. I-check ang internet.' : error.message; yes.disabled = false; }
  });
  actions.append(yes, no);
  box.append(title, text, note, actions);
  box.addEventListener('close', () => box.remove());
  document.body.append(box);
  box.showModal();
}
// Every page calls the server in its own way, so the answer "only the owner" is caught in one place.
const plain = window.fetch.bind(window);
// While the storage of the site is closed nobody can say who the owner is, but the password of the editor still opens what touches no account. It is asked for once, and the work that waited goes on by itself.
// "Ako ang may-ari": the right password makes this device known, and from then on it is not asked for here.
function keepBox(on) { const label = Object.assign(document.createElement('label'), { className: 'keep-device' }); const box = Object.assign(document.createElement('input'), { type: 'checkbox', checked: on }); label.append(box, Object.assign(document.createElement('span'), { textContent: 'Ako ang may-ari. Huwag nang itanong ang password sa device na ito' })); return { label, box }; }
async function keepDevice(password) {
  try { const r = await plain('/api/box', { method: 'POST', headers: { 'content-type': 'application/json', 'x-editor-password': encodeURIComponent(password) }, body: JSON.stringify({ action: 'deviceKeep' }) }); if (!r.ok) return false; const { until } = await r.json(); if (!until) return false; localStorage.setItem(DEVICE, until); return true; } catch { return false; }
}
window.ownerDevice = { known: isKnown, async drop() { await plain('/api/box', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action: 'deviceDrop' }) }); forget(); if (!(Number(localStorage.getItem(UNTIL)) > Date.now())) sessionStorage.removeItem(PASSWORD); } };
let asking = null; let refused = false;
function askKey(sure = false) { // sure: somebody has just pressed a button; otherwise a no counts until the page is opened again
  if (sessionStorage.getItem(PASSWORD) && sessionStorage.getItem(PASSWORD) !== OWNER) return Promise.resolve(true); if (asking) return asking; if (refused && !sure) return Promise.resolve(false);
  if (isKnown() && sure) return Promise.resolve(true); // the device of the owner is not asked
  asking = new Promise((done) => {
    const box = Object.assign(document.createElement('dialog'), { id: 'keyDialog' }); const make = (tag, props = {}) => Object.assign(document.createElement(tag), props); const title = make('h2', { textContent: 'Ilagay ang password ng editor', id: 'keyTitle' }); box.setAttribute('aria-labelledby', title.id);
    const form = make('form'); const field = make('input', { type: 'password', required: true, autocomplete: 'current-password', autocapitalize: 'none', spellcheck: false }); const label = make('label', { textContent: 'Password ng editor' }); label.append(field); const say = make('p'); say.setAttribute('role', 'alert'); const row = make('div', { className: 'actions' }); const go = make('button', { type: 'submit', className: 'primary', textContent: 'Ituloy' }); const no = make('button', { type: 'button', textContent: 'Huwag muna' }); row.append(go, no); const mine = keepBox(true); form.append(label, mine.label, say, row);
    let ok = false; no.addEventListener('click', () => box.close()); box.addEventListener('close', () => { box.remove(); asking = null; refused = !ok; done(ok); });
    form.addEventListener('submit', async (event) => {
      event.preventDefault(); go.disabled = true; say.textContent = 'Tinitingnan…';
      try { const { status } = await plain('/api/script', { method: 'POST', headers: { 'content-type': 'application/json', 'x-editor-password': encodeURIComponent(field.value) }, body: '{}' }); if (status === 400) { ok = true; sessionStorage.setItem(PASSWORD, field.value); if (mine.box.checked) await keepDevice(field.value); box.close(); return; } say.textContent = status === 401 ? 'Mali ang password.' : status === 429 ? 'Maraming maling subok. Maghintay ng 10 minuto.' : 'Hindi makapasok ngayon. Subukan ulit mamaya.'; } catch { say.textContent = 'Hindi maabot ang server. I-check ang internet.'; }
      go.disabled = false;
    });
    box.append(title, make('p', { textContent: 'Sarado ang lalagyan ng mga account, kaya hindi gumagana ang pag-sign in. Sa password na ito, tuloy ang AI: script, title, hashtags at SEO.' }), form); document.body.append(box); box.showModal();
  });
  return asking;
}
window.askEditorKey = askKey;
// A page inside another one is often out of sight, so the outer page asks.
const askAbove = () => { try { return (window.top.askEditorKey || askKey)(); } catch { return askKey(); } };
window.fetch = async (...given) => {
  let response = await plain(...given);
  if (response.status === 503 && response.headers.get('x-storage-closed') && !String(given[0]).includes('api/box') && typeof given[0] === 'string') {
    const sent = new Headers(given[1]?.headers); if (isKnown()) forget(); // the server does not know it any more: the password was changed
    if (sent.get('x-editor-password') === encodeURIComponent(OWNER) && await askAbove() && !given[1]?.signal?.aborted) { sent.set('x-editor-password', encodeURIComponent(sessionStorage.getItem(PASSWORD))); response = await plain(given[0], { ...given[1], headers: sent }); }
  }
  if (response.status === 429 && response.headers.get('x-wait')) { // the password was not looked at, so it is asked again
    if (sessionStorage.getItem(PASSWORD) !== OWNER) sessionStorage.removeItem(PASSWORD);
    if (response.headers.get('x-share-place')) askPlace();
  }
  if (response.headers.get('x-blocked')) shut(response.headers.get('x-blocked'));
  if (response.ok && String(given[1]?.body || '').includes('"ownerOut"')) forget();
  if (response.status === 401 && response.headers.get('x-owner-only')) {
    if (String(given[0]).includes('/api/') && !String(given[0]).includes('api/box')) forget(); // even for the AI it is not enough
    remember(0);
    askOwner((await response.clone().json().catch(() => ({}))).error || 'Mag-sign in sa Profile.');
  }
  return response;
};

// Kept out: blocked, or the site is closed for a while. The Profile page stays open, because the owner signs in there.
const SHUT = { block: ['Naka-block ka sa site na ito', 'Hindi makakapasok ang internet na gamit mo. Kung mali ito, makipag-usap sa may-ari ng site.'], closed: ['Sarado muna ang site', 'Isinara ito ng may-ari pansamantala. Bumalik ka mamaya.'], copy: ['Kopya lang ito', 'Hindi ito ang tunay na site, kaya hindi ito gumagana. Huwag ilagay rito ang password mo.'] };
function shut(how) {
  if (!SHUT[how] || document.getElementById('shutOut') || (how !== 'copy' && !here)) return;
  const wall = Object.assign(document.createElement('div'), { id: 'shutOut' }); wall.setAttribute('role', 'alertdialog'); wall.setAttribute('aria-labelledby', 'shutTitle');
  wall.append(Object.assign(document.createElement('h1'), { id: 'shutTitle', textContent: SHUT[how][0] }), Object.assign(document.createElement('p'), { textContent: SHUT[how][1] }));
  if (how !== 'copy') wall.append(Object.assign(document.createElement('a'), { className: 'button', href: 'profile.html', target: '_top', textContent: 'Ako ang may-ari' }));
  for (const el of document.body.children) el.inert = true;
  document.body.append(wall);
}
// The pages work on the site itself and on a computer of the owner. Anywhere else the server there has to say that it is the real one.
if (!['video-caption-editor-fawn.vercel.app', 'localhost', '127.0.0.1'].includes(location.hostname)) {
  plain('/api/box', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action: 'siteHere' }) }).then((r) => (r.ok ? r.json() : {})).catch((error) => (error instanceof TypeError ? { here: true } : {})).then((got) => { if (!got.here) shut('copy'); });
}
// The site was renewed while this page was open: an old page cannot load the new parts. Just opened, it loads again by itself; otherwise the user chooses when.
const began = Date.now();
const STALE = /dynamically imported module|does not provide an export|importing a module script failed|error loading dynamically/i;
function newer() {
  if (document.getElementById('newSite')) return;
  const bar = Object.assign(document.createElement('div'), { id: 'newSite' }); bar.setAttribute('role', 'status');
  const go = Object.assign(document.createElement('button'), { type: 'button', textContent: 'I-refresh' }); go.addEventListener('click', () => location.reload());
  bar.append(Object.assign(document.createElement('span'), { textContent: 'May bagong bersyon ang site. Tapusin ang ginagawa, tapos i-refresh.' }), go); document.body.append(bar);
}
function stale(text) {
  if (!STALE.test(text) || document.getElementById('newSite')) return;
  if (Date.now() - began < 6000 && Date.now() - Number(sessionStorage.getItem('fresh-at') || 0) > 60e3) { sessionStorage.setItem('fresh-at', Date.now()); location.reload(); return; }
  newer();
}
// A phone keeps a page open for days. When it is looked at again, the site is asked whether it was renewed since; the owner decides when to open the new one.
if (window.top === window && !sessionStorage.getItem('editor-cloud')) {
  let mine = ''; let last = 0; const ask = async () => { last = Date.now(); const r = await plain('/api/box', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action: 'siteHere' }) }); return r.ok ? (await r.json()).v || '' : ''; };
  const look = () => ask().then((v) => { if (!v) return; if (!mine) { mine = v; return; } if (v !== mine) newer(); }).catch(() => {});
  setTimeout(look, 5000); document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - last > 2 * 60e3) look(); }); setInterval(() => { if (!document.hidden && Date.now() - last > 15 * 60e3) look(); }, 60e3);
}
addEventListener('unhandledrejection', (e) => stale(String(e.reason?.message || e.reason)));
addEventListener('error', (e) => stale(String(e.message || '')));

// The Security page shows from which city the site was opened. Once per visit, and never for a device that already got in.
if (window.top === window && sessionStorage.getItem(PASSWORD) !== OWNER && (!sessionStorage.getItem('visit-told') || sessionStorage.getItem('shut-out'))) {
  sessionStorage.setItem('visit-told', '1');
  plain('/api/box', { method: 'POST', keepalive: true, headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action: 'siteOpen', page: location.pathname.split('/').pop().replace('.html', '') || 'home' }) }).then((r) => (r.status === 200 ? r.json() : {})).then(({ blocked }) => { if (blocked) { sessionStorage.setItem('shut-out', blocked); shut(blocked); } else sessionStorage.removeItem('shut-out'); }).catch(() => {});
}

// Who is here: { inside: the owner, person: the name of somebody with an account }. The pages of the owner are not in the menu of anybody else;
// the server refuses them too, so this is only about what is shown.
let asked = null; let present_ = false;
const mark = (who) => { sessionStorage.setItem('editor-role', who); document.documentElement.dataset.role = who; };
export async function role(fresh = false) {
  if (!asked || fresh) asked = plain('/api/box', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action: 'ownerState' }) }).then((r) => { if (!r.ok) throw new Error('state'); return r.json(); });
  const state = await asked.catch((error) => { asked = null; throw error; });
  if (state.blocked) shut(state.blocked);
  mark(state.inside || (isKnown() && !state.person) ? 'owner' : state.person ? 'person' : 'none');
  present();
  return state;
}
const signed = sessionStorage.getItem(PASSWORD);
document.documentElement.dataset.role = signed && signed !== OWNER ? 'owner' : signed ? sessionStorage.getItem('editor-role') || 'owner' : 'none';
if (signed === OWNER && !sessionStorage.getItem('editor-role')) role().then(present, () => {}); else present();
// Somebody with an account: the page is open, and a screen may be asked for.
function present() { if (present_ || window.top !== window || document.documentElement.dataset.role !== 'person') return; present_ = true; import('./presence.js').catch((error) => console.warn(error)); }

// The menu says how to get in as long as nobody is signed in.
if (sessionStorage.getItem(PASSWORD) !== OWNER) {
  const entry = document.querySelector('.site a[href="profile.html"]');
  if (entry) entry.querySelector('strong').textContent = 'Mag-sign in o gumawa ng account';
}

import('./show-pass.js').catch((error) => console.warn(error)); // an eye beside every password
import('./avatar.js').catch((error) => console.warn(error)); // who is signed in, in the corner

// Beside every question for the password: the other way in.
if (here) for (const form of document.querySelectorAll('#login, #passwordDialog form')) {
  const link = Object.assign(document.createElement('a'), { href: 'profile.html', target: '_top', className: 'as-owner', textContent: 'Mag-sign in gamit ang User ID' });
  link.addEventListener('click', toProfile);
  if (location.pathname.endsWith('/profile.html')) { form.append(link); continue; }
  const keep = keepBox(false); const field = form.querySelector('input[type=password]'); (form.querySelector('.actions') || form.querySelector('button:not(.pass-eye)'))?.before(keep.label); form.addEventListener('submit', (e) => { if (keep.box.checked && field?.value && e.submitter?.value !== 'cancel') keepDevice(field.value); });
  form.append(link);
}

// Opened as an app, some phones count the bars of the system into the height of a page, and what stands at the bottom falls off the screen.
// What is fixed to all four sides knows the real height; when the two are not the same, the pages use that one (--full).
{
  const real = document.createElement('i'); const told = document.createElement('i'); const looks = { position: 'fixed', left: '0', width: '0', visibility: 'hidden', pointerEvents: 'none' }; Object.assign(real.style, looks, { top: '0', bottom: '0' }); Object.assign(told.style, looks, { top: '0', height: '100dvh' });
  const check = () => { const h = real.offsetHeight; if (h > 200 && Math.abs(told.offsetHeight - h) > 4) document.documentElement.style.setProperty('--full', `${h}px`); else document.documentElement.style.removeProperty('--full'); };
  document.body.append(real, told); check(); new ResizeObserver(check).observe(real); addEventListener('resize', check); addEventListener('pageshow', check);
}
