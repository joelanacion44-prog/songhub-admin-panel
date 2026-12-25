// Cheap pictures and clips from fal.ai, paid by the owner's own key. The key comes with each request and is never stored or logged here.
import { fail } from './_shared.js';

const QUEUE = process.env.FAL_QUEUE_URL || 'https://queue.fal.run';
const PLATFORM = process.env.FAL_API_URL || 'https://api.fal.ai';
const PICTURE = { model: 'fal-ai/flux/schnell', app: 'fal-ai/flux' };
const CLIP = { model: 'fal-ai/wan/v2.2-5b/text-to-video/fast-wan', app: 'fal-ai/wan' };
// Under one megapixel, because each started megapixel is paid.
const SIZES = { '9:16': [720, 1280], '16:9': [1280, 720], '1:1': [960, 960] };
const MOST_FRAMES = 161; // of one clip; the price is per clip
const ALIVE = { model: 'fal-ai/wan/v2.2-a14b/image-to-video/turbo', app: 'fal-ai/wan' }; // from a picture, paid per clip of about five seconds
const wait = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });

export const falKey = (request) => {
  const key = (request.headers.get('x-fal-key') || '').trim();
  return /^[\x21-\x7e]{8,300}$/.test(key) ? key : '';
};

const call = (key, url, body, method = body ? 'POST' : 'GET') => fetch(url, {
  method,
  headers: { Authorization: `Key ${key}`, ...(body && { 'content-type': 'application/json' }) },
  ...(body && { body: JSON.stringify(body) }),
  signal: AbortSignal.timeout(20000),
});

function refused(status, text) {
  console.error('fal error', status, text.slice(0, 300));
  if (status === 402 || (status === 403 && /balance|lock|credit|top.?up/i.test(text))) return fail(402, 'Wala nang laman ang fal.ai account mo. Magdagdag ng credit doon, tapos subukan ulit.');
  if (status === 401 || status === 403) return fail(403, 'Hindi tinanggap ng fal.ai ang API key. Kumopya ng bago at i-save ulit sa Settings.');
  if (status === 429) return fail(429, 'Maraming gumagamit sa fal.ai ngayon. Subukan ulit mamaya.');
  if (status === 400 || status === 422) return fail(422, 'Hindi tinanggap ng fal.ai ang eksenang ito. Baguhin ang paglalarawan.');
  return fail(502, `Nagka-error ang fal.ai (${status}).`);
}
const unreachable = (error) => { console.error('fal unreachable', error?.name, error?.message); return fail(502, 'Hindi maabot ang fal.ai. Subukan ulit.'); };

// Only files of fal itself are fetched, whatever the answer says.
const own = (url) => {
  if (process.env.FAL_QUEUE_URL) return true;
  const { protocol, hostname } = new URL(url);
  return protocol === 'https:' && /(^|\.)fal\.(media|ai|run)$/.test(hostname);
};

async function order(key, { model }, input) {
  const answer = await call(key, `${QUEUE}/${model}`, input);
  const text = await answer.text();
  if (!answer.ok) return { error: refused(answer.status, text) };
  const id = JSON.parse(text).request_id;
  return id ? { id } : { error: refused(502, text) };
}
// { pending } or { file, answer } or { error }
async function collect(key, { app }, id) {
  const at = `${QUEUE}/${app}/requests/${id}`;
  const state = await call(key, `${at}/status`);
  const text = await state.text();
  if (!state.ok) return { error: refused(state.status, text) };
  if (JSON.parse(text).status !== 'COMPLETED') return { pending: true };
  const result = await call(key, at);
  const said = await result.text();
  if (!result.ok) return { error: refused(result.status, said) };
  const answer = JSON.parse(said);
  const url = answer.images?.[0]?.url || answer.video?.url;
  if (!url || !own(url)) return { error: refused(422, said) };
  const file = await fetch(url, { signal: AbortSignal.timeout(30000) });
  return file.ok ? { file, answer } : { error: refused(502, `download ${file.status}`) };
}

