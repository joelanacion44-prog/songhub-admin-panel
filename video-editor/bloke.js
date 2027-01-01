// "3D bloke": a scene in a real 3D world of blocks, drawn in ink and three steps of light, filmed in several shots the way short story videos are:
// a crane from above, a walk up to the person, somebody seen from the back, the thing from close by, the face. The camera never stands still.
import { drawn, turn } from './breath.js';
import { placeFor } from './camera.js';
import { ALIKE, DOINGS, SPEED } from './doings.js';
import { arrival } from './arrive-things.js';
import { eventThing } from './event-things.js';
import { rideThing } from './ride-things.js';
import { CARRIED, climbed, inSky, isVehicle, LIFT, liftOf } from './rides.js';
import { bring, keyOf, namedThing, thingOf } from './art.js';
import { extra, lookOf, somebody } from './bloke-folk.js';
import { beast, beastIn, spotOf } from './bloke-beasts.js';
import { star } from './bloke-stars.js';
import { cloudsOf } from './bloke-pixel.js';
import { allowNature, board, chance, forget, inkMat, Kit, loadThree, nature, setLook, T } from './bloke-kit.js';
import { heaven, lighten, paintSky, wind, paintsReady } from './nature.js';
import { buildPlace, CROWDED, isIndoors, makeProp, propFor } from './bloke-world.js';
import { DRAWN, lookFor } from './style-engine.js';
import { through } from './bloke-lens.js';
import { cardFor, closing, directed, isGrand, standFor } from './shots.js';
import { along, pathFor } from './camera-path.js';
import { secondSpeaks, speechOf } from './acting.js';
import { paperFolk } from './paper-folk.js';
import { REAL, realOf, sideTable } from './real-things.js';
import { howOf, intoHand, isHeld, moveOf, namedInHand, outOf, topsOf } from './held.js';
import { looked } from './stage.js';
import { dress } from './folk.js';
import { lookFrom } from './scene-words.js';
import { amountIn, drawKomiks, feelingOf, lightOf, readyKomiks, shotsOf } from './komiks.js';

const { sin, cos, min, max, PI } = Math;
const ease = (p) => { const x = min(1, max(0, p)); return x * x * (3 - 2 * x); };
const inside_ = (world) => world.inside;
// The thing itself from close by, where it stands, with the place behind it.
function besideView(it, side) {
  const { size, wall, floor, span = 1, above = 0.35 } = it.userData; const { x, y, z } = it.position; const mid = y + size * (floor && !wall ? 0.6 : 0.45); const far = max(3, size * 1.5 + 1.2, span * 1.75 + 1.3); /* the whole of it is seen, also in a narrow picture */ const a = it.rotation.y + side * 0.32; const spot = (k) => [x + sin(a) * far * k, max(0.5, mid + above), z + cos(a) * far * k]; return { from: spot(1.14), to: spot(1), see: [x, mid, z], real: true };
}
// The side from which nothing stands before the thing; looked for once.
let ray = null;
function openView(world, it, side) {
  ray ??= new T.Raycaster(); const near = it.userData.clear ??= {}; if (near[side] !== undefined) return besideView(it, near[side]); const own = new Set(); it.traverse((o) => own.add(o)); world.scene.updateMatrixWorld(true); const all = []; world.scene.traverseVisible((o) => { if (o.isMesh && !own.has(o) && !o.isInstancedMesh && o.geometry.attributes.position?.count < 60000 && (o.geometry.parameters?.radius || 0) < 40) all.push(o); }); let best = side; let least = 9;
  for (const s of [side, side * 0.1, -side, side * 2.2, -side * 2.2]) { const { from, see } = besideView(it, s); const eye = new T.Vector3(...from); let hits = 0; for (const [dx, dy] of [[0, 0], [-0.3, 0.1], [0.3, 0.1], [0, 0.35]]) { const to = new T.Vector3(see[0] + dx * it.userData.size, see[1] + dy * it.userData.size, see[2]); ray.set(eye, to.clone().sub(eye).normalize()); ray.far = eye.distanceTo(to) - it.userData.size * 0.45; if (ray.far > 0 && ray.intersectObjects(all, false).length) hits++; } if (hits < least) { least = hits; best = s; } if (!hits) break; }
  near[side] = best; return besideView(it, best);
}
// Where a thing is on its way from or to a hand, when the line tells of it: the word is heard at that part of the voice.
function tripOf(world, plan, t, seconds) { const move = world.held?.userData.move; if (!move) return null; const when = 0.25 + move.at * (plan.spoken || seconds * 0.8); return { ...move, out: outOf(move, t, when), since: t - when }; }
// The vehicle, the water or the ball goes with the person; a drawn person is lifted to its seat.
const SMALLER = ['boy', 'girl', 'student'];
function carriedBy(world, act, t, film, far) {
  const { ride, hero, other } = world; const on = !film.back && !film.thing; const way = hero.rotation.y; const size = hero.scale.x; const away = way < 0 ? -1 : 1; // the side that the camera does not see
  const at = (x, z) => [hero.position.x + cos(way) * x + sin(way) * z, hero.position.z - sin(way) * x + cos(way) * z]; const two = other && act === 'drive'; const [bx, bz] = at(two ? 0.34 * away : 0, act !== 'ride' ? 0 : ride.model === 'tricycle' ? 0.35 : 0.62);
  ride.it.visible = on; ride.it.scale.setScalar(size); ride.it.position.set(bx, 0, bz); ride.it.rotation.y = way; ride.tick(t, far / size, away); if (ride.water) { ride.water.it.visible = on; ride.water.tick(t); }
  const seat = (p, x, z, deed, lift, late, talks = false) => { p.visible = on; const [px, pz] = at(x, z); p.position.set(px, 0, pz); p.rotation.y = way; if (p.userData.paper) p.userData.flip = hero.userData.flip; p.userData.move(t + late, deed, talks); p.position.set(px, lift, pz); };
  if (act === 'climb') { const [up, on_] = climbed(t); const [bx0, bz0] = at(0, -1.1); const [x, z] = at(0, on_ * size - 1.1); ride.it.position.set(bx0, 0, bz0); if (on) hero.position.set(x, hero.position.y + up * size, z); world.lift = on ? [x, up * size, z] : null; return; }
  if (ride.driver) { const trike = ride.model === 'tricycle'; const drawn = ride.driver.userData.paper; seat(ride.driver, trike ? 1.3 * away : 0, trike ? 0.35 : 1.75, trike ? 'motor' : 'drive', drawn ? (trike ? LIFT.motor : LIFT.ride) : trike ? 0 : 0.16, 0.4); }
  if (other && isCarried(act)) { const drawn = other.userData.paper; const small = SMALLER.includes(world.with); const [x, z, up] = { drive: [0.76 * away, -0.12, 0], ride: [ride.model === 'tricycle' ? 0.42 * away : 0, ride.model === 'tricycle' ? -0.3 : -1.15, 0], motor: [0, -0.66, 0.14], boat: [0, -1.05, -0.26], swim: [1.25 * away, -0.7, 0] }[act]; seat(other, x, z, world.mate, drawn ? liftOf(act, small) + (act === 'motor' ? 0.1 : 0) : up, 0.7, world.answers); }
  if (on && hero.userData.paper) hero.position.y += liftOf(act, SMALLER.includes(world.who));
}
const isCarried = (act) => CARRIED.includes(act);
const DIP = { swim: 1.15, boat: 0.3, ride: -0.2, bike: -0.2, propose: 0.5 }; // where the face is: lower in the water
const meets = (act) => ['punch', 'push', 'scold', 'shout', 'propose'].includes(act); // two who face each other
// What somebody has in the hand, from close by.
function heldView(it, side, paper, trip) {
  let [x0, y, z] = it.userData.middle; if (paper && side < 0) x0 = -x0; if (trip?.out) { const q = trip.out; const [a, b, c] = trip.spot; x0 += (a - x0) * q; y += (b + 0.35 - y) * q; z += (c - z) * q; } const x = x0; const far = max(2.7, it.userData.reach * 1.45 + 1.5); return { from: [x + side * 0.9, y + 0.5, z + far * 1.12], to: [x + side * 0.55, y + 0.35, z + far], see: [x * 0.82, y + 0.06, z], real: true };
}
// The people of the 3D looks are filmed once more from the front, for the glass of a mirror.
let pool = null;
function reflect(world, beside) {
  if (!view) return; const { glass } = beside.userData; pool ??= { to: new T.WebGLRenderTarget(256, 480, { type: T.HalfFloatType }), cam: new T.PerspectiveCamera(38, 256 / 480, 0.1, 60) }; const { hero } = world; const { x, z } = hero.position; pool.cam.position.set(x + 0.5, 2.1, z + 6); pool.cam.lookAt(x, 1.7 - world.tall * 0.4, z);
  if (glass.pane.material.map !== pool.to.texture) { pool.to.texture.wrapS = T.RepeatWrapping; pool.to.texture.repeat.x = -1; pool.to.texture.offset.x = 1; glass.pane.material.map = pool.to.texture; glass.pane.material.color.set('#cfe2ea'); glass.pane.material.needsUpdate = true; }
  beside.visible = false; hero.visible = !world.unseen; view.setRenderTarget(pool.to); view.render(world.scene, pool.cam); view.setRenderTarget(null); beside.visible = true; hero.visible = true;
}
// Who stands before a mirror is seen in it: the same drawing, the other way round, cut at the frame.
function mirrored(world, beside, cam) {
  const { hero } = world; const { twin } = hero.userData; const glass = beside?.userData.glass; twin.visible = Boolean(glass) && !world.unseen; if (!twin.visible) return;
  const k = 0.7; const main = hero.userData.sheet; const v = beside.worldToLocal(cam.position.clone()); const lean = max(-0.34, min(0.34, v.x * -0.05)); twin.scale.set(-main.scale.x * k, main.scale.y * k, 1); twin.position.set(lean, 0.5 + main.position.y * k + (hero.userData.low || 0), glass.z); twin.rotation.set(0, 0, 0); twin.renderOrder = 2;
  const cut = (nx, d) => { const p = new T.Plane(new T.Vector3(nx, 0, 0), d); return p.applyMatrix4(beside.matrixWorld); }; beside.updateMatrixWorld(); const top = new T.Plane(new T.Vector3(0, -1, 0), glass.y + glass.h / 2).applyMatrix4(beside.matrixWorld); const floor = new T.Plane(new T.Vector3(0, 1, 0), -(glass.y - glass.h / 2)).applyMatrix4(beside.matrixWorld); twin.material.clippingPlanes = [cut(1, glass.w / 2), cut(-1, glass.w / 2), top, floor];
}
const mix = (a, b, p) => a.map((v, i) => v + (b[i] - v) * p);
const DANGER = /\b(dudurog\w*|gigising|nagising ang higante|sunog|nasusunog|giyera|sumabog|delikado|kapahamakan|demonyo|halimaw|crush|fire|danger|monster|explode\w*)\b/i;
const ASLEEP = /\b(tulog|natutulog|himbing|nakapikit|asleep|sleep\w*)\b/i;
const GIANT = /\b(higante|kapre|giant)\w*/i;
const SOLDIER = /\b(sundalo|hukbo|heneral|kapitan|army|soldiers?|major|general|militar)\b/i;
const MANY = /\b(lahat|mga tao|taumbayan|kapitbahay|sumigaw sila|everyone|people|crowd|neighbou?rs?)\b/i;
const UNSEEN = /\b(wala|walang|nawala|nawawala|naglaho|hindi (?:niya )?(?:makita|nakita)|no|without|vanished|missing)\b[^.!?]{0,30}\b(?:repleksi\w*|reflection)|\b(?:repleksi\w*|reflection)\b[^.!?]{0,20}\b(?:nawala|naglaho|vanished|disappeared|is gone)\b/i; // the mirror stays empty when the line says so
const NOTES = /\b(?:(?:kumanta|umawit|kanta|awit)\w*|sing(?:s|ing|er)?|sang|songs?)\b/i;

