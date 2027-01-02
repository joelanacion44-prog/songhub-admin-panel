// The panels of the photo editor: what is under each of its tabs.
import { BORDERS } from './borders.js';
import { COVERS, COVER_SHAPES } from './cover.js';
import { FILTERS } from './draw.js';
import { EXTRA } from './effects.js';
import { GRAPHICS, PLACE, WORDS } from './graphics.js';
import { LOOKS_MORE } from './looks.js';
import { GRIDS, PANES } from './multi.js';
import { BRUSHES } from './photo-brush.js';
import { drawWords, PENS, PLAIN_CLIP, SHAPES, surface } from './photo-draw.js';
import { CHANNELS, curveOf, HUES } from './photo-grade.js';
import { LAB, LAB_GROUPS, LAB_NAME, labStep } from './photo-lab.js';
import { nameOfLayer, proViews } from './photo-pro-panels.js';
import { runTool, TOOLS } from './photo-tools.js';
import { SCENES } from './scenes.js';
import { FONTS, loadFont } from './styles.js';
import { TONES } from './tone.js';

export const TABS = [
  ['ai', '5 AI', 'M5 4l9 4-4 2-2 4zM15 12l1.200 2.800L19 16l-2.800 1.200L15 20l-1.200-2.800L11 16l2.800-1.200zM18 4l.7 1.600 1.600.7-1.600.7L18 8.600l-.7-1.600-1.600-.7 1.600-.7z'],
  ['lab', '120 gamit', 'M9 3h6M10 3v6l-5 9a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-9V3M8 15h8'],
  ['adjust', 'Ilaw at kulay', 'M4 7h9M17 7h3M4 17h3M11 17h9M15 4.500v5M9 14.500v5'], ['crop', 'Crop', 'M7 3v14h14M3 7h14v14'], ['filter', 'Filter', 'M9 4a5 5 0 1 0 .01 0M15 10a5 5 0 1 0 .01 0'],
  ['touch', 'Retoke', 'M5 19l9-9M14 4l1 2 2 1-2 1-1 2-1-2-2-1 2-1zM19 12l.6 1.400L21 14l-1.400.6L19 16l-.6-1.400L17 14l1.400-.6z'], ['cut', 'Likod', 'M12 5a3.500 3.500 0 1 0 .01 0M5 20c.5-4.500 3-6.500 7-6.500s6.500 2 7 6.500M3 3h2M8 3h2M14 3h2M19 3h2'],
  ['text', 'Text', 'M5 7V5h14v2M12 5v14M9 19h6'], ['sticker', 'Sticker', 'M12 4a8 8 0 1 0 0 16c0-4 4-8 8-8a8 8 0 0 0-8-8zM9 9.500v.01M14 9.500v.01'], ['draw', 'Guhit', 'M4 20l1-4L16 5l3 3L8 19zM14 7l3 3'],
  ['fx', 'Epekto', 'M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.500 2.500M15.500 15.500L18 18M18 6l-2.500 2.500M8.500 15.500L6 18'], ['grid', 'Collage', 'M4 4h7v9H4zM13 4h7v5h-7zM13 11h7v9h-7zM4 15h7v5H4z'],
  ['size', 'Laki', 'M4 9V4h5M20 15v5h-5M4 4l6 6M20 20l-6-6'], ['layers', 'Layers', 'M12 4l8 4-8 4-8-4zM4 12l8 4 8-4M4 16l8 4 8-4'], ['select', 'Pumili', 'M4 7V4h3M11 4h3M18 4h2v3M20 11v2M4 11v2M4 17v3h3M11 20h1M13 12l7 3-3 1-1 3z'], ['tune', 'Adjustment', 'M12 4a8 8 0 1 0 0 16zM12 4a8 8 0 0 1 0 16'], ['fill', 'Fill', 'M5 5h14v14H5zM5 19L19 5'], ['style', 'Layer style', 'M6 19c4 0 3-14 8-14M7 11h7M14 13l5 6M19 13l-5 6'], ['warp', 'Liquify', 'M4 8c4-5 6 5 10 0s6 0 6 0M4 16c4-5 6 5 10 0s6 0 6 0'],
  ['past', 'Mga hakbang', 'M4 12a8 8 0 1 0 2.500-5.800L4 8.500M4 4v4.500h4.500M12 8v4.500l3 2'],
];
const LIGHT = [['light', 'Liwanag', 50, 150], ['contrast', 'Contrast', 50, 160], ['shade', 'Madidilim na bahagi', -100, 100], ['shine', 'Maliliwanag na bahagi', -100, 100]];
const COLOUR = [['color', 'Tingkad ng kulay', 0, 220], ['vivid', 'Buhay ng mahinang kulay', -100, 100], ['warm', 'Init o lamig', -100, 100], ['tint', 'Berde o rosas', -100, 100]];
const CRISP = [['sharp', 'Talas', 0, 100], ['clean', 'Linis ng butil', 0, 100], ['edge', 'Madilim na gilid', 0, 100]];
const QUICK = [
  ['HDR', { shade: 45, shine: -45, sharp: 40, vivid: 35, contrast: 106 }], ['Portrait', { clean: 38, light: 106, shade: 18, warm: 8, sharp: 12 }], ['Pagkain', { warm: 16, vivid: 45, light: 107, contrast: 108, sharp: 30 }],
  ['Tanawin', { vivid: 55, shade: 25, shine: -40, sharp: 45, contrast: 110 }], ['Kuha sa gabi', { shade: 65, clean: 55, light: 108, vivid: 20 }], ['Produkto', { light: 113, contrast: 112, sharp: 50, shine: 12, color: 106 }],
  ['Malambot', { contrast: 90, light: 107, clean: 45, color: 92 }], ['Dokumento', { color: 0, contrast: 150, light: 122, sharp: 70, shade: -20 }],
];
const NAMES = { none: 'Orihinal', vivid: 'Matingkad', cinema: 'Pelikula', warm: 'Mainit', cool: 'Malamig', mono: 'Itim at puti', noir: 'Noir', sepia: 'Sepia', faded: 'Kupas', dream: 'Panaginip', sunset: 'Dapithapon', night: 'Gabi', punch: 'Malakas', negative: 'Negatibo' };
export const LOOKS = [...Object.entries(NAMES), ...LOOKS_MORE.map(([id, name]) => [id, name])].filter(([id]) => id === 'none' || FILTERS[id]);
export const OLDER = [['vignette', 'Madilim na gilid'], ['cinema', 'Guhit ng sinehan'], ['scan', 'Lumang TV'], ['glitch', 'Glitch'], ['vhs', 'VHS'], ['grain', 'Butil ng film'], ['light', 'Tagas ng ilaw']];
const COLOURS = ['#ffffff', '#140a20', '#ff3b5c', '#ff7352', '#ffd968', '#6ddba6', '#2f9bff', '#8f93ff', '#ff8fc4'];
const EMOJI = ['😂', '😍', '🥰', '😎', '🤔', '😱', '😭', '🤩', '🥳', '😴', '🔥', '💯', '❤️', '💔', '💕', '👍', '👏', '🙏', '💪', '👀', '👉', '👇', '⬆️', '✅', '❌', '❗', '❓', '🎉', '✨', '⭐', '🌟', '💰', '🛒', '🎁', '👑', '🌸', '🌈', '☀️', '🌙', '⚡', '☕', '🍕', '🍔', '🐶', '🐱', '🦋', '🎵', '📍', '📌', '🇵🇭'];
export const WORDSTYLES = [
  ['Malinis', { font: 'Poppins', color: '#ffffff', shadow: true }], ['Thumbnail', { font: 'Anton', color: '#ffe14d', line: 16, lineColor: '#140a20', upper: true, shadow: true }], ['Komiks', { font: 'Bangers', color: '#ffffff', color2: '#ffd23f', line: 18, lineColor: '#c81e3a', angle: -5 }],
  ['Tatak', { font: 'Archivo', color: '#ffffff', back: true, backColor: '#ff3b5c', backRound: 12 }], ['Neon', { font: 'Righteous', color: '#ffffff', shadow: true, glow: true, shadowColor: '#ff3fd0' }], ['Ginto', { font: 'Playfair Display', color: '#fff1b8', color2: '#c78a1e', shadow: true }],
  ['Sulat-kamay', { font: 'Caveat', color: '#ffffff', shadow: true }], ['Hollow', { font: 'Montserrat', color: '#ffffff', hollow: true, line: 5, lineColor: '#ffffff', upper: true }], ['Papel', { font: 'Special Elite', color: '#2b2622', back: true, backColor: '#f6efdf', backRound: 0 }],
  ['Kendi', { font: 'Fredoka', color: '#ff8fc4', color2: '#8f93ff', line: 14, lineColor: '#ffffff' }], ['Retro', { font: 'Lobster', color: '#ffb347', line: 12, lineColor: '#4a1a2c', shadow: true }], ['Pixel', { font: 'Press Start 2P', color: '#6ddba6', line: 10, lineColor: '#0b2b26' }],
];
const RATIOS = [['Malaya', 'free'], ['Orihinal', 0], ['1:1', 1], ['4:5', 4 / 5], ['5:4', 5 / 4], ['3:4', 3 / 4], ['4:3', 4 / 3], ['2:3', 2 / 3], ['3:2', 3 / 2], ['9:16', 9 / 16], ['16:9', 16 / 9]];
const SIZES = [
  ['Kasya sa larawan', 0, 0], ['Facebook at Instagram post', 1080, 1080], ['Patayong post', 1080, 1350], ['Story, Reels, TikTok', 1080, 1920], ['YouTube thumbnail', 1280, 720], ['Facebook cover', 1640, 624], ['YouTube banner', 2560, 1440], ['Profile picture', 800, 800],
  ['ID, 2 × 2 in', 1200, 1200], ['ID, 1 × 1 in', 600, 600], ['Passport, 35 × 45 mm', 827, 1063], ['Poster, A4', 2480, 3508], ['A4 na pahiga', 3508, 2480], ['Full HD', 1920, 1080],
];
export const BLENDS = [['', 'Karaniwan'], ['multiply', 'Padilimin'], ['screen', 'Paliwanagin'], ['overlay', 'Overlay'], ['soft-light', 'Malambot'], ['color', 'Kulay lang'], ['difference', 'Baligtad'], ['darken', 'Darken'], ['color-burn', 'Color burn'], ['lighten', 'Lighten'], ['color-dodge', 'Color dodge'], ['hard-light', 'Hard light'], ['exclusion', 'Exclusion'], ['hue', 'Hue'], ['saturation', 'Saturation'], ['luminosity', 'Luminosity']];
const FRAMES = [['none', 'Buo'], ['rounded', 'Bilugang kanto'], ['circle', 'Bilog'], ['square', 'Parisukat'], ['heart', 'Puso'], ['star', 'Bituin'], ['hexagon', 'Heksagono'], ['diamond', 'Diyamante']];

