// Some 700 flat pictures of animals, plants, food and things for the drawn scenes: Fluent Emoji of Microsoft (MIT licence, art/things.LICENSE.txt).
// They are in one file that is fetched when something is drawn: emoji -> [name, kind, keywords, drawing, Tagalog words].
// kind: a animal, y flies, w in the water, p plant, f food, v vehicle, b building, l landscape, s in the sky, o anything else.
const FILE = 'art/things-1.json';
const SIDE = 400; // pixels of a drawn picture
let pack = null;
let loading = null;
export function loadArt() {
  loading ??= fetch(FILE).then((r) => { if (!r.ok) throw new Error(`${r.status}`); return r.json(); }).then((p) => { pack = p; }).catch((error) => { console.warn('No pictures', error); loading = null; });
  return loading;
}
const SAME = { '🐔': '🐓', '🐶': '🐕', '🐷': '🐖', '🐱': '🐈', '😺': '🐈', '🐭': '🐁', '🐰': '🐇', '🐮': '🐄', '🐯': '🐅', '🐴': '🐎', '🐵': '🐒', '🍷': '🍇', '🍺': '🥛', '💴': '💵', '💶': '💵', '💷': '💵', '🌙': '🌙', '🎍': '🌱', '🕯️': '🕯', '👨‍🍳': '🍳', '👩‍🍳': '🍳', '👨‍🌾': '🌾', '👩‍🌾': '🌾', '🧑‍🌾': '🌾', '💸': '💸', '🏠': '🏠' };
export function keyOf(emoji) {
  const plain = String(emoji).replace(/\ufe0f/g, '').replace(/[\u{1f3fb}-\u{1f3ff}]/gu, '');
  const key = SAME[plain] || plain;
  return pack && Object.hasOwn(pack, key) ? key : '';
}
export const kindOf = (key) => pack?.[key]?.[1] || 'o';

const pictures = new Map(); // emoji -> canvas
export const pictureOf = (key) => pictures.get(key);
// Draws these pictures, so that they can be stamped at once later.
export async function bring(keys) {
  await Promise.all([...new Set(keys)].filter((k) => k && !pictures.has(k) && pack?.[k]).map(async (key) => {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${SIDE}" height="${SIDE}" viewBox="0 0 32 32">${pack[key][3]}</svg>`;
    const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
    try {
      const image = new Image(SIDE, SIDE);
      image.src = url;
      await image.decode();
      const canvas = Object.assign(document.createElement('canvas'), { width: SIDE, height: SIDE });
      canvas.getContext('2d').drawImage(image, 0, 0, SIDE, SIDE);
      pictures.set(key, canvas);
    } catch (error) { console.warn('Cannot draw', key, error); } finally { URL.revokeObjectURL(url); }
  }));
}
// x, y: the middle.
export function stamp(ctx, key, x, y, size, turn = 0, flip = false, tall = 1) {
  const picture = pictures.get(key);
  if (!picture || size <= 0) return;
  ctx.save();
  ctx.translate(x, y);
  if (turn) ctx.rotate(turn);
  ctx.scale(flip ? -1 : 1, tall);
  ctx.drawImage(picture, -size / 2, -size / 2, size, size);
  ctx.restore();
}
// The same picture in one colour, for a border or a shadow.
const shapes = new Map();
export function shapeOf(key, color) {
  const name = `${key} ${color}`;
  if (!shapes.has(name) && pictures.has(key)) {
    const canvas = Object.assign(document.createElement('canvas'), { width: SIDE, height: SIDE });
    const c = canvas.getContext('2d');
    c.drawImage(pictures.get(key), 0, 0);
    c.globalCompositeOperation = 'source-in';
    c.fillStyle = color;
    c.fillRect(0, 0, SIDE, SIDE);
    shapes.set(name, canvas);
  }
  return shapes.get(name);
}

/* ---------- from words to pictures, when the script does not name them ---------- */

// Words that say how a picture is taken, or that say nothing.
const EMPTY = new Set(('camera shot angle view lens light lighting lit close closeup medium wide low high eye level focus focusing soft warm bright golden background foreground scene picture photo image frame video film side front back top left right small large big little young old long short new white black red blue green yellow brown orange pink gray grey colorful clear natural casual simple standing sitting holding wearing looking walking placing visible beside behind near over under with from into his her their the and for that this one two three four five person people man woman boy girl face hand hands eyes smile smiling hair shirt jeans dress clothes '
  + 'ang mga ng sa na at ay si ni kay para kung may mayroon isang ito iyan iyon siya sila ako ikaw kami tayo natin mo ko ka nang lang din rin pero dahil kaya hindi wala dapat pag kapag habang lahat bawat bago mula hanggang ano bakit paano day time home work way water air place kitchen table wooden').split(' '));
