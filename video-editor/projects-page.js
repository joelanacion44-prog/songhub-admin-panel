// The page with all projects.
import { openNew } from './new-project.js';
import { BIN_DAYS, bin, current, copy, discard, list, load, pack, pieces, recover, remove, rename, shelve, sort, sweep, unpack } from './projects.js';

const $ = (id) => document.getElementById(id);
const make = (tag, className = '', text = '') => Object.assign(document.createElement(tag), { className, textContent: text });
const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const megas = (n) => (n >= 1e9 ? `${(n / 1e9).toFixed(1)} GB` : `${Math.max(1, Math.round(n / 1e6))} MB`);
const sizeOf = (e) => Object.values(e.sizes || {}).reduce((a, b) => a + b, 0);
const day = (at) => new Date(at).toLocaleString('fil-PH', { dateStyle: 'medium', timeStyle: 'short' });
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
  b.addEventListener('click', () => task(b));
  return b;
}
const go = (id, page) => work('Binubuksan ang project…', async () => { await load(id); location.href = page; });
// A window with one line to write. Gives the text, or null.
function ask(title, label, value, names = []) {
  $('askTitle').textContent = title; $('askLabel').firstElementChild.textContent = label; $('askField').value = value; $('folderNames').replaceChildren(...names.map((n) => Object.assign(make('option'), { value: n }))); $('askBox').returnValue = '';
  return new Promise((done) => { $('askBox').addEventListener('close', () => done($('askBox').returnValue === 'ok' ? $('askField').value : null), { once: true }); $('askBox').showModal(); $('askField').select(); });
}

/* ---------- a look at the film, piece after piece, without opening the editor ---------- */

let stopPeek = () => {};
async function peek(entry) {
  if (busy) return; stopPeek(); say('Kinukuha ang video…');
  let parts; try { parts = await pieces(entry.id); } catch (error) { say(error.message, true); return; } say(); if (!parts.length) { say('Walang video sa project na ito.', true); return; }
  const video = Object.assign(make('video'), { playsInline: true, controls: true }); const picture = Object.assign(make('img'), { alt: '' }); const urls = new Map(); const linkOf = (f) => { if (!urls.has(f)) urls.set(f, URL.createObjectURL(f)); return urls.get(f); }; let at = -1; let timer = 0; let over = false;
  const next = () => { clearTimeout(timer); if (over) return; at = (at + 1) % parts.length; const p = parts[at]; video.hidden = p.image; picture.hidden = !p.image; if (p.image) { video.pause(); picture.src = linkOf(p.file); timer = setTimeout(next, ((p.to - p.from) / p.speed) * 1000); return; }
    const src = linkOf(p.file); const start = () => { video.currentTime = p.from; video.playbackRate = Math.min(8, Math.max(0.1, p.speed)); video.play().catch(() => {}); }; if (video.src === src) start(); else { video.src = src; video.onloadedmetadata = start; } };
  video.ontimeupdate = () => { const p = parts[at]; if (p && !p.image && video.currentTime >= p.to - 0.05 && !video.paused) next(); }; video.onended = next; video.onerror = () => { if (!over) next(); };
  stopPeek = () => { over = true; clearTimeout(timer); video.pause(); video.onerror = null; video.removeAttribute('src'); video.load(); for (const u of urls.values()) URL.revokeObjectURL(u); stopPeek = () => {}; };
  $('peekName').textContent = entry.name; $('peekView').replaceChildren(video, picture); $('peekOpen').onclick = () => { $('peek').close(); go(entry.id, './#huling'); }; $('peek').showModal(); next();
}
$('peek').addEventListener('close', () => stopPeek());
$('peekShut').addEventListener('click', () => $('peek').close());

/* ---------- the cards ---------- */

