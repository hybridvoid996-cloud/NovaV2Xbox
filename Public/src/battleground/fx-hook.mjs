// Rusty Hook's own effects: an old fisherman's things, all of them rusty iron.
//   chain   a rusty chain from one place to another, sagging, that can be part of the way out
//   hook    a big fishing hook flying about on the end of one
//   anchor  a ship's anchor you can carry, throw and drop. Any size, up to a giant one
// The water (splashes, spray, pools) is Water Spirit's, from fx-water.mjs. Fixed pools, nothing made while playing.
import * as THREE from '/vendor/three/three.module.min.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), TAU = Math.PI * 2;
export const TEAL = 0x2ee6c0, FOAM = 0xd8fff4, SEA = 0x0f6f7a, RUST = 0xc2602e, DEEP = 0x062a33;

// ---------- rust ----------
// one small picture of rusty iron, shared by everything: orange-brown, darker pits, flakes, a little green from the sea
let tex = null;
export function rustTex() {
  if (tex) return tex; const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); let s = 7; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  g.fillStyle = '#7a3a1c'; g.fillRect(0, 0, 64, 64);
  for (let i = 0; i < 170; i++) { const x = r() * 64, y = r() * 64, w = 1 + r() * 5; g.fillStyle = ['#a24e22', '#5a2812', '#b8642c', '#3e1a0c', '#8c4420'][i % 5]; g.globalAlpha = 0.35 + r() * 0.5; g.beginPath(); g.ellipse(x, y, w, w * (0.4 + r() * 0.6), r() * 3, 0, TAU); g.fill(); }
  for (let i = 0; i < 18; i++) { g.fillStyle = i % 3 ? '#4f7a66' : '#2f5a4e'; g.globalAlpha = 0.45; g.fillRect(r() * 64, r() * 64, 1 + r() * 3, 1 + r() * 2); }
  g.globalAlpha = 1; tex = new THREE.CanvasTexture(c); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.colorSpace = THREE.SRGBColorSpace; tex.magFilter = THREE.NearestFilter; return tex;
}
export const rustMat = (o = {}) => new THREE.MeshLambertMaterial({ map: rustTex(), flatShading: true, ...o });

