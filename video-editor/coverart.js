// A thumbnail that is designed, not taken from the video: a place, a big person with a feeling, the thing it is about and large words.
import { bring, guess, keyOf, loadArt, pictureOf } from './art.js';
import { IN_ENGLISH } from './scene-words.js';
import { askPicture, falKey, may, overLimit, PRICE } from './paid.js';
import { folk } from './folk.js';
import { drawPlace, planStage, prepare } from './stage.js';
import { arrow, badge, canvasOf, figure, finish, frame, LOOKS, photo, ring, shadowOne, stage, title } from './cover-pro.js';
import { FONTS, loadFont } from './styles.js';
import { lookFor } from './style-engine.js';

const { abs, min } = Math;
export const COVER_SIZES = { '9:16': [1080, 1920], '16:9': [1920, 1080], '1:1': [1080, 1080], '4:5': [1080, 1350] };

const imageOf = (blob) => createImageBitmap(blob);

// How a drawn cover is put together. close: a large face; shadow: the same with somebody behind; split: the person and the thing side by side.
export const LAYOUTS = { close: 'Malapit na mukha', shadow: 'May anino sa likod', split: 'Tao at bagay' };
const EERIE = /multo|aswang|anino|takot|nakakatakot|horror|ghost|shadow|dilim|patay|sumpa|lihim|misteryo|mystery|nawala|disappear|hindi (?:siya|sya) tao|haunted|kababalaghan|engkanto|kapre|tiktik|bangkay/i;
export const layoutFor = (idea, story) => (EERIE.test(`${idea.text} ${idea.badge || ''} ${story}`) || ['haunted', 'cemetery'].includes(idea.draw?.place) ? 'shadow' : 'close');

