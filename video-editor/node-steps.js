// The nodes as a list that can be read on a phone: four parts from the idea to the post, each node one row. The board stays under it, so nothing about the work changes.
// Also what is missing before Start, said once for the list and for the line above the board.
import { canRest, childrenOf, isOff, isReady, problems, TYPES } from './graph.js';
import { sceneOf } from './node-scene.js';

const $ = (id) => document.getElementById(id);
const make = (tag, className = '', text = '') => Object.assign(document.createElement(tag), { className, textContent: text });
const key = (text, act, className = '') => { const b = Object.assign(make('button', className, text), { type: 'button' }); b.addEventListener('click', act); return b; };
const PART = { Simula: 0, Boses: 0, 'Gawa ng AI': 0, Edit: 1, Istilo: 1, 'High tech': 1, Tapos: 2, 'Pagsulat ng post': 2, 'Auto post': 3, Upload: 3, Opisina: 3 };
export const PARTS = [['Ideya at kuwento', 'Ang pinagmulan ng video'], ['Pag-edit', 'Itsura, galaw at tunog'], ['Tapos na video', 'Export, thumbnail, title'], ['Check at pag-post', 'Inaayos, tinitingnan at inilalabas']];
export const partOf = (type) => ({ finish: 2, flop: 2, thumb: 2, files: 0, script: 0 })[type] ?? PART[TYPES[type].group] ?? 1;
const TELLS = new Set(['youtube', 'facebook', 'instagram']);

// Everything that is still missing: [{ id, text, stops }]. chosen(id): how many files were picked; site: null when not known, or { shut, on: ['youtube'] }.
export function missingOf(graph, { chosen = () => 0, site = null } = {}) {
  const loose = graph.nodes.filter((n) => !isReady(graph, n) && !isOff(graph, n)); const list = [];
  for (const n of graph.nodes) if (n.type === 'files' && isReady(graph, n) && childrenOf(graph, n.id).length && !chosen(n.id)) list.push({ id: n.id, text: 'Wala pang video. Pumili ng video o litrato', stops: true, pick: true });
  for (const p of problems(graph)) list.push({ id: p.id, text: p.text, stops: true });
  if (loose.length) list.push({ id: loose[0].id, text: `${loose.length} node ang hindi nakakabit`, tie: true });
  const apps = graph.nodes.filter((n) => TELLS.has(n.type) && isReady(graph, n) && !isOff(graph, n));
  if (site && apps.length) { if (site.shut) list.push({ id: '', text: 'Sarado ngayon ang lalagyan ng site, kaya hindi ito makakapag-post. Gagawin pa rin ang video, at ikaw ang mag-a-upload' }); else for (const n of apps) if (!site.on.includes(n.type)) list.push({ id: n.id, text: `Hindi pa nakakonekta ang ${TYPES[n.type].name}. Gagawin pa rin ang video`, link: 'settings.html#accounts' }); }
  return list;
}

