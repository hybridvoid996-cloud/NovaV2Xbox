// Wildstone's own effects. Everything here is rock, vines and forest, and nearly all of it is solid:
//   spike    a spike of rock (or a broken column) bursting out of the floor      ring    a ring of them, leaning outward
//   tree     a whole tree that grows in half a second                            grove   grass, ferns and flowers
//   stone    a boulder, a jaw, an island or a slab you can move about            vine    a vine from one place to another
//   coil     a vine wound round something                                       hit     a flat drawing of rock breaking
//   cut      a crescent of chipped stone following a punch                       patch   split, mossy ground
//   chips    loose bits of rock flying about                                     leaves  loose leaves, blowing
// Fixed pools, reused. Nothing here costs anything while it isn't showing.
import * as THREE from '/vendor/three/three.module.min.js';
import { Shape, rockFaces, dice, rockMat, ROCK, WOOD, LEAF, GLOW, PETAL, DARK } from './stone-shapes.mjs?v=4';

const c01 = (v) => v < 0 ? 0 : v > 1 ? 1 : v, out = (v) => 1 - (1 - v) ** 3, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), rnd = (a, b) => a + Math.random() * (b - a), TAU = Math.PI * 2;
export const GREY = 0x8d989c, MOSS = 0x3fae2a, LEAFY = 0x6fe03a, PALE = 0xe6ffc8;
// shoots up, goes a little too far, settles
const pop = (u) => u >= 1 ? 1 : 1 + 2.2 * (u - 1) ** 3 + 1.2 * (u - 1) ** 2;

