// Nova BattleGround: the big impact effects. White wind swirls, the white impact burst, torn-up
// floor tiles, smoke, lightning. Everything is pooled and capped like the rest of fx.mjs.
import * as THREE from '/vendor/three/three.module.min.js';
import { mergeGeometries } from '/vendor/three/addons/utils/BufferGeometryUtils.js';

const glow = (o) => ({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, ...o });
const outBack = (v) => { const c = 1.7; return 1 + (c + 1) * (v - 1) ** 3 + c * (v - 1) ** 2; };
const outCubic = (v) => 1 - (1 - v) ** 3;
const TAU = Math.PI * 2;

function cloudTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d');
  for (let i = 0; i < 18; i++) {
    const x = 34 + Math.random() * 60, y = 34 + Math.random() * 60, r = 14 + Math.random() * 24;
    const gr = g.createRadialGradient(x, y - r * 0.3, 0, x, y, r), l = 190 + Math.random() * 65 | 0;
    gr.addColorStop(0, `rgba(${l},${l},${l},.6)`); gr.addColorStop(1, `rgba(${l},${l},${l},0)`);
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
  }
  return new THREE.CanvasTexture(c);
}

function boltTexture() {
  const c = document.createElement('canvas'); c.width = 64; c.height = 512;
  const g = c.getContext('2d');
  const line = (w, col, blur) => {
    g.strokeStyle = col; g.lineWidth = w; g.shadowColor = '#8b5cff'; g.shadowBlur = blur; g.lineJoin = 'miter';
    g.beginPath(); let x = 32; g.moveTo(x, 0);
    for (let y = 0; y <= 512; y += 26) { x = 32 + (Math.random() - 0.5) * 34; g.lineTo(x, y); }
    g.stroke();
  };
  line(10, 'rgba(120,70,255,.8)', 18); line(3, 'rgba(240,232,255,1)', 6);
  return new THREE.CanvasTexture(c);
}

// hot core with a long flat streak through it
function flareTexture() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 256;
  const g = c.getContext('2d');
  const blob = (sx, sy, r, a) => { g.save(); g.translate(256, 128); g.scale(sx, sy); const gr = g.createRadialGradient(0, 0, 0, 0, 0, r); gr.addColorStop(0, `rgba(255,255,255,${a})`); gr.addColorStop(0.35, `rgba(255,255,255,${a * 0.45})`); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(-r, -r, r * 2, r * 2); g.restore(); };
  blob(1, 1, 110, 0.9); blob(4.2, 0.22, 60, 1); blob(2.4, 0.5, 60, 0.8); blob(0.2, 1.9, 62, 0.7);
  return new THREE.CanvasTexture(c);
}

