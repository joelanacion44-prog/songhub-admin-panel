// Google Flow in the Animation node. Flow has no door for other sites, so the owner makes the clips there with an own Google account; this window gives the orders ready to paste and catches the clips.
import * as store from './store.js';
const make = (tag, className = '', text = '') => Object.assign(document.createElement(tag), { className, textContent: text });
const key = (text, className, run) => { const b = Object.assign(make('button', className, text), { type: 'button' }); b.addEventListener('click', () => run(b)); return b; };
export const SITE = 'https://labs.google/fx/tools/flow';
const KEPT = 'gflow'; const MOST = 60; // clips of earlier runs, the newest last

/* ---------- what is asked for: pure, so it can be tested ---------- */

export const LOOKS = [
  ['sine', 'Parang pelikula', 'Photorealistic cinematic film still in motion, natural skin, soft natural light, shallow depth of field, 35mm film look'], ['totoo', 'Totoong kuha ng cellphone', 'Realistic handheld smartphone footage, natural available light, everyday look'],
  ['takot', 'Nakakatakot', 'Photorealistic suspense film, low key lighting, deep shadows, slow tense camera'], ['toon3d', '3D animated film', 'High quality 3D animated family film, expressive characters, soft global illumination'],
  ['anime', 'Anime', 'Hand drawn anime film, detailed painted background, clean line art'], ['clay', 'Claymation', 'Stop motion claymation, handmade miniature set, visible texture'],
];
export const MANY = [['5', '5 clip'], ['3', '3 clip'], ['8', '8 clip'], ['0', 'Isang clip bawat eksena']];
// Which scene leads: with fewer clips than scenes one clip goes on over the scenes that follow.
export function leadsOf(scenes, many) { const n = scenes; const k = many > 0 ? Math.min(many, n) : n; return Array.from({ length: n }, (_, i) => Math.ceil((Math.floor((i * k) / n) * n) / k)); }
export const clipSeconds = (need) => (need <= 4 ? 4 : need <= 6 ? 6 : 8);
export function promptOf(scene, { people = [], shape = '9:16', look = 'sine', seconds = 8 } = {}) {
  const text = `${scene.picture || ''} ${scene.say || ''}`.toLowerCase(); const named = people.filter((p) => p?.name && p.look && ((scene.cast || []).some((c) => String(c).toLowerCase() === p.name.toLowerCase()) || text.includes(p.name.toLowerCase())));
  const end = (t) => (/[.!?]$/.test(t) ? t : `${t}.`); const parts = [(LOOKS.find(([id]) => id === look) || LOOKS[0])[2], (scene.picture || scene.say || '').trim(), ...named.map((p) => `${p.name}: ${p.look}`), (scene.motion || 'Slow push in, natural movement').trim(), 'Set in the Philippines unless the scene says otherwise'].filter(Boolean).map((t) => end(t.replace(/\s+/g, ' ').trim()));
  return `${parts.join(' ')} One continuous shot, ${seconds} seconds, ${shape === '16:9' ? 'horizontal 16:9' : 'vertical 9:16'}. Nobody talks. No text, captions, logos or watermarks in the picture.`;
}
export const nameOf = (scene, shape) => `${shape}|${(scene.picture || scene.say || '').replace(/\s+/g, ' ').trim().toLowerCase()}`;
// The files in the order in which they were made; the empty places are filled from the top.
export function share(files, empty) { const list = [...files].sort((a, b) => (a.lastModified || 0) - (b.lastModified || 0)); return empty.slice(0, list.length).map((i, k) => [i, list[k]]); }

/* ---------- the window ---------- */

const loadKept = async () => { const l = await store.read(KEPT).catch(() => null); return Array.isArray(l) ? l : []; };
async function keepClip(name, file) { const l = (await loadKept()).filter((c) => c.name !== name); if (file) l.push({ name, file, at: Date.now() }); await store.write(KEPT, l.slice(-MOST)).catch((error) => console.warn('Flow clips', error)); }
const recall = (name, usual, list) => { const v = localStorage.getItem(name); return list.some(([id]) => id === v) ? v : usual; };

