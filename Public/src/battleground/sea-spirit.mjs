// The Deep One: the giant that comes out of the water when Water Spirit awakens. Horns like breaking waves, a jaw full of
// fangs, two huge arms, and no legs: from the waist down it's just sea. An original creature, modelled here out of round
// shapes that melt into each other (so there's no model file to download) and then shaded as running water.
//   hold(owner, where, yaw, size, pose)   the whole thing. Call it every frame; stop calling and it's gone
//   arm(i, from, to, size, o)             just a fist or a claw on a forearm, pointing from one place to another
//   only: 'head' in the pose              just its head, for biting
import * as THREE from '/vendor/three/three.module.min.js';
import { WATER } from './fx-water.mjs?v=1';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), c01 = (v) => v < 0 ? 0 : v > 1 ? 1 : v;

// ---------- modelling ----------
// E = a ball squashed to (a,b,c). C = a limb from one ball to another, R = several of those in a chain. cut = carved out
export const E = (x, y, z, a, b, c, cut) => ({ d: (p, q, r) => (Math.hypot((p - x) / a, (q - y) / b, (r - z) / c) - 1) * Math.min(a, b, c), lo: [x - a, y - b, z - c], hi: [x + a, y + b, z + c], cut });
export const C = (A, B, r0, r1, cut) => { const u = B[0] - A[0], v = B[1] - A[1], w = B[2] - A[2], L = u * u + v * v + w * w || 1, m = Math.max(r0, r1); return { d: (p, q, r) => { const X = p - A[0], Y = q - A[1], Z = r - A[2], k = c01((X * u + Y * v + Z * w) / L); return Math.hypot(X - u * k, Y - v * k, Z - w * k) - (r0 + (r1 - r0) * k); }, lo: A.map((n, i) => Math.min(n, B[i]) - m), hi: A.map((n, i) => Math.max(n, B[i]) + m), cut, tip: r1 < 0.05 && ((p, q, r) => c01(((p - A[0]) * u + (q - A[1]) * v + (r - A[2]) * w) / L)) }; };
export const R = (pts, rs) => pts.slice(1).map((p, i) => C(pts[i], p, rs[i], rs[i + 1]));
export const both = (f) => [-1, 1].flatMap((s) => f(s));
export function sculpt(parts, step, melt = 0.16) {
  const add = parts.filter((p) => !p.cut), cut = parts.filter((p) => p.cut), lo = [0, 1, 2].map((i) => Math.min(...add.map((p) => p.lo[i])) - step * 1.6), hi = [0, 1, 2].map((i) => Math.max(...add.map((p) => p.hi[i])) + step * 1.6), n = [0, 1, 2].map((i) => Math.ceil((hi[i] - lo[i]) / step) + 1);
  // every shape only touches the part of the grid it's in, which is what makes this quick
  const [nx, ny, nz] = n, F = new Float32Array(nx * ny * nz).fill(9), id = (i, j, k) => i + nx * (j + ny * k), m = melt + step * 2;
  for (const p of [...add, ...cut]) {
    const a = [0, 1, 2].map((i) => Math.max(0, Math.floor((p.lo[i] - m - lo[i]) / step))), b = [0, 1, 2].map((i) => Math.min(n[i] - 1, Math.ceil((p.hi[i] + m - lo[i]) / step)));
    for (let k = a[2]; k <= b[2]; k++) for (let j = a[1]; j <= b[1]; j++) for (let i = a[0], q = id(i, j, k); i <= b[0]; i++, q++) {
      const d = F[q], e = p.d(lo[0] + i * step, lo[1] + j * step, lo[2] + k * step); if (p.cut) { const h = Math.max(0, 0.08 - Math.abs(d + e)) / 0.08; F[q] = Math.max(d, -e) + h * h * 0.02; } else { const h = Math.max(0, melt - Math.abs(d - e)) / melt; F[q] = Math.min(d, e) - h * h * melt * 0.25; }
    }
  }
  // one point in every little box the surface goes through, then a patch across every edge it crosses
  const at = new Int32Array(F.length).fill(-1), tips = add.filter((p) => p.tip), P = [], N = [], W = [], I = [], EDGE = []; for (let a = 0; a < 8; a++) for (let b = 0; b < 3; b++) if (!(a & (1 << b))) EDGE.push([a, a | (1 << b)]);
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const v = []; let s = 0; for (let c = 0; c < 8; c++) { const q = F[id(i + (c & 1), j + ((c >> 1) & 1), k + ((c >> 2) & 1))]; v.push(q); if (q < 0) s++; } if (!s || s === 8) continue;
    let x = 0, y = 0, z = 0, m = 0; for (const [a, b] of EDGE) if ((v[a] < 0) !== (v[b] < 0)) { const u = v[a] / (v[a] - v[b]); x += (a & 1) + u * ((b & 1) - (a & 1)); y += ((a >> 1) & 1) + u * (((b >> 1) & 1) - ((a >> 1) & 1)); z += ((a >> 2) & 1) + u * (((b >> 2) & 1) - ((a >> 2) & 1)); m++; }
    x = lo[0] + (i + x / m) * step; y = lo[1] + (j + y / m) * step; z = lo[2] + (k + z / m) * step; at[id(i, j, k)] = P.length / 3; P.push(x, y, z); const u = (x - lo[0]) / step - i, w = (y - lo[1]) / step - j, r = (z - lo[2]) / step - k, mx = (a, b, t) => a + (b - a) * t, gx = mx(mx(v[1] - v[0], v[3] - v[2], w), mx(v[5] - v[4], v[7] - v[6], w), r), gy = mx(mx(v[2] - v[0], v[3] - v[1], u), mx(v[6] - v[4], v[7] - v[5], u), r), gz = mx(mx(v[4] - v[0], v[5] - v[1], u), mx(v[6] - v[2], v[7] - v[3], u), w), L = Math.hypot(gx, gy, gz) || 1; N.push(gx / L, gy / L, gz / L); let o = 0; for (const p of tips) if (x > p.lo[0] && x < p.hi[0] && y > p.lo[1] && y < p.hi[1] && z > p.lo[2] && z < p.hi[2] && p.d(x, y, z) < step * 0.8) o = Math.max(o, p.tip(x, y, z)); W.push(o);
  }
  const quad = (a, b, c, d, flip) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (flip) I.push(a, c, b, a, d, c); else I.push(a, b, c, a, c, d); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const s = F[id(i, j, k)] < 0; if (s !== F[id(i + 1, j, k)] < 0) quad(at[id(i, j - 1, k - 1)], at[id(i, j, k - 1)], at[id(i, j, k)], at[id(i, j - 1, k)], !s);
    if (s !== F[id(i, j + 1, k)] < 0) quad(at[id(i - 1, j, k - 1)], at[id(i - 1, j, k)], at[id(i, j, k)], at[id(i, j, k - 1)], !s); if (s !== F[id(i, j, k + 1)] < 0) quad(at[id(i - 1, j - 1, k)], at[id(i, j - 1, k)], at[id(i, j, k)], at[id(i - 1, j, k)], !s);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('foam', new THREE.Float32BufferAttribute(W, 1)); g.setIndex(I); return g;
}

