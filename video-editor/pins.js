// What the home page of the owner and the Control page share: words about devices and places, and the pins of the map.
export const make = (tag, text = '', className = '') => Object.assign(document.createElement(tag), { textContent: text, className });
export const key = (text, act, className = '') => { const b = Object.assign(make('button', text, className), { type: 'button' }); b.addEventListener('click', () => act(b)); return b; };
const nation = new Intl.DisplayNames(['fil'], { type: 'region' });
export const country = (code) => { try { return code ? nation.of(code) : ''; } catch { return code; } };
export const when = (t) => new Date(t).toLocaleString('fil-PH', { dateStyle: 'medium', timeStyle: 'short' });
export const cityOf = (d) => [d.city, country(d.country)].filter(Boolean).join(', ') || 'Hindi matukoy ang lugar';
export const deviceOf = (d) => [d.model, d.who].filter(Boolean).join(', ');
export const spotOf = (d) => d.gps || (Number.isFinite(d.lat) && Number.isFinite(d.lon) ? d : null);
export const PAGES = { home: 'Home', chat: 'AI chat', live: 'Live editor', photo: 'Photo editor', office: 'Mga bot', nodes: 'Nodes', box: '24/7', inbox: 'Inbox', security: 'Security', profile: 'Profile', settings: 'Settings', setup: 'Setup', projects: 'Mga project', record: 'Mag-record', control: 'Control' };
export const mapsLink = (s) => Object.assign(make('a', 'Google Maps', 'button'), { href: `https://www.google.com/maps/search/?api=1&query=${s.lat},${s.lon}`, target: '_blank', rel: 'noopener noreferrer' });
const RANK = { live: 5, gps: 4, wrong: 3, user: 2, in: 1, open: 0 };
// list: devices with { tone, name, what }; several in one city are one pin.
export function pinsOf(list) {
  const pins = new Map();
  for (const d of list) { const s = spotOf(d); if (!s) continue; const id = `${s.lat.toFixed(d.gps ? 3 : 1)}|${s.lon.toFixed(d.gps ? 3 : 1)}`; const pin = pins.get(id) || { lat: s.lat, lon: s.lon, list: [], tone: d.tone }; pin.list.push(d); if (RANK[d.tone] > RANK[pin.tone]) pin.tone = d.tone; pins.set(id, pin); }
  return [...pins.values()].map((p) => { const names = [...new Set(p.list.filter((d) => d.name).map((d) => d.name))]; const city = p.list[0].city || country(p.list[0].country) || 'Hindi matukoy'; return { ...p, n: p.list.length, title: names.length === 1 ? `${names[0]}, ${city}` : names.length ? `${names.length} user, ${city}` : `${city}${p.list.length > 1 ? ` (${p.list.length})` : ''}` }; });
}
// A password that is easy to read out and hard to guess.
export function newPassword() {
  const letters = 'abcdefghjkmnpqrstuvwxyz23456789'; const n = crypto.getRandomValues(new Uint32Array(12));
  return [0, 4, 8].map((i) => [...n.slice(i, i + 4)].map((x) => letters[x % letters.length]).join('')).join('-');
}
export const invitation = (name, id, password) => `Kumusta ${name}! Ito ang account mo sa Eksena.\n${location.origin}\nUser ID: ${id}\nPassword: ${password}\nPagkapasok mo, palitan ang password sa Profile.`;
