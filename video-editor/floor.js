// The office: a building of six floors and a park, with a button on every robot. It only shows what is really happening:
// office.js says who is working, who has a task and who is done. The rooms are pictures (art/ho-<id>.webp); heads.js puts the furniture and the flying heads in them.
import { speak as aloud } from './bot-voice.js';
import { robot, toneOf } from './crew.js';
import { createHeads, HIGH, WIDE } from './heads.js';

const FLOORS = [ // from the top; bots: who has a desk there
  { id: 'f6', sign: '6F', name: 'Palaruan', high: 385, bots: [] },
  { id: 'f5', sign: '5F', name: 'Studio', high: 227, bots: ['broll', 'gen', 'music', 'sfx', 'export', 'repurpose'] },
  { id: 'f4', sign: '4F', name: 'Control room', high: 228, bots: ['seo', 'analysis', 'security', 'research', 'schedule', 'night'] },
  { id: 'f3', sign: '3F', name: 'Lab', high: 203, bots: ['it', 'revise', 'translate', 'comment', 'posting'] },
  { id: 'f2', art: 'f2b', sign: '2F', name: 'Opisina at kapihan', high: 217, bots: ['admin', 'manager', 'ads'] },
  { id: 'f1', art: 'f1b', sign: '1F', name: 'Editing at reception', high: 349, bots: ['caption', 'editor', 'edit', 'dm'] },
  { id: 'park', sign: 'Labas', name: 'Dito sila naglalaro kapag walang gawa', high: 566, bots: [] },
];
const STAYS = 25000; // ms before the owner after the last message
const wait = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });

// host: the bot that speaks to everybody, by way of the second one of chiefs. All are [id, name, job].
export function createOffice(root, host, chiefs, bots, pick) {
  const seats = new Map();
  const calm = matchMedia('(prefers-reduced-motion:reduce)');
  const scene = Object.assign(document.createElement('div'), { className: 'floors' });
  const lift = Object.assign(document.createElement('nav'), { className: 'lift' });
  lift.setAttribute('aria-label', 'Mga palapag');
  const pictures = [];
  let top = 0;
  const levels = FLOORS.map(({ id, art: floor = id, sign, name, high, bots: ids }, i) => {
    const level = Object.assign(document.createElement('div'), { className: 'pixels', innerHTML: `<img src="art/ho-${floor}-1400.webp" srcset="art/ho-${floor}-1400.webp 1400w, art/ho-${floor}.webp 2312w" sizes="max(1000px, 100vw)" width="${WIDE}" height="${high}" alt="" decoding="async"${i > 1 ? ' loading="lazy"' : ''}><p class="level"><b>${sign}</b> ${name}</p>` });
    Object.assign(level.style, { top: `${(top / HIGH) * 100}%`, height: `${(high / HIGH) * 100}%` });
    pictures.push({ el: level, top, high });
    top += high;
    const go = Object.assign(document.createElement('button'), { type: 'button', textContent: sign });
    go.addEventListener('click', () => level.scrollIntoView({ block: 'start', behavior: calm.matches || working() ? 'auto' : 'smooth' }));
    lift.append(go);
    scene.append(level);
    return { sign, name, go, ids };
  });
  for (const [id, title, job] of [host, ...chiefs, ...bots]) {
    const seat = Object.assign(document.createElement('button'), { type: 'button', className: 'seat', innerHTML: `<span class="head">${robot(id)}</span><canvas hidden></canvas><svg class="mark" viewBox="0 0 16 12" aria-hidden="true"><path d="M0 0h16v5h-3v3h-3v4H6V8H3V5H0z" fill="#0d0a1f"/><path d="M2 2h12v1.500h-3v3H9V10H7V6.500H5v-3H2z" fill="var(--sign)"/></svg><span class="bubble" aria-hidden="true"></span>` });
    seat.dataset.id = id;
    seat.style.setProperty('--tone', toneOf(id));
    seat.addEventListener('click', () => pick(id));
    seats.set(id, { seat, title, job, screen: seat.querySelector('canvas'), duty: false, say: seat.querySelector('.bubble'), state: null, words: '', speech: '' });
  }
  root.before(lift);
  root.replaceChildren(scene);
  // They move, unless the computer asks for calm or the owner stopped them.
  const chosen = localStorage.getItem('office-still');
  let still = chosen === null ? calm.matches : chosen === '1';
  const play = createHeads(scene, pictures, new Map([...seats].map(([id, s]) => [id, s.seat])), still, (id, text, ms, talk) => { speak(seats.get(id), text, ms); if (talk) aloud(id, text, { own: false, on: (on) => talks(id, on) }); });
  const talks = (id, on) => seats.get(id).seat.classList.toggle('talks', on);
  const rest = Object.assign(document.createElement('button'), { type: 'button', className: 'rest' });
  const label = () => { rest.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${still ? 'M7 4l13 8-13 8z' : 'M6 4h4v16H6zM14 4h4v16h-4z'}"/></svg>${still ? '<span>Pagalawin</span>' : ''}`; rest.title = still ? 'Pagalawin sila' : 'Ihinto ang galaw nila'; rest.setAttribute('aria-label', rest.title); };
  rest.addEventListener('click', () => { still = !still; localStorage.setItem('office-still', still ? '1' : '0'); play.still(still); label(); });
  label();
  lift.append(rest);
  // A phone shows a part of the picture; it starts in the middle.
  requestAnimationFrame(() => { root.scrollLeft = (scene.offsetWidth - root.clientWidth) / 2; });

  const LABEL = { working: 'gumagawa', todo: 'may gawain', ready: 'may natapos', alert: 'kailangan ka' };
  const working = () => [...seats.values()].some((s) => s.state === 'working');
  const quiet = (s) => { s.say.textContent = s.speech || (s.state === 'alert' ? s.words : ''); };
  // At the desk: with work, with work that waits, when the owner has just spoken to it, or when the owner wants it there.
  const sit = (s, id) => play.work(id, s.duty || ['working', 'todo', 'alert'].includes(s.state), s.state === 'working');
  const sitAll = () => { for (const [id, s] of seats) sit(s, id); };
  setInterval(sitAll, 10000);
  // The owner speaks to these bots: they come to their desks and answer. words: what they say, one after the other.
  function call(ids, words = ['Opo!', 'Sige po!', 'Nandito na!', 'Papunta na!']) {
    ids.filter((id) => seats.has(id)).forEach((id, i) => {
      const s = seats.get(id);
      play.call(id, performance.now() + STAYS); // they come and wait before the owner
      sit(s, id);
      if (words.length) setTimeout(() => speak(s, words[i % words.length], 2600), i * 70);
    });
  }
  // They stay at their desks until the owner lets them play. on = false: they may go right away.
  function duty(ids, on) {
    for (const id of ids) { const s = seats.get(id); if (s) { s.duty = on; if (!on) play.call(id, 0); } }
    sitAll();
    return [...seats].filter(([, s]) => s.duty).map(([id]) => id);
  }
  function set(id, state = '', words = '') {
    const s = seats.get(id);
    if (s.state === state && s.words === words) return; // most calls bring nothing new
    s.state = state;
    s.words = words;
    s.seat.className = `seat ${state}${s.seat.classList.contains('talks') ? ' talks' : ''}`;
    quiet(s);
    if (state !== 'working') s.screen.hidden = true;
    sit(s, id);
    s.seat.title = `${s.title}: ${words || s.job}`;
    s.seat.setAttribute('aria-label', [s.title, LABEL[state], words || s.job].filter(Boolean).join(', '));
    root.classList.toggle('busy', working());
    for (const { sign, name, go, ids } of levels) {
      const at = ids.filter((i) => seats.get(i).state === 'working').length;
      go.classList.toggle('busy', at > 0);
      go.setAttribute('aria-label', `${sign}, ${name}${at ? `, ${at} gumagawa` : ''}`);
    }
  }

  for (const id of seats.keys()) set(id);

  let near = false;
  new IntersectionObserver(([e]) => { near = e.isIntersecting; }).observe(root);

  async function speak(s, text, ms) {
    s.speech = text;
    quiet(s);
    await wait(ms);
    if (s.speech === text) s.speech = '';
    quiet(s);
  }
  let telling = 0;
  // The host says something to the second chief, who answers. With all, that one tells everybody.
  async function announce(text, reply, all = false) {
    const mine = ++telling;
    const [boss, chief] = [seats.get(host[0]), seats.get(chiefs[1][0])];
    const long = Math.min(7000, 2200 + text.length * 45);
    look(host[0]);
    speak(boss, text, long + 1500);
    await wait(long);
    if (mine !== telling) return;
    await speak(chief, reply, 1900);
    if (!all || mine !== telling) return;
    await speak(chief, text, long);
    if (mine === telling) for (const [i, [id]] of bots.entries()) setTimeout(() => speak(seats.get(id), ['Opo!', 'Sige po!', 'Noted!', 'Gagawin na!'][i % 4], 2000), i * 90);
  }

  // The work goes from one robot to another as a small tape.
  function pass(from, to, delay = 0) {
    if (calm.matches || !near || from === to) return;
    const box = scene.getBoundingClientRect();
    const at = (id) => { const r = seats.get(id).seat.getBoundingClientRect(); return `translate(${r.left - box.left + r.width / 2 - 16}px,${r.top - box.top - 10}px)`; };
    const tape = Object.assign(document.createElement('i'), { className: 'tape' });
    scene.append(tape);
    tape.animate([{ transform: at(from) }, { transform: at(to) }], { duration: 900, delay, fill: 'both', easing: 'steps(18)' }).finished.finally(() => tape.remove());
  }
  // Brings a robot into view.
  function look(id) {
    const [x, y] = play.place(id);
    const box = scene.getBoundingClientRect();
    const unit = box.width / WIDE;
    const [across, down] = [box.left + x * unit, box.top + y * unit];
    const behavior = calm.matches || working() ? 'auto' : 'smooth';
    if (down < 190 || down > innerHeight - 60) scrollBy({ top: down - innerHeight / 2, behavior });
    if (across < 40 || across > root.getBoundingClientRect().right - 40) root.scrollBy({ left: across - innerWidth / 2, behavior });
  }
  // Puts the picture that is being made on a small screen above a working robot.
  function show(id, picture) {
    const { screen, state } = seats.get(id);
    if (state !== 'working' || !picture?.width || !near) return;
    const scale = 176 / Math.max(picture.width, picture.height);
    const [w, h] = [Math.round(picture.width * scale), Math.round(picture.height * scale)];
    if (screen.width !== w || screen.height !== h) Object.assign(screen, { width: w, height: h });
    screen.hidden = false;
    screen.getContext('2d').drawImage(picture, 0, 0, w, h);
    play.screen(id, picture);
  }
  // An answer to the owner: the bot comes to the front, and its words are seen and heard.
  function tell(id, text) {
    const s = seats.get(id);
    if (!s) return;
    const plain = text.replace(/\s+/g, ' ').trim();
    const short = plain.length > 120 ? `${plain.slice(0, plain.lastIndexOf(' ', 117))}…` : plain;
    const ms = Math.max(2800, 1600 + short.length * 60);
    play.front(id, ms + 600);
    speak(s, short, ms);
    aloud(id, text, { on: (on) => { talks(id, on); if (on) { play.front(id, 9000); if (s.speech !== short) speak(s, short, ms); } else play.front(id, 500); } });
  }
  return { set, pass, look, show, announce, call, duty, tell, game: (kind) => play.play(kind), kind: play.kind, everybody: [...seats.keys()] };
}