const HEAD = () => [E(0, 0.65, 0.2, 0.8, 0.74, 0.88), E(0, 0.46, 0.92, 0.56, 0.36, 0.62), E(0, 0.52, 1.36, 0.3, 0.22, 0.2),
  ...both((s) => [C([s * 0.7, 1.08, 0.62], [s * 0.12, 0.74, 1.2], 0.17, 0.14), E(s * 0.5, 0.36, 0.72, 0.3, 0.26, 0.4),
    ...R([[s * 0.5, 1.05, 0.1], [s * 1.02, 1.75, -0.35], [s * 1.3, 2.15, -1.15], [s * 1.05, 2.2, -1.75]], [0.32, 0.25, 0.13, 0.02]), ...R([[s * 0.7, 0.62, -0.05], [s * 1.4, 0.95, -0.65], [s * 1.95, 0.75, -1.35]], [0.26, 0.18, 0.02]), ...R([[s * 0.62, 0.28, 0.1], [s * 1.2, 0.18, -0.4], [s * 1.5, -0.2, -0.9]], [0.22, 0.15, 0.02]),
    C([s * 0.4, 0.22, 1.18], [s * 0.39, -0.32, 1.27], 0.12, 0.015), C([s * 0.44, 0.2, 0.82], [s * 0.42, -0.12, 0.86], 0.09, 0.015), C([s * 0.15, 0.26, 1.4], [s * 0.14, 0.0, 1.45], 0.07, 0.015)]),
  ...R([[0, 1.2, 0.5], [0, 1.85, 0.0], [0, 2.1, -0.85], [0, 1.8, -1.5]], [0.3, 0.27, 0.16, 0.02]), E(0, 0.08, 0.8, 0.42, 0.17, 0.62, true), ...both((s) => [E(s * 0.42, 0.7, 1.04, 0.24, 0.13, 0.2, true)])];
