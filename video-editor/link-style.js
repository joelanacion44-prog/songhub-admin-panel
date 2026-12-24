// Copy style from a link. The video plays in the player of its own site, on this page. With the leave of the owner the page looks at that tab
// while it plays, measures the editing and forgets the pictures. Where a browser cannot do that (phones), the small pictures of the site give the colours and the words.
import { coloursIn, lookOf, meanLook, recipeFrom } from './mimic.js';
import { paletteLike } from './copystyle.js';

const make = (tag, className = '', text = '') => Object.assign(document.createElement(tag), { className, textContent: text });
const button = (text, className = '') => Object.assign(make('button', className, text), { type: 'button' });
const wait = (ms, signal) => new Promise((done, stop) => {
  const timer = setTimeout(done, ms);
  signal?.addEventListener('abort', () => { clearTimeout(timer); stop(Object.assign(new Error('Itinigil.'), { stopped: true })); }, { once: true });
});
const LONGEST = 45; // seconds that are watched
const HEAD = 3500; // the player shows its title first
export const canWatch = () => Boolean(navigator.mediaDevices?.getDisplayMedia && window.MediaRecorder && HTMLCanvasElement.prototype.captureStream);
export const SITE_NAMES = { youtube: 'YouTube', tiktok: 'TikTok', vimeo: 'Vimeo' };

// The part of the tab where the player is, recorded for a number of seconds. onPart(0..1).
async function watch(frame, start, seconds, onPart, signal) {
  const handle = crypto.randomUUID();
  navigator.mediaDevices.setCaptureHandleConfig?.({ handle, permittedOrigins: [location.origin] });
  const screen = await navigator.mediaDevices.getDisplayMedia({ video: { frameRate: { ideal: 30 } }, audio: true, preferCurrentTab: true, selfBrowserSurface: 'include' })
    .catch((error) => { throw new Error(error.name === 'NotAllowedError' ? 'Hindi ibinigay ang pahintulot. Pindutin ulit at piliin ang Payagan.' : 'Hindi mapanood ng browser na ito ang tab. Gamitin ang ibang paraan sa ibaba.'); });
  let running = true;
  let recorder;
  const video = Object.assign(document.createElement('video'), { muted: true, playsInline: true, srcObject: screen });
  try {
    const [track] = screen.getVideoTracks();
    const seen = track.getCaptureHandle?.();
    if (track.getSettings().displaySurface !== 'browser' || (track.getCaptureHandle && seen?.handle !== handle)) throw new Error('Ibang tab o screen ang napili. Piliin ang tab na ito mismo.');
    await video.play();
    start(); // from its beginning
    frame.scrollIntoView({ block: 'center' });
    await wait(HEAD, signal);
    const box = frame.getBoundingClientRect();
    const high = Math.min(640, Math.round(box.height * 1.5));
    const canvas = Object.assign(document.createElement('canvas'), { height: high - (high % 2), width: Math.round((high * box.width) / box.height / 2) * 2 });
    const ctx = canvas.getContext('2d', { alpha: false });
    const draw = () => {
      if (!running) return;
      const at = frame.getBoundingClientRect();
      const scale = video.videoWidth / innerWidth;
      ctx.drawImage(video, at.left * scale, at.top * scale, at.width * scale, at.height * scale, 0, 0, canvas.width, canvas.height);
      requestAnimationFrame(draw);
    };
    draw();
    const stream = new MediaStream([...canvas.captureStream(30).getVideoTracks(), ...screen.getAudioTracks()]);
    const pieces = [];
    recorder = new MediaRecorder(stream, { videoBitsPerSecond: 5e6 });
    recorder.addEventListener('dataavailable', (e) => { if (e.data.size) pieces.push(e.data); });
    const ended = new Promise((done) => { recorder.addEventListener('stop', done, { once: true }); });
    recorder.start(1000);
    const from = performance.now();
    const gone = new Promise((done) => { track.addEventListener('ended', done, { once: true }); }); // sharing was stopped by hand
    let over = false;
    gone.then(() => { over = true; });
    while (!over && performance.now() - from < seconds * 1000) { onPart((performance.now() - from) / 1000 / seconds); await wait(200, signal); }
    if (performance.now() - from < 3000) throw new Error('Masyadong maikli ang napanood. Subukan ulit.');
    recorder.stop();
    await ended;
    return new File(pieces, 'link.webm', { type: (recorder.mimeType || 'video/webm').split(';')[0] });
  } finally {
    running = false;
    if (recorder?.state === 'recording') recorder.stop();
    for (const t of screen.getTracks()) t.stop();
    video.srcObject = null;
    navigator.mediaDevices.setCaptureHandleConfig?.({});
  }
}

