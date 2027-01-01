// One way to draw again and again for everything on the site that moves by itself. A loop asks for its next picture here instead of with requestAnimationFrame: it is woken only when that picture is due,
// not sixty times in a second; it sleeps while its place is out of sight or the page is hidden; and it waits while somebody scrolls, so that the page follows the finger.
let still = 0; if (globalThis.addEventListener) addEventListener('scroll', () => { still = performance.now() + 120; }, { capture: true, passive: true });
const loops = new Map();
const due = (s, gap) => { if (s.timer) return; s.timer = setTimeout(() => { s.timer = 0; requestAnimationFrame(s.loop); }, Math.max(0, gap - 9)); };
const wake = (s) => { if (s.waits && s.seen && !document.hidden) { s.waits = false; due(s, 0); } };
// loop: gets the time, as from requestAnimationFrame, and calls next(loop, …) again; gap: ms until the next picture; el: where it is drawn.
export function next(loop, gap = 33, el = null) {
  let s = loops.get(loop); if (!s) { s = { loop, seen: true, waits: false, timer: 0 }; loops.set(loop, s); if (el) new IntersectionObserver((list) => { s.seen = list.at(-1).isIntersecting; wake(s); }, { rootMargin: '80px' }).observe(el); }
  if (document.hidden || !s.seen) { s.waits = true; return; } due(s, performance.now() < still ? Math.max(gap, 90) : gap);
}
globalThis.document?.addEventListener?.('visibilitychange', () => { for (const s of loops.values()) wake(s); });
// Calls act once, when el comes near the sight of the user.
export function whenNear(el, act, margin = '400px') { const eye = new IntersectionObserver((list) => { if (!list.at(-1).isIntersecting) return; eye.disconnect(); act(); }, { rootMargin: margin }); eye.observe(el); }
