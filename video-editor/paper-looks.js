// How the drawn people of a 3D world look in each style. The drawing is the same; the graphics card changes the lines and the light, so it costs no time.
// cine: every line takes the colour of what it goes around, with light along one edge; craft: cut paper with a white rim and fibres.
const HEAD = `uniform vec2 dot_; uniform vec4 light_;
float ink_(vec3 c){ return 1. - smoothstep(.0085, .0125, dot(c, vec3(.4, .4, .3))); }
float hash_(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
`;
// The colour next to a line: of sixteen places around it those that are no line themselves.
const LINES = (k, floor) => `
  if (sampledDiffuseColor.a > .3) { float line = ink_(sampledDiffuseColor.rgb); if (line > .02) { vec3 sum = vec3(0.); float n = 0.; for (int i = 0; i < 16; i++) { float a = float(i) * .7854; float r = i < 8 ? 6. : 11.; vec4 q = texture2D(map, vMapUv + vec2(cos(a), sin(a)) * r * dot_); float w = step(.6, q.a) * (1. - ink_(q.rgb)); sum += q.rgb * w; n += w; } if (n > 0.) sampledDiffuseColor.rgb = mix(sampledDiffuseColor.rgb, sum / n * ${k} + ${floor}, line); } }`;
const CODE = {
  cine: `${LINES('vec3(.26, .2, .27)', 'vec3(.004, .003, .008)')}
  if (sampledDiffuseColor.a > .5) { float edge = 1. - texture2D(map, vMapUv + light_.xy * 7. * dot_).a; float deep = 1. - texture2D(map, vMapUv - light_.xy * 26. * dot_).a; sampledDiffuseColor.rgb = sampledDiffuseColor.rgb * (1. - deep * .22) * (1. + edge * 1.5) + edge * light_.z * .22 * vec3(1., .8, .58); }`,
  craft: `${LINES('vec3(.46, .42, .44)', 'vec3(.01)')}
  { float a = sampledDiffuseColor.a; float rim = 0.; if (a < .95) for (int i = 0; i < 12; i++) { float t = float(i) * .5236; rim = max(rim, texture2D(map, vMapUv + vec2(cos(t), sin(t)) * (8. + 2. * hash_(floor(vMapUv * 60.))) * dot_).a); } vec2 f = vMapUv / dot_ * .55; float grain = hash_(floor(f)) * .06 + hash_(floor(f * vec2(.16, 1.))) * .05; float up = 1. - texture2D(map, vMapUv + light_.xy * 9. * dot_).a; float under = 1. - texture2D(map, vMapUv - light_.xy * 15. * dot_).a; vec3 own = sampledDiffuseColor.rgb; own = clamp(mix(vec3(dot(own, vec3(.3, .59, .11))), own, 1.16), 0., 1.) * (1. + up * .34) * (1. - under * .24); vec3 paper = mix(vec3(1., .985, .95), own, step(.5, a)); sampledDiffuseColor = vec4(paper * (1.05 - grain), max(step(.5, a), step(.5, rim))); }`,
  // Stickman: a thin white rim, so that the black lines stand before every colour.
  stick: `{ float a = sampledDiffuseColor.a; float rim = 0.; if (a < .95) for (int i = 0; i < 12; i++) { float t = float(i) * .5236; rim = max(rim, texture2D(map, vMapUv + vec2(cos(t), sin(t)) * 6. * dot_).a); } sampledDiffuseColor = vec4(mix(vec3(1.), sampledDiffuseColor.rgb, step(.5, a)), max(step(.5, a), step(.5, rim))); }`,
};
// wear(material, style): gives the material that look; returns what tells it how large a step of the drawing is.
export function wear(T, mat, style, side = 1) {
  if (!CODE[style]) return null; const own = { dot_: { value: new T.Vector2(0.002, 0.002) }, light_: { value: new T.Vector4(0.8 * side, 0.6, 0.34, 0) } };
  mat.onBeforeCompile = (s) => { Object.assign(s.uniforms, own); s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${HEAD}`).replace('#include <map_fragment>', `vec4 sampledDiffuseColor = texture2D(map, vMapUv); ${CODE[style]}\n diffuseColor *= sampledDiffuseColor;`); };
  mat.customProgramCacheKey = () => `folk ${style}`; return own;
}
