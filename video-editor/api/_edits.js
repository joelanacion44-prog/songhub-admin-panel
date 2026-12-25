// What people with an account finished: a name, the length and a small picture. The video itself stays on their device. The person is told so before the first time.
import { change, load, Problem } from './_store.js';
import { clean } from './_visits.js';

const file = (id) => `settings/edits/${id}.json`;
const KEEP = 90 * 24 * 3600e3; const MOST = 12; // of one account
const A_DAY = 15;
const shape = (data) => ({ list: [], total: 0, day: '', n: 0, ...data });
const today = () => new Date().toISOString().slice(0, 10);
const fresh = (s) => s.list.filter((e) => Date.now() - e.at < KEEP);
export async function addEdit(id, { name, where, seconds, picture }) {
  const made = { at: Date.now(), name: clean(name, 60) || 'Walang pangalan', where: clean(where, 20), seconds: Number.isFinite(seconds) && seconds > 0 ? Math.min(36000, Math.round(seconds)) : 0 };
  if (picture) { if (typeof picture !== 'string' || picture.length > 60e3 || !/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(picture)) throw new Problem('Hindi tama ang larawan.'); made.picture = picture; }
  return change(file(id), (data) => { const s = shape(data); const n = s.day === today() ? s.n : 0; if (n >= A_DAY) return { result: false }; return { data: { list: [made, ...fresh(s)].slice(0, MOST), total: s.total + 1, day: today(), n: n + 1 }, result: true }; });
}
export async function editsOf(id) { const s = shape((await load(file(id))).data); return { edits: fresh(s), total: s.total }; }
export const forgetEdits = (id) => change(file(id), (data) => (data ? { data: shape({}) } : {}));
