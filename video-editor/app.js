import {
  groupWords, setText, setRange, encodeWav, splitPoints, splitScript, sentences, textOf, toSrt,
} from './captions.js';
import { drawFrame, fontOf, PRESETS } from './draw.js';

const $ = (id) => document.getElementById(id);
const canvas = $('canvas');
const ctx = canvas.getContext('2d');
const video = document.createElement('video');
video.playsInline = true;
video.preload = 'auto';

let file = null;
let captions = [];
let snapshot = '[]';
let history = [];
let style = 'classic';
let audio = null;
let recorder = null;
let voice = null; // { buffer, start }
let music = null; // AudioBuffer
let nodes = [];
let busy = false;
let current = -1;
let downloadUrl = null;
let exported = null;
let statusTimer = 0;

function status(message, bad = false) {
  clearTimeout(statusTimer);
  $('status').hidden = !message;
  $('status').textContent = message;
  $('status').classList.toggle('bad', bad);
  statusTimer = setTimeout(() => { if (!busy) $('status').hidden = true; }, bad ? 12000 : 7000);
}

const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const trimStart = () => Math.min(Math.max(Number($('from').value) || 0, 0), video.duration || 0);
const trimEnd = () => Math.min(Number($('to').value) || Infinity, video.duration || 0);
const storageKey = () => `captions:${file.name}:${file.size}`;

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
  try { localStorage.setItem('editor-settings', JSON.stringify({ ...values, style })); } catch { /* storage full or blocked */ }
}
function showStyle() {
  for (const b of $('styles').children) b.setAttribute('aria-pressed', b.dataset.style === style);
}
function loadFont() {
  document.fonts.load(fontOf($('font').value, 80)).catch(() => {});
}
try {
  const values = JSON.parse(localStorage.getItem('editor-settings') || '{}');
  for (const el of saved) {
    if (!(el.id in values)) continue;
    if (el.type === 'checkbox') { el.checked = values[el.id] === true; continue; }
    const before = el.value;
    el.value = values[el.id];
    if (el.tagName === 'SELECT' && el.selectedIndex < 0) el.value = before;
  }
  if (Object.hasOwn(PRESETS, values.style)) style = values.style;
} catch { /* ignore damaged settings */ }
saved.forEach((el) => el.addEventListener('change', saveSettings));
$('font').addEventListener('change', loadFont);
$('styles').addEventListener('click', (e) => {
  const button = e.target.closest('button');
  if (!button) return;
  style = button.dataset.style;
  $('color').value = PRESETS[style].color;
  $('highlight').value = PRESETS[style].highlight;
  $('upper').checked = PRESETS[style].upper;
  showStyle();
  saveSettings();
});
showStyle();
loadFont();
if (!('filter' in ctx)) { $('filterField').hidden = true; $('filter').value = 'none'; }
$('password').value = sessionStorage.getItem('editor-password') || '';

/* ---------- drawing ---------- */

function resizeCanvas() {
  if (!video.videoWidth) return;
  const [w, h] = $('aspect').value === 'original'
    ? [video.videoWidth, video.videoHeight]
    : $('aspect').value.split(':').map(Number);
  // Aim for 1080 on the short side; cap the long side for very wide originals.
  const fit = Math.min(1080 / Math.min(w, h), 1920 / Math.max(w, h));
  canvas.width = Math.round((w * fit) / 2) * 2; // encoders need even sizes
  canvas.height = Math.round((h * fit) / 2) * 2;
}

function draw() {
  if (video.readyState >= 2) {
    const now = drawFrame(ctx, video, {
      captions,
      style,
      time: video.currentTime,
      from: trimStart(),
      to: trimEnd(),
      font: $('font').value,
      size: Number($('size').value),
      position: Number($('position').value),
      color: $('color').value,
      highlight: $('highlight').value,
      upper: $('upper').checked,
      filter: $('filter').value,
      introText: $('introText').value,
      introSeconds: Number($('introSeconds').value) || 3,
      outroText: $('outroText').value,
      outroSeconds: Number($('outroSeconds').value) || 3,
      handle: $('handle').value,
    });
    if (now !== current) {
      $('captions').children[current]?.classList.remove('now');
      $('captions').children[now]?.classList.add('now');
      current = now;
    }
    $('seek').value = video.currentTime;
    $('clock').textContent = `${clock(video.currentTime)} / ${clock(video.duration)}`;
    if (!video.paused && video.currentTime >= trimEnd()) {
      video.pause();
      if (recorder) finishExport();
    }
  }
  requestAnimationFrame(draw);
}
requestAnimationFrame(draw);