// ---------- the shapes ----------
// A fishing hook hanging from its eye at (0, 0, 0): the shank goes down, bends round towards +x and comes back up to a
// point with a barb on it. 1 = about 3.4 long. glow = the point and barb, which light up
export function hookParts() {
  const body = [], glow = [];
  const sh = new THREE.CylinderGeometry(0.12, 0.12, 2.2, 7); sh.translate(0, -0.24 - 1.1, 0); body.push(sh);
  const eye = new THREE.TorusGeometry(0.24, 0.075, 5, 12); body.push(eye);
  const bend = new THREE.TorusGeometry(0.62, 0.12, 6, 16, Math.PI); bend.rotateZ(Math.PI); bend.translate(0.62, -2.44, 0); body.push(bend);
  const up = new THREE.CylinderGeometry(0.1, 0.12, 0.5, 7); up.translate(1.24, -2.44 + 0.25, 0); body.push(up);
  const tip = new THREE.ConeGeometry(0.1, 0.75, 7); tip.translate(1.24, -2.44 + 0.5 + 0.37, 0); glow.push(tip);
  const barb = new THREE.ConeGeometry(0.075, 0.5, 5); barb.translate(0, 0.25, 0); barb.rotateZ(2.55); barb.translate(1.2, -2.44 + 0.95, 0); glow.push(barb);
  return { body, glow };
}
// A ship's anchor hanging from its ring at (0, 0, 0): ring, shank, the bar across the top, two curved arms and two flukes.
// 1 = about 4.3 tall
export function anchorParts() {
  const body = [], glow = [];
  body.push(new THREE.TorusGeometry(0.42, 0.15, 6, 14));
  const sh = new THREE.CylinderGeometry(0.27, 0.32, 3.3, 8); sh.translate(0, -0.38 - 1.65, 0); body.push(sh);
  const st = new THREE.CylinderGeometry(0.18, 0.18, 2.5, 7); st.rotateX(Math.PI / 2); st.translate(0, -0.85, 0); body.push(st);
  for (const z of [-1.27, 1.27]) { const b = new THREE.SphereGeometry(0.26, 7, 5); b.translate(0, -0.85, z); body.push(b); }
  const arm = new THREE.TorusGeometry(1.3, 0.27, 6, 18, Math.PI * 0.8); arm.rotateZ(Math.PI * 1.1); arm.translate(0, -2.4, 0); body.push(arm);
  const crown = new THREE.SphereGeometry(0.4, 8, 6); crown.translate(0, -3.7, 0); body.push(crown);
  for (const s of [-1, 1]) { const w = s < 0 ? Math.PI * 1.1 : Math.PI * 1.9, p = V(Math.cos(w) * 1.3, -2.4 + Math.sin(w) * 1.3, 0), fl = new THREE.ConeGeometry(0.58, 1.2, 4); fl.scale(1, 1, 0.4); fl.translate(0, 0.35, 0); fl.rotateZ(s * -0.45); fl.translate(p.x, p.y, 0); glow.push(fl); }
  // barnacles
  let q = 3; const r = () => ((q = (q * 16807) % 2147483647) / 2147483647); for (let i = 0; i < 9; i++) { const b = new THREE.ConeGeometry(0.09 + r() * 0.06, 0.12, 6); b.rotateX(Math.PI / 2); b.translate(0, 0, 0.27); b.rotateY(r() * TAU); b.translate(0, -1.2 - r() * 2.3, 0); body.push(b); }
  return { body, glow };
}
// one link of chain, long way along y
const linkGeo = () => new THREE.TorusGeometry(0.25, 0.075, 4, 8).scale(0.72, 1, 1);
const merge = (L) => { const g = new THREE.BufferGeometry(), P = [], N = [], U = []; for (const x of L) { const n = x.index ? x.toNonIndexed() : x; P.push(...n.attributes.position.array); N.push(...n.attributes.normal.array); U.push(...n.attributes.uv.array); } g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); return g; };
// a hook or anchor as two meshes: rusty iron and the part that glows
function piece(parts, mat, hotMat) { const g = new THREE.Group(), a = new THREE.Mesh(merge(parts.body), mat), b = new THREE.Mesh(merge(parts.glow), hotMat); a.castShadow = b.castShadow = true; g.add(a, b); g.traverse((o) => { o.frustumCulled = false; }); return g; }
export const makeHook = (mat, hot) => piece(hookParts(), mat, hot), makeAnchor = (mat, hot) => piece(anchorParts(), mat, hot);

