// Everything of the content calendar in one list: ideas, the hours of the automations, planned posts, and what is on YouTube already. Pure.
import { dayOf, later, readPlan, writePlan } from './idea-plan.js';

const HOUR = 3600e3; const MANILA = 8 * HOUR;
export const calendarOf = (graph) => graph?.nodes?.find((n) => n.type === 'calendar') || null;
// The six or five weeks that show a month, Sunday first. month: '2026-12'.
export function weeksOf(month) { const first = `${month}-01`; const back = new Date(`${first}T00:00:00Z`).getUTCDay(); const start = later(first, -back); const out = []; for (let d = start; out.length < 42; d = later(d, 1)) out.push(d); return out[35].startsWith(month) ? out : out.slice(0, 35); }
export const monthBy = (month, n) => { const d = new Date(`${month}-15T00:00:00Z`); d.setUTCMonth(d.getUTCMonth() + n); return d.toISOString().slice(0, 7); };
// board: the graph on this device; autos: as the server shows them; posts: planned ones; videos: of the channel.
export function gather({ board, autos = [], posts = [], videos = [], from, to, now = Date.now() }) {
  const out = []; const put = (x) => { if (x.d >= from && x.d <= to) out.push(x); }; const today = dayOf(now);
  const ideas = new Map(); const plans = [['board', calendarOf(board)], ...autos.map((a) => [a.id, calendarOf(a.graph)])];
  for (const [home, node] of plans) for (const x of readPlan(node?.values.list)) { if (!x.t.trim()) continue; const k = `${x.d} ${x.t.trim()}`; const old = ideas.get(k); if (old) { old.homes.push(home); if (x.done) old.done = 1; } else ideas.set(k, { kind: 'idea', d: x.d, text: x.t.trim(), done: x.done ? 1 : 0, homes: [home] }); }
  for (const x of ideas.values()) put(x);
  for (const a of autos) if (a.on) for (let d = from < today ? today : from; d <= to; d = later(d, 1)) if (a.days.includes(new Date(`${d}T00:00:00Z`).getUTCDay())) for (const h of a.hours) if (Date.parse(`${d}T00:00:00Z`) + h * HOUR - MANILA > now) put({ kind: 'auto', d, hour: h, text: a.name });
  for (const p of posts) put({ kind: 'post', d: dayOf(p.at), hour: new Date(p.at + MANILA).getUTCHours(), text: p.title || 'Post', done: p.platforms.every((x) => p.posted.includes(x)) ? 1 : 0, id: p.id, where: p.platforms });
  for (const v of videos) if (v.privacy === 'public') put({ kind: 'video', d: dayOf(Date.parse(v.at)), hour: new Date(Date.parse(v.at) + MANILA).getUTCHours(), text: v.title, views: v.views, id: v.id });
  const order = { idea: 0, auto: 1, post: 2, video: 3 }; return out.sort((a, b) => a.d.localeCompare(b.d) || order[a.kind] - order[b.kind] || (a.hour || 0) - (b.hour || 0));
}
// Changes one idea in the plan of a node: from { d, t } to { d, t }; without from it is new, without to it goes. Two ideas on one day change places. null: nothing to change here.
export function change(text, from, to) {
  let list = readPlan(text); const at = from ? list.findIndex((x) => x.d === from.d && x.t.trim() === from.t) : -1; if (from && at < 0) return null;
  const old = from ? list[at] : null; if (old) list = list.filter((x) => x !== old); if (!to) return writePlan(list);
  const there = list.find((x) => x.d === to.d); if (there) { if (!old) return null; list = list.filter((x) => x !== there); if (there.t.trim()) list.push({ ...there, d: old.d }); }
  return writePlan([...list, { d: to.d, t: to.t }]);
}
// Days in a row from today that have an idea, and the first one without.
export function covered(list, today) { const has = new Set(list.filter((x) => x.kind === 'idea' && !x.done).map((x) => x.d)); let n = 0; while (has.has(later(today, n))) n++; return { days: n, gap: later(today, n) }; }