// for the search
export { QUICK as FAST }; export const SLIDERS = [...LIGHT, ...COLOUR, ...CRISP].map(([, name]) => name); export const SHAPE_SIZES = SIZES;
export function createPanels(home, app) {
  const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids.filter((k) => k !== null && k !== undefined && k !== false)); return n; };
  const button = (text, run, on) => { const b = el('button', { type: 'button', textContent: text }); if (on !== undefined) b.setAttribute('aria-pressed', String(Boolean(on))); b.addEventListener('click', run); return b; };
  const title = (text) => el('h3', { textContent: text });
  const note = (text) => el('p', { textContent: text });
  const row = (...kids) => el('div', { className: 'strip-row' }, ...kids);
  // live(value) while it moves; done() when it is let go. A double press brings back the usual value.
  function slider(name, value, [min, max, usual = 0], live, done = () => app.put(), step = 1) {
    const out = el('output', { textContent: Math.round(value * 10) / 10 });
    const input = el('input', { type: 'range', min, max, step, value });
    input.setAttribute('aria-label', name);
    const plain = button('↺', (e) => { e.preventDefault(); input.value = usual; out.textContent = input.value; plain.hidden = true; live(usual); done(); });
    plain.className = 'plain'; plain.hidden = Number(value) === usual; plain.title = 'Ibalik sa dati'; plain.setAttribute('aria-label', `Ibalik sa dati: ${name}`);
    const fill = () => input.style.setProperty('--part', `${((input.value - min) / (max - min)) * 100}%`); fill();
    input.addEventListener('input', () => { out.textContent = input.value; plain.hidden = Number(input.value) === usual; fill(); live(Number(input.value)); });
    input.addEventListener('change', done);
    input.addEventListener('dblclick', () => plain.click());
    return el('div', { className: 'slide' }, el('span', { textContent: name }), plain, out, input);
  }
  function colours(name, value, set, extra) {
    const input = el('input', { type: 'color', value: /^#[0-9a-f]{6}$/i.test(value) ? value : '#ffffff' });
    input.setAttribute('aria-label', name);
    input.addEventListener('input', () => set(input.value, false));
    input.addEventListener('change', () => set(input.value, true));
    const dots = COLOURS.map((c) => { const b = button('', () => set(c, true), c === value); b.style.background = c; b.setAttribute('aria-label', c); return b; });
    const pick = button('Kunin sa larawan', () => app.pickColour((c) => set(c, true)));
    pick.className = 'pick';
    return el('div', { className: 'swatches' }, el('span', { textContent: name }), extra, ...dots, input, pick);
  }
  const check = (name, value, set) => { const input = el('input', { type: 'checkbox', checked: Boolean(value) }); input.addEventListener('change', () => set(input.checked)); return el('label', { className: 'check' }, input, name); };
  function select(name, value, options, set) { const s = el('select', {}, ...options.map(([id, text]) => new Option(text, id, false, id === value))); s.setAttribute('aria-label', name); s.addEventListener('change', () => set(s.value)); return el('label', {}, name, s); }

  // Buttons with a picture of what they do. The pictures are drawn a few at a time, so that the page stays quick.
  let queue = [];
  let working = 0;
  function work() {
    working = 0;
    const until = performance.now() + 14;
    while (queue.length && performance.now() < until) { const [canvas, paint] = queue.shift(); if (canvas.isConnected) { try { const from = paint(); Object.assign(canvas, { width: from.width, height: from.height }); canvas.getContext('2d').drawImage(from, 0, 0); } catch (error) { console.warn('thumb', error); } } }
    if (queue.length) working = requestAnimationFrame(work);
  }
  function tiles(list, now, paint, choose) {
    return el('div', { className: 'tiles' }, ...list.map(([id, name]) => {
      const canvas = el('canvas', { width: 1, height: 1 });
      queue.push([canvas, () => paint(id)]);
      const b = button('', () => choose(id), Array.isArray(now) ? now.includes(id) : id === now);
      b.append(canvas, name);
      return b;
    }));
  }
  const words = (list, now, choose) => el('div', { className: 'tiles plain' }, ...list.map(([id, name]) => button(name, () => choose(id), now === undefined ? undefined : id === now)));

  const clipSlider = ([id, name, min, max]) => slider(name, app.doc.clip[id], [min, max, PLAIN_CLIP[id]], (v) => app.sketch({ clip: { ...app.doc.clip, [id]: v } }));
  const setClip = (patch) => app.put({ clip: { ...app.doc.clip, ...patch } });
  const doc = () => app.doc;
  let hue = 'red';
  let channel = 'all';
  let part = { fx: 'fx', sticker: 'emoji', cut: 'remove', adjust: 'light', text: 'style' };
  const parts = (key, list) => row(...list.map(([id, name]) => button(name, () => { part = { ...part, [key]: id }; app.choose(app.chosen); }, part[key] === id)));

  /* ---------- the tabs ---------- */

  let group = 'light';
  let looking = ''; // what is typed in the search
  let written = ''; // the name or title for the tools that write
  let worn = ''; // the effect on the photo whose settings are shown
  let open = ''; // the tool whose choices are shown
  const steps = () => doc().lab || [];
  const setStep = (i, patch, done = true) => app[done ? 'put' : 'sketch']({ lab: steps().map((s, n) => (n === i ? { ...s, ...patch } : s)) });
  function toggle(id) {
    const now = steps();
    if (now.some((s) => s.id === id)) { app.put({ lab: now.filter((s) => s.id !== id) }); return; }
    if (now.length >= 8) { app.say('Walo ang pinakamarami. Mag-alis muna ng isa.', true); return; }
    worn = id;
    app.put({ lab: [...now, labStep(id)] });
  }
  async function press(tool, option) {
    if (tool.options && !option) { open = open === tool.id ? '' : tool.id; app.choose(app.chosen); return; }
    open = '';
    app.say(`${tool.name}…`);
    try { const text = await runTool(app, tool.id, written, option); app.say(text || '', Boolean(text)); } catch (error) { console.warn(error); app.say('Hindi natapos. Isara ang ibang app at subukan ulit.', true); }
  }
  // Every effect that lies on the photo, with what can be changed of it.
  const step = (s, i) => {
    const own = LAB.find((l) => l.id === s.id) || {};
    const out = el('div', { className: 'worn' }, slider(LAB_NAME(s.id), s.power, [0, 100, own.power || 100], (v) => setStep(i, { power: v }, false)));
    const tools = row(
      own.at && button('Ilipat ang gitna', () => app.pickPlace((at) => setStep(i, { at }))),
      i > 0 && button('Mauna', () => { const next = [...steps()]; [next[i - 1], next[i]] = [next[i], next[i - 1]]; app.put({ lab: next }); }),
      button('Alisin', () => app.put({ lab: steps().filter((_, n) => n !== i) })), button('Ibang ayos', () => app.put({ moment: Math.round((((doc().moment + 0.77) % 9) + 0.4) * 100) / 100 })),
    );
    if (own.k) out.append(row(...own.k.map((name, k) => button(name, () => setStep(i, { k }), (s.k || 0) === k))));
    if (own.u) out.append(colours('Kulay', s.color, (color, done) => setStep(i, { color }, done)));
    out.append(tools);
    return out;
  };

  const VIEWS = {
    ai: () => [app.helpers.view],
    lab() {
      const now = steps();
      const found = now.findIndex((s) => s.id === worn);
      const at = found < 0 ? now.length - 1 : found;
      const results = el('div');
      const plain = (text) => text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
      const effects = (list) => tiles(list.map((l) => [l.id, l.name]), now.map((s) => s.id), (id) => app.thumb({ lab: [labStep(id)] }), toggle);
      const tools = (list) => el('div', { className: 'jobs' }, ...list.flatMap((t) => {
        const b = button('', () => press(t), t.options ? open === t.id : undefined);
        b.append(el('strong', { textContent: t.name }), el('small', { textContent: t.about }));
        return [b, t.options && open === t.id ? row(...t.options.map(([id, name]) => button(name, () => press(t, id)))) : null].filter(Boolean);
      }));
      const fill = () => {
        queue = [];
        const wish = plain(looking).trim();
        if (wish) {
          const fits = (text) => wish.split(/\s+/).every((w) => plain(text).includes(w));
          const [a, b] = [LAB.filter((l) => fits(`${l.name} ${l.id} ${LAB_GROUPS.find(([id]) => id === l.group)[1]}`)), TOOLS.filter((t) => fits(`${t.name} ${t.about}`))];
          results.replaceChildren(...[b.length && tools(b), a.length && effects(a), !a.length && !b.length && note('Walang ganyan. Subukan ang ibang salita, gaya ng ilaw, tubig o papel.')].filter(Boolean));
        } else {
          const chips = row(...[['tools', 'Isang pindot'], ...LAB_GROUPS].map(([id, name]) => button(name, () => { group = id; app.choose(app.chosen); }, id === group)));
          chips.classList.add('chips');
          const name = el('input', { type: 'text', value: written, maxLength: 40, placeholder: 'Pangalan o pamagat na isusulat' });
          name.setAttribute('aria-label', 'Pangalan o pamagat');
          name.addEventListener('input', () => { written = name.value; });
          results.replaceChildren(chips, ...(group === 'tools' ? [name, tools(TOOLS)] : [effects(LAB.filter((l) => l.group === group))]));
        }
        if (queue.length && !working) working = requestAnimationFrame(work);
      };
      const search = el('input', { type: 'search', value: looking, placeholder: 'Maghanap sa 120' });
      search.setAttribute('aria-label', 'Maghanap ng gamit');
      search.addEventListener('input', () => { looking = search.value; fill(); });
      fill();
      return [
        now.length > 1 && row(...now.map((s) => button(LAB_NAME(s.id), () => { worn = s.id; app.choose(app.chosen); }, s === now[at])), button('Alisin lahat', () => app.put({ lab: [] }))),
        now.length > 0 && step(now[at], at),
        search, results,
      ];
    },
    adjust() {
      const out = [
        row(button('Awtomatikong ayos', () => setClip(app.autoOf())), ...QUICK.map(([name, patch]) => button(name, () => setClip({ ...Object.fromEntries([...LIGHT, ...COLOUR, ...CRISP].map(([id]) => [id, PLAIN_CLIP[id]])), ...patch }))), button('Ibalik sa dati', () => app.put({ mix: {}, curve: {}, grain: 0, haze: 0, clip: { ...doc().clip, ...Object.fromEntries([...LIGHT, ...COLOUR, ...CRISP].map(([id]) => [id, PLAIN_CLIP[id]])) } }))),
        parts('adjust', [['light', 'Liwanag'], ['colour', 'Kulay'], ['crisp', 'Linaw'], ['mix', 'Bawat kulay'], ['curve', 'Curves']]),
      ];
      if (part.adjust === 'light') out.push(...LIGHT.map(clipSlider), slider('Ulap o linaw ng hangin', doc().haze, [-100, 100], (v) => app.sketch({ haze: v })));
      if (part.adjust === 'colour') out.push(...COLOUR.map(clipSlider));
      if (part.adjust === 'crisp') out.push(...CRISP.map(clipSlider), slider('Butil ng film', doc().grain, [0, 100], (v) => app.sketch({ grain: v })));
      if (part.adjust === 'mix') {
        const now = doc().mix[hue] || [0, 0, 0];
        out.push(row(...HUES.map(([id, name]) => button(name, () => { hue = id; app.choose(app.chosen); }, id === hue))), ...['Kulay', 'Tingkad', 'Liwanag'].map((name, i) => slider(name, now[i], [-100, 100], (v) => { const next = [...(doc().mix[hue] || [0, 0, 0])]; next[i] = v; app.sketch({ mix: { ...doc().mix, [hue]: next } }); })));
      }
      if (part.adjust === 'curve') {
        const curve = el('canvas', { id: 'curve', width: 320, height: 160 });
        const show = () => {
          const c = curve.getContext('2d');
          c.clearRect(0, 0, 320, 160);
          c.strokeStyle = '#45414b';
          for (const x of [80, 160, 240]) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, 160); c.stroke(); }
          for (const [id, colour] of [['r', '#ff6b81'], ['g', '#6ddba6'], ['b', '#6bb4ff'], ['all', '#ffffff']]) {
            c.strokeStyle = colour;
            c.lineWidth = id === channel ? 3 : 1;
            c.beginPath();
            curveOf(doc().curve[id]).forEach((v, i) => c.lineTo((i / 255) * 320, 158 - (v / 255) * 156));
            c.stroke();
          }
        };
        const now = doc().curve[channel] || [0, 0, 0, 0, 0];
        out.push(row(...CHANNELS.map(([id, name]) => button(name, () => { channel = id; app.choose(app.chosen); }, id === channel))), curve, ...['Itim', 'Madilim', 'Gitna', 'Maliwanag', 'Puti'].map((name, i) => slider(name, now[i], [-25, 25], (v) => { const next = [...(doc().curve[channel] || [0, 0, 0, 0, 0])]; next[i] = v; app.sketch({ curve: { ...doc().curve, [channel]: next } }); show(); })));
        show();
      }
      return out;
    },
    crop() {
      const { g, ratio } = app.crop;
      const [w, h] = [app.pics.get(doc().pic).w, app.pics.get(doc().pic).h];
      const turn = (patch) => { app.setCrop({ g: { ...app.crop.g, ...patch }, ...('turn' in patch && { rect: { x: 0, y: 0, w: 1, h: 1 }, ratio: 'free' }) }); app.choose(''); };
      const slide = (name, id, most) => slider(name, g[id], [-most, most], (v) => app.setCrop({ g: { ...app.crop.g, [id]: v } }), () => {}, id === 'angle' ? 0.5 : 1);
      return [
        row(...RATIOS.map(([name, r]) => { const value = r === 0 ? (g.turn % 2 ? h / w : w / h) : r; return button(name, () => { app.cropTo(value); app.choose(''); }, ratio === value); })),
        row(button('Ikot pakaliwa', () => turn({ turn: (g.turn + 3) % 4 })), button('Ikot pakanan', () => turn({ turn: (g.turn + 1) % 4 })), button('Baligtarin pahiga', () => turn({ flipX: !g.flipX }), g.flipX), button('Baligtarin patayo', () => turn({ flipY: !g.flipY }), g.flipY)),
        slide('Ituwid', 'angle', 45), slide('Nakasandal na gusali', 'tallness', 40), slide('Tagilid na gilid', 'wideness', 40),
        row(Object.assign(button('Gamitin ang crop', () => { if (!app.keepCrop()) app.say('Wala pang binago sa crop.'); app.go('adjust'); }), { className: 'primary' }), button('Ulitin', () => { app.startCrop(); app.render(); app.choose(''); })),
      ];
    },
    filter() {
      const { clip } = doc();
      return [
        clip.look !== 'none' && slider('Lakas ng filter', clip.lookPower, [0, 100, 100], (v) => app.sketch({ clip: { ...doc().clip, lookPower: v } })),
        tiles(LOOKS, clip.look, (id) => app.thumb({}, { look: id, lookPower: 100 }), (id) => setClip({ look: id, lookPower: 100 })),
        title('Kulay ng dilim at liwanag'),
        clip.tone !== 'none' && slider('Lakas', clip.tonePower, [0, 100, 60], (v) => app.sketch({ clip: { ...doc().clip, tonePower: v } })),
        tiles(TONES, clip.tone, (id) => app.thumb({}, { tone: id }), (id) => setClip({ tone: id })),
      ];
    },
    touch() {
      const { brush } = app;
      const now = BRUSHES.find(([id]) => id === brush?.kind);
      return [
        now && note(now[2]),
        now && slider('Laki ng brush', brush.size, [1, 40, 8], (v) => { app.brush.size = v; }, () => {}, 0.5),
        now && !['heal', 'red', 'mosaic'].includes(now[0]) && slider('Lakas', brush.power, [5, 100, 60], (v) => { app.brush.power = v; }, () => {}),
        now?.[0] === 'clone' && brush.source && row(button('Pumili ulit ng kukuhanan', () => app.setBrush({ ...brush, source: null, offset: null }))),
        words(BRUSHES, brush?.kind || '', (id) => app.setBrush(id === app.brush?.kind ? null : { kind: id, size: app.brush?.size || (id === 'red' ? 4 : 7), power: 60 })),
        !now && note('Pumili ng brush, tapos pahiran ang larawan. Dalawang daliri ang pang-zoom.'),
        title('Itago o ituro ang isang bahagi'),
        words(COVERS, undefined, (mode) => app.addLayer({ type: 'cover', mode, shape: 'oval', size: 32, tall: 1, power: 70, color: '#140a20' })),
        ...layerOf('cover'),
      ];
    },
    cut() {
      const { brush } = app;
      const { clip, mask } = doc();
      const kinds = [['rub', 'Pambura'], ['back', 'Ibalik ang nabura'], ['wand', 'Isang kulay']];
      const fill = async (patch) => {
        if (!doc().mask && patch.fill !== 'clear') { const id = app.pics.get(doc().pic).clear ? '' : await app.removePerson(); if (id) { app.put({ mask: id, clip: { ...doc().clip, ...patch } }); return; } if (!app.pics.get(doc().pic).clear) return; }
        setClip(patch);
      };
      const out = [parts('cut', [['remove', 'Alisin'], ['fill', 'Bagong likod'], ['scene', 'Mga lugar'], ['shape', 'Hugis']])];
      if (part.cut === 'remove') {
        out.push(
          row(Object.assign(button('Alisin ang likod ng tao', async () => { const id = await app.removePerson(); if (id) app.put({ mask: id, clip: { ...doc().clip, fill: 'clear' } }); }), { className: 'primary' }), mask && button('Ibalik ang likod', () => app.put({ mask: '', clip: { ...doc().clip, fill: 'clear', rim: '' } }))),
          note('Tao ang kayang hanapin ng AI. Sa bagay o hayop, pindutin ang Isang kulay at ang likod, o burahin gamit ang daliri.'),
          row(...kinds.map(([id, name]) => button(name, () => app.setBrush(app.brush?.kind === id ? null : { kind: id, size: 6, power: 20 }), brush?.kind === id))),
        );
        if (brush && brush.kind !== 'wand') out.push(slider('Laki', brush.size, [0.5, 40, 6], (v) => { app.brush.size = v; }, () => {}, 0.5));
        if (brush?.kind === 'wand') out.push(slider('Lawak ng magkakatulad na kulay', brush.power, [1, 100, 20], (v) => { app.brush.power = v; }, () => {}), note('Pindutin ang kulay na aalisin sa larawan.'));
        if (mask) out.push(colours('Guhit sa paligid', clip.rim, (c, done) => app[done ? 'put' : 'sketch']({ clip: { ...doc().clip, rim: c } }), button('Wala', () => setClip({ rim: '' }), !clip.rim)));
        if (mask) out[out.length - 1].querySelector('button').className = 'pick';
      }
      if (part.cut === 'fill') {
        out.push(
          words([['clear', 'Walang likod'], ['same:soft', 'Malabong likod'], ['same:gray', 'Itim at puting likod'], ['same:dark', 'Madilim na likod'], ['same:hue', 'Ibang kulay ng likod'], ['same:pixel', 'Pixel na likod']], clip.fill, (id) => fill({ fill: id })),
          colours('Isang kulay', clip.fill === 'color' ? clip.fillColor : '', (c, done) => { if (done) fill({ fill: 'color', fillColor: c }); else if (doc().mask) app.sketch({ clip: { ...doc().clip, fill: 'color', fillColor: c } }); }),
          row(button('Sariling larawan sa likod', () => app.addPictures(null, async (pic) => { app.sketch({ back: pic }); await fill({ fill: 'image' }); }))),
        );
      }
      if (part.cut === 'scene') out.push(tiles(SCENES.map(([id, name]) => [`scene:${id}`, name]), clip.fill, (id) => app.thumb({ mask: doc().mask }, { fill: id }), (id) => fill({ fill: id })));
      if (part.cut === 'shape') {
        out.push(
          tiles([['none', 'Buo'], ['circle', 'Bilog'], ['rounded', 'Bilugang kanto'], ['square', 'Parisukat'], ['heart', 'Puso'], ['star', 'Bituin'], ['diamond', 'Diyamante'], ['triangle', 'Tatsulok'], ['hexagon', 'Heksagono'], ['wide', 'Malapad'], ['tall', 'Makitid']], clip.mask, (id) => app.thumb({}, { mask: id, maskSize: 85, fill: 'color', fillColor: '#2d2a31' }), (id) => setClip({ mask: id, maskSize: 90 })),
          clip.mask !== 'none' && slider('Laki ng hugis', clip.maskSize, [20, 160, 90], (v) => app.sketch({ clip: { ...doc().clip, maskSize: v } })),
          clip.mask !== 'none' && slider('Lambot ng gilid', clip.maskSoft, [0, 100], (v) => app.sketch({ clip: { ...doc().clip, maskSoft: v } })),
        );
      }
      return out;
    },
    text() {
      const l = app.layer();
      const add = (style = WORDSTYLES[0][1]) => app.addLayer({ type: 'text', text: 'Isulat dito', size: 11, font: 'Poppins', color: '#ffffff', ...style });
      if (l?.type !== 'text' && l?.type !== 'graphic') {
        return [
          row(Object.assign(button('Magdagdag ng text', () => add()), { className: 'primary' })),
          title('May istilo na'), tiles(WORDSTYLES.map(([name]) => [name, name]), '', styleSample, (name) => add(WORDSTYLES.find(([n]) => n === name)[1])),
          title('Graphics'), words(GRAPHICS.filter(([id]) => WORDS[id] || !['kinetic', 'count'].includes(id)), undefined, (kind) => app.addLayer({ type: 'graphic', kind, text: WORDS[kind] || { list: 'Una\nPangalawa\nPangatlo', bars: 'Lunes 40\nMartes 65\nMiyerkules 90', lower: 'Pangalan\nTrabaho', quote: 'Isulat ang kasabihan dito' }[kind] || 'Isulat dito', y: PLACE[kind] || 50, size: 9, color: '#ffffff', accent: '#ffd968', font: 'Archivo' })),
        ];
      }
      const input = el('textarea', { value: l.text, rows: 2 });
      input.setAttribute('aria-label', 'Isusulat');
      input.addEventListener('input', () => app.setLayer({ text: input.value }, false));
      input.addEventListener('change', () => app.setLayer({ text: input.value }));
      const live = (id) => (v) => app.setLayer({ [id]: v }, false);
      const font = select('Font', l.font, Object.keys(FONTS).map((f) => [f, f]), (f) => { app.setLayer({ font: f }); loadFont(f).then(app.render); });
      const colour = (name, id, extra) => colours(name, l[id], (c, done) => app.setLayer({ [id]: c }, done), extra);
      if (l.type === 'graphic') return [input, note('Bawat linya ay isang bahagi.'), font, slider('Laki', l.size, [3, 40, 9], live('size'), undefined, 0.5), colour('Kulay', 'color'), colour('Pangalawang kulay', 'accent'), ...common(l)];
      const none = (id, name) => { const b = button(name, () => app.setLayer({ [id]: '' }), !l[id]); b.className = 'pick'; return b; };
      return [
        input, parts('text', [['style', 'Istilo'], ['colour', 'Kulay'], ['shape', 'Hugis'], ['more', 'Iba pa']]),
        ...(part.text === 'style' ? [font, slider('Laki', l.size, [2, 60, 11], live('size'), undefined, 0.5), tiles(WORDSTYLES.map(([name]) => [name, name]), '', styleSample, (name) => { const style = WORDSTYLES.find(([n]) => n === name)[1]; app.setLayer({ color2: '', line: 0, back: false, shadow: false, glow: false, shadowColor: '', hollow: false, upper: false, ...style }); loadFont(style.font).then(app.render); })] : []),
        ...(part.text === 'colour' ? [
          colour('Kulay', 'color'), colour('Pangalawang kulay, pababa', 'color2', none('color2', 'Wala')),
          slider('Kapal ng guhit', l.line || 0, [0, 40], live('line')), l.line ? colour('Kulay ng guhit', 'lineColor') : null,
          row(button('Anino', () => app.setLayer({ shadow: !l.shadow, glow: false, shadowColor: '' }), l.shadow && !l.glow), button('Ilaw', () => app.setLayer({ shadow: !l.glow, glow: !l.glow, shadowColor: l.shadowColor || '#ff3fd0' }), l.glow), button('Kahon', () => app.setLayer({ back: !l.back }), l.back), button('Walang laman', () => app.setLayer({ hollow: !l.hollow, line: l.line || 5, lineColor: l.lineColor || l.color }), l.hollow)),
          l.glow ? colour('Kulay ng ilaw', 'shadowColor') : null, l.back ? colour('Kulay ng kahon', 'backColor') : null, l.back ? slider('Bilog ng kahon', l.backRound ?? 25, [0, 80, 25], live('backRound')) : null,
        ] : []),
        ...(part.text === 'shape' ? [slider('Kurba', l.curve || 0, [-100, 100], live('curve')), slider('Pagitan ng letra', l.space || 0, [-10, 80], live('space')), slider('Pagitan ng linya', l.lead || 115, [70, 220, 115], live('lead')), slider('Lapad', l.room || 90, [15, 140, 90], live('room')), row(...[['left', 'Kaliwa'], ['', 'Gitna'], ['right', 'Kanan']].map(([id, name]) => button(name, () => app.setLayer({ align: id }), (l.align || '') === id)), button('MALALAKI', () => app.setLayer({ upper: !l.upper }), l.upper))] : []),
        ...(part.text === 'more' ? common(l) : []),
      ];
    },
    sticker() {
      const own = el('input', { type: 'text', placeholder: 'I-paste ang ibang emoji', maxLength: 12 });
      own.setAttribute('aria-label', 'Ibang emoji');
      const emoji = (text) => app.addLayer({ type: 'emoji', text, size: 22, shadow: true });
      own.addEventListener('change', () => { if (own.value.trim()) emoji(own.value.trim()); });
      const out = [...layerOf('emoji', 'shape', 'image'), parts('sticker', [['emoji', 'Emoji'], ['shape', 'Hugis'], ['image', 'Larawan']])];
      if (part.sticker === 'emoji') { const box = words(EMOJI.map((e) => [e, e]), undefined, emoji); box.className = 'tiles emoji'; out.push(box, own); }
      if (part.sticker === 'shape') out.push(words(SHAPES, undefined, (shape) => app.addLayer({ type: 'shape', shape, size: 35, tall: 1, color: '#ff7352', line: ['line', 'arrow'].includes(shape) ? 1.6 : 0, lineColor: '#ffffff' })));
      if (part.sticker === 'image') out.push(row(Object.assign(button('Magdagdag ng larawan', () => app.addPictures(null)), { className: 'primary' })), note('Logo, ibang tao, o kahit anong larawan. Puwede mong alisin ang likod nito.'));
      return out;
    },
    draw() {
      const b = app.brush?.kind === 'draw' ? app.brush : null;
      const set = (patch) => app.setBrush({ kind: 'draw', pen: 'pen', color: '#ff3b5c', size: 6, ...b, ...patch });
      return [
        words(PENS, b?.pen || '', (pen) => (pen === b?.pen ? app.setBrush(null) : set({ pen }))),
        b ? slider('Kapal', b.size, [1, 60, 6], (v) => { app.brush.size = v; }, () => {}) : note('Pumili ng panulat, tapos gumuhit sa larawan. Dalawang daliri ang pang-zoom.'),
        b && b.pen !== 'rub' && colours('Kulay', b.color, (color, done) => { if (done) set({ color }); }),
        doc().layers.some((l) => l.type === 'draw') && row(button('Burahin lahat ng guhit', () => app.put({ layers: doc().layers.filter((l) => l.type !== 'draw') }))),
      ];
    },
    fx() {
      const d = doc();
      const out = [parts('fx', [['fx', 'Epekto'], ['multi', 'Paulit-ulit'], ['edging', 'Border']])];
      if (part.fx !== 'edging' && (d.fx !== 'none' || d.multi !== 'none')) out.push(row(button('Ibang ayos', () => app.put({ moment: Math.round((((d.moment + 0.77) % 9) + 0.4) * 100) / 100 }))));
      if (part.fx === 'fx') out.push(tiles([['none', 'Wala'], ...OLDER, ...EXTRA], d.fx, (id) => app.thumb({ fx: id }), (id) => app.put({ fx: id })));
      if (part.fx === 'multi') out.push(tiles([['none', 'Wala'], ...PANES.map(([id, name]) => [id, name])], d.multi, (id) => app.thumb({ multi: id }), (id) => app.put({ multi: id })));
      if (part.fx === 'edging') out.push(tiles([['', 'Wala'], ...BORDERS.map(([id, name]) => [id, name])], d.edging, (id) => app.thumb({ edging: id }), (id) => app.put({ edging: id })));
      return out;
    },
    grid() {
      const { grid, size } = doc();
      const list = GRIDS.filter((g) => g.cells && g.id !== 'gBefore');
      const paint = (id) => {
        const c = surface(100, 100);
        const g = list.find((x) => x.id === id);
        c.fillStyle = '#0b0a0c';
        c.fillRect(0, 0, 100, 100);
        [g.main, ...g.cells].forEach(([x, y, w, h], i) => { c.fillStyle = i ? '#bcb6bf' : '#ff7352'; c.fillRect(x * 0.92 + 5.5, y * 0.92 + 5.5, w * 0.92 - 3, h * 0.92 - 3); });
        return c.canvas;
      };
      const fillCells = () => app.addPictures(null, (pic) => {
        const now = doc().grid;
        const places = list.find((g) => g.id === now.id).cells.length;
        const cells = Array.from({ length: places }, (_, i) => now.cells?.[i] || null);
        const picked = app.chosen.startsWith('cell:') ? Number(app.chosen.slice(5)) - 1 : -1;
        const to = picked >= 0 ? picked : cells.findIndex((c) => !c?.pic);
        if (picked === -1 && app.chosen === 'cell:0') { app.put({ pic, mask: '' }); app.choose(''); return; }
        if (to < 0) { app.say('Puno na ang collage.'); return; }
        cells[to] = { pic, zoom: 1, x: 0, y: 0 };
        app.put({ grid: { ...now, cells } });
        app.choose('');
      });
      const cell = grid && app.chosen.startsWith('cell:') ? Number(app.chosen.slice(5)) : -1;
      return [
        grid && row(Object.assign(button(cell >= 0 ? 'Palitan ang larawan dito' : 'Magdagdag ng mga larawan', fillCells), { className: 'primary' }), button('Alisin ang collage', () => app.put({ grid: null, size: null }))),
        grid && note('Pindutin ang isang kahon para pumili. Hilahin para ilipat ang laman, dalawang daliri para palakihin.'),
        cell >= 0 && slider('Laki ng larawan sa kahon', app.cellOf(cell).zoom || 1, [1, 5, 1], (v) => app.setCell(cell, { zoom: v }), undefined, 0.05),
        tiles(list.map((g) => [g.id, g.name.replace('video', 'larawan').replace(/^Reaction, ako sa /, 'Malaki at maliit, ')]), grid?.id || '', paint, (id) => app.put({ grid: { gap: 2, round: 0, color: '#ffffff', ...grid, id }, size: size || { w: 1500, h: 1500 }, multi: 'none' })),
        grid && slider('Pagitan', grid.gap, [0, 10, 2], (v) => app.sketch({ grid: { ...doc().grid, gap: v } }), undefined, 0.5), grid && slider('Bilog ng kanto', grid.round, [0, 50], (v) => app.sketch({ grid: { ...doc().grid, round: v } })),
        grid && colours('Kulay ng pagitan', grid.color, (c, done) => app[done ? 'put' : 'sketch']({ grid: { ...doc().grid, color: c } })),
      ];
    },
    size() {
      const { size, clip } = doc();
      const [w, h] = app.size();
      const wide = el('input', { type: 'number', min: 16, max: 6000, value: w, inputMode: 'numeric' });
      const high = el('input', { type: 'number', min: 16, max: 6000, value: h, inputMode: 'numeric' });
      const use = (nw, nh) => app.put({ size: nw ? { w: nw, h: nh } : doc().grid ? { w: 1500, h: 1500 } : null, clip: { ...doc().clip, zoom: 1, x: 0, y: 0, ...(!nw && { fit: 'cover', fill: doc().clip.fill === 'blur' ? 'clear' : doc().clip.fill }) } });
      const own = el('div', { className: 'row' }, el('label', {}, 'Lapad', wide), el('label', {}, 'Taas', high));
      const live = (id) => (v) => app.sketch({ clip: { ...doc().clip, [id]: v } });
      return [
        words(SIZES.map(([name, a, b], i) => [i, a ? `${name}` : name]), size ? SIZES.findIndex(([, a, b]) => a === size.w && b === size.h) : 0, (i) => use(SIZES[i][1], SIZES[i][2])),
        own, row(button('Gamitin ang sukat', () => { const [a, b] = [wide, high].map((n) => Math.round(Math.min(6000, Math.max(16, Number(n.value) || 0)))); use(a, b); })),
        size && !doc().grid && title('Larawan sa loob'),
        size && !doc().grid && row(button('Punuin', () => setClip({ fit: 'cover' }), clip.fit === 'cover'), button('Kita lahat, malabong gilid', () => setClip({ fit: 'blur', fill: 'blur' }), clip.fit === 'blur' && clip.fill === 'blur'), button('Kita lahat, may kulay', () => setClip({ fit: 'blur', fill: 'color', fillColor: clip.fillColor }), clip.fit === 'blur' && clip.fill === 'color')),
        size && !doc().grid && clip.fill === 'color' && colours('Kulay ng gilid', clip.fillColor, (c, done) => app[done ? 'put' : 'sketch']({ clip: { ...doc().clip, fillColor: c } })),
        ...(size && !doc().grid ? [slider('Laki', clip.zoom, [0.2, 4, 1], live('zoom'), undefined, 0.05), slider('Pakaliwa o pakanan', clip.x, [-100, 100], live('x')), slider('Pataas o pababa', clip.y, [-100, 100], live('y'))] : []),
      ];
    },
    past() {
      const { many, at } = app.steps();
      if (many < 2) return [note('Wala ka pang binabago. Lalabas dito ang bawat hakbang, para makabalik ka kahit kailan.')];
      const list = Array.from({ length: many }, (_, i) => [i, i ? `Hakbang ${i}` : 'Simula']).reverse().slice(0, 24);
      return [note('Pindutin ang hakbang na gusto mong balikan. Nandoon pa rin ang mga sumunod hangga’t wala kang binabago.'), tiles(list, at, (i) => app.stepThumb(i), (i) => app.goStep(i))];
    },
    layers() {
      const { layers } = doc();
      if (!layers.length) return [note('Wala pang layer. Lumalabas dito ang text, sticker, guhit at idinagdag na larawan.')];
      const list = el('ul', { id: 'layers' }, ...layers.map((l, i) => {
        const move = (by) => { const next = [...layers]; next.splice(i, 1); next.splice(i + by, 0, l); app.put({ layers: next }); };
        const small = (text, name, run, off) => { const b = button(text, run); b.setAttribute('aria-label', name); b.title = name; b.disabled = Boolean(off); return b; };
        return el('li', { className: l.id === app.chosen ? 'on' : '' }, button(nameOf(l), () => app.choose(l.id)), small('↑', 'Iharap', () => move(1), i === layers.length - 1), small('↓', 'Ilikod', () => move(-1), i === 0), small(l.hidden ? '◌' : '●', l.hidden ? 'Ipakita' : 'Itago', () => app.put({ layers: layers.map((o) => (o === l ? { ...o, hidden: !o.hidden } : o)) })), small('✕', 'Alisin', () => app.removeLayer(l.id)));
      }).reverse());
      list.style.padding = 0;
      list.style.listStyle = 'none';
      const l = app.layer();
      return [list, ...(l ? [title(nameOf(l)), ...common(l)] : [note('Pindutin ang pangalan ng layer para baguhin ito.')])];
    },
  };
  const nameOf = (l) => (['adjust', 'fill'].includes(l.type) || l.label) ? nameOfLayer(l, () => '') : ({ text: l.text, graphic: l.text, emoji: `Sticker ${l.text}`, image: 'Larawan', draw: 'Guhit', shape: SHAPES.find(([id]) => id === l.shape)?.[1], cover: COVERS.find(([id]) => id === l.mode)?.[1] }[l.type] || 'Layer').replace(/\s+/g, ' ').slice(0, 40);

  function styleSample(name) {
    const c = surface(150, 150);
    c.fillStyle = '#4a5a78';
    c.fillRect(0, 0, 150, 150);
    const style = WORDSTYLES.find(([n]) => n === name)[1];
    c.translate(75, 75);
    drawWords(c, { text: 'Aa', size: 46, ...style, angle: 0 });
    return c.canvas;
  }
  // What every layer has.
  function common(l) {
    const live = (id) => (v) => app.setLayer({ [id]: v }, false);
    const wide = !['text', 'graphic', 'draw', 'adjust', 'fill'].includes(l.type); const flat = ['draw', 'adjust', 'fill'].includes(l.type);
    return [
      wide && slider('Laki', l.size, [1, 200, 30], live('size')),
      !flat && slider('Ikot', l.angle || 0, [-180, 180], live('angle')),
      l.type !== 'cover' && slider('Linaw', l.opacity ?? 100, [0, 100, 100], live('opacity')),
      l.type !== 'cover' && select('Halo sa larawan', l.blend || '', BLENDS, (blend) => app.setLayer({ blend })),
      row(
        !flat && button('Kopyahin', () => app.addLayer({ ...l, id: app.newId(), x: Math.min(95, l.x + 5), y: Math.min(95, l.y + 5) })), ['image', 'emoji', 'shape'].includes(l.type) && button('Baligtarin', () => app.setLayer({ flip: !l.flip }), l.flip),
        !flat && button('Igitna', () => app.setLayer({ x: 50, y: 50 })), l.type !== 'cover' && !flat && button('Sa likod ng tao', async () => { if (l.behind) { app.setLayer({ behind: false }); return; } let { mask } = doc(); if (!mask) { mask = await app.removePerson(); if (!mask) return; app.sketch({ mask, clip: { ...doc().clip, fill: 'image' }, back: doc().pic }); } app.choose(l.id); app.setLayer({ behind: true }); }, l.behind),
        !flat && l.type !== 'cover' && button('Istilo', () => { const { id } = l; app.go('style'); app.choose(id); }), !['adjust', 'fill'].includes(l.type) && button('Mask', () => app.editVeil(l.id)), button('I-lock', () => app.setLayer({ lock: !l.lock }), l.lock), button('Alisin', () => app.removeLayer(l.id)),
      ),
    ];
  }
  // The settings of the chosen layer, when it is of one of these kinds.
  function layerOf(...types) {
    const l = app.layer();
    if (!l || !types.includes(l.type)) return [];
    const live = (id) => (v) => app.setLayer({ [id]: v }, false);
    const colour = (name, id) => colours(name, l[id], (c, done) => app.setLayer({ [id]: c }, done));
    const out = [title(nameOf(l))];
    if (l.type === 'cover') out.push(row(...COVER_SHAPES.map(([id, name]) => button(name, () => app.setLayer({ shape: id }), l.shape === id))), slider('Taas', l.tall || 1, [0.1, 4, 1], live('tall'), undefined, 0.05), l.mode === 'solid' ? colour('Kulay', 'color') : slider('Lakas', l.power, [0, 100, 70], live('power')));
    if (l.type === 'shape') out.push(colour('Kulay', 'color'), slider('Kapal ng guhit', l.line || 0, [0, 10], live('line'), undefined, 0.2), !['line', 'arrow'].includes(l.shape) && slider('Taas', l.tall || 1, [0.1, 4, 1], live('tall'), undefined, 0.05), ['box', 'round', 'circle', 'bubble', 'burst'].includes(l.shape) && row(button('Guhit lang', () => app.setLayer({ hollow: !l.hollow, line: l.line || 1 }), l.hollow)), l.line && !l.hollow && !['line', 'arrow'].includes(l.shape) ? colour('Kulay ng guhit', 'lineColor') : null);
    if (l.type === 'image') out.push(row(...FRAMES.map(([id, name]) => button(name, () => app.setLayer({ shape: id }), l.shape === id))), row(button(l.mask ? 'Ibalik ang likod' : 'Alisin ang likod', async () => { if (l.mask) { app.setLayer({ mask: '' }); return; } const mask = await app.removePerson(l.pic); if (mask) { app.choose(l.id); app.setLayer({ mask }); } }, Boolean(l.mask)), button('Border', () => app.setLayer({ border: !l.border }), l.border), button('Anino', () => app.setLayer({ shadow: !l.shadow }), l.shadow)), l.border && colour('Kulay ng border', 'borderColor'));
    return [...out, ...common(l)];
  }

  app.nameOf = nameOf; const pro = proViews(app, { el, button, title, note, row, slider, colours, check, tiles, select, common }); Object.assign(VIEWS, { select: pro.select, tune: pro.tune, fill: pro.fill, style: pro.style, warp: pro.warp });
  let shown = '';
  return {
    show(tab) {
      if (!app.doc) return;
      // Keep the finger's place: the same tab stays where it was, and the words that are being typed stay in focus.
      const typing = home.contains(document.activeElement) && document.activeElement.matches('textarea') ? [document.activeElement.selectionStart, document.activeElement.selectionEnd] : null;
      const top = home.scrollTop;
      const strips = [...home.querySelectorAll('.strip-row')].map((r) => r.scrollLeft);
      queue = [];
      const masked = app.brush?.kind === 'veil' && app.doc.layers.find((l) => l.id === app.brush.layer); home.replaceChildren(...(masked ? pro.veil(masked) : VIEWS[tab]()).filter(Boolean));
      if (tab === shown) { home.scrollTop = top; home.querySelectorAll('.strip-row').forEach((r, i) => { r.scrollLeft = strips[i] || 0; }); }
      shown = tab;
      if (typing) { const t = home.querySelector('textarea'); t?.focus({ preventScroll: true }); t?.setSelectionRange(...typing); }
      if (queue.length && !working) working = requestAnimationFrame(work);
    },
  };
}
