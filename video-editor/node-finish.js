// After the nodes: the video with everything that belongs to it, in the order in which an app asks for it, so that the owner can upload it with a few presses. And how long a run takes, from the runs before.
import { zip } from './zip.js';

const make = (tag, className = '', text = '') => Object.assign(document.createElement(tag), { className, textContent: text });
const key = (text, act, className = '') => { const b = Object.assign(make('button', className, text), { type: 'button' }); b.addEventListener('click', () => act(b)); return b; };

/* ---------- how long ---------- */

const TIMES = 'nodes-times'; // type -> [average seconds, how many]
const read = () => { try { const t = JSON.parse(localStorage.getItem(TIMES)); return t && typeof t === 'object' ? t : {}; } catch { return {}; } };
export function addTime(times, type, seconds) { if (!(seconds > 0.3) || seconds > 7200) return times; const [mean, n] = Array.isArray(times[type]) ? times[type] : [0, 0]; const m = Math.min(n, 5); return { ...times, [type]: [Math.round(((mean * m + seconds) / (m + 1)) * 10) / 10, Math.min(99, n + 1)] }; }
// The seconds that these nodes need, or 0 when too little is known: what carries most of the work has to have run before.
export function forecast(types, times, heavy = ['export', 'toon', 'live', 'finish', 'flop', 'tts', 'narrator', 'voice', 'cast', 'dub']) { if (!types.length || types.some((t) => heavy.includes(t) && !times[t])) return 0; const known = types.filter((t) => times[t]); if (known.length < types.length * 0.5) return 0; return Math.round(known.reduce((n, t) => n + times[t][0], 0)); }
export const inMinutes = (s) => (s < 50 ? 'wala pang 1 minuto' : `mga ${Math.max(1, Math.round(s / 60))} minuto`);
export function createTimes() {
  const began = new Map(); let times = read();
  return { mark(id, type, kind) { if (kind === 'now') { if (!began.has(id)) began.set(id, Date.now()); return; } const at = began.get(id); began.delete(id); if (at && kind === 'done') { times = addTime(times, type, (Date.now() - at) / 1000); try { localStorage.setItem(TIMES, JSON.stringify(times)); } catch { /* only for now */ } } }, clear: () => began.clear(), of: (types) => forecast(types, times), spent: (id) => (began.has(id) ? (Date.now() - began.get(id)) / 1000 : 0) };
}

/* ---------- what each app asks for ---------- */

