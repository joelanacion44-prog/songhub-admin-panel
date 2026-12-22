// Animated 2D scenes made on this device: no key, no queue, no cost. The words of a scene choose the place, the person and the things.
const INK = '#1d1a20';
const FPS = 30;
export const SIZES = { '9:16': [720, 1280], '16:9': [1280, 720], '1:1': [960, 960] };

// Things in a field of 100 by 100: pairs of colour and path.
const THINGS = {
  coin: [['#e0ae33', 'M50 6a44 44 0 1 0 .1 0z'], ['#ffd968', 'M46 10a40 40 0 1 0 .1 0z'], ['#b98a1f', 'M38 28h14c18 0 18 26 0 26h-6v18h-8zM46 35v12h5c8 0 8-12 0-12z']],
  bill: [['#3fae7c', 'M4 24h92v54H4z'], ['#6ddba6', 'M10 30h80v42H10z'], ['#3fae7c', 'M50 36a15 15 0 1 0 .1 0z'], ['#f3eee9', 'M47 41h6v20h-6z']],
  bank: [['#ffa9c0', 'M20 34c18-20 56-16 62 8l10 4v16l-10 4c-3 6-6 9-10 11v13H58V80H42v10H28V76C8 66 8 46 20 34z'], ['#e07a98', 'M40 24h22v6H40zM88 48h6v12h-6z'], [INK, 'M70 42a4 4 0 1 0 .1 0z']],
  chart: [['#f3eee9', 'M4 8h92v84H4z'], ['#8fd0ff', 'M14 62h16v20H14z'], ['#ffd968', 'M36 48h16v34H36z'], ['#ff7352', 'M58 30h16v52H58z'], ['#3fae7c', 'M12 50l22-14 14 6 26-24-6-2 18-6-2 18-5-5-28 28-15-6-20 13z']],
  house: [['#f3eee9', 'M16 44h68v48H16z'], ['#ff7352', 'M50 6l46 42H4z'], ['#a8683f', 'M42 60h18v32H42z'], ['#8fd0ff', 'M22 54h14v14H22zM66 54h14v14H66z']],
  book: [['#d94e31', 'M8 18h40v68H8zM52 18h40v68H52z'], ['#fff', 'M12 14c14-4 28-2 36 6v60c-10-7-24-9-36-5zM88 14c-14-4-28-2-36 6v60c10-7 24-9 36-5z'], ['#c9c1ba', 'M18 28h22v4H18zM18 40h22v4H18zM18 52h16v4H18zM60 28h22v4H60zM60 40h22v4H60zM60 52h16v4H60z']],
  phone: [[INK, 'M26 4h48a8 8 0 0 1 8 8v76a8 8 0 0 1-8 8H26a8 8 0 0 1-8-8V12a8 8 0 0 1 8-8z'], ['#8fd0ff', 'M25 14h50v66H25z'], ['#ff7352', 'M50 60c-22-14-16-28-8-28 5 0 8 5 8 5s3-5 8-5c8 0 14 14-8 28z']],
  laptop: [['#c9c1ba', 'M14 16h72v52H14z'], ['#8fd0ff', 'M20 22h60v40H20z'], ['#f3eee9', 'M2 70h96l-6 12H8z'], ['#fff', 'M28 30h30v5H28zM28 42h44v5H28z']],
  food: [['#fff', 'M4 48h92c0 26-20 40-46 40S4 74 4 48z'], ['#ffd968', 'M14 48c4-22 24-26 36-20 14-8 32 0 36 20z'], ['#6ddba6', 'M30 34l10-8 6 10zM60 30l12-4-2 12z'], ['#ff7352', 'M48 36a7 7 0 1 0 .1 0z']],
  heart: [['#d94e31', 'M50 92C-10 52 8 10 32 10c12 0 18 12 18 12s6-12 18-12c24 0 42 42-18 82z'], ['#ff7352', 'M47 86C-6 50 10 14 32 14c12 0 18 12 18 12 2 20-3 40-3 60z']],
  clock: [[INK, 'M50 4a46 46 0 1 0 .1 0z'], ['#fff', 'M50 12a38 38 0 1 0 .1 0z'], [INK, 'M47 24h6v26l16 12-4 5-18-13z'], ['#ff7352', 'M50 45a5 5 0 1 0 .1 0z']],
  car: [['#8fd0ff', 'M28 30h36l16 22H18z'], ['#ff7352', 'M6 50h86a6 6 0 0 1 6 6v18H2V56z'], [INK, 'M24 62a13 13 0 1 0 .1 0zM76 62a13 13 0 1 0 .1 0z'], ['#c9c1ba', 'M24 69a6 6 0 1 0 .1 0zM76 69a6 6 0 1 0 .1 0z']],
  fish: [['#5fa6dd', 'M74 50l24-22v44z'], ['#8fd0ff', 'M4 50c16-32 52-34 76 0-24 34-60 32-76 0z'], ['#5fa6dd', 'M36 28l12-16 10 20zM40 48c8 0 14 6 14 6s-8 10-16 6z'], ['#fff', 'M22 38a7 7 0 1 0 .1 0z'], [INK, 'M21 42a3.500 3.500 0 1 0 .1 0z']],
  boat: [['#a8683f', 'M4 62h92L82 90H18z'], ['#d79a69', 'M4 62h92l-4 8H8z'], [INK, 'M47 8h5v54h-5z'], ['#fff', 'M55 12l32 42H55z'], ['#ffd968', 'M44 20v34H18z']],
  tree: [['#a8683f', 'M44 58h12v38H44z'], ['#3fae7c', 'M50 2c26 0 40 20 32 38 10 16-6 28-32 28S8 56 18 40C10 22 24 2 50 2z'], ['#6ddba6', 'M42 8c16 0 26 14 18 26 2 14-14 24-30 20C20 50 20 42 24 36 16 22 26 8 42 8z']],
  star: [['#e0ae33', 'M50 4l14 30 34 4-25 23 7 34-30-17-30 17 7-34L2 38l34-4z'], ['#ffd968', 'M50 4l14 30 34 4-25 23-23-1z']],
  trophy: [['#ffd968', 'M24 8h52v26c0 20-10 30-26 32-16-2-26-12-26-32z'], ['#e0ae33', 'M62 8h14v26c0 18-8 28-22 31 8-10 10-34 8-57zM45 64h10v14H45zM30 78h40v12H30z'], ['#e0ae33', 'M8 14h16v8h-8c0 12 4 18 12 20v8C12 48 8 34 8 14zM92 14H76v8h8c0 12-4 18-12 20v8c16-2 20-16 20-36z']],
  bulb: [['#ffd968', 'M50 4c22 0 34 16 34 32 0 18-14 24-16 38H32C30 60 16 54 16 36 16 20 28 4 50 4z'], ['#fff3c4', 'M44 12c-14 2-20 12-20 24h8c0-8 4-14 14-16z'], ['#8d9097', 'M34 78h32v7H34zM38 88h24v7H38z']],
  gift: [['#ff7352', 'M12 40h76v52H12z'], ['#d94e31', 'M6 28h88v14H6z'], ['#ffd968', 'M43 28h14v64H43z'], ['#ffd968', 'M50 28C30 28 20 8 34 6c10-2 16 14 16 22zM50 28c20 0 30-20 16-22-10-2-16 14-16 22z']],
  plane: [['#fff', 'M4 56l60-14L84 14c6-8 16-4 12 6L82 48l8 34-8 4-18-28-22 10-2 16-6 2-6-18-16-8z'], ['#8fd0ff', 'M64 42l20-28c6-8 16-4 12 6L82 48l8 34-8 4-18-28z']],
  note: [['#ffa9c0', 'M34 16l50-10v54H74V28l-30 6v44H34z'], ['#e07a98', 'M30 66a15 13 0 1 0 .1 0zM70 50a15 13 0 1 0 .1 0z']],
  weight: [[INK, 'M24 44h52v12H24z'], ['#5fa6dd', 'M14 24h14v52H14zM72 24h14v52H72z'], ['#8fd0ff', 'M4 34h10v32H4zM86 34h10v32H86z']],
  camera: [[INK, 'M8 28h20l8-12h28l8 12h20v56H8z'], ['#c9c1ba', 'M50 32a24 24 0 1 0 .1 0z'], ['#8fd0ff', 'M50 40a16 16 0 1 0 .1 0z'], ['#fff', 'M44 46a5 5 0 1 0 .1 0z']],
  bag: [['#5b7bd6', 'M12 32h76l6 60H6z'], ['#ffd968', 'M30 32c0-34 40-34 40 0h-7c0-22-26-22-26 0z'], ['#fff', 'M36 56h28v6H36z']],
  drop: [['#5fa6dd', 'M50 4c24 34 32 44 32 58a32 32 0 0 1-64 0C18 48 26 38 50 4z'], ['#d9f1ff', 'M34 50c-6 14 0 26 12 28-8-8-12-16-12-28z']],
  shield: [['#3fae7c', 'M50 4l38 12c2 40-10 64-38 80C22 80 10 56 12 16z'], ['#6ddba6', 'M50 4v92C22 80 10 56 12 16z'], ['#fff', 'M30 48l8-8 10 10 20-22 8 8-28 30z']],
};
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
// set: what the user chose for the scene, who: 'lalaki', 'babae' or 'bata' when chosen.
export const PLACE_NAMES = { room: 'Bahay', city: 'Lungsod', field: 'Bukid', sea: 'Dagat', night: 'Gabi', plain: 'Simpleng kulay' };
export const LAYOUT_NAMES = { side: 'Nagtuturo', arc: 'Nag-iisip', hero: 'Malaking bagay, naglalakad', finish: 'Masaya, may confetti' };
export const THING_NAMES = { coin: 'Barya', bill: 'Pera', bank: 'Alkansya', chart: 'Paglago', house: 'Bahay', book: 'Libro', phone: 'Cellphone', laptop: 'Laptop', food: 'Pagkain', heart: 'Puso', clock: 'Orasan', car: 'Kotse', fish: 'Isda', boat: 'Bangka', tree: 'Puno', star: 'Bituin', trophy: 'Tropeo', bulb: 'Ideya', gift: 'Regalo', plane: 'Eroplano', note: 'Musika', weight: 'Ehersisyo', camera: 'Camera', bag: 'Pamimili', drop: 'Tubig', shield: 'Ligtas' };
export function planScene({ say = '', picture = '', motion = '', set = {} }, i, count, story = picture, who = '') {
  const text = `${say} ${picture}`;
  const things = [...new Set(WORDS.filter(([re]) => re.test(text)).map(([, thing]) => thing))].slice(0, i ? 3 : 2); // the title is above the first scene
  for (const thing of ['star', 'bulb', 'heart']) if (things.length < 2 && !things.includes(thing)) things.push(thing);
  const place = PLACES.find(([re]) => re.test(picture))?.[1] || PLACES.find(([re]) => re.test(say))?.[1] || ['plain', 'city', 'room', 'field'][i % 4];
  const seed = [...story].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7);
  return {
    things: set.things?.length ? set.things : things, place: set.place || place, colors: COLORS[(seed + i) % COLORS.length],
    layout: set.layout || (i === count - 1 && count > 1 ? 'finish' : ['side', 'arc', 'hero'][i % 3]),
    camera: /pull|out|away/i.test(motion) ? 'out' : /side|left|right|pan|orbit/i.test(motion) ? 'pan' : 'in',
    person: {
      long: who ? who === 'babae' : /\b(woman|girl|mother|lady|she|her|babae|nanay|ate|lola)\b/i.test(story), child: who ? who === 'bata' : /\b(child|boy|girl|kid|bata)\b/i.test(story),
      skin: ['#c98a5e', '#b5764a', '#dca47a'][seed % 3], hair: ['#2b2026', '#4a2f24'][seed % 2], shirt: ['#ff7352', '#5b7bd6', '#3fae7c', '#ffffff'][seed % 4],
    },
  };
}

