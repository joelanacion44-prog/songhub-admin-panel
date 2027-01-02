import { withTeach } from './teach.js';
import { next as nextPicture } from './pace.js';
import {
  beside, groupWords, setText, setRange, encodeWav, splitPoints, splitScript, sentences, textOf, toSrt,
} from './captions.js';
import { findBeat, onBeat } from './beats.js';
import { applyBrand, isBranded, readBrand, removeBrand } from './brand.js';
import { findPerson, loadPerson } from './cutout.js';
import { beatAway, composeAway, freshTrack, MOOD_NAMES, RATE as MUSIC_RATE, trackName } from './music.js';
import { hit, OverlayPlayer } from './overlays.js';
import { openPhone } from './phone.js';
import { splitPost } from './graph.js';
import { createStory, secondsOf, timeWords } from './story.js';
import { makeCover } from './coverart.js';
import { drawFrame, drawSample, drawThumbnail, ENTER_NAMES, MASKS_MORE, SAME_NAMES } from './draw.js';
import { EXTRA } from './effects.js';
import { SCENES } from './scenes.js';
import { GRAPHICS } from './graphics.js';
import { applyPlan, checkFacts, dress, readableStyle, simpleFacts, simplePlan } from './plan.js';
import { Player } from './player.js';
import { RATE as SFX_RATE, soundName, SOUNDS, synth } from './sfx.js';
import { CATALOG, designs, FONTS, loadFont, palettes, styleOf } from './styles.js';
import { checkSteps, fixWords } from './revise.js';
import { reverseVideo } from './reverse.js';
import { quickOrder } from './quick-order.js';
import { openRvs } from './rvs.js';
import { dressNew, openNew, takeNew } from './new-project.js';
import { addPost, fieldTime, soon } from './schedule.js';
import { checkPost, PLATFORMS, postFor } from './seo.js';
import { LAYOUTS, TEMPLATES } from './templates.js';
import { LOOKS_MORE } from './looks.js';
import { MOVES_MORE } from './moves.js';
import { TRANSITIONS } from './transitions.js';
import { changeVoice, VOICE_EFFECTS } from './voicefx.js';
import { followClip, shiftFor } from './follow.js';
import { beepOver, evenLoudness, resound, starred, swearWords } from './resound.js';
import { partsOf, shortsFrom } from './shorts.js';
import { carryAll, stick, sticks } from './pin.js';
import { isCover } from './cover.js';
import { changed as altered, moved } from './glide.js';
import { beatOnTime, liveliest, songFades, songOf, startSong } from './song.js';
import { backwards, steadyAt } from './steady.js';
import { duckPoints, freezeAt, keepFades, lengthOf, locate, poseAt, RAMP_NAMES, rampClip, remap, remapTexts, soundRanges, splitAt, startOf, talkRanges, totalOf, withKey } from './timeline.js';
import { countPicture, dollars, falKey, pictureHeaders, PRICE } from './paid.js';
import { makeRoom } from './projects.js';
import * as store from './store.js';
import { fastExport, Unsupported } from './fast-export.js';

const $ = (id) => document.getElementById(id);
const canvas = $('canvas');
const ctx = canvas.getContext('2d');

const sources = new Map(); // id -> { file, name, kind, url, image, w, h, duration, thumb, mono }
const player = new Player(sources);
let clips = [];
let captions = [];
let captionsFrom = 'video'; // captions of a voiceover stay in place when clips are cut
let texts = []; // { text, start, end, y, size, color }
let snapshot = ''; // the timeline of the last step, as text
let latest = null; // the last step: { state, looks, voice, music }
let history = [];
let future = []; // undone versions, for redo
let style = 'classic-0';
let overlays = []; // see overlays.js
let rig = {}; // of the Live editor: { off: { lane: true }, marks: [{ id, start, end }], song: which part of the music, see song.js }
const isOff = (lane) => Boolean(rig.off?.[lane]);
let passed = {}; // what is done or not needed: { cut, voice, captions, … } -> 'done' or 'skip'
let sounds = []; // { id, key, name, start, end, volume }; key is a built-in sound or an uploaded file
const soundBuffers = new Map(); // key -> AudioBuffer
let backdrop = null; // { image, name }
let ownFont = null; // name of the uploaded font file
let audio = null;
let recorder = null;
let voice = null; // { buffer, start, name, raw, effect }: raw is the sound without the effect
let music = null; // { buffer, name }
let logo = null; // { image, name }
let stopFast = null; // cancels a running fast export
let nodes = [];
let trackSync = null;
let busy = false;
let current = -1;
let shownClip = null;
let downloadUrl = null;
let exported = null;
let exportedKey = null; // what the project looked like at the last export
let renderGets = null; // set further down
let statusTimer = 0;
let saveTimer = 0;
let saveFailed = false;

function status(message, bad = false) {
  clearTimeout(statusTimer);
  $('status').hidden = !message;
  $('status').textContent = message;
  $('status').classList.toggle('bad', bad);
  statusTimer = setTimeout(() => { if (!busy) $('status').hidden = true; }, bad ? 12000 : 7000);
}

const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const newId = () => Math.random().toString(36).slice(2, 10);
const mainClip = () => clips.find((c) => !c.brand) || clips[0]; // not what the brand puts before it
let projectName = ''; // given by the owner
const baseName = () => (projectName.replace(/[\\/:*?"<>|]/g, ' ').trim() || sources.get(mainClip()?.src)?.name || 'video').replace(/\.(mp4|mov|webm|m4v|mkv|jpe?g|png|webp)$/i, '');

// Runs a slow task with the controls locked.
async function working(task) {
  if (busy) return;
  player.pause();
  setBusy(true);
  $('export').disabled = true;
  try {
    await task();
  } catch (error) {
    showError(error);
  } finally {
    setBusy(false);
    $('export').disabled = false;
  }
}

/* ---------- tabs and saved settings ---------- */

const tabs = [...document.querySelectorAll('[role=tab]')];
function openTab(tab) {
  for (const t of tabs) {
    const on = t === tab;
    t.setAttribute('aria-selected', on);
    t.tabIndex = on ? 0 : -1;
    $(t.getAttribute('aria-controls')).hidden = !on;
  }
  const top = $('editor').offsetTop;
  if (window.scrollY > top) window.scrollTo(0, top);
  document.dispatchEvent(new Event('tab-open')); // editor-sheet.js
}
// Shortcuts to the sections of a long tab.
for (const tab of tabs) {
  const panel = $(tab.getAttribute('aria-controls'));
  const titles = [...panel.querySelectorAll('section > h2')];
  if (titles.length < 3) continue;
  const nav = document.createElement('nav');
  nav.className = 'jumps';
  nav.setAttribute('aria-label', `Mga bahagi ng ${tab.textContent}`);
  nav.append(...titles.map((title) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = title.dataset.short || title.textContent;
    button.addEventListener('click', () => title.parentElement.scrollIntoView({ block: 'start' }));
    return button;
  }));
  panel.prepend(nav);
}

tabs.forEach((tab, i) => {
  tab.addEventListener('click', () => openTab(tab));
  tab.addEventListener('keydown', (e) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!step) return;
    const next = tabs[(i + step + tabs.length) % tabs.length];
    openTab(next);
    next.focus();
  });
});

const saved = [...document.querySelectorAll('[data-save]')];
function saveSettings() {
  const values = Object.fromEntries(saved.map((el) => [el.id, el.type === 'checkbox' ? el.checked : el.value]));
  let rest = {}; try { rest = JSON.parse(localStorage.getItem('editor-settings')) || {}; } catch { /* the first time */ } // what other pages keep there stays: the name, the niche
  try { localStorage.setItem('editor-settings', JSON.stringify({ ...rest, ...values, style })); } catch { /* storage full or blocked */ }
}
function fillSelect(id, options) {
  $(id).append(...options.map(([value, label]) => new Option(label, value)));
}
fillSelect('font', Object.keys(FONTS).map((f) => [f, f]));
fillSelect('styleDesign', designs);
fillSelect('stylePalette', palettes);
const transitionNames = Object.entries(TRANSITIONS).map(([id, [name]]) => [id, name]);
fillSelect('transition', [['none', 'Wala'], ['mix', 'Iba-iba'], ...transitionNames]);
fillSelect('clipTransition', [['', 'Gaya ng buong video'], ['none', 'Wala'], ...transitionNames]);

// Draws a sample only when it scrolls into view; 500 at once would be slow.
const sampler = new IntersectionObserver((entries) => {
  for (const { isIntersecting, target } of entries) {
    if (!isIntersecting) continue;
    sampler.unobserve(target);
    const look = styleOf(target.dataset.style);
    loadFont(look.font).then(() => drawSample(target.querySelector('canvas').getContext('2d'), look));
  }
}, { root: $('styles'), rootMargin: '120px' });

function showStyle() {
  for (const b of $('styles').children) b.setAttribute('aria-pressed', b.dataset.style === style);
}
function renderStyles() {
  const [design, palette] = [$('styleDesign').value, $('stylePalette').value];
  const found = CATALOG.filter((s) => (!design || s.design === design) && (!palette || String(s.palette) === palette));
  sampler.disconnect();
  $('styles').replaceChildren(...found.map((s) => {
    const button = document.createElement('button');
    const canvas = document.createElement('canvas');
    canvas.width = 200;
    canvas.height = 96;
    button.type = 'button';
    button.dataset.style = s.id;
    button.append(canvas, s.name);
    sampler.observe(button);
    return button;
  }));
  $('styleCount').textContent = `${found.length} estilo`;
  showStyle();
}
$('styleDesign').addEventListener('change', renderStyles);
$('stylePalette').addEventListener('change', renderStyles);
try {
  const values = JSON.parse(localStorage.getItem('editor-settings') || '{}');
  for (const el of saved) {
    if (!(el.id in values)) continue;
    if (el.type === 'checkbox') { el.checked = values[el.id] === true; continue; }
    const before = el.value;
    el.value = values[el.id];
    if (el.tagName === 'SELECT' && el.selectedIndex < 0) el.value = before;
  }
  style = styleOf(values.style).id;
} catch { /* ignore damaged settings */ }
saved.forEach((el) => el.addEventListener('change', saveSettings));
$('font').addEventListener('change', () => loadFont($('font').value));
function chooseStyle(id, travelling = false) {
  style = id;
  const look = styleOf(style);
  $('color').value = look.color;
  $('highlight').value = look.highlight;
  $('upper').checked = look.upper;
  $('font').value = look.font;
  loadFont(look.font);
  showStyle();
  saveSettings();
  if (!travelling) commitSoon();
}
$('styles').addEventListener('click', (e) => {
  const button = e.target.closest('button');
  if (button) chooseStyle(button.dataset.style);
});
renderStyles();
loadFont($('font').value);
const TONES = ['brightness', 'contrast', 'saturate'];
function resetTones() { for (const id of TONES) $(id).value = 100; }
/* ---------- templates ---------- */

const TEMPLATE_FIELDS = ['font', 'color', 'highlight', 'upper', 'filter', 'effect', 'bar', 'barColor', 'transition', 'transitionSeconds', ...TONES];
let beforeTemplate = null; // what the first template replaced
const markTemplate = (id) => { for (const b of $('templates').children) b.setAttribute('aria-pressed', b.dataset.template === id); };
$('templates').append(...TEMPLATES.map((t) => {
  const button = document.createElement('button');
  const about = document.createElement('span');
  about.textContent = t.about;
  button.type = 'button';
  button.dataset.template = t.id;
  button.style.setProperty('--mark', styleOf(t.style).highlight);
  button.append(t.name, about);
  button.addEventListener('click', () => working(() => applyTemplate(t)));
  return button;
}));
markTemplate(null);
const valueOf = (el) => (el.type === 'checkbox' ? el.checked : el.value);
const setValue = (el, value) => { if (el.type === 'checkbox') el.checked = value; else el.value = value; };
const rememberLook = (ids) => ({ style, fields: ids.map((id) => [id, valueOf($(id))]), music });
function restoreLook(before) {
  chooseStyle(before.style);
  for (const [id, value] of before.fields) if (LEVELS.includes(id)) setLevel(id, Number(value)); else setValue($(id), value);
  loadFont($('font').value);
  saveSettings();
  if (music !== before.music && (!music || music.made)) { // music the user added since then stays
    showMusic(before.music);
  }
  resizeCanvas();
  commitSoon();
}
async function applyTemplate(t) {
  beforeTemplate ??= rememberLook(TEMPLATE_FIELDS);
  chooseStyle(t.style);
  const [brightness, contrast, saturate] = t.tones || [100, 100, 100];
  const plain = $('filterField').hidden; // this browser cannot draw filters
  const values = {
    effect: t.effect || 'none', bar: t.bar || 'none', barColor: styleOf(t.style).highlight, transition: t.transition, transitionSeconds: t.seconds,
    ...(!plain && { filter: t.filter, brightness, contrast, saturate }),
  };
  for (const [id, value] of Object.entries(values)) $(id).value = value;
  saveSettings();
  if ($('templateMusic').checked && (!music || music.made)) {
    await setupAudio();
    status('Ginagawa ang musika…');
    await paintedOnce();
    await makeMusic(t.music);
  }
  commitSoon();
  markTemplate(t.id);
  $('templateUndo').hidden = false;
  status(`Nailapat ang template na ${t.name}. I-play para makita.`);
}
function forgetTemplate() {
  beforeTemplate = null;
  markTemplate(null);
  $('templateUndo').hidden = true;
}
$('templateUndo').addEventListener('click', () => working(async () => {
  restoreLook(beforeTemplate);
  forgetTemplate();
  status('Naibalik ang dating itsura.');
}));

$('resetTones').addEventListener('click', () => { resetTones(); saveSettings(); });
if (!('filter' in ctx)) { // older Safari
  $('filterField').hidden = true;
  $('tones').hidden = true;
  $('clipColour').hidden = true;
  $('filter').value = 'none';
  resetTones();
}
$('password').value = sessionStorage.getItem('editor-password') || '';

/* ---------- drawing ---------- */

let full = [1080, 1920]; // the size of an export at 1080p
let side = window === window.parent ? 720 : 540; // the short side of the preview, out of sight less
function resizeCanvas() {
  const clip = mainClip();
  const first = sources.get(clip?.src);
  if (!first) return;
  const own = (clip.rotate || 0) % 180 ? [first.h, first.w] : [first.w, first.h];
  const [w, h] = $('aspect').value === 'original' ? own : $('aspect').value.split(':').map(Number);
  // Aim for 1080 on the short side; cap the long side for very wide originals.
  const fit = Math.min(1080 / Math.min(w, h), 1920 / Math.max(w, h));
  full = [w, h].map((n) => Math.round((n * fit) / 2) * 2); // encoders need even sizes
  const less = side / 1080; // the preview is smaller: it is drawn again and again, an export only once
  const [width, height] = full.map((n) => Math.round((n * less) / 2) * 2);
  if (canvas.width !== width) canvas.width = width;
  if (canvas.height !== height) canvas.height = height;
}

const overlayPlayer = new OverlayPlayer(sources);
const COLOURS = [['light', 'light', 100], ['clipContrast', 'contrast', 100], ['clipColor', 'color', 100], ['warm', 'warm', 0]]; // slider, key in the clip, normal value
$('fill').append(...SAME_NAMES.map(([v, name]) => new Option(name, v)), ...SCENES.map(([v, name]) => new Option(name, `scene:${v}`)));
for (const id of ['fx', 'effect']) $(id).append(...EXTRA.map(([value, name]) => new Option(name, value)));
$('mask').append(...MASKS_MORE.map(([value, name]) => new Option(name, value)));
$('filter').append(...LOOKS_MORE.map(([value, name]) => new Option(name, value)));
$('look').append(...[...$('filter').options].map((o) => new Option(o.textContent, o.value)));
const textSpots = []; // where the texts are on the preview, for dragging
let shownOverlays = []; // the overlays on screen, with their pictures

// Everything except the footage that is needed to draw one moment.
function sceneAt(time) {
  return {
    overlays: shownOverlays,
    captions: isOff('captions') ? [] : captions,
    second: rig.second?.lines,
    texts: isOff('graphics') ? texts.filter(isCover) : texts, // what is covered stays covered
    look: styleOf(style),
    time,
    total: player.duration,
    font: $('font').value,
    size: Number($('size').value),
    position: Number($('position').value),
    color: $('color').value,
    highlight: $('highlight').value,
    upper: $('upper').checked,
    filter: $('filter').value,
    brightness: Number($('brightness').value),
    contrast: Number($('contrast').value),
    saturate: Number($('saturate').value),
    transition: $('transition').value,
    transitionSeconds: Number($('transitionSeconds').value),
    effect: $('effect').value,
    bar: $('bar').value,
    barColor: $('barColor').value,
    backdrop: backdrop?.image,
    introText: $('introText').value,
    introSeconds: Number($('introSeconds').value) || 3,
    outroText: $('outroText').value,
    outroSeconds: Number($('outroSeconds').value) || 3,
    handle: $('handle').value,
    logo: logo && { image: logo.image, corner: $('logoCorner').value, size: Number($('logoSize').value), opacity: Number($('logoOpacity').value) / 100 },
  };
}

const PREVIEW = 1000 / 30 - 5; // ms; 30 pictures a second, also on a screen that shows 60 or 120
const STILL = 220; // ms between looks at a picture that stands still
let awake = 0; // until then something may be changing in a picture that does not play
let calm = false; // bots are at work in the Live editor: what nobody sees waits
const wake = (ms = 500) => { awake = Math.max(awake, performance.now() + ms); };
player.addEventListener('seeked', () => wake(900));
for (const name of ['input', 'change', 'pointerdown', 'pointerup']) document.addEventListener(name, () => wake(), true);
document.addEventListener('pointermove', (e) => { if (e.buttons) wake(); }, true);
let painted = 0;
function draw(now) {
  if (!clips.length || stopFast) { nextPicture(draw, 200); return; }
  requestAnimationFrame(draw); // leave the processor to a running fast export
  player.tick();
  if (now - painted < (player.playing || recorder ? PREVIEW : now > awake ? STILL : calm ? 80 : PREVIEW)) return;
  painted = now;
  shownOverlays = overlayPlayer.update(isOff('overlays') ? [] : overlays, player.time, player.playing, audio && { context: audio.context, output: audio.volume });
  const media = player.frame();
  if (media) { // while a frame loads, the previous one stays on screen
    textSpots.length = 0;
    const line = drawFrame(ctx, media, { ...sceneAt(player.time), spots: textSpots });
    canvas.painted = (canvas.painted || 0) + 1; // the Live editor only copies new pictures
    if (line !== current) {
      $('captions').children[current]?.classList.remove('now');
      $('captions').children[line]?.classList.add('now');
      current = line;
    }
  }
  keepTracksInSync();
  if (window.studio?.live) return; // these are out of sight there
  $('seek').value = player.time;
  $('seek').style.setProperty('--at', `${((player.time / player.duration) * 100 || 0).toFixed(1)}%`);
  $('clock').textContent = `${clock(player.time)} / ${clock(player.duration)}`;
  showPlayhead();
}
requestAnimationFrame(draw);

/* ---------- timeline ---------- */

const PIXELS_PER_SECOND = 24;
const playhead = document.createElement('i');

function renderStrip() {
  shownClip = null;
  $('strip').replaceChildren(playhead, ...clips.map((clip, i) => {
    const button = document.createElement('button');
    const label = document.createElement('span');
    button.type = 'button';
    button.style.width = `${Math.max(58, lengthOf(clip) * PIXELS_PER_SECOND)}px`;
    button.style.backgroundImage = `url("${sources.get(clip.src).thumb}")`;
    button.setAttribute('aria-label', `Clip ${i + 1}, ${lengthOf(clip).toFixed(1)} segundo`);
    label.textContent = `${i + 1} · ${lengthOf(clip).toFixed(1)}s`;
    button.append(label, ...(clip.keys || []).filter((k) => k.t >= clip.in && k.t <= clip.out).map((k) => {
      const mark = document.createElement('b');
      mark.style.left = `${((k.t - clip.in) / (clip.out - clip.in)) * 100}%`;
      return mark;
    }));
    button.addEventListener('click', (e) => {
      if (busy) return;
      const box = button.getBoundingClientRect();
      const part = e.detail ? Math.min(0.99, Math.max(0, (e.clientX - box.left) / box.width)) : 0;
      player.seek(startOf(clips, i) + part * lengthOf(clip) + 0.001);
    });
    return button;
  }));
}

// Thin bars under the clips show where captions, texts, overlays and sounds are.
const lanes = document.createElement('div');
lanes.className = 'lanes';
lanes.setAttribute('aria-hidden', 'true');
function renderLanes() {
  const buttons = $('strip').querySelectorAll('button');
  if (buttons.length !== clips.length || !clips.length) return;
  const total = player.duration;
  const x = (time) => {
    const at = locate(clips, Math.min(Math.max(0, time), total));
    const button = buttons[at.index];
    return button.offsetLeft + Math.min(1, (time - startOf(clips, at.index)) / lengthOf(clips[at.index])) * button.offsetWidth;
  };
  const spoken = [];
  for (const words of captions) {
    if (!words.length) continue;
    const [start, end] = [words[0].start, words.at(-1).end];
    if (spoken.length && start - spoken.at(-1).end < 0.3) spoken.at(-1).end = end; else spoken.push({ start, end });
  }
  const rows = [
    ['captions', spoken],
    ['texts', [...texts, ...overlays]],
    ['sounds', [...(voice ? [{ start: voice.start, end: voice.start + voice.buffer.duration }] : []), ...sounds.map((s) => ({ start: s.start, end: s.start + 0.4 }))]],
    ['music', music ? [{ start: 0, end: total }] : []],
  ].filter(([, bars]) => bars.length);
  lanes.replaceChildren(...rows.flatMap(([kind, bars], row) => bars.filter((b) => b.start < total).map((b) => {
    const bar = document.createElement('u');
    const left = x(b.start);
    bar.className = kind;
    bar.style.cssText = `left:${left}px;width:${Math.max(4, x(Math.min(total, b.end)) - left)}px;top:${row * 7}px`;
    return bar;
  })));
  $('strip').style.paddingBottom = `${rows.length * 7 + 5}px`;
  $('strip').append(lanes);
}

function showPlayhead() {
  const button = $('strip').children[player.index + 1];
  const clip = clips[player.index];
  if (!button || !clip) return;
  const part = Math.min(1, (player.time - startOf(clips, player.index)) / lengthOf(clip));
  const x = button.offsetLeft + part * button.offsetWidth;
  playhead.style.transform = `translateX(${x - 1}px)`;
  if (player.playing) $('strip').scrollLeft = x - $('strip').clientWidth / 2;
  if (shownClip !== clip) showClip(clip, button);
  else if (clip.keys?.length) showPose(clip);
}

