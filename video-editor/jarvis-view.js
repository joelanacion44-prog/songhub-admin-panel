// Jarvis: the third way to see the Nodes, as a command center. The assistant of light and the net of nodes stand in the middle (jarvis-stage.js); round them float the panels:
// the state of the device, the nine robots and what each does now, the radar of the nodes, the console with the video that is being made, and a microphone for orders.
// Everything shown is real: what the browser does not tell is said to be unknown. The microphone listens only after it is pressed, and Jarvis answers in words on the screen, never aloud.
import { canThink, readingTime, think } from './jarvis-brain.js';
import { clapsOn, createClaps } from './jarvis-claps.js';
import { createEar } from './jarvis-ear.js';
import { nodeOf, TYPES } from './graph.js';
import { answerTo } from './jarvis-mind.js';
import { changeOf, isNo, isYes, LOOKS, planOf, TIMES } from './jarvis-plan.js';
import { now as themeNow, themeIn, THEMES, tint, wear } from './jarvis-themes.js';
import { dress as dressPanels, EFFECTS, preset, presetNow, PRESETS, set as setEffect, state as effects, vfxIn } from './jarvis-vfx.js';
import { ACCENT, faceOf } from './live-hud.js';
import { createRadar } from './node-radar.js';
import { NAMES, robotOf } from './nodes-hud.js';

const make = (tag, className = '', text = '') => Object.assign(document.createElement(tag), { className, textContent: text });
const key = (text, act, className = '') => { const b = Object.assign(make('button', className, text), { type: 'button' }); b.addEventListener('click', act); return b; };
const put = (el, text) => { if (el.textContent !== text) el.textContent = text; };
const size = (bytes) => (bytes >= 1e9 ? `${(bytes / 1e9).toFixed(1)} GB` : `${Math.round(bytes / 1e6)} MB`);

// What each robot has on the board: { id, all, done, kind, node }. Pure, for the tests. kindOf(node): 'off' | 'wait' | 'now' | 'done' | 'bad'.
export function crewOf(nodes, kindOf) {
  return Object.keys(NAMES).map((id) => { const mine = nodes.filter((n) => robotOf(n.type) === id && kindOf(n) !== 'off'); const now = mine.find((n) => kindOf(n) === 'now'); const bad = mine.find((n) => kindOf(n) === 'bad'); const done = mine.filter((n) => kindOf(n) === 'done').length; return { id, all: mine.length, done, kind: now ? 'now' : bad ? 'bad' : !mine.length ? 'off' : done === mine.length ? 'done' : 'wait', node: now || bad || mine.find((n) => kindOf(n) === 'wait') || mine.at(-1) || null }; });
}
// How much of the last seconds the page was so busy that nothing else could happen, 0 to 100. tasks: [[start, length]] in ms. Pure.
export const busyShare = (tasks, now, span = 4000) => Math.min(100, Math.round((tasks.reduce((sum, [from, long]) => sum + Math.max(0, Math.min(now, from + long) - Math.max(now - span, from)), 0) / span) * 100));

