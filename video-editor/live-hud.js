// The control room of the Live editor: the nine robot editors (their pictures are our own 3D model), what each can do at once, and instruments that measure
// the picture and the sound of the video while it is edited.
import { next as nextPicture } from './pace.js';
export const ACCENT = { plan: '#58b0ff', cut: '#ff7566', caption: '#a094ff', motion: '#ffab4d', camera: '#f2d94a', back: '#4fe09c', colour: '#ff80c0', sfx: '#4fdcee', music: '#d88cff' };
const face = (id) => `art/robot-f-${id}-1.webp`;
const body = (id) => `art/robot-c-${id}-1.webp`;
const make = (tag, className = '', text = '') => Object.assign(document.createElement(tag), { className, textContent: text });
export const faceOf = (id) => Object.assign(new Image(120, 120), { src: face(id), alt: '', decoding: 'async' });
// A robot whose finger is the cursor: its tip lies on the spot that is being changed.
export function robotCursor(id, name) {
  const cursor = make('div', 'cursor robo');
  cursor.style.setProperty('--tone', ACCENT[id]);
  cursor.innerHTML = '<svg class="aim" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="29" stroke-dasharray="30 15.500"/><circle cx="32" cy="32" r="21" stroke-dasharray="3 5"/><path d="M32 22v6M32 36v6M22 32h6M36 32h6"/></svg>';
  const holder = make('div', 'robo-body');
  holder.append(Object.assign(new Image(264, 233), { src: body(id), alt: '', decoding: 'async' }));
  cursor.append(holder, make('span', '', name));
  return cursor;
}

/* ---------- what every robot does at once, without AI ---------- */

export const ORDERS = {
  plan: ['Ikasya sa 30 segundo', 'Gawing 9:16 ang video', 'Lagyan ng progress bar'],
  cut: ['Alisin ang mga patlang', 'Bilisan ang buong video', 'Alisin ang unang 1 segundo'],
  caption: ['Lakihan ang captions', 'Ilagay sa gitna ang captions', 'Itaas ang captions'],
  motion: ['Lagyan ng Subscribe button sa dulo', 'Lagyan ng Subscribe button sa simula', 'Alisin ang mga text'],
  camera: ['Dahan-dahang lumapit dito', 'Dahan-dahang lumayo dito', 'Patatagin ang video'],
  back: ['Palabuin ang likod ng tao'],
  colour: ['Pagandahin ang kulay ng buong video', 'Gawing mas maliwanag ang video', 'Gawing itim at puti ang video'],
  sfx: ['Lagyan ng nakakatawang sound effects', 'Linisin ang boses', 'Lakasan ang boses', 'Alisin ang mga sound effect'],
  music: ['Lagyan ng masayang musika', 'Lagyan ng suspense na musika', 'Hinaan ang musika'],
};
// crew: [{ id, name, about }]; run(text): gives the order; busy(): whether something runs.
export function createDeck(home, crew, run, busy) {
  const list = make('div', 'deck-crew'); const card = make('div', 'deck-card'); let now = crew[6];
  function show() {
    for (const b of list.children) b.setAttribute('aria-pressed', b.dataset.id === now.id);
    card.style.setProperty('--tone', ACCENT[now.id]);
    const say = make('div', 'deck-say'); say.append(make('strong', '', now.name), make('p', '', now.about));
    const ways = make('div', 'deck-ways');
    ways.append(...ORDERS[now.id].map((text) => { const b = Object.assign(make('button', '', text), { type: 'button' }); b.addEventListener('click', () => { if (!busy()) run(text); }); return b; }));
    card.replaceChildren(say, ways, Object.assign(new Image(264, 233), { src: body(now.id), alt: '', decoding: 'async' }));
  }
  list.append(...crew.map((bot) => {
    const b = Object.assign(make('button'), { type: 'button' }); b.dataset.id = bot.id; b.style.setProperty('--tone', ACCENT[bot.id]);
    b.append(faceOf(bot.id), make('strong', '', bot.name)); b.addEventListener('click', () => { now = bot; show(); });
    return b;
  }));
  home.replaceChildren(make('h3', '', 'Mga robot na editor'), list, card);
  show();
}

/* ---------- the instruments ---------- */

