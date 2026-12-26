// Videos that the owner has given to Claude to post, one entry for each app. Claude takes them through the connector (_mcp.js) and says what became of them.
import { randomBytes } from 'node:crypto';
import { Problem } from './_social.js';
import { change, load } from './_store.js';
import { cleanTags } from '../tag-words.js';

const FILE = 'settings/claude.json';
const MOST = 40;
export const APPS = { youtube: 'YouTube', facebook: 'Facebook', instagram: 'Instagram', tiktok: 'TikTok', linkedin: 'LinkedIn' };
const PRIVACY = ['public', 'unlisted', 'private'];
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
export async function give({ where, title, text = '', privacy = 'public', tags = '', at }) {
  if (typeof title !== 'string' || !title.trim()) throw new Problem('Isulat muna ang title ng video.');
  const apps = appsOf(where);
  const made = apps.map((app) => ({ id: randomBytes(9).toString('hex'), at: Date.now(), app, title: title.trim().slice(0, 100), text: String(text).slice(0, 5000), privacy: PRIVACY.includes(privacy) ? privacy : 'public', ...(app === 'youtube' && cleanTags(tags).length && { tags: cleanTags(tags) }), place: at, state: 'waiting' }));
  const full = await change(FILE, (data) => {
    const list = fresh(data);
    return list.length + made.length > MOST ? { result: true } : { data: { ...data, list: [...list, ...made] }, result: false };
  });
  if (full) throw new Problem('Puno na ang pila ni Claude. Burahin muna ang mga tapos na sa 24/7 page.');
  return apps;
}
// Why Claude may not have an entry yet: '' when he may. A Google account can hold several channels, so YouTube waits until the owner has written which one.
const held = (e, data) => (data.paused ? 'paused' : e.app === 'youtube' && !data.channel ? 'channel' : e.due > Date.now() ? 'due' : '');
const show = (data) => ({ id, at, app, title, text, privacy, state, taken = 0, due = 0, url = '', why = '' }) => ({ id, at, app: APPS[app], title, text, privacy, state, taken, due, url, why, held: state === 'waiting' ? held({ app, due }, data) : '' });
export async function given() {
  const data = (await load(FILE)).data || {};
  return { given: fresh(data).map(show(data)).reverse(), paused: data.paused === true, channel: data.channel || '' };
}
export const rules = ({ paused, channel }) => change(FILE, (data) => ({
  data: { ...data, list: fresh(data), paused: paused === true, channel: typeof channel === 'string' ? channel.trim().slice(0, 100) : data?.channel || '' },
}));
const edit = (id, work) => change(FILE, (data) => {
  const list = fresh(data);
  const i = list.findIndex((e) => e.id === id);
  const next = i >= 0 && work(list[i]);
  if (next === false) return { result: false };
  return { data: { ...data, list: next ? list.with(i, next) : list.filter((_, n) => n !== i) }, result: true };
});
export const drop = (id) => edit(id, () => null);
export const again = (id) => edit(id, (e) => (e.state === 'waiting' || e.state === 'posted' ? false : { ...e, state: 'waiting', why: '', taken: 0 }));
// due: a time in milliseconds, or 0 for as soon as possible. The video itself is kept for two days (from a page) or seven (24/7).
export function rewrite(id, { title, text, privacy, due }) {
  if (typeof title !== 'string' || !title.trim()) throw new Problem('Isulat muna ang title ng video.');
  if (!Number.isFinite(due) || due < 0) throw new Problem('Hindi tama ang oras.');
  return edit(id, (e) => {
    if (e.state !== 'waiting') return false;
    const last = e.at + (e.place.post ? 2 : 7) * 24 * 3600e3 - 2 * 3600e3;
    if (due > last) throw new Problem(`Hanggang ${new Date(last).toLocaleString('fil-PH', { timeZone: 'Asia/Manila', month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit' })} lang puwedeng i-schedule, dahil nabubura ang video pagkatapos.`);
    return { ...e, title: title.trim().slice(0, 100), text: String(text ?? '').slice(0, 5000), privacy: PRIVACY.includes(privacy) ? privacy : 'public', due };
  });
}

// Each entry is handed out once, so that nothing is posted twice when two chats ask, or when one stops halfway.
export const take = () => change(FILE, (data) => {
  const list = fresh(data);
  const waiting = list.filter((e) => e.state === 'waiting');
  const mine = waiting.filter((e) => !held(e, data));
  const result = { mine: mine.map((e) => (e.app === 'youtube' ? { ...e, channel: data.channel } : e)), held: waiting.length - mine.length };
  return mine.length ? { data: { ...data, list: list.map((e) => (mine.includes(e) ? { ...e, state: 'taken', taken: Date.now() } : e)) }, result } : { result };
});
export const report = (id, { url = '', problem = '' }) => edit(id, (e) => (e.state === 'taken' ? { ...e, state: problem ? 'missed' : 'posted', url: /^https:\/\//.test(url) ? url : '', why: problem.slice(0, 300) } : false));
