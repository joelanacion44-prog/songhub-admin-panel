// The office: one picture in pixels (art/px-office.webp), with a button on every robot. It only shows what is really happening:
// office.js says who is working, who has a task and who is done. The robots with a desk are part of the picture; the others stand in it.
// Nothing here moves by itself while somebody works, so that the computer has its hands free for the video.
import { toneOf } from './crew.js';

const [WIDE, HIGH] = [941, 1672]; // the size of the picture; all places are in its pixels
const DRAWN = { // bot -> [left, top, width, height] of the robot in the picture
  admin: [240, 246, 110, 120], comment: [596, 258, 108, 110], manager: [778, 272, 100, 112], editor: [340, 600, 108, 122], sfx: [798, 616, 110, 114],
  edit: [546, 728, 108, 120], gen: [158, 790, 114, 138], research: [297, 915, 118, 146], caption: [682, 840, 104, 118], translate: [789, 822, 104, 118],
  it: [143, 1336, 150, 156], analysis: [466, 1292, 114, 134], dm: [637, 1294, 114, 136],
};
const STANDING = { // bot -> [middle, feet, where it walks to when there is nothing to do]
  seo: [118, 458], posting: [500, 474, 44, -12], schedule: [556, 706, -52, -8], revise: [322, 884], export: [446, 1034], broll: [172, 1122, 52, 10],
  music: [488, 1254, -14, -76], repurpose: [420, 1606, 0, 34], ads: [566, 1636, 44, -4], security: [212, 1630, 72, -22], night: [852, 1494],
};
const [TALL, SLIM] = [144, 118]; // a standing robot
const wait = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });

// host: the bot that speaks to everybody, by way of the second one of chiefs. All are [id, name, job].
export function createOffice(root, host, chiefs, bots, pick) {
  const seats = new Map();
  const calm = matchMedia('(prefers-reduced-motion:reduce)');
  const scene = Object.assign(document.createElement('div'), { className: 'pixels', innerHTML: '<img src="art/px-office.webp" width="941" height="1672" alt="" decoding="async">' });
  for (const [id, title, job] of [host, ...chiefs, ...bots]) {
    const stands = STANDING[id];
    const [x, y, w, h] = DRAWN[id] || [stands[0] - SLIM / 2, stands[1] - TALL, SLIM, TALL];
    const seat = Object.assign(document.createElement('button'), { type: 'button', className: 'seat', innerHTML: `${stands ? `<img class="figure" src="art/px-${id}.webp" width="118" height="144" alt="" decoding="async">` : ''}<canvas hidden></canvas><svg class="mark" viewBox="0 0 16 12" aria-hidden="true"><path d="M0 0h16v5h-3v3h-3v4H6V8H3V5H0z" fill="#0d0a1f"/><path d="M2 2h12v1.500h-3v3H9V10H7V6.500H5v-3H2z" fill="var(--sign)"/></svg><span class="bubble"></span><span class="plate"><strong></strong><small></small></span>` });
    seat.dataset.id = id;
    Object.assign(seat.style, { left: `${x / WIDE * 100}%`, top: `${y / HIGH * 100}%`, width: `${w / WIDE * 100}%`, height: `${h / HIGH * 100}%`, zIndex: Math.round(y + h) });
    seat.style.setProperty('--tone', toneOf(id));
    seat.querySelector('strong').textContent = title;
    seat.addEventListener('click', () => pick(id));
    seats.set(id, { seat, title, job, step: stands?.length > 2 && [stands[2] / w * 100, stands[3] / h * 100], line: seat.querySelector('small'), screen: seat.querySelector('canvas'), say: seat.querySelector('.bubble'), state: null, words: '', speech: '' });
    scene.append(seat);
  }
  root.replaceChildren(scene);
  // A phone shows a part of the picture; it starts in the middle.
  requestAnimationFrame(() => { root.scrollLeft = (scene.offsetWidth - root.clientWidth) / 2; });

  const LABEL = { working: 'gumagawa', todo: 'may gawain', ready: 'may natapos', alert: 'kailangan ka' };
  const LINES = { working: 'Gumagawa…', todo: 'May gawain', ready: 'Tapos na', alert: 'Kailangan ka rito' };
  const working = () => [...seats.values()].some((s) => s.state === 'working');
  const quiet = (s) => { s.say.textContent = s.speech || (s.state === 'alert' ? s.words : ''); };
  function set(id, state = '', words = '') {
    const s = seats.get(id);
    if (s.state === state && s.words === words) return; // most calls bring nothing new
    s.state = state;
    s.words = words;
    s.seat.className = `seat ${state}`;
    if (state === 'working') s.seat.style.translate = ''; // back to its place
    quiet(s);
    s.line.textContent = (state === 'ready' ? '' : words) || LINES[state] || '';
    if (state !== 'working') s.screen.hidden = true;
    s.seat.title = words || s.job;
    s.seat.setAttribute('aria-label', [s.title, LABEL[state], words || s.job].filter(Boolean).join(', '));
    root.classList.toggle('busy', working());
  }

  for (const id of seats.keys()) set(id);

  // Now and then somebody without work takes a few steps.
  const walkers = [...seats.values()].filter((s) => s.step);
  let near = false;
  new IntersectionObserver(([e]) => { near = e.isIntersecting; }).observe(root);
  setInterval(() => {
    if (!near || document.hidden || calm.matches || working()) return;
    const s = walkers[Math.floor(Math.random() * walkers.length)];
    const out = !s.seat.style.translate;
    s.seat.style.translate = out ? s.step.map((n) => `${n}%`).join(' ') : '';
    s.seat.classList.toggle('left', s.step[0] < 0 === out);
    s.seat.classList.add('walking');
    setTimeout(() => s.seat.classList.remove('walking'), 1600);
  }, 4000);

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