// The places of the nodes on the radar: a spiral from the first in the middle to the last at the edge, all equally far from each other, also when the board is one long line. Pure.
export const spread = (list) => list.map((_, i) => { const r = Math.sqrt((i + 0.6) / list.length) * 0.84; const a = i * 2.39996 - Math.PI / 2; return { x: Math.cos(a) * r, y: Math.sin(a) * r, turn: (((i * 2.39996) / (2 * Math.PI)) % 1) }; });
// The nodes as an arch round Jarvis, from his right hand over his head to his left one, in the order of the work; many of them stand in two or three rows. Pure.
export const arch = (list) => { const rows = list.length > 30 ? 3 : list.length > 11 ? 2 : 1; return list.map((n, i) => { const a = Math.PI * (1.13 - (list.length > 1 ? i / (list.length - 1) : 0.5) * 1.26); const far = 1 - (i % rows) * 0.17; return { id: n.id, x: Math.cos(a) * far, y: 0.25 - Math.sin(a) * 1.12 * far }; }); };
// api: { graph, order, states, off(node), say(node), running, lack(), open(id), hear(wav): text, command(text): what is answered, time(), result(): is there a video, film(): { video, name } of it or null, told(text): writes an answer in the console, act({ act, what }): does what the AI chose, show(): the finished video, usual(): the choices of the settings, keeps(): would something be lost, start(): presses Start, alone(): does something post by itself,
// begin(plan): makes the nodes and starts, edit(words): the window of the order, console: element }
export function createJarvis(api) {
  const box = make('section', 'jv'); box.id = 'jarvis'; box.setAttribute('aria-label', 'Jarvis command center'); box.hidden = true;
  for (const name of ['pointerdown', 'wheel', 'touchstart', 'dblclick']) box.addEventListener(name, (e) => e.stopPropagation(), { passive: true });
  const stage = make('div', 'jv-stage'); const canvas = make('canvas'); canvas.setAttribute('aria-hidden', 'true'); const tag = key('', () => tag.dataset.id && api.open(tag.dataset.id), 'jv-tag'); tag.hidden = true; const plain = make('div', 'jv-plain'); plain.hidden = true; stage.append(canvas, plain, tag);
  const panel = (name, className) => { const p = make('section', `jv-panel ${className}`); const h = make('h3', '', name); p.append(h); return p; };
  /* the assistant */
  const talk = make('div', 'jv-talk'); const says = make('p'); says.setAttribute('role', 'status'); const wave = make('canvas', 'jv-wave'); Object.assign(wave, { width: 440, height: 44 }); wave.setAttribute('aria-hidden', 'true'); const mic = key('Magsalita', () => listen(), 'jv-mic'); mic.setAttribute('aria-pressed', 'false'); const card = make('div', 'jv-plan'); card.hidden = true; const after = make('div', 'jv-acts jv-done'); after.hidden = true; after.append(key('Panoorin', () => api.show(), 'primary jv-go jv-watch'), key('I-save', () => save()), key('Isa pa', () => { const said = plan('gawa ka ng video'); if (said) note(said, 30); ask.focus({ preventScroll: true }); }));
  const line_ = make('form', 'jv-ask'); const ask = Object.assign(make('input'), { type: 'text', maxLength: 300, autocomplete: 'off', enterKeyHint: 'go', placeholder: 'Mag-utos o magtanong…' }); ask.setAttribute('aria-label', 'Utos kay Jarvis'); const send = Object.assign(make('button', '', '↵'), { type: 'submit' }); send.setAttribute('aria-label', 'Ipadala'); line_.append(ask, send); line_.addEventListener('submit', (e) => { e.preventDefault(); const text = ask.value.trim(); ask.value = ''; if (text) told(text); else ask.focus(); }); wave.hidden = true; const clapKey = key('', () => claps.toggle(), 'jv-claps'); const clapName = make('b', '', 'Palakpak, pitik o sipol'); const clapSay = make('small'); clapKey.append(make('i'), clapName, clapSay); talk.append(says, card, after, line_, wave, mic, clapKey);
  /* the device */
  const system = panel('System', 'jv-system'); const rows = new Map(); for (const [id, name] of [['cpu', 'Processor'], ['mem', 'Memory'], ['tasks', 'Mga gawain'], ['bots', 'Mga bot']]) { const row = make('div', 'jv-meter'); const value = make('b'); const bar = make('i'); const line = make('span', '', name); row.append(line, value, bar); rows.set(id, [value, bar, row]); system.append(row); }
  const spark = make('canvas', 'jv-spark'); Object.assign(spark, { width: 480, height: 72 }); spark.setAttribute('aria-hidden', 'true'); rows.get('cpu')[2].after(spark);
  /* the robots */
  const crew = panel('Mga bot', 'jv-crew'); const crewList = make('ul'); crew.append(crewList); const bots = new Map(Object.keys(NAMES).map((id) => { const li = make('li'); const b = key('', () => b.dataset.node && api.open(b.dataset.node)); const words = make('span'); const [name, does] = [make('strong', '', NAMES[id]), make('small')]; words.append(name, does); const bar = make('i'); b.append(faceOf(id), words, bar); b.style.setProperty('--tone', ACCENT[id]); li.append(b); crewList.append(li); return [id, { b, does, bar }]; }));
  const radarBox = panel('Radar', 'jv-radar'); const radarSay = make('p'); radarBox.append(radarSay); const live = panel('Live production', 'jv-live'); const looks = panel('Tema', 'jv-looks'); const lookList = make('div'); lookList.setAttribute('role', 'group'); lookList.setAttribute('aria-label', 'Mga tema ni Jarvis'); looks.append(lookList);
  for (const t of THEMES) { const b = key('', () => dress(t.id)); b.dataset.look = t.id; const dot = make('i'); dot.style.setProperty('background', `conic-gradient(hsl(${t.nodes[0]} ${t.s < 0.5 ? 90 : 95}% 62%) 0 50%, hsl(${t.nodes[1]} ${t.s < 0.5 ? 14 : 95}% 62%) 0)`); b.append(dot, make('strong', '', t.name), make('small', '', t.about)); lookList.append(b); }
  const ring = make('div', 'jv-ring'); ring.hidden = true; const ringSay = make('b'); ring.append(ringSay);
  const left = make('div', 'jv-side jv-left'); left.append(system, crew); const right = make('div', 'jv-side jv-right'); right.append(live, looks, radarBox); talk.prepend(ring); box.append(stage, left, right, talk);
  /* the library of effects: a sheet below Jarvis, so that every change is seen on him at once */
  const fx = make('section', 'jv-panel jv-fx'); fx.hidden = true; fx.setAttribute('aria-label', 'VFX Library'); const fxHead = make('div', 'jv-fx-head'); const fxCount = make('small'); fxHead.append(make('h3', '', 'VFX Library'), fxCount, key('Tapos', () => library(false))); const fxSets = make('div', 'jv-fx-sets'); fxSets.setAttribute('role', 'group'); fxSets.setAttribute('aria-label', 'Mga handang ayos ng effect'); const fxList = make('ul'); const fxNote = make('p', 'jv-fx-note'); const fxRows = new Map();
  for (const [id, name] of PRESETS) { const b = key(name, () => { preset(id); applied(); }); b.dataset.set = id; fxSets.append(b); }
  for (const [id, name, about] of EFFECTS) { const li = make('li'); const sw = key('', () => { setEffect(id, { on: !effects()[id].on }); applied(); }, 'jv-sw'); sw.setAttribute('role', 'switch'); sw.setAttribute('aria-label', name); sw.append(make('i')); const words = make('span'); words.append(make('strong', '', name), make('small', '', about)); const out = make('output'); const range = Object.assign(make('input'), { type: 'range', min: 0, max: 100, step: 5 }); range.setAttribute('aria-label', `Lakas: ${name}`); range.addEventListener('input', () => { setEffect(id, { n: Number(range.value), on: Number(range.value) > 0 }); applied(id); }); li.append(sw, words, out, range); fxList.append(li); fxRows.set(id, { li, sw, range, out }); }
  fx.append(fxHead, fxSets, fxNote, fxList); box.append(fx); const tools = make('div', 'jv-tools'); const fxKey = key('VFX Library', () => library(fx.hidden)); tools.append(fxKey, key('Tema', () => { library(false); looks.scrollIntoView({ block: 'center', behavior: 'smooth' }); })); talk.append(tools);

  /* ---------- what the device tells ---------- */
  const tasks = []; try { new PerformanceObserver((list) => { for (const e of list.getEntries()) tasks.push([e.startTime, e.duration]); while (tasks.length > 120) tasks.shift(); }).observe({ type: 'longtask' }); } catch { /* this browser does not tell */ }
  let pressure = ''; if ('PressureObserver' in globalThis) try { new globalThis.PressureObserver((list) => { pressure = list.at(-1)?.state || ''; }).observe('cpu', { sampleInterval: 2000 }).catch(() => {}); } catch { /* not allowed here */ }
  const PRESSURE = { nominal: 'Magaan', fair: 'Katamtaman', serious: 'Mabigat', critical: 'Sagad' }; const past = Array(60).fill(0);
  function gauge(id, text, part, kind = '') { const [value, bar, row] = rows.get(id); put(value, text); bar.style.setProperty('--part', String(Math.max(0, Math.min(1, part)))); row.dataset.kind = kind; }

  function library(open) { fx.hidden = !open; box.classList.toggle('fxing', open); fxKey.setAttribute('aria-expanded', String(open)); if (open) { box.scrollTo({ top: 0, behavior: 'smooth' }); applied(); } }
  // Puts the choices on the stage, the panels and the rows. moved: the effect whose slider is under the finger.
  function applied(moved = '') {
    scene?.effects(); dressPanels(); const now = effects(); let on = 0; for (const [id, row] of fxRows) { const e = now[id]; if (e.on) on += 1; row.sw.setAttribute('aria-checked', String(e.on)); row.li.classList.toggle('off', !e.on); put(row.out, e.on ? `${e.n}%` : 'Off'); if (id !== moved) row.range.value = e.n; row.range.style.setProperty('--at', `${e.n}%`); }
    put(fxCount, `${on} sa ${EFFECTS.length} ang naka-on`); const which = presetNow(); for (const b of fxSets.children) b.setAttribute('aria-pressed', String(b.dataset.set === which)); const spared = scene?.spared() || []; fxNote.hidden = !spared.length; put(fxNote, `Pinatay muna para hindi mag-lag: ${spared.join(', ')}. Buksan dito kung gusto mo pa rin.`);
  }
  function effectSaid(text) { const got = vfxIn(text); if (!got) return ''; if (got.open) { library(true); return 'Ito ang VFX Library.'; } if (got.preset) { preset(got.preset); applied(); return `VFX: ${got.name}`; } const e = effects()[got.id]; setEffect(got.id, got.on === false ? { on: false } : { on: true, n: Math.min(100, Math.max(5, got.n ?? (e.n || 50) + got.by)) }); applied(); scene?.pulse(); return got.on === false ? `Naka-off na: ${got.name}` : `${got.name}: ${effects()[got.id].n}%`; }
  // Another look: the whole site takes its colours, here at once.
  function dress(id, quiet = false) { const t = wear(id); for (const b of lookList.children) b.setAttribute('aria-pressed', String(b.dataset.look === t.id)); if (quiet) return t; lookList.querySelector('[aria-pressed=true]')?.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' }); scene?.theme(); signs = ''; box.classList.remove('shifts'); void box.offsetWidth; box.classList.add('shifts'); note(`Tema: ${t.name}`, 4); tell(); return t; }

  /* ---------- what the nodes tell ---------- */
  const kindOf = (n) => { const k = api.states.get(n.id)?.kind; return api.off(n) ? 'off' : k === 'skip' ? 'done' : k || 'wait'; }; const sayOf = (n) => { const w = api.console.querySelector('.console-watch'); return (w && !w.hidden && kindOf(n) === 'now' && w.querySelector('strong').textContent === TYPES[n.type].name && w.querySelector('p').textContent) || api.say(n); }; /* the newest words are there */ const nameOf = (n) => TYPES[n.type].name.split(' (')[0];
  let tagAt = ''; let on = false; let resting = false; let scene = null; let radar = null; let signs = ''; let beat = 0; let spots = []; let was = ''; let notice = ['', 0];
  const note = (text, seconds = 7) => { notice = [text, Date.now() + seconds * 1000]; put(says, text); };
  function rebuild() {
    const g = api.graph(); const sign = JSON.stringify([g.nodes.map((n) => [n.id, n.x, n.y]), g.wires]); if (sign === signs) return; signs = sign;
    scene?.setNet(arch(api.order()).map((p) => ({ ...p, kind: kindOf(nodeOf(g, p.id)) })), g.wires.map((x) => [x.from, x.to]));
    radar?.stop(); radar?.el.remove(); const at = spread(api.order()); spots = api.order().map((n, i) => ({ ...at[i], id: n.id, kind: 'off' })); radar = createRadar(spots, { size: 196, pick: (id) => api.open(id), name: (id) => nameOf(nodeOf(api.graph(), id)), quiet: true }); radarSay.before(radar.el);
  }
  function tell() {
    const g = api.graph(); if (!g || !on) return; rebuild(); const list = api.order(); const running = api.running(); const kinds = new Map(list.map((n) => [n.id, kindOf(n)])); const lack = api.lack(); scene?.setKinds(kinds); ring.hidden = !running; if (running) { const part = list.filter((n) => kinds.get(n.id) !== 'off'); const at = part.length ? (part.filter((n) => kinds.get(n.id) === 'done').length + (parseInt(live.querySelector('.console-watch b')?.textContent, 10) || 0) / 100) / part.length : 0; ring.style.setProperty('--part', String(Math.min(1, at))); put(ringSay, `${Math.round(Math.min(1, at) * 100)}%`); }
    for (const s of spots) { const k = kinds.get(s.id); s.kind = k === 'bad' || lack.some((m) => m.id === s.id && m.stops) ? 'bad' : k === 'now' || lack.some((m) => m.id === s.id) ? 'warn' : k === 'off' ? 'off' : 'ok'; } const bad = spots.filter((s) => s.kind === 'bad').length; put(radarSay, bad ? `${bad} node ang kailangang ayusin` : `${spots.length} node, walang problema`);
    const team = crewOf(list, kindOf); scene?.crew(team.map((c) => c.kind)); for (const c of team) { const { b, does, bar } = bots.get(c.id); b.dataset.kind = c.kind; b.dataset.node = c.node?.id || ''; b.disabled = !c.node; put(does, c.kind === 'off' ? 'Walang gawain' : c.kind === 'now' ? sayOf(c.node) || nameOf(c.node) : c.kind === 'bad' ? `Hindi natuloy: ${nameOf(c.node)}` : c.kind === 'done' ? 'Tapos na' : nameOf(c.node)); bar.style.setProperty('--part', String(c.all ? c.done / c.all : 0)); }
    const all = list.filter((n) => kinds.get(n.id) !== 'off'); const done = all.filter((n) => kinds.get(n.id) === 'done').length; const works = team.filter((c) => c.kind === 'now').length; gauge('tasks', `${done} / ${all.length}`, all.length ? done / all.length : 0); gauge('bots', works ? `${works} gumagawa` : `${team.filter((c) => c.all).length} nakahanda`, works ? 1 : team.filter((c) => c.all).length / team.length, works ? 'work' : '');
    const busy = busyShare(tasks, performance.now()); past.push(busy); past.shift(); gauge('cpu', PRESSURE[pressure] || `${busy}% sa page na ito`, pressure ? { nominal: 0.2, fair: 0.5, serious: 0.8, critical: 1 }[pressure] : busy / 100, busy > 75 || pressure === 'critical' ? 'hot' : '');
    const m = performance.memory; gauge('mem', m ? `${size(m.usedJSHeapSize)} / ${size(m.jsHeapSizeLimit)}` : 'Hindi sinasabi ng browser', m ? m.usedJSHeapSize / m.jsHeapSizeLimit : 0, m && m.usedJSHeapSize / m.jsHeapSizeLimit > 0.8 ? 'hot' : '');
    const c = spark.getContext('2d'); c.clearRect(0, 0, 480, 72); c.beginPath(); past.forEach((v, i) => c.lineTo((i / 59) * 480, 68 - (v / 100) * 62)); c.strokeStyle = tint('#39cfff'); c.lineWidth = 3; c.stroke(); c.lineTo(480, 72); c.lineTo(0, 72); c.fillStyle = `${tint('#39cfff')}22`; c.fill();
    const now = list.find((n) => kinds.get(n.id) === 'now'); box.dataset.mode = ear.on() ? 'hear' : now ? 'work' : 'idle'; scene?.mood(ear.on() ? 'hear' : asking ? 'think' : running ? 'work' : bad ? 'bad' : 'idle');
    if (running !== resting) { resting = running; if (running && soon) calm(); claps.want(on && !running); clapsTold(); } screenNow(now); if (was === 'work' && !running) scene?.act(bad || team.some((c) => c.kind === 'bad') ? 'no' : 'cheer'); was = running ? 'work' : ''; const point = now || (lack[0]?.id && nodeOf(g, lack[0].id)); tag.dataset.id = point?.id || ''; if (point) put(tag, nameOf(point)); if (!point || !scene) tag.hidden = true;
    const film = !running && !draft ? api.film() : null; after.hidden = !film; filmNow(film); { const hears = ear.on(); wave.hidden = !hears; line_.hidden = hears; } if (Date.now() > notice[1] && !draft) put(says, running ? [now ? `${nameOf(now)}: ${sayOf(now) || 'Gumagawa'}` : 'Gumagawa', api.time()].filter(Boolean).join('. ') : film ? 'Tapos na ang video mo. Panoorin, i-save, o gumawa ng isa pa.' : lack[0] ? `${lack[0].text}.` : done && done === all.length ? 'Tapos na ang lahat. Tingnan ang resulta.' : 'Handa na. Pindutin ang Simulan, o sabihin ang gusto mo.');
  }

  // The answer to a question, from what is really going on; the assistant shows it with the hands too.
  function reply(ask) {
    const list = api.order(); const used = list.filter((n) => kindOf(n) !== 'off'); const now = list.find((n) => kindOf(n) === 'now'); const running = api.running(); scene?.act(ask === 'hello' || ask === 'thanks' || ask === 'who' ? 'wave' : ask === 'trouble' && !running ? 'think' : 'nod');
    const answer = answerTo(ask, { running, now: now && nameOf(now), say: now && sayOf(now), left: api.time(), lack: api.lack().map((m) => m.text), bad: list.filter((n) => kindOf(n) === 'bad').map(nameOf), done: used.filter((n) => kindOf(n) === 'done').length, all: used.length, bots: crewOf(list, kindOf).filter((c) => c.all).length, result: api.result(), clock: new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }) }); note(answer, 9); return answer;
  }
  // A video that was asked for: the plan stands here for a moment and starts by itself. Whoever touches it or says something else has all the time. It never starts alone when something would be lost or when the subject is not known.
  let draft = null; let count = 0; let asksAbout = false;
  const pickOf = (name, list, value, change) => { const l = make('label', '', name); const s = make('select'); s.append(...list.map(([v, t]) => Object.assign(make('option', '', t), { value: v }))); s.value = value; s.addEventListener('change', () => { change(s.value); hold(); }); l.append(s); return l; };
  const hold = () => { clearInterval(count); count = 0; const b = card.querySelector('.jv-go'); if (b) b.textContent = 'Simulan'; };
  function dropPlan() { hold(); draft = null; asksAbout = false; card.hidden = true; card.replaceChildren(); box.classList.remove('planning'); tell(); }
  function startPlan() { const it = draft; if (!it) return; dropPlan(); if (api.begin(it) === false) return; scene?.act('cheer'); note('Sige, gagawin ko na. Panoorin mo lang ako.', 8); }
  function showPlan(wait) {
    const p = draft; const about = make('strong', '', p.about || (p.own ? 'Ang sarili mong video' : 'AI ang pipili ng paksa')); const set = make('div', 'jv-set'); if (!p.own) set.append(pickOf('Haba', TIMES, p.seconds, (v) => { p.seconds = v; }), ...(p.free ? [] : [pickOf('Style', LOOKS, p.style, (v) => { p.style = v; })]), pickOf('Wika', [['tl', 'Tagalog'], ['en', 'English']], p.to, (v) => { p.to = v; }));
    const go = key('Simulan', startPlan, 'primary jv-go'); const acts = make('div', 'jv-acts'); acts.append(go, key('Baguhin', () => { const { words } = draft; dropPlan(); api.edit(words); }), key('Huwag na', () => { dropPlan(); note('Sige, hindi ko itutuloy.'); })); card.replaceChildren(about, set, acts); card.hidden = false; box.classList.add('planning'); hold();
    if (wait) { let left = 10; const beat2 = () => { go.textContent = `Simulan (${left})`; if (left-- <= 0) startPlan(); }; beat2(); count = setInterval(beat2, 1000); }
  }
  card.addEventListener('pointerdown', (e) => { if (!e.target.closest('.jv-go')) hold(); });
  // Gives the answer in words, or '' when the page has to do it in its old way.
  function plan(words) {
    if (!on || api.running()) return ''; const made = planOf(words, api.usual()); if (made.why) return made.why; draft = made; box.scrollTo({ top: 0, behavior: 'smooth' });
    if (!made.about && !made.own && !made.free) { asksAbout = true; hold(); card.hidden = true; scene?.act('think'); notice = ['', 0]; put(says, 'Tungkol saan ang video?'); return 'Tungkol saan ang video?'; }
    asksAbout = false; const safe = !made.own && !api.keeps(); showPlan(safe); scene?.act('nod'); const line = made.own ? 'Ihahanda ko ang mga node. Pipiliin mo ang video pagkatapos.' : safe ? 'Ito ang plano ko. Magsisimula ako nang kusa, o baguhin mo muna.' : 'Ito ang plano ko. Papalitan nito ang video na nandito, kaya ikaw ang magsimula.'; put(says, line); return line;
  }
  // What is said while a plan stands is first about the plan. '' when it is not.
  function early(text) {
    const worn = themeIn(text); if (worn) { dress(worn.id); return `Tema: ${worn.name}`; } const effect = effectSaid(text); if (effect) return effect; if (!draft) return ''; if (isNo(text)) { dropPlan(); note('Sige, hindi ko itutuloy.'); return 'Sige, hindi ko itutuloy.'; } if (asksAbout) { const words = `${draft.words} tungkol sa ${text.replace(/^\s*(?:tungkol (?:sa|kay)|about)\s+/i, '')}`; draft = null; return plan(words); }
    if (isYes(text)) { startPlan(); return 'Sige, gagawin ko na. Panoorin mo lang ako.'; } const change = text.split(/\s+/).length < 8 && !/tungkol|about/i.test(text) ? changeOf(text) : null; if (!change) { dropPlan(); return ''; } Object.assign(draft, change); showPlan(false); put(says, 'Binago ko na. Sabihin mong simulan kapag tama na.'); return 'Binago ko na. Sabihin mong simulan kapag tama na.';
  }
  // What nobody here knows is asked of the AI, once at a time. False when it cannot be asked: then the page does what it always did.
  let asking = false; const facts = () => { const list = api.order(); const used = list.filter((n) => kindOf(n) !== 'off'); const now = list.find((n) => kindOf(n) === 'now'); return [`Page: Nodes. ${new Date().toLocaleString('en-US', { weekday: 'long', hour: 'numeric', minute: '2-digit' })}.`, api.running() ? `A video is being made now${now ? `, at ${nameOf(now)}: ${sayOf(now)}` : ''}. Time left: ${api.time() || 'not known'}.` : 'Nothing is running.', `Nodes, in order: ${used.map((n) => `${nameOf(n)} (${{ wait: 'waiting', now: 'working', done: 'done', bad: 'failed' }[kindOf(n)]})`).join(', ')}.`, `Missing: ${api.lack().map((m) => m.text).slice(0, 3).join('; ') || 'nothing'}.`, `Finished video here: ${api.result() ? 'yes' : 'no'}.`].join(' ').slice(0, 1200); };
  function wonder(text) {
    if (!canThink()) return false; if (asking) { note('Sandali, sinasagot ko pa ang nauna.'); return true; } asking = true; note('Sandali, iniisip ko.', 32); tell();
    think(text, facts()).then((got) => { note(got.reply, readingTime(got.reply)); api.told(got.reply); scene?.act('nod'); if (got.act !== 'none') setTimeout(() => api.act(got), 1400); }).catch((error) => { console.warn(error); scene?.act('no'); note(error.message); api.told(error.message); }).finally(() => { asking = false; tell(); }); return true;
  }
  // The screen that floats beside the assistant: the picture that is being made now, and how far it is.
  const view = make('canvas'); Object.assign(view, { width: 270, height: 540 }); let viewed = '';
  function screenNow(now) {
    const film = live.querySelector('.console-watch canvas'); const has = Boolean(now && film && !film.hidden && film.width > 20 && !live.querySelector('.console-watch').hidden); scene?.screen(has ? view : null); if (!has) return; const text = live.querySelector('.console-watch b')?.textContent || ''; const c = view.getContext('2d'); viewed = text;
    c.fillStyle = '#04192b'; c.fillRect(0, 0, 270, 540); const k = Math.min(254 / film.width, 452 / film.height); const [w, h] = [film.width * k, film.height * k]; c.drawImage(film, 135 - w / 2, 8 + (452 - h) / 2, w, h); c.fillStyle = '#123852'; c.fillRect(8, 522, 254, 8); c.fillStyle = '#ffc45a'; c.fillRect(8, 522, 254 * Math.min(1, (parseInt(viewed, 10) || 0) / 100), 8); c.fillStyle = '#e9fbff'; c.font = '700 40px Rajdhani, sans-serif'; c.textAlign = 'center'; c.fillText(viewed || '…', 135, 506); c.strokeStyle = '#8fe6ff'; c.lineWidth = 5; c.strokeRect(2, 2, 266, 536);
  }

  // The finished video plays without sound on the screen that Jarvis holds, for a minute and a half at most; pressed, it opens as a whole.
  let shown = null; let reel = null; let over = 0;
  function filmNow(film) {
    const now = scene && on ? film?.video || null : null; if (now === shown) return; shown = now; clearTimeout(over); if (reel) { reel.pause(); scene?.film(null); URL.revokeObjectURL(reel.src); reel = null; } if (!now) return;
    const v = Object.assign(document.createElement('video'), { muted: true, loop: true, playsInline: true, src: URL.createObjectURL(now) }); reel = v; v.addEventListener('playing', () => { if (reel === v) scene?.film(v); }, { once: true }); v.play().catch((error) => console.warn(error)); over = setTimeout(() => v.pause(), 90000);
  }
  function save() { const film = api.film(); if (!film) return; const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(film.video), download: film.name }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); note('Nasa Downloads na ng device mo ang video.'); }

  /* ---------- the microphone ---------- */
  function told(text) { const answer = api.command(text); if (/^Hindi/.test(answer)) scene?.act('no'); else if (/^Narinig/.test(answer)) scene?.act('nod'); if (!draft) note(answer, asking ? 32 : 9); }
  const ear = createEar({ mic, wave, note, voice: (v) => scene?.voice(v), hear: (wav) => api.hear(wav), changed: () => tell(), heard: told });
  const listen = () => { if (!ear.on()) box.scrollTo({ top: 0, behavior: 'smooth' }); return ear.listen(); };

  /* ---------- claps, snaps and a whistle ---------- */
  const HEARD = { clap: 'Narinig ko ang palakpak.', snap: 'Narinig ko ang pitik.', whistle: 'Narinig ko ang sipol.' }; let soon = 0;
  const calm = () => { clearInterval(soon); soon = 0; if (!draft) { card.hidden = true; card.replaceChildren(); box.classList.remove('planning'); } };
  const claps = createClaps({ busy: () => !on || api.running() || ear.on() || asking || soon > 0 || Boolean(document.querySelector('dialog[open]')), failed: (text) => note(text), changed: () => clapsTold(), heard: (kind) => signal(kind) });
  function clapsTold() { const set = clapsOn(); clapKey.setAttribute('aria-pressed', String(set)); clapKey.dataset.live = String(claps.live()); put(clapSay, !set ? 'Naka-off. Pindutin para i-on' : claps.live() ? 'Nakikinig. Dalawang palakpak o pitik, o isang sipol' : api.running() ? 'Nakapahinga habang gumagawa' : 'Pindutin ang screen para makinig'); }
  function signal(kind) { // the same as pressing Start, with three seconds to change one's mind; what cannot be started yet is asked for
    scene?.act('wave'); scene?.pulse(); box.scrollTo({ top: 0, behavior: 'smooth' }); if (draft && !asksAbout) { note(HEARD[kind]); startPlan(); return; } const list = api.order().filter((n) => kindOf(n) !== 'off'); const lack = api.lack().find((m) => m.stops); const over = list.length > 0 && list.every((n) => kindOf(n) === 'done');
    if (draft || lack || over) { note(`${HEARD[kind]} ${over && !lack ? 'Tapos na ang video na ito. Ano ang susunod?' : lack ? `${lack.text}. Ano ang gagawin ko?` : 'Tungkol saan ang video?'}`, 10); setTimeout(() => { if (on && !ear.on() && !api.running()) listen(); }, 900); return; }
    if (api.alone()) { note(`${HEARD[kind]} May kusang magpo-post dito, kaya pindutin ang Simulan.`, 10); return; }
    let left = 3; const go = key('', () => { calm(); note('Sige, magsisimula na.', 6); api.start(); }, 'primary jv-go'); const acts = make('div', 'jv-acts'); acts.append(go, key('Huwag na', () => { calm(); note('Sige, hindi ko itutuloy.'); })); card.replaceChildren(acts); card.hidden = false; note(`${HEARD[kind]} Magsisimula na.`, 6); const tick = () => { go.textContent = `Simulan (${left})`; if (left-- <= 0) go.click(); }; tick(); soon = setInterval(tick, 1000);
  }

  /* ---------- showing ---------- */
  const sides = () => (matchMedia('(min-width:1000px)').matches ? 318 : 0); let opening = null;
  const open = () => { opening ||= import('./jarvis-stage.js').then(({ createStage }) => { scene = createStage(canvas, { crew: Object.keys(NAMES).map((id) => ACCENT[id]), pick: (id) => api.open(id), watched: () => { if (api.film() && !api.running()) api.show(); } }); scene.each((list, screen) => { const s = tag.dataset.id && list.find((x) => x.id === tag.dataset.id); tag.hidden = !s; if (!s) return; const [x, y] = screen(s); const edge = sides() + 60; const to = `translate(${Math.round(Math.max(edge, Math.min(canvas.clientWidth - edge, x)))}px,${Math.round(canvas.offsetTop + Math.max(14, y - 42))}px) translateX(-50%)`; if (to !== tagAt) { tagAt = to; tag.style.setProperty('transform', to); } }); signs = ''; new ResizeObserver(() => { if (on) scene.fit(sides()); }).observe(canvas); scene.fit(sides()); tell(); scene.show(on); applied(); box.classList.add('ready'); }).catch((error) => { console.warn(error); plain.hidden = false; canvas.hidden = true; }); return opening; }; // without 3D the rings of the page stand in its place
  function show(yes) { on = yes; box.hidden = !yes; clearInterval(beat); claps.want(yes && !api.running()); clapsTold(); if (!yes) { ear.stop(); filmNow(null); if (soon) calm(); if (draft) dropPlan(); scene?.show(false); radar?.stop(); radar?.el.remove(); radar = null; signs = ''; return; } live.append(api.console); beat = setInterval(tell, 500); tell(); open().then(() => scene?.show(on)); }
  dress(themeNow().id, true); dressPanels(); addEventListener('pointermove', (e) => { if (!on || e.pointerType === 'touch' || !matchMedia('(min-width:1000px)').matches) return; box.style.setProperty('--px', ((e.clientX / innerWidth) * 2 - 1).toFixed(3)); box.style.setProperty('--py', ((e.clientY / innerHeight) * 2 - 1).toFixed(3)); }, { passive: true }); // the panels hang at another depth than Jarvis
  return { el: box, reply, wonder, plan, early, show, isOn: () => on, tell, listen, stage: () => scene };
}
