// The tab "Eksena" of the Live editor: drawn and 3D scenes on top of the video while the voice goes on. One that the owner describes, many at once
// where the captions name something that can be drawn, and somebody in a corner who seems to tell the video. All of it is made on this device.
import { next as nextPicture } from './pace.js';
import { loadArt } from './art.js';
import { ACTS, PEOPLE, PLACES, TIMES } from './scene-words.js';
import { filmAll, filmScene, layerOf, LONGEST, partsFor, plansFor, putHost, sentencesOf, slim, WAYS } from './scene-jobs.js';
import { setLive, drawToon, readyScene, SIZES } from './toon.js';
import { totalOf } from './timeline.js';

const $ = (id) => document.getElementById(id);
const make = (tag, className = '', text = '') => Object.assign(document.createElement(tag), { className, textContent: text });
const button = (text, className, click) => { const b = Object.assign(make('button', className, text), { type: 'button' }); b.addEventListener('click', click); return b; };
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

  const stopped = () => Boolean(signal()?.signal.aborted);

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
    nextPicture(loop, plan ? Math.max(gap, 33) : 200, $('scenePicture'));
    if (!plan || !seen() || signal() || now - last < gap || (stillness.matches && last)) return;
    last = now;
    const c = $('scenePicture');
    const long = secondsOf(plan.say);
    const began = performance.now();
    setLive(true); drawToon(c.getContext('2d'), c.width, c.height, stillness.matches ? 0.8 : ((now - since) / 1000) % long, long, plan);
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
      const { src } = await filmScene(ed, made, way, long, text, (part) => tell(`Ginagawa ang eksena: ${Math.round(part * 100)}%`), stopped);
      if (way === 'clip') put(src, start); else { ed.put({ overlays: [...ed.overlays, layerOf(ed, src, { text, set, start, end: start + long }, way, style)] }); ed.player.seek(Math.min(total - 0.05, start + 0.4)); }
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
  const filmed = (lines, style, wayOf) => filmAll(editor(), lines, style, wayOf, { tell, clock, stopped });
  $('autoGo').addEventListener('click', () => {
    if (signal()) return;
    const lines = parts.filter((p) => p.on); const way = $('autoWay').value; const style = $('sceneStyle').value;
    work('Ginagawa ang mga eksena', async () => {
      const undo = snapshot();
      const made = await filmed(lines, style, () => way);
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
    if (!ed.captions.length) { tell('Kailangan ng captions para malaman kung kailan nagsasalita. Gumawa muna sa tab na Text.'); return; }
    work('Ginagawa ang tagapagsalita', async () => {
      const undo = snapshot();
      await putHost(ed, { who: $('hostWho').value, place: $('hostPlace').value, spot: $('hostSpot').value, size: $('hostSize').value, style: $('sceneStyle').value === 'bloke' ? 'bloke' : 'piksel' }, { tell, stopped });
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
      const made = await filmed(lines, style, (l) => l.way);
      if (!made.length) { tell('Itinigil. Walang binago.'); return; }
      const fresh2 = new Map(made.map((m, i) => [lines[i].id, m]));
      editor().put({ overlays: editor().overlays.map((o) => { const m = fresh2.get(o.id); return m ? { ...o, src: m.src, in: 0, scene: m.scene } : o; }) });
      keepWay(undo); changed(); showMade();
      tell(`Napalitan ang istilo ng ${made.length} eksena.`);
    });
  });
  return { showMade };
}
