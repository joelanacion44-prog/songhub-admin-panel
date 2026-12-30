// The YouTube page, for the owner only: the numbers of the channel as YouTube Studio shows them, and what they mean.
import { role } from './owner.js';
import { country, key, make } from './pins.js';
import { askBox } from './publish.js';
import { barList, brief, lineChart, whole } from './yt-charts.js';
import { dropOf } from './yt-judge.js';
import { hitsPart } from './yt-hits.js';
import { guardPart } from './yt-watch.js';
import { cityPart, earnPart, hourPart, kindPart, rhythmPart, rooms, saveReport, startsPart } from './yt-plus.js';
import { worldMap } from './yt-map.js';
import { aiPart, commentsPart, comparePart, editPart, goalPart, nextVideo, nowPart } from './yt-more.js';

const $ = (id) => document.getElementById(id);
const RANGES = [[7, '7 araw'], [28, '28 araw'], [90, '90 araw'], [365, '1 taon'], [0, 'Lahat']];
const SOURCES = { SHORTS: 'Shorts feed', YT_SEARCH: 'Search sa YouTube', SUBSCRIBER: 'Home at subscriptions', RELATED_VIDEO: 'Suggested video', YT_CHANNEL: 'Channel page mo', EXT_URL: 'Ibang site o app', PLAYLIST: 'Playlist', NOTIFICATION: 'Notification', YT_OTHER_PAGE: 'Ibang page ng YouTube', NO_LINK_OTHER: 'Direkta o hindi alam', NO_LINK_EMBEDDED: 'Naka-embed sa ibang site', END_SCREEN: 'End screen', SOUND_PAGE: 'Page ng tunog', HASHTAGS: 'Hashtag', ADVERTISING: 'Ads', LIVE_REDIRECT: 'Live redirect', VIDEO_REMIXES: 'Remix', PRODUCT_PAGE: 'Page ng produkto', CAMPAIGN_CARD: 'Campaign card' };
const DEVICES = { MOBILE: 'Phone', DESKTOP: 'Computer', TABLET: 'Tablet', TV: 'TV', GAME_CONSOLE: 'Game console', UNKNOWN_PLATFORM: 'Hindi alam', AUTOMOTIVE: 'Sasakyan', WEARABLE: 'Relo' };
const SYSTEMS = { ANDROID: 'Android', IOS: 'iPhone at iPad', WINDOWS: 'Windows', MACINTOSH: 'Mac', LINUX: 'Linux', CHROMECAST: 'Chromecast', SMART_TV: 'Smart TV', ANDROID_TV: 'Android TV', TIZEN: 'Samsung TV', WEBOS: 'LG TV' };
const PRIVACY = { public: 'Public', unlisted: 'May link lang', private: 'Private' };
const named = (list, id) => list[id] || String(id || 'Hindi alam').replaceAll('_', ' ').toLowerCase().replace(/^./, (c) => c.toUpperCase());
const clock = (s) => (s >= 3600 ? `${Math.floor(s / 3600)}:${String(Math.floor(s / 60) % 60).padStart(2, '0')}:${String(Math.round(s) % 60).padStart(2, '0')}` : `${Math.floor(s / 60)}:${String(Math.round(s) % 60).padStart(2, '0')}`);
const hours = (minutes) => (minutes >= 600 ? `${brief(minutes / 60)} oras` : `${whole(minutes)} min`);
const percent = (v) => `${Math.round(v)}%`;
const dayName = (d, long = false) => new Date(`${d}T12:00:00`).toLocaleDateString('fil-PH', long ? { month: 'long', day: 'numeric', year: 'numeric' } : { month: 'short', day: 'numeric' });
// The numbers above, as in Studio: each one can be opened as a chart.
const TILES = [
  ['views', 'Views', whole], ['engagedViews', 'Hindi agad nag-swipe', whole], ['estimatedMinutesWatched', 'Oras ng panonood', hours], ['averageViewDuration', 'Karaniwang tagal', clock], ['averageViewPercentage', 'Napanood sa video', percent],
  ['net', 'Bagong subscribers', (n) => `${n > 0 ? '+' : ''}${whole(n)}`], ['likes', 'Likes', whole], ['comments', 'Comments', whole], ['shares', 'Shares', whole],
];
const net = (r) => (r ? (r.subscribersGained || 0) - (r.subscribersLost || 0) : null);
const valueOf = (r, id) => (r ? (id === 'net' ? net(r) : r[id]) : null);
let data = null; let days = 28; let shown = 'views'; let order = 'at'; let busy = 0;

