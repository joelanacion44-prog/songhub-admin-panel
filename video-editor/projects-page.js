// The page with all projects.
import { openNew } from './new-project.js';
import { current, copy, list, load, pack, remove, rename, shelve, unpack } from './projects.js';

const $ = (id) => document.getElementById(id);
const make = (tag, className = '', text = '') => Object.assign(document.createElement(tag), { className, textContent: text });
const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const megas = (n) => (n >= 1e9 ? `${(n / 1e9).toFixed(1)} GB` : `${Math.max(1, Math.round(n / 1e6))} MB`);
const say = (text = '', bad = false) => { $('note').textContent = text; $('note').classList.toggle('bad', bad); };
let busy = false;
async function work(text, task) {
  if (busy) return;
  busy = true;
  document.body.setAttribute('aria-busy', 'true');
  say(text);
  try { say(await task() || ''); } catch (error) {
    console.warn(error);
    say(error.name === 'QuotaExceededError' ? 'Puno na ang storage ng device. Mag-download at magbura muna ng lumang project.' : error.message, true);
  }
  busy = false;
  document.body.removeAttribute('aria-busy');
  await show();
}
function button(text, className, task) {
  const b = Object.assign(make('button', className, text), { type: 'button' });
  b.addEventListener('click', task);
  return b;
}
const go = (id, page) => work('Binubuksan ang project…', async () => { await load(id); location.href = page; });

function card(entry, now) {
  const li = make('li');
  const picture = make('div', 'still');
  if (entry.thumb) picture.style.backgroundImage = `url("${entry.thumb}")`;
  const size = Object.values(entry.sizes).reduce((a, b) => a + b, 0);
  const title = make('h3', '', entry.name);
  const about = make('p', '', `${clock(entry.seconds)}, ${entry.clips} clip, ${megas(size)}. ${new Date(entry.at).toLocaleString('fil-PH', { dateStyle: 'medium', timeStyle: 'short' })}`);
  const open = make('div', 'actions');
  open.append(button('Buksan', 'primary', () => go(entry.id, './#huling')), button('Live editor', '', () => go(entry.id, 'live.html#huling')));
  const more = make('details');
  const rest = make('div', 'actions');
  rest.append(
    button('Palitan ang pangalan', '', () => { const name = prompt('Pangalan ng project', entry.name); if (name) work('', async () => { await rename(entry.id, name); }); }),
    button('Kopyahin', '', () => work('Kinokopya…', async () => { await copy(entry.id); return 'Nakopya ang project.'; })),
    button('I-download', '', () => work('Inihahanda ang file…', async () => {
      const link = Object.assign(make('a'), { href: URL.createObjectURL(await pack(entry.id)), download: `${entry.name.replace(/[\\/:*?"<>|]/g, ' ')}.videoproject` });
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 60e3);
      return 'Na-download ang project. Buksan ang file na iyon dito sa kabilang device.';
    })),
    button('Burahin', 'danger', () => { if (confirm(`Burahin ang "${entry.name}"? Hindi na ito mababawi.`)) work('Binubura…', async () => { await remove(entry.id); return 'Nabura ang project.'; }); }),
  );
  more.append(make('summary', '', 'Iba pa'), rest);
  const words = make('div');
  words.append(title, about);
  if (entry.id === now) words.append(make('p', 'now', 'Ito ang nakabukas sa Editor'));
  words.append(open, more);
  li.append(picture, words);
  return li;
}
let shown = [];
async function show() {
  const [all, now] = await Promise.all([list(), current()]);
  shown = all;
  const find = $('find').value.trim().toLowerCase();
  $('list').replaceChildren(...all.filter((e) => e.name.toLowerCase().includes(find)).map((e) => card(e, now)));
  $('findPart').hidden = all.length < 5;
  $('none').hidden = all.length > 0;
  const room = await navigator.storage?.estimate?.().catch(() => null);
  $('room').textContent = room?.quota && all.length ? `Gamit na storage ng site: ${megas(room.usage)} sa ${megas(room.quota)}.` : '';
}
$('find').addEventListener('input', () => { if (shown.length) show(); });
$('new').addEventListener('click', () => openNew('both'));
$('import').addEventListener('click', () => $('file').click());
$('file').addEventListener('change', () => {
  const [file] = $('file').files;
  $('file').value = '';
  if (file) work('Binubuksan ang file…', async () => `Naidagdag ang "${(await unpack(file)).name}".`);
});
await work('', async () => {
  navigator.storage?.persist?.().catch(() => {}); // the browser should not clear the projects by itself
  await shelve();
});
