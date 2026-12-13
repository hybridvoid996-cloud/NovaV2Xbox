// Ember Core: a fighter with a furnace for a heart and two vents on his back. Everything he does is fire:
// burning fists, pillars of flame, a rocket dash, a fire cannon. Awakened (Overheat) his arm turns into a cannon,
// he drops people like a falling sun and comes down out of the sky as a meteor. Orange, gold and white-hot, with
// black smoke after. No ink, no wind, no magic.
// Works like moves.mjs: each step function returns true when the move is over.
// His four normal moves keep the player's own camera. The awakening, the awakened moves and the finisher get film shots.
import * as THREE from '/vendor/three/three.module.min.js';
import { c01, ease, out, lerp, seg, V, TAU, fling, finish, rocked, limp } from './move-util.mjs?v=3';
import { film, open, shade, blend, REST, rnd, UP, sink, tuck, plunge, carry, fistSky, load, punch, wide, palm, curl, kneeUp } from './garoku-kit.mjs?v=1';

export const FIRE = 0xff6a1a, GOLD = 0xffc14a, HOT = 0xfff1c8, WHITE = 0xffffff;
const STAR = [0x5a1000, 0xff7a1c, 0xfff1c8], FIN_DMG = 26, FLAME = 4, SMOKE = 3, DOWN = V(0, -1, 0);      // FLAME, SMOKE = puff colours in fx-awake

export const EMBER_MOVES = [
  { kind: 'blast', name: 'Ember Rush', cd: 9, miss: 4, range: 8 },
  { kind: 'pillar', name: 'Flare Pillar', cd: 12, miss: 12, range: 28, free: true, full: true },
  { kind: 'jet', name: 'Jet Heel', cd: 11, miss: 11, range: 30, free: true, full: true },
  { kind: 'cannon', name: 'Ember Cannon', cd: 13, miss: 13, range: 34, free: true, full: true },
];
export const EMBER_AWAKE = [
  { kind: 'arm', name: 'Furnace Arm', cd: 12, miss: 12, range: 56, free: true, full: true },
  { kind: 'sun', name: 'Sun Drop', cd: 14, miss: 4, range: 10 },
  { kind: 'flare', name: 'Solar Flare', cd: 16, miss: 16, range: 22, free: true, full: true },
  { kind: 'meteor', name: 'Meteor Dive', cd: 22, miss: 22, range: 40, free: true, full: true },
];

// ---------- little helpers ----------
const tk = (m, n, iv) => { const i = Math.floor(m.t / iv); if (m['_' + n] === i) return false; m['_' + n] = i; return true; };
const chest = (e, y = 2.9) => V(e.pos.x, e.pos.y + y, e.pos.z);
const side = (f) => V(f.z, 0, -f.x);
const around = (m, o, g) => { const f = m.f, s = side(f); return (b, y = 0, q = 0) => V(o.x + f.x * b + s.x * q, g + y, o.z + f.z * b + s.z * q); };
const toward = (A, B) => { const d = V(B.x - A.x, 0, B.z - A.z), n = d.length() || 1; return d.divideScalar(n); };
const near = (ctx, a, p, r, skip) => ctx.others.filter((d) => d !== a && d !== skip && open(d, null) && Math.hypot(d.pos.x - p.x, d.pos.z - p.z) < r && Math.abs(d.pos.y - p.y) < 9);
// everyone along a line: from p, along dir, len long and w either side of it
const inLine = (ctx, a, p, dir, len, w) => ctx.others.filter((d) => { if (d === a || !open(d, null)) return false; const v = V(d.pos.x - p.x, 0, d.pos.z - p.z), al = v.x * dir.x + v.z * dir.z; return al > -1 && al < len && v.lengthSq() - al * al < w * w && Math.abs(d.pos.y - p.y) < 9; });
// where he's going: whoever he was looking at, if they're close enough, or a spot in front of him
const spot = (m, ctx, max, def) => { const p = (m.aim && Math.hypot(m.aim.pos.x - m.a0.x, m.aim.pos.z - m.a0.z) < max ? m.aim.pos : m.a0.clone().addScaledVector(m.f, def)).clone(); ctx.collide(p); p.y = ctx.ground(p.x, p.z); return p; };
const hand = (a) => { const h = V(); a.f.hand.R.getWorldPosition(h); return h; };
const vents = (a) => (a.f.vents || []).map((v) => { const p = V(); v.getWorldPosition(p); return p; });

// one blow landing: an orange star, a gold ring, sparks and embers thrown off it
function sear(ctx, p, dir, k = 1, o = {}) {
  const { fx, mfx, awk, brt } = ctx; brt.spark(p, 1 + 0.95 * k, 0.12 + 0.03 * k, STAR, { kind: o.kind || 0 }); mfx.spin.wave(p, dir, 0.5, 3.2 * k, 0.24, GOLD, { thick: 0.22 }); fx.burst(p, Math.round(5 * k), 14 + 3 * k, FIRE, 3);
  for (let i = 0; i < Math.min(4, 1 + Math.round(k)); i++) { const w = V(rnd(-1, 1), rnd(-0.6, 1), rnd(-1, 1)).addScaledVector(dir, 0.8).normalize(); awk.streak(p.clone().addScaledVector(w, 1.2 * k), w, rnd(3, 5.5) * k, 0.3 * k, 0.18, i % 2 ? GOLD : FIRE); }
  if (k > 1.5) awk.puff(p.x, p.y, p.z, dir.x * 4, 3, dir.z * 4, 1, 3 * k, 0.9, SMOKE, 0.6, 3);
  ctx.shake(Math.min(1.1, 0.15 * k)); if (o.stop !== 0) ctx.hitstop(Math.min(0.11, 0.026 * k)); ctx.say(k > 1.7 ? 'heavy' : 'hit', Math.min(1, 0.55 + 0.25 * k), rnd(0.85, 1));
}
// a fireball going off: flat cartoon fire, a white-hot star in the middle, a gold ring, black smoke left behind
function boom(ctx, p, s = 1, o = {}) {
  const { fx, mfx, awk, brt } = ctx, g = ctx.ground(p.x, p.z);
  brt.ball(p, 3.2 * s, 0.5 + 0.15 * s, 0, o.up || 1.3); brt.spark(p, 2.6 * s, 0.2, STAR); fx.big.impact(p, 9 * s, 0.4, 0xffb050); fx.burst(p, Math.round(10 * s), 20, FIRE, 6);
  if (p.y - g < 4 * s) { mfx.shock(V(p.x, g, p.z), 14 * s, 0.4, GOLD); fx.big.dust(V(p.x, g, p.z), Math.round(5 * s), 2 * s, 9 * s, 3 * s); }
  awk.billow(p, Math.round(6 * s), 2 * s, 8 * s, 3 * s, 1.1, SMOKE, 3, 0.7);
  ctx.shake(0.4 + 0.3 * s); ctx.say('slam', 0.9, Math.max(0.6, 1.1 - 0.12 * s));
}
// fire running along the floor behind something fast
const scorch = (ctx, p, dir) => { const g = ctx.ground(p.x, p.z); ctx.awk.puff(p.x + rnd(-0.6, 0.6), g + 0.6, p.z + rnd(-0.6, 0.6), -dir.x * 3 + rnd(-1, 1), rnd(3, 6), -dir.z * 3 + rnd(-1, 1), 0.8, rnd(2, 3), rnd(0.4, 0.7), FLAME, 1, 3); };

// ---------- the floor cracking open into lava ----------
// One flat disc on the ground with glowing cracks that spread out from the middle and cool down. Two of them, reused.
// They keep their own time (onBeforeRender), so the lava stays after the move is over.
const LAVA_FS = `varying vec2 vUv;uniform float t,k,a,r,sd;
vec2 h2(vec2 p){p=vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3)));return fract(sin(p+sd)*43758.5453);}
void main(){float d0=length(vUv);if(d0>1.)discard;float reach=k*1.2-d0;if(reach<0.)discard;
vec2 x=vUv*r/3.4,n=floor(x),f=fract(x);float md=8.;vec2 mr=vec2(0.);
for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 g=vec2(float(i),float(j)),q=g+h2(n+g)-f;float dd=dot(q,q);if(dd<md){md=dd;mr=q;}}
float e=8.;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 g=vec2(float(i),float(j)),q=g+h2(n+g)-f,w=q-mr;if(dot(w,w)>1e-4)e=min(e,dot(.5*(mr+q),normalize(w)));}
float w=.05+.1*(1.-d0),c=smoothstep(w,w*.25,e)*smoothstep(0.,.1,reach),gl=smoothstep(w*3.5,0.,e)*.55;
float fl=.78+.22*sin(t*6.+x.x*2.7+x.y*1.9),cool=1.-.55*smoothstep(.4,1.,t/max(r*.2,3.));
vec3 hot=mix(vec3(.75,.08,.02),vec3(1.,.55,.1),c*fl);hot=mix(hot,vec3(1.,.93,.62),smoothstep(.7,1.,c)*fl*(1.-d0*.5)*cool);
float al=max(c,gl*.8),A=max(al,.6*smoothstep(1.,.65,d0)*smoothstep(0.,.25,reach))*a;if(A<.01)discard;
gl_FragColor=vec4(mix(vec3(.05,.03,.025),hot,al),A);}`;
let LAVA = null;
function lavaPool(ctx) {
  if (LAVA && LAVA.scene === ctx.fx.scene) return LAVA;
  const geo = new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2);
  const make = () => {
    const U = { t: { value: 0 }, k: { value: 0 }, a: { value: 0 }, r: { value: 10 }, sd: { value: 0 } }, o = { t0: 0, d: 1 };
    const m = o.m = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4,
      vertexShader: 'varying vec2 vUv;void main(){vUv=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: LAVA_FS }));
    m.visible = false; m.frustumCulled = false; m.renderOrder = 1; o.U = U;
    m.onBeforeRender = () => { const e = (performance.now() - o.t0) / 1000; if (e > o.d) { m.visible = false; return; } U.t.value = e; U.k.value = out(Math.min(1, e / 0.5)); U.a.value = Math.min(1, (o.d - e) / 1.4); };
    ctx.fx.scene.add(m); return o;
  };
  LAVA = { scene: ctx.fx.scene, list: [make(), make()], i: 0 }; return LAVA;
}
function lava(ctx, p, r, d) { const L = lavaPool(ctx), o = L.list[L.i++ % 2]; o.t0 = performance.now(); o.d = d; o.m.position.set(p.x, ctx.ground(p.x, p.z) + 0.06, p.z); o.m.scale.setScalar(r); o.m.rotation.y = Math.random() * TAU; o.U.r.value = r; o.U.sd.value = Math.random() * 50; o.U.k.value = 0; o.m.visible = true; }

