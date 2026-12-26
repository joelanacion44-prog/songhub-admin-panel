// The automations of the owner as cards: the node page and the office show the same ones, from the same place on the site.
import { voiceForCloud } from './auto-voice.js';

const make = (tag, text = '', className = '') => Object.assign(document.createElement(tag), { textContent: text, className });
export const hourName = (h) => new Date(2026, 0, 1, h).toLocaleTimeString('fil-PH', { hour: 'numeric' });
export const whenName = (t) => new Date(t).toLocaleString('fil-PH', { timeZone: 'Asia/Manila', weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric' });
export const newAutoId = () => Array.from(crypto.getRandomValues(new Uint8Array(8)), (n) => 'abcdefghijklmnopqrstuvwxyz0123456789'[n % 36]).join('');
export const nextAuto = (autos) => (autos || []).filter((a) => a.on && a.next).sort((a, b) => a.next - b.next)[0];

// home: the list. ask(values): asks the site. changed(autos): after every change. say(text, bad). open(auto): shows its nodes; words: on that button.
export function createAutoList({ home, ask, changed, say, open, words = 'Buksan' }) {
  async function during(button, run) {
    button.disabled = true;
    say('Sandali lang…');
    try { await run(); } catch (error) { say(error.message, true); }
    button.disabled = false;
  }
  function show(autos) {
    home.replaceChildren(...(autos || []).map((a) => {
      const li = make('li');
      const about = make('div');
      about.append(make('strong', a.name), make('small', a.note || (a.on ? `Susunod: ${whenName(a.next)}` : 'Naka-off'), a.note ? 'bad' : ''), make('small', `${a.made} na ang nagawa${a.lastTopic ? `. Huli: ${a.lastTopic}` : ''}${a.alone.length ? `. Kusang nagpo-post sa ${a.alone.join(', ')}` : ''}`));
      const press = (text, run) => { const b = Object.assign(make('button', text), { type: 'button' }); b.addEventListener('click', () => during(b, run)); return b; };
      const keys = make('div', '', 'actions');
      keys.append(
        press('Gumawa ngayon', async () => { const { topic, list } = await ask({ action: 'autoNow', id: a.id }); changed(list); say(`Nasa pila na: ${topic}. Lalabas ito sa 24/7 page.`); }),
        press(a.on ? 'I-off' : 'I-on', async () => {
          if (!a.on && a.alone.length && !confirm(`Kusang ipo-post ang bawat video nito sa ${a.alone.join(', ')}, nang hindi mo muna napapanood. Ituloy?`)) { say(''); return; }
          if (!a.on && !await voiceForCloud(ask, a.graph)) { say('Hindi pa naka-on. Kailangan ang Google key para sa boses na Tagalog.', true); return; }
          changed((await ask({ action: 'autoSave', auto: { ...a, on: !a.on } })).list);
          say(a.on ? 'Naka-off na.' : 'Naka-on na, pati ang Bot office. Puwedeng patay ang phone at PC.');
        }),
        press(words, async () => { say(''); await open(a); }),
        press('Burahin', async () => { if (!confirm(`Burahin ang automation na "${a.name}"?`)) { say(''); return; } changed((await ask({ action: 'autoDrop', id: a.id })).list, a.id); say('Nabura na.'); }),
      );
      li.append(about, keys);
      return li;
    }));
  }
  return { show, during };
}
