// A device that the owner made known: the password of the editor was right there once, so it is not asked for again. A signed cookie that no script can read.
// It opens exactly what the password opens, nothing more: what needs the sign-in of the owner or the second step still needs it. A new password of the site ends every one of them.
import { createHmac, randomBytes } from 'node:crypto';
import { cookieOf, same } from './_session.js';

const COOKIE = '__Host-device'; const DAYS = 180;
// The key has a second secret of the server in it, so that a stolen cookie does not help to guess the password.
const markOf = (exp, nonce) => createHmac('sha256', `${process.env.EDITOR_PASSWORD?.trim()}|${process.env.GROQ_API_KEY}|known-device`).update(`device-1.${exp}.${nonce}`).digest('base64url');
export function isKnownDevice(request) {
  if (!process.env.EDITOR_PASSWORD?.trim() || !process.env.GROQ_API_KEY) return false; const [exp = '', nonce = '', sign = ''] = cookieOf(request, COOKIE).split('.');
  return /^\d{13}$/.test(exp) && Number(exp) > Date.now() && Number(exp) < Date.now() + (DAYS + 1) * 864e5 && /^[\w-]{16}$/.test(nonce) && same(sign, markOf(exp, nonce));
}
export function deviceCookie() { const seconds = DAYS * 24 * 3600; const exp = Date.now() + seconds * 1000; const nonce = randomBytes(12).toString('base64url'); return { exp, cookie: `${COOKIE}=${exp}.${nonce}.${markOf(exp, nonce)}; Path=/; Max-Age=${seconds}; HttpOnly; Secure; SameSite=Strict` }; }
export const NO_DEVICE = `${COOKIE}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Strict`;
