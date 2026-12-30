// The social media accounts of the owner and posting to them. Tokens are stored encrypted, and never go to the browser.
import { cleanTags } from '../tag-words.js';
import { createHmac } from 'node:crypto';
import { get } from '@vercel/blob';
import { originOf, sealState, validState } from './_oauth.js';
import { load as read, Problem, save as write } from './_store.js';

const FILE = 'settings/accounts.json';
const META = 'https://graph.facebook.com/v25.0';
const GOOGLE = 'https://oauth2.googleapis.com/token';
const YOUTUBE = 'https://www.googleapis.com/youtube/v3';
const COMMENTS = 'https://www.googleapis.com/auth/youtube.force-ssl';
const MAX_YOUTUBE = 150 * 1024 * 1024; // what can be passed on before the function is stopped
export const DIRECT = ['youtube', 'facebook', 'instagram'];
export { Problem };
export const PRIVACY = ['public', 'unlisted', 'private'];
const NAMES = { youtube: 'YouTube', facebook: 'Facebook', instagram: 'Instagram' };

const wait = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });
const load = async () => (await read(FILE)).data || {};
const save = (accounts) => write(FILE, accounts);

export async function ask(url, init, from) {
  let response;
  try { response = await fetch(url, { ...init, signal: AbortSignal.timeout(50000) }); } catch { throw new Problem(`Hindi maabot ang ${from}. Subukan ulit.`); }
  const body = await response.json().catch(() => ({}));
  if (response.ok && !body.error) return { response, body };
  const detail = body.error_description || body.error?.message || body.error || response.status;
  console.error(`${from} refused`, response.status, JSON.stringify(detail).slice(0, 300));
  if (body.error?.code === 190 || body.error === 'invalid_grant') throw new Problem(`Paso na ang koneksiyon sa ${from}. I-connect ulit sa Settings.`);
  throw new Problem(`Ayaw ng ${from}: ${String(detail).slice(0, 200)}`);
}
export const form = (values) => ({ method: 'POST', body: new URLSearchParams(values) });
const meta = (path, values) => `${META}/${path}?${new URLSearchParams(values)}`;
// With the app secret as proof, a token that leaked is of no use without the secret.
const proof = (token, key) => ({ access_token: token, ...(key && { appsecret_proof: createHmac('sha256', key).update(token).digest('hex') }) });
const asPage = ({ token, key }) => proof(token, key);

/* ---------- connecting ---------- */

// What the owner can allow on Facebook, and the permissions that belong to it.
const ALLOW = {
  post: ['pages_manage_posts'],
  comments: ['pages_read_user_content', 'pages_manage_engagement'],
  chat: ['pages_messaging'],
  instagram: ['instagram_basic', 'instagram_content_publish'],
};
const BASIC = ['pages_show_list', 'pages_read_engagement'];
const canDo = (scopes) => Object.keys(ALLOW).filter((id) => ALLOW[id].every((scope) => scopes.includes(scope)));

// What the page may know: names, no keys. can: what the owner allowed; pages: the Pages to choose from after a login.
export async function accounts() {
  const { youtube, facebook, instagram, choice } = await load();
  return {
    youtube: youtube?.refresh ? { name: youtube.name, can: youtube.can || ['post'] } : null,
    facebook: facebook ? { name: facebook.name, can: facebook.can || ['post'] } : null,
    instagram: instagram ? { name: instagram.name } : null,
    ...(choice?.exp > Date.now() && { pages: choice.pages.map(({ id, name }) => ({ id, name })) }),
  };
}
export async function forget(platform) {
  if (!DIRECT.includes(platform)) throw new Problem('Hindi kilala ang account.');
  const { [platform]: gone, ...rest } = await load();
  await save(rest);
  // Google also forgets the site; when that fails, the token is gone from here anyway.
  if (gone?.refresh) await fetch('https://oauth2.googleapis.com/revoke', { ...form({ token: gone.refresh }), signal: AbortSignal.timeout(8000) }).catch(() => {});
}
// The apps that the owner made at Google and Meta; the sign-in of the owner uses the same ones.
export async function clients() {
  const { youtube, facebook, login } = await load();
  const meta_ = [login, facebook].find((a) => a?.app && a.key);
  return { google: youtube?.id ? { id: youtube.id, key: youtube.key } : null, facebook: meta_ ? { id: meta_.app, key: meta_.key } : null };
}
const backOf = (request, name) => `${originOf(request)}/oauth/${name}`;
const back = (note) => new Response(null, { status: 303, headers: { location: `/settings.html#${note}`, 'cache-control': 'no-store', 'referrer-policy': 'no-referrer' } });

