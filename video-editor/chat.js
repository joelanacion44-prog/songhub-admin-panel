// The AI chat: asks for ideas, scripts and the words of a post, and hands a script to the pages that make a video of it.
import { teachText } from './teach.js';
import { chatRows, createWishes, hookOf, postOf, postParts, saved, starOf } from './chat-more.js';
import { asText, bare, CHANGES, isRich, joined, lastVideo, readFile, rich, saveText, turnTo, withOlder } from './chat-text.js';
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
const field = $('say');
let starred = false; // the kept cards are shown instead of a chat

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

const wordsOf = (turn) => [turn.who === 'me' ? joined(turn, turn.wish ? `${turn.text}\n(${turn.wish})`.slice(0, 4000) : turn.text) : turn.text, ...(turn.cards || []).map((c) => `[${c.kind}] ${c.title}\n${c.text}`)].filter(Boolean).join('\n\n');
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

function cardOf(card, last) {
  const box = make('article', `card ${card.kind}`);
  const text = () => (card.kind === 'script' ? bare(card.text) : card.text); // what is read aloud has no signs
  const words = card.kind !== 'script' && isRich(card.text) ? rich(card.text, 'card-text') : make('p', 'card-text', text());
  words.translate = false; // written by the AI or the user, so the language of the site does not touch it
  const kind = make('small', '', card.kind === 'script' ? `Script, ${lengthOf(card.text)}` : NAMES[card.kind]);
  const say = make('p', 'card-say');
  say.setAttribute('role', 'status');
  const row = make('div', 'actions');
  const top = make('div', 'card-top');
  top.append(kind, starOf(card, side));
  box.append(top);
  if (card.title) box.append(Object.assign(make('h3', '', bare(card.title)), { translate: false }));
  const hook = () => hookOf(card.text, last && !control ? send : null);
  const parts = card.kind === 'post' && postParts(card);
  if (parts) words.hidden = true;
  box.append(words, ...(parts ? [postOf(parts, copy)] : []), ...(card.kind === 'script' ? [hook()] : []), row, say);
  const plain = () => bare([card.kind === 'script' ? '' : card.title, card.text].filter(Boolean).join('\n'));
  if (card.kind === 'idea') {
    if (card.from) words.after(make('p', 'hint', card.from));
    row.append(key('Isulat ang script', 'to-script', () => send(`Isulat ang script para sa ideyang ito: ${[card.title, card.text].filter(Boolean).join('. ')}`)));
  }
  if (card.kind === 'script') {
    row.append(
      key('Gawing video', 'primary to-video', (b) => toVideo(card, b, say)),
      key('Sa Google Flow', '', (b) => toVideo(card, b, say, true)),
      key('Basahin sa camera', 'to-camera', () => { sessionStorage.setItem('script-to-read', bare(card.text)); location.href = 'record.html'; }),
    );
  }
  row.append(key(parts ? 'Kopyahin lahat' : 'Kopyahin', '', (b) => copy(plain(), b)));
  if (card.kind === 'script' && last && !control) { const more = make('details', 'changes'); const list = make('div'); list.append(...CHANGES.map(([name, order]) => key(name, '', () => send(`${order} Ibigay ang buong script.`)))); more.append(make('summary', '', 'Baguhin ng AI'), list); say.before(more); }
  if (card.kind !== 'idea') {
    row.append(key('Ayusin', '', (b) => {
      const open = box.querySelector('textarea');
      if (!open) {
        const field = Object.assign(make('textarea'), { value: card.text, maxLength: 6000, rows: Math.min(16, Math.max(5, Math.ceil(card.text.length / 45))) });
        field.setAttribute('aria-label', card.title || NAMES[card.kind]);
        words.replaceWith(field);
        box.querySelector('.post-parts')?.remove();
        words.hidden = false;
        b.textContent = 'I-save';
        field.focus();
        return;
      }
      const kept = saved.has(card) && saved.list().filter((c) => c.text !== card.text || c.title !== card.title);
      if (open.value.trim()) card.text = open.value.trim();
      if (kept) saved.put([{ kind: card.kind, title: card.title, text: card.text }, ...kept]);
      words.replaceChildren(...(card.kind !== 'script' && isRich(card.text) ? rich(card.text).childNodes : [text()]));
      if (card.kind === 'script') kind.textContent = `Script, ${lengthOf(card.text)}`;
      open.replaceWith(words);
      box.querySelector('.hook-strip')?.replaceWith(hook());
      b.textContent = 'Ayusin';
      keep();
    }));
  }
  return box;
}
// The AI only adds the pictures; the words are the ones on the card. The node page makes the video of it.
async function toVideo(card, button, say, flow = false) { // flow: the owner makes the clips in Google Flow
  if (button.disabled || !await passwordReady()) return;
  button.disabled = true;
  say.classList.remove('bad');
  say.textContent = 'Hinahati ang script sa mga eksena…';
  try {
    const { scenes } = await ask('/api/script', { scenes: bare(card.text) });
    const graph = EXAMPLES[flow ? 'gflow' : 'ideya'][1]();
    graph.nodes.find((n) => n.type === 'idea').values.topic = (card.title || card.text).slice(0, 500);
    await store.write('chatPlan', { ...graph, scenes });
    location.href = 'nodes.html#chat';
  } catch (error) { say.textContent = error.message; say.classList.add('bad'); }
  button.disabled = false;
}

