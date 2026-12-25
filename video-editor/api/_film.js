// Films of real people from Pexels, with the free key of the user. The key comes along with each question and is never kept or written down here.
import { fail } from './_shared.js';

const HOST = process.env.PEXELS_API_URL || 'https://api.pexels.com/v1/videos';
const TURN = { '9:16': 'portrait', '16:9': 'landscape', '1:1': 'square' };
const keyOf = (request) => { const own = request.headers.get('x-pexels-key') || ''; return /^[A-Za-z0-9]{20,100}$/.test(own) ? own : process.env.PEXELS_API_KEY?.trim() || ''; };
export const isFilmLink = (link) => { try { const u = new URL(link); return u.protocol === 'https:' && u.hostname === 'videos.pexels.com' && !u.port && !u.username; } catch { return false; } };

// The file that is large enough and not larger than needed.
export function bestFile(files, shape) {
  const good = (Array.isArray(files) ? files : []).filter((f) => f?.file_type === 'video/mp4' && f.width && f.height && isFilmLink(f.link)).map((f) => ({ link: f.link, width: f.width, height: f.height, short: Math.min(f.width, f.height) }));
  const want = shape === '1:1' ? 900 : 700;
  return good.filter((f) => f.short >= want).sort((a, b) => a.short - b.short)[0] || good.sort((a, b) => b.short - a.short)[0] || null;
}
export async function searchFilms(request, { query, shape }) {
  if (typeof query !== 'string' || !query.trim() || query.length > 120 || !Object.hasOwn(TURN, shape)) return fail(400, 'Hindi tama ang hinahanap na video.');
  const key = keyOf(request);
  if (!key) return fail(428, 'Ilagay muna ang libreng Pexels key.');
  const answer = await fetch(`${HOST}/search?${new URLSearchParams({ query: query.trim(), orientation: TURN[shape], per_page: '15' })}`, { headers: { Authorization: key }, signal: AbortSignal.timeout(20000) }).catch(() => null);
  if (!answer) return fail(502, 'Hindi maabot ang Pexels. Subukan ulit.');
  if ([401, 403].includes(answer.status)) return fail(428, 'Hindi tinanggap ng Pexels ang key. Kopyahin ulit mula sa pexels.com/api.');
  if (answer.status === 429) return fail(429, 'Naabot ang limit ng libreng Pexels. Subukan ulit pagkalipas ng isang oras.');
  if (!answer.ok) { console.error('Pexels error', answer.status); return fail(502, `Nagka-error ang Pexels (${answer.status}).`); }
  const { videos } = await answer.json().catch(() => ({}));
  const films = (Array.isArray(videos) ? videos : []).flatMap((v) => { const file = bestFile(v.video_files, shape); return file && v.duration > 1 ? [{ id: v.id, seconds: v.duration, link: file.link, image: /^https:\/\/images\.pexels\.com\//.test(v.image) ? v.image : '', by: String(v.user?.name || '').slice(0, 60), page: /^https:\/\/www\.pexels\.com\//.test(v.url) ? v.url : 'https://www.pexels.com' }] : []; });
  return Response.json({ films });
}
// The film itself, for a browser that may not read it from there directly.
export async function giveFilm({ link }) {
  if (!isFilmLink(link)) return fail(400, 'Hindi tama ang link ng video.');
  const answer = await fetch(link, { redirect: 'error', signal: AbortSignal.timeout(50000) }).catch(() => null);
  if (!answer?.ok || Number(answer.headers.get('content-length')) > 80e6) return fail(502, 'Hindi makuha ang video mula sa Pexels.');
  return new Response(answer.body, { headers: { 'content-type': 'video/mp4', 'cache-control': 'no-store' } });
}
