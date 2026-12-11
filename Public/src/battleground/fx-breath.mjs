// Effects for Last Breath and Dragon Extract:
//   fire    flat-shaded cartoon flames on a few shapes: a spinning shell, a tunnel, a comet, a ring on the floor, a fireball
//   heart   the burning core in his chest
//   hole    the clouds punched open, high above
//   slabs   the square broken into huge tilted pieces
//   grade   redraws the finished frame as something else: grey, on fire, red ink, pen lines, ink wash. It works on
//           what is really on screen, so every drawing is our own fighters and our own dragon
// One of each, reused, so nothing piles up. Nothing here costs anything while it isn't showing.
import * as THREE from '/vendor/three/three.module.min.js';

const c01 = (v) => v < 0 ? 0 : v > 1 ? 1 : v, out = (v) => 1 - (1 - v) ** 3, TAU = Math.PI * 2, rnd = (a, b) => a + Math.random() * (b - a), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const NOISE = `float h3(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fb(vec3 p){return n3(p)*.56+n3(p*2.1+3.7)*.29+n3(p*4.4+9.1)*.15;}`;
// five flat colours from ember to white. tone slides it from red fire to purple fire
const RAMP = `uniform float tone;vec3 ramp(float k){vec3 a=mix(vec3(.36,.02,.0),vec3(.16,.02,.42),tone),b=mix(vec3(.93,.13,.0),vec3(.42,.14,.95),tone),c=mix(vec3(1.,.42,.02),vec3(.66,.38,1.),tone),d=mix(vec3(1.,.8,.26),vec3(.88,.74,1.),tone);
vec3 o=mix(a,b,smoothstep(.2,.26,k));o=mix(o,c,smoothstep(.42,.48,k));o=mix(o,d,smoothstep(.64,.7,k));return mix(o,vec3(1.,.98,.9),smoothstep(.84,.9,k));}`;
const VERT = 'varying vec3 vP,vN,vE;varying vec2 vUv;void main(){vUv=uv;vP=position;vN=normalMatrix*normal;vec4 p=modelViewMatrix*vec4(position,1.);vE=p.xyz;gl_Position=projectionMatrix*p;}';
const fire = (body, o = {}) => new THREE.ShaderMaterial({ uniforms: { t: { value: 0 }, a: { value: 0 }, u: { value: 0 }, tone: { value: 0 }, sp: { value: 1 }, ...o.uniforms }, vertexShader: o.vert || VERT, fragmentShader: 'varying vec3 vP,vN,vE;varying vec2 vUv;uniform float t,a,u,sp;' + NOISE + RAMP + body, transparent: true, depthWrite: false, side: THREE.DoubleSide, ...o.m });

