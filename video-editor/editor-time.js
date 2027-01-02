// The timeline of the Editor page: every kind of part in its own lane, with the tools above it. It works on window.studio, like the Live editor does.
// Parts are dragged, shortened and copied with hands.js; pressing one opens its settings in the panel.
import { canPull, createHands, place, paste, spanOf, take } from './hands.js';
import { lengthOf, splitAt, startOf, totalOf } from './timeline.js';
import { peaksOf, wave } from './wave.js';
import { createHolo } from './editor-holo.js';

const $ = (id) => document.getElementById(id);
const make = (tag, className = '', text = '') => Object.assign(document.createElement(tag), { className, textContent: text });
const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const LANES = [['clips', 'Clips'], ['overlays', 'Larawan'], ['graphics', 'Text'], ['captions', 'Captions'], ['voice', 'Narrator'], ['sounds', 'Tunog'], ['music', 'Musika']];
const NAMES = Object.fromEntries(LANES);
const HEARD = { clips: 'volume', voice: 'voiceVolume', sounds: 'sfxVolume', music: 'musicVolume' };
// Where the settings of a part are: the tab, and the list or the field.
const HOMES = { clips: ['tab-clips', 'clipTitle'], overlays: ['tab-clips', 'overlays'], graphics: ['tab-text', 'texts'], captions: ['tab-captions', 'captions'], voice: ['tab-sound', 'voiceStart'], sounds: ['tab-sound', 'sounds'], music: ['tab-sound', 'musicVolume'] };
const EYE = '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.8"/><path class="no" d="M4 4l16 16"/>';
const EAR = '<path d="M4 9v6h4l5 4V5L8 9z"/><path class="on" d="M16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11"/><path class="no" d="M16 9.5l5 5M21 9.5l-5 5"/>';
const MOST = 1200; // pixels for a second, at the closest
const LARGE = 180e6; // bytes: the sound of a larger file is not read for its shape

