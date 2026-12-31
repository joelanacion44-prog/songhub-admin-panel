// "Sunod-sunod na gawa": several ideas, one press. The same nodes make one video after the other; each finished one goes on a shelf in this browser, and nothing is posted by itself.
import { posterOf } from './poster.js';
import { sizeOf } from './node-data.js';
import * as store from './store.js';

const make = (tag, cls = '', text = '') => Object.assign(document.createElement(tag), { className: cls, textContent: text });
const mine = (el) => { el.translate = false; return el; }; const button = (text, act, cls = '') => { const b = make('button', cls, text); b.type = 'button'; b.addEventListener('click', () => act(b)); return b; };
export const MOST = 10; const SHELF = 12; const KEY = 'nodes-queue';
// One idea in each line, without the numbers and dashes in front, none twice. Pure, for the tests.
export function readLines(text) { const seen = new Set(); return String(text || '').split('\n').map((l) => l.replace(/^\s*(?:[-*•]+|\d{1,2}[.)])\s*/, '').replace(/\s+/g, ' ').trim().slice(0, 500)).filter((l) => l.length > 2 && !seen.has(l.toLowerCase()) && seen.add(l.toLowerCase())).slice(0, MOST); }
export function readQueue() { try { const q = JSON.parse(localStorage.getItem(KEY)); return Array.isArray(q) ? q.filter((x) => x && typeof x.t === 'string' && x.t).slice(0, MOST).map((x) => ({ t: x.t, state: ['done', 'bad'].includes(x.state) ? x.state : 'wait', why: String(x.why || '') })) : []; } catch { return []; } }
const keepQueue = (q) => { try { localStorage.setItem(KEY, JSON.stringify(q)); } catch { /* only for now */ } };
// What comes after one that failed: go on, or stop when two in a row did not work or the free AI of the day is used up.
export function goesOn(q, why = '') { if (/ubos na|bukas (?:na )?ulit|limit|password|Puno ang|quota/i.test(why)) return false; const tried = q.filter((x) => x.state !== 'wait').slice(-2); return !(tried.length === 2 && tried.every((x) => x.state === 'bad')); }
export const readShelf = async () => { const list = await store.read('shelf').catch(() => null); return Array.isArray(list) ? list.filter((x) => x?.video instanceof Blob) : []; };