export async function connectYoutube(request, { id, key }) {
  if (!/^[\w.-]{10,200}\.apps\.googleusercontent\.com$/.test(id || '') || !/^[\w-]{10,200}$/.test(key || '')) throw new Problem('Hindi tama ang Client ID o Client secret. Kopyahin ulit mula sa Google.');
  const all = await load();
  await save({ ...all, youtube: all.youtube?.id === id ? { ...all.youtube, key } : { id, key } }); // the connection that works stays until the new one is there
  const url = new URL('https://accounts.google.com/o/oauth2/v2/auth');
  url.search = new URLSearchParams({ client_id: id, redirect_uri: backOf(request, 'youtube'), response_type: 'code', access_type: 'offline', prompt: 'consent', scope: `https://www.googleapis.com/auth/youtube.upload https://www.googleapis.com/auth/youtube.readonly ${COMMENTS} https://www.googleapis.com/auth/yt-analytics.readonly`, state: sealState('youtube') });
  return { url: url.href };
}
// Google sends the owner back here.
export async function youtubeBack(request) {
  const given = new URL(request.url).searchParams;
  if (!validState(given.get('state'), 'youtube') || !given.get('code')) return back('youtube-hindi');
  try {
    const all = await load();
    const { id, key } = all.youtube || {};
    if (!id) return back('youtube-hindi');
    const { body } = await ask(GOOGLE, form({ code: given.get('code'), client_id: id, client_secret: key, redirect_uri: backOf(request, 'youtube'), grant_type: 'authorization_code' }), 'Google');
    if (!body.refresh_token) return back('youtube-hindi');
    const channel = (await ask(`${YOUTUBE}/channels?part=snippet&mine=true`, { headers: { authorization: `Bearer ${body.access_token}` } }, 'YouTube')).body.items?.[0];
    await save({ ...all, youtube: { id, key, refresh: body.refresh_token, name: channel?.snippet?.title || 'YouTube', channel: channel?.id || '', can: ['post', ...(String(body.scope).includes(COMMENTS) && channel?.id ? ['comments'] : [])] } });
    return back('youtube-ok');
  } catch (error) { console.error('YouTube connection', error.message); return back('youtube-hindi'); }
}

// The Pages of a person. One login opens the Page and the Instagram account that belongs to it.
async function pagesOf(user, app, key) {
  const { body } = await ask(meta('me/accounts', { fields: 'id,name,access_token,instagram_business_account{id,username}', limit: 50, ...proof(user, key) }), {}, 'Facebook');
  if (!body.data?.length) throw new Problem('Walang nakitang Facebook Page. Kailangan ng Page na ikaw ang admin, at ang pahintulot na pages_show_list.');
  const allowed = (await ask(meta('me/permissions', proof(user, key)), {}, 'Facebook')).body.data || [];
  const can = canDo(allowed.filter((p) => p.status === 'granted').map((p) => p.permission));
  return body.data.map((p) => ({ id: p.id, name: p.name, token: p.access_token, insta: p.instagram_business_account || null, can, app, key }));
}
async function usePage({ insta, can, ...page }) {
  const { choice, ...all } = await load();
  await save({ ...all, facebook: { ...page, can }, ...(insta && can.includes('instagram') && { instagram: { id: insta.id, name: insta.username, token: page.token, key: page.key } }) });
  return { facebook: page.name, instagram: insta && can.includes('instagram') ? insta.username : '' };
}
const longLived = async (user, app, key) => (await ask(meta('oauth/access_token', { grant_type: 'fb_exchange_token', client_id: app, client_secret: key, fb_exchange_token: user }), {}, 'Facebook')).body.access_token;

