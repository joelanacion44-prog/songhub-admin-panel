// Web Push: messages that reach a phone while the site is closed. Encryption after RFC 8291, the sender's signature after RFC 8292.
import { createCipheriv, createECDH, createHash, createPrivateKey, hkdfSync, randomBytes, sign } from 'node:crypto';

// Only the services of the browsers: the address comes from the page, and the server must not be sent to other places with it.
const SERVICES = [/^fcm\.googleapis\.com$/, /^jmt17\.google\.com$/, /\.push\.services\.mozilla\.com$/, /\.notify\.windows\.com$/, /^web\.push\.apple\.com$/, /\.push\.apple\.com$/];
const b64 = (bytes) => Buffer.from(bytes).toString('base64url');
const bytes = (text) => Buffer.from(String(text), 'base64url');

export function readSub(sub) {
  let url;
  try { url = new URL(sub.endpoint); } catch { return null; }
  if (url.protocol !== 'https:' || url.port || url.username || url.href.length > 1000 || !SERVICES.some((s) => s.test(url.hostname))) return null;
  const { p256dh, auth } = sub.keys || {};
  if (bytes(p256dh).length !== 65 || bytes(p256dh)[0] !== 4 || bytes(auth).length !== 16) return null;
  return { endpoint: url.href, keys: { p256dh: b64(bytes(p256dh)), auth: b64(bytes(auth)) } };
}
export function newKeys() {
  const pair = createECDH('prime256v1');
  pair.generateKeys();
  const secret = pair.getPrivateKey(); // comes without its leading zeros
  return { public: b64(pair.getPublicKey()), private: b64(Buffer.concat([Buffer.alloc(32 - secret.length), secret])) };
}
// own and salt are only given by the test, which compares with the example of the standard.
export function seal(text, { p256dh, auth }, own = newKeys(), salt = randomBytes(16)) {
  const pair = createECDH('prime256v1');
  pair.setPrivateKey(bytes(own.private));
  const mine = pair.getPublicKey();
  const theirs = bytes(p256dh);
  const derive = (key, from, info, length) => Buffer.from(hkdfSync('sha256', key, from, info, length));
  const key = derive(pair.computeSecret(theirs), bytes(auth), Buffer.concat([Buffer.from('WebPush: info\0'), theirs, mine]), 32);
  const cipher = createCipheriv('aes-128-gcm', derive(key, salt, 'Content-Encoding: aes128gcm\0', 16), derive(key, salt, 'Content-Encoding: nonce\0', 12));
  const size = Buffer.alloc(4);
  size.writeUInt32BE(4096);
  return Buffer.concat([salt, size, Buffer.from([mine.length]), mine, cipher.update(Buffer.concat([Buffer.from(text), Buffer.from([2])])), cipher.final(), cipher.getAuthTag()]);
}
export function signature(endpoint, keys, site, now = Date.now()) {
  const point = bytes(keys.public);
  const key = createPrivateKey({ format: 'jwk', key: { kty: 'EC', crv: 'P-256', x: b64(point.subarray(1, 33)), y: b64(point.subarray(33)), d: keys.private } });
  const body = `${b64('{"typ":"JWT","alg":"ES256"}')}.${b64(JSON.stringify({ aud: new URL(endpoint).origin, exp: Math.floor(now / 1000) + 12 * 3600, sub: site }))}`;
  return `vapid t=${body}.${b64(sign('sha256', Buffer.from(body), { key, dsaEncoding: 'ieee-p1363' }))}, k=${keys.public}`;
}
// Resolves to 'sent', 'gone' when the device no longer listens, or 'failed'.
export async function push(sub, message, keys, site) {
  try {
    const response = await fetch(sub.endpoint, {
      method: 'POST',
      redirect: 'error',
      signal: AbortSignal.timeout(8000),
      headers: { ttl: '86400', urgency: 'high', 'content-encoding': 'aes128gcm', 'content-type': 'application/octet-stream', authorization: signature(sub.endpoint, keys, site), topic: createHash('sha256').update(message.tag || 'alarma').digest('base64url').slice(0, 32) },
      body: seal(JSON.stringify(message), sub.keys),
    });
    if (response.ok) return 'sent';
    console.error('Push refused', new URL(sub.endpoint).hostname, response.status, (await response.text()).slice(0, 200));
    return [404, 410].includes(response.status) ? 'gone' : 'failed';
  } catch (error) {
    console.error('Push failed', error.message);
    return 'failed';
  }
}
