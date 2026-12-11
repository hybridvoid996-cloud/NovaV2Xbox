// The painted panel behind a finishing blow: for a split second the arena is brushed over with ink,
// Dragon Slayer's dragon roars behind the two fighters, then the paint is wiped away again.
// One quad. It's drawn after the arena and pushes the depth all the way back, so the fighters and their effects land on top of it.
import * as THREE from '/vendor/three/three.module.min.js';

const c01 = (v) => v < 0 ? 0 : v > 1 ? 1 : v, v = new THREE.Vector3();
// how each one is painted: which way the brush goes (radians), lines (0 = burst, 1 = along the brush, 2 = swirl),
// and where the dragon sits: x, y from the middle (in screen heights), size, tilt. ink: 0 = black and purple, 1 = the other way round (dark ink on white paper), 2 = midnight blue and pink. cut: the picture is slashed in two
const LOOKS = [
  { ang: 0.08, line: 1, d: [0.26, 0.12, 0.98, 0] },           // straight through
  { ang: -1.1, line: 2, d: [-0.3, -0.04, 1, 0.5], ink: 2 },          // juggle
  { ang: -0.75, line: 1, d: [-0.3, 0.1, 1.05, 0], ink: 1, cut: 1 },     // claws
  { ang: 0.02, line: 0, d: [0.22, 0.1, 1.08, 0] },             // cannon
  { ang: 1.5, line: 1, d: [0.28, 0.02, 1.02, -0.8] },          // straight up
  { ang: 0.25, line: 1, d: [0.3, 0.08, 1, 0.15] },        // charge
  { ang: -1.5, line: 0, d: [0.12, 0.2, 1, 0.6] },          // straight down
  { ang: 0.9, line: 0, d: [-0.28, 0.08, 1.02, 0.1], ink: 1 },   // swarm
  { ang: 0.05, line: 1, d: [0.3, 0.06, 1.05, 0], ink: 2, cut: 1 },   // outrun
  { ang: -0.35, line: 2, d: [0.26, 0.1, 1.04, 0.2] },           // hammer throw
  { ang: -1.5, line: 0, d: [-0.2, 0.16, 1.1, 0.7], ink: 2 },     // meteor
  { ang: 0.5, line: 0, d: [0.02, 0.14, 1.3, 0], cut: 1 },     // feeding time
  // Monster Garoku's. red: 1 = black and red, with ink 1 = black ink and red on white paper
  { red: 1, ang: 0.1, line: 1, d: [0.3, 0.08, 0.95, 0] },            // 12: dragged
  { red: 1, ang: -1.5, line: 0, d: [-0.28, 0.1, 1, 0.2], ink: 1 },        // 13: spine
  { red: 1, ang: 0.6, line: 2, d: [0.28, 0.1, 1, -0.2] },            // 14: pinwheel
  { red: 1, ang: 0.02, line: 0, d: [0.02, 0.1, 1.25, 0], ink: 1 },        // 15: through the heart
  { red: 1, ang: 1.5, line: 1, d: [0.28, 0, 1, 0] },            // 16: yo-yo
  { red: 1, ang: -0.7, line: 1, d: [-0.3, 0.1, 1, 0], cut: 1 },           // 17: run through
  { red: 1, ang: -1.5, line: 1, d: [0.26, 0.14, 1, 0.3] },            // 18: stomped
  { red: 1, ang: -1, line: 0, d: [-0.02, 0.12, 1.2, 0] },            // 19: skull dive
  { red: 1, ang: 1.5, line: 0, d: [0.28, 0.04, 1, 0], ink: 1 },          // 20: grave toss
  { red: 1, ang: -1.2, line: 1, d: [-0.28, 0.1, 1.05, 0.3], cut: 1 },       // 21: heel
  { red: 1, ang: 0.4, line: 2, d: [0.26, 0.1, 1.05, 0] },            // 22: ribbon
  { red: 1, ang: 0.03, line: 0, d: [-0.26, 0.1, 1.05, 0], ink: 1, cut: 1 },    // 23: wall
  { red: 1, ang: 0.05, line: 0, d: [0.3, 0.08, 1.1, 0] },            // 24: the mark
  { red: 1, ang: -0.8, line: 2, d: [0.02, 0.12, 1.2, 0], cut: 1 },         // 25: a thousand claws
];

