// The node page: the user connects the steps of a video, and the wires decide what is done and in which order.
import { teachText, withTeach } from './teach.js';
import { posterOf } from './poster.js';
import { toSrt } from './captions.js';
import { LARGEST, addPack, ancestors, arrange, CHANNELS, CHECK, childrenOf, connect, DAILY, EXAMPLES, filmNode, gatesOf, goesAlone, isReady, newNode, nextOf as allNext, nodeOf, PACKS, parentOf, planAll, between, canRest, insert, isOff, wired, problems, readGraph, readPlan, refusal, removeNode, signOf, TYPES, splitPost, titlesOf, withTitle, tieEnd, wholeOffice } from './graph.js';
import { flowProblem, loadFlows, parseFlow } from './flow.js';
import { nameOfStep, runFlow } from './flow-run.js';
import { wireAll, wireIn } from './guide.js';
import { openBoard, openStyles } from './node-board.js';
import { putSounds } from './funny.js';
import { readPicks, soundPicker } from './node-sfx.js';
import { createHud, voiceList } from './nodes-hud.js';
import { createSteps, missingOf } from './node-steps.js';
import './crew.js';
import { icon } from './icons.js';
import { sceneOf } from './node-scene.js';
import { createGallery } from './node-gallery.js';
import { secondsFor } from './generator.js';
import { secondsOf } from './story.js';
import { bareOf } from './kit-panel.js';
import { loadArt, thingOf } from './art.js';
import { IN_ENGLISH, PLACES } from './scene-words.js';
import { lengthOf as clipLength, startOf, totalOf } from './timeline.js';
import { CUSTOM, customStyle, EDITS, loadCustom, saveCustom } from './edits.js';
import { cfKey, cfReady, dropCfKey } from './cf-key.js';
import { alive, picturesOf, portraits, stillFilm } from './photo-film.js';
import { dropPexelsKey, filmsFor, pexelsKey, pexelsReady } from './people-film.js';
import { giveVoices, guessPerson, NARRATOR, readChosen, splitQuotes } from './speakers.js';
import { NARRATOR_CHOICES, narratorOf, orderFor, TTS_CHOICES, TTS_MOODS } from './tts-voices.js';
import { bufferOf, speakTagalog } from './gemini.js';
import { shortHook } from './hook-start.js';
import { DRAMAS } from './content.js';
import { dayName, dayOf, fillPlan, finishIdea, freeDays, later, pickIdea, readPlan as readDays, writePlan as writeDays } from './idea-plan.js';
import { firstOf } from './post-pack.js';
import { cleanTags } from './tag-words.js';
import { dressCard, scanAll } from './node-scan.js';
import { voiceForCloud } from './auto-voice.js';
import { noteCast } from './cover-cast.js';
import { angleOf, bendOf, lightOver } from './camera.js';
import { isDark, lensOf, thrillSounds } from './thrill.js';
import { soundOf } from './plan.js';
import { joinFilms, joinSrt, keepPart, lengthsOf, nameOf as filmName, onlyFilm, partOf } from './long-film.js';
import { addFiles, filmFrom, isPicture, keyOf, MOST, shareMedia, sheetFor, thumbOf } from './idea-media.js';
import { fitTo } from './kit-pro.js';
import { createAutoList, hourName, newAutoId, nextAuto, whenName } from './auto-list.js';
import { BOT_OF, createTeller } from './live.js';
import { postFor } from './seo.js';
import { COLOURS } from './writers.js';
import { editScenes, measure, recordScenes } from './lines.js';
import { addPost, loadPosts, savePosts } from './schedule.js';
import { dueOf, sayTime } from './post-time.js';
import { endWell, TAIL, withTail } from './ending.js';
import { workOn } from './team.js';
import { joinLines, sound, toWav } from './voiceover.js';
import { groupWords, splitScript } from './captions.js';
import { characters, childNamed, heroOf, pack, toldOf, unpack, voicesOf } from './characters.js';
import { changeVoice } from './voicefx.js';
import { deliver, levelOf, mannerOf, pace, PRESETS } from './delivery.js';
import { speakLines } from './tts.js';
import { loadVoice } from './myvoice.js';
import { heard, sampleNow, voicePart } from './voicecopy.js';
import { needsGoogle, readLines, voiceReady } from './voices.js';
import { elevenKey, elevenLines, elevenReady, elevenVoices, pickedOf } from './eleven.js';
import { applyMine, readMine } from './mine.js';
import { CLAUDE_SAYS, commentNow, coverNow, handToClaude, openPublish, postNow } from './publish.js';
import { askPicture, dollars, falKey, may, overLimit, PRICE, shareOut } from './paid.js';
import { movingPicture } from './pan.js';
import { makeRoom } from './projects.js';
import { phoneButton } from './phone.js';
import * as store from './store.js';
import { onBench, upload } from './studio.js';
import { flopCard } from './flop-card.js';
import { setRepair } from './oops.js';
import { verdictCard } from './node-verdict.js';
import { oddness, soundest } from './title-sense.js';
import { createQueue } from './node-queue.js';
import { createRadar, createScanner, placed } from './node-radar.js';
import { clockOf, dataPart, filesOf, metaOf, rowsOf } from './node-data.js';
import { createTimes, inMinutes, uploadKit } from './node-finish.js';
import { createConsole, readOrder } from './node-hack.js';
import { meanOf, PLACES as PAGES_OF } from './jarvis-mind.js';
import { wordsOf as heardWords } from './jarvis-ear.js';
import { graphOf, LOOKS } from './jarvis-plan.js';
import { createJarvis } from './jarvis-view.js';
import { makeCover } from './coverart.js';
import { inStory } from './continuity.js';
import { setLive, aheadToon, drawnAt, drawToon, makeToon, planScene, readyScene, setClear, setEngine, setLens } from './toon.js';
import { choiceOf, LIT, lookFor } from './style-engine.js';
import { withoutSlop } from './original.js';
import { levelsOf } from './acting.js';

// The live editor works in its own page, so it is no step of the hidden editor.
const nextOf = (graph, id) => { const { ends, lines } = allNext(graph, id); return { ends, lines: lines.filter((n) => n.type !== 'live') }; };
const $ = (id) => document.getElementById(id);
const make = (tag, text = '', className = '') => Object.assign(document.createElement(tag), { textContent: text, className });
let statusTimer;
function status(message, bad = false) {
  $('status').hidden = !message;
  $('status').textContent = message;
  $('status').classList.toggle('bad', bad);
  $('status').classList.toggle('waits', !bad && /…$/.test(message)); // something is going on: cells that move, in the hacker look
  clearTimeout(statusTimer);
  statusTimer = setTimeout(() => { $('status').hidden = true; }, bad ? 12000 : 6000);
}

/* ---------- the graph and what came out of it ---------- */

const KEY = 'editor-nodes';
const mine = (made) => { made.nodes.forEach(applyMine); return made; }; // with the choices of the settings page
const isWide = () => innerWidth >= 700;
let graph = null;
let past = []; // earlier graphs, for undo
let results = {}; // node id -> { sign, scenes | clips | video, name | picture | post, note }
const files = new Map(); // node id -> the chosen files; too big to keep after the page is closed
const states = new Map(); // node id -> { kind: 'now' | 'done' | 'bad' | 'skip', say }
let stop = null; // stops the run
let held = ''; // the node whose output waits for an input

const saveGraph = () => { try { localStorage.setItem(KEY, JSON.stringify(graph)); } catch { status('Hindi ma-save ang mga node sa browser na ito.', true); } };
// All films are written each time, so what is asked for while the disk is busy is written once, together, after it.
let writing = null; let writeNext = null;
const saveNow = () => {
  results = Object.fromEntries(Object.entries(results).filter(([id]) => nodeOf(graph, id)));
  return store.write('nodes', results).catch(() => status('Hindi ma-save ang mga resulta sa browser na ito.', true));
};
const saveResults = () => {
  if (writing) return writeNext ??= writing.then(() => { writeNext = null; return saveResults(); });
  writing = saveNow().then(() => { writing = null; });
  return writing;
};
const remember = () => { past = [...past, JSON.stringify(graph)].slice(-40); $('undo').disabled = false; };
const free = () => { if (stop) status('Tumatakbo pa. Itigil muna bago baguhin ang mga node.', true); return !stop; };
const newId = () => { let i = 1; while (nodeOf(graph, `n${i}`)) i++; return `n${i}`; };

/* ---------- looking around ---------- */

const eye = { x: 0, y: 0, scale: 1 };
let hud = null; let steps = null;
function look() {
  $('world').style.transform = `translate(${eye.x}px,${eye.y}px) scale(${eye.scale})`;
  $('space').style.backgroundPosition = `${eye.x}px ${eye.y}px`;
  $('space').style.backgroundSize = `${26 * eye.scale}px ${26 * eye.scale}px`;
  const far = eye.scale < 0.52; if ($('world').classList.contains('far') !== far) $('world').classList.toggle('far', far); hud?.looked();
}
function zoom(factor, cx = $('space').clientWidth / 2, cy = $('space').clientHeight / 2) {
  const scale = Math.min(1.6, Math.max(0.25, eye.scale * factor));
  Object.assign(eye, { x: cx - (cx - eye.x) * scale / eye.scale, y: cy - (cy - eye.y) * scale / eye.scale, scale });
  look();
}
const cardOf = (id) => $('world').querySelector(`[data-id="${id}"]`);
const sizeOf = (id) => ({ w: cardOf(id).offsetWidth, h: cardOf(id).offsetHeight });
// smallest: how small the nodes may become; what does not fit is then reached by moving the board.
function fit(smallest = 0.25) {
  const boxes = graph.nodes.map((n) => ({ ...n, ...sizeOf(n.id) }));
  const folded = graph.wide && graph.wires.some((w) => { const [a, b] = [nodeOf(graph, w.from), nodeOf(graph, w.to)]; return a && b && b.x < a.x; }) ? 48 : 0; const left = Math.min(...boxes.map((b) => b.x)) - folded;
  const top = Math.min(...boxes.map((b) => b.y));
  const w = Math.max(...boxes.map((b) => b.x + b.w)) + folded - left;
  const h = Math.max(...boxes.map((b) => b.y + b.h)) - top;
  const [bw, bh] = [$('space').clientWidth - (graph.wide ? 50 : 0), $('space').clientHeight]; // at the right stand the keys for near and far
  const scale = Math.min(graph.wide ? LARGEST : 1, Math.max(smallest, Math.min((bw - 64) / w, (bh - 100) / h)));
  eye.scale = scale;
  eye.x = w * scale <= bw - 64 ? (bw - w * scale) / 2 - left * scale : 32 - left * scale;
  eye.y = h * scale <= bh - 100 ? Math.max(74, (bh - 40 - h * scale) / 2) - top * scale : Math.max(76, ($('hudLine')?.offsetHeight || 0) + 30) - top * scale; // under the line about the board
  look();
}
function goTo(id) {
  const n = nodeOf(graph, id);
  const { w, h } = sizeOf(id);
  eye.scale = Math.max(eye.scale, 0.8);
  eye.x = $('space').clientWidth / 2 - (n.x + w / 2) * eye.scale;
  const under = picked && !isWide() ? $('inspector').offsetHeight : 0; // on a phone the panel hides the lower part
  eye.y = ($('space').clientHeight - under) / 2 - (n.y + Math.min(h, 300) / 2) * eye.scale;
  look();
}

/* ---------- drawing ---------- */

const kindOf = (node) => TYPES[node.type].out || 'end';
const point = (id, side) => {
  const n = nodeOf(graph, id);
  const { w, h } = sizeOf(id);
  if (graph.wide) return { x: n.x + (side === 'out' ? w : 0), y: n.y + 42 };
  return { x: n.x + w / 2, y: n.y + (side === 'out' ? h : 0) };
};
// A wire to the next row runs like the line of a circuit: out, down into the lane between the rows, back, and in from the left.
const lane = (a, b) => (graph.wide && b.x < a.x + 12 ? (b.y > a.y + 60 ? Math.max(b.y - 42 - 36, a.y + 18) : Math.min(a.y, b.y) - 42 - 30) : null);
function curve(a, b) {
  const y = lane(a, b); if (y !== null) { const [r, x1, x2, up] = [12, a.x + 34, b.x - 40, y < a.y ? -1 : 1]; const into = b.y > y ? 1 : -1; return `M${a.x} ${a.y}H${x1 - r}Q${x1} ${a.y} ${x1} ${a.y + r * up}V${y - r * up}Q${x1} ${y} ${x1 - r} ${y}H${x2 + r}Q${x2} ${y} ${x2} ${y + r * into}V${b.y - r * into}Q${x2} ${b.y} ${x2 + r} ${b.y}H${b.x}`; }
  const bend = Math.max(40, Math.abs(graph.wide ? b.x - a.x : b.y - a.y) / 2);
  return graph.wide ? `M${a.x} ${a.y}C${a.x + bend} ${a.y} ${b.x - bend} ${b.y} ${b.x} ${b.y}` : `M${a.x} ${a.y}C${a.x} ${a.y + bend} ${b.x} ${b.y - bend} ${b.x} ${b.y}`;
}
const SVG = 'http://www.w3.org/2000/svg';
const shape = (tag, values = {}, ...inside) => {
  const el = document.createElementNS(SVG, tag);
  for (const [name, value] of Object.entries(values)) el.setAttribute(name, value);
  el.append(...inside);
  return el;
};
// Every wire keeps its elements while it exists, so that the light on it goes on when a node is moved or drawn again.
const cables = new Map(); // 'from>to' -> { group, paths, fade }
let quiet = true; // the first drawing of a graph comes without the entrance of new wires
function cable(key, from, to) {
  const fade = shape('linearGradient', { id: `fade-${key.replace('>', '-')}`, gradientUnits: 'userSpaceOnUse' }, shape('stop', { offset: 0, class: from }), shape('stop', { offset: 1, class: to }));
  const paths = ['case', 'glow', 'core', 'light'].map((name) => shape('path', { class: name, ...(name === 'light' ? {} : { pathLength: 1 }) }));
  paths[1].style.stroke = paths[2].style.stroke = `url(#${fade.id})`;
  const group = shape('g', {}, fade, ...paths);
  return { group, paths, fade };
}
function drawWires(loose) { // loose: { from, x, y }, a wire that is being pulled
  const lines = graph.wires.map((w) => ({ key: `${w.from}>${w.to}`, a: point(w.from, 'out'), b: point(w.to, 'in'), from: kindOf(nodeOf(graph, w.from)), to: kindOf(nodeOf(graph, w.to)), node: nodeOf(graph, w.to), before: nodeOf(graph, w.from) }));
  if (loose) lines.push({ key: `${loose.from}>loose`, a: point(loose.from, 'out'), b: loose, from: kindOf(nodeOf(graph, loose.from)), to: kindOf(nodeOf(graph, loose.from)) });
  for (const [key, { group }] of cables) if (!lines.some((l) => l.key === key)) { group.remove(); cables.delete(key); }
  for (const { key, a, b, from, to, node, before } of lines) {
    let c = cables.get(key);
    if (!c) {
      c = cable(key, from, to);
      c.fresh = node && !quiet;
      cables.set(key, c);
      wires.append(c.group);
      if (c.fresh) setTimeout(() => { c.fresh = false; c.group.classList.remove('fresh'); }, 700);
    }
    const d = curve(a, b);
    if (c.d !== d) {
      c.d = d;
      c.paths.forEach((p) => p.setAttribute('d', d));
      // A gradient over a line without width or height is not drawn, so its ends are never on one line exactly.
      for (const [name, value] of Object.entries({ x1: a.x, y1: a.y, x2: b.x + 0.1, y2: b.y + 0.1 })) c.fade.setAttribute(name, value);
    }
    const state = !node ? 'pulled' : states.get(node.id)?.kind === 'now' ? 'now' : !isReady(graph, before) ? 'off' : states.get(node.id)?.kind === 'done' ? 'done' : '';
    c.group.setAttribute('class', `${state}${c.fresh ? ' fresh' : ''}`);
  }
  quiet = false;
  for (const button of $('world').querySelectorAll('.snip')) {
    const [a, b] = [point(button.dataset.from, 'out'), point(button.dataset.to, 'in')];
    const y = lane(a, b); Object.assign(button.style, { left: `${(a.x + b.x) / 2}px`, top: `${y ?? (a.y + b.y) / 2}px` });
  }
}
// A node that grew, because its result is in it now, pushes the ones below it down.
let heights = new Map();
function settle() {
  if (!graph.wide) { // from top to bottom, everything that follows moves along
    for (const n of graph.nodes) {
      const more = sizeOf(n.id).h - (heights.get(n.id) ?? sizeOf(n.id).h);
      if (more) for (const next of graph.nodes) if (ancestors(wired(graph), next.id).includes(n)) next.y += more;
    }
  }
  if (graph.wide) { // a row that got higher pushes the rows below it down, all of it together
    const rows = new Map(); for (const n of graph.nodes) { const row = rows.get(n.y) || [0, 0]; const now = sizeOf(n.id).h; rows.set(n.y, [Math.max(row[0], heights.get(n.id) ?? now), Math.max(row[1], now)]); }
    for (const [y, [was, now]] of [...rows].sort((a, b) => b[0] - a[0])) if (now !== was) for (const n of graph.nodes) if (n.y >= y + was + 40) n.y += now - was;
  }
  heights = new Map(graph.nodes.map((n) => [n.id, sizeOf(n.id).h]));
  const done = [];
  for (const n of [...graph.nodes].sort((a, b) => a.y - b.y)) {
    const { w, h } = sizeOf(n.id);
    for (const d of done) if (n.x < d.x + d.w && d.x < n.x + w && n.y < d.y + d.h + 20 && n.y + 44 > d.y) n.y = d.y + d.h + (graph.wide ? 28 : 44);
    cardOf(n.id).style.top = `${n.y}px`;
    done.push({ x: n.x, y: n.y, w, h });
  }
}
let holding = false; // a node is under the finger
const resized = new ResizeObserver(() => { if (!holding) settle(); drawWires(); });
let urls = [];
const linkOf = (blob) => { const url = URL.createObjectURL(blob); urls.push(url); return url; };
const download = (blob, name, text, link = linkOf) => Object.assign(make('a', text, 'button primary'), { href: link(blob), download: name });

// The finished video that comes to this node.
const filmOf = (node) => results[filmNode(graph, node.id)?.id];
function claudeButtons(node) {
  if (results[node.id]?.given) return Object.assign(make('a', 'Nasa pila na ni Claude', 'button'), { href: 'box.html#claude' });
  const go = Object.assign(make('button', 'Ipadala kay Claude', 'primary'), { type: 'button', disabled: Boolean(stop) });
  go.addEventListener('click', async () => {
    const words = wordsFor(node);
    if (!words.title) words.title = prompt('Ano ang title ng video?')?.trim() || '';
    if (!words.title || !await passwordReady()) return;
    go.disabled = true;
    const open = $('outcomeDialog').open;
    try {
      await handOver(node, words, (say) => { go.textContent = say; });
      states.delete(node.id);
      render();
      if (open) { go.replaceWith(claudeButtons(node)); note(CLAUDE_SAYS); } else status(CLAUDE_SAYS);
    } catch (error) { go.textContent = 'Ipadala kay Claude'; go.disabled = false; if (open) note(error.message); else status(error.message, true); }
  });
  return go;
}
async function handOver(node, words, onSay, signal) {
  await handToClaude({ where: node.values.where.trim(), video: filmOf(node).video, ...words, signal, onSay });
  results[node.id] = { given: true, note: 'Nasa pila na ni Claude. Bawat oras siya tumitingin.' };
  await saveResults();
}
function postButton(node) {
  if (node.type === 'claude') return claudeButtons(node);
  const { url } = results[node.id] || {};
  const { video, name } = filmOf(node);
  const go = Object.assign(make('button', url ? 'I-post ulit' : `I-post sa ${node.type === 'share' ? 'ibang app' : TYPES[node.type].name}`, url ? '' : 'primary'), { type: 'button' });
  go.addEventListener('click', () => {
    openPublish({ platform: node.type, video, name, cover: coverFor(node), ...wordsFor(node), privacy: node.values.privacy, ready: passwordReady, done: (made) => { results[node.id] = { url: made, note: 'Na-post na' }; states.delete(node.id); saveResults(); render(); } });
  });
  return go;
}
// The preview of a node, and the one of the time before beside it, at the same moment.
function previewPart(r) {
  const film = Object.assign(make('video'), { src: linkOf(r.preview), controls: true, playsInline: true, preload: 'metadata' }); if (!r.before) return [film];
  const row = make('div', '', 'versus'); row.setAttribute('role', 'group'); row.setAttribute('aria-label', 'Ihambing');
  row.append(...[['Bago', r.preview], ['Dati', r.before]].map(([name, blob], i) => { const b = Object.assign(make('button', name), { type: 'button' }); b.setAttribute('aria-pressed', String(!i)); b.addEventListener('click', () => { const at = film.currentTime; const plays = !film.paused; for (const x of row.children) x.setAttribute('aria-pressed', String(x === b)); film.src = linkOf(blob); film.addEventListener('loadedmetadata', () => { film.currentTime = Math.min(at, film.duration || at); if (plays) film.play().catch(() => {}); }, { once: true }); }); return b; }));
  return [row, film];
}
function outcome(node) {
  const r = results[node.id];
  if (!r) return [];
  const out = [];
  if (r.ideas) {
    const set = make('div', '', 'ideas');
    for (const idea of r.ideas) {
      const row = make('label');
      const dot = Object.assign(make('input'), { type: 'radio', name: `idea-${node.id}`, checked: idea.topic === r.topic, disabled: Boolean(stop) });
      dot.addEventListener('change', () => { results[node.id] = { ...r, topic: idea.topic, note: 'Ikaw ang pumili ng ideya' }; states.delete(node.id); saveResults(); render(); });
      const { title, searches, source, url } = idea.from;
      const about = make('small', `${idea.why} Mula sa: ${title}${searches ? `, ${searches.toLocaleString('en-US')}+ naghanap` : ''}${idea.from.where ? ` sa ${idea.from.where}` : ''}. `);
      if (url) about.append(Object.assign(make('a', source || 'Basahin'), { href: url, target: '_blank', rel: 'noopener' }));
      row.append(dot, make('strong', idea.topic), make('b', String(idea.score)), about);
      set.append(row);
    }
    out.push(set);
  }
  if (TYPES[node.type].posts && r.url) out.push(Object.assign(make('a', 'Tingnan ang post', 'button'), { href: r.url, target: '_blank', rel: 'noopener' }));
  if (TYPES[node.type].posts && filmOf(node)?.video) out.push(postButton(node));
  if (node.type === 'posting' && waitingApps(node).length && !stop) {
    const go = Object.assign(make('button', 'OK, i-post na', 'primary'), { type: 'button' });
    go.addEventListener('click', () => approve(node));
    out.push(go);
  }
  if (r.scenes && node.type === 'script') { const ol = make('ol'); ol.append(...(r.whole || r).scenes.map((s) => make('li', s.say))); out.push(ol); }
  if (node.type === 'live' && !stop) out.push(Object.assign(make('a', 'Buksan sa Live editor', 'button'), { href: 'live.html#huling' }));
  if (r.clips) out.push(Object.assign(make('video'), { src: linkOf(r.clips[0].video), muted: true, loop: true, autoplay: true, playsInline: true }));
  if (r.preview) out.push(...previewPart(r));
  if (r.video) out.push(Object.assign(make('video'), { src: linkOf(r.video), controls: true, playsInline: true, preload: 'metadata' }), download(r.video, r.name, 'I-download ang video'), phoneButton(r.video));
  if (r.picture) out.push(Object.assign(make('img'), { src: linkOf(r.picture), alt: 'Thumbnail' }), download(r.picture, 'thumbnail.jpg', 'I-download'));
  if (r.choices?.length > 1) { // the one that is chosen here goes to YouTube
    const row = make('div', '', 'cover-choices'); row.setAttribute('role', 'group'); row.setAttribute('aria-label', 'Pumili ng thumbnail');
    row.append(...r.choices.map((blob, i) => { const b = Object.assign(make('button'), { type: 'button', disabled: Boolean(stop) }); b.setAttribute('aria-label', `Thumbnail ${i + 1}`); b.setAttribute('aria-pressed', String(blob === r.picture || r.pick === i)); b.append(Object.assign(make('img'), { src: linkOf(blob), alt: '' })); b.addEventListener('click', async () => { results[node.id] = { ...r, picture: blob, pick: i }; await saveResults(); render(); status('Ito na ang gagamiting thumbnail.'); }); return b; }));
    out.push(row);
  }
  if (r.flop) out.push(flopCard(r.flop, out.find((x) => x.tagName === 'VIDEO')));
  if (r.parts) {
    const all = make('div', '', 'parts');
    all.append(...r.parts.map(({ title, text }) => { const part = make('details'); part.append(make('summary', title), make('pre', text)); return part; }));
    const copy = Object.assign(make('button', 'Kopyahin lahat'), { type: 'button' });
    copy.addEventListener('click', () => navigator.clipboard.writeText(r.parts.map(({ title, text }) => `${title}\n${text}`).join('\n\n')).then(() => status('Nakopya na.'), () => status('Hindi makopya.', true)));
    out.push(all, copy);
  }
  if (r.file) out.push(download(r.file, r.fileName, 'I-download ang SRT'));
  if (node.type === 'schedule' && r.note && !stop) out.push(Object.assign(make('a', 'Tingnan ang kalendaryo', 'button'), { href: 'office.html#posts' }));
  if (['comment', 'dm'].includes(node.type) && !stop) out.push(Object.assign(make('a', 'Buksan ang Inbox', 'button'), { href: 'inbox.html' }));
  if (r.post) {
    const copy = Object.assign(make('button', 'Kopyahin'), { type: 'button' });
    copy.addEventListener('click', () => navigator.clipboard.writeText(r.post).then(() => status('Nakopya na.'), () => status('Hindi makopya.', true)));
    out.push(make('pre', r.post), copy);
  }
  if (node.type === 'script' && r.scenes && !stop) {
    const change = Object.assign(make('button', 'Ayusin ang script'), { type: 'button' });
    change.addEventListener('click', async () => {
      const next = await editScenes(r.scenes);
      if (!next) return;
      results[node.id] = { ...r, sign: scriptSign(node), scenes: next, ...(r.cuts && { cuts: cutsOf(next.length) }), note: `${next.length} eksena, inayos mo` };
      states.clear();
      saveResults();
      render();
    });
    out.push(change);
  }
  if (['voice', 'myvoice', 'tts', 'narrator', 'cast', 'speech'].includes(node.type) && r.scenes) out.push(voiceList(r.scenes));
  if ((r.scenes || r.clips || r.ideas || node.type === 'research') && !stop) {
    const again = Object.assign(make('button', ['voice', 'myvoice', 'tts', 'narrator', 'cast'].includes(node.type) ? 'Ulitin ang mga boses' : r.ideas ? 'Maghanap ng bago' : 'Gumawa ng bago'), { type: 'button' });
    again.addEventListener('click', () => { delete results[node.id]; states.delete(node.id); saveResults(); render(); status('Gagawa ng bago sa susunod na pagsimula.'); });
    out.push(again);
  }
  return out;
}

// A logo is kept small in the graph itself, so that it is there next time and in a saved layout.
async function smallLogo(file) {
  const picture = await createImageBitmap(file);
  for (let side = 320; side >= 80; side /= 2) {
    const scale = Math.min(1, side / Math.max(picture.width, picture.height));
    const canvas = Object.assign(make('canvas'), { width: Math.max(1, Math.round(picture.width * scale)), height: Math.max(1, Math.round(picture.height * scale)) });
    canvas.getContext('2d').drawImage(picture, 0, 0, canvas.width, canvas.height);
    const data = canvas.toDataURL('image/png');
    if (data.length <= 200000) return data;
  }
  throw new Error('too big');
}
function logoField(node, name, label) {
  const box = make('div', '', 'logo-field');
  const set = (value) => { remember(); node.values[name] = value; saveGraph(); render(); };
  const input = Object.assign(make('input'), { type: 'file', accept: 'image/*', hidden: true });
  input.addEventListener('change', () => input.files[0] && smallLogo(input.files[0]).then(set, () => status('Hindi mabasa ang larawang ito. Subukan ang PNG o JPG.', true)));
  const pick = Object.assign(make('button', node.values[name] ? 'Palitan ang logo' : 'Pumili ng logo'), { type: 'button', disabled: Boolean(stop) });
  pick.addEventListener('click', () => input.click());
  if (node.values[name]) {
    const remove = Object.assign(make('button', 'Alisin'), { type: 'button', disabled: Boolean(stop) });
    remove.addEventListener('click', () => set(''));
    box.append(Object.assign(make('img'), { src: node.values[name], alt: label }), pick, remove, input);
  } else box.append(pick, input);
  return box;
}
// The owner's own node: made in the Live editor, chosen here. The steps come along, so that the cloud can do them too.
function flowField(node, name, label) {
  const made = loadFlows();
  const now = parseFlow(node.values[name]);
  const box = make('label', label);
  const field = Object.assign(make('select'), { disabled: Boolean(stop) });
  field.append(new Option('Pumili', ''), ...made.map((f) => new Option(f.name, f.id)), ...(now && !made.some((f) => f.id === now.id) ? [new Option(now.name, now.id)] : []));
  field.value = now?.id || '';
  field.dataset.field = name;
  field.addEventListener('change', () => { remember(); const next = made.find((f) => f.id === field.value) || (field.value && now); node.values[name] = next ? JSON.stringify(next) : ''; states.delete(node.id); saveGraph(); render(); });
  box.append(field);
  const fresh = now && made.find((f) => f.id === now.id);
  if (fresh && !stop && JSON.stringify(fresh) !== node.values[name] && !flowProblem(fresh)) { node.values[name] = JSON.stringify(fresh); saveGraph(); } // it was changed in the Live editor
  const list = make('ol', '', 'flow-steps');
  list.append(...(parseFlow(node.values[name])?.steps || []).map((s) => make('li', nameOfStep(s))));
  return [box, ...(list.childElementCount ? [list] : []), Object.assign(make('a', made.length ? 'Baguhin o gumawa ng bago' : 'Gumawa sa Live editor', 'button'), { href: 'live.html' })];
}
// An upload is looked at before it is edited, unless the owner has another edit on the line.
const EDITING = ['smart', 'live', 'styleedit', 'podcast', 'vlog', 'director', 'effects', 'sfx', 'revise', 'custom', 'broll', 'broll3d'];
function lookFirst(node) {
  if (sessionStorage.getItem('editor-cloud')) return;
  const after = graph.nodes.filter((n) => ancestors(graph, n.id).includes(node));
  if (!after.length || after.some((n) => EDITING.includes(n.type))) return;
  remember();
  const before = childrenOf(graph, node.id).find((n) => n.type === 'captions') || node;
  const next = childrenOf(graph, before.id); const id = newId();
  graph.nodes.push(newNode(id, 'smart', before.x + 380, before.y)); arrived.add(id);
  connect(graph, before.id, id); for (const n of next) if (!refusal(graph, id, n.id)) connect(graph, id, n.id);
  saveGraph(); tidy(); status('Idinagdag ko ang "Suriin muna, tapos i-edit": titingnan ng AI ang video bago ito galawin. Puwede itong i-undo.');
}
// The prompt that was made: it can be read, changed and made anew without a run.
function promptPart(node) {
  const r = results[node.id]; const out = [];
  if (r?.topic) {
    const area = Object.assign(make('textarea', '', 'made-prompt'), { value: r.topic, maxLength: 850, rows: 9, disabled: Boolean(stop) });
    area.addEventListener('change', () => { results[node.id] = { ...results[node.id], topic: area.value.trim() || r.topic, used: false, note: 'Binago mo ang prompt' }; states.delete(node.id); saveResults(); render(); });
    const l = make('label', 'Ang prompt (puwede mong baguhin)'); l.append(area); out.push(l);
  }
  const row = make('div', '', 'actions');
  const go = Object.assign(make('button', r?.topic ? 'Gumawa ng ibang prompt' : 'Gumawa ng prompt ngayon'), { type: 'button', disabled: Boolean(stop) });
  go.addEventListener('click', async () => {
    if (!free() || !await passwordReady()) return;
    const control = new AbortController(); stop = () => control.abort(); render();
    try { await writePrompt(node, control.signal, true); status('Handa na ang prompt. Basahin, tapos pindutin ang Simulan.'); } catch (error) { console.warn(error); mark(node.id, control.signal.aborted ? '' : 'bad', control.signal.aborted ? '' : error.message); if (!control.signal.aborted) status(error.message, true); }
    stop = null; render();
  });
  row.append(go);
  if (r?.topic) { const copy = Object.assign(make('button', 'Kopyahin'), { type: 'button' }); copy.addEventListener('click', () => navigator.clipboard.writeText(r.topic).then(() => status('Nakopya na ang prompt.'), () => status('Hindi makopya.', true))); row.append(copy); }
  out.push(row); return out;
}
// Everybody who speaks, each with a choice of voice.
// The voice of the ElevenLabs account that reads.
function elevenField(node) {
  const box = make('div', '', 'cast'); const now = pickedOf(node.values.eleven); const keys = make('div', '', 'actions'); const ask = Object.assign(make('button', elevenKey() ? 'Palitan ang key' : 'Ikonekta ang ElevenLabs', elevenKey() ? '' : 'primary'), { type: 'button', disabled: Boolean(stop) }); ask.addEventListener('click', async () => { if (await elevenReady(true)) { render(); status('Nakakonekta na ang ElevenLabs. Pumili ng boses.'); } }); keys.append(ask);
  if (!elevenKey()) { box.append(make('p', now ? `Napili: ${now.name}. Kailangan ang API key sa device na ito.` : 'Ikonekta ang account mo, tapos piliin kung sino ang magbabasa.'), keys); return box; }
  const l = make('label', 'Boses sa ElevenLabs'); const s = Object.assign(make('select'), { disabled: true }); s.append(new Option(now ? now.name : 'Kinukuha ang mga boses…', node.values.eleven)); l.append(s); const say = make('p', ''); box.append(l, say, keys);
  elevenVoices().then((all) => { if (!all.length) { say.textContent = 'Walang boses sa My Voices mo. Magdagdag muna sa ElevenLabs.'; return; } s.replaceChildren(...(now && all.some((v) => v.id === now.id) ? [] : [new Option('Pumili ng boses', '')]), ...all.map((v) => new Option(v.about ? `${v.name} (${v.about})` : v.name, `${v.id}|${v.name.replace(/[|\n]/g, ' ')}`))); s.value = [...s.options].find((o) => now && o.value.startsWith(`${now.id}|`))?.value || ''; s.disabled = Boolean(stop); }).catch((error) => { say.textContent = error.message; say.className = 'bad'; });
  s.addEventListener('change', () => { remember(); node.values.eleven = s.value; states.delete(node.id); saveGraph(); render(); }); return box;
}
// The character that the owner made. What is chosen is kept as a whole, so that the cloud can draw it.
function heroField(node, name) {
  const second = name === 'mate'; const box = make('div', '', 'cast hero'); const lead = second && unpack(node.values.mine); const all = characters().filter((c) => c.id !== lead?.id); const now = unpack(node.values[name]); const l = make('label', second ? 'Pangalawang tauhan' : 'Sarili mong tauhan'); const s = Object.assign(make('select'), { disabled: Boolean(stop) }); s.dataset.field = name;
  s.append(new Option(!all.length ? 'Wala pa' : second ? 'Kusa: kapag nabanggit ang pangalan' : 'Kusa: kapag nasa simula ng kuwento ang pangalan', ''), ...all.map((c) => new Option(c.name, c.id)), ...(now && !all.some((c) => c.id === now.id) ? [new Option(now.name, now.id)] : [])); s.value = now?.id || ''; l.append(s); box.append(l);
  const seen = all.find((c) => c.id === now?.id); if (seen?.face) box.append(Object.assign(make('img'), { src: seen.face, alt: seen.name, width: 84, height: 112 }));
  if (second && now) box.append(make('p', 'Lalabas siya kapag nabanggit ang pangalan niya, o kapag may kasama ang bida na kagaya niya, hal. babae sa babae.')); if (!second) box.append(Object.assign(make('a', all.length ? 'Baguhin o gumawa ng tauhan' : 'Gumawa ng tauhan', 'button'), { href: 'characters.html' }));
  s.addEventListener('change', () => { remember(); const c = all.find((x) => x.id === s.value); node.values[name] = c ? pack(c) : s.value && now ? pack(now) : ''; if (!second && c && unpack(node.values.mate)?.id === c.id) node.values.mate = ''; states.delete(node.id); saveGraph(); render(); status(!c ? 'Ayon na sa kuwento ang tauhan.' : second ? `Kasama na si ${c.name} sa kuwento. Pindutin ang Simulan.` : `Si ${c.name} na ang bida ng video. Pindutin ang Simulan.`); }); return box;
}
function castField(node) {
  const { people = [], voices = {} } = results[node.id] || {}; const box = make('div', '', 'cast');
  if (!people.length) { box.append(make('p', 'Lalabas dito ang mga tauhan pagkatapos ng unang takbo. Mapapalitan mo ang boses ng bawat isa.')); return box; }
  box.append(make('p', 'Mga tauhan'));
  for (const { name, sex, how } of people) {
    const l = make('label', name); const s = Object.assign(make('select'), { disabled: Boolean(stop) }); s.dataset.person = name; s.title = how || sex;
    s.append(...TTS_CHOICES.map(([id, t]) => new Option(t, id))); s.value = readChosen(node.values.people)[name] || voices[name] || 'orus';
    s.addEventListener('change', () => { remember(); node.values.people = JSON.stringify({ ...readChosen(node.values.people), [name]: s.value }); states.delete(node.id); saveGraph(); render(); status(`Bagong boses na si ${name} sa susunod na takbo. Siya lang ang uulitin.`); });
    l.append(s); box.append(l);
  }
  return box;
}
// AI pictures of invented people: their faces, and the keys.
function photoPart(node) {
  const video = node.values.show === 'aivideo';
  const out = [make('p', video ? `Gagawa ng larawan, tapos pagagalawin ng AI (Wan 2.2 sa fal.ai). Mga ${dollars(PRICE.move)} ang bawat eksena, sa sarili mong fal.ai key. Hindi pa sumasabay ang bibig sa boses.` : 'Libreng AI larawan ng mga gawa-gawang tao, iisa ang mukha sa lahat ng eksena, may galaw ang kamera. May hangganan bawat araw.')];
  const row = make('div', '', 'actions'); const key = Object.assign(make('button', cfKey() ? 'Alisin ang Cloudflare key' : 'Ilagay ang libreng Cloudflare key'), { type: 'button', disabled: Boolean(stop) });
  key.addEventListener('click', async () => { if (cfKey()) { if (confirm('Alisin ang Cloudflare key sa device na ito?')) dropCfKey(); } else if (await cfReady(true)) status('Handa na ang AI larawan. Pindutin ang Simulan.'); render(); });
  row.append(key); if (video) row.append(Object.assign(make('a', falKey() ? 'Limit ng gastos' : 'Ilagay ang fal.ai key', 'button'), { href: 'settings.html' })); out.push(row);
  const faces = results[node.id]?.faces || [];
  if (faces.length) { const list = make('ol', '', 'media-list'); list.append(...faces.map((f) => { const li = make('li'); li.append(Object.assign(make('img'), { src: linkOf(f.blob), alt: f.name, title: f.look, draggable: false }), make('b', f.name)); return li; })); out.push(make('p', 'Mga tauhan'), list); }
  return out;
}
// Whether this app gets the video by itself, with one press to change it, and which account it is.
let linked = null; // the accounts as the site knows them
const askLinked = () => { if (linked || !sessionStorage.getItem(PASSWORD)) return; linked = {}; askBox({ action: 'accounts' }).then((a) => { linked = a || {}; render(); }, () => {}); };
function autoPart(node) {
  const alone = goesAlone(graph, node); const due = dueFor(node); askLinked();
  const say = make('p', due ? `Lalabas: ${sayTime(due)}${alone ? '' : ', pag-OK mo'}` : alone ? 'Naka-auto post: kusang ipo-post pagkatapos ng Export at ng Manager check.' : 'Hihintayin ang OK mo bago i-post.', alone ? 'auto-on' : '');
  const b = Object.assign(make('button', alone ? 'Hintayin muna ang OK ko' : 'Gawing auto post', alone ? '' : 'primary'), { type: 'button', disabled: Boolean(stop) });
  b.addEventListener('click', () => { remember(); for (const g of gatesOf(graph, node.id)) g.values.when = alone ? 'ask' : 'now'; saveGraph(); render(); status(alone ? 'Hihintayin na ang OK mo bago mag-post.' : `Naka-auto post na ang ${TYPES[node.type].name}. Kusang ipo-post ang bawat matatapos na video.`); });
  const out = [say]; const mine = linked && linked[node.type]; // only the site itself posts to these
  if (['youtube', 'facebook', 'instagram'].includes(node.type) && linked && Object.keys(linked).length) out.push(mine ? make('p', `Nakakonekta: ${mine.name || TYPES[node.type].name}`) : Object.assign(make('a', `Hindi pa nakakonekta. I-connect ang ${TYPES[node.type].name}`, 'button'), { href: 'settings.html#accounts' }));
  out.push(b); return out;
}
// The Scheduler: when, where to, and buttons for the apps that are not there yet.
const dueFor = (node) => { const gate = node.type === 'schedule' ? node : gatesOf(graph, node.id).find((n) => n.type === 'schedule'); return gate ? dueOf(gate.values) : 0; };
const BY_ITSELF = ['youtube', 'facebook', 'instagram'];
function schedulePart(node) {
  askLinked(); const due = dueOf(node.values); const apps = appsOf(node); const out = [make('p', due ? `Lalabas: ${sayTime(due)}` : 'Lalabas agad, pagkatapos ng Manager check', 'when-out')];
  if (apps.length) { const list = make('ul', '', 'sched-apps'); list.append(...apps.map((n) => { const li = make('li'); const r = results[n.id]; const off = BY_ITSELF.includes(n.type) && linked && Object.keys(linked).length && !linked[n.type]; const state = r?.url || r?.queued ? (r.due ? 'naka-schedule' : 'na-post na') : off ? 'hindi pa nakakonekta' : n.type === 'tiktok' ? 'paalala lang' : 'handa'; li.className = off ? 'off' : r?.url || r?.queued ? 'set' : ''; li.append(icon(n.type), make('span', TYPES[n.type].name), make('small', state)); return li; })); out.push(list); } else out.push(make('p', 'Wala pang nakakabit na app. Pumili sa ibaba.'));
  if (waitingApps(node).length && !stop) { const go = Object.assign(make('button', due ? 'OK, i-schedule na' : 'OK, i-post na', 'primary'), { type: 'button' }); go.addEventListener('click', () => approve(node)); out.push(go); }
  const left = ['youtube', 'facebook', 'instagram', 'tiktok'].filter((id) => !apps.some((n) => n.type === id)); if (left.length) { const row = make('div', '', 'sched-add'); row.append(...left.map((id) => { const b = Object.assign(make('button', `+ ${TYPES[id].name}`), { type: 'button', disabled: Boolean(stop) }); b.addEventListener('click', () => { if (!free()) return; remember(); const made = attachApp(node, id); changed(); tidy(); status(`Nakakabit na ang ${TYPES[id].name} sa Scheduler.`); arrived.add(made.id); }); return b; })); out.push(row); }
  return out;
}
// An app behind the Scheduler: one that lies loose on the board, or a new one.
function attachApp(gate, type) { const asleep = childrenOf(wired(graph), gate.id).find((n) => n.type === type && n.off); if (asleep) { delete asleep.off; return asleep; } let made = graph.nodes.find((n) => n.type === type && !parentOf(graph, n.id)); if (!made) { let i = 1; while (nodeOf(graph, `n${i}`)) i++; made = newNode(`n${i}`, type, gate.x, gate.y + 420); applyMine(made); graph.nodes.push(made); } connect(graph, gate.id, made.id); return made; }
// Real people: where the films come from, and who made them.
function peoplePart(node) {
  const out = [make('p', 'Libreng video ng totoong tao mula sa Pexels, hinanap ayon sa bawat eksena. Mga artista at modelo sila, hindi ang mismong tauhan, kaya puwedeng mag-iba ang mukha sa bawat eksena.')];
  const row = make('div', '', 'actions'); const key = Object.assign(make('button', pexelsKey() ? 'Alisin ang Pexels key' : 'Ilagay ang libreng Pexels key'), { type: 'button', disabled: Boolean(stop) });
  key.addEventListener('click', async () => { if (pexelsKey()) { if (confirm('Alisin ang Pexels key sa device na ito?')) dropPexelsKey(); } else if (await pexelsReady()) status('Handa na ang Pexels. Pindutin ang Simulan.'); render(); });
  row.append(key); out.push(row);
  const by = [...new Map((results[node.id]?.by || []).map((b) => [b.name, b])).values()];
  if (by.length) { const p = make('p', 'Mga video mula sa '); p.append(Object.assign(make('a', 'Pexels'), { href: 'https://www.pexels.com', target: '_blank', rel: 'noopener' }), ', kuha nina '); by.forEach((b, i) => p.append(i ? ', ' : '', Object.assign(make('a', b.name || 'Pexels'), { href: b.page, target: '_blank', rel: 'noopener' }))); out.push(p); }
  return out;
}
// A drama style on the pictures and on the edit go together.
function samePair(node) {
  const style = node.values.style; const other = node.type === 'toon' ? 'styleedit' : 'toon';
  if (!Object.hasOwn(DRAMAS, style)) return;
  const line = node.type === 'toon' ? graph.nodes.filter((n) => ancestors(graph, n.id).includes(node)) : ancestors(graph, node.id);
  const pair = line.find((n) => n.type === other && n.values.style !== style); if (!pair) return;
  pair.values.style = style; saveGraph(); status(`${DRAMAS[style].name} na rin ang ${TYPES[other].name}, para magkabagay.`);
}
// Pictures and videos for the scenes of an idea. One field for both: the cloud fills it too.
function ideaFiles(node) {
  const box = make('div', '', 'own-media');
  const chosen = files.get(node.id) || [];
  const set = (list) => { if (list.length) files.set(node.id, list); else files.delete(node.id); states.delete(node.id); keepFiles(); render(); };
  const input = Object.assign(make('input'), { type: 'file', accept: 'image/*,video/*', multiple: true, hidden: true });
  input.addEventListener('change', () => { if (!input.files.length) return; const { list, why } = addFiles(files.get(node.id) || [], input.files); set(list); if (why) status(why, true); });
  const pictures = chosen.filter(isPicture).length;
  const row = make('div', '', 'actions');
  row.append(...[['Mag-upload ng picture', 'image/*', pictures], ['Mag-upload ng video', 'video/*', chosen.length - pictures]].map(([name, accept, count]) => {
    const b = Object.assign(make('button', name), { type: 'button', disabled: Boolean(stop) || count >= MOST });
    b.append(make('small', `${count} ng ${MOST}`));
    b.addEventListener('click', () => { input.accept = accept; input.click(); });
    return b;
  }));
  box.append(row, input);
  if (chosen.length) {
    const list = make('ol', '', 'media-list');
    list.append(...chosen.map((file, i) => {
      const li = make('li'); const img = Object.assign(make('img'), { alt: file.name, title: file.name, draggable: false });
      thumbOf(file).then((src) => { img.src = src; }, (error) => { li.classList.add('bad'); li.title = error.message; });
      const drop = Object.assign(make('button', '×'), { type: 'button', disabled: Boolean(stop) }); drop.setAttribute('aria-label', `Alisin ang ${file.name}`);
      drop.addEventListener('click', () => set(chosen.filter((f) => f !== file)));
      li.append(img, make('b', isPicture(file) ? `${i + 1}` : `${i + 1} video`), drop); return li;
    }));
    box.append(list, make('p', 'Ito ang lalabas sa mga eksena, ayon sa ayos na ito. Boses ng narrator ang maririnig, hindi ang tunog ng video.'));
  } else box.append(make('p', 'Puwedeng wala. Kapag may upload, iyon ang lalabas sa mga eksena sa halip na iginuhit.'));
  return box;
}
// What was chosen stays after the page is closed, as long as it is not too much for the browser.
const keepFiles = () => { const all = [...files].filter(([, list]) => list.length); const size = all.flatMap(([, l]) => l).reduce((sum, f) => sum + f.size, 0); return (all.length && size < 250e6 ? store.write('nodeMedia', all) : store.erase('nodeMedia')).catch(() => {}); };
// The custom style starts with the last choices of the owner, and is remembered.
function ownStyle(node, name) {
  if (name === 'style' && node.values.style === 'custom') { const last = loadCustom(); for (const [n, , all] of CUSTOM) if (all.some(([id]) => id === last[n])) node.values[n] = last[n]; }
  if (node.values.style === 'custom') saveCustom(Object.fromEntries(CUSTOM.map(([n]) => [n, node.values[n]])));
}
// The upload that belongs to a node further on, and how it is used.
const mediaOf = (node) => { const idea = [node, ...ancestors(graph, node.id)].find((n) => ['idea', 'prompt'].includes(n.type)); return { list: (idea && files.get(idea.id)) || [], mix: idea?.values.use === 'mix' }; };
const isLong = (node) => Number(node.values.seconds) >= 180;
const cutsOf = (n) => Array.from({ length: Math.ceil(n / PART) }, (_, i) => Math.min(PART, n - i * PART));
const PART = 12; // scenes in one part of a long video, about three minutes
const longWords = (node) => { const n = Math.ceil(Number(node.values.seconds) / 180); return `${n > 1 ? `Ginagawa ito nang ${n} bahagi na tig-3 minuto, tapos pinagdudugtong. ` : ''}Tantiya ang haba. Iwanang bukas ang page habang gumagawa${n > 1 ? '. Naka-save ang bawat natapos na bahagi, kaya kapag naputol, pindutin lang ulit ang Simulan' : ''}.${n >= 10 ? ` Mga ${n} request sa libreng boses ang kailangan, kaya puwedeng umabot ng higit sa isang araw, at mga ${(n * 0.055).toFixed(1)} GB ang bakanteng space.` : ''}`; };
const arrived = new Set(); // nodes that were added just now
const finished = new Set(); // nodes that got ready just now
// What goes along the wires, in words.
const GOODS = { idea: 'Ideya', scenes: 'Mga eksena', clips: 'Mga clip', edit: 'Video', video: 'Tapos na video', end: 'Resulta' };
const tileOf = (type) => { const face = make('span', '', 'face'); face.append(sceneOf(newNode('n0', type, 0, 0), false)); return face; }; // in the list to choose from
const STATE = { now: 'Gumagawa', done: 'Tapos', bad: 'May problema', skip: 'Nilaktawan' };
const stateName = (node) => isOff(graph, node) ? 'Nakapatay' : STATE[states.get(node.id)?.kind] || (!isReady(graph, node) ? 'Hindi pa nakakabit' : results[node.id] ? 'May resulta' : 'Handa');
// What was chosen in a node, in a few words: first what the owner wrote, then what differs from the usual, then the first choices.
function summaryOf(node) {
  if (node.type === 'narrator') { const v = node.values; const name = v.who === 'eleven' ? pickedOf(v.eleven)?.name || 'ElevenLabs' : NARRATOR_CHOICES.find(([id]) => id === v.who)?.[1].split(/\s*[,(]/)[0] || v.who; return [name, v.who === 'eleven' ? '' : v.mood === 'own' ? 'sarili niyang paraan' : (TTS_MOODS.find(([id]) => id === v.mood)?.[1].split(',')[0] || ''), v.pace === 'set' ? `${v.speed}% ang bilis` : ''].filter(Boolean).join(', '); }
  if (node.type === 'files') { const chosen = files.get(node.id) || []; return chosen.length ? `${chosen.length} file: ${chosen.map((f) => f.name).join(', ')}` : ''; }
  const words = []; const other = []; const usual = []; const brief = (t) => String(t).split(/\s*[,(:]/)[0].trim();
  for (const [name, , kind, first = ''] of TYPES[node.type].fields) {
    const value = node.values[name]; if (kind === 'text') { if (String(value || '').trim()) words.push(String(value).trim().replace(/\s+/g, ' ').slice(0, 70)); continue; }
    if (kind?.max) { if (String(value) !== String(first)) other.push(`${value}${kind.unit || ''}`); continue; } if (!Array.isArray(kind)) continue;
    const text = brief(kind.find(([v]) => v === value)?.[1] || ''); if (text) (value === first ? usual : other).push(text);
  }
  const files_ = (files.get(node.id) || []).length; return [...words.slice(0, 1), ...(files_ ? [`${files_} upload`] : []), ...[...other, ...usual].slice(0, words.length ? 2 : 3)].join(', ') || TYPES[node.type].about;
}
let order = []; let lacks = new Map(); // the nodes in the order of the work, and what is still missing in one of them
function lookOverAll() { const all = wired(graph); order = [...graph.nodes].sort((a, b) => ancestors(all, a.id).length - ancestors(all, b.id).length || (graph.wide ? a.y - b.y : a.x - b.x)); lacks = new Map(problems(graph).filter((p) => p.id).map((p) => [p.id, p.text])); }
const workOf = (node) => states.get(node.id)?.say || results[node.id]?.note || '';
// The result as a small picture on the card; the whole of it is in the panel.
function glimpse(node) {
  const r = results[node.id]; if (!r || states.get(node.id)?.kind === 'now') return []; const film = r.video || r.preview || r.clips?.[0]?.video;
  const from = r.picture || film; return from instanceof Blob ? [posterOf(from)] : [];
}
function pickFiles(node, main = false) {
  const chosen = files.get(node.id) || []; const input = Object.assign(make('input'), { type: 'file', accept: 'video/*,image/*', multiple: true, hidden: true });
  const pick = Object.assign(make('button', chosen.length ? 'Palitan ang video' : 'Pumili ng video o litrato', main && !chosen.length ? 'primary' : ''), { type: 'button', disabled: Boolean(stop) });
  pick.addEventListener('click', () => input.click());
  input.addEventListener('change', () => { if (input.files.length) { files.set(node.id, [...input.files]); states.delete(node.id); keepFiles(); lookFirst(node); render(); goOn(); } }); return [pick, input];
}
// What came out of a node and how long it took, in one line as in a terminal.
function dataLine(node) { if (states.get(node.id)?.kind !== 'done') return null; const text = [metaOf(results[node.id]), spentOn.get(node.id) >= 1 && clockOf(spentOn.get(node.id))].filter(Boolean); if (!text.length) return null; const p = make('p', '', 'data-line'); p.append(...text.map((t) => make('span', t))); return p; }
// A node on the board: small, so that the whole video can be seen at a glance. Its settings are in the panel.
function cardFor(node) {
  const type = TYPES[node.type]; const state = states.get(node.id)?.kind || '';
  const card = make('section', '', `node card ${kindOf(node)} ${state}${isOff(graph, node) ? ' resting' : isReady(graph, node) || graph.only ? '' : ' loose'}${picked === node.id ? ' picked' : ''}`);
  card.dataset.id = node.id;
  Object.assign(card.style, { left: `${node.x}px`, top: `${node.y}px` });
  if (arrived.delete(node.id)) card.classList.add('new');
  if (finished.delete(node.id)) card.classList.add('fresh');
  const header = make('header'); const face = make('span', '', 'face'); face.append(sceneOf(node), make('b', String(order.indexOf(node) + 1), 'turn'), make('span', '', 'tick'));
  const title = make('div', '', 'title'); const name = Object.assign(make('button', type.name, 'open'), { type: 'button' }); name.setAttribute('aria-label', `Buksan ang ${type.name}`); name.setAttribute('aria-expanded', String(picked === node.id));
  name.addEventListener('click', (e) => { if (!e.detail) openNode(node.id, true); }); // by keyboard; a finger is followed below
  const h = make('h2'); h.append(name); const lack = !state && (lacks.get(node.id) || (node.type === 'files' && !files.get(node.id)?.length ? 'Wala pang video' : ''));
  const brief = make('p', lack || summaryOf(node), lack ? 'brief lack' : 'brief'); title.append(h, make('small', stateName(node)), ...(brief.textContent ? [brief] : []), Object.assign(make('span', type.name, 'far-name'), { ariaHidden: 'true' })); header.append(face, title);
  const say = make('p', workOf(node), 'line state'); say.hidden = !say.textContent;
  const meter = make('div', '', 'meter'); meter.append(make('i')); const data = dataLine(node); card.append(header, meter, say, ...(data ? [data] : []), ...glimpse(node));
  if (node.type === 'files') card.append(...pickFiles(node, true));
  else if (['idea', 'prompt'].includes(node.type) && sessionStorage.getItem('editor-cloud')) card.append(ideaFiles(node).querySelector('input')); // the worker of the cloud brings the files here
  card.addEventListener('pointerdown', (e) => { if (!e.target.closest('.port') && !e.target.closest('button:not(.open),input')) holdCard(e, node, card); });
  if (type.takes) {
    const port = Object.assign(make('button', '', 'port in'), { type: 'button' });
    const from = parentOf(graph, node.id);
    if (from) port.classList.add(kindOf(from));
    if (from) port.style.setProperty('--dot', 'var(--kind)');
    if (held && (!refusal(graph, held, node.id) || meansFinish(held, node.id))) port.classList.add('able');
    port.setAttribute('aria-label', `Papasok sa ${type.name}`);
    port.addEventListener('click', () => (held ? join(held, node.id) : status('Pindutin muna ang bilog na labasan ng naunang node.')));
    card.append(port);
  }
  if (type.out) {
    const port = Object.assign(make('button', '', `port out${held === node.id ? ' held' : ''}`), { type: 'button' });
    port.style.setProperty('--dot', 'var(--kind)');
    port.setAttribute('aria-label', `Palabas ng ${type.name}`);
    port.setAttribute('aria-pressed', String(held === node.id));
    port.addEventListener('pointerdown', (e) => pullWire(e, node));
    port.addEventListener('click', () => { if (pulled) { pulled = false; return; } if (free()) hold(held === node.id ? '' : node.id); });
    card.append(port);
  }
  dressCard(card, node.id, state === 'now' && !document.hidden);
  return card;
}

/* ---------- the panel: the settings and the result of one node ---------- */

let picked = ''; // the node in the panel
function openNode(id, focus = false) { const other = picked !== id; picked = id; render(); if (other) $('inspector').querySelector('.inside').scrollTop = 0; if (focus) $('inspector').querySelector('.inside :is(select,textarea,input:not([hidden]),button)')?.focus({ preventScroll: true }); showBeside(id); }
function closeNode(back = false) { const was = picked; if (!was) return; $('inspector').classList.remove('high'); picked = ''; render(); if (back) cardOf(was)?.querySelector('.open').focus({ preventScroll: true }); }
// The card stays in sight beside or above the panel.
function showBeside(id) {
  const card = cardOf(id); if (!card) return; const [c, b, p] = [card.getBoundingClientRect(), $('space').getBoundingClientRect(), $('inspector').getBoundingClientRect()]; const low = p.top > b.top + 40 && p.width >= b.width - 40 ? p.top - 46 : b.bottom;
  const dx = c.left < b.left + 24 ? b.left + 40 - c.left : c.right > b.right - 24 ? b.right - 40 - c.right : 0; const dy = c.top < b.top + 64 ? b.top + 84 - c.top : c.bottom > low - 16 ? Math.max(b.top + 84 - c.top, low - 30 - c.bottom) : 0; if (dx || dy) { eye.x += dx; eye.y += dy; $('world').classList.add('glides'); setTimeout(() => $('world').classList.remove('glides'), 320); look(); }
}
function drawPanel() {
  const panel = $('inspector'); const node = picked && nodeOf(graph, picked); if (!node) picked = ''; document.body.classList.toggle('with-panel', Boolean(node)); panel.hidden = !node; if (!node) { panel.replaceChildren(); return; }
  const before = panel.dataset.id === node.id ? panel.querySelector('.inside')?.scrollTop || 0 : 0; const field = panel.dataset.id === node.id && panel.contains(document.activeElement) ? document.activeElement.dataset.field || '' : ''; const caret = field && document.activeElement.selectionStart;
  panel.dataset.id = node.id; panel.replaceChildren(...panelFor(node)); panel.querySelector('.inside').scrollTop = before; if (field) { const f = panel.querySelector(`[data-field="${field}"]`); f?.focus({ preventScroll: true }); if (typeof caret === 'number' && f?.matches('textarea')) f.setSelectionRange(caret, caret); }
}
function panelFor(node) {
  const type = TYPES[node.type]; const sheet = make('section', '', `node sheet ${kindOf(node)} ${states.get(node.id)?.kind || ''}`); const at = order.indexOf(node);
  const header = make('header'); const title = make('div', '', 'title'); title.append(make('h2', type.name), make('small', `Hakbang ${at + 1} ng ${order.length}. ${stateName(node)}`));
  const step = (text, name, to) => { const b = Object.assign(make('button', to ? TYPES[to.type].name : '', `go-${text}`), { type: 'button', disabled: !to }); b.setAttribute('aria-label', name); b.addEventListener('click', () => { openNode(to.id); panelButton(`go-${text}`)?.focus({ preventScroll: true }); }); return b; }; const close = Object.assign(make('button', '×', 'panel-shut'), { type: 'button' }); close.setAttribute('aria-label', 'Isara ang settings'); close.addEventListener('click', () => closeNode(true));
  const face = make('span', '', 'face'); face.append(sceneOf(node, false)); header.append(face, title, close); const steps = make('div', '', 'steps'); steps.append(step('back', 'Naunang node', order[at - 1]), step('next', 'Kasunod na node', order[at + 1]));
  const inside = make('div', '', 'inside');
  const io = make('div', '', 'io');
  const side = (way, kind, text) => { const el = make('span', '', `${way} ${kind}`); el.append(make('b', way === 'in' ? 'IN' : 'OUT'), ` ${text}`); return el; };
  io.append(type.takes && !(type.may && !parentOf(graph, node.id)) ? side('in', type.takes.at(-1), GOODS[type.takes.at(-1)]) : side('in', 'none', 'Simula'), side('out', type.out || 'end', type.out ? GOODS[type.out] : GOODS.end));
  inside.append(make('p', type.about));
  const late = []; // comes under the fields
  if (node.type === 'files') { const chosen = files.get(node.id) || []; if (chosen.length) inside.append(make('p', chosen.map((f) => f.name).join(', '), 'line')); inside.append(...pickFiles(node)); }
  if (['idea', 'prompt'].includes(node.type)) late.push(ideaFiles(node));
  if (node.type === 'prompt') late.unshift(...promptPart(node)); if (node.type === 'hook3') late.push(...hookWords(node));
  if (node.type === 'script' && isLong(node)) late.push(make('p', longWords(node), 'long-note'));
  if (node.type === 'toon' && node.values.show === 'flow') late.push(make('p', 'Pindutin ang Simulan. Pagkatapos ng script at boses, lalabas ang utos ng bawat clip para i-paste sa Google Flow. Ilagay dito ang mga clip, at itutuloy ng mga node ang edit. Kailangan ang sarili mong Google account at nakabukas ang page.'));
  else if (node.type === 'toon' && node.values.show === 'tao') late.push(...peoplePart(node));
  else if (node.type === 'toon' && (node.values.show || Object.hasOwn(DRAMAS, node.values.style))) late.push(...photoPart(node));
  if (node.type === 'myvoice') inside.append(voicePart({ how: node.values.how, tagalog: isTagalog(node), busy: Boolean(stop), ready: passwordReady, again: () => { if (stop) return; if (loadVoice() && states.get(node.id)?.kind === 'bad') states.delete(node.id); render(); } }));
  if (node.type === 'export' && !graph.nodes.some((n) => n.type === 'finish' && ancestors(graph, n.id).includes(node)) && isReady(graph, node)) {
    const more = Object.assign(make('button', 'Idagdag ang auto edit ng Live editor'), { type: 'button', disabled: Boolean(stop) });
    more.addEventListener('click', () => { if (!free()) return; remember(); tieNodes(true); changed(); tidy(); goTo(graph.nodes.find((n) => n.type === 'finish')?.id); status('Nakakabit na: Export, Live editor, Fix my flop, Manager check. Doon lang kusang magpo-post.'); });
    late.push(more);
  }
  if (node.type === 'live' && watching) {
    const watch = Object.assign(make('button', 'Panoorin sila', 'primary'), { type: 'button' });
    watch.addEventListener('click', () => watchLive(true));
    inside.append(watch);
  }
  if (node.type === 'toon' && !node.values.show) { inside.append(sample(node)); { const b = Object.assign(make('button', 'Ihambing ang mga style', 'board-open'), { type: 'button', disabled: Boolean(stop) }); b.addEventListener('click', () => compareStyles(node)); inside.append(b); } if (boardable(node)) { const b = Object.assign(make('button', 'Storyboard: tingnan lahat ng eksena', 'board-open'), { type: 'button', disabled: Boolean(stop) }); b.addEventListener('click', () => storyboard(node)); inside.append(b); } }
  const poster = type.posts && gatesOf(graph, node.id).length > 0; if (node.type === 'schedule') late.push(...schedulePart(node));
  if (poster) inside.append(...autoPart(node));
  for (const [name, label, kind] of type.fields) {
    if (poster && name === 'when') continue;
    if (node.type === 'styleedit' && node.values.style !== 'custom' && CUSTOM.some(([n]) => n === name)) continue;
    if (node.type === 'toon' && node.values.show && (name === 'style' ? !Object.hasOwn(DRAMAS, node.values.style) : false)) continue;
    if (kind === 'cast') { inside.append(castField(node)); continue; }
    if (kind === 'tauhan') { if (!node.values.show) inside.append(heroField(node, name)); continue; }
    if (node.type === 'toon' && name === 'who' && node.values.mine && !node.values.show) continue;
    if (kind === 'eleven') { if (node.values.who === 'eleven') inside.append(elevenField(node)); continue; }
    if (node.type === 'narrator' && ((['speed', 'hard'].includes(name) && node.values.pace !== 'set') || (name === 'mood' && node.values.who === 'eleven'))) continue;
    if (['idea', 'prompt'].includes(node.type) && name === 'use' && !files.get(node.id)?.length) continue;
    if (kind === 'image') { inside.append(logoField(node, name, label)); continue; }
    if (kind === 'days') { inside.append(daysField(node)); continue; }
    if (kind === 'sounds') { inside.append(soundPicker({ value: node.values[name], busy: Boolean(stop), change: (v) => { remember(); node.values[name] = v; states.delete(node.id); saveGraph(); } })); continue; }
    if (kind === 'flow') { inside.append(...flowField(node, name, label)); continue; }
    const field = make(kind === 'text' ? 'textarea' : kind.max ? 'input' : 'select');
    if (kind.max) Object.assign(field, { type: 'range', min: kind.min, max: kind.max, step: kind.step }); else if (kind === 'text') field.maxLength = name === 'name' ? 40 : name === 'caption' ? 2000 : name === 'niche' ? 200 : 500; else field.append(...kind.map(([value, text]) => new Option(text, value)));
    field.value = node.values[name];
    field.disabled = Boolean(stop);
    field.dataset.field = name;
    field.addEventListener('focus', () => { field.before_ = JSON.stringify(graph); });
    field.addEventListener('input', () => { node.values[name] = field.value; if (node.type === 'styleedit') ownStyle(node, name); saveGraph(); });
    field.addEventListener('change', () => { if (field.before_) { past.push(field.before_); field.before_ = JSON.stringify(graph); $('undo').disabled = false; } if (node.type === 'narrator' && ['who', 'pace'].includes(name)) { states.delete(node.id); render(); return; } if (node.type === 'toon') inside.querySelector('.sample')?.replaceWith(sample(node)); if (node.type === 'toon' && name === 'props' && field.value.trim()) loadArt().then(() => { const odd = field.value.split(/[,\n]+/).map((t) => t.trim()).filter((t) => t && !thingOf(t)); if (odd.length) status(`Wala pang larawan para sa ${odd.join(', ')}. Isasama pa rin ito sa AI larawan, pero hindi sa iginuhit at 3D.`); }, () => {}); if (node.type === 'myvoice' || (['styleedit', 'toon'].includes(node.type) && ['style', 'show'].includes(name))) { samePair(node); render(); } if ((node.type === 'script' && name === 'seconds') || node.type === 'schedule') render(); });
    const box = make('label', label);
    if (kind.max) {
      const now = make('output', `${field.value}${kind.unit}`);
      field.addEventListener('input', () => { now.textContent = `${field.value}${kind.unit}`; });
      box.classList.add('slide');
      box.append(now);
    }
    if (node.type === 'toon' && name === 'style' && !node.values.show) inside.append(stylePictures(field));
    box.append(field);
    inside.append(box); if (node.type === 'prompt' && name === 'topic') inside.append(...videoStyle(node));
  }
  inside.append(...late);
  if (node.type === 'speech') inside.append(...speechKeys(node));
  if (['tts', 'dub', 'narrator'].includes(node.type)) inside.append(...ttsKeys(node));
  const say = make('p', workOf(node), 'line state'); say.hidden = !say.textContent; const lack = lacks.get(node.id); if (lack && !states.get(node.id)) inside.prepend(make('p', lack, 'lack-note'));
  const shown = outcome(node); if (!say.hidden || shown.length) { const box = make('div', '', 'found'); box.append(make('h3', states.get(node.id)?.kind === 'bad' ? 'Ang problema' : 'Resulta'), say, ...shown); inside.prepend(box); } else inside.append(say);
  const remove = Object.assign(make('button', 'Alisin ang node', 'remove'), { type: 'button', disabled: Boolean(stop) }); remove.setAttribute('aria-label', `Alisin ang ${type.name}`);
  remove.addEventListener('click', () => { if (!free()) return; remember(); const near = order[at - 1] || order[at + 1]; removeNode(graph, node.id); files.delete(node.id); keepFiles(); picked = isWide() ? near?.id || '' : ''; changed(); status(`Inalis ang ${type.name}. Puwede itong i-undo.`); }); inside.append(remove);
  const grow = Object.assign(make('button', '', 'grow'), { type: 'button' }); const says = () => { const big = $('inspector').classList.contains('high'); grow.setAttribute('aria-label', big ? 'Liitan ang settings' : 'Palakihin ang settings'); grow.setAttribute('aria-expanded', String(big)); }; says();
  grow.addEventListener('pointerdown', (e) => { const y = e.clientY; let moved = false; follow(e, (now) => { const d = now.clientY - y; if (Math.abs(d) < 24 || moved) return; moved = true; if (d > 0 && !$('inspector').classList.contains('high')) closeNode(); else { $('inspector').classList.toggle('high', d < 0); says(); } }, () => { if (moved) { grow.dataset.dragged = '1'; setTimeout(() => { delete grow.dataset.dragged; }, 50); } }); }); // pulled up or down by a finger
  grow.addEventListener('click', () => { if (grow.dataset.dragged) return; $('inspector').classList.toggle('high'); says(); });
  // Settings, or what really goes in and out.
  const tabs = make('div', '', 'sheet-tabs'); tabs.setAttribute('role', 'group'); tabs.setAttribute('aria-label', 'Ano ang ipapakita'); for (const [name, data] of [['Settings', false], ['Data', true]]) { const b = Object.assign(make('button', name), { type: 'button' }); b.dataset.tab = data ? 'data' : 'settings'; b.setAttribute('aria-pressed', String(dataOpen === data)); b.addEventListener('click', () => { if (dataOpen === data) return; dataOpen = data; drawPanel(); $('inspector').querySelector(`[data-tab=${data ? 'data' : 'settings'}]`)?.focus({ preventScroll: true }); }); tabs.append(b); }
  if (dataOpen) inside.replaceChildren(dataFor(node));
  sheet.append(grow, header, io, tabs, ...(dataOpen ? [] : actsFor(node)), inside, steps); return [sheet];
}
let dataOpen = false;
const givenBy = (node) => (['files', 'idea', 'prompt'].includes(node.type) ? [...filesOf(files.get(node.id)), ...(node.values.topic ? [{ key: 'Paksa', text: node.values.topic, own: true }] : []), ...rowsOf(results[node.id])] : rowsOf(results[node.id]));
function dataFor(node) {
  const before = graph.wires.filter((w) => w.to === node.id).map((w) => nodeOf(graph, w.from)).filter(Boolean); const usual = times.of([node.type]); const took = spentOn.get(node.id); const state = states.get(node.id);
  const facts = [{ key: 'Lagay', text: stateName(node) }, ...(workOf(node) ? [{ key: 'Sabi', text: workOf(node) }] : []), ...(took ? [{ key: 'Huling takbo', text: clockOf(took) }] : []), ...(usual ? [{ key: 'Karaniwan', text: clockOf(usual) }] : [])];
  // The steps of an edit change one project and keep nothing of their own: then what they began with is shown, and who changed it.
  const from = (n) => { let at = n; const by = []; for (let k = 0; k < 40 && at; k++) { const rows = givenBy(at); if (rows.length) return { name: TYPES[at.type].name, rows: by.length ? [...rows, { key: 'Binago ng', text: by.reverse().map((t) => TYPES[t].name).join(', ') }] : rows }; by.push(at.type); at = parentOf(graph, at.id); } return { name: TYPES[n.type].name, rows: [] }; };
  return dataPart({ before: before.map(from), after: givenBy(node), facts: state || usual || took || results[node.id] ? facts : [], starts: !TYPES[node.type].takes || (TYPES[node.type].may && !before.length), ends: !TYPES[node.type].out, done: state?.kind === 'done' && TYPES[node.type].out === 'edit' });
}
const spentOn = new Map(); // how long each node worked in the last run
/* ---------- what can be done with one node ---------- */

// Only this node and what it needs: to see it before the whole video is made. What was made before it is used again.
const TRIED = new Set(['export', 'thumb', 'post', 'seo', 'tags', 'describe', 'hooks', 'chapters', 'firstcomment', 'repurpose', 'subtitle', 'ads']);
const shows = (node) => TYPES[node.type].out === 'edit' && node.type !== 'live'; let shownBefore = null; // the preview of the time before, to compare
const canTry = (node) => isReady(graph, node) && !['idea', 'files', 'calendar'].includes(node.type) && (['idea', 'scenes', 'clips'].includes(TYPES[node.type].out) || shows(node) || TRIED.has(node.type));
async function tryNode(node) {
  if (!free()) return; const was = results[node.id]; shownBefore = was?.preview || null; delete results[node.id]; graph.only = [node.id, ...ancestors(graph, node.id).map((n) => n.id)];
  try { await start(true); } finally { delete graph.only; if (was?.preview && !results[node.id]?.preview) results[node.id] = was; shownBefore = null; saveGraph(); saveResults(); render(); } // stopped halfway: the last one stays
}
// It stays on the board with its settings, but the work goes past it.
function switchNode(node) {
  if (!free()) return; remember(); const name = TYPES[node.type].name;
  if (node.off) delete node.off; else node.off = true;
  if (node.off && !isOff(graph, node)) { delete node.off; past.pop(); render(); return status(`Hindi puwedeng patayin ang ${name}: kailangan ito ng kasunod na node.`, true); }
  states.clear(); changed(); return status(node.off ? `Nakapatay muna ang ${name}. Lalaktawan ito sa Simulan.` : `Bukas na ulit ang ${name}.`);
}
function putBetween(type, from, to) {
  remember(); const id = newId(); insert(graph, applyMine(newNode(id, type, from.x, from.y)), from, to); arrived.add(id); states.clear(); changed(); tidy(); goTo(id); openNode(id); status(`Isiningit ang ${TYPES[type].name} pagkatapos ng ${TYPES[from.type].name}. Puwede itong i-undo.`);
}
function addAfter(node) { if (!free()) return; const to = childrenOf(wired(graph), node.id); if (to.length) openAdd(null, { from: node, to }); else { held = node.id; openAdd(); } }
function actsFor(node) {
  const acts = make('div', '', 'acts'); const add = (name, sign, act, about) => { const b = Object.assign(make('button', name, `act-${sign}`), { type: 'button', disabled: Boolean(stop), title: about }); b.addEventListener('click', act); acts.append(b); };
  if (canTry(node)) add(results[node.id] ? 'Ulitin ito' : 'Subukan ito', 'try', () => tryNode(node), 'Ito lang at ang mga nauna rito ang tatakbo');
  const to = childrenOf(wired(graph), node.id); if (TYPES[node.type].out && (!to.length || between(graph, node, to).length)) add('Magsingit', 'add', () => addAfter(node), 'Maglagay ng node pagkatapos nito');
  if (canRest(node.type)) add(node.off ? 'Buksan ulit' : 'Patayin muna', 'rest', () => switchNode(node), 'Lalaktawan ito, pero hindi mawawala');
  return acts.children.length ? [acts] : [];
}
const panelButton = (name) => { const b = $('inspector').querySelector(`.${name}`); return b?.disabled ? $('inspector').querySelector('.panel-shut') : b; };
// A press on a card: let go at once, it opens; with a mouse it is moved; with a finger the board moves, unless the finger waits a moment first.
function holdCard(e, node, card) {
  if (e.button) return; const from = { x: e.clientX, y: e.clientY }; const finger = e.pointerType === 'touch'; let far = false; let mine = !finger; let wait = 0;
  if (finger) wait = setTimeout(() => { if (far || stop || fingers.size > 1) return; mine = true; fingers.delete(e.pointerId); $('space').classList.remove('panning'); card.classList.add('lifted'); navigator.vibrate?.(12); dragNode({ ...pointerOf(e), clientX: from.x, clientY: from.y }, node, card); }, 340); else dragNode(e, node, card);
  follow(e, (now) => { if (Math.hypot(now.clientX - from.x, now.clientY - from.y) > 7) { far = true; if (!mine) clearTimeout(wait); } }, (last) => { clearTimeout(wait); card.classList.remove('lifted'); if (!far && last.type === 'pointerup' && !(finger && mine)) { if (held && held !== node.id) join(held, node.id); else openNode(node.id); } });
}
const pointerOf = (e) => ({ pointerId: e.pointerId, button: 0, stopPropagation() {}, preventDefault() {} });
// The drawn styles as pictures to press; all of them side by side in styles.webp. The list below keeps the AI pictures too.
const PICTURED = [['komiks', 'Komiks'], ['cine', 'Cine'], ['craft', 'Craft'], ['stick', 'Stickman'], ['block', 'Cinematic'], ['roblox', 'Roblox'], ['bloke', '3D bloke'], ['piksel', '3D piksel'], ['', 'Flat 2D']];
function stylePictures(field) {
  const group = make('div', '', 'styles'); group.setAttribute('role', 'group'); group.setAttribute('aria-label', 'Pumili ng style');
  group.append(...PICTURED.map(([id, name], i) => {
    const b = Object.assign(make('button'), { type: 'button', disabled: field.disabled }); b.setAttribute('aria-pressed', String(field.value === id)); const picture = make('i'); picture.style.backgroundPositionX = `${(i / (PICTURED.length - 1)) * 100}%`; b.append(picture, make('span', name));
    b.addEventListener('click', () => { if (field.value === id) return; field.before_ = JSON.stringify(graph); field.value = id; field.dispatchEvent(new Event('input')); field.dispatchEvent(new Event('change')); }); return b;
  })); return group;
}
// The 3s hook: other words to choose from, and the first three seconds of the finished video as a viewer sees them.
const hookIdeas = new Map();
function hookWords(node) {
  const before = ancestors(graph, node.id); const script = before.find((n) => n.type === 'script'); const told = script && (results[script.id]?.whole || results[script.id])?.scenes; const out = []; const box = make('div', '', 'hook-words'); const list = hookIdeas.get(node.id) || [];
  if (told?.length) {
    const ask = Object.assign(make('button', list.length ? 'Mag-isip pa ng iba' : 'Mag-isip ng 4 na salita ang AI'), { type: 'button', disabled: Boolean(stop) }); ask.addEventListener('click', async () => { if (!free()) return; ask.disabled = true; ask.textContent = 'Iniisip ng AI ang hook…'; try { const got = await askApi('post', { kind: 'cover', to: script.values.to === 'en' ? 'en' : 'tl', about: told.map((s) => s.say).join(' ').slice(0, 5000) }, new AbortController().signal); hookIdeas.set(node.id, [...new Set([...(got.hooks || []), got.text].filter((w) => shortHook(w)))].slice(0, 4)); if (!hookIdeas.get(node.id).length) status('Walang naisip ang AI ngayon. Subukan ulit.', true); } catch (error) { status(error.message, true); } render(); }); box.append(ask);
    if (list.length) { const row = make('div', '', 'hook-chips'); row.setAttribute('role', 'group'); row.setAttribute('aria-label', 'Salita ng hook'); row.append(...list.map((w) => { const b = Object.assign(make('button', w), { type: 'button', disabled: Boolean(stop) }); b.translate = false; b.setAttribute('aria-pressed', String(node.values.words === w)); b.addEventListener('click', () => { if (!free()) return; remember(); node.values.words = w; states.delete(node.id); changed(); status('Napili ang salita ng hook. Pindutin ang Simulan.'); }); return b; })); box.append(row); }
  } else box.append(make('p', 'Kapag may script na, puwedeng mag-isip ang AI ng 4 na salita rito.'));
  const film = graph.nodes.find((n) => n.type === 'export' && ancestors(graph, n.id).includes(node) && results[n.id]?.video); if (film) {
    const see = Object.assign(make('button', 'Panoorin ang unang 3 segundo'), { type: 'button' }); see.addEventListener('click', () => { const old = box.querySelector('video'); if (old) { old.pause(); old.currentTime = 0; old.play().catch(() => {}); return; } const v = Object.assign(make('video'), { src: URL.createObjectURL(results[film.id].video), playsInline: true, controls: false }); urls.push(v.src); v.setAttribute('aria-label', 'Ang unang 3 segundo'); v.addEventListener('timeupdate', () => { if (v.currentTime > 3.3) v.pause(); }); box.append(v); v.play().catch(() => {}); }); box.append(see);
  } out.push(box); return out;
}
// The style of the video, to be chosen where the prompt is made. Nothing is kept here: it is the style of the Animation node further on, so the two can never differ.
const MAIN_STYLES = [['piksel', '3D pixel'], ['block', 'Cinematic block'], ['craft', 'Cinematic craft'], ['roblox', 'Roblox']];
function videoStyle(node) {
  const toons = graph.nodes.filter((n) => n.type === 'toon' && ancestors(graph, n.id).includes(node)); if (!toons.length) return [];
  const { show, style } = toons[0].values; const now = show ? '' : style; const box = make('div', '', 'video-style'); const group = make('div', '', 'styles'); group.setAttribute('role', 'group'); group.setAttribute('aria-label', 'Style ng video');
  group.append(...MAIN_STYLES.map(([id, name]) => {
    const b = Object.assign(make('button'), { type: 'button', disabled: Boolean(stop) }); b.dataset.style = id; b.setAttribute('aria-pressed', String(now === id)); const picture = make('i'); picture.style.backgroundPositionX = `${(PICTURED.findIndex(([s]) => s === id) / (PICTURED.length - 1)) * 100}%`; b.append(picture, make('span', name));
    b.addEventListener('click', () => { if (now === id) return; if (!free()) return; remember(); for (const n of toons) { n.values.style = id; n.values.show = ''; states.delete(n.id); } const at = $('inspector').querySelector('.inside')?.scrollTop || 0; changed(); const inside = $('inspector').querySelector('.inside'); if (inside) inside.scrollTop = at; $('inspector').querySelector(`.video-style [data-style=${id}]`)?.focus({ preventScroll: true }); status(`${name} na ang style ng video. Pindutin ang Simulan.`); }); return b;
  }));
  const more = Object.assign(make('button', 'Iba pang style'), { type: 'button' }); more.addEventListener('click', () => openNode(toons[0].id)); box.append(make('span', 'Style ng video'), group);
  if (!MAIN_STYLES.some(([id]) => id === now)) { const [, , shows] = TYPES.toon.fields.find(([n]) => n === 'show'); const [, , looks] = TYPES.toon.fields.find(([n]) => n === 'style'); const p = make('p', 'Gamit ngayon: '); p.append(make('b', (show ? shows : looks).find(([id]) => id === (show || style))?.[1] || '')); box.append(p); }
  box.append(more); if (!graph.nodes.some((n) => n.type === 'hook3')) { const hook = Object.assign(make('button', 'Magdagdag ng 3s hook'), { type: 'button', disabled: Boolean(stop) }); hook.addEventListener('click', () => { if (free()) addNode('hook3'); }); box.append(hook); } return [box];
}
// What the chosen style looks like. Every picture is drawn once.
// Three moments as they will really look: from the script when there is one, otherwise three everyday ones. Made when the node is seen, one after another, so that nothing stands still.
const samples = new Map(); let drawing = Promise.resolve();
const EVERYDAY = [{ say: 'Naglalakad siya.', draw: { place: 'village', time: 'day', who: 'woman', act: 'walk' } }, { say: 'Kumakain siya.', draw: { place: 'kitchen', time: 'day', who: 'man', act: 'eat' } }, { say: 'Kumakatok siya.', draw: { place: 'hallway', time: 'night', who: 'girl', act: 'knock' } }];
function plannedFor(node, all, i, own, story, dark) { // a scene as this node will draw it
  const { style, place, time, weather, props, engine: _, angle: turn } = node.values; const who = heroOf(node.values, own ? all : []); const things = props.split(/[,\n]+/).filter((t) => t.trim()).map(thingOf).filter(Boolean); const mine = all[i].draw?.own; const told = inStory(all, i);
  const scene = mine ? all[i] : { ...told, draw: { ...told.draw, ...(place && { place }), ...(time && { time }), ...(weather && { weather }), ...(things.length && { show: things }), ...((place || time) && { fixed: true }) } }; const plan = planScene(scene, i, all.length + (own ? 0 : 1), story, who, style); plan.angle = angleOf(turn, i, all.length); plan.engine = LIT.includes(style) && !node.values.show ? lookFor(choiceOf(node.values, dark), plan) : null; if (plan.then) plan.then.engine = plan.engine && lookFor(choiceOf(node.values, dark), plan.then); return plan;
}
const toldTo = (node) => { const script = ancestors(graph, node.id).find((n) => n.type === 'script'); return { script, told: (results[parentOf(graph, node.id)?.id]?.scenes || results[script?.id]?.scenes || []).filter((s) => s.say) }; };
const boardable = (node) => !node.values.show && node.values.style !== 'larawan' && !Object.hasOwn(DRAMAS, node.values.style) && toldTo(node).told.length > 0;
async function stillOf(node, list, i, own, story, dark, size, canvas, wanted = () => true) { // one scene, the whole person, so that the deed is seen
  await loadArt(); const plan = plannedFor(node, list, i, own, story, dark); const flat = !LIT.includes(node.values.style); const long = Math.max(2, secondsOf(list[i])); const t = Math.min(long * 0.45, 2.2); if (!flat) plan.then = null; plan.shots = new Proxy({}, { get: () => [{ view: 'full', kind: 'wide', n: 0, from: 0, to: long }], set: () => true });
  await readyScene(plan); await aheadToon(...size, t, long, plan); if (!wanted()) return plan; const x = canvas.getContext('2d'); x.clearRect(0, 0, ...size); drawToon(x, ...size, t, long, plan); for (const one of [flat && bendOf(plan.angle), flat && lightOver(node.values.light)]) if (one) one(x, ...size, t); return plan;
}
const boardSize = (node) => ({ '16:9': [400, 225], '1:1': [300, 300] }[node.values.shape] || [270, 480]);
function compareStyles(node) {
  if (stop || node.values.show) return null; const { script, told } = toldTo(node); const own = told.length > 0; const list = own ? told : EVERYDAY; const story = own ? told.map((s) => s.picture).join(' ') : 'halimbawa'; const dark = own && darkStory(told, script); const size = boardSize(node);
  return openStyles({ styles: PICTURED.map(([id, name]) => [id, name]), chosen: node.values.style, scenes: list.map((s) => s.say), size, picture: (id, i, canvas, wanted) => stillOf({ ...node, values: { ...node.values, style: id } }, list, i, own, story, dark, size, canvas, wanted), pick: (id) => { if (id === node.values.style) return; remember(); node.values.style = id; states.delete(node.id); changed(); status(`Napili ang ${PICTURED.find(([s]) => s === id)[1]}. Ito na ang style ng video.`); } });
}
function storyboard(node) {
  if (stop || !boardable(node)) return null; const { script, told } = toldTo(node); const story = told.map((s) => s.picture).join(' '); const dark = darkStory(told, script); const size = boardSize(node);
  return openBoard({ scenes: told, size, secondsOf,
    picture: (list, i, canvas) => stillOf(node, list, i, true, story, dark, size, canvas),
    film: async (list, i, tell, stopped) => { await loadArt(); setClear(720); setLens(null); const plan = plannedFor(node, list, i, true, story, dark); const long = Math.max(1.2, secondsOf(list[i])); if (list[i].audio) plan.spoken = list[i].voiceSeconds || long; return makeToon(plan, `tingin ${['16:9', '1:1'].includes(node.values.shape) ? node.values.shape : '9:16'}`, long, (_, part) => tell(part), stopped, true); },
    motion: async (list, i) => { await loadArt(); const plan = plannedFor(node, list, i, true, story, dark); const long = Math.max(1.2, secondsOf(list[i])); if (list[i].audio) plan.spoken = list[i].voiceSeconds || long; await readyScene(plan); if (plan.then) await aheadToon(360, 640, 0.05, 2, plan.then); /* the second deed is ready before it is its turn */ const flat = !LIT.includes(node.values.style); const more = [flat && bendOf(plan.angle), flat && lightOver(node.values.light)].filter(Boolean); return { long, words: list[i].say, sound: list[i].audio instanceof Blob ? list[i].audio : null, draw: (x, t, w, h) => { setLive(true); x.clearRect(0, 0, w, h); drawToon(x, w, h, t, long, plan); for (const one of more) one(x, w, h, t); } }; },
    change: (list) => { const draws = new Map(list.map((s) => [s.say, s.draw])); for (const n of [node, ...ancestors(graph, node.id)]) { const got = results[n.id]; if (!got) continue; const fit = (scenes) => scenes.map((s) => (draws.has(s.say) ? { ...s, draw: draws.get(s.say) } : s)); if (got.scenes) results[n.id] = { ...got, scenes: fit(got.scenes), ...(got.whole?.scenes && { whole: { ...got.whole, scenes: fit(got.whole.scenes) } }) }; } states.delete(node.id); saveResults(); render(); } });
}
function sample(node) {
  const { style, who, place, time, weather, props, light, shape } = node.values; const lit = LIT.includes(style) && !node.values.show; const [fw, fh, many] = { '16:9': [480, 270, 1], '1:1': [300, 300, 2] }[shape] || [240, 427, 3];
  const script = ancestors(graph, node.id).find((n) => n.type === 'script'); const told = (results[parentOf(graph, node.id)?.id]?.scenes || results[script?.id]?.scenes || []).filter((s) => s.say); const own = told.length > 0; const all = own ? told : EVERYDAY; const chosen = [...new Set([0, Math.floor(all.length / 2), all.length - 1])].slice(0, many);
  const canvas = Object.assign(make('canvas', '', 'sample'), { width: fw * many + 8 * (many - 1), height: fh }); canvas.setAttribute('role', 'img'); canvas.setAttribute('aria-label', own ? 'Mga eksena ng script mo sa style na ito' : 'Halimbawa ng style');
  if (style === 'larawan' || Object.hasOwn(DRAMAS, style)) { canvas.hidden = true; return canvas; } // unknown until the AI has made it
  const key = JSON.stringify([node.values.engine, node.values.angle, light, style, who, place, time, weather, props, shape, own ? chosen.map((i) => [all[i].say, all[i].draw]) : '']); canvas.dataset.key = key; const show = (one) => one.getContext('2d').drawImage(samples.get(key), 0, 0);
  if (samples.has(key)) { show(canvas); return canvas; }
  const paint = async () => {
    if (samples.has(key)) { if (canvas.isConnected) show(canvas); return; } if (stop || !canvas.isConnected) { if (canvas.isConnected) wait(); return; } const big = Object.assign(make('canvas'), { width: canvas.width, height: canvas.height }); const c = big.getContext('2d'); const story = own ? told.map((s) => s.picture).join(' ') : `halimbawa ${style}`; const dark = own && darkStory(told, script);
    for (const [n, i] of chosen.entries()) {
      const plan = plannedFor(node, all, i, own, story, dark);
      const view = plan.show.length && n === 1 ? ['insert', 'insert'] : [['full', 'wide'], ['side', 'mid'], ['mid', 'mid']][n]; plan.then = null; plan.shots = new Proxy({}, { get: () => [{ view: view[0], kind: view[1], n: n * 2, from: 0, to: 4 }], set: () => true });
      await readyScene(plan); const f = Object.assign(make('canvas'), { width: fw, height: fh }); const x = f.getContext('2d'); await aheadToon(fw, fh, 1.75, 4, plan); drawToon(x, fw, fh, 1.75, 4, plan);
      for (const one of [!LIT.includes(style) && bendOf(plan.angle), !lit && lightOver(light)]) if (one) one(x, fw, fh, 1.75);
      c.save(); c.beginPath(); c.roundRect(n * (fw + 8), 0, fw, fh, 14); c.clip(); c.drawImage(f, n * (fw + 8), 0); c.restore(); if (canvas.isConnected) canvas.getContext('2d').drawImage(big, 0, 0); await new Promise((ok) => { setTimeout(ok, 60); });
    }
    if (samples.size > 12) samples.delete(samples.keys().next().value); samples.set(key, big); for (const seen of document.querySelectorAll('.sample')) if (seen.dataset.key === key) show(seen);
  };
  const wait = () => { const eye = new IntersectionObserver((seen) => { if (!seen.some((e) => e.isIntersecting)) return; eye.disconnect(); drawing = drawing.then(paint).catch((error) => { console.warn(error); canvas.hidden = true; }); }); eye.observe(canvas); }; wait();
  return canvas;
}
function render() {
  urls.forEach((u) => URL.revokeObjectURL(u));
  urls = [];
  resized.disconnect();
  $('world').classList.toggle('tall', !graph.wide);
  $('world').classList.toggle('running', Boolean(stop));
  $('showOutcome').hidden = Boolean(stop) || !graph.nodes.some((n) => results[n.id]?.video);
  lookOverAll(); drawPanel(); const cards = graph.nodes.map(cardFor);
  const pluses = graph.wires.flatMap((w) => {
    const [from, to] = [nodeOf(graph, w.from), nodeOf(graph, w.to)]; if (!between(graph, from, [to]).length) return [];
    const b = Object.assign(make('button', '+', `snip plus${picked && [w.from, w.to].includes(picked) ? ' near' : ''}`), { type: 'button', disabled: Boolean(stop) }); Object.assign(b.dataset, w);
    b.setAttribute('aria-label', `Magsingit sa pagitan ng ${TYPES[from.type].name} at ${TYPES[to.type].name}`); b.addEventListener('click', () => { if (free()) openAdd(null, { from, to: [to] }); }); return [b];
  });
  const snips = graph.wires.map((w) => {
    const b = Object.assign(make('button', '×', `snip${picked && [w.from, w.to].includes(picked) ? ' near' : ''}`), { type: 'button', disabled: Boolean(stop) });
    Object.assign(b.dataset, w);
    b.setAttribute('aria-label', `Putulin ang linya ng ${TYPES[nodeOf(graph, w.from).type].name} at ${TYPES[nodeOf(graph, w.to).type].name}`);
    b.addEventListener('click', () => { if (!free()) return; remember(); graph.wires = graph.wires.filter((x) => x.to !== w.to); changed(); });
    return b;
  });
  $('world').replaceChildren(wires, ...cards, ...snips, ...pluses);
  cards.forEach((c) => resized.observe(c));
  settle();
  drawWires();
  $('run').textContent = stop ? 'Itigil' : 'Simulan'; $('run').classList.toggle('stops', Boolean(stop));
  for (const id of ['add', 'tidy', 'example', 'whole', 'wish']) $(id).disabled = Boolean(stop);
  $('auto').hidden = $('cloud').hidden = $('goOffice').hidden = Boolean(stop);
  $('mini').hidden = !stop;
  $('undo').disabled = Boolean(stop) || !past.length;
  hud?.drawn(); steps?.draw();
}
const wires = $('wires');
function changed() { held = ''; $('hint').hidden = true; saveGraph(); render(); }
function hold(id) {
  held = id;
  $('hint').hidden = !id;
  $('hint').textContent = 'Pindutin ang bilog sa kasunod na node, o ang Magdagdag.';
  render();
}
// Export, Live editor, Manager check, in that order. Returns how many wires are new.
function tieNodes(always = false) {
  const before = JSON.stringify(graph.wires);
  for (const id of tieEnd(graph, always)) { applyMine(nodeOf(graph, id)); arrived.add(id); }
  return before !== JSON.stringify(graph.wires);
}
// Who ties the Export to the nine bots wants the Live editor that works after the Export.
const meansFinish = (from, to) => nodeOf(graph, from)?.type === 'export' && nodeOf(graph, to)?.type === 'live';
function join(from, to) {
  if (!free()) return;
  if (meansFinish(from, to)) {
    remember(); hold('');
    if (!parentOf(graph, to) && !childrenOf(graph, to).length && !childrenOf(graph, from).some((n) => n.type === 'finish')) { const old = nodeOf(graph, to); graph.nodes[graph.nodes.indexOf(old)] = newNode(old.id, 'finish', old.x, old.y); connect(graph, from, to); }
    tieNodes(true); states.clear(); changed(); tidy();
    status('Nakakabit na ang Export sa Live editor, tapos sa Fix my flop at Manager check.'); return;
  }
  const why = refusal(graph, from, to);
  if (why) { hold(''); status(why, true); return; }
  remember();
  connect(graph, from, to);
  states.delete(to);
  changed();
}

/* ---------- fingers and mouse ---------- */

const inWorld = (e) => {
  const box = $('space').getBoundingClientRect();
  return { x: (e.clientX - box.left - eye.x) / eye.scale, y: (e.clientY - box.top - eye.y) / eye.scale };
};
// Follows one pointer until it is let go. Window listeners, because the element may be drawn again meanwhile.
function follow(start, move, end) {
  const onMove = (e) => { if (e.pointerId === start.pointerId) move(e); };
  const onEnd = (e) => {
    if (e.pointerId !== start.pointerId) return;
    removeEventListener('pointermove', onMove);
    removeEventListener('pointerup', onEnd);
    removeEventListener('pointercancel', onEnd);
    end(e);
  };
  addEventListener('pointermove', onMove);
  addEventListener('pointerup', onEnd);
  addEventListener('pointercancel', onEnd);
}
function dragNode(e, node, card) {
  if (e.button || stop || fingers.size) return;
  const from = inWorld(e);
  const [x, y] = [node.x, node.y];
  let moved = false;
  e.stopPropagation();
  e.preventDefault();
  follow(e, (now) => {
    const p = inWorld(now);
    if (!moved && Math.hypot(p.x - from.x, p.y - from.y) < 4) return;
    if (!moved) { remember(); moved = holding = true; }
    Object.assign(node, { x: x + p.x - from.x, y: y + p.y - from.y });
    Object.assign(card.style, { left: `${node.x}px`, top: `${node.y}px` });
    drawWires();
  }, () => { holding = false; if (moved) { settle(); drawWires(); saveGraph(); } });
}
let pulled = false; // the last press on an output was a pull, not a tap
function pullWire(e, node) {
  if (e.button || stop) return;
  e.stopPropagation();
  pulled = false;
  const from = { x: e.clientX, y: e.clientY };
  if (e.target.hasPointerCapture?.(e.pointerId)) e.target.releasePointerCapture(e.pointerId);
  follow(e, (now) => {
    if (!pulled && Math.hypot(now.clientX - from.x, now.clientY - from.y) < 8) return;
    pulled = true;
    drawWires({ from: node.id, ...inWorld(now) });
  }, (last) => {
    if (!pulled) return;
    setTimeout(() => { pulled = false; }, 50); // after the click that may follow
    const target = last.type === 'pointerup' && document.elementFromPoint(last.clientX, last.clientY)?.closest('.node');
    drawWires();
    if (target && target.dataset.id !== node.id) join(node.id, target.dataset.id);
    else if (!target && last.type === 'pointerup') { hold(node.id); openAdd(inWorld(last)); }
  });
}
const fingers = new Map();
$('space').addEventListener('pointerdown', (e) => {
  if (e.target.closest('button:not(.open),input,select,textarea,a,audio') || (e.button && e.button !== 1)) return;
  if (!e.target.closest('.node')) { document.activeElement?.blur(); const [x, y] = [e.clientX, e.clientY]; follow(e, () => {}, (last) => { if (last.type === 'pointerup' && Math.hypot(last.clientX - x, last.clientY - y) < 6 && fingers.size < 2 && !isWide()) closeNode(); }); }
  fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  $('space').classList.add('panning');
  follow(e, (now) => {
    const old = fingers.get(e.pointerId); if (!old) return;
    const other = [...fingers].find(([id]) => id !== e.pointerId)?.[1];
    if (other) {
      const box = $('space').getBoundingClientRect();
      const far = (p) => Math.max(20, Math.hypot(p.x - other.x, p.y - other.y));
      const next = { x: now.clientX, y: now.clientY };
      zoom(far(next) / far(old), (next.x + other.x) / 2 - box.left, (next.y + other.y) / 2 - box.top);
      eye.x += (next.x - old.x) / 2;
      eye.y += (next.y - old.y) / 2;
    } else {
      eye.x += now.clientX - old.x;
      eye.y += now.clientY - old.y;
    }
    Object.assign(old, { x: now.clientX, y: now.clientY });
    look();
  }, () => {
    fingers.delete(e.pointerId);
    if (!fingers.size) $('space').classList.remove('panning');
  });
});
$('space').addEventListener('wheel', (e) => {
  if (e.target.closest('ol,pre,textarea') && !e.ctrlKey) return;
  e.preventDefault();
  const box = $('space').getBoundingClientRect();
  if (e.ctrlKey || !e.shiftKey && Math.abs(e.deltaX) < 1) zoom(Math.exp(-Math.max(-80, Math.min(80, e.deltaY)) * 0.0022), e.clientX - box.left, e.clientY - box.top);
  else { eye.x -= e.deltaX || e.deltaY; look(); }
}, { passive: false });
// The browser scrolls the board to a field that gets the focus; the board has its own way of moving.
$('space').addEventListener('scroll', () => { $('space').scrollLeft = $('space').scrollTop = 0; });
$('space').addEventListener('focusin', (e) => {
  const card = e.target.closest('.node');
  if (!card || !e.target.matches(':focus-visible')) return;
  const [a, b] = [e.target.getBoundingClientRect(), $('space').getBoundingClientRect()];
  if (a.left < b.left || a.right > b.right || a.top < b.top || a.bottom > b.bottom) goTo(card.dataset.id);
});
const moreTools = $('moreTools'); moreTools.addEventListener('beforetoggle', () => { const b = $('more').getBoundingClientRect(); moreTools.style.setProperty('--from', `${Math.round(Math.min(b.left, innerWidth - 640))}px`); moreTools.style.setProperty('--under', `${Math.round(b.bottom + 8)}px`); }); moreTools.addEventListener('click', (e) => { if (e.target.closest('button,a')) moreTools.hidePopover?.(); }); $('example').addEventListener('change', () => moreTools.hidePopover?.());
$('zoomIn').addEventListener('click', () => zoom(1.25));
$('zoomOut').addEventListener('click', () => zoom(0.8));
$('fit').addEventListener('click', () => fit());

/* ---------- the bar ---------- */

function tidy() {
  heights.clear(); localStorage.setItem('nodes-compact', '1');
  graph.wide = isWide();
  render();
  arrange(graph, sizeOf, graph.wide, { w: $('space').clientWidth - 114, h: $('space').clientHeight - 130 });
  saveGraph();
  render();
  fit(graph.wide ? 0.74 : 0.72);
}
let place = null; // where the new node goes
function openAdd(at = null, gap = null) { // gap: { from, to }, the place between nodes that are tied already
  place = at;
  const from = gap?.from || (held && nodeOf(graph, held)); const may = gap && between(graph, gap.from, gap.to);
  $('addTitle').textContent = gap ? `Ano ang isisingit pagkatapos ng ${TYPES[from.type].name}?` : from ? `Ano ang kasunod ng ${TYPES[from.type].name}?` : 'Magdagdag ng node';
  $('kinds').replaceChildren();
  let group = '';
  const groups = [...new Set(Object.values(TYPES).map((t) => t.group))];
  for (const [type, t] of Object.entries(TYPES).filter(([id]) => id !== 'posting').sort((a, b) => groups.indexOf(a[1].group) - groups.indexOf(b[1].group))) {
    if (may ? !may.includes(type) : from && !t.takes?.includes(TYPES[from.type].out)) continue;
    if (t.group !== group) $('kinds').append(make('h3', group = t.group));
    const b = Object.assign(make('button', '', t.out || 'end'), { type: 'button' });
    b.dataset.find = `${t.name} ${t.about} ${t.group}`.toLowerCase();
    b.append(tileOf(type), make('strong', t.name), make('small', t.about));
    b.addEventListener('click', () => { $('addDialog').close('added'); if (gap) putBetween(type, gap.from, gap.to); else addNode(type, from); });
    $('kinds').append(b);
  }
  for (const [id, pack] of Object.entries(PACKS)) {
    if (gap || (from && TYPES[from.type].out !== pack.needs)) continue;
    $('kinds').prepend(make('h3', 'Handang automation'));
    const b = Object.assign(make('button', '', 'end'), { type: 'button' });
    b.dataset.find = `${pack.name} ${pack.about}`.toLowerCase();
    b.append(tileOf('facebook'), make('strong', pack.name), make('small', pack.about));
    b.addEventListener('click', () => { $('addDialog').close('added'); putPack(id, from); });
    $('kinds').firstElementChild.after(b);
  }
  const names = [...$('kinds').querySelectorAll('h3')].map((h) => h.textContent); kindShown = ''; $('kindTabs').hidden = names.length < 3; $('kindTabs').replaceChildren(...['Lahat', ...names].map((name, i) => { const b = Object.assign(make('button', name), { type: 'button' }); b.dataset.kind = i ? name : ''; b.setAttribute('aria-pressed', String(!i)); b.addEventListener('click', () => { kindShown = b.dataset.kind; for (const x of $('kindTabs').children) x.setAttribute('aria-pressed', String(x === b)); sift(); }); return b; }));
  $('kindFind').value = '';
  $('addDialog').returnValue = '';
  $('addDialog').showModal();
}
let kindShown = '';
function sift() {
  const want = $('kindFind').value.trim().toLowerCase(); let under = ''; // a word is looked for in all kinds
  for (const b of $('kinds').children) { if (b.tagName === 'H3') { under = b.dataset.name ||= b.textContent; continue; } b.hidden = !b.dataset.find.includes(want) || (!want && kindShown && under !== kindShown); }
  for (const h of $('kinds').querySelectorAll('h3')) { let next = h.nextElementSibling; let seen = false; while (next && next.tagName !== 'H3') { seen ||= !next.hidden; next = next.nextElementSibling; } h.hidden = !seen; }
}
$('kindFind').addEventListener('input', sift);
// Several nodes at once, tied to the finished video.
function putPack(id, from) {
  const film = from || graph.nodes.find((n) => n.type === 'export' && isReady(graph, n));
  if (!film) return status('Maglagay muna ng Export. Doon ikinakabit ang Facebook automation.', true);
  remember();
  const ids = addPack(graph, id, film.id); tieNodes(true);
  for (const one of ids) arrived.add(one);
  changed();
  tidy();
  goTo(ids[0]);
  return status(`Idinagdag ang ${PACKS[id].name}. Hihintayin ng Posting bot ang OK mo; palitan ito ng Kusa kung gusto mong siya na ang mag-post.`);
}
function addNode(type, from) {
  remember();
  const id = newId();
  const board = $('space').getBoundingClientRect();
  const middle = inWorld({ clientX: board.left + board.width / 2, clientY: board.top + board.height / 2 });
  const after = from && { x: from.x + (graph.wide ? sizeOf(from.id).w + 92 : 0), y: from.y + (graph.wide ? 0 : sizeOf(from.id).h + 64) };
  const spot = place ? { x: place.x - (graph.wide ? 0 : 136), y: place.y - (graph.wide ? 42 : 0) } : after || { x: middle.x - 136, y: middle.y - 50 };
  while (graph.nodes.some((n) => Math.abs(n.x - spot.x) < 40 && Math.abs(n.y - spot.y) < 40)) { if (graph.wide) spot.y += 60; else spot.x += 60; }
  graph.nodes.push(applyMine(newNode(id, type, spot.x, spot.y)));
  arrived.add(id);
  if (from) connect(graph, from.id, id);
  // Without a chosen place the node goes where it belongs.
  let before = !from && TYPES[type].takes && wireIn(graph, id); let follows = '';
  if (!from && type === 'calendar') { const next = graph.nodes.find((n) => n.type === 'trend' && !parentOf(graph, n.id)) || graph.nodes.find((n) => n.type === 'script' && !parentOf(graph, n.id)); if (next) { connect(graph, id, next.id); follows = TYPES[next.type].name; } } // it comes first
  if (type === 'viral' && before && !graph.nodes.some((n) => n.type === 'thumb')) { const pic = newId(); graph.nodes.push(applyMine(newNode(pic, 'thumb', spot.x + 330, spot.y))); wireIn(graph, pic); arrived.add(pic); } // it needs thumbnails to choose from
  if (['finish', 'flop', 'check', 'posting', 'schedule'].includes(type) && tieNodes(true)) tidy();
  changed();
  if (before) { tidy(); status(`Ikinabit ko ang ${TYPES[type].name} pagkatapos ng ${TYPES[before.type].name}. Puwede itong i-undo.`); }
  if (follows) { tidy(); status(`Nauna ang Kalendaryo, tapos ang ${follows}. Puwede itong i-undo.`); }
  goTo(id); openNode(id);
}
$('addDialog').addEventListener('close', () => { if ($('addDialog').returnValue !== 'added' && held) hold(''); });
$('add').addEventListener('click', () => openAdd());
$('manyRun').addEventListener('click', () => { $('moreTools').hidePopover?.(); queue.open(); });
$('pastRuns').addEventListener('click', () => { $('moreTools').hidePopover?.(); if (!desk?.shown()) return status('Buksan muna ang Hacker style sa Higit pa.'); closeNode(); steps.place(); desk.past(); return desk.el.scrollIntoView({ block: 'nearest' }); });
$('tidy').addEventListener('click', () => { remember(); tidy(); });
$('whole').addEventListener('click', () => {
  if (!free()) return;
  if (!graph.nodes.some((n) => !TYPES[n.type].takes || TYPES[n.type].may)) { status('Pumili muna ng Buong opisina sa Mga ayos.', true); return; }
  const before = JSON.stringify(graph);
  const written = graph.nodes.some((n) => n.type === 'script' && results[n.id]?.scenes); // research would change a script that is finished
  const had = new Set(graph.nodes.map((n) => n.id));
  const wired = wireAll(graph).length;
  const added = wholeOffice(graph, written ? ['research'] : []); if (tieNodes(true)) added.push('finish');
  if (!added.length && !wired) { status('Nakakabit na ang lahat ng bot.'); return; }
  past = [...past, before].slice(-40);
  for (const n of graph.nodes) if (!had.has(n.id)) { mine({ nodes: [n] }); arrived.add(n.id); }
  states.clear();
  held = '';
  tidy();
  fit();
  status(`${added.length + wired} node ang ikinabit ko.${written ? ' May script ka na, kaya walang Research.' : ''} Puwede itong i-undo.`);
});
$('undo').addEventListener('click', () => {
  if (!past.length || !free()) return;
  graph = JSON.parse(past.pop());
  quiet = true;
  heights.clear();
  states.clear();
  changed();
});
/* ---------- layouts: the examples and the user's own ---------- */

const SETS = 'editor-node-sets';
const MOST_SETS = 20;
const readSets = () => {
  try {
    return JSON.parse(localStorage.getItem(SETS) || '[]').filter((s) => typeof s?.name === 'string' && readGraph(s.graph));
  } catch { return []; }
};
let sets = readSets();
function listSets() {
  const group = (label, options) => {
    const el = Object.assign(make('optgroup'), { label });
    el.append(...options);
    return el;
  };
  $('example').replaceChildren(new Option('Pumili ng ayos', ''), ...Object.entries(CHANNELS).map(([name, list]) => group(name, Object.entries(list).map(([id, [n]]) => new Option(n, id)))), group('Halimbawa', Object.entries(EXAMPLES).filter(([id]) => !Object.values(CHANNELS).some((c) => id in c)).map(([id, [name]]) => new Option(name, id))),
    group('Mga ayos ko', [...sets.map((s, i) => new Option(s.name, `set-${i}`)), new Option('I-save o burahin…', 'manage')]));
  $('setList').replaceChildren(...sets.map((s, i) => {
    const li = make('li');
    const remove = Object.assign(make('button', 'Burahin'), { type: 'button' });
    remove.setAttribute('aria-label', `Burahin ang ${s.name}`);
    remove.addEventListener('click', () => { if (confirm(`Burahin ang ayos na “${s.name}”?`) && writeSets(sets.filter((_, at) => at !== i))) $('setNote').textContent = `Nabura ang “${s.name}”.`; });
    li.append(make('span', s.name), remove);
    return li;
  }));
}
function writeSets(next) {
  try { localStorage.setItem(SETS, JSON.stringify(next)); } catch { $('setNote').textContent = 'Hindi ma-save sa browser na ito.'; return false; }
  sets = next;
  listSets();
  return true;
}
$('setSave').addEventListener('submit', (event) => {
  event.preventDefault();
  const name = $('setName').value.trim();
  if (!name) return;
  const at = sets.findIndex((s) => s.name === name);
  if (at < 0 && sets.length >= MOST_SETS) { $('setNote').textContent = `Hanggang ${MOST_SETS} ayos lang. Magbura muna ng isa.`; return; }
  if (at >= 0 && !confirm(`May “${name}” na. Palitan ito?`)) return;
  const made = { name, graph: JSON.parse(JSON.stringify(graph)) };
  if (writeSets(at < 0 ? [...sets, made] : sets.with(at, made))) { $('setName').value = ''; $('setNote').textContent = `Na-save ang “${name}”.`; }
});
listSets();
// Finished videos are lost with their nodes.
const mayReplace = () => !Object.values(results).some((r) => r.video) || confirm('Mawawala ang mga natapos na video sa mga node. I-download muna kung kailangan. Ituloy?');
/* ---------- everything that is finished, in one window ---------- */

const chosen = (node) => { const [name, , options] = TYPES[node.type].fields[0]; return options.find(([value]) => value === node.values[name])?.[1]; };
const pathOf = (node) => ancestors(graph, node.id).map((a) => (typeof a === 'string' ? nodeOf(graph, a) : a));
const note = (text) => { $('outcomeNote').textContent = text; };
const copyText = (text) => navigator.clipboard.writeText(text).then(() => note('Nakopya na ang title at hashtags.'), () => note('Hindi makopya. Pindutin nang matagal ang text.'));
// The links of this window live until it is closed; those of the cards end each time the cards are drawn again.
const kept = [];
const keptLink = (blob) => { kept.push(URL.createObjectURL(blob)); return kept.at(-1); };
// What a weak point of the result can be mended with, right there.
function actsOf(writer, written) {
  const again = (n) => { $('outcomeDialog').close(); Promise.resolve(passwordReady()).then(async (yes) => { if (!yes) return; await tryNode(n); if (states.get(n.id)?.kind === 'done') { closeNode(true); showOutcome(); } }); }; const cover = graph.nodes.find((n) => n.type === 'thumb' && !isOff(graph, n) && canTry(n));
  return { Title: written ? ['Palitan', (box) => box.closest('.up-kit').dispatchEvent(new Event('rename'))] : writer ? ['Isulat', () => again(writer)] : null, ...(writer && !written && { Caption: ['Isulat', () => again(writer)] }), ...(cover && { Thumbnail: ['Gumawa', () => again(cover)] }),
    ...(!graph.nodes.some((n) => n.type === 'flop') && { Larawan: ['Ikabit ang Fix my flop', () => { $('outcomeDialog').close(); if (!free()) return; remember(); tieNodes(true); changed(); tidy(); status('Nakakabit na ang Fix my flop. Pindutin ang Simulan para maayos ang video.'); }] }) };
}
// Everything that is yellow, with one press: first what needs no AI (a better title that is written already), then only the nodes that are needed.
const mendsFor = (writer, titles) => async (box, weak) => {
  const kit = box.closest('.up-kit'); const jobs = []; const best = soundest(titles)[0]; const cover = graph.nodes.find((n) => n.type === 'thumb' && !isOff(graph, n) && canTry(n));
  if (weak.includes('Title') && best && oddness(best) < 2) kit.dispatchEvent(new CustomEvent('retitle', { detail: best })); else if ((weak.includes('Title') || weak.includes('Caption')) && writer) jobs.push(writer); if (weak.includes('Thumbnail') && cover) jobs.push(cover);
  if (weak.includes('Larawan') && !graph.nodes.some((n) => n.type === 'flop')) { actsOf(writer, titles.length).Larawan[1](); return; }
  if (!jobs.length) { if (weak.includes('Title') && !(best && oddness(best) < 2)) kit.dispatchEvent(new Event('rename')); return; } // nothing can write it here: the owner does
  if (!free() || !await passwordReady()) return; $('outcomeDialog').close(); mending = true; let bad = ''; try { for (const n of jobs) { await tryNode(n); if (states.get(n.id)?.kind !== 'done') { bad = states.get(n.id)?.say || 'Itinigil.'; break; } } } finally { mending = false; } closeNode(true); showOutcome(); if (bad) status(bad, true);
};
function showOutcome() {
  const ready = graph.nodes.filter((n) => results[n.id]);
  const posts = ready.filter((n) => results[n.id].post);
  const cards = [];
  const films = ready.filter((n) => results[n.id].video); const writer = graph.nodes.find((n) => n.type === 'post' && !isOff(graph, n) && isReady(graph, n));
  for (const node of films) {
    const { video, name } = results[node.id];
    const path = pathOf(node);
    const title = path.filter((n) => ['shape', 'translate', 'short'].includes(n.type)).map((n) => (n.type === 'short' ? `Short ${n.values.rank}` : chosen(n))).join(', ');
    // The words that belong to this video: those of the post node that shares most of its line.
    const shared = (n) => pathOf(n).filter((a) => path.includes(a)).length; const near = (list) => (list.length ? list.reduce((a, b) => (shared(b) > shared(a) ? b : a)) : null);
    const post = posts.length ? results[near(posts).id].post : ''; const has = (what) => { const n = near(ready.filter((x) => results[x.id][what])); return n ? results[n.id] : {}; };
    const { title: name1, text } = splitPost(post); const apps = graph.nodes.filter((n) => TYPES[n.type].posts && filmNode(graph, n.id) === node); const { flop } = results[node.id];
    const more = apps.flatMap((n) => { const { url } = results[n.id] || {}; if (url) return [Object.assign(make('a', `Tingnan sa ${TYPES[n.type].name}`, 'button'), { href: url, target: '_blank', rel: 'noopener' })]; if (site?.shut && n.type !== 'claude' && n.type !== 'share') return []; const go = postButton(n); go.classList.remove('primary'); return [go]; });
    const words_ = { title: name1, text }; const made = graph.nodes.find((n) => n.type === 'script' && path.includes(n));
    cards.push(uploadKit({ verdict: verdictCard(video, { kit: words_, picture: Boolean(has('picture').picture), score: flop?.to || results[node.id].looked?.score || 0, bad: results[node.id].looked?.bad || [], tagalog: (made?.values.to || 'tl') === 'tl', acts: actsOf(writer, posts.length), mend: mendsFor(writer, posts.length ? titlesOf(post) : []) }), titles: posts.length ? titlesOf(post) : [], retitle: posts.length ? (t) => { const n = near(posts).id; results[n] = { ...results[n], post: withTitle(results[n].post, t), note: 'Ikaw ang pumili ng title' }; saveResults(); render(); } : null, video, name, picture: has('picture').picture, srt: has('file').file, link: keptLink, note, first: apps.map((n) => n.type).find((t) => t !== 'claude') || '', score: flop?.to || 0, heading: films.length > 1 ? title || 'Video' : '',
      kit: { title: name1, text, about: near(ready.filter((x) => x.type === 'describe' && results[x.id].words)) ? results[near(ready.filter((x) => x.type === 'describe' && results[x.id].words)).id].words.text : '', tags: has('tags').tags || '', comment: has('comment').comment || '' }, again: writer && !posts.length ? () => { if (states.get(writer.id)?.kind === 'bad') { mendFailed(); return; } $('outcomeDialog').close(); Promise.resolve(passwordReady()).then((yes) => { if (yes) tryNode(writer); }); } : null, more: [phoneButton(video, () => splitPost(post)), ...more] }));
  }
  const inKit = films.length === 1; const pictures = ready.filter((n) => results[n.id].picture); const others = [];
  for (const node of inKit && pictures.length === 1 ? [] : pictures) {
    const card = make('section');
    const save = download(results[node.id].picture, 'thumbnail.jpg', 'I-download', keptLink);
    save.classList.remove('primary');
    card.append(make('h3', 'Thumbnail'), Object.assign(make('img'), { src: keptLink(results[node.id].picture), alt: 'Thumbnail' }), save);
    cards.push(card);
  }
  for (const node of ready.filter((n) => WRITES.includes(n.type) && (results[n.id].parts || results[n.id].file) && !(inKit && ['describe', 'tags', 'firstcomment'].includes(n.type)))) {
    const { parts, file, fileName } = results[node.id];
    const card = make('section');
    card.append(make('h3', TYPES[node.type].name));
    if (file) card.append(download(file, fileName, 'I-download', keptLink));
    else {
      const text = parts.map((p) => `${p.title}\n${p.text}`).join('\n\n');
      const copy = Object.assign(make('button', 'Kopyahin'), { type: 'button' });
      copy.addEventListener('click', () => navigator.clipboard.writeText(node.type === 'describe' ? results[node.id].words.text : results[node.id].tags || text).then(() => note('Nakopya na.'), () => note('Hindi makopya. Pindutin nang matagal ang text.')));
      card.append(make('pre', text), copy);
    }
    others.push(card);
  }
  for (const node of inKit ? [] : posts) {
    const card = make('section');
    const copy = Object.assign(make('button', 'Kopyahin'), { type: 'button' });
    copy.addEventListener('click', () => copyText(results[node.id].post));
    card.append(make('h3', 'Title at hashtags'), make('pre', results[node.id].post), copy);
    cards.push(card);
  }
  if (others.length) { const box = make('details', '', 'up-others'); const list = make('div'); list.append(...others); box.append(make('summary', `Iba pang isinulat ng mga bot (${others.length})`), list); box.open = !films.length; cards.push(box); }
  $('outcomeTitle').textContent = films.length ? 'Tapos na ang video' : 'Resulta';
  $('outcomeList').replaceChildren(...cards);
  note('');
  $('outcomeDialog').showModal();
}
$('showOutcome').addEventListener('click', showOutcome);
$('outcomeDialog').addEventListener('close', () => {
  $('outcomeList').replaceChildren(); // the videos stop
  const old = kept.splice(0);
  setTimeout(() => old.forEach((url) => URL.revokeObjectURL(url)), 60000); // a download may just have started
});

// The arrangements as pictures. The list itself stays, unseen: it is what makes the choice.
const openGallery = createGallery({ dialog: $('readyDialog'),
  lists: () => [...sets.map((x, i) => ({ id: `set-${i}`, name: x.name, make: () => readGraph(x.graph), mine: true })), ...Object.entries(EXAMPLES).map(([id, [name, build]]) => ({ id, name, make: build, daily: DAILY.includes(id) }))],
  choose: (id) => { $('example').value = id; $('example').dispatchEvent(new Event('change')); }, manage: () => { $('setNote').textContent = ''; $('setsDialog').showModal(); } });
$('ready').addEventListener('click', () => { $('moreTools').hidePopover?.(); openGallery(); });
$('example').addEventListener('change', () => {
  const id = $('example').value;
  $('example').value = '';
  if (id === 'manage') { $('setNote').textContent = ''; $('setsDialog').showModal(); return; }
  if (!id || !free() || !mayReplace()) return;
  remember();
  startOver(id.startsWith('set-') ? readGraph(sets[Number(id.slice(4))].graph) : mine(EXAMPLES[id][1]()));
  if (DAILY.includes(id)) status('Handa na ang ayos. Pindutin ang Automation, piliin ang araw at oras, tapos I-on. Ang cloud ang gagawa kahit patay ang PC mo.');
});
// Other nodes with the same names: nothing of the earlier ones belongs to them.
function startOver(next) {
  graph = next; tieNodes();
  results = {};
  cables.forEach(({ group }) => group.remove());
  cables.clear();
  quiet = true;
  files.clear();
  keepFiles();
  states.clear();
  saveResults();
  held = '';
  $('hint').hidden = true;
  graph.nodes.forEach((n) => arrived.add(n.id));
  tidy();
}
addEventListener('keydown', (e) => { if (e.key !== 'Escape' || document.querySelector('dialog[open],[popover]:popover-open')) return; if (held) hold(''); else closeNode(true); });
let turn = null;
addEventListener('resize', () => { clearTimeout(turn); turn = setTimeout(() => { if (!stop && graph.wide !== isWide() && !document.activeElement?.matches('textarea')) tidy(); }, 250); });
addEventListener('beforeunload', (e) => { if (stop) e.preventDefault(); });

/* ---------- running ---------- */

const PASSWORD = 'editor-password';
function passwordReady() {
  if (window.ownerDevice?.known() && sessionStorage.getItem(PASSWORD)) return true; // the owner's own device
  if (site?.shut && sessionStorage.getItem(PASSWORD) === '@owner' && window.askEditorKey) return window.askEditorKey(true).then(() => true); // now, not in the middle of the work; without it the video is made as far as it goes
  if (sessionStorage.getItem(PASSWORD)) return true;
  const dialog = $('passwordDialog');
  return new Promise((resolve) => {
    dialog.returnValue = '';
    dialog.addEventListener('close', () => {
      const ok = dialog.returnValue === 'ok' && $('password').value !== '';
      if (ok) sessionStorage.setItem(PASSWORD, $('password').value);
      resolve(ok);
    }, { once: true });
    dialog.showModal();
  });
}
async function askApi(path, values, signal) {
  let response;
  try {
    response = await fetch(`/api/${path}`, { method: 'POST', signal, headers: { 'content-type': 'application/json', 'x-editor-password': encodeURIComponent(sessionStorage.getItem(PASSWORD)) }, body: JSON.stringify(withTeach(path, values)) });
  } catch (error) {
    if (signal.aborted) throw error;
    throw Object.assign(new Error('Hindi maabot ang server. I-check ang internet.'), { again: true });
  }
  if (response.ok) return response.json();
  if (response.status === 401) { sessionStorage.removeItem(PASSWORD); $('password').value = ''; }
  const { error } = await response.json().catch(() => ({}));
  throw Object.assign(new Error(error || `Nagka-error ang server (${response.status}).`), { status: response.status, again: response.status >= 500 && !LASTING.test(error) });
}
const askStory = (values, signal) => askApi('story', { ...values, ...(values.topic && teachText() && { teach: teachText() }) }, signal);
const askBot = (values, signal) => askApi('post', { kind: 'bot', to: 'tl', ...values }, signal);
// The free AI has a limit per minute.
const LIMIT = /isang minuto/;
// Asking again does not help: the storage is closed, a key is missing, or the free AI of the day is used up.
const LASTING = /lalagyan ng (mga settings|site)|storage ng site|settings ng site|\bkey\b|Ubos na|credit|password/i;
async function patient(node, signal, work, wait = (ms) => new Promise((ok) => { setTimeout(ok, ms); }), tries = 2) {
  let quick = 0;
  for (let attempt = 1; ; attempt++) {
    try { return await work(); } catch (error) {
      if (!signal.aborted && error.again && !LIMIT.test(error.message) && quick < 2) { quick += 1; attempt -= 1; showWork(node.id, `Abala ang server. Sinusubukan ulit, ${quick} sa 2`); await wait(quick * 2000); signal.throwIfAborted(); continue; } // a busy moment is no reason to give up
      if (signal.aborted || attempt > tries || !LIMIT.test(error.message)) throw error;
      for (const end = Date.now() + 61000; Date.now() < end; await wait(1000)) {
        signal.throwIfAborted();
        showWork(node.id, `Naabot ang limit ng libreng AI. Itutuloy sa ${Math.ceil((end - Date.now()) / 1000)} segundo`);
      }
    }
  }
}

const teller = createTeller();
let desk = null; // the console of the list
const times = createTimes(); // how long each kind of node took on this device
function timeSay() { const now = queue?.place(); const said = timeOnly(); return [now, said].filter(Boolean).join(', '); }
function timeOnly() {
  const all = graph.nodes.filter((n) => isReady(graph, n) && !isOff(graph, n)); const whole = times.of(all.map((n) => n.type)); if (!whole) return ''; if (!stop) return `${inMinutes(whole)}, batay sa mga dating gawa mo`;
  const left = all.filter((n) => !['done', 'skip', 'bad'].includes(states.get(n.id)?.kind)).reduce((sum, n) => sum + Math.max(0, times.of([n.type]) - times.spent(n.id)), 0); return left > 20 ? `${inMinutes(left)} pa` : 'Malapit na';
}
function mark(id, kind, say = '') {
  states.set(id, { kind, say });
  const { type } = nodeOf(graph, id); if (kind !== 'now' && times.spent(id) > 0.4) spentOn.set(id, times.spent(id)); times.mark(id, type, kind); desk?.tell(id, type, kind, say);
  // The live editor tells the office about its nine bots by itself.
  if (kind === 'now') { if (type !== 'live') teller.work(type, say); showTray(type, say); }
  if (kind === 'done' && type !== 'live') { tellDesk(BOT_OF[type], id, say); teller.done(type, say); }
  if (kind === 'bad' && type !== 'live') teller.fail(type, say);
  if (kind === 'done') finished.add(id);
  render();
  if (kind !== 'now') return;
  const [card, board] = [cardOf(id).getBoundingClientRect(), $('space').getBoundingClientRect()];
  if (card.right > board.right || card.left < board.left || card.top < board.top || card.top + 160 > board.bottom) goTo(id);
}
// The words and the picture of the node at work, without drawing everything again.
function showWork(id, say, picture, part = 0) {
  const card = cardOf(id);
  card.querySelector('.meter').classList.toggle('known', part > 0);
  card.querySelector('.meter i').style.width = part > 0 ? `${Math.round(part * 100)}%` : '';
  const line = card.querySelector('.state');
  const { type } = nodeOf(graph, id);
  if (type !== 'live') teller.work(type, say || line.textContent, part, picture);
  showTray(type, say || line.textContent, part);
  if (say && line.textContent !== say) { line.hidden = false; line.textContent = say; } const twin = picked === id && $('inspector').querySelector('.state'); if (twin && say) { twin.hidden = false; twin.textContent = say; } steps?.say(id, say); desk?.tell(id, type, 'now', say || line.textContent, part, picture);
  if (!picture?.width) return;
  let canvas = card.querySelector('canvas');
  const width = 444;
  const height = Math.round(width * picture.height / picture.width);
  if (!canvas) line.after(canvas = make('canvas', '', 'glimpse'));
  if (canvas.width !== width || canvas.height !== height) Object.assign(canvas, { width, height });
  canvas.getContext('2d').drawImage(picture, 0, 0, width, height);
}
const keep = async (id, result) => { results[id] = result; if (result.video) import('./edit-told.js').then((m) => m.tellEdit(result.video, result.name || 'Nodes', 'Nodes')); mark(id, 'done', result.note || 'Tapos na'); saveResults(); }; // the work goes on while the disk writes; start() waits for it at the end
const old = (node, part) => (results[node.id]?.[part] && results[node.id].sign === signOf(graph, node) ? results[node.id][part] : null);

// What is behind a script: the words of the user, or the idea that was chosen from the trends.
const topicOf = (node) => (['trend', 'calendar', 'research', 'prompt'].includes(node.type) ? results[node.id]?.topic || '' : node.values.topic.trim());
const dramaOf = (node) => { const style = graph.nodes.find((n) => n.type === 'toon' && Object.hasOwn(DRAMAS, n.values.style) && ancestors(graph, n.id).includes(node))?.values.style; return style || ''; };
const heroesFor = (node) => { const toon = graph.nodes.find((n) => n.type === 'toon' && !n.values.show && (n.values.mine || n.values.mate) && ancestors(graph, n.id).includes(node)); return toon ? toldOf(toon.values) : ''; }; // who the story has to be about
const scriptSign = (node) => signOf(graph, node) + dramaOf(node) + heroesFor(node) + (mediaOf(node).list.length ? `media ${keyOf(mediaOf(node).list)}` : '') + ancestors(graph, node.id).filter((n) => ['trend', 'calendar', 'research', 'prompt'].includes(n.type)).map(topicOf).join('|') + (talks(node) ? 'talk' : '') + (wantsPeople(node) ? 'tao' : '') + (wantsFaces(node) ? 'mukha' : '');
const wantsFaces = (node) => graph.nodes.some((n) => n.type === 'toon' && ancestors(graph, n.id).includes(node) && (['ai', 'aivideo', 'flow'].includes(n.values.show) || (!n.values.show && Object.hasOwn(DRAMAS, n.values.style)))); // then the writer describes everybody
const wantsPeople = (node) => graph.nodes.some((n) => n.type === 'toon' && n.values.show === 'tao' && ancestors(graph, n.id).includes(node)); // then the writer says what to look for
// Words for each second at the speed of the narrator; without a voice it is read by the eye.
const rateOf = (node) => { const speech = graph.nodes.find((n) => n.type === 'speech' && ancestors(graph, n.id).includes(node)); return 2.55 * (speech ? Number(speech.values.speed) / 100 : 1); };
const countWords = (scenes) => scenes.reduce((n, s) => n + s.say.split(/\s+/).filter(Boolean).length, 0);
const guessSeconds = (node, scenes) => Math.round(countWords(scenes) / rateOf(node) + scenes.length * 0.5);
// Asks for longer lines when there are too few words for the length that was chosen.
const wordsNeeded = (node, seconds, n) => ((seconds > 14 ? seconds - TAIL : seconds) - n * 0.3) * rateOf(node);
const tooShort = (node, scenes) => countWords(scenes) < wordsNeeded(node, Number(node.values.seconds), scenes.length) * 0.8;
async function fillUp(node, scenes, seconds, signal) {
  const need = wordsNeeded(node, seconds, scenes.length); if (countWords(scenes) >= need * 0.9) return scenes;
  showWork(node.id, 'Maikli pa ang script. Pinahahaba…');
  try {
    const { lines } = await patient(node, signal, () => askStory({ longer: scenes.map((s) => s.say), words: need / scenes.length, to: node.values.to }, signal));
    return scenes.map((s, i) => (lines[i].split(/\s+/).length > s.say.split(/\s+/).length ? { ...s, say: lines[i] } : s));
  } catch (error) { if (signal.aborted) throw error; console.warn(error); return scenes; }
}
// Whether characters have voices of their own further on: then the script lets them speak.
const talks = (node) => graph.nodes.some((n) => n.type === 'cast' && ancestors(graph, n.id).includes(node));
// Angles and hooks for the idea. The first part that fits goes along to the script, the rest can be read in the node.
async function doResearch(node, signal) {
  if (results[node.id]?.parts && results[node.id].sign === scriptSign(node)) return mark(node.id, 'done', 'Ginamit ulit ang naunang research');
  delete results[node.id];
  mark(node.id, 'now', 'Hinahanap ang mga anggulo at hook…');
  const topic = topicOf(parentOf(graph, node.id));
  const { parts } = await patient(node, signal, () => askBot({ bot: 'research', task: [topic, node.values.wish.trim()].filter(Boolean).join('\n') }, signal));
  const ideas = (parts[1] || parts[0]).text.replace(/\s+/g, ' ');
  const made = { parts, topic: topic.length > 380 ? topic : `${topic}\nMula sa research: ${ideas}`.slice(0, 480) };
  results[node.id] = made;
  return keep(node.id, { ...made, sign: scriptSign(node), note: `${parts.length} bahagi ng research, gagamitin sa script` });
}
// The automated prompt. A new one for every run that follows a finished one; after a run that stopped the same one goes on.
async function writePrompt(node, signal, anew = false) {
  const { topic, content, fresh } = node.values; const drama = node.values.drama || dramaOf(node); const before = results[node.id];
  const sign = JSON.stringify([topic.trim(), content, drama]);
  if (!anew && before?.topic && before.sign === sign && (fresh === 'keep' || !before.used || sessionStorage.getItem('editor-cloud'))) return mark(node.id, 'done', before.note);
  mark(node.id, 'now', topic.trim() ? 'Binubuo ang prompt…' : 'Nag-iisip ng bagong kuwento…');
  const script = graph.nodes.find((n) => n.type === 'script' && ancestors(graph, n.id).includes(node)); const titles = before?.titles || [];
  const { title, prompt } = await patient(node, signal, () => askBox({ action: 'prompt', values: { topic: topic.trim(), content, drama, to: script?.values.to || 'tl' }, used: titles }, signal));
  return keep(node.id, { sign, topic: prompt, titles: [...titles, title].slice(-15), used: false, note: `Prompt: ${title}` });
}
async function findTrends(node, signal) {
  const days = parentOf(graph, node.id); if (days?.type === 'calendar') { const { topic = '', note } = results[days.id] || {}; return keep(node.id, { topic, note }); } // the calendar was filled by its settings
  if (old(node, 'ideas')) return mark(node.id, 'done', 'Ginamit ulit ang naunang research');
  mark(node.id, 'now', 'Tinitingnan ang mga hinahanap at balita ngayon…');
  const script = childrenOf(graph, node.id).find((n) => n.type === 'script');
  const { ideas } = await askBox({ action: 'trend', ...node.values, to: script?.values.to || 'tl' }, signal);
  return keep(node.id, { sign: signOf(graph, node), ideas, topic: ideas[0].topic, note: `${ideas.length} ideya, pinili ang pinakamataas` });
}
// The calendar of ideas. Fills its free days from what is searched for now; the Trend node after it says for whom and how.
const trendOf = (node) => childrenOf(graph, node.id).find((n) => n.type === 'trend');
async function fillDays(node, signal) {
  const trend = trendOf(node); const script = graph.nodes.find((n) => n.type === 'script' && ancestors(graph, n.id).includes(node)); const today = dayOf(); const many = Number(node.values.days); let days = readDays(node.values.list); const before = days.filter((x) => x.t).length; const ask = trend?.values || {};
  for (let turn = 0; turn < 3 && freeDays(days, today, many); turn++) {
    mark(node.id, 'now', turn ? 'Naghahanap pa ng ideya…' : 'Tinitingnan ang uso ngayon para sa bawat araw…'); let got; try { got = await askBox({ action: 'trend', niche: ask.niche || '', place: ask.place || 'all', angle: ask.angle || '', to: script?.values.to || 'tl', count: Math.max(3, Math.min(7, freeDays(days, today, many))), used: days.map((x) => x.t).filter(Boolean).slice(-60) }, signal); } catch (error) { if (signal?.aborted || days.filter((x) => x.t).length === before) throw error; console.warn(error); break; }
    const next = fillPlan(days, got.ideas.map((x) => x.topic), today, many); if (writeDays(next) === writeDays(days)) break; days = next; node.values.list = writeDays(days); saveGraph();
  } return days.filter((x) => x.t).length - before;
}
async function takeDay(node, signal) {
  if (sessionStorage.getItem('editor-cloud') && results[node.id]?.topic) return mark(node.id, 'done', results[node.id].note || ''); // the page has chosen already
  const today = dayOf(); let idea = pickIdea(readDays(node.values.list), today, true); if (!idea && node.values.refill) { await fillDays(node, signal); idea = pickIdea(readDays(node.values.list), today, true); render(); }
  if (!idea) throw new Error('Walang ideya sa Kalendaryo. Pindutin ang Punuin mula sa uso, o magsulat ng ideya.'); return keep(node.id, { topic: idea.t, day: idea.d, note: `${dayName(idea.d, today)}: ${idea.t.slice(0, 90)}${idea.t.length > 90 ? '…' : ''}` });
}
function daysField(node) {
  const box = make('div', '', 'idea-days'); const today = dayOf(); const list = readDays(node.values.list); const save = (next) => { node.values.list = writeDays(next); saveGraph(); }; const again = () => { states.delete(node.id); render(); }; const press = (text, act, className = '') => { const b = Object.assign(make('button', text, className), { type: 'button', disabled: Boolean(stop) }); b.addEventListener('click', act); return b; };
  const shown = list.filter((x) => x.d >= today || !x.done).slice(0, 31); const hidden = list.length - shown.length; const use = pickIdea(list, today, true);
  for (const x of shown) {
    const row = make('div', '', `idea-day${x === use ? ' now' : ''}${x.done ? ' done' : ''}`); const head = make('div'); const date = Object.assign(make('input'), { type: 'date', value: x.d, disabled: Boolean(stop) }); date.setAttribute('aria-label', 'Araw'); date.addEventListener('change', () => { if (!date.value || list.some((y) => y !== x && y.d === date.value)) { status(date.value ? 'May ideya na sa araw na iyon.' : 'Pumili ng araw.', true); date.value = x.d; return; } remember(); x.d = date.value; save(list); again(); });
    head.append(make('b', `${dayName(x.d, today)}${x.done ? ', tapos na' : x === use ? ', ito ang gagawin' : ''}`), date, press('×', () => { remember(); save(list.filter((y) => y !== x)); again(); })); head.lastChild.setAttribute('aria-label', `Alisin ang ideya sa ${dayName(x.d, today)}`);
    const text = Object.assign(make('textarea'), { value: x.t, maxLength: 400, rows: 3, disabled: Boolean(stop), placeholder: 'Isulat ang ideya' }); text.setAttribute('aria-label', `Ideya sa ${dayName(x.d, today)}`); text.addEventListener('focus', () => { text.before_ = JSON.stringify(graph); }); text.addEventListener('input', () => { x.t = text.value; delete x.done; const next = JSON.stringify(list.map((y) => ({ ...y, t: y.t || ' ' }))); node.values.list = next; saveGraph(); }); text.addEventListener('change', () => { if (text.before_) { past.push(text.before_); $('undo').disabled = false; } save(list); }); row.append(head, text); box.append(row);
  }
  if (!shown.length) box.append(make('small', 'Wala pang ideya. Punuin mula sa uso, o magdagdag ng sarili mo.')); if (hidden) box.append(make('small', `${hidden} natapos na araw ang nakatago.`));
  const row = make('div', '', 'actions'); row.append(press('Punuin mula sa uso', async () => {
    if (!free() || !await passwordReady()) return; remember(); const control = new AbortController(); row.querySelectorAll('button').forEach((b) => { b.disabled = true; }); try { const n = await fillDays(node, control.signal); states.delete(node.id); status(n ? `${n} ideya ang nailagay sa Kalendaryo. Basahin at baguhin kung gusto mo.` : 'Puno na ang mga araw. Alisin muna ang ideyang ayaw mo.'); } catch (error) { states.delete(node.id); status(error.message, true); } render();
  }, 'primary'), press('Magdagdag ng araw', () => { remember(); let d = today; while (list.some((x) => x.d === d)) d = later(d, 1); node.values.list = JSON.stringify([...list, { d, t: ' ' }]); saveGraph(); again(); })); box.append(row); return box;
}
async function writeScript(node, signal) {
  const old = results[node.id]; const holes = old?.scenes && !old.full && !isLong(node) && !/inayos mo/.test(old.note || '') && tooShort(node, old.scenes); // written before the length was watched
  if (old?.scenes && old.sign === scriptSign(node)) {
    if (!holes) return mark(node.id, 'done', 'Ginamit ulit ang naunang script');
    mark(node.id, 'now', 'Pinahahaba ang naunang script…'); let { scenes } = old; for (let k = 0; k < 2; k++) scenes = await fillUp(node, scenes, Number(node.values.seconds), signal); // the same story; without an answer of the AI it stays as it was
    if (scenes === old.scenes) return mark(node.id, 'done', 'Ginamit ulit ang naunang script'); return keep(node.id, { ...old, scenes, full: true, note: `${scenes.length} eksena, ${countWords(scenes)} salita, mga ${guessSeconds(node, scenes)} segundo. Pinahaba ang naunang script` });
  }
  mark(node.id, 'now', 'Isinusulat ang mga eksena…');
  let topic = topicOf(parentOf(graph, node.id)); const heroes = heroesFor(node); if (heroes) topic = `${topic.slice(0, 480)}\n${heroes}`;
  const { list } = mediaOf(node);
  if (list.length) {
    showWork(node.id, 'Tinitingnan ang mga upload mo…');
    try {
      const { seen, kind } = await askApi('pick', { ask: 'see', image: await sheetFor(list), count: list.length }, signal);
      const about = seen.map((s, i) => (s ? `${i + 1}. ${s}` : '')).filter(Boolean).join('; ');
      if (about) topic = `${topic.slice(0, heroes ? 720 : 480)}\nThe scenes show these pictures of the owner in this order, so let the words fit them: ${about}${kind ? `. The mood: ${kind}` : ''}`.slice(0, 900);
    } catch (error) { if (signal.aborted) throw error; console.warn(error); } // the script is good without it
    showWork(node.id, 'Isinusulat ang mga eksena…');
  }
  const order = { topic, to: node.values.to, way: node.values.way || '', content: node.values.content || ancestors(graph, node.id).find((n) => n.type === 'prompt')?.values.content || '', drama: dramaOf(node) || ancestors(graph, node.id).find((n) => n.type === 'prompt')?.values.drama || '', ...(talks(node) && { talk: true }), ...(wantsPeople(node) && { real: true }), ...(wantsFaces(node) && { faces: true }) };
  if (isLong(node)) return writeLong(node, order, signal);
  const seconds = Number(node.values.seconds); const count = Math.round(seconds / 6);
  const { scenes: first, people, hook } = await patient(node, signal, () => askStory({ ...order, seconds, words: wordsNeeded(node, seconds, count) / count }, signal));
  const firm = await mended(node, first, { ...order, seconds }, signal); let scenes = firm ? firm.scenes : first; const enough = firm?.story && countWords(scenes) >= wordsNeeded(node, seconds, scenes.length) * 0.66; /* a whole story is not stretched: that is where lines lost their end */ for (let k = 0; k < 2 && !enough; k++) scenes = await fillUp(node, scenes, seconds, signal); // too few words become holes between the scenes
  const top = await strongLine(node, scenes, hook, signal); const tidy = withoutSlop(top.scenes);
  return keep(node.id, { sign: scriptSign(node), full: true, scenes: tidy.scenes, ...(top.hook && { hook: top.hook }), ...(people && { people }), note: `${scenes.length} eksena, ${countWords(scenes)} salita, mga ${guessSeconds(node, scenes)} segundo${top.note}${tidy.fixed ? `. Inayos ang ${tidy.fixed} gasgas o ulit` : ''}${firm ? `. Binasa ulit at inayos${firm.was > firm.now ? `: ${firm.was} mahinang bahagi, ngayon ${firm.now || 'wala na'}` : ''}` : ''}` });
}
// A short story is read once more, against the seconds at which viewers of the channel leave. Null: it stays as it is.
async function mended(node, first, { topic, to, seconds, content, way, talk, real, faces }, signal) {
  if (talk || real || faces || seconds > 90) return null;
  try { showWork(node.id, 'Binabasa ulit at pinalalakas ang script…'); const got = await patient(node, signal, () => askStory({ mend: first.map(({ say, draw }) => ({ say, draw })), topic, to, seconds, content, way, words: Math.round(wordsNeeded(node, seconds, first.length)) }, signal), undefined, 3); return got.scenes ? { ...got, scenes: got.scenes.map(({ of, ...s }) => ({ ...first[of], ...s })) } : null; } catch (error) { if (signal.aborted) throw error; console.warn(error); return null; }
}
// The first sentence decides whether anybody stays, so five others are tried against it. The old one stays when none is clearly better.
async function strongLine(node, scenes, hook, signal) {
  const same = { scenes, hook, note: '' }; if (!node.values.first || !scenes.length || /["“]/.test(scenes[0].say)) return same;
  try { showWork(node.id, 'Hinihigpitan ang unang linya…'); const got = await askApi('post', { kind: 'first', to: node.values.to === 'en' ? 'en' : 'tl', lines: scenes.map((s) => s.say), hook: hook || '' }, signal); if (!got.say || !scenes[0].say.startsWith(got.old)) return { ...same, note: '. Pinanatili ang unang linya, dahil malakas na' }; return { scenes: scenes.map((s, i) => (i ? s : { ...s, say: `${got.say} ${s.say.slice(got.old.length).trim()}`.trim() })), hook: got.hook || hook, note: `. Pinalakas ang unang linya: ${got.now} sa 10, dati ${got.was}` }; } catch (error) { if (signal.aborted) throw error; console.warn(error); return same; }
}
// A long script: first the plan, then one part after another. What is written stays when the free AI has to rest.
async function writeLong(node, order, signal) {
  const of = Math.ceil(Number(node.values.seconds) / 180); const sign = scriptSign(node);
  const draft = results[node.id]?.draft?.sign === sign ? results[node.id].draft : { sign, plan: null, scenes: [] };
  const words = Math.round(14.5 * rateOf(node)); // a faster narrator needs more words
  const save = async () => { results[node.id] = { draft }; await saveResults(); };
  if (of > 1 && !draft.plan) { showWork(node.id, `Pinaplano ang ${of} bahagi…`); draft.plan = await patient(node, signal, () => askStory({ ...order, parts: of }, signal), undefined, 5); await save(); }
  while (draft.scenes.length < of) {
    const n = draft.scenes.length; showWork(node.id, `Isinusulat ang bahagi ${n + 1} ng ${of}…`, null, (n + 0.3) / of);
    const part = of > 1 ? { n: n + 1, of, now: draft.plan.parts[n], next: draft.plan.parts[n + 1] || '', people: draft.plan.people, before: draft.scenes.at(-1)?.slice(-2).map((s) => s.say).join(' ') || '' } : null;
    const { scenes, people, hook } = await patient(node, signal, () => askStory({ ...order, seconds: 180, words, part }, signal), undefined, 5);
    draft.people = [...(draft.people || []), ...(people || []).filter((p) => !(draft.people || []).some((q) => q.name === p.name))];
    if (!n) draft.hook = hook; draft.scenes.push(await fillUp(node, scenes.slice(0, PART), 180, signal)); await save();
  }
  const { scenes } = withoutSlop(draft.scenes.flat());
  return keep(node.id, { sign, scenes, ...(draft.hook && { hook: draft.hook }), ...(draft.people?.length && { people: draft.people }), cuts: draft.scenes.map((l) => l.length), ...(draft.plan?.titles && { titles: draft.plan.titles }), note: `${scenes.length} eksena sa ${of} bahagi` });
}
const isTagalog = (node) => ancestors(graph, node.id).some((n) => n.type === 'script' && n.values.to === 'tl');
const wantsGoogle = (n) => ['tts', 'dub', 'cast'].includes(n.type) || (n.type === 'narrator' && needsGoogle(narratorOf(n.values).voice, n.values.language !== 'en')) || (n.type === 'voice' && needsGoogle(n.values.who, true)) || (n.type === 'myvoice' && n.values.how === 'like' && isTagalog(n)); // the free Tagalog voices
// The free key of Google is asked before the work starts. In the cloud there is nobody to ask: those voices came along.
async function voicesReady(ready) {
  if (sessionStorage.getItem('editor-cloud')) return true;
  for (const n of ready) if (n.type === 'narrator' && n.values.who === 'eleven') { if (!await elevenReady() || !pickedOf(n.values.eleven)) { openNode(n.id); status('Pumili ng boses sa ElevenLabs, o ng ibang narrator.', true); return false; } } else if (wantsGoogle(n) && !await voiceReady(n.type === 'myvoice' ? 'like' : n.type === 'narrator' ? narratorOf(n.values).voice : n.values.who || n.values.voice || n.values.narrator, true)) { status('Ilagay ang libreng Google key, o pumili ng ibang boses.', true); return false; }
  return true;
}
// The speech node: ready settings, and the first line to listen to without a run.
function speechKeys(node) {
  const row = make('div', '', 'actions');
  for (const [name, values] of PRESETS) {
    const now = mannerOf(node.values);
    const b = Object.assign(make('button', name), { type: 'button', disabled: Boolean(stop) });
    b.setAttribute('aria-pressed', now.speed === values.speed && now.hard === values.hard);
    b.addEventListener('click', () => { past.push(JSON.stringify(graph)); node.values.speed = String(values.speed); node.values.hard = String(values.hard); saveGraph(); render(); });
    row.append(b);
  }
  const source = results[parentOf(graph, node.id)?.id]?.scenes?.find((s) => s.audio);
  const hear = Object.assign(make('button', 'Pakinggan'), { type: 'button', disabled: Boolean(stop) || !source });
  hear.addEventListener('click', async () => {
    hear.disabled = true;
    try {
      const made = await deliver(await sound(source.audio), node.values);
      URL.revokeObjectURL(trial.src);
      trial.src = URL.createObjectURL(toWav(made.getChannelData(0)));
      await trial.play();
    } catch (error) { console.warn(error); status(`Hindi mapakinggan: ${error.message}`, true); }
    hear.disabled = false;
  });
  row.append(hear);
  return source ? [row] : [row, make('p', 'Mapapakinggan ito kapag may nagawa nang boses.')];
}
const trial = new Audio();
// The voices that come in, faster and firmer. The words and the scenes stay the same.
async function makeSpeech(node, signal) {
  const { scenes, who } = results[parentOf(graph, node.id).id];
  const manner = mannerOf(node.values);
  const sign = JSON.stringify([manner, scenes.map((s) => [s.say, s.take, s.voiceSeconds])]);
  if (results[node.id]?.sign === sign) return mark(node.id, 'done', results[node.id].note);
  const next = [];
  for (const [i, s] of scenes.entries()) {
    signal.throwIfAborted();
    showWork(node.id, `Boses ${i + 1} sa ${scenes.length}`, null, i / scenes.length);
    if (!s.audio) { next.push(s); continue; }
    const made = await deliver(await sound(s.audio), manner);
    next.push({ ...s, audio: toWav(made.getChannelData(0)), voiceSeconds: made.duration, take: Date.now() + i });
  }
  const spoken = next.filter((s) => s.audio);
  if (!spoken.length) throw new Error('Walang boses na pumasok sa Speed speech.');
  const rate = pace(spoken.map((s) => s.say).join(' '), spoken.reduce((n, s) => n + s.voiceSeconds, 0));
  return keep(node.id, { who, sign, scenes: next, note: `Bilis ${manner.speed}%, tigas ${manner.hard}%. Mga ${rate} salita bawat minuto` });
}
// Text to speech with the free voices of AI Studio. What was made stays as long as the words and the voice are the same: the free share of a day is small.
const TRY = { tl: 'Magandang araw! Ganito ang magiging tunog ko sa video mo.', en: 'Hello! This is how I will sound in your video.' };
const tried = new Map();
function ttsKeys(node) {
  const { voice, mood, language, manner, eleven, age } = node.type === 'narrator' ? narratorOf(node.values) : node.values;
  const hear = Object.assign(make('button', 'Pakinggan ang boses'), { type: 'button', disabled: Boolean(stop) });
  hear.addEventListener('click', async () => {
    if (voice === 'eleven' ? !await elevenReady() : !await voiceReady(voice, true)) return; if (voice === 'eleven' && !eleven) return void status('Pumili muna ng boses sa ElevenLabs.', true);
    hear.disabled = true;
    hear.textContent = 'Ginagawa…';
    try {
      const key = JSON.stringify([voice, eleven, mood, language, manner, age, voice === 'like' && Date.now()]);
      if (!tried.has(key)) { const [made] = manner ? await narrate([TRY[language]], { voice, mood, language, manner, eleven, age }) : await speakLines([TRY[language]], { voice, mood, language }); tried.set(key, URL.createObjectURL(toWav(made.getChannelData(0)))); }
      trial.src = tried.get(key);
      await trial.play();
    } catch (error) { console.warn(error); status(error.message, true); }
    hear.disabled = false;
    hear.textContent = 'Pakinggan ang boses';
  });
  const row = make('div', '', 'actions');
  row.append(hear);
  if (node.type === 'narrator' && ['eleven', 'phone', 'like'].includes(node.values.who)) return [row, ...(node.values.who === 'eleven' ? [make('p', 'Gumagamit ng credits ng ElevenLabs mo ang bawat basa. Hindi na inuulit ang basa hangga’t pareho ang script at boses.')] : [])];
  return [row, make('p', `Libre ang AI Studio pero kaunti lang bawat araw. Isang request ang bawat boses sa isang takbo${node.type === 'tts' && node.values.second ? ', kaya dalawa ito' : ''}. ${node.type === 'tts' && node.values.second ? 'Lagyan ng A: at B: ang simula ng linya para pumili kung sino ang magsasalita.' : ''}`)];
}
// The lines as the narrator reads them, already as fast and as firm as he is.
async function narrate(lines, { voice, mood, language, manner, eleven, age }, { signal, tell = () => {} } = {}) {
  if (voice === 'eleven' && (!elevenKey() || !eleven)) throw new Error('Ikonekta ang ElevenLabs sa Narrator at pumili ng boses.'); const made = voice === 'eleven' ? await Promise.all((await elevenLines(lines, eleven, { signal, tell, language })).map(sound)) : voice === 'like' ? await Promise.all((await readLines(lines, 'like', { tagalog: language !== 'en', hard: manner.hard, signal })).map(sound)) : await speakLines(lines, { voice, mood, language }, { hard: manner.hard, signal, tell });
  return Promise.all(made.map(async (b) => { const said = await deliver(b, mannerOf(manner)); return age === 'bata' ? changeVoice(said, 'bata') : said; }));
}
const READING = 2; // another number makes the voices anew: the first ones could have the order to the voice in them
async function makeTts(node, signal) { // the Narrator node too
  const tells = node.type === 'narrator'; const values = tells ? narratorOf(node.values) : node.values;
  const parent = parentOf(graph, node.id);
  const own = values.text.trim() || (TYPES[parent.type].out === 'idea' ? topicOf(parent) : '');
  const given = own ? splitScript(own, 150).map((say) => ({ say, picture: say, motion: '' })) : results[parent.id]?.scenes;
  if (!given?.length) throw new Error('Walang babasahin ang Text to speech. Isulat ang sasabihin, o ikabit ito sa Script.');
  const hard = hardAfter(node);
  const sign = JSON.stringify([READING, values.voice, values.second, values.mood, values.language, levelOf(hard), given.map((s) => s.say), ...(tells ? [values.manner, values.eleven || loadVoice()?.at, ...(values.age ? [values.age] : [])] : [])]);
  if (results[node.id]?.scenes?.every((s) => s.audio) && (results[node.id].sign === sign || sessionStorage.getItem('editor-cloud'))) return mark(node.id, 'done', results[node.id].note);
  mark(node.id, 'now', 'Ginagawa ang boses…');
  const lines = own && values.second ? own.split(/\n+/).map((l) => l.trim()).filter(Boolean) : given.map((s) => s.say); // a conversation goes line by line
  const base = own && values.second ? lines.map((say) => ({ say, picture: say, motion: '' })) : given;
  const tell = (say) => showWork(node.id, say, null, 0.5); const made = tells ? await narrate(lines, values, { signal, tell }) : await speakLines(lines, values, { hard, signal, tell });
  const { parted } = await import('./tts.js');
  const said = parted(lines, values.second);
  const scenes = base.map((s, i) => ({ ...s, say: said[i].say, audio: toWav(made[i].getChannelData(0)), voiceSeconds: made[i].duration, own: false, take: Date.now() + i }));
  return keep(node.id, { sign, who: values.voice, scenes, note: `${scenes.length} linya ang may boses${values.second ? ', dalawang boses' : ''}` });
}
// A narrator and the characters, each with a voice of their own. One request for each voice; what was read stays as long as its words and its voice are the same.
async function makeCast(node, signal) {
  const { values } = node; const given = results[parentOf(graph, node.id).id]?.scenes; const before = results[node.id] || {};
  if (!given?.length) throw new Error('Walang script para sa mga tauhan. Ikabit ito sa Script.');
  const hard = hardAfter(node); const voiced = characters().filter((c) => c.voice).map((c) => [c.name, c.voice]); const sign = JSON.stringify([values, levelOf(hard), given.map((s) => s.say), ...(voiced.length ? [voiced] : [])]);
  if (before.scenes?.every((s) => s.audio) && (before.sign === sign || sessionStorage.getItem('editor-cloud'))) return mark(node.id, 'done', before.note);
  mark(node.id, 'now', 'Tinitingnan kung sino ang nagsasalita…');
  // Who says what. In a long video the people of the parts before keep their names and voices.
  const words = JSON.stringify(given.map((s) => s.say)); let { lines, people = [] } = before.words === words ? before : { people: piece?.n ? before.people || [] : [] }; let plainly = false;
  if (!lines) {
    lines = [];
    for (let i = 0; i < given.length; i += 12) {
      const some = given.slice(i, i + 12).map((s) => s.say); let got = { people: [], lines: [] };
      try { got = await patient(node, signal, () => askStory({ cast: some, known: people, to: values.language }, signal)); } catch (error) { if (signal.aborted) throw error; console.warn(error); plainly = true; }
      lines.push(...some.map((say, k) => got.lines[k] || splitQuotes(say))); people = [...people, ...got.people.filter((p) => !people.some((q) => q.name === p.name))];
    }
    for (const { by } of lines.flat()) if (by !== NARRATOR && !people.some((p) => p.name === by)) people.push(guessPerson(by));
  }
  const kept = piece?.n ? before.voices || {} : {}; const own = voicesOf(people.map((p) => p.name)); const voices = giveVoices(lines, people, { narrator: values.narrator, chosen: { ...kept, ...own, ...readChosen(values.people) }, most: Number(values.most) }); voices[NARRATOR] = values.narrator;
  // The same voice for two people is one request.
  const flat = lines.flatMap((parts, scene) => parts.map((p) => ({ ...p, scene, voice: voices[p.by] }))); const groups = [...new Set(flat.map((p) => (p.by === NARRATOR ? NARRATOR : p.voice)))]; const sounds = {};
  for (const [g, id] of groups.entries()) {
    const mine = flat.filter((p) => (id === NARRATOR ? p.by === NARRATOR : p.by !== NARRATOR && p.voice === id)); const names = [...new Set(mine.map((p) => p.by))]; const voice = mine[0].voice;
    const manner = id === NARRATOR ? [orderFor(values.mood), levelOf(hard) && !values.mood ? 'firm and clear' : ''].filter(Boolean).join(', ') || 'a storyteller' : `a character in a drama who really talks to somebody, with the feeling of the words${names.length === 1 && people.find((p) => p.name === names[0])?.how ? `; ${people.find((p) => p.name === names[0]).how}` : ''}`;
    const key = JSON.stringify([voice, manner, values.language, mine.map((p) => p.text)]); let made = before.sounds?.[key];
    if (!made) {
      showWork(node.id, `Boses ni ${names.join(' at ')} (${g + 1} ng ${groups.length})`, null, (g + 0.4) / groups.length);
      const { rate, parts } = await patient(node, signal, () => speakTagalog(mine.map((p) => p.text), voice, signal, true, manner, values.language === 'en'));
      made = parts.map((p) => toWav(bufferOf(p, rate).getChannelData(0)));
    }
    sounds[key] = made; await Promise.all(mine.map(async (p, i) => { const child = values.kids && p.by !== NARRATOR && (people.find((q) => q.name === p.by)?.age === 'bata' || childNamed(p.by)); p.audio = child ? toWav((await changeVoice(await sound(made[i]), 'bata')).getChannelData(0)) : made[i]; }));
    results[node.id] = { ...results[node.id], words, lines, people, voices, sounds: { ...before.sounds, ...sounds } }; // what is read stays when a later one fails
  }
  const scenes = [];
  for (const [i, s] of given.entries()) {
    const mine = flat.filter((p) => p.scene === i); const { blob, seconds } = joinLines(await Promise.all(mine.map(async (p) => ({ text: p.text, buffer: await sound(p.audio) }))));
    scenes.push({ ...s, say: mine.map((p) => p.text).join(' '), audio: blob, voiceSeconds: seconds, own: false, take: Date.now() + i });
  }
  return keep(node.id, { sign, who: values.narrator, words, lines, people, voices, sounds, scenes, note: `Narrator at ${people.length} tauhan: ${people.map((p) => p.name).join(', ') || 'walang nagsasalitang tauhan sa script'}.${plainly ? ' Hinati ayon sa panipi, dahil abala ang AI.' : ''}` });
}
// A voice over on a video that is there already.
async function dubVideo(node, bench, signal) {
  const { ed } = bench;
  const { values } = node;
  if (sessionStorage.getItem('editor-cloud')) return mark(node.id, 'skip', 'Nilaktawan: nasa device mo lang ang Google key, kaya sa phone o PC ito gumagana');
  try {
    const text = values.text.trim() || ed.captions.map((c) => c.map((w) => w.word).join(' ')).join(' ');
    const lines = splitScript(text, 180);
    if (!lines.length) throw new Error('Isulat ang sasabihin, o maglagay ng Captions bago ito.');
    const manner = mannerOf(values);
    const made = await speakLines(lines, values, { hard: manner.hard, signal, tell: (say) => showWork(node.id, say, null, 0.5) });
    const parts = await Promise.all(made.map(async (buffer, i) => ({ text: lines[i], buffer: await deliver(buffer, manner) })));
    const { blob, words, seconds } = joinLines(parts, 0, manner.hard);
    await ed.narrate(blob, 0, 'Text to speech', values.captions ? groupWords(words.filter((w) => w.start < ed.player.duration), 4) : null);
    ed.commit();
    await bench.saved();
    const over = seconds - ed.player.duration;
    return mark(node.id, 'done', `${lines.length} linya, mga ${pace(text, seconds)} salita bawat minuto${over > 0.5 ? `. Sobra ng ${over.toFixed(1)}s sa video, paikliin ang salita` : ''}`);
  } catch (error) {
    if (signal.aborted) throw error;
    console.warn(error);
    return mark(node.id, 'bad', error.message);
  }
}
// How firm the voice has to read already: the Speed speech node after it says so.
const hardAfter = (node) => { const next = childrenOf(graph, node.id).find((n) => n.type === 'speech'); return next ? mannerOf(next.values).hard : 0; };
async function makeVoices(node, signal) {
  const copies = node.type === 'myvoice';
  // Another sample is another voice. In the cloud there is no sample, only what was made with it.
  const hard = hardAfter(node);
  const spoken = copies ? ((await sampleNow()) ? `${node.values.how} ${heard().at}` : results[node.id]?.who || node.values.how) : needsGoogle(node.values.who, true) ? `${node.values.who} b${READING}` : node.values.who;
  const who = levelOf(hard) && spoken !== 'ako' && !sessionStorage.getItem('editor-cloud') ? `${spoken} matigas ${levelOf(hard)}` : results[node.id]?.who?.startsWith(`${spoken} matigas`) && sessionStorage.getItem('editor-cloud') ? results[node.id].who : spoken;
  const { scenes } = results[parentOf(graph, node.id).id];
  const before = results[node.id]?.who === who ? results[node.id].scenes : [];
  // Lines that did not change keep their sound.
  const next = scenes.map((s) => {
    const same = before.find((b) => b.audio && b.say === s.say);
    return { ...s, audio: same?.audio ?? null, voiceSeconds: same?.voiceSeconds ?? 0, own: who === 'ako', take: same?.take ?? 0 };
  });
  const save = (list) => { const n = list.filter((s) => s.audio).length; return keep(node.id, { who, scenes: list, note: `${n} sa ${list.length} eksena ang may boses` }); };
  if (next.every((s) => s.audio)) return save(next);
  if (who === 'ako') {
    mark(node.id, 'now', 'Hinihintay ang boses mo…');
    const done = await recordScenes(next, signal);
    if (!done) { stop(); throw new Error('Itinigil.'); }
    return save(done);
  }
  mark(node.id, 'now', 'Ginagawa ang boses…');
  const tagalog = isTagalog(node);
  const rest = next.filter((s) => !s.audio);
  await patient(node, signal, () => readLines(rest.filter((s) => !s.audio).map((s) => s.say), copies ? node.values.how : node.values.who, {
    tagalog, signal, hard,
    onStep: (i) => showWork(node.id, `Boses ${next.length - rest.length + i + 1} sa ${next.length}`, null, (i + 0.5) / rest.length),
    async onLine(i, audio) {
      const scene = next.filter((s) => !s.audio)[0];
      Object.assign(scene, { audio, voiceSeconds: await measure(audio), take: Date.now() });
      results[node.id] = { who, scenes: next.filter((s) => s.audio) }; // what is done stays when a later one fails
    },
  }));
  return save(next);
}
// AI pictures that move. Few of them, and each is kept, so another run pays only for what changed.
async function moveScenes(node, every, sign, signal, mine, lens = () => {}) { // mine: films from the upload of the owner, for some of the scenes
  const scenes = every.filter((_, i) => !mine[i]);
  if (!falKey()) throw new Error('Kailangan ng API key ng fal.ai. Ilagay ito sa Settings, AI key at gastos.');
  const { shape } = node.values;
  const lengths = scenes.map((s) => secondsFor(s, 26));
  const share = shareOut(scenes.length, lengths.reduce((a, b) => a + b, 0));
  const before = results[node.id]?.stills || {};
  const nameOf = (i) => `${shape} ${scenes[share[i]].picture}`;
  const names = [...new Set(scenes.map((_, i) => nameOf(i)))];
  const lack = names.filter((name) => !before[name]).length * PRICE.image;
  if (!may(lack)) throw new Error(overLimit());
  const stills = Object.fromEntries(names.filter((name) => before[name]).map((name) => [name, before[name]]));
  mark(node.id, 'now', lack ? `Gumagawa ng larawan (mga ${dollars(lack)})…` : 'Pinagagalaw ang mga larawan…');
  const clips = [];
  for (const [i, scene] of scenes.entries()) {
    const name = nameOf(i);
    if (!stills[name]) {
      showWork(node.id, `Larawan ${names.indexOf(name) + 1} sa ${names.length}`, null, i / scenes.length);
      stills[name] = await askPicture(scenes[share[i]].picture, shape, { style: 'film', signal });
      results[node.id] = { stills }; // paid, so it stays when something later fails
    }
    lens(every.indexOf(scene));
    const again = share.slice(0, i).filter((lead) => lead === share[i]).length;
    const video = await movingPicture(stills[name], shape, lengths[i], i, again, (picture, part) => showWork(node.id, `Eksena ${i + 1} sa ${scenes.length}, ${Math.round(part * 100)}%`, picture, (i + part) / scenes.length), () => signal.aborted);
    if (!video) throw new Error('Itinigil.');
    clips.push({ ...scene, video });
  }
  const paid = clips.length; every.forEach((s, i) => { if (mine[i]) clips.splice(i, 0, { ...s, video: mine[i] }); });
  return keep(node.id, { sign, clips, stills, note: `${paid} clip mula sa ${names.length} larawan${lack ? `, mga ${dollars(lack)}` : ''}` });
}
// Scenes that look like a film with real people: the faces first, then every scene with them. show 'aivideo': the picture comes alive at fal.ai.
async function dramaScenes(node, scenes, mine, signal, style, lens = () => {}) {
  const { shape, show } = node.values; const before = results[node.id] || {}; const stills = { ...before.stills }; const out = []; let why = ''; let moved = 0; let spentOn = 0;
  const script = ancestors(graph, node.id).find((n) => n.type === 'script'); const people = (script && (results[script.id]?.whole || results[script.id])?.people) || [];
  const free = show !== 'aivideo' || Boolean(cfKey()); const step = piece ? 2 : 1; const two = scenes.length <= 12 && !piece && show !== 'aivideo';
  let faces = before.faces || [];
  try { faces = people.length ? await portraits(people, faces, { free, signal, tell: (say, part) => showWork(node.id, say, null, part) }) : []; } catch (error) { if (signal.aborted) throw error; console.warn(error); why = error.message; faces = []; }
  const save = () => { results[node.id] = { ...results[node.id], faces, stills }; }; save();
  for (const [i, scene] of scenes.entries()) {
    if (mine[i]) continue;
    lens(i);
    const lead = scenes[Math.floor(i / step) * step]; const name = JSON.stringify([style, shape, two, lead.picture, faces.map((f) => f.name)]);
    if (!stills[name] && !why) {
      showWork(node.id, `AI larawan para sa eksena ${i + 1} ng ${scenes.length}`, null, i / scenes.length);
      try { stills[name] = await patient(node, signal, () => picturesOf(lead, faces, { style, shape, two, free, signal })); save(); } catch (error) { if (signal.aborted) throw error; console.warn(error); why = error.message; }
    }
    if (!stills[name]) continue;
    const seconds = Math.min(secondsFor(scene, 26), secondsOf(scene) + 0.1); const onFrame = (picture, part) => showWork(node.id, `Eksena ${i + 1} ng ${scenes.length}, ${Math.round(part * 100)}%`, picture, (i + part) / scenes.length);
    if (show === 'aivideo' && i % step === 0) {
      const key = `${name} ${scene.motion}`; let clip = before.moves?.[key] || results[node.id].moves?.[key];
      if (!clip && !spentOn) try { clip = await alive(stills[name][0], `${scene.motion} Natural acting, subtle movement of face and hands, film camera.`.slice(0, 700), { shape, signal, tell: (say) => showWork(node.id, `${say} ${i + 1} ng ${scenes.length}`, null, i / scenes.length) }); results[node.id] = { ...results[node.id], moves: { ...results[node.id].moves, [key]: clip } }; await saveResults(); } catch (error) { if (signal.aborted) throw error; console.warn(error); spentOn = 1; why = error.message; } // one refusal is enough: nothing more is ordered
      if (clip) { out[i] = await filmFrom([clip], { shape, seconds, numbers: [i], again: [0] }, onFrame, () => signal.aborted); moved++; }
    }
    out[i] ||= await stillFilm(stills[name], { shape, seconds, number: i + (i % step) * 3 }, onFrame, () => signal.aborted);
    if (!out[i]) throw new Error('Itinigil.');
  }
  return { out, stills, faces, moves: results[node.id].moves, moved, why };
}
// A minute is a minute: the narrator reads a little faster or slower, and what is still missing becomes short rests between the scenes.
const REST = 0.4; // the longest rest between two scenes with a voice: with more, the narrator seems to stop again and again
async function toLength(node, given, want, signal) {
  const sum = (list) => list.reduce((n, s) => n + secondsOf(s), 0); if (!want) return { scenes: given, total: sum(given) };
  let scenes = given; const n = given.length; const voice = given.reduce((v, s) => v + (s.voiceSeconds || 0), 0); const room = want - n * 0.3;
  const speed = given.every((s) => s.audio) && voice ? Math.min(128, Math.max(92, Math.ceil((voice / room) * 100))) : 100;
  if (speed !== 100 && !(speed < 100 && sum(given) > want * 0.985)) {
    const key = JSON.stringify([speed, given.map((s) => [s.say, s.take, s.voiceSeconds])]); const before = results[node.id]?.tempo;
    if (before?.key === key) scenes = given.map((s, i) => ({ ...s, ...before.list[i] })); else {
      mark(node.id, 'now', `Isinasakto sa ${Math.round(want)} segundo…`); const list = [];
      for (const s of given) { signal.throwIfAborted(); const made = await deliver(await sound(s.audio), { speed, hard: 0 }); list.push({ audio: toWav(made.getChannelData(0)), voiceSeconds: made.duration }); }
      results[node.id] = { ...results[node.id], tempo: { key, list } }; scenes = given.map((s, i) => ({ ...s, ...list[i] }));
    }
  }
  const spoken = sum(scenes); const rest = Math.min(scenes.every((s) => s.audio) ? REST : 2.2, Math.max(scenes.every((s) => s.audio) ? -0.2 : -0.22 * (spoken / n), (want - spoken) / n));
  if (Math.abs(rest) > 0.004) scenes = scenes.map((s) => ({ ...s, rest: Math.round(rest * 1000) / 1000 }));
  return { scenes, total: sum(scenes) };
}
// The place, the things, the hour and the weather that the owner chose, for every way to make a scene: drawn, 3D, AI picture or film.
async function withSet(node, scenes) {
  const { place, props, time, weather } = node.values; if (!place && !props.trim() && !time && !weather) return scenes;
  await loadArt(); const things = props.split(/[,\n]+/).map((t) => t.trim()).filter(Boolean).slice(0, 4); const show = things.map(thingOf).filter(Boolean);
  const words = [place && `Setting: ${IN_ENGLISH[place] || PLACES[place]}, Philippines`, time && { day: 'daytime', sunset: 'sunset', night: 'at night' }[time], weather && weather !== 'clear' && weather, things.length && `clearly visible: ${things.join(', ')}`].filter(Boolean).join('; ');
  return scenes.map((s) => ({ ...s, picture: `${s.picture || s.say}. ${words}`.slice(0, 800), ...(s.find && place && { find: `${s.find} ${IN_ENGLISH[place]?.split(' ').at(-1) || ''}`.trim() }), ...(s.view2 && { view2: `${s.view2}. ${words}`.slice(0, 300) }), set: undefined, draw: { ...(s.draw || {}), ...(place && { place, fixed: true }), ...(time && { time, fixed: true }), ...(weather && { weather }), show: [...new Set([...show, ...(s.draw?.show || [])])].slice(0, 4) } }));
}
// The thrill of the scenes, by where they stand in the story.
const powerOf = (node) => ({ thrill: 1, soft: 0.4 }[node.values.thrill] || 0);
async function drawScenes(node, signal) {
  setClear(drawSize(node));
  try { return await makeScenes(node, signal); } finally { setLens(null); setClear(720); }
}
// How clear the video of this node will be: what was chosen in its Export. A size at which this device was cut off twice today is not tried again until tomorrow.
function wantSize(node) {
  const line = [node, ...ancestors(graph, node.id), ...graph.nodes.filter((n) => n.type === 'export' && ancestors(graph, n.id).includes(node))]; const size = Math.max(720, ...line.filter((n) => n.type === 'export').map((n) => Number(n.values.size) || 1080)); if (!line.some((n) => n.type === 'export')) return 1080;
  let cut = null; try { cut = JSON.parse(localStorage.getItem('export-cut')); } catch { /* never cut */ } const most = cut && cut.n >= 2 && Date.now() - cut.at < 864e5 ? { 2160: 1440, 1440: 1080 }[cut.size] || 720 : 2160; return Math.min(size, most);
}
const drawSize = (node) => { const { clear } = node.values; if (clear === 'fast') return 720; if (clear === '1') return 1080; return sessionStorage.getItem('editor-cloud') ? 720 : wantSize(node); };
// The films on the way to the last one are at most Full HD: only the one that is uploaded takes the time of 4K.
const isLastFilm = (node) => !graph.nodes.some((n) => ['finish', 'flop'].includes(n.type) && isReady(graph, n) && ancestors(graph, n.id).includes(node));
function sharpen(bench, node, full = isLastFilm(node)) { const want = wantSize(node); if (piece) return; const size = full ? want : Math.min(want, 1080); bench.ed.set({ exportSize: String(size), quality: size > 720 && !sessionStorage.getItem('editor-cloud') ? '12' : '8' }); }
const DRAWN_AS = 'mga tauhan 46 '; // another one when the drawings have changed, so that films of the old look are made anew
async function makeScenes(node, signal) {
  const given = results[parentOf(graph, node.id).id].scenes;
  const script = ancestors(graph, node.id).find((n) => n.type === 'script'); const want = script ? Number(script.values.seconds) * (piece ? given.length / piece.all : 1) : 0;
  const closes = !piece || piece.from + given.length >= piece.all; const { scenes: timed, total: spoken } = await toLength(node, given, closes && want > 14 ? want - TAIL : want, signal); const total = spoken + (closes ? TAIL : 0); const set = await withSet(node, timed); const scenes = closes ? withTail(set) : set; // the last word is not cut off
  const short = want && Math.abs(total - want) > want * 0.05 ? `. Mga ${Math.round(total)} segundo lang, dahil ${total < want ? 'maikli' : 'mahaba'} ang script. Pindutin ang Gumawa ng bago sa Script` : `, ${Math.round(total)} segundo`;
  // The words too: a new script from the same settings needs new pictures.
  const { list, mix } = mediaOf(node);
  const { show } = node.values;
  const hero = heroOf(node.values, results[ancestors(graph, node.id).find((n) => n.type === 'script')?.id]?.scenes || given); const sign = `${DRAWN_AS}${hero.includes('|') ? `${hero} ` : ''}${drawSize(node)} ` + signOf(graph, node) + JSON.stringify(scenes) + (list.length ? `${mix} ${keyOf(list)}` : ''); // a sound is told apart by its take
  if (results[node.id]?.clips && results[node.id].sign === sign) return mark(node.id, 'done', 'Ginamit ulit ang naunang animation');
  const power = powerOf(node); const real3d = !show && LIT.includes(node.values.style); const lit = !show && LIT.includes(node.values.style) && choiceOf(node.values, darkStory(scenes, script)); setEngine(lit || null); const angleAt = (i) => angleOf(node.values.angle, (piece?.from || 0) + i, piece?.all || scenes.length);
  // Over every finished frame: the angle (in a 3D world the camera itself stands there), the light, and the thrill.
  const lens = (i) => { const seconds = secondsFor(scenes[i], 26); const over = [(!real3d || mine[i] !== undefined || shares[i]?.length) && bendOf(angleAt(i) === 'mukha' && !show && node.values.style === 'komiks' && !shares[i]?.length ? '' : angleAt(i), { i, seconds }), (!lit || mine[i] !== undefined || shares[i]?.length) && lightOver(node.values.light), power && lensOf({ i: (piece?.from || 0) + i, n: piece?.all || scenes.length, seconds, power, calm: real3d && node.values.style !== 'piksel' && mine[i] === undefined && !shares[i]?.length }), scenes[i].last && ((ctx, w, h, t) => { const dark = Math.min(1, Math.max(0, (t - seconds + 0.6) / 0.5)); if (dark) { ctx.fillStyle = `rgba(4,5,10,${dark * 0.92})`; ctx.fillRect(0, 0, w, h); } })].filter(Boolean); setLens(over.length ? (...frame) => { for (const one of over) one(...frame); } : null); };
  const mine = [];
  const all = shareMedia(piece ? piece.all : scenes.length, list.length, mix); const shares = piece ? all.slice(piece.from, piece.from + scenes.length) : all;
  const times = {}; // how often each was shown
  if (piece) for (const k of all.slice(0, piece.from).flat()) times[k] = (times[k] || 0) + 1;
  if (list.length) mark(node.id, 'now', 'Inilalagay ang mga upload mo…');
  for (const [i, share] of shares.entries()) {
    if (!share.length) continue;
    lens(i);
    mine[i] = await filmFrom(share.map((k) => list[k]), { shape: node.values.shape, seconds: Math.min(secondsFor(scenes[i], 26), secondsOf(scenes[i])), numbers: share, again: share.map((k) => times[k] || 0) }, (picture, part) => showWork(node.id, `Upload mo sa eksena ${i + 1} ng ${scenes.length}, ${Math.round(part * 100)}%`, picture, (i + part) / scenes.length), () => signal.aborted);
    if (!mine[i]) throw new Error('Itinigil.');
    for (const k of share) times[k] = (times[k] || 0) + 1;
  }
  const by = []; let gone = '';
  if (show === 'tao') { // real people, one or two films for a scene
    mark(node.id, 'now', 'Naghahanap ng tunay na tao…');
    const used = new Set(piece?.n ? results[node.id]?.used || [] : []);
    for (const [i, scene] of scenes.entries()) {
      if (mine[i]) continue;
      showWork(node.id, `Naghahanap ng tunay na tao para sa eksena ${i + 1} ng ${scenes.length}`, null, i / scenes.length);
      const seconds = secondsFor(scene, 26); let found = { files: [], by: [] };
      lens(i);
      if (!gone) try { found = await filmsFor(scene, { shape: node.values.shape, seconds, who: node.values.who, local: script?.values.to !== 'en', used, signal }); } catch (error) { if (signal.aborted) throw error; if (error.status === 428) throw error; console.warn(error); gone = error.message; }
      if (!found.files.length) continue;
      try { mine[i] = await filmFrom(found.files, { shape: node.values.shape, seconds, numbers: found.files.map((_, k) => i + k), again: found.files.map(() => 0) }, (picture, part) => showWork(node.id, `Tunay na tao, eksena ${i + 1} ng ${scenes.length}, ${Math.round(part * 100)}%`, picture, (i + part) / scenes.length), () => signal.aborted); } catch (error) { if (signal.aborted) throw error; console.warn(error); continue; }
      if (!mine[i]) throw new Error('Itinigil.');
      by.push(...found.by);
    }
    // A scene for which nothing was found shows the one before it again, not a drawing between real people.
    scenes.forEach((_, i) => { mine[i] ||= mine[i - 1] || mine.find(Boolean); });
    if (!mine.some(Boolean)) throw new Error(gone || 'Walang nahanap na video ng tunay na tao. Baguhin ang script o ang paksa.');
    return keep(node.id, { sign, clips: scenes.map((s, i) => ({ ...s, video: mine[i] })), by, used: [...used], note: `${scenes.length} clip, ${by.length} video ng tunay na tao${gone ? `. Inulit ang ilan: ${gone}` : ''}${short}` });
  }
  if (show === 'flow') { // clips that the owner makes in Google Flow
    if (sessionStorage.getItem('editor-cloud')) throw new Error('Ikaw ang gumagawa ng clip sa Google Flow, kaya hindi ito kaya sa 24/7. Pindutin ang Simulan sa device mo.');
    const lack = scenes.map((_, i) => i).filter((i) => !mine[i]);
    if (lack.length) {
      mark(node.id, 'now', 'Hinihintay ang mga clip mula sa Google Flow…');
      const people = (script && (results[script.id]?.whole || results[script.id])?.people) || []; const { askClips } = await import('./gflow.js'); const { openFilm } = await import('./idea-media.js');
      const got = await askClips({ scenes: lack.map((i) => scenes[i]), needs: lack.map((i) => secondsOf(scenes[i])), people, shape: node.values.shape, signal, check: openFilm });
      signal.throwIfAborted(); if (!got) { stop(); throw new Error('Itinigil.'); }
      for (const [k, i] of lack.entries()) {
        lens(i);
        mine[i] = await filmFrom([got.list[k]], { shape: node.values.shape, seconds: Math.min(secondsFor(scenes[i], 26), secondsOf(scenes[i]) + 0.1), numbers: [i], again: [got.again[k]] }, (picture, part) => showWork(node.id, `Google Flow, eksena ${i + 1} ng ${scenes.length}, ${Math.round(part * 100)}%`, picture, (i + part) / scenes.length), () => signal.aborted);
        if (!mine[i]) throw new Error('Itinigil.');
      }
      by.push(got.many);
    }
    return keep(node.id, { sign, clips: scenes.map((s, i) => ({ ...s, video: mine[i] })), note: `${scenes.length} eksena mula sa ${by[0] || 0} clip ng Google Flow${short}` });
  }
  if (!show && node.values.style === 'larawan' && !sessionStorage.getItem('editor-cloud') && shares.some((s) => !s.length)) return moveScenes(node, scenes, sign, signal, mine, lens); // the key is on this device only
  if (shares.some((s) => !s.length)) mark(node.id, 'now', 'Iginuguhit…');
  const look = Object.hasOwn(DRAMAS, node.values.style) ? node.values.style : show ? 'pinoy' : ''; const drama = DRAMAS[look]; const made = drama && shares.some((s) => !s.length) ? await dramaScenes(node, scenes, mine, signal, look, lens) : null;
  if (made && show && !made.out.some(Boolean)) throw new Error(`${made.why || 'Walang nagawang AI larawan.'} Piliin muna ang "Tunay na tao (totoong video)" sa Animation.`); // drawings are not what was chosen
  if (made) made.out.forEach((video, i) => { if (video) mine[i] = video; });
  if (made && show) scenes.forEach((_, i) => { mine[i] ||= mine[i - 1] || mine.find(Boolean); }); // the picture before it, never a drawing among people
  const story = piece?.story || scenes.map((s) => s.picture).join(' '); const afraid = darkStory(scenes, script);
  const clips = [];
  for (const [i, scene] of scenes.entries()) {
    lens(i);
    const plan = mine[i] ? null : planScene(inStory(scenes, i), i, scenes.length, story, hero, drama ? drama.draw : node.values.style === 'larawan' ? '' : node.values.style); if (plan) { plan.angle = angleAt(i); if (scene.last) plan.tail = TAIL; } if (plan && scene.audio) try { const heard = await sound(scene.audio); plan.levels = levelsOf(heard.getChannelData(0), heard.sampleRate); plan.spoken = scene.voiceSeconds || heard.duration; } catch (error) { console.warn('No lips', error); } if (plan && power === 1 && afraid) { if (plan.act === 'cheer') plan.act = 'surprised'; plan.tense = 'shock'; }
    const video = mine[i] || await makeToon(plan, node.values.shape, secondsFor(scene, 26), (picture, part) => showWork(node.id, `Eksena ${i + 1} sa ${scenes.length}, ${Math.round(part * 100)}%`, picture, (i + part) / scenes.length), () => signal.aborted);
    if (!video) throw new Error('Itinigil.');
    clips.push({ ...scene, video });
  }
  if (!show && !piece?.n) noteCast(clips, { style: node.values.style, who: hero });
  const n = made ? made.out.filter(Boolean).length : 0;
  return keep(node.id, { sign, clips, ...(made && { stills: made.stills, faces: made.faces, ...(made.moves && { moves: made.moves }) }), note: `${clips.length} clip, iginuhit sa ${drawnAt()}p${list.length ? `, kasama ang ${list.length} upload mo` : ''}${made ? `. ${n} ang AI larawan${made.moved ? `, ${made.moved} ang pinagalaw` : ''}${made.why ? `. ${show && n === clips.length ? '' : 'Inulit o iginuhit ang iba: '}${made.why}` : ''}` : ''}${short}` });
}

// What the owner wrote for the post, or nothing.
function ownWords(node) {
  const [title, ...text] = (pathOf(node).find((n) => n.type === 'files')?.values.caption || '').trim().split('\n');
  // "ikaw na bahala" is an order to the AI, not a title.
  if (/^(ikaw|kayo|ai|claude|sila)\b.{0,20}\b(bahala|sumulat|susulat|gumawa|gagawa)\W*$/i.test([title, ...text].join(' '))) return null;
  return title ? { title: title.slice(0, 100), text: (title.length > 100 ? [title, ...text] : text).join('\n').trim() } : null;
}
// The words that belong to a video: those of the post node that shares most of its line.
// With the tags of the Tags node, or else the keywords of the SEO bot, for the box of YouTube.
function wordsFor(node) {
  const words = textsFor(node); if (!['youtube', 'claude'].includes(node.type)) return words;
  const all = graph.nodes.map((n) => results[n.id]).filter(Boolean); const tags = all.find((r) => r.tags)?.tags || all.find((r) => r.words?.tags)?.words.tags; const comment = node.type === 'youtube' && all.find((r) => r.comment)?.comment; return { ...words, ...(tags && { tags }), ...(comment && { comment }) };
}
function textsFor(node) {
  const path = pathOf(node);
  const own = ownWords(node);
  if (own) return own;
  const shared = (n) => pathOf(n).filter((a) => path.includes(a)).length;
  const nearest = (test) => { const list = graph.nodes.filter((n) => results[n.id] && test(results[n.id])); return list.length ? results[list.reduce((a, b) => (shared(b) > shared(a) ? b : a)).id] : null; };
  const seo = nearest((r) => r.words?.platform === node.type)?.words; // written for this very app
  const description = nearest((r) => r.words && !r.words.platform)?.words.text;
  if (seo && !description) return { title: seo.title, text: seo.text };
  const post = seo || splitPost(nearest((r) => r.post)?.post || '');
  if (!description) return post;
  const tags = post.text.match(/#[\p{L}\p{N}_]+/gu)?.join(' ') || ''; // the title and hashtags of the one, the description of the other
  return { title: post.title || nearest((r) => r.words?.title)?.words.title || '', text: [description, tags].filter(Boolean).join('\n\n') };
}
// The thumbnail that belongs to a video: the one of the Thumbnail node that shares most of its line.
function coverFor(node) {
  const path = pathOf(node); const shared = (n) => pathOf(n).filter((a) => path.includes(a)).length;
  const made = graph.nodes.filter((n) => n.type === 'thumb' && results[n.id]?.picture);
  return made.length ? results[made.reduce((a, b) => (shared(b) > shared(a) ? b : a)).id].picture : null;
}
// Videos that are on YouTube already and wait for their thumbnail: [node, where it is, the note]. They come after all posts, because YouTube takes its time.
const uncovered = [];
async function putCovers(signal) {
  while (uncovered.length) {
    const [node, at, note, picture, comment] = uncovered.shift(); const { url } = results[node.id] || {}; const onSay = (words, part) => showWork(node.id, words, null, part);
    mark(node.id, 'now', 'Ikinakabit ang thumbnail at unang comment…');
    const say = [picture && await coverNow({ at, url, signal, onSay }).catch((error) => { console.warn(error); return 'Hindi naikabit ang thumbnail.'; }), comment && await commentNow({ url, comment, signal, onSay }).catch((error) => { console.warn(error); return 'Hindi nailagay ang unang comment.'; })].filter(Boolean).join(' ');
    await keep(node.id, { url, note: say ? `${note}. ${say}` : note });
  }
}
// Uploads wait for the owner, unless the node says that it may go by itself.
async function sendOff(node, signal, sure = false) { // sure: the owner has just said yes
  const why = !sure && heldBy(node);
  if (why) return keep(node.id, { note: why });
  if (sessionStorage.getItem('editor-cloud')) return mark(node.id, 'done', node.type === 'claude' ? 'Ang site ang magpapasa kay Claude' : 'Ang site ang magpo-post');
  if (node.type === 'claude' && (sure || goesAlone(graph, node))) {
    mark(node.id, 'now', 'Ipinapadala kay Claude…');
    try { await handOver(node, wordsFor(node), (say, part) => showWork(node.id, say, null, part), signal); return mark(node.id, 'done', results[node.id].note); } catch (error) { if (signal.aborted) throw error; return mark(node.id, 'bad', error.message); }
  }
  const film = filmOf(node);
  const due = (node.values.privacy || 'public') === 'public' ? dueFor(node) : 0; // YouTube makes a scheduled video public, so another choice is not scheduled
  if (due && node.type === 'tiktok') { remindOf(node, due); return keep(node.id, { note: `Nasa kalendaryo: ${sayTime(due)}. Paalala ito: hindi pinapayagan ng TikTok ang kusang post, kaya ikaw ang magpo-post.` }); }
  if (!sure && !goesAlone(graph, node)) return keep(node.id, { note: `Handa na. Panoorin muna, tapos pindutin ang ${node.type === 'claude' ? 'Ipadala kay Claude' : 'I-post'}.` });
  mark(node.id, 'now', due ? 'Inilalagay sa schedule…' : 'Ipino-post…');
  try {
    const words = wordsFor(node);
    if (!words.title) throw new Error('Walang title, kaya hindi kusang na-post. Pindutin ang I-post para ilagay ito.');
    const picture = node.type === 'youtube' ? coverFor(node) : null;
    const { url, locked, at, due: set, queued } = await postNow({ platform: node.type, video: film.video, cover: picture, ...words, privacy: node.values.privacy, due, signal, onSay: (say, part) => showWork(node.id, say, null, part) });
    if (set) { remindOf(node, set, true); const note = `Naka-schedule sa ${TYPES[node.type].name}: ${sayTime(set)}. ${queued ? 'Ang 24/7 ng site ang magpo-post, kaya puwedeng mahuli nang hanggang isang oras' : 'Kusa itong lalabas kahit patay ang device mo'}`; if (picture && url) uncovered.push([node, at, note, picture, '']); return keep(node.id, { url, due: set, queued, note }); }
    const note = locked ? 'Na-post, pero ginawang private ng YouTube dahil hindi pa nasusuri ng Google ang app mo. Buksan ang YouTube Studio para gawing public' : 'Na-post na';
    const comment = !locked && node.values.privacy !== 'private' && words.comment; if ((picture || comment) && url) uncovered.push([node, at, note, picture, comment]);
    return keep(node.id, { url, note });
  } catch (error) {
    if (signal.aborted) throw error;
    await keep(node.id, { note: '' }); // the video itself is finished, so the rest goes on
    return mark(node.id, 'bad', error.message);
  }
}

/* ---------- the Manager looks at the video, the Posting bot sends it ---------- */

// Before the export: corrects what the checker of the editor calls a mistake, and tells what is left.
async function lookOver(bench, silent, say) {
  say('Tinitingnan ng Manager…');
  try {
    const { correct, review } = await import('./check.js');
    const { faults } = await review(bench.ed, silent);
    const fixed = []; const tried = new Set(); let left = faults; // a tall word is drawn a little lower than it is asked for, so one move is not always enough
    for (let tries = 0; tries < 3; tries++) {
      const done = correct(left.filter((f) => f.bad && !f.ask)); if (!done.length) break;
      fixed.push(...done.filter((f) => !tried.has(f.id)).map((f) => f.text)); for (const f of done) tried.add(f.id); left = (await review(bench.ed, silent)).faults;
    }
    if (fixed.length) await bench.saved();
    const { scoreOf } = await import('./viral-score.js'); const { factsFor } = await import('./hook-start.js'); const { score, marks } = scoreOf(factsFor(bench.ed)); const worst = [...marks].sort((a, b) => a.value - b.value)[0];
    return { fixed, score, bad: left.filter((f) => f.bad && !tried.has(f.id)).map((f) => f.text), tips: [ // what the Manager has corrected as far as it goes is only advice, and does not stop the post
      `Kapit sa manonood: ${score} sa 95. ${worst.value < 80 ? `Pinakamahina: ${worst.name.toLowerCase()}. ${worst.say}` : 'Walang mahinang bahagi'}`, ...left.filter((f) => !f.bad || tried.has(f.id)).map((f) => f.text)] };
  } catch (error) { console.warn(error); return { fixed: [], bad: [], tips: ['Hindi natingnan ang loob ng edit'] }; }
}
const sidesOf = (blob) => new Promise((ok) => { const v = Object.assign(document.createElement('video'), { muted: true, preload: 'metadata', src: URL.createObjectURL(blob) }); const end = () => { ok([v.videoWidth, v.videoHeight]); URL.revokeObjectURL(v.src); }; v.addEventListener('loadedmetadata', end, { once: true }); v.addEventListener('error', end, { once: true }); });
const lengthOf = (blob) => new Promise((resolve) => {
  const video = Object.assign(document.createElement('video'), { muted: true, preload: 'auto', src: URL.createObjectURL(blob) });
  const end = (seconds) => { clearTimeout(timer); URL.revokeObjectURL(video.src); video.removeAttribute('src'); resolve(seconds); };
  const timer = setTimeout(() => end(0), 15000);
  video.addEventListener('loadeddata', () => end(video.videoWidth ? (Number.isFinite(video.duration) ? video.duration : 1) : 0), { once: true });
  video.addEventListener('error', () => end(0), { once: true });
});
// How this video ends: made here, or a recording; and whether a series goes on.
const endOf = (node, made) => ({ made, series: Boolean([node, ...ancestors(graph, node.id)].find((n) => n.type === 'series')?.values.next?.trim()) });
// The project behind each exported film, for the Live editor that goes over it once more.
const projects = new Map();
async function finishFilm(node, signal) {
  const source = ancestors(graph, node.id).find((n) => n.type === 'export'); const film = results[source.id]; const project = projects.get(source.id); const line = ancestors(graph, source.id);
  const pass = async (why) => { await keep(node.id, { video: film.video, name: film.name, looked: film.looked, note: why }); mark(node.id, 'skip', why); };
  if (!project) return pass('Nilaktawan: hiwa-hiwalay ang bahagi ng mahabang video, kaya ang tapos na video ang gagamitin');
  mark(node.id, 'now', 'Binubuksan ulit ang project sa Live editor…');
  const toon = line.find((n) => n.type === 'toon'); const script = line.find((n) => n.type === 'script'); const password = sessionStorage.getItem(PASSWORD);
  try {
    await store.erase(); await store.restore(project.saved); let made; let did = ''; let looked = null;
    await onBench({ saved: true }, password, ({ view, say, part }) => showWork(node.id, part ? `Ini-export ulit, ${Math.round(part * 100)}%` : say, view, part), signal, async (bench) => {
      const { ed } = bench; const { finishLive } = await import('./live-finish.js');
      did = await finishLive(ed, bench, { ask: (v, s) => patient(node, signal, () => askApi('pick', v, s)), bare: (media, time, clip, short) => bareOf(ed, media, time, clip, short), full: node.values.how === 'full', styled: line.some((n) => ['styleedit', 'smart', 'podcast', 'vlog', 'effects', 'live', 'custom'].includes(n.type)), drawn: Boolean(toon), cta: node.values.cta, ending: endOf(node, Boolean(toon)), hook: (script && results[script.id]?.hook) || '', tell: (say) => showWork(node.id, say, null, 0.4), signal });
      if (graph.nodes.some((n) => n.type === 'check' && filmNode(graph, n.id) === node)) looked = await lookOver(bench, project.silent, (say) => showWork(node.id, say));
      sharpen(bench, node); showWork(node.id, 'Ini-export ulit…'); made = await bench.export(); await bench.saved();
      if (flopAfter(node)) projects.set(node.id, { saved: await store.snapshot(), silent: project.silent });
    });
    projects.delete(source.id);
    await keep(node.id, { ...made, looked: looked || film.looked, note: `Ginawa ng Live editor: ${did}` });
  } catch (error) {
    if (signal.aborted) throw error; console.warn(error);
    await pass(`Hindi natuloy ang auto edit (${error.message}). Ang unang Export ang gagamitin.`); // the first film is good enough to post
  }
  // One film goes on, not two: the first one steps back when everything after it follows the Live editor.
  if (childrenOf(graph, source.id).every((n) => n === node)) { const { video, ...rest } = results[source.id]; results[source.id] = { ...rest, note: 'Ipinasa sa Live editor' }; mark(source.id, 'done', 'Ipinasa sa Live editor'); await saveResults(); }
  return undefined;
}
const flopAfter = (node) => graph.nodes.some((n) => n.type === 'flop' && ancestors(graph, n.id).includes(node));
// Fix my flop: the film is watched for what makes people leave, mended in the project behind it, and exported again only when something changed.
async function flopFix(node, signal) {
  const source = filmNode(graph, node.id); const film = results[source.id]; const behind = [source.id, ...ancestors(graph, source.id).map((n) => n.id)].find((id) => projects.has(id)); const project = projects.get(behind); const line = ancestors(graph, node.id); const script = line.find((n) => n.type === 'script'); const password = sessionStorage.getItem(PASSWORD); const { video, name } = film; let looked = film.looked; const { title } = wordsFor(node); const titled = title && title.trim().split(/\s+/).length <= 7 ? title.trim() : ''; // a short title is a good first sentence
  const checks = graph.nodes.some((n) => n.type === 'check' && filmNode(graph, n.id) === node);
  const strict = node.values.gate !== 'go'; const pass = (note, flop, grave = []) => keep(node.id, { video, name, looked, note: grave.length && strict ? `Hindi muna ipo-post. ${grave[0].text}` : note, ...(flop && { flop }), ...(grave.length && strict && { held: true }) });
  try {
    mark(node.id, 'now', 'Sinisiyasat ang tapos na video…'); const { fixFlop, watchFilm, findingsOf, graveIn } = await import('./flop-scan.js');
    const [seen, rules] = await Promise.all([watchFilm(video, { tell: (say, part, view) => showWork(node.id, say, view || null, part), signal }), Promise.race([askBox({ action: 'flopRules' }, signal).catch(() => null), new Promise((ok) => { setTimeout(ok, 8000, null); })])]);
    const unseen = { id: 'unseen', text: 'Hindi mabuksan ang tapos na video' };
    if (!project) { const found = seen ? findingsOf({ marks: [], weak: [] }, seen, null) : [unseen]; await pass(found.length ? `${found.length} ang nakita. Hiwa-hiwalay ang bahagi ng video na ito, kaya hindi maayos dito` : 'Walang nakatigil, itim o tahimik na bahagi', null, graveIn(found)); if (found.length) results[node.id].parts = [{ title: 'Nakita', text: found.map((f) => f.text).join('\n') }]; } else {
      let got; let made = null; await store.erase(); await store.restore(project.saved);
      await onBench({ saved: true }, password, ({ view, say, part }) => showWork(node.id, part ? `Ini-export ang inayos, ${Math.round(part * 100)}%` : say, view, part), signal, async (bench) => {
        const { ed } = bench; let watched = seen; const most = node.values.how === 'fix' ? 3 : 1; const all = []; const usable = (f) => ({ found: f ? graveIn(findingsOf({ marks: [], weak: [] }, f, null)) : [unseen] });
        for (let round = 1; round <= most; round++) { // mended, exported, and then the new film itself is watched: until nothing bad is left
          const now = await fixFlop(ed, bench, { film: watched, rules, fix: node.values.how === 'fix', cut: round === 1 ? Number(node.values.cut) : 0, hook: (script && results[script.id]?.hook) || titled, ask: (path, v, s) => patient(node, signal, () => askApi(path, v, s)), bare: (media, time, clip, short) => bareOf(ed, media, time, clip, short), tell: (say) => showWork(node.id, `${round > 1 ? `Ikot ${round}: ` : ''}${say}`, null, 0.6), signal });
          if (now.to < now.from) { if (!got) got = { ...now, did: [], to: now.from, left: now.found, bins: now.before }; break; } // worse than it was: the film stays as it is
          if (round === 1) got = now; const changed = now.did.length; if (round > 1 && !changed) break; const seenBy = checks ? await lookOver(bench, project.silent, (say) => showWork(node.id, say)) : looked; if (!changed && !(checks && seenBy?.fixed.length)) { looked = seenBy; break; }
          sharpen(bench, node, false); showWork(node.id, 'Ini-export ang inayos…'); const film_ = await bench.export(); showWork(node.id, 'Pinapanood ulit para makasiguro', null, 0.01); const again = await watchFilm(film_.video, { tell: (say, part, view) => showWork(node.id, `Pinapanood ulit: ${Math.round(part * 100)}%`, view || null, part), signal });
          if (usable(again).found.length > usable(made ? watched : seen).found.length) { if (!made) got = { ...got, did: [], to: got.from, left: got.found, bins: got.before }; break; } // the new one is worse to look at: the older film goes on
          made = film_; watched = again; looked = seenBy; all.push(...now.did.filter((d) => !all.includes(d))); await bench.saved();
          const left = again ? findingsOf({ marks: [], weak: [] }, again, null) : [unseen]; got = { ...got, did: all, to: now.to, bins: now.bins, rounds: round, sure: Boolean(again), looked: again?.looked || 0, left: [...left, ...now.left.filter((f) => !['black', 'frozen', 'quiet', 'mute', 'soft', 'cutoff', 'unseen'].includes(f.id))] };
          if (!left.some((f) => ['black', 'frozen'].includes(f.id))) break;
        }
        const sides = await sidesOf((made || film).video); if (seen && wantSize(node) > Math.min(...sides) + 40 && wantSize(node) > 1080) { sharpen(bench, node, true); showWork(node.id, `Ini-export sa ${wantSize(node) === 2160 ? '4K' : `${wantSize(node)}p`}…`); const big = await bench.export(); if (big?.video) { if (!made) { got.sure = true; got.looked = seen.looked; } made = big; await bench.saved(); } }
        if (!made) { got.left = seen ? got.left : [unseen, ...got.left]; got.sure = Boolean(seen); got.looked = seen?.looked || 0; }
      });
      const { before, ...flop } = got; if (got.did.length && before?.length) flop.was = before; const grave = graveIn(made ? got.left : got.found.length ? got.found : got.left); const say = got.did.length ? `Kapit sa manonood: ${got.from}, naging ${got.to}. ${got.did.join(', ')}${got.sure ? '. Pinanood ulit' : ''}` : got.found.length ? `${got.found.length} ang nakita. ${node.values.how === 'fix' ? 'Walang naiayos nang kusa' : 'Hindi ginalaw, gaya ng pinili mo'}` : `Walang matamlay na bahagi. Kapit sa manonood: ${got.from} sa 95`; flop.grave = grave.map((f) => f.text);
      if (made) await keep(node.id, { ...made, looked, flop, note: grave.length && strict ? `Hindi muna ipo-post. ${grave[0].text}` : say, ...(grave.length && strict && { held: true }) }); else await pass(say, flop, grave);
    }
  } catch (error) { if (signal.aborted) throw error; console.warn(error); looked = film.looked; await pass(`Hindi natapos ang pagsisiyasat (${error.message}). Ang video ng Live editor ang gagamitin.`); }
  projects.delete(behind);
  if (childrenOf(graph, source.id).every((n) => n === node)) { const { video: gone, ...rest } = results[source.id]; results[source.id] = { ...rest, note: `${rest.note || 'Tapos na'}. Ipinasa sa Fix my flop` }; mark(source.id, 'done', results[source.id].note); } // one film goes on, not two
  await saveResults();
}
async function managerCheck(node) {
  mark(node.id, 'now', 'Tinitingnan ang tapos na video…');
  const film = filmOf(node);
  const { fixed = [], bad = [], tips = [] } = film.looked || {};
  const wrong = [...bad];
  const seconds = await lengthOf(film.video);
  if (!seconds) wrong.unshift('Hindi mabuksan ang video');
  else if (seconds < 1) wrong.unshift('Wala pang isang segundo ang video');
  const { title } = wordsFor(node);
  const apps = graph.nodes.filter((n) => TYPES[n.type].posts && ancestors(graph, n.id).includes(node));
  if (!title && apps.some((n) => goesAlone(graph, n))) wrong.push('Walang title ang post. Isulat ang caption sa Video ko, o ikabit ang Title at hashtags');
  const held = wrong.length > 0 && node.values.how === 'hold';
  const parts = [['May mali pa', wrong], ['Inayos ng Manager', fixed], ['Payo lang', tips], ['Tiningnan', [seconds >= 1 && `Bumubukas ang video, ${Math.round(seconds)} segundo`, title && `Title: ${title}`].filter(Boolean)]].filter(([, list]) => list.length).map(([name, list]) => ({ title: name, text: list.join('\n') }));
  await keep(node.id, { parts, held, note: held ? `Hindi muna ipo-post: ${wrong[0]}` : wrong.length ? `Itinuloy kahit may mali: ${wrong[0]}` : `Pasado${fixed.length ? `, ${fixed.length} ang inayos` : ''}` });
  if (held) mark(node.id, 'bad', results[node.id].note);
}
// Why this node has to wait for the owner, or nothing.
const heldBy = (node) => (ancestors(graph, node.id).some((n) => results[n.id]?.held) ? 'Hinihintay ka: may nakitang mali sa video. Panoorin muna, tapos ikaw ang mag-post.' : '');
const appsOf = (node) => graph.nodes.filter((n) => TYPES[n.type].posts && ancestors(graph, n.id).includes(node));
// Those that can be posted from here with one press; the others open their own app.
const waitingApps = (node) => (filmOf(node)?.video ? appsOf(node).filter((n) => n.values.when && !results[n.id]?.url && !results[n.id]?.queued && !results[n.id]?.given) : []);
// The calendar of the office shows it too. alone: it comes out by itself, so nobody has to be reminded.
function remindOf(node, at, alone = false) { const { title, text } = wordsFor(node); const name = title || filmOf(node).name; const same = (p) => p.title === name && p.platforms.length === 1 && p.platforms[0] === node.type && !p.posted.length; savePosts(loadPosts().filter((p) => !same(p))); addPost({ title: name, text: [name, text].filter(Boolean).join('\n\n'), platforms: [node.type], at, ...(alone && { alone: true }) }); }
async function postingBot(node) {
  const names = appsOf(node).map((n) => TYPES[n.type].name).join(', ');
  const why = heldBy(node);
  return keep(node.id, { note: why || (!names ? 'Walang nakakabit na app. Ikabit ang YouTube, Facebook o iba pa.' : dueFor(node) ? `${names}: ${sayTime(dueFor(node))}${node.values.when === 'now' ? '' : '. Panoorin muna, tapos pindutin ang OK'}` : node.values.when === 'now' ? `Ipo-post sa ${names}` : `Handa na para sa ${names}. Panoorin muna, tapos pindutin ang OK.`) });
}
async function approve(node) {
  const list = waitingApps(node);
  if (!free() || !confirm(`${dueFor(node) ? `I-schedule ang video (${sayTime(dueFor(node))}) sa` : 'I-post na ang video sa'} ${list.map((n) => (n.type === 'claude' ? `${n.values.where} (kay Claude)` : TYPES[n.type].name)).join(', ')}?`) || !await passwordReady()) return;
  const control = new AbortController();
  stop = () => control.abort();
  render();
  try { for (const n of list) await sendOff(n, control.signal, true); for (const n of appsOf(node)) if (n.type === 'tiktok' && dueFor(n)) await sendOff(n, control.signal, true); await putCovers(control.signal); } catch (error) { if (!control.signal.aborted) console.warn(error); }
  stop = null;
  teller.end('');
  for (const [id, state] of states) if (state.kind === 'now') states.set(id, { kind: '', say: '' });
  const left = waitingApps(node);
  if (!left.length) await keep(node.id, { note: dueFor(node) ? 'Naka-schedule na sa lahat' : 'Naipadala na sa lahat' });
  render();
  status(left.length ? `Hindi natuloy ang ${left.map((n) => TYPES[n.type].name).join(', ')}. Nasa node ang dahilan.` : 'Naipadala na sa lahat ng app.', left.length > 0);
}

/* ---------- the bots of the office that work around the video ---------- */

const DESKS = 'editor-office';
// The work also lies on the desk of the bot in the office, open or not.
function tellDesk(bot, id, say) {
  const { type } = nodeOf(graph, id);
  if (!['research', 'broll', 'sfx', 'ads', 'seo', 'tags', 'describe', 'hooks', 'chapters', 'firstcomment', 'repurpose', 'schedule', 'comment', 'dm', 'analysis', 'night', 'captions', 'effects', 'music', 'translate', 'revise'].includes(type)) return;
  try {
    const office = JSON.parse(localStorage.getItem(DESKS)) || {};
    office.results = { ...office.results, [bot]: { task: '', parts: results[id]?.parts || [{ title: 'Ginawa sa Nodes', text: say || 'Tapos na' }], at: Date.now() } };
    localStorage.setItem(DESKS, JSON.stringify(office));
  } catch (error) { console.warn(error); }
}
const wordsOf = (bench) => bench.ed.captions.map((c) => `${c[0].start.toFixed(1)} ${c.map((w) => w.word).join(' ')}`).join('\n').slice(0, 7000);
// B-roll and sounds: the same work as at their desks in the office. Without them there is still a good video, so the run goes on.
async function deskWork(node, bench, signal) {
  if (node.type === 'sfx' && node.values.mood) { // read from the words and the cuts, without AI
    const { ed } = bench;
    const drawn = ancestors(graph, node.id).find((n) => n.type === 'toon'); const parts = results[drawn?.id]?.clips || []; let at = 0; const own = [];
    if (parts.some((p) => p.cues?.length)) { const { putCues } = await import('./funny.js'); const { startOf } = await import('./timeline.js'); const same = parts.length === ed.clips.length; const all = ed.player.duration; const scenes = parts.map((p, i) => { const from = same ? startOf(ed.clips, i) : at; const to = same ? (i + 1 < parts.length ? startOf(ed.clips, i + 1) : all) : from + all / parts.length; at = to; return { from, to, cues: p.cues }; }); own.push(...putCues(ed, scenes)); }
    const made = [...own, ...putSounds(ed, { ...node.values, picks: readPicks(node.values.picks), chosen: own.length > 0 })];
    await bench.saved();
    return mark(node.id, made.length ? 'done' : 'skip', made.length ? `Naglagay ng ${made.length} tunog: ${[...new Set(made.map((m) => m.kind))].slice(0, 4).join(', ')}` : 'Walang lugar na nakita. Maglagay ng Captions bago nito');
  }
  const wait = (ms) => { const end = Date.now() + ms; return bench.until(() => Date.now() > end); };
  const ask = {
    shots: (video) => askBot({ bot: 'broll', video }, signal),
    picture: (prompt, shape) => askPicture(prompt, shape, { signal }),
  };
  try {
    const { text, changed: did } = await patient(node, signal, () => { bench.fresh(); return workOn(node.type, '', bench, ask, (say, picture) => showWork(node.id, say, picture), signal); }, wait);
    await bench.saved();
    return mark(node.id, did ? 'done' : 'skip', text);
  } catch (error) {
    if (signal.aborted || error.stopped) throw error;
    console.warn(error);
    bench.fresh();
    return mark(node.id, error.message.startsWith('Walang nakitang lugar') ? 'skip' : 'bad', error.message.replace(' Subukan ulit.', ''));
  }
}
async function writeAds(node, bench, signal) {
  try {
    const { parts } = await patient(node, signal, () => askBot({ bot: 'ads', task: node.values.wish.trim() || 'Gumawa ng ads para sa video na ito at sa pinag-uusapan nito.', video: wordsOf(bench) }, signal), (ms) => { const end = Date.now() + ms; return bench.until(() => Date.now() > end); });
    return keep(node.id, { parts, note: `${parts.length} bahagi ang naisulat. Ikaw ang maglalagay nito sa Ads Manager` });
  } catch (error) {
    if (signal.aborted) throw error;
    return mark(node.id, 'bad', error.message);
  }
}
// The bots that write around the video. Without their text there is still a video, so the run goes on.
const WRITES = ['seo', 'tags', 'describe', 'hooks', 'chapters', 'firstcomment', 'repurpose', 'subtitle', 'ads'];
async function writeFor(node, bench, signal) {
  if (node.type === 'ads') return writeAds(node, bench, signal);
  const { values, type } = node;
  const wait = (ms) => { const end = Date.now() + ms; return bench.until(() => Date.now() > end); };
  const { captions } = bench.ed;
  const said = captions.map((c) => c.map((w) => w.word).join(' ')).join(' ').slice(0, 11500);
  try {
    if (type === 'subtitle') return keep(node.id, { file: new Blob([toSrt(captions)], { type: 'application/x-subrip' }), fileName: 'subtitle.srt', note: `${captions.length} linya` });
    if (type === 'seo') {
      const seo = await patient(node, signal, () => askApi('post', { kind: 'seo', to: values.to, text: said }, signal), wait);
      const text = postFor(values.platform, seo, seo.titles[0]);
      const tags = seo.hashtags.slice(0, values.platform === 'youtube' ? 3 : 6).join(' ');
      return keep(node.id, {
        parts: [{ title: 'Handa nang i-paste', text }, { title: 'Keywords', text: seo.keywords.join(', ') }, { title: 'Iba pang title', text: seo.titles.slice(1).join('\n') }, { title: 'Mga hashtag', text: seo.hashtags.join(' ') }].filter((p) => p.text),
        words: { platform: values.platform, ...(values.platform === 'youtube' && { tags: cleanTags(seo.keywords).join(', ') }), title: seo.titles[0], text: `${seo.captions[values.platform]}\n\n${tags}` }, note: `${seo.keywords.length} keyword para sa ${chosen(node)}`,
      });
    }
    if (type === 'tags') {
      const own = cleanTags(values.own); const many = Number(values.many); let made = []; let missed = '';
      if (many) try { made = (await patient(node, signal, () => askApi('post', { kind: 'tags', to: values.to === 'en' ? 'en' : 'tl', mix: values.to === 'mix', count: many, text: said }, signal), wait)).tags; } catch (error) { if (signal.aborted || !own.length) throw error; missed = '. Hindi nakadagdag ang AI'; }
      const list = cleanTags([...own, ...made]); if (!list.length) return mark(node.id, 'skip', 'Walang tags. Magsulat ng sarili mo, o pumili ng bilang para sa AI');
      return keep(node.id, { parts: [{ title: 'Tags para sa YouTube', text: list.join(', ') }], tags: list.join(', '), note: `${list.length} tags, kusang ilalagay sa YouTube${missed}` });
    }
    if (type === 'chapters') {
      const rows = grouped(captions, 220);
      const got = await patient(node, signal, () => askApi('post', { kind: 'digest', to: values.to, lines: rows.map((r) => [Math.round(r.start), r.text.slice(0, 300)]), seconds: Math.round(bench.ed.player.duration) }, signal), wait);
      const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
      const list = got.chapters.filter((c) => rows[c.line]).map((c, i) => `${clock(i ? rows[c.line].start : 0)} ${c.title}`);
      return keep(node.id, { parts: [...(list.length ? [{ title: 'Chapters para sa YouTube', text: list.join('\n') }] : []), { title: 'Buod', text: got.summary }], note: list.length ? `${list.length} chapter` : 'Maikli ang video, kaya buod lang' });
    }
    const task = type === 'describe' ? `${values.long === 'long' ? 'Haba: 3 maikling talata, mga 80 hanggang 130 salita.' : 'Haba: 2 pangungusap lang.'}${values.links.trim() ? `\nLinks at contact: ${values.links.trim()}` : ''}` : type === 'repurpose' ? values.wish.trim() || 'Gumawa ng iba pang post mula sa video na ito.' : 'Gawin para sa video na ito.';
    const { parts } = await patient(node, signal, () => askApi('post', { kind: 'bot', bot: type, to: values.to || 'tl', task, video: wordsOf(bench) }, signal), wait);
    return keep(node.id, { parts, ...(type === 'describe' && { words: { text: parts.map((p) => p.text).join('\n\n') } }), ...(type === 'firstcomment' && { comment: firstOf(parts) }), note: type === 'describe' ? 'Ito ang gagamiting description sa pag-post' : type === 'firstcomment' ? 'Kusang ilalagay sa YouTube pagka-post' : `${parts.length} bahagi ang naisulat` });
  } catch (error) {
    if (signal.aborted) throw error;
    console.warn(error);
    return mark(node.id, 'bad', error.message);
  }
}
// Captions as at most this many rows of { start, text }.
function grouped(captions, most) {
  const n = Math.max(1, Math.ceil(captions.length / most));
  return Array.from({ length: Math.ceil(captions.length / n) }, (_, i) => { const part = captions.slice(i * n, i * n + n); return { start: part[0][0].start, text: part.map((c) => c.map((w) => w.word).join(' ')).join(' ') }; });
}
// Edits that need no AI.
async function quickEdit(node, bench) {
  const { ed } = bench;
  try {
    let say = '';
    if (node.type === 'fit') say = fitTo(ed, node.values.seconds); else { const [name, look] = COLOURS[node.values.look]; ed.setClips(ed.clips.map((c) => ({ ...c, ...look }))); say = name; }
    await bench.saved();
    return mark(node.id, 'done', say);
  } catch (error) { return mark(node.id, 'skip', error.message); } // the video is short enough, or a voice over is on it
}
// The nodes that give a video its style, on the editor that is out of sight.
const STYLED = ['smart', 'styleedit', 'podcast', 'vlog', 'director', 'best', 'camera', 'calm', 'jolt', 'loop', 'series', 'opening', 'hook3', 'cta', 'viral'];
async function styleWork(node, bench, signal) {
  const { ed } = bench;
  const { values } = node;
  const tell = (say) => showWork(node.id, typeof say === 'number' ? `Sinusukat, ${Math.round(say * 100)}%` : say, null, 0.5);
  const bare = (media, time, clip, short) => bareOf(ed, media, time, clip, short);
  try {
    const did = [];
    const { applyEdit, EDIT_PARTS, putCta, putNames, putTitle } = await import('./style-edit.js');
    if (node.type === 'styleedit') did.push(values.style === 'custom' ? 'Custom' : EDITS[values.style].name, ...await applyEdit(ed, values.style === 'custom' ? customStyle(values) : values.style, { ...(ancestors(graph, node.id).some((n) => n.type === 'toon') && { parts: new Set(EDIT_PARTS.map(([id]) => id).filter((id) => id !== 'gaps')) }), strength: // a drawn scene without a voice is quiet, not empty
       values.strength, drawn: !ancestors(graph, node.id).some((n) => n.type === 'toon' && n.values.show) && !(mediaOf(node).list.length && !mediaOf(node).mix) && ancestors(graph, node.id).some((n) => n.type === 'toon' && LIT.includes(n.values.style)), tell, signal }));
    if (node.type === 'smart') {
      const drawn = ancestors(graph, node.id).some((n) => n.type === 'toon');
      if (!ed.captions.length && !drawn) { tell('Pinapakinggan muna ang sinasabi'); try { await bench.captions({}); } catch (error) { if (signal.aborted) throw error; console.warn(error); } bench.fresh(); } // the words tell as much as the pictures
      const { lookAndEdit } = await import('./smart-look.js');
      const { say } = await lookAndEdit(ed, { ask: (v, s) => patient(node, signal, () => askApi('pick', v, s)), bare, choose: values.kind, strength: values.strength, much: values.much, drawn, tell, signal });
      await bench.saved(); return mark(node.id, 'done', say);
    }
    if (node.type === 'podcast') {
      if (values.voice) { const why = await bench.clean({ what: 'voice' }); if (!why) did.push('malinis na boses'); bench.fresh(); }
      did.push(...await applyEdit(ed, 'podcast', { strength: values.strength, tell, signal }), putNames(ed, [values.host, values.topic]));
    }
    if (node.type === 'vlog') did.push(...await applyEdit(ed, 'vlog', { strength: values.strength, tell, signal }), putTitle(ed, values.title));
    if (node.type === 'jolt') {
      const made = await midJolts(node, ed, ancestors(graph, node.id).find((n) => n.type === 'toon'), { kind: values.kind, count: Number(values.count), at: Number(values.at) }, signal); signal.throwIfAborted(); if (!made.length) return mark(node.id, 'skip', 'Nilaktawan: kailangan ng video na 9 segundo pataas'); const { JOLTS } = await import('./jolt.js'); did.push(made.map((o) => `${JOLTS[o.jolt]} sa ${o.start.toFixed(1)} segundo`).join(', '));
    }
    if (node.type === 'loop' && ancestors(graph, node.id).some((n) => n.type === 'script') && ancestors(graph, node.id).some((n) => n.type === 'toon')) return mark(node.id, 'skip', 'Nilaktawan: may sariling wakas ang kuwento, at mukhang sira kapag biglang bumalik sa simula');
    if (node.type === 'loop') { const { loopEnd } = await import('./jolt.js'); if (!loopEnd(ed, totalOf(ed.clips))) return mark(node.id, 'skip', 'Nilaktawan: masyadong maikli ang video'); did.push('ang dulo ay bumabalik sa simula'); }
    if (node.type === 'series') { const { putSeries } = await import('./jolt.js'); const label = putSeries(ed, values, totalOf(ed.clips)); did.push([label, values.next.trim() && `sa dulo: ${values.next.trim()}`].filter(Boolean).join(', ') || 'walang inilagay'); }
    if (node.type === 'camera') {
      const { deepens, movesFor, MOVES } = await import('./camera.js'); const f = Number(values.strength) / 100; let n = 0; let deep = 0; const drawn = ancestors(graph, node.id).some((x) => x.type === 'toon' && !['tao', 'aivideo', 'flow'].includes(x.values.show));
      ed.setClips(ed.clips.map((c, i) => { const long = clipLength(c); if (long < 0.5) return c; const keys = movesFor(values.move, c, long, f, i, Number(values.every)); if (!keys.length) return c; n += Math.max(1, Math.round(long / Number(values.every))); const fx = deepens(values.depth, c, drawn); if (fx) deep++; return { ...c, keys, ...(fx && { fx: 'parallax' }) }; }), 0); did.push(`${MOVES[values.move]}, ${n} kuha${deep ? `, parallax sa ${deep} clip` : ''}`);
    }
    if (node.type === 'calm') {
      const { calmDown, trimEnds } = await import('./shorten.js'); did.push(...calmDown(ed)); if (values.ends) { const gone = await trimEnds(ed); if (gone) did.push(`${gone.toFixed(1)} segundong patay ang naalis`); } if (!did.length) return mark(node.id, 'skip', 'Hindi naman sobra ang galaw at tunog');
    }
    if (node.type === 'hook3') {
      const { putHook3 } = await import('./hook3.js'); const { writtenInEnglish } = await import('./spoken-order.js'); const before = ancestors(graph, node.id); const script = before.find((n) => n.type === 'script'); const told = script && (results[script.id]?.whole || results[script.id]); const said = (ed.captions.map((c) => c.map((w) => w.word).join(' ')).join(' ') || (told?.scenes || []).map((s) => s.say).join(' ')).slice(0, 5000); const english = writtenInEnglish([said], script?.values.to === 'en');
      let words = values.words.trim() || told?.hook || ''; if (!words && said.length > 20) try { tell('Iniisip ng AI ang hook'); const got = await patient(node, signal, () => askApi('post', { kind: 'cover', to: english ? 'en' : 'tl', about: said }, signal)); words = got.hooks?.[0] || got.text; } catch (error) { if (signal.aborted) throw error; console.warn(error); }
      let face = ''; if (values.face) try { face = await firstShot(node, ed, before.find((n) => n.type === 'toon'), values.face, `${words} ${said.slice(0, 120)}`, signal); } catch (error) { if (signal.aborted) throw error; console.warn(error); }
      const list = putHook3(ed, { words, way: values.way, said, english, face: Boolean(face) }); if (!list) return mark(node.id, 'skip', 'Nilaktawan: para ito sa video na 8 segundo pataas'); did.push(...list);
    }
    if (node.type === 'opening' && ed.overlays.some((o) => o.three)) return mark(node.id, 'skip', 'Nilaktawan: may 3s hook na');
    if (node.type === 'opening') {
      const { strongStart, wakeAll } = await import('./hook-start.js'); const script = ancestors(graph, node.id).find((n) => n.type === 'script'); let words = values.words.trim() || (script && (results[script.id]?.whole || results[script.id])?.hook) || '';
      const said = ed.captions.map((c) => c.map((w) => w.word).join(' ')).join(' ').slice(0, 5000);
      if (!words && said.length > 20) try { tell('Iniisip ng AI ang hook'); const got = await patient(node, signal, () => askApi('post', { kind: 'cover', to: script?.values.to === 'en' ? 'en' : 'tl', about: said }, signal)); words = got.hooks?.[0] || got.text; } catch (error) { if (signal.aborted) throw error; console.warn(error); }
      let shot = ''; if (values.teaser && values.teaser !== 'silip') try { shot = await firstShot(node, ed, ancestors(graph, node.id).find((n) => n.type === 'toon'), values.teaser, words, signal); } catch (error) { if (signal.aborted) throw error; console.warn(error); }
      if (shot) did.push(`unang segundo: ${(await import('./first-shot.js')).FIRSTS[shot]}`);
      did.push(...strongStart(ed, { text: words, teaser: Boolean(values.teaser), shot: Boolean(shot) })); if (values.wake && ed.player.duration < 200) { const { mended, score } = wakeAll(ed); did.push(`${mended} matamlay na bahagi ang ginising, kapit ${score}`); }
      if (!did.length) return mark(node.id, 'skip', 'Nilaktawan: masyadong maikli ang video');
    }
    if (node.type === 'viral') {
      const { reviveAll } = await import('./viral-fix.js'); const script = ancestors(graph, node.id).find((n) => n.type === 'script'); const hook = (script && (results[script.id]?.whole || results[script.id])?.hook) || '';
      const { did: list, from, to, short } = await reviveAll(ed, bench, { ask: (path, v, s) => patient(node, signal, () => askApi(path, v, s)), bare, hook, cut: Number(values.cut), cta: values.cta, tell, signal });
      if (short) return mark(node.id, 'skip', 'Nilaktawan: masyadong maikli ang video'); did.push(`Kapit sa manonood: ${from}, naging ${to} sa 95`, ...(list.length ? list : ['malakas na, walang binago']));
    }
    if (node.type === 'cta') did.push(putCta(ed, values.what, values.where, values.own));
    if (node.type === 'best') {
      const { bestParts, keepOnly } = await import('./best-parts.js');
      const before = ed.player.duration;
      if (before <= Number(values.seconds) + 1) return mark(node.id, 'skip', `Nilaktawan: ${Math.round(before)} segundo lang ang video`);
      if (ed.voice || ed.captions.length > 5) { const { shorten } = await import('./shorten.js'); const got = await shorten(ed, Number(values.seconds), { ask: (path, v, s) => patient(node, signal, () => askApi(path, v, s)), bare, tell, signal }); did.push(`${got.lines || ''} linya ang natira`.trim()); } else {
      const { keep: parts } = await bestParts(ed, Number(values.seconds), { bare, signal, tell });
      ed.setClips(keepOnly(ed.clips, parts, ed.newId), 0); }
      did.push(`${Math.round(before)}s, naging ${Math.round(ed.player.duration)}s`);
    }
    if (node.type === 'director') {
      const { carryOut, sheetOf, factsOf, MOVES } = await import('./director.js');
      const { image, frames } = await sheetOf(ed, 12, 180, { bare, signal, tell });
      tell('Pinapanood ng AI…');
      const { tips } = await patient(node, signal, () => askApi('pick', { ask: 'direct', image, count: frames.length, facts: factsOf(ed) }, signal));
      for (const tip of tips.filter((x) => !MOVES[x.do].ask).slice(0, Number(values.most))) {
        signal.throwIfAborted();
        try { await carryOut(ed, tip, frames, { desk: { say: () => '' }, render: bare, tell, signal }); did.push(MOVES[tip.do].name); } catch (error) { if (signal.aborted) throw error; console.warn(error); }
      }
      if (!did.length) did.push('Walang nakitang kailangang ayusin');
    }
    ed.commit();
    await bench.saved();
    return mark(node.id, 'done', did.filter(Boolean).join(', '));
  } catch (error) {
    bench.fresh();
    if (signal.aborted) throw error;
    if (node.type === 'director' && LIMIT.test(error.message) && sessionStorage.getItem('editor-cloud')) throw error; // the cloud tries again later
    console.warn(error);
    return mark(node.id, 'bad', error.message); // the video goes on without it
  }
}
// The high tech nodes: the same work as in the tab of the Live editor. What cannot be done is left out, and the video goes on.
const TECH = ['slowmo', 'hdclear', 'depth3d', 'timefx', 'soundfx', 'title3d', 'broll3d', 'host3d'];
async function techWork(node, bench, signal) {
  const { ed } = bench; const { values, type } = node;
  const tell = (say) => { const part = Number(say.match(/(\d+)%/)?.[1]); showWork(node.id, say, null, Number.isFinite(part) ? part / 100 : 0.5); };
  const stopped = () => signal.aborted;
  const cloud = Boolean(sessionStorage.getItem('editor-cloud')); // there is no graphics card there, and only an hour
  const skip = (why) => mark(node.id, 'skip', `Nilaktawan: ${why}`);
  try {
    let did = '';
    if (type === 'broll3d' || type === 'host3d') {
      const { filmAll, partsFor, putHost } = await import('./scene-jobs.js');
      if (type === 'host3d') { const total = await putHost(ed, values, { tell, stopped }); did = `Nagsasalita sa unang ${Math.round(total)} segundo`; } else {
        await loadArt();
        const lines = partsFor(ed.captions, totalOf(ed.clips), Number(values.share), ed.overlays.filter((o) => o.tall));
        if (!lines.length) return skip('walang nabanggit na hayop, gamit, lugar o halaga. Piliin ang "Buong video" kung gusto mo pa rin');
        const made = await filmAll(ed, lines, values.style, () => values.way, { tell, stopped, clock: (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}` });
        signal.throwIfAborted();
        ed.put({ overlays: [...made, ...ed.overlays] }); did = `${made.length} eksena`;
      }
    } else {
      const { cutPart, liveliestMoment, MOST, partOf, techJobs } = await import('./tech-jobs.js');
      const jobs = techJobs(ed, { tell, stopped }); const total = totalOf(ed.clips);
      const chosenClips = (ok) => { const list = ed.clips.filter(ok); return { first: list.slice(0, 1), last: list.slice(-1), alt: list.length > 1 ? list.filter((_, i) => i % 2) : list, images: list.filter((c) => c.kind === 'image') }[values.which] || list; };
      const film = (c) => c.kind !== 'image';
      if (type === 'soundfx') did = await jobs.sound('', values);
      if (type === 'title3d') {
        const said = ed.captions.flat().slice(0, 5).map((w) => w.word).join(' ').split(/(?<=[.!?])\s/)[0].replace(/[.,;:]+$/, '').replace(/(\s+(na|ng|nang|sa|ang|at|mga|ay|may|si|ni|kay|para|the|a|an|of|to|in|and|is))+$/i, ''); // a title does not end in a linking word
        const text = values.text.trim() || said; if (!text) return skip('walang nakasulat na pamagat, at walang captions na mapagkukunan');
        ed.player.pause(); ed.player.seek(0); await jobs.title('', { ...values, text }); did = `"${text}"`;
      }
      if (type === 'slowmo') {
        if (ed.voice) return skip('may voice over ang video, at mahuhuli ito kapag binagalan');
        const long = Math.min(total, Number(values.long));
        const spot = values.where === 'lively' ? await liveliestMoment(ed, long, { bare: (media, time, clip, short) => bareOf(ed, media, time, clip, short), tell: (p) => tell(`Hinahanap ang pinakamagalaw: ${Math.round(p * 100)}%`), stopped }) : { start: values.where === 'end' ? total - long : 0, end: values.where === 'end' ? total : long };
        signal.throwIfAborted();
        if (!spot) return skip('puro larawan ang video');
        if (spot.speaks) return skip('may nagsasalita sa buong video. Piliin ang Simula o Dulo kung gusto mo pa rin');
        await jobs.slow(cutPart(ed, spot.start, spot.end), values); did = `${values.times}x na bagal sa ${spot.start.toFixed(1)}s`;
      }
      const each = { hdclear: ['clear', () => ed.clips.filter(film), cloud ? 30 : 180], depth3d: ['depth', () => chosenClips(() => true), 90], timefx: ['time', () => chosenClips(film), 180] }[type];
      if (each) {
        const [job, list, most] = each; const wanted = list(); let [done, spent, left] = [0, 0, 0];
        if (!wanted.length) return skip(type === 'depth3d' && values.which === 'images' ? 'walang litrato sa video. Piliin ang "Lahat" para sa video' : 'walang clip na puwedeng gawin');
        for (const clip of wanted) {
          const [from, to] = partOf(clip);
          if (to - from > MOST[job] || spent + to - from > most) { left++; continue; }
          signal.throwIfAborted(); spent += to - from;
          await jobs[job](clip.id, { ...values, ...(values.move === 'iba' && { move: ['ikot', 'palapit', 'lutang', 'vertigo'][done % 4] }) }); done++;
        }
        if (!done) return skip(`mas mahaba ang clip sa ${MOST[job]} segundo. Maglagay ng Auto cut bago nito`);
        did = `${done} clip${left ? `, ${left} ang masyadong mahaba` : ''}`;
      }
    }
    ed.commit(); await bench.saved();
    return mark(node.id, 'done', did);
  } catch (error) {
    bench.fresh();
    if (signal.aborted) throw error;
    if (type === 'soundfx' && error.message.startsWith('Walang tunog')) return skip('walang tunog ang video. Maglagay ng Musika bago nito');
    console.warn(error);
    return mark(node.id, 'bad', error.message);
  }
}
// The steps of the owner's own node, on the editor that is out of sight.
async function ownSteps(node, bench, signal) {
  const { ed } = bench;
  const page = ed.canvas.ownerDocument;
  const $$ = (id) => page.getElementById(id);
  const press = async (id) => { bench.fresh(); ed.player.pause(); $$(id).click(); await bench.until(() => !page.querySelector('.tools').disabled && $$('status').textContent !== ''); return $$('status').textContent.replace(/ (Puwede|Mababawi) .*/, ''); };
  const desk = { $: $$, fresh: bench.fresh, say: () => $$('status').textContent, press, async sticker(emoji) { $$('ownSticker').value = emoji; await press('addSticker'); } };
  const flow = parseFlow(node.values.flow);
  const render = (media, time, clip, short) => bareOf(ed, media, time, clip, short);
  const { did, missed, stopped } = await runFlow(ed, flow, { desk, render, signal, study: () => { throw new Error('Sa Live editor lang ito gumagana.'); }, captions: () => bench.captions(), onStep: (i, state) => { if (state === 'now') showWork(node.id, `${i + 1} sa ${flow.steps.length}: ${nameOfStep(flow.steps[i])}`, ed.canvas); } });
  bench.fresh(); // a step that did not work must not stop the nodes after this one
  await bench.saved();
  if (!did.length && missed.length) return mark(node.id, 'bad', missed.join('; '));
  return mark(node.id, 'done', `${flow.name}: ${did.length} nagawa${missed.length ? `. Hindi natuloy: ${missed.join('; ')}` : ''}${stopped ? '. Itinigil ng Kung' : ''}`);
}
// What a bot can do after the video is there. What is not set up yet is only left out: the video is finished anyway.
const AFTER = {
  async comment(node, signal, run) {
    run.inbox ??= (async () => { const made = await askBox({ action: 'answerNow' }, signal); return { ...made, ...await askBox({ action: 'replyCount' }, signal) }; })();
    const { on, sent, fresh, problems: wrong = [], [node.type]: waiting } = await run.inbox;
    if (!on) throw new Error('hindi pa naka-on ang pagsagot sa Inbox');
    if (wrong.length && !fresh) throw new Error(wrong.join(' '));
    const text = `${fresh} bago, ${sent} ang nasagot. ${waiting ? `${waiting} ang naghihintay ng OK mo sa Inbox.` : 'Walang naghihintay ng OK mo.'}`;
    return { parts: [{ title: 'Mula sa page mo', text }], note: text };
  },
  dm: (...given) => AFTER.comment(...given),
  async analysis(node, signal) {
    const { text } = await askBox({ action: 'numbers' }, signal);
    const { parts } = await patient(node, signal, () => askBot({ bot: 'analysis', task: text.slice(0, 4000) }, signal));
    return { parts, note: 'Nabasa na ang numbers mo' };
  },
  async night(node, signal) {
    const topics = [...new Set(node.values.topics.split('\n').map((t) => t.trim().slice(0, 400)).filter(Boolean))].slice(0, 5);
    if (!topics.length) throw new Error('walang paksang nakasulat');
    const { made } = await askBox({ action: 'order', topics }, signal);
    return { sign: node.values.topics, parts: made.map(({ topic }, i) => ({ title: `Video ${i + 1}, nasa pila na`, text: topic })), note: `${made.length} video ang nasa pila ng 24/7` };
  },
};
async function afterWork(node, signal, run) {
  if (sessionStorage.getItem('editor-cloud')) return mark(node.id, 'skip', 'Nilaktawan: sa phone o computer mo lang ito ginagawa');
  if (node.type === 'night' && results[node.id]?.sign === node.values.topics) return mark(node.id, 'done', 'Naipadala na kanina ang mga paksang ito'); // never ordered twice
  mark(node.id, 'now', 'Ginagawa…');
  try { return await keep(node.id, await AFTER[node.type](node, signal, run)); } catch (error) {
    if (signal.aborted) throw error;
    return mark(node.id, 'skip', `Nilaktawan: ${error.message}`);
  }
}

/* ---------- the nine bots of the live editor, in their own page inside this one ---------- */

let watching = null; // the frame, while they work
function watchLive(on) {
  $('liveRun').classList.toggle('away', !on);
  if (on) $('liveBack').focus();
}
$('liveBack').addEventListener('click', () => watchLive(false));
function showChain(node) { // the nodes of this line, so that it is clear where the video goes
  const after = [];
  const visit = (n) => childrenOf(graph, n.id).forEach((c) => { after.push(c); visit(c); });
  visit(node);
  $('liveChain').replaceChildren(...[parentOf(graph, node.id), node, ...after].map((n) => {
    const li = make('li', '', n === node ? 'now' : n === parentOf(graph, node.id) ? 'done' : '');
    li.append(icon(n.type), make('span', n.type === 'export' ? 'Export at download' : TYPES[n.type].name));
    return li;
  }));
}
async function goLive(node, signal) {
  mark(node.id, 'now', 'Binubuksan ang Live editor…');
  showChain(node);
  await store.erase();
  const frame = Object.assign(make('iframe'), { title: 'Live editor', src: 'live.html' });
  const loaded = new Promise((ok) => { frame.addEventListener('load', ok, { once: true }); });
  watching = frame;
  $('liveRun').append(frame);
  $('liveRun').hidden = false;
  watchLive(true);
  render();
  let timer;
  try {
    await loaded;
    const page = frame.contentWindow;
    for (let i = 0; !page.liveRun; i++) { signal.throwIfAborted(); if (i > 150) throw new Error('Hindi nabuksan ang Live editor. I-check ang internet.'); await new Promise((ok) => { setTimeout(ok, 200); }); }
    const halt = new Promise((_, no) => { signal.addEventListener('abort', () => { page.liveStop(); no(signal.reason); }, { once: true }); });
    halt.catch(() => {});
    timer = setInterval(() => { const { say, picture, part, busy } = page.liveState(); showWork(node.id, busy.length ? `${say}: ${busy.join(', ')}` : say, picture, part); }, 700);
    const { problem, silent } = await Promise.race([page.liveRun({ files: files.get(parentOf(graph, node.id).id), ...node.values }), halt]);
    if (problem) throw new Error(problem);
    clearInterval(timer);
    await new Promise((ok) => { setTimeout(ok, 1200); }); // a last look at the result
    watching = null;
    await keep(node.id, { note: silent ? 'Tapos na. Walang nagsasalita, kaya walang captions' : 'Tapos na ang siyam na bot' });
    return { silent };
  } finally {
    clearInterval(timer);
    watching = null;
    $('liveRun').hidden = true;
    frame.remove();
  }
}

// Edits everything that follows one node with clips. Where the line splits, the project is kept so that every branch starts from the same point.
// The thumbnail that is made and not taken from the video. Returns { blob, note }.
// What belongs to the thrill besides the picture: the sounds of the hits, and a few words that stop the thumb.
// The shot of the first second, from the first scene of the animation, or from the video itself. Returns its kind, or ''.
async function firstShot(node, ed, toon, want, words, signal) {
  if (piece?.n || totalOf(ed.clips) < 5) return ''; const { FIRSTS, filmFirst, kindFor, putFirst } = await import('./first-shot.js'); const made = toon && results[toon.id]?.clips; const [scene] = made || []; const kind = Object.hasOwn(FIRSTS, want) ? want : kindFor(`${words} ${scene ? scene.say : ed.captions.flat().slice(0, 14).map((w) => w.word).join(' ')}`); const old = ed.overlays.find((o) => o.first); if (old?.first === kind) return kind;
  let moment; let film = scene?.video; if (!film) { const { strikingOf } = await import('./hook-start.js'); const { src, kind: sort, in: from, speed } = strikingOf({ clips: ed.clips, sounds: ed.sounds, texts: ed.texts })?.clip || ed.clips[0]; film = ed.sources.get(src)?.file; if (sort !== 'image') moment = from + 0.4 * speed; }
  const real = !toon || toon.values.show || mediaOf(toon).list.length; const blob = await filmFirst({ film, at: moment, ...(!real && scene && { scene, style: toon.values.style, who: heroOf(toon.values, made), count: made.length, story: made.map((s) => s.picture).join(' ') }) }, { shape: ed.canvas.height > ed.canvas.width ? '9:16' : ed.canvas.width > ed.canvas.height ? '16:9' : '1:1', kind, onFrame: (picture, part) => showWork(node.id, `Ginagawa ang unang segundo, ${Math.round(part * 100)}%`, picture, part), stopped: () => signal.aborted }); signal.throwIfAborted(); if (!blob) return ''; await putFirst(ed, blob, kind); return kind;
}
const darkStory = (scenes, script) => isDark(scenes.map((s) => s.say).join(' '), script?.values.content || '');
// The second hook in the middle. toon: the node that made the scenes, or nothing for a video of one's own.
async function midJolts(node, ed, toon, { kind = '', count = 2, at = 4.2 }, signal) {
  const total = totalOf(ed.clips); if (piece || total < 9) return []; const { putJolts, spotsFor } = await import('./jolt.js'); const made = toon && results[toon.id]?.clips; const real = !toon || toon.values.show || mediaOf(toon).list.length; const spots = spotsFor(total, total < 14 ? 1 : count, ed.captions.flat(), at); const W = ed.canvas.width; const H = ed.canvas.height;
  return putJolts(ed, { spots, kind, seed: made ? [...(made[0].say || '')].length : Math.round(total), shape: H > W ? '9:16' : W > H ? '16:9' : '1:1', stopped: () => signal.aborted, tell: (say) => showWork(node.id, say, null, 0.6), from: (t) => {
    let k = ed.clips.findIndex((c, i) => t < startOf(ed.clips, i) + clipLength(c)); if (k < 0) k = 0; const c = ed.clips[k]; const scene = !real && made && made[Math.min(made.length - 1, Math.floor((t / total) * made.length))]; return { ...(scene && { scene, style: toon.values.style, who: heroOf(toon.values, made), count: made.length, story: made.map((s) => s.picture).join(' ') }), film: ed.sources.get(c.src)?.file, at: c.kind === 'image' ? undefined : c.in + (t - startOf(ed.clips, k)) * c.speed };
  } });
}
async function addThrill(ed, source, node, signal) {
  const starts = ed.clips.map((_, i) => startOf(ed.clips, i)); const total = totalOf(ed.clips);
  const list = piece || ed.sounds.some((s) => s.by === 'thrill') ? [] : thrillSounds(starts, total).flatMap((s, i) => { const made = soundOf(s.kind, i, s.start, s.volume, ed.newId); return made ? [{ ...made, by: 'thrill' }] : []; });
  if (list.length) ed.put({ sounds: [...ed.sounds, ...list].sort((a, b) => a.start - b.start) });
  const script = ancestors(graph, source.id).find((n) => n.type === 'script'); const hook = !piece?.n && !ed.texts.some((t) => t.by === 'hook') && script && (results[script.id]?.whole || results[script.id])?.hook;
  // A node for the hook further on makes the shot itself.
  let shot = ''; if (source.values.first && !graph.nodes.some((n) => ['opening', 'hook3'].includes(n.type) && ancestors(graph, n.id).includes(source))) try { shot = await firstShot(node, ed, source, source.values.first, hook || '', signal); } catch (error) { if (signal.aborted) throw error; console.warn(error); }
  if (source.values.jolt && darkStory(results[source.id]?.clips || [], ancestors(graph, source.id).find((n) => n.type === 'script')) && !ed.overlays.some((o) => o.by === 'jolt') && !graph.nodes.some((n) => n.type === 'jolt' && ancestors(graph, n.id).includes(source))) try { await midJolts(node, ed, source, {}, signal); } catch (error) { if (signal.aborted) throw error; console.warn(error); }
  if (shot) for (const t of ed.texts) if (t.by === 'hook') Object.assign(t, { y: 16, end: Math.min(t.end, 1.45) });
  if (hook) ed.put({ texts: [...ed.texts, { text: hook.toUpperCase(), kind: 'kinetic', start: 0, end: Math.min(shot ? 1.45 : 2.6, total), x: 50, y: shot ? 16 : 24, size: 12, color: '#ffe04a', by: 'hook' }] });
  ed.commit();
}
// The best moment of the finished scenes for a thumbnail: much light and dark, strong colours, not blurred.
async function bestFrame(clips) {
  const mb = await import('./vendor/mediabunny.js'); let best = null; const c = Object.assign(document.createElement('canvas'), { width: 48, height: 48 }).getContext('2d', { willReadFrequently: true });
  for (const { video } of clips.slice(0, 10)) {
    const input = new mb.Input({ formats: mb.ALL_FORMATS, source: new mb.BlobSource(video) }); const track = await input.getPrimaryVideoTrack(); const long = await track.computeDuration(); const sink = new mb.CanvasSink(track, { poolSize: 0 });
    for (const part of [0.45, 0.8]) {
      const got = await sink.getCanvas(long * part); if (!got) continue; c.drawImage(got.canvas, 0, 0, 48, 48); const d = c.getImageData(0, 0, 48, 48).data; let sum = 0; let two = 0; let colour = 0; let edge = 0;
      for (let i = 0; i < d.length; i += 4) { const y = (d[i] + d[i + 1] + d[i + 2]) / 3; sum += y; two += y * y; colour += Math.max(d[i], d[i + 1], d[i + 2]) - Math.min(d[i], d[i + 1], d[i + 2]); if (i > 4) edge += Math.abs(y - (d[i - 4] + d[i - 3] + d[i - 2]) / 3); }
      const n = d.length / 4; const mean = sum / n; const score = Math.sqrt(Math.max(0, two / n - mean * mean)) + colour / n * 0.5 + edge / n - Math.abs(mean - 115) * 0.25; if (!best || score > best.score) best = { score, canvas: got.canvas };
    }
  }
  return best && new Promise((ok) => { best.canvas.toBlob(ok, 'image/jpeg', 0.94); });
}
// The Viral node on the board chooses the thumbnail, unless the owner wants to.
const viralPicks = () => graph.nodes.find((n) => n.type === 'viral' && n.values.pick && isReady(graph, n));
async function chooseCover(node, bench, made, signal) {
  let blobs = [made.blob, ...(made.choices || [])]; if (!viralPicks() || !made.blob || blobs.length < 2) return made;
  const { pickCover } = await import('./viral-pick.js'); const about = bench.ed.captions.map((c) => c.map((w) => w.word).join(' ')).join(' '); const ask = (v) => patient(node, signal, () => askApi('pick', v, signal));
  showWork(node.id, 'Pinipili ng AI ang pinakamaakit na thumbnail'); let got = await pickCover(blobs, { ask, about, signal }); let again = false;
  if (got.scores.length && got.scores[got.best] < 6.5) try { // none is good enough: three others, with other words
    showWork(node.id, 'Mahina pa. Gumagawa ng iba pang thumbnail'); const more = await coverOf(node, bench, signal); const all = [blobs[got.best], more.blob, ...(more.choices || [])]; const next = await pickCover(all, { ask, about, signal }); if (next.scores.length) { blobs = all; got = next; again = true; }
  } catch (error) { if (signal.aborted) throw error; console.warn(error); }
  const best = blobs[got.best]; const score = got.scores[got.best];
  return { ...made, blob: best, choices: blobs.filter((b) => b !== best), note: got.by === 'AI' ? `Pinili ng AI: ${score} sa 10 ang akit${again ? ', sa ikalawang gawa' : ''}. ${got.why}` : 'Pinili ang pinakamalinaw sa maliit na screen, dahil abala ang AI' };
}
async function coverOf(node, { ed }, signal) {
  const wish = node.values.wish.trim();
  const before = ancestors(graph, node.id);
  const scenes = before.map((n) => results[n.id]?.scenes || results[n.id]?.clips).find((list) => list?.some((s) => s.say)) || [];
  const topic = before.map((n) => n.values.topic).find(Boolean) || '';
  const said = ed.captions.map((c) => c.map((w) => w.word).join(' ')).join(' ') || scenes.map((s) => s.say).join(' ');
  const exact = node.values.exact.trim().slice(0, 60);
  if (!topic && !said && !wish && !exact) throw new Error('Walang nagsasalita sa video. Isulat sa node kung ano ang nasa thumbnail.');
  const toon = before.find((n) => n.type === 'toon'); let frame = null; // flat drawings get a drawing of their own; the others show what is in the video
  const lead = scenes.find((s) => s.draw?.place) || {}; const own = { place: node.values.place, props: node.values.props.split(/[,\n]+/).map((t) => t.trim()).filter(Boolean).slice(0, 3) }; await loadArt().catch(() => {});
  const setting = { place: own.place || lead.draw?.place || '', show: own.props.length ? own.props.map(thingOf).filter(Boolean) : [], chosen: Boolean(own.place || own.props.length), time: lead.draw?.time || '', weather: lead.draw?.weather || '', who: lead.draw?.who || '', engine: toon && !toon.values.show ? choiceOf(toon.values, darkStory(scenes)) : null, style: toon?.values.show ? '' : toon?.values.style || '', actor: toon ? heroOf(toon.values, scenes) : '' };
  if (toon && results[toon.id]?.clips && (toon.values.show || LIT.includes(toon.values.style) || Object.hasOwn(DRAMAS, toon.values.style))) try { const still = toon.values.show !== 'tao' && Object.values(results[toon.id].stills || {}).flat().find((b) => b instanceof Blob); frame = still || await bestFrame(results[toon.id].clips); } catch (error) { console.warn(error); }
  return makeCover({
    frame, setting, exact, tag: node.values.tag.trim().slice(0, 24), people: Boolean(toon?.values.show), topic, said, wish, scenes, signal, how: node.values.how, to: before.find((n) => n.type === 'script')?.values.to || 'tl', size: [ed.canvas.width, ed.canvas.height],
    layout: node.values.layout, more: Boolean(viralPicks()) || !sessionStorage.getItem('editor-cloud'), spare: ed.plan?.thumbnail?.text || ed.plan?.hook, askAi: (values) => askApi('post', values, signal), onSay: (say) => showWork(node.id, say),
  });
}
// A trial of a node that edits ends with a small, quick video of how it looks so far.
async function previewOf(node, bench, signal) {
  if (states.get(node.id)?.kind === 'bad') return; const skipped = states.get(node.id)?.kind === 'skip' && states.get(node.id).say; const told = states.get(node.id)?.say;
  mark(node.id, 'now', 'Ginagawa ang preview…'); const names = ['exportSize', 'exportFps', 'quality']; const usual = Object.fromEntries(names.map((n) => [n, bench.ed.value(n)]));
  bench.ed.set({ exportSize: '720', exportFps: '24', quality: '2' });
  try { const { video } = await bench.export({}); signal.throwIfAborted(); if (video) { results[node.id] = { ...results[node.id], preview: video, ...(shownBefore && { before: shownBefore }), note: skipped || (told && told !== 'Ginagawa…' && told !== 'Tapos na' ? told : 'Ito ang itsura hanggang sa node na ito') }; mark(node.id, 'done', results[node.id].note); await saveResults(); } } finally { bench.ed.set(usual); }
}
async function editFrom(source, signal, live = null) { // live: { silent }, when the nine bots have worked on it already
  const password = sessionStorage.getItem(PASSWORD);
  const made = results[source.id]?.clips;
  const todo = [live ? { open: { saved: true }, saved: await store.snapshot(), from: source, silent: live.silent } : { open: made ? { story: true } : { files: files.get(source.id) }, from: source, silent: false }];
  if (!live) await store.erase();
  if (made) await store.write('story', { by: '', why: 'none', shape: source.values.shape, style: 'film', voice: 'babae', scenes: made.map((s, i) => ({ id: `ai${i}`, ...s, job: null })) });
  while (todo.length) {
    const job = todo.shift();
    if (job.saved) await store.restore(job.saved);
    let now = job.first || nextOf(graph, source.id).ends[0] || nextOf(graph, source.id).lines[0];
    if (!now) return;
    let { silent } = job;
    mark(now.id, 'now', 'Binubuksan ang video…');
    const run = onBench(job.open, password, ({ view, say, part }) => showWork(now.id, now.type === 'export' && part ? `Ini-export, ${Math.round(part * 100)}%` : say, view, now.type === 'export' ? part : 0), signal, async (bench) => {
      const known = !job.saved; // the AI's plan is still in the editor, so a silent video can have a thumbnail
      if (made && !job.saved) await bench.shape({ shape: source.values.shape });
      if (made && !job.saved && powerOf(source) === 1) await addThrill(bench.ed, source, now, signal);
      if (piece) bench.ed.set({ quality: '2' }); // an hour in high quality would be 4 GB
      const work = async (node) => {
        now = node;
        if (piece) { const why = notHere(node); if (why) return mark(node.id, why.startsWith('Nil') ? 'skip' : 'done', why); if (piece.n && ['vlog', 'podcast'].includes(node.type)) node = { ...node, values: { ...node.values, title: '', host: '', topic: '' } }; }
        const own = node.type === 'post' && ownWords(node);
        if (own) return keep(node.id, { post: [own.title, own.text.replace(/\n\s*\n/g, '\n')].filter(Boolean).join('\n\n'), note: 'Ang isinulat mo ang gagamitin' });
        if (silent && TYPES[node.type].words && !(node.type === 'thumb' && known)) return mark(node.id, 'skip', 'Nilaktawan: walang nagsasalita sa video');
        mark(node.id, 'now', 'Ginagawa…');
        if (['broll', 'sfx'].includes(node.type)) return deskWork(node, bench, signal);
        if (WRITES.includes(node.type)) return writeFor(node, bench, signal);
        if (['colour', 'fit'].includes(node.type)) return quickEdit(node, bench);
        if (STYLED.includes(node.type)) { await styleWork(node, bench, signal); if (node.type === 'smart' && !bench.ed.captions.length) silent = true; return undefined; }
        if (TECH.includes(node.type)) return techWork(node, bench, signal);
        if (node.type === 'dub') { await dubVideo(node, bench, signal); if (bench.ed.voice && bench.ed.captions.length) silent = false; return undefined; } // now somebody speaks
        if (node.type === 'custom') return ownSteps(node, bench, signal);
        if (node.type === 'export') sharpen(bench, node); if (node.type === 'export' && !piece) { endWell(bench.ed, endOf(node, Boolean(made))); await bench.saved(); }
        const looked = node.type === 'export' && graph.nodes.some((n) => n.type === 'check' && filmNode(graph, n.id) === node) && await lookOver(bench, silent, (say) => showWork(node.id, say));
        let out;
        const inBench = (ms) => { bench.fresh(); const end = Date.now() + ms; return bench.until(() => Date.now() > end); };
        try { out = await (node.type === 'post' ? patient(node, signal, () => { bench.fresh(); return bench.post(node.values).catch((error) => { throw Object.assign(error, { again: !LASTING.test(error.message) && !/transcribe/i.test(error.message) }); }); }, inBench) : node.type === 'revise' ? patient(node, signal, () => { bench.fresh(); return bench.revise(node.values); }, inBench) : node.type === 'thumb' && node.values.how !== 'frame' ? coverOf(node, bench, signal).then((made) => chooseCover(node, bench, made, signal)) : bench[node.type](node.values)); } catch (error) {
          // Without a title or thumbnail there is still a video. After a limit the cloud tries the whole graph again.
          if (!signal.aborted && node.type === 'revise' && node.values.wish.trim() === CHECK && !LIMIT.test(error.message)) { // only a check: the video is good without it
            bench.fresh();
            return /^(Walang nabago|Hindi pa kaya)/.test(error.message) ? mark(node.id, 'done', 'Tiningnan ang captions, walang kailangang itama') : mark(node.id, 'bad', error.message);
          }
          if (signal.aborted || !['thumb', 'post'].includes(node.type) || (sessionStorage.getItem('editor-cloud') && /limit ng Groq/.test(error.message))) throw error;
          console.warn(error);
          return mark(node.id, 'bad', error instanceof TypeError ? 'Hindi maabot ang server. I-check ang internet.' : error.message);
        }
        if (node.type === 'effects' && made && powerOf(source) === 1) { await addThrill(bench.ed, source, node, signal); await bench.saved(); } // the effects of the AI may have taken their place
        const note = bench.simple() && ['effects', 'post', 'thumb'].includes(node.type) ? 'Simple muna dahil ubos ang libreng AI' : '';
        if (node.type === 'export') { for (const c of piece ? [] : ancestors(graph, node.id)) if (c.type === 'calendar' && results[c.id]?.day) { c.values.list = writeDays(finishIdea(readDays(c.values.list), results[c.id].day)); saveGraph(); } for (const s of piece ? [] : ancestors(graph, node.id)) if (s.type === 'series' && s.values.up && Number(s.values.n) > 0) { s.values.n = String(Number(s.values.n) + 1); saveGraph(); } if (!piece && graph.nodes.some((n) => ['finish', 'flop'].includes(n.type) && ancestors(graph, n.id).includes(node))) { await bench.saved(); projects.set(node.id, { saved: await store.snapshot(), silent }); } return keep(node.id, { ...out, ...(looked && { looked }) }); }
        if (node.type === 'thumb') return keep(node.id, out.blob ? { picture: out.blob, ...(out.choices?.length && { choices: [out.blob, ...out.choices] }), note: out.note } : { picture: out, note });
        if (node.type === 'post') return keep(node.id, { post: out, note });
        if (node.type === 'captions' && bench.silent()) { silent = true; return mark(node.id, 'done', 'Walang nagsasalita, kaya walang captions'); }
        return mark(node.id, out && node.type !== 'revise' ? 'skip' : 'done', out ? (node.type === 'revise' ? out : `Nilaktawan: ${out}`) : note || 'Tapos na');
      };
      let node = job.first;
      if (node) await work(node); else node = source;
      for (;;) {
        const { ends, lines } = nextOf(graph, node.id);
        for (const end of ends) await work(end);
        if (!lines.length) break;
        if (lines.length > 1) {
          await bench.saved();
          const saved = await store.snapshot();
          todo.push(...lines.slice(1).map((first) => ({ open: { saved: true }, saved, first, silent })));
        }
        [node] = lines;
        await work(node);
      }
      if (graph.only?.[0] === node.id && shows(node)) await previewOf(node, bench, signal);
      await bench.saved();
    });
    // A second version that fails does not cost the first one its posts.
    await run.catch((error) => {
      if (!job.first || signal.aborted || (sessionStorage.getItem('editor-cloud') && /limit ng Groq/.test(error.message))) throw error;
      console.warn(error);
      mark(now.id, 'bad', error.message);
    });
  }
}

/* ---------- minimized: the run goes on behind the office ---------- */

function showTray(type, say, part = 0) {
  $('trayName').textContent = TYPES[type].name;
  $('traySay').textContent = say;
  $('trayPart').style.width = `${Math.round(part * 100)}%`;
}
function closeTray() {
  if ($('tray').hidden) return;
  $('tray').hidden = true;
  $('trayOffice').removeAttribute('src');
  $('trayOffice').contentWindow.location.replace('about:blank');
  fit(graph.wide ? 0.74 : 0.72);
}
$('mini').addEventListener('click', () => {
  $('trayOffice').contentWindow.location.replace('office.html');
  $('tray').hidden = false;
  $('trayOpen').focus();
});
$('trayOpen').addEventListener('click', closeTray);
addEventListener('nodes-open', closeTray); // from a link inside the office

// Why the graph cannot run yet; also puts the reason on the node. Empty when it can.
function whyNot(ready) {
  const wrong = problems(graph);
  const used = (n) => TYPES[n.type].ends || childrenOf(graph, n.id).length > 0;
  for (const n of ready) if (n.type === 'files' && used(n) && !files.get(n.id)?.length) wrong.push({ id: n.id, text: 'Pumili muna ng video.' });
  for (const n of ready) if (n.type === 'myvoice' && used(n) && n.values.how === 'like' && !loadVoice() && !results[n.id]?.scenes) wrong.push({ id: n.id, text: 'Mag-upload muna ng boses mo.' });
  states.clear();
  if (!wrong.length) return '';
  for (const { id, text } of wrong) if (id) states.set(id, { kind: 'bad', say: text });
  render();
  if (wrong[0].id) { goTo(wrong[0].id); if (!sessionStorage.getItem('editor-cloud')) openNode(wrong[0].id); }
  return wrong[0].text;
}

/* ---------- 24/7: the cloud does the whole graph ---------- */

const askBox = async (values, signal) => {
  const response = await fetch('/api/box', { method: 'POST', headers: { 'content-type': 'application/json', 'x-editor-password': encodeURIComponent(sessionStorage.getItem(PASSWORD)) }, body: JSON.stringify(values), signal }).catch(() => { throw new Error('Hindi maabot ang server. I-check ang internet.'); });
  if (response.status === 401) { sessionStorage.removeItem(PASSWORD); $('password').value = ''; }
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(body.error || `Nagka-error ang server (${response.status}).`);
  return body;
};
const dataOf = (blob) => new Promise((resolve, reject) => { const r = new FileReader(); r.onload = () => resolve(r.result); r.onerror = () => reject(r.error); r.readAsDataURL(blob); });
const cloudFiles = () => graph.nodes.filter((n) => ['files', 'idea', 'prompt'].includes(n.type) && isReady(graph, n) && childrenOf(graph, n.id).length).flatMap((n) => (files.get(n.id) || []).map((file) => ({ node: n.id, file })));
$('cloud').addEventListener('click', openCloud);
function openCloud() {
  if (!free()) return;
  const ready = graph.nodes.filter((n) => isReady(graph, n));
  const exports = ready.filter((n) => n.type === 'export').length;
  const why = whyNot(ready) || (!exports ? 'Maglagay ng Export para may video na babalik mula sa 24/7.' : exports > 3 ? 'Hanggang 3 Export lang ang kaya ng 24/7 sa isang padala.' : ready.some((n) => n.type === 'script' && Number(n.values.seconds) > 180) ? 'Hanggang 3 minuto lang ang kaya ng 24/7. Para sa mas mahaba, pindutin ang Simulan dito.' : ready.some((n) => n.type === 'toon' && n.values.show === 'flow') ? 'Ikaw ang gumagawa ng clip sa Google Flow, kaya sa Simulan ginagawa ang video na ito, hindi sa 24/7.' : ready.some((n) => n.type === 'toon' && n.values.show) ? 'Nasa device mo lang ang mga key ng tunay na tao at AI larawan, kaya sa Simulan ginagawa ang video na ito, hindi sa 24/7.' : '');
  if (why) { status(why, true); return; }
  render();
  const list = cloudFiles();
  $('cloudFiles').hidden = !list.length;
  $('cloudFiles').textContent = `Ipapadala rin ang ${list.length} file mo (${Math.ceil(list.reduce((sum, { file }) => sum + file.size, 0) / 1048576)} MB). Mas mabuti kung naka-Wi-Fi.`;
  const own = ready.filter((n) => goesAlone(graph, n)).map((n) => TYPES[n.type].name);
  $('cloudNote').textContent = own.length ? `Kusang ipo-post sa ${own.join(', ')} kapag natapos, kung nakakonekta ang account sa Settings.` : '';
  $('cloudNote').classList.remove('bad');
  $('cloudPart').hidden = $('cloudOpen').hidden = true;
  $('cloudSend').hidden = false;
  $('cloudDialog').showModal();
}
$('cloudDialog').addEventListener('cancel', (e) => { if (stop) e.preventDefault(); });
$('cloudSend').addEventListener('click', sendCloud);
// Whether every finished film on the board has gone to an app already, so that nothing is lost when the next order takes its place.
const posted = () => { const films = graph.nodes.filter((n) => results[n.id]?.video); return !films.length || graph.nodes.some((n) => TYPES[n.type].posts && results[n.id]?.url); };
// An order of Claude: the nodes work, and the office of the bots shows it. Afterwards the next one.
async function runOrder() {
  const run = start(true); let shown = false;
  const show = setInterval(() => { if (stop && !shown && !document.querySelector('dialog[open]')) { shown = true; clearInterval(show); $('mini').click(); } }, 400);
  await run; clearInterval(show); claude?.look(true);
}
// The plan of Claude goes on by itself when every video is there.
async function goOn() {
  if (!goAfter || stop || graph.nodes.some((n) => n.type === 'files' && isReady(graph, n) && !files.get(n.id)?.length)) return;
  const go = goAfter; goAfter = '';
  if (go === 'here') { await runOrder(); return; }
  openCloud(); if ($('cloudDialog').open) await sendCloud();
}
async function sendCloud() {
  if (!await passwordReady() || !await voicesReady(graph.nodes.filter((n) => isReady(graph, n)))) return;
  const say = (text) => { $('cloudNote').textContent = text; };
  const control = new AbortController();
  stop = () => control.abort(); // nothing may change while it is being sent
  $('cloudSend').disabled = $('cloudClose').disabled = true;
  $('cloudNote').classList.remove('bad');
  render();
  const lock = await navigator.wakeLock?.request('screen').catch(() => null);
  try {
    // The script and the user's own voice are made here, so that they can be read and recorded now.
    const ready = graph.nodes.filter((n) => isReady(graph, n));
    say('Inihahanda ang script…');
    for (const n of ready) if (n.type === 'prompt' && childrenOf(graph, n.id).length) await writePrompt(n, control.signal);
    for (const n of ready) if (n.type === 'calendar' && childrenOf(graph, n.id).length) await takeDay(n, control.signal);
    for (const n of ready) if (n.type === 'trend' && childrenOf(graph, n.id).length) await findTrends(n, control.signal);
    for (const n of ready) if (n.type === 'research' && childrenOf(graph, n.id).length) await doResearch(n, control.signal);
    for (const n of ready) if (n.type === 'script') await writeScript(n, control.signal);
    const voices = ready.filter((n) => ['tts', 'narrator', 'cast'].includes(n.type) || (n.type === 'myvoice' || (n.type === 'voice' && (n.values.who === 'ako' || wantsGoogle(n)))) && parentOf(graph, n.id).type === 'script');
    if (voices.length) $('cloudDialog').close();
    for (const n of voices) await ({ tts: makeTts, narrator: makeTts, cast: makeCast }[n.type] || makeVoices)(n, control.signal);
    if (voices.length) $('cloudDialog').showModal();
    const parts = {};
    for (const n of ready) {
      const { clips, video, picture, sounds, ...r } = results[n.id] || {};
      if ((n.type === 'trend' && (r.ideas || r.topic)) || (n.type === 'calendar' && r.topic) || (n.type === 'prompt' && r.topic) || (n.type === 'research' && r.parts)) parts[n.id] = r;
      if (['script', 'voice', 'myvoice', 'tts', 'narrator', 'cast'].includes(n.type) && r.scenes) parts[n.id] = { ...r, scenes: await Promise.all(r.scenes.map(async (s) => ({ ...s, audio: s.audio ? await dataOf(s.audio) : null }))) };
    }
    const list = cloudFiles();
    const topic = ready.filter((n) => ['calendar', 'idea', 'trend', 'prompt'].includes(n.type)).sort((a, b) => (b.type === 'calendar') - (a.type === 'calendar')).map(topicOf)[0] || list[0]?.file.name.replace(/\.[^.]*$/, '') || 'video';
    const body = new Blob([JSON.stringify({ graph, results: parts })], { type: 'application/json' });
    const { videos, plan } = await askBox({ action: 'sendNodes', topic: topic.slice(0, 80), size: body.size, files: list.map(({ node, file }) => ({ node, name: file.name, size: file.size })) });
    $('cloudPart').hidden = false;
    for (const [i, { file }] of list.entries()) await upload(videos[i], file, (part) => { $('cloudPart').value = (i + part) / (list.length + 1); say(`Ipinapadala ang video ${i + 1} sa ${list.length}, ${Math.round(part * 100)}%`); });
    await upload(plan, body, () => {}); // the last one: from now on the cloud can take the job
    $('cloudPart').value = 1;
    say('Naipadala na. Puwede mo nang patayin ang phone. Lalabas ang tapos na video sa 24/7 page.');
    $('cloudSend').hidden = true;
    $('cloudOpen').hidden = false;
  } catch (error) {
    if (!$('cloudDialog').open) $('cloudDialog').showModal();
    say(control.signal.aborted ? 'Itinigil.' : error.message);
    $('cloudNote').classList.add('bad');
    $('cloudPart').hidden = true;
  }
  lock?.release().catch(() => {});
  stop = null;
  teller.end();
  $('cloudSend').disabled = $('cloudClose').disabled = false;
  render();
}

/* ---------- automation: the cloud makes this graph again and again ---------- */

const DAYS = ['Linggo', 'Lunes', 'Martes', 'Miyerkules', 'Huwebes', 'Biyernes', 'Sabado'];
let autos = null; // as the server knows them
let autoNow = null; // the one that is being changed: { id, name, days, hours, topics, again, on, graph }
const autoSay = (text, bad = false) => { $('autoSay').textContent = text; $('autoSay').classList.toggle('bad', bad); };
const autoList = createAutoList({
  home: $('autoList'), ask: (values) => askBox(values), say: (text, bad) => autoSay(text, bad),
  changed(list, dropped) { autos = list; if (dropped && autoNow?.id === dropped) { autoNow = null; fillAuto(); } showAutos(); },
  open(a) { if (!mayReplace()) return; remember(); startOver(readGraph(a.graph)); autoNow = a; fillAuto(); autoSay('Nasa board na ang mga node nito. I-save ulit pagkatapos mong baguhin.'); },
});
const autoWork = autoList.during;
function showAutos() {
  const next = nextAuto(autos);
  $('autoChip').hidden = !next;
  if (next) $('autoChip').textContent = `Automation: ${next.name}, sa ${whenName(next.next)}`;
  autoList.show(autos);
  $('autoMine').hidden = !autos?.length;
}
// Nobody has to think of a name: it comes from what the videos are about, with a number when there is one like it.
function nameOfAuto(topics) { const of = (type) => graph.nodes.find((n) => n.type === type && isReady(graph, n)); const about = topics[0] || of('trend')?.values.niche.trim() || of('prompt')?.values.topic.trim() || (of('calendar') ? 'Kalendaryo araw-araw' : 'Uso araw-araw'); const name = about.replace(/\s+/g, ' ').slice(0, 40).trim(); let n = 2; let full = name; while ((autos || []).some((a) => a.name === full)) full = `${name} ${n++}`; return full; }
const startsWith = (type) => graph.nodes.some((n) => n.type === type && isReady(graph, n) && childrenOf(graph, n.id).length);
function fillAuto() {
  const idea = graph.nodes.find((n) => n.type === 'idea');
  const now = autoNow || { name: '', days: [0, 1, 2, 3, 4, 5, 6], hours: [18], topics: idea?.values.topic.trim() ? [idea.values.topic.trim()] : [], again: false };
  for (const box of $('autoDays').querySelectorAll('input')) box.checked = now.days.includes(Number(box.value));
  $('autoHour').value = String(now.hours[0] ?? 18);
  $('autoTimes').value = String(now.hours.length || 1);
  $('autoTopics').value = now.topics.join('\n');
  $('autoEmpty').value = now.refill ? 'ai' : now.again ? 'again' : '';
  $('autoIdeas').hidden = !startsWith('idea');
  $('autoTrend').hidden = !startsWith('calendar') && !startsWith('trend') && !startsWith('prompt'); $('autoTrend').textContent = graph.nodes.some((n) => n.type === 'calendar' && isReady(graph, n)) ? 'Ang ideya ng araw na iyon sa Kalendaryo ang gagamitin. Kapag ubos na, kukuha ito ng bago sa uso.' : startsWith('prompt') ? 'Bagong prompt ang gagawin ng AI para sa bawat video.' : 'Ang AI ang hahanap ng uso para sa bawat video.';
  $('autoSave').textContent = autoNow ? 'I-save ang pagbabago' : 'I-on ang automation';
  $('autoFresh').hidden = !autoNow;
  const ready = graph.nodes.filter((n) => isReady(graph, n));
  const own = ready.filter((n) => goesAlone(graph, n)).map((n) => TYPES[n.type].name);
  $('autoPosts').textContent = own.length ? `Kusang ipo-post ang bawat video sa ${own.join(', ')}, nang hindi mo muna napapanood.` : 'Hindi ito magpo-post nang kusa. Hihintayin ka ng mga video sa 24/7 page.';
  if (idea && files.get(idea.id)?.length) $('autoPosts').textContent += ' Hindi kasama rito ang mga upload sa Ideya: iguguhit ang mga eksena. Para magamit ang mga upload, pindutin ang Simulan o ipadala sa 24/7.';
}
$('autoDays').append(...DAYS.map((name, i) => { const l = make('label', '', 'day'); l.append(Object.assign(make('input'), { type: 'checkbox', value: i }), make('span', name.slice(0, 3))); l.title = name; return l; }));
$('autoHour').append(...Array.from({ length: 24 }, (_, h) => new Option(hourName(h), h)));
async function loadAutoList(ask) {
  if (!sessionStorage.getItem(PASSWORD) && (!ask || !await passwordReady())) return false;
  autos = (await askBox({ action: 'autos' })).list;
  showAutos();
  return true;
}
$('auto').addEventListener('click', async () => {
  if (!free()) return;
  autoSay('');
  fillAuto();
  if (!await passwordReady()) return;
  $('autoDialog').showModal();
  if (!autos) { autoSay('Kinukuha ang mga automation…'); await loadAutoList(true).then(() => autoSay(''), (error) => autoSay(error.message, true)); }
});
// A link from the office: #auto opens the window, #auto=<id> also puts the nodes of that one on the board.
async function autoFromLink() {
  const [, id] = location.hash.match(/^#auto(?:=([a-z0-9]{8}))?$/) || [null];
  if (!location.hash.startsWith('#auto') || stop) return;
  history.replaceState(null, '', location.pathname);
  fillAuto();
  if (!await passwordReady()) return;
  $('autoDialog').showModal();
  await loadAutoList(true).catch((error) => autoSay(error.message, true));
  const found = id && autos?.find((a) => a.id === id);
  if (!found || !mayReplace()) return;
  remember();
  startOver(readGraph(found.graph));
  autoNow = found;
  fillAuto();
  autoSay('Nasa board na ang mga node nito. I-save ulit pagkatapos mong baguhin.');
}
$('autoChip').addEventListener('click', () => $('auto').click());
// The first line of the script on the board, or of the idea; what is chosen there goes into the script.
$('hookCheck').addEventListener('click', async () => {
  const { openHook } = await import('./hook-check.js'); const script = graph.nodes.find((n) => n.type === 'script' && results[n.id]?.scenes?.length); const scenes = script && results[script.id].scenes; const calendar = graph.nodes.find((n) => n.type === 'calendar'); const idea = graph.nodes.find((n) => n.type === 'idea')?.values.topic.trim() || (calendar && pickIdea(readDays(calendar.values.list), dayOf(), true)?.t) || '';
  const first = (t) => t.trim().match(/^[^.!?…]+[.!?…]+["”']?/)?.[0].trim() || t.trim();
  openHook({
    line: scenes ? first(scenes[0].say) : '', story: scenes ? scenes.map((s) => s.say).join(' ') : idea, to: script?.values.to === 'en' ? 'en' : 'tl', ask: async (values) => { if (!await passwordReady()) throw new Error('Mag-sign in muna para magamit ang AI.'); return askApi('post', values, new AbortController().signal); },
    use: scenes && !stop ? async (line) => { const old = first(scenes[0].say); const rest = scenes[0].say.trim().slice(old.length).trim(); results[script.id] = { ...results[script.id], scenes: scenes.map((s, i) => (i ? s : { ...s, say: `${/[.!?…]$/.test(line) ? line : `${line}.`} ${rest}`.trim() })) }; await saveResults(); states.delete(script.id); render(); status('Nasa script na ang bagong unang linya. Pindutin ang Simulan para gawin ulit ang boses at video.'); } : null,
  });
});
$('autoFresh').addEventListener('click', () => { autoNow = null; fillAuto(); autoSay('Bagong automation mula sa mga node na nasa board.'); });
$('autoForm').addEventListener('submit', (e) => {
  e.preventDefault();
  autoWork($('autoSave'), async () => {
    if (graph.nodes.some((n) => n.type === 'script' && isReady(graph, n) && Number(n.values.seconds) > 180)) throw new Error('Hanggang 3 minuto lang ang video sa automation. Paikliin ang Haba sa Script.');
    if (graph.nodes.some((n) => n.type === 'toon' && isReady(graph, n) && n.values.show === 'flow')) throw new Error('Ikaw ang gumagawa ng clip sa Google Flow, kaya hindi ito puwede sa automation na may oras. Pindutin ang Simulan, o piliin ang Iginuhit sa Animation.');
    if (graph.nodes.some((n) => n.type === 'toon' && isReady(graph, n) && n.values.show)) throw new Error('Nasa device mo lang ang mga key ng tunay na tao at AI larawan, kaya hindi pa ito puwede sa automation na may oras. Pindutin ang Simulan, o piliin ang Iginuhit sa Animation.');
    const first = Number($('autoHour').value);
    const hours = Array.from({ length: Number($('autoTimes').value) }, (_, i) => (first + i * 4) % 24); // four hours apart
    const topics = $('autoTopics').value.split('\n').map((t) => t.trim()).filter(Boolean);
    const empty = $('autoEmpty').value;
    if (startsWith('idea') && !topics.length && empty !== 'ai') throw new Error('Maglagay ng kahit isang paksa.');
    // The idea of the board is only the place where the topics go; the check of the graph wants a word there.
    const copy = structuredClone(graph);
    for (const n of copy.nodes) if (n.type === 'idea' && !n.values.topic.trim()) n.values.topic = topics[0] || 'Paksa mula sa Research bot';
    const [wrong] = problems(copy);
    if (wrong) throw new Error(wrong.text);
    const own = copy.nodes.filter((n) => isReady(copy, n) && goesAlone(copy, n)).map((n) => TYPES[n.type].name);
    if (own.length && !confirm(`Kusang ipo-post ang bawat video ng automation na ito sa ${own.join(', ')}, nang hindi mo muna napapanood. Ituloy?`)) { autoSay('Hindi pa naka-on.'); return; }
    const auto = {
      id: autoNow?.id || newAutoId(), on: true,
      name: autoNow?.name || nameOfAuto(topics), days: [...$('autoDays').querySelectorAll('input:checked')].map((b) => Number(b.value)), hours, topics, again: empty === 'again', refill: empty === 'ai', niche: topics.join(', ').slice(0, 200), graph: copy,
    };
    if (!await voiceForCloud(askBox, copy)) { autoSay('Hindi pa naka-on. Kailangan ang Google key para sa boses na Tagalog, o pumili ng English na boses.', true); return; }
    autos = (await askBox({ action: 'autoSave', auto })).list;
    autoNow = autos.find((a) => a.id === auto.id);
    showAutos();
    fillAuto();
    autoSay(`Naka-on na, pati ang Bot office. Unang video: ${whenName(autoNow.next)}. Puwede mong patayin ang phone o PC.`);
  });
});
if (!sessionStorage.getItem('editor-cloud')) loadAutoList(false).catch(() => {}); // only the line at the top; the window says what is wrong

/* ---------- long videos, part by part ---------- */
let piece = null; // { n, of, from, all }: the part that is being made
// What has no place in this part; empty when it has.
function notHere(node) {
  const { n, of } = piece; const v = node.values;
  if (['best', 'short', 'fit'].includes(node.type)) return 'Nilaktawan: para lang ito sa maikling video';
  if (node.type === 'chapters') return 'Isusulat ito kapag buo na ang video'; // the parts are the chapters
  if (n && ((TYPES[node.type].ends && !['export', 'subtitle'].includes(node.type)) || node.type === 'title3d')) return 'Ginawa na sa unang bahagi';
  if (node.type === 'cta' && n !== { simula: 0, gitna: Math.floor(of / 2), dulo: of - 1 }[v.where]) return 'Ilalagay ito sa ibang bahagi';
  return '';
}
async function makeLong(script, list, work, signal) {
  const whole = results[script.id]; const { scenes: all, cuts } = whole;
  const films = list.filter((n) => n.type === 'export');
  const { quota = 0, usage = 0 } = await navigator.storage.estimate().catch(() => ({})); const need = all.length * 15 * 0.27e6 * 2.2;
  if (quota && quota - usage < need) throw new Error(`Kulang ang space para sa ganito kahabang video. Mga ${(need / 1e9).toFixed(1)} GB ang kailangan. Paikliin ang Haba, o magbakante sa device.`);
  const name = await filmName([list.map((n) => [n.id, n.type, n.values]), all.map((s) => s.say), keyOf(mediaOf(script).list)]);
  await onlyFilm(name); await navigator.storage.persist?.().catch(() => {});
  let done = 0;
  try {
    for (let n = 0, from = 0; n < cuts.length; from += cuts[n], n++) {
      if (!await partOf(`${name}:${n}`)) {
        piece = { n, of: cuts.length, from, all: all.length, story: all.map((s) => s.picture).join(' ') }; status(`Bahagi ${n + 1} ng ${cuts.length}`);
        results[script.id] = { ...whole, scenes: all.slice(from, from + cuts[n]), whole };
        for (const x of films) delete results[x.id];
        await work(list);
        const blobs = Object.fromEntries(films.flatMap((x) => (results[x.id]?.video ? [[x.id, results[x.id].video]] : [])));
        if (!Object.keys(blobs).length) throw new Error('Walang nagawang video sa bahaging ito.');
        for (const x of list) if (x.type === 'subtitle' && results[x.id]?.file) blobs[x.id] = results[x.id].file;
        await keepPart(`${name}:${n}`, blobs);
      }
      done++;
    }
    const kept = []; for (let n = 0; n < cuts.length; n++) kept.push(await partOf(`${name}:${n}`));
    const long = await lengthsOf(kept.map((k) => k[films[0].id])); const at = long.map((_, i) => long.slice(0, i).reduce((a, b) => a + b, 0));
    for (const x of list) {
      if (x.type === 'subtitle') await keep(x.id, { file: new Blob([joinSrt(await Promise.all(kept.map((k) => k[x.id]?.text() || '')), at)], { type: 'application/x-subrip' }), fileName: 'subtitle.srt', note: 'Subtitle ng buong video' });
      if (x.type === 'chapters' && whole.titles) { const clock = (s) => `${s >= 3600 ? `${Math.floor(s / 3600)}:${String(Math.floor(s / 60) % 60).padStart(2, '0')}` : Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`; await keep(x.id, { parts: [{ title: 'Chapters para sa YouTube', text: whole.titles.map((t, i) => `${clock(at[i])} ${t}`).join('\n') }], note: `${whole.titles.length} chapter ng buong video` }); }
    }
    for (const x of films) {
      const blobs = []; for (let n = 0; n < cuts.length; n++) { const b = (await partOf(`${name}:${n}`))[x.id]; if (b) blobs.push(b); }
      if (!blobs.length) continue;
      mark(x.id, 'now', 'Pinagdudugtong ang mga bahagi…');
      const video = await joinFilms(blobs, { tell: (say, part) => showWork(x.id, say, null, part), signal });
      await keep(x.id, { ...results[x.id], name: results[x.id]?.name || 'video.mp4', video, note: `Buo na, mula sa ${blobs.length} bahagi (${Math.round(video.size / 1048576)} MB). I-download agad.` });
    }
  } catch (error) {
    if (done && !signal.aborted) error.message += ` Naka-save ang ${done} sa ${cuts.length} bahagi. Pindutin ulit ang Simulan mamaya para ituloy.`;
    throw error;
  } finally { piece = null; results[script.id] = whole; await saveResults(); }
}
// One idea of the queue: the topic goes into the node at the beginning, everything runs, and the film comes back with its words.
let inQueue = null; let queue = null;
const starter = () => graph.nodes.find((n) => ['idea', 'prompt'].includes(n.type) && !isOff(graph, n) && graph.nodes.some((x) => TYPES[x.type].out === 'video' && ancestors(graph, x.id).includes(n)));
async function makeOne(topic) {
  const node = starter(); if (!node) return { begun: false, why: 'Kailangan ng node na Ideya sa simula.' }; const was = node.values.topic; inQueue = { begun: false, stopped: false, why: '' }; const run = inQueue;
  for (const n of graph.nodes) if (results[n.id]?.video) delete results[n.id]; // an older film is not taken for this one
  node.values.topic = topic; states.clear(); render();
  try { await start(true); } finally { inQueue = null; if (nodeOf(graph, node.id)) nodeOf(graph, node.id).values.topic = was; saveGraph(); }
  const film = graph.nodes.filter((n) => results[n.id]?.video).sort((a, b) => ancestors(graph, b.id).length - ancestors(graph, a.id).length)[0]; if (!film || !run.begun || run.stopped) return run;
  const r = results[film.id]; const { title = '', text = '', tags = '', comment = '' } = wordsFor(film) || {}; const about = graph.nodes.map((n) => results[n.id]).find((x) => x?.words && !x.words.platform)?.words.text || ''; const held_ = graph.nodes.some((n) => results[n.id]?.held);
  return { ...run, film: { video: r.video, name: r.name || 'video.mp4', picture: coverFor(film), score: r.flop?.to || r.looked?.score || 0, held: held_, kit: { title, text, about, tags, comment } } };
}
// Only what failed is done again: the words that were not written, the pictures that did not come. Nothing is posted here; that stays with the node of each app.
const failedNodes = () => graph.nodes.filter((n) => states.get(n.id)?.kind === 'bad'); let mending = false;
const canMend = () => failedNodes().filter((n) => TRIED.has(n.type) && n.type !== 'export' && canTry(n));
async function mendFailed() {
  if (!free() || mending) return; const list = failedNodes(); if (!list.length) { status('Walang pumalya.'); return; } if (!await passwordReady()) return; if ($('outcomeDialog').open) $('outcomeDialog').close();
  const small = canMend().sort((a, b) => order.indexOf(a) - order.indexOf(b)); if (!graph.nodes.some((n) => results[n.id]?.video) || !small.length) { if (list.every((n) => TYPES[n.type].posts || ['check', 'flop'].includes(n.type))) { status('Buksan ang node na pumalya. Ikaw ang magpapasya roon kung ipo-post.'); openNode(list[0].id, true); return; } start(); return; } // the film itself has to be made again
  mending = true; const kept = new Map(states); let done = 0; try { for (const [i, n] of small.entries()) { desk?.say(`Inaayos ${i + 1} ng ${small.length}`, TYPES[n.type].name); await tryNode(n); const now = states.get(n.id); kept.set(n.id, now || { kind: '', say: '' }); if (now?.kind === 'done') done += 1; if (!now?.kind) break; } } finally { mending = false; }
  for (const [id, state] of kept) if (nodeOf(graph, id)) states.set(id, state); closeNode(true); for (const n of graph.nodes) if (n.type === 'check' && results[n.id]?.held && filmOf(n)?.video) await managerCheck(n); // it may have been held because the title was missing
  render(); const still = failedNodes().filter((n) => !TYPES[n.type].posts).map((n) => TYPES[n.type].name); if (still.length) status(`Tapos na ang video, pero hindi natuloy ang ${still.join(', ')}. Nasa node ang dahilan.`, true); else { status(`Naayos na: ${done} node. Hindi ginalaw ang video.`); showOutcome(); }
}
setRepair({ list: () => failedNodes().map((n) => [TYPES[n.type].name, states.get(n.id).say || 'Hindi natapos']), run: mendFailed });
async function start(sure = false) { // sure: the owner has just chosen where it goes by itself
  const ready = graph.nodes.filter((n) => isReady(graph, n) && !(inQueue && (TYPES[n.type].posts || TYPES[n.type].office || ['posting', 'schedule'].includes(n.type)))); // one of many is only made, never posted by itself
  const why = whyNot(ready); if (inQueue) inQueue.why = why || 'Hindi nasimulan. Tingnan ang kulang sa mga node.';
  if (why) return status(why, true);
  const own = ready.filter((n) => goesAlone(graph, n)).map((n) => TYPES[n.type].name);
  const agreed = own.join(','); // asked once for the same apps, then it is automatic
  if (own.length && !sure && localStorage.getItem('auto-post-ok') !== agreed && !sessionStorage.getItem('editor-cloud') && !confirm(`Kusang ipo-post ang video sa ${own.join(', ')} kapag natapos, nang hindi mo muna napapanood. Isang beses lang itong itatanong. Ituloy?`)) return undefined;
  if (own.length) localStorage.setItem('auto-post-ok', agreed);
  if (await store.read('project').then((p) => p?.clips?.length, () => 0) && !await makeRoom()) return undefined;
  if (!await passwordReady() || !await voicesReady(ready)) return undefined;
  if (ready.some((n) => n.type === 'toon' && n.values.show === 'tao') && !await pexelsReady()) return status('Ilagay ang libreng Pexels key para sa tunay na tao, o piliin ang Iginuhit sa Animation.', true);
  if (ready.some((n) => n.type === 'toon' && n.values.show === 'flow' && ancestors(graph, n.id).some((x) => x.type === 'script' && isLong(x)))) return status('Hanggang 3 minuto lang ang Google Flow sa isang video, dahil ikaw ang gagawa ng bawat clip. Paikliin ang Haba sa Script.', true);
  const photo = ready.filter((n) => n.type === 'toon' && (['ai', 'aivideo'].includes(n.values.show) || (!n.values.show && Object.hasOwn(DRAMAS, n.values.style)))); const paid = photo.filter((n) => n.values.show === 'aivideo');
  if (!sessionStorage.getItem('editor-cloud')) {
    if (paid.length && !falKey()) return status('Kailangan ng fal.ai key ang AI video. Ilagay ito sa Settings, AI key at gastos, o piliin ang libreng AI larawan sa Animation.', true);
    if (photo.some((n) => n.values.show === 'ai') && !await cfReady()) return status('Ilagay ang libreng Cloudflare key para sa AI larawan, o pumili ng iba sa Animation.', true);
    if (paid.length) {
      const cost = paid.reduce((sum, n) => { const s = ancestors(graph, n.id).find((x) => x.type === 'script'); const long = Number(s?.values.seconds || 30); return sum + (long >= 180 ? Math.ceil(long / 30) : Math.round(long / 6)) * PRICE.move; }, 0);
      if (!may(cost)) return status(`Mga ${dollars(cost)} ang kailangan ng AI video na ito, pero lampas iyon sa limit mo ngayong araw. Itaas ang limit sa Settings, AI key at gastos, paikliin ang Haba, o piliin ang libreng AI larawan.`, true);
      if (!confirm(`Mga ${dollars(cost)} ang magagastos sa fal.ai mo para sa AI video na ito. Ituloy?`)) return undefined;
    }
  }
  const control = new AbortController(); if (inQueue) Object.assign(inQueue, { begun: true, why: '' });
  stop = () => control.abort(); times.clear(); desk?.begin();
  status('');
  held = '';
  $('hint').hidden = true;
  for (const n of graph.nodes) if (TYPES[n.type].ends && n.type !== 'night' && (!graph.only || graph.only.includes(n.id))) delete results[n.id]; // old videos would look like new ones
  for (const n of graph.nodes) if (!graph.only && !isReady(graph, n)) states.set(n.id, { kind: 'skip', say: isOff(graph, n) ? 'Nakapatay, kaya nilaktawan' : 'Hindi kasama: hindi nakakabit sa simula' });
  render();
  const lock = await navigator.wakeLock?.request('screen').catch(() => null);
  const kept = await store.read('story').catch(() => null); // the story the user was writing in the editor
  if (kept) await store.write('storyKeep', kept);
  let problem = '';
  try {
    for (const n of ready) if (['idea', 'files'].includes(n.type)) states.set(n.id, { kind: 'done', say: '' });
    for (const n of ready) if (n.type === 'prompt' && childrenOf(graph, n.id).length) await writePrompt(n, control.signal);
    for (const n of ready) if (n.type === 'calendar' && childrenOf(graph, n.id).length) await takeDay(n, control.signal);
    for (const n of ready) if (n.type === 'trend' && childrenOf(graph, n.id).length) await findTrends(n, control.signal);
    for (const n of ready) if (n.type === 'research' && childrenOf(graph, n.id).length) await doResearch(n, control.signal);
    for (const n of ready) if (n.type === 'script') await writeScript(n, control.signal);
    const work = async (list) => {
      for (const n of list.filter((x) => ['voice', 'myvoice', 'tts', 'narrator', 'cast', 'speech'].includes(x.type)).sort((a, b) => ancestors(graph, a.id).length - ancestors(graph, b.id).length)) await ({ speech: makeSpeech, tts: makeTts, narrator: makeTts, cast: makeCast }[n.type] || makeVoices)(n, control.signal);
      for (const n of list) if (n.type === 'toon') await drawScenes(n, control.signal);
      for (const n of list) {
        if (TYPES[n.type].out !== 'clips') continue;
        const { ends, lines } = nextOf(graph, n.id);
        if (ends.length || lines.length) await editFrom(n, control.signal);
        for (const bots of childrenOf(graph, n.id)) if (bots.type === 'live') { const live = await goLive(bots, control.signal); if (childrenOf(graph, bots.id).length) await editFrom(bots, control.signal, live); }
      }
    };
    const long = ready.filter((n) => n.type === 'script' && isLong(n) && results[n.id]?.cuts?.length > 1);
    const under = (script) => ready.filter((n) => ancestors(graph, n.id).includes(script));
    const rest = ready.filter((n) => !long.some((x) => under(x).includes(n)));
    await work(rest);
    for (const x of long) await makeLong(x, under(x).filter((n) => !filmOf(n)), work, control.signal);
    for (const n of ready) if (n.type === 'finish' && filmOf(n)?.video) await finishFilm(n, control.signal);
    for (const n of ready) if (n.type === 'flop' && filmOf(n)?.video) await flopFix(n, control.signal);
    projects.clear();
    for (const n of ready) if (n.type === 'check' && filmOf(n)?.video) await managerCheck(n);
    for (const n of ready) if (['posting', 'schedule'].includes(n.type) && filmOf(n)?.video) await postingBot(n);
    for (const n of ready) if (TYPES[n.type].posts && filmOf(n)?.video) await sendOff(n, control.signal);
    await putCovers(control.signal);
    const run = {}; // comments and chats are looked at once
    for (const n of ready) if (TYPES[n.type].office && filmOf(n)?.video) await afterWork(n, control.signal, run);
  } catch (error) {
    if (!control.signal.aborted) console.warn(error);
    problem = control.signal.aborted ? 'Itinigil.' : error.message;
    for (const [id, state] of states) if (state.kind === 'now') states.set(id, { kind: control.signal.aborted ? '' : 'bad', say: problem });
  }
  if (!problem && !graph.only) for (const n of ready) if (n.type === 'prompt' && results[n.id]) results[n.id].used = true; // the next run may have a new one
  if (!problem && ready.some((n) => n.type === 'prompt')) await saveResults();
  await returnStory(kept);
  await saveResults();
  lock?.release().catch(() => {});
  stop = null;
  teller.end(problem); desk?.end(problem);
  closeTray();
  render();
  saveGraph();
  if (inQueue) { Object.assign(inQueue, { stopped: control.signal.aborted, why: problem || [...states].filter(([, s]) => s.kind === 'bad').map(([id, s]) => `${TYPES[nodeOf(graph, id).type].name}: ${s.say}`)[0] || '' }); return undefined; }
  if (graph.only) { // a trial of one node
    if (mending) return undefined; const one = nodeOf(graph, graph.only[0]); const bad = states.get(one.id)?.kind === 'bad'; $('inspector').classList.toggle('high', !isWide() && !bad && !problem); openNode(one.id); // on a phone there has to be room to watch it
    return status(problem || (bad ? `Hindi natuloy ang ${TYPES[one.type].name}. Nasa node ang dahilan.` : `Tapos na ang ${TYPES[one.type].name}. Hindi ginalaw ang ibang node.`), Boolean(problem || bad));
  }
  const film = graph.nodes.find((n) => results[n.id]?.video);
  const sent = graph.nodes.filter((n) => results[n.id]?.url).map((n) => TYPES[n.type].name);
  if (!problem && film) { goTo(film.id); showOutcome(); }
  const missed = !problem && [...states].flatMap(([id, state]) => (state.kind === 'bad' ? [TYPES[graph.nodes.find((n) => n.id === id)?.type]?.name] : [])).filter(Boolean);
  if (!problem && graph.nodes.some((n) => results[n.id]?.held)) return status('Tapos na ang video, pero hindi muna ipinost: may nakitang mali. Nasa node ang dahilan.', true);
  if (missed?.length) return status(`Tapos na ang video, pero hindi natuloy ang ${missed.join(', ')}. Nasa node ang dahilan.`, true);
  return status(problem || (sent.length ? `Tapos na, at na-post na sa ${sent.join(', ')}.` : 'Tapos na ang lahat ng node. Panoorin muna ang video bago i-post.'), Boolean(problem));
}
async function returnStory(story) {
  await (story ? store.write('story', story) : store.erase('story')).catch(() => {});
  await store.erase('storyKeep').catch(() => {});
}
// Every node is looked at before the work begins: whether it is connected and has what it needs.
let scanning = false;
async function scanFirst() {
  if (sessionStorage.getItem('editor-cloud') || !graph.nodes.length) return;
  const hurry = navigator.webdriver && !sessionStorage.getItem('scan-slow'); // a machine that presses the button does not have to see it
  const wrong = new Set([...problems(graph).map((p) => p.id), ...graph.nodes.filter((n) => n.type === 'files' && !files.get(n.id)?.length).map((n) => n.id)]);
  const order = [...graph.nodes].sort((a, b) => ancestors(graph, a.id).length - ancestors(graph, b.id).length || a.x - b.x);
  const count = (kind) => order.filter((n) => resultOf(n.id) === kind).length; const resultOf = (id) => (!isReady(graph, nodeOf(graph, id)) ? 'off' : wrong.has(id) ? 'bad' : 'ok');
  const eyeOf = hurry ? null : createRadar(placed(order).map((s) => ({ ...s, kind: resultOf(s.id) })), { size: 168 }); if (eyeOf) { eyeOf.el.classList.add('floats'); document.querySelector('.board-area').append(eyeOf.el); }
  if (!hurry) { scanning = true; fit(); $('space').classList.add('scanning'); $('run').textContent = 'Ini-scan…'; status(`Ini-scan ang ${order.length} node…`); }
  const done = scanAll(order.map((n) => [n.id, cardOf(n.id)]).filter(([, card]) => card), resultOf, eye.scale, (card) => { // the board follows the beam when a node is out of sight
    if (hurry) return; const [box, board] = [card.getBoundingClientRect(), $('space').getBoundingClientRect()]; const low = box.bottom - (board.bottom - 90); const right = box.right - (board.right - 20);
    if (low > 0) eye.y -= Math.min(low + board.height * 0.4, box.top - board.top - 90); if (right > 0) eye.x -= right + board.width * 0.3; if (low > 0 || right > 0) look();
  }); if (hurry) return;
  await done; const [bad, off] = [count('bad'), count('off')]; status([`Na-scan ang ${order.length} node.`, bad ? `${bad} ang may kulang.` : 'Handa ang lahat ng nakakabit.', off && `${off} ang hindi kasama.`].filter(Boolean).join(' '), bad > 0);
  await new Promise((ok) => { setTimeout(ok, 450); }); eyeOf.stop(); eyeOf.el.remove(); scanning = false; $('space').classList.remove('scanning'); $('run').textContent = 'Simulan';
}
$('run').addEventListener('click', () => {
  if (scanning) return undefined;
  if (!stop) return scanFirst().then(() => start(false));
  stop();
  $('run').textContent = 'Itinitigil…';
  return undefined;
});

/* ---------- opening the page ---------- */

const interrupted = await store.read('storyKeep').catch(() => null);
if (interrupted) await returnStory(interrupted); // the page was closed in the middle of a run
let saved = null;
let toTie = ''; // where the Schedule of an older board wrote its reminder for
try { const raw = JSON.parse(localStorage.getItem(KEY)); toTie = raw?.nodes?.find((n) => n.type === 'schedule')?.values?.app || ''; saved = readGraph(raw); } catch { /* nothing usable saved */ }
results = await store.read('nodes').catch(() => null) || {};
for (const [id, r] of Object.entries(results)) if (r.whole) results[id] = r.whole; // the page was closed in the middle of a long video
graph = saved || mine(EXAMPLES.auto[1]());
let tied = false; // boards from before the Live editor stood after the Export get it once
if (!sessionStorage.getItem('editor-cloud') && !localStorage.getItem('nodes-tied-3')) { if (saved) past.push(JSON.stringify(graph)); tied = tieNodes() && Boolean(saved); const gate = toTie && graph.nodes.find((n) => n.type === 'schedule' && parentOf(graph, n.id)); if (gate) for (const id of toTie === 'all' ? ['facebook', 'tiktok'] : [toTie]) if (TYPES[id]?.posts && !appsOf(gate).some((n) => n.type === id)) { attachApp(gate, id); tied = true; } if (!tied) past = []; localStorage.setItem('nodes-tied-3', '1'); if (tied) saveGraph(); }
else if (!saved) tieNodes();
if (saved) for (const [id, list] of await store.read('nodeMedia').catch(() => null) || []) if (['idea', 'files', 'prompt'].includes(nodeOf(graph, id)?.type)) files.set(id, list);
// What the site can post to now: asked once, only when the board has an app and somebody is signed in.
let site = null; let siteAsked = false;
function askSite() { if (siteAsked || sessionStorage.getItem('editor-cloud') || !sessionStorage.getItem(PASSWORD) || !graph.nodes.some((n) => TYPES[n.type].posts)) return; siteAsked = true; askBox({ action: 'accounts' }).then((got) => { site = { on: Object.keys(got || {}).filter((k) => got[k]?.can?.includes?.('post') || (got[k] && !got[k].can)) }; }, (error) => { site = /lalagyan|storage/i.test(error.message) ? { shut: true, on: [] } : null; }).then(() => { steps?.draw(); hud?.drawn(); }); }
const missing = () => missingOf(graph, { chosen: (id) => files.get(id)?.length || 0, site });
const guardLines = () => { const word = sessionStorage.getItem(PASSWORD); const alone = graph.nodes.filter((n) => goesAlone(graph, n) && !isOff(graph, n)).map((n) => TYPES[n.type].name); return [
  [location.protocol === 'https:' ? 'ok' : 'note', 'Koneksyon', location.protocol === 'https:' ? 'Naka-encrypt (HTTPS)' : 'Test lang sa computer na ito'],
  [word ? 'ok' : 'note', 'Pagpasok', window.ownerDevice?.known() ? 'Device ng may-ari. Hindi itatanong ang password dito' : word ? 'Nakapasok hanggang isara ang tab' : 'Hindi pa nakakapasok. Itatanong ang password pagsimula'],
  ['ok', 'Password', 'Hindi naka-save sa listahan, console o video. Kusang nagtatago pagkalipas ng 20 segundo'],
  [site && !site.shut ? 'ok' : 'note', 'Mga account', site?.shut ? 'Sarado ang storage, kaya walang makakapag-post' : site ? `Nakakonekta: ${site.on.join(', ') || 'wala pa'}` : 'Hindi pa nasusuri. I-type ang scan'],
  [alone.length ? 'note' : 'ok', 'Kusang pag-post', alone.length ? `Kusang ipo-post sa ${alone.join(', ')}` : 'Walang ipo-post nang hindi mo pinipindot']]; };
desk = createConsole({ wonder: (text) => jarvis.wonder(text), reply: (ask) => jarvis.reply(ask), looks: () => { const n = graph.nodes.find((x) => x.type === 'toon' && !x.values.show && !isOff(graph, x)); if (!n) return false; compareStyles(n); return true; }, board: () => { const n = graph.nodes.find(boardable); if (!n) return false; storyboard(n); return true; }, guard: guardLines, mend: mendFailed, only: () => Boolean(graph.only), score: () => { const f = graph.nodes.map((n) => results[n.id]?.flop?.to || results[n.id]?.looked?.score || 0); return Math.max(0, ...f); }, usual: (type) => times.of([type]), nodes: () => order, missing, time: timeSay, running: () => Boolean(stop), press: (id) => $(id).click(), view: (id) => document.querySelectorAll('#viewAs button')[{ map: 1, jarvis: 2 }[id] || 0].click(), open: (id) => openNode(id, true), redraw: () => { steps.place(); steps.draw(); hud?.drawn(); },
  turn: (node, on) => { if (!canRest(node.type)) return false; if (Boolean(node.off) === on) switchNode(node); return Boolean(node.off) !== on; }, change: (node, name, value) => { remember(); node.values[name] = value; if (node.type === 'styleedit') ownStyle(node, name); states.delete(node.id); saveGraph(); render(); }, trial: (node) => (canTry(node) ? (tryNode(node), true) : false), add: (words) => { if (!free()) return; openAdd(); if (words) { $('kindFind').value = words; $('kindFind').dispatchEvent(new Event('input')); } },
  early: (text) => jarvis.early(text), wish: (words) => { const said = jarvis.plan(words); if (said) desk.told('Jarvis', said); else wishWords(words); }, result: () => (graph.nodes.some((n) => results[n.id]?.video) ? showOutcome : null) });
// What is said to Jarvis is the same as what is typed in the console. A start that would post by itself waits for the finger, because a word can be heard wrongly.
const wishWords = (words) => { $('wish').click(); $('wishText').value = words; $('wishText').dispatchEvent(new Event('input')); };
const jarvis = createJarvis({ film: () => { const from = [...graph.nodes].reverse(); const n = from.find((x) => x.type === 'export' && results[x.id]?.video) || from.find((x) => results[x.id]?.video); return n ? { video: results[n.id].video, name: results[n.id].name || 'video.mp4' } : null; }, start: () => { if (!stop) $('run').click(); }, alone: () => graph.nodes.some((n) => goesAlone(graph, n) && !isOff(graph, n)), show: () => showOutcome(), edit: (words) => wishWords(words), keeps: () => Object.values(results).some((r) => r.video), usual: () => { const m = readMine(); return { style: LOOKS.some(([id]) => id === m.style) ? m.style : '', seconds: m.seconds, to: m.to }; },
  begin(plan) { if (stop || !mayReplace()) return false; remember(); startOver(graphOf(plan, mine)); if (plan.own) { status('Handa na ang mga node. Piliin ang video mo sa node na Video ko, tapos pindutin ang Simulan.'); return true; } if (graph.nodes.some((n) => goesAlone(graph, n))) { status('May kusang magpo-post dito. Tingnan muna ang mga node, tapos pindutin ang Simulan.'); return true; } setTimeout(() => { if (!stop) $('run').click(); }, 900); return true; },
  told: (text) => desk.told('Jarvis', text), console: desk.el, graph: () => graph, order: () => order, states, off: (n) => isOff(graph, n) || !isReady(graph, n), say: workOf, running: () => Boolean(stop), lack: () => missing(), time: () => timeSay(), open: (id) => openNode(id, true),
  async hear(wav) { if (!await passwordReady()) throw new Error('Kailangan ng password para maintindihan ang boses.'); return heardWords(wav, sessionStorage.getItem(PASSWORD)); },
  // What the AI chose to do, by the same ways as an order that is typed.
  act({ act, what }) { if (act === 'make') { if (stop) return null; const said = jarvis.plan(`gawa ka ng video: ${what}`); if (said) desk.told('Jarvis', said); else wishWords(what); return null; } const order = { start: 'simulan', stop: 'itigil', fix: 'ayusin', result: 'resulta', node: `buksan ${what}` }[act]; if (order) return act === 'start' && graph.nodes.some((n) => goesAlone(graph, n) && !isOff(graph, n)) ? desk.write(order) : desk.order(order, true); if (act !== 'nodes' && Object.hasOwn(PAGES_OF, act)) { if (stop) return status('May tumatakbo pa. Hintayin munang matapos.'); location.href = PAGES_OF[act][0]; } return null; },
  command(text) { const words = text.replace(/^(?:(?:hey|hi|ok|okay|hoy)[ ,]+)?(?:jarvis|jervis|garvis)[ ,.!]*/i, '').trim(); if (!words) return 'Narito ako. Ano ang gagawin ko?'; const meant = meanOf(words); const what = meant.ask ? '' : readOrder(meant.order || words, order).order; if (what === 'run' && graph.nodes.some((n) => goesAlone(graph, n) && !isOff(graph, n))) { desk.write(words); return 'May kusang magpo-post dito. Pindutin ang Enter para tuloy.'; } return desk.order(words); }, result: () => graph.nodes.some((n) => results[n.id]?.video) });
$('space').append(jarvis.el);
steps = createSteps({ jarvis, data: dataLine, failed: () => (stop ? 0 : failedNodes().length), mend: mendFailed, desk, graph: () => graph, order: () => order, states, brief: summaryOf, work: workOf, glimpse, stateName, missing, time: timeSay, finished: () => (graph.nodes.some((n) => results[n.id]?.video) ? showOutcome : null), open: (id) => openNode(id, true), viewed: () => hud?.looked(), docked: () => { if (!stop && graph.nodes.length && graph.nodes.every((n) => cardOf(n.id))) fit(graph.wide ? 0.74 : 0.72); }, add: () => { if (free()) openAdd(); }, rest: (node) => switchNode(node), tie: () => { if (!free()) return; remember(); const wired = wireAll(graph).length; tieNodes(); if (!wired) { past.pop(); status('Walang lugar para sa node na iyon. Alisin ito, o magdagdag ng simula gaya ng Ideya o Video ko.', true); return; } changed(); tidy(); }, pick: (node) => pickFiles(node, true), running: () => Boolean(stop), picked: () => picked });
// What the Node Scanner looks at besides the nodes. Every line is really asked; nothing is guessed.
const askedServer = async () => { const word = sessionStorage.getItem(PASSWORD); const sent = Date.now(); const r = await fetch('/api/script', { method: 'POST', headers: { 'content-type': 'application/json', ...(word && { 'x-editor-password': encodeURIComponent(word) }) }, body: '{}' }); return { status: r.status, ms: Date.now() - sent, word }; }; // an empty question: it uses nothing of the free AI
const scanner = createScanner({ can: () => !stop && !missing().some((m) => m.stops), run: () => $('run').click(), open: (id) => { goTo(id); openNode(id, true); },
  nodes: () => { const lack = missing(); return order.map((n) => { const m = lack.find((x) => x.id === n.id); const broken = states.get(n.id)?.kind === 'bad'; return { id: n.id, x: n.x, y: n.y, name: TYPES[n.type].name, kind: isOff(graph, n) || !isReady(graph, n) ? 'off' : m?.stops ? 'bad' : m || broken ? 'warn' : 'ok', why: m?.text || (broken ? `Hindi natuloy noong huli: ${states.get(n.id).say}` : '') }; }); },
  checks: [
    ['AI server', async () => { if (!navigator.onLine) return { kind: 'bad', text: 'Walang internet' }; const { status: code, ms, word } = await askedServer(); if (code === 400) return { kind: 'ok', text: `Sumasagot, ${ms} ms` }; if (code === 401 || code === 503 || !word) return { kind: 'warn', text: word ? 'Hindi tinanggap ang password' : 'Itatanong ang password pagsimula', act: ['Ilagay', () => passwordReady()] }; return { kind: 'warn', text: code === 429 ? 'Maraming subok. Maghintay ng 10 minuto' : `Hindi sumasagot nang maayos (${code})` }; }],
    ['Pagkakakilanlan', async () => (window.ownerDevice?.known() ? { kind: 'ok', text: 'Device ng may-ari, walang password na itatanong' } : sessionStorage.getItem(PASSWORD) ? { kind: 'ok', text: 'Nakapasok hanggang isara ang tab' } : { kind: 'warn', text: 'Hindi pa nakakapasok' })],
    ['Mga account', async () => { if (!graph.nodes.some((n) => TYPES[n.type].posts && !isOff(graph, n))) return { kind: 'ok', text: 'Walang app na kailangan sa mga node na ito' }; if (!site && sessionStorage.getItem(PASSWORD)) { siteAsked = false; askSite(); await new Promise((ok) => { let n = 0; const wait = setInterval(() => { if (site || ++n > 40) { clearInterval(wait); ok(); } }, 150); }); } return site?.shut ? { kind: 'warn', text: 'Sarado ang storage ng site. Magagawa ang video, pero ikaw ang mag-a-upload' } : site ? { kind: site.on.length ? 'ok' : 'warn', text: site.on.length ? `Nakakonekta: ${site.on.join(', ')}` : 'Wala pang nakakonektang account' } : { kind: 'warn', text: 'Hindi masuri ngayon' }; }],
    ['Espasyo ng device', async () => { const { quota = 0, usage = 0 } = await navigator.storage?.estimate?.() || {}; if (!quota) return { kind: 'warn', text: 'Hindi masuri sa browser na ito' }; const free_ = (quota - usage) / 1e6; return { kind: free_ < 300 ? 'bad' : free_ < 1000 ? 'warn' : 'ok', text: `${free_ >= 1000 ? `${(free_ / 1000).toFixed(1)} GB` : `${Math.round(free_)} MB`} ang puwede pang gamitin` }; }],
    ['Tagal', async () => ({ kind: 'ok', text: timeOnly() || 'Malalaman pagkatapos ng unang takbo' })],
  ] });
{ const b = Object.assign(make('button', 'I-scan', 'view-scan'), { type: 'button' }); b.addEventListener('click', () => $('scanNodes').click()); document.getElementById('viewAs').append(b); } // on a phone it stands beside List and Map
$('scanNodes').addEventListener('click', () => { if (stop) return status('May tumatakbo pa. Hintayin munang matapos.'); return scanner.open(); });
$('ownerHere').addEventListener('click', async () => { $('moreTools').hidePopover?.(); if (!confirm('Kalimutan ang device na ito? Itatanong na ulit ang password dito.')) return; try { await window.ownerDevice.drop(); status('Itatanong na ulit ang password sa device na ito.'); } catch { status('Hindi maabot ang server. Subukan ulit.', true); } });
$('moreTools').addEventListener('beforetoggle', () => { $('ownerHere').hidden = !window.ownerDevice?.known(); });
queue = createQueue({ idea: starter, make: makeOne, busy: () => Boolean(stop), stop: () => stop?.(), password: () => Promise.resolve(passwordReady()), note: status, tell: (place, topic) => desk?.say(place, topic), changed: () => { steps.draw(); $('manyRun').querySelector('small').textContent = queue?.running() ? queue.place() : queue?.left() ? `${queue.left()} pa ang natitira` : 'Ilang ideya, isang pindot'; },
  time: () => times.of(graph.nodes.filter((n) => isReady(graph, n) && !isOff(graph, n) && !TYPES[n.type].posts).map((n) => n.type)), ideas: async (count, used) => { const script = graph.nodes.find((n) => n.type === 'script'); const { ideas } = await askBox({ action: 'trend', niche: '', place: 'all', angle: '', to: script?.values.to || 'tl', count, used }); return ideas.map((i) => i.topic); },
  show: (f) => { $('outcomeTitle').textContent = 'Tapos na ang video'; $('outcomeNote').textContent = ''; $('outcomeList').replaceChildren(uploadKit({ verdict: verdictCard(f.video, { kit: f.kit, picture: Boolean(f.picture), score: f.score, acts: f.kit?.title ? { Title: ['Palitan', (box) => box.closest('.up-kit').dispatchEvent(new Event('rename'))] } : null }), retitle: f.kit?.title ? (t) => { store.read('shelf').then((list) => store.write('shelf', (list || []).map((x) => (x.id === f.id ? { ...x, kit: { ...x.kit, title: t } } : x)))).catch((error) => console.warn(error)); } : null, video: f.video, name: f.name, picture: f.picture, srt: null, link: keptLink, note: (t) => { $('outcomeNote').textContent = t; }, first: '', score: f.score, heading: f.topic.slice(0, 90), kit: f.kit })); $('outcomeDialog').showModal(); } });
askSite();
hud = createHud({ missing, time: timeSay,
  graph: () => graph, eye, cardOf, states, running: () => Boolean(stop), go: (id) => { goTo(id); openNode(id, true); }, free, repair: () => { // only what is there already
    if (!free()) return; remember(); const wired = wireAll(graph).length; tieNodes(); if (!wired) { past.pop(); status('Walang lugar para sa node na iyon. Alisin ito, o magdagdag ng simula gaya ng Ideya o Video ko.', true); return; }
    states.clear(); held = ''; tidy(); status(`${wired} node ang ikinabit ko. Puwede itong i-undo.`);
  },
  moveTo: (x, y) => { eye.x = $('space').clientWidth / 2 - x * eye.scale; eye.y = $('space').clientHeight / 2 - y * eye.scale; look(); },
  start: (next, made) => {
    if (Object.values(results).some((r) => r.video) && !confirm('Papalitan nito ang mga node at ang mga natapos na video rito. Ituloy?')) return;
    remember(); startOver(next);
    status(made.own ? 'Handa na ang mga node. Piliin ang video mo sa node na Video ko, tapos pindutin ang Simulan.' : made.topic || ['trend', 'prompt'].includes(next.nodes[0].type) ? 'Handa na ang mga node. Pindutin ang Simulan.' : 'Handa na ang mga node. Isulat ang paksa sa node na Ideya.');
  },
});
$('wishClose').addEventListener('click', () => $('wishDialog').close());
dispatchEvent(new Event('nodes-ready')); // the opening screen goes (boot.js)
await document.fonts.ready;
// Once: a long line of before, which was only seen in part, goes into rows. It can be undone, and what the owner placed is not touched again.
const inLine = saved && isWide() && saved.wide && !localStorage.getItem('nodes-rows') && saved.nodes.length > 3 && new Set(saved.nodes.map((n) => Math.round(n.y / 40))).size <= 2; localStorage.setItem('nodes-rows', '1'); if (inLine) remember();
if (!saved || tied || inLine || saved.wide !== isWide() || !localStorage.getItem('nodes-compact')) tidy(); // older boards have places for the tall cards of before
else { render(); fit(graph.wide ? 0.74 : 0.72); }
if (tied) status('Inayos ko ang pila: Manager check, tapos Scheduler, tapos ang YouTube at iba pang app. Puwede itong i-undo.');

/* ---------- a plan from a chat app ---------- */

let goAfter = ''; // from Claude: what happens by itself when the video is chosen, 'cloud' or 'here'
async function usePlan(plan, go = '') {
  if (go !== 'now' || !posted()) if (Object.values(results).some((r) => r.video) && !confirm('Papalitan ng plano ng AI chat ang mga node at ang mga natapos na video rito. Ituloy?')) return;
  remember();
  const { scenes, people = [], ...next } = plan;
  startOver(next);
  const script = graph.nodes.find((n) => n.type === 'script');
  if (script && scenes.length) {
    results[script.id] = { sign: scriptSign(script), scenes, ...(people.length && { people }), note: `${scenes.length} eksena mula sa AI chat` };
    await saveResults();
    tidy();
  }
  if (script && go === 'now') { status('Utos ni Claude: sisimulan na ng mga bot.'); runOrder(); return; }
  if (go === 'again') { status('Nasimulan na dati ang utos na ito. Kung gusto mong gawin ulit, pindutin ang Simulan.'); return; }
  goAfter = !script && graph.nodes.some((n) => n.type === 'files') ? go : '';
  if (goAfter) { status(goAfter === 'cloud' ? 'Piliin ang video mo sa Video ko. Kusa na itong ipapadala sa 24/7, ie-edit at ia-upload kung iyon ang utos mo.' : 'Piliin ang video mo sa Video ko. Kusa nang magsisimula ang pag-edit.'); goTo(graph.nodes.find((n) => n.type === 'files').id); return; }
  status(script ? 'Handa na ang plano mo. Basahin ang script, tapos pindutin ang Simulan.' : 'Handa na ang plano mo. Piliin ang video mo, tapos pindutin ang Simulan.');
}
// From the AI chat of this site: the plan waits in the storage of the browser.
async function takeChat() {
  if (location.hash !== '#chat' || stop) return;
  history.replaceState(null, '', location.pathname);
  const plan = readPlan(await store.read('chatPlan').catch(() => null));
  await store.erase('chatPlan').catch(() => {});
  if (plan) await usePlan(mine(plan)); else status('Hindi nakarating ang script. Pindutin ulit ang Gawing video sa AI chat.', true);
}
async function takePlan() {
  const id = location.hash.match(/^#plan=([0-9a-f]{18})$/)?.[1];
  if (!id || stop) return;
  history.replaceState(null, '', location.pathname);
  if (!await passwordReady()) { status('Kailangan ang password para mabuksan ang plano. Buksan ulit ang link.', true); return; }
  try {
    const response = await fetch('/api/box', { method: 'POST', headers: { 'content-type': 'application/json', 'x-editor-password': encodeURIComponent(sessionStorage.getItem(PASSWORD)) }, body: JSON.stringify({ action: 'plan', id }) });
    if (response.status === 401) { sessionStorage.removeItem(PASSWORD); $('password').value = ''; }
    const body = await response.json();
    if (!response.ok) throw new Error(body.error);
    const plan = readPlan(body);
    if (!plan) throw new Error('Hindi mabasa ang plano. Humingi ng bagong link sa AI chat.');
    await usePlan(plan, ['cloud', 'here', 'now', 'again'].includes(body.go) ? body.go : '');
  } catch (error) { status(error instanceof TypeError ? 'Hindi maabot ang server. I-check ang internet.' : error.message, true); }
}
// From the YouTube page: a video that comes after one that did well.
async function takeIdea() {
  if (location.hash !== '#ideya' || stop) return;
  history.replaceState(null, '', location.pathname); const given = await store.read('nodesIdea').catch(() => null); await store.erase('nodesIdea').catch(() => {});
  if (!given?.topic || (Object.values(results).some((r) => r.video) && !confirm('Papalitan nito ang mga node at ang mga natapos na video rito. Ituloy?'))) return;
  remember(); const next = mine(EXAMPLES.komiks[1]()); next.nodes.find((n) => n.type === 'idea').values.topic = String(given.topic).slice(0, 900); next.nodes.find((n) => n.type === 'script').values.seconds = '30'; startOver(next); status('Handa na ang kasunod na video. Basahin o baguhin ang ideya, tapos pindutin ang Simulan.');
}
// What was asked of Jarvis on the home page: the same as "Utusan ang AI" here, with the words already in it.
function takeOrder() { if (location.hash !== '#utos' || stop) return; history.replaceState(null, '', location.pathname); let words = ''; try { words = sessionStorage.getItem('jarvis-wish') || ''; sessionStorage.removeItem('jarvis-wish'); } catch { /* nothing was kept */ } if (!words) return; document.querySelectorAll('#viewAs button')[2]?.click(); const said = jarvis.plan(words.slice(0, 400)); if (said) desk.told('Jarvis', said); else wishWords(words.slice(0, 400)); }
// From the pictures on the home page: a story in that style.
async function takeStyle() {
  const id = location.hash.match(/^#style=(\w{4,8})$/)?.[1]; if (!id || stop) return; history.replaceState(null, '', location.pathname);
  const style = id === 'flat' ? '' : id; if (!PICTURED.some(([s]) => s === style) || !mayReplace()) return;
  remember(); const next = mine(EXAMPLES[['bloke', 'komiks'].includes(style) ? style : 'piksel'][1]()); const toon = next.nodes.find((n) => n.type === 'toon'); toon.values.style = style; toon.values.show = ''; startOver(next); const idea = graph.nodes.find((n) => n.type === 'idea'); if (idea) openNode(idea.id, true); status('Handa na ang style. Isulat ang ideya mo, tapos pindutin ang Simulan.');
}
// From the page of the characters: #tauhan=<id> makes that one the lead of this video.
function takeHero() { const id = location.hash.match(/^#tauhan=([a-z0-9]{4,20})$/)?.[1]; if (!id || stop) return; history.replaceState(null, '', location.pathname); const c = characters().find((x) => x.id === id); if (!c) return; let toons = graph.nodes.filter((n) => n.type === 'toon'); if (!toons.length) { $('example').value = 'kuwentista'; $('example').dispatchEvent(new Event('change')); toons = graph.nodes.filter((n) => n.type === 'toon'); if (!toons.length) return void status(`Magdagdag muna ng node na Animation, tapos piliin doon si ${c.name}.`, true); const idea = graph.nodes.find((n) => n.type === 'idea'); if (idea && !idea.values.topic) idea.values.topic = `Kuwento tungkol kay ${c.name}`; } remember(); for (const n of toons) { n.values.mine = pack(c); if (n.values.show) n.values.show = ''; if (!LIT.includes(n.values.style)) n.values.style = 'block'; states.delete(n.id); } changed(); openNode(toons[0].id); status(`Si ${c.name} na ang bida ng video. Pindutin ang Simulan.`); }
// From the list of recipes in the app: #ayos=komiks.
function takeRecipe() { const id = location.hash.match(/^#ayos=(\w{2,20})$/)?.[1]; if (!id || stop) return; history.replaceState(null, '', location.pathname); if (!Object.hasOwn(EXAMPLES, id)) return; $('example').value = id; $('example').dispatchEvent(new Event('change')); if (!DAILY.includes(id)) status(`Handa na: ${EXAMPLES[id][0]}. Pindutin ang Simulan.`); }
let claude = null; // looks for orders of Claude
addEventListener('hashchange', () => { takeOrder(); takeStyle(); takeRecipe(); takeHero(); takeIdea(); takePlan(); takeChat(); autoFromLink(); });
await takePlan();
await takeChat();
await takeIdea();
await takeStyle(); takeOrder(); takeRecipe(); takeHero();
autoFromLink();

/* ---------- everything at once, from the page of the bots ---------- */

if (location.hash === '#gawin') {
  history.replaceState(null, '', location.pathname);
  const given = await store.read('handoff').catch(() => null);
  await store.erase('handoff').catch(() => {});
  if (given?.files?.length) {
    remember();
    startOver(mine(planAll(given)));
    files.set(graph.nodes[0].id, given.files);
    render();
    if (given.cloud) { openCloud(); await sendCloud(); } else await start(true);
  } else status('Hindi nakarating ang video. Piliin ulit ito sa node na Video ko.', true);
}
if (!sessionStorage.getItem('editor-cloud') && window.parent === window) {
  const { watchOrders } = await import('./claude-orders.js');
  claude = watchOrders({ ask: (values) => askBox(values), free: () => !stop && Boolean(sessionStorage.getItem(PASSWORD)) && posted() && !goAfter && !document.querySelector('dialog[open]'), go: async ({ id }) => { location.hash = `plan=${id}`; } });
}
