// The real work in the 3D office: how far the video is, what the owner has to do, and the films that are finished.
import { leftNow, span } from './ai-meter.js';
import { LOOKS } from './hall-themes.js';
import { calendarOf } from './plan-board.js';
import { dayOf, later, readPlan } from './idea-plan.js';
import { key, make } from './pins.js';

export const STAGES = [['ideya', 'Ideya'], ['boses', 'Boses'], ['eksena', 'Eksena'], ['edit', 'Edit'], ['tunog', 'Tunog'], ['cover', 'Thumbnail'], ['labas', 'Export'], ['post', 'Post']];
const TYPE = { idea: 'ideya', calendar: 'ideya', trend: 'ideya', prompt: 'ideya', research: 'ideya', script: 'ideya', voice: 'boses', myvoice: 'boses', tts: 'boses', cast: 'boses', speech: 'boses', dub: 'boses', toon: 'eksena', files: 'eksena', broll: 'eksena', broll3d: 'eksena', host3d: 'eksena', 'live-motion': 'eksena', sfx: 'tunog', music: 'tunog', clean: 'tunog', soundfx: 'tunog', 'live-sfx': 'tunog', 'live-music': 'tunog', thumb: 'cover', viral: 'cover', export: 'labas', finish: 'labas', check: 'post', posting: 'post', post: 'post', seo: 'post', tags: 'post', describe: 'post', hooks: 'post', youtube: 'post', facebook: 'post', instagram: 'post', tiktok: 'post', claude: 'post', schedule: 'post' };
const BOT = { research: 'ideya', gen: 'eksena', broll: 'eksena', editor: 'edit', edit: 'edit', caption: 'edit', revise: 'edit', music: 'tunog', sfx: 'tunog', export: 'labas', posting: 'post', schedule: 'post' };
export const stageOf = (type) => TYPE[type] || (['comment', 'dm', 'analysis', 'night'].includes(type) ? '' : 'edit');
export const stageOfBot = (bot) => BOT[bot] || '';
const HOUR = 3600e3;
// What waits for the owner, the most urgent first. Only what is really so: { id, bad, text, do, href | meter }.
export function needsOf({ jobs = [], autos = null, ai = null, hand = false, now = Date.now() }) {
  const out = []; const name = (j) => String(j.name || 'video').replaceAll('-', ' ').slice(0, 60); const day = 3 * 24 * HOUR;
  for (const j of jobs.filter((x) => x.status === 'failed' && now - x.sent < day).slice(0, 2)) out.push({ id: `f${j.id}`, bad: true, text: 'Hindi natuloy sa 24/7:', own: name(j), do: 'Tingnan sa 24/7', href: 'box.html' });
  for (const j of jobs.filter((x) => x.status === 'done' && x.missed?.length && now - x.sent < 2 * day).slice(0, 2)) out.push({ id: `m${j.id}`, bad: true, text: 'Tapos na pero hindi na-post:', own: name(j), do: 'I-post sa 24/7', href: 'box.html' });
  const stuck = jobs.filter((x) => x.status === 'waiting' && now - x.sent > 3 * HOUR); if (stuck.length) out.push({ id: 'stuck', bad: true, text: `${stuck.length} video ang mahigit 3 oras nang nakapila.`, do: 'Tingnan sa 24/7', href: 'box.html' });
  for (const a of (autos || []).filter((x) => x.on && x.note).slice(0, 2)) out.push({ id: `a${a.id}`, bad: true, text: `Huminto ang automation: ${a.note}`, do: 'Ayusin sa Nodes', href: `nodes.html#auto=${a.id}` });
  if (hand) out.push({ id: 'hand', text: 'May tapos na video na puwede nang i-post.', do: 'Tingnan', click: 'toHand' });
  const plan = (autos || []).filter((a) => a.on).map((a) => calendarOf(a.graph)).filter(Boolean); if (plan.length) { const today = dayOf(now); const have = new Set(plan.flatMap((n) => readPlan(n.values.list)).filter((x) => x.t.trim() && !x.done).map((x) => x.d)); const next = [0, 1, 2].filter((n) => have.has(later(today, n))).length; if (next < 2) out.push({ id: 'plan', text: next ? 'Isang araw na lang ang may ideya sa kalendaryo.' : 'Walang ideya sa kalendaryo para sa susunod na araw.', do: 'Buksan ang kalendaryo', href: 'calendar.html' }); }
  if (ai && ai.left / ai.limit <= 0.1) out.push({ id: 'ai', bad: ai.left === 0, text: ai.left ? `${ai.left} na lang ang libreng tanong sa AI ngayon.` : `Ubos na ang libreng AI. Babalik sa loob ng ${span(ai.back)}.`, do: 'AI meter', meter: true });
  if (autos && !autos.some((a) => a.on)) out.push({ id: 'auto', text: 'Walang automation na naka-on, kaya walang gagawing video nang kusa.', do: 'I-on sa Nodes', href: 'nodes.html' });
  return out;
}
export const doneOf = (jobs) => jobs.filter((j) => j.status === 'done' && j.files?.['video.mp4']).slice(0, 12);

