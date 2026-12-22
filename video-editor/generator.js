// The AI Video bot: turns an idea into scenes, orders the clips from a generator, collects them and hands them to the Video Editor bot.
import * as store from './store.js';

// direct: the site orders and downloads by itself. The others are opened with the order already copied.
export const PLUGINS = {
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
const REST = 65000; // ms before ordering again after the generator said it is busy
const pause = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });

const secondsFor = (scene) => Math.min(12, Math.max(4, Math.ceil(scene.say.split(/\s+/).filter(Boolean).length / 2.3 + 0.6)));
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
  let watching = null;
  const save = () => store.write('gen', gen).catch(() => status('Hindi ma-save ang mga clip sa browser na ito.', true));
  const direct = () => PLUGINS[gen.plugin].direct;
  const missing = () => gen.scenes.filter((s) => !s.video);
  const key = () => localStorage.getItem(KEY) || '';

  for (const [id, { name, direct: auto }] of Object.entries(PLUGINS)) $('genPlugin').append(new Option(auto ? `${name} (diretso)` : name, id));
  function showPlugin() {
    const { direct: auto, name, site } = PLUGINS[$('genPlugin').value];
    $('genKeyPart').hidden = !auto || Boolean(key());
    $('genKeyChange').hidden = !auto || !key();
    $('genKeep').parentElement.hidden = !auto;
    $('genKeySite').href = site || '#';
    $('genAbout').textContent = auto
      ? 'Kusang gagawin at kukunin ang mga clip. Libre ito sa ngayon, pero puwedeng magbago. Huwag maglagay ng pribadong impormasyon.'
      : `Kokopyahin ang utos sa bawat eksena${site ? ` at bubuksan ang ${name}` : ''}. Pagkagawa ng video roon, kukunin ito rito.`;
  }
  $('genPlugin').addEventListener('change', showPlugin);
  $('genKeyChange').addEventListener('click', () => { localStorage.removeItem(KEY); showPlugin(); $('genKey').focus(); });

  function savedFile(blob, i) {
    const link = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: `ai-video-${i + 1}.mp4` });
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 60000);
  }

  function render() {
    if (!gen) return;
    const done = gen.scenes.length - missing().length;
    const { name, site } = PLUGINS[gen.plugin];
    $('shotsTitle').textContent = `${done} sa ${gen.scenes.length} clip ang handa`;
    $('shotsPart').value = done / gen.scenes.length;
    $('shotsNote').textContent = direct()
      ? (missing().length ? (running ? 'Ginagawa ng Agnes AI. Ilang minuto bawat clip. Iwanang bukas ang page.' : 'Nakahinto. Pindutin ang Ituloy.') : 'Kumpleto na ang mga clip.')
      : 'Gawin ang bawat eksena, i-download, tapos kunin dito.';
    $('shots').replaceChildren(...gen.scenes.map((scene, i) => {
      const li = make('li', '');
      const state = scene.video ? 'Handa na' : scene.error || (scene.job ? 'Ginagawa…' : direct() ? 'Nakapila' : 'Wala pa');
      const text = make('p', `${i + 1}. ${scene.say || scene.motion || 'Dagdag na clip'}`);
      li.append(text, make('small', state, scene.video ? 'yes' : scene.error ? 'no' : ''));
      if (!direct() && !scene.video) {
        const copy = Object.assign(make('button', site ? `Kopyahin at buksan ang ${name}` : 'Kopyahin ang utos'), { type: 'button' });
        copy.addEventListener('click', () => {
          navigator.clipboard?.writeText(`${orderOf(scene)}\n${gen.shape}, ${secondsFor(scene)} seconds.`).then(() => status(`Nakopya ang utos ng eksena ${i + 1}. I-paste sa ${name}.`), () => status('Hindi makopya ang utos.', true));
          if (site) window.open(site, '_blank', 'noopener');
        });
        li.append(copy);
      }
      return li;
    }));
    $('shotsGo').hidden = !direct() || !missing().length;
    $('shotsGo').textContent = running ? 'Ihinto muna' : 'Ituloy';
    $('shotsFolder').hidden = direct() || !window.showDirectoryPicker || !missing().length;
    $('shotsFolder').textContent = watching ? 'Itigil ang pagbabantay' : 'Bantayan ang folder ng downloads';
    $('shotsShare').hidden = direct();
    $('shotsEdit').hidden = !done;
    $('shotsEdit').textContent = missing().length ? `I-edit na ang ${done} clip` : 'I-edit na';
  }

  async function finish() {
    render();
    if (missing().length || !gen.auto) return;
    while (isBusy()) await pause(1000);
    if (gen && !missing().length) startEdit();
  }
  const startEdit = () => {
    stopWatching();
    edit(gen.scenes.filter((s) => s.video), gen.shape);
  };

  async function run() {
    if (running || !await ready()) return;
    const mine = gen;
    running = true;
    working('Gumagawa ng clip…');
    render();
    let after = 0; // no new order before this time
    let failures = 0;
    for (const s of gen.scenes) if (!s.video) s.error = '';
    while (running && gen === mine) {
      const open = missing().filter((s) => !s.error);
      if (!open.length) break;
      const next = Date.now() >= after && open.find((s) => !s.job);
      for (const scene of [...(next ? [next] : []), ...open.filter((s) => s.job && s !== next)]) {
        try {
          const order = scene.job ? { job: scene.job } : { prompt: orderOf(scene), seconds: secondsFor(scene), shape: mine.shape };
          const answer = await ask('motion', { plugin: 'agnes', ...order }, { 'x-plugin-key': key() });
          failures = 0;
          if (!scene.job) scene.job = (await answer.json()).job;
          else if (answer.status !== 202) {
            const video = await answer.blob();
            if (gen !== mine) return;
            Object.assign(scene, { video, job: null });
            const i = mine.scenes.indexOf(scene);
            if (mine.keep) savedFile(video, i);
            note(`Nakuha ang AI clip ${i + 1} sa ${mine.scenes.length}`);
          }
        } catch (error) {
          if (error.status === 429) after = Date.now() + REST;
          else if (error.status === 422) Object.assign(scene, { job: null, error: error.message });
          else if ([400, 401, 403].includes(error.status) || ++failures >= 6) {
            running = false;
            status(error.message, true);
            if (error.status === 403 && /API key/.test(error.message)) localStorage.removeItem(KEY);
            break;
          }
        }
        if (!running || gen !== mine) break;
        await save();
        render();
      }
      if (running && missing().some((s) => !s.error)) await pause(LOOK_AGAIN);
    }
    if (gen !== mine) return;
    running = false;
    working('');
    finish();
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
    if (PLUGINS[plugin].direct && !key()) {
      const given = $('genKey').value.trim();
      if (!given) { $('genKey').focus(); return status('Ilagay muna ang API key ng Agnes AI.', true); }
      localStorage.setItem(KEY, given);
      $('genKey').value = '';
    }
    if (gen?.scenes.some((s) => s.video) && !confirm('Mapapalitan ang mga clip na nakuha na. Ituloy?')) return undefined;
    if (!await ready()) return undefined;
    $('genStart').disabled = true;
    working('Isinusulat ang mga eksena…');
    try {
      if (PLUGINS[plugin].direct) await ask('motion', { plugin, check: true }, { 'x-plugin-key': key() });
      const seconds = Number($('genSeconds').value);
      let scenes;
      try {
        ({ scenes } = await (await ask('story', { topic, to: $('genLanguage').value, seconds })).json());
      } catch (error) { // no free AI left: the idea itself is the order
        if (![429, 503].includes(error.status)) throw error;
        scenes = simpleScenes(topic, Math.round(seconds / 6));
        status('Ubos ang libreng AI, kaya simpleng eksena muna at walang captions.');
      }
      running = false;
      stopWatching();
      gen = { topic, shape: $('genShape').value, plugin, auto: $('genAuto').checked, keep: $('genKeep').checked, scenes };
      await save();
      show('screenShots');
      render();
      if (direct()) run();
    } catch (error) {
      if (error.status === 403) localStorage.removeItem(KEY);
      status(error.message, true);
      showPlugin();
    } finally {
      $('genStart').disabled = false;
      if (!running) working('');
    }
    return undefined;
  });
  $('shotsGo').addEventListener('click', () => { if (running) { running = false; working(''); render(); } else run(); });
  $('shotsPick').addEventListener('click', () => $('shotsFile').click());
  $('shotsFile').addEventListener('change', () => { const files = [...$('shotsFile').files]; $('shotsFile').value = ''; if (files.length) receive(files); });
  $('shotsFolder').addEventListener('click', watch);
  $('shotsEdit').addEventListener('click', startEdit);
  $('shotsNew').addEventListener('click', () => { showPlugin(); show('screenGen'); });
  showPlugin();

  return {
    receive,
    active: () => Boolean(gen),
    wants: () => Boolean(gen && !direct() && missing().length),
    open() { showPlugin(); show(gen ? 'screenShots' : 'screenGen'); render(); },
    // The edit empties the storage of the project; the clips are only gone when it went well.
    async ended(well) {
      if (well) { gen = null; await store.erase('gen').catch(() => {}); } else if (gen) await save();
    },
    async restore() {
      gen = await store.read('gen').catch(() => null) || null;
      if (gen && direct() && missing().length && sessionStorage.getItem('editor-password')) run();
      return Boolean(gen);
    },
  };
}
