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
  { kind: 'arm', name: 'Furnace Arm', cd: 12, miss: 12, range: 90, free: true, full: true },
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
// His arms are the rockets. He drops into a crouch with both hands pointed at the floor, fire blasts out of them
// and lifts him off the ground; then he swings them back and flies at whoever he's looking at with two jets of fire
// coming out of his hands behind him, and comes down on them knee first. Fire and a little crater where he lands.
// arms straight down at his sides, hands open to the floor: the jets lifting him
const lift = (k = 1) => (P) => { P.bob = -0.3 * k; P.torso.x = 0.1 * k; P.head.x = 0.15 * k; P.armL.x = P.armR.x = 0.25 * k; P.armL.z = 0.35 * k; P.armR.z = -0.35 * k; P.armL.b = P.armR.b = 0.05; P.legL.x = -0.5 * k; P.legR.x = 0.2 * k; P.legL.b = 0.9 * k; P.legR.b = 0.5 * k; };
function stepJet(m, a, dt, ctx, once) {
  const { fx, mfx, awk, brt, H } = ctx, t = m.t, A = a.pos, f = m.f, s = side(f), low = awk.low, TC = 0.2, TL = 0.48, TD = 1.0, TE = 1.45, L = 28, UPH = 4.5;
  const X = m.X || (m.X = (() => { const p = spot(m, ctx, L + 2, L * 0.8), d = Math.hypot(p.x - m.a0.x, p.z - m.a0.z), q = m.a0.clone().addScaledVector(f, Math.min(L, Math.max(6, d - 1.6))); ctx.collide(q); q.y = ctx.ground(q.x, q.z); return q; })());
  if (!m.got) m.got = new Set();
  a.yaw = m.yaw; a.spinX = 0; a.f.gloveHot = t < TD ? 1 : 0.6;
  // fire out of both hands, along dir. k = how strong
  const jets = (dir, k, iv) => { if (!tk(m, 'jt', low ? iv * 2 : iv)) return; for (const h of [handL(a), hand(a)]) { awk.streak(h.clone().addScaledVector(dir, 1 + 1.2 * k), dir, rnd(2.4, 4) * k, 0.45 * k, 0.12, m._jt % 2 ? GOLD : HOT); awk.puff(h.x + dir.x * 0.6, h.y + dir.y * 0.6, h.z + dir.z * 0.6, dir.x * 18, dir.y * 18, dir.z * 18, 0.3, 0.9 * k, 0.22, FLAME, 1, 2); if (m._jt % 3 === 0) brt.spark(h.clone().addScaledVector(dir, 0.3), rnd(0.7, 1.1) * k, 0.07, STAR, { kind: 2 }); } };
  if (t < TC) {                                // down into a crouch, hands to the floor, fire starting to come out
    A.copy(m.a0); A.y = ctx.ground(A.x, A.z); a.override = blend(REST, sink(0.7), ease(t / TC));
    if (once('in')) { ctx.say('charge', 0.7, 1.5); fx.big.dust(A, 6, 1.6, 8, 2.4); }
    jets(DOWN, 0.6, 0.04); return false;
  }
  if (t < TL) {                                // the jets lift him off the floor
    const u = seg(t, TC, TL); A.x = lerp(m.a0.x, X.x, 0.12 * u * u); A.z = lerp(m.a0.z, X.z, 0.12 * u * u); A.y = ctx.ground(m.a0.x, m.a0.z) + UPH * out(u);
    a.override = blend(sink(0.7), lift(1), ease(c01(u * 2.5)));
    if (once('go')) { ctx.say('dash', 1, 0.75); brt.spark(V(m.a0.x, m.a0.y + 0.3, m.a0.z), 2.2, 0.12, STAR, { kind: 2 }); fx.big.dust(m.a0, 8, 2, 10, 3); mfx.shock(m.a0, 12, 0.35, GOLD); fx.cracks(m.a0, 0.6); }
    jets(DOWN, 1, 0.022);
    if (tk(m, 'gd', low ? 0.08 : 0.04)) scorch(ctx, V(A.x, 0, A.z).addScaledVector(s, rnd(-0.8, 0.8)), UP);
    return false;
  }
  if (t < TD) {                                // flying at them, hands back, two jets of fire behind him; then the knee
    const u = seg(t, TL, TD), k = ease(u); A.x = lerp(m.a0.x + (X.x - m.a0.x) * 0.12, X.x, k); A.z = lerp(m.a0.z + (X.z - m.a0.z) * 0.12, X.z, k); ctx.collide(A);
    A.y = lerp(ctx.ground(m.a0.x, m.a0.z) + UPH, ctx.ground(A.x, A.z), u * u) + 1.2 * Math.sin(Math.PI * u) * (1 - u);
    a.override = u < 0.7 ? blend(lift(1), rocket(1), ease(c01(u * 4))) : blend(rocket(1), kneeUp(1), ease(seg(u, 0.7, 0.9)));
    if (once('fly')) { ctx.trail(a, 'legR', 1.2, FIRE); ctx.trail2(a, 'legL', 1, GOLD); ctx.say('dash', 1, 0.6); }
    const back = V(-f.x, -0.35, -f.z).normalize(); jets(back, 1.15, 0.02);
    if (tk(m, 'gh', 0.07)) shade(ctx, a, 0.22, FIRE, 0.55);
    for (const d of near(ctx, a, A, 3.4)) if (!m.got.has(d)) {
      m.got.add(d); const p = chest(d, 2.4).addScaledVector(f, -0.8); ctx.hit(d, 11, true, a); sear(ctx, p, f, 2.2); boom(ctx, p, 0.9);
      fling(a, d, V(f.x, 0, f.z), 50, 24, 1.8, ctx); ctx.impact(); ctx.hitstop(0.08);
    }
    return false;
  }
  if (once('land')) {                          // down: fire and a little crater
    ctx.trailEnd(); A.copy(X); A.y = ctx.ground(A.x, A.z); const p = V(A.x, A.y, A.z).addScaledVector(f, 1);
    boom(ctx, V(p.x, p.y + 1, p.z), 1.2, { up: 1.6 }); mfx.shock(p, 18, 0.4, GOLD); fx.cracks(p, 1); fx.big.dust(p, 10, 3, 12, 3); awk.rocks(p, 6, 14, 0.4); ctx.slam(V(p.x, 0, p.z), 4, 0.7); ctx.shake(0.7); ctx.say('slam', 0.9, 0.9);
    for (const d of near(ctx, a, p, 5)) if (!m.got.has(d)) { m.got.add(d); ctx.hit(d, 11, true, a); sear(ctx, chest(d), UP, 2, { stop: 0 }); fling(a, d, toward(p, d.pos), 30, 34, 1.8, ctx); }
  }
  A.copy(X); A.y = ctx.ground(A.x, A.z);
  a.override = blend(sink(0.9), REST, ease(seg(t, TD + 0.1, TE)));
  if (t < TD + 0.3 && tk(m, 'sm', 0.06)) for (const h of [handL(a), hand(a)]) awk.puff(h.x, h.y, h.z, 0, 4, 0, 0.3, 1.2, 0.6, SMOKE, 0.6, 3);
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

// ---------- the wall of fire ----------
// A curved wall of flame that rolls out from where he clapped across a whole side of the arena, and the floor it
// leaves behind: burning in patches, scorched black with glowing cracks. One of each, reused. The move sets how far
// it has gone (at); when the move stops setting it, it keeps going on its own clock and burns out.
const NOISE2 = 'float h1(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n1(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1.,0.)),f.x),mix(h1(i+vec2(0.,1.)),h1(i+1.),f.x),f.y);}float fb(vec2 p){return .55*n1(p)+.3*n1(p*2.1+7.)+.15*n1(p*4.3+3.);}';
const WALL_FS = 'varying vec3 vP;uniform float t,a,R,hw;' + NOISE2 + `void main(){float an=atan(vP.x,vP.z),e=hw>3.?0.:abs(an)/hw;if(e>1.)discard;float x=an*R/5.,y=vP.y;
float pr=(1.-e*e)*(.55+.45*fb(vec2(x*.5,t*.6))),tg=fb(vec2(x*1.5,y*2.4-t*3.4)),top=pr*(.6+.55*tg);if(y>top)discard;float k=y/max(top,.001);
vec3 c=k<.28?vec3(1.,.95,.72):k<.56?vec3(1.,.62,.13):k<.83?vec3(.95,.27,.04):vec3(.42,.06,.02);gl_FragColor=vec4(c,a);}`;
const BURN_FS = 'varying vec3 vP;varying vec2 vW;uniform float t,a,R,hw;' + NOISE2 + `void main(){float an=atan(vP.x,vP.z),e=hw>3.?0.:abs(an)/hw;if(e>1.)discard;float d=length(vP.xz),ed=1.-e*e*.3;if(d>ed||d*R<2.)discard;
float b=smoothstep(.3,.46,fb(vW*.08+vec2(0.,-t*.5))),cl=clamp(1.-(ed-d)*R/170.-max(0.,t-3.5)*.1,0.,1.),cr=smoothstep(.035,0.,abs(fb(vW*.3)-.5)),bd=smoothstep(ed-14./R,ed-2./R,d);
vec3 c=vec3(.12,.06,.04)+cr*vec3(1.,.35,.05)*.85;c=mix(c,mix(vec3(.85,.2,.03),vec3(1.,.6,.14),cl),b*(.55+.45*cl));c=mix(c,vec3(1.,.82,.38),bd*step(.5,fb(vW*.2+vec2(t,0.))+.2));
gl_FragColor=vec4(c,a*.9*smoothstep(1.,.9,e)*smoothstep(2.,5.,d*R));}`;
let WAVE = null;
function wavePool(ctx) {
  if (WAVE && WAVE.scene === ctx.fx.scene) return WAVE;
  const vert = 'varying vec3 vP;varying vec2 vW;void main(){vP=position;vW=(modelMatrix*vec4(position,1.)).xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
  const U = { t: { value: 0 }, a: { value: 0 }, R: { value: 1 }, hw: { value: 0.7 } }, U2 = { t: { value: 0 }, a: { value: 0 }, R: { value: 1 }, hw: { value: 0.7 } };
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 80, 1, true).translate(0, 0.5, 0), new THREE.ShaderMaterial({ uniforms: U, side: THREE.DoubleSide, transparent: true, depthWrite: false, vertexShader: vert, fragmentShader: WALL_FS }));
  const floor = new THREE.Mesh(new THREE.CircleGeometry(1, 80).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ uniforms: U2, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, vertexShader: vert, fragmentShader: BURN_FS }));
  for (const o of [wall, floor]) { o.visible = false; o.frustumCulled = false; ctx.fx.scene.add(o); } floor.renderOrder = 1;
  const W = WAVE = { scene: ctx.fx.scene, wall, floor, U, U2, e: 0, last: 0, on: false, L: 110, go: 2.4, d: 9, h: 58 };
  // where it is at time e after the clap
  W.set = (e) => {
    W.e = e; const k = out(Math.min(1, e / W.go)), R = 3 + W.L * k, fade = 1 - c01((e - W.go) / 0.6), H = W.h * (1 - 0.35 * k) * (0.4 + 0.6 * c01(e / 0.15));
    wall.visible = fade > 0; wall.scale.set(R, H, R); U.R.value = R; U.t.value = e; U.a.value = fade;
    floor.scale.set(R, 1, R); U2.R.value = R; U2.t.value = e; U2.a.value = c01((W.d - e) / 2) * c01(e / 0.1); floor.visible = e < W.d;
  };
  floor.onBeforeRender = () => { const now = performance.now(); if (now - W.last > 60) W.set(W.e + Math.min(0.05, (now - (W.tick || now)) / 1000)); W.tick = now; };
  return W;
}
// a wall of fire from p, facing dir, hw radians either side of it
// o.go = how long it takes to get all the way out, o.h = how tall
function fireWave(ctx, p, dir, hw, L, d, o = {}) { const W = wavePool(ctx), y = ctx.ground(p.x, p.z) + 0.05; W.L = L; W.d = d; W.go = o.go || 2.4; W.h = o.h || 58; W.last = performance.now(); for (const o of [W.wall, W.floor]) { o.position.set(p.x, y, p.z); o.rotation.y = Math.atan2(dir.x, dir.z); } W.U.hw.value = W.U2.hw.value = hw; W.set(0); return W; }
const waveAt = (W, e) => { W.last = performance.now(); W.set(e); };
// draw it once, invisibly, at the start of a move, so the first real one doesn't stall while the graphics card gets ready
function warmWave(ctx) { const W = wavePool(ctx); if (W.warm) return; W.warm = true; W.e = W.d + 1; W.last = 0; W.U.a.value = W.U2.a.value = 0; W.wall.scale.setScalar(0.01); W.floor.scale.set(0.01, 1, 0.01); W.wall.visible = W.floor.visible = true; W.wall.renderOrder = 0; }