// Only the colours and the words, from the small pictures; the rhythm stays a usual one.
async function fromPictures({ pictures, tall, seconds }, name, readWords) {
  const shape = tall ? 9 / 16 : 16 / 9;
  const images = await Promise.all(pictures.map(async (src) => { const image = new Image(); image.src = src; await image.decode(); return image; }));
  const [w, h] = tall ? [216, 384] : [384, 216];
  const cut = (ctx, image, x, y, wide, high) => { // without the bars that the site puts around it
    const sw = Math.min(image.naturalWidth, image.naturalHeight * shape);
    const sh = sw / shape;
    ctx.drawImage(image, (image.naturalWidth - sw) / 2, (image.naturalHeight - sh) / 2, sw, sh, x, y, wide, high);
  };
  const small = Object.assign(document.createElement('canvas'), { width: w / 4, height: h / 4 }).getContext('2d', { willReadFrequently: true });
  const seen = images.map((image) => { cut(small, image, 0, 0, w / 4, h / 4); return small.getImageData(0, 0, w / 4, h / 4); });
  const look = meanLook(seen.map(lookOf));
  let words = null;
  let wordsProblem = '';
  if (readWords) {
    const page = Object.assign(document.createElement('canvas'), { width: w * 3, height: h * 2 }).getContext('2d');
    for (let i = 0; i < 6; i++) cut(page, images[i % images.length], (i % 3) * w, Math.floor(i / 3) * h, w, h);
    try {
      const read = await readWords(page.canvas.toDataURL('image/jpeg', 0.75));
      words = { shown: read.shown, design: read.design, palette: paletteLike(read.color, read.highlight), y: read.y };
    } catch (error) { wordsProblem = error.message; }
  }
  const each = 2.5;
  const { recipe } = recipeFrom({ seconds: seconds || 30, cuts: Array.from({ length: Math.max(1, Math.min(20, Math.round((seconds || 30) / each) - 1)) }, (_, i) => (i + 1) * each), look, motion: 0.02, bpm: 0, talk: 0.9, width: w, height: h }, name);
  const shots = Array.from({ length: 4 }, (_, i) => ({ start: i * each, seconds: each, move: i % 2 ? 'still' : 'in', amount: i % 2 ? 0 : 0.1, join: 'none', look, edge: 0 }));
  const style = { shots, aspect: recipe.aspect, words, mood: '', partial: true, colours: coloursIn(seen) };
  if (words?.shown) Object.assign(recipe, { design: words.design, palette: words.palette });
  return {
    recipe: { ...recipe, about: 'Kulay at text mula sa link', style }, thumbs: [], wordsProblem,
    found: ['Kulay at estilo ng text ang nakopya', 'Karaniwan ang bilis at galaw, dahil hindi napanood ang video. Mababago ito sa ibaba.', `Hugis ${recipe.aspect}`],
  };
}

