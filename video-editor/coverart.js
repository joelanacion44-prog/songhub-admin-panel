// A thumbnail that is designed, not taken from the video: a place, a big person with a feeling, the thing it is about and large words.
import { bring, guess, loadArt, pictureOf } from './art.js';
import { askPicture, falKey, may, overLimit, PRICE } from './paid.js';
import { folk } from './folk.js';
import { drawPlace, planStage, prepare } from './stage.js';
import { badge, canvasOf, figure, finish, frame, LOOKS, photo, ring, stage, title } from './cover-pro.js';
import { FONTS, loadFont } from './styles.js';

const { abs, min } = Math;
export const COVER_SIZES = { '9:16': [1080, 1920], '16:9': [1920, 1080], '1:1': [1080, 1080], '4:5': [1080, 1350] };

const imageOf = (blob) => createImageBitmap(blob);

// idea: { text, badge, draw }; picture: a Blob made by an AI, which takes the place of what is drawn. story: the words of the video, for the same person.
export async function drawCover(idea, shape, { picture = null, story = '', font = 'Anton', people = false } = {}) {
  const [W, H] = COVER_SIZES[shape] || COVER_SIZES['9:16'];
  const canvas = canvasOf(W, H);
  const ctx = canvas.getContext('2d');
  await loadFont(font);
  await document.fonts.load(`${FONTS[font] || 900} 80px "${font}"`, idea.text).catch(() => {});
  const seed = [...(idea.text + story.slice(0, 80))].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7);
  const look = LOOKS[seed % LOOKS.length];
  const wide = W > H;
  const unit = min(W, H) / 1080;
  if (picture) {
    const image = await imageOf(picture);
    await photo(ctx, W, H, image, look, seed, people);
    finish(ctx, W, H, look, seed, wide);
  } else {
    const plan = planStage({ say: idea.text, picture: '', draw: { ...idea.draw, own: true } }, 1, 9, story || idea.text, '', seed);
    await prepare(plan);
    const items = plan.items || [];
    await bring(items);
    drawPlace(ctx, W, H, 1.7, plan);
    const alone = plan.act === 'view' || idea.draw?.who === 'nobody';
    const [px, ix] = alone ? [0, wide ? W * 0.72 : W / 2] : wide ? [W * 0.78, W * 0.47] : [W * 0.3, W * 0.73];
    const iy = wide ? H * 0.72 : H * (alone ? 0.67 : H / W < 1.5 ? 0.74 : 0.62);
    stage(ctx, W, H, look, [alone ? W / 2 : wide ? W * 0.66 : W * 0.5, H * 0.62], seed, true);
    const big = (alone ? (wide ? 600 : 720) : wide ? 400 : 480) * unit * (H / W < 1.2 && !wide ? 0.8 : 1);
    const show = (key, x, y, size, turn) => { const p = pictureOf(key); if (p) figure(ctx, p, x, y, size, size, look, unit, { turn, edge: 9 }); };
    if (items[1]) show(items[1], ix - (wide ? 420 : alone ? 300 : 150) * unit, iy - (wide ? 30 : alone ? 330 : H / W < 1.5 ? 250 : 400) * unit, big * 0.52, 0.16);
    if (items[2]) show(items[2], alone ? ix - 320 * unit : ix - (wide ? 330 : 40) * unit, iy + (wide ? 60 : 330) * unit, big * 0.48, -0.14);
    if (!alone) {
const square = !wide && H / W < 1.5;
      const s = ((wide ? 0.92 : square ? 0.6 : 0.53) * H) / (345 * plan.person.tall); // a child is as large here
      const box = canvasOf(420 * s, 560 * s);
      const act = ['surprised', 'cheer', 'sad', 'think', 'point', 'hold'].includes(plan.act) ? plan.act : 'surprised';
      folk(box.getContext('2d'), plan.person, { x: 210 * s, y: 545 * s, scale: s, act: act === 'hold' ? 'point' : act, flip: wide, talks: true, half: true }, act === 'cheer' ? 0.62 : 1.06);
      figure(ctx, box, px, H + 30 * unit - (265 - 160 * plan.person.tall) * s, box.width, box.height, look, unit, { lit: wide ? -1 : 1 }); // cut at the waist by the lower edge
    }
    finish(ctx, W, H, look, seed, wide);
    if (items[0]) { show(items[0], ix, iy, big, wide ? -0.06 : 0.07); ring(ctx, ix, iy, big * (wide ? 0.55 : 0.6), '#ff1f3d', unit); }
  }
  // Feeds cover the edges with buttons, so the words stay away from them.
  const top = H * (wide ? 0.06 : H / W > 1.5 ? 0.09 : 0.05);
  const tall = H * (wide ? 0.44 : H / W > 1.5 ? 0.27 : 0.32);
  const small = 58 * unit; const has = Boolean(idea.badge);
  frame(ctx, W, H, look);
  badge(ctx, idea.badge, font, W * 0.06, top + small * 0.8, small, look);
  title(ctx, idea.text, font, [W * 0.06, top + (has ? small * 2.1 : 0), W * (wide ? 0.52 : 0.88), wide ? H * (picture ? (has ? 0.72 : 0.82) : 0.43) : tall * 1.08], look, { most: wide ? 4 : 3, left: wide, seed });
  const blob = await new Promise((resolve) => { canvas.toBlob(resolve, 'image/jpeg', 0.92); });
  if (!blob) throw new Error('Hindi nagawa ang thumbnail. Subukan ulit.');
  return blob;
}
export const shapeOfSize = (w, h) => Object.entries(COVER_SIZES).sort((a, b) => abs(a[1][0] / a[1][1] - w / h) - abs(b[1][0] / b[1][1] - w / h))[0][0];

