// Nova BattleGround effects. Everything is pooled: a fixed number of each effect,
// the oldest one gets reused, nothing stacks up. Low graphics uses fewer pieces.
import * as THREE from '/vendor/three/three.module.min.js';
import { mergeGeometries } from '/vendor/three/addons/utils/BufferGeometryUtils.js';
import { BigFX, crescent } from './fx-big.mjs?v=11';

export const PURPLE = 0x9b6bff, DEEP = 0x5b2fe0, PALE = 0xe9e0ff;

function dotTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

// Jagged purple ground cracks, drawn once.
function crackTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d');
  g.lineCap = 'round'; g.lineJoin = 'round';
  const branch = (x, y, ang, len, w, depth) => {
    g.beginPath(); g.moveTo(x, y);
    for (let i = 0; i < 6; i++) {
      ang += (Math.random() - 0.5) * 0.9;
      x += Math.cos(ang) * len / 6; y += Math.sin(ang) * len / 6;
      g.lineTo(x, y);
      if (depth > 0 && Math.random() < 0.25) { g.stroke(); branch(x, y, ang + (Math.random() - 0.5) * 1.6, len * 0.45, w * 0.6, depth - 1); g.beginPath(); g.moveTo(x, y); }
    }
    g.stroke();
  };
  for (const [col, w, blur] of [['rgba(34,32,38,.35)', 9, 0], ['rgba(24,22,28,.95)', 3.5, 0]]) {
    g.strokeStyle = col; g.lineWidth = w; g.shadowColor = '#8a5cff'; g.shadowBlur = blur;
    const seed = Math.random;
    for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2 + 0.3; branch(128, 128, a, 110, w, 1); }
    void seed;
  }
  return new THREE.CanvasTexture(c);
}

function streakTexture() {
  const c = document.createElement('canvas'); c.width = 64; c.height = 128;
  const g = c.getContext('2d');
  for (let i = 0; i < 14; i++) {
    const x = Math.random() * 64, h = 30 + Math.random() * 90, y = Math.random() * (128 - h);
    const gr = g.createLinearGradient(0, y, 0, y + h);
    gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.5, 'rgba(255,255,255,.9)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(x, y, 1.5 + Math.random() * 2, h);
  }
  const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; return t;
}

const add = (o) => ({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, ...o });

export class FX {
  constructor(scene, low) {
    this.scene = scene;
    this.low = low; this.amt = low ? 0.5 : 1;         // amt = how many particles (the Effects Amount setting)
    this.ground = () => 0;      // flat ground height (the map replaces both of these)
    this.dent = () => 0;        // ground height including craters
    this.t = 0;
    const dot = this.dotTex = dotTexture();

    // sparks (one Points object, fixed size)
    this.N = 72;
    this.sp = { pos: new Float32Array(this.N * 3), col: new Float32Array(this.N * 3), vel: new Float32Array(this.N * 3), life: new Float32Array(this.N), max: new Float32Array(this.N), rgb: new Float32Array(this.N * 3), i: 0 };
    const sg = new THREE.BufferGeometry();
    sg.setAttribute('position', new THREE.BufferAttribute(this.sp.pos, 3));
    sg.setAttribute('color', new THREE.BufferAttribute(this.sp.col, 3));
    this.sparks = new THREE.Points(sg, new THREE.PointsMaterial(add({ size: 0.7, map: dot, vertexColors: true, side: THREE.FrontSide })));
    this.sparks.frustumCulled = false;
    scene.add(this.sparks);

    // swipe arcs for punches
    this.arcs = [];
    const arcGeo = mergeGeometries([crescent(2.9, 1.0, 2.7), crescent(2.3, 0.35, 2.1).rotateY(0.25), crescent(3.5, 0.25, 1.9).rotateY(-0.2)]).rotateX(-Math.PI / 2);
    for (let i = 0; i < 3; i++) {
      const m = new THREE.Mesh(arcGeo, new THREE.MeshBasicMaterial(add({ color: PURPLE, opacity: 0 })));
      m.visible = false; scene.add(m); this.arcs.push({ m, t: 0, dur: 0.2 });
    }

    // glows that follow an object (fists)
    this.glows = [];
    for (let i = 0; i < 3; i++) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: dot, color: PURPLE, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
      s.visible = false; scene.add(s); this.glows.push({ s, obj: null, t: 0, dur: 0, size: 1 });
    }

