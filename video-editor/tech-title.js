// A title in real 3D: every letter is a block that comes in on its own, turns and catches the light.
import { loadThree, T } from './bloke-kit.js';
import { fontOf, loadFont } from './styles.js';

const { sin, cos, min, max, PI } = Math;
export const TITLE_LOOKS = { ginto: 'Ginto', pilak: 'Pilak', pula: 'Pulang komiks', yelo: 'Yelo', bato: 'Bato', neon: 'Neon' };
export const TITLE_MOVES = { baliktad: 'Bumabaligtad na letra', bagsak: 'Bumabagsak na letra', lapit: 'Mula sa malayo', ikot: 'Umiikot sa paligid' };
const LOOKS = { // front from top to bottom, side, line, font
  ginto: [['#fff6c4', '#ffd23b', '#b8740a', '#ffe48a'], '#7a4306', '#4a2602', 'Anton'], pilak: [['#ffffff', '#c3cde0', '#76829c', '#f2f6ff'], '#475069', '#232a3a', 'Anton'], pula: [['#ff6a4a', '#e8231f', '#b3101f', '#ff5a3a'], '#ffffff', '#1a0a12', 'Bangers'],
  yelo: [['#ffffff', '#a8e6ff', '#4ab4f4', '#dff7ff'], '#1f5fae', '#0f2f66', 'Titan One'], bato: [['#d8d2c8', '#a39b8f', '#6f685f', '#b9b1a5'], '#443f39', '#24201c', 'Alfa Slab One'], neon: [['#ffffff', '#ffb8f0', '#ff4fd0', '#ffffff'], '#7c1fb0', '#ff4fd0', 'Righteous'],
};
export const isLight = (look) => look === 'neon'; // mixed in as light, on black; the others stand on green, which is taken out
// Lines of about equal length, three at most.
export function linesOf(text) {
  const words = text.trim().toUpperCase().split(/\s+/).filter(Boolean); const all = words.join(' ').length; const rows = all <= 11 || words.length < 2 ? 1 : all <= 26 || words.length < 3 ? 2 : 3;
  const out = []; let left = all; for (const w of words) { const last = out.at(-1); if (last && (out.length === rows || `${last} ${w}`.length <= Math.ceil(left / (rows - out.length + 1)) + 1)) out[out.length - 1] += ` ${w}`; else { if (last) left -= last.length; out.push(w); } }
  return out;
}
export async function createTitle(text, look, move, width, height) {
  const [front, side, line, font] = LOOKS[look];
  await Promise.all([loadThree(), loadFont(font)]);
  const scene = new T.Scene(); scene.background = new T.Color(isLight(look) ? '#000000' : '#00ff00');
  const view = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); view.setSize(width, height, false); view.outputColorSpace = T.SRGBColorSpace;
  const cam = new T.PerspectiveCamera(32, width / height, 0.1, 100);
  const lines = linesOf(text); const all = new T.Group(); scene.add(all);
  const SIDE = 256; const measure = document.createElement('canvas').getContext('2d'); measure.font = fontOf(font, 190);
  const letters = []; const known = new Map(); let widest = 0;
  const paint = (ch, w, front2) => {
    const c = Object.assign(document.createElement('canvas'), { width: Math.ceil(w), height: SIDE }).getContext('2d'); Object.assign(c, { font: fontOf(font, 190), textAlign: 'center', textBaseline: 'middle', lineJoin: 'round' });
    const [x, y] = [c.canvas.width / 2, SIDE / 2 + 8];
    if (!front2) { c.fillStyle = c.strokeStyle = '#fff'; c.lineWidth = 16; c.strokeText(ch, x, y); c.fillText(ch, x, y); return c.canvas; }
    c.strokeStyle = line; c.lineWidth = 16; if (look === 'neon') { c.shadowColor = line; c.shadowBlur = 22; } c.strokeText(ch, x, y); c.shadowBlur = 0;
    const g = c.createLinearGradient(0, 40, 0, 220); front.forEach((v, i) => g.addColorStop([0, 0.48, 0.54, 1][i], v)); c.fillStyle = g; c.fillText(ch, x, y);
    if (look === 'bato') { c.globalCompositeOperation = 'source-atop'; for (let i = 0; i < 260; i++) { c.fillStyle = `rgba(${i % 2 ? '255,255,255' : '20,16,10'},.13)`; c.fillRect((i * 67) % c.canvas.width, (i * 41) % SIDE, 2 + (i % 5), 2 + (i % 4)); } }
    return c.canvas;
  };
  const picture = (canvas) => { const m = new T.CanvasTexture(canvas); m.colorSpace = T.SRGBColorSpace; m.anisotropy = 4; return m; };
  lines.forEach((words, row) => {
    const widths = [...words].map((ch) => measure.measureText(ch).width); const total = widths.reduce((a, b) => a + b, 0); widest = max(widest, total / 190); let x = -total / 2;
    [...words].forEach((ch, i) => {
      const w = widths[i]; if (ch !== ' ') {
        if (!known.has(ch)) known.set(ch, { w: Math.ceil(w + 46), mask: picture(paint(ch, w + 46, false)), face: picture(paint(ch, w + 46, true)) });
        const one = known.get(ch); const flat = new T.PlaneGeometry(one.w / 190, SIDE / 190); const g = new T.Group();
        for (let k = 0; k < 13; k++) { const shade = 0.55 + (0.45 * k) / 12; const m = new T.Mesh(flat, new T.MeshBasicMaterial({ map: one.mask, color: new T.Color(side).multiplyScalar(shade), alphaTest: 0.5, side: T.DoubleSide })); m.position.z = -0.2 + k * 0.03; g.add(m); }
        const f = new T.Mesh(flat, new T.MeshBasicMaterial({ map: one.face, transparent: true, alphaTest: 0.08 })); f.position.z = 0.2; g.add(f);
        const shine = new T.Mesh(flat, new T.MeshBasicMaterial({ map: one.mask, color: '#fff', transparent: true, opacity: 0, alphaTest: 0.5, depthWrite: false })); shine.position.z = 0.204; g.add(shine);
        g.userData = { x: (x + w / 2) / 190, y: ((lines.length - 1) / 2 - row) * 1.08, n: letters.length, shine }; all.add(g); letters.push(g);
      } x += w;
    });
  });
  const across = max(widest + 0.5, (lines.length * 1.1 + 0.4) * (width / height)); cam.position.z = (across / 2) / (Math.tan((32 * PI) / 360) * (width / height)) + 0.3;
  const settle = (p) => { const q = min(1, max(0, p)); return 1 - (1 - q) ** 3; };
  return {
    draw(ctx, time, seconds) {
      for (const g of letters) {
        const { x, y, n, shine } = g.userData; const p = settle((time - n * 0.055) / 0.5); const bounce = p < 1 ? 0 : max(0, 1 - (time - n * 0.055 - 0.5) / 0.5); const out = settle((time - (seconds - 0.4)) / 0.4);
        g.position.set(x, y + sin(time * 2 + n * 0.5) * 0.025, 0); g.rotation.set(0, 0, 0); g.scale.setScalar(max(0.001, 1 - out)); g.visible = time >= n * 0.055;
        if (move === 'baliktad') g.rotation.y = (1 - p) * -PI * 1.1; else if (move === 'bagsak') { g.position.y += (1 - p) * 4; g.rotation.z = (1 - p) * (n % 2 ? 0.8 : -0.8); g.scale.y *= 1 - sin(bounce * PI) * 0.16; } else if (move === 'lapit') { g.position.z = (1 - p) * -26; g.rotation.x = (1 - p) * 1.4; } else { g.position.x = x * (0.2 + 0.8 * p); g.rotation.y = (1 - p) * PI * 2; }
        const beam = ((time * 0.55) % 1.6) * (widest + 3) - widest / 2 - 1.5; shine.material.opacity = max(0, 1 - Math.abs(x + y * 0.3 - beam) / 0.45) * 0.75;
      }
      all.rotation.y = sin(time * 1.15) * (move === 'ikot' ? 0.5 : 0.3); all.rotation.x = cos(time * 0.9) * 0.1;
      view.render(scene, cam); ctx.drawImage(view.domElement, 0, 0);
    },
    close() { view.dispose(); view.getContext().getExtension('WEBGL_lose_context')?.loseContext(); },
  };
}
