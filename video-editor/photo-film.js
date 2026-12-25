// Scenes that look like a film with real people, made by AI: first one portrait of every character, then every scene with those faces, so that everybody stays the same.
import { cfHeaders } from './cf-key.js';
import { filmFrom } from './idea-media.js';
import { askPicture, count, falKey, may, overLimit, PRICE } from './paid.js';

const dataOf = (blob) => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => no(r.error); r.readAsDataURL(blob); });
async function smaller(blob, side, square = false) {
  const p = await createImageBitmap(blob); const k = Math.min(1, side / Math.max(p.width, p.height)); const c = Object.assign(document.createElement('canvas'), { width: Math.round((square ? side : p.width * k)), height: Math.round((square ? side : p.height * k)) });
  const s = square ? side / Math.min(p.width, p.height) : k; c.getContext('2d').drawImage(p, (c.width - p.width * s) / 2, (c.height - p.height * s) / 2, p.width * s, p.height * s); p.close();
  return new Promise((ok) => { c.toBlob(ok, 'image/jpeg', 0.86); });
}
const same = (a, b) => a.toLowerCase().trim() === b.toLowerCase().trim();

// people: [{ name, look }]; before: portraits of an earlier run. Returns [{ name, look, blob }].
export async function portraits(people, before, { free, signal, tell = () => {} }) {
  const out = [];
  for (const [i, p] of people.slice(0, 5).entries()) {
    const old = before.find((b) => same(b.name, p.name) && b.blob); if (old) { out.push(old); continue; }
    tell(`Ginagawa ang mukha ni ${p.name}`, i / people.length);
    const made = await askPicture(`Portrait of one invented person: ${p.look}. Head and shoulders, looking at the camera, calm face, plain grey background.`.slice(0, 800), '1:1', { style: 'pinoy', free, signal, headers: cfHeaders() });
    out.push({ name: p.name, look: p.look, blob: await smaller(made, 500, true) });
  }
  return out;
}
// The pictures of one scene as files: the moment, and with two: the same moment from another side.
export async function picturesOf(scene, faces, { style, shape, two, free, signal }) {
  const here = (scene.cast || []).flatMap((n) => faces.filter((f) => same(f.name, n))).slice(0, 3);
  const list = [scene.picture, two && scene.view2].filter(Boolean); const out = [];
  for (const text of list) {
    const who = here.map((f, i) => `Image ${i + 1} is ${f.name}: keep exactly this face, hair and age.`).join(' ');
    const looks = here.length ? '' : (scene.cast || []).join(', ');
    out.push(await askPicture(`${who} ${text}${looks ? ` (${looks})` : ''}`.trim().slice(0, 800), shape, { style, free, signal, headers: cfHeaders(), faces: await Promise.all(here.map((f) => dataOf(f.blob))) }));
  }
  return out;
}
export const stillFilm = (blobs, { shape, seconds, number }, onFrame, stopped) => filmFrom(blobs.map((b, i) => new File([b], `eksena-${number}-${i}.jpg`, { type: b.type || 'image/jpeg' })), { shape, seconds, numbers: blobs.map((_, i) => number + i), again: blobs.map((_, i) => i) }, onFrame, stopped);

// A picture that comes alive at fal.ai, paid by the key of the owner. Returns the clip.
export async function alive(picture, motion, { shape, signal, tell = () => {} }) {
  const ask = async (body) => {
    const r = await fetch('/api/motion', { method: 'POST', signal, headers: { 'content-type': 'application/json', 'x-editor-password': encodeURIComponent(sessionStorage.getItem('editor-password') || ''), 'x-fal-key': falKey() }, body: JSON.stringify({ plugin: 'fal', ...body }) });
    if (r.ok) return r; const { error } = await r.json().catch(() => ({})); throw Object.assign(new Error(error || `Walang AI video (${r.status}).`), { status: r.status });
  };
  if (!may(PRICE.move)) throw new Error(overLimit());
  const { job } = await (await ask({ image: await dataOf(await smaller(picture, 1100)), prompt: motion, shape })).json();
  count('move'); // it is paid from here on
  for (const end = Date.now() + 8 * 60000; Date.now() < end;) {
    await new Promise((ok) => { setTimeout(ok, window.falPause || 5000); }); signal?.throwIfAborted(); tell('Pinagagalaw ng AI ang eksena');
    const r = await ask({ job }); if (r.status !== 202) return new File([await r.blob()], 'ai.mp4', { type: 'video/mp4' });
  }
  throw new Error('Masyadong matagal sumagot ang fal.ai.');
}
