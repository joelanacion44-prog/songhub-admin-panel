// The people of a story who have a look of their own: skin, hair, clothes and what they wear, the same in every scene. They stand in the ink cartoon where the round white heads would stand.
// komiks.js gives its brushes: { INK, line, shape, oval, inked, pictureOf }. The head is about 200 wide around 0,0; a person is about 470 high.
import { flat } from './doings.js';
import { createThings } from './doings-2d.js';
const { sin, cos, abs, max, PI, floor } = Math;
// Puts somebody on their side: k 0 stands, 1 lies, on a bed or on the ground.
export const lying = (ctx, act, k) => { ctx.translate(130 * k, (act === 'sleep' ? -160 : -104) * k); ctx.rotate((-PI / 2) * k); };
export const SKINS = { fair: ['#f7d3b5', '#e2ab88'], tan: ['#e3ad7f', '#c58a5c'], brown: ['#bd7f51', '#99603a'], dark: ['#8a5838', '#693f27'] };
export const HAIRS = { black: ['#201b28', '#4a4160'], brown: ['#4b2d20', '#7d4f38'], red: ['#8f3420', '#c65c3a'], blond: ['#d9a441', '#f6d27a'], grey: ['#a9a5b3', '#d6d3de'], white: ['#dedbe6', '#ffffff'], blue: ['#27408f', '#5b7bd6'], pink: ['#c14b86', '#f08cb8'] };
export const CLOTH = { red: '#d43a3a', orange: '#ee7f2d', yellow: '#f0b429', green: '#2f9e6b', teal: '#1f9aa3', blue: '#2f6fd6', navy: '#27365f', purple: '#7a4fc0', pink: '#e46a98', brown: '#8d5b3c', white: '#f1eef5', grey: '#8b8fa3', black: '#33303d' };
const dark = (hex, k = 0.72) => `#${[1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('')}`;
const FEMALE = new Set(['woman', 'girl', 'grandmother', 'teacher']);

