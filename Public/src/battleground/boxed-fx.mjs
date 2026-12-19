// What Boxed Up is made of (boxed.mjs decides when):
//   Dice   every block in it, in one draw call: an old stone cube that can turn red and wet, with eyes for dots that open and look about
//   Arms   the thick red cords the blocks hang on        Jaw   the thing that swallows them: two halves on a hinge, with teeth and an eye
//   Over   what's laid over the picture: the drawn panel that slides in, and the eyelids closing
//   Snap   the one picture taken for that panel: whoever is doing it, in between a lot of blocks
// Nothing is loaded and nothing is made while it plays.
import * as THREE from '/vendor/three/three.module.min.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), S = Math.sin, TAU = Math.PI * 2;
const NOISE = `float bh(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
  float bn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(bh(i),bh(i+vec3(1,0,0)),f.x),mix(bh(i+vec3(0,1,0)),bh(i+vec3(1,1,0)),f.x),f.y),mix(mix(bh(i+vec3(0,0,1)),bh(i+vec3(1,0,1)),f.x),mix(bh(i+vec3(0,1,1)),bh(i+vec3(1,1,1)),f.x),f.y),f.z);}`;
// a bump without a picture for it, and an eye: e = where in it (-1 to 1), o = how open, l = where it looks. Gives back colour and how much of it there is
const TOOLS = `vec3 bBump(vec3 vp,vec3 n,float h){vec3 sx=dFdx(vp),sy=dFdy(vp),r1=cross(sy,n),r2=cross(n,sx);float d=dot(sx,r1);vec3 g=sign(d)*(dFdx(h)*r1+dFdy(h)*r2);return normalize(abs(d)*n-g);}
  vec4 bEye(vec2 e,float o,vec2 l,out float lid){float f=max(1.-e.x*e.x,0.),d=abs(e.y+.1*f*(1.-o))-f*.66*o;lid=smoothstep(.34,.04,abs(d))*step(abs(e.x),1.25);float a=smoothstep(.03,-.03,d)*step(abs(e.x),1.),r=length(e-l);vec3 c=mix(vec3(.74,.7,.66),vec3(.5,.1,.08),smoothstep(.35,1.05,length(e)));c=mix(c,vec3(.34,.012,.015),smoothstep(.4,.36,r));c=mix(c,vec3(.7,.09,.05),smoothstep(.1,.0,abs(r-.27))*.6);c=mix(c,vec3(.004),smoothstep(.19,.16,r));c+=vec3(.9)*smoothstep(.1,.05,length(e-l-vec2(-.12,.14)));return vec4(c*(.45+.55*smoothstep(0.,.3,-d)),a);}`;
const patch = (m, key, vertA, vertB, frag, color, bump, spec) => {
  m.customProgramCacheKey = () => key; m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, m.userData.u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + vertA).replace('#include <begin_vertex>', '#include <begin_vertex>\n' + vertB);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + NOISE + TOOLS + frag).replace('#include <color_fragment>', color).replace('#include <normal_fragment_maps>', bump).replace('#include <specularmap_fragment>', spec);
  }; return m;
};

