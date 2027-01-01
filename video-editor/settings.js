// The main settings: first values for every page, auto pilot, and the accounts for posting.
import { dropGeminiKey, geminiKey, geminiReady } from './gemini.js';
import { readMine, saveMine } from './mine.js';
import { costOf, dollars, falKey, limit, payBroll, PRICE, setFalKey, setLimit, setPayBroll, spent } from './paid.js';
import { askBox } from './publish.js';
import { qrcode } from './vendor/qrcode.js';

const $ = (id) => document.getElementById(id);
const PASSWORD = 'editor-password';
const tell = (id, text, bad = false) => { $(id).textContent = text; $(id).classList.toggle('bad', bad); };
const inside = () => Boolean(sessionStorage.getItem(PASSWORD));

/* ---------- first values ---------- */

const MINE = ['to', 'shape', 'seconds', 'style', 'who', 'look', 'music', 'privacy', 'name', 'niche'];
$('seconds').value = '30';
for (const id of MINE) if (readMine()[id] !== undefined) $(id).value = readMine()[id];
const chosen = () => Object.fromEntries(MINE.map((id) => [id, $(id).value.trim()]));
const keepMine = () => { try { saveMine({ ...readMine(), ...chosen() }); return true; } catch { tell('mineNote', 'Hindi ma-save sa browser na ito.', true); return false; } };
$('mine').addEventListener('submit', async (event) => {
  event.preventDefault();
  if (!keepMine()) return;
  tell('mineNote', 'Na-save.');
  // The auto pilot uses the same choices, so what is stored for it follows.
  if (pilot?.on) await savePilot().then(() => tell('mineNote', 'Na-save, pati sa auto pilot.'), (error) => tell('mineNote', `Na-save dito, pero hindi sa auto pilot: ${error.message}`, true));
});

/* ---------- the AI key and what it may spend ---------- */

$('aiPrices').append(...[
  ['30 segundong video, AI larawan na gumagalaw', costOf('image', 30)], ['30 segundong video, totoong AI video (480p)', costOf('video', 30)], ['Isang larawan', PRICE.image],
].map(([what, price]) => {
  const row = document.createElement('tr');
  row.append(Object.assign(document.createElement('td'), { textContent: what }), Object.assign(document.createElement('td'), { textContent: dollars(price) }));
  return row;
}));
function showAi() {
  const now = spent();
  $('aiState').textContent = falKey() ? `May naka-save na key (…${falKey().slice(-4)}). Mag-paste ng bago para palitan.` : 'Wala pang key.';
  $('aiHow').open = !falKey();
  $('aiDrop').hidden = !falKey();
  $('aiLimit').value = String(limit());
  $('aiBroll').checked = payBroll();
  $('aiSpent').textContent = `Nagastos ngayong araw: mga ${dollars(now.sum)} (${now.image} larawan, ${now.video} AI clip).`;
}
showAi();
function showSpeaker(text = '') {
  $('speakerState').textContent = text || (geminiKey() ? 'May naka-save na key sa device na ito.' : 'Wala pang key.');
  $('speakerKey').hidden = Boolean(geminiKey());
  $('speakerDrop').hidden = !geminiKey();
}
showSpeaker();
$('speakerKey').addEventListener('click', async () => { showSpeaker(await geminiReady() ? 'Gumagana ang key at na-save na.' : ''); });
$('speakerDrop').addEventListener('click', () => { if (confirm('Alisin ang Google key sa device na ito? Hindi ito mabubura sa Google.')) { dropGeminiKey(); showSpeaker('Naalis ang key.'); } });
$('speechDrop').addEventListener('click', async () => {
  if (!confirm('Alisin ang Google key sa site? Hindi na makakagawa ng video na may boses na Tagalog ang automation.')) return;
  try { await askBox({ action: 'speechDrop' }); showSpeaker('Naalis na ang key sa site.'); } catch (error) { showSpeaker(error.message); }
});
$('aiLimit').addEventListener('change', () => { setLimit(Number($('aiLimit').value)); tell('aiNote', 'Na-save ang limit.'); });
$('aiBroll').addEventListener('change', () => { setPayBroll($('aiBroll').checked); tell('aiNote', falKey() ? 'Na-save.' : 'Na-save. Gagana ito kapag may key na.'); });
$('aiDrop').addEventListener('click', () => {
  if (!confirm('Alisin ang API key sa device na ito? Hindi ito mabubura sa fal.ai.')) return;
  setFalKey('');
  showAi();
  tell('aiNote', 'Naalis ang key.');
});
$('ai').addEventListener('submit', async (event) => {
  event.preventDefault();
  const key = $('aiKey').value.trim() || falKey();
  if (!key) { $('aiKey').focus(); return tell('aiNote', 'I-paste muna ang API key.', true); }
  if (!inside()) return tell('aiNote', 'Ilagay muna ang password ng editor sa itaas, para masubukan ang key.', true);
  tell('aiNote', 'Sinusubukan ang key…');
  try {
    const response = await fetch('/api/motion', { method: 'POST', headers: { 'content-type': 'application/json', 'x-editor-password': encodeURIComponent(sessionStorage.getItem(PASSWORD)), 'x-fal-key': key }, body: JSON.stringify({ plugin: 'fal', check: true }) });
    const { error, left } = await response.json().catch(() => ({}));
    if (!response.ok) return tell('aiNote', error || `Nagka-error ang server (${response.status}).`, true);
    setFalKey(key);
    $('aiKey').value = '';
    showAi();
    return tell('aiNote', `Gumagana ang key at na-save na.${left === null || left === undefined ? '' : ` Laman ng account: $${left.toFixed(2)}.`}`);
  } catch {
    return tell('aiNote', 'Hindi maabot ang server. I-check ang internet.', true);
  }
});

