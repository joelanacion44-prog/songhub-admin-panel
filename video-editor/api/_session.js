// The signed-in owner: a cookie that the pages cannot read. With "owner only" on, the password alone does not open the site.
// The key of the cookie is random and saved, so somebody who knows the password cannot make a cookie.
import { createHash, createHmac, timingSafeEqual } from 'node:crypto';
import { change, load } from './_store.js';

const FILE = 'settings/owner.json';
const COOKIE = '__Host-owner';
export const OWNER = '@owner'; // what the pages send in place of the password when the owner is signed in
const FRESH = 60e3; // how long this copy of the server keeps what it read
let kept = null; // { data, at }

export async function readOwner(fresh = false) {
  if (!process.env.BLOB_READ_WRITE_TOKEN && !process.env.VERCEL) return null; // no storage: a copy on a computer, which has only a password
  if (kept && !fresh && Date.now() - kept.at < FRESH) return kept.data;
  try {
    kept = { data: (await load(FILE)).data, at: Date.now() };
  } catch (error) {
    if (!kept) throw error;
    console.error('Owner file', error.message); // what was read before still counts
  }
  return kept.data;
}
// work(data) returns { data, result }, like change() of the storage.
export async function changeOwner(work) {
  const { data, result } = await change(FILE, async (saved) => {
    const made = await work(saved);
    return { ...made, result: { data: made.data || saved, result: made.result } };
  });
  kept = { data, at: Date.now() };
  return result;
}

export const same = (a, b) => timingSafeEqual(createHash('sha256').update(String(a)).digest(), createHash('sha256').update(String(b)).digest());
export const signOf = (data, text) => createHmac('sha256', data.secret).update(text).digest('base64url');
const cookieOf = (request, name) => (request.headers.get('cookie') || '').split(/;\s*/).find((c) => c.startsWith(`${name}=`))?.slice(name.length + 1) || '';
export { cookieOf };
export function isOwner(request, data) {
  if (!data?.secret) return false;
  const [exp, sign] = cookieOf(request, COOKIE).split('.');
  return /^\d{13}$/.test(exp) && Number(exp) > Date.now() && same(sign || '', signOf(data, `session-1.${data.version}.${exp}`));
}
export function ownerCookie(data, remember) {
  const seconds = remember ? 30 * 24 * 3600 : 12 * 3600;
  const exp = Date.now() + seconds * 1000;
  return { exp, cookie: `${COOKIE}=${exp}.${signOf(data, `session-1.${data.version}.${exp}`)}; Path=/; Max-Age=${seconds}; HttpOnly; Secure; SameSite=Strict` };
}
export const ownerWays = (o) => ({ google: Boolean(o?.google?.sub), facebook: Boolean(o?.facebook?.user), passkey: Boolean(o?.keys?.length), login: Boolean(o?.login) });
// For what only the owner may see: once the owner has a sign-in of their own, the password of the editor is not enough. An answer that refuses, or null.
export async function notOwner(request) {
  const o = await readOwner(true);
  return !Object.values(ownerWays(o)).some(Boolean) || isOwner(request, o) ? null : Response.json({ error: 'Ang may-ari lang ang makakakita nito. Mag-sign in bilang may-ari sa Profile.', owner: true }, { status: 401, headers: { 'x-owner-only': '1', 'cache-control': 'no-store' } });
}
export const NO_OWNER = `${COOKIE}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Strict`;

/* ---------- the people that the owner let in ---------- */

// They may use the editor and the free AI, never the accounts, the posts or the settings of the owner.
const PEOPLE = 'settings/people.json';
const PERSON = '__Host-person';
const NONE = { secret: '', people: [] }; // person: { id, name, salt, hash, state: 'wait' | 'in', version, at }
let crowd = null; // { data, at }
export async function readPeople(fresh = false) {
  if (!process.env.BLOB_READ_WRITE_TOKEN) return NONE;
  if (!crowd || fresh || Date.now() - crowd.at >= FRESH) crowd = { data: { ...NONE, ...(await load(PEOPLE)).data }, at: Date.now() };
  return crowd.data;
}
export async function changePeople(work) {
  const { data, result } = await change(PEOPLE, async (saved) => {
    const now = { ...NONE, ...saved };
    const made = await work(now);
    return { ...made, result: { data: made.data || now, result: made.result } };
  });
  crowd = { data, at: Date.now() };
  return result;
}
const markOf = (data, person, exp) => signOf(data, `person-1.${person.id}.${person.version}.${exp}`);
// Who is signed in with an account that is still allowed, or null.
export async function personOf(request) {
  const [exp, id, sign] = cookieOf(request, PERSON).split('.');
  if (!/^\d{13}$/.test(exp) || !(Number(exp) > Date.now())) return null;
  const data = await readPeople();
  const person = data.secret && data.people.find((p) => p.id === id && p.state === 'in' && !(p.until && p.until < Date.now()));
  return person && same(sign || '', markOf(data, person, exp)) ? person : null;
}
export function personCookie(data, person, remember) {
  const seconds = remember ? 30 * 24 * 3600 : 12 * 3600;
  const exp = Date.now() + seconds * 1000;
  return { exp, cookie: `${PERSON}=${exp}.${person.id}.${markOf(data, person, exp)}; Path=/; Max-Age=${seconds}; HttpOnly; Secure; SameSite=Strict` };
}
export const NO_PERSON = `${PERSON}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Strict`;