const W = 96; const H = 54;
// picture: the canvas with the video; meters(): how loud each channel is, or null; names: of the channels.
export function createScopes(home, picture, meters, names) {
  const wide = matchMedia('(min-width:860px) and (min-height:680px)');
  const small = Object.assign(document.createElement('canvas'), { width: W, height: H }).getContext('2d', { willReadFrequently: true });
  const tile = (title, about) => { const el = make('div', 'scope'); const c = Object.assign(make('canvas'), { width: 256, height: 96 }); c.setAttribute('role', 'img'); c.setAttribute('aria-label', about); const note = make('small'); const top = make('div'); top.append(make('span', '', title), note); el.append(top, c); home.append(el); return { x: c.getContext('2d'), note }; };
  const colours = tile('Kulay', 'Dami ng pula, berde at asul, mula madilim hanggang maliwanag'); const light = tile('Liwanag', 'Liwanag ng larawan mula kaliwa hanggang kanan'); const sound = tile('Tunog', 'Lakas ng tunog ng bawat hanay');
  const held = names.map(() => 0); let last = ''; let gap = 160; let at = 0;
  function read() {
    small.drawImage(picture, 0, 0, W, H);
    const { data } = small.getImageData(0, 0, W, H);
    let mark = 0; for (let i = 0; i < data.length; i += 388) mark = (mark * 31 + data[i] + data[i + 1] * 3 + data[i + 2] * 7) >>> 0;
    if (`${mark}` === last) return; last = `${mark}`;
    const bins = [0, 1, 2].map(() => new Float32Array(64)); const rows = new Float32Array(W * 48); let [sum, burnt, black] = [0, 0, 0]; const all = W * H;
    for (let i = 0, p = 0; i < data.length; i += 4, p++) {
      const y = data[i] * 0.299 + data[i + 1] * 0.587 + data[i + 2] * 0.114; sum += y; if (y > 250) burnt++; if (y < 8) black++;
      for (let c = 0; c < 3; c++) bins[c][data[i + c] >> 2]++;
      rows[(47 - Math.min(47, Math.floor(y / 5.34))) * W + (p % W)]++;
    }
    const { x } = colours; x.clearRect(0, 0, 256, 96); x.globalCompositeOperation = 'lighter';
    const top = Math.max(all / 90, ...bins.map((b) => [...b.slice(1, 63)].sort((m, n) => n - m)[2]));
    ['#ff4d4dbb', '#3ddc84bb', '#3f8cffbb'].forEach((colour, c) => { x.fillStyle = colour; x.beginPath(); x.moveTo(0, 96); bins[c].forEach((v, i) => x.lineTo(i * 4 + 2, 96 - Math.min(1, v / top) * 92)); x.lineTo(256, 96); x.fill(); });
    x.globalCompositeOperation = 'source-over';
    const l = light.x; l.clearRect(0, 0, 256, 96); l.fillStyle = '#ffffff1c'; for (const y of [24, 48, 72]) l.fillRect(0, y, 256, 1);
    for (let r = 0; r < 48; r++) for (let c = 0; c < W; c++) { const v = rows[r * W + c]; if (v) { l.fillStyle = `rgba(120,220,255,${Math.min(1, 0.22 + v * 0.16)})`; l.fillRect(c * 2.667, r * 2, 2.7, 2); } }
    const mean = sum / all;
    light.note.textContent = burnt / all > 0.1 ? 'Sunog ang puti' : mean < 48 ? 'Madilim' : mean > 200 ? 'Sobrang liwanag' : 'Tama';
    light.note.dataset.bad = light.note.textContent !== 'Tama'; colours.note.textContent = `${Math.round(mean / 2.55)}%`;
    if (black / all > 0.97) light.note.textContent = 'Itim ang larawan';
  }
  function hear() {
    const now = meters(); const { x } = sound; const c = x.canvas; const dots = Math.min(2, devicePixelRatio || 1); // this one has words, so it is drawn in its real size
    const [w, h] = [c.clientWidth, c.clientHeight]; if (c.width !== Math.round(w * dots) || c.height !== Math.round(h * dots)) Object.assign(c, { width: Math.round(w * dots), height: Math.round(h * dots) });
    x.setTransform(dots, 0, 0, dots, 0, 0); x.clearRect(0, 0, w, h); const high = h / names.length; const from = 44; const room = w - from; let most = 0;
    names.forEach((name, i) => {
      const v = now?.[i] || 0; held[i] = Math.max(v, held[i] * 0.86); most = Math.max(most, held[i]);
      const long = Math.min(1, held[i] ** 0.6) * room; const y = i * high + 3;
      for (let k = 0; k < room - 2; k += 4) { x.fillStyle = k < long ? (k > room * 0.88 ? '#ff6a4a' : k > room * 0.68 ? '#f2d94a' : '#4fe09c') : '#ffffff1f'; x.fillRect(from + k, y, 3, high - 6); }
      x.fillStyle = '#c4d2ea'; x.font = '600 11px Archivo,sans-serif'; x.textBaseline = 'middle'; x.fillText(name, 0, y + (high - 6) / 2 + 0.5, from - 5);
    });
    sound.note.textContent = now ? (most > 0.97 ? 'Sobrang lakas' : '') : ''; sound.note.dataset.bad = most > 0.97;
  }
  // A few times in a second, less on a slow device, and not at all when nobody sees it.
  function loop(time) {
    nextPicture(loop, Math.max(gap, 130), home);
    if (time - at < gap || !wide.matches || document.hidden || !home.clientHeight) return;
    at = time; const began = performance.now();
    try { read(); hear(); } catch { /* the picture is not there yet */ }
    gap = Math.min(900, Math.max(130, (performance.now() - began) * 14));
  }
  requestAnimationFrame(loop);
}
