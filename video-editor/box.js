// Page for the unattended editor: sends videos to private storage and shows the results.
import { splitPost, TYPES } from './graph.js';
import { preset } from './mine.js';
import { phoneButton } from './phone.js';
import { ago, copyKey, stateOf, siftKeys } from './box-more.js';
import { createAutoList } from './auto-list.js';
import { askBox, openPublish } from './publish.js';
import { upload } from './studio.js';

const $ = (id) => document.getElementById(id);
const KEY = 'editor-password'; // shared with the editor page, for this tab only

function status(message, bad = false) {
  $('status').hidden = !message;
  $('status').textContent = message;
  $('status').classList.toggle('bad', bad);
}
function show(inside) {
  $('login').hidden = inside;
  $('inside').hidden = !inside;
}

async function box(action, values = {}) {
  try { return await askBox({ action, ...values }); } catch (error) {
    if (!sessionStorage.getItem(KEY)) show(false); // it was the wrong one
    throw error;
  }
}

const STATUS = {
  waiting: 'Naghihintay ng edit',
  working: 'Ine-edit na sa cloud',
  done: 'Tapos na',
  failed: 'Hindi natapos',
};
const NOTES = { 'walang-boses': 'Walang narinig na nagsasalita sa video.', 'hindi-natuloy': 'Hindi natuloy ang edit. Subukang ipadala ulit.' };

const APPS = ['youtube', 'facebook', 'instagram'];
const nameOf = (id) => TYPES[id]?.name || 'LinkedIn';
const appOf = (name) => `${TYPES[name.split('-')[0]].name}${name.match(/-(\d)/) ? ` (${name.match(/-(\d)/)[1]})` : ''}`;
// A choice of apps for one finished video. The words come from the file with the title and hashtags.
function postTo(job, file) {
  const number = file.match(/-(\d)/)?.[1] || '';
  const select = document.createElement('select');
  select.className = 'post-to';
  select.setAttribute('aria-label', `I-post ang ${job.name}`);
  select.append(new Option(job.files['video-2.mp4'] ? `I-post ang video ${number || 1}…` : 'I-post sa…', ''), ...[...APPS, 'tiktok', 'linkedin', 'share'].map((id) => new Option(nameOf(id), id)));
  select.addEventListener('change', async () => {
    const platform = select.value;
    select.value = '';
    const words = job.files['post.txt'] ? await fetch(job.files['post.txt'].url).then((r) => r.text()).catch(() => '') : '';
    const again = (job.posted || []).includes(number ? `${platform}-${number}` : platform);
    if (again && !confirm(`Na-post na ito sa ${nameOf(platform)}. Ituloy pa rin?`)) return;
    // The app on the phone needs the file itself.
    let video = null;
    if (!APPS.includes(platform)) {
      status('Kinukuha ang video…');
      video = await fetch(job.files[file].url).then((r) => (r.ok ? r.blob() : null)).catch(() => null);
      status(video ? '' : 'Hindi makuha ang video dito. I-download na lang ito.', !video);
    }
    openPublish({ platform, video, from: { job: job.id, file }, name: file, ...splitPost(words, Number(number) || 1), again, cover: platform === 'youtube' && file === 'video.mp4' && Boolean(job.files['thumbnail.jpg']), done: () => refresh().catch(() => {}) });
  });
  return [select];
}

const make = (tag, className = '', text = '') => Object.assign(document.createElement(tag), { className, textContent: text });
const press = (text, run, className = '') => { const b = Object.assign(make('button', className, text), { type: 'button' }); b.addEventListener('click', () => run(b)); return b; };
const filmOf = new Map(); // id of a job -> which of its videos is chosen
const opened = new Set(); // the jobs whose other keys are shown
const wordsFor = async (job) => (job.files['post.txt'] ? fetch(job.files['post.txt'].url).then((r) => (r.ok ? r.text() : '')).catch(() => '') : '');
function play(job, file) {
  $('playName').textContent = job.name;
  $('player').src = job.files[file].url;
  if (job.files['thumbnail.jpg']) $('player').poster = job.files['thumbnail.jpg'].url; else $('player').removeAttribute('poster');
  $('playBox').showModal();
  $('player').play().catch(() => {});
}
$('playShut').addEventListener('click', () => $('playBox').close());
$('playBox').addEventListener('close', () => { $('player').pause(); $('player').removeAttribute('src'); $('player').load(); });

