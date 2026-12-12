// Glowing lights with long tails: a bright core, a four-point flare, and a ribbon behind it that
// follows wherever the light has been. Fixed number of them, reused; call set() every frame to keep one alive.
import * as THREE from '/vendor/three/three.module.min.js';

const N = 8;
export class Orbs {
  constructor(scene, low) {
    const H = this.H = low ? 14 : 26;
    this.o = Array.from({ length: N }, () => ({ live: 0, fresh: false, hist: [], c: new THREE.Color(), s: 1, a: 1 }));
    this.X = new THREE.Vector3(); this.Y = new THREE.Vector3(); this.Z = new THREE.Vector3();
    // heads
    const q = new THREE.PlaneGeometry(2, 2), g = new THREE.InstancedBufferGeometry(); g.index = q.index; g.setAttribute('position', q.attributes.position);
    this.hA = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4); this.hC = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4);
    this.hA.setUsage(THREE.DynamicDrawUsage); this.hC.setUsage(THREE.DynamicDrawUsage); g.setAttribute('iA', this.hA); g.setAttribute('iC', this.hC); g.instanceCount = 0;
    this.heads = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 } },
      vertexShader: 'attribute vec4 iA,iC;varying vec2 q;varying vec4 c;void main(){q=position.xy;c=iC;vec4 p=viewMatrix*vec4(iA.xyz,1.);p.xy+=position.xy*iA.w*3.5;gl_Position=projectionMatrix*p;}',
      fragmentShader: `varying vec2 q;varying vec4 c;uniform float t;void main(){vec2 p=q*3.5;float r=length(p);
        float core=exp(-r*r*2.2),glow=exp(-r*1.5)*.7,fl=exp(-abs(p.y)*26.)*max(0.,1.-abs(p.x)/3.5)+exp(-abs(p.x)*26.)*max(0.,1.-abs(p.y)/3.5);
        vec2 d=vec2(p.x+p.y,p.x-p.y)*.7071;fl+=(exp(-abs(d.y)*40.)*max(0.,1.-abs(d.x)/1.6)+exp(-abs(d.x)*40.)*max(0.,1.-abs(d.y)/1.6))*.45;
        vec3 o=c.rgb*(glow+fl*1.1)+vec3(1.)*(core*1.4+fl*.35);gl_FragColor=vec4(o*c.a,1.);}` }));
    // tails: one ribbon per light, all in one draw
    const V = N * H * 2, pos = new Float32Array(V * 3), col = new Float32Array(V * 4), side = new Float32Array(V), idx = [];
    for (let i = 0; i < N; i++) for (let j = 0; j < H; j++) { const v = (i * H + j) * 2; side[v] = -1; side[v + 1] = 1; if (j < H - 1) idx.push(v, v + 1, v + 2, v + 1, v + 3, v + 2); }
    const tg = new THREE.BufferGeometry(); this.tP = new THREE.BufferAttribute(pos, 3); this.tC = new THREE.BufferAttribute(col, 4); this.tP.setUsage(THREE.DynamicDrawUsage); this.tC.setUsage(THREE.DynamicDrawUsage);
    tg.setAttribute('position', this.tP); tg.setAttribute('aC', this.tC); tg.setAttribute('aS', new THREE.BufferAttribute(side, 1)); tg.setIndex(idx);
    this.tails = new THREE.Mesh(tg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
      vertexShader: 'attribute vec4 aC;attribute float aS;varying vec4 c;varying float s;void main(){c=aC;s=aS;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: 'varying vec4 c;varying float s;void main(){float k=1.-s*s,w=exp(-s*s*9.);gl_FragColor=vec4((c.rgb*k+vec3(1.)*w*.8)*c.a,1.);}' }));
    for (const m of [this.heads, this.tails]) { m.frustumCulled = false; m.visible = false; m.renderOrder = 5; scene.add(m); }
  }
  // keep light i alive at p this frame
  set(i, p, color, s = 1, a = 1) {
    const o = this.o[i], h = o.hist; o.c.setHex(color); o.s = s; o.a = a; o.fresh = true; o.live = 1;
    const v = h.length >= this.H ? h.pop() : new THREE.Vector3(); h.unshift(v.copy(p)); this.heads.visible = this.tails.visible = true;
  }
  clear() { for (const o of this.o) { o.live = 0; o.hist.length = 0; } }
  update(dt, cam) {
    if (!this.heads.visible) return;
    const { X, Y, Z, H } = this, P = this.tP.array, C = this.tC.array; let n = 0, any = false;
    this.o.forEach((o, i) => {
      if (!o.fresh) o.live -= dt * 7; o.fresh = false; if (o.live <= 0) { o.live = 0; o.hist.length = 0; }
      const h = o.hist, L = o.live * o.a;
      if (L > 0 && h.length) { any = true; this.hA.setXYZW(n, h[0].x, h[0].y, h[0].z, o.s); this.hC.setXYZW(n, o.c.r, o.c.g, o.c.b, L); n++; }
      for (let j = 0; j < H; j++) {
        const v = (i * H + j) * 2, k = j / (H - 1), p = h[Math.min(j, h.length - 1)];
        if (!p || h.length < 2) { for (let e = 0; e < 2; e++) { C[(v + e) * 4 + 3] = 0; P[(v + e) * 3] = P[(v + e) * 3 + 1] = P[(v + e) * 3 + 2] = 0; } continue; }
        const nx = h[Math.min(j + 1, h.length - 1)], pv = h[Math.max(Math.min(j, h.length - 1) - 1, 0)]; X.copy(pv).sub(nx); if (X.lengthSq() < 1e-6) X.set(0, 1, 0);
        Z.copy(cam.position).sub(p); Y.crossVectors(X, Z).normalize().multiplyScalar(o.s * 0.75 * (1 - k) ** 0.8);
        P[v * 3] = p.x - Y.x; P[v * 3 + 1] = p.y - Y.y; P[v * 3 + 2] = p.z - Y.z; P[v * 3 + 3] = p.x + Y.x; P[v * 3 + 4] = p.y + Y.y; P[v * 3 + 5] = p.z + Y.z;
        const al = L * (1 - k) ** 1.4; for (let e = 0; e < 2; e++) { const c = (v + e) * 4; C[c] = o.c.r; C[c + 1] = o.c.g; C[c + 2] = o.c.b; C[c + 3] = al; }
      }
    });
    this.heads.geometry.instanceCount = n; this.hA.needsUpdate = this.hC.needsUpdate = this.tP.needsUpdate = this.tC.needsUpdate = true;
    if (!any) this.heads.visible = this.tails.visible = false;
  }
}
