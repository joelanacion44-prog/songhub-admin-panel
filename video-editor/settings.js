// The main settings: first values for every page, auto pilot, and the accounts for posting.
import { readMine, saveMine } from './mine.js';
import { askBox } from './publish.js';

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
  state('youtubeState', now.youtube ? [now.youtube.name] : []);
  state('metaState', [now.facebook && `Facebook (${now.facebook.name})`, now.instagram && `Instagram (${now.instagram.name})`].filter(Boolean));
  for (const id of ['youtube', 'facebook', 'instagram']) $(`${id}End`).hidden = !now[id];
}
const loadAccounts = async () => showAccounts(await askBox({ action: 'accounts' }));
const needPassword = () => { if (inside()) return false; $('login').hidden = false; $('login').scrollIntoView({ block: 'center' }); $('password').focus(); return true; };
$('youtubeBack').value = `${location.origin}/oauth/youtube`;
for (const b of document.querySelectorAll('[data-copy]')) b.addEventListener('click', () => { const field = $(b.dataset.copy); navigator.clipboard.writeText(field.value).then(() => tell('accountsNote', 'Nakopya na.'), () => field.select()); });
$('youtubeGo').addEventListener('click', async () => {
  if (needPassword()) return;
  tell('accountsNote', 'Binubuksan ang Google…');
  try {
    const { url } = await askBox({ action: 'connectYoutube', id: $('youtubeId').value.trim(), key: $('youtubeKey').value.trim() });
    location.href = url;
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
    tell('pilotNote', stateOf());
  } catch (error) {
    $('login').hidden = inside();
    if (inside()) tell('pilotNote', error.message, true); else tell('loginNote', error.message, true);
    return;
  }
  await Promise.all([loadAccounts().catch((error) => tell('accountsNote', error.message, true)), loadHealth().catch(() => {})]);
}
$('login').addEventListener('submit', (event) => {
  event.preventDefault();
  sessionStorage.setItem(PASSWORD, $('password').value);
  tell('loginNote', 'Tinitingnan…');
  open();
});
$('logout').addEventListener('click', () => { sessionStorage.removeItem(PASSWORD); location.hash = ''; location.reload(); });
if (inside()) await open(); else $('login').hidden = false;
const back = { '#youtube-ok': ['Nakakonekta na ang YouTube.', false], '#youtube-hindi': ['Hindi natuloy ang pag-connect sa YouTube. Tingnan ang Client ID, secret at redirect URI.', true] }[location.hash];
if (back) { tell('accountsNote', ...back); $('accounts').scrollIntoView(); }
