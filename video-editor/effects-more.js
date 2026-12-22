// Fifty more effects over the finished footage. effects.js gives the tools they share and draws them.
export const MORE = [
  ['hearts', 'Mga puso'], ['stars', 'Mga bituin'], ['petals', 'Talulot'], ['leaves', 'Mga dahon'], ['bubbles', 'Bula'], ['fireflies', 'Alitaptap'], ['embers', 'Baga ng apoy'], ['dust', 'Alikabok sa ilaw'],
  ['money', 'Umuulan ng pera'], ['notes', 'Nota ng musika'], ['feathers', 'Balahibo'], ['sparks', 'Kislap'], ['balloons', 'Lobo'], ['fog', 'Hamog'], ['coins', 'Mga barya'], ['laughs', 'Mga tawa'],
  ['leak', 'Liwanag sa gilid'], ['rays', 'Sinag ng araw'], ['flare', 'Lens flare'], ['disco', 'Disco'], ['strobe', 'Kisap ng ilaw'], ['spot', 'Spotlight'], ['bolt', 'Kidlat'], ['neon', 'Neon na gilid'], ['rainbow', 'Bahaghari'], ['police', 'Ilaw ng pulis'],
  ['oldfilm', 'Sinaunang pelikula'], ['cctv', 'CCTV'], ['polaroid', 'Polaroid'], ['strip', 'Film strip'], ['projector', 'Projector'], ['grid', 'Grid ng kamera'], ['round', 'Bilugang kanto'], ['binocular', 'Largabista'], ['scope', 'Scope'], ['tube', 'Lumang TV set'],
  ['wave', 'Alon'], ['ripple', 'Patak sa tubig'], ['split', 'Hiwalay na kulay'], ['four', 'Apat na screen'], ['nine', 'Siyam na screen'], ['pond', 'Repleksiyon sa tubig'], ['tilt', 'Miniature'], ['rush', 'Zoom blur'], ['glow', 'Malambot na ningning'],
  ['sketch', 'Guhit ng lapis'], ['duo', 'Dalawang kulay'], ['heat', 'Thermal'], ['poster', 'Poster'], ['goggles', 'Night vision'],
];

