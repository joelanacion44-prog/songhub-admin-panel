// What the bots remember about the owner's channel, such as the topic, the audience or the tone. Only in this browser; it goes along with a question to the AI.
const KEY = 'owner-notes';
const MOST = 14;
const SECRET = /password|passcode|\bpin\b|\botp\b|cvv|bank|gcash|card number|\d{6,}|@[\w-]+\.\w/i; // never kept
export function ownerNotes() { try { const all = JSON.parse(localStorage.getItem(KEY)); return Array.isArray(all) ? all.filter((n) => typeof n === 'string') : []; } catch { return []; } }
const write = (all) => { try { localStorage.setItem(KEY, JSON.stringify(all.slice(-MOST))); } catch { /* nothing is remembered then */ } };
const plain = (text) => text.toLowerCase().replace(/[^\p{L}\p{N} ]/gu, '').trim();
export function remember(text) {
  const note = String(text || '').trim().slice(0, 140);
  if (note.length < 6 || SECRET.test(note)) return false;
  const all = ownerNotes();
  if (all.some((n) => plain(n) === plain(note))) return false;
  write([...all, note]);
  return true;
}
export const forget = (note) => write(ownerNotes().filter((n) => n !== note));
