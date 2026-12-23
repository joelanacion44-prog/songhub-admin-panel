// The bot log in the office: what every bot did, how long it took and what went wrong.
import { robot } from './crew.js';
import { clearLog, onLog, readLog } from './botlog.js';

const STATES = { now: 'Gumagawa', wait: 'Nakapila', done: 'Tapos', bad: 'May problema', stop: 'Itinigil', say: '' };
const PAGE = { Nodes: 'nodes.html', 'Live editor': 'live.html', '24/7': 'box.html' };
const FEW = 12;
const $ = (id) => document.getElementById(id);
const make = (tag, text = '', className = '') => Object.assign(document.createElement(tag), { textContent: text, className });
const clock = (time, seconds = false) => new Date(time).toLocaleTimeString('fil-PH', { hour: 'numeric', minute: '2-digit', ...(seconds && { second: '2-digit' }) });
const dayOf = (time) => new Date(time).toDateString();
const lasting = (s) => (s < 1 ? '' : s < 60 ? `${s} seg` : s < 3600 ? `${Math.floor(s / 60)} min${s % 60 ? ` ${s % 60} seg` : ''}` : `${Math.floor(s / 3600)} oras ${Math.floor(s % 3600 / 60)} min`);
const secondsOf = (e) => (e.from === '24/7' ? 0 : e.state === 'now' ? Math.round((Date.now() - e.at) / 1000) : e.took || 0);
function dayName(time) {
  if (dayOf(time) === dayOf(Date.now())) return 'Ngayong araw';
  if (dayOf(time) === dayOf(Date.now() - 864e5)) return 'Kahapon';
  return new Date(time).toLocaleDateString('fil-PH', { weekday: 'long', month: 'long', day: 'numeric' });
}