    // ground shockwave rings
    this.rings = [];
    const ringGeo = new THREE.RingGeometry(0.93, 1, 56);
    ringGeo.rotateX(-Math.PI / 2);
    for (let i = 0; i < 3; i++) {
      const m = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial(add({ color: PURPLE, opacity: 0 })));
      m.visible = false; scene.add(m); this.rings.push({ m, t: 0, dur: 0.4, r: 10 });
    }

    // rocks
    this.RN = 34;
    this.rocks = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.8, 0.9), new THREE.MeshLambertMaterial({ color: 0x8b878e }), this.RN);
    this.rocks.castShadow = true; this.rocks.frustumCulled = false;   // instances move far from the origin
    this.rocks.count = 0;
    this.rockData = Array.from({ length: this.RN }, () => ({ p: new THREE.Vector3(), v: new THREE.Vector3(), r: new THREE.Euler(), w: new THREE.Vector3(), s: 1, life: 0 }));
    scene.add(this.rocks);

    // ground cracks
    this.crack = new THREE.Mesh(new THREE.PlaneGeometry(18, 18), new THREE.MeshBasicMaterial({ map: crackTexture(), transparent: true, depthWrite: false, opacity: 0, polygonOffset: true, polygonOffsetFactor: -7, polygonOffsetUnits: -21 }));
    this.crack.rotation.x = -Math.PI / 2; this.crack.visible = false; this.crack.renderOrder = 1;
    this.crackT = 0;
    scene.add(this.crack);

    // speed lines around a diving fighter
    const st = streakTexture();
    this.speed = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.2, 9, 14, 1, true), new THREE.MeshBasicMaterial(add({ map: st, color: PALE, opacity: 0 })));
    this.speed.visible = false; this.speedObj = null; this.speedT = 0;
    scene.add(this.speed);

    this.big = new BigFX(scene, this);
    this._m = new THREE.Matrix4(); this._q = new THREE.Quaternion(); this._v = new THREE.Vector3(); this._s = new THREE.Vector3();
  }

  burst(p, n, speed = 14, color = PURPLE, up = 0) {
    n = Math.ceil(n * this.amt);
    const S = this.sp, c = new THREE.Color(color);
    for (let k = 0; k < n; k++) {
      const i = S.i++ % this.N;
      S.pos[i * 3] = p.x; S.pos[i * 3 + 1] = p.y; S.pos[i * 3 + 2] = p.z;
      const a = Math.random() * Math.PI * 2, b = Math.acos(Math.random() * 2 - 1), sp = speed * (0.4 + Math.random() * 0.6);
      S.vel[i * 3] = Math.sin(b) * Math.cos(a) * sp; S.vel[i * 3 + 1] = Math.cos(b) * sp + up; S.vel[i * 3 + 2] = Math.sin(b) * Math.sin(a) * sp;
      S.life[i] = S.max[i] = 0.25 + Math.random() * 0.3;
      const w = Math.random() < 0.3;
      S.rgb[i * 3] = w ? 1 : c.r; S.rgb[i * 3 + 1] = w ? 1 : c.g; S.rgb[i * 3 + 2] = w ? 1 : c.b;
    }
  }

  // punch swipe. vertical = uppercut style
  arc(pos, yaw, vertical = false, side = 1, color = PURPLE) {
    const a = this.arcs.reduce((o, x) => (x.t <= 0 ? x : (o.t <= 0 ? o : (x.t < o.t ? x : o))));
    a.t = a.dur = vertical ? 0.24 : 0.18;
    a.m.position.copy(pos);
    a.m.rotation.set(0, 0, 0);
    a.m.rotation.order = 'YXZ';
    a.m.rotation.y = yaw;
    if (vertical) { a.m.rotation.y = yaw - Math.PI / 2; a.m.rotation.z = 0.5; }
    else { a.m.rotation.x = -Math.PI / 2; a.m.rotation.z = side * 0.25 - Math.PI / 2; }
    a.m.material.color.setHex(color);
    a.m.visible = true;
  }

  glow(obj, dur, size = 1.4) {
    const g = this.glows.find(x => x.t <= 0) || this.glows[0];
    g.obj = obj; g.t = g.dur = dur; g.size = size; g.s.visible = true;
  }

  ring(pos, r, dur, color = PURPLE) {
    const R = this.rings.reduce((o, x) => (x.t <= 0 ? x : (o.t <= 0 ? o : (x.t < o.t ? x : o))));
    R.m.position.set(pos.x, this.ground(pos.x, pos.z) + 0.1 + this.rings.indexOf(R) * 0.01, pos.z);
    R.t = R.dur = dur; R.r = r; R.m.material.color.setHex(color); R.m.visible = true;
  }

  // during a film shot: is this loose rock right in front of the lens, or between it and what we're looking at?
  blocks(p, s = 1) {
    const e = this.eye; if (!e) return false; const x = p.x - e.p.x, y = p.y - e.p.y, z = p.z - e.p.z, l = x * e.d.x + y * e.d.y + z * e.d.z, r = 1.4 + s;
    return l > -1 && l < e.len * 0.85 && (l < 4.5 ? x * x + y * y + z * z - l * l < (r + 0.8) ** 2 : x * x + y * y + z * z - l * l < r * r);
  }

  debris(pos, n = 12, power = 1) {
    n = Math.ceil(n * this.amt);
    for (let k = 0; k < n; k++) {
      const d = this.rockData[k % this.RN], a = Math.random() * Math.PI * 2, sp = (8 + Math.random() * 10) * power;
      d.p.set(pos.x + Math.cos(a) * 1.5, this.ground(pos.x, pos.z) + 0.4, pos.z + Math.sin(a) * 1.5); d.g = this.dent(d.p.x, d.p.z);
      d.v.set(Math.cos(a) * sp, (14 + Math.random() * 16) * power, Math.sin(a) * sp);
      d.r.set(Math.random() * 3, Math.random() * 3, 0);
      d.w.set((Math.random() - 0.5) * 12, (Math.random() - 0.5) * 12, 0);
      d.s = (0.35 + Math.random() * 0.9) * (k < 6 ? 1.6 : 1); d.life = 1.8 + Math.random() * 0.8;
    }
    this.rocks.count = this.RN;
  }

  cracks(pos, size = 1) {
    this.crack.position.set(pos.x, this.ground(pos.x, pos.z) + 0.07, pos.z);
    this.crack.rotation.z = Math.random() * Math.PI * 2;
    this.crackT = 5; this.crack.scale.setScalar(size); this.crack.visible = true;
  }

  speedLines(obj, dur) { this.speedObj = obj; this.speedT = dur; this.speed.visible = true; }

  update(dt) {
    this.t += dt;
    this.big.update(dt);
    // sparks
    const S = this.sp;
    for (let i = 0; i < this.N; i++) {
      if (S.life[i] <= 0) { S.col[i * 3] = S.col[i * 3 + 1] = S.col[i * 3 + 2] = 0; continue; }
      S.life[i] -= dt;
      const f = Math.max(0, S.life[i] / S.max[i]);
      S.vel[i * 3 + 1] -= 20 * dt;
      const drag = Math.exp(-dt * 4);
      for (let a = 0; a < 3; a++) { S.vel[i * 3 + a] *= drag; S.pos[i * 3 + a] += S.vel[i * 3 + a] * dt; S.col[i * 3 + a] = S.rgb[i * 3 + a] * f; }
    }
    this.sparks.geometry.attributes.position.needsUpdate = true;
    this.sparks.geometry.attributes.color.needsUpdate = true;

    for (const a of this.arcs) {
      if (a.t <= 0) { a.m.visible = false; continue; }
      a.t -= dt;
      const u = 1 - Math.max(0, a.t) / a.dur;
      a.m.material.opacity = Math.sin(u * Math.PI) * 0.9;
      const s = 0.7 + u * 0.6; a.m.scale.set(s, s, s);
    }

    for (const g of this.glows) {
      if (g.t <= 0) { g.s.visible = false; continue; }
      g.t -= dt;
      if (g.obj) g.obj.getWorldPosition(g.s.position);
      const u = 1 - g.t / g.dur, s = g.size * (0.6 + 0.4 * Math.sin(this.t * 30) * 0.3 + 0.4 * Math.min(1, u * 4));
      g.s.scale.set(s, s, s);
      g.s.material.opacity = Math.min(1, g.t * 6);
    }

    for (const R of this.rings) {
      if (R.t <= 0) { R.m.visible = false; continue; }
      R.t -= dt;
      const u = 1 - Math.max(0, R.t) / R.dur, e = 1 - (1 - u) ** 3, s = 0.5 + R.r * e;
      R.m.scale.set(s, 1, s);
      R.m.material.opacity = (1 - u) ** 1.5 * 0.9;
    }

    if (this.rocks.count) {
      let alive = 0;
      for (let k = 0; k < this.RN; k++) {
        const d = this.rockData[k];
        if (d.life > 0) {
          d.life -= dt; alive++;
          d.v.y -= 60 * dt; d.p.addScaledVector(d.v, dt);
          if (d.p.y < (d.g || 0) + d.s * 0.4) { d.p.y = (d.g || 0) + d.s * 0.4; d.v.y *= -0.25; d.v.x *= 0.6; d.v.z *= 0.6; d.w.multiplyScalar(0.6); }
          d.r.x += d.w.x * dt; d.r.y += d.w.y * dt; if (this.blocks(d.p, d.s)) d.life = 0;
        }
        const sc = d.life > 0 ? d.s * Math.min(1, d.life * 2) : 0;
        this._m.compose(d.p, this._q.setFromEuler(d.r), this._s.set(sc, sc, sc));
        this.rocks.setMatrixAt(k, this._m);
      }
      this.rocks.instanceMatrix.needsUpdate = true;
      if (!alive) this.rocks.count = 0;
    }

    if (this.crackT > 0) {
      this.crackT -= dt;
      this.crack.material.opacity = Math.min(1, this.crackT / 0.8);
    } else this.crack.visible = false;

    if (this.speedT > 0) {
      this.speedT -= dt;
      if (this.speedObj) this.speedObj.getWorldPosition(this.speed.position);
      this.speed.position.y += 3;
      this.speed.material.opacity = Math.min(0.7, this.speedT * 5);
      this.speed.material.map.offset.y -= dt * 6;
    } else this.speed.visible = false;
  }
}
