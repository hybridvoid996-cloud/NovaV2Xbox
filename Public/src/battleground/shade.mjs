// Shadow Oath: the finisher that keeps the one you knocked out. Their shadow gets up with a blade made of crystal and fights
// for you until you're knocked out yourself.
//   Shades = every shadow in the game, yours and everybody else's: how they follow, fight, throw, call copies and fall apart
//   ShadeBar = the three buttons you get while you have one. What you see while it's made (the film) is in shade-film.mjs
// Who decides what: your game decides what your shadow does and tells the others. Whoever it swings at checks on their own
// screen if it reached them, the same way they look after their own health.
import * as THREE from '/vendor/three/three.module.min.js';
import { PROPS } from './props.mjs?v=6';
import { Film } from './shade-film.mjs?v=1';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0), S = Math.sin, TAU = Math.PI * 2, c01 = (v) => v < 0 ? 0 : v > 1 ? 1 : v, ez = (v) => { v = c01(v); return v * v * (3 - 2 * v); }, rnd = (a, b) => a + Math.random() * (b - a), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const arm = (A, x, y, z, b) => { A.x = x; A.y = y; A.z = z; A.b = b; }, flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export const OATH = { id: 'f_shade', cut: 2, copyCut: 1, sword: 5, every: 1.35, copies: 3, stay: 11, reach: 5.2, seek: 120, throwCd: 8, callCd: 45, bonus: 10 };
const SMOKE = [0x2436ff, 0x5a3cff, 0x8f7cff], DARK = [0x05060f, 0x0a0d24, 0x141238], ICE = 0x46dcff;

// ---------- poses ----------
const KNEEL = (P, k, t) => {
  const b = S(t * 1.9) * 0.02; P.bob = -1.5 * k; P.legL.x = -1.5 * k; P.legL.b = 1.55 * k; P.legR.x = 0.12 * k; P.legR.b = 1.6 * k; P.legL.py = P.legR.py = 0.11 * k;
  P.torso.x = (0.5 + b) * k; P.head.x = (0.5 - b) * k; arm(P.armL, -0.95 * k, 0, 0.12 * k, 0.75 * k); arm(P.armR, -0.45 * k, 0, -0.28 * k, 0.12 * k);
};
const CUT = [(P, t) => {          // down from over the shoulder
  const w = ez(t / 0.16) * (1 - ez((t - 0.18) / 0.07)), h = ez((t - 0.18) / 0.08), o = 1 - ez((t - 0.42) / 0.16);
  arm(P.armR, (-2.8 * w - 0.35 * h) * o, 0, (-0.55 * w + 0.55 * h) * o, (0.7 * w + 0.1) * o); arm(P.armL, 0.4 * o, 0, 0.5 * o, 0.8 * o); P.torso.y = (-0.55 * w + 0.6 * h) * o; P.torso.x = (-0.12 * w + 0.42 * h) * o; P.legL.x = -0.6 * o; P.legL.b = 0.5 * o; P.legR.x = 0.5 * o; P.bob = -0.35 * o;
}, (P, t) => {                    // across
  const w = ez(t / 0.16) * (1 - ez((t - 0.18) / 0.07)), h = ez((t - 0.18) / 0.08), o = 1 - ez((t - 0.42) / 0.16);
  arm(P.armR, (-1.35 * w - 1.5 * h) * o, 0, (1.15 * w - 1.25 * h) * o, 0.6 * w * o); arm(P.armL, 0.3 * o, 0, 0.4 * o, o); P.torso.y = (0.75 * w - 0.75 * h) * o; P.torso.x = 0.15 * o; P.legL.x = -0.4 * o; P.legL.b = 0.5 * o; P.legR.x = 0.45 * o; P.bob = -0.3 * o;
}];
const HURL = (P, t) => {
  const w = ez(t / 0.26) * (1 - ez((t - 0.3) / 0.08)), h = ez((t - 0.3) / 0.09), o = 1 - ez((t - 0.6) / 0.2);
  arm(P.armR, (-2.6 * w - 1.25 * h) * o, 0, (-0.7 * w + 0.2 * h) * o, 1.1 * w * o); arm(P.armL, (-1.2 * w + 0.5 * h) * o, 0, 0.35 * o, 0.3 * o); P.torso.y = (-0.8 * w + 0.7 * h) * o; P.torso.x = (-0.2 * w + 0.35 * h) * o; P.legL.x = -0.7 * o; P.legL.b = 0.4 * o; P.legR.x = 0.55 * o; P.bob = -0.35 * o;
};
const CALL = (P, t) => {          // the blade goes up, then into the floor
  const u = ez(t / 0.35) * (1 - ez((t - 0.5) / 0.1)), d = ez((t - 0.5) / 0.1) * (1 - ez((t - 1.15) / 0.25));
  arm(P.armR, -3 * u - 0.75 * d, 0, 0.12 * d, 0.1 * u + 0.25 * d); arm(P.armL, -3 * u - 0.75 * d, 0, -0.12 * d, 0.1 * u + 0.25 * d); P.torso.x = -0.15 * u + 0.55 * d; P.head.x = -0.35 * u + 0.1 * d; P.legL.x = -0.75 * d; P.legL.b = 0.9 * d; P.legR.x = 0.5 * d; P.legR.b = 0.4 * d; P.bob = -0.6 * d;
};
const TORN = (P, t) => {
  const k = ez(t / 0.22), w = S(t * 40) * 0.06; arm(P.armL, 0.35 * k, 0, (1.35 + w) * k, 0.2); arm(P.armR, 0.35 * k, 0, (-1.35 + w) * k, 0.2);
  P.torso.x = -0.45 * k; P.head.x = -0.75 * k; P.head.z = w; P.legL.x = 0.25 * k; P.legR.x = 0.1 * k; P.legL.b = 0.5 * k; P.legR.b = 0.3 * k;
};
// where each one stands next to you (left, ahead), and which side of somebody it goes for
const BESIDE = [[-3.5, -1.6], [3.6, -2], [-6.4, -4], [6.4, -4.2]], ROUND = [0.5, -0.9, 2.1, -2.2], TELL = { cut: 'c', hurl: 't', call: 's' };

