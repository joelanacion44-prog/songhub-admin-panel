// The Inbox as a desk: who wrote at the left, the whole conversation at the right, and what the bot may know.
import { key, make } from './pins.js';

const $ = (id) => document.getElementById(id);
export const PLACES = { facebook: 'Facebook', messenger: 'Messenger', youtube: 'YouTube' };
const KIND = { facebook: 'Mga comment', messenger: 'Mga chat', youtube: 'Mga comment' };
const GROUPS = { wait: ['wait', 'unsure', 'sending'], sent: ['sent', 'done'], other: ['spam', 'skip'] };
const NAMES = { wait: 'Naghihintay', sent: 'Nasagot', other: 'Spam at nilaktawan' };
const NOTHING = { wait: 'Walang naghihintay na sagot.', sent: 'Wala pang nasagot.', other: 'Walang spam o nilaktawan.' };
const QUICK = ['Salamat po!', 'Mag-message po kayo sa amin para maasikaso agad.', 'Tinitingnan ko pa po, babalikan ko kayo agad.', 'Pasensya na po sa abala.'];
const OK = 'Hinihintay ang OK mo.';
const drawn = (d) => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('d', d); s.append(p); return s; };
const SIGNS = { facebook: 'M14 21v-8h3l.5-3.500H14V7.500c0-1 .4-1.700 1.800-1.700H17.500V3H15c-3 0-4.500 1.700-4.500 4.300v2.200H8V13h2.500v8', messenger: 'M12 3.500c-5 0-9 3.600-9 8.200 0 2.500 1.200 4.700 3.200 6.200V21l2.900-1.600c.9.300 1.900.4 2.900.4 5 0 9-3.600 9-8.100S17 3.500 12 3.500zM7.500 13.500l3.200-3.300 2.500 2 3.300-2', youtube: 'M3 8.500c.2-1.700 1-2.500 2.700-2.700 4-.4 8.600-.4 12.600 0 1.700.2 2.500 1 2.700 2.700.3 2.300.3 4.700 0 7-.2 1.700-1 2.500-2.700 2.700-4 .4-8.600.4-12.600 0-1.700-.2-2.500-1-2.700-2.700-.3-2.300-.3-4.700 0-7zM10 9v6l5-3z' };
export const ago = (at) => { const m = Math.max(1, Math.round((Date.now() - at) / 60e3)); return m < 60 ? `${m} min` : m < 1440 ? `${Math.round(m / 60)} oras` : `${Math.round(m / 1440)} araw`; };
const plain = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const mine = (el) => { el.translate = false; return el; }; // what people wrote is never translated
const face = (item) => { const f = mine(make('span', (item.who || '?').replace(/^@/, '').trim().split(/\s+/).slice(0, 2).map((w) => [...w][0] || '').join('').toUpperCase() || '?', `in-face is-${item.way}`)); f.setAttribute('aria-hidden', 'true'); return f; };
// Those that the owner wants to see now. Pure, for the tests.
export const listed = (items, { show, way = '', find = '' }) => { const wish = plain(find).split(/\s+/).filter(Boolean); return items.filter((i) => GROUPS[show].includes(i.state) && (!way || i.way === way) && wish.every((w) => plain(`${i.who} ${i.text} ${i.about || ''} ${i.reply || ''}`).includes(w))); };
// What a stranger asked and the owner answered, as one line of what the bot knows; empty when it no longer fits.
export const learned = (facts, question, answer) => { const one = (t, n) => String(t).replace(/\s+/g, ' ').trim().slice(0, n); const line = `Tanong: ${one(question, 200)} Sagot: ${one(answer, 500)}`; const next = [facts.trim(), line].filter(Boolean).join('\n'); return next.length <= 4000 ? next : ''; };

