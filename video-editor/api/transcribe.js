import { createHash, timingSafeEqual } from 'node:crypto';

const MAX_BYTES = 4 * 1024 * 1024; // Vercel rejects bodies over 4.5 MB
const LANGUAGES = new Set(['en', 'tl']);
const digest = (s) => createHash('sha256').update(s).digest();
const fail = (status, error) => Response.json({ error }, { status });

export async function POST(request) {
  const { EDITOR_PASSWORD, GROQ_API_KEY } = process.env;
  if (!EDITOR_PASSWORD || !GROQ_API_KEY) {
    return fail(500, 'Kulang ang EDITOR_PASSWORD o GROQ_API_KEY sa settings ng site.');
  }
  // Without this check anyone who finds the site could spend the owner's Groq quota.
  // The browser percent-encodes it because headers cannot carry every character.
  let given = '';
  try { given = decodeURIComponent(request.headers.get('x-editor-password') || ''); } catch { /* stays wrong */ }
  if (!timingSafeEqual(digest(given), digest(EDITOR_PASSWORD))) return fail(401, 'Mali ang password.');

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

  let upstream;
  try {
    upstream = await fetch('https://api.groq.com/openai/v1/audio/transcriptions', {
      method: 'POST',
      headers: { Authorization: `Bearer ${GROQ_API_KEY}` },
      body: form,
    });
  } catch (error) {
    console.error('Groq unreachable', error);
    return fail(502, 'Hindi maabot ang Groq. Subukan ulit.');
  }
  if (!upstream.ok) {
    console.error('Groq error', upstream.status, await upstream.text());
    return upstream.status === 429
      ? fail(429, 'Naabot ang limit ng Groq. Maghintay ng isang minuto at subukan ulit.')
      : fail(502, `Nagka-error ang Groq (${upstream.status}).`);
  }
  const { words = [] } = await upstream.json();
  return Response.json({ words: (words || []).map(({ word, start, end }) => ({ word, start, end })) });
}
