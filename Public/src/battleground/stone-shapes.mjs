// Building things out of rock, wood and leaves, in code (so there's no model file to download), and the one material that
// draws all of them. Used by fx-stone.mjs (effects), stone-giant.mjs (the Old Grove) and stone-body.mjs (what Wildstone wears).
// A rock here is a real cut stone: a handful of flat planes, and whatever is left inside all of them.
import * as THREE from '/vendor/three/three.module.min.js';
import { WATER } from './fx-water.mjs?v=4';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), TAU = Math.PI * 2;
export const STONE = 0, WOOD = 1, LEAF = 2, GLOW = 3, PETAL = 4, DARK = 5;
// the same numbers every time for the same seed, so every rock looks the same on every screen
export const dice = (s) => { let a = (s * 2654435761) >>> 0; const r = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; return (lo = 0, hi = 1) => lo + (hi - lo) * r(); };

// ---------- flat planes -> faces ----------
const clip = (P, n, h) => { const o = []; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], da = a.dot(n) - h, db = b.dot(n) - h; if (da <= 0) o.push(a); if ((da < 0 && db > 0) || (da > 0 && db < 0)) o.push(a.clone().lerp(b, da / (da - db))); } return o; };
export function faces(planes) {
  const F = []; planes.forEach(([n, h], i) => { const u = (Math.abs(n.y) > 0.9 ? V(1, 0, 0) : V(0, 1, 0)).cross(n).normalize(), v = n.clone().cross(u), c = n.clone().multiplyScalar(h); let P = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => c.clone().addScaledVector(u, a * 30).addScaledVector(v, b * 30)); planes.forEach(([m, k], j) => { if (j !== i && P.length) P = clip(P, m, k); }); if (P.length > 2) F.push({ n, P }); }); return F;
}
// a boulder about 1 across from the middle. n = how many faces
export const rockFaces = (seed, n = 15) => { const R = dice(seed), L = []; for (let i = 0; i < n; i++) { const y = 1 - 2 * (i + 0.5) / n, w = i * 2.39996 + R(-0.35, 0.35), q = Math.sqrt(1 - y * y); L.push([V(Math.cos(w) * q, y + R(-0.22, 0.22), Math.sin(w) * q).normalize(), R(0.72, 0.98)]); } return faces(L); };
// a block with its corners knocked off. c = how much of them
export const blockFaces = (seed, c = 0.3) => { const R = dice(seed), L = []; for (const a of [0, 1, 2]) for (const s of [-1, 1]) { const v = V(R(-0.07, 0.07), R(-0.07, 0.07), R(-0.07, 0.07)); v.setComponent(a, s); L.push([v.normalize(), 1]); } for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) L.push([V(x + R(-0.3, 0.3), y + R(-0.3, 0.3), z + R(-0.3, 0.3)).normalize(), 1.73 - c * R(0.55, 1.5)]); return faces(L); };
// a spike standing on the floor, 1 high. sharp = 1 comes to a point, 0 is a column with its top broken off
export const spikeFaces = (seed, n = 6, sharp = 1) => { const R = dice(seed), L = [[V(0, -1, 0), 0]]; for (let i = 0; i < n; i++) { const w = (i + R(-0.25, 0.25)) / n * TAU, r = R(0.36, 0.52), k = sharp * r * R(0.9, 1.12) + 0.05, m = V(Math.cos(w), k, Math.sin(w)), l = m.length(); L.push([m.divideScalar(l), r / l]); if (sharp) { const r2 = r * 0.78, k2 = r2 * 1.9, m2 = V(Math.cos(w + 0.3), k2, Math.sin(w + 0.3)), l2 = m2.length(); if (i % 2) L.push([m2.divideScalar(l2), (r2 * 1.75) / l2]); } } L.push([V(R(-0.5, 0.5), 1, R(-0.5, 0.5)).normalize(), sharp ? 0.97 : 0.9]); return faces(L); };

