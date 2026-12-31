// Accounts of other people. Anybody can ask for one; nobody gets in before the owner says yes.
import { randomBytes, scrypt } from 'node:crypto';
import { promisify } from 'node:util';
import { changePeople, cookieOf, NO_PERSON, notOwner, personCookie, personOf, readOwner, readPeople, same, signOf } from './_session.js';
import { goodAbout, goodCover, googlePhoto, photoOf, setPhoto } from './_photos.js';
import { guessing, held } from './_shared.js';
import { Problem } from './_store.js';
import { clean, dropGps, forgetVisits, readGps, shareGps, visited, visitsOf } from './_visits.js';
import { addEdit, editsOf, forgetEdits } from './_edits.js';
import { event, later, watchActions, whoIs } from './_watch.js';
import { hostOf, keyAnswer, newKey, question } from './_webkey.js';
import { rules } from './_block.js';
import { forgetNow, nowOutside } from './_now.js';
import { addressOf, placeActions, placeOf } from './_where.js';

const HOUR = 3600e3;
const MOST = 50; // accounts
const WAITING = 20; // requests that nobody answered yet
const NOTICE = Date.UTC(2026, 11, 25, 10, 40); // when the words about privacy changed last; an older yes is asked again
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
const view = ({ id, name, state, at, keys = [], face = false, until = 0, agreed = 0, place = false, about = '', cover = '', google = null, nopass = false }) => ({ id, name, state, at, face, until, agreed, place, about, cover, email: google?.email || '', nopass, keys: keys.map((k) => ({ id: k.id, name: k.name, at: k.at })) });
const shown = async (data) => { const visits = await visitsOf(); return answer({ people: data.people.map((p) => ({ ...view(p), devices: visits[p.id] || [], temp: p.temp || '', asks: asksOf(p), no: p.no || [] })) }); };

// Every device of an account has a mark of its own, so that the owner can let in or block one of them.
const GADGET = '__Host-gadget';
const asksOf = (p) => (p.asks || []).filter((a) => Date.now() - a.at < 24 * HOUR);
const gadgetMark = (data, dev) => signOf(data, `gadget-1.${dev}`);
function gadgetOf(request, data) {
  const [dev = '', sign = ''] = cookieOf(request, GADGET).split('.');
  if (/^[\w-]{16}$/.test(dev) && same(sign, gadgetMark(data, dev))) return { dev, cookies: [] };
  const fresh = randomBytes(12).toString('base64url');
  return { dev: fresh, cookies: [`${GADGET}=${fresh}.${gadgetMark(data, fresh)}; Path=/; Max-Age=${400 * 24 * 3600}; HttpOnly; Secure; SameSite=Strict`] };
}

function tooMany(request) {
  const now = Date.now();
  for (const [ip, { until }] of ASKED) if (until < now) ASKED.delete(ip);
  const from = addressOf(request) || 'unknown';
  const { count = 0, until = now + HOUR } = ASKED.get(from) || {};
  ASKED.set(from, { count: count + 1, until });
  return count >= 3;
}

