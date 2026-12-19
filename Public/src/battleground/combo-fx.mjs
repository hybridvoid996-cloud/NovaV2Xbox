// What Wombo Combo is drawn with (combo.mjs decides when):
//   Back      the painted backdrop of every shot: the red room, the side-on sky, the star tunnel, the black hole, the white burst
//   Sprites   everything flat that's drawn by hand in the film and in the arena: crystal shards, spikes, lightning, gleams, flames
//   Streaks   light rushing past in real perspective: long lines, soft dashes and little stars, all out of one point
//   Lens      what the camera does to it: glow, blur along the way it's moving, a bit of contrast
//   Zig       the line of pink light that cuts across the picture        White   a sheet of white to fade through
// One draw call each, nothing made while it plays.
import * as THREE from '/vendor/three/three.module.min.js';
import { SKY } from './shade-fx.mjs?v=1';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const PM = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, side: THREE.DoubleSide };
const SCREEN = new THREE.PlaneGeometry(2, 2), FLAT = 'uniform float asp;varying vec2 q;void main(){q=vec2(position.x*asp,position.y);gl_Position=vec4(position.xy,0.,1.);}';

// q = the screen, y from -1 to 1. c = the point everything rushes out of. part: 0 red room, 1 side-on, 2 star tunnel, 3 black hole, 4 white burst
export class Back {
  constructor(low) {
    this.u = { t: { value: 0 }, asp: { value: 1.78 }, part: { value: 0 }, u: { value: 0 }, dark: { value: 0 }, big: { value: 1 }, tilt: { value: 0 }, c: { value: new THREE.Vector2() } };
    this.m = new THREE.Mesh(SCREEN, new THREE.ShaderMaterial({ uniforms: this.u, depthTest: false, depthWrite: false, vertexShader: FLAT, fragmentShader: 'varying vec2 q;uniform float part,u,dark,big,tilt;uniform vec2 c;' + SKY(low) + `
  mat2 R(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
  void main(){vec2 s=R(tilt)*q,p=s-c;float r=length(p)+.001,th=atan(p.y,p.x);vec3 o;
  if(part<.5){            // red and violet and nearly dark, thin black strokes closing in, fog along the floor
    float n=f2(s*vec2(.9,1.4)+vec2(t*.25,-t*.12));o=mix(vec3(.2,.03,.3),vec3(.36,.0,.045),smoothstep(-1.1,.6,s.x+.5*(n-.5)));o*=.45+.95*n;o*=1.-.45*smoothstep(.6,1.9,length(s));o+=vec3(.05,.1,.75)*exp(-dot(p,p)*2.2)*u*(.5+n);
    float a=th/6.28318*150.,i=floor(a),h=h2(vec2(i,floor(t*16.))),f=abs(fract(a)-.5);o*=1.-.75*smoothstep(.5*h,.05,f)*step(.62,h)*smoothstep(.55+.6*h,1.5,r);
    float fg=f2(vec2(s.x*1.1-t*.55,s.y*2.+t*.12)),g=f2(vec2(s.x*2.9+t*.45,s.y*3.6-t*.3)),k=smoothstep(-.05,-1.15,s.y+.95*(fg-.5));o=mix(o,vec3(.37,.34,.39)*(.25+.9*fg+.5*g),k*.92);
  }else if(part<1.5){     // going past sideways, so fast the clouds are lines
    float a=n2(vec2(s.x*.4-t*6.,s.y*3.6+s.x*.3)),b=n2(vec2(s.x*.8-t*13.,(s.y+s.x*.06)*26.)),d=f2(vec2(s.x*.7-t*2.6,s.y*1.5+s.x*.2));o=mix(vec3(.3,.43,.45),vec3(.76,.84,.83),smoothstep(.25,.85,a*.45+d*.62));o=mix(o,vec3(.93,.98,.97),smoothstep(.84,.98,b)*.7);
    o=mix(o,vec3(.1,.22,.26),smoothstep(.1,1.7,s.x-s.y*.5+.5*d)*.6);float w=smoothstep(.25,-.9,s.y+.6*(d-.5));o=mix(o,vec3(.76,.56,.52)*(.5+.8*d),w*.62*(.65+.35*u));o+=vec3(1.,.42,.15)*exp(-dot(p*vec2(.7,1.),p)*1.1)*.28*u;o*=1.-.3*smoothstep(.8,2.,length(s));
  }else if(part<2.5){     // out in the stars. dark = how far from the blue
    float n=f2(p*1.1-t*.06),g=f2(p*2.6+vec2(0.,t*.09));vec3 day=mix(vec3(.66,.86,1.),vec3(.17,.34,.64),smoothstep(0.,1.6,r+.8*(n-.5))),nig=mix(vec3(.2,.33,.62),vec3(.025,.04,.1),smoothstep(0.,1.4,r+.7*(n-.5)));
    o=mix(day,nig,dark);o+=vec3(.12,.2,.34)*smoothstep(.45,.85,g)*smoothstep(1.7,.2,r)*(1.-.5*dark);o+=vec3(.55,.82,1.)*(exp(-r*r*5.)*mix(.75,.4,dark)+exp(-r*7.)*.3);
  }else if(part<3.5){     // a tunnel of soft rings, and the hole at the end of it
    float sw=f2(vec2(th*1.6+log(r)*2.,log(r)*3.+t*.5)),rg=.5+.5*sin(log(r)*15.+5.*sw+t*.8);o=mix(vec3(.62,.57,.95),vec3(.3,.25,.56),smoothstep(.0,1.9,r+.4*(sw-.5)));o+=vec3(.2,.17,.3)*(rg-.4)*smoothstep(.2,.8,r)*smoothstep(2.1,.9,r)*.55;o=mix(o,vec3(.35,.55,.85),.4*smoothstep(.7,.1,r));o*=1.-.5*dark*smoothstep(.15,1.3,r);
    float H=big,k=r/H,tu=f2(vec2(k*2.4-t*.5,th*1.6+t*1.8)),hot=u;float fl=exp(-abs(p.y)/H*(3.2+abs(p.x/H)*.9))*smoothstep(4.4,.8,abs(p.x)/H);o=mix(o,vec3(.98,.68,.46),fl*.85);
    o+=vec3(1.,.72,.45)*exp(-max(k-1.35,0.)*3.)*.28;float ri=smoothstep(.64,.82,k)*smoothstep(1.6,1.38,k),sh=1.-abs(k-1.08)/.5;vec3 cr=mix(vec3(.9,.6,.42),vec3(1.,.93,.82),smoothstep(.1,.95,sh+.5*(tu-.5))),fi=mix(vec3(.95,.45,.04),vec3(1.,.95,.5),smoothstep(.35,.75,tu+.2*sh));o=mix(o,mix(cr,fi,hot*smoothstep(1.5,1.1,k)),ri);
    if(k<.86){float y=p.y/H;vec3 in1=mix(vec3(.015,.005,.05),vec3(.46,.2,.85),smoothstep(.42,.8,k+.16*(tu-.5)));in1=mix(in1,vec3(.95,.7,.55),smoothstep(.13,.02,abs(y+.08))*.9);in1=mix(in1,vec3(.6,.42,.8)*(.6+.5*tu),step(y,-.1)*.75);in1+=vec3(.9,.75,1.)*smoothstep(.07,.0,abs(k-.68))*.4;o=mix(in1,o,smoothstep(.72,.86,k));}
  }else{                  // everything goes white: a star with four long arms, pink all round it
    float n=f2(p*1.2-t*.15);o=mix(vec3(.3,.06,.2),vec3(.03,.06,.15),smoothstep(.3,1.4,r+.5*(n-.5)));
    vec2 a=abs(p)+.0005;float e=pow(a.x/(1.9*big),.62)+pow(a.y/(1.5*big),.62)+(f2(p*1.5-normalize(p)*t*1.2)-.5)*.22;vec3 gl=vec3(1.,.16,.4)*exp(-max(e-.82,0.)*3.4)+vec3(1.,.5,.72)*exp(-max(e-.8,0.)*9.);o=1.-(1.-o)*(1.-min(gl,1.));o=mix(o,vec3(1.,.985,.99),smoothstep(.95,.74,e));
  }
  gl_FragColor=vec4(o,1.);}` })); this.m.frustumCulled = false; this.m.renderOrder = -50;
  }
}

