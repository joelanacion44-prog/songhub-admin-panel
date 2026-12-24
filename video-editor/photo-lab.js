// The 106 effects of the photo editor that can lie over each other, on the graphics chip: doc.lab is a list of { id, power, k, color, at }.
// The same steps make the preview and the saved file. Without a graphics chip the picture stays as it is.
import { BODY as PRO, HEAD } from './pro-shader.js';

export const LAB_GROUPS = [['light', 'Liwanag'], ['colour', 'Kulay'], ['skin', 'Kutis'], ['lamp', 'Ilaw'], ['lens', 'Lente'], ['art', 'Sining'], ['old', 'Retro'], ['shape', 'Hugis']];
// In every body: c the colour here, y its light, q the place from the middle and d from the chosen place, both in short sides; p the strength, k the choice, u the chosen colour.
// o is the result. more: k: choices, u: a colour, at: a place that can be moved, own: the body uses p itself, and w is where the picture is taken from (al: how solid).
const LIST = [
  ['light', 'hdrpro', 'HDR na detalye', 'vec3 m=soft(v,.09),n=soft(v,.02);float e=(y-lum(m))*.9+(y-lum(n))*1.1;o=c*(1.+clamp(e,-.3,.35)*1.3);o+=(.42-lum(m))*.5*(1.-abs(y*2.-1.));o=mix(vec3(lum(o)),o,1.2);'],
  ['light', 'clarity', 'Lalim ng detalye', PRO.clarity], ['light', 'texture', 'Tekstura', 'o=c+(y-lum(soft(v,.006)))*1.6;'], ['light', 'dehaze', 'Alisin ang ulap at usok', PRO.dehaze], ['light', 'logfix', 'Buhayin ang maputla', PRO.logfix],
  ['light', 'backlight', 'Iligtas ang madilim na mukha', 'float f=1.-smoothstep(.12,.55,lum(soft(v,.1)));o=1.-pow(1.-c,vec3(1.+f*1.5));o=mix(vec3(lum(o)),o,1.+.25*f);'],
  ['light', 'nightboost', 'Paliwanagin ang gabi', 'vec3 s=bil(v,.008,70.);o=1.-pow(1.-s,vec3(2.1));o=mix(vec3(lum(o)),o,1.15);'],
  ['light', 'evenlight', 'Pantay na ilaw', 'o=c*clamp(.5/max(lum(soft(v,.4)),.08),.6,2.4);'],
  ['light', 'lowkey', 'Madilim na drama', 'o=pow(c,vec3(1.75))*(1.4-smoothstep(.1,.85,length(d))*1.2);o=mix(vec3(lum(o)),o,.8);', { at: [50, 42] }],
  ['light', 'flash', 'May flash', 'o=c*(.5+exp(-dot(d,d)*2.2)*1.15)+vec3(.02,.03,.05);o=curve(clamp(o,0.,1.),.5);', { at: [50, 45] }],

  ['colour', 'hollywood', 'Hollywood, ligtas ang kutis', PRO.hollywood], ['colour', 'sky', 'Mas asul na langit', PRO.sky], ['colour', 'darksky', 'Padilimin ang langit', PRO.darksky], ['colour', 'daynight', 'Araw gawing gabi', PRO.daynight],
  ['colour', 'olive', 'Halamang pang-pelikula', PRO.olive], ['colour', 'infrared', 'Infrared', PRO.infrared], ['colour', 'onecolour', 'Isang kulay lang ang itira', PRO.onecolour, { k: ['Asul', 'Berde', 'Dilaw', 'Rosas'] }],
  ['colour', 'swap', 'Palitan ang isang kulay', 'float a=k<.5?0.:k<1.5?.08:k<2.5?.15:k<3.5?.33:k<4.5?.6:.86;vec3 h=hsv(c);float m=near(h.x,a,.075)*smoothstep(.2,.38,h.y)*smoothstep(.1,.22,h.z);vec3 e=hsv(u);o=mix(c,rgb(vec3(e.x,clamp(h.y*mix(.25,1.15,e.y),0.,1.),clamp(h.z*mix(.5,1.1,e.z),0.,1.))),m);', { k: ['Pula', 'Kahel', 'Dilaw', 'Berde', 'Asul', 'Rosas'], u: '#2f9bff', power: 100 }],
  ['colour', 'autumn', 'Dahon ng taglagas', 'vec3 h=hsv(c);float m=near(h.x,.27,.17)*smoothstep(.1,.25,h.y);h.x=mix(.035,.115,clamp(h.z*.8+ns(q*14.)*.5-.2,0.,1.));h.y=min(1.,h.y*1.35);h.z=min(1.,h.z*1.12);o=mix(c,rgb(h),m);'],
  ['colour', 'snowland', 'Damong naging niyebe', 'vec3 h=hsv(c);float m=near(h.x,.25,.17)*smoothstep(.08,.22,h.y);o=mix(c,vec3(pow(y,.55))*vec3(.95,.99,1.08)+.1,m);o=mix(vec3(lum(o)),o,.75)*vec3(.95,1.,1.08);'],
  ['colour', 'golden', 'Golden hour', 'float f=exp(-length(d)*1.5);o=curve(c,.2)*vec3(1.12,.98,.76);o=1.-(1.-o)*(1.-f*vec3(1.,.62,.22)*.8);', { at: [82, 14] }],
  ['colour', 'bluehour', 'Blue hour', 'o=mix(vec3(y),c,.55)*vec3(.55,.74,1.15);o=mix(o,c*vec3(1.2,.95,.6),smoothstep(.62,.88,y)*smoothstep(.12,.35,hsv(c).y)*.8)+vec3(0.,.015,.05);'],
  ['colour', 'crossproc', 'Cross process', 'o=vec3(smoothstep(.05,.92,c.r),smoothstep(0.,.95,c.g),c.b*.72+.16);'],
  ['colour', 'technicolor', 'Technicolor', 'float e=(c.g+c.b)*.5;o=vec3(c.r,e,e);o=mix(vec3(lum(o)),o,1.45);o=curve(clamp(o,0.,1.),.3);'],
  ['colour', 'lomo', 'Lomo', 'o=curve(curve(c,.7),.3);o=mix(vec3(lum(o)),o,1.5);o*=1.08-smoothstep(.25,.8,length((v-.5)*1.25))*.85;o*=vec3(1.05,1.,.9);'],
  ['colour', 'cyanotype', 'Cyanotype', 'float e=smoothstep(.02,.95,y);o=mix(vec3(.02,.13,.32),vec3(.93,.97,.96),e);'],
  ['colour', 'bwfilter', 'Itim at puti, piling salamin', 'vec3 e=k<.5?vec3(1.1,.1,-.2):k<1.5?vec3(.6,.55,-.15):k<2.5?vec3(.05,1.05,-.1):vec3(-.15,.15,1.);o=curve(vec3(clamp(dot(c,e),0.,1.)),.3);', { k: ['Pula', 'Dilaw', 'Berde', 'Asul'], power: 100 }],
  ['colour', 'platinum', 'Platinum print', 'o=mix(vec3(.11,.09,.08),vec3(.97,.94,.88),curve(vec3(pow(y,.9)*.86+.07),.25).r);', { power: 100 }],
  ['colour', 'monoink', 'Isang tinta', 'o=mix(mix(u*.18,u,smoothstep(0.,.55,y)),vec3(1.),smoothstep(.5,1.,y));', { u: '#8f3bff', power: 100 }],
  ['colour', 'tritone', 'Tatlong kulay', 'o=y<.5?mix(vec3(.12,.05,.3),vec3(.93,.28,.36),y*2.):mix(vec3(.93,.28,.36),vec3(1.,.93,.7),y*2.-1.);'],
  ['colour', 'rosegold', 'Rose gold', 'o=mix(vec3(.2,.08,.1),vec3(1.,.86,.8),curve(vec3(y),.2));o=mix(o,c*vec3(1.1,.92,.9),.45);'],
  ['colour', 'cyberpunk', 'Cyberpunk', 'o=mix(vec3(.04,0.,.16),vec3(.05,.9,.95),smoothstep(.1,.75,y));o=mix(o,vec3(1.,.12,.7),smoothstep(.2,.8,c.r)*.6);o=mix(o,c,.35);o=curve(clamp(o,0.,1.),.5);'],

  ['skin', 'skinonly', 'Pakinisin ang kutis lang', PRO.skinonly],
  ['skin', 'porcelain', 'Porselanang kutis', 'o=mix(c,1.-pow(1.-bil(v,.018,60.),vec3(1.3)),skin(c));'],
  ['skin', 'skinmatte', 'Bawas kintab ng mukha', 'float m=skin(soft(v,.03))*smoothstep(.6,.88,y);o=mix(c,soft(v,.05)*.93,m*.9);', { power: 90 }],
  ['skin', 'redless', 'Bawas pamumula', 'float m=skin(c);vec3 h=hsv(c);h.x=mix(h.x,.075,m*.6);h.y*=1.-.3*m;o=mix(c,rgb(h),m);'],
  ['skin', 'tan', 'Kayumanggi sa araw', 'o=mix(c,pow(c,vec3(1.05,1.22,1.45))*vec3(1.,.93,.84),skin(c));'],
  ['skin', 'skinglow', 'Kutis na nagniningning', 'o=mix(c,1.-(1.-c)*(1.-soft(v,.03)*.38*vec3(1.,.92,.8)),skin(c));'],

  ['lamp', 'relight', 'Ilaw mula sa gilid', PRO.relight, { k: ['Kaliwa', 'Kanan', 'Itaas'] }], ['lamp', 'bloom', 'Bloom ng sinehan', PRO.bloom], ['lamp', 'halation', 'Halation ng film', PRO.halation], ['lamp', 'anamorphic', 'Guhit ng ilaw', PRO.anamorphic],
  ['lamp', 'blinds', 'Liwanag sa blinds', 'float a=fract((q.y+q.x*.28)*7.);float s=smoothstep(0.,.08,a)*(1.-smoothstep(.55,.63,a))*smoothstep(1.,.25,length(q));o=c*mix(vec3(.42,.42,.56),vec3(1.28,1.12,.85),s);'],
  ['lamp', 'windowlight', 'Ilaw ng bintana', 'vec2 e=d+vec2(d.y*.35,0.);vec2 b=abs(fract(e/vec2(.34,.4))-.5);float s=smoothstep(.47,.43,b.x)*smoothstep(.47,.43,b.y)*smoothstep(.35,.33,abs(e.x))*smoothstep(.41,.39,abs(e.y));o=c*mix(vec3(.45,.45,.58),vec3(1.35,1.15,.85),s);', { at: [50, 48] }],
  ['lamp', 'gel', 'Dalawang ilaw na neon', 'vec3 a=k<.5?vec3(1.,.16,.6):k<1.5?vec3(1.,.5,.12):vec3(.65,.2,1.),b=k<.5?vec3(.1,.45,1.):k<1.5?vec3(0.,.75,.8):vec3(.2,1.,.45);o=mix(a,b,smoothstep(-.35,.35,q.x))*(.12+y*1.15);o=mix(o,c,.25);o=1.-(1.-o)*(1.-vec3(y*y*.3));', { k: ['Rosas at asul', 'Kahel at teal', 'Lila at berde'] }],
  ['lamp', 'sunbeam', 'Sinag mula sa isang punto', 'vec3 s=vec3(0.);for(int i=0;i<32;i++){float f=float(i)/32.;vec3 e=S(mix(v,at,f*.85));s+=e*smoothstep(.55,1.,lum(e))*(1.-f*.5);}s/=14.;float a=atan(d.y,d.x);float l=exp(-length(d)*1.3)*(.55+.45*ns(vec2(a*9.,t)));o=1.-(1.-c)*(1.-clamp((s*.9+l*.75)*vec3(1.,.86,.6),0.,1.));', { at: [80, 8] }],
  ['lamp', 'flashlight', 'Flashlight sa dilim', 'float f=smoothstep(.42,.12,length(d))+.25*exp(-length(d)*3.);o=c*(.08+f*1.4)*vec3(1.05,1.,.86);', { at: [50, 45], power: 95 }],
  ['lamp', 'caustics', 'Ilaw ng tubig', 'vec2 e=q*5.;float s=0.;for(int i=1;i<5;i++){float f=float(i);e+=vec2(sin(e.y*1.3+t+f),cos(e.x*1.2-t*.7+f*1.7))*.7;s+=1./(.35+abs(sin(e.x+e.y*.6))*9.);}s=pow(s*.42,1.6);o=c*vec3(.62,.86,1.)+vec3(.5,.85,1.)*min(s,1.)*.6;'],
  ['lamp', 'treeshade', 'Anino ng mga dahon', 'float s=smoothstep(.42,.6,fb(q*5.+t*.3)+(fb(q*13.)-.5)*.35);o=c*mix(vec3(.4,.46,.5),vec3(1.22,1.12,.9),s);'],
  ['lamp', 'starfilter', 'Krus na kislap', 'vec3 s=vec3(0.);for(int i=-14;i<=14;i++){float f=float(i)/14.;vec2 e=vec2(f*abs(f)*.16);vec3 a=S(v+e/r),b=S(v+e*vec2(1.,-1.)/r);float z=1.-abs(f);s+=(a*smoothstep(.78,1.,lum(a))+b*smoothstep(.78,1.,lum(b)))*z*z;}o=c+s*.2;'],
  ['lamp', 'candle', 'Ilaw ng kandila', 'float f=1./(1.+dot(d,d)*7.);o=c*(.16+f*1.35)*vec3(1.2,.82,.46)+vec3(.25,.1,.02)*f*f;', { at: [50, 60] }],
  ['lamp', 'prismleak', 'Bahaghari ng prisma', 'float a=q.x*.8+q.y*.6+fb(q*1.5)*.25;float e=exp(-pow((a-.12)*3.4,2.));o=1.-(1.-c)*(1.-rgb(vec3(fract(a*1.6+.1),.75,1.))*e*.55);', { power: 85 }],
  ['lamp', 'stage', 'Ilaw ng entablado', 'vec3 s=vec3(0.);for(int i=0;i<3;i++){float f=float(i)-1.;vec2 e=q-vec2(f*.42,-r.y*.5-.1);float a=abs(atan(e.x+f*e.y*.45,e.y));s+=(i==0?vec3(1.,.2,.5):i==1?vec3(1.,.9,.6):vec3(.2,.6,1.))*smoothstep(.26,.04,a)*exp(-e.y*.6);}o=c*(.3+s*1.3)+s*.16;'],

  ['lens', 'bokehlens', 'Lente na f/1.4', 'float f=smoothstep(.16,.62,length(d))*.06*p;vec3 s=vec3(0.);float n=0.;for(int i=0;i<44;i++){float g=float(i)+.5,a=g*2.39996;vec3 e=S(v+vec2(cos(a),sin(a))*sqrt(g/44.)*f/r);float z=.2+pow(lum(e),4.)*5.;s+=e*z;n+=z;}o=s/n;', { at: [50, 42], own: true }],
  ['lens', 'swirlbokeh', 'Umiikot na bokeh', 'float f=smoothstep(.12,.8,length(d))*.17*p;vec3 s=vec3(0.);for(int i=0;i<24;i++){float a=(float(i)/23.-.5)*f*2.;s+=S(at+vec2(d.x*cos(a)-d.y*sin(a),d.x*sin(a)+d.y*cos(a))/r);}o=s/24.;', { at: [50, 45], own: true }],
  ['lens', 'motion', 'Mabilis na galaw', 'vec2 e=(k<.5?vec2(1.,0.):k<1.5?vec2(0.,1.):vec2(.7,-.7))*.09*p;vec3 s=vec3(0.);for(int i=0;i<28;i++)s+=S(v+e*(float(i)/27.-.5)*2./r);o=s/28.;', { k: ['Pahiga', 'Patayo', 'Pahilis'], own: true, power: 40 }],
  ['lens', 'spinblur', 'Umiikot na labo', 'vec3 s=vec3(0.);for(int i=0;i<30;i++){float a=(float(i)/29.-.5)*.5*p;s+=S(at+vec2(d.x*cos(a)-d.y*sin(a),d.x*sin(a)+d.y*cos(a))/r);}o=s/30.;', { at: [50, 50], own: true, power: 50 }],
  ['lens', 'orton', 'Orton glow', 'vec3 s=soft(v,.025);o=1.-(1.-c)*(1.-s);o=mix(c*.4+o*.6,o*o,.55);o=mix(vec3(lum(o)),o,1.25);'],
  ['lens', 'chroma', 'Kulay sa gilid ng lente', 'vec2 e=q*dot(q,q)*.16*p;o=vec3(Q(q+e).r,c.g,Q(q-e).b);', { own: true }],
  ['lens', 'barrel', 'Wide na lente', 'w=q*(1.+p*.7*dot(q,q))/(1.+p*.3)/r+.5;o=M(w);', { own: true }],
  ['lens', 'bulge', 'Paumbok', 'float l=length(d);w=at+d*(l<.42?pow(max(l,.001)/.42,p*.9):1.)/r;o=S(w);', { at: [50, 45], own: true, power: 60 }],
  ['lens', 'droplets', 'Patak sa salamin', 'vec2 g=q*9.,i=floor(g),f=fract(g)-.5-(vec2(rnd(i),rnd(i+9.))-.5)*.5;float z=rnd(i+3.),R=.12+.26*z,l=length(f*vec2(1.,.85)),m=smoothstep(R,R-.04,l)*step(.35,z);vec3 s=S(v-f*.34/r);s+=smoothstep(.5,.9,dot(normalize(f+.0001),vec2(-.6,-.8)))*smoothstep(R*.4,R,l)*.35;s*=1.-.35*smoothstep(R*.6,R,l);o=mix(soft(v,.018)*.92,s,m);', { power: 100 }],
  ['lens', 'fogglass', 'Mahamog na salamin', 'float m=smoothstep(.2,.36,length(d)+(fb(q*6.)-.5)*.2);o=mix(c,mix(soft(v,.05),vec3(.86,.9,.92),.42)+(rnd(v*700.)-.5)*.03,m);', { at: [50, 45], power: 100 }],

  ['art', 'watercolor', 'Watercolor', 'vec2 z=v+(vec2(fb(q*9.),fb(q*9.+7.))-.5)*.02/r;vec3 s=bil(z,.02,26.);s=mix(s,floor(s*7.+.5)/7.,.6);s=mix(vec3(lum(s)),s,1.3);s=1.-(1.-s)*.82;s*=1.-ed(z,.006)*.5;o=s+(fb(q*60.)-.5)*.12;vec2 e=min(v,1.-v)*r;o=mix(vec3(.98,.97,.93),o,smoothstep(0.,.05,min(e.x,e.y)+(fb(q*8.)-.5)*.06));', { power: 100 }],
  ['art', 'oilpaint', 'Pintang may hagod', 'vec2 z=v;vec3 s=vec3(0.);float n=0.;for(int i=0;i<18;i++){vec2 g=gr(z,.012);vec2 e=vec2(-g.y,g.x);float l=length(e),a=fb(q*1.6)*6.28;e=l>.04?e/l:vec2(cos(a),sin(a));z+=e*.0034/r;s+=S(z);n+=ns(z*r*150.);}s/=18.;n/=18.;o=mix(vec3(lum(s)),s,1.4)*(.55+.9*n);', { power: 100 }],
  ['art', 'pencil', 'Lapis na de-kulay', 'float n=ns(vec2((q.x+q.y)*190.,(q.x-q.y)*14.));o=mix(vec3(1.),c,clamp((1.-y)*1.3+.25,0.,1.)*(.45+.75*n));o=mix(o,c*.35,clamp(ed(v,.004)*1.4,0.,.8));', { power: 100 }],
  ['art', 'ink', 'Tinta at brush', 'float s=smoothstep(.36,.3,lum(bil(v,.008,30.))+(fb(q*30.)-.5)*.16),l=smoothstep(.16,.4,ed(v,.005)+(ns(q*50.)-.5)*.1);o=mix(vec3(.96,.94,.88),vec3(.07,.06,.09),max(s,l));', { power: 100 }],
  ['art', 'charcoal', 'Uling', 'float n=ns(vec2((q.x-q.y)*120.,(q.x+q.y)*22.))*.6+rnd(floor(q*420.))*.4,s=pow(1.-y,1.3)*.95+ed(v,.007)*.9;o=vec3(.93,.91,.87)*(1.-smoothstep(n*.75,n*.75+.55,s)*.9);', { power: 100 }],
  ['art', 'crosshatch', 'Cross-hatch', 'float s=1.;if(y<.8)s*=hl((q.x+q.y)*55.);if(y<.58)s*=hl((q.x-q.y)*55.);if(y<.36)s*=hl(q.x*80.);if(y<.18)s*=hl(q.y*80.);o=mix(vec3(.12,.1,.2),vec3(.97,.95,.9),s)*(1.-ed(v,.004)*.6);', { power: 100 }],
  ['art', 'stipple', 'Tuldok ng tinta', 'vec2 g=q*110.;float s=1.;for(int i=-1;i<2;i++)for(int j=-1;j<2;j++){vec2 e=floor(g)+vec2(float(i),float(j));vec2 z=e+.2+.6*vec2(rnd(e),rnd(e+5.));float R=(1.-lum(Q(z/110.)))*.74;s=min(s,smoothstep(R-.1,R+.1,length(g-z)));}o=mix(vec3(.08,.07,.12),vec3(.98,.96,.92),s);', { power: 100 }],
  ['art', 'cel', 'Cartoon', 'vec3 h=hsv(bil(v,.014,40.));h.z=(floor(h.z*4.)+smoothstep(.35,.65,fract(h.z*4.)))/4.;h.y=min(1.,h.y*1.35);o=rgb(h)*(1.-smoothstep(.22,.42,ed(v,.005)));', { power: 100 }],
  ['art', 'comicdots', 'Komiks na may tuldok', 'mat2 m=mat2(.7071,-.7071,.7071,.7071);vec2 g=m*q*75.,i=floor(g)+.5;float R=sqrt(1.-lum(Q(i*m/75.)))*.72;vec3 h=hsv(bil(v,.012,40.));h.y=min(1.,h.y*1.6)*smoothstep(.06,.2,h.z);h.z=h.z>.5?1.:h.z>.2?.55:.16;o=mix(mix(rgb(h),vec3(1.),.25),rgb(vec3(h.xy,h.z*.55)),1.-smoothstep(R-.1,R+.1,length(g-i)));o*=1.-smoothstep(.25,.45,ed(v,.006));', { power: 100 }],
  ['art', 'tiles', 'Mosaic na tile', 'vec2 g=q*34.,i=floor(g),f=fract(g);vec3 s=Q((i+.5)/34.)*(.88+.24*rnd(i))*(.85+.3*(1.-f.y));vec2 e=min(f,1.-f);o=mix(vec3(.6,.58,.55),s,smoothstep(.03,.09,min(e.x,e.y)));', { power: 100 }],
  ['art', 'lowpoly', 'Low poly', 'vec2 g=q*20.;g.x-=g.y*.5;vec2 i=floor(g),f=fract(g);float z=step(1.,f.x+f.y);vec2 e=i+mix(vec2(.333),vec2(.667),z);e.x+=e.y*.5;o=Q(e/20.)*(.88+.24*rnd(i+z*.5));', { power: 100 }],
  ['art', 'woodcut', 'Ukit sa kahoy', 'float l=sin((q.y+fb(q*2.5)*.35)*190.)*.5+.5;o=mix(vec3(.1,.07,.06),vec3(.93,.84,.68),smoothstep(-.06,.06,y*1.15-.12-l*.8));', { power: 100 }],
  ['art', 'banknote', 'Ukit ng pera', 'float l=sin((q.y+sin(q.x*7.)*.03+y*.035)*330.)*.5+.5,m=sin((q.x+sin(q.y*8.)*.03)*330.)*.5+.5,s=smoothstep(-.1,.1,y*1.2-l*.9),z=smoothstep(-.1,.1,y*2.1-m);o=mix(vec3(.06,.26,.2),vec3(.9,.95,.84),s*mix(z,1.,step(.4,y)));', { power: 100 }],
  ['art', 'chalk', 'Tisa sa pisara', 'float n=.55+.6*rnd(floor(q*380.));o=vec3(.1,.2,.17)+(fb(q*4.)-.5)*.06+mix(vec3(.95),c*1.3,.55)*smoothstep(.12,.5,ed(v,.006))*n+smoothstep(.72,1.,y)*.35*n;', { power: 100 }],
  ['art', 'blueprint', 'Blueprint', 'vec2 f=abs(fract(q*14.)-.5);float l=smoothstep(.48,.5,max(f.x,f.y))*.22;f=abs(fract(q*2.8)-.5);l+=smoothstep(.494,.5,max(f.x,f.y))*.3;o=vec3(.05,.22,.52)+l*.6+smoothstep(.1,.38,ed(v,.004))*vec3(.85,.95,1.)+(fb(q*5.)-.5)*.05;', { power: 100 }],
  ['art', 'papercut', 'Patong-patong na papel', 'float a=lum(soft(v,.012)),b=lum(soft(v-vec2(.012,.016)/r,.02));o=vec3(.16,.08,.3);for(int i=0;i<5;i++){float f=float(i)*.17+.1,on=smoothstep(f-.01,f+.01,a),sh=smoothstep(f-.05,f+.03,b);o=mix(o*mix(1.,.6,sh),mix(vec3(.4,.13,.55),vec3(1.,.84,.5),f*1.2),on);}', { power: 100 }],
  ['art', 'riso', 'Risograph', 'float a=1.-lum(S(v+vec2(.006)/r)),b=1.-S(v-vec2(.005,.003)/r).r,n=rnd(floor(q*480.));a=smoothstep(n*.5,n*.5+.5,a*1.1);b=smoothstep(n*.45,n*.45+.5,b);o=vec3(.97,.95,.9)*mix(vec3(1.),vec3(1.,.36,.4),b)*mix(vec3(1.),vec3(.1,.35,.75),a*.85);', { power: 100 }],
  ['art', 'crayon', 'Krayola', 'float n=ns(q*vec2(230.,60.)+fb(q*6.)*20.);vec3 s=bil(v+(vec2(ns(q*70.),ns(q*70.+9.))-.5)*.008/r,.01,30.);s=floor(s*5.+.5)/5.;o=mix(vec3(1.,.99,.95),s,smoothstep(.12,.5,n+(.5-y)*.45));', { power: 100 }],
  ['art', 'pointillism', 'Pintang tuldok-tuldok', 'o=vec3(.95,.93,.88);vec2 g=q*46.;for(int i=-1;i<2;i++)for(int j=-1;j<2;j++){vec2 e=floor(g)+vec2(float(i),float(j));vec2 z=e+vec2(rnd(e),rnd(e+5.));vec3 s=Q(z/46.);s=mix(vec3(lum(s)),s,1.5)*(.82+.4*rnd(e+2.));o=mix(o,s,smoothstep(.64,.56,length(g-z)));}', { power: 100 }],
  ['art', 'goldleaf', 'Gintong dahon', 'float n=fb(q*7.);vec3 g=mix(vec3(.45,.27,.06),vec3(1.,.86,.48),smoothstep(.2,.9,fb(q*22.)*.7+y*.5));o=mix(vec3(.05,.05,.07),g,smoothstep(.34,.41,y+(n-.5)*.3))*(1.-ed(v,.005)*.4);', { power: 100 }],
  ['art', 'marble', 'Estatwang marmol', 'vec2 g=gr(v,.006);float n=fb(q*4.+fb(q*8.)*1.6);o=vec3(.97,.95,.93)*clamp(y*.5+.42+(g.x+g.y)*.9,0.,1.08)-smoothstep(.035,0.,abs(n-.5))*.22;', { power: 100 }],
  ['art', 'sand', 'Guhit sa buhangin', 'vec2 g=gr(v,.006);o=mix(vec3(.5,.34,.2),vec3(.96,.82,.6),clamp(smoothstep(.15,.85,y)*.7+.2+(g.x-g.y)*.9,0.,1.))*(.84+.3*rnd(floor(q*430.)));', { power: 100 }],

  ['old', 'crt', 'Monitor na CRT', 'vec2 e=q*(1.+dot(q,q)*.12)/r+.5,g=q*min(150.,1./(px.y*r.y)/6.);float m=mod(floor(g.x*3.),3.);vec3 h=vec3(m<.5?1.:0.,m>.5&&m<1.5?1.:0.,m>1.5?1.:0.);o=S(e)*(.5+h*1.1)*(.75+.25*sin(g.y*6.283))*1.35;if(e.x<0.||e.x>1.||e.y<0.||e.y>1.)o=vec3(0.);', { power: 100 }],
  ['old', 'dither', 'Dalawang kulay na pixel', 'vec2 g=floor(q*130.);o=mix(vec3(.07,.05,.12),u,step(bay(g),lum(Q((g+.5)/130.))*.95));', { u: '#ffe9b8', power: 100 }],
  ['old', 'oldpc', 'Lumang computer', 'vec2 g=floor(q*84.);vec3 b=Q((g+.5)/84.)+(bay(g)-.5)*.24;float n=9.;for(int i=0;i<12;i++){vec3 e=pal(i);float l=dot(b-e,b-e);if(l<n){n=l;o=e;}}', { power: 100 }],
  ['old', 'pixelsort', 'Umaagos na pixel', 'float a=floor(q.x*170.),h=mix(.95,.3,p)+.2*rnd(vec2(a,1.));vec2 z=v;o=c;for(int i=0;i<48;i++){z.y-=.008/r.y;vec3 e=S(z);if(z.y<0.||lum(e)<h)break;o=e;}', { own: true }],
  ['old', 'databend', 'Sirang file', 'float b=floor(v.y*r.y*16.);w=v;if(rnd(vec2(b,floor(t*3.)))>.55)w.x+=(rnd(vec2(b,5.))-.5)*.3*p;vec2 g=floor(q*vec2(14.,26.));if(rnd(g+floor(t))>.9)w+=(vec2(rnd(g+1.),rnd(g+2.))-.5)*.35*p;o=vec3(M(w+vec2(.012*p,0.)).r,M(w).g,M(w-vec2(.012*p,0.)).b);if(rnd(g+9.)>.965)o=1.-o.gbr;', { own: true }],
  ['old', 'photocopy', 'Photocopy', 'float s=smoothstep(-.05,.02,y-lum(soft(v,.02))*.94+.02)*smoothstep(.1,.3,y);o=vec3(mix(s,step(rnd(floor(q*600.)),s),.35))*.97;o*=1.-step(.9985,rnd(floor(q*260.)));', { power: 100 }],
  ['old', 'disposable', 'Disposable camera', 'o=mix(c,soft(v,.006),.5)*(1.22-smoothstep(.1,.85,length(q))*.75);o=curve(clamp(o,0.,1.),.45)+vec3(0.,.025,.015)*(1.-y)+(rnd(floor(q*520.))-.5)*.09;o*=vec3(1.05,1.,.91);', { power: 100 }],
  ['old', 'cracks', 'Bitak ng lumang litrato', 'float s=min(smoothstep(0.,.012,abs(fb(q*3.+2.)-.5)),smoothstep(0.,.014,abs(fb(q*7.)-.5))+.35);o=mix(vec3(y),c,.25)*vec3(1.02,.88,.66)*.92+.06;o=mix(o,o*vec3(.72,.55,.36),smoothstep(.5,.72,fb(q*2.+9.))*.6);o=mix(vec3(.95,.91,.82),o,s);', { power: 100 }],
  ['old', 'ledwall', 'LED na pader', 'vec2 g=q*70.;vec3 s=Q((floor(g)+.5)/70.);o=s*1.5*smoothstep(.48,.28,length(fract(g)-.5))+s*.1;', { power: 100 }],
  ['old', 'vaporwave', 'Vaporwave', 'o=mix(vec3(.16,.04,.42),vec3(1.,.42,.78),smoothstep(.05,.6,y));o=mix(o,vec3(.45,.95,1.),smoothstep(.55,1.,y));o=mix(o,c,.25)-step(.5,fract(q.y*70.))*.05;', { power: 100 }],
  ['old', 'folds', 'Tinuping papel', 'vec2 f=fract(v*3.),i=mod(floor(v*3.),2.)*2.-1.,l=(f-.5)*i;o=c*(1.+l.x*.18+l.y*.15);vec2 m=min(f,1.-f)/3.*r;if(v.x<.17||v.x>.83)m.x=9.;if(v.y<.17||v.y>.83)m.y=9.;o=mix(o,vec3(.96,.94,.9),smoothstep(.006,0.,min(m.x,m.y)+(ns(q*60.)-.5)*.006)*.75);', { power: 100 }],
  ['old', 'filmburn', 'Sunog na film', 'float e=smoothstep(.1,.75,(v.x-.62)*1.6+fb(q*2.2+t)*.7);vec3 b=mix(vec3(.9,.12,.02),vec3(1.,.9,.5),smoothstep(.35,.9,e));o=1.-(1.-c)*(1.-b*e);o=mix(o,vec3(1.),smoothstep(.85,1.,e));', { power: 100 }],

  ['shape', 'cylinder', 'Nakabalot sa lata', 'float e=(v.x*2.-1.)/mix(1.,.62,p),z=sqrt(max(0.,1.-e*e));w=vec2(asin(clamp(e,-1.,1.))/3.14159+.5,v.y-(1.-z)*.1*p);o=S(w)*(.4+.7*z);al=abs(e)<1.&&w.y>0.?A(w):0.;', { own: true }],
  ['shape', 'pagecurl', 'Naiangat na sulok', 'vec2 n=normalize(vec2(-1.,-.8));float R=.1,f=.2+.5*p,x=dot((v-1.)*r,n)-f;o=c;al=A(v);float bk=0.,s=-1.;if(x>=0.)s=3.14159*R+x;else if(x>-R)s=R*(3.14159-asin(-x/R));vec2 g=v+n*(f-s-(f+x))/r;if(s>0.&&g.x<1.&&g.y<1.&&g.x>0.&&g.y>0.){o=mix(S(g),vec3(.95,.94,.92),.82)*(.72+.3*clamp((x+R)/(R*2.),0.,1.));bk=1.;al=1.;}else if(x<0.){s=x>-R?R*asin(-x/R):-1.;g=v+n*(-s-x)/r;if(s>=0.&&g.x<=1.&&g.y<=1.){o=S(g)*(1.-.35*smoothstep(0.,R,-x));}else{o=vec3(.9,.89,.93)*(.72+.28*smoothstep(-R,-R-.16,x));al=1.;}}else{o*=1.-.4*exp(-max(0.,x-max(0.,f-3.14159*R))*16.)*step(0.,x);}', { own: true, power: 45 }],
  ['shape', 'shatter', 'Basag na salamin', 'vec2 g=q*5.,b=vec2(0.);float a=9.,e=9.;for(int i=-1;i<2;i++)for(int j=-1;j<2;j++){vec2 z=floor(g)+vec2(float(i),float(j));z+=vec2(rnd(z),rnd(z+5.));float l=length(g-z);if(l<a){e=a;a=l;b=z;}else e=min(e,l);}w=v+(vec2(rnd(b),rnd(b+3.))-.5)*.2*p/r;o=M(w)*(.85+.3*rnd(b+1.));o=mix(vec3(1.),o,smoothstep(0.,.04,e-a));', { own: true, power: 60 }],
  ['shape', 'flyeye', 'Mata ng langaw', 'vec2 g=q*mix(16.,5.,p),s=vec2(1.,1.732),a=mod(g,s)-s*.5,b=mod(g-s*.5,s)-s*.5,f=dot(a,a)<dot(b,b)?a:b;float z=mix(16.,5.,p);w=(g-f+f*2.4)/z/r+.5;o=M(w);vec2 e=abs(f);o*=.35+.65*smoothstep(.5,.42,max(e.x,dot(e,vec2(.5,.866))));', { own: true }],
  ['shape', 'waterline', 'Kalahati sa tubig', 'float h=at.y+sin(q.x*9.+t)*.012+sin(q.x*23.-t)*.005;if(v.y>h)o=soft(v+vec2(sin(v.y*40.+t)*.008,0.),.006)*vec3(.4,.78,.92)*(1.15-(v.y-h)*1.1)+vec3(0.,.04,.08);else o=c;o+=smoothstep(.008,0.,abs(v.y-h))*.5;', { at: [50, 58], power: 100 }],
  ['shape', 'smear', 'Hinilang gilid', 'w=v;if(v.x>at.x)w.x=mix(v.x,at.x,smoothstep(0.,.04,p));o=S(w);', { at: [64, 50], own: true, power: 100 }],
  ['shape', 'blocks', 'Nakaumbok na kahon', 'float z=mix(46.,12.,p);vec2 g=q*z,f=fract(g);vec3 s=Q((floor(g)+.5)/z);float e=.12+.1*lum(s);o=s*(f.y<e?1.35:f.y>1.-e?.55:f.x<e?1.15:f.x>1.-e?.7:1.);', { own: true, power: 60 }],
  ['shape', 'accordion', 'Akordiyon', 'float f=fract(v.x*8.),s=mod(floor(v.x*8.),2.);w=vec2(v.x,v.y*(1.+.12*p)-.06*p+((s<.5?f:1.-f)-.5)*.1*p);o=S(w)*(s<.5?1.08-.3*f:.66+.3*f);al=w.y>0.&&w.y<1.?A(w):0.;', { own: true }],
  ['shape', 'blackhole', 'Black hole', 'float l=length(d),R=.16*p+.03;w=at+d*(1.-R*R/max(l*l,.0004))/r;o=M(w)*smoothstep(R*.72,R*.9,l)+vec3(1.,.6,.25)*exp(-pow((l-R*1.05)*28.,2.))*.9*(.5+.5*sin(atan(d.y,d.x)+1.));', { at: [50, 45], own: true, power: 50 }],
];
export const LAB = LIST.map(([group, id, name, , more = {}]) => ({ group, id, name, power: 80, ...more }));
const BODY = Object.fromEntries(LIST.map(([, id, , body, more]) => [id, { body, own: Boolean(more?.own) }]));
// The white balance has no button of its own here: one of the tools finds its colour.
BODY.balance = { body: 'o=c*u*1.6;', own: false };
export const LAB_NAME = (id) => LAB.find((l) => l.id === id)?.name || 'Pantay na puti';
export const labStep = (id) => { const { power, k, u, at } = LAB.find((l) => l.id === id); return { id, power, k: 0, ...(k && { k: 0 }), ...(u && { color: u }), ...(at && { at }) }; };

