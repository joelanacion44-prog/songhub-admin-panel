// What a video site itself tells about a link: the title, the maker and small pictures, by the public oEmbed address of the site. The video is never fetched.
import { fail } from './_shared.js';

const PICTURE = 700 * 1024;
// site: the pages a link may be on; ask: where the site tells about it; id: the number of the video in the link or in the answer; pictures: the hosts of its pictures.
const SITES = {
  youtube: {
    hosts: /^(www\.|m\.|music\.)?youtube\.com$|^youtu\.be$/, ask: 'https://www.youtube.com/oembed?format=json&url=',
    id: (url) => (url.hostname === 'youtu.be' ? url.pathname.slice(1) : url.searchParams.get('v') || url.pathname.match(/^\/(?:shorts|embed|live)\/([\w-]+)/)?.[1] || ''), good: /^[\w-]{11}$/,
    page: (id) => `https://www.youtube.com/watch?v=${id}`, player: (id) => `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&controls=0&rel=0&playsinline=1&modestbranding=1`,
    more: (id) => ['hq1', 'hq2', 'hq3'].map((n) => `https://i.ytimg.com/vi/${id}/${n}.jpg`), tall: (url) => url.pathname.startsWith('/shorts/'),
  },
  tiktok: {
    hosts: /^(www\.|m\.|vm\.|vt\.)?tiktok\.com$/, ask: 'https://www.tiktok.com/oembed?url=', id: (url, about) => url.pathname.match(/\/(?:video|v)\/(\d+)/)?.[1] || about?.embed_product_id || '', good: /^\d{8,25}$/,
    player: (id) => `https://www.tiktok.com/player/v1/${id}?autoplay=1&controls=0&music_info=0&description=0&rel=0`, more: () => [], tall: () => true,
  },
  vimeo: {
    hosts: /^(www\.|player\.)?vimeo\.com$/, ask: 'https://vimeo.com/api/oembed.json?url=', id: (url, about) => url.pathname.match(/(\d{6,12})/)?.[1] || String(about?.video_id || ''), good: /^\d{6,12}$/,
    player: (id) => `https://player.vimeo.com/video/${id}?autoplay=1&title=0&byline=0&portrait=0&controls=0`, more: () => [], tall: () => false,
  },
};
const HOSTS = /^(i\.ytimg\.com|i\.vimeocdn\.com|[\w.-]+\.tiktokcdn(-us|-eu)?\.com)$/; // only from here are pictures taken
export function siteOf(text) {
  let url;
  try { url = new URL(/^https?:\/\//i.test(String(text).trim()) ? String(text).trim() : `https://${String(text).trim()}`); } catch { return null; }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;
  if (url.username || url.password || url.port) return null;
  const found = Object.entries(SITES).find(([, s]) => s.hosts.test(url.hostname));
  return found && { name: found[0], site: found[1], url };
}
async function picture(address) {
  let url;
  try { url = new URL(address); } catch { return ''; }
  if (url.protocol !== 'https:' || !HOSTS.test(url.hostname) || url.port) return '';
  try {
    const response = await fetch(url, { redirect: 'error', signal: AbortSignal.timeout(8000) });
    const kind = (response.headers.get('content-type') || '').split(';')[0];
    if (!response.ok || !/^image\/(jpeg|png|webp)$/.test(kind) || Number(response.headers.get('content-length')) > PICTURE) return '';
    const bytes = Buffer.from(await response.arrayBuffer());
    return bytes.length <= PICTURE ? `data:${kind};base64,${bytes.toString('base64')}` : '';
  } catch (error) { console.error('Link picture', url.hostname, error.message); return ''; }
}
export async function linkInfo({ url: text }) {
  const found = typeof text === 'string' && text.length < 500 && siteOf(text);
  if (!found) return fail(400, 'Hindi ko kilala ang link na ito. Gumagana ang YouTube, TikTok at Vimeo. Para sa Facebook at Instagram, i-save muna ang video at piliin ito.');
  const { name, site, url } = found;
  const known = site.id(url);
  const clean = site.page && site.good.test(known) ? site.page(known) : `https://${url.hostname}${url.pathname}`; // without what follows the visitor
  let about = null;
  try {
    const response = await fetch(site.ask + encodeURIComponent(clean), { redirect: 'error', signal: AbortSignal.timeout(9000), headers: { accept: 'application/json' } });
    if ([400, 401, 403, 404].includes(response.status)) return fail(404, 'Pribado, binura o hindi pinapayagang i-embed ang video na ito. Subukan ang iba, o i-save muna ang video.');
    if (response.ok) about = await response.json();
  } catch (error) { console.error('Link', name, error.message); }
  const id = String(site.id(url, about));
  if (!site.good.test(id)) return fail(422, 'Hindi mabasa ang video sa link na ito. Buksan ang mismong video at kopyahin ang link nito.');
  const [w, h] = [Number(about?.width) || 0, Number(about?.height) || 0];
  const pictures = (await Promise.all([about?.thumbnail_url, ...site.more(id)].filter(Boolean).map(picture))).filter(Boolean);
  return Response.json({
    site: name, id, player: site.player(id), title: String(about?.title || '').slice(0, 200), author: String(about?.author_name || '').slice(0, 80), pictures,
    tall: site.tall(url) || (w > 0 && h > w), seconds: Math.max(0, Math.round(Number(about?.duration) || 0)),
  });
}
