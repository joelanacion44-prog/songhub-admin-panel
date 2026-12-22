// The office: one open floor with a desk in 3D for every bot. It only shows what is really happening:
// office.js says who is working, who has a task and who is done. When idle, the bots walk around and chat.
import { figure } from './crew.js';
import { paintOf, workplace } from './desk.js';
import { COURTS, playGame } from './games.js';

const CHAT = [['Kumusta?', 'Ayos naman!'], ['Kape muna?', 'Tara!'], ['May bago ba?', 'Wala pa.'], ['Ganda ng gawa mo!', 'Salamat!'], ['Handa ka na?', 'Handa na!']];
const REST = ['Ganda ng view!', 'Pahinga muna', 'Kape lang saglit', 'Unat-unat muna'];
const wait = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });

// rooms: [{ kind, name, bots: [[id, name]] }], parts of the same floor
export function createOffice(root, rooms, pick, won) {
  const seats = new Map();
  const calm = matchMedia('(prefers-reduced-motion:reduce)');
  const hour = new Date().getHours();
  root.classList.toggle('evening', hour < 6 || hour >= 18);
  // The hall is a picture of the whole office front; the host stands in it, the others have a desk.
  const place = (id, i) => {
    const seat = Object.assign(document.createElement('button'), { type: 'button', className: 'seat' });
    seat.dataset.id = id;
    seat.style.cssText = paintOf(id);
    seat.innerHTML = `<span class="place">${i < 0 ? '' : workplace(id, i)}<span class="worker"><span class="bubble"></span><span class="figure">${figure(id)}</span></span></span><span class="plate"><strong></strong><small></small></span>`;
    return seat;
  };
  let count = 0;
  root.replaceChildren(...rooms.map(({ kind, name, bots }) => {
    const room = document.createElement('section');
    room.className = `room ${kind}`;
    room.setAttribute('aria-label', name);
    const desks = document.createElement('div');
    desks.className = 'seats';
    desks.append(...bots.map(([id, title, job]) => {
      const host = kind === 'hall';
      const seat = place(id, host ? -1 : count++);
      if (host) seat.classList.add('host');
      seat.querySelector('.plate strong').textContent = title;
      seat.querySelector('.plate small').textContent = job;
      seat.addEventListener('click', () => pick(id));
      seats.set(id, { seat, title, job, host, line: seat.querySelector('.plate small'), screen: seat.querySelector('.monitor canvas'), worker: seat.querySelector('.worker'), say: seat.querySelector('.bubble'), state: '', away: false, trip: 0 });
      return seat;
    }));
    const court = COURTS.find((c) => c.kind === kind);
    if (court) {
      room.classList.add('court');
      desks.innerHTML = court.things;
      const wall = Object.assign(document.createElement('div'), { className: 'wall', innerHTML: '<h3></h3><span class="score">0 - 0</span><button type="button">Maglaro</button>' });
      wall.firstChild.textContent = name;
      wall.lastChild.setAttribute('aria-label', `Maglaro ng ${name}`);
      room.append(wall);
    }
    room.append(desks);
    return room;
  }));
  const walkers = Object.assign(document.createElement('div'), { className: 'walkers' }); // who is on the way, above the desks
  root.append(walkers);

  const LABEL = { working: 'gumagawa', todo: 'may gawain', ready: 'may natapos', alert: 'kailangan ka' };
  const LINES = { todo: 'May gawain, hindi pa nasisimulan', ready: 'Tapos na. Pindutin para makita', alert: 'Kailangan ka rito' };
  function set(id, state = '', words = '') {
    const s = seats.get(id);
    if (state === 'working' && s.away) goHome(s);
    s.state = state;
    s.words = words;
    s.seat.className = `seat ${s.host ? 'host ' : ''}${state}`;
    if (state === 'alert' && !s.away) s.say.textContent = words;
    else if (!s.away) s.say.textContent = '';
    s.line.textContent = words || (state === 'working' ? 'Gumagawa…' : LINES[state] || s.job);
    if (state !== 'working' && s.screen) s.screen.hidden = true;
    s.seat.setAttribute('aria-label', [s.title, LABEL[state], words].filter(Boolean).join(', '));
  }

  const lounge = root.querySelector('.hall .seats');
  const SPOTS = [0.16, 0.33, 0.68, 0.85]; // places to stand in the hall
  const guests = new Map(); // place -> who is there
  function move(s, x) {
    const from = s.x || 0;
    s.x = x;
    s.worker.classList.remove('standing');
    s.worker.classList.add('walking');
    s.worker.classList.toggle('left', x < from);
    s.worker.style.transitionDuration = `${Math.abs(x - from) * 9}ms`;
    s.worker.style.transform = `translateX(${x}px)`;
    return wait(Math.abs(x - from) * 9);
  }
  function goHome(s) {
    s.trip++; // whatever the bot was doing away from its desk stops here
    s.guest?.remove();
    for (const [place, who] of guests) if (who === s) guests.delete(place);
    s.guest = null;
    s.worker.hidden = false;
    s.away = false;
    s.x = 0;
    s.worker.classList.remove('walking', 'standing', 'left');
    s.worker.style.cssText = '';
    s.seat.style.zIndex = '';
    s.say.textContent = s.state === 'alert' ? s.words : '';
  }
  const free = (s) => s.state !== 'working' && !s.away && !s.host;
  const any = (list) => list[Math.floor(Math.random() * list.length)];
  const idlers = () => [...seats.values()].filter((s) => free(s) && s.state !== 'alert');
  // The bot gets up. Returns a function that says if this trip is still going on.
  function getUp(s) {
    s.away = true;
    s.say.textContent = '';
    s.seat.style.zIndex = 1;
    const mine = ++s.trip;
    return () => s.trip === mine;
  }
  // The way over the open floor: around the desks, along the nearest side.
  function route(s, field, place) {
    const box = root.getBoundingClientRect();
    const desk = s.seat.getBoundingClientRect();
    const goal = field.getBoundingClientRect();
    const x = desk.left - box.left + s.seat.offsetWidth * 0.3;
    const to = goal.left - box.left + goal.width * place;
    const end = goal.bottom - box.top;
    const aisle = desk.bottom - box.top + 10;
    const side = x + to < box.width ? 40 : box.width - 40;
    const door = goal.top > desk.top ? field.parentNode.getBoundingClientRect().top - box.top + 6 : end; // the hall is above the desks and open at its lower side
    return [[x, aisle - 34], [x, aisle], ...(Math.abs(door - aisle) > 30 ? [[side, aisle], [side, door]] : []), [to, door], ...(door === end ? [] : [[to, end]])];
  }
  async function walk(guest, points, still) {
    const lengths = points.map(([x, y], i) => (i ? Math.hypot(x - points[i - 1][0], y - points[i - 1][1]) : 0));
    const pace = Math.min(6, 6500 / lengths.reduce((a, b) => a + b, 0)); // ms per pixel
    guest.classList.replace('standing', 'walking');
    for (const [i, [x, y]] of points.entries()) {
      if (i && Math.abs(x - points[i - 1][0]) > 4) guest.classList.toggle('left', x < points[i - 1][0]);
      guest.style.transitionDuration = `${lengths[i] * pace}ms`;
      guest.style.transform = `translate(${x}px,${y}px)`;
      if (i) await wait(lengths[i] * pace); else guest.getBoundingClientRect(); // the start position must count before the walk begins
      if (!still()) return false;
    }
    return true;
  }
  // From its desk to a place between 0 and 1 of the width of a court or the hall.
  async function enter(s, still, field, place, tool = '') {
    s.worker.hidden = true;
    const guest = Object.assign(document.createElement('span'), { className: 'worker guest standing', innerHTML: s.worker.innerHTML });
    if (tool) guest.querySelector('.figure').innerHTML = figure(s.seat.dataset.id, tool);
    walkers.append(guest);
    s.guest = guest;
    if (!await walk(guest, route(s, field, place), still)) return null;
    const x = field.offsetWidth * place;
    guest.style.transitionDuration = '0s';
    guest.style.transform = `translateX(${x}px)`;
    field.append(guest);
    guest.classList.remove('left');
    guest.classList.replace('walking', 'standing');
    return { worker: guest, x, field, place };
  }
  async function comeBack(s, still, { worker, field, place }) {
    if (!still()) return;
    walkers.append(worker);
    if (await walk(worker, route(s, field, place).reverse(), still)) goHome(s);
  }
  // A break in the hall.
  async function rest() {
    const s = any(idlers());
    const place = SPOTS.find((p) => !guests.has(p));
    if (!s) return;
    guests.set(place, s);
    const still = getUp(s);
    const visitor = await enter(s, still, lounge, place);
    if (!visitor) return;
    const words = visitor.worker.querySelector('.bubble');
    words.textContent = any(REST);
    await wait(2600);
    words.textContent = '';
    await wait(4000);
    await comeBack(s, still, visitor);
  }

  const courts = COURTS.map((court) => {
    const room = root.querySelector(`.room.${court.kind}`);
    const start = room.querySelector('button');
    const c = { ...court, room, start, field: room.querySelector('.seats'), score: room.querySelector('.score'), busy: false };
    start.addEventListener('click', () => { if (!c.busy) game(c); });
    return c;
  });
  async function game(court) {
    const first = any(idlers());
    const second = any(idlers().filter((s) => s !== first));
    if (!second) { court.score.textContent = 'May trabaho lahat'; return; }
    court.busy = court.start.disabled = true;
    court.score.textContent = '0 - 0';
    const team = await Promise.all([first, second].map(async (s, i) => {
      const still = getUp(s);
      const visitor = await enter(s, still, court.field, court.spots[i], court.tool);
      if (visitor && i === 1 && court.kind !== 'hoops') visitor.worker.classList.add('facing');
      return { s, still, visitor, guest: visitor?.worker, x: visitor?.x };
    }));
    const winner = team.every((p) => p.visitor && p.still()) ? await playGame(court, team) : -1;
    const say = (p, text) => { if (p.visitor && p.still()) p.guest.querySelector('.bubble').textContent = text; };
    team.forEach((p, i) => say(p, winner < 0 ? 'Sa susunod ulit!' : i === winner ? 'Panalo!' : 'Ang galing mo!'));
    if (winner >= 0) {
      court.score.textContent = `Panalo: ${team[winner].s.title}`;
      won(team[winner].s.seat.dataset.id);
    } else court.score.textContent = 'Naputol ang laro';
    await wait(1800);
    team.forEach((p) => { say(p, ''); p.guest?.classList.remove('facing'); });
    await Promise.all(team.map((p) => p.visitor && comeBack(p.s, p.still, p.visitor)));
    court.busy = court.start.disabled = false;
  }
  function stroll() {
    if (document.hidden || calm.matches) return undefined;
    const chance = Math.random();
    const open = courts.filter((c) => !c.busy);
    if (chance < 0.4 && open.length) return game(any(open));
    return chance < 0.7 && guests.size < SPOTS.length ? rest() : visit();
  }
  async function visit() {
    const idle = [...seats.values()].filter((o) => free(o));
    const s = any(idle);
    const next = idle.filter((o) => o !== s && o.seat.parentNode === s.seat.parentNode && o.seat.offsetTop === s.seat.offsetTop);
    if (!next.length) return;
    const friend = any(next);
    const [ask, answer] = any(CHAT);
    const gap = friend.seat.offsetLeft - s.seat.offsetLeft;
    const still = getUp(s);
    await move(s, gap - Math.sign(gap) * s.seat.offsetWidth * 0.52);
    if (!still()) return;
    s.worker.classList.replace('walking', 'standing');
    s.say.textContent = ask;
    await wait(1500);
    if (!still()) return;
    s.say.textContent = '';
    if (free(friend)) {
      friend.say.textContent = answer;
      await wait(1500);
      if (free(friend)) friend.say.textContent = '';
    }
    if (!still()) return;
    await move(s, 0);
    if (still()) goHome(s);
  }
  // When the upload screen grows, the desks move and the planned way is no longer right.
  new ResizeObserver(() => { for (const s of seats.values()) if (s.guest?.parentNode === walkers) goHome(s); }).observe(root);
  let near = false;
  new IntersectionObserver(([e]) => { near = e.isIntersecting; }).observe(root);
  setInterval(() => { if (near) stroll(); }, 3600);

  // A sheet of paper goes from one desk to another.
  function pass(from, to, delay = 0) {
    if (calm.matches) return;
    const [a, b, box] = [seats.get(from).seat, seats.get(to).seat, root].map((el) => el.getBoundingClientRect());
    const sheet = document.createElement('i');
    sheet.className = 'sheet';
    root.append(sheet);
    const at = (r, lift = 0) => `translate(${r.left + r.width / 2 - box.left - 12}px,${r.top + r.height * 0.55 - box.top - lift}px)`;
    const middle = { left: (a.left + b.left) / 2, width: (a.width + b.width) / 2, top: Math.min(a.top, b.top), height: a.height };
    sheet.animate([{ transform: at(a), opacity: 1 }, { transform: `${at(middle, 40)} rotate(180deg)`, opacity: 1 }, { transform: `${at(b)} rotate(360deg)`, opacity: 1 }], { duration: 900, delay, easing: 'ease-in-out' }).finished.finally(() => sheet.remove());
  }
  // Brings a desk into view on a small screen.
  function look(id) {
    const { top, bottom } = seats.get(id).seat.getBoundingClientRect();
    if (top < 60 || bottom > innerHeight) seats.get(id).seat.scrollIntoView({ block: 'center', behavior: calm.matches ? 'auto' : 'smooth' });
  }
  // Puts the picture that is being made on the screen of a working bot.
  function show(id, picture) {
    const { screen, state } = seats.get(id);
    if (state !== 'working' || !screen || !picture?.width) return;
    if (screen.hidden) Object.assign(screen, { width: 360, height: 226, hidden: false });
    const scale = Math.min(360 / picture.width, 226 / picture.height);
    const [w, h] = [picture.width * scale, picture.height * scale];
    const ctx = screen.getContext('2d');
    ctx.fillStyle = '#0e0d10';
    ctx.fillRect(0, 0, 360, 226);
    ctx.drawImage(picture, (360 - w) / 2, (226 - h) / 2, w, h);
  }
  return { set, pass, look, show };
}
