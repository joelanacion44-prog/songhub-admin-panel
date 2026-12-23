// The office: one building in 3D. Everybody has a desk inside the big room; above it are the bedrooms, then the games, and the main office is on top. It only shows what is really happening:
// office.js says who is working, who has a task and who is done. When idle, the bots walk around, chat and take the lift to play.
import { asleep, bedrooms, LANE } from './beds.js';
import { figure } from './crew.js';
import { paintOf, workplace } from './desk.js';
import { COURTS, playGame } from './games.js';

const CHAT = [['Kumusta?', 'Ayos naman!'], ['Kape muna?', 'Tara!'], ['May bago ba?', 'Wala pa.'], ['Ganda ng gawa mo!', 'Salamat!'], ['Handa ka na?', 'Handa na!']];
const REST = ['Ganda ng view!', 'Pahinga muna', 'Kape lang saglit', 'Unat-unat muna'];
const wait = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });

/* Places are in units of the 3D pictures, from the lower left corner of the building; --u is the size of one unit.
   All floors are 22 wide; the big room is 13.2 high, the bedrooms, the games and the main office are 6.4 each. */
const BEDS = 13.2;
const UP = 19.6;
const TOP = 26;
const floorOf = ([, y]) => (y < BEDS ? 0 : y < UP ? 1 : y < TOP ? 2 : 3);
const ROWS = [0.25, 2.4, 4.55, 6.7];
const COLUMNS = [1.6, 4.9, 13.7, 17, 20.3]; // two desks on the left, three on the right, a wide way between them
const AISLES = [7.45, 11.65];
const LIFTS = [[9.45, 8.8], [9.45, BEDS + 2.5], [9.45, UP + 2.5], [9.45, TOP + 2.1]];
const TOP_AISLES = [7.95, 11];
const TOP_DESKS = [[6.3, TOP + 0.45], [12.6, TOP + 0.45], [2.7, TOP + 0.45], [16.2, TOP + 0.45]];
const HALL = [9.45, 2]; // where the Manager speaks to everybody
const SPOTS = [[6.9, 4.7], [12.1, 4.7], [7.7, 8.5], [12, 8.6]]; // beside the table with the hologram and at the windows
const PACE = 420; // ms for one unit

