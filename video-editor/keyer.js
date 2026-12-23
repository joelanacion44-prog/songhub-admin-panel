// Takes one colour out of a picture (green screen) on the graphics chip, at full size. Returns null where that does not work.
let gl = null;
let set = null;
const VERTEX = 'attribute vec2 p;varying vec2 v;void main(){v=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}';
const FRAGMENT = `#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec2 v;uniform sampler2D t;uniform vec3 key;uniform vec2 px;uniform float range,soft,trim,spill,plain;
float keep(vec2 at){vec3 c=texture2D(t,at).rgb;vec3 d=(c-key)*255.;float far=plain>.5?length(d)*.8:length(vec2(-.169*d.r-.331*d.g+.5*d.b,.5*d.r-.419*d.g-.081*d.b));return smoothstep(range,range+soft,far);}
void main(){vec3 c=texture2D(t,v).rgb;float a=keep(v);
if(trim>0.){for(int i=0;i<8;i++){float n=float(i)*.7854;a=min(a,keep(v+vec2(cos(n),sin(n))*px*trim));}}
if(spill>0.){if(key.g>key.r&&key.g>key.b)c.g=mix(c.g,min(c.g,max(c.r,c.b)),spill);else if(key.b>key.r&&key.b>key.g)c.b=mix(c.b,min(c.b,max(c.r,c.g)),spill);else if(key.r>key.g&&key.r>key.b)c.r=mix(c.r,min(c.r,max(c.g,c.b)),spill);}
gl_FragColor=vec4(c*a,a);}`;
function start() {
  const canvas = document.createElement('canvas');
  gl = canvas.getContext('webgl', { premultipliedAlpha: true, preserveDrawingBuffer: true });
  if (!gl) return false;
  const program = gl.createProgram();
  for (const [kind, text] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]]) { const s = gl.createShader(kind); gl.shaderSource(s, text); gl.compileShader(s); gl.attachShader(program, s); }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return false;
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.bindAttribLocation(program, 0, 'p');
  gl.vertexAttribPointer(gl.getAttribLocation(program, 'p'), 2, gl.FLOAT, false, 0, 0);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  set = Object.fromEntries(['key', 'px', 'range', 'soft', 'trim', 'spill', 'plain'].map((n) => [n, gl.getUniformLocation(program, n)]));
  return true;
}
export const rgbOf = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
export const isPlain = (hex) => { const c = rgbOf(hex); return Math.max(...c) - Math.min(...c) < 40; }; // white, grey or black: then the brightness counts too

// clip: keyColor, keyRange, keySoft, keyTrim, keySpill
export function keyOut(el, width, height, clip) {
  try {
    if (gl === null && !start()) gl = false;
    if (!gl || gl.isContextLost()) { if (gl) gl = null; return null; }
    const { canvas } = gl;
    if (canvas.width !== width || canvas.height !== height) Object.assign(canvas, { width, height });
    gl.viewport(0, 0, width, height);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, el);
    const colour = clip.keyColor || '#00ff00';
    gl.uniform3fv(set.key, rgbOf(colour).map((c) => c / 255));
    gl.uniform2f(set.px, 1 / width, 1 / height);
    gl.uniform1f(set.range, clip.keyRange ?? 60);
    gl.uniform1f(set.soft, clip.keySoft ?? 30);
    gl.uniform1f(set.trim, ((clip.keyTrim || 0) / 1080) * Math.min(width, height));
    gl.uniform1f(set.spill, (clip.keySpill || 0) / 100);
    gl.uniform1f(set.plain, isPlain(colour) ? 1 : 0);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    return gl.getError() ? null : canvas;
  } catch { return null; }
}

// 0 red, 1 green, 2 blue, or -1 for a colour that is mostly grey.
export const familyOf = ([r, g, b]) => { const c = [r, g, b]; const top = Math.max(...c); const rest = c.reduce((sum, v) => sum + v, 0) - top; return top - rest / 2 < 40 || top < Math.max(...c.filter((_, i) => i !== c.indexOf(top))) * 1.25 ? -1 : c.indexOf(top); };
// The usual shade of one family in a picture, because a real green cloth is never pure green. Null when there is little of it.
export function shadeOf({ data }, family) {
  const sum = [0, 0, 0];
  let n = 0;
  for (let i = 0; i < data.length; i += 4) if (familyOf([data[i], data[i + 1], data[i + 2]]) === family) { for (const k of [0, 1, 2]) sum[k] += data[i + k]; n++; }
  return n > data.length / 4 * 0.03 ? `#${sum.map((c) => Math.round(c / n).toString(16).padStart(2, '0')).join('')}` : null;
}

// The colour that fills the edges of a picture, as { color, part }: part is how much of the edges it fills.
export function edgeColour({ data, width, height }) {
  const seen = new Map();
  let all = 0;
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    if (x > width * 0.12 && x < width * 0.88 && y > height * 0.12) continue; // left, right and top; feet or a table are at the bottom
    if (y > height * 0.8) continue;
    const i = (y * width + x) * 4;
    const [r, g, b] = [data[i], data[i + 1], data[i + 2]];
    // Light and shadow of one colour belong together, so it is sorted by what is over the grey.
    const low = Math.min(r, g, b);
    const top = Math.max(r, g, b);
    const name = top - low < 34 ? `p${top >> 6}` : [r, g, b].map((c) => Math.round(((c - low) / (top - low)) * 3)).join('');
    const found = seen.get(name) || [0, 0, 0, 0];
    found[0]++; found[1] += r; found[2] += g; found[3] += b;
    seen.set(name, found);
    all++;
  }
  const [n, ...sum] = [...seen.values()].sort((a, b) => b[0] - a[0])[0];
  return { color: `#${sum.map((c) => Math.round(c / n).toString(16).padStart(2, '0')).join('')}`, part: n / all };
}
