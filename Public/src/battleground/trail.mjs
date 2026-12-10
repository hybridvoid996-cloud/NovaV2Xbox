// Glowing ribbon behind a swinging fist or foot, and the white ring a dash punches through.
// Everything is created once and reused, so swinging costs nothing extra.
import * as THREE from '/vendor/three/three.module.min.js';

const N = 12, SUB = 4, ROWS = (N - 1) * SUB + 1;
const cr = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);

export class Trail {
  constructor(scene) {
    this.pts = []; this.t = 0; this.on = false; this.a = 0;
    const g = this.geo = new THREE.BufferGeometry(), idx = [], uv = new Float32Array(ROWS * 4);
    this.pos = new THREE.BufferAttribute(new Float32Array(ROWS * 6), 3).setUsage(THREE.DynamicDrawUsage);
    for (let i = 0; i < ROWS; i++) { const u = i / (ROWS - 1); uv.set([u, 0, u, 1], i * 4); if (i) { const k = i * 2; idx.push(k - 2, k - 1, k, k, k - 1, k + 1); } }
    g.setAttribute('position', this.pos); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(idx);
    this.mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide,
      uniforms: { c: { value: new THREE.Color() }, a: { value: 0 } },
      vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      // bright white along the outer edge, colour fading toward the arm and the tail
      fragmentShader: 'uniform vec3 c;uniform float a;varying vec2 v;void main(){float e=smoothstep(0.,.85,v.y)*(1.-smoothstep(.93,1.,v.y)*.6);float s=.75+.25*sin(v.y*26.+v.x*7.);float k=min(1.,e*s*1.5)*pow(v.x,.55)*a;gl_FragColor=vec4(mix(c,vec3(1.),smoothstep(.6,.95,v.y)*v.x*.9),k);}',
    });
    this.mesh = new THREE.Mesh(g, this.mat); this.mesh.frustumCulled = false; this.mesh.visible = false; scene.add(this.mesh);

    this.ring = new THREE.Mesh(new THREE.RingGeometry(0.93, 1, 56), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }));
    this.ring.visible = false; this.ringT = 0; scene.add(this.ring);
    this.A = new THREE.Vector3(); this.B = new THREE.Vector3();
  }
  start(f, limb, color, wide = 1) { this.f = f; this.limb = limb; this.wide = wide; this.pts.length = 0; this.on = true; this.a = 1; this.mat.uniforms.c.value.set(color); }
  stop() { this.on = false; }
  gate(p, yaw) { this.ring.position.copy(p); this.ring.rotation.y = yaw; this.ring.visible = true; this.ringT = 0.17; }
  update(dt) {
    if (this.ringT > 0) {
      this.ringT -= dt; const u = 1 - Math.max(0, this.ringT) / 0.17;
      this.ring.scale.setScalar(1 + 1.7 * (1 - (1 - u) ** 2)); this.ring.material.opacity = 0.6 * (1 - u) ** 1.5; this.ring.visible = this.ringT > 0;
    }
    if (dt <= 0 || this.a <= 0) return;
    if (this.on) {
      const { f, limb } = this, j = f.j[limb]; f.root.updateMatrixWorld(true);
      const li = f.limb[limb], tip = li.sole ? li.y0 : f.hand[limb[3]].userData.y;
      let o = li.at(tip * 0.3, 0, li.b); j.localToWorld(this.A.set(0, o[0], o[1]));
      o = li.at(tip, 0, li.b); j.localToWorld(this.B.set(0, o[0], o[1])); this.B.addScaledVector(v.copy(this.B).sub(this.A), 0.5 * this.wide);
      this.pts.push([this.A.x, this.A.y, this.A.z, this.B.x, this.B.y, this.B.z]); if (this.pts.length > N) this.pts.shift();
    } else { this.a = Math.max(0, this.a - dt * 4.5); }
    const p = this.pts, n = p.length; this.mesh.visible = n > 2 && this.a > 0; if (!this.mesh.visible) return;
    const out = this.pos.array;
    for (let i = 0; i < ROWS; i++) {
      const s = i / (ROWS - 1) * (n - 1), k = Math.min(n - 2, Math.floor(s)), t = s - k, a = p[Math.max(0, k - 1)], b = p[k], c = p[k + 1], d = p[Math.min(n - 1, k + 2)];
      for (let q = 0; q < 6; q++) out[i * 6 + q] = cr(a[q], b[q], c[q], d[q], t);
    }
    this.pos.needsUpdate = true; this.mat.uniforms.a.value = this.a;
  }
}
const v = new THREE.Vector3();
