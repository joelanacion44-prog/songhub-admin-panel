// The social media accounts of the owner and posting to them. Tokens are stored encrypted, and never go to the browser.
import { createCipheriv, createDecipheriv, createHmac, randomBytes } from 'node:crypto';
import { get, put } from '@vercel/blob';
import { originOf, sealState, validState } from './_oauth.js';

const FILE = 'settings/accounts.json';
const META = 'https://graph.facebook.com/v25.0';
const GOOGLE = 'https://oauth2.googleapis.com/token';
const MAX_YOUTUBE = 150 * 1024 * 1024; // what can be passed on before the function is stopped
export const DIRECT = ['youtube', 'facebook', 'instagram'];
export const PRIVACY = ['public', 'unlisted', 'private'];
const NAMES = { youtube: 'YouTube', facebook: 'Facebook', instagram: 'Instagram' };

// A problem that may be shown to the user.
export class Problem extends Error {}
const wait = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });

// The key comes from the password of the editor, so a new password makes the saved accounts unreadable.
const secret = () => createHmac('sha256', process.env.EDITOR_PASSWORD.trim()).update('accounts-1').digest();
export function lock(data) {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', secret(), iv);
  const body = Buffer.concat([cipher.update(JSON.stringify(data)), cipher.final()]);
  return JSON.stringify({ iv: iv.toString('base64'), tag: cipher.getAuthTag().toString('base64'), body: body.toString('base64') });
}
export function unlock(text) {
  const { iv, tag, body } = JSON.parse(text);
  const cipher = createDecipheriv('aes-256-gcm', secret(), Buffer.from(iv, 'base64'), { authTagLength: 16 });
  cipher.setAuthTag(Buffer.from(tag, 'base64'));
  return JSON.parse(Buffer.concat([cipher.update(Buffer.from(body, 'base64')), cipher.final()]));
}
async function load() {
  const found = await get(FILE, { access: 'private', useCache: false });
  if (!found?.stream) return {};
  const text = await new Response(found.stream).text();
  try { return unlock(text); } catch { return {}; }
}
const save = (accounts) => put(FILE, lock(accounts), { access: 'private', allowOverwrite: true, contentType: 'application/json', cacheControlMaxAge: 60 });

async function ask(url, init, from) {
  let response;
  try { response = await fetch(url, { ...init, signal: AbortSignal.timeout(50000) }); } catch { throw new Problem(`Hindi maabot ang ${from}. Subukan ulit.`); }
  const body = await response.json().catch(() => ({}));
  if (response.ok && !body.error) return { response, body };
  const detail = body.error_description || body.error?.message || body.error || response.status;
  console.error(`${from} refused`, response.status, JSON.stringify(detail).slice(0, 300));
  if (body.error?.code === 190 || body.error === 'invalid_grant') throw new Problem(`Paso na ang koneksiyon sa ${from}. I-connect ulit sa Settings.`);
  throw new Problem(`Ayaw ng ${from}: ${String(detail).slice(0, 200)}`);
}
const form = (values) => ({ method: 'POST', body: new URLSearchParams(values) });
const meta = (path, values) => `${META}/${path}?${new URLSearchParams(values)}`;

/* ---------- connecting ---------- */

// What the page may know: names, no keys.
export async function accounts() {
  const { youtube, facebook, instagram } = await load();
  return { youtube: youtube?.refresh ? { name: youtube.name } : null, facebook: facebook ? { name: facebook.name } : null, instagram: instagram ? { name: instagram.name } : null };
}
export async function forget(platform) {
  if (!DIRECT.includes(platform)) throw new Problem('Hindi kilala ang account.');
  const { [platform]: gone, ...rest } = await load();
  await save(rest);
}
const backOf = (request) => `${originOf(request)}/oauth/youtube`;
export async function connectYoutube(request, { id, key }) {
  if (!/^[\w.-]{10,200}\.apps\.googleusercontent\.com$/.test(id || '') || !/^[\w-]{10,200}$/.test(key || '')) throw new Problem('Hindi tama ang Client ID o Client secret. Kopyahin ulit mula sa Google.');
  await save({ ...await load(), youtube: { id, key } });
  const url = new URL('https://accounts.google.com/o/oauth2/v2/auth');
  url.search = new URLSearchParams({ client_id: id, redirect_uri: backOf(request), response_type: 'code', access_type: 'offline', prompt: 'consent', scope: 'https://www.googleapis.com/auth/youtube.upload https://www.googleapis.com/auth/youtube.readonly', state: sealState() });
  return { url: url.href };
}
// Google sends the owner back here.
export async function youtubeBack(request) {
  const given = new URL(request.url).searchParams;
  const back = (note) => new Response(null, { status: 303, headers: { location: `/settings.html#${note}`, 'cache-control': 'no-store', 'referrer-policy': 'no-referrer' } });
  if (!validState(given.get('state')) || !given.get('code')) return back('youtube-hindi');
  try {
    const all = await load();
    const { id, key } = all.youtube || {};
    if (!id) return back('youtube-hindi');
    const { body } = await ask(GOOGLE, form({ code: given.get('code'), client_id: id, client_secret: key, redirect_uri: backOf(request), grant_type: 'authorization_code' }), 'Google');
    if (!body.refresh_token) return back('youtube-hindi');
    const channel = await ask('https://www.googleapis.com/youtube/v3/channels?part=snippet&mine=true', { headers: { authorization: `Bearer ${body.access_token}` } }, 'YouTube');
    await save({ ...all, youtube: { id, key, refresh: body.refresh_token, name: channel.body.items?.[0]?.snippet?.title || 'YouTube' } });
    return back('youtube-ok');
  } catch (error) { console.error('YouTube connection', error.message); return back('youtube-hindi'); }
}
// One token of Facebook opens the Page and the Instagram account that belongs to it.
export async function connectMeta({ app = '', key = '', token, page = '' }) {
  if (typeof token !== 'string' || token.length < 20 || token.length > 1000 || !/^\d*$/.test(app) || !/^\w*$/.test(key)) throw new Problem('Hindi tama ang token. Kopyahin ulit mula sa Facebook.');
  let user = token.trim();
  if (app && key) user = (await ask(meta('oauth/access_token', { grant_type: 'fb_exchange_token', client_id: app, client_secret: key, fb_exchange_token: user }), {}, 'Facebook')).body.access_token;
  const { body } = await ask(meta('me/accounts', { fields: 'id,name,access_token,instagram_business_account{id,username}', limit: 50, access_token: user }), {}, 'Facebook');
  const pages = body.data || [];
  if (!pages.length) throw new Problem('Walang nakitang Facebook Page sa token na ito. Kailangan ng Page, at ang pahintulot na pages_show_list.');
  const chosen = pages.length === 1 ? pages[0] : pages.find((p) => p.id === page);
  if (!chosen) return { pages: pages.map(({ id, name }) => ({ id, name })) };
  const insta = chosen.instagram_business_account;
  const { instagram, ...rest } = await load();
  await save({ ...rest, facebook: { id: chosen.id, name: chosen.name, token: chosen.access_token }, ...(insta && { instagram: { id: insta.id, name: insta.username, token: chosen.access_token } }) });
  return { facebook: chosen.name, instagram: insta?.username || '' };
}

