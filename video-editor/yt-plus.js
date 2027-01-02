// More of the YouTube page: rooms, the way to earning, how each video started, the rhythm of the uploads, the best hour, and a picture of the report.
import { key, make } from './pins.js';
import { barList, brief, manyLines, whole } from './yt-charts.js';

const HOUR = 3600e3; const DAY = 24 * HOUR; const MANILA = 8 * HOUR;
export const ROOMS = [['buod', 'Buod'], ['flop', 'Flop report'], ['bantay', 'Bantay'], ['pumatok', 'Ano ang pumatok'], ['video', 'Mga video'], ['tao', 'Mga nanood'], ['kita', 'Layunin at kita'], ['lahat', 'Lahat']];
const ROOM = 'yt-room'; let room = ROOMS.some(([id]) => id === localStorage.getItem(ROOM)) ? localStorage.getItem(ROOM) : 'buod'; if (location.hash === '#flop') room = 'flop'; { const asked = location.hash.match(/^#room=(\w+)$/)?.[1]; if (ROOMS.some(([id]) => id === asked)) room = asked; }
export function goRoom(id) { document.querySelector(`#ytRooms [data-id="${id}"]`)?.click(); document.getElementById('ytRooms')?.scrollIntoView({ block: 'start' }); }
addEventListener('hashchange', () => { if (/^#room=\w+$/.test(location.hash)) location.reload(); }); // from the app, while this page is open
// Shows one room; every card says to which it belongs (data-room).
export function rooms(nav, body, tiles) {
  const show = () => { for (const b of nav.children) b.setAttribute('aria-pressed', String(b.dataset.id === room)); for (const c of body.children) c.classList.toggle('away', room !== 'lahat' && Boolean(c.dataset.room) && c.dataset.room !== room); tiles.classList.toggle('away', !['buod', 'lahat'].includes(room)); };
  if (!nav.children.length) nav.append(...ROOMS.map(([id, t]) => { const b = key(t, () => { room = id; localStorage.setItem(ROOM, id); show(); }); b.dataset.id = id; return b; })); show();
}

/* ---------- the way to earning ---------- */

// The rules of the YouTube Partner Program as YouTube tells them: https://support.google.com/youtube/answer/12843009. From 1 February 2027 a new channel needs twice as much for the ads.
export const NEW_RULES = Date.parse('2027-02-01T00:00:00Z');
export const tiers = (now) => [
  { id: 'fan', name: 'Unang hakbang: Super Thanks, membership at Shopping', subs: 500, views: 3e6, hours: 3000, uploads: 3 },
  { id: 'ads', name: 'Buong kita: ads sa mga video', subs: 1000, views: now >= NEW_RULES ? 20e6 : 10e6, hours: now >= NEW_RULES ? 8000 : 4000, uploads: 0 },
];
export function earnPart(data, card) {
  const y = data.ypp; if (!y || y.views === null) return null; const subs = data.channel.subs || 0; const uploads = data.videos.filter((v) => v.privacy === 'public' && data.read - Date.parse(v.at) < 90 * DAY).length; const all = make('div', '', 'yt-tiers');
  const line = (name, have, want) => { const part = Math.min(100, (have / want) * 100); const d = make('div', '', 'yt-tier-line'); const bar = make('div', '', 'yt-goal'); const i = make('i'); i.style.setProperty('--long', `${Math.max(have > 0 ? 0.5 : 0, part)}%`); bar.append(i); d.append(make('span', name), make('b', `${whole(have)} ng ${brief(want)}`), bar); return d; };
  for (const t of tiers(Math.max(data.read, NEW_RULES))) { const s = make('section'); s.append(make('h4', t.name), line('Subscribers', subs, t.subs), line('Shorts views na hindi agad nag-swipe, huling 90 araw', y.views, t.views), line('o oras ng panonood ng mahahabang video, huling 1 taon', y.hours, t.hours)); if (t.uploads) s.append(line('Public na upload, huling 90 araw', uploads, t.uploads)); const done = subs >= t.subs && (y.views >= t.views || y.hours >= t.hours) && uploads >= t.uploads; s.append(make('p', done ? 'Abot na ang bilang. Mag-apply sa YouTube Studio, sa Earn.' : `Kailangan ang subscribers at ALINMAN sa views o oras.${t.uploads ? ' Kailangan din ang mga upload.' : ''}`, 'yt-about')); all.append(s); }
  const from = make('p', '', 'yt-about'); from.append(data.read < NEW_RULES ? 'Ito ang patakaran ng YouTube simula Pebrero 1, 2027 para sa mga bagong mag-a-apply sa ads. ' : 'Ayon sa patakaran ng YouTube mula Pebrero 1, 2027. ', Object.assign(make('a', 'Basahin sa YouTube'), { href: 'https://support.google.com/youtube/answer/12843009', target: '_blank', rel: 'noopener noreferrer' }), y.rough ? '. Tantiya lang ang bilang, dahil hindi hinati ng YouTube ang Shorts at mahahabang video.' : '. Tantiya ito. Nasa Earn ng YouTube Studio ang opisyal na bilang.');
  const c = card('Gaano pa kalayo ang kita?', 'Dapat ding walang strike, sumusunod sa patakaran, at sarili at hindi paulit-ulit ang mga video.', all, from); c.classList.add('wide'); return c;
}

/* ---------- how each video started ---------- */

// Views added up from the day of the upload. rows: [{ day, views }]; last: the last day the reports know. Pure.
export function startOfVideo(rows, first, last, most = 7) { const out = []; let sum = 0; for (let i = 0; i < most; i++) { const day = new Date(Date.parse(`${first}T00:00:00Z`) + i * DAY).toISOString().slice(0, 10); if (day > last) break; sum += rows.find((r) => r.day === day)?.views || 0; out.push(sum); } return out; }
export function startsPart(data, card) {
  const last = data.parts.days?.findLast((d) => d.views > 0)?.day || ''; const list = (data.starts || []).map((s) => { const v = data.videos.find((x) => x.id === s.id); return v && s.rows?.length ? { v, points: startOfVideo(s.rows, s.rows[0].day, last > s.rows.at(-1).day ? last : s.rows.at(-1).day) } : null; }).filter((x) => x?.points.length); if (list.length < 2) return null;
  const best = [...list].sort((a, b) => b.points.at(-1) - a.points.at(-1)).slice(0, 3); const t = make('table'); const cell = (x, i) => (x.points[i] === undefined ? '–' : whole(x.points[i])); t.append(...[['Video', 'Unang araw', '3 araw', '7 araw'], ...list.map((x) => [x.v.title, cell(x, 0), cell(x, 2), cell(x, 6)])].map((r, i) => { const tr = make('tr'); tr.append(...r.map((c, k) => make(i && k ? 'td' : 'th', c))); return tr; })); const wrap = make('div', '', 'yt-scroll'); wrap.append(t);
  const c = card('Simula ng bawat video', 'Kabuuang views mula sa unang araw. Ang linyang patag agad ay tinigilan na ng YouTube.', manyLines([0, 1, 2, 3, 4, 5, 6], best.map((x) => ({ name: x.v.title.slice(0, 34), points: x.points })), { name: 'Views ng mga video sa unang pitong araw', tick: (d) => `Araw ${d + 1}`, form: (v) => (v === undefined ? 'wala pa' : brief(v)), fixed: 10 }), wrap); c.classList.add('wide', 'yt-out'); return c;
}

/* ---------- the rhythm ---------- */

const dayIn = (t) => Math.floor((t + MANILA) / DAY); // the number of the day in the Philippines
export function rhythm(times, now) { const today = dayIn(now); const days = times.map(dayIn); const weeks = [0, 1, 2, 3].map((w) => days.filter((d) => today - d >= w * 7 && today - d < (w + 1) * 7).length); let row = 0; for (let d = days.includes(today) ? today : today - 1; days.includes(d); d--) row++; return { week: weeks[0], before: weeks[1], usual: Math.round((weeks.reduce((a, b) => a + b, 0) / 4) * 10) / 10, row, since: days.length ? today - Math.max(...days) : null }; }
export function rhythmPart(data, card) {
  const times = data.videos.filter((v) => v.privacy === 'public').map((v) => Date.parse(v.at)); const r = rhythm(times, data.read); const today = dayIn(data.read); const start = today - ((today + 4) % 7) - 11 * 7; const grid = make('div', '', 'yt-cal'); grid.setAttribute('role', 'img'); grid.setAttribute('aria-label', `Mga upload sa huling 12 linggo. ${r.week} ngayong linggo.`);
  for (let d = start; d <= today; d++) { const n = times.filter((t) => dayIn(t) === d).length; const c = make('i', '', n ? `n${Math.min(3, n)}` : ''); c.title = `${new Date(d * DAY).toLocaleDateString('fil-PH', { month: 'short', day: 'numeric', timeZone: 'UTC' })}: ${n} upload`; grid.append(c); }
  const say = r.since === null ? 'Wala ka pang public na video.' : r.week >= 3 ? `${r.week} upload sa huling 7 araw. Ituloy ang ganitong bilis.` : `${r.week} upload sa huling 7 araw. Dagdagan ng ${3 - r.week} para umabot sa 3 bawat linggo.`;
  return card('Sipag sa pag-upload', 'Bawat kahon ay isang araw, huling 12 linggo. Mas maliwanag, mas maraming upload.', grid, make('p', say, 'yt-subs'), make('p', r.since === null ? '' : `Karaniwan: ${r.usual} bawat linggo. Huling upload: ${r.since === 0 ? 'ngayong araw' : `${r.since} araw na`}.${r.row > 1 ? ` ${r.row} araw nang sunod-sunod.` : ''}`, 'yt-about'));
}

/* ---------- the best hour ---------- */

// How many views come in each hour of the day in the Philippines, from the hourly counter. null: less than three days were counted. Pure.
export function byHour(points) {
  const p = [...points].sort((a, b) => a.t - b.t); if (p.length < 3 || p.at(-1).t - p[0].t < 70 * HOUR) return null; const sum = Array(24).fill(0); const times = Array(24).fill(0);
  for (let i = 1; i < p.length; i++) { const long = (p[i].t - p[i - 1].t) / HOUR; if (long <= 0) continue; const gain = Object.entries(p[i].v).reduce((n, [id, v]) => n + (p[i - 1].v[id] === undefined ? 0 : Math.max(0, v - p[i - 1].v[id])), 0); const steps = Math.max(1, Math.round(long)); for (let k = 0; k < steps; k++) { const h = Math.floor(((p[i - 1].t + (k + 0.5) * (long / steps) * HOUR + MANILA) % DAY) / HOUR); sum[h] += gain / steps; times[h] += 1; } }
  const each = sum.map((s, h) => (times[h] ? s / times[h] : 0)); if (sum.reduce((a, b) => a + b, 0) < 20) return { each, best: null }; let best = 0; let most = -1; for (let h = 0; h < 24; h++) { const three = each[h] + each[(h + 1) % 24] + each[(h + 2) % 24]; if (three > most) { most = three; best = h; } } return { each, best };
}
const hour = (h) => `${(h % 24) % 12 || 12} ${h % 24 < 12 ? 'AM' : 'PM'}`;
export function hourPart(data, card) {
  const got = byHour(data.pulse || []); const about = 'Oras sa Pilipinas, mula sa bilang ng site kada oras.'; if (!got) return card('Pinakamagandang oras', about, make('p', 'Kailangan ng 3 araw na bilang. Kusang lalabas dito ang oras na pinakamaraming nanonood.', 'yt-none'));
  if (got.best === null) return card('Pinakamagandang oras', about, make('p', 'Kaunti pa ang views para masabi ang oras. Mag-upload pa at babalikan ito ng site.', 'yt-none')); const top = Math.max(...got.each); const bars = make('div', '', 'yt-hours'); bars.setAttribute('role', 'img'); bars.setAttribute('aria-label', `Pinakamarami mula ${hour(got.best)} hanggang ${hour(got.best + 3)}`);
  bars.append(...got.each.map((v, h) => { const i = make('i', '', (h - got.best + 24) % 24 < 3 ? 'top' : ''); i.style.setProperty('--tall', `${Math.max(2, (v / top) * 100)}%`); i.title = `${hour(h)}: ${v.toFixed(1)} views`; return i; })); const axis = make('div', '', 'yt-hours-axis'); axis.append(...[0, 6, 12, 18].map((h) => make('span', hour(h))));
  return card('Pinakamagandang oras', about, make('p', `${hour(got.best)} hanggang ${hour(got.best + 3)}`, 'yt-big'), bars, axis, make('p', `Subukang mag-upload bandang ${hour(got.best + 23)}, bago dumami ang nanonood. Gabay lang ito: naaapektuhan ito ng oras ng mga dati mong upload.`, 'yt-about'));
}

/* ---------- kinds and cities ---------- */

const KINDS = { SHORTS: 'Shorts', VIDEO_ON_DEMAND: 'Mahabang video', LIVE_STREAM: 'Live', STORY: 'Story' };
export const kindPart = (rows, card, share) => card('Shorts o mahabang video?', '', barList(share(rows, (r) => KINDS[String(r.creatorContentType).replace(/([a-z])([A-Z])/g, '$1_$2').toUpperCase()] || 'Iba pa')));
export const cityPart = (rows, card, share) => card('Mga lungsod', 'Tantiya ng YouTube kung saang lungsod nanonood.', barList(share(rows.filter((r) => !/^[\d:x]+$/i.test(String(r.city))), (r) => String(r.city)), { empty: 'Kulang pa ang nanood para ipakita ito ng YouTube.' }));

/* ---------- the report as a picture ---------- */

export async function saveReport(data, { tiles, country }) {
  await document.fonts?.ready; const [W, H] = [1080, 1350]; const c = Object.assign(document.createElement('canvas'), { width: W, height: H }); const x = c.getContext('2d'); const font = (size, weight = 600) => { x.font = `${weight} ${size}px Inter, system-ui, sans-serif`; }; const cut = (t, most) => { let s = String(t); if (x.measureText(s).width <= most) return s; while (s.length > 1 && x.measureText(`${s}…`).width > most) s = [...s].slice(0, -1).join(''); return `${s.trimEnd()}…`; };
  x.fillStyle = '#050c20'; x.fillRect(0, 0, W, H); x.fillStyle = '#ff7a3d'; x.fillRect(64, 72, 76, 10); x.fillStyle = '#fffbea'; font(60, 850); x.fillText(cut(data.channel.name, W - 128), 64, 158); x.fillStyle = '#a9b8dc'; font(28, 500); const say = (d) => new Date(`${d}T00:00:00Z`).toLocaleDateString('fil-PH', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' }); x.fillText(`${say(data.from)} hanggang ${say(data.to)}`, 64, 206);
  tiles.slice(0, 6).forEach(([name, value], i) => { const [cx, cy] = [64 + (i % 2) * 484, 256 + Math.floor(i / 2) * 192]; x.fillStyle = '#0c1c3f'; x.beginPath(); x.roundRect(cx, cy, 468, 172, 24); x.fill(); x.fillStyle = '#a9b8dc'; font(26, 550); x.fillText(cut(name, 412), cx + 28, cy + 50); x.fillStyle = '#fffbea'; font(68, 800); x.fillText(cut(value, 412), cx + 28, cy + 130); });
  let y = 896; const part = (name, rows) => { if (!rows.length) return; x.fillStyle = '#fffbea'; font(32, 750); x.fillText(name, 64, y); y += 24; const top = rows[0][1]; for (const [n, v] of rows) { font(26, 550); x.fillStyle = '#dbe5ff'; x.fillText(cut(n, 760), 64, y + 28); x.textAlign = 'right'; x.fillText(whole(v), W - 64, y + 28); x.textAlign = 'left'; x.fillStyle = '#3987e5'; x.beginPath(); x.roundRect(64, y + 40, Math.max(8, (W - 128) * (v / top)), 10, 4); x.fill(); y += 64; } y += 34; };
  part('Pinakamalakas na video', [...data.videos].sort((a, b) => b.views - a.views).slice(0, 3).map((v) => [v.title, v.views]).filter(([, v]) => v > 0)); part('Mga bansa', (data.parts.country || []).filter((r) => r.country !== 'ZZ' && r.views > 0).slice(0, 2).map((r) => [country(r.country), r.views]));
  const blob = await new Promise((done) => { c.toBlob(done, 'image/png'); }); const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: `ulat-youtube-${data.to}.png` }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 20000);
}
