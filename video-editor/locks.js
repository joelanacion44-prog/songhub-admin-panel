// The PIN and the pattern that protect Facebook and YouTube: the pad to draw on, and the window that asks for them.
const make = (tag, text = '', className = '') => Object.assign(document.createElement(tag), { textContent: text, className });
const SVG = 'http://www.w3.org/2000/svg';

// Nine dots to connect with a finger, the mouse or the keyboard. value: the numbers of the dots in their order.
export function patternPad(label = 'Pattern') {
  const pad = make('div', '', 'pattern');
  pad.setAttribute('role', 'group');
  pad.setAttribute('aria-label', label);
  const lines = document.createElementNS(SVG, 'svg');
  lines.setAttribute('viewBox', '0 0 300 300');
  lines.setAttribute('aria-hidden', 'true');
  const path = document.createElementNS(SVG, 'polyline');
  lines.append(path);
  pad.append(lines);
  const spot = (i) => [50 + (i % 3) * 100, 50 + Math.floor(i / 3) * 100];
  let order = [];
  let drawing = false;
  const show = (end) => {
    path.setAttribute('points', [...order.map(spot), ...(end && order.length ? [end] : [])].map((p) => p.join(',')).join(' '));
    dots.forEach((dot, i) => dot.setAttribute('aria-pressed', order.includes(i)));
  };
  const add = (i) => {
    if (order.includes(i)) return;
    const last = order.at(-1);
    if (last !== undefined) { // a dot that is passed over counts too, as on a phone
      const [x, y] = [(last % 3) + (i % 3), Math.floor(last / 3) + Math.floor(i / 3)];
      const middle = x % 2 === 0 && y % 2 === 0 ? x / 2 + (y / 2) * 3 : -1;
      if (middle >= 0 && !order.includes(middle)) order.push(middle);
    }
    order.push(i);
    navigator.vibrate?.(12);
  };
  const dots = Array.from({ length: 9 }, (_, i) => {
    const dot = Object.assign(make('button'), { type: 'button' });
    dot.setAttribute('aria-label', `Tuldok ${i + 1}`);
    dot.addEventListener('click', (e) => { if (e.detail === 0) { add(i); show(); } }); // the keyboard; a finger is handled below
    pad.append(dot);
    return dot;
  });
  const at = (e) => { const box = pad.getBoundingClientRect(); return [((e.clientX - box.left) / box.width) * 300, ((e.clientY - box.top) / box.height) * 300]; };
  const over = (p) => dots.findIndex((_, i) => Math.hypot(spot(i)[0] - p[0], spot(i)[1] - p[1]) < 34);
  pad.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    drawing = true;
    order = [];
    pad.setPointerCapture(e.pointerId);
    const i = over(at(e));
    if (i >= 0) add(i);
    show(at(e));
  });
  pad.addEventListener('pointermove', (e) => {
    if (!drawing) return;
    for (const move of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) { const i = over(at(move)); if (i >= 0) add(i); }
    show(at(e));
  });
  const stop = () => { if (!drawing) return; drawing = false; show(); pad.dispatchEvent(new Event('change')); };
  pad.addEventListener('pointerup', stop);
  pad.addEventListener('pointercancel', stop);
  return { el: pad, get value() { return order.join(''); }, clear() { order = []; show(); } };
}
export const pinField = (label) => {
  const input = Object.assign(make('input', '', 'pin'), { type: 'password', inputMode: 'numeric', autocomplete: 'off', maxLength: 6, pattern: '[0-9]{6}', required: true });
  const box = make('label', label);
  box.append(input);
  return { el: box, input };
};

let asking = null;
// Asks for what is locked. send(values) checks it on the server and throws when it is wrong. Resolves to whether the locks are open.
export const openLocks = (kinds, send) => (asking ??= new Promise((resolve) => {
  const box = Object.assign(make('dialog'), { id: 'lockDialog' });
  const form = make('form');
  const title = Object.assign(make('h2', 'Naka-lock ang Facebook at YouTube'), { id: 'lockTitle' });
  box.setAttribute('aria-labelledby', title.id);
  const pin = kinds.includes('pin') && pinField('PIN, 6 na numero');
  const pad = kinds.includes('pattern') && patternPad('Iguhit ang pattern mo');
  const say = make('p', '', 'say bad');
  say.setAttribute('role', 'alert');
  const go = make('button', 'Buksan', 'primary');
  const no = Object.assign(make('button', 'Huwag muna'), { type: 'button' });
  no.addEventListener('click', () => box.close());
  const actions = make('div', '', 'actions');
  actions.append(go, no);
  const help = Object.assign(make('a', 'Nakalimutan ko', 'quiet'), { href: 'security.html#locks' });
  form.append(title, ...(pin ? [pin.el] : []), ...(pad ? [make('p', 'Iguhit ang pattern mo.', 'hint'), pad.el] : []), say, actions, help);
  box.append(form);
  document.body.append(box);
  let open = false;
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    go.disabled = true;
    say.textContent = '';
    try { await send({ ...(pin && { pin: pin.input.value }), ...(pad && { pattern: pad.value }) }); open = true; box.close(); } catch (error) {
      say.textContent = error.message;
      if (pad) pad.clear();
      if (pin) { pin.input.value = ''; pin.input.focus(); }
    }
    go.disabled = false;
  });
  if (pad) pad.el.addEventListener('change', () => { if (pad.value.length > 4 && (!pin || pin.input.value.length === 6)) form.requestSubmit(); });
  box.addEventListener('close', () => { box.remove(); asking = null; resolve(open); });
  box.showModal();
  if (pin) pin.input.focus();
}));
