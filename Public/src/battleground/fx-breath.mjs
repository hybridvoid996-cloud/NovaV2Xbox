// Effects for Last Breath and Dragon Extract:
//   fire    flat-shaded cartoon flames on a few shapes: a spinning shell, a tunnel, a comet, a ring on the floor, a fireball
//   heart   the burning core in his chest
//   hole    the clouds punched open, high above
//   mark    our own brushed mark, burning in the air
//   behind  everything in the background swapped for speed lines, a burning sky, white paper, black or a storm
//   halo    a thick hoop of energy that swells, climbs and tears apart
//   bolt    lightning out of the sky
//   slabs   the whole square split into giant tilted pieces
//   grade   redraws the finished frame as something else: grey, on fire, red ink, pen lines, ink wash. It works on
//           what is really on screen, so every drawing is our own fighters and our own dragon
// One of each, reused, so nothing piles up. Nothing here costs anything while it isn't showing.
import * as THREE from '/vendor/three/three.module.min.js';

const HASH = 'float h1(float p){p=fract(p*.1031);p*=p+33.33;return fract(p*p*2.);}';
const lerp = (a, b, t) => a + (b - a) * t, c01 = (v) => v < 0 ? 0 : v > 1 ? 1 : v, out = (v) => 1 - (1 - v) ** 3, TAU = Math.PI * 2, rnd = (a, b) => a + Math.random() * (b - a), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const NOISE = `float h3(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fb(vec3 p){return n3(p)*.56+n3(p*2.1+3.7)*.29+n3(p*4.4+9.1)*.15;}`;
// five flat colours from ember to white. tone slides it from red fire to purple fire. -1 = Garoku's black and crimson, -2 = Riftbound's blue
const RAMP = `uniform float tone;vec3 ramp(float k){if(tone<-1.5){vec3 r=mix(vec3(.01,.03,.16),vec3(.02,.16,.62),smoothstep(.2,.26,k));r=mix(r,vec3(.12,.48,1.),smoothstep(.42,.48,k));r=mix(r,vec3(.6,.86,1.),smoothstep(.66,.72,k));return mix(r,vec3(1.),smoothstep(.84,.9,k));}if(tone<-.5){vec3 r=mix(vec3(.04,.0,.01),vec3(.42,.0,.02),smoothstep(.2,.26,k));r=mix(r,vec3(.93,.03,.06),smoothstep(.42,.48,k));r=mix(r,vec3(1.,.42,.38),smoothstep(.66,.72,k));return mix(r,vec3(1.),smoothstep(.84,.9,k));}vec3 a=mix(vec3(.36,.02,.0),vec3(.16,.02,.42),tone),b=mix(vec3(.93,.13,.0),vec3(.42,.14,.95),tone),c=mix(vec3(1.,.42,.02),vec3(.66,.38,1.),tone),d=mix(vec3(1.,.8,.26),vec3(.88,.74,1.),tone);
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
    const BAND = `vec4 bands(float z,float th,float N,float go){vec2 c=vec2(cos(th),sin(th));float j=fb(vec3(c*3.4,z*N*.35))*1.5+fb(vec3(c*9.,z*N*.8+4.))*.55,b=z*N+j-t*go,i=floor(b),f=fract(b),m=mod(i,4.);
      vec3 q=m<.5?vec3(.1,.0,.01):m<1.5?vec3(.9,.12,.03):m<2.5?vec3(1.,.46,.04):vec3(1.,.8,.2);if(m>1.4&&f>.72)q=mix(q,vec3(1.,.93,.55),.8);if(m<.5&&f<.3)q=vec3(.45,.02,.0);return vec4(q,m);}`;
    this.tubes = [0, 1].map(() => item(add(new THREE.CylinderGeometry(1, 1, 1, 48, 10, true).rotateX(Math.PI / 2), fire(BAND + `uniform float gap,run,band;void main(){if(band>0.){float z=vUv.y,th=atan(vP.y,vP.x)+z*2.2*sp+t*sp;vec4 q=bands(z,th,band,9.);gl_FragColor=vec4(q.rgb,a*smoothstep(1.,.97,z));return;}float z=vUv.y,th=atan(vP.y,vP.x)+z*2.4*sp+t*1.6*sp;vec2 c=vec2(cos(th),sin(th));
      float k=fb(vec3(c*2.6,z*run-t*9.))*.75+fb(vec3(c*6.,z*run*1.6-t*15.))*.3;float f=smoothstep(gap,gap+.04,k);float e=smoothstep(0.,.1,z)*smoothstep(1.,.86,z);if(f*e<.02)discard;gl_FragColor=vec4(tone>1.5?vec3(1.):ramp((k-gap)*2.6+.2),f*e*a*(tone>1.5?.75:1.));}`, { uniforms: { gap: { value: 0.46 }, run: { value: 5 }, band: { value: 0 } } })))); this.tube = this.tubes[0];
    // a burning star coming down: a long cone of the same hoops, torn open at the edges. Tip at the origin, tail along +z
    const cone = []; for (let i = 0; i <= 20; i++) { const k = i / 20; cone.push(new THREE.Vector2(0.06 + 0.94 * k ** 0.62, k)); }
    this.star = item(add(new THREE.LatheGeometry(cone, 40).rotateX(Math.PI / 2), fire(BAND + `void main(){float z=vP.z,th=atan(vP.y,vP.x)+z*3.+t*2.;vec2 c=vec2(cos(th),sin(th));float k=fb(vec3(c*4.,z*5.+t*14.));if(k<.1+z*.62)discard;vec4 q=bands(z,th,9.,-13.);gl_FragColor=vec4(q.rgb,a);}`)));

    // flat drawings that always face you. kind: 0 jagged star burst, 1 ragged disc, 2 four point flare
    this.sparks = [0, 1, 2, 3].map(() => item(add(new THREE.PlaneGeometry(2, 2), fire(HASH + `uniform float kind,sd;uniform vec3 c0,c1,c2;
      float sp1(float th,float N,float s){float a=(th/6.28318+.5)*N,i=floor(a),f=abs(fract(a)-.5)*2.;return pow(1.-f,1.35)*(.3+.7*h1(i*7.3+s));}
      void main(){vec2 q=vUv*2.-1.;float r=length(q),th=atan(q.y,q.x),s=sd+floor(t*14.)*.37;
      if(kind<.5){float R=.2+.78*max(sp1(th,15.,s),max(sp1(th+.4,9.,s+4.)*.9,sp1(th+1.,26.,s+9.)*.66));float k=r/R;if(k>1.)discard;vec3 c=k<.42?c2:k<.7?c1:c0;gl_FragColor=vec4(c,a);}
      else if(kind<1.5){float e=fb(vec3(cos(th)*3.,sin(th)*3.,t*2.))*.16,R=.84+e;if(r>R||r<.2)discard;float k=r/R;gl_FragColor=vec4(k>.66+e*.4?c0:mix(c1,c2,smoothstep(.66,.3,k)),a*smoothstep(.2,.34,r));}
      else{vec2 d=abs(q);float v=smoothstep(1.,.0,pow(d.x,.5)+pow(d.y,.5))*1.7+smoothstep(.2,.0,r)*.8;gl_FragColor=vec4(mix(c0,c2,smoothstep(.35,.95,v)),min(1.,v)*a);}}`, { uniforms: { kind: { value: 0 }, sd: { value: 0 }, c0: { value: new THREE.Color() }, c1: { value: new THREE.Color() }, c2: { value: new THREE.Color() } } }), 7)));

    // crescents of flame (or of white wind) that sweep round
    const ap = [], au = [], ai = []; for (let i = 0; i <= 40; i++) { const k = i / 40, w = -2.1 + 4.2 * k, th = Math.sin(Math.PI * k) ** 0.7; for (const s of [0, 1]) { const r = 1 - s * 0.3 * th; ap.push(Math.sin(w) * r, 0.06 * (s - 0.5) * th, Math.cos(w) * r); au.push(k, s); } if (i < 40) { const n = i * 2; ai.push(n, n + 1, n + 2, n + 2, n + 1, n + 3); } }
    const arcG = new THREE.BufferGeometry(); arcG.setAttribute('position', new THREE.Float32BufferAttribute(ap, 3)); arcG.setAttribute('uv', new THREE.Float32BufferAttribute(au, 2)); arcG.setIndex(ai); arcG.computeVertexNormals();
    this.arcs = Array.from({ length: low ? 6 : 10 }, () => item(add(arcG, fire(`uniform float sd;void main(){float x=vUv.x,y=vUv.y,hd=u*1.9;float in1=smoothstep(hd,hd-.1,x)*smoothstep(hd-1.15,hd-.75,x);float k=fb(vec3(x*7.-t*2.,y*1.6,sd))*.75+fb(vec3(x*22.,y*3.,sd+4.))*.35;float cut=.3+.34*y+(1.-in1)*.8;float f=smoothstep(cut,cut+.05,k);if(f<.02)discard;
      gl_FragColor=tone>1.5?vec4(vec3(1.),f*a*.6):vec4(ramp((k-cut)*1.5+.34+.3*(1.-y)),f*a);}`, { uniforms: { sd: { value: 0 } } }), 4)));

    // a wall of light standing on the floor. c = the colour at its edges
    this.pillars = [0, 1, 2, 3, 4, 5].map(() => item(add(new THREE.CylinderGeometry(1, 1, 1, 48, 1, true).translate(0, 0.5, 0), fire(`uniform vec3 c;void main(){float y=vUv.y,th=atan(vP.z,vP.x);vec2 d=vec2(cos(th),sin(th));float f=abs(dot(normalize(vN),normalize(vE)));float s=fb(vec3(d*9.,y*1.3-t*5.))*.7+fb(vec3(d*24.,y*2.-t*8.))*.3;float k=f*1.05+(s-.5)*.75-y*.25;
      vec3 q=mix(c*.8,c,smoothstep(.18,.22,k));float cool=step(c.r,c.b);q=mix(q,mix(c,mix(vec3(1.,.82,.3),vec3(.82,.66,1.),cool),.7),smoothstep(.42,.47,k));q=mix(q,mix(vec3(1.,.97,.86),vec3(.98,.95,1.),cool),smoothstep(.66,.72,k));float al=smoothstep(.02+u*.75,.12+u*.75,k+.1)*smoothstep(1.,.55,y+(s-.5)*.5);if(al<.02)discard;gl_FragColor=vec4(q,al*a);}`, { uniforms: { c: { value: new THREE.Color() } } }), 4)));

    // hoops of energy: a ring with a wall, so you see the inside and the outside of it
    const hp = []; for (let i = 0; i <= 8; i++) { const k = i / 8, w = Math.PI * k; hp.push(new THREE.Vector2(0.84 + 0.2 * Math.sin(w), -0.34 * Math.cos(w))); }
    const hoop = new THREE.LatheGeometry(hp, low ? 48 : 80);
    this.halos = Array.from({ length: low ? 7 : 12 }, () => item(add(hoop, fire(`uniform float sd;void main(){float y=vUv.y,th=atan(vP.z,vP.x);vec2 c=vec2(cos(th-t*sp),sin(th-t*sp));float k=fb(vec3(c*3.2,y*1.6-t*1.5+sd))*.7+fb(vec3(c*11.,y*3.-t*3.+sd))*.4;float b=1.-abs(y-.5)*2.;
      float q=b*.95+(k-.55)*1.25+.12-u*.62;if(q<.1)discard;gl_FragColor=vec4(ramp(q*.95+.12),a*smoothstep(.1,.2,q));}`, { uniforms: { sd: { value: 0 } } }), 4)));
    // lightning: one jagged line with a branch, redrawn many times a second
    this.bolts = Array.from({ length: low ? 4 : 7 }, () => item(add(new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0), fire(`uniform float sd;float pa(float y,float s){return (n3(vec3(y*3.,s,1.))-.5)*.9+(n3(vec3(y*9.,s,4.))-.5)*.34+(n3(vec3(y*26.,s,7.))-.5)*.12;}
      void main(){float y=vUv.y,x=(vUv.x-.5)*2.,s=sd+floor(t*22.)*.31,e=smoothstep(0.,.12,y),p0=pa(y,s)*e*.8;float d=abs(x-p0);float yb=.62,br=step(y,yb)*smoothstep(.12,.3,y);float d2=abs(x-p0-(yb-y)*(1.1*sign(sin(sd*9.)))-(n3(vec3(y*14.,s,2.))-.5)*.2*(yb-y)*4.);
      float co=max(smoothstep(.05,.022,d),smoothstep(.028,.01,d2)*br),gl=max(exp(-d*8.),exp(-d2*13.)*br*.6);vec3 c=mix(ramp(.5),vec3(1.),co);float al=max(co,gl*.75)*smoothstep(1.,.85,abs(x));if(al<.02)discard;gl_FragColor=vec4(c,al*a);}`, { uniforms: { sd: { value: 0 } } }), 4)));

    // our mark, burning in the air
    this.markT = markTexture(); this.mark = item(add(new THREE.PlaneGeometry(2, 2), fire(`uniform sampler2D tex;void main(){vec2 q=vUv;vec2 w=vec2(fb(vec3(q*5.,t*1.6)),fb(vec3(q*5.+4.,t*1.6)))-.5;float m=texture2D(tex,q+w*.05).r;float g=0.;for(int i=1;i<6;i++){float f=float(i);g+=texture2D(tex,vec2((q.x-.5)/(1.+f*.09)+.5,q.y)+w*.12).r*(1.-f*.16);g+=texture2D(tex,q+vec2(0.,-.03*f)+w*.14).r*(1.-f*.16);}g*=.2;
      float fl=fb(vec3(q.x*6.,q.y*5.-t*4.,2.));float r=length((q-.5)*2.);float hz=smoothstep(1.,.2,r+(fl-.5)*.5)*.62;vec3 c=mix(vec3(.72,.02,.0),vec3(1.,.12,.03),smoothstep(.1,.7,g+fl*.4));c=mix(c,vec3(1.,.5,.12),smoothstep(.4,.6,m));c=mix(c,vec3(1.,.9,.55),smoothstep(.35,.7,m*fl*1.5));gl_FragColor=vec4(c,max(max(m,min(1.,g*(.6+fl))),hz)*a*smoothstep(1.,.85,r));}`, { uniforms: { tex: { value: this.markT } } }), 2));

    // light running round a dark pit in the floor
    this.pool = item(add(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ uniforms: { t: { value: 0 }, a: { value: 0 }, u: { value: 0 } }, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5, vertexShader: 'varying vec2 vUv;void main(){vUv=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: 'varying vec2 vUv;uniform float a,t,u;' + NOISE + `void main(){vec2 q=vUv;float r=length(q),th=atan(q.y,q.x);if(r>1.)discard;vec2 c=vec2(cos(th-t*3.+r*3.),sin(th-t*3.+r*3.));float w=fb(vec3(c*2.2,r*9.-t*2.));float cr=smoothstep(.045,.0,abs(fb(vec3(q*5.,3.))-.5))*smoothstep(.75,.1,r);float dk=smoothstep(.62,.12,r+(w-.5)*.2);
      vec3 col=vec3(.07,.05,.12);float al=dk*.88;col=mix(col,vec3(.02,.0,.06),cr);al=max(al,cr*.9);
      for(int i=0;i<3;i++){float f=float(i),R=.5+.17*f,tt=th-t*(5.-f*1.2)+f*2.1,arc=smoothstep(-.35,.75,cos(tt));float l=smoothstep(.075,.0,abs(r-R+.03*sin(th*3.+t*4.)))*arc;vec3 k=mix(vec3(.28,.22,1.),vec3(.62,.36,1.),w);k=mix(k,vec3(1.),smoothstep(.6,1.,l)*.8);col=mix(col,k,l);al=max(al,l);}
      float sm=smoothstep(.45,.7,w)*smoothstep(.28,.5,r)*smoothstep(1.,.7,r)*.65;col=mix(col,vec3(.55,.4,1.),sm*(1.-dk));al=max(al,sm);gl_FragColor=vec4(col,al*a);}` }), 0));

    // everything behind them swapped for something else. 0 speed lines, 1 burning sky, 2 white, 3 black, 4 purple storm, 5 red storm
    this.behind = item(add(new THREE.SphereGeometry(1, 32, 20), new THREE.ShaderMaterial({ uniforms: { t: { value: 0 }, a: { value: 0 }, u: { value: 0 }, kind: { value: 0 }, dir: { value: V(0, 1, 0) } }, side: THREE.BackSide, vertexShader: 'varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: 'varying vec3 vP;uniform float t,kind;uniform vec3 dir;' + NOISE + `void main(){vec3 p=normalize(vP);vec3 o;if(kind<.5){float y=dot(p,dir);vec3 r=normalize(p-dir*y);float k=fb(r*7.+dir*(y*.8+t*5.)),q=fb(r*19.+dir*(y+t*9.));o=mix(vec3(.05,.04,.16),vec3(.11,.09,.36),smoothstep(.42,.5,k));o=mix(o,vec3(.2,.2,.52),smoothstep(.62,.66,q));o=mix(o,vec3(.86,.88,1.),smoothstep(.74,.77,q));}
      else if(kind<1.5){float k=fb(vec3(p.x*3.,p.y*5.-t*.12,p.z*3.))*.7+fb(vec3(p*9.+t*.1))*.3;float h=p.y+ (k-.5)*.5;o=mix(vec3(1.,.83,.3),vec3(1.,.58,.12),smoothstep(-.05,.14,h));o=mix(o,vec3(.97,.36,.07),smoothstep(.14,.4,h));o=mix(o,vec3(.8,.14,.05),smoothstep(.42,.75,h));}
      else if(kind>5.5){float y=dot(p,dir),an=acos(clamp(y,-1.,1.)),d=an-.36;vec3 r=normalize(p-dir*y+vec3(1e-4));float k=fb(p*3.5+vec3(0.,0.,t*.15)),ry=fb(r*8.+vec3(t*.8))*.7+fb(r*21.-vec3(t*1.3))*.3;o=mix(vec3(.004,.008,.04),vec3(.03,.07,.24),smoothstep(.35,.75,k));o+=vec3(.1,.22,.75)*smoothstep(.55,.95,ry)*exp(-abs(d)*3.)*1.2;o+=vec3(.25,.5,1.)*exp(-abs(d)*16.)*(.7+.6*ry);o+=vec3(.85,.93,1.)*exp(-d*d*1400.)*1.3;o+=vec3(.55,.75,1.)*step(an,.36)*(.18+.5*smoothstep(.15,.36,an))*(.8+.4*k);o+=vec3(1.)*exp(-an*an*60.)*.5;o+=vec3(.8,.9,1.)*smoothstep(.93,.99,n3(p*150.))*.9;}
      else if(kind>3.5){float h=abs(p.y)+.22,w=t*.35+1.3/h*.35;vec2 q=mat2(cos(w),-sin(w),sin(w),cos(w))*p.xz/h;float k=fb(vec3(q*1.5,t*.25))*.65+fb(vec3(q*4.2,t*.5+3.))*.35,r=kind-4.;float fl=smoothstep(.6,.85,n3(vec3(t*3.1,2.,5.)));vec3 a=mix(vec3(.035,.01,.1),vec3(.09,.0,.015),r),b=mix(vec3(.2,.06,.46),vec3(.45,.03,.03),r),c=mix(vec3(.52,.24,.98),vec3(1.,.26,.06),r),d=mix(vec3(.93,.82,1.),vec3(1.,.82,.5),r);
        o=mix(a,b,smoothstep(.36,.5,k));o=mix(o,c,smoothstep(.53,.64,k)*(.75+.25*fl));o=mix(o,d,smoothstep(.66,.74,k)*(.35+.65*fl));o=mix(o,mix(b,c,.35),smoothstep(.2,.0,abs(p.y))*.7);}
      else o=kind<2.5?vec3(1.):vec3(0.);gl_FragColor=vec4(o,1.);}` }), -1));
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
    this.heart = item(add(new THREE.PlaneGeometry(2, 2), fire(`uniform float hot;void main(){vec2 q=vUv*2.-1.;float r=length(q),w=fb(vec3(q*2.4,t*.9));vec2 hq=vec2(q.x*.94+q.y*.22,q.y*.94-q.x*.22)*1.12;float hb=min(min(length((hq-vec2(-.19,.2))*vec2(1.,.95))-.36,length((hq-vec2(.2,.24))*vec2(1.05,1.))-.31),length((hq-vec2(.04,-.14))*vec2(1.15+max(0.,-hq.y)*1.1,.74))-.36);hb=min(hb,length((hq-vec2(.02,.62))*vec2(1.6,.8))-.13);float body=.58+hb*1.5+(w-.5)*.08;float v=fb(vec3(q*4.6+w*1.6,t*.7+4.));float vein=smoothstep(.08,.0,abs(v-.5));
      float shn=smoothstep(.5,.62,fb(vec3(q*3.2+vec2(.4,-.5),1.)))*smoothstep(.45,.2,body);vec3 cold=mix(vec3(.42,.0,.14),vec3(1.,.07,.36),smoothstep(.56,.2,body+.12*q.x-.16*q.y));cold=mix(cold,vec3(.62,.0,.24),vein*.5);cold=mix(cold,vec3(1.,.55,.72),shn*.8);float core=smoothstep(.62,.54,body);float glow=pow(max(0.,1.-r),2.4);
      float fl=fb(vec3(q.x*3.,q.y*2.2-t*3.4,t));float fire=smoothstep(.02,.12,fl*1.25-r*.95-.02)*hot;vec3 col=mix(cold*core+vec3(1.,.08,.3)*glow*.55,ramp(fl*1.3-r*.5+.15),fire);float al=max(core,max(glow*.75,fire));gl_FragColor=vec4(col,al*a);}`, { uniforms: { hot: { value: 0 } } }), 6));

    // clouds with a hole blown through them
    this.hole = item(add(new THREE.PlaneGeometry(2, 2).rotateX(Math.PI / 2), new THREE.ShaderMaterial({ uniforms: { t: { value: 0 }, a: { value: 0 }, u: { value: 0 } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: 'varying vec2 vUv;uniform float t,a,u;' + NOISE + `void main(){vec2 q=vUv*2.-1.;float r=length(q),th=atan(q.y,q.x);float s=r*7.-t*.35;vec2 c=vec2(cos(th+r*1.6),sin(th+r*1.6));float k=fb(vec3(c*2.8,s))*.7+fb(vec3(q*9.,t*.1))*.3;float hole=.06+.24*u;
      float f=smoothstep(.34,.62,k+smoothstep(hole+.24,hole+.02,r)*.34)*smoothstep(hole*.75,hole+.05,r+(k-.5)*.12)*smoothstep(1.,.55,r);vec3 col=mix(vec3(.7,.76,.88),vec3(1.),smoothstep(.45,.75,k));gl_FragColor=vec4(col,f*a);}` }), 1));

    // ---- the square in pieces ----
    const N = 6, top = new THREE.MeshStandardMaterial({ color: 0xb9b6be, map: slabMap(), roughness: 0.95 }), side = new THREE.MeshStandardMaterial({ color: 0x35323c, roughness: 1, flatShading: true }); top.map.wrapS = top.map.wrapT = THREE.RepeatWrapping; top.map.repeat.set(0.045, 0.045);
    this.slabs = Array.from({ length: N }, (_, i) => {
      const a0 = i / N * TAU, a1 = (i + 1) / N * TAU, am = (a0 + a1) / 2, sh = new THREE.Shape(), P = (w, r) => [Math.sin(w) * r, Math.cos(w) * r], in0 = [9, 15, 11, 20, 8, 16][i], pts = [P(am - 0.06, in0)], g0 = 0.1 + 0.05 * (i % 2); for (const k of [0.3, 0.62, 1]) { const w = a0 + g0 * (1.25 - k) + 0.035 * ((i + k * 10) % 2 - 0.5); pts.push(P(w + (k < 0.4 ? 0.14 : 0), 80 * k)); } for (const k of [0.34, 0.67]) pts.push(P(a0 + (a1 - a0) * k, 80 * (1 + 0.05 * ((i * 3 + k * 9) % 2 - 0.5)))); for (const k of [1, 0.62, 0.3]) pts.push(P(a1 - g0 * (1.25 - k) - (k < 0.4 ? 0.14 : 0), 80 * k));
      pts.forEach((p, n) => (n ? sh.lineTo(...p) : sh.moveTo(...p))); sh.closePath(); const g = new THREE.ExtrudeGeometry(sh, { depth: 6, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, -6, 0); const m = new THREE.Mesh(g, [top, side]); m.visible = false; m.frustumCulled = false; m.receiveShadow = true; m.castShadow = !low; scene.add(m);
      return { m, ax: V(-Math.cos(am), 0, -Math.sin(am)), tilt: [0.05, 0.085, 0.04, 0.1, 0.06, 0.075][i], lift: [0.5, 1, 0.3, 1.4, 0.7, 0.4][i], w: i * 0.018 };
    });
    this.slab = { t: 0, d: 1, p: V(), on: false };
    this.scar = item(add(new THREE.CircleGeometry(1, 48).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ uniforms: { a: { value: 0 }, t: { value: 0 }, u: { value: 0 } }, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, vertexShader: 'varying vec2 vUv;void main(){vUv=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: 'varying vec2 vUv;uniform float a,t;' + NOISE + 'void main(){float r=length(vUv),th=atan(vUv.y,vUv.x);vec2 c=vec2(cos(th),sin(th));float e=.62+.36*fb(vec3(c*5.,2.));float k=fb(vec3(vUv*8.,1.));float f=smoothstep(e,e-.1,r);float g=smoothstep(.05,.0,abs(fb(vec3(vUv*6.,5.))-.5))*smoothstep(.75,.2,r);gl_FragColor=vec4(mix(vec3(.035,.03,.045)+k*.05,vec3(1.,.28,.03),g*a*a*.9),f*min(1.,a*1.6)*.94);}' }), 0));

    // ---- the redraw ----
    this.grading = { mode: 0, k: 0, to: 0, rate: 9, seed: 0, p: 0, v: new THREE.Vector2(), hold: 0 }; this.tex = null;
    const one = POST.split(/(?:\}else )?if\(mode==(\d+)\)\{/), tail = '}\ngl_FragColor=', last = one.length - 1, end = one[last].lastIndexOf(tail), foot = one[last].slice(end + 2); one[last] = one[last].slice(0, end);      // a small program for each look: one big one takes slow computers ages to get ready
    const U = this.postU = { tex: { value: null }, mk: { value: this.markT }, res: { value: new THREE.Vector2(1, 1) }, mode: { value: 0 }, k: { value: 0 }, t: { value: 0 }, sd: { value: 0 }, p: { value: 0 }, asp: { value: 1 }, ctr: { value: new THREE.Vector2(0.5, 0.5) } };
    this.looks = {}; for (let i = 1; i < one.length; i += 2) this.looks[one[i]] = new THREE.ShaderMaterial({ uniforms: U, depthTest: false, depthWrite: false, toneMapped: false, vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: one[0] + '{' + one[i + 1] + '}\n' + foot });
    this.post = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.looks[1]);
    this.post.frustumCulled = false; this.postS = new THREE.Scene(); this.postS.add(this.post); this.postC = new THREE.Camera(); this.sz = new THREE.Vector2();
    this.Q = new THREE.Quaternion(); this.S = V(); this.X = V(); this.Y = V();
  }

  _on(o, p, s, dur, tone = 0) { if (p) { o.p.copy(p); o.m.position.copy(p); } o.s = s; o.t = o.d = dur; o.obj = null; const U = o.m.material.uniforms; if (U.tone) U.tone.value = tone; return o; }
  _idle(l) { return l.reduce((a, b) => (b.t < a.t ? b : a)); }
  // winds up around someone and bursts outward. obj = it follows this
  shell(p, r, dur, tone = 0, obj = null) { const o = this._on(this._idle(this.shells), p, r, dur, tone); o.obj = obj; o.m.material.uniforms.sp.value = rnd(0.8, 1.3); return o; }
  // stays until you stop calling it: a tunnel from a to b
  tunnel(a, b, r, al = 1, tone = 0, gap = 0.46, spin = 1) { const o = this.tube; this._on(o, null, 1, 0.09, tone); this._lay(o, a, b, r, al, gap, spin, 0); }
  // also while you keep calling it: fire wrapped around something flying along dir
  comet(p, dir, s, len = 1, al = 1, tone = 0) { for (const o of this.comets) { this._on(o, p, 1, 0.07, tone); o.live = al; o.m.lookAt(this.X.copy(p).add(dir)); } this.comets[0].m.scale.set(s, s, s * len); this.comets[1].m.scale.set(s * 1.35, s * 1.35, s * len * 1.12); }
  wall(p, r, h, dur, tone = 0) { const o = this._on(this._idle(this.walls), p, r, dur, tone); o.h = h; o.m.position.y = this.fx.ground(p.x, p.z) - 0.1; return o; }
  ball(p, r, dur, tone = 0, up = 1) { const o = this._on(this._idle(this.balls), p, r, dur, tone); o.up = up; o.m.rotation.y = Math.random() * 6; return o; }
  // the core. pos = where, s = size, hot 0..1 = how much of it is burning
  core(p, s, hot, al = 1) { const o = this.heart; this._on(o, p, s, 0.07); o.live = al; o.m.material.uniforms.hot.value = hot; }
  clouds(p, r, dur) { this._on(this.hole, p, r, dur); }
  // the whole square splits away from p. yaw turns the crack
  breakFloor(p, dur, yaw = 0) { const w = this.slab; w.t = 0; w.d = dur; w.on = true; w.p.copy(p); w.p.y = this.fx.ground(p.x, p.z); for (const q of this.slabs) { q.m.visible = true; q.m.position.copy(w.p); q.yaw = yaw; } this._on(this.scar, p, 84, dur); this.scar.m.position.y = w.p.y + 0.14; }
  // white wind in a tunnel round a to b. Call every frame, like tunnel
  wind(a, b, r, al = 1, gap = 0.6, spin = 2) { const o = this.tubes[1]; this._on(o, null, 1, 0.09, 2); this._lay(o, a, b, r, al, gap, spin, 0); }
  _lay(o, a, b, r, al, gap, spin, band) { o.live = al; o.m.position.copy(a).lerp(b, 0.5); o.m.lookAt(b); const L = a.distanceTo(b), U = o.m.material.uniforms; o.m.scale.set(r, r, L); U.gap.value = gap; U.run.value = L / r * 0.55; U.sp.value = spin; U.band.value = band; }
  // a tunnel of thick jagged hoops. n = how many
  hoops(a, b, r, n = 14, spin = 0.6) { const o = this.tubes[0]; this._on(o, null, 1, 0.09); this._lay(o, a, b, r, 1, 0.4, spin, n); }
  // the falling star: tip = where its point is, dir = the way it goes, r = how wide, L = how long. Every frame
  meteor(tip, dir, r, L, al = 1) { const o = this.star; this._on(o, tip, 1, 0.08); o.live = al; o.m.lookAt(this.X.copy(tip).sub(dir)); o.m.scale.set(r, r, L); }
  // a drawing at p. c = [edge, middle, heart] colours. o: kind, roll, grow, wide, behind (true = things can stand in front of it)
  spark(p, s, dur, c = [0xe8200a, 0xff7a1c, 0xffe7a8], q = {}) { const o = this._on(this._idle(this.sparks), p, s, dur), U = o.m.material.uniforms; U.kind.value = q.kind || 0; U.sd.value = Math.random() * 40; [U.c0, U.c1, U.c2].forEach((u, i) => u.value.setHex(c[i], THREE.LinearSRGBColorSpace)); o.roll = q.roll === undefined ? Math.random() * 6 : q.roll; o.grow = q.grow === undefined ? 0.35 : q.grow; o.wide = q.wide || 1; o.m.material.depthTest = !!q.behind; o.m.renderOrder = q.behind ? 2 : 7; return o; }
  // a crescent round p. rx, ry, rz = how it is turned. tone 2 = white wind
  arc(p, r, dur, rx, ry, rz, tone = 0, go = null) { const o = this._on(this._idle(this.arcs), p, r, dur, tone); o.m.rotation.set(rx, ry, rz, 'YXZ'); o.m.material.uniforms.sd.value = Math.random() * 30; o.go = go; return o; }
  pillar(p, r, h, dur, color = 0xff8a30) { const o = this._on(this._idle(this.pillars), p, r, dur); o.h = h; o.m.position.y = this.fx.ground(p.x, p.z) - 0.2; o.m.material.uniforms.c.value.setHex(color, THREE.LinearSRGBColorSpace); return o; }
  // a hoop of energy round p, growing r0 to r1. o: tone 0 fire 1 purple, rise = how fast it climbs, tilt, thick, wait, spin
  halo(p, r0, r1, dur, o = {}) { const h = this._on(this._idle(this.halos), p, r0, dur, o.tone === undefined ? 1 : o.tone), U = h.m.material.uniforms; h.r1 = r1; h.rise = o.rise || 0; h.thick = o.thick || 1; h.wait = o.wait || 0; U.sp.value = o.spin === undefined ? 1.5 : o.spin; U.sd.value = Math.random() * 30; if (o.dir) h.m.quaternion.setFromUnitVectors(this.Y.set(0, 1, 0), this.X.copy(o.dir).normalize()); else h.m.rotation.set(rnd(-1, 1) * (o.tilt || 0), 0, rnd(-1, 1) * (o.tilt || 0)); return h; }
  // lightning standing on p
  bolt(p, h, w, dur = 0.26, tone = 1) { const o = this._on(this._idle(this.bolts), p, w, dur, tone); o.h = h; o.m.material.uniforms.sd.value = Math.random() * 60; return o; }
  // our mark in the air, facing the camera. Every frame
  sign(p, s, al = 1) { const o = this.mark; this._on(o, p, s, 0.08); o.live = al; }
  floorLight(p, r, dur) { const o = this._on(this.pool, p, r, dur); o.m.position.y = this.fx.ground(p.x, p.z) + 0.2; }
  // swap what is behind them. Every frame. kind: 0 speed lines along dir, 1 burning sky, 2 white, 3 black, 4 purple storm, 5 red storm
  back(kind, p, r, dir = null) { const o = this.behind; this._on(o, p, r, 0.05); o.m.material.uniforms.kind.value = kind; if (dir) o.m.material.uniforms.dir.value.copy(dir).normalize(); }
  // mode: 1 grey 2 on fire 3 red ink 4 pen lines 5 ink wash 6 red horizon 10 cross of light 11 ink splat 12 our mark 13 hot dust 14 black shapes in fire 15 red over blue 16 deep space 17 Riftbound's impact frame (o.w = where in the world it happened). Eases to `to`; snap = right away
  grade(mode, to = 1, rate = 9, o = {}) { const g = this.grading; if (mode && mode !== g.mode) { g.mode = mode; g.k = 0; g.seed = Math.random() * 40; } g.to = to; g.rate = rate; if (o.snap) g.k = to; if (o.p !== undefined) g.p = o.p; if (o.at) g.v.copy(o.at); if (o.w) g.w = o.w.clone(); else if (mode && mode !== 17) g.w = null; if (o.seed !== undefined) g.seed = o.seed; g.hold = o.hold === undefined ? 0 : o.hold; }
  stop() { for (const l of [this.shells, this.walls, this.balls, this.comets, this.tubes, this.sparks, this.arcs, this.pillars, this.halos, this.bolts, [this.star, this.mark, this.pool, this.behind, this.heart, this.hole]]) for (const o of l) o.t = Math.min(o.t, 0.12); this.grade(0, 0, 9); if (this.slab.on) this.slab.t = Math.max(this.slab.t, this.slab.d - 1); }

  update(dt, cam) {
    this.t += dt; this.cam = cam; const T = this.t;
    const run = (o, f) => { if (!(o.t > 0)) { if (o.m.visible) o.m.visible = false; return; } o.t -= dt; const u = 1 - c01(o.t / o.d), U = o.m.material.uniforms; o.m.visible = true; U.t.value = T; U.u.value = u; f(u, U); };
    for (const o of this.shells) run(o, (u, U) => { if (o.obj) o.obj.getWorldPosition(o.m.position); o.m.scale.setScalar(o.s * (0.3 + 0.7 * out(Math.min(1, u * 1.6)))); o.m.scale.y *= 0.86; U.a.value = Math.min(1, u * 5) * Math.min(1, (1 - u) * 3); });
    for (const o of this.tubes) run(o, (u, U) => { U.a.value = o01(o) * o.live; });
    for (const o of this.comets) run(o, (u, U) => { U.a.value = o01(o) * o.live; });
    for (const o of this.walls) run(o, (u, U) => { const w = o.s * (0.45 + 0.6 * out(Math.min(1, u * 2))); o.m.scale.set(w, o.h * Math.min(1, u * 7) * (1 - u * 0.45), w); U.a.value = Math.min(1, (1 - u) * 2.4); });
    for (const o of this.balls) run(o, (u, U) => { const k = o.s * (0.25 + 0.8 * out(Math.min(1, u * 1.9))); o.m.scale.set(k, k * (1 + (o.up - 1) * out(u)), k); o.m.position.y = o.p.y + (o.up - 1) * o.s * 0.5 * out(u); U.a.value = Math.min(1, (1 - u) * 3); });
    run(this.heart, (u, U) => { const o = this.heart; o.m.quaternion.copy(cam.quaternion); o.m.scale.setScalar(o.s); U.a.value = o01(o) * o.live; });
    run(this.hole, (u, U) => { const o = this.hole; o.m.scale.setScalar(o.s); U.u.value = out(Math.min(1, u * 1.8)); U.a.value = Math.min(1, u * 8) * Math.min(1, (1 - u) * 3); });
    run(this.scar, (u, U) => { const o = this.scar; o.m.scale.setScalar(o.s * Math.min(1, 0.6 + u * 6)); U.a.value = Math.min(1, (1 - u) * 3); });
    run(this.star, (u, U) => { U.a.value = o01(this.star) * this.star.live; });
    run(this.mark, (u, U) => { const o = this.mark; o.m.quaternion.copy(cam.quaternion); o.m.scale.setScalar(o.s); U.a.value = o01(o) * o.live; });
    for (const o of this.sparks) run(o, (u, U) => { const k = o.s * (1 - o.grow + o.grow * out(Math.min(1, u * 2.5))); o.m.quaternion.copy(cam.quaternion).multiply(this.Q.setFromAxisAngle(this.Y.set(0, 0, 1), o.roll)); o.m.scale.set(k * o.wide, k, k); U.a.value = Math.min(1, (1 - u) * 4); });
    for (const o of this.arcs) run(o, (u, U) => { if (o.go) o.m.position.addScaledVector(o.go, dt); const k = o.s * (0.75 + 0.4 * u); o.m.scale.setScalar(k); U.a.value = Math.min(1, (1 - u) * 3); });
    for (const o of this.pillars) run(o, (u, U) => { const w = o.s * (0.55 + 0.5 * out(Math.min(1, u * 3))); o.m.scale.set(w, o.h * out(Math.min(1, u * 6)), w); U.u.value = u * u; U.a.value = Math.min(1, (1 - u) * 4); });
    for (const o of this.halos) { if (o.wait > 0) { o.wait -= dt; o.m.visible = false; continue; } run(o, (u, U) => { const r = lerp(o.s, o.r1, out(u)); o.m.position.y += o.rise * dt * (1 - 0.6 * u); o.m.scale.set(r, r * 0.42 * o.thick, r); U.a.value = Math.min(1, u * 9) * Math.min(1, (1 - u) * 3); }); }
    for (const o of this.bolts) run(o, (u, U) => { o.m.rotation.y = Math.atan2(cam.position.x - o.p.x, cam.position.z - o.p.z); o.m.scale.set(o.s, o.h, 1); U.a.value = Math.min(1, (1 - u) * 2.5); });
    run(this.pool, (u, U) => { const o = this.pool; o.m.scale.setScalar(o.s * (0.35 + 0.65 * out(Math.min(1, u * 4)))); U.a.value = Math.min(1, u * 12) * Math.min(1, (1 - u) * 4); });
    run(this.behind, () => { this.behind.m.scale.setScalar(this.behind.s); });
    const w = this.slab; if (w.on) {
      w.t += dt; const sink = c01((w.t - w.d + 1.6) / 1.6) ** 2; for (const q of this.slabs) { const e = c01((w.t - q.w) / 0.5), up = 1 + 2.4 * (e - 1) ** 3 + 1.4 * (e - 1) ** 2; q.m.quaternion.setFromAxisAngle(this.Y.set(0, 1, 0), q.yaw).multiply(this.Q.setFromAxisAngle(q.ax, -q.tilt * up * (1 - sink))); q.m.position.y = w.p.y + q.lift * up - 0.5 - 9 * sink; }
      if (w.t > w.d) { w.on = false; for (const q of this.slabs) q.m.visible = false; }
    }
  }
  // call right after the scene is drawn
  draw(renderer, real) {
    const g = this.grading; if (g.hold > 0 && (g.hold -= real) <= 0) g.to = 0; g.k += (g.to - g.k) * (1 - Math.exp(-real * g.rate)); if (g.to === 0 && g.k < 0.02) { g.k = 0; g.mode = 0; } if (!g.mode || g.k <= 0) return; if (g.w && this.cam) { const q = this.X.copy(g.w).project(this.cam), k = q.z > 1 ? -1 : 1; g.v.set(Math.min(1.1, Math.max(-0.1, 0.5 + q.x * 0.5 * k)), Math.min(1.1, Math.max(-0.1, 0.5 + q.y * 0.5 * k))); }      // the middle follows a place in the world
    this.copy(renderer); this.post.material = this.looks[g.mode]; const U = this.postU; U.mode.value = g.mode; U.k.value = g.k; U.t.value = this.t; U.sd.value = g.seed; U.p.value = g.p; U.ctr.value.copy(g.v);
    const ac = renderer.autoClear; renderer.autoClear = false; renderer.render(this.postS, this.postC); renderer.autoClear = ac;
  }
  copy(renderer) {
    const z = renderer.getDrawingBufferSize(this.sz); if (!this.tex || this.tex.image.width !== z.x || this.tex.image.height !== z.y) { if (this.tex) this.tex.dispose(); this.tex = new THREE.FramebufferTexture(z.x, z.y); this.tex.minFilter = this.tex.magFilter = THREE.LinearFilter; const U = this.postU; U.tex.value = this.tex; U.res.value.copy(z); U.asp.value = z.x / z.y; }
    renderer.copyFramebufferToTexture(this.X.set(0, 0, 0), this.tex);
  }
  // start getting every look ready while the rest of the game loads
  warm(renderer) { const s = new THREE.Scene(); for (const k in this.looks) { const m = new THREE.Mesh(this.post.geometry, this.looks[k]); m.frustumCulled = false; s.add(m); } renderer.compile(s, this.postC); }
}
const o01 = (o) => c01(o.t / o.d * 3);

const POST = `varying vec2 vUv;uniform sampler2D tex,mk;uniform vec2 res,ctr;uniform int mode;uniform float k,t,sd,p,asp;
float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
float fb(vec2 p){return n(p)*.55+n(p*2.1+3.)*.3+n(p*4.3+8.)*.15;}
float L(vec2 q){return dot(texture2D(tex,q).rgb,vec3(.3,.59,.11));}
float edge(vec2 q,float w){vec2 e=vec2(w)/res.y*vec2(1./asp,1.);float a=L(q+e*vec2(-1,-1)),b=L(q+e*vec2(0,-1)),c=L(q+e*vec2(1,-1)),d=L(q+e*vec2(-1,0)),f=L(q+e*vec2(1,0)),g=L(q+e*vec2(-1,1)),i=L(q+e*vec2(0,1)),j=L(q+e*vec2(1,1));return length(vec2(c+2.*f+j-a-2.*d-g,g+2.*i+j-a-2.*b-c));}
// ink thrown at the page: round blots with spikes and drops around them
float blots(vec2 q,float s,float amt){float o=0.;vec2 g=floor(q*s);for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 c=g+vec2(x,y);float r0=h(c+sd);if(r0>amt)continue;vec2 d=q*s-c-.5-(vec2(h(c+sd+1.7),h(c+sd+5.1))-.5)*.7;float r=length(d),th=atan(d.y,d.x),R=.12+.3*h(c+sd+9.);R*=.72+.55*pow(n(vec2(th*3.2+c.x*3.,c.y+sd)),2.);o=max(o,smoothstep(R,R-.05,r));}return o;}
float spk(float th,float N,float s){float a=(th/6.28318+.5)*N,i=floor(a),f=abs(fract(a)-.5)*2.;return (1.-f)*(.25+.75*h(vec2(i,s)));}
void main(){vec2 q=vUv;vec3 s=texture2D(tex,q).rgb,o=s;float l=dot(s,vec3(.3,.59,.11));vec2 c=(q-.5)*vec2(asp,1.);float vg=length(c);
if(mode==1){                                   // the colour drains out of everything but the fire
  float hot=smoothstep(.16,.42,s.r-max(s.g*1.05,s.b*1.25))*smoothstep(.45,.75,s.r);vec3 g=vec3(pow(l,1.25)*.7)*vec3(.94,.95,1.05)*(1.-.75*smoothstep(.3,1.05,vg));o=mix(g,s,hot);
}else if(mode==2){                             // the whole sky is burning
  float m=clamp(l*1.05+.1*fb(vec2(q.x*5.,q.y*4.-t*.8)),0.,1.);vec3 a=vec3(.2,.02,.02),b=vec3(.88,.2,.03),d=vec3(1.,.55,.08),e=vec3(1.,.86,.36);o=mix(a,b,smoothstep(.06,.34,m));o=mix(o,d,smoothstep(.3,.62,m));o=mix(o,e,smoothstep(.62,.95,m));o=mix(o,s,.12);
}else if(mode==3){                             // one frame in red ink
  vec2 w=q+(vec2(fb(q*18.+sd),fb(q*18.+sd+9.))-.5)*.008;float g=L(w),e=edge(w,2.2);float sw=fb(vec2(dot(c,vec2(.8,.6))*3.+sd,dot(c,vec2(-.6,.8))*34.));float m=g+(sw-.5)*.5;o=mix(vec3(.2,.0,.0),vec3(.95,.12,.03),smoothstep(.26,.3,m));o=mix(o,vec3(1.,.36,.12),smoothstep(.55,.58,m));o=mix(o,vec3(1.,.95,.9),smoothstep(.72,.75,m));o=mix(o,vec3(.1,.0,.0),smoothstep(.34,.5,e));
}else if(mode==4){                             // pen lines. p = 0 black on white, 1 white on black, 2 rust on black
  vec2 w=q+(vec2(n(q*30.+sd),n(q*30.+sd+9.))-.5)*.006;float e=min(edge(w,2.2),edge(w,5.5)*.8);float ln=smoothstep(.24,.4,e);float fill=smoothstep(.17,.13,L(w));float sc=step(.87,n(vec2(dot(c,vec2(.7,.7))*8.,dot(c,vec2(-.7,.7))*90.)+sd))*smoothstep(.25,.7,vg);
  float ink=max(ln,fill*step(p,.5));ink=max(ink,sc*.8);if(p>2.5){float y=L(w);o=vec3(step(.9,y)*(1.-ln*.0));}else o=p<.5?vec3(1.-ink):p<1.5?vec3(ink):mix(vec3(.02,.0,.0),mix(vec3(.5,.14,.05),vec3(1.,.93,.86),smoothstep(.3,.9,e)),max(ln,blots(c+3.,9.,.2)*.5));
}else if(mode==5){                             // ink wash on paper. p = how much of the picture has soaked in
  vec2 w=q+(vec2(fb(q*7.+sd),fb(q*7.+sd+5.))-.5)*.03;float g=L(w),e=edge(w,3.),e2=edge(q,1.6);float pap=.93+.06*n(q*vec2(asp,1.)*220.)-.07*fb(q*5.+sd);vec3 paper=vec3(1.,.965,.92)*pap;float gr=fb(q*vec2(asp,1.)*26.+sd);
  float m=g*1.25+(gr-.5)*.42;vec3 ink=mix(paper,vec3(.8,.55,.45),smoothstep(.62,.46,m)*.85);ink=mix(ink,vec3(.5,.24,.16),smoothstep(.4,.28,m));ink=mix(ink,vec3(.16,.05,.03),smoothstep(.17,.1,m));float sy=step(h(floor(c*150.)+sd),.34*smoothstep(.5,.85,fb(c*3.+sd+2.)))*step(length(fract(c*150.)-.5),.42);ink=mix(ink,vec3(.95,.4,.06),sy*.9);ink=mix(ink,vec3(.07,.01,.01),smoothstep(.2,.42,max(e,e2*.9)));
  float soak=smoothstep(p*1.5-.25,p*1.5-.5,vg+(fb(c*4.+sd)-.5)*.7);o=mix(paper,ink,soak);float b=blots(c,2.2,.32),b2=blots(c+7.,7.,.16);o=mix(o,vec3(.45,.24,.17),b*.8*smoothstep(.25,.55,vg));o=mix(o,vec3(.08,.02,.015),b2*smoothstep(.2,.5,vg));
}else if(mode==6){                             // nothing left but a red line where the ground should be
  float y=c.y-.06-c.x*.07,w=.006+.01*fb(vec2(c.x*9.-t*3.,t*2.));float ln=smoothstep(w,0.,abs(y)),gl=exp(-abs(y)*9.)*(.45+.55*fb(vec2(c.x*5.-t*6.,2.)));vec3 g=vec3(.62,.03,.01)*gl*(y<0.?1.:.35)+vec3(1.,.3,.12)*ln;float sp=step(.988,h(floor(vec2(c.x*60.-t*30.,c.y*90.))+sd))*smoothstep(.3,.0,abs(y));o=g*p+vec3(1.,.35,.1)*sp*p;float bx=step(abs(c.x-.03-c.y*.22),.045+c.y*.07)*step(.22+.02*sin(t*3.),c.y);o=max(o,vec3(.62,.07,.04)*bx*p*(.75+.4*(c.y-.2)));
}else if(mode==10){                            // one cross of light on black, the rest only in outline
  vec2 w=q+(vec2(n(q*30.+sd),n(q*30.+sd+9.))-.5)*.004;float ln=smoothstep(.22,.4,min(edge(w,1.6),edge(w,4.)*.8));vec2 d=(q-ctr)*vec2(asp,1.);d=mat2(.999,-.04,.04,.999)*d;float j=n(vec2(d.x*26.,sd))*.016+n(vec2(d.y*26.,sd+2.))*.016;float v=step(abs(d.y),.042*(1.-abs(d.x)/.62)+j-.012)*step(abs(d.x),.62)+step(abs(d.x),.034*(1.-abs(d.y)/.6)+j-.012)*step(abs(d.y),.6);float r=length(d);v=max(v,step(r,.07+j));vec2 g=fract(q*res/(res.y/90.))-.5;v=max(v,step(length(g),.62*smoothstep(.3,.08,r)));o=mix(vec3(ln*.85),vec3(1.,1.,.94),min(1.,v));
}else if(mode==11){                            // ink thrown at paper. p = how far it has got
  vec2 d=(q-ctr)*vec2(asp,1.);float r=length(d),th=atan(d.y,d.x);float R=p*(.13+.42*pow(max(spk(th,19.,sd),spk(th+.4,31.,sd+5.)*.8),1.5)+.03*n(vec2(th*20.,sd)));vec2 g=floor(d*95.);float sp=step(h(g+sd),.5*smoothstep(.6*p,.1,length(g/95.)))*step(length(fract(d*95.)-.5),.2+.3*h(g+4.));vec2 g2=floor(d*38.);sp=max(sp,step(h(g2+sd+2.),.16*smoothstep(.7*p,.2,length(g2/38.)))*step(length(fract(d*38.)-.5),.15+.3*h(g2+7.)));
  o=vec3(1.,.99,.97);o=mix(o,vec3(.3,.15,.08),sp);o=mix(o,vec3(.36,.18,.09),step(r,R));o=mix(o,vec3(.05,.02,.01),step(r+.02*n(d*60.),R*.86));
}else if(mode==12){                            // our mark on a white page, one stroke of black behind it
  o=vec3(1.);float x=c.x/asp+.5;float y=mix(.06,.95,x)-.5+.09*sin(x*5.5+.6);float w=.012+.05*pow(abs(sin(x*4.2+.9)),1.4);float dd=(c.y-y);float br=n(vec2(x*7.,dd*260.+sd));float ink=step(abs(dd)+.018*n(vec2(x*40.,sd)),w)*step(.3+.35*smoothstep(.3,1.,abs(dd)/w),br+.28);ink=max(ink,step(h(floor(vec2(x*120.,c.y*90.))),.06*smoothstep(.16,.02,abs(dd)-w)));o=mix(o,vec3(.03),ink);
  vec2 m=c/(.84)+.5+(vec2(n(q*60.),n(q*60.+5.))-.5)*.008;float k=texture2D(mk,m).r*step(0.,min(m.x,m.y))*step(max(m.x,m.y),1.);float gr=n(vec2(m.x*40.,m.y*180.));o=mix(o,mix(vec3(.93,.08,.04),vec3(.7,.02,.01),step(.62,gr)),step(.45,k));
}else if(mode==13){                            // hot dust in the air, thinning out
  float f=fb(vec2(q.x*3.2+t*.1,q.y*3.-t*.35)),g=smoothstep(1.,.0,length((q-vec2(.5,.62))*vec2(.9,1.3))*1.1);vec3 d=mix(vec3(.72,.1,.06),vec3(1.,.42,.12),smoothstep(.35,.7,f*.7+g*.5));d=mix(d,vec3(1.,.66,.26),smoothstep(.8,1.15,f*.8+g*.5)*.7);o=mix(s,d,clamp(.34+.62*smoothstep(.25,.8,f)*(.45+.4*q.y),0.,.86))+s*vec3(.22,.05,.0);
}else if(mode==14){                            // only the fire is in colour. Everybody in it is black
  float hot=max(smoothstep(.25,.33,s.r-max(s.g*.95,s.b*1.2)),smoothstep(.84,.9,l));o=mix(vec3(.02,.0,.0),s,hot);
}else if(mode==15){                            // red above, blue below. p = how far it has turned
  float w=smoothstep(.62,.2,q.y)*p,u=smoothstep(.45,1.,q.y)*p;o=mix(s,vec3(s.r*.55,s.g*.6+.12,s.b*.5+.46),w*(1.-smoothstep(.45,.8,l)));o=mix(o,vec3(1.,.74,.78),u*smoothstep(.3,.75,l)*.7);vec2 g=floor(c*26.);float b=step(.965,h(g+floor(t*8.)));o+=vec3(.75,.5,1.)*b*smoothstep(.5,.0,length(fract(c*26.)-.5))*p;
}else if(mode==16){                            // Riftbound: the world in deep space colours, dark blue to violet, the brightest things white
  float m=clamp(l*1.1,0.,1.);o=mix(vec3(.02,.01,.08),vec3(.16,.1,.55),smoothstep(.04,.35,m));o=mix(o,vec3(.55,.3,1.),smoothstep(.3,.62,m));o=mix(o,vec3(.95,.9,1.),smoothstep(.62,.92,m));o*=1.-.55*smoothstep(.35,1.1,vg);o=mix(o,s,.12);
}else if(mode==17){                            // Riftbound's impact frame: solid shapes, hard rays out of the place it happened. p = 0 black on white, 1 white on black, 2 blue, 3 red, 4 purple
  vec2 w=q+(vec2(n(q*34.+sd),n(q*34.+sd+9.))-.5)*.005;float g=L(w),e=edge(w,2.4);vec2 d=(q-ctr)*vec2(asp,1.);float r=length(d),th=atan(d.y,d.x);float fig=max(smoothstep(.42,.37,g),smoothstep(.34,.5,e));
  float ra=spk(th,58.,sd)*.62+spk(th+.7,23.,sd+3.)*.5,ray=step(1.04-ra,smoothstep(.06,.95,r)),st=step(r,.02+.15*pow(spk(th,13.,sd+7.),1.7)+.05*spk(th+.3,31.,sd));
  vec3 D=p<.5?vec3(0.):p<1.5?vec3(1.):p<2.5?vec3(.008,.02,.1):p<3.5?vec3(.09,.0,.015):vec3(.04,.0,.11),H=p<.5?vec3(1.):p<1.5?vec3(0.):p<2.5?vec3(.16,.52,1.):p<3.5?vec3(1.,.13,.2):vec3(.62,.3,1.);
  o=mix(H,D,fig);o=mix(o,p>1.5?vec3(1.):D,ray);o=mix(o,p<.5?vec3(0.):vec3(1.),st);
}else if(mode==18){                            // Water Spirit's impact frame: a splash and broken ripples spreading out of the place it happened. p = 0 blue on white, 1 aqua on the deep, 2 white on bright blue
  vec2 w=q+(vec2(n(q*34.+sd),n(q*34.+sd+9.))-.5)*.006;float g=L(w),e=edge(w,2.4);vec2 d=(q-ctr)*vec2(asp,1.);float r=length(d),th=atan(d.y,d.x);float fig=max(smoothstep(.42,.37,g),smoothstep(.34,.5,e));
  float wob=(n(vec2(th*2.5+sd,r*5.))-.5)*.09,x=sqrt(r+wob*.6)*7.5-.6,i=floor(x),f=fract(x);float rip=step(f,.34-.028*i)*step(.36+.03*i,n(vec2(th*(2.+i*1.7)+i*5.,i+sd)))*step(.5,i);
  float a=spk(th+.12*sin(r*9.+sd),15.,sd),b=spk(th+.4,27.,sd+5.);float R=.06+.05*n(vec2(th*3.,sd))+.34*max(pow(a,1.6),.75*pow(b,1.8));float sp=step(r,R);vec2 gg=floor(d*26.);float hh=h(gg+sd);sp=max(sp,step(length(fract(d*26.)-.5),.1+.32*h(gg+sd+3.))*step(hh,.3*smoothstep(.62,.12,r)));float in2=step(r,R*.62);
  vec3 D=p<.5?vec3(.0,.06,.34):p<1.5?vec3(.0,.03,.16):vec3(.0,.1,.5),H=p<.5?vec3(1.):p<1.5?vec3(.0,.34,.86):vec3(.06,.8,1.),K=p<.5?vec3(.0,.5,1.):p<1.5?vec3(.12,.92,1.):vec3(1.);
  o=mix(H,D,fig);o=mix(o,K,rip);o=mix(o,p<.5?vec3(.0,.3,.95):vec3(.08,.85,1.),sp);o=mix(o,vec3(1.),in2);
}else if(mode==20){                            // Wildstone's impact frame: the picture splits like rock round the place it happened, with chips flying out. p = 0 dark green on pale, 1 leaf green on black, 2 white on green
  vec2 w=q+(vec2(n(q*34.+sd),n(q*34.+sd+9.))-.5)*.006;float g=L(w),e=edge(w,2.4);vec2 d=(q-ctr)*vec2(asp,1.);float r=length(d),th=atan(d.y,d.x);float fig=max(smoothstep(.42,.37,g),smoothstep(.34,.5,e));
  float ca=(th/6.28318+.5)*11.+.5*(n(vec2(r*7.,sd))-.5)+.2*(n(vec2(r*26.,sd+3.))-.5),fa=abs(fract(ca)-.5);float cr=step(fa,.016+.03*(1.-r))*step(.07,r)*step(.25,h(vec2(floor(ca),sd)));
  float x=sqrt(r)*6.,ri=floor(x);cr=max(cr,step(abs(fract(x)-.5),.035)*step(.5,n(vec2(th*4.+ri*3.,ri+sd)))*step(.5,ri));
  float R=.05+.24*pow(spk(th,9.,sd),1.2)+.08*spk(th+.3,21.,sd+4.);float sh=step(r,R);vec2 gg=floor(d*20.),fq=fract(d*20.)-.5;float chip=step(abs(fq.x)+abs(fq.y),.1+.3*h(gg+sd+3.))*step(h(gg+sd),.3*smoothstep(.7,.15,r));
  vec3 D=p<.5?vec3(.04,.1,.04):p<1.5?vec3(.01,.02,.01):vec3(.03,.2,.02),H=p<.5?vec3(.93,1.,.84):p<1.5?vec3(.3,.8,.16):vec3(.42,.88,.18),K=p<.5?vec3(.1,.45,.05):p<1.5?vec3(.85,1.,.6):vec3(1.);
  o=mix(H,D,fig);o=mix(o,K,max(cr,chip));o=mix(o,p<1.5?K:vec3(1.),sh);o=mix(o,D,step(r,R*.42));
}else if(mode==19){                            // under water: everything blue and swaying, light falling through it. p = how deep
  vec2 w=q+vec2(sin(q.y*11.+t*2.1),cos(q.x*9.+t*1.7))*.005;vec3 s2=texture2D(tex,w).rgb;float m=dot(s2,vec3(.3,.59,.11));o=mix(vec3(.0,.06,.3),vec3(.0,.42,.95),smoothstep(.05,.5,m));o=mix(o,vec3(.35,.95,1.),smoothstep(.45,.8,m));o=mix(o,vec3(1.),smoothstep(.8,.98,m));o=mix(s2,o,.5+.4*p);
  float ry=n(vec2(c.x*5.+c.y*1.6+t*.25,3.))*n(vec2(c.x*11.+c.y*3.2-t*.4,8.));o+=vec3(.25,.75,.9)*smoothstep(.25,.6,ry)*smoothstep(-.5,.6,c.y)*.5;o*=1.-.45*smoothstep(.45,1.1,vg);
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

// our mark: the old character for dragon, painted with a wide dry brush. Drawn stroke by stroke so it looks the same on every computer
function markTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 512, 512); g.lineCap = 'round'; let sd = 11; const R = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const S = [[[26, 5], [32, 15]], [[9, 21], [30, 20], [49, 17]], [[18, 26], [23, 37]], [[40, 24], [33, 36]], [[4, 43], [28, 41], [53, 37]], [[15, 50], [16, 78], [5, 97]], [[15, 50], [30, 48], [44, 47], [45, 72], [44, 94], [34, 87]], [[18, 62], [41, 60]], [[18, 75], [41, 73]], [[61, 3], [61, 31]], [[61, 14], [90, 10]], [[61, 30], [88, 27], [87, 43]], [[61, 45], [86, 43]], [[61, 45], [60, 72], [62, 92], [78, 96], [96, 93], [98, 78]], [[66, 56], [88, 53]], [[66, 67], [88, 64]], [[66, 79], [89, 75]]];
  for (const st of S) {
    const p = new THREE.CatmullRomCurve3(st.map(([x, y]) => V(44 + x * 4.25, 40 + y * 4.3, 0)), false, 'catmullrom', 0.15), L = p.getLength(), N = Math.ceil(L / 4), W = 17 + 5 * R();
    for (let b = 0; b < 26; b++) { const o = (b / 25 - 0.5) * 2, dry = 0.55 + 0.6 * R(), x0 = R() * 0.04, a = p.getPoint(0); g.strokeStyle = '#fff'; g.lineWidth = 2.6; g.beginPath(); let pen = false; for (let i = 0; i <= N; i++) { const k = i / N, q = p.getPointAt(k), d = p.getTangentAt(k), w = W * (0.72 + 0.42 * Math.cos(k * 5.2) ** 2) * (k > 0.86 ? 1 - (k - 0.86) * 3.4 : 1), j = Math.sin(i * 0.7 + b * 3) * 0.8; if (k < x0 || k > dry + 0.35 * (1 - Math.abs(o))) { pen = false; continue; } const x = q.x - d.y * o * w + j, y = q.y + d.x * o * w + j; if (pen) g.lineTo(x, y); else g.moveTo(x, y); pen = true; } g.stroke(); }
  }
  for (let i = 0; i < 70; i++) { g.fillStyle = '#fff'; g.beginPath(); g.arc(R() * 512, R() * 512, R() ** 3 * 6 + 0.6, 0, TAU); g.fill(); }
  const t = new THREE.CanvasTexture(c); return t;
}
