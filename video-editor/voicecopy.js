// The node that copies the owner's voice from a file: it keeps the sample, and reads lines in a voice like it (free, English) or in a real copy (ElevenLabs, Tagalog too).
import { splitScript } from './captions.js';
import { loadVoice, measureVoice, saveVoice, soundLike } from './myvoice.js';
import { askBox } from './publish.js';
import * as store from './store.js';
import { call, joinLines, sound, toWav } from './voiceover.js';

const LONGEST = 60; // seconds of the sample that are kept; more does not make the copy better
const RATE = 24000;
let sample; // { blob, seconds, pitch, name, at }, undefined until it was looked up
let copy = { key: false, name: '' };

export const sampleNow = async () => { sample ??= await store.read('voiceSample').catch(() => null) ?? null; return sample; };
export const heard = () => sample;
export const copyNow = () => copy;
export const lookForCopy = async () => { copy = await askBox({ action: 'voiceState' }); return copy; };

// Takes a recording or a video with somebody talking.
export async function takeSample(file, name = file.name || 'Recording') {
  let buffer;
  try { buffer = await sound(file); } catch (error) { console.warn(error); throw new Error('Hindi mabasa ang tunog. Subukan ang MP3, M4A o WAV.'); }
  const me = await measureVoice(buffer);
  if (!me || me.seconds < 6) throw new Error('Kulang o mahina ang boses. Kailangan ng mga 30 segundo na nagsasalita, walang musika.');
  // From the first word on.
  const all = buffer.getChannelData(0);
  let from = 0;
  while (from < all.length && Math.abs(all[from]) < 0.03) from++;
  const part = all.slice(Math.max(0, from - RATE / 5), Math.max(0, from - RATE / 5) + LONGEST * RATE);
  const at = Date.now();
  saveVoice({ pitch: me.pitch, bands: me.bands, at });
  sample = { blob: toWav(part), seconds: Math.round(part.length / RATE), pitch: Math.round(me.pitch), name: name.slice(0, 60), at };
  await store.write('voiceSample', sample);
  return sample;
}
export async function saveKey(key) { copy = await askBox({ action: 'voiceKey', key }); return copy; }
export async function makeCopy() {
  const { blob } = await sampleNow() || {};
  if (!blob) throw new Error('Mag-upload muna ng boses.');
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let text = '';
  for (let i = 0; i < bytes.length; i += 0x8000) text += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  copy = await askBox({ action: 'voiceClone', audio: btoa(text), type: 'audio/wav', consent: true }); // asked when the file was chosen
  return copy;
}
// One scene, read aloud. how: 'like' or 'copy'.
export async function readLike(text, how, signal) {
  const me = loadVoice();
  if (how === 'like' && !me) throw new Error('Mag-upload muna ng boses mo sa node na Gayahin ang boses.');
  const parts = [];
  for (const piece of splitScript(text, how === 'copy' ? 280 : 200)) {
    const answer = how === 'copy' ? await call('box', { action: 'voiceSay', text: piece }, signal) : await call('speak', { text: piece, voice: me.pitch < 165 ? 'daniel' : 'hannah' }, signal);
    const buffer = await sound(await answer.blob());
    parts.push({ text: piece, buffer: how === 'copy' ? buffer : await soundLike(buffer, me) });
  }
  if (!parts.length) throw new Error('Walang babasahin sa eksenang ito.');
  return joinLines(parts).blob;
}

/* ---------- inside the node ---------- */

