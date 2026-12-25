// Real people for the scenes of a script: free films from Pexels, found by what each scene shows.
const KEY = 'pexels-key';
export const pexelsKey = () => { try { return localStorage.getItem(KEY) || ''; } catch { return ''; } };
export const dropPexelsKey = () => localStorage.removeItem(KEY);
const make = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };

// What to look for. find: from the AI writer; without it the first words of the picture that mean something.
const DULL = new Set('a an the of in on at with and or to from by for her his their its is are was were who that this as into over under near while very close-up closeup close up shot wide medium low angle view camera light lighting soft warm cinematic scene still image old-fashioned age aged year years wearing dressed looking stands standing sits sitting shows showing'.split(' '));
export function wordsFor(scene, who = '') {
  const own = (scene.find || '').replace(/[^\p{L}\p{N} -]/gu, ' ').trim();
  const words = own || (scene.picture || scene.say || '').toLowerCase().replace(/[^a-z0-9 -]/g, ' ').split(/\s+/).filter((w) => w.length > 2 && !/\d/.test(w) && !DULL.has(w)).slice(0, 4).join(' ');
  const person = { lalaki: 'man', babae: 'woman', bata: 'child' }[who] || '';
  return `${person && !new RegExp(`\\b${person}\\b`, 'i').test(words) ? `${person} ` : ''}${words}`.trim().slice(0, 80) || 'people talking';
}
async function ask(body, signal) {
  let response;
  try { response = await fetch('/api/picture', { method: 'POST', signal, headers: { 'content-type': 'application/json', 'x-editor-password': encodeURIComponent(sessionStorage.getItem('editor-password') || ''), ...(pexelsKey() && { 'x-pexels-key': pexelsKey() }) }, body: JSON.stringify(body) }); } catch (error) { if (signal?.aborted) throw error; throw new Error('Hindi maabot ang server. I-check ang internet.'); }
  if (response.ok) return response;
  const { error } = await response.json().catch(() => ({})); throw Object.assign(new Error(error || `Walang video (${response.status}).`), { status: response.status });
}
const kept = new Map();
export { search as searchFilms, load as loadFilm };
async function search(query, shape, signal) { const key = `${shape} ${query}`; if (!kept.has(key)) kept.set(key, (await (await ask({ film: 'search', query, shape }, signal)).json()).films); return kept.get(key); }
async function load(film, signal) {
  let blob = null;
  try { const r = await fetch(film.link, { signal, mode: 'cors', credentials: 'omit' }); if (r.ok) blob = await r.blob(); } catch (error) { if (signal?.aborted) throw error; }
  blob ||= await (await ask({ film: 'get', link: film.link }, signal)).blob();
  return new File([blob], `pexels-${film.id}.mp4`, { type: 'video/mp4' });
}
// The films of one scene: { files, by }. used: numbers that were shown already, so that nobody comes twice.
export async function filmsFor(scene, { shape, seconds, who = '', local = true, used, signal }) {
  const plain = wordsFor(scene, who); const tries = [...new Set([local ? `filipino ${plain}` : plain, plain, `${{ lalaki: 'man', babae: 'woman', bata: 'child' }[who] || 'people'} ${plain.split(' ').at(-1)}`, 'asian people talking'])];
  const count = seconds > 9 ? 2 : 1; const found = [];
  for (const query of tries) {
    for (const f of await search(query, shape, signal)) if (found.length < count && !used.has(f.id)) { used.add(f.id); found.push(f); }
    if (found.length === count) break;
  }
  const files = []; const by = [];
  for (const f of found) { files.push(await load(f, signal)); by.push({ name: f.by, page: f.page }); }
  return { files, by };
}

// Asks for the free key, once for this device. True when there is one.
export function pexelsReady(again = false) {
  if (pexelsKey() && !again) return Promise.resolve(true);
  const box = make('dialog', { id: 'pexelsDialog' }); const input = make('input', { type: 'password', autocomplete: 'off', spellcheck: false }); const say = make('p', { className: 'hint' }); say.setAttribute('role', 'status');
  const title = make('h2', { id: 'pexelsTitle', textContent: 'Video ng tunay na tao, libre' }); box.setAttribute('aria-labelledby', title.id); const no = make('button', { type: 'button', textContent: 'Isara' });
  const form = make('form', { method: 'dialog' }, title, make('p', { textContent: 'Galing ang mga video sa Pexels. Kailangan lang ng libreng key, isang beses. Walang card.' }),
    make('ol', {}, make('li', {}, make('a', { href: 'https://www.pexels.com/api/', target: '_blank', rel: 'noopener', textContent: 'Buksan ang Pexels API' }), ' at gumawa ng libreng account.'), make('li', { textContent: 'Pindutin ang Your API Key, tapos kopyahin.' }), make('li', { textContent: 'I-paste dito.' })),
    make('label', {}, 'Pexels key ', input), say, make('p', { className: 'hint', textContent: 'Sa device na ito lang naka-save ang key.' }), make('div', { className: 'actions' }, make('button', { type: 'submit', className: 'primary', textContent: 'I-save' }), no));
  box.append(form);
  return new Promise((resolve) => {
    let ok = false; no.addEventListener('click', () => box.close());
    form.addEventListener('submit', (e) => { e.preventDefault(); const key = input.value.trim(); if (!/^[A-Za-z0-9]{20,100}$/.test(key)) { say.textContent = 'Hindi mukhang key iyan. Kopyahin ulit mula sa Pexels.'; return; } localStorage.setItem(KEY, key); ok = true; box.close(); });
    box.addEventListener('close', () => { box.remove(); resolve(ok || Boolean(pexelsKey())); }, { once: true }); document.body.append(box); box.showModal(); input.focus();
  });
}
