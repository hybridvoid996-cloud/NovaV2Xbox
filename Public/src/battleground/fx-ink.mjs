// Monster Garoku's own effects, all black ink and red:
//   ribbon  the black cloth he throws, pulls and swings people with
//   pool    the red whirl on the floor around him
//   face    his mark (the demon face) burning in the air inside a ring
//   beam    the long red blast
//   scraps  torn pieces of black and red that fly off him
//   spears  red blades bursting up out of the floor
//   stones  the floating rocks he jumps between
// A fixed number of each, reused, and nothing is drawn while it isn't showing.
import * as THREE from '/vendor/three/three.module.min.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), TAU = Math.PI * 2, rnd = (a, b) => a + Math.random() * (b - a), c01 = (v) => v < 0 ? 0 : v > 1 ? 1 : v, out = (v) => 1 - (1 - v) ** 3;
const NOISE = `float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}`;
const FLAT = 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
const mat = (frag, o = {}) => new THREE.ShaderMaterial({ uniforms: { t: { value: 0 }, a: { value: 0 }, u: { value: 0 }, ...o.uniforms }, vertexShader: o.vert || FLAT, fragmentShader: 'varying vec2 vUv;uniform float t,a,u;' + NOISE + frag, transparent: true, depthWrite: false, side: THREE.DoubleSide, ...o.m });