// ---------- blocks ----------
let boxGeo = null;
function box() {      // a cube with its corners rubbed off, that knows which number each side is
  if (boxGeo) return boxGeo; const g = new THREE.BoxGeometry(1, 1, 1, 5, 5, 5), p = g.attributes.position, n = g.attributes.normal, f = new Float32Array(p.count), R = 0.07, a = V(), b = V(), per = p.count / 6, num = [2, 5, 3, 4, 1, 6];
  for (let i = 0; i < p.count; i++) { a.fromBufferAttribute(p, i); for (const k of ['x', 'y', 'z']) if (Math.abs(Math.abs(a[k]) - 0.3) < 0.01) a[k] = Math.sign(a[k]) * 0.43; b.copy(a).clampScalar(-0.5 + R, 0.5 - R); a.sub(b); if (a.lengthSq() > 1e-8) { a.normalize(); n.setXYZ(i, a.x, a.y, a.z); p.setXYZ(i, b.x + a.x * R, b.y + a.y * R, b.z + a.z * R); } f[i] = num[Math.floor(i / per)]; }
  g.setAttribute('num', new THREE.BufferAttribute(f, 1)); return boxGeo = g;
}
const DIE = { t: { value: 0 }, look: { value: new THREE.Vector2() } };
let dieMat = null;
const dice = (low) => { if (dieMat) return dieMat; const m = new THREE.MeshPhongMaterial({ color: 0xffffff, specular: 0xffffff, shininess: 46 }); m.userData.u = DIE; return dieMat = patch(m, 'boxed-die' + low, 'attribute float num;attribute vec4 k;varying vec2 bU;varying vec3 bP;varying vec4 bK;varying float bN,bS;', 'bU=uv-.5;bN=num;bK=k;bP=position;bS=length(instanceMatrix[0].xyz);',
  `uniform float t;uniform vec2 look;varying vec2 bU;varying vec3 bP;varying vec4 bK;varying float bN,bS;float bH,bG;vec2 near2(vec2 a,vec2 b){return dot(a,a)<dot(b,b)?a:b;}
  // k = how red, how open the eyes are, a number of its own, how much light is coming out of it
  vec3 die(){float n=floor(bN+.5);vec3 q=bP*3.1+bK.z*7.;float a=bn(q*1.3),b=${low ? 'a' : 'bn(q*4.1+a*2.)'},cr=smoothstep(.07,.0,abs(bn(q*1.7+3.+b*.5)-.5)),edge=max(abs(bU.x),abs(bU.y));
   // stone: chipped, with lines cut along the sides
   vec2 g=abs(bU);float cut=smoothstep(.016,.006,abs(max(g.x,g.y)-.4)),ln=smoothstep(.02,.0,abs(fract((bU.x+bU.y*(bn(floor(q))>.5?1.:-1.))*2.+a*.8)-.5)-.0)*.6;vec3 st=mix(vec3(.15,.115,.05),vec3(.36,.29,.14),a*.55+b*.5);st*=1.-.62*max(cr,max(cut*.8,ln*.5));float hs=(b*.5+a*.35-cr*.5-cut*.45-ln*.25)*.03;
   // red: dark and wet, veins under the skin
   float ve=smoothstep(.1,.0,abs(bn(q*2.1+vec3(0.,t*.12,0.))-.5));vec3 rd=mix(vec3(.03,.0005,.002),vec3(.17,.004,.008),a*.6+b*.5);rd=mix(rd,vec3(.012,.0,.002),ve*.6);rd*=1.-.6*smoothstep(.4,.5,edge);float hr=(a*.5+b*.35+ve*.22)*.035;
   vec2 c=vec2(9.);float big=step(n,1.5),odd=mod(n,2.);if(odd>.5)c=bU;vec2 s=sign(bU+1e-4),o=bU-s*.25;if(n>1.5&&(s.x*s.y>0.||n>3.5))c=near2(c,o);if(n>5.5)c=near2(c,vec2(bU.x-s.x*.25,bU.y));
   float sz=mix(.135,.27,big),an=.5*sin(bK.z*40.+n*3.+floor(c.x*0.));vec2 e=mat2(cos(an),-sin(an),sin(an),cos(an))*c/sz;float bl=step(.93,fract(t*.31+bK.z*5.+n*.37)),lid,op=bK.y*(1.-bl*.9);vec4 ey=bEye(e,max(op,.06),look*.8+.12*vec2(sin(t*3.+bK.z*30.),cos(t*2.3+n)),lid);
   rd=mix(rd,vec3(.09,.0,.008),lid*.55);rd=mix(rd,mix(vec3(.012,.0,.002),ey.rgb,smoothstep(.05,.2,op)),ey.a);hr+=lid*.04-ey.a*.02;
   float dis=bn(q*2.3+9.)*.8+edge*.4,m=smoothstep(dis-.08,dis+.02,bK.x*1.3),rim=smoothstep(.16,.0,abs(bK.x*1.3-dis))*step(.01,bK.x)*step(bK.x,.99);bH=mix(hs,hr,m)*bS;bG=rim*1.6+bK.w*(.25+cr*2.5+cut*1.4);return mix(st,rd,m);}`,
  'diffuseColor.rgb=die();', 'normal=bBump(-vViewPosition,normal,bH);totalEmissiveRadiance+=mix(vec3(1.,.86,.5),vec3(1.,.07,.05),bK.x)*bG;', 'float specularStrength=mix(.04,.3,bK.x);'); };
