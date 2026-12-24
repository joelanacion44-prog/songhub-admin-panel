// The 14 tools of the photo editor that do a whole job with one press. Each makes one step that can be undone.
import { drawWords, fresh, surface } from './photo-draw.js';
import { loadFont } from './styles.js';

const { min, max, round, floor, hypot, PI } = Math;
const hex = (rgb) => `#${rgb.map((v) => max(0, min(255, round(v))).toString(16).padStart(2, '0')).join('')}`;

export const TOOLS = [
  ['balance', 'Ayusin ang puti', 'Inaalis ang dilaw o asul na dala ng ilaw.'], ['palette', 'Mga kulay ng larawan', 'Limang pangunahing kulay na may code.'],
  ['watermark', 'Watermark sa buong larawan', 'Inuulit ang pangalan mo para hindi manakaw.', 'words'], ['stampdate', 'Petsa ng kuha', 'Kahel na petsa gaya ng lumang camera.'],
  ['meme', 'Meme', 'Malaking text sa itaas at ibaba.'], ['popout', 'Lumalabas sa frame', '3D na litrato: ang ulo ay lampas sa kuwadro.', 'person'],
  ['silhouette', 'Anino sa takipsilim', 'Itim na hugis ng tao sa harap ng araw.', 'person'], ['clones', 'Tatlong ikaw', 'Dalawang kopya sa magkabilang gilid.', 'person'],
  ['outline', 'Neon sa paligid ng tao', 'Kumikinang ang guhit, madilim ang likod.', 'person'], ['magazine', 'Pabalat ng magasin', 'Nasa likod ng ulo ang pangalan.', 'person words'],
  ['movie', 'Poster ng pelikula', 'May pamagat at mga pangalan sa ibaba.', 'words'], ['compare', 'Dati at ngayon', 'Hati ang larawan: orihinal at na-edit.'],
  ['idsheet', 'ID na pang-print', 'Maraming ID sa isang 4 × 6 na papel.', '', [['600x600', '2 × 2 in, 6 piraso'], ['300x300', '1 × 1 in, 24 piraso'], ['413x531', 'Passport, 8 piraso']]],
  ['grid9', 'Hatiin sa 9 para sa profile', 'Siyam na larawan na bubuo ng isa sa Instagram.'],
].map(([id, name, about, needs = '', options = null]) => ({ id, name, about, needs, options }));

