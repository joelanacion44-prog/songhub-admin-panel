// Thirty-eight more effects over the finished footage. effects.js gives the tools they share and draws them.
export const NEWEST = [
  ['swirl', 'Ipo-ipo'], ['fisheye', 'Fisheye'], ['pinch', 'Paloob'], ['stretch', 'Unat sa gitna'], ['glassy', 'Salaming de-tubo'], ['frost', 'Malabong salamin'], ['jelly', 'Gulaman'], ['melt', 'Natutunaw'], ['tiny', 'Maliit na planeta'], ['skew', 'Tabingi'],
  ['mirrorUp', 'Salamin, taas at baba'], ['mirrorFour', 'Salamin sa apat'], ['droste', 'Larawan sa larawan'], ['slicesFx', 'Hiwa-hiwang larawan'], ['jitter', 'Nagwawalang piraso'], ['ghosting', 'Lumulutang na anino'],
  ['invert', 'Baligtad na kulay'], ['solar', 'Solarize'], ['emboss', 'Nakaukit'], ['ascii', 'Gawa sa letra'], ['halftone', 'Diyaryo'], ['stitch', 'Burda'], ['bricks', 'Laruang bloke'], ['gameboy', 'Lumang laro'], ['xray', 'X-ray'], ['chrome', 'Likidong bakal'], ['edges', 'Kumikinang na guhit'], ['threeInk', 'Tatlong tinta'], ['redOnly', 'Pula lang ang may kulay'], ['stainedGlass', 'Makulay na salamin'],
  ['fireworks', 'Paputok sa langit'], ['meteors', 'Bulalakaw'], ['butterflies', 'Paruparo'], ['aurora', 'Aurora'], ['lasers', 'Laser show'], ['radar', 'Radar'], ['sandstorm', 'Buhangin sa hangin'], ['countIn', 'Bilang ng pelikula'],
];

