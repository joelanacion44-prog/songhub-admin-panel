import { denied, fail, groq } from './_shared.js';
import { metered } from './_meter.js';

const MAX_BYTES = 4 * 1024 * 1024; // Vercel rejects bodies over 4.5 MB
const LANGUAGES = new Set(['en', 'tl']);

export const POST = metered(answer);
async function answer(request) {
  const refusal = await denied(request, { people: true });
  if (refusal) return refusal;

  const audio = await request.arrayBuffer();
  if (!audio.byteLength) return fail(400, 'Walang audio na natanggap.');
  if (audio.byteLength > MAX_BYTES) return fail(413, 'Masyadong malaki ang audio.');

  const form = new FormData();
  form.append('file', new Blob([audio], { type: 'audio/wav' }), 'audio.wav');
  form.append('model', 'whisper-large-v3');
  form.append('response_format', 'verbose_json');
  form.append('timestamp_granularities[]', 'word');
  form.append('temperature', '0');
  const language = new URL(request.url, 'http://localhost').searchParams.get('language');
  if (LANGUAGES.has(language)) form.append('language', language);

  let { ok, error } = await groq('audio/transcriptions', { body: form });
  if (error?.status === 503) { // the free share of today is used up; the quicker model has its own
    form.set('model', 'whisper-large-v3-turbo');
    ({ ok, error } = await groq('audio/transcriptions', { body: form }));
  }
  if (error) return error;
  const { words, language: heard } = await ok.json();
  return Response.json({ language: heard || '', words: (words || []).map(({ word, start, end }) => ({ word, start, end })) });
}
