// More tools of the live editor: multi frame, green screen, backgrounds, borders and voices. kit.js explains what a tool looks like.
// files: the tool first asks for this many files, k.files. point: it first asks for a colour in the picture, k.colour.
import { BORDERS, drawBorder } from './borders.js';
import { SAME_NAMES } from './draw.js';
import { edgeColour, familyOf, isPlain, rgbOf, shadeOf } from './keyer.js';
import { countOf, drawGrid, drawMulti, GRIDS, LEAN, PANES } from './multi.js';
import { drawScene, SCENES } from './scenes.js';
import { VOICES_MORE } from './voicefx.js';

const stop = (text) => { throw new Error(text); };
const setting = (id, name, on, values, off, more = {}) => ({ id, name, on, values, off, ...more });
const keyed = (c) => c.cut === 'green';
const cutAway = (c) => keyed(c) || (c.mask && c.mask !== 'none'); // something behind the clip can already be seen
const STUDIO = 'scene:studio';

/* ---------- multi frame ---------- */
const panes = PANES.map(([id, name]) => setting(`pane-${id}`, name, (c) => c.multi === id, { multi: id }, { multi: '' }, { watch: ['reel', 'puzzle', 'popping'].includes(id) }));
const gridTool = (g) => ({ id: g.id, name: g.name, files: countOf(g), run: async ({ ed, start, end, all, files }) => {
  const made = [];
  for (const file of files.slice(0, countOf(g))) made.push(await ed.openFile(file));
  const from = all ? 0 : start;
  // All parts end together, so no part is left black.
  const to = Math.min(all ? ed.player.duration : end, ...made.filter((f) => f.kind === 'video').map((f) => from + f.source.duration));
  const parts = (g.cells || g.small).map((cell, i) => {
    const { src, kind } = made[i % made.length];
    const [x, y, w, h] = cell;
    return { id: ed.newId(), src, kind, start: from, end: to, in: 0, angle: 0, opacity: 1, volume: 0, cut: 'none', ...(g.cells
      ? { x: x + w / 2, y: y + h / 2, size: w, tall: h, main: [...g.main, LEAN], lean: LEAN, shape: 'none', border: false, enter: 'none' }
      : { x, y, size: w, shape: h, border: true, enter: 'pop' }) };
  });
  // Two layouts at the same moment would cover each other.
  const rest = g.cells ? ed.overlays.filter((o) => !o.tall || o.end <= from || o.start >= to) : ed.overlays;
  const words = (g.words || []).map((text, i) => ({ text, start: from, end: to, x: i ? 75 : 25, y: 10, size: 6, color: '#ffffff', back: true, enter: 'fade' }));
  ed.put({ overlays: g.cells ? [...parts, ...rest] : [...rest, ...parts], texts: [...ed.texts, ...words] });
  ed.player.seek(Math.min(from + 0.6, to - 0.05));
  return `Multi frame: ${g.name}${made.length < countOf(g) ? '. Inulit ang file mo para mapuno ang lahat' : ''}`;
} });
const undoGrid = { id: 'gNone', name: 'Alisin ang ibang video', run: ({ ed, start, end, all }) => {
  const inside = (o) => all || (o.start < end - 0.01 && o.end > start + 0.01);
  const rest = ed.overlays.filter((o) => !(o.tall && inside(o)));
  if (rest.length === ed.overlays.length) stop('Walang hating screen sa bahaging ito.');
  ed.put({ overlays: rest });
  return 'Buo na ulit ang screen';
} };