export const PLACES = [['youtube', 'YouTube', 'https://studio.youtube.com/', 'Buksan ang YouTube Studio'], ['facebook', 'Facebook', 'https://www.facebook.com/', 'Buksan ang Facebook'], ['tiktok', 'TikTok', 'https://www.tiktok.com/upload', 'Buksan ang TikTok'], ['instagram', 'Instagram', 'https://www.instagram.com/', 'Buksan ang Instagram']];
// kit: { title, text, about, tags, comment }. Returns [[name, words, most]] for that app. Pure, for the tests.
export function fieldsFor(place, { title = '', text = '', about = '', tags = '', comment = '' }) {
  const marks = (text.match(/#[^\s#]+/gu) || []).join(' '); const plain = text.replace(/#[^\s#]+/gu, '').replace(/[ \t]+\n/g, '\n').trim(); const list = place === 'youtube' ? [['Title', title, 100], ['Description', [about || plain, about && marks && !about.includes('#') ? marks : about ? '' : marks].filter(Boolean).join('\n\n'), 5000], ['Tags', tags.replace(/#/g, ''), 500], ['Unang comment', comment, 0]]
    : [['Caption', [title, plain, marks].filter(Boolean).join('\n\n'), place === 'tiktok' || place === 'instagram' ? 2200 : 0], ...(place === 'facebook' ? [['Unang comment', comment, 0]] : [])];
  return list.filter(([, words]) => words.trim()).map(([name, words, most]) => [name, words.trim(), most]);
}
export const asFile = (kit) => [['PAMAGAT', kit.title], ['CAPTION', kit.text], ['DESCRIPTION', kit.about], ['TAGS', kit.tags], ['UNANG COMMENT', kit.comment]].filter(([, w]) => w?.trim()).map(([n, w]) => `${n}\n${w.trim()}`).join('\n\n----------\n\n');

// The player gets no cover: it would take the shape of the thumbnail.
// video, name, picture, srt: blobs; kit: the words; link(blob); note(text); more: buttons of the page; first: the app to begin with; score.
export function uploadKit({ video, name, picture, srt, kit, link, note, more = [], first = '', score = 0, heading = '', again = null, verdict = null, titles = [], retitle = null }) {
  const card = make('section', 'up-kit'); const film = Object.assign(make('video'), { src: link(video), controls: true, playsInline: true, preload: 'metadata' }); const side = make('div', 'up-side'); const base = name.replace(/\.[^.]*$/, ''); const file = new File([video], name, { type: video.type.split(';')[0] });
  const head = make('div', 'up-head'); head.append(make('h3', '', heading || (verdict ? 'Bago i-upload' : 'Handa nang i-upload'))); if (score) { const chip = make('b', score >= 75 ? 'good' : score >= 55 ? 'fair' : 'weak', `${score}`); chip.title = 'Kapit sa manonood, mula 0 hanggang 95'; head.append(chip); }
  const tick = (li) => { li.classList.add('ok'); }; const steps = make('ol', 'up-steps'); const step = (title, ...kids) => { const li = make('li'); const box = make('div'); box.append(make('h4', '', title), ...kids); li.append(make('i'), box); steps.append(li); return li; };
  const row = make('div', 'actions'); const a = step('I-save ang video', row); const save = Object.assign(make('a', 'button primary', 'I-download'), { href: link(video), download: name }); save.addEventListener('click', () => tick(a));
  if (navigator.canShare?.({ files: [file] })) { save.classList.remove('primary'); row.append(key('I-share', async () => { const all = fieldsFor(place, kit).map(([, w]) => w).join('\n\n'); if (all) navigator.clipboard?.writeText(all).then(() => note('Nakopya ang mga salita. I-paste sa app.'), () => {}); try { await navigator.share({ files: [file] }); tick(a); } catch (error) { if (error.name !== 'AbortError') note('Hindi na-share. Gamitin ang I-download.'); } }, 'primary')); } row.append(save);
  if (picture) { const pic = Object.assign(make('a', 'button', 'Thumbnail'), { href: link(picture), download: `${base}-thumbnail.jpg` }); row.append(pic); }
  const tabs = make('div', 'up-tabs'); tabs.setAttribute('role', 'group'); tabs.setAttribute('aria-label', 'Saang app'); const fields = make('div', 'up-fields'); const b = step('Kopyahin ang mga salita', tabs, fields); const open = Object.assign(make('a', 'button'), { target: '_blank', rel: 'noopener' }); const c = step('I-upload sa app', open); open.addEventListener('click', () => tick(c));
  let place = PLACES.some(([id]) => id === first) ? first : 'youtube'; const copied = new Set();
  let show = () => {
    for (const t of tabs.children) t.setAttribute('aria-pressed', String(t.dataset.app === place)); const [, , href, words] = PLACES.find(([id]) => id === place); open.href = href; open.textContent = words; const list = fieldsFor(place, kit); b.classList.toggle('ok', list.length > 0 && list.every(([n]) => copied.has(`${place}${n}`)));
    fields.replaceChildren(...(list.length ? list.map(([n, w, most]) => { const box = make('div', copied.has(`${place}${n}`) ? 'copied' : ''); const top = make('div'); const long = [...w].length; const count = make('small', most && long > most ? 'over' : '', most ? `${long} / ${most}` : `${long}`); top.append(make('strong', '', n), count); const p = make('p', '', w); p.translate = false; box.append(top, p, key(copied.has(`${place}${n}`) ? 'Nakopya' : 'Kopyahin', async () => { try { await navigator.clipboard.writeText(w); copied.add(`${place}${n}`); note(''); } catch { note('Hindi makopya. Pindutin nang matagal ang text.'); } show(); })); return box; }) : [make('p', 'up-none', again ? 'Hindi naisulat ang title at hashtags.' : 'Walang isinulat na title o caption. Ikabit ang node na Title at hashtags.'), ...(again ? [key('Isulat ngayon', again, 'primary')] : [])]));
  };
  // Another title: one of those that the AI offered, or the owner's own. It counts at once for the apps, the ZIP and the check above.
  const use = (t) => { const next = t.replace(/\s+/g, ' ').trim(); if (!next) return; if (kit.title && !titles.includes(kit.title)) titles.push(kit.title); kit.title = next; for (const id of [...copied]) copied.delete(id); retitle(next); verdict?.renew?.(kit); note('Napalitan ang title.'); show(); };
  card.addEventListener('retitle', (e) => use(e.detail));
  function titleBox() {
    const box = make('div', 'up-title'); const form = make('form'); const field = Object.assign(make('textarea'), { rows: 2, maxLength: 100, value: kit.title }); field.setAttribute('aria-label', 'Title'); const count = make('small', '', `${[...kit.title].length} / 100`); field.addEventListener('input', () => { count.textContent = `${[...field.value.trim()].length} / 100`; }); field.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); form.requestSubmit(); } }); const ok = Object.assign(make('button', 'primary', 'Gamitin ito'), { type: 'submit' }); form.append(field, count, ok);
    form.addEventListener('submit', (e) => { e.preventDefault(); use(field.value); }); box.append(form); const others = titles.filter((t) => t && t !== kit.title); if (others.length) { const list = make('div', 'up-others-list'); list.append(make('p', '', 'Iba pang title na isinulat ng AI'), ...others.map((t) => { const b = key(t, () => use(t)); b.translate = false; return b; })); box.append(list); } return box;
  }
  let naming = false; const rename = () => { naming = true; show(); const f = fields.querySelector('.up-title textarea'); f?.scrollIntoView({ block: 'center' }); f?.focus(); f?.select(); }; card.addEventListener('rename', rename);
  if (retitle) { const shown = show; show = () => { const open_ = naming; shown(); if (!kit.title) return; const more_ = open_ ? titleBox() : key('Baguhin ang title', rename); fields.firstElementChild.after(more_); naming = false; }; }
  tabs.append(...PLACES.map(([id, n]) => { const t = key(n, () => { place = id; show(); }); t.dataset.app = id; return t; })); show();
  const all = key('I-save lahat sa isang ZIP', async (button) => { button.disabled = true; note('Inihahanda ang ZIP…'); try { const words = asFile(kit); const pack = await zip([{ name, blob: video }, ...(picture ? [{ name: `${base}-thumbnail.jpg`, blob: picture }] : []), ...(srt ? [{ name: `${base}.srt`, blob: srt }] : []), ...(words ? [{ name: 'mga-salita.txt', blob: new Blob([`\uFEFF${words}`], { type: 'text/plain' }) }] : [])]); const go = Object.assign(make('a'), { href: link(pack), download: `${base}.zip`, hidden: true }); document.body.append(go); go.click(); go.remove(); note('Na-save na. Buksan ang ZIP sa Files o Downloads.'); tick(a); } catch (error) { console.warn(error); note('Kulang ang memory para sa ZIP. Gamitin ang I-download.'); } button.disabled = false; });
  const rest = make('div', 'actions up-more'); rest.append(all, ...more); side.append(head, ...(verdict ? [verdict] : []), steps, rest); card.append(film, side); return card;
}
