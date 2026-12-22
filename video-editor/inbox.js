// Comments and chat with the answers of the bot, and posting videos and photos to Facebook and YouTube.
import { preset } from './mine.js';
import { askBox, place, postNow } from './publish.js';
import { editVideo, upload } from './studio.js';

const $ = (id) => document.getElementById(id);
const PASSWORD = 'editor-password';
const make = (tag, text = '', className = '') => Object.assign(document.createElement(tag), { textContent: text, className });
const tell = (id, text, bad = false) => { $(id).textContent = text; $(id).classList.toggle('bad', bad); };
const inside = () => Boolean(sessionStorage.getItem(PASSWORD));

/* ---------- messages ---------- */

const PLACES = { facebook: 'Facebook', messenger: 'Messenger', youtube: 'YouTube' };
const GROUPS = { wait: ['wait', 'unsure', 'sending'], sent: ['sent', 'done'], other: ['spam', 'skip'] };
const NOTHING = { wait: 'Walang naghihintay na sagot.', sent: 'Wala pang nasagot.', other: 'Walang spam o nilaktawan.' };
let now = null; // as the server has it
let show = 'wait';
const typed = new Map(); // answers that the owner is changing: id -> text
const ago = (at) => { const m = Math.max(1, Math.round((Date.now() - at) / 60e3)); return m < 60 ? `${m} min` : m < 1440 ? `${Math.round(m / 60)} oras` : `${Math.round(m / 1440)} araw`; };