function showClip(clip, button) {
  shownClip = clip;
  for (const b of $('strip').querySelectorAll('button')) b.setAttribute('aria-current', b === button);
  if (!player.playing) button.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  const image = clip.kind === 'image';
  $('clipTitle').textContent = `Clip ${player.index + 1} sa ${clips.length}: ${sources.get(clip.src).name}`;
  $('clipRange').hidden = image;
  $('clipSpeedField').hidden = image;
  $('clipVideoOnly').hidden = image;
  $('clipVolumeField').hidden = image;
  $('clipFades').hidden = image;
  $('clipSecondsField').hidden = !image;
  $('clipIn').value = Number(clip.in.toFixed(2));
  $('clipOut').value = Number(clip.out.toFixed(2));
  $('clipSeconds').value = Number(clip.out.toFixed(2));
  $('clipSpeed').value = clip.speed;
  $('clipFit').value = clip.fit;
  $('clipVolume').value = Math.round(clip.volume * 100);
  $('clipVolumeText').textContent = `${$('clipVolume').value}%`;
  showPose(clip);
  $('clipTransition').value = clip.transition || '';
  $('clipTransition').disabled = player.index === 0;
  for (const id of ['fadeIn', 'fadeOut']) {
    $(id).value = clip[id] || 0;
    $(`${id}Text`).textContent = `${$(id).value}s`;
  }
  $('look').value = clip.look || 'none';
  for (const [id, key, normal] of COLOURS) $(id).value = clip[key] ?? normal;
  $('mask').value = clip.mask || 'none';
  $('maskSize').value = clip.maskSize ?? 80;
  $('maskSoft').value = clip.maskSoft ?? 0;
  $('maskOptions').hidden = !clip.mask || clip.mask === 'none';
  $('cut').value = clip.cut || 'none';
  $('keyColor').value = clip.keyColor || '#00ff00';
  $('keyRange').value = clip.keyRange ?? 60;
  $('greenOptions').hidden = clip.cut !== 'green';
  $('personOptions').hidden = !['person', 'green'].includes(clip.cut);
  $('rimOn').checked = Boolean(clip.rim);
  $('rimField').hidden = !clip.rim;
  $('rim').value = clip.rim || '#ffffff';
  $('clones').checked = Boolean(clip.clones);
  $('fx').value = clip.fx || '';
  $('fill').value = clip.fill || (clip.fit === 'blur' ? 'blur' : 'black');
  $('fillColor').value = clip.fillColor || '#5b2be0';
  $('fillColorField').hidden = $('fill').value !== 'color';
  $('moveLeft').disabled = player.index === 0;
  $('moveRight').disabled = player.index === clips.length - 1;
}

function showPose(clip) {
  const tilt = clip.keys?.length ? clip.keys.every((k) => k.angle) : (clip.angle || 0) % 90;
  $('straighten').hidden = !tilt; // tilting is easy to do by accident and hard to find back
  const pose = poseAt(clip, clip.in + (player.time - startOf(clips, player.index)) * clip.speed);
  for (const [id, key, unit] of POSE_SLIDERS) {
    const value = String(Math.round(pose[key] * unit));
    if ($(id).value !== value) $(id).value = value;
  }
}

// What only lies on top keeps its time with the footage; a cover also keeps every place, and a copy of the footage gets a copy of it.
const withFootage = (old, next, parts, made) => parts.flatMap((p) => (sticks(p) ? stick(old, next, [p], { made, newId }) : remapTexts(old, next, [p])));

// Every timeline edit goes through here, so captions always follow the footage.
function setClips(next, time = player.time, more = {}) { // more: { texts, sounds, overlays } that come along with the new clips
  if (captionsFrom === 'video') {
    captions = remap(clips, next, captions);
    if (rig.second) rig = { ...rig, second: { ...rig.second, lines: remapTexts(clips, next, rig.second.lines) } };
  }
  texts = withFootage(clips, next, texts, more.made);
  sounds = remapTexts(clips, next, sounds);
  overlays = withFootage(clips, next, overlays, more.made).map(clampOverlay);
  if (more.texts) texts = [...texts, ...more.texts];
  if (more.sounds) sounds = [...sounds, ...more.sounds].sort((a, b) => a.start - b.start);
  if (more.overlays) overlays = [...overlays, ...more.overlays];
  if (rig.marks?.length) rig = { ...rig, marks: remapTexts(clips, next, rig.marks) };
  clips = next;
  player.setClips(clips, time);
  commit();
}
const here = () => locate(clips, player.time);
const replaceClip = (index, ...now) => [...clips.slice(0, index), ...now, ...clips.slice(index + 1)];
function change(values, time) {
  const { index } = here();
  setClips(replaceClip(index, { ...clips[index], ...values }), time ?? startOf(clips, index) + 0.001);
}

$('split').addEventListener('click', () => {
  player.pause();
  const next = splitAt(clips, player.time, newId());
  if (next === clips) return status('Ilipat muna ang posisyon sa loob ng clip bago hatiin.', true);
  setClips(next, player.time + 0.001);
  status('Nahati ang clip.');
});
for (const [id, side] of [['cutBefore', 0], ['cutAfter', 1]]) {
  $(id).addEventListener('click', () => {
    player.pause();
    const { index, start } = here();
    const next = splitAt(clips, player.time, newId());
    if (next === clips) return status('Ilipat muna ang posisyon sa loob ng clip.', true);
    next.splice(index + side, 1);
    setClips(next, side ? player.time - 0.03 : start + 0.001);
  });
}
for (const [id, step] of [['moveLeft', -1], ['moveRight', 1]]) {
  $(id).addEventListener('click', () => {
    player.pause();
    const { index } = here();
    const next = [...clips];
    const [moved] = next.splice(index, 1);
    next.splice(index + step, 0, moved);
    setClips(next, startOf(next, index + step) + 0.001);
  });
}
$('duplicate').addEventListener('click', () => {
  player.pause();
  const { index, end } = here();
  setClips(replaceClip(index, clips[index], { ...clips[index], id: newId() }), end + 0.001);
});
$('removeClip').addEventListener('click', () => {
  player.pause();
  if (clips.length === 1) return status('Kailangan ng kahit isang clip sa timeline.', true);
  const { index, start } = here();
  setClips(replaceClip(index), start + 0.001);
});
$('clipSpeed').addEventListener('change', () => change({ speed: Number($('clipSpeed').value) }));
$('ramp').append(...RAMP_NAMES.map(([value, name]) => new Option(name, value)));
$('ramp').addEventListener('change', () => {
  const name = $('ramp').value;
  $('ramp').value = '';
  if (!name) return;
  player.pause();
  const { index, start } = here();
  const clip = clips[index];
  if (clip.out - clip.in < 1) return status('Masyadong maikli ang clip para sa speed ramp. Kailangan ng 1 segundo o higit pa.', true);
  setClips(replaceClip(index, ...rampClip(clip, name, newId)), start + 0.001);
  status('Nalagyan ng speed ramp. Nahati ang clip; puwedeng baguhin ang bilis ng bawat bahagi.');
});

// The picture on screen at the current moment, held still for two seconds.
$('freeze').addEventListener('click', () => {
  player.pause();
  working(async () => {
    await player.ready();
    const { index, source } = here();
    const clip = clips[index];
    const frame = player.frame();
    if (!frame || clip.kind === 'image') throw new Error('Ilipat muna ang posisyon sa isang video.');
    const picture = Object.assign(document.createElement('canvas'), { width: frame.w, height: frame.h });
    picture.getContext('2d').drawImage(frame.el, 0, 0);
    const blob = await new Promise((resolve) => { picture.toBlob(resolve, 'image/jpeg', 0.95); });
    const src = newId();
    sources.set(src, await loadSource(blob, 'Freeze', 'image'));
    await keep(`src:${src}`, blob);
    const time = player.time;
    const still = { ...clip, ...poseAt(clip, source), id: newId(), src, kind: 'image', in: 0, out: 2, speed: 1, still: true, transition: 'none' };
    delete still.keys;
    const held = steadyAt(clip, source, frame.w, frame.h);
    if (held) still.held = held;
    delete still.steady;
    const next = freezeAt(clips, time, still, newId());
    setClips(next, startOf(next, next.indexOf(still)) + 0.001, { made: { [still.id]: { at: time, rate: 0 } } });
    status('Na-freeze ang larawan nang 2 segundo.');
  });
});

// A copy of a clip that plays backwards, with a file of its own.
async function backwardClip(clip, sound, say) {
  const file = await reverseVideo(sources.get(clip.src).file, clip.in, clip.out, { sound, onProgress: (p) => say(Math.round(p * 100)) });
  const source = await loadSource(file, `Pabaliktad: ${sources.get(clip.src).name}`, 'video');
  const src = newId();
  sources.set(src, source);
  await keep(`src:${src}`, file);
  const keys = clip.keys?.map((k) => ({ ...k, t: clip.out - k.t })).reverse();
  const steady = clip.steady && backwards(clip.steady, clip.out);
  return { ...clip, ...(steady && { steady }), id: newId(), src, in: 0, out: Math.min(source.duration, clip.out - clip.in), ...(keys && { keys }) };
}
// RVS. way: 'one' the clip under the line, 'all' the whole video from its end, 'boomerang' the clip and then back. Returns what was done.
async function goBackwards(way, sound) {
  player.pause();
  const { index, start } = here();
  const wanted = way === 'all' ? clips : [clips[index]];
  if (wanted.some((c) => c.kind !== 'image' && c.out - c.in > 60)) throw new Error('Hanggang 60 segundo lang bawat clip ang kayang baliktarin. Hatiin muna ang mahabang clip.');
  if (way !== 'all' && wanted[0].kind === 'image') throw new Error('Larawan ang clip na ito, kaya walang babaliktarin. Ilipat ang linya sa isang video.');
  const made = [];
  for (const [i, clip] of wanted.entries()) made.push(clip.kind === 'image' ? clip : await backwardClip(clip, sound, (p) => status(`RVS: binabaliktad${wanted.length > 1 ? ` ang clip ${i + 1} sa ${wanted.length}` : ''}… ${p}%`)));
  if (way === 'all') { setClips(made.reverse(), 0); return 'Pabaliktad na ang buong video.'; }
  if (way === 'boomerang') { setClips([...clips.slice(0, index + 1), { ...made[0], transition: 'none' }, ...clips.slice(index + 1)], start + 0.001); return 'Boomerang na ang clip: aabante, tapos babalik.'; }
  setClips(replaceClip(index, made[0]), start + 0.001, { made: { [made[0].id]: { at: start + lengthOf(clips[index]), rate: -clips[index].speed } } });
  return 'Pabaliktad na ang clip.';
}
$('reverse').addEventListener('click', () => working(async () => { status(await goBackwards('one', false)); }));
$('barRvs').addEventListener('click', () => { if (!busy && clips.length) openRvs((way, sound) => working(async () => { status(await goBackwards(way, sound)); })); });
$('clipFit').addEventListener('change', () => change({ fit: $('clipFit').value }, player.time));
for (const id of ['fadeIn', 'fadeOut']) {
  $(id).addEventListener('input', () => {
    preview((clip) => ({ ...clip, [id]: Number($(id).value) }));
    $(`${id}Text`).textContent = `${$(id).value}s`;
  });
  $(id).addEventListener('change', commit);
}

/* colours of one clip */
for (const [id, key] of COLOURS) {
  $(id).addEventListener('input', () => preview((clip) => ({ ...clip, [key]: Number($(id).value) })));
  $(id).addEventListener('change', commit);
}
$('look').addEventListener('change', () => change({ look: $('look').value }, player.time));
$('colourReset').addEventListener('click', () => change({ look: 'none', ...Object.fromEntries(COLOURS.map(([, key, normal]) => [key, normal])) }, player.time));
$('colourAll').addEventListener('click', () => {
  const { look, ...from } = clips[here().index];
  const colours = { look: look || 'none', ...Object.fromEntries(COLOURS.map(([, key, normal]) => [key, from[key] ?? normal])) };
  setClips(clips.map((c) => ({ ...c, ...colours })), player.time);
  status('Pare-pareho na ang kulay ng lahat ng clip.');
});
const POSE_SLIDERS = [['clipZoom', 'zoom', 100], ['clipX', 'x', 1], ['clipY', 'y', 1], ['clipAngle', 'angle', 1], ['clipOpacity', 'opacity', 100]];

// Changes a clip while a slider is dragged; the final value goes into the undo history on 'change'.
function preview(update) {
  if (player.playing) player.pause();
  const { index, source } = here();
  clips = replaceClip(index, update(clips[index], source));
  player.clips = clips;
  shownClip = clips[index];
}
for (const [id, key, unit] of POSE_SLIDERS) {
  $(id).addEventListener('input', () => {
    const value = Number($(id).value) / unit;
    preview((clip, source) => (clip.keys?.length ? withKey(clip, source, { ...poseAt(clip, source), [key]: value }) : { ...clip, [key]: value }));
  });
  $(id).addEventListener('change', commit);
}

$('straighten').addEventListener('click', () => {
  const clip = clips[here().index];
  change({ angle: 0, ...(clip.keys?.length && { keys: clip.keys.map((k) => ({ ...k, angle: 0 })) }) }, player.time);
  status('Naituwid na ang video.');
});

/* keyframes */
$('addKey').addEventListener('click', () => {
  preview((clip, source) => withKey(clip, source, poseAt(clip, source)));
  commit();
  status('May keyframe na rito. Lumipat sa ibang oras at galawin ang zoom o puwesto para sa susunod.');
});
for (const [id, step] of [['prevKey', -1], ['nextKey', 1]]) {
  $(id).addEventListener('click', () => {
    player.pause();
    const { index, source, start } = here();
    const clip = clips[index];
    const inside = (clip.keys || []).filter((k) => k.t >= clip.in && k.t <= clip.out);
    const key = step < 0 ? inside.findLast((k) => k.t < source - 0.03) : inside.find((k) => k.t > source + 0.03);
    if (!key) return status('Wala nang keyframe sa direksiyong iyon.');
    player.seek(Math.min(start + (key.t - clip.in) / clip.speed, start + lengthOf(clip) - 0.01));
  });
}
$('removeKey').addEventListener('click', () => {
  const { index, source } = here();
  const keys = (clips[index].keys || []).filter((k) => Math.abs(k.t - source) > 0.1);
  if (keys.length === (clips[index].keys || []).length) return status('Walang keyframe sa posisyong ito.', true);
  change({ keys }, player.time);
});
$('clearKeys').addEventListener('click', () => change({ keys: [] }, player.time));

const MOVES = {
  zoomIn: () => [[0, {}], [1, { zoom: 1.35 }]],
  zoomOut: () => [[0, { zoom: 1.35 }], [1, {}]],
  panLeft: () => [[0, { zoom: 1.3, x: 100 }], [1, { zoom: 1.3, x: -100 }]],
  panRight: () => [[0, { zoom: 1.3, x: -100 }], [1, { zoom: 1.3, x: 100 }]],
  popIn: (seconds) => [[0, { zoom: 0.3, opacity: 0 }], [Math.min(0.9, 0.35 / seconds), {}]],
  spinIn: (seconds) => [[0, { zoom: 0.3, angle: -180, opacity: 0 }], [Math.min(0.9, 0.5 / seconds), {}]],
  fadeInOut: (seconds) => [[0, { opacity: 0 }], [Math.min(0.4, 0.5 / seconds), {}], [Math.max(0.6, 1 - 0.5 / seconds), {}], [1, { opacity: 0 }]],
  pulse: (seconds) => {
    const count = Math.max(3, Math.round(seconds) * 2 + 1);
    return Array.from({ length: count }, (_, i) => [i / (count - 1), { zoom: i % 2 ? 1.15 : 1 }]);
  },
  shake: (seconds) => [[0, {}], [Math.min(0.4, 0.18 / seconds), { zoom: 1.16 }], [1, { zoom: 1.2 }]], // the picture never shakes: plans that ask for it get a firm step nearer
  ...Object.fromEntries(Object.entries(MOVES_MORE).map(([id, [, points]]) => [id, points])),
};
$('move').append(...Object.entries(MOVES_MORE).map(([id, [name]]) => new Option(name, id)));
// Whether a clip has moves of its own; only following a person does not count.
const moves = (clip) => Boolean(clip.keys?.some((k) => k.zoom !== 1 || k.angle || k.opacity !== 1));
function moveKeys(clip, move) {
  const still = { zoom: 1, x: 0, y: 0, angle: 0, opacity: 1 };
  return move(lengthOf(clip)).map(([p, pose]) => ({ t: clip.in + p * (clip.out - clip.in), ...still, ...pose }));
}
$('move').addEventListener('change', () => {
  const move = MOVES[$('move').value];
  $('move').value = '';
  if (!move) return;
  const { index, start } = here();
  const clip = clips[index];
  change({ keys: moveKeys(clip, move) }, start + 0.001);
  watch(start, Math.min(3, lengthOf(clip)));
});

// Plays a short part so a new effect can be seen right away.
async function watch(from, seconds) {
  try {
    await setupAudio();
    player.seek(from);
    await player.play();
    const stop = Math.min(player.duration, from + seconds);
    const timer = setInterval(() => {
      if (player.playing && player.time < stop) return;
      clearInterval(timer);
      player.pause();
    }, 50);
  } catch (error) { console.warn(error); }
}
function watchTransition(index) {
  if (index < 1 || index >= clips.length) return;
  const cut = startOf(clips, index);
  watch(Math.max(0, cut - 0.7), 1 + Number($('transitionSeconds').value));
}
$('transition').addEventListener('change', () => watchTransition(Math.max(1, here().index)));
$('clipTransition').addEventListener('change', () => {
  const { index } = here();
  change({ transition: $('clipTransition').value || undefined }, player.time);
  watchTransition(index);
});

/* mask and background */
$('mask').addEventListener('change', () => change({ mask: $('mask').value }, player.time));
for (const id of ['maskSize', 'maskSoft', 'keyRange', 'keyColor', 'fillColor']) {
  $(id).addEventListener('input', () => preview((clip) => ({ ...clip, [id]: $(id).type === 'color' ? $(id).value : Number($(id).value) })));
  $(id).addEventListener('change', commit);
}
$('cut').addEventListener('change', async () => {
  const cut = $('cut').value;
  if (cut !== 'person') return change({ cut }, player.time);
  await working(async () => {
    status('Kinukuha ang AI para sa background (mga 10 MB, sa unang gamit lang)…');
    try {
      await loadPerson();
    } catch (error) {
      console.warn(error);
      shownClip = null; // puts the old choice back
      throw new Error('Hindi makuha ang AI para sa background. I-check ang internet at subukan ulit.');
    }
    change({ cut }, player.time);
    status('Tinanggal ang background. Pumili ng ipapalit sa ibaba.');
  });
});
$('fx').addEventListener('change', () => change({ fx: $('fx').value }, player.time));
$('rimOn').addEventListener('change', () => change({ rim: $('rimOn').checked ? $('rim').value : '' }, player.time));
$('rim').addEventListener('input', () => preview((clip) => ({ ...clip, rim: $('rim').value })));
$('rim').addEventListener('change', commit);
$('clones').addEventListener('change', () => change({ clones: $('clones').checked ? 2 : 0 }, player.time));
$('fill').addEventListener('change', () => {
  if ($('fill').value === 'image' && !backdrop) $('backdropFile').click();
  change({ fill: $('fill').value }, player.time);
});
async function setBackdrop(blob, name) {
  backdrop = { image: await pictureOf(blob), name };
}
$('uploadBackdrop').addEventListener('click', () => $('backdropFile').click());
$('backdropFile').addEventListener('change', () => {
  const picked = $('backdropFile').files[0];
  $('backdropFile').value = '';
  if (!picked) return;
  working(async () => {
    try {
      await setBackdrop(picked, picked.name);
    } catch {
      throw new Error('Hindi mabasa ang larawang ito. Subukan ang PNG o JPG.');
    }
    await keep('backdrop', picked);
    change({ fill: 'image' }, player.time);
    status('Naidagdag ang background.');
  });
});

/* cut to the beat */
async function beatNow() { // on the timeline, wherever the music starts
  const beat = music && await window.studio.beatOfFile();
  if (!beat) return null;
  const { period, on } = beatOnTime(beat, songOf(rig.song, music.buffer.duration, player.duration));
  return { ...beat, period, first: on };
}
$('beatCut').addEventListener('click', () => working(async () => {
  if (!music) throw new Error('Magdagdag muna ng musika sa Tunog tab.');
  if (clips.length < 2) throw new Error('Kailangan ng dalawa o higit pang clip.');
  status('Hinahanap ang beat…');
  const beat = await beatNow();
  if (!beat) throw new Error('Walang malinaw na beat sa musikang ito.');
  setClips(onBeat(clips, beat, Number($('beats').value)), 0);
  status(`Nakasabay na sa beat (${Math.round(60 / beat.period)} BPM). Puwede itong i-undo.`);
}));

$('rotate').addEventListener('click', () => change({ rotate: ((clips[here().index].rotate || 0) + 90) % 360 }, player.time));
$('flip').addEventListener('click', () => change({ flip: !clips[here().index].flip }, player.time));
$('resetLook').addEventListener('click', () => change({ zoom: 1, x: 0, y: 0, angle: 0, opacity: 1, rotate: 0, flip: false, keys: [] }, player.time));
$('clipVolume').addEventListener('input', () => { $('clipVolumeText').textContent = `${$('clipVolume').value}%`; });
$('clipVolume').addEventListener('change', () => change({ volume: Number($('clipVolume').value) / 100 }, player.time));
$('clipSeconds').addEventListener('change', () => change({ out: Math.min(60, Math.max(0.3, Number($('clipSeconds').value) || 3)) }));
for (const id of ['clipIn', 'clipOut']) {
  $(id).addEventListener('change', () => {
    const from = Math.max(0, Number($('clipIn').value) || 0);
    const to = Math.min(sources.get(shownClip.src).duration, Number($('clipOut').value) || 0);
    if (to - from < 0.1) {
      shownClip = null; // puts the old values back
      return status('Dapat mas malaki ang katapusan kaysa simula.', true);
    }
    change({ in: from, out: to });
  });
}

async function cutSilence() {
  status('Hinahanap ang mga patlang…');
  const before = totalOf(clips);
  const next = [];
  for (const clip of clips) {
    const mono = clip.kind === 'video' && await monoOf(clip.src);
    const ranges = mono && soundRanges(mono.subarray(Math.round(clip.in * 16000), Math.round(clip.out * 16000)), 16000);
    if (!ranges) { next.push(clip); continue; }
    next.push(...keepFades(clip, ranges.map(([a, b], i) => ({ ...clip, id: i ? newId() : clip.id, transition: i ? undefined : clip.transition, in: clip.in + a, out: Math.min(clip.out, clip.in + b) }))));
  }
  const saved = before - totalOf(next);
  passed = { ...passed, cut: 'done' };
  if (saved < 0.3) {
    commit();
    return status('Walang nakitang patlang na puwedeng tanggalin.');
  }
  setClips(next, 0);
  status(`Natanggal ang ${saved.toFixed(1)} segundong patlang. Puwede itong i-undo.`);
}
$('autoCut').addEventListener('click', () => working(cutSilence));

/* ---------- following the person ---------- */

