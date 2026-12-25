// Fingerprint and face of a device (WebAuthn). The finger or the face itself never leaves the device: only a signature comes here.
import { createHash, createPublicKey, randomBytes, verify } from 'node:crypto';
import { originOf } from './_oauth.js';
import { same, signOf } from './_session.js';

const MINUTE = 60e3;
export const hostOf = (request) => new URL(originOf(request)).hostname;
// Something short that only this server can have made: "<kind>.<extra>.<time>.<chance>.<sign>".
export function seal(data, kind, extra = '') {
  const text = `${kind}.${extra}.${Date.now() + 10 * MINUTE}.${randomBytes(16).toString('hex')}`;
  return `${text}.${signOf(data, text)}`;
}
export function unseal(data, kind, given) {
  const parts = String(given || '').split('.');
  if (!data?.secret || parts.length !== 5 || parts[0] !== kind || !(Number(parts[2]) > Date.now()) || !same(parts[4], signOf(data, parts.slice(0, 4).join('.')))) return null;
  return { extra: parts[1], exp: Number(parts[2]), nonce: parts[3] };
}
const bytes = (text) => Buffer.from(String(text || '').slice(0, 20000), 'base64url');
// Checks what the browser signed: made here, for this site, a short time ago, with the finger, face or PIN of the device.
function readKey(request, data, kind, given, making) {
  const client = JSON.parse(bytes(given.client));
  const auth = bytes(given.auth);
  const seen = unseal(data, kind, Buffer.from(String(client.challenge), 'base64url').toString());
  const right = seen && client.type === (making ? 'webauthn.create' : 'webauthn.get') && client.origin === originOf(request)
    && auth.length >= 37 && auth.subarray(0, 32).equals(createHash('sha256').update(hostOf(request)).digest()) && (auth[32] & 5) === 5;
  return right ? { ...seen, auth } : null;
}
const TYPES = { ec: true, rsa: true, ed25519: true };
function publicKey(text) {
  const key = createPublicKey({ key: bytes(text), format: 'der', type: 'spki' });
  if (!TYPES[key.asymmetricKeyType]) throw new Error('key type');
  return key;
}
export const question = (data, kind, extra) => Buffer.from(seal(data, kind, extra)).toString('base64url');
// A new device: { id, key, type } or null.
export function newKey(request, data, kind, given, extra = '') {
  try {
    const seen = readKey(request, data, kind, given, true);
    if (!seen || seen.extra !== extra) return null;
    const size = seen.auth.readUInt16BE(53);
    const id = seen.auth.subarray(55, 55 + size).toString('base64url');
    return (seen.auth[32] & 64) && size > 0 && id === given.id ? { id, key: String(given.key), type: publicKey(given.key).asymmetricKeyType } : null;
  } catch (error) { console.warn('Passkey', error.message); return null; }
}
// The answer of a known device: { nonce, exp } or null. The caller sees to it that each question is answered once.
export function keyAnswer(request, data, kind, given, key) {
  try {
    const seen = key && readKey(request, data, kind, given, false);
    return seen && verify(key.type === 'ed25519' ? null : 'sha256', Buffer.concat([seen.auth, createHash('sha256').update(bytes(given.client)).digest()]), publicKey(key.key), bytes(given.sign)) ? seen : null;
  } catch { return null; }
}
