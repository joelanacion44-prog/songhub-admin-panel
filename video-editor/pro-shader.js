// Colour grading and 3D looks on the graphics chip, over the finished footage. Everything follows from the time, so the export is the same as the preview.
// Without a graphics chip the picture stays as it is.
export const GRADES = [
  ['hollywood', 'Hollywood, ligtas ang kutis'], ['logfix', 'Buhayin ang maputlang kuha'], ['dehaze', 'Alisin ang ulap at usok'], ['clarity', 'Lalim ng detalye'], ['skinonly', 'Kutis lang ang pakinisin'],
  ['sky', 'Mas asul na langit'], ['olive', 'Halamang pang-pelikula'], ['onecolour', 'Isang kulay lang ang itira', [['0', 'Asul'], ['1', 'Berde'], ['2', 'Dilaw'], ['3', 'Rosas']]], ['daynight', 'Araw gawing gabi'], ['darksky', 'Padilimin ang langit'],
  ['relight', 'Ilaw mula sa gilid', [['0', 'Mula sa kaliwa'], ['1', 'Mula sa kanan'], ['2', 'Mula sa itaas']]], ['bloom', 'Bloom ng sinehan'], ['halation', 'Halation ng film'], ['anamorphic', 'Guhit ng ilaw'], ['infrared', 'Infrared'],
];
export const LOOKS_3D = [
  ['cube3d', 'Umiikot na cube'], ['card3d', '3D na card'], ['vertigo', 'Vertigo zoom'], ['parallax', 'Parallax, may lalim'], ['crawl3d', 'Nakahigang screen'], ['room3d', 'Kuwartong puro screen'], ['shutter', 'Rolling shutter'], ['hologram', 'Hologram'], ['oil', 'Pinta sa langis'], ['prism', 'Prisma'],
];
export const isGrade = (grade) => GRADES.some(([id]) => id === String(grade || '').split(':')[0]);