// ---------- what a shadow is made of ----------
const HIDDEN = new THREE.MeshBasicMaterial({ visible: false }), EDGE = new THREE.LineBasicMaterial({ color: 0x1c2470 });
const skin = (u, base) => new THREE.ShaderMaterial({ uniforms: { t: u.t, gone: u.gone, y0: u.y0, hot: u.hot, base: { value: base } }, side: THREE.DoubleSide,
  vertexShader: `varying vec3 N,Q,W;void main(){vec4 p=vec4(position,1.);vec3 m=normal;
#ifdef USE_INSTANCING
  p=instanceMatrix*p;m=mat3(instanceMatrix)*m;
#endif
  vec4 w=modelMatrix*p;W=w.xyz;vec4 v=viewMatrix*w;Q=v.xyz;N=normalMatrix*m;gl_Position=projectionMatrix*v;}`,
  fragmentShader: `varying vec3 N,Q,W;uniform float t,gone,y0,hot,base;
  float h(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
  float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
  void main(){float s=n3(vec3(W.x*1.5,W.y*1.1-t*1.5,W.z*1.5)),q=n3(W*4.3-vec3(0.,t*2.2,0.));
  if(gone>.001){float g=(1.-clamp((W.y-y0)/6.5,0.,1.))*.35+(s*.6+q*.4)*.65;if(g<gone*1.06)discard;if(g<gone*1.06+.07){gl_FragColor=vec4(mix(vec3(.2,.35,1.),vec3(.85,.95,1.),q),1.);return;}}
  vec3 n=normalize(N);if(!gl_FrontFacing)n=-n;float r=pow(1.-abs(dot(n,normalize(Q))),4.),l=n.y*.5+.5;
  vec3 c=vec3(.004,.005,.014)+vec3(.008,.01,.026)*l*l+vec3(.016,.02,.045)*base*l;
  c+=mix(vec3(.02,.07,.8),vec3(.25,.08,.8),smoothstep(.3,.7,s))*(r*(.6+.6*s)+.016*smoothstep(.5,.85,s))*(1.+hot);
  c+=vec3(.3,.42,1.)*pow(1.-abs(q*2.-1.),18.)*smoothstep(.62,.85,s)*(.35+hot);
  gl_FragColor=vec4(c,1.);
  #include <colorspace_fragment>
  }` });

const nameOf = (d) => String(d.name || (d.remote ? 'Player' : 'Dummy')).slice(0, 18);
const scrap = (g) => { g.removeFromParent(); g.traverse((m) => { if (m.geometry) m.geometry.dispose(); if (m.material && !m.material.isLineBasicMaterial) m.material.dispose(); }); };