const folders = () => [...new Set(shown.map((e) => e.folder).filter(Boolean))].sort((a, b) => a.localeCompare(b));
function still(entry) {
  const b = button('', 'still', () => peek(entry)); b.setAttribute('aria-label', `Panoorin ang ${entry.name}`); if (entry.thumb) b.style.backgroundImage = `url("${entry.thumb}")`;
  b.append(make('span', 'long', clock(entry.seconds))); return b;
}
function star(entry) {
  const b = button('', 'star', () => work('', async () => { await sort(entry.id, { star: !entry.star }); })); b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.500l2.600 5.400 5.900.8-4.300 4.100 1 5.900-5.200-2.800-5.200 2.800 1-5.900-4.300-4.100 5.900-.8z"/></svg>'; b.setAttribute('aria-pressed', String(Boolean(entry.star))); b.setAttribute('aria-label', entry.star ? 'Alisin sa paborito' : 'Gawing paborito'); return b;
}
function menu(entry) {
  const more = make('details', 'more'); const keys = make('div', 'more-keys'); const shut = (task) => () => { more.open = false; task(); };
  keys.append(
    button('Palitan ang pangalan', '', shut(async () => { const name = await ask('Palitan ang pangalan', 'Pangalan ng project', entry.name); if (name?.trim()) work('', async () => { await rename(entry.id, name); }); })),
    button(entry.folder ? 'Ilipat ng folder' : 'Ilagay sa folder', '', shut(async () => { const folder = await ask('Folder ng project', 'Pangalan ng folder (blangko kung wala)', entry.folder || '', folders()); if (folder !== null) work('', async () => { await sort(entry.id, { folder }); }); })),
    button('Kopyahin', '', shut(() => work('Kinokopya…', async () => { await copy(entry.id); return 'Nakopya ang project.'; }))),
    button('I-download', '', shut(() => work('Inihahanda ang file…', async () => {
      const link = Object.assign(make('a'), { href: URL.createObjectURL(await pack(entry.id)), download: `${entry.name.replace(/[\\/:*?"<>|]/g, ' ')}.videoproject` });
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 60e3);
      return 'Na-download ang project. Buksan ang file na iyon dito sa kabilang device.';
    }))),
    button('Burahin', 'danger', shut(() => work('Binubura…', async () => { await discard(entry.id); return `Nasa Basurahan na ang “${entry.name}”. Puwede pang ibalik sa loob ng ${BIN_DAYS} araw.`; }))),
  );
  const head = make('summary'); head.setAttribute('aria-label', `Iba pa sa ${entry.name}`); more.append(head, keys); return more;
}
document.addEventListener('pointerdown', (e) => { for (const d of document.querySelectorAll('.more[open]')) if (!d.contains(e.target)) d.open = false; });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') for (const d of document.querySelectorAll('.more[open]')) { d.open = false; d.firstElementChild.focus(); } });
function about(entry, now) {
  const words = make('div', 'about'); const name = make('h3', '', entry.name); name.translate = false; words.append(name, make('p', '', `${entry.clips} clip, ${megas(sizeOf(entry))}`), make('p', '', day(entry.at)));
  if (entry.id === now) words.append(make('p', 'now', 'Ito ang nakabukas sa Editor')); if (entry.folder) { const f = make('p', 'folder', entry.folder); f.translate = false; words.append(f); } return words;
}
const doors = (entry) => { const row = make('div', 'actions'); row.append(button('Buksan', 'primary', () => go(entry.id, './#huling')), button('Live editor', '', () => go(entry.id, 'live.html#huling'))); return row; };
function card(entry, now) { const li = make('li', entry.star ? 'liked' : ''); li.dataset.id = entry.id; const row = doors(entry); row.append(menu(entry)); li.append(still(entry), star(entry), about(entry, now), row); return li; }
function lead(entry, now) {
  const words = make('div', 'lead-words'); words.append(make('small', '', entry.id === now ? 'Nakabukas sa Editor' : 'Huling ginawa'), about({ ...entry, folder: '' }, ''), doors(entry)); words.querySelector('.primary').textContent = 'Ituloy ang edit'; $('lead').replaceChildren(still(entry), words);
}

