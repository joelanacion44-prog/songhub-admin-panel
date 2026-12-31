// "Pasado na ba?": the finished film itself is watched here on the device, with everything that goes with it, and the answer says what was looked at. Nothing is sent anywhere.
import { graveIn, watchFilm } from './flop-scan.js';
import { play } from './node-sound.js';
import { oddness } from './title-sense.js';

const make = (tag, cls = '', text = '') => Object.assign(document.createElement(tag), { className: cls, textContent: text }); const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`; const at = (p) => `${clock(p.from)} hanggang ${clock(p.to)}`;
// film: of watchFilm, or null; size: [width, height]. Rows: [{ kind: 'ok' | 'warn' | 'bad', name, text }]. Pure, for the tests.
export function rowsFor({ film, size = [0, 0], kit = {}, picture = false, score = 0, bad = [], tagalog = true }) {
  const rows = []; const put = (kind, name, text) => rows.push({ kind, name, text }); if (!film) { put('bad', 'Video', 'Hindi mabuksan ang tapos na video'); return rows; }
  const holes = graveIn([...film.black.map((p) => ({ id: 'black', ...p })), ...film.frozen.map((p) => ({ id: 'frozen', ...p }))]); const small = [...film.black.filter((p) => p.to - p.from >= 0.4), ...film.frozen].length - holes.length;
  put(holes.length ? 'bad' : small > 0 ? 'warn' : 'ok', 'Larawan', holes.length ? holes.slice(0, 3).map((h) => `${h.id === 'black' ? 'Itim' : 'Nakatigil'}, ${at(h)}`).join('. ') : small > 0 ? `${small} sandaling nakatigil o itim` : `Walang itim o nakatigil, ${film.looked} larawan ang tiningnan`);
  const sounds = new Set((film.sound || []).map((s) => s.id)); put(sounds.has('mute') ? 'bad' : !film.heard || sounds.size || film.quiet.length ? 'warn' : 'ok', 'Tunog', sounds.has('mute') ? 'Walang tunog ang video' : !film.heard ? 'Hindi masuri ang tunog. Pakinggan muna' : sounds.has('soft') ? 'Mahina ang tunog ng buong video' : sounds.has('cutoff') ? 'Biglang napuputol ang tunog sa dulo' : film.quiet.length ? `Tahimik, ${at(film.quiet[0])}` : 'Malinaw at walang patlang');
  const [w, h] = size; const upright = h > w; const short = Math.min(w, h); put(short >= 1060 ? 'ok' : 'warn', 'Laki at haba', `${short >= 2100 ? '4K, ' : short >= 1400 ? '1440p, ' : short >= 1060 ? 'Full HD, ' : 'Hindi pa malinaw, '}${w}x${h}, ${clock(film.seconds)}${upright && film.seconds > 180 ? '. Lampas 3 minuto, kaya hindi ito Short' : upright ? '. Puwedeng Short, Reel at TikTok' : ''}`);
  if (score) put(score >= 60 ? 'ok' : 'warn', 'Kapit sa manonood', `${score} sa 95, tantiya lang`); const title = kit.title?.trim() || ''; const long = [...title].length;
  put(!title ? 'warn' : long > 100 ? 'warn' : tagalog && oddness(title) >= 2 ? 'warn' : 'ok', 'Title', !title ? 'Wala pang title' : long > 100 ? 'Lampas 100 letra, mapuputol sa YouTube' : tagalog && oddness(title) >= 2 ? 'Parang hindi natural ang Tagalog. Palitan muna bago i-post' : `${long} letra, kasya sa YouTube`);
  put(kit.text?.trim() || kit.about?.trim() ? 'ok' : 'warn', 'Caption', kit.text?.trim() || kit.about?.trim() ? 'May caption na' : 'Wala pang caption'); put(picture ? 'ok' : 'warn', 'Thumbnail', picture ? 'Handa na' : 'Wala pa. Pipili ang app ng sarili nitong larawan'); for (const b of bad.slice(0, 3)) put('warn', 'Manager', b); return rows;
}
export const verdictOf = (rows) => (rows.some((r) => r.kind === 'bad') ? 'bad' : rows.some((r) => r.kind === 'warn') ? 'warn' : 'ok');
const SAYS = { ok: ['PASADO', 'Walang nakitang mali. Panoorin nang isang beses, tapos i-upload.'], warn: ['PASADO, may payo', 'Puwede nang i-upload. Mas maganda kung aayusin muna ang may dilaw.'], bad: ['HINDI PA PASADO', 'Ayusin muna ang may pula bago i-upload.'] };
// Put above the steps of a finished video; it fills itself in.
export function verdictCard(video, given) {
  const box = make('section', 'verdict wait'); const big = make('strong', '', 'Sinusuri…'); const say = make('p', '', 'Pinapanood ang mismong tapos na video'); const bar = make('i'); const list = make('ul'); list.hidden = true; const live = make('div'); live.setAttribute('role', 'status'); live.append(big, say); box.append(live, bar, list); const stop = new AbortController();
  const sizeOf = new Promise((ok) => { const v = Object.assign(document.createElement('video'), { muted: true, preload: 'metadata', src: URL.createObjectURL(video) }); const end = () => { ok([v.videoWidth, v.videoHeight]); URL.revokeObjectURL(v.src); }; v.addEventListener('loadedmetadata', end, { once: true }); v.addEventListener('error', end, { once: true }); });
  // The rows, and beside a weak one the button that mends it: given.acts = { [name of the row]: [words, what to do] }.
  let film = null; let size = [0, 0]; let ready = false; const all = make('button', 'primary verdict-all', 'Ayusin lahat ng ito'); all.type = 'button'; all.hidden = true; live.after(all);
  function draw() {
    const rows = rowsFor({ film, size, ...given }); const kind = verdictOf(rows); box.className = `verdict ${kind}`; [big.textContent, say.textContent] = SAYS[kind];
    list.replaceChildren(...rows.map((r) => { const li = make('li', r.kind); li.append(make('b', '', { ok: 'OK', warn: '!', bad: 'ERR' }[r.kind]), make('strong', '', r.name), make('span', '', r.text)); const act = r.kind !== 'ok' && given.acts?.[r.name]; if (act) { const b = make('button', '', act[0]); b.type = 'button'; b.addEventListener('click', () => act[1](box)); li.append(b); } return li; })); list.hidden = false;
    const weak = rows.filter((r) => r.kind !== 'ok' && given.acts?.[r.name]).map((r) => r.name); all.hidden = !given.mend || !weak.length; all.onclick = async () => { all.disabled = true; all.textContent = 'Inaayos…'; try { await given.mend(box, weak); } finally { all.disabled = false; all.textContent = 'Ayusin lahat ng ito'; } };
  }
  box.renew = (kit) => { given = { ...given, kit }; if (ready) draw(); };
  const work = async () => {
    film = await watchFilm(video, { signal: stop.signal, tell: (_, part) => { bar.style.setProperty('--wide', `${Math.round(part * 100)}%`); if (!box.isConnected && part > 0.05) stop.abort(); } }).catch((error) => { if (stop.signal.aborted) throw error; return null; }); size = await sizeOf; ready = true; bar.remove(); draw(); play({ ok: 'done', warn: 'warn', bad: 'bad' }[verdictOf(rowsFor({ film, size, ...given }))]);
  };
  setTimeout(() => work().catch(() => {}), 350); return box; // when the window stands
}
