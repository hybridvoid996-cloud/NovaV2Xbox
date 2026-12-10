// Everything that glows during a Clash: a flame aura around each fighter, two energy streams
// meeting at their fists, the orb between them, jagged arcs, a split energy floor and floating
// rubble. Built once, reused for every clash.
import * as THREE from '/vendor/three/three.module.min.js';

const NOISE = `float h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
float fb(vec2 p) { return vn(p) * 0.6 + vn(p * 2.3 + 7.0) * 0.4; }`;
const VERT = 'varying vec2 vUv; varying vec3 vP; varying vec3 vN; varying vec3 vV; void main() { vUv = uv; vP = position; vec4 m = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-m.xyz); gl_Position = projectionMatrix * m; }';
const glow = (uniforms, frag, side = THREE.DoubleSide) => new THREE.ShaderMaterial({ uniforms, vertexShader: VERT, fragmentShader: `varying vec2 vUv; varying vec3 vP; varying vec3 vN; varying vec3 vV;\n${NOISE}\n${frag}`, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side });

export class ClashFX {
  constructor(scene, low) {
    this.low = low; this.t = 0; this.k = 0; this.pa = new THREE.Vector3(); this.pb = new THREE.Vector3(); this.g = new THREE.Group(); this.g.visible = false; scene.add(this.g);
    const T = this.uT = { value: 0 }, K = this.uK = { value: 0 };
    const A = this.cA = { value: new THREE.Color() }, B = this.cB = { value: new THREE.Color() };
    const pw = this.pw = { value: 0 };

    // flame aura: a camera-facing sheet of fire standing just behind each fighter
    const shell = new THREE.PlaneGeometry(10, 12).translate(0, 5.4, 0);
    const flame = (c, seed) => glow({ uT: T, uK: K, uC: c, uW: { value: 1 }, uS: { value: seed } }, `uniform float uT, uK, uW, uS; uniform vec3 uC;
void main() { float x = (vUv.x - 0.5) * 2.0, y = vUv.y; float n = fb(vec2(x * 2.2 + uS, y * 2.6 - uT * 2.8)), m = fb(vec2(x * 6.0 - uS, y * 5.0 - uT * 5.2));
	float w = mix(0.50, 0.03, pow(y, 0.8)) * (0.72 + 0.5 * uW); float d = abs(x + (n - 0.5) * 0.75 * y) / w + (m - 0.5) * 1.05;
	float f = 1.0 - smoothstep(0.55, 1.25, d); float rim = f * smoothstep(0.15, 0.95, d); f *= smoothstep(0.0, 0.07, y) * (1.0 - smoothstep(0.7, 0.98, y));
	gl_FragColor = vec4((uC * (0.30 + rim * 1.25) + vec3(1.0) * pow(m, 3.0) * 0.45) * f * uK, 1.0); }`);
    this.auraA = new THREE.Mesh(shell, flame(A, 0)); this.auraB = new THREE.Mesh(shell, flame(B, 5.3));

    // streams from each fighter into the orb (unit length along +z, thick at the orb)
    const tube = new THREE.CylinderGeometry(0.75, 0.16, 1, 16, 8, true).rotateX(Math.PI / 2).translate(0, 0, 0.5);
    const beam = (c) => glow({ uT: T, uK: K, uC: c }, `uniform float uT, uK; uniform vec3 uC;
void main() { float n = fb(vec2(vUv.x * 8.0 + vUv.y * 4.0, vUv.y * 5.0 + uT * 11.0)); float rim = abs(dot(normalize(vN), normalize(vV)));
	gl_FragColor = vec4((uC * (0.35 + n) + vec3(1.0) * smoothstep(0.62, 0.95, n) * 0.7) * pow(rim, 1.3) * uK, 1.0); }`);
    this.beamA = new THREE.Mesh(tube, beam(A)); this.beamB = new THREE.Mesh(tube, beam(B));

    // orb: two swirling colors fighting over one ball. Local +z points at fighter B
    this.orb = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), glow({ uT: T, uK: K, uA: A, uB: B, uP: pw }, `uniform float uT, uK, uP; uniform vec3 uA, uB;
void main() { float a = atan(vP.y, vP.x); float n = fb(vec2(a * 2.0 + uT * 5.0, vP.z * 3.0 - uT * 3.0)); float side = smoothstep(-0.22, 0.22, vP.z - uP * 0.75 + (n - 0.5) * 0.8);
	float f = abs(dot(normalize(vN), normalize(vV))); float seam = exp(-abs(vP.z - uP * 0.75 + (n - 0.5) * 0.8) * 9.0);
	vec3 c = mix(uA, uB, side) * (0.35 + 1.1 * pow(1.0 - f, 1.6) + 0.7 * smoothstep(0.5, 0.9, n)) + vec3(1.0) * (seam * 0.8 + pow(f, 9.0) * 0.45); gl_FragColor = vec4(c * uK, 1.0); }`, THREE.FrontSide));

    // floor: the arena splits into two colors that push against each other
    this.floor = new THREE.Mesh(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), glow({ uT: T, uK: K, uA: A, uB: B, uP: pw }, `uniform float uT, uK, uP; uniform vec3 uA, uB;
void main() { vec2 p = vP.xz; float r = length(p); if (r > 1.0) discard; float a = atan(p.y, p.x); float edge = p.y - uP * 0.14 + (fb(vec2(p.x * 7.0, uT * 3.0)) - 0.5) * 0.10;
	vec3 c = mix(uA, uB, smoothstep(-0.02, 0.02, edge));
	float w = fb(vec2(a * 3.0, r * 5.0 - uT * 1.5)); float vein = 1.0 - smoothstep(0.0, 0.045, abs(fb(p * 8.0 + vec2(0.0, -sign(edge) * uT * 0.5)) - 0.5));
	float wave = smoothstep(0.86, 1.0, sin(r * 22.0 - uT * 13.0)) * 0.35; float fade = pow(1.0 - r, 1.2);
	gl_FragColor = vec4((c * (vein * 0.8 + wave + w * 0.12) + vec3(1.0) * exp(-abs(edge) * 60.0) * 0.9) * fade * uK, 1.0); }`));
    this.floor.scale.set(15, 1, 15);
    this.g.add(this.auraA, this.auraB, this.beamA, this.beamB, this.orb, this.floor);
    for (const m of this.g.children) m.frustumCulled = false;

    // jagged arcs jumping out of the orb
    this.NA = low ? 3 : 6; this.SEG = 8;
    const ag = new THREE.BufferGeometry(); this.ap = new Float32Array(this.NA * this.SEG * 18); this.ac = new Float32Array(this.ap.length);
    ag.setAttribute('position', new THREE.BufferAttribute(this.ap, 3)); ag.setAttribute('color', new THREE.BufferAttribute(this.ac, 3));
    this.arcs = new THREE.Mesh(ag, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false }));
    this.arcs.frustumCulled = false; this.g.add(this.arcs); this.arcT = 0;

    // rubble lifted off the ground
    this.NR = low ? 14 : 34;
    this.rub = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), new THREE.MeshLambertMaterial({ color: 0x8b8796, flatShading: true }), this.NR);
    this.rub.frustumCulled = false; this.g.add(this.rub);
    this.rd = Array.from({ length: this.NR }, () => ({ a: Math.random() * 6.28, r: 2.2 + Math.random() * 4, y: Math.random() * 8, s: 0.08 + Math.random() ** 2 * 0.3, v: 1.5 + Math.random() * 3.5, w: Math.random() * 3 }));
    this.M = new THREE.Matrix4(); this.Q = new THREE.Quaternion(); this.E = new THREE.Euler(); this.S = new THREE.Vector3(); this.V = new THREE.Vector3();
  }

  // c = contact point at fist height, a/b = fighter feet, power +1 = a is winning
  set(c, a, b, dir, power, colA, colB, beams) {
    this.g.visible = true; this.on = true; this.c = c; this.beams = beams; this.power = power;
    this.cA.value.setHex(colA).convertLinearToSRGB(); this.cB.value.setHex(colB).convertLinearToSRGB(); this.pw.value += (power - this.pw.value) * 0.2;
    this.pa.copy(a); this.pb.copy(b);
    this.auraA.material.uniforms.uW.value = 1 + power * 0.5; this.auraB.material.uniforms.uW.value = 1 - power * 0.5;
    const ya = Math.atan2(dir.x, dir.z), base = (a.y + b.y) / 2;
    this.orb.position.copy(c); this.orb.rotation.y = ya; this.floor.position.set(c.x, base + 0.3, c.z); this.floor.rotation.y = ya;
    for (const [m, f, w, s] of [[this.beamA, a, power, 1], [this.beamB, b, -power, -1]]) {
      const p = m.position.copy(c).addScaledVector(dir, -s * 1.15); m.visible = beams; void f;
      m.rotation.y = ya + (s > 0 ? 0 : Math.PI); const t = 1 + w * 0.55; m.scale.set(t, t, 1.2); p.y = c.y;
    }
  }
  off() { this.on = false; }

  update(dt, camera) {
    if (!this.g.visible) return;
    for (const [m, p] of [[this.auraA, this.pa], [this.auraB, this.pb]]) {
      const dx = camera.position.x - p.x, dz = camera.position.z - p.z, l = Math.hypot(dx, dz) || 1;
      m.position.set(p.x - dx / l * 1.5, p.y - 0.3, p.z - dz / l * 1.5); m.rotation.y = Math.atan2(dx, dz);
    }
    this.t += dt; this.uT.value = this.t;
    this.k += ((this.on ? 1 : 0) - this.k) * (1 - Math.exp(-dt * (this.on ? 9 : 14))); this.uK.value = this.k;
    if (!this.on && this.k < 0.02) { this.g.visible = false; this.k = 0; return; }
    const r = (this.beams ? 1.15 : 0.6) * (1 + Math.sin(this.t * 34) * 0.06) * this.k; this.orb.scale.setScalar(Math.max(0.01, r));

    this.arcT -= dt;
    if (this.arcT <= 0) {
      this.arcT = 0.05; const p = this.ap, c = this.ac; let n = 0;
      const put = (x, y, z, col, k) => { p[n] = x; p[n + 1] = y; p[n + 2] = z; c[n] = col.r * k; c[n + 1] = col.g * k; c[n + 2] = col.b * k; n += 3; };
      for (let i = 0; i < this.NA; i++) {
        const col = i % 2 ? this.cA.value : this.cB.value, a = Math.random() * 6.28, up = Math.random() < 0.4, len = 3 + Math.random() * 5, on = Math.random() < 0.75 ? 1 : 0;
        let x = this.c.x, y = this.c.y, z = this.c.z; const ex = x + Math.cos(a) * len, ey = up ? y + 2 + Math.random() * 4 : this.floor.position.y, ez = z + Math.sin(a) * len;
        for (let s = 0; s < this.SEG; s++) {
          const u = (s + 1) / this.SEG, j = (1 - Math.abs(u * 2 - 1)) * 0.9 + 0.15, nx = this.c.x + (ex - this.c.x) * u + (Math.random() - 0.5) * j * 1.6, ny = this.c.y + (ey - this.c.y) * u + (Math.random() - 0.5) * j * 1.6, nz = this.c.z + (ez - this.c.z) * u + (Math.random() - 0.5) * j * 1.6;
          const w = 0.045 * (1.3 - u) * on, k = this.k * 1.1;
          put(x, y - w, z, col, k); put(x, y + w, z, col, k); put(nx, ny + w, nz, col, k); put(x, y - w, z, col, k); put(nx, ny + w, nz, col, k); put(nx, ny - w, nz, col, k);
          x = nx; y = ny; z = nz;
        }
      }
      this.arcs.geometry.attributes.position.needsUpdate = this.arcs.geometry.attributes.color.needsUpdate = true;
    }

    const gy = this.floor.position.y - 0.3;
    this.rd.forEach((d, i) => {
      d.y += d.v * dt; d.a += dt * 0.35; if (d.y > 9) { d.y = -0.4; d.a = Math.random() * 6.28; d.r = 2.2 + Math.random() * 4; }
      const cx = camera.position.x - this.c.x, cz = camera.position.z - this.c.z, front = (Math.cos(d.a) * cx + Math.sin(d.a) * cz) * d.r / (Math.hypot(cx, cz) || 1);
      const s = (front > 0.8 ? 0 : 1) * d.s * this.k * Math.min(1, (d.y + 0.4) * 1.5) * Math.min(1, (9 - d.y) * 0.6);
      this.rub.setMatrixAt(i, this.M.compose(this.V.set(this.c.x + Math.cos(d.a) * d.r, gy + d.y, this.c.z + Math.sin(d.a) * d.r), this.Q.setFromEuler(this.E.set(this.t * d.w, this.t * d.w * 0.7, i)), this.S.setScalar(Math.max(0.0001, s))));
    });
    this.rub.instanceMatrix.needsUpdate = true;
  }
}