// T, scene: for the frames on the wall; glitch(): the jump of the picture; open(id): presses a button of the page.
export function createWork({ T, scene, stage, bar, press, look, frames }) {
  const state = { jobs: [], autos: null, hand: false }; const line = make('ol', '', 'hall-line'); line.hidden = true; line.setAttribute('aria-label', 'Daloy ng video'); const steps = new Map(STAGES.map(([id, name]) => { const li = make('li'); li.append(make('i'), make('span', name)); line.append(li); return [id, li]; })); const passed = new Set(); let now = new Set(); let gone = 0; let kept = '';
  const paint = () => { const order = STAGES.map(([id]) => id); const last = Math.max(-1, ...[...now, ...passed].map((id) => order.indexOf(id))); order.forEach((id, i) => { const what = now.has(id) ? 'now' : passed.has(id) ? 'done' : i < last ? 'left' : ''; const li = steps.get(id); if (li.className !== what) { li.className = what; if (what === 'now') { li.setAttribute('aria-current', 'step'); if (line.scrollWidth > line.clientWidth) line.scrollTo({ left: li.offsetLeft - line.clientWidth / 2 + li.offsetWidth / 2, behavior: 'smooth' }); } else li.removeAttribute('aria-current'); } }); };
  // stages: at which the video is now. Without any the line stays for a while and then goes.
  function flow(stages) { const next = [...stages].filter(Boolean).sort().join(); if (next === kept) return; kept = next; clearTimeout(gone); if (!next) { for (const id of now) passed.add(id); now = new Set(); paint(); gone = setTimeout(() => { line.hidden = true; stage.classList.remove('flows'); passed.clear(); }, 15000); return; } if (line.hidden) passed.clear(); const fresh = new Set(next.split(',')); for (const id of now) if (!fresh.has(id)) passed.add(id); for (const id of fresh) passed.delete(id); now = fresh; line.hidden = false; stage.classList.add('flows'); paint(); }

  /* ---------- the sheet: what waits, and what is finished ---------- */

  const sheet = make('section', '', 'hall-sheet'); sheet.hidden = true; let tab = ''; const need = key('', () => open('need'), 'hall-need'); need.hidden = true; const done = bar('film', 'Mga natapos na video', () => open('done')); const paintBox = bar('paint', 'Kulay ng opisina', () => open('looks')); const pictures = new Map();
  const ai = () => { try { return leftNow((JSON.parse(localStorage.getItem('ai-meter')) || {}).models?.['openai/gpt-oss-120b']); } catch { return null; } };
  function open(which) { tab = !which || (tab === which && !sheet.hidden) ? '' : which; sheet.hidden = !tab; done.setAttribute('aria-pressed', String(tab === 'done')); paintBox.setAttribute('aria-pressed', String(tab === 'looks')); need.setAttribute('aria-expanded', String(tab === 'need')); if (tab) { fill(); sheet.querySelector('button')?.focus({ preventScroll: true }); } }
  const thumb = (j) => { const p = pictures.get(j.id); return p?.url ? Object.assign(make('img'), { src: p.url, alt: '' }) : make('i', '', 'no-thumb'); };
  function fill() {
    const head = make('div', '', 'sys-top'); const shut = key('×', () => open('')); shut.setAttribute('aria-label', 'Isara'); const list = make('ul'); sheet.className = `hall-sheet ${tab}`; head.append(make('h3', { done: 'Mga natapos na video', looks: 'Kulay ng opisina', need: 'Kailangan ka rito' }[tab]), shut);
    if (tab === 'need') { const all = needsOf({ ...state, ai: ai() }); for (const n of all) { const li = make('li', '', n.bad ? 'bad' : ''); const say = make('p', n.text); if (n.own) { const own = make('strong', n.own); own.translate = false; say.append(own); } li.append(say, n.href ? Object.assign(make('a', n.do, 'button'), { href: n.href }) : key(n.do, () => { open(''); if (n.meter) import('./ai-meter.js').then((m) => m.openMeter()); else press(n.click); })); list.append(li); } if (!all.length) list.append(make('li', 'Wala kang kailangang gawin. Ayos ang lahat.')); }
    else if (tab === 'looks') for (const [id, l] of Object.entries(LOOKS)) { const li = make('li'); const b = key('', () => { localStorage.setItem('office-theme', id); if (now.size) { open(''); need.hidden = false; need.textContent = 'Lalabas ang bagong kulay sa susunod na bukas'; shown = ''; } else window.location.reload(); }, 'look'); const s = make('i'); s.style.background = `linear-gradient(135deg,${l.sky[1]} 0 34%,${l.wall} 34% 58%,${l.light} 58% 80%,${l.second} 80%)`; const name = make('span', l.name); if (id !== 'orihinal') name.translate = false; b.append(s, name); b.setAttribute('aria-pressed', String(id === look)); li.append(b); list.append(li); }
    else { const films = doneOf(state.jobs); for (const j of films) { const li = make('li'); const words = make('div'); const name = make('strong', j.name.replaceAll('-', ' ')); name.translate = false; const row = make('div', '', 'actions'); words.append(name, make('small', `${new Date(j.sent).toLocaleDateString('fil-PH', { month: 'short', day: 'numeric', hour: 'numeric' })}${j.posted?.length ? `, na-post sa ${j.posted.length} app` : ', hindi pa na-post'}`)); row.append(Object.assign(make('a', 'Panoorin', 'button primary'), { href: j.files['video.mp4'].url, target: '_blank', rel: 'noopener' }), Object.assign(make('a', j.posted?.length ? 'Detalye' : 'I-post', 'button'), { href: 'box.html' })); words.append(row); li.append(thumb(j), words); list.append(li); } if (!films.length) list.append(make('li', 'Wala pang natapos sa 24/7. Lalabas dito at sa dingding ang bawat matapos na video.')); }
    sheet.replaceChildren(head, list);
  }
  let shown = '';
  function count() { const all = needsOf({ ...state, ai: ai() }); const next = `${all.length} ${all.some((n) => n.bad)}`; if (next !== shown) { shown = next; need.hidden = !all.length; need.classList.toggle('bad', all.some((n) => n.bad)); need.textContent = `${all.length} kailangan mong tingnan`; if (tab === 'need') fill(); } return all; }

  /* ---------- the frames on the wall ---------- */

  const walls = frames.map(({ at, yaw }) => { const edge = new T.Mesh(new T.PlaneGeometry(2.72, 1.6), new T.MeshBasicMaterial({ color: '#38d2ff', toneMapped: false })); const glass = new T.Mesh(new T.PlaneGeometry(2.62, 1.5), new T.MeshBasicMaterial({ color: '#0e2136', toneMapped: false })); const g = new T.Group(); glass.position.z = 0.012; g.add(edge, glass); g.position.set(...at); g.rotation.y = yaw; g.visible = false; scene.add(g); return { g, glass, id: '' }; });
  async function hang() {
    const films = doneOf(state.jobs).filter((j) => j.files['thumbnail.jpg']).slice(0, walls.length); for (const [i, j] of films.entries()) { const w = walls[i]; if (w.id === j.id) continue; w.id = j.id;
      try { let p = pictures.get(j.id); if (!p) { const blob = await fetch(j.files['thumbnail.jpg'].url).then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.blob(); }); p = { url: URL.createObjectURL(blob), map: await createImageBitmap(blob, { resizeWidth: 512, resizeQuality: 'medium' }) }; pictures.set(j.id, p); } const c = Object.assign(document.createElement('canvas'), { width: 524, height: 300 }); const x = c.getContext('2d'); x.fillStyle = '#081422'; x.fillRect(0, 0, 524, 300); const k = Math.min(524 / p.map.width, 300 / p.map.height); x.drawImage(p.map, (524 - p.map.width * k) / 2, (300 - p.map.height * k) / 2, p.map.width * k, p.map.height * k); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; w.glass.material.map?.dispose(); Object.assign(w.glass.material, { map: t }); w.glass.material.color.set('#ffffff'); w.glass.material.needsUpdate = true; w.g.visible = true; } catch (error) { console.warn('Frame', error); w.id = ''; }
    } if (tab === 'done') fill();
  }
  stage.append(line, need, sheet);
  return { flow, count, open, done, paint: paintBox, walls: walls.map((w) => w.glass), tell(news) { Object.assign(state, news); count(); if (news.jobs) hang(); if (tab) fill(); } };
}
