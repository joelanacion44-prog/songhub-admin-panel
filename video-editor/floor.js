// The office: one open floor with a desk in 3D for every bot. It only shows what is really happening:
// office.js says who is working, who has a task and who is done. When idle, the bots walk around and chat.
import { robot } from './crew.js';
import { PAINT, paintOf, workplace } from './desk.js';
import { COURTS, playGame } from './games.js';

// One wall of glass with the city behind it.
const CITY = `<svg class="city" viewBox="0 0 1200 150" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><rect class="air" width="1200" height="150"/><circle class="orb" cx="930" cy="42" r="20"/>
  <path class="far" d="M0 150V84h50V60h44v34h40V44h52v50h62V70h48v28h40V52h56v46h52V76h60v18h46V40h48v54h56V66h60v32h44V50h54v48h50V72h64v24h42V56h50v40h52V78h60v72z"/>
  <path class="near" d="M0 150v-34h70V88h46v28h70v-18h52v18h90V80h44v36h84v-22h60v22h70V84h50v32h90v-20h56v20h74V78h46v38h84v-24h54v24h60v34z"/>
  <path class="lit" d="M82 96h8M98 104h8M344 90h8M356 102h8M600 94h8M616 104h8M890 88h8M904 100h8M560 60h7M572 72h7M180 58h7M194 72h7M1040 68h7" stroke-width="5"/>
  <path d="M0 3h1200M0 147h1200M150 0v150M300 0v150M450 0v150M600 0v150M750 0v150M900 0v150M1050 0v150" stroke="#e8ecf3" stroke-width="6"/></svg>`;
const PLANT = '<svg class="plant" viewBox="0 0 40 80" aria-hidden="true"><path d="M20 52C4 46 2 28 6 18c10 6 14 18 14 34z" fill="#3fae7c"/><path d="M20 52c16-6 18-26 13-38-11 8-14 22-13 38z" fill="#6ddba6"/><path d="M20 54C14 36 15 14 20 4c6 12 6 32 0 50z" fill="#54c492"/><path d="M8 50h24l-4 28H12z" fill="#f3eee9"/><path d="M24 50h8l-4 28h-7z" fill="#c9c1ba"/></svg>';
const RACK = '<svg class="rack" viewBox="0 0 44 90" aria-hidden="true"><rect width="44" height="90" rx="4" fill="#0e1230"/><g fill="#26307a"><rect x="5" y="7" width="34" height="14" rx="2"/><rect x="5" y="25" width="34" height="14" rx="2"/><rect x="5" y="43" width="34" height="14" rx="2"/><rect x="5" y="61" width="34" height="14" rx="2"/></g><g class="leds"><circle cx="11" cy="14" r="2.500" fill="#6ddba6"/><circle cx="11" cy="32" r="2.500" fill="#ffd968"/><circle cx="11" cy="50" r="2.500" fill="#6ddba6"/><circle cx="11" cy="68" r="2.500" fill="#8fd0ff"/></g></svg>';
const KITCHEN = '<svg class="kitchen" viewBox="0 0 150 116" aria-hidden="true"><rect x="2" y="6" width="44" height="110" rx="6" fill="#f3eee9"/><path d="M34 6h6a6 6 0 0 1 6 6v98a6 6 0 0 1-6 6h-6z" fill="#c9c1ba"/><path d="M2 46h44" stroke="#c9c1ba" stroke-width="3"/><path d="M10 28v10M10 54v18" stroke="#1d1a20" stroke-width="4" stroke-linecap="round"/><path d="M52 72h96v44H52z" fill="#a8683f"/><path d="M50 64h100v10H50z" fill="#d79a69"/><path d="M84 78v38M116 78v38" stroke="#8f5532" stroke-width="3"/><path d="M62 24h40v40H62z" fill="#1d1a20"/><path d="M62 24h40v12H62z" fill="#ff7352"/><rect x="76" y="50" width="13" height="13" rx="2" fill="#fff"/><path d="M80 36h5v6h-5z" fill="#c9c1ba"/><path d="M114 50h12v14h-12zM131 50h12v14h-12z" fill="#ffd968"/></svg>';
const SOFA = '<svg class="sofa" viewBox="0 0 150 70" aria-hidden="true"><rect x="14" y="4" width="122" height="46" rx="12" fill="#5fa6dd"/><rect x="4" y="22" width="142" height="38" rx="10" fill="#8fd0ff"/><path d="M75 26v26" stroke="#5fa6dd" stroke-width="3"/><path d="M126 22h10a10 10 0 0 1 10 10v18a10 10 0 0 1-10 10h-10z" fill="#5fa6dd"/><path d="M18 60v8M132 60v8" stroke="#1d1a20" stroke-width="6" stroke-linecap="round"/></svg>';
const CHAT = [['Kumusta?', 'Ayos naman!'], ['Kape muna?', 'Tara!'], ['May bago ba?', 'Wala pa.'], ['Ganda ng gawa mo!', 'Salamat!'], ['Handa ka na?', 'Handa na!']];
const REST = ['Sarap ng kape!', 'Pahinga muna', 'Kape lang saglit', 'Unat-unat muna'];
const wait = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });

