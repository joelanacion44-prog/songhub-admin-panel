// Page for the unattended editor: sends videos to private storage and shows the results.
import { TYPES } from './graph.js';
import { preset } from './mine.js';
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
    openPublish({ platform, video, from: { job: job.id, file }, name: file, ...splitPost(words, Number(number) || 1), again, done: () => refresh().catch(() => {}) });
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
  for (const file of Object.keys(job.files).filter((name_) => name_.startsWith('video'))) actions.append(...postTo(job, file));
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

const GIVEN = { waiting: 'Naghihintay kay Claude', taken: 'Kinuha na ni Claude', posted: 'Na-post na', missed: 'Hindi na-post' };
function givenRow({ id, at, app, title, state, taken, url, why }) {
  const li = document.createElement('li');
  const make = (tag, textContent, className) => Object.assign(document.createElement(tag), { textContent, className });
  const quiet = state === 'taken' && Date.now() - taken > 2 * 3600e3;
  const when = new Date(at).toLocaleString('fil-PH', { dateStyle: 'medium', timeStyle: 'short' });
  li.append(make('p', `${app}: ${title}`, 'job'), make('span', quiet ? 'Walang balita' : GIVEN[state], `job badge ${{ waiting: 'waiting', taken: 'working', posted: 'done', missed: 'failed' }[quiet ? 'missed' : state]}`),
    make('p', `${when}${why ? `. ${why}` : quiet ? `. Tingnan muna ang ${app} mo bago ulitin, para hindi madoble` : ''}`, 'job hint'));
  const actions = make('div', '', 'actions');
  const button = (text, action, ask) => {
    const b = Object.assign(make('button', text, ''), { type: 'button' });
    b.addEventListener('click', async () => { if (ask && !confirm(ask)) return; b.disabled = true; try { await askBox({ action, id }); await refresh(); } catch (error) { b.disabled = false; status(error.message, true); } });
    actions.append(b);
  };
  if (url) actions.append(Object.assign(make('a', 'Tingnan ang post', 'button'), { href: url, target: '_blank', rel: 'noopener' }));
  if (state === 'missed' || quiet) button('Ulitin', 'claudeAgain', quiet ? `Sigurado ka bang wala pa ito sa ${app}?` : '');
  if (state !== 'taken' || quiet) button(state === 'waiting' ? 'Huwag nang i-post' : 'Alisin sa listahan', 'claudeDrop');
  li.append(actions);
  return li;
}
async function refresh() {
  const { jobs } = await box('list');
  show(true);
  askBox({ action: 'claudeList' }).then(({ given }) => { $('claude').hidden = !given.length; $('given').replaceChildren(...given.map(givenRow)); }, () => {});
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
