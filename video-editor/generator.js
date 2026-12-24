// The AI Video bot: turns an idea into scenes, orders the clips from a generator, collects them and hands them to the Video Editor bot.
import { costOf, count, dollars, FAL_KEYS, falKey, askPicture, may, overLimit, PRICE, setFalKey, shareOut } from './paid.js';
import { movingPicture } from './pan.js';
import { loadVoice, measureSeconds } from './myvoice.js';
import * as store from './store.js';
import { ICONS } from './stage.js';
import { keyOf, loadArt, nameOfThing, search } from './art.js';
import { ACTS, cleanDraw, MOST_THINGS, PEOPLE, PLACES, TIMES, WEATHERS } from './scene-words.js';
import { makeToon, planScene } from './toon.js';
import { copyNow, lookForCopy, voicePart } from './voicecopy.js';
import { geminiKey } from './gemini.js';
import { choicesFor, needsGoogle, readLines, voiceReady } from './voices.js';

// local: made on this device. direct: the site orders and downloads by itself. The others are opened with the order already copied.
export const PLUGINS = {
  toon: { name: '2D animation ng bot', local: true },
  tipid: { name: 'AI larawan', direct: true, paid: 'image', site: FAL_KEYS },
  wan: { name: 'AI video', direct: true, paid: 'video', site: FAL_KEYS },
  agnes: { name: 'Agnes AI', direct: true, site: 'https://platform.agnes-ai.com' },
  flow: { name: 'Google Flow', site: 'https://labs.google/fx/tools/flow' },
  dreamina: { name: 'Dreamina', site: 'https://dreamina.capcut.com' },
  pixverse: { name: 'PixVerse', site: 'https://app.pixverse.ai' },
  kling: { name: 'Kling', site: 'https://klingai.com' },
  hailuo: { name: 'Hailuo', site: 'https://hailuoai.video' },
  other: { name: 'Ibang app o site', site: '' },
};
const KEY = 'plugin-key-agnes'; // stays on this device
const LOOK_AGAIN = 8000; // ms between questions about clips that are being made
const REST = 40000; // ms before ordering again after the generator said it is busy
const LONG = 3; // so many refusals in a row, and the scenes are drawn on this device instead
const clock = (ms) => `${Math.floor(ms / 60000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')}`;
const pause = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });

export const secondsFor = (scene, most = 12) => Math.min(most, Math.max(4, Math.ceil(scene.voiceSeconds ? scene.voiceSeconds + 0.3 : scene.say.split(/\s+/).filter(Boolean).length / 2.3 + 0.6)));
export const orderOf = (scene) => `${scene.picture} ${scene.motion}`.trim();
// Without the AI writer: the same idea from different angles.
const ANGLES = ['Wide establishing shot, slow push in.', 'Medium shot, gentle camera movement to the side.', 'Close-up on the important detail, shallow depth of field.', 'Low angle shot, slow orbit.', 'Over the shoulder view, handheld feel.', 'Wide closing shot, camera slowly pulls back.'];
export const simpleScenes = (topic, count) => Array.from({ length: count }, (_, i) => ({ say: '', picture: `${topic}.`, motion: ANGLES[i % ANGLES.length] }));
// Clips fill the scenes that have none yet, in order; clips that are left over become scenes of their own.
export function fill(scenes, files) {
  const rest = [...files];
  const next = scenes.map((s) => (s.video || !rest.length ? s : { ...s, video: rest.shift(), job: null, error: '' }));
  return [...next, ...rest.map((video) => ({ say: '', picture: '', motion: '', video }))];
}