// ---------- his own poses ----------
// one straight punch. s = 1 left hand, -1 right hand. x = how far out it is
const jab = (s, x) => (P) => {
  const J = s > 0 ? P.armL : P.armR, K = s > 0 ? P.armR : P.armL, z = s > 0 ? 1 : -1;
  P.bob = -0.45; P.torso.x = 0.24; P.torso.y = -0.6 * s * x; P.head.y = 0.45 * s * x; P.head.x = -0.1; P.legL.x = -0.6; P.legR.x = 0.65; P.legL.b = 0.4; P.legR.b = 0.3;
  J.x = -1.58; J.pz = 0.6 * x; J.z = -0.1 * z; J.b = lerp(1.5, 0.05, x); K.x = -1.05; K.b = 1.8; K.z = -0.3 * z; K.pz = 0.05;
};
// both hands pulled back to one hip, holding something burning between them
const cup = (k = 1) => (P) => { P.bob = -0.9 * k; P.torso.x = 0.2 * k; P.torso.y = -0.95 * k; P.head.y = 0.85 * k; P.head.x = -0.1 * k; P.armR.x = 0.55 * k; P.armR.z = -0.35 * k; P.armR.b = 1.5 * k; P.armL.x = -0.35 * k; P.armL.z = -0.55 * k; P.armL.b = 1.6 * k; P.armL.pz = 0.15 * k; P.legL.x = -1.05 * k; P.legL.b = 0.9 * k; P.legR.x = 0.95 * k; P.legR.b = 0.3 * k; P.legL.z = 0.15 * k; P.legR.z = -0.2 * k; };
// chest out, arms down and a little away from him, fists shut, head back: the furnace opening up
const roar = (k = 1, j = 0) => (P) => { P.bob = -0.55 * k; P.bx = -0.08 * k; P.torso.x = -0.32 * k + j; P.head.x = -0.45 * k; P.armL.x = P.armR.x = 0.3 * k; P.armL.z = 0.6 * k; P.armR.z = -0.6 * k; P.armL.b = P.armR.b = 0.55 * k; P.legL.x = -0.35 * k; P.legR.x = 0.3 * k; P.legL.z = 0.32 * k; P.legR.z = -0.32 * k; P.legL.b = P.legR.b = 0.5 * k; };
// flying low and flat, arms back, like a rocket
const rocket = (k = 1) => (P) => { P.bob = -0.4 * k; P.torso.x = 0.95 * k; P.head.x = -0.7 * k; P.armL.x = P.armR.x = 0.95 * k; P.armL.z = 0.3 * k; P.armR.z = -0.3 * k; P.armL.b = P.armR.b = 0.2; P.legL.x = 0.35 * k; P.legR.x = -0.55 * k; P.legR.b = 1.2 * k; P.legL.b = 0.3 * k; };
// a fist down into the floor in front of him
const plant = (k = 1) => (P) => { P.bob = -1.3 * k; P.torso.x = 1.05 * k; P.torso.y = 0.5 * k; P.head.x = -0.6 * k; P.armR.x = -0.75 * k; P.armR.pz = 0.5 * k; P.armR.b = 0.05; P.armL.x = 0.6 * k; P.armL.z = 0.5 * k; P.armL.b = 0.9; P.legL.x = -1.2 * k; P.legR.x = 0.9 * k; P.legL.b = 1.4 * k; P.legR.b = 0.4 * k; };
// the right arm held straight out with the cannon on it, the left hand bracing it
const aim = (k = 1, kick = 0) => (P) => { punch(k)(P); P.torso.x = 0.25 * k - 0.35 * kick; P.bx = -0.25 * kick; P.armR.x = -1.55 * k + 0.3 * kick; P.armL.x = -1.2 * k; P.armL.z = -0.45 * k; P.armL.b = 1.1 * k; P.legL.x = -0.9 * k; P.legR.x = 1 * k; };

// ---------- 1: Ember Rush ----------
// In close, a flurry of burning jabs (every one a puff of fire), then the right fist drops low, catches light,
// and comes up through them: a fireball goes off and throws flames up into the sky.
function stepBlast(m, a, dt, ctx, once) {
  const { fx, mfx, awk, brt, H } = ctx, t = m.t, A = a.pos, f = m.f, s = side(f), T = m.T;
  const T0 = 0.14, TB = T ? 1.0 : 0.66, TC = TB + 0.2, TE = TC + 0.8;
  if (t < T0) {
    const k = out(t / T0); if (T) { A.x = lerp(m.a0.x, m.p0.x - f.x * 3.1, k); A.z = lerp(m.a0.z, m.p0.z - f.z * 3.1, k); }
    ctx.collide(A); A.y = ctx.ground(A.x, A.z); a.override = blend(REST, jab(1, 0.3), k); if (T) T.override = rocked(0, 0.4);
    if (once('in')) { shade(ctx, a, 0.25, FIRE, 0.6); fx.big.dust(A, 4, 1.2, 6, 2.2); ctx.say('dash', 0.7, 1.1); } return false;
  }
  if (t < TB) {
    const b = Math.floor(t / 0.06), q = (t / 0.06) % 1; a.override = jab(b % 2 ? 1 : -1, Math.sin(Math.PI * q));
    if (once('fists')) { ctx.trail(a, 'armR', 0.9, FIRE); ctx.trail2(a, 'armL', 0.9, GOLD); }
    if (!T) { A.x += f.x * 3 * dt; A.z += f.z * 3 * dt; ctx.collide(A); A.y = ctx.ground(A.x, A.z); }
    if (tk(m, 'j', 0.09)) {
      const p = (T ? chest(T, rnd(2.2, 3.3)) : V(A.x, A.y + H * rnd(0.5, 0.68), A.z).addScaledVector(f, 3.2)).addScaledVector(f, -0.8).addScaledVector(s, rnd(-0.7, 0.7));
      brt.spark(p, rnd(1.1, 1.7), 0.12, STAR, { kind: m._j % 3 ? 0 : 2 }); fx.burst(p, 4, 13, FIRE, 2); awk.puff(p.x, p.y, p.z, f.x * 8, 2, f.z * 8, 0.6, 2, 0.35, FLAME, 0.9, 2);
      if (m._j % 2) mfx.slash(p, m.yaw, rnd(2.6, 3.6), rnd(-0.8, 0.8), 0.16, m._j % 4 === 1 ? GOLD : FIRE);
      if (T) { ctx.hit(T, 1, false, a); T.pos.x = m.p0.x + f.x * 0.25 * (m._j % 2); T.pos.z = m.p0.z + f.z * 0.25 * (m._j % 2); ctx.shake(0.13); ctx.say('hit', 0.55, rnd(1.05, 1.3)); } else ctx.say('swing', 0.4, rnd(1.2, 1.5));
    }
    if (T) T.override = rocked(Math.floor(t / 0.09), 1);
    return false;
  }
  if (t < TC) {                                // the right fist drops low and starts to burn
    if (once('cock')) { ctx.trailEnd(); fx.glow(a.f.hand.R, 0.45, 3); ctx.say('charge', 0.6, 1.4); }
    a.override = blend(jab(1, 0.5), sink(0.55), ease(seg(t, TB, TC))); if (T) T.override = rocked(1, 1.2);
    if (tk(m, 'ck', 0.035)) { const h = hand(a); awk.puff(h.x, h.y, h.z, rnd(-2, 2), 5, rnd(-2, 2), 0.5, 1.6, 0.3, FLAME, 1, 3); }
    return false;
  }
  if (once('up')) {
    const p = T ? chest(T, 2.6).addScaledVector(f, -0.6) : V(A.x, A.y + H * 0.7, A.z).addScaledVector(f, 2.4);
    ctx.trail(a, 'armR', 1.8, GOLD); boom(ctx, p, T ? 1.5 : 1, { up: 1.9 }); fx.ring(A, 7, 0.3, GOLD); fx.big.dust(A, 6, 2, 9, 2.6);
    for (let i = 0; i < 3; i++) brt.arc(V(p.x, p.y + 1 + i, p.z), 5 + i * 1.5, 0.4 + 0.05 * i, m.yaw + Math.PI / 2, Math.PI / 2 * (i % 2 ? 1 : -1), rnd(-0.4, 0.4), 0, V(0, 10, 0));
    for (let i = 0; i < 3; i++) mfx.spin.wave(V(p.x, p.y + i * 1.8, p.z), UP, 0.6, 3.6 - i * 0.6, 0.32, i % 2 ? GOLD : HOT, { wait: i * 0.05, vel: V(0, 20, 0), thick: 0.22 });
    if (T) { ctx.hit(T, 8, true, a); sear(ctx, p, UP, 2.4); fling(a, T, V(f.x * 0.7, 0, f.z * 0.7), 30, 38, 2, ctx); ctx.impact(); ctx.hitstop(0.1); ctx.flash(0.25); } else ctx.say('swingBig', 0.8, 1);
  }
  if (t > TC + 0.3 && once('end')) ctx.trailEnd();
  a.override = blend(fistSky(1), REST, ease(seg(t, TC + 0.35, TE)));
  if (t < TE) return false;
  finish(a, m); return true;
}