// rooms: [{ kind, name, bots: [[id, name]] }], parts of the same floor
export function createOffice(root, rooms, pick, won) {
  const seats = new Map();
  const calm = matchMedia('(prefers-reduced-motion:reduce)');
  const hour = new Date().getHours();
  root.classList.toggle('evening', hour < 6 || hour >= 18);
  root.replaceChildren(...rooms.map(({ kind, name, bots }) => {
    const room = document.createElement('section');
    room.className = `room ${kind}`;
    const wall = document.createElement('div');
    wall.className = 'wall';
    room.setAttribute('aria-label', name);
    if (kind === 'studio') wall.innerHTML = PAINT + CITY;
    if (kind === 'desks') room.innerHTML = PLANT + PLANT;
    const desks = document.createElement('div');
    desks.className = 'seats';
    desks.append(...bots.map(([id, title, job]) => {
      const seat = Object.assign(document.createElement('button'), { type: 'button', className: 'seat' });
      seat.dataset.id = id;
seat.style.cssText = paintOf(id);
      seat.innerHTML = `<span class="place"><span class="chair"></span><span class="worker"><span class="bubble"></span><span class="figure">${robot(id, true, 'none')}</span></span>${workplace(id)}</span><span class="plate"><strong></strong><small></small></span>`;
      seat.querySelector('.plate strong').textContent = title;
      seat.querySelector('.plate small').textContent = job;
      seat.addEventListener('click', () => pick(id));
      seats.set(id, { seat, title, job, line: seat.querySelector('.plate small'), screen: seat.querySelector('.monitor canvas'), worker: seat.querySelector('.worker'), say: seat.querySelector('.bubble'), state: '', away: false, trip: 0 });
      return seat;
    }));
    if (kind === 'rest') desks.innerHTML = KITCHEN + SOFA + PLANT + RACK;
    const court = COURTS.find((c) => c.kind === kind);
    if (court) {
      room.classList.add('court');
      desks.innerHTML = court.things;
      wall.innerHTML = '<h3></h3><span class="score">0 - 0</span><button type="button">Maglaro</button>';
      wall.firstChild.textContent = name;
      wall.lastChild.setAttribute('aria-label', `Maglaro ng ${name}`);
    }
    room.append(...(wall.innerHTML ? [wall] : []), desks);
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
    s.seat.className = `seat ${state}`;
    if (state === 'alert' && !s.away) s.say.textContent = words;
    else if (!s.away) s.say.textContent = '';
    s.line.textContent = words || (state === 'working' ? 'Gumagawa…' : LINES[state] || s.job);
    if (state !== 'working') s.screen.hidden = true;
    s.seat.setAttribute('aria-label', [s.title, LABEL[state], words].filter(Boolean).join(', '));
  }

  const lounge = root.querySelector('.rest .seats');
  const SPOTS = [0.42, 0.58, 0.78]; // places to stand in the lounge
  const guests = new Map(); // place -> who is there
  function move(s, x) {
    const from = s.x || 0;
    s.x = x;
    s.worker.classList.toggle('walking', true);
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
    s.worker.classList.remove('walking', 'standing');
    s.worker.style.cssText = '';
    s.seat.style.zIndex = '';
    s.say.textContent = s.state === 'alert' ? s.words : '';
  }
  const free = (s) => s.state !== 'working' && !s.away;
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
    const door = field.parentNode.getBoundingClientRect().top - box.top + 6;
    const x = desk.left - box.left + desk.width / 2;
    const to = goal.left - box.left + goal.width * place;
    const aisle = desk.bottom - box.top + 10;
    const side = x + to < box.width ? 40 : box.width - 40;
    return [[x, aisle - 34], [x, aisle], ...(door - aisle > 30 ? [[side, aisle], [side, door]] : []), [to, door], [to, goal.bottom - box.top - 22]];
  }
  async function walk(guest, points, still) {
    const lengths = points.map(([x, y], i) => (i ? Math.hypot(x - points[i - 1][0], y - points[i - 1][1]) : 0));
    const pace = Math.min(6, 6500 / lengths.reduce((a, b) => a + b, 0)); // ms per pixel
    guest.classList.replace('standing', 'walking');
    for (const [i, [x, y]] of points.entries()) {
      guest.style.transitionDuration = `${lengths[i] * pace}ms`;
      guest.style.transform = `translate(${x}px,${y}px)`;
      if (i) await wait(lengths[i] * pace); else guest.getBoundingClientRect(); // the start position must count before the walk begins
      if (!still()) return false;
    }
    return true;
  }
  // From its desk to a place between 0 and 1 of the width of a court or the lounge.
  async function enter(s, still, field, place, tool = '') {
    s.worker.hidden = true;
    const guest = Object.assign(document.createElement('span'), { className: 'worker guest standing', innerHTML: s.worker.innerHTML });
    if (tool) guest.querySelector('.figure').innerHTML = robot(s.seat.dataset.id, true, tool);
    walkers.append(guest);
    s.guest = guest;
    if (!await walk(guest, route(s, field, place), still)) return null;
    const x = field.offsetWidth * place;
    guest.style.transitionDuration = '0s';
    guest.style.transform = `translateX(${x}px)`;
    field.append(guest);
    guest.classList.replace('walking', 'standing');
    return { worker: guest, x, field, place };
  }
  async function comeBack(s, still, { worker, field, place }) {
    if (!still()) return;
    walkers.append(worker);
    if (await walk(worker, route(s, field, place).reverse(), still)) goHome(s);
  }
  // A coffee in the lounge.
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
    if (state !== 'working' || !picture?.width) return;
    if (screen.hidden) Object.assign(screen, { width: 360, height: 234, hidden: false });
    const scale = Math.min(360 / picture.width, 234 / picture.height);
    const [w, h] = [picture.width * scale, picture.height * scale];
    const ctx = screen.getContext('2d');
    ctx.fillStyle = '#0e0d10';
    ctx.fillRect(0, 0, 360, 234);
    ctx.drawImage(picture, (360 - w) / 2, (234 - h) / 2, w, h);
  }
  return { set, pass, look, show };
}
