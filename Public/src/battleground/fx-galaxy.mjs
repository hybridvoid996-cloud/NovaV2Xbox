// Effects for Galaxy Garoku, all our own drawing:
//   space     the background swapped out: 0 deep blue space, 1 sunlit space, 2 a tunnel of brown smoke, 3 rushing lances of light,
//             4 black, 5 grey with light raking in from one corner and specks drifting down
//   cage      a cocoon of bone ribs round him, like something grown
//   planet    two planets (a ringed gas giant and a blue one) that can sit in the sky or be thrown
//   sun       a burning star with rays and a flare. tint 1 makes it a purple light
//   cube      the white box the fallen fighter hands over, ribbed like a stack of pages, glowing when it opens
//   hole      a black hole: black ball, glowing disc, a ring of bent light
//   portal    a black pit on the floor with a violet rim
//   web       constellation lines in pink, cyan, red and green, with a flared star where they meet
//   boom      a toon explosion: hard bands of colour with an ink edge, eaten away as it dies. tone 0 fire, 1 galaxy, 2 white smoke
//   crescent  a sharp crescent of light that sweeps out from the head and thins at both ends. dark: a black-violet one
//   flare     a single star with long cross spikes
//   marks     Garoku's logo burning on the chest and back of whoever Death Mark caught
// Everything is pooled and hidden while not in use, so none of it costs anything until Galaxy shows up.
import * as THREE from '/vendor/three/three.module.min.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), c01 = (v) => v < 0 ? 0 : v > 1 ? 1 : v, out = (v) => 1 - (1 - v) ** 3;
const NOISE = `float h3(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fb(vec3 p){return n3(p)*.56+n3(p*2.1+3.7)*.29+n3(p*4.4+9.1)*.15;}`;
// stars in cells (small and sharp), stars with cross spikes, and the deep blue sky with teal and magenta clouds in it
export const GAL = `float sh(vec3 p){return fract(sin(dot(p,vec3(12.9898,78.233,37.719)))*43758.5453);}
float star(vec3 p,float th){vec3 i=floor(p),f=fract(p)-.5;float h=sh(i);vec3 o=(vec3(sh(i+1.3),sh(i+7.1),sh(i+3.7))-.5)*.6;float r=length(f-o);return smoothstep(.09,.0,r)*smoothstep(th,1.,h)*(.65+.35*sin(t*(2.+h*6.)+h*40.));}
vec3 flare3(vec3 p,float th){vec3 i=floor(p),f=fract(p)-.5;float h=sh(i+.7);if(h<th)return vec3(0.);vec3 d=f-(vec3(sh(i+1.9),sh(i+5.3),sh(i+8.1))-.5)*.4;float k=exp(-abs(d.y)*70.)*exp(-abs(d.x)*5.)+exp(-abs(d.x)*70.)*exp(-abs(d.y)*5.)+exp(-dot(d,d)*700.)*2.;float c=sh(i+3.3);vec3 col=c<.35?vec3(.5,.95,1.):c<.6?vec3(1.,.55,.92):c<.85?vec3(1.):vec3(.55,1.,.7);return col*k*(.7+.3*sin(t*3.+h*50.));}
vec3 nebula(vec3 p){float a=fb(p),b=fb(p*2.1+5.),c=fb(p*3.7+11.);vec3 o=vec3(.012,.02,.09);o=mix(o,vec3(.05,.1,.42),smoothstep(.38,.72,a));o=mix(o,vec3(.06,.48,.56),smoothstep(.6,.82,c)*smoothstep(.45,.7,a));o=mix(o,vec3(.55,.12,.55),smoothstep(.62,.85,b)*.8);return o;}`;
const VERT = 'varying vec3 vP,vN,vW;varying vec2 vUv;void main(){vUv=uv;vP=position;vN=normalize(mat3(modelMatrix)*normal);vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}';
const ADD = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending };
const mat = (frag, o = {}) => new THREE.ShaderMaterial({ uniforms: { t: { value: 0 }, a: { value: 0 }, ...o.uniforms }, vertexShader: o.vert || VERT, fragmentShader: 'varying vec3 vP,vN,vW;varying vec2 vUv;uniform float t,a;' + NOISE + GAL + frag, ...o.m });
const PAL = [[1, 0.35, 0.85], [0.35, 0.95, 1], [1, 0.3, 0.3], [0.45, 1, 0.55], [0.75, 0.6, 1]];