let line = { jobs: [], woke: 0, days: 7 };
function row(job) {
  const li = make('li', job.status);
  const name = make('p', 'job', job.nodes ? job.name.replaceAll('-', ' ') : job.name);
  name.translate = false;
  const badge = make('span', `job badge ${job.status}`, job.nodes && job.status === 'working' ? `Ginagawa: ${TYPES[job.step]?.name || 'Nodes'}` : STATUS[job.status]);
  const films = Object.keys(job.files).filter((f) => f.startsWith('video')).sort((a, b) => (Number(a.match(/-(\d)/)?.[1]) || 1) - (Number(b.match(/-(\d)/)?.[1]) || 1));
  const film = films.includes(filmOf.get(job.id)) ? filmOf.get(job.id) : films[0];
  const number = Number(film?.match(/-(\d)/)?.[1]) || 1;
  const face = film ? press('', () => play(job, film), 'shot') : make('span', 'shot none');
  if (film) face.setAttribute('aria-label', `Panoorin ang ${job.name}`);
  if (job.files['thumbnail.jpg']) face.append(Object.assign(make('img'), { src: job.files['thumbnail.jpg'].url, alt: '', loading: 'lazy' }));
  const words = make('div', 'about');
  words.append(name, badge);
  const lines = [job.nodes ? 'Mula sa Nodes' : 'Ipinadala mo', ago(job.sent)];
  words.append(make('p', 'job hint', lines.join(', ')));
  if (job.note) words.append(make('p', 'job hint bad', NOTES[job.note] || ''));
  if (job.status === 'waiting') { const at = line.jobs.filter((j) => j.status === 'waiting' && j.sent < job.sent).length + 1; words.append(make('p', 'job hint', at === 1 ? 'Susunod na sa pila' : `Pang-${at} sa pila`)); }
  if (job.status === 'working') { const bar = make('i', 'busy'); bar.setAttribute('aria-hidden', 'true'); words.append(...(job.began ? [make('p', 'job hint', `Sinimulan ${ago(job.began)}`)] : []), bar); }
  if (job.posted?.length || job.missed?.length) { const apps = make('p', 'apps'); apps.append(...(job.posted || []).map((a) => make('span', 'good', `Na-post sa ${appOf(a)}`)), ...(job.missed || []).map((a) => make('span', 'low', `Hindi na-post sa ${appOf(a)}`))); words.append(apps); }
  const left = Math.ceil((job.sent + line.days * 864e5 - Date.now()) / 864e5);
  if (job.status === 'done' && left <= 2) words.append(make('p', 'job soon', left <= 1 ? 'Mabubura ngayong araw. I-download na.' : `Mabubura pagkalipas ng ${left} araw. I-download na.`));
  li.append(face, words);
  const actions = make('div', 'actions');
  const remove = press('Burahin', async (b) => {
    if (!confirm(`Burahin ang ${job.name} at ang resulta nito?`)) return;
    b.disabled = true;
    try { await box('remove', { id: job.id }); await refresh(); } catch (error) { b.disabled = false; status(error.message, true); }
  }, 'erase');
  remove.setAttribute('aria-label', `Burahin ang ${job.name}`);
  if (film) {
    if (films.length > 1) {
      const pick = make('div', 'films');
      pick.append(...films.map((f, i) => { const b = press(`${job.nodes ? 'Video' : 'Short'} ${i + 1}`, () => { filmOf.set(job.id, f); draw(); }); b.setAttribute('aria-pressed', String(f === film)); return b; }));
      li.append(pick);
    }
    const down = Object.assign(make('a', 'button', 'I-download'), { href: `${job.files[film].url}&download=1`, target: '_blank', rel: 'noopener' });
    actions.append(press('Panoorin', () => play(job, film), 'primary'), down, ...postTo(job, film));
    const more = make('details', 'others');
    more.open = opened.has(job.id);
    more.addEventListener('toggle', () => { if (more.open) opened.add(job.id); else opened.delete(job.id); });
    const keys = make('div', 'actions');
    if (job.files['post.txt']) keys.append(copyKey('Kopyahin ang title at hashtags', async () => { const { title = '', text = '' } = splitPost(await wordsFor(job), number); return [title, text].filter(Boolean).join('\n\n'); }, status));
    if (job.files['thumbnail.jpg']) keys.append(Object.assign(make('a', 'button', 'Thumbnail'), { href: job.files['thumbnail.jpg'].url, target: '_blank', rel: 'noopener' }));
    keys.append(phoneButton(async () => {
      status('Kinukuha ang video…');
      const video = await fetch(job.files[film].url).then((r) => (r.ok ? r.blob() : null)).catch(() => null);
      status(video ? '' : 'Hindi makuha ang video. I-check ang internet at subukan ulit.', !video);
      return video;
    }, async () => splitPost(await wordsFor(job), number)), remove);
    more.append(make('summary', '', 'Iba pa'), keys);
    li.append(actions, more);
    return li;
  }
  if (job.again) actions.append(press('Subukan ulit', async (b) => { b.disabled = true; try { await box('jobAgain', { id: job.id }); await refresh(); status('Nasa pila na ulit.'); } catch (error) { b.disabled = false; status(error.message, true); } }, 'primary'));
  actions.append(remove);
  li.append(actions);
  return li;
}
let sift = '';
function draw() {
  const { jobs } = line;
  const groups = { '': () => true, busy: (j) => ['waiting', 'working'].includes(j.status), done: (j) => j.status === 'done', failed: (j) => j.status === 'failed' };
  if (!jobs.some(groups[sift])) sift = '';
  siftKeys($('sift'), [['', 'Lahat'], ['busy', 'Ginagawa'], ['done', 'Tapos na'], ['failed', 'Hindi natapos']].map(([id, text]) => [id, text, jobs.filter(groups[id]).length]), sift, (id) => { sift = id; draw(); });
  $('sift').hidden = jobs.length < 2;
  $('jobs').replaceChildren(...jobs.filter(groups[sift]).map(row));
  if (!jobs.length) {
    const none = make('li', 'nothing');
    none.append(make('strong', '', 'Wala pang video'), make('p', '', 'Magpadala ng video na may nagsasalita. Lalagyan ng AI ng putol, captions, effects, thumbnail at title.'), press('Magpadala ng video', () => part('send'), 'primary'));
    $('jobs').append(none);
  }
  const { state, title, text } = stateOf(line, Date.now());
  document.body.dataset.awake = state;
  $('wokeState').textContent = title;
  $('wokeLine').textContent = text;
  $('toSend').hidden = false;
}

