// The office in 2D: one open floor with a desk for every bot. It only shows what is really happening:
// office.js says who is working, who has a task and who is done. When idle, the bots walk around and chat.
import { robot } from './crew.js';
import { COURTS, playGame } from './games.js';

const WINDOW = '<svg class="pane" viewBox="0 0 60 44" aria-hidden="true"><rect width="60" height="44" rx="4" fill="#f3eee9"/><rect class="air" x="4" y="4" width="52" height="36" rx="2"/><circle class="orb" cx="42" cy="16" r="7"/><path class="hill" d="M4 40V30l12-7 12 8 12-10 16 12v7z"/><path d="M30 4v36" stroke="#f3eee9" stroke-width="3"/></svg>';
const DECOR = { // on the long wall
  boss: '<svg viewBox="0 0 60 44" aria-hidden="true"><rect y="2" width="60" height="38" rx="3" fill="#fff"/><path d="M8 12h26M8 21h36M8 30h20" stroke="#c9c1ba" stroke-width="4" stroke-linecap="round"/><path d="M44 10l4 4 7-8" fill="none" stroke="#3fae7c" stroke-width="4" stroke-linecap="round"/></svg>',
  write: '<svg viewBox="0 0 60 44" aria-hidden="true"><path d="M0 40h60" stroke="#d79a69" stroke-width="7"/><path d="M6 36V12h8v24z" fill="#8fd0ff"/><path d="M15 36V7h7v29z" fill="#ffd968"/><path d="M23 36V15h9v21z" fill="#ffa9c0"/><path d="M34 36l7-26 8 2-7 24z" fill="#6ddba6"/></svg>',
  cut: '<svg viewBox="0 0 60 44" aria-hidden="true"><rect x="2" y="2" width="56" height="38" rx="4" fill="#1d1a20"/><rect x="7" y="7" width="46" height="20" fill="#ff7352"/><path d="M26 11l10 6-10 6z" fill="#fff"/><path d="M7 33h18" stroke="#ffd968" stroke-width="4"/><path d="M28 33h10" stroke="#8fd0ff" stroke-width="4"/><path d="M41 33h12" stroke="#6ddba6" stroke-width="4"/></svg>',
  send: '<svg viewBox="0 0 60 44" aria-hidden="true"><rect x="6" y="2" width="48" height="40" rx="4" fill="#fff"/><path d="M6 6a4 4 0 0 1 4-4h40a4 4 0 0 1 4 4v7H6z" fill="#ff7352"/><path d="M14 20h7M27 20h7M40 20h7M14 28h7M27 28h7M40 28h7M14 36h7" stroke="#c9c1ba" stroke-width="5"/><path d="M27 36h7" stroke="#ff7352" stroke-width="5"/></svg>',
};
const PLANT = '<svg class="plant" viewBox="0 0 40 80" aria-hidden="true"><path d="M20 52C4 46 2 28 6 18c10 6 14 18 14 34z" fill="#3fae7c"/><path d="M20 52c16-6 18-26 13-38-11 8-14 22-13 38z" fill="#6ddba6"/><path d="M20 54C14 36 15 14 20 4c6 12 6 32 0 50z" fill="#54c492"/><path d="M8 50h24l-4 28H12z" fill="#f3eee9"/><path d="M24 50h8l-4 28h-7z" fill="#c9c1ba"/></svg>';
const RACK = '<svg class="rack" viewBox="0 0 44 90" aria-hidden="true"><rect width="44" height="90" rx="4" fill="#0e1230"/><g fill="#26307a"><rect x="5" y="7" width="34" height="14" rx="2"/><rect x="5" y="25" width="34" height="14" rx="2"/><rect x="5" y="43" width="34" height="14" rx="2"/><rect x="5" y="61" width="34" height="14" rx="2"/></g><g class="leds"><circle cx="11" cy="14" r="2.500" fill="#6ddba6"/><circle cx="11" cy="32" r="2.500" fill="#ffd968"/><circle cx="11" cy="50" r="2.500" fill="#6ddba6"/><circle cx="11" cy="68" r="2.500" fill="#8fd0ff"/></g></svg>';
const KITCHEN = '<svg class="kitchen" viewBox="0 0 150 116" aria-hidden="true"><rect x="2" y="6" width="44" height="110" rx="6" fill="#f3eee9"/><path d="M34 6h6a6 6 0 0 1 6 6v98a6 6 0 0 1-6 6h-6z" fill="#c9c1ba"/><path d="M2 46h44" stroke="#c9c1ba" stroke-width="3"/><path d="M10 28v10M10 54v18" stroke="#1d1a20" stroke-width="4" stroke-linecap="round"/><path d="M52 72h96v44H52z" fill="#a8683f"/><path d="M50 64h100v10H50z" fill="#d79a69"/><path d="M84 78v38M116 78v38" stroke="#8f5532" stroke-width="3"/><path d="M62 24h40v40H62z" fill="#1d1a20"/><path d="M62 24h40v12H62z" fill="#ff7352"/><rect x="76" y="50" width="13" height="13" rx="2" fill="#fff"/><path d="M80 36h5v6h-5z" fill="#c9c1ba"/><path d="M114 50h12v14h-12zM131 50h12v14h-12z" fill="#ffd968"/></svg>';
const SOFA = '<svg class="sofa" viewBox="0 0 150 70" aria-hidden="true"><rect x="14" y="4" width="122" height="46" rx="12" fill="#5fa6dd"/><rect x="4" y="22" width="142" height="38" rx="10" fill="#8fd0ff"/><path d="M75 26v26" stroke="#5fa6dd" stroke-width="3"/><path d="M126 22h10a10 10 0 0 1 10 10v18a10 10 0 0 1-10 10h-10z" fill="#5fa6dd"/><path d="M18 60v8M132 60v8" stroke="#1d1a20" stroke-width="6" stroke-linecap="round"/></svg>';
const TABLE = `<svg viewBox="0 0 130 62" aria-hidden="true"><path d="M12 20h106v42H12z" fill="#a8683f"/><path d="M92 20h26v42H92z" fill="#8f5532"/><rect x="2" y="12" width="126" height="10" rx="3" fill="#d79a69"/>
  <path class="lid" d="M10-14h32a3 3 0 0 1 3 3v21H7v-21a3 3 0 0 1 3-3z" fill="#f3eee9"/><circle class="lamp" cx="26" cy="-1" r="4"/><path d="M4 10h44v3H4z" fill="#c9c1ba"/>
  <g class="todo"><path d="M98 0h22v12H98z" fill="#fff"/><path d="M102 4h14M102 8h9" stroke="#ff7352" stroke-width="2"/></g>
  <g class="ready"><path d="M96 8h26v4H96zM98 4h24v4H98zM96 0h25v4H96z" fill="#fff"/><path d="M96 8h26M98 4h24" stroke="#c9c1ba"/><circle cx="109" cy="-5" r="9" fill="#6ddba6"/><path d="M105-5l3 3 5-6" fill="none" stroke="#1d1a20" stroke-width="2.500"/></g></svg>`;