// curved blade of wind: a flat strip around a circle, pointed at both ends
export function crescent(r, width, span, rise = 0, N = 26) {
  const pos = [], uv = [], idx = [];
  for (let i = 0; i <= N; i++) {
    const u = i / N, a = (u - 0.5) * span, w = width * Math.sin(Math.PI * u ** 0.75), y = rise * u;
    for (const s of [-0.5, 0.5]) { const rr = r + s * w; pos.push(Math.cos(a) * rr, y + s * w * 0.5, Math.sin(a) * rr); uv.push(u, s + 0.5); }
    if (i < N) { const o = i * 2; idx.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  return g;
}

export class BigFX {
  constructor(scene, fx) {
    this.scene = scene; this.fx = fx; this.t = 0; this.shade = 1;      // shade < 1 while the sky is dark
    this._M = new THREE.Matrix4(); this._Q = new THREE.Quaternion(); this._S = new THREE.Vector3(); this._P = new THREE.Vector3(); this._C = new THREE.Color();

    // torn-up floor tiles, tilted away from the hit
    this.SN = 30;
    this.slabs = new THREE.InstancedMesh(new THREE.BoxGeometry(2.6, 0.5, 2.1), new THREE.MeshLambertMaterial({ color: 0x969299 }), this.SN);
    this.slabs.castShadow = true; this.slabs.receiveShadow = true; this.slabs.count = 0; this.slabs.frustumCulled = false;
    this.slabData = Array.from({ length: this.SN }, (_, i) => { this.slabs.setColorAt(i, this._C.setScalar(0.8 + Math.random() * 0.28)); return { p: new THREE.Vector3(), r: new THREE.Euler(0, 0, 0, 'YXZ'), sx: 1, sy: 1, sz: 1, t: 0, life: 0 }; });
    scene.add(this.slabs);

    // dust and smoke (normal blending, so it reads as smoke and not light)
    const cloud = cloudTexture();
    this.puffs = [];
    for (let i = 0; i < 30; i++) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: cloud, transparent: true, depthWrite: false, opacity: 0 }));
      s.visible = false; scene.add(s);
      this.puffs.push({ s, v: new THREE.Vector3(), t: 0, dur: 1, size: 3, color: 0xffffff, a: 0.8, grow: 0.9 });
    }
    this.puffI = 0;

    const bolts = [boltTexture(), boltTexture(), boltTexture()];
    this.bolts = [];
    for (let i = 0; i < 5; i++) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: bolts[i % 3], blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0 }));
      s.center.set(0.5, 0); s.visible = false; scene.add(s); this.bolts.push({ s, t: 0, dur: 0.4, maps: bolts, i });
    }

    // white burst: flat streak of light + spikes shooting up and out
    const flare = flareTexture();
    const spikes = (n, flat) => mergeGeometries(Array.from({ length: n }, (_, i) => {
      const L = 0.45 + Math.random() * 0.55, w = 0.02 + Math.random() * 0.05, g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute([-w * 0.3, 0.06, 0, w * 0.3, 0.06, 0, w, L * 0.75, 0, -w * 0.3, 0.06, 0, w, L * 0.75, 0, -w, L * 0.75, 0, -w, L * 0.75, 0, w, L * 0.75, 0, 0, L, 0], 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute([1, 1, 0.35, 1, 0.35, 0.35, 0.35, 0.35, 0].flatMap((v) => [v, v, v]), 3));      // fades out toward the tip
      return g.rotateY(Math.random() * 3).rotateZ((flat ? 1.05 : 0.2) + Math.random() * (flat ? 0.45 : 1.1)).rotateY(i / n * TAU + Math.random() * 0.2);
    }));
    const rayG = spikes(20, false), hitG = spikes(11, true);
    const burst = (geo) => {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: flare, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, depthTest: false, opacity: 0 }));
      const r = new THREE.Mesh(geo, new THREE.MeshBasicMaterial(glow({ opacity: 0, vertexColors: true }))); s.visible = r.visible = false; r.frustumCulled = false; scene.add(s, r);
      return { s, r, t: 0, dur: 0.3, size: 1 };
    };
    this.bursts = [burst(rayG), burst(rayG)]; this.hits = [burst(hitG), burst(hitG), burst(hitG)]; this.hitI = this.burstI = 0;

    // wind swirl: blades of white air whipping around a fighter (or bursting outward on the ground)
    const blades = (list) => mergeGeometries(list.map(([r, w, span, rise, y, a, tilt]) => crescent(r, w, span, rise).rotateX(tilt).rotateY(a).translate(0, y, 0)));
    const inner = blades([[2.3, 0.7, 3.6, 1.8, -2, 0, 0.1], [2.7, 0.5, 3, 1.4, -0.4, 2.1, -0.12], [2.2, 0.6, 3.8, 1.6, 0.8, 4.2, 0.1], [2.5, 0.35, 2.6, 1, 2.4, 1, 0]]);
    const outer = blades([[3.6, 0.6, 2.6, 2.4, -2.6, 1, 0.16], [4.3, 0.4, 2.2, 2, 0, 3.2, -0.14], [3.3, 0.5, 2.8, 1.8, 1.8, 5.2, 0.12], [4.8, 0.3, 1.8, 1.2, -1.4, 4.4, 0]]);
    const swirl = () => {
      const g = new THREE.Group(), mk = (geo, color, k) => { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, transparent: true, depthWrite: false, side: THREE.DoubleSide, opacity: 0 })); m.k = k; m.frustumCulled = false; g.add(m); return m; };
      g.visible = false; scene.add(g);
      return { g, m: [mk(inner, 0xffffff, 0.85), mk(outer, 0xf1ecff, 0.6), mk(inner, 0xa680ff, 0.5)], obj: null, t: 0, dur: 1, r0: 1, r1: 1, y0: 1, y1: 1 };
    };
    this.swirls = [swirl(), swirl()];
  }

  // ring of broken tiles. r0..r1 = how far from the middle
  craterRocks(pos, n = 14, r0 = 2.6, r1 = 6) {
    n = Math.min(this.SN, Math.ceil(n * (this.fx.low ? 0.8 : 1.5) * Math.min(1, this.fx.amt * (this.fx.low ? 2 : 1))));
    for (let k = 0; k < this.SN; k++) {
      const d = this.slabData[k]; if (k >= n) { d.life = 0; continue; }
      const ring = k % 3, a = (k / n) * TAU * 3 + Math.random() * 0.5, u = (ring + Math.random() * 0.8) / 2.8, r = r0 + u * (r1 - r0), big = 1.35 - u * 0.6;
      d.p.set(pos.x + Math.cos(a) * r, 0, pos.z + Math.sin(a) * r); d.p.y = this.fx.dent(d.p.x, d.p.z);
      d.r.set(-(0.75 - u * 0.5 + Math.random() * 0.35), -a + Math.PI / 2 + (Math.random() - 0.5) * 0.6, (Math.random() - 0.5) * 0.4);
      d.sx = big * (0.8 + Math.random() * 0.7); d.sz = big * (0.8 + Math.random() * 0.7); d.sy = 0.9 + Math.random() * 0.8;
      d.t = -u * 0.07; d.life = 5 + Math.random();
    }
    this.slabs.count = this.SN;
  }

  puff(x, y, z, vx, vy, vz, size, dur, color, a, grow) {
    const P = this.puffs[this.puffI++ % this.puffs.length];
    P.s.position.set(x, y, z); P.v.set(vx, vy, vz); P.t = P.dur = dur; P.size = size; P.color = color; P.a = a; P.grow = grow;
    P.s.material.rotation = Math.random() * 6; P.s.visible = true;
  }
  dust(pos, n = 10, radius = 3, speed = 9, size = 4) {
    n = Math.ceil(n * this.fx.amt);
    const y = this.fx.ground(pos.x, pos.z) + 0.6;
    for (let k = 0; k < n; k++) {
      const a = k / n * TAU + Math.random() * 0.5, v = speed * (0.6 + Math.random() * 0.6);
      this.puff(pos.x + Math.cos(a) * radius * 0.4, y + Math.random(), pos.z + Math.sin(a) * radius * 0.4, Math.cos(a) * v, 1 + Math.random() * 2, Math.sin(a) * v, size * (0.6 + Math.random() * 0.5), 0.7 + Math.random() * 0.5, 0xc9c6cc, 0.55, 0.9);
    }
  }
  // dark smoke that hangs over a crater
  smoke(pos, n = 8, r = 3, size = 6) {
    n = Math.ceil(n * this.fx.amt);
    const y = this.fx.ground(pos.x, pos.z) + 1;
    for (let k = 0; k < n; k++) { const a = Math.random() * TAU, d = Math.random() * r; this.puff(pos.x + Math.cos(a) * d, y + Math.random() * 2.5, pos.z + Math.sin(a) * d, Math.cos(a) * 3, 3 + Math.random() * 5, Math.sin(a) * 3, size * (0.7 + Math.random() * 0.6), 1.7 + Math.random() * 1.1, 0x5c5960, 0.85, 1.2); }
  }

  lightning(pos, n = 4, spread = 6) {
    if (this.fx.low) n = 2;
    for (let k = 0; k < n; k++) {
      const B = this.bolts[k % this.bolts.length], a = Math.random() * TAU, r = k === 0 ? 0 : Math.random() * spread;
      B.s.position.set(pos.x + Math.cos(a) * r, this.fx.ground(pos.x, pos.z), pos.z + Math.sin(a) * r);
      B.s.scale.set(2.6, 26 + Math.random() * 10, 1); B.t = B.dur = 0.35 + k * 0.07; B.s.visible = true;
    }
  }

  _burst(list, i, p, size, dur, color) {
    const b = list[i % list.length]; b.t = b.dur = dur; b.size = size;
    b.s.position.copy(p); b.r.position.copy(p); b.r.rotation.y = Math.random() * TAU; b.r.material.color.setHex(color); b.s.visible = b.r.visible = true;
  }
  impact(p, size = 12, dur = 0.5, color = 0xffffff) { this._burst(this.bursts, this.burstI++, p, size, dur, color); }       // a slam
  spark(p, size = 3, color = 0xffffff) { this._burst(this.hits, this.hitI++, p, size, 0.2, color); }                          // a punch landing

  // wind around a moving fighter
  drillOn(obj, dur) { this._swirl(obj, null, dur, 1.15, 0.8, 1.2, 1.5); }
  // wind thrown out across the ground
  whirl(pos, r, dur = 0.5, tint = 0xa680ff) { this._swirl(null, pos, dur, r * 0.1, r * 0.26, 1.0, 0.7).m[2].material.color.setHex(tint); }
  _swirl(obj, pos, dur, r0, r1, y0, y1) {
    const w = this.swirls.find((x) => x.t <= 0) || this.swirls[0];
    Object.assign(w, { obj, t: dur, dur, r0, r1, y0, y1 }); if (pos) w.g.position.set(pos.x, this.fx.ground(pos.x, pos.z) + 2.4, pos.z); w.g.visible = true; w.g.rotation.set(obj ? 0 : 0.16, Math.random() * 6, obj ? 0 : -0.12); w.m[2].material.color.setHex(0xa680ff); return w;
  }

  update(dt) {
    this.t += dt;
    const M = this._M, Q = this._Q, S = this._S;
    if (this.slabs.count) {
      let alive = 0;
      this.slabData.forEach((d, k) => {
        let e = 0, y = 0;
        if (d.life > 0) {
          alive++; d.t += dt; d.life -= dt; if (this.fx.blocks(d.p, d.sx)) d.life = 0;
          const up = Math.max(0, Math.min(1, d.t / 0.15)); e = Math.max(0, outBack(up));
          y = 0.45 * e + Math.sin(Math.PI * Math.min(1, Math.max(0, d.t) / 0.34)) * 1.5 - (d.life < 0.8 ? (0.8 - d.life) * 2.4 : 0);      // hop up, settle, sink away
        }
        M.compose(this._P.set(d.p.x, d.p.y + y, d.p.z), Q.setFromEuler(d.r), S.set(d.sx * e, d.sy * e, d.sz * e));
        this.slabs.setMatrixAt(k, M);
      });
      this.slabs.instanceMatrix.needsUpdate = true;
      if (!alive) this.slabs.count = 0;
    }

    for (const P of this.puffs) {
      if (P.t <= 0) { P.s.visible = false; continue; }
      P.t -= dt;
      const u = 1 - P.t / P.dur, s = P.size * (0.55 + outCubic(u) * P.grow);
      P.v.multiplyScalar(Math.exp(-dt * 2.6)); P.s.position.addScaledVector(P.v, dt); P.s.material.rotation += dt * 0.25;
      P.s.scale.set(s, s, s); P.s.material.color.setHex(P.color).multiplyScalar(this.shade);
      P.s.material.opacity = Math.min(1, u * 9) * (1 - u) * P.a;
    }

    for (const B of this.bolts) {
      if (B.t <= 0) { B.s.visible = false; continue; }
      B.t -= dt;
      B.s.material.opacity = Math.min(1, B.t / B.dur * 2.2) * (Math.sin(this.t * 90 + B.i * 7) > -0.3 ? 1 : 0.25);
      if (Math.random() < dt * 14) B.s.material.map = B.maps[(Math.random() * 3) | 0];
    }

    for (const list of [this.bursts, this.hits]) for (const b of list) {
      if (b.t <= 0) { b.s.visible = b.r.visible = false; continue; }
      b.t -= dt;
      const u = 1 - Math.max(0, b.t) / b.dur, e = outCubic(Math.min(1, u * 1.6)), k = b.size;
      b.r.scale.setScalar(k * (0.35 + 0.75 * e)); b.r.material.opacity = (1 - u) ** 1.4 * 0.85;
      const w = k * 3.6 * (0.5 + 0.6 * e), f = 1 - u ** 0.7; b.s.scale.set(w, w * 0.5 * f + 0.01, 1); b.s.material.opacity = f;
    }

    for (const w of this.swirls) {
      if (w.t <= 0) { w.g.visible = false; continue; }
      w.t -= dt;
      const u = 1 - Math.max(0, w.t) / w.dur, e = outCubic(u), r = w.r0 + (w.r1 - w.r0) * e, o = Math.min(1, u * 8) * Math.min(1, w.t / w.dur * 2.5);
      if (w.obj) w.obj.getWorldPosition(w.g.position);
      w.g.scale.set(r, w.y0 + (w.y1 - w.y0) * e, r);
      w.m[0].rotation.y -= dt * 24; w.m[1].rotation.y -= dt * 15; w.m[2].rotation.y -= dt * 30;
      for (const m of w.m) m.material.opacity = o * m.k;
    }
  }
}