const FAR = 70;
export class Streaks {
  constructor(low) {
    const n = low ? 300 : 640, q = new THREE.PlaneGeometry(1, 1), g = new THREE.InstancedBufferGeometry(), a = new Float32Array(n * 4), b = new Float32Array(n * 4), r = Math.random; g.index = q.index; g.setAttribute('position', q.attributes.position); let th = 0, left = 0;
    for (let i = 0; i < n; i++) { const kind = i < n * 0.56 ? 0 : i < n * 0.84 ? 1 : 2; if (left-- <= 0) { th = r() * Math.PI * 2; left = kind ? 0 : r() < 0.4 ? 3 + r() * 4 | 0 : 0; } else th += 0.02 + r() * 0.03; a.set([th, 1.1 + 11 * r() ** 0.8, r(), r()], i * 4); b.set([r(), r(), kind, left > 0 || (kind === 0 && r() < 0.2) ? 0.5 : r()], i * 4); }
    g.setAttribute('a', new THREE.InstancedBufferAttribute(a, 4)); g.setAttribute('b', new THREE.InstancedBufferAttribute(b, 4)); g.instanceCount = n;
    this.u = { asp: { value: 1.78 }, d: { value: 0 }, c: { value: new THREE.Vector2() }, hot: { value: 0 }, k: { value: 1 }, len: { value: 1 }, roll: { value: 0 }, t: { value: 0 }, wid: { value: 1 }, hole: { value: 0.02 } };      // not see-through as far as three knows, so it comes before the bodies and not over them
    this.m = new THREE.Mesh(g, new THREE.ShaderMaterial({ ...PM, transparent: false, depthTest: false, uniforms: this.u, vertexShader: `attribute vec4 a,b;varying vec2 Q;uniform float asp,d,len,roll,t,hot,wid;uniform vec2 c;varying vec2 U;varying vec4 C;varying float K;
  void main(){float L=${FAR}.,z=L*pow(fract(a.z-d*(.7+.6*a.w)/L),1.75),th=a.x+roll,R=a.y;vec2 D=vec2(cos(th),sin(th)),N=vec2(-D.y,D.x),P;K=b.z;U=position.xy*2.;float h=b.w,al=smoothstep(L,L*.5,z)*smoothstep(.2,2.5,z);
    if(K<1.5){float z0=max(z,.5),z1=z+len*(K<.5?3.+26.*b.x*b.x:.3+.1*z*b.x),e=position.x+.5,W=K<.5?.028+.13*pow(b.y,4.):.07+.13*b.y*b.y;P=c+D*R*1.35/mix(z1,z0,e);P=c+D*mix(R*1.35/z1,R*1.35/z0,e)+N*position.y*2.*clamp(W*wid*1.35/mix(z1,z0,e),.0034,.09);}
    else{float s=clamp(2.3*(.25+b.x)/z,.018,.17)*(.75+.25*sin(t*9.+a.x*7.));P=c+D*R*1.35/z+position.xy*2.*s;}
    vec3 co=hot>.5?(h<.27?vec3(1.,.2,.42):h<.4?vec3(1.,.75,.85):h<.66?vec3(.35,1.,.75):h<.84?vec3(.3,.65,1.):vec3(.2,.35,1.)):(h<.18?vec3(.8,.92,1.):h<.34?vec3(1.,.78,.36):h<.6?vec3(.36,1.,.82):h<.76?vec3(.4,.78,1.):h<.88?vec3(1.,.36,.78):vec3(.6,.36,1.));C=vec4(co,al);Q=P-c;gl_Position=vec4(P.x/asp,P.y,0.,1.);}`,
      fragmentShader: `uniform float k,hole;varying vec2 Q;varying vec2 U;varying vec4 C;varying float K;void main(){float y=abs(U.y),i,w;if(K<.5){i=pow(1.-y,1.4)*smoothstep(-1.,-.3,U.x)*smoothstep(1.,.75,U.x);w=pow(1.-y,2.6);}else if(K<1.5){float r=length(U);i=pow(max(1.-r,0.),1.3);w=smoothstep(.6,.1,r)*.8;}else{vec2 a=abs(U);float e=pow(a.x,.5)+pow(a.y,.5);i=smoothstep(1.02,.55,e)+exp(-length(U)*5.)*.4*smoothstep(1.,.7,length(U));w=smoothstep(.9,.5,e);}
  i=min(i*1.25,1.)*C.a*k*smoothstep(hole,hole*1.7,length(Q));gl_FragColor=vec4(mix(C.rgb,vec3(1.),w*.8)*i,i*.35);}` })); this.m.frustumCulled = false; this.m.renderOrder = -40;
  }
}

