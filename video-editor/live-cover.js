// The tab "Thumbnail" of the Live editor: a designed cover from the video, a drawing or a picture of one's own. What is made here goes along with the Export.
import { loadArt, thingOf } from './art.js';
import { BARE, bareOf } from './kit-panel.js';
import { drawCover, faceOf, LAYOUTS, shapeOfSize } from './coverart.js';
import { LOOKS } from './cover-pro.js';
import { ACTS, PEOPLE, PLACES } from './scene-words.js';
import { locate, totalOf } from './timeline.js';

const $ = (id) => document.getElementById(id);
const make = (tag, className = '', text = '') => Object.assign(document.createElement(tag), { className, textContent: text });
const key = (text, act, className = '') => { const b = Object.assign(make('button', className, text), { type: 'button' }); b.addEventListener('click', () => act(b)); return b; };
const card = (name, ...inside) => { const s = make('section', 'smart-card'); s.append(make('h3', '', name), ...inside); return s; };
const pick = (name, list, value = '') => { const l = make('label', '', name); const s = make('select'); s.append(...list.map(([v, t]) => new Option(t, v))); s.value = value; l.append(s); return [l, s]; };
const FONTS = [['Anton', 'Anton, makapal'], ['Bangers', 'Bangers, komiks'], ['Archivo', 'Archivo'], ['Lilita One', 'Lilita, masaya'], ['Titan One', 'Titan'], ['Oswald', 'Oswald, balita']];
export { BARE };