// host: [id, name, job], who stands in the middle of the main office. chiefs: the four with a desk there. bots: everybody in the big room, the front row first.
export function createOffice(root, host, chiefs, bots, pick, won) {
  const seats = new Map();
  const calm = matchMedia('(prefers-reduced-motion:reduce)');
  const hour = new Date().getHours();
  root.classList.toggle('evening', hour < 6 || hour >= 18);
  const tower = Object.assign(document.createElement('div'), { className: 'tower', innerHTML: '<div class="level top"></div><div class="level loft"></div><div class="level beds"></div><div class="level main"></div><img class="drone one" src="art/drone.webp" width="300" height="240" alt=""><img class="drone two" src="art/drone.webp" width="300" height="240" alt=""><i class="dog"></i>' });
  const put = (el, x, y) => { el.style.left = `calc(var(--u)*${x})`; el.style.bottom = `calc(var(--u)*${y})`; el.style.zIndex = Math.round(400 - y * 10); };
  const place = ([id, title, job], i, spot) => {
    const seat = Object.assign(document.createElement('button'), { type: 'button', className: `seat${i < 0 ? ' host' : ''}` });
    seat.dataset.id = id;
    seat.style.cssText = paintOf(id);
    seat.innerHTML = `<span class="place">${i < 0 ? '' : workplace(id, i)}<span class="worker"><span class="bubble"></span><span class="figure">${figure(id)}</span></span></span><span class="plate"><strong></strong><small></small></span>`;
    const [x, y] = Array.isArray(spot) && spot.length === 2 ? spot : [COLUMNS[i % 5] + (Math.floor(i / 5) % 2 ? 0.2 : 0), ROWS[Math.floor(i / 5)]];
    put(seat, x, y);
    seat.querySelector('.plate strong').textContent = title;
    seat.addEventListener('click', () => pick(id));
    seats.set(id, { id, seat, title, job, host: i < 0, x, y, line: seat.querySelector('.plate small'), screen: seat.querySelector('.monitor canvas'), worker: seat.querySelector('.worker'), say: seat.querySelector('.bubble'), state: '', away: false, trip: 0 });
    return seat;
  };
  tower.append(place(host, -1, [LIFTS[3][0], TOP + 0.4]), ...chiefs.map((chief, i) => place(chief, i + 1, TOP_DESKS[i])), ...bots.map((bot, i) => place(bot, i)));
  const courts = COURTS.map((court) => {
    const room = Object.assign(document.createElement('section'), { className: `court ${court.kind}`, innerHTML: `<div class="wall"><h3>${court.name}</h3><button type="button">Maglaro</button><span class="score">0 - 0</span></div><div class="seats">${court.things}</div>` });
    room.setAttribute('aria-label', court.name);
    put(room, court.x, UP + 0.45);
    const start = room.querySelector('button');
    start.setAttribute('aria-label', `Maglaro ng ${court.name}`);
    const c = { ...court, room, start, field: room.querySelector('.seats'), score: room.querySelector('.score'), busy: false };
    start.addEventListener('click', () => { if (!c.busy) game(c); });
    tower.append(room);
    return c;
  });
  const rooms = bedrooms().map((room) => {
    const sign = Object.assign(document.createElement('button'), { type: 'button', className: 'room', innerHTML: `<strong>${room.name}</strong><small>Patulugin</small>` });
    put(sign, room.x, BEDS + 5.25);
    tower.append(sign);
    const own = { ...room, sign, word: sign.querySelector('small') };
    sign.addEventListener('click', () => bedtime(own));
    return own;
  });
  const bedOf = new Map(rooms.flatMap((room) => [...room.beds].map(([id, [x, y]]) => [id, [x, BEDS + y]])));
  root.replaceChildren(tower);
  // A phone shows a part of the building; it starts at the lift in the middle.
  const middle = () => { root.scrollLeft = tower.offsetWidth * LIFTS[0][0] / 22 - root.clientWidth / 2; };
  middle();
  requestAnimationFrame(middle);

  const LABEL = { working: 'gumagawa', todo: 'may gawain', ready: 'may natapos', alert: 'kailangan ka' };
  const LINES = { todo: 'May gawain', ready: 'Tapos na', alert: 'Kailangan ka rito' };
  const quiet = (s) => { s.say.textContent = s.speech || (s.state === 'alert' ? s.words : ''); };
  function set(id, state = '', words = '') {
    const s = seats.get(id);
    if (s.away && (state === 'working' || (state === 'alert' && s.asleep))) goHome(s);
    s.state = state;
    s.words = words;
    s.seat.className = `seat ${s.host ? 'host ' : ''}${state}`;
    if (!s.away) quiet(s);
    s.line.textContent = (state === 'ready' ? '' : words) || (state === 'working' ? 'Gumagawa…' : LINES[state] || '');
    if (state !== 'working' && s.screen) s.screen.hidden = true;
    s.seat.title = words || s.job;
    s.seat.setAttribute('aria-label', [s.title, LABEL[state], words || s.job].filter(Boolean).join(', '));
  }

  /* ---------- walking ---------- */

  const taken = new Map(); // spot -> who is there
  function goHome(s) {
    s.trip++; // whatever the bot was doing away from its desk stops here
    s.guest?.remove();
    for (const [spot, who] of taken) if (who === s) taken.delete(spot);
    s.guest = null;
    s.worker.hidden = false;
    s.away = false;
    if (s.asleep) { s.asleep = false; showRooms(); }
    quiet(s);
  }
  const free = (s) => s.state !== 'working' && !s.away && !s.host;
  const any = (list) => list[Math.floor(Math.random() * list.length)];
  const idlers = () => [...seats.values()].filter((s) => free(s) && s.state !== 'alert');
  // The bot gets up. Returns a function that says if this trip is still going on.
  function getUp(s) {
    s.away = true;
    s.say.textContent = '';
    const mine = ++s.trip;
    return () => s.trip === mine;
  }
  // The way from a desk to a place: along the own row to the wide way, never through a desk. A place on another floor is reached with the lift.
  function route(s, [x, y]) {
    const lane = s.y - 0.1;
    const start = [[s.x - 0.65, s.y], [s.x - 0.65, lane]];
    const [from, to] = [floorOf([s.x, s.y]), floorOf([x, y])];
    if (from === 3) {
      if (to === 3) return [...start, [x, y]];
      const side = TOP_AISLES[s.x < LIFTS[3][0] ? 0 : 1];
      return [...start, [side, lane], [side, LIFTS[3][1]], LIFTS[3], ...arrive([x, y])];
    }
    const left = s.x < AISLES[0];
    if (Math.abs(y - lane) < 0.3 && x < AISLES[0] === left) return [...start, [x, y]];
    const aisle = AISLES[left ? 0 : 1];
    if (to === 0) {
      const other = AISLES[x < 9.55 ? 0 : 1];
      return [...start, [aisle, lane], ...(other === aisle ? [] : [[aisle, 2.2], [other, 2.2]]), [other, y], [x, y]];
    }
    return [...start, [aisle, lane], [aisle, LIFTS[0][1]], LIFTS[0], ...arrive([x, y])];
  }
  // From the lift to a place on another floor.
  function arrive([x, y]) {
    const floor = floorOf([x, y]);
    const lift = LIFTS[floor];
    if (floor === 1) return [lift, [lift[0], y], [x, y]]; // straight ahead, then between the beds
    const side = floor === 2 ? x : (floor ? TOP_AISLES : AISLES)[x < lift[0] ? 0 : 1];
    return [lift, [side, lift[1]], [side, y], [x, y]];
  }
  const stand = (guest, [x, y], ms = 0) => {
    guest.style.transitionDuration = `${ms}ms`;
    guest.style.transform = `translate(calc(var(--u)*${x}),calc(var(--u)*${-y}))`;
  };
  async function walk(guest, points, still) {
    const lengths = points.map(([x, y], i) => (i && floorOf([x, y]) === floorOf(points[i - 1]) ? Math.hypot(x - points[i - 1][0], y - points[i - 1][1]) : 0));
    const pace = Math.min(PACE, 8000 / lengths.reduce((a, b) => a + b, 0));
    for (const [i, point] of points.entries()) {
      const before = points[i - 1] || point;
      guest.style.zIndex = Math.round(401 - Math.min(point[1], before[1]) * 10);
      if (floorOf(before) !== floorOf(point)) { // the lift
        guest.classList.replace('walking', 'standing');
        guest.classList.add('riding');
        await wait(450);
        stand(guest, point);
        await wait(250);
        guest.classList.remove('riding');
        if (!still()) return false;
        continue;
      }
      guest.classList.replace('standing', 'walking');
      if (Math.abs(point[0] - before[0]) > 0.1) guest.classList.toggle('left', point[0] < before[0]);
      stand(guest, point, lengths[i] * pace);
      if (i) await wait(lengths[i] * pace); else guest.getBoundingClientRect(); // the start must count before the walk begins
      if (!still()) return false;
    }
    guest.classList.replace('walking', 'standing');
    return true;
  }
  function body(s, tool = '') {
    s.guest?.remove();
    s.worker.hidden = true;
    const guest = Object.assign(document.createElement('span'), { className: 'worker guest standing', innerHTML: s.worker.innerHTML });
    if (tool) guest.querySelector('.figure').innerHTML = figure(s.id, tool);
    tower.append(guest);
    s.guest = guest;
    return guest;
  }
  async function leave(s, still, spot, tool) {
    const guest = body(s, tool);
    return await walk(guest, route(s, spot), still) ? guest : null;
  }
  async function comeBack(s, still, spot) {
    if (still() && await walk(s.guest, route(s, spot).reverse(), still)) goHome(s);
  }
  async function rest() {
    const s = any(idlers());
    const spot = any(SPOTS.filter((p) => !taken.has(p)));
    if (!s || !spot) return;
    taken.set(spot, s);
    const still = getUp(s);
    const guest = await leave(s, still, spot);
    if (!guest) return;
    const words = guest.querySelector('.bubble');
    words.textContent = any(REST);
    await wait(2600);
    words.textContent = '';
    await wait(3000);
    await comeBack(s, still, spot);
  }
  async function visit() {
    const s = any(idlers());
    const friend = any(idlers().filter((o) => o !== s));
    if (!friend) return;
    const [ask, answer] = any(CHAT);
    const still = getUp(s);
    const spot = [friend.x + 0.75, friend.y - 0.1];
    const guest = await leave(s, still, spot);
    if (!guest) return;
    const words = guest.querySelector('.bubble');
    words.textContent = ask;
    await wait(1500);
    words.textContent = '';
    if (free(friend)) {
      friend.say.textContent = answer;
      await wait(1500);
      if (free(friend)) friend.say.textContent = '';
    }
    await comeBack(s, still, spot);
  }

  /* ---------- the bedrooms ---------- */

  const late = hour < 6 || hour >= 22;
  const sleepers = () => [...seats.values()].filter((s) => s.asleep);
  const canSleep = (s) => !s.away && s.state !== 'working' && s.state !== 'alert';
  const people = (room) => [...room.beds.keys()].map((id) => seats.get(id)).filter(Boolean);
  function showRooms() {
    for (const room of rooms) {
      const count = people(room).filter((s) => s.asleep).length;
      room.word.textContent = count ? `Gisingin (${count})` : 'Patulugin';
      room.sign.setAttribute('aria-label', `${room.name}, ${count ? `${count} ang natutulog. Gisingin` : 'patulugin ang mga bot'}`);
    }
  }
  // Goes to the own bed and sleeps until it has slept enough, is woken up or gets work. With there, the bot is in bed already.
  async function sleep(s, ms, there = false) {
    const still = getUp(s);
    const [x, y] = bedOf.get(s.id);
    const spot = [x, BEDS + LANE];
    if (!there && !await leave(s, still, spot)) { showRooms(); return; }
    s.guest?.remove();
    s.worker.hidden = true;
    s.guest = Object.assign(document.createElement('button'), { type: 'button', className: 'sleeper', innerHTML: `${asleep(s.id)}<span class="tag"></span>` });
    s.guest.querySelector('.tag').textContent = s.title;
    s.guest.setAttribute('aria-label', `${s.title}, natutulog. Gisingin`);
    put(s.guest, x, y);
    s.guest.addEventListener('click', () => wake(s));
    tower.append(s.guest);
    s.asleep = true;
    showRooms();
    await wait(ms);
    if (still()) wake(s);
  }
  async function wake(s) {
    if (!s.asleep) return;
    if (calm.matches || document.hidden) { goHome(s); return; }
    s.asleep = false;
    showRooms();
    const still = getUp(s);
    const spot = [bedOf.get(s.id)[0], BEDS + LANE];
    const guest = body(s);
    stand(guest, spot);
    guest.querySelector('.bubble').textContent = any(['Magandang umaga!', 'Sarap ng tulog!', 'Gising na ako!']);
    await wait(1300);
    if (!still()) return;
    guest.querySelector('.bubble').textContent = '';
    await comeBack(s, still, spot);
  }
  // The button of a room: everybody without work goes to bed, or everybody gets up.
  function bedtime(room) {
    const inBed = people(room).filter((s) => s.asleep);
    if (inBed.length) { inBed.forEach((s, i) => setTimeout(wake, i * 300, s)); return; }
    const tired = people(room).filter(canSleep);
    room.word.textContent = tired.length ? 'Papunta na' : 'May gawain sila';
    if (!tired.length) setTimeout(showRooms, 2500);
    tired.forEach((s, i) => setTimeout(() => { if (canSleep(s)) sleep(s, 90000); }, i * 350));
  }
  const nap = () => sleep(any(idlers()), 25000 + Math.random() * 30000);
  // Some are in bed when the office opens, more of them at night.
  bots.map(([id]) => seats.get(id)).filter((s, i) => (late ? i % 2 : i % 5 === 3)).forEach((s) => sleep(s, 20000 + Math.random() * 50000, true));

  /* ---------- upstairs ---------- */

  async function game(court) {
    const first = any(idlers());
    const second = any(idlers().filter((s) => s !== first));
    if (!second) { court.score.textContent = 'May trabaho lahat'; return; }
    court.busy = court.start.disabled = true;
    court.score.textContent = 'Paakyat na';
    const team = await Promise.all([first, second].map(async (s, i) => {
      const still = getUp(s);
      const spot = [court.x + (court.spots[i] - 0.5) * 5.2, UP + 0.5];
      const guest = await leave(s, still, spot, court.tool);
      if (guest) { // inside the court the ball and the players share one measure
        court.field.append(guest);
        Object.assign(guest.style, { transitionDuration: '0s', transform: `translateX(${court.field.offsetWidth * court.spots[i]}px)`, zIndex: 1 });
        guest.classList.remove('left');
        if (i === 1 && court.kind !== 'hoops') guest.classList.add('facing');
      }
      return { s, still, spot, guest, x: court.field.offsetWidth * court.spots[i] };
    }));
    const winner = team.every((p) => p.guest && p.still()) ? await playGame(court, team) : -1;
    const say = (p, text) => { if (p.guest && p.still()) p.guest.querySelector('.bubble').textContent = text; };
    team.forEach((p, i) => say(p, winner < 0 ? 'Sa susunod ulit!' : i === winner ? 'Panalo!' : 'Ang galing mo!'));
    if (winner >= 0) {
      court.score.textContent = `Panalo: ${team[winner].s.title}`;
      won(team[winner].s.id);
    } else court.score.textContent = 'Naputol ang laro';
    await wait(1800);
    await Promise.all(team.map((p) => {
      if (!p.guest || !p.still()) return undefined;
      say(p, '');
      p.guest.classList.remove('facing');
      tower.append(p.guest);
      return comeBack(p.s, p.still, p.spot);
    }));
    court.busy = court.start.disabled = false;
  }
  function stroll() {
    if (document.hidden || calm.matches) return undefined;
    const chance = Math.random();
    const open = courts.filter((c) => !c.busy);
    if (chance < 0.3 && open.length) return game(any(open));
    if (chance < 0.5 && idlers().length && sleepers().length < (late ? 12 : 5)) return nap();
    return chance < 0.75 ? rest() : visit();
  }
  let near = false;
  new IntersectionObserver(([e]) => { near = e.isIntersecting; }).observe(root);
  setInterval(() => { if (near) stroll(); }, 3200);

  /* ---------- the main office ---------- */

  async function speak(s, text, ms) {
    s.speech = text;
    if (!s.away) quiet(s);
    await wait(ms);
    if (s.speech === text) s.speech = '';
    if (!s.away) quiet(s);
  }
  let telling = 0;
  // The host says something to the second chief, who answers. With all, that one takes the lift down and tells everybody.
  async function announce(text, reply, all = false) {
    const mine = ++telling;
    const boss = seats.get(host[0]);
    const chief = seats.get(chiefs[1][0]);
    const long = Math.min(7000, 2200 + text.length * 45);
    for (const s of [boss, chief]) if (s.away) goHome(s);
    look(host[0]);
    speak(boss, text, long + 1500);
    await wait(long);
    if (mine !== telling) return;
    await speak(chief, reply, 1900);
    if (!all || mine !== telling) return;
    const answer = async () => {
      const crowd = bots.map(([id]) => seats.get(id)).filter((s) => !s.away);
      for (const [i, s] of crowd.entries()) setTimeout(() => speak(s, ['Opo!', 'Sige po!', 'Noted!', 'Gagawin na!'][i % 4], 2000), i * 90);
      await wait(crowd.length * 90 + 2000);
    };
    if (chief.state === 'working' || calm.matches || document.hidden) { await answer(); return; }
    const still = getUp(chief);
    const guest = await leave(chief, still, HALL);
    if (!guest) return;
    if (scrollY > root.offsetTop - innerHeight) root.querySelector('.main').scrollIntoView({ block: 'center', behavior: 'smooth' });
    const words = guest.querySelector('.bubble');
    words.textContent = text;
    await wait(long);
    words.textContent = '';
    await answer();
    await comeBack(chief, still, HALL);
  }

  // A drone brings the work from one desk to another.
  function pass(from, to, delay = 0) {
    if (calm.matches) return;
    const [a, b] = [seats.get(from), seats.get(to)];
    const drone = Object.assign(document.createElement('img'), { className: 'drone', src: 'art/drone.webp', alt: '' });
    tower.append(drone);
    const at = (s, lift) => `translate(calc(var(--u)*${s.x - 0.6}),calc(var(--u)*${-s.y - lift}))`;
    drone.animate([{ transform: at(a, 1.5), opacity: 0 }, { transform: at(a, 2.8), opacity: 1, offset: 0.2 }, { transform: at(b, 2.8), opacity: 1, offset: 0.8 }, { transform: at(b, 1.5), opacity: 0 }], { duration: 1700, delay, fill: 'both', easing: 'ease-in-out' }).finished.finally(() => drone.remove());
  }
  // Brings a desk into view.
  function look(id) {
    const { top, bottom, left, right } = seats.get(id).seat.getBoundingClientRect();
    if (top < 60 || bottom > innerHeight || left < 0 || right > innerWidth) seats.get(id).seat.scrollIntoView({ block: 'center', inline: 'center', behavior: calm.matches ? 'auto' : 'smooth' });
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
  return { set, pass, look, show, announce };
}
