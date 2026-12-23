// Sharpness, noise, dark and bright parts, weak colours and tint of a clip, on the graphics chip. Without one the picture stays as it is.
export const DETAILS = [
  ['sharp', 'Talas', 0, 100], ['clean', 'Linis ng butil', 0, 100], ['shade', 'Madidilim na bahagi', -100, 100],
  ['shine', 'Maliliwanag na bahagi', -100, 100], ['vivid', 'Buhay ng kulay', -100, 100], ['tint', 'Berde o rosas', -100, 100],
];
export const PLAIN = Object.fromEntries(DETAILS.map(([id]) => [id, 0]));
export const detailed = (clip) => DETAILS.some(([id]) => clip[id]);

let gl = null;
let set = null;
const VERTEX = 'attribute vec2 p;varying vec2 v;void main(){v=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}';
const FRAGMENT = `#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec2 v;uniform sampler2D t;uniform vec2 px;uniform float sharp,clean,shade,shine,vivid,tint;
const vec3 L=vec3(.299,.587,.114);
vec4 at(vec2 o){vec4 c=texture2D(t,v+o*px);return vec4(c.a>0.?c.rgb/c.a:c.rgb,c.a);}
void main(){vec4 m=at(vec2(0.));vec3 c=m.rgb;
if(clean>0.||sharp>0.){vec3 near=vec3(0.),same=c;float n=0.,w=1.;
for(int i=0;i<8;i++){float g=float(i)*.7854;vec2 d=vec2(cos(g),sin(g));vec4 a=at(d*1.2),b=at(d*2.6);
near+=a.rgb*a.a;n+=a.a;
if(clean>0.){float r=.02+clean*.09;float wa=exp(-dot(a.rgb-m.rgb,a.rgb-m.rgb)/(r*r))*a.a;float wb=exp(-dot(b.rgb-m.rgb,b.rgb-m.rgb)/(r*r))*b.a*.7;same+=a.rgb*wa+b.rgb*wb;w+=wa+wb;}}
if(clean>0.)c=mix(c,same/w,min(1.,clean*1.6));
if(sharp>0.&&n>0.){float e=dot(m.rgb-near/n,L);e=sign(e)*max(0.,abs(e)-.006);c+=clamp(e*sharp*2.6,-.16,.16);}}
float y=clamp(dot(c,L),0.,1.);
if(shade!=0.){float k=(1.-smoothstep(0.,.55,y))*shade;float up=k>0.?pow(max(y,.0001),1.-.45*k):y*(1.+.7*k);c*=y>.004?up/max(y,.004):1.+k;}
if(shine!=0.){float k=smoothstep(.45,1.,y)*shine;c=k>0.?c+(1.-c)*k*.45:c*(1.+.38*k);}
if(vivid!=0.){float g=dot(c,L);float s=max(c.r,max(c.g,c.b))-min(c.r,min(c.g,c.b));c=mix(vec3(g),c,1.+vivid*(vivid>0.?1.3*(1.-s):.9));}
if(tint!=0.)c+=vec3(.05,-.07,.05)*tint;
c=clamp(c,0.,1.);gl_FragColor=vec4(c*m.a,m.a);}`;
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
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  set = Object.fromEntries(['px', ...DETAILS.map(([id]) => id)].map((n) => [n, gl.getUniformLocation(program, n)]));
  return true;
}
let small = null; // the picture at the size it is needed
let done = ''; // what is on the canvas now

// el: the picture or what the cut-out left of it. zoom: how large it is drawn against the frame of the video.
export function refine(el, m, frame, zoom = 1) {
  const { clip } = m;
  if (!detailed(clip)) return el;
  try {
    if (gl === null && !start()) gl = false;
    if (!gl) return el;
    if (gl.isContextLost()) { gl = null; done = ''; return el; }
    const [ew, eh] = [el.videoWidth || el.naturalWidth || el.width || m.w, el.videoHeight || el.naturalHeight || el.height || m.h];
    const side = clip.rotate % 180 !== 0;
    const scale = Math.min(1, Math.max(frame.width / (side ? eh : ew), frame.height / (side ? ew : eh)) * Math.max(1, zoom), gl.getParameter(gl.MAX_TEXTURE_SIZE) / Math.max(ew, eh));
    const [width, height] = [Math.max(2, Math.round(ew * scale)), Math.max(2, Math.round(eh * scale))];
    const key = JSON.stringify([clip.src, m.stamp, width, height, DETAILS.map(([id]) => clip[id] || 0), clip.cut, clip.keyColor, clip.keyRange, clip.keySoft, clip.keyTrim, clip.keySpill, el === m.el]);
    const { canvas } = gl;
    if (key === done && m.stamp !== undefined) return canvas;
    done = '';
    let from = el;
    if (scale < 1) {
      small ??= document.createElement('canvas').getContext('2d');
      Object.assign(small.canvas, { width, height });
      small.drawImage(el, 0, 0, width, height);
      from = small.canvas;
    }
    if (canvas.width !== width || canvas.height !== height) Object.assign(canvas, { width, height });
    gl.viewport(0, 0, width, height);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, from);
    const grain = Math.max(1, Math.min(width, height) / 1080); // the same on a small and on a large picture
    gl.uniform2f(set.px, grain / width, grain / height);
    for (const [id] of DETAILS) gl.uniform1f(set[id], (clip[id] || 0) / 100);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    if (gl.getError()) return el;
    done = key;
    return canvas;
  } catch { return el; }
}
