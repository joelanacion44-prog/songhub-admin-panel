// Records the owner: the camera, the screen, or both, with a script that rolls over the picture. The takes stay on this device and go to the bots or the editor.
import { teachText } from './teach.js';
import { phoneButton } from './phone.js';
import * as store from './store.js';

const $ = (id) => document.getElementById(id);
const make = (tag, className = '', text = '') => Object.assign(document.createElement(tag), { className, textContent: text });
const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const pause = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });
const PASSWORD = 'editor-password';
const SCRIPT = 'editor-prompter';
const TYPES = ['video/mp4;codecs=avc1.640028,mp4a.40.2', 'video/mp4;codecs=avc1.42E01F,mp4a.40.2', 'video/webm;codecs=vp9,opus', 'video/webm', 'video/mp4'];
const say = (text = '', bad = false) => { $('note').textContent = text; $('note').classList.toggle('bad', bad); };
const mode = () => document.querySelector('[name=mode]:checked').value;

const canScreen = Boolean(navigator.mediaDevices?.getDisplayMedia);
const canJoin = canScreen && 'MediaStreamTrackProcessor' in window && 'MediaStreamTrackGenerator' in window;
for (const [value, can] of [['screen', canScreen], ['both', canJoin]]) document.querySelector(`[value=${value}]`).parentElement.hidden = !can;
if (!canScreen) { $('modeSay').hidden = false; $('modeSay').textContent = 'Sa computer lang puwedeng mag-record ng screen.'; }

/* ---------- opening the camera, the screen and the microphone ---------- */

