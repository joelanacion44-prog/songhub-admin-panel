// Animated 2D scenes made on this device: no key, no queue, no cost. The words of a scene choose the place, the person and the things.
import { drawBlocks } from './block.js';
import { drawCraft } from './craft.js';
import { drawStick } from './stick.js';
import { box, castOf, clamp, ease, INK, limb, oval, pop, thing } from './things.js';

const FPS = 30;
export const SIZES = { '9:16': [720, 1280], '16:9': [1280, 720], '1:1': [960, 960] };

// First match first: [words, thing]
const WORDS = [
  [/coin|barya|sav(e|ing)|ipon/i, 'coin'], [/piggy|alkansya|ipon/i, 'bank'], [/money|cash|bill|pera|peso|rich|wealth|yaman|kita|sweldo|salary/i, 'bill'], [/stock|invest|chart|graph|growth|profit|negosyo|business|sales|benta/i, 'chart'],
  [/house|home|bahay|estate|apartment|property/i, 'house'], [/book|stud(y|ent)|learn|read|school|aral|matuto|libro|eskwela/i, 'book'], [/phone|cellphone|mobile|app|social|tiktok|facebook/i, 'phone'], [/laptop|computer|code|online|internet|desk|work|trabaho/i, 'laptop'],
  [/food|cook|kitchen|meal|rice|eat|luto|pagkain|kain|ulam|bowl|dish/i, 'food'], [/love|heart|family|puso|mahal|pamilya|couple|friend/i, 'heart'], [/time|clock|morning|hour|oras|araw-araw|daily|deadline|every ?day/i, 'clock'], [/car|drive|road|traffic|kotse|sasakyan|jeep/i, 'car'],
  [/fish|isda|dolphin|whale/i, 'fish'], [/boat|ship|bangka|barko|sail/i, 'boat'], [/tree|forest|plant|farm|garden|puno|halaman|bukid|gubat/i, 'tree'], [/win|trophy|success|goal|champion|panalo|tagumpay|pangarap/i, 'trophy'],
  [/idea|think|tip|secret|bright|solution|ideya|isip|sikreto/i, 'bulb'], [/gift|christmas|birthday|regalo|pasko|kaarawan/i, 'gift'], [/travel|plane|trip|vacation|airport|biyahe|lakbay/i, 'plane'], [/music|song|sing|dance|kanta|musika|sayaw/i, 'note'],
  [/gym|exercise|workout|muscle|fitness|run|ehersisyo/i, 'weight'], [/camera|photo|video|film|vlog/i, 'camera'], [/shop|buy|market|store|bili|tinda|palengke/i, 'bag'], [/water|rain|drink|tubig|ulan|inom/i, 'drop'], [/safe|protect|health|doctor|ligtas|kalusugan|ingat/i, 'shield'],
];
const PLACES = [
  [/sea|ocean|beach|boat|fish|island|dagat|isda|bangka/i, 'sea'], [/night|moon|dark|star|gabi|buwan|ghost|multo/i, 'night'], [/forest|field|farm|mountain|garden|park|tree|bukid|bundok|gubat|village|probinsya/i, 'field'],
  [/city|street|building|traffic|car|office tower|urban|lungsod|kalsada/i, 'city'], [/room|kitchen|home|house|desk|office|school|table|sofa|bahay|kusina|kwarto|laptop/i, 'room'],
];
const COLORS = [['#ffd968', '#f5c23f'], ['#8fd0ff', '#6fbcf2'], ['#ffb29c', '#ff9478'], ['#a9e8c9', '#83d6ae'], ['#d5c6ff', '#bba6f5']];

