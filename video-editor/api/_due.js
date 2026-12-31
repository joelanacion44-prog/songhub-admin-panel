// What the server does at a set time because the app cannot do it itself: a Reel on Instagram, and the first comment under a scheduled video of YouTube. The hourly round of the 24/7 editor looks at it.
import { commentYoutube, Problem, publish } from './_social.js';
import { change, load } from './_store.js';
import { event } from './_watch.js';

const FILE = 'settings/due.json'; const MOST = 40; const WEEK = 9 * 24 * 3600e3;
const listOf = (data) => (data?.list || []).filter((e) => Date.now() - e.at < 2 * 24 * 3600e3);
export async function addDue(entry) {
  if (!Number.isFinite(entry.at) || entry.at < Date.now() || entry.at > Date.now() + WEEK) throw new Problem('Hanggang isang linggo lang puwedeng i-schedule.');
  const full = await change(FILE, (data) => { const list = listOf(data); return list.length >= MOST ? { result: true } : { data: { ...data, list: [...list, { ...entry, id: `${Date.now()}-${list.length}` }] }, result: false }; }); if (full) throw new Problem('Puno na ang mga naka-schedule. Hintayin munang lumabas ang iba.');
}
export const dueNow = async () => listOf((await load(FILE)).data);
// Each entry is taken out before it is tried, so that nothing is posted twice.
export async function dueRound(sign, now = Date.now()) {
  if (!(await dueNow()).some((e) => e.at <= now)) return; // nothing is ripe, so nothing is changed
  const mine = await change(FILE, (data) => { const list = listOf(data); const ripe = list.filter((e) => e.at <= now).slice(0, 3); return ripe.length ? { data: { ...data, list: list.filter((e) => !ripe.includes(e)) }, result: ripe } : { result: [] }; });
  for (const e of mine || []) try {
    if (e.kind === 'comment') { const { state, why } = await commentYoutube(e.video, e.text, (e.tries || 0) > 5); if (state === 'wait') await addDue({ ...e, tries: (e.tries || 0) + 1, at: now + 30 * 60e3 }); else if (state === 'bad') await event('job', `Lumabas na ang video sa YouTube, pero walang unang comment: ${why}`, 'warn'); continue; }
    const made = await publish(e.platform, { path: e.path, link: () => sign('get', e.path), title: e.title, text: e.text, draft: e.draft || '' });
    if (made.draft) { if ((e.tries || 0) < 6) await addDue({ ...e, draft: made.draft, tries: (e.tries || 0) + 1, at: now + 5 * 60e3 }); else await event('job', 'Hindi natapos ng Instagram ang naka-schedule na Reel. Tingnan ang account mo.', 'warn'); } else await event('job', `Na-post na ang naka-schedule na video sa Instagram: ${made.url}`);
  } catch (error) { console.error('Due', e.kind, error.message); await event('job', `Hindi na-post ang naka-schedule sa ${e.kind === 'comment' ? 'YouTube' : 'Instagram'}: ${error.message}`, 'warn').catch(() => {}); }
}
