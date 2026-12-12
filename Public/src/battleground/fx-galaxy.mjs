// Effects for Galaxy Garoku, all our own drawing:
//   space    the background swapped for deep space, sunlit space, a smoke cocoon, rushing lances of light, or black
//   planet   two planets (a ringed gas giant and a blue one) that can sit in the sky or be thrown
//   sun      a burning star with rays and a flare. tint 1 makes it a purple light (the gift opening)
//   cube     the white box the fallen fighter hands over, with a galaxy inside it
//   hole     a black hole: black ball, glowing disc, a ring of bent light
//   web      constellation lines between star points, with a twinkle at every point
//   nova     a ball of galaxy light that swells and fades
//   marks    Garoku's logo burning on the chest and back of whoever Death Mark caught
// One of each (two where it helps), reused, and hidden while not in use, so nothing costs anything until Galaxy shows up.
import * as THREE from '/vendor/three/three.module.min.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), c01 = (v) => v < 0 ? 0 : v > 1 ? 1 : v, out = (v) => 1 - (1 - v) ** 3;
const NOISE = `float h3(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fb(vec3 p){return n3(p)*.56+n3(p*2.1+3.7)*.29+n3(p*4.4+9.1)*.15;}`;
// stars in cells, and the purple, pink and blue clouds
export const GAL = `float sh(vec3 p){return fract(sin(dot(p,vec3(12.9898,78.233,37.719)))*43758.5453);}
float star(vec3 p,float th){vec3 i=floor(p),f=fract(p)-.5;float h=sh(i);vec3 o=(vec3(sh(i+1.3),sh(i+7.1),sh(i+3.7))-.5)*.6;float r=length(f-o);return smoothstep(.11,.0,r)*smoothstep(th,1.,h)*(.65+.35*sin(t*(2.+h*6.)+h*40.));}
vec3 nebula(vec3 p){float a=fb(p),b=fb(p*2.1+5.),c=fb(p*4.3+11.);vec3 o=vec3(.006,.005,.03);o=mix(o,vec3(.15,.03,.32),smoothstep(.36,.7,a));o=mix(o,vec3(.66,.14,.66),smoothstep(.52,.78,b)*smoothstep(.42,.7,a));o=mix(o,vec3(.1,.4,.95),smoothstep(.58,.84,c)*.75);return o;}`;
const VERT = 'varying vec3 vP,vN,vW;varying vec2 vUv;void main(){vUv=uv;vP=position;vN=normalize(mat3(modelMatrix)*normal);vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}';
const ADD = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending };
const mat = (frag, o = {}) => new THREE.ShaderMaterial({ uniforms: { t: { value: 0 }, a: { value: 0 }, ...o.uniforms }, vertexShader: o.vert || VERT, fragmentShader: 'varying vec3 vP,vN,vW;varying vec2 vUv;uniform float t,a;' + NOISE + GAL + frag, ...o.m });