export class HookFX {
  constructor(scene, fx, low) {
    this.scene = scene; this.fx = fx; this.low = low; this.t = 0; this.Q = new THREE.Quaternion(); this.Q2 = new THREE.Quaternion(); this.M = new THREE.Matrix4(); this.S = V(); this.A = V(); this.B = V(); this.C = V(); this.Y = V(0, 1, 0); this.HC = new THREE.Color(0.25, 1, 0.85);
    const mat = this.mat = rustMat();
    // ---- chains: each one a line of links drawn in one go ----
    const lg = linkGeo(), N = this.LN = low ? 60 : 110; this.chains = Array.from({ length: low ? 6 : 10 }, () => { const m = new THREE.InstancedMesh(lg, mat, N); m.frustumCulled = false; m.visible = false; m.castShadow = !low; m.count = 0; scene.add(m); return { m, left: 0 }; });
    // ---- hooks on the ends of them ----
    const hot = () => new THREE.MeshBasicMaterial({ color: 0xffb08a });
    this.hooks = Array.from({ length: low ? 6 : 10 }, () => { const h = hot(), g = makeHook(mat, h); g.visible = false; scene.add(g); return { g, h, left: 0 }; });
    // ---- anchors: carried, thrown and dropped like Wildstone's boulders ----
    this.anchors = Array.from({ length: low ? 3 : 4 }, () => { const h = hot(), m = rustMat({ emissive: new THREE.Color(0) }), g = makeAnchor(m, h); g.visible = false; scene.add(g); return { g, h, m, p: V(), q: new THREE.Quaternion(), r: 1, on: false, hot: 0 }; });
  }
  // a chain from a to b. Keep calling it every frame. o: grow (how much of the way it has got), sag, wave (sideways sway), size (of the links), hot
  chain(i, a, b, o = {}) {
    const c = this.chains[i % this.chains.length], s = o.size || 1, gap = 0.4 * s, grow = o.grow === undefined ? 1 : Math.max(0, Math.min(1, o.grow)), L = a.distanceTo(b), n = Math.min(this.LN, Math.max(1, Math.floor(L * grow / gap))), sag = o.sag === undefined ? Math.min(2.5, L * 0.06) : o.sag, wv = o.wave || 0;
    const side = this.C.subVectors(b, a).cross(this.Y); if (side.lengthSq() < 1e-4) side.set(1, 0, 0); side.normalize();
    const at = (u, v) => v.lerpVectors(a, b, u).addScaledVector(this.Y, -sag * 4 * u * (1 - u)).addScaledVector(side, wv * Math.sin(Math.PI * u) * Math.sin(u * 9 + this.t * 7));
    c.left = 0.09; c.m.visible = true; c.m.count = n; this.S.set(s, s, s);
    for (let k = 0; k < n; k++) { const u = (k + 0.5) * gap / (L || 1); at(Math.min(1, u), this.A); at(Math.min(1, u + 0.01), this.B).sub(this.A); if (this.B.lengthSq() < 1e-8) this.B.set(0, -1, 0); this.Q.setFromUnitVectors(this.Y, this.B.normalize()); this.Q2.setFromAxisAngle(this.Y, k % 2 ? Math.PI / 2 : 0); this.Q.multiply(this.Q2); this.M.compose(this.A, this.Q, this.S); c.m.setMatrixAt(k, this.M); }
    c.m.instanceMatrix.needsUpdate = true; return at(Math.min(1, n * gap / (L || 1)), V());
  }
  // a hook at p (its eye), pointing down along dir (the way the bend is), turned round that by roll. s = size. Keep calling it
  hook(i, p, dir, s = 1, roll = 0, hot = 0) {
    const o = this.hooks[i % this.hooks.length]; o.left = 0.09; o.g.visible = true; o.g.position.copy(p); o.g.scale.setScalar(s);
    this.A.copy(dir); if (this.A.lengthSq() < 1e-6) this.A.set(0, -1, 0); this.Q.setFromUnitVectors(this.B.set(0, -1, 0), this.A.normalize()); this.Q2.setFromAxisAngle(this.B.set(0, 1, 0), roll); o.g.quaternion.copy(this.Q).multiply(this.Q2);
    o.h.color.setRGB(0.86, 0.66, 0.55).lerp(this.HC, Math.min(1, hot)); return o;
  }
  // something to carry about. Set o.p, o.r (size) and o.q every frame; drop(o) when done
  anchor(p, r = 1) { const o = this.anchors.find((x) => !x.on) || this.anchors[0]; o.p.copy(p); o.r = r; o.q.identity(); o.on = true; o.hot = 0; o.g.visible = true; return o; }
  owns(o) { return !!o && this.anchors.includes(o); }
  drop(o) { if (o) { o.on = false; o.g.visible = false; } }
  stop() { for (const o of this.anchors) this.drop(o); }
  update(dt) {
    this.t += dt;
    for (const l of [this.chains, this.hooks]) for (const o of l) if (o.left > 0 && (o.left -= dt) <= 0) { if (o.m) o.m.visible = false; else o.g.visible = false; }
    for (const o of this.anchors) if (o.on) { o.g.position.copy(o.p); o.g.quaternion.copy(o.q); o.g.scale.setScalar(Math.max(0.001, o.r)); o.m.emissive.setRGB(0.02 * o.hot, 0.2 * o.hot, 0.16 * o.hot); o.h.color.setRGB(0.86, 0.66, 0.55).lerp(this.HC, Math.min(1, o.hot)); }
  }
}
