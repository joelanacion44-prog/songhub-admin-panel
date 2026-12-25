// "Bagong project": a name, a shape and something to begin with, the same window on every page. What was chosen waits in the storage of the browser until the editor has opened.
import { drawScene, SCENES } from './scenes.js';
import * as store from './store.js';

const KEY = 'newProject';
export const SHAPES = [['9:16', 'TikTok, Reels', 720, 1280], ['16:9', 'YouTube', 1280, 720], ['1:1', 'Parisukat', 1080, 1080], ['4:5', 'Facebook feed', 1080, 1350]];
// What a project can begin with. slides: [the background, seconds, texts]; a text: { text, y, size, ... } as in the project.
const say = (text, y, size = 11, more = {}) => ({ text, x: 50, y, size, color: '#ffffff', enter: 'pop', ...more });
export const STARTS = [
  ['video', 'Video o larawan ko', 'Pumili mula sa device mo'],
  ['blank', 'Blangkong video', 'Pumili ng likuran at haba', [['blackroom', 10, []]], ''],
  ['build3d', 'Buuin sa 3D', 'Magpatong ng hugis, tao at text', [['studio', 8, [say('BUUIN', 46, 17, { color: '#7c56c4' })]]], '', 'build'],
  ['words3d', '3D text', 'Mga letrang may kapal, pumili ng font', [['night', 8, [say('3D', 46, 26, { color: '#ffd23f' })]]], '', 'text'],
  ['man3d', '3D na tao', 'Buuin ang tauhan mo at pagalawin', [['studio', 12, [say('3D TAO', 46, 13, { color: '#2f7fd0' })]]], '', 'man'],
  ['anim3d', '3D animation', 'Mga bagay na umiikot at lumulutang', [['flow', 10, [say('3D GALAW', 46, 12, { color: '#ff3b6b' })]]], '', 'thing'],
  ['vfx', 'VFX', 'Apoy, kidlat, portal at pagsabog', [['blackroom', 10, [say('VFX', 46, 24, { color: '#ff8a2b' })]]], '', 'vfx'],
  ['tips', 'Tatlong tips', 'Simula, tatlong tip at paalam', [['flow', 3, [say('3 TIPS\nNA DAPAT MONG MALAMAN', 45, 10, { kind: 'big' })]], ['studio', 4, [say('1. Isulat ang unang tip', 45, 9, { color: '#16161c' })]], ['dots', 4, [say('2. Isulat ang ikalawang tip', 45, 9)]], ['bokeh', 4, [say('3. Isulat ang ikatlong tip', 45, 9)]], ['burst', 3, [say('I-follow para sa susunod', 45, 9, { color: '#16161c', enter: 'up' })]]], 'masaya'],
  ['promo', 'Promo', 'Produkto, presyo at paano umorder', [['burst', 3, [say('BAGONG DATING!', 45, 12, { color: '#16161c', enter: 'slam' })]], ['studio', 5, [say('Pangalan ng produkto', 26, 10, { color: '#16161c' }), say('₱299\n₱499', 64, 11, { kind: 'price' })]], ['flow', 4, [say('I-message na kami', 45, 10, { enter: 'bounce' })]]], 'sayaw'],
  ['news', 'Balita', 'May ticker sa ibaba', [['night', 5, [say('MAINIT NA BALITA', 30, 10, { enter: 'left' }), say('BALITA\nIsulat dito ang tumatakbong balita', 90, 6, { kind: 'ticker' })]], ['blackroom', 8, [say('Isulat ang detalye ng balita', 42, 8), say('BALITA\nIsulat dito ang tumatakbong balita', 90, 6, { kind: 'ticker' })]]], 'suspense'],
  ['quote', 'Hugot o quote', 'Isang linya, malambot na tugtog', [['bokeh', 7, [say('Isulat dito ang hugot mo', 44, 10, { enter: 'fade' }), say('@pangalan mo', 66, 5, { enter: 'fade' })]]], 'relax'],
  ['greet', 'Pagbati', 'Birthday, anibersaryo o pasasalamat', [['curtain', 3, [say('Para sa iyo', 45, 10, { enter: 'fade' })]], ['bokeh', 5, [say('MALIGAYANG KAARAWAN!', 40, 11, { enter: 'elastic' }), say('Isulat ang pangalan', 62, 8, { color: '#ffd23f' })]]], 'masaya'],
];
const make = (tag, className = '', text = '') => Object.assign(document.createElement(tag), { className, textContent: text });

