// Water Spirit's own effects. Everything here is water:
//   orb      a ball of water (or a clear bubble) you can move about
//   wave     a breaking wave with a curling, foaming lip
//   jet      a thick stream from one place to another
//   geyser   a column bursting out of the floor       crown   the ring of spikes a splash throws up
//   splat    a flat splash drawing that faces you     cut     a crescent of water following a punch
//   pool     water lying on the floor                 whirl   a whirlpool        flood   the whole arena under water
//   drops    loose water flying about                 rain                        mist   soft spray hanging in the air
// Fixed pools, reused. Nothing here costs anything while it isn't showing.
import * as THREE from '/vendor/three/three.module.min.js';

const c01 = (v) => v < 0 ? 0 : v > 1 ? 1 : v, out = (v) => 1 - (1 - v) ** 3, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), rnd = (a, b) => a + Math.random() * (b - a);
export const DEEP = 0x0a3ad0, SEA = 0x0a9bff, AQUA = 0x1ee6ff, FOAM = 0xd6fbff;

// the colours of the sea from the deep (0) to foam (1), in hard steps so it reads as a drawing. Shared with sea-spirit.mjs
export const WATER = `float h3(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fb(vec3 p){return n3(p)*.58+n3(p*2.3+4.)*.28+n3(p*4.9+9.)*.14;}
float web(vec3 p){float a=1.-abs(n3(p)*2.-1.),b=1.-abs(n3(p*1.9+5.)*2.-1.);return pow(a*.6+b*.4,5.);}
vec3 sea(float k){vec3 o=mix(vec3(.01,.06,.36),vec3(.0,.26,.86),smoothstep(.1,.24,k));o=mix(o,vec3(.0,.56,1.),smoothstep(.34,.44,k));o=mix(o,vec3(.1,.88,1.),smoothstep(.56,.66,k));return mix(o,vec3(.93,1.,1.),smoothstep(.8,.88,k));}
`;
const VERT = 'varying vec2 vUv;varying vec3 vP,vN,vE;void main(){vUv=uv;vP=position;vN=normalMatrix*normal;vec4 p=modelViewMatrix*vec4(position,1.);vE=p.xyz;gl_Position=projectionMatrix*p;}';
// lit(p) = how much light a bit of the surface catches (-1..1), glint(p) = the hard white sparkle on it. Worked out from the shape itself
const LIT = 'vec3 fn(vec3 p){vec3 n=normalize(cross(dFdx(p),dFdy(p)));return dot(n,p)>0.?-n:n;}float lit(vec3 p){return dot(fn(p),normalize(vec3(-.35,.75,.5)));}float glint(vec3 p,float w){vec3 h=normalize(normalize(vec3(-.35,.75,.5))-normalize(p));return smoothstep(.972,.992,dot(fn(p),h))*smoothstep(.52,.62,w);}\n';
const mat = (fs, o = {}) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, premultipliedAlpha: true, side: o.side === undefined ? THREE.DoubleSide : o.side, uniforms: { t: { value: 0 }, a: { value: 0 }, u: { value: 0 }, sd: { value: 0 }, k: { value: 0 }, ...o.u }, vertexShader: o.vs ? 'varying vec2 vUv;varying vec3 vP,vN,vE;uniform float t,u,sd,k;' + WATER + o.vs : VERT, fragmentShader: 'varying vec2 vUv;varying vec3 vP,vN,vE;uniform float t,a,u,sd,k;\n' + WATER + LIT + fs });

