// What else the YouTube page does: the last two days hour by hour, a goal, videos side by side, and changing the words, the thumbnail and the comments of a video.
import { key, make } from './pins.js';
import { askBox } from './publish.js';
import { dropOf } from './yt-judge.js';
import { lineChart, manyLines, whole } from './yt-charts.js';

const HOUR = 3600e3; const DAY = 24 * HOUR;
/* ---------- the last two days ---------- */

// points: [{ t, all, v }]. The counter of all videos for every full hour, carried on where nothing was written. Pure.
export function hourly(points, now, hours = 48) {
  const sum = (p) => Object.values(p.v).reduce((n, x) => n + x, 0); const list = [...points].sort((a, b) => a.t - b.t); if (!list.length) return []; const from = Math.max(now - hours * HOUR, list[0].t); const out = [];
  for (let t = from; t <= now + 1; t += HOUR) { const p = list.findLast((x) => x.t <= t + 1) || list[0]; out.push({ x: t, y: sum(p) }); } const last = sum(list.at(-1)); if (out.at(-1).y !== last || out.length === 1) out.push({ x: now, y: last }); return out;
}
export function nowPart(data, card) {
  const rows = hourly(data.pulse || [], data.read); const live = data.videos.reduce((n, v) => n + v.views, 0); if (rows.length && live > rows.at(-1).y) rows.push({ x: data.read, y: live }); if (rows.length < 2) return card('Huling 48 oras', 'Nagsisimula pa lang magbilang ang site. Bumalik pagkalipas ng ilang oras para makita ang galaw kada oras.');
  const base = rows[0].y; const day = rows.findLast((r) => r.x <= data.read - DAY) || rows[0]; const gained = rows.at(-1).y - day.y; const when = (t) => new Date(t).toLocaleString('fil-PH', { weekday: 'short', hour: 'numeric' });
  const top = data.videos.map((v) => { const first = (data.pulse || []).findLast((p) => p.t <= data.read - DAY && p.v[v.id] !== undefined) || (data.pulse || []).find((p) => p.v[v.id] !== undefined); return { v, by: first ? v.views - first.v[v.id] : 0 }; }).filter((r) => r.by > 0).sort((a, b) => b.by - a.by).slice(0, 3);
  const c = card('Huling 48 oras', `${gained > 0 ? `+${whole(gained)} views` : 'Walang nadagdag na views'} sa huling ${Math.max(1, Math.round((data.read - day.x) / HOUR))} oras. Halos sa oras na ito ang bilang, hindi nahuhuli.`, lineChart(rows.map((r) => ({ ...r, y: r.y - base })), { name: 'Nadagdag na views sa huling 48 oras', say: (p) => `${when(p.x)}: +${whole(p.y)} views`, tick: (p) => when(p.x) }));
  if (top.length) { const ul = make('ul', '', 'yt-top3'); ul.append(...top.map(({ v, by }) => { const li = make('li'); li.append(make('span', v.title), make('b', `+${whole(by)}`)); return li; })); c.append(ul); } c.classList.add('wide'); return c;
}

/* ---------- a goal ---------- */