const card = (title, about, ...inside) => { const s = make('section', '', 'yt-card'); s.append(make('h3', title), ...(about ? [make('p', about, 'yt-about')] : []), ...inside); return s; };
const part = (v) => (v > 0 && v < 1 ? 'Wala pang 1%' : percent(v));
const share = (rows, name, sum = rows.reduce((n, r) => n + r.views, 0)) => rows.filter((r) => r.views > 0).sort((a, b) => (a.country === 'ZZ') - (b.country === 'ZZ')).map((r) => ({ name: name(r), value: r.views, more: `${part((r.views / sum) * 100)} ng views${r.estimatedMinutesWatched ? `, ${hours(r.estimatedMinutesWatched)}` : ''}${r.averageViewPercentage ? `, ${percent(r.averageViewPercentage)} ng video ang napapanood` : ''}` }));

/* ---------- what it means ---------- */

export function advice(d) {
  const out = []; const t = d.total; const reports = d.parts.videos || []; const title = (id) => d.videos.find((v) => v.id === id)?.title || id;
  if (t?.views >= 50 && t.engagedViews !== undefined) { const k = t.engagedViews / t.views; if (k < 0.5) out.push(['Hook ang unahin', `${percent((1 - k) * 100)} ang nag-swipe agad. Palitan ang unang 2 segundo: malaking salita at pinakamatinding eksena.`]); else out.push(['Malakas ang simula', `${percent(k * 100)} ang hindi agad nag-swipe. Ulitin ang ganitong hook.`]); }
  if (t?.views >= 50 && t.averageViewPercentage) { if (t.averageViewPercentage < 60) out.push(['Paikliin ang video', `${percent(t.averageViewPercentage)} lang ng video ang karaniwang napapanood, mga ${clock(t.averageViewDuration)}. Subukan ang mas maikli.`]); else if (t.averageViewPercentage >= 85) out.push(['Natatapos nila', `${percent(t.averageViewPercentage)} ng video ang napapanood. Tama ang haba.`]); }
  const best = [...reports].sort((a, b) => b.views - a.views)[0]; const all = reports.reduce((n, r) => n + r.views, 0); if (best && reports.length > 1 && best.views >= 30) out.push(['Gawan ng Part 2', `“${title(best.video)}” ang may ${percent((best.views / all) * 100)} ng views. Gumawa ng kasunod nito.`]);
  const land = (d.parts.country || []).filter((c) => c.country !== 'ZZ')[0]; const lands = (d.parts.country || []).reduce((n, r) => n + r.views, 0); if (land && land.views >= 30) out.push(['Para kanino', `${percent((land.views / lands) * 100)} ng may alam na bansa ay nasa ${country(land.country)}. ${land.country === 'PH' ? 'Tagalog ang title at boses na babagay.' : 'Isipin ang wika nila sa title.'}`]);
  if (t?.views >= 200 && net(t) / t.views < 0.002) out.push(['Humingi ng subscribe', `${whole(net(t))} lang ang nadagdag na subscriber sa ${whole(t.views)} views. Magbigay ng dahilan sa dulo, gaya ng “Part 2 bukas”.`]);
  const last = d.videos.filter((v) => v.privacy === 'public').map((v) => Date.parse(v.at)).sort((a, b) => b - a)[0]; if (last && d.read - last > 4 * 86400e3) out.push(['Mag-post ulit', `${Math.floor((d.read - last) / 86400e3)} araw na mula sa huling video.`]);
  return out;
}

/* ---------- the parts ---------- */

