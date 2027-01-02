// The live editor: the video, its timeline and nine cursors that show what the bots are changing. The project itself is in the real editor,
// which runs out of sight (studio.js); this page draws what is in it and passes on what is asked.
import { withTeach } from './teach.js';
import { followTeach } from './teach-edit.js';
import { next as nextPicture } from './pace.js';
import { hush } from './kit-face.js';
import { BARE, bareOf, createKitPanel } from './kit-panel.js';
import { createMedia, place as placeMedia } from './live-media.js';
import { createPanes } from './live-panes.js';
import { createStyles } from './live-styles.js';
import { createStyleSync } from './style-sync.js';
import { voiceWish } from './voiceover.js';
import { fromSrt, groupWords, replaceWords, textOf, toSrt } from './captions.js';
import { ACCENT, createDeck, createScopes, faceOf } from './live-hud.js';
import { createCursors, cursorDialog } from './live-cursor.js';
import { drawFrame } from './draw.js';
import { EXTRA } from './effects.js';
import { createGrab } from './grab.js';
import { splitPost } from './graph.js';
import { openPhone } from './phone.js';
import { after, beatsOf, canPick, doubleAll, moveAll, pullToBeats, removeAll, room, splitOnBeats, there } from './group.js';
import { canPull, createHands, MOVES, paste, place, spanOf, take } from './hands.js';
import { createInspector } from './inspect.js';
import { use } from './kit.js';
import { homeOf, named, offered, timeOfStep, toolSteps, useStep } from './live-order.js';
import { createTeller } from './live.js';
import { keepStyle, keptStyles, MOVE_NAMES } from './copystyle.js';
import { bringReady } from './ready-styles.js';
import { studyVideo } from './mimic.js';
import { preset } from './mine.js';
import { applyBrand, isBranded, readBrand, removeBrand } from './brand.js';
import { latestBrand } from './brand-sync.js';
import { MOOD_NAMES } from './music.js';
import { createNarrator } from './narrator.js';
import { CREW, ownerOf, runCrew } from './nine.js';
import { correct, createGuide, isUpright, review } from './check.js';
import { readableStyle } from './plan.js';
import { list as allProjects, load as loadProject, makeRoom } from './projects.js';
import { openPublish } from './publish.js';
import { packFor } from './post-pack.js';
import { tongueOf } from './cover-cast.js';
import { createCleaner } from './clean-panel.js';
import { createReader } from './reader.js';
import { createTranscript } from './transcript.js';
import { RECIPES } from './recipes.js';
import { moved } from './glide.js';
import { steadyClips, steadySay } from './steady.js';
import { createTracker, greyOf, thin } from './track.js';
import { lookOf, matchTo } from './tone.js';
import { beatOnTime } from './song.js';
import * as store from './store.js';
import { onLive } from './studio.js';
import { createFlows } from './live-flow.js';
import { dressNew, openNew, takeNew } from './new-project.js';
import { openRvs } from './rvs.js';
import { obey as doOrder } from './flow-run.js';
import { createSmart } from './live-ai.js';
import { createScenes } from './live-scenes.js';
import { createBoard } from './live-board.js';
import { createInk } from './live-ink.js';
import { createRoom } from './live-room.js';
import { createThree } from './live-three.js';
import { createCover } from './live-cover.js';
import { createPeople } from './live-people.js';
import { createViral } from './live-viral.js';
import { createVfx } from './live-vfx.js';
import { techJobs } from './tech-jobs.js';
import { createLab } from './live-lab.js';
import { createRevise } from './live-revise.js';
import { createLinkStyle } from './link-style.js';
import { fitting } from './style-fit.js';
import { loadFont, styleOf } from './styles.js';
import { lengthOf, locate, remap, splitAt, startOf, totalOf } from './timeline.js';
import { peaksOf, wave } from './wave.js';

const $ = (id) => document.getElementById(id);
const make = (tag, className = '', text = '') => Object.assign(document.createElement(tag), { className, textContent: text });
const pause = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });
const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const calm = matchMedia('(prefers-reduced-motion:reduce)');
const PASSWORD = 'editor-password';

/* ---------- what to edit, and how ---------- */

let files = [];
let saved = false; // go on with the saved project
let recipe = RECIPES[0];
bringReady();
let copied = keptStyles(); // recipes measured from other videos, the newest first
let backFile = null;
const hasSaved = store.read('project').then((p) => Boolean(p?.clips?.length), () => false);
hasSaved.then((there) => { $('resume').hidden = !there; });
$('track').append(...MOOD_NAMES.map(([id, name]) => new Option(name, id)));
preset($('aspect'), 'shape');

function showPicked() {
  $('picked').replaceChildren(...(saved ? ['Ang huling project'] : files.map((f) => f.name)).map((name) => make('li', '', name)));
  $('go').disabled = $('alone').disabled = !saved && !files.length; $('goSay').textContent = saved ? 'Handa na ang huling project' : files.length ? `${files.length} file, handa na` : 'Pumili muna ng video';
  $('pick').className = $('go').disabled ? 'primary' : '';
  $('beginSay').textContent = '';
}
$('pick').addEventListener('click', () => $('file').click());
$('file').addEventListener('change', () => {
  if ($('file').files.length) { files = [...$('file').files]; saved = false; }
  $('file').value = '';
  showPicked();
});
$('resume').addEventListener('click', () => { saved = true; files = []; showPicked(); });
if (location.hash === '#huling') { // from the page of projects
  history.replaceState(null, '', location.pathname);
  hasSaved.then((there) => { if (there) $('resume').click(); });
}
let toRevise = false; // a finished video that only needs changes
let fresh = null; // a project from the window for new ones
if (location.hash === '#bago') {
  history.replaceState(null, '', location.pathname);
  Promise.all([takeNew(), hasSaved]).then(([made]) => { if (!made) return; fresh = made; files = made.files; saved = false; showPicked(); begin('alone'); });
}
if (location.hash === '#kuha') { // from the page that records
  history.replaceState(null, '', location.pathname);
  store.read('recorded').then((takes) => {
    if (!takes?.length) return;
    files = takes;
    saved = false;
    showPicked();
    store.erase('recorded').catch(() => {});
  }, () => {});
}
document.addEventListener('dragover', (e) => e.preventDefault());
document.addEventListener('drop', (e) => {
  e.preventDefault();
  const dropped = [...e.dataTransfer.files].filter((f) => /^(video|image)\//.test(f.type));
  if ($('begin').hidden || !dropped.length) return;
  files = dropped;
  saved = false;
  showPicked();
});
$('back').addEventListener('change', () => { if ($('back').value === 'image') $('backFile').click(); });
$('backFile').addEventListener('change', () => { backFile = $('backFile').files[0] || backFile; if (!backFile) $('back').value = ''; });
$('backFile').addEventListener('cancel', () => { if (!backFile) $('back').value = ''; });

/* samples of the styles, drawn by the code that draws the video */
const SAMPLE = [216, 270];
const robotSheet = new Image();
robotSheet.src = 'art/px-editor.webp';
const footage = Object.assign(document.createElement('canvas'), { width: SAMPLE[0], height: SAMPLE[1] });
const person = Object.assign(document.createElement('canvas'), { width: SAMPLE[0], height: SAMPLE[1] });
function drawScene(time) {
  const [w, h] = SAMPLE;
  const ctx = footage.getContext('2d');
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#5aa6e8');
  sky.addColorStop(0.62, '#ffd9a0');
  sky.addColorStop(0.63, '#5f9a5b');
  sky.addColorStop(1, '#3f7547');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);
  [[0.02, 0.24, 0.34], [0.24, 0.16, 0.26], [0.68, 0.18, 0.38], [0.85, 0.2, 0.24]].forEach(([x, wide, tall], i) => {
    ctx.fillStyle = ['#7f8fb8', '#a86f7e', '#6d7fae', '#b98a63'][i];
    ctx.fillRect(x * w, (0.63 - tall) * h, wide * w, tall * h);
  });
  const own = person.getContext('2d');
  own.clearRect(0, 0, w, h);
  const step = Math.floor(time * 3) % 2;
  own.drawImage(robotSheet, w * 0.14, h * (step ? 0.27 : 0.25), w * 0.72, w * 0.72 * (144 / 118));
  ctx.drawImage(person, 0, 0);
}
function drawRecipe(canvas, r, time, own = null) { // own: the colours and the font of the owner
  drawScene(time);
  const look = { ...styleOf(readableStyle(r.design, r.palette, [])), ...own };
  const words = ['ganito', 'ang', 'dating'].map((word, i) => ({ word, start: i * 0.7, end: (i + 1) * 0.7 }));
  const beat = Math.max(0, 1 - ((time * 1.6) % 1) * 3);
  const p = r.person;
  drawFrame(canvas.getContext('2d'), {
    el: footage, person, w: SAMPLE[0], h: SAMPLE[1], stamp: time, zoom: 1 + 0.12 * (r.moves?.includes('zoomIn') && r.quiet ? time / 5 : beat), elapsed: time, left: 9, index: 0, first: true, last: true,
    clip: { id: r.id, in: 0, out: 9, speed: 1, fit: 'cover', fx: r.fx && time % 2.4 > 1.1 ? r.fx : '', ...(p && { cut: 'person', fill: p.fill, fillColor: p.colors?.[Math.floor(time) % p.colors.length], rim: p.rim, clones: p.clones }) },
  }, {
    overlays: [], captions: [words], look, time, total: 5, font: look.font, size: 9, position: 88, color: look.color, highlight: look.highlight, upper: look.upper, filter: r.filter || 'none',
    brightness: r.tones?.[0] ?? 100, contrast: r.tones?.[1] ?? 100, saturate: r.tones?.[2] ?? 100, transition: 'none', transitionSeconds: 0.3, effect: r.style?.custom?.effect || r.effect || 'none', bar: r.bar || 'none', barColor: look.highlight,
    introText: '', outroText: '', handle: '', logo: null,
    texts: [{ text: r.words, start: 0, end: 9, y: r.hook === 'lower' ? 66 : r.behind ? 36 : 17, x: 50, size: r.hook === 'lower' ? 9 : 10, color: own?.color || '#ffffff', ...(own && { accent: own.highlight }), kind: r.hook, behind: r.behind }],
  });
}
const cards = new Map(); // recipe -> its canvas
function renderRecipes() {
  const list = [...copied, ...RECIPES.filter((r) => !copied.some((c) => c.name === r.name))]; // the ready styles are among the copied ones too
  cards.clear();
  $('recipes').replaceChildren(...list.map((r) => {
    const card = Object.assign(make('button'), { type: 'button' });
    const canvas = Object.assign(document.createElement('canvas'), { width: SAMPLE[0], height: SAMPLE[1] });
    card.setAttribute('role', 'radio');
    card.setAttribute('aria-checked', r === recipe);
    card.dataset.recipe = r.id;
    if (r.style) card.classList.add('copied');
    card.append(canvas, make('strong', '', r.name), make('small', '', r.about));
    card.addEventListener('click', () => { recipe = r; for (const other of $('recipes').children) other.setAttribute('aria-checked', other === card); });
    card.addEventListener('pointerenter', () => { hovered = r; });
    card.addEventListener('pointerleave', () => { if (hovered === r) hovered = null; });
    cards.set(r, canvas);
    return card;
  }));
  const fonts = [...new Set(list.map((r) => styleOf(readableStyle(r.design, r.palette, [])).font))];
  Promise.all([robotSheet.decode(), ...fonts.map((f) => loadFont(f))]).catch(() => {}).then(() => { for (const [r, canvas] of cards) drawRecipe(canvas, r, 1.62); });
}
let hovered = null;
setInterval(() => {
  if ($('begin').hidden || document.hidden || calm.matches || !robotSheet.complete) return;
  for (const r of new Set([recipe, hovered])) if (cards.has(r)) drawRecipe(cards.get(r), r, (performance.now() / 1000) % 5);
}, matchMedia('(hover:none)').matches ? 140 : 80);
renderRecipes();

// The AI only looks at six small pictures, and only with the password; everything else is measured on this device.
async function askEyes(body, signal) {
  const given = sessionStorage.getItem(PASSWORD);
  const response = await fetch('/api/pick', { method: 'POST', headers: { 'content-type': 'application/json', 'x-editor-password': encodeURIComponent(given) }, body: JSON.stringify(body), signal: AbortSignal.any([AbortSignal.timeout(45000), ...(signal ? [signal] : [])]) })
    .catch((error) => { throw error.name === 'AbortError' ? error : new Error(error.name === 'TimeoutError' ? 'Matagal sumagot ang AI. Subukan ulit.' : 'Hindi maabot ang server. I-check ang internet.'); });
  if (response.status === 401) sessionStorage.removeItem(PASSWORD);
  if (!response.ok) throw new Error((await response.json().catch(() => ({}))).error || 'Hindi sumagot ang AI.');
  return response.json();
}
const readWords = (image) => askEyes({ ask: 'words', image });
const study = (file, onStep, signal) => studyVideo(file, onStep, signal, sessionStorage.getItem(PASSWORD) ? readWords : null);
const LETTERS = { in: '+', out: '−', left: '←', right: '→', up: '↑', down: '↓', shake: '≈', punch: '!' };
function showShots(home, { shots }, thumbs = []) { // as wide as they are long
  home.replaceChildren(...shots.slice(0, 40).map((s, i) => {
    const li = make('li');
    li.style.flexGrow = Math.max(0.6, Math.min(4, s.seconds)).toFixed(2);
    if (thumbs[i]) li.style.backgroundImage = `url(${thumbs[i]})`;
    li.append(make('b', '', `${s.seconds.toFixed(1)}s`));
    if (LETTERS[s.move]) li.append(make('i', '', LETTERS[s.move]));
    li.title = `Shot ${i + 1}: ${s.seconds.toFixed(1)} segundo, ${MOVE_NAMES[s.move]}`;
    return li;
  }));
}
// A style that was learned on the start page: chosen at once, and ready to be changed.
function learned({ recipe: made, found, thumbs, wordsProblem }) {
  recipe = made;
  keepStyle(made);
  copied = [made, ...copied.filter((r) => r.name !== made.name)].slice(0, 20);
  $('aspect').value = made.aspect;
  renderRecipes();
  $('copyShots').replaceChildren();
  if (thumbs.length) showShots($('copyShots'), made.style, thumbs);
  $('copyFound').replaceChildren(...found.map((text) => make('li', '', text)));
  $('copyFit').replaceChildren(fitting(made));
  $('copySay').textContent = `Nakopya at napili na ang istilo. Pumili ng video mo sa itaas, tapos simulan.${wordsProblem ? ` Hindi nabasa ang estilo ng text: ${wordsProblem}` : made.style.words ? '' : ' Ilagay ang password para mabasa rin ang estilo ng text.'}`;
}
async function linkInfo(url) {
  const response = await fetch('/api/box', { method: 'POST', headers: { 'content-type': 'application/json', 'x-editor-password': encodeURIComponent(sessionStorage.getItem(PASSWORD) || '') }, body: JSON.stringify({ action: 'linkInfo', url }), signal: AbortSignal.timeout(30000) }).catch(() => { throw new Error('Hindi maabot ang server. I-check ang internet.'); });
  if (response.status === 401) sessionStorage.removeItem(PASSWORD);
  const answer = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(answer.error || 'Hindi mabuksan ang link.');
  return answer;
}
const linkTools = { ready: () => passwordReady(), info: linkInfo, readWords: () => (sessionStorage.getItem(PASSWORD) ? readWords : null) };
createLinkStyle($('copyLink'), { ...linkTools, study, done: learned, pick: () => $('copyFile').click() });
$('copy').addEventListener('click', () => $('copyFile').click());
$('copyFile').addEventListener('change', async () => {
  const file = $('copyFile').files[0];
  $('copyFile').value = '';
  if (!file) return;
  $('copy').disabled = true;
  $('copyPart').hidden = false;
  $('copyShots').replaceChildren();
  $('copyFound').replaceChildren();
  $('copySay').textContent = 'Pinapanood ang video at sinusukat ang bawat shot…';
  try { learned(await study(file, (part) => { $('copyPart').value = part; }));
  } catch (error) { console.warn(error); $('copySay').textContent = error.message; }
  $('copy').disabled = false;
  $('copyPart').hidden = true;
});