// ask(path, body, headers) -> Response, or throws an error with status. edit(scenes, shape, topic) starts the edit.
export function createGenerator({ $, make, ask, ready, status, show, note, working, edit, isBusy }) {
  let gen = null; // { topic, shape, plugin, auto, keep, scenes: [{ say, picture, motion, job, video, error }] }
  let running = false;
  let turn = 0; // only the newest run goes on
  let watching = null;
  let after = 0; // no new order before this time
  let full = 0; // times in a row that the queue of the generator was full
  let sending = null; // the scene that is being ordered
  let halt = ''; // why it stands still
  let drawing = null; // { scene, canvas, part }, an animation being made
  let recording = null; // { scene, recorder }
  let speaking = ''; // what is told while the voice is made
  const films = new WeakMap(); // clip or voice -> its player on the screen
  const listen = (blob) => {
    if (!films.has(blob)) films.set(blob, Object.assign(document.createElement('audio'), { src: URL.createObjectURL(blob), controls: true }));
    return films.get(blob);
  };
  const film = (blob) => {
    if (!films.has(blob)) films.set(blob, Object.assign(document.createElement('video'), { src: URL.createObjectURL(blob), muted: true, loop: true, autoplay: true, playsInline: true }));
    return films.get(blob);
  };
  const tell = (text) => { gen.events = [{ text, at: Date.now() }, ...(gen.events || [])].slice(0, 6); };
  // What happens to a scene right now.
  const maker = () => (PLUGINS[gen.plugin].paid ? 'fal.ai' : PLUGINS[gen.plugin].name);
  function stateOf(scene) {
    if (scene.video) return ['Handa na', 'yes'];
    if (scene.error) return [scene.error, 'no'];
    if (!direct()) return ['Wala pa', ''];
    if (here()) return drawing?.scene === scene ? [drawing.part === null ? 'Ginagawa ng AI ang larawan…' : `${local() ? 'Iginuguhit' : 'Pinagagalaw'}, ${Math.round(drawing.part * 100)}%`, 'busy'] : [running ? 'Kasunod' : 'Hindi pa nagagawa', ''];
    if (!running) return [scene.job ? `Nasa ${maker()} na, hindi pa nakukuha` : 'Hindi pa naipapadala', ''];
    if (scene.job) return [`Ginagawa ng ${maker()}, ${clock(Date.now() - (scene.sent || Date.now()))} na`, 'busy'];
    if (scene === sending) return [`Ipinapadala sa ${maker()}…`, 'busy'];
    const first = missing().find((s) => !s.job && !s.error) === scene;
    if (first && after > Date.now()) return [`${full ? `Puno ang pila ng ${maker()}. Subok ${full + 1}` : 'Ipapadala'} sa loob ng ${clock(after - Date.now() + 999)}`, 'busy'];
    return ['Kasunod sa pila', ''];
  }
  // A generator that works by itself needs no list of clips: only how far it is. The list is for the other sites, and for changing scenes.
  const brief = () => direct() && !gen.open;
  function noteText() {
    if (!direct()) return 'Gawin ang bawat eksena, i-download, tapos kunin dito.';
    if (!missing().length) return brief() ? 'Pindutin ang I-edit na, at ang mga bot na ang bahala.' : 'Kumpleto na ang mga eksena.';
    if (!running) return halt || 'Nakahinto. Pindutin ang button sa ibaba para ituloy.';
    if (speaking) return speaking;
    if (local()) return 'Iginuguhit ng bot ang mga eksena sa device mo.';
    if (here()) return 'Gumagawa ng larawan ang AI, tapos pinagagalaw ng device mo.';
    if (missing().some((s) => s.job)) return 'Ginagawa na ang mga clip. Iwanang bukas ang page.';
    return `Humihingi ng puwesto sa ${maker()}. Iwanang bukas ang page.`;
  }
  // Only the words, every second, so that the clips keep playing.
  function tick() {
    if (!gen || $('screenShots').hidden) return;
    $('shotsNote').textContent = noteText();
    gen.scenes.forEach((scene, i) => {
      const li = $('shots').children[i];
      if (!li) return;
      const [words, kind] = stateOf(scene);
      const small = li.querySelector('small');
      small.textContent = words;
      small.className = kind;
      li.querySelector('.wait')?.classList.toggle('idle', kind !== 'busy');
    });
  }
  setInterval(tick, 1000);
  const save = () => store.write('gen', gen).catch(() => status('Hindi ma-save ang mga clip sa browser na ito.', true));
  const local = () => Boolean(PLUGINS[gen.plugin].local);
  const direct = () => local() || Boolean(PLUGINS[gen.plugin].direct); // works by itself
  const paid = () => PLUGINS[gen.plugin].paid;
  const here = () => local() || paid() === 'image'; // the film itself is made on this device
  const needsKey = () => Boolean(PLUGINS[gen.plugin].direct) && !key();
  const missing = () => gen.scenes.filter((s) => !s.video);
  const key = (plugin = gen.plugin) => (PLUGINS[plugin].paid ? falKey() : localStorage.getItem(KEY) || '');
  const setKey = (plugin, value) => { if (PLUGINS[plugin].paid) setFalKey(value); else if (value) localStorage.setItem(KEY, value); else localStorage.removeItem(KEY); };
  const keyHeader = (plugin) => ({ [PLUGINS[plugin].paid ? 'x-fal-key' : 'x-plugin-key']: key(plugin) });
  const keyName = (plugin) => (PLUGINS[plugin].paid ? 'fal.ai' : PLUGINS[plugin].name);
  const noKey = (plugin) => `Ilagay muna ang API key ng ${keyName(plugin)}.`;
  // What the scenes without a clip will still cost.
  const toPay = () => (paid() === 'image' ? new Set(missing().map((s) => s.like || s).filter((s) => !s.still)).size * PRICE.image
    : paid() ? missing().filter((s) => !s.job).length * PRICE.video : 0);

  for (const [id, { name, direct: auto, local: here }] of Object.entries(PLUGINS)) for (const list of ['genPlugin', 'shotsPlugin']) $(list).append(new Option(here ? `${name} (agad, libre)` : PLUGINS[id].paid ? `${name} (${dollars(costOf(PLUGINS[id].paid, 30))}/30s)` : auto ? `${name} (diretso)` : name, id));
  function showPlugin() {
    const plugin = $('genPlugin').value;
    const { direct: auto, local: here, name, site, paid: kind } = PLUGINS[plugin];
    const seconds = Number($('genSeconds').value);
    const cost = kind ? costOf(kind, seconds) : 0;
    $('genStart').textContent = cost ? `Simulan (mga ${dollars(cost)})` : 'Simulan';
    $('genKeyName').textContent = $('genKeyMaker').textContent = keyName(plugin);
    $('genKeyPart').hidden = !auto || Boolean(key(plugin));
    $('genKeyChange').hidden = !auto || !key(plugin);
    for (const id of ['genStyle', 'genWho', 'genSounds']) $(id).parentElement.hidden = !here;
    $('genKeep').parentElement.hidden = !auto && !here;
    $('genKeySite').href = site || '#';
    $('genAbout').textContent = here ? 'Iguguhit ng bot ang mga eksena sa device mo. Walang key, walang pila at walang bayad.' : kind === 'image'
      ? `Pinakatipid. ${Math.round(cost / PRICE.image)} AI larawan na pinagagalaw ng device mo sa ${seconds} segundong video, ${dollars(PRICE.image)} ang bawat isa. Ang fal.ai ang naniningil at puwedeng magbago ang presyo.`
      : kind ? `Totoong AI video, 480p. Mga ${Math.round(cost / PRICE.video)} clip sa ${seconds} segundong video, ${dollars(PRICE.video)} ang bawat isa. Ang fal.ai ang naniningil at puwedeng magbago ang presyo.`
      : auto
      ? 'Kusang gagawin at kukunin ang mga clip. Libre ito sa ngayon, pero puwedeng magbago. Huwag maglagay ng pribadong impormasyon.'
      : `Kokopyahin ang utos sa bawat eksena${site ? ` at bubuksan ang ${name}` : ''}. Pagkagawa ng video roon, kukunin ito rito.`;
  }
  for (const id of ['genPlugin', 'genSeconds']) $(id).addEventListener('change', showPlugin);
  $('genKeyChange').addEventListener('click', () => { setKey($('genPlugin').value, ''); showPlugin(); $('genKey').focus(); });

  /* ---------- the voice ---------- */

  const voiceKept = (to) => localStorage.getItem(`gen-voice-${to}`) ?? (to === 'tl' ? 'kore' : 'hannah');
  function showVoice() {
    const who = $('genVoice').value;
    const mine = ['like', 'copy'].includes(who);
    $('genMine').hidden = !mine;
    $('genMine').replaceChildren(...(mine ? [voicePart({ how: who, tagalog: $('genLanguage').value === 'tl', busy: false, again: showVoice, ready })] : []));
  }
  function showVoices() {
    const to = $('genLanguage').value;
    $('genVoice').replaceChildren(...choicesFor(to).map(([id, name]) => new Option(name, id)), new Option('Walang boses, captions at musika', ''));
    $('genVoice').value = voiceKept(to);
    if (!$('genVoice').selectedOptions.length) $('genVoice').selectedIndex = 0;
    showVoice();
  }
  $('genLanguage').addEventListener('change', showVoices);
  $('genSounds').checked = localStorage.getItem('gen-quiet') !== '1';
  $('genSounds').addEventListener('change', () => localStorage.setItem('gen-quiet', $('genSounds').checked ? '0' : '1'));
  $('genVoice').addEventListener('change', showVoice);
  // The voice that will read, after asking for what it needs; null when the owner has to do something first.
  async function chosenVoice(to) {
    let who = $('genVoice').value;
    if (who === 'like' && !loadVoice()) { status('Mag-upload o mag-record muna ng boses mo.', true); return null; }
    if (who === 'copy' && !copyNow().name && !(await lookForCopy().catch(() => ({}))).name) { showVoice(); status('Gumawa muna ng kopya ng boses mo, o pumili ng ibang boses.', true); return null; }
    const answer = await voiceReady(who, to === 'tl', 'Ituloy nang walang boses');
    if (!answer) return null;
    if (answer === 'skip' && who !== 'like') { who = ''; $('genVoice').value = ''; }
    localStorage.setItem(`gen-voice-${to}`, who);
    return who;
  }

  function savedFile(blob, i) {
    const link = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: `ai-video-${i + 1}.mp4` });
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 60000);
  }

  function render() {
    if (!gen) return;
    const done = gen.scenes.length - missing().length;
    const { name, site } = PLUGINS[gen.plugin];
    $('screenShots').classList.toggle('brief', brief());
    $('shotsTitle').textContent = !brief() ? 'Mga eksena' : missing().length ? 'Ginagawa ang AI video' : 'Handa na ang AI video';
    $('shotsPart').value = done / gen.scenes.length;
    $('shotsPlugin').value = gen.plugin;
    $('shots').replaceChildren(...gen.scenes.map((scene, i) => {
      const li = make('li', '');
      let picture;
      if (scene.video) picture = film(scene.video);
      else {
        picture = make('span', String(i + 1), 'wait');
        picture.append(make('i', ''));
        if (drawing?.scene === scene) picture.append(drawing.canvas);
      }
      li.append(picture, make('p', scene.say || scene.motion || 'Dagdag na clip'), make('small', ''));
      if (orderOf(scene)) {
        const order = make('details', '');
        order.append(make('summary', 'Utos sa AI'), orderOf(scene));
        li.append(order);
      }
      const change = Object.assign(make('button', 'Ayusin ang eksena'), { type: 'button', disabled: Boolean(recording) });
      change.addEventListener('click', () => openScene(scene));
      if (!direct() && !scene.video) {
        const copy = Object.assign(make('button', site ? `Kopyahin at buksan ang ${name}` : 'Kopyahin ang utos'), { type: 'button' });
        copy.addEventListener('click', () => {
          navigator.clipboard?.writeText(`${orderOf(scene)}\n${gen.shape}, ${secondsFor(scene)} seconds.`).then(() => status(`Nakopya ang utos ng eksena ${i + 1}. I-paste sa ${name}.`), () => status('Hindi makopya ang utos.', true));
          if (site) window.open(site, '_blank', 'noopener');
        });
        li.append(copy);
      }
      if (scene.audio) li.append(listen(scene.audio));
      if (scene.say) {
        const on = recording?.scene === scene;
        const voice = Object.assign(make('button', on ? 'Itigil ang record' : scene.audio ? 'Ulitin ang boses' : 'I-record ang boses ko', on ? 'primary' : ''), { type: 'button', disabled: Boolean(recording) && !on });
        voice.addEventListener('click', () => record(scene));
        li.append(voice);
      }
      li.append(change);
      return li;
    }));
    for (const el of $('shots').querySelectorAll('video')) el.play().catch(() => {});
    $('shotsLog').replaceChildren(...(gen.events || []).map(({ text, at }) => {
      const li = make('li', '');
      li.append(make('span', new Date(at).toLocaleTimeString('fil-PH', { hour: 'numeric', minute: '2-digit' })), make('span', text));
      return li;
    }));
    tick();
    $('shotsKey').parentElement.hidden = !needsKey() || !missing().length;
    $('shotsKeyName').textContent = keyName(gen.plugin);
    $('shotsToon').hidden = local() || !missing().length;
    $('shotsGo').classList.toggle('primary', !running);
    $('shotsGo').hidden = !direct() || !missing().length;
    $('shotsGo').textContent = running ? 'Ihinto muna' : done || gen.scenes.some((s) => s.job) ? 'Ituloy' : 'Gawin ang mga clip';
    if (!running && toPay()) $('shotsGo').append(` (mga ${dollars(toPay())})`);
    $('shotsAdd').hidden = gen.scenes.length >= 20;
    $('shotsFolder').hidden = direct() || !window.showDirectoryPicker || !missing().length;
    $('shotsFolder').textContent = watching ? 'Itigil ang pagbabantay' : 'Bantayan ang folder ng downloads';
    $('shotsShare').hidden = direct();
    $('shotsEdit').hidden = !done || (brief() && running);
    $('shotsEdit').disabled = Boolean(recording);
    $('shotsEdit').textContent = missing().length ? `I-edit na ang ${done} eksena` : 'I-edit na';
  }

  async function finish() {
    render();
    if (missing().length || !gen.auto || recording) return;
    while (isBusy()) await pause(1000);
    if (gen && !missing().length && !recording) startEdit();
  }
  // Reads the lines that have no voice yet. When it cannot be done the video goes on without, and that is said.
  async function speak() {
    const mine = gen;
    const lines = mine.voice ? mine.scenes.filter((s) => s.say && !s.audio) : [];
    if (!lines.length) return;
    const tellIt = (text) => { speaking = text; working(text); tick(); };
    tellIt('Ginagawa ang boses…');
    try {
      await readLines(lines.map((s) => s.say), mine.voice, {
        tagalog: mine.to === 'tl',
        onStep: (i) => tellIt(`Ginagawa ang boses, ${i + 1} sa ${lines.length}…`),
        async onLine(i, audio) { Object.assign(lines[i], { audio, voiceSeconds: await measureSeconds(audio), own: false }); },
      });
      note(`Nabasa ang ${lines.length} eksena`);
    } catch (error) {
      console.warn(error);
      if (gen === mine) mine.voice = '';
      note(`Walang boses ang video: ${error.message}`, true);
      status(`${error.message} Itutuloy ang video nang walang boses.`, true);
    }
    speaking = '';
    if (gen === mine) await save();
  }
  const startEdit = async () => {
    stopWatching();
    const mine = gen;
    await speak();
    if (gen !== mine) return;
    working('');
    edit(gen.scenes.filter((s) => s.video), gen.shape);
  };

  /* ---------- changing a scene ---------- */

  let editing = null;
  const PARTS = { place: ['scenePlace', PLACES], who: ['scenePerson', PEOPLE], act: ['sceneAct', ACTS], time: ['sceneTime', TIMES], weather: ['sceneWeather', WEATHERS] };
  for (const [id, names] of Object.values(PARTS)) $(id).append(new Option('Kusa', ''), ...Object.entries(names).map(([value, name]) => new Option(name, value)));
  let things = []; // the emoji that are chosen in the dialog
  const thingButton = (key, words, press) => { const b = Object.assign(make('button', words), { type: 'button' }); b.addEventListener('click', press); return b; };
  function showThings() {
    $('sceneThings').replaceChildren(...things.map((key) => { const b = thingButton(key, `${key} ${nameOfThing(key)} ×`, () => { things = things.filter((k) => k !== key); showThings(); }); b.setAttribute('aria-label', `Alisin: ${nameOfThing(key)}`); return b; }));
    $('sceneFound').replaceChildren(...search($('sceneFind').value).filter(([key]) => !things.includes(key)).map(([key, name]) => thingButton(key, `${key} ${name}`, () => { things = [...things.slice(0, MOST_THINGS - 1), key]; $('sceneFind').value = ''; showThings(); })));
  }
  $('sceneFind').addEventListener('input', showThings);
  $('sceneFind').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); $('sceneFound').querySelector('button')?.click(); } });
  // How a scene is drawn now, also one of an older version.
  const OLD_PLACE = { room: 'home', field: 'farm', sea: 'beach', night: 'city' };
  const drawOf = (scene) => cleanDraw({ ...scene.draw, ...(scene.set?.place && { place: OLD_PLACE[scene.set.place] || scene.set.place, ...(scene.set.place === 'night' && { time: 'night' }) }), ...(scene.set?.things?.length && { show: scene.set.things.map((n) => ICONS[n] || n) }), ...(scene.set?.layout && { act: { side: 'point', arc: 'think', finish: 'cheer' }[scene.set.layout] || '' }) });
  const readDraw = () => cleanDraw({ show: things, ...Object.fromEntries(Object.entries(PARTS).map(([key, [id]]) => [key, $(id).value])) }, true);
  let was = null; // what the dialog said when it opened
  function openScene(scene) {
    editing = scene;
    const i = gen.scenes.indexOf(scene); // -1: a new one
    $('sceneTitle').textContent = i < 0 ? 'Bagong eksena' : `Eksena ${i + 1}`;
    $('sceneSay').value = scene.say;
    $('scenePicture').value = scene.picture;
    const drawn = drawOf(scene);
    for (const [key, [id]] of Object.entries(PARTS)) $(id).value = drawn[key];
    things = drawn.show.map((e) => keyOf(e) || e);
    $('sceneFind').value = '';
    showThings();
    loadArt().then(() => { things = [...new Set(things.map((e) => keyOf(e)).filter(Boolean))]; was = readDraw(); showThings(); });
    was = readDraw();
    $('sceneAll').checked = false;
    $('sceneAllPart').hidden = !local();
    $('sceneStyle').value = gen.style || '';
    $('sceneToon').hidden = !local();
    $('sceneOrder').hidden = local();
    $('sceneAgain').parentElement.hidden = local() || !scene.video;
    $('sceneAgain').checked = false;
    $('sceneAgainCost').textContent = paid() ? ` (${dollars(PRICE[paid()])})` : '';
    $('sceneUp').disabled = i < 1;
    $('sceneDown').disabled = i < 0 || i === gen.scenes.length - 1;
    $('sceneDelete').disabled = i < 0 || gen.scenes.length === 1;
    $('sceneDialog').showModal();
  }
  // Drawn scenes are made again when they changed; the last one is drawn differently, so its place counts too.
  const redraw = (scenes) => { for (const s of scenes) if (s.drawn) Object.assign(s, { video: null, drawn: false }); };
  async function changed() {
    gen.auto = false; // the user is at work here, so the edit waits for the button
    await save();
    render();
    if (here() && missing().length && !gen.hold && !toPay()) run();
  }
  $('sceneForm').addEventListener('submit', (event) => {
    event.preventDefault();
    const scene = editing;
    const say = $('sceneSay').value.trim();
    const picture = $('scenePicture').value.trim();
    if (PLUGINS[gen.plugin].direct ? !picture : !say && !picture) return status('Isulat muna ang eksena.', true);
    if (say !== scene.say && scene.audio && !confirm('Mabubura ang boses ng eksenang ito dahil nagbago ang sasabihin. Ituloy?')) return undefined;
    if (say !== scene.say) Object.assign(scene, { audio: null, voiceSeconds: 0 });
    const draw = readDraw();
    const style = $('sceneStyle').value;
    const drawn = JSON.stringify(draw) !== JSON.stringify(was);
    const all = $('sceneAll').checked && draw.who;
    if (style !== (gen.style || '') || all) redraw(gen.scenes);
    else if (drawn || say !== scene.say || picture !== scene.picture) redraw([scene]);
    if (paid() === 'image' && (picture !== scene.picture || $('sceneAgain').checked)) { // a new picture, for this scene alone, and only after a press
      Object.assign(scene, { still: null, like: null });
      running = false;
      working('');
    }
    if (drawn) Object.assign(scene, { draw, set: {} });
    else if (picture !== scene.picture) scene.draw = null; // the things of the old picture
    Object.assign(scene, { say, picture, error: '' });
    if (drawn || all) gen.who = ''; // now every scene has its own person
    if (all) for (const s of gen.scenes) Object.assign(s, { draw: { ...drawOf(s), who: draw.who, own: true }, set: {} });
    gen.style = style;
    if (!gen.scenes.includes(scene)) { redraw(gen.scenes.slice(-1)); gen.scenes.push(scene); }
    if ($('sceneAgain').checked) Object.assign(scene, { video: null, job: null });
    $('sceneDialog').close();
    return changed();
  });
  const move = (step) => {
    const i = gen.scenes.indexOf(editing);
    [gen.scenes[i], gen.scenes[i + step]] = [gen.scenes[i + step], gen.scenes[i]];
    redraw([gen.scenes[i], gen.scenes[i + step]]);
    $('sceneDialog').close();
    changed();
  };
  $('sceneUp').addEventListener('click', () => move(-1));
  $('sceneDown').addEventListener('click', () => move(1));
  $('sceneDelete').addEventListener('click', () => {
    if (!confirm('Burahin ang eksenang ito?')) return;
    gen.scenes = gen.scenes.filter((s) => s !== editing);
    redraw(gen.scenes.slice(-1));
    $('sceneDialog').close();
    changed();
  });
  $('sceneCancel').addEventListener('click', () => $('sceneDialog').close());
  $('shotsAdd').addEventListener('click', () => openScene({ say: '', picture: '', motion: 'slow push in' }));

  // The voice of the user for one scene. Its length also sets the length of the scene.
  async function record(scene) {
    if (recording) { recording.recorder.stop(); return; }
    let stream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch (error) {
      console.warn(error);
      status('Hindi mabuksan ang mikropono. Payagan ito sa settings ng browser.', true);
      return;
    }
    const recorder = new MediaRecorder(stream);
    const chunks = [];
    recorder.ondataavailable = (e) => chunks.push(e.data);
    recorder.onstop = async () => {
      for (const track of stream.getTracks()) track.stop();
      try {
        const audio = new Blob(chunks, { type: recorder.mimeType });
        const context = new AudioContext();
        const { duration } = await context.decodeAudioData(await audio.arrayBuffer()).finally(() => context.close());
        if (duration < 0.3) throw new Error('too short');
        Object.assign(scene, { audio, voiceSeconds: duration, own: true });
        if (scene.drawn) scene.video = null; // an animation is made again at the length of the voice
        status(`Na-record ang boses (${duration.toFixed(1)} segundo).`);
      } catch (error) {
        console.warn(error);
        status('Walang na-record. Subukan ulit.', true);
      }
      recording = null;
      await save();
      render();
      if (here() && missing().length && !running && !toPay()) run();
    };
    recording = { scene, recorder };
    recorder.start();
    status('Nagre-record. Basahin ang eksena, tapos pindutin ang Itigil ang record.');
    render();
  }

  // Draws the scenes that have no clip yet, one after the other.
  async function draw() {
    const mine = gen;
    const my = ++turn;
    const stopped = () => !running || gen !== mine || turn !== my;
    running = true;
    halt = '';
    const lock = await navigator.wakeLock?.request('screen').catch(() => null);
    const story = mine.scenes.map((s) => s.picture).join(' ');
    const verb = local() ? 'Iginuguhit' : 'Pinagagalaw';
    render();
    await speak(); // first, because a scene is as long as its voice
    try {
      for (let scene; !stopped() && (scene = missing()[0]);) {
        const i = mine.scenes.indexOf(scene);
        const seconds = secondsFor(scene);
        const sign = () => JSON.stringify([secondsFor(scene), scene.say, scene.picture, scene.set, scene.draw, mine.who]);
        const before = sign();
        const canvas = Object.assign(document.createElement('canvas'), { width: 168, height: 224 });
        const small = canvas.getContext('2d');
        drawing = { scene, canvas, part: 0 };
        const onFrame = (picture, part) => {
          const scale = Math.max(168 / picture.width, 224 / picture.height);
          small.drawImage(picture, (168 - picture.width * scale) / 2, (224 - picture.height * scale) / 2, picture.width * scale, picture.height * scale);
          if (drawing?.scene === scene) drawing.part = part;
        };
        let video;
        if (local()) {
          working(`${verb} ang eksena ${i + 1}`);
          render();
          video = await makeToon(planScene(scene, i, mine.scenes.length, story, mine.who, mine.style), mine.shape, seconds, onFrame, stopped, mine.quiet);
        } else {
          const lead = scene.like || scene;
          if (!lead.still) {
            drawing.part = null;
            working(`Ginagawa ang larawan ${i + 1}`);
            render();
            lead.still = await askPicture(lead.picture, mine.shape, { style: 'film' }); // kept, so it is paid once
            await save();
            if (stopped()) break;
            drawing.part = 0;
          }
          working(`${verb} ang eksena ${i + 1}`);
          render();
          const again = mine.scenes.slice(0, i).filter((s) => (s.like || s) === lead).length;
          video = await movingPicture(lead.still, mine.shape, seconds, i, again, onFrame, stopped);
        }
        if (!video) break;
        if (sign() !== before || !mine.scenes.includes(scene)) continue; // it was changed in the meantime
        Object.assign(scene, { video, drawn: true, job: null, error: '' });
        if (mine.keep) savedFile(video, i);
        tell(`${local() ? 'Naiguhit' : 'Napagalaw'} ang eksena ${i + 1}`);
        note(`${local() ? 'Naiguhit' : 'Napagalaw'} ang eksena ${i + 1} sa ${mine.scenes.length}`);
        await save();
      }
    } catch (error) {
      console.warn(error);
      if (error.status === 403 && /API key/.test(error.message) && paid()) setKey(mine.plugin, '');
      halt = error.message;
      note(`Hindi natuloy: ${error.message}`, true);
      status(error.message, true);
    }
    lock?.release().catch(() => {});
    if (gen !== mine || turn !== my) return;
    drawing = null;
    running = false;
    working('');
    finish();
  }

  async function run() {
    if (running) return undefined;
    gen.hold = false;
    if (local()) return draw();
    if (!await ready() || running) return undefined;
    if (needsKey()) { halt = noKey(gen.plugin); render(); return undefined; }
    if (here()) return draw();
    const mine = gen;
    const my = ++turn;
    const going = () => running && gen === mine && turn === my;
    running = true;
    halt = '';
    [after, full] = [0, 0];
    const lock = await navigator.wakeLock?.request('screen').catch(() => null); // a sleeping phone stops the page
    const sayWork = () => working(missing().some((s) => s.job) ? 'Ginagawa ang mga clip' : full ? 'Naghihintay sa pila' : 'Ipinapadala ang utos');
    let failures = 0;
    for (const s of gen.scenes) if (!s.video) s.error = '';
    render();
    await speak();
    while (going()) {
      const open = missing().filter((s) => !s.error);
      if (!open.length) break;
      const next = Date.now() >= after && open.find((s) => !s.job);
      sayWork();
      for (const scene of [...(next ? [next] : []), ...open.filter((s) => s.job && s !== next)]) {
        try {
          const order = scene.job ? { job: scene.job } : { prompt: orderOf(scene), seconds: secondsFor(scene), shape: mine.shape };
          if (!scene.job && paid() && !may(PRICE.video)) { running = false; halt = overLimit(); status(halt, true); break; }
          if (!scene.job) { sending = scene; render(); }
          const answer = await ask('motion', { plugin: paid() ? 'fal' : 'agnes', ...order }, keyHeader(mine.plugin));
          failures = 0;
          if (!scene.job) {
            Object.assign(scene, { job: (await answer.json()).job, by: mine.plugin, sent: Date.now() });
            if (paid()) count('video');
            full = 0;
            tell(`Tinanggap ng ${maker()} ang eksena ${mine.scenes.indexOf(scene) + 1}`);
          } else if (answer.status !== 202) {
            const video = await answer.blob();
            if (gen !== mine) break;
            Object.assign(scene, { video, job: null });
            const i = mine.scenes.indexOf(scene);
            if (mine.keep) savedFile(video, i);
            tell(`Nakuha ang clip ${i + 1}`);
            note(`Nakuha ang AI clip ${i + 1} sa ${mine.scenes.length}`);
          }
        } catch (error) {
          if (error.status === 429) {
            after = Date.now() + REST;
            full++;
            tell(`Puno ang pila ng ${maker()} (subok ${full})`);
            if (full >= LONG && !paid() && !missing().some((s) => s.job)) {
              const name = maker();
              note(`Puno pa rin ang ${name}, kaya iginuhit na ng bot ang mga eksena.`, true);
              status(`Puno ang pila ng ${name}. Iguguhit na lang ng bot ang mga eksena para matapos ang video.`);
              lock?.release().catch(() => {});
              return change('toon');
            }
          } else if (error.status === 422) {
            Object.assign(scene, { job: null, error: error.message });
            tell(`Hindi natuloy ang eksena ${mine.scenes.indexOf(scene) + 1}`);
          } else if ([400, 401, 402, 403].includes(error.status) || ++failures >= 6) {
            running = false;
            halt = `${error.message} Nakahinto muna.`;
            note(`Hindi natuloy: ${error.message}`, true);
            status(error.message, true);
            if (error.status === 403 && /API key/.test(error.message)) setKey(mine.plugin, '');
            break;
          }
        }
        sending = null;
        if (gen === mine) await save();
        if (!going()) break;
        render();
      }
      if (going()) sayWork();
      if (going() && missing().some((s) => !s.error)) await pause(LOOK_AGAIN);
    }
    lock?.release().catch(() => {});
    if (gen !== mine || turn !== my) return undefined;
    sending = null;
    running = false;
    working('');
    return finish();
  }

  async function receive(files) {
    const videos = files.filter((f) => f.type.startsWith('video/') || /\.(mp4|webm|mov|m4v)$/i.test(f.name));
    if (!videos.length) return status('Walang video sa pinili mo.', true);
    gen.scenes = fill(gen.scenes, videos);
    await save();
    note(`Nakuha ang ${videos.length} AI clip`);
    show('screenShots');
    if (!missing().length) stopWatching();
    return finish();
  }

  function stopWatching() {
    clearInterval(watching);
    watching = null;
  }
  // New videos in a folder are taken by themselves, once they stop growing.
  async function watch() {
    if (watching) { stopWatching(); return render(); }
    let folder;
    try {
      folder = await window.showDirectoryPicker({ id: 'ai-video', mode: 'read', startIn: 'downloads' });
    } catch (error) {
      return error.name === 'AbortError' ? undefined : status('Hindi mabuksan ang folder. Gamitin ang Kunin sa file manager.', true);
    }
    const since = Date.now() - 2000;
    const sizes = new Map();
    const taken = new Set();
    let looking = false;
    watching = setInterval(async () => {
      if (looking) return;
      looking = true;
      try {
        const found = [];
        for await (const handle of folder.values()) {
          if (handle.kind !== 'file' || taken.has(handle.name) || !/\.(mp4|webm|mov|m4v)$/i.test(handle.name)) continue;
          const file = await handle.getFile();
          if (file.lastModified < since || !file.size) continue;
          if (sizes.get(handle.name) === file.size) found.push(file);
          sizes.set(handle.name, file.size);
        }
        found.forEach((f) => taken.add(f.name));
        if (found.length && watching) await receive(found.sort((a, b) => a.lastModified - b.lastModified));
      } catch (error) { console.warn(error); }
      looking = false;
    }, 3000);
    status('Binabantayan na ang folder. Kusang kukunin ang bagong video.');
    return render();
  }

  $('genStart').addEventListener('click', async () => {
    const topic = $('genIdea').value.trim();
    if (!topic) return status('Isulat muna ang ideya ng video.', true);
    const plugin = $('genPlugin').value;
    if (PLUGINS[plugin].direct && !key(plugin)) {
      const given = $('genKey').value.trim();
      if (!given) { $('genKey').focus(); return status(noKey(plugin), true); }
      setKey(plugin, given);
      $('genKey').value = '';
    }
    const { paid: kind } = PLUGINS[plugin];
    if (kind && !may(costOf(kind, Number($('genSeconds').value)))) return status(overLimit(), true);
    if (!gen?.done && gen?.scenes.some((s) => s.video) && !confirm('Mapapalitan ang mga clip na nakuha na. Ituloy?')) return undefined;
    if (!await ready()) return undefined;
    const to = $('genLanguage').value;
    const voice = await chosenVoice(to);
    if (voice === null) return undefined;
    status('');
    $('genStart').disabled = true;
    working('Isinusulat ang mga eksena…');
    try {
      if (PLUGINS[plugin].direct) await ask('motion', { plugin: kind ? 'fal' : plugin, check: true }, keyHeader(plugin));
      const seconds = Number($('genSeconds').value);
      let scenes;
      try {
        ({ scenes } = await (await ask('story', { topic, to, seconds })).json());
      } catch (error) { // no free AI left: the idea itself is the order
        if (![429, 503].includes(error.status)) throw error;
        scenes = simpleScenes(topic, Math.round(seconds / 6));
        status('Ubos ang libreng AI, kaya simpleng eksena muna at walang captions.');
      }
      running = false;
      stopWatching();
      gen = { topic, shape: $('genShape').value, plugin, auto: true, keep: $('genKeep').checked, quiet: !$('genSounds').checked, voice, to, who: $('genWho').value, style: $('genStyle').value, scenes };
      if (kind === 'image') shareOut(scenes.length, seconds).forEach((lead, i) => { if (lead !== i) scenes[i].like = scenes[lead]; });
      halt = '';
      localStorage.setItem('gen-plugin', plugin);
      await save();
      show('screenShots');
      render();
      if (direct()) run();
    } catch (error) {
      note(`Hindi natuloy: ${error.message}`, true);
      if (error.status === 403) setKey(plugin, '');
      status(error.message, true);
      showPlugin();
    } finally {
      $('genStart').disabled = false;
      if (!running) working('');
    }
    return undefined;
  });
  $('shotsGo').addEventListener('click', () => {
    if (running) { running = false; working(''); return render(); }
    const given = $('shotsKey').value.trim();
    if (needsKey() && !given) { $('shotsKey').focus(); return status(noKey(gen.plugin), true); }
    if (given) setKey(gen.plugin, given);
    $('shotsKey').value = '';
    return run();
  });
  // The same scenes, made by another generator. Clips that are there stay.
  async function change(plugin) {
    running = false;
    halt = '';
    drawing = null;
    working('');
    stopWatching();
    gen.plugin = plugin;
    for (const s of gen.scenes) Object.assign(s, { error: '', ...(!here() && s.job && (s.by || 'agnes') !== plugin && { job: null }) }); // an order of one generator means nothing to another
    if (paid() === 'image') {
      const all = gen.scenes;
      const lack = missing();
      shareOut(lack.length || 1, all.reduce((sum, s) => sum + (s.video ? 0 : secondsFor(s)), 0)).forEach((lead, i) => { if (lack[i] && !lack[i].still) lack[i].like = lead === i ? null : lack[lead]; });
    }
    await save();
    render();
    if (local()) run();
  }
  $('shotsPlugin').addEventListener('change', () => change($('shotsPlugin').value));
  $('shotsToon').addEventListener('click', () => change('toon'));
  $('shotsPick').addEventListener('click', () => $('shotsFile').click());
  $('shotsFile').addEventListener('change', () => { const files = [...$('shotsFile').files]; $('shotsFile').value = ''; if (files.length) receive(files); });
  $('shotsFolder').addEventListener('click', watch);
  $('shotsEdit').addEventListener('click', startEdit);
  $('shotsNew').addEventListener('click', () => { showPlugin(); show('screenGen'); });
  $('genPlugin').value = Object.hasOwn(PLUGINS, localStorage.getItem('gen-plugin')) ? localStorage.getItem('gen-plugin') : 'toon';
  showPlugin();
  showVoices();

  // Makes what is still missing and edits it, for the button that runs the whole office. Returns why it could not go on, or nothing.
  async function complete() {
    if (!gen || gen.done) return '';
    if (!direct() && missing().length) return `Hinihintay ang ${missing().length} clip mula sa ${PLUGINS[gen.plugin].name}.`;
    if (needsKey() && missing().length) return `Kailangan ng API key ng ${keyName(gen.plugin)}.`;
    const mine = gen;
    const { auto } = mine;
    show('screenShots');
    mine.auto = false; // the edit is started here, so that it can be waited for
    if (missing().length && !running) await run();
    while (gen === mine && running) await pause(300);
    mine.auto = auto;
    if (gen !== mine) return 'Napalitan ang ideya.';
    if (missing().length) return halt || 'Nahinto ang mga clip.';
    stopWatching();
    await speak();
    working('');
    if (gen !== mine) return 'Napalitan ang ideya.';
    return await edit(mine.scenes.filter((s) => s.video), mine.shape) || '';
  }
  // Makes a whole video from an idea, without questions: drawn on this device, so without a key, a queue or costs.
  // Returns { problem, voice }: why it did not work, and the voice that read it.
  async function begin(topic, { seconds = Number($('genSeconds').value), shape = $('genShape').value, to = $('genLanguage').value } = {}) {
    running = false;
    turn++;
    [halt, drawing] = ['', null];
    stopWatching();
    working('Isinusulat ang mga eksena…');
    let scenes;
    try {
      ({ scenes } = await (await ask('story', { topic, to, seconds })).json());
    } catch (error) {
      if (![429, 503].includes(error.status)) { working(''); return { problem: error.message }; }
      scenes = simpleScenes(topic, Math.round(seconds / 6));
      note('Ubos ang libreng AI, kaya simpleng eksena muna at walang captions.', true);
    }
    const kept = voiceKept(to);
    const voice = (needsGoogle(kept, to === 'tl') && !geminiKey()) || (kept === 'like' && !loadVoice()) || (kept === 'copy' && !(await lookForCopy().catch(() => ({}))).name) ? '' : kept;
    gen = { topic, shape, plugin: 'toon', auto: false, keep: false, quiet: !$('genSounds').checked, voice, to, who: $('genWho').value, style: $('genStyle').value, scenes };
    await save();
    const problem = await complete();
    return { problem, voice };
  }
  // Changes from the chat: [{ change, number, say, draw }] by the numbers of now. Only what changed is drawn and read again; then the video is edited anew.
  async function revise(changes, style) {
    const old = [...gen.scenes];
    const next = old.map((s) => [s]);
    const front = [];
    for (const c of changes) {
      const scene = old[c.number - 1];
      if (c.change === 'remove') { next[c.number - 1] = next[c.number - 1].filter((s) => s !== scene); continue; }
      if (c.change === 'add') { (next[c.number - 1] || front).push({ say: c.say, picture: c.say, motion: 'slow push in', draw: c.draw, set: {} }); continue; }
      if (c.say && c.say !== scene.say) Object.assign(scene, { say: c.say, audio: null, voiceSeconds: 0 });
      Object.assign(scene, { draw: c.draw, set: {} });
      redraw([scene]);
    }
    const all = [...front, ...next.flat()].slice(0, 20);
    if (!all.length) throw new Error('Hindi puwedeng mawala ang lahat ng eksena.');
    if (old.at(-1) !== all.at(-1)) redraw([old.at(-1)]);
    if (changes.some((c) => c.change === 'edit')) gen.who = '';
    if (style !== 'same' && (style === 'flat' ? '' : style) !== (gen.style || '')) { gen.style = style === 'flat' ? '' : style; redraw(all); }
    Object.assign(gen, { scenes: all, done: false, auto: false, open: false });
    await save();
    return complete();
  }
  return {
    begin,
    revise,
    // The scenes for the chat, when they are drawn here and so can be changed without costs.
    scenes: () => (gen && local() ? gen.scenes.map((s) => ({ say: s.say, draw: { ...drawOf(s), ...(gen.who && { who: { lalaki: 'man', babae: 'woman', bata: 'boy' }[gen.who] || gen.who }) } })) : []),
    complete,
    busy: () => running,
    halt() { if (running) { running = false; working(''); render(); } },
    topic: () => (gen && !gen.done ? gen.topic : ''),
    left: () => (gen && !gen.done ? missing().length || 'edit' : 0),
    receive,
    active: () => Boolean(gen && !gen.done),
    kept: () => Boolean(gen?.done),
    wants: () => Boolean(gen && !gen.done && !direct() && missing().length),
    open() { showPlugin(); show(gen && !gen.done ? 'screenShots' : 'screenGen'); render(); },
    // Back to the scenes of the finished video, to change them and edit again.
    async again() {
      Object.assign(gen, { done: false, auto: false, open: true });
      halt = '';
      await save();
      show('screenShots');
      render();
    },
    // The owner does not want this video any more.
    async drop() {
      running = false;
      turn++;
      [drawing, gen, halt] = [null, null, ''];
      stopWatching();
      working('');
      await store.write('gen', null).catch(() => {});
    },
    // The scenes stay after the edit, so that they can still be changed.
    async ended(well) {
      if (!gen) return;
      Object.assign(gen, { done: well, open: false });
      await save();
    },
    async restore() {
      gen = await store.read('gen').catch(() => null) || null;
      if (gen?.done) return false;
      if (gen) Object.assign(gen, { hold: false, auto: true }); // of an older version, which waited for the owner to read or to record
      if (gen && direct() && missing().length) {
        if (local() || sessionStorage.getItem('editor-password')) run();
        else halt = 'Nakahinto dahil isinara o ni-refresh ang page. Pindutin ang Ituloy at ilagay ang password.';
      }
      return Boolean(gen);
    },
  };
}
