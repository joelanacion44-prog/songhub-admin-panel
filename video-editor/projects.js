// The library of projects. The editor works on one project (store.js); before another one takes its place, it is kept here, with its files, in this browser.
import * as store from './store.js';

let opening = null;
function open() {
  opening ??= new Promise((resolve, reject) => {
    const request = indexedDB.open('video-projects', 1);
    request.onupgradeneeded = () => { request.result.createObjectStore('list', { keyPath: 'id' }); request.result.createObjectStore('files'); };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => { opening = null; reject(request.error); };
  });
  return opening;
}
async function run(name, mode, action) {
  const db = await open();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(name, mode);
    const request = action(tx.objectStore(name));
    tx.oncomplete = () => resolve(request?.result);
    tx.onerror = tx.onabort = () => reject(tx.error || request?.error);
  });
}
const of = (id) => IDBKeyRange.bound(`${id}/`, `${id}/\uffff`);
const SETTINGS = 'editor-settings';
const PARTS = /^(project|settings|voice|backdrop|font|logo|music|src:[\w-]{1,80}|own:[\w-]{1,80})$/; // what belongs to a project; the rest is of the office and the nodes
const sizeOf = (value) => (value instanceof Blob ? value.size : JSON.stringify(value)?.length || 0);
const plainName = (project) => (project.sources?.[0]?.name || 'Project').replace(/\.[^.]*$/, '').slice(0, 60) || 'Project';
const lengthOf = (project) => project.clips.reduce((n, c) => n + (c.out - c.in) / c.speed, 0);
const all = async () => (await run('list', 'readonly', (s) => s.getAll())).sort((a, b) => b.at - a.at);
export const list = async () => (await all()).filter((e) => !e.gone);
export const BIN_DAYS = 7; // so long a project that was thrown away can be taken back
export const bin = async () => (await all()).filter((e) => e.gone).sort((a, b) => b.gone - a.gone);
const get = (id) => run('list', 'readonly', (s) => s.get(id));

async function put(id, parts, { name, thumb, project }) {
  const old = await get(id);
  const sizes = {};
  for (const [key, value] of parts) {
    sizes[key] = sizeOf(value);
    if (key.startsWith('src:') && old?.sizes[key] === sizes[key]) continue; // a video in a project never changes
    await run('files', 'readwrite', (s) => s.put(value, `${id}/${key}`));
  }
  const entry = { id, name: project.name || old?.name || name, thumb: thumb || old?.thumb || '', at: Date.now(), seconds: lengthOf(project), clips: project.clips.length, sizes, ...(old?.star && { star: true }), ...(old?.folder && { folder: old.folder }) };
  await run('list', 'readwrite', (s) => s.put(entry));
  for (const key of Object.keys(old?.sizes || {})) if (!(key in sizes)) await run('files', 'readwrite', (s) => s.delete(`${id}/${key}`));
  return entry;
}
// Keeps the project that the editor has now. Returns its entry, or null when there is none.
export async function shelve() {
  const project = await store.read('project');
  if (!project?.clips?.length) return null;
  const id = await store.read('id') || crypto.randomUUID();
  const parts = (await store.snapshot()).filter(([key]) => PARTS.test(key) && key !== 'settings');
  parts.push(['settings', localStorage.getItem(SETTINGS) || '{}']);
  const entry = await put(id, parts, { name: plainName(project), thumb: project.thumb, project });
  await store.write('id', id);
  return entry;
}
// Before a new video: true when the old project is safe, or may be lost.
export async function makeRoom() {
  try { await shelve(); return true; } catch (error) {
    console.warn(error);
    return confirm('Hindi maitabi ang naka-save na project, malamang puno na ang storage. Mabubura iyon kapag itinuloy. Ituloy?');
  }
}
export const current = () => store.read('id').catch(() => null);