// the whole picture once more, the way a film camera would have it
const TO = (n) => new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false, generateMipmaps: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
export class Lens {
  constructor(low) {
    this.low = low; this.s = new THREE.Scene(); this.cam = new THREE.Camera(); this.sz = new THREE.Vector2(); this.o = new THREE.Vector3(); this.q = new THREE.Mesh(SCREEN, null); this.q.frustumCulled = false; this.s.add(this.q); this.a = TO(); this.b = TO(); this.c = TO(); this.d = TO(); const vs = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}', M = (u, f) => new THREE.ShaderMaterial({ uniforms: u, depthTest: false, depthWrite: false, vertexShader: vs, fragmentShader: 'varying vec2 v;' + f });
    this.ub = { x: { value: null }, p: { value: new THREE.Vector2() }, th: { value: 0.6 } }; this.mb = M(this.ub, 'uniform sampler2D x;uniform vec2 p;uniform float th;void main(){vec3 c=(texture2D(x,v+p*vec2(1.,1.)).rgb+texture2D(x,v+p*vec2(-1.,1.)).rgb+texture2D(x,v+p*vec2(1.,-1.)).rgb+texture2D(x,v-p).rgb)*.25;gl_FragColor=vec4(c*smoothstep(th,1.,max(c.r,max(c.g,c.b))),1.);}');
    this.ug = { x: { value: null }, p: { value: new THREE.Vector2() } }; this.mg = M(this.ug, 'uniform sampler2D x;uniform vec2 p;void main(){gl_FragColor=vec4(texture2D(x,v).rgb*.227+(texture2D(x,v+p*1.385).rgb+texture2D(x,v-p*1.385).rgb)*.316+(texture2D(x,v+p*3.231).rgb+texture2D(x,v-p*3.231).rgb)*.0705,1.);}');
    this.u = { x: { value: null }, a: { value: null }, b: { value: null }, c: { value: new THREE.Vector2(0.5, 0.5) }, dir: { value: new THREE.Vector2() }, rad: { value: 0 }, ca: { value: 0.35 }, glow: { value: 0.7 }, vig: { value: 0.3 }, ink: { value: 0 }, wash: { value: 0 }, dim: { value: 0 }, asp: { value: 1.78 }, t: { value: 0 } };
    this.m = M(this.u, `uniform sampler2D x,a,b;uniform vec2 c,dir;uniform float rad,ca,glow,vig,ink,wash,dim,asp,t;float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
  void main(){vec2 e=v-c;float r=length(e*vec2(asp,1.));vec2 d=e*rad*smoothstep(.3,1.05,r)+dir;vec3 o=vec3(0.);
  if(dot(d,d)<1e-7)o=texture2D(x,v).rgb;else{float j=h(gl_FragCoord.xy)-.5;for(int i=0;i<${low ? 5 : 9};i++){float s=(float(i)+.5+j*.9)/${low ? 5 : 9}.-.5;vec3 w=vec3(1.+ca*s*2.,1.,1.-ca*s*2.);o+=texture2D(x,clamp(v-d*(s+.5),.001,.999)).rgb*w;}o/=${low ? 5 : 9}.;}
  o=mix(o,o*o*(3.-2.*o),.16);vec3 g=texture2D(a,v).rgb*.55+texture2D(b,v).rgb*.8;o=1.-(1.-min(o,1.))*(1.-min(g*glow,1.));float l=dot(o,vec3(.3,.59,.11)),l0=dot(texture2D(x,v).rgb,vec3(.34,.5,.16));o=max(mix(vec3(l),o,1.12),0.);o*=1.-vig*smoothstep(.45,1.15,length((v-.5)*vec2(asp,1.)));
  if(ink>.01){float n=atan(e.y,e.x*asp)/6.28318*70.,f=abs(fract(n)-.5),k=h(vec2(floor(n),floor(t*20.)));float z=smoothstep(.2,.23,l0)+step(.8,k)*smoothstep(.45*(k-.6),.0,f)*smoothstep(.25+k*.2,.6,r);o=mix(o,vec3(min(z,1.)),ink);}
  o*=mix(vec3(1.),vec3(.42,.44,.52),dim);gl_FragColor=vec4(mix(o,vec3(1.),wash),1.);}`);
  }
  run(r, m, to) { this.q.material = m; r.setRenderTarget(to); r.render(this.s, this.cam); }
  // l = { glow, th, rad, cx, cy, dx, dy, ca, vig, ink, wash, dim }, anything left out is off
  draw(r, l, t) {
    const z = r.getDrawingBufferSize(this.sz); if (!this.tex || this.tex.image.width !== z.x || this.tex.image.height !== z.y) { if (this.tex) this.tex.dispose(); this.tex = new THREE.FramebufferTexture(z.x, z.y); this.tex.minFilter = this.tex.magFilter = THREE.LinearFilter; const w = Math.max(8, z.x >> 2), h = Math.max(8, z.y >> 2); this.a.setSize(w, h); this.b.setSize(w, h); this.c.setSize(w >> 2, h >> 2); this.d.setSize(w >> 2, h >> 2); }
    const U = this.u, ac = r.autoClear, W = this.a.width, H = this.a.height; r.state.activeTexture(r.getContext().TEXTURE0); r.copyFramebufferToTexture(this.o.set(0, 0, 0), this.tex);      // three leaves another slot switched on if this one already had the picture in it
    r.autoClear = false; this.ub.th.value = l.th === undefined ? 0.6 : l.th; this.ub.x.value = this.tex; this.ub.p.value.set(1 / z.x, 1 / z.y); this.run(r, this.mb, this.a);
    const blur = (a, b, w, h) => { this.ug.x.value = a.texture; this.ug.p.value.set(1 / w, 0); this.run(r, this.mg, b); this.ug.x.value = b.texture; this.ug.p.value.set(0, 1 / h); this.run(r, this.mg, a); }; blur(this.a, this.b, W, H); this.ug.x.value = this.a.texture; this.ug.p.value.set(1 / W, 1 / H); this.run(r, this.mg, this.c); blur(this.c, this.d, W >> 2, H >> 2); if (!this.low) blur(this.c, this.d, (W >> 2) / 1.9, (H >> 2) / 1.9);
    U.x.value = this.tex; U.a.value = this.a.texture; U.b.value = this.c.texture; U.glow.value = l.glow === undefined ? 0.8 : l.glow; U.rad.value = l.rad || 0; U.c.value.set(0.5 + 0.5 * (l.cx || 0) / (z.x / z.y), 0.5 + 0.5 * (l.cy || 0)); U.dir.value.set(l.dx || 0, l.dy || 0); U.ca.value = l.ca === undefined ? 0.35 : l.ca; U.vig.value = l.vig === undefined ? 0.3 : l.vig; U.ink.value = l.ink || 0; U.wash.value = l.wash || 0; U.dim.value = l.dim || 0; U.asp.value = z.x / z.y; U.t.value = t; this.run(r, this.m, null); r.autoClear = ac;
  }
  warm(r) { const s = new THREE.Scene(); for (const m of [this.mb, this.mg, this.m]) { const o = new THREE.Mesh(SCREEN, m); o.frustumCulled = false; s.add(o); } r.compile(s, this.cam); }
}