let shot = null; // { stream: what is recorded, stop() }
let facing = 'user';
const NAMES = { camera: ['Buksan ang camera', 'Buksan ang camera para makita ang sarili mo.', 'Isara ang camera'], screen: ['Pumili ng screen', 'Pumili ng window, tab o buong screen na ire-record.', 'Itigil ang share'], both: ['Pumili ng screen', 'Pumili ng screen na ire-record. Lalabas ang camera mo sa sulok nito.', 'Itigil ang share'] };
function why(error, what) {
  console.warn(error);
  if (error.name === 'NotAllowedError') return `Hindi pinayagan ang ${what}. Payagan ito sa settings ng browser para sa site na ito, tapos subukan ulit.`;
  if (error.name === 'NotFoundError') return `Walang nakitang ${what} sa device na ito.`;
  if (error.name === 'NotReadableError') return `Ginagamit ng ibang app ang ${what}. Isara muna iyon.`;
  return `Hindi mabuksan ang ${what}.`;
}
const sound = () => ({ ...($('mic').value && { deviceId: { exact: $('mic').value } }), noiseSuppression: true, echoCancellation: true, autoGainControl: true });
function picture() {
  const high = Number($('sharp').value);
  return { ...($('cam').value ? { deviceId: { exact: $('cam').value } } : { facingMode: facing }), width: { ideal: (high * 16) / 9 }, height: { ideal: high }, frameRate: { ideal: 30 } };
}
const get = (what, name) => navigator.mediaDevices.getUserMedia(what).catch((error) => { throw new Error(why(error, name)); });
async function openCamera() {
  const stream = await get({ video: picture(), audio: sound() }, 'camera o mic');
  return { stream, mirror: (stream.getVideoTracks()[0].getSettings().facingMode || 'user') === 'user', stop: () => stream.getTracks().forEach((t) => t.stop()) };
}
async function openScreen(join) {
  const high = Number($('sharp').value);
  const screen = await navigator.mediaDevices.getDisplayMedia({ video: { frameRate: { ideal: 30 }, height: { max: high } }, audio: true }).catch((error) => { throw new Error(error.name === 'NotAllowedError' ? 'Walang napiling screen.' : why(error, 'screen')); });
  const opened = [screen];
  let context = null;
  let worker = null;
  const stop = () => { worker?.postMessage({ end: true }); setTimeout(() => worker?.terminate(), 1000); opened.forEach((s) => s.getTracks().forEach((t) => t.stop())); context?.close(); };
  try {
    const mic = await get({ audio: sound(), video: join ? { ...picture(), width: { ideal: 640 }, height: { ideal: 480 } } : false }, join ? 'camera o mic' : 'mic');
    opened.push(mic);
    context = new AudioContext();
    await context.resume();
    const mix = context.createMediaStreamDestination();
    for (const s of opened) if (s.getAudioTracks().length) context.createMediaStreamSource(new MediaStream(s.getAudioTracks())).connect(mix);
    let [track] = screen.getVideoTracks();
    if (join) {
      const joined = new MediaStreamTrackGenerator({ kind: 'video' });
      const [a, b] = [track, mic.getVideoTracks()[0]].map((t) => new MediaStreamTrackProcessor({ track: t }).readable);
      worker = new Worker('record-worker.js');
      worker.postMessage({ screen: a, camera: b, output: joined.writable, corner: $('corner').value }, [a, b, joined.writable]);
      track = joined;
    }
    return { stream: new MediaStream([track, ...mix.stream.getAudioTracks()]), watch: screen.getVideoTracks()[0], corner: (corner) => worker?.postMessage({ corner }), stop };
  } catch (error) { stop(); throw error; }
}
async function names() { // the names of the devices are only known after the owner has said yes
  const all = await navigator.mediaDevices.enumerateDevices().catch(() => []);
  for (const [id, kind] of [['mic', 'audioinput'], ['cam', 'videoinput']]) {
    const now = $(id).value;
    $(id).replaceChildren(new Option('Karaniwan', ''), ...all.filter((d) => d.kind === kind && d.deviceId && !['default', 'communications'].includes(d.deviceId)).map((d, i) => new Option(d.label || `${i + 1}`, d.deviceId)));
    $(id).value = now;
    if ($(id).selectedIndex < 0) $(id).value = '';
  }
  return all.filter((d) => d.kind === 'videoinput').length;
}
function shut() {
  const old = shot;
  shot = null;
  old?.stop();
  $('eye').srcObject = null;
  show();
}
let opening = false;
async function open() {
  if (opening || recorder) return;
  if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) return void say('Hindi kaya ng browser na ito ang mag-record. Subukan ang Chrome, Brave o Safari.', true);
  opening = true;
  say();
  shut();
  try {
    const now = mode();
    const next = await (now === 'camera' ? openCamera() : openScreen(now === 'both'));
    shot = next;
    const lens = next.watch || next.stream.getVideoTracks()[0];
    lens.addEventListener('ended', () => { if (shot !== next) return; if (recorder) finish(); shut(); }); // unplugged, or "Stop sharing"
    $('eye').srcObject = next.stream;
    $('eye').classList.toggle('mirror', Boolean(next.mirror));
    const cameras = await names();
    $('turn').hidden = now !== 'camera' || cameras < 2;
  } catch (error) { say(error.message, true); }
  opening = false;
  show();
}
function show() {
  const [button, about, close] = NAMES[mode()];
  $('open').textContent = button;
  $('emptySay').textContent = about;
  $('shut').textContent = close;
  $('blank').hidden = Boolean(shot);
  $('keys').hidden = !shot;
  $('camPart').hidden = mode() === 'screen';
  $('cornerPart').hidden = mode() !== 'both';
}
$('open').addEventListener('click', open);
$('shut').addEventListener('click', shut);
$('turn').addEventListener('click', () => { facing = facing === 'user' ? 'environment' : 'user'; $('cam').value = ''; open(); });
for (const id of ['mic', 'cam', 'sharp']) $(id).addEventListener('change', () => { if (shot && mode() === 'camera') open(); else if (shot) say('Gagamitin ito sa susunod na pagpili mo ng screen.'); });
$('corner').addEventListener('change', () => shot?.corner?.($('corner').value));
for (const input of document.querySelectorAll('[name=mode]')) input.addEventListener('change', () => { say(); shut(); });

/* ---------- the script that rolls ---------- */

