// The selection of the photo editor: which part of the picture the next step is for. A mask the size of the sheet, and the moving line around it.
const surface = (width = 1, height = 1) => Object.assign(document.createElement('canvas'), { width, height }).getContext('2d');
export const WAYS = [['rect', 'Parihaba'], ['oval', 'Bilog'], ['lasso', 'Lasso'], ['poly', 'Tuwid na lasso'], ['thing', 'Bagay'], ['wand', 'Magic wand'], ['colour', 'Kulay saanman'], ['brush', 'Brush']];
export const MODES = [['new', 'Bago'], ['add', 'Dagdagan'], ['sub', 'Bawasan']];
const MOST = 1400;

// The places that look like the place that was pressed: next to it, or everywhere. data: RGBA; gives 0 or 255 for each pixel.
export function alike(data, w, h, px, py, near, everywhere) {
  const out = new Uint8ClampedArray(w * h); const start = Math.min(h - 1, Math.max(0, Math.floor(py))) * w + Math.min(w - 1, Math.max(0, Math.floor(px))); const [r, g, b] = [data[start * 4], data[start * 4 + 1], data[start * 4 + 2]]; const most = (6 + near * 1.3) ** 2 * 3;
  const fits = (i) => (data[i * 4] - r) ** 2 * 1.2 + (data[i * 4 + 1] - g) ** 2 * 1.6 + (data[i * 4 + 2] - b) ** 2 * 1.2 <= most; if (everywhere) { for (let i = 0; i < out.length; i++) if (fits(i)) out[i] = 255; return out; }
  const seen = new Uint8Array(w * h); const todo = [start]; seen[start] = 1;
  while (todo.length) { const i = todo.pop(); if (!fits(i)) continue; out[i] = 255; const x = i % w; if (x > 0 && !seen[i - 1]) { seen[i - 1] = 1; todo.push(i - 1); } if (x < w - 1 && !seen[i + 1]) { seen[i + 1] = 1; todo.push(i + 1); } if (i >= w && !seen[i - w]) { seen[i - w] = 1; todo.push(i - w); } if (i < w * (h - 1) && !seen[i + w]) { seen[i + w] = 1; todo.push(i + w); } }
  return out;
}
// The thing inside a box: what does not look like the edge of the box belongs to it. box: [x0, y0, x1, y1] in pixels.
export function thingIn(data, w, h, box) {
  const [x0, y0, x1, y1] = [Math.max(0, Math.floor(box[0])), Math.max(0, Math.floor(box[1])), Math.min(w, Math.ceil(box[2])), Math.min(h, Math.ceil(box[3]))]; const [bw, bh] = [x1 - x0, y1 - y0]; const out = new Uint8ClampedArray(w * h); if (bw < 6 || bh < 6) return out;
  const at = (x, y) => { const i = (y * w + x) * 4; return [data[i], data[i + 1], data[i + 2]]; }; const far = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 * 1.4 + (a[2] - b[2]) ** 2;
  const groups = (list, n) => { const mid = Array.from({ length: n }, (_, i) => list[Math.floor(((i + 0.5) / n) * list.length)].slice()); for (let turn = 0; turn < 7; turn++) { const sum = mid.map(() => [0, 0, 0, 0]); for (const c of list) { let [best, d] = [0, Infinity]; mid.forEach((m, i) => { const q = far(c, m); if (q < d) [best, d] = [i, q]; }); const s = sum[best]; s[0] += c[0]; s[1] += c[1]; s[2] += c[2]; s[3]++; } sum.forEach((s, i) => { if (s[3]) mid[i] = [s[0] / s[3], s[1] / s[3], s[2] / s[3]]; }); } return mid; };
  const rim = Math.max(2, Math.round(Math.min(bw, bh) * 0.035)); const [edge, core] = [[], []]; const jump = Math.max(1, Math.round(Math.sqrt((bw * bh) / 12000)));
  for (let y = y0; y < y1; y += jump) for (let x = x0; x < x1; x += jump) { const side = Math.min(x - x0, y - y0, x1 - 1 - x, y1 - 1 - y); if (side <= rim) edge.push(at(x, y)); else if (Math.abs(x - (x0 + x1) / 2) < bw * 0.24 && Math.abs(y - (y0 + y1) / 2) < bh * 0.24) core.push(at(x, y)); }
  if (edge.length < 12 || core.length < 12) return out; const back = groups(edge, 6); let own = groups(core, 6).filter((c) => Math.min(...back.map((b) => far(b, c))) > 420); if (!own.length) own = groups(core, 6);
  const sure = new Float32Array(bw * bh); for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) { const c = at(x + x0, y + y0); const [a, b] = [Math.min(...back.map((m) => far(c, m))), Math.min(...own.map((m) => far(c, m)))]; const away = ((x / bw - 0.5) * 2) ** 2 + ((y / bh - 0.5) * 2) ** 2; sure[y * bw + x] = a / (a + b + 1) + 0.24 * Math.max(-0.6, 1 - away * 1.15); } // the middle of the box belongs to the thing sooner than its corners
  const r = Math.max(1, Math.round(Math.min(bw, bh) / 90)); const smooth = blur(sure, bw, bh, r); const on = new Uint8Array(bw * bh); for (let i = 0; i < on.length; i++) on[i] = smooth[i] > 0.5 ? 1 : 0;
  // The large pieces, and the holes in them.
  const piece = largest(on, bw, bh, 0.06); const outer = new Uint8Array(bw * bh); const todo = []; for (let x = 0; x < bw; x++) todo.push(x, (bh - 1) * bw + x); for (let y = 0; y < bh; y++) todo.push(y * bw, y * bw + bw - 1);
  while (todo.length) { const i = todo.pop(); if (outer[i] || piece[i]) continue; outer[i] = 1; const x = i % bw; if (x > 0) todo.push(i - 1); if (x < bw - 1) todo.push(i + 1); if (i >= bw) todo.push(i - bw); if (i < bw * (bh - 1)) todo.push(i + bw); }
  for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) if (!outer[y * bw + x]) out[(y + y0) * w + x + x0] = 255;
  return out;
}
function blur(from, w, h, r) { const row = new Float32Array(from.length); const out = new Float32Array(from.length); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let [s, n] = [0, 0]; for (let d = -r; d <= r; d++) if (x + d >= 0 && x + d < w) { s += from[y * w + x + d]; n++; } row[y * w + x] = s / n; } for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let [s, n] = [0, 0]; for (let d = -r; d <= r; d++) if (y + d >= 0 && y + d < h) { s += row[(y + d) * w + x]; n++; } out[y * w + x] = s / n; } return out; }
function largest(on, w, h, least = 1) { const mark = new Int32Array(on.length); const sizes = [0]; let [best, most, n] = [0, 0, 0]; for (let s = 0; s < on.length; s++) { if (!on[s] || mark[s]) continue; n++; let many = 0; const todo = [s]; mark[s] = n; while (todo.length) { const i = todo.pop(); many++; const x = i % w; for (const [q, ok] of [[i - 1, x > 0], [i + 1, x < w - 1], [i - w, i >= w], [i + w, i < w * (h - 1)]]) if (ok && on[q] && !mark[q]) { mark[q] = n; todo.push(q); } } sizes[n] = many; if (many > most) [best, most] = [n, many]; } const out = new Uint8Array(on.length); if (best) for (let i = 0; i < out.length; i++) out[i] = mark[i] && sizes[mark[i]] >= most * least ? 1 : 0; return out; }

