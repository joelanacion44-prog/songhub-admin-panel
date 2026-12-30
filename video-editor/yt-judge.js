// What the numbers of a video say, by fixed rules. No page and no network: the server and the YouTube page use the same rules.
const HOUR = 3600e3;
const middle = (list) => { const s = [...list].sort((a, b) => a - b); return s.length ? s[Math.floor((s.length - 1) / 2)] : null; };
const pct = (x) => Math.round(x * 100);

// Where most of the viewers leave: the five seconds with the biggest loss. stay: rows of the retention report; long: seconds. lost: points of 100.
export function dropOf(stay, long) {
  const p = (stay || []).map((r) => ({ s: r.elapsedVideoTimeRatio * long, y: r.audienceWatchRatio * 100 })).filter((r) => Number.isFinite(r.s) && Number.isFinite(r.y)).sort((a, b) => a.s - b.s); if (p.length < 10 || !(long > 5)) return null;
  const wide = Math.min(5, long * 0.15); let best = null;
  for (const a of p) { const b = p.find((q) => q.s >= a.s + wide - 0.01); if (!b) break; if (!best || a.y - b.y > best.lost + 0.01) best = { from: a.s, to: b.s, lost: a.y - b.y, left: b.y }; }
  return best && best.lost >= 5 ? { from: Math.round(best.from), to: Math.round(best.to), lost: Math.round(best.lost), left: Math.round(best.left), end: Math.round(p.at(-1).y) } : null;
}
// What a video of this channel usually gets, without the one that is judged. null: too few to say.
export const usualOf = (videos, id, now) => { const old = videos.filter((v) => v.id !== id && v.privacy === 'public' && now - Date.parse(v.at) > 48 * HOUR).map((v) => v.views); return old.length >= 2 ? middle(old) : null; };

// v: { at, views, long }; r: its row of the report by video, or nothing. level: bago (too early), hintay (no report yet), bagsak (hardly shown to anybody), mahina, ayos.
export function judge({ v, r, stay, usual, now }) {
  const age = (now - Date.parse(v.at)) / HOUR; const problems = []; if (age < 24) return { level: 'bago', problems, drop: null };
  const floor = usual === null ? 100 : Math.max(20, usual * 0.4); const few = age >= 48 && v.views < floor; if (few) problems.push({ id: 'abot', text: `${v.views} views lang pagkalipas ng ${Math.floor(age / 24)} araw${usual === null ? '' : `, samantalang ${usual} ang karaniwan mo`}. Kaunti lang ang pinakitaan ng YouTube.` });
  const enough = r && r.views >= 30; const kept = enough && r.engagedViews !== undefined ? r.engagedViews / r.views : null; const drop = enough ? dropOf(stay, v.long) : null;
  if (kept !== null && kept < 0.5) problems.push({ id: 'swipe', text: `${pct(1 - kept)}% ang nag-swipe agad. Kulang sa hatak ang unang eksena.` });
  if (drop && drop.lost >= 15) problems.push({ id: 'bitin', text: `Pinakamaraming umalis mula ika-${drop.from} hanggang ika-${drop.to} segundo: nawala ang ${drop.lost} sa bawat 100 nanonood.` });
  if (enough && r.averageViewPercentage < 45) problems.push({ id: 'haba', text: `${Math.round(r.averageViewPercentage)}% lang ng video ang karaniwang napapanood. Mas maikli dapat.` });
  const subs = r && r.views >= 30 && r.subscribersGained !== undefined ? r.subscribersGained : null;
  return { level: few ? 'bagsak' : problems.length ? 'mahina' : r || age > 96 ? 'ayos' : 'hintay', problems, drop, usual, kept: kept === null ? null : pct(kept), watched: enough ? Math.round(r.averageViewPercentage) : null, subs };
}
// Has a video stopped? recent: its views in the reports of the last five days, null when unknown; moved: what the live counter gained in two days, null when unknown.
export const stopped = ({ v, recent, moved, now }) => now - Date.parse(v.at) >= 6 * 24 * HOUR && recent !== null && recent <= Math.max(5, v.views * 0.01) && (moved === null || moved <= Math.max(5, v.views * 0.01));
const DAY = 24 * HOUR;
// Is the whole channel standing still? points: what the site wrote down every hour, { t, subs, v }; recent: views of the last five days in the reports, null when unknown.
// Each answer: { state: 'gumagalaw' | 'freeze' | 'nagbibilang', gained, days }.
export function standing({ points, recent, now, live, subs }) {
  const at = (days) => points.findLast((p) => p.t <= now - days * DAY + 2 * HOUR) || null; const sum = (p) => Object.values(p.v).reduce((n, x) => n + x, 0);
  const old = at(2); let views = { state: 'nagbibilang', gained: null, days: 2 };
  if (old) { const gained = Math.max(0, live - sum(old)); views = { state: gained <= 5 ? 'freeze' : 'gumagalaw', gained, days: 2 }; } else if (recent !== null) views = { state: recent <= 10 ? 'freeze' : 'gumagalaw', gained: recent, days: 5 };
  const week = at(7) || at(3); const joined = week && subs !== null ? subs - week.subs : null;
  return { views, subs: joined === null ? { state: 'nagbibilang', gained: null, days: 3 } : { state: joined <= 0 ? 'freeze' : 'gumagalaw', gained: joined, days: at(7) ? 7 : 3 } };
}
// What the next scripts have to do better. text: for the owner; order: for the writer, only numbers from the reports in it.
export function lessonsOf(list) {
  const seen = list.filter((x) => x.kept !== null && x.kept !== undefined); const out = []; if (!seen.length) return out;
  const kept = middle(seen.map((x) => x.kept)); if (kept < 50) out.push({ id: 'swipe', text: `${100 - kept} sa bawat 100 ang nag-swipe agad. Sisimulan ang bagong script sa pinakamatinding sandali, walang pasakalye.`, order: `On this channel ${100 - kept} of 100 viewers swipe away at once: the first picture and the first line must already show the danger or the impossible thing itself, not lead up to it.` });
  const drops = seen.map((x) => x.drop).filter((d) => d && d.lost >= 15); if (drops.length) { const from = middle(drops.map((d) => d.from)); const to = Math.max(from + 3, middle(drops.map((d) => d.to))); out.push({ id: 'bitin', text: `Umaalis sila mula ika-${from} hanggang ika-${to} segundo. Lalagyan ng bagong pasabog ang bahaging iyon.`, order: `Most viewers of this channel leave between second ${from} and second ${to}. Just before that, at about second ${Math.max(2, from - 1)}, something new and worse has to happen, and at second ${to} again; no explanation, background or calm description there.` }); }
  const watched = middle(seen.map((x) => x.watched).filter((n) => n !== null)); if (watched !== null && watched < 50) out.push({ id: 'haba', text: `${watched}% lang ng video ang napapanood. Walang uulitin, at bawat eksena ay may bago.`, order: `Viewers see only ${watched} percent of a video: no scene repeats what is known, and each one changes the situation.` });
  const asked = list.filter((x) => Number.isFinite(x.subs)); const views = asked.reduce((n, x) => n + x.views, 0); const subs = asked.reduce((n, x) => n + x.subs, 0);
  if (views >= 200 && subs / views < 0.005) out.push({ id: 'subs', text: `${subs} lang ang nag-subscribe sa ${views.toLocaleString('en-US')} views. Buo ang wakas, at mag-iiwan ito ng isang kakaibang detalye tungkol sa bida.`, order: 'Hardly anybody of this channel subscribes: the story really ends, and its last sentence, a finished statement and no question, leaves one strange detail about the main character. No request to subscribe in the words.' });
  return out;
}
// Did new words help? gained: views since then, two days later.
export const helped = (gained, usual) => gained >= Math.max(30, (usual ?? 100) * 0.25);

