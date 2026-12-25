// Who may not come in: blocked internet addresses, a closed site, and copies of this site. The owner is never kept out by any of it.
import { createHash } from 'node:crypto';
import { isOwner, notOwner, readOwner } from './_session.js';
import { change, load, Problem } from './_store.js';
import { event, later } from './_watch.js';
import { addressOf, placeOf } from './_where.js';

const FILE = 'settings/block.json';
const DAY = 24 * 3600e3;
const MOST = 200;
const EMPTY = { blocks: [], auto: true, approve: true, closed: false, home: [] }; // block: { net, city, country, who, why, by, at, until }; home: where the owner was signed in
const shape = (data) => ({ ...EMPTY, ...data });
let kept = null; // { data, at }

// One household has one IPv4 address, but a whole range of IPv6 ones.
export function netOf(ip) {
  const text = String(ip || '').trim().toLowerCase().replace(/^::ffff:(?=\d+\.)/, '');
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(text)) return text;
  if (!/^[0-9a-f:]{2,39}$/.test(text) || !text.includes(':')) return '';
  const [head, tail] = text.split('::'); const a = head ? head.split(':') : []; const b = tail ? tail.split(':') : [];
  const all = tail === undefined ? a : [...a, ...Array(Math.max(0, 8 - a.length - b.length)).fill('0'), ...b];
  return `${all.slice(0, 4).map((g) => g.replace(/^0+(?=.)/, '')).join(':')}::/64`;
}
// The computers of Anthropic: the 24/7 worker and the connector come from here (platform.claude.com, IP addresses).
export const isClaude = (ip) => { const [a, b, c] = String(ip || '').split('.').map(Number); return (a === 160 && b === 79 && c >= 104 && c <= 111) || (a === 153 && b === 61 && c >= 208 && c <= 223); };

export async function rules(fresh = false) {
  if (!process.env.BLOB_READ_WRITE_TOKEN) return EMPTY;
  if (!kept || fresh || Date.now() - kept.at > 20e3) {
    try { kept = { data: shape((await load(FILE)).data), at: Date.now() }; } catch (error) { console.error('Blocks unknown', error.message); if (!kept) return EMPTY; }
  }
  return kept.data;
}
async function alter(work) {
  const data = await change(FILE, (saved) => { const now = shape(saved); const next = { ...now, ...work({ ...now, blocks: now.blocks.filter((b) => !b.until || b.until > Date.now()) }) }; return { data: next, result: next }; });
  kept = { data, at: Date.now() };
  return data;
}
const hit = (s, net) => net && s.blocks.find((b) => b.net === net && (!b.until || b.until > Date.now()));

// Somebody who copies the pages and the server to a project of their own gets an error instead of a site.
export const ours = () => !process.env.VERCEL_PROJECT_ID || createHash('sha256').update(process.env.VERCEL_PROJECT_ID).digest('hex').startsWith('23d5417d763e39bb2896');
const no = (status, error, how) => Response.json({ error, blocked: how }, { status, headers: { 'x-blocked': how, 'cache-control': 'no-store' } });
const FREE = new Set(['siteHere', 'siteOpen', 'ownerState', 'ownerGo', 'ownerKey', 'ownerIn', 'ownerCode', 'ownerOut']); // the ways in of the owner
// An answer that refuses, or null. bearer: the cloud computer with the right password, which a closed site still lets work.
export async function gate(request, { action = '', bearer = false } = {}) {
  if (!ours()) return no(503, 'Kopya lang ito ng site, kaya hindi ito gumagana.', 'copy');
  if (FREE.has(action)) return null;
  const s = await rules();
  if (!s.closed && !s.blocks.length) return null;
  const block = hit(s, netOf(addressOf(request)));
  if (!block && (!s.closed || bearer || action === 'ownerLogin')) return null;
  if (isOwner(request, await readOwner().catch(() => null))) return null;
  return block ? no(403, 'Naka-block ang internet na ito sa site. Makipag-usap sa may-ari kung mali ito.', 'block') : no(403, 'Sarado muna ang site. Bumalik ka mamaya.', 'closed');
}
export async function stateFor(request) {
  if (!ours()) return 'copy';
  const s = await rules();
  return hit(s, netOf(addressOf(request))) ? 'block' : s.closed ? 'closed' : '';
}
// After too many wrong passwords: a day, and never the place where the owner is.
export async function autoBlock(request) {
  try {
    const s = await rules(true); const place = placeOf(request); const net = netOf(place.ip);
    if (!s.auto || !net || hit(s, net) || s.home.some((h) => h.net === net) || isClaude(place.ip)) return;
    await alter((now) => ({ blocks: [{ net, city: place.city, country: place.country, who: place.who, why: 'Nanghula ng password', by: 'auto', at: Date.now(), until: Date.now() + DAY }, ...now.blocks].slice(0, MOST) }));
    await event('auto-block', `Kusang na-block nang 24 oras ang nanghuhula ng password: ${place.who}, ${place.city || place.country || 'hindi alam ang lugar'}`, 'alarm');
  } catch (error) { console.error('Auto block', error.message); }
}