const GOALS = [1000, 5000, 10e3, 50e3, 100e3, 300e3, 1e6, 10e6]; const GOAL = 'yt-goal';
// How long it takes at the speed of the last days, and how many videos like the usual one. Pure.
export function pathTo(goal, { views, days = [], videos = [], read }) {
  const left = Math.max(0, goal - views); const full = days.slice(0, -2).slice(-14); const pace = full.length ? full.reduce((n, d) => n + (d.views || 0), 0) / full.length : 0; const old = videos.filter((v) => v.privacy === 'public' && read - Date.parse(v.at) > 2 * DAY).map((v) => v.views).sort((a, b) => a - b); const usual = old.length ? old[Math.floor(old.length / 2)] : 0; const best = old.at(-1) || 0;
  return { left, pace, days: pace >= 0.5 ? Math.ceil(left / pace) : null, usual, best, atUsual: usual ? Math.ceil(left / usual) : null, atBest: best ? Math.ceil(left / best) : null };
}
export function goalPart(data, card) {
  const views = data.channel.views || 0; const pick = make('select'); pick.setAttribute('aria-label', 'Layunin'); pick.append(...GOALS.map((g) => new Option(`${g.toLocaleString('en-US')} views`, g))); pick.value = localStorage.getItem(GOAL) || '300000'; const bar = make('div', '', 'yt-goal'); const fill = make('i'); bar.append(fill); const say = make('p'); const more = make('p', '', 'yt-about');
  const show = () => { const goal = Number(pick.value); const p = pathTo(goal, { views, days: data.parts.days || [], videos: data.videos, read: data.read }); const part = Math.min(100, (views / goal) * 100); fill.style.setProperty('--long', `${Math.max(0.5, part)}%`); say.replaceChildren(make('b', `${part < 1 ? part.toFixed(1) : Math.round(part)}%`), ` ng ${goal.toLocaleString('en-US')}. ${p.left ? `Kulang pa ng ${p.left.toLocaleString('en-US')}.` : 'Naabot mo na!'}`);
    more.textContent = !p.left ? 'Pumili ng mas mataas.' : [p.days ? `Sa bilis ngayon (${whole(p.pace)} views bawat araw): mga ${p.days > 1500 ? `${(p.days / 365).toFixed(0)} taon` : p.days > 60 ? `${Math.round(p.days / 30)} buwan` : `${p.days} araw`}.` : 'Halos walang bagong views ngayon, kaya kailangan ng bagong video.', p.atUsual && `Sa karaniwang video mo (${whole(p.usual)} views): ${p.atUsual.toLocaleString('en-US')} video pa.`, p.atBest && p.best > p.usual && `Kung bawat isa ay kasinglakas ng pinakamalakas mo (${whole(p.best)}): ${p.atBest.toLocaleString('en-US')}.`].filter(Boolean).join(' '); };
  pick.addEventListener('change', () => { localStorage.setItem(GOAL, pick.value); show(); }); show(); const c = card('Layunin', '', pick, bar, say, more); c.classList.add('wide'); return c;
}

/* ---------- side by side ---------- */