export class WaterFX {
  constructor(scene, fx, low) {
    this.scene = scene; this.fx = fx; this.low = low; this.t = 0; this.q = new THREE.Quaternion(); this.M = new THREE.Matrix4(); this.C = new THREE.Color(); this.X = V(); this.Y = V(); this.up = V(0, 1, 0);
    const add = (g, m, order = 4) => { const o = new THREE.Mesh(g, m); o.visible = false; o.frustumCulled = false; o.renderOrder = order; scene.add(o); return o; }, item = (m) => ({ m, p: V(), s: 1, h: 1, t: 0, d: 1, live: 1 }), many = (n, f) => Array.from({ length: n }, f);
    const quad = new THREE.PlaneGeometry(2, 2), N = low ? 28 : 48;

    // ---- balls of water. k = 0 solid, 1 a bubble you can see through ----
    const ballG = new THREE.IcosahedronGeometry(1, low ? 5 : 9);
    this.orbs = many(low ? 5 : 8, () => ({ ...item(add(ballG, mat(`void main(){vec3 n=normalize(vN),e=normalize(-vE);float f=1.-abs(dot(n,e)),w=fb(vP*1.9+vec3(0.,-t*1.3,sd)),c=web(vP*2.6+vec3(t*.6,-t*.9,sd));float hl=smoothstep(.9,.95,dot(n,normalize(vec3(-.45,.7,.55))));
      float q=.3+.34*w+c*.5+pow(f,2.4)*.55;vec3 o=sea(q);float al=.94;if(k>.5){float ri=pow(f,2.2);al=clamp(.1+ri*1.1+c*.3,0.,1.);o=mix(vec3(.12,.62,1.),vec3(.8,1.,1.),clamp(ri*1.1+c*.7,0.,1.));o+=vec3(.25,.0,.3)*ri*sin(vP.y*5.+t*2.);}
      o=mix(o,vec3(1.),hl);al=max(al,hl);gl_FragColor=vec4(o*al,al)*a;}`, { side: THREE.FrontSide, vs: 'uniform float wob;void main(){vUv=uv;vP=position;float d=(n3(position*1.7+vec3(sd,t*2.6,0.))-.5)*wob+(n3(position*4.+vec3(0.,-t*4.,sd))-.5)*wob*.4;vec3 p0=position*(1.+d);vN=normalMatrix*normalize(position);vec4 p=modelViewMatrix*vec4(p0,1.);vE=p.xyz;gl_Position=projectionMatrix*p;}', u: { wob: { value: 0.3 } } }), 5)), r: 1, live: false, on: false, fade: 0.2 })); this.oi = 0;

    // ---- a breaking wave. u = how far the lip has come over ----
    this.waves = many(3, () => item(add(new THREE.PlaneGeometry(2, 1, N, low ? 14 : 24), mat(`void main(){float s=vUv.y,x=vP.x;float st=fb(vec3(x*k*1.1,s*2.2-t*2.4,sd)),fi=n3(vec3(x*k*3.6,s*5.-t*5.,sd+3.));float lip=smoothstep(.78,.98,s+(st-.5)*.5),ft=smoothstep(.15,.0,s+(fi-.5)*.14);float L=lit(vE);
      float lace=web(vec3(x*k*.62+st*.7,s*2.6-t*2.1,sd+6.)),ln=pow(1.-abs(n3(vec3(x*k*2.3+st*1.2,s*1.1-t*1.6,sd+9.))*2.-1.),7.);
      float q=.07+.3*s+.2*L+(st-.5)*.5+(fi-.5)*.16;q=max(q,lace*(.42+.55*s)+(st-.5)*.2);q=max(q,ln*(.3+.6*s));q=max(q,lip*.98);q=max(q,ft*.95);float ed=smoothstep(1.,.9,abs(x)+(st-.5)*.22)*smoothstep(1.04,.97,s+(fi-.5)*.12);if(ed<.04)discard;
      vec3 o=sea(clamp(q,0.,1.));float thin=smoothstep(.42,.8,s)*(1.-lip);o=mix(o,vec3(.05,.9,.92),thin*.42);o=mix(o,vec3(.85,1.,1.),glint(vE,fi)*.7);float al=ed*(.95+.05*lip);gl_FragColor=vec4(o*al,al)*a;}`,
      { vs: `void main(){vUv=uv;float s=uv.y,x=position.x,w=n3(vec3(x*2.6+sd,t*1.1,1.))-.5;float A0=.75,z,y;if(s<.55){float v=s/.55;z=-1.15*(1.-v);y=.72*pow(v,1.5);}else{float v=(s-.55)/.45,A=A0-v*(1.+2.9*u),R=.36;z=R*(sin(A0)-sin(A));y=.72+R*(cos(A)-cos(A0));}
        float sh=1.-.85*pow(abs(x),4.5);y*=sh*(1.+.3*w);z=z*sh+w*.35-.62*x*x;vec3 q=vec3(x,y,z);q.y+=(n3(vec3(x*9.,s*6.-t*4.,sd))-.5)*.07;vP=q;vN=vec3(0.,1.,0.);vec4 p=modelViewMatrix*vec4(q,1.);vE=p.xyz;gl_Position=projectionMatrix*p;}` }), 4)));

    // ---- a stream. Lies along z, from 0 to 1 ----
    const tube = new THREE.CylinderGeometry(1, 1, 1, low ? 14 : 22, low ? 14 : 26, true).rotateX(Math.PI / 2);
    this.jets = many(low ? 5 : 8, () => item(add(tube, mat(`void main(){vec3 n=normalize(vN),e=normalize(-vE);float f=abs(dot(n,e)),y=vP.z+.5,th=atan(vP.y,vP.x);vec2 c=vec2(cos(th),sin(th));float tw=th+y*k*.9-t*5.;vec2 c2=vec2(cos(tw),sin(tw));float st=fb(vec3(c*2.1,y*k-t*7.+sd)),fi=n3(vec3(c*5.,y*k*2.2-t*13.)),rp=pow(1.-abs(n3(vec3(c2*2.6,y*k*.5-t*4.+sd))*2.-1.),6.);float q=.14+.36*f+.2*lit(vE)+(st-.5)*.8+(fi-.5)*.26;q=max(q,rp*.95);q=max(q,smoothstep(.62,.95,f+(st-.5)*1.1)*.86);q=max(q,smoothstep(.45,.2,f+(st-.5)*.5)*.95);q=max(q,smoothstep(.84,1.,y+(st-.5)*.3));float en=smoothstep(0.,.05,y)*step(y+(fi-.5)*.1,1.);float al=en*smoothstep(.08,.3,f+st*.45);if(al<.04)discard;gl_FragColor=vec4(sea(clamp(q,0.,1.))*al,al)*a;}`,
      { vs: 'void main(){vUv=uv;vP=position;float th=atan(position.y,position.x),y=position.z+.5;float w=n3(vec3(cos(th)*1.6,sin(th)*1.6,y*k*.8-t*7.+sd));vec3 q=position;q.xy*=.72+.62*w;q.xy+=vec2(sin(y*k*.5-t*6.+sd),cos(y*k*.42-t*5.))*.16*sin(3.1416*y);vN=normalMatrix*normal;vec4 p=modelViewMatrix*vec4(q,1.);vE=p.xyz;gl_Position=projectionMatrix*p;}' }), 5)));

    // ---- a column out of the floor. k = 1 comes down from above instead ----
    const col = new THREE.CylinderGeometry(1, 1, 1, low ? 18 : 30, low ? 12 : 22, true).translate(0, 0.5, 0);
    this.geysers = many(low ? 4 : 7, () => item(add(col, mat(`void main(){vec3 n=normalize(vN),e=normalize(-vE);float f=abs(dot(n,e)),y=vUv.y,th=atan(vP.z,vP.x),dr=k>.5?1.:-1.;vec2 c=vec2(cos(th),sin(th));float st=fb(vec3(c*2.6,y*5.+dr*t*6.+sd)),fi=n3(vec3(c*7.,y*9.+dr*t*12.));float rp=pow(1.-abs(n3(vec3(c*4.2,y*3.+dr*t*8.+sd))*2.-1.),7.);float q=.08+.34*f+.18*lit(vE)+(st-.5)*.8+(fi-.5)*.3;q=max(q,rp*.92);float tp=k>.5?1.-y:y;q=max(q,smoothstep(.62,1.,tp+(st-.5)*.6)*.97);q=max(q,smoothstep(.14,.0,tp+(fi-.5)*.1)*.95);
      float al=smoothstep(1.,.82,tp+(st-.5)*.45)*step(u*1.5-.5,st+.04)*smoothstep(.04,.24,f+st*.4);if(al<.04)discard;gl_FragColor=vec4(sea(clamp(q,0.,1.))*al,al)*a;}`,
      { vs: 'void main(){vUv=uv;vP=position;float th=atan(position.z,position.x),y=position.y,dr=k>.5?1.:-1.;float w=n3(vec3(cos(th)*1.8,sin(th)*1.8,y*5.+dr*t*6.+sd)),tp=k>.5?1.-y:y;vec3 q=position;q.xz*=(.7+.6*w)*(1.+.9*pow(tp,5.)+.8*pow(1.-tp,9.));vN=normalMatrix*normal;vec4 p=modelViewMatrix*vec4(q,1.);vE=p.xyz;gl_Position=projectionMatrix*p;}' }), 4)));

    // ---- the crown a splash throws up ----
    this.crowns = many(low ? 4 : 7, () => item(add(new THREE.CylinderGeometry(1, 1, 1, low ? 40 : 72, low ? 5 : 8, true).translate(0, 0.5, 0), mat(`void main(){float y=vUv.y,th=atan(vP.z,vP.x);vec2 c=vec2(cos(th),sin(th));float st=fb(vec3(c*3.4,y*2.4-t*2.+sd)),fi=n3(vec3(c*9.,y*5.-t*5.+sd));float q=.12+.46*y+.2*lit(vE)+(st-.5)*.65+(fi-.5)*.26;q=max(q,pow(1.-abs(n3(vec3(c*7.,y*1.4-t*2.4+sd))*2.-1.),7.)*.9);q=max(q,smoothstep(.74,.98,y+(fi-.5)*.3));float al=smoothstep(u*1.35-.42,u*1.35-.3,st*.8+(1.-y)*.25);if(al<.04)discard;gl_FragColor=vec4(sea(clamp(q,0.,1.))*al,al)*a;}`,
      { vs: 'void main(){vUv=uv;vP=position;float th=atan(position.z,position.x),y=position.y;float i=th/6.28318*k+sd,w=pow(abs(sin(i*3.14159)),.55),r0=n3(vec3(floor(i)*3.1,sd,2.));float pk=1.-.62*w*(.6+.4*r0)-.25*r0;vec3 q=position;float fl=.62+.5*y*y+.12*(1.-w)*y;q.xz*=fl;q.y=y*pk*(1.-.25*y*u);vN=normalMatrix*normal;vec4 p=modelViewMatrix*vec4(q,1.);vE=p.xyz;gl_Position=projectionMatrix*p;}' }), 4)));

    // ---- flat splash, always facing you ----
    this.splats = many(low ? 6 : 10, () => item(add(quad, mat(`float sp(float th,float N,float s,out float id){float x=(th/6.28318+.5)*N;id=h3(vec3(floor(x),s,1.));return pow(1.-abs(fract(x)-.5)*2.,.85)*step(.12,id);}
      void main(){vec2 q=vUv*2.-1.;float r=length(q),th=atan(q.y,q.x),i1,i2;th+=.16*sin(r*5.+sd);float g=.35+.65*(1.-(1.-u)*(1.-u)*(1.-u));float a1=sp(th,k,sd,i1),a2=sp(th+.3,k*1.7,sd+4.,i2);float R=(.3+.1*n3(vec3(cos(th)*3.,sin(th)*3.,sd))+max(a1*(.08+.52*i1*i1),a2*(.06+.4*i2*i2)))*g;
      float hole=smoothstep(.25,1.,u)*g*.62*(.8+.4*n3(vec3(cos(th)*4.,sin(th)*4.,sd+2.)));float in0=step(r,R)*step(hole,r);float x=(th/6.28318+.5)*k,f=fract(x)-.5;float dr=(.62+.34*i1)*g,da=length(vec2(f*6.28318/k*r,r-dr));in0=max(in0,step(da,.035+.035*i1)*step(.25,i1));if(in0<.5)discard;
      float z=r/max(R,.001);vec3 o=z<.5?vec3(1.):z<.66?vec3(.62,.97,1.):z<.86?vec3(.04,.72,1.):vec3(.0,.24,.82);if(da<.07)o=da<.035?vec3(.85,1.,1.):vec3(.05,.7,1.);float al=step(u,.86)+step(.86,u)*step(n3(vec3(q*9.,sd)),(1.-u)*6.);gl_FragColor=vec4(o*al,al)*a;}`), 7)));

    // ---- crescents that follow a fist ----
    const ap = [], au = [], ai = []; for (let i = 0; i <= 36; i++) { const x = i / 36, w = -2 + 4 * x, th = Math.sin(Math.PI * x) ** 0.75; for (const s of [0, 1]) { const r = 1 - s * 0.42 * th; ap.push(Math.sin(w) * r, 0.16 * (s - 0.5) * th, Math.cos(w) * r); au.push(x, s); } if (i < 36) { const n = i * 2; ai.push(n, n + 1, n + 2, n + 2, n + 1, n + 3); } }
    const arcG = new THREE.BufferGeometry(); arcG.setAttribute('position', new THREE.Float32BufferAttribute(ap, 3)); arcG.setAttribute('uv', new THREE.Float32BufferAttribute(au, 2)); arcG.setIndex(ai); arcG.computeVertexNormals();
    this.cuts = many(low ? 6 : 10, () => item(add(arcG, mat(`void main(){float x=vUv.x,y=vUv.y,hd=u*2.1;float tr=smoothstep(hd,hd-.12,x)*smoothstep(hd-1.2,hd-.7,x);float st=fb(vec3(x*8.-t*3.,y*2.,sd)),fi=n3(vec3(x*26.-t*8.,y*4.,sd));float cut=y*.5+(1.-tr)*.9;float f=smoothstep(cut,cut+.06,st+.22);if(f<.04)discard;float q=.92-.62*y+(st-.5)*.7+(fi-.5)*.3;gl_FragColor=vec4(sea(clamp(q,0.,1.))*f,f)*a;}`), 6)));

    // ---- water on the floor ----
    const flat = { polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5 }, disc = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), lay = (m) => Object.assign(m, flat);
    this.pools = many(low ? 3 : 4, () => item(add(disc, lay(mat(`void main(){vec2 q=vUv*2.-1.;float r=length(q),th=atan(q.y,q.x);float e=.82+.17*(fb(vec3(cos(th)*2.2,sin(th)*2.2,sd))-.5)*2.;if(r>e)discard;float c=web(vec3(q*k,t*.8)),rp=sin(r*k*2.2-t*6.+n3(vec3(q*3.,sd))*3.);float v=.2+.18*c*2.+.1*rp*(1.-r)+.22*r;v=max(v,smoothstep(e-.09,e-.02,r+(n3(vec3(q*12.,t*2.))-.5)*.06)*.95);float al=.9*step(u*1.2-.2,n3(vec3(q*4.,sd))*.8+.2*(1.-r));gl_FragColor=vec4(sea(clamp(v,0.,1.))*al,al)*a;}`)), 1)));
    this.whirls = many(2, () => item(add(new THREE.RingGeometry(0.03, 1, low ? 40 : 72, low ? 6 : 12).rotateX(-Math.PI / 2), mat(`void main(){vec2 q=vP.xz;float r=length(q),th=atan(q.y,q.x);float s=th+3.4*log(r+.06)+t*(2.6+1.2/(r+.25));vec2 c=vec2(cos(s),sin(s));float st=fb(vec3(c*2.2,r*3.+t*.8)),fi=n3(vec3(c*6.,r*9.));float arm=pow(1.-abs(sin(s*3.+(st-.5)*3.)),5.),ln=pow(1.-abs(n3(vec3(c*5.,r*16.-t*2.))*2.-1.),6.);float q2=.04+.44*smoothstep(.04,.95,r)+(st-.5)*.7+(fi-.5)*.24+.14*lit(vE);q2=max(q2,arm*(.5+.45*r)*step(.18,r));q2=max(q2,ln*.8*smoothstep(.15,.5,r));q2=max(q2,smoothstep(.86,.98,r+(fi-.5)*.14)*.97);q2*=smoothstep(.02,.3,r+.06);float al=smoothstep(1.,.95,r+(st-.5)*.12);gl_FragColor=vec4(sea(clamp(q2,0.,1.))*al,al)*a;}`,
      { vs: 'void main(){vUv=uv;vP=position;float r=length(position.xz),th=atan(position.z,position.x);float s=th+3.4*log(r+.06)+t*3.;vec3 q=position;q.y=(.02+.2*smoothstep(.25,.9,r)*smoothstep(1.02,.88,r))*(1.+.8*(n3(vec3(cos(s)*2.,sin(s)*2.,r*4.))-.5));vN=normalMatrix*normal;vec4 p=modelViewMatrix*vec4(q,1.);vE=p.xyz;gl_Position=projectionMatrix*p;}' }), 2)));
    this.sheet = item(add(new THREE.PlaneGeometry(2, 2, low ? 24 : 48, low ? 24 : 48).rotateX(-Math.PI / 2), mat(`void main(){vec2 q=vP.xz;float r=length(q);if(r>1.)discard;vec2 w=q*k;float c=web(vec3(w*.16,t*.5)),c2=web(vec3(w*.36+7.,t*.8)),s=fb(vec3(w*.07,t*.25));float s2=n3(vec3(w*.028+3.,t*.12));float v=.08+.22*s+.22*s2+.14*lit(vE)+.36*c*c2*3.+.16*c;float lace=web(vec3(w*.11+s*1.4,t*.22+4.));v=max(v,lace*smoothstep(.45,.75,s2+s*.2)*1.1);v=max(v,smoothstep(.9,.99,r+(n3(vec3(q*30.,t))-.5)*.05));vec3 o=sea(clamp(v,0.,1.));o=mix(o,vec3(.75,1.,1.),smoothstep(.8,.93,n3(vec3(w*1.7,t*1.9)))*smoothstep(.45,.7,s)*.8);float al=(.8+.12*s)*smoothstep(1.,.97,r);gl_FragColor=vec4(o*al,al)*a;}`,
      { vs: 'void main(){vUv=uv;vP=position;vec3 q=position;vec2 w=position.xz*k;q.y+=(n3(vec3(w*.1,t*.9))-.5)*1.5+(n3(vec3(w*.28,t*1.6))-.5)*.5;vN=normal;vec4 p=modelViewMatrix*vec4(q,1.);vE=p.xyz;gl_Position=projectionMatrix*p;}' }), 1));

