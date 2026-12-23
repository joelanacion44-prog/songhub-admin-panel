// The office: a building of six floors and a park, with a button on every robot. It only shows what is really happening:
// office.js says who is working, who has a task and who is done. The rooms are pictures (art/go-<id>.webp); play.js puts the robots in them and moves them.
import { toneOf } from './crew.js';
import { createPlay } from './play.js';

const WIDE = 1156; // of every picture; all places are in its pixels
const FLOORS = [ // from the top; seats: bot -> [left, top, width, height] of the robot in the picture
  { id: 'f6', sign: '6F', name: 'Palaruan', high: 385, seats: { night: [200, 234, 76, 86], music: [474, 252, 86, 80], sfx: [862, 226, 50, 68] } },
  { id: 'f5', sign: '5F', name: 'Studio', high: 227, seats: { broll: [344, 103, 72, 112], gen: [568, 88, 84, 82], repurpose: [792, 111, 66, 106] } },
  { id: 'f4', sign: '4F', name: 'Control room', high: 228, seats: { seo: [416, 114, 90, 92], analysis: [559, 91, 102, 72], security: [796, 114, 74, 90] } },
  { id: 'f3', sign: '3F', name: 'Lab', high: 203, seats: { it: [214, 96, 66, 72], revise: [560, 92, 92, 90], posting: [1002, 85, 56, 78] } },
  { id: 'f2', sign: '2F', name: 'Opisina at kapihan', high: 217, seats: { admin: [192, 93, 66, 64], ads: [568, 89, 76, 72], manager: [680, 93, 68, 70], comment: [862, 107, 66, 70] } },
  { id: 'f1', sign: '1F', name: 'Editing at reception', high: 349, seats: { caption: [188, 88, 70, 64], editor: [310, 74, 58, 56], edit: [396, 80, 64, 54], dm: [828, 50, 84, 72], research: [193, 196, 56, 74], translate: [314, 176, 48, 66], export: [440, 190, 92, 94], schedule: [766, 190, 48, 68] } },
  { id: 'park', sign: 'Labas', name: 'Badminton, basketball, pool, ping-pong at soccer', high: 566, seats: {} }, // the robots here only play; all of them are in play.js
];
const wait = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });

// host: the bot that speaks to everybody, by way of the second one of chiefs. All are [id, name, job].
export function createOffice(root, host, chiefs, bots, pick) {
  const seats = new Map();
  const calm = matchMedia('(prefers-reduced-motion:reduce)');
  const people = new Map([host, ...chiefs, ...bots].map((p) => [p[0], p]));
  const scene = Object.assign(document.createElement('div'), { className: 'floors' });
  const lift = Object.assign(document.createElement('nav'), { className: 'lift' });
  lift.setAttribute('aria-label', 'Mga palapag');
  const pictures = {};
  const levels = FLOORS.map(({ id: floor, sign, name, high, seats: places }, i) => {
    const level = Object.assign(document.createElement('div'), { className: 'pixels', innerHTML: `<img src="art/go-${floor}-1400.webp" srcset="art/go-${floor}-1400.webp 1400w, art/go-${floor}.webp 2312w" sizes="max(1000px, 100vw)" width="${WIDE}" height="${high}" alt="" decoding="async"${i > 1 ? ' loading="lazy"' : ''}><p class="level"><b>${sign}</b> ${name}</p>` });
    Object.assign(level.dataset, { floor, high });
    pictures[floor] = level;
    for (const [id, [x, y, w, h]] of Object.entries(places)) {
      const [, title, job] = people.get(id);
      const seat = Object.assign(document.createElement('button'), { type: 'button', className: 'seat', innerHTML: '<canvas hidden></canvas><svg class="mark" viewBox="0 0 16 12" aria-hidden="true"><path d="M0 0h16v5h-3v3h-3v4H6V8H3V5H0z" fill="#0d0a1f"/><path d="M2 2h12v1.500h-3v3H9V10H7V6.500H5v-3H2z" fill="var(--sign)"/></svg><span class="bubble" aria-hidden="true"></span>' });
      Object.assign(seat.dataset, { id, y, h });
      Object.assign(seat.style, { left: `${x / WIDE * 100}%`, top: `${y / high * 100}%`, width: `${w / WIDE * 100}%`, height: `${h / high * 100}%`, zIndex: y + h });
      seat.style.setProperty('--tone', toneOf(id));
      seat.addEventListener('click', () => pick(id));
      seats.set(id, { seat, title, job, screen: seat.querySelector('canvas'), say: seat.querySelector('.bubble'), state: null, words: '', speech: '' });
      level.append(seat);
    }
    const go = Object.assign(document.createElement('button'), { type: 'button', textContent: sign });
    go.addEventListener('click', () => level.scrollIntoView({ block: 'start', behavior: calm.matches || working() ? 'auto' : 'smooth' }));
    lift.append(go);
    scene.append(level);
    return { sign, name, go, ids: Object.keys(places) };
  });
  root.before(lift);
  root.replaceChildren(scene);
  // They move, unless the computer asks for calm or the owner stopped them.
  const chosen = localStorage.getItem('office-still');
  let still = chosen === null ? calm.matches : chosen === '1';
  const play = createPlay(scene, pictures, new Map([...seats].map(([id, s]) => [id, s.seat])), still);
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
  function set(id, state = '', words = '') {
    const s = seats.get(id);
    if (s.state === state && s.words === words) return; // most calls bring nothing new
    s.state = state;
    s.words = words;
    s.seat.className = `seat ${state}`;
    quiet(s);
    if (state !== 'working') s.screen.hidden = true;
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
    const { top, bottom, left, right } = seats.get(id).seat.getBoundingClientRect();
    if (top < 60 || bottom > innerHeight || left < 0 || right > innerWidth) seats.get(id).seat.scrollIntoView({ block: 'center', inline: 'center', behavior: calm.matches || working() ? 'auto' : 'smooth' });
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
  }
  return { set, pass, look, show, announce };
}