export async function connectFacebook(request, { app, key, want }) {
  const asked = Array.isArray(want) ? Object.keys(ALLOW).filter((id) => want.includes(id)) : [];
  if (!/^\d{5,30}$/.test(app || '') || !/^[0-9a-f]{20,64}$/i.test(key || '')) throw new Problem('Hindi tama ang App ID o App Secret. Kopyahin ulit mula sa Meta for Developers.');
  if (!asked.length) throw new Problem('Pumili ng kahit isang puwedeng gawin ng bot.');
  await save({ ...await load(), login: { app, key } });
  const url = new URL('https://www.facebook.com/v25.0/dialog/oauth');
  url.search = new URLSearchParams({ client_id: app, redirect_uri: backOf(request, 'facebook'), response_type: 'code', scope: [...BASIC, ...asked.flatMap((id) => ALLOW[id])].join(','), state: sealState('facebook'), auth_type: 'rerequest' });
  return { url: url.href };
}
// Facebook sends the owner back here. With several Pages, the settings page asks which one.
export async function facebookBack(request) {
  const given = new URL(request.url).searchParams;
  if (!validState(given.get('state'), 'facebook') || !given.get('code')) return back('facebook-hindi');
  try {
    const { login, ...all } = await load();
    if (!login) return back('facebook-hindi');
    const { app, key } = login;
    const { body } = await ask(meta('oauth/access_token', { client_id: app, client_secret: key, redirect_uri: backOf(request, 'facebook'), code: given.get('code') }), {}, 'Facebook');
    const pages = await pagesOf(await longLived(body.access_token, app, key), app, key);
    await save({ ...all, ...(pages.length > 1 && { choice: { pages, exp: Date.now() + 3600e3 } }) });
    if (pages.length > 1) return back('facebook-page');
    await usePage(pages[0]);
    return back('facebook-ok');
  } catch (error) { console.error('Facebook connection', error.message); return back(error.message.startsWith('Walang nakitang') ? 'facebook-walang-page' : 'facebook-hindi'); }
}
export async function choosePage({ page }) {
  const { choice } = await load();
  const chosen = choice?.exp > Date.now() && choice.pages.find((p) => p.id === page);
  if (!chosen) throw new Problem('Luma na ang pagpili. Mag-login ulit sa Facebook.');
  return usePage(chosen);
}
// The other way: a token that the owner made on the site of Meta.
export async function connectMeta({ app = '', key = '', token, page = '' }) {
  if (typeof token !== 'string' || token.length < 20 || token.length > 1000 || !/^\d*$/.test(app) || !/^\w*$/.test(key)) throw new Problem('Hindi tama ang token. Kopyahin ulit mula sa Facebook.');
  const user = app && key ? await longLived(token.trim(), app, key) : token.trim();
  const pages = await pagesOf(user, app, app && key);
  const chosen = pages.length === 1 ? pages[0] : pages.find((p) => p.id === page);
  return chosen ? usePage(chosen) : { pages: pages.map(({ id, name }) => ({ id, name })) };
}

/* ---------- posting ---------- */