/* ---------- for the owner ---------- */

const PRIVATE = { headers: { 'cache-control': 'no-store' } };
const shown = (s, request) => Response.json({ auto: s.auto, approve: s.approve, closed: s.closed, here: netOf(addressOf(request)), blocks: s.blocks.filter((b) => !b.until || b.until > Date.now()) }, PRIVATE);
const words = (text, most = 60) => (typeof text === 'string' ? text.replace(/[^\p{L}\p{N} .,()/+-]/gu, '').slice(0, most) : '');
const TELLS = {
  auto: ['Kusa nang iba-block ang nanghuhula ng password', 'Hindi na kusang iba-block ang nanghuhula ng password'],
  approve: ['Kailangan na ng pagpayag mo ang bawat bagong device', 'Hindi na kailangan ng pagpayag mo ang bagong device'],
  closed: ['Isinara mo ang site. Ikaw lang ang makakapasok', 'Binuksan mo ulit ang site'],
};
export const blockActions = {
  async defense(_, request) {
    const refused = await notOwner(request); if (refused) return refused;
    let s = await rules(true); const net = netOf(addressOf(request)); const home = s.home.find((h) => h.net === net);
    if (net && (!home || Date.now() - home.at > 7 * DAY)) s = await alter((now) => ({ home: [{ net, at: Date.now() }, ...now.home.filter((h) => h.net !== net && Date.now() - h.at < 30 * DAY)].slice(0, 6) }));
    return shown(s, request);
  },
  async defenseSet({ what, on }, request) {
    const refused = await notOwner(request); if (refused) return refused;
    if (!Object.hasOwn(TELLS, what)) throw new Problem('Hindi tama ang hiling.');
    if (what === 'closed' && on === true && !isOwner(request, await readOwner(true))) throw new Problem('Mag-sign in muna bilang may-ari sa Profile, para hindi mo masarhan ang sarili mo.');
    const s = await alter(() => ({ [what]: on === true }));
    later(event(`defense-${what}`, TELLS[what][on === true ? 0 : 1], 'warn'));
    return shown(s, request);
  },
  async blockAdd({ ip, days = 0, city, country, who }, request) {
    const refused = await notOwner(request); if (refused) return refused;
    const net = netOf(ip);
    if (!net) throw new Problem('Hindi alam ang internet address nito, kaya hindi ma-block.');
    if (net === netOf(addressOf(request))) throw new Problem('Ito mismo ang internet na gamit mo ngayon. Kapag bi-nlock ito, pati ibang device mo sa bahay ay hindi makakapasok.');
    const long = [1, 7, 30].includes(Number(days)) ? Number(days) : 0;
    const s = await alter((now) => {
      if (now.blocks.length >= MOST && !now.blocks.some((b) => b.net === net)) throw new Problem('Puno na ang listahan ng naka-block. Mag-unblock muna ng ilan.');
      return { blocks: [{ net, city: words(city), country: words(country, 3), who: words(who), why: 'Ikaw ang nag-block', by: 'owner', at: Date.now(), until: long ? Date.now() + long * DAY : 0 }, ...now.blocks.filter((b) => b.net !== net)] };
    });
    later(event('block', `Bi-nlock mo ang ${words(who) || 'isang device'}${city ? `, ${words(city)}` : ''}`, 'info'));
    return shown(s, request);
  },
  async blockDrop({ net }, request) {
    const refused = await notOwner(request); if (refused) return refused;
    const s = await alter((now) => ({ blocks: now.blocks.filter((b) => b.net !== net) }));
    later(event('unblock', 'May in-unblock kang internet address', 'info'));
    return shown(s, request);
  },
};
