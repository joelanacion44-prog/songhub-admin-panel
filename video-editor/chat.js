// The AI chat: asks for ideas, scripts and the words of a post, and hands a script to the pages that make a video of it.
import { EXAMPLES } from './graph.js';
import { readMine } from './mine.js';
import * as store from './store.js';

const $ = (id) => document.getElementById(id);
const make = (tag, className = '', text = '') => Object.assign(document.createElement(tag), { className, textContent: text });
const PASSWORD = 'editor-password';
const KEY = 'editor-chats'; // [{ id, at, name, turns: [{ who: 'me' | 'ai', text, cards, next }] }], the newest first; only on this device
const MOST_CHATS = 20;
const NAMES = { idea: 'Ideya', script: 'Script', post: 'Para sa post', list: 'Listahan' };
const touch = matchMedia('(pointer:coarse)').matches;

let chats = [];
try { const saved = JSON.parse(localStorage.getItem(KEY)); if (Array.isArray(saved)) chats = saved.filter((c) => c?.id && Array.isArray(c.turns) && c.turns.length); } catch { /* nothing usable saved */ }
let now = chats[0] && Date.now() - chats[0].at < 12 * 3600e3 ? chats[0] : null;
let control = null; // while the AI is writing
let failed = null; // what to do again: { text, again }

function keep() {
  if (now?.turns.length) {
    now.at = Date.now();
    chats = [now, ...chats.filter((c) => c !== now)].slice(0, MOST_CHATS);
  }
  for (let list = chats; ; list = list.slice(0, -1)) {
    try { localStorage.setItem(KEY, JSON.stringify(list)); return; } catch { if (list.length < 2) return; } // full: the oldest go
  }
}

async function passwordReady() {
  if (sessionStorage.getItem(PASSWORD)) return true;
  const dialog = $('passwordDialog');
  return new Promise((resolve) => {
    dialog.returnValue = '';
    dialog.addEventListener('close', () => {
      const ok = dialog.returnValue === 'ok' && $('password').value !== '';
      if (ok) sessionStorage.setItem(PASSWORD, $('password').value);
      resolve(ok);
    }, { once: true });
    dialog.showModal();
  });
}
async function ask(path, body, signal) {
  const response = await fetch(path, { method: 'POST', signal, headers: { 'content-type': 'application/json', 'x-editor-password': encodeURIComponent(sessionStorage.getItem(PASSWORD) || '') }, body: JSON.stringify(body) }).catch((error) => {
    throw error.name === 'AbortError' ? error : new Error('Hindi maabot ang server. I-check ang internet.');
  });
  const answer = await response.json().catch(() => ({}));
  if (response.status === 401) { sessionStorage.removeItem(PASSWORD); $('password').value = ''; }
  if (!response.ok) throw new Error(answer.error || `Nagka-error ang server (${response.status}).`);
  return answer;
}

/* ---------- the conversation ---------- */

const wordsOf = (turn) => [turn.text, ...(turn.cards || []).map((c) => `[${c.kind}] ${c.title}\n${c.text}`)].filter(Boolean).join('\n\n');
const lengthOf = (text) => {
  const seconds = Math.max(5, Math.round(text.split(/\s+/).filter(Boolean).length / 2.3 / 5) * 5);
  return seconds < 60 ? `mga ${seconds} segundo` : `mga ${Math.floor(seconds / 60)} minuto${seconds % 60 ? ` at ${seconds % 60} segundo` : ''}`;
};
function key(text, className, task) {
  const b = Object.assign(make('button', className, text), { type: 'button' });
  b.addEventListener('click', () => task(b));
  return b;
}
async function copy(text, button) {
  const old = button.textContent;
  try { await navigator.clipboard.writeText(text); button.textContent = 'Nakopya'; } catch { button.textContent = 'Hindi makopya'; }
  setTimeout(() => { button.textContent = old; }, 1600);
}