const VERTEX = 'attribute vec2 p;varying vec2 v;void main(){v=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}';
// v: the place, 0 to 1. r: the size of the picture in short sides. q: the place from the middle, in short sides.
export const HEAD = `#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec2 v;uniform sampler2D tex;uniform vec2 px,r;uniform float t,k;
const vec3 L=vec3(.299,.587,.114);
vec3 S(vec2 u){return texture2D(tex,clamp(u,.001,.999)).rgb;}
vec3 M(vec2 u){u=abs(mod(u+1.,2.)-1.);return S(1.-abs(1.-u));}
vec3 Q(vec2 q){return S(q/r+.5);}
float lum(vec3 c){return dot(c,L);}
float rnd(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
vec3 hsv(vec3 c){vec4 K=vec4(0.,-1./3.,2./3.,-1.);vec4 p=mix(vec4(c.bg,K.wz),vec4(c.gb,K.xy),step(c.b,c.g));vec4 q=mix(vec4(p.xyw,c.r),vec4(c.r,p.yzx),step(p.x,c.r));float d=q.x-min(q.w,q.y);return vec3(abs(q.z+(q.w-q.y)/(6.*d+1e-5)),d/(q.x+1e-5),q.x);}
vec3 rgb(vec3 c){vec3 p=abs(fract(c.xxx+vec3(1.,2./3.,1./3.))*6.-3.);return c.z*mix(vec3(1.),clamp(p-1.,0.,1.),c.y);}
float near(float h,float a,float w){float d=abs(h-a);d=min(d,1.-d);return 1.-smoothstep(w*.6,w,d);}
float skin(vec3 c){vec3 h=hsv(c);return near(h.x,.055,.075)*smoothstep(.1,.22,h.y)*(1.-smoothstep(.62,.8,h.y))*smoothstep(.15,.35,h.z);}
vec3 soft(vec2 u,float far){vec3 s=vec3(0.);for(int i=0;i<24;i++){float f=float(i)+.5;float a=f*2.39996;s+=S(u+vec2(cos(a),sin(a))*sqrt(f/24.)*far/r);}return s/24.;}
vec3 shine(vec2 u,float far,float from){vec3 s=vec3(0.);for(int i=0;i<28;i++){float f=float(i)+.5;float a=f*2.39996;vec3 c=S(u+vec2(cos(a),sin(a))*sqrt(f/28.)*far/r);s+=c*smoothstep(from,1.,lum(c));}return s/28.;}
vec3 curve(vec3 c,float a){return mix(c,c*c*(3.-2.*c),a);}
`;
export const BODY = {
  hollywood: 'vec3 c=S(v);float y=lum(c);vec3 g=curve(c,.35)+vec3(-.07,.015,.075)*(1.-smoothstep(0.,.55,y))+vec3(.09,.03,-.075)*smoothstep(.4,1.,y);g=mix(vec3(lum(g)),g,.95);o=mix(g,curve(c,.2)+vec3(.02,.005,-.01),skin(c)*.7);',
  logfix: 'vec3 c=S(v);vec3 s=soft(vec2(.5),.45);float mid=lum(s);c=(c-mid)*1.35+mix(mid,.45,.6);c=curve(clamp(c,0.,1.),.25);float y=lum(c);o=mix(vec3(y),c,1.28);',
  dehaze: 'vec3 c=S(v);float d=1.;for(int i=0;i<16;i++){float f=float(i)+.5;float a=f*2.39996;vec3 e=S(v+vec2(cos(a),sin(a))*sqrt(f/16.)*.045/r);d=min(d,min(e.r,min(e.g,e.b))+.03);}d=mix(d,min(c.r,min(c.g,c.b)),.6);float w=1.-.62*d;o=(c-.93)/max(w,.45)+.93;o=mix(vec3(lum(o)),o,1.12);',
  clarity: 'vec3 c=S(v);float y=lum(c);float e=y-lum(soft(v,.05));float m=1.-pow(abs(y*2.-1.),2.5);o=c+clamp(e*.85,-.13,.13)*m;o=curve(clamp(o,0.,1.),.12);',
  skinonly: 'vec3 c=S(v);float m=skin(c);vec3 s=vec3(0.);float n=0.;for(int i=0;i<24;i++){float f=float(i)+.5;float a=f*2.39996;vec3 e=S(v+vec2(cos(a),sin(a))*sqrt(f/24.)*.016/r);float w=exp(-dot(e-c,e-c)*90.);s+=e*w;n+=w;}o=mix(c,s/max(n,.001)*1.035+vec3(.012,.004,.004),smoothstep(.1,.6,m)*.9);',
  sky: 'vec3 c=S(v);vec3 h=hsv(c);float m=near(h.x,.58,.13)*smoothstep(.06,.2,h.y)*smoothstep(.3,.55,h.z);h.x=mix(h.x,.585,.6);h.y=min(1.,h.y*1.7+.08);h.z*=.86;o=mix(c,rgb(h),m);',
  olive: 'vec3 c=S(v);vec3 h=hsv(c);float m=near(h.x,.29,.16)*smoothstep(.08,.22,h.y);h.x=mix(h.x,.2,.65);h.y*=.62;h.z*=.88;o=mix(c,rgb(h),m);o=curve(clamp(o,0.,1.),.18);',
  onecolour: 'vec3 c=S(v);vec3 h=hsv(c);float a=k<.5?.59:k<1.5?.31:k<2.5?.14:.91;float m=near(h.x,a,k>1.5&&k<2.5?.085:.12)*smoothstep(.14,.3,h.y)*smoothstep(.1,.22,h.z);o=mix(curve(vec3(lum(c)),.2),c*1.05,m);',
  daynight: 'vec3 c=S(v);float y=lum(c);vec3 h=hsv(c);float lamp=smoothstep(.8,.97,y)*smoothstep(.12,.4,h.y)*near(h.x,.1,.1);vec3 n=mix(vec3(y),c,.42)*vec3(.4,.58,1.02);n=pow(max(n,0.),vec3(1.45))*.72;n*=mix(.62,1.,smoothstep(0.,.6,v.y));o=mix(n+vec3(.0,.006,.03),c*vec3(1.1,.9,.6),lamp);',
  darksky: 'vec3 c=S(v);float g=1.-smoothstep(.05,.62,v.y);float m=g*smoothstep(.3,.7,lum(soft(v,.02)));vec3 d=pow(c,vec3(1.7))*vec3(.62,.72,.9);o=mix(c,d,m);',
  relight: 'vec3 c=S(v);vec2 q=(v-.5)*r;vec2 at=k<.5?vec2(-r.x*.62,-r.y*.12):k<1.5?vec2(r.x*.62,-r.y*.12):vec2(0.,-r.y*.62);float d=length(q-at)/max(r.x,1.);float l=exp(-d*d*1.5);float e=lum(c)-lum(S(v-normalize(at-q)*-.012/r));o=c*(.46+vec3(1.12,.94,.7)*l*1.25)+vec3(1.,.72,.42)*(l*.09+max(0.,-e)*l*.35);',
  bloom: 'vec3 c=S(v);vec3 g=shine(v,.05,.62)*.6+shine(v,.14,.62)*.75;o=1.-(1.-c)*(1.-clamp(g*vec3(1.05,1.,.95),0.,1.));o=curve(clamp(o,0.,1.),.15);',
  halation: 'vec3 c=S(v);float g=lum(shine(v,.035,.66)*.9+shine(v,.09,.7)*.7);float e=max(0.,g-lum(c)*.25);o=c+vec3(1.,.27,.09)*e*1.15;o=curve(clamp(o,0.,1.),.12)+(rnd(v*913.+floor(t*24.)*.137)-.5)*.045;',
  anamorphic: 'vec3 c=S(v);vec3 s=vec3(0.);for(int i=-16;i<=16;i++){float f=float(i)/16.;vec3 e=S(v+vec2(f*abs(f)*.75/r.x,0.));s+=e*smoothstep(.78,1.,lum(e))*(1.-abs(f));}o=c+vec3(.22,.5,1.)*lum(s)*.11;o+=vec3(.0,.01,.03)*(1.-lum(c));',
  infrared: 'vec3 c=S(v);vec3 h=hsv(c);float m=near(h.x,.28,.17)*smoothstep(.08,.22,h.y);float b=near(h.x,.58,.12)*smoothstep(.08,.25,h.y);vec3 p=mix(vec3(lum(c))*vec3(1.35,.95,1.15)+vec3(.16,.02,.09),vec3(1.,.55,.72),.25);o=mix(c,p,m);o=mix(o,o*vec3(.5,.62,.72),b*.7);',
  // The camera looks from -z; every ray that hits a side shows the picture there.
  cube3d: 'vec2 q=(v-.5)*r;float a=t*.8,b=.42*sin(t*.5);mat3 Y=mat3(cos(a),0.,sin(a),0.,1.,0.,-sin(a),0.,cos(a));mat3 X=mat3(1.,0.,0.,0.,cos(b),-sin(b),0.,sin(b),cos(b));vec3 e=Y*(X*vec3(0.,0.,-3.9)),d=normalize(Y*(X*vec3(q,1.9)));vec3 m=1./d,n=m*e,s=abs(m)*.62;vec3 t1=-n-s,t2=-n+s;float tn=max(max(t1.x,t1.y),t1.z),tf=min(min(t2.x,t2.y),t2.z);o=soft(v,.09)*.28;if(tn<tf&&tn>0.){vec3 h=(e+d*tn)/.62;vec3 w=step(t1.yzx,t1)*step(t1.zxy,t1);vec2 u=w.x>.5?vec2(-h.z*sign(h.x),h.y):w.y>.5?vec2(h.x,-h.z*sign(h.y)):vec2(h.x*sign(-h.z),h.y);float edge=max(abs(u.x),abs(u.y));float lit=.62+.38*abs(dot(w*d,vec3(1.)));o=S(u*.5/r+.5)*lit*1.12+smoothstep(.965,1.,edge)*.3;}',
  card3d: 'vec2 q=(v-.5)*r;float a=.62*sin(t*.9),b=.2*sin(t*.63+1.);vec3 X=vec3(cos(a),0.,sin(a)),N=vec3(-sin(a)*cos(b),sin(b),cos(a)*cos(b)),Y=cross(N,X);vec3 e=vec3(0.,0.,-2.6),d=normalize(vec3(q,2.));float h=-dot(e,N)/dot(d,N);vec3 p=e+d*h;vec2 u=vec2(dot(p,X),dot(p,Y))/(r*.78);o=soft(v,.1)*.36;vec2 c=abs(u)*2.;float in_=step(max(c.x,c.y),1.);vec2 s=max(abs(u+vec2(-.02,-.03))-.5,0.)*r;o*=1.-.55*exp(-dot(s,s)*260.);if(in_>.5){float g=smoothstep(.12,0.,abs(u.x+u.y*.4-sin(t*.9)*.9));o=S(u+.5)*(.86+.2*cos(a))+g*.16;vec2 w=(1.-c)*r*.39;o=mix(vec3(1.),o,smoothstep(.004,.008,min(w.x,w.y)));}',
  // A guess at the depth: what is in the middle and low down is near, the sky and the sides are far. The near part moves more than the far one.
  parallax: 'vec2 q=(v-.5)*r;vec2 n=(q-vec2(0.,.12*r.y))*vec2(1.9/r.x,1.25/r.y);float d=.72*exp(-dot(n,n)*2.6)+.42*smoothstep(.45,1.05,v.y);vec2 s=vec2(sin(t*.85),.45*cos(t*.62));q*=.93-.035*sin(t*.5)*d;q-=s*(d-.34)*.052;o=Q(q);',
  vertigo: 'vec2 q=(v-.5)*r;float z=.5-.5*cos(t*1.1);float f=length(q*vec2(1.,.72));float m=smoothstep(.12,.62,f);float a=mix(1.,mix(.62,1.,z),m);vec3 c=vec3(0.);for(int i=0;i<8;i++){float g=a*(1.-float(i)*.006*m*abs(sin(t*1.1)));c+=Q(q*g);}o=c/8.;',
  crawl3d: 'vec2 q=(v-.5)*r;float y=(v.y-.12)/.88;o=vec3(0.);vec2 st=floor(v/px/3.);o+=step(.9975,rnd(st))*(.5+.5*sin(t*3.+rnd(st+3.)*40.));if(y>0.){float z=1./(y+.16);vec2 u=vec2(q.x/r.x*z*1.1+.5,1.16-z*.185);if(u.x>0.&&u.x<1.&&u.y>0.&&u.y<1.)o=S(u)*smoothstep(0.,.22,y)*1.05;}',
  room3d: 'vec2 q=(v-.5)*r;float a=.3*sin(t*.6);vec3 d=normalize(vec3(q.x*cos(a)+.9*sin(a),q.y,.9*cos(a)-q.x*sin(a)));vec3 e=vec3(.12*sin(t*.6),0.,0.);vec3 B=vec3(r.x*.5,r.y*.5,1.35);vec3 m=(sign(d)*B-e)/(d+1e-5);float h=min(m.x,min(m.y,m.z));vec3 p=e+d*h;vec2 u;float l=1.;if(h==m.z)u=p.xy/r+.5;else if(h==m.x){u=vec2(.5+sign(p.x)*(.5-p.z/r.x),p.y/r.y+.5);l=.62;}else{u=vec2(p.x/r.x+.5,.5+sign(p.y)*(.5-p.z/r.y));l=.5;}o=M(u)*l*(1.15-.25*h);vec3 g=abs(abs(p)-B);float n=min(min(g.x+g.y,g.y+g.z),g.x+g.z);o*=.55+.45*smoothstep(0.,.09,n);',
  shutter: 'float w=sin(v.y*7.+t*9.)*.035+sin(v.y*17.-t*13.)*.012;vec2 u=v+vec2(w/r.x,sin(v.y*5.+t*8.)*.008);o=vec3(M(u+vec2(.004,0.)).r,M(u).g,M(u-vec2(.004,0.)).b);',
  hologram: 'float j=step(.94,rnd(vec2(floor(t*8.),floor(v.y*22.))))*(rnd(vec2(floor(t*8.),3.))-.5)*.09;vec2 u=v+vec2(j,0.);vec3 c=S(u);float y=lum(c);float e=abs(y-lum(S(u+vec2(2.*px.x,0.))))+abs(y-lum(S(u+vec2(0.,2.*px.y))));float l=.72+.28*sin(v.y*r.y*420.-t*9.);float bar=smoothstep(.09,0.,abs(fract(v.y-t*.17)-.5));o=(vec3(.05,.55,.8)*pow(y,1.15)*1.25+vec3(.25,.95,1.)*e*2.2)*l+vec3(.05,.2,.26)*bar;o*=.92+.08*sin(t*31.);o+=vec3(0.,.02,.045);',
  oil: 'vec2 z=.0042/r;float best=9.;o=S(v);for(int s=0;s<4;s++){vec2 g=vec2(s==0||s==2?-1.:1.,s<2?-1.:1.);vec3 m=vec3(0.),n=vec3(0.);for(int i=0;i<4;i++)for(int j=0;j<4;j++){vec3 c=S(v+vec2(float(i),float(j))*g*z);m+=c;n+=c*c;}m/=16.;n=abs(n/16.-m*m);float d=n.r+n.g+n.b;if(d<best){best=d;o=m;}}float y=lum(o);float e=y-lum(S(v+vec2(-.003,-.003)/r));o=mix(vec3(y),o,1.4)+e*.3;o+=(rnd(floor(v*r*vec2(260.,60.)))-.5)*.035;',
  prism: 'vec2 q=(v-.5)*r;float a=t*.25;mat2 R=mat2(cos(a),-sin(a),sin(a),cos(a));vec2 g=R*q*2.6;vec2 c=floor(g),f=fract(g);float tri=step(1.,f.x+f.y);vec2 id=c+tri*.5;float d=rnd(id);vec2 n=(vec2(rnd(id+7.),rnd(id+13.))-.5)*.2;float keep=smoothstep(.1,.34,length(q));n*=keep;vec2 u=(q+n)/r+.5;vec2 s=n*.16/r;o=vec3(M(u+s).r,M(u).g,M(u-s).b);float edge=min(min(f.x,f.y),min(1.-f.x,1.-f.y));edge=min(edge,abs(f.x+f.y-1.)*.7);o=o*(1.+(d-.5)*.35*keep)+smoothstep(.03,0.,edge)*.22*keep;',
};
const FINE = { oil: 640 }; // the most points of the short side, for what has to look at many of them

