// The tab "Eksena" of the Live editor: drawn and 3D scenes on top of the video while the voice goes on. One that the owner describes, many at once
// where the captions name something that can be drawn, and somebody in a corner who seems to tell the video. All of it is made on this device.
import { loadArt } from './art.js';
import { beastIn } from './bloke-beasts.js';
import { propFor } from './bloke-world.js';
import { amountIn } from './komiks.js';
import { ACTS, PEOPLE, PLACES, TIMES } from './scene-words.js';
import { placeIn } from './stage.js';
import { drawToon, filmOf, makeToon, planScene, readyScene, SIZES } from './toon.js';
import { totalOf } from './timeline.js';

const $ = (id) => document.getElementById(id);
const make = (tag, className = '', text = '') => Object.assign(document.createElement(tag), { className, textContent: text });
const button = (text, className, click) => { const b = Object.assign(make('button', className, text), { type: 'button' }); b.addEventListener('click', click); return b; };
export const WAYS = { full: 'Buong screen', top: 'Kalahati sa itaas, ikaw sa ibaba', bottom: 'Kalahati sa ibaba, ikaw sa itaas', circle: 'Bilog sa sulok', clip: 'Bagong clip sa timeline' };
const LONGEST = 120; // seconds of somebody in the corner
const slim = (n) => Math.round(n * 100) / 100;

/* ---------- which parts of the video get a scene ---------- */

