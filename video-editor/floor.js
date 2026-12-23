// The office: a building of four floors in pixels, with a button on every robot. It only shows what is really happening:
// office.js says who is working, who has a task and who is done. The robots are part of the pictures (art/px-floor-<n>.webp).
// Nothing here moves by itself, so that the computer has its hands free for the video.
import { toneOf } from './crew.js';

const WIDE = 941; // of every picture; all places are in its pixels
const FLOORS = [ // from the top; seats: bot -> [left, top, width, height] of the robot in the picture
  { n: 4, name: 'Control room', high: 520, seats: { revise: [57, 276, 104, 106], export: [235, 258, 108, 112], night: [595, 246, 104, 116] } },
  { n: 3, name: 'Tambayan at server', high: 592, seats: { research: [189, 218, 114, 136], broll: [361, 212, 112, 136], security: [650, 256, 150, 156] } },
  { n: 2, name: 'Posting studio', high: 632, seats: { posting: [493, 160, 108, 122], music: [33, 176, 110, 116], ads: [669, 350, 114, 140], schedule: [287, 286, 108, 122], seo: [155, 400, 104, 116], repurpose: [45, 382, 106, 120] } },
  { n: 1, name: 'Editing at admin', high: 1672, seats: {
    admin: [240, 246, 110, 120], comment: [596, 258, 108, 110], manager: [778, 272, 100, 112], editor: [340, 600, 108, 122], sfx: [798, 616, 110, 114], edit: [546, 728, 108, 120],
    gen: [158, 790, 114, 138], caption: [682, 840, 104, 118], translate: [789, 822, 104, 118], it: [143, 1336, 150, 156], analysis: [466, 1292, 114, 134], dm: [637, 1294, 114, 136],
  } },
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
  const levels = FLOORS.map(({ n, name, high, seats: places }) => {
    const level = Object.assign(document.createElement('div'), { className: 'pixels', innerHTML: `<img src="art/px-floor-${n}.webp" width="${WIDE}" height="${high}" alt="" decoding="async" loading="lazy"><p class="level"><b>${n}F</b> ${name}</p>` });
    for (const [id, [x, y, w, h]] of Object.entries(places)) {
      const [, title, job] = people.get(id);
      const seat = Object.assign(document.createElement('button'), { type: 'button', className: 'seat', innerHTML: '<canvas hidden></canvas><svg class="mark" viewBox="0 0 16 12" aria-hidden="true"><path d="M0 0h16v5h-3v3h-3v4H6V8H3V5H0z" fill="#0d0a1f"/><path d="M2 2h12v1.500h-3v3H9V10H7V6.500H5v-3H2z" fill="var(--sign)"/></svg><span class="bubble" aria-hidden="true"></span>' });
      seat.dataset.id = id;
      Object.assign(seat.style, { left: `${x / WIDE * 100}%`, top: `${y / high * 100}%`, width: `${w / WIDE * 100}%`, height: `${h / high * 100}%`, zIndex: y + h });
      seat.style.setProperty('--tone', toneOf(id));
      seat.addEventListener('click', () => pick(id));
      seats.set(id, { seat, title, job, screen: seat.querySelector('canvas'), say: seat.querySelector('.bubble'), state: null, words: '', speech: '' });
      level.append(seat);
    }
    const go = Object.assign(document.createElement('button'), { type: 'button', textContent: `${n}F` });
    go.addEventListener('click', () => level.scrollIntoView({ block: 'start', behavior: calm.matches || working() ? 'auto' : 'smooth' }));
    lift.append(go);
    scene.append(level);
    return { n, name, go, ids: Object.keys(places) };
  });
  root.before(lift);
  root.replaceChildren(scene);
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
    for (const { n, name, go, ids } of levels) {
      const at = ids.filter((i) => seats.get(i).state === 'working').length;
      go.classList.toggle('busy', at > 0);
      go.setAttribute('aria-label', `${n}F, ${name}${at ? `, ${at} gumagawa` : ''}`);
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
