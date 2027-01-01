// The town of the users in 3D. Without GPS it is only a picture: every account has a house, with light, smoke and somebody in front when it is online.
// For somebody who shares the exact place, the real buildings and roads around it are drawn from OpenStreetMap, only after the owner asks for it.
import { next as nextPicture } from './pace.js';
import * as THREE from './vendor/three.js';

const WALLS = ['#f4e3c1', '#cfe8ff', '#ffd9c7', '#d9f2d0', '#f6d1e4', '#e6dcff', '#fff1a8']; const ROOFS = ['#d9503f', '#2f7fd0', '#3d9a63', '#b5653a', '#7c56c4', '#d98a1f'];
const chance = (seed) => { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const mat = (color, more = {}) => new THREE.MeshLambertMaterial({ color, ...more });
const box = (w, h, d, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y + h / 2, z); return o; };
const isNight = () => { const h = new Date().getHours(); return h >= 18 || h < 6; };
function roofOf(w, d, high, m) { const s = new THREE.Shape([new THREE.Vector2(-w / 2, 0), new THREE.Vector2(w / 2, 0), new THREE.Vector2(0, high)]); const o = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }), m); o.position.z = -d / 2; return o; }

function house(seed, live) {
  const r = chance(seed); const g = new THREE.Group(); const wall = mat(WALLS[seed % WALLS.length]); const w = 2.5 + r() * 0.5; const two = r() > 0.6; const h = two ? 2.7 : 1.6;
  g.add(box(w, h, 2.2, wall)); const roof = roofOf(w + 0.5, 2.8, 1.05, mat(ROOFS[(seed >> 3) % ROOFS.length])); roof.position.y = h; g.add(roof, box(0.5, 0.95, 0.06, mat('#6b3f22'), -w * 0.22, 0, 1.12));
  const glass = new THREE.MeshBasicMaterial({ color: live ? '#ffe08a' : '#24406b' }); for (const y of two ? [0.55, 1.7] : [0.6]) for (const x of y > 1 ? [-0.55, 0.55] : [w * 0.23]) g.add(box(0.55, 0.5, 0.06, glass, x, y, 1.12));
  g.add(box(3.9, 0.35, 0.07, mat('#ffffff'), 0, 0, 2.1), box(0.3, 0.7, 0.3, mat('#a5553a'), w * 0.25, h + 0.35, -0.4)); return { group: g, top: h + 1.7, chimney: [w * 0.25, h + 1.1, -0.4], glass };
}
function person(color) { const g = new THREE.Group(); const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.36, 4, 8), mat(color)); body.position.y = 0.36; const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), mat('#c98d62')); head.position.y = 0.8; g.add(body, head); return g; }
function car(kind) {
  const g = new THREE.Group(); const dark = mat('#1d2433'); const wheel = (x, z) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.12, 12), dark); o.rotation.x = Math.PI / 2; o.position.set(x, 0.17, z); return o; };
  if (kind === 'jeep') { g.add(box(2.1, 0.55, 0.85, mat('#e23b3b'), 0, 0.2), box(1.45, 0.42, 0.8, mat('#f6c945'), -0.3, 0.75), box(1.5, 0.08, 0.95, mat('#e8edf5'), -0.3, 1.17), box(0.1, 0.3, 0.6, mat('#e8edf5'), 1.05, 0.3)); for (const x of [-0.7, 0.72]) g.add(wheel(x, 0.42), wheel(x, -0.42)); } else if (kind === 'trike') { g.add(box(0.75, 0.6, 0.6, mat('#36b37e'), 0, 0.18, 0.4), box(0.85, 0.07, 0.75, mat('#ffffff'), 0, 0.95, 0.4), box(0.9, 0.18, 0.16, dark, 0, 0.3, -0.2)); const p = person('#3f6fd8'); p.position.set(-0.1, 0.3, -0.2); p.scale.setScalar(0.8); g.add(p, wheel(0.42, -0.2), wheel(-0.42, -0.2), wheel(0, 0.72)); } else { g.add(box(1.5, 0.35, 0.75, mat(kind), 0, 0.18), box(0.85, 0.32, 0.66, mat('#bfe0ff'), -0.08, 0.53)); for (const x of [-0.46, 0.46]) g.add(wheel(x, 0.36), wheel(x, -0.36)); }
  return g;
}
function trees(spots, r) {
  const g = new THREE.Group(); const m = new THREE.Matrix4(); const trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.09, 0.13, 0.9, 6), mat('#7a4e2c'), spots.length); const leaf = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.62, 1), mat('#3f9d57'), spots.length); const c = new THREE.Color();
  spots.forEach(([x, z], i) => { const s = 0.75 + r() * 0.7; m.makeScale(s, s, s).setPosition(x, 0.45 * s, z); trunk.setMatrixAt(i, m); m.makeScale(s, s * 1.15, s).setPosition(x, 1.35 * s, z); leaf.setMatrixAt(i, m); leaf.setColorAt(i, c.set('#3f9d57').offsetHSL((r() - 0.5) * 0.07, 0, (r() - 0.5) * 0.1)); }); g.add(trunk, leaf); return g;
}
const label = (home, text, act, on) => { const b = Object.assign(document.createElement('button'), { type: 'button', textContent: text }); b.style.setProperty('--tone', on ? '#2dff9a' : '#8fa6d0'); b.addEventListener('click', act); home.append(b); return b; };