/* ---------- sound ---------- */

const level = (id) => Number($(id).value) / 100;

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
    audio = { context, limiter, speakers, volume: channel(), voiceVolume: channel(), musicVolume: channel() };
    context.createMediaElementSource(video).connect(audio.volume);
  }
  for (const id of ['volume', 'voiceVolume', 'musicVolume']) audio[id].gain.value = level(id);
  return audio.context.resume();
}

function setLevel(id, percent) {
  $(id).value = percent;
  $(`${id}Text`).textContent = `${percent}%`;
  if (audio) audio[id].gain.value = percent / 100;
}
for (const id of ['volume', 'voiceVolume', 'musicVolume']) {
  $(id).addEventListener('input', () => setLevel(id, Number($(id).value)));
}

function stopTracks() {
  for (const node of nodes) { node.stop(); node.disconnect(); }
  nodes = [];
}

// Audio nodes cannot be paused, so start new ones at the right offset on every play or seek.
function startTracks() {
  stopTracks();
  if (!audio || video.paused) return;
  const { context } = audio;
  const now = context.currentTime;
  const play = (buffer, output) => {
    const node = context.createBufferSource();
    node.buffer = buffer;
    node.connect(output);
    nodes.push(node);
    return node;
  };
  if (voice) {
    const offset = video.currentTime - voice.start;
    if (offset < voice.buffer.duration) play(voice.buffer, audio.voiceVolume).start(now + Math.max(0, -offset), Math.max(0, offset));
  }
  if (music) {
    const fade = context.createGain();
    fade.connect(audio.musicVolume);
    const left = trimEnd() - video.currentTime;
    const length = 1.5;
    fade.gain.setValueAtTime(Math.min(1, Math.max(0, left / length)), now);
    if (left > length) fade.gain.setValueAtTime(1, now + left - length);
    fade.gain.linearRampToValueAtTime(0, now + Math.max(0.01, left));
    const node = play(music, fade);
    node.loop = true;
    node.start(now, Math.max(0, video.currentTime - trimStart()) % music.duration);
  }
}
video.addEventListener('playing', startTracks);
video.addEventListener('seeked', startTracks);
for (const type of ['pause', 'seeking', 'waiting']) video.addEventListener(type, stopTracks);

/* ---------- loading and playback ---------- */

function openFile(picked) {
  if (!picked) return;
  if (busy) return status('Tapusin muna ang ginagawa bago magpalit ng video.', true);
  if (picked.type && !picked.type.startsWith('video/')) return status('Hindi video ang file na ito.', true);
  file = picked;
  if (video.src) URL.revokeObjectURL(video.src);
  clearDownload();
  status('Binubuksan ang video…');
  video.src = URL.createObjectURL(file);
}
$('pick').addEventListener('click', () => $('file').click());
$('change').addEventListener('click', () => $('file').click());
$('file').addEventListener('change', () => {
  const picked = $('file').files[0];
  $('file').value = '';
  openFile(picked);
});
document.addEventListener('dragover', (e) => { e.preventDefault(); $('empty').classList.add('drop'); });
document.addEventListener('dragleave', (e) => { if (!e.relatedTarget) $('empty').classList.remove('drop'); });
document.addEventListener('drop', (e) => {
  e.preventDefault();
  $('empty').classList.remove('drop');
  openFile(e.dataTransfer.files[0]);
});