/* ---------- auto pilot ---------- */

let pilot = null; // as the server has it
const boxes = [...document.querySelectorAll('[data-post]')];
function showParts() {
  const topics = $('pilotSource').value === 'topics';
  $('pilotTopicsPart').hidden = !topics;
  $('pilotTrendPart').hidden = topics;
  const english = $('pilotTo').value === 'en';
  if (!english) $('pilotVoice').value = '';
  for (const o of $('pilotVoice').options) o.disabled = Boolean(o.value) && !english;
}
function showPilot(now) {
  pilot = now;
  $('pilotOn').checked = now.on;
  for (const [id, key] of [['pilotDay', 'perDay'], ['pilotSource', 'source'], ['pilotNiche', 'niche'], ['pilotPlace', 'place'], ['pilotAngle', 'angle'], ['pilotTo', 'to'], ['pilotVoice', 'voice']]) $(id).value = String(now[key]);
  $('pilotTopics').value = now.topics.join('\n');
  for (const box of boxes) box.checked = Boolean(now.posts[box.dataset.post]);
  $('pilotFields').disabled = false;
  showParts();
}
const whenNext = () => {
  const next = pilot.last + (24 / pilot.perDay - 0.5) * 3600e3;
  return next <= Date.now() ? 'Sisimulan sa susunod na oras.' : `Susunod: ${new Date(next).toLocaleString('fil-PH', { weekday: 'long', hour: 'numeric', minute: '2-digit' })}.`;
};
const stateOf = () => (pilot.note ? `Huling subok: ${pilot.note}` : pilot.on ? `Naka-on. ${whenNext()}` : 'Naka-off.');
async function savePilot() {
  const { to, shape, seconds, style, who, music, name, privacy } = chosen();
  const body = {
    shape, seconds, style, who, music, name, privacy, to: $('pilotTo').value || to,
    on: $('pilotOn').checked, perDay: Number($('pilotDay').value), source: $('pilotSource').value, niche: $('pilotNiche').value, place: $('pilotPlace').value, angle: $('pilotAngle').value,
    topics: $('pilotTopics').value.split('\n'), voice: $('pilotVoice').value, posts: Object.fromEntries(boxes.filter((b) => b.checked).map((b) => [b.dataset.post, true])),
  };
  showPilot((await askBox({ action: 'savePilot', pilot: body })).pilot);
}
for (const id of ['pilotSource', 'pilotTo']) $(id).addEventListener('change', showParts);
$('pilot').addEventListener('submit', async (event) => {
  event.preventDefault();
  const names = boxes.filter((b) => b.checked).map((b) => b.parentNode.textContent.trim());
  if ($('pilotOn').checked && names.length && !pilot.on && !confirm(`Kusang ipo-post ang mga video sa ${names.join(', ')} nang hindi mo muna napapanood. Ituloy?`)) return;
  keepMine();
  tell('pilotNote', 'Sine-save…');
  try {
    await savePilot();
    const missing = names.filter((n) => !accounts[n.toLowerCase()]);
    tell('pilotNote', `Na-save. ${stateOf()}${missing.length ? ` Hindi pa nakakonekta ang ${missing.join(', ')}, kaya hindi pa ito makakapag-post doon.` : ''}`);
  } catch (error) { tell('pilotNote', error.message, true); }
});
$('pilotNow').addEventListener('click', async () => {
  $('pilotNow').disabled = true;
  tell('pilotNote', 'Pumipili ng ideya…');
  try {
    keepMine();
    await savePilot();
    const { topic } = await askBox({ action: 'pilotNow' });
    tell('pilotNote', `Nakapila na sa 24/7: “${topic}” Gagawin ito sa susunod na oras.`);
  } catch (error) { tell('pilotNote', error.message, true); }
  $('pilotNow').disabled = false;
});