const words = () => $('script').value.trim().split(/\s+/).filter(Boolean).length;
const secondsOf = () => (words() / Number($('speed').value)) * 60;
let rolled = 0; // seconds
let rolling = 0; // when it went on, or 0
let trying = false;
function place() {
  const at = rolled + (rolling ? (performance.now() - rolling) / 1000 : 0);
  const [home, roll] = [$('prompter').clientHeight, $('roll').scrollHeight];
  // The first line starts a little under the top; the last one goes past it when the time is up.
  $('roll').style.transform = `translateY(${home * 0.3 - (roll * at) / Math.max(1, secondsOf())}px)`;
  if (trying && at > secondsOf()) endTry();
  if (rolling) requestAnimationFrame(place);
}
function roll(on) {
  if (!on && rolling) rolled += (performance.now() - rolling) / 1000;
  rolling = on && !$('prompter').hidden ? performance.now() : 0;
  place();
}
function lay() { // at the beginning
  roll(false);
  rolled = 0;
  $('roll').textContent = $('script').value.trim();
  $('roll').style.fontSize = `${$('size').value}px`;
  $('prompter').hidden = !words();
  place();
}
function endTry() {
  trying = false;
  $('try').textContent = 'Subukan ang bilis';
  lay();
}
$('try').addEventListener('click', () => {
  if (trying) return endTry();
  if (!words()) return say('Isulat muna ang babasahin mo.', true);
  say();
  lay();
  trying = true;
  $('try').textContent = 'Itigil';
  roll(true);
  return $('studio').scrollIntoView({ block: 'start' });
});
function written() {
  const n = words();
  $('long').textContent = n ? `${n} salita, mga ${clock(secondsOf())}` : '';
  try { localStorage.setItem(SCRIPT, JSON.stringify({ text: $('script').value, speed: $('speed').value, size: $('size').value })); } catch { /* full: the script is still on the page */ }
  if (trying) { $('roll').style.fontSize = `${$('size').value}px`; if ($('roll').textContent !== $('script').value.trim()) endTry(); } else lay();
}
for (const id of ['script', 'speed', 'size']) $(id).addEventListener('input', written);
try { const kept = JSON.parse(localStorage.getItem(SCRIPT)); if (kept) [$('script').value, $('speed').value, $('size').value] = [kept.text || '', kept.speed || 125, kept.size || 30]; } catch { /* nothing kept */ }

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
$('write').addEventListener('click', async () => {
  const topic = $('topic').value.trim();
  if (!topic) return say('Isulat kung tungkol saan ang video.', true);
  if (!await passwordReady()) return undefined;
  $('write').disabled = true;
  say('Isinusulat ng AI ang script…');
  try {
    const response = await fetch('/api/script', { method: 'POST', headers: { 'content-type': 'application/json', 'x-editor-password': encodeURIComponent(sessionStorage.getItem(PASSWORD) || '') }, body: JSON.stringify({ ...(teachText() && { teach: teachText() }), topic, to: $('to').value, seconds: Number($('seconds').value) }) }).catch(() => { throw new Error('Hindi maabot ang server. I-check ang internet.'); });
    const answer = await response.json().catch(() => ({}));
    if (response.status === 401) sessionStorage.removeItem(PASSWORD);
    if (!response.ok) throw new Error(answer.error || 'Hindi naisulat ang script. Subukan ulit.');
    $('script').value = answer.text;
    written();
    say('May script na. Basahin at ayusin muna bago mag-record.');
  } catch (error) { say(error.message, true); }
  $('write').disabled = false;
  return undefined;
});

/* ---------- recording ---------- */

let recorder = null; // from the countdown until the take is kept: { machine, cancelled }
let counted = 0; // seconds recorded before the last pause
let since = 0;
let light = null; // keeps the screen of a phone on
const recorded = () => counted + (since ? (performance.now() - since) / 1000 : 0);
function tick() {
  if (!recorder?.machine) return;
  $('live').textContent = `${since ? 'REC' : 'Naka-pause'} ${clock(recorded())}`;
  $('live').classList.toggle('held', !since);
}
async function start() {
  if (recorder || !shot) return;
  if (trying) endTry();
  const job = recorder = { machine: null, cancelled: false };
  const { stream } = shot;
  say();
  document.body.classList.add('recording');
  $('turn').disabled = $('shut').disabled = true;
  $('shoot').textContent = 'Kanselahin';
  lay();
  navigator.wakeLock?.request('screen').then((lock) => { if (recorder === job) light = lock; else lock.release(); }, () => {});
  $('count').hidden = false;
  for (let n = Number($('wait').value); n > 0 && !job.cancelled; n--) { $('count').textContent = n; await pause(1000); }
  $('count').hidden = true;
  if (job.cancelled || !shot) return rest();
  try {
    const mimeType = TYPES.find((t) => MediaRecorder.isTypeSupported(t));
    const machine = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: Number($('sharp').value) > 720 ? 8e6 : 4e6, audioBitsPerSecond: 128e3 });
    const parts = [];
    machine.addEventListener('dataavailable', (e) => { if (e.data.size) parts.push(e.data); });
    machine.addEventListener('error', (e) => { console.warn(e.error); if (machine.state !== 'inactive') machine.stop(); });
    machine.addEventListener('stop', () => keep(parts, machine.mimeType || mimeType), { once: true });
    machine.start(1000);
    job.machine = machine;
  } catch (error) { console.warn(error); say('Hindi masimulan ang recording. Isara at buksan ulit ang camera.', true); return rest(); }
  counted = 0;
  since = performance.now();
  $('live').hidden = $('hold').hidden = false;
  $('hold').textContent = 'I-pause';
  $('shoot').textContent = 'Tapos na';
  job.timer = setInterval(tick, 250);
  tick();
  return roll(true);
}
function rest() {
  clearInterval(recorder?.timer);
  recorder = null;
  since = 0;
  light?.release().catch(() => {});
  light = null;
  document.body.classList.remove('recording');
  $('turn').disabled = $('shut').disabled = $('shoot').disabled = false;
  $('live').hidden = $('hold').hidden = true;
  $('shoot').textContent = 'I-record';
  lay();
}
function finish() {
  if (!recorder) return;
  if (!recorder.machine) { recorder.cancelled = true; return; }
  if (recorder.machine.state === 'inactive') return;
  counted = recorded();
  since = 0;
  roll(false);
  $('shoot').disabled = true;
  recorder.machine.stop();
}
$('shoot').addEventListener('click', () => { if (recorder) finish(); else start(); });
$('hold').addEventListener('click', () => {
  const { machine } = recorder;
  if (machine.state === 'recording') { machine.pause(); counted = recorded(); since = 0; } else if (machine.state === 'paused') { machine.resume(); since = performance.now(); }
  $('hold').textContent = since ? 'I-pause' : 'Ituloy';
  roll(Boolean(since));
  tick();
});
addEventListener('beforeunload', (e) => { if (recorder?.machine) e.preventDefault(); });

