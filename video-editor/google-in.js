// Signing in with Google, for everybody: the button, and what happens when Google sends the person back to the Profile page.
import { deviceName, PRIVACY, waitAllowed } from './account.js';
import { askBox } from './publish.js';

const make = (tag, className = '', text = '') => Object.assign(document.createElement(tag), { className, textContent: text });
const G = '<svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.500c3.540 0 6.710 1.220 9.210 3.600l6.850-6.850C35.900 2.380 30.470 0 24 0 14.620 0 6.510 5.380 2.560 13.220l7.980 6.190C12.430 13.720 17.740 9.500 24 9.500z"/><path fill="#4285F4" d="M46.980 24.550c0-1.570-.15-3.090-.38-4.550H24v9.020h12.940c-.58 2.960-2.260 5.480-4.780 7.180l7.730 6c4.510-4.180 7.090-10.360 7.090-17.650z"/><path fill="#FBBC05" d="M10.530 28.590c-.48-1.450-.76-2.990-.76-4.590s.27-3.140.76-4.590l-7.980-6.190C.92 16.460 0 20.120 0 24c0 3.880.92 7.540 2.560 10.780l7.970-6.190z"/><path fill="#34A853" d="M24 48c6.480 0 11.930-2.130 15.890-5.810l-7.730-6c-2.150 1.450-4.920 2.300-8.160 2.300-6.260 0-11.570-4.220-13.470-9.910l-7.980 6.190C6.510 42.620 14.620 48 24 48z"/></svg>';
// tell(text, bad); remember(): whether the device is kept for a month; link: tie it to the account that is signed in.
export function googleButton(text, tell, { remember = () => true, link = false } = {}) {
  const b = Object.assign(make('button', 'google'), { type: 'button', innerHTML: G }); b.append(make('span', '', text));
  b.addEventListener('click', async () => {
    b.disabled = true; tell('');
    try { location.href = (await askBox({ action: 'ownerGo', way: 'google', remember: remember(), ...(link && { link: true }) })).url; } catch (error) { tell(error.message, true); b.disabled = false; }
  }); return b;
}
export const WAITS = 'Naipadala na ang hiling mo. Kapag pinayagan ng may-ari, pindutin lang ulit ang Google at papasok ka na.';
// The first time: which name, and what the owner will see. Returns the name, or '' after a no.
const askNew = ({ name, email }) => new Promise((done) => {
  const box = make('dialog', 'agree'); box.setAttribute('aria-labelledby', 'gTitle');
  box.innerHTML = `<h2 id="gTitle">Gumawa ng account</h2><p class="g-mail"></p><form><label>Pangalan <input type="text" autocomplete="name" maxlength="40" required></label>${PRIVACY}<label class="check"><input type="checkbox" required> Nabasa ko at pumapayag ako</label><div class="actions"><button type="submit" class="primary">Gumawa ng account</button><button type="button">Hindi muna</button></div></form>`;
  box.querySelector('.g-mail').textContent = email; const input = box.querySelector('input'); input.value = name; let answer = '';
  box.querySelector('form').addEventListener('submit', (e) => { e.preventDefault(); answer = input.value.trim(); box.close(); }); box.querySelector('.actions button[type=button]').addEventListener('click', () => box.close());
  box.addEventListener('close', () => { box.remove(); done(answer); }); document.body.append(box); box.showModal();
});
// Back from Google. Returns { until } inside, { me } after tying, { face: true } when the face is needed too, or nothing.
export async function finishGoogle(tell) {
  tell('Sandali, tinitingnan ang account mo…'); const device = await deviceName(); const ask = (more = {}) => askBox({ action: 'personGoogle', device, ...more });
  let got = await ask();
  if (got.needs === 'signup') { const name = await askNew(got); if (!name) { tell('Hindi gumawa ng account. Puwede kang bumalik kapag handa ka na.'); return null; } await ask({ agree: true, name }); tell(WAITS); return null; }
  if (got.needs === 'agree') { const { agreeFirst } = await import('./account.js'); if (!await agreeFirst(got.name)) { tell('Hindi ka pumasok. Puwede kang bumalik kapag handa ka na.'); return null; } got = await ask({ agree: true }); }
  if (got.needs === 'approve') got = await waitAllowed(ask, (text) => tell(text.replace('Tama ang password.', 'Tama ang Google account.')));
  if (got.needs === 'face') return { face: true };
  return got;
}
