// The calendar of ideas: one for each day. Pure, for the page and the server. The days are those of the Philippines, whatever the clock of the computer says.
const DAY = 86400e3; const MANILA = 8 * 3600e3;
export const MOST_DAYS = 60;
export const dayOf = (time = Date.now()) => new Date(time + MANILA).toISOString().slice(0, 10);
export const later = (day, n) => new Date(Date.parse(`${day}T00:00:00Z`) + n * DAY).toISOString().slice(0, 10);
// The text that a node keeps -> [{ d: '2026-12-27', t: 'the idea', done }], in order, one for each day. Everything is checked, because it can come from a page.
export function readPlan(text) {
  let list; try { list = JSON.parse(text || '[]'); } catch { return []; } if (!Array.isArray(list)) return []; const seen = new Set();
  return list.filter((x) => /^20\d\d-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(x?.d) && typeof x.t === 'string').map((x) => ({ d: x.d, t: x.t.replace(/\s+/g, ' ').slice(0, 400), ...(x.done && { done: 1 }) })).sort((a, b) => a.d.localeCompare(b.d)).filter((x) => !seen.has(x.d) && seen.add(x.d)).slice(-MOST_DAYS);
}
export const writePlan = (list) => { const kept = readPlan(JSON.stringify(list)); return kept.length ? JSON.stringify(kept) : ''; };
// The idea for today. again: the one of today even when its video is finished, for a page that runs once more. Without one for today: the next one that waits, then one that was missed.
export function pickIdea(list, today, again = false) { const open = list.filter((x) => x.t.trim() && !x.done); return list.find((x) => x.d === today && x.t.trim() && (again || !x.done)) || open.find((x) => x.d > today) || open.at(-1) || null; }
// Puts ideas on the days that are free, from today on, at most `days` ahead. Returns the new list.
export function fillPlan(list, ideas, today, days = 14) { const out = [...list]; const queue = ideas.map((t) => String(t).trim()).filter((t) => t && !list.some((x) => x.t.trim() === t)); for (let n = 0; n < days && queue.length; n++) { const d = later(today, n); const at = out.findIndex((x) => x.d === d); if (at < 0) out.push({ d, t: queue.shift() }); else if (!out[at].t.trim() && !out[at].done) out[at] = { d, t: queue.shift() }; } return readPlan(JSON.stringify(out)); }
export const freeDays = (list, today, days) => Array.from({ length: days }, (_, n) => later(today, n)).filter((d) => !list.some((x) => x.d === d && (x.t.trim() || x.done))).length;
export const finishIdea = (list, day) => list.map((x) => (x.d === day ? { ...x, done: 1 } : x));
export function dayName(day, today) { const n = Math.round((Date.parse(day) - Date.parse(today)) / DAY); const date = new Date(`${day}T00:00:00Z`).toLocaleDateString('fil-PH', { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' }); return n === 0 ? `Ngayon, ${date}` : n === 1 ? `Bukas, ${date}` : n === -1 ? `Kahapon, ${date}` : date; }
