// The Media tab of the Live editor: every file of the project, the ones that are used and the ones that wait, and what the project is.
import { lengthOf, startOf, totalOf } from './timeline.js';

const make = (tag, className = '', text = '') => Object.assign(document.createElement(tag), { className, textContent: text });
const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

// editor(): the project; seek(time); put(src, how, time): as 'clips' or 'over'; pick(what): asks for a file; timeAt(x): the time under the pointer, or null.
export function createMedia({ home, facts, editor, seek, put, pick, timeAt }) {
  let open = ''; // the file whose buttons are shown
  let shown = '';
  function card(key, name, about, picture, go) {
    const li = make('li');
    const b = Object.assign(make('button', 'media-pic'), { type: 'button', title: name });
    if (picture) b.style.backgroundImage = `url("${picture}")`; else b.append(make('span', 'media-note', '♪'));
    if (about) b.append(make('small', '', about));
    b.addEventListener('click', go);
    li.append(b, make('strong', '', name));
    li.dataset.key = key;
    return li;
  }
  function firstUse(ed, src) {
    const i = ed.clips.findIndex((c) => c.src === src);
    if (i >= 0) return startOf(ed.clips, i) + 0.02;
    return ed.overlays.find((o) => o.src === src)?.start;
  }
  function show() {
    const ed = editor();
    if (!ed) return;
    const { clips, texts, captions, overlays, sounds } = ed;
    const { width, height } = ed.canvas;
    const now = JSON.stringify([[...ed.sources.keys()], clips.map((c) => c.src), overlays.map((o) => o.src), sounds.map((s) => s.name), ed.music?.name, ed.voice?.name, open]);
    const lines = [['Haba', clock(totalOf(clips))], ['Clip', clips.length], ['Captions', captions.length], ['Text', texts.length], ['Larawan', overlays.length], ['Tunog', sounds.length], ['Hugis', `${width > height ? 'Pahiga' : width === height ? 'Parisukat' : 'Patayo'}`]];
    facts.replaceChildren(...lines.map(([name, value]) => { const d = make('div'); d.append(make('dt', '', name), make('dd', '', String(value))); return d; }));
    if (now === shown) return;
    shown = now;
    const files = [...ed.sources].filter(([, s]) => s.thumb).map(([src, s]) => {
      const uses = clips.filter((c) => c.src === src).length + overlays.filter((o) => o.src === src).length;
      const li = card(src, s.name, s.kind === 'image' ? 'Larawan' : clock(s.duration), s.thumb, () => { open = open === src ? '' : src; show(); });
      li.classList.toggle('unused', !uses);
      li.firstChild.setAttribute('aria-expanded', String(open === src));
      li.firstChild.draggable = true;
      li.firstChild.addEventListener('dragstart', (e) => { e.dataTransfer.setData('text/x-media', src); e.dataTransfer.effectAllowed = 'copy'; });
      if (open === src) {
        const row = make('div', 'media-ways');
        const add = (text, run) => { const b = Object.assign(make('button', '', text), { type: 'button' }); b.addEventListener('click', run); row.append(b); };
        add('Idagdag sa clips', () => put(src, 'clips'));
        add('Ilagay sa ibabaw', () => put(src, 'over'));
        if (uses) add('Hanapin sa timeline', () => seek(firstUse(ed, src)));
        li.append(row);
      }
      return li;
    });
    const heard = [ed.music && card('music', ed.music.name, 'Musika', '', () => seek(ed.song.start)), ed.voice && card('voice', ed.voice.name, 'Narrator', '', () => seek(ed.voice.start)),
      ...[...new Map(sounds.map((s) => [s.name, s])).values()].slice(0, 12).map((s) => card(`s-${s.id}`, s.name, `Tunog, ${sounds.filter((o) => o.name === s.name).length}x`, '', () => seek(s.start)))].filter(Boolean);
    home.replaceChildren(...files, ...heard);
  }
  document.getElementById('mediaIn').addEventListener('click', () => pick('bin'));
  document.getElementById('mediaMusic').addEventListener('click', () => pick('music'));
  document.getElementById('mediaSound').addEventListener('click', () => pick('sound'));
  // A file that is dragged to the timeline goes where it is let go: on the clips as a clip, higher up as a picture on top.
  const time = document.getElementById('time');
  time.addEventListener('dragover', (e) => { if (e.dataTransfer.types.includes('text/x-media')) { e.preventDefault(); time.classList.add('drop'); } });
  time.addEventListener('dragleave', () => time.classList.remove('drop'));
  time.addEventListener('drop', (e) => {
    const src = e.dataTransfer.getData('text/x-media');
    time.classList.remove('drop');
    if (!src) return;
    e.preventDefault();
    e.stopPropagation();
    put(src, e.target.closest('.lane.clips') ? 'clips' : 'over', timeAt(e.clientX));
  });
  return { show };
}
// Puts a file that is already in the project on the timeline. Returns { lane, id }.
export function place(ed, src, how, time) {
  const source = ed.sources.get(src);
  const id = ed.newId();
  if (how === 'over') {
    const start = Math.min(time, Math.max(0, totalOf(ed.clips) - 0.5));
    ed.put({ overlays: [...ed.overlays, { id, src, kind: source.kind, start, end: Math.min(totalOf(ed.clips), start + (source.kind === 'image' ? 3 : source.duration)), in: 0, x: 50, y: 35, size: 45, angle: 0, opacity: 1, shape: 'none', border: false, enter: 'pop' }] });
    return { lane: 'overlays', id };
  }
  const clip = { id, src, kind: source.kind, in: 0, out: source.kind === 'image' ? 3 : source.duration, speed: 1, volume: 1, fit: 'cover' };
  let at = ed.clips.length;
  for (let i = 0, from = 0; i < ed.clips.length; i++) { const long = lengthOf(ed.clips[i]); if (time < from + long / 2) { at = i; break; } from += long; }
  const next = [...ed.clips.slice(0, at), clip, ...ed.clips.slice(at)];
  ed.setClips(next, startOf(next, at) + 0.001);
  return { lane: 'clips', id };
}