    // ---- mist: soft spray hanging in the air after something big ----
    this.mists = many(low ? 8 : 20, () => item(add(quad, mat(`void main(){vec2 q=vUv*2.-1.;float r=length(q);if(r>1.)discard;float n=fb(vec3(q*1.5+vec2(0.,-t*.3),sd+t*.25));float al=smoothstep(1.,.1,r+(n-.5)*1.2)*.62*(1.-u)*smoothstep(0.,.12,u);if(al<.01)discard;vec3 o=mix(vec3(.35,.82,1.),vec3(.95,1.,1.),smoothstep(.35,.7,n));gl_FragColor=vec4(o*al,al)*a;}`), 6)));

    // ---- rain, on a drum round the camera ----
    this.wet = item(add(new THREE.CylinderGeometry(16, 16, 44, 24, 1, true), mat(`void main(){float al=0.;for(int i=0;i<${low ? 2 : 3};i++){float f=float(i);vec2 q=vec2(vUv.x*(70.+50.*f),vUv.y*(2.2+f)+t*(3.4+f*.9)+f*3.);float h=h3(vec3(floor(q.x),f,1.));q.y+=h*9.;float l=step(.45,h3(vec3(floor(q),f+2.)))*smoothstep(.06+.03*f,.0,abs(fract(q.x)-.5))*smoothstep(0.,.5,fract(q.y))*step(fract(q.y),.62);al=max(al,l*(.55-.12*f));}al*=a*smoothstep(0.,.2,vUv.y)*smoothstep(1.,.8,vUv.y);gl_FragColor=vec4(vec3(.72,.95,1.)*al,al);}`), 8));