/* ---------- the takes ---------- */

let takes = []; // { file, seconds, use, link }
async function keepTakes() {
  try {
    if (takes.length) await store.write('takes', takes.map(({ file, seconds, use }) => ({ file, seconds, use }))); else await store.erase('takes');
  } catch (error) {
    console.warn(error);
    say('Puno na ang storage, kaya mawawala ang kuha kapag isinara ang page. I-download muna ito.', true);
  }
}
async function keep(parts, type) {
  const seconds = counted;
  const file = new File(parts, '', { type: type.split(';')[0] });
  rest();
  if (!file.size || seconds < 0.3) return void say('Masyadong maikli ang kuha.', true);
  const stamp = new Date();
  const name = `kuha-${stamp.getFullYear()}${[stamp.getMonth() + 1, stamp.getDate()].map((n) => String(n).padStart(2, '0')).join('')}-${[stamp.getHours(), stamp.getMinutes(), stamp.getSeconds()].map((n) => String(n).padStart(2, '0')).join('')}.${file.type.includes('mp4') ? 'mp4' : 'webm'}`;
  takes.push({ file: new File([file], name, { type: file.type }), seconds, use: true });
  list();
  say('Naitabi ang kuha. Mag-record ulit, o ipa-edit na.');
  await keepTakes();
}
function list() {
  $('shelf').hidden = !takes.length;
  $('takes').replaceChildren(...takes.map((take, i) => {
    take.link ||= URL.createObjectURL(take.file);
    const li = make('li');
    const video = Object.assign(make('video'), { src: take.link, controls: true, playsInline: true, preload: 'metadata' });
    const use = Object.assign(make('input'), { type: 'checkbox', checked: take.use });
    use.addEventListener('change', () => { take.use = use.checked; ready(); keepTakes(); });
    const label = make('label', 'check');
    label.append(use, `Kuha ${i + 1}, ${clock(take.seconds)}, ${(take.file.size / 1e6).toFixed(1)} MB`);
    const actions = make('div', 'actions');
    const up = Object.assign(make('button', '', 'Iuna'), { type: 'button', hidden: i === 0 });
    up.addEventListener('click', () => { takes.splice(i - 1, 0, ...takes.splice(i, 1)); list(); keepTakes(); });
    const drop = Object.assign(make('button', '', 'Burahin'), { type: 'button' });
    drop.addEventListener('click', () => { if (!confirm(`Burahin ang kuha ${i + 1}?`)) return; URL.revokeObjectURL(take.link); takes.splice(i, 1); list(); keepTakes(); });
    actions.append(Object.assign(make('a', 'button', 'I-download'), { href: take.link, download: take.file.name }), phoneButton(take.file), up, drop);
    li.append(video, label, actions);
    return li;
  }));
  ready();
}
const ready = () => { $('toBots').disabled = $('toEditor').disabled = !takes.some((t) => t.use); };
async function send(page) {
  if (recorder) return;
  $('toBots').disabled = $('toEditor').disabled = true;
  try {
    await store.write('recorded', takes.filter((t) => t.use).map((t) => t.file));
    shut();
    location.href = page;
  } catch (error) { console.warn(error); say('Puno na ang storage ng device. I-download ang kuha, tapos piliin ito sa Editor.', true); ready(); }
}
$('toBots').addEventListener('click', () => send('live.html#kuha'));
$('toEditor').addEventListener('click', () => send('./#kuha'));
store.read('takes').then((kept) => { if (kept?.length) { takes = [...kept, ...takes]; list(); } }, () => {});

const toRead = sessionStorage.getItem('script-to-read'); // from the AI chat
if (toRead) { $('script').value = toRead; sessionStorage.removeItem('script-to-read'); }
written();
show();