// home: the box of the map. open(user): a house was tapped. Throws when the device has no 3D.
export function createTown(home, open) {
  const layer = Object.assign(document.createElement('div'), { className: 'town', hidden: true }); const names = Object.assign(document.createElement('div'), { className: 'globe-names' }); const note = Object.assign(document.createElement('p'), { className: 'town-note' });
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'low-power' }); renderer.setPixelRatio(Math.min(1.5, devicePixelRatio || 1)); const canvas = renderer.domElement; canvas.className = 'globe'; canvas.setAttribute('aria-hidden', 'true'); layer.append(canvas, names, note); home.append(layer);
  const scene = new THREE.Scene(); const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 400); const night = isNight(); const sky = night ? '#17306e' : '#9bd3ff'; scene.background = new THREE.Color(sky); scene.fog = new THREE.Fog(sky, 60, 150);
  scene.add(new THREE.HemisphereLight(night ? '#b4c9ff' : '#ffffff', night ? '#3a5288' : '#7fae6b', night ? 2.5 : 2.1)); const sun = new THREE.DirectionalLight(night ? '#b9ceff' : '#fff3d6', night ? 1.7 : 2.2); sun.position.set(20, 34, 16); scene.add(sun);
  const orb = new THREE.Mesh(new THREE.SphereGeometry(4, 24, 16), new THREE.MeshBasicMaterial({ color: night ? '#f3f0d8' : '#ffe27a', fog: false })); orb.position.set(-46, 44, -90); scene.add(orb);
  const clouds = Array.from({ length: 6 }, (_, i) => { const g = new THREE.Group(); const m = mat(night ? '#5d74a8' : '#ffffff', { transparent: true, opacity: 0.92 }); [[0, 0, 1.6], [1.6, -0.2, 1.2], [-1.5, -0.25, 1.1]].forEach(([x, y, s]) => { const b = new THREE.Mesh(new THREE.IcosahedronGeometry(s, 2), m); b.position.set(x, y, 0); g.add(b); }); g.position.set(-50 + i * 19, 17 + (i % 3) * 2.4, -26 + (i % 4) * 9); scene.add(g); return g; });
  const calm = matchMedia('(prefers-reduced-motion:reduce)'); let stage = new THREE.Group(); scene.add(stage); let moving = []; let tags = []; let sign = ''; let users = []; let place = null; let turnNo = 0;
  const eye = { a: 0.7, up: 0.62, far: 34, ta: 0.7, tu: 0.62, tf: 34, x: 0, z: 0, tx: 0, tz: 0 }; let idle = true;

  function clear() { stage.traverse((o) => { o.geometry?.dispose(); for (const m of [].concat(o.material || [])) m.dispose(); }); scene.remove(stage); stage = new THREE.Group(); scene.add(stage); moving = []; for (const t of tags) t.el.remove(); tags = []; }
  const walk = (o, path, speed, start = 0) => { const lens = path.slice(1).map((p, i) => Math.hypot(p[0] - path[i][0], p[1] - path[i][1])); const all = lens.reduce((a, b) => a + b, 0); stage.add(o); moving.push((t) => { let s = (start + t * speed) % all; let i = 0; while (i < lens.length - 1 && s > lens[i]) { s -= lens[i]; i++; } const k = lens[i] ? s / lens[i] : 0; const [a, b] = [path[i], path[i + 1]]; o.position.set(a[0] + (b[0] - a[0]) * k, 0.03, a[1] + (b[1] - a[1]) * k); o.rotation.y = Math.atan2(-(b[1] - a[1]), b[0] - a[0]); }); };
  const smoke = (x, y, z) => { const m = new THREE.MeshBasicMaterial({ color: '#e8eefc', transparent: true }); const puffs = [0, 1, 2].map((i) => { const p = new THREE.Mesh(new THREE.IcosahedronGeometry(0.2, 1), m.clone()); stage.add(p); return [p, i / 3]; }); m.dispose(); moving.push((t) => puffs.forEach(([p, off]) => { const k = (t * 0.28 + off) % 1; p.position.set(x + Math.sin(k * 4) * 0.25, y + k * 2.2, z); p.scale.setScalar(0.5 + k * 1.6); p.material.opacity = 0.75 * (1 - k); })); };

  /* ---------- the drawn town ---------- */
  const STREETS = [-9, 9]; const ROWS = 4; const COLS = 6;
  function drawTown() {
    const r = chance(7); const road = mat('#4a5468'); const line = mat('#f7e08a'); stage.add(new THREE.Mesh(new THREE.CylinderGeometry(33, 33.6, 0.6, 72), mat(night ? '#2f6b4a' : '#79c267')).translateY(-0.31)); const water = new THREE.Mesh(new THREE.CylinderGeometry(120, 120, 0.4, 64), mat(night ? '#12356e' : '#3f9fe0')); water.position.y = -0.75; stage.add(water);
    for (const z of STREETS) { stage.add(box(62, 0.04, 3.4, road, 0, 0, z)); for (let x = -28; x < 29; x += 4) stage.add(box(1.4, 0.045, 0.14, line, x, 0, z)); } stage.add(box(3.4, 0.042, 60, road, 0, 0, 0));
    const plots = []; for (let row = 0; row < ROWS; row++) for (let col = 0; col < COLS; col++) { const z = [-13.6, -4.4, 4.4, 13.6][row]; plots.push([(col < COLS / 2 ? -1 : 1) * (5 + (col % (COLS / 2)) * 6.4), z, row % 2 ? Math.PI : 0]); }
    plots.sort((a, b) => Math.hypot(a[0], a[1]) - Math.hypot(b[0], b[1]));
    users.slice(0, plots.length).forEach((u, i) => {
      const [x, z, face] = plots[i]; const seed = [...u.id].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 5); const h = house(seed, u.live); h.group.position.set(x, 0, z); h.group.rotation.y = face; stage.add(h.group); const side = face ? -1 : 1;
      if (u.live) { smoke(x + h.chimney[0] * side, h.chimney[1], z + h.chimney[2] * side); const p = person(WALLS[(seed >> 5) % WALLS.length]); walk(p, [[x - 1.5, z + 1.75 * side], [x + 1.5, z + 1.75 * side], [x - 1.5, z + 1.75 * side]], 0.7, i); const lamp = new THREE.PointLight('#ffd27a', night ? 14 : 0, 9); lamp.position.set(x, 1.4, z + 2 * side); stage.add(lamp); }
      const el = label(names, u.live ? `${u.name}, online` : u.name, () => { idle = false; eye.tx = x; eye.tz = z; eye.tf = 15; open(u); }, u.live); tags.push({ el, at: new THREE.Vector3(x, h.top + 0.5, z) });
    });
    plots.slice(users.length).forEach(([x, z, face], i) => { if (i % 4 === 3) return; const h = house(900 + i * 37, i % 3 === 0); h.group.position.set(x, 0, z); h.group.rotation.y = face; stage.add(h.group); }); // neighbours, without a name
    for (const [x, z] of plots.slice(users.length).filter((_, i) => i % 4 === 3)) { stage.add(box(3.2, 0.05, 2.8, mat('#c9a56b'), x, 0, z), box(0.08, 1, 0.08, mat('#8a5a33'), x - 1, 0, z), box(1.1, 0.55, 0.06, mat('#ffffff'), x - 0.5, 0.75, z)); }
    const store = new THREE.Group(); store.add(box(3, 1.7, 2.2, mat('#ffcf5a')), box(3.4, 0.1, 1.3, mat('#e23b3b'), 0, 1.65, 1.5), box(2.2, 0.8, 0.06, mat('#5b3a22'), 0, 0.55, 1.12), box(2.7, 0.45, 0.08, mat('#ffffff'), 0, 1.85, 1.1)); store.position.set(-25, 0, 13.6); stage.add(store);
    const church = new THREE.Group(); const white = mat('#fbf4e6'); const top = roofOf(4.4, 6.2, 1.7, mat('#b5523c')); top.position.y = 3; church.add(box(4, 3, 6, white), top, box(1.5, 6, 1.5, white, 0, 0, 3.4), box(0.14, 1.2, 0.14, mat('#e9b83b'), 0, 6, 3.4), box(0.7, 0.14, 0.14, mat('#e9b83b'), 0, 6.65, 3.4)); church.position.set(0, 0, -21); stage.add(church);
    [[-20, -20, 7], [20, -20, 9.5], [25, -14.5, 6], [21, 21, 7.5]].forEach(([x, z, h], i) => { stage.add(box(3.4, h, 3.4, mat(['#7aa7e8', '#e8b27a', '#9bd1c0', '#c7a6ea'][i]), x, 0, z)); const lit = new THREE.MeshBasicMaterial({ color: night ? '#ffe08a' : '#dff0ff' }); for (let y = 1; y < h - 0.6; y += 1.2) for (const dx of [-0.9, 0, 0.9]) if (r() > 0.25) stage.add(box(0.5, 0.6, 0.05, lit, x + dx, y, z + 1.72)); });
    stage.add(box(7, 0.05, 4.4, mat('#cf6b45'), 0.2, 0.01, 21), box(0.12, 2, 0.12, white, -3, 0, 21), box(0.1, 0.8, 1.1, white, -2.9, 1.7, 21)); const ball = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 10), mat('#ff8a2b')); stage.add(ball); moving.push((t) => ball.position.set(1.2 - (t * 0.6 % 1) * 3.9, 0.3 + Math.sin((t * 0.6 % 1) * Math.PI) * 2.6, 21)); [['#3f6fd8', 1.6, 21], ['#e23b3b', -0.6, 22]].forEach(([c, x, z], i) => { const p = person(c); p.position.set(x, 0, z); stage.add(p); moving.push((t) => { p.position.y = Math.max(0, Math.sin(t * 4 + i * 2)) * 0.35; }); });
    const spots = []; while (spots.length < 60) { const a = r() * 6.283; const d = 8 + r() * 23; const [x, z] = [Math.cos(a) * d, Math.sin(a) * d]; if (Math.abs(x) < 3 || STREETS.some((s) => Math.abs(z - s) < 2.6) || plots.some((p) => Math.hypot(p[0] - x, p[1] - z) < 2.9) || (Math.abs(x) < 5 && Math.abs(z) > 16) || [[-20, -20], [20, -20], [25, -14.5], [21, 21], [-25, 13.6]].some(([a1, b1]) => Math.hypot(a1 - x, b1 - z) < 3.4)) continue; spots.push([x, z]); } stage.add(trees(spots, r));
    walk(car('jeep'), [[-30, -8.2], [30, -8.2], [30, -9.8], [-30, -9.8], [-30, -8.2]], 4.4); walk(car('trike'), [[-29, 9.8], [29, 9.8], [29, 8.2], [-29, 8.2], [-29, 9.8]], 3.2, 20); walk(car('#4fdcee'), [[0.8, -16], [0.8, 17], [-0.8, 17], [-0.8, -16], [0.8, -16]], 3.6, 12); walk(car('#ff80c0'), [[-30, 9.8], [30, 9.8], [30, 8.2], [-30, 8.2], [-30, 9.8]], 5, 70);
    ['#ffab4d', '#a094ff', '#4fe09c'].forEach((c, i) => walk(person(c), [[-20 + i * 9, -6.7], [16, -6.7], [-20 + i * 9, -6.7]], 0.9 + i * 0.2, i * 7)); const boat = new THREE.Group(); boat.add(box(2.6, 0.4, 0.8, mat('#ffffff')), box(0.08, 2.2, 0.08, mat('#8a5a33'), 0, 0.3), roofOf(1.5, 0.05, 1.7, mat('#ff7566')).translateY(0.7)); stage.add(boat); moving.push((t) => { const a = t * 0.05; boat.position.set(Math.cos(a) * 40, -0.55 + Math.sin(t * 1.6) * 0.09, Math.sin(a) * 40); boat.rotation.y = -a - Math.PI / 2; });
    const plane = new THREE.Group(); plane.add(box(3.4, 0.5, 0.5, mat('#ffffff')), box(0.8, 0.08, 4, mat('#58b0ff'), 0.2, 0.2), box(0.5, 0.9, 0.08, mat('#58b0ff'), -1.4, 0.4)); stage.add(plane); moving.push((t) => { const k = (t * 0.045) % 1; plane.position.set(-70 + k * 140, 21, -34); });
    note.textContent = users.length ? 'Larawan lang ito, hindi ang totoong bahay nila. May pangalan ang bahay ng user, at may usok kapag online.' : 'Magkakaroon ng bahay dito ang bawat user na idadagdag mo.';
  }

  /* ---------- the real surroundings ---------- */
  async function drawReal(spot) {
    const my = ++turnNo; note.textContent = 'Kinukuha ang totoong mga gusali sa paligid…'; let found = null;
    try {
      const at = `(around:170,${spot.lat.toFixed(5)},${spot.lon.toFixed(5)})`; const answer = await fetch('https://overpass-api.de/api/interpreter', { method: 'POST', body: new URLSearchParams({ data: `[out:json][timeout:15];(way${at}[building];way${at}[highway];);out geom 700;` }), signal: AbortSignal.timeout(18e3) });
      if (!answer.ok) throw new Error(String(answer.status)); found = (await answer.json()).elements || [];
    } catch (error) { console.warn('Buildings', error); }
    if (my !== turnNo || place !== spot) return;
    clear(); stage.add(new THREE.Mesh(new THREE.CylinderGeometry(44, 44, 0.4, 72), mat(night ? '#2a4a45' : '#a9cf96')).translateY(-0.22)); const K = 0.2; const k = 111320 * Math.cos(spot.lat * Math.PI / 180); const to = (p) => [(p.lon - spot.lon) * k * K, -(p.lat - spot.lat) * 110540 * K]; let n = 0; const roads = []; const r = chance(11); const road = mat('#59647a');
    for (const w of found || []) {
      const pts = (w.geometry || []).map(to); if (w.tags?.highway) { const wide = /^(foot|path|steps|cycle)/.test(w.tags.highway) ? 0.5 : /^(primary|secondary|trunk)/.test(w.tags.highway) ? 2 : 1.2; for (let i = 1; i < pts.length; i++) { const [a, b] = [pts[i - 1], pts[i]]; const far = Math.hypot(b[0] - a[0], b[1] - a[1]); if (Math.hypot(...a) > 43 || Math.hypot(...b) > 43) continue; const o = box(far + wide * 0.6, 0.03, wide, road, (a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2); o.rotation.y = Math.atan2(-(b[1] - a[1]), b[0] - a[0]); stage.add(o); } if (wide > 1) roads.push(pts.filter((p) => Math.hypot(...p) < 43)); continue; }
      if (pts.length < 4 || n >= 260 || pts.some((p) => Math.hypot(...p) > 43)) continue; const high = (Number(w.tags?.height) || Number(w.tags?.['building:levels']) * 3 || 3.4 + r() * 2.4) * K; const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, -z))), { depth: high, bevelEnabled: false }); g.rotateX(-Math.PI / 2); stage.add(new THREE.Mesh(g, [mat(ROOFS[n % ROOFS.length]), mat(WALLS[n % WALLS.length])])); n++;
    }
    roads.filter((p) => p.length > 1).slice(0, 5).forEach((p, i) => { const c = car(['jeep', 'trike', '#4fdcee', '#ff80c0', '#ffab4d'][i]); c.scale.setScalar(0.5); walk(c, [...p, ...[...p].reverse().slice(1)], 1.6 + i * 0.3, i * 5); });
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.93, 1, 64).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffd968', transparent: true, side: THREE.DoubleSide })); ring.position.y = 0.09; ring.scale.setScalar(Math.min(42, Math.max(1, spot.within * K))); const pin = new THREE.Group(); const gold = new THREE.MeshBasicMaterial({ color: '#ffd968' }); const tip = new THREE.Mesh(new THREE.ConeGeometry(0.5, 1.5, 20), gold); tip.rotation.x = Math.PI; tip.position.y = 0.8; const head = new THREE.Mesh(new THREE.SphereGeometry(0.62, 20, 16), gold); head.position.y = 1.7; pin.add(tip, head); stage.add(ring, pin); moving.push((t) => { pin.position.y = 2.6 + Math.abs(Math.sin(t * 2.2)) * 0.8; ring.material.opacity = 0.55 + Math.sin(t * 3) * 0.4; });
    const el = label(names, spot.name, () => {}, true); tags.push({ el, at: new THREE.Vector3(0, 6.2, 0) }); const near = `Nasa loob ng ${Math.round(spot.within)} metro ang GPS, kaya hindi tiyak kung aling bahay.`;
    note.textContent = !found ? 'Hindi makuha ang mga gusali ngayon. Subukan ang Kalye o Google Maps.' : n ? `${n} totoong gusali mula sa OpenStreetMap. ${near}` : `Wala pang iginuhit na gusali ang OpenStreetMap dito. Subukan ang Google Maps. ${near}`;
  }
  function draw() { const now = place ? `real ${place.lat},${place.lon}` : JSON.stringify(users.map((u) => [u.id, u.name, u.live])); if (now === sign) return; sign = now; if (place) { Object.assign(eye, { tx: 0, tz: 0, tf: 30 }); drawReal(place); } else { turnNo++; clear(); drawTown(); } }

  let before = 0; let size = ''; const v = new THREE.Vector3(); let slow = 0;
  function loop(now) {
    nextPicture(loop, slow > 20 ? 60 : 33, home); if (layer.hidden || document.hidden || !home.clientWidth || now - before < (slow > 20 ? 60 : 30)) return; const box_ = home.getBoundingClientRect(); if (box_.bottom < 0 || box_.top > innerHeight) return;
    const gap = now - before; before = now; const dt = Math.min(0.1, gap / 1000); slow = Math.max(0, Math.min(60, slow + (gap > 75 && gap < 1000 ? 1 : -0.5))); if (slow === 20) renderer.setPixelRatio(1); // an old computer: fewer dots, fewer pictures
    const is = `${home.clientWidth}x${home.clientHeight}`; if (is !== size) { size = is; renderer.setSize(home.clientWidth, home.clientHeight, false); camera.aspect = home.clientWidth / home.clientHeight; camera.updateProjectionMatrix(); }
    const t = calm.matches ? 3 : now / 1000; if (idle && !calm.matches) eye.ta += dt * 0.05; const k = 1 - Math.exp(-dt * 6); eye.a += (eye.ta - eye.a) * k; eye.up += (eye.tu - eye.up) * k; eye.far += (eye.tf - eye.far) * k; eye.x += (eye.tx - eye.x) * k; eye.z += (eye.tz - eye.z) * k;
    const far = eye.far * Math.max(1, 1.15 / camera.aspect); camera.position.set(eye.x + Math.sin(eye.a) * Math.cos(eye.up) * far, 1 + Math.sin(eye.up) * far, eye.z + Math.cos(eye.a) * Math.cos(eye.up) * far); camera.lookAt(eye.x, 1, eye.z);
    for (const m of moving) m(t); clouds.forEach((c, i) => { c.position.x = ((t * (0.5 + i * 0.07) + i * 19) % 110) - 55; }); renderer.render(scene, camera);
    const taken = []; for (const tag of tags) { v.copy(tag.at).project(camera); const [x, y] = [(v.x + 1) / 2 * home.clientWidth, (1 - v.y) / 2 * home.clientHeight]; const seen = v.z < 1 && x > 6 && x < home.clientWidth - 6 && y > 26 && y < home.clientHeight && !taken.some(([a, b]) => Math.abs(a - x) < 92 && Math.abs(b - y) < 32); tag.el.hidden = !seen; if (seen) { taken.push([x, y]); tag.el.style.transform = `translate(${Math.round(x)}px,${Math.round(y)}px) translate(-50%,-100%)`; } }
  }
  requestAnimationFrame(loop);
  const fingers = new Map(); const near = (by) => { idle = false; eye.tf = Math.min(62, Math.max(8, eye.tf * by)); };
  canvas.addEventListener('pointerdown', (e) => { idle = false; fingers.set(e.pointerId, [e.clientX, e.clientY]); canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', (e) => { const from = fingers.get(e.pointerId); if (!from) return; const other = [...fingers].find(([id]) => id !== e.pointerId)?.[1]; const to = [e.clientX, e.clientY]; if (other) { const d = (a) => Math.max(1, Math.hypot(a[0] - other[0], a[1] - other[1])); near(d(from) / d(to)); } else { eye.ta -= (to[0] - from[0]) * 0.006; eye.tu = Math.min(1.35, Math.max(0.16, eye.tu + (to[1] - from[1]) * 0.005)); } fingers.set(e.pointerId, to); });
  for (const end of ['pointerup', 'pointercancel']) canvas.addEventListener(end, (e) => fingers.delete(e.pointerId));
  return {
    set(list) { users = [...list].sort((a, b) => a.at - b.at); if (!layer.hidden && !place) draw(); }, near,
    show(on, spot = null) { layer.hidden = !on; if (!on) return; if (place !== spot || !spot) { place = spot; if (!spot) { idle = true; Object.assign(eye, { tx: 0, tz: 0, tf: 34 }); } } draw(); },
  };
}