let view = null; // one renderer for everything on the page
let uses = 0; // how often it was taken, so that a picture that waits is known to be the last one
let broken = false;
// A computer without a good graphics card gets fewer dots and shadows that are renewed less often; the first pictures show how fast it is.
const pace = { seen: 0, spent: 0, slow: false, turn: 0, live: false };
// Shown while it plays (true), where time does not wait, or made into a film (false), where every picture is drawn whole: thirty different ones a second.
export const setLive = (on) => { pace.live = Boolean(on); };
function renderer(w, h) {
  uses += 1;
  if (!view) {
    view = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' }); // the picture is fetched a little later, see aheadBloke()
    view.outputColorSpace = T.SRGBColorSpace; view.localClippingEnabled = true;
    view.shadowMap.enabled = true; view.shadowMap.type = T.PCFShadowMap; view.shadowMap.autoUpdate = false;
    view.domElement.addEventListener('webglcontextlost', (e) => { e.preventDefault(); worlds.clear(); view = null; });
  }
  const size = view.getSize(new T.Vector2());
  if (size.x !== w || size.y !== h) view.setSize(w, h, false);
  return view;
}

const SKIES = { day: ['#2f6fe8', '#a9dcff'], sunset: ['#6a3fa8', '#ff9a5c'], night: ['#1a1f63', '#3a4bb8'], danger: ['#5a1f9a', '#e0508a'], wet: ['#4a5688', '#8f9cc4'] };
const LIGHTS = { day: ['#fff3da', 2.7, '#a9bcff', '#6a55a8', 1.9], sunset: ['#ffc592', 2.6, '#c9b4ff', '#5a3f98', 1.8], night: ['#b9c8ff', 1.9, '#7f8cf0', '#4a3f98', 1.9], danger: ['#ff8a4a', 2.8, '#c86aff', '#7a1f5c', 1.5], wet: ['#cfd8f5', 1.6, '#9aa6e0', '#55508f', 1.8], room: ['#fff0d2', 2.3, '#c3ccff', '#7a66b0', 2] };

// The pixel look has a clear sky, a strong warm sun and blue shadows.
const CLEAR = { day: ['#0f6cf0', '#e9f1ea'], sunset: ['#4a5ad0', '#ffc07a'], night: ['#0c1440', '#34509a'], danger: ['#5a1f5a', '#ff8a5a'], wet: ['#5a6a8a', '#aab6c4'] };
const SUNS = { day: ['#fff2d0', 4.5, '#a4c4ff', '#6a62b0', 2], sunset: ['#ffbe78', 4.1, '#c0b2ff', '#6a50a0', 2], night: ['#b4c6ff', 2.3, '#7f96fa', '#4a4a9a', 2.4], danger: ['#ff9a5a', 3.2, '#d08aff', '#6a2050', 1.3], wet: ['#dbe2f0', 2.4, '#a9badf', '#626a90', 2.3], room: ['#fff0d2', 3.4, '#ccd6ff', '#8f84bc', 2.4] };