// ready(): asks for the password. study(file, onPart, signal) and readWords(sheet): as for a file. done(result): what was learned. pick(): chooses a file instead.
export function createLinkStyle(home, { ready, info, study, readWords, done, pick }) {
  const form = make('form', 'link-form');
  const input = Object.assign(make('input'), { type: 'url', inputMode: 'url', maxLength: 500, autocomplete: 'off', placeholder: 'https://www.tiktok.com/@…' });
  const label = make('label', '', 'Link ng video (TikTok, YouTube, Vimeo)');
  label.append(input);
  const go = Object.assign(make('button', 'primary', 'I-extract ang style'), { type: 'submit' });
  form.noValidate = true;
  form.append(label, go);
  const say = make('p', 'link-say');
  say.setAttribute('role', 'status');
  const card = make('div', 'link-card');
  card.hidden = true;
  home.append(form, say, card);
  let run = null;
  let now = null;

  function open(about) {
    now = about;
    const frame = make('iframe');
    frame.title = `Video mula sa ${SITE_NAMES[about.site]}`;
    frame.allow = 'autoplay; encrypted-media';
    frame.referrerPolicy = 'strict-origin-when-cross-origin';
    const screen = make('div', `link-screen${about.tall ? ' tall' : ''}`);
    const quiet = about.player.replace(/([?&])autoplay=1/, '$1autoplay=0');
    frame.src = quiet;
    screen.append(frame);
    const body = make('div', 'link-body');
    body.append(make('strong', '', about.title || 'Walang pamagat'), make('small', '', [about.author, SITE_NAMES[about.site]].filter(Boolean).join(', ')));
    const bar = Object.assign(make('progress'), { max: 1, value: 0, hidden: true });
    bar.setAttribute('aria-label', 'Pag-aaral ng video');
    const stop = button('Itigil');
    stop.hidden = true;
    stop.addEventListener('click', () => run?.abort());
    const ways = make('div', 'actions');
    const work = async (job) => {
      if (run) return;
      run = new AbortController();
      home.classList.add('working');
      for (const b of ways.children) b.disabled = true;
      go.disabled = true;
      bar.hidden = stop.hidden = false;
      bar.value = 0;
      try { const made = await job(run.signal); done(made); say.textContent = `Nakopya ang style: ${made.recipe.name}.${made.wordsProblem ? ` Hindi nabasa ang estilo ng text: ${made.wordsProblem}` : ''}`; } catch (error) { console.warn(error); say.textContent = error.name === 'AbortError' ? 'Itinigil.' : error.message; }
      run = null;
      home.classList.remove('working');
      for (const b of ways.children) b.disabled = false;
      go.disabled = false;
      bar.hidden = stop.hidden = true;
      frame.src = quiet;
    };
    const name = (about.title || SITE_NAMES[about.site]).replace(/\s+/g, ' ').trim().slice(0, 24);
    if (canWatch()) {
      const long = make('select');
      long.setAttribute('aria-label', 'Gaano katagal papanoorin');
      const most = Math.min(LONGEST, about.seconds || LONGEST);
      long.append(...[15, 30, 45].filter((n, i) => !i || n <= most).map((n) => new Option(`${n} segundo`, n, n === 30, n === 30)));
      const full = button('Panoorin at kopyahin', 'primary');
      full.addEventListener('click', () => work(async (signal) => {
        const seconds = Number(long.value);
        say.textContent = 'Payagan ang pagbabahagi ng tab na ito. Huwag munang umalis dito habang tumutugtog ang video.';
        const file = await watch(screen, () => { frame.src = about.player; say.textContent = 'Pinapatugtog ang video…'; }, seconds, (p) => { bar.value = p * 0.5; say.textContent = `Pinapanood: ${Math.round(p * seconds)} sa ${seconds} segundo`; }, signal);
        frame.src = quiet;
        say.textContent = 'Sinusukat ang bawat shot…';
        return study(new File([file], `${name.replace(/\./g, ' ')}.webm`, { type: file.type }), (p) => { bar.value = 0.5 + p / 2; }, signal);
      }));
      ways.append(full, long);
    }
    if (about.pictures.length) {
      const quick = button('Kulay at text lang', canWatch() ? '' : 'primary');
      quick.addEventListener('click', () => work(async () => { say.textContent = 'Binabasa ang kulay at text…'; return fromPictures(about, name, readWords()); }));
      ways.append(quick);
    }
    const own = button('May naka-save na akong video', canWatch() || about.pictures.length ? '' : 'primary');
    own.addEventListener('click', pick);
    ways.append(own);
    body.append(ways, bar, stop, make('p', 'hint', canWatch()
      ? 'Hihingi ang browser ng pahintulot na makita ang tab na ito. Sukat lang ng editing ang itatabi, hindi ang video.'
      : !about.pictures.length ? `Sa phone, hindi mababasa ang style mula sa link ng ${SITE_NAMES[about.site]}. I-save muna ang video at piliin ito, o kopyahin sa computer. Kusang lalabas dito ang style.`
      : 'Sa phone, kulay at text lang ang mababasa sa link. Para makopya pati ang bilis, galaw at transition, i-save muna ang video, o kopyahin sa computer. Kusang lalabas dito ang style.'));
    card.replaceChildren(screen, body);
    card.hidden = false;
    say.textContent = '';
  }
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (run) return;
    const url = input.value.trim().match(/(https?:\/\/)?[\w.-]+\.[a-z]{2,}\/\S+/i)?.[0]; // a shared text can have words around the link
    if (!url) { say.textContent = 'Ilagay ang link ng video.'; input.focus(); return; }
    if (!await ready()) return;
    go.disabled = true;
    card.hidden = true;
    say.textContent = 'Binubuksan ang link…';
    try { open(await info(url)); } catch (error) { console.warn(error); say.textContent = error.message; }
    go.disabled = false;
  });
  return { get about() { return now; } };
}
