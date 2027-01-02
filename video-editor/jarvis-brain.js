// What Jarvis does with words that none of his rules know: the free AI of the site answers, with the real state of the work before it, and may name one thing to do.
// The thing is only a name from the list of the server; the page decides what it means, with the same guards as for an order that was typed. The talk is kept until the tab is closed.
import { teachText } from './teach.js';

const KEY = 'jarvis-talk'; const MOST = 8; const PASSWORD = 'editor-password';
const read = () => { try { const t = JSON.parse(sessionStorage.getItem(KEY)); return Array.isArray(t) ? t.filter((x) => x && typeof x.text === 'string' && ['user', 'assistant'].includes(x.role)).slice(-MOST) : []; } catch { return []; } };
// The last turns, always beginning with the user. Pure, for the tests.
export const lastTurns = (turns, most = MOST) => { const t = turns.slice(-most); while (t.length && t[0].role !== 'user') t.shift(); return t; };
export const canThink = () => Boolean(sessionStorage.getItem(PASSWORD)) && navigator.onLine;
// here: the state in plain words. Gives { reply, act, what }.
export async function think(text, here) {
  const turns = lastTurns([...read(), { role: 'user', text: text.slice(0, 600) }]); const stop = new AbortController(); const late = setTimeout(() => stop.abort(), 30000);
  try {
    const r = await fetch('/api/script', { method: 'POST', signal: stop.signal, headers: { 'content-type': 'application/json', 'x-editor-password': encodeURIComponent(sessionStorage.getItem(PASSWORD) || '') }, body: JSON.stringify({ jarvis: here.slice(0, 1200), turns, ...(teachText() && { teach: teachText() }) }) }).catch((error) => { throw new Error(error.name === 'AbortError' ? 'Matagal sumagot ang AI. Subukan ulit.' : 'Hindi maabot ang server. I-check ang internet.'); });
    const body = await r.json().catch(() => ({})); if (!r.ok) throw new Error(body.error || `Nagka-error ang server (${r.status}).`);
    try { sessionStorage.setItem(KEY, JSON.stringify([...turns, { role: 'assistant', text: body.reply }].slice(-MOST))); } catch { /* only for this answer */ } return body;
  } finally { clearTimeout(late); }
}
// How long an answer stays: long enough to be read.
export const readingTime = (text) => Math.min(60, 6 + text.length / 11);
