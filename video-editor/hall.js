// The 3D office on the page: the picture, the camera, a button on every robot, and the panels around it. office.js speaks to it as it does to the drawn office of floor.js.
import { toneOf } from './crew.js';
import { createBots } from './hall-bots.js';
import { createMonitor, fingerprint, glitch, glowOf, welcome } from './hall-extra.js';
import { createFx, createWindows } from './hall-fx.js';
import { createMind } from './hall-mind.js';
import { CORE, costAt, GROUPS, ROOM, SEATS, TABLE, TABLES } from './hall-plan.js';
import { createRoom } from './hall-room.js';
import { key, make } from './pins.js';

const { abs, cos, max, min, PI, sin } = Math;
const LABEL = { working: 'Gumagawa', todo: 'May gawain', ready: 'May natapos', alert: 'Kailangan ka' };
const DOES = { sit: 'Nasa mesa', type: 'Gumagawa sa computer', walk: 'Naglalakad', drink: 'Nagkakape', touch: 'Tinitingnan ang makina', look: 'Nakatanaw sa bintana', write: 'Nasa board', water: 'Nag-aalaga ng halaman', stand: 'Nakikipag-usap', wave: 'Nasa harap mo', dance: 'Sumasayaw', reach: 'Naglalaro', crouch: 'Nagtatago', portal: 'Dumadaan sa portal' };
const THINKS = /iniisip|nag-iisip|sinusuri|tinitingnan|sinusulat|isinusulat|naghahanap|hinahanap|binabasa|pinapanood|pinag-aaralan|pinaplano|think/i;
const ICONS = { hand: 'M8 12V6a1.500 1.500 0 0 1 3 0v5-7a1.500 1.500 0 0 1 3 0v7-5a1.500 1.500 0 0 1 3 0v8c0 4-2 6-5.500 6S7 19 5 15.500c-.8-1.500 1-2.500 2-1.300z', fit: 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5', tags: 'M4 5h16v14H4zM4 12h16M12 5v14', less: 'M5 12h14', core: 'M12 4v3M12 17v3M4 12h3M17 12h3M12 11.900v.2', more: 'M5 12h14M12 5v14', list: 'M4 6h16M4 12h16M4 18h10', stop: 'M8 5v14M16 5v14', go: 'M8 5l11 7-11 7z', radar: 'M12 12l6-6M12 3a9 9 0 1 0 9 9M12 7.500a4.500 4.500 0 1 0 4.500 4.500', scan: 'M4 8V4h4M20 8V4h-4M4 16v4h4M20 16v4h-4M4 12h16', shield: 'M12 3l7.500 3v5.500c0 4.500-3 7.700-7.500 9.500-4.500-1.800-7.500-5-7.500-9.500V6z', net: 'M12 5v5M6 18l4.500-5M18 18l-4.500-5M12 3.500v.1M5 19.500v.1M19 19.500v.1M12 12v.1', sys: 'M3 12h4l2.500-7 4.500 14 2.500-7h4.500' };
const svg = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
const tool = (icon, name, act) => { const b = key('', act, 'hall-tool'); b.innerHTML = svg(ICONS[icon]); b.title = name; b.setAttribute('aria-label', name); return b; };
const face = (id) => { const f = make('i', '', 'bot-face'); f.style.setProperty('--tone', SEATS.get(id)?.group.color || toneOf(id)); f.append(make('b'), make('b')); return f; };

// Can this device show it? A computer that would have to draw it without a graphics chip keeps the drawn office.
export function canHall() {
  const asked = localStorage.getItem('office-3d'); if (asked === '0') return false;
  try { const c = document.createElement('canvas'); const gl = c.getContext('webgl2', { failIfMajorPerformanceCaveat: asked !== '1' }); gl?.getExtension('WEBGL_lose_context')?.loseContext(); return Boolean(gl); } catch { return false; }
}

// host, chiefs, bots: [id, name, job]. pick(id): the owner wants to speak to that bot.
export async function createHall(root, host, chiefs, bots, pick) {
  const T = await import('./vendor/three.js'); const everyone = [host, ...chiefs, ...bots].filter(([id]) => SEATS.has(id)); const calm = matchMedia('(prefers-reduced-motion:reduce)'); const small = matchMedia('(max-width:1099px)');
  const hall = make('div', '', 'hall'); const list = make('nav', '', 'hall-list'); list.setAttribute('aria-label', 'Mga bot ng opisina'); const stage = make('div', '', 'hall-stage'); const info = make('aside', '', 'hall-info'); info.setAttribute('aria-label', 'Napiling bot'); const canvas = make('canvas'); canvas.setAttribute('aria-hidden', 'true'); const tags = make('div', '', 'hall-tags');
  stage.append(canvas, tags); hall.append(list, stage, info);
  const renderer = new T.WebGLRenderer({ canvas, antialias: devicePixelRatio < 2, powerPreference: 'high-performance' }); renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.12;
  const scene = new T.Scene(); { const c = Object.assign(document.createElement('canvas'), { width: 512, height: 512 }); const x = c.getContext('2d'); const g = x.createLinearGradient(0, 0, 0, 512); g.addColorStop(0, '#060b1c'); g.addColorStop(0.3, '#10264a'); g.addColorStop(0.42, '#16406a'); g.addColorStop(0.6, '#0a1a30'); g.addColorStop(1, '#060d18'); x.fillStyle = g; x.fillRect(0, 0, 512, 512); for (let i = 0; i < 130; i++) { const y = Math.random() ** 1.5 * 200; x.fillStyle = `rgba(190,230,255,${0.2 + Math.random() * 0.7})`; x.beginPath(); x.arc(Math.random() * 512, y, 0.4 + Math.random() * 0.8, 0, 7); x.fill(); } const sky = new T.CanvasTexture(c); sky.colorSpace = T.SRGBColorSpace; scene.background = sky; } scene.fog = new T.Fog('#0b1420', 44, 80); const camera = new T.PerspectiveCamera(36, 1, 0.3, 90);
  // Soft light from all sides, as on polished plastic: a small room of lamps that is seen only in the reflections.
  const lamps = new T.Scene(); const lamp = (color, w, h, x, y, z) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(color).multiplyScalar(3.2), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); lamps.add(m); }; lamps.background = new T.Color('#25384a'); lamp('#ffffff', 7, 4, 0, 8, 2); lamp('#bfeaff', 4, 6, -8, 2, 3); lamp('#ffe2c4', 5, 4, 8, 3, -1); lamp('#58d8ff', 5, 3, 0, 1, -8); const pm = new T.PMREMGenerator(renderer); scene.environment = pm.fromScene(lamps, 0.05).texture; scene.environmentIntensity = 0.62; pm.dispose();
  scene.add(new T.HemisphereLight('#d8eeff', '#2a3c4e', 1.25)); const sun = new T.DirectionalLight('#fff3e2', 1.9); sun.position.set(9, 13, 9); scene.add(sun); const blue = new T.PointLight('#38d2ff', 26, 13, 1.7); blue.position.set(CORE.x, 2.2, CORE.z + 0.4); scene.add(blue);
  const tones = Object.fromEntries(everyone.map(([id]) => [id, SEATS.get(id).group.color])); const room = createRoom(T, scene, tones);
  const seats = new Map(); let chosen = ''; let names = localStorage.getItem('office-names') === '1'; let panning = false; let follow = ''; let asked = false;
  let fx = null; const history = []; let waited = 0; const mind = createMind(everyone.map(([id]) => id), { say: (id, words, ms) => speak(seats.get(id), words, ms), spark: (kind, b) => { if (kind === 'dust') fx?.crumble(b); else room.pulse(0.7); } }); const cast = [...mind.bots.values()]; const crew = createBots(T, scene, cast, cast.map((b) => SEATS.get(b.id).group.color), room.plastic);
  fx = createFx(T, scene, cast, cast.map((b) => SEATS.get(b.id).group.color), crew.parts, room.time);
  const word = (text) => (window.siteText ? window.siteText(text) : text); // the pictures are painted, so their words are translated here
  const screens = createWindows(T, scene, [{ at: [-8.6, 3.5, -7.4], yaw: 0.5, name: () => word('Bot log'), color: '#38d2ff' }, { at: [8.6, 3.5, -7.4], yaw: -0.5, name: () => word('Lagay ng system'), color: '#a78bff' }, { at: [-10.6, 3.3, 1.2], yaw: 1.25, name: () => word('Mga gawain'), color: '#35d3a4' }]);
  // Small lights that travel between two that work together, and a ball for the games.
  const DOTS = 72; const dots = new T.InstancedMesh(new T.SphereGeometry(0.05, 8, 6), new T.MeshBasicMaterial({ toneMapped: false, transparent: true, opacity: 0.95 }), DOTS); dots.frustumCulled = false; dots.instanceMatrix.setUsage(T.DynamicDrawUsage); for (let i = 0; i < DOTS; i++) dots.setColorAt(i, new T.Color('#fff')); scene.add(dots); const ball = new T.Mesh(new T.SphereGeometry(0.2, 20, 14), new T.MeshStandardMaterial({ color: '#ffb340', roughness: 0.35 })); ball.visible = false; scene.add(ball);

  /* ---------- a button on every robot ---------- */

  for (const [id, title, job] of everyone) {
    const seat = make('button', '', 'seat'); seat.type = 'button'; seat.dataset.id = id; const group = SEATS.get(id).group; seat.style.setProperty('--tone', group.color); const bubble = make('span', '', 'bubble'); bubble.setAttribute('aria-hidden', 'true'); const tag = make('span', '', 'tag'); tag.setAttribute('aria-hidden', 'true'); const words = make('small'); tag.append(make('b', title), words); seat.append(tag, bubble);
    const row = key('', () => choose(id, true)); row.style.setProperty('--tone', group.color); const state = make('small', job); const name = make('span'); name.append(make('strong', title), state); row.append(face(id), name, make('i', '', 'dot')); row.setAttribute('aria-label', title);
    seat.addEventListener('click', () => { if (!moved) choose(id); }); tags.append(seat); seats.set(id, { id, seat, title, job, group, bubble, words, row, line: state, bot: mind.bots.get(id), duty: false, state: null, words_: '', speech: '', picture: null });
  }
  for (const g of GROUPS) { const part = make('section'); part.style.setProperty('--tone', g.color); const box = make('div'); box.append(...g.bots.filter((id) => seats.has(id)).map((id) => seats.get(id).row)); part.append(make('h3', g.name), box); list.append(part); }
  // On a wide screen a click shows the bot in the panel; where there is no room for one it opens the desk at once.
  function choose(id, near = false) {
    const s = seats.get(id); if (!s) return; if (small.matches || document.body.classList.contains('side-open')) { hall.classList.remove('listed'); pick(id); return; }
    chosen = id; asked = true; for (const o of seats.values()) { o.row.setAttribute('aria-pressed', String(o.id === id)); o.seat.classList.toggle('chosen', o.id === id); } mind.feel(id, 'love', 1.6); draw(); if (near) look(id);
  }

  /* ---------- the panel of the chosen bot ---------- */

  const shown = {};
  function draw() {
    const s = seats.get(chosen) || seats.get(host[0]); chosen = s.id; const top = make('div', '', 'info-top'); const title = make('div'); title.append(make('h2', `${s.title} bot`), make('p', s.job)); top.append(face(s.id), title); info.style.setProperty('--tone', s.group.color);
    const now = make('dl'); const line = (name, id) => { const d = make('div'); const v = make('dd'); shown[id] = v; d.append(make('dt', name), v); return d; }; now.append(line('Kalagayan', 'state'), line('Ginagawa ngayon', 'act')); shown.part = make('i', '', 'info-part'); shown.task = make('p', '', 'info-task'); shown.view = make('canvas'); shown.view.hidden = true;
    const row = make('div', '', 'actions'); shown.duty = key('', () => { duty([s.id], !s.duty); fresh(); }); shown.follow = key('Sundan', () => { follow = follow === s.id ? '' : s.id; if (follow) Object.assign(want, { far: min(want.far, 9) }); fresh(); }); row.append(key('Kausapin at utusan', () => pick(s.id), 'primary'), shown.duty, shown.follow);
    const mates = make('div', '', 'info-mates'); mates.append(make('h3', s.group.name), ...s.group.bots.filter((id) => seats.has(id)).map((id) => { const b = key('', () => choose(id, true)); b.append(face(id)); b.title = seats.get(id).title; b.setAttribute('aria-label', b.title); b.setAttribute('aria-pressed', String(id === s.id)); return b; })); info.replaceChildren(top, now, shown.part, shown.task, shown.view, row, mates); fresh();
  }
  const put = (el, text) => { if (el.dataset.was !== text) { el.dataset.was = text; el.textContent = text; } };
  function fresh() {
    const s = seats.get(chosen); if (!s || small.matches || !shown.state) return; put(shown.state, LABEL[s.state] || (s.duty ? 'Nakabantay sa mesa' : 'Walang gawain')); put(shown.act, DOES[s.bot.act] || DOES.sit); put(shown.task, s.words_); const p = s.words_.match(/(\d{1,3})\s?%/); shown.part.hidden = s.state !== 'working'; shown.part.classList.toggle('open', !p); shown.part.style.setProperty('--part', p ? `${min(100, p[1])}%` : '100%'); put(shown.duty, s.duty ? 'Hayaang gumala' : 'Paupuin sa mesa'); shown.follow.setAttribute('aria-pressed', String(follow === s.id));
    if (s.picture && s.state === 'working') { const v = shown.view; if (v.width !== s.picture.width || v.height !== s.picture.height) Object.assign(v, { width: s.picture.width, height: s.picture.height }); v.hidden = false; v.getContext('2d').drawImage(s.picture, 0, 0); } else shown.view.hidden = true;
  }

  /* ---------- the camera ---------- */

  const tall = () => stage.clientWidth / max(1, stage.clientHeight) < 0.85; const whole = () => { const wide = stage.clientWidth / max(1, stage.clientHeight); return tall() ? { x: 0, z: 0.9, yaw: 0, tip: 0.92, far: min(42, max(26, 22.3 / wide)) } : { x: 0, z: 0.4, yaw: -0.3, tip: 0.56, far: min(42, max(24.5, 24 / wide + 8)) }; };
  let want = whole(); let view = { ...want }; let handled = 0; let touched = false; let moved = false; const bound = () => { want.x = max(ROOM.l, min(ROOM.r, want.x)); want.z = max(ROOM.b, min(ROOM.f, want.z)); want.yaw = max(-0.95, min(0.95, want.yaw)); want.tip = max(0.2, min(1.35, want.tip)); want.far = max(4.5, min(44, want.far)); handled = performance.now(); };
  const zoom = (k) => { want.far *= k; bound(); }; const fit = () => { glitch(stage); follow = ''; touched = false; want = whole(); handled = performance.now(); fresh(); };
  const slide = (dx, dy) => { delete want.up; const k = (view.far * 0.65) / stage.clientHeight; const [c, s] = [cos(view.yaw), sin(view.yaw)]; want.x -= (dx * c + dy * s) * k; want.z -= (-dx * s + dy * c) * k; follow = ''; };
  const fingers = new Map(); let span = 0; let twist = 0;
  stage.addEventListener('pointerdown', (e) => { if (e.target.closest('.hall-bar,.hall-side,.hall-map,.hall-sys')) return; fingers.set(e.pointerId, [e.clientX, e.clientY]); if (fingers.size === 1) { moved = false; begin(e); } else drop(); if (fingers.size === 2) both = performance.now(); span = 0; });
  addEventListener('pointermove', (e) => {
    const was = fingers.get(e.pointerId); if (!was) return; const [dx, dy] = [e.clientX - was[0], e.clientY - was[1]]; if (!moved && abs(dx) + abs(dy) < 6) return; moved = true; drop(); touched = true; fingers.set(e.pointerId, [e.clientX, e.clientY]); stage.classList.add('dragged');
    if (fingers.size > 1) { const [a, b] = [...fingers.values()]; const wide = Math.hypot(a[0] - b[0], a[1] - b[1]); const lean = Math.atan2(a[1] - b[1], a[0] - b[0]); if (span) { want.far *= span / max(1, wide); const by = Math.atan2(sin(lean - twist), cos(lean - twist)); if (abs(by) < 0.4) want.yaw += by; } span = wide; twist = lean; slide(dx / 2, dy / 2); } else if (panning || e.shiftKey || e.buttons === 2) slide(dx, dy); else { want.yaw -= dx * 0.005; want.tip += dy * 0.004; } bound();
  });
  for (const end of ['pointerup', 'pointercancel']) addEventListener(end, (e) => { if (fingers.delete(e.pointerId) && !fingers.size) { stage.classList.remove('dragged'); setTimeout(() => { moved = false; }, 0); } });
  stage.addEventListener('wheel', (e) => { e.preventDefault(); touched = true; zoom(Math.exp(max(-120, min(120, e.deltaY)) * 0.0016)); }, { passive: false }); stage.addEventListener('contextmenu', (e) => e.preventDefault());

  /* ---------- signs of the fingers: two taps, a long press, two fingers at once; and the bots look at the pointer ---------- */

  let gaze = null; let gazed = 0; let holding = 0; let both = 0; let tapped = [0, 0, 0]; const beamed = new T.Vector3();
  // Where a spot of the page lies on the floor of the room.
  function floorAt(px, py, y = 0) { const r = stage.getBoundingClientRect(); beamed.set(((px - r.left) / r.width) * 2 - 1, 1 - ((py - r.top) / r.height) * 2, 0.5).unproject(camera).sub(camera.position); if (beamed.y > -0.02) return null; const k = (y - camera.position.y) / beamed.y; return [camera.position.x + beamed.x * k, camera.position.z + beamed.z * k]; }
  const watch = (e) => { gaze = floorAt(e.clientX, e.clientY, 0.9); gazed = performance.now(); }; stage.addEventListener('pointermove', watch); stage.addEventListener('pointerdown', watch); stage.addEventListener('pointerleave', () => { gaze = null; });
  const print = make('span', '', 'hall-touch'); print.setAttribute('aria-hidden', 'true'); print.innerHTML = fingerprint(); print.hidden = true; stage.append(print);
  function drop() { clearTimeout(holding); holding = 0; print.hidden = true; }
  // A finger that stays on the floor calls those who are free.
  function begin(e) { const at = floorAt(e.clientX, e.clientY); const r = stage.getBoundingClientRect(); drop(); if (!at || e.button > 0) return; print.style.left = `${e.clientX - r.left}px`; print.style.top = `${e.clientY - r.top}px`; holding = setTimeout(() => { print.hidden = false; holding = setTimeout(() => { drop(); moved = true; const free = costAt(...at) < 9 ? at : [max(ROOM.l + 2, min(ROOM.r - 2, at[0])), 9.6]; if (mind.gather(...free)) { room.pulse(1); navigator.vibrate?.(30); } }, 650); }, 260); }
  stage.addEventListener('pointerup', (e) => { drop(); if (e.target.closest('.hall-bar,.hall-side,.hall-map,.hall-sys')) return; const now = performance.now(); if (!moved && both && now - both < 320 && fingers.size >= 1) { both = 0; tapped = [0, 0, 0]; scan(); return; } if (moved || fingers.size > 1 || e.target.closest('.seat')) return; if (now - tapped[0] < 340 && Math.hypot(e.clientX - tapped[1], e.clientY - tapped[2]) < 40) { tapped = [0, 0, 0]; const at = floorAt(e.clientX, e.clientY); if (at) { follow = ''; touched = true; if (want.far < 13) fit(); else { [want.x, want.z] = at; want.far = 10; bound(); } } } else tapped = [now, e.clientX, e.clientY]; });
  function scan() { fx.scan(); room.pulse(0.8); note('IT', word('Sinuri ang opisina')); } function shield(bad = false) { fx.shield(6, bad); const s = seats.get('security'); if (s && !s.state) speak(s, bad ? 'Bantay sarado! May kailangang tingnan.' : 'Naka-on ang kalasag. Ligtas tayo, Boss!', 3200); }
  // What happened here, for the floating window. name is written as it is.
  function note(name, words) { history.unshift([new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }), `${name}: ${words}`]); history.length = min(history.length, 7); }

  /* ---------- the bar and the map ---------- */

  const bar = make('div', '', 'hall-bar'); const set1 = make('div'); const set2 = make('div'); const set3 = make('div'); let still = localStorage.getItem('office-still') === null ? calm.matches : localStorage.getItem('office-still') === '1'; const press = (b, on) => b.setAttribute('aria-pressed', String(on));
  const lists = tool('list', 'Listahan ng mga bot', () => { press(lists, hall.classList.toggle('listed')); }); lists.classList.add('for-small'); const hand = tool('hand', 'Hawakan at ilipat ang tingin', () => { panning = !panning; press(hand, panning); stage.classList.toggle('pans', panning); }); press(hand, false); const tagged = tool('tags', 'Ipakita ang mga pangalan', () => { names = !names; localStorage.setItem('office-names', names ? '1' : '0'); press(tagged, names); hall.classList.toggle('named', names); }); press(tagged, names); hall.classList.toggle('named', names);
  const rest = tool('stop', '', () => { still = !still; localStorage.setItem('office-still', still ? '1' : '0'); mind.still(still); label(); }); rest.classList.add('rest'); const label = () => { rest.innerHTML = svg(ICONS[still ? 'go' : 'stop']); rest.title = still ? 'Pagalawin sila' : 'Ihinto ang galaw nila'; rest.setAttribute('aria-label', rest.title); }; label(); mind.still(still);
  const old = key('2D', () => { localStorage.setItem('office-3d', '0'); location.reload(); }, 'hall-tool'); old.title = 'Bumalik sa lumang opisina'; old.setAttribute('aria-label', old.title);
  set1.append(lists, hand, tool('fit', 'Buong opisina', fit), tagged); set2.append(tool('less', 'Lumayo', () => { touched = true; zoom(1.22); }), tool('core', 'Pumunta sa gitna', () => { glitch(stage); follow = ''; touched = true; Object.assign(want, { x: CORE.x, z: CORE.z + 0.6, yaw: 0, tip: 0.36, far: tall() ? 17 : 13, up: 1.7 }); bound(); }), tool('more', 'Lumapit', () => { touched = true; zoom(1 / 1.22); })); set3.append(rest, old); bar.append(set1, set2, set3);
  // Beside the picture: the radar, a scan, the shield, the net of the bots, and the state of the device.
  const aside = make('div', '', 'hall-side'); let fps = 0; let ms = 0; const monitor = createMonitor(() => ({ fps, ms, working: cast.filter((b) => b.state === 'working').length, waiting: cast.filter((b) => ['todo', 'alert'].includes(b.state)).length, bad: cast.filter((b) => b.state === 'alert').length, closed: () => press(system, false) }));
  const radar = tool('radar', 'Radar', () => { const now = hall.classList.toggle('radared'); press(radar, now); monitor.box.hidden = true; press(system, false); drawMap(); }); const system = tool('sys', 'Lagay ng system', () => { monitor.box.hidden = !monitor.box.hidden; press(system, !monitor.box.hidden); hall.classList.remove('radared'); press(radar, false); monitor.step(); });
  aside.append(radar, tool('scan', 'I-scan ang opisina', scan), tool('shield', 'Kalasag', () => shield(cast.some((b) => b.state === 'alert'))), tool('net', 'Network ng mga bot', () => { glitch(stage); follow = ''; touched = true; Object.assign(want, { x: CORE.x, z: CORE.z, yaw: 0, tip: 0.2, far: tall() ? 19 : 14, up: 4.6 }); handled = performance.now(); room.pulse(1.2); }), system);
  const map = make('canvas', '', 'hall-map'); Object.assign(map, { width: 336, height: 300 }); map.setAttribute('role', 'img'); map.setAttribute('aria-label', 'Mapa ng opisina'); const M = map.getContext('2d'); const kx = 336 / (ROOM.r - ROOM.l); const kz = 300 / (ROOM.f - ROOM.b); const on = (x, z) => [(x - ROOM.l) * kx, (z - ROOM.b) * kz];
  let sweep = 0; const jump = (e) => { const r = map.getBoundingClientRect(); const [px, py] = [((e.clientX - r.left) / r.width) * 336, ((e.clientY - r.top) / r.height) * 300]; const hit = e.type === 'pointerdown' && [...seats.values()].map((s) => { const [x, y] = on(s.bot.x, s.bot.z); return [Math.hypot(x - px, y - py), s.id]; }).sort((a, b) => a[0] - b[0])[0]; if (hit && hit[0] < 12) { follow = hit[1]; want.far = min(want.far, 9); if (!small.matches) choose(hit[1]); else mind.feel(hit[1], 'love', 2); touched = true; handled = performance.now(); return; } follow = ''; touched = true; want.x = ROOM.l + ((e.clientX - r.left) / r.width) * (ROOM.r - ROOM.l); want.z = ROOM.b + ((e.clientY - r.top) / r.height) * (ROOM.f - ROOM.b); want.far = min(want.far, 13); bound(); }; map.addEventListener('pointerdown', jump); map.addEventListener('pointermove', (e) => e.buttons && jump(e));
  function drawMap() {
    M.clearRect(0, 0, 336, 300); M.fillStyle = '#0c1220'; M.fillRect(0, 0, 336, 300); for (const t of TABLES) { const [x, y] = on(t.x - TABLE.w / 2, t.z - TABLE.d / 2); M.globalAlpha = 0.42; M.fillStyle = GROUPS[t.group].color; M.beginPath(); M.roundRect(x, y, TABLE.w * kx, TABLE.d * kz, 5); M.fill(); } M.globalAlpha = 1; M.strokeStyle = '#38d2ff'; M.lineWidth = 3; M.beginPath(); M.arc(...on(CORE.x, CORE.z), CORE.r * kx, 0, 7); M.stroke();
    for (const s of seats.values()) { const [x, y] = on(s.bot.x, s.bot.z); M.fillStyle = s.group.color; M.globalAlpha = s.state === 'working' ? 1 : glowOf(sweep, x - on(CORE.x, 0)[0], y - on(0, CORE.z)[1]); M.beginPath(); M.arc(x, y, s.state === 'working' ? 8 : 6, 0, 7); M.fill(); M.globalAlpha = 1; if ((asked && s.id === chosen) || s.state === 'working') { M.strokeStyle = '#fff'; M.lineWidth = 2; M.stroke(); } }
    const [mx, my] = on(CORE.x, CORE.z); const g = M.createConicGradient(sweep - 1.1, mx, my); g.addColorStop(0, '#38d2ff00'); g.addColorStop(1.1 / 6.2832, '#38d2ff88'); g.addColorStop(1.1 / 6.2832 + 0.001, '#38d2ff00'); g.addColorStop(1, '#38d2ff00'); M.fillStyle = g; M.fillRect(0, 0, 336, 300); M.strokeStyle = '#38d2ff30'; M.lineWidth = 1.5; for (const r of [70, 120, 175]) { M.beginPath(); M.arc(mx, my, r, 0, 7); M.stroke(); }
    const [x, y] = on(view.x, view.z); const w = min(300, view.far * 9); M.strokeStyle = '#8b6cff'; M.lineWidth = 2; M.strokeRect(x - w / 2, y - w * 0.36, w, w * 0.72);
  }
  const count = make('p', '', 'hall-count'); count.setAttribute('role', 'status'); stage.append(count, bar, aside, map, monitor.box); root.replaceChildren(hall); document.body.classList.add('office-3d'); draw();

  /* ---------- the sound of the page: a video or a voice that plays here. There is no microphone. ---------- */

  let ear = null; const heard = new Uint8Array(256);
  document.addEventListener('play', (e) => { try { const from = e.target.captureStream?.(); if (!from?.getAudioTracks().length) return; const context = ear?.context || new AudioContext(); const meter = context.createAnalyser(); meter.fftSize = 512; context.createMediaStreamSource(from).connect(meter); ear = { context, meter, el: e.target }; context.resume().catch(() => {}); } catch (error) { console.warn(error); } }, true);
  const loudness = () => { if (!ear || ear.el.paused || ear.el.muted) return 0; ear.meter.getByteTimeDomainData(heard); let sum = 0; for (const v of heard) sum += ((v - 128) / 128) ** 2; return min(1, Math.sqrt(sum / heard.length) * 3.4); };

  /* ---------- the picture ---------- */

  const STEPS = [1.5, 1.15, 0.85, 0.62]; let level = min(devicePixelRatio || 1, STEPS[0]) < 1.2 ? 1 : 0; let [cost, frames] = [0, 0]; let tick = 0; let ticked = 0; let greeted = document.body.classList.contains('embedded'); let near = false; let wide = 0; let high = 0; const size = () => { wide = stage.clientWidth; high = stage.clientHeight; if (!wide || !high) return; renderer.setPixelRatio(min(devicePixelRatio || 1, STEPS[level])); renderer.setSize(wide, high, false); camera.aspect = wide / high; camera.fov = tall() ? 50 : 38; camera.updateProjectionMatrix(); if (!touched && !follow) { want = whole(); view = { ...want }; } };
  new ResizeObserver(size).observe(stage); new IntersectionObserver(([e]) => { near = e.isIntersecting; }).observe(stage); const spot = new T.Vector3(); const one = new T.Object3D(); const paintOf = new T.Color(); const films = new Map();
  const working = () => cast.some((b) => b.state === 'working');
  let last = 0; let drawn = 0; let mapped = 0;
  function frame(now) {
    requestAnimationFrame(frame); if (!near || document.hidden || !wide) { last = now; return; } const held = fingers.size || now - handled < 900; const dialog = document.querySelector('dialog[open]'); const most = still && !held ? 2 : dialog ? 8 : held ? 60 : root.classList.contains('busy') && !document.body.classList.contains('embedded') ? 20 : 30; if (now - drawn < 1000 / most - 3) return;
    const dt = min(0.1, (now - (last || now)) / 1000); last = now; drawn = now; const began = performance.now(); const t = now / 1000; const loud = still ? 0 : loudness(); if (loud > 0.05) for (const b of cast) if (!b.path.length && b.i % 3 === 0) b.talk = max(b.talk, mind.time + 0.08);
    mind.step(dt); for (const b of cast) if (b.linkUntil && mind.time > b.linkUntil) { b.link = null; b.linkUntil = 0; }
    if (follow) { const b = mind.bots.get(follow); want.x = b.x; want.z = b.z; } const k = min(1, dt * 6); for (const n of ['x', 'z', 'yaw', 'tip', 'far', 'up']) view[n] = (view[n] ?? 0.7) + ((want[n] ?? 0.7) - (view[n] ?? 0.7)) * (still ? 1 : k); const up = view.up ?? 0.7; camera.position.set(view.x + sin(view.yaw) * cos(view.tip) * view.far, up + sin(view.tip) * view.far, view.z + cos(view.yaw) * cos(view.tip) * view.far); camera.lookAt(view.x, up, view.z); camera.updateMatrixWorld();
    room.step(t, still ? 0 : dt, loud, camera); blue.intensity = 24 + 26 * room.loud.value; room.seats.forEach((id, i) => { const b = mind.bots.get(id); room.work(i, b?.act === 'type' ? 1 : b?.sit > 0.9 ? 0.25 : 0); }); crew.draw(still ? 0 : t, still ? 1 : dt, mind.time, loud, asked && !small.matches ? chosen : null, now - gazed < 6000 ? gaze : null); lights(t); if (now - gazed > 6000) gaze = null;
    for (const b of cast) b.thinks = b.state === 'working' && THINKS.test(seats.get(b.id).words_); const lead = cast.find((b) => b.id === follow) || cast.find((b) => b.state === 'working') || (asked && !small.matches ? mind.bots.get(chosen) : null); fx.project(lead); room.ghost.value = fx.ghost; fx.step(t, still ? 0 : dt, { now: mind.time, pulse: room.loud.value, less: level === STEPS.length - 1, still }); for (const s of screens) if (!still) s.float(t); sweep = (t * 1.5) % (2 * PI);
    const g = mind.game?.ready && mind.game.ball; ball.visible = Boolean(g); if (g) { ball.position.set(...g); ball.rotation.x = t * 5; } for (const f of films.values()) f.mesh.visible = mind.bots.get(f.id).state === 'working' && mind.bots.get(f.id).sit > 0.5;
    renderer.render(scene, camera); place(); if (!greeted) { greeted = true; setTimeout(() => welcome(stage), 60); }
    tick++; if (now - ticked > 1000) { fps = ticked ? Math.round((tick * 1000) / (now - ticked)) : 0; ms = Number((performance.now() - began).toFixed(1)); tick = 0; ticked = now; monitor.step(); tellScreens(); }
    if (now - mapped > (hall.classList.contains('radared') || !small.matches ? 90 : 400)) { mapped = now; if (!small.matches || hall.classList.contains('radared')) drawMap(); if (!small.matches) fresh(); const many = cast.filter((b) => b.state === 'working').length; put(count, many ? `${many} gumagawa ngayon` : `${cast.length} bot, handa na`); count.classList.toggle('on', many > 0); }
    // Slower than it should be: fewer points, until it runs well.
    cost += performance.now() - began; frames++; if (dt > 0.055 && !still && !dialog && most >= 20) cost += 14; if (frames >= 45) { hall.dataset.ms = (cost / frames).toFixed(1); if (cost / frames > 24 && level < STEPS.length - 1) { level++; size(); } [cost, frames] = [0, 0]; }
  }
  // The floating windows tell what is really going on.
  function tellScreens() {
    if (wide < 10) return; screens[0].write(history.length ? history : [[word('Handa na'), word('Wala pang nangyayari')]]); screens[1].write(monitor.rows().map(([a, b, bad]) => [word(a), word(b), bad ? '#ff8a8a' : ''])); const busy = [...seats.values()].filter((s) => s.state); screens[2].write(busy.length ? busy.map((s) => [word(s.title), word(s.words_ || LABEL[s.state]), s.group.color]) : [[word('Walang gawain'), word('Sabihin sa Bot chat ang gusto mo')]]);
    const bad = cast.filter((b) => b.state === 'alert').length; if (bad > waited) shield(true); waited = bad;
  }
  function lights(t) {
    let n = 0; const send = (ax, ay, az, bx, by, bz, color, many = 6) => { paintOf.set(color); for (let i = 0; i < many && n < DOTS; i++, n++) { const p = (t * 0.55 + i / many) % 1; one.position.set(ax + (bx - ax) * p, ay + (by - ay) * p + sin(p * PI) * min(1.6, Math.hypot(bx - ax, bz - az) * 0.22), az + (bz - az) * p); one.scale.setScalar(0.5 + sin(p * PI) * 0.7); one.updateMatrix(); dots.setMatrixAt(n, one.matrix); dots.setColorAt(n, paintOf); } };
    for (const b of cast) { const o = b.link && mind.bots.get(b.link); if (o) send(b.x, 1.5, b.z, o.x, 1.5, o.z, SEATS.get(b.id).group.color, mind.meeting || mind.game ? 3 : 8); } for (const b of cast) if (b.act === 'type') send(b.x, 1.25, b.z, CORE.x, 1.9, CORE.z, SEATS.get(b.id).group.color, 5); // what they make comes together in the middle
    one.scale.setScalar(0); one.updateMatrix(); for (; n < DOTS; n++) dots.setMatrixAt(n, one.matrix); dots.instanceMatrix.needsUpdate = true; dots.instanceColor.needsUpdate = true;
  }
  // Puts the buttons over the robots. aside: a bubble does not leave the picture.
  function place() {
    for (const s of seats.values()) { const { bot, seat } = s; spot.set(bot.x, (bot.top || 1.2) + 0.12, bot.z).project(camera); const [x, y] = [(spot.x * 0.5 + 0.5) * wide, (0.5 - spot.y * 0.5) * high]; const away = spot.z > 1 || x < -40 || y < -20 || x > wide + 40 || y > high + 60; if (away !== s.away) { s.away = away; seat.classList.toggle('away', away); } if (away) continue; const far = Math.hypot(camera.position.x - bot.x, camera.position.y - 1, camera.position.z - bot.z); const unit = min(110, max(30, (high * 1.05) / far)); seat.style.transform = `translate(${(x - unit / 2).toFixed(1)}px,${(y - unit * 0.24).toFixed(1)}px)`; if (abs((s.unit || 0) - unit) > 1.5) { s.unit = unit; seat.style.width = `${unit}px`; seat.style.height = `${unit * 1.25}px`; seat.style.zIndex = String(Math.round(1000 - far * 10)); } if (s.speech || s.state === 'alert') { const half = min(110, s.bubble.offsetWidth / 2) + 8; seat.style.setProperty('--aside', `${Math.round(max(half - x, 0) + min(wide - half - x, 0))}px`); } }
  }

  /* ---------- what office.js asks for ---------- */

  const quiet = (s) => put(s.bubble, s.speech || (s.state === 'alert' ? s.words_ : ''));
  const sit = (s) => mind.state(s.id, s.state || '', s.duty || ['working', 'todo', 'alert'].includes(s.state));
  function speak(s, words, ms) { if (!s) return; s.speech = words; quiet(s); clearTimeout(s.hush); s.hush = setTimeout(() => { s.speech = ''; quiet(s); }, ms); mind.speak(s.id, ms); }
  function set(id, state = '', words = '') {
    const s = seats.get(id); if (!s || (s.state === state && s.words_ === words)) return; if (s.state === 'working' && state !== 'working') { note(s.title, word('tapos na')); room.pulse(1); fx.crumble(s.bot, 60); } else if (state === 'working' && s.state !== state) { note(s.title, word(words || 'Gumagawa')); room.pulse(0.6); } s.state = state; s.words_ = words; s.seat.className = `seat ${state}${s.id === chosen && asked ? ' chosen' : ''}${s.away ? ' away' : ''}`; s.row.className = state; put(s.words, state === 'working' ? words.slice(0, 70) || 'Gumagawa' : LABEL[state] || ''); put(s.line, state ? `${LABEL[state]}${words ? `: ${words}` : ''}`.slice(0, 80) : s.job); quiet(s); if (state !== 'working') { s.picture = null; const f = films.get(id); if (f) f.mesh.visible = false; } sit(s);
    s.seat.setAttribute('aria-label', [s.title, LABEL[state]?.toLowerCase(), words || s.job].filter(Boolean).join(', ')); root.classList.toggle('busy', working()); if (id === chosen) fresh();
  }
  function call(ids, words = ['Opo!', 'Sige po!', 'Nandito na!', 'Papunta na!']) { ids.filter((id) => seats.has(id)).forEach((id, i) => { mind.call(id, 25); if (words.length) setTimeout(() => speak(seats.get(id), words[i % words.length], 2600), i * 70); }); if (ids.length > 3) { follow = ''; Object.assign(want, whole(), { z: 5.2, yaw: 0 }); want.far *= 0.8; touched = true; bound(); } }
  function duty(ids, now) { for (const id of ids) { const s = seats.get(id); if (s) { s.duty = now; if (!now) mind.call(id, 0); sit(s); } } return [...seats.values()].filter((s) => s.duty).map((s) => s.id); }
  function look(id) { const s = seats.get(id); if (!s) return; follow = ''; delete want.up; const at = s.state === 'working' ? SEATS.get(id) : s.bot; want.x = at.x; want.z = at.z; want.far = min(want.far, 13); touched = true; bound(); }
  // The picture that is being made, on the screen of light of that bot and in the panel.
  function show(id, picture) {
    const s = seats.get(id); if (!s || s.state !== 'working' || !picture?.width || !near) return; const k = 256 / max(picture.width, picture.height); const [w, h] = [max(1, Math.round(picture.width * k)), max(1, Math.round(picture.height * k))]; let f = films.get(id);
    if (!f || f.canvas.width !== w || f.canvas.height !== h) { if (f) { scene.remove(f.mesh); f.map.dispose(); f.mesh.geometry.dispose(); f.mesh.material.dispose(); } const c = Object.assign(document.createElement('canvas'), { width: w, height: h }); const texture = new T.CanvasTexture(c); texture.colorSpace = T.SRGBColorSpace; texture.generateMipmaps = false; texture.minFilter = T.LinearFilter; const tall = min(1.05, 1.5 * (h / w)); const mesh = new T.Mesh(new T.PlaneGeometry((tall * w) / h, tall), new T.MeshBasicMaterial({ map: texture, side: T.DoubleSide, toneMapped: false })); const at = SEATS.get(id); const [dx, dz] = [sin(at.yaw), cos(at.yaw)]; mesh.position.set(at.x + dx * 0.4, 1.68 + tall / 2, at.z + dz * 0.4); mesh.renderOrder = 6; scene.add(mesh); f = { id, canvas: c, map: texture, mesh }; films.set(id, f); }
    f.canvas.getContext('2d').drawImage(picture, 0, 0, w, h); f.map.needsUpdate = true; f.mesh.quaternion.copy(camera.quaternion); s.picture = f.canvas; s.seat.classList.add('filmed');
  }
  let telling = 0; const wait = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });
  async function announce(text, reply, all = false) { const mine = ++telling; const chief = seats.get(chiefs[1][0]); const long = min(7000, 2200 + text.length * 45); speak(seats.get(host[0]), text, long + 1500); mind.link(host[0], chief.id, long / 1000); await wait(long); if (mine !== telling) return; speak(chief, reply, 1900); await wait(1900); if (!all || mine !== telling) return; speak(chief, text, long); await wait(long); if (mine === telling) for (const [i, [id]] of bots.entries()) setTimeout(() => speak(seats.get(id), ['Opo!', 'Sige po!', 'Noted!', 'Gagawin na!'][i % 4], 2000), i * 90); }
  function tell(id, text) { const s = seats.get(id); if (!s) return; const plain = text.replace(/\s+/g, ' ').trim(); const short = plain.length > 120 ? `${plain.slice(0, plain.lastIndexOf(' ', 117))}…` : plain; const ms = max(2800, 1600 + short.length * 60); mind.call(id, ms / 1000 + 4); speak(s, short, ms); mind.feel(id, 'happy', 3); }
  for (const s of seats.values()) set(s.id); size(); requestAnimationFrame(frame);
  return { set, look, show, announce, call, duty, tell, pass: (from, to, delay = 0) => { if (from !== to && seats.has(from) && seats.has(to)) setTimeout(() => { mind.link(from, to, 6); room.pulse(0.5); }, delay); }, game: (kind) => { fit(); return mind.play(kind); }, kind: mind.kind, everybody: [...seats.keys()], mind, free: (x, z) => costAt(x, z) < 9 };
}