// One picture. x-cost says that it was paid.
export async function falPicture(request, prompt, shape) {
  const key = falKey(request);
  const [width, height] = SIZES[shape];
  try {
    const { id, error } = await order(key, PICTURE, { prompt, image_size: { width, height }, num_inference_steps: 4, num_images: 1, output_format: 'jpeg', enable_safety_checker: true });
    if (error) return error;
    const end = Date.now() + 40000;
    for (let pause = 700; Date.now() < end; pause = 1200) {
      await wait(pause);
      const { pending, error: bad, file, answer } = await collect(key, PICTURE, id);
      if (pending) continue;
      if (bad) return bad;
      const response = answer.has_nsfw_concepts?.[0] ? fail(422, 'Hinarang ng fal.ai ang larawang ito. Baguhin ang paglalarawan.') : new Response(file.body, { headers: { 'content-type': file.headers.get('content-type') || 'image/jpeg' } });
      response.headers.set('x-cost', 'image');
      return response;
    }
    await call(key, `${QUEUE}/${PICTURE.app}/requests/${id}/cancel`, undefined, 'PUT').catch(() => {}); // what still waits is not paid
    return fail(504, 'Mahaba ang pila sa fal.ai. Subukan ulit mamaya.');
  } catch (error) {
    return unreachable(error);
  }
}

// { check } looks at the key, { prompt, seconds, shape } orders a clip, { job } asks for it: 202 until it is there.
export async function falMotion(request, { check, prompt, seconds, shape, job, image }) {
  const key = falKey(request);
  if (!key) return fail(403, 'Ilagay muna ang API key ng fal.ai sa Settings.');
  try {
    if (check) {
      const answer = await call(key, `${PLATFORM}/v1/models/pricing?${new URLSearchParams({ endpoint_id: PICTURE.model })}`);
      if (!answer.ok) return refused(answer.status, await answer.text());
      const money = await call(key, `${PLATFORM}/v1/account/billing?expand=credits`).then((r) => (r.ok ? r.json() : null)).catch(() => null); // not every key may see it
      const left = money?.credits?.current_balance;
      return Response.json({ ok: true, left: typeof left === 'number' ? left : null });
    }
    if (job === undefined && image !== undefined) {
      if (typeof image !== 'string' || image.length > 1.5e6 || !/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(image) || typeof prompt !== 'string' || !prompt.trim() || prompt.length > 700 || !Object.hasOwn(SIZES, shape)) return fail(400, 'Hindi tama ang ipinadalang larawan.');
      const { id, error } = await order(key, ALIVE, { image_url: image, prompt, resolution: '480p', aspect_ratio: shape, enable_safety_checker: true });
      return error || Response.json({ job: id });
    }
    if (job === undefined) {
      if (typeof prompt !== 'string' || !prompt.trim() || prompt.length > 1200 || !Number.isInteger(seconds) || seconds < 2 || seconds > 12 || !Object.hasOwn(SIZES, shape)) return fail(400, 'Hindi tama ang eksena.');
      const rate = Math.min(24, Math.floor(MOST_FRAMES / seconds));
      const { id, error } = await order(key, CLIP, {
        prompt, aspect_ratio: shape, resolution: '480p', frames_per_second: rate, num_frames: Math.min(MOST_FRAMES, Math.max(17, seconds * rate)),
        ...(rate < 24 && { num_interpolated_frames: 1, interpolator_model: 'film', adjust_fps_for_interpolation: true }), // a long scene has fewer frames, so the ones between are filled in
        enable_safety_checker: true,
      });
      return error || Response.json({ job: id });
    }
    if (typeof job !== 'string' || !/^[\w-]{8,80}$/.test(job)) return fail(400, 'Hindi tama ang hinihinging video.');
    const { pending, error, file } = await collect(key, CLIP, job);
    if (pending) return Response.json({ pending: true }, { status: 202 });
    return error || new Response(file.body, { headers: { 'content-type': 'video/mp4', 'cache-control': 'no-store' } });
  } catch (error) {
    return unreachable(error);
  }
}
