// The Editor on a phone: the picture and the timeline fill the screen, and the settings rise from below as a sheet. A press on the same part, a pull down or the arrow puts it away again.
const $ = (id) => document.getElementById(id);
const sign = (path) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg>`;
// resized(): the picture has another size now.
export function createSheet({ resized }) {
  const small = matchMedia('(max-width:859px)'); const body = document.body; const tabs = [...document.querySelectorAll('#editor .tabs [role=tab]')]; let quiet = false;
  const top = Object.assign(document.createElement('div'), { id: 'sheetTop' }); const name = document.createElement('strong'); const key = (label, path, act, kind) => { const b = Object.assign(document.createElement('button'), { type: 'button', className: kind, innerHTML: sign(path) }); b.setAttribute('aria-label', label); b.addEventListener('click', act); return b; };
  const up = key('Palakihin ang panel', 'M6 14.500l6-6 6 6', () => size(!body.classList.contains('tall')), 'up'); const shut = key('Isara ang panel', 'M6 6l12 12M18 6L6 18', () => close(), 'shut'); top.append(name, up, shut); document.querySelector('#editor .controls').prepend(top);
  const now = () => tabs.find((t) => t.getAttribute('aria-selected') === 'true');
  const size = (tall) => { body.classList.toggle('tall', tall); up.setAttribute('aria-label', tall ? 'Paliitin ang panel' : 'Palakihin ang panel'); resized(); };
  const draw = () => { const t = now(); name.textContent = t?.textContent.trim() || ''; top.style.setProperty('--tone', t ? getComputedStyle(t).getPropertyValue('--tone') : ''); };
  function open() { if (!body.classList.contains('ed-app')) return; draw(); if (!body.classList.contains('sheet')) { body.classList.add('sheet'); resized(); } now()?.scrollIntoView({ block: 'nearest', inline: 'center' }); }
  function close() { body.classList.remove('sheet'); document.activeElement?.blur?.(); size(false); }
  // Only while there is a video: the first page is an ordinary page.
  const fit = () => { const on = small.matches && !$('editor').hidden && !body.classList.contains('starting'); if (on === body.classList.contains('ed-app')) return; body.classList.toggle('ed-app', on); if (!on) body.classList.remove('sheet', 'tall'); else scrollTo(0, 0); resized(); };
  const eye = new MutationObserver(fit); eye.observe($('editor'), { attributes: true, attributeFilter: ['hidden'] }); eye.observe(body, { attributes: true, attributeFilter: ['class'] }); small.addEventListener('change', fit); fit();
  let same = false; document.querySelector('#editor .tabs').addEventListener('click', (e) => { same = body.classList.contains('sheet') && e.target.closest('[role=tab]') === now(); }, true);
  document.addEventListener('tab-open', () => { if (quiet) { if (body.classList.contains('sheet')) draw(); return; } if (same) { same = false; close(); return; } open(); });
  // Pulling the head of the sheet: down puts it away, up makes it high.
  let from = null; top.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) return; from = e.clientY; top.setPointerCapture(e.pointerId); }); top.addEventListener('pointerup', (e) => { if (from === null) return; const by = e.clientY - from; from = null; if (by > 34) { if (body.classList.contains('tall')) size(false); else close(); } else if (by < -34) size(true); }); top.addEventListener('pointercancel', () => { from = null; });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && body.classList.contains('sheet') && !document.querySelector('dialog[open]')) close(); });
  const edit = Object.assign(document.createElement('button'), { id: 'barEdit', type: 'button', innerHTML: `${sign('M4 7h9M17 7h3M4 17h3M11 17h9M15 4.500a2.500 2.500 0 1 0 0 5 2.500 2.500 0 0 0 0-5zM9 14.500a2.500 2.500 0 1 0 0 5 2.500 2.500 0 0 0 0-5z')}Ayusin` }); edit.addEventListener('click', open); $('barTools').prepend(edit);
  return { open, close, quietly(act) { quiet = true; try { act(); } finally { quiet = false; } } };
}