class Shade {
  // n = 0 the real one, 1 to 3 = a copy it called
  constructor(st, owner, spec, n, pos, yaw) {
    const b = st.body(spec); Object.assign(this, { st, owner, spec, n, b, f: b.f, u: b.u, pos: pos.clone(), vel: V(), yaw, vy: yaw, doing: 'rise', done: false, t: 0, T: null, go: null, cd: n * 0.35, kn: 1, rest: 0, em: 0, life: n ? OATH.stay : Infinity, dead: false, alt: 0, quick: n > 0, lag: 0, sw: -0.2, serial: 0, demo: false, heard: {} });
    this.sword = PROPS.oath(); this.sword.visible = false; b.f.hand.R.add(this.sword); this.u.gone.value = 1; this.u.hot.value = 1; b.f.root.visible = true; b.f.root.scale.setScalar(1); b.f.spin.rotation.set(0, 0, 0);
  }
  is(s) { return this.doing === s; }
  act(s) { this.doing = s; this.t = 0; this.done = false; }
  hand() { return this.f.hand.R.getWorldPosition(V()); }
  die(quick) { if (this.is('die')) return; this.act('die'); this.quick = !!quick; this.go = null; if (quick) return; const c = this.st.c; c.say('rise', 0.9, 0.6, this.pos); c.say('crack', 0.6, 0.8, this.pos); c.mfx.shock(this.pos, 10, 0.45, 0x5a3cff); }
  step(dt) {
    const o = this.owner; this.t += dt; this.cd -= dt; this.lag -= dt; this.u.t.value += dt; this.u.hot.value *= Math.exp(-dt * 3); let pose = null;
    if (this.is('die')) return this.stepDie(dt);
    if (this.is('rise')) this.stepRise();
    else if (this.is('cut')) { pose = (P) => CUT[this.alt](P, this.t); this.face(dt, 18); if (this.t > 0.2 && !this.done) { this.done = true; this.land(); } if (this.t > 0.56) this.act('on'); }
    else if (this.is('hurl')) {
      pose = (P) => HURL(P, this.t); this.face(dt, 18); if (this.t > 0.33 && !this.done) { this.done = true; this.sword.visible = false; this.st.fling(this); }
      if (this.t > 1) { this.sword.visible = true; this.sword.scale.setScalar(0.01 + 0.99 * ez((this.t - 1) / 0.2)); } if (this.t > 1.2) { this.sword.scale.setScalar(1); this.act('on'); }
    } else if (this.is('call')) { pose = (P) => CALL(P, this.t); if (this.t > 0.56 && !this.done) { this.done = true; this.st.rising(this); } if (this.t > 1.4) this.act('on'); }
    this.move(dt, this.is('on'));
    // kneels by your side when nothing has happened for a while
    const go = Math.hypot(this.vel.x, this.vel.z), calm = this.is('on') && !this.T && go < 1 && Math.hypot(o.vel.x, o.vel.z) < 1 && !o.attack && !o.move; this.rest = calm ? this.rest + dt : 0;
    if (!this.is('rise')) { const low = this.rest > 5; this.kn += ((low ? 1 : 0) - this.kn) * (1 - Math.exp(-dt * (low ? 5 : 11))); } if (!pose && this.kn > 0.02) pose = (P) => KNEEL(P, this.kn, this.u.t.value);
    const to = this.is('on') ? this.kn > 0.3 ? -0.1 : go > 8 ? 0.9 : -0.35 : this.is('cut') ? -1.15 : this.is('hurl') ? -1.5 : this.is('call') ? this.t > 0.5 ? -0.1 : -2.6 : -0.2; this.sw += (to - this.sw) * (1 - Math.exp(-dt * 20)); this.sword.rotation.x = this.sw;
    this.paint(dt, pose); this.smoke(dt); if (this.n && (this.life -= dt) <= 0 && this.is('on')) this.die(true);
  }
  // up out of the floor on one knee, then it stands and the blade comes to its hand
  stepRise() {
    const c = this.st.c, q = this.quick, A = q ? 0.35 : 1.5, B = q ? 0.35 : 0.8, s = ez((this.t - A * 0.8) / 0.3); this.u.gone.value = 1 - c01(this.t / (q ? 0.45 : 0.6)); this.kn = 1 - ez((this.t - A) / B); this.sword.visible = s > 0.01; this.sword.scale.setScalar(Math.max(0.01, s));
    if (this.sword.visible && !this.done) { this.done = true; const p = this.hand(); c.show.emit('star', p, { n: 5, s: 1, v: 6, life: 0.4, c: [0xffffff, ICE] }); c.say('clank', q ? 0.3 : 0.7, 1.5, this.pos); this.u.hot.value = 1.5; if (!q) c.mfx.spin.wave(p, UP, 0.6, 5, 0.35, ICE, { thick: 0.2 }); }
    if (this.t > A + B) this.act('on');
  }
  face(dt, k) { const T = this.T; if (T) this.yaw += wrap(Math.atan2(T.pos.x - this.pos.x, T.pos.z - this.pos.z) - this.yaw) * (1 - Math.exp(-dt * k)); }
  // where it wants to be: next to you, or next to whoever it's fighting
  move(dt, run) {
    const c = this.st.c, o = this.owner, p = this.pos, T = this.T; let vx = 0, vz = 0;
    if (run) {
      let x, z; const s = S(o.yaw), k = Math.cos(o.yaw);
      if (T) { const a = Math.atan2(p.x - T.pos.x, p.z - T.pos.z), want = Math.atan2(T.pos.x - o.pos.x, T.pos.z - o.pos.z) + ROUND[this.n], b = a + Math.max(-0.7, Math.min(0.7, wrap(want - a))); x = T.pos.x + S(b) * 3.7; z = T.pos.z + Math.cos(b) * 3.7; }
      else { const [ox, oz] = BESIDE[this.n]; x = o.pos.x + k * ox + s * oz; z = o.pos.z - s * ox + k * oz; }
      const dx = x - p.x, dz = z - p.z, r = Math.hypot(dx, dz), v = r < 0.35 ? 0 : Math.min(T ? 33 : Math.max(17, Math.hypot(o.vel.x, o.vel.z) * 1.25), r * 5.5); if (r > 0.01) { vx = dx / r * v; vz = dz / r * v; }
      if (r > (T ? 90 : 62)) this.blink(x, z);
      if (T) this.face(dt, 12); else this.yaw += wrap((v > 4 ? Math.atan2(dx, dz) : o.yaw) - this.yaw) * (1 - Math.exp(-dt * 10));
    } else if (this.is('cut') && T && this.t < 0.2) { const dx = T.pos.x - p.x, dz = T.pos.z - p.z, r = Math.hypot(dx, dz) || 1, v = Math.min(40, Math.max(0, r - 3.2) * 9); vx = dx / r * v; vz = dz / r * v; }
    const a = 1 - Math.exp(-dt * 11); this.vel.x += (vx - this.vel.x) * a; this.vel.z += (vz - this.vel.z) * a; p.x += this.vel.x * dt; p.z += this.vel.z * dt; c.collide(p);
    const g = c.ground(p.x, p.z); p.y = p.y < g || p.y - g < 1.2 ? g : Math.max(g, p.y - 34 * dt);
    for (const s of this.st.all) if (s !== this && s.owner === o && !s.is('die')) { const dx = p.x - s.pos.x, dz = p.z - s.pos.z, r = Math.hypot(dx, dz); if (r < 2.4 && r > 0.01) { const k = (2.4 - r) / r * 0.3; p.x += dx * k; p.z += dz * k; } }
  }
  blink(x, z) {
    const c = this.st.c; c.show.emit('puff', V(this.pos.x, this.pos.y + 2.5, this.pos.z), { n: 8, s: 2.4, box: 1.2, v: 4, life: 0.6, a: 0.8, c: DARK });
    this.pos.set(x, c.ground(x, z), z); this.vel.set(0, 0, 0); this.u.hot.value = 1.5; c.show.emit('puff', V(x, this.pos.y + 2, z), { n: 12, add: 0.8, a: 0.7, s: 1.6, box: 1.2, up: 5, life: 0.5, c: SMOKE });
  }
  paint(dt, pose) {
    const f = this.f, r = f.root; r.position.copy(this.pos); this.vy += wrap(this.yaw - this.vy) * (1 - Math.exp(-dt * 30)); r.rotation.y = this.vy; this.u.y0.value = this.pos.y;
    f.update(dt, { speed: pose ? 0 : Math.hypot(this.vel.x, this.vel.z), rel: wrap(Math.atan2(this.vel.x, this.vel.z) - this.vy), lie: 0, grounded: true, vy: 0, attack: null, block: false, dash: false, dashU: 0, stance: !!this.T, override: pose, emote: false, hurt: 0 });
  }
  smoke(dt) {
    const c = this.st.c; if (dt <= 0 || (this.em -= dt) > 0) return; const far = flat(c.me.pos, this.pos); if (far > 110) { this.em = 0.5; return; } this.em = (c.low ? 0.16 : 0.06) * (this.n ? 2 : 1) * (far > 45 ? 2 : 1);
    const a = rnd(0, TAU), p = V(this.pos.x + Math.cos(a) * 1.05, this.pos.y + Math.max(0.3, rnd(0.4, 5) - this.kn * 1.4), this.pos.z + S(a) * 1.05), back = { x: -this.vel.x * 0.12, y: 0, z: -this.vel.z * 0.12 };
    c.show.emit('puff', p, { s: 1.7, box: 0.25, up: 3.6, life: 0.55, grow: 0.5, a: 0.42, add: 0.8, c: SMOKE, dir: back }); if (Math.random() < 0.5) c.show.emit('puff', p, { s: 1.5, box: 0.3, up: 2.2, life: 0.7, grow: 1.6, a: 0.4, c: DARK, dir: back }); if (Math.random() < 0.28) c.show.emit('bolt', p, { s: 0.75, box: 0.4, life: 0.14, c: [0xffffff, 0xe9c8ff, 0xa9d4ff] });
  }
  land() {
    const c = this.st.c, T = this.T; c.mfx.slash(V(this.pos.x + S(this.yaw) * 2, this.pos.y + 3, this.pos.z + Math.cos(this.yaw) * 2), this.yaw, this.n ? 5 : 6.4, this.alt ? 0.2 : 1.1, 0.24, ICE); c.say('swing', 0.5, 1.2, this.pos);
    if (T && flat(T.pos, this.pos) < OATH.reach && Math.abs(T.pos.y - this.pos.y) < 5) this.st.strike(this, T, this.n ? OATH.copyCut : OATH.cut, false, this.pos);
  }
  // pulled out of the world: head back, off the floor, then drawn up into a thread while it comes apart
  stepDie(dt) {
    const c = this.st.c, r = this.f.root, t = this.t, Q = this.quick, D = Q ? 0.55 : 1.7, u = Q ? c01(t / D) : ez((t - 0.55) / 1.05), k = Q ? 0 : u; this.u.hot.value = 1.2; this.u.gone.value = Q ? u : c01((t - 0.75) / 0.85);
    this.paint(dt, (P) => TORN(P, t)); r.position.y += Q ? u * 0.6 : 1.5 * ez(t / 0.5) + 5 * u * u; r.scale.set(1 - 0.82 * k, 1 + 1.5 * k, 1 - 0.82 * k); this.u.y0.value = r.position.y; r.position.x += S(t * 60) * 0.06 * (1 - u); this.f.spin.rotation.y = k * 5;
    if (this.sword.visible && t > (Q ? 0.02 : 0.2)) { const p = this.hand(); this.sword.visible = false; c.show.emit('bit', p, { n: Q ? 5 : 16, s: 0.4, box: 0.8, v: 6, up: 3, g: 16, spin: 9, life: 1, add: 0.6, c: [ICE, 0xffffff, 0x1c7cff] }); c.say('crack', Q ? 0.25 : 0.6, 1.7, this.pos); }
    if ((this.em -= dt) <= 0) {
      this.em = c.low ? 0.07 : 0.03; const a = t * 13 + rnd(-0.4, 0.4), q = 2.6 * (1 - u * 0.8), p = V(this.pos.x + Math.cos(a) * q, this.pos.y + 0.6 + t * 2.5, this.pos.z + S(a) * q); c.show.emit('puff', p, { s: 2, up: 10, life: 0.55, grow: 0.5, a: 0.6, add: 0.8, c: SMOKE }); c.show.emit('puff', p, { s: 2, up: 8, life: 0.8, grow: 1.4, a: 0.6, c: DARK });
      if (!Q && t > 0.5) c.awk.streak(V(this.pos.x + rnd(-1, 1), this.pos.y + rnd(1, 6), this.pos.z + rnd(-1, 1)), UP, 7, 0.2, 0.22, Math.random() < 0.5 ? 0x5a3cff : 0x9fd8ff);
    }
    if (!Q && t > 1.5 && !this.done) { this.done = true; const p = V(this.pos.x, this.pos.y + 9, this.pos.z); c.show.emit('star', p, { n: 1, s: 8, box: 0, life: 0.3, c: 0xdfeaff }); c.mfx.spin.wave(p, UP, 0.6, 8, 0.4, 0x7a5cff, { thick: 0.2 }); c.say('rise', 0.6, 1.5, this.pos); }
    if (t > D) this.dead = true;
  }
  free() { scrap(this.sword); this.f.root.visible = false; this.f.root.scale.setScalar(1); this.f.spin.rotation.y = 0; this.st.pool.push(this.b); }
}