// idea: { text, badge, draw }; picture: a Blob made by an AI, which takes the place of what is drawn. story: the words of the video, for the same person.
export async function drawCover(idea, shape, { picture = null, story = '', font = 'Anton', people = false, things = [], look: wanted = null, layout: how = '', face = null, cast = '' } = {}) {
  const [W, H] = COVER_SIZES[shape] || COVER_SIZES['9:16'];
  const canvas = canvasOf(W, H);
  const ctx = canvas.getContext('2d');
  await loadFont(font);
  await document.fonts.load(`${FONTS[font] || 900} 80px "${font}"`, idea.text).catch(() => {});
  const seed = [...(idea.text + story.slice(0, 80))].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7);
  const layout = how || layoutFor(idea, story);
  const look = LOOKS[wanted ?? (layout === 'shadow' ? LOOKS.length - 1 : seed % (LOOKS.length - 1))];
  const wide = W > H;
  const unit = min(W, H) / 1080;
  if (picture) {
    const image = await imageOf(picture);
    await photo(ctx, W, H, image, look, seed, people, layout === 'shadow');
    finish(ctx, W, H, look, seed, wide);
    // The things the owner asked for, large, on a real picture that does not have them.
    if (things.length) { const keys = things.map(keyOf).filter(Boolean).slice(0, 3); await bring(keys); keys.forEach((k, i) => { const p = pictureOf(k); if (!p) return; const size = (i ? 230 : 330) * unit; const [x, y] = wide ? [[W * 0.5, H * 0.8], [W * 0.37, H * 0.88], [W * 0.92, H * 0.84]][i] : [[W * 0.79, H * 0.86], [W * 0.19, H * 0.89], [W * 0.5, H * 0.94]][i]; figure(ctx, p, x, y, size, size, look, unit, { turn: [0.08, -0.12, 0.1][i], edge: 9 }); if (!i) ring(ctx, x, y, size * 0.6, '#ff1f3d', unit); }); }
  } else {
    const plan = planStage({ say: idea.text, picture: '', draw: { ...idea.draw, own: true } }, 1, 9, cast || story || idea.text, '', cast ? [...cast].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7) : seed); // with the words of the video it is the same person as in the video
    await prepare(plan);
    const items = plan.items || []; const near = layout !== 'split' && plan.act !== 'view' && idea.draw?.who !== 'nobody';
    await bring(items);
    let deep = null; if (plan.spot !== plan.at || face) try { deep = await (await import('./bloke.js')).spotPicture(plan, Math.round(W / 1.5), Math.round(H / 1.5)); } catch (error) { console.warn(error); }
    if (deep) ctx.drawImage(deep, 0, 0, W, H); else drawPlace(ctx, W, H, 1.7, plan);
    const alone = plan.act === 'view' || idea.draw?.who === 'nobody';
    const [px, ix] = alone ? [0, wide ? W * 0.72 : W / 2] : wide ? [W * 0.78, W * 0.47] : [W * 0.3, W * 0.73];
    const iy = wide ? H * 0.72 : H * (alone ? 0.67 : H / W < 1.5 ? 0.74 : 0.62);
    stage(ctx, W, H, look, [alone ? W / 2 : wide ? W * 0.66 : W * 0.5, H * 0.62], seed, true);
    const big = (alone ? (wide ? 600 : 720) : wide ? 400 : 480) * unit * (H / W < 1.2 && !wide ? 0.8 : 1);
    const show = (key, x, y, size, turn) => { const p = pictureOf(key); if (p) figure(ctx, p, x, y, size, size, look, unit, { turn, edge: 9 }); };
    if (near) {
      // The face fills the frame: on a phone the thumbnail is as small as a stamp.
      const s = ((wide ? 1.5 : H / W < 1.5 ? 1.15 : 0.98) * H) / (345 * plan.person.tall); const box = canvasOf(420 * s, 560 * s); const act = ['surprised', 'sad', 'cheer', 'think'].includes(plan.act) ? plan.act : 'surprised';
      folk(box.getContext('2d'), plan.person, { x: 210 * s, y: 545 * s, scale: s, act, flip: wide, talks: true, half: true }, act === 'cheer' ? 0.62 : 1.06);
      const head = wide ? H * 0.5 : H * (H / W < 1.5 ? 0.66 : 0.6); const x = W * (layout === 'shadow' ? (wide ? 0.69 : 0.4) : wide ? 0.74 : 0.5); const middle = box.getContext('2d').getImageData(Math.round(box.width / 2), 0, 1, box.height).data; let crown = 0; while (crown < box.height - 1 && middle[crown * 4 + 3] < 128) crown++; const up = crown + 56 * s; // from the top of the box to the middle of the face
      if (layout === 'shadow') { const k = wide ? 0.95 : 1.02; const [w, h] = [box.width * k, box.height * k]; const hx = W * (wide ? 0.9 : 0.8); const hy = head - H * (wide ? 0.24 : 0.09); shadowOne(ctx, box, hx, hy + h / 2 - up * k, w, h, [hx, hy, 92 * s * k], look, unit); }
      if (face) { const k = (wide ? 0.31 : H / W < 1.5 ? 0.44 : 0.52) * (layout === 'shadow' ? 0.94 : 1) * W / face.wide; const [w, h] = [face.canvas.width * k, face.canvas.height * k]; const column = face.canvas.getContext('2d').getImageData(Math.round(face.head[0]), 0, 1, face.canvas.height).data; let hair = 0; while (hair < face.canvas.height - 1 && column[hair * 4 + 3] < 128) hair++; const y = Math.max(head - face.head[1] * k, H * (wide ? 0.07 : H / W < 1.5 ? 0.41 : 0.452) - hair * k); figure(ctx, face.canvas, x + w / 2 - face.head[0] * k, y + h / 2, w, h, look, unit, { lit: wide ? -1 : 1, edge: layout === 'shadow' ? 6 : 12 }); }
      else figure(ctx, box, x, head + box.height / 2 - up, box.width, box.height, look, unit, { lit: wide ? -1 : 1, edge: layout === 'shadow' ? 6 : 13 });
    } else {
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
    }
    finish(ctx, W, H, look, seed, wide);
    if (items[0] && near) { const [x, y] = wide ? [W * 0.41, H * 0.79] : [W * 0.77, H * 0.87]; const size = (wide ? 330 : 370) * unit; show(items[0], x, y, size, wide ? -0.08 : 0.1); arrow(ctx, wide ? [W * 0.13, H * 0.74] : [W * 0.16, H * 0.9], wide ? [x - size * 0.6, y + 10 * unit] : [x - size * 0.62, y + 20 * unit], '#ff1f3d', unit, wide ? 0.22 : -0.22); } else if (items[0]) { show(items[0], ix, iy, big, wide ? -0.06 : 0.07); ring(ctx, ix, iy, big * (wide ? 0.55 : 0.6), '#ff1f3d', unit); }
  }
  // Feeds cover the edges with buttons, so the words stay away from them.
  const top = H * (wide ? 0.06 : H / W > 1.5 ? 0.09 : 0.05);
  const tall = H * (wide ? 0.44 : H / W > 1.5 ? 0.27 : 0.32);
  const small = 58 * unit; const has = Boolean(idea.badge);
  frame(ctx, W, H, look);
  badge(ctx, idea.badge, font, W * 0.06, top + small * 0.8, small, look);
  title(ctx, idea.text, font, [W * 0.06, top + (has ? small * 2.1 : 0), W * (wide ? 0.52 : 0.88), wide ? H * (picture ? (has ? 0.72 : 0.82) : 0.43) : tall * 1.08], look, { most: wide ? 4 : 3, left: wide, seed });
  const blob = await new Promise((resolve) => { canvas.toBlob(resolve, 'image/jpeg', 0.95); });
  if (!blob) throw new Error('Hindi nagawa ang thumbnail. Subukan ulit.');
  return blob;
}
export const shapeOfSize = (w, h) => Object.entries(COVER_SIZES).sort((a, b) => abs(a[1][0] / a[1][1] - w / h) - abs(b[1][0] / b[1][1] - w / h))[0][0];