    // ---- loose drops, stretched the way they fly ----
    this.DN = low ? 70 : 190; this.dm = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, low ? 0 : 1), new THREE.MeshBasicMaterial({ color: 0xffffff }), this.DN); this.dm.frustumCulled = false; this.dm.visible = false; scene.add(this.dm);
    this.dd = many(this.DN, () => ({ p: V(), v: V(), s: 0, t: 0, d: 1, to: null, g: 1, sp: 0 })); for (let i = 0; i < this.DN; i++) this.dm.setColorAt(i, this.C.setHex(0xffffff)); this.di = 0; this.dOn = false;
  }

  _idle(l) { return l.reduce((a, b) => (b.t < a.t ? b : a)); }
  _on(o, p, s, dur, k = 0) { if (p) { o.p.copy(p); o.m.position.copy(p); } o.s = s; o.t = o.d = dur; o.live = 1; const U = o.m.material.uniforms; U.k.value = k; U.sd.value = Math.random() * 40; return o; }
  _held(o, al, k) { const U = o.m.material.uniforms; if (!(o.t > 0)) U.sd.value = Math.random() * 40; o.t = o.d = 0.1; o.live = al; U.k.value = k; return U; }
  _g(p) { return this.fx.ground(p.x, p.z); }

  // a new ball of water. Move it with o.p and o.r; drop(o) lets it fade. wob = how much it wobbles
  orb(p, r, bubble = false, wob = 0.3) { const o = this.orbs.find((x) => !x.on) || this.orbs[this.oi++ % this.orbs.length]; o.p.copy(p); o.r = r; o.t = 0; o.d = 1e6; o.live = o.on = true; o.fade = 0.2; const U = o.m.material.uniforms; U.k.value = bubble ? 1 : 0; U.sd.value = Math.random() * 40; U.wob.value = wob; return o; }
  drop(o, fade = 0.2) { if (!o || !o.live) return; o.live = false; o.fade = fade; o.d = o.t + fade; }
  // a wave (0 to 2). Keep calling it. w = half its width, h = its height, curl 0..1 = how far over it has broken
  wave(i, p, yaw, w, h, curl = 0.6, al = 1) { const o = this.waves[i], U = this._held(o, al, Math.max(3, w * 0.55)); U.u.value = curl; o.curl = curl; o.m.position.copy(p); o.m.rotation.set(0, yaw, 0); o.m.scale.set(w, h, h); }
  // a stream from a to b. Keep calling it
  jet(i, a, b, r, al = 1) { const o = this.jets[i % this.jets.length], L = a.distanceTo(b) || 0.01; this._held(o, al, Math.max(1.2, L * 0.22)); o.m.position.copy(a).lerp(b, 0.5); o.m.lookAt(b); o.m.scale.set(r, r, L); }
  geyser(p, r, h, dur = 0.9, down = false) { const o = this._on(this._idle(this.geysers), p, r, dur, down ? 1 : 0); o.h = h; o.keep = false; o.m.position.y = this._g(p) - 0.1; return o; }
  crown(p, r, h, dur = 0.7, spikes = 17) { const o = this._on(this._idle(this.crowns), p, r, dur, spikes); o.h = h; o.m.position.y = p.y; return o; }
  splat(p, s, dur = 0.32, fingers = 11) { return this._on(this._idle(this.splats), p, s, dur, fingers); }
  // rx, ry, rz as in fx-breath arcs. go = which way it flies
  cut(p, r, dur, rx, ry, rz, go = null) { const o = this._on(this._idle(this.cuts), p, r, dur); o.m.rotation.set(rx, ry, rz, 'YXZ'); o.go = go; return o; }
  // n puffs of spray round p, r across, drifting off along v
  mist(p, r, dur = 0.8, n = 1, v = null) { for (let i = 0; i < (this.low ? Math.ceil(n / 2) : n); i++) { const o = this._on(this._idle(this.mists), p, r * rnd(0.7, 1.2), dur * rnd(0.8, 1.3)); if (n > 1) o.m.position.add(this.X.set(rnd(-0.8, 0.8) * r, rnd(-0.1, 0.6) * r, rnd(-0.8, 0.8) * r)); o.vx = (v ? v.x : 0) + rnd(-2, 2); o.vy = (v ? v.y : 0) + rnd(1, 5); o.vz = (v ? v.z : 0) + rnd(-2, 2); } }
  pool(p, r, dur = 2) { const o = this._on(this._idle(this.pools), p, r, dur, Math.max(3, r * 0.55)); o.m.position.y = this._g(p) + 0.12; return o; }
  whirl(i, p, r, al = 1) { const o = this.whirls[i]; this._held(o, al, 0); o.m.position.copy(p); o.m.scale.set(r, r, r); }
  flood(p, r, al = 1) { const o = this.sheet; this._held(o, al, r); o.m.position.copy(p); o.m.scale.set(r, 1, r); }
  rain(al = 1) { this._held(this.wet, al, 0); }
  // n drops thrown out of p. dir = mostly that way. to = a point they are pulled into instead, from r away
  drops(p, n, speed, size = 0.2, o = {}) {
    n = Math.min(this.low ? Math.ceil(n * 0.4) : n, this.DN); const r = o.r || 0.3;
    for (let i = 0; i < n; i++) {
      const j = this.di++ % this.DN, d = this.dd[j], w = V(rnd(-1, 1), rnd(o.to || o.flat ? -0.6 : 0, 1), rnd(-1, 1)).normalize(); if (o.dir) w.multiplyScalar(o.wide === undefined ? 0.5 : o.wide).add(o.dir).normalize();
      d.p.copy(p).addScaledVector(w, o.to ? r * rnd(0.6, 1.1) : r * Math.random()); d.to = o.to || null; d.sp = speed; d.v.copy(w).multiplyScalar(o.to ? 0 : speed * rnd(0.35, 1.1)); d.s = size * rnd(0.4, 1.25); d.g = o.g === undefined ? 1 : o.g; d.t = d.d = o.to ? rnd(0.3, 0.6) : (o.dur || 1) * rnd(0.7, 1.3);
      this.dm.setColorAt(j, this.C.setHex(i % 4 === 0 ? 0xffffff : i % 4 === 1 ? AQUA : i % 4 === 2 ? 0x59f1ff : SEA));
    }
    this.dm.instanceColor.needsUpdate = true; this.dOn = true;
  }
  stop() { for (const o of this.orbs) this.drop(o, 0.1); for (const l of [this.geysers, this.crowns, this.splats, this.cuts, this.pools, this.mists]) for (const o of l) o.t = Math.min(o.t, 0.12); }

  update(dt, cam) {
    this.t += dt; const T = this.t;
    for (const o of this.orbs) {
      if (!o.on) continue; o.t += dt; if (!o.live && o.t >= o.d) { o.on = false; o.m.visible = false; continue; }
      const U = o.m.material.uniforms; o.m.visible = true; o.m.position.copy(o.p); o.m.scale.setScalar(Math.max(0.01, o.r * (0.5 + 0.5 * c01(o.t / 0.12)))); U.t.value = T; U.a.value = c01(o.t / 0.06) * (o.live ? 1 : c01((o.d - o.t) / o.fade));
    }
    const run = (o, f) => { if (!(o.t > 0)) { if (o.m.visible) o.m.visible = false; return; } o.t -= dt; const u = 1 - c01(o.t / o.d), U = o.m.material.uniforms; o.m.visible = true; U.t.value = T; U.u.value = u; f(u, U); };
    for (const o of this.waves) run(o, (u, U) => { U.u.value = o.curl; U.a.value = c01(o.t / o.d * 3) * o.live; });
    for (const l of [this.jets, this.whirls, [this.sheet, this.wet]]) for (const o of l) run(o, (u, U) => { U.a.value = c01(o.t / o.d * 3) * o.live; });
    if (this.wet.m.visible) this.wet.m.position.copy(cam.position);
    for (const o of this.geysers) run(o, (u, U) => { const k = out(c01(u * 4)); o.m.scale.set(o.s * (0.5 + 0.5 * k), o.h * k, o.s * (0.5 + 0.5 * k)); if (U.k.value > 0.5) { o.m.position.y = this._g(o.p) + o.h * (1 - k) - 0.1; } U.u.value = c01((u - 0.35) / 0.65); U.a.value = 1; });
    for (const o of this.crowns) run(o, (u, U) => { const r = o.s * (0.45 + 0.55 * out(u)); o.m.scale.set(r, Math.max(0.01, o.h * Math.sin(Math.PI * Math.min(1, 0.12 + u * 0.88)) ** 0.8), r); U.u.value = c01((u - 0.3) / 0.7); U.a.value = 1; });
    for (const o of this.splats) run(o, (u, U) => { o.m.quaternion.copy(cam.quaternion); o.m.scale.setScalar(o.s); U.a.value = 1; });
    for (const o of this.mists) run(o, (u, U) => { const k = Math.exp(-u * 2.5) * dt; o.m.position.x += o.vx * k; o.m.position.y += o.vy * k; o.m.position.z += o.vz * k; o.m.quaternion.copy(cam.quaternion); o.m.scale.setScalar(o.s * (0.55 + 0.75 * out(u))); U.a.value = 1; });
    for (const o of this.cuts) run(o, (u, U) => { if (o.go) o.m.position.addScaledVector(o.go, dt); o.m.scale.setScalar(o.s * (0.85 + 0.3 * u)); U.a.value = 1; });
    for (const o of this.pools) run(o, (u, U) => { o.m.scale.setScalar(Math.max(0.01, o.s * out(c01((o.d - o.t) / 0.35)))); U.u.value = c01((u - 0.6) / 0.4); U.a.value = 1; });
    if (this.dOn) {
      this.dOn = false; this.dm.visible = true;
      for (let i = 0; i < this.DN; i++) {
        const d = this.dd[i]; let s = 0, L = 1;
        if (d.t > 0) {
          this.dOn = true; d.t -= dt; const k = c01(d.t / d.d);
          if (d.to) { this.X.copy(d.to).sub(d.p); const l = this.X.length() || 1; d.v.copy(this.X).multiplyScalar(d.sp / l); d.p.addScaledVector(d.v, Math.min(dt, l / d.sp)); if (l < 0.7) d.t = 0; } else { d.v.multiplyScalar(Math.exp(-dt * 0.7)); d.v.y -= 52 * d.g * dt; d.p.addScaledVector(d.v, dt); if (d.p.y < this._g(d.p) + 0.05) d.t = 0; }
          s = d.s * Math.min(1, k * 4); L = d.v.length(); this.q.setFromUnitVectors(this.up, this.X.copy(d.v).divideScalar(L || 1));
        }
        const st = Math.min(2.6, 1 + L * 0.03); this.dm.setMatrixAt(i, this.M.compose(d.p, this.q, this.Y.set(s / Math.sqrt(st), s * st, s / Math.sqrt(st))));
      }
      this.dm.instanceMatrix.needsUpdate = true; if (!this.dOn) this.dm.visible = false;
    }
  }
}