export function drawers({ chance, copyOf, shrink }) {
  const TAU = Math.PI * 2;
  // Takes every point of a smaller copy from another place: from(x, y) with both from -1 to 1 gives the place.
  const warp = (fine, from) => (ctx, w, h, b, time) => {
    const small = shrink(ctx, Math.max(1, b / fine));
    const { width, height } = small.canvas;
    const image = small.getImageData(0, 0, width, height);
    const to = new Uint32Array(image.data.buffer);
    const old = to.slice();
    const r = Math.min(width, height) / 2;
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
      const [u, v] = from((x - width / 2) / r, (y - height / 2) / r, time, width / 2 / r, height / 2 / r);
      to[y * width + x] = old[Math.max(0, Math.min(height - 1, Math.round(v * r + height / 2))) * width + Math.max(0, Math.min(width - 1, Math.round(u * r + width / 2)))];
    }
    small.putImageData(image, 0, 0);
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(small.canvas, 0, 0, w, h);
  };
  // Changes the colour of every point: change(r, g, b, grey, i, width, greys) gives the new one.
  const points = (fine, change) => (ctx, w, h, b, time) => {
    const small = shrink(ctx, Math.max(1, b / fine));
    const { width, height } = small.canvas;
    const image = small.getImageData(0, 0, width, height);
    const { data } = image;
    const grey = new Float32Array(width * height);
    for (let i = 0; i < grey.length; i++) grey[i] = 0.3 * data[i * 4] + 0.59 * data[i * 4 + 1] + 0.11 * data[i * 4 + 2];
    for (let i = 0; i < grey.length; i++) { const now = change(data[i * 4], data[i * 4 + 1], data[i * 4 + 2], grey[i], i, width, grey, time); data[i * 4] = now[0]; data[i * 4 + 1] = now[1]; data[i * 4 + 2] = now[2]; }
    small.putImageData(image, 0, 0);
    ctx.drawImage(small.canvas, 0, 0, w, h);
  };
  // Paints one thing for every cell of the picture: each(ctx, x, y, size, r, g, b, grey, c, row).
  const cells = (count, back, each) => (ctx, w, h, b, time) => {
    const s = b / count;
    const small = shrink(ctx, s);
    const { width, height } = small.canvas;
    const { data } = small.getImageData(0, 0, width, height);
    if (back) { ctx.fillStyle = back; ctx.fillRect(0, 0, w, h); }
    const [cw, ch] = [w / width, h / height];
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) { const i = (y * width + x) * 4; const [r, g, u] = [data[i], data[i + 1], data[i + 2]]; each(ctx, (x + 0.5) * cw, (y + 0.5) * ch, Math.max(cw, ch), r, g, u, 0.3 * r + 0.59 * g + 0.11 * u, x, y, time); }
  };
  const mixed = (a, b, p) => a.map((v, k) => v + (b[k] - v) * p);
  const glow = (ctx, x, y, r, rgb, strong = 1) => { const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${rgb},${strong})`); g.addColorStop(1, `rgba(${rgb},0)`); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); };

  return {
    swirl: warp(420, (x, y, t) => { const far = Math.hypot(x, y); const a = Math.max(0, 1 - far) ** 2 * (2.2 + Math.sin(t * 1.5) * 1.2); return [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)]; }),
    fisheye: warp(460, (x, y) => { const far = Math.hypot(x, y); const k = far < 1 ? 0.45 + 0.55 * far * far : 1; return [x * k, y * k]; }),
    pinch: warp(460, (x, y) => { const far = Math.hypot(x, y) || 0.001; const k = far < 1 ? far ** -0.45 : 1; return [x * k, y * k]; }),
    stretch: warp(460, (x, y, t, w, h) => { const v = y / h; return [x, Math.sign(v) * Math.abs(v) ** 1.7 * h]; }),
    glassy: (ctx, w, h, b) => { const old = copyOf(ctx); const n = 14; const s = w / n; for (let i = 0; i < n; i++) { ctx.drawImage(old, Math.max(0, i * s - s * 0.7), 0, Math.min(s * 2.4, w - Math.max(0, i * s - s * 0.7)), h, i * s, 0, s + 1, h); const g = ctx.createLinearGradient(i * s, 0, (i + 1) * s, 0); g.addColorStop(0, 'rgba(255,255,255,.28)'); g.addColorStop(0.3, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(0,0,0,.25)'); ctx.fillStyle = g; ctx.fillRect(i * s, 0, s + 1, h); } },
    frost: warp(400, (x, y) => [x + (chance(Math.round(x * 200), Math.round(y * 200)) - 0.5) * 0.09, y + (chance(Math.round(y * 200), Math.round(x * 200) + 3) - 0.5) * 0.09]),
    jelly: warp(400, (x, y, t) => [x + Math.sin(y * 5 + t * 5) * 0.05, y + Math.sin(x * 5 + t * 6) * 0.05]),
    melt: (ctx, w, h, b, time) => { const old = copyOf(ctx); const n = 48; const p = (Math.sin(time * 0.9 - 1.5) + 1) / 2; for (let i = 0; i < n; i++) { const down = p * h * (0.06 + 0.22 * chance(i, 3)); ctx.drawImage(old, (i * w) / n, h * 0.25, w / n, h * 0.75, (i * w) / n, h * 0.25, w / n + 1, h * 0.75 + down); } },
    tiny: warp(440, (x, y, t, w, h) => { const a = Math.atan2(y, x) + t * 0.15; return [((((a / TAU) % 1) + 1) % 1 * 2 - 1) * w * 0.999, h - Math.min(2, Math.hypot(x, y) * 1.15) * h]; }),
    skew: warp(460, (x, y, t) => [x + y * Math.sin(t * 1.6) * 0.28, y]),
    mirrorUp: (ctx, w, h) => { const old = copyOf(ctx); ctx.save(); ctx.translate(0, h); ctx.scale(1, -1); ctx.drawImage(old, 0, 0, w, h / 2, 0, 0, w, h / 2); ctx.restore(); },
    mirrorFour: (ctx, w, h) => { const old = copyOf(ctx); for (const [x, y, sx, sy] of [[0, 0, 1, 1], [w, 0, -1, 1], [0, h, 1, -1], [w, h, -1, -1]]) { ctx.save(); ctx.translate(x, y); ctx.scale(sx, sy); ctx.drawImage(old, w * 0.25, h * 0.25, w / 2, h / 2, 0, 0, w / 2, h / 2); ctx.restore(); } },
    droste: (ctx, w, h, b, time) => { const old = copyOf(ctx); const zoom = 0.62; const p = (time * 0.35) % 1; for (let i = 0; i < 8; i++) { const s = zoom ** (i - p); ctx.save(); ctx.translate(w / 2, h / 2); ctx.rotate((i - p) * 0.12); ctx.drawImage(old, (-w * s) / 2, (-h * s) / 2, w * s, h * s); ctx.restore(); } },
    slicesFx: (ctx, w, h, b, time) => { const old = copyOf(ctx); const n = 9; ctx.fillStyle = '#0b0a0e'; ctx.fillRect(0, 0, w, h); for (let i = 0; i < n; i++) ctx.drawImage(old, (i * w) / n, 0, w / n, h, (i * w) / n + 1, Math.sin(time * 2 + i * 0.9) * h * 0.035, w / n - 2, h); },
    jitter: (ctx, w, h, b, time) => { const old = copyOf(ctx); const f = Math.floor(time * 9); for (let i = 0; i < 16; i++) { const [bw, bh] = [w * (0.1 + chance(i, f) * 0.25), h * (0.03 + chance(i, f + 1) * 0.08)]; const [x, y] = [chance(i, f + 2) * (w - bw), chance(i, f + 3) * (h - bh)]; ctx.drawImage(old, x, y, bw, bh, x + (chance(i, f + 4) - 0.5) * w * 0.14, y + (chance(i, f + 5) - 0.5) * h * 0.03, bw, bh); } },
    ghosting: (ctx, w, h, b, time) => { const old = copyOf(ctx); for (let i = 1; i < 4; i++) { ctx.globalAlpha = 0.34 - i * 0.07; const k = 1 + i * 0.07; ctx.drawImage(old, w / 2 - (w * k) / 2 + Math.sin(time * 1.4 + i) * b * 0.07 * i, h / 2 - (h * k) / 2 + Math.cos(time * 1.1 + i) * b * 0.05 * i, w * k, h * k); } },
    invert: points(480, (r, g, b) => [255 - r, 255 - g, 255 - b]),
    solar: points(480, (r, g, b) => [r, g, b].map((c) => (c < 128 ? c * 1.9 : (255 - c) * 1.9))),
    emboss: points(480, (r, g, b, grey, i, width, all) => { const v = 128 + ((all[i] ?? 0) - (all[i - width - 1] ?? all[i])) * 3.2; return [v, v * 0.98, v * 0.94]; }),
    ascii: cells(46, '#04070a', (ctx, x, y, s, r, g, b, grey) => { const c = ' .:-=+*%#@'[Math.min(9, Math.floor(grey / 25.6))]; if (c === ' ') return; const k = 255 / Math.max(90, r, g, b); ctx.font = `700 ${s * 1.25}px monospace`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = `rgb(${r * k},${g * k},${b * k})`; ctx.fillText(c, x, y); }),
    halftone: cells(64, '#f6f1e4', (ctx, x, y, s, r, g, b, grey, c, row) => { const d = s * 0.74 * Math.sqrt(Math.max(0, 1 - grey / 245)); if (d < 0.4) return; ctx.fillStyle = '#17141c'; ctx.beginPath(); ctx.arc(x + (row % 2 ? s / 2 : 0), y, d, 0, TAU); ctx.fill(); }),
    stitch: cells(52, '#efe6d4', (ctx, x, y, s, r, g, b) => { ctx.strokeStyle = `rgb(${r},${g},${b})`; ctx.lineWidth = s * 0.3; const e = s * 0.36; ctx.beginPath(); ctx.moveTo(x - e, y - e); ctx.lineTo(x + e, y + e); ctx.moveTo(x + e, y - e); ctx.lineTo(x - e, y + e); ctx.stroke(); }),
    bricks: cells(34, null, (ctx, x, y, s, r, g, b) => { const [q, k, u] = [r, g, b].map((c) => Math.round(c / 36) * 36); ctx.fillStyle = `rgb(${q},${k},${u})`; ctx.fillRect(x - s / 2, y - s / 2, s + 1, s + 1); ctx.fillStyle = 'rgba(0,0,0,.28)'; ctx.fillRect(x - s / 2, y + s * 0.42, s, s * 0.08); ctx.beginPath(); ctx.arc(x + s * 0.04, y + s * 0.05, s * 0.29, 0, TAU); ctx.fill(); ctx.fillStyle = `rgb(${q + 26},${k + 26},${u + 26})`; ctx.beginPath(); ctx.arc(x, y, s * 0.28, 0, TAU); ctx.fill(); }),
    gameboy: cells(96, null, (ctx, x, y, s, r, g, b, grey, c, row) => { const v = Math.min(3, Math.max(0, Math.floor(grey / 64 + ((c + row) % 2 ? 0.25 : -0.25)))); ctx.fillStyle = ['#0f380f', '#306230', '#8bac0f', '#c4d94a'][v]; ctx.fillRect(x - s / 2, y - s / 2, s + 1, s + 1); }),
    xray: points(440, (r, g, b, grey, i, width, all) => { const edge = Math.abs(grey - (all[i + 2] ?? grey)) + Math.abs(grey - (all[i + width * 2] ?? grey)); const v = Math.min(255, (255 - grey) * 0.75 + edge * 2); return [v * 0.55, v * 0.85, v]; }),
    chrome: points(480, (r, g, b, grey, i, width, all, t) => { const v = 128 + 127 * Math.sin(grey * 0.075 + t * 1.6); return [v * 0.88, v * 0.94, Math.min(255, v * 1.06 + 8)]; }),
    edges: points(460, (r, g, b, grey, i, width, all, t) => { const e = Math.min(1, (Math.abs(grey - (all[i + 1] ?? grey)) + Math.abs(grey - (all[i + width] ?? grey))) / 38); const a = (i % width) / width * 5 + t * 2; return [e * (150 + 105 * Math.sin(a)), e * (150 + 105 * Math.sin(a + 2.1)), e * (150 + 105 * Math.sin(a + 4.2))]; }),
    threeInk: points(460, (r, g, b, grey) => (grey < 85 ? [22, 38, 92] : grey < 160 ? [232, 74, 70] : [250, 234, 200])),
    redOnly: points(480, (r, g, b, grey) => { const p = Math.max(0, Math.min(1, (r - Math.max(g, b) - 28) / 34)); return [grey + (r - grey) * p, grey + (g - grey) * p, grey + (b - grey) * p]; }),
    stainedGlass: (ctx, w, h, b) => { const s = b / 13; const small = shrink(ctx, s); const { width, height } = small.canvas; const { data } = small.getImageData(0, 0, width, height); const spot = (c, r) => [(c + 0.1 + chance(c + 50, r) * 0.8) * s, (r + 0.1 + chance(r + 50, c) * 0.8) * s]; ctx.lineWidth = b * 0.007; ctx.strokeStyle = '#100c14'; ctx.lineJoin = 'round'; for (let r = -1; r <= height; r++) for (let c = -1; c <= width; c++) { const i = (Math.max(0, Math.min(height - 1, r)) * width + Math.max(0, Math.min(width - 1, c))) * 4; const quad = [spot(c, r), spot(c + 1, r), spot(c + 1, r + 1), spot(c, r + 1)]; for (const [k, tri] of [[1.25, [0, 1, 2]], [1.05, [0, 2, 3]]]) { ctx.fillStyle = `rgb(${data[i] * k},${data[i + 1] * k},${data[i + 2] * k})`; ctx.beginPath(); tri.forEach((q) => ctx.lineTo(...quad[q])); ctx.closePath(); ctx.fill(); ctx.stroke(); } } },
    fireworks: (ctx, w, h, b, time) => { ctx.globalCompositeOperation = 'screen'; for (let n = 0; n < 4; n++) { const beat = time * 0.55 + n * 0.27; const [k, p] = [Math.floor(beat), beat % 1]; const [x, y] = [(0.15 + chance(k, n + 3) * 0.7) * w, (0.1 + chance(k, n + 7) * 0.4) * h]; const rgb = ['255,217,104', '255,110,150', '120,200,255', '140,255,170'][(k + n) % 4]; if (p < 0.25) { glow(ctx, x, h - ((h - y) * p) / 0.25, b * 0.03, '255,240,200'); continue; } const q = (p - 0.25) / 0.75; const far = b * 0.34 * (1 - (1 - q) ** 3); for (let i = 0; i < 44; i++) { const a = (i / 44) * TAU; const f = far * (0.45 + 0.55 * chance(i, k)); glow(ctx, x + Math.cos(a) * f, y + Math.sin(a) * f + q * q * b * 0.1, b * 0.018, rgb, 1 - q); } } },
    meteors: (ctx, w, h, b, time) => { ctx.globalCompositeOperation = 'screen'; ctx.lineCap = 'round'; for (let i = 0; i < 22; i++) { const p = (time * (0.35 + chance(i, 1) * 0.35) + chance(i, 2)) % 1.6; if (p > 1) continue; const [x, y] = [(chance(i, 3) * 1.3 - p * 0.7 + 0.2) * w, (chance(i, 4) * 0.5 - 0.1 + p * 0.7) * h]; const long = b * 0.32; const g = ctx.createLinearGradient(x, y, x + long, y - long * 1.1); g.addColorStop(0, `rgba(255,255,255,${Math.sin(p * Math.PI)})`); g.addColorStop(1, 'rgba(140,190,255,0)'); ctx.strokeStyle = g; ctx.lineWidth = b * 0.012; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + long, y - long * 1.1); ctx.stroke(); glow(ctx, x, y, b * 0.022, '255,255,255', Math.sin(p * Math.PI)); } },
    butterflies: (ctx, w, h, b, time) => { for (let i = 0; i < 11; i++) { const s = b * (0.03 + chance(i, 1) * 0.035); ctx.save(); ctx.translate((((chance(i, 2) + time * 0.05 * (0.5 + chance(i, 3))) % 1.2) - 0.1) * w, (chance(i, 4) + Math.sin(time * 1.3 + i * 2) * 0.05) * h); ctx.rotate(Math.sin(time + i) * 0.35); ctx.scale(0.25 + 0.75 * Math.abs(Math.sin(time * 9 + i)), 1); ctx.fillStyle = ['#ff8a3d', '#5bb8ff', '#ffd968', '#d68cff'][i % 4]; for (const x of [-1, 1]) { ctx.beginPath(); ctx.ellipse(x * s * 0.62, -s * 0.35, s * 0.62, s * 0.55, x * 0.5, 0, TAU); ctx.ellipse(x * s * 0.45, s * 0.45, s * 0.42, s * 0.42, 0, 0, TAU); ctx.fill(); } ctx.fillStyle = '#201626'; ctx.fillRect(-s * 0.07, -s * 0.6, s * 0.14, s * 1.3); ctx.restore(); } },
    aurora: (ctx, w, h, b, time) => { ctx.globalCompositeOperation = 'screen'; const n = 60; for (let l = 0; l < 3; l++) for (let i = 0; i < n; i++) { const x = (i / n) * w; const y = h * (0.13 + l * 0.07) + Math.sin(i * 0.17 + time * 0.8 + l * 2) * h * 0.05; const high = h * (0.24 + 0.08 * Math.sin(i * 0.33 + time + l)); const g = ctx.createLinearGradient(0, y - high * 0.3, 0, y + high); const c = ['70,255,170', '90,170,255', '200,110,255'][l]; g.addColorStop(0, `rgba(${c},0)`); g.addColorStop(0.3, `rgba(${c},.42)`); g.addColorStop(1, `rgba(${c},0)`); ctx.fillStyle = g; ctx.fillRect(x, y - high * 0.3, w / n + 1, high * 1.3); } },
    lasers: (ctx, w, h, b, time) => { ctx.globalCompositeOperation = 'screen'; ctx.lineCap = 'round'; for (let i = 0; i < 12; i++) { const side = i % 2; const a = Math.sin(time * (0.8 + chance(i, 1)) + i) * 0.7 + (side ? Math.PI * 0.75 : Math.PI * 0.25); const [x, y] = [side ? w : 0, 0]; const [ex, ey] = [x + Math.cos(a) * h * 1.6, y + Math.sin(a) * h * 1.6]; const c = ['0,255,140', '255,40,120', '60,140,255'][i % 3]; for (const [wide, strong] of [[0.016, 0.22], [0.004, 0.95]]) { ctx.strokeStyle = `rgba(${c},${strong})`; ctx.lineWidth = b * wide; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(ex, ey); ctx.stroke(); } } },
    radar: (ctx, w, h, b, time) => { ctx.fillStyle = 'rgba(0,26,10,.5)'; ctx.fillRect(0, 0, w, h); ctx.save(); ctx.translate(w / 2, h / 2); ctx.strokeStyle = 'rgba(90,255,150,.75)'; ctx.lineWidth = b * 0.004; for (let i = 1; i < 5; i++) { ctx.beginPath(); ctx.arc(0, 0, b * 0.11 * i, 0, TAU); ctx.stroke(); } ctx.beginPath(); ctx.moveTo(-b * 0.46, 0); ctx.lineTo(b * 0.46, 0); ctx.moveTo(0, -b * 0.46); ctx.lineTo(0, b * 0.46); ctx.stroke(); const a = time * 1.8; for (let i = 0; i < 26; i++) { ctx.fillStyle = `rgba(90,255,150,${0.34 * (1 - i / 26)})`; ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, b * 0.44, a - (i + 1) * 0.04, a - i * 0.04); ctx.fill(); } ctx.globalCompositeOperation = 'screen'; for (let i = 0; i < 6; i++) { const at = chance(i, 1) * TAU; const seen = (((a - at) % TAU) + TAU) % TAU; const f = b * (0.1 + chance(i, 2) * 0.3); glow(ctx, Math.cos(at) * f, Math.sin(at) * f, b * 0.03, '170,255,190', Math.max(0, 1 - seen / 4)); } ctx.restore(); },
    sandstorm: (ctx, w, h, b, time) => { ctx.fillStyle = 'rgba(196,140,70,.36)'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = 'rgba(255,226,170,.75)'; for (let i = 0; i < 240; i++) { const x = ((chance(i, 1) + time * (0.7 + chance(i, 2))) % 1.1) * w; ctx.fillRect(x, (chance(i, 3) + Math.sin(time * 2 + i) * 0.01) * h, b * (0.01 + chance(i, 4) * 0.03), b * 0.002); } },
    countIn: (ctx, w, h, b, time) => { const p = time % 1; const n = 5 - (Math.floor(time) % 5); ctx.fillStyle = 'rgba(226,214,186,.86)'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = 'rgba(60,50,40,.35)'; ctx.beginPath(); ctx.moveTo(w / 2, h / 2); ctx.arc(w / 2, h / 2, Math.hypot(w, h), -TAU / 4, -TAU / 4 + p * TAU); ctx.fill(); ctx.strokeStyle = '#2a231c'; ctx.lineWidth = b * 0.008; for (const r of [0.3, 0.34]) { ctx.beginPath(); ctx.arc(w / 2, h / 2, b * r, 0, TAU); ctx.stroke(); } ctx.beginPath(); ctx.moveTo(0, h / 2); ctx.lineTo(w, h / 2); ctx.moveTo(w / 2, 0); ctx.lineTo(w / 2, h); ctx.stroke(); ctx.fillStyle = '#2a231c'; ctx.font = `800 ${b * 0.42}px Archivo, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(n, w / 2, h / 2 + b * 0.02); },
  };
}