export function comparePart(data, days, card, { clock }) {
  const list = data.videos.filter((v) => v.privacy !== 'private').sort((a, b) => b.views - a.views); if (list.length < 2) return null; const picks = [0, 1, 2].map((n) => { const s = make('select'); s.setAttribute('aria-label', `Video ${n + 1}`); s.append(...(n === 2 ? [new Option('Walang ikatlo', '')] : []), ...list.map((v) => new Option(v.title.slice(0, 60), v.id))); s.value = n === 2 ? '' : list[n].id; return s; }); const out = make('div', '', 'yt-out'); const row = make('div', '', 'yt-picks'); const go = key('Ihambing', run, 'primary'); row.append(...picks, go);
  async function run() {
    const ids = [...new Set(picks.map((s) => s.value).filter(Boolean))]; if (ids.length < 2) { out.replaceChildren(make('p', 'Pumili ng dalawang magkaibang video.', 'bad')); return; } go.disabled = true; out.replaceChildren(make('p', 'Binabasa…'));
    try {
      const got = await Promise.all(ids.map((video) => askBox({ action: 'studio', days, video }))); const all = ids.map((id, i) => ({ v: list.find((x) => x.id === id), stay: got[i].stay || [] })); const some = all.filter((a) => a.stay.length); const body = [];
      if (some.length > 1) { const xs = Array.from({ length: 51 }, (_, i) => i / 50); body.push(make('p', 'Ilang porsiyento ang nanonood pa sa bawat bahagi, mula simula hanggang dulo.', 'yt-about'), manyLines(xs, some.map((a) => ({ name: a.v.title.slice(0, 34), points: xs.map((x) => Math.round((a.stay.reduce((p, q) => (Math.abs(q.elapsedVideoTimeRatio - x) < Math.abs(p.elapsedVideoTimeRatio - x) ? q : p)).audienceWatchRatio) * 100)) })), { name: 'Paghahambing ng panonood', tick: (x) => `${Math.round(x * 100)}% ng video`, form: (v) => `${Math.round(v)}%` })); } else body.push(make('p', 'Kulang pa ang nanood para sa graph. Ito muna ang mga bilang.', 'yt-none'));
      const falls = some.map((a) => ({ a, d: dropOf(a.stay, a.v.long) })).filter((x) => x.d); if (falls.length) { const ul = make('ul', '', 'yt-lessons'); ul.append(...falls.map(({ a, d }) => { const li = make('li'); li.append(make('b', a.v.title.slice(0, 50)), `: bumabagsak mula ika-${d.from} hanggang ika-${d.to} segundo. ${d.lost} sa bawat 100 ang nawala roon, at ${d.end}% ang umabot sa dulo.`); return li; })); body.push(ul, make('p', 'Ang graph ay para lang sa mga nanatili. Ang mga nag-swipe agad ay nasa talaan sa ibaba.', 'yt-about')); }
      const t = make('table'); const num = (id, f) => data.parts.videos?.find((r) => r.video === id)?.[f]; const lines = [['', ...all.map((a) => a.v.title)], ['Views', ...all.map((a) => whole(a.v.views))], ['Likes', ...all.map((a) => whole(a.v.likes))], ['Haba', ...all.map((a) => clock(a.v.long))], ['Hindi agad nag-swipe', ...all.map((a) => { const [e, w] = [num(a.v.id, 'engagedViews'), num(a.v.id, 'views')]; return e === undefined || !w ? '–' : `${Math.round((e / w) * 100)}%`; })], ['Napanood sa video', ...all.map((a) => { const n = num(a.v.id, 'averageViewPercentage'); return n === undefined ? '–' : `${Math.round(n)}%`; })]]; t.append(...lines.map((r, i) => { const tr = make('tr'); tr.append(...r.map((c, k) => make(i && k ? 'td' : 'th', c))); return tr; })); const wrap = make('div', '', 'yt-scroll'); wrap.append(t); body.push(wrap); out.replaceChildren(...body);
    } catch (error) { out.replaceChildren(make('p', error.message, 'bad')); } go.disabled = false;
  }
  const c = card('Ihambing ang mga video', 'Alamin kung bakit mas pinanood ang isa.', row, out); c.classList.add('wide'); return c;
}

/* ---------- the AI reads it ---------- */

