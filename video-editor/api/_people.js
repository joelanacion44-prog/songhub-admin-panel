// Accounts of other people. Anybody can ask for one; nobody gets in before the owner says yes.
import { randomBytes, scrypt } from 'node:crypto';
import { promisify } from 'node:util';
import { changePeople, NO_PERSON, notOwner, personCookie, personOf, readPeople, same } from './_session.js';
import { held } from './_shared.js';
import { Problem } from './_store.js';
import { clean, dropGps, forgetVisits, readGps, shareGps, visited, visitsOf } from './_visits.js';
import { event, later, watchActions, whoIs } from './_watch.js';
import { hostOf, keyAnswer, newKey, question } from './_webkey.js';
import { addressOf, placeActions } from './_where.js';

const HOUR = 3600e3;
const MOST = 50; // accounts
const WAITING = 20; // requests that nobody answered yet
const KEYS = 5; // devices with a face or finger, for one account
const LAPSE = 14 * 24 * HOUR; // after this a request without an answer is gone
const ASKED = new Map(); // address -> { count, until }; every copy of the server counts for itself
const slow = promisify(scrypt);
const mangle = async (password, salt) => (await slow(String(password ?? '').slice(0, 200).normalize('NFC'), Buffer.from(salt, 'base64'), 32)).toString('base64');
const plain = (id) => String(id ?? '').trim().toLowerCase();
const NOBODY = { salt: 'AAAAAAAAAAAAAAAAAAAAAA==', hash: '' };
const answer = (body, cookies = []) => {
  const response = Response.json(body, { headers: { 'cache-control': 'no-store' } });
  for (const cookie of cookies) response.headers.append('set-cookie', cookie);
  return response;
};
const view = ({ id, name, state, at, keys = [], face = false }) => ({ id, name, state, at, face, keys: keys.map((k) => ({ id: k.id, name: k.name, at: k.at })) });
const shown = async (data) => { const visits = await visitsOf(); return answer({ people: data.people.map((p) => ({ ...view(p), devices: visits[p.id] || [] })) }); };

function tooMany(request) {
  const now = Date.now();
  for (const [ip, { until }] of ASKED) if (until < now) ASKED.delete(ip);
  const from = addressOf(request) || 'unknown';
  const { count = 0, until = now + HOUR } = ASKED.get(from) || {};
  ASKED.set(from, { count: count + 1, until });
  return count >= 3;
}