// path: the video in the private storage; link: an address where it can be fetched for some hours.
// What the last videos and posts did, as lines for the Analysis bot. Only numbers of the owner's own accounts.
export async function numbers() {
  const { youtube, facebook } = await load();
  if (!youtube?.refresh && !facebook) throw new Problem('Wala pang naka-connect na account. I-connect ang YouTube o Facebook sa Settings, o i-paste ang numbers.');
  const day = (time) => String(time).slice(0, 10);
  const words = (text) => String(text || '').replace(/\s+/g, ' ').slice(0, 80);
  const read_ = {
    async youtube() {
      const init = { headers: { authorization: `Bearer ${await googleToken(youtube)}` } };
      const get_ = async (path, values) => (await ask(`${YOUTUBE}/${path}?${new URLSearchParams(values)}`, init, 'YouTube')).body.items || [];
      const [channel] = await get_('channels', { part: 'contentDetails,statistics', mine: 'true' });
      const list = channel?.contentDetails?.relatedPlaylists?.uploads;
      const ids = list ? (await get_('playlistItems', { part: 'contentDetails', playlistId: list, maxResults: 10 })).map((i) => i.contentDetails.videoId) : [];
      const videos = ids.length ? await get_('videos', { part: 'snippet,statistics', id: ids.join() }) : [];
      return [`YouTube, ${channel?.statistics?.subscriberCount ?? '?'} subscribers`, ...videos.map(({ snippet, statistics: n = {} }) => `${day(snippet.publishedAt)} "${words(snippet.title)}": ${n.viewCount ?? '?'} views, ${n.likeCount ?? '?'} likes, ${n.commentCount ?? '?'} comments`)];
    },
    async facebook() {
      const { id, ...page } = facebook;
      const { body } = await ask(meta(`${id}/published_posts`, { fields: 'message,created_time,shares,comments.limit(0).summary(true),reactions.limit(0).summary(true)', limit: 10, ...asPage(page) }), {}, 'Facebook');
      return ['Facebook', ...(body.data || []).map((p) => `${day(p.created_time)} "${words(p.message)}": ${p.reactions?.summary?.total_count ?? '?'} reactions, ${p.comments?.summary?.total_count ?? '?'} comments, ${p.shares?.count ?? 0} shares`)];
    },
  };
  const all = await Promise.allSettled([youtube?.refresh && read_.youtube(), facebook && read_.facebook()].filter(Boolean));
  const lines = all.flatMap((r) => (r.status === 'fulfilled' && r.value.length > 1 ? r.value : []));
  if (lines.length) return lines.join('\n').slice(0, 3500);
  const bad = all.find((r) => r.status === 'rejected')?.reason;
  if (bad && !(bad instanceof Problem)) throw bad;
  throw bad || new Problem('Wala pang post o video na mababasa ang numbers.');
}
// For the page with the numbers: a key that only lasts an hour, and which channel it is.
export async function youtubeDoor() { const { youtube } = await load(); if (!youtube?.refresh) throw new Problem('Hindi pa nakakonekta ang YouTube. I-connect ito sa Settings.'); return { token: await googleToken(youtube), id: youtube.channel || 'mine' }; }
const googleToken = async ({ id, key, refresh }) => (await ask(GOOGLE, form({ client_id: id, client_secret: key, refresh_token: refresh, grant_type: 'refresh_token' }), 'YouTube')).body.access_token;
const POST = {
  async youtube(account, { path, title, text, privacy, tags, due }) {
    const token = await googleToken(account);
    const file = await get(path, { access: 'private' });
    if (!file?.stream) throw new Problem('Wala na ang video na ito.');
    if (file.blob.size > MAX_YOUTUBE) throw new Problem('Hanggang 150 MB lang ang kayang i-post nang diretso. I-download ang video at i-upload sa YouTube.');
    const type = 'video/mp4';
    const { response } = await ask('https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status', {
      method: 'POST',
      headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json; charset=UTF-8', 'x-upload-content-type': type, 'x-upload-content-length': String(file.blob.size) },
      body: JSON.stringify({ snippet: { title: (title || 'Video').replace(/[<>]/g, '').slice(0, 100), description: text.replace(/[<>]/g, '').slice(0, 4900), ...(tags.length && { tags }), categoryId: '22' }, status: { privacyStatus: due ? 'private' : privacy, ...(due && { publishAt: new Date(due).toISOString() }), selfDeclaredMadeForKids: false } }),
    }, 'YouTube');
    const place = response.headers.get('location');
    if (!place) throw new Problem('Hindi tinanggap ng YouTube ang video. Subukan ulit.');
    const { body } = await ask(place, { method: 'PUT', headers: { 'content-type': type, 'content-length': String(file.blob.size) }, body: file.stream, duplex: 'half' }, 'YouTube');
    return { url: `https://youtu.be/${body.id}`, ...(due && body.status?.publishAt ? { due } : { locked: privacy !== 'private' && body.status?.privacyStatus === 'private' }) };
  },
  async facebook({ id, ...account }, { link, title, text, due }) {
    const { body } = await ask(`${META}/${id}/videos`, form({ file_url: await link(), title: title.slice(0, 250), description: text, ...(due && { published: 'false', scheduled_publish_time: String(Math.floor(due / 1000)) }), ...asPage(account) }), 'Facebook');
    return { url: `https://www.facebook.com/${body.id}`, ...(due && { due }) };
  },
  async instagram(account, { link, title, text }) {
    const caption = [title, text].filter(Boolean).join('\n\n').slice(0, 2200);
    const { body } = await ask(`${META}/${account.id}/media`, form({ media_type: 'REELS', video_url: await link(), caption, ...asPage(account) }), 'Instagram');
    return finishInstagram(account, body.id);
  },
};
// Instagram prepares the video first. When that takes long, the page asks again with the number of the draft.
async function finishInstagram({ id, ...account }, draft) {
  for (let i = 0; i < 9; i++) {
    const { body } = await ask(meta(draft, { fields: 'status_code,status', ...asPage(account) }), {}, 'Instagram');
    if (['ERROR', 'EXPIRED'].includes(body.status_code)) throw new Problem(`Hindi tinanggap ng Instagram ang video. ${String(body.status || '').slice(0, 150)}`);
    if (body.status_code === 'FINISHED') {
      const { body: made } = await ask(`${META}/${id}/media_publish`, form({ creation_id: draft, ...asPage(account) }), 'Instagram');
      const link = await ask(meta(made.id, { fields: 'permalink', ...asPage(account) }), {}, 'Instagram').catch(() => null);
      return { url: link?.body.permalink || 'https://www.instagram.com/' };
    }
    await wait(4000);
  }
  return { draft };
}
// Returns { url, locked } or { draft } when Instagram is not ready yet.
export async function publish(platform, { path, link, title = '', text = '', privacy = 'public', draft = '', tags = '', due = 0 }) {
  if (!DIRECT.includes(platform) || !PRIVACY.includes(privacy) || typeof title !== 'string' || typeof text !== 'string' || text.length > 5000) throw new Problem('Hindi tama ang ipo-post.');
  if (due && (!Number.isFinite(due) || due < Date.now() + 10 * 60e3 || due > Date.now() + 9 * 24 * 3600e3)) throw new Problem('Hindi tama ang oras ng schedule. Mula 10 minuto hanggang isang linggo lang.');
  if (due && platform === 'youtube' && privacy !== 'public') throw new Problem('Public lang ang puwedeng i-schedule sa YouTube, dahil ginagawa nitong public ang video sa oras na iyon.');
  const account = (await load())[platform];
  if (!account || (platform === 'youtube' && !account.refresh)) throw new Problem(`Hindi pa nakakonekta ang ${NAMES[platform]}. Gawin ito sa Settings.`);
  if (draft) {
    if (platform !== 'instagram' || !/^\d{5,30}$/.test(draft)) throw new Problem('Hindi tama ang ipo-post.');
    return finishInstagram(account, draft);
  }
  return POST[platform](account, { path, link, title: title.trim(), text: text.trim(), privacy, due, tags: cleanTags(tags) });
}
// The thumbnail of a video that is on YouTube already. YouTube itself asks to wait until the video is processed, or a Short may not take it.
// last: do not wait any longer. Returns { state: 'ok' | 'wait' | 'bad', why }.
export async function coverYoutube(video, path, last = false) {
  const { youtube } = await load();
  if (!youtube?.refresh) return { state: 'bad', why: 'Hindi pa nakakonekta ang YouTube.' };
  const picture = await get(path, { access: 'private' });
  if (!picture?.stream) return { state: 'bad', why: 'Walang thumbnail na naipadala.' };
  try {
    const headers = { authorization: `Bearer ${await googleToken(youtube)}` };
    if (!last) {
      const { body } = await ask(`${YOUTUBE}/videos?${new URLSearchParams({ part: 'processingDetails', id: video })}`, { headers }, 'YouTube');
      if ((body.items?.[0]?.processingDetails?.processingStatus || 'processing') === 'processing') return { state: 'wait' };
    }
    await ask(`https://www.googleapis.com/upload/youtube/v3/thumbnails/set?${new URLSearchParams({ videoId: video, uploadType: 'media' })}`, { method: 'POST', headers: { ...headers, 'content-type': 'image/jpeg' }, body: await new Response(picture.stream).arrayBuffer() }, 'YouTube');
    return { state: 'ok' };
  } catch (error) {
    if (!(error instanceof Problem)) throw error;
    if (!last && error.message.startsWith('Hindi maabot')) return { state: 'wait' };
    return { state: 'bad', why: /permission/i.test(error.message) ? 'Hindi pa pinapayagan ng YouTube ang channel mo na maglagay ng sariling thumbnail. I-verify ang numero mo sa youtube.com/verify.' : error.message };
  }
}
// Photos on the Facebook Page. Several photos are sent up unseen first and then shown together in one post.
// The first comment of the owner under a video that is on YouTube already; the same answers as coverYoutube. YouTube has no way for an app to pin it.
export async function commentYoutube(video, text, last = false) {
  const said = String(text || '').replace(/\s+/g, ' ').trim().slice(0, 900); if (!said) return { state: 'bad', why: 'Walang nakasulat na comment.' };
  const { youtube } = await load();
  if (!youtube?.refresh) return { state: 'bad', why: 'Hindi pa nakakonekta ang YouTube.' };
  if (!youtube.can?.includes('comments')) return { state: 'bad', why: 'Hindi pa pinapayagan ang pag-comment. I-connect ulit ang YouTube sa Settings at lagyan ng check ang lahat.' };
  try {
    const headers = { authorization: `Bearer ${await googleToken(youtube)}` };
    const { body } = await ask(`${YOUTUBE}/videos?${new URLSearchParams({ part: 'processingDetails,status', id: video })}`, { headers }, 'YouTube'); const found = body.items?.[0];
    if (found?.status?.privacyStatus === 'private') return { state: 'bad', why: 'Private ang video, at walang comment sa private na video.' };
    if (!last && (found?.processingDetails?.processingStatus || 'processing') === 'processing') return { state: 'wait' };
    const own = await ask(`${YOUTUBE}/commentThreads?${new URLSearchParams({ part: 'snippet', videoId: video, maxResults: 50, order: 'time', textFormat: 'plainText' })}`, { headers }, 'YouTube').catch(() => null); // sent once already, but the answer was lost
    if (own?.body.items?.some((t) => t.snippet.topLevelComment.snippet.authorChannelId?.value === youtube.channel)) return { state: 'ok' };
    await ask(`${YOUTUBE}/commentThreads?part=snippet`, { method: 'POST', headers: { ...headers, 'content-type': 'application/json' }, body: JSON.stringify({ snippet: { videoId: video, topLevelComment: { snippet: { textOriginal: said } } } }) }, 'YouTube');
    return { state: 'ok' };
  } catch (error) {
    if (!(error instanceof Problem)) throw error;
    return !last && error.message.startsWith('Hindi maabot') ? { state: 'wait' } : { state: 'bad', why: error.message };
  }
}
export async function publishPhotos({ links, text = '' }) {
  if (typeof text !== 'string' || text.length > 5000) throw new Problem('Masyadong mahaba ang caption.');
  const { facebook } = await load();
  if (!facebook) throw new Problem('Hindi pa nakakonekta ang Facebook. Gawin ito sa Settings.');
  const send = async (url, more) => (await ask(`${META}/${facebook.id}/photos`, form({ url, ...more, ...asPage(facebook) }), 'Facebook')).body;
  if (links.length === 1) {
    const made = await send(links[0], { message: text.trim() });
    return { url: `https://www.facebook.com/${made.post_id || made.id}` };
  }
  const ids = [];
  for (const link of links) ids.push((await send(link, { published: 'false' })).id); // one by one keeps the order and spares the limit
  const { body } = await ask(`${META}/${facebook.id}/feed`, form({ message: text.trim(), ...Object.fromEntries(ids.map((id, i) => [`attached_media[${i}]`, JSON.stringify({ media_fbid: id })])), ...asPage(facebook) }), 'Facebook');
  return { url: `https://www.facebook.com/${body.id}` };
}

