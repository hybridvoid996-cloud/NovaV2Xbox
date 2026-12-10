// Ragdoll: when someone is knocked down their body goes limp and real physics takes over.
// The body is 16 points held together by fixed lengths; gravity, the floor and momentum do the rest.
// It's only for looks: the game still decides where the fighter is, the body just gets dragged along with it.
import * as THREE from '/vendor/three/three.module.min.js';

const STEP = 1 / 120, V = () => new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0);
const a = V(), b = V(), c = V(), d = V(), X = V(), U = V(), Z = V(), M = new THREE.Matrix4(), q = new THREE.Quaternion(), qi = new THREE.Quaternion(), qt = new THREE.Quaternion(), ID = new THREE.Quaternion();
const LIMBS = { armL: ['sL', 'eL', 'wL'], armR: ['sR', 'eR', 'wR'], legL: ['hL', 'kL', 'fL'], legR: ['hR', 'kR', 'fR'] };
const TORSO = ['sL', 'sR', 'hL', 'hR', 'F', 'B'];

export class Ragdoll {
  constructor(f) {
    this.f = f; this.on = false; this.w = 0; this.acc = 0; this.jolt = 0;
    const { H, bodyTop, legTop, half } = f.dims, T = bodyTop - legTop;
    this.P = {}; const pt = (n, r, x, y, z, m = 1) => { this.P[n] = { p: V(), q: V(), r, rest: new THREE.Vector3(x, y, z), im: 1 / m, g: 0, hit: false }; };
    const sx = half * 1.5, sy = bodyTop - half / 2;
    pt('sL', 0.42, sx, sy, 0, 2); pt('sR', 0.42, -sx, sy, 0, 2); pt('hL', 0.42, half / 2, legTop, 0, 2); pt('hR', 0.42, -half / 2, legTop, 0, 2);
    pt('F', 0.2, 0, legTop + T / 2, 0.3, 2); pt('B', 0.2, 0, legTop + T / 2, -0.3, 2); pt('head', 0.5, 0, (bodyTop + H) / 2, 0);
    for (const k in LIMBS) {
      const [A, E, W] = LIMBS[k], s = this.P[A].rest, li = f.limb[k], mid = li.top - li.w;
      pt(E, 0.4, s.x, s.y + mid, 0); pt(W, 0.4, s.x, s.y + li.y0 + 0.3, 0);
    }
    this.L = Object.values(this.P); this.body = TORSO.map((n) => this.P[n]);
    // [a, b, length, kind, strength] kind 0 = exact, 1 = at least, 2 = soft
    this.C = []; const P = this.P, len = (x, y) => P[x].rest.distanceTo(P[y].rest), tie = (x, y, kind = 0, l = len(x, y), s = 1) => this.C.push([P[x], P[y], l, kind, s]);
    for (let i = 0; i < 6; i++) for (let j = i + 1; j < 6; j++) tie(TORSO[i], TORSO[j]);
    tie('head', 'sL'); tie('head', 'sR'); tie('head', 'F', 2, undefined, 0.1); tie('head', 'B', 2, undefined, 0.1); tie('head', 'hL', 1, len('head', 'hL') * 0.86); tie('head', 'hR', 1, len('head', 'hR') * 0.86);
    for (const k in LIMBS) {
      const [A, E, W] = LIMBS[k], arm = k[0] === 'a';
      tie(A, E); tie(E, W); tie(A, W, 1, (len(A, E) + len(E, W)) * (arm ? 0.6 : 0.68));
      for (const s of ['F', 'B']) { tie(W, s, 1, arm ? 1 : 1.3); tie(E, s, 1, arm ? 0.85 : 1.05); }
      if (arm) tie(E, 'head', 1, 0.95);
    }
    tie('kL', 'kR', 1, half * 0.85); tie('fL', 'fR', 1, half * 0.8); tie('kL', 'sL', 1, 1.5); tie('kR', 'sR', 1, 1.5); tie('wL', 'wR', 1, 0.8);
    this.bend = { armL: 0, armR: 0, legL: 0, legR: 0 }; this.rot = {}; for (const k in LIMBS) this.rot[k] = new THREE.Quaternion(); this.rot.head = new THREE.Quaternion();
    this.Q = new THREE.Quaternion(); this.pel = V(); this.fresh = true;
  }

