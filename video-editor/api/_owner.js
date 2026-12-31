// The profile of the owner and the ways to sign in: a user ID with a password, Google, Facebook, and the fingerprint or face of a device (a passkey).
// Only the e-mail address that the owner saved is let in. It is stored encrypted and is nowhere in this code.
import { stateFor } from './_block.js';
import { createHash, randomBytes, randomInt, scrypt } from 'node:crypto';
import { promisify } from 'node:util';
import { guardActions, guardCookie, guardIsOn } from './_guard.js';
import { originOf } from './_oauth.js';
import { googleTicket, personIn, personOutside } from './_people.js';
import { goodAbout, goodCover, photoOf, setPhoto } from './_photos.js';
import { NO_DEVICE } from './_device.js';
import { changeOwner, cookieOf, isOwner, NO_OWNER, NO_PERSON, ownerCookie, ownerWays, personOf, readOwner, same } from './_session.js';
import { guessing, held } from './_shared.js';
import { ask, clients, form } from './_social.js';
import { Problem } from './_store.js';
import { event, later, whoIs } from './_watch.js';
import { hostOf, keyAnswer, newKey, question, seal, unseal } from './_webkey.js';

const FLOW = '__Host-flow'; // ties a sign-in at Google or Facebook to the browser that started it
const MINUTE = 60e3;
const KEYS = 10;
const FACES = /^[a-z]{2,12}$/;
const META = 'https://graph.facebook.com/v25.0';
const MINE = '@owner'; // the name of the picture of the owner
const NAMES = { google: 'Google', facebook: 'Facebook' };
const answer = (body, cookies = []) => {
  const response = Response.json(body, { headers: { 'cache-control': 'no-store' } });
  for (const cookie of cookies) if (cookie) response.headers.append('set-cookie', cookie);
  return response;
};
let told = 0; // strangers cannot use up the storage by failing again and again
function warn(request, text) {
  if (Date.now() - told < 10 * MINUTE) return;
  told = Date.now();
  later(event('owner', `${text}: ${whoIs(request)}`, 'alarm'));
}

/* ---------- what the page may know ---------- */

const EMPTY = { email: '', name: '', face: 'admin', about: '', cover: '', secret: '', version: 1, only: false, google: {}, facebook: {}, keys: [], used: [], login: null };
const shape = (data) => ({ ...EMPTY, ...data });
const waysOf = ownerWays;
async function shown(request) {
  const o = shape(await readOwner(true));
  const { google, facebook } = await clients();
  return {
    set: Boolean(o.email), only: o.only, inside: isOwner(request, o), ways: waysOf(o), photo: await photoOf(MINE), login: o.login && { id: o.login.id, at: o.login.at }, email: o.email, name: o.name, face: o.face, about: o.about, cover: o.cover, guard: await guardIsOn(),
    ready: { google: Boolean(o.google.id || google), facebook: Boolean(facebook) }, googleOwn: Boolean(o.google.id), facebookName: o.facebook.name || '',
    keys: o.keys.map(({ id, name, at }) => ({ id, name, at })), back: { google: `${originOf(request)}/oauth/youtube`, facebook: `${originOf(request)}/oauth/facebook` },
  };
}
const mustBeSet = async () => {
  const data = await readOwner(true);
  if (!data?.email) throw new Problem('Ilagay muna ang email mo at i-save ang profile.');
  return shape(data);
};

/* ---------- user ID and password ---------- */

// Both are made here and shown once. Only a hash is kept, so nobody can read the password back, not even from the storage.
const LETTERS = 'abcdefghjkmnpqrstuvwxyz23456789'; // without the ones that look alike
const chance = (n) => Array.from({ length: n }, () => LETTERS[randomInt(LETTERS.length)]).join('');
const slow = promisify(scrypt);
const bare = (text) => String(text ?? '').slice(0, 200).toLowerCase().replace(/[\s-]/g, '');
const mangle = async (password, salt) => (await slow(bare(password), Buffer.from(salt, 'base64'), 32)).toString('base64');
const NOBODY = { id: '', salt: 'AAAAAAAAAAAAAAAAAAAAAA==', hash: '' }; // the same work for an unknown ID, so the time tells nothing