export class BreathFX {
  constructor(scene, fx, low) {
    this.fx = fx; this.low = low; this.t = 0; this.scene = scene;
    const add = (g, m, order = 3) => { const x = new THREE.Mesh(g, m); x.visible = false; x.frustumCulled = false; x.renderOrder = order; scene.add(x); return x; };
    const item = (m) => ({ m, t: 0, d: 1, s: 1, p: V(), obj: null });

    // arms of flame winding round a ball of air
    this.shells = [0, 1].map((i) => item(add(new THREE.SphereGeometry(1, 40, 24), fire(`void main(){float y=vP.y,w=t*(7.+3.*sp)+y*2.6;mat2 R=mat2(cos(w),-sin(w),sin(w),cos(w));vec2 q=R*vP.xz;
      float k=fb(vec3(q.x*2.6,y*5.5-t*1.4,q.y*2.6+${i * 7}.));float b=k+.12*(1.-abs(y));float cut=mix(.72,.42,a);float f=smoothstep(cut,cut+.05,b);if(f<.02)discard;gl_FragColor=vec4(ramp((b-cut)*3.1+.16),f*min(1.,a*3.));}`))));
    // seen from inside: the world goes past as fire. Gaps let the sky through
    this.tube = item(add(new THREE.CylinderGeometry(1, 1, 1, 48, 10, true).rotateX(Math.PI / 2), fire(`uniform float gap,run;void main(){float z=vUv.y,th=atan(vP.y,vP.x)+z*2.4*sp+t*1.6*sp;vec2 c=vec2(cos(th),sin(th));
      float k=fb(vec3(c*2.6,z*run-t*9.))*.75+fb(vec3(c*6.,z*run*1.6-t*15.))*.3;float f=smoothstep(gap,gap+.04,k);float e=smoothstep(0.,.1,z)*smoothstep(1.,.86,z);if(f*e<.02)discard;gl_FragColor=vec4(ramp((k-gap)*2.6+.2),f*e*a);}`, { uniforms: { gap: { value: 0.46 }, run: { value: 5 } } })));
    // a head of fire with a long tail. Points along +z
    const pts = []; for (let i = 0; i <= 26; i++) { const k = i / 26, z = 1.15 - k * 6; pts.push(new THREE.Vector2(0.02 + 1.18 * Math.sqrt(c01(k * 5.2)) * (1 - k) ** 0.75, z)); }
    const comet = new THREE.LatheGeometry(pts, 32).rotateX(Math.PI / 2);
    this.comets = [0, 1].map((i) => item(add(comet, fire(`void main(){float k0=clamp((1.15-vP.z)/6.,0.,1.);float th=atan(vP.y,vP.x)+vP.z*.5+t*3.;vec2 c=vec2(cos(th),sin(th));float k=fb(vec3(c*${i ? '3.4' : '2.2'},vP.z*1.1+t*11.));
      float cut=mix(${i ? '.46' : '.3'},.78,k0);float f=smoothstep(cut,cut+.05,k);float rim=pow(1.-abs(dot(normalize(vN),normalize(vE))),1.6);f*=smoothstep(.05,.45,rim+k0*.6);if(f<.02)discard;gl_FragColor=vec4(ramp((k-cut)*2.+.28+.3*(1.-k0)*rim),f*a);}`), 4)));
    // flames standing on the floor
    this.walls = [0, 1].map(() => item(add(new THREE.CylinderGeometry(1.12, 1, 1, 64, 6, true).translate(0, 0.5, 0), fire(`void main(){float y=vUv.y,th=atan(vP.z,vP.x);vec2 c=vec2(cos(th),sin(th));float k=fb(vec3(c*9.,y*1.6-t*3.6))*.7+fb(vec3(c*19.,y*2.6-t*5.5))*.3;
      float cut=.2+y*.62;float f=smoothstep(cut,cut+.045,k);if(f<.02)discard;gl_FragColor=vec4(ramp((k-cut)*1.7+.2),f*a);}`))));
    // a boiling ball of fire. up = it stretches into a column
    this.balls = [0, 1, 2].map((i) => item(add(new THREE.IcosahedronGeometry(1, low ? 12 : 24), fire(`varying float vK;void main(){float r=pow(1.-abs(dot(normalize(vN),normalize(vE))),1.5);float k=vK*1.15-.1+.25*r-u*.55;float hole=smoothstep(u*1.25-.42,u*1.25-.34,vK+.04);if(hole<.02)discard;gl_FragColor=vec4(ramp(k+.18),hole*a);}`, {
      uniforms: { seed: { value: i * 9 } }, vert: 'varying vec3 vP,vN,vE;varying vec2 vUv;varying float vK;uniform float t,u,seed;' + NOISE + 'void main(){vUv=uv;vP=position;float k=fb(position*2.3+vec3(0.,-t*1.1,seed)),q=fb(position*5.+vec3(seed,-t*2.,0.));vK=k*.7+q*.3;vec3 p0=position*(.72+.5*k+.16*q);vN=normalMatrix*normalize(position+(vK-.5)*.6);vec4 p=modelViewMatrix*vec4(p0,1.);vE=p.xyz;gl_Position=projectionMatrix*p;}' }))));

    // the core in his chest: veins of light in a dark lump, then it catches
    this.heart = item(add(new THREE.PlaneGeometry(2, 2), fire(`uniform float hot;void main(){vec2 q=vUv*2.-1.;float r=length(q),w=fb(vec3(q*2.4,t*.9)),body=r+(w-.5)*.42;float v=fb(vec3(q*4.6+w*1.6,t*.7+4.));float vein=smoothstep(.08,.0,abs(v-.5));
      vec3 cold=mix(vec3(.28,.0,.1),vec3(.98,.06,.34),smoothstep(.5,.1,body)+vein*.8);float core=smoothstep(.62,.54,body);float glow=pow(max(0.,1.-r),2.4);
      float fl=fb(vec3(q.x*3.,q.y*2.2-t*3.4,t));float fire=smoothstep(.02,.12,fl*1.25-r*.95-.02)*hot;vec3 col=mix(cold*core+vec3(1.,.08,.3)*glow*.55,ramp(fl*1.3-r*.5+.15),fire);float al=max(core,max(glow*.75,fire));gl_FragColor=vec4(col,al*a);}`, { uniforms: { hot: { value: 0 } } }), 6));

    // clouds with a hole blown through them
    this.hole = item(add(new THREE.PlaneGeometry(2, 2).rotateX(Math.PI / 2), new THREE.ShaderMaterial({ uniforms: { t: { value: 0 }, a: { value: 0 }, u: { value: 0 } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: 'varying vec2 vUv;uniform float t,a,u;' + NOISE + `void main(){vec2 q=vUv*2.-1.;float r=length(q),th=atan(q.y,q.x);float s=r*7.-t*.35;vec2 c=vec2(cos(th+r*1.6),sin(th+r*1.6));float k=fb(vec3(c*2.8,s))*.7+fb(vec3(q*9.,t*.1))*.3;float hole=.06+.24*u;
      float f=smoothstep(.34,.62,k+smoothstep(hole+.24,hole+.02,r)*.34)*smoothstep(hole*.75,hole+.05,r+(k-.5)*.12)*smoothstep(1.,.55,r);vec3 col=mix(vec3(.7,.76,.88),vec3(1.),smoothstep(.45,.75,k));gl_FragColor=vec4(col,f*a);}` }), 1));

    // ---- the square in pieces ----
    const N = this.SN = low ? 10 : 18, sg = new THREE.CylinderGeometry(1, 0.86, 0.2, 5, 1).toNonIndexed(), p = sg.attributes.position, jit = (x, z) => { const s = Math.sin(x * 51.3 + z * 97.1) * 43758.5; return 0.78 + 0.5 * (s - Math.floor(s)); };
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), k = jit(Math.round(Math.atan2(z, x) * 10), 3); p.setXYZ(i, x * k * 1.15, p.getY(i), z * k * 0.9); } sg.computeVertexNormals();
    const col = new Float32Array(p.count * 3), nn = sg.attributes.normal, uv = sg.attributes.uv; for (let i = 0; i < p.count; i++) { const top = nn.getY(i) > 0.8, l = top ? 0.98 : nn.getY(i) < -0.8 ? 0.16 : 0.3 + 0.14 * (p.getY(i) > 0 ? 1 : 0); col.set([l, l * 0.98, l * 1.04], i * 3); uv.setXY(i, p.getX(i) * 0.5 + 0.5, p.getZ(i) * 0.5 + 0.5); } sg.setAttribute('color', new THREE.BufferAttribute(col, 3));
    this.slabM = new THREE.InstancedMesh(sg, new THREE.MeshStandardMaterial({ color: 0x9d9aa2, map: slabMap(), vertexColors: true, roughness: 0.95, flatShading: true }), N); this.slabM.visible = false; this.slabM.frustumCulled = false; this.slabM.castShadow = !low; this.slabM.receiveShadow = true; scene.add(this.slabM);
    this.slab = { t: 0, d: 1, p: V(), list: Array.from({ length: N }, () => ({ p: V(), r: new THREE.Euler(0, 0, 0, 'YXZ'), s: 1, w: 0, o: V() })) };
    this.scar = item(add(new THREE.CircleGeometry(1, 48).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ uniforms: { a: { value: 0 }, t: { value: 0 }, u: { value: 0 } }, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, vertexShader: 'varying vec2 vUv;void main(){vUv=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: 'varying vec2 vUv;uniform float a,t;' + NOISE + 'void main(){float r=length(vUv),th=atan(vUv.y,vUv.x);vec2 c=vec2(cos(th),sin(th));float e=.62+.36*fb(vec3(c*5.,2.));float k=fb(vec3(vUv*8.,1.));float f=smoothstep(e,e-.1,r);float g=smoothstep(.05,.0,abs(fb(vec3(vUv*6.,5.))-.5))*smoothstep(.75,.2,r);gl_FragColor=vec4(mix(vec3(.035,.03,.045)+k*.05,vec3(1.,.28,.03),g*a*a*.9),f*min(1.,a*1.6)*.94);}' }), 0));

    // ---- the redraw ----
    this.grading = { mode: 0, k: 0, to: 0, rate: 9, seed: 0, p: 0, v: new THREE.Vector2(), hold: 0 }; this.tex = null;
    this.post = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: { tex: { value: null }, res: { value: new THREE.Vector2(1, 1) }, mode: { value: 0 }, k: { value: 0 }, t: { value: 0 }, sd: { value: 0 }, p: { value: 0 }, asp: { value: 1 }, ctr: { value: new THREE.Vector2(0.5, 0.5) } }, depthTest: false, depthWrite: false, toneMapped: false,
      vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: POST }));
    this.post.frustumCulled = false; this.postS = new THREE.Scene(); this.postS.add(this.post); this.postC = new THREE.Camera(); this.sz = new THREE.Vector2();
    this.M = new THREE.Matrix4(); this.Q = new THREE.Quaternion(); this.S = V(); this.X = V(); this.Y = V();
  }

  _on(o, p, s, dur, tone = 0) { if (p) { o.p.copy(p); o.m.position.copy(p); } o.s = s; o.t = o.d = dur; o.obj = null; const U = o.m.material.uniforms; if (U.tone) U.tone.value = tone; return o; }
  _idle(l) { return l.reduce((a, b) => (b.t < a.t ? b : a)); }
  // winds up around someone and bursts outward. obj = it follows this
  shell(p, r, dur, tone = 0, obj = null) { const o = this._on(this._idle(this.shells), p, r, dur, tone); o.obj = obj; o.m.material.uniforms.sp.value = rnd(0.8, 1.3); return o; }
  // stays until you stop calling it: a tunnel from a to b
  tunnel(a, b, r, al = 1, tone = 0, gap = 0.46, spin = 1) { const o = this.tube; this._on(o, null, 1, 0.09, tone); o.live = al; o.m.position.copy(a).lerp(b, 0.5); o.m.lookAt(b); const L = a.distanceTo(b); o.m.scale.set(r, r, L); const U = o.m.material.uniforms; U.gap.value = gap; U.run.value = L / r * 0.55; U.sp.value = spin; }
  // also while you keep calling it: fire wrapped around something flying along dir
  comet(p, dir, s, len = 1, al = 1, tone = 0) { for (const o of this.comets) { this._on(o, p, 1, 0.07, tone); o.live = al; o.m.lookAt(this.X.copy(p).add(dir)); } this.comets[0].m.scale.set(s, s, s * len); this.comets[1].m.scale.set(s * 1.35, s * 1.35, s * len * 1.12); }
  wall(p, r, h, dur, tone = 0) { const o = this._on(this._idle(this.walls), p, r, dur, tone); o.h = h; o.m.position.y = this.fx.ground(p.x, p.z) - 0.1; return o; }
  ball(p, r, dur, tone = 0, up = 1) { const o = this._on(this._idle(this.balls), p, r, dur, tone); o.up = up; o.m.rotation.y = Math.random() * 6; return o; }
  // the core. pos = where, s = size, hot 0..1 = how much of it is burning
  core(p, s, hot, al = 1) { const o = this.heart; this._on(o, p, s, 0.07); o.live = al; o.m.material.uniforms.hot.value = hot; }
  clouds(p, r, dur) { this._on(this.hole, p, r, dur); }
  // p = centre, r = how far out the first ring of pieces stands
  breakFloor(p, r, dur, keep = null) {
    const w = this.slab, g = this.fx.ground; w.t = 0; w.d = dur; w.on = true; this.slabM.visible = true;
    w.list.forEach((d, i) => { const in1 = i < w.list.length * 0.4, n = in1 ? Math.round(w.list.length * 0.4) : w.list.length - Math.round(w.list.length * 0.4), a = (in1 ? i : i + 0.5) / n * TAU + rnd(-0.14, 0.14), q = r * (in1 ? rnd(0.95, 1.2) : rnd(1.9, 2.35)); d.p.set(p.x + Math.sin(a) * q, 0, p.z + Math.cos(a) * q); d.p.y = g(d.p.x, d.p.z); d.r.set(in1 ? rnd(0.3, 0.62) : rnd(0.14, 0.38), a, rnd(-0.28, 0.28)); d.s = r * (in1 ? rnd(0.5, 0.66) : rnd(0.62, 0.95)); d.w = q / r * 0.05;
      if (keep && Math.hypot(d.p.x - keep.x, d.p.z - keep.z) < d.s * 1.3) d.s = 0; });
    this._on(this.scar, p, r * 2.1, dur); this.scar.m.position.y = g(p.x, p.z) + 0.14;
  }
  // mode: 1 grey 2 on fire 3 red ink 4 pen lines 5 ink wash 6 red horizon 7 rings 8 sparkles. Eases to `to`; snap = right away
  grade(mode, to = 1, rate = 9, o = {}) { const g = this.grading; if (mode && mode !== g.mode) { g.mode = mode; g.k = 0; g.seed = Math.random() * 40; } g.to = to; g.rate = rate; if (o.snap) g.k = to; if (o.p !== undefined) g.p = o.p; if (o.at) g.v.copy(o.at); if (o.seed !== undefined) g.seed = o.seed; g.hold = o.hold === undefined ? 0 : o.hold; }
  stop() { for (const l of [this.shells, this.walls, this.balls, this.comets, [this.tube, this.heart, this.hole]]) for (const o of l) o.t = Math.min(o.t, 0.12); this.grade(0, 0, 9); if (this.slab.on) this.slab.t = Math.max(this.slab.t, this.slab.d - 1); }

  update(dt, cam) {
    this.t += dt; const T = this.t;
    const run = (o, f) => { if (!(o.t > 0)) { if (o.m.visible) o.m.visible = false; return; } o.t -= dt; const u = 1 - c01(o.t / o.d), U = o.m.material.uniforms; o.m.visible = true; U.t.value = T; U.u.value = u; f(u, U); };
    for (const o of this.shells) run(o, (u, U) => { if (o.obj) o.obj.getWorldPosition(o.m.position); o.m.scale.setScalar(o.s * (0.3 + 0.7 * out(Math.min(1, u * 1.6)))); o.m.scale.y *= 0.86; U.a.value = Math.min(1, u * 5) * Math.min(1, (1 - u) * 3); });
    run(this.tube, (u, U) => { U.a.value = o01(this.tube) * this.tube.live; });
    for (const o of this.comets) run(o, (u, U) => { U.a.value = o01(o) * o.live; });
    for (const o of this.walls) run(o, (u, U) => { const w = o.s * (0.45 + 0.6 * out(Math.min(1, u * 2))); o.m.scale.set(w, o.h * Math.min(1, u * 7) * (1 - u * 0.45), w); U.a.value = Math.min(1, (1 - u) * 2.4); });
    for (const o of this.balls) run(o, (u, U) => { const k = o.s * (0.25 + 0.8 * out(Math.min(1, u * 1.9))); o.m.scale.set(k, k * (1 + (o.up - 1) * out(u)), k); o.m.position.y = o.p.y + (o.up - 1) * o.s * 0.5 * out(u); U.a.value = Math.min(1, (1 - u) * 3); });
    run(this.heart, (u, U) => { const o = this.heart; o.m.quaternion.copy(cam.quaternion); o.m.scale.setScalar(o.s); U.a.value = o01(o) * o.live; });
    run(this.hole, (u, U) => { const o = this.hole; o.m.scale.setScalar(o.s); U.u.value = out(Math.min(1, u * 1.8)); U.a.value = Math.min(1, u * 8) * Math.min(1, (1 - u) * 3); });
    run(this.scar, (u, U) => { const o = this.scar; o.m.scale.setScalar(o.s * Math.min(1, 0.6 + u * 6)); U.a.value = Math.min(1, (1 - u) * 3); });
    const w = this.slab; if (w.on) {
      w.t += dt; const sink = c01((w.t - w.d + 1.4) / 1.4) ** 2, { M, Q, S, X } = this; w.list.forEach((d, i) => { if (d.s && this.fx.blocks && this.fx.blocks(d.p, d.s * 0.9)) d.s = 0; const e = c01((w.t - d.w) / 0.2), up = 1 + 2.7 * (e - 1) ** 3 + 1.7 * (e - 1) ** 2; M.compose(X.set(d.p.x, d.p.y - d.s * (0.12 + 0.9 * (1 - up) + sink * 1.3), d.p.z), Q.setFromEuler(d.r), S.set(d.s, d.s, d.s).multiplyScalar(Math.max(0.001, d.s ? Math.min(1, up) : 0))); this.slabM.setMatrixAt(i, M); });
      this.slabM.instanceMatrix.needsUpdate = true; if (w.t > w.d) { w.on = false; this.slabM.visible = false; }
    }
  }
  // call right after the scene is drawn
  draw(renderer, real) {
    const g = this.grading; if (g.hold > 0 && (g.hold -= real) <= 0) g.to = 0; g.k += (g.to - g.k) * (1 - Math.exp(-real * g.rate)); if (g.to === 0 && g.k < 0.02) { g.k = 0; g.mode = 0; } if (!g.mode || g.k <= 0) return;
    this.copy(renderer); const U = this.post.material.uniforms; U.mode.value = g.mode; U.k.value = g.k; U.t.value = this.t; U.sd.value = g.seed; U.p.value = g.p; U.ctr.value.copy(g.v);
    const ac = renderer.autoClear; renderer.autoClear = false; renderer.render(this.postS, this.postC); renderer.autoClear = ac;
  }
  copy(renderer) {
    const z = renderer.getDrawingBufferSize(this.sz); if (!this.tex || this.tex.image.width !== z.x || this.tex.image.height !== z.y) { if (this.tex) this.tex.dispose(); this.tex = new THREE.FramebufferTexture(z.x, z.y); this.tex.minFilter = this.tex.magFilter = THREE.LinearFilter; const U = this.post.material.uniforms; U.tex.value = this.tex; U.res.value.copy(z); U.asp.value = z.x / z.y; }
    renderer.copyFramebufferToTexture(this.X.set(0, 0, 0), this.tex);
  }
  // get the expensive first use out of the way while loading
  warm(renderer) { const g = this.grading; g.mode = 5; g.k = g.to = 0.001; this.draw(renderer, 0); g.mode = 0; g.k = g.to = 0; }
}
const o01 = (o) => c01(o.t / o.d * 3);