function card(item) {
  const li = make('li');
  li.dataset.id = item.id;
  const head = make('p', '', 'from');
  head.append(make('span', PLACES[item.way], `place ${item.way}`), make('strong', item.who || 'Walang pangalan'), make('small', `${ago(item.at)} na`));
  li.append(head);
  if (item.about) li.append(make('p', `Sa post: ${item.about}`, 'about'));
  for (const b of item.before || []) li.append(make('p', `${b.me ? 'Ikaw' : item.who || 'Siya'}: ${b.text}`, 'about'));
  li.append(make('p', item.text || '(larawan, sticker o boses)', 'said'));
  const link = item.link && /^https:\/\/([\w-]+\.)*(facebook|youtube)\.com\//.test(item.link) && Object.assign(make('a', 'Buksan sa app', 'button'), { href: item.link, target: '_blank', rel: 'noopener' });
  const actions = make('div', '', 'actions');
  if (item.state === 'wait') {
    const box = Object.assign(make('textarea'), { value: typed.get(item.id) ?? item.reply, rows: 3, maxLength: 1500, placeholder: 'Isulat ang sagot mo' });
    box.setAttribute('aria-label', `Sagot kay ${item.who}`);
    box.addEventListener('input', () => typed.set(item.id, box.value));
    const send = Object.assign(make('button', 'Ipadala', 'primary'), { type: 'button' });
    const skip = Object.assign(make('button', 'Laktawan'), { type: 'button' });
    const act = async (values, word) => {
      send.disabled = skip.disabled = true;
      tell('listNote', word);
      try { await askBox(values); typed.delete(item.id); tell('listNote', values.action === 'replySend' ? `Naipadala kay ${item.who}.` : ''); } catch (error) { tell('listNote', error.message, true); }
      await refresh().catch((error) => { send.disabled = skip.disabled = false; tell('listNote', error.message, true); });
    };
    send.addEventListener('click', () => act({ action: 'replySend', id: item.id, text: box.value }, 'Ipinapadala…'));
    skip.addEventListener('click', () => act({ action: 'replySkip', id: item.id }, ''));
    li.append(box);
    if (item.hold) li.append(make('p', item.hold, 'why'));
    actions.append(send, skip);
  } else {
    if (item.reply && item.state !== 'skip') li.append(make('p', item.reply, 'answer'));
    li.append(make('p', { sent: item.auto ? 'Kusang sinagot ng bot' : 'Ikaw ang nagpadala', done: item.why || 'Nasagot na', spam: `Spam${item.why ? `: ${item.why}` : ''}`, skip: 'Nilaktawan', sending: 'Ipinapadala pa…', unsure: item.why || 'Hindi sigurado kung naipadala. Tingnan sa app.' }[item.state], item.state === 'unsure' ? 'why bad' : 'why'));
    if (item.state === 'unsure') {
      const ok = Object.assign(make('button', 'Natingnan ko na'), { type: 'button' });
      ok.addEventListener('click', () => askBox({ action: 'replySkip', id: item.id }).then(refresh).catch((error) => tell('listNote', error.message, true)));
      actions.append(ok);
    }
  }
  if (link) actions.append(link);
  if (actions.childElementCount) li.append(actions);
  return li;
}
function render() {
  const count = (group) => now.items.filter((i) => GROUPS[group].includes(i.state)).length;
  for (const b of document.querySelectorAll('[data-show]')) {
    b.setAttribute('aria-pressed', String(b.dataset.show === show));
    b.textContent = `${{ wait: 'Naghihintay', sent: 'Nasagot', other: 'Spam at nilaktawan' }[b.dataset.show]} ${count(b.dataset.show)}`;
  }
  // The list is left alone while the owner writes in it.
  if (!$('list').contains(document.activeElement) || document.activeElement.tagName !== 'TEXTAREA') $('list').replaceChildren(...now.items.filter((i) => GROUPS[show].includes(i.state)).map(card));
  const on = Object.values(now.modes).some((m) => m !== 'off');
  tell('nothing', count(show) ? '' : !on ? 'Naka-off pa ang bot. Pumili sa “Paano sasagot” at i-save.' : NOTHING[show]);
  $('problems').replaceChildren(...(now.problems || []).map((text) => make('li', text)));
  const auto = Object.keys(PLACES).filter((way) => now.modes[way] === 'auto').map((way) => PLACES[way]);
  const today = now.items.filter((i) => i.state === 'sent' && i.sentAt > Date.now() - 864e5).length;
  $('summary').textContent = now.stop ? 'Nakatigil ang bot. Walang kusang sasagot hangga’t hindi mo pinapatuloy.' : !on ? 'Naka-off pa ang bot.' : `${auto.length ? `Kusang sumasagot sa ${auto.join(', ')}.` : 'Nagsusulat ng sagot para sa OK mo.'} ${today} nasagot ngayong araw. Tumitingin bawat oras kahit nakapatay ang phone mo, at bawat 90 segundo habang bukas ito.`;
  $('stop').textContent = now.stop ? 'Patuluyin ang bot' : 'Itigil ang bot';
  $('stop').hidden = !on;
}
function fill() {
  for (const select of document.querySelectorAll('[data-way]')) select.value = now.modes[select.dataset.way];
  $('facts').value = now.facts;
  $('tone').value = now.tone;
  $('perDay').value = String(now.perDay);
  const missing = Object.keys(PLACES).filter((way) => !now.ways.includes(way)).map((way) => PLACES[way] + (way === 'messenger' ? '' : ' comments'));
  $('missing').hidden = !missing.length;
  $('missing').replaceChildren(`Hindi pa puwedeng sumagot sa ${missing.join(', ')}. `, Object.assign(make('a', 'Mag-login sa Settings'), { href: 'settings.html#accounts' }));
}
async function refresh(action = 'replies') { now = { problems: now?.problems, ...await askBox({ action }) }; render(); }
let looking = false;
async function look() {
  if (looking) return;
  looking = true;
  $('look').disabled = true;
  try { await refresh('replyRun'); } finally { looking = false; $('look').disabled = false; }
}
$('look').addEventListener('click', () => { tell('listNote', 'Tinitingnan ang mga bago…'); look().then(() => tell('listNote', ''), (error) => tell('listNote', error.message, true)); });
$('stop').addEventListener('click', async () => {
  try { now = { ...now, ...await askBox({ action: 'replyStop', stop: !now.stop }) }; render(); } catch (error) { tell('listNote', error.message, true); }
});
for (const b of document.querySelectorAll('[data-show]')) b.addEventListener('click', () => { show = b.dataset.show; render(); });
$('rules').addEventListener('submit', async (event) => {
  event.preventDefault();
  const modes = Object.fromEntries([...document.querySelectorAll('[data-way]')].map((s) => [s.dataset.way, s.value]));
  const turned = Object.keys(modes).filter((way) => modes[way] === 'auto' && now.modes[way] !== 'auto');
  if (turned.length && !confirm(`Kusang magpapadala ang bot ng sagot sa ${turned.map((w) => PLACES[w]).join(', ')} nang hindi mo muna nababasa. Puwedeng magkamali ang AI. Ituloy?`)) return;
  try {
    now = { problems: [], ...await askBox({ action: 'replySave', modes, facts: $('facts').value, tone: $('tone').value, perDay: Number($('perDay').value) }) };
    fill();
    render();
    const blocked = Object.keys(modes).filter((way) => modes[way] !== 'off' && !now.ways.includes(way));
    tell('rulesNote', blocked.length ? 'Na-save. Mag-login muna sa Settings para gumana ito.' : 'Na-save.');
    look().catch((error) => tell('listNote', error.message, true));
  } catch (error) { tell('rulesNote', error.message, true); }
});
setInterval(() => { if (now && !document.hidden && !now.stop && Object.values(now.modes).some((m) => m !== 'off')) look().catch(() => {}); }, 90000);

