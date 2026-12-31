// The hacker look of the Nodes page: a console in the list that tells what really happens, with a line to type orders in, and the switch back to the usual look.
import { TYPES } from './graph.js';

const make = (tag, className = '', text = '') => Object.assign(document.createElement(tag), { className, textContent: text });
const plain = (t) => String(t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
const clock = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

// The orders, each with the words for it. A name of a node may follow the last five.
export const ORDERS = [['run', ['simulan', 'run', 'start', 'gawin na', 'go']], ['stop', ['itigil', 'stop', 'tigil', 'hinto']], ['status', ['status', 'kulang', 'check', 'ano kulang', 'ano ang kulang']], ['list', ['nodes', 'ls', 'listahan', 'list']], ['map', ['mapa', 'map']], ['undo', ['undo', 'i undo', 'ibalik']], ['result', ['resulta', 'result', 'video']], ['clear', ['clear', 'linis', 'cls']], ['help', ['tulong', 'help']],
  ['open', ['buksan', 'bukas', 'open']], ['off', ['patayin', 'patay', 'off', 'i off']], ['on', ['buhayin', 'on', 'i on']], ['try', ['subukan', 'try']], ['add', ['magdagdag', 'dagdag', 'add', 'maglagay']]];
const NAMED = new Set(['open', 'off', 'on', 'try', 'add']);
// Which node is meant: its number in the list, its name, or the beginning of a word of its name.
export function nodeFor(text, nodes) {
  const q = plain(text).replace(/^(ang|yung|yong|the|node|sa) /, ''); if (!q) return null; if (/^\d+$/.test(q)) return nodes[Number(q) - 1] || null;
  const names = nodes.map((n) => [n, plain(TYPES[n.type].name)]); return (names.find(([, name]) => name === q) || names.find(([, name]) => name.startsWith(q)) || names.find(([, name]) => name.split(' ').some((w) => w.startsWith(q))) || names.find(([n]) => n.type === q) || [null])[0];
}
// { order, node, rest }, or { order: 'wish', rest } for a sentence that asks for a video, or { order: '' }.
export function readOrder(text, nodes = []) {
  const said = plain(text); if (!said) return { order: '' };
  for (const [order, words] of ORDERS) for (const w of [...words].sort((a, b) => b.length - a.length)) {
    if (said === w && !NAMED.has(order)) return { order, rest: '' }; if (said === w) return { order, rest: '', node: null };
    if (NAMED.has(order) && said.startsWith(`${w} `)) { const rest = said.slice(w.length + 1); const node = order === 'add' ? null : nodeFor(rest, nodes); if (order === 'add' || node) return { order, node, rest }; }
  }
  return said.split(' ').length >= 3 ? { order: 'wish', rest: text.trim() } : { order: '', rest: text.trim() };
}

const LOOK = 'nodes-look';
export const isHack = () => { try { return localStorage.getItem(LOOK) !== 'plain'; } catch { return true; } };
const setLook = (on) => { document.body.classList.toggle('hack', on); document.querySelector('meta[name="theme-color"]')?.setAttribute('content', on ? '#050a08' : '#0a0716'); };
setLook(isHack());

// api: { nodes(), missing(), time(), running(), press(id), view(id), open(id), turn(node, on), trial(node), add(words), wish(words), result() }
export function createConsole(api) {
  const box = make('section', 'console'); box.setAttribute('aria-label', 'Console'); const lines = make('ol', 'console-log'); lines.setAttribute('role', 'log'); lines.tabIndex = 0; const form = make('form', 'console-line'); const field = Object.assign(make('input'), { type: 'text', autocomplete: 'off', autocapitalize: 'none', spellcheck: false, maxLength: 400, placeholder: 'I-type: tulong', enterKeyHint: 'go' }); field.setAttribute('aria-label', 'Utos'); const go = Object.assign(make('button', '', 'Enter'), { type: 'submit' }); form.append(make('b', '', '>'), field, go); box.append(lines, form);
  let began = 0; const last = { id: '', row: null, at: 0 }; const past = []; let back = 0;
  const line = (kind, name, text, own = false) => { const li = make('li', kind); const t = make('time', '', began ? clock((Date.now() - began) / 1000) : ''); const say = make('span', '', text); if (own) say.translate = false; if (began) li.append(t); li.append(make('b', '', { ok: 'OK', bad: 'ERR', skip: 'SKIP', now: 'RUN', in: '>', note: '::' }[kind] || '::')); if (name) li.append(make('em', '', name)); li.append(say); const low = lines.scrollHeight - lines.scrollTop - lines.clientHeight < 40; lines.append(li); while (lines.children.length > 80) lines.firstChild.remove(); if (low) lines.scrollTop = lines.scrollHeight; return li; };
  const note = (text) => line('note', '', text);
  function status() { const list = api.missing(); if (!list.length) note('Walang kulang. Puwede nang simulan'); else for (const m of list.slice(0, 6)) line(m.stops ? 'bad' : 'note', '', m.text); }
  let known = ''; let used = false; // when the nodes change it says anew what is missing
  function sync() { if (began || api.running()) return; const now = JSON.stringify([api.nodes().length, api.missing().map((m) => m.text)]); if (now === known) return; known = now; if (used) { note(`${api.nodes().length} node ang nakahanda`); status(); } else hello(); }
  function hello() { lines.replaceChildren(); note(`${api.nodes().length} node ang nakahanda`); status(); }
  const DO = {
    run: () => (api.running() ? note('Tumatakbo na') : api.press('run')), stop: () => (api.running() ? api.press('run') : note('Walang tumatakbo')), status, undo: () => api.press('undo'), map: () => api.view('map'), clear: () => lines.replaceChildren(),
    list: () => api.nodes().forEach((n, i) => line(n.off ? 'skip' : 'note', String(i + 1).padStart(2, '0'), TYPES[n.type].name)),
    result: () => { const show = api.result(); if (show) show(); else note('Wala pang tapos na video'); },
    help: () => [['simulan', 'patakbuhin lahat'], ['itigil', 'ihinto'], ['status', 'ano ang kulang'], ['nodes', 'listahan na may numero'], ['buksan 3', 'settings ng node'], ['patayin 4', 'huwag gamitin'], ['buhayin 4', 'gamitin ulit'], ['subukan 5', 'isang node lang'], ['magdagdag boses', 'bagong node'], ['resulta', 'tapos na video'], ['mapa', 'mga linya'], ['clear', 'linisin']].forEach(([a, b]) => line('note', a, b)),
    open: (n) => api.open(n.id), on: (n) => (api.turn(n, true) ? line('ok', TYPES[n.type].name, 'Gagamitin') : note('Hindi ito mapapalitan')), off: (n) => (api.turn(n, false) ? line('skip', TYPES[n.type].name, 'Hindi gagamitin') : note('Hindi ito mapapatay')), try: (n) => { if (!api.trial(n)) note('Hindi ito masusubukan nang mag-isa'); }, add: (_, rest) => api.add(rest), wish: (_, rest) => api.wish(rest),
  };
  form.addEventListener('submit', (e) => {
    e.preventDefault(); const text = field.value.trim(); if (!text) return; past.push(text); used = true; back = past.length; field.value = ''; line('in', '', text, true); const { order, node, rest } = readOrder(text, api.nodes());
    if (!order) note('Hindi ko kilala ang utos na iyan. I-type ang tulong'); else if (['open', 'off', 'on', 'try'].includes(order) && !node) note('Aling node? Isulat ang numero o pangalan'); else if (api.running() && ['on', 'off', 'try', 'add', 'wish', 'undo'].includes(order)) note('Hintayin munang matapos, o i-type ang itigil'); else DO[order](node, rest);
    lines.scrollTop = lines.scrollHeight;
  });
  field.addEventListener('keydown', (e) => { if (!['ArrowUp', 'ArrowDown'].includes(e.key) || !past.length) return; e.preventDefault(); back = Math.min(past.length, Math.max(0, back + (e.key === 'ArrowUp' ? -1 : 1))); field.value = past[back] || ''; });
  const toggle = make('button'); toggle.type = 'button'; toggle.id = 'lookSwitch'; const named = () => { toggle.replaceChildren(make('strong', '', 'Hacker style'), make('small', '', isHack() ? 'Naka-on. Pindutin para sa karaniwang itsura' : 'Naka-off. Pindutin para i-on')); toggle.setAttribute('aria-pressed', String(isHack())); }; named(); toggle.addEventListener('click', () => { localStorage.setItem(LOOK, isHack() ? 'plain' : 'hack'); setLook(isHack()); named(); api.redraw(); }); document.querySelector('#moreTools .more-list').append(toggle);
  return { el: box, sync, shown: isHack,
    begin() { began = Date.now(); used = true; last.id = ''; lines.replaceChildren(); note('Sinimulan'); },
    // One row for each node: it says what is done now and in the end how it went.
    tell(id, type, kind, say, part = 0) {
      if (!kind || (kind === 'now' && last.id === id && Date.now() - last.at < 250)) return; const text = `${say || (kind === 'now' ? 'Gumagawa' : 'Tapos na')}`;
      if (last.id !== id || !last.row?.isConnected) { last.row = line(kind === 'done' ? 'ok' : kind, TYPES[type].name, text); last.id = id; } else { const k = kind === 'done' ? 'ok' : kind; last.row.className = k; last.row.querySelector('b').textContent = { ok: 'OK', bad: 'ERR', skip: 'SKIP', now: 'RUN' }[k]; if (last.row.lastChild.textContent !== text) last.row.lastChild.textContent = text; }
      last.at = Date.now(); last.row.style.setProperty('--part', kind === 'now' ? part : 0); if (kind !== 'now') last.id = '';
    },
    end(problem) { if (!began) return; line(problem ? 'bad' : 'ok', '', problem || 'Tapos na lahat'); began = 0; },
  };
}