export function asText(data) {
  const t = data.total; const lines = [`YouTube channel, ${whole(data.channel.subs)} subscribers, ${whole(data.channel.views)} views in all. Period: ${data.from} to ${data.to}.`]; if (t) lines.push(`Period totals: ${t.views} views, ${t.engagedViews ?? '?'} kept watching after the first moments, average ${Math.round(t.averageViewPercentage || 0)}% of the video watched (${Math.round(t.averageViewDuration || 0)} s), ${t.likes} likes, ${t.comments} comments, ${t.shares} shares, ${(t.subscribersGained || 0) - (t.subscribersLost || 0)} new subscribers.`);
  for (const v of data.videos.slice(0, 15)) { const r = data.parts.videos?.find((x) => x.video === v.id); lines.push(`${v.at.slice(0, 10)} "${v.title.slice(0, 80)}" ${v.long}s: ${v.views} views, ${v.likes ?? '?'} likes${r ? `, ${r.engagedViews && r.views ? `${Math.round((r.engagedViews / r.views) * 100)}% did not swipe away, ` : ''}${Math.round(r.averageViewPercentage || 0)}% watched` : ''}`); }
  for (const [name, id, f] of [['Countries', 'country', 'country'], ['Traffic', 'traffic', 'insightTrafficSourceType'], ['Searches', 'search', 'insightTrafficSourceDetail']]) if (data.parts[id]?.length) lines.push(`${name}: ${data.parts[id].slice(0, 6).map((r) => `${r[f]} ${r.views}`).join(', ')}`); return lines.join('\n').slice(0, 3900);
}
export function aiPart(data, card, ready) {
  const out = make('div', '', 'yt-out'); const ask = Object.assign(make('input'), { type: 'text', maxLength: 200, placeholder: 'Puwedeng magtanong: Bakit bumaba ang views ko?' }); ask.setAttribute('aria-label', 'Tanong tungkol sa numbers'); const form = make('form', '', 'yt-ask'); const go = Object.assign(make('button', 'Basahin ng AI', 'primary'), { type: 'submit' }); form.append(ask, go);
  form.addEventListener('submit', async (e) => {
    e.preventDefault(); if (!await ready()) return; go.disabled = true; out.replaceChildren(make('p', 'Binabasa ng AI ang numbers mo…'));
    try {
      const response = await fetch('/api/post', { method: 'POST', headers: { 'content-type': 'application/json', 'x-editor-password': encodeURIComponent(sessionStorage.getItem('editor-password') || '') }, body: JSON.stringify({ kind: 'bot', bot: 'analysis', to: 'tl', task: `${ask.value.trim() ? `Question of the owner: ${ask.value.trim()}\n` : ''}${asText(data)}`.slice(0, 4000) }) }); const got = await response.json().catch(() => ({})); if (!response.ok) throw new Error(got.error || 'Hindi sumagot ang AI. Subukan ulit.');
      out.replaceChildren(...got.parts.flatMap((p) => [make('h4', p.title), make('p', p.text, 'yt-said')]));
    } catch (error) { out.replaceChildren(make('p', error instanceof TypeError ? 'Hindi maabot ang server. I-check ang internet.' : error.message, 'bad')); } go.disabled = false;
  });
  const c = card('Tanungin ang AI', 'Babasahin ng AI ang mga numerong ito at magpapayo sa Tagalog. Puwede itong magkamali, kaya tingnan din ang graph.', form, out); c.classList.add('wide'); return c;
}

/* ---------- one video: change it ---------- */