// words: what the owner typed, for the tools that write something. Gives a sentence to say, or nothing.
export async function runTool(app, id, words = '', option = '') {
  const own = (text) => words.trim() || text;
  // The photo with its colours at full size; the person alone, cut out of the same.
  const whole = () => app.full({}, false);
  async function people() {
    const mask = app.doc.mask || await app.removePerson();
    if (!mask) return null;
    const all = whole();
    const { width: w, height: h } = all.canvas;
    const shape = app.full({ mask, lab: [], clip: { ...app.doc.clip, fill: 'clear', rim: '' } }, false);
    const person = surface(w, h);
    person.drawImage(app.full({ mask: '' }, false).canvas, 0, 0);
    person.globalCompositeOperation = 'destination-in';
    person.drawImage(shape.canvas, 0, 0, w, h);
    const see = surface(100, 100); // where the person is, 0 to 1
    see.drawImage(person.canvas, 0, 0, 100, 100);
    const { data } = see.getImageData(0, 0, 100, 100);
    const box = { l: 1, t: 1, r: 0, b: 0 };
    for (let i = 0; i < 10000; i++) if (data[i * 4 + 3] > 110) { const [x, y] = [(i % 100) / 100, floor(i / 100) / 100]; Object.assign(box, { l: min(box.l, x), r: max(box.r, x + 0.01), t: min(box.t, y), b: max(box.b, y + 0.01) }); }
    if (box.r <= box.l) return null;
    return { all, person, w, h, box };
  }
  const keep = (ctx, clear = false) => app.put({ ...fresh(app.addPic(ctx.canvas, clear)), layers: app.doc.layers });
  const flat = (ctx) => app.put(fresh(app.addPic(ctx.canvas))); // the layers are in the picture now

  if (id === 'balance') {
    const c = app.pixels(120, { lab: (app.doc.lab || []).filter((s) => s.id !== 'balance') });
    const { data } = c.getImageData(0, 0, c.canvas.width, c.canvas.height);
    const sum = [0, 0, 0];
    let all = 0;
    for (let i = 0; i < data.length; i += 4) { // what is nearly grey tells the colour of the lamp
      const [r, g, b] = [data[i], data[i + 1], data[i + 2]];
      const [low, high] = [min(r, g, b), max(r, g, b)];
      if (high < 45 || high > 248) continue;
      const w = max(0.02, 1 - (high - low) / high / 0.45);
      sum[0] += r * w; sum[1] += g * w; sum[2] += b * w; all += w;
    }
    if (!all) return 'Walang masukat na puti sa larawan.';
    const mean = sum.map((v) => v / all);
    const middle = mean[0] * 0.3 + mean[1] * 0.59 + mean[2] * 0.11;
    const gains = mean.map((v) => max(0.65, min(1.55, middle / v)));
    if (gains.every((g) => Math.abs(g - 1) < 0.02)) return 'Pantay na ang puti ng larawan.';
    app.put({ lab: [{ id: 'balance', power: 100, k: 0, color: hex(gains.map((g) => (g / 1.6) * 255)) }, ...(app.doc.lab || []).filter((s) => s.id !== 'balance')] });
    return 'Naayos ang puti. Nasa listahan ng nakapatong ang lakas.';
  }
  if (id === 'palette') {
    const c = app.pixels(70);
    const { data } = c.getImageData(0, 0, c.canvas.width, c.canvas.height);
    const px = [];
    for (let i = 0; i < data.length; i += 4) if (data[i + 3] > 200) px.push([data[i], data[i + 1], data[i + 2]]);
    if (px.length < 9) return 'Walang makuhang kulay.';
    const far = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;
    const mids = [px[floor(px.length / 2)]];
    while (mids.length < 5) mids.push(px.reduce((best, p) => { const d = min(...mids.map((m) => far(m, p))); return d > best[1] ? [p, d] : best; }, [px[0], -1])[0]);
    for (let turn = 0; turn < 9; turn++) {
      const sums = mids.map(() => [0, 0, 0, 0]);
      for (const p of px) { let k = 0; for (let i = 1; i < 5; i++) if (far(mids[i], p) < far(mids[k], p)) k = i; for (let j = 0; j < 3; j++) sums[k][j] += p[j]; sums[k][3]++; }
      sums.forEach((s, i) => { if (s[3]) mids[i] = [s[0] / s[3], s[1] / s[3], s[2] / s[3]]; });
    }
    mids.sort((a, b) => a[0] + a[1] + a[2] - b[0] - b[1] - b[2]);
    const card = surface(1500, 330);
    card.fillStyle = '#ffffff';
    card.beginPath(); card.roundRect(0, 0, 1500, 330, 36); card.fill();
    mids.forEach((m, i) => {
      card.fillStyle = hex(m);
      card.beginPath(); card.roundRect(30 + i * 290, 30, 280, 200, 20); card.fill();
      Object.assign(card, { fillStyle: '#17131f', font: '700 46px Archivo, sans-serif', textAlign: 'center' });
      card.fillText(hex(m).toUpperCase(), 170 + i * 290, 292);
    });
    app.addLayer({ type: 'image', pic: app.addPic(card.canvas, true), size: 78, y: 86, shape: 'none' });
    return '';
  }
  if (id === 'watermark') {
    const [w, h] = app.size();
    const k = min(1, 2400 / max(w, h));
    const c = surface(round(w * k), round(h * k));
    const { width, height } = c.canvas;
    const size = min(width, height) * 0.052;
    await loadFont('Montserrat').catch(() => {});
    Object.assign(c, { font: `700 ${size}px Montserrat, sans-serif`, fillStyle: '#ffffff', strokeStyle: '#00000090', lineWidth: size * 0.05, textAlign: 'center' });
    const text = own('© Akin ito');
    const step = c.measureText(text).width + size * 2;
    c.translate(width / 2, height / 2);
    c.rotate(-PI / 7);
    const reach = hypot(width, height) / 2;
    for (let y = -reach, n = 0; y < reach; y += size * 3.4, n++) for (let x = -reach - step + (n % 2) * step * 0.5; x < reach + step; x += step) { c.strokeText(text, x, y); c.fillText(text, x, y); }
    app.addLayer({ type: 'image', pic: app.addPic(c.canvas, true), size: 100, opacity: 38, lock: true, shape: 'none' });
    return 'May watermark na. Baguhin ang Linaw nito sa Layers.';
  }
  if (id === 'stampdate') {
    const now = new Date();
    app.addLayer({ type: 'text', text: `'${String(now.getFullYear()).slice(2)} ${now.getMonth() + 1} ${now.getDate()}`, size: 3.3, font: 'Press Start 2P', color: '#ffb14a', shadow: true, glow: true, shadowColor: '#ff5a1f', x: 80, y: 92 });
    return '';
  }
  if (id === 'meme') {
    const style = { type: 'text', size: 12, font: 'Anton', color: '#ffffff', line: 16, lineColor: '#000000', upper: true };
    app.addLayer({ ...style, text: 'Kapag Lunes na', y: 11 });
    app.addLayer({ ...style, text: 'Bukas na lang', y: 89 });
    return 'Pindutin ang text sa larawan, tapos ang Text sa ibaba para baguhin.';
  }
  if (id === 'movie') {
    const at = { type: 'text', y: 50, color: '#ffffff' };
    const [w, h] = app.size();
    const dark = surface(600, 400);
    const g = dark.createLinearGradient(0, 0, 0, 400);
    g.addColorStop(0, '#05040a00'); g.addColorStop(0.6, '#05040ad0'); g.addColorStop(1, '#05040a');
    dark.fillStyle = g;
    dark.fillRect(0, 0, 600, 400);
    app.addLayer({ type: 'image', pic: app.addPic(dark.canvas, true), size: 102, shape: 'none', lock: true, y: 100 - (w / h) * 33 });
    const title = own('Huling Tag-ulan');
    app.addLayer({ ...at, text: title, size: min(15, (150 / title.length) * max(1, w / h)), font: 'Anton', upper: true, space: 4, room: 98, y: 79 });
    app.addLayer({ ...at, text: 'Isang kuwento ng pag-uwi', size: 4, font: 'Playfair Display', color: '#f2d9a0', y: 88.5 });
    app.addLayer({ ...at, text: 'SA MGA SINEHAN NGAYONG TAON', size: 2.4, font: 'Montserrat', space: 20, y: 95 });
    return '';
  }
  if (id === 'compare') {
    const now = app.full();
    const { width: w, height: h } = now.canvas;
    const old = app.pics.get(app.first().pic);
    const c = surface(w, h);
    c.imageSmoothingQuality = 'high';
    const k = max(w / old.w, h / old.h);
    c.drawImage(old.canvas, (w - old.w * k) / 2, (h - old.h * k) / 2, old.w * k, old.h * k);
    c.drawImage(now.canvas, w / 2, 0, w / 2, h, w / 2, 0, w / 2, h);
    const s = min(w, h);
    c.fillStyle = '#ffffff';
    c.fillRect(w / 2 - s * 0.004, 0, s * 0.008, h);
    for (const [text, x] of [['DATI', w * 0.25], ['NGAYON', w * 0.75]]) { c.save(); c.translate(x, h - s * 0.07); drawWords(c, { text, size: 5, font: 'Archivo', color: '#ffffff', back: true, backColor: '#140a20', backRound: 30 }); c.restore(); }
    flat(c);
    return '';
  }
  if (id === 'idsheet') {
    const [w, h] = (option || '600x600').split('x').map(Number);
    const one = app.full().canvas;
    const sheet = surface(1800, 1200);
    sheet.fillStyle = '#ffffff';
    sheet.fillRect(0, 0, 1800, 1200);
    sheet.imageSmoothingQuality = 'high';
    const k = max(w / one.width, h / one.height);
    const [sw, sh] = [w / k, h / k];
    const [sx, sy] = [(one.width - sw) / 2, (one.height - sh) * 0.22]; // more from the top: that is where a face is
    const [cols, rows] = [floor(1800 / w), floor(1200 / h)];
    const [ox, oy] = [(1800 - cols * w) / 2, (1200 - rows * h) / 2];
    Object.assign(sheet, { strokeStyle: '#b9b9b9', lineWidth: 2 });
    for (let i = 0; i < cols * rows; i++) { const [x, y] = [ox + (i % cols) * w, oy + floor(i / cols) * h]; sheet.drawImage(one, sx, sy, sw, sh, x, y, w, h); sheet.strokeRect(x, y, w, h); }
    flat(sheet);
    return `${cols * rows} piraso. I-print sa 4 × 6 na papel, 100% ang laki, tapos gupitin sa guhit.`;
  }
  if (id === 'grid9') {
    const all = app.full().canvas;
    const side = floor(min(all.width, all.height) / 3);
    const [x0, y0] = [(all.width - side * 3) / 2, (all.height - side * 3) / 2];
    for (let i = 0; i < 9; i++) { // the last one is posted first, so number 1 is the corner at the bottom right
      const c = surface(1080, 1080);
      c.imageSmoothingQuality = 'high';
      c.drawImage(all, x0 + (2 - (i % 3)) * side, y0 + (2 - floor(i / 3)) * side, side, side, 0, 0, 1080, 1080);
      const blob = await new Promise((ok) => { c.canvas.toBlob(ok, 'image/jpeg', 0.94); });
      const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: `profile-${i + 1}.jpg` });
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 20000);
      await new Promise((ok) => { setTimeout(ok, 350); });
    }
    return 'Na-download ang 9 na larawan. I-post ayon sa bilang: 1 muna, 9 ang huli.';
  }

  /* ---------- with the person cut out ---------- */

  const got = await people();
  if (!got) return '';
  const { all, person, w, h, box } = got;
  const s = min(w, h);
  const c = surface(w, h);
  c.imageSmoothingQuality = 'high';
  if (id === 'popout') {
    const g = c.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, '#fdf6ec'); g.addColorStop(1, '#e3d6f5');
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    const top = h * min(0.6, max(0.16, box.t + (box.b - box.t) * 0.26));
    const [x, y, fw, fh] = [w * 0.09, top, w * 0.82, h * 0.93 - top];
    c.save();
    Object.assign(c, { shadowColor: '#2a174080', shadowBlur: s * 0.05, shadowOffsetY: s * 0.02, fillStyle: '#ffffff' });
    c.fillRect(x - s * 0.022, y - s * 0.022, fw + s * 0.044, fh + s * 0.044);
    c.restore();
    c.drawImage(all.canvas, x, y, fw, fh, x, y, fw, fh);
    c.save();
    c.beginPath(); c.rect(x, 0, fw, y + fh); c.clip();
    Object.assign(c, { shadowColor: '#1a0f2a90', shadowBlur: s * 0.02, shadowOffsetX: s * 0.008, shadowOffsetY: s * 0.008 });
    c.drawImage(person.canvas, 0, 0);
    c.restore();
    keep(c);
  }
  if (id === 'silhouette') {
    const g = c.createLinearGradient(0, 0, 0, h);
    for (const [at, colour] of [[0, '#2b1055'], [0.45, '#d6336c'], [0.75, '#ff8a3d'], [1, '#ffd36b']]) g.addColorStop(at, colour);
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    const [x, y] = [w * (box.l + box.r) / 2, h * (box.t + (box.b - box.t) * 0.3)];
    const sun = c.createRadialGradient(x, y, 0, x, y, s * 0.6);
    for (const [at, colour] of [[0, '#fff6cf'], [0.5, '#ffe28a'], [0.52, '#ffb84d90'], [1, '#ffb84d00']]) sun.addColorStop(at, colour);
    c.fillStyle = sun;
    c.fillRect(0, 0, w, h);
    person.globalCompositeOperation = 'source-in';
    person.fillStyle = '#0c0614';
    person.fillRect(0, 0, w, h);
    c.drawImage(person.canvas, 0, 0);
    keep(c);
  }
  if (id === 'clones') {
    c.drawImage(all.canvas, 0, 0);
    const wide = (box.r - box.l) * w;
    const k = 0.86;
    const foot = box.b * h;
    const middle = ((box.l + box.r) / 2) * w;
    for (const side of [-1, 1]) {
      c.save();
      c.translate(middle + side * min(wide * 0.8, w * 0.34), foot);
      c.scale(side < 0 ? -k : k, k);
      c.filter = 'brightness(.84)';
      c.drawImage(person.canvas, -middle, -foot);
      c.restore();
    }
    c.drawImage(person.canvas, 0, 0);
    keep(c);
  }
  if (id === 'outline') {
    c.filter = 'brightness(.38) saturate(1.2)';
    c.drawImage(all.canvas, 0, 0);
    c.filter = 'none';
    const line = surface(w, h); // the shape, wider by a little, in one colour
    const r = s * 0.011;
    for (let i = 0; i < 20; i++) line.drawImage(person.canvas, Math.cos((i / 20) * PI * 2) * r, Math.sin((i / 20) * PI * 2) * r);
    line.globalCompositeOperation = 'source-in';
    line.fillStyle = '#ffffff';
    line.fillRect(0, 0, w, h);
    for (const [colour, blur] of [['#ff2fd0', 0.09], ['#ff2fd0', 0.045], ['#8f5bff', 0.02]]) { c.save(); Object.assign(c, { shadowColor: colour, shadowBlur: s * blur }); c.drawImage(line.canvas, 0, 0); c.restore(); }
    c.drawImage(person.canvas, 0, 0);
    keep(c);
  }
  if (id === 'magazine') {
    await Promise.all(['Playfair Display', 'Montserrat'].map((f) => loadFont(f).catch(() => {})));
    c.drawImage(all.canvas, 0, 0);
    const title = own('BITUIN').toUpperCase().slice(0, 16);
    let size = h * 0.3;
    const font = () => { c.font = `900 ${size}px "Playfair Display", serif`; };
    font();
    size *= min(1, (w * 0.94) / c.measureText(title).width);
    font();
    Object.assign(c, { fillStyle: '#ffffff', textAlign: 'center', textBaseline: 'alphabetic', shadowColor: '#0006', shadowBlur: s * 0.02 });
    c.fillText(title, w / 2, h * 0.035 + size * 0.86);
    c.shadowBlur = 0;
    c.drawImage(person.canvas, 0, 0);
    Object.assign(c, { shadowColor: '#000b', shadowBlur: s * 0.015 });
    const month = new Date().toLocaleDateString('fil-PH', { month: 'long', year: 'numeric' }).toUpperCase();
    const say = (text, x, y, big, align, weight = 800, family = 'Montserrat') => { Object.assign(c, { font: `${weight} ${s * big}px "${family}", sans-serif`, textAlign: align }); c.fillText(text, x, y); };
    say(month, w * 0.95, h * 0.032, 0.022, 'right', 700);
    say('TAMPOK', w * 0.05, h * 0.66, 0.026, 'left');
    ['Ang totoong', 'kuwento niya'].forEach((text, i) => say(text, w * 0.05, h * 0.66 + s * (0.065 + i * 0.062), 0.058, 'left', 700, 'Playfair Display'));
    say('DAGDAG PA', w * 0.95, h * 0.82, 0.026, 'right');
    ['10 paraan para', 'gumanda ang araw'].forEach((text, i) => say(text, w * 0.95, h * 0.82 + s * (0.05 + i * 0.045), 0.04, 'right', 700));
    c.shadowBlur = 0;
    c.fillRect(w * 0.05, h * 0.88, s * 0.15, s * 0.09); // the bar code
    c.fillStyle = '#111111';
    for (let i = 0, x = 0.01; x < 0.138; i++) { const wide = 0.0015 + ((i * 7) % 4) * 0.0014; c.fillRect(w * 0.05 + s * x, h * 0.88 + s * 0.01, s * wide, s * 0.07); x += wide + 0.0022 + ((i * 5) % 3) * 0.0012; }
    keep(c);
  }
  return '';
}
