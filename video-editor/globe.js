// The 3D map of the Control page: the earth, and the Philippines in relief. Everything is drawn from the outlines in worldmap.js; no map service is asked,
// so nobody outside hears which places are looked at.
import { next as nextPicture } from './pace.js';
import * as THREE from './vendor/three.js';
import { PHILIPPINES, WORLD } from './worldmap.js';

const rad = Math.PI / 180;
export const TONES = { live: '#2dff9a', user: '#4fe09c', gps: '#ffd968', open: '#58b0ff', in: '#a094ff', wrong: '#ff7566' };
const onGlobe = (lat, lon, r = 1) => new THREE.Vector3(r * Math.cos(lat * rad) * Math.sin(lon * rad), r * Math.sin(lat * rad), r * Math.cos(lat * rad) * Math.cos(lon * rad));
const FLAT = 1 / 8.4; const onPh = (lat, lon, z = 0) => new THREE.Vector3((lon - 122) * 0.976 * FLAT, (lat - 12.4) * FLAT, z);
const inPh = (p) => p.lat > 4 && p.lat < 21.5 && p.lon > 116 && p.lon < 127.5;

function earth() {
  const c = Object.assign(document.createElement('canvas'), { width: 4096, height: 2048 }); const x = c.getContext('2d');
  const sea = x.createLinearGradient(0, 0, 0, 2048); sea.addColorStop(0, '#0c2450'); sea.addColorStop(0.5, '#0d2f66'); sea.addColorStop(1, '#0a1d42'); x.fillStyle = sea; x.fillRect(0, 0, 4096, 2048);
  x.strokeStyle = '#3f8cff2e'; x.lineWidth = 2; for (let i = 0; i <= 24; i++) { x.beginPath(); x.moveTo(i * 4096 / 24, 0); x.lineTo(i * 4096 / 24, 2048); x.stroke(); } for (let i = 1; i < 12; i++) { x.beginPath(); x.moveTo(0, i * 2048 / 12); x.lineTo(4096, i * 2048 / 12); x.stroke(); }
  const k = 4096 / 360; const land = (d, unit, fill, line, w) => { x.save(); x.translate(2048, 1024); x.scale(k / unit, k / unit); const p = new Path2D(d); x.fillStyle = fill; x.fill(p); x.strokeStyle = line; x.lineWidth = w * unit / k; x.stroke(p); x.restore(); };
  land(WORLD, 10, '#2a62b8', '#7fc4ff', 2.4); land(PHILIPPINES, 100, '#ff9d5c', '#ffe0c2', 1.6);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
// Reads the outline (M x y, then steps) into shapes in the units of the relief.
function islands() {
  return PHILIPPINES.split('M').filter(Boolean).map((part) => { const n = part.match(/-?\d+/g).map(Number); let [x, y] = n; const pts = [onPh(-y / 100, x / 100)]; for (let i = 2; i < n.length - 1; i += 2) { x += n[i]; y += n[i + 1]; pts.push(onPh(-y / 100, x / 100)); } return pts.length > 2 ? new THREE.Shape(pts.map((p) => new THREE.Vector2(p.x, p.y))) : null; }).filter(Boolean);
}

// home: the box of the map; choose(place): a place was tapped. Returns { set(places), view(name), focus(place), here } or throws when the device has no 3D.
export function createGlobe(home, choose) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' }); renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1));
  const canvas = renderer.domElement; canvas.className = 'globe'; canvas.setAttribute('aria-hidden', 'true'); const names = Object.assign(document.createElement('div'), { className: 'globe-names' }); home.prepend(canvas, names);
  const scene = new THREE.Scene(); const camera = new THREE.PerspectiveCamera(36, 1, 0.01, 50); scene.add(new THREE.HemisphereLight('#cfe4ff', '#0a1938', 2.1)); const sun = new THREE.DirectionalLight('#ffffff', 2); sun.position.set(-2, 2.5, 3); scene.add(sun);
  const world = new THREE.Group(); const ph = new THREE.Group(); scene.add(world, ph);
  world.add(new THREE.Mesh(new THREE.SphereGeometry(1, 96, 64).rotateY(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: earth(), roughness: 0.75, metalness: 0.1 })));
  scene.add(Object.assign(new THREE.Mesh(new THREE.SphereGeometry(1.16, 64, 48), new THREE.ShaderMaterial({ transparent: true, side: THREE.BackSide, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: 'varying vec3 n; void main(){ n=normalize(normalMatrix*normal); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec3 n; void main(){ gl_FragColor=vec4(.25,.72,1.,pow(max(0.,-n.z),2.2)*.85); }' })), { name: 'air' }));
  const air = scene.getObjectByName('air');
  const land = new THREE.Mesh(new THREE.ExtrudeGeometry(islands(), { depth: 0.055, bevelEnabled: true, bevelSize: 0.004, bevelThickness: 0.008, bevelSegments: 1 }), [new THREE.MeshStandardMaterial({ color: '#3f86e6', roughness: 0.6 }), new THREE.MeshStandardMaterial({ color: '#1c4a93', roughness: 0.8 })]); ph.add(land);
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 2.5), new THREE.MeshStandardMaterial({ color: '#0b2148', roughness: 0.4, metalness: 0.3 })); sea.position.z = -0.01; ph.add(sea);
  const net = new THREE.GridHelper(2.3, 23, '#2f6fd0', '#1b3f7c'); net.rotation.x = Math.PI / 2; net.position.z = -0.005; net.material.transparent = true; net.material.opacity = 0.55; ph.add(net);

  // Small things that move: boats, a plane and clouds, and houses where the large cities are.
  const life = []; const paint = (c) => new THREE.MeshLambertMaterial({ color: c }); const block = (w, d, h, c) => new THREE.Mesh(new THREE.BoxGeometry(w, d, h), paint(c));
  [[14.6, 121], [16.41, 120.6], [10.32, 123.9], [7.07, 125.6], [10.7, 122.56], [6.92, 122.08], [13.14, 123.74], [11.24, 125], [8.48, 124.65], [9.74, 118.74], [18.2, 120.59], [17.61, 121.73]].forEach(([lat, lon], c) => { for (let i = 0; i < (c ? 5 : 9); i++) { const a = i * 2.4; const far = 0.021 * Math.sqrt(i); const at = onPh(lat, lon, 0.063); const h = 0.016 + ((i * 7 + c) % 5) * (c ? 0.004 : 0.012); const b = block(0.018, 0.018, h, ['#fff1d0', '#ffd9c7', '#cfe8ff', '#d9f2d0'][(i + c) % 4]); b.position.set(at.x + Math.cos(a) * far, at.y + Math.sin(a) * far, at.z + h / 2); const roof = new THREE.Mesh(new THREE.ConeGeometry(0.0165, 0.014, 4).rotateX(Math.PI / 2).rotateZ(Math.PI / 4), paint(['#e0533f', '#2f7fd0', '#3d9a63'][(i + c) % 3])); roof.position.set(b.position.x, b.position.y, at.z + h + 0.007); ph.add(b, roof); } });
  [[0.55, 0.1, 0.2, 0.11], [-0.62, 0.28, 0.17, -0.09], [0.1, -0.02, 0.06, 0.2], [-0.3, -0.62, 0.2, 0.08]].forEach(([x, y, r, speed], i) => { const g = new THREE.Group(); const hull = block(0.03, 0.011, 0.007, '#ffffff'); const deck = block(0.012, 0.008, 0.008, ['#ff7566', '#ffd968', '#4fe09c', '#ffab4d'][i]); deck.position.z = 0.007; g.add(hull, deck); g.scale.setScalar(1.7); ph.add(g); life.push((t) => { const a = t * speed + i * 2; g.position.set(x + Math.cos(a) * r, y + Math.sin(a) * r, 0.004 + Math.sin(t * 2 + i) * 0.0015); g.rotation.z = a + (speed > 0 ? Math.PI / 2 : -Math.PI / 2); }); });
  const plane = new THREE.Group(); plane.add(block(0.05, 0.008, 0.008, '#ffffff'), block(0.012, 0.055, 0.002, '#7cd7ff')); plane.scale.setScalar(1.5); ph.add(plane); life.push((t) => { const k = (t * 0.05) % 1; plane.position.set(-0.9 + k * 1.8, 0.75 - k * 1.5, 0.3); plane.rotation.z = -0.69; });
  const puff = new THREE.MeshLambertMaterial({ color: '#ffffff', transparent: true, opacity: 0.5 }); [0, 1, 2, 3, 4].forEach((i) => { const g = new THREE.Group(); [[0, 0, 0.045], [0.05, 0.008, 0.032], [-0.045, 0.004, 0.03]].forEach(([x, y, r]) => { const b = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 2), puff); b.position.set(x, y, 0); b.scale.z = 0.55; g.add(b); }); ph.add(g); life.push((t) => g.position.set(((t * (0.012 + i * 0.003) + i * 0.45) % 2.2) - 1.1, -0.8 + i * 0.4, 0.24 + (i % 2) * 0.05)); });

  let mode = 'world'; const turn = { x: 0.25, y: -2.1, far: 3.6, tx: 0.22, ty: -2.13, tf: 3.6 }; const tilt = { x: -0.72, y: 0, far: 3.1, tx: -0.72, ty: 0, tf: 3.1, px: 0, py: 0 };
  let places = []; let pins = []; let picked = null; let idle = true; let dirty = true; const calm = matchMedia('(prefers-reduced-motion:reduce)');
  const stem = new THREE.CylinderGeometry(1, 1, 1, 10).translate(0, 0.5, 0); const ball = new THREE.SphereGeometry(1, 18, 14); const disc = new THREE.RingGeometry(0.72, 1, 40); const UP = new THREE.Vector3(0, 1, 0); const OUT = new THREE.Vector3(0, 0, 1);
  function build() {
    for (const p of pins) { p.group.removeFromParent(); p.label.remove(); p.paint.dispose(); p.ring.material.dispose(); }
    pins = places.filter((p) => mode === 'world' || inPh(p)).map((place) => {
      const paint = new THREE.MeshBasicMaterial({ color: TONES[place.tone] }); const group = new THREE.Group(); const high = (mode === 'world' ? 0.1 : 0.16) + Math.min(6, place.n) * (mode === 'world' ? 0.022 : 0.02);
      const [base, out] = mode === 'world' ? [onGlobe(place.lat, place.lon), onGlobe(place.lat, place.lon)] : [onPh(place.lat, place.lon, 0.06), OUT];
      const s = new THREE.Mesh(stem, paint); s.scale.set(0.006, high, 0.006); s.quaternion.setFromUnitVectors(UP, out); const b = new THREE.Mesh(ball, paint); b.scale.setScalar(0.021); b.position.copy(out).multiplyScalar(high);
      const ring = new THREE.Mesh(disc, new THREE.MeshBasicMaterial({ color: TONES[place.tone], transparent: true, side: THREE.DoubleSide, depthWrite: false })); ring.quaternion.setFromUnitVectors(OUT, out); ring.position.copy(out).multiplyScalar(0.004);
      group.position.copy(base); group.add(s, b, ring); (mode === 'world' ? world : ph).add(group);
      const label = Object.assign(document.createElement('button'), { type: 'button', textContent: place.title }); label.style.setProperty('--tone', TONES[place.tone]); label.addEventListener('click', () => { focus(place); choose(place); }); names.append(label);
      return { place, group, ring, label, paint, top: base.clone().addScaledVector(out, high), out: out.clone() };
    });
    dirty = true;
  }
  const v = new THREE.Vector3(); const w = new THREE.Vector3();
  function write() { // the names follow their pins; one that is behind the earth or on top of another is left out
    const [wide, high] = [home.clientWidth, home.clientHeight]; const taken = []; const root = mode === 'world' ? world : ph; root.updateWorldMatrix(true, false);
    for (const p of [...pins].sort((a, b) => (b.place === picked) - (a.place === picked) || b.place.n - a.place.n)) {
      v.copy(p.top).applyMatrix4(root.matrixWorld); let seen = true;
      if (mode === 'world') { w.copy(p.out).transformDirection(root.matrixWorld); seen = w.dot(camera.position.clone().sub(v).normalize()) > 0.12; }
      v.project(camera); const [x, y] = [(v.x + 1) / 2 * wide, (1 - v.y) / 2 * high]; seen &&= x > 10 && x < wide - 10 && y > 24 && y < high - 6 && !taken.some(([a, b]) => Math.abs(a - x) < 104 && Math.abs(b - y) < 34);
      p.label.hidden = !seen; if (!seen) continue; taken.push([x, y]); p.label.classList.toggle('on', p.place === picked); p.label.style.transform = `translate(${Math.round(x)}px,${Math.round(y)}px) translate(-50%,-125%)`;
    }
  }
  let size = ''; let before = 0; let slow = 0; let frames = 0; let paused = false;
  function loop(now) {
    nextPicture(loop, slow > 20 ? 70 : 33, home); if (document.hidden || paused || !home.clientWidth || now - before < (slow > 20 ? 70 : 30)) return; const gap = now - before; slow = Math.max(0, Math.min(60, slow + (gap > 80 && gap < 1000 ? 1 : -0.5))); if (slow === 20) renderer.setPixelRatio(1); const dt = Math.min(0.1, (now - before) / 1000); before = now;
    const is = `${home.clientWidth}x${home.clientHeight}`; if (is !== size) { size = is; renderer.setSize(home.clientWidth, home.clientHeight, false); camera.aspect = home.clientWidth / home.clientHeight; camera.updateProjectionMatrix(); dirty = true; }
    const s = mode === 'world' ? turn : tilt; if (idle && !calm.matches && mode === 'world') { s.ty += dt * 0.09; dirty = true; }
    const near = Math.abs(s.tx - s.x) + Math.abs(s.ty - s.y) + Math.abs(s.tf - s.far); if (near > 0.0006) { const k = 1 - Math.exp(-dt * 7); s.x += (s.tx - s.x) * k; s.y += (s.ty - s.y) * k; s.far += (s.tf - s.far) * k; dirty = true; }
    const box = home.getBoundingClientRect(); if ((!dirty && calm.matches) || box.bottom < 0 || box.top > innerHeight) return; dirty = false; frames++;
    const fit = Math.max(1, 1.02 / camera.aspect); world.visible = air.visible = mode === 'world'; ph.visible = mode === 'ph';
    if (mode === 'world') { world.rotation.set(s.x, s.y, 0); camera.position.set(0, 0, s.far * fit); } else { ph.rotation.set(s.x, 0, s.y); ph.position.set(0, 0, 0); ph.position.copy(v.set(-s.px, -s.py, 0).applyEuler(ph.rotation)); camera.position.set(0, 0, s.far * fit * 0.86); }
    camera.lookAt(0, 0, 0);
    if (mode === 'ph') for (const move of life) move(calm.matches ? 4 : now / 1000);
    pins.forEach((p, i) => { const t = calm.matches ? 0.5 : ((now / 1700 + i * 0.37) % 1); p.ring.scale.setScalar((mode === 'world' ? 0.03 : 0.04) * (0.5 + t * 1.6)); p.ring.material.opacity = 1 - t; });
    renderer.render(scene, camera); write();
  }
  requestAnimationFrame(loop);

  const fingers = new Map(); const limit = () => (mode === 'world' ? [1.35, 5] : [0.7, 4]);
  canvas.addEventListener('pointerdown', (e) => { idle = false; fingers.set(e.pointerId, [e.clientX, e.clientY]); canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', (e) => {
    const from = fingers.get(e.pointerId); if (!from) return; const other = [...fingers].find(([id]) => id !== e.pointerId)?.[1]; const s = mode === 'world' ? turn : tilt; const to = [e.clientX, e.clientY]; const [dx, dy] = [to[0] - from[0], to[1] - from[1]];
    if (other) { const far = (a) => Math.max(1, Math.hypot(a[0] - other[0], a[1] - other[1])); s.tf = Math.min(limit()[1], Math.max(limit()[0], s.tf * far(from) / far(to))); } else { const k = 0.0052 * (mode === 'world' ? Math.max(0.12, s.far - 1) / 2.4 : 0.7); s.ty += dx * k; s.tx = mode === 'world' ? Math.min(1.35, Math.max(-1.35, s.tx + dy * k)) : Math.min(0, Math.max(-1.25, s.tx + dy * k)); }
    fingers.set(e.pointerId, to); dirty = true;
  });
  for (const end of ['pointerup', 'pointercancel']) canvas.addEventListener(end, (e) => fingers.delete(e.pointerId));
  const near = (by) => { idle = false; const s = mode === 'world' ? turn : tilt; s.tf = Math.min(limit()[1], Math.max(limit()[0], s.tf * by)); };
  canvas.addEventListener('wheel', (e) => { if (!e.ctrlKey && !home.matches(':focus-within,.used')) return; e.preventDefault(); near(e.deltaY > 0 ? 1.12 : 0.89); }, { passive: false });
  canvas.addEventListener('click', () => home.classList.add('used')); home.addEventListener('pointerleave', () => home.classList.remove('used'));
  function focus(place) {
    picked = place; idle = false; dirty = true;
    if (mode === 'ph' && !inPh(place)) view('world');
    if (mode === 'world') { turn.tx = place.lat * rad; const want = -place.lon * rad; turn.ty = want + Math.round((turn.ty - want) / (2 * Math.PI)) * 2 * Math.PI; turn.tf = Math.min(turn.tf, 2.6); } else { const at = onPh(place.lat, place.lon); tilt.px = at.x; tilt.py = at.y; tilt.tf = Math.min(tilt.tf, 1.9); }
  }
  function view(name) { if (name === mode) { if (name === 'ph') Object.assign(tilt, { tx: -0.72, ty: 0, tf: 3.1, px: 0, py: 0 }); else { turn.tf = 3.6; idle = true; } dirty = true; return; } mode = name; if (name === 'ph') Object.assign(tilt, { x: -0.1, far: 4.4, tx: -0.72, ty: 0, tf: 3.1, px: 0, py: 0 }); build(); }
  return { set(list) { places = list; picked = null; build(); }, view, focus, near, mode: () => mode, frames: () => frames, pause(on) { paused = on; dirty = true; } };
}
