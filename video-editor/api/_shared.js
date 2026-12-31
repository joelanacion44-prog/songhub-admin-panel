import { countCall } from './_meter.js';
import { createHash, timingSafeEqual } from 'node:crypto';
import { isKnownDevice } from './_device.js';
import { isOwner, OWNER, personOf, readOwner } from './_session.js';
import { autoBlock, gate } from './_block.js';
import { event, later, newcomer, whoIs } from './_watch.js';
import { addressOf, seen, sharedPlace } from './_where.js';

const digest = (s) => createHash('sha256').update(s).digest();
export const fail = (status, error) => Response.json({ error }, { status });

// Guessing the password is slowed down: after ten wrong ones an address has to wait. Every copy of the server counts for itself.
const WRONG = new Map();
const TRIES = 10;
const ASK = 3; // after this many, a browser has to say where it is before it may go on
const PAUSE = 10 * 60e3;
export function guessing(request, wrong) {
  const from = addressOf(request);
  if (!from) return false;
  const now = Date.now();
  for (const [ip, { until }] of WRONG) if (until < now) WRONG.delete(ip);
  const { count = 0 } = WRONG.get(from) || {};
  if (wrong) {
    WRONG.set(from, { count: count + 1, until: now + PAUSE });
    const more = { 1: 1, [ASK]: ASK - 1, [TRIES]: TRIES - ASK }[count + 1]; // written down at the first, third and tenth
    if (more) later(seen(request, 'wrong', '', more));
    if (count + 1 === ASK) later(event('password', `May ${ASK} maling password mula sa ${whoIs(request)}. Baka may nanghuhula.`, newcomer(request) ? 'alarm' : 'warn'));
    if (count + 1 === TRIES) later(autoBlock(request));
    if (count + 1 === TRIES) later(event('password-lock', `Hinarang nang 10 minuto ang nanghuhula ng password: ${whoIs(request)}`, 'alarm'));
  }
  return count >= TRIES ? 'full' : count >= ASK && !sharedPlace(request) ? 'ask' : '';
}
// The answer for somebody who has to wait or to share a place first, or null.
export function held(request, browser = true) {
  const how = guessing(request);
  if (how === 'ask' && browser) return Response.json({ error: 'Tatlong beses nang mali. Ibahagi ang lokasyon ng device na ito, o maghintay ng 10 minuto.' }, { status: 429, headers: { 'x-share-place': '1', 'x-wait': '1', 'cache-control': 'no-store' } });
  return how === 'full' ? Response.json({ error: 'Maraming maling subok. Maghintay ng 10 minuto.' }, { status: 429, headers: { 'x-wait': '1' } }) : null;
}

// Returns an error response, or null when the request may continue.
// Without this check anyone who finds the site could spend the owner's Groq quota.
// worker: the request is one that the cloud computer makes, which has nothing but the password.
// people: an account that the owner allowed is enough. Only for what touches no account, no post and no setting of the owner.
// sure: without the storage nobody gets in. Making captions and the like goes on with the password, because it touches no account.
export async function denied(request, { worker = false, sure = false, alone = false, people = false } = {}) {
  const { EDITOR_PASSWORD, GROQ_API_KEY } = process.env;
  if (!EDITOR_PASSWORD?.trim() || !GROQ_API_KEY) {
    return fail(500, 'Kulang ang EDITOR_PASSWORD o GROQ_API_KEY sa settings ng site.');
  }
  const wanted = EDITOR_PASSWORD.trim();
  const { given: sent, scheme } = passwordIn(request.headers); let given = sent;
  const known = scheme === 'browser' && given === OWNER && isKnownDevice(request); // the owner's own device counts as the password, and as nothing more
  let owner = null;
  try { owner = await readOwner(); } catch (error) {
    console.error('Owner unknown', error.message);
    if (sure || (given === OWNER && !known)) return Response.json({ error: 'Hindi maabot ang lalagyan ng mga settings. Subukan ulit mamaya.' }, { status: 503, headers: { 'x-storage-closed': '1' } });
  }
  const kept = await gate(request, { action: alone ? 'ownerCode' : '', bearer: scheme !== 'browser' && timingSafeEqual(digest(given), digest(wanted)) });
  if (kept) return kept;
  if (scheme === 'browser' && given === OWNER && !isOwner(request, owner)) {
    const person = await personOf(request).catch((error) => { console.error('People unknown', error.message); return null; });
    if (person) return people ? null : fail(403, 'Para sa may-ari lang ang bahaging ito. Puwede mong gamitin ang Editor, Live editor, AI chat at Photo.');
  }
  if (known && !isOwner(request, owner)) given = wanted;
  if (scheme === 'browser' && given === OWNER) return isOwner(request, owner) ? null : ownerFirst('Tapos na ang pag-sign in mo. Mag-sign in ulit sa Profile.');
  const right = timingSafeEqual(digest(given), digest(wanted));
  // A device that got in before keeps working while somebody on the same internet is guessing.
  const wait = right && !newcomer(request) ? null : held(request, scheme === 'browser');
  if (wait) return wait;
  if (right) {
    if (!owner?.only || alone || (worker && scheme !== 'browser')) return null;
    if (scheme === 'browser') later(event('owner-only', `May gumamit ng tamang password, pero may-ari lang ang puwede: ${whoIs(request)}`, 'warn'));
    return ownerFirst('Para sa may-ari lang ang site na ito. Mag-sign in sa Profile.');
  }
  guessing(request, true);
  // Says what kind of mismatch it is, never the password itself.
  if (scheme !== 'browser') console.warn('Worker login refused', JSON.stringify({ scheme, empty: !given, placeholder: given === 'proxy-injected', onlyCaseDiffers: given.toLowerCase() === wanted.toLowerCase(), ...hints(given, wanted) }));
  return fail(401, 'Mali ang password.');
}