async function followPerson(most = 600) { // most: how many pictures are looked at
  const cropped = clips.some((c) => { const s = sources.get(c.src); const turned = (c.rotate || 0) % 180 !== 0; return Math.abs((turned ? s.h / s.w : s.w / s.h) - canvas.width / canvas.height) > 0.02 && c.fit !== 'blur'; });
  if (!cropped) return status('Walang napuputol sa gilid ng video, kaya hindi kailangang sundan ang tao.');
  status('Binubuksan ang AI na humahanap ng tao…');
  await loadPerson().catch(() => { throw new Error('Hindi mabuksan ang AI na humahanap ng tao. I-check ang internet at subukan ulit.'); });
  const step = Math.max(0.5, player.duration / most);
  const seen = new Map(); // source file -> where the person was
  let found = 0;
  await withPictures(async (mediaAt) => {
    for (const [i, clip] of clips.entries()) {
      const from = startOf(clips, i);
      const length = lengthOf(clip);
      const samples = [];
      for (let t = Math.min(0.05, length / 2); t < length; t += clip.kind === 'image' ? Infinity : step) {
        status(`Hinahanap ang tao… ${Math.round(((from + t) / player.duration) * 100)}%`);
        const m = await mediaAt(from + t);
        const spot = findPerson(m.el, clip.rotate || 0);
        const source = clip.in + t * clip.speed;
        if (!spot) { samples.push({ t: source, x: null, y: null }); continue; }
        found++;
        const [w, h] = (clip.rotate || 0) % 180 !== 0 ? [m.h, m.w] : [m.w, m.h];
        const scale = Math.max(canvas.width / w, canvas.height / h) * poseAt(clip, source).zoom;
        const wide = w * scale - canvas.width > h * scale - canvas.height;
        const now = poseAt(clip, source);
        samples.push({ t: source, x: wide ? shiftFor(clip.flip ? 1 - spot.x : spot.x, w * scale, canvas.width) : now.x, y: wide ? now.y : shiftFor(spot.y + 0.12, h * scale, canvas.height) });
      }
      if (clip.fit !== 'blur') seen.set(clip.src, [...(seen.get(clip.src) || []), ...samples]);
    }
  });
  if (!found) return status('Walang nakitang tao sa video, kaya walang binago.');
  // The clips may have been cut in the meantime by the bots of the live editor.
  setClips(clips.map((c) => (c.fit === 'blur' ? c : followClip(c, (seen.get(c.src) || []).filter((s) => s.t >= c.in - 0.01 && s.t <= c.out + 0.01).sort((a, b) => a.t - b.t)))));
  return status('Nasa gitna na ang tao. Mababawi ito sa I-undo.');
}
$('followPerson').addEventListener('click', () => working(() => followPerson()));

/* ---------- cleaning the sound of clips ---------- */

// change(buffer, src) returns the new sound of a source, or null. Returns how many files changed.
async function changeSound(change, say, only = null, base = (src) => src) {
  const used = [...new Set(clips.filter((c) => c.kind === 'video' && (!only || only === c.src)).map((c) => c.src))];
  const swapped = new Map();
  for (const [i, src] of used.entries()) {
    status(used.length > 1 ? `${say} (${i + 1} sa ${used.length})` : say);
    const old = sources.get(base(src));
    const file = await resound(old.file, (buffer) => change(buffer, src));
    if (!file) continue;
    const id = newId();
    sources.set(id, await loadSource(file, old.name, 'video'));
    await keep(`src:${id}`, file);
    swapped.set(src, id);
  }
  if (swapped.size) {
    clips = clips.map((c) => (swapped.has(c.src) ? { ...c, src: swapped.get(c.src) } : c));
    player.setClips(clips, player.time);
  }
  return swapped.size;
}
async function cleanSound() {
  const count = await changeSound(async (buffer) => {
    const clean = await changeVoice(buffer, 'clean');
    clean.copyToChannel(evenLoudness(clean.getChannelData(0)), 0);
    return clean;
  }, 'Nililinis ang boses…');
  commit();
  status(count ? 'Malinis na ang boses. Mababawi ito sa I-undo.' : 'Walang tunog na lilinisin sa mga clip.');
}
$('cleanSound').addEventListener('click', () => working(cleanSound));

// Another voice for the clips themselves. A new effect starts from the first sound, so effects do not pile up.
const spoken = new Map(); // changed source -> { src: the first one, effect }
const voiceOf = (src) => spoken.get(src)?.effect || '';
async function clipVoice(effect, only = null) {
  const back = new Map(only ? [[only, spoken.get(only)?.src]] : [...spoken].map(([src, was]) => [src, was.src]));
  if (!effect) {
    clips = clips.map((c) => (back.get(c.src) ? { ...c, src: back.get(c.src) } : c));
    player.setClips(clips, player.time);
    commit();
    return back.size;
  }
  const before = clips;
  const count = await changeSound((buffer) => changeVoice(buffer, effect), 'Binabago ang boses…', only, (src) => spoken.get(src)?.src || src);
  clips.forEach((c, i) => { if (c.src !== before[i].src) spoken.set(c.src, { src: spoken.get(before[i].src)?.src || before[i].src, effect }); });
  commit();
  return count;
}

// Covers the bad words of the second language too. Returns how many.
function starSecond(more) {
  const { second } = rig;
  if (!second) return 0;
  const lines = second.lines.map((l) => l.text.split(' '));
  const bad = swearWords(lines.flat(), more);
  let i = -1;
  if (bad.size) rig = { ...rig, second: { ...second, lines: second.lines.map((l, n) => ({ ...l, text: lines[n].map((w) => { i++; return bad.has(i) ? starred(w) : w; }).join(' ') })) } };
  return bad.size;
}
async function bleep() {
  if (!captions.length) throw new Error('Gumawa muna ng captions para malaman kung nasaan ang mga salita.');
  const words = captions.flat();
  const more = $('moreWords').value.split(',').flatMap((p) => p.trim().split(/\s+/));
  const bad = swearWords(words.map((w) => w.word), more);
  if (!bad.size) {
    const under = starSecond(more);
    if (!under) return status('Walang nakitang salitang dapat takpan.');
    commit();
    return status(`${under} salita ang tinakpan sa pangalawang wika.`);
  }
  if (captionsFrom === 'video') {
    const ranges = new Map(); // source -> [[start, end]] in its own seconds
    for (const i of bad) {
      const { start, end } = words[i];
      const { index, start: from } = locate(clips, (start + end) / 2);
      const clip = clips[index];
      const at = (t) => Math.min(clip.out, Math.max(clip.in, clip.in + (t - from) * clip.speed));
      ranges.set(clip.src, [...(ranges.get(clip.src) || []), [at(start - 0.04), at(end + 0.04)]]);
    }
    await changeSound((buffer, src) => {
      if (!ranges.has(src)) return null;
      beepOver(Array.from({ length: buffer.numberOfChannels }, (_, c) => buffer.getChannelData(c)), ranges.get(src), buffer.sampleRate);
      return buffer;
    }, 'Tinatakpan ang mga salita…');
  }
  let i = -1;
  captions = captions.map((line) => line.map((w) => { i++; return bad.has(i) ? { ...w, word: starred(w.word) } : w; }));
  starSecond(more);
  commit();
  return status(`${bad.size} salita ang tinakpan${captionsFrom === 'video' ? '. Pakinggan muna bago i-post.' : ' sa captions. Hindi nababago ang tunog ng voiceover.'}`);
}
$('bleep').addEventListener('click', () => working(bleep));

/* ---------- history ---------- */

// Remembers the previous version for undo, then redraws and saves.
// Covers stay on what they hide when a clip is zoomed or moved, or the video gets another shape.
function settle() {
  if (![...texts, ...overlays].some(sticks)) return;
  resizeCanvas();
  const before = snapshot ? JSON.parse(snapshot).clips : clips;
  const sizeOf = (src) => sources.get(src);
  [texts, overlays] = [texts, overlays].map((parts) => carryAll(before, clips, parts, sizeOf, canvas.width / canvas.height));
}
// A step of undo is the timeline, the settings that are seen or heard, and the voice and the music.
const LOOKS = () => [...new Set([...TEMPLATE_FIELDS, ...LEVELS, 'size', 'position', 'max', 'aspect', 'handle', 'duck', 'introText', 'introSeconds', 'outroText', 'outroSeconds', 'logoCorner', 'logoSize', 'logoOpacity'])];
const stepNow = () => ({
  state: JSON.stringify({ clips, captions, captionsFrom, texts, sounds, overlays, passed, rig }),
  looks: JSON.stringify({ style, fields: LOOKS().map((id) => [id, String(valueOf($(id)))]) }),
  voice: voice && { ...voice }, music,
});
const sameVoice = (a, b) => a === b || Boolean(a && b && a.buffer === b.buffer && a.start === b.start);
const sameStep = (a, b) => a.state === b.state && a.looks === b.looks && a.music === b.music && sameVoice(a.voice, b.voice);
let stepTimer = 0;
function commit() {
  clearTimeout(stepTimer);
  stepTimer = 0;
  settle();
  const next = stepNow();
  if (!latest || !sameStep(next, latest)) {
    if (latest) history.push(latest);
    if (history.length > 50) history.shift();
    latest = next;
    snapshot = next.state;
    future = [];
    forgetSounds();
  }
  refresh();
}
// Changes of the settings and the sound become one step together, a moment after the last one.
function commitSoon() {
  clearTimeout(stepTimer);
  scheduleSave();
  if (clips.length) stepTimer = setTimeout(commit, 250);
}
// Songs take a lot of memory: only the last ones are kept for undo. In older steps the sound stays as it is.
function forgetSounds() {
  const known = new Set();
  for (const step of [...history].reverse()) {
    for (const part of ['voice', 'music']) {
      const { buffer } = step[part] || {};
      if (!buffer) continue;
      if (known.size < 6 || known.has(buffer)) known.add(buffer); else step[part] = undefined;
    }
  }
}
function showHistory() {
  $('undo').disabled = busy || !history.length;
  $('redo').disabled = busy || !future.length;
}
function refresh() {
  showHistory();
  $('seek').max = player.duration;
  resizeCanvas();
  if (calm) lists ??= setTimeout(renderLists, 1500); else renderLists();
  scheduleSave();
}
let lists = null;
function renderLists() {
  clearTimeout(lists);
  lists = null;
  renderStrip();
  renderList();
  renderTexts();
  renderSounds();
  renderOverlays();
}
function travel(from, to) {
  if (stepTimer) commit();
  if (!from.length || busy) return;
  player.pause();
  to.push(latest);
  const old = latest;
  latest = from.pop();
  snapshot = latest.state;
  if (latest.looks !== old.looks) wearLooks(latest.looks);
  if (latest.music === undefined) latest.music = music; else if (latest.music !== music) showMusic(latest.music);
  if (latest.voice === undefined) latest.voice = voice && { ...voice }; else if (!sameVoice(latest.voice, voice)) showVoice(latest.voice);
  ({ clips, captions, captionsFrom, texts, sounds, overlays = [], passed = {}, rig = {} } = JSON.parse(snapshot));
  player.setClips(clips);
  applyLevels();
  refresh();
}
function wearLooks(text) {
  const { style: look, fields } = JSON.parse(text);
  chooseStyle(look, true);
  for (const [id, value] of fields) if (LEVELS.includes(id)) setLevel(id, Number(value)); else setValue($(id), $(id).type === 'checkbox' ? value === 'true' : value);
  loadFont($('font').value);
  saveSettings();
}
$('undo').addEventListener('click', () => travel(history, future));
$('redo').addEventListener('click', () => travel(future, history));

/* ---------- saved project ---------- */

const FIELDS = ['introText', 'introSeconds', 'outroText', 'outroSeconds', 'script', 'logoCorner', 'logoSize', 'logoOpacity'];
const LEVELS = ['volume', 'voiceVolume', 'musicVolume', 'sfxVolume'];

let versions = []; // [{ id, name, at, thumb, state, settings }] kept with the project
function scheduleSave() {
  if (clips.length) deskSaving();
  wake();
  if (!window.studio?.live) renderLanes();
  renderGets?.();
  window.studio?.changed?.();
  clearTimeout(saveTimer);
  saveTimer = setTimeout(saveNow, calm ? 1500 : 400);
}
function stillOf() { // the picture that is shown now, for the page of projects
  if (!canvas.width || canvas.exporting) return '';
  const small = Object.assign(document.createElement('canvas'), { height: 260, width: Math.round((260 * canvas.width) / canvas.height) });
  small.getContext('2d').drawImage(canvas, 0, 0, small.width, small.height);
  try { return small.toDataURL('image/jpeg', 0.7); } catch { return ''; }
}
async function saveNow() {
  clearTimeout(saveTimer);
  if (!clips.length) return;
  await keep('project', {
    ...JSON.parse(snapshot),
    name: projectName,
    versions,
    sources: [...sources].map(([id, { name, kind }]) => ({ id, name, kind })),
    fields: Object.fromEntries([...FIELDS, ...LEVELS].map((id) => [id, $(id).value])),
    voice: voice && { start: voice.start, name: voice.name, effect: voice.effect },
    music: music && { name: music.name, made: music.made },
    logo: logo && { name: logo.name },
    backdrop: backdrop && { name: backdrop.name },
    font: ownFont && { name: ownFont, used: $('font').value === OWN_FONT },
    thumb: stillOf() || sources.get(clips[0].src)?.thumb || '',
  });
}
async function keep(key, value) {
  try {
    await store.write(key, value);
    if (key === 'project') deskSaved();
  } catch (error) {
    console.warn(error);
    deskSaved(true);
    if (!saveFailed) status('Hindi ma-save ang project sa browser na ito. I-export muna bago isara ang page.', true);
    saveFailed = true;
  }
}
for (const id of FIELDS) $(id).addEventListener('change', scheduleSave);
for (const id of LEVELS) $(id).addEventListener('change', scheduleSave);
for (const id of LOOKS()) $(id).addEventListener('change', commitSoon);

let lastProject = store.read('project').catch(() => null);
lastProject.then((p) => { $('resume').hidden = !p?.clips?.length; });

$('resume').addEventListener('click', () => working(async () => {
  const project = await lastProject;
  status('Binubuksan ang huling project…');
  try {
    for (const { id, name, kind } of project.sources) {
      const blob = await store.read(`src:${id}`);
      const used = (p) => [...p.clips, ...(p.overlays || [])].some((c) => c.src === id);
      if (used(project) || project.versions?.some((v) => used(v.state))) sources.set(id, await loadSource(blob, name, kind));
    }
    await setupAudio();
    if (project.voice) {
      const blob = await store.read('voice');
      setVoice(await decode(blob), project.voice.start, project.voice.name, blob);
      if (project.voice.effect) await setVoiceEffect(project.voice.effect);
    }
    if (project.backdrop) await setBackdrop(await store.read('backdrop'), project.backdrop.name);
    if (project.font) await setOwnFont(await store.read('font'), project.font.name, project.font.used);
    for (const { key } of project.sounds || []) {
      if (key.startsWith('own:') && !soundBuffers.has(key)) soundBuffers.set(key, await decode(await store.read(key)));
    }
    if (project.logo) await setLogo(await store.read('logo'), project.logo.name);
    if (project.music?.made) await makeMusic(project.music.made);
    else if (project.music) { const blob = await store.read('music'); setMusic(await decode(blob), project.music.name, blob); }
  } catch (error) {
    console.warn(error);
    if ([...project.clips, ...(project.overlays || [])].some((c) => !sources.has(c.src))) {
      sources.clear();
      throw new Error('Hindi na mabuksan ang huling project. Magsimula ng bago.');
    }
  }
  for (const id of FIELDS) if (id in project.fields) $(id).value = project.fields[id];
  for (const id of LEVELS) setLevel(id, Number(project.fields[id] ?? $(id).value));
  ({ clips, captions, captionsFrom, texts, sounds = [], overlays = [], passed = {}, rig = {}, versions = [] } = project);
  nameProject(project.name || '');
  applyLevels();
  history = [];
  latest = null;
  snapshot = '';
  showEditor();
  player.setClips(clips, 0);
  commit();
  status('Naibalik ang huling project mo.');
}));

function nameProject(name) { projectName = String(name).slice(0, 60); $('projectName').value = projectName; }
$('projectName').addEventListener('change', () => { projectName = $('projectName').value.trim(); scheduleSave(); });
$('fresh').addEventListener('click', async () => { player.pause(); await saveNow(); openNew('editor'); });
$('startNew').addEventListener('click', () => openNew('editor'));
// A project that was made in the window for new ones; the one that is here goes to the library first.
async function openMade() {
  window.history.replaceState(null, '', location.pathname);
  const made = await takeNew();
  await lastProject;
  if (!made || clips.length) return;
  forgetTemplate();
  await addFiles(made.files);
  if (!clips.length) return; // the reason is on the page
  await working(async () => { await setupAudio(); await dressNew(window.studio, made); player.seek(made.slides ? 1.2 : 0); history = []; showHistory(); status('Handa na ang bagong project mo.'); });
}

/* ---------- sound ---------- */

const LANE_OF = { volume: 'clips', voiceVolume: 'voice', musicVolume: 'music', sfxVolume: 'sounds' };
const level = (id) => (isOff(LANE_OF[id]) ? 0 : Number($(id).value) / 100);
const applyLevels = () => { if (audio) for (const id of LEVELS) audio[id].gain.value = level(id); };

function setupAudio() {
  if (!audio) {
    const context = new AudioContext();
    const limiter = context.createDynamicsCompressor();
    limiter.threshold.value = -3;
    limiter.ratio.value = 20;
    limiter.attack.value = 0.002;
    const speakers = context.createGain();
    limiter.connect(speakers).connect(context.destination);
    const channel = () => { const g = context.createGain(); g.connect(limiter); return g; };
    audio = { context, limiter, speakers, volume: channel(), voiceVolume: channel(), musicVolume: channel(), sfxVolume: channel() };
    player.connect(context, audio.volume);
  }
  for (const id of LEVELS) audio[id].gain.value = level(id);
  // Without a tap first, some browsers never settle this promise.
  return Promise.race([audio.context.resume(), new Promise((r) => { setTimeout(r, 1000); })]);
}

function setLevel(id, percent) {
  $(id).value = percent;
  $(`${id}Text`).textContent = `${percent}%`;
  if (audio) audio[id].gain.value = level(id);
}
for (const id of LEVELS) $(id).addEventListener('input', () => setLevel(id, Number($(id).value)));

const decode = async (blob) => audio.context.decodeAudioData(await blob.arrayBuffer());

function stopTracks() {
  for (const node of nodes) { node.stop(); node.disconnect(); }
  nodes = [];
  trackSync = null;
}

// When someone talks: the captions, plus the sound of the voiceover.
function talking() {
  if (!$('duck').checked) return [];
  const ranges = isOff(captionsFrom === 'voice' ? 'voice' : 'clips') ? [] : captions.flat().map((w) => [w.start, w.end]);
  if (voice && !isOff('voice')) {
    const { buffer, start } = voice;
    voice.speech ??= soundRanges(buffer.getChannelData(0), buffer.sampleRate) || [[0, buffer.duration]];
    ranges.push(...voice.speech.map(([a, b]) => [a + start, b + start]));
  }
  return talkRanges(ranges);
}

// Audio nodes cannot be paused, so start new ones at the right offset on every play or seek.
function startTracks() {
  stopTracks();
  if (!audio || !player.playing) return;
  const { context } = audio;
  const now = context.currentTime;
  trackSync = { context: now, time: player.time };
  const play = (buffer, output) => {
    const node = context.createBufferSource();
    node.buffer = buffer;
    node.connect(output);
    nodes.push(node);
    return node;
  };
  if (voice) {
    const offset = player.time - voice.start;
    if (offset < voice.buffer.duration) play(voice.buffer, audio.voiceVolume).start(now + Math.max(0, -offset), Math.max(0, offset));
  }
  for (const { buffer, start, volume } of mixedSounds()) {
    const offset = player.time - start;
    if (offset >= buffer.duration) continue;
    const gain = context.createGain();
    gain.gain.value = volume;
    gain.connect(audio.sfxVolume);
    play(buffer, gain).start(now + Math.max(0, -offset), Math.max(0, offset));
  }
  if (music) {
    const fade = context.createGain();
    const duck = context.createGain();
    fade.connect(duck).connect(audio.musicVolume);
    duckPoints(talking(), player.time).forEach(([time, value], i) => {
      const at = now + time - player.time;
      if (i) duck.gain.linearRampToValueAtTime(value, at); else duck.gain.setValueAtTime(value, at);
    });
    const song = songOf(rig.song, music.buffer.duration, player.duration);
    songFades(song, player.duration, player.time).forEach(([time, value], i) => {
      if (i) fade.gain.linearRampToValueAtTime(value, now + time - player.time); else fade.gain.setValueAtTime(value, now);
    });
    startSong(play(music.buffer, fade), song, player.time, now);
  }
}
// Loading a clip can hold the picture for a moment; line the voiceover up again when that happens.
function keepTracksInSync() {
  if (!trackSync || !nodes.length) return;
  const passed = audio.context.currentTime - trackSync.context;
  if (passed > 1 && Math.abs(trackSync.time + passed - player.time) > 0.25) startTracks();
}
$('duck').addEventListener('change', startTracks);
player.addEventListener('play', startTracks);
player.addEventListener('seeked', startTracks);
player.addEventListener('pause', stopTracks);

/* ---------- loading and playback ---------- */

const once = (target, type) => new Promise((resolve, reject) => {
  target.addEventListener(type, resolve, { once: true });
  target.addEventListener('error', () => reject(new Error('media')), { once: true });
});

function thumbnail(el, w, h) {
  const small = document.createElement('canvas');
  small.height = 48;
  small.width = Math.max(1, Math.round((48 * w) / h));
  const ctx = small.getContext('2d');
  ctx.drawImage(el, 0, 0, small.width, small.height);
  small.black = ctx.getImageData(0, 0, small.width, small.height).data.every((v, i) => i % 4 === 3 || v < 10);
  return small;
}
const jpeg = (small) => small.toDataURL('image/jpeg', 0.7);
// A slow device can say that it is at the right moment before it has the picture: then it is black for a while.
async function videoThumbnail(el, w, h) {
  for (let turn = 0; ; turn++) {
    const small = thumbnail(el, w, h);
    if (!small.black || turn === 6) return jpeg(small);
    await new Promise((resolve) => { setTimeout(resolve, 130); });
  }
}