function cardOf(card) {
  const box = make('article', `card ${card.kind}`);
  const words = make('p', 'card-text', card.text);
  const kind = make('small', '', card.kind === 'script' ? `Script, ${lengthOf(card.text)}` : NAMES[card.kind]);
  const say = make('p', 'card-say');
  say.setAttribute('role', 'status');
  const row = make('div', 'actions');
  box.append(kind);
  if (card.title) box.append(make('h3', '', card.title));
  box.append(words, row, say);
  const plain = () => [card.kind === 'script' ? '' : card.title, card.text].filter(Boolean).join('\n');
  if (card.kind === 'idea') {
    if (card.from) words.after(make('p', 'hint', card.from));
    row.append(key('Isulat ang script', 'to-script', () => send(`Isulat ang script para sa ideyang ito: ${[card.title, card.text].filter(Boolean).join('. ')}`)));
  }
  if (card.kind === 'script') {
    row.append(
      key('Gawing video', 'primary to-video', (b) => toVideo(card, b, say)),
      key('Basahin sa camera', 'to-camera', () => { sessionStorage.setItem('script-to-read', card.text); location.href = 'record.html'; }),
    );
  }
  row.append(key('Kopyahin', '', (b) => copy(plain(), b)));
  if (card.kind !== 'idea') {
    row.append(key('Ayusin', '', (b) => {
      const open = box.querySelector('textarea');
      if (!open) {
        const field = Object.assign(make('textarea'), { value: card.text, maxLength: 6000, rows: Math.min(16, Math.max(5, Math.ceil(card.text.length / 45))) });
        field.setAttribute('aria-label', card.title || NAMES[card.kind]);
        words.replaceWith(field);
        b.textContent = 'I-save';
        field.focus();
        return;
      }
      if (open.value.trim()) card.text = open.value.trim();
      words.textContent = card.text;
      if (card.kind === 'script') kind.textContent = `Script, ${lengthOf(card.text)}`;
      open.replaceWith(words);
      b.textContent = 'Ayusin';
      keep();
    }));
  }
  return box;
}
// The AI only adds the pictures; the words are the ones on the card. The node page makes the video of it.
async function toVideo(card, button, say) {
  if (button.disabled || !await passwordReady()) return;
  button.disabled = true;
  say.classList.remove('bad');
  say.textContent = 'Hinahati ang script sa mga eksena…';
  try {
    const { scenes } = await ask('/api/script', { scenes: card.text });
    const graph = EXAMPLES.ideya[1]();
    graph.nodes.find((n) => n.type === 'idea').values.topic = (card.title || card.text).slice(0, 500);
    await store.write('chatPlan', { ...graph, scenes });
    location.href = 'nodes.html#chat';
  } catch (error) { say.textContent = error.message; say.classList.add('bad'); }
  button.disabled = false;
}

function turnOf(turn, last) {
  const box = make('div', `turn ${turn.who}`);
  if (turn.text) box.append(make('p', 'words', turn.text));
  if (turn.cards?.length) {
    const cards = make('div', 'cards');
    cards.append(...turn.cards.map(cardOf));
    box.append(cards);
  }
  if (last && turn.next?.length && !control) {
    const next = make('div', 'next');
    next.append(...turn.next.map((n) => key(n, '', () => send(n))));
    box.append(next);
  }
  return box;
}
function show(jump = false) {
  const turns = now?.turns || [];
  document.body.classList.toggle('talking', turns.length > 0);
  $('hello').hidden = turns.length > 0;
  $('talk').hidden = !turns.length;
  $('talk').replaceChildren(...turns.map((t, i) => turnOf(t, i === turns.length - 1)));
  if (control) {
    const wait = make('div', 'turn ai');
    wait.append(make('p', 'words waiting', 'Nagsusulat ang AI…'));
    $('talk').append(wait);
  } else if (failed) {
    const oops = make('div', 'turn ai');
    oops.append(make('p', 'words bad', failed.text), key('Subukan ulit', '', () => failed.again()));
    $('talk').append(oops);
  }
  $('send').textContent = control ? 'Itigil' : 'Ipadala';
  $('send').classList.toggle('primary', !control);
  $('fresh').hidden = !turns.length;
  $('older').hidden = !chats.length;
  // The start of the answer, not its end: a long script is read from the top.
  if (jump) $('talk').lastElementChild?.scrollIntoView({ block: control ? 'end' : 'start' });
}