let index = null;
function indexOf() {
  if (index || !pack) return index;
  index = new Map();
  const put = (word, key, worth) => { if (word.length < 3 || EMPTY.has(word)) return; const old = index.get(word); if (!old || old[1] < worth) index.set(word, [key, worth]); };
  for (const [key, [name, , words, , tagalog = '']] of Object.entries(pack)) {
    const parts = name.split('-');
    put(parts.join('_'), key, 5);
    if (parts.length === 1) put(name, key, 5); else put(parts.at(-1), key, 2);
    for (const w of tagalog.split(' ')) put(w, key, 6);
    words.split(' ').forEach((w, i) => put(w, key, 1 - i / 20));
  }
  return index;
}
const single = (w) => [w, w.replace(/ies$/, 'y'), w.replace(/es$/, ''), w.replace(/s$/, '')];
export function guess(text, most = 3) {
  const words = indexOf();
  if (!words) return [];
  const all = text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').match(/[a-z]+/g) || [];
  const found = new Map();
  all.forEach((w, i) => {
    const pair = words.get(`${w}_${all[i + 1]}`) || single(`${w}_${all[i + 1]}`).map((s) => words.get(s)).find(Boolean);
    const hit = pair || (EMPTY.has(w) ? null : single(w).map((s) => words.get(s)).find(Boolean));
    if (hit && hit[1] >= 1) found.set(hit[0], (found.get(hit[0]) || 0) + hit[1]);
  });
  return [...found].sort((a, b) => b[1] - a[1]).slice(0, most).map(([key]) => key);
}

// Things whose name begins with what is typed, in Tagalog or English, for the search of the scenes. [[emoji, name]]
export function search(typed, most = 18) {
  const q = typed.toLowerCase().trim();
  if (!pack || !q) return [];
  const rank = ([name, , words, , tagalog = '']) => { const [t, n, w] = [tagalog.split(' '), name.split('-'), words.split(' ')]; return t.includes(q) || name === q ? 5 : t.some((x) => x.startsWith(q)) ? 4 : n.some((x) => x.startsWith(q)) ? 3 : w.some((x) => x.startsWith(q)) ? 1 : 0; };
  return Object.entries(pack).map(([key, v]) => [key, v[4]?.split(' ')[0] || v[0].replace(/-/g, ' '), rank(v)]).filter((x) => x[2]).sort((a, b) => b[2] - a[2]).slice(0, most);
}
export const nameOfThing = (key) => pack?.[key]?.[4]?.split(' ')[0] || pack?.[key]?.[0].replace(/-/g, ' ') || '';

// A thing in the words of the owner: its emoji, or nothing when there is no picture of it.
const GAMIT = Object.fromEntries('kutsilyo:🔪 espada:🗡 itak:🔪 bolo:🔪 palakol:🪓 parol:🏮 lampara:🏮 gitara:🎸 bola:⚽ backpack:🎒 bayong:👜 pitaka:👛 timba:🪣 balde:🪣 korona:👑 tent:⛺ hagdan:🪜 bentilador:🌀 telepono:☎ cellphone:📱 selpon:📱 telescope:🔭 kandila:🕯 sulat:✉ liham:✉ singsing:💍 camera:📷 kamera:📷 salamin:🪞 kama:🛏 higaan:🛏 upuan:🪑 silya:🪑 sofa:🛋 sapatos:👟 tsinelas:🩴 bag:👜 maleta:🧳 bagahe:🧳 relo:⌚ orasan:⏰ gamot:💊 telebisyon:📺 tv:📺 laptop:💻 kompyuter:🖥 bigas:🍚 kanin:🍚 tinapay:🍞 pandesal:🍞 isda:🐟 kalabaw:🐃 baka:🐄 baboy:🐖 pusa:🐈 ginto:🪙 barya:🪙 kahon:📦 mikropono:🎤 mic:🎤 bisikleta:🚲 motor:🏍 motorsiklo:🏍 bangka:⛵ barko:🚢 bahay:🏠 trak:🚚 jeep:🚙 dyip:🚙 bus:🚌 bote:🍾 walis:🧹 martilyo:🔨 apoy:🔥 cake:🎂 keyk:🎂 lobo:🎈 mapa:🗺 kayamanan:💰 yaman:💰 rosas:🌹 halaman:🪴 puno:🌳 itlog:🥚 mangga:🥭 saging:🍌 niyog:🥥 juice:🧃 softdrinks:🥤 baso:🥛 kutsara:🥄 kaldero:🍲 ulam:🍲 lechon:🍖 litson:🍖 diploma:📜 papel:📄 lapis:✏ ballpen:🖊 bolpen:🖊 radyo:📻 telepono:☎ ilaw:💡 flashlight:🔦 kadena:⛓ kandado:🔒 bomba:💣 eroplano:✈ tren:🚆 kabayo:🐎 ahas:🐍 multo:👻 bungo:💀 krus:✝ medalya:🏅 tropeo:🏆 pusta:🎲 baraha:🃏 sigarilyo:🚬 payong:☂ damit:👕 barong:👔 bestida:👗 sombrero:👒 helmet:⛑'.split(' ').map((p) => p.split(':')));
export const namedThing = (word) => (Object.hasOwn(GAMIT, word) ? GAMIT[word] : '');
export const thingOf = (text) => { const t = text.trim().toLowerCase(); if (/\p{Extended_Pictographic}/u.test(t)) return keyOf(t) ? t : ''; for (const w of [t, ...t.split(/\s+/)]) if (GAMIT[w] && keyOf(GAMIT[w])) return GAMIT[w]; const g = guess(t, 1)[0]; return g && keyOf(g) ? g : ''; };