// ask(values): the server; state(): what it has; again(): fetches it anew; tell(text, bad).
export function createDesk({ ask, state, again, tell }) {
  let show = 'wait'; let way = ''; let open = ''; let drawnAs = ''; let busy = false; const typed = new Map();
  const panel = make('section'); panel.id = 'letter'; panel.setAttribute('aria-label', 'Ang usapan'); $('messages').append(panel);
  const find = Object.assign(make('input'), { type: 'search', id: 'inFind', placeholder: 'Hanapin ang pangalan o salita', autocomplete: 'off' }); find.setAttribute('aria-label', 'Hanapin sa mga mensahe');
  const from = make('select'); from.id = 'inWay'; from.setAttribute('aria-label', 'Saan galing'); from.append(new Option('Lahat', ''), ...Object.entries(PLACES).map(([id, name]) => new Option(name, id))); const bar = make('div', '', 'in-find'); bar.append(find, from); $('messages').querySelector('.filters').after(bar);
  find.addEventListener('input', () => draw()); from.addEventListener('change', () => { way = from.value; draw(); });
  for (const b of document.querySelectorAll('[data-show]')) b.addEventListener('click', () => { show = b.dataset.show; open = ''; drawnAs = ''; close(); draw(); });
  const wide = matchMedia('(min-width:900px)'); wide.addEventListener('change', () => draw());
  const close = () => { document.body.classList.remove('reading'); };
  const now = () => listed(state().items, { show, way, find: find.value });

  async function act(item, values, said, after = () => {}) {
    if (busy) return; busy = true; for (const b of panel.querySelectorAll('button')) b.disabled = true;
    const before = now(); const next = before[before.findIndex((i) => i.id === item.id) + 1] || before.find((i) => i.id !== item.id);
    try { tell(values.action === 'replySend' ? 'Ipinapadala…' : ''); await ask(values); typed.delete(item.id); await after(); tell(said); if (wide.matches && next) open = next.id; else { open = ''; close(); } } catch (error) { tell(''); const line = panel.querySelector('.sent-bad') || make('p', '', 'why trap sent-bad'); line.setAttribute('role', 'alert'); line.textContent = error.message; panel.querySelector('.open-write')?.prepend(line); }
    busy = false; const failed = panel.querySelector('.sent-bad')?.textContent; drawnAs = failed ? drawnAs : ''; await again().catch((error) => tell(error.message, true)); for (const b of panel.querySelectorAll('button')) b.disabled = false;
  }
  function write(item) {
    const box = make('div', '', 'open-write'); const trap = /phishing|scam/i.test(item.hold || ''); if (item.hold && item.hold !== OK) box.append(make('p', item.hold, `why${trap ? ' trap' : ''}`));
    const text = mine(Object.assign(make('textarea'), { value: typed.get(item.id) ?? item.reply ?? '', rows: 3, maxLength: 1500, placeholder: 'Isulat ang sagot mo' })); text.setAttribute('aria-label', `Sagot kay ${item.who}`);
    const put = (t) => { text.value = t; typed.set(item.id, t); text.focus(); }; const quick = make('div', '', 'open-quick'); if (item.reply) quick.append(key('Sulat ng AI', () => put(item.reply))); quick.append(...QUICK.map((q) => key(q, () => put(text.value.trim() && text.value !== item.reply ? `${text.value.trim()} ${q}` : q))));
    const knows = Boolean(item.text) && item.hold && item.hold !== OK && !trap && item.way !== 'x' && /impormasyon|nakakaalam|numero|presyo|link/i.test(item.hold); const keep = make('label', '', 'open-keep'); const tick = Object.assign(make('input'), { type: 'checkbox' }); keep.append(tick, make('span', 'Tandaan ang sagot na ito, para siya na ang sumagot sa susunod'));
    const send = key('Ipadala', () => { const reply = text.value.trim(); if (!reply) { tell('Isulat muna ang sagot.', true); text.focus(); return; } act(item, { action: 'replySend', id: item.id, text: reply }, `Naipadala kay ${item.who}.`, async () => { if (!knows || !tick.checked) return; const facts = learned(state().facts || '', item.text, reply); if (!facts) throw new Error('Naipadala na, pero puno na ang impormasyon ng bot. Bawasan muna ito sa Paano sasagot.'); await ask({ action: 'replySave', facts }); $('facts').value = facts; }); }, 'primary');
    text.addEventListener('input', () => typed.set(item.id, text.value)); text.addEventListener('keydown', (e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); send.click(); } });
    const row = make('div', '', 'open-do'); row.append(send, key('Laktawan', () => act(item, { action: 'replySkip', id: item.id }, 'Nilaktawan.'))); box.append(quick, text, ...(knows ? [keep] : []), row); return box;
  }
  function conversation(item) {
    const head = make('div', '', 'open-head'); const back = key('', () => { close(); open = ''; drawnAs = ''; draw(); }); back.id = 'openBack'; back.setAttribute('aria-label', 'Bumalik sa listahan'); back.append(drawn('M15 5l-7 7 7 7'));
    const who = make('div'); const about = make('p'); about.append(make('span', PLACES[item.way]), ', ', make('span', `${ago(item.at)} na`)); who.append(mine(make('h3', item.who || 'Walang pangalan')), about); head.append(back, face(item), who); if (item.link && /^https:\/\/([\w-]+\.)*(facebook|youtube)\.com\//.test(item.link)) head.append(Object.assign(make('a', 'Buksan sa app', 'button'), { href: item.link, target: '_blank', rel: 'noopener' }));
    const talk = make('div', '', 'open-talk'); if (item.about) { const post = make('p', '', 'post'); post.append(make('span', 'Sa post:'), ' ', mine(make('b', item.about))); talk.append(post); }
    for (const b of item.before || []) talk.append(mine(make('p', b.text, `balloon old${b.me ? ' me' : ''}`))); talk.append(item.text ? mine(make('p', item.text, 'balloon')) : make('p', '(larawan, sticker o boses)', 'balloon'));
    if (item.state !== 'wait') { if (item.reply && item.state !== 'skip' && item.state !== 'spam') talk.append(mine(make('p', item.reply, 'balloon me'))); talk.append(make('p', { sent: item.auto ? 'Kusang sinagot ng bot' : 'Ikaw ang nagpadala', done: item.why || 'Nasagot na', spam: `Spam${item.why ? `: ${item.why}` : ''}`, skip: 'Nilaktawan', sending: 'Ipinapadala pa…', unsure: item.why || 'Hindi sigurado kung naipadala. Tingnan sa app.' }[item.state], `told${item.state === 'unsure' ? ' bad' : ''}`)); }
    const all = [head, talk]; if (item.state === 'wait') all.push(write(item)); else if (['unsure', 'skip', 'spam'].includes(item.state)) { const box = make('div', '', 'open-write'); const row = make('div', '', 'open-do'); row.append(item.state === 'unsure' ? key('Natingnan ko na', () => act(item, { action: 'replySkip', id: item.id }, '')) : key('Ibalik sa Naghihintay', () => act(item, { action: 'replyBack', id: item.id }, 'Ibinalik sa Naghihintay.'))); box.append(row); all.push(box); }
    return all;
  }
  function row(item) {
    const li = make('li'); li.dataset.id = item.id; const b = key('', () => { open = item.id; if (!wide.matches) document.body.classList.add('reading'); draw(); if (!wide.matches) $('openBack')?.focus(); }, 'in-row'); if (item.id === open) b.setAttribute('aria-current', 'true');
    const last = mine(make('span', item.text || '(larawan, sticker o boses)', 'bit')); b.append(face(item), mine(make('strong', item.who || 'Walang pangalan')), make('time', ago(item.at)), last); if (item.state === 'wait') { const trap = /phishing|scam/i.test(item.hold || ''); const flag = make('span', '', `flag${trap ? ' trap' : item.reply ? '' : ' need'}`); flag.setAttribute('role', 'img'); flag.setAttribute('aria-label', trap ? 'Mag-ingat' : item.reply ? 'May nakahandang sagot' : 'Ikaw ang sasagot'); flag.title = flag.getAttribute('aria-label'); b.append(flag); } li.append(b); return li;
  }
  function ways() {
    const s = state(); $('ways').replaceChildren(...Object.keys(PLACES).map((id) => { const li = make('li'); const f = make('span', '', `in-face is-${id}`); f.append(drawn(SIGNS[id])); const n = s.items.filter((i) => i.way === id && i.state === 'wait').length; const words = make('div'); const mode = s.modes[id]; words.append(make('strong', `${PLACES[id]}`), make('small', !s.ways.includes(id) ? 'Hindi pa nakakonekta' : s.stop && mode !== 'off' ? 'Nakatigil' : { off: 'Naka-off', ask: 'Hinihintay ang OK mo', auto: 'Kusang sumasagot' }[mode])); const count = make('b', n ? String(n) : ''); if (n) count.setAttribute('aria-label', `${n} naghihintay`); li.append(f, words, count); li.title = KIND[id]; return li; }));
  }
  function draw() {
    const s = state(); if (!s) return; ways(); const count = (group) => s.items.filter((i) => GROUPS[group].includes(i.state)).length;
    for (const b of document.querySelectorAll('[data-show]')) { b.setAttribute('aria-pressed', String(b.dataset.show === show)); b.textContent = `${NAMES[b.dataset.show]} ${count(b.dataset.show)}`; }
    const list = now(); if (open && !s.items.some((i) => i.id === open)) { open = ''; close(); } if (wide.matches && !list.some((i) => i.id === open)) open = list[0]?.id || ''; const top = $('list').scrollTop; const at = document.activeElement?.closest?.('#list li')?.dataset.id; $('list').replaceChildren(...list.map(row)); $('list').scrollTop = top; if (at) $('list').querySelector(`[data-id="${CSS.escape(at)}"] button`)?.focus();
    const on = Object.values(s.modes).some((m) => m !== 'off'); $('nothing').textContent = list.length ? '' : count(show) ? 'Walang tumugma sa hanap mo.' : !on ? 'Naka-off pa ang bot. Pumili sa “Paano sasagot” at i-save.' : NOTHING[show];
    // The one that is open stays as it is while the owner writes in it.
    const item = s.items.find((i) => i.id === open); const as = item ? `${item.id}|${item.state}|${item.reply}|${item.hold}` : 'none'; if (as === drawnAs || (item && document.activeElement?.closest('#letter textarea') && drawnAs.startsWith(`${item.id}|wait`) && item.state === 'wait')) return; drawnAs = as;
    if (item) { panel.replaceChildren(...conversation(item)); return; } const none = make('div', '', 'open-none'); none.append(make('strong', show === 'wait' && !count('wait') ? 'Sagot na ang lahat' : 'Pumili ng mensahe'), make('span', show === 'wait' && !count('wait') ? 'Lalabas dito ang bagong comment at chat.' : 'Mababasa mo rito ang buong usapan.')); panel.replaceChildren(none);
  }
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && document.body.classList.contains('reading')) $('openBack')?.click(); });
  return { draw };
}