// ---------- awakening: Overheat ----------
// Close on his gloves, fists up in front of his face, the seams starting to glow. Then he loses it: punching at
// nothing faster and faster, shaking, lightning coming off him, until the gloves catch fire. Black: the two gloves
// white-hot. He opens his arms wide and everything goes quiet. Then he claps, and a wall of fire as tall as the arena
// wall rolls out across the whole of that side of the square, burning everything it goes over. From high above:
// half the arena on fire. Last, over his shoulder: him standing there looking at it, gloves still burning.
const ZAP = [0xffffff, 0xbfe6ff, 0xfff1c8];
// one crooked line of lightning, made of short straight pieces
function zap(ctx, p, dir, n = 4, L = 1.1) {
  const q = p.clone(), d = dir.clone().normalize();
  for (let i = 0; i < n; i++) {
    const w = d.clone().add(V(rnd(-0.9, 0.9), rnd(-0.9, 0.9), rnd(-0.9, 0.9))).normalize(), l = L * rnd(0.6, 1.2);
    ctx.awk.streak(q.clone().addScaledVector(w, l / 2), w, l, 0.13, 0.13, ZAP[i % 3]); q.addScaledVector(w, l);
  }
}
// both fists up in front of his face
const guard = (k = 1, j = 0) => (P) => { P.bob = -0.45 * k; P.torso.x = 0.18 * k + j; P.head.x = 0.12 * k; P.armL.x = P.armR.x = -1.3 * k; P.armL.z = -0.28 * k; P.armR.z = 0.28 * k; P.armL.b = P.armR.b = 2 * k; P.legL.x = -0.55 * k; P.legR.x = 0.45 * k; P.legL.b = 0.6 * k; P.legR.b = 0.4 * k; P.legL.z = 0.15 * k; P.legR.z = -0.15 * k; };
// both hands slapped together out in front of him
const clap = (k = 1) => (P) => { P.bob = -0.9 * k; P.torso.x = 0.32 * k; P.head.x = -0.2 * k; P.armL.x = P.armR.x = -1.5 * k; P.armL.z = -0.42 * k; P.armR.z = 0.42 * k; P.armL.b = P.armR.b = 0.12; P.legL.x = -1 * k; P.legR.x = 0.85 * k; P.legL.b = 1 * k; P.legR.b = 0.35 * k; };
const handL = (a) => { const h = V(); a.f.hand.L.getWorldPosition(h); return h; };
function stepIgnite(m, a, dt, ctx, once) {
  if (m.t < 0.1) warmWave(ctx);
  const { fx, mfx, awk, brt } = ctx, t = m.t, A = a.pos, f = m.f, s = side(f), sd = m.side || 1, g = m.g, at = around(m, m.a0, g), low = awk.low;
  const T1 = 1.3, T2 = 3.0, T3 = 3.8, T4 = 4.35, T5 = 4.85, T6 = 6.8, T7 = 8.2, TE = 9.6, HW = 0.78, L = 112;
  A.copy(m.a0); a.yaw = m.yaw; a.spinX = 0;
  m.aura = t < T2 ? 1 : t < T4 ? 1.5 : t < T6 ? 2.4 : 1.2;
  if (once('in')) {
    ctx.hud(false); ctx.say('charge', 0.8, 0.5); fx.ring(A, 10, 0.5, FIRE);
    for (const d of near(ctx, a, A, 24)) { const v = toward(A, d.pos); fling(a, d, v, 38, 14, 1.4, ctx); }
  }
  const body = (y) => V(A.x, g + y, A.z), hands = () => [handL(a), hand(a)];
  const crackle = (iv, r) => { if (tk(m, 'zp', low ? iv * 2 : iv)) { const w = rnd(0, TAU), o = V(Math.cos(w), rnd(-0.3, 0.8), Math.sin(w)); zap(ctx, body(rnd(1, 4.4)).addScaledVector(o, 0.8), o, low ? 3 : 4 + (m._zp % 2), r); } };
  // fire coming off the gloves. k = how much
  const burn = (k, iv) => { if (tk(m, 'gf', low ? iv * 2 : iv)) for (const h of hands()) { awk.puff(h.x + rnd(-0.2, 0.2), h.y + 0.2, h.z + rnd(-0.2, 0.2), rnd(-0.6, 0.6), rnd(3, 6) * k, rnd(-0.6, 0.6), 0.25 * k, 0.8 * k, 0.3, FLAME, 1, 3); if (k > 0.8 && Math.random() < 0.4) brt.spark(h, rnd(0.7, 1.2) * k, 0.08, STAR, { kind: 2 }); } };
  // ---- the gloves ----
  if (t < T1) {
    const u = seg(t, 0, T1); a.override = blend(REST, guard(1, 0.015 * Math.sin(t * 50)), ease(c01(u * 2.2))); ctx.dim(0.35 * u); a.f.gloveHot = 0.15 + 0.4 * u * (0.7 + 0.3 * Math.sin(t * 9));
    if (tk(m, 'vs', 0.14)) for (const v of vents(a)) awk.puff(v.x, v.y, v.z, -f.x * 2, 4, -f.z * 2, 0.4, 1.4, 0.8, SMOKE, 0.55, 3);
    if (u > 0.5) burn(0.4, 0.1);
    film(ctx, m, 'gloves', at(lerp(6.2, 4.8, ease(u)), 3.3, 1.6 * sd), at(0.9, 3.7), lerp(46, 38, u), 0, 0.03 * sd); return false;
  }
  // ---- he loses it ----
  if (t < T2) {
    const u = seg(t, T1, T2), sp = lerp(0.11, 0.055, u), b = Math.floor((t - T1) / sp), q = ((t - T1) / sp) % 1, mad = u > 0.82;
    a.override = mad ? blend(jab(1, 0.4), roar(1, 0.04 * Math.sin(t * 70)), ease(seg(u, 0.82, 0.9))) : jab(b % 2 ? 1 : -1, Math.sin(Math.PI * q));
    a.f.gloveHot = 0.5 + 0.5 * u; ctx.dim(0.4); ctx.shake(0.12 + 0.25 * u); crackle(lerp(0.12, 0.05, u), 1.2); burn(0.5 + 0.7 * u, 0.04);
    if (!mad && once('p' + b)) { const h = b % 2 ? handL(a) : hand(a); awk.puff(h.x, h.y, h.z, f.x * 8, 1, f.z * 8, 0.4, 1 + 0.8 * u, 0.25, FLAME, 1, 2); ctx.say('swing', 0.35 + 0.3 * u, rnd(1.1, 1.5)); if (b % 3 === 0) mfx.slash(h.clone().addScaledVector(f, 1.5), m.yaw, rnd(2, 3), rnd(-0.8, 0.8), 0.12, b % 2 ? GOLD : FIRE); }
    if (once('scorch')) lava(ctx, A, 8, 9);
    if (mad && once('roar')) { ctx.say('heavy', 1, 0.5); ctx.say('charge', 1, 0.7); ctx.shake(0.9); brt.wall(A, 2.2, 8, 0.5); fx.big.dust(A, 8, 3, 12, 3); mfx.shock(A, 24, 0.5, HOT); for (const v of vents(a)) brt.spark(v, 3, 0.16, STAR, { kind: 2 }); fx.cracks(A, 1.2); }
    if (mad && tk(m, 'vj', low ? 0.05 : 0.025)) for (const v of vents(a)) { const d = V(-f.x * 0.45, 1, -f.z * 0.45).normalize(); awk.streak(v.clone().addScaledVector(d, rnd(0.8, 3)), d, rnd(5, 9), 0.7, 0.15, m._vj % 2 ? GOLD : HOT); }
    if (tk(m, 'em', low ? 0.1 : 0.05)) { const w = rnd(0, TAU), r = rnd(2, 8); awk.puff(A.x + Math.cos(w) * r, g + 0.3, A.z + Math.sin(w) * r, 0, rnd(4, 9), 0, 0.3, 1, 0.7, FLAME, 1, 2); }
    const w = m.yaw + sd * (1 - 1.9 * ease(u)), r = lerp(8.5, 6.5, u);
    film(ctx, m, 'mad', V(A.x + Math.sin(w) * r, g + lerp(2.2, 3, u), A.z + Math.cos(w) * r), at(0, 3.3), lerp(58, 52, u), 0, 0.06 * Math.sin(t * 23) * u); return false;
  }
  // ---- black: the two gloves white-hot, his arms opening ----
  if (t < T3) {
    const u = seg(t, T2, T3); a.override = blend(roar(1), wide(1.1), ease(u)); a.f.gloveHot = 1; burn(1.2, 0.025);
    if (once('hot')) { ctx.say('charge', 1, 1.1); ctx.shake(0.4); for (const h of hands()) brt.spark(h, 2.4, 0.16, STAR, { kind: 2 }); }
    ctx.back(3, body(3.6), 8);
    if (tk(m, 'cz', low ? 0.14 : 0.07)) { const h = m._cz % 2 ? handL(a) : hand(a), d = V(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)); zap(ctx, h.clone().addScaledVector(d.normalize(), 0.4), d, 3, 0.6); }
    film(ctx, m, 'hot', at(lerp(6.5, 7.8, u), 3.7, 0.4 * sd), at(0, 3.7), 56, 0, 0); return false;
  }
  // ---- everything goes quiet ----
  if (t < T4) {
    const u = seg(t, T3, T4); a.override = wide(1.15 + 0.05 * u); a.f.gloveHot = 1; ctx.dim(0.6); burn(1, 0.04);
    if (once('hush')) ctx.say('land', 1, 0.45);
    film(ctx, m, 'hush', at(lerp(7.5, 6.8, u), 0.7, 3.2 * sd), at(0, 3.6), 54, 0, -0.04 * sd); return false;
  }
  // ---- the clap ----
  const [hL, hR] = hands(), mid = hL.add(hR).multiplyScalar(0.5), O = at(2.2);
  if (once('clap')) {
    ctx.awake(); m.W = fireWave(ctx, O, f, HW, L, 11); m.got = new Set();
    ctx.impact(); ctx.flash(1); ctx.hitstop(0.16); ctx.shake(2.4); ctx.slowmo(0.55, 0.3); ctx.grade(14, 1, 60, { snap: true }); ctx.dim(0);
    awk.star(mid, 14, 0.35, HOT); brt.spark(mid, 4, 0.22, STAR); mfx.shock(A, 46, 0.7, GOLD); mfx.shock(O, 80, 1, FIRE); mfx.blast(O, 30, GOLD);
    lava(ctx, A, 12, 10); fx.cracks(A, 1.8); fx.big.dust(A, 12, 4, 20, 5); awk.rocks(O, 10, 24, 0.6); ctx.slam(V(O.x, 0, O.z), 10, 1.6, true);
    ctx.say('slam', 1, 0.5); ctx.say('heavy', 1, 0.6); ctx.say('dash', 1, 0.5);
    for (const d of near(ctx, a, A, 12)) { const v = toward(A, d.pos); fling(a, d, v, 46, 18, 1.6, ctx); }
  }
  if (t > T4 + 0.2 && once('fire')) ctx.grade(2, 1, 30, { snap: true });
  if (t > T7 && once('ungrade')) ctx.grade(2, 0, 2.5);
  // the wall going out, and everyone it runs over
  const e = t - T4, W = m.W; if (W) waveAt(W, e);
  const k = out(Math.min(1, e / W.go)), R = 3 + L * k;
  if (e < W.go + 0.2) {
    for (const d of ctx.others) if (d !== a && !m.got.has(d) && open(d, null)) { const v = V(d.pos.x - O.x, 0, d.pos.z - O.z), r = v.length(); if (r < R && r > 0.5 && Math.abs(Math.atan2(v.x * s.x + v.z * s.z, v.x * f.x + v.z * f.z)) < HW) { m.got.add(d); ctx.hit(d, 12, true, a); sear(ctx, chest(d), f, 2, { stop: 0 }); fling(a, d, v.divideScalar(r), 60, 30, 2, ctx); } }
    if (tk(m, 'wf', low ? 0.06 : 0.03)) for (let i = 0; i < (low ? 3 : 6); i++) { const w = rnd(-HW, HW) * 0.95, dir = V(f.x * Math.cos(w) + s.x * Math.sin(w), 0, f.z * Math.cos(w) + s.z * Math.sin(w)), q = O.clone().addScaledVector(dir, R - rnd(0, 4)); awk.puff(q.x, g + rnd(1, 6), q.z, dir.x * 10, rnd(8, 18), dir.z * 10, rnd(2, 3), rnd(6, 11), rnd(0.5, 0.8), FLAME, 1, 4); }
    if (tk(m, 'ws', low ? 0.16 : 0.08)) { const w = rnd(-HW, HW) * 0.9, dir = V(f.x * Math.cos(w) + s.x * Math.sin(w), 0, f.z * Math.cos(w) + s.z * Math.sin(w)), q = O.clone().addScaledVector(dir, Math.max(4, R - rnd(6, 14))); awk.puff(q.x, g + 8, q.z, 0, rnd(10, 16), 0, 4, 14, 1.6, SMOKE, 0.75, 6); }
    if (tk(m, 'wb', 0.22) && R > 12) { const w = rnd(-HW, HW) * 0.8, dir = V(f.x * Math.cos(w) + s.x * Math.sin(w), 0, f.z * Math.cos(w) + s.z * Math.sin(w)); boom(ctx, O.clone().addScaledVector(dir, R - 3).setY(g + 2), 1.6, { up: 2 }); }
  } else if (t < T7 && tk(m, 'lf', low ? 0.12 : 0.06)) {   // fires still going here and there across the floor
    const w = rnd(-HW, HW) * 0.9, dir = V(f.x * Math.cos(w) + s.x * Math.sin(w), 0, f.z * Math.cos(w) + s.z * Math.sin(w)), q = O.clone().addScaledVector(dir, rnd(8, L)); awk.puff(q.x, g + 1, q.z, 0, rnd(6, 12), 0, 1.5, rnd(4, 7), 0.9, m._lf % 3 ? FLAME : SMOKE, 0.9, 4);
  }
  a.f.gloveHot = t < T7 ? 1 : 0.7; if (t < TE - 0.4) { burn(t < T6 ? 1 : 0.7, 0.05); crackle(0.12, 1.2); }
  a.override = t < T6 ? clap(1) : blend(clap(1), roar(0.6), ease(seg(t, T6, T7)));
  if (t < T5) {                                // the hands, side on, as they meet
    film(ctx, m, 'clap', at(2.2, 3.7, 5.8 * sd), at(2.2, 3.5), 48, 0, 0.03 * sd);
  } else if (t < T6) {                         // from behind and above him, the wall rolling away
    const u = seg(t, T5, T6), b = Math.max(-4, R - 30); film(ctx, m, 'wave', at(b, lerp(4, 9, u), 4 * sd), at(R + 6, 13), 70, 0.35, 0.03 * sd);
  } else if (t < T7) {                         // from high up: that whole side of the square on fire
    const u = seg(t, T6, T7); film(ctx, m, 'above', at(lerp(-30, -24, u), lerp(42, 48, u), 10 * sd), at(lerp(40, 46, u), 0), 64, 0, 0.05 * sd);
  } else if (t < TE - 0.15) {                  // over his shoulder, looking at what he did
    const u = seg(t, T7, TE); film(ctx, m, 'look', at(lerp(-6.5, -5.5, u), lerp(2.2, 2.8, u), 3.6 * sd), at(14, lerp(3.6, 4.4, u)), 56, 0, -0.03 * sd);
    if (tk(m, 'st', 0.06)) for (const v of vents(a)) { const d = V(-f.x * 0.45, 1, -f.z * 0.45).normalize(); awk.streak(v.clone().addScaledVector(d, rnd(0.8, 2.4)), d, rnd(3, 5), 0.5, 0.14, m._st % 2 ? GOLD : HOT); }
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
// everyone the wall of fire has reached by now (R from O), each once
function waveHits(ctx, m, a, O, R, dmg, skip, cone = null) {
  if (!m.got) m.got = new Set();
  for (const d of ctx.others) {
    if (d === a || d === skip || m.got.has(d) || !open(d, null)) continue;
    const v = V(d.pos.x - O.x, 0, d.pos.z - O.z), r = v.length(); if (r > R || Math.abs(d.pos.y - O.y) > 12) continue;
    if (cone && Math.abs(Math.atan2(v.x * cone.s.x + v.z * cone.s.z, v.x * cone.f.x + v.z * cone.f.z)) > cone.hw) continue;
    m.got.add(d); const w = r > 0.5 ? v.divideScalar(r) : m.f.clone(); ctx.hit(d, dmg, true, a); sear(ctx, chest(d), w, 2.2, { stop: 0 }); fling(a, d, w, 58, 30, 2.2, ctx);
  }
}
function stepArm(m, a, dt, ctx, once) {
  if (m.t < 0.1) warmWave(ctx);
  const { fx, mfx, awk, brt, H } = ctx, t = m.t, A = a.pos, f = m.f, s = side(f), sd = m.side || 1, g = m.g, low = awk.low;
  const T0 = 0.5, T1 = 1.55, T2 = 2.7, TX = T1 + 0.5, TE = 3.5, L = 100;
  const C = cannon(ctx, a), at = around(m, m.a0, g);
  if (!m.got) m.got = new Set();
  if (once('in')) { ctx.hud(false); C.g.visible = true; ctx.say('charge', 1, 0.7); }
  const kick = t > T1 ? Math.max(0, 1 - (t - T1) / 0.45) : 0, back = 5 * out(c01((t - T1) / 0.5));
  A.copy(m.a0).addScaledVector(f, -back); ctx.collide(A); A.y = ctx.ground(A.x, A.z); a.yaw = m.yaw; a.f.gloveHot = 1;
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
  if (t < T1) {                                // drinking light in through the muzzle; the floor cracking under him, lightning off the barrel
    const u = seg(t, T0, T1);
    if (once('drink')) { ctx.say('charge', 1, 1.1); lava(ctx, A, 7, 5); fx.cracks(A, 1); }
    if (tk(m, 'in', low ? 0.04 : 0.018)) { const w = V(rnd(-1, 1), rnd(-0.7, 1), rnd(-1, 1)).addScaledVector(f, 0.6).normalize(); awk.streak(muzzle.clone().addScaledVector(w, rnd(5, 9)), w.clone().negate(), rnd(3, 6), 0.25, 0.14, m._in % 3 ? GOLD : HOT); }
    if (tk(m, 'mz', 0.06)) brt.spark(muzzle, 0.8 + 1.6 * u, 0.1, STAR, { kind: 2 });
    if (tk(m, 'zc', low ? 0.14 : 0.07)) zap(ctx, C.g.position.clone().addScaledVector(f, rnd(0, 4)), V(rnd(-1, 1), rnd(-0.3, 1), rnd(-1, 1)), 3, 0.9);
    if (tk(m, 'hl', 0.2)) brt.halo(muzzle.clone().addScaledVector(f, 1), 3.5, 1.2, 0.25, { tone: 0, dir: f, thick: 0.4, spin: 3 });
    ctx.dim(0.45 * u); ctx.shake(0.08 + 0.3 * u);
    film(ctx, m, 'over', V(A.x, g, A.z).addScaledVector(f, -lerp(5, 3.5, ease(u))).addScaledVector(s, 7.5 * sd).add(V(0, 4.2, 0)), muzzle.clone().addScaledVector(f, 6).add(V(0, -0.4, 0)), lerp(54, 42, ease(u)), 0, 0.04 * sd); return false;
  }
  const len = L * out(seg(t, T1, T1 + 0.3)), tip = muzzle.clone().addScaledVector(f, len);
  if (once('fire')) {                          // it fires: black and fire for a moment, and he's shoved back
    ctx.say('dash', 1, 0.45); ctx.say('slam', 1, 0.7); ctx.say('heavy', 1, 0.6); ctx.shake(2); ctx.flash(0.7); ctx.hitstop(0.12); ctx.impact(); ctx.dim(0); ctx.grade(14, 1, 60, { snap: true }); ctx.slowmo(0.3, 0.4);
    boom(ctx, muzzle, 1.6); mfx.shock(A, 30, 0.5, GOLD); fx.big.dust(A, 14, 4, 18, 4); fx.cracks(A, 1.2); awk.star(muzzle, 14, 0.3, HOT);
    m.W = fireWave(ctx, V(A.x, g, A.z).addScaledVector(f, 3), f, 0.07, L, 7, { go: 0.45, h: 16 });
    for (let i = 0; i < 6; i++) mfx.spin.wave(muzzle.clone().addScaledVector(f, 3 + i * 12), f, 2, 10 - i, 0.4, i % 2 ? GOLD : HOT, { wait: i * 0.04, thick: 0.26 });
  }
  if (t > T1 + 0.12 && once('regrade')) ctx.grade(2, 1, 30, { snap: true });
  if (m.W) waveAt(m.W, t - T1);
  if (t < T2) {
    const u = seg(t, T1, T2), fade = 1 - seg(u, 0.8, 1);
    brt.tunnel(muzzle, tip, lerp(3.6, 6.5, out(c01(u * 3))), fade, 0, 0.4, 1.6); brt.comet(tip, f, 5, 1.4, 1 - seg(u, 0.5, 1));
    if (t < T1 + 0.5) { const b = V(A.x, g, A.z).addScaledVector(f, -1.2); if (tk(m, 'sk', 0.03)) { fx.big.dust(b, 2, 1, 6, 2); brt.spark(b.clone().add(V(0, 0.4, 0)), rnd(0.8, 1.4), 0.08, STAR, { kind: 2 }); } }
    if (tk(m, 'sm', low ? 0.06 : 0.03)) { const q = muzzle.clone().addScaledVector(f, rnd(3, len)); awk.puff(q.x + rnd(-3, 3), q.y + rnd(-1, 3), q.z + rnd(-3, 3), f.x * 14, rnd(3, 7), f.z * 14, 2, 5, 0.7, Math.random() > 0.4 ? FLAME : SMOKE, 0.7, 3); }
    for (const d of inLine(ctx, a, V(A.x, A.y, A.z), f, len + 2, 7)) if (!m.got.has(d)) { m.got.add(d); ctx.hit(d, 28, true, a); sear(ctx, chest(d), f, 3, { stop: 0 }); fling(a, d, f, 90, 22, 2.4, ctx); }
    if (len >= L - 0.5 && once('end')) {       // where it ends: the biggest explosion yet
      const E = V(tip.x, ctx.ground(tip.x, tip.z), tip.z), c = V(E.x, E.y + 5, E.z); m.E = E;
      brt.ball(c, 16, 1.3, 0, 1.6); brt.wall(E, 16, 34, 1.2); brt.pillar(E, 6, 140, 1.4, 0xff8a30); awk.column(E, 8, 170, 1.1, HOT); awk.dome(c, 26, 0.8, GOLD); brt.spark(c, 12, 0.3, STAR);
      mfx.shock(E, 110, 1.1, FIRE); mfx.shock(E, 70, 0.8, HOT); mfx.blast(E, 34, GOLD); lava(ctx, E, 24, 6); fx.big.craterRocks(E, 16, 7, 14); awk.rocks(E, 18, 40, 1); awk.billow(V(E.x, E.y + 10, E.z), 16, 9, 26, 10, 2.4, SMOKE, 9);
      brt.clouds(V(E.x, E.y + 120, E.z), 150, 4); ctx.slam(V(E.x, 0, E.z), 12, 2, true); ctx.shake(1.8); ctx.say('slam', 1, 0.45);
      for (const d of near(ctx, a, E, 24)) if (!m.got.has(d)) { m.got.add(d); const v = toward(E, d.pos); ctx.hit(d, 20, true, a); fling(a, d, v.lengthSq() ? v : f, 60, 40, 2.4, ctx); }
    }
    if (t < TX) film(ctx, m, 'side', at(lerp(10, 34, out(u * 2)), 7, 26 * sd), at(lerp(18, 50, out(u * 2)), 3), 70, 0, 0);
    else { const E = m.E || tip; film(ctx, m, 'end', V(E.x - f.x * 42 + s.x * 30 * sd, E.y + 14, E.z - f.z * 42 + s.z * 30 * sd), V(E.x, E.y + lerp(10, 24, seg(t, TX, T2)), E.z), 60, 0, 0.03 * sd); }
    return false;
  }
  if (once('vent')) { ctx.say('swing', 0.7, 0.6); ctx.grade(2, 0, 4); for (let i = 0; i < 6; i++) awk.puff(muzzle.x, muzzle.y, muzzle.z, f.x * 5 + rnd(-2, 2), rnd(3, 6), f.z * 5 + rnd(-2, 2), 1, 3, 1, SMOKE, 0.7, 3); }
  if (t < TE - 0.2) film(ctx, m, 'after', V(A.x - f.x * 4 + s.x * 10 * sd, A.y + 4.6, A.z - f.z * 4 + s.z * 10 * sd), V(A.x + f.x * 3, A.y + 3, A.z + f.z * 3), 60, 0.2);
  else { if (once('back')) { ctx.hud(true); C.g.visible = false; } ctx.cine(null); }
  if (t < TE) return false;
  C.g.visible = false; finish(a, m); return true;
}

// ---------- awakened 2: Sun Drop ----------
// A swoop of gold fire and he has them. Straight up, high over the arena, where the fire round them swells into a
// small sun against a burning sky. Then down, head first, into the floor. Everything black for a moment but the
// fire, then a ring of fire as tall as a house rolls out across the square and the crater throws up geysers of fire.
function stepSun(m, a, dt, ctx, once) {
  if (m.t < 0.1) warmWave(ctx);
  const { fx, mfx, awk, brt, H } = ctx, t = m.t, A = a.pos, f = m.f, s = side(f), T = m.T, sd = m.side || 1, low = awk.low;
  const T0 = 0.2, TU = 0.95, TS = 1.45, TD = 1.75, TE = 3.9, TOP = 30;
  if (!T) {                                    // nobody there: one swoop of gold fire at the air
    if (once('in')) { brt.arc(V(A.x, A.y + 3, A.z).addScaledVector(f, 3), 5, 0.35, m.yaw + Math.PI / 2, Math.PI / 2 * sd, 0); ctx.say('swingBig', 0.8, 1); }
    a.override = blend(REST, carry(0.6), Math.sin(Math.PI * c01(t / 0.5))); if (t < 0.5) return false; finish(a, m); return true;
  }
  const X = m.p0, g = m.g, at = around(m, X, ctx.ground(X.x, X.z)); a.f.gloveHot = 1;
  if (once('in')) { ctx.hud(false); shade(ctx, a, 0.3, GOLD, 0.7); }
  if (t < T0) {                                // in, and the swoop of gold
    const k = out(t / T0); A.x = lerp(m.a0.x, X.x - f.x * 2.4, k); A.z = lerp(m.a0.z, X.z - f.z * 2.4, k); ctx.collide(A); A.y = ctx.ground(A.x, A.z);
    a.override = blend(REST, carry(0.7), k); T.override = rocked(0, 0.5);
    if (once('swoop')) { brt.arc(chest(T, 2.4), 4.5, 0.35, m.yaw + Math.PI / 2, -Math.PI / 2 * sd, 0); ctx.say('swingBig', 0.9, 1.1); brt.spark(chest(T), 2.2, 0.14, STAR); }
    film(ctx, m, 'grab', at(-1, 3.2, 8 * sd), at(-1.2, 3), 56); return false;
  }
  const G = ctx.ground(X.x, X.z);
  if (t < TS) {                                // up, high, with them held over his head; the fire round them swelling into a sun
    const u = seg(t, T0, TU), k = out(u), top = t > TU; A.set(X.x - f.x * 0.6, G + TOP * k + (top ? 0.6 * Math.sin((t - TU) * 8) : 0), X.z - f.z * 0.6); a.override = carry(1, 0.05 * Math.sin(t * 20)); a.yaw = m.yaw; a.spinX = 0;
    T.pos.set(A.x, A.y + H + 0.4, A.z); T.spinX = -Math.PI / 2; T.override = limp;
    if (once('jump')) { boom(ctx, V(X.x, G + 0.8, X.z), 1.3, { up: 2 }); mfx.shock(V(X.x, G, X.z), 24, 0.45, GOLD); fx.cracks(V(X.x, G, X.z), 1.1); awk.rocks(V(X.x, G, X.z), 8, 20, 0.5); ctx.trail(a, 'legR', 1.2, FIRE); ctx.say('dash', 1, 0.8); }
    if (!top) {
      if (tk(m, 'up', low ? 0.05 : 0.025)) { awk.streak(V(A.x + rnd(-1.5, 1.5), A.y - 1, A.z + rnd(-1.5, 1.5)), DOWN, rnd(6, 11), 0.5, 0.2, m._up % 2 ? GOLD : FIRE); scorch(ctx, V(A.x, 0, A.z), UP); }
      film(ctx, m, 'rise', at(-8, 1.2, 11 * sd), V(A.x, A.y + 3, A.z), lerp(60, 72, u)); return false;
    }
    const v = seg(t, TU, TS), c = chest(T, 1);
    if (once('sun')) { ctx.trailEnd(); ctx.say('charge', 1, 0.7); ctx.grade(2, 1, 40, { snap: true }); ctx.slowmo(0.35, 0.55); }
    ctx.back(1, c, 90); brt.core(c, lerp(1, 3.4, out(v)), v, 1);
    if (tk(m, 'sh', 0.12)) brt.halo(c, 3 + 3 * v, 6 + 4 * v, 0.3, { tone: 0, tilt: rnd(0, 1.2), thick: 0.3, spin: 3 });
    if (tk(m, 'sf', low ? 0.06 : 0.03)) { const w = V(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).normalize(); awk.streak(c.clone().addScaledVector(w, rnd(5, 9)), w.clone().negate(), rnd(3, 5), 0.3, 0.14, m._sf % 2 ? GOLD : HOT); }
    film(ctx, m, 'sky', V(A.x + s.x * 12 * sd - f.x * 4, A.y + 1.5, A.z + s.z * 12 * sd - f.z * 4), V(A.x, A.y + 2.4, A.z), lerp(58, 50, v), 0, 0.06 * sd); return false;
  }
  const P = V(X.x + f.x * 1.2, G, X.z + f.z * 1.2);
  if (t < TD) {                                // turned over and driving them down into the floor, a falling sun
    const u = seg(t, TS, TD), k = u * u; A.set(lerp(X.x - f.x * 0.6, P.x - f.x * 0.4, u), G + TOP * (1 - k) + H * 0.9, lerp(X.z - f.z * 0.6, P.z - f.z * 0.4, u)); a.spinX = Math.PI * 0.95; a.override = plunge(0.15 * Math.sin(t * 40));
    T.pos.set(lerp(A.x, P.x, 0.6), Math.max(G, A.y - H * 1.1), lerp(A.z, P.z, 0.6)); T.spinX = Math.PI * 0.9; T.override = limp;
    if (once('dive')) { ctx.say('dash', 1, 0.6); ctx.trail(a, 'armR', 1.6, GOLD); ctx.grade(2, 0, 8); }
    brt.meteor(chest(T, 0.6), DOWN, 3.4, 12, 1); brt.comet(chest(T, 1), DOWN, 3.2, 1.6, 1);
    if (tk(m, 'dv', 0.025)) awk.streak(V(T.pos.x + rnd(-1.5, 1.5), T.pos.y + 6, T.pos.z + rnd(-1.5, 1.5)), UP, 12, 0.5, 0.16, m._dv % 2 ? WHITE : GOLD);
    film(ctx, m, 'dive', at(-2, 2.2, 18 * sd), V(T.pos.x, Math.max(G + 3, T.pos.y), T.pos.z), 66); return false;
  }
  if (once('boom')) {                          // it goes off like a small sun
    ctx.trailEnd(); A.set(P.x - f.x * 2.2, G, P.z - f.z * 2.2); a.spinX = 0; T.pos.copy(P); T.spinX = 0;
    const c = V(P.x, G + 2.5, P.z); brt.ball(c, 11, 1, 0, 0.85); brt.spark(c, 10, 0.3, STAR, { kind: 1 }); brt.wall(P, 10, 16, 0.8); awk.column(P, 4, 90, 0.5, HOT);
    mfx.blast(P, 32, GOLD); mfx.shock(P, 90, 1, FIRE); mfx.shock(P, 50, 0.7, HOT); fx.big.impact(c, 26, 0.6, 0xffd08a); lava(ctx, P, 26, 7); fx.big.craterRocks(P, 18, 7, 14); fx.debris(P, 26, 1.4); fx.cracks(P, 2.4);
    awk.rocks(P, 22, 40, 1); awk.plates(P, 7, 0.8, 3); awk.billow(P, 12, 6, 24, 6, 1.6, SMOKE, 4); fx.big.smoke(P, 10, 6, 8);
    m.W = fireWave(ctx, P, f, 4, 48, 7, { go: 1.3, h: 22 }); m.got = new Set([T]);
    ctx.grade(14, 1, 60, { snap: true }); ctx.slam(V(P.x, 0, P.z), 12, 2.2, true); ctx.flash(0.7); ctx.shake(2.6); ctx.hitstop(0.15); ctx.impact(); ctx.slowmo(0.5, 0.35); ctx.say('slam', 1, 0.5); ctx.say('heavy', 1, 0.55);
    ctx.hit(T, 30, true, a); fling(a, T, f, 30, 30, 2.4, ctx);
  }
  if (t > TD + 0.22 && once('ungrade')) ctx.grade(2, 1, 20, { snap: true });
  if (t > TE - 0.7 && once('clear')) ctx.grade(2, 0, 4);
  const e = t - TD; if (m.W) { waveAt(m.W, e); if (e < 1.4) waveHits(ctx, m, a, P, 3 + 48 * out(Math.min(1, e / 1.3)), 14, T); }
  // geysers of fire going up round the crater, one after another
  for (let i = 0; i < 4; i++) if (e > 0.35 + i * 0.22 && once('gy' + i)) { const w = m.yaw + sd * (i * 1.7 + 0.6), q = V(P.x + Math.sin(w) * 11, G, P.z + Math.cos(w) * 11); brt.pillar(q, 2.2, 60, 0.8, 0xff8a30); boom(ctx, V(q.x, G + 1, q.z), 1, { up: 2.2 }); ctx.shake(0.6); }
  const u = seg(t, TD, TE); a.override = blend(sink(1.1), roar(0.8), ease(seg(u, 0.3, 0.6)));
  if (u < 0.17) film(ctx, m, 'crater', V(P.x - f.x * lerp(10, 14, u * 6) + s.x * 8 * sd, G + lerp(26, 34, u * 6), P.z - f.z * lerp(10, 14, u * 6) + s.z * 8 * sd), V(P.x, G, P.z), 66);
  else if (u < 0.85) film(ctx, m, 'ring', V(P.x - f.x * 62 + s.x * 34 * sd, G + 18, P.z - f.z * 62 + s.z * 34 * sd), V(P.x, G + 5, P.z), 58, 0, 0.02 * sd);
  else { if (once('back')) ctx.hud(true); ctx.cine(null); }
  if (t < TE) return false;
  finish(a, m); return true;
}

// ---------- awakened 3: Solar Flare ----------
// He goes up into the air with both arms over his head and a sun grows between his hands: the sky catches fire,
// rings spin round it, light is pulled into it. Then he throws it down at his feet. A dome of fire, rays, and a ring
// wall of fire rolling out over half the arena. Two more bursts after it, and a last wave of flame out in front.
function stepFlare(m, a, dt, ctx, once) {
  if (m.t < 0.1) warmWave(ctx);
  const { fx, mfx, awk, brt, H } = ctx, t = m.t, A = a.pos, f = m.f, s = side(f), sd = m.side || 1, g = m.g, at = around(m, m.a0, g), low = awk.low;
  const TC = 1.45, TT = 1.75, T2 = TT + 0.4, T3 = TT + 0.75, TW = TT + 1.4, TE = TT + 2.1, R = 30, UPH = 7;
  const air = t < TT ? UPH * ease(seg(t, 0.1, 0.8)) : UPH * (1 - out(seg(t, TT, TT + 0.15)));
  A.copy(m.a0); A.y = g + air; a.yaw = m.yaw; a.f.gloveHot = 1;
  if (!m.got) m.got = new Set();
  const c = V(A.x, A.y + 3, A.z), sun = V(A.x, A.y + 7.5, A.z);
  if (once('in')) { ctx.hud(false); ctx.say('charge', 1, 0.75); boom(ctx, V(A.x, g + 0.8, A.z), 0.9); mfx.shock(V(A.x, g, A.z), 16, 0.4, GOLD); }
  if (t < TC) {                                // up in the air, a sun growing between his hands
    const u = seg(t, 0, TC); a.override = blend(REST, carry(1, 0.03 * Math.sin(t * 40)), ease(c01(u * 3)));
    if (u > 0.25 && once('sky')) { ctx.grade(2, 1, 6); ctx.say('charge', 1, 1); }
    brt.core(sun, lerp(0.5, 4, ease(u)) * (1 + 0.05 * Math.sin(t * 30)), u, c01(u * 4));
    if (tk(m, 'hl', 0.16)) brt.halo(sun, 3 + u * 3, 2 + 2 * u, 0.3, { tone: 0, tilt: rnd(0, 1.2), thick: 0.3, spin: 3 });
    if (tk(m, 'in', low ? 0.05 : 0.022)) { const w = V(rnd(-1, 1), rnd(-0.5, 1), rnd(-1, 1)).normalize(); awk.streak(sun.clone().addScaledVector(w, rnd(7, 12)), w.clone().negate(), rnd(4, 7), 0.3, 0.15, m._in % 2 ? GOLD : FIRE); }
    if (tk(m, 'zs', low ? 0.16 : 0.08)) zap(ctx, sun.clone().add(V(rnd(-2, 2), rnd(-2, 2), rnd(-2, 2))), V(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)), 3, 1.2);
    if (tk(m, 'gr', low ? 0.1 : 0.05)) { const w = rnd(0, TAU), r = rnd(3, 12); awk.puff(A.x + Math.cos(w) * r, g + 0.3, A.z + Math.sin(w) * r, -Math.cos(w) * 4, rnd(5, 10), -Math.sin(w) * 4, 0.5, 1.6, 0.7, FLAME, 1, 2); }
    ctx.dim(0.3 * u); ctx.shake(0.1 + 0.3 * u);
    if (u < 0.5) film(ctx, m, 'charge', at(lerp(13, 11, u * 2), 2.6, 5 * sd), V(A.x, A.y + 5, A.z), 60, 0, 0.04 * sd);
    else film(ctx, m, 'sun', V(sun.x + f.x * 8 + s.x * 4 * sd, sun.y - 1, sun.z + f.z * 8 + s.z * 4 * sd), V(sun.x, sun.y - 1.5, sun.z), lerp(56, 46, seg(u, 0.5, 1)), 0, -0.05 * sd);
    return false;
  }
  if (t < TT) {                                // thrown down at his feet
    const u = seg(t, TC, TT); a.override = blend(carry(1), plunge(0), ease(u)); brt.comet(V(A.x, lerp(sun.y, g + 1, u * u), A.z).addScaledVector(f, 1.5 * u), DOWN, 3.4, 1.4, 1);
    if (once('throw')) { ctx.say('dash', 1, 0.5); ctx.say('swingBig', 1, 0.8); }
    film(ctx, m, 'throw', at(16, 3, 12 * sd), V(A.x, g + 4, A.z), 62); return false;
  }
  const P = V(A.x, g, A.z).addScaledVector(f, 1.5), G = V(P.x, g + 3, P.z);
  const wave = (k, dmg) => {                   // one burst. k = how big
    brt.shell(G, 7.5 * k, 0.6, 0); brt.ball(G, 5.5 * k, 0.55, 0, 1.1); if (k > 1) awk.rays(G, 0.4, FIRE); mfx.blast(P, 24 * k, GOLD); mfx.shock(P, 56 * k, 0.6, FIRE);
    for (let i = 0; i < (low ? 3 : 6); i++) brt.arc(G, rnd(10, 18) * k, 0.45, rnd(0, TAU), rnd(-0.7, 0.7), rnd(-0.7, 0.7), 0);
    awk.rocks(P, Math.round(14 * k), 34 * k, 0.8); fx.cracks(P, 1.6 * k); awk.billow(P, 8, 5 * k, 22 * k, 5 * k, 1.2, SMOKE, 4);
    ctx.shake(1.4 * k); ctx.flash(0.4 * k); ctx.say('slam', 1, 0.9 - 0.2 * k);
    for (const d of near(ctx, a, A, R * k)) if (!m.got.has(d) || dmg < 10) { m.got.add(d); const v = toward(A, d.pos); ctx.hit(d, dmg, true, a); sear(ctx, chest(d), v, 2, { stop: 0 }); fling(a, d, v.lengthSq() ? v : f, 60, 26, 2.2, ctx); }
  };
  if (once('burst')) {
    wave(1.3, 22); awk.dome(G, 24, 0.7, GOLD); awk.column(P, 6, 130, 0.8, HOT); lava(ctx, P, 20, 6); awk.plates(P, 7, 0.8, 3); fx.big.dust(P, 14, 6, 24, 6); ctx.slam(V(P.x, 0, P.z), 12, 1.8, true);
    m.W = fireWave(ctx, P, f, 4, 64, 6, { go: 1.5, h: 26 }); ctx.hitstop(0.14); ctx.impact(); ctx.dim(0); ctx.grade(14, 1, 60, { snap: true }); ctx.slowmo(0.45, 0.35);
  }
  if (t > TT + 0.22 && once('regrade')) ctx.grade(2, 1, 20, { snap: true });
  const e = t - TT; if (m.W) { waveAt(m.W, e); if (e < 1.6) waveHits(ctx, m, a, P, 3 + 64 * out(Math.min(1, e / 1.5)), 12); }
  if (t > T2 && once('burst2')) wave(0.85, 2);
  if (t > T3 && once('burst3')) { wave(0.65, 2); ctx.say('dash', 1, 0.6); }
  a.override = t < T3 ? blend(plunge(0), wide(1.15), c01((t - TT) * 6)) : blend(palm(1), REST, ease(seg(t, TW, TE)));
  if (t > T3 && t < TW) {                      // the wave of flame out in front
    const u = seg(t, T3, TW), p0 = c.clone().addScaledVector(f, 1.5), len = 50 * out(c01(u * 4)), tip = p0.clone().addScaledVector(f, len);
    brt.tunnel(p0, tip, lerp(3, 5.5, u), 1 - seg(u, 0.7, 1), 0, 0.45, 1.8);
    for (const d of inLine(ctx, a, V(A.x, g, A.z), f, len, 6)) if (!(m.got2 || (m.got2 = new Set())).has(d)) { m.got2.add(d); ctx.hit(d, 10, true, a); sear(ctx, chest(d), f, 2, { stop: 0 }); fling(a, d, f, 70, 18, 2, ctx); }
    if (len > 49 && once('tip')) boom(ctx, tip, 2.2, { up: 1.8 });
  }
  if (t > TE - 0.6 && once('clear')) ctx.grade(2, 0, 4);
  if (t < T3) film(ctx, m, 'blast', at(lerp(30, 44, seg(t, TT, T3)), lerp(10, 18, seg(t, TT, T3)), 26 * sd), at(4, 6), 68, 0, 0.03 * sd);
  else if (t < TE - 0.25) film(ctx, m, 'wave', at(8, 7, 28 * sd), at(22, 3), 62, 0.25);
  else { if (once('back')) ctx.hud(true); ctx.cine(null); }
  if (t < TE) return false;
  finish(a, m); return true;
}