// Puts a project of the library in the editor. The one that was there goes to the library first.
export async function load(id) {
  const [now, there] = await Promise.all([store.read('id'), store.read('project')]);
  if (now === id && there?.clips?.length) return;
  await shelve();
  const parts = await partsOf(id);
  const settings = parts.find(([key]) => key === 'settings')?.[1];
  await store.restore([...parts.filter(([key]) => key !== 'settings' && key !== 'project'), ['id', id], ...parts.filter(([key]) => key === 'project')]); // the project last: half a copy is no project
  if (settings) localStorage.setItem(SETTINGS, settings);
}
async function partsOf(id) {
  const keys = await run('files', 'readonly', (s) => s.getAllKeys(of(id)));
  const values = await run('files', 'readonly', (s) => s.getAll(of(id)));
  if (!keys.length) throw new Error('Wala na ang project na iyon.');
  return keys.map((key, i) => [key.slice(id.length + 1), values[i]]);
}
export async function rename(id, name) {
  const entry = await get(id);
  const next = name.trim().slice(0, 60);
  if (!entry || !next) return;
  await run('list', 'readwrite', (s) => s.put({ ...entry, name: next }));
  const project = await run('files', 'readonly', (s) => s.get(`${id}/project`)); // the project knows its name too
  if (project) await run('files', 'readwrite', (s) => s.put({ ...project, name: next }, `${id}/project`));
  if (await store.read('id') === id) { const open_ = await store.read('project'); if (open_) await store.write('project', { ...open_, name: next }); }
}
// What the owner sets apart: a star, a folder.
export async function sort(id, { star, folder }) {
  const entry = await get(id);
  if (!entry) return;
  if (star !== undefined) entry.star = Boolean(star);
  if (folder !== undefined) entry.folder = String(folder).trim().slice(0, 30);
  await run('list', 'readwrite', (s) => s.put(entry));
}
// The pieces of the video in their order, to watch it as it was filmed: [{ file, image, from, to, speed }].
export async function pieces(id) {
  const project = await run('files', 'readonly', (s) => s.get(`${id}/project`));
  if (!project) throw new Error('Wala na ang project na iyon.');
  const files = new Map();
  for (const { src } of project.clips) if (!files.has(src)) files.set(src, await run('files', 'readonly', (s) => s.get(`${id}/src:${src}`)));
  return project.clips.map((c) => ({ file: files.get(c.src), image: c.kind === 'image', from: c.in, to: c.out, speed: c.speed || 1 })).filter((c) => c.file instanceof Blob);
}
// Thrown away, but kept for some days. The editor lets go of it at once.
export async function discard(id) {
  const entry = await get(id);
  if (!entry) return;
  await run('list', 'readwrite', (s) => s.put({ ...entry, gone: Date.now() }));
  if (await store.read('id') === id) await store.erase();
}
export async function recover(id) { const entry = await get(id); if (entry) { delete entry.gone; await run('list', 'readwrite', (s) => s.put(entry)); } }
export async function sweep() { for (const e of await bin()) if (Date.now() - e.gone > BIN_DAYS * 864e5) await remove(e.id); }
export async function copy(id) {
  const [entry, parts] = [await get(id), await partsOf(id)];
  const name = `${entry.name.slice(0, 52)} (kopya)`;
  const project = { ...parts.find(([key]) => key === 'project')[1], name };
  return put(crypto.randomUUID(), parts.map(([key, value]) => [key, key === 'project' ? project : value]), { name, thumb: entry.thumb, project });
}
export async function remove(id) {
  await run('list', 'readwrite', (s) => s.delete(id));
  await run('files', 'readwrite', (s) => s.delete(of(id)));
  if (await store.read('id') === id) await store.erase();
}

/* ---------- one file with the whole project, to move it to another device ---------- */

const MARK = 'VIDEOPROJECT1\n';
export async function pack(id) {
  const [entry, parts] = [await get(id), await partsOf(id)];
  const head = { name: entry.name, thumb: entry.thumb, parts: parts.map(([key, value]) => (value instanceof Blob ? { key, size: value.size, type: value.type, name: value.name || '' } : { key, value })) };
  const text = new TextEncoder().encode(JSON.stringify(head));
  const size = new Uint8Array(4);
  new DataView(size.buffer).setUint32(0, text.length);
  return new Blob([MARK, size, text, ...parts.map(([, value]) => value).filter((value) => value instanceof Blob)], { type: 'application/octet-stream' });
}
const number = (v, from, to) => Number.isFinite(v) && v >= from && v <= to;
export async function unpack(file) {
  const wrong = () => new Error('Hindi ito file ng project mula sa site na ito, o sira ang file.');
  const start = new Uint8Array(await file.slice(0, MARK.length + 4).arrayBuffer());
  if (new TextDecoder().decode(start.slice(0, MARK.length)) !== MARK) throw wrong();
  const long = new DataView(start.buffer).getUint32(MARK.length);
  let at = MARK.length + 4 + long;
  if (long > 5e7 || at > file.size) throw wrong();
  let head;
  try { head = JSON.parse(await file.slice(MARK.length + 4, at).text()); } catch { throw wrong(); }
  if (!Array.isArray(head.parts)) throw wrong();
  const parts = [];
  for (const { key, value, size, type, name } of head.parts) {
    if (typeof key !== 'string' || !PARTS.test(key)) throw wrong();
    if (size === undefined) { parts.push([key, value]); continue; }
    if (!number(size, 0, file.size - at)) throw wrong();
    const safe = /^(video|image|audio|font)\/[\w.+-]+$/.test(type) && !/svg/.test(type) ? type : '';
    const piece = file.slice(at, at + size, safe);
    parts.push([key, name ? new File([piece], String(name), { type: safe }) : piece]);
    at += size;
  }
  const project = parts.find(([key]) => key === 'project')?.[1];
  const has = new Set(parts.map(([key]) => key));
  if (!Array.isArray(project?.clips) || !project.clips.length || !project.clips.every((c) => has.has(`src:${c.src}`) && number(c.in, 0, 1e6) && number(c.out, c.in, 1e6) && number(c.speed, 0.05, 20))) throw wrong();
  if (typeof (parts.find(([key]) => key === 'settings')?.[1] ?? '') !== 'string') throw wrong();
  const thumb = /^data:image\/jpeg;base64,[\w+/=]+$/.test(head.thumb) ? head.thumb : '';
  return put(crypto.randomUUID(), parts, { name: String(head.name || 'Project').slice(0, 60), thumb, project: { ...project, thumb } });
}
