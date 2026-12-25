// Somebody with an account finished something: the owner gets its name, its length and a small picture. The file itself is not sent.
import { askBox } from './publish.js';

const small = (source, w, h) => { const k = Math.min(1, 320 / Math.max(w, h)); const c = Object.assign(document.createElement('canvas'), { width: Math.max(2, Math.round(w * k)), height: Math.max(2, Math.round(h * k)) }); const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(source, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', 0.6); };
async function look(blob) {
  if (blob.type.startsWith('image/')) { const map = await createImageBitmap(blob); return { picture: small(map, map.width, map.height), seconds: 0 }; }
  const url = URL.createObjectURL(blob); const video = Object.assign(document.createElement('video'), { muted: true, playsInline: true, preload: 'auto', src: url });
  const when = (name) => new Promise((done, stop) => { video.addEventListener(name, done, { once: true }); video.addEventListener('error', () => stop(new Error('video')), { once: true }); setTimeout(() => stop(new Error('slow')), 12e3); });
  try { await when('loadeddata'); const seconds = Number.isFinite(video.duration) ? video.duration : 0; const there = when('seeked'); video.currentTime = Math.min(1.5, seconds / 3); await there; return { picture: small(video, video.videoWidth, video.videoHeight), seconds }; } finally { video.removeAttribute('src'); video.load(); URL.revokeObjectURL(url); }
}
let last = '';
export async function tellEdit(blob, name, where) {
  if (window.top !== window || document.documentElement.dataset.role !== 'person' || last === `${name}${blob.size}`) return;
  last = `${name}${blob.size}`;
  try { const { picture, seconds } = await look(blob).catch(() => ({ picture: '', seconds: 0 })); await askBox({ action: 'personEdit', name: name.replace(/\.\w+$/, ''), where, seconds, picture }); } catch (error) { console.warn('Edit not told', error); }
}