/* ---------- accounts ---------- */

let accounts = {};
function showAccounts(now) {
  accounts = now;
  const state = (id, names) => { $(id).textContent = names.length ? `Nakakonekta: ${names.join(', ')}` : 'Hindi pa nakakonekta.'; $(id).classList.toggle('on', names.length > 0); };
  const CAN = { post: 'mag-post', comments: 'sumagot sa comment', chat: 'sumagot sa Messenger' };
  const may = (account) => { const list = account.can.map((c) => CAN[c]).filter(Boolean); return `${account.name}${list.length ? `: puwedeng ${list.join(', ')}` : ''}`; };
  state('youtubeState', now.youtube ? [may(now.youtube)] : []);
  state('metaState', [now.facebook && `Facebook (${may(now.facebook)})`, now.instagram && `Instagram (${now.instagram.name})`].filter(Boolean));
  for (const id of ['youtube', 'facebook', 'instagram']) $(`${id}End`).hidden = !now[id];
  $('choicePart').hidden = !now.pages;
  if (now.pages) $('choice').replaceChildren(...now.pages.map((p) => new Option(p.name, p.id)));
}
const loadAccounts = async () => showAccounts(await askBox({ action: 'accounts' }));
const needPassword = () => { if (inside()) return false; $('login').hidden = false; $('login').scrollIntoView({ block: 'center' }); $('password').focus(); return true; };
for (const name of ['youtube', 'facebook']) $(`${name}Back`).value = `${location.origin}/oauth/${name}`;
$('privacyLink').value = `${location.origin}/privacy.html`; $('deleteLink').value = `${location.origin}/privacy.html#delete`;
for (const b of document.querySelectorAll('[data-copy]')) b.addEventListener('click', () => { const field = $(b.dataset.copy); navigator.clipboard.writeText(field.value).then(() => { b.textContent = 'Nakopya na'; setTimeout(() => { b.textContent = 'Kopyahin'; }, 2000); }, () => field.select()); });
$('youtubeGo').addEventListener('click', async () => {
  if (needPassword()) return;
  tell('accountsNote', 'Binubuksan ang Google…');
  try {
    const { url } = await askBox({ action: 'connectYoutube', id: $('youtubeId').value.trim(), key: $('youtubeKey').value.trim() });
    location.href = url;
  } catch (error) { tell('accountsNote', error.message, true); }
});
$('facebookGo').addEventListener('click', async () => {
  if (needPassword()) return;
  tell('accountsNote', 'Binubuksan ang Facebook…');
  try {
    const { url } = await askBox({ action: 'connectFacebook', app: $('metaApp').value.trim(), key: $('metaKey').value.trim(), want: [...document.querySelectorAll('[data-allow]:checked')].map((b) => b.dataset.allow) });
    location.href = url;
  } catch (error) { tell('accountsNote', error.message, true); }
});
$('choiceGo').addEventListener('click', async () => {
  try {
    const { facebook } = await askBox({ action: 'choosePage', page: $('choice').value });
    await loadAccounts();
    tell('accountsNote', `Nakakonekta na ang ${facebook}. Buksan ang Inbox para ayusin ang pagsagot.`);
  } catch (error) { tell('accountsNote', error.message, true); }
});
$('metaGo').addEventListener('click', async () => {
  if (needPassword()) return;
  $('metaGo').disabled = true;
  tell('accountsNote', 'Tinitingnan ang token…');
  try {
    const made = await askBox({ action: 'connectMeta', token: $('metaToken').value.trim(), app: $('metaApp').value.trim(), key: $('metaKey').value.trim(), page: $('metaPage').value });
    if (made.pages) {
      $('metaPage').replaceChildren(...made.pages.map((p) => new Option(p.name, p.id)));
      $('metaPages').hidden = false;
      tell('accountsNote', 'Marami kang Page. Pumili ng isa, tapos pindutin ulit ang I-connect.');
    } else {
      for (const id of ['metaToken', 'metaKey']) $(id).value = '';
      $('metaPages').hidden = true;
      await loadAccounts();
      tell('accountsNote', made.instagram ? 'Nakakonekta na ang Facebook at Instagram.' : 'Nakakonekta na ang Facebook. Walang nakitang Instagram na naka-link sa Page.');
    }
  } catch (error) { tell('accountsNote', error.message, true); }
  $('metaGo').disabled = false;
});
for (const [id, name] of [['youtube', 'YouTube'], ['facebook', 'Facebook'], ['instagram', 'Instagram']]) {
  $(`${id}End`).addEventListener('click', async () => {
    if (!confirm(`Tanggalin ang ${name} sa site na ito?`)) return;
    try { await askBox({ action: 'forget', platform: id }); await loadAccounts(); tell('accountsNote', `Natanggal na ang ${name}.`); } catch (error) { tell('accountsNote', error.message, true); }
  });
}