// ---------- 2: Flare Pillar ----------
// A fist into the floor. A line of fire runs out to where they're standing, a ring lights up under them,
// then a pillar of fire as tall as a tower goes up with white rings round it and takes them with it.
function stepPillar(m, a, dt, ctx, once) {
  const { fx, mfx, awk, brt } = ctx, t = m.t, A = a.pos, f = m.f, TP = 0.34, TR = 0.68, TE = 1.7;
  const X = m.X || (m.X = spot(m, ctx, 30, 12)), g = X.y;
  A.copy(m.a0); A.y = ctx.ground(A.x, A.z);
  if (t < TP) { a.override = blend(REST, fistSky(0.8), ease(seg(t, 0, TP * 0.6))); if (once('up')) { fx.glow(a.f.hand.R, TP + 0.1, 3); ctx.say('charge', 0.6, 1.2); } return false; }
  if (once('hit')) { const p = V(A.x, A.y, A.z).addScaledVector(f, 2.2); boom(ctx, V(p.x, p.y + 0.8, p.z), 0.7); fx.cracks(p, 0.9); ctx.slam(V(p.x, 0, p.z), 3, 0.6); brt.halo(V(X.x, g + 0.2, X.z), 1.5, 4.5, TR - TP + 0.1, { tone: 0, dir: UP, thick: 0.3 }); }
  a.override = blend(plant(1), REST, ease(seg(t, TR + 0.35, TE)));
  if (t < TR) {                                // the fire runs out along the floor to them
    const u = seg(t, TP, TR), d0 = Math.hypot(X.x - A.x, X.z - A.z), dir = toward(A, X);
    if (tk(m, 'rn', awk.low ? 0.05 : 0.025)) { const p = V(A.x, 0, A.z).addScaledVector(dir, 2.4 + (d0 - 2.4) * u); scorch(ctx, p, dir); if (m._rn % 3 === 0) fx.cracks(V(p.x, ctx.ground(p.x, p.z), p.z), 0.4); }
    return false;
  }
  if (once('erupt')) {
    brt.pillar(X, 3.4, 44, 1, 0xff8a30); brt.wall(X, 4.2, 12, 0.7); awk.column(X, 2.6, 46, 0.35, HOT); boom(ctx, V(X.x, g + 2, X.z), 1.4, { up: 2.2 });
    for (let i = 0; i < 3; i++) { brt.halo(V(X.x, g + 2 + i * 3, X.z), 3, 7 + i, 0.7, { tone: 0, dir: UP, rise: 22, thick: 0.45, wait: i * 0.09 }); mfx.spin.wave(V(X.x, g + 1 + i * 4, X.z), UP, 3, 9 - i, 0.42, WHITE, { wait: i * 0.07, vel: V(0, 26, 0), thick: 0.18 }); }
    fx.cracks(X, 1.3); awk.rocks(X, 10, 26, 0.6); fx.debris(X, 12, 1); ctx.slam(V(X.x, 0, X.z), 5, 0.9); ctx.shake(0.9); ctx.flash(0.2); ctx.say('slam', 1, 0.85);
    for (const d of near(ctx, a, X, 5.2)) { ctx.hit(d, 13, true, a); sear(ctx, chest(d), UP, 2.2, { stop: 0 }); fling(a, d, toward(X, d.pos).multiplyScalar(0.2), 6, 62, 2.2, ctx); }
    ctx.hitstop(0.07);
  }
  if (t < TR + 0.7 && tk(m, 'em', awk.low ? 0.08 : 0.04)) { const w = rnd(0, TAU), r = rnd(0.5, 3); awk.puff(X.x + Math.cos(w) * r, g + rnd(1, 8), X.z + Math.sin(w) * r, Math.cos(w) * 3, rnd(18, 30), Math.sin(w) * 3, 0.8, 2.2, 0.6, FLAME, 1, 4); }
  if (t < TE) return false;
  finish(a, m); return true;
}

// ---------- 3: Jet Heel ----------
// Fire bursts out under his feet and he shoots forward low along the ground like a rocket, a trail of fire behind
// him, and drives a burning knee into whoever is in the way. They go flying, he skids to a stop.
function stepJet(m, a, dt, ctx, once) {
  const { fx, mfx, awk, brt, H } = ctx, t = m.t, A = a.pos, f = m.f, s = side(f), TC = 0.26, TD = 0.74, TE = 1.25, L = 28;
  const X = m.X || (m.X = (() => { const p = spot(m, ctx, L + 2, L), d = Math.hypot(p.x - m.a0.x, p.z - m.a0.z); return m.a0.clone().addScaledVector(f, Math.min(L, d + 4)); })());
  if (!m.got) m.got = new Set();
  if (t < TC) {                                // crouched, fire coming out under his heels
    A.copy(m.a0); A.y = ctx.ground(A.x, A.z); a.override = blend(REST, sink(0.75), ease(t / TC));
    if (once('in')) { ctx.say('charge', 0.7, 1.5); fx.big.dust(A, 6, 1.6, 8, 2.4); }
    if (tk(m, 'ft', 0.04)) { brt.spark(V(A.x, A.y + 0.4, A.z).addScaledVector(f, -0.6), rnd(1.4, 2), 0.1, STAR, { kind: 2 }); scorch(ctx, V(A.x, 0, A.z).addScaledVector(s, rnd(-0.8, 0.8)), f); }
    return false;
  }
  if (t < TD) {                                // off he goes
    const u = seg(t, TC, TD), k = out(u), g = ctx.ground(A.x, A.z); A.x = lerp(m.a0.x, X.x, k); A.z = lerp(m.a0.z, X.z, k); ctx.collide(A); A.y = ctx.ground(A.x, A.z) + 0.9 * Math.sin(Math.PI * u);
    a.override = u < 0.55 ? rocket(1) : blend(rocket(1), kneeUp(1), ease(seg(u, 0.55, 0.75)));
    if (once('go')) { ctx.say('dash', 1, 0.7); mfx.shock(m.a0, 12, 0.35, GOLD); boom(ctx, V(m.a0.x, m.a0.y + 0.8, m.a0.z), 0.6); ctx.trail(a, 'legR', 1.5, FIRE); ctx.trail2(a, 'legL', 1, GOLD); }
    if (tk(m, 'tr', awk.low ? 0.04 : 0.02)) { scorch(ctx, A, f); awk.streak(V(A.x, A.y + rnd(0.8, 4), A.z).addScaledVector(s, rnd(-1.4, 1.4)), f.clone().negate(), rnd(5, 9), 0.35, 0.18, m._tr % 2 ? GOLD : HOT); }
    if (tk(m, 'gh', 0.07)) shade(ctx, a, 0.22, FIRE, 0.55);
    for (const d of near(ctx, a, A, 3.4)) if (!m.got.has(d)) {
      m.got.add(d); const p = chest(d, 2.4).addScaledVector(f, -0.8); ctx.hit(d, 11, true, a); sear(ctx, p, f, 2.2); boom(ctx, p, 0.9);
      fling(a, d, V(f.x, 0, f.z), 56, 20, 1.8, ctx); ctx.impact(); ctx.hitstop(0.08);
    }
    return false;
  }
  if (once('stop')) { ctx.trailEnd(); fx.big.dust(A, 8, 2, 10, 2.8); A.y = ctx.ground(A.x, A.z); }
  const u = seg(t, TD, TE); A.x += f.x * 10 * (1 - u) * dt; A.z += f.z * 10 * (1 - u) * dt; ctx.collide(A); A.y = ctx.ground(A.x, A.z);
  if (u < 0.5 && tk(m, 'sk', 0.05)) fx.big.dust(A, 2, 1, 5, 2.2);
  a.override = blend(sink(0.6), REST, ease(u));
  if (t < TE) return false;
  finish(a, m); return true;
}

// ---------- 4: Ember Cannon ----------
// Both hands back at his hip, a ball of fire growing between them, then he pushes it out: a long cone of fire
// that blows everyone in front of him away and goes off at the far end.
function stepCannon(m, a, dt, ctx, once) {
  const { fx, mfx, awk, brt, H } = ctx, t = m.t, A = a.pos, f = m.f, s = side(f), TC = 0.55, TF = 1.0, TE = 1.5, L = 34;
  if (!m.got) m.got = new Set();
  if (t < TC) {
    A.copy(m.a0); A.y = ctx.ground(A.x, A.z); const u = seg(t, 0, TC); a.override = blend(REST, cup(1), ease(c01(u * 2.2)));
    if (once('in')) { ctx.say('charge', 0.9, 0.9); fx.glow(a.f.hand.R, TC + 0.1, 2.8); fx.glow(a.f.hand.L, TC + 0.1, 2.8); }
    const h = hand(a).addScaledVector(s, 0.4);
    if (tk(m, 'bl', 0.06)) brt.spark(h, 0.8 + 1.4 * u, 0.1, STAR, { kind: 1 });
    if (tk(m, 'in', awk.low ? 0.06 : 0.03)) { const w = V(rnd(-1, 1), rnd(-0.6, 1), rnd(-1, 1)).normalize(); awk.streak(h.clone().addScaledVector(w, rnd(3, 5)), w.clone().negate(), 2.8, 0.18, 0.12, m._in % 2 ? GOLD : FIRE); }
    return false;
  }
  const p0 = V(A.x, A.y + H * 0.55, A.z).addScaledVector(f, 1.6), len = L * out(seg(t, TC, TC + 0.18)), tip = p0.clone().addScaledVector(f, len);
  if (once('fire')) {
    ctx.say('dash', 1, 0.6); ctx.say('slam', 0.8, 1.2); ctx.shake(0.8); fx.big.dust(A, 8, 2, 12, 3); mfx.shock(A, 12, 0.35, GOLD); boom(ctx, p0, 0.8);
    for (let i = 0; i < 4; i++) mfx.spin.wave(p0.clone().addScaledVector(f, 4 + i * 7), f, 1, 5 - i * 0.6, 0.3, i % 2 ? GOLD : HOT, { wait: i * 0.04, thick: 0.24 });
  }
  if (t < TF) {
    const u = seg(t, TC, TF); A.x = m.a0.x - f.x * 1.4 * out(c01(u * 3)); A.z = m.a0.z - f.z * 1.4 * out(c01(u * 3)); ctx.collide(A); A.y = ctx.ground(A.x, A.z);
    a.override = palm(1); brt.tunnel(p0, tip, lerp(1.6, 3.2, out(c01(u * 2.5))), 1 - seg(u, 0.75, 1), 0, 0.42, 1.4); brt.comet(tip, f, lerp(1.6, 2.6, u), 1.1, 1 - seg(u, 0.6, 1));
    if (tk(m, 'sm', awk.low ? 0.08 : 0.04)) { const q = p0.clone().addScaledVector(f, rnd(2, len)); awk.puff(q.x, q.y + rnd(-1, 1), q.z, f.x * 10, rnd(1, 3), f.z * 10, 1, 3, 0.6, Math.random() > 0.5 ? FLAME : SMOKE, 0.7, 2); }
    for (const d of inLine(ctx, a, V(A.x, A.y, A.z), f, len, 3.6)) if (!m.got.has(d)) { m.got.add(d); ctx.hit(d, 14, true, a); sear(ctx, chest(d), f, 2.3, { stop: 0 }); fling(a, d, f, 60, 14, 2, ctx); }
    if (len >= L - 0.5 && once('end')) boom(ctx, tip, 1.3);
    return false;
  }
  a.override = blend(palm(1), REST, ease(seg(t, TF, TE)));
  if (t < TE) return false;
  finish(a, m); return true;
}