/* ---------- green screen ---------- */
const behind = (c) => c.fill || STUDIO; // black would look like a mistake
const key = (id, name, color, range = 60, spill = 100) => setting(id, name, (c) => keyed(c) && (c.keyColor || '#00ff00') === color, (c) => ({ cut: 'green', keyColor: color, keyRange: range, keySoft: 30, keyTrim: 0, keySpill: spill, fill: behind(c) }), { cut: 'none', fill: '' });
const fine = (id, name, on, off) => setting(id, name, (c) => keyed(c) && Object.entries(on).every(([k, v]) => c[k] === v), on, off, { fits: keyed, without: 'Pumili muna ng kulay na tatanggalin, hal. Alisin ang berde.' });
const pixelsOf = (el, w, h) => {
  const ctx = Object.assign(document.createElement('canvas'), { width: 96, height: Math.max(8, Math.round((96 * h) / w)) }).getContext('2d', { willReadFrequently: true });
  ctx.drawImage(el, 0, 0, ctx.canvas.width, ctx.canvas.height);
  return ctx.getImageData(0, 0, ctx.canvas.width, ctx.canvas.height);
};
const found = (pixels) => {
  const { color, part } = edgeColour(pixels);
  return part > 0.5 && { cut: 'green', keyColor: color, keyRange: isPlain(color) ? 38 : 42, keySoft: 26, keyTrim: 1.5, keySpill: isPlain(color) ? 0 : 100 };
};
const change = ({ ed, clip, all }, values) => ed.setClips(ed.clips.map((c) => (all || c.id === clip.id ? { ...c, ...values, fill: behind(c) } : c)));
// Green, blue and red: the shade that is really in the picture is taken away.
const keyShade = (id, name, family, usual) => ({ id, name, on: (c) => keyed(c) && familyOf(rgbOf(c.keyColor || '#00ff00')) === family, run: (k) => {
  if (!k.all && k.clip.cut === 'green' && familyOf(rgbOf(k.clip.keyColor || '#00ff00')) === family) {
    k.ed.setClips(k.ed.clips.map((c) => (c.id === k.clip.id ? { ...c, cut: 'none', fill: '' } : c)));
    return 'Ibinalik ang likod';
  }
  const media = k.ed.player.frame();
  const color = media && shadeOf(pixelsOf(media.el, media.w, media.h), family);
  change(k, { cut: 'green', keyColor: color || usual, keyRange: color ? 40 : 60, keySoft: 28, keyTrim: 1, keySpill: 100 });
  return color ? name.replace('Alisin', 'Inalis') : 'Walang ganyang kulay sa nakikita ngayon. Aalisin ito kapag lumabas';
} });
export const KEYS = [
  { id: 'keyAuto', name: 'Kusang hanapin ang kulay', run: (k) => {
    const media = k.ed.player.frame();
    if (!media) stop('Hintayin munang lumabas ang video.');
    const values = found(pixelsOf(media.el, media.w, media.h)) || stop('Walang pantay na kulay sa likod. Pumili na lang ng Background, at AI ang mag-aalis ng likod ng tao.');
    change(k, values);
    return `Inalis ang kulay ${values.keyColor} sa likod`;
  } },
  { id: 'keyPoint', name: 'Ituro ang kulay sa video', point: true, run: (k) => {
    change(k, { cut: 'green', keyColor: k.colour, keyRange: isPlain(k.colour) ? 38 : 42, keySoft: 26, keyTrim: 1, keySpill: isPlain(k.colour) ? 0 : 100 });
    return `Inalis ang kulay ${k.colour}`;
  } },
  keyShade('keyGreen', 'Alisin ang berde', 1, '#00ff00'), keyShade('keyBlue', 'Alisin ang asul', 2, '#0047ff'), keyShade('keyRed', 'Alisin ang pula', 0, '#ff0000'),
  key('keyWhite', 'Alisin ang puti', '#ffffff', 34, 0), key('keyBlack', 'Alisin ang itim', '#000000', 30, 0),
  fine('keyLess', 'Mas kaunti ang alisin', { keyRange: 28 }, { keyRange: 60 }), fine('keyMore', 'Mas marami ang alisin', { keyRange: 88 }, { keyRange: 60 }),
  fine('keySoft', 'Malambot na gilid', { keySoft: 70 }, { keySoft: 30 }), fine('keySharp', 'Matalas na gilid', { keySoft: 6 }, { keySoft: 30 }),
  fine('keyTrim', 'Bawasan ang gilid', { keyTrim: 4 }, { keyTrim: 0 }), fine('keySpill', 'Iwan ang kulay sa gilid', { keySpill: 0 }, { keySpill: 100 }),
  { id: 'keyOver', name: 'Green screen sa ibabaw', files: 1, run: async ({ ed, time, files, pick }) => {
    const { src, kind, source } = await ed.openFile(files[0]);
    const image = Object.assign(new Image(), { src: kind === 'image' ? source.url : source.thumb });
    await image.decode();
    const values = found(pixelsOf(image, image.naturalWidth, image.naturalHeight)) || { cut: 'green', keyColor: '#00ff00', keyRange: 60, keySoft: 26, keyTrim: 1.5, keySpill: 100 };
    const from = Math.min(time, Math.max(0, ed.player.duration - 0.5));
    const id = ed.newId();
    ed.put({ overlays: [...ed.overlays, { id, src, kind, start: from, end: Math.min(ed.player.duration, from + (kind === 'image' ? 4 : source.duration)), in: 0, x: 50, y: 50, size: 100, angle: 0, opacity: 1, shape: 'none', border: false, enter: 'fade', volume: kind === 'video' ? 1 : 0, ...values }] });
    pick('overlays', id);
    ed.player.seek(Math.min(from + 0.5, ed.player.duration - 0.05));
    return 'Nasa ibabaw na ang green screen. Hilahin ito sa video';
  } },
];

