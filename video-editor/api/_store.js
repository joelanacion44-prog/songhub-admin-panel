// Small encrypted files in the private storage: the accounts, the answers and the two-step sign-in.
import { createCipheriv, createDecipheriv, createHmac, randomBytes } from 'node:crypto';
import { get, put } from '@vercel/blob';

// A problem that may be shown to the user.
export class Problem extends Error {}

// The key comes from the password of the editor, so a new password makes the saved files unreadable.
const secret = () => createHmac('sha256', process.env.EDITOR_PASSWORD.trim()).update('accounts-1').digest();
export function lock(data) {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', secret(), iv);
  const body = Buffer.concat([cipher.update(JSON.stringify(data)), cipher.final()]);
  return JSON.stringify({ iv: iv.toString('base64'), tag: cipher.getAuthTag().toString('base64'), body: body.toString('base64') });
}
export function unlock(text) {
  const { iv, tag, body } = JSON.parse(text);
  const cipher = createDecipheriv('aes-256-gcm', secret(), Buffer.from(iv, 'base64'), { authTagLength: 16 });
  cipher.setAuthTag(Buffer.from(tag, 'base64'));
  return JSON.parse(Buffer.concat([cipher.update(Buffer.from(body, 'base64')), cipher.final()]));
}

// Returns { data, etag }; data is null when there is no file, or when it was made with an older password.
// A storage that cannot be reached throws, so that nobody mistakes it for an empty one.
export async function load(file) {
  const found = await get(file, { access: 'private', useCache: false });
  if (!found?.stream) return { data: null, etag: '' };
  const text = await new Response(found.stream).text();
  let data = null;
  try { data = unlock(text); } catch { /* another password */ }
  return { data, etag: found.blob.etag };
}
export const save = (file, data) => put(file, lock(data), { access: 'private', allowOverwrite: true, contentType: 'application/json', cacheControlMaxAge: 60 });

// Reads, changes and writes a file so that two requests at the same time cannot undo each other.
// change(data) returns { data, result }; without data nothing is written. It can run more than once.
export async function change(file, work) {
  for (let attempt = 1; ; attempt++) {
    const { data, etag } = await load(file);
    const made = await work(data);
    if (!made.data) return made.result;
    try {
      await put(file, lock(made.data), { access: 'private', contentType: 'application/json', cacheControlMaxAge: 60, ...(etag ? { ifMatch: etag } : { allowOverwrite: false }) });
      return made.result;
    } catch (error) {
      if (attempt === 5) throw error;
      await new Promise((resolve) => { setTimeout(resolve, 60 * attempt + Math.random() * 120); });
    }
  }
}