/* ---------- security ---------- */

let pending = '';
async function showGuard() {
  const { on, inside: proven, codes, log } = await askBox({ action: 'guardState' });
  $('guardState').textContent = !on ? 'Naka-off. I-on ito bago ka mag-connect ng Facebook o YouTube.' : proven ? `Naka-on. ${codes} recovery code pa ang natitira.` : 'Naka-on. Hindi pa napapatunayan ang device na ito.';
  $('guardState').classList.toggle('on', on);
  $('guardStart').hidden = on || !$('guardSetup').hidden || !$('guardCodes').hidden;
  $('guardEnter').hidden = !on || proven;
  $('guardEnd').hidden = $('guardStop').hidden = !on || !proven;
  $('guardLog').hidden = !log.length;
  $('guardLog').querySelector('ul').replaceChildren(...log.map(({ at, text }) => Object.assign(document.createElement('li'), { textContent: `${new Date(at).toLocaleString('fil-PH', { dateStyle: 'medium', timeStyle: 'short' })}: ${text}` })));
}
const guard = (id, work) => $(id).addEventListener(id === 'guardSetup' ? 'submit' : 'click', async (event) => {
  event.preventDefault();
  tell('guardNote', '');
  try { await work(); await showGuard(); } catch (error) { tell('guardNote', error.message, true); }
});
guard('guardStart', async () => {
  const { secret, link, pending: given } = await askBox({ action: 'guardStart' });
  pending = given;
  const qr = qrcode(0, 'M');
  qr.addData(link);
  qr.make();
  $('guardPicture').src = qr.createDataURL(6, 24);
  $('guardLink').href = link;
  $('guardKey').value = secret.match(/.{4}/g).join(' ');
  $('guardSetup').hidden = false;
  $('guardCode').value = '';
});
guard('guardSetup', async () => {
  const { codes } = await askBox({ action: 'guardOn', code: $('guardCode').value, pending });
  $('guardSetup').hidden = true;
  $('guardPicture').removeAttribute('src');
  $('guardKey').value = '';
  $('guardList').textContent = codes.join('\n');
  $('guardSave').href = URL.createObjectURL(new Blob([`Recovery codes ng Eksena\n\n${codes.join('\n')}\n`], { type: 'text/plain' }));
  $('guardCodes').hidden = false;
  tell('guardNote', 'Naka-on na ang 2-step verification.');
});
$('guardCopy').addEventListener('click', () => navigator.clipboard.writeText($('guardList').textContent).then(() => tell('guardNote', 'Nakopya na ang mga code.'), () => tell('guardNote', 'Hindi makopya. I-download na lang.', true)));
$('guardDone').addEventListener('click', () => { $('guardCodes').hidden = true; $('guardList').textContent = ''; URL.revokeObjectURL($('guardSave').href); tell('guardNote', ''); });
// Asking for something that needs the second step opens the window for the code.
guard('guardEnter', () => askBox({ action: 'replies' }));
guard('guardEnd', async () => { if (confirm('I-logout ang lahat ng device, pati ito?')) { await askBox({ action: 'guardEnd' }); tell('guardNote', 'Naka-logout na ang lahat.'); } });
guard('guardStop', async () => {
  const code = prompt('Para i-off, ilagay ang 6 na numero o isang recovery code.');
  if (code) { await askBox({ action: 'guardOff', code }); tell('guardNote', 'Naka-off na ang 2-step verification.'); }
});

