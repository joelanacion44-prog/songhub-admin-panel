// The colour mixer, the curves, haze and film grain of the photo editor, on the graphics chip. Without one the picture stays as it is.
export const HUES = [['red', 'Pula', 0], ['orange', 'Kahel at balat', 30], ['yellow', 'Dilaw', 58], ['green', 'Berde', 120], ['aqua', 'Aqua', 180], ['blue', 'Asul', 222], ['purple', 'Lila', 272], ['pink', 'Rosas', 322]];
export const CHANNELS = [['all', 'Lahat'], ['r', 'Pula'], ['g', 'Berde'], ['b', 'Asul']];
const AT = [0, 0.25, 0.5, 0.75, 1];

// The curve through five points; each is moved by -25 to 25.
export function curveOf(moves = []) {
  const y = AT.map((v, i) => Math.max(0, Math.min(1, v + (moves[i] || 0) / 100)));
  return Uint8ClampedArray.from({ length: 256 }, (_, n) => {
    const x = n / 255;
    const i = Math.min(3, Math.floor(x * 4));
    const t = x * 4 - i;
    const [a, b] = [y[i], y[i + 1]];
    const rise = (u, v) => (u * v <= 0 ? 0 : (2 * u * v) / (u + v)); // never above or below its points
    const [p, q] = [i ? rise(b - a, a - y[i - 1]) : b - a, i < 3 ? rise(b - a, y[i + 2] - b) : b - a];
    return 255 * ((2 * t ** 3 - 3 * t * t + 1) * a + (t ** 3 - 2 * t * t + t) * p + (3 * t * t - 2 * t ** 3) * b + (t ** 3 - t * t) * q);
  });
}
const some = (list) => list?.some(Boolean);
export const graded = (doc) => Boolean(doc.grain || doc.haze || Object.values(doc.mix || {}).some(some) || Object.values(doc.curve || {}).some(some));

let gl = null;
let set = null;
let textures = null;
const VERTEX = 'attribute vec2 p;varying vec2 v;void main(){v=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}';
const FRAGMENT = `#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec2 v;uniform sampler2D t,l;uniform vec4 m[8];uniform float grain,haze,mixed;uniform vec2 cells;
vec3 hsv(vec3 c){vec4 K=vec4(0.,-1./3.,2./3.,-1.);vec4 p=mix(vec4(c.bg,K.wz),vec4(c.gb,K.xy),step(c.b,c.g));vec4 q=mix(vec4(p.xyw,c.r),vec4(c.r,p.yzx),step(p.x,c.r));float d=q.x-min(q.w,q.y);return vec3(abs(q.z+(q.w-q.y)/(6.*d+1e-6)),d/(q.x+1e-6),q.x);}
vec3 rgb(vec3 c){vec3 p=abs(fract(c.xxx+vec3(1.,2./3.,1./3.))*6.-3.);return c.z*mix(vec3(1.),clamp(p-1.,0.,1.),c.y);}
float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
void main(){vec4 c4=texture2D(t,v);vec3 c=c4.a>0.?c4.rgb/c4.a:c4.rgb;
if(mixed>0.){vec3 h=hsv(c);vec3 sum=vec3(0.);float all=0.;for(int i=0;i<8;i++){float d=abs(h.x-m[i].x);d=min(d,1.-d);float w=max(0.,1.-d/.125);sum+=m[i].yzw*w;all+=w;}
sum/=max(all,1.);float k=smoothstep(.04,.22,h.y);h.x=fract(h.x+sum.x*.11*k+1.);h.y=clamp(h.y*(1.+sum.y*k),0.,1.);vec3 o=rgb(h);float y=dot(o,vec3(.299,.587,.114));o+=(sum.z>0.?(1.-y):y)*sum.z*.55*k*max(h.y,.25);c=clamp(o,0.,1.);}
c=vec3(texture2D(l,vec2((c.r*255.+.5)/256.,.5)).r,texture2D(l,vec2((c.g*255.+.5)/256.,.5)).g,texture2D(l,vec2((c.b*255.+.5)/256.,.5)).b);
if(haze>0.)c=mix(c,vec3(.93,.92,.95),haze*.45);if(haze<0.){float y=min(c.r,min(c.g,c.b));c=mix(c,clamp((c-.12)*1.22,0.,1.),-haze*(.4+.6*y));}
if(grain>0.){vec2 g=v*cells;float n=hash(floor(g))+hash(floor(g*.53)+71.)-1.;float y=dot(c,vec3(.299,.587,.114));c+=n*grain*.2*(1.-.5*abs(y*2.-1.));}
c=clamp(c,0.,1.);gl_FragColor=vec4(c*c4.a,c4.a);}`;
function start() {
  gl = document.createElement('canvas').getContext('webgl', { premultipliedAlpha: true, preserveDrawingBuffer: true });
  if (!gl) return false;
  const program = gl.createProgram();
  for (const [kind, text] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]]) { const s = gl.createShader(kind); gl.shaderSource(s, text); gl.compileShader(s); gl.attachShader(program, s); }
  gl.bindAttribLocation(program, 0, 'p');
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return false;
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  textures = [0, 1].map((i) => {
    const texture = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + i);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    for (const [k, value] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, value);
    return texture;
  });
  set = Object.fromEntries(['t', 'l', 'm', 'grain', 'haze', 'mixed', 'cells'].map((n) => [n, gl.getUniformLocation(program, n)]));
  gl.uniform1i(set.t, 0);
  gl.uniform1i(set.l, 1);
  return true;
}

// Changes what is on the canvas of ctx.
export function grade(ctx, doc) {
  if (!graded(doc)) return;
  try {
    if (gl === null && !start()) gl = false;
    if (!gl) return;
    if (gl.isContextLost()) { gl = null; return; }
    const { width, height } = ctx.canvas;
    if (Math.max(width, height) > gl.getParameter(gl.MAX_TEXTURE_SIZE)) return;
    Object.assign(gl.canvas, { width, height });
    gl.viewport(0, 0, width, height);
    gl.activeTexture(gl.TEXTURE0);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, ctx.canvas);
    const all = curveOf(doc.curve?.all);
    const [r, g, b] = ['r', 'g', 'b'].map((k) => curveOf(doc.curve?.[k]));
    const table = new Uint8Array(1024);
    for (let i = 0; i < 256; i++) table.set([r[all[i]], g[all[i]], b[all[i]], 255], i * 4);
    gl.activeTexture(gl.TEXTURE1);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 256, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, table);
    gl.uniform4fv(set.m, HUES.flatMap(([id, , hue]) => [hue / 360, ...[0, 1, 2].map((i) => (doc.mix?.[id]?.[i] || 0) / 100)]));
    gl.uniform1f(set.mixed, Object.values(doc.mix || {}).some(some) ? 1 : 0);
    gl.uniform1f(set.grain, (doc.grain || 0) / 100);
    gl.uniform1f(set.haze, (doc.haze || 0) / 100);
    const fine = 900 / Math.min(width, height); // the grains are as large on a small picture as on a large one
    gl.uniform2f(set.cells, width * fine, height * fine);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    if (gl.getError()) return;
    ctx.save();
    ctx.globalCompositeOperation = 'copy';
    ctx.drawImage(gl.canvas, 0, 0);
    ctx.restore();
  } catch { /* the picture stays as it is */ }
}
