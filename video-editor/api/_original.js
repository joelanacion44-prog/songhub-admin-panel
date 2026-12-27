// Remembers what the videos of Claude were about, so that the next one is not the same video again. Only numbers made from the words are kept, and the titles.
import { markOf, sameAsBefore } from '../original.js';
import { change, load } from './_store.js';

const FILE = 'settings/made.json';
const MOST = 80;
export const tooClose = async (given) => sameAsBefore(given, (await load(FILE)).data?.list || []);
export const remember = (given) => change(FILE, (data) => ({ data: { list: [...(data?.list || []), markOf(given)].slice(-MOST) }, result: true }));
