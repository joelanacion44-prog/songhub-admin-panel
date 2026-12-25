// A flat street map for an exact place (GPS). The pictures come from OpenStreetMap, only after the owner asks for this view: OpenStreetMap then sees which area is looked at.
const SIZE = 256;
const toX = (lon, z) => (lon + 180) / 360 * 2 ** z * SIZE; const toY = (lat, z) => { const r = lat * Math.PI / 180; return (1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * 2 ** z * SIZE; };
const toLon = (x, z) => x / SIZE / 2 ** z * 360 - 180; const toLat = (y, z) => Math.atan(Math.sinh(Math.PI * (1 - 2 * y / SIZE / 2 ** z))) * 180 / Math.PI;
export function createStreet(home) {
  const box = Object.assign(document.createElement('div'), { className: 'street', hidden: true }); const tiles = Object.assign(document.createElement('div'), { className: 'street-tiles' }); const marks = Object.assign(document.createElement('div'), { className: 'street-marks' });
  const by = Object.assign(document.createElement('a'), { className: 'street-by', href: 'https://www.openstreetmap.org/copyright', target: '_blank', rel: 'noopener', textContent: '© OpenStreetMap' }); box.append(tiles, marks, by); home.append(box);
  let z = 16; let x = 0; let y = 0; let places = []; const kept = new Map();
  function draw() {
    if (box.hidden) return; const [w, h] = [box.clientWidth, box.clientHeight]; const [left, top] = [x - w / 2, y - h / 2]; const wanted = new Set(); const most = 2 ** z;
    for (let i = Math.floor(left / SIZE); i * SIZE < left + w; i++) for (let j = Math.max(0, Math.floor(top / SIZE)); j * SIZE < top + h && j < most; j++) {
      const id = `${z}/${((i % most) + most) % most}/${j}`; const at = `${id}@${i}`; wanted.add(at); let img = kept.get(at);
      if (!img) { img = Object.assign(new Image(SIZE, SIZE), { alt: '', draggable: false, src: `https://tile.openstreetmap.org/${id}.png` }); kept.set(at, img); tiles.append(img); }
      img.style.transform = `translate(${Math.round(i * SIZE - left)}px,${Math.round(j * SIZE - top)}px)`;
    }
    for (const [at, img] of kept) if (!wanted.has(at)) { img.remove(); kept.delete(at); }
    marks.replaceChildren(...places.map((p) => { const el = Object.assign(document.createElement('span'), { textContent: p.title }); el.style.transform = `translate(${Math.round(toX(p.lon, z) - left)}px,${Math.round(toY(p.lat, z) - top)}px)`; return el; }));
  }
  const near = (by) => { const [lon, lat] = [toLon(x, z), toLat(y, z)]; z = Math.min(19, Math.max(4, z + (by < 1 ? 1 : -1))); x = toX(lon, z); y = toY(lat, z); draw(); };
  let from = null; box.addEventListener('pointerdown', (e) => { if (e.target === by) return; from = [e.clientX, e.clientY]; box.setPointerCapture(e.pointerId); }); box.addEventListener('pointermove', (e) => { if (!from) return; x -= e.clientX - from[0]; y -= e.clientY - from[1]; from = [e.clientX, e.clientY]; draw(); }); for (const end of ['pointerup', 'pointercancel']) box.addEventListener(end, () => { from = null; });
  new ResizeObserver(draw).observe(box);
  return { set(list) { places = list; draw(); }, show(on) { box.hidden = !on; draw(); }, focus(p) { x = toX(p.lon, z); y = toY(p.lat, z); draw(); }, near };
}
