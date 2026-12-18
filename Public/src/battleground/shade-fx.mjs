// What Shadow Oath is drawn with (shade.mjs decides when). A shadow is a hole in the world with a galaxy turning behind it:
//   skin     the body itself      cape, halo, aura   what it wears: space on its back, a broken ring behind its head, a small galaxy under its feet
//   sword    a crystal blade with stars in it. ribbon = the light it drags through the air
//   arc      a huge cut with space showing through it      disk   a flat turning galaxy: on the floor, or standing up as a gate
//   hole     a black hole that bends the light round it    rock   a falling star      nova   everything at once
// Everything is made once, hidden while nobody needs it, and shared by every shadow in the game.
import * as THREE from '/vendor/three/three.module.min.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), S = Math.sin, TAU = Math.PI * 2, c01 = (v) => v < 0 ? 0 : v > 1 ? 1 : v, ez = (v) => { v = c01(v); return v * v * (3 - 2 * v); }, out = (v) => 1 - (1 - c01(v)) ** 3;
// glows and covers what's behind it at the same time, so it works on white snow as well as at night
const PM = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, side: THREE.DoubleSide };
export const SKY = (low) => `uniform float t;
float h2(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+1.),f.x),f.y);}
float f2(vec2 p){return ${low ? 'n2(p)*.68+n2(p*2.7+4.)*.32' : 'n2(p)*.58+n2(p*2.3+4.)*.28+n2(p*5.1+9.)*.14'};}
vec3 stars(vec2 p,float th){vec2 i=floor(p),f=fract(p)-.5;float k=h2(i);if(k<th)return vec3(0.);vec2 d=f-(vec2(h2(i+1.7),h2(i+5.3))-.5)*.5;float a=exp(-dot(d,d)*230.)*1.3+(exp(-abs(d.y)*64.)*exp(-abs(d.x)*9.)+exp(-abs(d.x)*64.)*exp(-abs(d.y)*9.))*.8;float c=h2(i+3.1);return (c<.4?vec3(.55,.9,1.):c<.7?vec3(1.,.6,.95):vec3(1.))*a*(.6+.4*sin(t*(2.+k*5.)+k*80.));}
// a spiral galaxy round (0,0), about 1 wide
vec3 gal(vec2 s,float sp){float r=length(s)+.002,th=atan(s.y,s.x),w=f2(s*3.1+vec2(t*.12,-t*.09)),a=.5+.5*cos(th*2.-log(r)*4.4-t*sp+w*2.4),arm=pow(a,1.8)*smoothstep(1.25,.1,r);
  vec3 c=vec3(.012,.01,.05)+vec3(.04,.045,.26)*f2(s*1.9-t*.05);c=mix(c,mix(vec3(.06,.3,1.),vec3(.72,.16,1.),smoothstep(.3,.68,w)),arm*.92);
  c+=vec3(.3,.95,1.)*pow(a,9.)*smoothstep(1.05,.2,r)*.6+vec3(1.,.4,.85)*smoothstep(.6,.8,f2(s*4.3+7.))*arm*.9;return c+vec3(1.,.86,.98)*exp(-r*r*26.)*1.4+vec3(.66,.4,1.)*exp(-r*5.2)*.75;}`;
const UV = 'varying vec2 U;varying vec3 P;void main(){U=uv;P=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
const T = { value: 0 };

