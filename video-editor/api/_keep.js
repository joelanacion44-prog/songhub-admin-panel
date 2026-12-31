// Remembers what was read from the storage, so that the storage is asked as little as possible: its free plan allows 10,000 readings and 2,000 writings or listings a month.
// The memory is the Runtime Cache of Vercel, shared by all copies of the server in the one region where they run. Whoever writes a file puts the new one here at once.
// Only what the storage holds is kept, as it stands there, so the locked files stay locked. Without the cache everything is simply read again.
import { getCache } from '@vercel/functions';

const HOUR = 3600;
const shelf = () => globalThis[Symbol.for('eksena-shelf')] || (process.env.VERCEL ? getCache({ namespace: 'eksena-keep' }) : null); // the first is for the tests
export const recall = async (key) => { try { return (await shelf()?.get(key)) ?? null; } catch { return null; } };
// Returns whether it is really there.
export const keep = async (key, value, ttl = HOUR) => { const at = shelf(); if (!at) return false; try { await at.set(key, value, { ttl }); return true; } catch { return false; } };
export const forget = async (key) => { try { await shelf()?.delete(key); } catch { /* it ends by itself */ } };

const long = (file) => (/(owner|people|guard|block)\.json$/.test(file) ? 3 : 12) * HOUR; // who may come in is looked up more often, should the memory ever miss a change
const BIG = 1.2e6; // letters; a bigger file is read each time
// file: its path. read(): { text, etag } from the storage itself.
export async function remembered(file, read) {
  const key = `file:${file}`; const had = await recall(key); if (had) return had;
  const found = await read(); const value = { text: found.text, etag: found.etag };
  if (value.text.length < BIG && !await recall(key)) await keep(key, value, long(file)); // somebody may have written a newer one in the meantime
  return value;
}
// Around every writing: the old one goes first, so that a cache that fails in the middle never keeps it.
export async function written(file, text, write) {
  const key = `file:${file}`; await forget(key); const made = await write();
  if (text.length < BIG) await keep(key, { text, etag: String(made?.etag || '').replace(/^W\//, '') }, long(file)); return made;
}
