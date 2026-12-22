// Two-step sign-in with an authenticator app (TOTP, RFC 6238). When it is on, everything that posts, answers or touches an account
// needs a signed cookie besides the password. The cloud worker has only the password, so it cannot do those things.
import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { change, load, lock, Problem, unlock } from './_store.js';

const FILE = 'settings/guard.json';
const COOKIE = '__Host-editor';
const HOUR = 3600e3;
const TRIES = 5; // wrong codes before a pause
const PAUSE = 15 * 60e3;
const EMPTY = { on: false, secret: '', codes: [], version: 1, step: 0, wrong: 0, until: 0, log: [] };
const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

const same = (a, b) => timingSafeEqual(createHash('sha256').update(a).digest(), createHash('sha256').update(b).digest());
const hash = (code) => createHash('sha256').update(`recovery-1.${code}`).digest('base64url');
const base32 = (bytes) => {
  let bits = '';
  for (const b of bytes) bits += b.toString(2).padStart(8, '0');
  return bits.match(/.{5}/g).map((five) => ALPHABET[parseInt(five, 2)]).join('');
};
const unbase32 = (text) => Buffer.from([...text].map((c) => ALPHABET.indexOf(c).toString(2).padStart(5, '0')).join('').match(/.{8}/g).map((b) => parseInt(b, 2)));
export function codeAt(secret, step) {
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(step));
  const mac = createHmac('sha1', unbase32(secret)).update(counter).digest();
  const at = mac[19] & 15;
  return String((mac.readUInt32BE(at) & 0x7fffffff) % 1e6).padStart(6, '0');
}
// The step a code belongs to, or 0. One step earlier and later are allowed for clocks that differ; a step works only once.
function stepOf(secret, code, last, now = Date.now()) {
  const middle = Math.floor(now / 30000);
  return [middle, middle - 1, middle + 1].find((step) => step > last && same(codeAt(secret, step), code)) || 0;
}

const signed = (data, exp) => createHmac('sha256', process.env.EDITOR_PASSWORD.trim()).update(`session-1.${data.secret}.${data.version}.${exp}`).digest('base64url');
function cookieFor(data, remember) {
  const seconds = remember ? 30 * 24 * 3600 : 12 * 3600;
  const exp = Date.now() + seconds * 1000;
  return `${COOKIE}=${exp}.${signed(data, exp)}; Path=/; Max-Age=${seconds}; HttpOnly; Secure; SameSite=Strict`;
}
const GONE = `${COOKIE}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Strict`;
function hasSession(request, data) {
  const given = (request.headers.get('cookie') || '').split(/;\s*/).find((c) => c.startsWith(`${COOKIE}=`))?.slice(COOKIE.length + 1) || '';
  const [exp, mark] = given.split('.');
  return /^\d{13}$/.test(exp) && Number(exp) > Date.now() && same(mark || '', signed(data, exp));
}
const read = async () => ({ ...EMPTY, ...(await load(FILE)).data });
const written = (data, text) => ({ ...data, log: [{ at: Date.now(), text }, ...data.log].slice(0, 30) });

// Returns an error response when the second step is still missing. A storage that cannot be read throws, so the answer is never yes by accident.
export async function unproven(request) {
  const data = await read();
  if (!data.on || hasSession(request, data)) return null;
  return Response.json({ error: 'Ilagay ang 6 na numero mula sa authenticator app mo.', second: true }, { status: 403 });
}
export const note = (text) => change(FILE, (data) => ({ data: written({ ...EMPTY, ...data }, text) })).catch((error) => console.error('Security log', error));

