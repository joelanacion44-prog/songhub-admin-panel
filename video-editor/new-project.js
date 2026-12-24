// "Bagong project": a name, a shape and something to begin with, the same window on every page. What was chosen waits in the storage of the browser until the editor has opened.
import { drawScene } from './scenes.js';
import * as store from './store.js';

const KEY = 'newProject';
export const SHAPES = [['9:16', 'TikTok, Reels', 720, 1280], ['16:9', 'YouTube', 1280, 720], ['1:1', 'Parisukat', 1080, 1080], ['4:5', 'Facebook feed', 1080, 1350]];
// What a project can begin with. slides: [the background, seconds, texts]; a text: { text, y, size, ... } as in the project.
const say = (text, y, size = 11, more = {}) => ({ text, x: 50, y, size, color: '#ffffff', enter: 'pop', ...more });
export const STARTS = [
  ['video', 'Video o larawan ko', 'Pumili mula sa device mo'],
  ['blank', 'Blangko', 'Malinis na simula, ikaw ang bahala', [['blackroom', 10, []]], ''],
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
// Opens a project that waits. Returns it, or null: { name, shape, files, slides, mood }.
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
export function openNew(here = 'live') {
  dialog ??= build(here);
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
    else { ctx.fillStyle = '#ff7d3f'; ctx.fillRect(0, 0, 160, 90); ctx.fillStyle = '#10161d'; ctx.beginPath(); ctx.moveTo(66, 27); ctx.lineTo(100, 45); ctx.lineTo(66, 63); ctx.fill(); }
    if (slides?.[0][2][0]) { ctx.fillStyle = slides[0][2][0].color; ctx.font = '800 15px Archivo,sans-serif'; ctx.textAlign = 'center'; ctx.fillText(slides[0][2][0].text.split('\n')[0].slice(0, 18), 80, 50); }
    canvas.dataset.start = id;
    return card(canvas, words, about);
  });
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
  form.append(title, nameBox, shape.set, start.set, ...(where ? [where.set] : []), note, keys, file);
  box.append(form);
  document.body.append(box);

  async function create(files, made) {
    go.disabled = true;
    note.classList.remove('bad');
    note.textContent = 'Inihahanda ang project…';
    try {
      const [id, , , , mood] = made;
      const [, , w, h] = SHAPES.find(([s]) => s === shape.value());
      const slides = made[3];
      await store.write(KEY, { name: name.value.trim() || name.placeholder, shape: shape.value(), files: slides ? await Promise.all(slides.map(([scene]) => slide(scene, w, h))) : files, ...(slides && { slides, mood }), id });
      const to = (where ? where.value() : here) === 'editor' ? './#bago' : 'live.html#bago';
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
