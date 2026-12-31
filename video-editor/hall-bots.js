// The robots of the 3D office. All are drawn at once, part by part, so that an old computer can show them: one call for all heads, one for all arms.
const { cos, min, max, PI, sin } = Math;
import { COATS } from './hall-zones.js';
const FACES = ['neutral', 'happy', 'blink', 'talk', 'focus', 'surprised', 'wonder', 'love'];
// Every face in one picture, white on nothing; the colour comes from the bot.
function atlas(T) {
  const S = 128; const c = Object.assign(document.createElement('canvas'), { width: S * 4, height: S * 2 }); const x = c.getContext('2d'); x.strokeStyle = x.fillStyle = '#fff'; x.lineCap = 'round'; x.lineWidth = 7;
  const eye = (cx, cy, w, h) => { x.beginPath(); x.ellipse(cx, cy, w, h, 0, 0, 7); x.fill(); }; const arc = (cx, cy, r, a, b) => { x.beginPath(); x.arc(cx, cy, r, a, b); x.stroke(); }; const line = (...p) => { x.beginPath(); p.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.stroke(); };
  const draw = {
    neutral() { eye(38, 54, 9, 13); eye(90, 54, 9, 13); arc(64, 70, 13, 0.5, PI - 0.5); }, happy() { arc(38, 60, 13, PI + 0.3, -0.3); arc(90, 60, 13, PI + 0.3, -0.3); arc(64, 66, 18, 0.35, PI - 0.35); }, blink() { line([28, 56], [48, 56]); line([80, 56], [100, 56]); arc(64, 70, 13, 0.5, PI - 0.5); },
    talk() { eye(38, 52, 9, 13); eye(90, 52, 9, 13); eye(64, 84, 11, 9); }, focus() { line([27, 45], [47, 50]); line([101, 45], [81, 50]); eye(38, 60, 8, 8); eye(90, 60, 8, 8); line([55, 84], [73, 84]); }, surprised() { eye(38, 52, 11, 16); eye(90, 52, 11, 16); x.lineWidth = 6; arc(64, 87, 8, 0, 7); x.lineWidth = 7; },
    wonder() { eye(42, 50, 9, 13); eye(94, 50, 9, 13); line([83, 30], [101, 26]); arc(66, 78, 8, 0.4, PI - 0.6); }, love() { for (const cx of [38, 90]) { x.beginPath(); x.moveTo(cx, 70); x.bezierCurveTo(cx - 26, 50, cx - 8, 34, cx, 48); x.bezierCurveTo(cx + 8, 34, cx + 26, 50, cx, 70); x.fill(); } arc(64, 72, 15, 0.4, PI - 0.4); },
  };
  FACES.forEach((name, i) => { x.save(); x.translate((i % 4) * S, Math.floor(i / 4) * S); draw[name](); x.restore(); }); const t = new T.CanvasTexture(c); t.anisotropy = 4; return t;
}
// Several shapes as one.
export function join(T, list) {
  const parts = list.map((g) => (g.index ? g.toNonIndexed() : g)); const out = new T.BufferGeometry(); for (const [name, wide] of [['position', 3], ['normal', 3], ['uv', 2]]) { const n = parts.reduce((s, g) => s + g.attributes[name].array.length, 0); const all = new Float32Array(n); let at = 0; for (const g of parts) { all.set(g.attributes[name].array, at); at += g.attributes[name].array.length; } out.setAttribute(name, new T.BufferAttribute(all, wide)); } return out;
}
export function createBots(T, scene, bots, tones, plastic) {
  const n = bots.length; const glow = () => new T.MeshBasicMaterial({ toneMapped: false }); const dark = new T.MeshStandardMaterial({ color: '#131a2a', roughness: 0.22, metalness: 0.35 }); const joint = new T.MeshStandardMaterial({ color: '#33415c', roughness: 0.5, metalness: 0.3 });
  const mesh = (geometry, material, count = n) => { const m = new T.InstancedMesh(geometry, material, count); m.frustumCulled = false; m.instanceMatrix.setUsage(T.DynamicDrawUsage); scene.add(m); return m; };
  const ball = (r, w = 20, h = 14) => new T.SphereGeometry(r, w, h); const moved = (g, x, y, z) => g.translate(x, y, z); const side = (g, x) => g.rotateZ(PI / 2).translate(x, 0, 0);
  const visor = (r) => new T.SphereGeometry(r, 26, 16, PI / 2 - 0.98, 1.96, PI / 2 - 0.62, 1.12).scale(1.1, 0.98, 1);
  const egg = new T.LatheGeometry([[0, -0.02], [0.13, 0], [0.2, 0.07], [0.225, 0.17], [0.21, 0.29], [0.15, 0.39], [0.07, 0.43], [0, 0.435]].map(([x, y]) => new T.Vector2(x, y)), 22);
  const part = {
    head: mesh(join(T, [ball(0.3, 28, 20).scale(1.1, 0.98, 1), side(new T.CylinderGeometry(0.115, 0.13, 0.07, 18), 0.325), side(new T.CylinderGeometry(0.13, 0.115, 0.07, 18), -0.325)]), plastic),
    visor: mesh(visor(0.3045), dark), ears: mesh(join(T, [side(new T.TorusGeometry(0.078, 0.014, 8, 22).rotateX(PI / 2), 0.363), side(new T.TorusGeometry(0.078, 0.014, 8, 22).rotateX(PI / 2), -0.363)]), glow()),
    body: mesh(egg, plastic), belt: mesh(join(T, [new T.TorusGeometry(0.217, 0.011, 8, 28).rotateX(PI / 2).translate(0, 0.1, 0), moved(ball(0.026, 10, 8).scale(1, 1, 0.5), 0, 0.27, 0.212)]), glow()),
    upper: mesh(moved(new T.CapsuleGeometry(0.048, 0.13, 5, 12), 0, -0.09, 0), plastic, n * 2), fore: mesh(join(T, [moved(new T.CapsuleGeometry(0.044, 0.12, 5, 12), 0, -0.09, 0), moved(ball(0.058, 14, 10), 0, -0.21, 0)]), plastic, n * 2), elbows: mesh(ball(0.046, 10, 8), joint, n * 2),
    thigh: mesh(moved(new T.CapsuleGeometry(0.06, 0.11, 5, 12), 0, -0.09, 0), joint, n * 2), shin: mesh(join(T, [moved(new T.CapsuleGeometry(0.055, 0.09, 5, 12), 0, -0.08, 0), moved(ball(0.085, 14, 10).scale(0.85, 0.55, 1.25), 0, -0.18, 0.03)]), plastic, n * 2),
    mug: mesh(new T.CylinderGeometry(0.045, 0.036, 0.1, 14), new T.MeshStandardMaterial({ color: '#ffffff', roughness: 0.4 })),
  };
  // The face: one picture for all, the piece of it and the colour are of each bot.
  const cells = new T.InstancedBufferAttribute(new Float32Array(n * 2), 2).setUsage(T.DynamicDrawUsage); const colours = new T.InstancedBufferAttribute(new Float32Array(n * 3), 3); const faceShape = visor(0.309); faceShape.setAttribute('cell', cells); faceShape.setAttribute('tone', colours);
  part.face = mesh(faceShape, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { map: { value: atlas(T) } }, vertexShader: 'attribute vec2 cell;attribute vec3 tone;varying vec2 v;varying vec3 c;void main(){v=vec2(clamp((uv.x-.5)*1.18+.5,.01,.99)+cell.x,clamp((uv.y-.5)*1.02+.5,.01,.99)+cell.y)*vec2(.25,.5);c=tone;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}', fragmentShader: 'uniform sampler2D map;varying vec2 v;varying vec3 c;void main(){float a=texture2D(map,v).a;gl_FragColor=vec4(mix(c,vec3(.55,1.,1.),.55)*1.5,a);}' }));
  // The soft shadow, and the ring that tells the state.
  const flat = (r) => new T.CircleGeometry(r, 28).rotateX(-PI / 2); const shade = document.createElement('canvas'); shade.width = shade.height = 64; const sx = shade.getContext('2d'); const g = sx.createRadialGradient(32, 32, 4, 32, 32, 32); g.addColorStop(0, '#000000c0'); g.addColorStop(1, '#00000000'); sx.fillStyle = g; sx.fillRect(0, 0, 64, 64);
  part.shade = mesh(flat(0.46), new T.MeshBasicMaterial({ map: new T.CanvasTexture(shade), transparent: true, depthWrite: false })); part.ring = mesh(new T.RingGeometry(0.34, 0.4, 34).rotateX(-PI / 2), new T.MeshBasicMaterial({ transparent: true, opacity: 0.85, depthWrite: false, toneMapped: false }));
  const tone = tones.map((c) => new T.Color(c)); tone.forEach((c, i) => { part.ears.setColorAt(i, c); part.belt.setColorAt(i, c); part.ring.setColorAt(i, c); colours.setXYZ(i, c.r, c.g, c.b); });
  bots.forEach((b, i) => { const c = new T.Color(COATS[b.id] || '#ffffff'); part.head.setColorAt(i, c); part.body.setColorAt(i, c.clone().lerp(new T.Color('#ffffff'), 0.12)); }); // the coat of each, as on its picture
  part.shade.renderOrder = 1; part.ring.renderOrder = 2; part.face.renderOrder = 3;

  /* ---------- one skeleton that poses for all ---------- */

  const node = (parent, x = 0, y = 0, z = 0) => { const o = new T.Object3D(); o.position.set(x, y, z); o.rotation.order = 'YXZ'; parent?.add(o); return o; };
  const root = node(null); const hip = node(root, 0, 0.42, 0); const neck = node(hip, 0, 0.43, 0); const head = node(neck, 0, 0.275, 0); const shoulder = [node(hip, 0.215, 0.335, 0), node(hip, -0.215, 0.335, 0)]; const elbow = shoulder.map((s) => node(s, 0, -0.2, 0)); const hand = node(elbow[0], 0, -0.25, 0.03); const leg = [node(root, 0.095, 0.44, 0), node(root, -0.095, 0.44, 0)]; const knee = leg.map((l) => node(l, 0, -0.2, 0)); const none = new T.Matrix4().makeScale(0, 0, 0); const flatOne = new T.Object3D();
  const soft = (a, b, k) => a + (b - a) * k;
  function pose(b, t, dt, loud, gaze) {
    const p = (b.pose ||= { a: [[0, 0.12, 0], [0, 0.12, 0]], head: [0, 0, 0], y: 0, lean: 0, turn: 0 }); const s = b.sit; const w = min(1, b.speed / 1.2); const beat = t * (6.2 + b.speed * 1.6) + b.seed; const breath = sin(t * 1.7 + b.seed) * 0.5 + 0.5; const talk = b.talk > b.now;
    // The wishes of this moment: shoulder forward, shoulder outward, elbow; head down, side, tilt.
    let A = [[-0.05 - 0.5 * w * sin(beat), 0.14, -0.22 - 0.35 * w], [-0.05 + 0.5 * w * sin(beat), 0.14, -0.22 - 0.35 * w]]; let H = [0.03 * sin(t * 0.9 + b.seed), 0.35 * sin(t * 0.31 + b.seed) * sin(t * 0.17 + b.seed * 2), 0.04 * sin(t * 0.7 + b.seed)]; let y = breath * 0.008; let lean = 0; let turn = 0;
    if (b.act === 'sit') { A = [[-0.75, 0.08, -0.85], [-0.75, 0.08, -0.85]]; H[1] *= 1.6; } else if (b.act === 'type') { const f = t * 13 + b.seed; A = [[-0.86 + 0.07 * sin(f), 0.02, -0.72 + 0.1 * sin(f * 1.3)], [-0.86 + 0.07 * cos(f * 1.1), 0.02, -0.72 + 0.1 * cos(f * 0.9)]]; H = [0.1 + 0.03 * sin(t * 2.1 + b.seed), 0.14 * sin(t * 0.8 + b.seed), 0.03 * sin(t)]; lean = 0.08; if (sin(t * 0.55 + b.seed) > 0.82) A[0] = [-1.5 + 0.2 * sin(t * 4), 0.1, -0.35]; } // now and then it moves something on the screen
    else if (b.act === 'wave') { A[0] = [-0.3, 2.45 + 0.25 * sin(t * 7 + b.seed), -0.5]; H[2] = 0.1 * sin(t * 2.4 + b.seed); H[1] = 0; y += 0.02 * Math.abs(sin(t * 3 + b.seed)); } else if (b.act === 'drink') { const sip = max(0, sin(t * 0.9 + b.seed)); A[0] = [-0.75 - 0.65 * sip, -0.12 * sip + 0.1, -1.45 - 0.45 * sip]; H = [-0.16 * sip, 0.2 * (1 - sip), 0]; }
    else if (b.act === 'touch') { A[0] = [-1.5 + 0.22 * sin(t * 2.1 + b.seed), 0.12 + 0.25 * sin(t * 1.3 + b.seed), -0.25]; A[1] = [-1.2 + 0.2 * cos(t * 1.7 + b.seed), 0.12, -0.4]; H = [-0.1, 0.2 * sin(t * 1.3 + b.seed), 0]; } else if (b.act === 'write') { A[0] = [-1.75 + 0.14 * sin(t * 5 + b.seed), 0.1 + 0.3 * sin(t * 0.8), -0.3]; H = [-0.12, 0.2 * sin(t * 0.8), 0]; }
    else if (b.act === 'water') { A = [[-1.05, 0.05, -0.45], [-1.05, 0.05, -0.45]]; H = [0.22, 0, 0.05 * sin(t)]; lean = 0.12; } else if (b.act === 'look') { A = [[0.35, 0.05, -0.5], [0.35, 0.05, -0.5]]; H = [-0.1, 0.35 * sin(t * 0.4 + b.seed), 0]; }
    else if (b.act === 'dance') { const d = t * 5.2; A = [[-0.4, 1.5 + 0.9 * sin(d), -0.7], [-0.4, 1.5 - 0.9 * sin(d), -0.7]]; H = [0.1 * sin(d * 2), 0.2 * sin(d), 0.16 * sin(d)]; y = 0.07 * Math.abs(sin(d)); turn = 0.3 * sin(d * 0.5); } else if (b.act === 'reach') { A = [[-2.1 + 0.3 * sin(t * 6), 0.2, -0.3], [-2.1 - 0.3 * sin(t * 6), 0.2, -0.3]]; } else if (b.act === 'crouch') { y = -0.16; H = [0.1, 0.5 * sin(t * 1.6 + b.seed), 0]; lean = 0.25; }
    if (b.act === 'stand' && talk) A = [[-0.9 + 0.35 * sin(t * 3.7 + b.seed), 0.25, -0.8], [-0.7 + 0.35 * cos(t * 2.9 + b.seed), 0.25, -0.8]]; if (talk) { H[0] += 0.07 * sin(t * 9); H[2] += 0.05 * sin(t * 4 + b.seed); }
    if (b.cheer > b.now) { A = [[-0.4, 2.7 + 0.2 * sin(t * 12), -0.2], [-0.4, 2.7 - 0.2 * sin(t * 12), -0.2]]; y += 0.03 * Math.abs(sin(t * 9)); }
    if (loud > 0.02 && !w) { H[0] += loud * 0.22 * sin(t * 8); y += loud * 0.02 * Math.abs(sin(t * 8)); } // they move with the sound that is played on the page
    // They look where the pointer or the finger is, unless they work or talk with somebody.
    b.glance = 0; if (gaze && !w && b.act !== 'type' && !b.link && !talk) { const [gx, gz] = [gaze[0] - b.x, gaze[1] - b.z]; const far = Math.hypot(gx, gz); if (far < 9) { let a = Math.atan2(gx, gz) - b.yaw; a = Math.atan2(sin(a), cos(a)); if (Math.abs(a) < 1.9) { H[1] = max(-1.05, min(1.05, a)); H[0] = min(0.35, 0.5 / max(0.8, far)); b.glance = max(-1, min(1, a)); } } }
    const k = min(1, dt * 9); for (let i = 0; i < 2; i++) for (let j = 0; j < 3; j++) p.a[i][j] = soft(p.a[i][j], A[i][j], b.act === 'type' || w ? min(1, dt * 16) : k); for (let j = 0; j < 3; j++) p.head[j] = soft(p.head[j], H[j], k); p.y = soft(p.y, y, k); p.lean = soft(p.lean, lean + 0.06 * w, k); p.turn = soft(p.turn, turn, k);
    root.position.set(b.x, 0, b.z); root.scale.set(max(0.001, b.fade ?? 1), max(0.001, 0.3 + 0.7 * (b.fade ?? 1)) * ((b.fade ?? 1) > 0.02 ? 1 : 0.001), max(0.001, b.fade ?? 1)); root.rotation.y = b.yaw + p.turn; hip.position.y = 0.42 + p.y + 0.02 * s + w * 0.022 * Math.abs(sin(beat)); hip.rotation.set(p.lean, 0, w * 0.045 * sin(beat)); neck.rotation.set(p.head[0], p.head[1], p.head[2]);
    for (let i = 0; i < 2; i++) { const m = i ? -1 : 1; shoulder[i].rotation.set(p.a[i][0], 0, m * p.a[i][1]); elbow[i].rotation.set(p.a[i][2], 0, 0); const go = m * sin(beat) * w; const low = b.act === 'crouch' ? 0.7 : 0; leg[i].position.y = 0.44 + p.y; leg[i].rotation.set(-1.5 * s + go * 0.62 * (1 - s) - low, 0, m * 0.05 * s); knee[i].rotation.x = 1.5 * s + max(0, -m * cos(beat)) * 0.75 * w * (1 - s) + low * 1.5; }
    root.updateMatrixWorld(true);
  }
  const at = new T.Vector3();
  function draw(t, dt, now, loud, seen = null, gaze = null) {
    bots.forEach((b, i) => {
      b.now = now; pose(b, t, dt, loud, gaze); for (const [name, o] of [['head', head], ['visor', head], ['face', head], ['ears', head], ['body', hip], ['belt', hip]]) part[name].setMatrixAt(i, o.matrixWorld);
      for (let j = 0; j < 2; j++) { part.upper.setMatrixAt(i * 2 + j, shoulder[j].matrixWorld); part.fore.setMatrixAt(i * 2 + j, elbow[j].matrixWorld); part.elbows.setMatrixAt(i * 2 + j, elbow[j].matrixWorld); part.thigh.setMatrixAt(i * 2 + j, leg[j].matrixWorld); part.shin.setMatrixAt(i * 2 + j, knee[j].matrixWorld); }
      part.mug.setMatrixAt(i, b.holds === 'mug' ? hand.matrixWorld : none); at.setFromMatrixPosition(head.matrixWorld); b.top = at.y; const f = max(0, FACES.indexOf(b.frame)); b.eyes = (b.eyes || 0) + (b.glance - (b.eyes || 0)) * min(1, dt * 12); cells.setXY(i, (f % 4) - b.eyes * 0.05, f < 4 ? 1 : 0);
      flatOne.position.set(b.x, 0.012, b.z); flatOne.scale.setScalar(b.fade ?? 1); flatOne.updateMatrix(); part.shade.setMatrixAt(i, flatOne.matrix); const on = b.id === seen ? 1.35 : { working: 1 + 0.1 * sin(t * 5), alert: 1.15 + 0.2 * sin(t * 8), todo: 0.9, ready: 1 }[b.state] || (b.until > now ? 0.9 : 0); flatOne.position.y = 0.02; flatOne.scale.setScalar(max(on, 0.0001)); flatOne.updateMatrix(); part.ring.setMatrixAt(i, flatOne.matrix);
    });
    for (const m of Object.values(part)) m.instanceMatrix.needsUpdate = true; cells.needsUpdate = true;
  }
  return { draw, parts: part };
}