// Checks a code and counts the wrong ones. Returns the changed data with ok or a reason.
function check(data, code) {
  if (data.until > Date.now()) return { why: `Maraming maling code. Subukan ulit pagkalipas ng ${Math.ceil((data.until - Date.now()) / 60e3)} minuto.` };
  const text = String(code ?? '').toUpperCase().replace(/[\s-]/g, '');
  const fine = { ...data, wrong: 0, until: 0 };
  if (/^\d{6}$/.test(text)) {
    const step = stepOf(data.secret, text, data.step);
    if (step) return { ok: true, data: { ...fine, step } };
  } else if (data.codes.includes(hash(text))) {
    return { ok: true, data: written({ ...fine, codes: data.codes.filter((c) => c !== hash(text)) }, 'Ginamit ang isang recovery code') };
  }
  const wrong = data.wrong + 1;
  if (wrong < TRIES) return { why: 'Mali o nagamit na ang code. Hintayin ang susunod na 6 na numero.', data: { ...data, wrong } };
  return { why: 'Maraming maling code. Subukan ulit pagkalipas ng 15 minuto.', data: written({ ...data, wrong: 0, until: Date.now() + PAUSE }, 'Na-lock ng 15 minuto dahil sa 5 maling code') };
}
const answer = (body, cookie) => Response.json(body, { headers: { 'cache-control': 'no-store', ...(cookie && { 'set-cookie': cookie }) } });
// Runs work(data) when the code is right, and answers with what it returns: { data, body, cookie }.
async function withCode(code, work) {
  const { why, body, cookie } = await change(FILE, (saved) => {
    const now = { ...EMPTY, ...saved };
    if (!now.on) return { result: { why: 'Hindi naka-on ang 2-step verification.' } };
    const { ok, why: reason, data } = check(now, code);
    if (!ok) return { data, result: { why: reason } };
    const made = work(data);
    return { data: made.data, result: made };
  });
  if (why) throw new Problem(why);
  return answer(body || {}, cookie?.());
}

export const guardActions = {
  async guardState(_, request) {
    const data = await read();
    const inside = !data.on || hasSession(request, data);
    return answer({ on: data.on, inside, codes: inside ? data.codes.length : 0, log: inside ? data.log : [] });
  },
  // Nothing is saved before the first code is right, so nobody can shut themselves out. The page gets the key locked and brings it back.
  async guardStart() {
    const secret = base32(randomBytes(20));
    return answer({ secret, link: `otpauth://totp/Video%20Editor?secret=${secret}&issuer=Video%20Editor`, pending: lock({ guard: secret, exp: Date.now() + HOUR / 4 }) });
  },
  async guardOn({ code, pending }) {
    let given = null;
    try { given = unlock(String(pending)); } catch { /* not ours */ }
    if (!given?.guard || given.exp < Date.now()) throw new Problem('Luma na ang QR code. Magsimula ulit.');
    const step = /^\d{6}$/.test(String(code).replace(/\s/g, '')) ? stepOf(given.guard, String(code).replace(/\s/g, ''), 0) : 0;
    if (!step) throw new Problem('Mali ang code. Tingnan kung tama ang oras ng phone mo, at subukan ang bagong 6 na numero.');
    const codes = Array.from({ length: 8 }, () => base32(randomBytes(10)).slice(0, 12));
    const made = await change(FILE, (saved) => {
      const now = { ...EMPTY, ...saved };
      const data = written({ ...now, on: true, secret: given.guard, step, codes: codes.map(hash), version: now.version + 1, wrong: 0, until: 0 }, 'In-on ang 2-step verification');
      return { data, result: data };
    });
    return answer({ codes: codes.map((c) => c.match(/.{4}/g).join('-')) }, cookieFor(made, false));
  },
  guardIn: ({ code, remember }) => withCode(code, (data) => {
    const next = written(data, 'May nag-login gamit ang code');
    return { data: next, cookie: () => cookieFor(next, remember === true) };
  }),
  guardOff: ({ code }) => withCode(code, (data) => ({ data: written({ ...EMPTY, version: data.version + 1, log: data.log }, 'In-off ang 2-step verification'), cookie: () => GONE })),
  // Every device has to sign in again, this one too.
  async guardEnd() {
    await change(FILE, (data) => ({ data: data && written({ ...EMPTY, ...data, version: (data.version || 1) + 1 }, 'Pina-logout ang lahat ng device') }));
    return answer({}, GONE);
  },
};
// What the password alone may do: the work of the cloud worker, making videos, and proving the second step itself.
export const OPEN = new Set(['take', 'at', 'finish', 'answerNow', 'replyCount', 'send', 'order', 'list', 'plan', 'key', 'trend', 'pilot', 'accounts', 'link', 'guardState', 'guardIn', 'guardOff']);
