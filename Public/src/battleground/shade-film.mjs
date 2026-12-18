// What you see while a shadow is made (shade.mjs): the camera, and a painted backdrop that covers the whole arena behind the
// two of you. Only the one doing it and the one on the floor see this. Everybody else keeps looking at the game.
import * as THREE from '/vendor/three/three.module.min.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), rnd = (a, b) => a + Math.random() * (b - a);
const FONT = '"Nova Inter",system-ui,sans-serif';

function wordTex() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 512, 128);
  g.font = 'italic 900 104px ' + FONT; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 3; g.strokeStyle = '#fff'; g.fillStyle = '#9a9a9a'; g.fillText('RETURN', 250, 68, 480); g.strokeText('RETURN', 250, 68, 480);
  const t = new THREE.CanvasTexture(c); t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; return t;
}
// part 0 = dark, blue smoke coming up and one ribbon of light going past. 1 = drowning in it. 2 = the storm, with the word in it
const backdrop = (low) => new THREE.Mesh(new THREE.SphereGeometry(60, 24, 12), new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, side: THREE.BackSide, defines: { LAYERS: low ? 3 : 6 }, uniforms: { t: { value: 0 }, u: { value: 0 }, part: { value: 0 }, F: { value: V(0, 0, 1) }, word: { value: wordTex() } },
  vertexShader: 'varying vec3 D;void main(){vec4 w=modelMatrix*vec4(position,1.);D=w.xyz-cameraPosition;gl_Position=projectionMatrix*viewMatrix*w;}',
  fragmentShader: `varying vec3 D;uniform float t,u,part;uniform vec3 F;uniform sampler2D word;
  float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
  float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
  float fb(vec2 p){return n(p)*.55+n(p*2.1+3.)*.3+n(p*4.3+7.)*.15;}
  mat2 R(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
  // the word, see-through and bending like it's under water
  float say(vec2 q,vec2 at,float s,float a,float k){vec2 p=R(a)*(q-at)/s;p.y+=.1*sin(p.x*6.+t*3.+k*5.)+(n(vec2(p.x*9.,t*4.+k*9.))-.5)*.14;p.x+=(n(vec2(p.y*14.,t*6.+k))-.5)*.1;vec2 v=vec2(p.x*.5+.5,p.y*2.+.5);if(v.x<0.||v.x>1.||v.y<0.||v.y>1.)return 0.;return texture2D(word,v).r*(.55+.45*n(p*9.+t*2.));}
  void main(){vec3 d=normalize(D),r=normalize(cross(F,vec3(0.,1.,0.))),up=cross(r,F);vec2 q=vec2(dot(d,r),dot(d,up))/max(dot(d,F),.2);vec3 c;
  if(part<.5){
    float f=fb(vec2(q.x*2.6,q.y*1.3-t*1.5)),g=fb(vec2(q.x*6.+f*2.,q.y*2.2-t*2.6));
    c=mix(vec3(.004,.006,.03),vec3(.02,.06,.5),smoothstep(.45,.85,f+.25-q.y*.35));c=mix(c,vec3(.12,.3,1.),smoothstep(.62,.86,g)*smoothstep(.5,-.6,q.y));
    float y=q.y+.12-.22*sin(q.x*1.7+t*5.)-.1*q.x,w=.05+.05*n(vec2(q.x*3.-t*9.,1.)),x=u*4.2-1.6-q.x,b=smoothstep(w*1.6,0.,abs(y))*smoothstep(-.6,.2,x)*smoothstep(2.4,.6,x);
    c+=vec3(.08,.25,1.)*b*1.6+vec3(.7,.85,1.)*smoothstep(w*.35,0.,abs(y))*b;
  }else if(part<1.5){
    vec2 p=R(.22)*q;float f=fb(vec2(p.x*5.+sin(p.y*2.+t*2.),p.y*.9-t*3.4)),g=n(vec2(p.x*26.,p.y*1.4-t*7.));
    c=mix(vec3(.01,.01,.08),vec3(.05,.08,.62),smoothstep(.3,.7,f));c=mix(c,vec3(.34,.22,.95),smoothstep(.6,.82,f)*.8);c+=vec3(.5,.65,1.)*smoothstep(.8,.97,g)*smoothstep(.45,.75,f);
  }else{
    float ra=length(q-vec2(.12,-.1)),th=atan(q.y+.1,q.x-.12);vec2 w=q+vec2(fb(q*1.6+t*.8),fb(q*1.6-t*.7+9.))*.55;float f=fb(w*1.7+vec2(t*.5,-t*.3));
    c=mix(vec3(.015,.02,.22),vec3(.05,.1,.95),smoothstep(.25,.6,f));c=mix(c,vec3(.3,.45,1.),smoothstep(.55,.85,f)*.75);c+=vec3(.5,.68,1.)*exp(-ra*3.6)*(.5+.6*u);
    // dry brush strokes crossing every way
    for(int i=0;i<LAYERS;i++){float k=float(i),a=k*1.13+.5*sin(t*.9+k)+th*.22;vec2 p=R(a)*(q*(1.+.15*k));
      float s=n(vec2(p.x*1.7+t*(mod(k,2.)<.5?3.4:-3.)+k*7.,p.y*(17.+k*5.))),m=smoothstep(.48,.64,n(q*2.1+vec2(k*3.7,t*1.6+k)));
      c=mix(c,mix(vec3(.28,.45,1.),vec3(.93,.97,1.),smoothstep(.78,.95,s)),smoothstep(.7,.84,s)*m*(.45+.55*u));}
    // big black wings of shadow sweeping round
    for(int i=0;i<3;i++){float k=float(i),a=k*2.1+t*.75*(1.-.25*k)+.5;vec2 p=R(a)*(q-vec2(.1,-.08));float x=p.x,y=p.y-.34*sin(x*2.3+t*1.3+k*2.)-.28*x*x*(k<1.5?1.:-1.),v=(.17*smoothstep(0.,.25,x)*smoothstep(1.9,.5,x)+.02)*(.7+.6*n(vec2(x*5.-t*3.,k)));
      c=mix(c,vec3(.01,.02,.15)+vec3(.04,.1,.5)*smoothstep(v*.3,v,abs(y)),smoothstep(v,v*.72,abs(y))*step(0.,x)*.93);}
    float wd=say(q,vec2(.4,.2),.36+.1*u,.1,1.)*smoothstep(.05,.3,u)+say(q,vec2(-.52,.38),.34,-.16,2.)*smoothstep(.25,.45,u)+say(q,vec2(.82,.43),.26,.2,3.)*smoothstep(.4,.6,u)+say(q,vec2(.86,-.26),.24,-.1,4.)*smoothstep(.55,.7,u)+say(q,vec2(.06,.5),.3,.04,5.)*smoothstep(.68,.85,u);
    c+=vec3(.75,.88,1.)*min(wd,1.)*1.1;
    // one flash of a blade right at the end
    vec2 p=R(-.16)*(q-vec2(-.35+(u-.86)*3.,-.3));c+=vec3(.75,.93,1.)*smoothstep(.045,0.,abs(p.y)*(1.+abs(p.x)*1.6))*smoothstep(1.1,.1,abs(p.x))*smoothstep(.84,.9,u)*2.2;
  }
  c*=1.-.35*smoothstep(.7,1.7,length(q));gl_FragColor=vec4(c,1.);}` }));