/* ---------- posting ---------- */

// path: the video in the private storage; link: an address where it can be fetched for some hours.
const POST = {
  async youtube({ id, key, refresh }, { path, title, text, privacy }) {
    const { body: { access_token: token } } = await ask(GOOGLE, form({ client_id: id, client_secret: key, refresh_token: refresh, grant_type: 'refresh_token' }), 'YouTube');
    const file = await get(path, { access: 'private' });
    if (!file?.stream) throw new Problem('Wala na ang video na ito.');
    if (file.blob.size > MAX_YOUTUBE) throw new Problem('Hanggang 150 MB lang ang kayang i-post nang diretso. I-download ang video at i-upload sa YouTube.');
    const type = 'video/mp4';
    const { response } = await ask('https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status', {
      method: 'POST',
      headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json; charset=UTF-8', 'x-upload-content-type': type, 'x-upload-content-length': String(file.blob.size) },
      body: JSON.stringify({ snippet: { title: (title || 'Video').replace(/[<>]/g, '').slice(0, 100), description: text.replace(/[<>]/g, '').slice(0, 4900), categoryId: '22' }, status: { privacyStatus: privacy, selfDeclaredMadeForKids: false } }),
    }, 'YouTube');
    const place = response.headers.get('location');
    if (!place) throw new Problem('Hindi tinanggap ng YouTube ang video. Subukan ulit.');
    const { body } = await ask(place, { method: 'PUT', headers: { 'content-type': type, 'content-length': String(file.blob.size) }, body: file.stream, duplex: 'half' }, 'YouTube');
    return { url: `https://youtu.be/${body.id}`, locked: privacy !== 'private' && body.status?.privacyStatus === 'private' };
  },
  async facebook({ id, token }, { link, title, text }) {
    const { body } = await ask(`${META}/${id}/videos`, form({ file_url: await link(), title: title.slice(0, 250), description: text, access_token: token }), 'Facebook');
    return { url: `https://www.facebook.com/${body.id}` };
  },
  async instagram(account, { link, title, text }) {
    const caption = [title, text].filter(Boolean).join('\n\n').slice(0, 2200);
    const { body } = await ask(`${META}/${account.id}/media`, form({ media_type: 'REELS', video_url: await link(), caption, access_token: account.token }), 'Instagram');
    return finishInstagram(account, body.id);
  },
};
// Instagram prepares the video first. When that takes long, the page asks again with the number of the draft.
async function finishInstagram({ id, token }, draft) {
  for (let i = 0; i < 9; i++) {
    const { body } = await ask(meta(draft, { fields: 'status_code,status', access_token: token }), {}, 'Instagram');
    if (['ERROR', 'EXPIRED'].includes(body.status_code)) throw new Problem(`Hindi tinanggap ng Instagram ang video. ${String(body.status || '').slice(0, 150)}`);
    if (body.status_code === 'FINISHED') {
      const { body: made } = await ask(`${META}/${id}/media_publish`, form({ creation_id: draft, access_token: token }), 'Instagram');
      const link = await ask(meta(made.id, { fields: 'permalink', access_token: token }), {}, 'Instagram').catch(() => null);
      return { url: link?.body.permalink || 'https://www.instagram.com/' };
    }
    await wait(4000);
  }
  return { draft };
}
// Returns { url, locked } or { draft } when Instagram is not ready yet.
export async function publish(platform, { path, link, title = '', text = '', privacy = 'public', draft = '' }) {
  if (!DIRECT.includes(platform) || !PRIVACY.includes(privacy) || typeof title !== 'string' || typeof text !== 'string' || text.length > 5000) throw new Problem('Hindi tama ang ipo-post.');
  const account = (await load())[platform];
  if (!account || (platform === 'youtube' && !account.refresh)) throw new Problem(`Hindi pa nakakonekta ang ${NAMES[platform]}. Gawin ito sa Settings.`);
  if (draft) {
    if (platform !== 'instagram' || !/^\d{5,30}$/.test(draft)) throw new Problem('Hindi tama ang ipo-post.');
    return finishInstagram(account, draft);
  }
  return POST[platform](account, { path, link, title: title.trim(), text: text.trim(), privacy });
}
