// The content calendar: a month with the ideas, the hours of the automations, the planned posts and the videos that are out. Ideas can be written and moved here.
import { newNode, readGraph } from './graph.js';
import { dayName, dayOf, fillPlan, freeDays, readPlan, writePlan } from './idea-plan.js';
import { key, make } from './pins.js';
import { calendarOf, change, covered, gather, monthBy, weeksOf } from './plan-board.js';
import { askBox } from './publish.js';
import { loadPosts } from './schedule.js';

const $ = (id) => document.getElementById(id); const BOARD = 'editor-nodes';
const KINDS = { idea: 'Ideya', auto: 'Automation', post: 'Naka-planong post', video: 'Nasa YouTube na' };
let autos = []; let videos = []; let list = []; let month = dayOf().slice(0, 7); let picked = dayOf(); let carried = null;
const board = () => { try { return readGraph(JSON.parse(localStorage.getItem(BOARD))); } catch { return null; } };
const say = (text, bad = false) => { $('calSay').textContent = text; $('calSay').classList.toggle('bad', bad); };
const hour = (h) => `${h % 12 || 12} ${h < 12 ? 'AM' : 'PM'}`;
const signedIn = () => Boolean(sessionStorage.getItem('editor-password'));

function look() { const days = weeksOf(month); const today = dayOf(); const more = { board: board(), autos, posts: loadPosts(), videos }; list = gather({ ...more, from: days[0], to: days.at(-1) }); draw(days, today, gather({ ...more, from: today, to: new Date(Date.parse(today) + 60 * 86400e3).toISOString().slice(0, 10) })); }

// Writes an idea to the board of this device and to every automation that has it. A new one goes to the first calendar that has room that day.
async function save(from, to, homes = null) {
  const graph = board(); const node = calendarOf(graph); const mine = !homes || homes.includes('board'); let did = 0;
  const ones = autos.filter((a) => calendarOf(a.graph) && (homes ? homes.includes(a.id) : true)); const news = []; let refused = false;
  for (const a of homes ? ones : ones.slice(0, 1)) { const next = change(calendarOf(a.graph).values.list, from, to); if (next === null) { refused = true; continue; } const g = structuredClone(a.graph); calendarOf(g).values.list = next; news.push({ ...a, graph: g }); }
  if (!homes && refused) return 'May ideya na sa araw na iyon.';
  if (mine) {
    const g = graph || { nodes: [], wires: [] }; const n = calendarOf(g) || (homes ? null : newNode(`c${Date.now().toString(36)}`, 'calendar', 40, 40));
    if (n) { const next = change(n.values.list, from, to); if (next === null) { if (!homes && !news.length) return 'May ideya na sa araw na iyon.'; } else { n.values.list = next; if (!calendarOf(g)) g.nodes.push(n); localStorage.setItem(BOARD, JSON.stringify(g)); did++; } }
  }
  for (const a of news) { autos = (await askBox({ action: 'autoSave', auto: a })).list; did++; }
  if (node === null && did === 0) return 'Hindi na-save. Subukan ulit.'; return '';
}
async function act(from, to, homes, done) { say('Sine-save…'); try { const why = await save(from, to, homes); look(); say(why || done, Boolean(why)); return !why; } catch (error) { look(); say(error.message, true); return false; } }