  // go limp from whatever pose they're in right now. vel = how they're flying, spin = how hard they tumble
  start(vel, back, spin) {
    const f = this.f, P = this.P, T = f.dims.legTop; f.root.updateMatrixWorld(true);
    for (const n of TORSO) P[n].p.copy(P[n].rest).setY(P[n].rest.y - T).applyMatrix4(f.j.torso.matrixWorld);
    P.head.p.set(0, (f.dims.H - f.dims.bodyTop) / 2, 0).applyMatrix4(f.j.head.matrixWorld);
    for (const k in LIMBS) {
      const [A, E, W] = LIMBS[k], li = f.limb[k], g = f.j[k], mid = li.top - li.w;
      P[A].p.set(0, 0, 0).applyMatrix4(g.matrixWorld);
      let o = li.at(mid, 0, li.b); P[E].p.set(0, o[0], o[1]).applyMatrix4(g.matrixWorld);
      o = li.at(li.y0 + 0.3, 0, li.b); P[W].p.set(0, o[0], o[1]).applyMatrix4(g.matrixWorld);
    }
    this.center(c); const w = a.crossVectors(Y, back).multiplyScalar(spin); w.y += (Math.random() - 0.5) * spin * 0.9; w.addScaledVector(back, (Math.random() - 0.5) * spin * 0.5);
    for (const o of this.L) {
      b.subVectors(o.p, c); d.crossVectors(w, b).add(vel);
      d.x += (Math.random() - 0.5) * spin * 0.5; d.y += (Math.random() - 0.5) * spin * 0.5; d.z += (Math.random() - 0.5) * spin * 0.5;
      o.q.copy(o.p).addScaledVector(d, -STEP); o.hit = false;
    }
    this.on = true; this.fresh = true; this.acc = 0; this.jolt = 0;
  }
  center(out) { const P = this.P; return out.copy(P.hL.p).add(P.hR.p).multiplyScalar(0.35).addScaledVector(P.sL.p, 0.15).addScaledVector(P.sR.p, 0.15); }
  stop() { this.on = false; this.w = 0; }

  // pos = where the game says they are. ground(x, z) = floor height
  step(dt, pos, grounded, gravity, ground) {
    if (!this.on || dt <= 0) return;
    for (const o of this.L) o.g = ground(o.p.x, o.p.z);
    this.acc = Math.min(this.acc + dt, STEP * 6);
    while (this.acc >= STEP) { this.acc -= STEP; this.sim(pos, grounded, gravity); }
    this.read(dt);
  }
  sim(pos, grounded, gravity) {
    const L = this.L, P = this.P, g = gravity * STEP * STEP, kick = this.jolt > 0 && TORSO.some((n) => P[n].hit); let low = false;
    if (kick) { for (const n of TORSO) P[n].q.y -= this.jolt * STEP; this.jolt = 0; }
    for (const o of L) {
      const drag = o.hit ? 0.93 : 0.998, vx = (o.p.x - o.q.x) * drag, vy = (o.p.y - o.q.y) * 0.998, vz = (o.p.z - o.q.z) * drag;
      o.q.copy(o.p); o.p.x += vx; o.p.y += vy - g; o.p.z += vz; o.hit = false;
    }
    // knees fold back and elbows fold forward
    Z.subVectors(P.F.p, P.B.p).normalize();
    for (const k in LIMBS) {
      const [A, E, W] = LIMBS[k], s = k[0] === 'a' ? -1 : 1; a.addVectors(P[A].p, P[W].p).multiplyScalar(0.5).sub(P[E].p);
      const off = -a.dot(Z) * s; if (off < 0) { P[E].p.addScaledVector(Z, -off * s * 0.06); P[W].p.addScaledVector(Z, off * s * 0.06); }
    }
    for (let n = 0; n < 5; n++) {
      for (const [A, B, len, kind, s] of this.C) {
        const dx = B.p.x - A.p.x, dy = B.p.y - A.p.y, dz = B.p.z - A.p.z, r = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-4;
        if (kind === 1 && r >= len) continue;
        const m = (r - len) / r * s / (A.im + B.im), ma = m * A.im, mb = m * B.im;
        A.p.x += dx * ma; A.p.y += dy * ma; A.p.z += dz * ma; B.p.x -= dx * mb; B.p.y -= dy * mb; B.p.z -= dz * mb;
      }
      for (const o of L) if (o.p.y < o.g + o.r) { o.p.y = o.g + o.r; if (o.q.y < o.p.y - 0.02) o.q.y = o.p.y - 0.02; if (o.q.y > o.p.y) o.q.y = o.p.y + (o.q.y - o.p.y) * 0.2; o.hit = true; low = true; }
    }
    // stay with the fighter. In the air everything moves together; on the floor the body is dragged and the limbs trail
    this.center(c); const k = 0.085, ex = (pos.x - c.x) * k, ez = (pos.z - c.z) * k;
    for (const o of low && grounded ? this.body : L) { o.p.x += ex; o.q.x += ex; o.p.z += ez; o.q.z += ez; }
  }

