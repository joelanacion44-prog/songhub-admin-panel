import { generateImage } from 'ai';
import { freePicture, hasCloudflare } from './_cloudflare.js';
import { falKey, falPicture } from './_fal.js';
import { connect, explain } from './_gateway.js';
import { denied, fail } from './_shared.js';
import { giveFilm, searchFilms } from './_film.js';
import { DRAMAS } from '../content.js';

const STYLES = {
  photo: 'Realistic photograph, natural light, sharp detail.',
  film: 'Cinematic film still, dramatic light, shallow depth of field.',
  cartoon: 'Colorful 3D animated cartoon, soft light, friendly shapes.',
  anime: 'Hand-drawn anime illustration, detailed background.',
  ...Object.fromEntries(Object.entries(DRAMAS).map(([id, d]) => [id, `${d.look} Everybody is an invented character, like nobody known, and fully dressed.`])),
  paint: 'Watercolor storybook illustration on textured paper.',
};

// Makes the picture of one scene.
export async function POST(request) {
  const refusal = await denied(request, { people: true });
  if (refusal) return refusal;

  const given = await request.json().catch(() => ({})) ?? {};
  if (given.film === 'search') return searchFilms(request, given);
  if (given.film === 'get') return giveFilm(given);
  const { prompt, style, shape, free: only } = given;
  if (typeof prompt !== 'string' || !prompt.trim() || prompt.length > 800 || !Object.hasOwn(STYLES, style) || !['9:16', '16:9', '1:1'].includes(shape)) {
    return fail(400, 'Ilarawan muna ang larawan.');
  }
  const full = `${prompt}\n${STYLES[style]} No text, letters or logos.`;
  if (hasCloudflare) {
    const free = await freePicture(full, shape);
    if (free.ok || only || !falKey(request)) return free; // the paid one only when the free one cannot
  }
  if (only) return fail(503, 'Wala pang libreng AI larawan ang site: kulang ang Cloudflare token sa Vercel.');
  if (falKey(request)) return falPicture(request, full, shape);
  const { gateway, error } = connect(request);
  if (error) return error;
  try {
    const { image } = await generateImage({
      model: gateway.image('spacexai/grok-imagine-image'),
      prompt: full,
      aspectRatio: shape,
      maxRetries: 0, // a retry could be charged twice
      abortSignal: AbortSignal.timeout(55000),
    });
    return new Response(image.uint8Array, { headers: { 'content-type': image.mediaType } });
  } catch (e) {
    return explain(e, 'larawan');
  }
}
