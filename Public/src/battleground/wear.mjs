// Accessories and aura colors. Small blocky pieces made in code that hang on the fighter's joints.
import * as THREE from '/vendor/three/three.module.min.js';
import { mergeGeometries } from '/vendor/three/addons/utils/BufferGeometryUtils.js';
import { byId } from './items.mjs?v=5';
import { MORE } from './wear-more.mjs?v=6';

const M = (c, o) => new THREE.MeshLambertMaterial({ color: c, ...o });
const box = (w, h, d, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => new THREE.BoxGeometry(w, h, d).rotateX(rx).rotateY(ry).rotateZ(rz).translate(x, y, z);
const mesh = (geos, mat) => { const m = new THREE.Mesh(geos.length > 1 ? mergeGeometries(geos) : geos[0], mat); m.castShadow = true; return m; };
// a strip of cloth that hangs from its top edge and swings as you move
function cloth(w, len, seg, color, taper = 1) {
  const g = new THREE.PlaneGeometry(w, len, 1, seg).translate(0, -len / 2, 0), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) * (1 + (taper - 1) * -p.getY(i) / len));
  const m = new THREE.Mesh(g, M(color, { side: THREE.DoubleSide })), rest = p.array.slice(); m.castShadow = true; let sw = 0, t = Math.random() * 9;
  m.userData.tick = (dt, s) => {
    t += dt; const to = Math.min(1.15, (s.speed || 0) / 30) + (s.grounded === false ? 0.35 : 0); sw += (to - sw) * (1 - Math.exp(-dt * 6));
    for (let i = 0; i < p.count; i++) { const y = -rest[i * 3 + 1], u = y / len, a = sw * u * 1.1; p.array[i * 3 + 1] = -y * Math.cos(a); p.array[i * 3 + 2] = -(y * Math.sin(a) + Math.sin(t * (4 + sw * 7) - u * 4) * u * (0.07 + sw * 0.16)); }
    p.needsUpdate = true;
  };
  return m;
}
// f = fighter. returns [joint, object] pairs
const MAKE = {
  g_band(f) { const b = f.parts.geos.head.boundingBox, w = b.max.x - b.min.x, d = b.max.z - b.min.z, y = b.min.y + (b.max.y - b.min.y) * 0.76, g = new THREE.CylinderGeometry(w / 2 + 0.035, w / 2 + 0.035, 0.2, 18, 1, true).scale(1, 1, d / w).translate(0, y, 0), m = M(0xa8232c, { side: THREE.DoubleSide }), t1 = cloth(0.2, 1.1, 4, 0xa8232c), t2 = cloth(0.2, 0.85, 4, 0x8a1c24); t1.position.set(0.12, y, b.min.z - 0.05); t2.position.set(-0.12, y, b.min.z - 0.05); return [['head', mesh([g], m)], ['head', t1], ['head', t2]]; },
  g_horns(f) { const b = f.parts.geos.head.boundingBox, y = b.max.y - 0.1, m = M(0x2a2433), tip = M(0x9b6bff, { emissive: 0x4a22b0 }), o = []; for (const s of [-1, 1]) { o.push(mesh([new THREE.ConeGeometry(0.17, 0.6, 6).rotateZ(-s * 0.75).translate(s * 0.48, y + 0.14, 0.05)], m)); o.push(mesh([new THREE.ConeGeometry(0.1, 0.48, 6).rotateZ(-s * 0.1).translate(s * 0.66, y + 0.48, 0.05)], tip)); } return o.map((x) => ['head', x]); },
  g_shades(f) { const b = f.parts.geos.head.boundingBox, y = (b.min.y + b.max.y) / 2 + 0.08, z = b.max.z + 0.08; return [['head', mesh([box(0.4, 0.24, 0.06, 0.24, y, z), box(0.4, 0.24, 0.06, -0.24, y, z), box(0.14, 0.06, 0.06, 0, y + 0.06, z), box(0.05, 0.07, 0.6, 0.5, y + 0.05, z - 0.28), box(0.05, 0.07, 0.6, -0.5, y + 0.05, z - 0.28)], M(0x0c0d11, { emissive: 0x0a0a16 }))]]; },
  g_scarf(f) { const T = f.dims.bodyTop - f.dims.legTop, m = M(0x8e2333), a = cloth(0.5, 2.1, 6, 0x8e2333, 1.25), b = cloth(0.45, 1.7, 6, 0x6f1a28, 1.2); a.position.set(-0.3, T + 0.05, -0.55); b.position.set(-0.05, T + 0.02, -0.57); return [['torso', mesh([box(1.35, 0.3, 1.2, 0, T + 0.05, 0), box(1.2, 0.24, 1.3, 0, T + 0.12, 0.02, 0.1)], m)], ['torso', a], ['torso', b]]; },
  g_sash(f) { const a = cloth(0.34, 1.35, 4, 0xc9c3b4, 1.2), b = cloth(0.3, 1.05, 4, 0xa9a394, 1.2); a.position.set(0.62, 0.2, 0.58); b.position.set(0.82, 0.2, 0.57); const turn = new THREE.Group(); turn.add(a, b); turn.userData.tick = (dt, s) => { a.userData.tick(dt, s); b.userData.tick(dt, s); }; return [['torso', mesh([box(2.08, 0.32, 1.1, 0, 0.2, 0), box(0.4, 0.4, 0.2, 0.7, 0.2, 0.56)], M(0xc9c3b4))], ['torso', turn]]; },
  g_belt() { return [['torso', mesh([box(2.08, 0.34, 1.1, 0, 0.2, 0)], M(0x1a1b20))], ['torso', mesh([new THREE.CylinderGeometry(0.46, 0.46, 0.12, 6).rotateX(Math.PI / 2).translate(0, 0.24, 0.58), box(0.36, 0.34, 0.08, 0.68, 0.2, 0.56), box(0.36, 0.34, 0.08, -0.68, 0.2, 0.56)], M(0xb9c2d0, { emissive: 0x1b1f28 }))], ['torso', mesh([new THREE.OctahedronGeometry(0.2).scale(1, 1.2, 0.5).translate(0, 0.24, 0.66)], M(0x8a4dff, { emissive: 0x4a1fc0 }))]]; },
  g_cape(f) { const T = f.dims.bodyTop - f.dims.legTop, c = cloth(1.9, 2.5, 7, 0x241b3d, 1.12); c.position.set(0, T - 0.1, -0.6); return [['torso', c], ['torso', mesh([box(2.15, 0.22, 1.12, 0, T - 0.08, 0)], M(0x3a2c63))], ['torso', mesh([new THREE.OctahedronGeometry(0.16).translate(0.7, T - 0.08, 0.6), new THREE.OctahedronGeometry(0.16).translate(-0.7, T - 0.08, 0.6)], M(0x8a4dff, { emissive: 0x4a1fc0 }))]]; },
  g_wraps() { const m = M(0xd9d5cc), n = M(0xb7b2a6), o = []; for (const k of ['handL', 'handR']) { o.push([k, mesh([box(1.06, 0.16, 1.06, 0, 0.02, 0, 0.07), box(1.06, 0.16, 1.06, 0, 0.42, 0, -0.05)], m)]); o.push([k, mesh([box(1.05, 0.16, 1.05, 0, 0.22, 0, -0.08)], n)]); } return o; },
  g_gloves() { const m = M(0x7e1f2b), n = M(0x1b1c22), o = []; for (const k of ['handL', 'handR']) { o.push([k, mesh([box(1.18, 0.72, 1.18, 0, -0.02, 0)], m)]); o.push([k, mesh([box(1.24, 0.16, 1.24, 0, 0.42, 0), box(0.9, 0.2, 0.12, 0, -0.12, 0.6)], n)]); } return o; },
};