/* ---------- Google and Facebook ---------- */

// Whether the button of Google can be shown: asked by everybody who opens the page, so it is kept for a minute.
let canGoogle = null;
const googleReady = async (o) => { if (!o.secret) return false; if (o.google.id) return true; if (!canGoogle || Date.now() - canGoogle.at > MINUTE) canGoogle = { at: Date.now(), yes: Boolean((await clients().catch(() => ({}))).google) }; return canGoogle.yes; };
const googleClient = async (o) => (o.google.id ? o.google : (await clients()).google);
async function start(request, o, way, link, remember) {
  if (!Object.hasOwn(NAMES, way)) throw new Problem('Hindi kilala ang paraan ng pag-sign in.');
  const state = seal(o, 'flow', `${way}-${Number(link)}-${remember ? 1 : 0}`);
  const nonce = state.split('.')[3];
  let url;
  if (way === 'google') {
    const client = await googleClient(o);
    if (!client) throw new Problem('Ilagay muna ang Client ID at Client secret ng Google.');
    url = new URL('https://accounts.google.com/o/oauth2/v2/auth');
    url.search = new URLSearchParams({ client_id: client.id, redirect_uri: `${originOf(request)}/oauth/youtube`, response_type: 'code', scope: 'openid email profile', state, nonce, prompt: 'select_account' });
  } else {
    const { facebook } = await clients();
    if (!facebook) throw new Problem('I-connect muna ang Facebook sa Settings, para may App ID.');
    url = new URL('https://www.facebook.com/v25.0/dialog/oauth');
    url.search = new URLSearchParams({ client_id: facebook.id, redirect_uri: `${originOf(request)}/oauth/facebook`, response_type: 'code', scope: 'public_profile,email', state });
  }
  return answer({ url: url.href }, [`${FLOW}=${nonce}; Path=/; Max-Age=600; HttpOnly; Secure; SameSite=Lax`]);
}
const who = {
  // The token comes straight from Google over a secure line, so its content can be read without checking the signature again.
  async google(request, o, code, nonce) {
    const client = await googleClient(o);
    const { body } = await ask('https://oauth2.googleapis.com/token', form({ code, client_id: client.id, client_secret: client.key, redirect_uri: `${originOf(request)}/oauth/youtube`, grant_type: 'authorization_code' }), 'Google');
    const me = JSON.parse(Buffer.from(String(body.id_token).split('.')[1], 'base64url'));
    if (!['https://accounts.google.com', 'accounts.google.com'].includes(me.iss) || me.aud !== client.id || me.nonce !== nonce || !(me.exp * 1000 > Date.now()) || !me.sub) throw new Error('id token');
    return { id: me.sub, email: me.email_verified === true ? me.email : '', name: me.name, picture: me.picture };
  },
  async facebook(request, o, code) {
    const { facebook } = await clients();
    const token = (await ask(`${META}/oauth/access_token`, form({ client_id: facebook.id, client_secret: facebook.key, redirect_uri: `${originOf(request)}/oauth/facebook`, code }), 'Facebook')).body.access_token;
    const { body } = await ask(`${META}/me?${new URLSearchParams({ fields: 'id,name,email', access_token: token })}`, {}, 'Facebook');
    return { id: body.id, email: body.email || '', name: body.name };
  },
};
const plain = (email) => String(email || '').trim().toLowerCase();
const goBack = (note, cookies = []) => {
  const response = new Response(null, { status: 303, headers: { location: `/profile.html#${note}`, 'cache-control': 'no-store', 'referrer-policy': 'no-referrer' } });
  for (const cookie of [...cookies, `${FLOW}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax`]) response.headers.append('set-cookie', cookie);
  return response;
};
// Google and Facebook send people back to the same addresses as for posting. Returns null when it was not a sign-in of the owner.
export async function ownerBack(request) {
  const given = new URL(request.url).searchParams;
  if (!given.get('state')?.startsWith('flow.')) return null;
  try {
    const o = shape(await readOwner(true));
    const flow = unseal(o, 'flow', given.get('state'));
    if (!flow || !same(cookieOf(request, FLOW), flow.nonce)) return goBack('luma');
    if (!given.get('code')) return goBack('hindi');
    const [way, link, remember] = flow.extra.split('-');
    const me = await who[way](request, o, given.get('code'), flow.nonce);
    const known = way === 'google' ? o.google.sub : o.facebook.user;
    // One button for everybody: only the very account that the owner tied is the owner, any other is somebody who has or wants an account.
    if (way === 'google' && (link === '2' || (link === '0' && plain(me.email) !== o.email))) { if (!me.email) return goBack('hindi'); return goBack('google', [googleTicket(o, me, { link: link === '2', remember: remember === '1' })]); }
    // The first time the address must be the saved one; after that it must be the very same account too.
    const right = way === 'google' ? plain(me.email) === o.email && (known ? known === me.id : link === '1') : link === '1' ? plain(me.email) === o.email : Boolean(known) && known === me.id;
    if (!right) {
      warn(request, `May sumubok pumasok gamit ang ibang ${NAMES[way]} account`);
      return goBack(link === '1' ? 'ibang-email' : 'hindi-may-ari');
    }
    if (known !== me.id) {
      await changeOwner((saved) => { const now = shape(saved); return { data: { ...now, [way]: way === 'google' ? { ...now.google, sub: me.id } : { user: me.id, name: String(me.name || '').slice(0, 60) } } }; });
      later(event('owner-way', `Idinagdag ang ${NAMES[way]} sa pag-sign in ng may-ari`, 'warn'));
    }
    later(event('owner-in', `Nag-sign in ang may-ari gamit ang ${NAMES[way]}: ${whoIs(request)}`));
    return goBack('pasok', [ownerCookie(o, remember === '1').cookie]);
  } catch (error) { console.error('Owner sign-in', error.message); return goBack('hindi'); }
}