// kinds of picture. x runs along it, y across
export const K = { SHARD: 0, SPIKE: 1, FIRE: 2, WISP: 3, GLOW: 4, ORB: 5, BOLT: 6, GLEAM: 7, TENDRIL: 8, LEAF: 9, RING: 10, PUFF: 11, INK: 12, BALL: 13 };      // INK and BALL: the red of the colour is how far along they are
let mat = null;
const spriteMat = () => mat || (mat = new THREE.ShaderMaterial({ ...PM, uniforms: { t: { value: 0 } }, vertexShader: `attribute vec4 a,b,e;varying vec2 U;varying vec4 C;varying vec2 I;void main(){U=position.xy*2.;C=e;I=b.zw;float s=sin(a.w),c=cos(a.w);vec4 v=modelViewMatrix*vec4(a.xyz,1.);vec2 p=U*b.xy*.5;v.xy+=vec2(c*p.x-s*p.y,s*p.x+c*p.y);gl_Position=projectionMatrix*v;}`,
  fragmentShader: 'varying vec2 U,I;varying vec4 C;' + SKY(true) + `
  void main(){float x=U.x,y=U.y,k=I.x,s=I.y,r=length(U),A=0.;vec3 o=vec3(0.);
  if(k<1.5){float w=(x<-.35?(x+1.)/.65:(1.-x)/1.35);w*=.72+.4*n2(vec2(x*5.+s*9.,s))-.16*step(.6,fract(x*2.3+s));float d=abs(y+.12*sin(x*5.+s*6.))/max(w,.001);if(d>1.)discard;A=C.a;
    if(k<.5){o=mix(vec3(.82,.96,1.),C.rgb,smoothstep(.0,.5,d+.3*x+.1));o=mix(o,C.rgb*vec3(.35,.4,.75),smoothstep(.55,.8,d));o=mix(o,vec3(.005,.01,.06),smoothstep(.86,.93,d));}else o=C.rgb;o*=A;}
  else if(k<2.5){float w=(x<-.6?(x+1.)/.4:pow((1.-x)/1.6,.8)),n=f2(vec2(x*2.6-t*7.+s*7.,y*2.4+s)),d=abs(y+(n-.5)*.7)/max(w*(.35+.8*n),.001),i=smoothstep(1.,.35,d);float e=d+.5*x+.15;o=mix(vec3(1.,1.,.93),C.rgb,smoothstep(.1,.7,e));o=mix(o,vec3(1.,.36,.12),smoothstep(.75,1.25,e));A=i*C.a;o*=A;A*=.75;}
  else if(k<3.5){float n=f2(vec2(x*2.2-t*5.+s*5.,y*2.+s*3.)),n3=n2(vec2(x*7.-t*9.,y*5.+s));float i=smoothstep(.08,.0,abs(n-.5)-.07*(1.-abs(x)))*smoothstep(1.,.4,abs(y))*smoothstep(1.,.6,abs(x))*(.6+.6*n3);A=min(i,1.)*C.a;o=C.rgb*A;}
  else if(k<4.5){float g=exp(-r*r*4.5)*smoothstep(1.,.7,r),h=exp(-r*r*16.);o=(C.rgb*g+vec3(1.)*h)*C.a;A=h*C.a*.9+g*C.a*.25;}
  else if(k<5.5){float th=atan(y,x),n=f2(vec2(th*2.2+s,r*3.-t*6.)),n3=n2(vec2(th*5.-t*3.,r*9.-t*9.)),c=smoothstep(.56,.4,r+.16*(n-.5));float w=smoothstep(.6,.78,n3*.6+n*.5)*smoothstep(1.,.5,r)*step(.35,r);o=C.rgb*exp(-r*r*3.2)*smoothstep(1.,.6,r)*1.2+mix(C.rgb,vec3(1.),.6)*w+vec3(1.)*c;A=min(1.,c+w*.8+.35*exp(-r*r*4.));o*=C.a;A*=C.a;}
  else if(k<6.5){float f=1.-x*x,m=floor(t*22.)*3.7+s*31.,d=y-((n2(vec2(x*3.+m,m))-.5)*1.1+(n2(vec2(x*9.+m,s))-.5)*.5)*f;float l=smoothstep(.1,.03,abs(d))*step(.02,f),g=exp(-abs(d)*6.)*f*smoothstep(1.,.7,abs(y));o=(vec3(1.)*l+C.rgb*g*(1.-l))*C.a;A=min(1.,l+g*.85)*C.a;}
  else if(k<7.5){float e=pow(abs(x),.5)+pow(abs(y),.5),c=smoothstep(.9,.62,e),g=smoothstep(1.06,.6,e)+exp(-r*5.)*.7;g*=smoothstep(1.,.8,r);o=(vec3(1.)*c+C.rgb*g)*C.a;A=min(1.,c+g*.4)*C.a;}
  else if(k<8.5){float q=x*.5+.5,m=s*20.;float yy=y+.42*sin(q*3.+m)*q+(n2(vec2(q*6.+m,s))-.5)*.5*q+(n2(vec2(q*19.+m,s))-.5)*.2,w=.21*pow(1.-q,.9)*(.15+1.5*pow(n2(vec2(q*11.+m,2.)),1.6))+.012*(1.-q),d=abs(yy)/w;float i=smoothstep(1.,.8,d),g=exp(-max(d-1.,0.)*1.1)*(1.-q)*smoothstep(1.,.5,abs(y));o=mix(vec3(.1,.0,.025),vec3(1.,.42,.5),smoothstep(.35,.95,d+.4*(n2(vec2(q*14.+m,yy*9.))-.5)));o=mix(o,vec3(1.,.8,.84),smoothstep(.3,0.,q)*.7);o=(o*i+C.rgb*g*.75)*C.a;A=min(1.,i+g*.35)*C.a;}
  else if(k<9.5){float yy=y+.55*(x*x)-.25,w=.42*pow(max(1.-x*x,0.),.8)*(.6+.7*n2(vec2(x*4.+s*9.,s-t*2.)));float d=abs(yy)/max(w,.001),i=smoothstep(1.05,.85,d),g=exp(-max(d-1.,0.)*1.6)*(1.-abs(x))*smoothstep(1.,.6,abs(y));float b=step(.5,fract(s*7.));o=mix(b>.5?vec3(.1,0.,.02):vec3(1.,.5,.52),C.rgb,smoothstep(.25,.8,d));o=(o*i+C.rgb*g*.8)*C.a;A=min(1.,i+g*.3)*C.a;}
  else if(k<10.5){float th=atan(y,x),w=.5+.5*sin(th-t*3.+s*6.),l=smoothstep(.05,.0,abs(r-.86)-.012*w),g=exp(-abs(r-.86)*(r>.86?22.:7.))*.6*(.4+.8*w)*smoothstep(1.,.93,r);o=(vec3(1.)*l+C.rgb*g)*C.a;A=(l*.8+g*.3)*C.a;}
  else if(k>11.5&&k<12.5){float th=atan(y,x),pr=C.r;th+=(n2(U*3.2+s*11.)-.5)*.8*smoothstep(.03,.35,r)+(n2(U*8.+s*5.)-.5)*.22;for(int L=0;L<2;L++){float N=L==0?13.:26.,a=th/6.28318*N,i=floor(a),h=h2(vec2(i,s*9.+N)),h3=h2(vec2(i+3.,s*5.+N));if(h<(L==0?.22:.45))continue;float wg=(n2(vec2(r*6.+h*40.,i))-.5)*.95*smoothstep(0.,.25,r)+(n2(vec2(r*19.+h*90.,i+3.))-.5)*.3,f=abs(fract(a)-.5-wg)*r*6.28318/N,re=(.4+.6*h3)*min(1.,.5+pr*1.3),w=(.0035+(L==0?.085:.03)*pow(n2(vec2(r*8.-t*1.2,i*7.+h*9.)),2.2))*(1.-smoothstep(re*.35,re,r))*smoothstep(pr*.55-.1,pr*.55+.08,r)*smoothstep(1.,.8,pr);
    if(w<.0006)continue;float b=smoothstep(w,w*.75,f),co=smoothstep(w*.8,w*.45,f),g=exp(-max(f-w,0.)*(L==0?34.:60.))*smoothstep(.0,.004,w);vec3 cc=mix(vec3(1.,.5,.58),vec3(.14,.0,.035),co);float ga=g*.55*(1.-b);o=o*(1.-b)+cc*b+vec3(1.,.16,.3)*ga*(1.-A);A=max(A,max(b,ga*.55));}
    float hz=n2(vec2(th*2.6,s))*smoothstep(.65,.1,r)*smoothstep(.5,0.,pr);o+=vec3(1.,.35,.45)*hz*.5*(1.-A);A=max(A,hz*.35);o*=C.a;A*=C.a;}
  else if(k>12.5){float pr=C.r,inn=mix(-.1,.62,pr);vec2 dr=U/(r+.01);float v=n2(U*7.5+vec2(t*.7,-t*1.6)+s*7.)*.6+n2(U*16.+vec2(-t,-t*2.2)+s*3.)*.4,m=smoothstep(inn-.16,inn+.08,r)*smoothstep(.97,.7,r+.2*(v-.5)),e=v-(mix(.4,.7,pr)+(1.-m)*.7),b=smoothstep(0.,.015,e),co=smoothstep(.09,.17,e),g=exp(min(e,0.)*17.)*smoothstep(1.,.8,r);o=mix(mix(vec3(1.,.8,.84),vec3(1.,.13,.27),smoothstep(.0,.07,e)),vec3(.08,0.,.025),co)*b+vec3(1.,.18,.32)*g*.85*(1.-b);A=max(b,g*.45*(1.-b));o*=C.a;A*=C.a;}
  else{float n=f2(U*1.6+s*9.-vec2(t*.4,0.)),i=smoothstep(1.,.2,r+.7*(n-.5));A=i*C.a;o=C.rgb*(.75+.5*n)*A;}
  gl_FragColor=vec4(o,A);}` }));