export class Dice {
  constructor(n, low, layer = 0) { const g = box().clone(); this.N = n; this.k = new Float32Array(n * 4); g.setAttribute('k', new THREE.InstancedBufferAttribute(this.k, 4).setUsage(THREE.DynamicDrawUsage)); this.m = new THREE.InstancedMesh(g, dice(low), n); this.m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.m.frustumCulled = false; this.m.castShadow = layer === 0; this.m.layers.set(layer); this.o = new THREE.Object3D(); this.clear(); this.done(); }
  clear() { this.m.instanceMatrix.array.fill(0); this.any = false; }
  // p = the middle, s = how big, r = [x, y, z] turn or a quaternion, flat = squashed by this much
  put(i, p, s, r, red = 0, open = 0, light = 0, flat = 0) { if (!(s > 0.005)) return; const o = this.o; o.position.copy(p); if (r.isQuaternion) o.quaternion.copy(r); else o.rotation.set(r[0], r[1], r[2]); o.scale.set(s * (1 + flat * 0.5), s * (1 - flat), s * (1 + flat * 0.5)); o.updateMatrix(); this.m.setMatrixAt(i, o.matrix); this.k.set([red, open, (i * 0.377) % 1, light], i * 4); this.any = true; }
  done() { this.m.visible = this.any; this.m.instanceMatrix.needsUpdate = true; this.m.geometry.attributes.k.needsUpdate = true; }
}
export const clock = (t, lx, ly) => { DIE.t.value = t; DIE.look.value.set(lx, ly); FLESH.t.value = t; };
// one block on its own, for the picture in the menus
export function dieProp() { const g = new THREE.Group(), d = new Dice(1, false); d.put(0, V(), 2, [0.1, 0.1, 0.06], 1, 1); d.done(); clock(0.4, 0.1, 0); g.add(d.m); return g; }