const MORE = `uniform float p;uniform vec2 at;uniform vec3 u;
float A(vec2 z){return texture2D(tex,clamp(z,.001,.999)).a;}
float ns(vec2 z){vec2 i=floor(z),f=fract(z);f=f*f*(3.-2.*f);return mix(mix(rnd(i),rnd(i+vec2(1.,0.)),f.x),mix(rnd(i+vec2(0.,1.)),rnd(i+1.),f.x),f.y);}
float fb(vec2 z){float s=0.,a=.5;for(int i=0;i<4;i++){s+=ns(z)*a;z=z*2.03+17.;a*=.5;}return s/.9375;}
vec2 gr(vec2 z,float s){vec2 e=vec2(s,0.)/r,g=vec2(0.,s)/r;return vec2(lum(S(z+e))-lum(S(z-e)),lum(S(z+g))-lum(S(z-g)));}
float ed(vec2 z,float s){return length(gr(z,s))*1.4;}
float hl(float x){return smoothstep(.15,.45,abs(fract(x)-.5)*2.);}
float b2(vec2 a){a=floor(a);return fract(a.x*.5+a.y*a.y*.75);}
float bay(vec2 a){return b2(a*.5)*.25+b2(a)+.03;}
vec3 bil(vec2 z,float far,float keep){vec3 m=S(z),s=m;float n=1.;for(int i=0;i<24;i++){float f=float(i)+.5,a=f*2.39996;vec3 e=S(z+vec2(cos(a),sin(a))*sqrt(f/24.)*far/r);float w=exp(-dot(e-m,e-m)*keep);s+=e*w;n+=w;}return s/n;}
vec3 pal(int i){return i==0?vec3(0.):i==1?vec3(1.):i==2?vec3(.53,.2,.18):i==3?vec3(.45,.75,.78):i==4?vec3(.55,.25,.6):i==5?vec3(.35,.65,.3):i==6?vec3(.22,.18,.55):i==7?vec3(.86,.88,.5):i==8?vec3(.6,.4,.18):i==9?vec3(.76,.46,.42):i==10?vec3(.42,.42,.42):vec3(.62,.62,.62);}
`;
const VERTEX = 'attribute vec2 p;varying vec2 v;void main(){v=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}';
let gl = null;
const programs = new Map();
function start() {
  gl = document.createElement('canvas').getContext('webgl', { alpha: true, premultipliedAlpha: true, preserveDrawingBuffer: true });
  if (!gl) return false;
  programs.clear();
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  for (const [key, value] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, key, value);
  return true;
}
function programOf(id) {
  if (programs.has(id)) return programs.get(id);
  const { body, own } = BODY[id];
  const text = `${HEAD}${MORE}void main(){vec3 o=vec3(0.),c=S(v);float y=lum(c),al=-1.;vec2 q=(v-.5)*r,d=(v-at)*r,w=v;{${body}}o=clamp(o,0.,1.);${own ? '' : 'o=mix(c,o,p);'}if(al<0.)al=A(w);gl_FragColor=vec4(o*al,al);}`;
  const program = gl.createProgram();
  for (const [kind, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, text]]) { const s = gl.createShader(kind); gl.shaderSource(s, source); gl.compileShader(s); gl.attachShader(program, s); }
  gl.bindAttribLocation(program, 0, 'p');
  gl.linkProgram(program);
  const good = gl.getProgramParameter(program, gl.LINK_STATUS);
  if (!good && !gl.isContextLost()) console.warn('lab', id, gl.getAttachedShaders(program).map((s) => gl.getShaderInfoLog(s)).join(' '));
  programs.set(id, good ? { program, set: Object.fromEntries(['px', 'r', 't', 'k', 'p', 'at', 'u'].map((n) => [n, gl.getUniformLocation(program, n)])) } : null);
  return programs.get(id);
}
let small = null;
function drawOne(ctx, step, time, most) {
  if (!Object.hasOwn(BODY, step.id) || !(step.power > 0)) return;
  if (gl && gl.isContextLost()) gl = null;
  if (gl === null && !start()) gl = false;
  const found = gl && programOf(step.id);
  if (!found) return;
  const { width: w, height: h } = ctx.canvas;
  const scale = Math.min(1, Math.min(most, gl.getParameter(gl.MAX_TEXTURE_SIZE)) / Math.max(w, h));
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
  const { set } = found;
  gl.uniform2f(set.px, 1 / width, 1 / height);
  gl.uniform2f(set.r, width / short, height / short);
  gl.uniform1f(set.t, time);
  gl.uniform1f(set.k, step.k || 0);
  gl.uniform1f(set.p, Math.min(1, step.power / 100));
  gl.uniform2f(set.at, (step.at?.[0] ?? 50) / 100, (step.at?.[1] ?? 50) / 100);
  gl.uniform3f(set.u, ...[1, 3, 5].map((i) => parseInt((step.color || '#ffffff').slice(i, i + 2), 16) / 255));
  // A large picture goes in strips, so that the chip of a phone never works too long at once.
  gl.enable(gl.SCISSOR_TEST);
  const high = width * height > 3e6 ? 384 : height;
  for (let top = 0; top < height; top += high) { gl.scissor(0, top, width, high); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); if (high < height) gl.flush(); }
  gl.disable(gl.SCISSOR_TEST);
  if (gl.getError()) return;
  ctx.save();
  Object.assign(ctx, { globalAlpha: 1, globalCompositeOperation: 'copy', filter: 'none' });
  ctx.drawImage(canvas, 0, 0, w, h);
  ctx.restore();
}
// most: the longest side that is worked on; a video needs less than a photo.
export function drawLab(ctx, steps, time, most = 8192) {
  for (const step of steps || []) { try { drawOne(ctx, step, time, most); } catch (error) { console.warn('lab', step.id, error); } }
}
