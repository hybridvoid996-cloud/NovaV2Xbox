// Things for emotes, finishers and cosmetics to hold, wear or drop on people. Chunky blocks with a dark outline, like the
// fighters, all made in code. Pieces of the same colour are joined into one mesh, so a whole drum kit is a few draw calls.
import * as THREE from '/vendor/three/three.module.min.js';
import { mergeGeometries } from '/vendor/three/addons/utils/BufferGeometryUtils.js';

const TAU = Math.PI * 2, INK = new THREE.LineBasicMaterial({ color: 0x07060a }), S = Math.sin;
export class Kit {
  constructor() { this.by = new Map(); this.edge = []; this.g = new THREE.Group(); }
  // o = { p: [x,y,z], r: [x,y,z], s: scale or [x,y,z], glow: own light 0..1, line: false for no outline }
  add(geo, color, o = {}) {
    let g = geo; if (o.s) g.scale(...(Array.isArray(o.s) ? o.s : [o.s, o.s, o.s])); if (o.r) g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...o.r))); if (o.p) g.translate(...o.p);
    if (g.index) g = g.toNonIndexed(); g.deleteAttribute('uv');
    const key = color + '|' + (o.glow || 0); if (!this.by.has(key)) this.by.set(key, { color, glow: o.glow || 0, l: [] }); this.by.get(key).l.push(g);
    if (o.line !== false) this.edge.push(new THREE.EdgesGeometry(g, o.line || 30)); return this;
  }
  box(c, s, p, o = {}) { return this.add(new THREE.BoxGeometry(...s), c, { p, ...o }); }
  ball(c, r, p, o = {}) { return this.add(new THREE.IcosahedronGeometry(r, o.d === undefined ? 1 : o.d), c, { p, line: false, ...o }); }
  tube(c, r0, r1, h, p, o = {}) { return this.add(new THREE.CylinderGeometry(r0, r1, h, o.n || 12), c, { p, line: 40, ...o }); }
  cone(c, r, h, p, o = {}) { return this.add(new THREE.ConeGeometry(r, h, o.n || 8), c, { p, line: 35, ...o }); }
  ring(c, r, t, p, o = {}) { return this.add(new THREE.TorusGeometry(r, t, o.k || 6, o.n || 22, o.arc || TAU), c, { p, line: false, ...o }); }
  // a flat outline pushed out to a thickness: pts = [[x, y], ...]
  cut(c, pts, d, p, o = {}) { const s = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y))); return this.add(new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }).translate(0, 0, -d / 2), c, { p, ...o }); }
  done(shadow = true) {
    for (const { color, glow, l } of this.by.values()) { const C = new THREE.Color(color), m = new THREE.Mesh(l.length > 1 ? mergeGeometries(l) : l[0], new THREE.MeshLambertMaterial({ color: C, emissive: C.clone().multiplyScalar(glow), flatShading: true })); m.castShadow = shadow && glow < 0.8; this.g.add(m); }
    if (this.edge.length) this.g.add(new THREE.LineSegments(mergeGeometries(this.edge), INK)); return this.g;
  }
}
const K = () => new Kit();
export const heartPts = (s) => Array.from({ length: 28 }, (_, i) => { const a = i / 28 * TAU; return [s * 16 * S(a) ** 3 / 16, s * (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) / 16]; });
export const starPts = (r, q = 0.45, n = 5) => Array.from({ length: n * 2 }, (_, i) => { const a = i / n * Math.PI + Math.PI / 2, k = i % 2 ? r * q : r; return [Math.cos(a) * k, S(a) * k]; });
const part = (parent, k, x = 0, y = 0, z = 0) => { const g = k.done(); g.position.set(x, y, z); parent.add(g); return g; };
const group = (tick) => { const g = new THREE.Group(); if (tick) g.userData.tick = tick; return g; };
// see-through glowing stuff: beams, energy wings, rings of light
export const glowMat = (c, o = 0.6, side = THREE.DoubleSide) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, blending: THREE.AdditiveBlending, side, fog: false });