// ---------- putting a shape together ----------
const E0 = new THREE.Euler(), Q0 = new THREE.Quaternion(), M0 = new THREE.Matrix4(), N0 = new THREE.Matrix3();
export class Shape {
  constructor() { this.P = []; this.N = []; this.K = []; this.E = []; }
  tri(a, b, c, n, k, ea = 1, eb = 1, ec = 1) { for (const [p, e] of [[a, ea], [b, eb], [c, ec]]) { this.P.push(p.x, p.y, p.z); this.N.push(n.x, n.y, n.z); this.K.push(k); this.E.push(e); } }
  // p = where, s = how big each way, r = turned
  faces(F, p = [0, 0, 0], s = [1, 1, 1], r = [0, 0, 0], k = STONE) {
    M0.compose(V(...p), Q0.setFromEuler(E0.set(...r)), V(...(s.length ? s : [s, s, s]))); N0.getNormalMatrix(M0); const flip = M0.determinant() < 0;
    for (const { n, P } of F) { const q = P.map((v) => v.clone().applyMatrix4(M0)), m = n.clone().applyMatrix3(N0).normalize(), c = V(); for (const v of q) c.addScaledVector(v, 1 / q.length); for (let i = 0; i < q.length; i++) { const a = q[i], b = q[(i + 1) % q.length]; if (flip) this.tri(c, b, a, m, k, 1, 0, 0); else this.tri(c, a, b, m, k, 1, 0, 0); } } return this;
  }
  rock(seed, p, s, r, k = STONE, n = 15) { return this.faces(rockFaces(seed, n), p, s, r, k); }
  block(seed, p, s, r, k = STONE, c = 0.3) { return this.faces(blockFaces(seed, c), p, s, r, k); }
  spike(seed, p, s, r, k = STONE, n = 6, sharp = 1) { return this.faces(spikeFaces(seed, n, sharp), p, s, r, k); }
  // a branch or a root through some points
  limb(pts, rs, k = WOOD, sides = 6) {
    const L = pts.map((p) => V(...p)), rings = L.map((p, i) => { const d = (L[i + 1] || p).clone().sub(L[i - 1] || p).normalize(), u = (Math.abs(d.y) > 0.9 ? V(1, 0, 0) : V(0, 1, 0)).cross(d).normalize(), v = d.clone().cross(u); return Array.from({ length: sides }, (_, j) => { const w = j / sides * TAU, n = u.clone().multiplyScalar(Math.cos(w)).addScaledVector(v, Math.sin(w)); return { n, p: p.clone().addScaledVector(n, rs[i]) }; }); });
    for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < sides; j++) { const a = rings[i][j], b = rings[i][(j + 1) % sides], c = rings[i + 1][j], d = rings[i + 1][(j + 1) % sides], n = a.n.clone().add(b.n).normalize(); this.tri(a.p, b.p, d.p, n, k); this.tri(a.p, d.p, c.p, n, k); } return this;
  }
  // one leaf, folded down the middle. d = which way it points, u = its top side
  leaf(p, d, u, len, wide, k = LEAF) { const P0 = V(...p), D = V(...d).normalize(), U = V(...u), X = D.clone().cross(U).normalize(); U.copy(X).cross(D).normalize(); const m = P0.clone().addScaledVector(D, len * 0.42), l = m.clone().addScaledVector(X, -wide).addScaledVector(U, wide * 0.35), r = m.clone().addScaledVector(X, wide).addScaledVector(U, wide * 0.35), t = P0.clone().addScaledVector(D, len).addScaledVector(U, -len * 0.14); this.tri(P0, m, l, U.clone().addScaledVector(X, 0.5).normalize(), k); this.tri(m, t, l, U.clone().addScaledVector(X, 0.5).normalize(), k); this.tri(P0, r, m, U.clone().addScaledVector(X, -0.5).normalize(), k); this.tri(m, r, t, U.clone().addScaledVector(X, -0.5).normalize(), k); return this; }
  // leaves all the way along a path: a vine that doesn't move
  vine(pts, r, seed, every = 1, size = 4) { const R = dice(seed); this.limb(pts, pts.map((_, i) => r * (1 - 0.5 * i / pts.length)), WOOD, 5); pts.forEach((p, i) => { if (i % every === 0 && i) { const w = R(0, TAU); this.leaf(p, [Math.cos(w), R(-0.2, 0.7), Math.sin(w)], [0, 1, 0.3], r * size * R(0.8, 1.3), r * size * 0.36); } }); return this; }
  // a clump of leaves
  bush(seed, p, s, n = 18) { return this.rock(seed, p, s, [0, seed, 0], LEAF, n); }
  geo() { const g = new THREE.BufferGeometry(), A = (n, a, c) => g.setAttribute(n, new THREE.Float32BufferAttribute(a, c)); A('position', this.P, 3); A('normal', this.N, 3); A('kind', this.K, 1); A('edge', this.E, 1); g.computeBoundingSphere(); return g; }
}
export const both = (f) => { f(-1); f(1); };

