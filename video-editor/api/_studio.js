// What YouTube Studio shows about the channel of the owner, for the page YouTube: the channel and its videos from the Data API, the rest from the Analytics API.
// Kept for ten minutes, because every look asks for a dozen reports. What the owner may change from here: the words and the thumbnail of a video, and answers to comments.
import { getCache } from '@vercel/functions';
import { notOwner } from './_session.js';
import { change, load, Problem } from './_store.js';
import { youtubeDoor } from './_social.js';
import { event } from './_watch.js';

export const DATA = 'https://www.googleapis.com/youtube/v3';
const REPORTS = 'https://youtubeanalytics.googleapis.com/v2/reports';
const RANGES = [7, 28, 90, 365, 0]; // days; 0: since the beginning
const KEEP = 600;
const cache = () => getCache({ namespace: 'eksena-studio' });
export const dayOf = (time) => new Date(time).toISOString().slice(0, 10);
const DAY = 86400e3;

// One question to Google. Throws { code, words } when it is refused.
export async function read(url, token) {
  let response;
  try { response = await fetch(url, { headers: { authorization: `Bearer ${token}` }, signal: AbortSignal.timeout(20000) }); } catch { throw Object.assign(new Error('Hindi maabot ang YouTube.'), { code: 0 }); }
  const body = await response.json().catch(() => ({}));
  if (response.ok && !body.error) return body;
  const words = String(body.error?.message || response.status);
  throw Object.assign(new Error(words), { code: response.status, reason: body.error?.errors?.[0]?.reason || body.error?.details?.[0]?.reason || '' });
}
// A report as a list of objects, named by its columns.
export async function report(token, from, to, dimensions, metrics, more = {}) {
  const ask = (list) => read(`${REPORTS}?${new URLSearchParams({ ids: 'channel==MINE', startDate: from, endDate: to, metrics: list.join(), ...(dimensions && { dimensions }), ...more })}`, token);
  let got;
  try { got = await ask(metrics); } catch (error) { if (error.code !== 400 || !metrics.includes('engagedViews')) throw error; got = await ask(metrics.filter((m) => m !== 'engagedViews')); } // not every report has the newest number
  const names = (got.columnHeaders || []).map((c) => c.name);
  return (got.rows || []).map((row) => Object.fromEntries(row.map((v, i) => [names[i], v])));
}
const TOTALS = ['views', 'engagedViews', 'estimatedMinutesWatched', 'averageViewDuration', 'averageViewPercentage', 'likes', 'comments', 'shares', 'subscribersGained', 'subscribersLost'];
const seconds = (iso) => { const [, h = 0, m = 0, s = 0] = /^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/.exec(iso || '') || []; return Number(h) * 3600 + Number(m) * 60 + Number(s); };
const num = (v) => (v === undefined ? null : Number(v));