// The background of a slide as a file, because a clip needs one.
async function slide(id, w, h) {
  const canvas = Object.assign(document.createElement('canvas'), { width: w, height: h });
  drawScene(canvas.getContext('2d'), id, 1.4);
  const blob = await new Promise((done) => { canvas.toBlob(done, 'image/png'); });
  return new File([blob], `${id}.png`, { type: 'image/png' });
}
const EMPTY = new Set(['build3d', 'words3d', 'man3d', 'anim3d', 'vfx']); // their words are only for the small picture
// Opens a project that waits. Returns it, or null: { name, shape, files, slides, mood, open }.
export async function takeNew() {
  const waiting = await store.read(KEY).catch(() => null);
  await store.erase(KEY).catch(() => {});
  return waiting?.files?.length ? waiting : null;
}
// Puts the name, the shape, the texts and the music in the editor, when its clips are there. ed: window.studio of the editor.
export async function dressNew(ed, { name, shape, slides, mood }) {
  ed.projectName = name;
  ed.set({ aspect: shape });
  if (!slides) return;
  ed.setClips(ed.clips.map((c, i) => ({ ...c, out: slides[i]?.[1] ?? c.out, ...(i && { transition: 'dissolve' }) })), 0);
  let at = 0;
  const texts = [];
  for (const [, seconds, list] of slides) { for (const t of list) texts.push({ ...t, start: at + 0.2, end: at + seconds - 0.1 }); at += seconds; }
  ed.put({ texts });
  if (mood) await ed.makeMusic(`${mood}-0`).catch((error) => console.warn(error)); // a project without music is better than none
  ed.commit();
}