// ---------- the shapes ----------
const treeGeo = (seed) => {
  const S = new Shape(), R = dice(seed), lean = R(-0.06, 0.06); S.limb([[0, -0.06, 0], [lean * 0.3, 0.16, 0.01], [lean, 0.36, -0.02], [lean * 1.6, 0.6, 0.01], [lean * 1.4, 0.82, 0]], [0.085, 0.052, 0.044, 0.034, 0.012], WOOD, 7);
  for (let i = 0; i < 5; i++) { const w = i / 5 * TAU + R(-0.3, 0.3); S.limb([[Math.cos(w) * 0.03, 0.08, Math.sin(w) * 0.03], [Math.cos(w) * 0.1, 0.02, Math.sin(w) * 0.1], [Math.cos(w) * 0.19, -0.04, Math.sin(w) * 0.19]], [0.034, 0.024, 0.008], WOOD, 5); }
  const top = [[0, 0.83, 0, 0.2]]; for (let i = 0; i < 4; i++) { const w = i / 4 * TAU + R(-0.4, 0.4), h = R(0.5, 0.66), r = R(0.17, 0.25); S.limb([[lean, h - 0.14, 0], [Math.cos(w) * r * 0.6, h - 0.02, Math.sin(w) * r * 0.6], [Math.cos(w) * r, h + 0.05, Math.sin(w) * r]], [0.024, 0.016, 0.008], WOOD, 5); top.push([Math.cos(w) * r, h + 0.08, Math.sin(w) * r, R(0.13, 0.19)]); }
  top.forEach(([x, y, z, r], i) => { S.bush(seed * 7 + i, [x + lean, y, z], [r, r * 0.74, r]); for (let j = 0; j < 7; j++) { const w = R(0, TAU), e = R(-0.5, 0.9), q = Math.cos(e); S.leaf([x + lean + Math.cos(w) * q * r * 0.85, y + Math.sin(e) * r * 0.62, z + Math.sin(w) * q * r * 0.85], [Math.cos(w) * q, Math.sin(e) * 0.6 - 0.15, Math.sin(w) * q], [0, 1, 0.1], 0.075, 0.026); } }); return S.geo();
};
const tuftGeo = (seed, flower) => {
  const S = new Shape(), R = dice(seed); for (let i = 0; i < 8; i++) { const w = i / 8 * TAU + R(-0.3, 0.3), o = R(0.25, 0.75), h = R(0.55, 1); S.leaf([Math.cos(w) * 0.06, 0, Math.sin(w) * 0.06], [Math.cos(w) * o, 1, Math.sin(w) * o], [Math.cos(w), 0.3, Math.sin(w)], h, 0.075); }
  if (flower) for (let i = 0; i < 2; i++) { const x = R(-0.22, 0.22), z = R(-0.22, 0.22), y = R(0.75, 1.15); S.limb([[x * 0.3, 0, z * 0.3], [x, y, z]], [0.02, 0.014], LEAF, 3); for (let j = 0; j < 5; j++) { const w = j / 5 * TAU; S.leaf([x, y, z], [Math.cos(w), 0.55, Math.sin(w)], [0, 1, 0.01], 0.24, 0.085, PETAL); } S.rock(3, [x, y + 0.05, z], [0.06, 0.05, 0.06], [0, 0, 0], GLOW, 6); } return S.geo();
};
const spikeGeo = (seed, sharp) => { const S = new Shape(); S.spike(seed, [0, 0, 0], [1, 1, 1], [0, 0, 0], 0, 6, sharp); S.spike(seed + 5, [0.34, 0, 0.12], [0.6, sharp ? 0.5 : 0.62, 0.6], [0.1, 1, -0.16], 0, 5, sharp); S.spike(seed + 9, [-0.3, 0, -0.16], [0.5, 0.36, 0.5], [-0.12, 2, 0.2], 0, 5, 1); return S.geo(); };
const boulderGeo = () => { const S = new Shape(); S.rock(11, [0, 0, 0], 1, [0, 0, 0], 0, 20); S.rock(12, [0.5, 0.34, 0.3], 0.5, [1, 0, 0]); S.rock(13, [-0.5, -0.36, 0.2], 0.52, [0, 1, 0]); S.rock(14, [0.1, -0.3, -0.6], 0.48, [0, 0, 1]); for (const [w, s] of [[0.2, 1], [2.3, -1], [4.3, 1]]) { const L = []; for (let i = 0; i < 9; i++) { const u = i / 8, e = -1 + 2.1 * u, a = w + s * u * 1.3, q = Math.cos(e) * 1.03; L.push([Math.cos(a) * q, Math.sin(e) * 1.0, Math.sin(a) * q]); } S.vine(L, 0.055, 40 + w * 10 | 0, 2, 4.4); } return S.geo(); };
// half of a trap: a slab of rock standing up, with teeth along its inside (towards +z)
const jawGeo = () => { const S = new Shape(); for (let i = 0; i < 5; i++) { const x = (i - 2) * 0.36, h = [0.82, 1.06, 1.2, 1.0, 0.8][i]; S.block(20 + i, [x, h * 0.48, -0.16 + 0.05 * Math.abs(i - 2)], [0.24, h * 0.62, 0.24], [0.04 * (i - 2), 0.05 * i, 0.06 * (i - 2)]); } for (let i = 0; i < 4; i++) for (const y of [0.3, 0.66, 0.98]) if (y < 0.9 || (i > 0 && i < 3)) S.spike(30 + i, [(i - 1.5) * 0.36, y, 0.02], [0.2, 0.36, 0.2], [Math.PI / 2 - 0.15, 0, 0]); S.vine(Array.from({ length: 10 }, (_, i) => [(i - 4.5) * 0.2, 0.35 + 0.5 * Math.sin(i * 0.8) ** 2, -0.42 - 0.04 * Math.sin(i)]), 0.045, 9, 1, 4); return S.geo(); };
// a whole hill, torn out of the ground: grass and trees on top, roots hanging out of the bottom
const isleGeo = () => {
  const S = new Shape(), R = dice(77); S.rock(50, [0, -0.1, 0], [0.98, 0.42, 0.98], [0, 0, 0], 0, 22); S.rock(51, [0.05, -0.42, 0], [0.7, 0.5, 0.7], [0, 1, 0], 0, 18); S.rock(52, [-0.02, -0.78, 0.04], [0.4, 0.52, 0.4], [0, 2, 0], 0, 14); S.spike(53, [0, -0.95, 0], [0.36, 0.62, 0.36], [Math.PI, 0, 0]);
  S.rock(54, [-0.1, 0.34, -0.08], [0.52, 0.52, 0.5], [0, 0, 0], 0, 16); S.rock(55, [-0.06, 0.72, -0.1], [0.3, 0.44, 0.28], [0.1, 0.5, 0.1], 0, 13); S.spike(56, [-0.08, 0.95, -0.1], [0.24, 0.4, 0.24], [0, 0, 0.06]);
  for (let i = 0; i < 9; i++) { const w = i / 9 * TAU + R(-0.2, 0.2), r = R(0.6, 0.82), h = R(0.2, 0.36), y = 0.12; S.limb([[Math.cos(w) * r, y, Math.sin(w) * r], [Math.cos(w) * r, y + h * 0.6, Math.sin(w) * r]], [0.03, 0.015], WOOD, 5); S.bush(60 + i, [Math.cos(w) * r, y + h * 0.85, Math.sin(w) * r], [h * 0.46, h * 0.5, h * 0.46], 14); }
  for (let i = 0; i < 8; i++) { const w = i / 8 * TAU, r = R(0.3, 0.75); S.limb([[Math.cos(w) * r, -0.45, Math.sin(w) * r], [Math.cos(w) * r * 1.1, -0.8, Math.sin(w) * r * 1.1], [Math.cos(w + 0.3) * r * 0.9, -1.15, Math.sin(w + 0.3) * r * 0.9], [Math.cos(w + 0.2) * r, -1.5, Math.sin(w + 0.2) * r]], [0.035, 0.026, 0.016, 0.004], WOOD, 5); } return S.geo();
};
const slabGeo = () => { const S = new Shape(); S.block(90, [0, 0, 0], [1, 0.2, 1], [0, 0, 0], 0, 0.5); S.block(91, [0.4, 0.14, -0.3], [0.45, 0.14, 0.4], [0.05, 0.4, 0]); S.block(92, [-0.45, 0.12, 0.35], [0.4, 0.14, 0.36], [0, 0.9, 0.05]); for (let i = 0; i < 7; i++) { const w = i * 0.9; S.limb([[Math.cos(w) * 0.8, -0.1, Math.sin(w) * 0.8], [Math.cos(w) * 0.9, -0.4, Math.sin(w) * 0.9], [Math.cos(w) * 0.85, -0.7, Math.sin(w) * 0.85]], [0.04, 0.025, 0.005], WOOD, 4); } return S.geo(); };
// a vine: three strands twisted together, with leaves. x,y = round the strand, z = along it, lf = a leaf's own shape
function vineGeo(seg) {
  const P = [], N = [], K = [], L = [], H = [], add = (x, y, z, k, l, h) => { P.push(x, y, z); N.push(x, y, 0); K.push(k); L.push(...l); H.push(h); }, S = 5;
  for (let s = 0; s < 3; s++) for (let i = 0; i < seg; i++) for (let j = 0; j < S; j++) { const p = (a, b) => add(Math.cos(a / S * TAU), Math.sin(a / S * TAU), b / seg, 1, [0, 0, 0], s); p(j, i); p(j + 1, i); p(j + 1, i + 1); p(j, i); p(j + 1, i + 1); p(j, i + 1); }
  const R = dice(5), n = Math.round(seg * 0.9); for (let i = 1; i < n; i++) { const z = (i + R(-0.3, 0.3)) / n, w = i * 2.4, l = R(0.8, 1.3), D = V(Math.cos(w), Math.sin(w), 0.7).normalize(), X = V(0, 0, 1).cross(D).normalize(), m = D.clone().multiplyScalar(l * 0.45), a = m.clone().addScaledVector(X, 0.34 * l), b = m.clone().addScaledVector(X, -0.34 * l), t = D.clone().multiplyScalar(l), q = [[0, 0, 0], a.toArray(), m.toArray(), a.toArray(), t.toArray(), m.toArray(), [0, 0, 0], m.toArray(), b.toArray(), m.toArray(), t.toArray(), b.toArray()]; q.forEach((v, j) => add(Math.cos(w), Math.sin(w), z, 2, v, j < 6 ? 0.3 : -0.3)); }
  const g = new THREE.BufferGeometry(), A = (k, a, c) => g.setAttribute(k, new THREE.Float32BufferAttribute(a, c)); A('position', P, 3); A('normal', N, 3); A('kind', K, 1); A('lf', L, 3); A('ph', H, 1); return g;
}
const vineMat = (U) => new THREE.ShaderMaterial({ side: THREE.DoubleSide, fog: false, uniforms: { t: U.t, hot: { value: 0 }, moss: { value: 1 }, L: { value: 1 }, R: { value: 0.2 }, grow: { value: 1 }, sag: { value: 0 }, amp: { value: 0.5 }, sd: { value: 0 }, tip: { value: 0.7 }, coil: { value: 0 }, turns: { value: 3 } },
  vertexShader: `attribute float kind,ph;attribute vec3 lf;varying float vK;varying vec3 vP,vN;uniform float t,L,R,grow,sag,amp,sd,tip,coil,turns;
vec3 C(float z){if(coil>0.){float w=z*turns*6.28318+sd,r=coil*(1.+.1*sin(z*9.+sd));return vec3(cos(w)*r,z*L,sin(w)*r);}float s=sin(3.14159*min(1.,z*1.02));return vec3(amp*s*sin(z*6.+sd+t*1.5),amp*s*cos(z*5.+sd*2.-t*1.2)-sag*4.*z*(1.-z),z*L);}
void main(){float z=position.z*grow;vec3 c=C(z),T=normalize(C(z+.012)-c),B=normalize(cross(abs(T.y)>.9?vec3(1.,0.,0.):vec3(0.,1.,0.),T)),Q=cross(T,B);float r=R*(1.-tip*pow(position.z,1.6))*smoothstep(1.02,.94,position.z);
vec3 n=B*normal.x+Q*normal.y,q;if(kind<1.5){float w=ph*2.0944+position.z*L/(R*6.);q=c+(B*cos(w)+Q*sin(w))*r*.62+n*r*.62;}else{q=c+n*r*.9+(B*lf.x+Q*lf.y+T*lf.z)*(R*2.6+.18)*min(1.,(grow-position.z)*8.+.25);n=normalize(n+T*ph+vec3(0.,.8,0.));}
vK=kind;vP=vec3(position.xy*R*3.,position.z*L*.6)*1.4;vN=mat3(modelMatrix)*n;gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.);}`,
  fragmentShader: 'varying float vK;varying vec3 vP,vN;uniform float t;' + ROCK + `void main(){vec3 N=normalize(vN);if(!gl_FrontFacing&&vK>1.5)N=-N;float l=dot(N,normalize(vec3(.35,.8,.45)))*.5+.5,gr=n3(vec3(vP.xy*5.,vP.z*2.));vec3 o=vK>1.5?leafC(.06+l*.8+(gr-.5)*.3):mix(mossC(.02+l*.66+(gr-.5)*.45),woodC(l),.25);o=mix(o,vec3(.75,1.,.45),hot*smoothstep(.45,.7,gr));gl_FragColor=vec4(o,1.);}` });