let gl = null;
const programs = new Map();
function start() {
  gl = document.createElement('canvas').getContext('webgl', { alpha: false, preserveDrawingBuffer: true });
  if (!gl) return false;
  programs.clear();
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  for (const [key, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, key, v);
  return true;
}
function programOf(id) {
  if (programs.has(id)) return programs.get(id);
  const program = gl.createProgram();
  for (const [kind, text] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, `${HEAD}void main(){vec3 o=vec3(0.);${BODY[id]}gl_FragColor=vec4(clamp(o,0.,1.),1.);}`]]) { const s = gl.createShader(kind); gl.shaderSource(s, text); gl.compileShader(s); gl.attachShader(program, s); }
  gl.bindAttribLocation(program, 0, 'p');
  gl.linkProgram(program);
  const good = gl.getProgramParameter(program, gl.LINK_STATUS);
  if (!good && !gl.isContextLost()) console.warn('shader', id, gl.getAttachedShaders(program).map((s) => gl.getShaderInfoLog(s)).join(' '));
  programs.set(id, good ? { program, at: Object.fromEntries(['px', 'r', 't', 'k'].map((n) => [n, gl.getUniformLocation(program, n)])) } : null);
  return programs.get(id);
}
let small = null;
// name: one of GRADES or LOOKS_3D, for a choice with its number behind a colon. True when it was drawn.
export function drawPro(ctx, name, time) {
  const [id, choice = '0'] = String(name || '').split(':');
  if (!Object.hasOwn(BODY, id)) return false;
  if (ctx.tape) ctx.tape.no('the chip of the page'); // tape.js
  try {
    if (gl && gl.isContextLost()) gl = null;
    if (gl === null && !start()) gl = false;
    const found = gl && programOf(id);
    if (!found) return false;
    const { width: w, height: h } = ctx.canvas;
    const scale = Math.min(1, (FINE[id] || 2160) / Math.min(w, h), gl.getParameter(gl.MAX_TEXTURE_SIZE) / Math.max(w, h));
    const [width, height] = [Math.max(1, Math.round(w * scale)), Math.max(1, Math.round(h * scale))];
    let from = ctx.canvas;
    if (scale < 1) {
      small ??= document.createElement('canvas').getContext('2d');
      Object.assign(small.canvas, { width, height });
      small.drawImage(from, 0, 0, width, height);
      from = small.canvas;
    }
    const { canvas } = gl;
    if (canvas.width !== width || canvas.height !== height) Object.assign(canvas, { width, height });
    gl.viewport(0, 0, width, height);
    gl.useProgram(found.program);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, from);
    const short = Math.min(width, height);
    gl.uniform2f(found.at.px, 1 / width, 1 / height);
    gl.uniform2f(found.at.r, width / short, height / short);
    gl.uniform1f(found.at.t, time % 600);
    gl.uniform1f(found.at.k, Number(choice) || 0);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    if (gl.getError()) return false;
    ctx.save();
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    ctx.filter = 'none';
    ctx.drawImage(canvas, 0, 0, w, h);
    ctx.restore();
    return true;
  } catch (error) { console.warn(error); return false; }
}
