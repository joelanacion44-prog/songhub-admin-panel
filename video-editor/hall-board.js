// The office as a page to read, "Ngayon": what is being made, what waits for the owner, what each department does, and what was finished today. The room rests while it is open.
import { readLog } from './botlog.js';
import { TYPES } from './graph.js';
import { GROUPS } from './hall-plan.js';
import { reportOf, STAGES, stageOf } from './hall-work.js';
import { ASK } from './hall-zones.js';
import { key, make } from './pins.js';

const DAY = 24 * 3600e3; const own = (el) => { el.translate = false; return el; };
const long = (ms) => { const m = Math.max(0, Math.round(ms / 60e3)); return m < 60 ? `${m} min` : `${Math.floor(m / 60)} oras${m % 60 ? ` ${m % 60} min` : ''}`; };
const clock = (t) => new Date(t).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
// What a bot is doing or did last: { kind: 'now' | 'bad' | 'done' | '', text, n }. n: how much it finished in the last day. Pure, for the tests.
export function lineOf({ id, job, state, words_ }, log, now = Date.now()) {
  const mine = log.filter((e) => e.bot === id && now - (e.end || e.at) < DAY); const n = mine.filter((e) => e.state === 'done').length;
  if (state === 'working') return { kind: 'now', text: words_ || 'Gumagawa', n }; if (state === 'alert') return { kind: 'bad', text: words_ || 'May problema', n };
  const last = mine.find((e) => ['done', 'bad'].includes(e.state)); return last ? { kind: last.state, text: last.text, own: true, n } : { kind: '', text: words_ || job, n };
}
// What was done in each of the last 24 hours, the oldest first: [{ done, bad, at }]. Pure, for the tests.
export function hoursOf(log, now = Date.now()) { const out = Array.from({ length: 24 }, (_, i) => ({ done: 0, bad: 0, at: now - (23 - i) * 3600e3 })); for (const e of log) { const ago = Math.floor((now - (e.end || e.at)) / 3600e3); if (ago >= 0 && ago < 24 && (e.state === 'done' || e.state === 'bad')) out[23 - ago][e.state] += 1; } return out; }
// hall, stage: of the room; seats: its bots; face(id): the picture; work: of hall-work.js; order(text): sends an order; talk(id): opens the chat; choose(id).
export function createBoard({ hall, stage, seats, face, work, order, talk, open: opened = () => {} }) {
  const page = make('section', '', 'hall-board'); page.hidden = true; page.setAttribute('aria-label', 'Ngayon sa opisina'); for (const name of ['pointerdown', 'pointerup', 'pointermove', 'wheel']) page.addEventListener(name, (e) => e.stopPropagation(), { passive: true });
  const views = make('div', '', 'hall-view'); views.setAttribute('role', 'group'); views.setAttribute('aria-label', 'Paano ipapakita'); const [room, now] = [['Opisina', false], ['Ngayon', true]].map(([name, yes]) => key(name, () => show(yes))); views.append(room, now); stage.append(page);
  let on = false; let chosen = ''; let was = ''; let timer = 0;
  function show(yes) {
    on = yes; page.hidden = !on; hall.classList.toggle('boarding', on); room.setAttribute('aria-pressed', String(!on)); now.setAttribute('aria-pressed', String(on)); try { localStorage.setItem('office-view', on ? 'board' : 'room'); } catch { /* no storage */ }
    clearInterval(timer); if (on) { opened(); was = ''; draw(); page.scrollTop = 0; timer = setInterval(() => { if (!document.hidden) { work.count(); draw(); } }, 1500); }
  }
  const head = (text, more) => { const h = make('div', '', 'board-head'); h.append(make('h3', text)); if (more) h.append(more); return h; };
  function films(jobs) {
    const live = jobs.filter((j) => j.status === 'working'); const wait = jobs.filter((j) => j.status === 'waiting'); const box = make('section', '', 'board-films'); box.append(head('Ginagawa ngayon', Object.assign(make('a', 'Buksan ang 24/7'), { href: 'box.html' })));
    for (const j of live.slice(0, 3)) {
      const film = make('article'); const at = j.step ? stageOf(j.step) : ''; const order_ = STAGES.map(([id]) => id); const here = order_.indexOf(at); const top = make('div', '', 'film-top'); top.append(own(make('strong', String(j.name || 'video').replaceAll('-', ' '))), make('span', j.began ? long(Date.now() - j.began) : '')); film.append(top, make('p', j.step ? `Nasa ${TYPES[j.step]?.name || 'Nodes'}` : 'Ine-edit sa cloud'));
      if (here >= 0) { const ol = make('ol'); ol.append(...STAGES.map(([, name], i) => { const li = make('li', '', i < here ? 'done' : i === here ? 'now' : ''); li.append(make('i'), make('span', name)); if (i === here) li.setAttribute('aria-current', 'step'); return li; })); film.append(ol); } box.append(film);
    }
    const here = [...seats.values()].filter((s) => s.state === 'working'); if (!live.length) box.append(make('p', here.length ? `Gumagawa rito sa device mo: ${here.map((s) => s.title).join(', ')}` : 'Walang ginagawang video ngayon. Mag-utos sa ibaba, o pindutin ang Run bot office.', 'board-calm'));
    if (wait.length) { const p = make('p', `${wait.length} video ang nakapila`, 'board-wait'); box.append(p); } return box;
  }
  // The day as a row of bars, and what the bots do at this moment, line by line as in a terminal.
  function pulse(log) {
    const box = make('section', '', 'board-pulse'); const hours = hoursOf(log); const most = Math.max(1, ...hours.map((h) => h.done + h.bad)); const sum = hours.reduce((n, h) => n + h.done + h.bad, 0); const chart = make('div', '', 'pulse-bars'); chart.setAttribute('role', 'img'); chart.setAttribute('aria-label', `${sum} gawain sa huling 24 na oras`);
    for (const h of hours) { const bar = make('i', '', h.bad && !h.done ? 'bad' : h.done ? 'on' : ''); bar.style.setProperty('--bad', `${h.done + h.bad ? (h.bad / (h.done + h.bad)) * 100 : 0}%`); bar.style.setProperty('--v', `${h.done + h.bad ? Math.max(12, ((h.done + h.bad) / most) * 100) : 0}%`); bar.title = `${clock(h.at)}: ${h.done + h.bad}`; chart.append(bar); }
    const ends = make('div', '', 'pulse-ends'); ends.append(make('span', '24 oras na ang nakalipas'), make('span', 'ngayon')); const live = make('ol', '', 'pulse-lines'); const busy = [...seats.entries()].filter(([, s]) => ['working', 'alert'].includes(s.state));
    const line = (time, sign, name, text, kind, mine) => { const li = make('li', '', kind); li.append(make('time', time), make('b', sign), make('strong', name), mine ? own(make('span', text)) : make('span', text)); return li; };
    for (const [, s] of busy.slice(0, 5)) live.append(line(clock(Date.now()), s.state === 'alert' ? 'ERR' : 'RUN', s.title, s.words_ || 'Gumagawa', s.state === 'alert' ? 'bad' : 'now')); for (const e of log.filter((x) => ['done', 'bad'].includes(x.state)).slice(0, Math.max(0, 6 - live.childElementCount))) live.append(line(clock(e.end || e.at), e.state === 'bad' ? 'ERR' : 'OK', seats.get(e.bot)?.title || e.bot, e.text, e.state, true));
    if (!live.childElementCount) live.append(line(clock(Date.now()), 'OK', 'Opisina', 'Naghihintay ng utos', 'done')); box.append(head('Takbo ng opisina', key('Buksan ang Bot log', () => document.getElementById('toLog')?.click())), chart, ends, live); return box;
  }
  function teams(log) {
    const box = make('section', '', 'board-teams'); box.append(head('Mga departamento')); const grid = make('div', '', 'team-grid');
    for (const g of GROUPS) {
      const bots = g.bots.filter((id) => seats.has(id)); const lines = bots.map((id) => [id, lineOf(seats.get(id), log)]); const busy = lines.filter(([, l]) => l.kind === 'now').length; const done = lines.reduce((n, [, l]) => n + l.n, 0);
      const card = make('article', '', busy ? 'busy' : ''); card.style.setProperty('--tone', g.color); const top = make('div', '', 'team-top'); top.append(make('h4', g.name), make('span', busy ? `${busy} gumagawa` : done ? `${done} natapos` : 'Handa')); const ul = make('ul');
      for (const [id, l] of lines) {
        const s = seats.get(id); const li = make('li', '', l.kind); const b = key('', () => { chosen = chosen === id ? '' : id; was = ''; draw(); }); b.setAttribute('aria-expanded', String(chosen === id)); const words = make('span'); const say = make('small', l.text); if (l.own) own(say); words.append(make('strong', s.title), say); b.append(face(id), words, make('i', '', 'dot')); li.append(b);
        if (chosen === id) { const more = make('div', '', 'team-asks'); more.append(key('Kausapin', () => talk(id), 'primary'), ...(ASK[id] || []).map((t) => key(t, () => { chosen = ''; was = ''; order(id, t); draw(); }))); li.append(more); } ul.append(li);
      }
      card.append(top, ul); grid.append(card);
    }
    box.append(grid); return box;
  }
  function draw() {
    if (!on) return; const log = readLog(); const { jobs, autos } = work.state; const needs = work.count(); const busy = [...seats.values()].filter((s) => s.state === 'working').length; const cloud = jobs.filter((j) => j.status === 'working').length;
    const as = JSON.stringify([jobs.map((j) => [j.id, j.status, j.step, j.missed]), Math.floor(Date.now() / 60e3), needs.map((n) => n.text), log.slice(0, 8).map((e) => [e.id, e.state, e.text]), [...seats.values()].map((s) => [s.state, s.words_]), chosen, autos?.length]); if (as === was) return; was = as;
    const at = page.scrollTop; const active = page.contains(document.activeElement) ? [...page.querySelectorAll('button,a')].indexOf(document.activeElement) : -1; const top = make('div', '', 'board-top'); top.append(make('h2', busy || cloud ? `${Math.max(busy, cloud)} ang gumagawa ngayon` : needs.some((n) => n.bad) ? 'May kailangan kang tingnan' : 'Handa ang buong team'));
    const r = reportOf({ jobs, autos, log }); const nums = make('ul', '', 'board-nums'); for (const [n, name, bad] of [[r.made, 'natapos na video'], [r.posted, 'na-post'], [r.tasks, 'gawaing natapos'], [r.failed, 'hindi natuloy', r.failed > 0]]) { const li = make('li', '', bad ? 'bad' : ''); li.append(make('b', String(n)), make('span', name)); nums.append(li); } top.append(nums, make('p', 'Bilang sa huling 24 na oras.'));
    const out = [top]; if (needs.length) { const box = make('section', '', 'board-needs'); box.append(head('Kailangan ka rito')); const ul = make('ul'); ul.append(...needs.map((n) => { const li = make('li', '', n.bad ? 'bad' : ''); const p = make('p', n.text); if (n.own) p.append(' ', own(make('strong', n.own))); li.append(p, n.href ? Object.assign(make('a', n.do, 'button'), { href: n.href, ...(/^https/.test(n.href) && { target: '_blank', rel: 'noopener' }) }) : key(n.do, () => (n.meter ? document.querySelector('.ai-pill')?.click() : document.getElementById(n.click)?.click()))); return li; })); box.append(ul); out.push(box); }
    out.push(pulse(log), films(jobs), teams(log)); const past = log.filter((e) => ['done', 'bad'].includes(e.state) && Date.now() - (e.end || e.at) < DAY).slice(6, 14); if (past.length) { const box = make('section', '', 'board-past'); box.append(head('Mas nauna')); const ol = make('ol'); ol.append(...past.map((e) => { const li = make('li', '', e.state); li.append(make('time', clock(e.end || e.at)), make('strong', seats.get(e.bot)?.title || e.bot), own(make('span', e.text))); return li; })); box.append(ol); out.push(box); }
    page.replaceChildren(...out); page.scrollTop = at; if (active >= 0) page.querySelectorAll('button,a')[active]?.focus({ preventScroll: true });
  }
  show(!document.body.classList.contains('embedded') && localStorage.getItem('office-view') === 'board'); return { views, draw() { was = ''; draw(); }, isOn: () => on, close() { if (on) show(false); } };
}