let dialog = null;
// here: 'editor' or 'live', the page that opens it; another page lets the owner choose.
// first: what is chosen already, for a button that says so.
export function openNew(here = 'live', first = '') {
  dialog ??= build(here);
  const one = first && dialog.querySelector(`.new-start input[value="${first}"]`); if (one) { one.checked = true; one.dispatchEvent(new Event('change', { bubbles: true })); }
  dialog.showModal();
}
function build(here) {
  const box = make('dialog', 'new-project');
  box.setAttribute('aria-labelledby', 'newTitle');
  const form = make('form');
  const title = Object.assign(make('h2', '', 'Bagong project'), { id: 'newTitle' });
  const name = Object.assign(make('input'), { type: 'text', maxLength: 60, autocomplete: 'off', placeholder: `Project ${new Date().toLocaleDateString('fil-PH', { month: 'short', day: 'numeric' })}` });
  const nameBox = make('label', '', 'Pangalan');
  nameBox.append(name);
  const radios = (legend, className, list, first, face) => {
    const set = make('fieldset', className);
    set.append(make('legend', '', legend));
    const row = make('div');
    for (const item of list) {
      const label = make('label');
      const input = Object.assign(make('input'), { type: 'radio', name: className, value: item[0], checked: item[0] === first });
      label.append(input, face(item));
      row.append(label);
    }
    set.append(row);
    return { set, value: () => set.querySelector('input:checked').value };
  };
  const card = (picture, words, about) => { const s = make('span'); s.append(picture, make('strong', '', words), make('small', '', about)); return s; };
  const shape = radios('Sukat', 'new-shape', SHAPES, '9:16', ([id, about, w, h]) => { const f = make('i'); f.style.aspectRatio = `${w}/${h}`; f.style[w > h ? 'width' : 'height'] = '44px'; const holder = make('b'); holder.append(f); return card(holder, id, about); });
  const start = radios('Magsimula sa', 'new-start', STARTS, 'video', ([id, words, about, slides]) => {
    const canvas = Object.assign(make('canvas'), { width: 160, height: 90 });
    const ctx = canvas.getContext('2d');
    if (slides) drawScene(ctx, slides[0][0], 1.4);
    else { ctx.fillStyle = '#ff7d3f'; ctx.fillRect(0, 0, 160, 90); ctx.fillStyle = '#160f26'; ctx.beginPath(); ctx.moveTo(66, 27); ctx.lineTo(100, 45); ctx.lineTo(66, 63); ctx.fill(); }
    if (slides?.[0][2][0]) { const t = slides[0][2][0]; const words2 = t.text.split('\n')[0].slice(0, 18); const big = EMPTY.has(id); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round'; ctx.font = `900 ${big ? (words2.length > 4 ? 25 : 46) : 15}px Archivo,sans-serif`; const light = parseInt(t.color.slice(1, 3), 16) * 0.3 + parseInt(t.color.slice(3, 5), 16) * 0.6 > 110; if (big) { ctx.fillStyle = '#071126'; for (let i = 7; i > 0; i--) ctx.fillText(words2, 80 + i * 0.7, 46 + i); } ctx.strokeStyle = light ? '#071126' : '#ffffff'; ctx.lineWidth = big ? 5 : 4; ctx.strokeText(words2, 80, 46); ctx.fillStyle = t.color; ctx.fillText(words2, 80, 46); }
    canvas.dataset.start = id;
    return card(canvas, words, about);
  });
  const field = (words2, options, value) => { const l = make('label', '', words2); const el = make('select'); el.append(...options.map(([v, n]) => new Option(n, v))); el.value = value; l.append(el); return [l, el]; };
  const [backL, back] = field('Likuran', SCENES.map(([id, words2]) => [id, words2]), 'blackroom'); const [longL, long] = field('Haba', [['5', '5 segundo'], ['10', '10 segundo'], ['15', '15 segundo'], ['30', '30 segundo'], ['60', '1 minuto']], '10'); const empty = make('div', 'new-empty'); empty.append(backL, longL); const usual = () => { const m = STARTS.find(([id]) => id === start.value()); empty.hidden = !m[3] || !(m[0] === 'blank' || EMPTY.has(m[0])); if (!empty.hidden) { back.value = m[3][0][0]; long.value = String(m[3][0][1] === 12 ? 15 : m[3][0][1] === 8 ? 10 : m[3][0][1]); } }; usual(); start.set.addEventListener('change', usual);
  const where = here === 'both' ? radios('Buksan sa', 'new-where', [['live', 'Live editor', 'May 9 na bot'], ['editor', 'Editor', 'Ikaw ang mag-e-edit']], 'live', ([, words, about]) => card(make('b'), words, about)) : null;
  const file = Object.assign(make('input'), { type: 'file', accept: 'video/*,image/*', multiple: true, hidden: true });
  const note = Object.assign(make('p', 'new-note', 'Maitatabi sa Mga project ang ginagawa mo ngayon.'));
  note.setAttribute('role', 'status');
  const go = Object.assign(make('button', 'primary'), { type: 'submit' });
  const label = () => { go.textContent = start.value() === 'video' ? 'Pumili ng video at gawin' : 'Gawin ang project'; };
  start.set.addEventListener('change', label);
  label();
  const close = Object.assign(make('button', '', 'Isara'), { type: 'button' });
  close.addEventListener('click', () => box.close());
  const keys = make('div', 'actions');
  keys.append(go, close);
  form.append(title, nameBox, shape.set, start.set, empty, ...(where ? [where.set] : []), note, keys, file);
  box.append(form);
  document.body.append(box);

  async function create(files, made) {
    go.disabled = true;
    note.classList.remove('bad');
    note.textContent = 'Inihahanda ang project…';
    try {
      const [id, , , , mood] = made;
      const [, , w, h] = SHAPES.find(([s]) => s === shape.value());
      const free = made[0] === 'blank' || EMPTY.has(made[0]); const slides = free ? [[back.value, Number(long.value), []]] : made[3];
      await store.write(KEY, { name: name.value.trim() || name.placeholder, shape: shape.value(), files: slides ? await Promise.all(slides.map(([scene]) => slide(scene, w, h))) : files, ...(slides && { slides, mood }), ...(made[5] && { open: made[5] }), id });
      const to = (where ? where.value() : here) === 'editor' && !made[5] ? './#bago' : 'live.html#bago';
      const same = new URL(to, location.href).pathname === location.pathname;
      location.href = to;
      if (same) location.reload(); // the page begins afresh; what was open is kept first
    } catch (error) {
      console.warn(error);
      note.textContent = error.name === 'QuotaExceededError' ? 'Puno na ang storage ng device. Magbura muna ng lumang project.' : error.message;
      note.classList.add('bad');
      go.disabled = false;
    }
  }
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const made = STARTS.find(([id]) => id === start.value());
    if (made[3]) create([], made); else file.click();
  });
  file.addEventListener('change', () => { const files = [...file.files]; file.value = ''; if (files.length) create(files, STARTS[0]); });
  return box;
}
