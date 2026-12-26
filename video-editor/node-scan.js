// The scan of the node page: before a run a beam goes over every node and says whether it is ready; while a node works the beam goes on over that one.
const BEAM = 560; // milliseconds over one node
const make = (tag, className = '', text = '') => Object.assign(document.createElement(tag), { className, textContent: text });
const SAYS = { ok: 'OK', bad: 'May kulang', off: 'Hindi kasama' };
const calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches;

let plan = null; // the scan before a run: { began, step, order: Map(id -> [place, result]) }
const partOf = () => performance.now() - plan.began;
function layer(kind, delay) {
  const el = make('div', `scan ${kind}`); el.setAttribute('aria-hidden', 'true'); el.style.setProperty('--at', `${Math.round(delay)}ms`);
  el.append(make('i', 'scan-net'), make('i', 'scan-beam'), make('i', 'scan-marks')); return el;
}
// Puts the right layer on a card. The page draws its cards anew at every step, so the beam starts where it was.
export function dressCard(card, id, working) {
  card.querySelector(':scope > .scan')?.remove();
  if (plan?.order.has(id)) {
    const [place, result] = plan.order.get(id); const el = layer(`once ${result}`, place * plan.step - partOf()); el.style.setProperty('--large', plan.large.toFixed(2)); el.append(make('b', '', SAYS[result])); card.append(el); return;
  }
  if (working) card.append(layer('work', -(performance.now() % 1900)));
}
// cards: [id, card] in the order of the work. resultOf(id): 'ok', 'bad' or 'off'. Resolves when the last node was scanned.
export function scanAll(cards, resultOf, scale = 1, onNode = () => {}) { // scale: how small the board is, so that the words can still be read
  const step = calm() ? 0 : Math.min(150, 2300 / Math.max(1, cards.length));
  plan = { began: performance.now(), step, large: Math.max(1, Math.min(2.1, 0.62 / scale)), order: new Map(cards.map(([id], i) => [id, [i, resultOf(id)]])) }; const mine = plan;
  cards.forEach(([id, card], i) => { dressCard(card, id, false); setTimeout(() => { if (plan === mine) onNode(card); }, i * step); }); // onNode: when the beam comes to a card
  return new Promise((done) => {
    const long = calm() ? 500 : step * cards.length + BEAM;
    setTimeout(done, long);
    setTimeout(() => { if (plan !== mine) return; plan = null; for (const el of document.querySelectorAll('.scan.once')) el.remove(); for (const card of document.querySelectorAll('.node.now')) dressCard(card, card.dataset.id, true); }, long + 900);
  });
}