// Why the reports are missing, and what the owner can do: 'enable' (the API is off in the Google project), 'login' (the permission is missing or old), 'later'.
function needOf(error) {
  if (/has not been used|is disabled|accessNotConfigured|SERVICE_DISABLED/i.test(`${error.message} ${error.reason}`)) return { how: 'enable', project: error.message.match(/project[ =](\d{5,20})/)?.[1] || '' };
  if ([401, 403].includes(error.code) && !/quota|rate/i.test(`${error.message} ${error.reason}`)) return { how: 'login' };
  return { how: 'later' };
}
export async function channelOf(token) {
  const [channel] = (await read(`${DATA}/channels?${new URLSearchParams({ part: 'snippet,statistics,contentDetails', mine: 'true' })}`, token)).items || [];
  if (!channel) throw new Problem('Walang YouTube channel ang account na nakakonekta.');
  const list = channel.contentDetails?.relatedPlaylists?.uploads; const ids = []; let next = '';
  for (let page = 0; list && page < 4; page++) {
    const got = await read(`${DATA}/playlistItems?${new URLSearchParams({ part: 'contentDetails', playlistId: list, maxResults: '50', ...(next && { pageToken: next }) })}`, token).catch((error) => { if (error.code === 404) return {}; throw error; }); // a channel without videos has no list yet
    ids.push(...(got.items || []).map((i) => i.contentDetails.videoId)); next = got.nextPageToken; if (!next) break;
  }
  const groups = Array.from({ length: Math.ceil(ids.length / 50) }, (_, i) => ids.slice(i * 50, i * 50 + 50));
  const videos = (await Promise.all(groups.map((g) => read(`${DATA}/videos?${new URLSearchParams({ part: 'snippet,statistics,status,contentDetails', id: g.join() })}`, token)))).flatMap((r) => r.items || []);
  const s = channel.statistics || {};
  return {
    channel: { id: channel.id, name: channel.snippet?.title || 'YouTube', since: channel.snippet?.publishedAt, subs: s.hiddenSubscriberCount ? null : num(s.subscriberCount), views: num(s.viewCount), videos: num(s.videoCount) },
    videos: videos.map((v) => ({ id: v.id, title: String(v.snippet?.title || '').slice(0, 120), at: v.snippet?.publishedAt, picture: `https://i.ytimg.com/vi/${v.id}/mqdefault.jpg`, long: seconds(v.contentDetails?.duration), privacy: v.status?.privacyStatus || '', views: num(v.statistics?.viewCount) || 0, likes: num(v.statistics?.likeCount), comments: num(v.statistics?.commentCount) })),
  };
}
// Do subscribers watch? The list of reports allows the plain question, but YouTube refuses it for some channels, so it is asked in several ways at once: split up by something else and added together again.
const SPLITS = ['subscribedStatus', 'insightTrafficSourceType,subscribedStatus', 'deviceType,subscribedStatus', 'country,subscribedStatus', 'insightPlaybackLocationType,subscribedStatus', 'creatorContentType,subscribedStatus'];
const byFilter = (dimension) => async (r) => (await Promise.all(['SUBSCRIBED', 'UNSUBSCRIBED'].map(async (id) => (await r(dimension, ['views'], { filters: `subscribedStatus==${id}` })).map((row) => ({ ...row, subscribedStatus: id }))))).flat();
const WAYS = [...SPLITS.map((d) => (r) => r(d, ['views'])), byFilter(''), byFilter('day')];
let works = -1; // the way that was answered last
export async function bySubscriber(r) {
  const tries = await Promise.allSettled((works < 0 ? WAYS : [WAYS[works]]).map((way) => way(r))); const right = tries.findIndex((t) => t.status === 'fulfilled' && t.value.some((row) => row.views > 0));
  if (right < 0) { if (works >= 0) { works = -1; return bySubscriber(r); } const fine = tries.some((t) => t.status === 'fulfilled'); if (fine) return []; throw tries[0].reason; }
  if (works < 0) { works = right; console.log('Studio subscribers, way', right + 1, 'of', WAYS.length); }
  const sum = {}; for (const row of tries[right].value) if (row.subscribedStatus) sum[row.subscribedStatus] = (sum[row.subscribedStatus] || 0) + (Number(row.views) || 0);
  return Object.entries(sum).map(([subscribedStatus, views]) => ({ subscribedStatus, views })).sort((a, b) => b.views - a.views);
}
const PARTS = {
  days: (r) => r('day', TOTALS, { sort: 'day' }),
  videos: (r) => r('video', ['views', 'engagedViews', 'estimatedMinutesWatched', 'averageViewDuration', 'averageViewPercentage', 'likes', 'comments', 'shares', 'subscribersGained'], { sort: '-views', maxResults: 200 }),
  country: (r) => r('country', ['views', 'estimatedMinutesWatched', 'averageViewPercentage'], { sort: '-views', maxResults: 100 }),
  traffic: (r) => r('insightTrafficSourceType', ['views', 'estimatedMinutesWatched'], { sort: '-views' }),
  search: (r) => r('insightTrafficSourceDetail', ['views', 'estimatedMinutesWatched'], { sort: '-views', maxResults: 25, filters: 'insightTrafficSourceType==YT_SEARCH' }),
  device: (r) => r('deviceType', ['views', 'estimatedMinutesWatched'], { sort: '-views' }),
  system: (r) => r('operatingSystem', ['views', 'estimatedMinutesWatched'], { sort: '-views' }),
  subbed: (r) => bySubscriber(r),
  people: (r) => r('ageGroup,gender', ['viewerPercentage']),
  type: (r) => r('creatorContentType', ['views', 'engagedViews', 'estimatedMinutesWatched']),
  city: (r) => r('city', ['views', 'estimatedMinutesWatched'], { sort: '-views', maxResults: 25 }),
  shared: (r) => r('sharingService', ['shares'], { sort: '-shares', maxResults: 15 }),
};
// What counts for earning: engaged views of Shorts in 90 days and hours of long videos in a year. rough: YouTube did not split them.
async function earning(token, now) {
  const to = dayOf(now); const ask = (days, metric) => report(token, dayOf(now - (days - 1) * DAY), to, 'creatorContentType', [metric]).catch(() => null); const [views, minutes] = await Promise.all([ask(90, 'engagedViews'), ask(365, 'estimatedMinutesWatched')]);
  const of = (rows, metric, short) => rows.filter((r) => /short/i.test(r.creatorContentType) === short).reduce((n, r) => n + (r[metric] || 0), 0); if (views && minutes) return { views: of(views, 'engagedViews', true), hours: Math.round(of(minutes, 'estimatedMinutesWatched', false) / 60), rough: false };
  const [all] = await report(token, dayOf(now - 89 * DAY), to, '', ['engagedViews']).catch(() => []); return { views: all?.engagedViews ?? null, hours: 0, rough: true };
}
// The first two weeks of the newest videos, day by day.
const startsOf = async (token, videos, now) => (await Promise.all(videos.filter((v) => v.privacy === 'public').sort((a, b) => Date.parse(b.at) - Date.parse(a.at)).slice(0, 6).map(async (v) => { const first = Date.parse(v.at) - 8 * 3600e3; const rows = await report(token, dayOf(first), dayOf(Math.min(now, first + 14 * DAY)), 'day', ['views'], { filters: `video==${v.id}`, sort: 'day' }).catch(() => []); const from = rows.findIndex((r) => r.views > 0); return { id: v.id, rows: from < 0 ? [] : rows.slice(from) }; }))).filter((s) => s.rows.length); // the reports count the days in California
async function kept(key, fresh, make) {
  const before = fresh ? null : await cache().get(key).catch(() => null);
  if (before) return before;
  const made = await make();
  if (!made.need || made.need.how === 'later') await cache().set(key, made, { ttl: made.need ? 60 : KEEP }).catch(() => {}); // after the owner has switched something on, it is asked again at once
  return made;
}