// nameOf(bot); again(entry): the button of an entry as [words, action], or null; say(message, bad).
export function createLogbook({ nameOf, again, say }) {
  let cloud = []; // the videos of 24/7 are kept by the site, not by this browser
  let most = FEW;
  let shown = '';
  const opened = new Set();
  const all = () => [...readLog(), ...cloud].sort((a, b) => (b.state === 'now') - (a.state === 'now') || b.at - a.at);

  function row(entry) {
    const { id, bot, from, at, text, task, state, steps = [] } = entry;
    const li = make('li', '', state);
    const face = make('span', '', 'bot');
    face.innerHTML = robot(bot);
    const body = make('div');
    const head = make('p', '', 'who');
    head.append(make('strong', nameOf(bot)));
    if (STATES[state]) head.append(make('span', STATES[state], 'state'));
    body.append(head, make('p', text));
    if (task && !text.includes(task)) body.append(make('p', `Utos: ${task}`, 'task'));
    const facts = make('small', [clock(at), from !== 'Opisina' && from, lasting(secondsOf(entry))].filter(Boolean).join(' · '));
    if (state === 'now' && from !== '24/7') Object.assign(facts.dataset, { at, from });
    body.append(facts);
    if (steps.length) {
      const more = make('details');
      more.open = opened.has(id);
      more.addEventListener('toggle', () => { if (more.open) opened.add(id); else opened.delete(id); });
      const list = make('ol');
      list.append(...steps.map((s) => { const step = make('li'); step.append(make('time', clock(s.at, true)), ` ${s.text}`); return step; }));
      more.append(make('summary', `${steps.length} hakbang`), list);
      body.append(more);
    }
    li.append(face, body);
    const next = PAGE[from] && state === 'bad' ? [`Buksan ang ${from}`, () => { const link = Object.assign(make('a'), { href: PAGE[from] }); document.body.append(link); link.click(); link.remove(); }] : from === 'Opisina' ? again(entry) : null;
    if (next) {
      const button = Object.assign(make('button', next[0]), { type: 'button' });
      button.addEventListener('click', next[1]);
      li.append(button);
    }
    return li;
  }
  function chosen() {
    const bot = $('logBot').value;
    const state = $('logState').value;
    const words = $('logFind').value.trim().toLowerCase();
    return all().filter((e) => (!bot || e.bot === bot) && (!state || e.state === state || (state === 'now' && e.state === 'wait')) && (!words || `${nameOf(e.bot)} ${e.from} ${e.text} ${e.task || ''}`.toLowerCase().includes(words)));
  }
  function render() {
    const list = all();
    const today = list.filter((e) => dayOf(e.at) === dayOf(Date.now()));
    const sum = (state) => today.filter((e) => e.state === state).length;
    $('logDone').textContent = sum('done');
    $('logBad').textContent = sum('bad');
    $('logTime').textContent = lasting(today.reduce((s, e) => s + secondsOf(e), 0)) || '0';
    const sign = JSON.stringify([most, $('logBot').value, $('logState').value, $('logFind').value, dayOf(Date.now()), list.map((e) => [e.id, e.state, e.text, e.steps?.length])]);
    if (sign === shown) return;
    shown = sign;
    const bot = $('logBot').value;
    const counts = new Map();
    for (const e of list) counts.set(e.bot, (counts.get(e.bot) || 0) + 1);
    if (bot && !counts.has(bot)) counts.set(bot, 0);
    $('logBot').replaceChildren(new Option('Lahat ng bot', ''), ...[...counts].sort((a, b) => b[1] - a[1]).map(([id, n]) => new Option(`${nameOf(id)} (${n})`, id)));
    $('logBot').value = bot;
    const found = chosen();
    const days = new Map();
    for (const e of found.slice(0, most)) { const day = dayName(e.at); days.set(day, [...(days.get(day) || []), e]); }
    $('logList').replaceChildren(...[...days].flatMap(([day, entries]) => { const ol = make('ol'); ol.append(...entries.map(row)); return [make('h3', day), ol]; }));
    if (!found.length) $('logList').append(make('p', list.length ? 'Walang tumugma. Palitan ang bot, kalagayan o salita.' : 'Wala pang nagawa ang mga bot. Kapag may ginawa sila, dito mo makikita bawat hakbang.', 'hint'));
    $('logMore').hidden = found.length <= most;
    $('logMore').textContent = `Ipakita pa (${found.length - most})`;
    $('logSave').disabled = $('logClear').disabled = !list.length;
  }
  for (const id of ['logBot', 'logState']) $(id).addEventListener('change', () => { most = FEW; render(); });
  $('logFind').addEventListener('input', () => { most = FEW; render(); });
  $('logMore').addEventListener('click', () => { most += 30; render(); });
  $('logSave').addEventListener('click', () => {
    const lines = chosen().flatMap((e) => [
      `${new Date(e.at).toLocaleString('fil-PH')} | ${nameOf(e.bot)} | ${e.from} | ${STATES[e.state] || 'Balita'}${lasting(secondsOf(e)) ? ` | ${lasting(secondsOf(e))}` : ''} | ${e.text}`,
      ...(e.task ? [`    Utos: ${e.task}`] : []), ...(e.steps || []).map((s) => `    ${clock(s.at, true)} ${s.text}`)]);
    const link = Object.assign(make('a'), { href: URL.createObjectURL(new Blob([`\ufeff${lines.join('\r\n')}`], { type: 'text/plain' })), download: 'bot-log.txt' });
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 10000);
    say('Na-download ang bot log.');
  });
  $('logClear').addEventListener('click', () => { if (confirm('Burahin ang bot log sa device na ito? Hindi mabubura ang mga video at ang gawa ng mga bot.')) { clearLog(); say('Nabura na ang bot log.'); } });
  onLog(render);
  setInterval(() => {
    if (document.hidden) return;
    for (const facts of $('logList').querySelectorAll('small[data-at]')) facts.textContent = [clock(+facts.dataset.at), facts.dataset.from !== 'Opisina' && facts.dataset.from, lasting(Math.round((Date.now() - facts.dataset.at) / 1000))].filter(Boolean).join(' · ');
  }, 1000);
  setInterval(render, 30000); // a page that was closed no longer speaks
  render();
  return {
    all,
    row,
    cloud(jobs) { cloud = jobs; render(); },
    // Only this bot.
    only(bot) { $('logBot').append(new Option(nameOf(bot), bot)); $('logBot').value = bot; $('logState').value = ''; $('logFind').value = ''; most = FEW; render(); $('logbook').scrollIntoView({ block: 'start', behavior: 'smooth' }); },
  };
}
