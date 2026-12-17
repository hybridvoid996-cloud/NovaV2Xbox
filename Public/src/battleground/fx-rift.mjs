// Riftbound's own effects:
//   orb      a ball of boiling light with a glow round it. Blue, red, purple, all three at once, or a black one that eats light
//   shatter  space cracking like glass
//   nova     a wall of light blowing outward
//   shards   crystal splinters thrown out, or sucked in
//   disc     light spinning round something heavy
//   lance    a solid beam      helix    three ribbons winding round a path
//   scar     the floor split open with light coming out of it
// Fixed pools, reused. Nothing here costs anything while it isn't showing.
import * as THREE from '/vendor/three/three.module.min.js';

const c01 = (v) => v < 0 ? 0 : v > 1 ? 1 : v, out = (v) => 1 - (1 - v) ** 3, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), rnd = (a, b) => a + Math.random() * (b - a), TAU = Math.PI * 2;
const LIN = THREE.LinearSRGBColorSpace;
export const TRI = -1, VOID = -2;          // orb "colours": all three at once, and the black one
const NOISE = `float h3(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fb(vec3 p){return n3(p)*.58+n3(p*2.3+4.)*.28+n3(p*4.9+9.)*.14;}
const vec3 BL=vec3(.12,.46,1.),RE=vec3(1.,.09,.2),PU=vec3(.58,.24,1.);
vec3 tri(float x){x=fract(x)*3.;return x<1.?mix(BL,PU,smoothstep(.45,1.,x)):x<2.?mix(PU,RE,smoothstep(.45,1.,x-1.)):mix(RE,BL,smoothstep(.45,1.,x-2.));}
`;
const VERT = 'varying vec2 vUv;varying vec3 vP,vN,vE;void main(){vUv=uv;vP=position;vN=normalMatrix*normal;vec4 p=modelViewMatrix*vec4(position,1.);vE=p.xyz;gl_Position=projectionMatrix*p;}';
// every one draws light that also covers what is behind it a little, so blue stays blue in front of a bright sky
const mat = (fs, u = {}, o = {}) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, premultipliedAlpha: true, side: THREE.DoubleSide, ...o, uniforms: { t: { value: 0 }, a: { value: 0 }, u: { value: 0 }, sd: { value: 0 }, c: { value: new THREE.Color() }, k: { value: 0 }, ...u }, vertexShader: o.vertexShader || VERT, fragmentShader: 'varying vec2 vUv;varying vec3 vP,vN,vE;uniform float t,a,u,sd,k;uniform vec3 c;\n' + NOISE + fs });

// cracks running out from the middle, with slanted ones joining them up. reveal = how far they have got
const CRACKS = `float cr(vec2 q,float s,float N,out float cell){float r=length(q),th=atan(q.y,q.x)/6.28318+.5+(n3(vec3(q*3.5,s))-.5)*.05;float x=th*N,i=floor(x),f=fract(x);
float o0=(h3(vec3(i,s,1.))-.5)*.5,o1=(h3(vec3(mod(i+1.,N),s,1.))-.5)*.5;float d=min(abs(f-o0-.0),abs(1.+o1-f))*r*6.28318/N;float len=.45+.55*h3(vec3(f<.5?i:mod(i+1.,N),s,2.));
float w=.016*(1.-r*.75)+.003;float l=smoothstep(w,w*.35,d)*step(r,len);float j=floor(r*4.+h3(vec3(i,s,3.))*1.5);float rr=(j+.5-h3(vec3(i,s,3.))*1.5)/4.+(f-.5)*.14*(h3(vec3(i,j,s))-.5)*2.;l=max(l,smoothstep(.012,.004,abs(r-rr))*step(.45,h3(vec3(i,j,s+5.)))*step(r,len*.9));cell=h3(vec3(i,j,s+8.));return l;}
`;

