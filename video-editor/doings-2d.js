// The things that belong to what a drawn person does (doings.js): a chair, a bed, a table with food, a broom. In the measure of komiks-cast.js: feet at 0, the face looks to +x.
import { choresDrawn } from './chore-things-2d.js';

const { sin, cos, PI } = Math;
const WOOD = '#b87842'; const DEEP = '#8a5632';
// tools: { line, shape, oval } of komiks.js
export function createThings({ line, shape, oval }) {
  const box = (ctx, x, y, w, h, color, r = 8, thick = 8) => shape(ctx, () => ctx.roundRect(x, y, w, h, r), color, thick);
  const chores = choresDrawn({ line, shape, oval, box });
  // Behind the person, on the floor.
  function behind(ctx, act, p) {
    if (p.seat && (p.low > 0)) { const [x, y] = [-62, -78]; box(ctx, x - 8, y - 150, 24, 226, DEEP); box(ctx, x - 2, y - 150, 34, 96, WOOD); box(ctx, x - 4, y + 2, 156, 22, WOOD); for (const at of [x + 4, x + 122]) box(ctx, at, y + 22, 18, 56, DEEP, 4); }
    if (act === 'sleep') { box(ctx, -300, -92, 30, 100, DEEP); box(ctx, -300, -70, 600, 44, WOOD); box(ctx, -286, -110, 572, 50, '#f2f3fa', 16); box(ctx, -268, -150, 150, 56, '#ffffff', 26); }
    if (act === 'knock') { box(ctx, 160, -500, 210, 508, '#8a5230', 6, 10); box(ctx, 190, -462, 150, 190, '#a5683e', 6, 6); box(ctx, 190, -238, 150, 200, '#a5683e', 6, 6); oval(ctx, 190, -254, 13, 13, '#e3b04a', 6); if (p.knocks) for (const a of [-0.7, 0, 0.7]) line(ctx, [[150 - cos(a) * 22, -276 + sin(a) * 44], [150 - cos(a) * 44, -276 + sin(a) * 76]], 8, '#ffd257'); }
  }
  const table = (ctx, y, x = 6, w = 236) => { for (const at of [x + 14, x + w - 34]) box(ctx, at, y + 10, 20, -y - 8, DEEP, 4); box(ctx, x, y, w, 24, WOOD); };
  // In front of the person, on the floor.
  function before(ctx, act, p, t) {
    chores.before(ctx, act, p, t);
    if (p.table === 1) table(ctx, -122);
    if (act === 'eat') { shape(ctx, () => { ctx.moveTo(34, -168); ctx.lineTo(136, -168); ctx.quadraticCurveTo(130, -124, 104, -124); ctx.lineTo(66, -124); ctx.quadraticCurveTo(40, -124, 34, -168); }, '#e9edf8', 8); shape(ctx, () => ctx.ellipse(85, -168, 46, 20, 0, PI, 0), '#ffffff', 7); box(ctx, 164, -166, 36, 44, '#8fd0f2', 5, 7); }
    if (act === 'write') { ctx.save(); ctx.transform(1, 0, -0.3, 1, 0, 0); box(ctx, 14, -136, 110, 16, '#fffdf4', 3, 6); ctx.restore(); }
    if (act === 'type') { shape(ctx, () => { ctx.moveTo(98, -128); ctx.lineTo(126, -214); ctx.lineTo(226, -214); ctx.lineTo(206, -128); ctx.closePath(); }, '#48536e', 8); box(ctx, 28, -136, 176, 16, '#6b7896', 5, 7); }
    if (p.table === 2) { box(ctx, -8, -146, 236, 150, '#e6e9f4', 8); box(ctx, -16, -156, 252, 22, '#5b6478', 6); for (const x of [14, 124]) box(ctx, x, -112, 84, 84, '#434d68', 6, 6); shape(ctx, () => { ctx.moveTo(26, -198); ctx.lineTo(158, -198); ctx.lineTo(146, -158); ctx.lineTo(38, -158); ctx.closePath(); }, '#363c52', 8); shape(ctx, () => ctx.ellipse(92, -198, 66, 13, 0, 0, 7), '#f0a13c', 6); line(ctx, [[24, -190], [-34, -196]], 15, '#363c52'); for (let i = 0; i < 3; i++) { const k = (t * 0.6 + i / 3) % 1; ctx.save(); ctx.globalAlpha = (1 - k) * 0.7; line(ctx, [[62 + i * 30 + sin(t * 3 + i) * 5, -218 - k * 74], [70 + i * 30 + sin(t * 3 + i + 1) * 9, -238 - k * 74], [62 + i * 30, -258 - k * 74]], 8, '#ffffff'); ctx.restore(); } }
    if (act === 'wash') { shape(ctx, () => { ctx.moveTo(-6, -84); ctx.lineTo(166, -84); ctx.lineTo(146, 2); ctx.lineTo(14, 2); ctx.closePath(); }, '#3f9bd6', 9); for (const [x, y, r] of [[18, -88, 20], [52, -98, 25], [96, -96, 27], [136, -88, 20]]) oval(ctx, x, y + sin(t * 5 + x) * 3, r, r * 0.86, '#ffffff', 6); }
    if (act === 'sweep') { const tip = [116 + p.swing * 62, -10]; const top = [28 + p.swing * 4, -258]; line(ctx, [top, tip], 17); line(ctx, [top, tip], 8, '#d09a5c'); shape(ctx, () => { ctx.moveTo(tip[0] - 17, tip[1] - 64); ctx.lineTo(tip[0] + 13, tip[1] - 66); ctx.lineTo(tip[0] + 46, tip[1] + 8); ctx.lineTo(tip[0] - 42, tip[1] + 8); ctx.closePath(); }, '#e6c56a', 8); if (Math.abs(p.swing) > 0.5) for (const i of [0, 1, 2]) oval(ctx, tip[0] + Math.sign(p.swing) * (52 + i * 20), -8 - i * 9, 8 - i * 1.6, 8 - i * 1.6, '#e8dcc4', 4); }
    if (act === 'dig') { shape(ctx, () => { ctx.moveTo(96, 6); ctx.quadraticCurveTo(150, -48, 214, 6); ctx.closePath(); }, '#8a5a38', 8); if (p.swing < 0.2) for (const i of [0, 1, 2, 3]) oval(ctx, 122 + i * 26, -46 - sin(i * 2) * 16 - (0.2 - p.swing) * 90, 8, 8, '#8a5a38', 5); }
    if (act === 'sleep') { shape(ctx, () => { ctx.moveTo(-64, -92); ctx.quadraticCurveTo(-52, -196, 30, -190 + sin(t * 1.5) * 4); ctx.quadraticCurveTo(180, -202, 268, -160); ctx.quadraticCurveTo(296, -130, 290, -70); ctx.lineTo(-64, -70); ctx.closePath(); }, '#5b82d6', 9); line(ctx, [[-40, -92], [-34, -150], [-4, -182]], 20, '#dfe8ff'); for (let i = 0; i < 3; i++) { const k = (t * 0.35 + i / 3) % 1; ctx.save(); ctx.globalAlpha = Math.sin(k * PI); Object.assign(ctx, { font: `900 ${34 + k * 34}px Archivo,"Arial Black",sans-serif`, lineWidth: 10, lineJoin: 'round', strokeStyle: '#15131c', fillStyle: '#ffffff' }); ctx.strokeText('Z', -120 + k * 70 + sin(k * 6) * 12, -270 - k * 130); ctx.fillText('Z', -120 + k * 70 + sin(k * 6) * 12, -270 - k * 130); ctx.restore(); } }
  }
  // In the hand; drawn with the arm, so it moves with it.
  function held(ctx, act, p, [x, y], [ox, oy]) {
    chores.held(ctx, act, p, [x, y], [ox, oy]);
    if (act === 'phone') { ctx.save(); ctx.translate(x - 6, y - 34); ctx.rotate(-0.22); box(ctx, -24, -44, 48, 86, '#23283c', 9, 7); box(ctx, -17, -35, 34, 66, '#8fe0ff', 4, 0); ctx.restore(); }
    if (act === 'call') { ctx.save(); ctx.translate(x - 8, y - 8); ctx.rotate(0.24); box(ctx, -15, -46, 30, 88, '#23283c', 9, 7); ctx.restore(); }
    if (act === 'drink') { ctx.save(); ctx.translate(x - 6, y - 18); ctx.rotate(p.nod * 4.6); shape(ctx, () => { ctx.moveTo(-27, -32); ctx.lineTo(27, -32); ctx.lineTo(20, 30); ctx.lineTo(-20, 30); ctx.closePath(); }, '#ffffff', 8); shape(ctx, () => ctx.ellipse(0, -32, 25, 6, 0, 0, 7), '#7a4326', 5); ctx.restore(); }
    if (act === 'eat') { line(ctx, [[x, y], [x - 26, y - 30]], 12); line(ctx, [[x, y], [x - 26, y - 30]], 5, '#dfe5ee'); oval(ctx, x - 31, y - 36, 13, 9, '#dfe5ee', 5, 0.8); }
    if (act === 'write') { line(ctx, [[x + 12, y - 40], [x - 12, y + 24]], 14); line(ctx, [[x + 12, y - 40], [x - 9, y + 16]], 7, '#2f6fd6'); }
    if (act === 'cook') { line(ctx, [[x + 8, y - 30], [x + 22, y + 44]], 15); line(ctx, [[x + 8, y - 30], [x + 22, y + 44]], 7, '#d09a5c'); }
    if (act === 'read') { const [m, h] = [(x + ox) / 2, (y + oy) / 2 - 26]; for (const s of [-1, 1]) { shape(ctx, () => { ctx.moveTo(m, h - 48); ctx.lineTo(m + s * 66, h - 62); ctx.lineTo(m + s * 66, h + 34); ctx.lineTo(m, h + 48); ctx.closePath(); }, '#c23b4e', 8); shape(ctx, () => { ctx.moveTo(m + s * 6, h - 40); ctx.lineTo(m + s * 56, h - 51); ctx.lineTo(m + s * 56, h + 22); ctx.lineTo(m + s * 6, h + 36); ctx.closePath(); }, s > 0 ? '#c23b4e' : '#d5485c', 0); } }
    if (act === 'carry') { box(ctx, ox - 10, oy - 122, x - ox + 14, 118, '#d09a5c', 8, 9); box(ctx, (x + ox) / 2 - 14, oy - 122, 26, 118, '#f0dfb2', 0, 0); }
    if (act === 'dig') { const [dx, dy] = [x - ox, y - oy]; const long = Math.hypot(dx, dy) || 1; const u = [dx / long, dy / long]; const from = [ox - u[0] * 46, oy - u[1] * 46]; const tip = [x + u[0] * 118, y + u[1] * 118]; line(ctx, [from, tip], 18); line(ctx, [from, tip], 9, '#b87842'); shape(ctx, () => { ctx.moveTo(tip[0] - u[1] * -8 + u[0] * 6, tip[1] - u[0] * 8 + u[1] * 6); ctx.lineTo(tip[0] - u[1] * 66 + u[0] * 16, tip[1] + u[0] * 66 + u[1] * 16); ctx.lineTo(tip[0] - u[1] * 66 - u[0] * 26, tip[1] + u[0] * 66 - u[1] * 26); ctx.lineTo(tip[0] - u[0] * 18, tip[1] - u[1] * 18); ctx.closePath(); }, '#9aa4b8', 7); }
    if (act === 'pray') oval(ctx, (x + ox) / 2, (y + oy) / 2 - 12, 17, 26, '', 0);
  }
  return { behind, before, held };
}