/* ---------- the last days, hour by hour ---------- */

// The reports are days late, but the counters of the videos are not. They are written down when they have moved, at most once in fifty minutes.
const PULSE = 'settings/pulse.json';
const MARKS = [100, 500, 1000, 5000, 10e3, 50e3, 100e3, 300e3, 1e6, 10e6];
export const crossed = (before, after) => MARKS.filter((m) => before < m && after >= m).at(-1) || 0;
export async function pulse(base = null) {
  const old = (await load(PULSE)).data; const last = old?.at?.at(-1); const now = Date.now();
  if (last && now - last.t < 50 * 60e3) return old.at;
  if (!base) { const door = await youtubeDoor().catch(() => null); if (!door) return []; base = await channelOf(door.token); }
  const videos = base.videos.filter((v) => v.privacy !== 'private').sort((a, b) => Date.parse(b.at) - Date.parse(a.at)).slice(0, 60); const point = { t: now, all: base.channel.views || 0, subs: base.channel.subs || 0, v: Object.fromEntries(videos.map((v) => [v.id, v.views])) };
  if (last && old.id === base.channel.id && now - last.t < 6 * 3600e3 && Object.entries(point.v).every(([id, n]) => last.v[id] === n)) return old.at; // nothing moved: nothing is written
  const at = await change(PULSE, (saved) => { const list = saved?.id === base.channel.id ? saved.at : []; const next = { id: base.channel.id, at: [...list.filter((p) => now - p.t < 8 * DAY), point].slice(-200) }; return { data: next, result: next.at }; });
  if (last && old.id === base.channel.id) for (const v of videos) { const mark = last.v[v.id] !== undefined && crossed(last.v[v.id], v.views); if (mark) { await event('views', `Lampas ${mark.toLocaleString('en-US')} views na ang “${v.title.slice(0, 60)}”`, 'warn'); break; } } // the phone rings when it has the alarm
  return at;
}
async function whole(days, fresh) {
  const { token, id } = await youtubeDoor();
  return kept(`${id}-${days}`, fresh, async () => {
    const base = await channelOf(token); const now = Date.now(); const to = dayOf(now); const from = days ? dayOf(now - (days - 1) * DAY) : dayOf(Date.parse(base.channel.since) || now - 3650 * DAY);
    const r = (...given) => report(token, from, to, ...given); const names = Object.keys(PARTS);
    const [total, before, ...rest] = await Promise.allSettled([r('', TOTALS), days ? report(token, dayOf(now - (2 * days - 1) * DAY), dayOf(now - days * DAY), '', TOTALS) : Promise.resolve([]), ...names.map((n) => PARTS[n](r))]);
    const out = { ...base, from, to, days, read: now, parts: Object.fromEntries(names.map((n, i) => [n, rest[i].status === 'fulfilled' ? rest[i].value : null])), total: total.status === 'fulfilled' ? total.value[0] || {} : null, before: before.status === 'fulfilled' ? before.value[0] || null : null };
    if (total.status === 'rejected') { console.error('Studio', total.reason.code, total.reason.message?.slice(0, 200)); out.need = needOf(total.reason); }
    if (!out.need) { const [ypp, starts, was] = await Promise.all([earning(token, now).catch(() => null), startsOf(token, base.videos, now).catch(() => []), days ? report(token, dayOf(now - (2 * days - 1) * DAY), dayOf(now - days * DAY), 'day', TOTALS, { sort: 'day' }).catch(() => null) : null]); Object.assign(out, { ypp, starts, was }); }
    out.pulse = await pulse(base).catch((error) => { console.warn('Pulse', error.message); return []; });
    for (const [i, n] of names.entries()) if (rest[i].status === 'rejected' && !out.need) console.warn('Studio part', n, rest[i].reason.message?.slice(0, 160));
    return out;
  });
}
/* ---------- one video: its words, its thumbnail, its comments ---------- */

