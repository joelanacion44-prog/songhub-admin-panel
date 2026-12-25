// Who is on the site at this moment, and a screen that somebody chose to show. Only in the Runtime Cache: every entry is gone after seconds or minutes, nothing
// of it is saved. A screen is never seen unasked: the person says yes in the page and again in the browser, sees a bar as long as it lasts, and can stop it.
import { getCache } from '@vercel/functions';
import { isOwner, ownerWays, personOf, readOwner, readPeople } from './_session.js';
import { Problem } from './_store.js';
import { clean, readGps, visited } from './_visits.js';
import { event, later } from './_watch.js';
import { placeOf } from './_where.js';

const HERE = 80; // seconds that somebody counts as online after the last sign of life
const ASK = 90;
const SHOW = 10 * 60; // the longest that a screen is shown at once
const DOES = { tap: ['x', 'y'], scroll: ['x', 'y', 'dy'], type: ['text'], key: ['text'] }; // what the owner may do on a page whose user has said yes to that too
const KEYS = ['Enter', 'Backspace', 'Tab', 'Escape'];
const BIG = 400e3; // letters of one picture
const store = () => getCache({ namespace: 'eksena-now' });
const answer = (body) => Response.json(body, { headers: { 'cache-control': 'no-store' } });
const mine = async (request) => { const person = await personOf(request); if (!person) throw new Problem('Mag-sign in muna sa account mo.'); return person; };
const get = (key) => store().get(key).catch(() => null);
const set = (key, value, ttl) => store().set(key, value, { ttl });
const drop = (key) => store().delete(key).catch(() => {});

export const nowOutside = {
  // A sign of life from an open page. gps only counts when the person has switched the exact place on.
  async personHere({ device, page, screen, gps }, request) {
    const person = await personOf(request);
    if (!person) return answer({ gone: true });
    const place = placeOf(request); const model = clean(device); const key = `here:${person.id}`; const at = Date.now();
    const list = ((await get(key)) || []).filter((d) => at - d.at < HERE * 1000 && !(d.model === model && d.who === place.who));
    const spot = person.place ? readGps(gps) : null;
    await set(key, [{ ...place, model, page: clean(page, 20), screen: clean(screen, 14), at, ...(spot && { gps: spot }) }, ...list].slice(0, 5), HERE);
    later(visited(request, person.id, device, { gps: spot }));
    const [ask, show] = await Promise.all([get(`ask:${person.id}`), get(`show:${person.id}`)]);
    return answer({ ask: Boolean(ask && !show), place: Boolean(person.place) });
  },
  // yes: the person agreed and the browser gave the screen; no: refused, or the device cannot do it; stop: ended.
  // hold: the person also lets the owner press, scroll and write on this one page.
  async personShow({ how, hold }, request) {
    const { id, name } = await mine(request);
    await drop(`ask:${id}`);
    if (how === 'yes') { await drop(`do:${id}`); await set(`show:${id}`, { until: Date.now() + SHOW * 1000, hold: hold === true }, SHOW); later(event('screen', `Ipinapakita ni ${name} (${id}) ang screen niya${hold === true ? ' at pinayagang kontrolin ang page' : ''}, may pahintulot`)); return answer({ until: Date.now() + SHOW * 1000 }); }
    await drop(`show:${id}`); await drop(`screen:${id}`);
    await set(`said:${id}`, { how: ['cannot', 'stop'].includes(how) ? how : 'no' }, 60);
    return answer({});
  },
  async personScreen({ frame }, request) {
    const { id } = await mine(request);
    const show = await get(`show:${id}`);
    if (!show) return answer({ stop: true });
    if (typeof frame !== 'string' || frame.length > BIG || !/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(frame)) throw new Problem('Hindi tama ang larawan ng screen.');
    await set(`screen:${id}`, { frame, at: Date.now() }, 20);
    return answer(show.hold ? { todo: await todoOf(id) } : {});
  },
  // Between two pictures: is there something that the owner did?
  async personTodo(_, request) {
    const { id } = await mine(request);
    const show = await get(`show:${id}`);
    return answer(show ? { todo: show.hold ? await todoOf(id) : [] } : { stop: true });
  },
  /* ---------- for the owner: asked every few seconds, so without reading the storage each time ---------- */
  async nowList(_, request) {
    await sure(request);
    const people = (await readPeople()).people.filter((p) => p.state === 'in').slice(0, 50);
    const list = await Promise.all(people.map(async (p) => { const [here, show, ask, said] = await Promise.all(['here', 'show', 'ask', 'said'].map((k) => get(`${k}:${p.id}`))); return { id: p.id, name: p.name, devices: (here || []).filter((d) => Date.now() - d.at < HERE * 1000), show: Boolean(show), ask: Boolean(ask), said: said?.how || '' }; }));
    return answer({ now: list.filter((p) => p.devices.length || p.show) });
  },
  async screenAsk({ id }, request) {
    await sure(request);
    if (!((await get(`here:${id}`)) || []).length) throw new Problem('Hindi naka-online ang user na ito ngayon.');
    await drop(`said:${id}`); await set(`ask:${id}`, { at: Date.now() }, ASK);
    return answer({});
  },
  async screenSee({ id }, request) {
    await sure(request);
    const [screen, show, ask, said] = await Promise.all(['screen', 'show', 'ask', 'said'].map((k) => get(`${k}:${id}`)));
    return answer({ show: Boolean(show), hold: Boolean(show?.hold), ask: Boolean(ask), said: said?.how || '', ...(show && screen) });
  },
  async screenDo({ id, todo }, request) {
    await sure(request);
    if (!(await get(`show:${id}`))?.hold) throw new Problem('Hindi pinayagan ng user na kontrolin ang page niya.');
    const fields = Object.hasOwn(DOES, todo?.kind) && DOES[todo.kind];
    if (!fields || fields.some((f) => (f === 'text' ? typeof todo.text !== 'string' || !todo.text || todo.text.length > 300 : !Number.isFinite(todo[f]) || Math.abs(todo[f]) > (f === 'dy' ? 3 : 1))) || (todo.kind === 'key' && !KEYS.includes(todo.text))) throw new Problem('Hindi tama ang utos.');
    const list = (await get(`do:${id}`)) || [];
    await set(`do:${id}`, [...list, { kind: todo.kind, n: Date.now(), ...Object.fromEntries(fields.map((f) => [f, todo[f]])) }].slice(-12), 20);
    return answer({});
  },
  async screenStop({ id }, request) { await sure(request); await Promise.all(['ask', 'show', 'screen', 'do'].map((k) => drop(`${k}:${id}`))); return answer({}); },
};
async function todoOf(id) { const list = await get(`do:${id}`); if (list) await drop(`do:${id}`); return list || []; }
async function sure(request) { const o = await readOwner(); if (!isOwner(request, o)) throw new Problem(Object.values(ownerWays(o)).some(Boolean) ? 'Ang may-ari lang ang makakakita nito.' : 'Gumawa muna ng User ID ng may-ari sa Profile, para ikaw lang ang makakita nito.'); }
export const forgetNow = (id) => Promise.all(['here', 'ask', 'show', 'screen', 'said', 'do'].map((k) => drop(`${k}:${id}`)));
