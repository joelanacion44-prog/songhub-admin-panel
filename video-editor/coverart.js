// A thumbnail that is designed, not taken from the video: a place, a big person with a feeling, the thing it is about and large words.
import { bring, guess, loadArt, pictureOf } from './art.js';
import { askPicture, falKey, may, overLimit, PRICE } from './paid.js';
import { folk } from './folk.js';
import { drawPlace, planStage, prepare } from './stage.js';
import { FONTS, loadFont } from './styles.js';

const { abs, cos, max, min, PI, sin } = Math;
export const COVER_SIZES = { '9:16': [1080, 1920], '16:9': [1920, 1080], '1:1': [1080, 1080], '4:5': [1080, 1350] };
const COLOURS = [['#ffd21f', '#ff3d2e'], ['#5cf0ff', '#ff2e93'], ['#c6ff3d', '#6a35ff'], ['#ffffff', '#ff6a00'], ['#ffe04a', '#0a7cff']]; // the strong words, the label
const canvasOf = (width, height) => Object.assign(document.createElement('canvas'), { width: Math.ceil(width), height: Math.ceil(height) });

// A picture with a white border and a shadow, like a sticker.
function sticker(ctx, picture, x, y, w, h, wide, turn = 0) {
  const shape = canvasOf(picture.width, picture.height);
  const s = shape.getContext('2d');
  s.drawImage(picture, 0, 0);
  s.globalCompositeOperation = 'source-in';
  s.fillStyle = '#ffffff';
  s.fillRect(0, 0, shape.width, shape.height);
  const [bw, bh] = [w + wide * 6, h + wide * 6];
  const whole = canvasOf(bw, bh);
  const c = whole.getContext('2d');
  for (let i = 0; i < 24; i++) c.drawImage(shape, wide * 3 + cos((i * PI) / 12) * wide, wide * 3 + sin((i * PI) / 12) * wide, w, h);
  c.drawImage(picture, wide * 3, wide * 3, w, h);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(turn);
  Object.assign(ctx, { shadowColor: 'rgba(0,0,0,.45)', shadowBlur: wide * 4, shadowOffsetY: wide * 1.6 });
  ctx.drawImage(whole, -bw / 2, -bh / 2);
  ctx.restore();
}
function rays(ctx, W, H, x, y, colour) {
  ctx.save();
  ctx.globalAlpha = 0.3;
  ctx.fillStyle = colour;
  for (let i = 0; i < 16; i++) { const a = (i * PI) / 8; ctx.beginPath(); ctx.moveTo(x, y); ctx.arc(x, y, W + H, a, a + PI / 16); ctx.fill(); }
  ctx.globalAlpha = 1;
  const glow = ctx.createRadialGradient(x, y, 0, x, y, max(W, H) * 0.55);
  glow.addColorStop(0, 'rgba(255,255,255,.75)');
  glow.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);
  ctx.restore();
}
// Words as large as they fit in the box, at most so many lines; the last line stands out.
function words(ctx, text, font, [x, y, w, h], most, [strong], left) {
  const list = text.toUpperCase().split(/\s+/).filter(Boolean);
  const weight = FONTS[font] || 900;
  let best = null;
  const cuts = (from, lines) => { // every way to divide the words
    if (from === list.length) { try1(lines); return; }
    if (lines.length === most) return;
    for (let to = from + 1; to <= list.length; to++) cuts(to, [...lines, list.slice(from, to).join(' ')]);
  };
  const try1 = (lines) => {
    ctx.font = `${weight} 100px "${font}", sans-serif`;
    const wide = max(...lines.map((l) => ctx.measureText(l).width));
    const size = min((w / wide) * 92, h / (lines.length * 1.08));
    if (!best || size > best.size) best = { size, lines };
  };
  cuts(0, []);
  if (!best) return;
  const { size, lines } = best;
  ctx.save();
  ctx.font = `${weight} ${size}px "${font}", sans-serif`;
  Object.assign(ctx, { textAlign: left ? 'left' : 'center', textBaseline: 'middle', lineJoin: 'round', strokeStyle: '#0b0713' });
  ctx.translate(left ? x : x + w / 2, y + h / 2);
  ctx.rotate(-0.025);
  lines.forEach((l, i) => {
    const at = (i - (lines.length - 1) / 2) * size * 1.08;
    ctx.save();
    Object.assign(ctx, { shadowColor: 'rgba(0,0,0,.55)', shadowBlur: size * 0.12, shadowOffsetY: size * 0.07, lineWidth: size * 0.24 });
    ctx.strokeText(l, 0, at);
    ctx.restore();
    ctx.fillStyle = i === lines.length - 1 ? strong : '#ffffff';
    ctx.fillText(l, 0, at);
  });
  ctx.restore();
}
function label(ctx, text, font, x, y, size, colour) {
  if (!text) return;
  ctx.save();
  ctx.font = `${FONTS[font] || 900} ${size}px "${font}", sans-serif`;
  const w = ctx.measureText(text.toUpperCase()).width + size * 1.1;
  ctx.translate(x, y);
  ctx.rotate(-0.04);
  ctx.fillStyle = colour;
  Object.assign(ctx, { shadowColor: 'rgba(0,0,0,.4)', shadowBlur: size * 0.3, shadowOffsetY: size * 0.1 });
  ctx.beginPath(); ctx.roundRect(0, -size * 0.8, w, size * 1.6, size * 0.3); ctx.fill();
  ctx.shadowColor = 'transparent';
  Object.assign(ctx, { fillStyle: '#ffffff', textAlign: 'left', textBaseline: 'middle' });
  ctx.fillText(text.toUpperCase(), size * 0.55, size * 0.04);
  ctx.restore();
}
const imageOf = (blob) => createImageBitmap(blob);

