// The brushes of the photo editor that change the pixels of the picture itself, and those that change what is cut out.
import { refine } from './detail.js';
import { fillHole } from './heal.js';
import { surface } from './photo-draw.js';

export const BRUSHES = [
  ['heal', 'Burahin ang bagay', 'Pahiran ang gusto mong mawala. Pagbitaw mo, pupunan ito ng nasa paligid.'],
  ['smooth', 'Pakinis', 'Pahiran ang balat o tela. Naiiwan ang mga gilid.'],
  ['clone', 'Kopya mula sa ibang bahagi', 'Pindutin muna kung saan kukuha, tapos pahiran kung saan ilalagay.'],
  ['lighter', 'Paliwanagin', 'Pahiran ang gusto mong lumiwanag.'],
  ['darker', 'Padilimin', 'Pahiran ang gusto mong dumilim.'],
  ['blur', 'Palabuin', 'Pahiran ang gusto mong lumabo.'],
  ['sharp', 'Patalasin', 'Pahiran ang gusto mong tumalas.'],
  ['rich', 'Buhayin ang kulay', 'Pahiran ang gusto mong tumingkad.'],
  ['gray', 'Alisan ng kulay', 'Pahiran ang gusto mong maging itim at puti.'],
  ['white', 'Pamputi', 'Para sa ngipin o puting damit na naninilaw.'],
  ['red', 'Alisin ang red-eye', 'Pindutin ang pulang bahagi ng mata.'],
  ['mosaic', 'Mosaic', 'Pahiran ang mukha, plaka o numero na itatago.'],
];
// Liquify: the pixels themselves are moved.
export const WARPS = [['push', 'Itulak', 'Hilahin ang bahagi para pumayat, tumaba o lumipat.'], ['pinch', 'Paliitin', 'Pindutin o pahiran ang gusto mong lumiit.'], ['bloat', 'Palakihin', 'Pindutin o pahiran ang gusto mong lumaki, gaya ng mata.'], ['twirl', 'Paikutin', 'Umiikot ang pinahiran.']];
const FILTER = { lighter: () => 'brightness(1.45)', darker: () => 'brightness(.6)', blur: (r) => `blur(${r}px)`, rich: () => 'saturate(1.9)', gray: () => 'grayscale(1)', white: () => 'saturate(.35) brightness(1.18)' };
export const PER_STAMP = { smooth: 0.4, blur: 0.5, mosaic: 1, sharp: 0.35, gray: 0.5, rich: 0.3, white: 0.25, lighter: 0.14, darker: 0.14 };

// The same picture as it would be if the brush had gone over all of it.
function changedWhole(from, kind, unit) {
  const { width, height } = from;
  const out = surface(width, height);
  if (kind === 'smooth' || kind === 'sharp') {
    let el = from;
    for (let i = 0; i < (kind === 'smooth' ? 3 : 1); i++) {
      const got = refine(el, { el, w: width, h: height, clip: kind === 'smooth' ? { clean: 100 } : { sharp: 100 } }, { width, height });
      const keep = surface(width, height);
      if (got === el && kind === 'smooth') keep.filter = `blur(${unit * 0.3}px)`; // no graphics chip
      keep.drawImage(got, 0, 0, width, height);
      el = keep.canvas;
    }
    return el;
  }
  if (kind === 'mosaic') {
    const cell = Math.max(6, unit * 2.6);
    const small = surface(Math.max(1, Math.round(width / cell)), Math.max(1, Math.round(height / cell)));
    small.imageSmoothingQuality = 'high';
    small.drawImage(from, 0, 0, small.canvas.width, small.canvas.height);
    out.imageSmoothingEnabled = false;
    out.drawImage(small.canvas, 0, 0, width, height);
    return out.canvas;
  }
  out.filter = FILTER[kind](unit * 0.9);
  out.drawImage(from, 0, 0);
  return out.canvas;
}

// Points along the way from one place to the next.
export function along([ax, ay], [bx, by], step, each) {
  const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / step));
  for (let i = 1; i <= n; i++) each(ax + ((bx - ax) * i) / n, ay + ((by - ay) * i) / n);
}
const dab = surface();
function soft(ctx, r, power, hard) {
  const shade = ctx.createRadialGradient(r, r, r * hard, r, r, r);
  shade.addColorStop(0, `rgba(0,0,0,${power})`);
  shade.addColorStop(1, 'rgba(0,0,0,0)');
  return shade;
}

