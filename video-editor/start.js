// The moving preview on the start page: real caption styles, drawn by the same code as the editor.
import { drawSample } from './draw.js';
import { CATALOG, loadFont } from './styles.js';

const LINES = ['Boses mo, may captions', 'Ang AI na ang bahala', 'Handa nang i-post ngayon'];
const SECONDS = 2.4;
const DESIGNS = [...new Map(CATALOG.map((s) => [s.design, null])).keys()];
// One style per design, each in another colour.
const LOOKS = DESIGNS.map((design, i) => {
  const own = CATALOG.filter((s) => s.design === design);
  return own[(i * 3) % own.length];
});

function scene(ctx, time) {
  const { width: w, height: h } = ctx.canvas;
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#1b2a5c');
  sky.addColorStop(0.45, '#b8405e');
  sky.addColorStop(0.62, '#ff9a4d');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#ffe08a';
  ctx.beginPath();
  ctx.arc(w * 0.62, h * 0.47 + Math.sin(time * 0.4) * 4, w * 0.17, 0, 7);
  ctx.fill();
  [['#7a2f58', 0.55, 0.05, 9], ['#43224f', 0.68, 0.045, 18], ['#1d1735', 0.84, 0.03, 32]].forEach(([color, top, tall, speed], i) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, h);
    for (let x = 0; x <= w; x += 6) ctx.lineTo(x, h * (top + tall * Math.sin((x + time * speed) / (46 + i * 14) + i * 2) + 0.02 * Math.sin((x + time * speed) / 17)));
    ctx.lineTo(w, h);
    ctx.fill();
  });
}

export function startPreview(canvas, label) {
  const ctx = canvas.getContext('2d');
  const still = matchMedia('(prefers-reduced-motion:reduce)').matches;
  let shown = -1;
  let ready = false;
  const began = performance.now();
  const frame = () => {
    if (canvas.closest('[hidden]')) return; // the editor is open
    const time = still ? 1 : (performance.now() - began) / 1000;
    const turn = Math.floor(time / SECONDS);
    const look = LOOKS[turn % LOOKS.length];
    if (turn !== shown) {
      shown = turn;
      ready = false;
      label.textContent = look.name;
      loadFont(look.font).then(() => { ready = shown === turn; });
      loadFont(LOOKS[(turn + 1) % LOOKS.length].font);
    }
    const words = LINES[turn % LINES.length].split(' ');
    scene(ctx, time);
    if (ready) drawSample(ctx, look, { words, time: ((time % SECONDS) / SECONDS) * words.length });
    if (still && ready) return;
    requestAnimationFrame(frame);
  };
  frame();
}
