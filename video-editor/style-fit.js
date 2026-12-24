// The settings of a copied style: its colours, font, speed, movement, joins and music, as the owner wants them.
import { updateStyle, USUAL } from './copystyle.js';
import { EXTRA } from './effects.js';
import { readableStyle, soundOf } from './plan.js';
import { RATE, synth } from './sfx.js';
import { FONTS, loadFont, styleOf } from './styles.js';

const make = (tag, className = '', text = '') => Object.assign(document.createElement(tag), { className, textContent: text });
const SLIDES = [['pace', 'Bilis ng cut', 50, 200, '%'], ['moves', 'Lakas ng galaw', 0, 200, '%'], ['light', 'Liwanag', -40, 40, ''], ['contrast', 'Contrast', -40, 40, ''], ['colour', 'Tingkad', -60, 60, ''], ['warm', 'Init ng kulay', -50, 50, ''], ['hitLevel', 'Lakas ng tunog sa cut', 5, 100, '%'], ['musicLevel', 'Lakas ng musika', 0, 100, '%']];
const JOINS = [['', 'Gaya ng kinopya'], ['none', 'Diretsong cut'], ['dissolve', 'Paghahalo'], ['fade', 'Dahan-dahang dilim'], ['flash', 'Puting flash'], ['slide', 'Pagdulas']];
const MOODS = [['', 'Gaya ng kinopya'], ['none', 'Walang musika'], ['masaya', 'Masaya'], ['sayaw', 'Sayaw'], ['hiphop', 'Hip-hop'], ['chill', 'Chill'], ['relax', 'Relax'], ['suspense', 'Suspense']];
const EFFECTS = [['', 'Gaya ng kinopya'], ['none', 'Walang effect'], ['vignette', 'Madilim na gilid'], ['cinema', 'Itim na guhit (sine)'], ['scan', 'Lumang TV'], ['grain', 'Butil ng pelikula'], ['light', 'Tagas ng ilaw'], ['glitch', 'Glitch'], ['vhs', 'VHS (lumang tape)'], ['echo', 'Bakas ng galaw'], ...EXTRA];
const WHERE = [['all', 'Buong video'], ['other', 'Bawat ikalawang clip'], ['fourth', 'Bawat ikaapat na clip']];
const HITS = [['', 'Gaya ng kinopya'], ['none', 'Walang tunog'], ...['Whoosh', 'Swoosh', 'Latigo', 'Pop', 'Click', 'Shutter', 'Ding', 'Boom', 'Suntok', 'Tambol', 'Barya', 'Laser'].map((s) => [s, s])];
let speaker = null;
function hear(kind, level) { // one example of a sound, when it is chosen
  const sound = soundOf(kind, 1, 0, 1, () => 'x');
  if (!sound) return;
  speaker ??= new AudioContext();
  speaker.resume();
  const samples = synth(sound.key);
  const buffer = speaker.createBuffer(1, samples.length, RATE);
  buffer.copyToChannel(samples, 0);
  const node = Object.assign(speaker.createBufferSource(), { buffer });
  const gain = speaker.createGain();
  gain.gain.value = level / 100;
  node.connect(gain).connect(speaker.destination);
  node.start();
}

export const usualOf = (r) => { const s = styleOf(readableStyle(r.style.words?.design || r.design, r.style.words?.palette || r.palette, [])); return { color: s.color, highlight: s.highlight, font: s.font }; };
// The colours of the picture on the example card, as near as a filter can show them.
export const filterOf = (custom) => { const c = { ...USUAL, ...custom }; return `brightness(${100 + c.light}%) contrast(${100 + c.contrast}%) saturate(${100 + c.colour}%) sepia(${Math.max(0, c.warm)}%)`; };