function chip(x) { const c = make('span', '', `cal-chip ${x.kind}${x.done ? ' done' : ''}`); const words = make('span', x.text); words.translate = false; c.append(...(x.hour === undefined ? [] : [make('b', hour(x.hour))]), words); return c; }
function draw(days, today, ahead) {
  const [y, m] = month.split('-').map(Number); $('calMonth').textContent = new Date(Date.UTC(y, m - 1, 15)).toLocaleDateString('fil-PH', { month: 'long', year: 'numeric', timeZone: 'UTC' });
  if (!$('calNames').children.length) { $('calNames').append(...days.slice(0, 7).map((d) => make('span', new Date(`${d}T00:00:00Z`).toLocaleDateString('fil-PH', { weekday: 'short', timeZone: 'UTC' })))); $('calKey').append(...Object.entries(KINDS).map(([id, name]) => make('li', name, id))); }
  const run = covered(ahead, today); const next = ahead.find((x) => x.kind === 'auto'); const posted = list.filter((x) => x.kind === 'video' && x.d.startsWith(month)).length;
  const tile = (name, big, small, tone = '') => { const t = make('div', '', tone); t.append(make('small', name), make('strong', big), make('span', small)); return t; };
  $('calStats').replaceChildren(tile('May ideya', run.days ? `${run.days} araw` : 'Wala pa', run.days ? `Walang laman mula ${dayName(run.gap, today)}` : 'Magdagdag, o punuin mula sa uso', run.days < 2 ? 'warn' : ''), tile('Susunod na automation', next ? hour(next.hour) : 'Wala', next ? dayName(next.d, today) : signedIn() ? 'I-on ang Automation sa Nodes' : 'Mag-sign in para makita'), tile('Nai-post ngayong buwan', String(posted), videos.length ? 'Galing sa YouTube' : 'Lalabas kapag naka-connect ang YouTube'));
  $('calGrid').replaceChildren(...days.map((d) => {
    const mine = list.filter((x) => x.d === d); const cell = make('button', '', `cal-cell${d.startsWith(month) ? '' : ' other'}${d === today ? ' today' : ''}${d === picked ? ' on' : ''}${d < today ? ' past' : ''}`); cell.type = 'button'; cell.dataset.d = d; cell.setAttribute('aria-pressed', String(d === picked)); cell.setAttribute('aria-label', `${dayName(d, today)}: ${mine.length ? mine.map((x) => `${KINDS[x.kind]}, ${x.text}`).join('; ').slice(0, 200) : 'walang laman'}`);
    const chips = make('span', '', 'cal-chips'); for (const x of mine.slice(0, 3)) { const c = chip(x); if (x.kind === 'idea' && !x.done) { c.draggable = true; c.addEventListener('dragstart', (e) => { carried = x; e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', x.text); }); } chips.append(c); } if (mine.length > 3) chips.append(make('small', `+${mine.length - 3}`));
    cell.append(make('b', String(Number(d.slice(8))), 'cal-n'), chips); cell.addEventListener('click', () => { picked = d; look(); if (matchMedia('(max-width:999px)').matches) $('calDay').scrollIntoView({ block: 'nearest', behavior: 'smooth' }); });
    if (d >= today) { cell.addEventListener('dragover', (e) => { if (carried) { e.preventDefault(); cell.classList.add('over'); } }); cell.addEventListener('dragleave', () => cell.classList.remove('over')); cell.addEventListener('drop', (e) => { e.preventDefault(); const x = carried; carried = null; cell.classList.remove('over'); if (x && x.d !== d) { picked = d; act({ d: x.d, t: x.text }, { d, t: x.text }, x.homes, `Inilipat sa ${dayName(d, today)}.`); } }); }
    return cell;
  }));
  day(today);
}
function form(d, x = null) {
  const today = dayOf(); const f = make('form', '', 'cal-form'); const text = Object.assign(make('textarea'), { rows: 3, maxLength: 400, required: true, value: x?.text || '', placeholder: 'Hal. Bakit umiilaw ang mata ng pusa sa dilim?' }); const label = make('label', x ? 'Ideya' : 'Bagong ideya'); label.append(text); const date = Object.assign(make('input'), { type: 'date', value: d, min: today }); const when = make('label', 'Araw'); when.append(date); const row = make('div', '', 'actions');
  row.append(Object.assign(make('button', x ? 'I-save' : 'Idagdag', 'primary'), { type: 'submit' }), key('Hook check', async () => { const { openHook } = await import('./hook-check.js'); openHook({ line: text.value, story: text.value, ask: (values) => fetch('/api/post', { method: 'POST', headers: { 'content-type': 'application/json', 'x-editor-password': encodeURIComponent(sessionStorage.getItem('editor-password') || '') }, body: JSON.stringify(values) }).then(async (r) => { const b = await r.json().catch(() => ({})); if (!r.ok) throw new Error(b.error || `Nagka-error ang server (${r.status}).`); return b; }), use: (line) => { text.value = line; } }); }));
  if (x) row.append(key('Alisin', () => act({ d: x.d, t: x.text }, null, x.homes, 'Inalis ang ideya.')));
  f.append(label, when, row); f.addEventListener('submit', async (e) => { e.preventDefault(); const t = text.value.replace(/\s+/g, ' ').trim(); if (!t || !date.value) return; picked = date.value; month = picked.slice(0, 7); await act(x ? { d: x.d, t: x.text } : null, { d: date.value, t }, x?.homes || null, x ? 'Na-save.' : `Nasa ${dayName(date.value, today)} na ang ideya.`); }); return f;
}
function day(today) {
  const mine = list.filter((x) => x.d === picked); const box = $('calDay'); const inside = [make('h3', dayName(picked, today))];
  for (const x of mine) {
    const one = make('article', '', `cal-one ${x.kind}`); const head = make('small', [KINDS[x.kind], x.hour !== undefined && hour(x.hour), x.views !== undefined && `${x.views.toLocaleString('en-US')} views`, x.done && x.kind !== 'video' && 'tapos na'].filter(Boolean).join(', ')); const mayEdit = x.kind === 'idea' && !x.done && x.d >= today; if (!mayEdit) one.append(head);
    if (mayEdit) one.append(form(x.d, x)); else { const p = make('p', x.text); p.translate = false; one.append(p); }
    if (x.kind === 'auto') one.append(Object.assign(make('a', 'Buksan sa Bot office', 'button'), { href: 'office.html#auto' })); if (x.kind === 'post') one.append(Object.assign(make('a', 'Buksan ang mga post', 'button'), { href: 'office.html' })); if (x.kind === 'video') one.append(Object.assign(make('a', 'Panoorin', 'button'), { href: `https://www.youtube.com/watch?v=${encodeURIComponent(x.id)}`, target: '_blank', rel: 'noopener noreferrer' })); inside.push(one);
  }
  if (!mine.length) inside.push(make('p', picked < today ? 'Walang nangyari sa araw na ito.' : 'Wala pang laman ang araw na ito.', 'cal-none')); if (picked >= today && !mine.some((x) => x.kind === 'idea' && !x.done)) inside.push(form(picked)); box.replaceChildren(...inside);
}

$('calBack').addEventListener('click', () => { month = monthBy(month, -1); look(); }); $('calNext').addEventListener('click', () => { month = monthBy(month, 1); look(); }); $('calToday').addEventListener('click', () => { picked = dayOf(); month = picked.slice(0, 7); look(); });
const firstFree = () => { const today = dayOf(); return covered(gather({ board: board(), autos, from: today, to: new Date(Date.parse(today) + 90 * 86400e3).toISOString().slice(0, 10) }), today).gap; };
function addNew(text = '') { picked = firstFree(); month = picked.slice(0, 7); look(); const t = $('calDay').querySelector('.cal-form textarea'); if (t) { t.value = text; t.focus(); $('calDay').scrollIntoView({ block: 'nearest' }); } }
$('calAdd').addEventListener('click', () => addNew());
// The same trends as in the node: ideas for the free days of the coming week. One question to the AI.
$('calFill').addEventListener('click', async () => {
  const b = $('calFill'); if (!signedIn()) return say('Mag-sign in bilang may-ari para magamit ang AI.', true); b.disabled = true; say('Tinitingnan ang uso ngayon…'); const today = dayOf(); const auto = autos.find((a) => calendarOf(a.graph)); const graph = auto?.graph || board(); const now = readPlan(calendarOf(graph)?.values.list);
  try {
    const trend = graph?.nodes.find((n) => n.type === 'trend')?.values || {}; const free = freeDays(now, today, 7); if (!free) { say('Puno na ang susunod na 7 araw.'); return undefined; }
    const got = await askBox({ action: 'trend', niche: trend.niche || '', place: trend.place || 'all', angle: trend.angle || '', to: graph?.nodes.find((n) => n.type === 'script')?.values.to || 'tl', count: Math.max(3, free), used: now.map((x) => x.t).filter(Boolean).slice(-60) }); const next = fillPlan(now, got.ideas.map((x) => x.topic), today, 7);
    if (auto) { const g = structuredClone(auto.graph); calendarOf(g).values.list = writePlan(next); autos = (await askBox({ action: 'autoSave', auto: { ...auto, graph: g } })).list; }
    const mine = board() || { nodes: [], wires: [] }; let n = calendarOf(mine); if (n || !auto) { if (!n) { n = newNode(`c${Date.now().toString(36)}`, 'calendar', 40, 40); mine.nodes.push(n); } n.values.list = auto ? writePlan(fillPlan(readPlan(n.values.list), next.filter((x) => !now.some((y) => y.d === x.d)).map((x) => x.t), today, 7)) : writePlan(next); localStorage.setItem(BOARD, JSON.stringify(mine)); }
    look(); say(`${next.length - now.length} ideya ang naidagdag. Basahin at baguhin kung gusto mo.`);
  } catch (error) { say(error.message, true); } finally { b.disabled = false; } return undefined;
});

look(); say('');
if (signedIn()) { const [a, v] = await Promise.allSettled([askBox({ action: 'autos' }), askBox({ action: 'studio', days: 28 })]); if (a.status === 'fulfilled') autos = a.value.list || []; if (v.status === 'fulfilled') videos = v.value.videos || []; look(); if (a.status === 'rejected') say(a.reason.message, true); } else say('Mga ideya at post sa device na ito. Mag-sign in para makita ang automation at YouTube.');
const wish = location.hash.match(/^#idea=(.+)$/); if (wish) { history.replaceState(null, '', location.pathname); try { addNew(decodeURIComponent(wish[1]).slice(0, 400)); say('Basahin ang ideya, tapos pindutin ang Idagdag.'); } catch { /* a broken link */ } }
