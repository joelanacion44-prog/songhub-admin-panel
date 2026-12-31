// An eye beside every field for a password, a PIN or a key, on every page: what stands there can be looked at, typed, pasted or filled in by the browser. It hides again by itself.
const LONG = 20e3; const made = new WeakSet(); const OLD = { newPass: 'newSee', newAgain: 'newSee', password: 'reveal', idPassword: 'idSee' }; // the ticks of before, now one eye for all
const OPEN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12z"/><circle cx="12" cy="12" r="3"/></svg>'; const SHUT = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12z"/><circle cx="12" cy="12" r="3"/><path d="M4 4l16 16"/></svg>';
export function dress(field) {
  if (made.has(field) || field.type !== 'password' || !field.parentNode) return; made.add(field); let timer = 0; let seen = false;
  const box = Object.assign(document.createElement('span'), { className: 'pass-box' }); const eye = Object.assign(document.createElement('button'), { type: 'button', className: 'pass-eye' });
  const focused = document.activeElement === field; field.before(box); box.append(field, eye); if (focused) field.focus();
  const draw = () => { eye.innerHTML = seen ? SHUT : OPEN; eye.setAttribute('aria-pressed', String(seen)); eye.setAttribute('aria-label', seen ? 'Itago ang password' : 'Ipakita ang password'); eye.title = eye.getAttribute('aria-label'); };
  const show = (yes) => { clearTimeout(timer); seen = yes; const [a, b] = [field.selectionStart, field.selectionEnd]; field.type = yes ? 'text' : 'password'; try { field.setSelectionRange(a, b); } catch { /* not every field has one */ } draw(); if (yes) timer = setTimeout(() => show(false), LONG); };
  eye.addEventListener('pointerdown', (e) => e.preventDefault()); // the keyboard of a phone stays open
  eye.addEventListener('click', (e) => { e.preventDefault(); show(!seen); });
  field.form?.addEventListener('submit', () => show(false), { capture: true }); field.form?.addEventListener('reset', () => show(false)); document.addEventListener('visibilitychange', () => { if (document.hidden && seen) show(false); }); field.closest('dialog')?.addEventListener('close', () => show(false));
  const old = document.getElementById(OLD[field.id] || '')?.closest('label'); if (old) old.hidden = true; draw();
}
const all = (root) => { if (root.matches?.('input[type=password]')) dress(root); root.querySelectorAll?.('input[type=password]').forEach(dress); };
all(document); new MutationObserver((list) => { for (const m of list) for (const n of m.addedNodes) if (n.nodeType === 1) all(n); }).observe(document.body, { childList: true, subtree: true });
