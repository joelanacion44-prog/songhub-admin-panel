// The hacker look of the Nodes page: a console in the list that tells what really happens, with a line to type orders in, and the switch back to the usual look.
import { tint } from './jarvis-themes.js';
import { meanOf, wantsVideo } from './jarvis-mind.js';
import { levelNow, NAMES, nextLevel, play, setOff, startSounds } from './node-sound.js';
import { against, clearRuns, keepRun, readRuns, runsPart } from './node-data.js';
import { TYPES } from './graph.js';

const make = (tag, className = '', text = '') => Object.assign(document.createElement(tag), { className, textContent: text });
const plain = (t) => String(t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
const clock = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

// The orders, each with the words for it. A name of a node may follow the last five.
export const ORDERS = [['run', ['simulan', 'run', 'start', 'gawin na', 'go']], ['stop', ['itigil', 'stop', 'tigil', 'hinto']], ['status', ['status', 'kulang', 'check', 'ano kulang', 'ano ang kulang']], ['list', ['nodes', 'ls', 'listahan', 'list']], ['map', ['mapa', 'map']], ['jarvis', ['jarvis', 'hologram', 'command center']], ['undo', ['undo', 'i undo', 'ibalik']], ['result', ['resulta', 'result', 'video']], ['clear', ['clear', 'linis', 'cls']], ['help', ['tulong', 'help']], ['sound', ['tunog', 'sound', 'mute', 'sound effects']], ['mend', ['ayusin', 'fix', 'ayos', 'ulitin ang pumalya']], ['looks', ['mga style', 'styles', 'ihambing', 'istilo']], ['board', ['storyboard', 'eksena', 'board']], ['guard', ['seguridad', 'security', 'ligtas', 'lock']], ['scan', ['scan', 'i scan', 'radar', 'scanner']], ['many', ['pila', 'sunod sunod', 'marami', 'batch', 'queue']], ['past', ['kasaysayan', 'history', 'mga takbo', 'log']],
  ['open', ['buksan', 'bukas', 'open']], ['off', ['patayin', 'patay', 'off', 'i off']], ['on', ['buhayin', 'on', 'i on']], ['try', ['subukan', 'try']], ['add', ['magdagdag', 'dagdag', 'add', 'maglagay']]];
const NAMED = new Set(['open', 'off', 'on', 'try', 'add']);
// Which node is meant: its number in the list, its name, or the beginning of a word of its name.
export function nodeFor(text, nodes) {
  const q = plain(text).replace(/^(ang|yung|yong|the|node|sa) /, ''); if (!q) return null; if (/^\d+$/.test(q)) return nodes[Number(q) - 1] || null;
  const names = nodes.map((n) => [n, plain(TYPES[n.type].name)]); return (names.find(([, name]) => name === q) || names.find(([, name]) => name.startsWith(q)) || names.find(([, name]) => name.split(' ').some((w) => w.startsWith(q))) || names.find(([n]) => n.type === q) || [null])[0];
}
// A setting in words: "script 60 segundo", "animation roblox", "speed speech 120", "ideya Ang nawawalang bata". Gives { node, name, value, label }, { node } when only the node is known, or null.
const kept = new Map(); // a label as it is written and as the site shows it in English
function heads(label) {
  const inside = globalThis.window?.siteText; const key = `${inside ? 'e' : ''}${label}`; let out = kept.get(key); if (out) return out;
  const all = [label, inside?.(label)].filter((t) => typeof t === 'string'); out = [...new Set(all.flatMap((t) => [plain(t), plain(t.split(/[,(:]/)[0])]).filter(Boolean))]; kept.set(key, out); return out;
}
function optionOf(node, said, exact = false) {
  const lists = TYPES[node.type].fields.filter((f) => Array.isArray(f[2])); const hit = (test) => { for (const [name, , options] of lists) for (const [value, label] of options) if (heads(label).some(test) || (!exact && value && plain(value) === said)) return { node, name, value, label }; return null; };
  const found = hit((h) => h === said); if (found || exact) return found; const range = TYPES[node.type].fields.map(([name, label, kind]) => ({ name, label, kind, said: (said.startsWith(plain(label).split(' ')[0]) ? said.replace(/^[a-z ]+/, '') : said).match(/^(\d+)( ?[a-z]*)$/) })).find((f) => f.kind?.max && f.said && Number(f.said[1]) >= f.kind.min && Number(f.said[1]) <= f.kind.max);
  if (range) return { node, name: range.name, value: String(Math.round(Number(range.said[1]) / (range.kind.step || 1)) * (range.kind.step || 1)), label: `${range.said[1]}${range.kind.unit || ''}` };
  return said.length < 2 ? null : hit((h) => h.startsWith(`${said} `) || (said.length > 3 && h.startsWith(said))) || (said.length > 3 ? hit((h) => h.split(' ').includes(said)) : null);
}
const POSTS = new Set(['youtube', 'facebook', 'instagram', 'tiktok', 'claude', 'share', 'posting', 'schedule', 'comment', 'dm', 'night']); // where a video goes is only changed by naming the node
export function readSetting(text, nodes) {
  const words = text.trim().replace(/^(itakda|gawing|gawin mong|palitan|set|ang)\s+/i, '').split(/\s+/); const said = plain(words.join(' ')); if (!said) return null;
  const names = nodes.map((n) => { const all = heads(TYPES[n.type].name); return { n, all, one: all[0].split(' ')[0] }; }); // both languages
  for (let k = Math.min(5, words.length); k > 0; k--) {
    const front = plain(words.slice(0, k).join(' ')); const mine = names.filter(({ n, all, one }) => all.includes(front) || (k === 1 && (n.type === front || (front.length > 3 && one.startsWith(front))))); if (!mine.length) continue;
    const back = words.slice(k).join(' ').replace(/^(sa|ay|na|=|:)\s+/i, ''); if (!back) return { node: mine[0].n };
    for (const { n } of mine) { const found = optionOf(n, plain(back)); if (found) return found; } const own = mine.find(({ n }) => TYPES[n.type].fields.some((f) => f[2] === 'text')); if (own && ['idea', 'prompt'].includes(own.n.type)) return { node: own.n, name: 'topic', value: back.slice(0, 400), label: back, own: true };
    return { node: mine[0].n, unknown: back };
  }
  if (words.length > 4) return null; const hits = nodes.filter((n) => !POSTS.has(n.type)).map((n) => optionOf(n, said, true)).filter(Boolean); return hits.length === 1 ? hits[0] : null;
}
// What can be pressed instead of typed: [text, whole], whole: it can be done at once. text: what stands in the line.
export function suggest(text, nodes, { running = false, done = false } = {}) {
  const said = plain(text); if (running) return [['itigil', true], ['status', true]]; const named = (order) => nodes.map((n, i) => [`${order} ${i + 1} ${TYPES[n.type].name}`, true]);
  if (!said) { const out = [['simulan', true], ['status', true]]; if (done) out.unshift(['resulta', true]); for (const t of ['idea', 'script', 'toon', 'tts', 'thumb']) { const n = nodes.find((x) => x.type === t); if (n) out.push([`${TYPES[t].name.split(' (')[0]} `, false]); } return [...out, ['patayin ', false], ['magdagdag ', false], ['nodes', true], ['tulong', true]]; }
  const verb = ORDERS.find(([o, w]) => ['open', 'off', 'on', 'try'].includes(o) && w.includes(said)); if (verb) return named(verb[1][0]).slice(0, 40);
  const set = readSetting(text, nodes); if (set?.node && (!set.name || set.own || set.unknown)) { if (set.own) return []; const front = TYPES[set.node.type].name.split(' (')[0]; const q = plain(set.unknown || ''); return TYPES[set.node.type].fields.filter((f) => Array.isArray(f[2]) && f[2].length > 2).sort((a, b) => ['seconds', 'style', 'voice', 'layout'].includes(b[0]) - ['seconds', 'style', 'voice', 'layout'].includes(a[0])).slice(0, 2).flatMap((f) => f[2]).filter(([, l]) => plain(l).includes(q)).slice(0, 30).map(([, l]) => [`${front} ${l.split(/[,(:]/)[0].trim()}`, true]); }
  if (set?.name) return [[text.trim(), true]]; const orders = ORDERS.flatMap(([o, w]) => w.filter((x) => x.startsWith(said)).slice(0, 1).map((x) => [NAMED.has(o) ? `${x} ` : x, !NAMED.has(o)])); return [...orders, ...nodes.filter((n) => heads(TYPES[n.type].name).some((h) => h.startsWith(said))).map((n) => [`${TYPES[n.type].name.split(' (')[0]} `, false])].slice(0, 12);
}

// { order, node, rest }, or { order: 'wish', rest } for a sentence that asks for a video, or { order: '' }.
export function readOrder(text, nodes = []) {
  const said = plain(text); if (!said) return { order: '' };
  for (const [order, words] of ORDERS) for (const w of [...words].sort((a, b) => b.length - a.length)) {
    if (said === w && !NAMED.has(order)) return { order, rest: '' }; if (said === w) return { order, rest: '', node: null };
    if (NAMED.has(order) && said.startsWith(`${w} `)) { const rest = said.slice(w.length + 1); const node = order === 'add' ? null : nodeFor(rest.replace(/^(\d+) .*/, '$1'), nodes); if (order === 'add' || node) return { order, node, rest }; }
  }
  const set = readSetting(text, nodes); if (set && (set.name || said.split(' ').length < 5)) return { order: 'set', node: set.node, set };
  return said.split(' ').length >= 3 ? { order: 'wish', rest: text.trim() } : { order: '', rest: text.trim() };
}

const SPIN = [...'⠋⠙⠹⠸⠼⠴⠦⠧⠇⠏']; const calm = Boolean(globalThis.matchMedia?.('(prefers-reduced-motion:reduce)').matches);
const LOOK = 'nodes-look'; const JARVIS = globalThis.document?.documentElement?.classList.contains('jarvis');
export const isHack = () => { try { return localStorage.getItem(LOOK) !== 'plain'; } catch { return true; } };
const setLook = (on) => { document.body.classList.toggle('hack', on); document.querySelector('meta[name="theme-color"]')?.setAttribute('content', on ? (JARVIS ? '#030b16' : '#050a08') : '#0a0716'); };
setLook(isHack());

// api: { nodes(), missing(), time(), running(), press(id), view(id), open(id), turn(node, on), trial(node), add(words), wish(words), result() }
export function createConsole(api) {
  const box = make('section', 'console'); box.setAttribute('aria-label', 'Console'); const lines = make('ol', 'console-log'); lines.setAttribute('role', 'log'); lines.tabIndex = 0; const form = make('form', 'console-line'); const field = Object.assign(make('input'), { type: 'text', autocomplete: 'off', autocapitalize: 'none', spellcheck: false, maxLength: 400, placeholder: 'I-type: tulong', enterKeyHint: 'go' }); field.setAttribute('aria-label', 'Utos'); const go = Object.assign(make('button', '', 'Enter'), { type: 'submit' }); form.append(make('b', '', '>'), field, go);
  const chips = make('div', 'console-keys'); chips.setAttribute('role', 'group'); chips.setAttribute('aria-label', 'Mga utos na puwedeng pindutin'); const head = make('div', 'console-head'); const rain = make('canvas'); rain.setAttribute('aria-hidden', 'true'); const lamp = make('strong'); head.append(rain, lamp, make('span', '', ''));
  const fold = make('button', 'console-fold'); fold.type = 'button'; const opened = () => localStorage.getItem('nodes-dock') === 'open'; const folds = () => { box.classList.toggle('open', opened()); fold.textContent = opened() ? 'Paliitin' : 'Palakihin'; fold.setAttribute('aria-expanded', String(opened())); lines.scrollTop = lines.scrollHeight; }; fold.addEventListener('click', () => { localStorage.setItem('nodes-dock', opened() ? '' : 'open'); folds(); });
  const watch = make('div', 'console-watch'); watch.hidden = true; const film = make('canvas'); film.setAttribute('aria-hidden', 'true'); const facts = make('div'); const [what, doing, big, small] = [make('strong'), make('p'), make('b'), make('small')]; const meter = make('i'); facts.append(what, doing, meter, big, small); watch.append(film, facts); const report = make('section', 'console-report'); report.hidden = true; let spent = []; box.append(head, watch, report, lines, chips, form, fold);
  let keysNow = ''; function keys() { const list = suggest(field.value, api.nodes(), { running: api.running(), done: Boolean(api.result()) }); const now = JSON.stringify(list); if (now === keysNow) return; keysNow = now; chips.hidden = !list.length; chips.replaceChildren(...list.map(([text, whole]) => { const b = make('button', whole ? 'whole' : '', text.trim()); b.type = 'button'; b.addEventListener('click', () => { if (whole) order(text, false); else { field.value = text; keys(); field.focus({ preventScroll: true }); } }); return b; })); chips.scrollLeft = 0; }
  startSounds(isHack); field.addEventListener('input', () => { play('key'); keys(); }); if (!matchMedia('(hover:none)').matches) field.addEventListener('keydown', (e) => { if (e.key !== 'Tab' || e.shiftKey || !field.value.trim() || !chips.firstChild) return; e.preventDefault(); chips.firstChild.click(); });
  fall(rain, () => api.running());
  let pending = null; let began = 0; const last = { id: '', row: null, at: 0 }; const past = []; let back = 0;
  const line = (kind, name, text, own = false) => { const li = make('li', kind); const t = make('time', '', began ? clock((Date.now() - began) / 1000) : ''); const say = make('span', '', text); if (own) say.translate = false; if (began) li.append(t); li.append(make('b', '', { ok: 'OK', bad: 'ERR', skip: 'SKIP', now: 'RUN', in: '>', note: '::' }[kind] || '::')); if (name) li.append(make('em', '', name)); li.append(say); const low = lines.scrollHeight - lines.scrollTop - lines.clientHeight < 40; lines.append(li); while (lines.children.length > 80) lines.firstChild.remove(); if (low) lines.scrollTop = lines.scrollHeight; return li; };
  const note = (text) => line('note', '', text);
  function status() { const list = api.missing(); if (!list.length) note('Walang kulang. Puwede nang simulan'); else for (const m of list.slice(0, 6)) line(m.stops ? 'bad' : 'note', '', m.text); }
  function look() { const on = api.running(); const stops = on ? 0 : api.missing().filter((m) => m.stops).length; const now = on ? 'Tumatakbo' : stops ? 'May kulang' : 'Handa'; if (lamp.textContent !== now) lamp.textContent = now; head.dataset.kind = on ? 'run' : stops ? 'lack' : 'ok'; head.lastChild.textContent = `${api.nodes().length} node`; keys(); }
  let known = ''; let used = false; // when the nodes change it says anew what is missing
  function sync() { look(); if (began || api.running()) return; const now = JSON.stringify([api.nodes().length, api.missing().map((m) => m.text)]); if (now === known) return; known = now; if (used) { note(`${api.nodes().length} node ang nakahanda`); status(); } else hello(); }
  function hello() { lines.replaceChildren(); note(`${api.nodes().length} node ang nakahanda`); status(); }
  const DO = {
    run: () => (api.running() ? note('Tumatakbo na') : api.press('run')), stop: () => (api.running() ? api.press('run') : note('Walang tumatakbo')), status, undo: () => api.press('undo'), map: () => api.view('map'), jarvis: () => api.view('jarvis'), clear: () => lines.replaceChildren(),
    list: () => api.nodes().forEach((n, i) => line(n.off ? 'skip' : 'note', String(i + 1).padStart(2, '0'), TYPES[n.type].name)),
    result: () => { const show = api.result(); if (show) show(); else note('Wala pang tapos na video'); },
    sound: () => { setOff(levelNow() !== 'off'); soundName(); note(levelNow() === 'off' ? 'Patay na ang tunog' : 'Bukas na ang tunog'); }, mend: () => api.mend(), looks: () => { if (!api.looks()) line('note', 'Style', 'Walang node na Animation na iginuguhit'); }, board: () => { if (!api.board()) line('note', 'Storyboard', 'Wala pang script. Patakbuhin muna ang Script'); }, guard: () => { for (const [kind, name, text] of api.guard()) line(kind, name, text); }, scan: () => api.press('scanNodes'), many: () => api.press('manyRun'), past: () => pastRuns(),
    help: () => [['simulan', 'patakbuhin lahat'], ['itigil', 'ihinto'], ['status', 'ano ang kulang'], ['nodes', 'listahan na may numero'], ['buksan 3', 'settings ng node'], ['patayin 4', 'huwag gamitin'], ['buhayin 4', 'gamitin ulit'], ['subukan 5', 'isang node lang'], ['magdagdag boses', 'bagong node'], ['resulta', 'tapos na video'], ['tunog', 'buksan o patayin ang sound effects'], ['mga style', 'ang kuwento mo sa 9 na style'], ['storyboard', 'makita ang lahat ng eksena bago gawin'], ['seguridad', 'sino ang nakapasok at kusang magpo-post'], ['ayusin', 'ulitin lang ang pumalya'], ['scan', 'radar ng lahat ng node'], ['kasaysayan', 'mga nagdaang takbo'], ['pila', 'ilang video nang sunod-sunod'], ['mapa', 'mga linya'], ['clear', 'linisin']].forEach(([a, b]) => line('note', a, b)),
    open: (n) => api.open(n.id), on: (n) => (api.turn(n, true) ? line('ok', TYPES[n.type].name, 'Gagamitin') : note('Hindi ito mapapalitan')), off: (n) => (api.turn(n, false) ? line('skip', TYPES[n.type].name, 'Hindi gagamitin') : note('Hindi ito mapapatay')), try: (n) => { if (!api.trial(n)) note('Hindi ito masusubukan nang mag-isa'); }, add: (_, rest) => api.add(rest), wish: (_, rest) => api.wish(rest),
  };
  function pastRuns() { if (box.classList.contains('docked') && !box.classList.contains('open')) fold.click(); report.replaceChildren(...runsPart(readRuns(), { nameOf: (t) => TYPES[t]?.name || t, shut: () => { report.hidden = true; }, wipe: () => { clearRuns(); pastRuns(); } })); report.hidden = false; }
  // Shows what can be chosen in a node, or changes it.
  function change({ node, name, value, label, own, unknown }) {
    const type = TYPES[node.type]; if (!name) { if (unknown) note('Walang ganyang pagpipilian sa node na ito'); const list = type.fields.filter((f) => Array.isArray(f[2]) || f[2]?.max); if (!list.length) return api.open(node.id); for (const [n, l, kind] of list.slice(0, 6)) line('note', l, Array.isArray(kind) ? kind.find(([v]) => v === node.values[n])?.[1] || '' : `${node.values[n]}${kind.unit || ''}`); return undefined; }
    if (String(node.values[name]) === value) return line('ok', type.name, label, own); api.change(node, name, value); return line('ok', type.name, label, own);
  }
  form.addEventListener('submit', (e) => { e.preventDefault(); order(field.value.trim(), true); });
  function order(text, own) { // gives the answer, for who spoke instead of typing
    text = text.trim(); if (!text) return ''; const planned = api.early(text); if (planned) { past.push(text); back = past.length; used = true; field.value = ''; line('in', '', text, own); line('note', 'Jarvis', planned); lines.scrollTop = lines.scrollHeight; return planned; } const meant = readOrder(text, api.nodes()).order && !['wish', 'open'].includes(readOrder(text, api.nodes()).order) ? {} : meanOf(text, (name) => Boolean(nodeFor(name, api.nodes()))); if (meant.ask) { const answer = api.reply(meant.ask); past.push(text); used = true; back = past.length; field.value = ''; line('in', '', text, own); line('note', 'Jarvis', answer); lines.scrollTop = lines.scrollHeight; keysNow = ''; keys(); return answer; } const heard = text; if (meant.order) text = meant.order; past.push(text); used = true; back = past.length; field.value = ''; line('in', '', text, own); const { order: what, node, rest, set } = readOrder(text, api.nodes());
    if ((!what || (what === 'wish' && !wantsVideo(text))) && api.wonder(heard)) { lines.scrollTop = lines.scrollHeight; keysNow = ''; keys(); return 'Sandali, iniisip ko.'; }
    if (!what) note('Hindi ko kilala ang utos na iyan. I-type ang tulong'); else if (['open', 'off', 'on', 'try'].includes(what) && !node) note('Aling node? Isulat ang numero o pangalan'); else if (api.running() && ['on', 'off', 'try', 'add', 'wish', 'undo', 'set', 'mend'].includes(what)) note('Hintayin munang matapos, o i-type ang itigil'); else if (what === 'set') change(set); else DO[what](node, rest);
    lines.scrollTop = lines.scrollHeight; keysNow = ''; keys(); return what ? `Narinig ko: ${heard}` : 'Hindi ko naintindihan. Itanong: ano ang kaya mo?';
  }
  field.addEventListener('keydown', (e) => { if (!['ArrowUp', 'ArrowDown'].includes(e.key) || !past.length) return; e.preventDefault(); back = Math.min(past.length, Math.max(0, back + (e.key === 'ArrowUp' ? -1 : 1))); field.value = past[back] || ''; });
  const toggle = make('button'); toggle.type = 'button'; toggle.id = 'lookSwitch'; const named = () => { toggle.replaceChildren(make('strong', '', JARVIS ? 'Jarvis style' : 'Hacker style'), make('small', '', isHack() ? 'Naka-on. Pindutin para sa karaniwang itsura' : 'Naka-off. Pindutin para i-on')); toggle.setAttribute('aria-pressed', String(isHack())); }; named(); toggle.addEventListener('click', () => { localStorage.setItem(LOOK, isHack() ? 'plain' : 'hack'); setLook(isHack()); named(); api.redraw(); }); document.querySelector('#moreTools .more-list').append(toggle);
  const sounds = make('button'); sounds.type = 'button'; sounds.id = 'soundSwitch'; const soundName = () => sounds.replaceChildren(make('strong', '', 'Sound effects'), make('small', '', `${NAMES[levelNow()]}. Pindutin para palitan ang lakas`)); soundName(); sounds.addEventListener('click', () => { nextLevel(); soundName(); }); document.querySelector('#moreTools .more-list').append(sounds);
  /* ---------- loading ---------- */
  // One bar that goes along from row to row: rows are drawn anew all the time, and a movement of the style sheet would begin again each time. Everything here follows the clock.
  const load = make('div', 'hack-load'); load.setAttribute('aria-hidden', 'true'); const cells = make('i'); const share = make('b'); const since = make('small'); load.append(cells, share, since); let at = { id: '', type: '', part: 0, from: 0 }; let spin = 0;
  function turn() {
    if (document.hidden || !isHack()) return; const now = Date.now(); const sign = SPIN[Math.floor(now / 110) % SPIN.length]; const real = at.part > 0; const mean = !real && at.from ? api.usual?.(at.type) : 0; const guess = mean > 3 ? Math.min(0.95, 1 - Math.exp(-1.5 * (now - at.from) / 1000 / mean)) : 0; /* from how long it took before on this device */ const known = real || guess > 0; const width = real ? Math.min(1, at.part) : guess || 0.22; const left = known ? 0 : ((now % 1800) / 1800) * 1.22 - 0.22;
    for (const el of [cells, meter]) { el.style.setProperty('--from', `${left * 100}%`); el.style.setProperty('--wide', `${width * 100}%`); }
    share.textContent = real ? `${Math.round(at.part * 100)}%` : guess ? `~${Math.round(guess * 100)}%` : ''; since.textContent = at.from ? clock((now - at.from) / 1000) : '';
    for (const el of document.querySelectorAll('.console-log li:not(.now) [data-spin],.node.card:not(.now) [data-spin]')) delete el.dataset.spin;
    for (const el of document.querySelectorAll('#stepList li.now .step-mark,.console-log li.now b,.console-watch strong,.node.card.now .title small,.console-head[data-kind=run] strong')) el.dataset.spin = sign;
    const card = document.querySelector('#world .node.card.now .meter'); if (card) { card.style.setProperty('--from', `${left * 100}%`); card.style.setProperty('--wide', `${width * 100}%`); }
  }
  let beat = 0; let drawnAt = 0; const tick = () => { const t = api.time(); small.textContent = [clock((Date.now() - began) / 1000), t].filter(Boolean).join(' | '); };
  // Afterwards: how long each step took, so that it is seen what makes a run long.
  function reckon(whole) {
    const list = spent.map((s) => ({ ...s, long: s.long + (s.from ? Date.now() - s.from : 0) })).filter((s) => s.long > 700); if (list.length < 2) return; const most = Math.max(...list.map((s) => s.long)); const rows = make('ol'); const slow = list.find((s) => s.long === most);
    for (const s of list.slice(0, 24)) { const li = make('li', `${s.kind === 'bad' ? 'fails' : ''}${s === slow ? ' most' : ''}`); const bar = make('i'); bar.style.setProperty('--wide', `${Math.max(1.5, (s.long / most) * 100)}%`); li.append(make('span', '', TYPES[s.type].name), bar, make('b', '', clock(s.long / 1000))); rows.append(li); }
    const top = make('div'); const shut = make('button', '', 'Isara'); shut.type = 'button'; shut.addEventListener('click', () => { report.hidden = true; }); top.append(make('strong', '', 'Oras ng bawat hakbang'), make('b', '', clock(whole / 1000)), shut); report.replaceChildren(top, rows); report.hidden = false;
  }
  // The picture that is being made, with the name of the step: a few times a second is enough to follow it.
  function see(type, say, part, picture) {
    if (what.textContent !== TYPES[type].name) { what.textContent = TYPES[type].name; if (!picture) film.hidden = true; } if (say && doing.textContent !== say) doing.textContent = say; big.textContent = part > 0 ? `${Math.round(part * 100)}%` : ''; big.hidden = !(part > 0);
    if (!picture?.width || Date.now() - drawnAt < 220) return; drawnAt = Date.now(); film.hidden = false; const h = 220; const w = Math.round((h * picture.width) / picture.height); if (film.width !== w || film.height !== h) Object.assign(film, { width: w, height: h }); film.getContext('2d').drawImage(picture, 0, 0, w, h);
  }
  return { el: box, order: (text) => order(text, true), write(text) { field.value = text; keys(); }, told(who, text) { line('note', who, text); lines.scrollTop = lines.scrollHeight; }, usual: (type) => api.usual?.(type) || 0, loading: (id) => (isHack() && began && at.id === id ? load : null), dock(on) { box.classList.toggle('docked', on); if (on) folds(); else box.classList.remove('open'); }, sync, shown: isHack,
    begin() { play('start'); spent = []; report.hidden = true; began = Date.now(); used = true; last.id = ''; lines.replaceChildren(); note('Sinimulan'); if (pending) line('note', pending[0], pending[1], true).classList.add('batch'); pending = null; watch.hidden = false; film.hidden = true; drawnAt = 0; look(); beat = setInterval(tick, 1000); tick(); at = { id: '', type: '', part: 0, from: 0 }; clearInterval(spin); spin = setInterval(turn, calm ? 1000 : 110); },
    // One row for each node: it says what is done now and in the end how it went.
    tell(id, type, kind, say, part = 0, picture = null) {
      if (began && (kind !== 'now' || at.id !== id)) { const was = spent.find((s) => s.id === id); if (kind === 'now') { if (!was) spent.push({ id, type, from: Date.now(), long: 0, kind }); else was.from = Date.now(); } else if (was) { if (was.from) was.long += Date.now() - was.from; was.from = 0; was.kind = kind; } }
      if (kind === 'now' && began) { at = at.id === id ? { ...at, part: part || (say && !/%/.test(say) ? 0 : at.part) } : { id, type, part, from: Date.now() }; if (at.from > Date.now() - 50) turn(); }
      if (began) { if (kind === 'done') play('ok'); else if (kind === 'bad') play('bad'); else if (kind === 'now' && last.id !== id) play('now'); }
      if (kind === 'now' && began) see(type, say, part, picture);
      if (!kind || (kind === 'now' && last.id === id && Date.now() - last.at < 250)) return; const text = `${say || (kind === 'now' ? 'Gumagawa' : 'Tapos na')}`;
      if (last.id !== id || !last.row?.isConnected) { last.row = line(kind === 'done' ? 'ok' : kind, TYPES[type].name, text); last.id = id; } else { const k = kind === 'done' ? 'ok' : kind; last.row.className = k; last.row.querySelector('b').textContent = { ok: 'OK', bad: 'ERR', skip: 'SKIP', now: 'RUN' }[k]; if (last.row.lastChild.textContent !== text) last.row.lastChild.textContent = text; }
      last.at = Date.now(); last.row.style.setProperty('--part', kind === 'now' ? part : 0); if (kind !== 'now') last.id = '';
    },
    say: (name, text) => { pending = [name, text]; }, past: pastRuns,
    end(problem) { if (!began) return; play(!problem && !spent.some((s) => s.kind === 'bad') ? 'done' : problem === 'Itinigil.' ? 'stop' : 'bad'); const long = (Date.now() - began) / 1000; reckon(Date.now() - began); let better = null; if (!api.only?.() && long > 2) { const steps = new Map(); for (const s of spent) steps.set(s.type, (steps.get(s.type) || 0) + Math.round((s.long + (s.from ? Date.now() - s.from : 0)) / 1000)); const run = { at: Date.now(), long: Math.round(long), ok: !problem && !spent.some((s) => s.kind === 'bad'), why: problem || '', score: api.score?.() || 0, sign: api.nodes().map((n) => n.type).sort().join(), steps: [...steps] }; better = against(run, readRuns()); keepRun(run); } clearInterval(beat); clearInterval(spin); for (const el of document.querySelectorAll('[data-spin]')) delete el.dataset.spin; watch.hidden = true; setTimeout(look); line(problem ? 'bad' : 'ok', '', problem || 'Tapos na lahat'); if (better && Math.abs(better.gain) >= 3) { const t = clock(Math.abs(better.gain)); note(better.gain > 0 ? `Mas mabilis nang ${t} kaysa huling takbo` : `Mas matagal nang ${t} kaysa huling takbo${better.type ? `, dahil sa ${TYPES[better.type].name}` : ''}`); } began = 0; lines.scrollTop = lines.scrollHeight; },
  };
}

// Signs that fall behind the name of the console: small, eight times a second, and still when it is out of sight, while a video is made, or when the owner wants no movement.
function fall(canvas, busy) {
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) return; const SIGNS = '01<>/{}[]=+*#$ABCDEFKMNRSTXYZ'; let seen = false; let drops = []; const c = canvas.getContext('2d');
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; }).observe(canvas);
  setInterval(() => {
    if (!seen || document.hidden || busy() || !isHack()) return; const w = canvas.clientWidth; const h = canvas.clientHeight; if (!w) return; if (canvas.width !== w || canvas.height !== h) { Object.assign(canvas, { width: w, height: h }); drops = Array.from({ length: Math.ceil(w / 13) }, () => Math.random() * -9); }
    c.fillStyle = JARVIS ? 'rgba(3,11,22,.28)' : 'rgba(3,6,5,.28)'; c.fillRect(0, 0, w, h); c.font = '12px monospace'; drops.forEach((y, i) => { c.fillStyle = y % 1 > 0.8 ? (JARVIS ? '#dff6ff' : '#c9ffe0') : JARVIS ? tint('#1f86b5') : '#23a862'; c.fillText(SIGNS[Math.floor(Math.random() * SIGNS.length)], i * 13, y * 13); drops[i] = y * 13 > h ? Math.random() * -6 : y + 1; });
  }, 125);
}