// What a scene shows. i: its number, count: of how many, story: words of all scenes, for the same person everywhere.
// style: a name from STYLES, or empty for flat. set: what the user chose for the scene, who: 'lalaki', 'babae' or 'bata' when chosen.
export const PLACE_NAMES = { room: 'Bahay', city: 'Lungsod', field: 'Bukid', sea: 'Dagat', night: 'Gabi', plain: 'Simpleng kulay' };
export const LAYOUT_NAMES = { side: 'Nagtuturo', arc: 'Nag-iisip', hero: 'Malaking bagay, naglalakad', finish: 'Masaya, may confetti' };
export const THING_NAMES = { coin: 'Barya', bill: 'Pera', bank: 'Alkansya', chart: 'Paglago', house: 'Bahay', book: 'Libro', phone: 'Cellphone', laptop: 'Laptop', food: 'Pagkain', heart: 'Puso', clock: 'Orasan', car: 'Kotse', fish: 'Isda', boat: 'Bangka', tree: 'Puno', star: 'Bituin', trophy: 'Tropeo', bulb: 'Ideya', gift: 'Regalo', plane: 'Eroplano', note: 'Musika', weight: 'Ehersisyo', camera: 'Camera', bag: 'Pamimili', drop: 'Tubig', shield: 'Ligtas' };
export function planScene({ say = '', picture = '', motion = '', set = {} }, i, count, story = picture, who = '', style = '') {
  const text = `${say} ${picture}`;
  const things = [...new Set(WORDS.filter(([re]) => re.test(text)).map(([, thing]) => thing))].slice(0, i ? 3 : 2); // the title is above the first scene
  for (const thing of ['star', 'bulb', 'heart']) if (things.length < 2 && !things.includes(thing)) things.push(thing);
  const place = PLACES.find(([re]) => re.test(picture))?.[1] || PLACES.find(([re]) => re.test(say))?.[1] || ['plain', 'city', 'room', 'field'][i % 4];
  const seed = [...story].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7);
  return {
    style, seed,
    things: set.things?.length ? set.things : things, place: set.place || place, colors: COLORS[(seed + i) % COLORS.length],
    layout: set.layout || (i === count - 1 && count > 1 ? 'finish' : ['side', 'arc', 'hero'][i % 3]),
    camera: /pull|out|away/i.test(motion) ? 'out' : /side|left|right|pan|orbit/i.test(motion) ? 'pan' : 'in',
    person: {
      long: who ? who === 'babae' : /\b(woman|girl|mother|lady|she|her|babae|nanay|ate|lola)\b/i.test(story), child: who ? who === 'bata' : /\b(child|boy|girl|kid|bata)\b/i.test(story),
      skin: ['#c98a5e', '#b5764a', '#dca47a'][seed % 3], hair: ['#2b2026', '#4a2f24'][seed % 2], shirt: ['#ff7352', '#5b7bd6', '#3fae7c', '#ffffff'][seed % 4],
    },
  };
}

function backdrop(ctx, { place, colors: [base, shade] }, w, h, ground, u, t) {
  const sky = { sea: '#a9dcff', night: '#232052', field: '#bfe6ff', city: base, room: base, plain: base }[place];
  box(ctx, -w, -h, w * 3, h * 3, sky);
  if (place === 'plain') {
    for (let i = 0; i < 12; i++) {
      ctx.fillStyle = shade;
      ctx.beginPath();
      ctx.moveTo(w / 2, ground - 260 * u);
      const a = i * Math.PI / 6 + t * 0.06;
      ctx.arc(w / 2, ground - 260 * u, w + h, a, a + Math.PI / 12);
      ctx.fill();
    }
  }
  if (place === 'night') {
    for (let i = 0; i < 40; i++) oval(ctx, (i * 197.3) % w, (i * 83.7) % (ground * 0.8), (1.500 + (i % 3)) * u, (1.500 + (i % 3)) * u, `rgba(255,255,255,${0.45 + 0.4 * Math.sin(t * 2 + i)})`);
    oval(ctx, w * 0.78, ground * 0.24, 58 * u, 58 * u, '#fff3c4');
    oval(ctx, w * 0.78 + 24 * u, ground * 0.24 - 10 * u, 50 * u, 50 * u, sky);
  } else if (place === 'sea' || place === 'field') {
    oval(ctx, w * 0.8, ground * 0.22, 62 * u, 62 * u, '#ffd968');
    for (let i = 0; i < 3; i++) {
      const x = ((i * 0.42 + t * 0.012) % 1.3 - 0.15) * w;
      const y = ground * (0.2 + 0.13 * i);
      for (const [dx, r] of [[-44, 26], [0, 38], [44, 28]]) oval(ctx, x + dx * u, y, r * 1.3 * u, r * u, '#fff');
    }
  }
  if (place === 'city' || place === 'night') {
    const wall = place === 'night' ? '#38347a' : shade;
    for (let i = -1; i < 9; i++) {
      const tall = (180 + ((i + 3) * 97) % 240) * u;
      const x = i * w / 7 + 6 * u;
      box(ctx, x, ground - tall, w / 7 - 12 * u, tall, wall);
      for (let y = ground - tall + 20 * u; y < ground - 40 * u; y += 44 * u) for (const k of [0.2, 0.58]) box(ctx, x + k * w / 7, y, 18 * u, 22 * u, (i * 7 + Math.round(y)) % 3 ? 'rgba(255,255,255,.28)' : '#fff3c4');
    }
  }
  if (place === 'field') {
    oval(ctx, w * 0.2, ground + 60 * u, w * 0.6, 250 * u, '#8fdcb5');
    oval(ctx, w * 0.9, ground + 60 * u, w * 0.6, 200 * u, '#6ccb9b');
    thing(ctx, 'tree', w * 0.08, ground - 70 * u, 190 * u, Math.sin(t) * 0.015);
    thing(ctx, 'tree', w * 0.94, ground - 60 * u, 160 * u, Math.sin(t + 1) * 0.015);
  }
  if (place === 'room') {
    const x = w * 0.62;
    box(ctx, x, ground - 520 * u, 230 * u, 230 * u, '#fff', 8 * u);
    box(ctx, x + 14 * u, ground - 506 * u, 202 * u, 202 * u, '#a9dcff');
    oval(ctx, x + 160 * u, ground - 450 * u, 26 * u, 26 * u, '#ffd968');
    box(ctx, x + 109 * u, ground - 506 * u, 12 * u, 202 * u, '#fff');
    box(ctx, w * 0.06, ground - 440 * u, 200 * u, 14 * u, '#a8683f');
    ['#ff7352', '#5b7bd6', '#fff', '#3fae7c'].forEach((c, i) => box(ctx, w * 0.06 + (16 + i * 34) * u, ground - (520 + (i % 2) * 20) * u, 28 * u, (80 + (i % 2) * 20) * u, c));
  }
  const floor = { sea: '#f2d9a2', night: '#2f2b66', field: '#4fb98a', city: '#5a5363', room: '#a8683f', plain: shade }[place];
  if (place === 'sea') {
    box(ctx, -w, ground - 130 * u, w * 3, 150 * u, '#5fa6dd');
    for (let i = 0; i < 9; i++) box(ctx, ((i * 0.27 + t * 0.02) % 1.2 - 0.1) * w, ground - (110 - (i % 3) * 34) * u, 90 * u, 6 * u, '#d9f1ff', 3 * u);
  }
  box(ctx, -w, ground, w * 3, h * 2, floor);
  if (place === 'city') for (let i = -1; i < 6; i++) box(ctx, i * w / 4, ground + 90 * u, w / 8, 12 * u, '#ffd968');
}