async function loadSource(file, name, kind) {
  const url = URL.createObjectURL(file);
  const source = { file, name, kind, url };
  try {
    if (kind === 'image') {
      const image = new Image();
      image.src = url;
      await image.decode();
      return { ...source, image, w: image.naturalWidth, h: image.naturalHeight, duration: Infinity, thumb: jpeg(thumbnail(image, image.naturalWidth, image.naturalHeight)) };
    }
    const el = document.createElement('video');
    el.muted = true;
    el.playsInline = true;
    el.preload = 'auto';
    el.src = url;
    await once(el, 'loadedmetadata');
    if (el.duration === Infinity) { // recordings made in a browser do not store their length
      const known = new Promise((resolve) => { el.ondurationchange = () => { if (el.duration < Infinity) resolve(); }; });
      el.currentTime = 1e7;
      await known;
    }
    if (!el.videoWidth) throw new Error('no picture');
    const info = { w: el.videoWidth, h: el.videoHeight, duration: el.duration };
    const seeked = once(el, 'seeked');
    el.currentTime = Math.min(1, el.duration / 2);
    await seeked;
    const thumb = await videoThumbnail(el, info.w, info.h);
    el.removeAttribute('src');
    el.load();
    return { ...source, ...info, thumb };
  } catch (error) {
    URL.revokeObjectURL(url);
    throw error;
  }
}

let deskArrived = () => {}; // what the first page of the editor wanted, see editor-panels.js
let deskReveal = () => {};
let deskSaved = () => {};
let deskSaving = () => {};
function showEditor() {
  $('empty').hidden = true;
  document.querySelector('.menu span').textContent = 'Editor';
  for (const link of document.querySelectorAll('#site a')) if (link.getAttribute('href') === './#editor') link.setAttribute('aria-current', 'page'); else link.removeAttribute('aria-current');
  $('editor').hidden = false;
  deskArrived();
  $('fresh').hidden = false;
  $('undo').hidden = false;
  $('redo').hidden = false;
}

async function addFiles(files) {
  const picked = [...files].filter((f) => /^(video|image)\//.test(f.type) || !f.type);
  if (!picked.length) return files.length ? status('Video o larawan lang ang puwede rito.', true) : undefined;
  if (busy) return status('Tapusin muna ang ginagawa.', true);
  if (!clips.length && !$('resume').hidden) {
    if (!await makeRoom()) return; // the old one goes to the projects
    await store.erase().catch(() => {});
    forgetTemplate();
    $('resume').hidden = true;
  }
  await working(async () => {
    const added = [];
    const failed = [];
    for (const [i, file] of picked.entries()) {
      status(`Binubuksan ang file ${i + 1} sa ${picked.length}…`);
      const kind = file.type.startsWith('image/') ? 'image' : 'video';
      try {
        const source = await loadSource(file, file.name, kind);
        const src = newId();
        sources.set(src, source);
        await keep(`src:${src}`, file);
        added.push({ id: newId(), src, kind, in: 0, out: kind === 'image' ? 3 : source.duration, speed: 1, volume: 1, fit: 'cover' });
      } catch (error) {
        console.warn(error);
        failed.push(file.name);
      }
    }
    if (added.length) {
      const first = !clips.length;
      const time = player.duration;
      showEditor();
      setClips([...clips, ...added], first ? 0 : time + 0.001);
      if (first) history = [];
      showHistory();
    }
    if (failed.length) status(`Hindi mabuksan: ${failed.join(', ')}. Subukan ang MP4 (H.264), JPG o PNG.`, true);
    else if (!saveFailed) status('');
  });
}
$('pick').addEventListener('click', () => $('file').click());
$('addClips').addEventListener('click', () => $('file').click());
$('file').addEventListener('change', () => {
  const files = [...$('file').files];
  $('file').value = '';
  addFiles(files);
});
document.addEventListener('dragover', (e) => { e.preventDefault(); $('empty').classList.add('drop'); });
document.addEventListener('dragleave', (e) => { if (!e.relatedTarget) $('empty').classList.remove('drop'); });
document.addEventListener('drop', (e) => {
  e.preventDefault();
  $('empty').classList.remove('drop');
  addFiles(e.dataTransfer.files);
});

player.addEventListener('error', () => status('Nagkaproblema sa pagbukas ng clip. Kung maraming app na bukas, isara ang iba at subukan ulit.', true));
player.addEventListener('play', () => { $('play').setAttribute('aria-label', 'I-pause'); });
player.addEventListener('pause', () => { $('play').setAttribute('aria-label', 'I-play'); });
player.addEventListener('end', () => { if (recorder) finishExport(); });

$('play').addEventListener('click', async () => {
  if (player.playing) return player.pause();
  try {
    await setupAudio();
    await player.play();
  } catch (error) {
    console.warn(error);
    status('Hindi ma-play ang clip. Subukan ulit.', true);
  }
});
$('topExport').addEventListener('click', () => openTab($('tab-export')));
$('phoneView').addEventListener('click', () => {
  if (!clips.length || canvas.exporting || recorder) return;
  openPhone({ canvas, player, start: async () => { await setupAudio(); await player.play(); } }, splitPost($('postText').value));
});
$('phoneDone').addEventListener('click', () => { player.pause(); openPhone({ video: exported }, splitPost($('postText').value)); });
$('seek').addEventListener('input', () => player.seek(Number($('seek').value)));
$('aspect').addEventListener('change', resizeCanvas);

function setBusy(value) {
  busy = value;
  for (const el of document.querySelectorAll('.tools')) el.disabled = value;
  for (const id of ['play', 'seek', 'fresh', 'pick', 'resume']) $(id).disabled = value;
  showHistory();
  renderGets?.(value);
}

/* ---------- sliders on touch screens ---------- */

// A finger that lands on a slider moves it at once, even when it only wants to scroll the page.
// The browser then cancels the touch, and the slider goes back to where it was.
let touched = null;
document.addEventListener('pointerdown', (e) => {
  touched = e.pointerType === 'touch' && e.target.matches?.('input[type=range]') ? { input: e.target, value: e.target.value } : null;
}, true);
document.addEventListener('pointercancel', (e) => {
  if (!touched || e.target !== touched.input) return;
  const { input, value } = touched;
  touched = null;
  const restore = () => {
    if (input.value === value) return;
    input.value = value;
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.dispatchEvent(new Event('change', { bubbles: true }));
  };
  restore();
  setTimeout(restore, 50); // some browsers set the new value after the cancel
}, true);

/* ---------- server ---------- */

function askPassword() {
  const dialog = $('passwordDialog');
  return new Promise((resolve) => {
    dialog.returnValue = '';
    dialog.addEventListener('close', () => resolve(dialog.returnValue === 'ok' && $('password').value !== ''), { once: true });
    dialog.showModal();
  });
}
const passwordReady = async () => $('password').value !== '' || askPassword();

async function api(path, type, given) {
  const body = path === 'edit' ? JSON.stringify(withTeach(path, JSON.parse(given))) : given;
  const response = await fetch(`/api/${path}`, {
    method: 'POST',
    headers: { 'content-type': type, 'x-editor-password': encodeURIComponent($('password').value), ...(path === 'picture' && pictureHeaders()) },
    body,
    signal: window.studio.signal,
  });
  countPicture(response);
  if (!response.ok) {
    if (response.status === 401) { // ask again next time
      $('password').value = '';
      sessionStorage.removeItem('editor-password');
    }
    const result = await response.json().catch(() => ({}));
    throw Object.assign(new Error(result.error || `Nagka-error ang server (${response.status}).`), { status: response.status });
  }
  sessionStorage.setItem('editor-password', $('password').value);
  return response;
}

function showError(error) {
  console.warn(error);
  status(error instanceof TypeError ? 'Hindi maabot ang server. I-check ang internet.' : error.message, true);
}

/* ---------- voiceover and music ---------- */

function setVoice(buffer, start, name, blob) {
  // Lower the clips once so the voiceover is easy to hear; the slider still overrides it.
  if (!voice) setLevel('volume', 20);
  showVoice({ buffer, start, name, raw: buffer, effect: '', blob });
  commitSoon();
  const extra = start + buffer.duration - player.duration;
  status(extra > 0.3
    ? `Naidagdag ang voiceover, pero sobra ito ng ${extra.toFixed(1)} segundo sa video at mapuputol sa dulo.`
    : 'Naidagdag ang voiceover. Hininaan ang tunog ng mga clip.');
}
// Puts a voice on the page, or takes it away; also for undo. The file of a voice from before is saved again.
function showVoice(next) {
  if (next?.blob && voice?.blob !== next.blob) keep('voice', next.blob);
  voice = next && { ...next };
  $('voiceInfo').hidden = !voice;
  $('source').options[1].disabled = !voice;
  $('source').value = voice ? 'voice' : 'video';
  if (voice) {
    $('voiceEffect').value = voice.effect;
    $('voiceName').textContent = `${voice.name} (${voice.buffer.duration.toFixed(1)} segundo)`;
    $('voiceStart').value = Number(voice.start.toFixed(2));
  }
  startTracks();
}
$('voiceEffect').append(...VOICE_EFFECTS.map(([value, name]) => new Option(name, value)));
async function setVoiceEffect(effect) {
  const now = voice;
  const buffer = await changeVoice(now.raw, effect);
  Object.assign(now, { buffer, effect });
  $('voiceEffect').value = effect;
  startTracks();
  commitSoon();
}
$('voiceEffect').addEventListener('change', () => working(async () => {
  status('Binabago ang boses…');
  await setVoiceEffect($('voiceEffect').value);
  status('Tapos na. I-play para marinig.');
}));
$('removeVoice').addEventListener('click', () => {
  showVoice(null);
  setLevel('volume', 100);
  commitSoon();
  status('Inalis ang voiceover.');
});
$('voiceStart').addEventListener('change', () => {
  voice.start = Math.max(0, Number($('voiceStart').value) || 0);
  $('voiceStart').value = voice.start;
  startTracks();
  commitSoon();
});

function setMusic(buffer, name, blob, made) {
  if (music && rig.song) rig = { ...rig, song: undefined }; // the part was chosen for another song
  showMusic({ buffer, name, made, blob });
  commitSoon();
  status('Naidagdag ang musika.');
}
function showMusic(next) {
  if (next?.blob && music?.blob !== next.blob) keep('music', next.blob);
  music = next;
  $('musicInfo').hidden = !music;
  $('musicName').textContent = music?.name || '';
  startTracks();
}
function removeMusic() {
  showMusic(null);
  commitSoon();
}
$('removeMusic').addEventListener('click', () => {
  removeMusic();
  status('Inalis ang musika.');
});

// Built-in music is computed again when needed, so only its id is saved.
async function musicBuffer(id) {
  const samples = await composeAway(id);
  const buffer = new AudioBuffer({ length: samples.length, sampleRate: MUSIC_RATE });
  buffer.copyToChannel(samples, 0);
  return buffer;
}
const makeMusic = async (id) => setMusic(await musicBuffer(id), trackName(id), null, id);
const paintedOnce = () => new Promise((resolve) => { setTimeout(resolve, 60); });
fillSelect('mood', MOOD_NAMES);
const chosenTrack = () => `${$('mood').value}-${$('moodVersion').value}`;
let trial = null;
function stopTrial() {
  trial?.stop();
  trial = null;
  $('hearMusic').textContent = '▶ Pakinggan';
}
$('hearMusic').addEventListener('click', async () => {
  if (trial) return stopTrial();
  $('hearMusic').textContent = 'Ginagawa…';
  await setupAudio();
  await paintedOnce();
  const node = audio.context.createBufferSource();
  const gain = audio.context.createGain();
  gain.gain.value = 0.7;
  node.buffer = await musicBuffer(chosenTrack());
  node.connect(gain).connect(audio.speakers);
  node.onended = () => { if (trial === node) stopTrial(); };
  trial = node;
  node.start(0, 0, 25);
  $('hearMusic').textContent = '■ Itigil';
});
for (const id of ['mood', 'moodVersion']) $(id).addEventListener('change', stopTrial);
player.addEventListener('play', stopTrial);
$('useMusic').addEventListener('click', () => working(async () => {
  stopTrial();
  await setupAudio();
  status('Ginagawa ang musika…');
  await paintedOnce();
  await makeMusic(chosenTrack());
}));

function onAudioFile(button, input, use) {
  $(button).addEventListener('click', () => $(input).click());
  $(input).addEventListener('change', () => {
    const picked = $(input).files[0];
    $(input).value = '';
    if (!picked) return;
    working(async () => {
      await setupAudio();
      let buffer;
      try {
        buffer = await decode(picked);
      } catch {
        throw new Error('Hindi mabasa ang audio file na ito. Subukan ang MP3, M4A o WAV.');
      }
      use(buffer, picked);
    });
  });
}
onAudioFile('uploadVoice', 'voiceFile', (buffer, file) => setVoice(buffer, 0, file.name, file));
onAudioFile('uploadMusic', 'musicFile', (buffer, file) => setMusic(buffer, file.name, file));

$('record').addEventListener('click', () => {
  if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) return status('Hindi kaya ng browser na ito ang mag-record.', true);
  working(async () => {
    let stream;
    let mic;
    const stop = () => { if (mic && mic.state !== 'inactive') mic.stop(); };
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      await setupAudio();
      if (player.time >= player.duration - 0.2) player.seek(0);
      await player.ready();
      // Silence the speakers so the microphone does not pick up the video.
      audio.speakers.gain.value = 0;
      const start = player.time;
      const chunks = [];
      mic = new MediaRecorder(stream);
      mic.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
      const stopped = new Promise((resolve) => { mic.onstop = resolve; });
      player.addEventListener('pause', stop, { once: true });
      $('stopRecord').hidden = false;
      $('play').hidden = true;
      mic.start();
      await player.play();
      status('Nagre-record… Magsalita na.');
      await stopped;
      const blob = new Blob(chunks, { type: mic.mimeType });
      setVoice(await decode(blob), start, 'Recording', blob);
    } catch (error) {
      console.warn(error);
      throw new Error(error.name === 'NotAllowedError'
        ? 'Hindi pinayagan ang mikropono. Payagan ito sa settings ng browser.'
        : 'Hindi natuloy ang recording. I-check ang mikropono at subukan ulit.');
    } finally {
      player.removeEventListener('pause', stop);
      stop();
      player.pause();
      stream?.getTracks().forEach((t) => t.stop());
      if (audio) audio.speakers.gain.value = 1;
      $('stopRecord').hidden = true;
      $('play').hidden = false;
    }
  });
});
$('stopRecord').addEventListener('click', () => player.pause());

$('writeScript').addEventListener('click', async () => {
  const topic = $('topic').value.trim();
  if (!topic) return status('Isulat muna ang paksa ng video.', true);
  if ($('script').value.trim() && !confirm('Papalitan ang script na nakasulat na. Ituloy?')) return;
  if (!await passwordReady()) return;
  await working(async () => {
    status('Isinusulat ng AI ang script…');
    const { text } = await (await api('script', 'application/json', JSON.stringify({ topic, to: $('scriptLanguage').value, seconds: Number($('scriptSeconds').value) }))).json();
    $('script').value = text;
    scheduleSave();
    status('Tapos na ang script. Basahin at ayusin, tapos i-record o gawing AI voice.');
  });
});

$('speak').addEventListener('click', async () => {
  const pieces = splitScript($('script').value);
  if (!pieces.length) return status('Isulat muna ang script ng AI voice.', true);
  if (!await passwordReady()) return;
  player.pause();
  setBusy(true);
  $('export').disabled = true;
  try {
    await setupAudio();
    const parts = [];
    for (const [i, text] of pieces.entries()) {
      status(`Ginagawa ang AI voice… (${i + 1} sa ${pieces.length})`);
      const response = await api('speak', 'application/json', JSON.stringify({ text, voice: $('voice').value }));
      parts.push(await audio.context.decodeAudioData(await response.arrayBuffer()));
    }
    const { sampleRate } = audio.context;
    const pause = Math.round(sampleRate * 0.15);
    const joined = audio.context.createBuffer(1, parts.reduce((n, p) => n + p.length + pause, 0), sampleRate);
    let at = 0;
    for (const part of parts) {
      joined.copyToChannel(part.getChannelData(0), 0, at);
      at += part.length + pause;
    }
    setVoice(joined, 0, 'AI voice', new Blob([encodeWav(joined.getChannelData(0), sampleRate)], { type: 'audio/wav' }));
  } catch (error) {
    showError(error);
  } finally {
    setBusy(false);
    $('export').disabled = false;
  }
});

/* ---------- video from a topic ---------- */

// Puts the scenes of the AI story on the timeline, with their voices and captions. Undo brings the old clips back.
async function placeStory(scenes, shape) {
  if (busy) throw new Error('Tapusin muna ang ginagawa sa editor.');
  if (clips.length && !confirm('Papalitan nito ang mga clip, captions at voiceover sa editor. Ituloy?')) return false;
  if (!clips.length && !$('resume').hidden) {
    if (!await makeRoom()) return false;
    await store.erase().catch(() => {});
    forgetTemplate();
    $('resume').hidden = true;
  }
  await setupAudio();
  const { sampleRate } = audio.context;
  const MOTIONS = ['zoomIn', 'panLeft', 'zoomOut', 'panRight'];
  const added = [];
  const words = [];
  const spoken = [];
  let start = 0;
  for (const [i, scene] of scenes.entries()) {
    const kind = scene.video ? 'video' : 'image';
    const file = scene.video || scene.image;
    const source = await loadSource(file, `Eksena ${i + 1}`, kind);
    const src = newId();
    sources.set(src, source);
    await keep(`src:${src}`, file);
    const seconds = secondsOf(scene);
    const clip = { id: newId(), src, kind, in: 0, out: kind === 'image' ? seconds : Math.min(source.duration, seconds), speed: 1, volume: 1, fit: 'cover' };
    // A video shorter than its scene is slowed down, so picture and voice stay together.
    if (kind === 'video') clip.speed = Math.min(1, clip.out / seconds);
    else if (scene.move !== 'still') clip.keys = moveKeys(clip, MOVES[scene.move || MOTIONS[i % MOTIONS.length]]);
    added.push(clip);
    if (scene.audio) spoken.push({ start, buffer: await decode(scene.audio) });
    if (scene.say) words.push(...timeWords(scene.say, start, scene.voiceSeconds || seconds - 0.2 - (scene.last ? scene.rest || 0 : 0)));
    start += seconds;
  }
  if (clips.length === 0) history = [];
  showEditor();
  $('aspect').value = shape;
  $('aspect').dispatchEvent(new Event('change', { bubbles: true }));
  $('script').value = scenes.map((s) => s.say).filter(Boolean).join('\n');
  if (voice) $('removeVoice').click();
  clips = added;
  captions = groupWords(words, Number($('max').value));
  captionsFrom = spoken.length ? 'voice' : 'video';
  rig = {};
  drawnScenes = scenes.filter((s) => s.draw);
  applyLevels();
  [texts, sounds, overlays, passed] = [[], [], [], { cut: 'skip' }]; // made scenes have no silence to cut
  player.setClips(clips, 0);
  commit();
  if (spoken.length) {
    const joined = audio.context.createBuffer(1, Math.ceil(start * sampleRate), sampleRate);
    for (const { start: at, buffer } of spoken) joined.copyToChannel(buffer.getChannelData(0), 0, Math.round(at * sampleRate));
    setVoice(joined, 0, 'Boses ng mga eksena', new Blob([encodeWav(joined.getChannelData(0), sampleRate)], { type: 'audio/wav' }));
  }
  openTab($('tab-clips'));
  status('Nasa editor na ang video. I-play, ayusin, tapos i-export.');
  return true;
}
const openStory = createStory({
  api, passwordReady, store, newId, place: placeStory,
  measure: async (blob) => { await setupAudio(); return (await decode(blob)).duration; },
});
for (const el of document.querySelectorAll('[data-story]')) el.addEventListener('click', openStory);

/* ---------- sound effects ---------- */

function bufferOf(key) {
  if (!soundBuffers.has(key) && soundName(key)) {
    const samples = synth(key);
    const buffer = new AudioBuffer({ length: samples.length, sampleRate: SFX_RATE });
    buffer.copyToChannel(samples, 0);
    soundBuffers.set(key, buffer);
  }
  return soundBuffers.get(key);
}
const mixedSounds = () => sounds.map((s) => ({ ...s, buffer: bufferOf(s.key) })).filter((s) => s.buffer);

// A sound only has a starting point; the short end lets it follow the footage like a text does.
const soundAt = (key, name, start) => ({ id: newId(), key, name, start, end: start + 0.05, volume: 1 });

function addSound(key, name) {
  player.pause();
  const start = Math.min(player.time, Math.max(0, player.duration - 0.1));
  sounds = [...sounds, soundAt(key, name, start)].sort((a, b) => a.start - b.start);
  commit();
  status(`Nailagay ang ${name} sa ${start.toFixed(1)} segundo.`);
}

let sample = null;
async function hear(key) {
  await setupAudio();
  sample?.stop();
  sample = audio.context.createBufferSource();
  sample.buffer = bufferOf(key);
  sample.connect(audio.sfxVolume);
  sample.start();
}

function renderLibrary() {
  const group = $('sfxGroup').value;
  const search = $('sfxSearch').value.trim().toLowerCase();
  const found = SOUNDS.filter((s) => (!group || s.group === group) && s.name.toLowerCase().includes(search));
  $('sfxCount').textContent = `${found.length} tunog`;
  $('sfxList').replaceChildren(...found.map((s) => {
    const li = document.createElement('li');
    const button = (text, label, action) => {
      const el = document.createElement('button');
      el.type = 'button';
      el.textContent = text;
      el.setAttribute('aria-label', `${label} ${s.name}`);
      el.addEventListener('click', action);
      return el;
    };
    li.append(button(`▶ ${s.name}`, 'Pakinggan ang', () => hear(s.id)), button('Ilagay', 'Ilagay ang', () => addSound(s.id, s.name)));
    return li;
  }));
}
fillSelect('sfxGroup', [...new Set(SOUNDS.map((s) => s.group))].map((g) => [g, g]));
$('sfxGroup').addEventListener('change', renderLibrary);
$('sfxSearch').addEventListener('input', renderLibrary);
renderLibrary();

function renderSounds() {
  $('sounds').replaceChildren(...sounds.map((s, i) => {
    const li = document.createElement('li');
    const name = document.createElement('p');
    name.textContent = s.name;
    const update = (values) => { sounds = sounds.map((x, n) => (n === i ? { ...x, ...values } : x)).sort((a, b) => a.start - b.start); };
    const start = document.createElement('label');
    start.append('Simula (segundo)', field('number', Number(s.start.toFixed(2)), `Simula ng ${s.name}`, (v) => {
      const at = Math.max(0, Number(v) || 0);
      update({ start: at, end: at + 0.05 });
    }));
    const volume = document.createElement('label');
    const slider = field('range', 100, `Lakas ng ${s.name}`, (v) => update({ volume: Number(v) / 100 }));
    slider.min = 0;
    slider.max = 200;
    slider.value = s.volume * 100;
    volume.append('Lakas', slider);
    const remove = document.createElement('button');
    remove.type = 'button';
    remove.textContent = 'Burahin ang tunog';
    remove.addEventListener('click', () => { sounds = sounds.filter((_, n) => n !== i); commit(); });
    li.append(name, start, volume, remove);
    return li;
  }));
}
onAudioFile('uploadSfx', 'sfxFile', (buffer, file) => {
  const key = `own:${newId()}`;
  soundBuffers.set(key, buffer);
  keep(key, file);
  addSound(key, file.name);
});
$('sfxOnCuts').addEventListener('click', () => {
  if (clips.length < 2) return status('Kailangan ng dalawa o higit pang clip.', true);
  const swooshes = SOUNDS.filter((s) => /^(Whoosh|Swoosh) /.test(s.name));
  const added = clips.slice(1).map((_, i) => {
    const pick = swooshes[(i * 7) % swooshes.length];
    return soundAt(pick.id, pick.name, Math.max(0, startOf(clips, i + 1) - 0.1));
  });
  sounds = [...sounds, ...added].sort((a, b) => a.start - b.start);
  commit();
  status(`Nilagyan ng tunog ang ${added.length} transition. Puwede itong i-undo.`);
});