function passwordReady() {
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

/* ---------- the nine bots ---------- */

const crew = new Map(); // id -> { chip, line, say, state }
const cursors = createCursors({ home: $('cursors'), stage: $('stage'), tones: ACCENT, calm: matchMedia('(prefers-reduced-motion:reduce)'), quiet: () => Boolean(ed?.player.playing) }); // the pointers of the nine, and that of the person
{ let box = null; const b = Object.assign(make('button'), { id: 'cursorSet', type: 'button', textContent: 'Cursor' }); b.title = 'Itsura, pindot at bakas ng mga cursor'; b.addEventListener('click', () => { box ||= cursorDialog(cursors); box.open(); }); $('tools').append(b); }
for (const bot of CREW) {
  const chip = Object.assign(make('button'), { type: 'button' });
  const face = make('span', 'bot');
  face.append(faceOf(bot.id));
  const line = make('small');
  chip.append(face, make('strong', '', bot.name), line);
  chip.title = bot.about;
  chip.style.setProperty('--tone', ACCENT[bot.id]);
  const item = make('li');
  item.append(chip);
  $('crew').append(item);
  cursors.add(bot.id, bot.name);
  const entry = { ...bot, chip, line, state: '', at: { lane: bot.lane, time: 0 } };
  crew.set(bot.id, entry);
  chip.addEventListener('click', () => { only = only === bot.id ? '' : bot.id; showLog(); });
}
$('beginCrew').append(...CREW.map(({ id }) => { const s = make('span', 'bot'); s.append(faceOf(id)); return s; }));
createDeck($('deck'), CREW, (text) => obey(text), () => Boolean(running));
const panes = createPanes((pane, byHand) => { if (pane === 'order' && byHand && matchMedia('(pointer:fine)').matches) $('wish').focus({ preventScroll: true }); });
let more = null; import('./live-more.js').then(({ createMore }) => { more = createMore({ panes, editor: () => ed, busy: () => Boolean(running) }); more.changed(); }, (error) => console.warn(error));
let only = ''; // the bot whose lines are shown
const notes = [];
function showLog() {
  for (const [id, { chip }] of crew) chip.setAttribute('aria-pressed', id === only);
  $('log').replaceChildren(...notes.filter((n) => !only || n.bot === only).slice(-80).reverse().map(noteLine));
}
function noteLine({ bot, text, time }) {
    const li = make('li');
    li.style.setProperty('--tone', ACCENT[bot]);
    li.append(make('strong', '', crew.get(bot).name), make('span', '', ` ${text}`));
    if (time === undefined) return li;
    const jump = Object.assign(make('button', '', clock(time)), { type: 'button' });
    jump.setAttribute('aria-label', `Tingnan sa ${clock(time)}`);
    jump.addEventListener('click', () => { follow = false; ed.player.pause(); ed.player.seek(Math.min(time + 0.3, ed.player.duration - 0.05)); });
    li.append(jump);
    return li;
}
const teller = createTeller();
function setState(bot, state, text) {
  const entry = crew.get(bot);
  entry.state = state;
  entry.chip.dataset.state = state;
  entry.line.textContent = text;
  cursors.work(bot, state === 'work', text);
  if (state === 'work') {
    $('now').textContent = `${entry.name}: ${text}`;
    if (Date.now() - (entry.told || 0) > 1200) { entry.told = Date.now(); teller.work(`live-${bot}`, text, 0, ed?.canvas); }
  } else if (state === 'done') teller.done(`live-${bot}`, text);
}

/* ---------- the picture and the timeline ---------- */

let ed = null; // the editor behind the page
let desk = null; // what onLive gives
let follow = true; // the preview shows what is being changed
let running = null; // stops the bots
let chosen = null; // { lane, id } what is selected
let origin = null; // the project before the bots, to try another style
let heard = null; // { clips, captions } just after the captions were made
let silent = false;
const wideStage = matchMedia('(min-width:860px)');
const LANES = [
  ['clips', 'Clips'], ['camera', 'Camera'], ['graphics', 'Graphics'], ['overlays', 'Larawan'], ['captions', 'Captions'], ['effects', 'Effects'], ['voice', 'Narrator'], ['sounds', 'Tunog'], ['music', 'Musika'],
];
const LANE_CAN = { clips: 'sound', voice: 'sound', sounds: 'sound', music: 'sound', graphics: 'show', overlays: 'show', captions: 'show' };
const NAMES = Object.fromEntries(LANES);
const isOff = (lane) => Boolean(ed?.rig.off?.[lane]);
function turn(lane) { // silent, or not shown; in the preview and in the export
  if (!ed || running) return;
  const off = !isOff(lane);
  ed.tune({ off: { ...ed.rig.off, [lane]: off } });
  say(LANE_CAN[lane] === 'sound' ? `${NAMES[lane]}: ${off ? 'walang tunog' : 'may tunog na ulit'}.` : `${NAMES[lane]}: ${off ? 'nakatago, pati sa export' : 'makikita na ulit'}.`);
}
const rows = new Map();
const locks = new Set(); // lanes that nothing may change by hand
const SHAPES = { // the small buttons in front of a lane
  sound: '<path d="M4 9v6h4l5 4V5L8 9z"/><path class="on" d="M16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11"/><path class="no" d="M16 9.5l5 5M21 9.5l-5 5"/>',
  show: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.8"/><path class="no" d="M4 4l16 16"/>',
  lock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path class="no" d="M8 11V8a4 4 0 0 1 8 0v3"/><path class="on" d="M8 11V8a4 4 0 0 1 7.5-2"/>',
};
const LEVEL = { clips: 'volume', voice: 'voiceVolume', music: 'musicVolume', sounds: 'sfxVolume' };
const levels = new Map(); // lane -> its slider
for (const [id, name] of LANES) {
  const row = make('div', `lane ${id}`);
  const track = make('div', 'track-line');
  const head = make('div', 'lane-head');
  const label = make('span', 'lane-name', name); // the mixer has the same switches as real buttons
  const small = (kind, press) => { const b = Object.assign(make('button', `lane-key ${kind}`), { type: 'button', innerHTML: `<svg viewBox="0 0 24 24" aria-hidden="true">${SHAPES[kind]}</svg>` }); b.addEventListener('click', (e) => { e.stopPropagation(); press(); }); return b; };
  if (LANE_CAN[id]) label.addEventListener('click', (e) => { e.stopPropagation(); if (!wideStage.matches) turn(id); });
  head.append(label);
  if (LANE_CAN[id]) head.append(small(LANE_CAN[id], () => turn(id)));
  if (id !== 'camera' && id !== 'effects') head.append(small('lock', () => {
    if (locks.has(id)) locks.delete(id); else { locks.add(id); if (chosen?.lane === id) choose(null); }
    say(locks.has(id) ? `${name}: naka-lock. Hindi ito magagalaw sa timeline.` : `${name}: puwede na ulit galawin.`);
    showMixer();
  }));
  if (LEVEL[id]) {
    const slide = Object.assign(make('input'), { type: 'range', min: 0, max: 100, step: 1 });
    slide.setAttribute('aria-label', `Lakas: ${name}`);
    const value = make('output');
    slide.addEventListener('click', (e) => e.stopPropagation());
    slide.addEventListener('input', () => { if (running) return; ed.set({ [LEVEL[id]]: Number(slide.value) }); value.textContent = slide.value; });
    levels.set(id, { slide, value });
    head.append(slide, value);
  }
  head.addEventListener('click', (e) => e.stopPropagation());
  row.append(head, track);
  rows.set(id, track);
  $('lanes').append(row);
}
const ruler = make('div', 'ruler');
ruler.setAttribute('aria-hidden', 'true');
$('lanes').prepend(ruler);
function showRuler(total) {
  const step = [0.5, 1, 2, 5, 10, 15, 30, 60, 120].find((s) => s * scale >= 56) || 300;
  ruler.style.backgroundSize = `${(step * scale) / 5}px 5px`;
  ruler.replaceChildren(...Array.from({ length: Math.floor(total / step) + 1 }, (_, i) => { const tick = make('span', '', step < 1 ? `${(i * step).toFixed(1)}s` : clock(i * step)); tick.style.left = `${i * step * scale}px`; return tick; }));
}
const deadMarks = make('div', 'deads');
$('lanes').append(deadMarks);
const needle = make('i', 'needle');
$('lanes').append(needle);
let LABEL = 78; // how wide the names of the lanes are
const fitLabel = () => { LABEL = wideStage.matches ? 186 : 78; $('lanes').style.setProperty('--label', `${LABEL}px`); };
fitLabel();
wideStage.addEventListener('change', () => { fitLabel(); renderTimeline(); });
let snaps = true; // what is dragged sticks to its neighbours
try { snaps = localStorage.getItem('live-snap') !== 'off'; } catch { /* the usual */ }
let scale = 20; // pixels for a second
let zoomed = 1; // 1: the whole video fits
const xOf = (time) => LABEL + time * scale;

function bar(lane, start, end, text, id, className = '') {
  const el = Object.assign(make('button', className, text), { type: 'button', tabIndex: -1 });
  el.style.left = `${start * scale}px`;
  el.style.width = `${Math.max(5, (end - start) * scale - 2)}px`;
  el.dataset.id = id;
  el.dataset.lane = lane;
  if (many && !className.includes('fx') && many.some((p) => p.lane === lane && p.id === String(id))) el.setAttribute('aria-pressed', 'true');
  else if (chosen?.lane === lane && chosen.id === String(id)) {
    el.setAttribute('aria-pressed', 'true');
    if (canPull(lane) && !running && !className.includes('fx')) for (const side of ['left', 'right']) { const grip = make('i', 'grip'); grip.dataset.pull = side; el.append(grip); }
  }
  return el;
}
const EFFECTS = { vignette: 'Madilim na gilid', cinema: 'Pang-sine', scan: 'Lumang TV', grain: 'Butil', light: 'Tagas ng ilaw', glitch: 'Glitch', vhs: 'VHS', echo: 'Bakas', ...Object.fromEntries(EXTRA) };
// The points of movement, on the bars they belong to.
function marks(track, lists) {
  lists.forEach((times, i) => { for (const t of times) { const mark = make('i', 'point'); mark.style.left = `${t * scale}px`; track.children[i].append(mark); } });
}
// Every text, picture and sound is a layer of its own while there is room; else only what lies on something else goes to another row.
function layers(lane, spans) {
  const track = rows.get(lane);
  const each = wideStage.matches && spans.length <= 7;
  const ends = [];
  const high = wideStage.matches ? 24 : 26;
  spans.forEach(([start, end], i) => {
    let row = each ? i : ends.findIndex((e) => e <= start + 0.01);
    if (row < 0) row = ends.length;
    if (row > 7) row = 7;
    ends[row] = Math.max(ends[row] || 0, end);
    Object.assign(track.children[i].style, { top: `${row * high + 2}px`, bottom: 'auto', height: `${high - 4}px` });
  });
  track.parentElement.style.height = spans.length ? `${Math.max(1, ends.length) * high}px` : '';
}
let queued = false;
let drawnAt = 0;
function renderTimeline() {
  more?.changed();
  if (queued) return;
  queued = true;
  const rest = running ? Math.max(0, drawnAt + 300 - performance.now()) : 0; // the bots change something many times a second
  if (rest) setTimeout(() => requestAnimationFrame(drawTimeline), rest); else requestAnimationFrame(drawTimeline);
}
function drawTimeline() {
    queued = false;
    drawnAt = performance.now();
    if (!ed || hands.holding) return;
    const { clips, captions, texts, sounds, overlays } = ed;
    if (many) many = there(ed, many);
    const total = totalOf(clips);
    scale = Math.min(MOST, Math.max(9, ($('time').clientWidth - LABEL - 8) / Math.max(1, total)) * zoomed);
    $('lanes').style.width = `${LABEL + total * scale + 8}px`;
    showRuler(total);
    deadMarks.replaceChildren(...cleaner.marks.filter((d) => d.on).map((d) => { const el = make('i'); el.style.left = `${xOf(d.start)}px`; el.style.width = `${Math.max(2, (d.end - d.start) * scale)}px`; return el; }));
    let from = 0;
    const camera = [];
    rows.get('clips').replaceChildren(...clips.map((c, i) => {
      const [start, end] = [from, from + lengthOf(c)];
      from = end;
      const el = bar('clips', start, end, '', c.id, [c.cut === 'person' && 'cut-out', i && c.transition !== 'none' && (c.transition || ed.value('transition') !== 'none') && 'moved'].filter(Boolean).join(' '));
      el.style.backgroundImage = `url("${ed.sources.get(c.src).thumb}")`;
      el.setAttribute('aria-label', `Clip ${i + 1}`);
      const keys = (c.keys || []).filter((k) => k.t >= c.in && k.t <= c.out && (k.zoom > 1.01 || k.angle));
      if (keys.length) camera.push(bar('camera', start + (keys[0].t - c.in) / c.speed, start + (keys.at(-1).t - c.in) / c.speed + 0.15, '', c.id));
      else if (c.zoom > 1) camera.push(bar('camera', start, end, '', c.id, 'soft'));
      const sound = c.volume > 0 && peaks.get(c.src);
      if (sound) el.prepend(wave(sound, c.in, c.out, (end - start) * scale, 16, '#fffc'));
      if (c.speed !== 1) el.prepend(`${Number(c.speed.toFixed(1))}x`);
      return el;
    }));
    rows.get('camera').replaceChildren(...camera);
    rows.get('graphics').replaceChildren(...texts.map((t, i) => bar('graphics', t.start, t.end, t.text.split('\n').join(' '), i, t.behind ? 'behind' : '')));
    rows.get('overlays').replaceChildren(...overlays.map((o) => bar('overlays', o.start, o.end, ed.sources.get(o.src).name, o.id)));
    marks(rows.get('clips'), clips.map((c) => (c.keys || []).filter((k) => k.t >= c.in && k.t <= c.out).map((k) => (k.t - c.in) / c.speed)));
    marks(rows.get('graphics'), texts.map((t) => (t.keys || []).filter((k) => !k.line).map((k) => k.t)));
    marks(rows.get('overlays'), overlays.map((o) => (o.keys || []).filter((k) => !k.line).map((k) => k.t)));
    $('secondPart').hidden = !captions.length;
    $('second').value = ed.rig.second?.to || '';
    rows.get('captions').replaceChildren(...captions.map((c, i) => bar('captions', c[0].start, c.at(-1).end, textOf(c), i)));
    const look = [EFFECTS[ed.value('effect')], ed.value('filter') !== 'none' && 'Filter', ed.value('brightness') !== '100' && 'Liwanag'].filter(Boolean).join(', ');
    from = 0;
    const flashes = clips.flatMap((c) => { const start = from; from += lengthOf(c); return c.fx ? [bar('clips', start, from, EFFECTS[c.fx] || '', c.id, 'fx')] : []; });
    rows.get('effects').replaceChildren(...(look ? [bar('effects', 0, total, look, 'all')] : []), ...flashes);
    rows.get('sounds').replaceChildren(...sounds.map((s) => bar('sounds', s.start, s.start + 0.5, s.name, s.id)));
    rows.get('voice').replaceChildren(...(ed.voice ? [bar('voice', ed.voice.start, Math.min(total, ed.voice.start + ed.voice.buffer.duration), ed.voice.name, 'voice')] : []));
    rows.get('music').replaceChildren(...(ed.music ? [bar('music', ed.song.start, total, ed.music.name, 'music')] : []));
    for (const [lane, on] of [['voice', ed.voice], ['music', ed.music]]) if (on) waveOf(lane, on.buffer, rows.get(lane).firstChild, total);
    layers('graphics', texts.map((t) => [t.start, t.end]));
    layers('overlays', overlays.map((o) => [o.start, o.end]));
    layers('sounds', sounds.map((o) => [o.start, o.start + Math.max(0.5, wideStage.matches ? 46 / scale : 0)]));
    showBeats(total);
    showScore();
    for (const [lane, track] of rows) track.parentElement.classList.toggle('empty', !running && lane !== 'clips' && !track.childElementCount); // the bots need all lanes, the owner only what is used
    $('undo').disabled = Boolean(running) || !ed.canUndo;
    $('redo').disabled = Boolean(running) || !ed.canRedo;
    $('double').disabled = Boolean(running) || !chosen || !take(ed, chosen.lane, chosen.id);
    if (running) return; // these are for the owner
    kit.show();
    reader.show();
    script.show();
    cleaner.show();
    inspector.show();
    showGroup();
    panes.choose(!$('group').hidden ? 'group' : !$('inspect').hidden ? `${chosen.lane} ${chosen.id}` : '');
    showMixer();
    showMarks();
    showHow();
    media.show();
    styles.show();
    for (const id of ['cutLeft', 'cutRight']) $(id).disabled = false;
}
addEventListener('resize', renderTimeline);

const picture = $('picture').getContext('2d');
createScopes($('scopes'), $('picture'), () => ed?.meters(), ['Video', 'Boses', 'Musika', 'Effects']);
// The footage as it was filmed, for as long as the button is held.
let before = false;
function drawBefore() {
  const media = ed.player.frame();
  if (!media || ed.canvas.exporting) return false;
  const { rotate, flip, fit, src, id, kind } = media.clip;
  const clip = { rotate, flip, fit, src, id: `${id}-`, kind, in: 0, out: 1, speed: 1, transition: 'none' };
  drawFrame(picture, { ...media, clip, first: true, last: true }, { ...ed.sceneAt(ed.player.time), ...BARE });
  return true;
}
for (const [on, names] of [[true, ['pointerdown']], [false, ['pointerup', 'pointercancel', 'lostpointercapture', 'blur']]]) for (const name of names) {
  $('before').addEventListener(name, (e) => {
    e.stopPropagation();
    if (on) $('before').setPointerCapture(e.pointerId);
    showBefore(on);
  });
}
$('before').addEventListener('contextmenu', (e) => e.preventDefault()); // a long press on a phone
for (const name of ['keydown', 'keyup']) $('before').addEventListener(name, (e) => { if ([' ', 'Enter'].includes(e.key)) { e.preventDefault(); e.stopPropagation(); showBefore(name === 'keydown'); } });
function showBefore(on) {
  before = on;
  $('before').setAttribute('aria-pressed', on);
  $('before').textContent = on ? 'Dati' : 'Tingnan ang dati';
}
let mirrored = 0;
let shownPicture = -1; // the picture that was copied last
let pace = 16; // ms between two frames of this page, on average
let seenAt = 0;
let small = false; // this device needs a smaller preview
const write = (el, text) => { if (el.textContent !== text) el.textContent = text; };
function mirror(now) {
  if (!ed) { nextPicture(mirror, 200); seenAt = now; return; } if (running || ed.player.playing || ed.canvas.exporting) requestAnimationFrame(mirror); else nextPicture(mirror, 33);
  pace += (Math.min(250, now - seenAt) - pace) * 0.03;
  seenAt = now;
  // A slow device: a smaller picture while something moves, the sharp one again when it stands still.
  const moving = Boolean(running || ed?.player.playing);
  if (ed && !ed.canvas.exporting && moving && !small && pace > 48) { small = true; ed.ease(Boolean(running), 360); } else if (ed && small && !moving) { small = false; pace = 16; ed.ease(false, 720); }
  if (!ed || now - mirrored < (ed.canvas.exporting ? 250 : 28)) return; // 30 pictures a second; an export needs the device for itself
  mirrored = now;
  const from = ed.canvas.exporting || ed.canvas;
  const { canvas } = picture;
  const { width, height } = ed.canvas; // an export can be 4K, the picture here stays as it is
  const fresh = from !== ed.canvas || ed.canvas.painted !== shownPicture;
  if ((fresh || before) && (canvas.width !== width || canvas.height !== height)) Object.assign(canvas, { width, height });
  if (stage.classList.contains('broad') !== width > height * 1.05) stage.classList.toggle('broad');
  if (before) { drawBefore(); shownPicture = -1; } else if (from.width && fresh) { shownPicture = ed.canvas.painted; picture.drawImage(from, 0, 0, width, height); }
  const { time, duration, playing } = ed.player;
  write($('clock'), `${clock(time)} / ${clock(duration)}`);
  showSeek(time, duration);
  hush(moving);
  write($('play'), playing ? '❚❚' : '▶');
  const x = xOf(time);
  needle.style.transform = `translateX(${x}px)`;
  reader.follow(time);
  grab.draw();
  guide.follow();
  inspector.follow(time);
  meter(playing);
  if (playing) { const box = $('time'); if (x < box.scrollLeft + LABEL + 20 || x > box.scrollLeft + box.clientWidth - 40) box.scrollLeft = x - box.clientWidth / 2; }
}
requestAnimationFrame(mirror);
// The bar under the picture: where the video is, and a way to go anywhere in it.
let seekShown = '';
function showSeek(time, duration) {
  const part = duration ? Math.min(1, time / duration) : 0;
  const next = (part * 100).toFixed(1);
  if (next === seekShown) return;
  seekShown = next;
  if (!$('seek').matches(':active')) $('seek').value = Math.round(part * 1000);
  $('seek').style.setProperty('--at', `${next}%`);
  $('seek').setAttribute('aria-valuetext', clock(time));
}
$('seek').addEventListener('input', () => { if (!ed || running) return; ed.player.pause(); ed.player.seek(Math.min(ed.player.duration - 0.02, ($('seek').value / 1000) * ed.player.duration)); });
// To the beginning of this clip or the one before it, and to the next one.
function jumpClip(way) {
  if (!ed || running) return;
  const { index, start } = locate(ed.clips, ed.player.time);
  const to = way > 0 ? index + 1 : ed.player.time - start > 0.4 ? index : index - 1;
  if (to >= ed.clips.length) return void ed.player.seek(ed.player.duration - 0.02);
  ed.player.seek(to <= 0 ? 0 : startOf(ed.clips, to) + 0.001);
}
$('clipBack').addEventListener('click', () => jumpClip(-1));
$('clipNext').addEventListener('click', () => jumpClip(1));
$('topExport').addEventListener('click', () => { if ($('toExport').getAttribute('aria-selected') !== 'true') $('toExport').click(); });
// What the page says is shown for a moment over the timeline, and longer while something is being made.
let saidAt = 0;
const hideSaid = () => { clearTimeout(saidAt); saidAt = setTimeout(() => { if (running) hideSaid(); else document.body.classList.remove('telling'); }, 5000); };
new MutationObserver(() => { document.body.classList.add('telling'); hideSaid(); }).observe($('now'), { childList: true, characterData: true, subtree: true });

/* ---------- cursors ---------- */

const stage = $('stage');
function spotOf(place) {
  const home = stage.getBoundingClientRect();
  if (place.lane) {
    const box = $('time');
    const x = xOf(place.time || 0);
    if (x < box.scrollLeft + LABEL || x > box.scrollLeft + box.clientWidth - 30) box.scrollLeft = x - box.clientWidth / 2;
    const lane = rows.get(place.lane);
    const row = (lane.offsetParent ? lane : rows.get('clips')).getBoundingClientRect(); // an empty lane is not shown
    return [box.getBoundingClientRect().left - home.left + x - box.scrollLeft + 4, row.top - home.top + row.height * 0.55];
  }
  const view = picture.canvas.getBoundingClientRect(); // the picture is in the middle of it, as large as it fits
  const fit = Math.min(view.width / picture.canvas.width, view.height / picture.canvas.height);
  const [w, h] = [picture.canvas.width * fit, picture.canvas.height * fit];
  return [view.left - home.left + (view.width - w) / 2 + (w * place.x) / 100, view.top - home.top + (view.height - h) / 2 + (h * place.y) / 100];
}
let looked = 0;
async function go(bot, place) {
  const entry = crew.get(bot);
  entry.at = place;
  const fly = cursors.to(bot, spotOf(place));
  if (follow && !ed.player.playing && place.time !== undefined && Date.now() - looked > 1100) {
    looked = Date.now();
    ed.player.seek(Math.min(place.time + 0.25, Math.max(0, ed.player.duration - 0.05)));
  }
  await pause(calm.matches ? 40 : Math.max(200, fly + 20));
  cursors.press(bot);
  await pause(calm.matches ? 10 : 90);
}
function rest() { // back to the row at the bottom
  const home = stage.getBoundingClientRect();
  for (const [id, { chip }] of crew) {
    const box = chip.getBoundingClientRect();
    cursors.work(id, false);
    cursors.to(id, box.width ? [box.left - home.left + box.width / 2, box.top - home.top] : [home.width / 2, home.height]); // the crew is not always shown
  }
}

/* ---------- a session ---------- */

const PLAIN = { filter: 'none', effect: 'none', brightness: 100, contrast: 100, saturate: 100, transition: 'none', bar: 'none' };
const say = (text) => { $('now').textContent = text; };
async function letThemWork() {
  running = new AbortController();
  $('stop').hidden = false;
  for (const id of AFTER) $(id).hidden = true;
  $('planList').replaceChildren();
  panes.working(true);
  $('score').hidden = $('scan').hidden = $('workPart').hidden = false;
  $('leave').hidden = true;
  follow = true;
  small = false;
  pace = 16;
  ed.live = true;
  ed.ease(true);
  rest();
  let result = null;
  let problem = '';
  try {
    desk.fresh();
    if ($('back').value === 'image' && backFile) await ed.keepBackdrop(backFile);
    await brandKnown;
    if (isBranded(ed)) removeBrand(ed, desk); // the bots only work on the video itself
    ed.set(PLAIN);
    const stop = running;
    result = await runCrew(ed, {
      recipe, music: $('track').value, aspect: $('aspect').value, title: $('title').value.trim(), background: $('back').value === 'image' && !backFile ? '' : $('back').value, silent,
    }, {
      go,
      state: setState,
      log: (bot, text, time) => { notes.push({ bot, text, time }); if (!only || only === bot) $('log').prepend(noteLine(notes.at(-1))); while ($('log').childElementCount > 80) $('log').lastElementChild.remove(); },
      plan: (lines) => $('planList').replaceChildren(...lines.map((text) => make('li', '', text))),
      render: bare,
      heard: (clips, captions) => { heard = { clips, captions }; },
      fail: () => stop.abort(),
    }, stop.signal);
    silent = result.silent;
    for (const words of await followTeach(ed, { tell: say, signal: stop.signal })) notes.push({ bot: 'plan', text: `Instructions mo: ${words}`, time: 0 });
    await lastLook();
    if ($('useBrand').checked && brand) await putBrand();
    result.after = ed.player.duration;
    say(`Tapos na: ${clock(result.before)} naging ${clock(result.after)}`);
    ed.player.seek(Math.min(1, ed.player.duration / 2));
  } catch (error) {
    console.warn(error);
    problem = error.message;
    if (running.signal.aborted && error.name === 'AbortError') error = { stopped: true };
    if (error.status === 401) sessionStorage.removeItem(PASSWORD);
    say(error.stopped ? 'Itinigil. Nanatili ang mga natapos na.' : `Hindi natapos: ${error instanceof TypeError && /fetch/i.test(error.message) ? 'Hindi maabot ang server. I-check ang internet.' : error.message}`);
    for (const [id, { state }] of crew) if (['work', 'wait'].includes(state)) setState(id, 'skip', 'Itinigil');
  }
  ed.signal = null;
  teller.end(result ? '' : problem || 'Hindi natapos ang Live editor.');
  yours();
  return problem;
}
const AFTER = ['cutLeft', 'cutRight', 'rvs', 'pickAll', 'keyHere', 'snap', 'before', 'toOrder', 'smart', 'toSmart', 'scenes', 'toScenes', 'lab', 'toLab', 'board', 'toBoard', 'room', 'toRoom', 'ink', 'toInk', 'three', 'toThree', 'vfx', 'toVfx', 'viral', 'toViral', 'cover', 'toCover', 'people', 'toPeople', 'reviseBox', 'toRevise', 'mark', 'full', 'many', 'toVersions', 'adder', 'finish', 'kit', 'toKit', 'flow', 'toFlow', 'narrator', 'toNarrator', 'reader', 'toReader']; // what is there when the bots are done
function yours() { // the project is in the hands of the owner
  running = null;
  ed.live = true;
  small = false;
  ed.ease(false, 720);
  rest();
  $('stop').hidden = $('score').hidden = $('scan').hidden = $('workPart').hidden = true;
  for (const id of AFTER) $(id).hidden = false;
  panes.working(false);
  listen();
  $('narrateCaptions').checked = !ed.captions.length;
  narrator.show();
  showBrand();
  $('leave').hidden = false;
  renderTimeline();
}
$('stop').addEventListener('click', () => running?.abort());

// done(problem): when the bots have finished and everything is saved; for the node page.
async function begin(id, done = () => {}) {
  if (id === 'go' && !await passwordReady()) return;
  if (!saved && await hasSaved && !await makeRoom()) return; // the old project goes to the projects
  if (!saved) await store.erase().catch(() => {});
  $('begin').hidden = true;
  stage.hidden = false;
  document.body.classList.add('working');
  scrollTo(0, 0);
  for (const bot of CREW) setState(bot.id, 'wait', id === 'go' ? 'Naghihintay' : 'Nakabantay');
  rest();
  const session = new AbortController();
  try {
    await onLive(saved ? { saved } : { files }, sessionStorage.getItem(PASSWORD), session.signal, async (made) => {
      desk = made;
      ed = made.ed;
      ed.changed = () => { renderTimeline(); showSaved(made); };
      origin = { clips: ed.clips, captions: ed.captions, texts: ed.texts, sounds: ed.sounds, overlays: ed.overlays };
      renderTimeline();
      if (id === 'go') { const problem = await letThemWork(); await made.saved(); if (!problem && window === parent) await flows.wake('bots'); done(problem); }
      else { yours(); if (toRevise) { toRevise = false; panes.show('revise', true); } if (fresh) { await dressNew(ed, fresh); ed.player.seek(fresh.slides ? 1.2 : 0); renderTimeline(); } if (fresh?.open) { if (fresh.open === 'vfx') { panes.show('vfx', true); vfx.open(); } else { panes.show('three', true); three.open(fresh.open); } } $('projectName').value = ed.projectName; say(fresh ? `Handa na ang ${fresh.name}.${fresh.slides?.some(([, , t]) => t.length) ? ' Pindutin ang text sa timeline para palitan ang nakasulat.' : ''}` : 'Ikaw ang mag-e-edit. Pindutin ang bahagi sa timeline, tapos hilahin.'); if (!saved && window === parent) await flows.wake('open'); }
      await new Promise(() => {}); // the editor stays open until the page is left
    });
  } catch (error) {
    console.warn(error);
    say(error.message);
    $('leave').hidden = false;
    done(error.message);
  }
}
for (const id of ['go', 'alone']) $(id).addEventListener('click', () => begin(id));
// The node page shows this page in a frame and lets the bots work there: { files, style, shape, music } gives { problem, silent }.
if (window !== parent) {
  document.body.classList.add('inside');
  window.liveRun = (order) => new Promise((resolve) => {
    files = order.files;
    saved = false;
    recipe = (order.style === 'copy' ? copied[0] : RECIPES.find((r) => r.id === order.style)) || RECIPES[0];
    $('aspect').value = order.shape === 'original' && recipe.style ? recipe.aspect : order.shape;
    $('track').value = order.music === 'none' ? '' : 'ai';
    brandKnown.then(() => { $('useBrand').checked = false; }); // it goes on at the export
    begin('go', (problem) => resolve({ problem, silent }));
  });
  window.liveState = () => ({ say: $('now').textContent, picture: $('picture'), part: [...crew.values()].filter(({ state }) => ['done', 'skip'].includes(state)).length / crew.size, busy: [...crew.values()].filter(({ state }) => state === 'work').map(({ name }) => name) });
  window.liveStop = () => running?.abort();
}
let savedTurn = 0;
function showSaved(made) { // when the last change is safe
  const turn = savedTurn += 1;
  $('saved').hidden = false;
  write($('saved'), 'Sine-save…');
  setTimeout(() => { if (turn === savedTurn) made.saved().then(() => { if (turn === savedTurn) write($('saved'), made.$('status').classList.contains('bad') ? 'Hindi na-save' : 'Naka-save ✓'); }, () => { if (turn === savedTurn) write($('saved'), 'Hindi na-save'); }); }, 700);
}
// The projects of before, on the first page.
allProjects().then((all) => {
  $('recent').hidden = !all.length || window !== parent;
  $('recentList').replaceChildren(...all.slice(0, 8).map((p) => {
    const b = Object.assign(make('button'), { type: 'button', title: p.name });
    const pic = make('span', 'recent-pic');
    if (p.thumb) pic.style.backgroundImage = `url("${p.thumb}")`;
    pic.append(make('small', '', clock(p.seconds)));
    b.append(pic, make('strong', '', p.name));
    b.addEventListener('click', async () => {
      $('beginSay').textContent = 'Binubuksan ang project…';
      try { await loadProject(p.id); saved = true; files = []; $('beginSay').textContent = ''; begin('alone'); } catch (error) { console.warn(error); $('beginSay').textContent = error.message; }
    });
    const li = make('li');
    li.append(b);
    return li;
  }));
}, () => {});
$('leave').addEventListener('click', () => openNew('live'));
$('startNew').addEventListener('click', () => openNew('live'));
for (const b of document.querySelectorAll('[data-new]')) b.addEventListener('click', () => openNew('live', b.dataset.new));
$('startRevise').addEventListener('click', () => $('reviseFile').click());
$('reviseFile').addEventListener('change', () => { const [file] = $('reviseFile').files; $('reviseFile').value = ''; if (!file) return; files = [file]; saved = false; toRevise = true; showPicked(); begin('alone'); });
$('projectName').addEventListener('change', () => { if (ed) ed.projectName = $('projectName').value.trim(); });
$('rvs').addEventListener('click', () => { if (!running && ed) openRvs((way, sound) => busily('RVS: inihahanda', async () => { const watch = setInterval(() => { if (desk.say()) say(desk.say()); }, 300); let done; try { done = await ed.goBackwards(way, sound); } finally { clearInterval(watch); } say(done); listen(); })); });

$('again').addEventListener('click', () => {
  ed.player.pause();
  $('begin').hidden = false;
  stage.hidden = true;
  document.body.classList.remove('working');
  $('go').hidden = $('alone').hidden = true;
  $('redoStyle')?.remove();
  const start = Object.assign(make('button', 'primary', 'Gamitin ang istilong ito'), { id: 'redoStyle', type: 'button' });
  document.querySelector('.begin-head').hidden = true;
  $('go').after(start);
  start.addEventListener('click', async () => {
    if (!await passwordReady()) return;
    $('begin').hidden = true;
    stage.hidden = false;
    document.body.classList.add('working');
    scrollTo(0, 0);
    // The captions go back to where they were said, so they do not have to be made again.
    const captions = origin.captions.length || !heard ? origin.captions : remap(heard.clips, origin.clips, heard.captions);
    if (ed.music?.made) ed.removeMusic();
    ed.setClips(origin.clips, 0);
    ed.tune({ second: undefined }, false); // the new style may cut elsewhere
    ed.put({ ...origin, captions });
    notes.length = 0;
    chosen = null;
    showLog();
    await letThemWork();
  });
});

/* ---------- the owner edits too ---------- */

$('play').addEventListener('click', async () => {
  if (ed.player.playing) return ed.player.pause();
  follow = false;
  try { await ed.setupAudio(); await ed.player.play(); } catch (error) { console.warn(error); say('Hindi ma-play ang clip. Subukan ulit.'); }
  return undefined;
});
function choose(lane, id) {
  if (lane) ed.settle(); // the video may have another shape now
  chosen = lane ? { lane, id } : null;
  if (many && lane) many = null; // one part has its own panel
  $('remove').disabled = !chosen || Boolean(running) || ['effects', 'camera'].includes(lane) && id === 'all';
  renderTimeline();
}
$('time').addEventListener('click', (e) => {
  if (!ed) return;
  follow = false;
  const box = $('lanes').getBoundingClientRect();
  if (e.clientX - $('time').getBoundingClientRect().left > LABEL && !(chosen && e.target.closest('[aria-pressed=true]') && e.target.dataset.pull)) { ed.player.pause(); ed.player.seek(Math.max(0, (e.clientX - box.left - LABEL) / scale)); }
  let hit = e.target.closest('[data-lane]');
  if (hit && locks.has(hit.dataset.lane)) { say(`${NAMES[hit.dataset.lane]}: naka-lock. Pindutin ang lock para magalaw.`); hit = null; if (many) return; }
  if (!running && (many || e.shiftKey || e.ctrlKey || e.metaKey) && (hit || many)) return void toggle(hit?.dataset);
  choose(hit?.dataset.lane, hit?.dataset.id);
  setTimeout(kit.refresh, 400);
});
$('time').addEventListener('keydown', (e) => {
  const step = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
  if (!step || !ed || e.altKey) return;
  e.preventDefault();
  follow = false;
  ed.player.seek(ed.player.time + step * (e.shiftKey ? 5 : 0.5));
});
$('split').addEventListener('click', () => {
  if (running) return say('Hintayin munang matapos ang mga bot, o itigil sila.');
  const next = splitAt(ed.clips, ed.player.time, ed.newId());
  if (next === ed.clips) return say('Ilipat muna ang linya sa loob ng clip bago hatiin.');
  ed.setClips(next.map((c) => (ed.clips.some((o) => o.id === c.id) ? c : { ...c, transition: 'none' })), ed.player.time);
  return say('Nahati ang clip.');
});
$('remove').addEventListener('click', () => {
  if (many?.length) return void $('groupRemove').click();
  if (running || !chosen) return;
  const { lane, id } = chosen;
  if (lane === 'clips' || lane === 'camera') {
    if (lane === 'camera') ed.setClips(ed.clips.map((c) => (c.id === id ? { ...c, keys: [], zoom: 1 } : c)));
    else if (ed.clips.length === 1) return void say('Kailangan ng kahit isang clip.');
    else ed.setClips(ed.clips.filter((c) => c.id !== id), startOf(ed.clips, ed.clips.findIndex((c) => c.id === id)));
  } else if (lane === 'graphics') ed.put({ texts: ed.texts.filter((_, i) => i !== Number(id)) });
  else if (lane === 'captions') ed.put({ captions: ed.captions.filter((_, i) => i !== Number(id)) });
  else if (lane === 'sounds') ed.put({ sounds: ed.sounds.filter((s) => s.id !== id) });
  else if (lane === 'overlays') ed.put({ overlays: ed.overlays.filter((o) => o.id !== id) });
  else if (lane === 'music') ed.removeMusic();
  else if (lane === 'voice') { ed.removeVoice(); narrator.show(); }
  else if (lane === 'effects') ed.set(PLAIN);
  choose(null);
  say('Nabura. Mababawi ito sa Undo.');
});
$('undo').addEventListener('click', () => { ed.undo(); forget(); });
$('redo').addEventListener('click', () => { ed.redo(); forget(); });
const forget = () => { if (many) many = []; choose(null); }; // the numbers of texts and captions may be others now

/* ---------- by hand ---------- */

const MOST = 1200; // pixels for a second, at the closest
function zoom(times, clientX) {
  if (!ed) return;
  const box = $('time');
  const x = clientX === undefined ? box.clientWidth / 2 : clientX - box.getBoundingClientRect().left;
  const time = clientX === undefined ? ed.player.time : (box.scrollLeft + x - LABEL) / scale;
  const fits = Math.max(9, (box.clientWidth - LABEL - 8) / Math.max(1, totalOf(ed.clips)));
  zoomed = times ? Math.min(MOST / fits, Math.max(1, zoomed * times)) : 1;
  renderTimeline();
  requestAnimationFrame(() => requestAnimationFrame(() => { box.scrollLeft = LABEL + time * scale - x; }));
}
$('zoomIn').addEventListener('click', () => zoom(1.6));
$('zoomOut').addEventListener('click', () => zoom(1 / 1.6));
$('zoomFit').addEventListener('click', () => zoom(0));
const SAID = { move: 'Nailipat', left: 'Nabago ang simula', right: 'Nabago ang dulo' };
const hands = createHands({
  box: $('time'), lanes: $('lanes'), choose, zoom, draw: renderTimeline,
  view: () => ({ ed, scale, label: LABEL, busy: Boolean(running), chosen, beats: beats && beats.gap * scale > 26 && beats.list, group: together, snap: snaps, locked: (lane) => locks.has(lane) }),
  done: (lane, how) => { follow = false; if (lane === 'voice') narrator.show(); say(`${SAID[how]}. Mababawi ito sa Undo.`); },
});
let copy = null;
function insert(what, time = ed.player.time) {
  if (!what || running) return;
  const id = paste(ed, what, time, underLine().index);
  choose(what.lane, id);
  say('Naidagdag ang kopya.');
}
function double() { // the copy comes right after it
  if (many) return void $('groupDouble').click();
  if (!chosen || running) return;
  const span = spanOf(ed, chosen.lane, chosen.id);
  const what = take(ed, chosen.lane, chosen.id);
  if (!what) return;
  if (chosen.lane === 'clips') { const id = paste(ed, what, 0, span.i); choose('clips', id); say('Nadoble ang clip.'); } else insert(what, span.end);
}
$('double').addEventListener('click', double);
document.addEventListener('keydown', (e) => {
  if (!ed || stage.hidden || e.defaultPrevented || document.querySelector('dialog[open]') || e.target.closest('input,textarea,select,summary,#kitTabs')) return;
  const key = e.key.toLowerCase();
  const command = e.ctrlKey || e.metaKey;
  const can = chosen && !running;
  const press = (id) => { if (!$(id).disabled) $(id).click(); };
  const step = { arrowleft: -0.1, arrowright: 0.1 }[key];
  let act = null;
  if (command) act = { z: () => press(e.shiftKey ? 'redo' : 'undo'), y: () => press('redo'), c: can && !String(getSelection()) && (() => { const what = take(ed, chosen.lane, chosen.id); if (what) { copy = what; say('Nakopya. Pindutin ang Ctrl V kung saan ito ilalagay.'); } }), v: copy && (() => insert(copy)), a: !running && (() => { many = after(ed, 0).filter((p) => p.lane !== 'clips'); choose(null); }) }[key];
  else if (e.altKey) {
    if (step && can && MOVES.has(chosen.lane) && chosen.lane !== 'clips') act = () => { place(ed, chosen.lane, chosen.id, 'move', step); choose(chosen.lane, chosen.id); };
    else if (step && can && chosen.lane === 'clips') act = () => { const { i } = spanOf(ed, 'clips', chosen.id); const to = i + Math.sign(step); if (to >= 0 && to < ed.clips.length) { place(ed, 'clips', chosen.id, 'move', 0, to); choose('clips', chosen.id); } };
  } else if (key === ' ') act = e.target.closest('button,a') && !e.target.closest('#time') ? null : () => press('play');
  else act = { s: () => press('split'), m: () => press('mark'), f: () => press('full'), q: () => press('cutLeft'), w: () => press('cutRight'), k: () => press('keyHere'), r: () => press('rvs'), n: () => press('snap'), d: double, delete: () => press('remove'), backspace: () => press('remove'), '+': () => zoom(1.6), '=': () => zoom(1.6), '-': () => zoom(1 / 1.6), home: () => ed.player.seek(0), end: () => ed.player.seek(Math.max(0, ed.player.duration - 0.05)) }[key];
  if (!act) return;
  e.preventDefault();
  act();
});

/* ---------- the settings of what is chosen, and moving it on the picture ---------- */

let swapping = null; // the clip that gets another file
const inspector = createInspector({
  root: $('inspect'), tell: say, view: () => ({ ed, desk, chosen, busy: Boolean(running) }),
  beat: beatTools, track: followThing, match: matchClip, steady: steadyOne,
  swap(id) { swapping = id; askFile('swap'); },
});
$('inspectClose').addEventListener('click', () => choose(null));
const editWords = () => requestAnimationFrame(() => requestAnimationFrame(() => { // after the panel is there
  const field = document.getElementById('inspectWords');
  if (!field) return;
  field.focus();
  field.select();
}));
const grab = createGrab({
  canvas: $('picture'), home: $('view'), choose: (...what) => { follow = false; choose(...what); }, edit: editWords,
  view: () => ({ ed, busy: Boolean(running) || Boolean(ed?.canvas.exporting), chosen }),
  done: (text) => say(`${text}. Mababawi ito sa Undo.`),
});

/* ---------- mistakes, before the export ---------- */

const guide = createGuide({ canvas: $('picture'), home: $('view') });
$('guide').addEventListener('change', () => guide.choose($('guide').value));
let undoFix = null; // puts everything back, the settings too: those are not part of Undo
let found = []; // the faults on the list
let checkedAt = ''; // the project as it was checked
const partsNow = () => { const { clips, captions, captionsFrom, texts, sounds, overlays } = ed; return { clips, captions, captionsFrom, texts, sounds, overlays }; };
const FIXED = ['position', 'volume', 'musicVolume', 'brightness'];
const traceNow = () => JSON.stringify([partsNow(), FIXED.concat('aspect').map((id) => ed.value(id)), ed.music?.name]);
function fixFaults(list) {
  const [parts, values] = [partsNow(), Object.fromEntries(FIXED.map((id) => [id, ed.value(id)]))];
  const did = correct(list);
  if (did.length) undoFix = () => { ed.player.pause(); ed.put(parts); ed.player.setClips(parts.clips, 0); ed.set(values); };
  return did;
}
function showFaults({ faults, missed }, before = '') {
  checkedAt = traceNow();
  found = faults;
  const able = faults.filter((f) => f.fix && !f.ask);
  $('checkSay').textContent = before + (faults.length ? `${faults.length} ang nakita.` : missed.length ? '' : 'Walang nakitang problema.') + (missed.length ? ` Hindi nasuri ang ${missed.join(' at ')}.` : '');
  $('checkAll').hidden = able.length < 2;
  $('checkBack').hidden = !undoFix;
  $('checkGo').textContent = 'Suriin ulit';
  $('faults').replaceChildren(...faults.map((fault) => {
    const li = make('li', fault.bad ? 'bad' : '');
    const see = Object.assign(make('button', '', clock(fault.time)), { type: 'button' });
    see.setAttribute('aria-label', `Tingnan sa ${clock(fault.time)}`);
    see.addEventListener('click', () => { follow = false; ed.player.pause(); ed.player.seek(Math.min(fault.time + 0.4, ed.player.duration - 0.05)); });
    li.append(make('p', '', fault.text), see);
    if (fault.fix || fault.make) {
      const button = Object.assign(make('button', 'fix', fault.name), { type: 'button' });
      button.addEventListener('click', () => {
        if (fault.make) return $('readMake').click();
        return repair([fault]);
      });
      li.append(button);
    }
    return li;
  }));
}
// A list from before another change may point at parts that are gone, so then it only looks again.
const repair = (list) => busily('Inaayos ang video', async () => {
  const same = checkedAt === traceNow();
  const did = same ? fixFaults(list) : [];
  say('Sinusuri ulit ang video');
  showFaults(await review(ed, silent), same ? `Naayos ang ${did.length}. ` : 'Nagbago ang video, kaya sinuri ulit. ');
  say(same ? 'Naayos na. I-play para makita.' : 'Nagbago ang video, kaya sinuri ulit.');
});
$('checkGo').addEventListener('click', () => busily('Sinusuri ang video', async () => { undoFix = null; showFaults(await review(ed, silent)); say('Tapos na ang pagsusuri.'); }));
$('checkAll').addEventListener('click', () => repair(found.filter((f) => f.fix && !f.ask)));
$('checkBack').addEventListener('click', () => {
  if (running || !undoFix) return;
  undoFix();
  undoFix = null;
  $('checkBack').hidden = $('checkAll').hidden = true;
  $('faults').replaceChildren();
  $('checkSay').textContent = 'Naibalik ang dati.';
});
// The last step of the bots: what is surely wrong is corrected at once, the rest is left to the owner.
async function lastLook() {
  setState('plan', 'work', 'Sinusuri ang tapos na edit');
  undoFix = null;
  const first = await review(ed, silent);
  const did = fixFaults(first.faults.filter((f) => f.bad));
  for (const { text, name, time } of did) notes.push({ bot: 'plan', text: `Naayos: ${text} (${name.toLowerCase()})`, time });
  showFaults(did.length ? await review(ed, silent) : first, did.length ? `Naayos na ng mga bot ang ${did.length}. ` : '');
  setState('plan', 'done', did.length ? `${did.length} mali ang naayos` : 'Nasuri na ang edit');
  showLog();
}

/* ---------- the brand ---------- */

let brand = null;
const learnBrand = async () => {
  brand = await readBrand() || await latestBrand().catch(() => null); // perhaps made on another device
  $('brandRow').hidden = !brand;
  $('brandNew').hidden = Boolean(brand);
  return brand;
};
const brandKnown = learnBrand().then((there) => { $('useBrand').checked = Boolean(there?.auto); });
const showBrand = () => { $('brandPut').textContent = isBranded(ed) ? 'Ilagay ulit ang tatak ko' : 'Ilagay ang tatak ko'; $('brandOff').hidden = !isBranded(ed); };
async function putBrand() {
  try {
    await applyBrand(ed, desk, brand);
    notes.push({ bot: 'plan', text: 'Inilagay ang tatak mo', time: 0 });
  } catch (error) { // the video itself is done
    if (error.name === 'AbortError') throw error;
    console.warn(error);
    notes.push({ bot: 'plan', text: `Hindi nailagay ang tatak: ${error.message}`, time: 0 });
  }
  showLog();
}
$('brandPut').addEventListener('click', async () => {
  if (!await learnBrand()) { say('Wala ka pang tatak. Gawin muna ito sa Settings.'); open('settings.html#brand', '_blank', 'noopener'); return; } // this page would lose the undo steps
  await busily('Inilalagay ang tatak', async () => { await applyBrand(ed, desk, brand); undoFix = null; showBrand(); say('Nailagay na ang tatak mo.'); });
});
$('brandOff').addEventListener('click', () => busily('Inaalis ang tatak', async () => { removeBrand(ed, desk); undoFix = null; showBrand(); say('Inalis ang tatak. Ibinalik ang dating kulay at font.'); }));

/* ---------- the sound on the timeline ---------- */

const peaks = new Map(); // file -> the shape of its sound, or null
const BIG = 250e6; // the whole file has to be in memory to read its sound
let listening = false;
async function listen() { // one file at a time, while nothing else is going on
  if (listening) return;
  listening = true;
  for (;;) {
    const next = ed.clips.find((c) => c.kind === 'video' && !peaks.has(c.src));
    if (!next || running) break;
    peaks.set(next.src, null);
    if (ed.sources.get(next.src).file.size > BIG) continue;
    const samples = await ed.monoOf(next.src).catch(() => null);
    if (samples) { peaks.set(next.src, peaksOf(samples, 16000)); renderTimeline(); }
  }
  listening = false;
  findBeats();
}
const shapes = new WeakMap(); // buffer -> its shape
function waveOf(lane, buffer, el, total) {
  if (!shapes.has(buffer)) shapes.set(buffer, peaksOf(buffer.getChannelData(0), buffer.sampleRate));
  const from = lane === 'music' ? ed.song.from : 0;
  const long = Math.min(total - (lane === 'music' ? ed.song : ed.voice).start, buffer.duration - from);
  if (long > 0) { const shape = wave(shapes.get(buffer), from, from + long, long * scale, 16, '#0005'); shape.style.width = `${long * scale}px`; el.prepend(shape); }
}

/* ---------- the beat of the music ---------- */

let beats = null; // { buffer, list, gap } of the music there is now
async function findBeats() {
  const buffer = ed.music?.buffer;
  if (!buffer || running || beats?.buffer === buffer) return;
  beats = { buffer, list: [], gap: 0 };
  const beat = await ed.beatOfFile().catch(() => null);
  if (ed.music?.buffer !== buffer) return void findBeats();
  if (beat) { beats.gap = beat.period; beats.of = beat; }
  if (chosen?.lane === 'music') { chosen = null; renderTimeline(); await new Promise((r) => { setTimeout(r, 40); }); choose('music', 'music'); } else renderTimeline();
}
function showBeats(total) {
  if (beats && beats.buffer !== ed.music?.buffer) beats = null;
  if (ed.music && !beats && !running) setTimeout(findBeats, 300);
  if (!beats?.of) return;
  const { song } = ed;
  const { first } = beatOnTime(beats.of, song);
  const long = beats.buffer.duration - song.from;
  beats.list = beatsOf({ period: beats.gap, first }, long, total, song.start);
  if (beats.gap * scale < 5) return; // too close to see
  const el = make('i', 'beats');
  el.style.backgroundImage = `repeating-linear-gradient(90deg,#fffd 0 1.5px,#0000 1.5px ${beats.gap * scale}px)`;
  for (let from = 0; from < total - song.start && long > 0.5; from += long) {
    const part = el.cloneNode();
    part.style.left = `${(from + first) * scale}px`;
    part.style.width = `${Math.max(0, Math.min(long, total - song.start - from) - first) * scale}px`;
    rows.get('music').firstChild.append(part);
  }
}
let every = '2';
function beatTools() { // in the panel of the music
  const el = make('div', 'beat-tools wide');
  if (!beats?.of) { el.append(make('p', '', beats && !beats.of ? 'Walang malinaw na beat ang musikang ito, o hinahanap pa.' : 'Hinahanap ang beat…')); return el; }
  const label = make('label', '', 'Bawat ilang beat');
  const pick = make('select');
  pick.append(...['1', '2', '4', '8'].map((n) => new Option(n, n)));
  pick.value = every;
  pick.addEventListener('change', () => { every = pick.value; });
  label.append(pick);
  const go = (text, act) => { const b = Object.assign(make('button', '', text), { type: 'button' }); b.addEventListener('click', () => { if (!running) act(beats.list.filter((_, i) => i % Number(every) === 0)); }); return b; };
  const cut = (zooms) => (list) => {
    if (list.length > 300) return say('Masyadong maraming putol. Piliin ang mas madalang na beat.');
    const n = splitOnBeats(ed, list, splitAt, zooms);
    return say(n || zooms ? `${n} hati sa beat${zooms ? ', may zoom ang bawat pangalawa' : ''}. Mababawi ito sa Undo.` : 'Nakahati na sa beat.');
  };
  el.append(make('strong', '', `Beat: ${Math.round(60 / beats.gap)} BPM`), label, go('Hatiin sa beat', cut(false)), go('Hatiin at i-zoom', cut(true)), go('Itapat ang text at tunog', (list) => { const n = pullToBeats(ed, list); say(n ? `${n} bahagi ang nakatapat na sa beat. Mababawi ito sa Undo.` : 'Walang malapit sa beat na kailangang ilipat.'); }));
  return el;
}

/* ---------- following something, and clips that look alike ---------- */

const bare = (...what) => bareOf(ed, ...what);
async function followThing(lane, id) {
  const part = lane === 'graphics' ? ed.texts[id] : ed.overlays.find((o) => o.id === id);
  const now = ed.player.time;
  if (now < part.start || now >= part.end) return void say('Ilipat muna ang linya kung saan nakikita ang susundan.');
  const { clip, start } = underLine();
  if (clip.kind === 'image') return void say('Larawan ito, kaya walang gumagalaw na susundan. Lakihan na lang ang takip kung dahan-dahang lumalapit ang larawan.');
  const [from, to] = [Math.max(part.start, start), Math.min(part.end, start + lengthOf(clip)) - 0.02];
  const step = Math.max(0.1, (to - from) / 300);
  await busily('Hinahanap ang susundan', async () => {
    const { canvas } = ed;
    const here = moved(part, now);
    const spot = lane === 'graphics' ? ed.spots.find((s) => s.t === part) : null;
    const points = new Map([[now, { t: now - part.start, x: here.x ?? 50, y: here.y, size: here.size, angle: here.angle || 0, opacity: here.opacity ?? 1, line: true }]]);
    let [seen, lost] = [0, 0];
    await ed.withPictures(async (mediaAt) => {
      const picture = async (time) => greyOf(bare(await mediaAt(time), time, clip, 180));
      const first = await picture(now);
      const times = first.width / canvas.width;
      const cover = part.kind === 'cover';
      const w = Math.min(first.width * 0.5, Math.max(14, (cover || lane === 'overlays' ? (here.size / 100) * canvas.width : spot?.wide || 200) * times));
      const h = Math.min(first.height * 0.4, Math.max(14, cover ? w * (part.tall || 1) : lane === 'overlays' ? w : (spot?.high || 100) * times));
      const box = { x: ((here.x ?? 50) / 100) * first.width, y: (here.y / 100) * first.height, w, h };
      if (createTracker(first, box).flat) throw new Error('Walang matandaang hugis sa ilalim nito. Ilagay ito sa bagay na may malinaw na gilid o kulay.');
      const all = Math.max(1, Math.round((to - from) / step));
      for (const way of [1, -1]) {
        const tracker = createTracker(first, box);
        for (let time = now + way * step; way > 0 ? time <= to : time >= from; time += way * step) {
          const at = tracker.follow(await picture(time));
          seen++;
          if (at.sure < 0.5) lost++;
          points.set(time, { ...points.get(now), t: time - part.start, x: (at.x / first.width) * 100, y: (at.y / first.height) * 100, size: cover ? here.size * at.size : here.size });
          say(`Sinusundan, ${Math.min(99, Math.round((seen / all) * 100))}%`);
        }
      }
    });
    const keys = thin([...points.values()].sort((a, b) => a.t - b.t), { x: 0.4, y: 0.4, size: 0.5 });
    const kind = lane === 'graphics' ? 'texts' : 'overlays';
    ed.put({ [kind]: ed[kind].map((p, i) => ((lane === 'graphics' ? i === Number(id) : p.id === id) ? { ...p, keys } : p)) });
    ed.player.seek(now);
    say(lost > seen * 0.15 ? 'Nasundan, pero may bahaging nawala ito. Panoorin, tapos hilahin sa tama kung saan lumihis.' : 'Nasundan. Panoorin muna nang buo bago i-post.');
    if (part.end > to + 0.1 || part.start < from - 0.05) say('Nasundan sa clip na ito. Lampas sa clip ang bahagi, kaya maglagay ng bago sa ibang clip.');
  });
  choose(lane, id);
}
async function steadyOne(id, power) {
  await busily('Pinapatatag ang video', async () => {
    $('stop').hidden = false;
    try {
      const done = await steadyClips(ed, [id], power, { signal: running.signal, tell: say });
      say(`${steadySay(done, power)}.`);
    } finally { $('stop').hidden = true; }
  });
  choose('clips', id);
}
async function matchClip(id, to) {
  await busily('Itinutugma ang kulay', async () => {
    const [mine, other] = [id, to].map((i) => ed.clips.find((c) => c.id === i));
    const middle = (c) => startOf(ed.clips, ed.clips.indexOf(c)) + lengthOf(c) / 2;
    let values = null;
    await ed.withPictures(async (mediaAt) => {
      const goal = lookOf(bare(await mediaAt(middle(other)), middle(other), other, 120));
      const media = await mediaAt(middle(mine));
      const same = { look: other.look, tone: other.tone, tonePower: other.tonePower, edge: other.edge };
      values = { ...same, ...matchTo(goal, (v) => bare(media, middle(mine), { ...mine, ...same, ...v }, 120), { light: 100, contrast: 100, color: 100, warm: 0 }) };
    });
    ed.put({ clips: ed.clips.map((c) => (c.id === id ? { ...c, ...values } : c)) });
    say('Naitugma ang kulay. Mababawi ito sa Undo.');
  });
  choose('clips', id);
}

/* ---------- the mixer, marks and the full screen ---------- */

const CHANNELS = [['volume', 'clips', 'Clips'], ['voiceVolume', 'voice', 'Narrator'], ['musicVolume', 'music', 'Musika'], ['sfxVolume', 'sounds', 'Tunog']];
const bars = CHANNELS.map(([id, lane, name]) => {
  const row = make('div', 'mix');
  const label = make('label', '', name);
  const value = make('output');
  const slide = Object.assign(make('input'), { type: 'range', min: 0, max: 100, step: 1 });
  const quiet = Object.assign(make('button', '', 'Mute'), { type: 'button' });
  const level = make('i', 'meter');
  quiet.setAttribute('aria-label', `Mute: ${name}`);
  slide.addEventListener('input', () => { if (running) return; ed.set({ [id]: Number(slide.value) }); value.textContent = `${slide.value}%`; });
  quiet.addEventListener('click', () => turn(lane));
  label.append(value, slide);
  row.append(label, quiet, level);
  $('mixRows').append(row);
  return { id, lane, value, slide, quiet, level };
});
const shows = ['captions', 'graphics', 'overlays'].map((lane) => { const b = Object.assign(make('button', '', lane === 'graphics' ? 'Text' : NAMES[lane]), { type: 'button' }); b.addEventListener('click', () => turn(lane)); $('mixShow').append(b); return [lane, b]; });
function showMixer() {
  for (const { id, lane, value, slide, quiet } of bars) {
    if (document.activeElement !== slide) slide.value = ed.value(id);
    value.textContent = `${ed.value(id)}%`;
    quiet.setAttribute('aria-pressed', isOff(lane));
  }
  for (const [lane, b] of shows) b.setAttribute('aria-pressed', !isOff(lane));
  for (const lane of Object.keys(LANE_CAN)) {
    const row = rows.get(lane).parentElement;
    row.classList.toggle('off', isOff(lane));
    const key = row.querySelector('.lane-key:not(.lock)');
    key.setAttribute('aria-pressed', isOff(lane));
    key.setAttribute('aria-label', `${LANE_CAN[lane] === 'sound' ? 'Patayin ang tunog' : 'Itago'}: ${NAMES[lane]}`);
  }
  for (const { id, slide } of bars) slide.max = desk.$(id).max || 100;
  for (const [lane, { slide }] of levels) slide.max = desk.$(LEVEL[lane]).max || 100;
  for (const [lane, { slide, value }] of levels) { if (document.activeElement !== slide) slide.value = ed.value(LEVEL[lane]); value.textContent = ed.value(LEVEL[lane]); }
  for (const [lane, track] of rows) {
    const key = track.parentElement.querySelector('.lock');
    if (!key) continue;
    key.setAttribute('aria-pressed', locks.has(lane));
    key.setAttribute('aria-label', `${locks.has(lane) ? 'Alisin ang lock' : 'I-lock'}: ${NAMES[lane]}`);
    track.parentElement.classList.toggle('locked', locks.has(lane));
  }
}
let still = true;
function meter(playing) {
  if (!$('mixer').open || (!playing && still)) return;
  still = !playing;
  const now = ed.meters();
  bars.forEach(({ level }, i) => { level.style.transform = `scaleX(${now ? now[i] : 0})`; });
}

const pins = make('div', 'pins');
$('lanes').append(pins);
function showMarks() {
  pins.replaceChildren(...(ed.rig.marks || []).map((m, i) => {
    const pin = Object.assign(make('button', '', String(i + 1)), { type: 'button', tabIndex: -1 });
    pin.style.left = `${xOf(m.start)}px`;
    pin.setAttribute('aria-label', `Tanda ${i + 1}, ${clock(m.start)}`);
    pin.addEventListener('click', (e) => { e.stopPropagation(); follow = false; ed.player.pause(); ed.player.seek(Math.min(m.start, ed.player.duration - 0.02)); });
    return pin;
  }));
  $('lanes').classList.toggle('marked', pins.childElementCount > 0);
}
$('mark').addEventListener('click', () => {
  if (running) return;
  const { time, playing } = ed.player;
  const marks = ed.rig.marks || [];
  const here = !playing && marks.find((m) => Math.abs(m.start - time) < 0.12);
  ed.tune({ marks: here ? marks.filter((m) => m !== here) : [...marks, { id: ed.newId(), start: time, end: time + 0.05 }].sort((a, b) => a.start - b.start) });
  say(here ? 'Naalis ang tanda.' : 'May tanda na rito. Dumidikit dito ang hinihila mo.');
});

const postWords = () => splitPost(desk.$('postText').value);
$('phoneView').addEventListener('click', () => {
  if (ed.canvas.exporting) return say('Hintaying matapos ang export, tapos buksan ang phone preview.');
  follow = false;
  return openPhone({ canvas: ed.canvas, player: ed.player, start: async () => { await ed.setupAudio(); await ed.player.play(); } }, postWords());
});
$('phoneDone').addEventListener('click', () => { $('doneVideo').pause(); openPhone({ video: film.video }, postWords()); });

if (!document.fullscreenEnabled) $('full').remove();
else $('full').addEventListener('click', () => $('view').requestFullscreen().catch((error) => { console.warn(error); say('Ayaw ng browser ang full screen.'); }));
document.addEventListener('fullscreenchange', () => {
  const on = document.fullscreenElement === $('view');
  $('fullPlay').hidden = $('fullEnd').hidden = !on;
  if (on) $('fullPlay').focus();
});
$('fullPlay').addEventListener('click', () => $('play').click());
$('fullEnd').addEventListener('click', () => document.exitFullscreen());

/* ---------- the toolbar, media, styles and the score of the bots ---------- */

// Takes away what is on one side of the line, of the chosen part or of the clip under the line.
function trim(side) {
  if (running) return;
  const time = ed.player.time;
  const part = chosen && canPull(chosen.lane) ? chosen : { lane: 'clips', id: underLine().clip.id };
  if (locks.has(part.lane)) { say(`${NAMES[part.lane]}: naka-lock.`); return; }
  const span = spanOf(ed, part.lane, part.id);
  if (!span || time < span.start + 0.05 || time > span.end - 0.05) { say('Ilagay muna ang linya sa loob ng bahaging puputulin.'); return; }
  place(ed, part.lane, part.id, side, side === 'left' ? time - span.start : time - span.end);
  choose(part.lane, part.id);
  say(side === 'left' ? 'Inalis ang nasa kaliwa ng linya.' : 'Inalis ang nasa kanan ng linya.');
}
$('cutLeft').addEventListener('click', () => trim('left'));
$('cutRight').addEventListener('click', () => trim('right'));
$('pickAll').addEventListener('click', () => { if (running) return; ed.player.pause(); many = after(ed, 0).filter((p) => !locks.has(p.lane)); choose(null); });
$('keyHere').addEventListener('click', () => {
  if (running) return;
  if (!['clips', 'graphics', 'overlays'].includes(chosen?.lane)) choose('clips', underLine().clip.id);
  requestAnimationFrame(() => requestAnimationFrame(() => {
    const point = [...$('inspect').querySelectorAll('button')].find((b) => /ang punto$|ng punto$/.test(window.asWritten?.(b) ?? b.textContent));
    if (point) point.click(); else say('Walang galaw ang bahaging ito. Pumili ng clip, text o larawan.');
  }));
});
const showSnap = () => $('snap').setAttribute('aria-pressed', snaps);
$('snap').addEventListener('click', () => { snaps = !snaps; try { localStorage.setItem('live-snap', snaps ? 'on' : 'off'); } catch { /* until the page is closed */ } showSnap(); say(snaps ? 'Dumidikit na ang hinihila mo.' : 'Malaya na ang galaw ng hinihila mo.'); });
showSnap();

const media = createMedia({
  home: $('mediaList'), facts: $('projectFacts'), editor: () => ed, pick: (what) => { if (!running) askFile(what); },
  seek: (time) => { if (time === undefined) return; follow = false; ed.player.pause(); ed.player.seek(Math.min(time, ed.player.duration - 0.02)); },
  timeAt: (x) => Math.max(0, (x - $('lanes').getBoundingClientRect().left - LABEL) / scale),
  put: (src, how, time = ed.player.time) => { if (running) return; follow = false; const { lane, id } = placeMedia(ed, src, how, time); choose(lane, id); say(how === 'over' ? 'Nasa ibabaw na ng video. Hilahin para ilipat.' : 'Naidagdag ang clip.'); },
});
// Everything as it is now; the function that is given brings it back.
function snapshot() {
  const [parts, look] = [partsNow(), ed.looksNow()];
  const made = ed.music; const spoke = ed.voice && { ...ed.voice };
  return () => { ed.voiceBack(spoke); ed.player.pause(); if (ed.music && ed.music !== made) ed.removeMusic(); ed.put(parts); ed.player.setClips(parts.clips, 0); ed.looksBack(look); forget(); };
}
createRevise({
  editor: () => ed, ready: () => passwordReady(), work: busily, snapshot, tell: say, signal: () => running, refresh: () => { showLog(); renderTimeline(); },
  obey: (text) => doOrder(ed, text, { desk, study, render: bare, tell: say, signal: running.signal }),
});
createSmart({
  editor: () => ed, clock, work: busily, tell: say, snapshot, signal: () => running, bare, ready: () => passwordReady(), ask: askEyes,
  more: () => ({ desk, study, render: bare, tell: say }), changed: () => { showLog(); renderTimeline(); },
});
const withStop = (text, job) => busily(text, async () => { $('stop').hidden = false; try { await job(); } finally { $('stop').hidden = true; } });
createBoard({ editor: () => ed, tools: () => ({ desk, study, render: bare, tell: say, signal: running.signal, pick: () => {} }), work: withStop, tell: say, snapshot, signal: () => running, changed: () => { showLog(); renderTimeline(); }, seek: (time) => { ed.player.pause(); ed.player.seek(time); } });
const redraw = () => { showLog(); renderTimeline(); };
const three = createThree({ editor: () => ed, work: withStop, tell: say, snapshot, signal: () => running, changed: redraw, put: (src, time) => placeMedia(ed, src, 'clips', time), title: (values) => techJobs(ed, { tell: say, stopped: () => Boolean(running?.signal.aborted) }).title(null, values) });
// The server with the password, for the tabs that write or search.
async function askApi(path, body, signal) {
  const response = await fetch(`/api/${path}`, { method: 'POST', signal, headers: { 'content-type': 'application/json', 'x-editor-password': encodeURIComponent(sessionStorage.getItem(PASSWORD) || '') }, body: JSON.stringify(withTeach(path, body)) }).catch((error) => { throw error.name === 'AbortError' ? error : new Error('Hindi maabot ang server. I-check ang internet.'); });
  if (response.status === 401) sessionStorage.removeItem(PASSWORD);
  if (!response.ok) throw new Error((await response.json().catch(() => ({}))).error || `Hindi sumagot ang AI (${response.status}).`);
  return response.json();
}
const seekTo = (time) => { follow = false; ed.player.pause(); ed.player.seek(Math.min(Math.max(0, time), ed.player.duration - 0.02)); };
createViral({
  editor: () => ed, work: withStop, tell: say, snapshot, signal: () => running, changed: redraw, seek: seekTo, ask: askApi, ready: () => passwordReady(), captions: () => transcribe(), cover: (idea) => cover.use(idea), bare, picture: () => $('picture'),
  finish: async (signal) => { const { finishLive } = await import('./live-finish.js'); return finishLive(ed, { captions: () => ed.makeCaptions(), fresh() {}, saved: async () => {} }, { ask: askEyes, bare, styled: Boolean(ed.music || ed.sounds.length || ed.clips.some((c) => c.keys?.length)), cta: 'follow', tell: say, signal }); },
});
const cover = createCover({ editor: () => ed, work: withStop, tell: say, signal: () => running, ask: askApi, ready: () => passwordReady(), async add(file) { const { src } = await ed.openFile(file); const old = ed.clips.filter((c) => !c.cover); ed.setClips([{ id: ed.newId(), src, kind: 'image', in: 0, out: 0.2, speed: 1, volume: 1, fit: 'cover', cover: true }, ...old], 0); redraw(); } });
createPeople({ editor: () => ed, work: withStop, tell: say, snapshot, signal: () => running, changed: redraw, seek: seekTo, ask: askApi, ready: () => passwordReady(), put: (src, time, seconds) => { const { id } = placeMedia(ed, src, 'clips', time); ed.setClips(ed.clips.map((c) => (c.id === id ? { ...c, out: Math.min(c.out, c.in + seconds), volume: 0 } : c))); } });
const vfx = createVfx({ editor: () => ed, tell: say, signal: () => running, snapshot, changed: redraw, chosen: (i) => { choose('graphics', String(i)); panes.show('vfx'); } });
createRoom({ editor: () => ed, work: withStop, tell: say, signal: () => running, changed: () => { showLog(); renderTimeline(); } });
createInk({ editor: () => ed, tell: say, signal: () => running, changed: () => { showLog(); renderTimeline(); }, chosen: (i) => { choose('graphics', String(i)); panes.show('ink'); } });
createLab({ editor: () => ed, work: withStop, tell: say, snapshot, signal: () => running, changed: () => { showLog(); renderTimeline(); } });
createScenes({
  editor: () => ed, clock, work: withStop, tell: say, snapshot, signal: () => running, changed: () => { showLog(); renderTimeline(); },
  put: (src, time) => placeMedia(ed, src, 'clips', time),
});
const styles = createStyles({
  link: linkTools,
  editor: () => ed, study, work: busily, snapshot, tell: say, render: (...a) => bare(...a), signal: () => running?.signal,
  sample: (canvas, r, own) => drawRecipe(canvas, r, 1.62, own),
});
// The copied styles of the other devices of the owner.
const styleSync = createStyleSync({
  say: (text) => { $('styleSync').textContent = text; },
  news: () => {
    copied = keptStyles();
    if (recipe.style) recipe = copied.find((r) => r.name === recipe.name) || recipe;
    if (!running) renderRecipes();
    styles.fresh();
  },
});
styleSync.sync();
$('toStyles').addEventListener('click', () => styleSync.sync());
document.addEventListener('visibilitychange', () => { if (!document.hidden && !running) styleSync.sync(); });

// What the bots have made so far, in numbers.
const SCORE = [['cut', 'Putol', () => Math.max(0, ed.clips.length - 1)], ['caption', 'Captions', () => ed.captions.length], ['graphics', 'Text', () => ed.texts.length], ['camera', 'Galaw', () => ed.clips.filter((c) => c.keys?.length || c.zoom > 1).length], ['sfx', 'Tunog', () => ed.sounds.length + (ed.music ? 1 : 0)]];
const scores = SCORE.map(([bot, name, count]) => {
  const box = make('div');
  const n = make('b', '', '0');
  box.style.setProperty('--tone', ACCENT[bot] || ACCENT.plan);
  box.append(n, make('span', '', name));
  $('score').append(box);
  return { n, count };
});
const whole = make('div', 'whole');
const wholeN = make('b', '', '0%');
whole.append(wholeN, make('span', '', 'Tapos'));
$('score').append(whole);
function showScore() {
  if (!running || $('score').hidden) return;
  for (const { n, count } of scores) write(n, String(count()));
  const part = [...crew.values()].reduce((sum, { state }) => sum + (['done', 'skip'].includes(state) ? 1 : state === 'work' ? 0.5 : 0), 0) / crew.size;
  write(wholeN, `${Math.round(part * 100)}%`);
  $('workPart').value = part;
  $('scan').style.aspectRatio = `${ed.canvas.width} / ${ed.canvas.height}`;
}
// The line between the panel and the timeline can be moved.
const TALL = 'live-tall';
function setTall(px) { stage.style.setProperty('--tall', `${Math.round(Math.min(innerHeight * 0.7, Math.max(130, px)))}px`); renderTimeline(); }
try { const kept = Number(localStorage.getItem(TALL)); if (kept) stage.style.setProperty('--tall', `${kept}px`); } catch { /* the usual height */ }
$('sash').addEventListener('pointerdown', (e) => {
  e.preventDefault();
  $('sash').setPointerCapture(e.pointerId);
  const [y, high] = [e.clientY, $('time').offsetHeight];
  const move = (m) => setTall(high + y - m.clientY);
  const end = () => { $('sash').removeEventListener('pointermove', move); try { localStorage.setItem(TALL, $('time').offsetHeight); } catch { /* until the page is closed */ } };
  $('sash').addEventListener('pointermove', move);
  $('sash').addEventListener('pointerup', end, { once: true });
  $('sash').addEventListener('pointercancel', end, { once: true });
});
$('sash').addEventListener('keydown', (e) => { const by = { ArrowUp: 24, ArrowDown: -24 }[e.key]; if (by) { e.preventDefault(); setTall($('time').offsetHeight + by); } });

/* ---------- several parts at once ---------- */

let many = null; // [{ lane, id }] while several are being picked
function toggle(what) {
  if (!many) many = chosen && canPick(chosen.lane) ? [{ lane: chosen.lane, id: String(chosen.id) }] : [];
  if (what && canPick(what.lane)) many = many.some((p) => p.lane === what.lane && p.id === what.id) ? many.filter((p) => !(p.lane === what.lane && p.id === what.id)) : [...many, { lane: what.lane, id: what.id }];
  else if (what) say('Isa-isa lang mapipili ang bahaging iyon.');
  choose(null);
}
function showGroup() {
  $('group').hidden = !many || Boolean(running);
  $('many').setAttribute('aria-pressed', Boolean(many));
  if (!many) return;
  $('groupTitle').textContent = many.length ? `${many.length} ang napili` : 'Pumili sa timeline';
  const [low, high] = room(ed, many);
  $('groupBack').disabled = low > -0.005;
  $('groupOn').disabled = high < 0.005;
  $('groupHere').disabled = high - low < 0.005;
  $('groupNone').disabled = $('groupRemove').disabled = $('groupDouble').disabled = !many.length;
  $('remove').disabled = $('double').disabled = !many.length;
}
function together(lane, id) { // for a finger that moves the group
  if (!many || many.length < 2 || !many.some((p) => p.lane === lane && p.id === id)) return null;
  return { room: room(ed, many), bars: () => many.filter((p) => p.lane !== 'clips').map((p) => rows.get(p.lane).querySelector(`[data-id="${p.id}"]`)).filter(Boolean), move: shift };
}
// Sounds are put in order again after a move, but they and the pictures go by id, so the picks stay right.
function shift(by) {
  const did = by && moveAll(ed, many, by);
  follow = false;
  if (did) say(`Nailipat nang ${Math.abs(did).toFixed(1)} segundo. Mababawi ito sa Undo.`);
  renderTimeline();
}
$('many').addEventListener('click', () => { if (running) return; if (many) { many = null; choose(null); } else { ed.player.pause(); toggle(); } });
$('groupClose').addEventListener('click', () => { many = null; choose(null); });
$('groupNone').addEventListener('click', () => { many = []; choose(null); });
$('groupAfter').addEventListener('click', () => { many = after(ed, ed.player.time).filter((p) => !locks.has(p.lane)); choose(null); });
$('groupBack').addEventListener('click', () => shift(-0.1));
$('groupOn').addEventListener('click', () => shift(0.1));
$('groupHere').addEventListener('click', () => { const starts = many.filter((p) => p.lane !== 'clips').map((p) => spanOf(ed, p.lane, p.id).start); shift(ed.player.time - Math.min(...starts)); });
$('groupDouble').addEventListener('click', () => {
  if (!many?.length || running) return;
  const made = doubleAll(ed, many);
  if (!made) return void say('Walang kasyang kopya rito. Pahabain muna ang video, o pumili ng iba.');
  many = made;
  choose(null);
  say('Nadoble ang napili. Mababawi ito sa Undo.');
});
$('groupRemove').addEventListener('click', () => {
  if (!many?.length || running) return;
  const n = many.length;
  const wrong = removeAll(ed, many);
  if (wrong) return void say(wrong);
  many = [];
  choose(null);
  say(`${n} bahagi ang nabura. Mababawi ito sa Undo.`);
});

/* ---------- versions ---------- */

function showVersions() {
  const list = ed.versions;
  $('versionName').value = `Bersyon ${list.length + 1}`;
  $('versionList').replaceChildren(...list.map((v) => {
    const li = make('li');
    const text = make('div');
    text.append(make('strong', '', v.name), make('small', '', `${new Date(v.at).toLocaleString('fil-PH', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}, ${clock(totalOf(v.state.clips))}, ${v.state.clips.length} clip`));
    const act = (name, run) => { const b = Object.assign(make('button', '', name), { type: 'button' }); b.setAttribute('aria-label', `${name}: ${v.name}`); b.addEventListener('click', run); return b; };
    if (v.thumb) li.append(Object.assign(make('img'), { src: v.thumb, alt: '' }));
    li.append(text, act('Buksan', () => {
      const now = JSON.stringify([ed.clips, ed.captions, ed.texts, ed.sounds, ed.overlays]);
      const same = ed.versions.some((o) => JSON.stringify([o.state.clips, o.state.captions, o.state.texts, o.state.sounds, o.state.overlays]) === now);
      if (!same && ed.versions.length < 12) ed.keepVersion(`Bago buksan ang ${v.name}`.slice(0, 40)); // nothing gets lost
      ed.openVersion(v.id);
      many = null;
      choose(null);
      $('versionsDialog').close();
      say(`Binuksan ang ${v.name}.${same ? '' : ' Nakatabi rin ang dating edit.'}`);
    }), act('Burahin', () => { if (!confirm(`Burahin ang ${v.name}?`)) return; ed.dropVersion(v.id); showVersions(); }));
    return li;
  }));
  $('versionSay').textContent = list.length >= 12 ? 'Puno na ang 12 bersyon. Burahin muna ang isa.' : '';
}
$('toVersions').addEventListener('click', () => { if (running) return; ed.player.pause(); showVersions(); $('versionsDialog').showModal(); });
$('versionNew').addEventListener('submit', (e) => {
  e.preventDefault();
  if (ed.versions.length >= 12) return;
  const name = $('versionName').value.trim() || `Bersyon ${ed.versions.length + 1}`;
  ed.keepVersion(name);
  showVersions();
  $('versionSay').textContent = `Naitabi ang ${name}.`;
});

/* ---------- words and files of captions ---------- */

const spare = () => { if (running) return false; follow = false; if (many) many = null; chosen = null; return true; };
$('swapWords').addEventListener('submit', (e) => {
  e.preventDefault();
  if (!spare()) return;
  const [captions, n] = replaceWords(ed.captions, $('swapFrom').value, $('swapTo').value);
  if (n) ed.put({ captions });
  say(n ? `${n} ang napalitan. Mababawi ito sa Undo.` : 'Wala sa captions ang salitang iyon.');
});
$('second').addEventListener('change', async () => {
  const to = $('second').value;
  if (!running && (!to || await passwordReady()) && spare()) {
    await busily(to ? 'Isinasalin ang captions' : 'Inaalis ang pangalawang wika', async () => {
      await ed.translateUnder(to);
      say(to ? 'Dalawang wika na ang captions. Pindutin ang caption sa timeline para itama ang salin.' : 'Inalis ang pangalawang wika. Mababawi ito sa Undo.');
    });
  }
  $('second').value = ed.rig.second?.to || '';
});
$('perCaption').addEventListener('change', () => {
  const most = Number($('perCaption').value);
  $('perCaption').value = '';
  if (!most || !ed.captions.length || !spare()) return;
  ed.put({ captions: groupWords(ed.captions.flat(), most) });
  say(`Hanggang ${most} salita na sa bawat caption. Mababawi ito sa Undo.`);
});
$('srtSave').addEventListener('click', () => {
  if (!ed.captions.length) return void say('Wala pang captions na mase-save.');
  keepFile(new Blob([toSrt(ed.captions)], { type: 'application/x-subrip' }), 'captions.srt');
  say('Na-save ang captions.srt.');
});
$('srtOpen').addEventListener('click', () => $('srtFile').click());
$('srtFile').addEventListener('change', async () => {
  const [file] = $('srtFile').files;
  $('srtFile').value = '';
  if (!file || !spare()) return;
  const captions = file.size < 3e6 ? fromSrt(await file.text(), totalOf(ed.clips)) : [];
  if (!captions.length) return void say('Walang nabasang captions sa file na iyon. SRT o VTT ang kailangan.');
  ed.tune({ second: undefined }, false);
  ed.put({ captions, captionsFrom: 'video' });
  say(`${captions.length} caption ang nabuksan. Mababawi ito sa Undo.`);
});

/* ---------- adding ---------- */

const KINDS = { bin: 'video/*,image/*', clips: 'video/*,image/*', over: 'video/*,image/*', swap: 'video/*,image/*', music: 'audio/*', sound: 'audio/*', logo: 'image/*' };
let adding = '';
function askFile(what) {
  adding = what;
  $('addFile').accept = KINDS[what];
  $('addFile').multiple = what === 'clips' || what === 'bin';
  $('addFile').click();
}
$('adder').addEventListener('click', () => { if (running) return; ed.player.pause(); $('addDialog').showModal(); });
$('addDialog').addEventListener('click', (e) => {
  const what = e.target.closest('[data-add]')?.dataset.add;
  if (!what) return;
  if (what === 'cover') {
    $('addDialog').close();
    const { index, start } = underLine();
    ed.put({ texts: [...ed.texts, { kind: 'cover', text: 'Takip', mode: 'blur', shape: 'oval', start, end: start + lengthOf(ed.clips[index]), x: 50, y: 35, size: 34, tall: 1.2, power: 70, color: '#000000' }] });
    choose('graphics', String(ed.texts.length - 1));
    say('Hilahin ang takip sa dapat itago. Kung gumagalaw iyon, pindutin ang Sundan.');
    return;
  }
  if (what !== 'text') { askFile(what); return; }
  $('addDialog').close();
  const start = Math.min(ed.player.time, Math.max(0, ed.player.duration - 1));
  ed.put({ texts: [...ed.texts, { text: 'TEXT MO', start, end: Math.min(ed.player.duration, start + 3), x: 50, y: 35, size: 12, color: '#ffffff', enter: 'pop' }] });
  ed.player.seek(Math.min(start + 0.6, ed.player.duration - 0.05));
  choose('graphics', String(ed.texts.length - 1));
  editWords();
});
$('addFile').addEventListener('change', () => {
  const files = [...$('addFile').files];
  $('addFile').value = '';
  if ($('addDialog').open) $('addDialog').close();
  if (files.length) busily('Binubuksan ang file', () => add(adding, files)).then(() => { choose(chosen?.lane, chosen?.id); listen(); });
});
async function add(what, files) {
  follow = false;
  if (what === 'music') { await desk.give('musicFile', files[0]); return say('Naidagdag ang musika.'); }
  if (what === 'sound') { await desk.give('sfxFile', files[0]); return say('Naidagdag ang tunog sa linya.'); }
  if (what === 'logo') { await desk.give('logoFile', files[0]); return say('Naidagdag ang logo.'); }
  const { index, clip } = underLine();
  const made = [];
  for (const file of files) made.push(await ed.openFile(file));
  if (what === 'bin') return say(`${files.length} file ang nasa Media. Hilahin sa timeline, o pindutin para idagdag.`);
  if (what === 'over') {
    const [{ src, kind, source }] = made;
    const start = Math.min(ed.player.time, Math.max(0, ed.player.duration - 0.5));
    const id = ed.newId();
    ed.put({ overlays: [...ed.overlays, { id, src, kind, start, end: Math.min(ed.player.duration, start + (kind === 'image' ? 3 : source.duration)), in: 0, x: 50, y: 35, size: 45, angle: 0, opacity: 1, shape: 'none', border: false, enter: 'pop', volume: 0, cut: 'none' }] });
    ed.player.seek(Math.min(start + 0.5, ed.player.duration - 0.05));
    choose('overlays', id);
    return say('Naidagdag. Hilahin ito sa video, at gamitin ang dalawang daliri para sa laki.');
  }
  if (what === 'swap') { // the new file takes the place and the length of the old one
    const [{ src, kind, source }] = made;
    const old = ed.clips.find((c) => c.id === swapping);
    if (!old) return undefined;
    const long = lengthOf(old);
    const fresh = { ...old, src, kind, in: 0, out: kind === 'image' ? long : Math.min(source.duration, long * old.speed), speed: kind === 'image' ? 1 : old.speed, keys: [], steady: '', held: null };
    ed.swapClip(old.id, fresh);
    choose('clips', old.id);
    return say(lengthOf(fresh) < long - 0.05 ? 'Napalitan. Mas maikli ang bagong video, kaya umikli ang clip.' : 'Napalitan ang video. Nanatili ang haba.');
  }
  const added = made.map(({ src, kind, source }) => ({ id: ed.newId(), src, kind, in: 0, out: kind === 'image' ? 3 : source.duration, speed: 1, volume: 1, fit: clip?.fit || 'cover' }));
  const next = [...ed.clips.slice(0, index + 1), ...added, ...ed.clips.slice(index + 1)];
  ed.setClips(next, startOf(next, index + 1) + 0.001);
  choose('clips', added[0].id);
  return say(`${added.length} clip ang naidagdag.`);
}

/* ---------- by text ---------- */

const reader = createReader({
  root: $('reader'), editor: () => ed, tell: say, timeOf: clock, chosen: () => script?.show(),
  free: () => { if (running) say('Hintayin munang matapos ang ginagawa.'); follow = false; chosen = null; if (many) many = []; return !running; },
  captions: () => transcribe(),
});
async function transcribe() {
  if (!await passwordReady()) return;
  await busily('Ginagawang text ang boses', async () => {
    ed.set({ language: $('scriptFrom').value });
    const watch = setInterval(() => { if (desk.say()) say(desk.say()); }, 300);
    try { await ed.makeCaptions(); } finally { clearInterval(watch); }
    say(`Tapos na ang transcript: ${ed.captions.flat().length} salita. Captions na rin ito ng video.`);
  });
}
$('scriptAgain').addEventListener('click', () => { if (!running && (!ed.captions.length || confirm('Papalitan ang captions ngayon ng bagong transcript. Ituloy?'))) transcribe(); });
const keepFile = (blob, name) => { const link = Object.assign(make('a'), { href: URL.createObjectURL(blob), download: name }); link.click(); setTimeout(() => URL.revokeObjectURL(link.href), 30000); };
const idle = () => { if (running) say('Hintayin munang matapos ang ginagawa.'); follow = false; return !running; };
const script = createTranscript({
  editor: () => ed, clock, tell: say, fresh: () => { chosen = null; if (many) many = []; return idle(); }, picked: () => reader.numbers(), saveAs: keepFile, name: () => 'video',
  async work(text, task) { let bad = null; if (!await passwordReady()) return; await busily(text, () => task().catch((error) => { bad = error; throw error; })); if (bad) throw bad; },
  ask: async (body) => {
    const response = await fetch('/api/post', { method: 'POST', headers: { 'content-type': 'application/json', 'x-editor-password': encodeURIComponent(sessionStorage.getItem(PASSWORD) || '') }, body: JSON.stringify(body) }).catch(() => { throw new Error('Hindi maabot ang server. I-check ang internet.'); });
    const answer = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(answer.error || `Nagka-error ang server (${response.status}).`);
    return answer;
  },
});
const cleaner = createCleaner({
  editor: () => ed, clock, tell: say, free: idle, changed: renderTimeline, transcribe,
  cleanSound: () => desk.press('cleanSound'),
  async work(text, task) { let bad = null; await busily(text, () => task(running.signal).catch((error) => { bad = error; throw error; })); if (bad) throw bad; },
});

/* ---------- the 823 tools ---------- */

const kit = createKitPanel({ editor: () => ed, shown: () => picture.canvas, view: $('view'), busy: () => Boolean(running), say, run: runTool });
const underLine = () => kit.under();
async function runTool({ tool, home, option, given, at, all, tell }) {
  const bot = tool.bot || home.bot;
  const lane = tool.lane || home.lane;
  running = new AbortController();
  follow = false;
  ed.player.pause();
  $('stop').hidden = !tool.stops;
  let played = null;
  let well = false;
  const reading = tool.slow && setInterval(() => { if (desk.say()) tell(desk.say()); }, 300);
  try {
    tell(`${tool.name}…`);
    setState(bot, 'work', tool.name);
    if (!calm.matches) { const fly = cursors.to(bot, spotOf({ lane, time: ed.player.time })); setTimeout(() => cursors.press(bot), fly + 20); }
    const done = await use(tool, { ed, desk, ...at, ...given, signal: running.signal, tell, render: bare, study, time: ed.player.time, all, pick: (l, id) => { chosen = { lane: l, id: String(id) }; } }, option);
    clearInterval(reading);
    notes.push({ bot, text: done.text, time: ed.player.time });
    showLog();
    tell(`${done.text.replace(/\.$/, '')}.`);
    if (done.watch) played = Math.min(at.start + 0.001, Math.max(0, ed.player.duration - 0.1));
    if (done.play !== undefined) played = done.play;
    if (tool.id === 'replay') played = ed.player.time;
    setState(bot, 'done', done.text);
    well = true;
  } catch (error) {
    clearInterval(reading);
    console.warn(error);
    setState(bot, 'done', 'Nakabantay');
    if (error.name === 'AbortError') tell('Itinigil.'); else tell(error.message, true);
  }
  $('stop').hidden = true;
  running = null;
  rest();
  if (tool.words && chosen) choose(chosen.lane, chosen.id); else renderTimeline();
  if (tool.words && played === null) editWords();
  if (played !== null) ed.watch(played, Math.min(3, ed.player.duration - played));
  return well;
}

/* ---------- the owner's own nodes ---------- */

const flows = createFlows({
  editor: () => ed, busy: () => Boolean(running), tell: say, film: () => $('export').click(),
  async work(text, task) { await busily(text, async () => { $('stop').hidden = false; try { await task(); } finally { $('stop').hidden = true; } }); },
  more: () => ({ desk, study, render: bare, signal: running?.signal, captions: async () => { if (!await passwordReady()) throw new Error('Kailangan ang password.'); await ed.makeCaptions(); listen(); } }),
});

/* ---------- the narrator ---------- */

const narrator = createNarrator({
  editor: () => ed,
  ready: passwordReady,
  async work(name, task) {
    if (running || !ed || !await passwordReady()) return;
    running = new AbortController();
    const { signal } = running;
    follow = false;
    ed.player.pause();
    $('narrator').setAttribute('aria-busy', 'true');
    $('kit').setAttribute('aria-busy', 'true');
    $('stop').hidden = false;
    setState('sfx', 'work', name);
    let done = null;
    try { done = await task(signal); } finally {
      running = null;
      $('stop').hidden = true;
      $('narrator').removeAttribute('aria-busy');
      setState('sfx', 'done', done?.text || 'Nakabantay');
      rest();
      renderTimeline();
    }
    if (done) { notes.push({ bot: 'sfx', text: done.text, time: done.play }); showLog(); say(done.text); }
    if (done?.play !== undefined) ed.player.seek(done.play);
  },
});

async function busily(text, work) {
  if (running) return;
  running = new AbortController();
  ed.player.pause();
  say(text);
  for (const el of $('finish').querySelectorAll('button')) el.disabled = true;
  try { await work(); } catch (error) { console.warn(error); say(error.name === 'AbortError' ? 'Itinigil.' : error.message); } finally {
    running = null;
    for (const el of $('finish').querySelectorAll('button')) el.disabled = false;
    $('exportPart').hidden = true;
    renderTimeline();
  }
}
let undoOrder = null; // everything as it was before the last order, the settings too
$('order').addEventListener('submit', (e) => { e.preventDefault(); obey($('wish').value.trim()); });
$('wish').addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && matchMedia('(pointer:fine)').matches) { e.preventDefault(); $('order').requestSubmit(); } });
for (const b of $('orderIdeas').children) b.addEventListener('click', () => { if (!running) obey(window.asWritten?.(b) ?? b.textContent); });
$('orderBack').addEventListener('click', () => { if (!running) undoOrder?.(); });
async function obey(wish) {
  if (running || !ed) return undefined;
  if (!wish) return say('Isulat muna ang gusto mong baguhin.');
  if (!await passwordReady()) return undefined;
  return busily('Planner: iniisip ang gagawin', async () => {
    const here = ed.player.time;
    const at = underLine();
    const [parts, look] = [partsNow(), ed.looksNow()];
    const did = [];
    const missed = [];
    const show = async (bot, text, place, work) => { // the bot goes there, then the change is made
      setState(bot, 'work', text);
      try {
        await go(bot, place);
        const made = await work();
        const said = typeof made === 'string' ? made : made.text;
        did.push(said);
        notes.push({ bot, text: said, time: place.time });
        setState(bot, 'done', said);
      } catch (error) {
        console.warn(error);
        if (error.name === 'AbortError' || running?.signal.aborted) throw error;
        missed.push(`${text}: ${error.message}`);
        setState(bot, 'done', 'Nakabantay');
      }
    };
    $('orderDid').replaceChildren();
    setState('plan', 'work', 'Iniisip ang gagawin');
    cursors.to('plan', spotOf({ x: 50, y: 40 }));
    let answer;
    let spoken = voiceWish(wish); // a voice over is for the narrator
    const asked = spoken ? spoken.rest.trim() : wish;
    if (!asked) answer = { tools: [], actions: [], cannot: '' };
    else try {
      answer = await ed.askRevise(asked, offered(), { line: Number(here.toFixed(1)), clipUnderLine: at.index + 1 });
    } catch (error) {
      answer = { tools: named(asked), actions: [], cannot: '' }; // the free AI is used up: a tool that is called by its name still works
      if ((!answer.tools.length && !spoken) || error.status === 401) throw error;
    }
    setState('plan', 'done', 'Nakabantay');
    const reading = (answer.tools || []).find((t) => t.name === 'narrate/read');
    if (reading && !spoken) spoken = { voice: wish, quoted: String(reading.words || '').trim() };
    if (spoken) { await show('sfx', 'Nilalagyan ng boses', { lane: 'voice', time: 0 }, () => narrator.read(spoken, running.signal)); parts.spoke = Boolean(ed.voice); }
    for (const step of toolSteps(ed, answer.tools, here, asked)) {
      const { tool, home } = homeOf(step);
      const time = timeOfStep(ed, step, here);
      await show(tool.bot || home.bot, tool.name, { lane: tool.lane || home.lane, time }, () => useStep(ed, step, { desk, study, render: bare, tell: say, signal: running.signal, time: here, pick: () => {} }));
    }
    for (const step of answer.actions || []) for (const text of await ed.reviseNow([step]).catch((error) => { missed.push(error.message); return []; })) await show(ownerOf(text), text, ownerOf(text) === 'plan' ? { x: 50, y: 40 } : { lane: crew.get(ownerOf(text)).lane, time: ed.player.time }, () => text);
    const cannot = answer.cannot?.trim();
    if (cannot) missed.push(cannot);
    showLog();
    rest();
    $('orderDid').replaceChildren(...did.map((text) => make('li', '', text)), ...missed.map((text) => make('li', 'bad', text)));
    ed.player.seek(Math.min(here, Math.max(0, ed.player.duration - 0.05)));
    if (did.length) {
      undoOrder = () => { ed.player.pause(); if (parts.spoke) { ed.removeVoice(); narrator.show(); } ed.put(parts); ed.player.setClips(parts.clips, 0); ed.looksBack(look); undoOrder = null; $('orderBack').hidden = true; $('orderDid').replaceChildren(); say('Naibalik ang video bago ang utos.'); renderTimeline(); };
      $('wish').value = '';
    }
    $('orderBack').hidden = !undoOrder;
    say(did.length ? `Tapos na: ${did.length} pagbabago. I-play para makita.` : missed[0] || 'Walang nabago. Linawin ang gusto mong baguhin.');
  });
}

