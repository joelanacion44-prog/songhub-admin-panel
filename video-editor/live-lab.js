// The tab "High tech" of the Live editor: slow motion with pictures that were never filmed, a clearer and larger picture, depth, effects over time,
// graphics that move with the sound, and titles in 3D. Each makes a new file on this device, so everything can be undone and exported as usual.
import { remake, openPart, writeVideo } from './tech-bake.js';
import { apart, Clearer, Mover } from './tech-chip.js';
import { DEPTH_MOVES, depthOf, readyDepth, readyTime, TIME_EFFECTS, timeEffect } from './tech-time.js';
import { listener, mixOf, soundPainter, SOUND_COLOURS, SOUND_LOOKS, soundSize } from './tech-sound.js';
import { createTitle, isLight, TITLE_LOOKS, TITLE_MOVES } from './tech-title.js';
import { lengthOf, locate, startOf, totalOf } from './timeline.js';

const $ = (id) => document.getElementById(id);
const make = (tag, className = '', text = '') => Object.assign(document.createElement(tag), { className, textContent: text });
const COLOUR_NAMES = { neon: 'Neon', ginto: 'Ginto', apoy: 'Apoy', yelo: 'Yelo', puti: 'Puti' };
const MOST = { slow: 20, clear: 60, depth: 30, time: 60 }; // seconds of a clip, because every picture is worked on
const strength = [['0.3', 'Mahina'], ['0.6', 'Katamtaman'], ['1', 'Malakas']];
const names = (list) => Object.entries(list).map(([id, n]) => [id, Array.isArray(n) ? n[0] : n]);

const CARDS = [
  { id: 'slow', name: 'Super slow motion', about: 'Gumagawa ng mga bagong frame sa pagitan ng totoong frame, kaya makinis kahit napakabagal. Walang tunog ang bahaging pinabagal.', fields: [['times', 'Gaano kabagal', [['2', '2x na bagal'], ['4', '4x na bagal'], ['8', '8x na bagal']], '4']], go: 'Pabagalin ang clip' },
  { id: 'clear', name: 'Linaw HD', about: 'Nililinis ang butil, pinapakinis ang gilid, at pinapalaki ang maliit na video hanggang 1080p. Hindi nito maibabalik ang detalyeng wala talaga sa kuha.', fields: [['power', 'Talas', strength, '0.6'], ['grain', 'Alis ng butil', [['0', 'Wala'], ['0.4', 'Katamtaman'], ['1', 'Malakas']], '0.4']], go: 'Linawin ang clip' },
  { id: 'depth', name: '3D na lalim', about: 'Inihihiwalay ang tao sa likuran at pinagagalaw ang kamera sa pagitan nila. Puwede sa video at sa litrato na may tao.', fields: [['move', 'Galaw', names(DEPTH_MOVES), 'ikot'], ['power', 'Lakas', strength, '0.6']], go: 'Lagyan ng lalim' },
  { id: 'time', name: 'Effect ng oras', about: 'Pinagsasama ang maraming sandali ng video sa iisang larawan. Pinakamaganda sa kuhang may gumagalaw.', fields: [['kind', 'Effect', names(TIME_EFFECTS), 'bakas'], ['power', 'Lakas', strength, '0.6']], go: 'Ilagay ang effect' },
  { id: 'sound', name: 'Graphics na sumasabay sa tunog', about: 'Sinusukat ang boses at musika ng video, at pinagagalaw ang graphics ayon dito.', fields: [['look', 'Hugis', names(SOUND_LOOKS), 'bars'], ['colour', 'Kulay', Object.keys(SOUND_COLOURS).map((c) => [c, COLOUR_NAMES[c]]), 'neon'], ['spot', 'Puwesto', [['86', 'Ibaba'], ['50', 'Gitna'], ['14', 'Itaas']], '86']], go: 'Ilagay sa buong video' },
  { id: 'title', name: '3D na pamagat', about: 'Mga letrang may kapal na isa-isang pumapasok at kumikinang. Lalabas kung nasaan ang linya.', fields: [['text', 'Pamagat', 'text', ''], ['look', 'Materyal', names(TITLE_LOOKS), 'ginto'], ['move', 'Pasok', names(TITLE_MOVES), 'baliktad'], ['long', 'Haba', [['2.5', '2.5 segundo'], ['4', '4 segundo'], ['6', '6 segundo']], '4'], ['spot', 'Puwesto', [['24', 'Itaas'], ['50', 'Gitna'], ['74', 'Ibaba']], '24']], go: 'Ilagay ang pamagat' },
];