/* ---------- comments and chat ---------- */

// Each reader returns { open, settled }. open: what waits for an answer, as { id, ref, who, person, text, at, about, link, before };
// settled: the ids that the owner or somebody else on the account has answered already.
const DAY = 86400e3;
const words = (value, most) => String(value ?? '').trim().slice(0, most);
const READ = {
  async facebook({ id, ...account }) {
    const inside = 'id,message,created_time,from{id,name},permalink_url';
    const { body } = await ask(meta(`${id}/feed`, { limit: 25, fields: `id,message,permalink_url,comments.limit(40).order(reverse_chronological){${inside},comments.limit(20){${inside}}}`, ...asPage(account) }), {}, 'Facebook');
    const open = [];
    const settled = [];
    for (const post of body.data || []) {
      for (const comment of post.comments?.data || []) {
        if (comment.from?.id === id) continue;
        const under = comment.comments?.data || [];
        const last = under.filter((c) => c.from?.id === id).map((c) => Date.parse(c.created_time)).sort((a, b) => b - a)[0] || 0;
        // Answers of other people under a comment are their own talk, so only the comment itself and what its writer adds count.
        for (const one of [comment, ...under.filter((c) => c.from?.id && c.from.id === comment.from?.id)]) {
          if (last >= Date.parse(one.created_time)) { settled.push(one.id); continue; }
          open.push({ id: one.id, ref: comment.id, who: words(one.from?.name, 80), person: one.from?.id || '', text: words(one.message, 1500), at: Date.parse(one.created_time), about: words(post.message, 400), link: one.permalink_url || post.permalink_url || '', before: one === comment ? [] : [{ me: false, text: words(comment.message, 300) }] });
        }
      }
    }
    return { open, settled };
  },
  async messenger({ id, ...account }) {
    const { body } = await ask(meta(`${id}/conversations`, { platform: 'messenger', limit: 20, fields: 'id,updated_time,messages.limit(10){id,message,created_time,from}', ...asPage(account) }), {}, 'Facebook');
    const open = [];
    const settled = [];
    for (const chat of body.data || []) {
      const all = (chat.messages?.data || []).map((m) => ({ id: m.id, me: m.from?.id === id, from: m.from, text: words(m.message, 1500), at: Date.parse(m.created_time) })).sort((a, b) => a.at - b.at);
      const last = all.at(-1);
      if (!last) continue;
      settled.push(...all.filter((m) => !m.me && m !== last).map((m) => m.id));
      if (last.me) continue;
      // Several short messages in a row are one question.
      const start = all.findLastIndex((m) => m.me) + 1;
      const text = all.slice(start).map((m) => m.text).filter(Boolean).join('\n').slice(-1500);
      open.push({ id: last.id, ref: last.from.id, who: words(last.from.name, 80), person: last.from.id, text, at: last.at, about: '', link: 'https://business.facebook.com/latest/inbox', before: all.slice(0, start).slice(-6).map(({ me, text: t, at }) => ({ me, text: t.slice(0, 300), at })) });
    }
    return { open, settled };
  },
  async youtube(account) {
    const headers = { authorization: `Bearer ${await googleToken(account)}` };
    const { body } = await ask(`${YOUTUBE}/commentThreads?${new URLSearchParams({ part: 'snippet,replies', allThreadsRelatedToChannelId: account.channel, order: 'time', maxResults: 50, textFormat: 'plainText' })}`, { headers }, 'YouTube');
    const threads = body.items || [];
    const videos = [...new Set(threads.map((t) => t.snippet.videoId).filter(Boolean))].slice(0, 50);
    const titles = videos.length ? Object.fromEntries((await ask(`${YOUTUBE}/videos?${new URLSearchParams({ part: 'snippet', id: videos.join() })}`, { headers }, 'YouTube')).body.items.map((v) => [v.id, v.snippet.title])) : {};
    const open = [];
    const settled = [];
    for (const { id, snippet, replies } of threads) {
      const top = snippet.topLevelComment.snippet;
      const by = (c) => c.authorChannelId?.value;
      if (by(top) === account.channel) continue;
      if (replies?.comments?.some((c) => by(c.snippet) === account.channel)) { settled.push(id); continue; }
      open.push({ id, ref: id, who: words(top.authorDisplayName, 80), person: by(top) || '', text: words(top.textDisplay, 1500), at: Date.parse(top.publishedAt), about: words(titles[snippet.videoId], 200), link: snippet.videoId ? `https://www.youtube.com/watch?v=${snippet.videoId}&lc=${id}` : '', before: [] });
    }
    return { open, settled };
  },
};
const SEND = {
  async facebook(account, { ref }, message) { await ask(`${META}/${ref}/comments`, form({ message, ...asPage(account) }), 'Facebook'); },
  async messenger({ id, ...account }, { ref }, text) {
    await ask(`${META}/${id}/messages`, form({ recipient: JSON.stringify({ id: ref }), message: JSON.stringify({ text }), messaging_type: 'RESPONSE', ...asPage(account) }), 'Messenger');
  },
  async youtube(account, { ref }, textOriginal) {
    await ask(`${YOUTUBE}/comments?part=snippet`, { method: 'POST', headers: { authorization: `Bearer ${await googleToken(account)}`, 'content-type': 'application/json' }, body: JSON.stringify({ snippet: { parentId: ref, textOriginal } }) }, 'YouTube');
  },
};
export const WAYS = { facebook: { name: 'Facebook comments', needs: 'comments', days: 3, most: 1500 }, messenger: { name: 'Messenger', needs: 'chat', days: 23 / 24, most: 1900 }, youtube: { name: 'YouTube comments', needs: 'comments', days: 3, most: 1500 } };
const accountFor = (all, way) => {
  const account = all[way === 'messenger' ? 'facebook' : way];
  return account?.can?.includes(WAYS[way].needs) ? account : null;
};
// Which of the ways are connected with enough permission to answer.
export async function openWays() { const all = await load(); return Object.keys(WAYS).filter((way) => accountFor(all, way)); }
export async function readWay(way) {
  const account = accountFor(await load(), way);
  if (!account) throw new Problem(`Wala pang pahintulot para sa ${WAYS[way].name}. Mag-login ulit sa Settings.`);
  const { open, settled } = await READ[way](account);
  const oldest = Date.now() - WAYS[way].days * DAY;
  return { open: open.filter((o) => o.id && o.at > oldest), settled };
}
export async function sendWay(way, item, text) {
  const account = accountFor(await load(), way);
  if (!account) throw new Problem(`Wala pang pahintulot para sa ${WAYS[way].name}. Mag-login ulit sa Settings.`);
  await SEND[way](account, item, text);
}