// ---------- awakening: Overheat ----------
// Close and low: he hunches up, the floor under him scorches black and white-hot lightning crackles round him
// while little stones lift off the ground. Three heartbeats, each one a slam: the floor cracks open into lava.
// Black: the furnace in his chest, close, burning hotter and hotter until it goes white. From behind, the vents on
// his back blow out two jets of fire against a burning sky. Then it all goes off at once, in slow motion: a column
// of fire up through the clouds, a sea of fire across the whole floor, everyone thrown away. Last, from low down in
// front of him: standing in the fire, rays of flame coming off his shoulders, lightning still crackling round him.
const ZAP = [0xffffff, 0xbfe6ff, 0xfff1c8];
// one crooked line of lightning, made of short straight pieces
function zap(ctx, p, dir, n = 4, L = 1.1) {
  const q = p.clone(), d = dir.clone().normalize();
  for (let i = 0; i < n; i++) {
    const w = d.clone().add(V(rnd(-0.9, 0.9), rnd(-0.9, 0.9), rnd(-0.9, 0.9))).normalize(), l = L * rnd(0.6, 1.2);
    ctx.awk.streak(q.clone().addScaledVector(w, l / 2), w, l, 0.13, 0.13, ZAP[i % 3]); q.addScaledVector(w, l);
  }
}
function stepIgnite(m, a, dt, ctx, once) {
  const { fx, mfx, awk, brt, H } = ctx, t = m.t, A = a.pos, f = m.f, s = side(f), sd = m.side || 1, g = m.g, at = around(m, m.a0, g), low = awk.low;
  const T1 = 1.15, T2 = 2.45, T3 = 3.35, T4 = 3.9, T5 = 5.15, TE = 7.2;
  m.aura = t < T1 ? 1.1 : t < T2 ? 1.1 + 0.5 * Math.min(2, Math.floor((t - T1) / 0.42)) : t < T4 ? 2 : t < T5 ? 2.6 : 1.1;      // how big the fire round his body is
  A.copy(m.a0); a.yaw = m.yaw; a.spinX = 0;
  if (once('in')) {
    ctx.hud(false); ctx.say('charge', 1, 0.6); fx.ring(A, 10, 0.5, FIRE); lava(ctx, A, 6, 4.2);
    for (const d of near(ctx, a, A, 24)) { const v = toward(A, d.pos); fling(a, d, v, 38, 14, 1.4, ctx); }
  }
  const cp = V(A.x, g + 3, A.z).addScaledVector(f, 0.75), body = (y) => V(A.x, g + y, A.z);
  // lightning round him: from a spot on his body out into the air, or along the floor
  const crackle = (iv, r) => { if (tk(m, 'zp', low ? iv * 2 : iv)) { const w = rnd(0, TAU), o = V(Math.cos(w), rnd(-0.3, 0.8), Math.sin(w)); zap(ctx, body(rnd(1, 4.4)).addScaledVector(o, 0.8), o, low ? 3 : 4 + (m._zp % 2), r); } };
  const bolts = (r, n) => { if (tk(m, 'bt', low ? 0.16 : 0.08)) for (let i = 0; i < n; i++) { const w = rnd(0, TAU), q = rnd(1.4, r); brt.bolt(V(A.x + Math.cos(w) * q, g, A.z + Math.sin(w) * q), rnd(3.5, 7), rnd(1, 1.8), 0.18, 0); } };
  // round him; in the last shot only behind him, so his face stays clear
  const ring = (r0, r) => { const w = rnd(0, TAU), q = rnd(r0, r), o = V(Math.cos(w) * q, 0, Math.sin(w) * q); if (t > T5 && o.x * f.x + o.z * f.z > 0) o.addScaledVector(f, -2 * (o.x * f.x + o.z * f.z)); return o; };
  const rise = (r, iv) => { if (tk(m, 'em', low ? iv * 2 : iv)) { const o = ring(1.5, r); awk.puff(A.x + o.x, g + 0.3, A.z + o.z, 0, rnd(4, 9), 0, 0.3, 1, 0.7, FLAME, 1, 2); } };
  if (t < T1) {                                // hunched, shaking, the floor scorching and lightning crackling round him
    const u = seg(t, 0, T1); a.override = blend(REST, curl(0.6, 0.025 * Math.sin(t * 70)), ease(c01(u * 2))); ctx.dim(0.4 * u);
    rise(7, 0.05); crackle(0.09, 1); bolts(5, 1);
    if (tk(m, 'pb', 0.22)) { const w = rnd(0, TAU), r = rnd(2, 5); fx.debris(V(A.x + Math.cos(w) * r, g + 0.2, A.z + Math.sin(w) * r), 2, 0.4); }
    if (tk(m, 'vs', 0.12)) for (const v of vents(a)) awk.puff(v.x, v.y, v.z, -f.x * 2, 4, -f.z * 2, 0.5, 1.6, 0.8, SMOKE, 0.6, 3);
    if (once('rum')) { ctx.shake(0.3); ctx.say('heavy', 0.6, 0.5); }
    film(ctx, m, 'low', at(lerp(9, 6.5, ease(u)), 0.7, 2.4 * sd), at(0, lerp(2.4, 3.1, u)), 54, 0, 0.05 * sd); return false;
  }
  if (t < T2) {                                // three heartbeats, three slams: the ground cracks open into lava
    const u = seg(t, T1, T2), beat = Math.min(2, Math.floor((t - T1) / 0.42)); a.override = blend(curl(0.6), roar(0.75), ease(c01(u * 1.5)));
    ctx.dim(0.4); rise(10, 0.035); crackle(0.07, 1.3); bolts(9, 2);
    if (once('beat' + beat)) {
      const k = 1 + beat * 0.5; ctx.say('slam', 0.7 + 0.15 * beat, 0.75 - 0.08 * beat); ctx.shake(0.4 * k); ctx.slam(V(A.x, 0, A.z), 3 + beat * 2, 0.4 * k);
      mfx.shock(A, 12 * k, 0.4, beat === 2 ? HOT : FIRE); fx.cracks(A, 0.8 + 0.35 * beat); brt.halo(body(0.2), 2, 9 * k, 0.6, { tone: 0, dir: UP, thick: 0.25 });
      brt.spark(body(3), 2.5 * k, 0.14, STAR, { kind: 2 }); a.f.flash && a.f.flash();
      if (beat === 2) { lava(ctx, A, 16, 9); awk.rocks(A, 8, 18, 0.5); ctx.flash(0.2); }
    }
    if (tk(m, 'vf', low ? 0.08 : 0.04)) for (const v of vents(a)) { const d = V(-f.x * 0.5, 1, -f.z * 0.5).normalize(); awk.streak(v.clone().addScaledVector(d, 0.6), d, rnd(1.5, 3), 0.3, 0.12, m._vf % 2 ? GOLD : FIRE); }
    const w = m.yaw + sd * (0.6 - 1.3 * ease(u));
    film(ctx, m, 'ring', V(A.x + Math.sin(w) * 11, g + lerp(1.6, 3.2, u), A.z + Math.cos(w) * 11), at(0, 2.7), 58, 0, 0.04 * sd); return false;
  }
  if (t < T3) {                                // black, and the furnace in his chest, close, burning hotter until it goes white
    const u = seg(t, T2, T3); a.override = roar(1, 0.035 * Math.sin(t * 55) * u);
    if (once('core')) { ctx.say('heavy', 0.8, 0.55); ctx.shake(0.3); }
    ctx.back(3, cp, 6.5); brt.core(cp.clone().addScaledVector(f, 0.2), lerp(0.42, 0.8, ease(u)) * (1 + 0.07 * Math.sin(t * 34)), lerp(0.3, 1, u), 1);
    if (tk(m, 'ln', low ? 0.05 : 0.025)) { const w = rnd(0, TAU), d = s.clone().multiplyScalar(Math.cos(w)).add(V(0, Math.sin(w), 0)); awk.streak(cp.clone().addScaledVector(f, 0.4).addScaledVector(d, rnd(2.6, 3.6)), d.clone().negate(), rnd(1.5, 2.5), 0.08, 0.13, m._ln % 3 ? GOLD : HOT); }
    if (tk(m, 'cz', low ? 0.16 : 0.08)) { const w = rnd(0, TAU), d = s.clone().multiplyScalar(Math.cos(w)).add(V(0, Math.sin(w), 0)); zap(ctx, cp.clone().addScaledVector(f, 0.5).addScaledVector(d, 0.9), d, 3, 0.7); }
    if (u > 0.8 && once('pulse')) { ctx.say('charge', 1, 1.2); ctx.shake(0.6); ctx.flash(0.35); brt.spark(cp.clone().addScaledVector(f, 0.5), 3.6, 0.2, STAR, { kind: 2 }); }
    film(ctx, m, 'core', cp.clone().addScaledVector(f, lerp(5.6, 4.4, ease(u))).addScaledVector(s, 0.9 * sd).add(V(0, 0.5, 0)), cp.clone().add(V(0, 0.45, 0)), lerp(42, 34, u), 0, -0.06 * sd); return false;
  }
  if (t < T4) {                                // from behind: the vents blow out two jets of fire against a burning sky
    const u = seg(t, T3, T4); a.override = roar(1);
    if (once('vents')) { ctx.say('dash', 1, 0.55); ctx.shake(0.8); for (const v of vents(a)) brt.spark(v, 2.6, 0.14, STAR, { kind: 2 }); }
    ctx.back(1, V(A.x, g + 4, A.z), 46);
    const d = V(-f.x * 0.45, 1, -f.z * 0.45).normalize();
    if (tk(m, 'jt', low ? 0.05 : 0.025)) for (const v of vents(a)) { awk.streak(v.clone().addScaledVector(d, rnd(0.8, 3)), d, rnd(5, 10) * (0.6 + u), 0.8, 0.16, m._jt % 2 ? GOLD : HOT); awk.puff(v.x, v.y, v.z, d.x * 18, d.y * 18, d.z * 18, 0.4, 1.4, 0.35, FLAME, 1, 2); }
    if (tk(m, 'vk', 0.07)) for (const v of vents(a)) brt.spark(v.clone().addScaledVector(d, 0.8), rnd(1.4, 2.4), 0.09, STAR, { kind: 2 });
    film(ctx, m, 'back', at(lerp(-6.5, -5, u), 1.2, 2.2 * sd), at(0, lerp(3.8, 4.8, u)), 56, 0, -0.04 * sd); return false;
  }
  if (once('burst')) {                         // and it all goes off, in slow motion
    ctx.awake(); const p = at(0), c = body(3); m.wave = 1;
    lava(ctx, A, 32, 10); brt.pillar(p, 5, 140, 1.35, 0xff8a30); awk.column(p, 6, 170, 1.05, HOT); brt.shell(c, 12, 0.9, 0); brt.wall(p, 10, 26, 0.9); brt.ball(c, 8, 0.85, 0, 1.6);
    brt.spark(c, 12, 0.3, STAR); awk.star(body(5), 30, 0.4, GOLD); awk.dome(c, 22, 0.7, GOLD); mfx.blast(p, 34, GOLD);
    mfx.shock(p, 110, 1.1, FIRE); mfx.shock(p, 70, 0.85, HOT); mfx.shock(p, 42, 0.6, GOLD); brt.clouds(V(A.x, g + 120, A.z), 170, 5);
    for (let i = 0; i < 3; i++) brt.halo(body(2 + i * 4), 3, 14 + i * 6, 0.8, { tone: 0, dir: UP, thick: 0.22, wait: i * 0.08, rise: 14 });
    fx.cracks(p, 2.2); awk.rocks(p, 22, 40, 0.9); awk.plates(p, 5, 0.9, 3); awk.billow(p, 14, 6, 30, 6, 1.6, SMOKE, 5); fx.big.dust(p, 14, 6, 26, 6); fx.debris(p, 18, 1.4);
    ctx.grade(14, 1, 60, { snap: true }); ctx.impact(); ctx.slam(V(p.x, 0, p.z), 12, 1.8, true); ctx.flash(1); ctx.shake(2.6); ctx.hitstop(0.14); ctx.slowmo(0.55, 0.35);
    ctx.say('slam', 1, 0.55); ctx.say('heavy', 1, 0.5);
    for (const d of near(ctx, a, A, 50)) { const v = toward(A, d.pos); fling(a, d, v, 54, 22, 1.8, ctx); }
  }
  if (t > T4 + 0.22 && once('fire')) ctx.grade(2, 1, 30, { snap: true });
  if (t > T5 + 0.6 && once('ungrade')) ctx.grade(2, 0, 3);
  // a ring of fire racing out across the floor
  const wu = seg(t, T4, T4 + 1.1);
  if (wu < 1 && tk(m, 'rg', low ? 0.06 : 0.03)) { const r = 4 + 38 * out(wu), n = low ? 5 : 9; for (let i = 0; i < n; i++) { const w = rnd(0, TAU); awk.puff(A.x + Math.cos(w) * r, g + 0.6, A.z + Math.sin(w) * r, Math.cos(w) * 14, rnd(4, 10), Math.sin(w) * 14, 1.2, rnd(3, 5), 0.55, FLAME, 1, 3); } }
  const u = seg(t, T4, TE); ctx.dim(0.35 * (1 - u));
  a.override = blend(blend(roar(1), wide(1.15), c01(u * 6)), roar(0.8), ease(seg(t, TE - 1, TE - 0.2)));
  if (t < TE - 0.3) { rise(t < T5 ? 9 : 5.5, 0.04); crackle(t < T5 ? 0.1 : 0.07, 1.4); }
  if (t > T5 && t < TE - 0.4 && tk(m, 'au', low ? 0.1 : 0.05)) { const o = ring(2.4, 5); awk.puff(A.x + o.x, g + 0.4, A.z + o.z, 0, rnd(8, 14), 0, 0.7, 1.7, 0.5, FLAME, 0.85, 3); }
  if (t > T5 && tk(m, 'jt2', low ? 0.07 : 0.035)) for (const v of vents(a)) { const d = V(-f.x * 0.45, 1, -f.z * 0.45).normalize(); awk.streak(v.clone().addScaledVector(d, rnd(0.8, 2.6)), d, rnd(4, 7), 0.6, 0.14, m._jt2 % 2 ? GOLD : HOT); }
  if (t > T5 && once('rays')) { ctx.say('charge', 0.9, 0.7); ctx.shake(0.5); brt.spark(body(3.2), 4, 0.2, STAR, { kind: 2 }); mfx.shock(A, 16, 0.4, GOLD); }
  if (t > T5 && t < TE - 0.3 && tk(m, 'sh', low ? 0.08 : 0.04)) for (const q of [-1, 1]) { const o = body(3.9).addScaledVector(s, 1.1 * q), d = V(s.x * q * rnd(0.3, 0.9), 1, s.z * q * rnd(0.3, 0.9)).addScaledVector(f, rnd(-0.3, 0.3)).normalize(), l = rnd(2.5, 5); awk.streak(o.clone().addScaledVector(d, l / 2 + 0.3), d, l, 0.35, 0.14, m._sh % 3 ? GOLD : HOT); }
  if (t < T5) {                                // the camera thrown back to show how big it is
    const k = out(seg(t, T4, T5) * 1.15); film(ctx, m, 'out', at(lerp(8, 42, k), lerp(2.5, 16, k), lerp(4, 16, k) * sd), at(0, lerp(4, 22, k)), lerp(66, 58, k), 0, 0.03 * sd);
  } else if (t < TE - 0.15) {                  // low in front of him, standing in the fire
    const k = ease(seg(t, T5, TE)); film(ctx, m, 'hero', at(lerp(11, 9, k), lerp(1.8, 2.4, k), -2.8 * sd), at(0, lerp(3.2, 3.7, k)), lerp(52, 46, k), 0, -0.06 * sd);
  } else { if (once('back')) ctx.hud(true); ctx.cine(null); }
  if (t < TE) return false;
  finish(a, m); return true;
}