const jpegOf = async (file) => { const p = await createImageBitmap(file); const k = Math.min(1, 1920 / Math.max(p.width, p.height)); const c = Object.assign(document.createElement('canvas'), { width: Math.round(p.width * k), height: Math.round(p.height * k) }); c.getContext('2d').drawImage(p, 0, 0, c.width, c.height); let url = ''; for (const q of [0.92, 0.82, 0.7, 0.55]) { url = c.toDataURL('image/jpeg', q); if (url.length < 2.6e6) break; } return url.slice(url.indexOf(',') + 1); };
export function editPart(v, text, changed) {
  const box = make('form', '', 'yt-edit'); const field = (name, el) => { const l = make('label', name); l.append(el); return l; }; const title = Object.assign(make('input'), { type: 'text', maxLength: 100, value: text.title, required: true }); const count = make('small', ''); const about = Object.assign(make('textarea'), { rows: 6, maxLength: 5000, value: text.about }); const tags = Object.assign(make('input'), { type: 'text', maxLength: 480, value: text.tags.join(', ') }); const privacy = make('select'); privacy.append(new Option('Public, lahat', 'public'), new Option('May link lang', 'unlisted'), new Option('Private, ako lang', 'private')); privacy.value = text.privacy;
  const say = make('p'); say.setAttribute('role', 'status'); const save = Object.assign(make('button', 'I-save sa YouTube', 'primary'), { type: 'submit' }); const picture = Object.assign(make('input'), { type: 'file', accept: 'image/*', hidden: true }); const pick = key('Palitan ang thumbnail', () => picture.click()); const tell = (t, bad = false) => { say.textContent = t; say.classList.toggle('bad', bad); }; const counted = () => { count.textContent = `${title.value.length} sa 100. Mga 40 lang ang kita sa Shorts.`; }; title.addEventListener('input', counted); counted();
  box.addEventListener('submit', async (e) => { e.preventDefault(); if (!confirm(`I-save ang pagbabago sa YouTube?\n\n${title.value.trim()}${privacy.value !== text.privacy ? `\n\nMakikita ng: ${privacy.selectedOptions[0].textContent}` : ''}`)) return; save.disabled = true; tell('Ipinapadala sa YouTube…'); try { const got = await askBox({ action: 'studioEdit', video: v.id, title: title.value, about: about.value, privacy: privacy.value, tags: tags.value.split(',').map((t) => t.trim()).filter(Boolean) }); Object.assign(text, got.text); privacy.value = text.privacy; changed(text); tell(got.locked ? 'Na-save ang salita, pero hindi pumayag ang YouTube sa bagong privacy. Baguhin ito sa Studio.' : 'Na-save na sa YouTube.'); } catch (error) { tell(error.message, true); } save.disabled = false; });
  picture.addEventListener('change', async () => { const [file] = picture.files; picture.value = ''; if (!file || !confirm('Palitan ang thumbnail ng video na ito sa YouTube?')) return; pick.disabled = true; tell('Ipinapadala ang thumbnail…'); try { await askBox({ action: 'studioCover', video: v.id, image: await jpegOf(file) }); tell('Napalitan na ang thumbnail. Ilang minuto bago ito makita ng lahat.'); } catch (error) { tell(error.name === 'InvalidStateError' ? 'Hindi mabuksan ang larawan.' : error.message, true); } pick.disabled = false; });
  const row = make('div', '', 'actions'); row.append(save, pick, picture); box.append(field('Title', title), count, field('Description', about), field('Tags, may kuwit sa pagitan', tags), field('Sino ang makakakita?', privacy), row, say); return box;
}
export async function commentsPart(v) {
  const box = make('div', '', 'yt-comments'); const { comments, off } = await askBox({ action: 'studioComments', video: v.id }); if (off || !comments.length) { box.append(make('p', off ? 'Naka-off ang comments sa video na ito.' : 'Wala pang comment.', 'yt-none')); return box; }
  box.append(...comments.map((c) => { const one = make('article'); one.append(make('strong', c.who), make('small', `${new Date(c.at).toLocaleString('fil-PH', { dateStyle: 'medium', timeStyle: 'short' })}${c.likes ? `, ${c.likes} like` : ''}${c.answered ? ', nasagot mo na' : ''}`), make('p', c.text)); if (c.mine) return one; const form = make('form', '', 'yt-ask'); const text = Object.assign(make('input'), { type: 'text', maxLength: 1500, placeholder: 'Isulat ang sagot' }); text.setAttribute('aria-label', `Sagot kay ${c.who}`); const send = Object.assign(make('button', 'Sagutin'), { type: 'submit' }); const say = make('small'); say.setAttribute('role', 'status'); form.append(text, send);
    form.addEventListener('submit', async (e) => { e.preventDefault(); if (!text.value.trim()) return; send.disabled = true; say.textContent = 'Ipinapadala…'; try { await askBox({ action: 'studioReply', comment: c.id, text: text.value }); say.textContent = `Nasagot na: ${text.value.trim()}`; form.remove(); } catch (error) { say.textContent = error.message; send.disabled = false; } }); one.append(form, say); return one; })); return box;
}
// The next video of a story that did well, ready in Nodes.
export async function nextVideo(v, about = '') { const { write } = await import('./store.js'); await write('nodesIdea', { topic: `Part 2 ng kuwentong ito, bagong pangyayari pero parehong misteryo at tauhan. Title ng una: ${v.title.replace(/\s*[|#].*$/, '')}.${about.trim() ? ` Tungkol sa: ${about.replace(/https?:\S+|#\S+/g, '').replace(/\s+/g, ' ').trim().slice(0, 400)}` : ''} Isulat sa Tagalog. Simulan sa pinakanakakagulat na sandali.` }); location.href = 'nodes.html#ideya'; }