export class GalaxyFX {
  constructor(scene, fx, low, logo) {
    this.fx = fx; this.low = low; this.t = 0; this.scene = scene;
    const add = (g, m, order = 3) => { const x = new THREE.Mesh(g, m); x.visible = false; x.frustumCulled = false; x.renderOrder = order; scene.add(x); return x; };
    const item = (m) => ({ m, t: 0, d: 1, s: 1, p: V(), live: 1 });

    // ---- space all round ----
    this.space0 = item(add(new THREE.SphereGeometry(1, low ? 32 : 48, low ? 16 : 24), mat(`uniform float kind;uniform vec3 sun;void main(){vec3 d=normalize(vP);vec3 o;
      if(kind<.5){o=nebula(d*2.2+vec3(0.,0.,t*.012))*1.25;o+=vec3(.9,.93,1.)*(star(d*90.,.9)+star(d*190.+3.,.93)*.7);o+=vec3(.75,.55,1.)*star(d*38.,.975)*1.8;}
      else if(kind<1.5){float y=max(dot(d,sun),0.);o=nebula(d*2.+vec3(t*.01))*.55+vec3(.035,.016,.01);o+=vec3(1.,.5,.1)*pow(y,3.)*1.05+vec3(1.,.86,.55)*pow(y,26.)*2.+vec3(.55,.2,.05)*pow(y,1.2)*.55;o+=vec3(1.)*star(d*110.,.92)*(1.-y*y);}
      else if(kind<2.5){float w=t*.45;float k=fb(d*3.+vec3(0.,w,0.))*.7+fb(d*8.-vec3(w))*.3;o=mix(vec3(.05,.03,.02),vec3(.3,.19,.1),smoothstep(.34,.6,k));o=mix(o,vec3(.96,.86,.7),smoothstep(.66,.73,k));o=mix(o,vec3(.5,.04,.03),smoothstep(.5,.0,abs(d.y))*.25);}
      else if(kind<3.5){float th=atan(d.z,d.x)*5.73,i=floor(th),x=fract(th);float h=sh(vec3(i,1.,2.));float lane=smoothstep(.5,.0,abs(x-.5)/(.06+.3*h));float run=fract(d.y*(.8+h)+t*(1.4+h*2.2)+h*7.);float l=lane*smoothstep(0.,.25,run)*smoothstep(1.,.45,run);vec3 c1=mix(vec3(.42,.16,1.),vec3(1.,.36,.86),h);c1=mix(c1,vec3(.35,.85,1.),step(.78,h));o=nebula(d*2.)*.55+c1*l*1.7+vec3(1.)*l*l*.45;}
      else o=vec3(.6,.62,.75)*star(d*120.,.96)*.6;
      gl_FragColor=vec4(o,1.);}`, { uniforms: { kind: { value: 0 }, sun: { value: V(1, 0.3, 0).normalize() } }, m: { side: THREE.BackSide } }), -1));

    // ---- planets: 0 the ringed gas giant, 1 the blue one ----
    const ringG = new THREE.RingGeometry(1.4, 2.45, low ? 64 : 112, 1);
    this.planets = [0, 1].map((look) => {
      const o = item(add(new THREE.SphereGeometry(1, low ? 32 : 56, low ? 20 : 36), mat(`uniform vec3 L;void main(){vec3 n=normalize(vN),v=normalize(cameraPosition-vW);float lat=vP.y;vec3 base;
        ${look ? 'float k=fb(vP*2.6+vec3(t*.03,0.,0.)),c=fb(vP*6.+vec3(0.,t*.06,0.));base=mix(vec3(.03,.1,.42),vec3(.16,.48,1.),smoothstep(.34,.66,k));base=mix(base,vec3(.92,.96,1.),smoothstep(.6,.74,c)*.85);'
          : 'float k=fb(vec3(lat*9.+fb(vP*3.+t*.04)*1.5,vP.x*.6,vP.z*.6));base=mix(vec3(.5,.18,.05),vec3(1.,.6,.22),smoothstep(.3,.6,k));base=mix(base,vec3(1.,.9,.7),smoothstep(.62,.76,k));base=mix(base,vec3(.85,.16,.05),smoothstep(.22,.0,abs(lat+.25))*smoothstep(.5,.7,fb(vP*7.)));'}
        float d=dot(n,L),lit=smoothstep(-.15,.6,d);vec3 col=base*(.05+1.15*lit);float rim=pow(1.-max(dot(n,v),0.),3.);col+=${look ? 'vec3(.4,.7,1.)' : 'vec3(1.,.62,.3)'}*rim*(.2+1.3*smoothstep(-.3,.5,d));gl_FragColor=vec4(col,a);}`,
      { uniforms: { L: { value: V(1, 0.4, 0.3).normalize() } }, m: { transparent: true } }), 2));
      o.ring = look ? null : add(ringG, mat(`uniform vec3 L,ctr;void main(){float r=length(vP.xy),k=(r-1.4)/1.05;float b=fb(vec3(r*14.,0.,1.))*.7+fb(vec3(r*42.,1.,2.))*.3;float al=smoothstep(0.,.05,k)*smoothstep(1.,.9,k)*(.3+.7*smoothstep(.3,.62,b));al*=1.-.85*smoothstep(.035,0.,abs(k-.56));
        vec3 col=mix(vec3(.62,.44,.3),vec3(1.,.9,.76),b);float lit=.45+.7*max(0.,dot(normalize(vW-ctr),L)*.5+.5);gl_FragColor=vec4(col*lit,al*a);}`, { uniforms: { L: o.m.material.uniforms.L, ctr: { value: V() } }, m: { transparent: true, depthWrite: false, side: THREE.DoubleSide } }), 3);
      o.spin = 0; o.tilt = 0.45; return o;
    });

    // ---- a sun, or a purple light ----
    this.suns = [0, 1].map(() => item(add(new THREE.PlaneGeometry(2, 2), mat(`uniform float tint;void main(){vec2 q=vUv*2.-1.;float r=length(q),th=atan(q.y,q.x);
      float core=smoothstep(.2,.1,r),glow=pow(max(0.,1.-r),2.6);float rays=pow(max(0.,1.-r),1.4)*(.45+.55*fb(vec3(cos(th)*3.,sin(th)*3.,t*.5)))*smoothstep(.08,.28,r)*(.35+.65*pow(abs(sin(th*7.+t*.25)),6.));
      float streak=exp(-abs(q.y)*42.)*smoothstep(1.,.0,abs(q.x))*.85;vec3 hot=tint<.5?vec3(1.,.6,.14):vec3(.66,.3,1.);vec3 col=vec3(1.,.97,.92)*core+hot*(glow*1.3+rays)+mix(hot,vec3(1.),.55)*streak;
      gl_FragColor=vec4(col,clamp(max(core,glow*1.3+rays+streak),0.,1.)*a);}`, { uniforms: { tint: { value: 0 } }, m: ADD }), 5)));

    // ---- the gift ----
    this.box = item(add(new THREE.BoxGeometry(1, 1, 1), mat(`uniform float op;void main(){vec2 e=abs(vUv-.5)*2.;float edge=max(e.x,e.y),bev=smoothstep(.76,1.,edge);vec3 n=normalize(vN);
      vec3 white=vec3(.97,.96,.99)*(.8+.2*n.y+.08*n.x-bev*.22);vec2 sp=gl_FragCoord.xy/360.;vec3 g=nebula(vec3(sp*2.4,t*.06))*1.7+vec3(1.)*star(vec3(sp*70.,1.),.88)*1.4;
      float cr=abs(fb(vec3(vUv*4.,dot(n,vec3(1.,2.,3.))))-.5),crack=smoothstep(.05*op+.004,0.,cr)*step(.02,op);vec3 col=mix(white,g,smoothstep(.5,.92,op)*(1.-bev*.5));
      col+=vec3(.78,.45,1.)*crack*2.2+vec3(.85,.55,1.)*smoothstep(.88,1.,edge)*op*1.6;gl_FragColor=vec4(col,a);}`, { uniforms: { op: { value: 0 } }, m: { transparent: true } }), 4));

    // ---- a black hole ----
    const hg = new THREE.Group(); hg.visible = false; scene.add(hg);
    const core = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 18), new THREE.MeshBasicMaterial({ color: 0x000000 })); core.renderOrder = 3; hg.add(core);
    const disk = new THREE.Mesh(new THREE.RingGeometry(1.2, 3.6, low ? 64 : 128, 2), mat(`void main(){float r=length(vP.xy),th=atan(vP.y,vP.x),w=t*3.2/r;vec2 c=vec2(cos(th-w),sin(th-w));
      float k=fb(vec3(c*r*2.2,r*3.5))*.7+fb(vec3(c*r*6.,r*9.+5.))*.3;float heat=smoothstep(3.6,1.2,r);vec3 col=mix(vec3(.32,.05,.62),vec3(1.,.42,.14),heat);col=mix(col,vec3(1.,.96,.88),heat*heat*heat);
      float dop=.55+.6*(.5+.5*sin(th));float al=smoothstep(1.2,1.36,r)*smoothstep(3.6,2.5,r)*(.35+.9*k)*dop;gl_FragColor=vec4(col*(.6+.8*k),al*a);}`, { m: { ...ADD, side: THREE.DoubleSide } })); disk.renderOrder = 4; disk.frustumCulled = false; hg.add(disk);
    const halo = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat(`void main(){vec2 q=vUv*2.-1.;float r=length(q);float ring=exp(-abs(r-.315)*70.),glow=pow(max(0.,1.-r),3.)*.7*smoothstep(.27,.33,r),arc=exp(-abs(r-.42)*24.)*smoothstep(-.05,.35,q.y)*.9;
      vec3 col=vec3(1.,.9,1.)*ring*1.4+vec3(.55,.25,1.)*glow+vec3(1.,.55,.2)*arc;gl_FragColor=vec4(col,clamp(ring+glow+arc,0.,1.)*a);}`, { m: ADD })); halo.renderOrder = 2; halo.frustumCulled = false; hg.add(halo);
    this.hole0 = { g: hg, core, disk, halo, t: 0, s: 1, tilt: 0.35 };

    // ---- constellation lines, with stars where they meet ----
    const N = 32; this.webs = [0, 1].map(() => {
      const geo = new THREE.BufferGeometry(), pos = new Float32Array(N * 4 * 3), uv = new Float32Array(N * 4 * 2), idx = [];
      for (let i = 0; i < N; i++) { uv.set([0, -1, 0, 1, 1, -1, 1, 1], i * 8); const b = i * 4; idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); }
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage)); geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); geo.setIndex(idx);
      const lines = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms: { t: { value: 0 }, a: { value: 0 } }, ...ADD, side: THREE.DoubleSide, vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader: 'varying vec2 vUv;uniform float t,a;void main(){float w=exp(-vUv.y*vUv.y*5.),core=exp(-vUv.y*vUv.y*40.);vec3 c=mix(vec3(.5,.8,1.),vec3(1.,.55,.95),vUv.x);float fl=.8+.2*sin(t*9.+vUv.x*20.);gl_FragColor=vec4(c*w*fl+vec3(1.)*core*.6,w*a);}' }));
      lines.visible = false; lines.frustumCulled = false; lines.renderOrder = 6; scene.add(lines);
      const sg = new THREE.BufferGeometry(), sp = new Float32Array((N + 1) * 3), ss = new Float32Array(N + 1); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3).setUsage(THREE.DynamicDrawUsage)); sg.setAttribute('sz', new THREE.BufferAttribute(ss, 1).setUsage(THREE.DynamicDrawUsage));
      const stars = new THREE.Points(sg, new THREE.ShaderMaterial({ uniforms: { t: { value: 0 }, a: { value: 0 } }, ...ADD, vertexShader: 'attribute float sz;varying float vS;uniform float t;void main(){vS=sz;vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=sz*(.8+.25*sin(t*7.+position.x*3.))*420./-p.z;}',
        fragmentShader: 'varying float vS;uniform float a;void main(){vec2 q=gl_PointCoord*2.-1.;float f=max(exp(-abs(q.x)*12.)*exp(-abs(q.y)*1.6),exp(-abs(q.y)*12.)*exp(-abs(q.x)*1.6))+exp(-dot(q,q)*7.)*1.2;vec3 c=mix(vec3(.6,.82,1.),vec3(1.),exp(-dot(q,q)*14.));gl_FragColor=vec4(c*f,f*a);}' }));
      stars.visible = false; stars.frustumCulled = false; stars.renderOrder = 7; scene.add(stars);
      return { lines, stars, t: 0, al: 1, w: 0.12, s: 1.2, pts: [], links: null, n: 0 };
    });

    // ---- galaxy light swelling out ----
    this.novas = [0, 1, 2].map(() => item(add(new THREE.SphereGeometry(1, low ? 24 : 40, low ? 14 : 24), mat(`uniform float u;void main(){vec3 n=normalize(vN),v=normalize(cameraPosition-vW);float f=abs(dot(n,v));float w=fb(vP*2.6+vec3(0.,t*.9,0.))*.65+fb(vP*7.-vec3(t*1.4))*.35;
      float k=f*1.15+(w-.5)*.75-u*.85;if(k<.12)discard;vec3 c=mix(vec3(.12,.25,.85),vec3(.62,.2,1.),smoothstep(.2,.38,k));c=mix(c,vec3(1.,.45,.9),smoothstep(.45,.6,k));c=mix(c,vec3(1.),smoothstep(.72,.86,k));
      gl_FragColor=vec4(c,a*smoothstep(.12,.24,k));}`, { uniforms: { u: { value: 0 } }, m: { transparent: true, depthWrite: false } }), 5)));

    // ---- Garoku's logo, burning on someone ----
    this.logo = logo; this.marks = new Map();
    this.markM = mat(`uniform sampler2D map;void main(){vec4 x=texture2D(map,(vUv-.5)*1.2+.5);float li=smoothstep(.3,.75,x.g)*x.a,hot=smoothstep(.35,.8,x.r)*x.a;float r=length(vUv*2.-1.),pu=.6+.4*sin(t*5.);
      float lg=max(li,hot),disc=smoothstep(.98,.9,r),rim=smoothstep(.07,0.,abs(r-.88))*(.5+.5*pu);vec3 c=vec3(.04,0.,.01)*disc;c=mix(c,vec3(1.,.12,.14)*(1.3+pu*.7),hot);c=mix(c,vec3(1.,.93,.93)*(1.2+pu*.5),li);c+=vec3(1.,.15,.18)*rim*1.6;gl_FragColor=vec4(c,clamp(max(max(lg,disc*.82),rim),0.,1.)*a);}`,
    { uniforms: { map: { value: logo } }, vert: 'varying vec3 vP,vN,vW;varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', m: { transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 } });
    this.markM.uniforms.a.value = 1; this.markG = new THREE.PlaneGeometry(1, 1);
    this.X = V(); this.Y = V(); this.Z = V(); this.C = V();
  }

  // ---- called every frame while you want them ----
  space(p, r, kind = 0, sun = null) { const o = this.space0; o.t = 0.07; o.m.position.copy(p); o.m.scale.setScalar(r); o.m.material.uniforms.kind.value = kind; if (sun) o.m.material.uniforms.sun.value.copy(sun).normalize(); }
  // o = { spin, tilt, light (direction it is lit from), al }
  planet(i, p, r, o = {}) { const P = this.planets[i]; P.t = 0.07; P.m.position.copy(p); P.m.scale.setScalar(r); P.live = o.al === undefined ? 1 : o.al; if (o.light) P.m.material.uniforms.L.value.copy(o.light).normalize(); if (o.tilt !== undefined) P.tilt = o.tilt; P.spinRate = o.spin === undefined ? 0.15 : o.spin; }
  sun(i, p, s, tint = 0, al = 1) { const o = this.suns[i]; o.t = 0.07; o.m.position.copy(p); o.s = s; o.live = al; o.m.material.uniforms.tint.value = tint; }
  cube(p, s, open = 0, yaw = 0, al = 1) { const o = this.box; o.t = 0.07; o.m.position.copy(p); o.m.scale.setScalar(s * (1 + 0.08 * open)); o.m.rotation.set(0.25 * open, yaw, 0.1 * open); o.live = al; o.m.material.uniforms.op.value = open; }
  hole(p, r, al = 1, tilt = 0.35) { const h = this.hole0; h.t = 0.07; h.g.position.copy(p); h.s = r; h.live = al; h.tilt = tilt; }
  // pts = star points, links = [[i, j], ...] or null for one line through them in order. k = how much of the drawing is done (0 to 1)
  web(i, pts, links = null, al = 1, w = 0.12, s = 1.2, k = 1) { const W = this.webs[i]; W.t = 0.07; W.pts = pts; W.links = links; W.al = al; W.w = w; W.s = s; W.k = k; }
  // ---- fire and forget ----
  nova(p, r, dur = 0.8) { const o = this.novas.reduce((a, b) => (b.t < a.t ? b : a)); o.p.copy(p); o.m.position.copy(p); o.s = r; o.t = o.d = dur; return o; }
  // Garoku's logo on their chest and back for dur seconds. by = who put it there
  mark(e, by, dur = 60) {
    let k = this.marks.get(e);
    if (!k) {
      const torso = e.f.j.torso, m0 = torso.children.find((c) => c.isMesh); m0.geometry.computeBoundingBox(); const bb = m0.geometry.boundingBox, w = (bb.max.x - bb.min.x) * 0.98, y = bb.min.y + (bb.max.y - bb.min.y) * 0.6;
      const a = new THREE.Mesh(this.markG, this.markM), b = new THREE.Mesh(this.markG, this.markM); a.scale.setScalar(w); b.scale.setScalar(w * 0.9); a.position.set(0, y, bb.max.z + 0.02); b.position.set(0, y, bb.min.z - 0.02); b.rotation.y = Math.PI; a.renderOrder = b.renderOrder = 8;
      torso.add(a); torso.add(b); k = { a, b, t: 0, by: null }; this.marks.set(e, k);
    }
    k.t = dur; k.by = by; k.a.visible = k.b.visible = true;
  }
  marked(e, by) { const k = this.marks.get(e); return !!k && k.t > 0 && (!by || k.by === by); }
  unmark(e) { const k = this.marks.get(e); if (k) k.t = 0; }

  update(dt, cam) {
    this.t += dt; const T = this.t;
    const keep = (o, m, f) => { if (!(o.t > 0)) { if (m.visible) m.visible = false; return false; } o.t -= dt; m.visible = true; if (m.material.uniforms) m.material.uniforms.t.value = T; if (f) f(); return true; };
    keep(this.space0, this.space0.m);
    for (const P of this.planets) { const on = keep(P, P.m, () => { P.m.material.uniforms.a.value = P.live; P.m.rotation.set(P.tilt * 0.3, P.m.rotation.y + dt * P.spinRate, 0); }); if (P.ring) { P.ring.visible = on; if (on) { P.ring.position.copy(P.m.position); P.ring.scale.setScalar(P.m.scale.x); P.ring.rotation.set(-Math.PI / 2 + P.tilt, 0, P.tilt * 0.4); P.ring.material.uniforms.t.value = T; P.ring.material.uniforms.a.value = P.live; P.ring.material.uniforms.ctr.value.copy(P.m.position); } } }
    for (const o of this.suns) keep(o, o.m, () => { o.m.quaternion.copy(cam.quaternion); o.m.scale.setScalar(o.s); o.m.material.uniforms.a.value = o.live; });
    keep(this.box, this.box.m, () => { this.box.m.material.uniforms.a.value = this.box.live; });
    const h = this.hole0; if (h.t > 0) {
      h.t -= dt; h.g.visible = true; const s = h.s; h.core.scale.setScalar(s); h.disk.scale.setScalar(s); h.disk.rotation.set(-Math.PI / 2 + h.tilt, 0, 0); h.halo.scale.setScalar(s * 3.3); h.halo.quaternion.copy(cam.quaternion);
      for (const m of [h.disk, h.halo]) { m.material.uniforms.t.value = T; m.material.uniforms.a.value = h.live; }
    } else if (h.g.visible) h.g.visible = false;
    cam.getWorldDirection(this.C);
    for (const W of this.webs) {
      if (!(W.t > 0)) { if (W.lines.visible) W.lines.visible = W.stars.visible = false; continue; }
      W.t -= dt; W.lines.visible = W.stars.visible = true; const P = W.pts, L = W.links || P.slice(1).map((_, i) => [i, i + 1]), np = Math.min(P.length, 33), nl = Math.min(L.length, 32);
      const pos = W.lines.geometry.attributes.position, sp = W.stars.geometry.attributes.position, sz = W.stars.geometry.attributes.sz; let n = 0;
      const shown = W.k * nl; for (let i = 0; i < nl; i++) {
        const f = c01(shown - i); if (f <= 0) break; const A = P[L[i][0]], B0 = P[L[i][1]]; if (!A || !B0) continue; const B = this.X.copy(A).lerp(B0, f), d = this.Y.copy(B).sub(A), s = this.Z.copy(d).cross(this.C).normalize().multiplyScalar(W.w);
        pos.setXYZ(n * 4, A.x - s.x, A.y - s.y, A.z - s.z); pos.setXYZ(n * 4 + 1, A.x + s.x, A.y + s.y, A.z + s.z); pos.setXYZ(n * 4 + 2, B.x - s.x, B.y - s.y, B.z - s.z); pos.setXYZ(n * 4 + 3, B.x + s.x, B.y + s.y, B.z + s.z); n++;
      }
      pos.needsUpdate = true; W.lines.geometry.setDrawRange(0, n * 6); W.lines.material.uniforms.t.value = T; W.lines.material.uniforms.a.value = W.al;
      for (let i = 0; i < np; i++) { sp.setXYZ(i, P[i].x, P[i].y, P[i].z); sz.setX(i, W.s * (i / np <= W.k + 0.001 ? 1 : 0)); }
      sp.needsUpdate = sz.needsUpdate = true; W.stars.geometry.setDrawRange(0, np); W.stars.material.uniforms.t.value = T; W.stars.material.uniforms.a.value = W.al;
    }
    for (const o of this.novas) { if (!(o.t > 0)) { if (o.m.visible) o.m.visible = false; continue; } o.t -= dt; const u = 1 - c01(o.t / o.d), U = o.m.material.uniforms; o.m.visible = true; U.t.value = T; U.u.value = u; U.a.value = Math.min(1, (1 - u) * 3); o.m.scale.setScalar(o.s * (0.2 + 0.85 * out(Math.min(1, u * 1.7)))); }
    this.markM.uniforms.t.value = T;
    for (const [, k] of this.marks) if (k.t > 0) { k.t -= dt; if (k.t <= 0) k.a.visible = k.b.visible = false; }
  }
  stop() { for (const o of [this.space0, ...this.planets, ...this.suns, this.box, this.hole0, ...this.webs]) o.t = 0; }
}