const ownerFirst = (error) => Response.json({ error, owner: true }, { status: 401, headers: { 'x-owner-only': '1' } });

// Usual mistakes, as yes or no: a Groq key in the wrong field, extra quotes or a name in front, a part missing.
const hints = (given, wanted) => ({
  sentGroqKey: given.startsWith('gsk_'),
  siteHasGroqKey: wanted.startsWith('gsk_'),
  siteHasQuotesOrName: /^["'`]|["'`]$|^EDITOR_PASSWORD/i.test(wanted),
  sentHasQuotesOrName: /^["'`]|["'`]$|^EDITOR_PASSWORD/i.test(given),
  onlySpacesDiffer: given.replace(/\s/g, '') === wanted.replace(/\s/g, ''),
  partMissing: given !== '' && (given.includes(wanted) || wanted.includes(given)),
});

// The browser percent-encodes the password because headers cannot carry every character.
// The cloud worker sends it in the authorization header, as a token or as "name:password".
function passwordIn(headers) {
  if (headers.has('x-editor-password')) {
    let given = '';
    try { given = decodeURIComponent(headers.get('x-editor-password')); } catch { /* stays empty, so it is refused */ }
    return { given: given.trim(), scheme: 'browser' };
  }
  const [, scheme = '', value = ''] = /^(?:(Bearer|Basic)\s+)?(.*)$/i.exec((headers.get('authorization') || '').trim()) || [];
  if (scheme.toLowerCase() !== 'basic') return { given: value.trim(), scheme: scheme.toLowerCase() || 'none' };
  const pair = Buffer.from(value, 'base64').toString();
  return { given: pair.slice(pair.indexOf(':') + 1).trim(), scheme: 'basic' };
}

// Every free model of Groq has a number of requests per day of its own, so the next one takes over when the first is used up.
export const MODELS = ['openai/gpt-oss-120b', 'qwen/qwen3.8-27b', 'openai/gpt-oss-20b'];
const settings = (model, effort) => ({ model, reasoning_effort: model.startsWith('qwen') ? 'none' : ['low', 'medium', 'high'].includes(effort) ? effort : 'low' });
function spareOf(body, tried) {
  if (typeof body !== 'string') return null;
  const asked = JSON.parse(body);
  const next = MODELS.includes(asked.model) && MODELS.find((m) => m !== asked.model && !tried.includes(m));
  return next ? { body: JSON.stringify({ ...asked, ...settings(next, asked.reasoning_effort) }), tried: [...tried, asked.model] } : null;
}

// Calls Groq and returns { ok: Response } or { error: Response } ready for the browser.
export async function groq(path, init, tried = []) {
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
  if (upstream.ok) { countCall(init.body, upstream.headers); return { ok: upstream }; }
  const detail = await upstream.text(); countCall(init.body, upstream.headers, detail);
  console.error('Groq error', upstream.status, detail);
  if (detail.includes('model_terms_required')) {
    return { error: fail(403, 'Tanggapin muna ang terms ng AI voice sa console.groq.com (Playground, piliin ang orpheus-v1-english).') };
  }
  if (upstream.status === 429 && detail.includes('per day')) { // 503, not 429: waiting a minute does not help
    const spare = spareOf(init.body, tried);
    if (spare) return groq(path, { ...init, body: spare.body }, spare.tried);
    const [, hours, minutes] = detail.match(/try again in (?:(\d+)h)?(?:(\d+)m)?/) || [];
    const wait = [hours && `${hours} oras`, minutes && `${Number(minutes) + 1} minuto`].filter(Boolean).join(' at ') || 'ilang minuto';
    return { error: fail(503, `Ubos na ang libreng AI ngayong araw. Subukan ulit pagkalipas ng ${wait}.`) };
  }
  let broken = '';
  if (upstream.status === 400) try { broken = JSON.parse(detail).error.failed_generation || ''; } catch { /* another kind of refusal */ }
  return {
    broken, // what the AI wrote when only its form was wrong
    error: upstream.status === 429
      ? fail(429, 'Naabot ang limit ng Groq. Maghintay ng isang minuto at subukan ulit.')
      : fail(502, `Nagka-error ang Groq (${upstream.status}).`),
  };
}