function turnOf(turn, last) {
  const box = make('div', `turn ${turn.who}`);
  if (turn.text) { const words = turn.who === 'ai' && isRich(turn.text) ? rich(turn.text, 'words') : make('p', 'words', turn.text); words.translate = turn.who === 'ai' && Boolean(turn.own); box.append(words); }
  if (turn.file) { const file = make('details', 'lakip'); const all = make('p', '', turn.file.text.slice(0, 1200)); all.translate = false; const name = make('b', '', turn.file.name); name.translate = false; const head = make('summary'); head.append(make('span', '', turn.file.video ? 'Sinabi sa video' : 'Teksto'), name); file.append(head, all); box.append(file); }
  if (turn.all?.length > 1 && !control) { const row = make('div', 'versions'); const to = (i) => () => { turnTo(turn, i); keep(); show(); }; const [a, b] = [key('‹', '', to(turn.at - 1)), key('›', '', to(turn.at + 1))]; a.setAttribute('aria-label', 'Naunang sagot'); b.setAttribute('aria-label', 'Kasunod na sagot'); a.disabled = !turn.at; b.disabled = turn.at === turn.all.length - 1; row.append(a, make('span', '', `Sagot ${turn.at + 1} ng ${turn.all.length}`), b); box.prepend(row); }
  if (turn.names?.length) { const tags = make('p', 'wished'); tags.append(...turn.names.map((n) => make('span', '', n))); box.append(tags); }
  if (turn.cards?.length) {
    const cards = make('div', `cards ${turn.cards[0].kind}s`);
    cards.append(...turn.cards.map((c) => cardOf(c, last)));
    box.append(cards);
  }
  if (last && !control && !starred) {
    const next = make('div', 'next');
    if (turn.who === 'ai') {
      if (turn.cards?.some((c) => c.kind === 'script') && !turn.cards.some((c) => c.kind === 'post')) next.append(key('Title, caption at hashtags', '', () => send('Gumawa ng title, caption at hashtags para sa script na ito.')));
      next.append(...(turn.next || []).map((n) => { const b = key(n, '', () => send(n)); b.translate = false; return b; }), key('Ibang sagot', 'again', again));
    }
    box.append(next);
  }
  return box;
}
// The same question once more, for another answer.
function again() {
  if (control || now?.turns.at(-1)?.who !== 'ai') return;
  const old = now.turns.pop();
  const back = now;
  answer(old.trend ? trends : write()).then(() => { if (!failed && !old.trend && back.turns.at(-1)?.who === 'ai') { back.turns.push(withOlder(back.turns.pop(), old)); keep(); if (now === back) show(true); } if (failed && back.turns.at(-1)?.who === 'me') { back.turns.push(old); keep(); if (now === back) show(true); } });
}
// The last question back in the field, to change it.
function rewrite() {
  if (control) return;
  while (now?.turns.length && now.turns.at(-1).who === 'ai') now.turns.pop();
  const last = now?.turns.pop();
  if (!last) return;
  failed = null;
  if (!now.turns.length) { chats = chats.filter((c) => c !== now); now = null; }
  keep();
  show();
  field.value = last.text;
  attach(last.file || null);
  grow();
  field.focus();
}
function show(jump = false) {
  const turns = starred ? [{ who: 'ai', own: true, text: saved.list().length ? 'Ito ang mga itinabi mo. Pindutin ang marka para alisin.' : 'Wala ka pang itinatabi. Pindutin ang marka sa itaas ng isang card para itabi ito.', cards: saved.list() }] : now?.turns || [];
  document.body.classList.toggle('talking', turns.length > 0);
  $('hello').hidden = turns.length > 0;
  $('talk').hidden = !turns.length;
  $('talk').replaceChildren(...turns.map((t, i) => turnOf(t, i === turns.length - 1)));
  const mine = [...$('talk').querySelectorAll('.turn.me')].at(-1);
  if (mine && !control && !starred) mine.append(key('Baguhin ang tanong', 'rewrite', rewrite));
  if (control) {
    const wait = make('div', 'turn ai');
    const words = make('p', 'words waiting', 'Nagsusulat ang AI…');
    const ghost = make('div', 'ghost');
    ghost.setAttribute('aria-hidden', 'true');
    ghost.append(make('i'), make('i'), make('i'), make('i'));
    wait.append(words, ghost);
    $('talk').append(wait);
  } else if (failed) {
    const oops = make('div', 'turn ai');
    oops.append(make('p', 'words bad', failed.text), key('Subukan ulit', '', () => failed.again()));
    $('talk').append(oops);
  }
  $('send').textContent = control ? 'Itigil' : 'Ipadala';
  $('send').classList.toggle('primary', !control);
  $('talkTop').hidden = !turns.length || starred; if (!$('talkTop').hidden && document.activeElement !== $('talkName')) $('talkName').value = now.name;
  $('fresh').hidden = !turns.length;
  $('older').hidden = !chats.length && !saved.list().length;
  { const keys = $('talkTop').hidden ? document.querySelector('.chat-keys') : $('talkTop'); if ($('fresh').parentElement !== keys) keys.append($('older'), $('fresh')); } // while a talk is open they stand beside its name
  side();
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
  starred = false;
  now ??= { id: `${Date.now()}`, at: Date.now(), name: text.replace(/\s+/g, ' ').slice(0, 60), turns: [] };
  now.turns.push({ who: 'me', text, ...(lakip && { file: lakip }), ...(wishes.words() && { wish: wishes.words(), names: wishes.names() }) });
  attach(null);
  keep();
}
const write = () => {
  const chat = now;
  return async (signal) => {
    const { reply, cards, next } = await ask('/api/script', { turns: chat.turns.slice(-24).map((t) => ({ role: t.who === 'me' ? 'user' : 'assistant', text: wordsOf(t) })), niche: String(readMine().niche || '').slice(0, 200), ...(teachText() && { teach: teachText() }) }, signal);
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
  answer(trends);
}
const trends = async (signal) => {
    const { ideas } = await ask('/api/box', { action: 'trend', niche: String(readMine().niche || '').slice(0, 200), place: 'all', angle: '', to: 'tl' }, signal);
    return {
      who: 'ai', own: true, trend: true, text: 'Galing ito sa Google Trends at Google News ngayon. Pumili ng gagawan ng script.',
      cards: ideas.map((i) => ({ kind: 'idea', title: '', text: `${i.topic} ${i.why}`.trim(), from: `Mula sa: ${i.from.title}${i.from.searches ? ` (${i.from.searches.toLocaleString('en')}+ na naghanap)` : ''}` })),
      next: [],
    };
};

/* ---------- writing ---------- */

/* something that goes along with the next question */
let lakip = null;
function attach(file) { lakip = file; $('lakip').hidden = !file; $('lakipName').textContent = file ? file.name : ''; $('lakipKind').textContent = file?.video ? 'Sinabi sa video' : 'Teksto'; $('lakipSay').textContent = ''; field.placeholder = file ? 'Ano ang gagawin dito?' : 'Isulat ang gusto mo'; }
const cannot = (text) => { $('lakip').hidden = false; $('lakipName').textContent = ''; $('lakipKind').textContent = ''; $('lakipSay').textContent = text; };
$('lakipOff').addEventListener('click', () => { attach(null); field.focus(); });
$('plusFile').addEventListener('click', () => { $('plus').hidePopover(); $('textFile').click(); });
$('textFile').addEventListener('change', async () => { const [file] = $('textFile').files; $('textFile').value = ''; if (!file) return; try { attach(await readFile(file)); field.focus(); } catch (error) { attach(null); cannot(error.message); } });
async function fromVideo() { if ($('plus').matches(':popover-open')) $('plus').hidePopover(); const file = await lastVideo(); if (file) { attach(file); field.focus(); } else cannot('Wala pang captions ang huling video mo. Lagyan muna ng captions sa Editor.'); }
for (const id of ['plusVideo', 'startVideo']) $(id).addEventListener('click', fromVideo);
document.addEventListener('dragover', (e) => { if (e.dataTransfer?.types.includes('Files')) e.preventDefault(); });
document.addEventListener('drop', async (e) => { const [file] = e.dataTransfer?.files || []; if (!file) return; e.preventDefault(); try { attach(await readFile(file)); field.focus(); } catch (error) { attach(null); cannot(error.message); } });
$('talkName').addEventListener('change', () => { const name = $('talkName').value.trim(); if (now && name) { now.name = name.slice(0, 60); keep(); } show(); });
$('talkName').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); $('talkName').blur(); } });
$('talkSave').addEventListener('click', () => { if (now) saveText(now.name, asText(now)); });
const wishes = createWishes($('wishes'));
// the field is above, with what goes along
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
  if (!field.value.trim() && !lakip) return void field.focus();
  const text = field.value.trim() || (lakip.video ? 'Gumawa ng title, caption at hashtags para sa video na ito.' : 'Ibuod ito, at bigyan mo ako ng 3 ideya ng video mula rito.');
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
for (const b of document.querySelectorAll('[data-try]')) b.addEventListener('click', () => { field.value = b.dataset.try; grow(); field.focus(); });
$('trend').addEventListener('click', trending);