export class RiftFX {
  constructor(scene, fx, low) {
    this.scene = scene; this.fx = fx; this.low = low; this.t = 0; this.q = new THREE.Quaternion(); this.M = new THREE.Matrix4(); this.E = new THREE.Euler(); this.C = new THREE.Color(); this.X = V(); this.Y = V();
    const add = (g, m, order = 4) => { const o = new THREE.Mesh(g, m); o.visible = false; o.frustumCulled = false; o.renderOrder = order; scene.add(o); return o; }, item = (m) => ({ m, p: V(), s: 1, t: 0, d: 1, live: 1 });
    // ---- orbs: k = 0 one colour, 1 all three, 2 black ----
    const ball = new THREE.IcosahedronGeometry(1, low ? 3 : 5), quad = new THREE.PlaneGeometry(2, 2);
    this.orbs = Array.from({ length: low ? 11 : 14 }, () => {
      const m = add(ball, mat(`void main(){vec3 n=normalize(vN),e=normalize(-vE);float f=1.-abs(dot(n,e)),an=t*1.4+vP.y*2.2;mat2 R=mat2(cos(an),-sin(an),sin(an),cos(an));vec3 q=vP;q.xz=R*q.xz;
        float w=fb(q*2.1+vec3(0.,-t*.9,sd)),v=fb(q*4.2+w*2.6+vec3(t*.5,0.,sd));float vein=pow(1.-abs(v*2.-1.),7.),rim=pow(f,2.1);vec3 cc=k>.5&&k<1.5?tri(atan(q.z,q.x)/6.28318+w*.55+t*.12):c;
        vec3 o;if(k>1.5){o=vec3(.004,.004,.02)+c*(pow(f,3.2)*1.9+vein*.22*f);o=mix(o,vec3(1.),smoothstep(.86,1.,f)*.8);}
        else{o=cc*(.22+.55*w)+cc*rim*1.25;o=mix(o,vec3(1.),c01(vein*.95*(.45+.55*(1.-f))+smoothstep(.62,.8,w)*.35+pow(1.-f,7.)*.55+smoothstep(.82,1.,f)*.45));}gl_FragColor=vec4(min(o,vec3(1.))*a,a);}`.replace('void main', 'float c01(float x){return clamp(x,0.,1.);}void main'), {}, { side: THREE.FrontSide })),
        g = add(quad, mat(`void main(){vec2 q=(vUv*2.-1.)*2.6;float r=length(q),th=atan(q.y,q.x);if(r>2.6)discard;vec3 cc=k>.5&&k<1.5?tri(th/6.28318+t*.22):c;float e=max(0.,r-.92),s=n3(vec3(cos(th)*3.,sin(th)*3.,t*1.6+sd))*.7+n3(vec3(cos(th)*8.,sin(th)*8.,t*2.6+sd))*.3;
        float gl=exp(-e*(2.6-1.5*s))*.8*smoothstep(2.6,1.5,r),ring=smoothstep(.035,.0,abs(r-1.32-.05*sin(th*2.+t*3.)))*smoothstep(-.1,.8,sin(th-t*4.+sd))*.8;if(r<.9)gl*=.35;vec3 o=mix(cc,vec3(1.),exp(-e*9.)*.55)*gl+mix(cc,vec3(1.),.5)*ring;float al=min(1.,gl*.45+ring);gl_FragColor=vec4(o*a,al*a);}`), 3);
      return { m, g, p: V(), r: 1, t: 0, d: 1e6, fade: 0.25, live: false, on: false };
    });
    this.oi = 0;
    // ---- cracked space ----
    this.cracks = Array.from({ length: low ? 4 : 7 }, () => item(add(quad, mat(CRACKS + `void main(){vec2 q=vUv*2.-1.;float r=length(q),cell;if(r>1.)discard;float l=cr(q,sd,11.,cell),rv=smoothstep(u*5.,u*5.-.18,r);float th=atan(q.y,q.x);vec3 cc=k>.5?tri(th/6.28318+sd):c;
      float gl=exp(-r*3.4)*.5;vec3 o=mix(cc,vec3(1.),.72)*l+cc*(cell*cell*.34*(1.-r)+gl);float al=min(1.,l+cell*.2*(1.-r)+gl*.4);gl_FragColor=vec4(o,al)*rv*a;}`), 6)));
    // ---- the wall of light ----
    this.novas = Array.from({ length: low ? 3 : 5 }, () => item(add(new THREE.IcosahedronGeometry(1, low ? 5 : 10), mat(`void main(){vec3 n=normalize(vN),e=normalize(-vE);float f=1.-abs(dot(n,e)),w=fb(vP*3.2+vec3(0.,t*.6,sd)),v=fb(vP*8.+w*3.+sd);vec3 cc=k>.5?tri(atan(vP.z,vP.x)/6.28318+w*.5+vP.y*.2):c;
      float edge=pow(f,3.),tear=smoothstep(u*1.15-.32,u*1.15-.1,w),str=pow(1.-abs(v*2.-1.),5.);float q=(edge*1.2+str*.55*(1.-u)+.16*(1.-u))*tear;vec3 o=mix(cc,vec3(1.),smoothstep(.55,1.15,q)+(1.-u)*.25);gl_FragColor=vec4(o*min(1.,q),min(1.,q)*.8)*a;}`), 5)));
    // ---- light going round something heavy ----
    const ringG = new THREE.RingGeometry(0.34, 1, low ? 40 : 72, 1).rotateX(-Math.PI / 2);
    this.discs = [0, 1, 2].map(() => item(add(ringG, mat(`void main(){vec2 q=vP.xz;float r=length(q),th=atan(q.y,q.x);float s=r*7.-t*2.;float w=fb(vec3(cos(th-t*3./(.4+r)+s*.4)*3.,sin(th-t*3./(.4+r)+s*.4)*3.,r*4.));vec3 cc=k>.5?tri(th/6.28318+r*.5-t*.5):c;
      float b=smoothstep(.34,.4,r)*smoothstep(1.,.55,r);float q2=smoothstep(.38,.72,w)*b;vec3 o=mix(cc,vec3(1.),smoothstep(.6,.36,r)*.85+smoothstep(.68,.85,w)*.4);gl_FragColor=vec4(o*q2,q2*.75)*a;}`), 4)));
    // ---- beams ----
    const tube = new THREE.CylinderGeometry(1, 1, 1, low ? 18 : 28, 1, true).rotateX(Math.PI / 2);
    this.lances = [0, 1, 2, 3, 4].map(() => item(add(tube, mat(`void main(){vec3 n=normalize(vN),e=normalize(-vE);float f=1.-abs(dot(n,e)),y=vP.z+.5,th=atan(vP.y,vP.x);float w=fb(vec3(cos(th)*2.,sin(th)*2.,y*k-t*9.));vec3 cc=c;float core=pow(1.-f,2.2);float q=core*1.15+smoothstep(.5,.75,w)*.6+pow(f,4.)*.4;q*=smoothstep(0.,.03,y)*smoothstep(1.,.9,y);vec3 o=mix(cc,vec3(1.),c01(core*1.1-.12+smoothstep(.62,.8,w)*.4));gl_FragColor=vec4(o*min(1.,q),min(1.,q))*a;}`.replace('void main', 'float c01(float x){return clamp(x,0.,1.);}void main')), 5)));
    this.helices = [0, 1].map(() => item(add(tube, mat(`void main(){float y=vP.z+.5,th=atan(vP.y,vP.x)/6.28318;float x=fract(th+y*k-t*1.7+.0)*3.,i=floor(x),f=abs(fract(x)-.5);float w=n3(vec3(y*k*6.-t*8.,i,sd));float g=smoothstep(.2+.12*w,.1,f),co=smoothstep(.1,.02,f);vec3 cc=i<.5?BL:i<1.5?RE:PU;float en=smoothstep(0.,.12,y)*smoothstep(1.,.8,y);vec3 o=mix(cc,vec3(1.),co*.85);gl_FragColor=vec4(o*g,g)*en*a;}`), 5)));
    // ---- a light you can see from anywhere on the map ----
    this.beacon = item(add(new THREE.CylinderGeometry(1, 1, 1, 20, 1, true).translate(0, 0.5, 0), mat(`void main(){vec3 n=normalize(vN),e=normalize(-vE);float f=1.-abs(dot(n,e)),y=vUv.y,th=vUv.x;float s=n3(vec3(th*14.,y*9.-t*1.6,1.));vec3 cc=tri(th+y*1.4-t*.16);float q=pow(1.-f,1.8)*.5*(.55+.6*s)*(1.-y)*(1.-y)*smoothstep(0.,.02,y);gl_FragColor=vec4(mix(cc,vec3(1.),.22)*q,q*.35)*a;}`), 3));
    // ---- the floor split open ----
    this.scars = Array.from({ length: 3 }, () => item(add(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), mat('uniform float hole;' + CRACKS + `void main(){vec2 q=vUv*2.-1.;float r=length(q),cell;if(r>1.||r<hole)discard;float l=cr(q,sd,13.,cell),rv=smoothstep(u*9.,u*9.-.2,r);float th=atan(q.y,q.x);vec3 cc=k>.5?tri(th/6.28318+t*.05+sd):c;float pu=.75+.25*sin(t*3.-r*9.);float gl=exp(-r*3.)*.4*pu;vec3 o=mix(cc,vec3(1.),.5*pu)*l*pu+cc*gl;gl_FragColor=vec4(o,min(1.,l*.95+gl*.5))*rv*a;}`, { hole: { value: 0 } }, { polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 }), 1)));
    // ---- splinters ----
    this.SN = low ? 30 : 84; this.sm = new THREE.InstancedMesh(new THREE.OctahedronGeometry(1, 0).scale(0.28, 1, 0.28), new THREE.MeshBasicMaterial({ color: 0xffffff }), this.SN); this.sm.frustumCulled = false; this.sm.visible = false; scene.add(this.sm);
    this.sd = Array.from({ length: this.SN }, () => ({ p: V(), v: V(), w: V(), r: V(), s: 0, t: 0, d: 1, to: null })); for (let i = 0; i < this.SN; i++) this.sm.setColorAt(i, this.C.setHex(0xffffff)); this.si = 0; this.sOn = false;
  }

  _idle(l) { return l.reduce((a, b) => (b.t < a.t ? b : a)); }
  _on(o, p, s, dur, color = 0x9b4dff) { if (p) { o.p.copy(p); o.m.position.copy(p); } o.s = s; o.t = o.d = dur; o.live = 1; const U = o.m.material.uniforms; if (color < 0) U.k.value = 1; else { U.c.value.setHex(color, LIN); U.k.value = 0; } U.sd.value = Math.random() * 40; return o; }

  // a new orb. Move it by changing o.p and o.r; drop(o) lets it fade
  // own = the one out in the world (rift-orb.mjs). It has its own, so a busy fight can never take it away
  orb(p, r, color, own) {
    const n = this.orbs.length - 1, o = own ? this.orbs[n] : this.orbs.find((x, i) => !x.on && i < n) || this.orbs[this.oi++ % n]; o.p.copy(p); o.r = r; o.t = 0; o.d = 1e6; o.live = o.on = true; o.fade = 0.25;
    for (const m of [o.m, o.g]) { const U = m.material.uniforms; U.k.value = color === TRI ? 1 : color === VOID ? 2 : 0; U.c.value.setHex(color === VOID ? 0x2f86ff : color < 0 ? 0xffffff : color, LIN); U.sd.value = Math.random() * 40; } return o;
  }
  drop(o, fade = 0.25) { if (!o || !o.live) return; o.live = false; o.fade = fade; o.d = o.t + fade; }
  shatter(p, s = 10, dur = 0.5, color = TRI) { return this._on(this._idle(this.cracks), p, s, dur, color); }
  nova(p, r, dur = 0.9, color = TRI) { return this._on(this._idle(this.novas), p, r, dur, color); }
  // hole = leave the middle out this far, because there's a crater there
  scar(p, r, dur = 6, color = TRI, hole = 0) { if (hole) for (const x of this.scars) if (x.t > 0 && x.p.distanceTo(p) < hole + x.s) x.t = 0; const o = this._on(this._idle(this.scars), p, r, dur, color); o.m.material.uniforms.hole.value = hole / r; o.m.position.y = this.fx.ground(p.x, p.z) + 0.14; return o; }
  // these stay only while you keep calling them. Disc 2 and lances 3 and 4 belong to the orb out in the world
  disc(i, p, r, color, tx = 0.3, tz = 0.2, al = 1) { const o = this.discs[i]; this._hold(o, color, al); o.m.position.copy(p); o.m.rotation.set(tx, 0, tz); o.m.scale.setScalar(r); }
  lance(i, a, b, r, color, al = 1) { const o = this.lances[i]; this._hold(o, color, al); this._lay(o, a, b, r, 0.12); }
  helix(i, a, b, r, al = 1) { const o = this.helices[i]; this._hold(o, 0xffffff, al); this._lay(o, a, b, r, 0.03); }
  light(p, r, h, al = 1) { const o = this.beacon; this._hold(o, 0xffffff, al); o.m.position.copy(p); o.m.scale.set(r, h, r); }
  _hold(o, color, al) { o.t = 0.09; o.d = 0.09; o.live = al; const U = o.m.material.uniforms; if (color < 0) U.k.value = 1; else { U.k.value = 0; U.c.value.setHex(color, LIN); } }
  _lay(o, a, b, r, per) { const L = a.distanceTo(b) || 0.01; o.m.position.copy(a).lerp(b, 0.5); o.m.lookAt(b); o.m.scale.set(r, r, L); o.m.material.uniforms.k.value = Math.max(0.6, L * per); }
  // n splinters from p. speed > 0 flies out, to = a point they are pulled into instead
  shards(p, n, speed, size = 1, colors = [0x2f86ff, 0xff2238, 0x9b4dff], to = null, r = 1) {
    n = Math.min(this.low ? Math.ceil(n * 0.4) : n, this.SN);
    for (let i = 0; i < n; i++) {
      const j = this.si++ % this.SN, d = this.sd[j], w = V(rnd(-1, 1), rnd(to ? -0.3 : -0.1, 1), rnd(-1, 1)).normalize(); d.p.copy(p).addScaledVector(w, to ? r * rnd(0.7, 1.2) : r * Math.random()); d.to = to; d.v.copy(w).multiplyScalar(to ? 0 : speed * rnd(0.4, 1.1)); d.w.set(rnd(-9, 9), rnd(-9, 9), rnd(-9, 9)); d.r.set(rnd(0, 6), rnd(0, 6), rnd(0, 6)); d.s = size * rnd(0.35, 1.15); d.t = d.d = to ? rnd(0.35, 0.7) : rnd(0.8, 1.7); d.sp = speed;
      this.sm.setColorAt(j, this.C.setHex(i % 5 === 0 ? 0xffffff : colors[i % colors.length]));
    }
    this.sm.instanceColor.needsUpdate = true; this.sOn = true;
  }
  stop() { for (const o of this.orbs) this.drop(o, 0.1); for (const l of [this.cracks, this.novas, this.scars]) for (const o of l) o.t = Math.min(o.t, 0.15); }

  // real = time that keeps going through a freeze frame, for things that should never look stuck
  update(dt, cam) {
    this.t += dt; const T = this.t;
    for (const o of this.orbs) {
      if (!o.on) continue; o.t += dt; if (!o.live && o.t >= o.d) { o.on = false; o.m.visible = o.g.visible = false; continue; }
      const k = c01(o.t / 0.08) * (o.live ? 1 : c01((o.d - o.t) / o.fade)), s = Math.max(0.01, o.r * (0.55 + 0.45 * c01(o.t / 0.14)));
      o.m.visible = o.g.visible = true; o.m.position.copy(o.p); o.m.scale.setScalar(s); o.g.position.copy(o.p); o.g.quaternion.copy(cam.quaternion); o.g.scale.setScalar(s * 2.6);
      for (const m of [o.m, o.g]) { const U = m.material.uniforms; U.t.value = T; U.a.value = k; }
    }
    const run = (o, f) => { if (!(o.t > 0)) { if (o.m.visible) o.m.visible = false; return; } o.t -= dt; const u = 1 - c01(o.t / o.d), U = o.m.material.uniforms; o.m.visible = true; U.t.value = T; U.u.value = u; f(u, U); };
    for (const o of this.cracks) run(o, (u, U) => { o.m.quaternion.copy(cam.quaternion); o.m.scale.setScalar(o.s * (0.9 + 0.12 * u)); U.a.value = Math.min(1, (1 - u) * 2.6); });
    for (const o of this.novas) run(o, (u, U) => { o.m.scale.setScalar(Math.max(0.01, o.s * out(u))); U.a.value = Math.min(1, (1 - u) * 2.4); });
    for (const o of this.scars) run(o, (u, U) => { o.m.scale.setScalar(o.s); U.a.value = Math.min(1, o.t * 1.2); U.u.value = (o.d - o.t) * 0.35; });
    for (const l of [this.discs, this.lances, this.helices, [this.beacon]]) for (const o of l) run(o, (u, U) => { U.a.value = c01(o.t / o.d * 3) * o.live; });
    if (this.sOn) {
      this.sOn = false; this.sm.visible = true;
      for (let i = 0; i < this.SN; i++) {
        const d = this.sd[i]; let s = 0;
        if (d.t > 0) {
          this.sOn = true; d.t -= dt; const k = c01(d.t / d.d);
          if (d.to) { const v = this.X.copy(d.to).sub(d.p), L = v.length() || 1; d.p.addScaledVector(v.divideScalar(L), Math.min(L, d.sp * dt * (1.6 - k))); if (L < 1) d.t = 0; } else { d.v.multiplyScalar(Math.exp(-dt * 1.1)); d.v.y -= 26 * dt; d.p.addScaledVector(d.v, dt); const g = this.fx.ground(d.p.x, d.p.z) + 0.2; if (d.p.y < g) { d.p.y = g; d.v.y *= -0.35; d.v.x *= 0.6; d.v.z *= 0.6; } }
          d.r.addScaledVector(d.w, dt); s = d.s * Math.min(1, k * 3);
        }
        this.sm.setMatrixAt(i, this.M.compose(d.p, this.q.setFromEuler(this.E.set(d.r.x, d.r.y, d.r.z)), this.Y.setScalar(s)));
      }
      this.sm.instanceMatrix.needsUpdate = true; if (!this.sOn) this.sm.visible = false;
    }
  }
}