const paths = new Map();
const pathOf = (d) => {
  if (!paths.has(d)) paths.set(d, new Path2D(d));
  return paths.get(d);
};
const clamp = (n) => Math.min(1, Math.max(0, n));
const pop = (t) => { const p = clamp(t) - 1; return Math.max(0, 1 + 2.7 * p ** 3 + 1.7 * p ** 2); }; // a little too far, then back
const ease = (t) => { const p = clamp(t); return p * p * (3 - 2 * p); };

function thing(ctx, name, x, y, size, turn = 0) {
  if (size <= 0) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(turn);
  ctx.scale(size / 100, size / 100);
  ctx.translate(-50, -50);
  for (const [color, d] of THINGS[name]) { ctx.fillStyle = color; ctx.fill(pathOf(d)); }
  ctx.restore();
}
const oval = (ctx, x, y, rx, ry, color) => { ctx.fillStyle = color; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, 7); ctx.fill(); };
const box = (ctx, x, y, w, h, color, r = 0) => { ctx.fillStyle = color; ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill(); };
function limb(ctx, points, width, color) {
  Object.assign(ctx, { strokeStyle: color, lineWidth: width, lineCap: 'round', lineJoin: 'round' });
  ctx.beginPath();
  points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.stroke();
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

// The picture of a scene at time t, of so many seconds.
export function drawToon(ctx, w, h, t, seconds, plan) {
  const u = Math.min(w, h * 0.8) / 720;
  const wide = w >= h;
  const ground = h * (wide ? 0.86 : 0.7);
  const part = clamp(t / seconds);
  ctx.save();
  // Everything moves a little, like a camera; it starts and ends inside the picture.
  const zoom = { in: 1 + 0.12 * ease(part), out: 1.12 - 0.12 * ease(part), pan: 1.1 }[plan.camera];
  ctx.translate(w / 2, h * 0.5);
  ctx.scale(zoom, zoom);
  ctx.translate(-w / 2 + (plan.camera === 'pan' ? (0.5 - part) * 0.08 * w : 0), -h * 0.5);
  backdrop(ctx, plan, w, h, ground, u, t);
  const bob = (i) => Math.sin(t * 2 + i * 1.7);
  const size = (i, big) => big * u * pop((t - 0.35 - i * 0.45) / 0.5);
  const spread = wide ? 1.5 : 1;
  const { things } = plan;
  if (plan.layout === 'hero') {
    oval(ctx, w / 2, ground - 420 * u, 205 * u * pop(t / 0.5), 205 * u * pop(t / 0.5), 'rgba(255,255,255,.55)');
    thing(ctx, things[0], w / 2, ground - 420 * u + bob(0) * 10 * u, size(0, 290), bob(0) * 0.05);
    things.slice(1).forEach((name, i) => thing(ctx, name, w / 2 + (i ? 1 : -1) * 245 * u * spread, ground - 300 * u + bob(i + 1) * 12 * u, size(i + 1, 140), bob(i) * 0.1));
    const x = w / 2 + (i => (i - 0.5) * 340 * u)(ease(part));
    person(ctx, plan.person, x, ground + 60 * u, u * 0.62, t, 'walk');
  } else if (plan.layout === 'side') {
    const x = w / 2 - 150 * u * spread;
    person(ctx, plan.person, x - (1 - ease(t / 0.6)) * 400 * u, ground, u, t, t < 0.6 ? 'walk' : 'point');
    const spots = [[150, -430, 200], [235, -230, 160], [40, -600, 140]];
    things.forEach((name, i) => thing(ctx, name, w / 2 + spots[i][0] * u * spread, ground + spots[i][1] * u + bob(i) * 12 * u, size(i, spots[i][2]), bob(i) * 0.08));
  } else {
    const finish = plan.layout === 'finish';
    if (finish) {
      for (let i = 0; i < 46; i++) {
        const fall = (i * 61.7 + t * (150 + (i % 5) * 34)) % (ground / u);
        ctx.save();
        ctx.translate(((i * 137.5) % (w / u)) * u + Math.sin(t * 2 + i) * 14 * u, fall * u);
        ctx.rotate(t * 3 + i);
        box(ctx, -7 * u, -4 * u, 14 * u, 8 * u, ['#ff7352', '#fff', '#5b7bd6', '#3fae7c', '#ffd968'][i % 5]);
        ctx.restore();
      }
    }
    things.forEach((name, i) => {
      const a = Math.PI * (1.5 + (i - (things.length - 1) / 2) * 0.27);
      thing(ctx, name, w / 2 + Math.cos(a) * 300 * u * spread, ground - 330 * u + Math.sin(a) * 285 * u + bob(i) * 12 * u, size(i, 170), bob(i) * 0.1);
    });
    person(ctx, plan.person, w / 2, ground, u, t, finish ? 'cheer' : 'think');
  }
  ctx.restore();
}

// Makes the clip of a scene. onFrame(canvas, part) sees every picture; stopped() ends it early with null.
export async function makeToon(plan, shape, seconds, onFrame, stopped) {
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
      drawToon(ctx, width, height, i / FPS, seconds, plan);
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
