// The account in the corner of every page: the picture or the first letter of whoever is signed in, or a way in. It opens the Profile page.
const OWNER = '@owner'; const KEPT = 'me-card';
const make = (tag, className = '', text = '') => Object.assign(document.createElement(tag), { className, textContent: text });
export function face(card) { // the picture of somebody, or the first letter of the name
  if (card.photo || card.face) return Object.assign(make('img'), { src: card.photo || `art/hq-${card.face}.webp`, alt: '' });
  return make('b', '', (card.name || '?').trim()[0]?.toUpperCase() || '?');
}
let spot = null;
export function showCard(card) {
  if (card) { try { sessionStorage.setItem(KEPT, JSON.stringify(card)); } catch { /* only a memory */ } } else sessionStorage.removeItem(KEPT);
  if (!spot) return; const known = Boolean(card?.name);
  if (known) spot.replaceChildren(face(card)); else { spot.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4.5 20c1-4 4-6 7.5-6s6.500 2 7.500 6"/></svg>'; spot.append(make('span', '', 'Mag-sign in')); } spot.classList.toggle('known', known); spot.setAttribute('aria-label', known ? `Profile ni ${card.name}` : 'Mag-sign in o gumawa ng account');
}
const head = document.querySelector('body > header');
if (head && window.top === window && !sessionStorage.getItem('editor-cloud')) {
  spot = Object.assign(make('a', 'me-spot'), { href: 'profile.html' }); const menu = head.querySelector('.menu'); if (menu) menu.after(spot); else head.append(spot);
  const signed = sessionStorage.getItem('editor-password') === OWNER; let kept = null; try { kept = JSON.parse(sessionStorage.getItem(KEPT)); } catch { /* asked again */ }
  showCard(signed ? kept : null);
  if (signed && !kept) fetch('/api/box', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action: 'meCard' }) }).then((r) => (r.ok ? r.json() : {})).then((card) => { if (card.name) showCard(card); }).catch(() => {});
}