/* ---------- earlier chats ---------- */

function open(chat) {
  control?.abort();
  control = null;
  failed = null;
  starred = false;
  now = chat;
  show();
  scrollTo(0, 0);
}
function gone(chat) {
  if (!confirm(`Burahin ang chat na "${chat.name}"?`)) return;
  chats = chats.filter((c) => c !== chat);
  if (chat === now) open(null);
  keep();
  show();
  if (!chats.length && $('chatsDialog').open) $('chatsDialog').close();
}
const pick = (chat) => { if ($('chatsDialog').open) $('chatsDialog').close(); open(chat); };
// The same list twice: beside the talk on a wide screen, and in a window on a phone.
function side() {
  const at = { chats, now: starred ? null : now, open: pick, gone };
  chatRows($('sideList'), $('sideFind').value, at);
  chatRows($('chatList'), $('chatFind').value, at);
  const many = saved.list().length;
  for (const b of [$('sideStars'), $('chatStars')]) { b.querySelector('b').textContent = many || ''; b.setAttribute('aria-pressed', String(starred)); }
}
for (const id of ['sideFind', 'chatFind']) $(id).addEventListener('input', side);
for (const id of ['sideStars', 'chatStars']) $(id).addEventListener('click', () => { open(null); starred = true; show(); if ($('chatsDialog').open) $('chatsDialog').close(); });
for (const id of ['fresh', 'sideFresh']) $(id).addEventListener('click', () => { open(null); if (!touch) field.focus(); });
$('older').addEventListener('click', () => { $('chatFind').value = ''; side(); $('chatsDialog').showModal(); });

show();
if (now) $('talk').lastElementChild?.scrollIntoView({ block: 'start' });
else if (!touch) field.focus();
