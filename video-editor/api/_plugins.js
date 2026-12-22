// AI video generators that take orders directly. The key belongs to the user: it comes with the request, or from the settings of the site.
import { fail } from './_shared.js';

const AGNES = { url: process.env.AGNES_API_URL || 'https://apihub.agnes-ai.com', model: 'agnes-video-2.5-flash' }; // the model without a price, for now
const SHAPES = ['9:16', '16:9', '1:1'];

function refused(status, text) {
  console.error('Agnes error', status, text.slice(0, 400));
  if (status === 401) return fail(403, 'Hindi tinanggap ng Agnes AI ang API key. Gumawa ng bago at i-paste ulit.');
  if (/insufficient|quota|balance/i.test(text) || status === 402 || status === 403) return fail(403, 'Hindi na ito libre sa Agnes AI, o ubos na ang laman ng account mo roon.');
  if (status === 429 || status === 503) return fail(429, 'Mahaba ang pila sa Agnes AI.');
  if (status === 400) return fail(422, 'Hindi tinanggap ng Agnes AI ang eksena. Baguhin ang paglalarawan.');
  return fail(502, `Nagka-error ang Agnes AI (${status}).`);
}

// { check } looks at the key, { prompt, seconds, shape } orders a video, { job } asks for it: 202 until it is there.
export async function agnes(request, { check, prompt, seconds, shape, job }) {
  const key = (request.headers.get('x-plugin-key') || process.env.AGNES_API_KEY || '').trim();
  if (!key || !/^[\x21-\x7e]{8,300}$/.test(key)) return fail(403, 'Ilagay muna ang API key ng Agnes AI.');
  const call = (path, body) => fetch(`${AGNES.url}${path}`, {
    method: body ? 'POST' : 'GET',
    headers: { Authorization: `Bearer ${key}`, ...(body && { 'content-type': 'application/json' }) },
    ...(body && { body: JSON.stringify(body) }),
    signal: AbortSignal.timeout(50000),
  });
  try {
    if (check) {
      const answer = await call('/v1/models');
      return answer.ok ? Response.json({ ok: true }) : refused(answer.status, await answer.text());
    }
    if (job === undefined) {
      if (typeof prompt !== 'string' || !prompt.trim() || prompt.length > 1200 || !Number.isInteger(seconds) || seconds < 4 || seconds > 12 || !SHAPES.includes(shape)) {
        return fail(400, 'Hindi tama ang eksena.');
      }
      const answer = await call('/v1/videos', { model: AGNES.model, prompt, mode: 'text', seconds: String(seconds), size: '720P', aspect_ratio: shape });
      const text = await answer.text();
      if (!answer.ok) return refused(answer.status, text);
      const made = JSON.parse(text);
      const id = made.video_id || made.id || made.task_id;
      return id ? Response.json({ job: String(id) }) : refused(502, text);
    }
    if (typeof job !== 'string' || !/^[\w:.-]{1,200}$/.test(job)) return fail(400, 'Hindi tama ang hinihinging video.');
    const answer = await call(`/agnesapi?${new URLSearchParams({ video_id: job, model_name: AGNES.model })}`);
    const text = await answer.text();
    if (!answer.ok) return refused(answer.status, text);
    const state = JSON.parse(text);
    if (state.status === 'failed') {
      console.error('Agnes video failed', text.slice(0, 400));
      return fail(422, 'Hindi natuloy ang eksenang ito sa Agnes AI.');
    }
    const url = state.url || state.metadata?.url;
    if (state.status !== 'completed' || !url) return Response.json({ pending: true }, { status: 202 });
    if (!process.env.AGNES_API_URL && new URL(url).protocol !== 'https:') return refused(502, 'link without https');
    const file = await fetch(url, { signal: AbortSignal.timeout(50000) });
    if (!file.ok) return refused(502, `download ${file.status}`);
    return new Response(file.body, { headers: { 'content-type': 'video/mp4', 'cache-control': 'no-store' } }); // streamed, it is larger than a normal answer may be
  } catch (error) {
    console.error('Agnes unreachable', error);
    return fail(502, 'Hindi maabot ang Agnes AI. Susubukan ulit.');
  }
}
