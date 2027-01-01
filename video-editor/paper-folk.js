// The people of the ink cartoon inside a real 3D place: each is a drawing that turns to the camera, casts a shadow, and stands behind and before the things of the place. Drawn anew for every picture.
import { T } from './bloke-kit.js';
import { flat } from './doings.js';
import { actAt, feelAt, springAt } from './acting.js';
import { flowing } from './gestures.js';
import { drawPerson } from './komiks.js';
import { wear } from './paper-looks.js';
import { drawStickman } from './stick-folk.js';

const { atan2 } = Math; const UNIT = 0.0073; // one step of the drawing in the 3D world
// Which part of a person is drawn for a view: [left, top, right, bottom], and how many dots.
const PARTS = { all: [-330, -590, 330, 24, 900], air: [-330, -760, 330, 24, 900], face: [-270, -530, 270, 10, 1150], lie: [-480, -460, 480, 40, 1100], far: [-230, -560, 230, 24, 300] };
export function paperFolk(p, { feel = 'plain', seed = 0, engine = null, small = false, night = false, style = 'komiks', side = 1 } = {}) {
  const canvas = document.createElement('canvas'); const c = canvas.getContext('2d'); const map = new T.CanvasTexture(canvas); map.colorSpace = T.SRGBColorSpace; map.generateMipmaps = false; map.minFilter = T.LinearFilter;
  const mesh = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map, transparent: true, alphaTest: 0.35, side: T.DoubleSide, fog: true, toneMapped: false })); mesh.castShadow = !small; const root = new T.Group(); const base = new T.Group(); base.add(mesh); root.add(base); const twin = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map, transparent: true, alphaTest: 0.35, side: T.DoubleSide, color: '#d6e6ee' })); twin.visible = false;
  const worn = [wear(T, mesh.material, style, side), wear(T, twin.material, style, side)].filter(Boolean);
  const child = ['boy', 'girl', 'student'].includes(p.who); let part = ''; let last = ''; const flow = flowing();
  if (engine) mesh.material.color.lerpColors(new T.Color('#ffffff'), new T.Color(engine.body[0]).lerp(new T.Color(engine.body[1]), 0.6), Math.min(1, engine.body[2] * (night ? 2.6 : 1.6) * (style === 'craft' ? 0.55 : 1))); // the light of the place on the whole drawing: it costs nothing; the mirror shows the same
  twin.material.color.copy(mesh.material.color).multiplyScalar(0.9);
  Object.assign(root.userData, { paper: true, sheet: mesh, eye: [0, 0, 0], away: false, flip: false, near: false, twin,
    move(time, deed, talks) {
      const mood = small ? feel : feelAt(feel, time); const act = small ? deed : actAt(deed, time); const open = root.userData.mouth === undefined ? undefined : Math.round(root.userData.mouth * 5) / 5; const spring = small ? null : springAt(feel, time);
      const often = root.userData.live && (small || root.userData.slow) ? 15 : 30; const t = Math.floor(time * often + 1e-4) / often; const { near, away, flip, size = 1 } = root.userData; if (spring) { base.scale.set(spring.wide, spring.tall, 1); base.position.y = spring.up; } const sign = `${t} ${act} ${mood} ${open} ${near} ${away} ${flip} ${size}`; if (sign === last) return; last = sign; // drawn anew for every picture; only while it is shown live on a slow device fifteen times a second
      const holds = root.userData.holds && act !== 'sing' && (root.userData.holds.both || !['cheer', 'surprised', 'wave', 'jump', 'dance', 'point'].includes(act)); let does = flow(flat(act, t, seed, talks), `${act}${talks}`, t); if (holds && does && !does.lie) does = { ...does, arms: [...(root.userData.holds.both ? [[-78, -150], [-40, -132]] : does.arms.slice(0, 2)), ...(root.userData.holds.both ? [[78, -150], [44, -132 + Math.sin(t * 2) * 3]] : root.userData.holds.hang ? [[72, -176], [76, -116]] : [[84, -180], [100, -206 + Math.sin(t * 2) * 3]])] }; const want = small ? 'far' : does?.lie || ['sleep', 'fall'].includes(act) ? 'lie' : ['jump', 'cheer', 'wave', 'dig', 'knock'].includes(act) ? 'air' : root.userData.near && !(does?.low > 30) ? 'face' : 'all';
      const [x0, y0, x1, y1, full] = PARTS[want]; const dots = small ? full : Math.round(full * size); const [w, h] = [x1 - x0, y1 - y0]; if (part !== `${want}${dots}`) { part = `${want}${dots}`; canvas.width = dots; canvas.height = Math.round((dots * h) / w); map.dispose(); mesh.scale.set(w * UNIT, h * UNIT, 1); mesh.position.set(((x0 + x1) / 2) * UNIT, (-(y0 + y1) / 2) * UNIT, 0); twin.scale.copy(mesh.scale); for (const one of worn) one.dot_.value.set(1 / w, 1 / h); }
      const k = canvas.width / w; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, canvas.width, canvas.height); c.setTransform(k, 0, 0, k, -x0 * k, -y0 * k);
      const pose = holds && !does ? (root.userData.holds.hang ? 'sad' : 'hold') : act; const who = { ...p, does, palm: (at) => { root.userData.grip = [mesh.position.x + (at.x / canvas.width - 0.5) * w * UNIT, mesh.position.y - (at.y / canvas.height - 0.5) * h * UNIT]; }, ...(root.userData.away && { away: true }), ...(open !== undefined && { mouth: open }) }; const draw = (to) => (style === 'stick' ? drawStickman : drawPerson)(to, who, { x: 0, y: 0, s: 1, flip: root.userData.flip, act: pose, feel: mood, talks, seed }, t); draw(c); map.needsUpdate = true;
      const high = (child ? 0.77 : 1) * 334 * UNIT; const low = does ? (does.low * (child ? 0.77 : 1) - does.hop * 0.5) * UNIT : 0; const ahead = does && !does.lie ? Math.sin(does.lean) * 216 * UNIT * (child ? 0.77 : 1) * (flip ? -1.5 : 1.5) : 0; root.userData.eye = [ahead, does?.lie ? 0 : high - low - 2.45, 0]; // where the face is on somebody who leans: the camera keeps it in the picture
    },
    // Turns to the camera, but stays upright.
    face(cam) { const v = root.getWorldPosition(new T.Vector3()); root.rotation.y = atan2(cam.position.x - v.x, cam.position.z - v.z); },
  });
  return root;
}