/* ---------- behind the person ---------- */
// Without a green screen or a shape the person is cut out by the AI on the device.
const person = (c) => !cutAway(c);
const values = (fill) => (c) => ({ fill, ...(person(c) && { cut: 'person' }) });
const off = (c) => (keyed(c) ? { fill: c.fill === STUDIO ? 'black' : STUDIO } : { fill: '', ...(c.cut === 'person' && { cut: 'none' }) });
const scenes = SCENES.map(([id, name]) => setting(`back-${id}`, name, (c) => c.fill === `scene:${id}`, values(`scene:${id}`), off, { person }));
const line = (id, name, colour) => setting(id, name, (c) => c.rim === colour && ['person', 'green'].includes(c.cut), (c) => ({ rim: colour, ...(!keyed(c) && { cut: 'person', fill: c.fill || 'same:dark' }) }), (c) => ({ rim: '', ...(!keyed(c) && { cut: 'none', fill: '' }) }), { person: (c) => !keyed(c) });
const COLOURS = [['#ffffff', 'Puti'], ['#0b0a0e', 'Itim'], ['#ff7352', 'Kahel'], ['#ffd968', 'Dilaw'], ['#6ddba6', 'Berde'], ['#59b2ff', 'Asul'], ['#8f93ff', 'Lila'], ['#ff8fc4', 'Rosas']];
export const PEOPLE = [
  { id: 'ownBack', name: 'Sariling larawan sa likod', files: 1, only: 'image/*', person, many: true, run: async ({ ed, clip, all, files }) => {
    await ed.keepBackdrop(files[0]).catch(() => stop('Hindi mabasa ang larawang ito. Subukan ang PNG o JPG.'));
    ed.setClips(ed.clips.map((c) => (all || c.id === clip.id ? { ...c, ...values('image')(c) } : c)));
    return 'Larawan mo na ang nasa likod';
  } },
  { id: 'colourBack', name: 'Isang kulay sa likod', options: COLOURS, person, run: ({ ed, clip, all }, colour) => {
    ed.setClips(ed.clips.map((c) => (all || c.id === clip.id ? { ...c, ...values('color')(c), fillColor: colour } : c)));
    return `Likod: ${COLOURS.find(([v]) => v === colour)[1]}`;
  } },
  line('rimYellow', 'Dilaw na guhit sa tao', '#ffe04a'), line('rimPink', 'Rosas na guhit sa tao', '#ff3fa4'), line('rimBlack', 'Itim na guhit sa tao', '#0b0a0e'),
  ...SAME_NAMES.map(([fill, name]) => setting(fill.replace(':', '-'), name, (c) => c.cut === 'person' && c.fill === fill, { cut: 'person', fill }, { cut: 'none', fill: '' }, { person: () => true })),
];

export const voiceTools = (list) => list.map(([id, name]) => ({ id: `voice-${id}`, name, slow: true, footage: true, run: async ({ ed, clip, all, start }) => {
  if (!all && clip.kind === 'image') stop('Para sa video lang ito. Larawan ang nasa linya.');
  const again = ed.voiceOf(clip.src) === id;
  const count = await ed.clipVoice(again ? '' : id, all ? null : clip.src);
  if (!count) stop('Walang tunog na mababago sa clip na ito.');
  return { text: again ? 'Ibinalik ang dating boses' : `Boses: ${name}`, play: start + 0.001 };
} }));
const voices = voiceTools(VOICES_MORE);

const small = (paint) => (ctx, id) => paint(ctx, id.replace(/^\w+-/, ''), 1.3);
export const KIT_MORE = [
  { name: 'Multi frame', bot: 'cut', lane: 'clips', picture: small(drawMulti), tools: panes },
  { name: 'Maraming video', bot: 'cut', lane: 'overlays', picture: (ctx, id) => { if (id !== 'gNone') drawGrid(ctx, id); }, tools: [...GRIDS.map(gridTool), undoGrid] },
  { name: 'Green screen', bot: 'back', lane: 'clips', tools: KEYS },
  { name: 'Background', bot: 'back', lane: 'clips', picture: small(drawScene), tools: scenes },
  { name: 'Border', bot: 'colour', lane: 'clips', picture: small(drawBorder), tools: BORDERS.map(([id, name]) => setting(`edge-${id}`, name, (c) => c.edging === id, { edging: id }, { edging: '' })) },
  { name: 'Boses', bot: 'sfx', lane: 'clips', tools: voices },
];
