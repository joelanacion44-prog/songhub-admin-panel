// What the pages share about accounts: the name of the device, the face or finger of the device, and the words about privacy.
import { askBox } from './publish.js';

const pack = (buffer) => btoa(String.fromCharCode(...new Uint8Array(buffer))).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
const unpack = (text) => Uint8Array.from(atob(text.replaceAll('-', '+').replaceAll('_', '/')), (c) => c.charCodeAt(0));
export const canFace = Boolean(window.PublicKeyCredential && navigator.credentials);
const MAKERS = [[/^SM-|^GT-/, 'Samsung'], [/^CPH|^OPPO|^PD[A-Z]M/, 'OPPO'], [/^V2\d|^vivo/i, 'vivo'], [/^RMX/, 'realme'], [/^(2\d{3,}|M2\d|Redmi|POCO|Mi )/, 'Xiaomi'], [/^Infinix/, ''], [/^TECNO/, ''], [/^(TA-|Nokia)/, 'Nokia'], [/^Pixel/, 'Google'], [/^moto|^XT\d/, 'Motorola'], [/^(ANE|LYA|VOG|ELE|HUAWEI)/, 'Huawei']];
// "Samsung SM-A155F", "Windows 11", "iPhone": what the browser tells about itself. Some browsers, Brave among them, keep the model to themselves.
export async function deviceName() {
  const told = await navigator.userAgentData?.getHighEntropyValues?.(['model', 'platformVersion']).catch(() => null);
  const model = told?.model?.trim() || navigator.userAgent.match(/Android [\d.]+; ([^;)]+?)(?: Build|\))/)?.[1]?.trim() || '';
  if (model && model !== 'K') { const maker = MAKERS.find(([looks]) => looks.test(model))?.[1]; return `${maker && !model.startsWith(maker) ? `${maker} ` : ''}${model}`.slice(0, 40); }
  if (told?.platform === 'Windows') return Number(told.platformVersion?.split('.')[0]) >= 13 ? 'Windows 11' : 'Windows 10';
  if (/iPhone/.test(navigator.userAgent)) return 'iPhone';
  if (/iPad/.test(navigator.userAgent)) return 'iPad';
  return told?.platform || '';
}
export const whereAmI = () => new Promise((done, stop) => {
  if (!navigator.geolocation) { stop(new Error('Walang GPS ang browser na ito.')); return; }
  navigator.geolocation.getCurrentPosition(({ coords }) => done({ lat: coords.latitude, lon: coords.longitude, within: coords.accuracy }), (e) => stop(new Error(e.code === 1 ? 'Hindi pinayagan ang lokasyon. Pindutin ang icon sa tabi ng address ng site para payagan.' : 'Hindi makuha ang lokasyon. Buksan ang GPS at subukan ulit.')), { enableHighAccuracy: true, timeout: 15e3, maximumAge: 60e3 });
});
export const plainError = (error) => (error.name === 'NotAllowedError' ? 'Hindi natuloy. Subukan ulit at sundin ang lalabas sa phone o computer.' : error.name === 'InvalidStateError' ? 'Naka-save na ang device na ito.' : error.message);

export async function faceIn(remember) {
  const { challenge, site } = await askBox({ action: 'personKey' });
  const got = await navigator.credentials.get({ publicKey: { challenge: unpack(challenge), rpId: site, userVerification: 'required', timeout: 60e3 } });
  const inside = await askBox({ action: 'personKeyIn', id: pack(got.rawId), client: pack(got.response.clientDataJSON), auth: pack(got.response.authenticatorData), sign: pack(got.response.signature), remember, device: await deviceName() });
  if (inside.needs === 'approve') throw new Error('Hinihintay ang pagpayag ng may-ari sa device na ito. Subukan ulit pagkatapos niyang pumayag.');
  return inside;
}
export async function faceAdd() {
  const made = await askBox({ action: 'personKeyNew' });
  const got = await navigator.credentials.create({ publicKey: {
    challenge: unpack(made.challenge), rp: { id: made.site, name: 'Eksena' }, user: { id: unpack(made.user), name: made.id, displayName: made.name },
    pubKeyCredParams: [-7, -257].map((alg) => ({ type: 'public-key', alg })), timeout: 60e3, attestation: 'none', excludeCredentials: made.keys.map((id) => ({ type: 'public-key', id: unpack(id) })),
    authenticatorSelection: { residentKey: 'required', userVerification: 'required' },
  } });
  return askBox({ action: 'personKeyAdd', id: pack(got.rawId), client: pack(got.response.clientDataJSON), auth: pack(got.response.getAuthenticatorData()), key: pack(got.response.getPublicKey()), device: await deviceName() });
}