video.addEventListener('loadedmetadata', () => {
  if (!video.videoWidth) return status('Walang nakitang video sa file na ito.', true);
  $('empty').hidden = true;
  $('editor').hidden = false;
  $('change').hidden = false;
  $('seek').max = video.duration;
  $('from').value = 0;
  $('to').value = video.duration.toFixed(1);
  $('introText').value = '';
  $('outroText').value = '';
  resizeCanvas();
  removeVoice();
  removeMusic();
  captions = [];
  try {
    const stored = JSON.parse(localStorage.getItem(storageKey()) || '[]');
    if (Array.isArray(stored)) captions = stored;
  } catch { /* ignore a damaged save */ }
  snapshot = JSON.stringify(captions);
  history = [];
  renderList();
  status(captions.length ? 'Naibalik ang huling captions mo para sa video na ito.' : '');
});
video.addEventListener('error', () => status('Hindi mabuksan ng browser ang video na ito. Subukan ang MP4 (H.264).', true));
video.addEventListener('play', () => { $('play').textContent = 'I-pause'; });
video.addEventListener('pause', () => { $('play').textContent = 'I-play'; });
video.addEventListener('ended', () => { if (recorder) finishExport(); });

$('play').addEventListener('click', async () => {
  if (!video.paused) return video.pause();
  await setupAudio();
  if (video.currentTime < trimStart() || video.currentTime >= trimEnd() - 0.05) video.currentTime = trimStart();
  await video.play();
});
$('seek').addEventListener('input', () => { video.currentTime = Number($('seek').value); });
$('aspect').addEventListener('change', resizeCanvas);
$('setFrom').addEventListener('click', () => { $('from').value = video.currentTime.toFixed(2); });
$('setTo').addEventListener('click', () => { $('to').value = video.currentTime.toFixed(2); });

function setBusy(value) {
  busy = value;
  for (const el of document.querySelectorAll('.tools')) el.disabled = value;
  for (const id of ['play', 'seek', 'change']) $(id).disabled = value;
}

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

async function api(path, type, body) {
  const response = await fetch(`/api/${path}`, {
    method: 'POST',
    headers: { 'content-type': type, 'x-editor-password': encodeURIComponent($('password').value) },
    body,
  });
  if (!response.ok) {
    if (response.status === 401) { // ask again next time
      $('password').value = '';
      sessionStorage.removeItem('editor-password');
    }
    const result = await response.json().catch(() => ({}));
    throw new Error(result.error || `Nagka-error ang server (${response.status}).`);
  }
  sessionStorage.setItem('editor-password', $('password').value);
  return response;
}

function showError(error) {
  console.warn(error);
  status(error instanceof TypeError ? 'Hindi maabot ang server. I-check ang internet.' : error.message, true);
}

/* ---------- voiceover and music ---------- */

function setVoice(buffer, start, name) {
  // Lower the original once so the voiceover is easy to hear; the slider still overrides it.
  if (!voice) setLevel('volume', 20);
  voice = { buffer, start };
  $('voiceName').textContent = `${name} (${buffer.duration.toFixed(1)} segundo)`;
  $('voiceStart').value = Number(start.toFixed(2));
  $('voiceInfo').hidden = false;
  $('source').options[1].disabled = false;
  $('source').value = 'voice';
  startTracks();
  const extra = start + buffer.duration - video.duration;
  status(extra > 0.3
    ? `Naidagdag ang voiceover, pero sobra ito ng ${extra.toFixed(1)} segundo sa video at mapuputol sa dulo.`
    : 'Naidagdag ang voiceover. Hininaan ang original na tunog.');
}
function removeVoice() {
  if (voice) setLevel('volume', 100);
  voice = null;
  $('voiceInfo').hidden = true;
  $('source').value = 'video';
  $('source').options[1].disabled = true;
  startTracks();
}
$('removeVoice').addEventListener('click', () => { removeVoice(); status('Inalis ang voiceover.'); });
$('voiceStart').addEventListener('change', () => {
  voice.start = Math.max(0, Number($('voiceStart').value) || 0);
  $('voiceStart').value = voice.start;
  startTracks();
});

function removeMusic() {
  music = null;
  $('musicInfo').hidden = true;
  startTracks();
}
$('removeMusic').addEventListener('click', () => { removeMusic(); status('Inalis ang musika.'); });