// ---------- awakened 1: Furnace Arm ----------
// His right arm turns into a cannon twice his size, bands glowing. It drinks in light, then fires: a river of fire
// all the way down the arena that knocks him back a step and goes off where it ends.
// The cannon: one per fighter, made the first time he uses it. Points down +z
function cannon(ctx, a) {
  if (a.f.cannon && a.f.cannon.scene === ctx.fx.scene) return a.f.cannon;
  const g = new THREE.Group(), metal = new THREE.MeshLambertMaterial({ color: 0x2e2826, flatShading: true }), dark = new THREE.MeshLambertMaterial({ color: 0x161213, flatShading: true });
  const glow = new THREE.MeshBasicMaterial({ color: 0xff6a1a }), mouth = new THREE.MeshBasicMaterial({ color: 0xffe0a0 }), line = new THREE.LineBasicMaterial({ color: 0x0a0606 });
  const put = (geo, mat, x, y, z, edge = true) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); if (edge) o.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo, 30), line)); g.add(o); return o; };
  put(new THREE.CylinderGeometry(1.0, 1.3, 5.4, 10).rotateX(Math.PI / 2), metal, 0, 0, 2.4);              // the barrel
  put(new THREE.BoxGeometry(2.6, 2.5, 1.9), dark, 0, 0, -0.6);                                         // where it meets his arm
  for (const z of [0.9, 2.3, 3.7]) put(new THREE.TorusGeometry(1.22 - z * 0.05, 0.17, 6, 14), glow, 0, 0, z, false);   // glowing bands
  put(new THREE.TorusGeometry(1.08, 0.32, 6, 14), dark, 0, 0, 5.1);                                     // the muzzle
  put(new THREE.CircleGeometry(0.85, 16), mouth, 0, 0, 5.0, false);                                     // what's burning inside it
  for (const q of [-1, 1]) { const fin = put(new THREE.BoxGeometry(0.28, 1.5, 2.6), dark, q * 1.05, 1.05, 1.2); fin.rotation.z = -0.5 * q; }
  g.visible = false; ctx.fx.scene.add(g); a.f.cannon = { scene: ctx.fx.scene, g, glow, mouth }; return a.f.cannon;
}
function stepArm(m, a, dt, ctx, once) {
  const { fx, mfx, awk, brt, H } = ctx, t = m.t, A = a.pos, f = m.f, s = side(f), sd = m.side || 1, g = m.g, low = awk.low;
  const T0 = 0.5, T1 = 1.35, T2 = 2.15, TE = 2.75, L = 60;
  const C = cannon(ctx, a), at = around(m, m.a0, g);
  if (!m.got) m.got = new Set();
  if (once('in')) { ctx.hud(false); C.g.visible = true; ctx.say('charge', 1, 0.7); }
  const kick = t > T1 ? Math.max(0, 1 - (t - T1) / 0.35) : 0, back = 2.6 * out(c01((t - T1) / 0.3));
  A.copy(m.a0).addScaledVector(f, -back); ctx.collide(A); A.y = ctx.ground(A.x, A.z); a.yaw = m.yaw;
  a.override = t < T0 ? blend(REST, aim(1), ease(t / T0)) : t < T2 ? aim(1, kick) : blend(aim(1), REST, ease(seg(t, T2, TE - 0.1)));
  const h = hand(a), size = t < T0 ? out(seg(t, 0.1, T0)) * (1 + 0.15 * Math.sin(Math.PI * seg(t, 0.1, T0))) : t < T2 ? 1 : 1 - ease(seg(t, T2, T2 + 0.4));
  C.g.position.copy(h).addScaledVector(f, -0.4 - 0.5 * kick); C.g.lookAt(C.g.position.clone().add(f)); C.g.scale.setScalar(Math.max(0.001, size)); C.g.visible = size > 0.01;
  const muzzle = C.g.position.clone().addScaledVector(f, 5.4 * size);
  const heat = t < T1 ? seg(t, T0, T1) : t < T2 ? 1 : 0, pulse = 0.75 + 0.25 * Math.sin(t * 30);
  C.glow.color.setRGB(1, 0.3 + 0.45 * heat * pulse, 0.08 + 0.2 * heat); C.mouth.color.setRGB(1, 0.75 + 0.25 * heat, 0.5 + 0.5 * heat * pulse);
  if (t < T0) {                                // it builds itself round his arm in a burst of fire
    if (once('build')) { brt.shell(h, 3.2, 0.45, 0, a.f.hand.R); fx.big.impact(h, 6, 0.3, 0xffb050); ctx.shake(0.4); ctx.say('slam', 0.7, 1.3); }
    if (tk(m, 'bf', 0.05)) awk.puff(h.x, h.y, h.z, rnd(-4, 4), rnd(2, 6), rnd(-4, 4), 0.6, 2, 0.4, FLAME, 1, 2);
    film(ctx, m, 'build', at(lerp(5.5, 6.5, t / T0), 3.4, 6 * sd), at(1.6, 3), 54, 0, 0.04 * sd); return false;
  }
  if (t < T1) {                                // drinking light in through the muzzle, the bands burning brighter
    const u = seg(t, T0, T1);
    if (once('drink')) ctx.say('charge', 1, 1.1);
    if (tk(m, 'in', low ? 0.05 : 0.022)) { const w = V(rnd(-1, 1), rnd(-0.7, 1), rnd(-1, 1)).addScaledVector(f, 0.6).normalize(); awk.streak(muzzle.clone().addScaledVector(w, rnd(4, 7)), w.clone().negate(), rnd(3, 5), 0.2, 0.14, m._in % 3 ? GOLD : HOT); }
    if (tk(m, 'mz', 0.07)) brt.spark(muzzle, 0.6 + 0.9 * u, 0.1, STAR, { kind: 2 });
    ctx.dim(0.3 * u);
    film(ctx, m, 'over', V(A.x, g, A.z).addScaledVector(f, -lerp(5, 3.5, ease(u))).addScaledVector(s, 7.5 * sd).add(V(0, 4.2, 0)), muzzle.clone().addScaledVector(f, 6).add(V(0, -0.4, 0)), lerp(54, 46, ease(u)), 0, 0.04 * sd); return false;
  }
  const len = L * out(seg(t, T1, T1 + 0.22)), tip = muzzle.clone().addScaledVector(f, len);
  if (once('fire')) {
    ctx.say('dash', 1, 0.5); ctx.say('slam', 1, 0.8); ctx.shake(1.4); ctx.flash(0.45); ctx.hitstop(0.08); ctx.impact(); ctx.dim(0);
    boom(ctx, muzzle, 1.2); mfx.shock(A, 18, 0.4, GOLD); fx.big.dust(A, 10, 3, 14, 3.4); fx.cracks(A, 0.8);
    for (let i = 0; i < 5; i++) mfx.spin.wave(muzzle.clone().addScaledVector(f, 3 + i * 9), f, 1.5, 7 - i * 0.7, 0.36, i % 2 ? GOLD : HOT, { wait: i * 0.04, thick: 0.26 });
  }
  if (t < T2) {
    const u = seg(t, T1, T2), fade = 1 - seg(u, 0.75, 1);
    brt.tunnel(muzzle, tip, lerp(2.4, 4.2, out(c01(u * 3))), fade, 0, 0.4, 1.6); brt.comet(tip, f, 3.4, 1.2, 1 - seg(u, 0.5, 1));
    if (tk(m, 'sm', low ? 0.07 : 0.035)) { const q = muzzle.clone().addScaledVector(f, rnd(3, len)); awk.puff(q.x + rnd(-2, 2), q.y + rnd(-1, 2), q.z + rnd(-2, 2), f.x * 12, rnd(2, 5), f.z * 12, 1.5, 4, 0.7, Math.random() > 0.4 ? FLAME : SMOKE, 0.7, 3); }
    if (tk(m, 'fl', 0.09)) fx.big.dust(V(A.x, g, A.z).addScaledVector(f, rnd(4, len)), 2, 2, 8, 3);
    for (const d of inLine(ctx, a, V(A.x, A.y, A.z), f, len + 2, 4.6)) if (!m.got.has(d)) { m.got.add(d); ctx.hit(d, 22, true, a); sear(ctx, chest(d), f, 2.8, { stop: 0 }); fling(a, d, f, 74, 18, 2.3, ctx); }
    if (len >= L - 0.5 && once('end')) { boom(ctx, tip, 2.2, { up: 1.6 }); lava(ctx, V(tip.x, 0, tip.z), 12, 5); fx.big.craterRocks(V(tip.x, ctx.ground(tip.x, tip.z), tip.z), 10, 4, 8); }
    if (u < 0.55) film(ctx, m, 'side', at(lerp(12, 20, u), 6, 22 * sd), at(lerp(16, 26, u), 3), 66, 0, 0);
    else film(ctx, m, 'far', at(-12, 6, 6 * sd), at(L * 0.6, 3), 58, 0.2);
    return false;
  }
  if (once('vent')) { ctx.say('swing', 0.7, 0.6); for (let i = 0; i < 6; i++) awk.puff(muzzle.x, muzzle.y, muzzle.z, f.x * 5 + rnd(-2, 2), rnd(3, 6), f.z * 5 + rnd(-2, 2), 1, 3, 1, SMOKE, 0.7, 3); }
  if (t < TE - 0.2) film(ctx, m, 'after', V(A.x - f.x * 4 + s.x * 10 * sd, A.y + 4.6, A.z - f.z * 4 + s.z * 10 * sd), V(A.x + f.x * 3, A.y + 3, A.z + f.z * 3), 60, 0.2);
  else { if (once('back')) { ctx.hud(true); C.g.visible = false; } ctx.cine(null); }
  if (t < TE) return false;
  C.g.visible = false; finish(a, m); return true;
}