// add(file): puts a picture at the beginning of the video.
export function createCover({ editor, work, tell, signal, ask, ready, add }) {
  let blob = null; let turn = 0; let wait = 0; let own = null; let frame = null; let look = null; let idea = null;
  const see = Object.assign(make('img', 'cover-see'), { alt: 'Thumbnail' }); const text = Object.assign(make('input'), { type: 'text', maxLength: 60, placeholder: 'Hal. Ano ang lihim ni Ana?' }); const badge = Object.assign(make('input'), { type: 'text', maxLength: 18, placeholder: 'Hal. KUWENTO' }); const things = Object.assign(make('input'), { type: 'text', maxLength: 120, placeholder: 'kape, cellphone, kotse' });
  const [fromL, from] = pick('Larawan', [['now', 'Kuha kung nasaan ang linya'], ['draw', 'Iginuhit, may lugar at tauhan'], ['own', 'Sarili kong larawan']], 'now'); const [placeL, place] = pick('Lugar', Object.entries(PLACES), 'home'); const [whoL, who] = pick('Tauhan', Object.entries(PEOPLE), 'man'); const [actL, act] = pick('Ginagawa', Object.entries(ACTS).filter(([id]) => ['surprised', 'cheer', 'sad', 'think', 'point'].includes(id)), 'surprised'); const [fontL, font] = pick('Font', FONTS, 'Anton'); const [kindL, kind] = pick('Estilo ng tauhan', [['', 'Karaniwang guhit'], ['komiks', 'Komiks'], ['piksel', '3D piksel'], ['bloke', '3D bloke']], ''); const [layL, lay] = pick('Ayos', [['', 'Kusa, ayon sa kuwento'], ...Object.entries(LAYOUTS)], ''); const [shapeL, shape] = pick('Hugis', [['', 'Gaya ng video'], ['9:16', 'Patayo'], ['16:9', 'Pahiga, YouTube'], ['1:1', 'Parisukat'], ['4:5', 'Feed']], '');
  const cut = Object.assign(make('input'), { type: 'checkbox' }); const cutL = make('label', 'switch'); cutL.append(cut, ' Ihiwalay ang tao sa likuran'); const file = Object.assign(make('input'), { type: 'file', accept: 'image/*', hidden: true });
  const swatches = make('div', 'cover-looks'); swatches.setAttribute('role', 'group'); swatches.setAttribute('aria-label', 'Kulay'); swatches.append(...LOOKS.map((l, i) => { const b = key('', () => { look = i; paintSoon(); }); b.setAttribute('aria-label', `Kulay ${i + 1}`); b.style.background = `linear-gradient(135deg,${l.from},${l.light} 45%,${l.block})`; return b; }));
  const saveB = key('I-download', () => { if (!blob) return; const a = Object.assign(make('a'), { href: URL.createObjectURL(blob), download: 'thumbnail.jpg' }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }, 'primary');
  const first = key('Ilagay sa unang saglit ng video', () => { if (signal() || !blob) return; work('Inilalagay ang thumbnail', async () => { await add(new File([blob], 'Thumbnail.jpg', { type: 'image/jpeg' })); tell('Nasa unahan na ang thumbnail, 0.2 segundo lang. Ito ang makikita sa TikTok at Reels.'); }); });
  const off = key('Huwag gamitin sa Export', () => { blob = null; see.removeAttribute('src'); off.hidden = true; tell('Ang karaniwang thumbnail na ang sasama sa Export.'); }); off.hidden = true;
  // The picture of the video where the line stands, without the words on it.
  async function shot() {
    const ed = editor(); const total = totalOf(ed.clips); const time = Math.min(Math.max(0, ed.player.time), total - 0.05); let made = null;
    await ed.withPictures(async (mediaAt) => { const { index } = locate(ed.clips, time); const data = bareOf(ed, await mediaAt(time), time, ed.clips[index], 1080); const c = Object.assign(make('canvas'), { width: data.width, height: data.height }); c.getContext('2d').putImageData(data, 0, 0); made = c; });
    return new Promise((ok) => { made.toBlob(ok, 'image/jpeg', 0.95); });
  }
  async function paint() {
    const ed = editor(); if (!ed?.clips.length) return; const mine = turn += 1; for (const [i, b] of [...swatches.children].entries()) b.setAttribute('aria-pressed', String(i === look));
    const drawn = from.value === 'draw'; placeL.hidden = whoL.hidden = actL.hidden = layL.hidden = kindL.hidden = !drawn; cutL.hidden = drawn; await loadArt().catch(() => {}); const show = things.value.split(',').map((t) => t.trim()).filter(Boolean).map(thingOf).filter(Boolean).slice(0, 3);
    if (from.value === 'now' && !frame) frame = await shot(); const picture = drawn ? null : from.value === 'own' ? own : frame; if (from.value === 'own' && !own) { file.click(); return; }
    const size = shape.value || shapeOfSize(ed.canvas.width, ed.canvas.height);
    const draw = { show, place: place.value, time: '', weather: 'clear', who: who.value, act: act.value }; const face = drawn && kind.value ? await faceOf(draw, kind.value, ed.captions.flat().slice(0, 40).map((w) => w.word).join(' ')).catch((error) => { console.warn(error); return null; }) : null;
    const made = await drawCover({ text: text.value.trim() || 'Isulat ang pamagat', badge: badge.value.trim(), draw }, size, { face, picture, people: cut.checked, things: drawn ? [] : show, font: font.value, look, layout: lay.value });
    if (mine !== turn) return; blob = text.value.trim() ? made : null; if (see.src) URL.revokeObjectURL(see.src); see.src = URL.createObjectURL(made); off.hidden = !blob;
  }
  const paintSoon = () => { clearTimeout(wait); wait = setTimeout(() => paint().catch((error) => { console.warn(error); tell(`Hindi nagawa ang thumbnail: ${error.message}`); }), 320); };
  for (const el of [text, badge, things]) el.addEventListener('input', paintSoon); for (const el of [place, who, act, kind, lay, font, shape, cut]) el.addEventListener('change', paintSoon); from.addEventListener('change', () => { frame = null; paintSoon(); });
  file.addEventListener('change', () => { [own] = file.files; if (own) paintSoon(); else { from.value = 'now'; paintSoon(); } });
  const choices = make('div', 'ideas'); const showWords = (list) => choices.replaceChildren(...[...new Set(list.filter(Boolean))].slice(0, 5).map((t) => key(t, () => { text.value = t; paintSoon(); })));
  const again = key('Kunin ulit kung nasaan ang linya', () => { frame = null; from.value = 'now'; paintSoon(); });
  const think = key('AI ang mag-isip', async () => { const ed = editor(); if (signal() || !ed) return; const said = ed.captions.map((c) => c.map((w) => w.word).join(' ')).join(' ').slice(0, 5000); if (said.length < 12) { tell('Kailangan ng captions para mabasa ng AI ang video. O isulat mo na lang ang pamagat.'); return; } if (!await ready()) return; work('Iniisip ng AI ang thumbnail', async () => { idea = await ask('post', { kind: 'cover', to: 'tl', about: said, wish: text.value.trim() }, signal().signal); text.value = idea.text; showWords([idea.text, ...(idea.hooks || [])]); badge.value = idea.badge || ''; const d = idea.draw || {}; if (PLACES[d.place]) place.value = d.place; if (PEOPLE[d.who]) who.value = d.who; if ([...act.options].some((o) => o.value === d.act)) act.value = d.act; things.value = (d.show || []).join(', '); await paint(); tell('May naisip na ang AI. Baguhin kung gusto mo.'); }); });
  const row = (...b) => { const d = make('div', 'actions'); d.append(...b); return d; }; const grid = (...b) => { const d = make('div', 'cover-fields'); d.append(...b); return d; }; const field = (name, el) => { const l = make('label', '', name); l.append(el); return l; };
  const left = make('div', 'cover-left'); left.append(see, row(saveB, first, off)); const right = make('div', 'cover-right');
  right.append(card('Salita', field('Pamagat, 2 hanggang 5 salita', text), field('Maliit na tatak', badge), choices, row(think)), card('Larawan', fromL, grid(kindL, layL, placeL, whoL, actL), field('Mga gamit', things), cutL, row(again), file), card('Disenyo', swatches, grid(fontL, shapeL)));
  $('cover').replaceChildren(left, right); $('toCover').addEventListener('click', () => { if (!see.src) { if (!text.value) text.value = (editor()?.texts.find((t) => t.by === 'hook')?.text || editor()?.captions[0]?.map((w) => w.word).join(' ').split(' ').slice(0, 5).join(' ') || '').replace(/[.,]+$/, ''); paintSoon(); } });
  // What the AI thought up for the beginning of the video, as a drawn thumbnail. Returns whether there is one.
  async function use(got) {
    text.value = got.text; badge.value = got.badge || ''; showWords([got.text, ...(got.hooks || [])]); const d = got.draw || {}; from.value = 'draw'; lay.value = ''; look = null;
    if (PLACES[d.place]) place.value = d.place; if (PEOPLE[d.who]) who.value = d.who; act.value = [...act.options].some((o) => o.value === d.act) ? d.act : 'surprised'; things.value = (d.show || []).join(', '); await paint(); return Boolean(blob);
  }
  return { blob: () => blob, use };
}
