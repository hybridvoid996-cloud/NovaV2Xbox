// Two effects the moves share: painted rings of wind that roll off a spinning body (or stand in the path of a kick),
// and glowing copies of a fighter left hanging in the air behind him. Fixed pools, one draw call for all the rings.
import * as THREE from '/vendor/three/three.module.min.js';

const c01 = (v) => v < 0 ? 0 : v > 1 ? 1 : v, out = (v) => 1 - (1 - v) ** 3, Z = new THREE.Vector3(0, 0, 1);

export class SpinFX {
  constructor(scene, low) {
    this.low = low; const N = this.N = low ? 14 : 28, q = new THREE.PlaneGeometry(2, 2);
    this.A = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4); this.C = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4); q.setAttribute('iA', this.A); q.setAttribute('iC', this.C);
    this.mesh = new THREE.InstancedMesh(q, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide,
      vertexShader: 'attribute vec4 iA,iC;varying vec2 q;varying vec4 vA,vC;void main(){q=position.xy;vA=iA;vC=iC;gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.);}',
      // vA = age, thickness, spin direction, seed. A brushed ring: bright edge, streaks inside, and a tail that thins out behind each head
      fragmentShader: `varying vec2 q;varying vec4 vA,vC;
      float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}
      float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
      void main(){float r=length(q);if(r>1.)discard;float th=atan(q.y,q.x)*vA.z/6.2832+.5,u=vA.x,w=vA.y*(1.-u*.65);
      float s=fract(th+vA.w-u*1.1),s2=fract(th*2.+vA.w*3.-u*1.7);float b=smoothstep(1.-w,1.-w*.45,r)*smoothstep(1.,.965,r);
      float st=n(vec2(r*46.,s*3.+vA.w*9.))*.65+n(vec2(r*90.,s*6.))*.35;float tail=smoothstep(0.,.5,s)*smoothstep(1.,.97,s)+.7*smoothstep(.35,.9,s2)*smoothstep(1.,.95,s2);
      float e=smoothstep(.9,.955,r)*smoothstep(1.,.975,r);float f=b*smoothstep(.3,.62,st+tail*.22)*(.25+tail)+e*(.35+tail*.6);
      gl_FragColor=vec4(mix(vC.rgb,vec3(1.),clamp(e*.8+smoothstep(.55,.8,st)*.5,0.,1.)),clamp(f,0.,1.)*vC.a);}` }), N);
    this.mesh.frustumCulled = false; this.mesh.visible = false; this.mesh.renderOrder = 3; scene.add(this.mesh);
    this.w = Array.from({ length: N }, () => ({ t: 0, d: 1, p: new THREE.Vector3(), v: new THREE.Vector3(), q: new THREE.Quaternion(), r0: 1, r1: 2, c: new THREE.Color(), a: 1, th: 0.3, dir: 1, sd: 0, wait: 0 })); this.i = 0;
    this.M = new THREE.Matrix4(); this.S = new THREE.Vector3(); this.V = new THREE.Vector3(); this.T = new THREE.Vector3();

    this.g = Array.from({ length: low ? 4 : 9 }, () => {
      const geo = new THREE.BufferGeometry(), m = new THREE.Mesh(geo, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { a: { value: 0 }, c: { value: new THREE.Color() } },
        vertexShader: 'varying vec3 vN,vP;void main(){vN=normalMatrix*normal;vec4 p=modelViewMatrix*vec4(position,1.);vP=p.xyz;gl_Position=projectionMatrix*p;}',
        fragmentShader: 'varying vec3 vN,vP;uniform float a;uniform vec3 c;void main(){float f=1.-abs(dot(normalize(vN),normalize(-vP)));gl_FragColor=vec4((c*(.35+f*.9)+vec3(.8,.7,1.)*pow(f,4.)*.6)*a,1.);}' }));
      m.visible = false; m.frustumCulled = false; scene.add(m); return { m, t: 0, d: 1, a: 1, v: new THREE.Vector3() };
    }); this.gi = 0;
  }
  // a ring at p facing along n, growing (or closing in) from r0 to r1. o = { thick, alpha, dir, vel, wait }
  wave(p, n, r0, r1, dur, color = 0x9a4dff, o = {}) {
    const w = this.w[this.i++ % this.N]; w.p.copy(p); w.q.setFromUnitVectors(Z, this.T.copy(n).normalize()); w.r0 = r0; w.r1 = r1; w.t = w.d = dur; w.c.setHex(color, THREE.LinearSRGBColorSpace);
    w.a = o.alpha || 1; w.th = o.thick || 0.34; w.dir = o.dir || 1; w.sd = Math.random(); w.wait = o.wait || 0; if (o.vel) w.v.copy(o.vel); else w.v.set(0, 0, 0); this.mesh.visible = true;
  }
  // a copy of how f looks right now. vel = it drifts away
  ghost(f, dur = 0.35, color = 0x7a35ff, alpha = 0.8, vel = null) {
    const g = this.g[this.gi++ % this.g.length], parts = ['torso', 'head', 'armL', 'armR', 'legL', 'legR'].map((k) => f.j[k].children.find((c) => c.isMesh)); f.root.updateMatrixWorld(true);
    let n = 0; for (const m of parts) n += m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count;
    let P = g.m.geometry.attributes.position, N = g.m.geometry.attributes.normal; if (!P || P.count !== n) { g.m.geometry.setAttribute('position', P = new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.m.geometry.setAttribute('normal', N = new THREE.BufferAttribute(new Float32Array(n * 3), 3)); }
    let k = 0; const v = this.V, o = f.root.position;
    for (const m of parts) { const a = m.geometry.attributes.position, b = m.geometry.attributes.normal, ix = m.geometry.index, c = ix ? ix.count : a.count, W = m.matrixWorld; for (let i = 0; i < c; i++, k++) { const j = ix ? ix.getX(i) : i; v.fromBufferAttribute(a, j).applyMatrix4(W).sub(o); P.setXYZ(k, v.x, v.y, v.z); v.fromBufferAttribute(b, j).transformDirection(W); N.setXYZ(k, v.x, v.y, v.z); } }
    P.needsUpdate = N.needsUpdate = true; g.m.position.copy(o); g.m.scale.setScalar(1); g.t = g.d = dur; g.a = alpha; if (vel) g.v.copy(vel); else g.v.set(0, 0, 0); g.grow = vel ? 0.5 : 0; g.m.material.uniforms.c.value.setHex(color, THREE.LinearSRGBColorSpace); g.m.visible = true;
  }
  stop() { for (const w of this.w) { w.wait = 0; w.t = Math.min(w.t, 0.1); } }
  update(dt) {
    if (this.mesh.visible) {
      let live = 0; const { M, S, V } = this;
      this.w.forEach((w, i) => {
        if (w.wait > 0) { w.wait -= dt; live++; M.makeScale(0, 0, 0); this.mesh.setMatrixAt(i, M); return; }
        if (!(w.t > 0)) { M.makeScale(0, 0, 0); this.mesh.setMatrixAt(i, M); return; }
        w.t -= dt; live++; const u = 1 - c01(w.t / w.d), r = w.r0 + (w.r1 - w.r0) * (w.r1 < w.r0 ? u * u : out(u)); w.p.addScaledVector(w.v, dt);
        M.compose(V.copy(w.p), w.q, S.setScalar(r)); this.mesh.setMatrixAt(i, M); this.A.setXYZW(i, u, w.th, w.dir, w.sd); this.C.setXYZW(i, w.c.r, w.c.g, w.c.b, w.a * Math.min(1, u * 8 + 0.3) * Math.min(1, (1 - u) * 2.2));
      });
      this.mesh.instanceMatrix.needsUpdate = this.A.needsUpdate = this.C.needsUpdate = true; this.mesh.visible = live > 0;
    }
    for (const g of this.g) if (g.t > 0) { g.t -= dt; const u = 1 - c01(g.t / g.d); g.m.visible = g.t > 0; g.m.position.addScaledVector(g.v, dt); g.v.multiplyScalar(Math.exp(-dt * 3)); g.m.material.uniforms.a.value = g.a * (1 - u) ** 1.5; }
  }
}