/* ---------- overlays ---------- */

function clampOverlay(o) {
  if (o.kind === 'image') return o;
  const room = Math.max(0.2, sources.get(o.src).duration - o.in);
  return o.end - o.start > room ? { ...o, end: o.start + room } : o;
}
function changeOverlay(id, values, save = true) {
  overlays = overlays.map((o) => (o.id === id ? clampOverlay(altered(o, values, player.time)) : o));
  if (save) commit();
}

const SHAPES = [['none', 'Buo'], ['rounded', 'Bilugang kanto'], ['circle', 'Bilog']];
const ENTRANCES = [['pop', 'Biglang litaw'], ['fade', 'Dahan-dahan'], ['slide', 'Dudulas'], ['none', 'Wala']];
const CUTS = [['none', 'Huwag'], ['person', 'Tao lang ang itira (AI)'], ['green', 'Tanggalin ang green screen']];

function renderOverlays() {
  if ($('overlays').contains(document.activeElement) && document.activeElement.type === 'range') return; // keep the slider being dragged
  $('overlays').replaceChildren(...overlays.map((o, i) => {
    const li = document.createElement('li');
    const named = (text, control) => {
      const label = document.createElement('label');
      label.append(text, control);
      return label;
    };
    const about = `ng overlay ${i + 1}`;
    const slider = (text, key, min, max, unit = 1) => {
      const input = document.createElement('input');
      Object.assign(input, { type: 'range', min, max });
      input.value = o[key] * unit;
      input.setAttribute('aria-label', `${text} ${about}`);
      input.addEventListener('input', () => changeOverlay(o.id, { [key]: Number(input.value) / unit }, false));
      input.addEventListener('change', () => { input.blur(); commit(); });
      return named(text, input);
    };
    const seconds = (text, key) => named(text, field('number', Number(o[key].toFixed(2)), `${text} ${about}`, (v) => {
      const at = Math.max(0, Number(v) || 0);
      if (key === 'start') changeOverlay(o.id, { start: at, end: at + o.end - o.start }, false);
      else if (at > o.start + 0.1) changeOverlay(o.id, { end: Math.min(at, player.duration) }, false);
    }));
    const choice = (text, key, options, apply) => {
      const select = document.createElement('select');
      select.append(...options.map(([value, label]) => new Option(label, value)));
      select.value = o[key];
      select.setAttribute('aria-label', `${text} ${about}`);
      select.addEventListener('change', () => (apply ? apply(select.value) : changeOverlay(o.id, { [key]: select.value })));
      return named(text, select);
    };
    const button = (text, action) => {
      const el = document.createElement('button');
      el.type = 'button';
      el.textContent = text;
      el.addEventListener('click', action);
      return el;
    };
    const name = document.createElement('p');
    name.textContent = sources.get(o.src).name;
    const border = document.createElement('input');
    border.type = 'checkbox';
    border.checked = o.border;
    border.addEventListener('change', () => changeOverlay(o.id, { border: border.checked }));
    const check = document.createElement('label');
    check.className = 'check';
    check.append(border, ' Puting gilid');
    const buttons = document.createElement('div');
    buttons.className = 'actions';
    buttons.append(
      button('Ipakita', () => { player.pause(); player.seek(o.start + Math.min(0.5, (o.end - o.start) / 2)); }),
      ...(i < overlays.length - 1 ? [button('Ilagay sa ibabaw', () => { overlays = [...overlays.filter((x) => x.id !== o.id), o]; commit(); })] : []),
      button('Burahin', () => { overlays = overlays.filter((x) => x.id !== o.id); commit(); }),
    );
    li.append(
      name, seconds('Simula', 'start'), seconds('Katapusan', 'end'),
      ...(o.tall ? [] : [slider('Laki', 'size', 5, 150), slider('Anggulo', 'angle', -180, 180)]),
      slider('Linaw', 'opacity', 0, 100, 100), ...(o.kind === 'video' ? [slider('Lakas ng tunog', 'volume', 0, 100, 100)] : []),
      ...(o.tall ? [] : [choice('Hugis', 'shape', SHAPES), choice('Paglabas', 'enter', ENTRANCES)]),
      choice('Tanggalin ang background', 'cut', CUTS, (cut) => working(async () => {
        if (cut === 'person') {
          status('Kinukuha ang AI para sa background…');
          try {
            await loadPerson();
          } catch (error) {
            console.warn(error);
            renderOverlays();
            throw new Error('Hindi makuha ang AI para sa background. I-check ang internet at subukan ulit.');
          }
        }
        changeOverlay(o.id, { cut });
        status(cut === 'none' ? 'Ibinalik ang background.' : 'Tinanggal ang background ng overlay.');
      })),
      check, buttons,
    );
    return li;
  }));
}

$('addOverlay').addEventListener('click', () => $('overlayFile').click());
$('overlayFile').addEventListener('change', () => {
  const picked = $('overlayFile').files[0];
  $('overlayFile').value = '';
  if (picked) placeOverlay(picked);
});

const STICKERS = ['😂', '😍', '🔥', '💯', '❤️', '👍', '👏', '🙏', '😱', '😭', '🤔', '😎', '🎉', '✨', '⭐', '💰', '👀', '👉', '👇', '⬆️', '✅', '❌', '❗', '❓'];
async function addSticker(emoji) {
  const ctx = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d');
  const font = '320px "Noto Color Emoji","Apple Color Emoji","Segoe UI Emoji",sans-serif';
  ctx.font = font;
  const width = Math.ceil(ctx.measureText(emoji).width) + 24;
  Object.assign(ctx.canvas, { width, height: 400 });
  Object.assign(ctx, { font, textAlign: 'center', textBaseline: 'middle', fillStyle: '#ffffff' });
  ctx.fillText(emoji, width / 2, 210);
  const blob = await new Promise((resolve) => { ctx.canvas.toBlob(resolve, 'image/png'); });
  await placeOverlay(new File([blob], `Sticker ${emoji}`, { type: 'image/png' }), { size: Math.min(80, (24 * width) / 400), y: 25 });
}
$('stickers').append(...STICKERS.map((emoji) => {
  const button = document.createElement('button');
  Object.assign(button, { type: 'button', textContent: emoji });
  button.setAttribute('aria-label', `Sticker ${emoji}`);
  button.addEventListener('click', () => addSticker(emoji));
  return button;
}));
$('addSticker').addEventListener('click', () => {
  const emoji = $('ownSticker').value.trim();
  if (!emoji) return status('Maglagay muna ng emoji.', true);
  $('ownSticker').value = '';
  addSticker(emoji);
});

async function overlaySource(picked) {
  const kind = picked.type.startsWith('image/') ? 'image' : 'video';
  let source;
  try {
    source = await loadSource(picked, picked.name, kind);
  } catch (error) {
    console.warn(error);
    throw new Error('Hindi mabuksan ang file na ito. Subukan ang MP4, PNG o JPG.');
  }
  const src = newId();
  sources.set(src, source);
  await keep(`src:${src}`, picked);
  return { src, kind, source };
}

/* split screen */
let layout = null;
$('layouts').append(...LAYOUTS.map((l) => {
  const button = document.createElement('button');
  Object.assign(button, { type: 'button', textContent: l.name });
  button.addEventListener('click', () => {
    layout = l;
    status(l.cells.length > 1 ? `Pumili ng ${l.cells.length} video o larawan nang sabay.` : 'Pumili ng isang video o larawan.');
    $('splitFiles').click();
  });
  return button;
}));
$('splitFiles').addEventListener('change', () => {
  const picked = [...$('splitFiles').files];
  $('splitFiles').value = '';
  const { cells, main } = layout;
  if (!picked.length) return;
  if (picked.length < cells.length) return status(`Kailangan ng ${cells.length} file para sa hating ito. Piliin nang sabay ang mga ito.`, true);
  player.pause();
  working(async () => {
    status('Hinahati ang screen…');
    const files = [];
    for (const file of picked.slice(0, cells.length)) files.push(await overlaySource(file));
    const start = Math.min(player.time, Math.max(0, player.duration - 0.5));
    // All parts end together, so no part is left black.
    const end = Math.min(player.duration, ...files.filter((f) => f.kind === 'video').map((f) => start + f.source.duration));
    const added = files.map(({ src, kind }, i) => {
      const [x, y, w, h] = cells[i];
      return { id: newId(), src, kind, start, end, in: 0, x: x + w / 2, y: y + h / 2, size: w, tall: h, main, angle: 0, opacity: 1, shape: 'none', border: false, enter: 'none', volume: 0, cut: 'none' };
    });
    // Two split screens at the same moment would cover each other.
    const rest = overlays.filter((o) => !o.tall || o.end <= start || o.start >= end);
    overlays = [...added, ...rest]; // stickers and small overlays stay on top
    commit();
    player.seek(Math.min(start + 0.1, end - 0.05));
    status('Hati na ang screen. Burahin ang mga bahagi sa listahan para ibalik.');
  });
});

function placeOverlay(picked, look = {}) {
  player.pause();
  return working(async () => {
    status('Binubuksan ang overlay…');
    const { src, kind, source } = await overlaySource(picked);
    const start = Math.min(player.time, Math.max(0, player.duration - 0.5));
    const end = Math.min(player.duration, start + (kind === 'image' ? 3 : source.duration));
    overlays = [...overlays, clampOverlay({
      id: newId(), src, kind, start, end, in: 0, x: 50, y: 35, size: 45, angle: 0, opacity: 1, shape: 'none', border: false, enter: 'pop', volume: 0, cut: 'none', ...look,
    })];
    commit();
    player.seek(Math.min((look.start ?? start) + 0.5, player.duration - 0.05));
    status(look.tall ? 'Naidagdag ang B-roll.' : 'Naidagdag ang overlay. Hilahin ito sa preview para ilipat.');
  });
}

// Overlays can be moved with a finger or the mouse, right on the preview.
let held = null;
const onCanvas = (e) => {
  const r = canvas.getBoundingClientRect();
  return [((e.clientX - r.left) / r.width) * canvas.width, ((e.clientY - r.top) / r.height) * canvas.height];
};
canvas.addEventListener('pointerdown', (e) => {
  if (busy) return;
  const [x, y] = onCanvas(e);
  const spot = textSpots.findLast((s) => Math.abs(x - s.x) < s.wide / 2 && Math.abs(y - s.y) < s.high / 2);
  // The parts of a split screen stay where they are.
  const o = spot ? { x: moved(spot.t, player.time).x ?? 50, y: moved(spot.t, player.time).y } : hit(shownOverlays.filter((s) => !s.tall), x, y, canvas.width, canvas.height);
  if (!o) return;
  player.pause();
  held = { id: o.id, text: spot && texts.indexOf(spot.t), dx: o.x - (x / canvas.width) * 100, dy: o.y - (y / canvas.height) * 100 };
  canvas.setPointerCapture(e.pointerId);
});
canvas.addEventListener('pointermove', (e) => {
  if (!held) return;
  const [x, y] = onCanvas(e);
  const within = (v) => Math.min(100, Math.max(0, Math.abs(v - 50) < 1.5 ? 50 : v)); // snaps to the middle
  const spot = { x: within((x / canvas.width) * 100 + held.dx), y: within((y / canvas.height) * 100 + held.dy) };
  if (held.text === undefined) changeOverlay(held.id, spot, false);
  else texts[held.text] = altered(texts[held.text], spot, player.time);
});
for (const type of ['pointerup', 'pointercancel']) canvas.addEventListener(type, () => { if (held) { held = null; commit(); } });
// Without this the page would scroll instead of moving the overlay.
canvas.addEventListener('touchstart', (e) => { if (held) e.preventDefault(); }, { passive: false });
canvas.addEventListener('touchmove', (e) => { if (held) e.preventDefault(); }, { passive: false });

/* ---------- own font ---------- */

const OWN_FONT = 'Sariling font';
async function setOwnFont(blob, name, use = true) {
  const face = new FontFace(OWN_FONT, await blob.arrayBuffer());
  await face.load();
  for (const old of document.fonts) if (old.family.replaceAll('"', '') === OWN_FONT && old !== face) document.fonts.delete(old);
  document.fonts.add(face);
  if (!ownFont) $('font').prepend(new Option('', OWN_FONT));
  ownFont = name;
  $('font').options[0].textContent = `Sariling font: ${name}`;
  if (use) $('font').value = OWN_FONT;
}
$('uploadFont').addEventListener('click', () => $('fontFile').click());
$('fontFile').addEventListener('change', () => {
  const picked = $('fontFile').files[0];
  $('fontFile').value = '';
  if (!picked) return;
  working(async () => {
    try {
      await setOwnFont(picked, picked.name);
    } catch {
      throw new Error('Hindi mabasa ang font na ito. Subukan ang TTF, OTF o WOFF2.');
    }
    await keep('font', picked);
    scheduleSave();
    status('Naidagdag ang font mo.');
  });
});

/* ---------- texts ---------- */

const loadTextFonts = () => Promise.all([...new Set(texts.map((t) => t.font).filter(Boolean))].map(loadFont));
const TEXT_MOVES = [['fade', 'Dahan-dahan'], ['pop', 'Biglang litaw'], ['type', 'Tina-type'], ['left', 'Mula sa kaliwa'], ['right', 'Mula sa kanan'], ['up', 'Paakyat'], ['zoom', 'Zoom'], ['pulse', 'Pumipintig'], ['swing', 'Umuugoy'], ['shake', 'Nanginginig'], ['none', 'Wala'], ...ENTER_NAMES];

function renderTexts() {
  loadTextFonts();
  if (texts.some((t) => t.behind)) loadPerson().catch(() => {});
  $('texts').replaceChildren(...texts.map((t, i) => {
    const li = document.createElement('li');
    const label = (name, input) => {
      const el = document.createElement('label');
      el.append(name, input);
      return el;
    };
    const update = (key, value) => { texts[i] = { ...t, [key]: value }; };
    const words = field('text', t.text, `Text ${i + 1}`, (v) => update('text', v));
    let area = null;
    if (t.kind) { // the parts of a graphic are on lines of their own
      area = Object.assign(document.createElement('textarea'), { rows: 3, value: t.text });
      area.setAttribute('aria-label', `Text ${i + 1}`);
      area.addEventListener('change', () => { update('text', area.value); commit(); });
    }
    const text = label(t.kind ? 'Text, isang bahagi bawat linya' : 'Text', area || words);
    const kind = document.createElement('select');
    kind.append(new Option('Karaniwang text', ''), ...GRAPHICS.map(([value, name]) => new Option(name, value)), ...(isCover(t) ? [new Option('Takip', 'cover')] : []), ...(t.kind === 'skill' ? [new Option('Skill ng AI cursor', 'skill')] : t.kind === 'vfx' ? [new Option('VFX', 'vfx')] : []));
    kind.value = t.kind || '';
    kind.setAttribute('aria-label', `Anyo ng text ${i + 1}`);
    kind.addEventListener('change', () => {
      update('kind', kind.value);
      commit();
      watch(t.start, Math.min(2.5, t.end - t.start));
    });
    text.className = 'text';
    const number = (name, key) => label(name, field('number', Number(t[key].toFixed(2)), `${name} ng text ${i + 1}`, (v) => {
      const seconds = Math.max(0, Number(v) || 0);
      if (key === 'start' ? seconds < t.end : seconds > t.start) update(key, seconds);
    }));
    const range = (name, key, min, max) => {
      const input = field('range', t[key], `${name} ng text ${i + 1}`, (v) => update(key, Number(v)));
      input.min = min;
      input.max = max;
      input.value = t[key]; // set again now that the limits allow it
      return label(name, input);
    };
    const font = document.createElement('select');
    font.append(new Option('Gaya ng captions', ''), ...[...$('font').options].map((o) => new Option(o.textContent, o.value)));
    font.value = t.font || '';
    font.setAttribute('aria-label', `Font ng text ${i + 1}`);
    font.addEventListener('change', () => { update('font', font.value); commit(); });
    const move = document.createElement('select');
    move.append(...TEXT_MOVES.map(([value, name]) => new Option(name, value)));
    move.value = t.enter || 'fade';
    move.setAttribute('aria-label', `Galaw ng text ${i + 1}`);
    move.addEventListener('change', () => {
      update('enter', move.value);
      commit();
      watch(t.start, Math.min(2, t.end - t.start));
    });
    const behind = Object.assign(document.createElement('input'), { type: 'checkbox', checked: Boolean(t.behind) });
    behind.addEventListener('change', () => { update('behind', behind.checked); commit(); });
    const under = document.createElement('label');
    under.className = 'check';
    under.append(behind, ' Nasa likod ng tao (AI)');
    const back = document.createElement('input');
    back.type = 'checkbox';
    back.checked = Boolean(t.back);
    back.addEventListener('change', () => { update('back', back.checked); commit(); });
    const check = document.createElement('label');
    check.className = 'check';
    check.append(back, ' May kulay sa likod');
    const remove = document.createElement('button');
    remove.type = 'button';
    remove.textContent = 'Burahin ang text';
    remove.addEventListener('click', () => { texts.splice(i, 1); commit(); });
    li.append(
      text,
      label('Anyo', kind),
      number('Simula', 'start'),
      number('Katapusan', 'end'),
      range('Taas o baba', 'y', 0, 100),
      range('Kaliwa o kanan', 'x', 0, 100),
      range('Laki', 'size', 4, 20),
      label('Kulay', field('color', t.color, `Kulay ng text ${i + 1}`, (v) => update('color', v))),
      label('Font', font),
      ...(t.kind ? [label('Pangalawang kulay', field('color', t.accent || $('highlight').value, `Pangalawang kulay ng text ${i + 1}`, (v) => update('accent', v)))] : [label('Galaw', move), check]),
      under,
      ...(t.back && !t.kind ? [label('Kulay sa likod', field('color', t.backColor || '#140a20', `Kulay sa likod ng text ${i + 1}`, (v) => update('backColor', v)))] : []),
      remove,
    );
    return li;
  }));
}
$('addText').addEventListener('click', () => {
  player.pause();
  const start = Math.min(player.time, Math.max(0, player.duration - 0.5));
  texts = [...texts, { text: 'Bagong text', start, end: Math.min(player.duration, start + 3), y: 40, size: 10, color: '#ffffff' }];
  commit();
  const input = $('texts').lastElementChild.querySelector('input');
  input.focus();
  input.select();
});

// Reads an image file; throws when it is not an image.
async function pictureOf(blob) {
  const image = new Image();
  image.src = URL.createObjectURL(blob);
  await image.decode();
  return image;
}

/* ---------- logo ---------- */

async function setLogo(blob, name) {
  const image = await pictureOf(blob);
  logo = { image, name };
  $('logoName').textContent = name;
  $('logoInfo').hidden = false;
}
$('uploadLogo').addEventListener('click', () => $('logoFile').click());
$('logoFile').addEventListener('change', () => {
  const picked = $('logoFile').files[0];
  $('logoFile').value = '';
  if (!picked) return;
  working(async () => {
    try {
      await setLogo(picked, picked.name);
    } catch {
      throw new Error('Hindi mabasa ang larawang ito. Subukan ang PNG o JPG.');
    }
    await keep('logo', picked);
    scheduleSave();
    status('Naidagdag ang logo.');
  });
});
$('removeLogo').addEventListener('click', () => {
  logo = null;
  $('logoInfo').hidden = true;
  scheduleSave();
  status('Inalis ang logo.');
});

/* ---------- captions ---------- */

function field(type, value, label, onChange) {
  const input = document.createElement('input');
  input.type = type;
  input.value = value;
  input.setAttribute('aria-label', label);
  if (type === 'number') { input.min = 0; input.step = 0.05; }
  input.addEventListener('change', () => { onChange(input.value); commit(); });
  return input;
}

function renderList() {
  current = -1;
  $('noCaptions').hidden = captions.length > 0;
  $('second').value = rig.second?.to || '';
  for (const id of ['toTagalog', 'toEnglish', 'second', 'srt']) $(id).disabled = !captions.length;
  $('captions').replaceChildren(...captions.map((c, i) => {
    const li = document.createElement('li');
    const text = field('text', textOf(c), `Caption ${i + 1}`, (v) => { captions[i] = setText(c, v); });
    text.className = 'text';
    text.addEventListener('focus', () => { player.pause(); player.seek(c[0].start + 0.01); });
    const from = c[0].start;
    const to = c.at(-1).end;
    const start = field('number', from.toFixed(2), `Simula ng caption ${i + 1}`, (v) => {
      captions[i] = setRange(c, Number(v), to);
      captions.sort((a, b) => a[0].start - b[0].start);
    });
    const end = field('number', to.toFixed(2), `Katapusan ng caption ${i + 1}`, (v) => { captions[i] = setRange(c, from, Number(v)); });
    const remove = document.createElement('button');
    remove.type = 'button';
    remove.textContent = '✕';
    remove.setAttribute('aria-label', `Burahin ang caption ${i + 1}`);
    remove.addEventListener('click', () => { captions.splice(i, 1); commit(); });
    li.append(text, start, end, remove);
    return li;
  }));
}

$('add').addEventListener('click', () => {
  player.pause();
  const start = Math.min(player.time, Math.max(0, player.duration - 0.5));
  const added = setText([{ word: '-', start, end: Math.min(player.duration, start + 1.5) }], 'Bagong caption');
  captions = [...captions, added].sort((a, b) => a[0].start - b[0].start);
  const index = captions.indexOf(added);
  commit();
  const input = $('captions').children[index].querySelector('.text');
  input.focus();
  input.select();
});

$('max').addEventListener('change', () => {
  captions = groupWords(captions.flat(), Number($('max').value));
  commit();
});

function saveAs(blob, name) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 10000);
}
$('srt').addEventListener('click', () => {
  saveAs(new Blob([toSrt(captions)], { type: 'application/x-subrip' }), `${baseName()}.srt`);
});

