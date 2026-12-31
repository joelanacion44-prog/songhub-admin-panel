// What really goes into a node and comes out of it, as a terminal would show it, and the list of the runs of before. Nothing here leaves the device.
const make = (tag, cls = '', text = '') => Object.assign(document.createElement(tag), { className: cls, textContent: text });
const mine = (el) => { el.translate = false; return el; };
export const sizeOf = (bytes) => (bytes >= 1e6 ? `${(bytes / 1e6).toFixed(1)} MB` : bytes >= 1e3 ? `${Math.round(bytes / 1e3)} KB` : `${bytes} B`);
export const clockOf = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const isBlob = (v) => typeof Blob !== 'undefined' && v instanceof Blob;
const words = (t) => String(t || '').trim().split(/\s+/).filter(Boolean).length;
// Rows of one result: [{ key, text, own, lines, blob }]. own: words of the user or the AI, never translated. Pure, for the tests.
export function rowsOf(r) {
  if (!r) return []; const out = []; const put = (key, text, more = {}) => { if (text !== '' && text !== undefined && text !== null) out.push({ key, text: String(text), ...more }); };
  put('Paksa', r.topic, { own: true }); put('Unang linya', r.hook, { own: true });
  if (r.ideas) put('Ideya', `${r.ideas.length}`, { lines: r.ideas.map((i) => `${i.score ?? ''} ${i.topic}`.trim()) });
  if (r.scenes?.length) { const n = r.scenes.reduce((sum, s) => sum + words(s.say), 0); const voiced = r.scenes.filter((s) => s.audio).length; put('Eksena', `${r.scenes.length}`, { lines: r.scenes.map((s) => s.say || '') }); put('Salita', `${n}`); if (voiced) put('May boses', `${voiced} sa ${r.scenes.length}`); }
  if (r.people?.length) put('Tauhan', r.people.map((p) => p.name || p).join(', '), { own: true });
  if (r.clips?.length) { const all = r.clips.map((c) => c.video).filter(isBlob); put('Clip', `${r.clips.length}${all.length ? `, ${sizeOf(all.reduce((n, b) => n + b.size, 0))}` : ''}`, { blob: all[0] }); }
  if (isBlob(r.video)) put('Video', sizeOf(r.video.size), { blob: r.video }); if (r.name && r.video) put('File', r.name, { own: true });
  if (isBlob(r.preview)) put('Silip', sizeOf(r.preview.size), { blob: r.preview }); if (isBlob(r.picture)) put('Thumbnail', sizeOf(r.picture.size), { blob: r.picture }); if (r.choices?.length > 1) put('Pagpipilian', `${r.choices.length}`);
  if (r.flop) put('Kapit sa manonood', r.flop.to > r.flop.from ? `${r.flop.from} > ${r.flop.to}` : `${r.flop.to}`); else if (r.looked?.score) put('Kapit sa manonood', `${r.looked.score}`);
  if (r.post) put('Title at caption', `${r.post.length} letra`, { lines: r.post.split('\n').filter(Boolean) }); if (r.tags) put('Tags', r.tags, { own: true }); if (r.comment) put('Unang comment', r.comment, { own: true });
  for (const p of r.parts || []) put(p.title, `${words(p.text)} salita`, { lines: String(p.text).split('\n').filter(Boolean) });
  if (isBlob(r.file)) put('File', `${r.fileName || ''} ${sizeOf(r.file.size)}`.trim(), { own: true }); if (r.url) put('Link', r.url, { own: true }); if (r.held) put('Post', 'Pinigil, hinihintay ka');
  return out;
}
// The most telling thing of a result in a few words: "3.1 MB", "9 eksena".
export function metaOf(r) { if (!r) return ''; if (isBlob(r.video)) return sizeOf(r.video.size); if (r.clips?.length) return `${r.clips.length} clip`; if (r.scenes?.length) return `${r.scenes.length} eksena`; if (r.ideas?.length) return `${r.ideas.length} ideya`; if (isBlob(r.picture)) return sizeOf(r.picture.size); if (r.post) return `${titlesIn(r.post)} title`; if (r.tags) return `${r.tags.split(',').length} tags`; if (r.parts?.length) return `${r.parts.length} bahagi`; if (isBlob(r.file)) return sizeOf(r.file.size); return ''; }
const titlesIn = (post) => post.trim().split(/\n\s*\n/)[0].split('\n').filter((l) => l.trim()).length;
export const filesOf = (list) => (list?.length ? list.map((f) => ({ key: /^image/.test(f.type) ? 'Litrato' : 'Video', text: `${f.name}, ${sizeOf(f.size)}`, own: true, blob: f })) : []);
// How long a film or a picture is and how large, as soon as the browser knows it.
const known = new WeakMap();
function measure(blob, tell) {
  if (known.has(blob)) return tell(known.get(blob)); const image = /^image/.test(blob.type); const el = image ? new Image() : Object.assign(document.createElement('video'), { muted: true, preload: 'metadata' }); const src = URL.createObjectURL(blob);
  const end = (text) => { URL.revokeObjectURL(src); if (text) { known.set(blob, text); tell(text); } }; el.addEventListener(image ? 'load' : 'loadedmetadata', () => end(image ? `${el.naturalWidth}x${el.naturalHeight}` : `${el.videoWidth}x${el.videoHeight}${Number.isFinite(el.duration) ? `, ${clockOf(el.duration)}` : ''}`), { once: true }); el.addEventListener('error', () => end(''), { once: true }); el.src = src; return undefined;
}
function table(rows) {
  const box = make('dl', 'data-rows'); for (const r of rows) {
    const line = make('div'); const dd = make('dd'); const text = make('span', '', r.text); if (r.own) mine(text); dd.append(text); if (r.blob) { const more = mine(make('small')); dd.append(more); measure(r.blob, (t) => { more.textContent = t; }); }
    line.append(make('dt', '', r.key), dd); box.append(line);
    if (r.lines?.length) { const d = make('details'); const ol = mine(make('ol')); ol.append(...r.lines.slice(0, 60).map((t) => make('li', '', t))); d.append(make('summary', '', 'Tingnan ang laman'), ol); dd.append(d); }
  } return box;
}
// before: [{ name, rows }], what it gets; after: rows, what it gives; facts: rows about the work itself.
export function dataPart({ before, after, facts, starts, ends, done }) {
  const box = make('div', 'data-part'); const part = (sign, name, body) => { const s = make('section', sign); const h = make('h3'); h.append(make('b', '', sign === 'in' ? 'IN' : sign === 'out' ? 'OUT' : 'RUN'), make('span', '', name)); s.append(h, ...body); box.append(s); };
  const got = before.filter((b) => b.rows.length); const none = (text) => [make('p', '', text)];
  part('in', 'Pumapasok', got.length ? got.flatMap((b) => [make('h4', '', b.name), table(b.rows)]) : none(starts ? 'Dito nagsisimula, kaya walang pumapasok.' : 'Wala pang dumarating. Patakbuhin muna ang nauna.'));
  part('out', 'Lumalabas', after.length ? [table(after)] : none(done ? 'Tapos na. Nasa edit mismo ang ginawa nito, at makikita sa Export.' : ends ? 'Ito ang dulo. Wala pang nagagawa.' : 'Wala pang nagagawa ang node na ito.')); if (facts.length) part('run', 'Takbo', [table(facts)]); return box;
}

