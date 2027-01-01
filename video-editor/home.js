// What the home page shows besides choosing a video: how things stand today, the last projects, what the styles look like, and the tools.
import { hourName, nextAuto } from './auto-list.js';
import { role } from './owner.js';
import { list as projects, load } from './projects.js';
import { askBox } from './publish.js';
import { isDone, loadPosts } from './schedule.js';

const $ = (id) => document.getElementById(id);
const make = (tag, className = '', text = '') => Object.assign(document.createElement(tag), { className, textContent: text });
const day = (t) => { const d = new Date(t); const now = new Date(); const n = Math.round((new Date(d).setHours(0, 0, 0, 0) - new Date(now).setHours(0, 0, 0, 0)) / 864e5); return n === 0 ? 'Ngayon' : n === 1 ? 'Bukas' : d.toLocaleDateString('fil-PH', { weekday: 'long' }); };

/* ---------- today, for the owner ---------- */

// tile: { id, robot, name, big, small, href or act, warn }
function tile({ id, robot, name, big, small, href, act, warn }) {
  const el = href ? Object.assign(make('a', 'tile'), { href }) : Object.assign(make('button', 'tile'), { type: 'button' }); el.dataset.id = id; if (act) el.addEventListener('click', act); el.classList.toggle('warn', Boolean(warn));
  const words = make('span'); words.append(make('small', '', name), make('strong', '', big), make('small', 'more', small)); el.append(Object.assign(make('img'), { src: `art/hq-${robot}.webp`, alt: '' }), words); return el;
}
const put = (t) => { const old = $('tiles').querySelector(`[data-id=${t.id}]`); const made = tile(t); if (old) old.replaceWith(made); else $('tiles').append(made); };
async function aiTile() {
  const { leftNow, openMeter } = await import('./ai-meter.js'); let m = null; try { m = JSON.parse(localStorage.getItem('ai-meter'))?.models?.['openai/gpt-oss-120b']; } catch { /* nothing counted yet */ }
  const n = leftNow(m); put({ id: 'ai', robot: 'gen', name: 'Libreng AI', big: n ? `${n.left} tanong` : 'Hindi pa nababasa', small: n ? `sa ${n.limit} bawat araw` : 'Pindutin para tingnan', act: openMeter, warn: n && n.left < n.limit * 0.1 });
}
function today() {
  $('tiles').hidden = false;
  put({ id: 'auto', robot: 'night', name: 'Sunod na automation', big: 'Tinitingnan…', small: '', href: 'nodes.html#auto' });
  const next = loadPosts().filter((p) => p.at > Date.now() && !isDone(p)).sort((a, b) => a.at - b.at); // what this device wrote in the calendar
  put({ id: 'post', robot: 'schedule', name: 'Naka-schedule na post', big: next.length ? `${next.length} post` : 'Wala pa', small: next.length ? `Una: ${day(next[0].at)}, ${hourName(new Date(next[0].at).getHours())}` : 'Buksan ang kalendaryo', href: 'calendar.html' });
  put({ id: 'ai', robot: 'gen', name: 'Libreng AI', big: '…', small: '', act: () => {} }); aiTile().catch((error) => console.warn(error));
  put({ id: 'people', robot: 'security', name: 'Mga user', big: 'Tinitingnan…', small: '', href: 'control.html' });
  askBox({ action: 'autos' }).then(({ list }) => { const a = nextAuto(list); put({ id: 'auto', robot: 'night', name: 'Sunod na automation', big: a ? `${day(a.next)}, ${hourName(new Date(a.next).getHours())}` : 'Naka-off', small: a ? a.name : 'I-on para kusang gumawa', href: 'nodes.html#auto' }); }).catch(() => put({ id: 'auto', robot: 'night', name: 'Sunod na automation', big: 'Hindi mabasa', small: 'Pindutin para buksan', href: 'nodes.html#auto' }));
}
let told = null; let owner = false;
const people = ({ wait, users, online }) => put({ id: 'people', robot: 'security', name: 'Mga user', big: wait ? `${wait} naghihintay` : `${users} user`, small: wait ? 'Kailangan ang pagpayag mo' : `${online} online ngayon`, href: 'control.html', warn: wait });
addEventListener('home-people', (e) => { told = e.detail; if (owner) people(told); });

/* ---------- the last projects of this device ---------- */

const long = (s) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;
async function recent() {
  const all = (await projects()).slice(0, 6); $('recent').hidden = !all.length;
  $('recentList').replaceChildren(...all.map((p) => { const li = make('li'); const b = Object.assign(make('button', 'work'), { type: 'button' }); b.append(p.thumb ? Object.assign(make('img'), { src: p.thumb, alt: '', loading: 'lazy' }) : make('span', 'blank'), make('strong', '', p.name), make('small', '', `${long(p.seconds)}, ${new Date(p.at).toLocaleDateString('fil-PH', { month: 'short', day: 'numeric' })}`));
    b.addEventListener('click', async () => { b.disabled = true; try { await load(p.id); location.href = 'live.html#huling'; } catch (error) { console.warn(error); location.href = 'projects.html'; } }); li.append(b); return li; }));
}

/* ---------- the styles and the tools ---------- */

const STYLES = [['roblox', 'Roblox', 'Obby at laro'], ['piksel', '3D piksel', 'Kuwento sa baryo'], ['komiks', 'Komiks', 'Makapal na guhit'], ['block', 'Cinematic', 'Parang animated film'], ['bloke', '3D bloke', 'Nakakatawa'], ['cine', 'Cine', 'Malambot na kulay'], ['stick', 'Stickman', 'Itim at puti'], ['craft', 'Craft', 'Ginupit na papel'], ['flat', 'Flat 2D', 'Simple at malinis']];
const TOOLS = [['nodes.html', 'Nodes', 'Mula ideya hanggang post, kusa', 'f4', true], ['live.html', 'Live editor', 'Panoorin ang 9 na bot habang nag-e-edit', 'f5'], ['office.html', 'Bot office', 'Utusan ang 24 na bot', 'f1b', true], ['chat.html', 'AI chat', 'Ideya, script at title', 'f2b'], ['photo.html', 'Photo editor', 'Larawan, thumbnail at collage', 'f3'], ['youtube.html', 'YouTube', 'Views at Flop report', 'park', true]];
function showRest(all) { // all: the owner may use everything; the others see only what is open to them
  $('madeList').replaceChildren(...STYLES.map(([id, name, about]) => { const li = make('li'); const el = all ? Object.assign(make('a', 'style'), { href: `nodes.html#style=${id}` }) : make('div', 'style'); el.append(Object.assign(make('img'), { src: `art/home-${id}.webp`, alt: '', width: 396, height: 704, loading: 'lazy' })); const w = make('span'); w.append(make('strong', '', name), make('small', '', about), ...(all ? [make('b', '', 'Gawin ang ganito')] : [])); el.append(w); li.append(el); return li; }));
  $('toolList').replaceChildren(...TOOLS.filter((t) => all || !t[4]).map(([href, name, about, floor]) => { const a = Object.assign(make('a', `tool floor-${floor}`), { href }); const w = make('span'); w.append(make('strong', '', name), make('small', '', about)); a.append(w); return a; })); $('toolList').classList.toggle('few', !all);
}
showRest(false);
if (window.top === window) {
  if (document.documentElement.classList.contains('jarvis')) import('./jarvis-home.js').then((m) => m.startHome(role)).catch((error) => console.warn(error));
  recent().catch((error) => console.warn(error));
  role().then((state) => { owner = Boolean(state.inside); if (owner) { showRest(true); today(); if (told) people(told); } }).catch((error) => console.warn(error));
}
