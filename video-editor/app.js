import { groupWords, setText, setRange, captionAt, encodeWav, splitPoints, splitScript } from './captions.js';

const $ = (id) => document.getElementById(id);
const canvas = $('canvas');
const ctx = canvas.getContext('2d');
const video = document.createElement('video');
video.playsInline = true;
video.preload = 'auto';

let file = null;
let captions = [];
let audio = null;
let recorder = null;
let voice = null; // { buffer, start }
let voiceNode = null;
let busy = false;
let current = -1;
let downloadUrl = null;

const FONT = '900 {size}px Archivo, "Arial Black", sans-serif';
document.fonts.load(FONT.replace('{size}', 80)).catch(() => {});
$('password').value = sessionStorage.getItem('editor-password') || '';

function status(message, bad = false) {
  $('status').hidden = !message;
  $('status').textContent = message;
  $('status').classList.toggle('bad', bad);
}

const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const trimStart = () => Math.min(Math.max(Number($('from').value) || 0, 0), video.duration || 0);
const trimEnd = () => Math.min(Number($('to').value) || Infinity, video.duration || 0);
const storageKey = () => `captions:${file.name}:${file.size}`;

function save() {
  try { localStorage.setItem(storageKey(), JSON.stringify(captions)); } catch { /* storage full or blocked */ }
}

/* ---------- drawing ---------- */

function resizeCanvas() {
  if (!video.videoWidth) return;
  const [w, h] = $('aspect').value === 'original'
    ? [video.videoWidth, video.videoHeight]
    : $('aspect').value.split(':').map(Number);
  const scale = 1080 / Math.min(w, h);
  // Encoders need even sizes; cap the long side for very wide originals.
  const fit = Math.min(scale, 1920 / Math.max(w, h));
  canvas.width = Math.round((w * fit) / 2) * 2;
  canvas.height = Math.round((h * fit) / 2) * 2;
}

function drawCaption(time) {
  const hit = captionAt(captions, time);
  if (!hit) return -1;
  const size = (Math.min(canvas.width, canvas.height) * Number($('size').value)) / 100;
  ctx.font = FONT.replace('{size}', size);
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';
  ctx.lineJoin = 'round';
  ctx.lineWidth = size * 0.2;
  ctx.strokeStyle = '#140a20';
  const gap = size * 0.3;
  const maxWidth = canvas.width * 0.86;
  const lines = [{ words: [], width: 0 }];
  captions[hit.index].forEach((w, i) => {
    const text = $('upper').checked ? w.word.toUpperCase() : w.word;
    const width = ctx.measureText(text).width;
    let line = lines.at(-1);
    if (line.words.length && line.width + gap + width > maxWidth) lines.push(line = { words: [], width: 0 });
    const x = line.words.length ? line.width + gap : 0;
    line.words.push({ text, x, active: i === hit.active });
    line.width = x + width;
  });
  const bottom = (canvas.height * Number($('position').value)) / 100;
  const place = (paint) => lines.forEach((line, row) => {
    const y = bottom - (lines.length - 1 - row) * size * 1.15;
    const left = (canvas.width - line.width) / 2;
    line.words.forEach((w) => paint(w, left + w.x, y));
  });
  place((w, x, y) => ctx.strokeText(w.text, x, y));
  place((w, x, y) => {
    ctx.fillStyle = w.active ? $('highlight').value : $('color').value;
    ctx.fillText(w.text, x, y);
  });
  return hit.index;
}