// api: { start(): { nodeId? } | null, idea(): the node that takes the idea, or null; make(topic): { film, why, stopped, begun }; busy(), ideas(count, used), time(), show(film), note(text, bad), tell(text, bad), changed(), password() }
export function createQueue(api) {
  const dialog = make('dialog', 'queue'); dialog.id = 'queueDialog'; const title = make('h2', '', 'Sunod-sunod na gawa'); title.id = 'queueTitle'; title.tabIndex = -1; title.setAttribute('autofocus', ''); /* no keyboard over the page of a phone */ dialog.setAttribute('aria-labelledby', 'queueTitle'); const say = make('p', 'queue-say'); const label = make('label', '', `Isang ideya bawat linya, hanggang ${MOST}`); const area = Object.assign(make('textarea'), { rows: 5, maxLength: 5000, placeholder: 'Hal. Ang aninong hindi sumusunod\nAng huling jeep sa hatinggabi' }); label.append(area);
  const count = make('p', 'queue-count'); const list = make('ol', 'queue-list'); const shelf = make('section', 'queue-shelf'); const line = make('p', 'queue-note'); line.setAttribute('role', 'status'); const acts = make('div', 'actions'); let queue = readQueue(); let running = false; let at = 0; let films = null;
  const find = button('Hanapan ako ng ideya', async (b) => { if (!await api.password()) return; b.disabled = true; line.textContent = 'Naghahanap ng ideya sa uso…'; try { const have = readLines(area.value); const got = await api.ideas(Math.max(3, Math.min(5, MOST - have.length)), have); area.value = [...have, ...got].slice(0, MOST).join('\n'); line.textContent = 'Basahin at baguhin kung gusto mo, tapos simulan.'; counted(); } catch (error) { line.textContent = error.message; } b.disabled = false; });
  const go = button('Simulan ang lahat', begin, 'primary'); const rest = button('Itigil', () => api.stop()); const shut = button('Isara', () => dialog.close()); acts.append(go, find, rest, shut); dialog.append(title, say, label, count, list, line, acts, shelf); document.body.append(dialog);
  const counted = () => { const n = readLines(area.value).length; const one = api.time(); count.textContent = n ? `${n} video${one ? `, mga ${Math.max(1, Math.round((one * n) / 60))} minuto lahat` : ''}` : 'Wala pang ideya'; go.disabled = !n || running || !api.idea(); }; area.addEventListener('input', counted);
  function draw() {
    const node = api.idea(); say.textContent = running ? 'Panatilihing nakabukas ang page na ito. Puwede mong isara ang bintanang ito at panoorin ang mga node.' : node ? 'Gagamitin ang mga node at settings na nasa board ngayon. Ise-save dito ang bawat tapos na video, at walang kusang ipo-post.' : 'Kailangan ng node na Ideya o Automated prompt sa simula ng board. Idagdag muna ito.';
    label.hidden = running; count.hidden = running; find.hidden = running || !node; go.hidden = running; rest.hidden = !running; list.hidden = !queue.length;
    list.replaceChildren(...queue.map((x, i) => { const now = running && i === at; const li = make('li', now ? 'now' : x.state === 'bad' ? 'fails' : x.state); li.append(make('b', '', now ? 'RUN' : { done: 'OK', bad: 'ERR', wait: '..' }[x.state]), mine(make('span', '', x.t))); if (x.why && !now) li.append(make('small', '', x.why)); return li; }));
    const left = queue.filter((x) => x.state !== 'done'); if (!running && !area.value && left.length) area.value = left.map((x) => x.t).join('\n'); counted();
  }
  async function shelve() {
    films = await readShelf(); const head = make('h3', '', `Mga tapos na video (${films.length})`); if (!films.length) { shelf.replaceChildren(head, make('p', '', 'Dito lalabas ang bawat video na matatapos.')); return; }
    const ul = make('ul'); ul.append(...films.map((f) => { const li = make('li'); const words = make('div'); words.append(mine(make('strong', '', f.kit?.title || f.topic)), mine(make('small', '', `${sizeOf(f.video.size)}, ${new Date(f.at).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}`))); const row = make('div', 'actions'); row.append(button('Buksan', () => { dialog.close(); api.show(f); }, 'primary'), button('Burahin', async () => { if (!confirm('Burahin ang video na ito? Hindi na ito maibabalik.')) return; await store.write('shelf', (await readShelf()).filter((x) => x.id !== f.id)); shelve(); api.changed(); })); li.append(posterOf(f.picture || f.video), words, row); return li; })); shelf.replaceChildren(head, ul);
  }
  async function begin() {
    if (running || api.busy()) { line.textContent = 'May tumatakbo pa. Hintayin munang matapos.'; return; } const topics = readLines(area.value); if (!topics.length || !api.idea()) return; const have = await readShelf(); if (have.length + topics.length > SHELF) { line.textContent = `Hanggang ${SHELF} video lang ang kasya rito, at ${have.length} na ang nakalagay. I-save muna sa device ang iba, tapos burahin dito.`; return; }
    if (!await api.password()) return; line.textContent = ''; queue = topics.map((t) => ({ t, state: 'wait', why: '' })); keepQueue(queue); running = true; let made = 0; let halt = ''; dialog.close(); api.changed();
    for (at = 0; at < queue.length; at++) {
      const x = queue[at]; draw(); api.tell(`Video ${at + 1} ng ${queue.length}`, x.t); let got; try { got = await api.make(x.t); } catch (error) { got = { why: error.message, begun: true }; }
      if (got.stopped) { halt = 'Itinigil mo.'; break; } if (!got.begun) { halt = got.why || 'Hindi nasimulan. Tingnan ang kulang sa mga node.'; break; }
      if (got.film) { try { await store.write('shelf', [{ id: `${Date.now()}`, at: Date.now(), topic: x.t, ...got.film }, ...await readShelf()]); x.state = 'done'; made += 1; x.why = got.film.held ? 'May nakitang mali. Panoorin muna.' : got.why || ''; } catch (error) { console.warn(error); x.state = 'bad'; x.why = 'Puno ang storage ng browser'; } } else { x.state = 'bad'; x.why = got.why || 'Walang nagawang video'; }
      keepQueue(queue); if (x.state === 'bad' && !goesOn(queue, x.why)) { halt = x.why; at += 1; break; }
    }
    running = false; keepQueue(queue); const left = queue.filter((x) => x.state !== 'done').length; area.value = ''; if (!left) queue = []; keepQueue(queue); draw(); await shelve(); line.textContent = left ? `${made} ang natapos, ${left} ang natira. ${halt} Nasa itaas ang natira, pindutin ang Simulan ang lahat para ituloy.`.replace(/\s+/g, ' ') : `Tapos na lahat: ${made} video. Panoorin muna bago i-post.`; api.note(left ? `${made} ang natapos, ${left} ang natira` : `Tapos na lahat: ${made} video`, left > 0); api.changed(); if (!dialog.open) dialog.showModal();
  }
  return { open() { draw(); shelve(); if (!running) line.textContent = ''; if (!dialog.open) dialog.showModal(); }, running: () => running, place: () => (running ? `Video ${at + 1} ng ${queue.length}` : ''), left: () => queue.filter((x) => x.state !== 'done').length };
}