// Whole sentences translate better than short caption pieces.
async function translated(parts, to) {
  const out = [];
  for (let i = 0; i < parts.length; i += 30) {
    status(`Isinasalin… (${i} sa ${parts.length})`);
    const batch = parts.slice(i, i + 30);
    const response = await api('translate', 'application/json', JSON.stringify({ to, lines: batch.map(textOf) }));
    const { lines } = await response.json();
    out.push(...lines);
  }
  return out;
}
async function translate(to) {
  const parts = sentences(captions.flat());
  const lines = await translated(parts, to);
  if (rig.second?.to === to) rig = { ...rig, second: undefined }; // it would say the same twice
  captions = groupWords(parts.flatMap((words, i) => setText(words, lines[i])), Number($('max').value));
  commit();
  status('Naisalin na. Basahin muna bago i-export. Puwede itong i-undo.');
}
// Another language under the captions, or none.
async function translateUnder(to) {
  if (!to) {
    rig = { ...rig, second: undefined };
    commit();
    return status('Inalis ang pangalawang wika. Puwede itong i-undo.');
  }
  if (!captions.length) throw new Error('Gumawa muna ng captions bago magdagdag ng pangalawang wika.');
  const parts = sentences(captions.flat());
  rig = { ...rig, second: { to, lines: beside(parts, await translated(parts, to)) } };
  commit();
  status('Naisalin na sa ilalim ng captions. Basahin muna bago i-export. Puwede itong i-undo.');
}
$('second').addEventListener('change', async () => {
  const to = $('second').value;
  if (!to || await passwordReady()) await working(() => translateUnder(to));
  $('second').value = rig.second?.to || '';
});
for (const [id, to] of [['toTagalog', 'tl'], ['toEnglish', 'en']]) {
  $(id).addEventListener('click', async () => { if (await passwordReady()) await working(() => translate(to)); });
}

// The sound of a file as 16 kHz mono, or null when it has none.
async function monoOf(src) {
  const source = sources.get(src);
  if (source.mono === undefined) {
    try {
      source.mono = await toMono(await new OfflineAudioContext(1, 1, 16000).decodeAudioData(await source.file.arrayBuffer()));
    } catch (error) {
      console.warn(error);
      source.mono = null;
    }
  }
  return source.mono;
}
async function toMono(buffer) {
  const context = new OfflineAudioContext(1, Math.ceil(buffer.duration * 16000), 16000);
  const node = context.createBufferSource();
  node.buffer = buffer;
  node.connect(context.destination);
  node.start();
  return (await context.startRendering()).getChannelData(0);
}

// Joins the sound used by the timeline, and returns how to turn its times into timeline times.
async function timelineSound() {
  const parts = [];
  let at = 0;
  for (const [i, clip] of clips.entries()) {
    const mono = clip.kind === 'video' && clip.volume > 0 && await monoOf(clip.src);
    if (!mono) continue;
    const samples = mono.subarray(Math.round(clip.in * 16000), Math.round(clip.out * 16000));
    parts.push({ samples, from: at / 16000, start: startOf(clips, i), speed: clip.speed, length: lengthOf(clip) });
    at += samples.length;
  }
  if (!parts.length) throw Object.assign(new Error('Walang tunog ang mga clip na ito.'), { silent: true });
  const joined = new Float32Array(at);
  for (const p of parts) joined.set(p.samples, Math.round(p.from * 16000));
  const toTimeline = (start, end) => {
    // Choose the clip by the middle of the word, because word edges can spill over a cut.
    const p = parts.findLast((x) => (start + end) / 2 >= x.from) || parts[0];
    const map = (t) => p.start + Math.min(p.length, Math.max(0, (t - p.from) / p.speed));
    return [map(start), Math.max(map(end), map(start) + 0.02)];
  };
  return { samples: joined, toTimeline };
}

async function makeCaptions() {
  status('Kinukuha ang tunog…');
  const fromVoice = voice && $('source').value === 'voice';
  const { samples, toTimeline } = fromVoice
    ? { samples: await toMono(voice.raw), toTimeline: (a, b) => [a + voice.start, b + voice.start] }
    : await timelineSound();
  const cuts = splitPoints(samples, 16000);
  const words = [];
  for (let i = 0; i < cuts.length - 1; i++) {
    status(`Ginagawang text ang boses… (${i + 1} sa ${cuts.length - 1})`);
    const response = await api(`transcribe?language=${$('language').value}`, 'audio/wav',
      encodeWav(samples.subarray(cuts[i], cuts[i + 1]), 16000));
    const offset = cuts[i] / 16000;
    for (const w of (await response.json()).words) {
      const word = w.word.trim();
      if (!word) continue;
      const [start, end] = toTimeline(w.start + offset, w.end + offset);
      const last = words.at(-1);
      if (last && last.end > start) last.end = Math.max(last.start + 0.02, start);
      words.push({ word, start, end });
    }
  }
  if (!words.length) throw Object.assign(new Error('Walang narinig na salita.'), { silent: true });
  captions = groupWords(words, Number($('max').value));
  captionsFrom = fromVoice ? 'voice' : 'video';
  rig = { ...rig, second: undefined }; // it was the translation of the old ones
  plan = null;
  passed = { ...passed, captions: undefined }; // new captions have to be read again
  commit();
  status(`Tapos na: ${captions.length} caption. I-check ang mga pangalan at spelling.`);
}
$('transcribe').addEventListener('click', async () => { if (await passwordReady()) await working(makeCaptions); });

/* ---------- posting ---------- */

$('thumbnail').addEventListener('click', () => {
  player.pause();
  // Larger than the preview.
  const surface = Object.assign(document.createElement('canvas'), { width: full[0], height: full[1] });
  const media = player.frame();
  if (media) drawFrame(surface.getContext('2d'), media, sceneAt(player.time)); else surface.getContext('2d').drawImage(canvas, 0, 0, ...full);
  surface.toBlob((blob) => {
    if (!blob) return status('Hindi ma-save ang larawan. Subukan ulit.', true);
    saveAs(blob, `${baseName()}-thumbnail.jpg`);
    status('Na-save ang larawan.');
  }, 'image/jpeg', 0.92);
});

async function makePost(to) {
  const text = captions.map(textOf).join(' ').slice(0, 12000);
  if (!text.trim()) throw new Error('Gumawa muna ng captions para malaman ng AI ang laman ng video.');
  status('Gumagawa ng title at hashtags…');
  const { titles, description, hashtags } = await (await api('post', 'application/json', JSON.stringify({ text, to }))).json();
  $('postText').value = `${titles.join('\n')}\n\n${description}\n\n${hashtags.join(' ')}`;
  $('postInfo').hidden = false;
  status('Tapos na. Pumili ng isang title at basahin muna bago i-post.');
}
for (const [id, to] of [['postTagalog', 'tl'], ['postEnglish', 'en']]) {
  $(id).addEventListener('click', async () => {
    if (!captions.length || await passwordReady()) await working(() => makePost(to));
  });
}
$('copyPost').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText($('postText').value);
    status('Nakopya na.');
  } catch {
    $('postText').select();
    status('Pindutin nang matagal ang text at piliin ang Copy.');
  }
});

/* SEO bot */
let seo = null;
fillSelect('seoPlatform', PLATFORMS.map((p) => [p.id, p.name]));
function showChecks() {
  if (!seo) return;
  $('seoChecks').replaceChildren(...checkPost($('seoPlatform').value, $('postText').value, seo.keywords).map(([ok, text]) => {
    const li = document.createElement('li');
    li.className = ok ? 'ok' : '';
    li.textContent = text;
    return li;
  }));
}
function writePost() {
  $('postText').value = postFor($('seoPlatform').value, seo, $('seoTitle').value);
  $('postInfo').hidden = false;
  $('seoTitle').parentElement.hidden = $('seoPlatform').value !== 'youtube';
  showChecks();
}
for (const id of ['seoTitle', 'seoPlatform']) $(id).addEventListener('change', writePost);
$('postText').addEventListener('input', showChecks);
$('seo').addEventListener('click', async () => {
  if (captions.length && !await passwordReady()) return;
  await working(async () => {
    const text = captions.map(textOf).join(' ').slice(0, 12000);
    if (!text.trim()) throw new Error('Gumawa muna ng captions para malaman ng AI ang laman ng video.');
    status('Naghahanap ng keywords at gumagawa ng titles…');
    seo = await (await api('post', 'application/json', JSON.stringify({ kind: 'seo', text, to: $('seoLanguage').value }))).json();
    $('seoTitle').replaceChildren(...seo.titles.map((t) => new Option(t, t)));
    $('seoWords').textContent = seo.keywords.join(', ');
    $('seoInfo').hidden = false;
    $('planTitle').value ||= seo.titles[0].slice(0, 100);
    writePost();
    status('Tapos na ang SEO. Basahin muna bago i-post.');
  });
});
$('copyWords').addEventListener('click', () => {
  navigator.clipboard?.writeText(seo.keywords.join(', ')).then(() => status('Nakopya ang keywords.'), () => status('Hindi makopya. Piliin ang keywords at kopyahin.', true));
});

/* schedule bot */
$('planWhere').append(...PLATFORMS.map(({ id, name }) => {
  const label = document.createElement('label');
  label.className = 'check';
  label.append(Object.assign(document.createElement('input'), { type: 'checkbox', value: id }), ` ${name}`);
  return label;
}));
$('planAt').value = fieldTime(soon(1, 19));
for (const [id, days, hour] of [['planTonight', 0, 19], ['planNoon', 1, 12], ['planEvening', 1, 19]]) {
  $(id).addEventListener('click', () => { $('planAt').value = fieldTime(soon(days, hour)); });
}
$('planAdd').addEventListener('click', () => {
  const platforms = [...$('planWhere').querySelectorAll('input:checked')].map((i) => i.value);
  const title = $('planTitle').value.trim();
  const at = new Date($('planAt').value).getTime();
  if (!title) return status('Lagyan ng pamagat ang post.', true);
  if (!platforms.length) return status('Pumili ng kahit isang platform.', true);
  if (!(at > Date.now())) return status('Pumili ng oras na hindi pa lumilipas.', true);
  try {
    // Every platform gets its own text when the SEO bot made one.
    if (seo) for (const p of platforms) addPost({ title, platforms: [p], at, text: p === $('seoPlatform').value ? $('postText').value.trim() : postFor(p, seo, $('seoTitle').value) });
    else addPost({ title, platforms, at, text: $('postText').value.trim() });
  } catch { return status('Hindi ma-save ang schedule sa browser na ito.', true); }
  status('Naka-schedule na. Makikita ito sa Opisina ng mga bot. I-download din ang video bago ang oras na iyon.');
});

/* revise bot */
const REVISE_FIELDS = [...TEMPLATE_FIELDS, 'size', 'position', 'aspect', 'introText', 'outroText', 'volume', 'musicVolume'];
let beforeRevise = null;
const stateNow = () => ({
  seconds: Number(player.duration.toFixed(1)),
  clips: clips.length,
  ...Object.fromEntries(['size', 'position', ...TONES, 'musicVolume', 'volume'].map((id) => [id === 'size' ? 'captionSize' : id === 'position' ? 'captionPosition' : id === 'volume' ? 'clipVolume' : id, Number($(id).value)])),
  ...Object.fromEntries(['filter', 'effect', 'transition', 'bar', 'aspect', 'introText', 'outroText'].map((id) => [id, $(id).value])),
  captionStyle: styleOf(style).name,
  music: music?.name || 'none',
  texts: texts.map((t) => t.text).slice(0, 20),
  soundEffects: sounds.length,
  captions: captions.map((c) => [Number(c[0].start.toFixed(1)), textOf(c)]).slice(0, 250),
});
// For the Live editor, which has its own way to carry out the tools. where: what is chosen and where the line is.
async function askRevise(wish, tools, where) {
  const now = stateNow();
  let room = 5000; // letters of the captions; the free AI takes a limited message
  now.captions = now.captions.filter(([, text]) => { room -= text.length + 8; return room > 0; });
  now.clipTimes = clips.map((c, i) => [Number(startOf(clips, i).toFixed(1)), Number((startOf(clips, i) + lengthOf(c)).toFixed(1))]).slice(0, 60);
  // A simple order is read here, so that the free AI is kept for the difficult ones. Two cuts in one order go to the AI, because the first one moves the second.
  const quick = quickOrder(wish, { ...now, ...where, captions, speed: clips.find((c) => c.kind !== 'image')?.speed || 1 });
  const known = quick.tools.length || quick.actions.length || quick.cannot;
  if (known && !quick.left.length && !(quick.tools.length && quick.actions.some((a) => ['cut', 'cutSilence', 'speed'].includes(a.action)))) return quick;
  try {
    return await (await api('edit', 'application/json', JSON.stringify({ wish, now: { ...now, ...where }, tools }))).json();
  } catch (error) {
    if (!(quick.tools.length || quick.actions.length) || error.status === 401) throw error;
    return { ...quick, cannot: `${quick.cannot} Hindi pa nagawa: ${quick.left.join(', ')}. ${error.message}`.trim() }; // what was understood is done anyway
  }
}
async function reviseNow(steps) {
  const did = [];
  for (const step of checkSteps(steps, player.duration)) {
    did.push(await REVISE[step.action](step));
    commit();
  }
  if (did.length) { saveSettings(); resizeCanvas(); scheduleSave(); }
  return did;
}
const looksNow = () => rememberLook(REVISE_FIELDS);
// Every action returns what it did, in words for the user.
const REVISE = {
  template: async ({ text }) => { const t = TEMPLATES.find((x) => x.id === text); await applyTemplate(t); return `Template: ${t.name}`; },
  captionStyle: ({ text, find }) => { chooseStyle(readableStyle(text, find, [])); return `Estilo ng captions: ${styleOf(style).name}`; },
  captionSize: ({ number }) => { $('size').value = number; return `Laki ng captions: ${number}`; },
  captionPosition: ({ number }) => { $('position').value = number; return `Puwesto ng captions: ${number}`; },
  fixCaption: ({ find, text }) => {
    const fixed = fixWords(captions, find, text);
    captions = fixed.captions;
    return fixed.count ? `"${find}" → "${text}" (${fixed.count})` : `Walang nakitang "${find}" sa captions`;
  },
  removeCaptions: () => { captions = []; rig = { ...rig, second: undefined }; return 'Inalis ang captions'; },
  music: async ({ text }) => {
    if (text === 'none') { if (music) removeMusic(); return 'Inalis ang musika'; }
    await setupAudio();
    await makeMusic(freshTrack(text));
    return `Musika: ${music.name}`;
  },
  musicVolume: ({ number }) => { setLevel('musicVolume', number); return `Lakas ng musika: ${number}%`; },
  clipVolume: ({ number }) => { setLevel('volume', number); return `Lakas ng clips: ${number}%`; },
  speed: ({ number }) => { setClips(clips.map((c) => (c.kind === 'image' ? c : { ...c, speed: number })), 0); return `Bilis: ${number}x`; },
  cut: ({ from, to }) => {
    let next = splitAt(clips, to, newId());
    next = splitAt(next, from, newId());
    const kept = next.filter((c, i) => { const middle = startOf(next, i) + lengthOf(c) / 2; return middle < from || middle > to; });
    if (!kept.length || kept.length === next.length) return `Hindi naputol ang ${from.toFixed(1)}s hanggang ${to.toFixed(1)}s`;
    setClips(kept, 0);
    return `Pinutol ang ${from.toFixed(1)}s hanggang ${to.toFixed(1)}s`;
  },
  cutSilence: async () => { await cutSilence(); return 'Tinanggal ang mga patlang'; },
  addText: ({ text, from, to, number }) => {
    texts = [...texts, { text: text.trim().slice(0, 120), start: from, end: to, y: Math.min(95, Math.max(5, number || 25)), size: 10, color: '#ffffff' }];
    return `Idinagdag ang text: ${text.trim()}`;
  },
  intro: ({ text }) => { $('introText').value = text.trim().slice(0, 80); return text.trim() ? `Pamagat sa simula: ${text.trim()}` : 'Inalis ang pamagat sa simula'; },
  outro: ({ text }) => { $('outroText').value = text.trim().slice(0, 80); return text.trim() ? `Text sa dulo: ${text.trim()}` : 'Inalis ang text sa dulo'; },
  removeTexts: () => { texts = []; return 'Inalis ang mga text'; },
  removeSounds: () => { sounds = []; return 'Inalis ang mga sound effect'; },
};
const SETTING_NAMES = { filter: 'Filter', effect: 'Effect', brightness: 'Liwanag', contrast: 'Contrast', saturate: 'Tingkad', transition: 'Transition', bar: 'Progress bar', aspect: 'Hugis' };
for (const [id, name] of Object.entries(SETTING_NAMES)) {
  REVISE[id] = ({ text, number }) => {
    if ($(id).tagName === 'SELECT') $(id).value = text; else $(id).value = number;
    return `${name}: ${$(id).tagName === 'SELECT' ? $(id).selectedOptions[0].textContent : number}`;
  };
}
$('revise').addEventListener('click', async () => {
  const wish = $('wish').value.trim();
  if (!wish) return status('Isulat muna kung ano ang gusto mong baguhin.', true);
  if (clips.length && !busy) { // a plain order for a skill ("lagyan mo ng apoy sa kamay ko") needs no AI
    const { clausesIn } = await import('./skill-say.js'); const told = clausesIn(wish);
    if (told.length && told.every((c) => c.length && c.every((o) => o.sure))) { const before = { look: rememberLook(REVISE_FIELDS), snapshot }; const { obey, ordersIn } = await import('./skill-obey.js'); await working(async () => { const { did, missed } = await obey(window.studio, ordersIn(wish), { now: player.time, tell: status }); commit(); if (did.length) { beforeRevise = before; $('reviseUndo').hidden = false; $('wish').value = ''; } $('revised').replaceChildren(...[...did, ...missed.map((m) => `Hindi nailagay: ${m}`)].map((text) => Object.assign(document.createElement('li'), { textContent: text }))); status(did.length ? 'Nailagay na. I-play para makita.' : missed.join(', '), !did.length); }); return; }
  }
  if (!await passwordReady()) return;
  const tools = window === window.parent && await toolsHere();
  if (tools) { // on the page itself the AI can use the 823 tools too
    const before = { look: rememberLook(REVISE_FIELDS), snapshot };
    if (await tools.order(wish)) { beforeRevise = before; $('reviseUndo').hidden = false; }
    return;
  }
  await working(async () => {
    player.pause();
    status('Iniisip ng Revise bot ang gagawin…');
    const { steps, cannot } = await (await api('edit', 'application/json', JSON.stringify({ wish, now: stateNow() }))).json();
    const before = { look: rememberLook(REVISE_FIELDS), snapshot };
    const todo = checkSteps(steps, player.duration);
    const did = [];
    try {
      for (const step of todo) {
        did.push(await REVISE[step.action](step));
        commit(); // the next step may move what this one changed
      }
    } finally {
      if (did.length) {
        beforeRevise = before;
        $('reviseUndo').hidden = false;
        saveSettings();
        resizeCanvas();
        scheduleSave();
      }
    }
    if (cannot.trim()) did.push(`Hindi ko nagawa: ${cannot.trim()}`);
    $('revised').replaceChildren(...did.map((text) => Object.assign(document.createElement('li'), { textContent: text })));
    if (!todo.length) return status(cannot.trim() ? 'Hindi pa kaya ng Revise bot ang hiling na ito. Tingnan ang paliwanag.' : 'Walang nabago. Linawin ang gusto mong baguhin.', true);
    $('wish').value = '';
    status('Tapos na ang revise. I-play para makita.');
  });
});
for (const b of $('wishIdeas').children) b.addEventListener('click', () => { $('wish').value = b.textContent; $('revise').click(); });
$('reviseUndo').addEventListener('click', () => working(async () => {
  const { look, snapshot: old } = beforeRevise;
  player.pause();
  if (snapshot !== old) {
    ({ clips, captions, captionsFrom, texts, sounds, overlays = [], passed = {}, rig = {} } = JSON.parse(old));
    applyLevels();
    player.setClips(clips, 0);
  }
  restoreLook(look);
  commit();
  beforeRevise = null;
  $('reviseUndo').hidden = true;
  $('revised').replaceChildren();
  status('Naibalik ang video bago ang revise.');
}));

/* short clips from a long video */
const SHORTS_KEPT = 'editor-shorts'; // the last answer, so that several branches of nodes get different clips from one question
function useShort({ start, end }) {
  let next = splitAt(clips, end, newId());
  next = splitAt(next, start, newId());
  const kept = next.filter((c, i) => { const middle = startOf(next, i) + lengthOf(c) / 2; return middle > start && middle < end; });
  if (!kept.length) throw new Error('Hindi naputol ang video. Hanapin ulit ang mga bahagi.');
  $('shorts').replaceChildren(); // their times are those of the whole video
  setClips(kept, 0);
  status('Short clip na ang video. Mababawi ito sa I-undo.');
}
async function findShorts() {
  if (!captions.length) throw new Error('Gumawa muna ng captions para malaman ng AI ang laman ng video.');
  const seconds = Number($('shortSeconds').value);
  $('shorts').replaceChildren();
  if (player.duration <= seconds * 1.2) return status(`Maikli na ang video (${clock(player.duration)}).`);
  status('Hinahanap ng AI ang magagandang bahagi…');
  const parts = partsOf(captions);
  const question = JSON.stringify({ parts: parts.map(({ start, text }) => ({ start, text })), seconds });
  let kept = null;
  try { kept = JSON.parse(sessionStorage.getItem(SHORTS_KEPT)); } catch { /* ask again */ }
  let answer = kept?.question === question ? kept.answer : null;
  let simple = false;
  if (!answer) {
    try {
      answer = await (await api('edit', 'application/json', question)).json();
      try { sessionStorage.setItem(SHORTS_KEPT, JSON.stringify({ question, answer })); } catch { /* too long to keep */ }
    } catch (error) {
      if (![429, 503].includes(error.status)) throw error;
      simple = true;
    }
  }
  const found = shortsFrom(answer, parts, seconds, player.duration);
  $('shorts').replaceChildren(...found.map((s) => {
    const li = document.createElement('li');
    const about = Object.assign(document.createElement('p'), { textContent: `${clock(s.start)} hanggang ${clock(s.end)}: ${s.title}` });
    const actions = Object.assign(document.createElement('div'), { className: 'actions' });
    const look = Object.assign(document.createElement('button'), { type: 'button', textContent: 'Tingnan' });
    look.addEventListener('click', () => { player.pause(); player.seek(s.start); });
    const use = Object.assign(document.createElement('button'), { type: 'button', textContent: 'Gawing short' });
    use.addEventListener('click', () => working(async () => useShort(s)));
    actions.append(look, use);
    li.append(about, actions);
    return li;
  }));
  return status(!found.length ? 'Walang nahanap na bahagi na sapat ang haba.' : simple ? 'Ubos ang libreng AI, kaya pinili ang mga bahaging pinakamaraming sinasabi.' : `${found.length} bahagi ang nahanap. Tingnan muna bago gamitin.`);
}
$('findShorts').addEventListener('click', async () => { if (await passwordReady()) await working(findShorts); });