// ---------- the material ----------
// Hard steps of light, like a drawing. Edges of a stone are worn pale on the lit side and dark on the other, moss grows on
// whatever faces up, and hot (0 to 1) lets light out through the cracks
export const ROCK = WATER + `uniform float hot,moss;
vec3 rp(vec3 a,vec3 b,vec3 c,vec3 d,float k){vec3 o=mix(a,b,smoothstep(.2,.25,k));o=mix(o,c,smoothstep(.43,.48,k));return mix(o,d,smoothstep(.69,.74,k));}
vec3 stoneC(float k){return rp(vec3(.17,.21,.26),vec3(.29,.35,.39),vec3(.46,.53,.53),vec3(.73,.79,.74),k);}
vec3 mossC(float k){return rp(vec3(.01,.17,.08),vec3(.05,.37,.1),vec3(.22,.63,.12),vec3(.6,.89,.24),k);}
vec3 woodC(float k){return rp(vec3(.12,.06,.06),vec3(.27,.15,.1),vec3(.45,.28,.16),vec3(.68,.49,.3),k);}
vec3 leafC(float k){return rp(vec3(.0,.24,.12),vec3(.05,.5,.13),vec3(.3,.8,.15),vec3(.76,1.,.4),k);}
vec3 look(float K,vec3 P,vec3 N,float e,float ht){
  float l=dot(N,normalize(vec3(.35,.8,.45)))*.5+.5;
  if(K>4.5)return vec3(.03,.05,.06);
  if(K>3.5)return mix(vec3(.86,.2,.46),vec3(1.,.72,.86),step(.5,l));
  if(K>2.5)return mix(vec3(.36,1.,.22),vec3(.95,1.,.82),clamp(.35+.6*ht,0.,1.));
  float s=fb(P*1.7),f=n3(P*7.);
  if(K>1.5)return leafC(.08+l*.74+(s-.5)*.26+(f-.5)*.08);
  if(K>.5){float gr=n3(vec3(P.x*8.,P.y*1.1,P.z*8.));return mix(woodC(.04+.72*l+(gr-.5)*.5),vec3(.5,1.,.3),smoothstep(.72,.8,gr)*ht);}
  float c=web(P*1.15+3.),k=.08+.7*l+(s-.5)*.16+(f-.5)*.06;vec3 o=stoneC(k);
  float ed=smoothstep(.12,.06,e+(f-.5)*.06);o=mix(o,l>.5?vec3(.8,.86,.8):vec3(.04,.06,.09),ed*.85);
  o=mix(o,vec3(.05,.07,.09),smoothstep(.4,.52,c)*.75);
  float m=smoothstep(.55,.6,N.y*.5+s*.75-.1+(f-.5)*.14)*moss;o=mix(o,mossC(k*.95+.1),m);
  return mix(o,mix(vec3(.25,.95,.18),vec3(.96,1.,.8),smoothstep(.45,.75,c)),smoothstep(.3,.42,c)*ht);}
`;
// S = how fine the pattern is. inst = the edges of a pool of copies. Everything shares U: t, hot, gone (0 to 1, crumbles away)
export const rockMat = (U = {}, S = 1, moss = 1) => new THREE.ShaderMaterial({
  side: THREE.DoubleSide, fog: false, uniforms: { t: { value: 0 }, hot: { value: 0 }, gone: { value: 0 }, ...U, S: { value: S }, moss: { value: moss } },
  vertexShader: `attribute float kind,edge;varying float vK,vE;varying vec3 vP,vN;uniform float t,S;void main(){vK=kind;vE=edge;vec4 q=vec4(position,1.);vec3 n=normal;vP=position*S;
#ifdef USE_INSTANCING
q=instanceMatrix*q;n=mat3(instanceMatrix)*(n/vec3(dot(instanceMatrix[0],instanceMatrix[0]),dot(instanceMatrix[1],instanceMatrix[1]),dot(instanceMatrix[2],instanceMatrix[2])));vP=mat3(instanceMatrix)*position*S+instanceMatrix[3].xzx*.37;
#endif
if(kind>1.5&&kind<2.5)q.xyz+=vec3(sin(t*2.3+position.y*2.+position.x*3.),0.,cos(t*1.9+position.z*3.))*.02;
vN=mat3(modelMatrix)*(n/vec3(dot(modelMatrix[0],modelMatrix[0]),dot(modelMatrix[1],modelMatrix[1]),dot(modelMatrix[2],modelMatrix[2])));gl_Position=projectionMatrix*modelViewMatrix*q;}`,
  fragmentShader: 'varying float vK,vE;varying vec3 vP,vN;uniform float t,gone;' + ROCK + `void main(){vec3 N=normalize(vN);if(!gl_FrontFacing&&vK>1.5&&vK<2.5)N=-N;float d=0.;if(gone>0.){d=fb(vP*1.6+7.);if(d<gone*1.1-.05)discard;}vec3 o=look(vK,vP,N,vE,hot);if(gone>0.)o=mix(vec3(.6,1.,.35),o,smoothstep(gone*1.1-.02,gone*1.1+.05,d));gl_FragColor=vec4(o,1.);}`,
});
