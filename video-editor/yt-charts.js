// The charts of the YouTube page: one colour, thin marks, a line that follows the finger, and names in plain text. Drawn as SVG without a library.
const NS = 'http://www.w3.org/2000/svg';
const el = (tag, values = {}, ...inside) => { const e = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(values)) e.setAttribute(k, v); e.append(...inside); return e; };
const make = (tag, className = '', text = '') => Object.assign(document.createElement(tag), { className, textContent: text });
export const whole = (n) => (n === null || n === undefined || Number.isNaN(n) ? '–' : Math.round(n).toLocaleString('en-US'));
export const brief = (n) => (n >= 1e6 ? `${(n / 1e6).toFixed(n >= 1e7 ? 0 : 1).replace(/\.0$/, '')}M` : n >= 1e4 ? `${(n / 1e3).toFixed(n >= 1e5 ? 0 : 1).replace(/\.0$/, '')}K` : whole(n));
// Clean steps for an axis that starts at zero.
export function stepsTo(most) { const top = Math.max(most, 1); const raw = top / 4; const size = 10 ** Math.floor(Math.log10(raw)); const step = Math.max(1, [1, 2, 2.5, 5, 10].map((k) => k * size).find((s) => s >= raw)); const n = Math.ceil(top / step); return Array.from({ length: n + 1 }, (_, i) => i * step); }