// Works on `ctx`, a copy of the picture at full size. size: the diameter in pixels; power: 0 to 1; from: where the clone brush takes its pixels.
// It has move(from, to) and end(), which gives true when the picture changed.
export function stroke(ctx, { kind, size, power, offset, given }) {
  const { width, height } = ctx.canvas;
  const r = Math.max(2, size / 2);
  const whole = [Infinity, Infinity, -Infinity, -Infinity];
  const touch = (x, y) => { whole[0] = Math.min(whole[0], x - r); whole[1] = Math.min(whole[1], y - r); whole[2] = Math.max(whole[2], x + r); whole[3] = Math.max(whole[3], y + r); };
  if (['push', 'pinch', 'bloat', 'twirl'].includes(kind)) return warp(ctx, kind, r, power);
  if (kind === 'heal') {
    const hole = given || surface(width, height); if (given) { const { data } = hole.getImageData(0, 0, width, height); for (let y = 0; y < height; y += 2) for (let x = 0; x < width; x += 2) if (data[(y * width + x) * 4 + 3] > 20) touch(x, y); if (whole[0] === Infinity) return { end: () => false }; }
    Object.assign(hole, { lineWidth: size, lineCap: 'round', lineJoin: 'round', strokeStyle: '#ff3b5c', fillStyle: '#ff3b5c' });
    return {
      hole: hole.canvas,
      move(a, b) { hole.beginPath(); hole.moveTo(...a); hole.lineTo(b[0] + 0.01, b[1]); hole.stroke(); touch(...a); touch(...b); },
      end() {
        const margin = Math.max(40, size, (whole[2] - whole[0]) * 0.7, (whole[3] - whole[1]) * 0.7);
        const [x, y] = [Math.max(0, Math.floor(whole[0] - margin)), Math.max(0, Math.floor(whole[1] - margin))];
        const [w, h] = [Math.min(width, Math.ceil(whole[2] + margin)) - x, Math.min(height, Math.ceil(whole[3] + margin)) - y];
        if (w < 16 || h < 16) return false;
        const picture = ctx.getImageData(x, y, w, h);
        const mask = hole.getImageData(x, y, w, h);
        let left = 0;
        for (let i = 3; i < mask.data.length; i += 4) if (mask.data[i] <= 20) left++;
        if (left < w * h * 0.12) return false; // nothing around it to fill it with
        fillHole(picture, mask);
        const piece = surface(w, h);
        piece.putImageData(picture, 0, 0);
        // A soft edge hides where the old and the new meet.
        const edge = surface(w, h);
        edge.filter = `blur(${Math.max(1, size * 0.03)}px)`;
        edge.drawImage(hole.canvas, -x, -y);
        edge.filter = 'none';
        edge.drawImage(hole.canvas, -x, -y);
        piece.globalCompositeOperation = 'destination-in';
        piece.drawImage(edge.canvas, 0, 0);
        ctx.drawImage(piece.canvas, x, y);
        return true;
      },
    };
  }
  if (kind === 'red') {
    const fix = (px, py) => {
      const [x, y, d] = [Math.floor(px - r), Math.floor(py - r), Math.ceil(r * 2)];
      const part = ctx.getImageData(x, y, d, d);
      const { data } = part;
      for (let i = 0; i < data.length; i += 4) {
        const [col, row] = [(i / 4) % d, Math.floor(i / 4 / d)];
        const rest = Math.max(data[i + 1], data[i + 2]);
        if (Math.hypot(col - r, row - r) > r || data[i] < 60 || data[i] < rest * 1.45) continue;
        const k = Math.min(1, (data[i] / Math.max(1, rest) - 1.45) / 0.4);
        data[i] += ((data[i + 1] + data[i + 2]) / 2 - data[i]) * k;
      }
      ctx.putImageData(part, x, y);
    };
    return { move(a, b) { along(a, b, r / 2, fix); }, end: () => true };
  }
  const from = kind === 'clone' ? surface(width, height) : null;
  from?.drawImage(ctx.canvas, 0, 0);
  const other = from ? from.canvas : changedWhole(ctx.canvas, kind, Math.min(width, height) / 100);
  const d = Math.ceil(r * 2);
  Object.assign(dab.canvas, { width: d, height: d });
  const shade = soft(dab, r, kind === 'clone' ? power : Math.min(1, (PER_STAMP[kind] || 0.3) * (0.3 + power * 1.2)), kind === 'mosaic' ? 0.96 : kind === 'clone' ? 0.55 : 0.2);
  const [ox, oy] = offset || [0, 0];
  const put = (x, y) => {
    dab.globalCompositeOperation = 'copy';
    dab.fillStyle = shade;
    dab.fillRect(0, 0, d, d);
    dab.globalCompositeOperation = 'source-in';
    dab.drawImage(other, x - r + ox, y - r + oy, d, d, 0, 0, d, d);
    ctx.drawImage(dab.canvas, x - r, y - r);
  };
  return { move(a, b) { along(a, b, Math.max(1, r * 0.35), put); }, end: () => true };
}