export class InkFX {
  constructor(scene, fx, low) {
    this.fx = fx; this.low = low; this.t = 0;
    const add = (g, m, order = 3) => { const x = new THREE.Mesh(g, m); x.visible = false; x.frustumCulled = false; x.renderOrder = order; scene.add(x); return x; };
    const item = (m) => ({ m, t: 0, d: 1, s: 1, al: 1 });

    // ---- the cloth: a strip that always turns its flat side to the camera ----
    const N = this.N = 26;
    this.ribbons = [0, 1].map(() => {
      const g = new THREE.BufferGeometry(), uv = [], ix = []; for (let i = 0; i <= N; i++) { uv.push(i / N, 0, i / N, 1); if (i < N) { const k = i * 2; ix.push(k, k + 1, k + 2, k + 2, k + 1, k + 3); } }
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array((N + 1) * 6), 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix);
      return { ...item(add(g, mat(`void main(){float y=abs(vUv.y-.5)*2.,x=vUv.x;float e=.86-.22*n(vec2(x*26.-t*3.,vUv.y*3.));if(y>e)discard;float f=n(vec2(x*7.-t*2.5,vUv.y*4.));
        vec3 c=mix(vec3(.012,.0,.006),vec3(.11,.0,.015),smoothstep(.45,.8,f));c=mix(c,vec3(.9,.02,.05),smoothstep(e-.3,e-.1,y));c=mix(c,vec3(1.,.55,.5),smoothstep(e-.09,e-.02,y)*.7);gl_FragColor=vec4(c,a);}`), 5)), A: V(), B: V(), C: V(), w: 0.4, wave: 0.6 };
    });
    // ---- the whirl on the floor ----
    this.pools = [0, 1].map(() => item(add(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), mat(`void main(){vec2 q=vUv*2.-1.;float r=length(q),th=atan(q.y,q.x);if(r>1.)discard;float w=th+log(r+.05)*2.6-t*4.2;vec2 c=vec2(cos(w),sin(w));
      float k=n(c*3.2+r*5.)*.6+n(c*8.+r*13.)*.4;float ed=smoothstep(1.,.72,r+(k-.5)*.4);vec3 col=mix(vec3(.03,.0,.005),vec3(.5,.0,.02),smoothstep(.4,.52,k));col=mix(col,vec3(.95,.04,.07),smoothstep(.56,.66,k));col=mix(col,vec3(1.,.62,.58),smoothstep(.76,.83,k)*smoothstep(.85,.3,r));
      float al=ed*(.34+.6*smoothstep(.36,.6,k));gl_FragColor=vec4(col,al*a);}`, { m: { polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5 } }), 0)));
    // ---- his mark ----
    this.tex = new THREE.TextureLoader().load('/Img/battleground/monster-garoku.png'); this.tex.colorSpace = THREE.NoColorSpace;
    this.faces = [0, 1].map(() => item(add(new THREE.PlaneGeometry(2, 2), mat(`uniform sampler2D map;uniform float full;void main(){vec2 q=vUv*2.-1.;float r=length(q),th=atan(q.y,q.x);if(r>1.)discard;vec2 w=(vec2(n(vUv*9.+t*2.),n(vUv*9.+7.-t*2.))-.5)*.02;
      vec4 x=texture2D(map,(vUv-.5)*1.32+.5+w);float li=smoothstep(.3,.75,x.g)*x.a,hot=smoothstep(.35,.8,x.r)*x.a;
      float rag=n(vec2(th*5.,t*3.))*.07,ring=smoothstep(.045,.02,abs(r-.86+rag*.6))+smoothstep(.02,.006,abs(r-.74-rag*.4))*.8;float core=smoothstep(.95,.2,r)*(.35+.3*n(q*4.+t));
      vec3 c=vec3(.75,.0,.03)*core+vec3(1.,.05,.08)*hot+vec3(1.,.9,.88)*li+mix(vec3(1.,.06,.08),vec3(1.),.35)*ring;float al=max(core*.75,max(max(li,hot),ring));if(full>.5){c=mix(vec3(.02,.0,.005),x.rgb,.95);al=x.a;}gl_FragColor=vec4(c,clamp(al,0.,1.)*a);}`, { uniforms: { map: { value: this.tex }, full: { value: 0 } } }), 6)));
    // ---- the blast ----
    this.ray = { ...item(add(new THREE.CylinderGeometry(1, 0.8, 1, low ? 20 : 32, 1, true).translate(0, 0.5, 0).rotateX(Math.PI / 2), mat(`varying vec3 vN,vE;void main(){float z=vUv.y,f=abs(dot(normalize(vN),normalize(vE)));float s=n(vec2(vUv.x*22.,z*5.-t*13.))*.6+n(vec2(vUv.x*60.,z*9.-t*21.))*.4;float k=f*1.1+(s-.5)*.95-z*.12-u*.5;if(k<.2)discard;
      vec3 c=mix(vec3(.12,.0,.01),vec3(.9,.02,.05),smoothstep(.28,.36,k));c=mix(c,vec3(1.,.4,.36),smoothstep(.6,.68,k));c=mix(c,vec3(1.),smoothstep(.82,.9,k));gl_FragColor=vec4(c,a*smoothstep(1.,.88,z));}`, { vert: 'varying vec2 vUv;varying vec3 vN,vE;void main(){vUv=uv;vN=normalMatrix*normal;vec4 p=modelViewMatrix*vec4(position,1.);vE=p.xyz;gl_Position=projectionMatrix*p;}' }), 4)), L: 50 };
    // ---- torn scraps ----
    const SN = this.SN = low ? 26 : 64, sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, -0.12, 0, 0.1, -0.22, 0.08, 0.62, 0.05, 0, -0.5, -0.12, 0, 0.62, 0.05, 0, 0.05, 0.3, -0.06, -0.5, -0.12, 0, 0.05, 0.3, -0.06, -0.3, 0.16, 0.05], 3));
    this.scrapM = new THREE.InstancedMesh(sg, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), SN); this.scrapM.frustumCulled = false; this.scrapM.visible = false; scene.add(this.scrapM); const cols = [0x0a0204, 0x0a0204, 0x3a0208, 0xd20a1c, 0xff2f38].map((c) => new THREE.Color(c)); for (let i = 0; i < SN; i++) this.scrapM.setColorAt(i, cols[i % 5]);
    this.bits = Array.from({ length: SN }, () => ({ p: V(), v: V(), r: new THREE.Euler(), w: V(), s: 1, t: 0, d: 1, g: 1 })); this.bi = 0;
    // ---- blades out of the floor ----
    const bp = [], bu = [], bx = [], NB = 19; for (let i = 0; i < NB; i++) { const a = i / NB * TAU + rnd(-0.12, 0.12), le = rnd(0.16, 0.85), L = rnd(0.6, 1.1) * (1.15 - le * 0.4), w = rnd(0.05, 0.13), c = Math.cos(a), s = Math.sin(a), y = L * Math.cos(le), r = L * Math.sin(le), k = i * 5, q = Math.random(); bp.push(c * 0.16 - s * w, 0, s * 0.16 + c * w, c * 0.16 + s * w, 0, s * 0.16 - c * w, c * r * 0.5 - s * w * 0.8, y * 0.5, s * r * 0.5 + c * w * 0.8, c * r * 0.5 + s * w * 0.8, y * 0.5, s * r * 0.5 - c * w * 0.8, c * r, y, s * r); bu.push(0, 0, 1, 0, 0.05, 0.5, 0.95, 0.5, 0.5 + q * 0.001, 1); bx.push(k, k + 1, k + 2, k + 2, k + 1, k + 3, k + 2, k + 3, k + 4); }
    const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute(bp, 3)); bg.setAttribute('uv', new THREE.Float32BufferAttribute(bu, 2)); bg.setIndex(bx);
    this.blades = [0, 1].map(() => item(add(bg, mat(`void main(){float y=vUv.y,x=abs(vUv.x-.5)*2.;float g=smoothstep(u*1.4-.35,u*1.4-.1,y);if(g<.02)discard;vec3 c=mix(vec3(1.,.9,.88),vec3(.95,.03,.06),smoothstep(.1,.55,x+y*.5));c=mix(c,vec3(.2,.0,.02),smoothstep(.75,1.1,x*.6+y*.75));gl_FragColor=vec4(c,g*a);}`), 4)));
    // ---- floating rocks ----
    const rg = new THREE.IcosahedronGeometry(1, 1), p = rg.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 0.82 + 0.34 * (Math.sin(x * 9.1 + y * 5.3) * 0.5 + Math.sin(z * 7.7 - y * 6.1) * 0.5); p.setXYZ(i, x * k * 1.2, y * k * 0.72, z * k); } rg.computeVertexNormals();
    this.stones = [0, 1, 2, 3].map(() => item(add(rg, new THREE.MeshLambertMaterial({ color: 0x4a474f, flatShading: true }), 0)));
    this.M = new THREE.Matrix4(); this.Q = new THREE.Quaternion(); this.S = V(); this.X = V(); this.Y = V(); this.Z = V();
  }
  _use(l, p, s, dur) { const o = l.reduce((a, b) => (b.t < a.t ? b : a)); o.t = o.d = dur; o.s = s; o.al = 1; o.hold = false; if (p) o.m.position.copy(p); return o; }
  // call every frame while it should show. i = which of the two, c = where the middle hangs to
  ribbon(i, a, b, w = 0.42, wave = 0.7, al = 1) { const o = this.ribbons[i]; o.t = 0.07; o.al = al; o.A.copy(a); o.B.copy(b); o.w = w; o.wave = wave; }
  pool(p, r, dur = 0.08, i = 0) { const o = this.pools[i]; o.t = Math.max(o.t, dur); o.d = dur; o.s = r; o.m.position.set(p.x, this.fx.ground(p.x, p.z) + 0.16, p.z); }
  // every frame. full = the whole logo with its ink, not just the glowing face
  face(p, s, al = 1, i = 0, full = false) { const o = this.faces[i]; o.t = 0.07; o.s = s; o.al = al; o.m.position.copy(p); o.m.material.uniforms.full.value = full ? 1 : 0; }
  beam(p, dir, r, L, dur) { const o = this.ray; o.t = o.d = dur; o.s = r; o.L = L; o.m.position.copy(p); o.m.lookAt(this.X.copy(p).add(dir)); }
  scraps(p, n, speed = 16, size = 0.8, dir = null, grav = 1) { if (this.low) n = Math.ceil(n * 0.5); for (let i = 0; i < n; i++) { const b = this.bits[this.bi++ % this.SN]; b.p.set(p.x + rnd(-0.6, 0.6), p.y + rnd(-0.6, 0.6), p.z + rnd(-0.6, 0.6)); b.v.set(rnd(-1, 1), rnd(-0.5, 1.1), rnd(-1, 1)).normalize().multiplyScalar(speed * rnd(0.4, 1.2)); if (dir) b.v.addScaledVector(dir, speed * rnd(0.5, 1.3)); b.r.set(rnd(0, 6), rnd(0, 6), rnd(0, 6)); b.w.set(rnd(-12, 12), rnd(-12, 12), rnd(-12, 12)); b.s = size * rnd(0.4, 1.5); b.t = b.d = rnd(0.5, 1.1); b.g = grav; } this.scrapM.visible = true; }
  spears(p, s = 9, dur = 0.42) { const o = this._use(this.blades, p, s, dur); o.m.position.y = this.fx.ground(p.x, p.z) - 0.1; o.m.rotation.y = Math.random() * 6; }
  stone(i, p, s, al = 1) { const o = this.stones[i]; o.t = 0.07; o.s = s; o.m.position.copy(p); o.m.rotation.set(i * 1.3 + this.t * 0.2, i * 2.1, i); }
  stop() { for (const l of [this.ribbons, this.pools, this.faces, this.blades, this.stones, [this.ray]]) for (const o of l) o.t = Math.min(o.t, 0.08); }

  update(dt, cam) {
    const T = this.t += dt, { X, Y, Z } = this, run = (o, f) => { if (!(o.t > 0)) { o.m.visible = false; return; } o.m.visible = true; const u = 1 - c01(o.t / o.d), U = o.m.material.uniforms; if (U) { U.t.value = T; U.u.value = u; } f(u, U); o.t -= dt; };
    for (const o of this.ribbons) run(o, (u, U) => {
      U.a.value = o.al; const P = o.m.geometry.attributes.position, N = this.N, L = o.A.distanceTo(o.B) || 1; X.subVectors(o.B, o.A).normalize(); Y.set(0, 1, 0).addScaledVector(X, -X.y); if (Y.lengthSq() < 0.01) Y.set(1, 0, 0); Y.normalize(); Z.crossVectors(X, Y);
      for (let i = 0; i <= N; i++) {
        const k = i / N, e = Math.sin(Math.PI * k), q = o.wave * e, y = Math.sin(k * L * 0.55 - T * 13) * q, z = Math.cos(k * L * 0.4 - T * 10) * q * 0.8, w = o.w * (0.55 + 0.45 * Math.abs(Math.cos(k * L * 0.5 - T * 7))) * (0.35 + 0.65 * Math.min(1, k * 8, (1 - k) * 8));
        const px = o.A.x + (o.B.x - o.A.x) * k + Y.x * y + Z.x * z, py = o.A.y + (o.B.y - o.A.y) * k + Y.y * y + Z.y * z, pz = o.A.z + (o.B.z - o.A.z) * k + Y.z * y + Z.z * z;
        // across the strip = at right angles to both the cloth and the line of sight
        let ax = X.y * (cam.position.z - pz) - X.z * (cam.position.y - py), ay = X.z * (cam.position.x - px) - X.x * (cam.position.z - pz), az = X.x * (cam.position.y - py) - X.y * (cam.position.x - px); const l = w / (Math.hypot(ax, ay, az) || 1); ax *= l; ay *= l; az *= l;
        P.setXYZ(i * 2, px + ax, py + ay, pz + az); P.setXYZ(i * 2 + 1, px - ax, py - ay, pz - az);
      }
      P.needsUpdate = true;
    });
    for (const o of this.pools) run(o, (u, U) => { o.m.scale.setScalar(o.s); U.a.value = Math.min(1, o.t * 5 + (o.d < 0.2 ? 0.6 : 0)); });
    for (const o of this.faces) run(o, (u, U) => { o.m.quaternion.copy(cam.quaternion); o.m.scale.setScalar(o.s); U.a.value = o.al; });
    run(this.ray, (u, U) => { const o = this.ray, r = o.s * (0.55 + 0.6 * out(Math.min(1, u * 4))) * (1 - 0.55 * u * u); o.m.scale.set(r, r, o.L * Math.min(1, 0.12 + u * 9)); U.a.value = Math.min(1, (1 - u) * 3); });
    for (const o of this.blades) run(o, (u, U) => { const k = 0.4 + 0.75 * out(Math.min(1, u * 4)); o.m.scale.set(o.s * k, o.s * k * 1.25, o.s * k); U.a.value = Math.min(1, (1 - u) * 3); });
    for (const o of this.stones) run(o, () => o.m.scale.setScalar(o.s));
    if (this.scrapM.visible) {
      let live = 0; this.bits.forEach((b, i) => {
        if (!(b.t > 0)) { this.M.makeScale(0, 0, 0); this.scrapM.setMatrixAt(i, this.M); return; } b.t -= dt; live++; b.v.multiplyScalar(Math.exp(-dt * 2.2)); b.v.y -= 26 * b.g * dt; b.p.addScaledVector(b.v, dt); b.r.x += b.w.x * dt; b.r.y += b.w.y * dt; b.r.z += b.w.z * dt; this.M.compose(b.p, this.Q.setFromEuler(b.r), this.S.setScalar(b.s * Math.min(1, b.t / b.d * 2.4))); this.scrapM.setMatrixAt(i, this.M);
      }); this.scrapM.instanceMatrix.needsUpdate = true; this.scrapM.visible = live > 0;
    }
  }
}