const snippetOf = async (token, video) => { const [v] = (await read(`${DATA}/videos?${new URLSearchParams({ part: 'snippet,status', id: video })}`, token)).items || []; if (!v) throw new Problem('Wala na ang video na ito sa YouTube.'); return v; };
export const textsOf = async (token, video) => { const v = await snippetOf(token, video); return { title: v.snippet.title, about: v.snippet.description || '', tags: v.snippet.tags || [], privacy: v.status.privacyStatus }; };
// Sends something to Google and returns the answer; a refusal is told in words the owner can use.
export async function write(url, token, method, body, type = 'application/json') {
  let response; try { response = await fetch(url, { method, headers: { authorization: `Bearer ${token}`, 'content-type': type }, body, signal: AbortSignal.timeout(40000) }); } catch { throw new Problem('Hindi maabot ang YouTube. Tingnan muna sa Studio kung nabago na bago ulitin.'); }
  const got = await response.json().catch(() => ({})); if (response.ok && !got.error) return got;
  const words = String(got.error?.message || response.status).replace(/<[^>]+>/g, ''); console.error('Studio write', response.status, words.slice(0, 200));
  throw new Problem(/insufficient|scope/i.test(words) ? 'Kulang ang pahintulot. I-connect ulit ang YouTube sa Settings.' : /quota/i.test(words) ? 'Ubos na ang puwedeng gawin sa YouTube ngayong araw. Subukan bukas.' : /thumbnail/i.test(words) && response.status === 403 ? 'I-verify muna ang numero ng channel mo sa youtube.com/verify para makapaglagay ng thumbnail.' : `Ayaw ng YouTube: ${words.slice(0, 180)}`);
}
const VIDEO = /^[\w-]{11}$/;
export const forOwner = (work) => async (values, request) => {
  const no = await notOwner(request); if (no) return no;
  try { return Response.json(await work(values, request), { headers: { 'cache-control': 'no-store' } }); } catch (error) { if (error instanceof Problem || error.code === undefined) throw error; console.error('Studio', error.code, error.message.slice(0, 200)); throw new Problem('Hindi sumagot ang YouTube. Subukan ulit mamaya.'); }
};
export async function edit({ video, title, about, privacy, tags }) {
  if (!VIDEO.test(video || '') || typeof title !== 'string' || !title.trim() || title.length > 100 || typeof about !== 'string' || about.length > 5000 || !['public', 'unlisted', 'private'].includes(privacy) || !Array.isArray(tags) || tags.length > 60 || !tags.every((t) => typeof t === 'string' && t.length <= 100)) throw new Problem('Hanggang 100 letra ang title at 5,000 ang description.');
  const { token, id } = await youtubeDoor(); const v = await snippetOf(token, video); if (id !== 'mine' && v.snippet.channelId !== id) throw new Problem('Hindi sa channel mo ang video na ito.');
  const clean = (t) => t.replace(/[<>]/g, '').trim(); const { snippet: s, status: st } = v;
  // YouTube forgets every field that is not sent again.
  const body = { id: video, snippet: { title: clean(title), description: clean(about), tags: tags.map(clean).filter(Boolean), categoryId: s.categoryId || '22', ...(s.defaultLanguage && { defaultLanguage: s.defaultLanguage }), ...(s.defaultAudioLanguage && { defaultAudioLanguage: s.defaultAudioLanguage }) }, status: { privacyStatus: privacy, license: st.license, embeddable: st.embeddable, publicStatsViewable: st.publicStatsViewable, selfDeclaredMadeForKids: st.selfDeclaredMadeForKids ?? st.madeForKids ?? false, ...(st.publishAt && privacy === 'private' && { publishAt: st.publishAt }) } };
  const got = await write(`${DATA}/videos?part=snippet,status`, token, 'PUT', JSON.stringify(body)); const now = got.status?.privacyStatus || privacy;
  return { text: { title: got.snippet?.title || title, about: got.snippet?.description ?? about, tags: got.snippet?.tags || tags, privacy: now }, locked: now !== privacy };
}
async function cover({ video, image }) {
  if (!VIDEO.test(video || '') || typeof image !== 'string' || image.length > 2.8e6 || !/^[A-Za-z0-9+/]+=*$/.test(image)) throw new Problem('Hindi tama ang larawan.');
  const { token } = await youtubeDoor(); await write(`https://www.googleapis.com/upload/youtube/v3/thumbnails/set?${new URLSearchParams({ videoId: video, uploadType: 'media' })}`, token, 'POST', Buffer.from(image, 'base64'), 'image/jpeg'); return {};
}
async function comments({ video }) {
  if (!VIDEO.test(video || '')) throw new Problem('Hindi tama ang hiling.'); const { token, id } = await youtubeDoor(); let got;
  try { got = await read(`${DATA}/commentThreads?${new URLSearchParams({ part: 'snippet,replies', videoId: video, order: 'time', maxResults: '40', textFormat: 'plainText' })}`, token); } catch (error) { if (/disabled comments/i.test(error.message)) return { comments: [], off: true }; throw error; }
  return { comments: (got.items || []).map(({ id: ref, snippet, replies }) => { const top = snippet.topLevelComment.snippet; return { id: ref, who: String(top.authorDisplayName || '').slice(0, 60), text: String(top.textDisplay || '').slice(0, 1200), at: top.publishedAt, likes: top.likeCount || 0, replies: snippet.totalReplyCount || 0, mine: top.authorChannelId?.value === id, answered: Boolean(replies?.comments?.some((c) => c.snippet.authorChannelId?.value === id)) }; }) };
}
async function answer({ comment, text }) {
  if (!/^[\w.-]{10,80}$/.test(comment || '') || typeof text !== 'string' || !text.trim() || text.length > 1500) throw new Problem('Isulat ang sagot, hanggang 1,500 letra.');
  const { token } = await youtubeDoor(); await write(`${DATA}/comments?part=snippet`, token, 'POST', JSON.stringify({ snippet: { parentId: comment, textOriginal: text.trim() } })); return {};
}
async function one(video, days, fresh) {
  const { token, id } = await youtubeDoor(); const now = Date.now(); const to = dayOf(now); const from = days ? dayOf(now - (days - 1) * DAY) : '2008-01-01';
  return kept(`${id}-${days}-${video}`, fresh, async () => {
    const r = (d, m, more = {}) => report(token, from, to, d, m, { ...more, filters: `video==${video}` });
    const [text, stay, by, country, traffic] = await Promise.allSettled([textsOf(token, video), r('elapsedVideoTimeRatio', ['audienceWatchRatio', 'relativeRetentionPerformance']), r('day', ['views', 'engagedViews'], { sort: 'day' }), r('country', ['views'], { sort: '-views', maxResults: 25 }), r('insightTrafficSourceType', ['views'], { sort: '-views' })]);
    const of = (x) => (x.status === 'fulfilled' ? x.value : null); return { text: of(text), stay: of(stay), by: of(by), country: of(country), traffic: of(traffic), ...(by.status === 'rejected' && { need: needOf(by.reason) }) };
  });
}
export const studioActions = {
  studioEdit: forOwner(edit), studioCover: forOwner(cover), studioComments: forOwner(comments), studioReply: forOwner(answer),
  async studio({ days = 28, video = '', fresh = false }, request) {
    const no = await notOwner(request); if (no) return no;
    if (!RANGES.includes(days) || (video && !/^[\w-]{11}$/.test(video))) throw new Problem('Hindi tama ang hiling.');
    try { return Response.json(video ? await one(video, days, fresh === true) : await whole(days, fresh === true), { headers: { 'cache-control': 'no-store' } }); } catch (error) {
      if (error instanceof Problem || error.code === undefined) throw error;
      console.error('Studio', error.code, error.message.slice(0, 200)); throw new Problem(/quota/i.test(error.message) ? 'Ubos na ang tanong na pinapayagan ng YouTube ngayong araw. Subukan bukas.' : error.code === 401 || error.code === 403 ? 'Ayaw magpabasa ng YouTube. I-connect ulit ito sa Settings.' : 'Hindi sumagot ang YouTube. Subukan ulit mamaya.');
    }
  },
};