// ---------- awakened 4: Meteor Dive ----------
// Rockets straight up out of a burst of fire until the arena is small underneath him, turns over, and comes down
// wrapped in fire like a meteor, with a shower of smaller ones coming down round him. The crater is full of lava
// and a ring of fire rolls out of it.
function stepMeteor(m, a, dt, ctx, once) {
  if (m.t < 0.1) warmWave(ctx);
  const { fx, mfx, awk, brt, H } = ctx, t = m.t, A = a.pos, f = m.f, s = side(f), sd = m.side || 1, g = m.g, low = awk.low;
  const TL = 0.3, TA = 1.15, TR = 1.75, TI = 2.3, TE = 4.1, TOP = 90, R = 22;
  const X = m.X || (m.X = spot(m, ctx, 42, 14)), at = (b, y, q = 0) => V(X.x + f.x * b + s.x * q, X.y + y, X.z + f.z * b + s.z * q);
  // the shower: where each small one lands and when
  if (!m.rain) m.rain = Array.from({ length: low ? 6 : 10 }, (_, i) => { const w = rnd(0, TAU), r = rnd(9, 30), p = V(X.x + Math.cos(w) * r, 0, X.z + Math.sin(w) * r); ctx.collide(p); p.y = ctx.ground(p.x, p.z); return { p, t: TR + 0.25 + i * (TI - TR + 0.5) / (low ? 6 : 10) }; });
  if (once('in')) ctx.hud(false);
  a.f.gloveHot = 1;
  if (t < TL) {
    A.copy(m.a0); a.override = blend(REST, sink(1), ease(t / TL));
    if (tk(m, 'ft', 0.04)) { brt.spark(V(A.x, A.y + 0.4, A.z), rnd(1.4, 2.2), 0.1, STAR, { kind: 2 }); scorch(ctx, A, UP); }
    film(ctx, m, 'crouch', V(A.x - f.x * 9 + s.x * 5 * sd, g + 2, A.z - f.z * 9 + s.z * 5 * sd), V(A.x, g + 3, A.z), 60); return false;
  }
  if (once('lift')) { const p = m.a0; boom(ctx, V(p.x, g + 1, p.z), 1.6, { up: 2.2 }); mfx.shock(p, 30, 0.5, GOLD); fx.cracks(p, 1.4); awk.rocks(p, 12, 28, 0.7); lava(ctx, p, 9, 5); ctx.slam(V(p.x, 0, p.z), 7, 1.1); ctx.shake(1.2); ctx.say('dash', 1, 0.6); ctx.trail(a, 'legR', 1.4, FIRE); ctx.trail2(a, 'legL', 1.4, GOLD); }
  if (t < TA) {                                // up on two jets of fire
    const u = out(seg(t, TL, TA)); A.set(lerp(m.a0.x, X.x, u), lerp(m.a0.y, X.y + TOP, u), lerp(m.a0.z, X.z, u)); a.yaw = m.yaw; a.override = rocket(0.3); a.spinX = 0;
    if (tk(m, 'jt', low ? 0.04 : 0.02)) { awk.streak(V(A.x + rnd(-1, 1), A.y - rnd(0.5, 3), A.z + rnd(-1, 1)), DOWN, rnd(8, 14), 0.7, 0.22, m._jt % 2 ? GOLD : HOT); awk.puff(A.x, A.y - 0.5, A.z, rnd(-2, 2), -14, rnd(-2, 2), 0.8, 2.6, 0.45, FLAME, 1, 0); }
    film(ctx, m, 'up', V(m.a0.x - f.x * 15 + s.x * 10 * sd, g + 2.5, m.a0.z - f.z * 15 + s.z * 10 * sd), V(A.x, A.y + 2, A.z), lerp(58, 70, u)); return false;
  }
  if (t < TR) {                                // up there: the arena underneath him, the sky on fire. He turns over
    const u = seg(t, TA, TR); A.set(X.x, X.y + TOP + 1.5 * Math.sin(u * Math.PI), X.z); a.yaw = m.yaw; a.spinX = Math.PI * 0.95 * ease(u); a.override = blend(tuck, plunge(0), ease(u));
    if (once('top')) { ctx.trailEnd(); ctx.say('charge', 1, 0.8); ctx.slowmo(0.3, 0.6); ctx.grade(2, 1, 20); brt.halo(V(A.x, A.y, A.z), 2, 12, 0.4, { tone: 0, dir: UP, thick: 0.3 }); brt.spark(V(A.x, A.y + 1, A.z), 4, 0.18, STAR, { kind: 2 }); }
    if (u > 0.5) brt.comet(V(A.x, A.y + 1, A.z), DOWN, 2.6 * seg(u, 0.5, 1), 1.2, seg(u, 0.5, 0.8));
    film(ctx, m, 'aerial', V(X.x - f.x * 12, X.y + TOP + lerp(20, 14, ease(u)), X.z - f.z * 12), V(X.x + f.x * 6, X.y + TOP * 0.3, X.z + f.z * 6), 78, 0, 0); return false;
  }
  // the shower of small meteors coming down round him
  for (const [i, r] of m.rain.entries()) {
    const k = (t - (r.t - 0.4)) / 0.4;
    if (k > 0 && k < 1 && tk(m, 'rn' + i, 0.03)) { const q = V(r.p.x - f.x * 14 * (1 - k), r.p.y + 46 * (1 - k), r.p.z - f.z * 14 * (1 - k)), d = V(f.x * 0.3, -1, f.z * 0.3).normalize(); awk.streak(q.clone().addScaledVector(d, -3), d, 7, 1, 0.14, i % 2 ? GOLD : HOT); awk.puff(q.x, q.y, q.z, 0, 4, 0, 1.2, 2.4, 0.3, FLAME, 1, 2); }
    if (k >= 1 && once('rl' + i)) { boom(ctx, V(r.p.x, r.p.y + 1, r.p.z), 1.1, { up: 1.8 }); fx.cracks(r.p, 0.8); for (const d of near(ctx, a, r.p, 5)) { ctx.hit(d, 6, true, a); fling(a, d, toward(r.p, d.pos), 30, 20, 1.6, ctx); } }
  }
  if (t < TI) {                                // down, a meteor
    const u = seg(t, TR, TI), k = u * u; A.set(X.x, X.y + TOP * (1 - k) + 0.5, X.z); a.spinX = Math.PI * 0.95; a.override = plunge(0.2 * Math.sin(t * 50));
    if (once('dive')) { ctx.say('dash', 1, 0.5); ctx.say('roar', 0.6, 1.2); }
    brt.meteor(V(A.x, A.y - 1, A.z), DOWN, 5, 28, 1); brt.comet(V(A.x, A.y + 1, A.z), DOWN, 3.6, 1.6, 1);
    if (tk(m, 'mt', low ? 0.05 : 0.025)) { awk.streak(V(A.x + rnd(-2, 2), A.y + 6, A.z + rnd(-2, 2)), UP, 16, 0.8, 0.2, m._mt % 2 ? GOLD : HOT); awk.puff(A.x, A.y + 4, A.z, rnd(-2, 2), 8, rnd(-2, 2), 2, 5, 0.6, SMOKE, 0.6, 2); }
    film(ctx, m, 'down', at(-16, 3, 18 * sd), V(A.x, Math.max(X.y + 4, A.y * 0.7 + X.y * 0.3), A.z), lerp(74, 64, u)); return false;
  }
  if (once('crash')) {
    ctx.trailEnd(); const p = X.clone(); A.copy(p); a.spinX = 0; a.yaw = m.yaw; const c = V(p.x, p.y + 3, p.z);
    brt.ball(c, 12, 1, 0, 1.1); brt.wall(p, 12, 24, 0.9); brt.spark(c, 8, 0.3, STAR); awk.column(p, 7, 140, 0.7, HOT); brt.pillar(p, 5, 120, 1, 0xff8a30); mfx.shock(p, 100, 0.9, FIRE); mfx.shock(p, 60, 0.7, GOLD); mfx.blast(p, 34, GOLD); fx.big.impact(c, 28, 0.7, 0xffd08a);
    lava(ctx, p, 32, 8); fx.big.craterRocks(p, 20, 9, 16); fx.debris(p, 32, 1.5); fx.cracks(p, 2.6); awk.rocks(p, 24, 42, 1.1); awk.plates(p, 7, 0.8, 3); awk.billow(p, 14, 6, 28, 7, 1.8, SMOKE, 5); fx.big.smoke(p, 12, 6, 8);
    for (let i = 0; i < 3; i++) brt.halo(V(p.x, p.y + 2 + i * 4, p.z), 4, 18 + i * 6, 0.7, { tone: 0, dir: UP, thick: 0.22, wait: i * 0.08, rise: 14 });
    m.W = fireWave(ctx, p, f, 4, 52, 7, { go: 1.2, h: 20 }); m.got = new Set();
    ctx.slam(V(p.x, 0, p.z), 13, 2.6, true); ctx.flash(1); ctx.shake(3); ctx.hitstop(0.16); ctx.impact(); ctx.slowmo(0.5, 0.35); ctx.say('slam', 1, 0.45); ctx.say('heavy', 1, 0.5); ctx.grade(14, 1, 60, { snap: true });
    for (const d of near(ctx, a, p, R)) { m.got.add(d); const v = toward(p, d.pos); ctx.hit(d, 34, true, a); sear(ctx, chest(d), v, 2.6, { stop: 0 }); fling(a, d, v.lengthSq() ? v : f, 50, 38, 2.4, ctx); }
  }
  if (t > TI + 0.22 && once('regrade')) ctx.grade(2, 1, 20, { snap: true });
  if (t > TE - 0.7 && once('ungrade')) ctx.grade(2, 0, 4);
  const e = t - TI; if (m.W) { waveAt(m.W, e); if (e < 1.3) waveHits(ctx, m, a, X, 3 + 52 * out(Math.min(1, e / 1.2)), 12); }
  const u = seg(t, TI, TE); A.copy(X); a.spinX = 0; a.yaw = m.yaw; a.override = blend(sink(1.1), roar(0.8), ease(seg(u, 0.3, 0.6)));
  if (u < 0.85) film(ctx, m, 'crater', at(lerp(30, 40, u), lerp(9, 16, u), 20 * sd), at(0, lerp(3, 8, u)), 68); else { if (once('back')) ctx.hud(true); ctx.cine(null); }
  if (t < TE) return false;
  finish(a, m); return true;
}