const JAW = () => [E(0, -0.12, 0.5, 0.42, 0.13, 0.6), E(0, -0.1, 0.95, 0.34, 0.2, 0.26), ...both((s) => [C([s * 0.5, 0, 0.05], [s * 0.26, -0.08, 0.95], 0.18, 0.16), C([s * 0.31, 0.0, 0.98], [s * 0.32, 0.42, 1.06], 0.1, 0.015), C([s * 0.4, 0.02, 0.6], [s * 0.41, 0.28, 0.62], 0.08, 0.015), ...R([[s * 0.24, -0.2, 0.75], [s * 0.3, -0.62, 0.72], [s * 0.2, -1.0, 0.5]], [0.14, 0.1, 0.02])]), ...R([[0, -0.2, 1.0], [0, -0.7, 1.05], [0, -1.2, 0.78]], [0.17, 0.13, 0.02])];
const BODY = () => [E(0, 2.6, 0.05, 1.5, 1.25, 1.0), C([0, 0, 0], [0, 2.2, 0], 1.0, 1.05), C([0, -2.4, 0], [0, 0, 0], 2.5, 1.02), C([0, 3.3, -0.1], [0, 4.1, 0.22], 0.82, 0.58),
  ...both((s) => [E(s * 0.68, 2.85, 0.75, 0.66, 0.52, 0.42), E(s * 1.6, 3.2, 0, 0.82, 0.74, 0.76), ...R([[s * 1.6, 3.6, -0.1], [s * 2.1, 4.45, -0.45], [s * 2.2, 4.95, -1.05]], [0.42, 0.24, 0.02]), ...R([[s * 2.0, 3.3, -0.2], [s * 2.75, 3.7, -0.65], [s * 3.0, 3.85, -1.2]], [0.36, 0.2, 0.02]), E(s * 0.36, 1.75, 0.92, 0.3, 0.26, 0.2), E(s * 0.36, 1.15, 0.9, 0.28, 0.25, 0.2)]),
  ...[[3.7, 1], [2.9, 0.9], [2.0, 0.75]].flatMap(([y, k]) => R([[0, y, -0.7], [0, y + 0.55 * k, -1.35 - 0.2 * k], [0, y + 0.45 * k, -1.8 - 0.4 * k]], [0.34 * k, 0.2 * k, 0.02]))];