// ---------- the body ----------
export const skin = (u, base, low) => new THREE.ShaderMaterial({ uniforms: { t: u.t, gone: u.gone, y0: u.y0, hot: u.hot, o: u.o, base: { value: base } }, side: THREE.DoubleSide,
  vertexShader: `varying vec3 N,Q,W,C;uniform vec3 o;void main(){vec4 p=vec4(position,1.);vec3 m=normal;
#ifdef USE_INSTANCING
  p=instanceMatrix*p;m=mat3(instanceMatrix)*m;
#endif
  vec4 w=modelMatrix*p;W=w.xyz;vec4 v=viewMatrix*w;Q=v.xyz;C=(viewMatrix*vec4(o,1.)).xyz;N=normalMatrix*m;gl_Position=projectionMatrix*v;}`,
  fragmentShader: `varying vec3 N,Q,W,C;uniform float gone,y0,hot,base;` + SKY(low) + `
  void main(){vec2 s=(Q.xy-C.xy)/3.3;
  if(gone>.001){float g=(1.-clamp((W.y-y0)/6.5,0.,1.))*.35+(n2(W.xy*1.7+W.z)*.6+n2(W.zy*4.3)*.4)*.65;if(g<gone*1.06)discard;if(g<gone*1.06+.08){gl_FragColor=vec4(mix(vec3(.45,.2,1.),vec3(.85,.97,1.),n2(W.xy*6.)),1.);return;}}
  vec3 n=normalize(N);if(!gl_FrontFacing)n=-n;float r=pow(1.-abs(dot(n,normalize(Q))),3.),l=n.y*.5+.5;
  vec3 c=gal(s,.9)*(.46+.5*base)+(stars(s*6.5,.66)*1.1+stars(s*14.+9.,.74)*.7);c*=.42+.62*l;
  c+=mix(vec3(.12,.3,1.),vec3(.7,.25,1.),n2(W.xy*1.4-vec2(0.,t)))*r*.55+vec3(.5,.75,1.)*hot*(.05+.3*r);gl_FragColor=vec4(c,1.);}` });

// ---------- the sword, held by the grip, pointing down the arm ----------
const BLADE = [[0.02, -6.7], [0.36, -5.5], [0.25, -4.6], [0.56, -3.7], [0.38, -2.6], [0.5, -0.8], [-0.5, -0.8], [-0.34, -2.1], [-0.6, -3.1], [-0.3, -4.1], [-0.42, -5.4]];
const MOON = [[-1.35, -1.5], [-0.85, -0.5], [0, -0.28], [0.85, -0.5], [1.35, -1.5], [0.72, -0.92], [0.3, -0.98], [0, -1.35], [-0.3, -0.98], [-0.72, -0.92]];
function swordKit(low) {
  const cut = (p, d, b) => new THREE.ExtrudeGeometry(new THREE.Shape(p.map(([x, y]) => new THREE.Vector2(x, y))), { depth: d, bevelEnabled: b > 0, bevelThickness: b, bevelSize: b * 0.6, bevelSegments: 1 }).translate(0, 0, -d / 2);
  const blade = cut(BLADE, 0.06, 0.12), moon = cut(MOON, 0.2, 0.05), grip = new THREE.CylinderGeometry(0.11, 0.13, 1.15, 6).translate(0, 0.1, 0), gem = new THREE.OctahedronGeometry(0.3).translate(0, 0.86, 0);
  const bm = new THREE.ShaderMaterial({ uniforms: { t: T }, vertexShader: 'varying vec3 P,N,Q;void main(){P=position;vec4 v=modelViewMatrix*vec4(position,1.);Q=v.xyz;N=normalMatrix*normal;gl_Position=projectionMatrix*v;}',
    fragmentShader: 'varying vec3 P,N,Q;' + SKY(low) + `void main(){vec3 n=normalize(N);float f=abs(dot(n,normalize(Q))),y=(-P.y-.8)/5.9,e=abs(P.x)/.5;vec2 s=vec2(P.x*1.5,P.y*.55+t*.5);
      vec3 c=mix(vec3(.02,.1,.55),vec3(.3,.1,.8),smoothstep(.35,.65,f2(s*2.)));c+=vec3(.1,.8,1.)*smoothstep(.5,.75,f2(s*3.+5.))*.8+stars(vec2(P.x*3.,P.y*3.+t*1.5),.55)*1.3;c=mix(c,vec3(.75,.97,1.),smoothstep(.62,1.,e+.25*y)*.75+pow(1.-f,2.)*.6);
      c+=vec3(.6,.95,1.)*exp(-pow((fract(y*.5-t*.55)-.5)*9.,2.))*.7;gl_FragColor=vec4(c,1.);}` });
  const gm = new THREE.ShaderMaterial({ uniforms: { t: T }, ...PM, vertexShader: UV, fragmentShader: 'varying vec2 U;varying vec3 P;' + SKY(true) + 'void main(){vec2 q=U*2.-1.;float a=exp(-abs(q.x)*4.2)*smoothstep(1.,.55,abs(q.y))*(.7+.5*n2(vec2(q.x*5.,q.y*4.+t*4.)))*smoothstep(1.,.5,abs(q.x));gl_FragColor=vec4(mix(vec3(.2,.35,1.),vec3(.35,.95,1.),a)*a*.8,a*.12);}' });
  const dark = new THREE.MeshBasicMaterial({ color: 0x0c0a22 }), gemM = new THREE.MeshBasicMaterial({ color: 0xd98cff }), edge = new THREE.LineBasicMaterial({ color: 0x9fe9ff }), lines = new THREE.EdgesGeometry(moon, 40), glow = new THREE.PlaneGeometry(2.8, 8.4).translate(0, -3.6, 0);
  return () => { const g = new THREE.Group(), add = (x) => { x.userData.oath = 1; g.add(x); return x; }; add(new THREE.Mesh(blade, bm)); add(new THREE.Mesh(moon, dark)); add(new THREE.Mesh(grip, dark)); add(new THREE.Mesh(gem, gemM)); if (!low) add(new THREE.LineSegments(lines, edge)); for (const r of [0, Math.PI / 2]) { const m = add(new THREE.Mesh(glow, gm)); m.rotation.y = r; m.renderOrder = 5; } return g; };
}