// ---------- his finishers ----------
// Which one depends on the hit that put them down: Burnout, Sky Furnace or Furnace Grip, in turn.
export function stepEmberFinish(m, a, dt, ctx, once) { const v = ((m.v || 60) - 60) % 3; return v === 1 ? finSky(m, a, dt, ctx, once) : v === 2 ? finGrip(m, a, dt, ctx, once) : finBurnout(m, a, dt, ctx, once); }

// ---------- finisher 1: Burnout ----------
// One step in and everything he has left goes into one punch. The vents roar, the furnace shows through his chest,
// and when the punch lands the whole world catches fire: the sky burns, a river of flame runs out past them, and
// they're gone over the horizon in it.
function finBurnout(m, a, dt, ctx, once) {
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

// ---------- finisher 2: Sky Furnace ----------
// An uppercut that goes off under them and throws them straight up. His vents fire and he goes up after them like a
// rocket, catches them over the arena against a burning sky, turns over and brings them down. Where they hit the
// floor a geyser of fire goes up taller than anything in the arena.
const grabPose = (k = 1) => (P) => { P.bob = -0.3 * k; P.torso.x = 0.15 * k; P.torso.y = -0.35 * k; P.head.x = -0.1 * k; P.armR.x = -1.85 * k; P.armR.z = 0.1 * k; P.armR.b = 0.3 * k; P.armL.x = 0.4 * k; P.armL.z = 0.45 * k; P.armL.b = 1.4 * k; P.legL.x = -0.7 * k; P.legR.x = 0.6 * k; P.legL.b = 0.6 * k; P.legR.b = 0.3 * k; };
function finSky(m, a, dt, ctx, once) {
  const { fx, mfx, awk, brt, H } = ctx, t = m.t, A = a.pos, f = m.f, s = side(f), T = m.T, sd = m.side || 1, low = awk.low, g = m.g;
  const T0 = 0.22, TU = 0.45, TJ = 0.75, TC = 1.3, TG = 1.7, TD = 2.05, TE = 3.9, TOP = 26;
  const X = m.p0, at = around(m, X, g), P = V(X.x + f.x * 3, g, X.z + f.z * 3);
  if (once('touch')) { ctx.hud(false); ctx.trailEnd(); T.f.flash(); ctx.hitstop(0.06); ctx.shake(0.4); ctx.say('heavy', 0.8, 1.1); shade(ctx, a, 0.3, FIRE, 0.7); }
  a.f.gloveHot = 1;
  if (t < TU) {                                // in close, the fist dropping low
    const k = out(seg(t, 0, T0)); A.x = lerp(m.a0.x, X.x - f.x * 2.6, k); A.z = lerp(m.a0.z, X.z - f.z * 2.6, k); ctx.collide(A); A.y = ctx.ground(A.x, A.z);
    a.override = blend(REST, sink(0.8), ease(c01(t / T0))); T.pos.copy(X); T.override = rocked(0, 0.8); ctx.dim(0.4 * c01(t / TU));
    if (tk(m, 'ck', 0.03)) { const h = hand(a); awk.puff(h.x, h.y, h.z, 0, 6, 0, 0.5, 1.8, 0.3, FLAME, 1, 3); }
    film(ctx, m, 'in', at(-4, 1.4, 7 * sd), at(-1.2, 2.6), 54); return false;
  }
  if (once('up')) {                            // the uppercut, and it goes off under them
    ctx.trail(a, 'armR', 1.8, GOLD); boom(ctx, chest(T, 1.5), 1.6, { up: 2.4 }); awk.column(X, 2.8, 40, 0.4, HOT); mfx.shock(X, 22, 0.45, GOLD); fx.cracks(X, 1); ctx.impact(); ctx.hitstop(0.1); ctx.flash(0.35); ctx.dim(0);
    ctx.say('slam', 1, 0.8); for (let i = 0; i < 3; i++) mfx.spin.wave(V(X.x, g + 2 + i * 2.5, X.z), UP, 0.8, 4 - i * 0.6, 0.35, i % 2 ? GOLD : HOT, { wait: i * 0.05, vel: V(0, 24, 0), thick: 0.22 });
  }
  if (t < TC) {                                // them flying up; him after them
    const u = seg(t, TU, TU + 0.75); T.pos.set(X.x, g + TOP * out(u), X.z); T.spinX = -TAU * 1.5 * u; T.override = limp;
    if (t < TJ) { a.override = fistSky(1); film(ctx, m, 'look', at(-9, 1.4, 10 * sd), V(T.pos.x, T.pos.y + 2, T.pos.z), 62); return false; }
    const v = seg(t, TJ, TC); A.set(X.x - f.x * 1.2, g + (TOP - 2.5) * ease(v), X.z - f.z * 1.2); a.override = fistSky(1); a.spinX = 0;
    if (once('jet')) { ctx.say('dash', 1, 0.6); boom(ctx, V(A.x, g + 0.8, A.z), 1); mfx.shock(V(A.x, g, A.z), 18, 0.4, FIRE); ctx.trail(a, 'legR', 1.5, FIRE); ctx.trail2(a, 'legL', 1.5, GOLD); }
    if (tk(m, 'jt', low ? 0.04 : 0.02)) { for (const q of vents(a)) awk.puff(q.x, q.y, q.z, rnd(-2, 2), -18, rnd(-2, 2), 0.6, 2.4, 0.3, FLAME, 1, 2); awk.streak(V(A.x + rnd(-1.2, 1.2), A.y - 2, A.z + rnd(-1.2, 1.2)), DOWN, rnd(6, 10), 0.5, 0.18, m._jt % 2 ? GOLD : HOT); }
    film(ctx, m, 'chase', V(X.x + s.x * 7 * sd - f.x * 4, g + 0.8, X.z + s.z * 7 * sd - f.z * 4), V(A.x, A.y + 3, A.z), lerp(62, 74, v)); return false;
  }
  if (t < TG) {                                // caught, up against a burning sky, and turned over
    const u = seg(t, TC, TG); A.set(X.x - f.x * 1.2, g + TOP - 2.5 + 1.5 * Math.sin(Math.PI * u), X.z - f.z * 1.2); a.override = carry(1); a.spinX = Math.PI * 0.95 * ease(seg(u, 0.4, 1));
    T.pos.set(A.x, A.y + (H + 0.4) * Math.cos(a.spinX), A.z); T.spinX = -Math.PI / 2 + a.spinX; T.override = limp;
    if (once('catch')) { ctx.trailEnd(); ctx.say('heavy', 1, 0.8); ctx.shake(0.5); brt.spark(chest(T), 3, 0.16, STAR, { kind: 2 }); boom(ctx, chest(T), 0.8); ctx.grade(2, 1, 40, { snap: true }); }
    ctx.back(1, V(A.x, A.y, A.z), 90);
    if (tk(m, 'cf', low ? 0.06 : 0.03)) { const w = rnd(0, TAU); awk.puff(A.x + Math.cos(w) * 1.5, A.y + rnd(-1, 2), A.z + Math.sin(w) * 1.5, Math.cos(w) * 4, rnd(2, 6), Math.sin(w) * 4, 0.6, 2.2, 0.4, FLAME, 1, 2); }
    film(ctx, m, 'top', V(A.x + s.x * 9 * sd + f.x * 3, A.y + 2.5, A.z + s.z * 9 * sd + f.z * 3), V(A.x, A.y + 1, A.z), 58, 0, 0.08 * sd); return false;
  }
  if (t < TD) {                                // down, as a comet
    const u = seg(t, TG, TD), k = u * u; A.set(lerp(X.x - f.x * 1.2, P.x - f.x * 0.4, u), g + (TOP - 1) * (1 - k) + H * 0.9, lerp(X.z - f.z * 1.2, P.z - f.z * 0.4, u)); a.spinX = Math.PI * 0.95; a.override = plunge(0.15 * Math.sin(t * 40));
    T.pos.set(lerp(A.x, P.x, 0.6), Math.max(g, A.y - H * 1.1), lerp(A.z, P.z, 0.6)); T.spinX = Math.PI * 0.9; T.override = limp;
    if (once('dive')) { ctx.say('dash', 1, 0.55); ctx.trail(a, 'armR', 1.6, GOLD); ctx.grade(2, 0, 9); }
    brt.comet(chest(T, 1), DOWN, 3.2, 1.6, 1); brt.meteor(chest(T, 0.6), DOWN, 2.6, 9, 1);
    if (tk(m, 'dv', 0.025)) awk.streak(V(T.pos.x + rnd(-1.5, 1.5), T.pos.y + 6, T.pos.z + rnd(-1.5, 1.5)), UP, 12, 0.5, 0.16, m._dv % 2 ? WHITE : GOLD);
    film(ctx, m, 'dive', at(0, 2.4, 17 * sd), V(T.pos.x, Math.max(g + 3, T.pos.y), T.pos.z), 64); return false;
  }
  if (once('geyser')) {                        // and up goes the fire
    ctx.trailEnd(); A.set(P.x - f.x * 2.4, g, P.z - f.z * 2.4); a.spinX = 0; T.pos.copy(P); T.spinX = 0;
    const c = V(P.x, g + 3, P.z); brt.pillar(P, 6, 150, 1.6, 0xff8a30); awk.column(P, 7, 190, 1.2, HOT); brt.ball(c, 10, 1, 0, 1.6); brt.wall(P, 11, 24, 1); brt.shell(c, 12, 0.8, 0); brt.spark(c, 10, 0.3, STAR);
    mfx.blast(P, 34, GOLD); mfx.shock(P, 90, 1, FIRE); mfx.shock(P, 50, 0.7, HOT); lava(ctx, P, 28, 7); fx.big.craterRocks(P, 18, 7, 14); fx.debris(P, 26, 1.4); fx.cracks(P, 2.4);
    for (let i = 0; i < 3; i++) brt.halo(V(P.x, g + 3 + i * 6, P.z), 4, 16 + i * 5, 0.8, { tone: 0, dir: UP, thick: 0.22, wait: i * 0.08, rise: 20 });
    awk.rocks(P, 22, 40, 1); awk.billow(P, 14, 7, 28, 7, 1.8, SMOKE, 5); brt.clouds(V(P.x, g + 120, P.z), 150, 4);
    ctx.grade(14, 1, 60, { snap: true }); ctx.slam(V(P.x, 0, P.z), 12, 2.2, true); ctx.flash(0.8); ctx.shake(2.6); ctx.hitstop(0.15); ctx.impact(); ctx.slowmo(0.5, 0.35); ctx.say('slam', 1, 0.5); ctx.say('heavy', 1, 0.55);
    ctx.hit(T, FIN_DMG, true, a); fling(a, T, f, 40, 60, 2.6, ctx);
  }
  if (t > TD + 0.25 && once('ungrade')) ctx.grade(2, 1, 20, { snap: true });
  if (t > TE - 0.8 && once('clear')) ctx.grade(2, 0, 4);
  const u = seg(t, TD, TE); a.override = blend(sink(1.1), roar(0.8), ease(seg(u, 0.35, 0.8))); a.f.gloveHot = 0.8;
  if (u < 0.85) film(ctx, m, 'geyser', V(P.x - f.x * 30 + s.x * 18 * sd, g + lerp(3, 6, u), P.z - f.z * 30 + s.z * 18 * sd), V(P.x, g + lerp(10, 22, out(u)), P.z), 64, 0, 0.02 * sd);
  else { if (once('back')) ctx.hud(true); ctx.cine(null); }
  if (t < TE) return false;
  finish(a, m); a.pos.y = ctx.ground(a.pos.x, a.pos.z); return true;
}

// ---------- finisher 3: Furnace Grip ----------
// He gets them by the face with one glove and lifts them off the floor. The glove heats up, red, then white, the
// world goes black and fire, and then it goes off in their face: they're blown the whole length of the arena, a
// trench of fire behind them, and go up in a fireball at the far end.
function finGrip(m, a, dt, ctx, once) {
  const { fx, mfx, awk, brt, H } = ctx, t = m.t, A = a.pos, f = m.f, s = side(f), T = m.T, sd = m.side || 1, low = awk.low, g = m.g;
  const T0 = 0.2, TB = 1.45, TF = TB + 0.95, TE = TB + 2.25;
  const X = m.p0, at = around(m, X, g); a.yaw = m.yaw; a.spinX = 0; if (t < TB) T.yaw = m.yaw + Math.PI;
  if (once('touch')) { ctx.hud(false); ctx.trailEnd(); T.f.flash(); ctx.hitstop(0.06); ctx.shake(0.5); ctx.say('heavy', 0.9, 1); shade(ctx, a, 0.3, FIRE, 0.7); }
  if (t < TB) {                                // in, the face in his glove, lifted up, the glove heating
    const k = out(seg(t, 0, T0)), u = seg(t, T0, TB); A.x = lerp(m.a0.x, X.x - f.x * 2.1, k); A.z = lerp(m.a0.z, X.z - f.z * 2.1, k); ctx.collide(A); A.y = ctx.ground(A.x, A.z);
    a.override = blend(REST, grabPose(1), k); a.f.gloveHot = lerp(0.3, 1, u);
    const lift = 1.4 * out(c01(u * 2)), jit = 0.08 * Math.sin(t * 60) * u; T.pos.set(X.x + s.x * jit, g + lift, X.z + s.z * jit); T.override = rocked(Math.floor(t / 0.12), 0.4 + 0.3 * u); T.spinX = -0.15;
    ctx.dim(0.55 * u);
    const h = hand(a);
    if (tk(m, 'st', low ? 0.06 : 0.03)) { awk.puff(h.x, h.y, h.z, rnd(-2, 2), rnd(3, 6), rnd(-2, 2), 0.3, 1.2 + u, 0.4, u > 0.5 ? FLAME : SMOKE, 0.8, 3); if (u > 0.4) brt.spark(h, rnd(0.6, 1.1) + u, 0.08, STAR, { kind: 2 }); }
    if (tk(m, 'zz', low ? 0.16 : 0.08) && u > 0.3) zap(ctx, h, V(rnd(-1, 1), rnd(-0.2, 1), rnd(-1, 1)), 3, 0.7);
    if (once('grab')) { ctx.say('hit', 1, 0.7); ctx.say('charge', 0.7, 0.8); ctx.slowmo(0.4, 0.6); }
    if (u > 0.72 && once('black')) { ctx.grade(14, 1, 60, { snap: true }); ctx.say('charge', 1, 1.3); ctx.shake(0.6); }
    film(ctx, m, 'hold', at(-1.1, lerp(3.4, 3.7, u), lerp(11, 9.5, ease(u)) * sd), at(-1.1, 3.9), lerp(40, 30, ease(u)), 0, -0.04 * sd); return false;
  }
  const h = hand(a);
  if (once('blast')) {                         // it goes off in their face
    ctx.grade(2, 1, 60, { snap: true }); ctx.hit(T, FIN_DMG, true, a); T.pos.y = g + 1.2; fling(a, T, f, 150, 16, 3, ctx);
    ctx.impact(); ctx.flash(0.8); ctx.hitstop(0.14); ctx.shake(2); ctx.slowmo(0.3, 0.45); ctx.dim(0); ctx.say('slam', 1, 0.6); ctx.say('heavy', 1, 0.7);
    boom(ctx, h.clone().addScaledVector(f, 1.2), 1.8, { up: 1.4 }); awk.star(h, 12, 0.35, HOT); mfx.shock(V(A.x, g, A.z), 30, 0.5, GOLD); lava(ctx, at(4), 10, 6); fx.big.dust(A, 10, 3, 14, 3.4);
    for (let i = 0; i < 4; i++) mfx.spin.wave(h.clone().addScaledVector(f, 3 + i * 5), f, 1.2, 6 - i * 0.7, 0.32, i % 2 ? GOLD : HOT, { wait: i * 0.04, thick: 0.24 });
  }
  if (t < TB + 0.7) { const u = seg(t, TB, TB + 0.7), p0 = h.clone().addScaledVector(f, 0.8), tip = p0.clone().addScaledVector(f, 40 * out(c01(u * 3))); brt.tunnel(p0, tip, lerp(2.2, 4.4, out(c01(u * 2.5))), 1 - seg(u, 0.6, 1), 0, 0.42, 1.4); }
  // a trench of fire along the floor behind them
  if (t < TF && tk(m, 'tr', low ? 0.04 : 0.02)) { const q = V(lerp(A.x, T.pos.x, Math.random()), 0, lerp(A.z, T.pos.z, Math.random())); scorch(ctx, q, f); if (m._tr % 4 === 0) fx.cracks(V(q.x, ctx.ground(q.x, q.z), q.z), 0.5); }
  if (t < TF) streakOn(ctx, m, T, f, low);
  if (t > TF && once('far')) {                 // and up they go, the far end of the arena
    m.E = T.pos.clone(); const E = m.E, Eg = ctx.ground(E.x, E.z), c = V(E.x, Eg + 4, E.z);
    brt.ball(c, 14, 1.3, 0, 1.8); brt.wall(V(E.x, Eg, E.z), 13, 30, 1.2); awk.column(V(E.x, Eg, E.z), 6, 120, 1, HOT); brt.pillar(V(E.x, Eg, E.z), 5, 110, 1.2, 0xff8a30); awk.dome(c, 18, 0.7, GOLD); brt.spark(c, 9, 0.3, STAR); mfx.shock(V(E.x, Eg, E.z), 50, 0.8, FIRE); mfx.blast(V(E.x, Eg, E.z), 24, GOLD);
    awk.billow(V(E.x, Eg + 8, E.z), 16, 7, 20, 8, 2.4, SMOKE, 8); awk.rocks(V(E.x, Eg, E.z), 16, 30, 0.8); fx.debris(V(E.x, Eg, E.z), 20, 1.3); lava(ctx, E, 16, 5); ctx.slam(V(E.x, 0, E.z), 9, 1.6);
    ctx.shake(1.4); ctx.flash(0.4); ctx.say('slam', 1, 0.45);
  }
  a.override = t < TF ? aim(1, Math.max(0, 1 - (t - TB) * 4)) : blend(aim(1), REST, ease(seg(t, TE - 0.9, TE - 0.1))); a.f.gloveHot = t < TF ? 1 : 0.7;
  if (t > TF && tk(m, 'sm', 0.1)) awk.puff(h.x, h.y, h.z, 0, 4, 0, 0.3, 1.4, 0.9, SMOKE, 0.6, 3);
  if (t < TF) film(ctx, m, 'chase', V(T.pos.x - f.x * 10 + s.x * 4 * sd, Math.max(g + 2.5, T.pos.y + 2.5), T.pos.z - f.z * 10 + s.z * 4 * sd), V(T.pos.x, T.pos.y + 1.5, T.pos.z), 62, 0, 0.04 * sd);
  else if (t < TE - 0.2) { const E = m.E || T.pos; film(ctx, m, 'far', V(A.x - f.x * 7 + s.x * 4.6 * sd, g + 4.4, A.z - f.z * 7 + s.z * 4.6 * sd), V(E.x, g + 9, E.z), 36); }
  else { if (once('back')) ctx.hud(true); ctx.cine(null); }
  if (t > TE - 0.5 && once('clear')) ctx.grade(2, 0, 4);
  if (t < TE) return false;
  finish(a, m); a.pos.y = ctx.ground(a.pos.x, a.pos.z); return true;
}
// fire streaming off someone flying through the air
function streakOn(ctx, m, T, f, low) { if (tk(m, 'fl', low ? 0.05 : 0.025)) { const p = chest(T, 1.5); ctx.awk.puff(p.x, p.y, p.z, -f.x * 6, rnd(1, 3), -f.z * 6, 0.8, 2.6, 0.35, FLAME, 1, 2); } ctx.brt.comet(chest(T, 1.5), f, 2.4, 1.2, 1); }

// someone else's game cancelled one of his moves half way: don't leave the cannon hanging off nothing
export function dropEmber(m, a) { if (m && m.kind === 'arm' && a && a.f.cannon) a.f.cannon.g.visible = false; }

export const EMBER_STEP = { blast: stepBlast, pillar: stepPillar, jet: stepJet, cannon: stepCannon, ignite: stepIgnite, arm: stepArm, sun: stepSun, flare: stepFlare, meteor: stepMeteor };
