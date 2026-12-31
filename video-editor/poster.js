// A small still of a film or a picture for a card. Made once for each file, one after the other: a card is drawn again and again, and opening every film each time made the page slow.
const WIDE = 420; const made = new WeakMap(); const waits = new Map(); let busy = false; // file -> address; file -> the pictures on the page that want it
function open(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file); const film = !file.type.startsWith('image/'); const el = film ? Object.assign(document.createElement('video'), { muted: true, playsInline: true, preload: 'auto' }) : new Image(); const end = () => { clearTimeout(late); if (film) { el.removeAttribute('src'); el.load(); } URL.revokeObjectURL(url); }; const late = setTimeout(() => { end(); reject(new Error('late')); }, 9000);
    const draw = () => { try { const [w, h] = film ? [el.videoWidth, el.videoHeight] : [el.naturalWidth, el.naturalHeight]; const k = Math.min(1, WIDE / w); const c = Object.assign(document.createElement('canvas'), { width: Math.max(1, Math.round(w * k)), height: Math.max(1, Math.round(h * k)) }); c.getContext('2d').drawImage(el, 0, 0, c.width, c.height); end(); resolve(c.toDataURL('image/jpeg', 0.8)); } catch (error) { end(); reject(error); } };
    el.onerror = () => { end(); reject(new Error('unreadable')); }; if (film) { el.onloadeddata = () => { el.onseeked = draw; el.currentTime = Math.min(0.6, (Number.isFinite(el.duration) ? el.duration : 1) / 2); }; } else el.onload = draw; el.src = url;
  });
}
async function work() {
  if (busy) return; busy = true;
  while (waits.size) { const [file, list] = waits.entries().next().value; waits.delete(file); if (!list.some((img) => img.isConnected)) continue; try { const url = await open(file); made.set(file, url); for (const img of list) { img.src = url; img.classList.remove('empty'); } } catch (error) { console.warn('poster', error.message); made.set(file, ''); for (const img of list) img.remove(); } }
  busy = false;
}
export function posterOf(file) {
  const img = Object.assign(document.createElement('img'), { className: 'glimpse', alt: '', draggable: false, decoding: 'async' }); const url = made.get(file); if (url) { img.src = url; return img; }
  img.classList.add('empty'); if (url === undefined) { if (!waits.has(file)) waits.set(file, []); waits.get(file).push(img); setTimeout(work, 60); } return img;
}