// ---------- awakened 2: Sun Drop ----------
// A swoop of gold fire and he has them. Straight up with them over his head, then down, head first, into the
// floor. It goes off like a small sun: everything black for a moment but the fire, and the floor cracks into lava.
function stepSun(m, a, dt, ctx, once) {
  const { fx, mfx, awk, brt, H } = ctx, t = m.t, A = a.pos, f = m.f, s = side(f), T = m.T, sd = m.side || 1, low = awk.low;
  const T0 = 0.2, TU = 0.9, TD = 1.18, TE = 2.7, TOP = 15;
  if (!T) {                                    // nobody there: one swoop of gold fire at the air
    if (once('in')) { brt.arc(V(A.x, A.y + 3, A.z).addScaledVector(f, 3), 5, 0.35, m.yaw + Math.PI / 2, Math.PI / 2 * sd, 0); ctx.say('swingBig', 0.8, 1); }
    a.override = blend(REST, carry(0.6), Math.sin(Math.PI * c01(t / 0.5))); if (t < 0.5) return false; finish(a, m); return true;
  }
  const X = m.p0, g = m.g, at = around(m, X, ctx.ground(X.x, X.z));
  if (once('in')) { ctx.hud(false); shade(ctx, a, 0.3, GOLD, 0.7); }
  if (t < T0) {                                // in, and the swoop of gold
    const k = out(t / T0); A.x = lerp(m.a0.x, X.x - f.x * 2.4, k); A.z = lerp(m.a0.z, X.z - f.z * 2.4, k); ctx.collide(A); A.y = ctx.ground(A.x, A.z);
    a.override = blend(REST, carry(0.7), k); T.override = rocked(0, 0.5);
    if (once('swoop')) { brt.arc(chest(T, 2.4), 4.5, 0.35, m.yaw + Math.PI / 2, -Math.PI / 2 * sd, 0); ctx.say('swingBig', 0.9, 1.1); brt.spark(chest(T), 2.2, 0.14, STAR); }
    film(ctx, m, 'grab', at(-1, 3.2, 8 * sd), at(-1.2, 3), 56); return false;
  }
  if (t < TU) {                                // up, with them held over his head
    const u = seg(t, T0, TU), k = out(u), G = ctx.ground(X.x, X.z); A.set(X.x - f.x * 0.6, G + TOP * k, X.z - f.z * 0.6); a.override = carry(1, 0.05 * Math.sin(t * 20)); a.yaw = m.yaw; a.spinX = 0;
    T.pos.set(A.x, A.y + H + 0.4, A.z); T.spinX = -Math.PI / 2; T.override = limp;
    if (once('jump')) { boom(ctx, V(X.x, G + 0.8, X.z), 0.9); mfx.shock(V(X.x, G, X.z), 16, 0.4, GOLD); fx.cracks(V(X.x, G, X.z), 0.9); ctx.trail(a, 'legR', 1.2, FIRE); ctx.say('dash', 1, 0.8); }
    if (tk(m, 'up', low ? 0.05 : 0.025)) { awk.streak(V(A.x + rnd(-1.5, 1.5), A.y - 1, A.z + rnd(-1.5, 1.5)), DOWN, rnd(5, 9), 0.5, 0.2, m._up % 2 ? GOLD : FIRE); scorch(ctx, V(A.x, 0, A.z), UP); }
    film(ctx, m, 'rise', at(-6, 1.2, 9 * sd), V(A.x, A.y + 3, A.z), lerp(60, 70, u)); return false;
  }
  const G = ctx.ground(X.x, X.z), P = V(X.x + f.x * 1.2, G, X.z + f.z * 1.2);
  if (t < TD) {                                // turned over and driving them down into the floor
    const u = seg(t, TU, TD), k = u * u; A.set(lerp(X.x - f.x * 0.6, P.x - f.x * 0.4, u), G + TOP * (1 - k) + H * 0.9, lerp(X.z - f.z * 0.6, P.z - f.z * 0.4, u)); a.spinX = Math.PI * 0.95; a.override = plunge(0.15 * Math.sin(t * 40));
    T.pos.set(lerp(A.x, P.x, 0.6), Math.max(G, A.y - H * 1.1), lerp(A.z, P.z, 0.6)); T.spinX = Math.PI * 0.9; T.override = limp;
    if (once('dive')) { ctx.trailEnd(); ctx.say('dash', 1, 0.6); ctx.trail(a, 'armR', 1.6, GOLD); }
    brt.comet(chest(T, 1), DOWN, 2.6, 1.4, 1);
    if (tk(m, 'dv', 0.03)) awk.streak(V(T.pos.x + rnd(-1.2, 1.2), T.pos.y + 5, T.pos.z + rnd(-1.2, 1.2)), UP, 10, 0.5, 0.16, WHITE);
    film(ctx, m, 'dive', at(-2, 2.2, 15 * sd), V(T.pos.x, Math.max(G + 3, T.pos.y), T.pos.z), 62); return false;
  }
  if (once('sun')) {                           // it goes off like a small sun
    ctx.trailEnd(); A.set(P.x - f.x * 2.2, G, P.z - f.z * 2.2); a.spinX = 0; T.pos.copy(P); T.spinX = 0;
    const c = V(P.x, G + 2.5, P.z); brt.ball(c, 9, 0.95, 0, 0.85); brt.spark(c, 9, 0.3, STAR, { kind: 1 }); brt.wall(P, 9, 14, 0.8); awk.column(P, 3, 60, 0.4, HOT);
    mfx.blast(P, 28, GOLD); mfx.shock(P, 64, 0.8, FIRE); mfx.shock(P, 40, 0.6, HOT); fx.big.impact(c, 22, 0.6, 0xffd08a); lava(ctx, P, 24, 6.5); fx.big.craterRocks(P, 16, 6, 12); fx.debris(P, 24, 1.3); fx.cracks(P, 2.2);
    awk.rocks(P, 18, 34, 0.9); awk.plates(P, 7, 0.8, 3); awk.billow(P, 12, 6, 24, 6, 1.6, SMOKE, 4); fx.big.smoke(P, 10, 6, 8);
    ctx.grade(14, 1, 60, { snap: true }); ctx.slam(V(P.x, 0, P.z), 10, 2); ctx.flash(0.6); ctx.shake(2.4); ctx.hitstop(0.14); ctx.impact(); ctx.slowmo(0.4, 0.4); ctx.say('slam', 1, 0.55);
    ctx.hit(T, 24, true, a); fling(a, T, f, 30, 28, 2.4, ctx);
    for (const d of near(ctx, a, P, 14, T)) { const v = toward(P, d.pos); ctx.hit(d, 10, true, a); fling(a, d, v.lengthSq() ? v : f, 40, 24, 2, ctx); }
  }
  if (t > TD + 0.22 && once('ungrade')) ctx.grade(14, 0, 14);
  const u = seg(t, TD, TE); a.override = blend(sink(1.1), REST, ease(seg(u, 0.35, 1)));
  if (u < 0.78) film(ctx, m, 'crater', V(P.x - f.x * lerp(10, 14, u) + s.x * 8 * sd, G + lerp(24, 30, u), P.z - f.z * lerp(10, 14, u) + s.z * 8 * sd), V(P.x, G, P.z), 64);
  else { if (once('back')) ctx.hud(true); ctx.cine(null); }
  if (t < TE) return false;
  finish(a, m); return true;
}

