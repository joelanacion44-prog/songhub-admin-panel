// Runs first on every page: a signed-in owner does not have to type the password. The sign-in itself is a cookie that no script can read;
// what is kept here only says until when it lasts. publish.js and the others send "@owner" where the password goes.
const PASSWORD = 'editor-password';
const UNTIL = 'editor-owner';
export const OWNER = '@owner';
export function remember(until) {
  if (until) { localStorage.setItem(UNTIL, until); sessionStorage.setItem(PASSWORD, OWNER); return; }
  localStorage.removeItem(UNTIL);
  sessionStorage.removeItem('editor-role');
  if (sessionStorage.getItem(PASSWORD) === OWNER) sessionStorage.removeItem(PASSWORD);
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
window.fetch = async (...given) => {
  const response = await plain(...given);
  if (response.status === 429 && response.headers.get('x-wait')) { // the password was not looked at, so it is asked again
    if (sessionStorage.getItem(PASSWORD) !== OWNER) sessionStorage.removeItem(PASSWORD);
    if (response.headers.get('x-share-place')) askPlace();
  }
  if (response.status === 401 && response.headers.get('x-owner-only')) {
    remember(0);
    askOwner((await response.clone().json().catch(() => ({}))).error || 'Mag-sign in sa Profile.');
  }
  return response;
};

// The Security page shows from which city the site was opened. Once per visit, and never for a device that already got in.
if (window.top === window && sessionStorage.getItem(PASSWORD) !== OWNER && !sessionStorage.getItem('visit-told')) {
  sessionStorage.setItem('visit-told', '1');
  navigator.sendBeacon?.('/api/box', new Blob([JSON.stringify({ action: 'siteOpen', page: location.pathname.split('/').pop().replace('.html', '') || 'home' })], { type: 'application/json' }));
}

// Who is here: { inside: the owner, person: the name of somebody with an account }. The pages of the owner are not in the menu of anybody else;
// the server refuses them too, so this is only about what is shown.
let asked = null; let present_ = false;
const mark = (who) => { sessionStorage.setItem('editor-role', who); document.documentElement.dataset.role = who; };
export async function role(fresh = false) {
  if (!asked || fresh) asked = plain('/api/box', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action: 'ownerState' }) }).then((r) => { if (!r.ok) throw new Error('state'); return r.json(); });
  const state = await asked.catch((error) => { asked = null; throw error; });
  mark(state.inside ? 'owner' : state.person ? 'person' : 'none');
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

// Beside every question for the password: the other way in.
if (here) for (const form of document.querySelectorAll('#login, #passwordDialog form')) {
  const link = Object.assign(document.createElement('a'), { href: 'profile.html', target: '_top', className: 'as-owner', textContent: 'Mag-sign in gamit ang User ID' });
  link.addEventListener('click', toProfile);
  form.append(link);
}
