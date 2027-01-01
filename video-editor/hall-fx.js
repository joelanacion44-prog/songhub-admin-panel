// The light of the 3D office: lines in the floor, a net of all bots, windows that float, a scan, a shield, portals, a robot made of light, thoughts and dust.
import { createBody } from './jarvis-body.js';
import { tint as themed } from './jarvis-themes.js';
import { CORE, GROUPS, PORTALS, ROOM, TABLES } from './hall-plan.js';

const { cos, max, min, PI, random, sin, sqrt } = Math;
// bots: as the mind has them; parts: the meshes of hall-bots.js, whose shapes the robot of light borrows.
export function createFx(T, scene, bots, colours, parts, time, look) {
  const lc = { value: new T.Color(look.light) }; const l2 = { value: new T.Color(look.second) };
  const see = { transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending }; const VERTEX = 'varying vec2 v;varying vec3 w;void main(){v=uv;vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}';
  const light = (shape, body, uniforms = {}, order = 4) => { const m = new T.Mesh(shape, new T.ShaderMaterial({ ...see, uniforms: { t: time, lc, l2, ...uniforms }, vertexShader: VERTEX, fragmentShader: `varying vec2 v;varying vec3 w;uniform float t;uniform vec3 lc,l2;float r(float n){return fract(sin(n*91.7)*4375.5);}${body}` })); m.renderOrder = order; m.frustumCulled = false; scene.add(m); return m; };
  const wide = ROOM.r - ROOM.l; const deep = ROOM.f - ROOM.b; const midZ = (ROOM.f + ROOM.b) / 2;

  /* ---------- the ground: a net that goes on outside the room, and the lines from every table to the machine ---------- */

  light(new T.PlaneGeometry(110, 110).rotateX(-PI / 2).translate(0, -0.12, midZ), 'void main(){vec2 g=abs(fract(w.xz/2.4)-.5);float l=smoothstep(.462,.5,max(g.x,g.y));float d=length(w.xz)/46.;float run=smoothstep(.985,1.,sin(d*16.-t*.7))*.5;float a=(l*(.75+run*1.6)+.05)*pow(max(0.,1.-d),1.3);gl_FragColor=vec4(lc*.75*a,a);}', {}, 0);
  const power = TABLES.map(() => 0); const flow = { at: { value: TABLES.map((x) => new T.Vector2(x.x, x.z)) }, tint: { value: TABLES.map((x) => new T.Color(GROUPS[x.group].color)) }, on: { value: power }, scan: { value: -99 }, pulse: { value: 0 } };
  light(new T.PlaneGeometry(wide, deep).rotateX(-PI / 2).translate(0, 0.01, midZ), `uniform vec2 at[6];uniform vec3 tint[6];uniform float on[6];uniform float scan,pulse;
float seg(vec2 p,vec2 a,vec2 b,out float k){vec2 d=b-a;k=clamp(dot(p-a,d)/dot(d,d),0.,1.);return length(p-a-d*k);}
void main(){vec3 c=vec3(0.);vec2 p=w.xz;vec2 core=vec2(${CORE.x.toFixed(1)},${CORE.z.toFixed(1)});for(int i=0;i<6;i++){vec2 a=at[i];vec2 b=vec2(sign(a.x)*3.05,a.y);vec2 e=core+normalize(b-core)*2.5;float k,q;float d1=seg(p,a,b,k);float d2=seg(p,b,e,q);float n1=length(b-a),n2=length(e-b);float way=d1<d2?k*n1:n1+q*n2;float d=min(d1,d2);float line=1.-smoothstep(.02,.045,d);float glow=exp(-d*7.);float drop=smoothstep(.88,1.,sin(way*1.5-t*(2.2+on[i]*3.)));c+=tint[i]*(line*(.28+.5*on[i])+line*drop*(.5+on[i])+glow*drop*.32*on[i]);}
float ring=length(p-core);float wave=fract(t*.16);c+=lc*exp(-abs(ring-2.5-wave*9.)*5.)*(1.-wave)*(.16+pulse*.6);
c+=mix(lc,vec3(1.),.35)*exp(-abs(w.z-scan)*4.)*.7;c+=lc*step(scan-2.6,w.z)*step(w.z,scan)*step(.93,max(fract(w.x*2.),fract(w.z*2.)))*(w.z-scan+2.6)*.26;gl_FragColor=vec4(c,max(c.r,max(c.g,c.b)));}`, flow, 1);

  /* ---------- the scan and the shield ---------- */

  const beam = light(new T.PlaneGeometry(wide, 3.2).translate(0, 1.6, 0), 'void main(){float a=.1+.5*pow(1.-v.y,3.);a+=step(.9,fract(v.y*24.-t))*.12;a+=smoothstep(.985,1.,v.y)*.5+smoothstep(.015,0.,v.y);a+=step(.965,max(fract(v.x*46.),fract(v.y*7.)))*.13;gl_FragColor=vec4(mix(lc,vec3(1.),.25)*a*.7,a);}'); beam.visible = false; let scanning = -1;
  const guard = { much: { value: 0 }, bad: { value: 0 } }; const dome = light(new T.SphereGeometry(15.2, 48, 20, 0, 2 * PI, 0, PI / 2).scale(1, 0.66, 0.95).translate(0, -0.1, midZ), 'uniform float much,bad;float hex(vec2 p){p.x*=1.1547;p.y+=mod(floor(p.x),2.)*.5;p=abs(fract(p)-.5);return abs(max(p.x*1.5+p.y,p.y*2.)-1.);}void main(){vec2 g=vec2(v.x*46.,(1.-v.y)*15.);float h=1.-smoothstep(.02,.1,hex(g));float cell=r(floor(g.x)+floor(g.y)*47.);float wave=smoothstep(.12,0.,abs(v.y-fract(t*.35)));float a=(h*(.2+wave*.8)+step(.86,fract(cell+t*.17))*.11+wave*.12)*much;vec3 c=mix(lc,vec3(1.,.25,.32),bad);gl_FragColor=vec4(c*a,a);}', guard, 7); dome.visible = false; let shielded = 0;

  /* ---------- the net of all bots, over the machine ---------- */

  const N = bots.length; const net = new T.Group(); net.position.set(CORE.x, 6.1, CORE.z); scene.add(net); const nodes = bots.map((_, i) => { const y = 1 - ((i + 0.5) / N) * 2; const ring = sqrt(1 - y * y); const a = i * 2.39996; return new T.Vector3(cos(a) * ring, y, sin(a) * ring).multiplyScalar(1.45); });
  const pairs = []; nodes.forEach((p, i) => nodes.map((q, k) => [p.distanceTo(q), k]).sort((a, b) => a[0] - b[0]).slice(1, 4).forEach(([, k]) => { if (!pairs.some(([a, b]) => a === k && b === i)) pairs.push([i, k]); })); const lines = new T.BufferGeometry(); lines.setAttribute('position', new T.BufferAttribute(Float32Array.from(pairs.flatMap(([a, b]) => [...nodes[a], ...nodes[b]])), 3)); const tint = new T.BufferAttribute(new Float32Array(pairs.length * 6), 3); lines.setAttribute('color', tint); const wires = new T.LineSegments(lines, new T.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.85, blending: T.AdditiveBlending, depthWrite: false })); net.add(wires);
  const beads = new T.InstancedMesh(new T.SphereGeometry(0.075, 10, 8), new T.MeshBasicMaterial({ toneMapped: false }), N); const sparks = new T.InstancedMesh(new T.SphereGeometry(0.045, 8, 6), new T.MeshBasicMaterial({ toneMapped: false, color: '#d8fbff' }), pairs.length); net.add(beads, sparks); const own = colours.map((c) => new T.Color(c)); own.forEach((c, i) => beads.setColorAt(i, c)); beads.frustumCulled = sparks.frustumCulled = false; const one = new T.Object3D(); const mixed = new T.Color(); const live = bots.map(() => 0);

  /* ---------- portals ---------- */

  const gates = PORTALS.map((p, i) => { const open = { much: { value: 0.35 } }; const m = light(new T.CircleGeometry(1.02, 48).scale(0.82, 1.18, 1).translate(p.x, 1.3, ROOM.b - 0.08), `uniform float much;void main(){vec2 q=(v-.5)*2.;float d=length(q);float a=atan(q.y,q.x);float s=sin(a*3.+d*9.-t*${i ? '-' : ''}2.6)*.5+.5;float s2=sin(a*5.-d*14.+t*1.9)*.5+.5;float rim=smoothstep(.13,0.,abs(d-.9));float e=(s*.5+s2*.35)*smoothstep(.95,.1,d)*(.3+much);e+=rim*(.7+much)+exp(-d*5.)*much*1.5;e*=step(d,1.);gl_FragColor=vec4(mix(l2,lc,s*.6+rim*.4)*e,e);}`, open); return { open, m, x: p.x }; });

  /* ---------- a robot of light over the machine ---------- */

  const ghost = new T.Group(); ghost.position.set(CORE.x, 0.42, CORE.z); ghost.scale.setScalar(1.55); scene.add(ghost); const ghostly = { tone: { value: new T.Color('#38d2ff') }, much: { value: 0 } }; const holo = new T.ShaderMaterial({ ...see, side: T.FrontSide, uniforms: { t: time, ...ghostly }, vertexShader: 'varying vec3 n,e;varying float y;uniform float t,much;void main(){vec4 w=modelMatrix*vec4(position,1.);w.x+=step(.985,sin(w.y*31.+t*7.))*.07;y=w.y;vec4 p=viewMatrix*w;n=normalize(normalMatrix*normal);e=normalize(-p.xyz);gl_Position=projectionMatrix*p;}', fragmentShader: 'varying vec3 n,e;varying float y;uniform float t,much;uniform vec3 tone;void main(){float f=pow(1.-abs(dot(n,e)),1.6);float s=.72+.28*sin(y*95.-t*9.);float a=(.3+f*1.25)*s*much;a*=.92+.08*sin(t*37.);gl_FragColor=vec4(mix(tone,vec3(.85,1.,1.),f*.5)*a,a);}' });
  const limb = (name, at, turn = 0) => { const m = new T.Mesh(parts[name].geometry, holo); m.position.set(...at); m.rotation.z = turn; m.renderOrder = 6; m.frustumCulled = false; ghost.add(m); return m; }; const ghostHead = limb('head', [0, 1.125, 0]); limb('body', [0, 0.42, 0]); const arms = [limb('upper', [0.215, 0.755, 0], 0.25), limb('upper', [-0.215, 0.755, 0], -0.25), limb('fore', [0.262, 0.56, 0], 0.12), limb('fore', [-0.262, 0.56, 0], -0.12)]; for (const x of [0.095, -0.095]) { limb('thigh', [x, 0.44, 0]); limb('shin', [x, 0.24, 0]); } const eyes = new T.Mesh(parts.ears.geometry, holo); ghostHead.add(eyes); void arms; let shownAs = null;

  /* ---------- Jarvis, who leads them, in the look of that name ---------- */

  const leader = look.name === 'Jarvis' ? createBody(T, { clock: time, low: 3.05, size: 1.42, bright: 1.35 }) : null; const seenAt = { x: 0, y: 0 }; if (leader) { leader.paint(themed); leader.group.position.x = CORE.x; leader.group.position.z = CORE.z; leader.group.traverse((m) => { if (m.isMesh) m.renderOrder = 6; }); scene.add(leader.group); }

  /* ---------- the walls of a hacker: signs that fall ---------- */

  const falls = ['matrix', 'mist', 'static'].includes(look.air); if (falls) {
    const signs = Object.assign(document.createElement('canvas'), { width: 512, height: 512 }); const s = signs.getContext('2d'); s.fillStyle = '#fff'; s.font = '700 50px ui-monospace,monospace'; s.textAlign = 'center'; s.textBaseline = 'middle'; const all = '0123456789ABCDEF{}<>/$#*+=アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメ'; for (let i = 0; i < 64; i++) s.fillText(all[i % all.length], (i % 8) * 64 + 32, Math.floor(i / 8) * 64 + 34); const glyphs = { value: new T.CanvasTexture(signs) };
    const rain = 'uniform sampler2D g;uniform vec2 n;void main(){vec2 c=floor(v*n);float s=r(c.x*3.1);float y=1.-(c.y+.5)/n.y;float at=fract(t*(.05+s*.11)+s*7.);float d=at*1.5-y;float a=step(0.,d)*exp(-d*(4.+s*5.))*step(.16,r(c.x*1.7+2.));float k=floor(r(c.x*13.+c.y*7.3+floor(t*(1.5+s*3.)))*64.);vec2 u=(vec2(mod(k,8.),7.-floor(k/8.))+fract(v*n)*.86+.07)/8.;float q=texture2D(g,u).a*a;float head=step(0.,d)*step(d,1.2/n.y);gl_FragColor=vec4(mix(lc,vec3(1.),head*.8)*q*(.62+head),q);}';
    light(new T.PlaneGeometry(wide, 4.3).translate(0, 2.35, ROOM.b - 0.13), rain, { g: glyphs, n: { value: new T.Vector2(84, 17) } }, 1); light(new T.PlaneGeometry(deep, 4.3).rotateY(PI / 2).translate(ROOM.l - 0.13, 2.35, midZ), rain, { g: glyphs, n: { value: new T.Vector2(76, 17) } }, 1);
  }

  /* ---------- thoughts, and dust ---------- */

  const THOUGHTS = 60; const thoughts = new T.InstancedMesh(new T.SphereGeometry(0.035, 8, 6), new T.MeshBasicMaterial({ toneMapped: false, transparent: true, opacity: 0.95 }), THOUGHTS); thoughts.frustumCulled = false; for (let i = 0; i < THOUGHTS; i++) thoughts.setColorAt(i, own[0]); scene.add(thoughts);
  const DUST = 700; const place = new Float32Array(DUST * 3).fill(-50); const colour = new Float32Array(DUST * 3); const move = new Float32Array(DUST * 4); const dust = new T.BufferGeometry(); dust.setAttribute('position', new T.BufferAttribute(place, 3)); dust.setAttribute('color', new T.BufferAttribute(colour, 3)); const cloud = new T.Points(dust, new T.PointsMaterial({ size: 0.055, vertexColors: true, transparent: true, depthWrite: false, blending: T.AdditiveBlending })); cloud.frustumCulled = false; cloud.renderOrder = 5; scene.add(cloud); let next = 0; let alive = 0;
  // A body falls apart into dust, or comes together from it.
  function crumble(b, many = 130) { const c = own[b.i]; for (let n = 0; n < many; n++) { const i = next; next = (next + 1) % DUST; const y = random() * 1.45; const a = random() * 2 * PI; const r = (y > 0.85 ? 0.3 : 0.2) * sqrt(random()); place.set([b.x + cos(a) * r, y, b.z + sin(a) * r], i * 3); const white = random() < 0.45; colour.set(white ? [0.9, 1, 1] : [c.r, c.g, c.b], i * 3); move.set([cos(a) * (0.2 + random() * 0.9), 0.3 + random() * 1.5, sin(a) * (0.2 + random() * 0.9), 0.9 + random() * 0.9], i * 4); } alive = 2; }

  return {
    crumble, net, gates, get ghost() { return ghostly.much.value; },
    leader, scan() { scanning = 0; beam.visible = true; }, shield(seconds = 5, bad = false) { shielded = max(shielded, seconds); guard.bad.value = bad ? 1 : 0; }, project(b) { if (leader) b = null; shownAs = b; if (b) ghostly.tone.value.copy(own[b.i]); },
    // now: the clock of the mind; less: fewer lights on a slow device.
    step(t, dt, { now, pulse, less, still, eye = null, away = false }) {
      if (leader) { // he looks at who speaks, else at who looks at him
        leader.group.visible = !away; if (!away) { const talks = bots.find((b) => b.talk > now) || bots.find((b) => b.state === 'working' && (t * 0.2 + b.seed) % 1 < 0.3); const turn = eye ? Math.atan2(eye.x - CORE.x, eye.z - CORE.z) : 0; let side = 0; if (talks) { side = Math.atan2(talks.x - CORE.x, talks.z - CORE.z) - turn; side = Math.atan2(sin(side), cos(side)); } const goal = talks ? [max(-1, min(1, side / 1.1)), -0.55] : [sin(t * 0.43) * 0.35, sin(t * 0.31) * 0.15 - 0.1]; seenAt.x += (goal[0] - seenAt.x) * min(1, dt * 3.5); seenAt.y += (goal[1] - seenAt.y) * min(1, dt * 3.5); const work = bots.some((b) => b.state === 'working'); leader.step(t, dt, { mode: work ? 'work' : 'idle', eye: seenAt, busy: work ? 1 : 0, loud: 0 }); leader.group.rotation.y += turn * 0.85; }
      }
      flow.pulse.value = pulse; const busy = TABLES.map((x) => (GROUPS[x.group].bots.some((id) => bots.some((b) => b.id === id && b.state === 'working')) ? 1 : 0)); busy.forEach((v, i) => { power[i] += (v - power[i]) * min(1, dt * 3); });
      if (scanning >= 0) { scanning += dt / 3.4; const z = ROOM.b + (scanning < 0.5 ? scanning * 2 : 2 - scanning * 2) * deep; beam.position.z = z; flow.scan.value = z; if (scanning > 1) { scanning = -1; beam.visible = false; flow.scan.value = -99; } }
      shielded = max(0, shielded - dt); guard.much.value += ((shielded > 0 ? 1 : 0) - guard.much.value) * min(1, dt * 2.6); dome.visible = guard.much.value > 0.01;
      net.visible = !less; if (!less) {
        net.rotation.y = t * 0.16; net.rotation.x = sin(t * 0.21) * 0.14; bots.forEach((b, i) => { const want = b.state === 'working' ? 1 : b.talk > now ? 0.7 : b.link ? 0.5 : 0; live[i] += (want - live[i]) * min(1, dt * 4); one.position.copy(nodes[i]); one.scale.setScalar(0.8 + live[i] * (0.9 + 0.25 * sin(t * 6 + i))); one.updateMatrix(); beads.setMatrixAt(i, one.matrix); }); beads.instanceMatrix.needsUpdate = true;
        pairs.forEach(([a, b], i) => { [a, b].forEach((n, k) => { mixed.copy(own[n]).multiplyScalar(0.2 + live[n] * 0.9 + pulse * 0.5); tint.setXYZ(i * 2 + k, mixed.r, mixed.g, mixed.b); }); const p = (t * (0.3 + (i % 5) * 0.07) + i * 0.37) % 1; const on = max(live[a], live[b], i % 6 === 0 ? 0.5 : 0, pulse > 0.2 ? 0.8 : 0); one.position.lerpVectors(nodes[a], nodes[b], live[b] > live[a] ? 1 - p : p); one.scale.setScalar(on * sin(p * PI) + 0.0001); one.updateMatrix(); sparks.setMatrixAt(i, one.matrix); }); tint.needsUpdate = true; sparks.instanceMatrix.needsUpdate = true;
      }
      for (const g of gates) { const near = bots.some((b) => b.goal?.act === 'portal' && Math.hypot(b.x - g.x, b.z - ROOM.b) < 2.6); g.open.much.value += ((near ? 1.3 : 0.3) - g.open.much.value) * min(1, dt * 3); }
      ghostly.much.value += ((shownAs ? 1 : 0) - ghostly.much.value) * min(1, dt * 3); ghost.visible = ghostly.much.value > 0.02; ghost.rotation.y = t * 0.6; ghostHead.rotation.x = 0.06 * sin(t * 1.4); ghost.position.y = 0.42 + 0.03 * sin(t * 1.7);
      let n = 0; for (const b of bots) if (b.thinks && n + 7 <= THOUGHTS) for (let i = 0; i < 7; i++, n++) { const a = t * 1.9 + (i / 7) * 2 * PI + b.seed; const r = 0.3 + 0.05 * sin(t * 3 + i * 2); one.position.set(b.x + cos(a) * r, (b.top || 1.2) + 0.42 + 0.1 * sin(a * 2 + t), b.z + sin(a) * r); one.scale.setScalar(0.7 + 0.6 * (0.5 + 0.5 * sin(t * 5 + i * 1.7))); one.updateMatrix(); thoughts.setMatrixAt(n, one.matrix); thoughts.setColorAt(n, own[b.i]); } one.scale.setScalar(0); one.updateMatrix(); for (; n < THOUGHTS; n++) thoughts.setMatrixAt(n, one.matrix); thoughts.instanceMatrix.needsUpdate = true; thoughts.instanceColor.needsUpdate = true;
      cloud.visible = alive > 0 && !still; if (cloud.visible) { alive -= dt; for (let i = 0; i < DUST; i++) { if (move[i * 4 + 3] <= 0) continue; const left = (move[i * 4 + 3] -= dt); if (left <= 0) { place[i * 3 + 1] = -50; continue; } for (let k = 0; k < 3; k++) { place[i * 3 + k] += move[i * 4 + k] * dt; move[i * 4 + k] *= 1 - dt * 1.4; } if (left < 0.5) for (let k = 0; k < 3; k++) colour[i * 3 + k] *= 1 - dt * 5; } dust.attributes.position.needsUpdate = true; dust.attributes.color.needsUpdate = true; }
    },
  };
}
// Windows that float in the room; draw(c, w, h) paints one when its words have changed.
export function createWindows(T, scene, list) {
  const W = 560; const H = 320; return list.map(({ at, yaw, name, color }) => {
    const canvas = Object.assign(document.createElement('canvas'), { width: W, height: H }); const c = canvas.getContext('2d'); const map = new T.CanvasTexture(canvas); map.colorSpace = T.SRGBColorSpace; const mesh = new T.Mesh(new T.PlaneGeometry(3.5, 2), new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false, side: T.DoubleSide, toneMapped: false })); mesh.position.set(...at); mesh.rotation.y = yaw; mesh.renderOrder = 5; scene.add(mesh); let was = '';
    return { mesh, float(t) { mesh.position.y = at[1] + sin(t * 0.8 + at[0]) * 0.07; }, write(rows) {
      const next = JSON.stringify(rows); if (next === was) return; was = next; c.clearRect(0, 0, W, H); c.fillStyle = 'rgba(6,18,34,.8)'; c.beginPath(); c.roundRect(3, 3, W - 6, H - 6, 16); c.fill(); c.strokeStyle = color; c.lineWidth = 3; c.stroke(); c.fillStyle = color; c.globalAlpha = 0.22; c.beginPath(); c.roundRect(3, 3, W - 6, 50, 16); c.fill(); c.globalAlpha = 1; for (const [i, dot] of ['#ff5f6d', '#ffc04a', '#35d3a4'].entries()) { c.fillStyle = dot; c.beginPath(); c.arc(28 + i * 22, 28, 7, 0, 7); c.fill(); }
      c.fillStyle = '#eaf6ff'; c.font = '700 23px Archivo,sans-serif'; c.fillText(name(), 104, 36); c.font = '600 23px Archivo,sans-serif'; rows.slice(0, 7).forEach(([a, b, tone], i) => { const y = 88 + i * 34; c.fillStyle = tone || color; c.fillText(a, 22, y, 200); c.fillStyle = '#d5e4f5'; const x = min(230, 34 + c.measureText(a).width); let words = String(b); while (words.length > 3 && c.measureText(words).width > W - x - 20) words = `${words.slice(0, -2).trimEnd()}…`; c.fillText(words, x, y); }); map.needsUpdate = true;
    } };
  });
}