/* ---------- actions ---------- */

// These work without the password: they are how the owner gets in.
export const outside = {
  async ownerState(_, request) {
    const o = shape(await readOwner());
    const inside = isOwner(request, o);
    const person = inside ? null : await personOf(request).catch(() => null);
    const shut = inside ? '' : await stateFor(request);
    return answer({ set: Boolean(o.secret), ...(shut && { blocked: shut }), only: o.only, ways: waysOf(o), inside, google: !inside && !person && await googleReady(o), ...(inside && { name: o.name, face: o.face }), ...(person && { person: person.name }) });
  },
  // Name and picture for the corner of every page.
  async meCard(_, request) {
    const o = shape(await readOwner()); if (isOwner(request, o)) return answer({ who: 'owner', name: o.name || 'May-ari', photo: await photoOf(MINE), face: o.face });
    const person = await personOf(request).catch(() => null); return answer(person ? { who: 'person', name: person.name, photo: await photoOf(person.id) } : {});
  },
  async ownerGo({ way, remember, link }, request) {
    const o = shape(await readOwner());
    if (way === 'google' ? !await googleReady(o) : !Object.hasOwn(NAMES, way) || !waysOf(o)[way]) throw new Problem('Hindi pa naka-set up ang paraang ito.');
    return start(request, o, way, way === 'google' && link === true ? 2 : 0, remember === true);
  },
  async ownerKey(_, request) {
    const o = shape(await readOwner());
    if (!o.keys.length) throw new Problem('Wala pang fingerprint o mukha na naka-save.');
    return answer({ challenge: question(o, 'in'), site: hostOf(request), keys: o.keys.map((k) => k.id) });
  },
  async ownerIn(given, request) {
    const o = shape(await readOwner(true));
    const key = o.keys.find((k) => k.id === given.id);
    const seen = keyAnswer(request, o, 'in', given, key);
    // Each question is answered once.
    const fresh = seen && await changeOwner((saved) => {
      const now = shape(saved);
      if (now.used.some((u) => u.nonce === seen.nonce)) return { result: false };
      return { data: { ...now, used: [...now.used.filter((u) => u.exp > Date.now()), { nonce: seen.nonce, exp: seen.exp }] }, result: true };
    });
    if (!fresh) { warn(request, 'May sumubok pumasok gamit ang maling fingerprint o passkey'); throw new Problem('Hindi nakilala. Subukan ulit.'); }
    later(event('owner-in', `Nag-sign in ang may-ari gamit ang ${key.name}: ${whoIs(request)}`));
    const { exp, cookie } = ownerCookie(o, given.remember === true);
    return answer({ until: exp }, [cookie, await guardCookie(given.remember === true)]); // the device and the finger are two steps already
  },
  // With the authenticator on, the right ID and password are answered with a question for the code.
  async ownerLogin({ id, password, code, remember, device, agree }, request) {
    const wait = held(request);
    if (wait) return wait;
    const o = shape(await readOwner(true));
    const login = o.login || NOBODY;
    const hash = await mangle(password, login.salt);
    if (!o.login || !same(bare(id), bare(login.id)) || !same(hash, login.hash)) {
      const person = await personIn({ id, password, remember, device, agree }, request);
      if (person) return person;
      guessing(request, true);
      throw new Problem('Mali ang User ID o password.');
    }
    const cookies = [];
    if (await guardIsOn()) {
      if (!String(code ?? '').trim()) return answer({ needs: 'code' });
      cookies.push(...(await guardActions.guardIn({ code, remember })).headers.getSetCookie());
    }
    later(event('owner-in', `Nag-sign in ang may-ari gamit ang User ID: ${whoIs(request)}`));
    const { exp, cookie } = ownerCookie(o, remember === true);
    return answer({ until: exp }, [...cookies, cookie]);
  },
  ownerOut: () => answer({}, [NO_OWNER, NO_PERSON, NO_DEVICE]),
  ...personOutside,
};

