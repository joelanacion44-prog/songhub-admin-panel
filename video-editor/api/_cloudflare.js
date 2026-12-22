// Free pictures: Cloudflare Workers AI gives an allowance every day without a card.
import { fail } from './_shared.js';

const HOST = process.env.CLOUDFLARE_API_URL || 'https://api.cloudflare.com/client/v4';
const SIZES = { '9:16': [720, 1280], '16:9': [1280, 720], '1:1': [1024, 1024] };
const { CLOUDFLARE_ACCOUNT_ID: account, CLOUDFLARE_API_TOKEN: token } = process.env;

export const hasCloudflare = Boolean(account?.trim() && token?.trim());

async function run(model, init) {
  const response = await fetch(`${HOST}/accounts/${encodeURIComponent(account.trim())}/ai/run/@cf/black-forest-labs/${model}`, {
    ...init,
    method: 'POST',
    headers: { ...init.headers, Authorization: `Bearer ${token.trim()}` },
    signal: AbortSignal.timeout(27000), // twice this still fits in one request
  });
  const text = await response.text();
  let body = {};
  try { body = JSON.parse(text); } catch { /* an error page */ }
  const image = body.result?.image ?? body.image;
  return { status: response.status, image: response.ok && image, detail: text.slice(0, 500) };
}

export async function freePicture(prompt, shape) {
  const [width, height] = SIZES[shape];
  const form = new FormData();
  for (const [key, value] of Object.entries({ prompt, width, height })) form.append(key, String(value));
  try {
    let answer = await run('flux-2-klein-4b', { body: form });
    // The older model only makes squares, which the editor crops to the shape of the video.
    if (!answer.image && ![401, 403, 429].includes(answer.status)) {
      console.warn('Trying the older picture model', answer.status, answer.detail);
      answer = await run('flux-1-schnell', { headers: { 'content-type': 'application/json' }, body: JSON.stringify({ prompt: prompt.slice(0, 2000), steps: 4 }) });
    }
    if (answer.image) {
      const bytes = Buffer.from(answer.image, 'base64');
      const type = bytes[0] === 0x89 ? 'image/png' : bytes[0] === 0x52 ? 'image/webp' : 'image/jpeg';
      return new Response(bytes, { headers: { 'content-type': type, 'x-free': '1' } });
    }
    console.error('Cloudflare error', answer.status, answer.detail);
    if (answer.status === 429) {
      return /daily|allocation|neurons/i.test(answer.detail)
        ? fail(429, 'Naubos na ang libreng larawan ngayong araw. Babalik ito ng 8 ng umaga, oras sa Pilipinas.')
        : fail(429, 'Naabot ang limit ng Cloudflare. Maghintay ng isang minuto at subukan ulit.');
    }
    if ([401, 403, 404].includes(answer.status)) return fail(502, 'Hindi tinanggap ng Cloudflare ang token o account ID na nasa Vercel. I-check ang mga ito.');
  } catch (error) {
    console.error('Cloudflare unreachable', error);
  }
  return fail(502, 'Hindi nagawa ang larawan. Subukan ulit, o baguhin ang paglalarawan.');
}