// sheet: what the picture lies in. paper(): the size of the picture. picture(w, h): a context with the photo as it is seen. changed(): something was chosen or let go.
export function createSelection(sheet, { paper, picture, changed }) {
  const ants = document.createElement('canvas'); ants.id = 'ants'; ants.hidden = true; ants.setAttribute('aria-hidden', 'true'); sheet.append(ants);
  let mask = null; let draft = null; let timer = 0; let step = 0; const ring = surface(); const stripes = surface(8, 8); let poly = [];
  const size = () => { const [w, h] = paper(); const k = Math.min(1, MOST / Math.max(w, h)); return [Math.max(1, Math.round(w * k)), Math.max(1, Math.round(h * k))]; };
  const whole = () => surface(...size());
  function outline() { // one line of pixels around what is chosen, small enough for a phone
    const from = draft?.canvas || mask?.canvas; if (!from) return; const k = Math.min(1, 760 / Math.max(from.width, from.height)); const [w, h] = [Math.round(from.width * k), Math.round(from.height * k)]; Object.assign(ring.canvas, { width: w, height: h }); Object.assign(ants, { width: w, height: h });
    for (const [x, y] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, 1], [-1, 1], [1, -1]]) ring.drawImage(from, x, y, w, h); ring.globalCompositeOperation = 'destination-out'; ring.drawImage(from, 0, 0, w, h); ring.drawImage(from, 0, 0, w, h); ring.globalCompositeOperation = 'source-over'; march();
  }
  function march() {
    const c = ants.getContext('2d'); stripes.fillStyle = '#000'; stripes.fillRect(0, 0, 8, 8); stripes.fillStyle = '#fff'; for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) if ((x + y + step) % 8 < 4) stripes.fillRect(x, y, 1, 1);
    c.globalCompositeOperation = 'copy'; c.drawImage(ring.canvas, 0, 0); c.globalCompositeOperation = 'source-in'; c.fillStyle = c.createPattern(stripes.canvas, 'repeat'); c.fillRect(0, 0, ants.width, ants.height); c.globalCompositeOperation = 'source-over';
  }
  function show() { const on = Boolean(mask || draft); ants.hidden = !on; clearInterval(timer); timer = 0; if (!on) return; outline(); if (!matchMedia('(prefers-reduced-motion: reduce)').matches) timer = setInterval(() => { if (document.hidden) return; step = (step + 1) % 8; march(); }, 130); }
  function join(next, mode) { // next: a context of the same size
    if (mode !== 'new' && mask) { mask.globalCompositeOperation = mode === 'add' ? 'source-over' : 'destination-out'; mask.drawImage(next.canvas, 0, 0, mask.canvas.width, mask.canvas.height); mask.globalCompositeOperation = 'source-over'; } else if (mode !== 'sub') mask = next;
    if (mask && empty(mask)) mask = null; draft = null; show(); changed();
  }
  const empty = (c) => { const s = surface(96, 96); s.imageSmoothingQuality = 'high'; s.drawImage(c.canvas, 0, 0, 96, 96); return !s.getImageData(0, 0, 96, 96).data.some((v, i) => i % 4 === 3 && v > 6); };
  const fromBytes = (bytes, w, h) => { const c = surface(w, h); const d = c.createImageData(w, h); for (let i = 0; i < bytes.length; i++) { d.data[i * 4 + 3] = bytes[i]; } c.putImageData(d, 0, 0); const s = surface(w, h); s.filter = 'blur(0.7px)'; s.drawImage(c.canvas, 0, 0); return s; };
  const path = (c, pts) => { const { width: w, height: h } = c.canvas; c.beginPath(); pts.forEach(([x, y]) => c.lineTo(x * w, y * h)); c.closePath(); };
  const box = ([ax, ay], [bx, by], even) => { let [dx, dy] = [bx - ax, by - ay]; if (even) { const [w, h] = paper(); const m = Math.min(Math.abs(dx) * w, Math.abs(dy) * h); dx = (Math.sign(dx) * m) / w; dy = (Math.sign(dy) * m) / h; } return [Math.min(ax, ax + dx), Math.min(ay, ay + dy), Math.abs(dx), Math.abs(dy)]; };
  const api = {
    get on() { return Boolean(mask); }, get canvas() { return mask?.canvas || null; }, get corners() { return poly.length; },
    clear() { if (!mask && !draft && !poly.length) return; mask = draft = null; poly = []; show(); changed(); },
    use(el, mode = 'new') { const c = whole(); c.drawImage(el, 0, 0, c.canvas.width, c.canvas.height); join(c, mode); },
    all() { const c = whole(); c.fillRect(0, 0, c.canvas.width, c.canvas.height); join(c, 'new'); },
    invert() { const c = whole(); c.fillRect(0, 0, c.canvas.width, c.canvas.height); if (mask) { c.globalCompositeOperation = 'destination-out'; c.drawImage(mask.canvas, 0, 0, c.canvas.width, c.canvas.height); } mask = null; join(c, 'new'); },
    feather(px) { if (!mask) return; const c = whole(); c.filter = `blur(${(px / 100) * Math.min(c.canvas.width, c.canvas.height) * 0.25 + 0.3}px)`; c.drawImage(mask.canvas, 0, 0); join(c, 'new'); },
    grow(by) { if (!mask) return; const c = whole(); const { width: w, height: h } = c.canvas; const r = (Math.abs(by) / 100) * Math.min(w, h); if (by < 0) { c.fillRect(0, 0, w, h); c.globalCompositeOperation = 'destination-out'; c.drawImage(mask.canvas, 0, 0); const o = surface(w, h); for (let i = 0; i < 24; i++) o.drawImage(c.canvas, Math.cos(i * 0.2618) * r, Math.sin(i * 0.2618) * r); const d = surface(w, h); d.drawImage(mask.canvas, 0, 0); d.globalCompositeOperation = 'destination-out'; d.drawImage(o.canvas, 0, 0); d.globalCompositeOperation = 'source-over'; join(d, 'new'); return; } for (let i = 0; i < 24; i++) c.drawImage(mask.canvas, Math.cos(i * 0.2618) * r, Math.sin(i * 0.2618) * r); c.drawImage(mask.canvas, 0, 0); join(c, 'new'); },
    bounds() { if (!mask) return null; const k = 200; const s = surface(k, k); s.drawImage(mask.canvas, 0, 0, k, k); const { data } = s.getImageData(0, 0, k, k); let [a, b, c, d] = [k, k, 0, 0]; for (let y = 0; y < k; y++) for (let x = 0; x < k; x++) if (data[(y * k + x) * 4 + 3] > 40) { a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x + 1); d = Math.max(d, y + 1); } return c > a ? { x: a / k, y: b / k, w: (c - a) / k, h: (d - b) / k } : null; },
    redraw: show,
    closePoly(mode) { if (poly.length > 2) { const c = whole(); path(c, poly); c.fill(); poly = []; join(c, mode); } else { poly = []; draft = null; show(); changed(); } },
    // One finger from begin to end. p: 0 to 1 on the sheet.
    begin(p, { way, mode, power, size: thick = 8 }, even) {
      if (way === 'wand' || way === 'colour') { const [w, h] = size(); const look = picture(w, h); join(fromBytes(alike(look.getImageData(0, 0, w, h).data, w, h, p[0] * w, p[1] * h, power, way === 'colour'), w, h), mode); return null; }
      if (way === 'poly') { const near = poly.length > 2 && Math.hypot((p[0] - poly[0][0]) * paper()[0], (p[1] - poly[0][1]) * paper()[1]) < Math.min(...paper()) * 0.045; if (near) { api.closePoly(mode); return null; } poly.push(p); draft = whole(); draft.lineWidth = Math.max(2, draft.canvas.width / 250); path(draft, poly); if (poly.length > 2) draft.fill(); else draft.stroke(); if (poly.length === 1) { draft.beginPath(); draft.arc(p[0] * draft.canvas.width, p[1] * draft.canvas.height, draft.canvas.width / 120, 0, 7); draft.fill(); } show(); changed(); return null; }
      const pts = [p]; draft = whole(); const paint = (to) => {
        const { width: w, height: h } = draft.canvas; if (way === 'brush') { Object.assign(draft, { lineWidth: (Math.min(w, h) * thick) / 100, lineCap: 'round', lineJoin: 'round' }); const a = pts.at(-1); draft.beginPath(); draft.moveTo(a[0] * w, a[1] * h); draft.lineTo(to[0] * w + 0.01, to[1] * h); draft.stroke(); pts.push(to); return; }
        draft.clearRect(0, 0, w, h); if (way === 'lasso') { pts.push(to); path(draft, pts); draft.fill(); return; } const [x, y, a, b] = box(p, to, even); draft.beginPath(); if (way === 'oval') draft.ellipse((x + a / 2) * w, (y + b / 2) * h, (a / 2) * w, (b / 2) * h, 0, 0, 7); else draft.rect(x * w, y * h, a * w, b * h); draft.fill();
      };
      let last = p; let asked = 0; if (way === 'brush') paint(p);
      return {
        move(to) { last = to; paint(to); asked ||= requestAnimationFrame(() => { asked = 0; if (draft) { ants.hidden = false; outline(); } }); },
        end() { cancelAnimationFrame(asked); const made = draft; draft = null; if (!made) return; const tiny = way !== 'brush' && Math.hypot((last[0] - p[0]) * paper()[0], (last[1] - p[1]) * paper()[1]) < Math.min(...paper()) * 0.012 && pts.length < 6; if (tiny) { if (mode === 'new') api.clear(); show(); return; } if (way === 'thing') { const [w, h] = size(); const [x, y, a, b] = box(p, last, even); join(fromBytes(thingIn(picture(w, h).getImageData(0, 0, w, h).data, w, h, [x * w, y * h, (x + a) * w, (y + b) * h]), w, h), mode); return; } join(made, mode); },
        cancel() { cancelAnimationFrame(asked); draft = null; show(); },
      };
    },
  };
  return api;
}