// Colours and font in one row, everything else in a fold. changed(): after every change.
export function fitting(r, changed = () => {}) {
  const box = make('div', 'style-fit');
  const own = { ...usualOf(r), ...r.style.own };
  const mine = { ...USUAL, ...r.style.custom };
  const wear = (patch) => { Object.assign(own, patch); r.style.own = { ...own }; updateStyle(r); changed(); };
  const fit = (patch) => { Object.assign(mine, patch); r.style.custom = { ...mine }; updateStyle(r); changed(); };
  const swatches = {};
  const swatch = (name, key) => {
    const input = Object.assign(make('input'), { type: 'color', value: own[key] });
    input.addEventListener('input', () => wear({ [key]: input.value }));
    swatches[key] = input;
    const label = make('label', 'swatch');
    label.append(input, name);
    return label;
  };
  const fonts = make('select');
  fonts.setAttribute('aria-label', `Font ng ${r.name}`);
  fonts.append(...Object.keys(FONTS).map((f) => new Option(f, f, false, f === own.font)));
  fonts.addEventListener('change', () => { loadFont(fonts.value).catch(() => {}).then(changed); wear({ font: fonts.value }); });
  const row = make('div', 'style-own');
  row.append(swatch('Salita', 'color'), swatch('Diin', 'highlight'), fonts);
  box.append(row);
  if (r.style.colours?.length) {
    const chips = make('div', 'style-chips');
    chips.setAttribute('role', 'group');
    chips.setAttribute('aria-label', 'Mga kulay na nakuha sa video. Pindutin para gawing kulay ng diin.');
    chips.append(make('span', '', 'Kulay sa video'), ...r.style.colours.map((colour) => {
      const b = Object.assign(make('button'), { type: 'button', title: `Gawing kulay ng diin: ${colour}` });
      b.setAttribute('aria-label', `Gawing kulay ng diin ang ${colour}`);
      b.style.background = colour;
      b.addEventListener('click', () => { swatches.highlight.value = colour; wear({ highlight: colour }); });
      return b;
    }));
    box.append(chips);
  }
  const fold = make('details');
  fold.append(make('summary', '', 'I-customize ang style'));
  const grid = make('div', 'style-slides');
  const redo = [];
  for (const [key, name, min, max, unit] of [...SLIDES, ...(r.style.words?.shown ? [['y', 'Taas o baba ng text', 10, 95, ''], ['size', 'Laki ng text', 4, 13, '']] : [])]) {
    const usual = key === 'y' ? Math.min(95, Math.max(10, Math.round(r.style.words.y))) : key === 'size' ? 8 : USUAL[key];
    const input = Object.assign(make('input'), { type: 'range', min, max, step: key === 'size' ? 0.5 : 1, value: mine[key] || usual });
    if (!['y', 'size'].includes(key)) input.value = mine[key];
    const out = make('output');
    const show = () => { out.textContent = `${min < 0 && Number(input.value) > 0 ? '+' : ''}${input.value}${unit}`; if (key === 'musicLevel' && input.value === '0') out.textContent = 'Kusa'; };
    input.addEventListener('input', () => { show(); fit({ [key]: Number(input.value) }); });
    const label = make('label');
    label.append(make('span', '', name), out, input);
    redo.push(() => { input.value = usual; show(); });
    show();
    grid.append(label);
  }
  for (const [key, name, list] of [['join', 'Transition', JOINS], ['effect', 'Effect', EFFECTS], ['where', 'Saan ang effect', WHERE], ['hit', 'Tunog sa bawat cut', HITS], ['mood', 'Musika', MOODS]]) {
    const select = make('select');
    select.append(...list.map(([id, words]) => new Option(words, id, false, id === mine[key])));
    select.addEventListener('change', () => { fit({ [key]: select.value }); if (key === 'hit') hear(select.value, mine.hitLevel); });
    const label = make('label', '', name);
    label.append(select);
    redo.push(() => { select.value = USUAL[key]; });
    grid.append(label);
  }
  const back = Object.assign(make('button', '', 'Ibalik sa kinopya'), { type: 'button' });
  back.addEventListener('click', () => {
    delete r.style.custom;
    delete r.style.own;
    Object.assign(mine, USUAL);
    Object.assign(own, usualOf(r));
    for (const again of redo) again();
    swatches.color.value = own.color;
    swatches.highlight.value = own.highlight;
    fonts.value = own.font;
    updateStyle(r);
    changed();
  });
  fold.append(grid, back);
  box.append(fold);
  return box;
}
