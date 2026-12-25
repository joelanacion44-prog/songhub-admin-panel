// What YouTube Studio shows about the channel of the owner, for the page YouTube: the channel and its videos from the Data API, the rest from the Analytics API.
// Only reading. Kept for ten minutes, because every look asks for a dozen reports.
import { getCache } from '@vercel/functions';
import { notOwner } from './_session.js';
import { Problem } from './_store.js';
import { youtubeDoor } from './_social.js';

const DATA = 'https://www.googleapis.com/youtube/v3';
const REPORTS = 'https://youtubeanalytics.googleapis.com/v2/reports';
const RANGES = [7, 28, 90, 365, 0]; // days; 0: since the beginning
const KEEP = 600;
const cache = () => getCache({ namespace: 'eksena-studio' });
const dayOf = (time) => new Date(time).toISOString().slice(0, 10);
const DAY = 86400e3;

// One question to Google. Throws { code, words } when it is refused.
async function read(url, token) {
  let response;
  try { response = await fetch(url, { headers: { authorization: `Bearer ${token}` }, signal: AbortSignal.timeout(20000) }); } catch { throw Object.assign(new Error('Hindi maabot ang YouTube.'), { code: 0 }); }
  const body = await response.json().catch(() => ({}));
  if (response.ok && !body.error) return body;
  const words = String(body.error?.message || response.status);
  throw Object.assign(new Error(words), { code: response.status, reason: body.error?.errors?.[0]?.reason || body.error?.details?.[0]?.reason || '' });
}
// A report as a list of objects, named by its columns.
async function report(token, from, to, dimensions, metrics, more = {}) {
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
async function channelOf(token) {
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
const PARTS = {
  days: (r) => r('day', TOTALS, { sort: 'day' }),
  videos: (r) => r('video', ['views', 'engagedViews', 'estimatedMinutesWatched', 'averageViewDuration', 'averageViewPercentage', 'likes', 'comments', 'shares', 'subscribersGained'], { sort: '-views', maxResults: 200 }),
  country: (r) => r('country', ['views', 'estimatedMinutesWatched', 'averageViewPercentage'], { sort: '-views', maxResults: 100 }),
  traffic: (r) => r('insightTrafficSourceType', ['views', 'estimatedMinutesWatched'], { sort: '-views' }),
  search: (r) => r('insightTrafficSourceDetail', ['views', 'estimatedMinutesWatched'], { sort: '-views', maxResults: 25, filters: 'insightTrafficSourceType==YT_SEARCH' }),
  device: (r) => r('deviceType', ['views', 'estimatedMinutesWatched'], { sort: '-views' }),
  system: (r) => r('operatingSystem', ['views', 'estimatedMinutesWatched'], { sort: '-views' }),
  subbed: (r) => r('subscribedStatus', ['views', 'estimatedMinutesWatched']),
  people: (r) => r('ageGroup,gender', ['viewerPercentage']),
  shared: (r) => r('sharingService', ['shares'], { sort: '-shares', maxResults: 15 }),
};
async function kept(key, fresh, make) {
  const before = fresh ? null : await cache().get(key).catch(() => null);
  if (before) return before;
  const made = await make();
  if (!made.need || made.need.how === 'later') await cache().set(key, made, { ttl: made.need ? 60 : KEEP }).catch(() => {}); // after the owner has switched something on, it is asked again at once
  return made;
}
async function whole(days, fresh) {
  const { token, id } = await youtubeDoor();
  return kept(`${id}-${days}`, fresh, async () => {
    const base = await channelOf(token); const now = Date.now(); const to = dayOf(now); const from = days ? dayOf(now - (days - 1) * DAY) : dayOf(Date.parse(base.channel.since) || now - 3650 * DAY);
    const r = (...given) => report(token, from, to, ...given); const names = Object.keys(PARTS);
    const [total, before, ...rest] = await Promise.allSettled([r('', TOTALS), days ? report(token, dayOf(now - (2 * days - 1) * DAY), dayOf(now - days * DAY), '', TOTALS) : Promise.resolve([]), ...names.map((n) => PARTS[n](r))]);
    const out = { ...base, from, to, days, read: now, parts: Object.fromEntries(names.map((n, i) => [n, rest[i].status === 'fulfilled' ? rest[i].value : null])), total: total.status === 'fulfilled' ? total.value[0] || {} : null, before: before.status === 'fulfilled' ? before.value[0] || null : null };
    if (total.status === 'rejected') { console.error('Studio', total.reason.code, total.reason.message?.slice(0, 200)); out.need = needOf(total.reason); }
    for (const [i, n] of names.entries()) if (rest[i].status === 'rejected' && !out.need) console.warn('Studio part', n, rest[i].reason.message?.slice(0, 160));
    return out;
  });
}
async function one(video, days, fresh) {
  const { token, id } = await youtubeDoor(); const now = Date.now(); const to = dayOf(now); const from = days ? dayOf(now - (days - 1) * DAY) : '2008-01-01';
  return kept(`${id}-${days}-${video}`, fresh, async () => {
    const r = (d, m, more = {}) => report(token, from, to, d, m, { ...more, filters: `video==${video}` });
    const [stay, by, country, traffic] = await Promise.allSettled([r('elapsedVideoTimeRatio', ['audienceWatchRatio', 'relativeRetentionPerformance']), r('day', ['views', 'engagedViews'], { sort: 'day' }), r('country', ['views'], { sort: '-views', maxResults: 25 }), r('insightTrafficSourceType', ['views'], { sort: '-views' })]);
    const of = (x) => (x.status === 'fulfilled' ? x.value : null); return { stay: of(stay), by: of(by), country: of(country), traffic: of(traffic), ...(by.status === 'rejected' && { need: needOf(by.reason) }) };
  });
}
export const studioActions = {
  async studio({ days = 28, video = '', fresh = false }, request) {
    const no = await notOwner(request); if (no) return no;
    if (!RANGES.includes(days) || (video && !/^[\w-]{11}$/.test(video))) throw new Problem('Hindi tama ang hiling.');
    try { return Response.json(video ? await one(video, days, fresh === true) : await whole(days, fresh === true), { headers: { 'cache-control': 'no-store' } }); } catch (error) {
      if (error instanceof Problem || error.code === undefined) throw error;
      console.error('Studio', error.code, error.message.slice(0, 200)); throw new Problem(/quota/i.test(error.message) ? 'Ubos na ang tanong na pinapayagan ng YouTube ngayong araw. Subukan bukas.' : error.code === 401 || error.code === 403 ? 'Ayaw magpabasa ng YouTube. I-connect ulit ito sa Settings.' : 'Hindi sumagot ang YouTube. Subukan ulit mamaya.');
    }
  },
};
