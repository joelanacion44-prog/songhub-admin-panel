// Page for the unattended editor: sends videos to private storage and shows the results.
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
  let response;
  try {
    response = await fetch('/api/box', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-editor-password': encodeURIComponent(sessionStorage.getItem(KEY) || '') },
      body: JSON.stringify({ action, ...values }),
    });
  } catch {
    throw new Error('Hindi maabot ang server. I-check ang internet.');
  }
  const result = await response.json().catch(() => ({}));
  if (response.status === 401) {
    sessionStorage.removeItem(KEY);
    show(false);
  }
  if (!response.ok) throw new Error(result.error || `Nagka-error ang server (${response.status}).`);
  return result;
}

const STATUS = {
  waiting: 'Naghihintay ng edit',
  working: 'Ine-edit na sa cloud',
  done: 'Tapos na',
  failed: 'Hindi natapos',
};
const NOTES = { 'walang-boses': 'Walang narinig na nagsasalita sa video.', 'hindi-natuloy': 'Hindi natuloy ang edit. Subukang ipadala ulit.' };
const FILES = [['video.mp4', 'Video'], ['thumbnail.jpg', 'Thumbnail'], ['post.txt', 'Title at hashtags']];

function row(job) {
  const li = document.createElement('li');
  const name = document.createElement('p');
  name.className = 'job';
  name.textContent = job.name;
  const badge = document.createElement('span');
  badge.className = `job badge ${job.status}`;
  badge.textContent = STATUS[job.status];
  const state = document.createElement('p');
  state.className = 'job hint';
  state.textContent = `${new Date(job.sent).toLocaleString('fil-PH', { dateStyle: 'medium', timeStyle: 'short' })}${job.note ? `. ${NOTES[job.note] || ''}` : ''}`;
  const actions = document.createElement('div');
  actions.className = 'actions';
  for (const [file, label] of FILES) {
    if (!job.files[file]) continue;
    const link = document.createElement('a');
    link.className = 'button';
    link.href = `${job.files[file].url}${file === 'video.mp4' ? '&download=1' : ''}`;
    link.target = '_blank';
    link.rel = 'noopener';
    link.textContent = label;
    actions.append(link);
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

async function refresh() {
  const { jobs } = await box('list');
  show(true);
  $('jobs').replaceChildren(...jobs.map(row));
  if (!jobs.length) $('jobs').textContent = 'Wala pang video.';
}

// XMLHttpRequest, because fetch cannot report how much was sent.
const upload = (url, file, onProgress) => new Promise((resolve, reject) => {
  const request = new XMLHttpRequest();
  request.open('PUT', url);
  request.upload.onprogress = (e) => { if (e.lengthComputable) onProgress(e.loaded / e.total); };
  request.onload = () => (request.status < 300 ? resolve() : reject(new Error(`Hindi natanggap ang video (${request.status}). Subukan ulit.`)));
  request.onerror = () => reject(new Error('Naputol ang pagpapadala. I-check ang internet at subukan ulit.'));
  request.send(file);
});

let sending = false;
addEventListener('beforeunload', (e) => { if (sending) e.preventDefault(); });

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
      const { url } = await box('send', { name: file.name, size: file.size, spoken: $('spoken').value, texts: $('texts').value, music: $('music').value });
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
