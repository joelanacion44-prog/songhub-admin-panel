// Small encrypted files in the private storage: the accounts, the answers and the two-step sign-in.
import { createCipheriv, createDecipheriv, createHmac, randomBytes } from 'node:crypto';
import { get, head, put } from '@vercel/blob';
import { remembered, written } from './_keep.js';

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

const strong = (etag) => String(etag || '').replace(/^W\//, '');
// Returns { data, etag, text }; data is null when there is no file, or when it was made with an older password.
// A storage that cannot be reached throws, so that nobody mistakes it for an empty one.
// fresh: from the storage itself; only what is about to be changed needs that.
export async function load(file, { fresh = false } = {}) {
  const { text, etag } = fresh ? await raw(file) : await remembered(file, () => raw(file)); let data = null;
  if (text) try { data = unlock(text); } catch { /* another password */ }
  return { data, etag, text };
}
// A small file that is not locked, as it was saved with savePlain, or null.
export async function loadPlain(file) { const { text } = await remembered(file, () => raw(file)); try { return text ? JSON.parse(text) : null; } catch { return null; } }
export const savePlain = (file, data) => { const text = JSON.stringify(data); return written(file, text, () => put(file, text, { access: 'private', allowOverwrite: true, contentType: 'application/json', cacheControlMaxAge: 60 })); };
async function raw(file, again = 2) {
  // Not compressed: a compressed answer has another ETag than the file, and then nothing could be saved with it.
  let found;
  try { found = await get(file, { access: 'private', useCache: false, headers: { 'accept-encoding': 'identity' } }); } catch (error) {
    if (!again || !/\b(429|503)\b/.test(error.message)) throw error; // too many at once: a moment later it is there
    await new Promise((done) => { setTimeout(done, 500 * (3 - again) + Math.random() * 300); });
    return raw(file, again - 1);
  }
  if (!found?.stream) return { etag: '', text: '' };
  return { etag: strong(found.blob.etag), text: await new Response(found.stream).text() };
}
export const save = (file, data) => { const text = lock(data); return written(file, text, () => put(file, text, { access: 'private', allowOverwrite: true, contentType: 'application/json', cacheControlMaxAge: 60 })); };

// Reads, changes and writes a file so that two requests at the same time cannot undo each other.
// change(data) returns { data, result }; without data nothing is written. It can run more than once.
export async function change(file, work) {
  let before = null; // the file as the last attempt read it
  for (let attempt = 1; ; attempt++) {
    // After a refusal the storage itself says which version it has, asked before reading, so an older one is refused again.
    const known = attempt > 1 ? strong((await head(file).catch(() => null))?.etag) : '';
    const { data, etag: seen, text } = await load(file, { fresh: true });
    const etag = text ? known || seen : '';
    // Every save writes other bytes. The same bytes after two refusals: nobody else is writing, only the ETag is wrong.
    const alone = attempt > 2 && text !== '' && text === before;
    before = text;
    const made = await work(data);
    if (!made.data) return made.result;
    try {
      const next = lock(made.data);
      await written(file, next, () => put(file, next, { access: 'private', contentType: 'application/json', cacheControlMaxAge: 60, ...(alone ? { allowOverwrite: true } : etag ? { ifMatch: etag } : { allowOverwrite: false }) }));
      return made.result;
    } catch (error) {
      if (attempt === 6) throw error;
      await new Promise((resolve) => { setTimeout(resolve, 60 * attempt + Math.random() * 120); });
    }
  }
}
