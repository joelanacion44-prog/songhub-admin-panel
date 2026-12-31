// The Nodes page opens like a terminal while its parts are really being fetched: how many files came, and how long it took. It goes as soon as the page can be used, and is not shown at all when that is quick.
(() => {
  let look = ''; try { look = localStorage.getItem('nodes-look') || ''; } catch { /* the usual one */ } if (look === 'plain' || window.top !== window) return;
  const box = document.getElementById('boot'); if (!box) return; const began = performance.now(); const [count, bar, time] = ['b', 'i', 'small'].map((tag) => box.querySelector(tag)); let done = false; const USUAL = 170; // about so many files, for the bar
  const show = setTimeout(() => { box.hidden = false; }, 280);
  const tick = () => { if (done) return; const n = performance.getEntriesByType('resource').filter((r) => /\.(js|css|webp|png|svg)(\?|$)/.test(r.name)).length; count.textContent = String(n); bar.style.setProperty('--wide', `${Math.min(96, (n / USUAL) * 100)}%`); time.textContent = `${((performance.now() - began) / 1000).toFixed(1)}s`; setTimeout(tick, 120); };
  const end = () => { if (done) return; done = true; clearTimeout(show); bar.style.setProperty('--wide', '100%'); box.classList.add('done'); setTimeout(() => box.remove(), box.hidden ? 0 : 260); };
  addEventListener('nodes-ready', end, { once: true }); addEventListener('error', () => setTimeout(end, 400)); setTimeout(end, 15000); tick();
})();
