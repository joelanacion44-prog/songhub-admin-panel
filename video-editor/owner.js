// Runs first on every page: a signed-in owner does not have to type the password. The sign-in itself is a cookie that no script can read;
// what is kept here only says until when it lasts. publish.js and the others send "@owner" where the password goes.
const PASSWORD = 'editor-password';
const UNTIL = 'editor-owner';
export const OWNER = '@owner';
export function remember(until) {
  if (until) { localStorage.setItem(UNTIL, until); sessionStorage.setItem(PASSWORD, OWNER); return; }
  localStorage.removeItem(UNTIL);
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
  actions.append(go, no);
  box.append(title, Object.assign(document.createElement('p'), { textContent: text }), actions);
  box.addEventListener('close', () => box.remove());
  document.body.append(box);
  box.showModal();
}
// Every page calls the server in its own way, so the answer "only the owner" is caught in one place.
const plain = window.fetch.bind(window);
window.fetch = async (...given) => {
  const response = await plain(...given);
  if (response.status === 401 && response.headers.get('x-owner-only')) {
    remember(0);
    askOwner((await response.clone().json().catch(() => ({}))).error || 'Mag-sign in sa Profile.');
  }
  return response;
};

// The menu says how to get in as long as nobody is signed in.
if (sessionStorage.getItem(PASSWORD) !== OWNER) {
  const entry = document.querySelector('.site a[href="profile.html"]');
  if (entry) entry.querySelector('strong').textContent = 'Mag-sign in';
}

// Beside every question for the password: the other way in.
if (here) for (const form of document.querySelectorAll('#login, #passwordDialog form')) {
  const link = Object.assign(document.createElement('a'), { href: 'profile.html', target: '_top', className: 'as-owner', textContent: 'Mag-sign in gamit ang User ID' });
  link.addEventListener('click', toProfile);
  form.append(link);
}