/* b-roll bot */
let shot = null; // the moment that gets the file being picked
const placeShot = (file, s) => placeOverlay(file, {
  start: s.start, end: Math.min(player.duration, s.start + s.seconds), y: 50, size: 100, tall: 100, enter: 'fade',
});
$('broll').addEventListener('click', async () => {
  if (!captions.length) return status('Gumawa muna ng captions para malaman ng bot ang laman ng video.', true);
  if (!await passwordReady()) return;
  await working(async () => {
    status('Naghahanap ng lugar para sa B-roll…');
    const video = captions.map((c) => `${c[0].start.toFixed(1)} ${textOf(c)}`).join('\n').slice(0, 7000);
    const { shots, freePictures } = await (await api('post', 'application/json', JSON.stringify({ kind: 'bot', bot: 'broll', to: 'tl', video }))).json();
    const good = shots.filter((s) => s.start >= 0 && s.start < player.duration - 0.5).map((s) => ({ ...s, seconds: Math.min(6, Math.max(1, s.seconds)) }));
    $('shots').replaceChildren(...good.map((s) => {
      const li = document.createElement('li');
      const about = document.createElement('p');
      about.textContent = `${clock(s.start)}, ${s.seconds} segundo: ${s.why}`;
      const actions = document.createElement('div');
      actions.className = 'actions';
      const button = (text, action) => {
        const el = Object.assign(document.createElement('button'), { type: 'button', textContent: text });
        el.addEventListener('click', action);
        actions.append(el);
      };
      button('Tingnan', () => { player.pause(); player.seek(s.start); });
      button('Pumili ng file', () => { shot = s; $('shotFile').click(); });
      if (freePictures || falKey()) {
        button(freePictures ? 'Gawin ng AI (libre)' : `Gawin ng AI (${dollars(PRICE.image)})`, async () => {
          if (!await passwordReady()) return;
          let blob;
          await working(async () => {
            status('Ginagawa ang larawan…');
            const shape = canvas.width > canvas.height ? '16:9' : canvas.width === canvas.height ? '1:1' : '9:16';
            blob = await (await api('picture', 'application/json', JSON.stringify({ prompt: s.picture, style: 'photo', shape }))).blob();
          });
          if (blob) await placeShot(new File([blob], `B-roll: ${s.find}`, { type: blob.type }), s);
        });
      }
      const search = Object.assign(document.createElement('a'), {
        className: 'button', textContent: 'Hanapin sa Pexels', target: '_blank', rel: 'noopener', href: `https://www.pexels.com/search/${encodeURIComponent(s.find)}/`,
      });
      actions.append(search);
      li.append(about, actions);
      return li;
    }));
    status(good.length ? `${good.length} lugar ang nahanap para sa B-roll.` : 'Walang nahanap na bagay na lugar.');
  });
});
$('shotFile').addEventListener('change', () => {
  const file = $('shotFile').files[0];
  $('shotFile').value = '';
  if (file) placeShot(file, shot);
});

/* ---------- AI editor ---------- */

let plan = null; // the last plan of the AI

async function makePlan(graphics = false) {
  if (!captions.length) throw new Error('Gumawa muna ng captions para malaman ng AI ang laman ng video.');
  status('Pinaplano ng AI ang edit…');
  const lines = captions.slice(0, 600).map((c) => ({ start: c[0].start, text: textOf(c) }));
  const ask = async () => (await api('edit', 'application/json', JSON.stringify({ lines, to: $('flowPost').value || 'same', ...(graphics && { graphics }) }))).json();
  try {
    plan = await ask().catch(async (error) => {
      if (error.status !== 429) throw error;
      status('Naabot ang limit ng libreng AI. Magpapatuloy pagkalipas ng isang minuto…');
      await new Promise((resolve) => { setTimeout(resolve, 61000); });
      return ask();
    });
  } catch (error) { // no free AI left: plain rules still make a good edit
    if (![429, 503].includes(error.status)) throw error;
    plan = simplePlan(lines);
    document.documentElement.dataset.simple = '1';
  }
  if (graphics) {
    plan.graphics = checkFacts(plan.graphics || [], captions.length);
    if (!plan.graphics.length) plan.graphics = simpleFacts(lines);
  }
  plan = dress(plan, $('flowLook').value);
  plan.thumbnail.time = captions[plan.thumbnail.line]?.[0].start ?? player.duration / 3;
}

// The usual colour of the footage where the captions are, at eight moments.
async function captionColours() {
  const colors = [];
  await withPictures(async (mediaAt) => {
    const ctx = smallCanvas();
    for (let i = 0; i < 8; i++) {
      const time = ((i + 0.5) / 8) * player.duration;
      drawThumbnail(ctx, await mediaAt(time), sceneAt(time), '');
      const { width, height } = ctx.canvas;
      const { data } = ctx.getImageData(0, Math.round(height * 0.6), width, Math.round(height * 0.25)); // where captions are
      const sum = [0, 0, 0];
      for (let j = 0; j < data.length; j += 4) for (let k = 0; k < 3; k++) sum[k] += data[j + k];
      colors.push(sum.map((n) => n / (data.length / 4)));
    }
  });
  return colors;
}
async function autoEdit() {
  await makePlan();
  const result = applyPlan(plan, clips, captions, newId);
  const colors = await captionColours();
  chooseStyle(readableStyle(plan.design, plan.palette, colors));
  if (plan.hook.trim() && !texts.length && !$('introText').value.trim()) {
    texts = [{ text: plan.hook.trim(), start: 0, end: Math.min(3, player.duration), y: 20, size: 11, color: '#ffffff' }];
  }
  sounds = [...sounds, ...result.sounds].sort((a, b) => a.start - b.start);
  passed = { ...passed, effects: 'done' };
  setClips(result.clips, 0);
  status(`Naglagay ang AI ng ${result.moments.length} galaw at ${result.sounds.length} sound effect. Puwede itong i-undo.`);
}
$('autoEdit').addEventListener('click', async () => { if (await passwordReady()) await working(autoEdit); });

function smallCanvas() {
  const small = document.createElement('canvas');
  small.width = 96;
  small.height = Math.max(1, Math.round((96 * canvas.height) / canvas.width));
  return small.getContext('2d', { willReadFrequently: true });
}

// Prefers pictures that are sharp, colourful and full of contrast, not dark or in the middle of a fade.
function rate(ctx) {
  const { width, height } = ctx.canvas;
  const { data } = ctx.getImageData(0, 0, width, height);
  let light = 0;
  let color = 0;
  let detail = 0;
  let squares = 0;
  const luma = (i) => 0.3 * data[i] + 0.59 * data[i + 1] + 0.11 * data[i + 2];
  for (let i = 0; i < data.length - 4; i += 4) {
    light += luma(i);
    squares += luma(i) ** 2;
    color += Math.max(data[i], data[i + 1], data[i + 2]) - Math.min(data[i], data[i + 1], data[i + 2]);
    detail += Math.abs(luma(i) - luma(i + 4));
  }
  const n = data.length / 4;
  const contrast = Math.sqrt(Math.max(0, squares / n - (light / n) ** 2));
  return contrast + color / n / 2 + (detail / n) * 3 - Math.abs(light / n - 120) / 3;
}

// Calls use(mediaAt), where mediaAt(time) gives the picture of the timeline at that time without moving the preview.
async function withPictures(use) {
  const video = document.createElement('video');
  video.muted = true;
  video.playsInline = true;
  video.preload = 'auto';
  let loaded = null;
  const mediaAt = async (time) => {
    window.studio.signal?.throwIfAborted();
    const { index, start, source } = locate(clips, time);
    const clip = clips[index];
    const from = sources.get(clip.src);
    const media = { clip: { ...clip, keys: [] }, zoom: 1, index, elapsed: time - start, left: 9, first: true, last: true, w: from.w, h: from.h };
    if (clip.kind === 'image') return { ...media, el: from.image, stamp: 0 };
    const event = (name) => new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('Hindi mabasa ang larawan mula sa video.')), 15000);
      video.addEventListener(name, () => { clearTimeout(timer); resolve(); }, { once: true });
    });
    if (loaded !== clip.src) {
      const ready = event('loadeddata');
      video.src = from.url;
      await ready;
      loaded = clip.src;
    }
    const seeked = event('seeked');
    video.currentTime = Math.max(0.001, source);
    await seeked;
    return { ...media, el: video, stamp: `t${source}`, w: video.videoWidth, h: video.videoHeight };
  };
  try {
    await use(mediaAt);
  } finally {
    video.removeAttribute('src');
    video.load();
  }
}

// Lets the AI choose from numbered pictures; without an answer the first one, which has the highest score, is used.
async function pickPicture(times, mediaAt) {
  if (times.length < 2) return times[0];
  const portrait = canvas.height > canvas.width;
  const w = portrait ? 240 : 400;
  const h = Math.round((w * canvas.height) / canvas.width);
  const columns = Math.min(times.length, portrait ? 5 : 3);
  const sheet = document.createElement('canvas');
  sheet.width = columns * w;
  sheet.height = Math.ceil(times.length / columns) * h;
  const ctx = sheet.getContext('2d');
  const one = document.createElement('canvas');
  one.width = w;
  one.height = h;
  for (const [i, time] of times.entries()) {
    drawThumbnail(one.getContext('2d'), await mediaAt(time), sceneAt(time), '');
    const [x, y] = [(i % columns) * w, Math.floor(i / columns) * h];
    ctx.drawImage(one, x, y);
    ctx.fillStyle = '#000000';
    ctx.fillRect(x, y, 56, 48);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 36px Archivo, sans-serif';
    ctx.fillText(String(i + 1), x + 14, y + 37);
  }
  try {
    const body = JSON.stringify({ image: sheet.toDataURL('image/jpeg', 0.8), text: plan.thumbnail.text.slice(0, 200), count: times.length });
    return times[(await (await api('pick', 'application/json', body)).json()).pick - 1];
  } catch (error) {
    console.warn(error);
    return times[0];
  }
}

let drawnScenes = []; // of the AI video that was put here, for its thumbnail
async function makeThumbnail() {
  if (!plan) await makePlan();
  const wish = $('thumbWish').value.trim();
  const said = captions.map(textOf).join(' ');
  if ($('thumbHow').value !== 'frame' && (said || wish)) { // without words there is nothing to design it from
    const signal = window.studio.signal;
    const { blob, note } = await makeCover({
      said, wish, how: $('thumbHow').value, to: $('flowPost').value || 'tl', size: full, scenes: drawnScenes, spare: plan.thumbnail.text || plan.hook, signal, password: $('password').value,
      askAi: async (values) => (await api('post', 'application/json', JSON.stringify(values))).json(), onSay: (say) => status(`${say}…`),
    });
    return offerThumbnail(blob, note);
  }
  status('Gumagawa ng thumbnail…');
  await loadFont($('font').value);
  await loadTextFonts();
  const surface = document.createElement('canvas');
  [surface.width, surface.height] = full;
  // Look around the line the AI chose and at the other strong moments, but not at the ending.
  const last = player.duration * 0.85;
  const near = Array.from({ length: 8 }, (_, i) => plan.thumbnail.time + (i - 1) * 0.5);
  const strong = plan.moments.flatMap((m) => (captions[m.line] ? [captions[m.line][0].start + 0.5, captions[m.line][0].start + 1.3] : []));
  const times = [...near, ...strong].map((t) => Math.max(0, t)).filter((t) => t <= last).slice(0, 40);
  await withPictures(async (mediaAt) => {
    const ctx = smallCanvas();
    const rated = [];
    for (const time of times.length ? times : [player.duration / 3]) {
      drawThumbnail(ctx, await mediaAt(time), sceneAt(time), '');
      rated.push({ time, score: rate(ctx) + (near.includes(time) ? 8 : 0) });
    }
    // Keep the nine best that are not almost the same moment, and let the AI look at them.
    const best = [];
    for (const r of rated.sort((x, y) => y.score - x.score)) {
      if (best.length < 9 && best.every((b) => Math.abs(b.time - r.time) >= 0.7)) best.push(r);
    }
    const time = await pickPicture(best.map((b) => b.time), mediaAt);
    drawThumbnail(surface.getContext('2d'), await mediaAt(time), sceneAt(time), plan.thumbnail.text);
  });
  const blob = await new Promise((resolve) => { surface.toBlob(resolve, 'image/jpeg', 0.92); });
  if (!blob) throw new Error('Hindi nagawa ang thumbnail. Subukan ulit.');
  return offerThumbnail(blob);
}
function offerThumbnail(blob, note = '') {
  URL.revokeObjectURL($('thumbDownload').href);
  $('thumbDownload').href = $('thumbPreview').src = URL.createObjectURL(blob);
  $('thumbDownload').download = `${baseName()}-thumbnail.jpg`;
  $('thumbInfo').hidden = false;
  status(`Tapos na ang thumbnail.${note ? ` ${note}.` : ''}`);
}
$('autoThumbnail').addEventListener('click', async () => { if (await passwordReady()) { plan = null; await working(makeThumbnail); } });

/* ---------- workflow ---------- */

let stopFlow = null;

/* ---------- the brand ---------- */

let brand = null;
const brandKnown = readBrand().then((kept) => {
  brand = kept;
  $('flowBrandRow').hidden = !brand;
  $('flowBrand').checked = Boolean(brand?.auto);
});
const brandDesk = { $, async give(_, file) { await setLogo(file, file.name); await keep('logo', file); scheduleSave(); } };
async function putBrand() {
  status('Inilalagay ang tatak…');
  await applyBrand(window.studio, brandDesk, brand, true);
}

$('runFlow').addEventListener('click', async () => {
  if (stopFlow) return stopFlow();
  if (busy) return;
  const to = $('flowTranslate').value;
  const post = $('flowPost').value;
  let silent = false; // nobody speaks in this video
  const steps = []; // [name, task, reason to skip it]
  if ($('flowCut').checked) {
    steps.push(['Tanggalin ang mga patlang', cutSilence, voice && 'may voiceover na, mawawala ito sa tiyempo']);
  }
  const keep = captions.length > 0 && 'may captions na';
  if ($('flowCaptions').checked) {
    steps.push(['Gumawa ng captions', async () => {
      try {
        await makeCaptions();
      } catch (error) { // music or scenery: cut, music, thumbnail and export still make sense
        if (!error.silent) throw error;
        silent = true;
        document.documentElement.dataset.silent = '1';
        plan = { music: 'kuwento', hook: '', moments: [], thumbnail: { line: 0, text: '', time: player.duration / 3 } };
      }
    }, keep]);
    if (to) steps.push(['Isalin ang captions', () => translate(to), keep]);
  }
  if ($('flowEffects').checked) {
    const edited = (sounds.some((s) => s.by !== 'thrill') || clips.some(moves)) && 'may effects na';
    steps.push(['Maglagay ng effects, galaw at tunog', autoEdit, edited]);
  }
  const track = $('flowMusic').value;
  if (track) {
    steps.push(['Maglagay ng background music', async () => {
      status('Ginagawa ang musika…');
      await setupAudio();
      await paintedOnce();
      await makeMusic(freshTrack(track === 'ai' ? plan?.music || 'kuwento' : track));
    }, music && 'may musika na']);
  }
  if ($('flowThumbnail').checked) steps.push(['Gumawa ng thumbnail', makeThumbnail]);
  if (post) {
    steps.push(['Gumawa ng title at hashtags', async () => {
      try {
        await makePost(post);
      } catch (error) { // out of free AI: a finished video with a simple title is better than no video
        if (![429, 503].includes(error.status) || !plan) throw error;
        $('postText').value = `${plan.hook || plan.thumbnail.text}\n\n${captions.slice(0, 4).map(textOf).join(' ')}`;
        $('postInfo').hidden = false;
        document.documentElement.dataset.simple = '1';
        status('Simpleng title muna ang nilagay dahil ubos na ang libreng AI.');
      }
    }]);
  }
  await brandKnown;
  if (brand && $('flowBrand').checked) {
    steps.push(['Ilagay ang tatak', () => putBrand().catch((error) => { // the video is worth more than the brand
      console.warn(error);
      status('Hindi nailagay ang tatak.');
    }), isBranded(window.studio) && 'may tatak na']);
  }
  const exporting = $('flowExport').checked;
  if (!steps.length && !exporting) return status('Pumili muna ng kahit isang hakbang.', true);
  if (steps.some(([name, task, skip]) => task !== cutSilence && !skip && !['Maglagay ng background music', 'Ilagay ang tatak'].includes(name)) && !await passwordReady()) return;

  const rows = [...steps.map(([name]) => name), ...(exporting ? ['I-export ang video'] : [])].map((name) => {
    const li = document.createElement('li');
    li.textContent = name;
    return li;
  });
  const mark = (row, result) => { row.textContent += `: ${result}`; };
  $('flowSteps').replaceChildren(...rows);

  let stopped = false;
  let finished = false;
  await working(async () => {
    stopFlow = () => { stopped = true; $('runFlow').disabled = true; };
    $('runFlow').textContent = 'Itigil ang workflow';
    let row;
    try {
      for (const [i, [, task, skip]] of steps.entries()) {
        if (stopped) break;
        row = rows[i];
        if (skip) { mark(row, `nilaktawan (${skip})`); continue; }
        if (silent && /captions|effects|title/.test(steps[i][0])) { mark(row, 'nilaktawan (walang nagsasalita)'); continue; }
        await task();
        mark(row, 'tapos');
      }
      finished = !stopped;
      status(stopped ? 'Itinigil ang workflow. Nanatili ang mga natapos na hakbang.' : 'Tapos na ang workflow. Basahin muna ang captions at title bago i-post.');
    } catch (error) {
      mark(row, 'hindi natuloy');
      throw error;
    } finally {
      stopFlow = null;
      $('runFlow').disabled = false;
      $('runFlow').textContent = 'Simulan ang workflow';
    }
  });
  if (!finished || !exporting) return;
  mark(rows.at(-1), 'nasa Export tab');
  openTab($('tab-export'));
  $('export').click();
});

/* ---------- what is ready to take ---------- */

// Everything that changes how the exported video looks or sounds.
function projectKey() {
  return JSON.stringify([
    clips, captions, texts, sounds, overlays, style, rig,
    [...FIELDS, ...LEVELS].filter((id) => id !== 'script').map((id) => $(id).value),
    saved.filter((el) => !/^(flow|language$)/.test(el.id)).map((el) => (el.type === 'checkbox' ? el.checked : el.value)),
    voice && [voice.name, voice.start, voice.buffer.duration, voice.effect], music && [music.name, music.buffer.duration], logo?.name, backdrop?.name,
  ]);
}
const pass = (id, how) => { passed = { ...passed, [id]: how }; commit(); };
function show(tab, id) {
  openTab($(tab));
  deskReveal($(id));
  const place = $(id).closest('section') || $(id);
  place.scrollIntoView({ block: 'start' });
}
const press = (id) => $(id).click();
const hasPost = () => $('postText').value.trim() !== '';
const isExported = () => Boolean(exported) && exportedKey === projectKey();
const approve = () => {
  pass('captions', 'done');
  status('Inaprubahan ang captions.');
};
$('approveCaptions').addEventListener('click', approve);

renderGets = () => {
  $('approveCaptions').hidden = !captions.length || passed.captions === 'done';
  $('getVideo').disabled = !isExported();
  $('getSrt').disabled = !captions.length;
  $('getThumbnail').disabled = $('thumbInfo').hidden;
  $('getPost').disabled = !hasPost();
};
renderGets();
for (const [id, target] of [['getVideo', 'download'], ['getSrt', 'srt'], ['getThumbnail', 'thumbDownload'], ['getPost', 'copyPost']]) $(id).addEventListener('click', () => press(target));
for (const el of [...saved, $('postText')]) el.addEventListener('change', () => renderGets());

/* ---------- export ---------- */

function clearDownload() {
  if (downloadUrl) URL.revokeObjectURL(downloadUrl);
  downloadUrl = null;
  exported = null;
  $('download').hidden = true;
  $('phoneDone').hidden = true;
  $('share').hidden = true;
  $('upload').hidden = true;
}

function offerDownload(blob, note = '') {
  const extension = blob.type.includes('mp4') ? 'mp4' : 'webm';
  const name = `${baseName()}-edited.${extension}`;
  downloadUrl = URL.createObjectURL(blob);
  $('download').href = downloadUrl;
  $('download').download = name;
  $('download').textContent = `I-download (${extension.toUpperCase()}, ${(blob.size / 1e6).toFixed(1)} MB)`;
  $('download').dataset.place = blob.place || ''; // the app has put it in the Gallery itself
  $('download').hidden = false;
  $('phoneDone').hidden = false;
  exported = new File([blob], name, { type: blob.type.split(';')[0] });
  $('share').hidden = !navigator.canShare?.({ files: [exported] });
  $('upload').hidden = false;
  import('./edit-told.js').then((m) => m.tellEdit(blob, name, 'Editor'));
  renderGets();
  deskReveal($('download'));
  $('download').scrollIntoView({ block: 'nearest' });
  status(blob.place ? `Tapos na. Naka-save na sa ${blob.place}.${note}` : `Tapos na ang export. Pindutin ang I-download.${note}`);
}

function showProgress(part) {
  $('progress').value = part;
  status(`Ini-export… ${Math.round(part * 100)}%`);
}

// While a video is made a mark stays behind. When the page finds it later without a running export, the browser had to stop.
const MARK = 'editor-exporting';
const mark = (on) => { try { if (on) localStorage.setItem(MARK, '1'); else localStorage.removeItem(MARK); } catch { /* blocked */ } };
let marked = false;
addEventListener('pagehide', () => { if (marked) mark(false); }); // closed by a person
navigator.locks?.request('editor-export', { ifAvailable: true }, (lock) => {
  if (!lock || !localStorage.getItem(MARK)) return;
  mark(false); const size = Number($('exportSize').value); if (size <= 720) return;
  let cut = {}; try { cut = JSON.parse(localStorage.getItem('export-cut')) || {}; } catch { /* the first time */ } cut = { size, n: cut.size === size && Date.now() - cut.at < 864e5 ? cut.n + 1 : 1, at: Date.now() }; try { localStorage.setItem('export-cut', JSON.stringify(cut)); } catch { /* blocked */ }
  if (size <= 1080 && cut.n < 2) return; // once may be a telephone that was put away; twice it is too much for it
  const less = { 2160: 1440, 1440: 1080 }[size] || 720; $('exportSize').value = String(less);
  saveSettings();
  document.documentElement.dataset.lighter = '1';
  status(`Naputol ang huling export, kaya ginawa kong ${less}p ang linaw para mas magaan. Mababago ito sa Export.`);
}).catch(() => {});
const whileMarked = (work) => {
  const run = async () => { mark(marked = true); try { return await work(); } finally { mark(marked = false); } };
  return navigator.locks ? navigator.locks.request('editor-export', { mode: 'shared' }, run) : run();
};