// A whole thumbnail for a video, for the nodes, the editor and the bots. how: 'design' or 'picture'. scenes: of a drawn video, else empty.
// askAi(values) -> the answer of the server, or throws an error with status; onSay tells what is going on. Returns { blob, note }.
export async function makeCover({ topic = '', said = '', wish = '', how = 'design', frame: shot = null, people = false, to = 'tl', size, scenes = [], spare = '', askAi, onSay = () => {}, signal, password }) {
  const about = [topic && `Paksa: ${topic}`, said].filter(Boolean).join('\n').slice(0, 5500) || wish;
  const shape = shapeOfSize(...size);
  const notes = [];
  let idea;
  onSay('Iniisip ng AI ang thumbnail');
  try {
    idea = await askAi({ kind: 'cover', to, about, wish });
    if (!idea.text) throw Object.assign(new Error('Walang salita'), { status: 502 });
  } catch (error) {
    if (signal?.aborted || ![429, 502, 503].includes(error.status)) throw error;
    const lead = scenes.find((s) => s.draw);
    await loadArt();
    idea = { text: wish || spare || (topic || said).split(/\s+/).slice(0, 5).join(' '), badge: '', draw: { show: lead ? [] : guess(about, 3), ...lead?.draw, act: 'surprised' }, picture: '' };
    notes.push('Simple muna dahil abala ang AI');
  }
  let picture = shot;
  if (how === 'picture' && idea.picture) {
    try {
      if (falKey() && !may(PRICE.image)) throw new Error(overLimit());
      onSay('Gumagawa ng larawan ang AI');
      picture = await askPicture(idea.picture, ['9:16', '4:5'].includes(shape) ? '9:16' : shape, { style: 'film', signal, ...(password && { password }) });
    } catch (error) {
      if (signal?.aborted) throw error;
      notes.push(`Iginuhit muna, dahil walang AI larawan: ${error.message}`);
    }
  }
  onSay('Idinidisenyo ang thumbnail');
  return { blob: await drawCover(idea, shape, { picture, people, story: scenes.map((s) => `${s.say} ${s.picture || ''}`).join(' ') || said }), note: notes.join('. ') || (shot ? 'Disenyo sa larawan ng video mo' : 'Buong disenyo, sariling larawan') };
}