// editor(); work(text, job): one job at a time, with a stop button; tell(text); snapshot(): the way back; signal(): the job that runs; changed().
export function createLab({ editor, work, tell, snapshot, signal, changed }) {
  const stopped = () => Boolean(signal()?.signal.aborted);
  const halted = () => Object.assign(new Error('Itinigil.'), { name: 'AbortError' });
  let back = null;
  const backKey = Object.assign(make('button', '', 'Ibalik ang dati'), { type: 'button', hidden: true, id: 'labBack' });
  backKey.addEventListener('click', () => { if (signal()) return; back?.(); back = null; backKey.hidden = true; tell('Naibalik ang dati.'); changed(); });
  const under = () => { const ed = editor(); const { index } = locate(ed.clips, Math.min(ed.player.time, totalOf(ed.clips) - 0.01)); const clip = ed.clips[index]; return { index, clip, start: startOf(ed.clips, index), source: ed.sources.get(clip.src) }; };
  const about = Object.assign(make('p', 'lab-clip'), { id: 'labClip' });
  function showClip() { const ed = editor(); if (!ed?.clips.length) return; const { index, clip, source } = under(); about.textContent = `Gagawin sa clip ${index + 1} ng ${ed.clips.length}: ${source.name}, ${lengthOf(clip).toFixed(1)} segundo. Ilipat ang linya para pumili ng iba.`; }

  // Puts a made file in the place of the clip. rate: how many times longer the file is than the part it was made from.
  async function replace(id, file, rate = 1, speed = 0) {
    if (!file) throw halted();
    const ed = editor(); const clip = ed.clips.find((c) => c.id === id);
    const { src, source } = await ed.openFile(file);
    const long = Math.min(source.duration, (clip.out - clip.in) * rate);
    const fresh = { ...clip, id: ed.newId(), src, kind: 'video', in: 0, out: long, volume: rate === 1 ? clip.volume : 0, ...(speed && { speed }), ...(clip.keys && { keys: clip.keys.map((k) => ({ ...k, t: (k.t - clip.in) * rate })) }) };
    delete fresh.steady; // it was measured from the old pictures
    ed.put({ clips: ed.clips.map((c) => (c.id === id ? fresh : c)) });
    ed.player.setClips(ed.clips, startOf(ed.clips, ed.clips.findIndex((c) => c.id === fresh.id)) + 0.05);
  }
  const partOf = (clip) => (clip.kind === 'image' ? [0, lengthOf(clip) * clip.speed] : [clip.in, clip.out]);
  const say = (text) => (p) => tell(`${text}: ${Math.round(p * 100)}%`);

  const JOBS = {
    async slow({ times }) {
      const { clip, source } = under(); if (clip.kind === 'image') throw new Error('Larawan ang clip na ito, kaya walang pababagalin.');
      const by = Number(times); const [from, to] = partOf(clip); const part = await openPart(source, from, to, 1280); let mover = null;
      try {
        mover = new Mover(part.width, part.height);
        const step = 1 / Math.min(30, part.rate); const all = Math.max(2, Math.floor((to - from) / step) + 1);
        const frames = part.at(Array.from({ length: all }, (_, i) => Math.min(to - from - 0.002, i * step)));
        let a = (await frames.next()).value; let b = (await frames.next()).value || a; let at = 0; let split = apart(a, b); mover.pace(a, b); mover.look(a, b);
        const file = await writeVideo({ width: part.width, height: part.height, seconds: (to - from) * by, name: `Slow ${by}x` }, async (ctx, i, time) => {
          const place = Math.min(all - 1.001, time / by / step);
          while (Math.floor(place) > at) { const next = (await frames.next()).value; if (!next) break; a = b; b = next; at++; split = apart(a, b); if (!split) mover.look(a, b); }
          const t = Math.min(1, Math.max(0, place - at)); ctx.drawImage(split ? (t < 0.5 ? a : b) : t < 0.02 ? a : mover.between(t), 0, 0, part.width, part.height);
        }, say('Gumagawa ng mga bagong frame'), stopped);
        if (!file) throw halted();
        // First the timeline becomes longer, so that captions, sounds and pictures move along; then the smooth pictures take their place.
        const ed = editor(); ed.setClips(ed.clips.map((c) => (c.id === clip.id ? { ...c, speed: c.speed / by } : c)), startOf(ed.clips, ed.clips.findIndex((c) => c.id === clip.id)) + 0.01);
        await replace(clip.id, file, by, clip.speed);
      } finally { mover?.close(); part.close(); }
      return `${by}x na mas mabagal na ang clip, at makinis.`;
    },
    async clear({ power, grain }) {
      const { clip, source } = under(); if (clip.kind === 'image') throw new Error('Para sa video ito. May Upscale ang Photo editor para sa larawan.');
      const [from, to] = partOf(clip); let clearer = null; let size = '';
      try {
        const file = await remake(source, from, to, { name: 'Linaw HD', longest: 1920, size: (w, h) => { const by = Math.min(2, Math.max(1, 1920 / Math.max(w, h))); return [w, h].map((n) => Math.round((n * by) / 2) * 2); }, prepare: async (part, w, h) => { clearer = new Clearer(part.width, part.height, w, h, { power: Number(power), grain: Number(grain) }); size = `${w}×${h}`; } },
          (ctx, picture) => ctx.drawImage(clearer.draw(picture), 0, 0), say('Pinapalinaw'), stopped);
        await replace(clip.id, file);
      } finally { clearer?.close(); }
      return `Malinaw na ang clip: ${size}.`;
    },
    async depth({ move, power }) {
      const { clip, source } = under(); const [from, to] = partOf(clip); tell('Binubuksan ang AI na humahanap ng tao'); await readyDepth(); let draw = null;
      const file = await remake(source, from, to, { name: '3D na lalim', longest: 1280, prepare: async (_, w, h) => { draw = depthOf(move, w, h, to - from, Number(power)); } }, (ctx, picture, i, time, part) => draw(ctx, picture, i, time, part), say('Nilalagyan ng lalim'), stopped);
      await replace(clip.id, file); return 'May lalim na ang clip.';
    },
    async time({ kind, power }) {
      const { clip, source } = under(); if (clip.kind === 'image') throw new Error('Larawan ang clip na ito. Kailangan ng effect ang gumagalaw na video.');
      const [from, to] = partOf(clip); await readyTime(kind); let draw = null;
      const file = await remake(source, from, to, { name: TIME_EFFECTS[kind][0], longest: 1280, prepare: async (_, w, h) => { draw = timeEffect(kind, w, h, Number(power)); } }, (ctx, picture, i, time) => draw(ctx, picture, i, time), say(TIME_EFFECTS[kind][0]), stopped);
      await replace(clip.id, file); return `Nailagay ang ${TIME_EFFECTS[kind][0]}.`;
    },
    async sound({ look, colour, spot }) {
      const ed = editor(); const total = Math.min(180, totalOf(ed.clips)); tell('Pinakikinggan ang video'); const mix = await mixOf(ed);
      if (!mix.some((v) => Math.abs(v) > 0.004)) throw new Error('Walang tunog ang video, kaya walang masasabayan. Maglagay muna ng musika o boses.');
      const hear = listener(mix); const paint = soundPainter(look, colour); const [width, height] = soundSize(look);
      const file = await writeVideo({ width, height, seconds: total, name: SOUND_LOOKS[look], rate: 5e6 }, (ctx, i, time) => paint(ctx, i, hear(time)), say('Sinasabayan ang tunog'), stopped);
      if (!file) throw halted();
      const { src } = await ed.openFile(file); const round = width === height;
      ed.put({ overlays: [...ed.overlays, { id: ed.newId(), src, kind: 'video', start: 0, end: total, in: 0, x: 50, y: Number(spot), size: round ? 62 : 100, angle: 0, opacity: 1, shape: 'none', border: false, enter: 'none', volume: 0, cut: 'none', blend: 'lighter' }] });
      return 'Sumasabay na sa tunog ang graphics.';
    },
    async title({ text, look, move, long, spot }) {
      if (!text.trim()) throw new Error('Isulat muna ang pamagat.');
      const ed = editor(); const total = totalOf(ed.clips); const start = Math.min(ed.player.time, Math.max(0, total - 1)); const seconds = Math.min(Number(long), total - start); const [width, height] = [1080, 608];
      const title = await createTitle(text.slice(0, 40), look, move, width, height);
      try {
        const file = await writeVideo({ width, height, seconds, name: `3D ${text.slice(0, 20)}`, rate: 9e6 }, (ctx, i, time) => title.draw(ctx, time, seconds), say('Hinuhulma ang mga letra'), stopped);
        if (!file) throw halted();
        const { src } = await ed.openFile(file);
        ed.put({ overlays: [...ed.overlays, { id: ed.newId(), src, kind: 'video', start, end: start + seconds, in: 0, x: 50, y: Number(spot), size: ed.canvas.width > ed.canvas.height ? 60 : 100, angle: 0, opacity: 1, shape: 'none', border: false, enter: 'none', volume: 0, ...(isLight(look) ? { cut: 'none', blend: 'screen' } : { cut: 'green', keyColor: '#00ff00', keyRange: 70, keySoft: 40, keyTrim: 0.8, keySpill: 100 }) }] });
        ed.player.seek(Math.min(total - 0.05, start + Math.min(1.4, seconds * 0.6)));
      } finally { title.close(); }
      return 'Nailagay ang 3D na pamagat. Hilahin sa preview para ilipat.';
    },
  };

  const head = make('div', 'lab-head'); head.append(about, backKey);
  $('lab').replaceChildren(head, ...CARDS.map((card) => {
    const form = make('form', 'smart-card'); form.id = `lab-${card.id}`; form.append(make('h3', '', card.name), make('p', '', card.about));
    const picks = make('div', 'scene-picks');
    for (const [name, label, kind, usual] of card.fields) {
      const l = make('label', kind === 'text' ? 'wide' : '', `${label} `); const field = kind === 'text' ? Object.assign(make('input'), { type: 'text', maxLength: 40, autocomplete: 'off', placeholder: 'Hal. ANG LIHIM NI ANA' }) : make('select');
      if (kind !== 'text') { field.append(...kind.map(([v, n]) => new Option(n, v))); field.value = usual; }
      field.name = name; l.append(field); picks.append(l);
    }
    form.append(picks, Object.assign(make('button', 'primary', card.go), { type: 'submit' }));
    form.addEventListener('submit', (e) => {
      e.preventDefault(); if (signal()) return; const values = Object.fromEntries(new FormData(form));
      if (MOST[card.id]) { const { clip } = under(); const [a, b] = partOf(clip); if (b - a > MOST[card.id]) { tell(`Hanggang ${MOST[card.id]} segundo ng clip lang ang kaya nito. Hatiin muna ang clip, tapos piliin ang bahaging gusto mo.`); return; } }
      work(card.name, async () => { const undo = snapshot(); const done = await JOBS[card.id](values); back = undo; backKey.hidden = false; changed(); showClip(); tell(`${done} I-play para makita.`); });
    });
    return form;
  }));
  $('toLab').addEventListener('click', showClip);
  setInterval(() => { if (!$('lab').hidden && !$('lab').classList.contains('away') && !signal()) showClip(); }, 700);
  return { showClip };
}
