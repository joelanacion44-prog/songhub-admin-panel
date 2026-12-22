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
export const isDone = (post) => post.platforms.every((p) => post.posted.includes(p));

// The value of a datetime-local field, in the time zone of the phone.
export const fieldTime = (time) => new Date(time - new Date(time).getTimezoneOffset() * 60000).toISOString().slice(0, 16);
export function soon(days, hour) {
  const day = new Date();
  day.setDate(day.getDate() + days);
  day.setHours(hour, 0, 0, 0);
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
  return `${['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Video Editor//Opisina//TL', ...events, 'END:VCALENDAR'].map(fold).join('\r\n')}\r\n`;
}
