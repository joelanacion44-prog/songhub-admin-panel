// The playground of the office: basketball, badminton and table tennis between bots that have nothing to do.
// floor.js brings the players in; here they play until one of them wins or is called to work.
const wait = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });

// The courts are pictures; the hoop is only the place of the ring in one of them.
const court = (kind) => `<img class="ground" src="art/${kind}.webp" width="1000" height="480" alt="">`;
const BALLS = {
  hoops: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="11" fill="#ff8d4d"/><path d="M12 1v22M1 12h22M4 4c6 5 6 11 0 16M20 4c-6 5-6 11 0 16" fill="none" stroke="#1d1a20" stroke-width="1.500"/></svg>',
  badminton: '<svg viewBox="0 0 24 24"><path d="M3 3h18l-6 13H9z" fill="#fff"/><path d="M9 3l2 13M15 3l-2 13" stroke="#c9c1ba" stroke-width="1.500"/><circle cx="12" cy="18" r="4.500" fill="#ff7352"/></svg>',
  pingpong: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="7" fill="#fff"/></svg>',
};
export const COURTS = [
  { kind: 'hoops', x: 5.7, name: 'Basketball', things: `${court('hoops')}<i class="hoop"></i>`, spots: [0.14, 0.42], tool: 'none' },
  { kind: 'badminton', x: 12.35, name: 'Badminton', things: court('badminton'), spots: [0.16, 0.84], tool: 'racket' },
  { kind: 'pingpong', x: 17.9, name: 'Table tennis', things: court('pingpong'), spots: [0.14, 0.86], tool: 'paddle' },
];
const GOAL = 3; // points to win

// court: { kind, field, score }. players: [{ guest, still }]. Returns the winner (0 or 1), or -1 when somebody had to go.
export async function playGame({ kind, field, score }, players) {
  const ball = Object.assign(document.createElement('i'), { className: 'ball', innerHTML: BALLS[kind] });
  field.append(ball);
  const points = [0, 0];
  const show = () => { score.textContent = points.join(' - '); };
  const together = () => players.every((p) => p.still());
  const box = field.getBoundingClientRect();
  const size = players[0].guest.offsetWidth;
  const at = (x, y) => `translate(${x - 11}px,${-y}px)`;
  const hand = (i) => ({ x: players[i].x + (i ? -1 : 1) * size * 0.36, y: size * 0.62 });
  // Flies in an arc; y counts up from the bottom of the room.
  async function fly(from, to, height, ms) {
    const steps = Array.from({ length: 13 }, (_, i) => i / 12);
    const turn = kind === 'badminton' ? (to.x > from.x ? 90 : -90) : 360;
    ball.style.transform = at(to.x, to.y);
    await ball.animate(steps.map((t) => ({ transform: `${at(from.x + (to.x - from.x) * t, from.y + (to.y - from.y) * t + 4 * height * t * (1 - t))} rotate(${kind === 'badminton' ? -turn + turn * 0.9 * t * 1.1 : turn * t}deg)` })), ms).finished;
  }
  const swing = (i) => players[i].guest.querySelector('.tool')?.animate([{ transform: 'rotate(0)' }, { transform: 'rotate(-55deg)' }, { transform: 'rotate(25deg)' }, { transform: 'rotate(0)' }], 300);
  const jump = (i) => players[i].guest.querySelector('.figure').animate([{ translate: '0 0' }, { translate: '0 -16px' }, { translate: '0 0' }], 420);
  const cheer = (i, text) => {
    const words = players[i].guest.querySelector('.bubble');
    words.textContent = text;
    setTimeout(() => { if (words.textContent === text) words.textContent = ''; }, 1100);
  };

  async function basketball() {
    const rim = field.querySelector('.hoop').getBoundingClientRect();
    const ring = { x: rim.left - box.left, y: box.bottom - rim.top };
    for (let turn = 0; together() && Math.max(...points) < GOAL; turn = 1 - turn) {
      const from = { x: hand(0).x + players[turn].x - players[0].x, y: size * 1.05 };
      const good = Math.random() < 0.6;
      jump(turn);
      await fly(from, good ? { ...ring, y: ring.y + 4 } : { x: ring.x - 14, y: ring.y + 6 }, size * 0.42, 800);
      if (good) {
        points[turn]++;
        show();
        cheer(turn, 'Pasok!');
      }
      const down = { x: ring.x - (good ? 0 : 34), y: size * 0.24 };
      await fly(good ? ring : { x: ring.x - 14, y: ring.y + 6 }, down, good ? 0 : 12, 420);
      if (!together()) return;
      const next = { x: hand(0).x + players[1 - turn].x - players[0].x, y: size * 0.5 };
      await fly(down, next, 14, 520);
      await wait(260);
    }
  }
  async function rally() {
    const table = kind === 'pingpong';
    const [high, ms] = table ? [size * 0.3, 430] : [size * 0.62, 760];
    let side = Math.random() < 0.5 ? 0 : 1;
    while (together() && Math.max(...points) < GOAL) {
      for (let left = 2 + Math.floor(Math.random() * 5); left > 0 && together(); left--) {
        swing(side);
        await fly(hand(side), hand(1 - side), high, ms);
        side = 1 - side;
      }
      if (!together()) return;
      swing(side);
      const lost = 1 - side; // the other one misses this shot
      await fly(hand(side), { x: players[lost].x + (lost ? 1 : -1) * size * 0.2, y: size * 0.24 }, high, ms);
      points[side]++;
      show();
      cheer(side, table ? 'Puntos!' : 'Smash!');
      await wait(700);
    }
  }
  show();
  await (kind === 'hoops' ? basketball() : rally());
  ball.remove();
  return together() ? points.indexOf(GOAL) : -1;
}