/* ---------- the parts of the page: one at a time on a phone, side by side on a computer ---------- */

function part(id) {
  document.body.dataset.part = id;
  for (const b of $('boxTabs').children) b.setAttribute('aria-pressed', String(b.dataset.part === id));
}
$('boxTabs').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { part(b.dataset.part); scrollTo({ top: 0 }); } });
const partFromLink = () => part(['send', 'autos', 'claude'].includes(location.hash.slice(1)) ? location.hash.slice(1) : 'videos'); partFromLink(); addEventListener('hashchange', partFromLink);
$('toSend').addEventListener('click', () => { part('send'); $('file').click(); });
const autoSay = (text, bad = false) => { $('autoSay').textContent = text; $('autoSay').classList.toggle('bad', bad); };
const autoRows = createAutoList({ home: $('autoList'), ask: askBox, say: autoSay, words: 'Buksan sa Nodes', changed(next) { showAutos(next); refresh().catch(() => {}); }, open(a) { location.href = `nodes.html#auto=${a.id}`; } });
function showAutos(list) { autoRows.show(list); $('autoNone').hidden = list.length > 0; line.autos = list; }

/* ---------- the videos that Claude posts ---------- */

const GIVEN = { waiting: 'Naghihintay kay Claude', taken: 'Kinuha na ni Claude', posted: 'Na-post na', missed: 'Hindi na-post' };
const HELD = { paused: 'Nakatigil', channel: 'Kulang ang pangalan ng channel', due: 'Naka-schedule' };
const el = (tag, textContent = '', className = '') => Object.assign(document.createElement(tag), { textContent, className });
const day = (time) => new Date(time).toLocaleString('fil-PH', { dateStyle: 'medium', timeStyle: 'short' });
const local = (time) => new Date(time - new Date(time).getTimezoneOffset() * 60000).toISOString().slice(0, 16); // what the time field of a form takes
function editGiven({ id, app, title, text, privacy, due }, close) {
  const form = el('form', '', 'change');
  const field = (label, input) => { const box_ = el('label', label); box_.append(input); form.append(box_); return input; };
  const head = field('Title', Object.assign(el('input'), { value: title, maxLength: 100, required: true }));
  const words = field('Caption at hashtags', Object.assign(el('textarea'), { value: text, rows: 4, maxLength: 5000 }));
  const who = app === 'YouTube' && field('Sino ang makakakita?', el('select'));
  if (who) { who.append(new Option('Lahat', 'public'), new Option('May link lang', 'unlisted'), new Option('Ako lang', 'private')); who.value = privacy; }
  const time = field('Kailan? (blangko kung sa susunod na oras)', Object.assign(el('input'), { type: 'datetime-local', value: due ? local(due) : '', min: local(Date.now()) }));
  const actions = el('div', '', 'actions');
  const cancel = Object.assign(el('button', 'Huwag na'), { type: 'button' });
  cancel.addEventListener('click', close);
  actions.append(Object.assign(el('button', 'I-save', 'primary'), { type: 'submit' }), cancel);
  form.append(actions);
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      const { ok } = await askBox({ action: 'claudeEdit', id, title: head.value, text: words.value, privacy: who ? who.value : privacy, due: time.value ? new Date(time.value).getTime() : 0 });
      status(ok ? 'Na-save na.' : 'Kinuha na ito ni Claude, kaya hindi na mababago.', !ok);
      close();
      await refresh();
    } catch (error) { status(error.message, true); }
  });
  return form;
}
function givenRow(entry) {
  const { id, at, app, title, state, taken, due, url, why, held } = entry;
  const li = el('li');
  const quiet = state === 'taken' && Date.now() - taken > 2 * 3600e3;
  li.append(el('p', `${app}: ${title}`, 'job'), el('span', quiet ? 'Walang balita' : HELD[held] || GIVEN[state], `job badge ${{ waiting: 'waiting', taken: 'working', posted: 'done', missed: 'failed' }[quiet || held === 'channel' ? 'missed' : state]}`),
    el('p', `${due && state === 'waiting' ? `Ipo-post pagkalipas ng ${day(due)}` : day(at)}${why ? `. ${why}` : quiet ? `. Tingnan muna ang ${app} mo bago ulitin, para hindi madoble` : ''}`, 'job hint'));
  const actions = el('div', '', 'actions');
  const button = (text, action, ask) => {
    const b = Object.assign(el('button', text), { type: 'button' });
    b.addEventListener('click', async () => { if (ask && !confirm(ask)) return; b.disabled = true; try { await askBox({ action, id }); await refresh(); } catch (error) { b.disabled = false; status(error.message, true); } });
    actions.append(b);
  };
  if (url) actions.append(Object.assign(el('a', 'Tingnan ang post', 'button'), { href: url, target: '_blank', rel: 'noopener' }));
  if (state === 'waiting') {
    const change = Object.assign(el('button', 'Baguhin o i-schedule'), { type: 'button' });
    change.addEventListener('click', () => { const form = editGiven(entry, () => form.replaceWith(actions)); actions.replaceWith(form); form.querySelector('input').focus(); });
    actions.append(change);
  }
  if (state === 'missed' || quiet) button('Ulitin', 'claudeAgain', quiet ? `Sigurado ka bang wala pa ito sa ${app}?` : '');
  if (state !== 'taken' || quiet) button(state === 'waiting' ? 'Huwag nang i-post' : 'Alisin sa listahan', 'claudeDrop');
  li.append(actions);
  return li;
}
let rules = { paused: false, channel: '' };
function showGiven({ given, paused, channel }) {
  rules = { paused, channel };
  $('claude').hidden = false;
  $('paused').checked = paused;
  if (document.activeElement !== $('channel')) $('channel').value = channel;
  $('rulesSay').textContent = channel ? `Sa ${channel} lang magpo-post si Claude sa YouTube. Kapag iba ang naka-connect, hindi niya ito itutuloy.` : 'Isulat ito nang eksakto. Hangga\'t blangko, walang ipo-post si Claude sa YouTube.';
  if ($('given').querySelector('form')) return; // the owner is writing
  $('given').replaceChildren(...given.map(givenRow));
  if (!given.length) $('given').textContent = 'Walang video sa pila.';
}
async function saveRules(next) {
  try { showGiven(await askBox({ action: 'claudeRules', ...rules, ...next })); status('Na-save na.'); } catch (error) { $('paused').checked = rules.paused; status(error.message, true); }
}
$('rules').addEventListener('submit', (e) => { e.preventDefault(); $('channel').blur(); saveRules({ channel: $('channel').value }); });
$('paused').addEventListener('change', () => saveRules({ paused: $('paused').checked }));