const make = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids.filter(Boolean)); return n; };
let recorder = null;
let link = '';
let note = ['', false];
let typed = ''; // the key, while the card is drawn anew
// how: which voice is chosen; tagalog: the script before it is in Tagalog. again() draws the card anew; ready() asks for the password.
export function voicePart({ how, tagalog, busy, again, ready }) {
  const box = make('div', { className: 'voice-part' });
  const say = (text, bad = false) => { note = [text, bad]; again(); };
  const press = (text, run, className = '') => { const b = make('button', { type: 'button', textContent: text, className, disabled: busy }); b.addEventListener('click', async () => { b.disabled = true; try { await run(); } catch (error) { console.warn(error); say(error.message, true); } b.disabled = busy; }); return b; };
  const mine = () => confirm('Boses mo ba ito? Sarili mong boses lang ang puwedeng gayahin.');
  const take = async (file, name) => { say('Pinapakinggan ang boses…'); const got = await takeSample(file, name); say(`Nakuha na ang boses mo, ${got.seconds} segundo.`); };
  if (sample === undefined) sampleNow().then(again);
  const input = make('input', { type: 'file', accept: 'audio/*,video/*', hidden: true });
  input.addEventListener('change', () => { const [file] = input.files; input.value = ''; if (file && mine()) take(file).catch((error) => say(error.message, true)); });
  box.append(input);
  if (sample) {
    URL.revokeObjectURL(link);
    link = URL.createObjectURL(sample.blob);
    box.append(make('p', { className: 'line', textContent: sample.name }), make('audio', { src: link, controls: true, preload: 'metadata' }));
  }
  const pick = press(sample ? 'Palitan ang boses' : 'Mag-upload ng boses', () => input.click(), sample ? '' : 'primary');
  const record = press(recorder ? 'Itigil ang record' : 'I-record', async () => {
    if (recorder) { recorder.stop(); return; }
    if (!mine()) return;
    let stream;
    try { stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: true, autoGainControl: false } }); } catch { throw new Error('Hindi mabuksan ang mikropono. Payagan ito sa browser.'); }
    const chunks = [];
    recorder = new MediaRecorder(stream);
    const end = setTimeout(() => recorder?.stop(), LONGEST * 1000);
    recorder.ondataavailable = (e) => chunks.push(e.data);
    recorder.onstop = () => { clearTimeout(end); const { mimeType } = recorder; recorder = null; stream.getTracks().forEach((t) => t.stop()); take(new Blob(chunks, { type: mimeType }), 'Recording ko').catch((error) => say(error.message, true)); };
    recorder.start();
    say('Nagre-record. Magkuwento nang mga 30 segundo, tapos pindutin ang Itigil.');
  }, recorder ? 'primary' : '');
  box.append(make('div', { className: 'pair' }, pick, record));
  if (how === 'like' && tagalog) box.append(make('p', { className: 'line', textContent: 'Tagalog ang Script. English ang libreng boses, kaya may accent. Gawing English ang Script, o piliin ang Kopya.' }));
  if (how === 'copy') {
    if (copy.name) box.append(make('p', { className: 'line', textContent: 'May kopya na ng boses mo.' }), sample && press('Kopyahin ulit mula sa bagong sample', async () => { if (!await ready()) return; say('Ginagawa ang kopya…'); await makeCopy(); say('Handa na ang bagong kopya.'); }));
    else if (copy.key) box.append(press('Gumawa ng kopya', async () => { if (!await ready()) return; say('Ginagawa ng ElevenLabs ang kopya…'); await makeCopy(); say('Handa na ang kopya ng boses mo.'); }, 'primary'));
    else {
      const key = make('input', { type: 'password', autocomplete: 'off', placeholder: 'API key ng ElevenLabs', value: typed });
      key.addEventListener('input', () => { typed = key.value; });
      key.setAttribute('aria-label', 'API key ng ElevenLabs');
      box.append(make('p', { className: 'line' }, 'Tagalog at English, kaboses mo talaga. Kailangan ng ', make('a', { href: 'https://elevenlabs.io/app/settings/api-keys', target: '_blank', rel: 'noopener', textContent: 'ElevenLabs' }), ' na may bayad na plan.'), key,
        press('I-save ang key', async () => { const given = (key.value || typed).trim(); if (!given) throw new Error('I-paste muna ang API key.'); if (!await ready()) return; say('Tinitingnan ang key…'); await saveKey(given); typed = ''; say('Tama ang key. Pindutin ang Gumawa ng kopya.'); }),
        press('May kopya na ako', async () => { if (!await ready()) return; const now = await lookForCopy(); say(now.name ? 'Nakita ang kopya mo.' : now.key ? 'May key na, pero wala pang kopya.' : 'Wala pang naka-save na key o kopya.', !now.key); }));
    }
  }
  if (note[0]) box.append(make('p', { className: `line${note[1] ? ' bad' : ''}`, role: 'status', textContent: note[0] }));
  return box;
}