export class GalaxyFX {
  constructor(scene, fx, low, logo) {
    this.fx = fx; this.low = low; this.t = 0; this.scene = scene;
    const add = (g, m, order = 3) => { const x = new THREE.Mesh(g, m); x.visible = false; x.frustumCulled = false; x.renderOrder = order; scene.add(x); return x; };
    const item = (m) => ({ m, t: 0, d: 1, s: 1, p: V(), live: 1 });

    // ---- the background ----
    this.space0 = item(add(new THREE.SphereGeometry(1, low ? 32 : 48, low ? 16 : 24), mat(`uniform float kind;uniform vec3 sun;void main(){vec3 d=normalize(vP);vec3 o;float y=dot(d,sun);
      if(kind<.5){o=nebula(d*2.4+vec3(0.,0.,t*.01))*1.2;o+=vec3(.85,.9,1.)*(star(d*110.,.88)+star(d*230.+3.,.9)*.6);o+=flare3(d*26.,.93)*1.4;}
      else if(kind<1.5){float yy=y*.5+.5;o=mix(vec3(.55,.16,.02),vec3(1.,.55,.08),pow(yy,1.5));o=mix(o,vec3(1.,.86,.45),pow(max(y,0.),5.));o+=vec3(1.,.97,.9)*pow(max(y,0.),70.)*3.;
        vec3 ax=normalize(cross(sun,vec3(0.,1.,0.))),ay=cross(ax,sun);float th=atan(dot(d,ay),dot(d,ax));float ry=pow(fb(vec3(th*7.,0.,t*.15)),3.)*smoothstep(-.2,.9,y);o+=vec3(1.,.9,.6)*ry*.9;o+=vec3(1.)*star(d*120.,.93)*(1.-yy)*.8;}
      else if(kind<2.5){float w=t*.5;float k=fb(d*3.+vec3(0.,w,0.))*.7+fb(d*8.-vec3(w))*.3;float end=pow(max(y,0.),4.);o=mix(vec3(.06,.035,.02),vec3(.36,.24,.13),smoothstep(.34,.62,k));o=mix(o,vec3(.85,.74,.55),smoothstep(.62,.72,k)*(.4+.6*end));o+=vec3(1.,.9,.7)*pow(max(y,0.),14.)*1.2;}
      else if(kind<3.5){float th=atan(d.z,d.x)*5.73,i=floor(th),x=fract(th);float h=sh(vec3(i,1.,2.));float lane=smoothstep(.5,.0,abs(x-.5)/(.05+.28*h));float run=fract(d.y*(.8+h)+t*(1.4+h*2.2)+h*7.);float l=lane*smoothstep(0.,.25,run)*smoothstep(1.,.45,run);
        vec3 c1=h<.45?vec3(1.,.3,.9):h<.75?vec3(1.):vec3(.4,.9,1.);o=mix(vec3(.04,.06,.55),vec3(.12,.18,1.),fb(d*3.+t*.2))+c1*l*1.9;o+=vec3(1.,.1,.25)*smoothstep(.7,.85,fb(d*5.-t*.3))*.6;}
      else if(kind<4.5)o=vec3(.6,.62,.75)*star(d*120.,.96)*.5;
      else{vec3 ax=normalize(cross(sun,vec3(0.,1.,0.))),ay=cross(ax,sun);float th=atan(dot(d,ay),dot(d,ax));float ry=smoothstep(.5,.72,fb(vec3(th*11.,0.,t*.3)))*.7+smoothstep(.55,.8,fb(vec3(th*4.,3.,t*.2)))*.5;ry*=smoothstep(-.7,.9,y);o=mix(vec3(.42,.43,.47),vec3(.82,.83,.87),y*.5+.5);o=mix(o,vec3(1.),ry*.8);
        o+=vec3(1.)*star(vec3(d.x*45.,d.y*45.+t*1.6,d.z*45.),.9)*.9;}
      gl_FragColor=vec4(o,1.);}`, { uniforms: { kind: { value: 0 }, sun: { value: V(1, 0.3, 0).normalize() } }, m: { side: THREE.BackSide } }), -1));

    // ---- a cocoon of bone ribs ----
    this.cage0 = item(add(new THREE.SphereGeometry(1, low ? 40 : 64, low ? 24 : 40), mat(`void main(){vec3 p=vP*3.2+vec3(0.,t*.08,0.);vec3 i=floor(p),f=fract(p);float f1=8.,f2=8.;
      for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)for(int z=-1;z<=1;z++){vec3 g=vec3(x,y,z),o=vec3(sh(i+g),sh(i+g+3.1),sh(i+g+7.7));float dd=length(g+o-f);if(dd<f1){f2=f1;f1=dd;}else if(dd<f2)f2=dd;}
      float e=f2-f1,rib=smoothstep(.13,.06,e),edge=smoothstep(.22,.13,e);if(edge<.02)discard;vec3 n=normalize(vN);float l=.35+.65*max(0.,dot(n,normalize(vec3(.3,1.,.2))));
      vec3 col=mix(vec3(.32,.03,.03),vec3(.96,.9,.78)*l,rib);col=mix(col,vec3(.12,.0,.0),smoothstep(.06,.0,e)*.5);gl_FragColor=vec4(col,a);}`, { m: { side: THREE.DoubleSide, transparent: true } }), 2));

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

    // ---- the gift: white, ribbed like a stack of pages. Opening, the grooves glow pink and space shows through ----
    this.box = item(add(new THREE.BoxGeometry(1, 0.82, 1), mat(`uniform float op;void main(){vec3 n=normalize(vN);vec2 e=abs(vUv-.5)*2.;float bev=smoothstep(.8,1.,max(e.x,e.y));float side=1.-abs(n.y);
      float gr=abs(fract(vP.y*13.)-.5)*2.,groove=smoothstep(.55,.95,gr)*side;float l=.72+.22*n.y+.1*n.x-bev*.18;vec3 white=vec3(.97,.97,.99)*l*(1.-groove*.32);
      vec3 hot=mix(vec3(1.,.5,.78),vec3(1.,.9,.97),1.-groove);vec2 sp=gl_FragCoord.xy/360.;vec3 g=nebula(vec3(sp*2.4,t*.06))*1.6+flare3(vec3(sp*14.,1.),.8);
      vec3 col=mix(white,hot*(1.1+.4*sin(t*9.)),smoothstep(.1,.45,op));col=mix(col,g,smoothstep(.75,1.,op)*groove);col+=vec3(1.,.6,.95)*smoothstep(.9,1.,max(e.x,e.y))*op;gl_FragColor=vec4(col,a);}`, { uniforms: { op: { value: 0 } }, m: { transparent: true } }), 4));

    // ---- a black hole ----
    const hg = new THREE.Group(); hg.visible = false; scene.add(hg);
    const core = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 18), new THREE.MeshBasicMaterial({ color: 0x000000 })); core.renderOrder = 3; hg.add(core);
    const disk = new THREE.Mesh(new THREE.RingGeometry(1.2, 3.6, low ? 64 : 128, 2), mat(`void main(){float r=length(vP.xy),th=atan(vP.y,vP.x),w=t*3.2/r;vec2 c=vec2(cos(th-w),sin(th-w));
      float k=fb(vec3(c*r*2.2,r*3.5))*.7+fb(vec3(c*r*6.,r*9.+5.))*.3;float heat=smoothstep(3.6,1.2,r);vec3 col=mix(vec3(.25,.06,.7),vec3(.95,.45,1.),heat);col=mix(col,vec3(1.),heat*heat*heat);
      float dop=.55+.6*(.5+.5*sin(th));float al=smoothstep(1.2,1.36,r)*smoothstep(3.6,2.5,r)*(.35+.9*k)*dop;gl_FragColor=vec4(col*(.6+.8*k),al*a);}`, { m: { ...ADD, side: THREE.DoubleSide } })); disk.renderOrder = 4; disk.frustumCulled = false; hg.add(disk);
    const halo = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat(`void main(){vec2 q=vUv*2.-1.;float r=length(q);float ring=exp(-abs(r-.315)*70.),glow=pow(max(0.,1.-r),3.)*.7*smoothstep(.27,.33,r),arc=exp(-abs(r-.42)*24.)*smoothstep(-.05,.35,q.y)*.9;
      vec3 col=vec3(1.,.95,1.)*ring*1.4+vec3(.45,.25,1.)*glow+vec3(.5,.85,1.)*arc;gl_FragColor=vec4(col,clamp(ring+glow+arc,0.,1.)*a);}`, { m: ADD })); halo.renderOrder = 2; halo.frustumCulled = false; hg.add(halo);
    this.hole0 = { g: hg, core, disk, halo, t: 0, s: 1, tilt: 0.35 };

    // ---- a black pit in the floor with a violet rim ----
    this.portal0 = item(add(new THREE.PlaneGeometry(2, 2), mat(`void main(){vec2 q=vUv*2.-1.;float r=length(q),th=atan(q.y,q.x);float sw=fb(vec3(cos(th-t*2.+r*4.)*2.,sin(th-t*2.+r*4.)*2.,r*3.-t));
      float rr=r+(sw-.5)*.12;float core=smoothstep(.62,.56,rr),rim=exp(-abs(rr-.64)*22.),ring=exp(-abs(r-.78)*90.)*(.6+.4*sin(th*3.+t*4.)),ow=smoothstep(1.,.66,r)*smoothstep(.6,.75,r)*sw;
      vec3 col=vec3(.01,0.,.03)*core+vec3(.62,.3,1.)*rim*1.6+vec3(1.,.9,1.)*ring+vec3(.4,.15,.8)*ow;gl_FragColor=vec4(col,clamp(max(max(core*.96,rim),max(ring,ow*.8)),0.,1.)*a);}`, { m: { transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4 } }), 3));

    // ---- constellation lines, a colour each, with a flared star where they meet ----
    const N = 32; this.webs = [0, 1].map(() => {
      const geo = new THREE.BufferGeometry(), pos = new Float32Array(N * 4 * 3), uv = new Float32Array(N * 4 * 2), col = new Float32Array(N * 4 * 3), idx = [];
      for (let i = 0; i < N; i++) { uv.set([0, -1, 0, 1, 1, -1, 1, 1], i * 8); const b = i * 4; idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); const c = PAL[(i * 3) % PAL.length]; for (let j = 0; j < 4; j++) col.set(c, (b + j) * 3); }
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage)); geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); geo.setAttribute('col', new THREE.BufferAttribute(col, 3)); geo.setIndex(idx);
      const lines = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms: { t: { value: 0 }, a: { value: 0 } }, ...ADD, side: THREE.DoubleSide, vertexShader: 'attribute vec3 col;varying vec3 vC;varying vec2 vUv;void main(){vUv=uv;vC=col;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader: 'varying vec3 vC;varying vec2 vUv;uniform float t,a;void main(){float y=vUv.y*vUv.y,w=exp(-y*7.),core=exp(-y*60.);float fl=.85+.15*sin(t*9.+vUv.x*20.);gl_FragColor=vec4(vC*w*fl*1.3+vec3(1.)*core*.8,w*a);}' }));
      lines.visible = false; lines.frustumCulled = false; lines.renderOrder = 6; scene.add(lines);
      const sg = new THREE.BufferGeometry(), sp = new Float32Array((N + 1) * 3), ss = new Float32Array(N + 1), sc = new Float32Array((N + 1) * 3); for (let i = 0; i <= N; i++) sc.set(i % 3 ? [1, 1, 1] : PAL[(i * 2) % PAL.length], i * 3);
      sg.setAttribute('position', new THREE.BufferAttribute(sp, 3).setUsage(THREE.DynamicDrawUsage)); sg.setAttribute('sz', new THREE.BufferAttribute(ss, 1).setUsage(THREE.DynamicDrawUsage)); sg.setAttribute('col', new THREE.BufferAttribute(sc, 3));
      const stars = new THREE.Points(sg, this._flareM()); stars.visible = false; stars.frustumCulled = false; stars.renderOrder = 7; scene.add(stars);
      return { lines, stars, t: 0, al: 1, w: 0.12, s: 1.2, pts: [], links: null, n: 0 };
    });

    // ---- loose stars with cross spikes ----
    const FN = low ? 40 : 80, fg = new THREE.BufferGeometry(); this.fl = { n: FN, p: new Float32Array(FN * 3), v: new Float32Array(FN * 3), life: new Float32Array(FN), dur: new Float32Array(FN), size: new Float32Array(FN), i: 0 };
    fg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(FN * 3), 3).setUsage(THREE.DynamicDrawUsage)); fg.setAttribute('sz', new THREE.BufferAttribute(new Float32Array(FN), 1).setUsage(THREE.DynamicDrawUsage)); fg.setAttribute('col', new THREE.BufferAttribute(new Float32Array(FN * 3), 3).setUsage(THREE.DynamicDrawUsage));
    this.flares = new THREE.Points(fg, this._flareM()); this.flares.frustumCulled = false; this.flares.renderOrder = 9; this.flares.visible = false; scene.add(this.flares);

    // ---- toon explosions ----
    const bg = new THREE.IcosahedronGeometry(1, low ? 3 : 4);
    this.booms = Array.from({ length: low ? 6 : 10 }, (_, i) => {
      const m = new THREE.ShaderMaterial({ uniforms: { t: { value: 0 }, u: { value: 0 }, sd: { value: i * 7.3 }, tone: { value: 0 } },
        vertexShader: 'varying vec3 vN,vW,vP;uniform float u,sd,t;' + NOISE + 'void main(){vP=position;float n=fb(position*1.8+sd)*.75+fb(position*4.2+sd*2.+t*.6)*.25;vec3 p=position*(1.+(n-.5)*.7+u*.15);vN=normalize(mat3(modelMatrix)*normal);vec4 w=modelMatrix*vec4(p,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
        fragmentShader: 'varying vec3 vN,vW,vP;uniform float u,sd,tone,t;' + NOISE + `void main(){vec3 n=normalize(vN),v=normalize(cameraPosition-vW);float f=max(dot(n,v),0.);float nz=fb(vP*2.6+sd+vec3(0.,t*.8,0.));
          float er=fb(vP*3.1+sd*1.7)*.85+(1.-f)*.35;if(er<u*1.45-.42)discard;float k=f*1.05+(nz-.5)*.55-u*.55+.08;
          vec3 c0,c1,c2,c3,ink;if(tone<.5){c0=vec3(1.,.98,.88);c1=vec3(1.,.82,.2);c2=vec3(1.,.42,.06);c3=vec3(.78,.08,.04);ink=vec3(.14,.02,.01);}
          else if(tone<1.5){c0=vec3(1.,.96,1.);c1=vec3(1.,.5,.9);c2=vec3(.56,.26,1.);c3=vec3(.12,.1,.55);ink=vec3(.03,.01,.1);}
          else{c0=vec3(1.);c1=vec3(.9,.9,.93);c2=vec3(.7,.7,.76);c3=vec3(.48,.48,.55);ink=vec3(.18,.18,.22);}
          vec3 col=k>.82?c0:k>.6?c1:k>.4?c2:k>.22?c3:ink;if(er<u*1.45-.34)col=ink;gl_FragColor=vec4(col,1.);}` });
      const x = add(bg, m, 4); return { m: x, t: 0, d: 1, s: 1, p: V() };
    });

    // ---- sharp crescents ----
    const CS = 40, cg = new THREE.BufferGeometry(), cp = [], cu = [], ci = [];
    for (let i = 0; i <= CS; i++) { const x = i / CS, w = -1.25 + 2.5 * x; for (const [r, v] of [[0.6, 0], [1, 1]]) { cp.push(Math.sin(w) * r, Math.cos(w) * r, 0); cu.push(x, v); } if (i < CS) { const b = i * 2; ci.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); } }
    cg.setAttribute('position', new THREE.Float32BufferAttribute(cp, 3)); cg.setAttribute('uv', new THREE.Float32BufferAttribute(cu, 2)); cg.setIndex(ci);
    this.cres = Array.from({ length: low ? 6 : 10 }, () => {
      const m = new THREE.ShaderMaterial({ uniforms: { u: { value: 0 }, c: { value: new THREE.Color() }, dark: { value: 0 } }, transparent: true, depthWrite: false, side: THREE.DoubleSide,
        vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader: `varying vec2 vUv;uniform float u,dark;uniform vec3 c;void main(){float hd=min(1.,(1.-pow(1.-min(u*3.,1.),2.))*1.03),tl=pow(max(u-.3,0.)/.7,1.3)*1.03;float x=vUv.x;if(x>hd||x<tl)discard;float s=(x-tl)/max(hd-tl,.001);
          float w=pow(sin(3.1416*s),.7)*(.35+.65*s);float y=vUv.y;float body=smoothstep(1.-w,1.-w+.08,y);if(body<.01)discard;float edge=smoothstep(.86,.97,y);
          vec3 col=dark>.5?mix(vec3(.05,0.,.12),c,smoothstep(.75,1.,y)):mix(c,vec3(1.),edge*.9+s*s*.3);float al=body*(1.-smoothstep(.85,1.,u));gl_FragColor=vec4(col*(dark>.5?1.:1.4),al);}` });
      const x = new THREE.Mesh(cg, m); x.visible = false; x.frustumCulled = false; x.renderOrder = 7; x.rotation.order = 'YZX'; scene.add(x); return { m: x, t: 0, d: 1, yaw: 0, tilt: 0, spin: 0 };
    });

    // ---- Garoku's logo, burning on someone ----
    this.logo = logo; this.marks = new Map();
    this.markM = mat(`uniform sampler2D map;void main(){vec4 x=texture2D(map,(vUv-.5)*1.2+.5);float li=smoothstep(.3,.75,x.g)*x.a,hot=smoothstep(.35,.8,x.r)*x.a;float r=length(vUv*2.-1.),pu=.6+.4*sin(t*5.);
      float lg=max(li,hot),disc=smoothstep(.98,.9,r),rim=smoothstep(.07,0.,abs(r-.88))*(.5+.5*pu);vec3 c=vec3(.04,0.,.01)*disc;c=mix(c,vec3(1.,.12,.14)*(1.3+pu*.7),hot);c=mix(c,vec3(1.,.93,.93)*(1.2+pu*.5),li);c+=vec3(1.,.15,.18)*rim*1.6;gl_FragColor=vec4(c,clamp(max(max(lg,disc*.82),rim),0.,1.)*a);}`,
    { uniforms: { map: { value: logo } }, vert: 'varying vec3 vP,vN,vW;varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', m: { transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 } });
    this.markM.uniforms.a.value = 1; this.markG = new THREE.PlaneGeometry(1, 1);
    this.X = V(); this.Y = V(); this.Z = V(); this.C = V(); this.cl = new THREE.Color();
  }
  _flareM() {
    return new THREE.ShaderMaterial({ uniforms: { t: { value: 0 }, a: { value: 1 } }, ...ADD,
      vertexShader: 'attribute float sz;attribute vec3 col;varying vec3 vC;uniform float t;void main(){vC=col;vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=min(sz*(.85+.15*sin(t*7.+position.x*3.))*520./-p.z,420.);}',
      fragmentShader: 'varying vec3 vC;uniform float a;void main(){vec2 q=gl_PointCoord*2.-1.;float f=exp(-abs(q.x)*26.)*exp(-abs(q.y)*2.2)+exp(-abs(q.y)*26.)*exp(-abs(q.x)*2.2)+exp(-dot(q,q)*60.)*2.+exp(-dot(q,q)*9.)*.3;vec3 c=mix(vC,vec3(1.),exp(-dot(q,q)*40.));gl_FragColor=vec4(c*f,f*a);}' });
  }

  // ---- called every frame while you want them ----
  space(p, r, kind = 0, sun = null) { const o = this.space0; o.t = 0.07; o.m.position.copy(p); o.m.scale.setScalar(r); o.m.material.uniforms.kind.value = kind; if (sun) o.m.material.uniforms.sun.value.copy(sun).normalize(); }
  cage(p, r, al = 1) { const o = this.cage0; o.t = 0.07; o.m.position.copy(p); o.m.scale.set(r, r * 1.3, r); o.live = al; }
  // o = { spin, tilt, light (direction it is lit from), al }
  planet(i, p, r, o = {}) { const P = this.planets[i]; P.t = 0.07; P.m.position.copy(p); P.m.scale.setScalar(r); P.live = o.al === undefined ? 1 : o.al; if (o.light) P.m.material.uniforms.L.value.copy(o.light).normalize(); if (o.tilt !== undefined) P.tilt = o.tilt; P.spinRate = o.spin === undefined ? 0.15 : o.spin; }
  sun(i, p, s, tint = 0, al = 1) { const o = this.suns[i]; o.t = 0.07; o.m.position.copy(p); o.s = s; o.live = al; o.m.material.uniforms.tint.value = tint; }
  cube(p, s, open = 0, yaw = 0, al = 1) { const o = this.box; o.t = 0.07; o.m.position.copy(p); o.m.scale.setScalar(s * (1 + 0.08 * open)); o.m.rotation.set(0.12 * open, yaw, 0.06 * open); o.live = al; o.m.material.uniforms.op.value = open; }
  hole(p, r, al = 1, tilt = 0.35) { const h = this.hole0; h.t = 0.07; h.g.position.copy(p); h.s = r; h.live = al; h.tilt = tilt; }
  portal(p, r, al = 1) { const o = this.portal0; o.t = 0.07; o.m.position.set(p.x, p.y + 0.06, p.z); o.m.rotation.set(-Math.PI / 2, 0, this.t * 0.3); o.m.scale.setScalar(r); o.live = al; }
  // pts = star points, links = [[i, j], ...] or null for one line through them in order. k = how much of the drawing is done (0 to 1)
  web(i, pts, links = null, al = 1, w = 0.12, s = 1.2, k = 1) { const W = this.webs[i]; W.t = 0.07; W.pts = pts; W.links = links; W.al = al; W.w = w; W.s = s; W.k = k; }
  // ---- fire and forget ----
  boom(p, r, dur = 0.8, tone = 0) { const o = this.booms.reduce((a, b) => (b.t < a.t ? b : a)); o.p.copy(p); o.m.position.copy(p); o.m.rotation.set(Math.random() * 6, Math.random() * 6, 0); o.s = r; o.t = o.d = dur; o.m.material.uniforms.tone.value = tone; return o; }
  // a lumpy cloud of booms, the biggest in the middle
  cloud(p, r, dur = 0.9, tone = 0, n = 4) { this.boom(p, r, dur, tone); for (let i = 1; i < n; i++) { const w = Math.random() * 6.28, q = r * (0.55 + Math.random() * 0.35); this.boom(V(p.x + Math.cos(w) * q, p.y + (Math.random() - 0.3) * r * 0.6, p.z + Math.sin(w) * q), r * (0.45 + Math.random() * 0.25), dur * (0.7 + Math.random() * 0.4), tone); } }
  nova(p, r, dur = 0.8) { this.cloud(p, r * 0.55, dur, 1, this.low ? 2 : 4); for (let i = 0; i < 6; i++) this.flare(V(p.x + (Math.random() - 0.5) * r, p.y + (Math.random() - 0.3) * r * 0.8, p.z + (Math.random() - 0.5) * r), 1.2 + Math.random() * 1.6, PAL[i % 5], dur * 0.9); }
  // yaw: which way it faces, tilt: turns it in its own plane (0 = arching over the top). o.flat lays it on the floor. r = radius. spin = how far it turns while it's out
  crescent(p, yaw, tilt, r, dur = 0.3, color = 0xff6ad5, o = {}) { const c = this.cres.reduce((a, b) => (b.t < a.t ? b : a)); c.m.position.copy(p); c.yaw = yaw; c.tilt = tilt; c.spin = o.spin === undefined ? 0.9 : o.spin; c.m.scale.set(r, r, r); c.m.material.uniforms.c.value.set(color); c.m.material.uniforms.dark.value = o.dark ? 1 : 0; c.t = c.d = dur; c.side = o.side || 1; c.flat = !!o.flat; }
  flare(p, size = 1.5, col = null, dur = 0.5, vel = null) { const F = this.fl, i = F.i = (F.i + 1) % F.n; F.p.set([p.x, p.y, p.z], i * 3); F.v.set(vel ? [vel.x, vel.y, vel.z] : [0, 0, 0], i * 3); F.life[i] = F.dur[i] = dur; F.size[i] = size; const c = Array.isArray(col) ? col : col == null ? [1, 1, 1] : (this.cl.set(col), [this.cl.r, this.cl.g, this.cl.b]); this.flares.geometry.attributes.col.array.set(c, i * 3); this.flares.geometry.attributes.col.needsUpdate = true; }
  burst(p, n = 6, r = 2, size = 1.4, dur = 0.45) { for (let i = 0; i < n; i++) { const d = V(Math.random() - 0.5, Math.random() - 0.3, Math.random() - 0.5).normalize(); this.flare(V(p.x + d.x * r * 0.3, p.y + d.y * r * 0.3, p.z + d.z * r * 0.3), size * (0.6 + Math.random() * 0.8), PAL[Math.floor(Math.random() * 5)], dur * (0.7 + Math.random() * 0.6), d.multiplyScalar(r * 3)); } }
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
    keep(this.cage0, this.cage0.m, () => { this.cage0.m.material.uniforms.a.value = this.cage0.live; this.cage0.m.rotation.y += dt * 0.25; });
    keep(this.portal0, this.portal0.m, () => { this.portal0.m.material.uniforms.a.value = this.portal0.live; });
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
    // loose stars
    const F = this.fl, fp = this.flares.geometry.attributes.position, fs = this.flares.geometry.attributes.sz; let any = false;
    for (let i = 0; i < F.n; i++) { if (F.life[i] <= 0) { if (fs.array[i]) fs.array[i] = 0; continue; } any = true; F.life[i] -= dt; const k = c01(F.life[i] / F.dur[i]); for (let j = 0; j < 3; j++) { F.p[i * 3 + j] += F.v[i * 3 + j] * dt; F.v[i * 3 + j] *= Math.exp(-dt * 4); } fp.setXYZ(i, F.p[i * 3], F.p[i * 3 + 1], F.p[i * 3 + 2]); fs.array[i] = F.size[i] * Math.min(1, k * 2.5) * (0.6 + 0.4 * k); }
    this.flares.visible = any; if (any) { fp.needsUpdate = fs.needsUpdate = true; this.flares.material.uniforms.t.value = T; }
    for (const o of this.booms) { if (!(o.t > 0)) { if (o.m.visible) o.m.visible = false; continue; } o.t -= dt; const u = 1 - c01(o.t / o.d), U = o.m.material.uniforms; o.m.visible = true; U.t.value = T; U.u.value = u; o.m.scale.setScalar(o.s * (0.3 + 0.75 * out(Math.min(1, u * 2.6)) + 0.12 * u)); }
    for (const c of this.cres) { if (!(c.t > 0)) { if (c.m.visible) c.m.visible = false; continue; } c.t -= dt; const u = 1 - c01(c.t / c.d); c.m.visible = true; c.m.material.uniforms.u.value = u; const sw = c.side * c.spin * (out(u) - 0.5); if (c.flat) c.m.rotation.set(-Math.PI / 2, c.yaw + sw, c.tilt); else c.m.rotation.set(0, c.yaw, c.tilt + sw); }
    this.markM.uniforms.t.value = T;
    for (const [, k] of this.marks) if (k.t > 0) { k.t -= dt; if (k.t <= 0) k.a.visible = k.b.visible = false; }
  }
  stop() { for (const o of [this.space0, this.cage0, this.portal0, ...this.planets, ...this.suns, this.box, this.hole0, ...this.webs]) o.t = 0; }
}
