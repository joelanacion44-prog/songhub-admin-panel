// The log of the bots: one entry for each job, with its steps, its time and how it ended. The office, the node page and the live editor write in it, so it is complete also when no office is open.
const KEY = 'editor-bot-log';
const MOST = 300; // entries
const STEPS = 12; // for each entry
const GONE = 200000; // a page that has not spoken for so long was closed; a hidden page may speak once a minute
const LATE = 30 * 60000; // the words about a job may come after its end

// state: now, done, bad, stop (nobody knows the end), say (an announcement, not a job)
export function readLog() {
  let list = [];
  try { list = JSON.parse(localStorage.getItem(KEY)) || []; } catch { /* nothing usable */ }
  if (!Array.isArray(list)) return [];
  return list.map((e) => (e.state === 'now' && Date.now() - e.seen > GONE ? { ...e, state: 'stop', end: e.seen, text: `Naputol: ${e.text}` } : e));
}
let telling = false;
function writeLog(list) {
  try { localStorage.setItem(KEY, JSON.stringify(list.slice(0, MOST))); } catch { try { localStorage.setItem(KEY, JSON.stringify(list.slice(0, MOST / 4))); } catch { /* the storage is full; the work is more important than the log */ } }
  if (telling) return;
  telling = true;
  queueMicrotask(() => { telling = false; dispatchEvent(new Event('bot-log')); }); // later: who listens may write again
}
export const clearLog = () => writeLog(readLog().filter((e) => e.state === 'now'));
export function onLog(tell) {
  addEventListener('bot-log', tell);
  addEventListener('storage', (e) => { if (e.key === KEY || e.key === null) tell(); });
}
const short = (text, most = 300) => { const words = String(text ?? '').replace(/\s+/g, ' ').trim(); return words.length > most ? `${words.slice(0, most - 1)}…` : words; };
const after = (e) => (e.text && e.text !== 'Ginagawa…' ? [...e.steps, { at: e.stepAt || e.at, text: e.text }].slice(-STEPS) : e.steps); // the steps with the present one
const alike = (a, b) => a.replace(/\d+/g, '#') === b.replace(/\d+/g, '#'); // a counter is not a new step
let count = 0;

// from: the place that is written with the entry.
export function createLog(from) {
  const open = new Map(); // bot -> { id, text, told: its end is known }
  const change = (id, update) => writeLog(readLog().map((e) => (e.id === id ? { ...e, ...update(e) } : e)));
  const add = (entry) => {
    const id = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}-${count++}`;
    writeLog([{ id, from, at: Date.now(), seen: Date.now(), steps: [], ...entry, text: short(entry.text) }, ...readLog()]);
    return id;
  };
  const log = {
    // The bot is at work, with these words.
    work(bot, words) {
      const text = short(words, 160);
      const job = open.get(bot);
      if (!job) { open.set(bot, { id: add({ bot, text, state: 'now' }), text }); return; }
      if (job.told || !text || text === 'Ginagawa…' || alike(job.text, text)) return;
      job.text = text;
      change(job.id, (e) => ({ text, seen: Date.now(), steps: after(e), stepAt: Date.now() }));
    },
    // How it went. Without a job of this bot it is an entry of its own.
    end(bot, words, { state = 'done', task = '' } = {}) {
      const text = short(words);
      const job = open.get(bot);
      const own = readLog().find((e) => e.bot === bot && e.from === from);
      const id = job ? !job.told && job.id : own?.loose && Date.now() - own.end < LATE && own.id;
      if (!id) { add({ bot, text, state, end: Date.now(), took: 0, ...(task && { task: short(task) }) }); return; }
      if (job) job.told = true;
      change(id, (e) => {
        const end = job ? Date.now() : e.end;
        return { text, state, end, took: Math.round((end - e.at) / 1000), loose: false, ...(task && { task: short(task) }), steps: e.text === text ? e.steps : after(e) };
      });
    },
    // The bot has left its work.
    leave(bot) {
      const job = open.get(bot);
      open.delete(bot);
      if (job && !job.told) change(job.id, (e) => ({ text: e.text.replace(/…$/, ''), state: 'done', end: Date.now(), took: Math.round((Date.now() - e.at) / 1000), loose: true }));
    },
    say(bot, text, at = Date.now()) { add({ bot, text, state: 'say', at }); },
    // now: bot -> words, everybody who is at work here.
    watch(now) {
      for (const bot of [...open.keys()]) if (!now.has(bot)) log.leave(bot);
      for (const [bot, text] of now) log.work(bot, text);
    },
    // The whole run is over.
    close(problem = '') {
      for (const bot of [...open.keys()]) {
        if (problem && !open.get(bot).told) log.end(bot, problem, { state: /^Itinigil/.test(problem) ? 'stop' : 'bad' });
        log.leave(bot);
      }
    },
  };
  setInterval(() => { const ids = [...open.values()].filter((j) => !j.told).map((j) => j.id); if (ids.length) writeLog(readLog().map((e) => (ids.includes(e.id) ? { ...e, seen: Date.now() } : e))); }, 20000);
  addEventListener('pagehide', (e) => { if (!e.persisted) log.close('Itinigil: isinara ang page.'); });
  return log;
}
