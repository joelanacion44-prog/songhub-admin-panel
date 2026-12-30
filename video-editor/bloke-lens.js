// The lens of the style engine: what stands far from the person is soft, bright things shine a little, and light falls off as on film. No grain, no dark corners.
import { T } from './bloke-kit.js';

let kit = null; // { target, scene, cam, mat }, for one renderer
const FRAGMENT = `
varying vec2 v; uniform sampler2D map; uniform sampler2D deep; uniform vec2 size; uniform float near, far, focus, soft, glow, light;
float away(vec2 u){ float z = texture2D(deep, u).x * 2. - 1.; return 2. * near * far / (far + near - z * (far - near)); }
float out_(float d){ return clamp((abs(d - focus) - focus * .16) / (focus * 1.7), 0., 1.); }
void main(){
  float d = away(v); float here = out_(d); vec3 c = texture2D(map, v).rgb; vec3 sum = c; float n = 1.; vec3 shine = vec3(0.);
  float px = min(size.x, size.y) / 720.;
  for (int i = 0; i < 18; i++) {
    float r = sqrt((float(i) + .5) / 18.); float a = float(i) * 2.39996; vec2 way = vec2(cos(a), sin(a)) * r / size;
    vec2 u = v + way * here * soft * 9. * px; float w = max(out_(away(u)), step(d, away(u)) * .0) * step(.02, here); sum += texture2D(map, u).rgb * w; n += w;
    vec3 b = texture2D(map, v + way * 26. * px).rgb; shine += max(b - .82, 0.);
  }
  // Where two surfaces meet it is a little darker. Pairs of points on both sides: on a flat surface they cancel each other out.
  float w0 = 1. / d; float dim = 0.;
  for (int i = 0; i < 8; i++) { float a = float(i) * .3927; float r = (.35 + .65 * fract(float(i) * .618)) * 40. * px * min(1.4, 6. / d); vec2 way = vec2(cos(a), sin(a)) * r / size; float e = ((1. / away(v + way) + 1. / away(v - way)) * .5 - w0) * d; dim += smoothstep(.004, .035, e) * (1. - smoothstep(.09, .2, e)); }
  sum *= 1. - dim / 8. * .42 * (1. - here * .7);
  c = sum / n + shine / 18. * glow * 2.4; c *= light;
  c = c * (1. + c * .16) / (1. + c * .32); // bright colours keep their colour instead of burning out
  c = mix(c * 12.92, 1.055 * pow(max(c, vec3(.0001)), vec3(1. / 2.4)) - .055, step(.0031308, c));
  gl_FragColor = vec4(clamp(c, 0., 1.), 1.);
}`;
function tools(gl, w, h) {
  if (kit?.gl !== gl) {
    const mat = new T.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false, uniforms: { map: { value: null }, deep: { value: null }, size: { value: new T.Vector2() }, near: { value: 0.1 }, far: { value: 200 }, focus: { value: 5 }, soft: { value: 1 }, glow: { value: 0.2 }, light: { value: 1 } }, vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: FRAGMENT });
    const scene = new T.Scene(); const sheet = new T.Mesh(new T.PlaneGeometry(2, 2), mat); sheet.frustumCulled = false; scene.add(sheet); kit = { gl, mat, scene, cam: new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), target: null };
  }
  if (kit.target?.width !== w || kit.target?.height !== h) { kit.target?.depthTexture?.dispose(); kit.target?.dispose(); kit.target = new T.WebGLRenderTarget(w, h, { type: T.HalfFloatType, samples: 4, depthTexture: new T.DepthTexture(w, h) }); }
  return kit;
}
// focus: how far away the sharp thing is; soft: 0 all sharp, 1 as on a portrait.
export function through(gl, scene, cam, { focus, soft = 1, glow = 0.2, light = 1 }) {
  const { x: w, y: h } = gl.getSize(new T.Vector2()); const k = tools(gl, w, h); const u = k.mat.uniforms;
  gl.setRenderTarget(k.target); gl.render(scene, cam); gl.setRenderTarget(null);
  u.map.value = k.target.texture; u.deep.value = k.target.depthTexture; u.size.value.set(w, h); u.near.value = cam.near; u.far.value = cam.far; u.focus.value = focus; u.soft.value = soft; u.glow.value = glow; u.light.value = light;
  gl.render(k.scene, k.cam);
}