export class Sprites {
  constructor(n, layer = 0, top = false) {
    const q = new THREE.PlaneGeometry(1, 1), g = this.g = new THREE.InstancedBufferGeometry(); g.index = q.index; g.setAttribute('position', q.attributes.position); this.N = n; this.n = 0;
    for (const k of ['a', 'b', 'e']) { this[k] = new Float32Array(n * 4); g.setAttribute(k, new THREE.InstancedBufferAttribute(this[k], 4).setUsage(THREE.DynamicDrawUsage)); }
    g.instanceCount = 0; this.m = new THREE.Mesh(g, top ? spriteMat().clone() : spriteMat()); if (top) this.m.material.uniforms.t = spriteMat().uniforms.t; this.m.frustumCulled = false; this.m.visible = false; this.m.renderOrder = top ? 9 : 8; this.m.layers.set(layer); this.col = new THREE.Color();
  }
  tick(t) { spriteMat().uniforms.t.value = t; }
  clear() { this.n = 0; }
  // turn = which way it points on the screen, 0 = to the right. Later ones are drawn over earlier ones
  add(kind, x, y, z, turn, len, wid, color, alpha = 1, seed = 0) {
    if (this.n >= this.N) return; const i = this.n++ * 4, c = this.col.setHex(color, THREE.LinearSRGBColorSpace); this.a[i] = x; this.a[i + 1] = y; this.a[i + 2] = z; this.a[i + 3] = turn; this.b[i] = len; this.b[i + 1] = wid; this.b[i + 2] = kind; this.b[i + 3] = seed; this.e[i] = c.r; this.e[i + 1] = c.g; this.e[i + 2] = c.b; this.e[i + 3] = alpha;
  }
  done() { const g = this.g; g.instanceCount = this.n; this.m.visible = this.n > 0; if (this.n) for (const k of ['a', 'b', 'e']) g.attributes[k].needsUpdate = true; }
}