function person(ctx, p, x, ground, u, t, mood) {
  const s = u * (p.child ? 0.78 : 1);
  const walk = mood === 'walk' ? Math.sin(t * 8) : 0;
  const bounce = mood === 'cheer' ? Math.abs(Math.sin(t * 5)) * 26 : Math.sin(t * 2.4) * 4;
  oval(ctx, x, ground + 8 * s, 90 * s, 14 * s, 'rgba(0,0,0,.18)');
  ctx.save();
  ctx.translate(x, ground);
  ctx.scale(s, s);
  const up = mood === 'cheer' ? bounce : 0;
  limb(ctx, [[-22, -150 - up], [-24 - walk * 26, -76 - up / 2], [-26 - walk * 44, -8 - up]], 34, '#34405f');
  limb(ctx, [[22, -150 - up], [24 + walk * 26, -76 - up / 2], [26 + walk * 44, -8 - up]], 34, '#3d4a6c');
  box(ctx, -56 - walk * 44, -16 - up, 50, 20, INK, 8);
  box(ctx, 8 + walk * 44, -16 - up, 50, 20, INK, 8);
  ctx.translate(0, -bounce);
  if (p.long) box(ctx, -62, -420, 124, 170, p.hair, 50);
  box(ctx, -56, -310, 112, 178, p.shirt, 34);
  box(ctx, 18, -310, 38, 178, 'rgba(0,0,0,.1)', 30);
  const arms = {
    cheer: [[-96, -350, -84, -430], [96, -350, 84, -430]],
    point: [[-86, -230, -66, -160], [104, -300, 158, -350 + Math.sin(t * 4) * 8]],
    think: [[-86, -220, -20, -200], [84, -230, 34, -318]],
    walk: [[-70 - walk * 24, -230, -66 - walk * 56, -170], [70 + walk * 24, -230, 66 + walk * 56, -170]],
  }[mood];
  for (const [i, [ax, ay, bx, by]] of arms.entries()) {
    const side = i ? 1 : -1;
    limb(ctx, [[side * 48, -284], [ax, ay]], 30, p.shirt);
    if (i) limb(ctx, [[side * 48, -284], [ax, ay]], 30, 'rgba(0,0,0,.08)');
    limb(ctx, [[ax, ay], [bx, by]], 24, p.skin);
    oval(ctx, bx, by, 17, 17, p.skin);
  }
  box(ctx, -16, -334, 32, 36, p.skin, 10);
  oval(ctx, 0, -384, 58, 62, p.skin);
  ctx.fillStyle = p.hair;
  ctx.beginPath();
  ctx.moveTo(-60, -380);
  ctx.bezierCurveTo(-72, -470, 72, -476, 60, -380);
  ctx.bezierCurveTo(50, -420, 10, -424, -20, -424);
  ctx.bezierCurveTo(-46, -418, -54, -400, -60, -380);
  ctx.fill();
  const blink = t % 3.1 > 2.95 ? 1.5 : 8;
  for (const side of [-1, 1]) {
    oval(ctx, side * 21 + 3, -384, 7, blink, INK);
    limb(ctx, [[side * 21 - 9, -404 - (mood === 'think' ? side * 5 : 0)], [side * 21 + 13, -406]], 5, p.hair);
    oval(ctx, side * 36, -362, 10, 6, 'rgba(220,70,50,.25)');
  }
  const talk = mood === 'cheer' ? 13 : 3 + Math.abs(Math.sin(t * 9)) * 8;
  oval(ctx, 2, -353, 15, talk, '#6b1f24');
  if (talk > 7) box(ctx, -8, -353 - talk * 0.75, 20, 5, '#fff', 2);
  ctx.restore();
}

