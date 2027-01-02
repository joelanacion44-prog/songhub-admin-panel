// The professional tabs of the photo editor: the selection, adjustment layers, fills, layer styles and Liquify, and the layers that stay in sight.
import { onPart, WARPS } from './photo-brush.js';
import { drawLayer, fresh, PLAIN_CLIP, surface } from './photo-draw.js';
import { ACTIONS, adjustOf, ADJUSTS, drawAdjust, FILLS, STYLE_SETS, STYLES, styleUsual, usualOf } from './photo-pro.js';
import { MODES, WAYS } from './photo-select.js';

const WAY_ICONS = { rect: 'M4 6h3M10 6h4M17 6h3v3M20 12v3M20 18h-3M14 18h-4M7 18H4v-3M4 12V9', oval: 'M12 5c5 0 8 3 8 7s-3 7-8 7-8-3-8-7 3-7 8-7z', lasso: 'M7 15c-3-1-4-3-4-5 0-3 4-5 9-5s9 2 9 5-4 5-9 5c-2 0-3 0-5-1M7 15a2 2 0 1 1-2 2M7 17c0 2-1 3-2 3', poly: 'M4 17L8 5l8 4 4-4-2 13-7-4z', thing: 'M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4M12 8a4 4 0 1 0 .01 0', wand: 'M5 20L15 10M16 4l.8 2.200L19 7l-2.200.8L16 10l-.8-2.200L13 7l2.200-.8zM20 12l.5 1.500L22 14l-1.500.5L20 16l-.5-1.500L18 14l1.500-.5z', colour: 'M12 4s6 6 6 10a6 6 0 0 1-12 0c0-4 6-10 6-10z', brush: 'M4 20c3 0 4-1 4-3l8-10a2 2 0 0 1 3 3L9 18M4 20c0-3 1-4 3-4' };
const svg = (path) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg>`;
export const nameOfLayer = (l, more) => (l.label || (l.type === 'adjust' ? adjustOf(l.kind)?.name : l.type === 'fill' ? FILLS.find(([id]) => id === l.kind)?.[1] : more(l)) || 'Layer');
export const tabOf = (l) => ({ adjust: 'tune', fill: 'fill', text: 'text', graphic: 'text', draw: 'draw', cover: 'touch' }[l?.type] || 'sticker');

/* ---------- what can be done with a chosen part ---------- */

export function createParts(app) {
  const sel = () => app.selection;
  // The picture as it stands becomes the picture itself, so that a place on the sheet is a place in the picture.
  function bake() {
    const d = app.doc; const c = d.clip; if (!d.size && !d.grid && c.zoom === 1 && !c.x && !c.y && !c.angle && c.mask === 'none') return; const made = app.full({}, false); const pic = app.addPic(made.canvas, true); app.sketch({ ...fresh(pic), edging: d.edging, layers: d.layers, moment: d.moment, clip: { ...PLAIN_CLIP } });
  }
  const need = () => { if (sel().on) return true; app.say('Pumili muna ng bahagi ng larawan.', true); return false; };
  function erase() { bake(); const old = app.pics.get(app.doc.pic); const from = app.doc.mask && app.pics.get(app.doc.mask); const c = surface(old.w, old.h); c.drawImage((from || old).canvas, 0, 0, old.w, old.h); c.globalCompositeOperation = 'destination-out'; c.drawImage(sel().canvas, 0, 0, old.w, old.h); app.sketch({ mask: app.addPic(c.canvas, true), clip: { ...app.doc.clip, fill: app.doc.mask ? app.doc.clip.fill : 'clear' } }); }
  const own = {
    copy(cut) {
      if (!need()) return; const whole = app.full({}, false); const { width: w, height: h } = whole.canvas; const b = sel().bounds(); whole.globalCompositeOperation = 'destination-in'; whole.drawImage(sel().canvas, 0, 0, w, h);
      const [x, y] = [Math.floor(b.x * w), Math.floor(b.y * h)]; const [pw, ph] = [Math.max(1, Math.min(w - x, Math.ceil(b.w * w))), Math.max(1, Math.min(h - y, Math.ceil(b.h * h)))]; const c = surface(pw, ph); c.drawImage(whole.canvas, -x, -y); if (cut) erase();
      const pic = app.addPic(c.canvas, true); sel().clear(); app.addLayer({ type: 'image', pic, shape: 'none', x: ((x + pw / 2) / w) * 100, y: ((y + ph / 2) / h) * 100, size: (pw / w) * 100 }); app.say(cut ? 'Ginupit sa sariling layer. Hilahin para ilipat.' : 'Nasa sariling layer na. Hilahin para ilipat.'); app.go('layers');
    },
    remove() { if (!need()) return; erase(); sel().clear(); app.put(); },
    veil() { const c = surface(sel().canvas.width, sel().canvas.height); c.drawImage(sel().canvas, 0, 0); const id = app.addPic(c.canvas, true); app.pics.get(id).small = c.canvas; return id; },
    async change(kind, power = 1) {
      if (!need()) return; app.say(kind === 'heal' ? 'Binubura at pinupunan…' : 'Ginagawa…'); await new Promise((r) => { setTimeout(r, 50); }); const before = app.doc; bake(); const old = app.pics.get(app.doc.pic); const c = surface(old.w, old.h); c.drawImage(old.canvas, 0, 0);
      if (!onPart(c, kind, power, sel().canvas)) { app.sketch(before); app.say('Masyadong malaki ang napili. Pumili ng mas maliit na bahagi.', true); return; } app.say(''); if (kind === 'heal') sel().clear(); app.put({ pic: app.addPic(c.canvas, old.clear) });
    },
    layer(l, tab) { const veil = sel().on ? own.veil() : ''; if (veil) sel().clear(); app.addLayer({ ...l, ...(veil && { veil }) }); app.go(tab || tabOf(l)); },
    crop() { const b = sel().bounds(); if (!need() || !b) return; sel().clear(); app.go('crop'); app.setCrop({ rect: b }); app.keepCrop(); app.go('select'); },
    async person() { const id = await app.removePerson(); if (!id) return; const pic = app.pics.get(id); const d = app.doc; const c = app.sheetOf({ ...fresh(d.pic), size: d.size, mask: id, clip: { ...PLAIN_CLIP, zoom: d.clip.zoom, x: d.clip.x, y: d.clip.y, angle: d.clip.angle, fit: d.clip.fit } }); app.pics.delete(id); if (pic) sel().use(c, app.brush?.mode || 'new'); },
    veilOf(l) { let id = l.veil; if (!id) { const [w, h] = app.size(); const k = Math.min(1, 1400 / Math.max(w, h)); const c = surface(Math.max(1, Math.round(w * k)), Math.max(1, Math.round(h * k))); c.fillRect(0, 0, c.canvas.width, c.canvas.height); id = app.addPic(c.canvas, true); app.pics.get(id).small = c.canvas; } return id; },
  };
  return own;
}

/* ---------- the tabs ---------- */

// kit: the small parts that the other panels are made of.
export function proViews(app, kit) {
  const { el, button, title, note, row, slider, colours, check, tiles, select, common } = kit; const parts = app.parts; const doc = () => app.doc; const redo = () => app.choose(app.chosen);
  let pick = { kind: 'select', way: 'rect', mode: 'new', power: 24, size: 8 }; let soft = 6;
  const signs = (list, now, icons, choose) => el('div', { className: 'signs' }, ...list.map(([id, name]) => { const b = button('', () => choose(id), id === now); b.innerHTML = svg(icons[id]); b.append(name); return b; }));
  const jobs = (...list) => el('div', { className: 'tiles plain' }, ...list.map(([name, run]) => button(name, run)));
  const set = (l, key) => (v) => app.setLayer({ values: { ...app.layer().values, [key]: v } }, false);
  const veilRow = (l) => row(button(l.veil ? 'Pinturahan ang mask' : 'Lagyan ng mask', () => app.editVeil(l.id)), l.veil && button('Baligtarin ang mask', () => app.turnVeil(l)), l.veil && button('Alisin ang mask', () => app.setLayer({ veil: '' })));
  function histogram(l) { // how much of the picture is dark, middle and light, below this layer
    const c = el('canvas', { className: 'histogram', width: 256, height: 80 }); const x = c.getContext('2d'); const at = doc().layers.indexOf(l); const { canvas } = app.pixels(160, { layers: doc().layers.slice(0, Math.max(0, at)) }); const { data } = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height); const many = new Float32Array(256); for (let i = 0; i < data.length; i += 4) many[Math.round(0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2])]++;
    const top = [...many].sort((a, b) => b - a)[4] || 1; x.fillStyle = '#d6d6d6'; for (let i = 0; i < 256; i++) { const h = Math.min(80, (many[i] / top) * 76); x.fillRect(i, 80 - h, 1, h); } return c;
  }
  const maskNote = () => app.selection.on && note('Sa napiling bahagi lang ito tatalab.');
  return {
    select() {
      const s = app.selection; if (app.brush?.kind === 'select') pick = app.brush; const use = (patch) => { pick = { ...pick, ...patch }; app.setBrush(pick); }; const { way, mode } = pick; const on = app.brush?.kind === 'select';
      const about = { rect: 'Hilahin sa larawan para pumili.', oval: 'Hilahin sa larawan para pumili.', lasso: 'Iguhit ang paligid ng gusto mo.', poly: 'Pindutin ang bawat kanto. Balikan ang una para isara.', thing: 'Kahunan ang isang bagay. Hahanapin ng app ang gilid nito.', wand: 'Pindutin ang isang kulay. Pipiliin ang magkakadikit.', colour: 'Pindutin ang isang kulay. Pipiliin ito sa buong larawan.', brush: 'Pahiran ang gusto mong piliin.' };
      return [
        signs(WAYS, on ? way : '', WAY_ICONS, (id) => use({ way: id })), note(about[way]), row(...MODES.map(([id, name]) => button(name, () => use({ mode: id }), mode === id)), s.corners > 2 && Object.assign(button('Isara ang lasso', () => s.closePoly(mode)), { className: 'primary' })),
        ['wand', 'colour'].includes(way) && slider('Lawak ng magkakatulad na kulay', pick.power, [0, 100, 24], (v) => { pick = { ...pick, power: v }; if (on) app.brush.power = v; }, () => {}), way === 'brush' && slider('Laki ng brush', pick.size, [1, 40, 8], (v) => { pick = { ...pick, size: v }; if (on) app.brush.size = v; }, () => {}),
        row(button('Piliin ang tao', () => parts.person()), button('Lahat', () => s.all()), s.on && button('Baligtarin', () => s.invert()), s.on && button('Alisin ang pili', () => s.clear())),
        s.on && title('Ayusin ang gilid'), s.on && slider('Lambot o laki ng pagbabago', soft, [1, 30, 6], (v) => { soft = v; }, () => {}), s.on && row(button('Palambutin', () => s.feather(soft)), button('Palakihin', () => s.grow(soft / 3)), button('Paliitin', () => s.grow(-soft / 3))),
        s.on && title('Gawin sa napili'),
        s.on && jobs(['Burahin at punan', () => parts.change('heal')], ['Kopya sa bagong layer', () => parts.copy(false)], ['Gupitin sa bagong layer', () => parts.copy(true)], ['Alisin', () => parts.remove()], ['Palitan ang kulay', () => parts.layer({ type: 'adjust', kind: 'huesat', values: { ...usualOf('huesat'), hue: 60 } })], ['Ayusin ang ilaw', () => parts.layer({ type: 'adjust', kind: 'bright', values: { ...usualOf('bright'), light: 20 } })], ['Punuin ng kulay', () => parts.layer({ type: 'fill', kind: 'solid', color: '#3b8cff', size: 100 })], ['Gradient', () => parts.layer({ type: 'fill', kind: 'linear', color: '#3b8cff', color2: '#ff8fc0', size: 100, angle: 90 })], ['Palabuin', () => parts.change('blur')], ['Mosaic', () => parts.change('mosaic')], ['Patalasin', () => parts.change('sharp')], ['Pakinisin', () => parts.change('smooth')], ['Itim at puti', () => parts.change('gray')], ['I-crop dito', () => parts.crop()]),
        !s.on && note('Kapag may napili, sa loob lang nito tatalab ang brush, kulay at epekto.'),
      ];
    },
    tune() {
      const l = app.layer(); const out = [maskNote()];
      if (l?.type === 'adjust') {
        const a = adjustOf(l.kind); out.push(title(a.name), a.histogram && histogram(l), ...(a.colours || []).map(([key, name]) => colours(name, l.values[key], (c, done) => app.setLayer({ values: { ...app.layer().values, [key]: c } }, done))), ...(a.set || []).map(([key, name, least, most, usual]) => slider(name, l.values[key] ?? usual, [least, most, usual], set(l, key))), ...common(l), veilRow(l), title('Magdagdag pa ng adjustment'));
      } else out.push(note('Nasa sariling layer ang bawat isa. Hindi nagagalaw ang larawan, at mababago mo pa kahit kailan.'));
      out.push(tiles(ADJUSTS.map((a) => [a.id, a.name]), l?.type === 'adjust' ? l.kind : '', (id) => app.thumb({ layers: [{ id: 'thumb', type: 'adjust', kind: id, values: { ...usualOf(id), ...SHOWN[id] }, x: 50, y: 50 }] }), (id) => parts.layer({ type: 'adjust', kind: id, values: { ...usualOf(id), ...SHOWN[id] } })));
      out.push(title('Actions: ilang hakbang sa isang pindot'), tiles(ACTIONS.map(([name]) => [name, name]), '', (name) => app.thumb({ layers: ACTIONS.find(([n]) => n === name)[1].map((x, i) => ({ ...x, id: `thumb${i}` })) }), (name) => { const more = ACTIONS.find(([n]) => n === name)[1].map((x) => ({ ...x, id: app.newId(), values: { ...x.values } })); app.put({ layers: [...doc().layers, ...more] }); app.say(`Inilagay ang ${name}. Nasa Layers ang bawat hakbang.`); }));
      return out;
    },
    fill() {
      const l = app.layer(); const out = [maskNote()]; const live = (key) => (v) => app.setLayer({ [key]: v }, false); const colour = (name, key) => colours(name, l[key], (c, done) => app.setLayer({ [key]: c }, done));
      if (l?.type === 'fill') {
        const grad = ['linear', 'radial', 'cone'].includes(l.kind); out.push(title(nameOfLayer(l)), l.kind !== 'noise' && colour('Kulay', 'color'), !['solid', 'noise'].includes(l.kind) && colour('Pangalawang kulay', 'color2'), grad && (l.color3 ? colour('Kulay sa gitna', 'color3') : row(button('Dagdagan ng kulay sa gitna', () => app.setLayer({ color3: '#ffffff' })))), !['solid', 'noise'].includes(l.kind) && check('Kita ang nasa likod', l.clear, (clear) => app.setLayer({ clear })));
        if (!['solid', 'noise'].includes(l.kind)) out.push(slider('Anggulo', l.angle || 0, [0, 360, 0], live('angle')), grad && slider('Laki', l.size || 100, [10, 200, 100], live('size')), !grad && slider('Laki ng hugis', l.cell || 6, [1, 30, 6], live('cell')), slider('Gitna, pahiga', l.x, [0, 100, 50], live('x')), slider('Gitna, patayo', l.y, [0, 100, 50], live('y')));
        out.push(...common(l), veilRow(l), title('Magdagdag pa'));
      } else out.push(note('Kulay, gradient o pattern sa sariling layer. Palitan ang Halo sa larawan para humalo ito.'));
      out.push(tiles(FILLS, l?.type === 'fill' ? l.kind : '', (kind) => { const c = surface(120, 120); c.fillStyle = '#4a4a4a'; c.fillRect(0, 0, 120, 120); drawLayer(c, { id: `fill-${kind}`, type: 'fill', kind, color: '#3b8cff', color2: '#ffb3d6', size: 90, cell: 12, angle: kind === 'linear' ? 90 : 0, x: 50, y: 50 }, doc(), () => null); return c.canvas; }, (kind) => parts.layer({ type: 'fill', kind, color: '#3b8cff', color2: '#ffb3d6', size: 100, cell: 6, angle: kind === 'linear' ? 90 : 0, ...(kind === 'noise' && { blend: 'overlay', opacity: 45 }) })));
      return out;
    },
    style() {
      const l = app.layer(); const can = doc().layers.filter((x) => !['adjust', 'fill', 'cover'].includes(x.type));
      if (!l || !can.includes(l)) return [note(can.length ? 'Piliin ang layer na lalagyan ng istilo.' : 'Ang istilo ay para sa text, hugis, sticker at ginupit na larawan. Magdagdag muna ng isa.'), can.length > 0 && el('div', { className: 'tiles plain' }, ...can.toReversed().map((x) => button(nameOfLayer(x, app.nameOf), () => app.choose(x.id)))), row(button('Magdagdag ng text', () => app.go('text')), button('Ilagay ang tao sa sariling layer', async () => { await parts.person(); if (app.selection.on) { parts.copy(false); app.go('style'); } }))];
      const styles = l.styles || {}; const put = (id, patch, done = true) => app.setLayer({ styles: { ...(app.layer().styles || {}), [id]: { ...styleUsual(id), ...(app.layer().styles || {})[id], ...patch } } }, done); const drop = (id) => { const next = { ...styles }; delete next[id]; app.setLayer({ styles: next }); };
      const sample = (name) => { const c = surface(150, 110); c.fillStyle = '#55606e'; c.fillRect(0, 0, 150, 110); drawLayer(c, { id: `style-${name}`, type: 'text', text: 'Aa', font: 'Archivo', size: 62, color: '#f2f2f2', x: 50, y: 50, styles: STYLE_SETS.find(([n]) => n === name)[1] }, doc(), () => null); return c.canvas; };
      return [
        title(nameOfLayer(l, app.nameOf)), tiles(STYLE_SETS.map(([name]) => [name, name]), '', sample, (name) => app.setLayer({ styles: structuredClone(STYLE_SETS.find(([n]) => n === name)[1]) })), Object.keys(styles).length > 0 && row(button('Alisin ang lahat ng istilo', () => app.setLayer({ styles: {} })), button('Gamitin din sa ibang layer', () => { app.put({ layers: doc().layers.map((x) => (can.includes(x) ? { ...x, styles: structuredClone(styles) } : x)) }); app.say('Pare-pareho na ang istilo ng mga layer.'); })),
        ...STYLES.flatMap((s) => { const now = styles[s.id]; const head = check(s.name, now, (on) => (on ? put(s.id, {}) : drop(s.id))); head.classList.add('style-head'); if (!now) return [head]; return [el('div', { className: 'style-box' }, head, colours('Kulay', now.color, (color, done) => put(s.id, { color }, done)), s.second && colours('Pangalawang kulay', now.color2, (color2, done) => put(s.id, { color2 }, done)), ...s.set.map(([key, name, least, most, usual]) => slider(name, now[key], [least, most, usual], (v) => put(s.id, { [key]: v }, false))))]; }), veilRow(l),
      ];
    },
    warp() {
      const b = app.brush; const now = WARPS.find(([id]) => id === b?.kind); const icons = { push: 'M4 12h11M11 7l5 5-5 5M20 5v14', pinch: 'M4 4l6 6M10 5v5H5M20 20l-6-6M14 19v-5h5M20 4l-6 6M4 20l6-6', bloat: 'M14 10l6-6M15 4h5v5M10 14l-6 6M4 15v5h5M12 12h.01', twirl: 'M12 12a2 2 0 1 1 2 2c-3 0-5-2-5-5s3-5 6-5 6 3 6 7-4 9-9 9-9-4-9-8' };
      return [signs(WARPS.map(([id, name]) => [id, name]), b?.kind, icons, (id) => app.setBrush(id === b?.kind ? null : { kind: id, size: b?.size || 14, power: b?.power || 55 })), note(now ? now[2] : 'Ginagalaw nito ang mismong larawan. Kaunti lang at maliliit na hagod para natural.'), now && slider('Laki ng brush', b.size, [2, 60, 14], (v) => { app.brush.size = v; }, () => {}), now && slider('Lakas', b.power, [5, 100, 55], (v) => { app.brush.power = v; }, () => {})];
    },
    // Painting on the mask of a layer.
    veil(l) { const b = app.brush; return [title(`Mask: ${nameOfLayer(l, app.nameOf)}`), note('Pahiran kung saan itatago o ipapakita ang layer. Hindi nabubura ang laman nito.'), row(...[['hide', 'Itago'], ['show', 'Ipakita']].map(([id, name]) => button(name, () => app.setBrush({ ...b, way: id }), b.way === id))), slider('Laki ng brush', b.size, [1, 60, 12], (v) => { app.brush.size = v; }, () => {}), row(Object.assign(button('Tapos na', () => { const id = b.layer; app.setBrush(null); app.choose(id); }), { className: 'primary' }), button('Baligtarin ang mask', () => app.turnVeil(l)), button('Alisin ang mask', () => { app.setBrush(null); app.choose(l.id); app.setLayer({ veil: '' }); }))]; },
    select2: select,
  };
}
// A new adjustment does something at once, so that it is seen that it is there.
const SHOWN = { bright: { light: 12, contrast: 22 }, levels: { black: 18, white: 238 }, exposure: { stops: 45 }, vibrance: { vibrance: 55 }, huesat: { hue: 35 }, balance: { dr: -30, db: 30, hr: 28, hb: -28 }, filter: { density: 45 }, mixer: { rr: 60, rg: 40, bb: 120 } };

/* ---------- the layers that stay in sight: a dock on a computer, a strip beside the picture on a phone ---------- */

export function createStack(home, app, blends) {
  const make = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids.filter(Boolean)); return n; }; const press = (name, path, run, off) => { const b = make('button', { type: 'button', innerHTML: svg(path), title: name, disabled: Boolean(off) }); b.setAttribute('aria-label', name); b.addEventListener('click', run); return b; };
  const small = new Map(); let drawn = ''; const HALF = 'M12 4a8 8 0 1 0 0 16zM12 4a8 8 0 0 1 0 16';
  function picture(l) {
    const key = l ? JSON.stringify(l) : JSON.stringify([app.doc.pic, app.doc.mask, app.doc.clip, app.doc.size, app.doc.grid]); const id = l?.id || 'base'; const got = small.get(id); if (got?.key === key) return got.c; const [w, h] = app.size(); const k = 72 / Math.max(w, h); const c = surface(Math.max(1, Math.round(w * k)), Math.max(1, Math.round(h * k)));
    try { if (l) drawLayer(c, { ...l, opacity: 100, blend: '', hidden: false }, app.doc, app.find); else c.drawImage(app.thumb({}), 0, 0, c.canvas.width, c.canvas.height); } catch (error) { console.warn('layer', error); } small.set(id, { key, c: c.canvas }); return c.canvas;
  }
  let timer = 0;
  function draw() {
    const d = app.doc; if (!d) return; const l = app.layer(); const key = JSON.stringify([d.layers, app.chosen, d.pic, d.mask, d.clip, d.size, document.documentElement.lang]); if (key === drawn) return; drawn = key;
    const rows = d.layers.toReversed().map((x) => { const sign = x.type === 'adjust' ? make('span', { className: 'half', innerHTML: svg(HALF) }) : picture(x); const name = nameOfLayer(x, app.nameOf); const b = make('button', { type: 'button', className: 'face', title: name }, sign, make('span', { textContent: name })); b.setAttribute('aria-label', name); b.setAttribute('aria-pressed', String(x.id === app.chosen)); b.addEventListener('click', () => { if (app.chosen === x.id) { app.go(tabOf(x)); app.choose(x.id); } else app.choose(x.id); }); b.addEventListener('dblclick', () => { app.choose(x.id); app.go(tabOf(x)); app.choose(x.id); }); return make('li', { className: `${x.id === app.chosen ? 'on' : ''}${x.hidden ? ' off' : ''}` }, press(x.hidden ? 'Ipakita' : 'Itago', x.hidden ? 'M4 4l16 16M9 6c6-2 11 3 12 6-1 1-2 3-3 4M6 8c-2 1-3 3-3 4 2 4 6 7 11 5' : 'M3 12c2-4 5-6 9-6s7 2 9 6c-2 4-5 6-9 6s-7-2-9-6zM12 9.500a2.500 2.500 0 1 0 .01 0', () => app.put({ layers: app.doc.layers.map((o) => (o.id === x.id ? { ...o, hidden: !o.hidden } : o)) })), b, x.veil && make('i', { className: 'has-veil', title: 'May mask' }), x.styles && Object.keys(x.styles).length > 0 && make('em', { textContent: 'fx' })); });
    const base = make('li', { className: 'base' }, make('span'), make('button', { type: 'button', className: 'face', title: 'Larawan' }, picture(null), make('span', { textContent: 'Larawan' }))); base.querySelector('button').addEventListener('click', () => app.choose(''));
    const at = l ? d.layers.indexOf(l) : -1; const move = (by) => { const next = [...d.layers]; next.splice(at, 1); next.splice(at + by, 0, l); app.put({ layers: next }); };
    const top = make('div', { className: 'stack-top' }); if (l) { const s = make('select'); s.setAttribute('aria-label', 'Halo sa larawan'); s.append(...blends.map(([id, name]) => new Option(name, id, false, id === (l.blend || '')))); s.addEventListener('change', () => app.setLayer({ blend: s.value })); const o = make('input', { type: 'range', min: 0, max: 100, value: l.opacity ?? 100 }); o.setAttribute('aria-label', 'Linaw'); const n = make('output', { textContent: `${Math.round(l.opacity ?? 100)}%` }); o.addEventListener('input', () => { n.textContent = `${o.value}%`; app.setLayer({ opacity: Number(o.value) }, false); }); o.addEventListener('change', () => app.setLayer({ opacity: Number(o.value) })); if (l.type !== 'cover') top.append(s, o, n); }
    const foot = make('div', { className: 'stack-foot' }, press('Bagong adjustment', HALF, () => { app.choose(''); app.go('tune'); }), press('Bagong fill', 'M5 5h14v14H5zM5 19L19 5', () => { app.choose(''); app.go('fill'); }), press('Mask', 'M4 6h16v12H4zM12 9a3 3 0 1 0 .01 0', () => app.editVeil(l.id), !l), press('Istilo ng layer', 'M6 19c4 0 3-14 8-14M7 11h7M14 13l5 6M19 13l-5 6', () => { const { id } = l; app.go('style'); app.choose(id); }, !l || ['adjust', 'fill', 'cover'].includes(l?.type)), press('Iharap', 'M12 19V6M6 11l6-6 6 6', () => move(1), !l || at === d.layers.length - 1), press('Ilikod', 'M12 5v13M6 13l6 6 6-6', () => move(-1), !l || at === 0), press('Kopyahin', 'M9 9h11v11H9zM5 15H4V4h11v1', () => app.addLayer({ ...l, id: app.newId(), ...(!['adjust', 'fill', 'draw'].includes(l.type) && { x: Math.min(95, l.x + 4), y: Math.min(95, l.y + 4) }) }), !l), press('Alisin', 'M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13', () => app.removeLayer(l.id), !l));
    const keep = home.querySelector('ul')?.scrollTop || 0; home.replaceChildren(make('h2', { textContent: 'Layers' }), top, make('ul', {}, ...rows, base), foot); home.querySelector('ul').scrollTop = keep; home.classList.toggle('only', !d.layers.length); for (const id of small.keys()) if (id !== 'base' && !d.layers.some((x) => x.id === id)) small.delete(id);
  }
  return { show() { clearTimeout(timer); if (home.contains(document.activeElement) && document.activeElement.type === 'range') return; timer = setTimeout(draw, 60); } };
}
export { drawAdjust };