export const PROPS = {
  guitar() {
    const k = K(); k.cut(0xd8263c, [[-0.2, -1.1], [-0.75, -1.0], [-0.95, -0.5], [-0.62, 0], [-0.9, 0.55], [-0.34, 0.5], [-0.2, 0.3], [0.2, 0.3], [0.34, 0.5], [0.9, 0.72], [0.62, 0], [0.95, -0.5], [0.75, -1.0], [0.2, -1.1]], 0.32, [0, 0, 0]);
    k.cut(0xf4f1ea, [[-0.3, -0.75], [-0.42, -0.2], [0.1, 0.2], [0.5, -0.1], [0.4, -0.75]], 0.06, [0, 0, 0.19]).box(0x3b2317, [0.26, 2.5, 0.16], [0, 1.45, 0.12]).cut(0x17151c, [[-0.2, 0], [-0.3, 0.6], [0.34, 0.75], [0.2, 0]], 0.18, [0, 2.7, 0.1]);
    for (let i = 0; i < 6; i++) k.box(0xc9ccd4, [0.2, 0.03, 0.02], [0, 0.6 + i * 0.34, 0.21], { line: false }); for (const s of [-1, 1]) k.box(0x17151c, [0.5, 0.13, 0.06], [0, -0.2 * s - 0.1, 0.24]); return k.done();
  },
  drums() {
    const g = group(), k = K(), hoop = (x, y, z, r, o) => k.ring(0xd5dae2, r, 0.06, [x, y, z], o);
    k.tube(0x1a1c26, 1.15, 1.15, 1.2, [0, 1.15, 0], { r: [Math.PI / 2, 0, 0], n: 18 }).tube(0xf4f1ea, 1.02, 1.02, 0.1, [0, 1.15, 0.62], { r: [Math.PI / 2, 0, 0], n: 18 }); hoop(0, 1.15, 0.66, 1.1); k.cut(0xff3d6a, starPts(0.62), 0.06, [0, 1.15, 0.7]);
    for (const [x, y, z, r, h] of [[-0.75, 2.35, 0.05, 0.6, 0.6], [0.75, 2.35, 0.05, 0.6, 0.6], [-1.75, 1.55, -0.6, 0.62, 0.45], [1.8, 1.25, -0.7, 0.78, 1.15]]) k.tube(0xff3d6a, r, r, h, [x, y, z], { n: 16 }).tube(0xf4f1ea, r * 0.96, r * 0.96, 0.08, [x, y + h / 2 + 0.02, z], { n: 16, line: false });
    for (const [x, z] of [[-2.1, 0.2], [2.15, 0.2]]) k.tube(0x8a90a0, 0.05, 0.05, 3.2, [x, 1.6, z], { line: false }); part(g, k);
    const cy = [-1, 1].map((s) => part(g, K().tube(0xbfc9d8, 0.95, 0.95, 0.06, [0, 0, 0], { n: 18 }).ball(0x8a90a0, 0.14, [0, 0.08, 0]), s * 2.12, 3.22, 0.2)); g.userData.tick = (t) => cy.forEach((c, i) => { c.rotation.z = (i ? -1 : 1) * 0.16 + S(t * 22 + i) * 0.1 * Math.exp(-((t * 2.1 + i * 0.5) % 1) * 3); }); return g;
  },
  oath() {
    const k = K(); k.cut(0x1fb8f0, [[0.02, -5.3], [0.3, -4.3], [0.2, -3.5], [0.44, -2.8], [0.32, -1.9], [0.4, -0.7], [-0.4, -0.7], [-0.28, -1.6], [-0.46, -2.4], [-0.24, -3.2], [-0.32, -4.4]], 0.16, [0, 0, 0], { glow: 0.75 }).cut(0xd8fbff, [[0.02, -4.7], [0.12, -3.6], [0.16, -2.4], [0.14, -0.7], [-0.14, -0.7], [-0.12, -2.2], [-0.1, -3.7]], 0.24, [0, 0, 0], { glow: 1, line: false });
    k.cut(0x171a36, [[-0.95, -0.95], [-0.5, -0.4], [0, -0.32], [0.5, -0.4], [0.95, -0.95], [0.62, -0.62], [0.3, -0.78], [0, -1.1], [-0.3, -0.78], [-0.62, -0.62]], 0.3, [0, 0, 0]).tube(0x0d0f22, 0.1, 0.12, 0.95, [0, 0.05, 0], { n: 6 }).ball(0x6a5cff, 0.19, [0, 0.62, 0], { d: 0, glow: 0.9 }); return k.done();
  },
  stick() { return K().tube(0xc99a6a, 0.06, 0.08, 1.5, [0, -0.5, 0.35], { r: [1, 0, 0] }).ball(0xe6c49c, 0.11, [0, -0.1, 0.98]).done(); },
  dj() {
    const g = group(), k = K(); k.box(0x16171f, [5.2, 2.1, 1.5], [0, 1.05, 0]).box(0x262836, [5.5, 0.18, 1.8], [0, 2.18, 0]); for (let i = 0; i < 9; i++) k.box([0x24e0c4, 0xff3d8a, 0x3d9bff][i % 3], [0.4, 0.2 + 1.3 * Math.abs(S(i * 1.7)), 0.05], [-2.1 + i * 0.52, 1.05, 0.78], { glow: 0.9, line: false }); k.box(0x3a3d50, [0.9, 0.1, 1.2], [0, 2.32, 0]); for (let i = 0; i < 4; i++) k.box(i % 2 ? 0xff3d8a : 0x24e0c4, [0.1, 0.12, 0.2], [-0.3 + i * 0.2, 2.4, 0.1 - 0.14 * i], { glow: 0.8 }); part(g, k);
    const disc = [-1, 1].map((s) => part(g, K().tube(0x0d0d12, 0.72, 0.72, 0.1, [0, 0, 0], { n: 20 }).tube(s > 0 ? 0xff3d8a : 0x24e0c4, 0.24, 0.24, 0.12, [0, 0, 0], { glow: 0.7, line: false }).box(0xffffff, [0.05, 0.13, 0.5], [0, 0, 0.42], { line: false }), s * 1.55, 2.34, 0));
    const sp = [-1, 1].map((s) => part(g, K().box(0x111218, [1.7, 3.6, 1.5], [0, 1.8, 0]).tube(0x2c2f3d, 0.62, 0.62, 0.12, [0, 1.05, 0.78], { r: [Math.PI / 2, 0, 0], n: 18 }).tube(0x2c2f3d, 0.42, 0.42, 0.12, [0, 2.65, 0.78], { r: [Math.PI / 2, 0, 0], n: 16 }).ball(0xc9ccd4, 0.24, [0, 1.05, 0.82]).ball(0xc9ccd4, 0.15, [0, 2.65, 0.82]), s * 4, 0, -0.3));
    g.userData.tick = (t) => { const b = (t * 2.1333) % 1, q = 1 + 0.07 * Math.exp(-b * 7); disc[0].rotation.y = t * 4; disc[1].rotation.y = -t * 5 - S(t * 13) * 0.6; for (const s of sp) s.scale.set(q, 1 + (q - 1) * 0.5, q); }; return g;
  },
  throne() {
    const k = K(); k.box(0x241a2e, [3.1, 1.05, 2.5], [0, 0.55, -0.1]).box(0x8c1230, [2.5, 0.34, 2.1], [0, 1.2, 0.02]).box(0x241a2e, [3.1, 4.6, 0.55], [0, 3.1, -1.25]).box(0x8c1230, [2.2, 3.1, 0.2], [0, 3.2, -0.92]);
    for (const s of [-1, 1]) { k.box(0x241a2e, [0.5, 0.35, 2.2], [s * 1.45, 2.15, 0]).box(0x241a2e, [0.42, 1, 0.42], [s * 1.45, 1.6, 0.85]).ball(0xff4a5c, 0.3, [s * 1.45, 2.4, 1.05], { glow: 0.6, d: 0 }).cone(0xbfc6d6, 0.34, 1.5, [s * 1.35, 6.0, -1.25], { n: 5 }).cone(0xbfc6d6, 0.26, 1.1, [s * 1.85, 4.6, -1.25], { r: [0, 0, -s * 0.9], n: 5 }); }
    k.cone(0xbfc6d6, 0.5, 2, [0, 6.3, -1.25], { n: 5 }).ball(0xff4a5c, 0.42, [0, 5.15, -0.95], { glow: 0.7, d: 0 }).box(0x1a1322, [4.4, 0.3, 3.8], [0, 0.1, 0.2]); return k.done();
  },
  bigl() { return K().cut(0xff2f6a, [[-1.5, 2.2], [-0.4, 2.2], [-0.4, -1.1], [1.6, -1.1], [1.6, -2.2], [-1.5, -2.2]], 0.9, [0, 0, 0], { glow: 0.55 }).done(); },
  // Battle Coins flicked off a hand, one after another
  change() {
    const g = group((t) => { g.children.forEach((m, i) => { const u = (t * 0.73 + i / 16) % 1, s = i * 2.399, live = t > 0.4 + (1 - i / 16) * 0.2; m.visible = live; m.position.set(-1.75 * (1 - u) + u * Math.cos(s) * 1.6, 5 + 6.5 * u - 11.2 * u * u, 0.2 + 5 * u + S(s) * u * 1.4); m.rotation.set(t * 9 + i, i, t * 5); }); });
    const G = new THREE.CylinderGeometry(0.34, 0.34, 0.12, 6), E = new THREE.EdgesGeometry(G), M = new THREE.MeshLambertMaterial({ color: 0x24e0c4, emissive: 0x0f6f62, flatShading: true }); for (let i = 0; i < 16; i++) { const m = new THREE.Mesh(G, M); m.add(new THREE.LineSegments(E, INK)); g.add(m); } return g;
  },
  stack() { const a = group((t) => { a.rotation.y = t * 0.5; a.position.y = 0.05 * S(t * 2); }), k = K(), L = [[0, 0, 5], [-1.1, 0.5, 3], [1, 0.6, 4], [-0.4, -1, 2], [0.7, -0.9, 3]]; for (const [x, z, n] of L) for (let i = 0; i < n; i++) k.tube(i % 2 ? 0x1fc4ab : 0x24e0c4, 0.6, 0.6, 0.26, [x + 0.05 * S(i * 3), 0.15 + i * 0.28, z], { n: 6, glow: 0.2 }); part(a, k); return a; },
  book() { const g = group(), L = [-1, 1].map((s) => part(g, K().box(0x2456c8, [1.05, 0.08, 1.4], [s * 0.54, 0, 0]).box(0xf4f1ea, [0.95, 0.12, 1.28], [s * 0.5, 0.09, 0]).box(0x9aa0ae, [0.6, 0.01, 0.05], [s * 0.5, 0.16, -0.3], { line: false }).box(0x9aa0ae, [0.6, 0.01, 0.05], [s * 0.5, 0.16, -0.05], { line: false }).box(0x9aa0ae, [0.45, 0.01, 0.05], [s * 0.45, 0.16, 0.2], { line: false }))); L[0].rotation.z = -0.25; L[1].rotation.z = 0.25; return g; },
  ball() { const g = group((t) => { g.children[0].rotation.y = t * 11; }), k = K(); k.ball(0xe2662a, 0.8, [0, 0, 0], { d: 2 }); for (const r of [[0, 0, 0], [0, Math.PI / 2, 0], [Math.PI / 2, 0, 0]]) k.ring(0x2a130a, 0.805, 0.025, [0, 0, 0], { r, n: 28, k: 4 }); part(g, k); return g; },
  balls() { const g = group(), B = [0xff3d6a, 0x24e0c4, 0x3d9bff].map((c) => part(g, K().ball(c, 0.42, [0, 0, 0], { d: 1 }).ring(0xffffff, 0.425, 0.05, [0, 0, 0], { k: 4 }))); g.userData.tick = (t) => B.forEach((b, i) => { const u = (t * 1.05 + i / 3) % 1, hop = u < 0.72 ? u / 0.72 : 0, down = u >= 0.72 ? (u - 0.72) / 0.28 : 0; b.position.set(u < 0.72 ? 1 - 2 * hop : -1 + 2 * down, u < 0.72 ? 5 * 4 * hop * (1 - hop) * 0.82 : -0.5 * S(down * Math.PI), 0); b.rotation.x = t * 9; }); return g; },
  cloud() { const g = group((t) => { g.children[0].scale.setScalar(Math.min(1, t * 2.5) * (1 + 0.03 * S(t * 3))); }), k = K(); for (const [x, y, z, r] of [[0, 0, 0, 1.15], [-1.15, -0.15, 0.1, 0.85], [1.15, -0.1, 0, 0.9], [0.55, 0.45, -0.1, 0.85], [-0.6, 0.4, 0, 0.8], [0.3, -0.1, 0.7, 0.7]]) k.ball(0x6d7788, r, [x, y, z]); part(g, k); return g; },
  fire() { const k = K(); for (let i = 0; i < 3; i++) k.tube(0x5a3620, 0.2, 0.2, 2.1, [0, 0.32, 0], { r: [Math.PI / 2, 0, i * Math.PI / 3 + 0.2], n: 7 }); for (let i = 0; i < 9; i++) k.ball(0x767b86, 0.36, [Math.cos(i / 9 * TAU) * 1.35, 0.2, S(i / 9 * TAU) * 1.35], { d: 0, line: 10 }); return k.done(); },
  mallow() { return K().tube(0x6a4226, 0.05, 0.06, 2.6, [0, -0.5, 1.2], { r: [1.25, 0, 0], line: false }).tube(0xf7f3ee, 0.2, 0.2, 0.36, [0, -0.08, 2.4], { r: [1.25, 0, 0] }).done(); },
  gift() {
    const g = group(); part(g, K().box(0xd42a44, [3, 2.6, 3], [0, 1.3, 0]).box(0xf4f1ea, [0.5, 2.64, 3.06], [0, 1.3, 0]).box(0xf4f1ea, [3.06, 2.64, 0.5], [0, 1.3, 0]));
    const lid = part(g, K().box(0xb81f38, [3.35, 0.7, 3.35], [0, 0, 0]).box(0xf4f1ea, [0.55, 0.74, 3.4], [0, 0, 0]).box(0xf4f1ea, [3.4, 0.74, 0.55], [0, 0, 0]).ring(0xf4f1ea, 0.5, 0.15, [0.5, 0.72, 0], { r: [0.3, 0.4, 0.4] }).ring(0xf4f1ea, 0.5, 0.15, [-0.5, 0.72, 0], { r: [0.3, -0.4, -0.4] }), 0, 2.85, 0); g.userData.lid = lid; return g;
  },
  flag() { const g = group(), N = 9, c = new THREE.PlaneGeometry(3, 1.9, N, 1).translate(1.5, 0, 0), p = c.attributes.position, rest = p.array.slice(), m = new THREE.Mesh(c, new THREE.MeshLambertMaterial({ color: 0xd8263c, side: THREE.DoubleSide })); part(g, K().tube(0xc9ccd4, 0.09, 0.09, 7, [0, 3.5, 0]).ball(0xf4f1ea, 0.22, [0, 7.1, 0])); const s = part(g, K().cut(0xf4f1ea, starPts(0.55), 0.14, [0, 0, 0]), 1.2, 5.9, 0); m.position.set(0, 5.9, 0); m.castShadow = true; g.add(m); g.userData.tick = (t) => { for (let i = 0; i < p.count; i++) { const x = rest[i * 3]; p.array[i * 3 + 2] = S(t * 7 - x * 2) * 0.16 * x; } p.needsUpdate = true; s.position.z = S(t * 7 - 2.4) * 0.19; s.rotation.y = -Math.cos(t * 7 - 2.4) * 0.35; }; g.userData.cloth = m; return g; },
  disco() {
    const g = group(), b = new THREE.Mesh(new THREE.SphereGeometry(1.25, 16, 11).toNonIndexed(), new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, emissive: 0x333a4a })), n = b.geometry.attributes.position.count, col = new Float32Array(n * 3); for (let i = 0; i < n; i += 3) { const v = 0.45 + 0.55 * Math.random(); for (let j = 0; j < 9; j++) col[i * 3 + j] = v * [0.8, 0.9, 1][j % 3]; } b.geometry.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.add(b);
    part(g, K().tube(0x8a90a0, 0.05, 0.05, 6, [0, 4.2, 0], { line: false })); const rays = [0xff3d8a, 0x24e0c4, 0x3d9bff, 0xb45cff, 0xff6a3c].map((c, i) => { const r = new THREE.Mesh(new THREE.ConeGeometry(1.3, 11, 14, 1, true).translate(0, -5.5, 0), glowMat(c, 0.2)); r.rotation.order = 'YXZ'; r.userData.i = i; g.add(r); return r; });
    g.userData.tick = (t) => { b.rotation.y = t * 1.6; for (const r of rays) { r.rotation.y = r.userData.i / 5 * TAU + t * 0.9; r.rotation.x = 0.62 + 0.2 * S(t * 2.1 + r.userData.i * 2); } }; return g;
  },
  floor() {      // a dance floor: 5 x 5 tiles that light up in turn
    const N = 5, g = group(), C = [0xff3d8a, 0x24e0c4, 0x3d9bff, 0xb45cff, 0xff6a3c].map((c) => new THREE.Color(c)), m = new THREE.InstancedMesh(new THREE.BoxGeometry(2.3, 0.24, 2.3), new THREE.MeshBasicMaterial(), N * N), M = new THREE.Matrix4(), q = new THREE.Color(); for (let i = 0; i < N * N; i++) { m.setMatrixAt(i, M.makeTranslation((i % N - 2) * 2.45, 0.12, (Math.floor(i / N) - 2) * 2.45)); m.setColorAt(i, C[i % 5]); } m.frustumCulled = false; g.add(m, part(g, K().box(0x0f0f16, [12.6, 0.2, 12.6], [0, 0.05, 0])));
    g.userData.tick = (t) => { const b = Math.floor(t * 2.1333 * 2); for (let i = 0; i < N * N; i++) { const h = (i * 7 + b * 11 + (i * b) % 5) % 25; q.copy(C[(i + b) % 5]).multiplyScalar(h < 11 ? 1 : 0.16); m.setColorAt(i, q); } m.instanceColor.needsUpdate = true; }; return g;
  },
  hoop() { const g = group(), h = part(g, K().ring(0xff3d8a, 1.75, 0.13, [0, 0, 0], { r: [Math.PI / 2, 0, 0], n: 34, k: 7, glow: 0.35 }).ring(0xffffff, 1.75, 0.14, [0, 0, 0], { r: [Math.PI / 2, 0, 0], n: 8, k: 7, arc: 1.2, glow: 0.35 }).ring(0xffffff, 1.75, 0.14, [0, 0, 0], { r: [Math.PI / 2, Math.PI, 0], n: 8, k: 7, arc: 1.2, glow: 0.35 })); g.userData.tick = (t) => { const a = t * 10; h.rotation.set(0.14 * S(a), a, 0.14 * Math.cos(a)); g.children[0].position.set(Math.cos(a) * 0.5, 0.12 * S(t * 3.3), S(a) * 0.5); }; return g; },
  bell() { const k = K().tube(0x8a90a0, 0.09, 0.09, 1.5, [0, -0.35, 0.1], { r: [0, 0, Math.PI / 2] }); for (const s of [-1, 1]) k.tube(0x1b1d27, 0.48, 0.48, 0.34, [s * 0.75, -0.35, 0.1], { r: [0, 0, Math.PI / 2], n: 8 }).tube(0x3a3f52, 0.34, 0.34, 0.2, [s * 1, -0.35, 0.1], { r: [0, 0, Math.PI / 2], n: 8 }); return k.done(); },
  club() { return K().tube(0xc9ccd4, 0.06, 0.06, 4, [0, -2, 0.1], { line: false }).tube(0x1b1d27, 0.1, 0.1, 1, [0, -0.2, 0.1]).box(0x2c3040, [0.42, 0.42, 0.95], [0, -4, 0.45]).done(); },
  tomb() {
    const k = K(), arch = [[-1.7, 0], [-1.7, 3.1]]; for (let i = 1; i < 9; i++) { const a = Math.PI - i / 9 * Math.PI; arch.push([Math.cos(a) * 1.7, 3.1 + S(a) * 1.5]); } arch.push([1.7, 3.1], [1.7, 0]); k.cut(0x7d838f, arch, 0.8, [0, 0.4, 0]).box(0x6a707b, [4.4, 0.6, 1.7], [0, 0.3, 0]).box(0x4c525c, [1.9, 0.2, 0.1], [0, 3.3, 0.42]).box(0x4c525c, [1.5, 0.2, 0.1], [0, 2.8, 0.42]).box(0x4c525c, [1.7, 0.2, 0.1], [0, 2.3, 0.42]);
    k.ball(0x5a3d28, 1.6, [0, -0.5, 2.6], { s: [1.1, 0.62, 1.7], d: 1, line: 12 }); for (let i = 0; i < 5; i++) k.ball(0x5f9a48, 0.28, [-2 + i, 0.62, 0.95 - (i % 2) * 0.2], { d: 0 }); return k.done();
  },
  flower() { const k = K().tube(0x4d8a3a, 0.06, 0.06, 1.5, [0, 0.7, 0], { line: false }); for (let i = 0; i < 6; i++) k.ball(0xf4f1ea, 0.2, [Math.cos(i / 6 * TAU) * 0.28, 1.5, S(i / 6 * TAU) * 0.28]); return k.ball(0xff6a3c, 0.2, [0, 1.56, 0]).done(); },
  ice() { const m = new THREE.Mesh(new THREE.BoxGeometry(3.6, 6.4, 3), new THREE.MeshLambertMaterial({ color: 0x9fe4ff, emissive: 0x1c5a80, transparent: true, opacity: 0.55, flatShading: true, depthWrite: false })), g = group(); m.position.y = 3.2; m.renderOrder = 2; g.add(m, new THREE.LineSegments(new THREE.EdgesGeometry(m.geometry), new THREE.LineBasicMaterial({ color: 0xffffff }))); g.children[1].position.y = 3.2; const k = K(); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; k.cone(0xcdf3ff, 0.45, 1.4 + (i % 3) * 0.6, [Math.cos(a) * 2, 0.6, S(a) * 1.75], { r: [S(a) * 0.5, 0, -Math.cos(a) * 0.5], n: 5, glow: 0.25 }); } part(g, k); return g; },
  piano() {
    const k = K().cut(0x14141b, [[-2.6, 0], [-2.6, 3.4], [-1.2, 4.2], [0.4, 3.2], [2.2, 2.6], [2.6, 1.4], [2.6, 0]], 1.1, [0, 2.6, 1.9], { r: [-Math.PI / 2, 0, 0] }); k.box(0x1d1d26, [5.2, 0.4, 1.3], [0, 2.3, 2.3]).box(0xf4f1ea, [4.8, 0.16, 0.95], [0, 2.58, 2.45]); for (let i = 0; i < 13; i++) if (i % 7 !== 2 && i % 7 !== 6) k.box(0x0a0a0e, [0.2, 0.14, 0.55], [-2.1 + i * 0.36, 2.7, 2.25], { line: false });
    for (const [x, z] of [[-2.2, 1.9], [2.2, 1.9], [-1.4, -1.6]]) k.tube(0x14141b, 0.2, 0.14, 2.1, [x, 1.05, z], { n: 8 }); return k.done();
  },
  rocket() { const k = K().tube(0xf4f1ea, 0.95, 0.95, 5, [0, 3.6, 0], { n: 14 }).cone(0xd8263c, 1, 2, [0, 7.1, 0], { n: 14 }).tube(0xd8263c, 0.98, 0.98, 0.5, [0, 1.7, 0], { n: 14 }).tube(0x2c3040, 0.6, 0.85, 0.7, [0, 0.8, 0], { n: 12 }).ball(0x3d9bff, 0.5, [0, 5, 0.7], { glow: 0.4 }); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.78; k.add(new THREE.BoxGeometry(1.3, 1.9, 0.16).translate(1.45, 0, 0).rotateY(a), 0xd8263c, { p: [0, 1.6, 0] }); } return k.done(); },
  ufo() {
    const g = group(), k = K().tube(0xaeb6c6, 4.4, 2.2, 0.9, [0, 0, 0], { n: 22 }).tube(0x6d7588, 2.2, 4.2, 0.7, [0, 0.8, 0], { n: 22 }).ball(0x7ff0ff, 1.8, [0, 1.3, 0], { s: [1, 0.9, 1], d: 2, glow: 0.35 }); part(g, k); const L = part(g, (() => { const q = K(); for (let i = 0; i < 10; i++) q.ball(i % 2 ? 0xff3d8a : 0x24e0c4, 0.3, [Math.cos(i / 10 * TAU) * 3.9, 0.02, S(i / 10 * TAU) * 3.9], { glow: 1 }); return q; })());
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 3.8, 1, 22, 1, true).translate(0, -0.5, 0), glowMat(0x6affd8, 0.32)); beam.position.y = -0.4; g.add(beam); g.userData.beam = beam; g.userData.tick = (t) => { L.rotation.y = t * 3; }; return g;
  },
  snowball() { return K().ball(0xf2f8ff, 4, [0, 0, 0], { d: 2 }).done(); },
  hole() {
    const u = { t: { value: 0 }, k: { value: 1 } }, m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, vertexShader: 'varying vec2 q;void main(){q=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `uniform float t,k;varying vec2 q;void main(){float r=length(q);if(r>1.)discard;float a=atan(q.y,q.x),s=sin(a*3.+log(r+.05)*7.+t*7.),s2=sin(a*7.+log(r+.05)*12.+t*11.);
      vec3 c=mix(vec3(.01,0.,.03),vec3(.45,.1,1.),smoothstep(.35,.95,r)*(.5+.5*s));c+=vec3(.6,.85,1.)*smoothstep(.75,1.,s2)*smoothstep(.3,.8,r)*.7;c+=vec3(.9,.7,1.)*smoothstep(.1,.0,abs(r-.86));gl_FragColor=vec4(c,smoothstep(1.,.9,r)*k);}` })), g = group((t) => { u.t.value = t; }); m.position.y = 0.2; m.renderOrder = 2; g.add(m); return g;
  },
  planets() { const g = group(), L = [[0x3d9bff, 0.55, 3, 0.35, 1.7], [0xff6a3c, 0.4, 2.3, -0.4, 2.6], [0xb45cff, 0.75, 4, 0.12, 1.1]].map(([c, r, R, tilt, w], i) => { const k = K().ball(c, r, [0, 0, 0], { d: 2, glow: 0.25 }); if (i === 2) k.ring(0xe6d8ff, r * 1.6, 0.07, [0, 0, 0], { r: [1.2, 0, 0], glow: 0.3 }); const o = new THREE.Mesh(new THREE.RingGeometry(R - 0.03, R + 0.03, 60).rotateX(Math.PI / 2), glowMat(c, 0.55)), q = new THREE.Group(); q.rotation.z = tilt; q.add(o); g.add(q); const b = part(q, k); return { b, R, w }; }); g.userData.tick = (t) => { for (const { b, R, w } of L) { b.position.set(Math.cos(t * w) * R, 0, S(t * w) * R); b.rotation.y = t * 2; } }; return g; },
  wings() { return wings([0x7fe8ff, 0xffffff], 5.4, 6, true); },
  heart() { return K().cut(0xff3d6a, heartPts(1.5), 0.7, [0, 0, 0], { glow: 0.35, line: 40 }).done(); },
  sun() { const g = group(), a = part(g, K().ball(0xffffff, 1, [0, 0, 0], { d: 2, glow: 1 })), b = new THREE.Mesh(new THREE.IcosahedronGeometry(1.35, 3), glowMat(0x24e0c4, 0.5)), c = new THREE.Mesh(new THREE.IcosahedronGeometry(1.8, 3), glowMat(0xb45cff, 0.3)); g.add(b, c); g.userData.tick = (t) => { b.scale.setScalar(1 + 0.06 * S(t * 19)); c.scale.setScalar(1 + 0.08 * S(t * 13 + 1)); a.rotation.y = t * 3; }; return g; },
};
// a pair of wings. c = [feathers, tips], span, how many feathers, see = see-through light instead of solid
export function wings([c, tip], span, n, see, shape = 'feather') {
  const g = new THREE.Group(), side = [-1, 1].map((s) => {
    const w = new THREE.Group(), geos = [], tips = [];
    for (let i = 0; i < n; i++) {
      const a = 1.15 - i * (1.75 / n), L = span * (0.98 - 0.075 * i) * (i === 0 ? 0.92 : 1), wide = shape === 'shard' ? 0.3 : 0.42, sh = new THREE.Shape(); sh.moveTo(0, -wide * 0.5); sh.lineTo(L * 0.72, -wide); sh.lineTo(L, shape === 'shard' ? 0.1 : 0.25); sh.lineTo(L * 0.6, wide); sh.lineTo(0, wide * 0.5);
      const q = new THREE.ShapeGeometry(sh).rotateZ(a).translate(0, -0.12 * i, -0.03 * i); q.scale(s, 1, 1); (i % 2 && shape === 'shard' ? tips : geos).push(q.toNonIndexed()); if (shape !== 'shard') { const t2 = new THREE.Shape(); t2.moveTo(L * 0.72, -wide * 0.98); t2.lineTo(L * 1.01, 0.25); t2.lineTo(L * 0.62, wide); const z = new THREE.ShapeGeometry(t2).rotateZ(a).translate(0, -0.12 * i, 0.03 - 0.03 * i); z.scale(s, 1, 1); tips.push(z.toNonIndexed()); }
    }
    const mat = (col, o) => see ? new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: o + 0.22, depthWrite: false, side: THREE.DoubleSide, fog: false }) : new THREE.MeshLambertMaterial({ color: col, side: THREE.DoubleSide, emissive: new THREE.Color(col).multiplyScalar(0.18), flatShading: true });
    for (const [l, col, o] of [[geos, c, 0.5], [tips, tip, 0.6]]) if (l.length) { const m = new THREE.Mesh(mergeGeometries(l), mat(col, o)); m.castShadow = !see; w.add(m); if (!see) w.add(new THREE.LineSegments(new THREE.EdgesGeometry(m.geometry), INK)); }
    w.position.x = s * 0.25; g.add(w); return w;
  });
  g.userData.tick = (t, sp = 0) => { const q = 0.25 + 0.16 * S(t * (2.2 + sp * 0.2)) + Math.min(0.5, sp * 0.02); side[0].rotation.y = q; side[1].rotation.y = -q; }; return g;
}