// Three pages in one: the messages, how the bot answers, and posting.
export function createTabs() {
  const parts = { messages: $('messages'), rules: $('rules'), posting: $('posting') }; const go = (id, move = false) => { for (const [k, el] of Object.entries(parts)) el.classList.toggle('off', k !== id); for (const b of document.querySelectorAll('[data-part]')) b.setAttribute('aria-pressed', String(b.dataset.part === id)); if (move) $('inTabs').scrollIntoView({ block: 'start' }); };
  const of = () => { const id = location.hash.slice(1); return Object.hasOwn(parts, id) ? id : 'messages'; };
  for (const b of document.querySelectorAll('[data-part]')) b.addEventListener('click', () => { history.replaceState(null, '', b.dataset.part === 'messages' ? location.pathname : `#${b.dataset.part}`); go(b.dataset.part); }); addEventListener('hashchange', () => go(of(), true)); go(of()); return go;
}

// Each place has three plain choices instead of a list that has to be opened first.
export function createChoices() {
  const all = [...document.querySelectorAll('select[data-way]')].map((select) => { const set = make('fieldset', '', 'way-pick'); set.append(make('legend', select.closest('label').firstChild.textContent.trim())); const boxes = [...select.options].map((o) => { const l = make('label'); const r = Object.assign(make('input'), { type: 'radio', name: `way-${select.dataset.way}`, value: o.value }); r.addEventListener('change', () => { select.value = o.value; }); l.append(r, make('span', o.textContent)); set.append(l); return r; }); select.closest('label').after(set); return () => { for (const r of boxes) r.checked = r.value === select.value; }; });
  return () => { for (const one of all) one(); };
}
export const KNOW = [['Presyo', /₱|\bphp\b|presyo|magkano|libre|piso/i], ['Oras', /\b(am|pm)\b|oras|bukas|sarado|lunes|linggo/i], ['Lugar', /lugar|address|street|brgy|barangay|city|online lang/i], ['Paano mag-order', /order|book|mag-?message|form/i], ['Bayad', /gcash|maya|bank|cash|bayad/i], ['Gaano katagal', /\b\d+\s*(araw|oras|linggo|day)|matapos|deliver/i]];
// What people ask most, and whether the bot can answer it.
export function createKnow() {
  const row = make('div', '', 'know-chips'); $('facts').closest('label').after(row); const draw = () => row.replaceChildren(...KNOW.map(([name, has]) => { const there = has.test($('facts').value); const b = key(name, () => { const el = $('facts'); if (!there) { el.value = `${el.value.trimEnd()}${el.value.trim() ? '\n' : ''}${b.textContent}: `; draw(); } el.focus(); el.setSelectionRange(el.value.length, el.value.length); }, there ? 'has' : ''); b.title = there ? 'Nasa impormasyon na' : 'Idagdag sa impormasyon'; return b; })); $('facts').addEventListener('input', draw); return draw;
}