export function drawers({ chance, copyOf, shrink }) {
  // Things that fall, rise or float. up: against gravity; each(ctx, size, i, time) draws one around 0, 0.
  const many = (count, { size = 0.05, vary = 0.6, speed = 0.12, up = false, sway = 0.03, spin = 0, alpha = 1 }, each) => (ctx, w, h, b, time) => {
    for (let i = 0; i < count; i++) {
      const far = ((chance(i, 31) + time * speed * (0.6 + chance(i, 32) * 0.8)) % 1.3) - 0.15;
      ctx.save();
      ctx.translate((chance(i, 33) + Math.sin(time * (0.7 + chance(i, 34)) + i) * sway) * w, (up ? 1 - far : far) * h);
      ctx.rotate(spin ? Math.sin(time * spin + i * 2) * 0.8 + i : 0);
      ctx.globalAlpha = alpha;
      each(ctx, b * size * (1 - vary / 2 + chance(i, 35) * vary), i, time);
      ctx.restore();
    }
  };
  const glow = (ctx, x, y, r, colour, strong = 1) => {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(${colour},${strong})`);
    g.addColorStop(1, `rgba(${colour},0)`);
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  };
  const letter = (ctx, text, size, colour = '#ffffff') => {
    ctx.font = `700 ${size}px Archivo, "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = colour;
    ctx.fillText(text, 0, 0);
  };
  const petal = (ctx, s, a, b2) => { ctx.beginPath(); ctx.moveTo(0, -s / 2); ctx.quadraticCurveTo(s * a, 0, 0, s / 2); ctx.quadraticCurveTo(-s * b2, 0, 0, -s / 2); ctx.fill(); };
  // Changes every point of a smaller copy: change(r, g, b, grey, i, width, data) returns the new [r, g, b].
  const points = (ctx, w, h, b, fine, change) => {
    const small = shrink(ctx, Math.max(1, b / fine));
    const { width, height } = small.canvas;
    const from = small.getImageData(0, 0, width, height);
    const grey = new Float32Array(width * height);
    for (let i = 0; i < grey.length; i++) grey[i] = 0.3 * from.data[i * 4] + 0.59 * from.data[i * 4 + 1] + 0.11 * from.data[i * 4 + 2];
    for (let i = 0; i < grey.length; i++) {
      const [r, g, u] = change(grey[i], i, width, grey, from.data);
      from.data[i * 4] = r; from.data[i * 4 + 1] = g; from.data[i * 4 + 2] = u;
    }
    small.putImageData(from, 0, 0);
    ctx.drawImage(small.canvas, 0, 0, w, h);
  };
  const mixed = (a, b, p) => a.map((v, k) => v + (b[k] - v) * p);
  const blurred = (ctx, w, h, b, soft) => { const { canvas } = shrink(ctx, b / soft); ctx.imageSmoothingQuality = 'high'; ctx.drawImage(canvas, 0, 0, w, h); };
  const around = (ctx, w, h, path, colour = '#050408') => { ctx.fillStyle = colour; ctx.beginPath(); ctx.rect(0, 0, w, h); path(); ctx.fill('evenodd'); };
  const screens = (n) => (ctx, w, h) => {
    const picture = copyOf(ctx);
    for (let i = 0; i < n * n; i++) ctx.drawImage(picture, ((i % n) * w) / n, (Math.floor(i / n) * h) / n, w / n, h / n);
  };
  const dim = (ctx, w, h, x, y, r, dark) => { const g = ctx.createRadialGradient(x, y, r * 0.55, x, y, r); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(0,0,0,${dark})`); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h); };

  return {
    hearts: many(26, { size: 0.085, up: true, sway: 0.04 }, (ctx, s, i) => {
      ctx.fillStyle = ['#ff3d63', '#ff7fa4', '#ffffff'][i % 3];
      ctx.beginPath();
      ctx.moveTo(0, s * 0.42);
      ctx.bezierCurveTo(-s * 0.75, -s * 0.05, -s * 0.4, -s * 0.6, 0, -s * 0.2);
      ctx.bezierCurveTo(s * 0.4, -s * 0.6, s * 0.75, -s * 0.05, 0, s * 0.42);
      ctx.fill();
    }),
    stars: many(46, { size: 0.06, speed: 0.012, sway: 0 }, (ctx, s, i, time) => {
      const k = s * (0.25 + 0.75 * Math.abs(Math.sin(time * 1.6 + i * 1.7)));
      ctx.fillStyle = i % 3 ? '#ffffff' : '#ffe07a';
      ctx.beginPath();
      for (let n = 0; n < 8; n++) ctx.lineTo(Math.cos((n * Math.PI) / 4) * k * (n % 2 ? 0.13 : 0.6), Math.sin((n * Math.PI) / 4) * k * (n % 2 ? 0.13 : 0.6));
      ctx.fill();
    }),
    petals: many(44, { size: 0.05, spin: 1.3, sway: 0.06 }, (ctx, s, i) => { ctx.fillStyle = ['#ffb7cf', '#ff94b8', '#ffe1ea'][i % 3]; petal(ctx, s, 0.55, 0.55); }),
    leaves: many(34, { size: 0.075, spin: 1, sway: 0.07 }, (ctx, s, i) => {
      ctx.fillStyle = ['#d9731f', '#b8431a', '#e8a62c', '#8f6b1d'][i % 4];
      petal(ctx, s, 0.6, 0.45);
      ctx.strokeStyle = 'rgba(60,25,5,.5)'; ctx.lineWidth = s * 0.05; ctx.beginPath(); ctx.moveTo(0, -s / 2); ctx.lineTo(0, s * 0.62); ctx.stroke();
    }),
    bubbles: many(30, { size: 0.1, up: true, vary: 1.2 }, (ctx, s) => {
      ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.fillStyle = 'rgba(190,230,255,.16)'; ctx.lineWidth = s * 0.045;
      ctx.beginPath(); ctx.arc(0, 0, s / 2, 0, 7); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 0, s * 0.35, 3.5, 4.4); ctx.stroke();
    }),
    fireflies: (ctx, w, h, b, time) => {
      ctx.globalCompositeOperation = 'screen';
      for (let i = 0; i < 34; i++) {
        const x = chance(i, 41) + Math.sin(time * 0.5 + i) * 0.05 + Math.sin(time * 1.1 + i * 3) * 0.02;
        ctx.globalAlpha = Math.max(0, Math.sin(time * (0.8 + chance(i, 42)) + i * 2));
        glow(ctx, x * w, (chance(i, 43) + Math.cos(time * 0.4 + i) * 0.05) * h, b * 0.035, '226,255,120');
      }
    },
    embers: (ctx, w, h, b, time) => {
      ctx.globalCompositeOperation = 'screen';
      many(70, { size: 0.022, up: true, speed: 0.25, vary: 1.3, sway: 0.05 }, (c, s, i) => glow(c, 0, 0, s, i % 3 ? '255,120,30' : '255,215,110'))(ctx, w, h, b, time);
    },
    dust: (ctx, w, h, b, time) => { ctx.globalCompositeOperation = 'screen'; many(80, { size: 0.016, speed: 0.022, sway: 0.05, vary: 1.4, alpha: 0.65 }, (c, s) => glow(c, 0, 0, s, '255,238,205'))(ctx, w, h, b, time); },
    money: many(24, { size: 0.15, speed: 0.2, spin: 1.6, sway: 0.05 }, (ctx, s, i, time) => {
      ctx.scale(1, 0.35 + 0.65 * Math.abs(Math.cos(time * 2.2 + i)));
      ctx.fillStyle = ['#7fb8d9', '#e6b34a', '#8cc28a'][i % 3]; ctx.fillRect(-s / 2, -s * 0.22, s, s * 0.44);
      ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = s * 0.025; ctx.strokeRect(-s * 0.45, -s * 0.17, s * 0.9, s * 0.34);
      letter(ctx, '₱', s * 0.3);
    }),
    notes: many(20, { size: 0.1, up: true, sway: 0.05 }, (ctx, s, i) => letter(ctx, i % 2 ? '♪' : '♫', s, ['#ffffff', '#ffd968', '#8fd8ff'][i % 3])),
    feathers: many(18, { size: 0.13, speed: 0.05, spin: 0.7, sway: 0.09 }, (ctx, s) => { ctx.fillStyle = 'rgba(255,255,255,.92)'; petal(ctx, s, 0.28, 0.2); ctx.strokeStyle = 'rgba(120,120,140,.5)'; ctx.lineWidth = s * 0.015; ctx.beginPath(); ctx.moveTo(0, -s * 0.45); ctx.lineTo(0, s * 0.6); ctx.stroke(); }),
    sparks: (ctx, w, h, b, time) => {
      ctx.globalCompositeOperation = 'screen'; ctx.lineCap = 'round';
      for (let burst = 0; burst < 2; burst++) {
        const beat = time * 0.9 + burst * 0.5;
        const [n, p] = [Math.floor(beat), beat % 1];
        const [x, y] = [(0.2 + chance(n, burst + 50) * 0.6) * w, (0.15 + chance(n, burst + 52) * 0.4) * h];
        ctx.strokeStyle = ['#ffd968', '#ff8fc4', '#8fd8ff'][(n + burst) % 3];
        ctx.lineWidth = b * 0.007 * (1 - p); ctx.globalAlpha = 1 - p;
        ctx.beginPath();
        for (let i = 0; i < 30; i++) {
          const a = (i / 30) * 6.283 + n; const far = b * 0.36 * (0.5 + chance(i, n)) * (1 - (1 - p) ** 3); const drop = p * p * b * 0.12;
          ctx.moveTo(x + Math.cos(a) * far * 0.8, y + Math.sin(a) * far * 0.8 + drop * 0.8); ctx.lineTo(x + Math.cos(a) * far, y + Math.sin(a) * far + drop);
        }
        ctx.stroke();
      }
    },
    balloons: many(14, { size: 0.17, up: true, speed: 0.1 }, (ctx, s, i) => {
      ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = s * 0.015; ctx.beginPath(); ctx.moveTo(0, s * 0.45); ctx.quadraticCurveTo(s * 0.12, s * 0.8, 0, s * 1.1); ctx.stroke();
      ctx.fillStyle = ['#ff5a6e', '#ffc93d', '#4db8ff', '#6ddba6', '#b58cff'][i % 5]; ctx.beginPath(); ctx.ellipse(0, 0, s * 0.36, s * 0.46, 0, 0, 7); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.45)'; ctx.beginPath(); ctx.ellipse(-s * 0.13, -s * 0.18, s * 0.06, s * 0.12, 0.4, 0, 7); ctx.fill();
    }),
    fog: (ctx, w, h, b, time) => {
      for (let i = 0; i < 14; i++) { ctx.globalAlpha = 0.5; glow(ctx, (((chance(i, 61) + time * 0.025 * (1 + chance(i, 62))) % 1.5) - 0.25) * w, (0.45 + chance(i, 63) * 0.6) * h, Math.max(w, h) * 0.32, '225,230,240', 0.55); }
    },
    coins: many(34, { size: 0.07, speed: 0.32, sway: 0.01 }, (ctx, s, i, time) => {
      const flat = Math.cos(time * 6 + i);
      ctx.scale(Math.max(0.12, Math.abs(flat)), 1); ctx.fillStyle = '#e39a1c'; ctx.beginPath(); ctx.arc(0, 0, s / 2, 0, 7); ctx.fill();
      ctx.fillStyle = '#ffd54a'; ctx.beginPath(); ctx.arc(0, 0, s * 0.38, 0, 7); ctx.fill(); letter(ctx, '₱', s * 0.5, '#a86508');
    }),
    laughs: many(18, { size: 0.12, up: true, speed: 0.16, sway: 0.05 }, (ctx, s) => letter(ctx, '😂', s)),
    leak: (ctx, w, h, b, time) => {
      ctx.globalCompositeOperation = 'screen';
      glow(ctx, w * (0.02 + 0.1 * Math.sin(time * 0.7)), h * (0.3 + 0.25 * Math.sin(time * 0.5)), Math.max(w, h) * 0.6, '255,110,40', 0.85);
      glow(ctx, w * (1 + 0.08 * Math.sin(time * 0.9)), h * (0.75 + 0.2 * Math.cos(time * 0.6)), Math.max(w, h) * 0.45, '255,60,110', 0.7);
    },
    rays: (ctx, w, h, b, time) => {
      ctx.globalCompositeOperation = 'screen'; ctx.translate(w * 0.85, -h * 0.05);
      const far = Math.hypot(w, h) * 1.1; const light = ctx.createRadialGradient(0, 0, 0, 0, 0, far); light.addColorStop(0, 'rgba(255,236,180,.75)'); light.addColorStop(1, 'rgba(255,220,150,0)'); ctx.fillStyle = light;
      for (let i = 0; i < 9; i++) { const a = 1.65 + i * 0.17 + Math.sin(time * 0.25 + i) * 0.04; const wide = 0.03 + 0.03 * chance(i, 71); ctx.globalAlpha = 0.45 + 0.4 * Math.sin(time * 0.8 + i * 2); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a - wide) * far, Math.sin(a - wide) * far); ctx.lineTo(Math.cos(a + wide) * far, Math.sin(a + wide) * far); ctx.fill(); }
    },
    flare: (ctx, w, h, b, time) => {
      ctx.globalCompositeOperation = 'screen';
      const [x, y] = [w * (0.25 + 0.1 * Math.sin(time * 0.5)), h * 0.22]; const [dx, dy] = [w / 2 - x, h / 2 - y];
      glow(ctx, x, y, b * 0.42, '255,245,220'); ctx.save(); ctx.translate(x, y); ctx.scale(1, 0.03); glow(ctx, 0, 0, w, '130,180,255'); ctx.restore();
      for (const [at, r, c] of [[0.6, 0.05, '120,200,255'], [1.1, 0.09, '255,170,90'], [1.5, 0.04, '160,255,190'], [2, 0.14, '190,130,255']]) { ctx.globalAlpha = 0.55; glow(ctx, x + dx * at, y + dy * at, b * r * 1.6, c, 0.7); }
    },
    disco: (ctx, w, h, b, time) => {
      ctx.globalCompositeOperation = 'screen';
      for (let i = 0; i < 6; i++) { const a = Math.PI / 2 + Math.sin(time * 1.3 + i * 1.1) * 0.8; const x = ((i + 0.5) / 6) * w; const far = h * 1.2; const g = ctx.createLinearGradient(x, 0, x, h); const c = ['255,60,120', '60,180,255', '255,210,60', '130,90,255', '60,255,170', '255,120,40'][i]; g.addColorStop(0, `rgba(${c},.75)`); g.addColorStop(1, `rgba(${c},.05)`); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + Math.cos(a - 0.1) * far, Math.sin(a - 0.1) * far); ctx.lineTo(x + Math.cos(a + 0.1) * far, Math.sin(a + 0.1) * far); ctx.fill(); }
      for (let i = 0; i < 50; i++) { ctx.globalAlpha = 0.5; glow(ctx, ((chance(i, 81) + time * 0.06) % 1) * w, chance(i, 82) * h, b * 0.025, '255,255,255'); }
    },
    strobe: (ctx, w, h, b, time) => { ctx.fillStyle = '#ffffff'; ctx.globalAlpha = 0.5 * Math.max(0, 1 - ((time * 2) % 1) * 4); ctx.fillRect(0, 0, w, h); }, // two soft flashes a second, which is safe to look at
    spot: (ctx, w, h, b, time) => dim(ctx, w, h, w * (0.5 + 0.12 * Math.sin(time * 0.8)), h * (0.45 + 0.05 * Math.cos(time * 0.6)), b * 0.62, 0.88),
    bolt: (ctx, w, h, b, time) => {
      const n = Math.floor(time / 1.6); const p = (time % 1.6) / 1.6;
      ctx.fillStyle = 'rgba(8,14,40,.42)'; ctx.fillRect(0, 0, w, h);
      if (p > 0.35) return;
      ctx.globalAlpha = 1 - p / 0.35; ctx.fillStyle = 'rgba(200,215,255,.35)'; ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#ffffff'; ctx.shadowColor = '#7fa4ff'; ctx.shadowBlur = b * 0.05; ctx.lineWidth = b * 0.009; ctx.lineJoin = 'round'; ctx.beginPath();
      let x = (0.25 + chance(n, 91) * 0.5) * w;
      for (let i = 0; i <= 9; i++) { ctx.lineTo(x, (i / 9) * h * 0.72); x += (chance(n * 10 + i, 92) - 0.5) * b * 0.26; }
      ctx.stroke();
    },
    neon: (ctx, w, h, b, time) => {
      const e = b * 0.045; const c = `hsl(${(time * 60) % 360} 100% 62%)`; ctx.strokeStyle = c; ctx.shadowColor = c; ctx.lineJoin = 'round';
      for (const [wide, blur] of [[0.02, 0.09], [0.012, 0.04]]) { ctx.lineWidth = b * wide; ctx.shadowBlur = b * blur; ctx.strokeRect(e, e, w - e * 2, h - e * 2); }
      ctx.shadowBlur = 0; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = b * 0.004; ctx.strokeRect(e, e, w - e * 2, h - e * 2);
    },
    rainbow: (ctx, w, h, b, time) => { ctx.globalCompositeOperation = 'soft-light'; const g = ctx.createLinearGradient(0, 0, w, h); for (let i = 0; i <= 6; i++) g.addColorStop(i / 6, `hsl(${(i * 60 + time * 50) % 360} 100% 55%)`); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h); },
    police: (ctx, w, h, b, time) => { ctx.globalCompositeOperation = 'screen'; const s = Math.sin(time * 6.28); ctx.globalAlpha = Math.max(0.1, s); glow(ctx, 0, h * 0.3, w, '255,20,40', 0.95); ctx.globalAlpha = Math.max(0.1, -s); glow(ctx, w, h * 0.3, w, '30,70,255', 0.95); },
    oldfilm: (ctx, w, h, b, time) => {
      const f = Math.floor(time * 14);
      points(ctx, w, h, b, 420, (g) => { const v = Math.min(255, (g - 128) * 1.15 + 134 + chance(f, 1) * 12); return [v * 1.02, v * 0.93, v * 0.76]; });
      ctx.strokeStyle = 'rgba(255,250,225,.4)'; ctx.fillStyle = 'rgba(20,12,4,.75)'; ctx.lineWidth = b * 0.003;
      for (let i = 0; i < 3; i++) { const x = chance(Math.floor(f / 4), i) * w; ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + b * 0.01, h); ctx.stroke(); }
      for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.ellipse(chance(f, i + 9) * w, chance(f, i + 29) * h, b * 0.01 * chance(f, i + 49), b * 0.005, i, 0, 7); ctx.fill(); }
      dim(ctx, w, h, w / 2, h / 2, Math.hypot(w, h) * 0.56, 0.75);
    },
    cctv: (ctx, w, h, b, time) => {
      points(ctx, w, h, b, 300, (g) => [g * 0.8, g * 0.95, g * 0.85]);
      ctx.fillStyle = 'rgba(0,0,0,.22)'; for (let y = 0; y < h; y += b * 0.012) ctx.fillRect(0, y, w, b * 0.005);
      ctx.font = `700 ${b * 0.042}px "Courier New", monospace`; ctx.fillStyle = '#ffffff'; ctx.textBaseline = 'top'; ctx.fillText('CAM 01', b * 0.05, b * 0.06);
      const two = (n) => String(Math.floor(n)).padStart(2, '0'); ctx.fillText(`22:${two(14 + time / 60)}:${two(time % 60)}`, b * 0.05, h - b * 0.11);
    },
    polaroid: (ctx, w, h, b) => { const e = b * 0.055; around(ctx, w, h, () => ctx.rect(e, e, w - e * 2, h - e * 2 - h * 0.12), '#f7f3ea'); },
    strip: (ctx, w, h, b, time) => {
      const e = b * 0.115; ctx.fillStyle = '#0c0a0d'; ctx.fillRect(0, 0, e, h); ctx.fillRect(w - e, 0, e, h); ctx.fillStyle = '#f1e8d6';
      const lead = b * 0.13; for (let y = -lead + ((time * b * 0.35) % lead); y < h; y += lead) for (const x of [e * 0.27, w - e * 0.73]) ctx.fillRect(x, y, e * 0.46, lead * 0.5);
    },
    projector: (ctx, w, h, b, time) => { ctx.globalCompositeOperation = 'multiply'; const v = 215 + Math.floor(chance(Math.floor(time * 12), 3) * 40); ctx.fillStyle = `rgb(${v},${v - 12},${v - 45})`; ctx.fillRect(0, 0, w, h); ctx.globalCompositeOperation = 'source-over'; dim(ctx, w, h, w / 2, h / 2, Math.hypot(w, h) * 0.55, 0.92); },
    grid: (ctx, w, h, b, time) => {
      ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineWidth = Math.max(1, b * 0.0025); ctx.beginPath(); for (const p of [1 / 3, 2 / 3]) { ctx.moveTo(w * p, 0); ctx.lineTo(w * p, h); ctx.moveTo(0, h * p); ctx.lineTo(w, h * p); } ctx.stroke();
      const s = b * (0.11 + 0.012 * Math.max(0, Math.cos(time * 5))); ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = b * 0.006; ctx.strokeRect(w / 2 - s, h * 0.42 - s, s * 2, s * 2);
    },
    round: (ctx, w, h, b) => { const e = b * 0.035; around(ctx, w, h, () => (ctx.roundRect ? ctx.roundRect(e, e, w - e * 2, h - e * 2, b * 0.1) : ctx.rect(e, e, w - e * 2, h - e * 2))); },
    binocular: (ctx, w, h, b) => { const r = Math.min(w * 0.29, h * 0.42); const spare = copyOf(ctx); ctx.fillStyle = '#050408'; ctx.fillRect(0, 0, w, h); ctx.beginPath(); ctx.arc(w / 2 - r * 0.66, h / 2, r, 0, 7); ctx.closePath(); ctx.arc(w / 2 + r * 0.66, h / 2, r, 0, 7); ctx.clip(); ctx.drawImage(spare, 0, 0); },
    scope: (ctx, w, h, b, time) => { const [x, y] = [w / 2 + Math.sin(time) * b * 0.02, h / 2 + Math.cos(time * 1.3) * b * 0.02]; const r = b * 0.44; around(ctx, w, h, () => { ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, 7); }); ctx.strokeStyle = 'rgba(0,0,0,.85)'; ctx.lineWidth = b * 0.005; ctx.beginPath(); ctx.moveTo(x - r, y); ctx.lineTo(x + r, y); ctx.moveTo(x, y - r); ctx.lineTo(x, y + r); ctx.stroke(); ctx.fillStyle = '#ff2f3f'; ctx.beginPath(); ctx.arc(x, y, b * 0.009, 0, 7); ctx.fill(); },
    tube: (ctx, w, h, b) => { const e = b * 0.075; around(ctx, w, h, () => (ctx.roundRect ? ctx.roundRect(e, e, w - e * 2, h - e * 2.9, b * 0.12) : ctx.rect(e, e, w - e * 2, h - e * 2.9)), '#6b4226'); ctx.fillStyle = 'rgba(0,0,0,.2)'; for (let y = e; y < h - e * 1.9; y += b * 0.012) ctx.fillRect(e, y, w - e * 2, b * 0.004); ctx.fillStyle = '#e8c98f'; for (const x of [0.78, 0.88]) { ctx.beginPath(); ctx.arc(w * x, h - e * 0.95, e * 0.42, 0, 7); ctx.fill(); } },
    wave: (ctx, w, h, b, time) => { const picture = copyOf(ctx); const step = Math.max(2, Math.round(h / 160)); const zoom = 1.08; for (let y = 0; y < h; y += step) { const dx = Math.sin((y / h) * 14 + time * 4) * b * 0.022; ctx.drawImage(picture, 0, y, w, step, dx - (w * (zoom - 1)) / 2, y, w * zoom, step + 1); } },
    ripple: (ctx, w, h, b, time) => { // every point is taken from a little nearer or farther from the middle
      const small = shrink(ctx, Math.max(1, b / 480)); const { width, height } = small.canvas; const image = small.getImageData(0, 0, width, height); const to = new Uint32Array(image.data.buffer); const from = to.slice(); const wide = Math.min(width, height) / 9;
      for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
        const [dx, dy] = [x - width / 2, y - height / 2]; const far = Math.sqrt(dx * dx + dy * dy) || 1; const k = 1 + (Math.sin((far / wide) * 6.283 - time * 7) * wide * 0.1) / far;
        to[y * width + x] = from[Math.max(0, Math.min(height - 1, Math.round(height / 2 + dy * k))) * width + Math.max(0, Math.min(width - 1, Math.round(width / 2 + dx * k)))];
      }
      small.putImageData(image, 0, 0); ctx.drawImage(small.canvas, 0, 0, w, h);
    },
    split: (ctx, w, h, b, time) => {
      const away = Math.max(1, Math.round((b / 90) * (1 + Math.sin(time * 3)) + b / 160)); const small = shrink(ctx, Math.max(1, b / 480)); const { width, height } = small.canvas; const image = small.getImageData(0, 0, width, height); const { data } = image; const old = data.slice(); const d = Math.max(1, Math.round((away * width) / w));
      for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) { const i = (y * width + x) * 4; data[i] = old[(y * width + Math.max(0, x - d)) * 4]; data[i + 2] = old[(y * width + Math.min(width - 1, x + d)) * 4 + 2]; }
      small.putImageData(image, 0, 0); ctx.drawImage(small.canvas, 0, 0, w, h);
    },
    four: screens(2), nine: screens(3),
    pond: (ctx, w, h, b, time) => { const picture = copyOf(ctx); const line = h * 0.62; ctx.drawImage(picture, 0, h * 0.19, w, line, 0, 0, w, line); const step = Math.max(2, Math.round(h / 200)); for (let y = line; y < h; y += step) { const from = h * 0.19 + line - (y - line) - step; ctx.drawImage(picture, 0, Math.max(0, from), w, step, Math.sin(y / (b * 0.02) + time * 4) * b * 0.008 * (1 + (y - line) / b), y, w, step + 1); } ctx.fillStyle = 'rgba(10,50,90,.35)'; ctx.fillRect(0, line, w, h - line); },
    tilt: (ctx, w, h, b) => { const sharp = copyOf(ctx); blurred(ctx, w, h, b, 60); for (let i = 0; i < 6; i++) { const from = h * (0.24 + i * 0.024); ctx.save(); ctx.globalAlpha = 0.34; ctx.beginPath(); ctx.rect(0, from, w, h - from * 2 + h * 0.06); ctx.clip(); ctx.drawImage(sharp, 0, 0); ctx.restore(); } ctx.save(); ctx.beginPath(); ctx.rect(0, h * 0.38, w, h * 0.3); ctx.clip(); ctx.drawImage(sharp, 0, 0); ctx.restore(); },
    rush: (ctx, w, h) => { const picture = shrink(ctx, 3).canvas; for (let i = 1; i <= 6; i++) { const k = 1 + i * 0.042; ctx.globalAlpha = 0.36 * (1 - i / 8); ctx.drawImage(picture, (w * (1 - k)) / 2, (h * (1 - k)) / 2, w * k, h * k); } },
    glow: (ctx, w, h, b) => { const { canvas } = shrink(ctx, b / 48); ctx.globalCompositeOperation = 'screen'; ctx.globalAlpha = 0.55; ctx.imageSmoothingQuality = 'high'; ctx.drawImage(canvas, 0, 0, w, h); },
    sketch: (ctx, w, h, b) => points(ctx, w, h, b, 400, (g, i, width, grey) => { const v = Math.max(0, Math.min(255, 250 - (Math.abs(g - (grey[i + 1] ?? g)) + Math.abs(g - (grey[i + width] ?? g))) * 5 - Math.max(0, 70 - g) * 0.9)); return [v, v * 0.985, v * 0.95]; }),
    duo: (ctx, w, h, b) => points(ctx, w, h, b, 420, (g) => mixed([38, 14, 92], [255, 150, 92], Math.min(1, g / 225))),
    heat: (ctx, w, h, b) => { const steps = [[10, 0, 60], [90, 0, 160], [230, 30, 80], [255, 150, 0], [255, 245, 130]]; points(ctx, w, h, b, 260, (g) => { const at = Math.min(3.999, (g / 255) * 4); return mixed(steps[Math.floor(at)], steps[Math.floor(at) + 1], at % 1); }); },
    poster: (ctx, w, h, b) => points(ctx, w, h, b, 360, (g, i, width, grey, d) => [0, 1, 2].map((k) => Math.round(Math.max(0, Math.min(255, (g + (d[i * 4 + k] - g) * 1.6) * 1.06)) / 64) * 64)),
    goggles: (ctx, w, h, b, time) => { const f = Math.floor(time * 15); points(ctx, w, h, b, 300, (g, i) => { const v = Math.min(255, g * 1.35 + 14 + ((i * 7919 + f * 104729) % 37) - 18); return [v * 0.22, v, v * 0.3]; }); dim(ctx, w, h, w / 2, h / 2, b * 0.72, 0.95); },
  };
}
