// Effects for Dragon Slayer's moves and his awakening: spinning rings, the dive beam, the ground blast,
// the giant kick streak, the whirlwind, the dragon spirit and the awakened flames.
// Same rule as fx.mjs: a fixed number of each, reused, nothing stacks up.
import * as THREE from '/vendor/three/three.module.min.js';
import { mergeGeometries } from '/vendor/three/addons/utils/BufferGeometryUtils.js';
import { crescent } from './fx-big.mjs?v=11';
import { SpinFX } from './fx-spin.mjs?v=1';

const outCubic = (v) => 1 - (1 - v) ** 3, c01 = (v) => v < 0 ? 0 : v > 1 ? 1 : v;
const VERT = 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
const NOISE = `float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}`;
const shader = (frag, uniforms, o = {}) => new THREE.ShaderMaterial({ uniforms: { t: { value: 0 }, a: { value: 0 }, c: { value: new THREE.Color(0x9b6bff) }, ...uniforms }, vertexShader: VERT, fragmentShader: 'varying vec2 vUv;uniform float t,a;uniform vec3 c;' + NOISE + frag, transparent: true, depthWrite: false, side: THREE.DoubleSide, ...o });
const ADD = { blending: THREE.AdditiveBlending };

const GALC = new THREE.Color(0x9a6bff);      // Galaxy Garoku's fire
export class MoveFX {
  constructor(scene, fx, low) {
    this.low = low; this.spin = new SpinFX(scene, low);
    this.fx = fx; this.scene = scene; this.t = 0; this.v = new THREE.Vector3();
    const mesh = (geo, mat) => { const m = new THREE.Mesh(geo, mat); m.visible = false; m.frustumCulled = false; scene.add(m); return m; };

    // purple and white rings whipping around someone who is spinning
    const arcs = (list) => mergeGeometries(list.map(([r, w, span, y, a, tilt]) => crescent(r, w, span, 0.5, 30).rotateX(tilt).rotateY(a).translate(0, y, 0)));
    const purple = arcs([[2.9, 0.5, 4.6, -1.6, 0, 0.16], [3.3, 0.38, 3.6, -0.2, 2.4, -0.14], [2.6, 0.42, 4, 1, 4.4, 0.1]]);
    const white = arcs([[3.9, 0.26, 4.4, -2, 1, -0.12], [4.5, 0.18, 3.4, -0.9, 3.6, 0.18], [3.5, 0.2, 4.2, 0.7, 5.4, -0.1], [4.9, 0.14, 2.6, 0.2, 0.4, 0.1]]);
    const g = this.coilG = new THREE.Group(); g.visible = false; scene.add(g);
    const line = (geo, color, k, solid) => { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, transparent: true, depthWrite: false, side: THREE.DoubleSide, opacity: 0, ...(solid ? {} : ADD) })); m.k = k; m.frustumCulled = false; g.add(m); return m; };
    this.coilM = [line(purple, 0x8427ff, 0.95, true), line(white, 0xffffff, 0.55), line(purple.clone().scale(0.93, 1, 0.93), 0xf0deff, 0.75)]; this.coilT = 0; this.coilD = 1;

    // streak of energy standing above someone falling, plus the dark cone around it
    this.beamM = mesh(mergeGeometries([new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0), new THREE.PlaneGeometry(1, 1).rotateY(Math.PI / 2).translate(0, 0.5, 0)]), shader(`
      void main(){float x=abs(vUv.x-.5)*2.,y=vUv.y;float w=mix(1.,.5,y)*(.72+.28*n(vec2(vUv.x*5.,y*7.+t*9.)));
      float b=smoothstep(w,w*.35,x),k=smoothstep(w*.5,0.,x);gl_FragColor=vec4((c*1.15*b+vec3(.9,.75,1.)*k*.8)*pow(1.-y,.6)*a,1.);}`, {}, ADD));
    this.beamT = 0;
    this.coneM = mesh(new THREE.CylinderGeometry(1, 0.26, 1, 26, 1, true).translate(0, 0.5, 0), shader(`
      void main(){float s=h(vec2(floor(vUv.x*64.),3.)),e=step(.3,s)*smoothstep(.5,.2,abs(fract(vUv.x*64.)-.5));
      float l=smoothstep(s*.55+.45,.0,vUv.y*.9)*smoothstep(0.,.1,vUv.y);gl_FragColor=vec4(vec3(.03,.02,.05),min(1.,e*l*1.8)*a);}`));

    // white blast that rips along the ground when he takes off
    this.blastM = mesh(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), shader(`
      void main(){vec2 q=vUv*2.-1.;float r=length(q),th=atan(q.y,q.x);
      float f1=pow(1.-abs(n(vec2(th*5.1+r*3.,r*5.-t*3.))*2.-1.),9.),f2=pow(1.-abs(n(vec2(th*9.5-r*5.,r*8.+t*2.))*2.-1.),10.);
      float sp=pow(n(vec2(th*15.9,1.)),3.)*2.2,ed=smoothstep(.35+sp*.6,.1,r);
      float ring=smoothstep(.07,0.,abs(r-.45-.1*n(vec2(th*3.,t))));
      gl_FragColor=vec4(c,clamp((f1+f2+ring*.8+ed*.35)*smoothstep(1.,.55,r),0.,1.)*a);}`, { c: { value: new THREE.Color(0xffffff) } }));
    this.domeM = mesh(new THREE.TorusGeometry(1, 0.035, 5, 48), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthWrite: false, opacity: 0, ...ADD }));
    this.blastT = 0;

    // flat white wall of air rolling out from a big hit
    this.shocks = [0, 1].map(() => ({ t: 0, d: 1, r: 1, m: mesh(new THREE.RingGeometry(0.02, 1, 72, 1).rotateX(-Math.PI / 2), shader(`
      uniform float u;void main(){vec2 q=vUv*2.-1.;float r=length(q),th=atan(q.y,q.x);float i=mix(.15,.82,u);
      float b=smoothstep(i,i+.1,r)*smoothstep(1.,.93,r);b*=.65+.35*n(vec2(th*6.,r*9.));gl_FragColor=vec4(c,b*a);}`, { u: { value: 0 }, c: { value: new THREE.Color(0xffffff) } })) }));

    // the huge purple streak a finishing kick leaves in the air
    const fan = mergeGeometries([crescent(1, 0.85, 3.5, 0.12, 36), crescent(0.72, 0.5, 3, -0.1, 30).rotateY(0.25), crescent(1.22, 0.34, 2.7, 0.3, 30).rotateY(-0.2)]);
    this.slashes = [0, 1, 2].map(() => ({ t: 0, d: 0.3, s: 1, m: mesh(fan, shader(`
      uniform float u;void main(){float head=smoothstep(u*1.5,u*1.5-.16,vUv.x),tail=smoothstep(u*1.5-1.05,u*1.5-.35,vUv.x);
      float s=n(vec2(vUv.y*17.,vUv.x*1.6)),l=smoothstep(.4,.75,s),w=smoothstep(.66,.86,s);
      float k=head*tail*smoothstep(0.,.25,vUv.y)*smoothstep(1.,.8,vUv.y);gl_FragColor=vec4((c*(.35+l)+vec3(1.,.86,1.)*w*.9)*k*a,1.);}`, { u: { value: 0 } }, ADD)) }));

    // whirlwind of white blades, best from above
    const funnel = new THREE.RingGeometry(0.08, 1, 72, 8); funnel.rotateX(-Math.PI / 2);
    const fp = funnel.attributes.position; for (let i = 0; i < fp.count; i++) { const r = Math.hypot(fp.getX(i), fp.getZ(i)); fp.setY(i, r * r * 0.42); }
    this.galeM = [0, 1].map((k) => mesh(funnel, shader(`
      uniform float dirn;void main(){vec2 q=vUv*2.-1.;float r=length(q),th=atan(q.y,q.x);
      float arm=th*${k ? '5.' : '8.'}+log(r+.05)*${k ? '4.2' : '5.4'}+t*${k ? '13.' : '20.'};float b=pow(.5+.5*sin(arm),${k ? '1.5' : '2.1'});
      float str=.5+.7*n(vec2(arm*1.6,r*3.))*n(vec2(r*26.,arm));float f=(b*str+.1*n(vec2(arm*3.,r*8.)))*1.25*smoothstep(1.,.5,r)*smoothstep(.07,.2,r);
      gl_FragColor=vec4(mix(c,vec3(1.),smoothstep(.25,.8,f)),min(1.,f*1.9)*a);}`, { dirn: { value: 1 }, c: { value: new THREE.Color(0xe9e6f2) } })));
    this.galeT = 0;

    // Dragon Slayer's dragon
    const tex = new THREE.TextureLoader().load('/Img/battleground/dragon-slayer.png'); tex.colorSpace = THREE.SRGBColorSpace;
    const mirror = tex.clone(); mirror.wrapS = THREE.RepeatWrapping; mirror.repeat.x = -1; mirror.offset.x = 1;
    this.dragonTex = [tex, mirror];
    this.spirits = [0, 1].map(() => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, opacity: 0 })); s.visible = false; scene.add(s); return { s, t: 0, d: 1, a: new THREE.Vector3(), b: new THREE.Vector3(), s0: 1, s1: 1, n: 0 }; });

    // awakened: flames all over the body
    this.flameM = mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ uniforms: { t: { value: 0 }, a: { value: 0 }, c: { value: new THREE.Color(0x8a3dff) } }, transparent: true, depthWrite: false, ...ADD,
      vertexShader: 'varying vec2 vUv;void main(){vUv=uv;vec4 p=modelViewMatrix*vec4(0.,0.,0.,1.);p.xy+=vec2(position.x*8.6,(position.y+.1)*10.5);p.z-=.9;gl_Position=projectionMatrix*p;}',
      fragmentShader: 'varying vec2 vUv;uniform float t,a;uniform vec3 c;' + NOISE + `void main(){vec2 q=vUv-vec2(.5,.4);float up=max(q.y+.2,0.);
      q.x+=(n(vec2(q.x*6.,q.y*5.-t*4.5))-.5)*.34*up*1.6;float r=length(q*vec2(1.75+up*1.5,q.y>0.?.92:1.25));
      float nn=n(q*vec2(11.,7.)-vec2(0.,t*6.))*.6+n(q*vec2(22.,13.)-vec2(0.,t*9.))*.4;float f=smoothstep(.43,.12,r+(nn-.5)*.36)*smoothstep(1.,.72,vUv.y)*smoothstep(0.,.12,min(vUv.x,1.-vUv.x));
      float rim=f*(1.-f)*4.;gl_FragColor=vec4((c*(f*.42+rim*.62)+mix(c,vec3(1.,.92,.75+.25*c.b),.7)*pow(rim,4.)*.3)*a,1.);}` }));
    // and painted tongues of fire licking off his hands, feet and shoulders. x y z size / seed layer tall alpha
    const FN = this.FN = this.low ? 7 : 14, SETS = this.SETS = this.low ? 2 : 4, ALL = FN * SETS, qd = new THREE.PlaneGeometry(1, 1), fg = new THREE.InstancedBufferGeometry(); fg.index = qd.index; fg.setAttribute('position', qd.attributes.position); fg.setAttribute('uv', qd.attributes.uv); fg.instanceCount = FN; this.wild = new Set();
    this.tA = new THREE.InstancedBufferAttribute(new Float32Array(ALL * 4), 4); this.tA.setUsage(THREE.DynamicDrawUsage); fg.setAttribute('iA', this.tA); const tB = new Float32Array(ALL * 4);
    // [joint, size, layer: + in front, - behind]
    this.tongues = [['R', 3.1, 0.8], ['L', 3.1, 0.8], ['S', 4.4, -0.9], ['fR', 2.5, 0.5], ['fL', 2.5, 0.5], ['sR', 3.4, -0.7], ['sL', 3.4, -0.7], ['R', 2.2, -0.5], ['L', 2.2, -0.5], ['fR', 3.2, -0.6], ['fL', 3.2, -0.6], ['S', 3.2, -1], ['sR', 2.2, 0.5], ['sL', 2.2, 0.5]].slice(0, FN);
    for (let k = 0; k < SETS; k++) this.tongues.forEach((q, i) => tB.set([i * 3.7 + 1 + k * 11, q[2], 1.5 + (i % 3) * 0.25, q[2] > 0 ? 0.8 : 1], (k * FN + i) * 4)); fg.setAttribute('iB', new THREE.InstancedBufferAttribute(tB, 4)); this.tC = new THREE.InstancedBufferAttribute(new Float32Array(ALL * 3), 3); this.tC.setUsage(THREE.DynamicDrawUsage); fg.setAttribute('iC', this.tC);
    this.tongueM = mesh(fg, new THREE.ShaderMaterial({ uniforms: { t: this.flameM.material.uniforms.t, a: { value: 1 } }, transparent: true, depthWrite: false,
      vertexShader: 'attribute vec4 iA,iB;attribute vec3 iC;varying vec2 vUv;varying vec4 vB;varying vec3 c;void main(){vUv=uv;vB=iB;c=iC;vec4 p=viewMatrix*vec4(iA.xyz,1.);p.xy+=vec2(position.x*iA.w,(position.y+.26)*iA.w*iB.z);p.z+=iB.y;gl_Position=projectionMatrix*p;}',
      fragmentShader: 'varying vec2 vUv;varying vec4 vB;varying vec3 c;uniform float t,a;' + NOISE + `void main(){float y=vUv.y,x=vUv.x-.5,s=vB.x;
      x+=(n(vec2(s+y*2.6,s-t*2.6))-.5)*.5*y+(n(vec2(s*3.+x*5.,y*5.-t*6.))-.5)*.22*(y+.15);
      float w=.34*smoothstep(0.,.22,y)*pow(max(0.,1.-y),.75),e=abs(x)+(n(vec2(x*9.+s,y*6.-t*7.))-.5)*.16*(y+.3);
      float f=smoothstep(w,w-.07,e)*smoothstep(0.,.12,y)*smoothstep(1.,.86,y),k=smoothstep(w*.78,w*.3,e+y*.1),k2=smoothstep(w*.42,w*.08,e+y*.18);if(f<.02)discard;
      vec3 col=mix(c*.62,c,smoothstep(.0,.5,y));col=mix(col,mix(c,vec3(1.,.9,.6+.4*c.b),.55),k);col=mix(col,mix(c,vec3(1.,.97,.85+.15*c.b),.85),k2);gl_FragColor=vec4(col,f*(.5+.4*k)*a*vB.w);}` }));
    this.tongueM.frustumCulled = false; this.tv = new THREE.Vector3();
    this.flameObj = null; this.flameA = 0;
  }

  coil(obj, dur, size = 1) { this.coilObj = obj; this.coilT = this.coilD = dur; this.coilS = size; this.coilG.visible = true; }
  // len units of light above obj for dur seconds. dark = also draw the black cone
  beam(obj, dur, len = 18, dark = true, wide = 2.4) { this.beamObj = obj; this.beamT = this.beamD = dur; this.beamL = len; this.beamW = wide; this.beamDark = dark; }
  blast(p, r = 11, color = 0xffffff) { const y = this.fx.ground(p.x, p.z); this.blastM.position.set(p.x, y + 0.16, p.z); this.domeM.position.set(p.x, y + 2.4, p.z); this.blastR = r; this.blastT = 0.5; this.blastM.material.uniforms.c.value.setHex(color); this.blastM.rotation.y = Math.random() * 6; }
  shock(p, r = 24, dur = 0.5, color = 0xffffff) { const s = this.shocks.reduce((o, x) => (x.t < o.t ? x : o)); s.t = s.d = dur; s.r = r; s.m.position.set(p.x, this.fx.ground(p.x, p.z) + 0.25, p.z); s.m.material.uniforms.c.value.setHex(color); }
  // tilt: 0 = flat sweep, PI/2 = straight up and down
  slash(p, yaw, size = 6, tilt = 0, dur = 0.3, color = 0x9a3dff) { const s = this.slashes.reduce((o, x) => (x.t < o.t ? x : o)); s.t = s.d = dur; s.s = size; s.m.position.copy(p); s.m.rotation.set(0, yaw - Math.PI / 2, tilt, 'YXZ'); s.m.material.uniforms.c.value.setHex(color); }
  gale(obj, dur, r = 15, color = 0xe9e6f2) { this.galeObj = obj; this.galeT = this.galeD = dur; this.galeR = r; for (const m of this.galeM) m.material.uniforms.c.value.setHex(color); }
  // the dragon flies from a to b. right = it faces the right side of the screen
  spirit(a, b, dur, s0, s1, right = false) { const o = this.spirits[this.spirits[0].t > 0 ? 1 : 0]; o.t = o.d = dur; o.a.copy(a); o.b.copy(b); o.s0 = s0; o.s1 = s1; o.s.material.map = this.dragonTex[right ? 1 : 0]; }
  _tongues(T) {
    let n = 0; const v = this.tv, put = (f, k) => {
      if (n >= this.SETS) return; const J = { R: f.hand.R, L: f.hand.L, S: f.spin, fR: f.j.legR, fL: f.j.legL, sR: f.j.armR, sL: f.j.armL }, leg = -f.dims.legTop * 0.82, at = n++ * this.FN, c = f.gal ? GALC : f.auraC;
      this.tongues.forEach((q, i) => { const o = J[q[0]]; v.set(0, q[0][0] === 'f' ? leg : 0, 0).applyMatrix4(o.matrixWorld); this.tA.setXYZW(at + i, v.x, v.y, v.z, k * q[1] * (0.9 + 0.14 * Math.sin(T * 9 + i * 2))); this.tC.setXYZ(at + i, c.r, c.g, c.b); });
    };
    if (this.flameM.visible && this.flameF) put(this.flameF, this.flameA); for (const f of this.wild) put(f, 1);
    this.tongueM.visible = n > 0; if (n) { this.tongueM.geometry.instanceCount = n * this.FN; this.tA.needsUpdate = this.tC.needsUpdate = true; }
  }
  flames(obj, f) { this.flameObj = obj; if (obj) { this.flameM.visible = true; this.flameF = f; } }
  stop() { this.spin.stop(); this.coilT = Math.min(this.coilT, 0.12); this.beamT = Math.min(this.beamT, 0.06); this.galeT = Math.min(this.galeT, 0.15); }

  update(dt) {
    this.t += dt; const v = this.v, T = this.t; this.spin.update(dt);
    if (this.coilG.visible) {
      this.coilT -= dt; const u = 1 - c01(this.coilT / this.coilD), o = Math.min(1, u * 7) * c01(this.coilT * 8);
      this.coilObj.getWorldPosition(this.coilG.position); this.coilG.position.y -= 0.6; this.coilG.scale.setScalar(this.coilS * (0.8 + 0.25 * u));
      this.coilM[0].rotation.y -= dt * 21; this.coilM[1].rotation.y -= dt * 15; this.coilM[2].rotation.y = this.coilM[0].rotation.y;
      for (const m of this.coilM) m.material.opacity = o * m.k; this.coilG.visible = this.coilT > 0;
    }
    if (this.beamT > 0) {
      this.beamT -= dt; const u = 1 - c01(this.beamT / this.beamD), a = Math.min(1, u * 9) * c01(this.beamT * 9); this.beamObj.getWorldPosition(v);
      const on = this.beamT > 0; this.beamM.visible = on; this.beamM.position.set(v.x, v.y + 0.8, v.z); this.beamM.scale.set(this.beamW, this.beamL * Math.min(1, 0.35 + u * 2), this.beamW); this.beamM.material.uniforms.a.value = a; this.beamM.material.uniforms.t.value = T;
      this.coneM.visible = on && this.beamDark; this.coneM.position.set(v.x, v.y - 1.8, v.z); this.coneM.scale.set(6.5, this.beamL, 6.5); this.coneM.rotation.y += dt * 9; this.coneM.material.uniforms.a.value = a * 0.85;
    }
    if (this.blastT > 0) {
      this.blastT -= dt; const u = 1 - c01(this.blastT / 0.5), e = outCubic(u), on = this.blastT > 0;
      this.blastM.visible = this.domeM.visible = on; this.blastM.scale.setScalar(this.blastR * (0.35 + 0.7 * e)); const U = this.blastM.material.uniforms; U.a.value = Math.min(1, (1 - u) * 1.7); U.t.value = T * 2;
      this.domeM.scale.setScalar(this.blastR * (0.22 + 0.55 * e)); this.domeM.material.opacity = (1 - u) ** 2 * 0.75; if (this.camera) this.domeM.quaternion.copy(this.camera.quaternion);
    }
    for (const s of this.shocks) if (s.t > 0) { s.t -= dt; const u = 1 - c01(s.t / s.d), U = s.m.material.uniforms; s.m.visible = s.t > 0; s.m.scale.setScalar(s.r * (0.15 + 0.85 * outCubic(u))); U.u.value = outCubic(u); U.a.value = (1 - u) ** 1.2 * 0.95; U.t.value = T; }
    for (const s of this.slashes) if (s.t > 0) { s.t -= dt; const u = 1 - c01(s.t / s.d), U = s.m.material.uniforms; s.m.visible = s.t > 0; s.m.scale.setScalar(s.s * (0.85 + 0.25 * u)); U.u.value = 0.25 + u * 0.9; U.a.value = Math.min(1, (1 - u) * 2.2) * 1.15; }
    if (this.galeT > 0) {
      this.galeT -= dt; const u = 1 - c01(this.galeT / this.galeD), on = this.galeT > 0; this.galeObj.getWorldPosition(v);
      this.galeM.forEach((m, k) => { m.visible = on && !(k && this.fx.low); m.position.set(v.x, v.y - 1.5 + k * 1.6, v.z); m.scale.setScalar(this.galeR * (k ? 0.72 : 1) * Math.min(1, 0.25 + u * 4)); m.material.uniforms.a.value = Math.min(1, u * 8) * c01(this.galeT * 7) * (k ? 0.6 : 0.95); m.material.uniforms.t.value = T; });
    }
    for (const o of this.spirits) if (o.t > 0) {
      o.t -= dt; const u = 1 - c01(o.t / o.d), s = o.s0 + (o.s1 - o.s0) * outCubic(u); o.s.visible = o.t > 0; o.s.position.lerpVectors(o.a, o.b, u * u * (3 - 2 * u)); o.s.position.y += Math.sin(u * 9) * 0.3;
      o.s.scale.set(s, s, 1); o.s.material.opacity = Math.min(1, u * 7) * c01(o.t / o.d * 3.2) * 0.95;
    }
    this._tongues(T); if (this.flameM.visible) {
      this.flameA += ((this.flameObj ? 1 : 0) - this.flameA) * (1 - Math.exp(-dt * 6)); if (this.flameObj) this.flameKeep = this.flameObj; else if (this.flameA < 0.01) this.flameM.visible = false;
      this.flameKeep.getWorldPosition(this.flameM.position); this.flameM.material.uniforms.t.value = T; this.flameM.material.uniforms.a.value = this.flameA;
    }
  }
}
