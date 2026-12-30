// When a post of the Scheduler goes out. No page and no server here, so both can use it.
const HOUR = 3600e3; export const SOONEST = 15 * 60e3; // the apps want some minutes between the upload and the moment it is shown
const clock = (h) => `${h % 12 || 12} ng ${h < 12 ? 'umaga' : h === 12 ? 'tanghali' : h < 18 ? 'hapon' : 'gabi'}`;
export const HOURS = [['now', 'Agad, kapag pasado'], ...Array.from({ length: 18 }, (_, i) => [String(i + 6), clock(i + 6)])];
export const DAYS = [['0', 'Ngayon'], ['1', 'Bukas'], ['2', 'Sa makalawa'], ['3', 'Pagkatapos ng 3 araw'], ['7', 'Sa isang linggo']];
// The moment in milliseconds, or 0 for at once. A time of today that is over means the next day. zone: hours before UTC for a server; without it the clock of the device counts.
export function dueOf({ day = '0', hour = 'now' } = {}, now = Date.now(), zone = null) {
  if (hour === 'now' || !Number.isFinite(Number(hour))) return 0; let at;
  if (zone === null) { const d = new Date(now); d.setDate(d.getDate() + Number(day)); d.setHours(Number(hour), 0, 0, 0); at = d.getTime(); } else at = Math.floor((now + zone * HOUR) / (24 * HOUR)) * 24 * HOUR - zone * HOUR + (Number(day) * 24 + Number(hour)) * HOUR;
  if (at < now) at += 24 * HOUR; return at - now < SOONEST ? 0 : at;
}
export const sayTime = (at) => new Date(at).toLocaleString('fil-PH', { weekday: 'long', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
