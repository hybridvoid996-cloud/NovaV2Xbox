// Bending limbs. The model's arms and legs are one solid piece each; this slices extra rows of
// points around the middle so they can curve at the knee/elbow, and lets the sole of the foot
// stay flat on the ground. Standing straight, the model looks exactly like the original.
import * as THREE from '/vendor/three/three.module.min.js';

// cut every triangle that crosses height y, so the surface has points along that line
function slice(tris, y) {
  const out = [], mix = (a, b) => { const t = (y - a[1]) / (b[1] - a[1]); return a.map((v, i) => v + (b[i] - v) * t); };
  for (const t of tris) {
    const up = t.filter((v) => v[1] > y + 1e-5), dn = t.filter((v) => v[1] < y - 1e-5);
    if (!up.length || !dn.length) { out.push(t); continue; }
    const poly = [[], []];
    for (let i = 0; i < 3; i++) {
      const a = t[i], b = t[(i + 1) % 3], sa = Math.abs(a[1] - y) <= 1e-5 ? 0 : Math.sign(a[1] - y), sb = Math.abs(b[1] - y) <= 1e-5 ? 0 : Math.sign(b[1] - y);
      if (sa >= 0) poly[0].push(a); if (sa <= 0) poly[1].push(a);
      if (sa * sb < 0) { const m = mix(a, b); poly[0].push(m); poly[1].push(m); }
    }
    for (const p of poly) for (let i = 1; i < p.length - 1; i++) out.push([p[0], p[i], p[i + 1]]);
  }
  return out;
}

export class Limb {
  // dir = +1 bends backward (knee), -1 bends forward (elbow)
  constructor(geo, dir, sole) {
    const P = geo.attributes.position, N = geo.attributes.normal;
    geo.computeBoundingBox();
    const y0 = geo.boundingBox.min.y, y1 = geo.boundingBox.max.y, k = (Math.min(y1, sole ? 0 : y1) + y0) / 2, w = (y1 - y0) * 0.125;
    let tris = [];
    for (let i = 0; i < P.count; i += 3) tris.push([0, 1, 2].map((j) => [P.getX(i + j), P.getY(i + j), P.getZ(i + j), N.getX(i + j), N.getY(i + j), N.getZ(i + j)]));
    for (const f of [1, 0.5, 0, -0.5, -1]) tris = slice(tris, k + w * f);
    const v = tris.flat();
    this.p0 = new Float32Array(v.flatMap((a) => a.slice(0, 3))); this.n0 = new Float32Array(v.flatMap((a) => a.slice(3)));
    this.geo = new THREE.BufferGeometry();
    this.geo.setAttribute('position', new THREE.BufferAttribute(this.p0.slice(), 3).setUsage(THREE.DynamicDrawUsage));
    this.geo.setAttribute('normal', new THREE.BufferAttribute(this.n0.slice(), 3).setUsage(THREE.DynamicDrawUsage));
    this.geo.computeBoundingSphere(); this.geo.boundingSphere.radius *= 1.2;
    Object.assign(this, { dir, sole, y0, top: k + w, w, b: 0, f: 0 });
    this.o = [0, 0, 0];
  }
  // where a point ends up. Result in this.o as [y, z, angle]
  at(y, z, bend) {
    const th = bend * this.dir, u = this.top - y, o = this.o;
    if (u <= 0 || Math.abs(th) < 1e-4) { o[0] = y; o[1] = z; o[2] = 0; return o; }
    const L = this.w * 2, t = Math.min(1, u / L), a = th * t, r = L / th, rest = Math.max(0, u - L), c = Math.cos(a), s = Math.sin(a);
    o[0] = this.top - r * s - rest * c - z * s;
    o[1] = -r * (1 - c) - rest * s + z * c;
    o[2] = a; return o;
  }
  // bend = joint angle, foot = extra tilt of the sole compared to the shin
  set(bend, foot = 0) {
    if (Math.abs(bend - this.b) + Math.abs(foot - this.f) < 0.002) return;
    this.b = bend; this.f = foot;
    const P = this.geo.attributes.position, N = this.geo.attributes.normal, p = P.array, n = N.array, p0 = this.p0, n0 = this.n0;
    for (let i = 0; i < p.length; i += 3) {
      let z = p0[i + 2], lift = 0;
      const bottom = this.sole && p0[i + 1] < this.y0 + 0.02;
      if (bottom) lift = -z * Math.tan(foot);
      const [y, zz, a] = this.at(p0[i + 1] + lift * 0.999, z, bend), c = Math.cos(a), s = Math.sin(a);
      p[i + 1] = y; p[i + 2] = zz;
      n[i + 1] = n0[i + 1] * c - n0[i + 2] * s; n[i + 2] = n0[i + 1] * s + n0[i + 2] * c;
    }
    P.needsUpdate = N.needsUpdate = true;
  }
}

// two-part leg: reach a foot that is "fwd" ahead of and "down" below the hip
export function reach(leg, fwd, down, L) {
  const r = Math.min(L * 0.995, Math.hypot(fwd, down)), be = Math.acos(r / L), al = Math.atan2(fwd, down);
  leg.x = -(al + be); leg.b = 2 * be;
}