function build(plan) {
  if (plan.spot && plan.spot !== plan.at) plan = { ...plan, at: plan.spot }; // here every place is built
  const pixel = plan.style === 'piksel';
  const toy = plan.style === 'roblox'; const film = plan.style === 'block' || toy; const paper = DRAWN.includes(plan.style); const cine = plan.style === 'cine'; const real = !plan.host; const eng = plan.engine || (film || (paper && plan.style !== 'komiks') ? lookFor({ look: 'auto' }, plan) : null);
  setLook(pixel ? 'pixel' : toy ? 'toy' : film ? 'film' : { cine: 'cine', craft: 'craft', stick: 'sketch' }[plan.style] || 'ink', Boolean(eng));
  allowNature(Boolean(eng) && !plan.host);
  const scene = new T.Scene();
  const say = plan.say || '';
  const night = plan.time === 'night';
  const inside = isIndoors(plan.at);
  const danger = DANGER.test(say);
  const wet = ['rain', 'storm'].includes(plan.weather);
  const kind = danger ? 'danger' : wet && !night ? 'wet' : plan.time;
  const [skies, lights] = pixel ? [CLEAR, SUNS] : [SKIES, LIGHTS];
  const [top, low] = eng && !['sea', 'space'].includes(plan.at) ? eng.sky : skies[plan.at === 'sea' ? 'day' : plan.at === 'space' ? 'night' : kind] || skies.day;
  // The sky is a drum of colour around everything, with painted clouds.
  heaven.low = low; heaven.top = top; const wild = nature() && !inside && !['space', 'sea', 'sky'].includes(plan.at);
  const fine = eng && !pixel ? 4 : 1;
  const sky = board(1, 1, 512 * fine, 256 * fine, (c, w, h) => {
    if (wild) paintSky(c, w, h, { top, low, sun: night ? '' : '#fffdf2', night, thick: wet ? 0.75 : 0.57, seed: plan.seed || 0 }); c.scale(fine, fine); w /= fine; h /= fine;
    if (!wild) { const g = c.createLinearGradient(0, 0, 0, h * (pixel ? 0.5 : 0.62)); g.addColorStop(pixel ? 0.66 : 0, top); g.addColorStop(1, low); c.fillStyle = g; c.fillRect(0, 0, w, h); }
    if (!wild && !pixel && !inside && plan.at !== 'space') for (let i = 0; i < 16; i++) { c.fillStyle = `rgba(255,255,255,${night || danger ? 0.1 : eng ? 0.32 : 0.5})`; const [x, y, k] = [chance(i * 3) * w, 40 + chance(i * 5) * 70, 0.6 + chance(i * 7) * 0.6]; c.beginPath(); for (const [a, b, r] of [[0, 0, 3.4], [6, -2.6, 4.6], [13, -4, 5.6], [20, -2.2, 4.6], [26, 0, 3.4], [9, 0.6, 3.6], [17, 0.6, 3.6]]) { c.moveTo(x + (a + r) * k, y + b * k); c.ellipse(x + a * k, y + b * k, r * k, r * k * 0.8, 0, 0, 6.3); } c.fill('nonzero'); }
    if (night) for (let i = 0; i < 90; i++) { c.fillStyle = `rgba(255,255,255,${0.3 + chance(i) * 0.6})`; if (eng) { c.beginPath(); c.arc(chance(i * 2) * w, chance(i * 7) * h * 0.5, 0.3 + chance(i * 3) * 0.35, 0, 7); c.fill(); } else c.fillRect(chance(i * 2) * w, chance(i * 7) * h * 0.5, 1.3, 1.3); }
  }, { lit: true });
  sky.geometry.dispose(); sky.geometry = new T.SphereGeometry(80, 24, 12); sky.material.side = T.BackSide; sky.material.depthWrite = false; scene.add(sky);
  scene.fog = inside ? null : new T.Fog(low, ...(eng ? eng.haze : [26, 88])); sky.material.fog = false;
  const [sun, power, over, under, soft] = eng ? [eng.sun[0], eng.sun[1] * (pixel ? 1.35 : film || cine ? 1 : 0.8), eng.air[0], eng.air[1], eng.air[2] * (film || pixel || cine ? 1 : 0.85)] : lights[inside && !danger ? 'room' : kind] || lights.day;
  const dim = night || ['dilim', 'multo', 'pula'].includes(eng?.id); // a room at night: less light from everywhere, a warm lamp, and shadows
  const paler = (c) => (plan.style === 'stick' ? `#${new T.Color(c).lerp(new T.Color('#ffffff'), dim ? 0.3 : 0.62).getHexString()}` : c); // white paper keeps its white
  const key = new T.DirectionalLight(paler(sun), inside && night ? power * (eng && !pixel ? 0.42 : 0.8) : (inside && eng && !pixel ? power * 0.8 : power) * (plan.style === 'stick' ? 0.8 : 1));
  key.position.set(...(eng ? (inside ? [eng.sun[2][0] * 0.6, 12, 10] : eng.sun[2].map((v, i) => (i === 1 ? Math.max(6, v) : v))) : [-6, 12, 9])); key.target.position.set(0, 0, -3); key.castShadow = true;
  Object.assign(key.shadow.camera, { left: -13, right: 13, top: 13, bottom: -12, near: 1, far: 40 }); key.shadow.mapSize.setScalar(nature() || pixel ? 2048 : 1536); key.shadow.bias = -0.002; key.shadow.normalBias = film ? 0.1 : 0.05; if (film || cine) key.shadow.radius = 2.5;
  scene.add(key, key.target, new T.HemisphereLight(paler(over), paler(under), soft * (eng && inside && !pixel ? (dim ? 0.62 : 0.85) : 1)));
  if (eng) { const rim = new T.DirectionalLight(paler(eng.rim[0]), eng.rim[1] * (plan.style === 'stick' ? 0.4 : 1)); rim.position.set(key.position.x > 0 ? -6 : 6, 4.5, -7); rim.target.position.set(0, 1.6, 0); scene.add(rim, rim.target); const front = new T.DirectionalLight('#fff4ea', pixel ? 0.5 : dim ? (toy ? 1 : 0.4) : 0.8); front.position.set(rim.position.x * 0.3, 3, 10); front.target.position.set(0, 2, 0); scene.add(front, front.target); if (inside) { const lamp = new T.PointLight(dim ? '#ffc890' : eng.sun[0], dim ? 13 : 9, 15, 1.7); lamp.position.set(-2.4, 4.3, 1.4); scene.add(lamp); } }
  const ground = buildPlace(plan.at, night); scene.add(ground);
  const clouds = pixel && !inside && !['space', 'sea'].includes(plan.at) ? cloudsOf(plan.seed % 9) : null;
  if (clouds) { if (night || danger) clouds.material.color.set(night ? '#5a6cb0' : '#ffb0a0'); scene.add(clouds); }

  // Nobody is glad about a danger, also not in the last scene, where people usually cheer.
  const feel = plan.chased || danger && feelingOf(plan) === 'happy' ? 'shock' : feelingOf(plan);
  const deed = plan.act === 'view' ? 'point' : danger && plan.act === 'cheer' ? 'surprised' : plan.act;
  const seed = plan.seed || 0;
  const army = SOLDIER.test(say) && ['man', 'worker', 'grandfather'].includes(plan.person.who);
  const draws = (p, f, n, small) => paperFolk(p, { feel: f, seed: n, engine: eng, small, night: dim, style: plan.style, side: key.position.x > 0 ? 1 : -1 }); const hero = plan.star ? star(plan.star.kind, seed % 7, feel) : paper ? draws(plan.person, feel, seed % 7) : somebody(lookOf(army ? { ...plan.person, who: pixel ? 'soldier' : 'worker' } : plan.person, seed), feel, seed % 7, deed); scene.add(hero);
  const pair = Boolean(plan.pair) && plan.act !== 'together'; const theirs = pair ? (['run', 'hide', 'fall'].includes(plan.mate) ? 'shock' : ['cry', 'sad', 'bow', 'palm'].includes(plan.mate) ? 'sad' : plan.mate === 'scold' ? 'angry' : ['hurt', 'stagger', 'ears', 'tremble'].includes(plan.mate) ? 'shock' : ['hug', 'clap', 'laugh', 'cheer', 'dance', 'wave'].includes(plan.mate) ? 'happy' : plan.mate === 'surprised' ? 'shock' : 'plain') : ''; const other = pair && plan.star ? star(plan.star.with.kind, seed % 5, theirs, 0.92) : pair ? paper ? draws(plan.other, theirs, 5) : somebody(lookOf(plan.other, seed + 3), theirs, 5, plan.mate) : plan.act === 'together' ? paper ? draws(plan.other, feel === 'plain' ? 'happy' : feel, 5) : somebody(lookOf(plan.other, seed + 3), feel === 'plain' ? 'happy' : feel, 5) : null;
  hero.userData.acts = true; if (other) other.userData.acts = true;
  if (other) { other.position.set(1.9, 0, -0.35); other.rotation.y = -0.5; scene.add(other); }
  const crowd = []; const ride = rideThing(plan.act, seed, plan.wheels); if (ride) { scene.add(ride.it); if (ride.water) scene.add(ride.water.it); }
  // Animals: one beside the person, or a herd all over the place. They run when the line says so.
  const animal = plan.star ? plan.star.many ? { kind: plan.star.kind, many: true } : plan.star.with?.many ? { kind: plan.star.with.kind, many: true } : null : beastIn(say, plan.items);
  const herd = [];
  if (animal && (animal.many || animal.kind === 'fish') && !inside) for (let i = 0; i < (animal.many ? 15 : 5); i++) { const b = beast(animal.kind, i); const [x, z] = spotOf(i, seed % 11); b.position.set(x, animal.kind === 'fish' && plan.at === 'sea' ? 1 + chance(i) * 4 : 0, z); b.rotation.y = chance(i * 11) * 6.3; b.scale.setScalar(animal.kind === 'emu' ? 1 : 1.25); b.userData.home = [x, z, b.rotation.y]; scene.add(b); herd.push(b); }
  const runs = /\b(tak(bo|as)\w*|tumakbo|tumatakbo|nagtakbuhan|kumalat|sumugod|hinabol|habulan|run\w*|scatter\w*|charge\w*|chase\w*|outrun)\b/i.test(say);
  const many = plan.host || plan.star ? 0 : MANY.test(say) ? (paper ? 6 : 9) : herd.length || (paper && plan.tense) ? 0 : army ? 5 : CROWDED.has(plan.at) && !other && !plan.alone ? 5 : 0;
  const busyHere = real && !paper && !pixel && !plan.host && !MANY.test(say) && !plan.tense && !plan.alone && !['shock', 'happy'].includes(feel) && !herd.length && !other ? livesIn(plan.at, seed) : null;
  for (const [i, one] of (busyHere || []).entries()) { const p = extra(i * 2 + (seed % 5), 'plain', one.does || ''); p.position.set(one.x, 0, one.z); p.rotation.y = one.turn; p.userData.does = one.does || 'talk'; p.userData.says = one.says; scene.add(p); crowd.push(p); }
  for (let i = 0; i < (busyHere ? 0 : many); i++) {
    const p = paper ? draws(looked(dress(['man', 'woman', 'boy', 'worker', 'student', 'girl'][(i + seed) % 6], seed + i * 31, i % 2), lookFrom(['man', 'woman', 'boy', 'worker', 'student', 'girl'][(i + seed) % 6], Math.imul(seed + i * 91 + 5, 2654435761) >>> 0)), plan.tense ? 'shock' : feel === 'plain' ? 'plain' : feel, i, true) : extra(i + (seed % 5), plan.tense ? 'shock' : feel === 'plain' || feel === 'doubt' ? (i % 3 ? 'plain' : 'happy') : feel);
    const row = Math.floor(i / 5);
    p.position.set((i % 5 - 2) * 1.95 + (chance(i + seed) - 0.5) * 0.7 + row * 0.7, 0, -2.9 - row * 1.7 - chance(i * 3) * 1.1);
    if (plan.at === 'school') p.position.z -= 0.2;
    p.rotation.y = -p.position.x * 0.07; scene.add(p); crowd.push(p);
  }
  let giant = null;
  if (GIANT.test(say) && !inside && !paper) { giant = somebody({ who: 'farmer', top: '#3f8f4f', legs: '#5a4636', skin: '#e8a08c', hair: '#3f9f3f', old: false }, danger ? 'angry' : feel === 'plain' ? 'happy' : feel, 1); giant.scale.setScalar(8.5); giant.position.set(1, -11, -30); giant.userData.asleep = ASLEEP.test(say); scene.add(giant); }

  // The thing of the line: beside the person, and once more on a stand for the shot from close by.
  const found = amountIn(say); const amount = found && /^\d{1,2}$/.test(found) && !/\b(?:piso|pisong|pesos?|php|pera|bayad|presyo|halaga|utang|sahod|dollars?|bucks|cents?)\b|[₱$]/i.test(say) ? '' : found; // "number 3" is no money
  const items = plan.star ? [] : plan.items?.filter((e) => !(animal && /[\u{1F400}-\u{1F43F}\u{1F980}-\u{1F9AE}]/u.test(e))).filter((k) => !(inside && isVehicle(k) && !/\b(?:laruan\w*|toy)\b/i.test(say)) && !(plan.event && !plan.show.length) && !(inSky(k) || /[✈🚁🚢⛵🚤🛶🚆🚂🚇🏦🏥🏫🏢🏬🏭🏛🏟🏰⛪🏨🏪🏊]/u.test(k)) && (plan.show.length || !/[⭐❤💡🌟🛡]/u.test(k)) && !(plan.fireworks && /[🎆🎇🧨✨]/u.test(k))) || []; // these are guesses for a line without a thing
  if (real && !herd.length && !plan.star) { // things that only the 3D world has, and what the line itself puts in a hand
    const has = (k) => items.some((q) => q.replace(/\uFE0F/g, '') === k.replace(/\uFE0F/g, '')); const only = plan.show.filter((k) => realOf(k) && !keyOf(k) && !has(k)); if (only.length) { if (!plan.show.some((k) => keyOf(k))) items.length = 0; items.unshift(...only); }
    const word = namedInHand(say, (w) => { const g = namedThing(w); return g && (realOf(g) || keyOf(g)) ? g : thingOf(w); }); if (word && !/[\u{1F400}-\u{1F43F}\u{1F980}-\u{1F9AE}\u{1F440}-\u{1F450}\u{1F464}-\u{1F487}\u{1F600}-\u{1F64F}\u270A-\u270D\u{1F590}\u{1F3E0}-\u{1F3F0}\u{1F680}-\u{1F6A9}]/u.test(word)) { /* no animal, hand, person, house or car */ const at = items.findIndex((q) => q.replace(/\uFE0F/g, '') === word.replace(/\uFE0F/g, '')); if (at >= 0) items.splice(at, 1); items.unshift(word); }
  }
  let name = plan.star ? '' : animal ? `beast:${animal.kind}` : propFor(say, items, real);
  if (real && !pixel && isThere(name, plan.at, inside)) name = '';
  if (['house', 'hut'].includes(name) && ['haunted', 'mansion', 'home', 'village', 'farm'].includes(plan.spot)) name = ''; // the house is the place itself, not a toy of it
  if (inside && ['jeep', 'trike', 'car', 'truck'].includes(name)) name = ''; // no car in the living room
  if (plan.meet && !plan.show.length && !animal) name = ''; // somebody comes; nothing that the line does not say
  if (plan.host || (Object.hasOwn(DOINGS, plan.act) && !plan.show.length && !animal)) name = '';
  if (amount && !plan.star && !plan.host && !herd.length && (!name || !['phone', 'jeep', 'trike', 'fridge', 'store', 'hut', 'house', 'car', 'truck'].includes(name) || /\b(gcash|cellphone|phone|app|online|balanse|panalo|nanalo|jackpot)\b/i.test(say))) name = /\b(gcash|cellphone|phone|app|online|bangko|bank|load|balanse|panalo|nanalo|jackpot|milyon)\b/i.test(say) ? 'phone' : 'paper';
  // What is in the hand: the first thing of the line that a person can carry, unless the line says where it is.
  const sized = (n) => (n.startsWith('real:') ? REAL[n.slice(5)] : { size: ['store', 'house', 'hut', 'jeep', 'trike', 'car', 'truck', 'fridge', 'tv'].includes(n) ? 9 : 2 }); const mayHold = (n, key) => Boolean(n) && real && !n.startsWith('beast:') && isHeld({ key, say, act: plan.act, ...sized(n) });
  const others = plan.host || herd.length ? [] : items.map((key) => [propFor('', [key], real), key]).filter(([n]) => n && n !== name && !(real && !pixel && isThere(n, plan.at, inside)));
  const inHand = mayHold(name, items[0]) ? 0 : 1 + others.findIndex(([n, key]) => mayHold(n, key)) || -1; let held = null; // 0: the thing of the line, 1 and more: one of the others
  let tops = null; const onFloor = /\b(sahig|lupa|damo|kalsada|nahulog|nalaglag|on the (?:floor|ground))\b/i.test(say);
  // A thing that is not large becomes as large as it is in life, and gets a place: on a table, a bed or a shelf of the room, on the ground, or on a stand of its own.
  const lifelike = (it, key) => { if (it.userData.real) return it; const k = 0.95 / it.userData.size; const g = new T.Group(); it.scale.setScalar(k); g.add(it); g.userData = { ...it.userData, size: 0.95, span: 0.95, real: key || 'thing', floor: false, wall: 0, wide: false }; return g; };
  const settle = (it, x, z) => { const turned = (p) => Math.atan2(-p[0] * 0.7, 7 - p[2]); it.scale.setScalar(0.85); scene.add(it); if (onFloor) { it.position.set(x * 0.8, 0, z + 0.3); it.rotation.y = turned([x, 0, z]); return null; } tops ??= inside || ['eatery', 'market', 'store'].includes(plan.at) ? topsOf(ground) : []; const free = tops.shift(); if (free) { it.position.set(...free); it.rotation.y = turned(free); return null; } const table = sideTable(1.15, !inside && !['street', 'city', 'terminal', 'rooftop'].includes(plan.at)); it.position.set(x, 1.15, z); it.rotation.y = turned([x, 0, z]); table.position.set(x, 0, z); scene.add(table); it.userData.table = table; return table; };
  const give = (it, key) => { held = lifelike(it, key); held.userData.how = howOf(key); if (paper) hero.userData.holds = held.userData.how; intoHand(hero, held, 0, '', true); hero.updateMatrixWorld(true); const box = new T.Box3().setFromObject(held); const c = box.getCenter(new T.Vector3()); held.userData.middle = [c.x, c.y, c.z]; held.userData.reach = box.getSize(new T.Vector3()).length();
    const move = moveOf(say); if (move) { // where it comes from or goes to
      let spot = [1.25, 0, 0.8]; if (move.kind === 'give') spot = other ? [other.position.x - 0.55, 1.5 * (other.scale.x || 1), other.position.z + 0.85] : null; else if (move.kind === 'drop') spot = [1.05, 0, 1.15]; else if (!move.low) { const table = sideTable(1.15, !inside && !['street', 'city', 'terminal', 'rooftop'].includes(plan.at)); table.position.set(1.32, 0, 0.45); scene.add(table); spot = [1.32, 1.15, 0.45]; } if (spot) held.userData.move = { ...move, spot }; }
    return held; };
  const make = () => makeProp(name, { amount, gold: feel === 'happy' || /milyon|jackpot|panalo|nanalo/i.test(say), key: items[0], night, held: inHand === 0 });
  let beside = null; let close = null;
  if (name) {
    beside = make(); if (real && !animal && beside.userData.size <= 3 && !beside.userData.real) { beside = lifelike(beside, name); if (inHand) settle(beside, 1.75, 0.15); } close = inHand === 0 || beside.userData.real ? new T.Group() : make(); close.userData.size ??= 1;
    const big = beside.userData.size; const at = beside.userData;
    if (inHand === 0) { beside = give(beside, items[0] || name); close.visible = false; } else if (at.real && !at.floor && !at.wall) { if (!beside.parent) settle(beside, 1.75, 0.15); close.visible = false; } else if (at.real) { // it stands where such a thing stands, as large as it is
      const x = at.wide ? 2.5 : at.wall ? 1.9 : 1.75; const z = at.wall ? (inside ? -5.3 : -2.6) : at.wide ? -2.2 : at.floor ? -0.75 : 0.15; beside.position.set(x, at.wall || 0, z); beside.rotation.y = at.wall ? 0 : -0.42; close.visible = false; scene.add(beside);
    } else {
    if (big > 3) beside.position.set(big > 5 ? 4.4 : 3.4, 0, big > 5 ? -4.6 : -2.6); else { beside.scale.setScalar(0.72); beside.position.set(1.75, 0.9, -0.2); if (animal) { beside.position.set(big > 2.2 ? 2.5 : 1.7, 0, big > 2.2 ? -1.2 : 0.1); beside.scale.setScalar(1); beside.rotation.y = -0.9; } else { const k = new Kit(); k.box(1.75, 0, -0.2, 1.3, 0.9, 1.1, '#c98d55', 'plank'); const crate = k.done(); scene.add(crate); beside.userData.crate = crate; } }
    close.scale.setScalar(2.1 / big); scene.add(beside, close); }
  }
  // The other things of the line, and those the owner asked for: around the person, small ones on a table.
  const around = []; const seen = new Set([name]);
  for (const [i0, [n, key]] of others.entries()) {
    if (seen.has(n) || around.length > 2) continue; seen.add(n); const mine = inHand === i0 + 1;
    let it = makeProp(n, { key, night, held: mine }); if (mine) { around.push(give(it, key)); continue; } if (real && it.userData.size <= 3) it = lifelike(it, key); if (it.userData.real) { const u = it.userData; const left = around.length % 2 === 0; const x = (left ? -1 : 1) * (u.wide ? 2.7 : u.wall ? 2.2 : 2.05); const z = u.wall ? (inside ? -5.25 : -2.8) : u.wide ? -2.6 : u.floor ? -1.3 : -0.5; it.position.set(x, u.wall || (u.floor ? 0 : 1.15), z); it.rotation.y = u.wall ? 0 : left ? 0.4 : -0.4; if (!u.floor && !u.wall) settle(it, x, z); scene.add(it); around.push(it); continue; } const size = it.userData.size; const i = around.length;
    if (size > 3) { it.position.set(i % 2 ? 5.2 : -4.8, 0, -4.4 - i); it.rotation.y = i % 2 ? -0.5 : 0.5; if (inside) it.scale.setScalar(0.6); } else {
      const [x, z] = [0, 0]; // where it stands depends on the shape of the picture
      const k = new Kit(); k.box(x, 0.68, z, 1.36, 0.14, 1.1, '#b9824f', 'plank'); for (const a of [-1, 1]) for (const b of [-1, 1]) k.box(x + a * 0.56, 0, z + b * 0.42, 0.12, 0.68, 0.12, '#7a4c38'); it.userData.crate = k.done(); scene.add(it.userData.crate);
    }
    scene.add(it); around.push(it);
  }
  // What falls or floats.
  const bits = [];
  const bit = (n, w, h, paint, move) => { const proto = board(w, h, 64, 64, paint, { lit: true, clear: true }); for (let i = 0; i < n; i++) { const m = i ? new T.Mesh(proto.geometry, proto.material) : proto; scene.add(m); bits.push([m, i, move]); } };
  if (feel === 'happy' && deed === 'cheer') for (const [j, c0] of ['#ffd257', '#e2542f', '#5dd39e', '#8a5bd0'].entries()) bit(12, 0.17, 0.24, (c) => { c.fillStyle = c0; c.fillRect(0, 0, 64, 64); }, (m, i, t) => { m.position.set((chance(i * 3 + j) - 0.5) * 9, 7 - ((t * (1.6 + chance(i)) + chance(i * 5 + j) * 7) % 7), (chance(i * 7 + j) - 0.6) * 6); m.rotation.set(t * 4 + i, t * 3 + i, 0); });
  if (NOTES.test(say)) bit(9, 0.55, 0.55, (c) => { c.font = '900 58px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 12; c.lineJoin = 'round'; c.strokeStyle = '#191531'; c.strokeText('♪', 32, 34); c.fillStyle = '#fff'; c.fillText('♪', 32, 34); }, (m, i, t) => { const p = (t * 0.45 + i / 9) % 1; m.position.set((i % 2 ? 1 : -1) * (0.9 + chance(i) * 1.1) + sin(t * 3 + i) * 0.15, 2.3 + p * 2.6, 0.4); m.scale.setScalar(0.4 + sin(p * PI) * 0.8); });
  if (wet && !inside) bit(130, 0.03, 0.8, (c) => { c.fillStyle = 'rgba(214,230,255,.75)'; c.fillRect(0, 0, 64, 64); }, (m, i, t) => m.position.set((chance(i * 3) - 0.5) * 13, 8 - ((t * 13 + chance(i) * 9) % 9), (chance(i * 7) - 0.5) * 11));
  if (plan.at === 'sea') bit(26, 0.24, 0.24, (c) => { c.strokeStyle = '#eaffff'; c.lineWidth = 7; c.beginPath(); c.arc(32, 32, 25, 0, 7); c.stroke(); }, (m, i, t) => m.position.set((chance(i * 3) - 0.5) * 10 + sin(t * 2 + i) * 0.2, (t * (0.6 + chance(i)) + chance(i * 5) * 8) % 8, -4 + chance(i * 7) * 5));
  // What goes on behind them: somebody passes, a jeepney drives by, clouds move, flames are never still.
  const life = [ground.userData.live]; if (real) {
    for (const one of [beside, ...around]) if (one?.userData.live && !(one === held && /[⚽🏀]/u.test(one.userData.real))) life.push(one.userData.live); if (!inside) life.push((t) => { sky.rotation.y = t * 0.006; });
    if (['street', 'city', 'terminal'].includes(plan.at) || ['street', 'city', 'terminal'].includes(plan.spot)) { const car = makeProp(['jeep', 'trike', 'car'][seed % 3]); const way = seed % 2 ? 1 : -1; car.rotation.y = way > 0 ? 0 : PI; scene.add(car); life.push((t) => { const p = ((t * 0.2 + (seed % 7) / 7) % 1.5); car.visible = p < 1; car.position.set(way * (-17 + 34 * p), Math.abs(sin(t * 13)) * 0.03, -6.4); }); }
    if (['street', 'city', 'terminal', 'market', 'village', 'school', 'vigan', 'luneta', 'intramuros', 'paoay', 'edsa'].includes(plan.spot) && !herd.length && !plan.alone) for (const n of [0, 1]) { const who = ['woman', 'student', 'man', 'grandmother'][(seed + n) % 4]; const p = paper ? draws(looked(dress(who, seed + n * 57, n), lookFrom(who, Math.imul(seed + n * 177 + 9, 2654435761) >>> 0)), 'plain', n, true) : extra(seed + n * 3, 'plain', 'walk'); scene.add(p); const way = (seed + n) % 2 ? 1 : -1; let drawn = -1; life.push((t) => { const x = ((t * 1.3 + n * 6 + (seed % 5)) % 15) - 7.5; p.position.set(way * x, 0, inside ? -4.4 : -4.6 - n * 0.9); if (p.userData.paper) p.userData.flip = way < 0; else p.rotation.y = way * 1.35; const now = Math.floor(t * (pace.live ? 12 : 30) + 1e-4); if (now !== drawn) { drawn = now; p.userData.move(t + n, 'walk', false); } }); life.passers = [...(life.passers || []), p]; }
  }
  if (plan.cargo) { // a child lies across the arms, and goes where the one who carries it goes
    const kid = paper ? draws(plan.cargo, 'sad', 3) : somebody(lookOf(plan.cargo, seed + 9), 'sad', 3); kid.scale.setScalar(paper ? 0.62 : 0.66); const arms = new T.Group(); arms.add(kid); kid.rotation.set(0, 0, PI / 2 - 0.16); kid.position.set(paper ? 0.9 : 1.0, 0, 0); scene.add(arms);
    life.push((t) => { kid.userData.move(t, 'sad', false); kid.rotation.set(paper ? 0 : -0.5, 0, PI / 2 - 0.16); kid.position.set(paper ? 0.9 : 1.0, 0, 0); const way = hero.rotation.y; arms.rotation.y = way; arms.position.set(hero.position.x + sin(way) * 0.66, hero.position.y + 1.18, hero.position.z + cos(way) * 0.66); arms.visible = hero.visible; });
  }
  const happening = plan.arrives ? arrival(plan.arrives) : eventThing(plan.event); if (happening) { scene.add(happening.it); life.push(happening.tick); }
  if (plan.fireworks && !inside) for (let n = 0; n < 6; n++) { // rockets that go up and open into a ball of sparks
    const mat = new T.MeshBasicMaterial({ color: ['#ff5a5a', '#ffd257', '#5ad1ff', '#8dff7a', '#ff8ae2', '#ffffff'][n], transparent: true, fog: false }); const dots = new T.InstancedMesh(new T.SphereGeometry(0.12, 6, 5), mat, 46); dots.frustumCulled = false; scene.add(dots); const m = new T.Matrix4(); const [x0, y0] = [(chance(n * 7 + (seed % 9)) - 0.5) * 7, 5 + chance(n * 5 + 2) * 1.8];
    life.push((t) => { const p = ((t + 0.6 + n * 0.42) % 2.5) / 2.5; const up = min(1, p / 0.22); const out = p < 0.22 ? 0 : 1 - (1 - (p - 0.22) / 0.78) ** 3; mat.opacity = p < 0.22 ? 0.9 : 1 - ((p - 0.22) / 0.78) ** 2; for (let i = 0; i < 46; i++) { const a = i * 2.39996; const h = 1 - (2 * i + 1) / 46; const r = Math.sqrt(1 - h * h) * 2.2 * out; const k = p < 0.22 ? (i < 5 ? 1 : 0.001) : 1.2 - out * 0.5; m.makeScale(k, k, k); m.setPosition(x0 + cos(a) * r, y0 * up - (p < 0.22 ? i * 0.3 : 0) + h * 2.2 * out - out * out * 0.7, -7.5 + sin(a) * r * 0.5); dots.setMatrixAt(i, m); } dots.instanceMatrix.needsUpdate = true; });
  }
  if (ride && plan.act === 'ride') { ride.driver = paper ? draws(looked(dress('man', seed + 71, false), lookFrom('man', Math.imul(seed + 71, 2654435761) >>> 0)), 'plain', 3, true) : extra(seed + 6, 'plain', plan.wheels === 'tricycle' ? 'motor' : 'drive'); scene.add(ride.driver); }
  return { ride, who: plan.person.who, with: plan.other?.who, mate: plan.mate, scene, hero, other, pair, life, crowd, giant, beside, held, close, around, bits, clouds, herd, runs, animal, pixel, open: ['farm', 'forest', 'mountain', 'beach', 'sky', 'space', 'sea', 'basketball', 'obby', 'lobby'].includes(plan.at), inside, danger, feel, deed, eng, film, line: { craft: '#fff4e2', stick: '#1d1b26' }[plan.style] || '#191531', paper, real, blocky: toy || pixel || plan.style === 'bloke', unseen: UNSEEN.test(say), lens: Boolean(eng) && !pixel && plan.style !== 'stick' && !pace.slow, big: beside?.userData.size > 3, tall: plan.star ? 2.35 - hero.userData.faceAt : { boy: 0.66, girl: 0.66, student: 0.36 }[plan.person.who] || 0 };
}
// What the place already has is not put before it once more as a small copy, and no house stands in a room.
const HAS = { store: ['store', 'street', 'city', 'market', 'terminal', 'basketball', 'village'], house: ['street', 'city', 'market', 'village', 'terminal', 'basketball', 'store', 'vigan'], hut: ['village', 'farm'], tv: ['home'], fridge: ['kitchen', 'eatery'], pot: ['kitchen', 'eatery'] };
export const isThere = (name, at, inside) => Boolean(HAS[name]?.includes(at) || (inside && ['store', 'house', 'hut'].includes(name)));
// What people do in the background of a place, each for themselves: two who talk to each other, somebody with a phone, pupils who write, guests who eat.
function livesIn(at, seed) {
  const pair = (x, z, says = 0) => [{ x: x - 0.75, z, turn: 1.15, does: 'talk', says }, { x: x + 0.75, z: z - 0.15, turn: -1.15, does: 'talk', says: 1 - says }]; const flip = seed % 2 ? -1 : 1;
  switch (at) {
    case 'school': return [[-4.2, -1.9], [-2.3, -3.1], [2.5, -3.1], [4.3, -1.9]].map(([x, z], i) => ({ x, z, turn: x < 0 ? 0.5 : -0.5, does: i % 3 === 1 ? 'read' : 'write' }));
    case 'eatery': return [{ x: -4.3, z: -2.2, turn: 0.7, does: 'eat' }, { x: 3.9, z: -2, turn: -0.7, does: 'eat' }];
    case 'office': return [{ x: -3.9, z: -3.3, turn: 0.6, does: 'type' }, { x: 3.7, z: -3.5, turn: -0.5, does: 'type' }];
    case 'church': return [{ x: -3.1, z: -5.2, turn: PI, does: 'pray' }, { x: 3.4, z: -5.2, turn: PI, does: 'pray' }, { x: 4.6, z: -7.4, turn: PI, does: 'pray' }];
    case 'obby': return [{ x: -2.9, z: -2.4, turn: 0.4, does: 'point' }, { x: 3.1, z: -2.6, turn: -0.4, does: 'talk' }];
    case 'store': return [{ x: -2.7, z: -2.6, turn: 0.5, does: 'phone' }];
    case 'police': return [{ x: 2.6, z: -4.75, turn: -0.2, does: 'call' }];
    case 'hospital': return [{ x: 1.4, z: -4.1, turn: -0.9, does: 'talk', says: 0 }];
    case 'street': case 'city': case 'market': case 'village': case 'terminal': case 'basketball': case 'lobby': case 'plain': return [...pair(flip * -2.5, -4.3), { x: flip * 3.1, z: -4, turn: flip * -0.5, does: 'phone' }, ...pair(flip * 4.9, -6.2, 1)];
    default: return null;
  }
}
const worlds = new Map(); // the last few scenes, by their plan
// While the chip gets a scene ready nothing is thrown away: scenes share materials, and three.js would wait for ever for one that is gone. Afterwards all at once.
let readying = 0; const bin = []; const throwAway = (scene) => { if (readying) bin.push(scene); else forget(scene); };
const allReady = () => { readying--; if (!readying) for (const scene of bin.splice(0)) forget(scene); };
function worldOf(plan) {
  if (!worlds.has(plan)) {
    if (worlds.size > 2) { const [old, w] = worlds.entries().next().value; worlds.delete(old); throwAway(w.scene); }
    worlds.set(plan, build(plan));
  }
  return worlds.get(plan);
}

export async function readyBloke(plan) {
  try {
    await Promise.all([loadThree(), paintsReady(), document.fonts?.load('900 60px Archivo').catch(() => {}), bring([keyOf('📱')].filter(Boolean))]);
    const probe = document.createElement('canvas').getContext('webgl2'); broken = !probe; probe?.getExtension('WEBGL_lose_context')?.loseContext();
  } catch (error) { console.warn('No 3D here', error); broken = true; }
  if (broken && !plan.back3dTried) { plan.back3dTried = true; await readyKomiks(plan); }
  return plan;
}

// Where the camera begins, where it ends, and what it looks at, for every kind of shot.
function filming(shot, world, side) {
  const { inside, big, giant, pixel, herd } = world;
  if (pixel && !inside && !giant) { // high above the land, or from down on the ground
    if (shot.kind === 'wide') return shot.n % 2 && !herd.length ? { from: [side * 3.2, 0.7, 9.5], to: [side * 1.8, 0.8, 7.2], see: [0.6, 2.5, -2] } : !world.open ? { from: [side * 4.4, 8.6, 10.5], to: [side * 2.4, 5.6, 8.6], see: [0, 0.8, -3.4] } : { from: [side * 10, 11.5, 11], to: [side * 5, 7.4, 9], see: [side * -0.6, 0.6, -5.4] };
    if (shot.kind === 'mid' && shot.n % 2) return { from: [side * 2.6, 0.8, 7.4], to: [side * 1.7, 0.95, 6], see: [0.1, 2.25, -0.3] };
    if (shot.kind === 'insert' && herd.length) return { from: [side * 3.4, 0.9, 6.4], to: [side * 2, 1.1, 4.9], see: [0, 1.3, 1.2], thing: true, pack: true };
  }
  const f = inside ? 0.72 : 1;
  if (giant && shot.kind !== 'face') return { from: [side * 2.4, 0.9, 7.4], to: [side * 1.6, 1.2, 6.2], see: [0.4, 6.4, -12], back: true };
  if (shot.kind === 'wide') {
    if (shot.n % 2 && !inside) return { from: [side * 1.5, 1.5, 7.6], to: [side * 0.8, 2.6, 5.8], see: [0, 2.7, -6], back: true };
    return { from: [side * 5 * f, 6.4 * f, 11.6 * f], to: [side * 2.4 * f, 3 * f, 9 * f], see: [big ? 1 : 0.5, 1.7, -1] };
  }
  if (world.film && !big) { // closer and slower than the other looks: waist, chest and face, with the eyes in the upper third
    if (shot.kind === 'mid') return [{ from: [side * 1.5, 1.9, 5.7], to: [side * 0.9, 2.15, 4.9], see: [0.1, 1.95, 0] }, { from: [side * 2.9, 1.35, 4.9], to: [side * 2.2, 1.6, 4.4], see: [0, 2.05, 0] }, { from: [side * -0.6, 3, 5.4], to: [side * 0.4, 2.6, 4.7], see: [0, 1.95, 0] }][shot.n % 3];
    if (shot.kind === 'face') return shot.n % 2 ? { from: [side * 1.7, 2.4, 3.5], to: [side * 1.25, 2.55, 2.9], see: [0, 2.5, 0] } : { from: [side * 0.5, 2.75, 3.7], to: [side * 0.2, 2.65, 2.9], see: [0, 2.5, 0] };
  }
  if (shot.kind === 'mid') return shot.n % 2 ? { from: [side * 3.4, 1.2, 6.9], to: [side * 1.9, 1.5, 5.6], see: [0.15, 2.05, -0.4] } : { from: [side * 0.8, 2.9, inside ? 8.2 : 9.4], to: [side * 1.2, 2.5, inside ? 6.2 : 6.6], see: [0.25, 1.95, -0.6] };
  if (shot.kind === 'insert') return { from: [side * 1.7, 2.3, 7.1], to: [side * 0.7, 1.9, 6], see: [0, 1.62, 2.2], thing: true };
  return { from: [side * 1.15, 2.5, 3.9], to: [side * 0.55, 2.62, 3.05], see: [0, 2.42, 0] };
}

// A world of cubes with a herd, a giant or an animal is filmed from far and high, not as a talk between people.
const roams = (world) => world.pixel && Boolean(world.herd.length || world.giant || world.animal);
// The next picture is asked of the graphics chip and waited for without holding up the page. drawBloke() with the same values then only has to fetch it.
let asked = null; // { plan, t, w, h, cut, side, spent }
export async function aheadBloke(w, h, t, part, plan) {
  if (!T || broken) return; asked = null; let world = worldOf(plan);
  if (!world.warm) { // the first picture of a place: its materials are made ready beside the page, not all in one go
    world.warm = true; await turn(); const cam = (world.cam ??= new T.PerspectiveCamera(40, w / h, 0.1, 200)); readying++; await Promise.race([renderer(w, h).compileAsync(world.scene, cam).catch((error) => console.warn('Warm', error)), new Promise((ok) => { setTimeout(ok, 8000); })]); allReady(); if (!view) return; world = worldOf(plan);
  }
  const began = performance.now(); const made = paint3d(w, h, t, part, plan); const mine = uses; await drawn(view.getContext()); if (view && uses === mine) asked = { mine, plan, t, w, h, ...made, spent: performance.now() - began };
}
export function drawBloke(ctx, w, h, t, part, plan) {
  if (!T || broken) { drawKomiks(ctx, w, h, t, part, plan); return; }
  const ready = asked && asked.plan === plan && asked.t === t && asked.w === w && asked.h === h && asked.mine === uses ? asked : null; asked = null; const began = performance.now(); const { cut, side } = ready || paint3d(w, h, t, part, plan); const world = worldOf(plan);
  ctx.imageSmoothingQuality = 'low'; // the better one takes as long as the drawing itself
  ctx.drawImage(view.domElement, 0, 0, w, h);
  if (!pace.slow && !cut && pace.seen < 8 && ++pace.seen > 2) {
    if (!ready) { const raw = view.getContext(); raw.readPixels(0, 0, 1, 1, raw.RGBA, raw.UNSIGNED_BYTE, new Uint8Array(4)); } // waits until it is really drawn
    pace.spent += ready ? ready.spent : performance.now() - began; if (pace.seen === 8 && pace.spent / 6 > (pace.live ? 55 : 90)) { if (nature() && !pace.lite) { pace.lite = true; pace.seen = 0; pace.spent = 0; } else pace.slow = true; } // first the land gets lighter, and only then the picture smaller
  }
  if (!world.pixel && !world.eng) ctx.drawImage(lightOf(w, h, side, plan.time === 'night'), 0, 0);
}
function paint3d(w, h, t, part, plan) {
  const seconds = part > 0.001 ? t / part : 5;
  plan.shots ??= {};
  const shots = (plan.shots[Math.round(seconds * 20)] ??= plan.host || roams(worldOf(plan)) ? shotsOf(plan, seconds) : (plan.tail && seconds > plan.tail + 1.5 ? (list) => closing(list, seconds) : (list) => list)(directed({ say: plan.say, n: plan.n, act: plan.dozes ? 'dozes' : plan.chased ? 'chased' : plan.fireworks ? 'sparks' : plan.event === 'arrive' ? 'arrive' : plan.event === 'wedding' ? 'wedding' : ['fire', 'flood', 'ghost', 'funeral', 'crash', 'treasure', 'quake', 'bolt'].includes(plan.event) ? 'happens' : plan.act, angle: plan.angle, pair: Boolean(plan.pair), grand: isGrand(plan.spot), things: worldOf(plan).beside !== null || Boolean(amountIn(plan.say || '')) }, plan.tail && seconds > plan.tail + 1.5 ? seconds - plan.tail : seconds)));
  const at = max(0, shots.findLastIndex((s) => t >= s.from - 1e-6));
  const world = worldOf(plan); let shot = shots[at];
  const gone = tripOf(world, plan, t, seconds); if (gone) { // while it is picked up or falls, one quiet view from the front
    const when = t - gone.since; const [a, b] = [when < 1 ? 0 : when - 0.5, Math.min(seconds, when + 1.35)]; if (t >= a && t < b && b - a > 0.6) shot = plan.tripShot ??= { n: shots[0].n, kind: 'wide', view: gone.kind === 'give' ? 'two' : 'full', from: a, to: b };
    if (world.hero.userData.paper) world.hero.userData.holds = (gone.kind === 'pick' ? gone.out > 0.6 : gone.out > 0.4) ? null : world.held.userData.how;
  }
  const { herd, clouds, runs, animal, pixel } = world;
  const { scene, hero, other, crowd, giant, beside, close, bits, feel } = world;
  const run = (t - shot.from) / max(0.3, shot.to - shot.from);
  const side = shot.n % 2 ? -1 : 1;
  const chosen = !shot.view && plan.angle && shot.kind !== 'insert' && !(plan.angle === 'likod' && giant); const placed = chosen ? placeFor(plan.angle, min(1, max(0, run)), side, world.inside) : null;
  const inHand = world.held; const thing = shot.kind === 'insert' ? (beside?.userData.real ? beside : inHand) : null; const film = shot.view === 'arrive' ? { arrive: true, from: h > w ? [0.5 + side * 0.25, 2.5, 11.4] : [side, 2.5, 8.6], to: h > w ? [0.5, 2.1, 9.6] : [side * 0.5, 2.2, 7.4], see: [0.15, 1.75, -2.2] } : thing ? thing === inHand ? heldView(thing, side, Boolean(hero.userData.paper), tripOf(world, plan, t, seconds)) : openView(world, thing, side) : shot.view && !shot.still && isGrand(plan.spot) && ['wide', 'full', 'high'].includes(shot.view) ? cardFor(plan.spot, side) : shot.view && shot.kind !== 'insert' ? pixel && world.open && ['wide', 'high'].includes(shot.view) ? (h > w ? { from: [side * 5, 5.9, 9.4], to: [side * 3, 4.3, 7.9], see: [0, 1.45, -0.9] } : { from: [side * 7, 7.6, 10.5], to: [side * 4, 5.2, 8.6], see: [0, 1.3, -2] }) : standFor(shot.view, side, world.inside) : placed ? { from: placed.eye, to: placed.eye, see: placed.see, back: placed.back } : filming(shot.kind === 'insert' && !close ? { ...shot, kind: 'mid' } : shot, world, side);
  if (film.card && h > w) { const nearer = (v) => [v[0] * 0.4, v[1], v[2]]; film.from = nearer(film.from); film.to = nearer(film.to); } // a narrow picture: the person stays in it, below the famous place
  const act = world.deed;

  world.lift = null; hero.userData.slow = pace.slow; if (other) other.userData.slow = pace.slow; for (const p of [hero, other, ...crowd, ...(world.life.passers || []), world.ride?.driver]) if (p) p.userData.live = pace.live;
  if (hero.userData.paper) { hero.userData.away = Boolean(film.back); hero.userData.flip = side < 0 && !(['hug', 'scold', 'punch', 'push', 'propose'].includes(act) && world.pair); /* towards the other one */ hero.userData.size = ({ wide: 0.6, high: 0.75, full: 0.8 }[shot.view] || 1) * min(1.4, max(0.55, h / 1280)); for (const [i, p] of crowd.entries()) p.userData.flip = i % 2 === 1; if (other) other.userData.flip = true; }
  // Everybody moves; who is seen from the back looks into the world.
  const goes = thing || film.thing || film.back && act !== 'walk' && act !== 'run' ? 0 : SPEED[act] || 0; const does = !film.back && !film.thing && !thing && (goes || Object.hasOwn(DOINGS, act)); const lies = does && !plan.star && ['sleep', 'fall'].includes(act);
  hero.rotation.y = film.back ? PI : film.thing ? 0.1 : 0; const clear = Boolean(thing) && thing !== inHand && !hero.userData.paper && beside?.userData.real !== '🪞'; hero.visible = !clear; hero.position.set(film.arrive ? -1.55 : film.thing ? side * -1.5 : 0, 0, film.arrive ? 0.9 : film.thing ? -0.6 : 0); if (film.arrive) hero.rotation.y = 0.95;
  // Who does something is turned a little aside, so that it can be seen; who goes somewhere crosses the picture, and the camera goes along.
  const yaw = does ? lies ? 0 : { walk: 0.75, run: 0.9, carry: 0.7, sneak: 0.8, bow: 0.55, hug: 0.95, punch: 0.8, push: 0.95, pull: -0.9, open: 0.5, shout: 0.35, bike: 1.12, motor: 1.05, drive: 0.95, ride: 1, boat: 0.95, swim: 0.95, ball: 0.55, propose: 0.95, joy: 0.12, climb: 1.5, sing: 0.18, sell: 0.38, grill: 0.38, wake: 0.2, pack: 0.38, lift: 0.22, guitar: 0.3, game: 0.45, sprinkle: 0.55, paint: 0.8, sew: 0.5, brush: 0.2, comb: 0.25, count: 0.28, fix: 0.6, toss: 0.85, speech: 0.2, selfie: 0.15, give: 0.6, scold: plan.pair ? 0.75 : 0.25, sweep: 0.35, dig: 0.95, knock: 0.9, pray: 0.7, sit: 0.42, sit_down: 0.6, stand_up: 0.6, read: 0.35, eat: 0.3, write: 0.35, type: 0.75, cook: 0.35, wash: 0.5, hide: 0.3, phone: 0.2, drink: 0.25, call: -0.25 }[act] || 0 : 0; if (yaw) hero.rotation.y = (act === 'hug' || ['scold', 'punch', 'push', 'propose'].includes(act) && world.pair ? 1 : side) * yaw * (shot.kind === 'face' ? 0.45 : 1);
  wind.value = t; if ((pace.slow || pace.lite) && !world.thin) { world.thin = true; lighten(world.scene); for (const it of [beside, ...world.around]) it?.traverse((o) => { if (o.isLight) o.visible = false; }); }
  for (const go of world.life) go(t); const them = shot.view === 'them' && other; const speech = (plan.speech ??= speechOf({ say: plan.say, levels: plan.levels || null, long: plan.spoken || 0, seconds, both: act === 'together' }))(t); const theirs = world.pair && secondSpeaks(plan.say); hero.userData.near = shot.kind === 'face' && !them; // a door would hide the face from close by
  if (!plan.host) hero.userData.mouth = speech.on && !theirs ? speech.open : 0;
  hero.userData.move(t, film.thing ? (Object.hasOwn(DOINGS, act) ? ALIKE[act] : act) : film.back ? (['cheer', 'point', 'walk', 'run'].includes(act) ? act : '') : act === 'ride' && plan.naps ? 'naps' : act, !film.back && (plan.host ? !does || Math.floor(t / 1.6) % 2 === 0 : speech.on && !theirs && !(act === 'together' && Math.floor(t / 1.7) % 2)), 0);
  const far = goes ? (film.card ? 0.22 : 1) * min(goes * hero.scale.x, 6.4 / max(0.5, shot.to - shot.from)) * (t - (shot.from + shot.to) / 2) : 0; if (goes) { const way = film.back ? PI : hero.rotation.y; hero.position.x = sin(way) * far + (film.card && h > w ? 0.8 : 0); hero.position.z = cos(way) * far; if (inside_(world) || plan.spot === 'obby') { hero.position.x = max(-3, min(3, hero.position.x)); hero.position.z = max(-2.6, min(2.6, hero.position.z)); } }
  const riding = Boolean(world.ride) && isCarried(act); if (world.ride) { world.answers = theirs && speech.on; if (riding && other) other.userData.mouth = theirs && speech.on ? speech.open : 0; } if (world.ride) carriedBy(world, act, t, film, far);
  if (inHand) { intoHand(hero, inHand, t, act, thing === inHand, gone); inHand.visible = !(film.back && hero.userData.paper); }
  if (other && riding) hero.visible = !them && !clear; else if (other && world.pair) { // the second one does something too: behind the first when both go somewhere, otherwise beside, turned to them
    const chases = goes && SPEED[plan.mate]; other.userData.near = Boolean(them); other.userData.mouth = 0; if (chases) { const way = hero.rotation.y; other.position.set(hero.position.x - sin(way) * 2, 0, hero.position.z - cos(way) * 2 - 0.25); other.rotation.y = way; if (other.userData.paper) other.userData.flip = hero.userData.flip; } else { const near = act === 'hug'; const x = near ? (hero.userData.paper ? 1.2 : 1.12) : plan.meet || ['scold', 'punch', 'push', 'shout', 'propose'].includes(act) ? 1.95 : beside && beside.position.x > 0 ? -1.75 : 1.85; if (near) hero.position.x -= 0.5; else if ((meets(act) || plan.meet) && h > w && ['full', 'wide', 'high', 'two'].includes(shot.view)) hero.position.x -= 0.92; /* both of them in the middle of a narrow picture */ other.position.set(x + (goes ? 0 : hero.position.x), 0, near ? 0.12 : -0.3); other.rotation.y = near ? -1.1 : x > 0 ? -0.7 : 0.7; if (other.userData.paper) other.userData.flip = x > 0; } other.visible = !(shot.kind === 'face' && !them) && !film.thing; other.userData.mouth = theirs && speech.on ? speech.open : 0; other.userData.move(t + 0.23, plan.mate || 'think', theirs && speech.on); hero.visible = !them && !clear;
  } else if (other) { other.userData.mouth = speech.on ? speech.open : 0; other.userData.move(world.held?.userData.move?.kind === 'give' ? t - max(0, (gone ? t - gone.since : 1) - 0.6) : t + 1.3, world.held?.userData.move?.kind === 'give' ? 'take' : 'talk', speech.on && Math.floor(t / 1.7) % 2 === 1); hero.visible = !them && !clear; }
  if (world.paper) { const turn = Math.floor(t * 30 + 1e-4); crowd.forEach((p, i) => { p.visible = !thing && !(shot.kind === 'face') && Math.abs(p.position.x) > 0.7; if (p.userData.drawn === undefined || !pace.live && p.userData.drawn !== turn || (turn + i * 2) % (crowd.length * 3) === 0) { p.userData.drawn = turn; p.userData.move(t + i * 0.7, feel === 'happy' ? (i % 4 === 1 ? 'point' : 'talk') : feel === 'shock' ? 'surprised' : feel === 'sad' ? 'sad' : i % 3 === 1 ? 'phone' : i % 3 === 2 ? 'think' : 'talk', i % 2 === 0); } }); } else crowd.forEach((p, i) => { p.visible = !(shot.kind === 'insert' && Math.abs(p.position.x) < 1); if (p.userData.does) { p.userData.move(t + i * 1.3, p.userData.does, p.userData.does === 'talk' && Math.floor(t / 2.3 + i * 0.5) % 2 === (p.userData.says || 0)); return; } p.userData.move(t + i * 0.7, feel === 'happy' ? (i % 4 === 1 ? 'point' : 'talk') : feel === 'shock' ? (i % 2 ? 'surprised' : plan.event ? 'point' : 'point') : feel === 'sad' ? 'sad' : i % 4 === 1 ? 'point' : 'talk', i % 2 === 0); });
  herd.forEach((b, i) => {
    const [x, z, turn] = b.userData.home;
    const pace2 = runs ? 1 : i % 3 === 0 ? 0.35 : 0;
    const far = t * (runs ? 4.2 : 0.7) * (pace2 ? 1 : 0); const wrap = (v, m) => ((v + m / 2) % m + m) % m - m / 2;
    b.position.x = wrap(x + Math.cos(turn) * far, 19); b.position.z = -9 + wrap(z + 9 - sin(turn) * far, 13.6);
    b.userData.move(t, pace2);
  });
  if (plan.chased && beside?.userData.beast) { const way = hero.rotation.y; beside.visible = !film.back && !film.thing; beside.position.set(hero.position.x - sin(way) * 1.95, 0, hero.position.z - cos(way) * 1.95 + 0.35); if (beside.visible) world.lift = [-sin(way) * 0.75, 0, 0]; beside.rotation.y = way - PI / 2; }
  if (clouds) clouds.position.x = t * 0.5;
  for (const p of [beside, close]) { const b = p?.userData.beast; if (!b) continue; if (plan.dozes) b.userData.sleep?.(t); else b.userData.move(t, plan.chased ? 1 : runs && p === beside ? 0.4 : 0); }
  if (giant) giant.userData.move(t * 0.5, '', !giant.userData.asleep);
  if (beside?.userData.real) { const glass = beside.userData.glass; if (glass && hero.userData.paper) { const { twin } = hero.userData; if (twin.parent !== beside) beside.add(twin); } } else if (beside) { beside.visible = !film.thing && !(film.back && !world.big); if (beside.userData.crate) beside.userData.crate.visible = beside.visible; if (animal && plan.chased) { /* it runs behind */ } else if (animal && plan.lifts) { beside.position.set(hero.position.x + sin(hero.rotation.y) * 0.72 - 0.05, 1.12, hero.position.z + cos(hero.rotation.y) * 0.72); beside.scale.setScalar(Math.min(0.8, 1.3 / beside.userData.size)); beside.rotation.set(0, hero.rotation.y, 0); } else if (animal) beside.rotation.y = -0.9 + sin(t * 0.9) * 0.15; else if (!world.big) {
    beside.rotation.y = sin(t * 1.4) * 0.25;
    if (act === 'hold') { beside.position.set(0, 1.42 - world.tall * 0.8, 1.05); beside.scale.setScalar(0.42); if (beside.userData.crate) beside.userData.crate.visible = false; }
  } else beside.rotation.y = -0.35; }
  // An upright picture is narrow: there the things stand before the person, low enough to leave the face free.
  const slim = h > w; const place3 = (it, i) => { if (it.userData.size > 3) return; const [x, y, z] = slim ? [[-1.12, 0.42, 1.1], [-0.2, 0.2, 2.05], [-2.1, 0.82, -1.4]][i] : [[-2, 0.82, -0.5], [3.1, 0.82, -1.3], [-3.4, 0.82, -1.7]][i]; it.position.set(x, y, z); it.scale.setScalar(slim ? [0.42, 0.33, 0.6][i] : 0.66); const c = it.userData.crate; if (c) { const k = slim ? [0.68, 0.56, 1][i] : 1; c.scale.setScalar(k); c.position.set(x, y - 0.82 * k, z); } };
  for (const [i, it] of world.around.entries()) { if (it.userData.real) continue; place3(it, i); it.visible = !film.thing && !film.back; if (it.userData.crate) it.userData.crate.visible = it.visible; if (it.userData.size <= 3) it.rotation.y = (it.position.x < 0 ? 0.3 : -0.3) + sin(t * 1.2 + i) * 0.16; }
  if (beside && !beside.userData.real && !world.big && !animal && act !== 'hold') { const c = beside.userData.crate; beside.position.set(slim ? 1.22 : 1.75, 0.9, slim ? 0.55 : -0.2); c?.position.set(slim ? -0.53 : 0, 0, slim ? 0.75 : 0); }
  if (close && !beside.userData.real) { close.visible = Boolean(film.thing); const land = 1 + 0.22 * (1 - ease(run / 0.16)); close.scale.setScalar((2.15 / close.userData.size) * land); close.position.set(0, animal && animal.kind !== 'fish' ? 0 : 0.62 + sin(t * 2.2) * 0.04, film.pack ? 1.2 : 2.3); close.rotation.set(0, animal ? -PI / 2 + side * (animal.kind === 'fish' ? 0.9 : -0.32 + 0.3 * run) : side * (0.42 - 0.3 * run), animal ? 0 : side * -0.04); if (animal && animal.kind !== 'fish') close.position.z -= 0.9; }
  for (const [m, i, move] of bits) move(m, i, t);

  // The camera: camera-path.js says how it goes through the shot.
  const wide = w > h;
  const p = ease(run * 0.86 + 0.07);
  const view_ = shot.view; const path = view_ && !shot.still && !lies && (thing || view_ !== 'insert') ? (shot.path ??= pathFor({ view: view_, n: plan.n + at + (plan.seed || 0) % 5, feel: view_ === 'them' ? 'plain' : feel, goes: Boolean(goes), last: at === shots.length - 1 && at > 0 })) : ''; const moved = path ? along(film.card ? ['arc', 'rise', 'push', 'slide'][shot.n % 4] : path, { eye: film.to, see: film.see }, { view: film.card ? 'low' : view_, run, since: t - shot.from, side, fov: wide ? 36 : 46 }) : null; if (moved) film.see = moved.see;
  if (goes && moved && !film.card && ['wide', 'full', 'side', 'low'].includes(view_) && !film.back) { const ahead = 0.55 * sin(hero.rotation.y); film.see = [film.see[0] + ahead, film.see[1], film.see[2]]; } // room in the picture for where somebody goes
  const eye = moved ? moved.eye : mix(film.from, film.to, p);
  // The camera does not nod with a head that goes up and down.
  if (inHand && h > w && !goes && !thing && !film.back && !lies && shot.kind !== 'face' && !film.card && !inHand.userData.how.both) hero.position.x -= (hero.userData.paper && hero.userData.flip ? -1 : 1) * ({ wide: 0.1, high: 0.15 }[shot.view] ?? 0.34) * hero.scale.x;
  const e = goes || ['jump', 'dance', 'laugh', 'sweep', 'dig'].includes(act) ? [0, goes ? -0.06 : 0, 0] : hero.userData.eye || [0, 0, 0]; const size = hero.scale.x; const near = { face: 1, mid: 0.72, wide: 0.3 }[shot.kind] ?? 0; const lead = does ? [(sin(hero.rotation.y) * e[2] + cos(hero.rotation.y) * e[0]) * size, 0, cos(hero.rotation.y) * e[2] * size] : [0, 0, 0]; const to = other && act !== 'hug' && !((meets(act) || plan.meet) && world.pair && !them && h > w) && (them || shot.view === 'two') ? (them ? 1 : 0.5) : 0; const small_ = them && plan.star ? 2.35 - other.userData.faceAt : them ? ({ boy: 0.66, girl: 0.66, student: 0.36 }[plan.other.who] || 0) : 0; const with_ = goes ? { wide: 0.62, full: 0.9, high: 0.95 }[shot.view] ?? { face: 1, mid: 0.93, wide: 0.55 }[shot.kind] ?? 0.9 : 0;
  const down = thing ? 0 : them ? small_ - (other.userData.eye?.[1] || 0) * other.scale.x : (placed && plan.angle !== 'drone' || ['mid', 'face'].includes(shot.kind) ? world.tall : 0) - (does ? e[1] * size * (lies ? 0 : near) : 0); // to the height of a child, and of who sits
  const film_ = lies ? { face: [[side * 0.3 - 0.9, 1.9, 4.2], [-0.95, 1.7, 3.5], [-0.95, act === 'sleep' ? 0.95 : 0.42, 0]], mid: [[1.4 * side, 2.7, 7], [0.5 * side, 2.3, 5.9], [-0.35, 0.75, 0]] }[shot.kind] || [[2 * side, 4, 9.4], [1 * side, 3.1, 7.8], [0, 0.9, 0]] : null; if (film_) [film.from, film.to, film.see] = film_;
  const cam = (world.cam ??= new T.PerspectiveCamera(40, 1, 0.1, 200));
  cam.fov = moved ? moved.fov : wide ? 36 : 46; cam.aspect = w / h; cam.updateProjectionMatrix();
  const low = thing ? 0.12 : film.card ? 0 : shot.still && !world.paper ? 0 : shot.view ? { face: 0.3, wide: 0.55, full: 0.35, high: 0.3 }[shot.view] ?? 0.28 : wide || placed && plan.angle !== 'mukha' ? 0 : shot.kind === 'face' ? 0.24 : shot.kind === 'wide' ? 0.3 : 0.32; // room for the words below the middle
  const eye_ = film_ ? mix(film_[0], film_[1], p) : eye; const [ax, az] = [lead[0] * near * (lies ? 0 : 1) + hero.position.x * with_ + (other ? other.position.x - hero.position.x : 0) * to, lead[2] * near * (lies ? 0 : 1) + hero.position.z * with_ + (other ? other.position.z - hero.position.z : 0) * to];
  if (world.lift && !film.back && !thing) { const [x, y, z] = world.lift; eye_[0] += x; eye_[1] += y * 0.85; eye_[2] += z; film.see = [film.see[0] + x, film.see[1] + y, film.see[2] + z]; }
  const dip = world.ride && !film.back && !thing ? DIP[act] || 0 : 0; if (dip) { eye_[1] -= dip * 0.6; film.see = [film.see[0], film.see[1] - dip, film.see[2]]; }
  const wall = { hallway: 2.75, train: 2.9, plane: 2.6, jail: 4 }[plan.spot || plan.at] || (world.inside ? 5.7 : 0); // the camera stays between the walls
  if (film.arrive) { eye_[0] -= ax; eye_[2] -= az; film.see = [film.see[0] - ax, film.see[1], film.see[2] - az]; } // the camera waits for what comes
  const across = eye_[0] + ax; cam.position.set((wall ? max(-wall, min(wall, across)) : across), min(world.inside ? 5.15 : 99, max(0.4, eye_[1] - (lies ? 0 : down))), eye_[2] + az);
  cam.lookAt(film.see[0] + ax, film.see[1] - (lies ? 0 : down) - low, film.see[2] + az);
  cam.rotateZ(placed ? placed.roll || 0 : shot.view ? 0 : side * 0.02 * (1 - run));
  if (hero.userData.paper) { hero.userData.face(cam); other?.userData.face?.(cam); world.ride?.driver?.userData.face?.(cam); for (const p of crowd) p.userData.face?.(cam); for (const p of world.life.passers || []) p.userData.face?.(cam); mirrored(world, beside, cam); }
  if (world.real && !world.paper && beside?.userData.glass) reflect(world, beside);
  const fine = pace.slow ? 0.7 : 1;
  const gl = renderer(Math.round(w * fine), Math.round(h * fine));
  inkMat().uniforms.wide.value = (wide ? 0.8 : 1.15) * (pixel ? 0.6 : plan.style === 'craft' ? 1.25 : 1); inkMat().uniforms.color.value.set(world.line);
  const cut = world.last !== shot; world.last = shot; if (cut && pace.slow) world.lens = false;
  gl.shadowMap.needsUpdate = !pace.slow || !pace.live || cut || pace.turn++ % 4 === 0;
  if (world.lens) through(gl, scene, cam, { focus: Math.max(1.6, cam.position.distanceTo(new T.Vector3(film.thing ? 0 : hero.position.x, 1.8, film.thing ? 2.3 : hero.position.z))), soft: { face: 1, insert: 1, mid: 0.75, wide: 0.35 }[shot.kind] ?? 0.5, glow: world.eng.glow }); else gl.render(scene, cam);
  return { cut, side };
}

// Only the place, for the ink cartoon and for thumbnails; null without 3D. Kept for a while, because every scene there asks again.
const spots = new Map();
export async function spotPicture(plan, w, h) {
  const key = [plan.spot, plan.time, plan.weather, plan.view || 0, plan.engine?.key, w, h].join('|'); if (spots.has(key)) return spots.get(key);
  await readyBloke(plan); if (!T || broken) return null;
  const bare = { ...plan, style: 'bloke', say: '', items: [], show: [], act: 'talk', shots: undefined, host: null }; const world = build(bare);
  world.hero.visible = false; for (const p of world.crowd) p.visible = false; for (const one of [world.beside, world.close]) if (one) { one.visible = false; if (one.userData.crate) one.userData.crate.visible = false; }
  if (world.inside) world.scene.traverse((o) => { if (o.geometry?.parameters?.radius === 80) o.visible = false; });
  if (world.inside) world.scene.background = new T.Color('#6d6690'); // above the wall is the ceiling, not the sky
  const cam = new T.PerspectiveCamera(w > h ? 40 : 58, w / h, 0.1, 200); const v = plan.view || 0; const [vx, vy, vz, lx] = [[0.6, 2.7, 0, 0], [-1.1, 2.5, 0.2, 0.5], [1.7, 2.9, -0.4, -0.7], [-0.3, 3.3, 0.5, 0.2], [1.1, 2.2, -0.9, -0.2], [-1.8, 2.8, -0.3, 0.9], [0.2, 2.4, -1.3, 0.1]][v % 7]; cam.position.set(vx * (world.inside ? 0.8 : 1), vy, (world.inside ? 6.4 : 8.4) + vz); cam.lookAt(lx, 2.5, -4); // another side of the place in every video and every scene
  const gl = renderer(Math.round(w), Math.round(h)); inkMat().uniforms.wide.value = 0.9; inkMat().uniforms.color.value.set(world.line); gl.shadowMap.needsUpdate = true; if (world.lens) through(gl, world.scene, cam, { focus: 8, soft: 0.15, glow: world.eng.glow }); else gl.render(world.scene, cam);
  const c = Object.assign(document.createElement('canvas'), { width: Math.round(w), height: Math.round(h) }); c.getContext('2d').drawImage(gl.domElement, 0, 0, c.width, c.height); throwAway(world.scene);
  if (spots.size > 6) spots.delete(spots.keys().next().value); spots.set(key, c); return c;
}

// Somebody who tells the whole video from a corner. plan.host.talks(t): whether there is speech at that moment.
export function drawHost(ctx, w, h, t, plan) {
  if (!T || broken) { ctx.fillStyle = '#6f86d6'; ctx.fillRect(0, 0, w, h); return; }
  const world = worldOf(plan);
  const { scene, hero, clouds } = world;
  const talks = plan.host.talks(t);
  // While they speak the hands join in now and then; in a pause they listen.
  const turn = Math.floor(t / 2.6) % 5;
  hero.userData.move(t, talks ? ['talk', 'point', 'talk', 'think', 'talk'][turn] : '', talks);
  if (clouds) clouds.position.x = t * 0.5;
  const cam = (world.cam ??= new T.PerspectiveCamera(34, 1, 0.1, 200));
  cam.aspect = w / h; cam.updateProjectionMatrix();
  const drop = world.tall;
  cam.position.set(sin(t * 0.35) * 0.45, 2.62 - drop, 4.7 + sin(t * 0.5) * 0.12);
  cam.lookAt(0, 2.42 - drop, 0);
  const gl = renderer(w, h);
  inkMat().uniforms.wide.value = world.pixel ? 0.7 : 1.1; inkMat().uniforms.color.value.set(world.line);
  gl.shadowMap.needsUpdate = true;
  gl.render(scene, cam);
  ctx.drawImage(gl.domElement, 0, 0, w, h);
}

// The person of this world from close by on an empty sheet, for a thumbnail: filmed once before black and once before white, which gives clean edges. Null without 3D.
export async function blokeFace(plan, size = 1100) {
  await readyBloke(plan); if (!T || broken) return null;
  const world = build({ ...plan, items: [], show: [], say: '', shots: undefined, host: null }); const { scene, hero } = world; const h = Math.round(size * 1.25);
  for (const o of scene.children) if (o !== hero && !o.isLight && !o.target && o.type !== 'Object3D') o.visible = false;
  hero.visible = true; hero.position.set(0, 0, 0); hero.rotation.set(0, 0.22, 0); hero.userData.move(0.55, ['surprised', 'sad', 'cheer', 'think'].includes(plan.act) ? plan.act : 'surprised', true);
  scene.fog = null; const lamp = new T.PointLight('#ffffff', 26, 0, 1.6); lamp.position.set(1.6, 3.3 - world.tall, 3); scene.add(lamp);
  const cam = new T.PerspectiveCamera(30, size / h, 0.1, 60); const up = 2.3 - world.tall; cam.position.set(0.15, up + 0.05, 5.6); cam.lookAt(0, up, 0);
  const gl = renderer(size, h); inkMat().uniforms.wide.value = world.pixel ? 0.7 : 1.2; inkMat().uniforms.color.value.set(world.line); const film = (colour) => { scene.background = new T.Color(colour); gl.shadowMap.needsUpdate = true; gl.render(scene, cam); const c = Object.assign(document.createElement('canvas'), { width: size, height: h }).getContext('2d', { willReadFrequently: true }); c.drawImage(gl.domElement, 0, 0); return c; };
  const [black, white] = [film('#000000'), film('#ffffff')]; const a = black.getImageData(0, 0, size, h); const b = white.getImageData(0, 0, size, h).data; const d = a.data;
  for (let i = 0; i < d.length; i += 4) { const see = max(0, 255 - max(b[i] - d[i], b[i + 1] - d[i + 1], b[i + 2] - d[i + 2])); d[i + 3] = see; if (see > 0 && see < 255) for (let j = 0; j < 3; j++) d[i + j] = Math.min(255, (d[i + j] * 255) / see); }
  black.putImageData(a, 0, 0); scene.background = null; throwAway(scene);
  const v = new T.Vector3(0.03, 2.42 - world.tall, 0.3).project(cam); return { canvas: black.canvas, head: [((v.x + 1) / 2) * size, ((1 - v.y) / 2) * h], wide: size * 0.4 };
}