export class Shades {
  // c = the finishers' helpers (scene, show, mfx, awk, fx, low, say, shake, ground, bolt, here) and: me, collide(p), makeBody(), dress(body, spec), gear(d),
  //     busy(d) = can't be hit now, hit(d, dmg, x, z, big), hurt(by, h, from), send(m), changed(), mark() = who you're fighting, look(far) = who you're looking at,
  //     away() = in the menu, toast(a, b). The film wants a few more: see shade-film.mjs
  constructor(c) { this.c = c; this.all = []; this.pool = []; this.blades = []; this.order = 'with'; this.prey = null; this.cd = { hurl: 0, call: 0 }; this.serial = 0; this.last = null; this.wait = new Map(); this.film = new Film(c, OATH.id); }
  of(o) { return this.all.find((s) => s.owner === o && !s.n && !s.demo && !s.dead && !s.is('die')) || null; }
  get mine() { return this.of(this.c.me); }
  crew(o) { return this.all.filter((s) => s.owner === o && !s.dead && !s.is('die')); }
  // what the others need to know about yours
  info() { const m = this.mine; return m ? { i: m.serial, c: m.spec.who, g: m.spec.gear, k: m.spec.col, n: m.spec.name } : undefined; }
  specOf(d) { return { who: d.f.who || '', gear: { ...(this.c.gear(d) || {}) }, col: d.f.mats.map((m) => m.color.getHex()), name: nameOf(d) }; }