// Works without signing in.
async function accountNew({ id, name, password, agree, device, gps }, request) {
  const wait = held(request);
  if (wait) return wait;
  const own = plain(id);
  const called = String(name ?? '').trim().replace(/\s+/g, ' ');
  if (!/^[\p{L}\p{M}\p{N} .'-]{1,40}$/u.test(called)) throw new Problem('Isulat ang pangalan mo. Letra at numero lang.');
  if (!/^[a-z0-9][a-z0-9_-]{3,23}$/.test(own) || own.startsWith('may-ari')) throw new Problem('Ang User ID ay 4 hanggang 24 na letra o numero, walang space.');
  if (typeof password !== 'string' || password.length < 10 || password.length > 200) throw new Problem('Dapat 10 character o higit pa ang password.');
  if (new Set(password).size < 5 || password.toLowerCase().includes(own)) throw new Problem('Madaling hulaan ang password. Huwag isama ang User ID at huwag ulit-ulitin ang letra.');
  if (agree !== true) throw new Problem('Basahin at i-check muna ang tungkol sa privacy.');
  if (tooMany(request)) throw new Problem('Marami nang account ang ginawa rito. Subukan ulit pagkalipas ng isang oras.');
  const salt = randomBytes(16).toString('base64');
  const person = { id: own, name: called, salt, hash: await mangle(password, salt), state: 'wait', version: 1, at: Date.now(), agreed: Date.now() };
  await changePeople((now) => {
    const people = now.people.filter((p) => p.state !== 'wait' || p.at > Date.now() - LAPSE);
    if (people.some((p) => p.id === own)) throw new Problem('May gumagamit na ng User ID na iyan. Pumili ng iba.');
    if (people.length >= MOST || people.filter((p) => p.state === 'wait').length >= WAITING) throw new Problem('Puno na ang listahan ng mga account. Sabihan ang may-ari ng site.');
    return { data: { ...now, secret: now.secret || randomBytes(32).toString('base64url'), people: [...people, person] } };
  });
  await visited(request, own, device, { gps: readGps(gps), always: true });
  later(event('account-new', `May humihingi ng account: ${called} (${own}), ${whoIs(request)}. Payagan o tanggihan sa Control.`, 'warn'));
  return answer({ waiting: true });
}

const REFUSED = { wait: 'Hinihintay pa ang pagpayag ng may-ari ng site. Subukan ulit mamaya.', stop: 'Pansamantalang pinahinto ng may-ari ang account na ito.' };
function letIn(data, person, remember, device, request, how) {
  if (person.state !== 'in') throw new Problem(REFUSED[person.state] || REFUSED.wait);
  later(event('account-in', `Nag-sign in si ${person.name} (${person.id})${how}: ${whoIs(request)}`));
  later(visited(request, person.id, device, { always: true }));
  const { exp, cookie } = personCookie(data, person, remember === true);
  return answer({ until: exp, person: person.name }, [cookie]);
}
// Used after the ID and password turned out not to be those of the owner. null: this is nobody.
export async function personIn({ id, password, remember, device }, request) {
  const data = await readPeople(true);
  const person = data.people.find((p) => p.id === plain(id));
  const hash = await mangle(password, (person || NOBODY).salt);
  if (!person || !same(hash, person.hash)) return null;
  if (person.state === 'in' && person.face && person.keys?.length) return answer({ needs: 'face' }); // the password alone does not open it
  return letIn(data, person, remember, device, request, '');
}

/* ---------- what somebody with an account may do with it ---------- */

const mine = async (request) => { const person = await personOf(request); if (!person) throw new Problem('Mag-sign in muna sa account mo.'); return person; };
const alter = (id, work) => changePeople((now) => { const found = now.people.find((p) => p.id === id); if (!found) throw new Problem('Wala na ang account na iyon.'); const next = work(found); const data = { ...now, people: now.people.map((p) => (p === found ? next : p)) }; return { data, result: { data, person: next } }; });
const own = async (person) => answer({ me: { ...view(person), devices: (await visitsOf())[person.id] || [] } });
export const personOutside = {
  accountNew,
  personState: async (_, request) => own(await mine(request)),
  async personHere({ device }, request) { const person = await personOf(request); if (person) later(visited(request, person.id, device)); return answer({}); },
  async personPlace({ on, device, gps }, request) {
    const person = await mine(request);
    if (on === true) await shareGps(request, person.id, device, gps); else await dropGps(person.id);
    return own(person);
  },
  async personKeyNew(_, request) {
    const person = await mine(request);
    if ((person.keys || []).length >= KEYS) throw new Problem(`Hanggang ${KEYS} device lang. Magtanggal muna ng isa.`);
    const data = await readPeople();
    return answer({ challenge: question(data, 'pnew', person.id), site: hostOf(request), user: Buffer.from(`person:${person.id}`).toString('base64url'), id: person.id, name: person.name, keys: (person.keys || []).map((k) => k.id) });
  },
  async personKeyAdd(given, request) {
    const person = await mine(request);
    const got = newKey(request, await readPeople(true), 'pnew', given, person.id);
    if (!got) throw new Problem('Hindi natanggap ang mukha o fingerprint. Subukan ulit.');
    const made = { ...got, name: clean(given.device) || whoIs(request).split(',')[0], at: Date.now() };
    const { person: next } = await alter(person.id, (p) => ({ ...p, keys: [...(p.keys || []).filter((k) => k.id !== made.id), made].slice(0, KEYS) }));
    later(event('account-face', `Naglagay ng Face lock si ${person.name} (${person.id}): ${made.name}`));
    return own(next);
  },
  async personKeyDrop({ id }, request) {
    const person = await mine(request);
    const { person: next } = await alter(person.id, (p) => { const keys = (p.keys || []).filter((k) => k.id !== id); return { ...p, keys, face: Boolean(p.face && keys.length) }; });
    return own(next);
  },
  async personFace({ on }, request) {
    const person = await mine(request);
    if (on === true && !person.keys?.length) throw new Problem('Idagdag muna ang mukha o fingerprint ng device na ito.');
    return own((await alter(person.id, (p) => ({ ...p, face: on === true }))).person);
  },
  // Nobody's name is needed: the device knows which account its key belongs to.
  async personKey(_, request) {
    const data = await readPeople(true);
    if (!data.secret || !data.people.some((p) => p.keys?.length)) throw new Problem('Wala pang account na may Face lock. Mag-sign in muna gamit ang password, tapos idagdag ang mukha o fingerprint.');
    return answer({ challenge: question(data, 'pin'), site: hostOf(request) });
  },
  async personKeyIn(given, request) {
    const wait = held(request);
    if (wait) return wait;
    const data = await readPeople(true);
    const person = data.people.find((p) => p.keys?.some((k) => k.id === given.id));
    const seen = person && keyAnswer(request, data, 'pin', given, person.keys.find((k) => k.id === given.id));
    const fresh = seen && await changePeople((now) => { // each question is answered once
      const used = (now.used || []).filter((u) => u.exp > Date.now());
      return used.some((u) => u.nonce === seen.nonce) ? { result: false } : { data: { ...now, used: [...used, { nonce: seen.nonce, exp: seen.exp }] }, result: true };
    });
    if (!fresh) throw new Problem('Hindi nakilala ang mukha o fingerprint. Subukan ulit, o gamitin ang password.');
    return letIn(data, person, given.remember, given.device, request, ' gamit ang Face lock');
  },
  // Leaving takes everything along that was kept about the account.
  async personLeave(_, request) {
    const person = await mine(request);
    await changePeople((now) => ({ data: { ...now, people: now.people.filter((p) => p.id !== person.id) } }));
    await forgetVisits(person.id);
    later(event('account-out', `Binura ni ${person.name} (${person.id}) ang sariling account`, 'warn'));
    return answer({}, [NO_PERSON]);
  },
};

/* ---------- for the owner ---------- */

const DOES = {
  in: [(p) => ({ ...p, state: 'in' }), 'Pinayagan ang account ni'],
  stop: [(p) => ({ ...p, state: 'stop', version: p.version + 1 }), 'Pinahinto ang account ni'],
  end: [(p) => ({ ...p, version: p.version + 1 }), 'Pina-sign out sa lahat ng device si'],
  unface: [(p) => ({ ...p, keys: [], face: false, version: p.version + 1 }), 'Inalis ang Face lock ni'],
};
export const peopleActions = {
  people: async (_, request) => await notOwner(request) || shown(await readPeople(true)),
  async peopleSet({ id, how }, request) {
    const no = await notOwner(request);
    if (no) return no;
    if (how !== 'out' && !Object.hasOwn(DOES, how)) throw new Problem('Hindi tama ang hiling.');
    const { data, person } = await changePeople((now) => {
      const found = now.people.find((p) => p.id === id);
      if (!found) throw new Problem('Wala na ang account na iyon.');
      if (['end', 'unface'].includes(how) && found.state !== 'in') throw new Problem('Hindi pa pinapayagan ang account na ito.');
      const next = { ...now, people: how === 'out' ? now.people.filter((p) => p !== found) : now.people.map((p) => (p === found ? DOES[how][0](p) : p)) };
      return { data: next, result: { data: next, person: found } };
    });
    if (how === 'out') await forgetVisits(id);
    later(event(`account-${how}`, `${how === 'out' ? 'Inalis ang account ni' : DOES[how][1]} ${person.name} (${person.id})`, 'warn'));
    return shown(data);
  },
  // Everything of the Control page at once.
  async control(_, request) {
    const no = await notOwner(request);
    if (no) return no;
    const [people, places, watch] = await Promise.all([shown(await readPeople(true)), placeActions.placeState(_, request), watchActions.watchState()].map(async (r) => (await r).json()));
    return answer({ people: people.people, seen: places.seen, here: places.here, events: watch.events.slice(0, 30) });
  },
};