// points: [{ x: name, y }]. say(point): the words in the tip; tick(point): the name below; fixed: the top of the axis.
// ghost: numbers to compare with, one for each point, as a dashed line.
export function lineChart(points, { name, say, tick = (p) => p.x, form = brief, fixed = 0, mark = null, ghost = null }) {
  const box = make('div', 'yt-line'); const tip = make('div', 'yt-tip'); tip.hidden = true; box.append(tip); let svg = null; let now = -1;
  if (!points.length) { box.append(make('p', 'yt-none', 'Wala pang data sa panahong ito.')); return box; }
  function draw() {
    const W = Math.max(280, box.clientWidth); const H = W < 520 ? 210 : 260; const steps = fixed ? [0, fixed / 4, fixed / 2, (fixed * 3) / 4, fixed] : stepsTo(Math.max(...points.map((p) => p.y), ...(ghost || []))); const top = steps.at(-1); const L = 12 + 8 * Math.max(...steps.map((s) => form(s).length)); const [R, T, B] = [14, 12, 28];
    const x = (i) => L + (points.length > 1 ? (i / (points.length - 1)) * (W - L - R) : (W - L - R) / 2); const y = (v) => T + (1 - v / top) * (H - T - B);
    const next = el('svg', { viewBox: `0 0 ${W} ${H}`, width: W, height: H, role: 'img', 'aria-label': name, tabindex: 0 });
    for (const s of steps) { next.append(el('line', { x1: L, x2: W - R, y1: y(s), y2: y(s), class: 'grid' }), el('text', { x: L - 8, y: y(s) + 4, 'text-anchor': 'end' }, form(s))); }
    const every = Math.max(1, Math.ceil(points.length / Math.max(2, Math.floor((W - L) / 82)))); points.forEach((p, i) => { if (i % every === 0 && (i === 0 || W - R - x(i) > 34 || i === points.length - 1)) next.append(el('text', { x: x(i), y: H - 8, 'text-anchor': i === points.length - 1 && i ? 'end' : i ? 'middle' : 'start' }, tick(p))); });
    const d = points.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(p.y).toFixed(1)}`).join(''); if (points.length > 1) next.append(el('path', { d: `${d}L${x(points.length - 1)} ${y(0)}L${x(0)} ${y(0)}Z`, class: 'wash' }), el('path', { d, class: 'line' }));
    if (ghost && points.length > 1) next.append(el('path', { d: ghost.slice(0, points.length).map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join(''), class: 'ghost' }));
    if (mark) next.append(el('line', { x1: L, x2: W - R, y1: y(mark.y), y2: y(mark.y), class: 'mark' }), el('text', { x: W - R, y: y(mark.y) - 6, 'text-anchor': 'end' }, mark.name));
    const hair = el('line', { y1: T, y2: H - B, class: 'hair' }); const dot = el('circle', { r: 5, class: 'dot' }); next.append(hair, dot); const at = points.length === 1 ? 0 : -1;
    const show = (i) => { now = i; const on = i >= 0; tip.hidden = !on; hair.style.opacity = on ? 1 : 0; dot.style.opacity = on || points.length === 1 ? 1 : 0; const k = on ? i : 0; const [px, py] = [x(k), y(points[k].y)]; hair.setAttribute('x1', px); hair.setAttribute('x2', px); dot.setAttribute('cx', px); dot.setAttribute('cy', py); if (!on) return; tip.textContent = say(points[i]); const wide = tip.offsetWidth; tip.style.left = `${Math.max(0, Math.min(W - wide, px - wide / 2))}px`; tip.style.top = `${Math.max(0, py - tip.offsetHeight - 14)}px`; };
    const near = (e) => { const r = next.getBoundingClientRect(); show(Math.max(0, Math.min(points.length - 1, Math.round((((e.clientX - r.left) / r.width) * W - L) / ((W - L - R) / Math.max(1, points.length - 1)))))); };
    next.addEventListener('pointermove', near); next.addEventListener('pointerdown', near); next.addEventListener('pointerleave', () => show(-1)); next.addEventListener('blur', () => show(-1)); next.addEventListener('keydown', (e) => { const go = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!go) return; e.preventDefault(); show(Math.max(0, Math.min(points.length - 1, now + go))); });
    if (svg) svg.replaceWith(next); else box.append(next); svg = next; show(at);
  }
  new ResizeObserver(() => { if (box.clientWidth && svg?.getAttribute('width') !== String(Math.max(280, box.clientWidth))) draw(); }).observe(box); return box;
}
// rows: [{ name, value, more }]: value in the length of the bar and at its tip, more in the tip. of: what 100% is.
export function barList(rows, { form = whole, most = 8, empty = 'Wala pang data sa panahong ito.' } = {}) {
  const home = make('div', 'yt-bars'); if (!rows.length) { home.append(make('p', 'yt-none', empty)); return home; }
  const top = Math.max(...rows.map((r) => r.value), 1e-9); let all = false; const list = make('ul'); const more = Object.assign(make('button', '', ''), { type: 'button' });
  const draw = () => { list.replaceChildren(...rows.slice(0, all ? 200 : most).map((r) => { const li = make('li'); li.title = r.more || ''; const bar = make('i'); bar.style.setProperty('--long', `${Math.max(0.6, (r.value / top) * 100)}%`); li.append(make('span', '', r.name), make('b', '', form(r.value)), bar); if (r.more) li.append(make('small', '', r.more)); return li; })); more.hidden = rows.length <= most; more.textContent = all ? 'Paikliin' : `Ipakita lahat (${rows.length})`; };
  more.addEventListener('click', () => { all = !all; draw(); }); draw(); home.append(list, more); return home;
}
// Several videos on one axis, at most three. xs: the places from 0 to 1; series: [{ name, points: [y] }]. The names stand in the legend and in the tip.
export function manyLines(xs, series, { name, tick, form = brief, fixed = 100 }) {
  const box = make('div', 'yt-line many'); const legend = make('ul', 'yt-legend'); series.forEach((s, i) => { const li = make('li', `s${i + 1}`, s.name); legend.append(li); }); const tip = make('div', 'yt-tip'); tip.hidden = true; const stage = make('div', 'yt-stage'); stage.append(tip); box.append(legend, stage); let svg = null;
  function draw() {
    const W = Math.max(280, stage.clientWidth); const H = W < 520 ? 230 : 300; const [L, R, T, B] = [48, 14, 12, 28]; const steps = fixed === 100 ? [0, 25, 50, 75, 100].map((k) => (k / 100) * Math.max(100, ...series.flatMap((s) => s.points))) : stepsTo(Math.max(fixed, ...series.flatMap((s) => s.points))); const top = steps.at(-1); const x = (i) => L + (i / Math.max(1, xs.length - 1)) * (W - L - R); const y = (v) => T + (1 - v / top) * (H - T - B); const next = el('svg', { viewBox: `0 0 ${W} ${H}`, width: W, height: H, role: 'img', 'aria-label': name });
    for (const v of steps) next.append(el('line', { x1: L, x2: W - R, y1: y(v), y2: y(v), class: 'grid' }), el('text', { x: L - 8, y: y(v) + 4, 'text-anchor': 'end' }, form(v)));
    for (const k of W < 520 ? [0, 0.5, 1] : xs.length < 9 ? xs.map((_, i) => i / Math.max(1, xs.length - 1)) : [0, 0.25, 0.5, 0.75, 1]) { const i = Math.round(k * (xs.length - 1)); next.append(el('text', { x: x(i), y: H - 8, 'text-anchor': k === 0 ? 'start' : k === 1 ? 'end' : 'middle' }, tick(xs[i]))); }
    series.forEach((s, n) => next.append(el('path', { d: s.points.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join(''), class: `line s${n + 1}` }))); const hair = el('line', { y1: T, y2: H - B, class: 'hair' }); next.append(hair);
    const near = (e) => { const r = next.getBoundingClientRect(); const i = Math.max(0, Math.min(xs.length - 1, Math.round(((((e.clientX - r.left) / r.width) * W - L) / (W - L - R)) * (xs.length - 1)))); hair.setAttribute('x1', x(i)); hair.setAttribute('x2', x(i)); hair.style.opacity = 1; tip.hidden = false; tip.replaceChildren(make('b', '', tick(xs[i])), ...series.map((s, n) => make('span', `s${n + 1}`, `${s.name}: ${form(s.points[i])}`))); tip.style.left = `${Math.max(0, Math.min(W - tip.offsetWidth, x(i) - tip.offsetWidth / 2))}px`; tip.style.top = '4px'; };
    next.addEventListener('pointermove', near); next.addEventListener('pointerdown', near); next.addEventListener('pointerleave', () => { tip.hidden = true; hair.style.opacity = 0; }); if (svg) svg.replaceWith(next); else stage.append(next); svg = next;
  }
  new ResizeObserver(() => { if (stage.clientWidth && svg?.getAttribute('width') !== String(Math.max(280, stage.clientWidth))) draw(); }).observe(stage); return box;
}
