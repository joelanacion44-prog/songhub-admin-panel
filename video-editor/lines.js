// Two windows of the node page: changing the scenes of a script, and reading them aloud one by one.
import { loadArt, thingOf } from './art.js';
import { PLACES } from './scene-words.js';
import { LAYOUT_NAMES } from './toon.js';

const $ = (id) => document.getElementById(id);
const make = (tag, text = '', className = '') => Object.assign(document.createElement(tag), { textContent: text, className });
const MOST = 12; // scenes
const LONGEST = 25; // seconds of one recording

export async function measure(blob) {
  const context = new AudioContext();
  try { return (await context.decodeAudioData(await blob.arrayBuffer())).duration; } finally { context.close(); }
}

// The place and the things that were chosen by hand, for every style.
function setOf(scene, place, things) {
  const show = things ? things.split(/[,\n]+/).map((t) => t.trim()).filter(Boolean).map(thingOf).filter(Boolean) : [];
  return { things, ...((place || show.length) && { draw: { ...scene.draw, ...(place && { place }), show: show.length ? show.slice(0, 4) : scene.draw?.show || [] } }) };
}
// Resolves with the changed scenes, or null when the user closes the window.
export function editScenes(scenes) {
  loadArt().catch(() => {}); // the words for the things are known from it
  const dialog = $('scriptDialog');
  const list = $('scriptLines');
  const add = (scene) => {
    const li = make('li');
    li.scene = scene;
    const pick = (label, names, value) => {
      const select = make('select');
      select.append(new Option('Kusa', ''), ...Object.entries(names).map(([id, name]) => new Option(name, id)));
      select.value = value || '';
      const box = make('label', label);
      box.append(select);
      return [box, select];
    };
    const words = Object.assign(make('textarea'), { value: scene.say, maxLength: 600, rows: 3 });
    const title = make('label', 'Sasabihin at captions');
    title.append(words);
    const [placeBox, place] = pick('Lugar', PLACES, scene.set?.place || scene.draw?.place);
    const things = Object.assign(make('input'), { type: 'text', maxLength: 120, value: scene.things || '', placeholder: scene.draw?.show?.join(' ') || 'kape, cellphone, kotse' });
    const thingBox = make('label', 'Mga gamit sa eksena'); thingBox.append(things);
    const [layoutBox, layout] = pick('Ayos', LAYOUT_NAMES, scene.set?.layout);
    const pair = make('div', '', 'pair');
    pair.append(placeBox, layoutBox);
    const remove = Object.assign(make('button', 'Burahin ang eksena'), { type: 'button' });
    remove.addEventListener('click', () => { li.remove(); count(); });
    li.read = () => ({ ...scene, say: words.value.trim(), picture: scene.picture || words.value.trim(), ...setOf(scene, place.value, things.value.trim()), set: { things: [], ...scene.set, place: place.value === scene.draw?.place ? '' : place.value, layout: layout.value } });
    li.append(title, pair, thingBox, remove);
    list.append(li);
    return words;
  };
  const count = () => { $('scriptAdd').hidden = list.children.length >= MOST; };
  list.replaceChildren();
  scenes.forEach(add);
  count();
  $('scriptAdd').onclick = () => { add({ say: '', picture: '', motion: 'slow push in' }).focus(); count(); };
  return new Promise((resolve) => {
    dialog.returnValue = '';
    dialog.addEventListener('close', () => {
      const next = [...list.children].map((li) => li.read()).filter((s) => s.say);
      list.replaceChildren();
      resolve(dialog.returnValue === 'ok' && next.length ? next : null);
    }, { once: true });
    dialog.showModal();
  });
}

// Shows one line after the other and records it. Resolves with the scenes and their sound, or null when it was stopped.
export async function recordScenes(scenes, signal) {
  let stream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  } catch (error) {
    console.warn(error);
    throw new Error('Hindi mabuksan ang mikropono. Payagan ito sa settings ng browser.');
  }
  const dialog = $('voiceDialog');
  const done = scenes.map((s) => ({ ...s }));
  let at = Math.max(0, done.findIndex((s) => !s.audio));
  let recorder = null;
  let timer = null;
  let link = '';
  const show = (note = '') => {
    const scene = done[at];
    const on = Boolean(recorder);
    $('voiceTitle').textContent = `Eksena ${at + 1} sa ${done.length}`;
    $('voiceLine').textContent = scene.say;
    $('voiceNote').textContent = on ? 'Nagre-record. Basahin nang malakas.' : note || (scene.audio ? `Na-record na, ${scene.voiceSeconds.toFixed(1)} segundo. Pakinggan, tapos magpatuloy.` : 'Pindutin ang I-record, tapos basahin.');
    $('voiceRecord').textContent = on ? 'Itigil ang record' : scene.audio ? 'I-record ulit' : 'I-record';
    $('voiceRecord').classList.toggle('primary', on || !scene.audio);
    $('voiceNext').classList.toggle('primary', !on && Boolean(scene.audio));
    $('voiceNext').textContent = at === done.length - 1 ? 'Tapos na' : scene.audio ? 'Kasunod' : 'Laktawan';
    $('voiceNext').disabled = $('voiceBack').disabled = on;
    $('voiceBack').hidden = at === 0;
    dialog.classList.toggle('recording', on);
    URL.revokeObjectURL(link);
    link = scene.audio && !on ? URL.createObjectURL(scene.audio) : '';
    $('voicePlay').hidden = !link;
    if (link) $('voicePlay').src = link; else $('voicePlay').removeAttribute('src');
  };
  const record = () => {
    if (recorder) { recorder.stop(); return; }
    const scene = done[at];
    const chunks = [];
    const mine = new MediaRecorder(stream);
    mine.ondataavailable = (e) => chunks.push(e.data);
    mine.onstop = async () => {
      clearTimeout(timer);
      let note = '';
      try {
        const audio = new Blob(chunks, { type: mine.mimeType });
        const voiceSeconds = await measure(audio);
        if (voiceSeconds < 0.3) throw new Error('too short');
        Object.assign(scene, { audio, voiceSeconds, own: true, take: Date.now() });
      } catch (error) {
        console.warn(error);
        note = 'Walang na-record. Subukan ulit.';
      }
      recorder = null;
      if (dialog.open) show(note);
    };
    recorder = mine;
    mine.start();
    timer = setTimeout(() => mine.state === 'recording' && mine.stop(), LONGEST * 1000);
    show();
  };
  return new Promise((resolve) => {
    const abort = () => dialog.close('stop');
    signal.addEventListener('abort', abort, { once: true });
    $('voiceRecord').onclick = record;
    $('voiceBack').onclick = () => { at--; show(); };
    $('voiceNext').onclick = () => { if (at === done.length - 1) dialog.close('ok'); else { at++; show(); } };
    dialog.returnValue = '';
    dialog.addEventListener('close', () => {
      signal.removeEventListener('abort', abort);
      if (recorder?.state === 'recording') recorder.stop();
      for (const track of stream.getTracks()) track.stop();
      $('voicePlay').pause();
      URL.revokeObjectURL(link);
      resolve(dialog.returnValue === 'ok' ? done : null);
    }, { once: true });
    show();
    dialog.showModal();
  });
}
