// The five that edit a photo while you watch: each has a cursor on the picture. An AI that sees a small copy of the photo says what each should do;
// the work itself is done here, with the same tools as the other tabs. Also "Copy style" and the kept styles.
import { robot, toneOf } from './crew.js';
import { botOf, checkSteps, HELPERS, PHOTO_ACTIONS, tell, WORD_STYLES } from './photo-ask.js';
import { PER_STAMP } from './photo-brush.js';
import { drawWords, PLAIN_CLIP, STRAIGHT, surface } from './photo-draw.js';
import { labStep } from './photo-lab.js';
import { WORDSTYLES } from './photo-panels.js';
import { copyStyle, readStyle } from './photo-style.js';
import { loadFont } from './styles.js';

const PASSWORD = 'editor-password';
const KEPT = 'photo-styles';
const MOST_KEPT = 24;
const $ = (id) => document.getElementById(id);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const pause = (ms) => new Promise((r) => { setTimeout(r, ms); });
const frame = () => new Promise((r) => { const t = setTimeout(r, 120); requestAnimationFrame(() => { clearTimeout(t); r(); }); }); // goes on when the page is hidden
const make = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids.filter(Boolean)); return n; };
const JOBS = [
  ['Pagandahin', ''], ['Portrait', 'Portrait ng tao: malinis na balat, maliwanag na mukha, malabong likod, natural na kulay'], ['Produkto', 'Larawan ng produkto na pangbenta: malinis, maliwanag, matalas, tama ang kulay, walang sagabal'],
  ['Thumbnail', 'YouTube thumbnail: i-crop sa 16:9, matingkad at matalas, tutok sa pangunahing bagay'], ['Pagkain', 'Pagkain na nakakagutom: mainit na kulay, buhay ang pagkain, matalas'],
  ['Linisin', 'Burahin ang maliliit na sagabal, dumi at kalat sa larawan. Huwag baguhin ang kulay'], ['Lumang larawan', 'Lumang litrato: linisin ang butil at gasgas, ayusin ang kupas na kulay at contrast'], ['Dramatic', 'Dramatic at parang pelikula: malalim ang dilim, kulay ng sine, madilim na gilid'],
];
const BEHIND = { blur: { fill: 'same:soft' }, gray: { fill: 'same:gray' }, dark: { fill: 'same:dark' }, clear: { fill: 'clear' }, white: { fill: 'color', fillColor: '#ffffff' } };
const BRUSH = { smooth: 'smooth', brighten: 'lighter', darken: 'darker', whiten: 'white', enliven: 'rich', blur: 'blur' };
// The brush passes a place about seven times; together that has to be as strong as asked.
const powerFor = (kind, whole) => ((1 - (1 - Math.min(0.95, whole)) ** (1 / 7)) / PER_STAMP[kind] - 0.3) / 1.2;
const LIMITS = { light: [50, 150], contrast: [50, 160], color: [0, 220], sharp: [0, 100], clean: [0, 100], edge: [0, 100] };
const LIGHTS = ['light', 'contrast', 'shade', 'shine'];
const COLOURS = ['color', 'vivid', 'warm', 'tint', 'look', 'lookPower', 'tone', 'tonePower'];
const plainOf = (ids) => Object.fromEntries(ids.map((id) => [id, PLAIN_CLIP[id]]));
const pickOf = (from, ids) => Object.fromEntries(ids.map((id) => [id, from[id]]));
const nameOf = Object.fromEntries(HELPERS.map((h) => [h.id, h.name]));
const STOPPED = 'Itinigil';

