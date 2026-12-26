import { generateSpeech } from 'ai';
import { connect, explain } from './_gateway.js';
import { denied, fail } from './_shared.js';
import { metered } from './_meter.js';

const VOICES = { babae: 'hpp4J3VqNfWAUOO0d1Us', lalaki: 'CwhRBWXzGAHq8TQ4Fs17' };

// Reads one scene aloud, in Tagalog or English.
export const POST = metered(answer);
async function answer(request) {
  const refusal = await denied(request, { people: true });
  if (refusal) return refusal;

  const { text, voice } = await request.json().catch(() => ({})) ?? {};
  if (typeof text !== 'string' || !text.trim() || text.length > 300 || !Object.hasOwn(VOICES, voice)) {
    return fail(400, 'Hindi tama ang ipinadalang script.');
  }
  const { gateway, error } = connect(request);
  if (error) return error;
  try {
    const { audio } = await generateSpeech({
      model: gateway.speech('elevenlabs/eleven-flash-v2.5'),
      text,
      voice: VOICES[voice],
      outputFormat: 'mp3',
      maxRetries: 0,
      abortSignal: AbortSignal.timeout(55000),
    });
    return new Response(audio.uint8Array, { headers: { 'content-type': audio.mediaType } });
  } catch (e) {
    return explain(e, 'boses');
  }
}
