// On which devices and in which cities an account is used. The person is told so before making the account; only the owner sees the list of everybody.
// The city comes from the internet address. The exact place (GPS) is only here when the person switched it on, and goes away when it is switched off.
import { change, load, Problem } from './_store.js';
import { placeOf } from './_where.js';

const FILE = 'settings/visits.json';
const DAY = 24 * 3600e3;
const KEEP = 30 * DAY;
const DEVICES = 8; // of one account
const WRITES = 100; // per day
const shape = (data) => ({ people: {}, day: '', writes: 0, ...data });
const today = () => new Date().toISOString().slice(0, 10);
export const clean = (text, most = 40) => (typeof text === 'string' ? text.replace(/[^\p{L}\p{N} ._()+/-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, most) : '');
export function readGps(given) {
  if (!given || ![given.lat, given.lon, given.within].every(Number.isFinite) || Math.abs(given.lat) > 90 || Math.abs(given.lon) > 180 || given.within < 0) return null;
  return { lat: Math.round(given.lat * 1e5) / 1e5, lon: Math.round(given.lon * 1e5) / 1e5, within: Math.min(1e6, Math.round(given.within)), at: Date.now() };
}
const fresh = (list) => (list || []).filter((v) => Date.now() - v.at < KEEP);

const told = new Map(); // what this copy of the server wrote down last
// device: what the browser says it is, e.g. "Samsung SM-A155F". Never throws: signing in goes on.
export async function visited(request, id, device, { gps = null, always = false, dev = '' } = {}) {
  const place = placeOf(request); const model = clean(device); const now = Date.now(); const key = `${id}|${place.who}|${model}|${place.ip}`;
  if (!always && now - (told.get(key) || 0) < 6 * 3600e3) return;
  if (told.size > 500) told.clear();
  told.set(key, now);
  try {
    await change(FILE, (data) => {
      const s = shape(data); const writes = s.day === today() ? s.writes : 0;
      if (writes >= WRITES) return { result: null };
      const list = fresh(s.people[id]); const same = list.find((v) => v.who === place.who && v.model === model);
      const made = { ...same, ...place, model, first: same?.first || now, at: now, n: (same?.n || 0) + 1, ...(gps && { gps }), ...(dev && { dev }) };
      return { data: { ...s, day: today(), writes: writes + 1, people: { ...s.people, [id]: [made, ...list.filter((v) => v !== same)].slice(0, DEVICES) } } };
    });
  } catch (error) { told.delete(key); console.error('Visit', error.message); }
}
export async function visitsOf() { const s = shape((await load(FILE)).data); return Object.fromEntries(Object.entries(s.people).map(([id, list]) => [id, fresh(list)])); }
export const forgetVisits = (id) => change(FILE, (data) => { const s = shape(data); if (!s.people[id]) return {}; const { [id]: gone, ...people } = s.people; return { data: { ...s, people } }; });
export async function shareGps(request, id, device, given) {
  const gps = readGps(given);
  if (!gps) throw new Problem('Hindi nabasa ang lokasyon. Subukan ulit.');
  await visited(request, id, device, { gps, always: true });
}
export const dropGps = (id) => change(FILE, (data) => { const s = shape(data); return { data: { ...s, people: { ...s.people, [id]: fresh(s.people[id]).map((v) => ({ ...v, gps: undefined })) } } }; });