// the sign that slides in between the two of you
function signTex(name) {
  const c = document.createElement('canvas'); c.width = 640; c.height = 384; const g = c.getContext('2d');
  const edge = () => { g.beginPath(); for (const [x, y] of [[44, 30], [560, 30], [612, 84], [596, 354], [88, 354], [28, 296]]) g.lineTo(x, y); g.closePath(); };
  edge(); const b = g.createLinearGradient(0, 30, 120, 354); b.addColorStop(0, 'rgba(8,12,66,.94)'); b.addColorStop(0.55, 'rgba(24,18,120,.9)'); b.addColorStop(1, 'rgba(6,8,44,.95)'); g.fillStyle = b; g.fill(); g.save(); g.clip();
  for (let i = 0; i < 46; i++) { const x = (i * 137) % 640, y = (i * 211) % 384, r = 30 + (i * 53) % 80, q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, i % 3 ? 'rgba(58,70,255,.2)' : 'rgba(150,90,255,.2)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); } g.restore();
  g.shadowColor = '#3fb0ff'; for (const [w, s, k] of [[12, 26, 'rgba(46,120,255,.55)'], [5, 18, '#7fd8ff'], [2, 8, '#ffffff']]) { g.lineWidth = w; g.shadowBlur = s; g.strokeStyle = k; edge(); g.stroke(); }
  g.lineWidth = 4; g.shadowBlur = 14; g.strokeStyle = '#d6f4ff'; for (const [x, y, q] of [[60, 20, 190], [330, 364, 220]]) { g.beginPath(); g.moveTo(x, y); for (let i = 1; i <= 9; i++) g.lineTo(x + q * i / 9, y + (i % 2 ? -9 : 8) * (i % 3 ? 1 : 0.4)); g.stroke(); }
  g.shadowBlur = 10; g.textAlign = 'center'; g.fillStyle = '#eaf6ff'; g.font = 'italic 900 46px ' + FONT; g.fillText('SHADOW OATH', 322, 112, 480); g.shadowBlur = 0; g.fillStyle = '#5f7bff'; g.fillRect(160, 132, 324, 3);
  g.fillStyle = '#c3d0ff'; g.font = '700 30px ' + FONT; g.fillText(name + ' is down.', 322, 186, 480); g.fillText('Keep their shadow?', 322, 228, 480);
  g.fillStyle = 'rgba(90,150,255,.35)'; g.beginPath(); for (const [x, y] of [[226, 262], [430, 262], [416, 318], [212, 318]]) g.lineTo(x, y); g.closePath(); g.fill(); g.lineWidth = 2; g.strokeStyle = '#a9dcff'; g.stroke(); g.fillStyle = '#ffffff'; g.font = '900 30px ' + FONT; g.fillText('KEEP', 321, 301);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
export function sign(name) { const m = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 2.76), new THREE.MeshBasicMaterial({ map: signTex(name), transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false, toneMapped: false })); m.renderOrder = 7; return m; }