// Moves pixels. Where each pixel comes from is kept in a coarse field, so that the picture is read only once and stays sharp.
function warp(ctx, kind, r, power) {
  const { width, height } = ctx.canvas; const from = surface(width, height); from.drawImage(ctx.canvas, 0, 0); const cell = Math.max(2, Math.ceil(Math.max(width, height) / 640)); const [gw, gh] = [Math.ceil(width / cell) + 2, Math.ceil(height / cell) + 2]; let [fx, fy] = [new Float32Array(gw * gh), new Float32Array(gw * gh)]; let most = 0;
  const read = (f, gx, gy) => { const x = Math.min(gw - 2, Math.max(0, Math.floor(gx))); const y = Math.min(gh - 2, Math.max(0, Math.floor(gy))); const [u, v] = [Math.min(1, Math.max(0, gx - x)), Math.min(1, Math.max(0, gy - y))]; const i = y * gw + x; return (f[i] * (1 - u) + f[i + 1] * u) * (1 - v) + (f[i + gw] * (1 - u) + f[i + gw + 1] * u) * v; };
  const dab = (x, y, mx, my) => {
    const [x0, y0, x1, y1] = [Math.max(0, Math.floor((x - r) / cell)), Math.max(0, Math.floor((y - r) / cell)), Math.min(gw - 1, Math.ceil((x + r) / cell)), Math.min(gh - 1, Math.ceil((y + r) / cell))]; const out = [];
    for (let gy = y0; gy <= y1; gy++) for (let gx = x0; gx <= x1; gx++) {
      const [dx, dy] = [gx * cell - x, gy * cell - y]; const d = Math.hypot(dx, dy) / r; if (d >= 1) continue; const k = (1 - d * d) ** 2; let [sx, sy] = [0, 0]; // where this place now takes its pixel from
      if (kind === 'push') { sx = -mx * k * (0.35 + power * 0.65); sy = -my * k * (0.35 + power * 0.65); } else if (kind === 'twirl') { const a = k * power * 0.09; sx = dx * Math.cos(a) - dy * Math.sin(a) - dx; sy = dx * Math.sin(a) + dy * Math.cos(a) - dy; } else { const q = k * power * 0.05 * (kind === 'bloat' ? -1 : 1); sx = dx * q; sy = dy * q; }
      const [qx, qy] = [gx + sx / cell, gy + sy / cell]; out.push(gy * gw + gx, sx + read(fx, qx, qy), sy + read(fy, qx, qy));
    }
    for (let i = 0; i < out.length; i += 3) { fx[out[i]] = out[i + 1]; fy[out[i]] = out[i + 2]; most = Math.max(most, Math.abs(out[i + 1]), Math.abs(out[i + 2])); }
  };
  const draw = (ax, ay, bx, by) => {
    const [x, y] = [Math.max(0, Math.floor(ax - r)), Math.max(0, Math.floor(ay - r))]; const [w, h] = [Math.min(width, Math.ceil(bx + r)) - x, Math.min(height, Math.ceil(by + r)) - y]; if (w < 1 || h < 1) return; const pad = Math.ceil(most) + 2; const [u, v] = [Math.max(0, x - pad), Math.max(0, y - pad)]; const [sw, sh] = [Math.min(width, x + w + pad) - u, Math.min(height, y + h + pad) - v];
    const src = from.getImageData(u, v, sw, sh).data; const out = ctx.createImageData(w, h); const to = out.data;
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const [gx, gy] = [(x + i) / cell, (y + j) / cell]; const px = Math.min(sw - 1.001, Math.max(0, x + i + read(fx, gx, gy) - u)); const py = Math.min(sh - 1.001, Math.max(0, y + j + read(fy, gx, gy) - v)); const [qx, qy] = [px | 0, py | 0]; const [s, t] = [px - qx, py - qy]; const a = (qy * sw + qx) * 4; const right = qx < sw - 1 ? 4 : 0; const down = qy < sh - 1 ? sw * 4 : 0; const o = (j * w + i) * 4;
      for (let c = 0; c < 4; c++) to[o + c] = (src[a + c] * (1 - s) + src[a + right + c] * s) * (1 - t) + (src[a + down + c] * (1 - s) + src[a + down + right + c] * s) * t;
    }
    ctx.putImageData(out, x, y);
  };
  return { move(a, b) { const step = Math.max(1, r * 0.2); let last = a; along(a, b, step, (x, y) => { dab(x, y, x - last[0], y - last[1]); last = [x, y]; }); draw(Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[0], b[0]), Math.max(a[1], b[1])); }, end: () => true };
}
// The same change as a brush makes, for a chosen part. mask: a canvas of any size. Gives false when there is nothing around it to fill it with.
export function onPart(ctx, kind, power, mask) {
  const { width, height } = ctx.canvas; if (kind === 'heal') { const hole = surface(width, height); hole.drawImage(mask, 0, 0, width, height); const job = stroke(ctx, { kind, size: Math.min(width, height) * 0.02, power: 1, given: hole }); return job.end(); }
  const piece = surface(width, height); piece.drawImage(changedWhole(ctx.canvas, kind, Math.min(width, height) / 100), 0, 0); piece.globalCompositeOperation = 'destination-in'; piece.drawImage(mask, 0, 0, width, height); ctx.save(); ctx.globalAlpha = power; ctx.drawImage(piece.canvas, 0, 0); ctx.restore(); return true;
}