let shown = [];
let only = ''; // '', '*' for the favourites, or '/name' of a folder
const recall = localStorage.getItem('projects-order'); if ([...$('order').options].some((o) => o.value === recall)) $('order').value = recall;
const ORDERS = { at: (a, b) => b.at - a.at, name: (a, b) => a.name.localeCompare(b.name, 'fil', { numeric: true }), seconds: (a, b) => b.seconds - a.seconds, size: (a, b) => sizeOf(b) - sizeOf(a) };
let nowOpen = null;
function draw() {
  const plain = (t) => t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); const find = plain($('find').value.trim()); const groups = [['', 'Lahat', shown.length], ['*', 'Paborito', shown.filter((e) => e.star).length], ...folders().map((f) => [`/${f}`, f, shown.filter((e) => e.folder === f).length])].filter(([id, , n]) => !id || n); if (!groups.some(([id]) => id === only)) only = '';
  $('folders').hidden = groups.length < 2; $('folders').replaceChildren(...groups.map(([id, name, n]) => { const b = button('', '', () => { only = id; draw(); }); const t = make('span', '', name); if (id.startsWith('/')) t.translate = false; b.append(t, make('b', '', String(n))); b.setAttribute('aria-pressed', String(id === only)); return b; }));
  const fits = shown.filter((e) => (!only || (only === '*' ? e.star : `/${e.folder}` === only)) && plain(`${e.name} ${e.folder || ''}`).includes(find)).sort(ORDERS[$('order').value]);
  $('list').replaceChildren(...fits.map((e) => card(e, nowOpen))); $('nothing').hidden = fits.length > 0 || !shown.length;
}
async function show() {
  const [all, now, gone] = await Promise.all([list(), current(), bin()]);
  shown = all; nowOpen = now;
  $('tools').hidden = all.length < 2; $('none').hidden = all.length > 0; $('lead').hidden = !all.length; if (all.length) lead(all.find((e) => e.id === now) || all[0], now);
  draw();
  $('binPart').hidden = !gone.length; $('binMany').textContent = gone.length || '';
  $('bin').replaceChildren(...gone.map((e) => { const li = make('li'); const words = make('div'); const name = make('strong', '', e.name); name.translate = false; const left = Math.max(1, Math.ceil((e.gone + BIN_DAYS * 864e5 - Date.now()) / 864e5)); words.append(name, make('small', '', `${megas(sizeOf(e))}, ${left} araw pa`)); li.append(words, button('Ibalik', '', () => work('', async () => { await recover(e.id); return `Naibalik ang “${e.name}”.`; })), button('Burahin na', 'danger', () => { if (confirm(`Burahin ang "${e.name}"? Hindi na ito mababawi.`)) work('Binubura…', async () => { await remove(e.id); return 'Nabura ang project.'; }); })); return li; }));
  const room = await navigator.storage?.estimate?.().catch(() => null);
  $('room').hidden = !(room?.quota && (all.length || gone.length)); if (!$('room').hidden) { $('roomSay').textContent = `Gamit na storage ng site: ${megas(room.usage)} sa ${megas(room.quota)}.`; const part = room.usage / room.quota; $('roomBar').style.width = `${Math.min(100, Math.max(1, part * 100))}%`; $('room').classList.toggle('full', part > 0.8); }
}
$('find').addEventListener('input', draw);
$('order').addEventListener('change', () => { localStorage.setItem('projects-order', $('order').value); draw(); });
$('new').addEventListener('click', () => openNew('both'));
$('import').addEventListener('click', () => $('file').click());
$('file').addEventListener('change', () => {
  const [file] = $('file').files;
  $('file').value = '';
  if (file) work('Binubuksan ang file…', async () => `Naidagdag ang "${(await unpack(file)).name}".`);
});
document.addEventListener('dragover', (e) => { if (e.dataTransfer?.types.includes('Files')) e.preventDefault(); });
document.addEventListener('drop', (e) => { const file = [...(e.dataTransfer?.files || [])].find((f) => /\.videoproject$/i.test(f.name)); if (!e.dataTransfer?.files.length) return; e.preventDefault(); if (file) work('Binubuksan ang file…', async () => `Naidagdag ang "${(await unpack(file)).name}".`); else say('File ng project lang (.videoproject) ang puwedeng i-drop dito.', true); });
await work('', async () => {
  navigator.storage?.persist?.().catch(() => {}); // the browser should not clear the projects by itself
  await sweep().catch((error) => console.warn('Bin', error));
  await shelve();
});
