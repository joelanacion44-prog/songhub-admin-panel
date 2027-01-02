// The control room of the node page: the nine robots on the nodes, a robot that points at the node at work, what the board needs in one line, a small map,
// a list of voices that is light to draw, and "Utusan ang AI", which makes the nodes from a sentence.
import { looseOf } from './guide.js';
import { pointer } from './live-cursor.js';
import { ACCENT, faceOf as robotFace } from './live-hud.js';
import { graphFrom } from './node-wish.js';
import { ancestors, isReady, nodeOf, problems, TYPES, wired } from './graph.js';

const $ = (id) => document.getElementById(id);
const make = (tag, className = '', text = '') => Object.assign(document.createElement(tag), { className, textContent: text });
const WORK = { plan: 'smart prompt idea trend calendar research script director hooks flop check posting analysis schedule night live', cut: 'finish files cut short best fit export custom shape', caption: 'captions translate post seo tags describe subtitle chapters firstcomment repurpose comment dm', motion: 'toon title3d camera calm jolt loop series opening hook3 viral cta brand ads effects thumb', camera: 'slowmo depth3d hdclear vlog', back: 'broll broll3d host3d', colour: 'styleedit timefx colour revise', sfx: 'voice myvoice cast tts narrator dub speech sfx clean podcast', music: 'music soundfx' };
const BOT = Object.fromEntries(Object.entries(WORK).flatMap(([bot, types]) => types.split(' ').map((t) => [t, bot])));
export const NAMES = { plan: 'Planner', cut: 'Cutter', caption: 'Captions', motion: 'Graphics', camera: 'Camera', back: 'Background', colour: 'Kulay', sfx: 'Sounds', music: 'Musika' };
export const robotOf = (type) => BOT[type] || 'camera';
export const robotOn = (type) => robotFace(robotOf(type));
const ASKS_AI = new Set('viral finish smart prompt cast trend research script tts narrator dub myvoice director captions translate effects broll short revise thumb post seo tags describe hooks chapters firstcomment repurpose ads comment dm'.split(' '));

// The voices of the scenes, as one row each. One player for all: twenty players of the browser make the board slow and are hard to see from afar.
export const KIND = { idea: '#f5c451', scenes: '#86b8f0', clips: '#ff7a3c', edit: '#77dca0', video: '#c9b6ff', end: '#f3eeea' }; // as on the cards
let player = null; let playing = null;
export function voiceList(scenes) {
  const list = make('ol', 'voices');
  list.append(...scenes.filter((s) => s.audio).map((s, i) => {
    const li = make('li'); const b = Object.assign(make('button', 'voice'), { type: 'button', title: s.say || '' }); b.setAttribute('aria-label', `Pakinggan ang boses ${i + 1}: ${s.say || ''}`);
    b.append(make('i'), make('span', '', s.say || `Boses ${i + 1}`)); li.append(b);
    b.addEventListener('click', () => {
      const same = playing === b; player?.pause(); if (player) URL.revokeObjectURL(player.src); playing?.classList.remove('on'); player = playing = null; if (same) return;
      player = new Audio(URL.createObjectURL(s.audio)); playing = b; b.classList.add('on'); const mine = player;
      const over = () => { if (player !== mine) return; URL.revokeObjectURL(mine.src); b.classList.remove('on'); player = playing = null; };
      mine.addEventListener('ended', over); mine.play().catch(over);
    });
    return li;
  }));
  return list;
}