// Returns true when the export was finished or cancelled, false when the real-time export is needed.
async function exportFast() {
  let stop = false;
  if (texts.some((t) => t.behind) || clips.some((c) => c.cut === 'person')) await loadPerson().catch(() => {}); // the first frames need it too
  let lock = null;
  let shown = -1;
  stopFast = () => { stop = true; };
  $('export').textContent = 'Itigil ang export';
  $('progress').hidden = false;
  $('progress').value = 0;
  const size = Number($('exportSize').value);
  const fps = Number($('exportFps').value) || 30;
  const make = (short, gentle) => {
    const surface = document.createElement('canvas'); // the preview keeps its own canvas
    const times = short / 1080;
    surface.width = Math.round((full[0] * times) / 2) * 2;
    surface.height = Math.round((full[1] * times) / 2) * 2;
    const surfaceCtx = surface.getContext('2d');
    canvas.exporting = surface; // the bot office shows it while it is made
    shown = -1;
    const given = {
      clips,
      sources,
      voice,
      music: isOff('music') ? null : music,
      song: rig.song,
      sounds: mixedSounds(),
      overlays: isOff('overlays') ? [] : overlays,
      talk: talking(),
      levels: Object.fromEntries(LEVELS.map((id) => [id, level(id)])),
      canvas: surface,
      fps,
      gentle,
      paint: (media, time, shown, on = surfaceCtx) => drawFrame(on, media, { ...sceneAt(time), overlays: shown }),
      bitrate: Math.round(Number($('quality').value) * 1e6 * times ** 1.5),
      cancelled: () => stop,
      onProgress: (part) => {
        const percent = Math.min(99, Math.floor(part * 100));
        if (percent !== shown) showProgress((shown = percent) / 100);
      },
    };
    return inApp ? inApp(given) : fastExport(given);
  };
  // The app of Android makes the video itself, also while another app is open. What it cannot do, the page does as before.
  let inApp = null;
  if (window.eksenaApp?.film && player.duration > 1) {
    const { nativeExport, NotNative } = await import('./film-native.js');
    inApp = async (given) => {
      try { return await nativeExport(window.eksenaApp, { ...given, name: `${baseName()}-edited.mp4`, seam: (clip) => ((clip.transition || $('transition').value) === 'none' ? 0 : Number($('transitionSeconds').value) || 0) }); } catch (error) {
        if (stop) return null; console.info('Not made by the app itself:', error.message); if (!(error instanceof NotNative)) console.warn(error); inApp = null; return fastExport(given);
      }
    };
  }
  try {
    lock = await navigator.wakeLock?.request('screen').catch(() => null);
    let blob;
    let note = '';
    // One step down at a time, so that a device that cannot make 4K still gives the clearest it can.
    const tries = [[size, false], ...[1440, 1080].filter((n) => n < size).map((n) => [n, false]), ...(size >= 1080 ? [[1080, true]] : []), ...[720, 540].filter((n) => n < size).map((n) => [n, true])];
    for (let i = 0; ; i++) {
      const [now, gentle] = tries[i];
      try { blob = await whileMarked(() => make(now, gentle)); if (now !== size) note = ` Ginawang ${now}p dahil hindi kinaya ng device ang ${size}p.`; break; } catch (error) {
        if (stop || (error instanceof Unsupported && error.message !== 'H.264') || i === tries.length - 1) throw error;
        console.warn(`Export again after ${now}:`, error); status(`Hindi kinaya ang ${now}p. Inuulit sa ${tries[i + 1][0]}p…`);
      }
    }
    if (blob) offerDownload(blob, note); else status('Itinigil ang export.');
    return true;
  } catch (error) {
    console.info('Fast export not available:', error);
    if (stop) { status('Itinigil ang export.'); return true; }
    if (!(error instanceof Unsupported)) console.warn(error);
    return false;
  } finally {
    lock?.release().catch(() => {});
    stopFast = null;
    canvas.exporting = null;
    $('progress').hidden = true;
    $('export').textContent = 'I-export ang video';
  }
}

function finishExport() {
  if (recorder && recorder.state !== 'inactive') recorder.stop();
}

function cleanUpExport(stream, destination) {
  stream.getTracks().forEach((t) => t.stop());
  audio.limiter.disconnect(destination);
  audio.speakers.gain.value = 1;
  recorder = null;
  setBusy(false);
  $('progress').hidden = true;
  $('export').textContent = 'I-export ang video';
}

$('export').addEventListener('click', async () => {
  if (stopFast) return stopFast();
  if (recorder) {
    recorder.cancelled = true;
    player.pause();
    return finishExport();
  }
  if (busy) return;
  setBusy(true);
  clearDownload();
  exportedKey = projectKey();
  player.pause();
  status('Inihahanda ang export…');
  try {
    await loadFont($('font').value);
  await loadTextFonts();
    if ([...clips, ...overlays].some((c) => c.cut === 'person')) await loadPerson();
  } catch (error) {
    console.warn(error);
    setBusy(false);
    return status('Hindi makuha ang AI para sa background. I-check ang internet at subukan ulit.', true);
  }
  if (await exportFast()) return setBusy(false);
  if (!window.MediaRecorder || !canvas.captureStream) {
    setBusy(false);
    return status('Hindi kaya ng browser na ito ang export. Gumamit ng bagong Chrome o Safari.', true);
  }
  // Slower way: play the timeline once and record it.
  const usual = side;
  side = 1080;
  resizeCanvas();
  await setupAudio();
  player.seek(0);
  await player.ready();
  await new Promise((r) => { requestAnimationFrame(() => requestAnimationFrame(r)); }); // draw the first frame

  const destination = audio.context.createMediaStreamDestination();
  audio.limiter.connect(destination);
  audio.speakers.gain.value = 0;
  const stream = canvas.captureStream(Number($('exportFps').value) || 30);
  stream.addTrack(destination.stream.getAudioTracks()[0]);
  const type = ['video/mp4;codecs=avc1.640028,mp4a.40.2', 'video/mp4;codecs=avc1.640028,opus', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm']
    .find((t) => MediaRecorder.isTypeSupported(t));
  const chunks = [];
  try {
    recorder = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: Number($('quality').value) * 1e6, audioBitsPerSecond: 192_000 });
    const active = recorder;
    active.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
    active.onerror = () => { active.failed = true; player.pause(); finishExport(); };
    active.onstop = () => {
      clearInterval(active.timer);
      cleanUpExport(stream, destination);
      side = usual;
      resizeCanvas();
      if (active.cancelled) return status('Itinigil ang export.');
      if (active.failed || !chunks.length) return status('Hindi natapos ang export. Subukan ulit.', true);
      offerDownload(new Blob(chunks, { type: active.mimeType }));
    };
    $('export').textContent = 'Itigil ang export';
    $('progress').hidden = false;
    active.start(1000);
    await player.play();
    const progress = () => {
      if (active.state === 'recording') showProgress(Math.min(1, player.time / player.duration));
    };
    progress();
    active.timer = setInterval(progress, 500);
  } catch (error) {
    console.error(error);
    if (recorder && recorder.state !== 'inactive') { recorder.failed = true; finishExport(); }
    else { cleanUpExport(stream, destination); status('Hindi masimulan ang export sa browser na ito.', true); }
  }
});

// A pause during export that nobody asked for (a phone call, for example) must not record a frozen picture.
player.addEventListener('pause', () => {
  if (!recorder || recorder.cancelled || recorder.failed || document.hidden) return;
  if (player.time < player.duration - 0.05 && recorder.state === 'recording') {
    recorder.failed = true;
    finishExport();
  }
});
// Browsers stop drawing hidden pages, so pause instead of recording frozen frames.
document.addEventListener('visibilitychange', async () => {
  if (!recorder) return;
  if (document.hidden) {
    if (recorder.state === 'recording') recorder.pause();
    player.pause();
  } else if (recorder.state === 'paused') {
    const active = recorder;
    await audio.context.resume();
    await player.play();
    if (active.state === 'paused') active.resume();
  }
});

// Copies the post text so it can be pasted in the other app. Returns whether there was any.
function copyPostText() {
  const text = $('postText').value.trim();
  if (text) navigator.clipboard?.writeText(text).catch(() => {});
  return Boolean(text && navigator.clipboard);
}
$('upload').addEventListener('click', (e) => {
  if (e.target.closest('a') && copyPostText()) status('Nakopya ang title at hashtags. I-paste sa upload page.');
});
$('share').addEventListener('click', async () => {
  // Not awaited: the share sheet must open directly from the tap.
  if (copyPostText()) status('Nakopya ang title at hashtags. I-paste sa app na pipiliin mo.');
  try {
    await navigator.share({ files: [exported] });
  } catch (error) {
    if (error.name !== 'AbortError') status('Hindi na-share. Gamitin ang I-download.', true);
  }
});

/* ---------- opened from the office ---------- */

const DESKS = {
  edit: ['tab-clips', 'autoEdit'], caption: ['tab-captions', 'transcribe'], revise: ['tab-clips', 'wish'], broll: ['tab-clips', 'broll'], music: ['tab-sound', 'mood'],
  sfx: ['tab-sound', 'sfxSearch'], translate: ['tab-captions', 'toTagalog'], seo: ['tab-export', 'seo'], schedule: ['tab-export', 'planTitle'],
};
// "Editor" in the menu: goes on with the saved project. The start page itself is Home.
async function openEditor() {
  if (location.hash !== '#editor' || clips.length) return;
  if ((await lastProject)?.clips?.length) $('resume').click();
  else (await desk)?.startPage(() => $('file').click(), () => $('fresh').click());
}
// What was chosen in the app before the video: the first thing to do with it, or a skill of an AI cursor.
async function takeAim() {
  const [kind, id] = (sessionStorage.getItem('editor-aim') || '').split(':'); sessionStorage.removeItem('editor-aim'); if (!id || !clips.length) return; if (kind === 'tpl') { document.dispatchEvent(new CustomEvent('template-wish', { detail: id })); return; }
  const m = await desk; if (kind === 'skill') document.dispatchEvent(new CustomEvent('skill-wish', { detail: id })); else m?.aimAt(id, show);
}
async function openDesk() {
  if (location.hash === '#huling') { // from the page of projects
    window.history.replaceState(null, '', location.pathname);
    if (!clips.length && (await lastProject)?.clips?.length) $('resume').click();
    return undefined;
  }
  if (location.hash === '#bago') return openMade();
  if (location.hash === '#larawan') { // from the photo editor
    window.history.replaceState(null, '', location.pathname);
    const photo = await store.read('photoOut').catch(() => null);
    await lastProject;
    if (photo) { await addFiles([photo]); store.erase('photoOut').catch(() => {}); }
    return undefined;
  }
  if (location.hash === '#kuha') { // from the page that records
    window.history.replaceState(null, '', location.pathname);
    const takes = await store.read('recorded').catch(() => null);
    await lastProject;
    if (takes?.length) { await addFiles(takes); store.erase('recorded').catch(() => {}); await takeAim(); }
    return undefined;
  }
  if (location.hash === '#editor') return openEditor();
  const { bot, task } = Object.fromEntries(new URLSearchParams(location.hash.slice(1)));
  if (!Object.hasOwn(DESKS, bot)) return;
  window.history.replaceState(null, '', location.pathname); // a reload should not jump again
  if (!clips.length) {
    if (!(await lastProject)?.clips?.length) return status('Maglagay muna ng video, tapos buksan ulit ang bot.');
    $('resume').click();
    while (busy) await new Promise((resolve) => { setTimeout(resolve, 100); });
    if (!clips.length) return;
  }
  if (bot === 'revise' && task) $('wish').value = task.slice(0, 1000);
  show(...DESKS[bot]);
}
openDesk();
window.addEventListener('hashchange', openDesk);

/* ---------- the live editor ---------- */

// live.html opens this page out of sight; its nine bots work with the same parts as the buttons here.
// Calls that change the timeline happen at once, so several bots can take turns without spoiling each other's work.
window.studio = {
  canvas, sources, player, newId, clock,
  get clips() { return clips; },
  get captions() { return captions; },
  get captionsFrom() { return captionsFrom; },
  get texts() { return texts; },
  get sounds() { return sounds; },
  get overlays() { return overlays; },
  get passed() { return passed; },
  get music() { return music; },
  get voice() { return voice; },
  get plan() { return plan; },
  set plan(value) { plan = value; },
  get style() { return styleOf(style); },
  get styleId() { return style; },
  get shownOverlays() { return shownOverlays; },
  spots: textSpots,
  textMoves: TEXT_MOVES,
  // For the pages that export with this editor: puts the brand on when the owner wants that for every video. Returns how to take it off again.
  async brandForExport() {
    await brandKnown;
    if (!brand?.auto || isBranded(this)) return null;
    try { await putBrand(); } catch (error) { console.warn(error); status(''); return null; }
    status('');
    return () => removeBrand(this, brandDesk);
  },
  // Shows a change without a step to undo, while a finger is still moving; commit() keeps it.
  sketch(values) {
    wake();
    ({ clips, captions, texts, sounds, overlays } = { clips, captions, texts, sounds, overlays, ...values });
    if (values.clips) player.clips = clips;
  },
  commit, settle, wake, askRevise, reviseNow, looksNow, looksBack: (look) => { restoreLook(look); refresh(); },
  live: false, // true: the Live editor shows the picture and the time itself
  // While the bots work the picture is smaller and the lists that nobody sees wait.
  ease(on, short = 540) {
    calm = on;
    side = short;
    resizeCanvas();
    wake();
    if (!on && lists) renderLists();
  },
  openFile: overlaySource,
  // Another file in the place of a clip. What lies on top stays; only the words that were spoken in the old one go.
  swapClip(id, fresh) {
    const index = clips.findIndex((c) => c.id === id);
    const start = startOf(clips, index);
    const end = start + lengthOf(clips[index]);
    const cut = replaceClip(index, { ...clips[index], out: clips[index].in + lengthOf(fresh) * clips[index].speed });
    if (captionsFrom === 'video') captions = remap(clips, cut, captions.map((c) => c.filter((w) => w.end <= start + 0.01 || w.start >= end - 0.01)).filter((c) => c.length));
    if (captionsFrom === 'video' && rig.second) rig = { ...rig, second: { ...rig.second, lines: remapTexts(clips, cut, rig.second.lines.filter((l) => l.end <= start + 0.01 || l.start >= end - 0.01)) } };
    texts = withFootage(clips, cut, texts);
    sounds = remapTexts(clips, cut, sounds);
    overlays = withFootage(clips, cut, overlays).map(clampOverlay);
    clips = replaceClip(index, fresh);
    player.setClips(clips, start + 0.001);
    commit();
  },
  get canUndo() { return history.length > 0; },
  get canRedo() { return future.length > 0; },
  changed: null, // called after every change
  signal: null, // stops requests and the search through the pictures
  value: (id) => valueOf($(id)),
  setClips,
  put(values) {
    ({ clips, captions, captionsFrom, texts, sounds, overlays, passed } = { clips, captions, captionsFrom, texts, sounds, overlays, passed, ...values });
    if (values.clips) player.clips = clips;
    sounds = [...sounds].sort((a, b) => a.start - b.start);
    commit();
  },
  // The narrator of the Live editor. captions: made from the words that are read, or null to leave the ones that are there.
  async narrate(blob, start, name, made) {
    await setupAudio();
    setVoice(await decode(blob), start, name, blob);
    if (!made) return;
    captions = made;
    captionsFrom = 'voice';
    rig = { ...rig, second: undefined };
    commit();
  },
  voiceEffect: setVoiceEffect, clipVoice, voiceOf,
  // Whatever work() changes is one step of undo, not many.
  async together(work) {
    if (stepTimer) commit();
    const was = latest;
    try { return await work(); } finally { commit(); const at = history.indexOf(was); if (at >= 0) history.splice(at + 1); showHistory(); }
  },
  voiceBack(old) { if (voice?.buffer !== old?.buffer) showVoice(old || null); }, // the voice of a moment before
  moveVoice(start) { $('voiceStart').value = start.toFixed(2); $('voiceStart').dispatchEvent(new Event('change')); },
  removeVoice: () => $('removeVoice').click(),
  set(values) { // settings of the page, by the id of their field
    for (const [id, value] of Object.entries(values)) {
      if (LEVELS.includes(id)) setLevel(id, value); else setValue($(id), value);
      if (id === 'font') loadFont(value);
    }
    saveSettings();
    resizeCanvas();
    commitSoon();
  },
  get step() { return latest; },
  get projectName() { return projectName; },
  set projectName(name) { nameProject(name); scheduleSave(); },
  goBackwards,
  api, chooseStyle, monoOf, makeCaptions, translateUnder, makePlan, makeThumbnail, captionColours, loadPerson, setupAudio, withPictures, setBackdrop,
  findPerson, followPerson, sceneAt, removeMusic, placeShot, watch, hear,
  moveKeys: (clip, name) => moveKeys(clip, MOVES[name] || MOVES.zoomIn),
  makeMusic: async (id) => { await setupAudio(); await paintedOnce(); await makeMusic(id); },
  beat: beatNow,
  beatOfFile: async () => {
    if (!music) return null;
    const mono = await toMono(music.buffer);
    const beat = await beatAway(mono, 16000);
    return beat === undefined ? findBeat(mono, 16000) : beat;
  },
  get hasBackdrop() { return Boolean(backdrop); },
  keepBackdrop: async (file) => { await setBackdrop(file, file.name); await keep('backdrop', file); },
  // Versions of the project to come back to: the timeline and the settings. The files of the music and the voice are not part of them.
  get rig() { return rig; },
  // Lanes that are off, marks and the part of the music. last: false while a finger is still moving.
  tune(values, last = true) {
    wake();
    rig = { ...rig, ...values };
    applyLevels();
    if (!last) return;
    commit();
    if (player.playing) startTracks();
  },
  get song() { return songOf(rig.song, music?.buffer.duration || 1, player.duration); },
  liveliest: () => liveliest(music.buffer.getChannelData(0), music.buffer.sampleRate, player.duration),
  // How loud each channel is now, 0 to 1.
  meters() {
    if (!audio || !player.playing) return null;
    return LEVELS.map((id) => {
      if (!audio[id].meter) { audio[id].meter = audio.context.createAnalyser(); audio[id].meter.fftSize = 1024; audio[id].connect(audio[id].meter); audio[id].values = new Float32Array(1024); }
      audio[id].meter.getFloatTimeDomainData(audio[id].values);
      return Math.min(1, audio[id].values.reduce((most, v) => Math.max(most, Math.abs(v)), 0));
    });
  },
  get versions() { return versions; },
  keepVersion(name) {
    versions = [{ id: newId(), name, at: Date.now(), thumb: stillOf(), state: JSON.parse(snapshot), settings: { ...Object.fromEntries([...saved, ...LEVELS.map($)].map((el) => [el.id, valueOf(el)])), style } }, ...versions].slice(0, 12);
    scheduleSave();
  },
  dropVersion(id) { versions = versions.filter((v) => v.id !== id); scheduleSave(); },
  openVersion(id) {
    const { state, settings: { style: look, ...values } } = versions.find((v) => v.id === id);
    player.pause();
    chooseStyle(look);
    this.set(Object.fromEntries(Object.entries(values).filter(([key]) => $(key))));
    ({ clips, captions, captionsFrom, texts, sounds, overlays, passed, rig = {} } = structuredClone(state));
    applyLevels();
    player.setClips(clips, 0);
    commit();
  },
  undo: () => travel(history, future),
  redo: () => travel(future, history),
};
// The parts of the page, the search over the settings and the first page of the editor.
const desk = window === window.parent ? import('./editor-panels.js').then((m) => {
  m.createDesk({ open: openTab }); deskReveal = m.reveal; deskSaved = m.savedNow; deskSaving = m.savingNow; deskArrived = () => m.arrived((tab, id) => requestAnimationFrame(() => show(tab, id))); return m;
}).catch((error) => { console.warn('desk', error); return null; }) : null;
let toolsHere = async () => null; // gives what kit-editor.js made
// The large timeline, on the page itself; the pages that open this one out of sight have their own.
if (window === window.parent) Promise.all([import('./editor-time.js'), import('./editor-sheet.js')]).then(([{ createTimebar }, { createSheet }]) => {
  document.body.classList.add('workshop');
  const sheet = createSheet({ resized: () => dispatchEvent(new Event('resize')) });
  let kit = null; // the 823 tools, when they were needed for the first time
  const bar = createTimebar({ ed: window.studio, say: status, open: (id) => sheet.quietly(() => openTab($(id))), reveal: (el) => deskReveal(el), busy: () => busy || Boolean(kit?.busy()) });
  let loading = null;
  toolsHere = () => {
    loading ||= import('./kit-editor.js').then(({ openKitHere }) => { kit = openKitHere({ ed: window.studio, status, busy: () => busy, bar, openText: () => openTab($('tab-text')) }); return kit; })
      .catch((error) => { console.warn(error); loading = null; $('kitSay').textContent = 'Hindi mabuksan ang mga gamit. I-check ang internet, tapos pindutin ulit ang Gamit.'; return null; });
    return loading;
  };
  let skills = null; // the nine AI cursors and their 360 skills
  const openSkills = () => { skills ||= import('./editor-skills.js').then((m) => m.createSkills({ ed: window.studio, status, busy: () => busy || Boolean(kit?.busy()), home: $('panel-skills'), stage: document.querySelector('.stage'), password: () => $('password').value })).catch((error) => { console.warn(error); skills = null; status('Hindi mabuksan ang mga skill. I-check ang internet, tapos pindutin ulit ang Skills.', true); return null; }); skills.then((s) => s?.open()); };
  document.addEventListener('skill-wish', (e) => { openTab($('tab-skills')); openSkills(); skills?.then((s) => s?.wish(e.detail)); });
  new MutationObserver(() => { if (!$('panel-skills').hidden) openSkills(); }).observe($('panel-skills'), { attributes: true, attributeFilter: ['hidden'] });
  let edits = null; // the thirty templates
  const openEdits = () => { edits ||= import('./editor-templates.js').then((m) => m.createTemplates({ ed: window.studio, status, busy: () => busy || Boolean(kit?.busy()), home: $('panel-template') })).catch((error) => { console.warn(error); edits = null; status('Hindi mabuksan ang mga template. I-check ang internet, tapos pindutin ulit ang Template.', true); return null; }); return edits; };
  document.addEventListener('template-wish', (e) => { openTab($('tab-template')); openEdits().then((t) => t?.wish(e.detail)); });
  new MutationObserver(() => { if (!$('panel-template').hidden) openEdits().then((t) => t?.open()); }).observe($('panel-template'), { attributes: true, attributeFilter: ['hidden'] });
  let copying = null; // the style of another video
  const openCopy = () => { copying ||= import('./editor-copy.js').then((m) => m.createCopy({ ed: window.studio, status, busy: () => busy || Boolean(kit?.busy()), home: $('panel-copy') })).catch((error) => { console.warn(error); copying = null; status('Hindi mabuksan ang Copy style. I-check ang internet, tapos pindutin ulit.', true); return null; }); return copying; };
  new MutationObserver(() => { if (!$('panel-copy').hidden) openCopy().then((c) => c?.open()); }).observe($('panel-copy'), { attributes: true, attributeFilter: ['hidden'] });
  import('./editor-room.js').then((m) => m.createRoom({ ed: window.studio, home: $('roomList') })).catch((error) => console.warn('room', error));
  const openKit = () => { if (kit) kit.refresh(); else toolsHere(); };
  $('tab-kit').addEventListener('click', openKit);
  new MutationObserver(() => { if (!$('panel-kit').hidden) openKit(); }).observe($('panel-kit'), { attributes: true, attributeFilter: ['hidden'] });
}).catch((error) => console.warn('timeline', error));
