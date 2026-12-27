// The videos that Claude ordered for the Nodes and the office of the bots. A page of the owner takes each of them once, so that nothing is made and posted twice.
import { change, load } from './_store.js';

const FILE = 'settings/orders.json';
const WEEK = 7 * 24 * 3600e3; // as long as the plan itself is kept
const MOST = 10;
const fresh = (data) => (data?.list || []).filter((o) => Date.now() - o.at < WEEK);
const waits = (o) => !o.taken;
export const orders = async () => fresh((await load(FILE)).data).filter(waits).map(({ id, title }) => ({ id, title }));
// '' when it was added, otherwise why not.
export const addOrder = (id, title) => change(FILE, (data) => {
  const list = fresh(data); const open = list.filter(waits);
  if (open.some((o) => o.title === title)) return { result: 'same' };
  if (open.length >= MOST) return { result: 'full' };
  return { data: { list: [...list, { id, title, at: Date.now() }].slice(-40) }, result: '' };
});
// Whether this page is the first to take it. An order that is not known is not started by itself.
export const takeOrder = (id) => change(FILE, (data) => {
  const list = fresh(data); const mine = list.find((o) => o.id === id);
  return mine && waits(mine) ? { data: { list: list.map((o) => (o === mine ? { ...o, taken: Date.now() } : o)) }, result: true } : { result: false };
});