let shots = 0;
export class Film {
  // c: scene, me, low, room() = in the dressing room, calm(), hud(on), flash(v), grade(...), cine(shot or null), turn(yaw)
  constructor(c, id) { this.c = c; this.id = id; this.x = null; this.seen = 0; this.dome = null; this.washed = null; }
  get on() { return this.x !== null; }
  make() { if (this.dome) return; this.dome = backdrop(this.c.low); this.dome.renderOrder = 1; this.dome.frustumCulled = false; this.dome.visible = false; this.c.scene.add(this.dome); }
  // x = the finisher that's playing, t = seconds in. Called every frame it plays
  step(x, t) {
    const c = this.c, me = c.me; if ((x.a !== me && x.d !== me) || x.noFilm || c.room()) return; if (t >= 5.5 || (x.a === me && (!me.emote || me.emote.id !== this.id))) { x.noFilm = true; this.cut(); return; }
    if (this.x !== x) { this.cut(); this.x = x; x.shots = ++shots; c.hud(false); this.make(); } this.seen = 3;
    const A = x.a.pos, f = x.f, P = x.p, at = (o, l, y, k) => V(o.x + f.z * l + f.x * k, P.y + y, o.z - f.x * l + f.z * k), U = this.dome.material.uniforms, head = x.d.f.j.head.getWorldPosition(V()), calm = c.calm(), J = (j) => V(rnd(-j, j), rnd(-j, j), rnd(-j, j)); head.y += 0.5; let part = -1, u = 0;
    const shot = (key, from, to, fov, roll = 0) => { const d = from.sub(to), n = d.length() || 1; c.cine({ look: to, yaw: Math.atan2(d.x, d.z), pitch: Math.asin(d.y / n), dist: n, fov, roll, cut: 'oath' + x.shots + key, k: 60, free: true }); }, jit = calm ? 0 : 0.05;
    if (t < 1.02) shot('a', at(A, -1.9 - t * 0.2, 5.3, -3.1 + t * 0.5), at(P, 0.4, 2.5, -1.5), 58);                                 // over their shoulder, and the sign
    else if (t < 1.36) shot('b', at(P, 1.9, 0.7, -2.9 + (t - 1) * 0.8), head.add(V(0, -0.4, 0)), 50, 0.12);                         // low, by the one on the floor
    else if (t < 1.74) { part = 0; u = (t - 1.36) / 0.38; shot('c', at(P, -2.3 + u * 0.7, 2.7, -4.6), head.add(V(0, -0.25, 0)), 44, -0.06); }
    else if (t < 2.4) { part = 1; u = (t - 1.74) / 0.66; shot('d', at(P, 1.5 - u * 0.6, 2.9, -4.1 + u * 0.5).add(J(jit)), head.add(V(0, -0.1, 0)), 40, 0.16 - u * 0.1); }
    else if (t < 4.66) { part = 2; u = (t - 2.4) / 2.26; shot('e', at(A, -1.75, 5.5, -5.3 + u * 0.9).add(J(jit * (1 + 2 * u))), at(A, 1.4, 4.5, 6), 60 + 5 * u, -0.03 + 0.05 * u); }      // hand out into the storm
    else shot('f', at(A, 6.5, 5 + (t - 4.66) * 0.6, -9 - (t - 4.66) * 2), at(A, 0.6, 2.7, 3.4), 50);                         // back in the arena, and it's kneeling there
    const on = part >= 0; this.dome.visible = on; if (on) { this.dome.position.copy(P); U.t.value = t * (calm ? 0.5 : 1); U.u.value = u; U.part.value = part; U.F.value.copy(f); } this.tint(x, on ? part === 2 ? 1 : part ? 0.85 : 0.6 : 0);
    if (calm) { if (x.once('w4', 4.64)) c.flash(0.2); return; }
    if (x.once('w0', 1.7)) c.grade(17, 1, 60, { snap: true, p: 1, w: head }); if (x.once('w1', 1.76)) { c.grade(17, 0, 60, { snap: true }); c.flash(0.4); } if (x.once('w2', 4.62)) c.grade(17, 1, 60, { snap: true, p: 1, w: x.up(3) }); if (x.once('w3', 4.72)) { c.grade(17, 0, 60, { snap: true }); c.flash(0.3); }
  }
  // both of them in front of the backdrop, washed in its blue
  tint(x, k) {
    if (k > 0 && !this.washed) { const l = new Map(), o = []; for (const e of [x.a, x.d]) e.f.root.traverse((m) => { if (!m.isMesh && !m.isLine) return; o.push([m, m.renderOrder]); m.renderOrder += 2; const q = m.material; if (q && q.color && !l.has(q)) l.set(q, q.color.clone()); }); this.washed = { l, o }; }
    if (!this.washed) return; if (k <= 0) { for (const [q, c] of this.washed.l) q.color.copy(c); for (const [m, r] of this.washed.o) m.renderOrder = r; this.washed = null; return; }
    for (const [q, c] of this.washed.l) { const g = c.r * 0.3 + c.g * 0.55 + c.b * 0.15; q.color.setRGB(c.r * (1 - k) + g * 0.2 * k, c.g * (1 - k) + g * 0.32 * k, c.b * (1 - k) + (0.18 + g * 1.3) * k); }
  }
  // the finisher stopped playing without saying so (somebody left)
  check() { if (this.x && --this.seen < 0) { this.x.noFilm = true; this.cut(); } }
  // back to the game
  cut() { const x = this.x, c = this.c; if (!x) return; this.x = null; this.tint(x, 0); this.dome.visible = false; c.grade(0, 0, 60, { snap: true }); c.cine(null); c.hud(true); if (x.a === c.me) c.turn(x.yaw + Math.PI + 0.5); }
}