// a thick line with sharp corners, drawn straight onto the screen. from/to = which part of it shows, 0 to 1
const ZN = 5;
export class Zig {
  constructor() {
    const g = this.g = new THREE.BufferGeometry(), ix = []; this.p = new Float32Array(ZN * 6); this.s = new Float32Array(ZN * 4); for (let i = 0; i < ZN - 1; i++) { const b = i * 2; ix.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); }
    g.setAttribute('position', new THREE.BufferAttribute(this.p, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('uv', new THREE.BufferAttribute(this.s, 2).setUsage(THREE.DynamicDrawUsage)); g.setIndex(ix);
    this.u = { asp: { value: 1.78 }, from: { value: 0 }, to: { value: 1 } };
    this.m = new THREE.Mesh(g, new THREE.ShaderMaterial({ ...PM, depthTest: false, uniforms: this.u, vertexShader: 'uniform float asp;varying vec2 U;void main(){U=uv;gl_Position=vec4(position.x/asp,position.y,0.,1.);}', fragmentShader: 'varying vec2 U;uniform float from,to;void main(){if(U.x<from||U.x>to)discard;float d=abs(U.y),i=smoothstep(.84,.76,d),g=smoothstep(1.,.78,d);gl_FragColor=vec4(mix(vec3(1.,.32,.68),vec3(1.,.93,.95),i)*g,g);}' })); this.m.frustumCulled = false; this.m.visible = false; this.m.renderOrder = 40;
  }
  // l = [[x, y, half width], ...]
  draw(l, from, to) {
    const n = l.length, D = (a, b) => { const x = b[0] - a[0], y = b[1] - a[1], d = Math.hypot(x, y) || 1; return [x / d, y / d, d]; }; let sum = 0, at = [0]; for (let i = 1; i < n; i++) at.push(sum += D(l[i - 1], l[i])[2]);
    for (let i = 0; i < ZN; i++) {
      const k = Math.min(i, n - 1), a = l[k], p = k > 0 ? D(l[k - 1], a) : D(a, l[1]), q = k < n - 1 ? D(a, l[k + 1]) : p; let nx = -(p[1] + q[1]), ny = p[0] + q[0]; const m = Math.hypot(nx, ny) || 1; nx /= m; ny /= m; const w = a[2] / Math.max(0.35, nx * -p[1] + ny * p[0]);
      const j = i * 6; this.p[j] = a[0] + nx * w; this.p[j + 1] = a[1] + ny * w; this.p[j + 3] = a[0] - nx * w; this.p[j + 4] = a[1] - ny * w; const s = i * 4; this.s[s] = this.s[s + 2] = at[k] / sum; this.s[s + 1] = 1; this.s[s + 3] = -1;
    }
    this.g.attributes.position.needsUpdate = this.g.attributes.uv.needsUpdate = true; this.u.from.value = from; this.u.to.value = to; this.m.visible = true;
  }
}
export class White {
  constructor() { this.u = { asp: { value: 1 }, c: { value: new THREE.Color(1, 1, 1) }, k: { value: 0 } }; this.m = new THREE.Mesh(SCREEN, new THREE.ShaderMaterial({ ...PM, depthTest: false, uniforms: this.u, vertexShader: FLAT, fragmentShader: 'uniform vec3 c;uniform float k;void main(){gl_FragColor=vec4(c*k,k);}' })); this.m.frustumCulled = false; this.m.renderOrder = 90; this.m.visible = false; }
  set(k, r = 1, g = 1, b = 1) { this.u.k.value = k; this.u.c.value.setRGB(r, g, b, THREE.LinearSRGBColorSpace); this.m.visible = k > 0.004; }
}
// lumps of broken floor flying past
export class Blocks {
  constructor(n) { const g = new THREE.BoxGeometry(1, 1, 1); this.m = new THREE.InstancedMesh(g, new THREE.MeshLambertMaterial({ color: 0xd9dae4 }), n); this.m.frustumCulled = false; this.N = n; this.o = new THREE.Object3D(); this.r = []; for (let i = 0; i < n; i++) this.r.push([Math.random(), Math.random(), Math.random(), Math.random(), Math.random()]); }
  // put(i, r) returns [x, y, z, sx, sy, sz, rx, ry, rz] or null
  lay(put) { for (let i = 0; i < this.N; i++) { const v = put(i, this.r[i]), o = this.o; if (v) { o.position.set(v[0], v[1], v[2]); o.scale.set(v[3], v[4], v[5]); o.rotation.set(v[6], v[7], v[8]); } else o.scale.setScalar(0); o.updateMatrix(); this.m.setMatrixAt(i, o.matrix); } this.m.instanceMatrix.needsUpdate = true; }
}
export { V };