function onAudioFile(button, input, use) {
  $(button).addEventListener('click', () => $(input).click());
  $(input).addEventListener('change', async () => {
    const picked = $(input).files[0];
    $(input).value = '';
    if (!picked || busy) return;
    video.pause();
    setBusy(true);
    $('export').disabled = true;
    try {
      await setupAudio();
      use(await audio.context.decodeAudioData(await picked.arrayBuffer()), picked.name);
    } catch (error) {
      console.warn(error);
      status('Hindi mabasa ang audio file na ito. Subukan ang MP3, M4A o WAV.', true);
    } finally {
      setBusy(false);
      $('export').disabled = false;
    }
  });
}
onAudioFile('uploadVoice', 'voiceFile', (buffer, name) => setVoice(buffer, trimStart(), name));
onAudioFile('uploadMusic', 'musicFile', (buffer, name) => {
  music = buffer;
  $('musicName').textContent = name;
  $('musicInfo').hidden = false;
  status('Naidagdag ang musika.');
});

$('record').addEventListener('click', async () => {
  if (busy) return;
  if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) return status('Hindi kaya ng browser na ito ang mag-record.', true);
  video.pause();
  setBusy(true);
  $('export').disabled = true;
  let stream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    await setupAudio();
    if (video.currentTime < trimStart() || video.currentTime >= trimEnd() - 0.2) {
      await new Promise((resolve) => {
        video.addEventListener('seeked', resolve, { once: true });
        video.currentTime = trimStart();
      });
    }
    // Silence the speakers so the microphone does not pick up the video.
    audio.speakers.gain.value = 0;
    const start = video.currentTime;
    const chunks = [];
    const mic = new MediaRecorder(stream);
    mic.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
    const stopped = new Promise((resolve) => { mic.onstop = resolve; });
    const stop = () => { if (mic.state !== 'inactive') mic.stop(); };
    video.addEventListener('pause', stop, { once: true });
    $('stopRecord').hidden = false;
    $('play').hidden = true;
    mic.start();
    try {
      await video.play();
      status('Nagre-record… Magsalita na.');
      await stopped;
    } finally {
      video.removeEventListener('pause', stop);
      stop();
    }
    const buffer = await audio.context.decodeAudioData(await new Blob(chunks, { type: mic.mimeType }).arrayBuffer());
    setVoice(buffer, start, 'Recording');
  } catch (error) {
    console.warn(error);
    status(error.name === 'NotAllowedError'
      ? 'Hindi pinayagan ang mikropono. Payagan ito sa settings ng browser.'
      : 'Hindi natuloy ang recording. I-check ang mikropono at subukan ulit.', true);
  } finally {
    stream?.getTracks().forEach((t) => t.stop());
    if (audio) audio.speakers.gain.value = 1;
    $('stopRecord').hidden = true;
    $('play').hidden = false;
    setBusy(false);
    $('export').disabled = false;
  }
});
$('stopRecord').addEventListener('click', () => video.pause());

$('speak').addEventListener('click', async () => {
  const pieces = splitScript($('script').value);
  if (!pieces.length) return status('Isulat muna ang script ng AI voice.', true);
  if (!await passwordReady()) return;
  video.pause();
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
    setVoice(joined, trimStart(), 'AI voice');
  } catch (error) {
    showError(error);
  } finally {
    setBusy(false);
    $('export').disabled = false;
  }
});

/* ---------- captions ---------- */