function tiles() {
  $('ytTiles').hidden = !data.total;
  if (!data.total) return;
  $('ytTiles').replaceChildren(...TILES.filter(([id]) => valueOf(data.total, id) !== undefined).map(([id, name, form]) => {
    const [now, was] = [valueOf(data.total, id), valueOf(data.before, id)]; const box = make('div'); const b = key('', () => { shown = id; draw(); }); b.setAttribute('aria-pressed', String(shown === id)); const dt = make('dt', name); const dd = make('dd', now === null ? '–' : form(now)); b.append(dt, dd);
    if (days && was !== null && was !== undefined) { const gap = now - was; const by = was ? Math.round((gap / Math.abs(was)) * 100) : null; const how = make('small', !was && now > 0 ? `Wala noong naunang ${days} araw` : gap === 0 ? 'Pareho ng dati' : `${gap > 0 ? '▲' : '▼'} ${by === null ? form(Math.abs(gap)) : `${Math.abs(by)}%`} kumpara sa naunang ${days} araw`, gap > 0 ? 'up' : gap < 0 ? 'down' : ''); b.append(how); } box.append(b); return box;
  }));
}
function perDay() {
  const [, name, form] = TILES.find(([id]) => id === shown); let rows = (data.parts.days || []).map((r) => ({ x: r.day, y: Math.max(0, valueOf(r, shown) || 0) })); let about = `${dayName(data.from, true)} hanggang ${dayName(data.to, true)}. Nahuhuli nang 1 hanggang 3 araw ang mga numerong ito ng YouTube.`;
  if (rows.length > 120 && ['views', 'engagedViews', 'estimatedMinutesWatched', 'likes', 'comments', 'shares', 'net'].includes(shown)) { const weeks = []; rows.forEach((r, i) => { if (i % 7 === 0) weeks.push({ x: r.x, y: 0 }); weeks.at(-1).y += r.y; }); rows = weeks; about = `Kada linggo. ${about}`; }
  const back = days && !about.startsWith('Kada') && data.was?.length ? rows.map((p) => { const d = new Date(Date.parse(`${p.x}T00:00:00Z`) - days * 86400e3).toISOString().slice(0, 10); const w = data.was.find((q) => q.day === d); return w ? Math.max(0, valueOf(w, shown) || 0) : 0; }) : null; if (back?.some((v) => v > 0)) about += ` Putol-putol na linya: ang naunang ${days} araw.`;
  const table = make('details'); table.append(make('summary', 'Ipakita bilang talaan')); const t = make('table'); t.append(...[['Petsa', name], ...rows.map((r) => [dayName(r.x, true), form(r.y)])].map((r, i) => { const tr = make('tr'); tr.append(...r.map((c) => make(i ? 'td' : 'th', c))); return tr; })); const wrap = make('div', '', 'yt-scroll'); wrap.append(t); table.append(wrap);
  const c = card(`${name} bawat ${rows.length < (data.parts.days || []).length ? 'linggo' : 'araw'}`, about, lineChart(rows, { name: `${name} mula ${dayName(data.from)} hanggang ${dayName(data.to)}`, ghost: back, say: (p) => `${dayName(p.x, true)}: ${form(p.y)}`, tick: (p) => dayName(p.x), form: shown === 'averageViewDuration' ? clock : shown === 'averageViewPercentage' ? percent : brief }), table); c.classList.add('wide'); return c;
}
const got = (id) => data.parts.videos?.find((v) => v.video === id);
const ORDERS = [['at', 'Pinakabago'], ['views', 'Pinakamaraming views'], ['stay', 'Pinakamatagal panoorin'], ['likes', 'Pinakamaraming like']];
function videos() {
  const pick = make('select'); pick.setAttribute('aria-label', 'Ayusin ang mga video'); pick.append(...ORDERS.map(([v, t]) => new Option(t, v))); pick.value = order; pick.addEventListener('change', () => { order = pick.value; draw(); });
  const list = make('ul', '', 'yt-videos'); const sorted = [...data.videos].sort((a, b) => (order === 'at' ? Date.parse(b.at) - Date.parse(a.at) : order === 'views' ? b.views - a.views : order === 'likes' ? (b.likes || 0) - (a.likes || 0) : (got(b.id)?.averageViewPercentage || 0) - (got(a.id)?.averageViewPercentage || 0)));
  list.append(...sorted.map((v) => {
    const li = make('li'); const b = key('', () => openVideo(v)); b.setAttribute('aria-label', `Buksan ang detalye: ${v.title}`); const words = make('span', '', 'yt-words'); words.append(make('strong', v.title), make('small', `${dayName(v.at.slice(0, 10), true)}, ${clock(v.long)}, ${PRIVACY[v.privacy] || v.privacy}`)); const nums = make('span', '', 'yt-nums'); const r = got(v.id);
    for (const [n, name] of [[whole(v.views), 'views'], [whole(v.likes), 'like'], [whole(v.comments), 'comment'], ...(r ? [[r.engagedViews === undefined || !r.views ? '–' : percent((r.engagedViews / r.views) * 100), 'hindi nag-swipe'], [percent(r.averageViewPercentage), 'napanood']] : [])]) { const s = make('span'); s.append(make('b', n), make('small', name)); nums.append(s); }
    b.append(Object.assign(make('img'), { src: v.picture, alt: '', loading: 'lazy', width: 128, height: 72 }), words, nums); li.append(b); return li;
  }));
  const find = Object.assign(make('input'), { type: 'search', placeholder: 'Hanapin ang video', maxLength: 80 }); find.setAttribute('aria-label', 'Hanapin ang video'); find.addEventListener('input', () => { const w = find.value.trim().toLowerCase(); [...list.children].forEach((li, i) => { li.hidden = !sorted[i].title.toLowerCase().includes(w); }); }); const top = make('div', '', 'yt-find'); top.append(find, pick);
  const c = card(`Mga video (${data.videos.length})`, 'Kabuuang views, like at comment ng bawat video, halos sa oras na ito. Pindutin para sa detalye.', top, data.videos.length ? list : make('p', 'Wala pang video ang channel.', 'yt-none')); c.classList.add('wide'); return c;
}
function people() {
  const rows = data.parts.people || []; const names = { female: 'babae', male: 'lalaki', user_specified: 'iba pa' };
  return card('Edad at kasarian', 'Lumalabas lang kapag marami nang nanood na naka-sign in.', barList(rows.map((r) => ({ name: `${String(r.ageGroup).replace('age', '').replace(/-$/, ' pataas')}, ${names[r.gender] || r.gender}`, value: r.viewerPercentage })).sort((a, b) => b.value - a.value), { form: (v) => `${v.toFixed(v < 10 ? 1 : 0)}%`, empty: 'Kulang pa ang nanood para ipakita ito ng YouTube.' }));
}
function need() {
  const n = data.need; const box = $('ytNeed'); box.hidden = !n; if (!n) return;
  const link = (text, href) => Object.assign(make('a', text, 'button primary'), { href, target: '_blank', rel: 'noopener noreferrer' }); const again = key('Tapos na, subukan ulit', () => load(true));
  const says = { enable: ['Isang switch na lang ang kulang', 'Nababasa na ang mga video mo. Para makita ang bansa, oras ng panonood at iba pa, i-on ang YouTube Analytics API sa Google project mo: pindutin ang button, piliin ang ENABLE, maghintay ng 1 hanggang 2 minuto, tapos bumalik dito.'], login: ['I-connect ulit ang YouTube', 'Kailangan ng bagong pahintulot para mabasa ang bansa, oras ng panonood at iba pa. Pumunta sa Settings, YouTube, at mag-login ulit sa Google. Hindi mawawala ang koneksiyon mo ngayon.'], later: ['Hindi sumagot ang Analytics ng YouTube', 'Subukan ulit pagkalipas ng ilang minuto. Nasa ibaba ang mga nabasa.'] }[n.how];
  const row = make('div', '', 'actions'); if (n.how === 'enable') row.append(link('I-on ang YouTube Analytics API', `https://console.cloud.google.com/apis/library/youtubeanalytics.googleapis.com${/^\d+$/.test(n.project) ? `?project=${n.project}` : ''}`)); if (n.how === 'login') row.append(Object.assign(make('a', 'Buksan ang Settings', 'button primary'), { href: 'settings.html#accounts' })); row.append(again); box.replaceChildren(make('h3', says[0]), make('p', says[1]), row);
}
// Who watches, and how many of them stay. The split comes from YouTube only for some channels; gained and lost always do.
function subscribers() {
  const t = data.total; const rows = share(data.parts.subbed || [], (r) => (r.subscribedStatus === 'SUBSCRIBED' ? 'Naka-subscribe' : 'Hindi pa naka-subscribe')); const inside = [];
  if (rows.length) inside.push(barList(rows)); else inside.push(make('p', data.parts.subbed ? 'Wala pang sapat na bilang ang YouTube sa panahong ito.' : 'Hindi ibinibigay ng YouTube ang hati ng subscriber at hindi para sa channel mo ngayon. Kusang lalabas ito kapag ibinigay na.', 'yt-none'));
  if (t && t.views > 0) { const gained = t.subscribersGained || 0; const lost = t.subscribersLost || 0; const per = Math.round(t.views / Math.max(1, gained)); inside.push(make('p', gained ? `${whole(gained)} ang nag-subscribe${lost ? ` at ${whole(lost)} ang umalis` : ''}. Isa sa bawat ${whole(per)} views.` : `Wala pang nag-subscribe sa ${whole(t.views)} views${lost ? `, at ${whole(lost)} ang umalis` : ''}.`, 'yt-subs')); }
  return card('Subscriber ba sila?', '', ...inside);
}
function draw() {
  const c = data.channel; $('ytName').textContent = c.name; $('ytSay').textContent = `${c.subs === null ? 'Nakatago ang bilang ng subscribers' : `${whole(c.subs)} subscriber`}, ${whole(c.views)} views sa lahat, ${whole(c.videos)} public na video. Binasa ${new Date(data.read).toLocaleTimeString('fil-PH', { timeStyle: 'short' })}.`;
  for (const b of $('ytDays').children) b.setAttribute('aria-pressed', String(Number(b.dataset.days) === days)); need(); tiles(); const p = data.parts; const parts = []; const put = (id, c) => { if (!c) return; c.dataset.room = id; parts.push(c); };
  const tips = advice(data); if (tips.length) { const ul = make('ul', '', 'yt-tips'); ul.append(...tips.map(([a, b]) => { const li = make('li'); li.append(make('strong', a), make('span', b)); return li; })); const s = card('Ang susunod mong gawin', 'Galing sa numbers mo, hindi hula ng AI.', ul); s.classList.add('wide'); put('buod', s); }
  const watch = guardPart(card, (id) => { const v = data.videos.find((x) => x.id === id); return v && (() => openVideo(v)); }, p.traffic || []); put('flop', watch.flop); put('bantay', watch.guard); watch.brief.dataset.room = 'buod'; parts.unshift(watch.brief);
  put('pumatok', hitsPart(data, card, openVideo)); put('buod', nowPart(data, card)); if (p.days) put('buod', perDay()); put('video', videos()); put('video', startsPart(data, card)); put('video', comparePart(data, days, card, { clock })); put('video', rhythmPart(data, card)); put('video', hourPart(data, card)); put('kita', goalPart(data, card)); put('kita', earnPart(data, card));
  if (p.country) put('tao', card('Mga bansa', 'Kung saan nanonood. Hindi sinasabi ng YouTube ang bansa ng maliliit na bilang.', worldMap(p.country, country), barList(share(p.country, (r) => (r.country === 'ZZ' ? 'Hindi alam' : country(r.country))))));
  if (p.city?.length) put('tao', cityPart(p.city, card, share));
  if (p.type?.length) put('tao', kindPart(p.type, card, share));
  if (p.traffic) put('tao', card('Paano nila nahanap', 'Saan nanggaling ang views.', barList(share(p.traffic, (r) => named(SOURCES, r.insightTrafficSourceType)))));
  if (p.search) put('tao', card('Hinanap sa YouTube', 'Mga salitang tinype nila bago napunta sa iyo.', barList(share(p.search, (r) => r.insightTrafficSourceDetail), { empty: 'Wala pang salitang ipinapakita ang YouTube.' })));
  if (p.people) put('tao', people());
  if (p.device) put('tao', card('Device', 'Kung saan sila nanonood.', barList(share(p.device, (r) => named(DEVICES, r.deviceType)))));
  if (p.system) put('tao', card('Uri ng phone o computer', '', barList(share(p.system, (r) => named(SYSTEMS, r.operatingSystem)))));
  put('tao', subscribers());
  if (p.shared?.length) put('tao', card('Kung saan nila shinare', '', barList(p.shared.map((r) => ({ name: named({}, r.sharingService), value: r.shares })))));
  put('buod', aiPart(data, card, async () => Boolean(sessionStorage.getItem('editor-password'))));
  put('buod', card('Hindi makikita rito', '', make('p', 'Hindi nakukuha ng page na ito ang thumbnail impressions, click rate, unique viewers at kita. Nasa YouTube Studio lang ang mga iyon.')));
  $('ytBody').replaceChildren(...parts); rooms($('ytRooms'), $('ytBody'), $('ytTiles'));
}