Object.assign(MAKE, MORE);

// some fighters have a helmet or a hat of their own: how much bigger hats get, and how far up they sit, so they go over it
const FIT = { dragon: [1.22, 0.1], stone: [1.12, 0.06], rusty: [1.16, 0.52], garoku: [1.12, 0.06], gale: [1.1, 0.06] };

export class Wear {
  constructor(f) { this.f = f; this.on = {}; this.ticks = []; this.hat = new THREE.Group(); f.j.head.add(this.hat); f.extras.push((dt, fi, s) => { if (f.who !== this.who) this.fit(); if (dt > 0) for (const o of this.ticks) o.userData.tick(dt, s); }); }
  fit() { this.who = this.f.who; const [k, up] = FIT[this.who] || [1, 0], b = this.f.parts.geos.head.boundingBox, h = this.hat; h.scale.setScalar(k); h.position.set((b.min.x + b.max.x) / 2 * (1 - k), (b.min.y + b.max.y) / 2 * (1 - k) + up, (b.min.z + b.max.z) / 2 * (1 - k)); }
  // gear = { head: id, waist: id, ... }
  set(gear) {
    this.gear = gear;
    for (const s of new Set([...Object.keys(this.on), ...Object.keys(gear)])) {
      const want = gear[s] || null, have = this.on[s]; if (have && have.id === want) continue;
      if (have) { for (const o of have.objs) { o.removeFromParent(); o.traverse((x) => { if (x.geometry) { x.geometry.dispose(); if (!x.material.isLineBasicMaterial) x.material.dispose(); } }); } delete this.on[s]; }
      if (want && MAKE[want]) { const objs = MAKE[want](this.f, cloth).map(([j, o]) => { (j === 'head' && s === 'head' ? this.hat : j === 'handL' ? this.f.hand.L : j === 'handR' ? this.f.hand.R : this.f.j[j]).add(o); return o; }); this.on[s] = { id: want, objs }; }
    }
    this.ticks = Object.values(this.on).flatMap((x) => x.objs).filter((o) => o.userData.tick);
  }
  aura(id) { const a = byId[id], f = this.f; if (!a) return; if (f.auraC) { f.auraC.set(a.c); f.auraEye.set(a.eye); } if (f.fist) { f.fist.uC.value.set(a.fist); f.fist.uW.value.set(a.core); } }
}