export const PRIVACY = `<details class="privacy" open><summary>Ano ang makikita ng may-ari ng site?</summary><ul><li>Pangalan at User ID mo, at ang email kung Google ang ginamit mo</li><li>Modelo ng device at browser</li><li>Internet address at lungsod kung saan ka nag-sign in</li><li>Oras ng pag-sign in, sa loob ng 30 araw</li><li>Kung online ka, at kung aling page ang bukas</li><li>Pangalan, haba at maliit na larawan ng bawat video o larawang matatapos mo</li></ul><p>Para ito sa seguridad ng mga account. Hindi ito nakikita ng ibang user. Nananatili sa device mo ang mismong video. Makikita lang ang screen mo kapag pumayag ka sa bawat pagkakataon, at makokontrol lang ng may-ari ang page kung papayag ka rin doon. Hinihintay ng bawat bagong device ang pagpayag niya. Hindi ipinapadala rito ang mukha o fingerprint mo; nananatili iyon sa device. Puwede mong burahin ang account mo kahit kailan, kasama ang lahat ng ito. Sa Google, pangalan, email at larawan lang ang kinukuha; hindi nakikita rito ang password o mga file mo.</p></details>`;
// The fields of a new account. Used on the home page and on the profile page.
export const NEW_FIELDS = `
  <label>Pangalan <input id="newName" type="text" autocomplete="name" maxlength="40" required></label>
  <label>User ID <input id="newUser" name="username" type="text" autocomplete="username" autocapitalize="none" spellcheck="false" minlength="4" maxlength="24" required aria-describedby="newUserSay"></label>
  <p id="newUserSay" class="hint">User ID: 4 hanggang 24 na letra o numero, walang space.</p>
  <label>Password <input id="newPass" name="password" type="password" autocomplete="new-password" autocapitalize="none" spellcheck="false" minlength="10" maxlength="200" required aria-describedby="newPassSay"></label>
  <label>Ulitin ang password <input id="newAgain" type="password" autocomplete="new-password" autocapitalize="none" spellcheck="false" maxlength="200" required></label>
  <p id="newPassSay" class="hint">Password: 10 character o higit pa. Huwag gamitin ang password ng Facebook o email mo.</p>
  <label class="check"><input id="newSee" type="checkbox"> Ipakita ang password</label>
  ${PRIVACY}
  <label class="check"><input id="newAgree" type="checkbox" required> Nabasa ko at pumapayag ako</label>
  <label class="check"><input id="newPlace" type="checkbox"> Ibahagi rin ang eksaktong lokasyon ko (GPS). Hindi ito kailangan.</label>`;
const $ = (id) => document.getElementById(id);
$('newForm')?.querySelector('.fields')?.insertAdjacentHTML('beforeend', NEW_FIELDS);
$('newSee')?.addEventListener('change', () => { $('newPass').type = $('newAgain').type = $('newSee').checked ? 'text' : 'password'; });
// Sends the form. Returns the user ID, so that the page can fill it in for signing in.
export async function sendNew() {
  if ($('newPass').value !== $('newAgain').value) throw new Error('Magkaiba ang dalawang password. Ulitin.');
  const id = $('newUser').value.trim();
  const gps = $('newPlace').checked ? await whereAmI() : null;
  await askBox({ action: 'accountNew', name: $('newName').value, id, password: $('newPass').value, agree: $('newAgree').checked, device: await deviceName(), gps });
  $('newForm').reset(); $('newPass').type = $('newAgain').type = 'password';
  return id;
}
// The owner made the account: before the first time the person hears what is kept. Returns whether the answer was yes.
export const agreeFirst = (name) => new Promise((done) => {
  const box = document.createElement('dialog'); box.className = 'agree'; box.setAttribute('aria-labelledby', 'agreeTitle');
  box.innerHTML = `<h2 id="agreeTitle"></h2>${PRIVACY}<div class="actions"><button type="button" class="primary">Pumapayag ako, pumasok na</button><button type="button">Hindi muna</button></div>`;
  box.querySelector('h2').textContent = `Kumusta ${name}! Basahin muna ito`; let yes = false;
  const [go, no] = box.querySelectorAll('.actions button'); go.addEventListener('click', () => { yes = true; box.close(); }); no.addEventListener('click', () => box.close());
  box.addEventListener('close', () => { box.remove(); done(yes); }); document.body.append(box); box.showModal();
});
// A device that was not here before waits until the owner says yes. tryIn(): asks again; tell(text).
export const HOLD = 'Tama ang password. Hinihintay ang pagpayag ng may-ari sa device na ito. Huwag munang isara ang page.';
export async function waitAllowed(tryIn, tell) {
  for (let i = 0; i < 75; i++) {
    tell(HOLD); await new Promise((done) => { setTimeout(done, 8000); });
    const got = await tryIn(); if (got.needs !== 'approve') return got;
  }
  throw new Error('Wala pang sagot ang may-ari. Subukan ulit mamaya; naaalala na ang device na ito.');
}
export const SENT = 'Naipadala na ang hiling mo. Kapag pinayagan ng may-ari, mag-sign in dito gamit ang User ID at password mo.';
