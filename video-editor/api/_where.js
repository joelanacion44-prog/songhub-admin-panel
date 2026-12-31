// Who opened the site or tried to get in, and from where. The place comes from the internet address, so it is about the city.
// The exact place (GPS) is only known when the person at that device says yes in the browser.
import { createHmac, timingSafeEqual } from 'node:crypto';
import { change, load, Problem } from './_store.js';
import { notOwner } from './_session.js';
import { later, newcomer, ringAll, whoIs } from './_watch.js';

const FILE = 'settings/places.json';
const DAY = 24 * 3600e3;
const KEEP = 30 * DAY;
const MOST = 120;
const WRITES = { open: 20, all: 60 }; // per day, so that a crowd or an attack cannot use up the storage
const shape = (data) => ({ seen: [], tell: true, day: '', writes: 0, ...data });
const PRIVATE = { headers: { 'cache-control': 'no-store' } };
const today = () => new Date().toISOString().slice(0, 10);

export const addressOf = (request) => (request.headers.get('x-real-ip') || request.headers.get('x-forwarded-for')?.split(',')[0] || '').trim().slice(0, 45);
const number = (text, most) => { const n = Number(text); return text !== null && text !== '' && Math.abs(n) <= most ? Math.round(n * 1e4) / 1e4 : null; };
export function placeOf(request) {
  const read = (name) => { try { return decodeURIComponent(request.headers.get(`x-vercel-ip-${name}`) || '').replace(/[^\p{L}\p{N} .,'-]/gu, '').slice(0, 40); } catch { return ''; } };
  const [lat, lon] = [number(request.headers.get('x-vercel-ip-latitude'), 90), number(request.headers.get('x-vercel-ip-longitude'), 180)];
  return { ip: addressOf(request), who: whoIs(request).split(', ')[0].replace('isang program', 'Isang program').slice(0, 60), city: read('city'), region: read('country-region'), country: read('country'), ...(lat !== null && lon !== null && { lat, lon }) };
}
const inWords = (p) => [p.city, p.country].filter(Boolean).join(' ') || 'hindi matukoy na lugar';

const told = new Map(); // what this copy of the server wrote down last
const full = { open: '', all: '' }; // the day on which no more is written down
// kind: open (a page was opened), wrong (wrong password), in (got in on a new device). Never throws: the work goes on.
export async function seen(request, kind, page = '', more = 1) {
  const now = Date.now();
  const place = placeOf(request);
  const key = `${kind}${place.ip}${place.who}`;
  const sort = kind === 'open' ? 'open' : 'all'; if (full[sort] === today()) return;
  if (kind === 'open' && ( now - (told.get(key) || 0) < 30 * 60e3 || now - (told.get('open') || 0) < 3e3)) return;
  if (told.size > 500) told.clear();
  told.set(key, now);
  if (kind === 'open') told.set('open', now);
  try {
    const news = await change(FILE, (data) => {
      const s = shape(data);
      const writes = s.day === today() ? s.writes : 0;
      if (writes >= WRITES[sort]) { full[sort] = today(); return { result: null }; }
      const known = s.seen.some((e) => e.ip === place.ip && e.who === place.who);
      const same = s.seen.find((e) => e.kind === kind && e.ip === place.ip && e.who === place.who && now - e.at < DAY);
      const made = { ...same, ...place, kind, page, first: same?.first || now, at: now, n: (same?.n || 0) + more };
      const list = [made, ...s.seen.filter((e) => e !== same && now - e.at < KEEP)].slice(0, MOST);
      return { data: { ...s, seen: list, day: today(), writes: writes + 1 }, result: { tell: s.tell && kind === 'open' && !known } };
    });
    if (news?.tell) await ringAll({ title: 'May nagbukas ng site', text: `${place.who}, ${inWords(place)}. Tingnan ang mapa sa Security.`, level: 'warn', tag: 'open' });
  } catch (error) { console.error('Place', kind, error.message); }
}

/* ---------- GPS, only with a yes ---------- */

const COOKIE = '__Host-place';
const mark = (request, until) => createHmac('sha256', process.env.EDITOR_PASSWORD.trim()).update(`place-1.${addressOf(request)}.${until}`).digest('base64url');
export function sharedPlace(request) {
  const [until = '', sign = ''] = ((request.headers.get('cookie') || '').split(/;\s*/).find((c) => c.startsWith(`${COOKIE}=`))?.slice(COOKIE.length + 1) || '').split('.');
  const right = Buffer.from(mark(request, until));
  return Number(until) > Date.now() && right.length === Buffer.from(sign).length && timingSafeEqual(right, Buffer.from(sign));
}

// Anyone may send these two; they only add to the list.
export const placeOutside = {
  siteOpen({ page }, request) {
    const own = /^(same-origin|none)$/.test(request.headers.get('sec-fetch-site') || 'same-origin');
    // A device that already got in with the password is the owner's.
    if (own && newcomer(request)) later(seen(request, 'open', String(page ?? '').replace(/[^\w-]/g, '').slice(0, 20)));
    return new Response(null, { status: 204, headers: { 'cache-control': 'no-store' } });
  },
  async placeShare({ lat, lon, within }, request) {
    if (![lat, lon, within].every(Number.isFinite) || Math.abs(lat) > 90 || Math.abs(lon) > 180 || within < 0) throw new Problem('Hindi nabasa ang lokasyon. Subukan ulit.');
    const until = Date.now() + 15 * 60e3;
    if (!sharedPlace(request)) { // one time per quarter of an hour
      const place = placeOf(request);
      const gps = { lat: Math.round(lat * 1e5) / 1e5, lon: Math.round(lon * 1e5) / 1e5, within: Math.min(1e6, Math.round(within)), at: Date.now() };
      const kept = await change(FILE, (data) => {
        const s = shape(data);
        const writes = s.day === today() ? s.writes : 0;
        if (writes >= WRITES.all) return { result: false };
        const same = s.seen.find((e) => e.kind === 'wrong' && e.ip === place.ip && e.who === place.who) || { ...place, kind: 'wrong', page: '', first: gps.at, n: 1 };
        return { data: { ...s, day: today(), writes: writes + 1, seen: [{ ...same, at: gps.at, gps }, ...s.seen.filter((e) => e !== same)].slice(0, MOST) }, result: true };
      });
      if (!kept) throw new Problem('Sobra na ang subok ngayong araw. Bukas na ulit.');
      later(ringAll({ title: 'May GPS ang nagkamali ng password', text: `${place.who}, ${inWords(place)}. Nasa mapa ng Security ang eksaktong lugar.`, level: 'warn', tag: 'gps' }));
    }
    return new Response('{}', { headers: { 'content-type': 'application/json', 'cache-control': 'no-store', 'set-cookie': `${COOKIE}=${until}.${mark(request, until)}; Path=/; Max-Age=900; HttpOnly; Secure; SameSite=Strict` } });
  },
};

const shown = (data, request) => { const s = shape(data); return Response.json({ tell: s.tell, here: placeOf(request), seen: s.seen.filter((e) => Date.now() - e.at < KEEP) }, PRIVATE); };
export const placeActions = {
  async placeState(_, request) { return await notOwner(request) || shown((await load(FILE)).data, request); },
  async placeTell({ on }, request) { return await notOwner(request) || shown(await change(FILE, (data) => { const next = { ...shape(data), tell: on === true }; return { data: next, result: next }; }), request); },
  async placeClear(_, request) { return await notOwner(request) || shown(await change(FILE, (data) => { const next = { ...shape(data), seen: [] }; return { data: next, result: next }; }), request); },
};