/* ---------- titles ---------- */

// "Tomorrow Never Came | NAME" -> ['Tomorrow Never Came', 'NAME']
export const cutTitle = (t) => { const [main, ...rest] = String(t).split(/\s*\|\s*/); return [main.trim(), rest.join(' | ').trim()]; };
// 0 to 10 by fixed rules: somebody in it, something that turns or must not be, a thing that happens, short enough to be read. Without the name of the series.
export function titleScore(title) {
  const t = cutTitle(title)[0].replace(/\p{Extended_Pictographic}/gu, '').trim(); const has = (r) => r.test(t); let n = 3;
  if (has(/\b(he|his|him|she|her|they|them|someone|somebody|nobody|people|man|woman|boy|girl|you|your|my|i|siya|niya|sila|nila|tao|lalaki|babae|bata|ako|ko|mo|ikaw)\b/i)) n += 2;
  if (has(/\b(but|then|until|never|stopped|without|not|no one|only|pero|hanggang|hindi|huwag|wala|walang|biglang?|tumigil)\b|n['’]t\b/i)) n += 2;
  if (has(/\b(vanish|disappear|erase|follow|warn|watch|scream|wake|woke|die|dead|lost|gone|took|stole|came|saw|knew|heard|started|nawala|sumunod|lumakad|naglakad|nakita|narinig|dumating|kinuha)\p{L}*/iu)) n += 1; if (has(/…|\.\.\.|\?/)) n += 1;
  if (t.length >= 25 && t.length <= 60) n += 1; if (t.length > 75) n -= 1; if (t.length < 18) n -= 2; if (has(/:/)) n -= 1; if (has(/\b(investigation|episode|part|chapter|mystery|story|series)s?\b/i)) n -= 1; if (t === t.toUpperCase() && has(/\p{L}/u)) n -= 2;
  return Math.max(0, Math.min(10, n));
}
// The best new title, only when it clearly beats the old one. marks: { title: { stop, clear, true } } from 0 to 10, given by a judge who does not know which is the old one. null: the old one stays.
export function winner(old, titles, marks) {
  const of = (t) => { const m = marks[t]; return m && [m.stop, m.clear, m.true].every((x) => Number.isFinite(x) && x >= 0 && x <= 10) ? (2 * m.stop + m.clear) / 3 : null; }; const was = of(old); if (was === null) return undefined; const round = (x) => Math.round(x * 10) / 10;
  const good = titles.filter((t) => t !== old && of(t) !== null && marks[t].true >= 8 && of(t) >= 7 && of(t) >= was + 1 && titleScore(t) >= titleScore(old)).sort((a, b) => of(b) + titleScore(b) / 10 - of(a) - titleScore(a) / 10);
  return good.length ? { title: good[0], now: round(of(good[0])), was: round(was) } : null;
}
