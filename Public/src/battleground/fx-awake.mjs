// The awakened effects: thick cartoon smoke, claw streaks, fans of white light, the giant pink wheel,
// star bursts, speed rays, the wind tunnel, and the pieces of ground he tears up.
// Same rule as everywhere else: a fixed number of each, reused, so nothing piles up.
import * as THREE from '/vendor/three/three.module.min.js';
import { mergeGeometries } from '/vendor/three/addons/utils/BufferGeometryUtils.js';
import { Dragon } from './dragon3d.mjs?v=5';
import { Orbs } from './fx-orbs.mjs?v=2';

const c01 = (v) => v < 0 ? 0 : v > 1 ? 1 : v, out = (v) => 1 - (1 - v) ** 3, TAU = Math.PI * 2, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), rnd = (a, b) => a + Math.random() * (b - a);
const NOISE = `float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}`;
const ADD = { blending: THREE.AdditiveBlending };
const mat = (frag, o = {}, vert) => new THREE.ShaderMaterial({ uniforms: { t: { value: 0 }, a: { value: 0 }, u: { value: 0 }, c: { value: new THREE.Color(0x9a5cff) }, ...o.uniforms }, vertexShader: vert || 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 vUv;uniform float t,a,u;uniform vec3 c;' + NOISE + frag, transparent: true, depthWrite: false, side: THREE.DoubleSide, ...(o.add ? ADD : {}), ...o.m });

// smoke colours: 0 purple, 1 hot pink-white, 2 stone dust, 3 dark dust, 4 fire, 5 white, 6 black and crimson
const TONES = [[0x6a3be6, 0x8e62fb, 0xb898ff], [0x9a5cfa, 0xc585ff, 0xf0c8ff], [0x7f7b84, 0xaeaab2, 0xdedbe2], [0x3f3c45, 0x67636e, 0x918d98], [0xc9240a, 0xff6a12, 0xffcf5a], [0xb4b2bd, 0xe0dfe6, 0xffffff], [0x160306, 0x5c0710, 0xd81c2a], [0x0a2a7a, 0x2f86ff, 0xb8e2ff], [0x5a0010, 0xff2238, 0xffb0ba]].map((l) => l.map((h) => new THREE.Color().setHex(h, THREE.LinearSRGBColorSpace)));

export class AwakeFX {
  constructor(scene, fx, low) {
    this.fx = fx; this.t = 0; this.low = low; this.scene = scene;
    const add = (m) => { m.visible = false; m.frustumCulled = false; scene.add(m); return m; };
    this.dragon = new Dragon(scene, low); this.orbs = new Orbs(scene, low);

    // ---- smoke: round lobed puffs with cartoon shading, one draw call ----
    const N = this.PN = low ? 34 : 72, quad = new THREE.PlaneGeometry(2, 2), g = new THREE.InstancedBufferGeometry(); g.index = quad.index; g.setAttribute('position', quad.attributes.position); g.setAttribute('uv', quad.attributes.uv);
    const at = (k) => { const b = new THREE.InstancedBufferAttribute(new Float32Array(N * k), k); b.setUsage(THREE.DynamicDrawUsage); return b; };
    this.pA = at(4); this.pB = at(4); g.setAttribute('iA', this.pA); g.setAttribute('iB', this.pB); g.instanceCount = 0;
    const cols = []; for (const l of TONES) cols.push(...l);
    this.smoke = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: { value: 0 }, gy: { value: 0 }, shade: { value: 1 }, pal: { value: cols } },
      vertexShader: `attribute vec4 iA,iB;varying vec2 vQ;varying vec4 vB;varying float vY;void main(){vQ=position.xy;vB=iB;vY=iA.y+position.y*iA.w*viewMatrix[1][1];vec4 p=viewMatrix*vec4(iA.xyz,1.);p.xy+=position.xy*iA.w;gl_Position=projectionMatrix*p;}`,
      fragmentShader: `varying vec2 vQ;varying vec4 vB;varying float vY;uniform float t,shade,gy;uniform vec3 pal[27];${NOISE}
      float f(vec2 q){return n(q*1.6+vB.y*17.3)*.58+n(q*3.4+vB.y*9.1+vec2(0.,-t*.3))*.29+n(q*7.+vB.y*5.+vec2(t*.2,0.))*.13;}
      void main(){vec2 q=vQ;float r=length(q);if(r>1.)discard;float u=vB.w,k=f(q),e=.5+.5*k-u*u*.62;float m=smoothstep(e,e-.12,r)*smoothstep(.1,2.2+k*1.5,vY-gy);if(m<.01)discard;
      float hgt=f(q)-r*r*.55,lit=hgt-(f(q+vec2(.2,-.26))-dot(q+vec2(.2,-.26),q+vec2(.2,-.26))*.55);
      int i=int(vB.z+.5)*3;vec3 a0,a1,a2;if(i==0){a0=pal[0];a1=pal[1];a2=pal[2];}else if(i==3){a0=pal[3];a1=pal[4];a2=pal[5];}else if(i==6){a0=pal[6];a1=pal[7];a2=pal[8];}else if(i==9){a0=pal[9];a1=pal[10];a2=pal[11];}else if(i==12){a0=pal[12];a1=pal[13];a2=pal[14];}else if(i==15){a0=pal[15];a1=pal[16];a2=pal[17];}else if(i==18){a0=pal[18];a1=pal[19];a2=pal[20];}else if(i==21){a0=pal[21];a1=pal[22];a2=pal[23];}else{a0=pal[24];a1=pal[25];a2=pal[26];}
      vec3 c=mix(a0,a1,smoothstep(-.22,.12,lit));c=mix(c,a2,smoothstep(.06,.36,lit)*.8);c=mix(c,a2,smoothstep(.2,.0,e-r)*.22);
      if(i<6){vec2 g=q*13.+vB.y*31.;float sp=h(floor(g));c=mix(c,vec3(1.,.9,1.),step(.965,sp)*smoothstep(.34,.1,length(fract(g)-.5))*(.5+.5*sin(t*9.+sp*300.)));}else if(i!=12&&i!=18)c*=shade;gl_FragColor=vec4(c,m*vB.x);}` }));
    this.smoke.frustumCulled = false; this.smoke.renderOrder = 2; scene.add(this.smoke);
    this.puffs = Array.from({ length: N }, () => ({ p: V(), v: V(), t: 0, d: 1, s0: 1, s1: 1, a: 1, tone: 0, seed: 0, up: 0 })); this.pi = 0;

    // ---- claw streaks: long thin blades of light ----
    const SN = this.SN = 26; this.sMesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, ...ADD,
      vertexShader: 'attribute vec4 iC;attribute float iU;varying vec4 vC;varying float vU;varying vec2 vUv;void main(){vUv=uv;vC=iC;vU=iU;gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec4 vC;varying float vU;varying vec2 vUv;void main(){float x=vUv.x,y=abs(vUv.y-.5)*2.;float w=pow(max(0.,sin(3.1416*x)),.75);
      float head=smoothstep(vU*2.6,vU*2.6-.5,x)*smoothstep(vU*2.2-1.25,vU*2.2-.75,x);float b=smoothstep(w,w*.35,y),k=smoothstep(w*.5,w*.08,y);
      gl_FragColor=vec4((vC.rgb*b+vec3(1.,.9,1.)*k*.95)*head*vC.a,1.);}` }), SN);
    const sg = this.sMesh.geometry; this.sC = new THREE.InstancedBufferAttribute(new Float32Array(SN * 4), 4); this.sU = new THREE.InstancedBufferAttribute(new Float32Array(SN), 1); sg.setAttribute('iC', this.sC); sg.setAttribute('iU', this.sU);
    add(this.sMesh); this.streaks = Array.from({ length: SN }, () => ({ p: V(), x: V(1), len: 1, w: 1, t: 0, d: 1, c: new THREE.Color(), wait: 0 })); this.si = 0;

    // ---- crown of white light blades bursting up out of the floor ----
    const blade = (a, lean, len, w, k) => { const b = new THREE.BufferGeometry(), y = len * Math.cos(lean), r = len * Math.sin(lean), c = Math.cos(a), s = Math.sin(a); b.setAttribute('position', new THREE.Float32BufferAttribute([c * 0.25 - s * 0.14, 0, s * 0.25 + c * 0.14, c * 0.25 + s * 0.14, 0, s * 0.25 - c * 0.14, c * r * 0.62 - s * w, y * 0.62, s * r * 0.62 + c * w, c * r * 0.62 + s * w, y * 0.62, s * r * 0.62 - c * w, c * r, y, s * r], 3)); b.setAttribute('uv', new THREE.Float32BufferAttribute([k, 0, k, 0, k, 0.62, k, 0.62, k, 1], 2)); b.setIndex([0, 1, 2, 2, 1, 3, 2, 3, 4]); return b; };
    const bl = []; for (let i = 0; i < 17; i++) bl.push(blade(i / 17 * TAU + rnd(-0.1, 0.1), rnd(0.35, 0.95), rnd(0.65, 1.1), rnd(0.07, 0.14), Math.random())); for (let i = 0; i < 6; i++) bl.push(blade(i / 6 * TAU, rnd(0.08, 0.25), rnd(0.8, 1.15), 0.07, Math.random()));
    const fanG = mergeGeometries(bl); this.fans = [0, 1].map(() => ({ t: 0, d: 1, s: 1, m: add(new THREE.Mesh(fanG, mat(`void main(){float g=smoothstep(u*1.5+.25,u*1.5-.15,vUv.y*.8+vUv.x*.25)*smoothstep(u*1.25-.5,u*1.25-.1,vUv.y);gl_FragColor=vec4(mix(c,vec3(1.),.75),g*(.5+.4*vUv.y)*a);}`))) }));
    // column of light shooting straight up
    this.cols = [0, 1].map(() => ({ t: 0, d: 1, r: 1, h: 1, m: add(new THREE.Mesh(new THREE.CylinderGeometry(1, 0.7, 1, 24, 1, true).translate(0, 0.5, 0), mat(`void main(){float s=n(vec2(vUv.x*34.,vUv.y*1.5-t*9.))*.7+n(vec2(vUv.x*80.,vUv.y*2.-t*14.))*.5;float f=smoothstep(.45,.85,s+(1.-vUv.y)*.35)*smoothstep(1.,.35,vUv.y);gl_FragColor=vec4((c*.6+vec3(.75)*smoothstep(.6,1.,s))*f*a,1.);}`, { add: 1 }))) }));
    // see-through domes of air
    this.domes = [0, 1, 2].map(() => ({ t: 0, d: 1, r: 1, m: add(new THREE.Mesh(new THREE.SphereGeometry(1, 36, 18), mat(`varying vec3 vN,vP;void main(){float f=pow(1.-abs(dot(normalize(vN),normalize(-vP))),3.2);float s=.6+.5*n(vec2(vUv.x*40.,vUv.y*7.+t*4.));gl_FragColor=vec4(c,clamp(f*s*1.5,0.,1.)*a);}`, {}, 'varying vec2 vUv;varying vec3 vN,vP;void main(){vUv=uv;vN=normalMatrix*normal;vec4 p=modelViewMatrix*vec4(position,1.);vP=p.xyz;gl_Position=projectionMatrix*p;}'))) }));

    // ---- flat art that always faces the camera ----
    const disc = new THREE.PlaneGeometry(2, 2);
    // painted ring of wind: white for the roar, pink and purple for the spinning slam
    this.wheels = [0, 1, 2].map(() => ({ t: 0, d: 1, s: 1, p: V(), obj: null, spin: 1, m: add(new THREE.Mesh(disc, mat(`uniform float thick,dirn;void main(){vec2 q=vUv*2.-1.;float r=length(q),th=atan(q.y,q.x)*dirn;if(r>1.)discard;float sp=th-t*13.;
      float turn=fract(sp/6.2832+r*.35);float brush=n(vec2(r*30.,turn*5.))*.6+n(vec2(r*64.,turn*9.+3.))*.4;float inn=1.-thick;
      float band=smoothstep(inn,inn+.12*thick+.02,r)*smoothstep(1.,.93,r);float arm=smoothstep(.02,.3,turn)*smoothstep(1.,.72,turn);float two=smoothstep(.5,.62,fract(turn*2.+r*.6));
      float f=band*(.35*two+arm)*smoothstep(.25,.6,brush+arm*.25);vec3 col=mix(c,vec3(1.,.82,1.),smoothstep(.42,.72,brush));gl_FragColor=vec4(col,clamp(f*1.25,0.,1.)*a);}`, { uniforms: { thick: { value: 0.5 }, dirn: { value: 1 } } }))) }));
    // spiky star burst
    this.stars = [0, 1, 2].map(() => ({ t: 0, d: 1, s: 1, m: add(new THREE.Mesh(disc, mat(`uniform float sd;void main(){vec2 q=vUv*2.-1.;float r=length(q),th=atan(q.y,q.x)/6.2832+.5;float k=23.,i=floor(th*k),f=abs(fract(th*k)-.5)*2.,L=.35+.65*h(vec2(i,sd));
      float k2=11.,i2=floor(th*k2+.3),f2=abs(fract(th*k2+.3)-.5)*2.,L2=.5+.5*h(vec2(i2,sd+4.));float s=step(r,L*(1.-f)+.08),s2=step(r,L2*pow(1.-f2,1.6)+.05);
      float hole=smoothstep(u*.9-.25,u*.9,r);vec3 col=mix(vec3(1.),c,smoothstep(.1,.5,r));col=mix(col,c*.45,s*(1.-s2)*smoothstep(.2,.6,r));gl_FragColor=vec4(col,max(s*.85,s2)*hole*a);}`, { uniforms: { sd: { value: 0 } } }))) }));
    // speed rays over the whole screen, from a point in the world
    this.ray = { t: 0, d: 1, p: V(), m: add(new THREE.Mesh(disc, mat(`uniform vec2 ctr;uniform float asp;void main(){vec2 q=(vUv-ctr)*vec2(asp,1.);float r=length(q),th=atan(q.y,q.x);float s=n(vec2(th*9.,t*14.))*.6+n(vec2(th*26.,t*20.+4.))*.5;float w=smoothstep(.62,.8,s+r*.12),d=smoothstep(.3,.5,s);
      vec3 col=mix(c*.75,mix(c,vec3(1.,.75,1.),.6),d);col=mix(col,vec3(1.),w);gl_FragColor=vec4(col,smoothstep(.05,.3,r)*(.55+.45*w)*a);}`, { uniforms: { ctr: { value: new THREE.Vector2(0.5, 0.5) }, asp: { value: 1 } }, m: { depthTest: false } }, 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}'))) }; this.ray.m.renderOrder = 5;
    // the tunnel of wind behind a punch that sends someone across the map
    this.tun = { t: 0, d: 1, L: 60, r: 6, m: add(new THREE.Mesh(new THREE.CylinderGeometry(1, 0.8, 1, 30, 1, true).translate(0, 0.5, 0).rotateX(Math.PI / 2), mat(`void main(){float s=n(vec2(vUv.x*46.,vUv.y*2.5-t*11.))*.65+n(vec2(vUv.x*110.,vUv.y*4.-t*17.))*.4;float f=smoothstep(.5,.74,s)*smoothstep(0.,.06,vUv.y)*smoothstep(u*1.6-.6,u*1.6-.2,vUv.y)*smoothstep(1.,.7,vUv.y);gl_FragColor=vec4(mix(vec3(1.),c,smoothstep(.15,.6,vUv.y)*.5),f*a);}`))) };

    // a hole torn in the sky: a black middle that swirls inwards, a ragged violet-white rim, purple flame licking off it
    this.gate = { t: 0, d: 1, s: 1, p: V(), n: V(0, 0, 1), spin: 0, m: add(new THREE.Mesh(disc, mat(`void main(){vec2 q=vUv*2.-1.;float r=length(q);if(r>1.)discard;float th=atan(q.y,q.x);
      float edge=.66+.08*n(vec2(th*3.+t*1.7,t*.9))+.05*n(vec2(th*11.-t*3.5,2.));
      float sw=th*1.5915+2.2*log(r+.04)-t*.55;float arms=n(vec2(fract(sw)*9.,r*5.-t*2.))*.55+n(vec2(fract(sw*2.)*14.,r*11.-t*4.))*.45;
      float core=smoothstep(edge,edge-.04,r),rim=smoothstep(edge-.13,edge-.01,r)*smoothstep(edge+.16,edge+.01,r);
      vec3 col=mix(vec3(.015,.0,.05),vec3(.3,.08,.78),smoothstep(.5,.9,arms)*smoothstep(.05,.6,r/edge));
      col=mix(col,vec3(.95,.8,1.),step(.988,h(floor(q*46.+floor(t*3.))))*core*.9);
      float fl=n(vec2(th*7.,r*5.-t*5.))*.7+n(vec2(th*19.,r*9.-t*8.))*.3,fa=step(.5+.9*(r-edge),fl)*step(edge,r)*(1.-rim*.5);
      vec3 hot=mix(c,vec3(1.,.88,1.),smoothstep(.45,.95,rim));col=mix(col,hot,rim);col=mix(col,c*1.15,fa*(1.-rim));
      gl_FragColor=vec4(col,max(core*.97,max(rim,fa*.85))*a);}`))) };
    this.gate.m.renderOrder = 3;

    // ---- torn-up ground ----
    const rock = this.rockMat = new THREE.MeshStandardMaterial({ map: rockMap(), vertexColors: true, roughness: 0.95, flatShading: true });
    const wallG = chunk(new THREE.BoxGeometry(1, 1, 1, 26, 30, 5), 17, 21, 4.6, true, true), shardG = chunk(new THREE.BoxGeometry(1, 1, 1, 4, 4, 2), 17, 21, 6, true); this.wallG = wallG;
    const cliff = this.cliffMat = new THREE.MeshStandardMaterial({ map: rock.map, bumpMap: rock.map, bumpScale: 2, vertexColors: true, roughness: 1 }), lit = this.cliffLit = { value: 0 }; { const uv = wallG.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 1.6, uv.getY(i) * 1.6); }
    // purple light comes up through the cracks just before it breaks
    cliff.onBeforeCompile = (s) => { s.uniforms.lit = lit; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float lit;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vec3(.62,.2,1.)*smoothstep(.3,.06,texture2D(map,vMapUv).r)*lit;'); };
    // loose rocks that fly, bounce and settle
    this.bN = low ? 24 : 56; this.bits = add(new THREE.InstancedMesh(chunk(new THREE.IcosahedronGeometry(0.6, 1).scale(1, 0.8, 1.15), 1, 1, 1, false), Object.assign(rock.clone(), { color: new THREE.Color(0.5, 0.48, 0.53) }), this.bN)); this.bits.castShadow = !low; this.bi = 0; this.bD = Array.from({ length: this.bN }, () => ({ p: V(), v: V(), r: new THREE.Euler(), w: V(), s: 1, t: 0 }));
    this.wall = { t: 0, d: 1, yaw: 0, p: V(), m: add(new THREE.Mesh(wallG, cliff)) }; this.wall.m.castShadow = this.wall.m.receiveShadow = true; this.wall.m.rotation.order = 'YXZ';
    const mG = chunk(new THREE.SphereGeometry(1, 30, 16, 0, TAU, 0, Math.PI * 0.55), 1, 1, 1, false); this.mound = { t: 0, d: 1, s: 1, p: V(), m: add(new THREE.Mesh(mG, rock)) }; this.mound.m.castShadow = this.mound.m.receiveShadow = true;
    this.shN = 9; this.shards = add(new THREE.InstancedMesh(shardG, rock, this.shN)); this.shards.castShadow = this.shards.receiveShadow = true; this.shT = 0; this.shD = Array.from({ length: this.shN }, () => ({ p: V(), r: new THREE.Euler(0, 0, 0, 'YXZ'), s: 1, w: 0 }));
    this.M = new THREE.Matrix4(); this.X = V(); this.Y = V(); this.Z = V(); this.Q = new THREE.Quaternion(); this.S = V();
  }

  puff(x, y, z, vx, vy, vz, s0, s1, dur, tone = 0, a = 1, up = 0) { const P = this.puffs[this.pi++ % this.PN]; P.p.set(x, y, z); P.v.set(vx, vy, vz); P.s0 = s0; P.s1 = s1; P.t = P.d = dur * rnd(0.85, 1.15); P.tone = tone; P.a = a; P.up = up; P.seed = Math.random(); }
  // ring of smoke rolling outward
  billow(p, n, r, speed, size, dur, tone = 0, rise = 2, a = 0.95) { n = this.low ? Math.ceil(n * 0.5) : n; const y = this.fx.ground(p.x, p.z) + size * 0.35; for (let i = 0; i < n; i++) { const w = i / n * TAU + rnd(-0.3, 0.3), c = Math.cos(w), s = Math.sin(w), k = rnd(0.6, 1.15); this.puff(p.x + c * r * k, y + rnd(0, size * 0.5), p.z + s * r * k, c * speed * k, rise * rnd(0.4, 1.2), s * speed * k, size * rnd(0.35, 0.5), size * rnd(0.8, 1.2), dur, tone, a, 0.5); } }
  streak(p, dir, len, w, dur, color = 0x9a4dff, wait = 0) { const o = this.streaks[this.si++ % this.SN]; o.p.copy(p); o.x.copy(dir).normalize(); o.len = len; o.w = w; o.t = o.d = dur; o.c.setHex(color); o.wait = wait; this.sMesh.visible = true; }
  // a handful of parallel claw marks. ang = tilt on screen
  claws(p, ang, len, w, dur, n = 4, gap = 0.9, color = 0x9a4dff) { const q = this.camera.quaternion, r = V(1, 0, 0).applyQuaternion(q), u = V(0, 1, 0).applyQuaternion(q), d = r.clone().multiplyScalar(Math.cos(ang)).addScaledVector(u, Math.sin(ang)), s = r.multiplyScalar(-Math.sin(ang)).addScaledVector(u, Math.cos(ang)); for (let i = 0; i < n; i++) { const k = i - (n - 1) / 2; this.streak(p.clone().addScaledVector(s, k * gap).addScaledVector(d, rnd(-0.1, 0.1) * len), d, len * rnd(0.75, 1.1), w * rnd(0.7, 1.2), dur, color, i * 0.012); } }
  _use(list, p, s, dur, color) { const o = list.reduce((a, b) => (b.t < a.t ? b : a)); o.t = o.d = dur; o.s = s; if (p) o.m.position.copy(p); if (color !== undefined) o.m.material.uniforms.c.value.setHex(color, THREE.LinearSRGBColorSpace); return o; }
  fan(p, s = 14, dur = 0.3, color = 0xffffff) { const o = this._use(this.fans, p, s, dur, color); o.m.position.y = this.fx.ground(p.x, p.z) + 0.1; o.m.rotation.y = Math.random() * 6; }
  column(p, r, h, dur, color = 0xffffff) { const o = this._use(this.cols, p, r, dur, color); o.h = h; o.m.position.y = this.fx.ground(p.x, p.z); }
  dome(p, r, dur, color = 0xffffff) { this._use(this.domes, p, r, dur, color); }
  wheel(p, s, dur, color = 0xffffff, thick = 0.2, spin = 1, obj = null) { const o = this._use(this.wheels, p, s, dur, color); o.m.material.uniforms.thick.value = thick; o.m.material.uniforms.dirn.value = spin; o.obj = obj; o.grow = !obj; }
  star(p, s, dur, color = 0x7a35ff) { const o = this._use(this.stars, p, s, dur, color); o.m.material.uniforms.sd.value = Math.random() * 50; o.roll = Math.random() * 6; }
  rays(p, dur, color = 0x9a3dff) { const o = this.ray; o.t = o.d = dur; o.p.copy(p); o.m.material.uniforms.c.value.setHex(color, THREE.LinearSRGBColorSpace); }
  tunnel(p, yaw, L, r, dur, color = 0xa65cff) { const o = this.tun; o.t = o.d = dur; o.L = L; o.r = r; o.m.position.copy(p); o.m.rotation.y = yaw; o.m.material.uniforms.c.value.setHex(color, THREE.LinearSRGBColorSpace); }
  // a cliff torn up out of the square. It stands for `stand` seconds, then blows apart away from him. size = [wide, tall, deep]
  raiseWall(p, yaw, stand, size = [1, 1, 1]) { const w = this.wall; w.t = 0; w.on = true; w.stand = stand; w.yaw = yaw; w.p.copy(p); w.p.y = this.fx.ground(p.x, p.z); w.z = size; w.m.scale.set(...size); w.m.visible = true; }
  _bit(x, y, z, vx, vy, vz, s, t) { const b = this.bD[this.bi++ % this.bN]; b.p.set(x, y, z); b.v.set(vx, vy, vz); b.r.set(rnd(0, 6), rnd(0, 6), rnd(0, 6)); b.w.set(rnd(-9, 9), rnd(-9, 9), rnd(-9, 9)); b.s = s; b.t = t; this.bits.visible = true; }
  // rocks thrown up out of a hole. clear = a way none of them may go (where the camera is)
  rocks(p, n, power, s = 1, clear = null) { const g = this.fx.ground(p.x, p.z); n = Math.min(n, this.bN); for (let i = 0; i < n; i++) { let a = Math.random() * TAU; if (clear && Math.cos(a) * clear.x + Math.sin(a) * clear.z > -0.15) a += Math.PI; const k = rnd(0.25, 1), c = Math.cos(a), q = Math.sin(a); this._bit(p.x + c * 4, g + 1, p.z + q * 4, c * power * k, power * rnd(0.6, 1.4), q * power * k, s * rnd(0.6, 2.4), rnd(1.5, 2.4)); } }
  raiseMound(p, s, dur) { const w = this.mound; w.t = 0; w.on = true; w.d = dur; w.s = s; w.p.copy(p); w.p.y = this.fx.ground(p.x, p.z); w.m.visible = true; w.m.rotation.y = Math.random() * 6; }
  // big broken plates leaning out of a hole
  plates(p, r, s, dur = 4) { this.shT = this.shDur = dur; this.shards.visible = true; this.shD.forEach((d, i) => { const a = i / this.shN * TAU + rnd(-0.25, 0.25), q = r * rnd(0.75, 1.25); d.p.set(p.x + Math.sin(a) * q, 0, p.z + Math.cos(a) * q); d.p.y = this.fx.dent(d.p.x, d.p.z); d.r.set(rnd(0.55, 1.05), a, rnd(-0.35, 0.35)); d.s = s * rnd(0.6, 1.25); d.w = rnd(0, 0.06); }); }
  // the sky portal. p = middle, dir = the way it faces, r = radius
  portal(p, dir, r, dur) { const o = this.gate; o.t = o.d = dur; o.s = r; o.p.copy(p); o.n.copy(dir).normalize(); o.m.position.copy(p); o.m.lookAt(V().copy(p).add(o.n)); o.m.material.uniforms.c.value.setHex(0x8a3dff, THREE.LinearSRGBColorSpace); return o; }
  stop() { for (const l of [this.wheels, this.stars, this.domes, this.cols]) for (const o of l) o.t = Math.min(o.t, 0.12); this.ray.t = Math.min(this.ray.t, 0.08); this.gate.t = Math.min(this.gate.t, 0.12); this.dragon.hide(); }

  update(dt) {
    const T = this.t += dt, cam = this.camera, { X, Y, Z, M, Q, S } = this;
    this.dragon.update(dt); this.orbs.update(dt, cam);
    let n = 0; const k26 = Math.exp(-dt * 2.4);
    for (const P of this.puffs) if (P.t > 0) { P.t -= dt; const u = 1 - c01(P.t / P.d); P.v.multiplyScalar(k26); P.v.y += P.up * dt; P.p.addScaledVector(P.v, dt); this.pA.setXYZW(n, P.p.x, P.p.y, P.p.z, P.s0 + (P.s1 - P.s0) * out(u)); this.pB.setXYZW(n, P.a * Math.min(1, u * 12) * Math.min(1, (1 - u) * 3.5), P.seed, P.tone, u); n++; }
    const sm = this.smoke; sm.geometry.instanceCount = n; sm.visible = n > 0; if (n) { sm.material.uniforms.gy.value = this.fx.ground(this.pA.array[0], this.pA.array[2]); this.pA.needsUpdate = this.pB.needsUpdate = true; sm.material.uniforms.t.value = T; sm.material.uniforms.shade.value = this.fx.big.shade === undefined ? 1 : this.fx.big.shade; }
    if (this.sMesh.visible) {
      let live = 0; this.streaks.forEach((o, i) => {
        if (o.wait > 0) { o.wait -= dt; live++; M.makeScale(0, 0, 0); } else if (o.t > 0) {
          o.t -= dt; live++; const u = 1 - c01(o.t / o.d); Z.copy(cam.position).sub(o.p).normalize(); Y.crossVectors(Z, o.x).normalize(); Z.crossVectors(o.x, Y);
          M.makeBasis(X.copy(o.x).multiplyScalar(o.len), Y.multiplyScalar(o.w * (1 - u * 0.5)), Z); M.setPosition(o.p.x, o.p.y, o.p.z); this.sC.setXYZW(i, o.c.r, o.c.g, o.c.b, Math.min(1, (1 - u) * 2.5)); this.sU.setX(i, 0.2 + u * 0.8);
        } else M.makeScale(0, 0, 0);
        this.sMesh.setMatrixAt(i, M);
      });
      this.sMesh.instanceMatrix.needsUpdate = this.sC.needsUpdate = this.sU.needsUpdate = true; this.sMesh.visible = live > 0;
    }
    const run = (o, f) => { if (!(o.t > 0)) { o.m.visible = false; return; } o.t -= dt; const u = 1 - c01(o.t / o.d), U = o.m.material.uniforms; o.m.visible = o.t > 0; U.t.value = T; U.u.value = u; f(u, U); };
    for (const o of this.fans) run(o, (u, U) => { o.m.scale.setScalar(o.s * (0.35 + 0.75 * out(Math.min(1, u * 2.5)))); U.a.value = Math.min(1, (1 - u) * 2.5); });
    for (const o of this.cols) run(o, (u, U) => { const w = o.s * (0.6 + 0.6 * out(u)); o.m.scale.set(w, o.h * Math.min(1, 0.3 + u * 4), w); U.a.value = Math.min(1, (1 - u) * 1.8); });
    for (const o of this.domes) run(o, (u, U) => { o.m.scale.setScalar(o.s * (0.2 + 0.8 * out(u))); U.a.value = (1 - u) ** 1.3 * 0.9; });
    for (const o of this.wheels) run(o, (u, U) => { if (o.obj) o.obj.getWorldPosition(o.m.position); o.m.quaternion.copy(cam.quaternion); o.m.scale.setScalar(o.s * (o.grow ? 0.25 + 0.8 * out(u) : Math.min(1, 0.55 + u * 2.2))); U.a.value = Math.min(1, u * 9) * Math.min(1, (1 - u) * (o.grow ? 1.5 : 5)); });
    for (const o of this.stars) run(o, (u, U) => { o.m.quaternion.copy(cam.quaternion); o.m.rotateZ(o.roll); o.m.scale.setScalar(o.s * (0.45 + 0.65 * out(Math.min(1, u * 2)))); U.a.value = Math.min(1, (1 - u) * 2.5); });
    run(this.ray, (u, U) => { X.copy(this.ray.p).project(cam); U.ctr.value.set(X.x * 0.5 + 0.5, X.y * 0.5 + 0.5); U.asp.value = cam.aspect; U.a.value = Math.min(1, u * 14) * Math.min(1, (1 - u) * 3); });
    run(this.gate, (u, U) => { const o = this.gate, age = o.d - o.t, op = c01(age / 0.55), sh = c01(o.t / 0.4), k = 1 + 2.2 * (op - 1) ** 3 + 1.2 * (op - 1) ** 2; o.m.scale.setScalar(o.s * Math.max(0.001, k) * (0.25 + 0.75 * sh) * (1 + 0.025 * Math.sin(T * 11))); o.m.rotateZ(dt * (0.25 + 2.5 * (1 - sh))); U.a.value = Math.min(1, age * 6) * Math.min(1, sh * 1.6); });
    run(this.tun, (u, U) => { const o = this.tun, w = o.r * (0.6 + 0.5 * out(u)); o.m.scale.set(w, w, o.L * Math.min(1, 0.15 + u * 5)); U.a.value = Math.min(1, (1 - u) * 2.2); });
    this._wall(dt); this._mound(dt); if (this.bits.visible) this._bits(dt);
    if (this.shards.visible) {
      this.shT -= dt; const t = this.shDur - this.shT; this.shD.forEach((d, i) => { if (d.s && this.fx.blocks(d.p, d.s * 1.6)) d.s = 0; const e = c01((t - d.w) / 0.16), up = 1 + 2.7 * (e - 1) ** 3 + 1.7 * (e - 1) ** 2, sink = c01(1 - this.shT / 0.9); M.compose(X.set(d.p.x, d.p.y - 2.2 * d.s * (1 - up) - sink * 5 * d.s, d.p.z), Q.setFromEuler(d.r), S.setScalar(0.26 * d.s * Math.max(0.001, up))); this.shards.setMatrixAt(i, M); });
      this.shards.instanceMatrix.needsUpdate = true; if (this.shT <= 0) this.shards.visible = false;
    }
  }
  _wall(dt) {
    const w = this.wall; if (!w.on) return; w.t += dt; const m = w.m, up = c01(w.t / 0.2), e = 1 + 2.4 * (up - 1) ** 3 + 1.4 * (up - 1) ** 2, s = V(Math.sin(w.yaw), 0, Math.cos(w.yaw)), [sx, sy] = w.z, hi = 21 * sy, k = c01((w.t - w.stand + 0.38) / 0.38);
    m.position.set(w.p.x, w.p.y - (hi + 1) * (1 - e) - 0.4, w.p.z); m.rotation.set(-0.05 + 0.03 * k, w.yaw, Math.sin(w.t * 40) * 0.006 * c01(1 - w.t * 2) + Math.sin(w.t * 95) * 0.007 * k); this.cliffLit.value = 0.25 + 5 * k * k;
    if (Math.random() < dt * (w.t < 0.5 ? 60 : 14)) for (const q of [-1, 1]) this.puff(w.p.x + s.z * q * rnd(6, 9) * sx, w.p.y + rnd(1, 12), w.p.z - s.x * q * rnd(6, 9) * sx, s.z * q * rnd(4, 12), rnd(1, 6), -s.x * q * rnd(4, 12), 2.2, rnd(4, 6.5), 1, 2, 0.85, 1);
    if (w.t < w.stand) return; w.on = false; m.visible = false;
    const cols = this.low ? 6 : 8, rows = this.low ? 4 : 7; for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const x = ((c + rnd(-0.15, 1.15) + (r % 2) * 0.4) / cols - 0.5) * 16 * sx, y = (r + rnd(-0.1, 1.1)) / rows * hi * 0.86, o = rnd(22, 60), out1 = x * rnd(0.6, 1.8); this._bit(w.p.x + s.z * x, w.p.y + y, w.p.z - s.x * x, s.x * o + s.z * out1, rnd(-4, 30), s.z * o - s.x * out1, rnd(0, 1) ** 2 * 5.5 + 2.4, rnd(1.5, 2.3)); }
    for (let n = 0; n < (this.low ? 6 : 12); n++) { const x = rnd(-8, 8) * sx; this.puff(w.p.x + s.z * x, w.p.y + rnd(2, hi * 0.8), w.p.z - s.x * x, s.x * rnd(8, 26), rnd(0, 6), s.z * rnd(8, 26), 4, rnd(8, 13), rnd(0.9, 1.5), n % 4 ? 2 : 0, 0.85, 0.5); }
  }
  _bits(dt) {
    let live = 0; const { M, Q, S } = this; this.bD.forEach((b, i) => {
      if (!(b.t > 0)) { M.makeScale(0, 0, 0); this.bits.setMatrixAt(i, M); return; } b.t -= dt; live++; b.v.y -= 78 * dt; b.p.addScaledVector(b.v, dt); b.r.x += b.w.x * dt; b.r.y += b.w.y * dt; b.r.z += b.w.z * dt; if (this.fx.blocks(b.p, b.s)) b.t = 0;
      const g = this.fx.ground(b.p.x, b.p.z) + b.s * 0.3; if (b.p.y < g) { b.p.y = g; if (b.v.y < -14) { b.v.y *= -0.34; b.v.x *= 0.6; b.v.z *= 0.6; b.w.multiplyScalar(0.5); } else { b.v.set(b.v.x * 0.8, 0, b.v.z * 0.8); b.w.multiplyScalar(0.7); } }
      M.compose(b.p, Q.setFromEuler(b.r), S.setScalar(b.s * Math.min(1, b.t * 3))); this.bits.setMatrixAt(i, M);
    }); this.bits.instanceMatrix.needsUpdate = true; this.bits.visible = live > 0;
  }
  _mound(dt) { const w = this.mound; if (!w.on) return; w.t += dt; const e = c01(w.t / 0.22), up = 1 + 2.6 * (e - 1) ** 3 + 1.6 * (e - 1) ** 2, k = c01((w.t - w.d) / 0.5), h = w.s * (up - k * 1.2); w.m.position.set(w.p.x, w.p.y - w.s * 0.2 - k * w.s * 0.6, w.p.z); w.m.scale.set(w.s * 1.25, Math.max(0.01, h) * 0.8, w.s * 1.25); if (k >= 1) { w.on = false; w.m.visible = false; } }
}

// turns a plain shape into broken stone: chipped edges, cracked faces, a ragged top
function chunk(g, sx, sy, sz, wall, smooth) {
  const p = g.attributes.position, hsh = (x, y, z) => { const s = Math.sin(x * 12.99 + y * 78.23 + z * 37.7) * 43758.5; return s - Math.floor(s); };
  const nz = (x, y, z) => { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), f = x - i, h = y - j, l = z - k, L = (a, b, t) => a + (b - a) * t * t * (3 - 2 * t); return L(L(L(hsh(i, j, k), hsh(i + 1, j, k), f), L(hsh(i, j + 1, k), hsh(i + 1, j + 1, k), f), h), L(L(hsh(i, j, k + 1), hsh(i + 1, j, k + 1), f), L(hsh(i, j + 1, k + 1), hsh(i + 1, j + 1, k + 1), f), h), l); };
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    if (wall) {
      const ex = Math.abs(x) * 2, ey = y + 0.5, side = nz(ey * 6 + 9, Math.sign(x) * 4, 2), topn = nz(x * 7 + 20, 3, 5) * 0.7 + nz(x * 16, 8, 1) * 0.3;
      x *= 1 + ex ** 4 * ((side - 0.5) * 0.36) + (1 - ey) * 0.1; y = ey * (1 - 0.3 * ey ** 2 * topn); z *= 1 - 0.35 * ey; const d = smooth ? (nz(x * 3.4 + y * 1.5 + 7, y * 2.6, z) - 0.5) * 0.5 - Math.max(0, 0.16 - Math.abs(nz(x * 2.6 + 3, y * 3.4 + x, 4) - 0.5)) * 0.9 + (nz(x * 11, y * 11, 2) - 0.5) * 0.07 : (nz(x * 9, y * 9, z * 4) - 0.5) * 0.28; z += d * (Math.abs(p.getZ(i)) > 0.4 ? 1 : 0.4); p.setXYZ(i, x * sx, y * sy, z * sz);
    } else { const k = 1 + (nz(x * 3 + 5, y * 3, z * 3 + 5) - 0.5) * 0.5 + (nz(x * 8, y * 8, z * 8) - 0.5) * 0.16; p.setXYZ(i, x * k, (y > 0.8 ? 0.8 + (y - 0.8) * 0.3 : y) * k, z * k); }
  }
  if (smooth) {                                // one solid slab: soft shading, dark stone, paler along its broken edges
    g.computeVertexNormals(); const c = new Float32Array(p.count * 3), nn = g.attributes.normal;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i) / sx, y = p.getY(i) / sy, l = 0.2 + nz(x * 4 + 2, y * 5, 3) * 0.13 + nz(x * 15, y * 4 + x * 6, 7) * 0.06 + Math.max(0, nn.getY(i)) * 0.2 + Math.max(0, Math.abs(x) * 2 - 0.82) * 0.4 + Math.max(0, y - 0.72) * 0.35; c[i * 3] = l * 1.03; c[i * 3 + 1] = l * 0.97; c[i * 3 + 2] = l * 1.05; }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g;
  }
  const f = g.toNonIndexed(), q = f.attributes.position, c = new Float32Array(q.count * 3); f.computeVertexNormals(); const nn = f.attributes.normal;
  for (let i = 0; i < q.count; i += 3) { const v = hsh(q.getX(i), q.getY(i), q.getZ(i)), edge = wall ? Math.max(Math.abs(nn.getX(i)), nn.getY(i)) : 1 - nn.getY(i) * 0.8, l = 0.5 + v * 0.14 + edge * 0.24; for (let k = 0; k < 3; k++) { c[(i + k) * 3] = l * 1.02; c[(i + k) * 3 + 1] = l * 0.98; c[(i + k) * 3 + 2] = l * 1.04; } }
  f.setAttribute('color', new THREE.BufferAttribute(c, 3)); return f;
}
function rockMap() {
  const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'); g.scale(2, 2); g.fillStyle = '#cfccd2'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1400; i++) { const l = 150 + Math.random() * 90 | 0; g.fillStyle = `rgba(${l},${l},${l + 4},.28)`; g.beginPath(); g.ellipse(Math.random() * 256, Math.random() * 256, rnd(0.6, 5), rnd(0.5, 3), Math.random() * 3, 0, TAU); g.fill(); }
  const crack = (x, y, a, n, w) => { g.beginPath(); g.moveTo(x, y); for (let i = 0; i < n; i++) { a += rnd(-0.7, 0.7); x += Math.cos(a) * 13; y += Math.sin(a) * 13; g.lineTo(x, y); if (w > 1.2 && Math.random() < 0.3) { g.lineWidth = w; g.stroke(); crack(x, y, a + rnd(-1.3, 1.3), n - i - 2, w * 0.6); g.lineWidth = w; g.beginPath(); g.moveTo(x, y); } } g.lineWidth = w; g.stroke(); };
  g.strokeStyle = 'rgba(52,48,60,.8)'; g.lineJoin = 'round'; for (let i = 0; i < 7; i++) crack(Math.random() * 256, Math.random() * 256, Math.random() * 6, 11, rnd(1.4, 2.6));
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