/* ---------- posting ---------- */

const MOST = 10;
let picked = []; // files: one video, or photos
let control = null;
const photos = () => picked.length > 0 && picked[0].type.startsWith('image/');
function showPicked() {
  for (const el of $('shown').querySelectorAll('img,video')) URL.revokeObjectURL(el.src);
  $('shown').replaceChildren(...picked.map((file) => {
    const src = URL.createObjectURL(file);
    return photos() ? Object.assign(make('img'), { src, alt: file.name }) : Object.assign(make('video'), { src, controls: true, playsInline: true, muted: true });
  }));
  $('pick').textContent = picked.length ? 'Palitan' : 'Pumili ng video o mga larawan';
  showChoices();
}
function showChoices() {
  $('privacyPart').hidden = !$('toYoutube').checked;
  $('photoHint').hidden = !($('toYoutube').checked && photos());
}
$('pick').addEventListener('click', () => $('files').click());
$('files').addEventListener('change', () => {
  const all = [...$('files').files];
  $('files').value = '';
  if (!all.length) return;
  const images = all.filter((f) => f.type.startsWith('image/'));
  picked = images.length === all.length ? images.slice(0, MOST) : [all.find((f) => !f.type.startsWith('image/'))];
  $('posted').replaceChildren();
  tell('postNote', images.length > MOST && images.length === all.length ? `Unang ${MOST} larawan lang ang kasama.` : images.length !== all.length && all.length > 1 ? 'Isang video lang sa bawat post.' : '');
  showPicked();
});
for (const id of ['toFacebook', 'toYoutube']) $(id).addEventListener('change', showChoices);
preset($('privacy'), 'privacy');