/* ---------- the runs of before ---------- */

const RUNS = 'nodes-runs'; const MOST = 30;
export const readRuns = () => { try { const list = JSON.parse(localStorage.getItem(RUNS)); return Array.isArray(list) ? list.filter((r) => r && r.at > 0 && r.long >= 0) : []; } catch { return []; } };
// run: { at, long, ok, why, sign, steps: [[type, seconds]], score }
export function addRun(list, run) { return [run, ...list].slice(0, MOST); }
export function keepRun(run) { const list = addRun(readRuns(), run); try { localStorage.setItem(RUNS, JSON.stringify(list)); } catch { /* the storage is full */ } return list; }
export const clearRuns = () => localStorage.removeItem(RUNS);
// Against the last good run of the same nodes: the seconds that were gained (above 0) or lost, and which step made the difference. Null when there is nothing to compare.
export function against(run, older) {
  const was = older.find((r) => r.ok && r.sign === run.sign); if (!run.ok || !was) return null; const gain = was.long - run.long; const old = new Map(was.steps); let most = ['', 0]; for (const [type, s] of run.steps) { const d = (old.get(type) ?? s) - s; if (Math.sign(d) === Math.sign(gain) && Math.abs(d) > Math.abs(most[1])) most = [type, d]; }
  return { gain, type: Math.abs(most[1]) >= 2 ? most[0] : '' };
}
export function runsPart(list, { nameOf, shut, wipe }) {
  const top = make('div'); const x = make('button', '', 'Isara'); x.type = 'button'; x.addEventListener('click', shut); top.append(make('strong', '', 'Mga nagdaang takbo'), x); if (!list.length) return [top, make('p', 'runs-none', 'Wala pang nakatala. Lalabas dito ang bawat takbo mula ngayon.')];
  const good = list.filter((r) => r.ok); const most = Math.max(...list.map((r) => r.long), 1); const sum = make('p', 'runs-sum', `${good.length} sa ${list.length} ang natapos`); if (good.length) sum.append(' ', make('b', '', `Karaniwan: ${clockOf(good.reduce((n, r) => n + r.long, 0) / good.length)}`));
  const ol = make('ol', 'runs'); for (const r of list) {
    const li = make('li', r.ok ? '' : 'fails'); const d = make('details'); const s = make('summary'); const bar = make('i'); bar.style.setProperty('--wide', `${Math.max(2, (r.long / most) * 100)}%`); s.append(make('b', '', r.ok ? 'OK' : 'ERR'), mine(make('time', '', new Date(r.at).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }))), bar, make('b', 'long', clockOf(r.long))); d.append(s);
    const more = make('ul'); if (r.why) more.append(make('li', 'why', r.why)); if (r.score) more.append(make('li', '', `Kapit sa manonood: ${r.score}`)); for (const [type, sec] of [...r.steps].sort((a, b) => b[1] - a[1]).slice(0, 5)) { const row = make('li'); row.append(make('span', '', nameOf(type)), ' ', make('b', '', clockOf(sec))); more.append(row); } d.append(more); li.append(d); ol.append(li);
  }
  const clean = make('button', 'runs-wipe', 'Burahin ang listahan'); clean.type = 'button'; clean.addEventListener('click', wipe); return [top, sum, ol, clean];
}