// ---------- flat drawings ----------
const VERT = 'varying vec2 vUv;varying vec3 vP;void main(){vUv=uv;vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
const flat = (fs, o = {}) => Object.assign(new THREE.ShaderMaterial({ transparent: true, depthWrite: false, premultipliedAlpha: true, side: THREE.DoubleSide, uniforms: { t: { value: 0 }, a: { value: 1 }, u: { value: 0 }, sd: { value: 0 }, k: { value: 0 }, hot: { value: 0 }, moss: { value: 1 } }, vertexShader: VERT, fragmentShader: 'varying vec2 vUv;varying vec3 vP;uniform float t,a,u,sd,k;' + ROCK + 'vec2 cell(vec2 p){vec2 i=floor(p),f=fract(p);float a0=9.,b0=9.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 g=vec2(float(x),float(y)),o=vec2(h3(vec3(i+g,sd)),h3(vec3(i+g,sd+5.)));float d=length(g+o-f);if(d<a0){b0=a0;a0=d;}else b0=min(b0,d);}return vec2(b0-a0,a0);}\n' + fs }), o);

export class StoneFX {
  constructor(scene, fx, low) {
    this.scene = scene; this.fx = fx; this.low = low; this.t = 0; this.M = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.X = V(); this.Y = V(); this.e = new THREE.Euler(); const U = this.U = { t: { value: 0 }, hot: { value: 0 }, gone: { value: 0 } }, many = (n, f) => Array.from({ length: n }, f);
    const mat = this.mat = rockMat(U, 0.55, 1), own = (s, moss = 1) => rockMat({ t: U.t }, s, moss);
    // ---- things that come up out of the floor, stay a while and go back. Each kind is drawn in one go ----
    const pool = (geo, n, m = mat) => { const o = new THREE.InstancedMesh(geo, m, n); o.frustumCulled = false; o.visible = false; o.castShadow = !low; scene.add(o); return { m: o, n, i: 0, L: many(n, () => ({ t: -1, p: V(), q: new THREE.Quaternion(), s: V(), d: 1, w: 0, up: 0.1, grow: false })), on: false }; };
    this.pools = { sharp: pool(spikeGeo(1, 1), low ? 40 : 90), block: pool(spikeGeo(3, 0), low ? 16 : 34), treeA: pool(treeGeo(2), low ? 5 : 10), treeB: pool(treeGeo(9), low ? 5 : 10), tuft: pool(tuftGeo(4, false), low ? 30 : 90), bloom: pool(tuftGeo(6, true), low ? 12 : 34) };
    // ---- things that get carried, thrown and dropped ----
    const held = (geo, n, s) => many(n, () => { const m = new THREE.Mesh(geo, own(s)); m.visible = false; m.frustumCulled = false; m.castShadow = true; scene.add(m); return { m, p: V(), q: new THREE.Quaternion(), r: 1, on: false, hot: 0 }; });
    this.held = { boulder: held(boulderGeo(), low ? 3 : 5, 1.6), jaw: held(jawGeo(), 2, 2.4), isle: held(isleGeo(), 1, 3.4), slab: held(slabGeo(), low ? 3 : 5, 1.8) };
    // ---- vines ----
    const vg = vineGeo(low ? 16 : 30); this.vines = many(low ? 9 : 16, (_, i) => { const m = new THREE.Mesh(vg, vineMat(U)); m.visible = false; m.frustumCulled = false; m.castShadow = !low; m.material.uniforms.sd.value = i * 1.7; scene.add(m); return { m, left: 0 }; });
    // ---- drawings ----
    const add = (g, m, order) => { const o = new THREE.Mesh(g, m); o.visible = false; o.frustumCulled = false; o.renderOrder = order; scene.add(o); return o; }, item = (m) => ({ m, p: V(), s: 1, t: 0, d: 1 }), quad = new THREE.PlaneGeometry(2, 2);
    // rock breaking: hard triangles flying out, some loose ones past them, white in the middle
    this.hits = many(low ? 6 : 10, () => item(add(quad, flat(`float tr(float th,float N,float s,out float id,out float e){float x=(th/6.28318+.5)*N;id=h3(vec3(floor(x),s,1.));e=1.-abs(fract(x)-.5)*2.;return e;}
      void main(){vec2 q=vUv*2.-1.;float r=length(q),th=atan(q.y,q.x),i1,i2,e1,e2;float g=.3+.7*(1.-(1.-u)*(1.-u)*(1.-u)*(1.-u));tr(th,k,sd,i1,e1);tr(th+.21,k*1.8,sd+4.,i2,e2);float R=g*max(.2+(.2+.6*i1*i1)*e1,.16+(.16+.42*i2)*e2);float in0=step(r,R);
        float lp=step(.5,i1)*step(abs(r-g*(.72+.24*i1)),.045*(1.-u))*step(.45,e1);if(max(in0,lp)<.5)discard;float hole=smoothstep(.3,1.,u)*g*.75;if(r<hole*(.7+.5*e1*i1)&&lp<.5)discard;float z=r/max(R,.001);
        vec3 o=z<.42?vec3(1.):z<.56?vec3(.9,1.,.72):z<.7?vec3(.45,.9,.2):z<.88?mix(vec3(.46,.52,.53),vec3(.3,.35,.38),step(.5,h3(vec3(floor(th*k),sd,2.)))):vec3(.05,.08,.08);if(lp>.5)o=vec3(.16,.2,.22);float al=step(u,.9);gl_FragColor=vec4(o*al,al);}`), 7)));
    // a crescent of broken stone, sharp on the outside
    const ap = [], au = [], ai = []; for (let i = 0; i <= 40; i++) { const x = i / 40, w = -2 + 4 * x, th = Math.sin(Math.PI * x) ** 0.7; for (const s of [0, 1]) { const r = 1.06 - s * 0.5 * th; ap.push(Math.sin(w) * r, 0.2 * (s - 0.5) * th, Math.cos(w) * r); au.push(x, s); } if (i < 40) { const n = i * 2; ai.push(n, n + 1, n + 2, n + 2, n + 1, n + 3); } }
    const arc = new THREE.BufferGeometry(); arc.setAttribute('position', new THREE.Float32BufferAttribute(ap, 3)); arc.setAttribute('uv', new THREE.Float32BufferAttribute(au, 2)); arc.setIndex(ai);
    this.cuts = many(low ? 6 : 10, () => item(add(arc, flat(`void main(){float x=vUv.x,y=vUv.y,hd=u*2.1;float tr=smoothstep(hd,hd-.1,x)*smoothstep(hd-1.2,hd-.75,x);vec2 c=cell(vec2(x*15.,y*2.6));float tooth=abs(fract(x*9.+sd)-.5)*2.;float y0=.2*tooth*h3(vec3(floor(x*9.+sd),2.,sd));if(y<y0)discard;float keep=tr-y*.35-(1.-c.x)*.1;if(keep<.12+.5*u*c.y)discard;
      float q=.95-.85*y+(h3(vec3(floor(vec2(x*15.,y*2.6)),sd))-.5)*.4;vec3 o=y<y0+.09?vec3(1.):y<y0+.2?vec3(.72,1.,.38):stoneC(q);o=mix(o,vec3(.05,.08,.09),smoothstep(.09,.04,c.x)*step(y0+.2,y));o=mix(o,mossC(q+.1),step(.66,n3(vec3(x*7.,y*3.,sd)))*step(y0+.2,y));gl_FragColor=vec4(o,1.)*a;}`), 6)));
    // split ground: earth in pieces with light between them, and moss spreading over it
    const lay = { polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5 }, disc = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2);
    this.patches = many(low ? 3 : 5, () => item(add(disc, flat(`void main(){vec2 q=vUv*2.-1.;float r=length(q),th=atan(q.y,q.x);float e=(.8+.36*(fb(vec3(cos(th)*2.6,sin(th)*2.6,sd))-.5)*2.)*min(1.,u*9.+.1);if(r>e)discard;vec2 c=cell(q*k);float s=fb(vec3(q*k*.8,sd)),l=.34+.4*s+(h3(vec3(floor(c.y*9.),1.,sd))-.5)*.1;vec3 o=mix(woodC(l*.9),mossC(l+.12),smoothstep(.44,.5,s+.16*(1.-r)));
      float gap=smoothstep(.13,.05,c.x);float lit=smoothstep(.95,.2,r/e)*(1.-smoothstep(.5,.9,u));o=mix(o,mix(vec3(.03,.05,.04),mix(vec3(.3,.95,.2),vec3(.95,1.,.75),smoothstep(.07,.02,c.x)),lit),gap);o=mix(o,vec3(.04,.07,.05),smoothstep(e-.07,e-.02,r));float al=step(u*1.25-.25,n3(vec3(q*5.,sd))*.8+.2*(1.-r));gl_FragColor=vec4(o*al,al);}`, lay), 1)));
    // ---- loose bits ----
    this.CN = low ? 60 : 170; this.LN = low ? 50 : 160; const loose = (geo, n) => { const m = new THREE.InstancedMesh(geo, mat, n); m.frustumCulled = false; m.visible = false; scene.add(m); return { m, n, i: 0, on: false, L: many(n, () => ({ p: V(), v: V(), ax: V(), w: 0, sp: 0, s: 0, t: 0, d: 1, to: null, g: 1, go: 0 })) }; };
    this.bits = loose(new Shape().faces(rockFaces(21, 9), [0, 0, 0], [1, 0.8, 0.9]).geo(), this.CN); this.fly = loose(new Shape().leaf([0, 0, -0.5], [0, 0, 1], [0, 1, 0], 1, 0.3).geo(), this.LN);
  }
  _g(p) { return this.fx.ground(p.x, p.z); }
  _idle(l) { return l.reduce((a, b) => (b.t < a.t ? b : a)); }
  _put(k, p, s, o, yaw) {
    const P = this.pools[k], it = P.L[P.i++ % P.n]; it.p.copy(p); if (o.y === undefined) it.p.y = this._g(p); else it.p.y = o.y; it.s.copy(s); it.t = 0; it.w = o.wait || 0; it.up = o.up || 0.12; it.d = (o.dur || 1.2) + it.up; it.down = o.down || 0.3; it.grow = !!o.grow; it.p.y -= o.grow ? 0.05 : s.y * 0.06;
    const tl = o.lean || 0, w = o.dir === undefined ? yaw : o.dir; it.q.setFromAxisAngle(this.X.set(Math.cos(w), 0, -Math.sin(w)), tl); this.q.setFromAxisAngle(this.Y.set(0, 1, 0), yaw); it.q.multiply(this.q); P.on = true; return it;
  }
  // a spike of rock r wide and h high. o: lean (how far over, in radians), dir (which way), dur, wait, up (how long it takes to come out), block (a broken column instead)
  spike(p, r, h, o = {}) { return this._put(o.block ? 'block' : 'sharp', p, V(r * 2, h, r * 2), o, o.yaw === undefined ? Math.random() * TAU : o.yaw); }
  ring(p, R, n, r, h, o = {}) { if (this.low) n = Math.ceil(n * 0.6); const w0 = Math.random() * TAU; for (let i = 0; i < n; i++) { const w = w0 + i / n * TAU + rnd(-0.12, 0.12), q = V(p.x + Math.sin(w) * R * rnd(0.88, 1.12), 0, p.z + Math.cos(w) * R * rnd(0.88, 1.12)); this.spike(q, r * rnd(0.75, 1.25), h * rnd(0.65, 1.2), { lean: 0.5, ...o, dir: w, wait: (o.wait || 0) + (o.step || 0) * i }); } }
  tree(p, h, o = {}) { return this._put(Math.random() < 0.5 ? 'treeA' : 'treeB', p, V(h, h, h), { dur: 2, up: 0.4, down: 0.4, grow: true, ...o }, Math.random() * TAU); }
  // n plants scattered over a circle, springing up from the middle outward
  grove(p, R, n, o = {}) { if (this.low) n = Math.ceil(n * 0.4); for (let i = 0; i < n; i++) { const w = Math.random() * TAU, r = R * Math.sqrt(Math.random()), s = rnd(0.9, 1.9) * (o.s || 1); this._put(i % 4 === 3 ? 'bloom' : 'tuft', V(p.x + Math.sin(w) * r, 0, p.z + Math.cos(w) * r), V(s, s * rnd(0.8, 1.3), s), { dur: 2, up: 0.22, down: 0.35, grow: true, ...o, wait: (o.wait || 0) + r * 0.022 }, Math.random() * TAU); } }

  // something solid to move about: 'boulder', 'jaw', 'isle' or 'slab'. Set o.p, o.r and o.q every frame; drop(o) when done
  stone(p, r, kind = 'boulder') { const L = this.held[kind], o = L.find((x) => !x.on) || L[0]; o.p.copy(p); o.r = r; o.q.identity(); o.on = true; o.hot = 0; o.m.visible = true; o.m.position.copy(p); o.m.scale.setScalar(Math.max(0.001, r)); return o; }
  owns(o) { return !!o && Object.values(this.held).some((L) => L.includes(o)); }
  drop(o) { if (o) { o.on = false; o.m.visible = false; } }
  // a vine from a to b. Keep calling it. o: grow (how much of the way it has got), sag, amp (how much it sways), tip (how thin the end is), hot
  vine(i, a, b, r, o = {}) { const v = this.vines[i % this.vines.length], U = v.m.material.uniforms, L = a.distanceTo(b) || 0.01; v.left = 0.09; v.m.visible = true; v.m.position.copy(a); v.m.lookAt(b); U.L.value = L; U.R.value = r; U.grow.value = o.grow === undefined ? 1 : Math.max(0.01, o.grow); U.sag.value = o.sag || 0; U.amp.value = o.amp === undefined ? Math.min(1.2, L * 0.05) : o.amp; U.tip.value = o.tip === undefined ? 0.5 : o.tip; U.coil.value = 0; U.hot.value = o.hot || 0; }
  // wound round something standing at p: R from its middle, H high
  coil(i, p, R, H, r, o = {}) { const v = this.vines[i % this.vines.length], U = v.m.material.uniforms; v.left = 0.09; v.m.visible = true; v.m.position.copy(p); v.m.rotation.set(0, o.yaw || 0, 0); U.L.value = H; U.R.value = r; U.grow.value = o.grow === undefined ? 1 : Math.max(0.01, o.grow); U.coil.value = R; U.turns.value = o.turns || 3; U.tip.value = 0.5; U.hot.value = o.hot || 0; }
  hit(p, s, dur = 0.26, n = 9) { const o = this._idle(this.hits), U = o.m.material.uniforms; o.p.copy(p); o.m.position.copy(p); o.s = s; o.t = o.d = dur; U.k.value = n; U.sd.value = Math.floor(Math.random() * 40); return o; }
  cut(p, r, dur, rx, ry, rz, go = null) { const o = this._idle(this.cuts); o.m.position.copy(p); o.s = r; o.t = o.d = dur; o.m.rotation.set(rx, ry, rz, 'YXZ'); o.go = go; o.m.material.uniforms.sd.value = Math.floor(Math.random() * 40); return o; }
  patch(p, r, dur = 2) { const o = this._idle(this.patches), U = o.m.material.uniforms; o.m.position.set(p.x, this._g(p) + 0.12, p.z); o.s = r; o.t = o.d = dur; U.k.value = Math.max(3, r * 0.6); U.sd.value = Math.floor(Math.random() * 40); return o; }
  _throw(B, p, n, speed, size, o, leaf) {
    n = Math.min(this.low ? Math.ceil(n * 0.4) : n, B.n); const r = o.r || 0.4;
    for (let i = 0; i < n; i++) {
      const d = B.L[B.i++ % B.n], w = this.X.set(rnd(-1, 1), rnd(o.to || o.flat ? -0.6 : 0, 1), rnd(-1, 1)).normalize(); if (o.dir) w.multiplyScalar(o.wide === undefined ? 0.5 : o.wide).add(o.dir).normalize();
      d.p.copy(p).addScaledVector(w, o.to ? r * rnd(0.6, 1.1) : r * Math.random()); d.to = o.to || null; d.sp = speed; d.v.copy(w).multiplyScalar(o.to ? 0 : speed * rnd(0.35, 1.1)); d.ax.set(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).normalize(); d.w = Math.random() * 6; d.go = rnd(4, 14) * (leaf ? 0.7 : 1); d.s = size * rnd(0.4, 1.25); d.g = o.g === undefined ? leaf ? 0.12 : 1 : o.g; d.leaf = leaf; d.t = d.d = o.to ? rnd(0.3, 0.6) : (o.dur || (leaf ? 1.6 : 1.1)) * rnd(0.7, 1.3);
    } B.on = true;
  }
  // dir = mostly that way. to = a point they are pulled into instead, from r away
  chips(p, n, speed, size = 0.3, o = {}) { this._throw(this.bits, p, n, speed, size, o, false); }
  leaves(p, n, speed, size = 0.7, o = {}) { this._throw(this.fly, p, n, speed, size, o, true); }
  // everything goes back into the floor
  stop() { for (const k in this.pools) for (const o of this.pools[k].L) if (o.t >= 0) o.d = Math.min(o.d, o.t); for (const l of [this.hits, this.cuts, this.patches]) for (const o of l) o.t = Math.min(o.t, 0.1); }

  update(dt, cam) {
    this.t += dt; this.U.t.value = this.t; const M = this.M;
    for (const k in this.pools) {
      const P = this.pools[k]; if (!P.on) { if (P.m.visible) P.m.visible = false; continue; } P.on = false; P.m.visible = true;
      for (let i = 0; i < P.n; i++) {
        const o = P.L[i]; let u = 0; if (o.t >= 0) { P.on = true; if (o.w > 0) o.w -= dt; else { o.t += dt; u = pop(c01(o.t / o.up)); if (o.t > o.d) { const e = c01((o.t - o.d) / o.down); u *= 1 - e * e; if (e >= 1) o.t = -1; } } }
        if (u <= 0.001) { M.makeScale(0, 0, 0); } else if (o.grow) M.compose(o.p, o.q, this.Y.set(o.s.x * u, o.s.y * u, o.s.z * u)); else { this.X.set(0, -o.s.y * 1.02 * (1 - u), 0).applyQuaternion(o.q).add(o.p); M.compose(this.X, o.q, o.s); } P.m.setMatrixAt(i, M);
      } P.m.instanceMatrix.needsUpdate = true;
    }
    for (const k in this.held) for (const o of this.held[k]) if (o.on) { o.m.position.copy(o.p); o.m.quaternion.copy(o.q); o.m.scale.setScalar(Math.max(0.001, o.r)); o.m.material.uniforms.hot.value = o.hot; }
    for (const v of this.vines) if (v.left > 0 && (v.left -= dt) <= 0) v.m.visible = false;
    const run = (o, f) => { if (!(o.t > 0)) { if (o.m.visible) o.m.visible = false; return; } o.t -= dt; const u = 1 - c01(o.t / o.d), U = o.m.material.uniforms; o.m.visible = true; U.t.value = this.t; U.u.value = u; f(u); };
    for (const o of this.hits) run(o, () => { o.m.quaternion.copy(cam.quaternion); o.m.scale.setScalar(o.s); }); for (const o of this.cuts) run(o, (u) => { if (o.go) o.m.position.addScaledVector(o.go, dt); o.m.scale.setScalar(o.s * (0.86 + 0.26 * u)); }); for (const o of this.patches) run(o, () => { o.m.scale.setScalar(o.s); });
    for (const B of [this.bits, this.fly]) {
      if (!B.on) { if (B.m.visible) B.m.visible = false; continue; } B.on = false; B.m.visible = true;
      for (let i = 0; i < B.n; i++) {
        const d = B.L[i]; let s = 0;
        if (d.t > 0) {
          B.on = true; d.t -= dt; if (d.to) { this.X.copy(d.to).sub(d.p); const l = this.X.length() || 1; d.p.addScaledVector(this.X, Math.min(dt, l / d.sp) * d.sp / l); if (l < 0.7) d.t = 0; }
          else { d.v.multiplyScalar(Math.exp(-dt * (d.leaf ? 2.2 : 0.5))); d.v.y -= 52 * d.g * dt; if (d.leaf) { d.v.x += Math.sin(this.t * 3 + i) * 14 * dt; d.v.z += Math.cos(this.t * 2.6 + i * 2) * 14 * dt; } d.p.addScaledVector(d.v, dt); const g = this._g(d.p) + d.s * 0.5; if (d.p.y < g) { d.p.y = g; if (d.leaf) { d.v.set(0, 0, 0); d.go = 0; } else if (d.v.y < -9) { d.v.y *= -0.34; d.v.x *= 0.6; d.v.z *= 0.6; d.go *= 0.6; } else { d.v.set(0, 0, 0); d.go = 0; } } }
          d.w += d.go * dt; s = d.s * Math.min(1, d.t / d.d * 5); this.q.setFromAxisAngle(d.ax, d.w);
        } if (s <= 0) M.makeScale(0, 0, 0); else M.compose(d.p, this.q, this.Y.set(s, s, s)); B.m.setMatrixAt(i, M);
      } B.m.instanceMatrix.needsUpdate = true;
    }
  }
}
