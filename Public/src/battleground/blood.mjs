// Blood: small blocky drops that fly off a hit and leave marks on the floor for a while.
// Fixed pools (one draw call for drops, one for marks), so it never piles up. Can be turned off.
import * as THREE from '/vendor/three/three.module.min.js';

const N = 56, MARKS = 30, O = new THREE.Object3D(), v = new THREE.Vector3(), FWD = new THREE.Vector3(0, 0, 1), c = new THREE.Color();

function splatTexture() {
  const el = document.createElement('canvas'); el.width = el.height = 128; const g = el.getContext('2d'); g.fillStyle = '#fff';
  const dot = (x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
  dot(64, 64, 25); for (let i = 0; i < 15; i++) { const a = i / 15 * 6.283 + Math.random() * 0.3, r = 20 + Math.random() * 10; dot(64 + Math.cos(a) * r, 64 + Math.sin(a) * r, 5 + Math.random() * 8); }
  for (let i = 0; i < 11; i++) { const a = Math.random() * 6.283, r = 38 + Math.random() * 20; dot(64 + Math.cos(a) * r, 64 + Math.sin(a) * r, 1.5 + Math.random() * 3.5); }
  return new THREE.CanvasTexture(el);
}

export class Blood {
  constructor(scene, ground) {
    this.on = localStorage.getItem('nbg.blood') !== '0'; this.low = false; this.ground = ground; this.live = 0; this.i = 0; this.mi = 0; this.markT = 0;
    this.d = Array.from({ length: N }, () => ({ p: new THREE.Vector3(), v: new THREE.Vector3(), s: 0, life: 0, mark: false }));
    this.m = Array.from({ length: MARKS }, () => ({ p: new THREE.Vector3(), r: 0, s: 0, t: 0 }));
    this.drops = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial({ color: 0xa8141b, emissive: 0x2a0305 }), N);
    this.marks = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ map: splatTexture(), color: 0x7a1016, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -18 }), MARKS);
    this.marks.renderOrder = 1;
    for (const o of [this.drops, this.marks]) { o.frustumCulled = false; o.visible = false; scene.add(o); }
  }
  set(on) { this.on = on; localStorage.setItem('nbg.blood', on ? '1' : '0'); if (!on) this.clear(); }
  clear() { for (const d of this.d) d.life = 0; for (const m of this.m) m.t = 0; this.live = this.markT = 0; this.drops.visible = this.marks.visible = false; }

  // p = where the hit landed, dir = which way it was going, power 0..1
  spray(p, dir, power) {
    if (!this.on) return;
    const n = Math.round((4 + power * 14) * (this.low ? 0.5 : 1));
    for (let k = 0; k < n; k++) {
      const d = this.d[this.i++ % N], sp = 6 + Math.random() * (9 + power * 13);
      d.p.copy(p); d.v.set(dir.x * sp + (Math.random() - 0.5) * 11, 5 + Math.random() * (9 + power * 9), dir.z * sp + (Math.random() - 0.5) * 11);
      d.s = 0.09 + Math.random() * (0.1 + power * 0.07); d.life = 1.6; d.mark = k % 3 === 0;
    }
    this.live = 1.7; this.drops.visible = true;
  }
  mark(x, z, s) {
    const m = this.m[this.mi++ % MARKS]; m.p.set(x, this.ground(x, z) + 0.05 + (this.mi % 8) * 0.002, z); m.r = Math.random() * 6.28; m.s = s; m.t = 14; this.markT = 14; this.marks.visible = true;
  }
  update(dt) {
    if (dt <= 0) return;
    if (this.live > 0) {
      this.live -= dt;
      for (let i = 0; i < N; i++) {
        const d = this.d[i];
        if (d.life > 0) {
          d.life -= dt; d.v.y -= 62 * dt; d.p.addScaledVector(d.v, dt);
          if (d.v.y < 0 && d.p.y < this.ground(d.p.x, d.p.z) + 0.08) { d.life = 0; if (d.mark) this.mark(d.p.x, d.p.z, d.s * (4 + Math.random() * 4)); }
        }
        const s = d.life > 0 ? d.s : 0, sp = d.v.length(); O.position.copy(d.p); O.quaternion.setFromUnitVectors(FWD, v.copy(d.v).multiplyScalar(1 / (sp || 1))); O.scale.set(s, s, s * (1 + sp * 0.07)); O.updateMatrix(); this.drops.setMatrixAt(i, O.matrix);
      }
      this.drops.instanceMatrix.needsUpdate = true; if (this.live <= 0) this.drops.visible = false;
    }
    if (this.markT > 0) {
      this.markT -= dt; O.quaternion.identity();
      for (let i = 0; i < MARKS; i++) { const m = this.m[i]; m.t -= dt; const s = m.t > 0 ? m.s * Math.min(1, (14 - m.t) * 9 + 0.3) * Math.min(1, m.t / 2.5) : 0; O.position.copy(m.p); O.rotation.set(0, m.r, 0); O.scale.set(s, 1, s); O.updateMatrix(); this.marks.setMatrixAt(i, O.matrix); }
      this.marks.instanceMatrix.needsUpdate = true; if (this.markT <= 0) this.marks.visible = false;
    }
  }
}