export function createCast({ INK, line, shape, oval, inked, pictureOf }) {
  const things = createThings({ line, shape, oval });
  const face = (ctx) => { ctx.moveTo(-90, -14); ctx.bezierCurveTo(-94, -108, 94, -108, 90, -14); ctx.bezierCurveTo(90, 44, 48, 92, 4, 92); ctx.bezierCurveTo(-46, 92, -88, 48, -90, -14); };
  // A limb with a line around it: first the dark one, then the colour.
  const tube = (ctx, points, wide, colour) => { line(ctx, points, wide + 13, INK); line(ctx, points, wide, colour); };
  function back(ctx, l, h, t) {
    const sway = sin(t * 1.9) * 4; const [ink] = h;
    if (['long', 'wavy'].includes(l.hair)) shape(ctx, () => { ctx.moveTo(-100, -30); ctx.bezierCurveTo(-120, -150, 120, -150, 102, -30); if (l.hair === 'wavy') { ctx.bezierCurveTo(140, 20, 92, 60, 128 + sway, 118); ctx.bezierCurveTo(110, 160, 84, 128, 66, 150); ctx.lineTo(-66, 150); ctx.bezierCurveTo(-84, 128, -110, 160, -128 + sway, 118); ctx.bezierCurveTo(-92, 60, -140, 20, -100, -30); } else { ctx.bezierCurveTo(118, 40, 116, 96, 110 + sway, 150); ctx.quadraticCurveTo(90, 168, 66, 150); ctx.lineTo(-66, 150); ctx.quadraticCurveTo(-90, 168, -110 + sway, 150); ctx.bezierCurveTo(-116, 96, -118, 40, -100, -30); } }, ink, 9);
    if (l.hair === 'bob') shape(ctx, () => { ctx.moveTo(-100, -26); ctx.bezierCurveTo(-122, -146, 122, -146, 102, -26); ctx.bezierCurveTo(116, 30, 116, 60, 100, 84); ctx.quadraticCurveTo(80, 96, 66, 74); ctx.lineTo(-66, 74); ctx.quadraticCurveTo(-80, 96, -102, 84); ctx.bezierCurveTo(-116, 60, -116, 30, -100, -26); }, ink, 9);
    if (l.hair === 'curly') for (let i = 0; i < 11; i++) { const a = PI * (0.92 + (i / 10) * 1.16); oval(ctx, cos(a) * 98, -14 + sin(a) * 92, 36, 34, ink, 9); }
    if (l.hair === 'ponytail') shape(ctx, () => { ctx.moveTo(-66, -84); ctx.bezierCurveTo(-150, -110, -178, -20, -150 + sway * 2, 84); ctx.bezierCurveTo(-128, 60, -112, 10, -84, -24); }, ink, 9);
    if (l.hair === 'pigtails') for (const s of [-1, 1]) { shape(ctx, () => { ctx.moveTo(s * 84, -50); ctx.bezierCurveTo(s * 156, -76, s * 168, 20, s * 132 + sway, 86); ctx.bezierCurveTo(s * 108, 70, s * 98, 20, s * 80, -10); }, ink, 9); oval(ctx, s * 92, -40, 13, 13, '#ee6a93', 6); }
    if (l.hair === 'bun') oval(ctx, -6, -112, 42, 36, ink, 9);
  }
  function front(ctx, l, [ink, shine], who) {
    if (l.hair === 'bald') { for (const s of [-1, 1]) shape(ctx, () => ctx.ellipse(s * 88, 2, 13, 30, 0, 0, 7), ink, 6); return; }
    const top = () => { ctx.moveTo(-94, 0); ctx.bezierCurveTo(-112, -124, 112, -128, 95, 2); };
    if (['short', 'side'].includes(l.hair)) shape(ctx, () => { top(); ctx.quadraticCurveTo(86, -24, 80, -42); ctx.bezierCurveTo(46, -34, 10, -44, -18, l.hair === 'side' ? -66 : -52); ctx.bezierCurveTo(-40, -40, -66, -34, -78, -40); ctx.quadraticCurveTo(-86, -22, -94, 0); }, ink, 9);
    else if (l.hair === 'spiky') shape(ctx, () => { ctx.moveTo(-94, 2); for (const [x, y] of [[-116, -52], [-86, -58], [-92, -112], [-52, -92], [-32, -146], [2, -104], [44, -142], [50, -92], [98, -100], [84, -54], [114, -40], [95, 4]]) ctx.lineTo(x, y); ctx.lineTo(74, -40); ctx.lineTo(50, -24); ctx.lineTo(24, -46); ctx.lineTo(-8, -22); ctx.lineTo(-34, -46); ctx.lineTo(-62, -20); ctx.closePath(); }, ink, 9);
    else if (l.hair === 'curly') { for (const [x, y, r] of [[-70, -58, 30], [-34, -78, 32], [8, -84, 33], [48, -76, 31], [78, -52, 27]]) oval(ctx, x, y, r, r * 0.86, ink, 7); } else if ((l.she || FEMALE.has(who)) || l.hair !== 'short') shape(ctx, () => { top(); ctx.bezierCurveTo(84, -28, 58, -52, 30, -66); ctx.bezierCurveTo(8, -34, -46, -18, -78, -20); ctx.quadraticCurveTo(-88, -12, -94, 0); }, ink, 9);
    Object.assign(ctx, { globalAlpha: 0.75 }); line(ctx, [[-52, -82], [-14, -100], [30, -92]], 7, shine); ctx.globalAlpha = 1; // light on the hair
  }
  function eyes(ctx, feel, t, who, l) {
    const blink = t % 3.1 > 2.98 && feel !== 'shock'; const look = sin(t * 0.8) * 2.5; const iris = l.eyes || '#5a3622';
    for (const [x, side] of [[-22, -1], [48, 1]]) {
      const y = 10;
      if (feel === 'happy' || blink) line(ctx, feel === 'happy' ? [[x - 19, y + 6], [x, y - 20], [x + 19, y + 6]] : [[x - 18, y], [x, y + 9], [x + 18, y]], 8);
      else {
        const [rx, ry] = feel === 'shock' ? [24, 30] : ['angry', 'doubt'].includes(feel) ? [20, 19] : [20, 25]; oval(ctx, x, y, rx, ry, '#fff', 6);
        ctx.save(); ctx.beginPath(); ctx.ellipse(x, y, rx - 2, ry - 2, 0, 0, 7); ctx.clip(); const k = feel === 'shock' ? 0.62 : 1; const [ix, iy] = [x + 3 + look + (feel === 'shock' ? sin(t * 30) * 1.4 : 0), y + (feel === 'sad' ? 5 : 2)];
        oval(ctx, ix, iy, 14.5 * k, 18 * k, iris, 0); oval(ctx, ix, iy + 1, 7.5 * k, 10 * k, '#120f18', 0); oval(ctx, ix + 5 * k, iy - 7 * k, 4.6, 5.6, '#fff', 0); oval(ctx, ix - 5 * k, iy + 7 * k, 2.4, 2.8, 'rgba(255,255,255,.8)', 0);
        ctx.fillStyle = 'rgba(40,30,70,.2)'; ctx.fillRect(x - rx, y - ry, rx * 2, 8); ctx.restore();
        line(ctx, [[x - rx - 1, y - ry * 0.34], [x, y - ry * 1.68 - 2], [x + rx + 1, y - ry * 0.34]], 8); if ((l.she || FEMALE.has(who))) for (const [a, b] of [[rx + 9, -ry * 0.75], [rx + 7, -ry * 0.35]]) line(ctx, [[x + side * (rx - 1), y - ry * 0.42], [x + side * a, y + b]], 5);
        if (who?.startsWith('grand')) line(ctx, [[x - 14, y + ry + 7], [x, y + ry + 11], [x + 14, y + ry + 7]], 3.5, 'rgba(90,50,40,.55)');
      }
      const lift = { fear: side * 15, sad: side * 13, angry: -side * 14, doubt: side > 0 ? -9 : 4 }[feel] || 0; const high = y - (feel === 'shock' ? 56 : 42); line(ctx, [[x - 19, high - lift / 2 + 3], [x, high - 4], [x + 19, high + lift / 2 + 3]], (l.she || FEMALE.has(who)) ? 6.5 : 9.5, dark(HAIRS[l.hair_colour]?.[0] || HAIRS.black[0], 0.85));
    }
  }
  function mouth(ctx, feel, t, talks, tone, given) {
    const [mx, my] = [18, 58]; const open = given !== undefined ? given : talks ? max(0, sin(t * 9.4) * 0.6 + sin(t * 14.3) * 0.4) : 0;
    line(ctx, [[16, 26], [23, 36], [13, 38]], 5, tone); // the nose
    if (feel === 'shock') { oval(ctx, mx, my + 4, 15 - open * 2, given !== undefined ? 15 + open * 12 : 21, '#7c1c26', 6); oval(ctx, mx, my + 15, 9, 7, '#e0626a', 0); } else if (feel === 'sad') { line(ctx, [[mx - 17, my + 10], [mx, my - 3 - open * 4], [mx + 17, my + 10]], 7); const drop = (t * 0.7) % 1; ctx.globalAlpha = 1 - drop * 0.7; oval(ctx, 66, 34 + drop * 48, 7, 11, '#7cc4f5', 4); ctx.globalAlpha = 1; } else if (feel === 'fear' && open <= 0.22) line(ctx, [[mx - 14, my + 8], [mx, my], [mx + 14, my + 8]], 7); else if (['doubt', 'angry', 'fear'].includes(feel) && open > 0.22) oval(ctx, mx, my + 2, 13, 4 + open * 12, '#7c1c26', 6); else if (feel === 'happy' || open > 0.22) {
      const h = feel === 'happy' ? 24 : 8 + open * 17; ctx.save(); shape(ctx, () => { ctx.moveTo(mx - 23, my - 6); ctx.quadraticCurveTo(mx, my + 1, mx + 23, my - 6); ctx.quadraticCurveTo(mx + 17, my - 4 + h * 1.4, mx, my - 3 + h * 1.4); ctx.quadraticCurveTo(mx - 17, my - 4 + h * 1.4, mx - 23, my - 6); }, '#7c1c26', 6); ctx.clip(); ctx.fillStyle = '#fff'; ctx.fillRect(mx - 24, my - 8, 48, 11); oval(ctx, mx, my + h * 1.25, 13, 9, '#e0626a', 0); ctx.restore();
    } else line(ctx, feel === 'angry' ? [[mx - 15, my + 4], [mx, my - 3], [mx + 15, my + 4]] : [[mx - 15, my], [mx, my + 7], [mx + 16, my - 2]], 6.5);
  }
  function worn(ctx, l) {
    const has = (x) => l.wear?.includes(x); const main = CLOTH[l.colour] || CLOTH.red;
    if (has('beard') || has('moustache')) { const [ink] = HAIRS[l.hair_colour] || HAIRS.black; if (has('beard')) { ctx.save(); ctx.beginPath(); face(ctx); ctx.clip(); ctx.fillStyle = ink; ctx.globalAlpha = 0.92; ctx.beginPath(); ctx.moveTo(-94, 10); ctx.bezierCurveTo(-70, 44, -40, 40, -14, 44); ctx.quadraticCurveTo(18, 30, 50, 44); ctx.bezierCurveTo(66, 40, 82, 34, 94, 6); ctx.lineTo(94, 110); ctx.lineTo(-94, 110); ctx.fill(); ctx.restore(); shape(ctx, () => face(ctx), null, 8); } else line(ctx, [[-8, 48], [18, 38], [44, 47]], 11, ink); }
    if (has('glasses')) { for (const x of [-22, 48]) shape(ctx, () => ctx.ellipse(x, 10, 31, 31, 0, 0, 7), 'rgba(210,235,255,.18)', 6); line(ctx, [[9, 6], [17, 6]], 6); line(ctx, [[-53, 4], [-86, -4]], 6); }
    if (has('eyepatch')) { oval(ctx, 48, 10, 28, 27, '#1b1822', 6); line(ctx, [[72, -4], [92, -24]], 6); line(ctx, [[22, -6], [-60, -62]], 6); }
    if (has('earrings')) oval(ctx, -86, 44, 7, 9, '#ffd257', 4);
    if (has('bow')) for (const s of [-1, 1]) shape(ctx, () => { ctx.moveTo(-54, -92); ctx.lineTo(-54 + s * 40, -118); ctx.lineTo(-54 + s * 40, -68); ctx.closePath(); }, '#ee4f7f', 7);
    if (has('cap')) { shape(ctx, () => { ctx.moveTo(-97, -30); ctx.bezierCurveTo(-104, -136, 98, -140, 98, -36); ctx.closePath(); }, main, 10); shape(ctx, () => { ctx.moveTo(-14, -40); ctx.bezierCurveTo(36, -64, 112, -60, 152, -24); ctx.bezierCurveTo(104, -30, 40, -20, -14, -40); }, dark(main), 9); }
    if (has('straw_hat')) { shape(ctx, () => { ctx.moveTo(-70, -54); ctx.bezierCurveTo(-62, -146, 62, -146, 70, -54); }, '#eac774', 9); oval(ctx, 0, -52, 150, 25, '#eac774', 9); line(ctx, [[-66, -66], [0, -52], [66, -66]], 12, '#b3402f'); }
    if (has('headscarf')) { shape(ctx, () => { ctx.moveTo(-98, 34); ctx.bezierCurveTo(-124, -140, 124, -142, 98, 30); ctx.bezierCurveTo(88, -34, 56, -60, 4, -62); ctx.bezierCurveTo(-54, -58, -84, -30, -98, 34); }, main, 9); shape(ctx, () => { ctx.moveTo(-40, 90); ctx.lineTo(-84, 142); ctx.lineTo(-36, 132); ctx.closePath(); }, main, 7); }
    if (has('hood')) { shape(ctx, () => { ctx.moveTo(-112, 72); ctx.bezierCurveTo(-140, -150, 140, -154, 112, 70); ctx.bezierCurveTo(102, -30, 66, -76, 2, -78); ctx.bezierCurveTo(-64, -76, -100, -30, -112, 72); }, dark(main, 0.85), 10); }
    if (has('crown')) shape(ctx, () => { ctx.moveTo(-60, -80); ctx.lineTo(-70, -142); ctx.lineTo(-30, -112); ctx.lineTo(2, -156); ctx.lineTo(34, -112); ctx.lineTo(72, -142); ctx.lineTo(62, -80); ctx.closePath(); }, '#ffd257', 8);
    if (has('headphones')) { line(ctx, [[-96, 0], [0, -190], [96, 0]], 17); line(ctx, [[-96, 0], [0, -190], [96, 0]], 6, main); oval(ctx, -94, 10, 17, 29, main, 8); }
  }
  function head(ctx, p, feel, t, talks) {
    const l = p.look; const who = p.who; const [skin, tone] = SKINS[l.skin] || SKINS.tan; const h = HAIRS[l.hair_colour] || (who?.startsWith('grand') ? HAIRS.grey : HAIRS.black);
    if (p.away) { head_(ctx, l, h, t, who, skin); return; }
    if (!p.backed) back(ctx, l, h, t); oval(ctx, -88, 14, 17, 21, skin, 8); line(ctx, [[-92, 8], [-84, 14], [-91, 22]], 4, tone);
    shape(ctx, () => face(ctx), skin, 11);
    ctx.save(); ctx.beginPath(); face(ctx); ctx.clip(); ctx.globalAlpha = 0.5; ctx.fillStyle = tone; ctx.beginPath(); ctx.moveTo(-100, -90); ctx.bezierCurveTo(-52, -20, -66, 60, 22, 100); ctx.lineTo(-100, 110); ctx.fill(); ctx.globalAlpha = 0.34; ctx.fillRect(-100, -62, 200, 24); ctx.globalAlpha = 0.42; for (const x of [-48, 72]) oval(ctx, x, 42, 16, 10, '#f0665e', 0); ctx.globalAlpha = 0.3; oval(ctx, 40, -34, 30, 12, '#fff', 0); ctx.restore();
    if (feel === 'shock') for (const x of [66, 76, 86]) line(ctx, [[x, -44], [x - 3, -20]], 4, 'rgba(70,60,130,.6)');
    eyes(ctx, feel, t, who, l); mouth(ctx, feel, t, talks, tone, p.mouth); if (!l.wear?.includes('hood')) front(ctx, l, h, who); worn(ctx, l);
  }
  // From behind: hair all over, and what stands on it.
  function head_(ctx, l, h, t, who, skin) {
    const [ink, shine] = h; for (const s of [-1, 1]) oval(ctx, s * 89, 16, 15, 20, skin, 8); shape(ctx, () => face(ctx), l.hair === 'bald' ? skin : ink, 11);
    if (l.hair === 'bald') { shape(ctx, () => { ctx.moveTo(-89, 6); ctx.quadraticCurveTo(0, 34, 89, 6); ctx.bezierCurveTo(84, 62, 48, 90, 4, 90); ctx.bezierCurveTo(-46, 90, -84, 62, -89, 6); }, ink, 8); } else { back(ctx, l, h, t); if (['long', 'wavy', 'bob'].includes(l.hair)) for (const x of [-52, -12, 30, 64]) line(ctx, [[x * 0.5, -96], [x, -20], [x * 1.12, l.hair === 'bob' ? 56 : 116]], 5, shine); else line(ctx, [[-46, -70], [0, -86], [46, -72]], 7, shine); if (['short', 'side', 'spiky'].includes(l.hair)) line(ctx, [[-60, 58], [0, 82], [60, 58]], 7, shine); }
    const wear = (l.wear || []).filter((x) => ['cap', 'straw_hat', 'headscarf', 'hood', 'crown', 'headphones', 'bow'].includes(x)); if (wear.length) { if (wear.includes('cap')) shape(ctx, () => { ctx.moveTo(-97, -26); ctx.bezierCurveTo(-104, -136, 98, -140, 98, -26); ctx.quadraticCurveTo(0, -8, -97, -26); }, CLOTH[l.colour] || CLOTH.red, 10); worn(ctx, { ...l, wear: wear.filter((x) => x !== 'cap' && x !== 'hood') }); if (wear.includes('hood')) shape(ctx, () => { ctx.moveTo(-112, 72); ctx.bezierCurveTo(-140, -150, 140, -154, 112, 70); ctx.closePath(); }, dark(CLOTH[l.colour] || CLOTH.red, 0.85), 10); }
  }
  const DRESSES = new Set(['dress', 'duster']);
  // The clothes on the body between the shoulders (y -238) and the hips (y -106). wide: how far the shoulders go, for the view of the face.
  function clothes(ctx, l, body) {
    const main = CLOTH[l.colour] || CLOTH.teal; const low = dark(main); shape(ctx, body, main, 0); ctx.save(); ctx.beginPath(); body(); ctx.clip();
    if (l.clothes === 'duster') { ctx.fillStyle = 'rgba(255,255,255,.55)'; for (let i = 0; i < 40; i++) { ctx.beginPath(); ctx.arc(-110 + (i % 8) * 30 + (Math.floor(i / 8) % 2) * 15, -236 + Math.floor(i / 8) * 36, 6, 0, 7); ctx.fill(); } }
    if (l.clothes === 'checkered') { ctx.fillStyle = 'rgba(20,16,50,.26)'; for (let i = -5; i < 6; i++) ctx.fillRect(i * 30 - 6, -300, 12, 400); for (let i = 0; i < 12; i++) ctx.fillRect(-140, -260 + i * 30, 280, 12); }
    if (l.clothes === 'striped') { ctx.fillStyle = 'rgba(255,255,255,.72)'; for (let i = 0; i < 9; i++) ctx.fillRect(-140, -232 + i * 32, 280, 13); }
    if (['jacket', 'coat'].includes(l.clothes)) { ctx.fillStyle = l.clothes === 'coat' ? '#e4e1ea' : '#f1eef5'; ctx.beginPath(); ctx.moveTo(-6, -262); ctx.lineTo(40, -262); ctx.lineTo(30, 40); ctx.lineTo(6, 40); ctx.fill(); }
    ctx.fillStyle = low; ctx.globalAlpha = 0.6; ctx.beginPath(); ctx.moveTo(-150, -280); ctx.lineTo(-30, -280); ctx.quadraticCurveTo(-52, -170, -24, 60); ctx.lineTo(-150, 60); ctx.fill(); ctx.globalAlpha = 0.24; ctx.fillStyle = '#fff'; ctx.fillRect(40, -240, 9, 130); ctx.restore();
    if (['jacket', 'coat'].includes(l.clothes)) { line(ctx, [[-4, -246], [4, -110]], 6); line(ctx, [[38, -246], [30, -110]], 6); }
    if (['polo', 'uniform', 'checkered'].includes(l.clothes)) { for (const s of [-1, 1]) shape(ctx, () => { ctx.moveTo(8, -246); ctx.lineTo(8 + s * 34, -252); ctx.lineTo(8 + s * 26, -218); ctx.closePath(); }, l.clothes === 'uniform' ? '#fff' : main, 6); for (const y of [-204, -176, -148]) oval(ctx, 9, y, 3.6, 3.6, INK, 0); }
    if (l.clothes === 'barong') { ctx.strokeStyle = 'rgba(140,110,60,.55)'; ctx.lineWidth = 4; for (const x of [-10, 26]) { ctx.beginPath(); ctx.moveTo(x, -240); ctx.lineTo(x, -112); ctx.stroke(); } for (const y of [-214, -186, -158, -130]) oval(ctx, 8, y, 6, 6, 'rgba(160,125,60,.6)', 0); }
    if (l.clothes === 'hoodie') { shape(ctx, () => { ctx.moveTo(-46, -244); ctx.quadraticCurveTo(6, -206, 56, -244); ctx.quadraticCurveTo(6, -268, -46, -244); }, low, 7); line(ctx, [[-10, -222], [-14, -178]], 5, '#fff'); line(ctx, [[24, -222], [26, -178]], 5, '#fff'); }
  }
  function person(ctx, p, { x, y, s = 1, flip = false, act = 'talk', feel = 'plain', talks = true, seed = 0, hold = '' }, t) {
    const l = p.away ? { ...p.look, clothes: ['dress', 'duster', 'striped', 'checkered', 'coat'].includes(p.look.clothes) ? p.look.clothes === 'coat' ? 'shirt' : p.look.clothes : ['hoodie', 'jacket', 'barong'].includes(p.look.clothes) ? 'plain_long' : 'shirt' } : p.look; const child = ['boy', 'girl', 'student'].includes(p.who); const k = s * (child ? 0.78 : 1); const [skin, tone] = SKINS[l.skin] || SKINS.tan; const main = CLOTH[l.colour] || CLOTH.teal; const legs = l.clothes === 'uniform' ? '#27365f' : p.legs || '#34405f'; const skirt = DRESSES.has(l.clothes) || (l.clothes === 'uniform' && FEMALE.has(p.who));
    const does = p.does || flat(act, t, seed, talks); if (does) { talks &&= !['cry', 'sleep', 'pray'].includes(act) && (act === 'laugh' || p.mouth !== undefined || floor(t / 1.6) % 2 === 0); } const hop = does ? does.hop : act === 'cheer' ? abs(sin(t * 7)) * 26 : 0; const walk = !does && act === 'walk'; const sway = sin(t * 2.1 + seed) * 2.5; const bare = ['shirt', 'striped', 'dress', 'duster', 'uniform', 'polo', undefined, ''].includes(l.clothes); const long = !bare;
    ctx.save(); ctx.translate(x, y); ctx.fillStyle = 'rgba(12,12,34,.34)'; ctx.beginPath(); ctx.ellipse(-14 * k, 4 * k, max(40, 112 - hop + (does?.lie || 0) * 150) * k, 18 * k, 0, 0, 7); ctx.fill(); ctx.scale(flip ? -k : k, k); if (does) things.behind(ctx, act, does); ctx.save(); if (does?.lie) lying(ctx, act, does.lie); ctx.translate(0, -hop - (walk ? abs(sin(t * 9)) * 7 : 0));
    for (const side of [-1, 1]) { const step = walk ? sin(t * 9 + (side > 0 ? 0 : PI)) : 0; const foot = [side * 27 + step * 44, -14 - (walk ? max(0, cos(t * 9 + (side > 0 ? 0 : PI))) * 16 : 0)]; const pts = [[side * 25, -118], [side * 27 + step * 24 + (walk ? 6 : 0), -66], foot]; if (does) { const [knee, end] = does.legs[side < 0 ? 0 : 1]; pts[0][1] += does.low; pts[1] = knee; foot[0] = end[0]; foot[1] = end[1]; } tube(ctx, pts, 29, skirt ? skin : legs); if (skirt) line(ctx, [[foot[0], foot[1] - 14], foot], 29, '#f4f2f8'); shape(ctx, () => ctx.roundRect(foot[0] - 21, foot[1] - 7, 60, 23, [13, 17, 6, 6]), p.who === 'farmer' ? '#7a5636' : '#2b2733', 7); }
    ctx.save(); if (does) { ctx.translate(0, does.low - 118); ctx.rotate(does.lean); ctx.translate(0, 118); }
    const arms = does ? does.arms : { cheer: [[-108, -250], [-128, -366 + sin(t * 9) * 14], [108, -250], [130, -366 + cos(t * 9) * 14]], think: [[-86, -178], [6, -158], [100, -180], [52, -262]], surprised: [[-108, -190], [-86, -286], [108, -190], [92, -286]], sad: [[-82, -176], [-44, -124], [84, -176], [48, -124]], point: [[-86, -176], [-54, -132], [98, -232], [158, -272 + sin(t * 5) * 6]], hold: [[-84, -172], [18, -186], [94, -184], [92, -236 + sway]], work: [[-82, -176], [22 + sin(t * 8) * 12, -172], [96, -182], [84 + sin(t * 8) * 14, -172]], walk: [[-84 , -182], [-62 - sin(t * 9) * 44, -134], [84, -182], [62 + sin(t * 9) * 44, -134]] }[act] || [[-88, -178], [-70, -130], [98, -196], [112 + sin(t * 4.3) * 12, -240 + cos(t * 4.3) * 14]];
    const arm = (from, elbow, hand) => { const mid = [from[0] + (elbow[0] - from[0]) * 0.62, from[1] + (elbow[1] - from[1]) * 0.62]; if (long) { tube(ctx, [from, elbow, hand], 27, main); } else { tube(ctx, [from, elbow, hand], 22, skin); line(ctx, [from, mid], 43, INK); line(ctx, [from, mid], 31, main); } oval(ctx, ...hand, 17, 17, skin, 7); line(ctx, [[hand[0] - 5, hand[1] - 13], [hand[0] - 12, hand[1] - 21]], 9, skin); };
    const [e1, h1, e2, h2] = arms; if (!p.away) { ctx.save(); ctx.translate(4 + sway * 0.6, -334 + sin(t * 2.6) * 2); ctx.rotate(does ? does.nod : 0); back(ctx, l, HAIRS[l.hair_colour] || HAIRS.black, t); ctx.restore(); } arm([-54, -222], e1, h1);
    const body = () => { ctx.moveTo(-60, -232); ctx.quadraticCurveTo(0, -262, 60, -232); if (skirt && does && does.low > 30) { ctx.quadraticCurveTo(58, -180, 58, -156); ctx.quadraticCurveTo(106, -142, 104, -92); ctx.quadraticCurveTo(20, -66, -64, -84); ctx.quadraticCurveTo(-70, -130, -56, -160); } else if (skirt) { ctx.quadraticCurveTo(58, -180, 56, -160); ctx.quadraticCurveTo(94, -110, 98 + sway, -66); ctx.quadraticCurveTo(0, -48, -98 + sway, -66); ctx.quadraticCurveTo(-94, -110, -56, -160); } else { ctx.quadraticCurveTo(70, -170, 60, -100); ctx.quadraticCurveTo(0, -84, -60, -100); ctx.quadraticCurveTo(-70, -170, -60, -232); } ctx.closePath(); };
    shape(ctx, () => ctx.rect(-20, -272, 42, 44), tone, 8); clothes(ctx, l, body); shape(ctx, body, null, 9);
    if (!skirt && !['jacket', 'coat', 'hoodie', 'barong'].includes(l.clothes)) line(ctx, [[-58, -112], [0, -100], [58, -112]], 6);
    ctx.save(); ctx.translate(4 + sway * 0.6, -334 + sin(t * 2.6) * 2); ctx.rotate((does ? does.nod : feel === 'sad' ? 0.08 : 0) + sin(t * 1.7 + seed) * 0.02); head(ctx, p.away ? p : { ...p, backed: true }, does?.shut ? 'plain' : feel, does?.shut ? 3.04 : t, talks); ctx.restore();
    if (does && ['read', 'carry'].includes(act)) things.held(ctx, act, does, h2, h1); arm([54, -222], e2, h2); if (p.palm) p.palm(ctx.getTransform().transformPoint({ x: h2[0], y: h2[1] })); if (does && !['read', 'carry'].includes(act)) { things.held(ctx, act, does, h2, h1); if (act !== 'pray') oval(ctx, ...h2, 15, 15, skin, 7); } if (hold && pictureOf(hold)) { inked(ctx, hold, h2[0] + 10, h2[1] - 44, 124, sway * 0.02); oval(ctx, ...h2, 15, 15, skin, 7); }
    ctx.restore(); ctx.restore(); if (does) things.before(ctx, act, does, t);
    ctx.restore();
  }
  // Head and shoulders from close by; the head is around 0,0.
  function bust(ctx, p, feel, t, wide = 74) {
    const l = p.look; const [, tone] = SKINS[l.skin] || SKINS.tan; const main = CLOTH[l.colour] || CLOTH.teal; back(ctx, l, HAIRS[l.hair_colour] || HAIRS.black, t); shape(ctx, () => ctx.rect(-26, 70, 56, 60), tone, 9);
    ctx.save(); ctx.translate(0, 352); const w = wide * 1.35; const body = () => { ctx.moveTo(-50, -244); ctx.quadraticCurveTo(4, -222, 56, -244); ctx.quadraticCurveTo(w, -226, w + 12, -150); ctx.lineTo(w + 16, 40); ctx.lineTo(-w - 16, 40); ctx.lineTo(-w - 12, -150); ctx.quadraticCurveTo(-w, -226, -50, -244); ctx.closePath(); }; clothes(ctx, l, body); shape(ctx, body, null, 9); for (const s of [-1, 1]) line(ctx, [[s * (w - 16), -150], [s * (w - 24), 30]], 6, dark(main, 0.6)); ctx.restore(); head(ctx, { ...p, backed: true }, feel, t, true);
  }
  return { head, person, bust, things };
}