function draw() {
  if (video.readyState >= 2) {
    const scale = Math.max(canvas.width / video.videoWidth, canvas.height / video.videoHeight);
    const w = video.videoWidth * scale;
    const h = video.videoHeight * scale;
    ctx.drawImage(video, (canvas.width - w) / 2, (canvas.height - h) / 2, w, h);
    const now = drawCaption(video.currentTime);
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

/* ---------- loading and playback ---------- */

function setupAudio() {
  if (!audio) {
    const context = new AudioContext();
    const gain = context.createGain();
    const limiter = context.createDynamicsCompressor();
    limiter.threshold.value = -3;
    limiter.ratio.value = 20;
    limiter.attack.value = 0.002;
    const speakers = context.createGain();
    context.createMediaElementSource(video).connect(gain).connect(limiter).connect(speakers).connect(context.destination);
    const voiceGain = context.createGain();
    voiceGain.connect(limiter);
    audio = { context, gain, limiter, speakers, voiceGain };
  }
  audio.voiceGain.gain.value = Number($('voiceVolume').value) / 100;
  audio.gain.gain.value = Number($('volume').value) / 100;
  return audio.context.resume();
}

$('file').addEventListener('change', () => {
  const picked = $('file').files[0];
  $('file').value = '';
  if (!picked) return;
  if (busy) return status('Tapusin muna ang ginagawa bago magpalit ng video.', true);
  file = picked;
  if (video.src) URL.revokeObjectURL(video.src);
  clearDownload();
  status('Binubuksan ang video…');
  video.src = URL.createObjectURL(file);
});

video.addEventListener('loadedmetadata', () => {
  if (!video.videoWidth) return status('Walang nakitang video sa file na ito.', true);
  $('empty').hidden = true;
  $('editor').hidden = false;
  $('seek').max = video.duration;
  $('from').value = 0;
  $('to').value = video.duration.toFixed(1);
  resizeCanvas();
  removeVoice();
  captions = [];
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey()) || '[]');
    if (Array.isArray(saved)) captions = saved;
  } catch { /* ignore a damaged save */ }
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
function setVolume(percent) {
  $('volume').value = percent;
  $('volumeText').textContent = `${percent}%`;
  if (audio) audio.gain.gain.value = percent / 100;
}
$('volume').addEventListener('input', () => setVolume(Number($('volume').value)));

/* ---------- server ---------- */

function passwordReady() {
  if ($('password').value) return true;
  $('password').focus();
  status('Ilagay muna ang password ng editor.', true);
  return false;
}

async function api(path, type, body) {
  const response = await fetch(`/api/${path}`, {
    method: 'POST',
    headers: { 'content-type': type, 'x-editor-password': encodeURIComponent($('password').value) },
    body,
  });
  if (!response.ok) {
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

/* ---------- voiceover ---------- */

function stopVoice() {
  voiceNode?.stop();
  voiceNode?.disconnect();
  voiceNode = null;
}

// Audio nodes cannot be paused, so start a new one at the right offset on every play or seek.
function startVoice() {
  stopVoice();
  if (!voice || !audio || video.paused) return;
  const offset = video.currentTime - voice.start;
  if (offset >= voice.buffer.duration) return;
  voiceNode = audio.context.createBufferSource();
  voiceNode.buffer = voice.buffer;
  voiceNode.connect(audio.voiceGain);
  voiceNode.start(audio.context.currentTime + Math.max(0, -offset), Math.max(0, offset));
}
video.addEventListener('playing', startVoice);
video.addEventListener('seeked', startVoice);
for (const type of ['pause', 'seeking', 'waiting']) video.addEventListener(type, stopVoice);

function setVoice(buffer, start, name) {
  // Lower the original once so the voiceover is easy to hear; the slider still overrides it.
  if (!voice) setVolume(20);
  voice = { buffer, start };
  $('voiceName').textContent = `${name} (${buffer.duration.toFixed(1)} segundo)`;
  $('voiceStart').value = Number(start.toFixed(2));
  $('voiceInfo').hidden = false;
  $('source').options[1].disabled = false;
  $('source').value = 'voice';
  startVoice();
  const extra = start + buffer.duration - video.duration;
  status(extra > 0.3
    ? `Naidagdag ang voiceover, pero sobra ito ng ${extra.toFixed(1)} segundo sa video at mapuputol sa dulo.`
    : 'Naidagdag ang voiceover. Hininaan ang original na tunog; puwede itong baguhin sa "Trim at volume".');
}

function removeVoice() {
  stopVoice();
  if (voice) setVolume(100);
  voice = null;
  $('voiceInfo').hidden = true;
  $('source').value = 'video';
  $('source').options[1].disabled = true;
}

$('removeVoice').addEventListener('click', () => { removeVoice(); status('Inalis ang voiceover.'); });
$('voiceStart').addEventListener('change', () => {
  voice.start = Math.max(0, Number($('voiceStart').value) || 0);
  $('voiceStart').value = voice.start;
  startVoice();
});
$('voiceVolume').addEventListener('input', () => {
  $('voiceVolumeText').textContent = `${$('voiceVolume').value}%`;
  if (audio) audio.voiceGain.gain.value = Number($('voiceVolume').value) / 100;
});

$('uploadVoice').addEventListener('click', () => $('voiceFile').click());
$('voiceFile').addEventListener('change', async () => {
  const picked = $('voiceFile').files[0];
  $('voiceFile').value = '';
  if (!picked || busy) return;
  video.pause();
  setBusy(true);
  $('export').disabled = true;
  try {
    await setupAudio();
    const buffer = await audio.context.decodeAudioData(await picked.arrayBuffer());
    setVoice(buffer, trimStart(), picked.name);
  } catch (error) {
    console.warn(error);
    status('Hindi mabasa ang audio file na ito. Subukan ang MP3, M4A o WAV.', true);
  } finally {
    setBusy(false);
    $('export').disabled = false;
  }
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
  if (!passwordReady()) return;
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

function field(type, value, label, onChange) {
  const input = document.createElement('input');
  input.type = type;
  input.value = value;
  input.setAttribute('aria-label', label);
  if (type === 'number') { input.min = 0; input.step = 0.05; }
  input.addEventListener('change', () => { onChange(input.value); save(); renderList(); });
  return input;
}

function renderList() {
  current = -1;
  $('noCaptions').hidden = captions.length > 0;
  $('captions').replaceChildren(...captions.map((c, i) => {
    const li = document.createElement('li');
    const text = field('text', c.map((w) => w.word).join(' '), `Caption ${i + 1}`, (v) => { captions[i] = setText(c, v); });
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
    remove.addEventListener('click', () => { captions.splice(i, 1); save(); renderList(); });
    li.append(text, start, end, remove);
    return li;
  }));
}

$('max').addEventListener('change', () => {
  captions = groupWords(captions.flat(), Number($('max').value));
  save();
  renderList();
});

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

function setBusy(value) {
  busy = value;
  $('tools').disabled = value;
  $('play').disabled = value;
  $('seek').disabled = value;
}

$('transcribe').addEventListener('click', async () => {
  if (!passwordReady()) return;
  if (captions.length && !confirm('Papalitan nito ang captions mo ngayon. Ituloy?')) return;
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
    if (!words.length) throw new Error('Walang narinig na salita sa video.');
    captions = groupWords(words, Number($('max').value));
    save();
    renderList();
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
    recorder = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: 8_000_000, audioBitsPerSecond: 192_000 });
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
      status('Tapos na ang export. Pindutin ang I-download.');
    };
    $('export').textContent = 'Itigil ang export';
    active.start(1000);
    await video.play();
    const progress = () => {
      const done = (video.currentTime - target) / (trimEnd() - target);
      if (active.state === 'recording') status(`Ini-export… ${Math.min(100, Math.max(0, Math.round(done * 100)))}%`);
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