// The rules for every account, whoever makes it.
function goodName(name) {
  const called = String(name ?? '').trim().replace(/\s+/g, ' ');
  if (!/^[\p{L}\p{M}\p{N} .'-]{1,40}$/u.test(called)) throw new Problem('Isulat ang pangalan. Letra at numero lang.');
  return called;
}
function checked({ id, name, password }) {
  const own = plain(id);
  const called = goodName(name);
  if (!/^[a-z0-9][a-z0-9_-]{3,23}$/.test(own) || own.startsWith('may-ari')) throw new Problem('Ang User ID ay 4 hanggang 24 na letra o numero, walang space.');
  goodPassword(password, own);
  return { own, called };
}
function goodPassword(password, own) {
  if (typeof password !== 'string' || password.length < 10 || password.length > 200) throw new Problem('Dapat 10 character o higit pa ang password.');
  if (new Set(password).size < 5 || password.toLowerCase().includes(own)) throw new Problem('Madaling hulaan ang password. Huwag isama ang User ID at huwag ulit-ulitin ang letra.');
}
const secretOf = async (password) => { const salt = randomBytes(16).toString('base64'); return { salt, hash: await mangle(password, salt) }; };
const enter = (person) => changePeople((now) => {
  const people = now.people.filter((p) => p.state !== 'wait' || p.at > Date.now() - LAPSE);
  if (person.google && people.some((p) => p.google?.sub === person.google.sub)) throw new Problem('May account na ang Google na ito. Mag-sign in na lang.');
  if (people.some((p) => p.id === person.id)) throw new Problem('May gumagamit na ng User ID na iyan. Pumili ng iba.');
  if (people.length >= MOST || (person.state === 'wait' && people.filter((p) => p.state === 'wait').length >= WAITING)) throw new Problem('Puno na ang listahan ng mga account. Sabihan ang may-ari ng site.');
  const data = { ...now, secret: now.secret || randomBytes(32).toString('base64url'), people: [...people, person] };
  return { data, result: data };
});
// Works without signing in.
async function accountNew({ id, name, password, agree, device, gps }, request) {
  const wait = held(request);
  if (wait) return wait;
  const { own, called } = checked({ id, name, password });
  if (agree !== true) throw new Problem('Basahin at i-check muna ang tungkol sa privacy.');
  if (tooMany(request)) throw new Problem('Marami nang account ang ginawa rito. Subukan ulit pagkalipas ng isang oras.');
  const made = await enter({ id: own, name: called, ...await secretOf(password), state: 'wait', version: 1, at: Date.now(), agreed: Date.now() });
  const { dev, cookies } = gadgetOf(request, made);
  await alter(own, (p) => ({ ...p, ok: [dev] })); // whoever allows the account allows the device that asked for it
  await visited(request, own, device, { gps: readGps(gps), always: true, dev });
  later(event('account-new', `May humihingi ng account: ${called} (${own}), ${whoIs(request)}. Payagan o tanggihan sa Control.`, 'warn'));
  return answer({ waiting: true }, cookies);
}

const REFUSED = { wait: 'Hinihintay pa ang pagpayag ng may-ari ng site. Subukan ulit mamaya.', stop: 'Naka-block ang account na ito. Makipag-usap sa may-ari ng site.' };
async function letIn(data, person, remember, device, request, how) {
  if (person.state !== 'in') throw new Problem(REFUSED[person.state] || REFUSED.wait);
  if (person.until && person.until < Date.now()) throw new Problem('Tapos na ang panahon ng account na ito. Sabihan ang may-ari ng site.');
  const { approve, closed } = await rules();
  if (closed) throw new Problem('Sarado muna ang site. Bumalik ka mamaya.');
  const { dev, cookies } = gadgetOf(request, data);
  if (person.no?.some((d) => d.dev === dev)) throw new Problem('Naka-block ang device na ito. Makipag-usap sa may-ari ng site.');
  if (!person.ok?.includes(dev)) {
    if (approve) {
      if (!asksOf(person).some((a) => a.dev === dev)) {
        const place = placeOf(request); const what = clean(device) || place.who;
        await alter(person.id, (p) => ({ ...p, asks: [{ dev, what, who: place.who, city: place.city, country: place.country, ip: place.ip, at: Date.now() }, ...asksOf(p)].slice(0, 5) }));
        later(event('device-ask', `Gustong pumasok ni ${person.name} (${person.id}) sa bagong device: ${what}${place.city ? `, ${place.city}` : ''}. Payagan o i-block sa Control.`, 'warn'));
      }
      return answer({ needs: 'approve', name: person.name }, cookies);
    }
    await alter(person.id, (p) => ({ ...p, ok: [dev, ...(p.ok || [])].slice(0, 12) }));
  }
  later(event('account-in', `Nag-sign in si ${person.name} (${person.id})${how}: ${whoIs(request)}`));
  later(visited(request, person.id, device, { always: true, dev }));
  const { exp, cookie } = personCookie(data, person, remember === true);
  return answer({ until: exp, person: person.name }, [...cookies, cookie]);
}
// Used after the ID and password turned out not to be those of the owner. null: this is nobody.
export async function personIn({ id, password, remember, device, agree }, request) {
  const data = await readPeople(true);
  const person = data.people.find((p) => p.id === plain(id));
  const hash = await mangle(password, (person || NOBODY).salt);
  if (!person || !same(hash, person.hash)) return null;
  if (person.state === 'in' && person.face && person.keys?.length) return answer({ needs: 'face' }); // the password alone does not open it
  // An account that the owner made: before the first time, the person hears what is kept and says yes.
  if (person.state === 'in' && !(person.agreed >= NOTICE)) {
    if (agree !== true) return answer({ needs: 'agree', name: person.name });
    await alter(person.id, (p) => ({ ...p, agreed: Date.now() }));
  }
  return letIn(data, person, remember, device, request, '');
}

/* ---------- with a Google account ---------- */

// Google sends the browser back from another site, and then the marks of the device do not come along. So who it was is put, signed, into a cookie
// for ten minutes, and the page asks for the rest.
const TICKET = '__Host-gid';
export const NO_TICKET = `${TICKET}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax`;
export function googleTicket(owner, me, { link = false, remember = false } = {}) {
  const text = Buffer.from(JSON.stringify({ sub: me.id, email: me.email, name: String(me.name || '').slice(0, 80), picture: String(me.picture || '').slice(0, 500), link, remember, exp: Date.now() + 600e3 })).toString('base64url');
  return `${TICKET}=${text}.${signOf(owner, `gid-1.${text}`)}; Path=/; Max-Age=600; HttpOnly; Secure; SameSite=Lax`;
}
async function ticketOf(request) {
  const [text = '', sign = ''] = cookieOf(request, TICKET).split('.'); const owner = await readOwner();
  const me = owner?.secret && text && same(sign, signOf(owner, `gid-1.${text}`)) ? JSON.parse(Buffer.from(text, 'base64url')) : null;
  if (!me || !(me.exp > Date.now())) throw new Problem('Matagal na ang pag-sign in na iyon. Pindutin ulit ang Google.');
  return me;
}
const without = (response) => { response.headers.append('set-cookie', NO_TICKET); return response; };
const nameFrom = (name) => String(name || '').normalize('NFC').replace(/[^\p{L}\p{M}\p{N} .'-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 40);
const idFrom = (name) => `${name.toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, '').replace(/^mayari/, '').slice(0, 14) || 'user'}${1000 + (randomBytes(2).readUInt16BE() % 9000)}`;
async function personGoogle({ agree, name, device }, request) {
  const me = await ticketOf(request); const google = { sub: me.sub, email: me.email };
  if (me.link) {
    const person = await mine(request); const taken = () => new Problem('Nakakabit na ang Google na iyan sa ibang account.');
    const { person: next } = await changePeople((now) => { if (now.people.some((p) => p.google?.sub === me.sub && p.id !== person.id)) throw taken(); const found = now.people.find((p) => p.id === person.id); const made = { ...found, google }; const data = { ...now, people: now.people.map((p) => (p === found ? made : p)) }; return { data, result: { person: made } }; });
    if (!await photoOf(person.id)) await setPhoto(person.id, await googlePhoto(me.picture));
    later(event('account-google', `Ikinabit ni ${person.name} (${person.id}) ang Google account niya`)); return without(await own(next));
  }
  const data = await readPeople(true); const person = data.people.find((p) => p.google?.sub === me.sub);
  if (person) {
    if (person.state === 'in' && person.face && person.keys?.length) return without(answer({ needs: 'face' }));
    if (person.state === 'in' && !(person.agreed >= NOTICE)) { if (agree !== true) return answer({ needs: 'agree', name: person.name }); await alter(person.id, (p) => ({ ...p, agreed: Date.now() })); }
    const response = await letIn(data, person, me.remember, device, request, ' gamit ang Google'); return (await response.clone().json()).until ? without(response) : response;
  }
  if (agree !== true) return answer({ needs: 'signup', name: nameFrom(me.name), email: me.email });
  const called = goodName(name); if (tooMany(request)) throw new Problem('Marami nang account ang ginawa rito. Subukan ulit pagkalipas ng isang oras.');
  const id = idFrom(called);
  const made = await enter({ id, name: called, ...await secretOf(randomBytes(32).toString('base64url')), nopass: true, google, state: 'wait', version: 1, at: Date.now(), agreed: Date.now() });
  const { dev, cookies } = gadgetOf(request, made); await alter(id, (p) => ({ ...p, ok: [dev] })); await visited(request, id, device, { always: true, dev });
  await setPhoto(id, await googlePhoto(me.picture)).catch((error) => console.error('Photo', error.message));
  later(event('account-new', `May humihingi ng account gamit ang Google: ${called} (${id}), ${whoIs(request)}. Payagan o tanggihan sa Control.`, 'warn'));
  return without(answer({ waiting: true, id }, cookies));
}

/* ---------- what somebody with an account may do with it ---------- */

const mine = async (request) => { const person = await personOf(request); if (!person) throw new Problem('Mag-sign in muna sa account mo.'); return person; };
const alter = (id, work) => changePeople((now) => { const found = now.people.find((p) => p.id === id); if (!found) throw new Problem('Wala na ang account na iyon.'); const next = work(found); const data = { ...now, people: now.people.map((p) => (p === found ? next : p)) }; return { data, result: { data, person: next } }; });
const own = async (person) => { const [visits, photo, edits] = await Promise.all([visitsOf(), photoOf(person.id), editsOf(person.id)]); return answer({ me: { ...view(person), devices: visits[person.id] || [], photo, edits: edits.edits, total: edits.total } }); };
export const personOutside = {
  ...nowOutside,
  accountNew,
  personGoogle,
  // The name, a few words about oneself, and the picture. What is not given stays.
  async personSave({ name, about, photo, cover }, request) {
    if (cover !== undefined) goodCover(cover);
    const person = await mine(request); const called = name === undefined ? person.name : goodName(name);
    if (photo !== undefined) await setPhoto(person.id, photo);
    const { person: next } = await alter(person.id, (p) => ({ ...p, name: called, ...(about !== undefined && { about: goodAbout(about) }), ...(cover !== undefined && { cover }) }));
    if (called !== person.name) later(event('account-name', `Pinalitan ni ${person.name} (${person.id}) ang pangalan niya: ${called}`));
    return own(next);
  },
  async personGoogleDrop(_, request) {
    const person = await mine(request); if (person.nopass) throw new Problem('Gumawa muna ng password. Google lang ang paraan mo para makapasok.');
    return own((await alter(person.id, (p) => ({ ...p, google: null }))).person);
  },
  personState: async (_, request) => own(await mine(request)),
  async personPlace({ on, device, gps }, request) {
    const person = await mine(request);
    if (on === true) await shareGps(request, person.id, device, gps); else await dropGps(person.id);
    return own((await alter(person.id, (p) => ({ ...p, place: on === true }))).person);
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
  // Something was finished. Only from somebody who agreed to the words that say so.
  async personEdit(given, request) {
    const person = await mine(request);
    if (person.agreed >= NOTICE) await addEdit(person.id, given);
    return answer({});
  },
  async personNewPass({ old, password }, request) {
    const person = await mine(request);
    const wait = held(request);
    if (wait) return wait;
    if (!person.nopass && !same(await mangle(old, person.salt), person.hash)) { // an account made with Google has none yet
      guessing(request, true); throw new Problem('Mali ang dating password.'); }
    goodPassword(password, person.id);
    const made = await secretOf(password);
    const { data, person: next } = await alter(person.id, (p) => ({ ...p, ...made, nopass: false, temp: '', version: p.version + 1 })); // whoever was signed in elsewhere is signed out
    const { cookie } = personCookie(data, next, true);
    return answer({}, [cookie]);
  },
  // Leaving takes everything along that was kept about the account.
  async personLeave(_, request) {
    const person = await mine(request);
    await changePeople((now) => ({ data: { ...now, people: now.people.filter((p) => p.id !== person.id) } }));
    await forgetVisits(person.id); await forgetNow(person.id); await forgetEdits(person.id); await setPhoto(person.id, '');
    later(event('account-out', `Binura ni ${person.name} (${person.id}) ang sariling account`, 'warn'));
    return answer({}, [NO_PERSON]);
  },
};

/* ---------- for the owner ---------- */

const DOES = {
  in: [(p) => ({ ...p, state: 'in', ...(p.until && p.until < Date.now() && { until: 0 }) }), 'Pinayagan ang account ni'],
  stop: [(p) => ({ ...p, state: 'stop', version: p.version + 1 }), 'Bi-nlock ang account ni'],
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
    if (how === 'out') { await forgetVisits(id); await forgetEdits(id); await setPhoto(id, ''); }
    if (['out', 'stop', 'end'].includes(how)) await forgetNow(id);
    later(event(`account-${how}`, `${how === 'out' ? 'Inalis ang account ni' : DOES[how][1]} ${person.name} (${person.id})`, 'warn'));
    return shown(data);
  },
  // One device of an account. A block signs the account out everywhere, because the cookie does not say on which device it is.
  async deviceSet({ id, dev, how }, request) {
    const no = await notOwner(request);
    if (no) return no;
    const HOW = {
      allow: [(p, d) => ({ ...p, ok: [d.dev, ...(p.ok || []).filter((x) => x !== d.dev)].slice(0, 12), no: (p.no || []).filter((x) => x.dev !== d.dev) }), 'Pinayagan ang bagong device ni'],
      deny: [(p) => p, 'Tinanggihan ang bagong device ni'],
      block: [(p, d) => ({ ...p, ok: (p.ok || []).filter((x) => x !== d.dev), no: [d, ...(p.no || []).filter((x) => x.dev !== d.dev)].slice(0, 20), version: p.version + 1 }), 'Bi-nlock ang isang device ni'],
      unblock: [(p, d) => ({ ...p, no: (p.no || []).filter((x) => x.dev !== d.dev) }), 'In-unblock ang isang device ni'],
    };
    if (!Object.hasOwn(HOW, how) || !/^[\w-]{16}$/.test(dev || '')) throw new Problem('Hindi tama ang hiling.');
    const seen = (await visitsOf())[id]?.find((d) => d.dev === dev);
    const { data, person } = await alter(id, (p) => { const from = [...(p.asks || []), ...(p.no || [])].find((d) => d.dev === dev) || seen; if (!from) throw new Problem('Wala na ang device na iyon sa listahan.'); return { ...HOW[how][0](p, { dev, what: from.what || from.model || from.who || 'Device', city: from.city || '', country: from.country || '', at: Date.now() }), asks: asksOf(p).filter((a) => a.dev !== dev) }; });
    if (how === 'block') await forgetNow(id);
    later(event(`device-${how}`, `${HOW[how][1]} ${person.name} (${person.id})`, 'info'));
    return shown(data);
  },
  // An account made by the owner is open at once. days: 0 for always.
  async personAdd({ name, id, password, days = 0 }, request) {
    const no = await notOwner(request);
    if (no) return no;
    const { own: user, called } = checked({ id, name, password });
    const long = [0, 1, 7, 30, 90].includes(Number(days)) ? Number(days) : 0;
    const data = await enter({ id: user, name: called, ...await secretOf(password), state: 'in', version: 1, at: Date.now(), agreed: 0, temp: password, until: long ? Date.now() + long * 24 * HOUR : 0 });
    later(event('account-add', `Gumawa ka ng account para kay ${called} (${user})`));
    return shown(data);
  },
  async personEdits({ id }, request) { return await notOwner(request) || answer(await editsOf(plain(id).replace(/[^a-z0-9_-]/g, ''))); },
  async personPass({ id, password }, request) {
    const no = await notOwner(request);
    if (no) return no;
    goodPassword(password, plain(id));
    const made = await secretOf(password);
    const { data, person } = await alter(id, (p) => ({ ...p, ...made, nopass: false, temp: password, version: p.version + 1 }));
    later(event('account-pass', `Pinalitan ang password ni ${person.name} (${person.id})`, 'warn'));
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
