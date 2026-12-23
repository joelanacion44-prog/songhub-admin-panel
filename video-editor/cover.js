// A cover over a part of the picture: it hides a face, a number or a plate, or shows one thing better. It is kept among the texts, with kind 'cover':
// size is its width in percent of the picture, tall its height against its width, power how strong it is.
export const isCover = (t) => t.kind === 'cover';
export const COVERS = [['blur', 'Palabuin'], ['mosaic', 'Mosaic'], ['solid', 'Isang kulay'], ['light', 'Spotlight'], ['lens', 'Palakihin ang nasa loob']];
export const COVER_SHAPES = [['oval', 'Oval'], ['round', 'Bilugang kanto'], ['box', 'Parihaba']];

const canvas = () => document.createElement('canvas').getContext('2d');
let [small, whole] = [null, null];

export function drawCover(ctx, t) {
  const { width, height } = ctx.canvas;
  const [cx, cy] = [((t.x ?? 50) / 100) * width, (t.y / 100) * height];
  const w = Math.max(4, (t.size / 100) * width);
  const h = Math.max(4, w * (t.tall || 1));
  const angle = ((t.angle || 0) * Math.PI) / 180;
  const power = (t.power ?? 70) / 100;
  const path = () => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angle);
    if (t.shape === 'box') ctx.rect(-w / 2, -h / 2, w, h);
    else if (t.shape === 'round' && ctx.roundRect) ctx.roundRect(-w / 2, -h / 2, w, h, Math.min(w, h) * 0.18);
    else if (t.shape === 'round') ctx.rect(-w / 2, -h / 2, w, h);
    else ctx.ellipse(0, 0, w / 2, h / 2, 0, 0, Math.PI * 2);
    ctx.restore();
  };
  ctx.save();
  ctx.beginPath();
  if (t.mode === 'light') {
    ctx.rect(0, 0, width, height);
    path();
    ctx.fillStyle = `rgba(0,0,0,${0.25 + power * 0.65})`;
    ctx.fill('evenodd');
  } else if (t.mode === 'solid') {
    path();
    ctx.fillStyle = t.color || '#000000';
    ctx.fill();
  } else {
    path();
    small ||= canvas();
    // The straight box around the turned one, inside the picture.
    const [bw, bh] = [Math.abs(w * Math.cos(angle)) + Math.abs(h * Math.sin(angle)), Math.abs(w * Math.sin(angle)) + Math.abs(h * Math.cos(angle))];
    const [x0, y0] = [Math.max(0, Math.floor(cx - bw / 2)), Math.max(0, Math.floor(cy - bh / 2))];
    const [x1, y1] = [Math.min(width, Math.ceil(cx + bw / 2)), Math.min(height, Math.ceil(cy + bh / 2))];
    if (x1 - x0 > 1 && y1 - y0 > 1) {
      ctx.clip();
      if (t.mode === 'lens') {
        whole ||= canvas();
        Object.assign(whole.canvas, { width: x1 - x0, height: y1 - y0 });
        whole.drawImage(ctx.canvas, x0, y0, x1 - x0, y1 - y0, 0, 0, x1 - x0, y1 - y0);
        const times = 1.2 + power * 1.8;
        ctx.drawImage(whole.canvas, cx - (cx - x0) * times, cy - (cy - y0) * times, (x1 - x0) * times, (y1 - y0) * times);
      } else {
        const cells = 11 - power * 8; // along the shorter side: few enough that nothing can be read
        const cell = Math.max(2, Math.min(x1 - x0, y1 - y0) / cells);
        const [nw, nh] = [Math.max(1, Math.round((x1 - x0) / cell)), Math.max(1, Math.round((y1 - y0) / cell))];
        // In two steps, so that every cell is a real average of what is under it.
        whole ||= canvas();
        Object.assign(whole.canvas, { width: nw * 4, height: nh * 4 });
        whole.imageSmoothingQuality = 'high';
        whole.drawImage(ctx.canvas, x0, y0, x1 - x0, y1 - y0, 0, 0, nw * 4, nh * 4);
        Object.assign(small.canvas, { width: nw, height: nh });
        small.imageSmoothingQuality = 'high';
        small.drawImage(whole.canvas, 0, 0, nw, nh);
        ctx.imageSmoothingEnabled = t.mode !== 'mosaic';
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(small.canvas, x0, y0, x1 - x0, y1 - y0);
      }
    }
  }
  ctx.restore();
  if (t.mode === 'lens') {
    ctx.save();
    ctx.beginPath();
    path();
    ctx.lineWidth = Math.min(width, height) * 0.008;
    ctx.strokeStyle = t.color || '#ffffff';
    ctx.stroke();
    ctx.restore();
  }
  return { x: cx, y: cy, wide: w, high: h };
}