// The person of a drawn or 3D style, cut out. cast: the words that decide how the person looks, the same as in the video.
export async function faceOf(draw, style, cast = '', actor = '') {
  const [{ planScene, readyScene }, { komiksFace }, { blokeFace }] = await Promise.all([import('./toon.js'), import('./komiks.js'), import('./bloke.js')]);
  const plan = planScene({ say: '', picture: '', draw: { ...draw, act: ['surprised', 'sad', 'cheer'].includes(draw?.act) ? draw.act : 'surprised', weather: 'clear' } }, 1, 9, cast, actor || '', style); await readyScene(plan);
  return style === 'komiks' ? komiksFace(plan) : blokeFace(plan);
}
// A whole thumbnail for a video, for the nodes, the editor and the bots. how: 'design' or 'picture'. scenes: of a drawn video, else empty.
// askAi(values) -> the answer of the server, or throws an error with status; onSay tells what is going on. Returns { blob, note }.
export async function makeCover({ topic = '', said = '', wish = '', how = 'design', frame: shot = null, people = false, setting = {}, to = 'tl', size, scenes = [], spare = '', askAi, onSay = () => {}, signal, password, layout = '', more = false, exact = '', tag = '' }) { // exact: the words as they are, with the things that were chosen and no others; the AI is not asked
  const about = [topic && `Paksa: ${topic}`, said].filter(Boolean).join('\n').slice(0, 5500) || wish;
  const shape = shapeOfSize(...size);
  const notes = [];
  let idea;
  if (exact) { await loadArt().catch(() => {}); const lead = scenes.find((s) => s.draw); const felt = scenes.map((s) => s.draw?.act); if (layout === 'split' && setting.show) setting = { ...setting, show: setting.show.slice(0, 1) }; /* one thing beside the person, a second would hide behind the words */ idea = { text: exact, badge: tag, hooks: [], draw: { ...lead?.draw, show: setting.show?.length ? [] : (lead?.draw?.show || []).slice(0, 2), act: felt.includes('sad') ? 'sad' : 'surprised' }, picture: '' }; } else onSay('Iniisip ng AI ang thumbnail');
  if (!idea) try {
    idea = await askAi({ kind: 'cover', to, about, wish });
    if (!idea.text) throw Object.assign(new Error('Walang salita'), { status: 502 });
  } catch (error) {
    if (signal?.aborted || ![429, 502, 503].includes(error.status)) throw error;
    const lead = scenes.find((s) => s.draw);
    await loadArt();
    idea = { text: wish || spare || (topic || said).split(/\s+/).slice(0, 5).join(' '), badge: '', draw: { show: lead ? [] : guess(about, 3), ...lead?.draw, act: 'surprised' }, picture: '' };
    notes.push('Simple muna dahil abala ang AI');
  }
  // The thumbnail plays where the video plays, with the things of the owner before those of the AI.
  idea.draw = { ...idea.draw, ...(setting.place && { place: setting.place, fixed: true }), ...(setting.time && { time: setting.time }), ...(setting.weather && { weather: setting.weather }), ...(setting.who && { who: setting.who }), ...(setting.show?.length && { show: [...new Set([...setting.show, ...(idea.draw?.show || [])])].slice(0, 3) }) };
  const cast = scenes.some((s) => s.picture) ? scenes.map((s) => s.picture).join(' ') : scenes.map((s) => s.say).join(' '); let picture = shot; let face = null; const own3d = ['piksel', 'bloke', 'block', 'komiks', 'roblox'].includes(setting.style); let things = setting.chosen && !['piksel', 'bloke', 'block', 'komiks', 'roblox'].includes(setting.style) && shot ? setting.show : [];
  if ((setting.chosen || setting.place) && ['piksel', 'bloke', 'block', 'komiks', 'roblox'].includes(setting.style)) try { // a picture of its own in the style of the video, so that the place, the person and the things are all to be seen
    const { drawToon, planScene, readyScene } = await import('./toon.js'); const [w, h] = { '16:9': [1280, 720], '1:1': [960, 960], '4:5': [864, 1080] }[shape] || [720, 1280];
    const plan = planScene({ say: '', picture: '', draw: { ...idea.draw, act: 'surprised', weather: idea.draw.weather || 'clear' } }, 1, 9, cast || topic, setting.actor || '', setting.style); if (setting.engine) plan.engine = lookFor(setting.engine, plan); await readyScene(plan); plan.shots = { 100: [{ kind: 'mid', n: 0, from: 0, to: 5 }] };
    const c = canvasOf(w, h); for (const t of [0, 0.6, 1.2, 1.8]) drawToon(c.getContext('2d'), w, h, t, 5, plan);
    picture = await new Promise((ok) => { c.toBlob(ok, 'image/jpeg', 0.94); });
    if (setting.style === 'komiks') things = idea.draw.show || []; // that style shows them in shots of their own
  } catch (error) { console.warn(error); things = setting.show || []; }
  if (how === 'picture' && idea.picture) {
    try {
      if (falKey() && !may(PRICE.image)) throw new Error(overLimit());
      onSay('Gumagawa ng larawan ang AI');
      picture = await askPicture(`${idea.picture}${setting.place ? ` Setting: ${IN_ENGLISH[setting.place] || ''}.` : ''}`.slice(0, 800), ['9:16', '4:5'].includes(shape) ? '9:16' : shape, { style: 'film', signal, ...(password && { password }) });
    } catch (error) {
      if (signal?.aborted) throw error;
      notes.push(`Iginuhit muna, dahil walang AI larawan: ${error.message}`);
    }
  }
  // The character of the video itself, cut out and large: the same one that people see when they press play.
  if (own3d && layout !== 'scene' && how !== 'picture') try {
    face = await faceOf(idea.draw, setting.style, cast || topic, setting.actor); if (face) { picture = null; things = []; }
  } catch (error) { console.warn('No face of its own', error); }
  onSay('Idinidisenyo ang thumbnail');
  const story = scenes.map((s) => `${s.say} ${s.picture || ''}`).join(' ') || said; const draw = (words, plus = {}) => drawCover({ ...idea, text: words }, shape, { picture, people, things: how === 'picture' ? [] : things, story, face, cast, layout: layout === 'scene' ? '' : layout, ...plus });
  const blob = await draw(idea.text); const choices = [];
  // Two others to choose from: other words, another arrangement, another colour.
  if (more && !signal?.aborted) { const words = (idea.hooks || []).filter((t) => t && t.toLowerCase() !== idea.text.toLowerCase()); const eerie = layoutFor(idea, story) === 'shadow'; for (const [i, plus] of [{ layout: layout || (eerie ? 'close' : 'shadow'), look: eerie ? 0 : LOOKS.length - 1 }, { layout: layout || 'close', look: 2 }].entries()) try { choices.push(await draw(words[i] || idea.text, plus)); } catch (error) { console.warn(error); } }
  return { blob, choices, note: notes.join('. ') || (face ? 'Malaking mukha ng tauhan ng video mo' : shot ? 'Disenyo sa larawan ng video mo' : 'Buong disenyo, sariling larawan') };
}