const UPPER = () => [C([0, 0.1, 0], [0, -2, 0], 0.68, 0.46), E(0, -0.9, 0.2, 0.5, 0.75, 0.46)];
const FORE = [C([0, 0, 0], [0, -1.1, 0], 0.46, 0.68), C([0, -1.1, 0], [0, -2.15, 0], 0.68, 0.48), ...R([[0, -0.9, -0.45], [0, -0.35, -1.15], [0, 0.35, -1.5]], [0.34, 0.2, 0.02]), ...R([[0, -1.6, -0.4], [0, -1.15, -0.95], [0, -0.7, -1.25]], [0.26, 0.15, 0.02])];
const CLAW = () => [...FORE, E(0, -2.75, 0.02, 0.68, 0.62, 0.36), ...[-0.5, -0.17, 0.17, 0.5].flatMap((x, i) => { const l = [0.9, 1.06, 1.04, 0.86][i]; return R([[x, -3.05, 0.02], [x * 1.45, -3.05 - 0.6 * l, 0.16], [x * 1.6, -3.05 - 1.05 * l, 0.5], [x * 1.5, -3.05 - 1.3 * l, 0.98]], [0.22, 0.19, 0.16, 0.02]); }), ...R([[0.58, -2.55, 0.1], [1.08, -2.85, 0.4], [1.12, -3.3, 0.78], [0.95, -3.55, 1.12]], [0.24, 0.2, 0.15, 0.02])];
const FIST = () => [...FORE, E(0, -2.95, 0.1, 0.8, 0.72, 0.66), ...[-0.54, -0.18, 0.18, 0.54].flatMap((x) => [E(x, -3.48, 0.12, 0.23, 0.24, 0.26), C([x, -3.46, 0.36], [x, -2.95, 0.74], 0.23, 0.21)]), ...R([[0.78, -2.75, 0.35], [0.62, -2.95, 0.85], [0.1, -3.05, 1.0]], [0.24, 0.22, 0.17])];

// anything modelled here, as running water. wob = how much the surface moves, S = how fine the pattern is
export const waterMat = (U, S = 1, wob = 1, plain = false) => new THREE.ShaderMaterial({ uniforms: { ...U, S: { value: S }, wob: { value: wob } }, defines: plain ? { PLAIN: 1 } : {}, side: THREE.DoubleSide, fog: false, vertexShader: 'attribute float foam;varying float vF;varying vec3 vP,vN,vE,vW;uniform float t,S,wob;' + WATER + 'void main(){vP=position;vF=foam;float w=n3(position*2.2*S+vec3(0.,t*2.2,0.))-.5,w2=n3(position*5.*S+vec3(0.,t*4.,3.))-.5;vec3 q=position+normal*(w*.11+w2*.045)*wob;vW=normalize(mat3(modelMatrix)*normal);vN=normalMatrix*normal;vec4 p=modelViewMatrix*vec4(q,1.);vE=p.xyz;gl_Position=projectionMatrix*p;}',
  fragmentShader: 'varying float vF;varying vec3 vP,vN,vE,vW;uniform float t,gone,hot,S;' + WATER + `void main(){vec3 n=normalize(vN),e=normalize(-vE);float f=1.-abs(dot(n,e));float st=fb(vec3(vP.x*2.6*S,vP.y*.6*S+t*1.4,vP.z*2.6*S)),fi=n3(vec3(vP.x*9.*S,vP.y*1.5*S+t*3.4,vP.z*9.*S)),c=web(vP*1.1*S+vec3(0.,t*.7,t*.2));if(gone>0.&&st*.75+fi*.25<gone*1.1-.05)discard;
        float li=dot(normalize(vW),normalize(vec3(.35,.8,.45)))*.5+.5;vec3 hv=normalize(normalize(vec3(.35,.8,.45))+vec3(0.,.1,.9));
#ifdef PLAIN
float q=.08+.3*li+(st-.5)*.2+vF*.34+c*.1;q+=smoothstep(.5,.95,f)*.3;
#else
float q=.0+.66*li*li+(st-.5)*.3+(fi-.5)*.16+c*.16;q+=smoothstep(.6,.95,f)*.32;
#endif
q=max(q,smoothstep(.982,.99,dot(normalize(vW),hv)+(fi-.5)*.02));
#ifdef PLAIN
q=max(q,smoothstep(.72,.86,vF+(fi-.5)*.16));
#else
q=max(q,smoothstep(.15,.75,vF+(fi-.5)*.5)*.97);
#endif
if(gone>0.)q=max(q,smoothstep(gone*1.1+.09,gone*1.1-.02,st*.75+fi*.25));q=mix(q,q*.75+.4,hot*.6);gl_FragColor=vec4(sea(clamp(q,0.,1.)),1.);}` });
const EYE = 0xc8ffff;

