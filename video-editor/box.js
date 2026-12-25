// Page for the unattended editor: sends videos to private storage and shows the results.
import { splitPost, TYPES } from './graph.js';
import { preset } from './mine.js';
import { phoneButton } from './phone.js';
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
const FILES = [['video.mp4', 'Video'], ['video-2.mp4', 'Short 2'], ['video-3.mp4', 'Short 3'], ['thumbnail.jpg', 'Thumbnail'], ['post.txt', 'Title at hashtags']];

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

function row(job) {
  const li = document.createElement('li');
  const name = document.createElement('p');
  name.className = 'job';
  name.textContent = job.nodes ? `Nodes: ${job.name.replaceAll('-', ' ')}` : job.name;
  const badge = document.createElement('span');
  badge.className = `job badge ${job.status}`;
  badge.textContent = job.nodes && job.status === 'working' ? `Ginagawa: ${TYPES[job.step]?.name || 'Nodes'}` : STATUS[job.status];
  const state = document.createElement('p');
  state.className = 'job hint';
  state.textContent = `${new Date(job.sent).toLocaleString('fil-PH', { dateStyle: 'medium', timeStyle: 'short' })}${job.note ? `. ${NOTES[job.note] || ''}` : ''}${job.posted?.length ? `. Na-post na sa ${job.posted.map(appOf).join(', ')}` : ''}${job.missed?.length ? `. Hindi na-post sa ${job.missed.map(appOf).join(', ')}, subukan ulit dito` : ''}`;
  const actions = document.createElement('div');
  actions.className = 'actions';
  for (const [file, label] of FILES) {
    if (!job.files[file]) continue;
    const link = document.createElement('a');
    link.className = 'button';
    link.href = `${job.files[file].url}${file.startsWith('video') ? '&download=1' : ''}`;
    link.target = '_blank';
    link.rel = 'noopener';
    link.textContent = job.files['video-2.mp4'] && file.startsWith('video') ? `${job.nodes ? 'Video' : 'Short'} ${file.match(/-(\d)/)?.[1] || 1}` : label;
    actions.append(link);
  }
  const films = Object.keys(job.files).filter((name_) => name_.startsWith('video'));
  for (const file of films) {
    const number = Number(file.match(/-(\d)/)?.[1]) || 1;
    const look = phoneButton(async () => {
      status('Kinukuha ang video…');
      const video = await fetch(job.files[file].url).then((r) => (r.ok ? r.blob() : null)).catch(() => null);
      status(video ? '' : 'Hindi makuha ang video. I-check ang internet at subukan ulit.', !video);
      return video;
    }, async () => splitPost(job.files['post.txt'] ? await fetch(job.files['post.txt'].url).then((r) => r.text()).catch(() => '') : '', number));
    if (films.length > 1) look.textContent += ` ${number}`;
    actions.append(look, ...postTo(job, file));
  }
  const remove = document.createElement('button');
  remove.type = 'button';
  remove.textContent = 'Burahin';
  remove.setAttribute('aria-label', `Burahin ang ${job.name}`);
  remove.addEventListener('click', async () => {
    if (!confirm(`Burahin ang ${job.name} at ang resulta nito?`)) return;
    remove.disabled = true;
    try {
      await box('remove', { id: job.id });
      await refresh();
    } catch (error) {
      remove.disabled = false;
      status(error.message, true);
    }
  });
  actions.append(remove);
  if (job.files['thumbnail.jpg']) {
    const picture = document.createElement('img');
    picture.src = job.files['thumbnail.jpg'].url;
    picture.alt = '';
    li.append(picture);
  }
  li.append(name, badge, state, actions);
  return li;
}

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

async function refresh() {
  const { jobs } = await box('list');
  show(true);
  askBox({ action: 'claudeList' }).then(showGiven, () => {});
  $('jobs').replaceChildren(...jobs.map(row));
  if (!jobs.length) $('jobs').textContent = 'Wala pang video.';
}

let sending = false;
addEventListener('beforeunload', (e) => { if (sending) e.preventDefault(); });

preset($('texts'), 'to');
preset($('music'), 'music');
$('shorts').addEventListener('change', () => { $('shortsNote').hidden = !$('shorts').value; });
$('pick').addEventListener('click', () => $('file').click());
$('file').addEventListener('change', async () => {
  const files = [...$('file').files];
  $('file').value = '';
  if (!files.length) return;
  sending = true;
  $('pick').disabled = true;
  $('progress').hidden = false;
  const lock = await navigator.wakeLock?.request('screen').catch(() => null);
  try {
    for (const [i, file] of files.entries()) {
      const label = files.length > 1 ? ` ${i + 1} sa ${files.length}` : '';
      $('progress').value = 0;
      status(`Ipinapadala ang video${label}…`);
      const { url } = await box('send', { name: file.name, size: file.size, spoken: $('spoken').value, texts: $('texts').value, music: $('music').value, ...($('shorts').value && { shorts: $('shorts').value, aspect: '9:16' }) });
      await upload(url, file, (part) => {
        $('progress').value = part;
        status(`Ipinapadala ang video${label}… ${Math.round(part * 100)}%`);
      });
    }
    await refresh();
    status('Naipadala na. Puwede mo nang patayin ang cellphone. Balikan ito mamaya.');
  } catch (error) {
    status(error.message, true);
  } finally {
    lock?.release().catch(() => {});
    sending = false;
    $('pick').disabled = false;
    $('progress').hidden = true;
  }
});

$('refresh').addEventListener('click', async () => {
  $('refresh').disabled = true;
  try { await refresh(); status(''); } catch (error) { status(error.message, true); }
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