// Shape, sharpness and size of the file; the choices are those of the editor itself.
const HOW = [['howAspect', 'aspect'], ['howSize', 'exportSize'], ['howFps', 'exportFps'], ['howQuality', 'quality']];
function showHow() {
  $('guideRow').hidden = !isUpright(ed.canvas);
  for (const [mine, id] of HOW) {
    const el = $(mine);
    if (!el.options.length) el.append(...[...desk.$(id).options].map((o) => new Option(o.textContent.replace(/ \(mga.*/, ''), o.value)));
    if (document.activeElement !== el) el.value = ed.value(id);
  }
  const times = Number(ed.value('exportSize')) / 1080;
  const size = ((Number(ed.value('quality')) * times ** 1.5 + 0.2) / 8) * ed.player.duration;
  const more = others().length;
  for (const box of $('howMore').querySelectorAll('input')) box.parentElement.hidden = box.value === shapeNow();
  $('howSay').textContent = `Hanggang mga ${size < 10 ? size.toFixed(1) : Math.round(size)} MB${more ? ` bawat isa, ${more + 1} video` : ''}.`;
}
// The shape of the video, also when it is the one of the file.
function shapeNow() {
  const { width, height } = ed.canvas;
  return ['9:16', '1:1', '4:5', '16:9'].find((s) => { const [w, h] = s.split(':'); return Math.abs(width / height - w / h) < 0.01; }) || '';
}
const others = () => [...$('howMore').querySelectorAll('input:checked')].map((b) => b.value).filter((s) => s !== shapeNow());
$('howMore').addEventListener('change', showHow);
$('exportStop').addEventListener('click', () => { $('exportStop').disabled = stopped = true; desk.$('export').click(); });
let stopped = false;
for (const [mine, id] of HOW) $(mine).addEventListener('change', () => { if (!running) ed.set({ [id]: $(mine).value }); showHow(); });
$('cleanVoice').addEventListener('click', () => busily('Nililinis ang boses', async () => { await desk.press('cleanSound'); listen(); say('Malinis na ang boses. Mababawi ito sa Undo.'); }));

let film = null; // { video, name }
$('export').addEventListener('click', () => busily('Ini-export ang video', async () => {
  const shape = ed.value('aspect');
  const shapes = [shape, ...others()];
  const films = [];
  stopped = false;
  $('exportStop').disabled = false;
  $('exportPart').hidden = $('exportStop').hidden = false;
  let thumb = null;
  try {
    for (const [i, now] of shapes.entries()) {
      if (i) ed.set({ aspect: now });
      try {
        films.push(await desk.export((part) => { $('exportPart').value = (i + part) / shapes.length; say(`Ini-export ang video${shapes.length > 1 ? ` ${i + 1} sa ${shapes.length}` : ''}, ${Math.round(part * 100)}%`); }));
      } catch (error) { if (!films.length) throw error; break; } // what is finished can still be saved
      if (!i) thumb = await cover.ensure() || await desk.thumbnail(); // the one that was designed goes first
      if (stopped) break;
    }
  } finally {
    $('exportStop').hidden = true;
    if (shapes.length > 1) ed.set({ aspect: shape });
  }
  [film] = films;
  film.cover = thumb; // goes along to YouTube
  for (const a of $('doneMore').children) URL.revokeObjectURL(a.href);
  $('doneMore').replaceChildren(...films.slice(1).map(({ video, name }, i) => Object.assign(make('a', 'button', `I-download ang ${shapes[i + 1]}`), { href: URL.createObjectURL(video), download: name.replace(/(\.\w+)$/, `-${shapes[i + 1].replace(':', 'x')}$1`) })));
  for (const id of ['getVideo', 'getThumb']) URL.revokeObjectURL($(id).href);
  $('doneVideo').src = $('getVideo').href = URL.createObjectURL(film.video);
  $('getVideo').download = film.name;
  import('./edit-told.js').then((m) => m.tellEdit(film.video, film.name, 'Live editor'));
  $('getThumb').hidden = !thumb;
  if (thumb) { $('getThumb').href = $('doneVideo').poster = URL.createObjectURL(thumb); $('getThumb').download = 'thumbnail.jpg'; }
  const file = new File([film.video], film.name, { type: film.video.type });
  $('shareVideo').hidden = !navigator.canShare?.({ files: [file] });
  $('shareVideo').onclick = () => navigator.share({ files: [file] }).catch(() => {});
  $('doneSay').textContent = '';
  say(`Tapos na ang export.${desk.$('status').textContent.split('I-download.')[1] || ''}`); // why it became smaller, if it did
  $('doneDialog').showModal();
}));
for (const [platform, name] of [['youtube', 'YouTube'], ['facebook', 'Facebook'], ['instagram', 'Instagram'], ['tiktok', 'TikTok']]) {
  const button = Object.assign(make('button', '', name), { type: 'button' });
  button.addEventListener('click', async () => {
    if (!await passwordReady()) return;
    const tube = platform === 'youtube' && !silent; $('doneSay').textContent = tube ? 'Isinusulat ang title, description, tags at unang comment…' : 'Isinusulat ang title at hashtags…';
    const said = ed.captions.map((c) => c.map((w) => w.word).join(' ')).join(' '); const to = tongueOf(said);
    const [words, pack] = silent ? ['', {}] : await Promise.all([desk.post(tube ? to : 'tl').catch(() => ''), tube && said.length > 20 ? packFor({ said, to, ask: (path, values) => askApi(path, values) }) : {}]);
    $('doneSay').textContent = ''; const post = splitPost(words); const marks = post.text.match(/#[\p{L}\p{N}_]+/gu)?.join(' ') || '';
    openPublish({ platform, video: film.video, cover: film.cover, name: film.name, ...post, ...pack, ...(pack.text && { text: [pack.text, marks].filter(Boolean).join('\n\n') }), ready: passwordReady, done: () => { $('doneSay').textContent = `Na-post na sa ${name}.`; } });
  });
  $('postTo').append(button);
}
$('doneClose').addEventListener('click', () => { $('doneVideo').pause(); $('doneDialog').close(); });
showPicked();
