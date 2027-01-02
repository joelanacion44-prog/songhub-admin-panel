// The Live editor on a phone: the picture and the timeline fill the screen, and the panels rise from below as a sheet, as in the Editor (editor-sheet.js).
const $ = (id) => document.getElementById(id);
const sign = (path) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg>`;
export function createLiveSheet() {
  const small = matchMedia('(max-width:859px)'); const body = document.body; const resized = () => dispatchEvent(new Event('resize'));
  const top = Object.assign(document.createElement('div'), { id: 'liveTop' }); const name = document.createElement('strong'); const key = (label, path, act, kind) => { const b = Object.assign(document.createElement('button'), { type: 'button', className: kind, innerHTML: sign(path) }); b.setAttribute('aria-label', label); b.addEventListener('click', act); return b; };
  const size = (tall) => { body.classList.toggle('tall', tall); up.setAttribute('aria-label', tall ? 'Paliitin ang panel' : 'Palakihin ang panel'); resized(); };
  const up = key('Palakihin ang panel', 'M6 14.500l6-6 6 6', () => size(!body.classList.contains('tall')), 'up'); top.append(name, up, key('Isara ang panel', 'M6 6l12 12M18 6L6 18', () => close(), 'shut')); $('tabs').before(top);
  const on = () => body.classList.contains('lv-app');
  const draw = () => { const g = document.querySelector('#groups [aria-current]'); const edit = $('toEdit').getAttribute('aria-selected') === 'true'; name.textContent = edit ? 'Ayos ng napili' : g?.textContent.trim() || ''; const tone = g ? getComputedStyle(g).getPropertyValue('--tone').trim() : ''; for (const el of [top, $('tabs')]) el.style.setProperty('--tone', tone); };
  function open() { if (!on()) return; draw(); body.classList.remove('telling'); if (!body.classList.contains('sheet')) { body.classList.add('sheet'); resized(); } }
  function close() { if (!on()) return; body.classList.remove('sheet'); document.activeElement?.blur?.(); size(false); }
  const fit = () => { const now = small.matches && body.classList.contains('working') && !body.classList.contains('crewing') && !$('stage').hidden; if (now === on()) return; body.classList.toggle('lv-app', now); if (now) scrollTo(0, 0); else body.classList.remove('sheet', 'tall'); resized(); };
  const eye = new MutationObserver(fit); eye.observe(body, { attributes: true, attributeFilter: ['class'] }); eye.observe($('stage'), { attributes: true, attributeFilter: ['hidden'] }); small.addEventListener('change', fit); fit();
  let from = null; top.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) return; from = e.clientY; top.setPointerCapture(e.pointerId); }); top.addEventListener('pointerup', (e) => { if (from === null) return; const by = e.clientY - from; from = null; if (by > 34) { if (body.classList.contains('tall')) size(false); else close(); } else if (by < -34) size(true); }); top.addEventListener('pointercancel', () => { from = null; });
  const edit = Object.assign(document.createElement('button'), { id: 'toolEdit', type: 'button', textContent: 'Ayusin' }); edit.addEventListener('click', open); $('tools').prepend(edit);
  return { on, open, close, draw, get shown() { return body.classList.contains('sheet'); } };
}
