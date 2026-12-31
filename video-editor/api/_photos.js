// The small pictures of the accounts, in a file of their own, so that signing in stays quick. Encrypted like the rest.
import { change, load, Problem } from './_store.js';

const FILE = 'settings/photos.json';
const LARGEST = 28e3; // characters
const LOOKS = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/;
// The covers are pictures of the site itself; only the name is kept.
const COVERS = ['f6', 'f5', 'f4', 'f3', 'f2b', 'f1b', 'park'];
export function goodCover(cover) { if (!COVERS.includes(cover)) throw new Problem('Pumili ng cover sa listahan.'); return cover; }
export const goodAbout = (about) => String(about).normalize('NFC').replace(/[\p{Cc}<>]/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, 160);
export const photoOf = async (id) => (await load(FILE)).data?.[id] || '';
// photo: a small picture as text, or '' to take it away.
export async function setPhoto(id, photo) {
  if (photo && (typeof photo !== 'string' || photo.length > LARGEST || !LOOKS.test(photo))) throw new Problem('Hindi tama ang larawan. Pumili ng iba.');
  await change(FILE, (data) => { const all = { ...data }; if (!photo && !all[id]) return {}; if (photo) all[id] = photo; else delete all[id]; return { data: all }; });
}
// The picture of a Google account is copied once, so that nobody who looks at a profile is told to Google.
export async function googlePhoto(address) {
  try {
    const url = new URL(address); if (url.protocol !== 'https:' || !/^lh\d\.googleusercontent\.com$/.test(url.hostname)) return '';
    const got = await fetch(url, { redirect: 'error', signal: AbortSignal.timeout(5000) }); const type = (got.headers.get('content-type') || '').split(';')[0];
    if (!got.ok || Number(got.headers.get('content-length')) > 20e3) return '';
    const photo = `data:${type};base64,${Buffer.from(await got.arrayBuffer()).toString('base64')}`; return photo.length <= LARGEST && LOOKS.test(photo) ? photo : '';
  } catch { return ''; }
}