  // points -> joint rotations
  read(dt) {
    const P = this.P, k = this.fresh ? 1 : 1 - Math.exp(-dt * 40);
    this.pel.addVectors(P.hL.p, P.hR.p).multiplyScalar(0.5);
    U.addVectors(P.sL.p, P.sR.p).multiplyScalar(0.5).sub(this.pel).normalize(); X.subVectors(P.sL.p, P.sR.p); X.addScaledVector(U, -X.dot(U)).normalize(); Z.crossVectors(X, U);
    this.Q.setFromRotationMatrix(M.makeBasis(X, U, Z)); qi.copy(this.Q).invert();
    this.up = this.up || V(); this.up.copy(U);
    // head
    a.addVectors(P.sL.p, P.sR.p).multiplyScalar(0.5); a.subVectors(P.head.p, a).applyQuaternion(qi).normalize();
    q.setFromUnitVectors(Y, a); this.rot.head.slerp(q, k);
    for (const n in LIMBS) {
      const [A, E, W] = LIMBS[n], s = n[0] === 'a' ? 1 : -1;
      a.subVectors(P[E].p, P[A].p).applyQuaternion(qi).normalize(); b.subVectors(P[W].p, P[E].p).applyQuaternion(qi).normalize();
      const bend = Math.acos(Math.max(-1, Math.min(1, a.dot(b))));
      c.copy(b).addScaledVector(a, -a.dot(b)).multiplyScalar(s); c.z += 0.3; if (Math.abs(a.z) > 0.8) c.y += a.z > 0 ? 0.35 : -0.35;       // which way the joint folds
      c.addScaledVector(a, -a.dot(c)); if (c.lengthSq() < 1e-4) c.set(1, 0, 0).addScaledVector(a, -a.x); c.normalize();
      a.negate(); d.crossVectors(a, c); q.setFromRotationMatrix(M.makeBasis(d, a, c));
      this.rot[n].slerp(q, k); this.bend[n] += (Math.min(2, bend) - this.bend[n]) * k;
    }
    this.fresh = false;
  }

  // lay the limp pose over the animated one. w = 1 fully limp, 0 back in control
  apply() {
    const f = this.f, w = this.w, { H, legTop } = f.dims; if (w <= 0) return;
    const e = w * w * (3 - 2 * w), h = H / 2;
    a.set(0, legTop - h, 0).applyQuaternion(this.Q); b.copy(this.pel).sub(a); b.y -= h; f.root.position.lerp(b, e);
    qt.copy(f.root.quaternion).invert().multiply(this.Q); f.spin.quaternion.slerp(qt, e);
    c.set(0, -h, 0); f.body.position.lerp(c, e); f.body.quaternion.slerp(ID, e); f.j.torso.quaternion.slerp(ID, e);
    for (const n in this.rot) f.j[n].quaternion.slerp(this.rot[n], e);
    for (const n in f.j) f.j[n].position.lerp(f.rest[n], e);
  }
}