// ---------- awakened 3: Solar Flare ----------
// He crouches, gold rings spinning round him and the furnace showing through his chest, then throws his arms out:
// a huge burst of fire with rays coming off it that throws everyone round him away. Two more go off after it,
// and the last one fires a wave of flame straight out in front of him.
function stepFlare(m, a, dt, ctx, once) {
  const { fx, mfx, awk, brt, H } = ctx, t = m.t, A = a.pos, f = m.f, s = side(f), sd = m.side || 1, g = m.g, at = around(m, m.a0, g), low = awk.low;
  const TC = 0.7, T2 = 1.05, T3 = 1.4, TW = 1.85, TE = 2.4, R = 22;
  A.copy(m.a0); A.y = g + 1.2 * ease(seg(t, 0.2, TC)) * (1 - seg(t, TW, TE)); a.yaw = m.yaw;
  if (!m.got) m.got = new Set();
  const c = V(A.x, A.y + 3, A.z);
  if (once('in')) { ctx.hud(false); ctx.say('charge', 1, 0.75); }
  if (t < TC) {
    const u = seg(t, 0, TC); a.override = blend(REST, curl(0.7, 0.03 * Math.sin(t * 60)), ease(c01(u * 2)));
    brt.core(c.clone().addScaledVector(f, 0.8), lerp(0.6, 1.5, u), u, seg(t, 0.05, 0.25));
    if (tk(m, 'hl', 0.18)) brt.halo(c, 4 + u * 2, 2.5, 0.3, { tone: 0, tilt: 0.7, thick: 0.35, spin: 3 });
    if (tk(m, 'in', low ? 0.06 : 0.03)) { const w = V(rnd(-1, 1), rnd(-0.5, 1), rnd(-1, 1)).normalize(); awk.streak(c.clone().addScaledVector(w, rnd(5, 8)), w.clone().negate(), rnd(3, 5), 0.25, 0.15, m._in % 2 ? GOLD : FIRE); }
    ctx.dim(0.35 * u);
    film(ctx, m, 'charge', at(lerp(10, 8, ease(u)), 1, 3 * sd), at(0, 3), 54, 0, 0.04 * sd); return false;
  }
  const wave = (k, dmg) => {                   // one burst. k = how big
    brt.shell(c, 6.5 * k, 0.6, 0); brt.ball(c, 4.5 * k, 0.55, 0, 1.1); if (k > 1) awk.rays(c, 0.45, FIRE); mfx.blast(V(A.x, g, A.z), 20 * k, GOLD); mfx.shock(V(A.x, g, A.z), 46 * k, 0.6, FIRE);
    for (let i = 0; i < (low ? 3 : 5); i++) brt.arc(c, rnd(8, 14) * k, 0.45, rnd(0, TAU), rnd(-0.7, 0.7), rnd(-0.7, 0.7), 0);
    awk.rocks(V(A.x, g, A.z), Math.round(12 * k), 30 * k, 0.7); fx.cracks(V(A.x, g, A.z), 1.4 * k); awk.billow(V(A.x, g, A.z), 8, 4 * k, 18 * k, 4 * k, 1.2, SMOKE, 4);
    ctx.shake(1.2 * k); ctx.flash(0.4 * k); ctx.say('slam', 1, 0.9 - 0.2 * k);
    for (const d of near(ctx, a, A, R * k)) if (!m.got.has(d) || dmg < 10) { m.got.add(d); const v = toward(A, d.pos); ctx.hit(d, dmg, true, a); sear(ctx, chest(d), v, 2, { stop: 0 }); fling(a, d, v.lengthSq() ? v : f, 54, 22, 2, ctx); }
  };
  if (once('burst')) { wave(1.2, 16); awk.plates(V(A.x, g, A.z), 6, 0.7, 2.5); fx.big.dust(V(A.x, g, A.z), 12, 5, 20, 5); ctx.slam(V(A.x, 0, A.z), 8, 1.2); ctx.hitstop(0.1); ctx.impact(); ctx.dim(0); }
  if (t > T2 && once('burst2')) wave(0.8, 2);
  if (t > T3 && once('burst3')) { wave(0.6, 2); ctx.say('dash', 1, 0.6); }
  a.override = t < T3 ? blend(curl(0.7), wide(1.15), c01((t - TC) * 8)) : blend(palm(1), REST, ease(seg(t, TW, TE)));
  if (t > T3 && t < TW) {                      // the wave of flame out in front
    const u = seg(t, T3, TW), p0 = c.clone().addScaledVector(f, 1.5), len = 32 * out(c01(u * 4)), tip = p0.clone().addScaledVector(f, len);
    brt.tunnel(p0, tip, lerp(2, 3.6, u), 1 - seg(u, 0.7, 1), 0, 0.45, 1.8);
    for (const d of inLine(ctx, a, V(A.x, g, A.z), f, len, 4)) if (!m.got.has(d)) { m.got.add(d); ctx.hit(d, 10, true, a); sear(ctx, chest(d), f, 2, { stop: 0 }); fling(a, d, f, 62, 16, 2, ctx); }
    if (len > 31 && once('tip')) boom(ctx, tip, 1.4);
  }
  if (t < T3) film(ctx, m, 'blast', at(lerp(16, 22, seg(t, TC, T3)), lerp(4, 6, seg(t, TC, T3)), 14 * sd), at(0, 3.5), 66, 0, 0.03 * sd);
  else if (t < TE - 0.25) film(ctx, m, 'wave', at(6, 6, 24 * sd), at(15, 3), 60, 0.25);
  else { if (once('back')) ctx.hud(true); ctx.cine(null); }
  if (t < TE) return false;
  finish(a, m); return true;
}

