// Videos that the owner has given to Claude to post, one entry for each app. Claude takes them through the connector (_mcp.js) and says what became of them.
import { randomBytes } from 'node:crypto';
import { Problem } from './_social.js';
import { change, load } from './_store.js';

const FILE = 'settings/claude.json';
const MOST = 40;
export const APPS = { youtube: 'YouTube', facebook: 'Facebook', instagram: 'Instagram', tiktok: 'TikTok', linkedin: 'LinkedIn' };
const WEEK = 7 * 24 * 3600e3;
const fresh = (data) => (data?.list || []).filter((e) => Date.now() - e.at < WEEK);

// "YouTube at TikTok" -> ['youtube', 'tiktok']
export function appsOf(where) {
  const words = String(where).split(/,|&|\bat\b|\band\b/i).map((w) => w.toLowerCase().replace(/[^a-z]/g, '')).filter(Boolean);
  const wrong = words.find((w) => !Object.hasOwn(APPS, w));
  if (!words.length || wrong) throw new Problem(`Hindi kayang i-post ni Claude ang video sa ${wrong || 'blangkong app'}. Pumili sa ${Object.values(APPS).join(', ')}.`);
  return [...new Set(words)];
}
// at: { post } or { job, file }, the place of the video.
export async function give({ where, title, text = '', privacy = 'public', at }) {
  if (typeof title !== 'string' || !title.trim()) throw new Problem('Isulat muna ang title ng video.');
  const apps = appsOf(where);
  const made = apps.map((app) => ({ id: randomBytes(9).toString('hex'), at: Date.now(), app, title: title.trim().slice(0, 100), text: String(text).slice(0, 5000), privacy: ['public', 'unlisted', 'private'].includes(privacy) ? privacy : 'public', place: at, state: 'waiting' }));
  const full = await change(FILE, (data) => {
    const list = fresh(data);
    return list.length + made.length > MOST ? { result: true } : { data: { list: [...list, ...made] }, result: false };
  });
  if (full) throw new Problem('Puno na ang pila ni Claude. Burahin muna ang mga tapos na sa 24/7 page.');
  return apps;
}
const show = ({ id, at, app, title, state, taken = 0, url = '', why = '' }) => ({ id, at, app: APPS[app], title, state, taken, url, why });
export const given = async () => fresh((await load(FILE)).data).map(show).reverse();
const edit = (id, work) => change(FILE, (data) => {
  const list = fresh(data);
  const i = list.findIndex((e) => e.id === id);
  const next = i >= 0 && work(list[i]);
  if (next === false) return { result: false };
  return { data: { list: next ? list.with(i, next) : list.filter((_, n) => n !== i) }, result: true };
});
export const drop = (id) => edit(id, () => null);
export const again = (id) => edit(id, (e) => (e.state === 'waiting' || e.state === 'posted' ? false : { ...e, state: 'waiting', why: '', taken: 0 }));

// Each entry is handed out once, so that nothing is posted twice when two chats ask, or when one stops halfway.
export const take = () => change(FILE, (data) => {
  const list = fresh(data);
  const mine = list.filter((e) => e.state === 'waiting');
  return mine.length ? { data: { list: list.map((e) => (e.state === 'waiting' ? { ...e, state: 'taken', taken: Date.now() } : e)) }, result: mine } : { result: [] };
});
export const report = (id, { url = '', problem = '' }) => edit(id, (e) => (e.state === 'taken' ? { ...e, state: problem ? 'missed' : 'posted', url: /^https:\/\//.test(url) ? url : '', why: problem.slice(0, 300) } : false));
