// What the owner's own AI key may spend. The key, the limit and the count of today stay on this device.
const KEY = 'fal-key';
const LIMIT = 'fal-limit';
const SPENT = 'fal-spent';
const BROLL = 'fal-broll';
export const FAL_KEYS = 'https://fal.ai/dashboard/keys';
export const PRICE = { image: 0.003, video: 0.0125, move: 0.05 }; // dollars, from the price list of fal.ai: one picture, one 480p clip
export const RATE = 0.01 / 30; // the most that moving pictures may cost for each second of video

export const falKey = () => localStorage.getItem(KEY) || '';
export const setFalKey = (key) => { if (key) localStorage.setItem(KEY, key); else localStorage.removeItem(KEY); };
export const dollars = (n) => `$${(Math.round(n * 1e4) / 1e4).toFixed(4).replace(/0{1,2}$/, '')}`;

const today = () => new Date().toLocaleDateString('sv');
export function spent() {
  try {
    const kept = JSON.parse(localStorage.getItem(SPENT));
    if (kept?.day === today() && kept.sum >= 0) return kept;
  } catch { /* counted from zero */ }
  return { day: today(), sum: 0, image: 0, video: 0 };
}
export const limit = () => Number(localStorage.getItem(LIMIT)) || 0.2;
export const setLimit = (n) => localStorage.setItem(LIMIT, String(n));
export const may = (cost) => spent().sum + cost <= limit() + 1e-9;
export function count(kind) {
  const now = spent();
  localStorage.setItem(SPENT, JSON.stringify({ ...now, sum: now.sum + PRICE[kind], [kind]: (now[kind] || 0) + 1 }));
}
export const overLimit = () => `Aabot sa limit mo ngayong araw (${dollars(limit())}). Nagastos na: ${dollars(spent().sum)}. Mababago ang limit sa Settings.`;

export const payBroll = () => Boolean(falKey()) && localStorage.getItem(BROLL) === '1';
export const setPayBroll = (on) => localStorage.setItem(BROLL, on ? '1' : '');

// The key goes along with an order for a picture while there is room under the limit.
export function pictureHeaders() {
  if (!falKey()) return {};
  if (!may(PRICE.image)) throw new Error(overLimit()); // never on to a dearer AI instead
  return { 'x-fal-key': falKey() };
}
export const countPicture = (response) => { if (response.headers.get('x-cost') === 'image') count('image'); };

// One picture as a blob.
export async function askPicture(prompt, shape, { style = 'photo', free = false, signal, headers = {}, faces = [], password = sessionStorage.getItem('editor-password') || '' } = {}) {
  const pay = free ? {} : pictureHeaders(); // free: only the pictures that cost nothing
  let response;
  try {
    response = await fetch('/api/picture', { method: 'POST', signal, headers: { 'content-type': 'application/json', 'x-editor-password': encodeURIComponent(password), ...pay, ...headers }, body: JSON.stringify({ prompt, style, shape, ...(free && { free }), ...(faces.length && { faces }) }) });
  } catch (error) {
    if (signal?.aborted) throw error;
    throw new Error('Hindi maabot ang server. I-check ang internet.');
  }
  countPicture(response);
  if (response.ok) return response.blob();
  const { error } = await response.json().catch(() => ({}));
  throw Object.assign(new Error(error || `Walang larawan (${response.status}).`), { status: response.status });
}

// How many pictures fit in the price for so many seconds, and which picture each scene shows: neighbours share one, seen from another side.
export function shareOut(scenes, seconds) {
  const most = Math.min(scenes, Math.max(1, Math.floor((seconds * RATE) / PRICE.image + 1e-9)));
  return Array.from({ length: scenes }, (_, i) => Math.ceil((Math.floor((i * most) / scenes) * scenes) / most));
}
export const costOf = (kind, seconds) => {
  const scenes = Math.round(seconds / 6);
  return kind === 'image' ? new Set(shareOut(scenes, seconds)).size * PRICE.image : scenes * PRICE.video;
};