  // a fighter to dress up, black all over. They're kept for the next one
  body(spec) {
    let b = this.pool.pop(); if (!b) { b = this.c.makeBody(); b.u = { t: { value: rnd(0, 50) }, gone: { value: 0 }, y0: { value: 0 }, hot: { value: 0 } }; b.eye = new THREE.MeshBasicMaterial({ color: 0x9fe6ff }); b.skins = new Map(); this.c.scene.add(b.f.root); }
    const f = b.f, own = new Set(b.skins.values()); this.c.dress(b, spec); f.auraTarget = f.auraRest = 0; f.wild = f.gal = false;
    f.root.traverse((m) => {
      if (m.isLine) { m.material = this.c.low ? HIDDEN : EDGE; return; } if (!m.isMesh || own.has(m.material)) return; if (f.eyes.includes(m)) { m.material = b.eye; m.scale.set(1.5, 0.85, 1); return; }
      const k = m.material; if (k === HIDDEN || k.transparent || k.isShaderMaterial) { m.material = HIDDEN; return; }
      const l = k.color ? Math.round((k.color.r + k.color.g + k.color.b) * 2.6) / 8 : 0.2; if (!b.skins.has(l)) b.skins.set(l, skin(b.u, l)); m.material = b.skins.get(l); own.add(m.material);
    }); return b;
  }
  // get one ready while there's time, so it doesn't hitch when it stands up
  warm() { if (!this.pool.length) { const b = this.body({ who: '', gear: {}, col: null }); b.f.root.visible = false; this.pool.push(b); } }
  // everything it needs, before you use it for the first time
  ready() { this.film.make(); this.warm(); }
  raise(o, spec, pos, yaw, x = {}) {
    const me = o === this.c.me; for (const s of this.crew(o)) s.die(true); if (!me && (this.all.length > 20 || this.all.filter((s) => !s.n).length >= (this.c.low ? 5 : 9))) return null;
    const s = new Shade(this, o, spec, 0, pos, yaw); s.demo = !!x.demo; s.serial = x.i || 0; if (x.quick) s.quick = true; this.all.push(s); if (!me || s.demo) return s;
    s.serial = ++this.serial; this.order = 'with'; this.prey = null; this.cd.hurl = 1; this.cd.call = 4; this.c.changed(); this.c.toast(spec.name + '\'s shadow is yours', 'It fights next to you until you are knocked out'); return s;
  }
  // what another player's game says about theirs
  claim(o, h) {
    this.wait.delete(o); const m = this.of(o), i = h && typeof h === 'object' ? Math.max(0, Math.min(9999, h.i | 0)) : 0; if (!i) { if (m && m.serial) for (const s of this.crew(o)) s.die(s.n > 0); return; } if (o.ko > 0) return; if (m && (m.serial === i || !m.serial)) { m.serial = i; return; }
    if (performance.now() - (o.oathAt || -1e9) < 5600) { this.wait.set(o, h); return; }      // you're still watching them do it
    this.raise(o, { who: String(h.c || ''), gear: h.g && typeof h.g === 'object' ? h.g : {}, col: Array.isArray(h.k) && h.k.length === 3 && h.k.every(Number.isInteger) ? h.k : null, name: String(h.n || 'Player').slice(0, 18) }, V(o.pos.x - 3, o.pos.y, o.pos.z), o.yaw, { i, quick: true });
  }
  // somebody left
  gone(o) { this.wait.delete(o); o.oathAt = 0; for (const s of this.all) { if (s.owner === o && o !== this.c.me) s.dead = true; if (s.T === o) s.T = null; if (s.go === o) s.go = null; } if (this.prey === o) this.back(true); }

