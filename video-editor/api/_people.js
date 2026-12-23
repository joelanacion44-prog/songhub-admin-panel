// Accounts of other people. Anybody can ask for one; nobody gets in before the owner says yes on the Profile page.
import { randomBytes, scrypt } from 'node:crypto';
import { promisify } from 'node:util';
import { changePeople, personCookie, readPeople, same } from './_session.js';
import { held } from './_shared.js';
import { Problem } from './_store.js';
import { event, later, whoIs } from './_watch.js';
import { addressOf } from './_where.js';

const HOUR = 3600e3;
const MOST = 50; // accounts
const WAITING = 20; // requests that nobody answered yet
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
const shown = (data) => answer({ people: data.people.map(({ id, name, state, at }) => ({ id, name, state, at })) });

function tooMany(request) {
  const now = Date.now();
  for (const [ip, { until }] of ASKED) if (until < now) ASKED.delete(ip);
  const from = addressOf(request) || 'unknown';
  const { count = 0, until = now + HOUR } = ASKED.get(from) || {};
  ASKED.set(from, { count: count + 1, until });
  return count >= 3;
}

// Works without signing in.
export async function accountNew({ id, name, password }, request) {
  const wait = held(request);
  if (wait) return wait;
  const own = plain(id);
  const called = String(name ?? '').trim().replace(/\s+/g, ' ');
  if (!/^[\p{L}\p{M}\p{N} .'-]{1,40}$/u.test(called)) throw new Problem('Isulat ang pangalan mo. Letra at numero lang.');
  if (!/^[a-z0-9][a-z0-9_-]{3,23}$/.test(own) || own.startsWith('may-ari')) throw new Problem('Ang User ID ay 4 hanggang 24 na letra o numero, walang space.');
  if (typeof password !== 'string' || password.length < 10 || password.length > 200) throw new Problem('Dapat 10 character o higit pa ang password.');
  if (new Set(password).size < 5 || password.toLowerCase().includes(own)) throw new Problem('Madaling hulaan ang password. Huwag isama ang User ID at huwag ulit-ulitin ang letra.');
  if (tooMany(request)) throw new Problem('Marami nang account ang ginawa rito. Subukan ulit pagkalipas ng isang oras.');
  const salt = randomBytes(16).toString('base64');
  const person = { id: own, name: called, salt, hash: await mangle(password, salt), state: 'wait', version: 1, at: Date.now() };
  await changePeople((now) => {
    const people = now.people.filter((p) => p.state === 'in' || p.at > Date.now() - LAPSE);
    if (people.some((p) => p.id === own)) throw new Problem('May gumagamit na ng User ID na iyan. Pumili ng iba.');
    if (people.length >= MOST || people.filter((p) => p.state === 'wait').length >= WAITING) throw new Problem('Puno na ang listahan ng mga account. Sabihan ang may-ari ng site.');
    return { data: { secret: now.secret || randomBytes(32).toString('base64url'), people: [...people, person] } };
  });
  later(event('account-new', `May humihingi ng account: ${called} (${own}), ${whoIs(request)}. Payagan o tanggihan sa Profile.`, 'warn'));
  return answer({ waiting: true });
}

// Used after the ID and password turned out not to be those of the owner. null: this is nobody.
export async function personIn({ id, password, remember }, request) {
  const data = await readPeople(true);
  const person = data.people.find((p) => p.id === plain(id));
  const hash = await mangle(password, (person || NOBODY).salt);
  if (!person || !same(hash, person.hash)) return null;
  if (person.state !== 'in') throw new Problem('Hinihintay pa ang pagpayag ng may-ari ng site. Subukan ulit mamaya.');
  later(event('account-in', `Nag-sign in si ${person.name} (${person.id}): ${whoIs(request)}`));
  const { exp, cookie } = personCookie(data, person, remember === true);
  return answer({ until: exp, person: person.name }, [cookie]);
}

// For the owner.
export const peopleActions = {
  people: async () => shown(await readPeople(true)),
  async peopleSet({ id, how }) {
    if (!['in', 'out'].includes(how)) throw new Problem('Hindi tama ang hiling.');
    const { data, person } = await changePeople((now) => {
      const found = now.people.find((p) => p.id === id);
      if (!found) throw new Problem('Wala na ang account na iyon.');
      const next = { ...now, people: how === 'out' ? now.people.filter((p) => p !== found) : now.people.map((p) => (p === found ? { ...p, state: 'in' } : p)) };
      return { data: next, result: { data: next, person: found } };
    });
    later(event(`account-${how}`, how === 'in' ? `Pinayagan ang account ni ${person.name} (${person.id})` : `Inalis ang account ni ${person.name} (${person.id})`, 'warn'));
    return shown(data);
  },
};