// idea: { text, badge, draw }; picture: a Blob made by an AI, which takes the place of what is drawn. story: the words of the video, for the same person.
export async function drawCover(idea, shape, { picture = null, story = '', font = 'Anton' } = {}) {
  const [W, H] = COVER_SIZES[shape] || COVER_SIZES['9:16'];
  const canvas = canvasOf(W, H);
  const ctx = canvas.getContext('2d');
  await loadFont(font);
  await document.fonts.load(`${FONTS[font] || 900} 80px "${font}"`, idea.text).catch(() => {});
  const seed = [...(idea.text + story.slice(0, 80))].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7);
  const colours = COLOURS[seed % COLOURS.length];
  const wide = W > H;
  const unit = min(W, H) / 1080;
  if (picture) {
    const image = await imageOf(picture);
    const fit = max(W / image.width, H / image.height);
    ctx.drawImage(image, (W - image.width * fit) / 2, (H - image.height * fit) / 2, image.width * fit, image.height * fit);
    const shade = ctx.createLinearGradient(0, 0, 0, H * 0.55);
    shade.addColorStop(0, 'rgba(0,0,0,.72)');
    shade.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, W, H);
  } else {
    const plan = planStage({ say: idea.text, picture: '', draw: { ...idea.draw, own: true } }, 1, 9, story || idea.text, '', seed);
    await prepare(plan);
    const items = plan.items || [];
    await bring(items);
    drawPlace(ctx, W, H, 1.7, plan);
    const alone = plan.act === 'view' || idea.draw?.who === 'nobody';
    const [px, ix] = alone ? [0, wide ? W * 0.72 : W / 2] : wide ? [W * 0.77, W * 0.3] : [W * 0.3, W * 0.73];
    const iy = wide ? H * 0.75 : H * (alone ? 0.67 : H / W < 1.5 ? 0.74 : 0.62);
    rays(ctx, W, H, alone ? W / 2 : wide ? W * 0.6 : W * 0.5, H * 0.62, colours[0]);
    const big = (alone ? (wide ? 600 : 720) : wide ? 470 : 520) * unit * (H / W < 1.2 && !wide ? 0.8 : 1);
    const show = (key, x, y, size, turn) => { const p = pictureOf(key); if (p) sticker(ctx, p, x, y, size, size, 11 * unit, turn); };
    if (items[1]) show(items[1], ix + (wide ? 330 : alone ? 300 : 150) * unit, iy - (wide ? 30 : alone ? 330 : H / W < 1.5 ? 250 : 400) * unit, big * 0.52, 0.16);
    if (items[2]) show(items[2], alone ? ix - 320 * unit : ix - (wide ? 330 : 40) * unit, iy + (wide ? 60 : 330) * unit, big * 0.48, -0.14);
    if (!alone) {
const square = !wide && H / W < 1.5;
      const s = ((wide ? 0.8 : square ? 0.6 : 0.5) * H) / (345 * plan.person.tall); // a child is as large here
      const box = canvasOf(420 * s, 560 * s);
      const act = ['surprised', 'cheer', 'sad', 'think', 'point', 'hold'].includes(plan.act) ? plan.act : 'surprised';
      folk(box.getContext('2d'), plan.person, { x: 210 * s, y: 545 * s, scale: s, act: act === 'hold' ? 'point' : act, flip: wide, talks: true, half: true }, act === 'cheer' ? 0.62 : 1.06);
      sticker(ctx, box, px, H + 30 * unit - (265 - 160 * plan.person.tall) * s, box.width, box.height, 11 * unit); // cut at the waist by the lower edge
    }
    if (items[0]) show(items[0], ix, iy, big, wide ? -0.06 : 0.07);
    if (!alone && wide && items[0]) { // a bent arrow from the person to the thing
      ctx.save();
      const [x0, y0, x1, y1] = [W * 0.58, H * 0.62, ix + big * 0.55, iy - big * 0.25];
      const [mx, my] = [(x0 + x1) / 2, min(y0, y1) - 70 * unit];
      const a = Math.atan2(y1 - my, x1 - mx);
      for (const [colour, w] of [['#ffffff', 42], [colours[1], 24]]) {
        Object.assign(ctx, { strokeStyle: colour, lineWidth: w * unit, lineCap: 'round', lineJoin: 'round' });
        ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo(mx, my, x1, y1);
        ctx.moveTo(x1 - cos(a - 0.6) * 62 * unit, y1 - sin(a - 0.6) * 62 * unit); ctx.lineTo(x1, y1); ctx.lineTo(x1 - cos(a + 0.6) * 62 * unit, y1 - sin(a + 0.6) * 62 * unit);
        ctx.stroke();
      }
      ctx.restore();
    }
    const edge = ctx.createLinearGradient(0, 0, 0, H * 0.5);
    edge.addColorStop(0, 'rgba(8,4,24,.62)');
    edge.addColorStop(1, 'rgba(8,4,24,0)');
    ctx.fillStyle = edge;
    ctx.fillRect(0, 0, W, H * 0.5);
  }
  // Feeds cover the edges with buttons, so the words stay away from them.
  const top = H * (wide ? 0.06 : H / W > 1.5 ? 0.09 : 0.05);
  const tall = H * (wide ? 0.44 : H / W > 1.5 ? 0.27 : 0.32);
  const badge = 54 * unit;
  const has = Boolean(idea.badge);
  label(ctx, idea.badge, font, W * 0.05, top + badge * 0.7, badge, colours[1]);
  words(ctx, idea.text, font, [W * 0.05, top + (has ? badge * 2 : 0), W * (wide ? 0.62 : 0.9), tall - (has ? badge * (wide ? 1.4 : 1.2) : 0)], 3, colours, wide);
  const blob = await new Promise((resolve) => { canvas.toBlob(resolve, 'image/jpeg', 0.92); });
  if (!blob) throw new Error('Hindi nagawa ang thumbnail. Subukan ulit.');
  return blob;
}
export const shapeOfSize = (w, h) => Object.entries(COVER_SIZES).sort((a, b) => abs(a[1][0] / a[1][1] - w / h) - abs(b[1][0] / b[1][1] - w / h))[0][0];

// A whole thumbnail for a video, for the nodes, the editor and the bots. how: 'design' or 'picture'. scenes: of a drawn video, else empty.
// askAi(values) -> the answer of the server, or throws an error with status; onSay tells what is going on. Returns { blob, note }.
export async function makeCover({ topic = '', said = '', wish = '', how = 'design', to = 'tl', size, scenes = [], spare = '', askAi, onSay = () => {}, signal, password }) {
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
  let picture = null;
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
  return { blob: await drawCover(idea, shape, { picture, story: scenes.map((s) => `${s.say} ${s.picture || ''}`).join(' ') || said }), note: notes.join('. ') || 'Gawa ng AI, hindi kuha sa video' };
}