export const ownerActions = {
  ownerInfo: async (_, request) => answer(await shown(request)),
  async ownerSave({ email, name = '', face = 'admin', about, googleId = '', googleKey = '' }, request) {
    if (!/^[^\s@<>"]{1,64}@[^\s@<>"]{1,190}\.[a-z]{2,24}$/i.test(String(email).trim())) throw new Problem('Hindi tama ang email.');
    if (!FACES.test(face)) throw new Problem('Pumili ng larawan sa listahan.');
    if ((googleId || googleKey) && (!/^[\w.-]{10,200}\.apps\.googleusercontent\.com$/.test(googleId) || !/^[\w-]{10,200}$/.test(googleKey))) throw new Problem('Hindi tama ang Client ID o Client secret. Kopyahin ulit mula sa Google.');
    const turned = await changeOwner((saved) => {
      const now = shape(saved);
      const other = plain(email) !== now.email;
      if (other && now.only) throw new Problem('Patayin muna ang “May-ari lang” bago palitan ang email.');
      const google = { ...now.google, ...(googleId && { id: googleId, key: googleKey }) };
      if (other) delete google.sub; // the other account has to show itself first
      const data = { ...now, email: plain(email), name: String(name).trim().slice(0, 40), face, ...(about !== undefined && { about: goodAbout(about) }), secret: now.secret || randomBytes(32).toString('base64url'), google, facebook: other ? {} : now.facebook };
      return { data, result: other };
    });
    if (turned) later(event('owner-email', 'Inilagay o pinalitan ang email ng may-ari', 'warn'));
    return answer(await shown(request));
  },
  // The picture, the robot and the cover of the profile.
  async ownerLook({ photo, face, cover }, request) {
    if (face !== undefined && !FACES.test(face)) throw new Problem('Pumili ng larawan sa listahan.'); if (cover !== undefined) goodCover(cover);
    if (photo !== undefined) await setPhoto(MINE, photo);
    if (face !== undefined || cover !== undefined) await changeOwner((saved) => ({ data: { ...shape(saved), ...(face !== undefined && { face }), ...(cover !== undefined && { cover }) } }));
    return answer(await shown(request));
  },
  // A new pair takes the place of the old one, and whoever was signed in elsewhere is signed out.
  async ownerLoginNew(_, request) {
    const password = Array.from({ length: 4 }, () => chance(5)).join('-');
    const salt = randomBytes(16).toString('base64');
    const login = { id: `may-ari-${randomInt(1000, 10000)}`, salt, hash: await mangle(password, salt), at: Date.now() };
    const data = await changeOwner((saved) => {
      const now = shape(saved);
      const next = { ...now, secret: now.secret || randomBytes(32).toString('base64url'), version: now.version + (now.login ? 1 : 0), login };
      return { data: next, result: next };
    });
    later(event('owner-way', 'Gumawa ng bagong User ID at password ng may-ari', 'warn'));
    const { exp, cookie } = ownerCookie(data, true);
    return answer({ info: { ...await shown(request), inside: true }, id: login.id, password, until: exp }, [cookie]);
  },
  ownerLink: async ({ way }, request) => start(request, await mustBeSet(), way, true, true),
  async ownerKeyNew(_, request) {
    const o = await mustBeSet();
    if (o.keys.length >= KEYS) throw new Problem(`Hanggang ${KEYS} device lang. Magtanggal muna ng isa.`);
    return answer({ challenge: question(o, 'new'), site: hostOf(request), user: Buffer.from(createHash('sha256').update(o.secret).digest()).toString('base64url'), email: o.email, keys: o.keys.map((k) => k.id) });
  },
  async ownerKeyAdd(given, request) {
    const o = await mustBeSet();
    const got = newKey(request, o, 'new', given);
    const made = got && { ...got, name: whoIs(request).split(',')[0], at: Date.now() };
    if (!made) throw new Problem('Hindi natanggap ang fingerprint o mukha. Subukan ulit.');
    const data = await changeOwner((saved) => { const now = shape(saved); const next = { ...now, keys: [...now.keys.filter((k) => k.id !== made.id), made].slice(0, KEYS) }; return { data: next, result: next }; });
    later(event('owner-way', `Idinagdag ang fingerprint o mukha sa pag-sign in: ${made.name}`, 'warn'));
    const { exp, cookie } = ownerCookie(data, true);
    const response = answer({ ...await shown(request), inside: true, until: exp }, [cookie]);
    return response;
  },
  async ownerDrop({ way, id }, request) {
    await changeOwner((saved) => {
      const now = shape(saved);
      const data = { ...now, ...(way === 'google' && { google: { ...now.google, sub: undefined } }), ...(way === 'facebook' && { facebook: {} }), ...(way === 'login' && { login: null }), ...(way === 'passkey' && { keys: now.keys.filter((k) => k.id !== id) }) };
      if (now.only && !Object.values(waysOf(data)).some(Boolean)) throw new Problem('Ito na lang ang paraan mo para makapasok. Magdagdag muna ng iba o patayin ang “May-ari lang”.');
      return { data };
    });
    later(event('owner-way', 'Tinanggalan ng isang paraan ang pag-sign in ng may-ari', 'warn'));
    return answer(await shown(request));
  },
  // On only for somebody who has just shown that signing in works, and who can still get in when the phone is lost.
  async ownerOnly({ on }, request) {
    const o = await mustBeSet();
    if (on === true) {
      if (!isOwner(request, o)) throw new Problem('Mag-sign in muna gamit ang isa sa mga paraan sa itaas. Saka ito buksan.');
      if (!await guardIsOn()) throw new Problem('I-on muna ang Google Authenticator sa Settings. Iyon ang gagamitin mo kung mawala ang phone.');
    }
    await changeOwner((saved) => ({ data: { ...shape(saved), only: on === true } }));
    later(event('owner-only', on === true ? 'Binuksan ang “May-ari lang”: hindi na sapat ang password' : 'Pinatay ang “May-ari lang”: puwede na ulit ang password', on === true ? 'info' : 'alarm'));
    return answer(await shown(request));
  },
  async ownerEnd() {
    await changeOwner((saved) => ({ data: saved && { ...shape(saved), version: (saved.version || 1) + 1 } }));
    later(event('owner-end', 'Pina-sign out ang may-ari sa lahat ng device', 'warn'));
    return answer({}, [NO_OWNER]);
  },
};
export const onlyOwner = async () => Boolean((await readOwner(true))?.only);
// After the right password and code: the way in when the phone, Google or Facebook cannot be used.
export async function ownerByCode(response, remember) {
  const data = await readOwner(true);
  if (!data?.secret) return response;
  const { exp, cookie } = ownerCookie(data, remember);
  const made = answer({ until: exp }, [...response.headers.getSetCookie(), cookie]);
  return made;
}