// ---------- cords ----------
const FLESH = { t: { value: 0 } }, SEG = 18, RAD = 8;
let cordMat = null;
export class Arms {
  constructor(n, low) {
    if (!cordMat) { const m = new THREE.MeshPhongMaterial({ color: 0xffffff, specular: 0xffffff, shininess: 50 }); m.userData.u = FLESH; cordMat = patch(m, 'boxed-cord' + low, 'varying vec2 bU;varying vec3 bP;', 'bU=uv;bP=position;', 'uniform float t;varying vec2 bU;varying vec3 bP;float bH;', 'float bA=bn(vec3(bU.x*3.,bU.y*26.,3.)),bB=bn(vec3(bU.x*9.,bU.y*5.-t*.3,7.));diffuseColor.rgb=mix(vec3(.01,.0,.002),vec3(.085,.002,.006),bA*.5+bB*.5);bH=(bA*.5+bB*.6)*.07;', 'normal=bBump(-vViewPosition,normal,bH);', 'float specularStrength=.25;'); }
    const V0 = (SEG + 1) * (RAD + 1), g = this.g = new THREE.BufferGeometry(), ix = [], uv = new Float32Array(n * V0 * 2); this.N = n; this.V0 = V0; this.p = new Float32Array(n * V0 * 3); this.nn = new Float32Array(n * V0 * 3);
    for (let a = 0; a < n; a++) for (let i = 0; i <= SEG; i++) for (let j = 0; j <= RAD; j++) { const v = a * V0 + i * (RAD + 1) + j; uv[v * 2] = j / RAD + a; uv[v * 2 + 1] = i / SEG + a * 0.37; if (i < SEG && j < RAD) ix.push(v, v + RAD + 1, v + 1, v + 1, v + RAD + 1, v + RAD + 2); }
    g.setAttribute('position', new THREE.BufferAttribute(this.p, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('normal', new THREE.BufferAttribute(this.nn, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(ix);
    this.m = new THREE.Mesh(g, cordMat); this.m.frustumCulled = false; this.m.castShadow = true; this.q = Array.from({ length: 6 }, () => V()); this.clear(); this.done();
  }
  clear() { this.p.fill(0); this.any = false; }
  // from a to b, leaving a towards h (how far and which way it bulges), w = how thick
  put(i, a, h, b, w, t) {
    if (!(w > 0.01)) return; const [c, d, e, f, n, m] = this.q; this.any = true; let v = i * this.V0 * 3;
    for (let s = 0; s <= SEG; s++) { const u = s / SEG, k = 1 - u; c.set(0, 0, 0).addScaledVector(a, k * k).addScaledVector(h, 2 * u * k).addScaledVector(b, u * u); const wv = S(u * Math.PI) * 0.16 * w; c.x += S(u * 9 + t * 3 + i) * wv; c.y += S(u * 7 + t * 2.4 + i * 2) * wv; d.set(0, 0, 0).addScaledVector(a, -2 * k).addScaledVector(h, 2 * (k - u)).addScaledVector(b, 2 * u).normalize(); e.set(0.31, 0.9, 0.3).cross(d).normalize(); f.copy(d).cross(e); const r = w * (1.25 - 0.55 * u + 0.5 * u ** 6 + 0.14 * S(u * 23 - t * 7 + i));
      for (let j = 0; j <= RAD; j++) { const g = j / RAD * TAU; n.copy(e).multiplyScalar(Math.cos(g)).addScaledVector(f, S(g)); m.copy(c).addScaledVector(n, r); this.p[v] = m.x; this.nn[v++] = n.x; this.p[v] = m.y; this.nn[v++] = n.y; this.p[v] = m.z; this.nn[v++] = n.z; } }
  }
  done() { this.m.visible = this.any; if (this.any) this.g.attributes.position.needsUpdate = this.g.attributes.normal.needsUpdate = true; }
}

// ---------- the mouth ----------
const JAWU = { t: FLESH.t, open: { value: 1 }, look: DIE.look }; let jawGeo = null, jawMat = null;
function half() {
  if (jawGeo) return jawGeo; const s = new THREE.SphereGeometry(1, 44, 16, 0, TAU, 0, Math.PI / 2), P = [...s.attributes.position.array], N = [...s.attributes.normal.array], T = new Array(P.length / 3).fill(0), I = [...s.index.array];
  const add = (g) => { const b = P.length / 3; P.push(...g.attributes.position.array); N.push(...g.attributes.normal.array); for (let i = 0; i < g.attributes.position.count; i++) T.push(1); for (const i of g.index.array) I.push(b + i); };
  for (let i = 0; i < 15; i++) { const a = (i - 7) / 7 * 2, l = 0.2 + 0.13 * Math.abs(S(i * 2.4)) + (i % 5 === 2 ? 0.12 : 0), g = new THREE.ConeGeometry(0.075, l, 6); g.rotateX(Math.PI).translate(0, -l / 2 + 0.05, 0).rotateZ(0.14 * S(i * 5)).translate(S(a) * 0.94, 0, Math.cos(a) * 0.94); add(g); }
  const g = jawGeo = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('tooth', new THREE.Float32BufferAttribute(T, 1)); g.setIndex(I); return g;
}
export class Jaw {
  constructor(low) {
    if (!jawMat) { const m = new THREE.MeshPhongMaterial({ color: 0xffffff, specular: 0xffffff, shininess: 34, side: THREE.DoubleSide }); m.userData.u = JAWU; const fold = 'float fold(vec3 d){float a=atan(d.x,d.z),w=bn(d*2.2+vec3(0.,t*.6,0.));return (1.-abs(2.*bn(vec3(a*3.4+w*1.3,d.y*1.1,2.))-1.))*.65+w*.5;}';
      jawMat = patch(m, 'boxed-jaw' + low, 'attribute float tooth;uniform float t;varying vec3 bP;varying float bT;' + NOISE + fold, 'bP=position;bT=tooth;if(tooth<.5)transformed*=1.+.2*(fold(position)-.55);', 'uniform float t,open;uniform vec2 look;varying vec3 bP;varying float bT;float bH;' + fold,
        `float bF=fold(bP),bA=bn(bP*9.);vec3 bC=mix(vec3(.008,.0,.001),vec3(.12,.002,.007),smoothstep(.35,1.05,bF)*.85+bA*.2);bH=bF*.5+bA*.06;vec3 bD=normalize(bP-vec3(0.,.1,0.));vec2 bE=vec2(bD.x,(bD.y-.66)*1.25)/.36;if(bT<.5&&bD.z>0.){float bl;vec4 y=bEye(bE,open,look*.7,bl);bC=mix(bC,vec3(.06,.0,.006),bl*.6);bC=mix(bC,y.rgb,y.a);bH+=bl*.1-y.a*.05;}
        if(bT>.5){bC=mix(vec3(.5,.45,.36),vec3(.16,.02,.02),smoothstep(-.1,.04,bP.y));bH=0.;}if(!gl_FrontFacing&&bT<.5)bC*=.3;diffuseColor.rgb=bC;`, 'normal=bBump(-vViewPosition,normal,bH);', 'float specularStrength=gl_FrontFacing?.2:.05;'); }
    this.m = new THREE.Group(); this.h = [1, -1].map((s) => { const p = new THREE.Group(), o = new THREE.Mesh(half(), jawMat); o.position.z = 1; o.scale.y = s; o.castShadow = true; o.frustumCulled = false; p.position.z = -1; p.add(o); this.m.add(p); return p; }); this.m.visible = false;
  }
  // wide = how far open, in radians. eye = how open the eye is
  put(p, yaw, size, tall, wide, eye) { this.m.visible = size > 0.02; this.m.position.copy(p); this.m.rotation.y = yaw; this.m.scale.set(size, size * tall, size); this.h[0].rotation.x = -wide; this.h[1].rotation.x = wide * 0.55; JAWU.open.value = eye; }
}

// ---------- the picture for the panel ----------
export class Snap {
  constructor(low) { this.rt = new THREE.WebGLRenderTarget(low ? 384 : 576, low ? 270 : 405, { samples: low ? 0 : 4 }); this.cam = new THREE.PerspectiveCamera(46, 64 / 45, 0.1, 60); this.cam.layers.set(1); this.d = new Dice(13, low, 1); this.m = this.d.m; this.m.visible = false; }
  // W(side, up, ahead) = a place around them. l = the film's own lights
  take(r, scene, e, W, l) {
    const c = this.cam, d = this.d, on = [], bg = scene.background, col = new THREE.Color(), al = r.getClearAlpha(), rt = r.getRenderTarget(); c.position.copy(W(0.5, 4.9, 6.4)); c.up.set(0.16, 1, 0); c.lookAt(W(0, 3.3, 0)); d.clear();
    const at = [[-2.5, 1.2, 2.7, 1.5, 1], [-2.15, 2.75, 2.5, 1.45, 1], [-2.5, 4.3, 2.2, 1.35, 1], [-1.0, 1.0, 3.2, 1.25, 1], [-3.7, 3.4, 1.4, 1.5, 0], [2.5, 1.5, 2.4, 1.6, 1], [2.85, 3.2, 1.9, 1.5, 1], [2.2, 4.8, 0.9, 1.2, 0], [1.2, 0.8, 3.1, 1.2, 1], [3.7, 4.7, 0.4, 1.4, 0], [-1.6, 6, -1, 1.2, 0], [0.3, 0.7, 3.8, 0.8, 1], [-3.4, 5.6, 0.2, 1.3, 0]];
    const yaw = Math.atan2(c.position.x - W(0, 0, 0).x, c.position.z - W(0, 0, 0).z); at.forEach(([x, y, z, s], i) => d.put(i, W(x, y, z), s, [0.25 * S(i * 3.1), yaw + 0.5 * S(i * 1.7) + (i % 3 === 1 ? -Math.PI / 2 : 0), 0.2 * S(i * 2.3)], 1, 1)); d.done(); d.m.visible = true;
    e.f.root.traverse((o) => { if (o.isMesh && !o.layers.test(c.layers)) { o.layers.enable(1); on.push(o); } }); const put = (o, v, i, p) => { o.color.setRGB(...v); o.intensity = i; if (p) { o.position.copy(p); o.target.position.copy(W(0, 3, 0)); o.target.updateMatrixWorld(); } }; put(l.hemi, [1, 0.95, 0.9], 1.5); put(l.key, [1, 0.96, 0.84], 3.4, W(-5, 9, 7)); put(l.rim, [1, 0.9, 0.7], 5, W(4, 7, -9));
    r.getClearColor(col); scene.background = null; r.setClearAlpha(0); r.setRenderTarget(this.rt); r.clear(); try { r.render(scene, c); } finally { r.setRenderTarget(rt); r.setClearColor(col, al); scene.background = bg; for (const o of on) o.layers.disable(1); d.m.visible = false; }
  }
}
// ---------- laid over the picture ----------
export class Over {
  constructor() {
    this.u = { asp: { value: 1.78 }, pan: { value: 0 }, lid: { value: 0 }, t: { value: 0 }, pic: { value: null } };
    this.m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: this.u, transparent: true, depthTest: false, depthWrite: false, vertexShader: 'uniform float asp;varying vec2 q;void main(){q=vec2(position.x*asp,position.y);gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'varying vec2 q;uniform float asp,pan,lid,t;uniform sampler2D pic;' + NOISE + `
  vec4 px(vec2 u){vec4 c=texture2D(pic,u);return vec4(pow(max(c.rgb,0.),vec3(.4545)),c.a);}float lum(vec4 c){return mix(1.4,dot(c.rgb,vec3(.5,.35,.15)),c.a);}
  // like a drawn frame: flat steps of colour, pen lines round everything, light pouring in from behind
  vec3 art(vec2 u){vec2 z=(u-.5)*(.97+.02*sin(t*.9))+.5+vec2(.006*sin(t*1.3),0.),e=vec2(.0026,.0037);vec4 c=px(z);float a=lum(px(z+vec2(e.x,0.))),b=lum(px(z-vec2(e.x,0.))),d=lum(px(z+vec2(0.,e.y))),f=lum(px(z-vec2(0.,e.y)));float ed=smoothstep(.1,.3,abs(a-b)+abs(d-f));vec2 p=(u-vec2(.42,.85))*vec2(1.42,1.);float an=atan(p.y,p.x),ray=bn(vec3(an*9.,1.,floor(t*9.)*.7));vec3 bg=mix(vec3(1.,.98,.86),vec3(.86,.82,.66),smoothstep(.2,1.,length(p))*.8+.25*ray);float l=dot(c.rgb,vec3(.3,.59,.11)),s=floor(l*5.+.5+.35*(bn(vec3(u*90.,2.))-.5))/5.;vec3 k=c.rgb/(l+.02)*(s+.02);k=mix(k,c.rgb,.35);k=mix(bg,k,smoothstep(.3,.7,c.a));k=mix(k,vec3(.05,.0,.02),ed*.85);k+=vec3(1.,.93,.75)*.5*exp(-length(p)*2.6);return k;}
  void main(){vec3 o=vec3(0.);float A=0.;
   if(pan>.001){vec2 d=(q-vec2(asp-.6+(1.-pan)*1.6,-.12))/vec2(.66,.46);d.x-=d.y*.09;float m=max(abs(d.x),abs(d.y));if(m<1.035){A=1.;o=m>1.||d.x<-.985?vec3(.02,.0,.01):art(d*.5+.5);}}
   if(lid>.001){vec2 n=normalize(vec2(.56,.83));vec2 p=q-vec2(.12,-.04);float s=dot(p,n),a=dot(p,vec2(n.y,-n.x)),g=(1.-lid)*1.75*(1.-.1*a*a)-.012,w=bn(vec3(a*1.6,s*9.,1.))*.6+bn(vec3(a*5.,s*30.,4.))*.4,e=abs(s+.03*sin(a*2.))-g;float k=smoothstep(-.012,.012,e),sh=smoothstep(-.3,0.,e)*.65;vec3 c=s>0.?mix(vec3(.012,0.,.003),vec3(.14,.0,.012),smoothstep(.2,1.6,e)*w*1.4):mix(vec3(.04,.0,.006),vec3(.42,.005,.03),smoothstep(0.,1.3,e)*(.5+.6*w));c+=vec3(.35,.03,.05)*smoothstep(.05,.0,abs(e-.02))*(.3+.5*w)*(s>0.?.4:1.);o=mix(o*(1.-sh),c,k);A=max(A*(1.-k)+k,sh);if(k<.999&&A>0.&&pan<.001)o=c*k/max(A,.001);}
   gl_FragColor=vec4(o,A);}` })); this.m.frustumCulled = false; this.m.renderOrder = 95; this.m.visible = false;
  }
  set(pan, lid, t, asp) { const u = this.u; u.pan.value = pan; u.lid.value = lid; u.t.value = t; u.asp.value = asp; this.m.visible = pan > 0.001 || lid > 0.001; }
}
