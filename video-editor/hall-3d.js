// The office drawn by the graphics chip. hall.js tells it who stands where; hall-flat.js does the same work for a computer without such a chip.
import { createBots } from './hall-bots.js';
import { createFx, createWindows } from './hall-fx.js';
import { CORE, SEATS } from './hall-plan.js';
import { createRoom } from './hall-room.js';

const { cos, max, min, PI, sin } = Math;
// cast: the bots of the mind; windows: [{ at, yaw, name, color }]; look: of hall-themes.js.
export async function createWorld({ canvas, cast, windows, look, given = {}, apart = false }) {
  const T = await import('./vendor/three.js'); const colours = cast.map((b) => SEATS.get(b.id).group.color); const tones = Object.fromEntries(cast.map((b, i) => [b.id, colours[i]]));
  const renderer = new T.WebGLRenderer({ canvas, antialias: devicePixelRatio < 2, powerPreference: 'high-performance', ...given }); renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.12;
  const scene = new T.Scene(); { const c = Object.assign(document.createElement('canvas'), { width: 512, height: 512 }); const x = c.getContext('2d'); const g = x.createLinearGradient(0, 0, 0, 512); [0, 0.3, 0.42, 1].forEach((p, i) => g.addColorStop(p, look.sky[i])); x.fillStyle = g; x.fillRect(0, 0, 512, 512); for (let i = 0; i < 130; i++) { const y = Math.random() ** 1.5 * 200; x.fillStyle = `rgba(190,230,255,${0.2 + Math.random() * 0.7})`; x.beginPath(); x.arc(Math.random() * 512, y, 0.4 + Math.random() * 0.8, 0, 7); x.fill(); } const sky = new T.CanvasTexture(c); sky.colorSpace = T.SRGBColorSpace; scene.background = sky; } scene.fog = new T.Fog(look.sky[3], 44, 80); const camera = new T.PerspectiveCamera(36, 1, 0.3, 90);
  // Soft light from all sides, as on polished plastic: a small room of lamps that is seen only in the reflections.
  const lamps = new T.Scene(); const lamp = (color, w, h, x, y, z) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(color).multiplyScalar(3.2), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); lamps.add(m); }; lamps.background = new T.Color(look.sky[2]).lerp(new T.Color('#25384a'), 0.5); lamp('#ffffff', 7, 4, 0, 8, 2); lamp('#bfeaff', 4, 6, -8, 2, 3); lamp('#ffe2c4', 5, 4, 8, 3, -1); lamp(look.light, 5, 3, 0, 1, -8); if (look.robot[2] > 0.8) { lamp('#ffffff', 1.2, 9, 5, 2, 7); lamp(look.second, 3, 2, -6, -1, 6); } const pm = new T.PMREMGenerator(renderer); scene.environment = pm.fromScene(lamps, 0.05).texture; scene.environmentIntensity = look.env; pm.dispose();
  scene.add(new T.HemisphereLight('#e2f0ff', look.floor, look.hemi)); const sun = new T.DirectionalLight(look.sun, look.sunny); sun.position.set(9, 13, 9); scene.add(sun); const blue = new T.PointLight(look.light, 26, 13, 1.7); blue.position.set(CORE.x, 2.2, CORE.z + 0.4); scene.add(blue);
  const room = createRoom(T, scene, tones, look, apart); const crew = createBots(T, scene, cast, colours, room.plastic); const fx = createFx(T, scene, cast, colours, crew.parts, room.time, look); const screens = createWindows(T, scene, windows);
  // Small lights that travel between two that work together, and a ball for the games.
  const DOTS = 72; const dots = new T.InstancedMesh(new T.SphereGeometry(0.05, 8, 6), new T.MeshBasicMaterial({ toneMapped: false, transparent: true, opacity: 0.95 }), DOTS); dots.frustumCulled = false; dots.instanceMatrix.setUsage(T.DynamicDrawUsage); for (let i = 0; i < DOTS; i++) dots.setColorAt(i, new T.Color('#fff')); scene.add(dots); const ball = new T.Mesh(new T.SphereGeometry(0.2, 20, 14), new T.MeshStandardMaterial({ color: '#ffb340', roughness: 0.35 })); ball.visible = false; scene.add(ball);
  const spot = new T.Vector3(); const one = new T.Object3D(); const paintOf = new T.Color(); const films = new Map(); const STEPS = [1.5, 1.15, 0.85, 0.62]; let wide = 1; let high = 1; let least = false; void PI;
  function lights(t, meet) {
    let n = 0; const send = (ax, ay, az, bx, by, bz, color, many = 6) => { paintOf.set(color); for (let i = 0; i < many && n < DOTS; i++, n++) { const p = (t * 0.55 + i / many) % 1; one.position.set(ax + (bx - ax) * p, ay + (by - ay) * p + sin(p * PI) * min(1.6, Math.hypot(bx - ax, bz - az) * 0.22), az + (bz - az) * p); one.scale.setScalar(0.5 + sin(p * PI) * 0.7); one.updateMatrix(); dots.setMatrixAt(n, one.matrix); dots.setColorAt(n, paintOf); } };
    for (const b of cast) { const o = b.link && cast.find((x) => x.id === b.link); if (o) send(b.x, 1.5, b.z, o.x, 1.5, o.z, SEATS.get(b.id).group.color, meet ? 3 : 8); } for (const b of cast) if (b.act === 'type') send(b.x, 1.25, b.z, CORE.x, 1.9, CORE.z, SEATS.get(b.id).group.color, 5); // what they make comes together in the middle
    one.scale.setScalar(0); one.updateMatrix(); for (; n < DOTS; n++) dots.setMatrixAt(n, one.matrix); dots.instanceMatrix.needsUpdate = true; dots.instanceColor.needsUpdate = true;
  }
  return {
    T, scene, camera, renderer, room, crew, fx, dots, films, kind: '3d', levels: STEPS.length, turns: true,
    size(w, h, level, tall) { wide = w; high = h; least = level === STEPS.length - 1; renderer.setPixelRatio(min(devicePixelRatio || 1, STEPS[level])); renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = tall ? 50 : 38; camera.updateProjectionMatrix(); },
    pulse: (k) => room.pulse(k), crumble: (b, n) => fx.crumble(b, n), scan: () => fx.scan(), shield: (s, bad) => fx.shield(s, bad), write: (i, rows) => screens[i].write(rows),
    // One moment. view: where the camera is; seen: the chosen bot; gaze: where the pointer is; lead: whose robot of light stands in the middle.
    frame({ t, dt, now, loud, still, view, seen, gaze, lead, ball: thrown, meet }) {
      const up = view.up ?? 0.7; camera.position.set(view.x + sin(view.yaw) * cos(view.tip) * view.far, up + sin(view.tip) * view.far, view.z + cos(view.yaw) * cos(view.tip) * view.far); camera.lookAt(view.x, up, view.z); camera.updateMatrixWorld();
      room.step(t, still ? 0 : dt, loud, camera); blue.intensity = 24 + 26 * room.loud.value; room.seats.forEach((id, i) => { const b = cast.find((x) => x.id === id); room.work(i, b?.act === 'type' ? 1 : b?.sit > 0.9 ? 0.25 : 0); }); crew.draw(still ? 0 : t, still ? 1 : dt, now, loud, seen, gaze); lights(t, meet);
      fx.project(lead); room.ghost.value = fx.ghost; fx.step(t, still ? 0 : dt, { now, pulse: room.loud.value, less: least, still }); for (const s of screens) if (!still) s.float(t);
      ball.visible = Boolean(thrown); if (thrown) { ball.position.set(...thrown); ball.rotation.x = t * 5; } for (const f of films.values()) { const b = cast.find((x) => x.id === f.id); f.mesh.visible = b.state === 'working' && b.sit > 0.5; f.mesh.quaternion.copy(camera.quaternion); } renderer.render(scene, camera);
    },
    // A place over the picture: [x, y] in points of the page, how far, and whether it is behind the camera.
    at(x, y, z) { spot.set(x, y, z).project(camera); return { x: (spot.x * 0.5 + 0.5) * wide, y: (0.5 - spot.y * 0.5) * high, far: Math.hypot(camera.position.x - x, camera.position.y - 1, camera.position.z - z), hidden: spot.z > 1 }; }, unit: (far) => min(110, max(30, (high * 1.05) / far)),
    // Where a spot of the picture (0 to 1) lies at the height y.
    floor(px, py, y) { spot.set(px * 2 - 1, 1 - py * 2, 0.5).unproject(camera).sub(camera.position); if (spot.y > -0.02) return null; const k = (y - camera.position.y) / spot.y; return [camera.position.x + spot.x * k, camera.position.z + spot.z * k]; },
    // The picture that is being made, over the head of that bot. Returns the canvas to draw on.
    film(id, w, h) { let f = films.get(id);
      if (!f || f.canvas.width !== w || f.canvas.height !== h) { if (f) { scene.remove(f.mesh); f.map.dispose(); f.mesh.geometry.dispose(); f.mesh.material.dispose(); } const c = Object.assign(document.createElement('canvas'), { width: w, height: h }); const texture = new T.CanvasTexture(c); texture.colorSpace = T.SRGBColorSpace; texture.generateMipmaps = false; texture.minFilter = T.LinearFilter; const tall = min(1.05, 1.5 * (h / w)); const mesh = new T.Mesh(new T.PlaneGeometry((tall * w) / h, tall), new T.MeshBasicMaterial({ map: texture, side: T.DoubleSide, toneMapped: false })); const at = SEATS.get(id); const [dx, dz] = [sin(at.yaw), cos(at.yaw)]; mesh.position.set(at.x + dx * 0.4, 1.68 + tall / 2, at.z + dz * 0.4); mesh.renderOrder = 6; scene.add(mesh); f = { id, canvas: c, map: texture, mesh }; films.set(id, f); }
      f.map.needsUpdate = true; return f.canvas; },
    unfilm(id) { const f = films.get(id); if (f) f.mesh.visible = false; },
    dispose() { scene.traverse((o) => { o.geometry?.dispose(); for (const m of [o.material].flat()) if (m) { m.map?.dispose(); m.dispose(); } }); renderer.dispose(); renderer.forceContextLoss(); },
  };
}
void max;