  // ---------- orders ----------
  back(quiet) { if (this.order === 'with') return; this.order = 'with'; this.prey = null; this.tell('o', 0, null); if (!quiet) this.c.say('rustle', 0.6, 0.8); }
  command(k) {
    const c = this.c, m = this.mine; if (!m || c.me.ko > 0) return false;
    if (k === 'go') {
      if (this.order === 'go') { this.back(); return true; } const d = c.mark() || c.look(OATH.seek); if (!d) { c.toast('Nobody to send it after', 'Look at somebody, then press Z'); return false; }
      this.order = 'go'; this.prey = d; m.u.hot.value = 2; c.say('charge', 0.5, 1.5, m.pos); this.tell('o', 0, d); return true;
    }
    if (!m.is('on') || this.cd[k] > 0) return false;
    if (k === 'hurl') { const d = this.prey || c.mark() || c.look(75); if (!d || flat(d.pos, m.pos) > 85) { c.toast('Nobody to throw at', 'Look at somebody, then press H'); return false; } this.cd.hurl = OATH.throwCd; this.start(m, 'hurl', d); return true; }
    if (k === 'call') { this.cd.call = OATH.callCd; this.start(m, 'call', this.prey || c.mark()); return true; } return false;
  }
  start(s, what, T) { if (T) s.T = T; s.act(what); if (what === 'cut') s.alt ^= 1; if (what === 'call') this.c.say('rumble', 0.7, 1.1, s.pos); if (what === 'hurl') this.c.say('charge', 0.4, 1.8, s.pos); if (s.owner === this.c.me && !s.demo) this.tell(TELL[what], s.n, T, s.pos); }
  tell(a, n, T, p) { this.c.send({ k: 'sh', a, n, T: T && T.id || 0, ...(p ? { p: [Math.round(p.x * 10) / 10, Math.round(p.z * 10) / 10] } : {}) }); }
  // another player's shadow did something. T = who to, already looked up
  hear(o, e, T) {
    const s = this.crew(o).find((x) => x.n === (e.n | 0) && !x.demo); if (!s || T === o) return; if (e.a === 'o') { for (const x of this.crew(o)) { x.go = T; x.T = T; } return; }
    const gap = Object.hasOwn(GAPS, e.a) ? GAPS[e.a] : 0, now = performance.now(); if (!gap || s.heard[e.a] > now - gap || s.is('rise') || (e.a !== 's' && !T) || (e.a !== 'c' && s.n)) return; s.heard[e.a] = now;
    const p = e.p; if (Array.isArray(p) && Number.isFinite(p[0]) && Number.isFinite(p[1]) && Math.hypot(p[0] - o.pos.x, p[1] - o.pos.z) < 260 && Math.hypot(p[0] - s.pos.x, p[1] - s.pos.z) > 2) { s.pos.x = p[0]; s.pos.z = p[1]; }
    s.lag = 3; this.start(s, { c: 'cut', t: 'hurl', s: 'call' }[e.a], T);
  }