// ---------- awakened 4: Meteor Dive ----------
// Rockets straight up out of a burst of fire until the arena is small underneath him, turns over, and comes down
// wrapped in fire like a meteor. The crater is full of lava.
function stepMeteor(m, a, dt, ctx, once) {
  const { fx, mfx, awk, brt, H } = ctx, t = m.t, A = a.pos, f = m.f, s = side(f), sd = m.side || 1, g = m.g, low = awk.low;
  const TL = 0.3, TA = 1.15, TR = 1.75, TI = 2.25, TE = 3.6, TOP = 80, R = 16;
  const X = m.X || (m.X = spot(m, ctx, 42, 14)), at = (b, y, q = 0) => V(X.x + f.x * b + s.x * q, X.y + y, X.z + f.z * b + s.z * q);
  if (once('in')) ctx.hud(false);
  if (t < TL) {
    A.copy(m.a0); a.override = blend(REST, sink(1), ease(t / TL));
    if (tk(m, 'ft', 0.04)) { brt.spark(V(A.x, A.y + 0.4, A.z), rnd(1.4, 2.2), 0.1, STAR, { kind: 2 }); scorch(ctx, A, UP); }
    film(ctx, m, 'crouch', V(A.x - f.x * 9 + s.x * 5 * sd, g + 2, A.z - f.z * 9 + s.z * 5 * sd), V(A.x, g + 3, A.z), 60); return false;
  }
  if (once('lift')) { const p = m.a0; boom(ctx, V(p.x, g + 1, p.z), 1.3, { up: 2 }); mfx.shock(p, 24, 0.5, GOLD); fx.cracks(p, 1.2); awk.rocks(p, 10, 24, 0.6); ctx.slam(V(p.x, 0, p.z), 6, 0.9); ctx.shake(1); ctx.say('dash', 1, 0.6); ctx.trail(a, 'legR', 1.4, FIRE); ctx.trail2(a, 'legL', 1.4, GOLD); }
  if (t < TA) {                                // up on two jets of fire
    const u = out(seg(t, TL, TA)); A.set(lerp(m.a0.x, X.x, u), lerp(m.a0.y, X.y + TOP, u), lerp(m.a0.z, X.z, u)); a.yaw = m.yaw; a.override = rocket(0.3); a.spinX = 0;
    if (tk(m, 'jt', low ? 0.04 : 0.02)) { awk.streak(V(A.x + rnd(-1, 1), A.y - rnd(0.5, 3), A.z + rnd(-1, 1)), DOWN, rnd(8, 14), 0.7, 0.22, m._jt % 2 ? GOLD : HOT); awk.puff(A.x, A.y - 0.5, A.z, rnd(-2, 2), -14, rnd(-2, 2), 0.8, 2.6, 0.45, FLAME, 1, 0); }
    film(ctx, m, 'up', V(m.a0.x - f.x * 15 + s.x * 10 * sd, g + 2.5, m.a0.z - f.z * 15 + s.z * 10 * sd), V(A.x, A.y + 2, A.z), lerp(58, 70, u)); return false;
  }
  if (t < TR) {                                // up there: the arena underneath him. He turns over
    const u = seg(t, TA, TR); A.set(X.x, X.y + TOP + 1.5 * Math.sin(u * Math.PI), X.z); a.yaw = m.yaw; a.spinX = Math.PI * 0.95 * ease(u); a.override = blend(tuck, plunge(0), ease(u));
    if (once('top')) { ctx.trailEnd(); ctx.say('charge', 1, 0.8); ctx.slowmo(0.3, 0.6); brt.halo(V(A.x, A.y, A.z), 2, 9, 0.4, { tone: 0, dir: UP, thick: 0.3 }); }
    if (u > 0.5) brt.comet(V(A.x, A.y + 1, A.z), DOWN, 2.6 * seg(u, 0.5, 1), 1.2, seg(u, 0.5, 0.8));
    film(ctx, m, 'aerial', V(X.x - f.x * 12, X.y + TOP + lerp(20, 14, ease(u)), X.z - f.z * 12), V(X.x + f.x * 6, X.y + TOP * 0.3, X.z + f.z * 6), 78, 0, 0); return false;
  }
  if (t < TI) {                                // down, a meteor
    const u = seg(t, TR, TI), k = u * u; A.set(X.x, X.y + TOP * (1 - k) + 0.5, X.z); a.spinX = Math.PI * 0.95; a.override = plunge(0.2 * Math.sin(t * 50));
    if (once('dive')) { ctx.say('dash', 1, 0.5); ctx.say('roar', 0.6, 1.2); }
    brt.meteor(V(A.x, A.y - 1, A.z), DOWN, 4, 22, 1); brt.comet(V(A.x, A.y + 1, A.z), DOWN, 3, 1.5, 1);
    if (tk(m, 'mt', low ? 0.05 : 0.025)) { awk.streak(V(A.x + rnd(-2, 2), A.y + 6, A.z + rnd(-2, 2)), UP, 16, 0.8, 0.2, m._mt % 2 ? GOLD : HOT); awk.puff(A.x, A.y + 4, A.z, rnd(-2, 2), 8, rnd(-2, 2), 2, 5, 0.6, SMOKE, 0.6, 2); }
    film(ctx, m, 'down', at(-10, 2.2, 13 * sd), V(A.x, Math.max(X.y + 4, A.y), A.z), lerp(72, 60, u)); return false;
  }
  if (once('crash')) {
    ctx.trailEnd(); const p = X.clone(); A.copy(p); a.spinX = 0; a.yaw = m.yaw; const c = V(p.x, p.y + 3, p.z);
    brt.ball(c, 10, 1, 0, 1.1); brt.wall(p, 10, 20, 0.9); brt.spark(c, 7, 0.3, STAR); awk.column(p, 6, 100, 0.6, HOT); mfx.shock(p, 74, 0.8, FIRE); mfx.shock(p, 46, 0.6, GOLD); mfx.blast(p, 30, GOLD); fx.big.impact(c, 24, 0.7, 0xffd08a);
    lava(ctx, p, 28, 7); fx.big.craterRocks(p, 18, 8, 15); fx.debris(p, 30, 1.4); fx.cracks(p, 2.4); awk.rocks(p, 20, 36, 1); awk.plates(p, 7, 0.8, 3); awk.billow(p, 14, 6, 26, 6, 1.6, SMOKE, 4); fx.big.smoke(p, 12, 6, 8);
    for (let i = 0; i < 2; i++) brt.halo(V(p.x, p.y + 2 + i * 3, p.z), 4, 14 + i * 5, 0.6, { tone: 0, dir: UP, thick: 0.22, wait: i * 0.1, rise: 10 });
    ctx.slam(V(p.x, 0, p.z), 11, 2.2); ctx.flash(0.9); ctx.shake(2.8); ctx.hitstop(0.15); ctx.impact(); ctx.slowmo(0.45, 0.4); ctx.say('slam', 1, 0.5); ctx.grade(2, 1, 50, { snap: true });
    for (const d of near(ctx, a, p, R)) { const v = toward(p, d.pos); ctx.hit(d, 30, true, a); sear(ctx, chest(d), v, 2.4, { stop: 0 }); fling(a, d, v.lengthSq() ? v : f, 44, 34, 2.4, ctx); }
  }
  if (t > TI + 0.3 && once('ungrade')) ctx.grade(2, 0, 4);
  const u = seg(t, TI, TE); A.copy(X); a.spinX = 0; a.yaw = m.yaw; a.override = blend(sink(1.1), REST, ease(seg(u, 0.35, 1)));
  if (u < 0.78) film(ctx, m, 'crater', at(lerp(22, 28, u), lerp(8, 12, u), 14 * sd), at(0, 2), 66); else { if (once('back')) ctx.hud(true); ctx.cine(null); }
  if (t < TE) return false;
  finish(a, m); return true;
}

// ---------- his finisher: Burnout ----------
// One step in and everything he has left goes into one punch. The vents roar, the furnace shows through his chest,
// and when the punch lands the whole world catches fire: the sky burns, a river of flame runs out past them, and
// they're gone over the horizon in it.
export function stepEmberFinish(m, a, dt, ctx, once) {
  const { fx, mfx, awk, brt, H } = ctx, t = m.t, A = a.pos, f = m.f, s = side(f), T = m.T, sd = m.side || 1, low = awk.low, T0 = 0.24, TW = 1.0, TB = 2.2, TE = 2.8;
  const at = (b, y, q = 0) => V(m.p0.x + f.x * b + s.x * q, m.g + y, m.p0.z + f.z * b + s.z * q);
  if (once('touch')) { ctx.hud(false); ctx.trailEnd(); T.f.flash(); ctx.hitstop(0.06); ctx.shake(0.4); ctx.say('heavy', 0.8, 1.1); shade(ctx, a, 0.3, FIRE, 0.7); }
  if (t < TW) {
    const k = out(seg(t, 0, T0)), u = seg(t, T0, TW); A.x = lerp(m.a0.x, m.p0.x - f.x * 3.2, k); A.z = lerp(m.a0.z, m.p0.z - f.z * 3.2, k); ctx.collide(A); A.y = ctx.ground(A.x, A.z);
    T.pos.copy(m.p0); T.override = rocked(0, 0.6 + 0.3 * u); a.override = blend(REST, load(1.15), ease(u)); ctx.dim(0.6 * u);
    if (t > T0 && once('pull')) { fx.glow(a.f.hand.R, TW - T0 + 0.1, 3.6); ctx.say('charge', 0.8, 1.2); ctx.slowmo(0.5, 0.55); brt.shell(V(A.x, A.y + 2.6, A.z), 2.6, TW - T0 + 0.1, 0, a.f.spin); }
    if (t > T0) { brt.core(V(A.x, A.y + 3, A.z).addScaledVector(f, 0.75), 0.9 + 0.5 * u, u, 1); if (tk(m, 'vt', low ? 0.06 : 0.03)) for (const v of vents(a)) awk.puff(v.x, v.y, v.z, -f.x * 8, 10, -f.z * 8, 0.6, 2.2, 0.35, FLAME, 1, 2); }
    film(ctx, m, 'over', at(-11.5, 5.6, 7 * sd), at(0.3, 3.2), lerp(48, 40, ease(u)), 0, -0.04 * sd); return false;
  }
  const p = chest(T, 2.8).addScaledVector(f, -1), p0 = V(A.x, A.y + H * 0.58, A.z).addScaledVector(f, 2);
  if (once('hit')) {
    ctx.trail(a, 'armR', 2.4, GOLD); ctx.hit(T, FIN_DMG, true, a); fling(a, T, f, 120, 20, 2.6, ctx);
    ctx.impact(); ctx.grade(2, 1, 60, { snap: true }); sear(ctx, p, f, 3.4); boom(ctx, p, 1.6); brt.wall(V(A.x, A.y, A.z), 7, 14, 0.8); mfx.slash(p, m.yaw, 12, 0.05, 0.4, GOLD); awk.star(p, 9, 0.35, HOT);
    mfx.shock(V(A.x, A.y, A.z).addScaledVector(f, 3), 26, 0.5, GOLD); fx.big.dust(A, 10, 3, 14, 3.4); lava(ctx, A, 14, 5); ctx.shake(1.6); ctx.hitstop(0.14); ctx.flash(0.5); ctx.say('heavy', 1, 0.7); ctx.say('slam', 1, 0.6); ctx.dim(0);
  }
  if (t < TB) {                                // the sky on fire, a river of flame after them
    const u = seg(t, TW, TB), len = 70 * out(c01(u * 3)), tip = p0.clone().addScaledVector(f, len);
    ctx.back(1, V(A.x, A.y + 4, A.z), 120);
    brt.tunnel(p0, tip, lerp(3, 6, out(c01(u * 2))), 1 - seg(u, 0.8, 1), 0, 0.42, 1.2);
    if (tk(m, 'rn', low ? 0.06 : 0.025)) { const w = rnd(0, TAU), r = rnd(4, 30); awk.puff(A.x + Math.cos(w) * r, A.y + rnd(8, 16), A.z + Math.sin(w) * r, rnd(-2, 2), -rnd(8, 14), rnd(-2, 2), 0.5, 1.4, 0.9, FLAME, 1, 0); }
    if (tk(m, 'bm', 0.3) && m._bm % 2) boom(ctx, p0.clone().addScaledVector(f, rnd(10, len)), 1.2);
    a.override = punch(1.05);
    if (u < 0.45) film(ctx, m, 'side', at(lerp(2, 6, u), 4.6, 13 * sd), V(T.pos.x, Math.max(m.g + 3, T.pos.y + 2), T.pos.z), 62);
    else film(ctx, m, 'gone', V(A.x - f.x * 6 + s.x * 2 * sd, A.y + 4.6, A.z - f.z * 6 + s.z * 2 * sd), V(A.x + f.x * 40, A.y + 6, A.z + f.z * 40), 58);
    return false;
  }
  if (once('clear')) ctx.grade(2, 0, 5);
  if (t > TB + 0.3 && once('end')) ctx.trailEnd();
  a.override = blend(punch(1.05), REST, ease(seg(t, TB, TE - 0.1)));
  if (once('back')) ctx.hud(true); ctx.cine(null);
  if (t < TE) return false;
  finish(a, m); a.pos.y = ctx.ground(a.pos.x, a.pos.z); return true;
}

// someone else's game cancelled one of his moves half way: don't leave the cannon hanging off nothing
export function dropEmber(m, a) { if (m && m.kind === 'arm' && a && a.f.cannon) a.f.cannon.g.visible = false; }

export const EMBER_STEP = { blast: stepBlast, pillar: stepPillar, jet: stepJet, cannon: stepCannon, ignite: stepIgnite, arm: stepArm, sun: stepSun, flare: stepFlare, meteor: stepMeteor };
