// The account on the home page: making one, signing in, and what somebody who is signed in sees instead.
import { agreeFirst, canFace, deviceName, faceIn, plainError, sendNew, SENT, waitAllowed } from './account.js';
import { googleButton } from './google-in.js';
import { remember, role } from './owner.js';
import { askBox } from './publish.js';

const $ = (id) => document.getElementById(id);
const tell = (text = '', bad = false) => { $('joinNote').textContent = text; $('joinNote').classList.toggle('bad', bad); };
const busy = (id, work) => $(id).addEventListener($(id).tagName === 'FORM' ? 'submit' : 'click', async (event) => {
  event.preventDefault(); const b = event.submitter || event.currentTarget; tell(); b.disabled = true;
  try { await work(); } catch (error) { console.warn(error); tell(plainError(error), true); }
  b.disabled = false;
});
function side(create) {
  const short = !$('joinOther').hidden; $('newForm').hidden = short || !create; $('inForm').hidden = short || create; // with Google one button is enough at first
  $('tabNew').setAttribute('aria-selected', create); $('tabIn').setAttribute('aria-selected', !create);
}
$('joinOther').addEventListener('click', () => { $('joinOther').hidden = true; const create = $('tabNew').getAttribute('aria-selected') === 'true'; side(create); $(create ? 'newName' : 'inName').focus(); });
$('tabNew').addEventListener('click', () => { tell(); side(true); });
$('tabIn').addEventListener('click', () => { tell(); side(false); });
for (const b of document.querySelectorAll('[data-join]')) b.addEventListener('click', () => { side(b.dataset.join === 'new'); $('account').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth', block: 'start' }); ($('joinOther').hidden ? $(b.dataset.join === 'new' ? 'newName' : 'inName') : $('joinGoogle').querySelector('button')).focus({ preventScroll: true }); });
busy('newForm', async () => { const id = await sendNew(); side(false); $('inName').value = id; $('joinOther').hidden = true; side(false); tell(SENT); });
async function inside(until) { remember(until); await show(true); tell(); }
async function face() { const got = await faceIn($('inStay').checked); await inside(got.until); }
$('inFace').hidden = !canFace;
busy('inFace', face);
async function enter(agree = false) {
  const device = await deviceName(); const ask = () => askBox({ action: 'ownerLogin', id: $('inName').value, password: $('inPass').value, code: $('inCode').value.trim(), remember: $('inStay').checked, device, agree });
  let got = await ask(); if (got.needs === 'approve') got = await waitAllowed(ask, tell);
  if (got.needs === 'agree') { if (await agreeFirst(got.name)) await enter(true); else tell('Hindi ka pumasok. Puwede kang bumalik kapag handa ka na.'); return; }
  if (got.needs === 'code') { $('inSecond').hidden = false; $('inCode').focus(); tell('Tama ang password. Ilagay naman ang code mula sa authenticator app.'); return; }
  if (got.needs === 'face') { tell('Tama ang password. Ipakita naman ang mukha o daliri mo.'); await face(); return; }
  $('inPass').value = $('inCode').value = ''; await inside(got.until);
}
busy('inForm', () => enter());
busy('meOut', async () => { await askBox({ action: 'ownerOut' }); remember(0); sessionStorage.removeItem('editor-password'); location.reload(); });

const greeting = () => { const h = new Date().getHours(); return h < 5 || h >= 18 ? 'Magandang gabi' : h < 12 ? 'Magandang umaga' : 'Magandang hapon'; };
async function show(fresh = false) {
  const state = await role(fresh);
  const known = Boolean(state.inside || state.person);
  $('join').hidden = known; $('me').hidden = !known;
  for (const b of document.querySelectorAll('[data-join]')) b.hidden = known;
  if (!known) { if (state.google && !$('joinGoogle').children.length) { $('joinGoogle').append(googleButton('Magpatuloy gamit ang Google', tell, { remember: () => $('inStay').checked }), Object.assign(document.createElement('p'), { textContent: 'o kaya' })); $('joinGoogle').hidden = false; $('joinOther').hidden = false; side($('tabNew').getAttribute('aria-selected') === 'true'); } return; }
  $('meName').textContent = `${greeting()}, ${state.inside ? state.name || 'May-ari' : state.person}`;
  $('meSay').textContent = state.inside ? 'Ito ang lagay ng site mo ngayon.' : 'Ano ang gagawin mo ngayon?';
  $('meProfile').textContent = state.inside ? 'Profile' : 'Profile ko';
  if (state.inside) (await import('./home-owner.js')).start();
}
if (window.top === window) await show().catch((error) => console.warn(error));