// scenes: with say, picture, motion, cast; needs: how long each lasts. check(file) throws when a file cannot be opened. Resolves with { list: a file for every scene, again: how often that file was shown before }, or null when the owner stops.
export async function askClips({ scenes, needs, people, shape, signal, check }) {
  const kept = await loadKept(); const have = new Map(); const taken = new Map(); let look = recall('gflow-look', 'sine', LOOKS); let many = recall('gflow-many', '5', MANY); let opened = false;
  scenes.forEach((s, i) => { const old = kept.findLast((c) => c.name === nameOf(s, shape)); if (old) have.set(i, old.file); });
  const box = make('dialog', 'gflow'); box.setAttribute('aria-labelledby', 'gflowTitle'); const body = make('div', 'gflow-list'); const say = make('p', 'gflow-say'); say.setAttribute('role', 'status'); const pickOne = Object.assign(make('input'), { type: 'file', accept: 'video/*', hidden: true }); const pickMany = Object.assign(make('input'), { type: 'file', accept: 'video/*', multiple: true, hidden: true }); let forScene = 0; const links = [];
  const tell = (text, bad = false) => { say.textContent = text; say.classList.toggle('bad', bad); };
  const leads = () => leadsOf(scenes.length, Number(many)); const wanted = () => [...new Set(leads())]; const needOf = (i) => leads().reduce((n, l, k) => n + (l === i ? needs[k] : 0), 0);
  const order = (i) => promptOf(scenes[i], { people, shape, look, seconds: clipSeconds(needOf(i)) });
  async function put(i, file) { try { await check(file); } catch (error) { tell(error.message, true); return false; } have.set(i, file); taken.set(i, true); await keepClip(nameOf(scenes[i], shape), file); return true; }
  async function copy(text, done) { try { await navigator.clipboard.writeText(text); tell(done); return true; } catch { tell('Hindi makopya. Pindutin nang matagal ang utos para kopyahin.', true); return false; } }
  const site = Object.assign(make('a', 'button', 'Buksan ang Google Flow'), { href: SITE, target: '_blank', rel: 'noopener' }); site.addEventListener('click', () => { opened = true; });
  const chooser = (label, list, now, set) => { const l = make('label', '', label); const s = make('select'); s.append(...list.map(([id, name]) => new Option(name, id))); s.value = now; s.addEventListener('change', () => { set(s.value); draw(); }); l.append(s); return l; };
  const go = key('Ituloy', 'primary', () => box.close('ok')); const count = make('p', 'gflow-count');
  function draw() {
    for (const l of links.splice(0)) URL.revokeObjectURL(l); const list = wanted(); const all = leads(); const done = list.filter((i) => have.has(i)).length;
    body.replaceChildren(...list.map((i, k) => {
      const row = make('article', have.has(i) ? 'has' : ''); const view = make('div', 'gflow-view'); const file = have.get(i); if (file) { const url = URL.createObjectURL(file); links.push(url); view.append(Object.assign(make('video'), { src: url, muted: true, loop: true, playsInline: true, controls: false, autoplay: true })); } else view.textContent = String(k + 1);
      const words = make('div', 'gflow-words'); const covers = all.flatMap((l, n) => (l === i ? [n + 1] : [])); words.append(make('strong', '', covers.length > 1 ? `Eksena ${covers[0]} hanggang ${covers.at(-1)}` : `Eksena ${covers[0]}`)); const line = make('p', '', scenes[i].say || scenes[i].picture); line.translate = false; words.append(line);
      const text = order(i); const more = make('details'); const full = make('p', 'gflow-order', text); full.translate = false; more.append(make('summary', '', 'Utos sa Flow'), full);
      const keys = make('div', 'actions'); keys.append(key('Kopyahin ang utos', file ? '' : 'primary', async () => { if (await copy(text, `Nakopya ang utos ng clip ${k + 1}. I-paste sa Google Flow, piliin ang ${shape === '16:9' ? '16:9' : '9:16'} at ${clipSeconds(needOf(i))} segundo.`) && !opened) { opened = true; window.open(SITE, '_blank', 'noopener'); } }), key(file ? 'Palitan ang clip' : 'Ilagay ang clip', '', () => { forScene = i; pickOne.click(); }));
      if (file) keys.append(key('Alisin', 'gflow-out', async () => { have.delete(i); await keepClip(nameOf(scenes[i], shape), null); draw(); })); words.append(more, keys); row.append(view, words); return row;
    }));
    count.textContent = `${done} sa ${list.length} clip`; go.disabled = !done; go.textContent = done && done < list.length ? `Ituloy sa ${done} clip` : 'Ituloy';
  }
  pickOne.addEventListener('change', async () => { const [file] = pickOne.files; pickOne.value = ''; if (file && await put(forScene, file)) { tell('Nakuha na ang clip.'); draw(); } });
  const takeAll = async (files) => { const empty = wanted().filter((i) => !have.has(i)); if (!empty.length) { tell('Kumpleto na ang mga clip. Pindutin ang Palitan sa eksenang gusto mong baguhin.', true); return; } let n = 0; for (const [i, file] of share(files, empty)) if (await put(i, file)) n += 1; if (n) tell(`${n} clip ang nailagay, ayon sa pagkakasunod ng paggawa. I-check kung tama ang eksena.`); draw(); };
  pickMany.addEventListener('change', () => { const files = [...pickMany.files]; pickMany.value = ''; if (files.length) takeAll(files); });
  box.addEventListener('dragover', (e) => e.preventDefault()); box.addEventListener('drop', (e) => { e.preventDefault(); const files = [...e.dataTransfer.files].filter((f) => f.type.startsWith('video/')); if (files.length) takeAll(files); });
  const title = make('h2', '', 'Google Flow'); title.id = 'gflowTitle'; const steps = make('ol', 'gflow-steps'); steps.append(make('li', '', 'Kopyahin ang utos at i-paste sa Google Flow, gamit ang Google account mo.'), make('li', '', 'I-download ang clip na nagustuhan mo.'), make('li', '', 'Ilagay dito ang clip. Kami na sa boses, captions, musika at export.'));
  const set = make('div', 'gflow-set'); set.append(chooser('Itsura', LOOKS, look, (v) => { look = v; localStorage.setItem('gflow-look', v); }), chooser('Ilang clip', MANY, many, (v) => { many = v; localStorage.setItem('gflow-many', v); }));
  const top = make('div', 'actions'); top.append(site, key('Kopyahin lahat ng utos', '', () => copy(wanted().map((i, k) => `${k + 1}. ${order(i)}`).join('\n\n'), 'Nakopya ang lahat ng utos. Isa-isa itong ilagay sa Flow.')), key('Ilagay ang lahat ng clip', '', () => pickMany.click()));
  const foot = make('div', 'gflow-foot'); foot.append(count, key('Itigil', '', () => box.close('')), go);
  box.append(title, steps, make('p', 'gflow-note', 'Google ang nagbibilang ng credits mo sa Flow. Kapag naubos, ituloy bukas: naka-save dito ang mga clip na nailagay mo. Hindi ginagamit ang tunog ng clip.'), set, top, say, body, foot, pickOne, pickMany); document.body.append(box); draw(); box.showModal();
  const how = await new Promise((ok) => { box.addEventListener('close', () => ok(box.returnValue), { once: true }); signal?.addEventListener('abort', () => box.close(''), { once: true }); });
  for (const l of links) URL.revokeObjectURL(l); box.remove(); if (how !== 'ok') return null;
  // A place without a clip goes on with the one before it, and the first with the first there is.
  const seen = new Map(); const list = []; const again = []; const some = [...have.keys()].filter((i) => wanted().includes(i)).sort((a, b) => a - b); const from = leads();
  for (let i = 0; i < scenes.length; i++) { const at = some.findLast((k) => k <= from[i]) ?? some[0]; const file = have.get(at); list.push(file); again.push(seen.get(file) || 0); seen.set(file, (seen.get(file) || 0) + 1); }
  return { list, again, many: some.length };
}