/* ---------- one video ---------- */

async function openVideo(v) {
  const box = make('dialog', '', 'yt-video'); const title = make('h2', v.title); title.id = 'ytVideo'; box.setAttribute('aria-labelledby', title.id); const body = make('div', '', 'yt-inside'); body.append(make('p', 'Binabasa…')); const acts = make('div', '', 'actions'); const link = (t, href) => Object.assign(make('a', t, 'button'), { href, target: '_blank', rel: 'noopener noreferrer' }); acts.append(link('Panoorin', `https://youtu.be/${v.id}`), link('Buksan sa Studio', `https://studio.youtube.com/video/${v.id}/analytics`), key('Gumawa ng Part 2', () => nextVideo(v, texts?.about)), key('Isara', () => box.close(), 'primary')); let texts = null; const tabs = make('div', '', 'yt-days'); tabs.setAttribute('role', 'tablist'); const rooms = {}; const turn = async (id) => { for (const b of tabs.children) b.setAttribute('aria-selected', String(b.dataset.id === id)); if (id === 'comments' && !rooms.comments) { rooms.comments = make('p', 'Binabasa…'); body.replaceChildren(rooms.comments); try { rooms.comments = await commentsPart(v); } catch (error) { rooms.comments = null; body.replaceChildren(make('p', error.message, 'bad')); return; } if (tabs.querySelector('[aria-selected=true]').dataset.id !== id) return; } body.replaceChildren(...[rooms[id]].flat().filter(Boolean)); }; tabs.append(...[['numbers', 'Mga numero'], ['edit', 'Ayusin'], ['comments', 'Comments']].map(([id, t]) => { const b = key(t, () => turn(id)); b.dataset.id = id; b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', String(id === 'numbers')); return b; })); box.append(title, make('p', `${whole(v.views)} views, ${whole(v.likes)} like, ${whole(v.comments)} comment. Haba: ${clock(v.long)}.`), tabs, body, acts); box.addEventListener('close', () => box.remove()); document.body.append(box); box.showModal();
  try {
    const d = await askBox({ action: 'studio', days, video: v.id }); texts = d.text; rooms.edit = texts ? editPart(v, texts, (t) => { title.textContent = t.title; v.title = t.title; v.privacy = t.privacy; draw(); }) : make('p', 'Hindi nabasa ang mga salita ng video. Isara at subukan ulit.', 'yt-none'); const stay = (d.stay || []).map((r) => ({ x: r.elapsedVideoTimeRatio, y: Math.round(r.audienceWatchRatio * 100) })); const parts = [];
    if (stay.length) { const at = (s) => stay.reduce((a, b) => (Math.abs(b.x * v.long - s) < Math.abs(a.x * v.long - s) ? b : a)); const three = at(3); const drop = dropOf(d.stay, v.long); parts.push(make('h3', 'Hanggang saan sila nanonood'), make('p', `Sa ika-3 segundo, ${three.y}% ang natitira. Sa dulo, ${stay.at(-1).y}%.${drop ? ` Pinakamaraming umalis mula ika-${drop.from} hanggang ika-${drop.to} segundo: tingnan kung ano ang nasa bahaging iyon.` : ''}`, 'yt-about'), lineChart(stay, { name: 'Natitirang manonood sa bawat bahagi ng video', say: (p) => `${clock(p.x * v.long)}: ${p.y}% ang nanonood`, tick: (p) => clock(p.x * v.long), form: percent, fixed: Math.max(100, Math.ceil(Math.max(...stay.map((p) => p.y)) / 100) * 100) })); } else parts.push(make('p', d.need ? 'Kailangan muna ang YouTube Analytics. Nasa itaas ng page ang gagawin.' : 'Wala pang graph ng panonood. Lumalabas ito kapag marami nang nanood.', 'yt-none'));
    if (d.by?.length) parts.push(make('h3', 'Views bawat araw'), lineChart(d.by.map((r) => ({ x: r.day, y: r.views })), { name: 'Views bawat araw ng video', say: (p) => `${dayName(p.x, true)}: ${whole(p.y)} views`, tick: (p) => dayName(p.x) }));
    if (d.country?.length) parts.push(make('h3', 'Mga bansa'), barList(share(d.country, (r) => (r.country === 'ZZ' ? 'Hindi alam' : country(r.country))), { most: 5 })); if (d.traffic?.length) parts.push(make('h3', 'Paano nahanap'), barList(share(d.traffic, (r) => named(SOURCES, r.insightTrafficSourceType)), { most: 5 })); rooms.numbers = parts; if (tabs.querySelector('[aria-selected=true]').dataset.id !== 'comments') turn(tabs.querySelector('[aria-selected=true]').dataset.id);
  } catch (error) { body.replaceChildren(make('p', error.message, 'bad')); }
}

/* ---------- everything as a file ---------- */

$('ytPicture').addEventListener('click', () => { if (data) saveReport(data, { country, tiles: TILES.filter(([id]) => data.total && valueOf(data.total, id) !== undefined && valueOf(data.total, id) !== null).map(([id, name, form]) => [name, form(valueOf(data.total, id))]) }).catch((error) => { console.warn(error); bad('Hindi nagawa ang larawan. Subukan ulit.'); }); });
$('ytSave').addEventListener('click', () => {
  if (!data) return; const cell = (v) => { const t = String(v ?? ''); return `"${(/^[=+\-@]/.test(t) && !/^-?\d/.test(t) ? `'${t}` : t).replaceAll('"', '""')}"`; }; const rows = [['Channel', data.channel.name], ['Mula', data.from, 'Hanggang', data.to], []]; const table = (name, list) => { if (!list?.length) return; const cols = Object.keys(list[0]); rows.push([name], cols, ...list.map((r) => cols.map((c) => r[c])), []); };
  table('Mga video', data.videos.map(({ picture, ...v }) => v)); for (const [n, list] of Object.entries(data.parts)) table(n, list); const a = Object.assign(make('a'), { href: URL.createObjectURL(new Blob([`\uFEFF${rows.map((r) => r.map(cell).join(',')).join('\r\n')}`], { type: 'text/csv' })), download: `youtube-${data.from}-${data.to}.csv` }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
});

/* ---------- opening ---------- */

const bad = (text) => { $('ytSay').textContent = text; $('ytSay').classList.add('bad'); };
async function load(fresh = false) {
  const mine = busy += 1; $('ytSay').classList.remove('bad'); $('ytSay').textContent = 'Binabasa ang YouTube…'; $('ytBody').setAttribute('aria-busy', 'true'); for (const b of $('ytDays').children) b.setAttribute('aria-pressed', String(Number(b.dataset.days) === days));
  try { const next = await askBox({ action: 'studio', days, fresh }); if (mine !== busy) return; data = next; $('ytInside').hidden = false; draw(); } catch (error) { if (mine !== busy) return; bad(error.message); if (/connect/i.test(error.message) && !data) { const a = Object.assign(make('a', 'I-connect ang YouTube sa Settings', 'button primary'), { href: 'settings.html#accounts' }); $('ytBody').replaceChildren(a); } } finally { $('ytBody').removeAttribute('aria-busy'); }
}
$('ytDays').append(...RANGES.map(([n, t]) => { const b = key(t, () => { days = n; load(); }); b.dataset.days = n; return b; })); $('ytFresh').addEventListener('click', () => load(true));
const lock = (text) => { $('ytInside').hidden = true; $('locked').hidden = false; $('lockedSay').textContent = text; }; $('lockedGo').addEventListener('click', () => sessionStorage.setItem('owner-next', '/youtube.html'));
const state = await role(true).catch(() => null);
if (state?.person) lock('Ang page na ito ay para lang sa may-ari ng site.'); else if (state && !state.inside && !sessionStorage.getItem('editor-password')) lock('Mag-sign in bilang may-ari para makita ang numbers ng YouTube mo.'); else { $('ytInside').hidden = false; await load(); }
