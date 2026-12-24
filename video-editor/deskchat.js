// The conversation with every bot of the office: what is kept in this browser and how it is drawn. office.js decides what a message does.
const KINDS = { picture: 'Larawan', video: 'Video', audio: 'Boses' };
const MOST = 30; // messages of one bot
const make = (tag, text = '', className = '') => Object.assign(document.createElement(tag), { textContent: text, className });
const button = (text, action, className = '') => { const b = Object.assign(make('button', text, className), { type: 'button' }); b.addEventListener('click', action); return b; };

// A message: { id, me, text, parts: [{ title, text }], made, bad, media: { kind, name }, link: [href, words], from, at }. Only while it is being worked on: stop.
// next: what the owner could say now, as buttons under the last message; pick(text) says it.
// heard(id, message): a bot has said something that is not only "wait".
// from: the bot that says it, where many bots talk; faceOf(from) gives its face and name. key: where it is kept. scrolls: the list scrolls by itself.
export function createTalk(list, { say, key = 'office-chats', faceOf = null, scrolls = false, heard = () => {}, pick = null }) {
  let chats = {};
  try { chats = JSON.parse(localStorage.getItem(key)) || {}; } catch { /* nothing usable saved */ }
  const files = new Map(); // message id -> { blob, url }; pictures and videos stay only while the page is open
  let bot = '';
  const of = (id) => (chats[id] ??= []);
  function keep() {
    const plain = (most) => JSON.stringify(Object.fromEntries(Object.entries(chats).map(([id, all]) => [id, all.filter((m) => !m.stop).slice(-most).map(({ told, ...m }) => m)])));
    for (const most of [MOST, 6]) try { localStorage.setItem(key, plain(most)); return; } catch { /* full: try with less */ }
  }
  function draw(m) {
    const li = make('li', '', `said${m.me ? ' me' : ''}${m.bad ? ' bad' : ''}`);
    li.dataset.id = m.id;
    if (m.from && faceOf) {
      const { face, name } = faceOf(m.from);
      const head = make('div', '', 'said-by');
      head.innerHTML = face;
      head.append(make('strong', name));
      li.append(head);
    }
    if (m.media) {
      const file = files.get(m.id);
      if (!file) li.append(make('small', `${KINDS[m.media.kind]}: ${m.media.name}`));
      else {
        const view = m.media.kind === 'picture' ? Object.assign(make('img'), { alt: m.media.name }) : m.media.kind === 'audio' ? Object.assign(make('audio'), { controls: true, preload: 'metadata' }) : Object.assign(make('video'), { controls: true, playsInline: true, preload: 'metadata' });
        view.src = file.url;
        li.append(view);
      }
    }
    if (m.text) li.append(make('p', m.text));
    for (const { title, text } of m.parts || []) {
      const part = make(m.from ? 'details' : 'article'); // folded where many bots talk
      const copy = button('Kopyahin', () => navigator.clipboard?.writeText(text).then(() => { copy.textContent = 'Nakopya ✓'; }, () => say('Hindi makopya. Piliin ang text at kopyahin.', true)));
      part.append(make(m.from ? 'summary' : 'h3', title), make('p', text), copy);
      li.append(part);
    }
    if (m.media && !m.me && files.has(m.id)) li.append(Object.assign(make('a', 'I-download', 'button'), { href: files.get(m.id).url, download: m.media.name }));
    if (m.link) li.append(Object.assign(make('a', m.link[1], 'button'), { href: m.link[0] }));
    if (m.next?.length && pick) { const row = make('div', '', 'next'); row.append(...m.next.map((text) => button(text, () => pick(text)))); li.append(row); }
    if (m.stop) li.append(button('Itigil', m.stop, 'quiet'));
    return li;
  }
  const down = () => { if (scrolls) list.scrollTop = list.scrollHeight; else list.lastElementChild?.scrollIntoView({ block: 'nearest' }); };
  function open(id) {
    bot = id;
    list.replaceChildren(...of(id).map(draw));
    down();
  }
  // Adds a message and returns set(changes, file), which changes it later.
  function add(id, values, file = null) {
    const m = { id: `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`, text: '', at: Date.now(), ...values };
    const hold = (blob) => { if (blob) files.set(m.id, { blob, url: URL.createObjectURL(blob) }); };
    hold(file);
    const all = of(id);
    all.push(m);
    for (const old of all.splice(0, Math.max(0, all.length - MOST))) { const f = files.get(old.id); if (f) { URL.revokeObjectURL(f.url); files.delete(old.id); } }
    if (id === bot) { list.append(draw(m)); down(); }
    keep();
    const tell = () => { if (!m.me && !m.stop && m.text && m.text !== m.told) { m.told = m.text; heard(id, m); } };
    tell();
    return (changes, blob = null) => {
      if (!blob && Object.entries(changes).every(([k, v]) => m[k] === v)) return;
      hold(blob);
      const words = Object.keys(changes).join() === 'text';
      Object.assign(m, changes);
      const now = id === bot && [...list.children].find((li) => li.dataset.id === m.id);
      if (now && words && now.querySelector(':scope > p')) now.querySelector(':scope > p').textContent = m.text; // several times a second while a video is made
      else if (now) { now.replaceWith(draw(m)); down(); }
      if (!words) { keep(); tell(); }
    };
  }
  function wipe(id) {
    for (const m of of(id)) { const f = files.get(m.id); if (f) { URL.revokeObjectURL(f.url); files.delete(m.id); } }
    chats[id] = [];
    keep();
    if (id === bot) open(id);
  }
  return { open, add, wipe, down, all: of };
}