const POST = `varying vec2 vUv;uniform sampler2D tex;uniform vec2 res,ctr;uniform int mode;uniform float k,t,sd,p,asp;
float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
float fb(vec2 p){return n(p)*.55+n(p*2.1+3.)*.3+n(p*4.3+8.)*.15;}
float L(vec2 q){return dot(texture2D(tex,q).rgb,vec3(.3,.59,.11));}
float edge(vec2 q,float w){vec2 e=vec2(w)/res.y*vec2(1./asp,1.);float a=L(q+e*vec2(-1,-1)),b=L(q+e*vec2(0,-1)),c=L(q+e*vec2(1,-1)),d=L(q+e*vec2(-1,0)),f=L(q+e*vec2(1,0)),g=L(q+e*vec2(-1,1)),i=L(q+e*vec2(0,1)),j=L(q+e*vec2(1,1));return length(vec2(c+2.*f+j-a-2.*d-g,g+2.*i+j-a-2.*b-c));}
// ink thrown at the page: round blots with spikes and drops around them
float blots(vec2 q,float s,float amt){float o=0.;vec2 g=floor(q*s);for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 c=g+vec2(x,y);float r0=h(c+sd);if(r0>amt)continue;vec2 d=q*s-c-.5-(vec2(h(c+sd+1.7),h(c+sd+5.1))-.5)*.7;float r=length(d),th=atan(d.y,d.x),R=.12+.3*h(c+sd+9.);R*=.72+.55*pow(n(vec2(th*3.2+c.x*3.,c.y+sd)),2.);o=max(o,smoothstep(R,R-.05,r));}return o;}
float star4(vec2 d,float s){d/=s;float a=abs(d.x),b=abs(d.y);return smoothstep(1.,.0,(pow(a,.5)+pow(b,.5)))*1.6+smoothstep(.16,.0,length(d));}
// the stack of purple rings, the far halves first so the light can stand inside them
vec3 rings(vec3 o,vec2 d,float fl,bool front){for(int i=0;i<4;i++){float f=float(i),u=clamp((p-.2-f*.12)/.2,0.,1.);if(u<=0.)continue;vec2 e=vec2(d.x,(d.y-.1-f*.15)/fl);if((e.y<0.)!=front)continue;float R=(.34-.055*f)*(1.6-.6*u),th=atan(e.y,e.x),w=.05+.02*sin(th*3.+t*9.+f);
vec3 c=mix(vec3(.3,.05,.75),vec3(.72,.42,1.),step(0.,sin(th*2.-t*12.+f*2.)));o=mix(o,front?c:c*.65,smoothstep(w,w-.012,abs(length(e)-R)));}return o;}
void main(){vec2 q=vUv;vec3 s=texture2D(tex,q).rgb,o=s;float l=dot(s,vec3(.3,.59,.11));vec2 c=(q-.5)*vec2(asp,1.);float vg=length(c);
if(mode==1){                                   // the colour drains out of everything but the fire
  float hot=smoothstep(.16,.42,s.r-max(s.g*1.05,s.b*1.25))*smoothstep(.45,.75,s.r);vec3 g=vec3(pow(l,1.25)*.7)*vec3(.94,.95,1.05)*(1.-.75*smoothstep(.3,1.05,vg));o=mix(g,s,hot);
}else if(mode==2){                             // the whole sky is burning
  float m=clamp(l*1.05+.1*fb(vec2(q.x*5.,q.y*4.-t*.8)),0.,1.);vec3 a=vec3(.2,.02,.02),b=vec3(.88,.2,.03),d=vec3(1.,.55,.08),e=vec3(1.,.86,.36);o=mix(a,b,smoothstep(.06,.34,m));o=mix(o,d,smoothstep(.3,.62,m));o=mix(o,e,smoothstep(.62,.95,m));o=mix(o,s,.12);
}else if(mode==3){                             // one frame in red ink
  vec2 w=q+(vec2(fb(q*18.+sd),fb(q*18.+sd+9.))-.5)*.008;float g=L(w),e=edge(w,2.2);float sw=fb(vec2(dot(c,vec2(.8,.6))*3.+sd,dot(c,vec2(-.6,.8))*34.));float m=g+(sw-.5)*.5;o=mix(vec3(.2,.0,.0),vec3(.95,.12,.03),smoothstep(.26,.3,m));o=mix(o,vec3(1.,.36,.12),smoothstep(.55,.58,m));o=mix(o,vec3(1.,.95,.9),smoothstep(.72,.75,m));o=mix(o,vec3(.1,.0,.0),smoothstep(.34,.5,e));
}else if(mode==4){                             // pen lines. p = 0 black on white, 1 white on black, 2 rust on black
  vec2 w=q+(vec2(n(q*30.+sd),n(q*30.+sd+9.))-.5)*.006;float e=min(edge(w,2.2),edge(w,5.5)*.8);float ln=smoothstep(.24,.4,e);float fill=smoothstep(.17,.13,L(w));float sc=step(.87,n(vec2(dot(c,vec2(.7,.7))*8.,dot(c,vec2(-.7,.7))*90.)+sd))*smoothstep(.25,.7,vg);
  float ink=max(ln,fill*step(p,.5));ink=max(ink,sc*.8);o=p<.5?vec3(1.-ink):p<1.5?vec3(ink):mix(vec3(.02,.0,.0),mix(vec3(.5,.14,.05),vec3(1.,.93,.86),smoothstep(.3,.9,e)),max(ln,blots(c+3.,9.,.2)*.5));
}else if(mode==5){                             // ink wash on paper. p = how much of the picture has soaked in
  vec2 w=q+(vec2(fb(q*7.+sd),fb(q*7.+sd+5.))-.5)*.03;float g=L(w),e=edge(w,3.),e2=edge(q,1.6);float pap=.93+.06*n(q*vec2(asp,1.)*220.)-.07*fb(q*5.+sd);vec3 paper=vec3(1.,.965,.92)*pap;float gr=fb(q*vec2(asp,1.)*26.+sd);
  float m=g+(gr-.5)*.3;vec3 ink=mix(paper,vec3(.74,.43,.32),smoothstep(.74,.62,m));ink=mix(ink,vec3(.46,.17,.1),smoothstep(.5,.4,m));ink=mix(ink,vec3(.13,.035,.02),smoothstep(.27,.2,m));ink=mix(ink,vec3(.07,.01,.01),smoothstep(.2,.42,max(e,e2*.9)));
  float soak=smoothstep(p*1.5-.25,p*1.5-.5,vg+(fb(c*4.+sd)-.5)*.7);o=mix(paper,ink,soak);float b=max(blots(c,2.6,.3*k),blots(c+7.,8.,.2));o=mix(o,vec3(.12,.02,.012),b*.95*smoothstep(.1,.5,vg+.1));o*=1.-.35*smoothstep(.55,1.05,vg);
}else if(mode==6){                             // nothing left but a red line where the ground should be
  float y=c.y-.06-c.x*.07,w=.006+.01*fb(vec2(c.x*9.-t*3.,t*2.));float ln=smoothstep(w,0.,abs(y)),gl=exp(-abs(y)*9.)*(.45+.55*fb(vec2(c.x*5.-t*6.,2.)));vec3 g=vec3(.62,.03,.01)*gl*(y<0.?1.:.35)+vec3(1.,.3,.12)*ln;float sp=step(.988,h(floor(vec2(c.x*60.-t*30.,c.y*90.))+sd))*smoothstep(.3,.0,abs(y));o=g*p+vec3(1.,.35,.1)*sp*p;
}else if(mode==7){                             // rings stacking up out of the dark. p = how far along
  vec2 d=(q-ctr)*vec2(asp,1.);o=vec3(0.);float fl=.23;
  {vec2 e=vec2(d.x,d.y/fl);float r=length(e),th=atan(e.y,e.x),R=.4*smoothstep(0.,.28,p);float pet=abs(fract(th*8./6.2832+.5*step(.55,r/max(R,.01)))-.5)*2.;vec3 disc=mix(vec3(.72,.03,.0),vec3(1.,.42,.03),step(.35+.3*r/max(R,.01),pet));disc=mix(disc,vec3(1.,.8,.3),smoothstep(.34,.3,r/max(R,.01)));o=mix(o,disc,step(r,R));o=mix(o,vec3(.05,.0,.0),smoothstep(.02,.0,abs(r-R*.7))*step(r,R));}
  o=rings(o,d,fl,false);o=mix(o,vec3(1.,.97,1.),smoothstep(.04+.014*n(vec2(d.y*18.-t*30.,1.)),.024,abs(d.x))*step(-.012,d.y)*step(d.y,smoothstep(.35,.75,p)*1.2));o=rings(o,d,fl,true);
}else if(mode==8){                             // light catching in the dark
  float v=0.;for(int i=0;i<7;i++){float f=float(i),b=clamp((p-f*.1)/.16,0.,1.);if(b<=0.)continue;vec2 z=(vec2(h(vec2(f,sd)),h(vec2(sd,f+3.)))-.5)*vec2(asp*.8,.75);v+=star4(c-z,(.16+.34*h(vec2(f+2.,sd)))*b*(1.-.35*clamp((p-f*.1-.3)/.4,0.,1.)));}o=vec3(min(1.,v));
}
gl_FragColor=vec4(mode>=3?mix(s,o,step(.5,k)):mix(s,o,k),1.);}`;

// paving: the same pale stone as the square, with its joints
function slabMap() {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#e9e7ec'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 900; i++) { const l = 190 + Math.random() * 60 | 0; g.fillStyle = `rgba(${l},${l},${l + 4},.3)`; g.beginPath(); g.ellipse(Math.random() * 256, Math.random() * 256, rnd(0.6, 5), rnd(0.5, 3), Math.random() * 3, 0, TAU); g.fill(); }
  g.strokeStyle = 'rgba(70,66,78,.55)'; g.lineWidth = 2; for (const k of [64, 150, 214]) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k + 6, 256); g.moveTo(0, k - 20); g.lineTo(256, k - 12); g.stroke(); }
  g.strokeStyle = 'rgba(40,36,46,.7)'; for (let i = 0; i < 6; i++) { let x = Math.random() * 256, y = Math.random() * 256, a = Math.random() * 6; g.lineWidth = rnd(1, 2.6); g.beginPath(); g.moveTo(x, y); for (let j = 0; j < 9; j++) { a += rnd(-0.7, 0.7); x += Math.cos(a) * 14; y += Math.sin(a) * 14; g.lineTo(x, y); } g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
