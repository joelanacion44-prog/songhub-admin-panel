// Makes a video from a topic: the AI writes the scenes, then makes a picture, a voice and a moving video for each.
// Everything made is kept in this browser at once, because pictures and videos cost credit.

import { dollars, falKey, PRICE as FAL } from './paid.js';

const PRICE = { picture: 0.02, letter: 0.00004, videoSecond: 0.094 };
const RATIO = { '9:16': [720, 1280], '16:9': [1280, 720], '1:1': [960, 960] };
const LOOK_AGAIN = 8000; // ms between questions about a video that is being made

const wordsOf = (text) => text.trim().split(/\s+/).filter(Boolean);

// How long a scene is shown: as long as its voice, or as long as reading it takes.
export const secondsOf = (scene) => (scene.rest || 0) + (scene.voiceSeconds // rest: a moment without words after it, so that the video gets the length that was chosen
  ? scene.voiceSeconds + 0.3
  : Math.max(2.5, wordsOf(scene.say).length / 2.3 + 0.4));
export const videoSeconds = (scene) => Math.min(10, Math.max(3, Math.ceil(secondsOf(scene))));

export const costOf = {
  picture: () => (falKey() ? FAL.image : PRICE.picture),
  voice: (scene) => scene.say.length * PRICE.letter,
  video: (scene) => videoSeconds(scene) * PRICE.videoSecond,
};
// Without a card in Vercel only the free tools work, so the others are not shown.
const canPay = (story) => !['card', 'none'].includes(story.why);
const CAMERA = [['', 'Kusa'], ['zoomIn', 'Palapit'], ['zoomOut', 'Palayo'], ['panLeft', 'Pakaliwa'], ['panRight', 'Pakanan'], ['still', 'Walang galaw']];

const total = (scenes, kind) => scenes.reduce((n, s) => n + costOf[kind](s), 0);
const money = (n) => (n < 0.1 ? dollars(n) : `$${n.toFixed(2)}`);

// Spreads the words of a scene over its time; longer words take longer to say.
export function timeWords(text, start, seconds) {
  const words = wordsOf(text);
  const weights = words.map((w) => w.length + 2 + (/[.?!,]$/.test(w) ? 3 : 0));
  const perWeight = seconds / weights.reduce((a, b) => a + b, 0);
  let at = start;
  return words.map((word, i) => {
    const from = at;
    at += weights[i] * perWeight;
    return { word, start: from, end: at };
  });
}

// The first frame of an AI video: cut to the shape of the video and small enough to send.
async function firstFrame(blob, shape) {
  const [width, height] = RATIO[shape];
  const image = await createImageBitmap(blob);
  const canvas = Object.assign(document.createElement('canvas'), { width, height });
  const scale = Math.max(width / image.width, height / image.height);
  const [w, h] = [image.width * scale, image.height * scale];
  canvas.getContext('2d').drawImage(image, (width - w) / 2, (height - h) / 2, w, h);
  image.close();
  for (let quality = 0.9; ; quality -= 0.15) {
    const data = canvas.toDataURL('image/jpeg', quality).split(',')[1];
    if (data.length <= 280000 || quality < 0.2) return data;
  }
}