// What is on the screen of a bot that works.
const VIEWS = {
  cut: '<rect class="t" x="8" y="-21" width="48" height="12" fill="#5fa6dd"/><path d="M8-5h20v5H8z" fill="#ffd968"/><path d="M31-5h25v5H31z" fill="#6ddba6"/><path d="M8 3h34v4H8z" fill="#ff7352"/><path class="head" d="M9-23v31" stroke="#fff" stroke-width="2"/>',
  type: '<g class="lines" fill="none" stroke-width="4"><path d="M9-18h40" stroke="#fff"/><path d="M9-10h46" stroke="#8fd0ff"/><path d="M9-2h30" stroke="#fff"/><path d="M9 6h42" stroke="#ffd968"/></g>',
  wave: '<g class="bars" fill="#ffa9c0"><path d="M9-20h5V8H9zM17-14h5V8h-5zM25-22h5V8h-5zM33-10h5V8h-5zM41-18h5V8h-5zM49-13h5V8h-5z"/></g>',
  chart: '<g class="bars" fill="#6ddba6"><path d="M10-4h8V8h-8zM22-12h8V8h-8zM34-8h8V8h-8zM46-20h8V8h-8z"/></g>',
  send: '<path d="M32-21v14M25-13l7 7 7-7" fill="none" stroke="#ffd968" stroke-width="4"/><path d="M9 3h46" stroke="#4a4550" stroke-width="5"/><path class="fill" d="M9 3h46" stroke="#6ddba6" stroke-width="5"/>',
  make: '<rect x="8" y="-21" width="48" height="29" fill="#4c3f70"/><path d="M8 8l14-14 10 9 9-12 15 17z" fill="#6ddba6"/><circle cx="46" cy="-13" r="4" fill="#ffd968"/><path class="head" d="M10-22V9" stroke="#fff" stroke-width="3"/>',
};
const VIEW_OF = { gen: 'make', broll: 'make', editor: 'cut', edit: 'cut', revise: 'cut', music: 'wave', sfx: 'wave', analysis: 'chart', ads: 'chart', export: 'send', posting: 'send', night: 'send' };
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
    if (kind === 'studio') wall.innerHTML = [DECOR.boss, DECOR.write, DECOR.cut, DECOR.send].map((thing) => WINDOW + thing).join('') + WINDOW;
    if (kind === 'desks') room.innerHTML = PLANT + PLANT;
    const desks = document.createElement('div');
    desks.className = 'seats';
    desks.append(...bots.map(([id, title]) => {
      const seat = Object.assign(document.createElement('button'), { type: 'button', className: 'seat' });
      seat.dataset.id = id;
      seat.innerHTML = `<span class="worker"><span class="bubble"></span><span class="figure">${robot(id, true)}</span></span><span class="table">${TABLE.replace('</svg>', `<g class="view"><rect x="2" y="-28" width="60" height="40" rx="4" fill="#f3eee9"/><rect x="5" y="-25" width="54" height="35" rx="2" fill="#1d1a20"/>${VIEWS[VIEW_OF[id] || 'type']}</g></svg>`)}</span><span class="plate"></span>`;
      seat.querySelector('.plate').textContent = title;
      seat.addEventListener('click', () => pick(id));
      seats.set(id, { seat, title, worker: seat.querySelector('.worker'), say: seat.querySelector('.bubble'), state: '', away: false, trip: 0 });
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
  function set(id, state = '', words = '') {
    const s = seats.get(id);
    if (state === 'working' && s.away) goHome(s);
    s.state = state;
    s.words = words;
    s.seat.className = `seat ${state}`;
    if (!s.away) s.say.textContent = words;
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
    s.say.textContent = s.words;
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
      if (free(friend)) friend.say.textContent = friend.words;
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
  return { set, pass, look };
}