// Rubs out of the mask of the cut-out, or brings back.
export function maskStroke(ctx, { back, size }) {
  const r = Math.max(2, size / 2);
  return {
    move(a, b) {
      ctx.save();
      ctx.globalCompositeOperation = back ? 'source-over' : 'destination-out';
      const shade = soft(ctx, r, 1, 0.75);
      along(a, b, Math.max(1, r * 0.3), (x, y) => { ctx.save(); ctx.translate(x - r, y - r); ctx.fillStyle = shade; ctx.fillRect(0, 0, r * 2, r * 2); ctx.restore(); });
      ctx.restore();
    },
    end: () => true,
  };
}

// Takes away everything next to a place that has about the same colour. near: 0 to 100.
export function wand(maskCtx, picture, [px, py], near) {
  const { width: w, height: h } = maskCtx.canvas;
  const look = surface(w, h);
  look.drawImage(picture, 0, 0, w, h);
  const { data } = look.getImageData(0, 0, w, h);
  const mask = maskCtx.getImageData(0, 0, w, h);
  const start = Math.min(h - 1, Math.max(0, Math.floor(py))) * w + Math.min(w - 1, Math.max(0, Math.floor(px)));
  const [r, g, b] = data.subarray(start * 4, start * 4 + 3);
  const most = (12 + near * 1.5) ** 2 * 3;
  const seen = new Uint8Array(w * h);
  const todo = [start];
  seen[start] = 1;
  while (todo.length) {
    const i = todo.pop();
    const k = i * 4;
    if ((data[k] - r) ** 2 * 1.2 + (data[k + 1] - g) ** 2 * 1.6 + (data[k + 2] - b) ** 2 * 1.2 > most) continue;
    mask.data[k + 3] = 0;
    const x = i % w;
    for (const [next, ok] of [[i - 1, x > 0], [i + 1, x < w - 1], [i - w, i >= w], [i + w, i < w * (h - 1)]]) if (ok && !seen[next]) { seen[next] = 1; todo.push(next); }
  }
  maskCtx.putImageData(mask, 0, 0);
  // A slightly soft edge, so that it does not look cut with scissors.
  const copy = surface(w, h);
  copy.filter = 'blur(0.8px)';
  copy.drawImage(maskCtx.canvas, 0, 0);
  maskCtx.globalCompositeOperation = 'destination-in';
  maskCtx.drawImage(copy.canvas, 0, 0);
  maskCtx.globalCompositeOperation = 'source-over';
}

// Light, contrast, colour and warmth that would suit the picture.
export function autoOf(el) {
  const small = surface(120, 120);
  small.drawImage(el, 0, 0, 120, 120);
  const { data } = small.getImageData(0, 0, 120, 120);
  const light = [];
  const sum = [0, 0, 0];
  let colour = 0;
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 128) continue;
    const [r, g, b] = data.subarray(i, i + 3);
    light.push(0.299 * r + 0.587 * g + 0.114 * b);
    sum[0] += r; sum[1] += g; sum[2] += b;
    colour += Math.max(r, g, b) - Math.min(r, g, b);
  }
  if (!light.length) return {};
  light.sort((a, b) => a - b);
  const at = (p) => light[Math.floor((light.length - 1) * p)];
  const [low, middle, high] = [at(0.02), at(0.5), at(0.98)];
  const clamp = (v, a, b) => Math.round(Math.max(a, Math.min(b, v)));
  const spread = Math.max(20, high - low);
  const cast = (sum[0] - sum[2]) / light.length; // above 0 the picture is yellow, below 0 it is blue
  return {
    light: clamp(100 + (122 - middle) * 0.22, 88, 124), contrast: clamp(100 + (225 - spread) * 0.13, 96, 122), shade: clamp((95 - at(0.25)) * 0.55, 0, 45), shine: clamp((235 - high) * 0.2 - (high > 250 ? 12 : 0), -20, 14),
    color: 100, vivid: clamp(32 - (colour / light.length) * 0.3, 4, 30), warm: clamp(-cast * 0.35, -18, 18), sharp: 22,
  };
}