export function createHelpers(app, { sheet, say }) {
  /* ---------- what is on the page ---------- */

  const hands = new Map(); // id -> { hand, label, chip, line }
  const trim = make('div', { className: 'trim', hidden: true });
  const crew = make('ul', { className: 'five' });
  for (const h of HELPERS) {
    const label = make('span');
    const hand = make('div', { className: 'hand' });
    hand.style.setProperty('--tone', toneOf(h.face));
    hand.innerHTML = '<svg viewBox="0 0 22 26" aria-hidden="true"><path d="M2 2l5 21 5-8 9-2z"/></svg>';
    hand.append(label);
    sheet.append(hand);
    const face = make('span', { className: 'face' });
    face.innerHTML = robot(h.face);
    const line = make('small', { textContent: h.about });
    const chip = make('li', {}, face, make('strong', { textContent: h.name }), line);
    chip.style.setProperty('--tone', toneOf(h.face));
    crew.append(chip);
    hands.set(h.id, { ...h, hand, label, chip, line });
  }
  sheet.append(trim);
  const button = (text, run, className = '') => { const b = make('button', { type: 'button', textContent: text, className }); b.addEventListener('click', run); return b; };
  const wish = make('textarea', { id: 'photoWish', rows: 2, maxLength: 600, placeholder: 'Hal. Paliwanagin ang mukha at palabuin ang likod' });
  const go = button('Ipagawa sa 5 AI', () => plan(wish.value.trim()), 'primary');
  const stop = button('Itigil', () => running?.abort());
  const now = make('p', { className: 'now' });
  now.setAttribute('role', 'status');
  const report = make('ul', { className: 'did' });
  const cannot = make('p', { className: 'cannot' });
  const again = make('div', { className: 'strip-row' }, button('Ibang ayos', () => plan(result.wish, { other: true })), button('Ibalik ang dati', () => { app.put({ ...result.start }); say('Naibalik ang dating larawan.'); }));
  const jobs = make('div', { className: 'strip-row' }, ...JOBS.map(([name, text]) => button(name, () => { wish.value = text; plan(text); })));
  const like = button('Pumili ng gagayahing larawan', () => $('likeFile').click());
  const keepLook = button('I-save ang ayos nito', () => keepStyle());
  const styles = make('div', { className: 'tiles styles' });
  const idle = make('div', {}, jobs, make('h3', { textContent: 'Copy style' }), make('p', { textContent: 'Gagayahin ang kulay, liwanag at disenyo ng ibang larawan. Hindi kinokopya ang tao o text nito.' }), make('div', { className: 'strip-row' }, like, keepLook), styles,
    make('p', { textContent: 'Kapag ginamit ang AI, isang maliit na kopya ng larawan ang ipinapadala para makita niya. Sa device mo ginagawa ang edit.' }));
  const root = make('div', { className: 'ask-five' }, crew, make('label', { htmlFor: 'photoWish', textContent: 'Ano ang gusto mong mangyari?' }), wish, make('div', { className: 'strip-row' }, go, stop), now, report, cannot, again, idle);

  let running = null; // an AbortController while they work
  let result = null; // { start, steps, off, doc, wish, about, cannot, notes }
  function show() {
    const on = Boolean(running);
    for (const part of [go, wish, idle]) part.inert = on;
    go.disabled = on;
    stop.hidden = !on;
    const mine = !on && result && result.doc === app.doc && app.pics.has(result.start.pic);
    report.hidden = again.hidden = !mine;
    cannot.hidden = !mine || !cannot.textContent;
    if (!on && !mine) { now.textContent = ''; for (const h of hands.values()) { h.line.textContent = h.about; delete h.chip.dataset.state; } }
    now.hidden = !now.textContent;
    keepLook.disabled = on;
  }
  function tellAll() {
    now.textContent = result.about;
    cannot.textContent = [...result.notes, result.cannot].filter(Boolean).join(' ');
    report.replaceChildren(...HELPERS.filter((h) => result.steps.some((s) => bot(s) === h.id)).map((h) => {
      const off = result.off.has(h.id);
      const text = result.steps.filter((s) => bot(s) === h.id && (off || (result.done.has(s) && !result.failed.has(s)))).map(words).join(', ') || 'Walang nagawa';
      const b = button(off ? 'Ibalik' : 'Alisin', () => { if (off) result.off.delete(h.id); else result.off.add(h.id); redo(); });
      b.setAttribute('aria-label', `${off ? 'Ibalik' : 'Alisin'} ang ginawa ni ${h.name}`);
      hands.get(h.id).line.textContent = off ? 'Inalis' : text;
      const li = make('li', { className: off ? 'off' : '' }, make('strong', { textContent: h.name }), make('span', { textContent: text }), b);
      li.style.setProperty('--tone', toneOf(h.face));
      return li;
    }));
  }

  /* ---------- the cursors ---------- */

  const quick = () => running?.quick;
  const halt = () => { if (running?.signal.aborted) throw new Error(STOPPED); };
  const wait = async (ms) => { if (!quick()) await pause(calm.matches ? Math.min(ms, 40) : ms); halt(); };
  function put(id, [x, y], still = false) {
    const { hand } = hands.get(id);
    hand.classList.toggle('drag', still);
    const wide = sheet.clientWidth;
    const label = hand.lastChild.offsetWidth + 24;
    hand.classList.toggle('flip', (x / 100) * wide + label > wide + 8 && (x / 100) * wide > label * 0.6); // the name stays on the page
    Object.assign(hand.style, { left: `${clamp(x, 0, 98)}%`, top: `${clamp(y, 0, 96)}%` });
  }
  function state(id, kind, text) {
    const h = hands.get(id);
    h.chip.dataset.state = kind;
    h.line.textContent = text;
    h.label.textContent = kind === 'work' ? `${h.name}: ${text}` : h.name;
    h.hand.classList.toggle('on', kind === 'work' && !quick());
    if (kind === 'work' && !quick()) now.textContent = `${h.name}: ${text}`;
    now.hidden = !now.textContent;
  }
  async function point(id, place, text) {
    state(id, 'work', text);
    if (quick()) return;
    put(id, place);
    await wait(430);
    const { hand } = hands.get(id);
    hand.classList.remove('press');
    void hand.offsetWidth; // starts the animation again
    hand.classList.add('press');
    await wait(90);
  }
  async function glide(ms, draw) {
    if (!quick() && !calm.matches) {
      const from = performance.now();
      for (let t = 0; t < 1; t = (performance.now() - from) / ms) { draw(1 - (1 - t) ** 2); await frame(); halt(); }
    }
    draw(1);
  }
  // Where on the photo it is darkest, brightest or most colourful, so that a cursor goes to a place that means something.
  function placesOf() {
    const c = app.pixels(24, {}, true);
    const { width, height } = c.canvas;
    const { data } = c.getImageData(0, 0, width, height);
    const list = [];
    for (let i = 0; i < data.length; i += 4) {
      const at = [(((i / 4) % width) + 0.5) * (100 / width), (Math.floor(i / 4 / width) + 0.5) * (100 / height)];
      if (at[0] < 12 || at[0] > 88 || at[1] < 12 || at[1] > 84) continue;
      list.push({ at, light: data[i] + data[i + 1] + data[i + 2], colour: Math.max(data[i], data[i + 1], data[i + 2]) - Math.min(data[i], data[i + 1], data[i + 2]) });
    }
    const by = (f) => list.reduce((a, b) => (f(b) > f(a) ? b : a), list[0] || { at: [50, 50] }).at;
    return { dark: by((p) => -p.light), bright: by((p) => p.light), colour: by((p) => p.colour), middle: [50, 45] };
  }

  /* ---------- the work ---------- */

  const bot = (s) => s.bot || botOf(s);
  const words = (s) => (s.do === 'set' ? s.name : tell(s));
  const lerp = (a, b, t) => a + (b - a) * t;
  const round = (v) => Math.round(v * 10) / 10;
  // Moves settings to new values. Each of the five writes only its own, so they can work at the same time.
  async function settle(id, { clip = {}, curve = {}, mix = null, root = {} }) {
    const d = app.doc;
    const from = { clip: pickOf(d.clip, Object.keys(clip)), curve: Object.fromEntries(Object.keys(curve).map((k) => [k, d.curve[k] || [0, 0, 0, 0, 0]])), root: pickOf(d, Object.keys(root)) };
    const between = (a, b, t) => (typeof a === 'number' && typeof b === 'number' ? round(lerp(a, b, t)) : b);
    const hand = hands.get(id).hand;
    const x = parseFloat(hand.style.left) || 50;
    const y = parseFloat(hand.style.top) || 50;
    await glide(560, (t) => {
      const cur = app.doc;
      app.sketch({
        ...Object.fromEntries(Object.entries(root).map(([k, v]) => [k, between(from.root[k], v, t)])),
        clip: { ...cur.clip, ...Object.fromEntries(Object.entries(clip).map(([k, v]) => [k, between(from.clip[k], v, t)])) },
        curve: { ...cur.curve, ...Object.fromEntries(Object.entries(curve).map(([k, v]) => [k, v.map((n, i) => round(lerp(from.curve[k][i] || 0, n, t)))])) },
        ...(mix && t === 1 && { mix }),
      });
      if (!quick()) put(id, [x + (x > 50 ? -9 : 9) * t, y], true); // as if it pulls a slider
    });
  }
  const isPlain = () => { const { size, grid, clip } = app.doc; return !size && !grid && clip.zoom === 1 && !clip.x && !clip.y && !clip.angle && clip.mask === 'none'; };

  // One session: from the start photo through all steps. Gives the notes on what did not work.
  async function carry(steps, { off, failed, done }) {
    const notes = [];
    const spots = placesOf();
    const plain = isPlain();
    let mine = null; // the copy of the picture that Retoke paints on
    let kept = { x: 0, y: 0, w: 1, h: 1 }; // what the crop left; the places in the plan are those of the whole photo
    const moved = ([a, b, c, d]) => [((a / 100 - kept.x) / kept.w) * 100, ((b / 100 - kept.y) / kept.h) * 100, ((c / 100 - kept.x) / kept.w) * 100, ((d / 100 - kept.y) / kept.h) * 100].map((v) => clamp(v, 0, 100));
    const middleOf = ([a, b, c, d]) => [(a + c) / 2, (b + d) / 2];
    const miss = (step, text) => { failed.add(step); if (text && !notes.includes(text)) notes.push(text); };

    async function paint(id, s) {
      if (!plain) return miss(s, 'Hindi mapahiran ang larawan habang nasa collage o ibang sukat.');
      const [a, b, c, d] = s.box;
      await point(id, [a, b], words(s));
      mine ||= app.ownPic();
      const pic = mine;
      const heal = s.do === 'erase';
      const grow = heal ? Math.max(1, Math.min(c - a, d - b) * 0.08) : 0;
      const [x0, y0, x1, y1] = [((a - grow) / 100) * pic.w, ((b - grow) / 100) * pic.h, ((c + grow) / 100) * pic.w, ((d + grow) / 100) * pic.h];
      const short = Math.min(x1 - x0, y1 - y0);
      const size = Math.max(3, s.do === 'redeye' ? Math.max(x1 - x0, y1 - y0) : short * 0.7);
      const inset = Math.min(short / 2, size * (heal ? 0.36 : 0.5));
      const path = [];
      if (s.do === 'redeye') path.push([(x0 + x1) / 2, (y0 + y1) / 2]);
      else {
        const rows = Math.max(1, Math.ceil((y1 - y0 - inset * 2) / (size * 0.55)) + 1);
        for (let r = 0; r < rows; r++) { const y = rows === 1 ? (y0 + y1) / 2 : lerp(y0 + inset, y1 - inset, r / (rows - 1)); const ends = [[x0 + inset, y], [x1 - inset, y]]; path.push(...(r % 2 ? ends.reverse() : ends)); }
      }
      if (!quick()) { await frame(); await frame(); } // the cursor is there before the heavy part
      const job = app.stroke(pic.canvas.getContext('2d'), { kind: heal ? 'heal' : s.do === 'redeye' ? 'red' : BRUSH[s.do], size, power: heal || s.do === 'redeye' ? 1 : powerFor(BRUSH[s.do], s.number / 100) });
      if (heal) app.showHole(job.hole);
      let last = path[0];
      const step = (p) => { job.move(last, p); if (heal) app.render(); else app.freshen(pic, last, p, size); put(id, [(p[0] / pic.w) * 100, (p[1] / pic.h) * 100], true); last = p; };
      step(path[0]);
      try {
        const legs = path.slice(1);
        for (const to of legs) {
          const from = last;
          let done = 0;
          await glide(clamp(1100 / legs.length, 90, 420), (t) => { if (t > done) { done = t; step([lerp(from[0], to[0], t), lerp(from[1], to[1], t)]); } });
        }
        if (heal) await wait(60);
        if (!job.end()) miss(s, 'May bahaging hindi mabura dahil malaki ito sa larawan.');
      } finally { app.showHole(null); app.freshen(pic); }
      return undefined;
    }
    // Everything is taken away from the edges inwards, for a thing on a plain background.
    function aroundThing() {
      app.startMask();
      const mask = app.pics.get(app.doc.mask);
      const ctx = mask.canvas.getContext('2d');
      const from = app.pics.get(app.doc.pic);
      for (const [x, y] of [[0.01, 0.01], [0.5, 0.01], [0.99, 0.01], [0.01, 0.5], [0.99, 0.5], [0.01, 0.99], [0.99, 0.99]]) {
        if (ctx.getImageData(Math.floor(x * mask.w), Math.floor(y * mask.h), 1, 1).data[3] > 128) app.wand(ctx, from.canvas, [x * mask.w, y * mask.h], 12);
      }
      const see = surface(64, 64);
      see.drawImage(mask.canvas, 0, 0, 64, 64);
      const left = see.getImageData(0, 0, 64, 64).data.reduce((n, v, i) => n + (i % 4 === 3 && v > 128 ? 1 : 0), 0) / 4096;
      mask.version++;
      mask.small = mask.canvas;
      if (left > 0.06 && left < 0.85) return true;
      app.sketch({ mask: '' });
      return false;
    }
    async function behind(id, s) {
      const old = app.doc.mask;
      const fill = BEHIND[s.text] || (s.text === 'color' ? { fill: 'color', fillColor: s.color || '#ffffff' } : { fill: `scene:${s.text}` });
      await point(id, [12, 16], 'hinahanap ang gilid');
      if (!old && !app.pics.get(app.doc.pic).clear) {
        if (!quick()) for (const p of [[88, 16], [88, 80]]) { put(id, p); await wait(160); }
        const mask = await app.removePerson();
        halt();
        say('');
        if (mask) app.sketch({ mask, clip: { ...app.doc.clip, ...fill } }); else if (!aroundThing()) return miss(s, 'Hindi mahiwalay ang likod: walang nakitang tao, at hindi iisa ang kulay ng likod.');
      }
      app.sketch({ clip: { ...app.doc.clip, ...fill } });
      await point(id, [16, 72], words(s));
      await wait(260);
      return undefined;
    }
    async function crop(id, s, lean) {
      if (!plain) { for (const step of [s, lean].filter(Boolean)) miss(step, 'Hindi na-crop dahil may napili nang sukat o collage.'); return undefined; }
      const [w, h] = app.size();
      let rect = { x: 0, y: 0, w: 1, h: 1 };
      if (s?.text === 'free') { const [a, b, c, d] = s.box; rect = { x: a / 100, y: b / 100, w: (c - a) / 100, h: (d - b) / 100 }; } else if (s) {
        const [p, q] = s.text.split(':').map(Number);
        const k = (p / q) * (h / w);
        const [rw, rh] = k > 1 ? [1, 1 / k] : [k, 1];
        const [cx, cy] = s.box ? middleOf(s.box) : [50, 50];
        rect = { x: clamp(cx / 100 - rw / 2, 0, 1 - rw), y: clamp(cy / 100 - rh / 2, 0, 1 - rh), w: rw, h: rh };
      }
      await point(id, [96, 94], s ? words(s) : words(lean));
      trim.hidden = Boolean(quick());
      await glide(620, (t) => {
        Object.assign(trim.style, { left: `${rect.x * t * 100}%`, top: `${rect.y * t * 100}%`, width: `${lerp(1, rect.w, t) * 100}%`, height: `${lerp(1, rect.h, t) * 100}%`, transform: `rotate(${-(lean?.number || 0) * t}deg)` });
        if (!quick()) put(id, [(rect.x * t + lerp(1, rect.w, t)) * 100, (rect.y * t + lerp(1, rect.h, t)) * 100], true);
      });
      await wait(140);
      trim.hidden = true;
      app.startCrop();
      app.setCrop({ rect, g: { ...STRAIGHT, angle: lean?.number || 0 } });
      app.keepCrop(true);
      app.endCrop();
      kept = rect;
      return undefined;
    }
    async function write(id, s) {
      const style = WORDSTYLES[Math.max(0, WORD_STYLES.indexOf(s.style || 'plain'))][1];
      await Promise.race([loadFont(style.font), pause(2500)]);
      halt();
      const [w, h] = app.size();
      const k = 500 / Math.max(w, h);
      const test = surface(Math.round(w * k), Math.round(h * k));
      const place = s.box ? moved(s.box) : [8, 76, 92, 94];
      const l = { type: 'text', angle: 0, opacity: 100, ...style, ...(s.color && !style.color2 && !style.hollow && { color: s.color }), text: s.text, size: s.number };
      let measure = drawWords(test, l);
      for (let i = 0; i < 30 && (measure[0] > test.canvas.width * 0.93 || measure[1] > test.canvas.height * Math.max(0.12, ((place[3] - place[1]) / 100) * 1.15)); i++) { l.size *= 0.92; measure = drawWords(test, l); }
      const [mx, my] = [(measure[0] / test.canvas.width) * 50 + 1.5, (measure[1] / test.canvas.height) * 50 + 1.5];
      const [cx, cy] = middleOf(place);
      Object.assign(l, { id: app.newId(), size: round(l.size), x: clamp(cx, Math.min(50, mx), Math.max(50, 100 - mx)), y: clamp(cy, Math.min(50, my), Math.max(50, 100 - my)) });
      await point(id, [l.x - mx + 2, l.y], words(s));
      const others = app.doc.layers;
      const letters = [...s.text];
      await glide(Math.min(1000, 60 * letters.length), (t) => app.sketch({ layers: [...others, { ...l, text: letters.slice(0, Math.max(1, Math.ceil(letters.length * t))).join('') }] }));
    }
    const cover = async (id, s, more) => {
      const [a, b, c, d] = moved(s.box);
      await point(id, middleOf([a, b, c, d]), words(s));
      const [w, h] = app.size();
      const times = s.do === 'spotlight' ? 1.35 : 1.08;
      app.sketch({ layers: [...app.doc.layers, { id: app.newId(), type: 'cover', angle: 0, opacity: 100, color: '#140a20', x: (a + c) / 2, y: (b + d) / 2, size: Math.max(2, (c - a) * times), tall: ((d - b) * h) / Math.max(1, (c - a) * w), ...more }] });
      await wait(260);
    };

    async function one(id, s, list) {
      if (s.do === 'set') { await point(id, spots[{ light: 'dark', colour: 'colour' }[id]] || spots.middle, s.name); return settle(id, s); }
      const d = app.doc;
      const kind = PHOTO_ACTIONS[s.do];
      if (s.do in LIMITS || ['shade', 'shine', 'vivid', 'warm', 'tint'].includes(s.do)) {
        const [low, high] = LIMITS[s.do] || [-100, 100];
        await point(id, { shade: spots.dark, light: spots.dark, shine: spots.bright, contrast: spots.bright, color: spots.colour, vivid: spots.colour, edge: [92, 88] }[s.do] || spots.middle, words(s));
        return settle(id, { clip: { [s.do]: clamp(d.clip[s.do] + s.number - kind.usual, low, high) } });
      }
      if (s.do === 'haze' || s.do === 'grain') { await point(id, spots.bright, words(s)); return settle(id, { root: { [s.do]: clamp((d[s.do] || 0) + s.number, s.do === 'haze' ? -100 : 0, 100) } }); }
      if (s.do === 'filter' || s.do === 'tone') {
        await point(id, spots.colour, words(s));
        const [what, power] = s.do === 'filter' ? ['look', 'lookPower'] : ['tone', 'tonePower'];
        app.sketch({ clip: { ...app.doc.clip, [what]: s.text, [power]: 0 } });
        return settle(id, { clip: { [power]: s.number } });
      }
      if (s.do === 'hue') { await point(id, spots.colour, words(s)); const old = app.doc.mix[s.text] || [0, 0, 0]; app.sketch({ mix: { ...app.doc.mix, [s.text]: [old[0], clamp(old[1] + s.number, -100, 100), old[2]] } }); return wait(220); }
      if (s.do === 'hide') return cover(id, s, { mode: 'mosaic', shape: 'round', power: 80 });
      if (s.do === 'spotlight') return cover(id, s, { mode: 'light', shape: 'oval', power: s.number });
      if (s.do === 'background') return behind(id, s);
      if (s.do === 'write') return write(id, s);
      if (s.do === 'crop') return crop(id, s, list.find((o) => o.do === 'straighten'));
      if (s.do === 'straighten') return list.some((o) => o.do === 'crop') ? undefined : crop(id, null, s);
      if (s.do === 'border') { await point(id, [4, 5], words(s)); app.sketch({ edging: s.text }); return wait(260); }
      if (s.do === 'art') { await point(id, spots.middle, words(s)); app.sketch({ lab: [...(app.doc.lab || []).filter((o) => o.id !== s.text), { ...labStep(s.text), power: s.number }].slice(-8) }); return wait(260); }
      if (s.do === 'effect') { await point(id, spots.bright, words(s)); app.sketch({ fx: s.text }); return wait(260); }
      return paint(id, s);
    }
    async function each(id, list) {
      if (!list.length) return;
      for (const s of list) {
        try { await one(id, s, list); done.add(s); } catch (error) {
          if (error.message === STOPPED) throw error;
          console.warn(s.do, error);
          miss(s, `May hindi natapos si ${nameOf[id]}. Kung malaki ang larawan, isara muna ang ibang app.`);
        }
        halt();
      }
      state(id, 'done', list.filter((s) => !failed.has(s)).map(words).join(', ') || 'Walang nagawa');
    }
    const listOf = (id) => (off.has(id) ? [] : steps.filter((s) => bot(s) === id));
    // The crop changes the places, so Disenyo waits for the others; its own order is crop, frame, words.
    const settled = await Promise.allSettled(['light', 'colour', 'touch', 'back'].map((id) => each(id, listOf(id))));
    const broken = settled.find((r) => r.status === 'rejected');
    if (broken) throw broken.reason;
    const order = ['straighten', 'crop', 'edge', 'grain', 'spotlight', 'effect', 'border', 'set', 'write'];
    await each('design', listOf('design').sort((a, b) => order.indexOf(a.do) - order.indexOf(b.do)));
    return notes;
  }

  // Lets them work and makes one step of everything, so that one Undo takes it back.
  async function perform(next, { fast = false } = {}) {
    running.quick = fast;
    const { start } = next;
    if (app.doc !== start) app.sketch({ ...start });
    Object.assign(next, { failed: new Set(), done: new Set() });
    try { next.notes = [...(next.first || []), ...await carry(next.steps, next)]; } catch (error) {
      if (error.message !== STOPPED) throw error;
      next.notes = ['Itinigil. Naiwan ang mga nagawa na nila.'];
    }
    app.put();
    next.doc = app.doc;
    result = next;
  }
  async function session(work) {
    if (running || !app.doc) return;
    if (app.crop) { app.keepCrop(); app.endCrop(); }
    running = new AbortController();
    app.setBusy(true);
    now.textContent = '';
    for (const h of hands.values()) { delete h.chip.dataset.state; h.line.textContent = 'Naghihintay'; }
    show();
    root.parentElement?.scrollTo?.(0, 0);
    const before = app.doc;
    let problem = '';
    try { await work(before); } catch (error) {
      if (error.message !== STOPPED && error.name !== 'AbortError') { console.warn(error); problem = error.message; }
      if (app.doc !== before && result?.doc !== app.doc) app.sketch({ ...before });
    } finally {
      for (const { hand } of hands.values()) hand.classList.remove('on', 'press', 'drag');
      trim.hidden = true;
      app.showHole(null);
      running = null;
      if (result && result.doc === app.doc) tellAll();
      app.setBusy(false);
      if (!now.hidden && matchMedia('(max-width:859px)').matches) root.parentElement?.scrollTo({ top: now.offsetTop - root.parentElement.offsetTop - 8 }); // what they did, above the small panel's edge
      if (problem) say(problem, true);
    }
  }
  const redo = () => session(() => perform(result, { fast: true }));

  /* ---------- asking the AI ---------- */

  function passwordReady() {
    if (sessionStorage.getItem(PASSWORD)) return Promise.resolve(true);
    const dialog = $('passwordDialog');
    return new Promise((resolve) => {
      dialog.returnValue = '';
      dialog.addEventListener('close', () => {
        const ok = dialog.returnValue === 'ok' && $('password').value !== '';
        if (ok) sessionStorage.setItem(PASSWORD, $('password').value);
        resolve(ok);
      }, { once: true });
      dialog.showModal();
    });
  }
  const jpeg = (c) => { c.globalCompositeOperation = 'destination-over'; c.fillStyle = '#ffffff'; c.fillRect(0, 0, c.canvas.width, c.canvas.height); return c.canvas.toDataURL('image/jpeg', 0.82); };
  async function ask(body) {
    const { signal } = running;
    const response = await fetch('/api/pick', { method: 'POST', signal, headers: { 'content-type': 'application/json', 'x-editor-password': encodeURIComponent(sessionStorage.getItem(PASSWORD) || '') }, body: JSON.stringify({ ask: 'edit', ...body }) })
      .catch((error) => { throw error.name === 'AbortError' ? error : new Error('Hindi maabot ang AI. I-check ang internet.'); });
    const got = await response.json().catch(() => ({}));
    if (response.status === 401) { sessionStorage.removeItem(PASSWORD); $('password').value = ''; }
    if (!response.ok) throw new Error(got.error || `Hindi nakasagot ang AI (${response.status}).`);
    return { about: String(got.about || ''), cannot: String(got.cannot || ''), steps: checkSteps((got.steps || []).map((s) => ({ ...s, box: s.box?.map((v) => v * 10) }))) };
  }
  // While the AI looks, all five look around on the photo.
  async function lookAround(promise, text) {
    let done = false;
    promise.catch(() => {}).finally(() => { done = true; });
    const homes = [[22, 24], [72, 26], [48, 48], [20, 72], [76, 74]];
    for (let n = 0; !done; n++) {
      HELPERS.forEach(({ id }, i) => { state(id, 'work', 'tumitingin'); const [x, y] = homes[(i + n) % 5]; put(id, [x + ((n * 7 + i * 5) % 12) - 6, y + ((n * 5 + i * 3) % 10) - 5]); });
      now.textContent = text;
      for (let k = 0; k < 9 && !done; k++) await pause(100);
    }
    for (const { id } of HELPERS) { state(id, 'wait', 'Naghihintay'); hands.get(id).hand.classList.remove('on'); }
    return promise;
  }
  // Without the AI: what the light and the colours of the photo itself ask for.
  function measured() {
    const { light, contrast, shade, shine, vivid, warm, sharp } = app.autoOf();
    const { clip } = app.doc;
    return [{ do: 'set', bot: 'light', name: 'liwanag at contrast', clip: { light, contrast, shade, shine } }, { do: 'set', bot: 'colour', name: 'buhay at init ng kulay', clip: { vivid, warm } }, { do: 'set', bot: 'touch', name: 'talas', clip: { sharp: Math.max(clip.sharp, sharp) } }];
  }
  async function plan(text, { other = false } = {}) {
    if (running || !app.doc) return;
    const simple = !text || /^pagandahin( mo)?( ito)?[.!]*$/i.test(text);
    const ready = await passwordReady();
    if (!ready && !simple) { say('Kailangan ang password para makita ng AI ang larawan.', true); return; }
    const before = other && result ? result.steps.map(words).join(', ').slice(0, 580) : '';
    const old = result;
    await session(async (doc) => {
      const start = other && old ? old.start : doc;
      if (start !== doc) app.sketch({ ...start });
      let got;
      try {
        if (!ready) throw new Error('Walang password.');
        got = await lookAround(ask({ image: jpeg(app.pixels(640)), wish: text.slice(0, 600), before }), 'Tinitingnan ng AI ang larawan…');
      } catch (error) {
        if (!simple || error.name === 'AbortError') throw error;
        got = { about: 'Inayos ayon sa sukat ng liwanag at kulay.', cannot: '', steps: measured(), first: [`Hindi nagamit ang AI: ${error.message}`] };
      }
      halt();
      if (!got.steps.length) throw new Error(got.cannot || 'Walang nakitang babaguhin ang AI. Sabihin nang mas detalyado ang gusto mo.');
      await perform({ ...got, start, wish: text, off: new Set() });
    });
  }

  /* ---------- copy style ---------- */

  const dataOf = (c) => c.getImageData(0, 0, c.canvas.width, c.canvas.height);
  function measureTo(style) {
    const base = { ...app.doc.clip, ...plainOf([...LIGHTS, ...COLOURS]), edge: 0 };
    const { color, curve, edge } = copyStyle(style, (v) => dataOf(app.pixels(110, { clip: { ...base, color: v.color }, curve: v.curve, mix: {}, haze: 0 }, true)));
    const { all, ...casts } = curve;
    return [
      { do: 'set', bot: 'light', name: 'kapareho na ang liwanag', clip: plainOf(LIGHTS), curve: { all }, root: { haze: 0 } },
      { do: 'set', bot: 'colour', name: 'kapareho na ang kulay', clip: { ...plainOf(COLOURS), color }, curve: casts, mix: {} },
      ...(edge ? [{ do: 'edge', text: '', number: edge, color: '', style: '', box: null }] : []),
    ];
  }
  async function readExample(file) {
    let bitmap;
    try { bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' }); } catch { throw new Error('Hindi mabuksan ang larawang gagayahin. Subukan ang JPG o PNG.'); }
    const small = (most) => { const k = Math.min(1, most / Math.max(bitmap.width, bitmap.height)); const c = surface(Math.max(1, Math.round(bitmap.width * k)), Math.max(1, Math.round(bitmap.height * k))); c.imageSmoothingQuality = 'high'; c.drawImage(bitmap, 0, 0, c.canvas.width, c.canvas.height); return c; };
    const out = { style: readStyle(dataOf(small(110))), image: jpeg(small(560)), thumb: jpeg(small(110)) };
    bitmap.close();
    return out;
  }
  async function copyFrom(file) {
    const ready = await passwordReady();
    let example = null;
    await session(async (start) => {
      example = await readExample(file);
      let got = { about: 'Ginaya ang kulay at liwanag.', cannot: '', steps: [] };
      const first = [];
      try {
        if (!ready) throw new Error('walang password.');
        got = await lookAround(ask({ image: jpeg(app.pixels(560)), other: example.image, wish: wish.value.trim().slice(0, 600) }), 'Pinag-aaralan ang istilo…');
      } catch (error) {
        if (error.name === 'AbortError') throw error;
        first.push(`Kulay at liwanag lang ang nagaya. Hindi nagamit ang AI para sa disenyo: ${error.message}`);
      }
      halt();
      // Light and colour come from the measuring, whatever the AI says.
      const design = got.steps.filter((s) => !['light', 'colour'].includes(botOf(s)) && !['edge', 'grain', 'sharp', 'clean', 'crop'].includes(s.do));
      await perform({ ...got, first, start, wish: '', off: new Set(), steps: [...measureTo(example.style), ...design] });
      result.example = { style: example.style, steps: design.filter((s) => !s.box), thumb: example.thumb };
    });
    if (result?.example && result.doc === app.doc) say('Tapos na. Puwede mong i-save ang istilong ito para sa ibang larawan.');
  }
  $('likeFile').addEventListener('change', () => { const [file] = $('likeFile').files; $('likeFile').value = ''; if (file) copyFrom(file); });

  /* ---------- kept styles ---------- */

  const kept = () => { try { const list = JSON.parse(localStorage.getItem(KEPT)); return Array.isArray(list) ? list : []; } catch { return []; } };
  function store(list) { try { localStorage.setItem(KEPT, JSON.stringify(list.slice(0, MOST_KEPT))); return true; } catch { say('Puno na ang storage ng browser. Magbura muna ng ibang istilo.', true); return false; } }
  function keepStyle() {
    const d = app.doc;
    const example = result?.doc === d ? result.example : null;
    const look = { clip: { ...pickOf(d.clip, [...LIGHTS, ...COLOURS]), ...pickOf(d.clip, ['sharp', 'clean', 'edge']) }, curve: d.curve, mix: d.mix, root: { haze: d.haze, grain: d.grain, fx: d.fx, edging: d.edging } };
    const list = kept();
    const name = `Istilo ${list.reduce((n, s) => Math.max(n, Number(s.name?.match(/^Istilo (\d+)$/)?.[1]) || 0), 0) + 1}`;
    if (store([{ id: app.newId(), name, ...(example ? { thumb: example.thumb, style: example.style, steps: example.steps } : { thumb: jpeg(app.pixels(110)), look }) }, ...list])) say('Na-save ang istilo. Buksan ang ibang larawan at pindutin ito.');
    showKept();
  }
  function useStyle(s) {
    session(async (start) => {
      const zero = { all: [0, 0, 0, 0, 0], r: [0, 0, 0, 0, 0], g: [0, 0, 0, 0, 0], b: [0, 0, 0, 0, 0] };
      const { clip, curve, mix, root: own } = s.look || {};
      const { all, ...casts } = { ...zero, ...curve };
      const steps = s.look ? [
        { do: 'set', bot: 'light', name: 'liwanag', clip: pickOf(clip, LIGHTS), curve: { all }, root: { haze: own.haze || 0 } }, { do: 'set', bot: 'colour', name: 'kulay', clip: pickOf(clip, COLOURS), curve: casts, mix: mix || {} },
        { do: 'set', bot: 'touch', name: 'talas at linis', clip: pickOf(clip, ['sharp', 'clean']) }, { do: 'set', bot: 'design', name: 'gilid, epekto at border', clip: pickOf(clip, ['edge']), root: { grain: own.grain || 0, fx: own.fx || 'none', edging: own.edging || '' } },
      ] : [...measureTo(s.style), ...checkSteps(s.steps)];
      await perform({ about: `Nilagay ang ${s.name}.`, cannot: '', start, wish: '', off: new Set(), steps });
    });
  }
  function showKept() {
    styles.replaceChildren(...kept().map((s) => {
      const b = button('', () => useStyle(s));
      b.append(make('img', { src: /^data:image\/jpeg;base64,/.test(s.thumb) ? s.thumb : '', alt: '' }), s.name);
      const off = button('✕', () => { if (confirm(`Burahin ang ${s.name}?`)) { store(kept().filter((o) => o.id !== s.id)); showKept(); } }, 'off');
      off.setAttribute('aria-label', `Burahin ang ${s.name}`);
      return make('div', {}, b, off);
    }));
    styles.hidden = !styles.children.length;
  }
  showKept();
  show();
  return {
    get view() { show(); return root; },
    forget() { result = null; wish.value = ''; },
    plan, copyFrom,
  };
}
