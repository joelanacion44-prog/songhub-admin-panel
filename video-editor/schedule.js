// Planned posts, kept in this browser: { id, title, text, platforms, at, posted }. `at` is a time in milliseconds.
const KEY = 'editor-posts';

export function loadPosts() {
  try {
    const posts = JSON.parse(localStorage.getItem(KEY)) || [];
    return posts.sort((a, b) => a.at - b.at);
  } catch { return []; }
}
export const savePosts = (posts) => localStorage.setItem(KEY, JSON.stringify(posts));
export function addPost(post) {
  savePosts([...loadPosts(), { id: `${Date.now()}-${Math.floor(performance.now())}`, posted: [], ...post }]);
}
// alone: the app or the site shows it at that hour by itself.
export const isDone = (post) => (post.alone && post.at <= Date.now()) || post.platforms.every((p) => post.posted.includes(p));

// The value of a datetime-local field, in the time zone of the phone.
export const fieldTime = (time) => new Date(time - new Date(time).getTimezoneOffset() * 60000).toISOString().slice(0, 16);
export function soon(days, hour) {
  const day = new Date();
  day.setDate(day.getDate() + days);
  day.setHours(hour, 0, 0, 0);
  return day.getTime();
}

// The day and hour that a sentence names, such as "bukas ng 7 ng gabi" or "sa Biyernes, 9am". Without a day it is the next time that hour comes.
const DAYS = [/\b(linggo|sunday)\b/, /\b(lunes|monday)\b/, /\b(martes|tuesday)\b/, /\b(miyerkules|miyerkoles|wednesday)\b/, /\b(huwebes|thursday)\b/, /\b(biyernes|friday)\b/, /\b(sabado|saturday)\b/];
export function timeOf(text, now = Date.now(), usual = 19) {
  const words = text.toLowerCase();
  const clock = words.match(/\b(\d{1,2})(?::(\d\d))?\s*(am|pm|a\.m|p\.m)\b/) || words.match(/\b(\d{1,2}):(\d\d)\b/) || words.match(/\b(?:alas[- ]?|ng )(\d{1,2})(?::(\d\d))?(?= (?:ng |sa )?(?:umaga|tanghali|hapon|gabi))/);
  let hour = usual;
  let minute = 0;
  if (clock && Number(clock[1]) < 24 && Number(clock[2] || 0) < 60) {
    hour = Number(clock[1]);
    minute = Number(clock[2] || 0);
    const late = clock[3] ? clock[3][0] === 'p' : /\b(gabi|hapon|tanghali)\b/.test(words) && hour !== 11;
    if (hour < 12 && late) hour += 12;
    else if (hour === 12 && (clock[3]?.[0] === 'a' || /\bumaga\b/.test(words))) hour = 0;
  } else if (/\bumaga\b/.test(words)) hour = 8;
  else if (/\btanghali\b/.test(words)) hour = 12;
  else if (/\bhapon\b/.test(words)) hour = 16;
  const day = new Date(now);
  const named = DAYS.findIndex((re) => re.test(words));
  if (/\b(sa )?makalawa\b/.test(words)) day.setDate(day.getDate() + 2);
  else if (/\b(bukas|tomorrow)\b/.test(words)) day.setDate(day.getDate() + 1);
  else if (named >= 0) day.setDate(day.getDate() + (named - day.getDay() + 7) % 7);
  day.setHours(hour, minute, 0, 0);
  if (day.getTime() <= now) day.setDate(day.getDate() + (named >= 0 ? 7 : 1));
  return day.getTime();
}

const stamp = (time) => new Date(time).toISOString().replace(/[-:]|\.\d+/g, '');
const LENGTH = 15 * 60000;

export function calendarLink(post) {
  const values = { action: 'TEMPLATE', text: `I-post: ${post.title}`, dates: `${stamp(post.at)}/${stamp(post.at + LENGTH)}`, details: post.text.slice(0, 1200) };
  return `https://calendar.google.com/calendar/render?${new URLSearchParams(values)}`;
}

const clean = (text) => text.replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/[,;]/g, (c) => `\\${c}`);
// Calendar files allow 75 bytes on a line; longer ones go on after a space.
function fold(line) {
  const out = [];
  let part = '';
  let size = 0;
  for (const letter of line) {
    const bytes = new TextEncoder().encode(letter).length;
    if (size + bytes > 73) { out.push(part); part = ' '; size = 1; }
    part += letter;
    size += bytes;
  }
  return [...out, part].join('\r\n');
}
export function calendarFile(posts, now = Date.now()) {
  const events = posts.flatMap((p) => [
    'BEGIN:VEVENT', `UID:${p.id}@video-editor`, `DTSTAMP:${stamp(now)}`, `DTSTART:${stamp(p.at)}`, `DTEND:${stamp(p.at + LENGTH)}`,
    `SUMMARY:${clean(`I-post: ${p.title}`)}`, `DESCRIPTION:${clean(p.text)}`,
    'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${clean(`Oras na para i-post: ${p.title}`)}`, 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT',
  ]);
  return `${['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Eksena//Opisina//TL', ...events, 'END:VCALENDAR'].map(fold).join('\r\n')}\r\n`;
}