  // ---------- the two abilities ----------
  fling(s) {
    const T = s.T, c = this.c; if (!T) return; const p = V(s.pos.x + S(s.yaw) * 1.5, s.pos.y + 4, s.pos.z + Math.cos(s.yaw) * 1.5), g = PROPS.oath(), to = V(T.pos.x, T.pos.y + 2.6, T.pos.z), k = to.distanceTo(p) / 95 * 0.6; g.scale.setScalar(1.25); g.position.copy(p); c.scene.add(g);
    to.x += T.vel.x * k; to.z += T.vel.z * k; const d = to.sub(p).normalize(); this.blades.push({ g, d, p, t: 0, s, T, em: 0, end: 0 }); c.say('swingBig', 0.8, 1.3, p); c.mfx.spin.wave(p.clone(), d, 0.6, 5, 0.26, ICE, { thick: 0.2 });
  }
  stepBlades(dt) {
    const c = this.c; for (let i = this.blades.length - 1; i >= 0; i--) {
      const b = this.blades[i], T = b.T, p = b.p; b.t += dt; if (b.end) { b.g.scale.setScalar(Math.max(0.01, 1.25 * c01(b.end * 5))); if ((b.end -= dt) <= 0) { this.blades.splice(i, 1); scrap(b.g); } continue; }
      // leans a little towards them. Stepping aside at the last moment still works
      const w = V(T.pos.x, T.pos.y + 2.6, T.pos.z).sub(p), r = w.length(); if (r > 6 && !(T.ko > 0)) b.d.lerp(w.divideScalar(r), 1 - Math.exp(-dt * 2.2)).normalize(); p.addScaledVector(b.d, 95 * dt); b.g.position.copy(p); b.g.quaternion.setFromUnitVectors(V(0, -1, 0), b.d); b.g.rotateY(b.t * 24);
      if ((b.em -= dt) <= 0) { b.em = 0.02; c.awk.streak(p.clone().addScaledVector(b.d, -1), b.d.clone().negate(), 7, 0.4, 0.2, b.t * 50 % 2 < 1 ? ICE : 0x5a6cff); c.show.emit('puff', p, { s: 1.2, life: 0.3, a: 0.6, add: 0.8, c: SMOKE }); }
      const floor = p.y < c.ground(p.x, p.z) + 0.3, near = !(T.ko > 0) && flat(T.pos, p) < 2.5 && Math.abs(T.pos.y + 2.6 - p.y) < 3.4; if (!near && !floor && b.t < 1.6) continue;
      if (near || floor) { c.show.emit('bit', p, { n: 12, s: 0.45, v: 11, up: 5, g: 18, spin: 9, life: 0.8, add: 0.6, c: [ICE, 0xffffff, 0x1c7cff] }); c.fx.big.spark(p.clone(), 4, ICE); c.mfx.spin.wave(p.clone(), b.d, 0.6, 6, 0.3, ICE, { thick: 0.22 }); c.say('crack', 0.7, 1.4, p); c.shake(0.2, p); if (!near) c.fx.cracks(p, 0.6); }
      if (near) this.strike(b.s, T, OATH.sword, true, V(T.pos.x - b.d.x * 4, 0, T.pos.z - b.d.z * 4)); b.end = near ? 0.05 : 0.6;
    }
  }
  // the blade goes into the floor and three more climb out of it
  rising(s) {
    const c = this.c, p = s.pos; c.mfx.shock(p, 22, 0.6, 0x3a4cff); c.mfx.shock(p, 12, 0.45, ICE); c.fx.cracks(p, 1.1); c.fx.big.dust(p, 8, 2, 14, 3); c.awk.column(p, 2.6, 26, 0.5, 0x4a5cff); c.say('slam', 0.9, 0.8, p); c.say('rise', 0.9, 0.7, p); c.shake(0.4, p);
    for (const x of this.crew(s.owner)) if (x.n) x.die(true); if (this.all.length > 18) return;
    for (let i = 1; i <= OATH.copies; i++) {
      const a = s.yaw + Math.PI + (i - 2) * 1.25, q = V(p.x + S(a) * 5.5, 0, p.z + Math.cos(a) * 5.5); c.collide(q); q.y = c.ground(q.x, q.z); const k = new Shade(this, s.owner, s.spec, i, q, s.yaw); k.demo = s.demo; k.T = s.T; k.go = s.go; k.lag = s.lag; this.all.push(k);
      c.show.emit('puff', V(q.x, q.y + 0.5, q.z), { n: 7, s: 2.6, box: 1, up: 5, life: 0.8, a: 0.85, c: DARK }); c.show.emit('puff', V(q.x, q.y + 0.6, q.z), { n: 12, add: 0.8, a: 0.7, s: 1.9, box: 1.1, up: 9, life: 0.6, c: SMOKE }); c.mfx.shock(q, 6, 0.4, 0x5a3cff); if (!c.low) c.bolt(q, 18, 1.6);
    }
  }
  // a swing or a throw got there. Everybody looks after their own health, so on your screen only what hits you really counts
  strike(s, T, dmg, big, from) {
    const c = this.c; if (s.demo || T.ko > 0 || c.busy(T)) return; const dx = T.pos.x - from.x, dz = T.pos.z - from.z, r = Math.hypot(dx, dz) || 1, x = dx / r, z = dz / r;
    if (T === c.me) { if (s.owner !== c.me) c.hurt(s.owner, { d: dmg, x, z, p: big ? 16 : 3, l: 0, w: 0 }, V(from.x, 0, from.z)); return; }
    if (s.owner === c.me) { c.hit(T, dmg, x, z, big); this.last = { d: T, at: performance.now() }; } else { T.f.flash(); c.fx.big.spark(V(T.pos.x, T.pos.y + 3.2, T.pos.z), 2.4, ICE); }
  }
  // you got a KO. Was it your shadow that did it?
  gotKo(d) { const l = this.last; this.last = null; return !!l && l.d === d && performance.now() - l.at < 4000; }