async function refresh(fresh = false) {
  const got = await box('list', { fresh });
  line = { ...line, days: 7, woke: 0, ...got };
  show(true);
  askBox({ action: 'claudeList' }).then(showGiven, () => {});
  askBox({ action: 'autos' }).then(({ list }) => { if (Array.isArray(list)) { showAutos(list); draw(); } }, () => {});
  if ($('jobs').contains(document.activeElement) && document.activeElement.matches('select')) return; // a choice is open
  draw();
}

let sending = false;
addEventListener('beforeunload', (e) => { if (sending) e.preventDefault(); });

preset($('texts'), 'to');
preset($('music'), 'music');
$('shorts').addEventListener('change', () => { $('shortsNote').hidden = !$('shorts').value; });
$('pick').addEventListener('click', () => $('file').click());
$('file').addEventListener('change', () => { const files = [...$('file').files]; $('file').value = ''; sendAll(files); });
document.addEventListener('dragover', (e) => { if ($('inside').hidden || !e.dataTransfer?.types.includes('Files')) return; e.preventDefault(); document.body.classList.add('dropping'); });
document.addEventListener('dragleave', (e) => { if (!e.relatedTarget) document.body.classList.remove('dropping'); });
document.addEventListener('drop', (e) => { if ($('inside').hidden || !e.dataTransfer?.files.length) return; e.preventDefault(); document.body.classList.remove('dropping'); part('send'); const files = [...e.dataTransfer.files].filter((f) => f.type.startsWith('video/')); if (files.length) sendAll(files); else status('Video lang ang puwedeng ipadala dito.', true); });
async function sendAll(files) {
  if (!files.length || sending) return;
  const rows = files.map((f) => { const li = make('li'); const name = make('span', '', f.name); name.translate = false; li.append(name, make('b', '', `${Math.max(1, Math.round(f.size / 1e6))} MB`)); return li; });
  $('sendList').replaceChildren(...rows);
  $('sendList').hidden = false;
  sending = true;
  $('pick').disabled = true;
  $('progress').hidden = false;
  const lock = await navigator.wakeLock?.request('screen').catch(() => null);
  try {
    for (const [i, file] of files.entries()) {
      rows[i].className = 'now';
      const label = files.length > 1 ? ` ${i + 1} sa ${files.length}` : '';
      $('progress').value = 0;
      status(`Ipinapadala ang video${label}…`);
      const { url } = await box('send', { name: file.name, size: file.size, spoken: $('spoken').value, texts: $('texts').value, music: $('music').value, ...($('shorts').value && { shorts: $('shorts').value, aspect: '9:16' }) });
      await upload(url, file, (sent) => {
        $('progress').value = sent;
        status(`Ipinapadala ang video${label}… ${Math.round(sent * 100)}%`);
        rows[i].lastChild.textContent = `${Math.round(sent * 100)}%`;
      });
      rows[i].className = 'ok';
    }
    await refresh(true); // what was sent just now
    $('sendList').hidden = true;
    part('videos');
    status('Naipadala na. Puwede mo nang patayin ang cellphone. Balikan ito mamaya.');
  } catch (error) {
    status(error.message, true);
  } finally {
    lock?.release().catch(() => {});
    sending = false;
    $('pick').disabled = false;
    $('progress').hidden = true;
  }
}

$('refresh').addEventListener('click', async () => {
  $('refresh').disabled = true;
  try { await refresh(true); status(''); } catch (error) { status(error.message, true); }
  $('refresh').disabled = false;
});
// Shows new results without a tap.
setInterval(() => { if (!$('inside').hidden && !sending && !document.hidden && !$('refresh').disabled) refresh().catch(() => {}); }, 60000);
$('reveal').addEventListener('change', () => { $('password').type = $('reveal').checked ? 'text' : 'password'; });
$('login').addEventListener('submit', async (e) => {
  e.preventDefault();
  sessionStorage.setItem(KEY, $('password').value);
  try { await refresh(); status(''); } catch (error) { status(error.message, true); }
});

if (sessionStorage.getItem(KEY)) refresh().catch((error) => { show(Boolean(sessionStorage.getItem(KEY))); status(error.message, true); });
else show(false);