export class ArtCard {
  constructor(scene) {
    const map = new THREE.TextureLoader().load('/Img/battleground/dragon-slayer.png'), map2 = this.map2 = new THREE.TextureLoader().load('/Img/battleground/monster-garoku.png');
    this.U = { t: { value: 0 }, inn: { value: 0 }, off: { value: 0 }, asp: { value: 1 }, ang: { value: 0 }, line: { value: 0 }, flip: { value: 1 }, sd: { value: 0 }, ink: { value: 0 }, cut: { value: 0 }, red: { value: 0 }, map2: { value: map2 }, ctr: { value: new THREE.Vector2(0.5, 0.5) }, d: { value: new THREE.Vector4() }, map: { value: map } };
    this.m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: this.U, depthFunc: THREE.AlwaysDepth, depthWrite: true, fog: false, toneMapped: false,
      vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,.99999,1.);}',
      fragmentShader: `varying vec2 vUv;uniform float t,inn,off,asp,ang,line,flip,sd,ink,cut,red;uniform vec2 ctr;uniform vec4 d;uniform sampler2D map,map2;
      float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}
      float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
      vec4 tx(vec2 u){vec4 c=red>.5?texture2D(map2,u):texture2D(map,u);return u.x<0.||u.y<0.||u.x>1.||u.y>1.?vec4(0.):c;}
      void main(){vec2 q=(vUv-.5)*vec2(asp,1.);vec2 D=vec2(cos(ang)*flip,sin(ang)),S=vec2(-D.y,D.x);float a=dot(q,D),b=dot(q,S),R=.5*(abs(D.x)*asp+abs(D.y));
        vec2 q0=q;float ck=dot(q,normalize(vec2(flip*.62,1.)))-.02,op=cut*smoothstep(.05,.14,t)*.075;q+=normalize(vec2(1.,-flip*.62))*sign(ck)*op;
        // the brush: long bristles along the stroke, so it goes on and comes off with torn ends
        float br=n(vec2(b*26.+sd,a*1.5))*.55+n(vec2(b*70.+sd,a*3.))*.45,p=(a+R)/(2.*R)+(br-.5)*.34;
        float on=inn*1.5-.2-p,gone=p-(off*1.5-.2);if(on<0.||gone<0.)discard;float rim=1.-smoothstep(0.,.05,min(on,gone));
        vec2 c=(vUv-ctr)*vec2(asp,1.);float r=length(c),th=atan(c.y,c.x),s;
        if(line<.5)s=n(vec2(th*10.+sd,r*1.2-t*3.))*.6+n(vec2(th*31.,r*2.-t*5.))*.4;
        else if(line<1.5)s=n(vec2(b*15.+sd,a*.9-t*4.))*.6+n(vec2(b*48.,a*1.6-t*7.))*.4;
        else{float w=th+log(r+.06)*2.2-t*3.;s=.5+.32*sin(w*5.)+(n(vec2(w*9.,r*7.))-.5)*.6;}
        float far=smoothstep(.12,.75,r);
        vec3 col=mix(vec3(.045,.02,.09),vec3(.17,.07,.36),smoothstep(.42,.5,s));col=mix(col,vec3(.43,.2,.86),smoothstep(.6,.64,s)*far);col=mix(col,vec3(.96,.92,1.),smoothstep(.73,.76,s)*far);
        if(ink>1.5){float k=dot(col,vec3(.33));col=mix(vec3(.02,.04,.16),vec3(.1,.13,.42),smoothstep(.42,.5,s));col=mix(col,vec3(.86,.3,.95),smoothstep(.6,.64,s)*far);col=mix(col,vec3(1.,.93,1.),smoothstep(.73,.76,s)*far);}
        else if(ink>.5){col=mix(vec3(.97,.95,1.),vec3(.86,.78,1.),smoothstep(.42,.5,s));col=mix(col,vec3(.5,.24,.92),smoothstep(.6,.64,s)*far);col=mix(col,vec3(.07,.03,.15),smoothstep(.73,.76,s)*far);}
        // flicked paint
        vec2 g=q*9.+sd,gi=floor(g);float k=h(gi),sp=step(length(fract(g)-.5-(vec2(h(gi+3.),h(gi+7.))-.5)*.5),.2*k*k);col=mix(col,vec3(.62,.4,1.),sp*step(.72,h(gi+9.)));
        // the dragon, cut down to flat ink colours with a white edge
        vec2 e=q-vec2(d.x*flip,d.y);float cs=cos(d.w*flip),sn=sin(d.w*flip);e=mat2(cs,-sn,sn,cs)*e/(d.z*(.92+.1*inn));e.x*=red>.5?1.:-flip;e+=.5;e+=(vec2(n(e*9.+t*3.),n(e*9.+7.-t*3.))-.5)*.012;
        vec4 x=tx(e);float w=0.;for(int i=0;i<8;i++){float z=float(i)*.7854;w=max(w,tx(e+vec2(cos(z),sin(z))*.009).a);}
        col=mix(col,ink>.5&&ink<1.5?vec3(.07,.03,.15):vec3(1.),smoothstep(.45,.55,w));
        if(red>.5){if(x.a>.4){float l=smoothstep(.25,.7,x.g),r=smoothstep(.3,.55,x.r);vec3 o=mix(vec3(.02,.0,.05),vec3(.1,.05,.95),r);col=mix(o,vec3(1.),l);}}
        else if(x.a>.4){float l=dot(x.rgb,vec3(.35,.45,.2));vec3 o=mix(vec3(.07,.03,.15),vec3(.33,.14,.78),smoothstep(.3,.34,l));o=mix(o,vec3(.62,.44,1.),smoothstep(.58,.62,l));o=mix(o,vec3(.97,.94,1.),smoothstep(.83,.87,l));float eye=smoothstep(.12,.3,x.r-x.b);o=mix(o,mix(vec3(1.,.25,.3),vec3(1.,.95,.95),smoothstep(.55,.9,x.g)),eye);col=o;}
        if(cut>.5){float e1=abs(ck)-op*.32*(1.1-abs(dot(q0,normalize(vec2(1.,-flip*.62)))));col=mix(col,vec3(.5,.16,1.),step(e1,.016));col=mix(col,vec3(1.),step(e1,.0));}
        if(red>.5)col=vec3(col.b,col.g*.8,col.g*.8+.2*col.r*col.g);        // the same paint with the purple turned to red
        gl_FragColor=vec4(mix(col,vec3(1.),rim*.9),1.);}` }));
    this.m.frustumCulled = false; this.m.renderOrder = 20; this.m.visible = false; scene.add(this.m); this.list = []; this.t = 0; this.d = 0;
  }
  // who = fighters drawn on top. at = point the lines burst from. right = the hit goes toward the right of the screen
  play(look, dur, who, at, right) {
    const L = LOOKS[look] || LOOKS[0], U = this.U; this._free(); this.t = 0; this.d = dur; U.ang.value = L.ang; U.line.value = L.line; U.flip.value = right ? 1 : -1; U.sd.value = Math.random() * 40; U.d.value.set(...L.d); U.ink.value = L.ink || 0; U.red.value = L.red || 0; U.cut.value = L.cut || 0; this.at = at;
    for (const f of who) f.root.traverse((o) => { if (o.isMesh || o.isSprite) { this.list.push(o, o.renderOrder); o.renderOrder = o.material.transparent ? 22 : 21; } }); this.m.visible = true;
  }
  _free() { for (let i = 0; i < this.list.length; i += 2) this.list[i].renderOrder = this.list[i + 1]; this.list.length = 0; this.m.visible = false; }
  stop() { if (this.m.visible) this.t = Math.max(this.t, this.d - 0.16); }
  update(dt, cam) {
    if (!this.m.visible) return; this.t += dt; const U = this.U; if (this.t >= this.d) { this._free(); return; }
    U.t.value = this.t; U.inn.value = c01(this.t / 0.09); U.off.value = c01((this.t - this.d + 0.16) / 0.16); U.asp.value = cam.aspect;
    v.copy(this.at).project(cam); U.ctr.value.set(c01(v.x * 0.5 + 0.5), c01(v.y * 0.5 + 0.5));
  }
}