export function createStory({ api, passwordReady, store, newId, measure, place }) {
  const $ = (id) => document.getElementById(id);
  const dialog = $('story');
  let story = null; // { by, why, shape, style, voice, scenes }
  let task = ''; // what is being made now; only one thing at a time
  let polling = false;
  let recording = null; // { scene, recorder }
  let target = null; // the scene that gets the picture being picked
  const urls = new WeakMap();
  const urlOf = (blob) => {
    if (!urls.has(blob)) urls.set(blob, URL.createObjectURL(blob));
    return urls.get(blob);
  };

  const save = () => store.write('story', story).catch((error) => {
    console.warn(error);
    say('Hindi ma-save ang gawa sa browser na ito. Ilagay agad sa editor bago isara ang page.', true);
  });
  function say(message, bad = false) {
    $('storyStatus').textContent = message;
    $('storyStatus').classList.toggle('bad', bad);
  }
  const sayError = (error) => {
    console.warn(error);
    say(error instanceof TypeError ? 'Hindi maabot ang server. I-check ang internet.' : error.message, true);
  };
  const post = (path, body) => api(path, 'application/json', JSON.stringify(body));

  async function run(label, work) {
    if (task || !await passwordReady()) return;
    task = label;
    say(label);
    render();
    try {
      await work();
    } catch (error) {
      sayError(error);
    } finally {
      task = '';
      render();
    }
  }
  // Goes through the scenes one by one, so a limit or an error keeps everything already made.
  const each = (scenes, label, make, done) => run(label, async () => {
    for (const [i, scene] of scenes.entries()) {
      if (scenes.length > 1) say(`${label} ${i + 1} sa ${scenes.length}`);
      await make(scene);
      await save();
      render();
    }
    say(done);
  });
  const agree = (what, cost, own) => confirm(`${what}. Gagastos ito ng mga ${money(cost)} sa ${own ? 'fal.ai account' : 'AI Gateway credit'} mo. Ituloy?`);

  /* ---------- making ---------- */

  async function makePicture(scene) {
    const response = await post('picture', { prompt: scene.picture, style: story.style, shape: story.shape });
    const blob = await response.blob();
    story.freePictures = response.headers.has('x-free');
    Object.assign(scene, { image: blob, video: null, job: null });
  }
  async function makeVoice(scene) {
    const text = scene.say;
    const blob = await (await post('voice', { text, voice: story.voice })).blob();
    const seconds = await measure(blob);
    if (scene.say === text) Object.assign(scene, { audio: blob, voiceSeconds: seconds, own: false });
  }
  // The owner's own voice, one scene at a time. It is free and sets how long the scene is shown.
  async function record(scene) {
    if (recording) return recording.recorder.stop();
    let stream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch (error) {
      console.warn(error);
      return say('Hindi mabuksan ang mikropono. Payagan ito sa settings ng browser.', true);
    }
    const recorder = new MediaRecorder(stream);
    const chunks = [];
    recorder.ondataavailable = (e) => chunks.push(e.data);
    recorder.onstop = async () => {
      for (const track of stream.getTracks()) track.stop();
      try {
        const audio = new Blob(chunks, { type: recorder.mimeType });
        const voiceSeconds = await measure(audio);
        Object.assign(scene, { audio, voiceSeconds, own: true });
        await save();
        say(`Na-record ang boses (${voiceSeconds.toFixed(1)} segundo).`);
      } catch (error) {
        console.warn(error);
        say('Walang na-record. Subukan ulit.', true);
      }
      recording = null;
      task = '';
      render();
    };
    recording = { scene, recorder };
    task = 'Nagre-record';
    recorder.start();
    say('Nagre-record. Basahin ang script ng eksena, tapos pindutin ang Itigil.');
    render();
  }
  async function startVideo(scene) {
    const image = await firstFrame(scene.image, story.shape);
    const { job } = await (await post('motion', { image, motion: scene.motion, seconds: videoSeconds(scene), shape: story.shape })).json();
    Object.assign(scene, { job, video: null });
    poll();
  }
  async function poll() {
    if (polling) return;
    polling = true;
    let failures = 0;
    while (failures < 5 && story?.scenes.some((s) => s.job)) {
      await new Promise((resolve) => { setTimeout(resolve, LOOK_AGAIN); });
      for (const scene of story?.scenes.filter((s) => s.job) || []) {
        const { job } = scene;
        try {
          const response = await post('motion', { job });
          failures = 0;
          if (response.status === 202) continue;
          const video = await response.blob();
          if (scene.job !== job) continue;
          Object.assign(scene, { video, job: null });
          await save();
          if (!task) say('Tapos na ang isang AI video.');
        } catch (error) {
          if (error.status === 422) { scene.job = null; await save(); } else failures = error.status === 401 ? 5 : failures + 1;
          sayError(error);
          if (failures >= 5) break;
        }
      }
      render();
    }
    polling = false;
    render();
  }

  /* ---------- screen ---------- */

  const make = (tag, values = {}, ...children) => {
    const el = Object.assign(document.createElement(tag), values);
    el.append(...children);
    return el;
  };
  const button = (text, onclick, disabled = false) => make('button', { type: 'button', textContent: text, onclick, disabled });
  function field(scene, key, label, max, changed) {
    const input = make('textarea', { rows: key === 'motion' ? 2 : 3, maxLength: max, value: scene[key] });
    input.addEventListener('change', () => { scene[key] = input.value.trim(); changed?.(); save(); render(); });
    return make('label', {}, `${label} `, input);
  }

  function card(scene, index) {
    const locked = Boolean(task);
    const picture = make('div', { className: 'scene-picture' });
    picture.style.aspectRatio = story.shape.replace(':', '/');
    if (scene.video) picture.append(make('video', { src: urlOf(scene.video), muted: true, loop: true, playsInline: true, controls: true }));
    else if (scene.image) picture.append(make('img', { src: urlOf(scene.image), alt: `Larawan ng eksena ${index + 1}` }));
    else picture.append(make('span', { textContent: 'Wala pang larawan' }));
    const state = scene.job ? (polling ? 'Ginagawa ang AI video. Ilang minuto ito.' : 'May AI video na hindi pa nakukuha.') : `${secondsOf(scene).toFixed(1)} segundo${scene.audio ? ', may boses' : ''}`;

    const actions = make('div', { className: 'actions' });
    if (scene.job) {
      if (!polling) actions.append(button('Tingnan ulit', async () => { if (await passwordReady()) { poll(); render(); } }));
    } else {
      actions.append(
        button(`${scene.image ? 'Ibang larawan' : 'Gumawa ng larawan'}${story.freePictures ? '' : ` (${money(costOf.picture())})`}`, () => {
          if (scene.video && !confirm('Mawawala ang AI video ng eksenang ito. Ituloy?')) return;
          each([scene], 'Ginagawa ang larawan…', makePicture, 'Tapos na ang larawan.');
        }, locked || !scene.picture),
        button('Sariling larawan', () => { target = scene; $('storyFile').click(); }, locked),
      );
      if (scene.image && canPay(story)) {
        actions.append(button(`${scene.video ? 'Ulitin ang AI video' : 'Pagalawin'} (${money(costOf.video(scene))})`, () => {
          if (agree('Gagawing AI video ang larawan', costOf.video(scene))) each([scene], 'Ipinapadala ang larawan…', startVideo, 'Ginagawa na ang AI video. Ilang minuto ito; puwede kang magpatuloy.');
        }, locked));
      }
    }
    const isRecording = recording?.scene === scene;
    actions.append(button(isRecording ? 'Itigil ang recording' : scene.audio ? 'I-record ulit ang boses' : 'I-record ang boses', () => record(scene), locked && !isRecording));
    if (isRecording) actions.lastChild.className = 'primary';
    if (scene.audio && !isRecording) actions.append(make('audio', { src: urlOf(scene.audio), controls: true }));
    const camera = make('select', { onchange: () => { scene.move = camera.value; save(); } },
      ...CAMERA.map(([value, name]) => new Option(name, value, false, value === (scene.move || ''))));
    const details = make('details', { open: Boolean(scene.open) },
      make('summary', { textContent: 'Paglalarawan (English)' }),
      field(scene, 'picture', 'Ano ang nasa larawan', 800),
      field(scene, 'motion', 'Paano gagalaw', 300),
      button('Burahin ang eksena', () => {
        if (!confirm(`Burahin ang eksena ${index + 1}?`)) return;
        story.scenes.splice(index, 1);
        save();
        render();
      }, locked || story.scenes.length < 2));
    details.addEventListener('toggle', () => { scene.open = details.open; });
    return make('li', { className: 'scene' },
      picture,
      make('div', {},
        make('h3', { textContent: `Eksena ${index + 1}` }),
        make('p', { className: 'hint', textContent: state }),
        field(scene, 'say', 'Sasabihin', 300, () => { if (!scene.own) Object.assign(scene, { audio: null, voiceSeconds: 0 }); })),
      make('div', { className: 'scene-more' }, actions, ...(scene.video ? [] : [make('label', { className: 'camera' }, 'Galaw ng camera ', camera)]), details));
  }

  function render() {
    $('storyForm').hidden = Boolean(story);
    $('storyWork').hidden = !story;
    $('writeStory').disabled = Boolean(task);
    if (!story) return;
    const { scenes } = story;
    const noPicture = scenes.filter((s) => !s.image && s.picture);
    const noVoice = scenes.filter((s) => !s.audio && s.say);
    const still = scenes.filter((s) => s.image && !s.video && !s.job);
    const bulk = (id, list, text, kind) => {
      $(id).disabled = Boolean(task) || !list.length;
      $(id).textContent = list.length ? `${text} (${list.length}, mga ${money(total(list, kind))})` : `${text} ✓`;
    };
    bulk('allPictures', noPicture, 'Mga larawan', 'picture');
    if (story.freePictures && noPicture.length) $('allPictures').textContent = `Gawin ang ${noPicture.length} larawan (libre)`;
    const pay = canPay(story);
    for (const id of ['allVoices', 'allVideos']) $(id).hidden = !pay;
    $('storyVoice').parentElement.hidden = !pay;
    bulk('allVoices', noVoice, 'Boses', 'voice');
    bulk('allVideos', still, 'Pagalawin lahat', 'video');
    if (!still.length && !scenes.every((s) => s.video)) $('allVideos').textContent = 'Pagalawin lahat';
    $('storyBy').textContent = story.by === 'Claude' ? 'Isinulat ni Claude.' : 'Isinulat ng Groq.';
    $('storyFree').hidden = pay;
    $('storyHelp').hidden = !pay || story.by === 'Claude';
    $('storyVoice').value = story.voice;
    $('storyVoice').disabled = Boolean(task);
    $('storyDone').disabled = Boolean(task) || !scenes.some((s) => s.image || s.video);
    $('storyNew').disabled = Boolean(task);
    $('addScene').disabled = Boolean(task) || scenes.length >= 20;
    $('scenes').replaceChildren(...scenes.map(card));
  }

  $('writeStory').addEventListener('click', () => {
    const topic = $('storyTopic').value.trim();
    if (!topic) return say('Isulat muna ang paksa ng video.', true);
    run('Isinusulat ng AI ang script at mga eksena…', async () => {
      const { by, why, scenes, freePictures } = await (await post('story', { topic, to: $('storyLanguage').value, seconds: Number($('storySeconds').value) })).json();
      story = { by, why, freePictures, shape: $('storyShape').value, style: $('storyStyle').value, voice: 'babae', scenes: scenes.map((s) => ({ id: newId(), ...s })) };
      await save();
      say('Tapos na ang script. Basahin at ayusin muna, tapos gawin ang mga larawan.');
    });
  });
  const bulkButton = (id, list, kind, what, label, work, done) => $(id).addEventListener('click', () => {
    const scenes = story.scenes.filter(list);
    if ((kind === 'picture' && story.freePictures) || agree(`${what}: ${scenes.length}`, total(scenes, kind), kind === 'picture' && falKey())) each(scenes, label, work, done);
  });
  bulkButton('allPictures', (s) => !s.image && s.picture, 'picture', 'Mga larawang gagawin', 'Ginagawa ang larawan…', makePicture, 'Tapos na ang mga larawan.');
  bulkButton('allVoices', (s) => !s.audio && s.say, 'voice', 'Mga boses na gagawin', 'Ginagawa ang boses…', makeVoice, 'Tapos na ang boses.');
  bulkButton('allVideos', (s) => s.image && !s.video && !s.job, 'video', 'Mga AI video na gagawin', 'Ipinapadala ang larawan…', startVideo, 'Ginagawa na ang mga AI video. Ilang minuto ito.');

  $('storyVoice').addEventListener('change', () => {
    if (story.scenes.some((s) => s.audio && !s.own) && !confirm('Mabubura ang mga AI voice na nagawa na. Ituloy?')) { $('storyVoice').value = story.voice; return; }
    story.voice = $('storyVoice').value;
    for (const s of story.scenes) if (!s.own) Object.assign(s, { audio: null, voiceSeconds: 0 });
    save();
    render();
  });
  $('addScene').addEventListener('click', () => {
    story.scenes.push({ id: newId(), say: '', picture: '', motion: '', open: true });
    save();
    render();
    $('scenes').lastElementChild.querySelector('textarea').focus();
  });
  $('storyFile').addEventListener('change', async () => {
    const [file] = $('storyFile').files;
    $('storyFile').value = '';
    if (!file || !target) return;
    try {
      (await createImageBitmap(file)).close();
      if (target.video && !confirm('Mawawala ang AI video ng eksenang ito. Ituloy?')) return;
      Object.assign(target, { image: file, video: null, job: null });
      save();
      render();
    } catch (error) {
      console.warn(error);
      say('Hindi mabuksan ang larawan. Subukan ang JPG o PNG.', true);
    }
  });
  $('storyNew').addEventListener('click', () => {
    if (!confirm('Mabubura ang script, mga larawan at AI video rito. Ang nailagay na sa editor ay mananatili. Ituloy?')) return;
    story = null;
    store.erase('story').catch(() => {});
    say('');
    render();
  });
  $('storyDone').addEventListener('click', async () => {
    const missing = story.scenes.filter((s) => !s.image && !s.video).length;
    if (missing && !confirm(`May ${missing} eksenang walang larawan. Hindi sila isasama. Ituloy?`)) return;
    if (story.scenes.some((s) => s.job) && !confirm('May ginagawa pang AI video. Larawan muna ang ilalagay sa mga eksenang iyon. Ituloy?')) return;
    task = 'Inilalagay sa editor…';
    say(task);
    render();
    try {
      if (await place(story.scenes.filter((s) => s.image || s.video), story.shape)) dialog.close();
      say('');
    } catch (error) {
      sayError(error);
    } finally {
      task = '';
      render();
    }
  });
  $('storyClose').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => recording?.recorder.stop());

  return async function open() {
    if (!story && !task) {
      story = await store.read('story').catch(() => null) || null;
      if (story?.scenes.some((s) => s.job)) say('May AI video na hindi pa nakukuha. Pindutin ang Tingnan ulit.');
    }
    render();
    dialog.showModal();
  };
}