const RN = 40;      // points in a sword's trail
class Ribbon {
  constructor(scene, mat) {
    const g = this.g = new THREE.BufferGeometry(), idx = []; this.p = new Float32Array(RN * 6); this.u = new Float32Array(RN * 4); for (let i = 0; i < RN - 1; i++) { const b = i * 2; idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); }
    g.setAttribute('position', new THREE.BufferAttribute(this.p, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('uv', new THREE.BufferAttribute(this.u, 2).setUsage(THREE.DynamicDrawUsage)); g.setIndex(idx); this.m = new THREE.Mesh(g, mat); this.m.frustumCulled = false; this.m.visible = false; this.m.renderOrder = 6; scene.add(this.m); this.l = [];
  }
  // a = the hand, b = the tip. Fills in the curve between two frames, so a quick swing is still round
  push(a, b) {
    const L = this.l, q = L[0]; if (q && q.b.distanceTo(b) > 0.05) { const n = Math.min(5, Math.ceil(q.b.distanceTo(b) / 1.1)), len = a.distanceTo(b); for (let i = 1; i < n; i++) { const k = i / n, h = q.a.clone().lerp(a, k), d = q.b.clone().lerp(b, k).sub(h); d.setLength(len); L.unshift({ a: h, b: h.clone().add(d), t: 0 }); } }
    L.unshift({ a: a.clone(), b: b.clone(), t: 0 }); if (L.length > RN) L.length = RN;
  }
  step(dt, life = 0.26) {
    const L = this.l; for (const q of L) q.t += dt; while (L.length && L[L.length - 1].t > life) L.pop(); const n = L.length; this.m.visible = n > 1; if (n < 2) { if (n && L[0].t > 0.1) L.length = 0; return; }
    for (let i = 0; i < n; i++) { const q = L[i], x = q.t / life; this.p.set([q.a.x, q.a.y, q.a.z, q.b.x, q.b.y, q.b.z], i * 6); this.u.set([x, 0, x, 1], i * 4); } this.g.attributes.position.needsUpdate = this.g.attributes.uv.needsUpdate = true; this.g.setDrawRange(0, (n - 1) * 6);
  }
}

export class OathFX {
  // c: scene, camera, show, mfx, awk, fx, gfx, low, say, shake, ground, bolt
  constructor(c) { this.c = c; this.made = false; this.jobs = []; this.rocks = []; }
  make() {
    if (this.made) return false; this.made = true; const c = this.c, low = c.low, sky = SKY(low), quad = new THREE.PlaneGeometry(2, 2), add = (g, m, o = 4) => { const x = new THREE.Mesh(g, m); x.visible = false; x.frustumCulled = false; x.renderOrder = o; c.scene.add(x); return x; };
    this.sword = swordKit(low); const M = (frag, u = {}, o = {}) => new THREE.ShaderMaterial({ uniforms: { t: T, a: { value: 1 }, ...u }, ...PM, vertexShader: UV, fragmentShader: 'varying vec2 U;varying vec3 P;uniform float a;' + sky + frag, ...o });
    // a flat galaxy, torn at the edge. k = how far it has opened
    const DISK = `uniform float k,gate;void main(){vec2 q=U*2.-1.;float r=length(q);if(r>1.)discard;float w=f2(q*4.+t*.3),e=k*(.86+.14*w);if(r>e)discard;vec2 s=q/max(k,.05);vec3 c=gal(s*1.05,1.6)*1.15+stars(q*11.,.62)+stars(q*23.+5.,.72)*.6;
      float rim=smoothstep(.1,0.,e-r),al=mix(smoothstep(1.,.45,r/e),1.,gate);c=mix(c,vec3(.45,.8,1.),rim*(gate>.5?1.:.35));float A=a*clamp(al+rim*gate,0.,1.);gl_FragColor=vec4(c*A,A*.97);}`;
    this.disks = Array.from({ length: low ? 6 : 10 }, () => ({ m: add(quad, M(DISK, { k: { value: 0 }, gate: { value: 0 } }, { polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 }), 2), t: 0, d: 1 }));
    // the cut: a crescent with space in it, white along the outside
    const CS = 44, g = new THREE.BufferGeometry(), p = [], uv = [], ix = []; for (let i = 0; i <= CS; i++) { const x = i / CS, w = -1.5 + 3 * x; for (const [r, v] of [[0.28, 0], [1, 1]]) { p.push(S(w) * r, Math.cos(w) * r, 0); uv.push(x, v); } if (i < CS) { const b = i * 2; ix.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); } } g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix);
    this.arcs = Array.from({ length: low ? 7 : 12 }, () => ({ m: add(g, M(`uniform float u;void main(){float hd=1.-pow(1.-min(u*3.4,1.),2.),tl=pow(max(u-.28,0.)/.72,1.2);float x=U.x;if(x>hd||x<tl)discard;float s=(x-tl)/max(hd-tl,.001),w=pow(sin(3.1416*s),.6)*(.4+.6*s),y=U.y,n=f2(P.xy*5.+t);
      float b=smoothstep(1.-w,1.-w+.16,y+(n-.5)*.22*(1.-y));if(b<.01)discard;float e=smoothstep(.84,.97,y);vec3 c=gal(P.xy*1.1,3.)*1.7+stars(P.xy*8.,.5)*1.4;c=mix(c,vec3(.3,.75,1.),smoothstep(.6,.9,y)*.6);c=mix(c,vec3(.95,1.,1.),e);float A=b*(1.-smoothstep(.7,1.,u))*a;gl_FragColor=vec4(c*A*1.1,A*.85);}`, { u: { value: 0 } }), 7), t: 0, d: 1 }));
    // a black hole: the ball, the disc running round it, and the part of the disc you only see because the light bends
    this.holes = Array.from({ length: 4 }, () => ({ m: add(quad, M(`void main(){vec2 q=U*2.-1.;float r=length(q),th=atan(q.y,q.x);vec2 e=vec2(q.x,q.y*4.6+q.x*.5);float er=length(e),et=atan(e.y,e.x),b=f2(vec2(er*9.,et*1.6-t*4./max(er,.2)))*.7+f2(vec2(er*22.,et*3.-t*7.))*.3;
      float band=smoothstep(.36,.42,er)*smoothstep(1.,.6,er),front=step(e.y,0.)+step(.27,r),arc=smoothstep(.275,.3,r)*smoothstep(.5,.31,r)*(.6+.4*f2(vec2(r*20.,th*2.-t*3.)));
      vec3 hot=mix(vec3(.3,.1,1.),vec3(1.,.5,.95),smoothstep(.95,.5,er));hot=mix(hot,vec3(1.),smoothstep(.56,.4,er));vec3 c=hot*band*(.35+1.3*b)*min(front,1.)*(1.1-.4*q.x);c+=mix(vec3(.45,.3,1.),vec3(.9,.95,1.),smoothstep(.4,.29,r))*arc*1.1;c+=vec3(1.)*exp(-abs(r-.285)*110.);float core=smoothstep(.285,.27,r);
      c+=vec3(.3,.2,1.)*pow(max(0.,1.-r),3.)*.8*(1.-core);c*=smoothstep(1.,.85,r);gl_FragColor=vec4(c*a,clamp(max(core*(1.-band*step(e.y,0.)*.6),band*b*.8),0.,1.)*a);}`), 6), t: 0, d: 1 }));
    // the tail behind a thrown sword or a falling star: its head at the bottom of the picture
    this.tailM = M('void main(){vec2 q=vec2(U.x*2.-1.,U.y);float w=.9*(1.-q.y)+.06,n=f2(vec2(q.x*4.,q.y*5.-t*9.)),y=abs(q.x)/w,b=smoothstep(1.,.1,y+(n-.5)*.9*q.y)*pow(1.-q.y,1.2)*smoothstep(0.,.03,q.y);vec3 c=mix(vec3(.3,.12,1.),vec3(.2,.85,1.),smoothstep(.7,.2,y+q.y*.4));c=mix(c,vec3(1.),smoothstep(.4,0.,y)*(1.-q.y));c+=stars(vec2(q.x*3.,q.y*9.-t*6.),.6)*b;gl_FragColor=vec4(c*b,b*.55);}'); this.tailG = new THREE.PlaneGeometry(2, 1).translate(0, 0.5, 0);
    this.ribM = M('void main(){float x=U.x,y=U.y,f=pow(1.-x,1.4),n=f2(vec2(x*7.-t,y*4.)),b=smoothstep(.06+.6*x,.55+.35*x,y+(n-.5)*.35)*f;vec3 c=mix(vec3(.22,.08,.9),vec3(.1,.65,1.),smoothstep(.3,.7,n+y*.25));c+=vec3(1.,.4,.9)*smoothstep(.62,.8,n)*.7+stars(vec2(x*12.,y*5.),.6);c=mix(c,vec3(.95,1.,1.),smoothstep(.86-.1*f,.98,y));gl_FragColor=vec4(c*b*1.15,b*.7);}');
    this.capeM = (u) => new THREE.ShaderMaterial({ uniforms: { t: u.t, gone: u.gone, y0: u.y0, wind: u.wind }, side: THREE.DoubleSide, transparent: false,
      vertexShader: 'varying vec2 U;varying vec3 W;uniform float t,wind,y0;void main(){U=uv;float k=1.-uv.y;vec3 p=position;p.x*=1.+.55*k;p.z-=k*(.35+wind*2.3)+k*sin(t*(3.+wind*5.)-k*5.+p.x*1.4)*(.16+.34*wind);p.y+=min(wind,1.6)*k*k*.42;p.x+=k*sin(t*2.1-k*3.)*.12;vec4 w=modelMatrix*vec4(p,1.);w.y=max(w.y,y0+.08+.1*fract(p.x*3.));W=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
      fragmentShader: 'varying vec2 U;varying vec3 W;uniform float gone;' + sky + 'void main(){float k=1.-U.y,n=f2(vec2(U.x*6.,U.y*3.-t*.4)),e=k+(n-.5)*.75+pow(abs(U.x*2.-1.),6.)*.25*k;if(e>.93||n<gone*1.05-.02)discard;vec2 s=vec2(U.x-.5,(U.y-.45)*1.35)*1.9;vec3 c=gal(s,.7)*1.05+stars(s*5.,.6)+stars(s*11.+3.,.7)*.7;c=mix(c,vec3(.35,.65,1.),smoothstep(.76,.93,e));c+=vec3(.8,.95,1.)*smoothstep(.88,.93,e);gl_FragColor=vec4(c,1.);}' });
    this.haloM = (u) => M(`uniform float k;void main(){vec2 q=U*2.-1.;float r=length(q),th=atan(q.y,q.x);float w=t*.7,A=exp(-abs(r-.6)*70.)*step(.25,fract((th+w)/6.2832*3.)),B=exp(-abs(r-.72)*110.)*step(.5,fract((th-w*1.7)/6.2832*8.)),z=abs(fract(th/6.2832*8.+.5)-.5)/8.*6.2832*r,ln=.82+.16*cos(th*4.),C=smoothstep(.03*(1.-(r-.6)/(ln-.58)),0.,z)*step(.6,r)*step(r,ln)*.9;
      float g=exp(-abs(r-.62)*9.)*.35;vec2 m=q-vec2(cos(w*1.3),sin(w*1.3))*.72;float d=exp(-dot(m,m)*900.)*2.;vec3 c=vec3(.75,.97,1.)*(A+C)+vec3(.8,.5,1.)*B+mix(vec3(.2,.3,1.),vec3(.75,.25,1.),.5+.5*sin(th*2.+t))*g+vec3(1.)*d;float al=clamp(max(max(A,B),max(C,d)),0.,1.);c*=k;gl_FragColor=vec4(c,al*k*.6);}`, { t: u.t, k: u.halo });
    this.auraM = (u) => M('uniform float k;void main(){vec2 q=U*2.-1.;float r=length(q);if(r>1.)discard;vec3 c=gal(q,2.2)+stars(q*7.,.6);float A=k*smoothstep(1.,.35,r);gl_FragColor=vec4(c*A,A*.9);}', { t: u.t, k: u.aura }, { polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5 });
    this.capeG = new THREE.PlaneGeometry(1, 1, 8, 12).translate(0, -0.5, 0); this.quad = quad; this.rockG = new THREE.IcosahedronGeometry(0.55, 0); this.rockM = new THREE.MeshBasicMaterial({ color: 0xeafcff }); this.spare = []; return true;
  }
  // everything a body wears. Made once for each body
  fit(b) {
    this.make(); const f = b.f, u = b.u, mark = (m, o) => { m.userData.oath = 1; m.renderOrder = o; m.frustumCulled = false; return m; }, mesh = f.j.torso.children.find((m) => m.isMesh), g = mesh.geometry; if (!g.boundingBox) g.computeBoundingBox(); const B = g.boundingBox, w = B.max.x - B.min.x;
    b.sword = this.sword(); b.sword.visible = false; f.hand.R.add(b.sword);
    b.cape = mark(new THREE.Mesh(this.capeG, this.capeM(u)), 0); b.cape.scale.set(w * 1.12, (B.max.y - B.min.y) * 2.15, 1); b.cape.position.set((B.max.x + B.min.x) / 2, B.max.y - 0.1, B.min.z - 0.16); f.j.torso.add(b.cape);
    const H = f.parts.geos.head.boundingBox; b.halo = mark(new THREE.Mesh(this.quad, this.haloM(u)), 4); b.halo.scale.setScalar(2.7); b.halo.position.set(0, (H.min.y + H.max.y) / 2 + 0.35, H.min.z - 1.05); f.j.head.add(b.halo);
    b.aura = mark(new THREE.Mesh(this.quad, this.auraM(u)), 2); b.aura.rotation.x = -Math.PI / 2; b.aura.visible = false; this.c.scene.add(b.aura); b.rib = new Ribbon(this.c.scene, this.ribM); b.tip = V(); b.hold = V();
  }
  // every frame, after the body has been posed
  wear(s, dt) {
    const b = s.b, u = s.u, go = Math.hypot(s.vel.x, s.vel.z), busy = !s.is('on') && !s.is('rise') && !s.is('die'), k = (v, to, r) => v + (to - v) * (1 - Math.exp(-dt * r)), y = s.st.c.ground(s.pos.x, s.pos.z);
    u.wind.value = k(u.wind.value, s.is('die') ? 1.1 : Math.min(1, go / 22) + (busy ? 0.35 : 0) + s.gust, 6); s.gust *= Math.exp(-dt * 4); b.halo.visible = !s.n && u.halo.value > 0.01; u.halo.value = k(u.halo.value, s.sword.visible ? 1 + 0.5 * u.hot.value : 0, 7); b.cape.visible = !s.n || !this.c.low;
    u.aura.value = k(u.aura.value, s.is('die') || s.is('rise') ? 0 : (s.T || busy ? 0.95 : 0.4) * (s.n ? 0.7 : 1), 5); b.aura.visible = u.aura.value > 0.02; b.aura.position.set(s.pos.x, y + 0.14, s.pos.z); b.aura.scale.setScalar((s.n ? 2.4 : 3.4) * (0.6 + 0.4 * u.aura.value));
    if (s.sword.visible && (s.is('cut') || s.is('hurl') || s.is('call'))) { s.f.root.updateMatrixWorld(true); s.sword.localToWorld(b.tip.set(0, -6.6, 0)); s.sword.localToWorld(b.hold.set(0, -0.8, 0)); b.rib.push(b.hold, b.tip); } b.rib.step(dt);
  }
  off(b) { b.aura.visible = b.rib.m.visible = false; b.rib.l.length = 0; }

  // ---------- fire and forget ----------
  after(s, f) { if (this.jobs.length < 60) this.jobs.push({ t: s, f }); }
  old(l) { return l.reduce((a, b) => b.t < a.t ? b : a); }
  // o: n = which way it faces (up when left out), gate = a hard bright edge, open = how long it takes to open, spin, from = follows this (a function)
  disk(p, r, dur, o = {}) { this.make(); const d = this.old(this.disks), m = d.m; d.t = d.d = dur; d.r = r; d.open = o.open || 0.25; d.from = o.from || null; d.y = o.n ? 0 : 0.12 + Math.random() * 0.05; m.position.set(p.x, p.y + d.y, p.z); m.quaternion.setFromUnitVectors(V(0, 0, 1), o.n ? V().copy(o.n).normalize() : V(0, 1, 0)); m.scale.setScalar(r); m.material.uniforms.gate.value = o.gate ? 1 : 0; m.renderOrder = o.gate ? 4 : 2; return d; }
  // yaw = which way it cuts, lean = 0 straight up and down, PI/2 flat
  arc(p, yaw, lean, r, dur = 0.34, flip = false) { this.make(); const a = this.old(this.arcs), f = V(S(yaw), 0, Math.cos(yaw)), right = V(f.z, 0, -f.x), n = right.multiplyScalar(Math.cos(lean)).addScaledVector(V(0, 1, 0), S(lean)); if (flip) n.negate(); a.t = a.d = dur; a.m.position.copy(p); a.m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(V().crossVectors(f, n), f, n)); a.m.scale.setScalar(r); }
  hole(p, r, dur, o = {}) { this.make(); const h = this.old(this.holes); h.t = h.d = dur; h.r = r; h.from = o.from || null; h.m.position.copy(p); h.m.rotation.z = 0; h.tilt = o.tilt || 0; return h; }
  burst(p, n, v, size = 1) { const c = this.c; c.show.emit('star', p, { n, s: size, box: 0.6, v, life: 0.7, drag: 2.2, spin: 4, c: [0xffffff, 0x7fe9ff, 0xff9cf0, 0xa58cff] }); c.gfx.burst(p, c.low ? 3 : 6, v * 0.28, size * 1.5, 0.5); }
  // pulls in, then goes off
  nova(p, r) {
    const c = this.c; this.hole(p, r * 1.5, 0.42); for (let i = 0; i < (c.low ? 8 : 16); i++) { const d = V(Math.random() - 0.5, Math.random() - 0.35, Math.random() - 0.5).setLength(r * 1.7); c.awk.streak(p.clone().add(d), d.negate(), r * 1.1, 0.22, 0.24, i % 2 ? 0x7fe9ff : 0xc77dff); }
    this.after(0.3, () => { c.gfx.boom(p, r * 0.8, 0.7, 1); if (!c.low) c.gfx.boom(V(p.x + r * 0.5, p.y + r * 0.3, p.z - r * 0.3), r * 0.5, 0.55, 1); this.burst(p, 26, r * 5.5, 1.2); c.mfx.spin.wave(p, V(0, 1, 0), 0.6, r * 2.6, 0.45, 0x7fe9ff, { thick: 0.16 }); c.mfx.spin.wave(p, V(1, 0.4, 0.3), 0.6, r * 2, 0.4, 0xc77dff, { thick: 0.14 }); this.disk(V(p.x, c.ground(p.x, p.z), p.z), r * 2, 1.1, { open: 0.16 }); c.say('slam', 0.8, 0.9, p); c.shake(0.4, p); });
  }
  // a star falls on p
  rock(p, wait = 0) { this.make(); let m = this.spare.pop(); if (!m) { m = new THREE.Group(); m.add(new THREE.Mesh(this.rockG, this.rockM)); const a = new THREE.Mesh(this.tailG, this.tailM); a.scale.set(1.5, 11, 1); a.renderOrder = 6; a.frustumCulled = false; const b = a.clone(); b.rotation.y = Math.PI / 2; m.add(a, b); this.c.scene.add(m); } m.visible = false; const d = V(Math.random() - 0.5, 2.2, Math.random() - 0.5).normalize(); m.quaternion.setFromUnitVectors(V(0, 1, 0), d); this.rocks.push({ m, p: V().copy(p), d, t: -wait }); }
  tail(len = 9, w = 1.5) { this.make(); const g = new THREE.Group(); for (const r of [0, Math.PI / 2]) { const m = new THREE.Mesh(this.tailG, this.tailM); m.scale.set(w, len, 1); m.rotation.y = r; m.position.y = -6.4; m.renderOrder = 5; m.frustumCulled = false; g.add(m); } return g; }

  step(dt) {
    T.value += dt; if (!this.made) return; const c = this.c, cam = c.camera; for (let i = this.jobs.length - 1; i >= 0; i--) if ((this.jobs[i].t -= dt) <= 0) this.jobs.splice(i, 1)[0].f();
    for (const d of this.disks) { if (!(d.t > 0)) { if (d.m.visible) d.m.visible = false; continue; } d.t -= dt; const e = d.d - d.t, U = d.m.material.uniforms; d.m.visible = true; U.k.value = Math.max(0.02, out(e / d.open) * (U.gate.value ? ez(d.t / 0.22) : 1)); U.a.value = U.gate.value ? 1 : ez(d.t / Math.min(0.6, d.d * 0.5)); if (d.from) { const p = d.from(); d.m.position.set(p.x, p.y + d.y, p.z); } }
    for (const a of this.arcs) { if (!(a.t > 0)) { if (a.m.visible) a.m.visible = false; continue; } a.t -= dt; a.m.visible = true; a.m.material.uniforms.u.value = 1 - c01(a.t / a.d); }
    for (const h of this.holes) { if (!(h.t > 0)) { if (h.m.visible) h.m.visible = false; continue; } h.t -= dt; const e = h.d - h.t, k = out(e / Math.min(0.3, h.d * 0.45)) * ez(h.t / Math.min(0.16, h.d * 0.3)); h.m.visible = k > 0.01; h.m.scale.setScalar(Math.max(0.01, h.r * k)); h.m.quaternion.copy(cam.quaternion); if (h.from) h.m.position.copy(h.from()); }
    for (let i = this.rocks.length - 1; i >= 0; i--) {
      const r = this.rocks[i], L = 0.42; r.t += dt; if (r.t < 0) continue; const k = r.t / L; r.m.visible = k < 1; r.m.position.copy(r.p).addScaledVector(r.d, 46 * Math.max(0, 1 - k)); if (k < 1) continue; this.rocks.splice(i, 1); this.spare.push(r.m);
      c.gfx.boom(r.p, 1.7, 0.45, 1); this.burst(r.p, 7, 13, 0.8); c.mfx.shock(r.p, 7, 0.35, 0x7fe9ff); c.fx.cracks(r.p, 0.5); c.say('hit', 0.5, 0.7, r.p); c.shake(0.14, r.p);
    }
  }
}
