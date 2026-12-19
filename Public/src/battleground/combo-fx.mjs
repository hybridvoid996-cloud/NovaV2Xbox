// What Wombo Combo is drawn with (combo.mjs decides when):
//   Back      the painted backdrop of every shot: the red room, the side-on sky, the star tunnel, the black hole, the white burst
//   Sprites   everything flat that's drawn by hand in the film and in the arena: crystal shards, spikes, lightning, gleams, flames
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
  vec3 pal(float h){return h<.3?vec3(1.):h<.5?vec3(.5,.92,1.):h<.67?vec3(1.,.87,.56):h<.78?vec3(1.,.45,.9):h<.9?vec3(.62,.45,1.):vec3(.5,1.,.82);}
  vec3 pal2(float h){return h<.28?vec3(1.):h<.55?vec3(1.,.28,.5):h<.7?vec3(.6,1.,.8):h<.85?vec3(.45,.75,1.):vec3(1.,.75,.5);}
  // light rushing out of the middle: long thin lines
  vec3 lines(vec2 p,float n,float sp,float k,float w,float hot){float r=length(p)+.001,a=atan(p.y,p.x)/6.28318*n,i=floor(a),h=h2(vec2(i,k)),h3=h2(vec2(i,k+9.)),f=abs(fract(a)-.5-(h3-.5)*.5),z=fract(h*7.+t*sp*(.6+h)-log(r)*(.3+.3*h3));
    float l=smoothstep(w*(.4+h3),0.,f)*smoothstep(0.,.45,z)*smoothstep(1.,.7,z)*step(.3,h)*smoothstep(.03,.3,r);return (hot>.5?pal2(h3):pal(h3))*l;}
  // short dashes and little stars coming past
  vec3 dashes(vec2 p,float n,float sp,float k,float hot){float r=length(p)+.001,a=atan(p.y,p.x)/6.28318*n,i=floor(a),l=log(r)*2.6-t*sp,j=floor(l);float h=h2(vec2(i+k,j)),g=h2(vec2(i,j+k+3.));vec2 f=vec2(fract(a)-.5-(g-.5)*.4,fract(l)-.5-(h-.5)*.4);
    float b=step(.5,h)*smoothstep(.2,0.,length(f*vec2(1.5,1.)))*smoothstep(.06,.4,r);return (hot>.5?pal2(g):pal(g))*b*1.3;}
  vec3 twinkle(vec2 p,float sp){vec3 o=vec3(0.);for(int i=0;i<2;i++){float z=fract(t*sp+float(i)*.5),s=exp(-z*1.9);o+=stars(p*(1.+6.*s)+float(i)*17.,.8)*sin(3.1416*z);}return o;}
  void main(){vec2 s=R(tilt)*q,p=s-c;float r=length(p)+.001,th=atan(p.y,p.x);vec3 o;
  if(part<.5){            // red and violet, black strokes closing in, fog on the floor
    o=mix(vec3(.2,.035,.27),vec3(.3,.0,.045),smoothstep(-.7,.7,s.x+.25*(f2(s*2.+t*.6)-.5)));o*=.75+.6*f2(s*vec2(1.2,2.)-t*.4);o+=vec3(.12,.1,.5)*exp(-dot(p,p)*3.)*u;
    float a=th/6.28318*54.,i=floor(a),h=h2(vec2(i,floor(t*13.))),f=abs(fract(a)-.5);o*=1.-.85*smoothstep(.5*h,.0,f)*step(.35,h)*smoothstep(.35+.5*h,1.5,r);
    float fg=f2(vec2(s.x*1.7-t*.9,s.y*2.4+t*.15)),g=f2(vec2(s.x*4.+t*.7,s.y*5.-t*.5));float k=smoothstep(.1,-.95,s.y+.42*(fg-.5)*2.);o=mix(o,vec3(.5,.45,.52)*(.45+.75*fg+.25*g),k*.9);
  }else if(part<1.5){     // going past sideways, so fast the clouds are lines
    float a=n2(vec2(s.x*.5-t*7.,s.y*5.)),b=n2(vec2(s.x*1.1-t*13.,s.y*17.+3.)),d=f2(vec2(s.x*.8-t*3.,s.y*1.6));o=mix(vec3(.27,.4,.43),vec3(.8,.86,.85),smoothstep(.25,.85,a*.6+d*.5));o=mix(o,vec3(.93,.97,.96),smoothstep(.8,.97,b)*.6);
    o=mix(o,vec3(.16,.3,.36),smoothstep(.2,1.6,s.x-s.y*.5)*.55);float w=smoothstep(.15,-.8,s.y+.3*(d-.5));o=mix(o,vec3(.78,.6,.55)*(.6+.7*d),w*.6*(.6+.4*u));o+=vec3(1.,.5,.2)*exp(-dot(p,p)*1.4)*.3*u;
  }else if(part<2.5){     // the star tunnel
    o=mix(vec3(.66,.84,1.),vec3(.2,.31,.6),smoothstep(-.05,1.1,r+.3*(f2(p*2.2-t*.3)-.4)));o=mix(o,vec3(.015,.025,.075),dark*smoothstep(.0,.8,r));
    o+=lines(p,58.,.6,1.,.2,0.)*.9*step(.3,n2(vec2(th*4.,t*.7)))+lines(p,21.,.45,5.,.15,0.)+dashes(p,40.,1.9,2.,0.)+dashes(p,19.,1.4,8.,0.)+dashes(p,74.,2.4,4.,0.)*smoothstep(.9,.2,r);o+=twinkle(s,.5)+twinkle(p*2.3+5.,.8)*1.3*exp(-r*1.6);o+=vec3(.6,.82,1.)*(exp(-r*r*7.)*(.75-.45*dark)+exp(-r*9.)*.35);
  }else if(part<3.5){     // a tunnel of rings, and the hole at the end of it
    float rg=.5+.5*sin(log(r)*17.+3.*f2(vec2(th*1.5,r*3.-t)));o=mix(vec3(.4,.38,.85),vec3(.13,.09,.34),smoothstep(.05,1.5,r))*(.68+.5*rg*smoothstep(.15,.8,r));o=mix(o,vec3(.2,.35,.6),.35*smoothstep(.9,.2,r));o*=1.-.45*dark*smoothstep(.2,1.4,r);
    o+=lines(p,54.,.6,1.,.18,0.)*vec3(.7,1.,.95)*step(.28,n2(vec2(th*4.,t*.6)))+lines(p,22.,.45,5.,.14,0.)*.95+dashes(p,40.,1.7,2.,0.)*.9+twinkle(s,.4)*.9;
    float H=big,k=r/H,tu=f2(vec2(k*3.,th*2.+t*2.5));float fl=exp(-abs(p.y)/H*(5.+abs(p.x)*4.))*smoothstep(4.6,1.,abs(p.x)/H);o=mix(o,vec3(1.,.66,.36),fl*.75);
    float ri=smoothstep(.72,.95,k)*smoothstep(1.62,1.2,k);vec3 gold=mix(vec3(1.,.9,.5),vec3(.96,.5,.12),smoothstep(.0,.4,abs(k-1.08))+.55*(tu-.4));o=mix(o,gold,ri);o+=vec3(1.,.7,.35)*exp(-max(k-1.3,0.)*3.5)*.22*step(.9,k);
    if(k<.95){vec3 in1=mix(vec3(.02,.01,.06),vec3(.42,.2,.75),smoothstep(.45,.95,k));in1=mix(in1,vec3(.95,.8,1.),smoothstep(.1,.0,abs(p.y/H+.1))*.8*smoothstep(1.,.5,abs(p.x)/H));in1=mix(in1,vec3(.65,.4,.9)*.8,step(p.y/H,-.1)*.6);o=mix(in1,o,smoothstep(.86,.95,k));}
  }else{                  // everything goes white: a star with four long arms, red round the edge
    o=mix(vec3(.16,.02,.07),vec3(.01,.02,.06),smoothstep(.2,1.5,r));o+=lines(p,62.,1.,1.,.3,1.)*1.1+lines(p,24.,.8,5.,.24,1.)+dashes(p,34.,2.6,2.,1.);o+=twinkle(s,.7)*.7;
    vec2 a=abs(p)+.0005;float e=pow(a.x/(1.75*big),.6)+pow(a.y/(1.55*big),.6)+(f2(p*2.3-t*.9)-.5)*.34+(n2(vec2(th*9.,t*3.))-.5)*.1;o=mix(o,vec3(.93,.12,.3),smoothstep(1.5,1.02,e)*.85);o=mix(o,vec3(1.,.62,.78),smoothstep(1.14,.95,e));o=mix(o,vec3(1.,.985,.99),smoothstep(1.02,.8,e));
  }
  gl_FragColor=vec4(o,1.);}` })); this.m.frustumCulled = false; this.m.renderOrder = -50;
  }
}

// kinds of picture. x runs along it, y across
export const K = { SHARD: 0, SPIKE: 1, FIRE: 2, WISP: 3, GLOW: 4, ORB: 5, BOLT: 6, GLEAM: 7, TENDRIL: 8, LEAF: 9, RING: 10, PUFF: 11 };
let mat = null;
const spriteMat = () => mat || (mat = new THREE.ShaderMaterial({ ...PM, uniforms: { t: { value: 0 } }, vertexShader: `attribute vec4 a,b,e;varying vec2 U;varying vec4 C;varying vec2 I;void main(){U=position.xy*2.;C=e;I=b.zw;float s=sin(a.w),c=cos(a.w);vec4 v=modelViewMatrix*vec4(a.xyz,1.);vec2 p=U*b.xy*.5;v.xy+=vec2(c*p.x-s*p.y,s*p.x+c*p.y);gl_Position=projectionMatrix*v;}`,
  fragmentShader: 'varying vec2 U,I;varying vec4 C;' + SKY(true) + `
  void main(){float x=U.x,y=U.y,k=I.x,s=I.y,r=length(U),A=0.;vec3 o=vec3(0.);
  if(k<1.5){float w=(x<-.35?(x+1.)/.65:(1.-x)/1.35);w*=.72+.4*n2(vec2(x*5.+s*9.,s))-.16*step(.6,fract(x*2.3+s));float d=abs(y+.12*sin(x*5.+s*6.))/max(w,.001);if(d>1.)discard;A=C.a;
    if(k<.5){o=mix(vec3(1.),C.rgb,smoothstep(.05,.7,d+.35*x));o=mix(o,vec3(.01,.02,.1),smoothstep(.74,.84,d));}else o=C.rgb;o*=A;}
  else if(k<2.5){float w=(x<-.6?(x+1.)/.4:pow((1.-x)/1.6,.8)),n=f2(vec2(x*2.6-t*7.+s*7.,y*2.4+s)),d=abs(y+(n-.5)*.7)/max(w*(.35+.8*n),.001),i=smoothstep(1.,.35,d);o=mix(C.rgb*vec3(1.,.6,.2),mix(C.rgb,vec3(1.,1.,.8),.55),smoothstep(.95,.3,d+.35*x));A=i*C.a;o*=A;}
  else if(k<3.5){float n=f2(vec2(x*2.2-t*5.+s*5.,y*2.+s*3.)),n3=n2(vec2(x*7.-t*9.,y*5.+s));float i=smoothstep(.08,.0,abs(n-.5)-.07*(1.-abs(x)))*smoothstep(1.,.4,abs(y))*smoothstep(1.,.6,abs(x))*(.6+.6*n3);A=min(i,1.)*C.a;o=C.rgb*A;}
  else if(k<4.5){float g=exp(-r*r*4.5)*smoothstep(1.,.7,r),h=exp(-r*r*16.);o=(C.rgb*g+vec3(1.)*h)*C.a;A=h*C.a*.9+g*C.a*.25;}
  else if(k<5.5){float th=atan(y,x),n=f2(vec2(th*2.2+s,r*3.-t*6.)),n3=n2(vec2(th*5.-t*3.,r*9.-t*9.)),c=smoothstep(.56,.4,r+.16*(n-.5));float w=smoothstep(.6,.78,n3*.6+n*.5)*smoothstep(1.,.5,r)*step(.35,r);o=C.rgb*exp(-r*r*3.2)*smoothstep(1.,.6,r)*1.2+mix(C.rgb,vec3(1.),.6)*w+vec3(1.)*c;A=min(1.,c+w*.8+.35*exp(-r*r*4.));o*=C.a;A*=C.a;}
  else if(k<6.5){float f=1.-x*x,m=floor(t*22.)*3.7+s*31.,d=y-((n2(vec2(x*3.+m,m))-.5)*1.1+(n2(vec2(x*9.+m,s))-.5)*.5)*f;float l=smoothstep(.1,.03,abs(d))*step(.02,f),g=exp(-abs(d)*6.)*f*smoothstep(1.,.7,abs(y));o=(vec3(1.)*l+C.rgb*g*(1.-l))*C.a;A=min(1.,l+g*.85)*C.a;}
  else if(k<7.5){float e=pow(abs(x),.5)+pow(abs(y),.5),c=smoothstep(.9,.62,e),g=smoothstep(1.06,.6,e)+exp(-r*5.)*.7;g*=smoothstep(1.,.8,r);o=(vec3(1.)*c+C.rgb*g)*C.a;A=min(1.,c+g*.4)*C.a;}
  else if(k<8.5){float q=x*.5+.5,m=s*20.;float yy=y+.42*sin(q*3.+m)*q+(n2(vec2(q*6.+m,s))-.5)*.5*q+(n2(vec2(q*19.+m,s))-.5)*.2,w=.21*pow(1.-q,.9)*(.15+1.5*pow(n2(vec2(q*11.+m,2.)),1.6))+.012*(1.-q),d=abs(yy)/w;float i=smoothstep(1.,.8,d),g=exp(-max(d-1.,0.)*1.1)*(1.-q)*smoothstep(1.,.5,abs(y));o=mix(vec3(.1,.0,.025),vec3(1.,.42,.5),smoothstep(.35,.95,d+.4*(n2(vec2(q*14.+m,yy*9.))-.5)));o=mix(o,vec3(1.,.8,.84),smoothstep(.3,0.,q)*.7);o=(o*i+C.rgb*g*.75)*C.a;A=min(1.,i+g*.35)*C.a;}
  else if(k<9.5){float yy=y+.55*(x*x)-.25,w=.42*pow(max(1.-x*x,0.),.8)*(.6+.7*n2(vec2(x*4.+s*9.,s-t*2.)));float d=abs(yy)/max(w,.001),i=smoothstep(1.05,.85,d),g=exp(-max(d-1.,0.)*1.6)*(1.-abs(x))*smoothstep(1.,.6,abs(y));float b=step(.5,fract(s*7.));o=mix(b>.5?vec3(.1,0.,.02):vec3(1.,.5,.52),C.rgb,smoothstep(.25,.8,d));o=(o*i+C.rgb*g*.8)*C.a;A=min(1.,i+g*.3)*C.a;}
  else if(k<10.5){float th=atan(y,x),w=.5+.5*sin(th-t*3.+s*6.),l=smoothstep(.05,.0,abs(r-.86)-.012*w),g=exp(-abs(r-.86)*(r>.86?22.:7.))*.6*(.4+.8*w)*smoothstep(1.,.93,r);o=(vec3(1.)*l+C.rgb*g)*C.a;A=(l*.8+g*.3)*C.a;}
  else{float n=f2(U*1.6+s*9.-vec2(t*.4,0.)),i=smoothstep(1.,.2,r+.7*(n-.5));A=i*C.a;o=C.rgb*(.75+.5*n)*A;}
  gl_FragColor=vec4(o,A);}` }));
export class Sprites {
  constructor(n, layer = 0) {
    const q = new THREE.PlaneGeometry(1, 1), g = this.g = new THREE.InstancedBufferGeometry(); g.index = q.index; g.setAttribute('position', q.attributes.position); this.N = n; this.n = 0;
    for (const k of ['a', 'b', 'e']) { this[k] = new Float32Array(n * 4); g.setAttribute(k, new THREE.InstancedBufferAttribute(this[k], 4).setUsage(THREE.DynamicDrawUsage)); }
    g.instanceCount = 0; this.m = new THREE.Mesh(g, spriteMat()); this.m.frustumCulled = false; this.m.visible = false; this.m.renderOrder = 8; this.m.layers.set(layer); this.col = new THREE.Color();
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
  constructor(n) { const g = new THREE.BoxGeometry(1, 1, 1); this.m = new THREE.InstancedMesh(g, new THREE.MeshLambertMaterial({ color: 0xb9bac2 }), n); this.m.frustumCulled = false; this.N = n; this.o = new THREE.Object3D(); this.r = []; for (let i = 0; i < n; i++) this.r.push([Math.random(), Math.random(), Math.random(), Math.random(), Math.random()]); }
  // put(i, r) returns [x, y, z, sx, sy, sz, rx, ry, rz] or null
  lay(put) { for (let i = 0; i < this.N; i++) { const v = put(i, this.r[i]), o = this.o; if (v) { o.position.set(v[0], v[1], v[2]); o.scale.set(v[3], v[4], v[5]); o.rotation.set(v[6], v[7], v[8]); } else o.scale.setScalar(0); o.updateMatrix(); this.m.setMatrixAt(i, o.matrix); } this.m.instanceMatrix.needsUpdate = true; }
}
export { V };