// graph(), eye: { x, y, scale }, cardOf(id), states, running(), go(id), repair(), start(graph, words), free(), moveTo(x, y): the middle of the board.
export function createHud({ missing, time = () => '', graph, eye, cardOf, states, running, go, repair, start, free, moveTo }) {
  const space = $('space');
  const strip = make('div', ''); strip.id = 'hudLine'; const words = make('p'); words.setAttribute('role', 'status'); const act = Object.assign(make('button'), { type: 'button' }); const bar = make('span', 'hud-steps'); bar.setAttribute('aria-hidden', 'true'); strip.append(words, act, bar);
  const chart = Object.assign(make('canvas'), { id: 'nodeMap', width: 360, height: 216 }); chart.setAttribute('aria-hidden', 'true');
  const robots = new Map(); let shown = null; let target = ''; let began = 0; let frame = 0;
  space.append(strip, chart);

  let next = null; act.addEventListener('click', () => next?.());
  function tell() {
    const g = graph(); if (!g) return; const on = running(); const all = g.nodes.filter((n) => isReady(g, n)); const kinds = [...states.values()].map((s) => s.kind);
    const done = all.filter((n) => ['done', 'skip', 'bad'].includes(states.get(n.id)?.kind)).length; next = null; act.hidden = true; strip.dataset.kind = 'ok';
    const far = wired(g); const deep = new Map(g.nodes.map((n) => [n.id, ancestors(far, n.id).length])); const steps = [...g.nodes].sort((a, b) => deep.get(a.id) - deep.get(b.id) || (g.wide ? a.y - b.y : a.x - b.x)); /* the nodes may stand in rows */ while (bar.children.length > steps.length) bar.lastChild.remove(); while (bar.children.length < steps.length) bar.append(make('i')); steps.forEach((n, i) => { bar.children[i].className = states.get(n.id)?.kind || ''; bar.children[i].style.setProperty('--tone', KIND[TYPES[n.type].out || 'end']); });
    if (on) { began ||= Date.now(); const s = Math.round((Date.now() - began) / 1000); words.textContent = `Gumagawa: ${done} ng ${all.length} node, ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}${time() ? `. ${time()}` : ''}`; return; }
    began = 0; const ai = all.filter((n) => ASKS_AI.has(n.type)).length; const loose = looseOf(g).length; const wrong = problems(g);
    const base = `${g.nodes.length} node, ${ai ? `${ai} ang gagamit ng AI` : 'walang gagamit ng AI'}`;
    if (loose) { strip.dataset.kind = 'bad'; words.textContent = `${base}. ${loose} ang hindi nakakabit.`; act.textContent = 'Ikabit'; act.hidden = false; next = repair; } else if (wrong.length) { strip.dataset.kind = 'bad'; words.textContent = `${base}. ${wrong[0].text}`; if (wrong[0].id) { act.textContent = 'Puntahan'; act.hidden = false; next = () => go(wrong[0].id); } } else { const lack = !kinds.includes('done') && missing()[0]; if (lack) { strip.dataset.kind = 'lack'; words.textContent = `${lack.text}.`; act.textContent = 'Puntahan'; act.hidden = false; next = () => go(lack.id); } else words.textContent = kinds.includes('done') ? `${base}. Tapos na.` : `${base}. Handa na.`; }
  }

  // The map: where the nodes are and which part is in sight.
  let view = null;
  function chartNow() {
    frame = 0; if (!chart.clientWidth) return; const g = graph(); const boxes = g.nodes.map((n) => { const c = cardOf(n.id); return c && { x: n.x, y: n.y, w: c.offsetWidth, h: c.offsetHeight, tone: KIND[TYPES[n.type].out || 'end'], kind: states.get(n.id)?.kind }; }).filter(Boolean); if (!boxes.length) return;
    const seen = { x: -eye.x / eye.scale, y: -eye.y / eye.scale, w: space.clientWidth / eye.scale, h: space.clientHeight / eye.scale };
    const left = Math.min(...boxes.map((b) => b.x)) - 60; const top = Math.min(...boxes.map((b) => b.y)) - 60; const w = Math.max(...boxes.map((b) => b.x + b.w)) + 60 - left; const h = Math.max(...boxes.map((b) => b.y + b.h)) + 60 - top;
    chart.classList.toggle('idle', boxes.every((b) => b.x >= seen.x && b.y >= seen.y && b.x + b.w <= seen.x + seen.w && b.y + b.h <= seen.y + seen.h)); // all is in sight already
    const k = Math.min(360 / w, 216 / h); const dx = (360 - w * k) / 2 - left * k; const dy = (216 - h * k) / 2 - top * k; view = { k, dx, dy };
    const c = chart.getContext('2d'); c.clearRect(0, 0, 360, 216); c.strokeStyle = '#3fd0ff55'; c.lineWidth = 2;
    for (const wire of g.wires) { const [a, b] = [nodeOf(g, wire.from), nodeOf(g, wire.to)]; if (!a || !b) continue; c.beginPath(); c.moveTo((a.x + 136) * k + dx, (a.y + 42) * k + dy); if (g.wide && b.x < a.x) { const y = (b.y - 36) * k + dy; c.lineTo((a.x + 136) * k + dx, y); c.lineTo((b.x + 136) * k + dx, y); } c.lineTo((b.x + 136) * k + dx, (b.y + 42) * k + dy); c.stroke(); }
    for (const b of boxes) { c.fillStyle = b.kind === 'bad' ? '#ff8f94' : b.tone; c.globalAlpha = b.kind === 'now' || !running() ? 1 : 0.55; c.beginPath(); c.roundRect(b.x * k + dx, b.y * k + dy, Math.max(4, b.w * k), Math.max(4, b.h * k), 3); c.fill(); }
    c.globalAlpha = 1; c.strokeStyle = '#fff'; c.lineWidth = 3; c.strokeRect(Math.max(1.5, seen.x * k + dx), Math.max(1.5, seen.y * k + dy), Math.min(357, seen.w * k), Math.min(213, seen.h * k));
  }
  const move = (e) => { if (!view) return; const box = chart.getBoundingClientRect(); moveTo(((e.clientX - box.left) / box.width * 360 - view.dx) / view.k, ((e.clientY - box.top) / box.height * 216 - view.dy) / view.k); };
  chart.addEventListener('pointerdown', (e) => { e.stopPropagation(); chart.setPointerCapture(e.pointerId); move(e); }); chart.addEventListener('pointermove', (e) => { if (chart.hasPointerCapture(e.pointerId)) move(e); });

  // The cursor goes to the node at work and stays with it when the board moves.
  function point() {
    const now = running() && [...states].find(([, s]) => s.kind === 'now')?.[0]; const card = now && cardOf(now);
    if (!card) { shown?.remove(); shown = null; target = ''; return; }
    const node = nodeOf(graph(), now); const bot = robotOf(node.type);
    if (!robots.has(bot)) { const p = pointer(NAMES[bot], ACCENT[bot], { plan: 'scan', cut: 'cut', caption: 'type', motion: 'draw', camera: 'frame', back: 'wipe', colour: 'mix', sfx: 'wave', music: 'note' }[bot]); p.classList.add('robo'); robots.set(bot, p); }
    const robot = robots.get(bot); const jump = target !== now;
    if (shown !== robot) { if (shown) robot.style.transform = shown.style.transform; shown?.remove(); space.append(robot); shown = robot; void robot.offsetWidth; }
    robot.classList.toggle('going', jump); target = now;
    const beside = document.body.classList.contains('hack'); // there it stands over the corner of the card, so that every word can be read
    robot.style.transform = beside ? `translate(${eye.x + (node.x + card.offsetWidth - 20) * eye.scale}px,${eye.y + (node.y + 10) * eye.scale}px) scale(.9)` : `translate(${eye.x + (node.x + card.offsetWidth * 0.78) * eye.scale}px,${eye.y + (node.y + 78) * eye.scale}px)`;
  }

  /* ---------- the order in words ---------- */
  const dialog = $('wishDialog'); const text = $('wishText'); const seen = $('wishParts'); const go2 = $('wishGo'); let ready = null;
  const read = () => {
    ready = text.value.trim() ? graphFrom(text.value) : null; go2.disabled = !ready?.graph;
    $('wishSay').textContent = !ready ? '' : ready.why || (ready.own ? 'Pipiliin mo ang video o litrato pagkatapos.' : ready.topic ? `Paksa: ${ready.topic}` : 'Walang nabasang paksa. Isusulat mo ito sa node na Ideya, o idagdag ang “tungkol sa…”.');
    seen.replaceChildren(...(ready?.graph?.nodes || []).map((n) => { const li = make('li'); li.style.setProperty('--tone', ACCENT[robotOf(n.type)]); li.append(robotOn(n.type), make('span', '', TYPES[n.type].name)); return li; }));
  };
  text.addEventListener('input', read);
  for (const b of $('wishIdeas').children) b.addEventListener('click', () => { text.value = window.siteLang === 'en' ? window.asWritten(b) : b.textContent; read(); text.focus(); });
  $('wish').addEventListener('click', () => { if (!free()) return; dialog.showModal(); read(); text.focus(); });
  $('wishForm').addEventListener('submit', (e) => { e.preventDefault(); if (!ready?.graph || !free()) return; dialog.close(); start(ready.graph, ready); });

  setInterval(() => { if (running()) { tell(); point(); } }, 1000);
  return {
    looked() { frame ||= requestAnimationFrame(chartNow); if (shown) { target && point(); } },
    drawn() { tell(); point(); frame ||= requestAnimationFrame(chartNow); },
  };
}