/* ---------- password and state ---------- */

async function loadHealth() {
  const response = await fetch('/api/post', { method: 'POST', headers: { 'content-type': 'application/json', 'x-editor-password': encodeURIComponent(sessionStorage.getItem(PASSWORD)) }, body: JSON.stringify({ kind: 'connections' }) });
  const { claude, groq } = response.ok ? await response.json() : {};
  $('health').replaceChildren(...[groq ? 'Libreng AI (Groq): nakakonekta' : 'Libreng AI (Groq): walang key', claude ? 'Claude API: may key' : 'Claude API: walang key (hindi kailangan)', 'Password: tama'].map((text) => Object.assign(document.createElement('li'), { textContent: text })));
}
async function open() {
  try {
    showPilot((await askBox({ action: 'pilot' })).pilot);
    $('login').hidden = true;
    document.dispatchEvent(new Event('signed-in')); // the brand may be on the site
    tell('pilotNote', stateOf());
  } catch (error) {
    $('login').hidden = inside();
    if (inside()) tell('pilotNote', error.message, true); else tell('loginNote', error.message, true);
    return;
  }
  await Promise.all([loadAccounts().catch((error) => tell('accountsNote', error.message, true)), loadHealth().catch(() => {}), showGuard().catch((error) => tell('guardNote', error.message, true))]);
}
$('login').addEventListener('submit', (event) => {
  event.preventDefault();
  sessionStorage.setItem(PASSWORD, $('password').value);
  tell('loginNote', 'Tinitingnan…');
  open();
});
$('logout').addEventListener('click', () => { sessionStorage.removeItem(PASSWORD); location.hash = ''; location.reload(); });
if (inside()) await open(); else $('login').hidden = false;
const back = {
  '#youtube-ok': ['Nakakonekta na ang YouTube.', false],
  '#youtube-hindi': ['Hindi natuloy ang pag-connect sa YouTube. Tingnan ang Client ID, secret at redirect URI.', true],
  '#facebook-ok': ['Nakakonekta na ang Facebook. Buksan ang Inbox para ayusin ang pagsagot.', false],
  '#facebook-page': ['Marami kang Page. Pumili ng isa sa itaas.', false],
  '#facebook-walang-page': ['Walang nakitang Facebook Page sa account na iyon. Dapat ikaw ang admin ng Page, at piliin mo ito habang nagla-login.', true],
  '#facebook-hindi': ['Hindi natuloy ang login sa Facebook. Tingnan ang App ID, App secret at redirect URI.', true],
}[location.hash];
if (back) { tell('accountsNote', ...back); $(location.hash.startsWith('#facebook') ? 'metaPart' : 'accounts').scrollIntoView(); }

// The look of the site: that of a terminal, or the colours of before.
const skins = document.querySelectorAll('[data-skin]'); const wears = () => { const now = !document.documentElement.classList.contains('term') ? 'dati' : document.documentElement.classList.contains('jarvis') ? 'jarvis' : 'hacker'; for (const b of skins) b.setAttribute('aria-pressed', String(b.dataset.skin === now)); };
for (const b of skins) b.addEventListener('click', () => { const { skin } = b.dataset; try { if (skin === 'jarvis') localStorage.removeItem('skin'); else localStorage.setItem('skin', skin); } catch { /* only until the page is closed */ } document.documentElement.classList.toggle('term', skin !== 'dati'); document.documentElement.classList.toggle('jarvis', skin !== 'hacker'); wears(); }); wears();