  // ---------- every frame ----------
  think(s) {
    const c = this.c, o = s.owner, fine = (d) => !!d && d !== o && !(d.ko > 0) && c.here(d) && d.f.root.visible;
    if (o !== c.me) { const T = s.go || (s.lag > 0 ? s.T : null); s.T = fine(T) ? T : null; if (s.go && !s.T) s.go = null; return; }
    const hunt = this.order === 'go'; let T = hunt ? this.prey : c.mark(); if (T && (!fine(T) || flat(T.pos, o.pos) > (hunt ? 230 : 60))) { T = null; if (hunt) this.back(true); } if (s.is('on') || s.is('rise')) s.T = T;
    if (T && s.is('on') && s.cd <= 0 && !c.busy(T) && flat(T.pos, s.pos) < OATH.reach && Math.abs(T.pos.y - s.pos.y) < 4) { s.cd = OATH.every + rnd(0, 0.25) + (s.n ? 0.5 : 0); this.start(s, 'cut', T); }
  }
  step(dt) {
    const c = this.c; if (dt <= 0) return; this.film.check(); for (const k in this.cd) this.cd[k] = Math.max(0, this.cd[k] - dt); const away = c.away();
    for (let i = this.all.length - 1; i >= 0; i--) {
      const s = this.all[i], o = s.owner; if (!s.is('die') && !s.demo && o.ko > 0) { const mine = o === c.me && !s.n; s.die(false); if (mine) { this.order = 'with'; this.prey = null; c.changed(); } }
      if (!s.dead) try {
        s.f.root.visible = true; if (s.demo && s.is('on') && s.t > 0.5) s.die(false); if (!s.is('die') && !s.demo) this.think(s);
        if (away && !s.demo) { s.f.root.visible = false; s.T = null; s.pos.set(o.pos.x - 3, o.pos.y, o.pos.z); } else s.step(dt);
      } catch (e) { console.warn('Shadow stopped', e); s.dead = true; }
      if (s.dead) { s.free(); this.all.splice(i, 1); }
    }
    for (const [o, h] of this.wait) if (performance.now() - (o.oathAt || 0) >= 5600) { this.wait.delete(o); this.claim(o, h); }
    this.stepBlades(dt);
  }
  // the dressing room changed its mind
  endDemo() { for (const s of this.all) if (s.demo) s.dead = true; }
}
// how soon after the last one another player's shadow may do the same thing again, in ms
const GAPS = { c: 900, t: 6000, s: 35000 };

// ---------- your buttons ----------
export class ShadeBar {
  constructor(st, press) {
    this.st = st; const el = this.el = document.createElement('div'); el.id = 'oath'; el.hidden = true; el.innerHTML = '<p><b></b><span></span></p><div></div>'; this.name = el.querySelector('b'); this.now = el.querySelector('span');
    this.b = [['go', 'Z', 'Go fight'], ['hurl', 'H', 'Throw sword'], ['call', 'N', 'Call 3 more']].map(([k, key, text]) => {
      const b = document.createElement('button'); b.type = 'button'; b.tabIndex = -1; b.innerHTML = '<i></i><kbd>' + key + '</kbd><span>' + text + '</span><em></em>'; b.addEventListener('click', () => { b.blur(); press(k); }); el.lastChild.append(b);
      return { k, b, fill: b.querySelector('i'), text: b.querySelector('span'), time: b.querySelector('em') };
    }); document.body.append(el);
  }
  update(hide) {
    const s = this.st, m = s.mine, on = !!m && !hide; if (this.el.hidden === on) this.el.hidden = !on; if (!on) return; const put = (e, v) => { if (e.textContent !== v) e.textContent = v; };
    put(this.name, m.spec.name + '\'s shadow'); put(this.now, m.is('rise') ? 'Getting up' : s.order === 'go' && s.prey ? 'Hunting ' + nameOf(s.prey) : m.T ? 'Fighting with you' : 'With you');
    for (const q of this.b) {
      if (q.k === 'go') { const g = s.order === 'go'; put(q.text, g ? 'Fight with me' : 'Go fight'); q.b.classList.toggle('lit', g); continue; }
      const l = s.cd[q.k]; q.fill.style.transform = 'scaleY(' + Math.min(1, l / (q.k === 'call' ? OATH.callCd : OATH.throwCd)).toFixed(3) + ')'; put(q.time, l > 0 ? String(Math.ceil(l)) : '');
    }
  }
}