// The styles somebody can choose, besides flat.
const STYLES = { block: drawBlocks, craft: drawCraft, stick: drawStick };

// The picture of a scene at time t, of so many seconds.
export function drawToon(ctx, w, h, t, seconds, plan) {
  const part = clamp(t / seconds);
  if (STYLES[plan.style]) { STYLES[plan.style](ctx, w, h, t, part, plan); return; }
  const cast = castOf(plan, w, h, t, part);
  const { u, ground } = cast;
  ctx.save();
  // Everything moves a little, like a camera; it starts and ends inside the picture.
  const zoom = { in: 1 + 0.12 * ease(part), out: 1.12 - 0.12 * ease(part), pan: 1.1 }[plan.camera];
  ctx.translate(w / 2, h * 0.5);
  ctx.scale(zoom, zoom);
  ctx.translate(-w / 2 + (plan.camera === 'pan' ? (0.5 - part) * 0.08 * w : 0), -h * 0.5);
  backdrop(ctx, plan, w, h, ground, u, t);
  if (cast.hero) oval(ctx, w / 2, ground - 420 * u, 205 * u * pop(t / 0.5), 205 * u * pop(t / 0.5), 'rgba(255,255,255,.55)');
  if (cast.finish) {
    for (let i = 0; i < 46; i++) {
      const fall = (i * 61.7 + t * (150 + (i % 5) * 34)) % (ground / u);
      ctx.save();
      ctx.translate(((i * 137.5) % (w / u)) * u + Math.sin(t * 2 + i) * 14 * u, fall * u);
      ctx.rotate(t * 3 + i);
      box(ctx, -7 * u, -4 * u, 14 * u, 8 * u, ['#ff7352', '#fff', '#5b7bd6', '#3fae7c', '#ffd968'][i % 5]);
      ctx.restore();
    }
  }
  for (const it of cast.things) thing(ctx, it.name, it.x, it.y, it.size, it.turn);
  person(ctx, plan.person, cast.person.x, cast.person.y, cast.person.scale, t, cast.person.mood);
  ctx.restore();
}

// Makes the clip of a scene. onFrame(canvas, part) sees every picture; stopped() ends it early with null.
export const makeToon = (plan, shape, seconds, onFrame, stopped) => filmOf((ctx, width, height, time) => drawToon(ctx, width, height, time, seconds, plan), shape, seconds, onFrame, stopped);
// Any drawing as a video. draw(ctx, width, height, time) paints one frame.
export async function filmOf(draw, shape, seconds, onFrame, stopped) {
  if (!('VideoEncoder' in window)) throw new Error('Hindi kaya ng browser na ito ang animation. Gamitin ang bagong Brave, Chrome o Edge.');
  const mb = await import('./vendor/mediabunny.js');
  const [width, height] = SIZES[shape];
  const bitrate = 4e6;
  if (!await mb.canEncodeVideo('avc', { width, height, bitrate })) throw new Error('Hindi kaya ng device na ito ang gumawa ng MP4.');
  const canvas = Object.assign(document.createElement('canvas'), { width, height });
  const ctx = canvas.getContext('2d');
  const target = new mb.BufferTarget();
  const output = new mb.Output({ format: new mb.Mp4OutputFormat({ fastStart: 'in-memory' }), target });
  const video = new mb.CanvasSource(canvas, { codec: 'avc', bitrate });
  output.addVideoTrack(video, { frameRate: FPS });
  await output.start();
  try {
    const frames = Math.round(seconds * FPS);
    for (let i = 0; i < frames; i++) {
      if (stopped()) { await output.cancel(); return null; }
      draw(ctx, width, height, i / FPS);
      await video.add(i / FPS, 1 / FPS);
      if (i % 5 === 0) {
        onFrame(canvas, i / frames);
        await new Promise((resolve) => { setTimeout(resolve); }); // lets the page breathe
      }
    }
    await output.finalize();
  } catch (error) {
    if (output.state !== 'finalized') await output.cancel().catch(() => {});
    throw error;
  }
  return new Blob([target.buffer], { type: 'video/mp4' });
}