// Stores the captions and remembers the previous version for undo.
function commit() {
  const next = JSON.stringify(captions);
  if (next !== snapshot) {
    history.push(snapshot);
    if (history.length > 50) history.shift();
    snapshot = next;
  }
  store();
}
function store() {
  try { localStorage.setItem(storageKey(), snapshot); } catch { /* storage full or blocked */ }
  renderList();
}
$('undo').addEventListener('click', () => {
  snapshot = history.pop();
  captions = JSON.parse(snapshot);
  store();
});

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
  $('undo').disabled = !history.length;
  for (const id of ['toTagalog', 'toEnglish', 'srt']) $(id).disabled = !captions.length;
  $('captions').replaceChildren(...captions.map((c, i) => {
    const li = document.createElement('li');
    const text = field('text', textOf(c), `Caption ${i + 1}`, (v) => { captions[i] = setText(c, v); });
    text.className = 'text';
    text.addEventListener('focus', () => { video.pause(); video.currentTime = c[0].start + 0.01; });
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
  video.pause();
  const start = video.currentTime;
  const added = setText([{ word: '-', start, end: start + 1.5 }], 'Bagong caption');
  captions = [...captions, added].sort((a, b) => a[0].start - b[0].start);
  commit();
  const input = $('captions').children[captions.indexOf(added)].querySelector('.text');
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
  saveAs(new Blob([toSrt(captions)], { type: 'application/x-subrip' }), `${file.name.replace(/\.[^.]+$/, '')}.srt`);
});

async function translate(to) {
  if (!await passwordReady()) return;
  video.pause();
  setBusy(true);
  $('export').disabled = true;
  try {
    // Whole sentences translate better than short caption pieces.
    const parts = sentences(captions.flat());
    const out = [];
    for (let i = 0; i < parts.length; i += 30) {
      status(`Isinasalin… (${i} sa ${parts.length})`);
      const batch = parts.slice(i, i + 30);
      const response = await api('translate', 'application/json', JSON.stringify({ to, lines: batch.map(textOf) }));
      const { lines } = await response.json();
      batch.forEach((words, n) => out.push(...setText(words, lines[n])));
    }
    captions = groupWords(out, Number($('max').value));
    commit();
    status('Naisalin na. Basahin muna bago i-export. Puwede itong i-undo.');
  } catch (error) {
    showError(error);
  } finally {
    setBusy(false);
    $('export').disabled = false;
  }
}
$('toTagalog').addEventListener('click', () => translate('tl'));
$('toEnglish').addEventListener('click', () => translate('en'));

async function voiceSamples() {
  const context = new OfflineAudioContext(1, Math.ceil(voice.buffer.duration * 16000), 16000);
  const node = context.createBufferSource();
  node.buffer = voice.buffer;
  node.connect(context.destination);
  node.start();
  return (await context.startRendering()).getChannelData(0);
}

async function speechSamples() {
  const context = new OfflineAudioContext(1, 1, 16000);
  let decoded;
  try {
    decoded = await context.decodeAudioData(await file.arrayBuffer());
  } catch {
    throw new Error('Hindi mabasa ang tunog ng video. Baka wala itong audio.');
  }
  // decodeAudioData already resamples to 16 kHz; mix the channels to mono.
  const mono = new Float32Array(decoded.length);
  for (let c = 0; c < decoded.numberOfChannels; c++) {
    const data = decoded.getChannelData(c);
    for (let i = 0; i < mono.length; i++) mono[i] += data[i] / decoded.numberOfChannels;
  }
  return mono;
}

$('transcribe').addEventListener('click', async () => {
  if (!await passwordReady()) return;
  video.pause();
  setBusy(true);
  $('export').disabled = true;
  try {
    status('Kinukuha ang tunog…');
    const fromVoice = voice && $('source').value === 'voice';
    const samples = await (fromVoice ? voiceSamples() : speechSamples());
    const cuts = splitPoints(samples, 16000);
    const words = [];
    for (let i = 0; i < cuts.length - 1; i++) {
      status(`Ginagawang text ang boses… (${i + 1} sa ${cuts.length - 1})`);
      const response = await api(`transcribe?language=${$('language').value}`, 'audio/wav',
        encodeWav(samples.subarray(cuts[i], cuts[i + 1]), 16000));
      const result = await response.json();
      const offset = cuts[i] / 16000 + (fromVoice ? voice.start : 0);
      for (const w of result.words) {
        const word = w.word.trim();
        if (word) words.push({ word, start: w.start + offset, end: w.end + offset });
      }
    }
    if (!words.length) throw new Error('Walang narinig na salita.');
    captions = groupWords(words, Number($('max').value));
    commit();
    status(`Tapos na: ${captions.length} caption. I-check ang mga pangalan at spelling.`);
  } catch (error) {
    showError(error);
  } finally {
    setBusy(false);
    $('export').disabled = false;
  }
});

/* ---------- export ---------- */

function clearDownload() {
  if (downloadUrl) URL.revokeObjectURL(downloadUrl);
  downloadUrl = null;
  $('download').hidden = true;
  $('share').hidden = true;
  exported = null;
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
  if (recorder) {
    recorder.cancelled = true;
    video.pause();
    return finishExport();
  }
  if (busy) return;
  if (!window.MediaRecorder || !canvas.captureStream) return status('Hindi kaya ng browser na ito ang export. Gumamit ng bagong Chrome o Safari.', true);
  if (trimEnd() - trimStart() < 0.2) return status('Dapat mas malaki ang katapusan kaysa simula ng trim.', true);

  setBusy(true);
  clearDownload();
  video.pause();
  await setupAudio();
  const target = trimStart();
  if (Math.abs(video.currentTime - target) > 0.01) {
    await new Promise((resolve) => {
      video.addEventListener('seeked', resolve, { once: true });
      video.currentTime = target;
    });
  }

  const destination = audio.context.createMediaStreamDestination();
  audio.limiter.connect(destination);
  audio.speakers.gain.value = 0;
  const stream = canvas.captureStream(30);
  stream.addTrack(destination.stream.getAudioTracks()[0]);
  const type = ['video/mp4;codecs=avc1.640028,mp4a.40.2', 'video/mp4;codecs=avc1.640028,opus', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm']
    .find((t) => MediaRecorder.isTypeSupported(t));
  const chunks = [];
  try {
    recorder = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: Number($('quality').value) * 1e6, audioBitsPerSecond: 192_000 });
    const active = recorder;
    active.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
    active.onerror = () => { active.failed = true; video.pause(); finishExport(); };
    active.onstop = () => {
      clearInterval(active.timer);
      cleanUpExport(stream, destination);
      if (active.cancelled) return status('Itinigil ang export.');
      if (active.failed || !chunks.length) return status('Hindi natapos ang export. Subukan ulit.', true);
      const extension = active.mimeType.includes('mp4') ? 'mp4' : 'webm';
      const blob = new Blob(chunks, { type: active.mimeType });
      downloadUrl = URL.createObjectURL(blob);
      $('download').href = downloadUrl;
      $('download').download = `${file.name.replace(/\.[^.]+$/, '')}-captions.${extension}`;
      $('download').textContent = `I-download (${extension.toUpperCase()}, ${(blob.size / 1e6).toFixed(1)} MB)`;
      $('download').hidden = false;
      exported = new File([blob], $('download').download, { type: blob.type.split(';')[0] });
      $('share').hidden = !navigator.canShare?.({ files: [exported] });
      status('Tapos na ang export. Pindutin ang I-download.');
    };
    $('export').textContent = 'Itigil ang export';
    $('progress').hidden = false;
    active.start(1000);
    await video.play();
    const progress = () => {
      const done = (video.currentTime - target) / (trimEnd() - target);
      const part = Math.min(1, Math.max(0, done));
      $('progress').value = part;
      if (active.state === 'recording') status(`Ini-export… ${Math.round(part * 100)}%`);
    };
    progress();
    active.timer = setInterval(progress, 500);
  } catch (error) {
    console.error(error);
    if (recorder && recorder.state !== 'inactive') { recorder.failed = true; finishExport(); }
    else { cleanUpExport(stream, destination); status('Hindi masimulan ang export sa browser na ito.', true); }
  }
});

// Browsers stop drawing hidden pages, so pause instead of recording frozen frames.
document.addEventListener('visibilitychange', () => {
  if (!recorder) return;
  if (document.hidden) {
    video.pause();
    if (recorder.state === 'recording') recorder.pause();
  } else if (recorder.state === 'paused') {
    recorder.resume();
    video.play();
  }
});

$('share').addEventListener('click', async () => {
  try {
    await navigator.share({ files: [exported] });
  } catch (error) {
    if (error.name !== 'AbortError') status('Hindi na-share. Gamitin ang I-download.', true);
  }
});
