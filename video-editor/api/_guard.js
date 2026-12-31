// Two-step sign-in with an authenticator app (TOTP, RFC 6238). When it is on, everything that posts, answers or touches an account
// needs a signed cookie besides the password. The cloud worker has only the password, so it cannot do those things.
// A PIN and a pattern are a further lock for what touches Facebook and YouTube; they are asked again after a quarter of an hour.
import { createHash, createHmac, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import { change, load, lock, Problem, unlock } from './_store.js';
import { event, later } from './_watch.js';

const FILE = 'settings/guard.json';
const COOKIE = '__Host-editor';
const HOUR = 3600e3;
const TRIES = 5; // wrong codes before a pause
const PAUSE = 15 * 60e3;
const EMPTY = { on: false, secret: '', codes: [], version: 1, step: 0, wrong: 0, until: 0, log: [], locks: {}, lockWrong: 0, lockUntil: 0 };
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
function holds(request, name, sign) {
  const given = (request.headers.get('cookie') || '').split(/;\s*/).find((c) => c.startsWith(`${name}=`))?.slice(name.length + 1) || '';
  const [exp, mark] = given.split('.');
  return /^\d{13}$/.test(exp) && Number(exp) > Date.now() && same(mark || '', sign(exp));
}
const hasSession = (request, data) => holds(request, COOKIE, (exp) => signed(data, exp));

/* ---------- PIN and pattern ---------- */

const OPENED = '__Host-unlock';
const STAY = 15 * 60; // seconds that the locks stay open
const KINDS = {
  // Six numbers that are not all the same and not in a row.
  pin: (v) => /^\d{6}$/.test(v) && !/^(\d)\1+$/.test(v) && !'01234567890'.includes(v) && !'09876543210'.includes(v),
  // The numbers of the dots, 0 to 8, in the order they were drawn.
  pattern: (v) => /^[0-8]{5,9}$/.test(v) && new Set(v).size === v.length,
};
const lockNames = (data) => Object.keys(KINDS).filter((k) => data.locks[k]);
const mangle = (kind, value, salt) => scryptSync(createHmac('sha256', process.env.EDITOR_PASSWORD.trim()).update(`${kind}-1.${value}`).digest(), Buffer.from(salt, 'base64'), 32).toString('base64');
const openSign = (data, exp) => createHmac('sha256', process.env.EDITOR_PASSWORD.trim()).update(`unlock-1.${lockNames(data).map((k) => data.locks[k].hash).join('.')}.${exp}`).digest('base64url');
const isOpen = (request, data) => !lockNames(data).length || holds(request, OPENED, (exp) => openSign(data, exp));
function openCookie(data) {
  const exp = Date.now() + STAY * 1000;
  return `${OPENED}=${exp}.${openSign(data, exp)}; Path=/; Max-Age=${STAY}; HttpOnly; Secure; SameSite=Strict`;
}
const read = async () => ({ ...EMPTY, ...(await load(FILE)).data });
const written = (data, text) => ({ ...data, log: [{ at: Date.now(), text }, ...data.log].slice(0, 30) });

// Returns an error response when the second step is still missing. A storage that cannot be read throws, so the answer is never yes by accident.
// hard: the action touches Facebook or YouTube, so the PIN and the pattern are needed too.
export async function unproven(request, hard = false) {
  const data = await read();
  if (data.on && !hasSession(request, data)) return Response.json({ error: 'Ilagay ang 6 na numero mula sa authenticator app mo.', second: true }, { status: 403 });
  if (hard && !isOpen(request, data)) return Response.json({ error: 'Naka-lock ito. Kailangan ang PIN o pattern mo.', locks: lockNames(data) }, { status: 403 });
  return null;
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
  return { alarm: 'May 5 beses na nagkamali ng authenticator code. Naka-lock ito nang 15 minuto', why: 'Maraming maling code. Subukan ulit pagkalipas ng 15 minuto.', data: written({ ...data, wrong: 0, until: Date.now() + PAUSE }, 'Na-lock ng 15 minuto dahil sa 5 maling code') };
}
const answer = (body, cookie) => Response.json(body, { headers: { 'cache-control': 'no-store', ...(cookie && { 'set-cookie': cookie }) } });
const raise = (kind, text, level) => { later(event(kind, text, level)); };
// Runs work(data) when the code is right, and answers with what it returns: { data, body, cookie }.
async function withCode(code, work) {
  const { why, body, cookie, alarm } = await change(FILE, (saved) => {
    const now = { ...EMPTY, ...saved };
    if (!now.on) return { result: { why: 'Hindi naka-on ang 2-step verification.' } };
    const { ok, why: reason, data, alarm: loud } = check(now, code);
    if (!ok) return { data, result: { why: reason, alarm: loud } };
    const made = work(data);
    return { data: made.data, result: made };
  });
  if (alarm) raise('code', alarm, 'alarm');
  if (why) throw new Problem(why);
  return answer(body || {}, cookie?.());
}

export const guardActions = {
  async guardState(_, request) {
    const data = await read();
    const inside = !data.on || hasSession(request, data);
    return answer({ on: data.on, inside, codes: inside ? data.codes.length : 0, log: inside ? data.log : [], locks: lockNames(data), open: isOpen(request, data) });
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
    raise('guard', 'In-on ang Google Authenticator', 'info');
    return answer({ codes: codes.map((c) => c.match(/.{4}/g).join('-')) }, cookieFor(made, false));
  },
  guardIn: ({ code, remember }) => withCode(code, (data) => {
    const next = written(data, 'May nag-login gamit ang code');
    return { data: next, cookie: () => cookieFor(next, remember === true) };
  }),
  async guardOff({ code }) {
    const done = await withCode(code, (data) => ({ data: written({ ...EMPTY, version: data.version + 1, log: data.log, locks: data.locks }, 'In-off ang 2-step verification'), cookie: () => GONE }));
    raise('guard', 'Pinatay ang Google Authenticator. Kung hindi ikaw ito, palitan agad ang password.', 'alarm');
    return done;
  },
  async lockSet({ kind, value }) {
    if (!Object.hasOwn(KINDS, kind) || !KINDS[kind](String(value))) throw new Problem(kind === 'pin' ? 'Anim na numero ang PIN. Huwag magkakapareho o sunod-sunod.' : 'Pagdugtungin ang 5 hanggang 9 na tuldok, at huwag ulitin ang tuldok.');
    const salt = randomBytes(16).toString('base64');
    const made = await change(FILE, (saved) => {
      const now = { ...EMPTY, ...saved };
      const data = written({ ...now, locks: { ...now.locks, [kind]: { salt, hash: mangle(kind, String(value), salt) } }, lockWrong: 0, lockUntil: 0 }, `Naglagay ng ${kind === 'pin' ? 'PIN' : 'pattern'}`);
      return { data, result: data };
    });
    raise('lock-set', `Naglagay ng bagong ${kind === 'pin' ? 'PIN' : 'pattern'} para sa Facebook at YouTube`, 'warn');
    return answer({ locks: lockNames(made) }, openCookie(made));
  },
  async lockOff({ kind }) {
    const made = await change(FILE, (saved) => {
      const now = { ...EMPTY, ...saved };
      const { [kind]: gone, ...locks } = now.locks;
      const data = written({ ...now, locks }, `Tinanggal ang ${kind === 'pin' ? 'PIN' : 'pattern'}`);
      return { data, result: data };
    });
    raise('lock-off', `Tinanggal ang ${kind === 'pin' ? 'PIN' : 'pattern'} para sa Facebook at YouTube`, 'warn');
    return answer({ locks: lockNames(made) }, openCookie(made));
  },
  async lockIn(given) {
    const { data, why, alarm } = await change(FILE, (saved) => {
      const now = { ...EMPTY, ...saved };
      if (now.lockUntil > Date.now()) return { result: { why: `Maraming maling subok. Maghintay ng ${Math.ceil((now.lockUntil - Date.now()) / 60e3)} minuto.` } };
      const right = lockNames(now).map((k) => same(mangle(k, String(given[k] ?? ''), now.locks[k].salt), now.locks[k].hash)).every(Boolean); // all are compared, so the time says nothing
      if (right) { const next = { ...now, lockWrong: 0, lockUntil: 0 }; return { data: now.lockWrong ? next : undefined, result: { data: next } }; }
      const wrong = now.lockWrong + 1;
      if (wrong < TRIES) return { data: { ...now, lockWrong: wrong }, result: { why: `Mali ang ${lockNames(now).map((k) => (k === 'pin' ? 'PIN' : 'pattern')).join(' o ')}. ${TRIES - wrong} subok na lang.` } };
      return { data: written({ ...now, lockWrong: 0, lockUntil: Date.now() + PAUSE }, 'Na-lock ng 15 minuto dahil sa 5 maling PIN o pattern'), result: { why: 'Maraming maling subok. Maghintay ng 15 minuto.', alarm: true } };
    });
    if (alarm) raise('pin', 'May 5 beses na nagkamali ng PIN o pattern ng Facebook at YouTube. Naka-lock ito nang 15 minuto.', 'alarm');
    if (why) throw new Problem(why);
    return answer({}, openCookie(data));
  },
  // For a forgotten PIN: an authenticator or recovery code, when there is one.
  lockForget: ({ code }) => withCode(code, (data) => ({ data: written({ ...data, locks: {}, lockWrong: 0, lockUntil: 0 }, 'Inalis ang PIN at pattern gamit ang code') })),
  // Every device has to sign in again, this one too.
  async guardEnd() {
    await change(FILE, (data) => ({ data: data && written({ ...EMPTY, ...data, version: (data.version || 1) + 1 }, 'Pina-logout ang lahat ng device') }));
    return answer({}, GONE);
  },
};
// Without an authenticator the accounts are disconnected first (box.js), so a stranger with the password gains nothing.
export const dropLocks = () => change(FILE, (saved) => (saved ? { data: written({ ...EMPTY, ...saved, locks: {}, lockWrong: 0, lockUntil: 0 }, 'Inalis ang PIN at pattern') } : {}));
// For somebody who proved two things at once, such as a device and a finger.
export async function guardCookie(remember) {
  const data = await read();
  return data.on ? cookieFor(data, remember) : '';
}
export const guardIsOn = async () => (await read()).on;
// What touches Facebook and YouTube, and the locks themselves. A saved auto pilot and a sent graph can post by themselves later.
// The owner chose to leave the automations of Nodes (autoSave, autoNow, speechKey) out of the locks, so that a schedule is set without a PIN. The password and the second step still count.
export const HARD = new Set(['connectYoutube', 'connectFacebook', 'connectMeta', 'choosePage', 'forget', 'post', 'postCover', 'postComment', 'studioEdit', 'studioCover', 'studioReply', 'bantayDo', 'postPhotos', 'claudeSend', 'claudeAgain', 'claudeEdit', 'claudeRules', 'replySend', 'replySave', 'replyStop', 'savePilot', 'sendNodes', 'lockSet', 'lockOff']);
// What the password alone may do: the work of the cloud worker, making videos, and proving the second step itself.
export const OPEN = new Set(['take', 'at', 'finish', 'answerNow', 'speechSay', 'speechState', 'replyCount', 'flopRules', 'send', 'order', 'list', 'plan', 'orders', 'key', 'trend', 'pilot', 'autos', 'office', 'linkInfo', 'stylesSync', 'brandLoad', 'accounts', 'link', 'claudeList', 'voiceState', 'guardState', 'guardIn', 'guardOff']);