// work(signal) -> the turn of the AI
async function answer(work) {
  if (!await passwordReady()) { failed = { text: 'Kailangan ang password para makausap ang AI.', again: () => answer(work) }; show(true); return; }
  const chat = now;
  const mine = control = new AbortController();
  failed = null;
  show(true);
  try {
    const turn = await work(mine.signal);
    chat.turns.push(turn);
  } catch (error) {
    if (now === chat) failed = { text: error.name === 'AbortError' ? 'Itinigil mo ang pagsusulat.' : error.message, again: () => answer(work) };
  }
  if (control === mine) control = null;
  if (now !== chat) return; // another chat was opened meanwhile
  keep();
  show(true);
}
function say(text) {
  now ??= { id: `${Date.now()}`, at: Date.now(), name: text.replace(/\s+/g, ' ').slice(0, 60), turns: [] };
  now.turns.push({ who: 'me', text });
  keep();
}
const write = () => {
  const chat = now;
  return async (signal) => {
    const { reply, cards, next } = await ask('/api/script', { turns: chat.turns.slice(-24).map((t) => ({ role: t.who === 'me' ? 'user' : 'assistant', text: wordsOf(t) })), niche: String(readMine().niche || '').slice(0, 200) }, signal);
    return { who: 'ai', text: reply, cards, next };
  };
};
function send(given) {
  const text = given.trim();
  if (!text || control) return;
  // A message that got no answer is replaced, so that two of the user never stand next to each other.
  if (now?.turns.at(-1)?.who === 'me') now.turns.pop();
  say(text);
  answer(write());
}
function trending() {
  if (control) return;
  if (now?.turns.at(-1)?.who === 'me') now.turns.pop();
  say('Ano ang uso ngayon?');
  answer(async (signal) => {
    const { ideas } = await ask('/api/box', { action: 'trend', niche: String(readMine().niche || '').slice(0, 200), place: 'all', angle: '', to: 'tl' }, signal);
    return {
      who: 'ai', text: 'Galing ito sa Google Trends at Google News ngayon. Pumili ng gagawan ng script.',
      cards: ideas.map((i) => ({ kind: 'idea', title: '', text: `${i.topic} ${i.why}`.trim(), from: `Mula sa: ${i.from.title}${i.from.searches ? ` (${i.from.searches.toLocaleString('en')}+ na naghanap)` : ''}` })),
      next: [],
    };
  });
}

/* ---------- writing ---------- */

const field = $('say');
const grow = () => { field.style.height = 'auto'; field.style.height = `${Math.min(field.scrollHeight + 2, innerHeight * 0.34)}px`; };
field.addEventListener('input', grow);
field.addEventListener('keydown', (event) => {
  if (event.key !== 'Enter' || event.shiftKey || event.isComposing || touch) return; // on a phone Enter makes a new line
  event.preventDefault();
  $('write').requestSubmit();
});
$('write').addEventListener('submit', (event) => {
  event.preventDefault();
  if (control) return void control.abort();
  if (!field.value.trim()) return void field.focus();
  const text = field.value;
  field.value = '';
  grow();
  send(text);
});
for (const b of document.querySelectorAll('[data-say]')) {
  b.addEventListener('click', () => {
    field.value = b.dataset.say;
    grow();
    field.focus();
    field.setSelectionRange(field.value.length, field.value.length);
  });
}
$('trend').addEventListener('click', trending);

/* ---------- earlier chats ---------- */

function open(chat) {
  control?.abort();
  control = null;
  failed = null;
  now = chat;
  show();
  scrollTo(0, 0);
}
$('fresh').addEventListener('click', () => { open(null); field.focus(); });
$('older').addEventListener('click', () => {
  const list = () => $('chatList').replaceChildren(...chats.map((chat) => {
    const li = make('li');
    const go = key('', chat === now ? 'here' : '', () => { $('chatsDialog').close(); open(chat); });
    go.append(make('strong', '', chat.name), make('small', '', new Date(chat.at).toLocaleString('fil-PH', { dateStyle: 'medium', timeStyle: 'short' })));
    const gone = key('Burahin', '', () => {
      if (!confirm(`Burahin ang chat na "${chat.name}"?`)) return;
      chats = chats.filter((c) => c !== chat);
      if (chat === now) open(null);
      keep();
      list();
      show();
      if (!chats.length) $('chatsDialog').close();
    });
    gone.setAttribute('aria-label', `Burahin ang ${chat.name}`);
    li.append(go, gone);
    return li;
  }));
  list();
  $('chatsDialog').showModal();
});

show();
if (now) $('talk').lastElementChild?.scrollIntoView({ block: 'start' });
else if (!touch) field.focus();