export class SeaSpirit {
  constructor(scene, low) {
    this.t = 0; this.left = 0; this.owner = null; const st = low ? 0.125 : 0.078, U = this.U = { t: { value: 0 }, gone: { value: 0 }, hot: { value: 0 } };
    const m = this.m = waterMat(U), geo = { head: sculpt(HEAD(), st * 0.82, 0.14), jaw: sculpt(JAW(), st * 0.72, 0.09), body: sculpt(BODY(), st * 1.5, 0.26), upper: sculpt(UPPER(), st * 1.25, 0.2), claw: sculpt(CLAW(), st * 1.02, 0.13), fist: sculpt(FIST(), st * 1.02, 0.12) };
    const mesh = (g) => { const o = new THREE.Mesh(geo[g], m); o.frustumCulled = false; return o; }, pivot = (p, x, y, z) => { const o = new THREE.Group(); o.position.set(x, y, z); p.add(o); return o; };
    const root = this.root = new THREE.Group(); root.visible = false; scene.add(root);
    this.waist = pivot(root, 0, 0, 0); this.body = mesh('body'); this.waist.add(this.body); this.neck = pivot(this.waist, 0, 4.05, 0.2); this.neck.add(mesh('head')); this.jaw = pivot(this.neck, 0, 0.2, 0.3); this.jaw.add(mesh('jaw'));
    // light in its eyes and at the back of its throat
    const eye = this.eyeM = new THREE.MeshBasicMaterial({ color: EYE, fog: false }), glow = this.glowM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, premultipliedAlpha: true, uniforms: { a: { value: 1 }, c: { value: new THREE.Color(0.2, 0.95, 1) } }, vertexShader: 'varying vec2 q;void main(){q=uv*2.-1.;vec4 p=modelViewMatrix*vec4(0.,0.,0.,1.);float s=length(modelMatrix[0].xyz);p.xy+=position.xy*s;p.z+=.7*s;gl_Position=projectionMatrix*p;}', fragmentShader: 'varying vec2 q;uniform float a;uniform vec3 c;void main(){float r=length(q);float g=exp(-r*4.2)*1.1*smoothstep(1.,.6,r)+smoothstep(.06,.0,abs(q.y))*smoothstep(1.,.1,abs(q.x))*.55;gl_FragColor=vec4(mix(c,vec3(1.),smoothstep(.5,1.,g))*g,g*.5)*a;}' });
    for (const s of [-1, 1]) { const o = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8).scale(0.17, 0.085, 0.1), eye); o.position.set(s * 0.41, 0.71, 1.07); o.rotation.set(0.1, s * 0.35, s * 0.42); this.neck.add(o); const g = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.9), glow); g.position.copy(o.position); g.frustumCulled = false; g.renderOrder = 6; this.neck.add(g); }
    this.maw = new THREE.Mesh(new THREE.SphereGeometry(0.3, 14, 10), new THREE.MeshBasicMaterial({ color: 0x02103a, fog: false })); this.maw.position.set(0, 0.08, 0.42); this.maw.scale.set(1.25, 0.8, 1); this.neck.add(this.maw);
    this.arms = [1, -1].map((s) => { const sh = pivot(this.waist, s * 1.75, 3.15, 0.05), up = mesh('upper'), el = pivot(sh, 0, -2.05, 0), claw = mesh('claw'), fist = mesh('fist'); sh.add(up); el.add(claw, fist); for (const o of [claw, fist]) o.scale.set(-s * 1.12, 1.12, 1.12); return { s, sh, el, claw, fist }; });
    // the loose ones
    this.loose = [0, 1].map(() => { const g = new THREE.Group(), claw = mesh('claw'), fist = mesh('fist'); g.add(claw, fist); g.visible = false; scene.add(g); return { g, claw, fist, left: 0 }; }); this.D = V(0, -1, 0); this.Q = new THREE.Quaternion(); this.X = V();
  }
  // o: jaw 0..1, nod, look, tilt (its head), lean, twist (its body), L and R = { x: swing forward, z: out to the side, b: elbow, fist }, gone 0..1, hot 0..1, only: 'head'
  hold(owner, p, yaw, s, o = {}) {
    if (this.left > 0 && this.owner !== owner) return; this.owner = owner; this.left = 0.09; const R0 = this.root; R0.visible = true; R0.position.copy(p); R0.rotation.y = yaw; R0.scale.setScalar(s);
    const solo = o.only === 'head', T = this.t; this.body.visible = !solo; for (const a of this.arms) a.sh.visible = !solo && o.arms !== false; this.neck.position.set(0, solo ? 0 : 4.05, solo ? 0 : 0.2);
    const br = Math.sin(T * 1.7) * 0.025; this.waist.rotation.set((o.lean || 0) + br, o.twist || 0, o.roll || 0); this.neck.rotation.set((o.nod || 0) - br * 2, o.look || 0, (o.tilt || 0) + Math.sin(T * 1.1) * 0.03); this.jaw.rotation.x = (o.jaw || 0) * 0.95; this.maw.material.color.setRGB(0.01 + 0.5 * (o.hot || 0), 0.06 + 0.9 * (o.hot || 0), 0.22 + 0.78 * (o.hot || 0)); this.maw.scale.setScalar(1 + 0.5 * (o.hot || 0));
    for (const a of this.arms) { const q = (a.s > 0 ? o.L : o.R) || {}; a.sh.rotation.set(-(q.x || 0), 0, a.s * (0.28 + (q.z || 0)), 'XZY'); a.el.rotation.x = -(q.b === undefined ? 0.5 : q.b); a.fist.visible = !!q.fist; a.claw.visible = !q.fist; }
    this.U.gone.value = o.gone || 0; this.U.hot.value = o.hot || 0; this.glowM.uniforms.a.value = (o.eyes === undefined ? 1 : o.eyes) * (1 - (o.gone || 0));
  }
  // where its mouth, a hand are in the world
  mouth(v = V()) { this.root.updateWorldMatrix(true, true); return this.neck.localToWorld(v.set(0, 0.15, 1.5)); }
  hand(left, v = V()) { this.root.updateWorldMatrix(true, true); return this.arms[left ? 0 : 1].el.localToWorld(v.set(0, -3.1, 0.1)); }
  arm(i, from, to, s, o = {}) { const a = this.loose[i]; a.left = 0.09; a.g.visible = true; a.fist.visible = o.fist !== false; a.claw.visible = o.fist === false; a.g.position.copy(to); this.X.copy(to).sub(from).normalize(); this.Q.setFromUnitVectors(this.D, this.X); a.g.quaternion.copy(this.Q); if (o.roll) a.g.rotateY(o.roll); a.g.scale.setScalar(s); a.g.translateY(3.4 * s); if (!this.left) { this.U.gone.value = o.gone || 0; this.U.hot.value = o.hot || 0; } }
  update(dt) { this.t += dt; this.U.t.value = this.t; if (this.left > 0 && (this.left -= dt) <= 0) { this.left = 0; this.root.visible = false; this.owner = null; this.U.gone.value = this.U.hot.value = 0; } for (const a of this.loose) if (a.left > 0 && (a.left -= dt) <= 0) a.g.visible = false; }
}
