// The office in 2D: rooms with a desk for every bot. It only shows what is really happening:
// office.js says who is working, who has a task and who is done. When idle, the bots walk around and chat.
import { robot } from './crew.js';

const WINDOW = '<svg class="pane" viewBox="0 0 60 44" aria-hidden="true"><rect width="60" height="44" rx="4" fill="#f3eee9"/><rect class="air" x="4" y="4" width="52" height="36" rx="2"/><circle class="orb" cx="42" cy="16" r="7"/><path class="hill" d="M4 40V30l12-7 12 8 12-10 16 12v7z"/><path d="M30 4v36" stroke="#f3eee9" stroke-width="3"/></svg>';
const DECOR = {
  boss: '<svg viewBox="0 0 60 44" aria-hidden="true"><rect y="2" width="60" height="38" rx="3" fill="#fff"/><path d="M8 12h26M8 21h36M8 30h20" stroke="#c9c1ba" stroke-width="4" stroke-linecap="round"/><path d="M44 10l4 4 7-8" fill="none" stroke="#3fae7c" stroke-width="4" stroke-linecap="round"/></svg>',
  write: '<svg viewBox="0 0 60 44" aria-hidden="true"><path d="M0 40h60" stroke="#d79a69" stroke-width="7"/><path d="M6 36V12h8v24z" fill="#8fd0ff"/><path d="M15 36V7h7v29z" fill="#ffd968"/><path d="M23 36V15h9v21z" fill="#ffa9c0"/><path d="M34 36l7-26 8 2-7 24z" fill="#6ddba6"/></svg>',
  cut: '<svg viewBox="0 0 60 44" aria-hidden="true"><rect x="2" y="2" width="56" height="38" rx="4" fill="#1d1a20"/><rect x="7" y="7" width="46" height="20" fill="#ff7352"/><path d="M26 11l10 6-10 6z" fill="#fff"/><path d="M7 33h18" stroke="#ffd968" stroke-width="4"/><path d="M28 33h10" stroke="#8fd0ff" stroke-width="4"/><path d="M41 33h12" stroke="#6ddba6" stroke-width="4"/></svg>',
  send: '<svg viewBox="0 0 60 44" aria-hidden="true"><rect x="6" y="2" width="48" height="40" rx="4" fill="#fff"/><path d="M6 6a4 4 0 0 1 4-4h40a4 4 0 0 1 4 4v7H6z" fill="#ff7352"/><path d="M14 20h7M27 20h7M40 20h7M14 28h7M27 28h7M40 28h7M14 36h7" stroke="#c9c1ba" stroke-width="5"/><path d="M27 36h7" stroke="#ff7352" stroke-width="5"/></svg>',
  dark: '',
};
const TABLE = `<svg viewBox="0 0 130 62" aria-hidden="true"><path d="M12 20h106v42H12z" fill="#a8683f"/><path d="M92 20h26v42H92z" fill="#8f5532"/><rect x="2" y="12" width="126" height="10" rx="3" fill="#d79a69"/>
  <path class="lid" d="M10-14h32a3 3 0 0 1 3 3v21H7v-21a3 3 0 0 1 3-3z" fill="#f3eee9"/><circle class="lamp" cx="26" cy="-1" r="4"/><path d="M4 10h44v3H4z" fill="#c9c1ba"/>
  <g class="todo"><path d="M98 0h22v12H98z" fill="#fff"/><path d="M102 4h14M102 8h9" stroke="#ff7352" stroke-width="2"/></g>
  <g class="ready"><path d="M96 8h26v4H96zM98 4h24v4H98zM96 0h25v4H96z" fill="#fff"/><path d="M96 8h26M98 4h24" stroke="#c9c1ba"/><circle cx="109" cy="-5" r="9" fill="#6ddba6"/><path d="M105-5l3 3 5-6" fill="none" stroke="#1d1a20" stroke-width="2.500"/></g></svg>`;
const CHAT = [['Kumusta?', 'Ayos naman!'], ['Kape muna?', 'Tara!'], ['May bago ba?', 'Wala pa.'], ['Ganda ng gawa mo!', 'Salamat!'], ['Handa ka na?', 'Handa na!']];
const wait = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });

// rooms: [{ kind, name, bots: [[id, name]] }]
export function createOffice(root, rooms, pick) {
  const seats = new Map();
  const calm = matchMedia('(prefers-reduced-motion:reduce)');
  const hour = new Date().getHours();
  root.classList.toggle('evening', hour < 6 || hour >= 18);
  root.replaceChildren(...rooms.map(({ kind, name, bots }) => {
    const room = document.createElement('section');
    room.className = `room ${kind}`;
    const wall = document.createElement('div');
    wall.className = 'wall';
    wall.innerHTML = `<h3></h3>${DECOR[kind]}${WINDOW}`;
    wall.firstChild.textContent = name;
    const desks = document.createElement('div');
    desks.className = 'seats';
    desks.append(...bots.map(([id, title]) => {
      const seat = Object.assign(document.createElement('button'), { type: 'button', className: 'seat' });
      seat.dataset.id = id;
      seat.innerHTML = `<span class="worker"><span class="bubble"></span><span class="figure">${robot(id, true)}</span></span><span class="table">${TABLE}</span><span class="plate"></span>`;
      seat.querySelector('.plate').textContent = title;
      seat.addEventListener('click', () => pick(id));
      seats.set(id, { seat, title, worker: seat.querySelector('.worker'), say: seat.querySelector('.bubble'), state: '', away: false });
      return seat;
    }));
    room.append(wall, desks);
    return room;
  }));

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

  function move(s, x) {
    const from = s.x || 0;
    s.x = x;
    s.worker.classList.toggle('walking', true);
    s.worker.style.transitionDuration = `${Math.abs(x - from) * 9}ms`;
    s.worker.style.transform = `translateX(${x}px)`;
    return wait(Math.abs(x - from) * 9);
  }
  function goHome(s) {
    s.away = false;
    s.x = 0;
    s.worker.classList.remove('walking', 'standing');
    s.worker.style.cssText = '';
    s.seat.style.zIndex = '';
    s.say.textContent = s.words;
  }
  const free = (s) => s.state !== 'working' && !s.away;
  async function stroll() {
    if (document.hidden || calm.matches) return;
    const idle = [...seats.values()].filter(free);
    const s = idle[Math.floor(Math.random() * idle.length)];
    const next = idle.filter((o) => o !== s && o.seat.parentNode === s.seat.parentNode && o.seat.offsetTop === s.seat.offsetTop);
    if (!next.length) return;
    const friend = next[Math.floor(Math.random() * next.length)];
    const [ask, answer] = CHAT[Math.floor(Math.random() * CHAT.length)];
    const still = () => s.away && s.state !== 'working';
    const gap = friend.seat.offsetLeft - s.seat.offsetLeft;
    s.away = true;
    s.say.textContent = '';
    s.seat.style.zIndex = 1;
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
  let near = false;
  new IntersectionObserver(([e]) => { near = e.isIntersecting; }).observe(root);
  setInterval(() => { if (near) stroll(); }, 4200);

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