// The captions as spoken sentences: { text, start, end }. A long one is cut at a comma or a breath.
export function sentencesOf(captions) {
  const out = [];
  let now = null;
  for (const w of captions.flat()) {
    if (now && (w.start - now.end > 0.7 || w.end - now.start > 6.5)) { out.push(now); now = null; }
    if (now) { now.text += ` ${w.word}`; now.end = w.end; } else now = { text: w.word, start: w.start, end: w.end };
    if (/[.!?…]["”']?$/.test(w.word) || (/[,;:]$/.test(w.word) && now.end - now.start > 3)) { out.push(now); now = null; }
  }
  if (now) out.push(now);
  return out.reduce((list, s) => { const last = list.at(-1); if (last && (s.end - s.start < 0.85 || last.end - last.start < 0.85) && s.start - last.end < 0.7 && s.end - last.start < 7) { last.text += ` ${s.text}`; last.end = s.end; } else list.push({ ...s }); return list; }, []);
}
// How much there is to see in a sentence.
export function worthOf(text) {
  const t = text.toLowerCase();
  let n = 0;
  if (beastIn(text)) n += 3;
  if (propFor(text)) n += 2.5;
  if (amountIn(text)) n += 2;
  if (placeIn(t)) n += 1.5;
  if (/\b(umiyak|tumawa|nagalit|nagulat|biglang?|takot|masaya|malungkot|nanalo|natalo|tumakbo|sumigaw|cried|laughed|suddenly|angry|won|lost|ran|shouted)\b/.test(t)) n += 1.5;
  if (/\b(subscribe|follow|like|share|comment|link|bio)\b/.test(t)) n -= 4; // there the owner looks into the camera
  return n;
}
// share: how much of the video, 0 to 1. busy: [{ start, end }] that have a scene already. With 1 everything gets one.
export function partsFor(captions, total, share, busy = []) {
  const free = sentencesOf(captions).filter((s) => s.end - s.start > 0.7 && !busy.some((b) => s.start < b.end - 0.05 && s.end > b.start + 0.05));
  const all = free.map((s, i) => ({ ...s, end: Math.min(total, s.end), worth: worthOf(s.text), i }));
  let picked = all;
  if (share < 1) {
    let left = total * share;
    picked = [];
    for (const s of [...all].filter((p) => p.start > 1.2 && p.worth > 0).sort((a, b) => b.worth - a.worth || a.start - b.start)) {
      const long = s.end - s.start;
      if (left < long * 0.6 || (share < 0.6 && picked.some((p) => Math.abs(p.i - s.i) === 1))) continue; // the owner is seen between two scenes
      picked.push(s); left -= long;
    }
  }
  picked.sort((a, b) => a.start - b.start);
  if (share === 1 && picked.length && total - picked.at(-1).end < 4 && !busy.some((b) => b.end > picked.at(-1).end)) picked.at(-1).end = total;
  return picked.map((s, i) => ({ text: s.text, start: slim(share === 1 && !i ? Math.min(s.start, busy.some((b) => b.start < s.start) ? s.start : 0) : s.start), end: slim(picked[i + 1] && picked[i + 1].start - s.end < 0.8 ? picked[i + 1].start : Math.min(total, s.end + 0.15)) }));
}
// The scenes of one story: the same person everywhere, and the place of the line before when a line names none.
export function plansFor(lines, style, who = '') {
  const story = lines.map((l) => l.text).join(' ');
  let at = '';
  return lines.map((l, i) => {
    at = l.set?.place || placeIn(l.text) || at;
    return planScene({ say: l.text, picture: '', draw: { show: [], place: at, time: l.set?.time || '', weather: '', who: l.set?.who || who, act: l.set?.act || '', own: Boolean(l.set?.act) } }, i, lines.length + 1, story, '', style);
  });
}

/* ---------- the tab ---------- */

// editor(); clock(s); work(text, job): one job at a time; tell(text); snapshot(): the way back; signal(): the job that runs; put(src, time): as a clip; changed().
export function createScenes({ editor, clock, work, tell, snapshot, signal, put, changed }) {
  const options = (id, list) => $(id).append(...Object.entries(list).map(([value, name]) => new Option(name, value)));
  options('scenePlace', PLACES); options('sceneTime', TIMES); options('sceneAct', ACTS);
  options('sceneWho', Object.fromEntries(Object.entries(PEOPLE).filter(([id]) => id !== 'nobody')));
  options('hostWho', Object.fromEntries(Object.entries(PEOPLE).filter(([id]) => id !== 'nobody')));
  options('hostPlace', Object.fromEntries(['office', 'home', 'street', 'farm', 'beach', 'school', 'space', 'plain'].map((id) => [id, PLACES[id]])));
  options('sceneWay', WAYS); options('autoWay', Object.fromEntries(Object.entries(WAYS).filter(([id]) => id !== 'clip')));
  try { $('sceneStyle').value = localStorage.getItem('live-scene-style') ?? 'piksel'; } catch { /* the first one */ }
  let back = null;
  const keepWay = (undo) => { back = undo; $('scenesBack').hidden = false; };
  $('scenesBack').addEventListener('click', () => { if (signal()) return; back?.(); back = null; $('scenesBack').hidden = true; tell('Naibalik ang dati.'); changed(); showMade(); });

  const shapeFor = (way) => { if (way !== 'full' && way !== 'clip') return way === 'circle' ? 'maliit' : '1:1'; const { width, height } = editor().canvas; return width > height * 1.2 ? '16:9' : height > width * 1.2 ? '9:16' : '1:1'; };
  const LAID = {
    full: { x: 50, y: 50, size: 100, tall: 100 }, top: { x: 50, y: 25, size: 100, tall: 50, main: [0, 50, 100, 50] }, bottom: { x: 50, y: 75, size: 100, tall: 50, main: [0, 0, 100, 50] },
    circle: { x: 80, y: 18, size: 34, shape: 'circle', border: true, enter: 'pop' },
  };
  async function film(plan, way, seconds, name, onPart = () => {}) {
    const stopped = () => Boolean(signal()?.signal.aborted);
    const blob = await makeToon(plan, shapeFor(way), seconds, (_, part) => onPart(part), stopped, true);
    if (!blob) throw Object.assign(new Error('Itinigil.'), { name: 'AbortError' });
    return editor().openFile(new File([blob], `${name}.mp4`, { type: 'video/mp4' }));
  }
  const layer = (src, line, way, style) => ({ id: editor().newId(), src, kind: 'video', start: line.start, end: line.end, in: 0, angle: 0, opacity: 1, shape: 'none', border: false, enter: 'none', volume: 0, cut: 'none', ...LAID[way], scene: { text: line.text, set: line.set || null, way, style } });
  const small = (e) => [...e].slice(0, 34).join('');

  /* ---------- one scene, seen while it is described ---------- */
  let plan = null; let planned = ''; let since = 0; let last = 0; let gap = 30;
  const wanted = () => ({ text: $('sceneSay').value.trim(), set: { place: $('scenePlace').value, time: $('sceneTime').value, who: $('sceneWho').value, act: $('sceneAct').value } });
  const secondsOf = (text) => Number($('sceneLong').value) || Math.min(8, Math.max(2.5, slim(text.split(/\s+/).length / 2.5 + 0.6)));
  const seen = () => !$('scenes').hidden && !$('scenes').classList.contains('away') && $('scenePicture').getClientRects().length > 0 && !document.hidden;
  const stillness = matchMedia('(prefers-reduced-motion:reduce)');
  async function fresh() {
    const { text, set } = wanted();
    const key = JSON.stringify([text, set, $('sceneStyle').value]);
    if (key === planned) return;
    planned = key;
    await loadArt();
    const [next] = plansFor([{ text: text || 'Kumusta! Isulat kung ano ang nangyayari dito.', set }], $('sceneStyle').value);
    await readyScene(next);
    if (key === planned) { plan = next; since = performance.now(); last = 0; }
  }
  function loop(now) {
    requestAnimationFrame(loop);
    if (!plan || !seen() || signal() || now - last < gap || (stillness.matches && last)) return;
    last = now;
    const c = $('scenePicture');
    const long = secondsOf(plan.say);
    const began = performance.now();
    drawToon(c.getContext('2d'), c.width, c.height, stillness.matches ? 0.8 : ((now - since) / 1000) % long, long, plan);
    gap = Math.min(200, Math.max(30, (performance.now() - began) * 2.5)); // a slow device keeps time for the rest of the page
  }
  requestAnimationFrame(loop);
  let typing = 0;
  const later = () => { clearTimeout(typing); typing = setTimeout(() => fresh().catch((e) => console.warn(e)), 350); };
  for (const id of ['sceneSay', 'scenePlace', 'sceneTime', 'sceneWho', 'sceneAct']) $(id).addEventListener('input', later);
  $('sceneStyle').addEventListener('change', () => { try { localStorage.setItem('live-scene-style', $('sceneStyle').value); } catch { /* until the page is closed */ } later(); $('autoList').querySelectorAll('canvas').forEach((c) => c.remove()); });
  const spoken = () => { const { time } = editor().player; return sentencesOf(editor().captions).find((s) => time >= s.start - 0.3 && time < s.end + 0.3); };
  $('sceneHear').addEventListener('click', () => {
    const line = spoken();
    if (!line) { tell(editor().captions.length ? 'Walang nagsasalita sa linya. Ilipat muna ito.' : 'Wala pang captions. Gumawa muna sa tab na Text.'); return; }
    $('sceneSay').value = line.text; later();
  });
  $('toScenes').addEventListener('click', () => {
    const { width, height } = editor().canvas;
    const shape = SIZES[width > height * 1.2 ? '16:9' : height > width * 1.2 ? '9:16' : '1:1'];
    Object.assign($('scenePicture'), { width: Math.round(shape[0] * 0.375), height: Math.round(shape[1] * 0.375) });
    if (!$('sceneSay').value.trim()) $('sceneSay').value = spoken()?.text || '';
    planned = ''; later(); showMade();
  });
  $('sceneForm').addEventListener('submit', (e) => {
    e.preventDefault();
    if (signal()) return;
    const { text, set } = wanted();
    if (!text) { tell('Isulat muna kung ano ang nangyayari.'); $('sceneSay').focus(); return; }
    const way = $('sceneWay').value; const style = $('sceneStyle').value;
    work('Ginagawa ang eksena', async () => {
      const ed = editor();
      const undo = snapshot();
      const line = spoken();
      const own = line && line.text === text && !$('sceneLong').value;
      const total = totalOf(ed.clips);
      const start = own ? line.start : Math.min(ed.player.time, Math.max(0, total - 1));
      const long = own ? line.end - line.start : way === 'clip' ? secondsOf(text) : Math.min(secondsOf(text), total - start);
      const [made] = plansFor([{ text, set }], style);
      const { src } = await film(made, way, long, small(text), (part) => tell(`Ginagawa ang eksena: ${Math.round(part * 100)}%`));
      if (way === 'clip') put(src, start); else { ed.put({ overlays: [...ed.overlays, layer(src, { text, set, start, end: start + long }, way, style)] }); ed.player.seek(Math.min(total - 0.05, start + 0.4)); }
      keepWay(undo); changed(); showMade();
      tell('Nailagay ang eksena. I-play para makita.');
    });
  });

  /* ---------- many scenes at once ---------- */
  let parts = [];
  const count = () => { const n = parts.filter((p) => p.on).length; $('autoGo').hidden = !parts.length; $('autoGo').disabled = !n; $('autoGo').textContent = n ? `Gawin ang ${n} eksena` : 'Pumili ng kahit isa'; };
  async function listParts() {
    const style = $('sceneStyle').value;
    const plans = plansFor(parts, style);
    $('autoList').replaceChildren(...parts.map((p) => {
      const li = make('li');
      const box = Object.assign(make('input'), { type: 'checkbox', checked: p.on });
      const label = make('label'); const body = make('span');
      body.append(make('strong', '', p.text), make('small', '', `${clock(p.start)}, ${(p.end - p.start).toFixed(1)} segundo`));
      box.addEventListener('change', () => { p.on = box.checked; count(); });
      const c = Object.assign(make('canvas'), { width: 90, height: 120 }); c.setAttribute('aria-hidden', 'true');
      label.append(box, c, body);
      li.append(label, button('Tingnan', '', () => { if (!signal()) { editor().player.pause(); editor().player.seek(p.start + 0.05); } }));
      return li;
    }));
    count();
    const boxes = [...$('autoList').querySelectorAll('canvas')];
    const big = Object.assign(document.createElement('canvas'), { width: 270, height: 360 });
    for (const [i, one] of plans.entries()) { // small pictures, one after the other
      if (!boxes[i]?.isConnected || signal()) return;
      await readyScene(one);
      drawToon(big.getContext('2d'), 270, 360, 0.7, parts[i].end - parts[i].start, one);
      boxes[i].getContext('2d').drawImage(big, 0, 0, 90, 120);
      await new Promise((ok) => { setTimeout(ok); });
    }
  }
  $('autoFind').addEventListener('click', async () => {
    if (signal()) return;
    const ed = editor();
    if (!ed.captions.length) { tell('Wala pang captions, kaya hindi alam kung ano ang sinasabi. Gumawa muna sa tab na Text.'); return; }
    await loadArt();
    parts = partsFor(ed.captions, totalOf(ed.clips), Number($('autoMany').value), ed.overlays.filter((o) => o.tall)).map((p) => ({ ...p, on: true }));
    tell(parts.length ? `May ${parts.length} bahaging puwedeng gawing eksena. Alisin ang ayaw mo.` : 'Walang nakitang bahagi. Piliin ang "Buong video", o gumawa ng eksena sa itaas.');
    listParts().catch((e) => console.warn(e));
  });
  async function filmAll(lines, style, wayOf) { // returns the layers; what is ready stays when it is stopped halfway
    const plans = plansFor(lines, style);
    const made = [];
    const began = Date.now();
    for (const [i, line] of lines.entries()) {
      const about = () => { const done = made.length; return done ? `, mga ${clock(((Date.now() - began) / done) * (lines.length - done) / 1000)} pa` : ''; };
      try {
        const { src } = await film(plans[i], wayOf(line), line.end - line.start, small(line.text), (part) => tell(`Eksena ${i + 1} sa ${lines.length}: ${Math.round(part * 100)}%${about()}`));
        made.push(layer(src, line, wayOf(line), style));
      } catch (error) { if (error.name === 'AbortError') break; throw error; }
    }
    return made;
  }
  $('autoGo').addEventListener('click', () => {
    if (signal()) return;
    const lines = parts.filter((p) => p.on); const way = $('autoWay').value; const style = $('sceneStyle').value;
    work('Ginagawa ang mga eksena', async () => {
      const undo = snapshot();
      const made = await filmAll(lines, style, () => way);
      if (!made.length) { tell('Itinigil. Walang binago.'); return; }
      const ed = editor();
      ed.put({ overlays: [...made, ...ed.overlays] }); // stickers and small pictures stay on top
      keepWay(undo); changed(); showMade();
      parts = []; $('autoList').replaceChildren(); count();
      ed.player.seek(made[0].start + 0.3);
      tell(made.length === lines.length ? `Nailagay ang ${made.length} eksena. Tuloy ang boses sa ilalim.` : `Itinigil. ${made.length} sa ${lines.length} eksena ang nailagay.`);
    });
  });

  /* ---------- somebody in the corner ---------- */
  $('hostForm').addEventListener('submit', (e) => {
    e.preventDefault();
    if (signal()) return;
    const ed = editor();
    const words = ed.captions.flat();
    if (!words.length) { tell('Kailangan ng captions para malaman kung kailan nagsasalita. Gumawa muna sa tab na Text.'); return; }
    work('Ginagawa ang tagapagsalita', async () => {
      const undo = snapshot();
      const total = Math.min(LONGEST, totalOf(ed.clips));
      const style = $('sceneStyle').value === 'bloke' ? 'bloke' : 'piksel';
      const one = planScene({ say: '', picture: '', draw: { show: [], place: $('hostPlace').value, time: 'day', weather: 'clear', who: $('hostWho').value, act: 'talk', own: true } }, 0, 2, `${$('hostWho').value}`, '', style);
      const spokenAt = words.map((w) => [w.start - 0.05, w.end + 0.1]);
      one.host = { talks: (t) => spokenAt.some(([a, b]) => t >= a && t < b) };
      await readyScene(one);
      const stopped = () => Boolean(signal()?.signal.aborted);
      const blob = await filmOf((ctx, w, h, t) => drawToon(ctx, w, h, t, total, one), 'maliit', total, (_, part) => tell(`Ginagawa ang tagapagsalita: ${Math.round(part * 100)}%`), stopped);
      if (!blob) { tell('Itinigil. Walang binago.'); return; }
      const { src } = await ed.openFile(new File([blob], 'Tagapagsalita.mp4', { type: 'video/mp4' }));
      const [x, y] = $('hostSpot').value.split(',').map(Number);
      ed.put({ overlays: [...ed.overlays.filter((o) => !o.host), { ...layer(src, { text: 'Tagapagsalita', start: 0, end: total }, 'circle', style), x, y, size: Number($('hostSize').value), scene: undefined, host: true }] });
      keepWay(undo); changed();
      tell(totalOf(ed.clips) > LONGEST ? `Nailagay ang tagapagsalita sa unang ${LONGEST} segundo.` : 'Nailagay ang tagapagsalita. I-play para makita.');
    });
  });

  /* ---------- the scenes that are there ---------- */
  function showMade() {
    const list = (editor()?.overlays || []).filter((o) => o.scene);
    $('madeScenes').hidden = !list.length;
    $('madeTitle').textContent = `${list.length} eksena sa video`;
    $('madeList').replaceChildren(...list.sort((a, b) => a.start - b.start).map((o) => {
      const li = make('li');
      li.append(button(`${clock(o.start)}  ${o.scene.text}`, '', () => { if (!signal()) { editor().player.pause(); editor().player.seek(o.start + 0.3); } }), button('Alisin', '', () => {
        if (signal()) return;
        const undo = snapshot(); editor().put({ overlays: editor().overlays.filter((q) => q.id !== o.id) }); keepWay(undo); changed(); showMade(); tell('Inalis ang eksena.');
      }));
      return li;
    }));
  }
  $('madeOff').addEventListener('click', () => { if (signal()) return; const undo = snapshot(); editor().put({ overlays: editor().overlays.filter((o) => !o.scene) }); keepWay(undo); changed(); showMade(); tell('Inalis ang lahat ng eksena.'); });
  $('madeStyle').addEventListener('click', () => {
    if (signal()) return;
    const style = $('sceneStyle').value;
    const old = editor().overlays.filter((o) => o.scene && o.scene.style !== style);
    if (!old.length) { tell('Ito na ang istilo ng lahat. Pumili ng iba sa itaas.'); return; }
    work('Pinapalitan ang istilo', async () => {
      const undo = snapshot();
      const lines = old.sort((a, b) => a.start - b.start).map((o) => ({ text: o.scene.text, set: o.scene.set, start: o.start, end: o.end, way: o.scene.way, id: o.id }));
      const made = await filmAll(lines, style, (l) => l.way);
      if (!made.length) { tell('Itinigil. Walang binago.'); return; }
      const fresh2 = new Map(made.map((m, i) => [lines[i].id, m]));
      editor().put({ overlays: editor().overlays.map((o) => { const m = fresh2.get(o.id); return m ? { ...o, src: m.src, in: 0, scene: m.scene } : o; }) });
      keepWay(undo); changed(); showMade();
      tell(`Napalitan ang istilo ng ${made.length} eksena.`);
    });
  });
  return { showMade };
}