// graph(), order(), states, brief(node), work(node), look(node): { name, picture }, missing(), open(id), add(), rest(node), tie(), pick(node): elements, running().
export function createSteps({ jarvis = null, data = () => null, failed = () => 0, mend = () => {}, desk = null, graph, order, states, brief, work, glimpse, stateName, missing, time = () => '', finished = () => null, viewed = () => {}, docked = () => {}, open, add, rest, tie, pick, running, picked }) {
  const list = make('section', ''); list.id = 'stepList'; list.setAttribute('aria-label', 'Mga hakbang'); list.hidden = true; $('space').append(list);
  for (const name of ['pointerdown', 'wheel', 'touchstart', 'dblclick']) list.addEventListener(name, (e) => e.stopPropagation(), { passive: true }); // the board under it does not move
  const views = make('div', ''); views.id = 'viewAs'; views.setAttribute('role', 'group'); views.setAttribute('aria-label', 'Paano ipapakita'); const [asList, asMap] = [['list', 'Listahan'], ['map', 'Mapa']].map(([id, name]) => key(name, () => { localStorage.setItem('nodes-view', id); show(id === 'list'); })); const asJarvis = jarvis && key('Jarvis', () => { localStorage.setItem('nodes-view', 'jarvis'); show(false, true); }); views.append(asList, asMap, ...(asJarvis ? [asJarvis] : [])); $('space').append(views); views.addEventListener('pointerdown', (e) => e.stopPropagation());
  let on = false; let holo = false; const folded = new Set(); let drawnAt = 0; let waits = 0;
  function show(yes, command = false) { on = yes; if (holo !== command) { holo = command; if (!holo) jarvis.show(false); } document.body.classList.toggle('as-jarvis', holo); asJarvis?.setAttribute('aria-pressed', String(holo)); document.body.classList.toggle('as-list', on); list.hidden = !on; asList.setAttribute('aria-pressed', String(on)); asMap.setAttribute('aria-pressed', String(!on && !holo)); if (on) { drawnAt = 0; draw(); } else { $('space').append(views); viewed(); } place(); if (holo && !jarvis.isOn()) jarvis.show(true); }
  // On the map of a wide screen the console is a thin bar under the board.
  function place() { if (!desk) return; if (holo) { desk.dock(false); return; } const dock = !on && desk.shown() && matchMedia('(min-width:860px)').matches; desk.dock(dock); if (dock) { if (desk.el.parentElement !== $('space').closest('main')) { $('space').closest('.board-area').after(desk.el); docked(); } } else if (!on || !desk.shown()) desk.el.remove(); }
  addEventListener('resize', place);
  const waitSay = (type) => { const s = desk?.usual?.(type) || 0; return s > 2 ? `~${String(Math.floor(s / 60)).padStart(2, '0')}:${String(Math.round(s % 60)).padStart(2, '0')}` : 'Nakapila'; }; // about how long it will take
  function row(node, n) {
    const state = states.get(node.id)?.kind || ''; const lack = !state && missing().find((m) => m.id === node.id && m.stops); const off = isOff(graph(), node); const li = make('li', `${TYPES[node.type].out || 'end'} ${state}${off ? ' off' : ''}${!off && !isReady(graph(), node) ? ' loose' : ''}${picked() === node.id ? ' picked' : ''}`); li.dataset.step = node.id;
    const b = key('', () => { open(node.id); if (matchMedia('(max-width:859px)').matches) list.querySelector(`[data-step="${node.id}"]`)?.scrollIntoView({ block: 'start' }); }, 'step-open'); const face = make('span', 'face'); face.append(sceneOf(node, false)); const words = make('span', 'step-words'); const done = work(node);
    words.append(make('strong', '', TYPES[node.type].name), make('span', lack ? 'step-lack' : 'step-brief', lack ? (lack.pick ? 'Wala pang video' : lack.text) : state && done ? done : brief(node))); const facts = data(node); if (facts) words.append(facts); const mark = make('span', 'step-mark', state === 'done' ? '✓' : state === 'bad' ? '!' : String(n)); mark.setAttribute('aria-hidden', 'true'); b.append(mark, face, words); if (state || off) b.append(make('small', 'step-state', stateName(node))); li.append(b);
    const bar = state === 'now' && desk?.loading(node.id); if (bar) li.append(bar); else if (!state && !off && running() && desk?.shown() && isReady(graph(), node)) { li.classList.add('waits'); b.append(make('small', 'step-state', waitSay(node.type))); }
    if (state !== 'now') li.append(...glimpse(node)); if (node.type === 'files') li.append(...pick(node)); else if (canRest(node.type) && !running()) { const s = key('', () => rest(node), 'step-switch'); s.setAttribute('role', 'switch'); s.setAttribute('aria-checked', String(!node.off)); s.setAttribute('aria-label', `Gamitin ang ${TYPES[node.type].name}`); li.append(s); } return li;
  }
  function top(nodes) {
    const box = make('div', 'step-top'); const lacks = missing(); const stops = lacks.filter((m) => m.stops); const done = nodes.filter((n) => ['done', 'skip'].includes(states.get(n.id)?.kind)).length; const busy = running(); const all = done && done === nodes.filter((n) => isReady(graph(), n)).length;
    box.classList.toggle('lacking', !busy && stops.length > 0); box.append(make('h2', '', busy ? `Gumagawa: ${done} ng ${nodes.length}` : failed() ? `${failed()} ang hindi natuloy` : all ? 'Tapos na' : stops.length ? `${stops.length} ang kulang bago magsimula` : 'Handa nang simulan'));
    const bar = make('span', 'step-bar'); const i = make('i'); i.style.setProperty('--part', nodes.length ? done / nodes.length : 0); bar.append(i); if (busy || done) box.append(bar); const say = busy || !all ? time() : ''; const show = !busy && finished(); if (busy && say) box.append(make('p', 'step-time', say)); if (show) box.append(key('Buksan ang tapos na video', show, 'step-result')); const broken = !busy && failed(); if (broken) box.append(key(`Ayusin ang pumalya (${broken})`, () => mend(), 'step-result step-mend'));
    if (!busy && lacks.length) { const ul = make('ul', 'step-lacks'); ul.append(...lacks.slice(0, 5).map((m) => { const li = make('li', m.stops ? 'stops' : ''); li.append(make('span', '', m.text)); if (m.link) li.append(Object.assign(make('a', 'button', 'Ikonekta'), { href: m.link })); else if (m.tie) li.append(key('Ikabit', tie)); else if (m.id) li.append(key('Ayusin', () => open(m.id))); return li; })); box.append(ul); }
    else if (!busy && !all) box.append(make('p', '', `${nodes.length} hakbang. Pindutin ang Simulan, at kusa itong dadaan sa lahat.`)); if (!busy && say) box.append(make('p', 'step-time', `Tatagal nang ${say}`)); return box;
  }
  function draw() {
    desk?.sync(); if (!on) return; if (running() && Date.now() - drawnAt < 400) { waits ||= setTimeout(() => { waits = 0; draw(); }, 420); return; } drawnAt = Date.now(); // while it works the states change many times a second
    const at = list.scrollTop; const focus = list.contains(document.activeElement) ? document.activeElement.closest('[data-step]')?.dataset.step : ''; const nodes = order(); const out = [...(matchMedia('(max-width:859px)').matches ? [views] : []), top(nodes)]; if (out[0] !== views && views.parentElement !== $('space')) $('space').append(views); const held = views.contains(document.activeElement) && document.activeElement;
    PARTS.forEach(([name, about], p) => {
      const mine = nodes.filter((n) => partOf(n.type) === p); if (!mine.length) return; const part = make('section', `step-part part-${p + 1}`); const shut = folded.has(p) && !mine.some((n) => states.get(n.id)?.kind === 'now'); const done = mine.filter((n) => ['done', 'skip'].includes(states.get(n.id)?.kind)).length;
      const head = key('', () => { if (folded.has(p)) folded.delete(p); else folded.add(p); draw(); }, 'step-head'); head.setAttribute('aria-expanded', String(!shut)); const words = make('span'); words.append(make('strong', '', name), make('small', '', about)); head.append(make('b', '', String(p + 1)), words, make('em', '', done ? `${done} / ${mine.length}` : String(mine.length))); part.append(head); if (!shut) { const ol = make('ol'); ol.append(...mine.map((n) => row(n, nodes.indexOf(n) + 1))); part.append(ol); } out.push(part);
    });
    if (!running()) out.push(key('Magdagdag ng hakbang', add, 'step-add')); const at1 = out.findIndex((el) => el.classList.contains('step-top')) + 1; if (desk?.shown()) { // the console stays where it is, so that somebody can go on typing in it
      for (const el of [...list.children]) if (el !== desk.el) el.remove(); if (desk.el.parentElement !== list) list.append(desk.el); desk.el.before(...out.slice(0, at1)); desk.el.after(...out.slice(at1)); } else list.replaceChildren(...out); list.scrollTop = at; held?.focus?.({ preventScroll: true }); if (focus) list.querySelector(`[data-step="${focus}"] .step-open`)?.focus({ preventScroll: true });
    const now = list.querySelector('li.now'); if (now && now.dataset.step !== draw.last) { draw.last = now.dataset.step; now.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); }
  }
  const say = (id, text) => { const el = on && list.querySelector(`[data-step="${id}"] .step-brief`); if (el && text) el.textContent = text; };
  // On a phone the list comes first. A machine that runs the page looks for the cards.
  const chosen = localStorage.getItem('nodes-view'); const fresh = jarvis && !navigator.webdriver && !localStorage.getItem('jarvis-met') && document.documentElement.classList.contains('jarvis'); if (fresh) { localStorage.setItem('jarvis-met', '1'); localStorage.setItem('nodes-view', 'jarvis'); } show(!fresh && (chosen ? chosen === 'list' : !navigator.webdriver && matchMedia('(max-width:859px)').matches), Boolean(jarvis) && (fresh || chosen === 'jarvis')); /* everybody sees it first, and it stays until another is chosen */
  return { draw, place, say, isOn: () => on };
}