// Drawing the photo again makes it small enough and drops the hidden data, such as the place where it was taken.
async function asJpeg(file) {
  const picture = await createImageBitmap(file).catch(() => { throw new Error(`Hindi mabuksan ang ${file.name}. Subukan ang JPG o PNG.`); });
  const scale = Math.min(1, 2048 / Math.max(picture.width, picture.height));
  const canvas = Object.assign(make('canvas'), { width: Math.max(1, Math.round(picture.width * scale)), height: Math.max(1, Math.round(picture.height * scale)) });
  const g = canvas.getContext('2d');
  g.fillStyle = '#fff';
  g.fillRect(0, 0, canvas.width, canvas.height);
  g.drawImage(picture, 0, 0, canvas.width, canvas.height);
  picture.close();
  return new Promise((resolve, reject) => { canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('Hindi mabasa ang larawan.'))), 'image/jpeg', 0.9); });
}
async function postPhotos(text) {
  tell('postNote', 'Inihahanda ang mga larawan…');
  const files = [];
  for (const file of picked) files.push(await asJpeg(file));
  const { id, urls } = await askBox({ action: 'sendPhotos', sizes: files.map((f) => f.size) }, control.signal);
  for (const [i, file] of files.entries()) {
    control.signal.throwIfAborted();
    await upload(urls[i], file, (part) => tell('postNote', `Ipinapadala ang larawan ${i + 1} sa ${files.length}, ${Math.round(part * 100)}%`));
  }
  control.signal.throwIfAborted();
  tell('postNote', 'Ipino-post sa Facebook…');
  return askBox({ action: 'postPhotos', post: id, count: files.length, text });
}
$('posting').addEventListener('submit', async (event) => {
  event.preventDefault();
  const to = [$('toFacebook').checked && 'facebook', $('toYoutube').checked && 'youtube'].filter(Boolean);
  const [title, text] = [$('title').value.trim(), $('text').value.trim()];
  if (!picked.length) return tell('postNote', 'Pumili muna ng video o larawan.', true);
  if (!to.length) return tell('postNote', 'Pumili kung saan ipo-post.', true);
  if (to.includes('youtube') && !title) { tell('postNote', 'Kailangan ng YouTube ang title.', true); return $('title').focus(); }
  control = new AbortController();
  const fields = [...$('posting').elements].filter((el) => el !== $('postStop') && !el.disabled);
  for (const el of fields) el.disabled = true;
  $('postStop').hidden = false;
  $('posted').replaceChildren();
  const done = (name, made) => { const li = make('li', `${name}: ${made.locked ? 'na-upload, pero ginawang private ng YouTube. ' : 'na-post na. '}`); li.append(Object.assign(make('a', 'Tingnan'), { href: made.url, target: '_blank', rel: 'noopener' })); $('posted').append(li); };
  const bad = [];
  let from = null;
  for (const platform of to) {
    const name = PLACES[platform];
    try {
      const say = (words) => tell('postNote', words);
      if (platform === 'facebook' && photos()) done(name, await postPhotos([title, text].filter(Boolean).join('\n\n')));
      else {
        let video = picked[0];
        if (photos()) ({ video } = await editVideo(picked, { password: sessionStorage.getItem(PASSWORD), music: 'chill', texts: '', cut: false, look: '', aspect: '9:16' }, ({ text: words, detail = '' }) => say(`Ginagawang video ang mga larawan: ${words} ${detail}`), control.signal));
        else from ??= await place(video, null, say); // sent up once for both
        control.signal.throwIfAborted();
        done(name, await postNow({ platform, video, from, title, text, privacy: $('privacy').value, signal: control.signal, onSay: say }));
      }
    } catch (error) {
      if (control.signal.aborted) { bad.push('Itinigil.'); break; }
      bad.push(`${name}: ${error.message}`);
    }
  }
  for (const el of fields) el.disabled = false;
  $('postStop').hidden = true;
  tell('postNote', bad.length ? bad.join(' ') : 'Tapos na.', bad.length > 0);
  if (!bad.length) { picked = []; $('title').value = $('text').value = ''; showPicked(); }
  return undefined;
});
$('postStop').addEventListener('click', () => { control?.abort(); tell('postNote', 'Itinitigil…'); });

/* ---------- password ---------- */

async function open() {
  try { await refresh(); } catch (error) {
    $('login').hidden = inside() && Boolean(now);
    tell('loginNote', error.message, true);
    return;
  }
  fill();
  $('login').hidden = true;
  $('work').hidden = $('switches').hidden = false;
  const accounts = await askBox({ action: 'accounts' }).catch(() => ({}));
  for (const [id, box] of [['facebook', 'toFacebook'], ['youtube', 'toYoutube']]) {
    const ready = Boolean(accounts[id]?.can.includes('post'));
    $(box).checked = false;
    $(box).disabled = !ready;
    if (!ready && !$(box).parentNode.querySelector('a')) $(box).parentNode.append(Object.assign(make('a', 'I-connect muna'), { href: 'settings.html#accounts' }));
  }
  if (Object.values(now.modes).some((m) => m !== 'off') && !now.stop) look().catch((error) => tell('listNote', error.message, true));
}
$('login').addEventListener('submit', (event) => {
  event.preventDefault();
  sessionStorage.setItem(PASSWORD, $('password').value);
  tell('loginNote', 'Tinitingnan…');
  open();
});
if (inside()) await open(); else $('login').hidden = false;
