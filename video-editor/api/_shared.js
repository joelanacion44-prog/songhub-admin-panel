import { createHash, timingSafeEqual } from 'node:crypto';

const digest = (s) => createHash('sha256').update(s).digest();
export const fail = (status, error) => Response.json({ error }, { status });

// Returns an error response, or null when the request may continue.
// Without this check anyone who finds the site could spend the owner's Groq quota.
export function denied(request) {
  const { EDITOR_PASSWORD, GROQ_API_KEY } = process.env;
  if (!EDITOR_PASSWORD || !GROQ_API_KEY) {
    return fail(500, 'Kulang ang EDITOR_PASSWORD o GROQ_API_KEY sa settings ng site.');
  }
  // The browser percent-encodes it because headers cannot carry every character.
  // The cloud worker sends it as a bearer token instead.
  let given = request.headers.get('authorization')?.replace(/^Bearer /i, '') || '';
  if (request.headers.has('x-editor-password')) try { given = decodeURIComponent(request.headers.get('x-editor-password') || ''); } catch { given = ''; }
  return timingSafeEqual(digest(given), digest(EDITOR_PASSWORD)) ? null : fail(401, 'Mali ang password.');
}

// Calls Groq and returns { ok: Response } or { error: Response } ready for the browser.
export async function groq(path, init) {
  let upstream;
  try {
    for (let attempt = 1; ; attempt++) {
      upstream = await fetch(`https://api.groq.com/openai/v1/${path}`, {
        ...init,
        method: 'POST',
        headers: { ...init.headers, Authorization: `Bearer ${process.env.GROQ_API_KEY}` },
      });
      // The limit is per minute, so a short wait is often enough.
      const seconds = Number(upstream.headers.get('retry-after')) || 5;
      if (upstream.status !== 429 || attempt === 3 || seconds > 15) break;
      await new Promise((resolve) => { setTimeout(resolve, seconds * 1000 + 500); });
    }
  } catch (error) {
    console.error('Groq unreachable', error);
    return { error: fail(502, 'Hindi maabot ang Groq. Subukan ulit.') };
  }
  if (upstream.ok) return { ok: upstream };
  const detail = await upstream.text();
  console.error('Groq error', upstream.status, detail);
  if (detail.includes('model_terms_required')) {
    return { error: fail(403, 'Tanggapin muna ang terms ng AI voice sa console.groq.com (Playground, piliin ang orpheus-v1-english).') };
  }
  return {
    error: upstream.status === 429
      ? fail(429, 'Naabot ang limit ng Groq. Maghintay ng isang minuto at subukan ulit.')
      : fail(502, `Nagka-error ang Groq (${upstream.status}).`),
  };
}
