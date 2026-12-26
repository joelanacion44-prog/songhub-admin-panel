import { denied, fail, groq } from './_shared.js';
import { metered } from './_meter.js';

const MAX_TEXT = 200; // limit of the Orpheus model
const VOICES = new Set(['autumn', 'diana', 'hannah', 'austin', 'daniel', 'troy']);

export const POST = metered(answer);
async function answer(request) {
  const refusal = await denied(request, { people: true });
  if (refusal) return refusal;

  const { text, voice } = await request.json().catch(() => ({})) ?? {};
  if (typeof text !== 'string' || !text.trim() || text.length > MAX_TEXT) return fail(400, 'Hindi tama ang haba ng text.');
  if (!VOICES.has(voice)) return fail(400, 'Hindi kilala ang boses.');

  const { ok, error } = await groq('audio/speech', {
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ model: 'canopylabs/orpheus-v1-english', voice, input: text, response_format: 'wav' }),
  });
  if (error) return error;
  return new Response(await ok.arrayBuffer(), { headers: { 'content-type': 'audio/wav', 'cache-control': 'no-store' } });
}