// ed: window.studio. say(text, bad): the message of the page. open(tab): shows a tab. busy(): something is being made.
export function createTimebar({ ed, say, open, busy, reveal = () => {} }) {
  const [box, lanes] = [$('laneBox'), $('lanes')];
  const wide = matchMedia('(min-width:860px)');
  let label = 78;
  let scale = 20;
  let zoomed = 1;
  let chosen = null;
  let copy = null;
  let snap = true;
  const rows = new Map();
  const levels = new Map();
  const isOff = (lane) => Boolean(ed.rig.off?.[lane]);

  const ruler = make('div', 'ruler');
  ruler.setAttribute('aria-hidden', 'true');
  lanes.append(ruler);
  for (const [id, name] of LANES) {
    const row = make('div', `lane ${id}`);
    const head = make('div', 'lane-head');
    const key = Object.assign(make('button', 'lane-key'), { type: 'button', innerHTML: `<svg viewBox="0 0 24 24" aria-hidden="true">${HEARD[id] ? EAR : EYE}</svg>` });
    key.addEventListener('click', () => {
      if (busy()) return;
      const off = !isOff(id);
      ed.tune({ off: { ...ed.rig.off, [id]: off } });
      say(HEARD[id] ? `${name}: ${off ? 'walang tunog' : 'may tunog na ulit'}.` : `${name}: ${off ? 'nakatago, pati sa export' : 'makikita na ulit'}.`);
    });
    head.append(make('span', 'lane-name', name), key);
    if (HEARD[id]) {
      const slide = Object.assign(make('input'), { type: 'range', min: 0, max: $(HEARD[id]).max, step: 1 });
      slide.setAttribute('aria-label', `Lakas: ${name}`);
      slide.addEventListener('input', () => { if (!busy()) ed.set({ [HEARD[id]]: slide.value }); });
      levels.set(id, slide);
      head.append(slide);
    }
    head.addEventListener('click', (e) => e.stopPropagation());
    const track = make('div', 'track-line');
    row.append(head, track);
    rows.set(id, track);
    lanes.append(row);
  }
  const needle = make('i', 'needle');
  const played = make('i', 'played'); played.setAttribute('aria-hidden', 'true'); lanes.append(played, needle);
  const holo = createHolo({ ed, lanes: rows });
  const fitLabel = () => { label = wide.matches ? 170 : 78; lanes.style.setProperty('--label', `${label}px`); };
  fitLabel();
  wide.addEventListener('change', () => { fitLabel(); render(); });

  /* ---------- drawing ---------- */

  function bar(lane, start, end, text, id) {
    const el = Object.assign(make('button', '', text), { type: 'button', tabIndex: -1 });
    el.style.left = `${start * scale}px`;
    el.style.width = `${Math.max(6, (end - start) * scale - 2)}px`;
    Object.assign(el.dataset, { lane, id });
    if (chosen?.lane === lane && chosen.id === String(id)) {
      el.setAttribute('aria-pressed', 'true');
      if (canPull(lane)) for (const side of ['left', 'right']) { const grip = make('i', 'grip'); grip.dataset.pull = side; el.append(grip); }
    }
    return el;
  }
  // What lies on something else goes to a row of its own.
  function layers(lane, spans) {
    const high = wide.matches ? 26 : 28;
    const ends = [];
    spans.forEach(([start, end], i) => {
      let row = ends.findIndex((e) => e <= start + 0.01);
      if (row < 0) row = Math.min(7, ends.length);
      ends[row] = Math.max(ends[row] || 0, end);
      Object.assign(rows.get(lane).children[i].style, { top: `${row * high + 2}px`, bottom: 'auto', height: `${high - 4}px` });
    });
    rows.get(lane).parentElement.style.height = spans.length ? `${ends.length * high}px` : '';
  }
  const shapes = new WeakMap();
  const peaks = new Map(); // file -> the shape of its sound
  function shapeOf(buffer, from, long, el) {
    if (!shapes.has(buffer)) shapes.set(buffer, peaksOf(buffer.getChannelData(0), buffer.sampleRate));
    if (long > 0) { const w = wave(shapes.get(buffer), from, from + long, long * scale, 20, el.dataset.lane === 'music' ? '#ff9be2' : '#8ffbe9'); w.style.width = `${long * scale}px`; el.prepend(w); }
  }
  let queued = false;
  function render() { if (!queued) { queued = true; requestAnimationFrame(draw); } }
  function draw() {
    queued = false;
    if ($('editor').hidden || !ed.clips.length || hands.holding) return;
    const { clips, captions, texts, sounds, overlays, voice, music } = ed;
    if (chosen && !spanOf(ed, chosen.lane, chosen.id)) chosen = null;
    $('editor').classList.toggle('broad', ed.canvas.width > ed.canvas.height * 1.05);
    const total = totalOf(clips);
    scale = Math.min(MOST, Math.max(9, (box.clientWidth - label - 10) / Math.max(1, total)) * zoomed);
    lanes.style.width = `${label + total * scale + 8}px`;
    const step = [0.5, 1, 2, 5, 10, 15, 30, 60, 120].find((s) => s * scale >= 56) || 300;
    ruler.style.backgroundSize = `${(step * scale) / 5}px 5px`;
    ruler.replaceChildren(...Array.from({ length: Math.floor(total / step) + 1 }, (_, i) => { const tick = make('span', '', step < 1 ? `${(i * step).toFixed(1)}s` : clock(i * step)); tick.style.left = `${i * step * scale}px`; return tick; }));
    let from = 0;
    rows.get('clips').replaceChildren(...clips.map((c, i) => {
      const [start, end] = [from, from + lengthOf(c)];
      from = end;
      const el = bar('clips', start, end, '', c.id);
      el.style.backgroundImage = `url("${ed.sources.get(c.src).thumb}")`;
      el.setAttribute('aria-label', `Clip ${i + 1}, ${(end - start).toFixed(1)} segundo`);
      el.append(make('span', 'clip-tag', `${i + 1} · ${(end - start).toFixed(1)}s${c.speed === 1 ? '' : ` · ${Number(c.speed.toFixed(2))}x`}`));
      const sound = c.volume > 0 && peaks.get(c.src);
      if (sound) el.prepend(wave(sound, c.in, c.out, (end - start) * scale, 16, '#7feaffe0'));
      for (const k of (c.keys || []).filter((o) => o.t >= c.in && o.t <= c.out)) { const mark = make('i', 'point'); mark.style.left = `${((k.t - c.in) / c.speed) * scale}px`; el.append(mark); }
      if (i && ((c.transition && c.transition !== 'none') || (!c.transition && ed.value('transition') !== 'none'))) { const joint = make('i', 'joint'); joint.title = 'Transition'; el.append(joint); }
      return el;
    }));
    rows.get('overlays').replaceChildren(...overlays.map((o) => bar('overlays', o.start, o.end, ed.sources.get(o.src)?.name || 'Larawan', o.id)));
    rows.get('graphics').replaceChildren(...texts.map((t, i) => bar('graphics', t.start, t.end, t.text.split('\n').join(' ') || 'Text', i)));
    rows.get('captions').replaceChildren(...captions.map((c, i) => (c.length ? bar('captions', c[0].start, c.at(-1).end, c.map((w) => w.word.trim()).join(' '), i) : make('span'))));
    rows.get('voice').replaceChildren(...(voice ? [bar('voice', voice.start, Math.min(total, voice.start + voice.buffer.duration), voice.name || 'Voiceover', 'voice')] : []));
    rows.get('sounds').replaceChildren(...sounds.map((s) => bar('sounds', s.start, s.start + 0.5, s.name, s.id)));
    rows.get('music').replaceChildren(...(music ? [bar('music', ed.song.start, total, music.name, 'music')] : []));
    if (voice) shapeOf(voice.buffer, 0, Math.min(total - voice.start, voice.buffer.duration), rows.get('voice').firstChild);
    if (music) shapeOf(music.buffer, ed.song.from, Math.min(total - ed.song.start, music.buffer.duration - ed.song.from), rows.get('music').firstChild);
    layers('overlays', overlays.map((o) => [o.start, o.end]));
    layers('graphics', texts.map((t) => [t.start, t.end]));
    layers('sounds', sounds.map((s) => [s.start, s.start + 0.5]));
    for (const [lane, track] of rows) {
      const row = track.parentElement;
      row.classList.toggle('empty', lane !== 'clips' && !track.childElementCount);
      row.classList.toggle('off', isOff(lane));
      const key = row.querySelector('.lane-key');
      key.setAttribute('aria-pressed', isOff(lane));
      key.setAttribute('aria-label', `${HEARD[lane] ? 'Patayin ang tunog' : 'Itago'}: ${NAMES[lane]}`);
      const slide = levels.get(lane);
      if (slide && document.activeElement !== slide) slide.value = ed.value(HEARD[lane]);
    }
    for (const id of ['barDrop', 'barTwice']) $(id).disabled = !chosen;
    follow();
    listen();
  }
  let listening = false;
  async function listen() { // one file at a time
    if (listening) return;
    listening = true;
    for (let next; (next = ed.clips.find((c) => c.kind === 'video' && !peaks.has(c.src))) && !busy();) {
      peaks.set(next.src, null);
      if (ed.sources.get(next.src).file.size > LARGE) continue;
      const samples = await ed.monoOf(next.src).catch(() => null);
      if (samples) { peaks.set(next.src, peaksOf(samples, 16000)); render(); }
    }
    listening = false;
  }
  function follow() {
    const x = label + ed.player.time * scale;
    needle.style.transform = `translateX(${x}px)`; played.style.transform = `translateX(${label}px) scaleX(${Math.max(0, x - label)})`;
    if (ed.player.playing && (x > box.scrollLeft + box.clientWidth - 40 || x < box.scrollLeft + label)) box.scrollLeft = x - label - 40;
  }
  // Every picture while it plays; else only after a jump.
  const run = () => { follow(); if (ed.player.playing) requestAnimationFrame(run); };
  ed.player.addEventListener('play', run); ed.player.addEventListener('play', holo.run);
  ed.player.addEventListener('seeked', follow);
  $('seek').addEventListener('input', () => requestAnimationFrame(follow));

  /* ---------- choosing ---------- */

  // While the tools are open they stay: a tool is for the part that is chosen.
  function choose(lane, id) {
    chosen = lane ? { lane, id: String(id) } : null;
    render();
    if (lane && $('panel-kit').hidden) showHome(lane, id);
  }
  // The settings of a part come into view, without taking the page away on a phone.
  function showHome(lane, id) {
    const [tab, home] = HOMES[lane];
    open(tab);
    requestAnimationFrame(() => {
      const i = lane === 'graphics' || lane === 'captions' ? Number(id) : lane === 'overlays' ? ed.overlays.findIndex((o) => o.id === id) : lane === 'sounds' ? ed.sounds.findIndex((s) => s.id === id) : -1;
      const el = i >= 0 ? $(home).children[i] : $(home).closest('section');
      for (const old of document.querySelectorAll('.controls .picked')) old.classList.remove('picked');
      if (!el) return;
      reveal(el);
      if (i >= 0) el.classList.add('picked');
      const panel = el.closest('[role=tabpanel]');
      if (wide.matches) panel.scrollTop += el.getBoundingClientRect().top - panel.getBoundingClientRect().top - 66;
    });
  }
  box.addEventListener('click', (e) => {
    if (busy()) return;
    const r = lanes.getBoundingClientRect();
    if (e.clientX - box.getBoundingClientRect().left > label && !e.target.dataset.pull) { ed.player.pause(); ed.player.seek(Math.min(Math.max(0, (e.clientX - r.left - label) / scale), Math.max(0, totalOf(ed.clips) - 0.01))); }
    const hit = e.target.closest('[data-lane]');
    choose(hit?.dataset.lane, hit?.dataset.id);
  });

  /* ---------- the tools ---------- */

  const last = () => Math.max(0, totalOf(ed.clips) - 0.05);
  const under = () => { let at = 0; for (let i = 0; i < ed.clips.length; i++) { at += lengthOf(ed.clips[i]); if (ed.player.time < at - 0.001 || i === ed.clips.length - 1) return { i, clip: ed.clips[i] }; } return { i: 0, clip: ed.clips[0] }; };
  function zoom(times, clientX) {
    const x = clientX === undefined ? box.clientWidth / 2 : clientX - box.getBoundingClientRect().left;
    const time = clientX === undefined ? ed.player.time : (box.scrollLeft + x - label) / scale;
    const fits = Math.max(9, (box.clientWidth - label - 10) / Math.max(1, totalOf(ed.clips)));
    zoomed = times ? Math.min(MOST / fits, Math.max(1, zoomed * times)) : 1;
    render();
    requestAnimationFrame(() => requestAnimationFrame(() => { box.scrollLeft = label + time * scale - x; }));
  }
  const hands = createHands({
    box, lanes, choose, zoom, draw: render,
    view: () => ({ ed, scale, label, busy: busy(), chosen, snap }),
    done: (lane, how) => say(`${{ move: 'Nailipat', left: 'Nabago ang simula', right: 'Nabago ang dulo' }[how]}. Mababawi ito sa I-undo.`),
  });
  function split() {
    const next = splitAt(ed.clips, ed.player.time, ed.newId());
    if (next === ed.clips) { say('Ilipat muna ang linya sa loob ng clip bago hatiin.', true); return; }
    ed.setClips(next.map((c) => (ed.clips.some((o) => o.id === c.id) ? c : { ...c, transition: 'none' })), ed.player.time);
    say('Nahati ang clip.');
  }
  function trim(side) {
    const { time } = ed.player;
    const part = chosen && canPull(chosen.lane) ? chosen : { lane: 'clips', id: under().clip.id };
    const span = spanOf(ed, part.lane, part.id);
    if (!span || time < span.start + 0.05 || time > span.end - 0.05) { say('Ilagay muna ang linya sa loob ng bahaging puputulin.', true); return; }
    place(ed, part.lane, part.id, side, side === 'left' ? time - span.start : time - span.end);
    say(side === 'left' ? 'Inalis ang nasa kaliwa ng linya.' : 'Inalis ang nasa kanan ng linya.');
  }
  function drop() {
    if (!chosen) return;
    const { lane, id } = chosen;
    if (lane === 'clips') {
      if (ed.clips.length === 1) { say('Kailangan ng kahit isang clip sa timeline.', true); return; }
      ed.setClips(ed.clips.filter((c) => c.id !== id), startOf(ed.clips, ed.clips.findIndex((c) => c.id === id)) + 0.001);
    } else if (lane === 'graphics') ed.put({ texts: ed.texts.filter((_, i) => i !== Number(id)) });
    else if (lane === 'captions') ed.put({ captions: ed.captions.filter((_, i) => i !== Number(id)) });
    else if (lane === 'music') ed.removeMusic();
    else if (lane === 'voice') ed.removeVoice();
    else ed.put({ [lane]: ed[lane].filter((p) => p.id !== id) });
    chosen = null;
    render();
    say('Nabura. Mababawi ito sa I-undo.');
  }
  function insert(what, time) { if (what) { const id = paste(ed, what, time, under().i); choose(what.lane, id); } }
  function twice() {
    const what = chosen && take(ed, chosen.lane, chosen.id);
    if (!what) { say('Hindi ito nadodoble. Pumili ng clip, text, larawan o tunog.', true); return; }
    const span = spanOf(ed, chosen.lane, chosen.id);
    if (chosen.lane === 'clips') choose('clips', paste(ed, what, 0, span.i)); else insert(what, Math.min(span.end, last()));
    say('Nadoble.');
  }
  const TOOLS = { barSplit: split, barLeft: () => trim('left'), barRight: () => trim('right'), barDrop: drop, barTwice: twice, barIn: () => zoom(1.6), barOut: () => zoom(1 / 1.6), barFit: () => zoom(0),
    barKey: () => { choose('clips', under().clip.id); $('addKey').click(); }, barAdd: () => { ed.player.pause(); $('addMenu').showModal(); },
    barSnap: () => { snap = !snap; $('barSnap').setAttribute('aria-pressed', snap); say(snap ? 'Dumidikit na ang hinihila mo.' : 'Malaya na ang galaw ng hinihila mo.'); } };
  for (const [id, run_] of Object.entries(TOOLS)) $(id).addEventListener('click', () => { if (!busy()) run_(); });
  // Adding: the same buttons that are in the panels.
  $('addMenu').addEventListener('click', (e) => {
    const b = e.target.closest('[data-press]');
    if (!b) return;
    $('addMenu').close();
    open(b.dataset.tab);
    $(b.dataset.press).click();
    if (b.dataset.press === 'addText') requestAnimationFrame(() => choose('graphics', ed.texts.length - 1));
  });
  document.addEventListener('keydown', (e) => {
    if ($('editor').hidden || busy() || e.defaultPrevented || document.querySelector('dialog[open]') || e.target.closest('input,textarea,select,summary,[role=tab]')) return;
    const key = e.key.toLowerCase();
    const arrow = { arrowleft: -1, arrowright: 1 }[key];
    let act = null;
    if (e.ctrlKey || e.metaKey) act = { z: () => (e.shiftKey ? $('redo') : $('undo')).click(), y: () => $('redo').click(), c: chosen && !String(getSelection()) && (() => { copy = take(ed, chosen.lane, chosen.id); if (copy) say('Nakopya. Ctrl V para ilagay sa linya.'); }), v: copy && (() => insert(copy, ed.player.time)) }[key];
    else if (e.altKey) return;
    else if (key === ' ') act = e.target.closest('button,a') && !e.target.closest('#laneBox') ? null : () => $('play').click();
    else if (arrow) act = () => { ed.player.pause(); ed.player.seek(Math.min(last(), Math.max(0, ed.player.time + arrow * (e.shiftKey ? 1 : 1 / 30)))); };
    else act = { s: split, q: () => trim('left'), w: () => trim('right'), d: twice, k: TOOLS.barKey, r: () => $('barRvs').click(), n: TOOLS.barSnap, delete: drop, backspace: drop, '+': () => zoom(1.6), '=': () => zoom(1.6), '-': () => zoom(1 / 1.6), home: () => ed.player.seek(0), end: () => ed.player.seek(last()) }[key];
    if (!act) return;
    e.preventDefault();
    act();
  });
  // The line above the tools moves up and down.
  const tall = (px) => { $('editor').style.setProperty('--tall', `${Math.round(Math.min(innerHeight * 0.65, Math.max(120, px)))}px`); render(); };
  $('barSash').addEventListener('pointerdown', (e) => {
    e.preventDefault();
    $('barSash').setPointerCapture(e.pointerId);
    const [y, high] = [e.clientY, box.offsetHeight];
    const move = (m) => tall(high + y - m.clientY);
    $('barSash').addEventListener('pointermove', move);
    for (const name of ['pointerup', 'pointercancel']) $('barSash').addEventListener(name, () => $('barSash').removeEventListener('pointermove', move), { once: true });
  });
  $('barSash').addEventListener('keydown', (e) => { const by = { ArrowUp: 24, ArrowDown: -24 }[e.key]; if (by) { e.preventDefault(); tall(box.offsetHeight + by); } });

  new ResizeObserver(render).observe(box);
  ed.changed = render;
  render();
  return { render, choose };
}
