// Gale Fist: a plain fighter who punches so hard the air itself does the damage. White and sky-blue wind, no fire, no magic.
// Four moves, his awakening, four stronger moves while awakened, and his own finisher.
// Works like moves.mjs: each step function returns true when the move is over.
// Hundred Fists, the awakening, the awakened ones and the finisher get film shots. The other three keep the player's own camera.
import * as THREE from '/vendor/three/three.module.min.js';
import { c01, ease, out, lerp, seg, V, TAU, hold, fling, finish, rocked, limp } from './move-util.mjs?v=3';
import { film, open, shade, blend, REST, snap, rnd, UP, sink, tuck, plunge, carry, fistSky, load, punch, wide, palm } from './garoku-kit.mjs?v=1';

export const WHITE = 0xffffff, SKY = 0x8fe9ff, DEEP = 0x2bb8e8, ICE = 0xe6fbff;
const STAR = [0x0b3550, 0x5fd8ff, 0xffffff], FIN_DMG = 26;      // FIN_DMG: the same as moves-finish.mjs, more than anyone who can be finished has left

export const GALE_MOVES = [
  { kind: 'jabs', name: 'Hundred Fists', cd: 9, miss: 4, range: 8 },
  { kind: 'plain', name: 'Plain Punch', cd: 12, miss: 4, range: 10 },
  { kind: 'shove', name: 'Gust Shove', cd: 11, miss: 11, range: 20, free: true, full: true },
  { kind: 'hook', name: 'Rising Hook', cd: 13, miss: 4, range: 8 },
];
export const GALE_AWAKE = [
  { kind: 'split', name: 'Earth Splitter', cd: 10, miss: 10, range: 40, free: true, full: true },
  { kind: 'flip', name: 'Slab Toss', cd: 12, miss: 12, range: 40, free: true, full: true },
  { kind: 'storm', name: 'Gale Barrage', cd: 15, miss: 4, range: 14 },
  { kind: 'skyfall', name: 'Sky Fall', cd: 26, miss: 26, range: 40, free: true, full: true },
];

// ---------- little helpers ----------
const tk = (m, n, iv) => { const i = Math.floor(m.t / iv); if (m['_' + n] === i) return false; m['_' + n] = i; return true; };
const chest = (e, y = 2.9) => V(e.pos.x, e.pos.y + y, e.pos.z);
const side = (f) => V(f.z, 0, -f.x);
// positions around where the move started: b = forward, y = up, q = to the side
const around = (m, o, g) => { const f = m.f, s = side(f); return (b, y = 0, q = 0) => V(o.x + f.x * b + s.x * q, g + y, o.z + f.z * b + s.z * q); };
const toward = (A, B) => { const d = V(B.x - A.x, 0, B.z - A.z), n = d.length() || 1; return d.divideScalar(n); };
const near = (ctx, a, p, r, skip) => ctx.others.filter((d) => d !== a && d !== skip && open(d, null) && Math.hypot(d.pos.x - p.x, d.pos.z - p.z) < r && Math.abs(d.pos.y - p.y) < 9);

// one blow landing: a white and blue star, a ring of air and a few streaks thrown off it
function thud(ctx, p, dir, k = 1, o = {}) {
  const { fx, mfx, awk, brt } = ctx; brt.spark(p, 1 + 0.95 * k, 0.12 + 0.03 * k, STAR); mfx.spin.wave(p, dir, 0.5, 3.3 * k, 0.24, o.ring === undefined ? WHITE : o.ring, { thick: 0.22 }); fx.burst(p, Math.round(4 * k), 14 + 3 * k, SKY, 2);
  for (let i = 0; i < Math.min(4, 1 + Math.round(k)); i++) { const w = V(rnd(-1, 1), rnd(-0.6, 1), rnd(-1, 1)).addScaledVector(dir, 0.8).normalize(); awk.streak(p.clone().addScaledVector(w, 1.2 * k), w, rnd(3, 5.5) * k, 0.3 * k, 0.18, i % 2 ? WHITE : SKY); }
  ctx.shake(Math.min(1.1, 0.15 * k)); if (o.stop !== 0) ctx.hitstop(Math.min(0.11, 0.026 * k)); ctx.say(k > 1.7 ? 'heavy' : 'hit', Math.min(1, 0.55 + 0.25 * k), o.rate || rnd(0.9, 1.1));
}
// a punch that tears the air in front of it: rings running ahead and long streaks
function gust(ctx, p, dir, len = 14, k = 1) {
  const W = ctx.mfx.spin; [[0, 0.8, 5 * k, 0.32, WHITE], [len * 0.3, 0.7, 4 * k, 0.32, SKY], [len * 0.6, 0.6, 3.2 * k, 0.3, WHITE], [len * 0.9, 0.5, 2.6 * k, 0.28, SKY]].forEach(([d, r0, r1, s, c], i) => W.wave(p.clone().addScaledVector(dir, d), dir, r0, r1, s, c, { wait: i * 0.035, thick: 0.26 }));
  for (let i = 0; i < 5; i++) ctx.awk.streak(p.clone().add(V(rnd(-1.6, 1.6), rnd(-1.2, 1.2), rnd(-1.6, 1.6))), dir, len * rnd(0.6, 1.1), 0.45, 0.3, i % 2 ? WHITE : SKY, i * 0.02);
}
// someone smashed into the floor by wind: white rings, broken slabs, dust. No red, no ink
function quake(ctx, p0, s = 1, o = {}) {
  const { fx, mfx, awk } = ctx, p = p0.clone(); p.y = ctx.ground(p.x, p.z);
  ctx.slam(V(p.x, 0, p.z), Math.min(10, 5 * s), 1.1 * s); awk.fan(p, 8 * s, 0.28, ICE); mfx.shock(p, 22 * s, 0.5, WHITE); mfx.shock(p, 14 * s, 0.42, SKY); fx.ring(p, 13 * s, 0.4, SKY);
  fx.cracks(p, 1.4 * s); fx.debris(p, Math.round(14 * s), 1.1); awk.plates(p, 5 * s, 0.6 * s, 2.2); awk.rocks(p, Math.round(12 * s), 26 + 9 * s, 0.6 * s); awk.billow(p, 8, 3 * s, 14 * s, 3.6 * s, 0.85, 2, 4, 0.85);
  ctx.shake(0.7 + 0.45 * s); ctx.hitstop(0.06 + 0.04 * s); ctx.flash(o.flash === undefined ? 0.2 : o.flash); ctx.say('slam', 1, 1.05 - 0.16 * s);
}

// ---------- his own poses ----------
// one straight punch. s = 1 left hand, -1 right hand. x = how far out it is
const jab = (s, x, lean = 0) => (P) => {
  const J = s > 0 ? P.armL : P.armR, K = s > 0 ? P.armR : P.armL, z = s > 0 ? 1 : -1;
  P.bob = -0.4; P.torso.x = 0.22 + lean; P.torso.y = -0.6 * s * x; P.head.y = 0.45 * s * x; P.head.x = -0.1; P.legL.x = -0.6; P.legR.x = 0.65; P.legL.b = 0.4; P.legR.b = 0.3;
  J.x = -1.58; J.pz = 0.6 * x; J.z = -0.1 * z; J.b = lerp(1.5, 0.05, x); K.x = -1.05; K.b = 1.8; K.z = -0.3 * z; K.pz = 0.05;
};
// both fists punching straight down at once (up in the sky)
const pound = (s, x) => (P) => { jab(s, x, 0.3)(P); P.bob = 0; P.legL.x = -0.4; P.legR.x = 0.2; P.legL.b = 0.8; P.legR.b = 0.5; };
// head down, arms hanging, very still
const bow = (k = 1) => (P) => { P.bob = -0.05 * k; P.torso.x = 0.12 * k; P.head.x = 0.55 * k; P.armL.x = P.armR.x = 0.05; P.armL.z = 0.12; P.armR.z = -0.12; P.armL.b = P.armR.b = 0.15; P.legL.x = -0.05; P.legR.x = 0.05; };
// the right fist held up in front of his face, squeezing
const clench = (k = 1, j = 0) => (P) => { P.bob = -0.2 * k; P.torso.x = 0.05 * k; P.torso.y = 0.3 * k; P.head.x = 0.05 * k; P.head.y = -0.25 * k; P.armR.x = -1.5 * k + j; P.armR.z = 0.22 * k; P.armR.b = 0.95 * k; P.armR.pz = 0.15 * k; P.armL.x = 0.1; P.armL.z = 0.2; P.armL.b = 0.4; P.legL.x = -0.25 * k; P.legR.x = 0.3 * k; };
// a punch down into the floor in front of him
const ground = (k = 1) => (P) => { P.bob = -1.3 * k; P.torso.x = 1.05 * k; P.torso.y = 0.5 * k; P.head.x = -0.6 * k; P.armR.x = -0.75 * k; P.armR.pz = 0.5 * k; P.armR.b = 0.05; P.armL.x = 0.6 * k; P.armL.z = 0.5 * k; P.armL.b = 0.9; P.legL.x = -1.2 * k; P.legR.x = 0.9 * k; P.legL.b = 1.4 * k; P.legR.b = 0.4 * k; };

// ---------- 1: Hundred Fists ----------
// He rushes in, his fist pulls back against a rushing blue panel, then the shot goes up above them: arms come
// from everywhere at once, dozens of fists pounding them from every side, white arcs of air tearing round them,
// and one last straight right blows them away. Missed? He still throws the blur of fists at the air in front of him.
// The extra arms: one pool, two instanced boxes (sleeve and fist), so a hundred punches is still only two draws.
let ARMS = null;
const Z3 = new THREE.Vector3(0, 0, 1), M4 = new THREE.Matrix4(), Q4 = new THREE.Quaternion(), S3 = new THREE.Vector3(), P3 = new THREE.Vector3(), ZERO4 = new THREE.Matrix4().makeScale(0, 0, 0);
function arms(ctx) {
  if (ARMS && ARMS.scene === ctx.fx.scene) return ARMS;
  const N = 48, mk = (geo) => { const o = new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0x24323a }), N); o.frustumCulled = false; o.instanceMatrix.setUsage(THREE.DynamicDrawUsage); for (let i = 0; i < N; i++) { o.setMatrixAt(i, ZERO4); o.setColorAt(i, new THREE.Color(1, 1, 1)); } o.visible = false; ctx.fx.scene.add(o); return o; };
  ARMS = { scene: ctx.fx.scene, S: mk(new THREE.BoxGeometry(0.88, 0.88, 2.9).translate(0, 0, -1.95)), F: mk(new THREE.BoxGeometry(1.22, 1.15, 1.08)), N, i: 0, on: 0,
    list: Array.from({ length: N }, () => ({ t: 1, d: 1, o: V(), dir: V(), reach: 0, hit: true })) };
  return ARMS;
}
// one arm: from o, punching along dir, its fist reaching reach units before it comes back
function throwArm(ctx, o, dir, reach, cs, cf, d = 0.17) {
  const P = arms(ctx), k = P.i++ % P.N, it = P.list[k]; it.t = 0; it.d = d; it.o.copy(o); it.dir.copy(dir); it.reach = reach; it.hit = false;
  P.S.setColorAt(k, cs); P.F.setColorAt(k, cf); P.S.instanceColor.needsUpdate = P.F.instanceColor.needsUpdate = true; P.on = 1;
}
function moveArms(ctx, dt, onHit) {
  const P = ARMS; if (!P || !P.on) return; let live = 0;
  for (let k = 0; k < P.N; k++) {
    const it = P.list[k]; if (it.t >= it.d) { P.S.setMatrixAt(k, ZERO4); P.F.setMatrixAt(k, ZERO4); continue; }
    it.t += dt; const u = Math.min(1, it.t / it.d); live++;
    const ext = u < 0.42 ? out(u / 0.42) : 1 - 0.75 * (u - 0.42) / 0.58, sc = Math.min(1, u * 10) * (u > 0.75 ? 1 - (u - 0.75) / 0.25 : 1);
    if (!it.hit && u >= 0.42) { it.hit = true; if (onHit) onHit(it.o.clone().addScaledVector(it.dir, it.reach + 0.6), it.dir); }
    P3.copy(it.o).addScaledVector(it.dir, it.reach * ext); Q4.setFromUnitVectors(Z3, it.dir); S3.setScalar(Math.max(0.001, sc)); M4.compose(P3, Q4, S3);
    P.S.setMatrixAt(k, M4); P.F.setMatrixAt(k, M4);
  }
  P.S.instanceMatrix.needsUpdate = P.F.instanceMatrix.needsUpdate = true; P.S.visible = P.F.visible = live > 0; if (!live) P.on = 0;
}
function hideArms() { const P = ARMS; if (!P) return; for (let k = 0; k < P.N; k++) { P.list[k].t = P.list[k].d; P.S.setMatrixAt(k, ZERO4); P.F.setMatrixAt(k, ZERO4); } P.S.instanceMatrix.needsUpdate = P.F.instanceMatrix.needsUpdate = true; P.S.visible = P.F.visible = false; P.on = 0; }
// his own colours for the arms: sleeve and skin (white and ice if the model doesn't have them)
const armColors = (a) => { const ms = a.f.mats || []; return [ms[1] ? ms[1].color.clone().lerp(new THREE.Color(SKY), 0.15) : new THREE.Color(ICE), ms[0] ? ms[0].color.clone() : new THREE.Color(WHITE)]; };

function stepJabs(m, a, dt, ctx, once) {
  const { fx, mfx, awk, brt, H } = ctx, t = m.t, A = a.pos, f = m.f, s = side(f), W = mfx.spin, sd = m.side || 1, low = awk.low;
  const T0 = 0.2, TP = 0.58, TL = 0.82, TB = 2.25, TC = 2.42, TE = 3.15;
  const T = m.T, cs = m.cs || (m.cs = armColors(a));
  moveArms(ctx, dt, T ? (p, d) => { if (tk(m, 'ah', low ? 0.06 : 0.03)) { brt.spark(p, rnd(0.9, 1.5), 0.1, STAR, { kind: m._ah % 3 ? 0 : 2 }); if (m._ah % 2) W.wave(p, d, 0.3, 2, 0.14, WHITE, { thick: 0.18 }); } } : null);
  if (!T) {                                    // nobody there: the blur of fists at the air, his own camera
    if (once('in')) { shade(ctx, a, 0.25, SKY, 0.6); ctx.trail(a, 'armR', 0.7, WHITE); ctx.trail2(a, 'armL', 0.7, SKY); }
    A.x += f.x * 3 * dt * (t < 0.9 ? 1 : 0); A.z += f.z * 3 * dt * (t < 0.9 ? 1 : 0); ctx.collide(A); A.y = ctx.ground(A.x, A.z);
    if (t < 0.9) {
      if (tk(m, 'mv', low ? 0.06 : 0.03)) { const o = V(A.x, A.y + H * rnd(0.45, 0.75), A.z).addScaledVector(s, rnd(-1.6, 1.6)).addScaledVector(f, -0.5), d = f.clone().add(V(rnd(-0.12, 0.12), rnd(-0.1, 0.1), rnd(-0.12, 0.12))).normalize(); throwArm(ctx, o, d, rnd(2.6, 3.6), cs[0], cs[1], 0.15); }
      if (tk(m, 'sw', 0.12)) ctx.say('swing', 0.35, rnd(1.2, 1.5));
      const b = Math.floor(t / 0.045), u = (t / 0.045) % 1; a.override = jab(b % 2 ? 1 : -1, Math.sin(Math.PI * u)); return false;
    }
    if (once('end')) ctx.trailEnd(); a.override = blend(jab(1, 0.6), REST, ease(seg(t, 0.9, 1.25)));
    if (t < 1.25) return false; finish(a, m); return true;
  }
  const c = chest(T, 2.7), back = (TB - TL) > 0 ? 0.9 * seg(t, TL, TB) : 0;
  if (t < TB + 0.02) { T.pos.x = m.p0.x + f.x * back; T.pos.z = m.p0.z + f.z * back; ctx.collide(T.pos); T.pos.y = ctx.ground(T.pos.x, T.pos.z); }
  if (once('in')) { ctx.hud(false); shade(ctx, a, 0.25, SKY, 0.6); fx.big.dust(A, 4, 1.2, 6, 2.2); ctx.say('dash', 0.8, 1.1); }
  if (t < T0) {                                // in close, fast
    const k = out(t / T0); A.x = lerp(m.a0.x, m.p0.x - f.x * 3.1, k); A.z = lerp(m.a0.z, m.p0.z - f.z * 3.1, k); ctx.collide(A); A.y = ctx.ground(A.x, A.z);
    a.override = blend(REST, load(0.6), k); T.override = rocked(0, 0.4);
    if (tk(m, 'ds', 0.04)) awk.streak(V(A.x, A.y + rnd(1, 4), A.z).addScaledVector(s, rnd(-1, 1)), f.clone().negate(), rnd(4, 7), 0.3, 0.16, WHITE);
    film(ctx, m, 'rush', V(A.x + s.x * 7 * sd, A.y + 3.2, A.z + s.z * 7 * sd).addScaledVector(f, 1.5), V(A.x, A.y + 3, A.z).addScaledVector(f, 2), 56); return false;
  }
  A.x = T.pos.x - f.x * 3.1; A.z = T.pos.z - f.z * 3.1; ctx.collide(A); A.y = ctx.ground(A.x, A.z);
  if (t < TP) {                                // the panel: his fist drawn back against the rushing blue, shaking
    const u = seg(t, T0, TP), h = V(); a.override = load(0.6 + 0.5 * ease(u), 0.02 * Math.sin(t * 90)); a.f.hand.R.getWorldPosition(h); T.override = rocked(0, 0.5);
    if (once('panel')) { ctx.say('charge', 0.7, 1.5); fx.glow(a.f.hand.R, TP - T0 + 0.1, 2.6); ctx.trail(a, 'armR', 0.8, WHITE); ctx.trail2(a, 'armL', 0.8, SKY); }
    ctx.back(0, h, 60, f.clone().negate());
    if (tk(m, 'pl', low ? 0.05 : 0.025)) { const w = V(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).normalize(); awk.streak(h.clone().addScaledVector(w, rnd(1.6, 3)), w, rnd(2, 4), 0.08, 0.1, WHITE); }
    const rs = Math.sign((h.x - A.x) * s.x + (h.z - A.z) * s.z) || 1, mid = V(A.x, A.y + 3.3, A.z).addScaledVector(s, rs * 0.7).addScaledVector(f, 0.2);
    film(ctx, m, 'panel', mid.clone().addScaledVector(s, rs * lerp(5.2, 4.4, ease(u))).addScaledVector(f, 1.5).add(V(0, 0.7, 0)), mid, lerp(44, 38, u), 0, 0.08 * rs); return false;
  }
  if (t < TB) {
    // the barrage itself: his own arms a blur, and arms from all round punching in at them
    const b = Math.floor(t / 0.045), q = (t / 0.045) % 1; a.override = jab(b % 2 ? 1 : -1, Math.sin(Math.PI * q)); T.override = rocked(Math.floor(t / 0.07), 1.1);
    if (tk(m, 'ar', low ? 0.04 : 0.018)) for (let i = 0; i < (low ? 1 : 2); i++) {
      const v = V(rnd(-1, 1), rnd(-0.15, 1), rnd(-1, 1)).addScaledVector(f, -0.9).normalize(), o = c.clone().addScaledVector(v, rnd(4.6, 6.4)), aim = c.clone().add(V(rnd(-0.7, 0.7), rnd(-0.9, 0.7), rnd(-0.7, 0.7))), d = aim.sub(o), L = d.length();
      throwArm(ctx, o, d.divideScalar(L), L - 1.1, cs[0], cs[1], rnd(0.14, 0.2));
    }
    if (tk(m, 'd', 0.11)) { ctx.hit(T, 1, false, a); ctx.say('hit', 0.5, rnd(1.1, 1.45)); ctx.shake(0.12); if (m._d % 3 === 0) fx.burst(c, 3, 12, SKY, 1); }
    if (tk(m, 'cr', 0.22)) mfx.slash(c.clone().add(V(rnd(-0.6, 0.6), rnd(-0.5, 0.8), rnd(-0.6, 0.6))), rnd(0, TAU), rnd(5, 7.5), rnd(-0.9, 0.9), 0.22, m._cr % 2 ? WHITE : ICE);
    if (tk(m, 'sw', 0.09)) awk.streak(c.clone().add(V(rnd(-3, 3), rnd(0, 3), rnd(-3, 3))), V(rnd(-1, 1), rnd(-0.3, 0.3), rnd(-1, 1)).normalize(), rnd(5, 9), 0.4, 0.14, WHITE);
    if (tk(m, 'gh', 0.25)) W.ghost(a.f, 0.1, WHITE, 0.2);
    if (t < TL) {                              // first: low on the floor, looking up at them taking it
      film(ctx, m, 'low', V(T.pos.x + s.x * 3.6 * sd, T.pos.y + 0.6, T.pos.z + s.z * 3.6 * sd).addScaledVector(f, 1.6), c.clone().add(V(0, 0.8, 0)).addScaledVector(f, -0.8), 74, 0, -0.1 * sd);
    } else {                                   // then from up above them, slowly turning, arms coming in from everywhere
      const u = seg(t, TL, TB), w = m.yaw + Math.PI + sd * (0.7 + 0.9 * u), r = lerp(5, 6.5, u);
      ctx.dim(0.25 * c01(u * 4));
      film(ctx, m, 'above', V(c.x + Math.sin(w) * r, c.y + lerp(13, 15, u), c.z + Math.cos(w) * r), c.clone().add(V(0, -0.6, 0)), 66, 0, 0);
    }
    return false;
  }
  if (t < TC) {                                // a breath. The right fist goes back, everything flashes white
    if (once('cock')) { ctx.trailEnd(); fx.glow(a.f.hand.R, 0.3, 3); ctx.say('swingBig', 0.7, 0.85); }
    a.override = load(ease(seg(t, TB, TC))); T.override = rocked(1, 1.3); ctx.dim(0.25 * (1 - seg(t, TB, TC)));
    film(ctx, m, 'cock', V(A.x + s.x * 6 * sd, A.y + 3.6, A.z + s.z * 6 * sd).addScaledVector(f, 0.6), V(A.x, A.y + 3, A.z).addScaledVector(f, 1.6), 50); return false;
  }
  if (once('last')) {
    const p = c.clone().addScaledVector(f, -1); hideArms(); ctx.trail(a, 'armR', 1.6, WHITE);
    ctx.hit(T, 5, true, a); thud(ctx, p, f, 2.8); gust(ctx, p, f, 20, 1.4); fling(a, T, f, 70, 14, 2, ctx);
    fx.big.impact(p, 11, 0.4, WHITE); mfx.shock(V(A.x, A.y, A.z).addScaledVector(f, 2.5), 14, 0.4, WHITE); awk.tunnel(p, m.yaw, 30, 3.5, 0.4, WHITE); awk.star(p, 6, 0.3, WHITE);
    ctx.impact(); ctx.flash(0.35); ctx.slowmo(0.25, 0.4); ctx.shake(1); ctx.say('heavy', 1, 0.8);
  }
  if (t < TC + 0.07) ctx.back(2, V(A.x, A.y + 3, A.z), 60);
  if (t > TC + 0.3 && once('end')) ctx.trailEnd();
  a.override = blend(punch(1.05), REST, ease(seg(t, TC + 0.35, TE - 0.15)));
  if (t < TE - 0.3) film(ctx, m, 'away', V(A.x - f.x * 5 + s.x * 4 * sd, A.y + 4, A.z - f.z * 5 + s.z * 4 * sd), V(T.pos.x, Math.max(A.y + 3, T.pos.y + 2), T.pos.z), 60, 0.12);
  else { if (once('back')) ctx.hud(true); ctx.cine(null); }
  if (t < TE) return false;
  finish(a, m); return true;
}

// ---------- 2: Plain Punch ----------
// No tricks. A step in, the fist goes back, everything goes quiet for a moment, and one punch sends them across the map.
function stepPlain(m, a, dt, ctx, once) {
  const { fx, mfx, awk, H } = ctx, t = m.t, A = a.pos, f = m.f, W = mfx.spin, T = m.T, T0 = 0.16, TW = 0.6, TE = 1.3;
  if (t < T0) {
    if (once('in')) { shade(ctx, a, 0.25, SKY, 0.6); fx.big.dust(A, 4, 1.2, 6, 2.2); }
    const k = out(t / T0); if (T) { A.x = lerp(m.a0.x, m.p0.x - f.x * 3.3, k); A.z = lerp(m.a0.z, m.p0.z - f.z * 3.3, k); } else { A.x = m.a0.x + f.x * 3 * k; A.z = m.a0.z + f.z * 3 * k; }
    ctx.collide(A); A.y = ctx.ground(A.x, A.z); a.override = blend(REST, load(0.5), k); if (T) T.override = rocked(0, 0.4); return false;
  }
  if (t < TW) {                                // the wind gets pulled in toward his fist
    const u = seg(t, T0, TW); a.override = load(lerp(0.5, 1.1, ease(u))); if (T) T.override = rocked(0, 0.5);
    if (once('pull')) { fx.glow(a.f.hand.R, TW - T0 + 0.1, 3); ctx.say('charge', 0.55, 1.6); }
    if (tk(m, 'in', awk.low ? 0.09 : 0.05)) { const h = V(A.x, A.y + H * 0.55, A.z).addScaledVector(f, -1), w = V(rnd(-1, 1), rnd(-0.4, 0.8), rnd(-1, 1)).normalize(); awk.streak(h.clone().addScaledVector(w, 5), w.clone().negate(), 3.5, 0.25, 0.14, m._in % 2 ? WHITE : SKY); }
    return false;
  }
  if (once('hit')) {
    const p = T ? chest(T, 2.8).addScaledVector(f, -1) : V(A.x, A.y + H * 0.58, A.z).addScaledVector(f, 3.2); ctx.trail(a, 'armR', 2, WHITE);
    mfx.slash(p, m.yaw, 9, 0.05, 0.32, WHITE); gust(ctx, p, f, T ? 26 : 14, T ? 1.6 : 1); fx.big.impact(p, T ? 12 : 6, 0.4, WHITE); mfx.shock(V(A.x, A.y, A.z).addScaledVector(f, 3), 12, 0.35, WHITE); fx.big.dust(A, 6, 2, 10, 3);
    if (T) { ctx.hit(T, 12, true, a); thud(ctx, p, f, 3); ctx.impact(); fling(a, T, f, 74, 10, 2.2, ctx); ctx.hitstop(0.12); ctx.shake(0.9); ctx.flash(0.22); ctx.say('heavy', 1, 0.8); }
    else ctx.say('swingBig', 0.9, 0.75);
  }
  if (T && t < TW + 0.6 && tk(m, 'sc', 0.05)) fx.big.dust(T.pos, 2, 1, 5, 2.4);       // they scrape along the floor
  if (t > TW + 0.25 && once('end')) ctx.trailEnd();
  a.override = blend(punch(1.05), REST, ease(seg(t, TW + 0.3, TE)));
  if (t < TE) return false;
  finish(a, m); return true;
}

// ---------- 3: Gust Shove ----------
// Both palms out at once. A tunnel of wind runs ahead of him and blows everyone in it away.
function stepShove(m, a, dt, ctx, once) {
  const { fx, mfx, awk, H } = ctx, t = m.t, A = a.pos, f = m.f, W = mfx.spin, TS = 0.3, TE = 1.05, L = 20;
  A.copy(m.a0); A.y = ctx.ground(A.x, A.z);
  if (t < TS) { const u = ease(t / TS); a.override = blend(REST, sink(0.55), u); if (once('pull')) { ctx.say('swing', 0.6, 0.8); fx.glow(a.f.hand.R, 0.4, 2.2); fx.glow(a.f.hand.L, 0.4, 2.2); } return false; }
  if (once('push')) {
    const p = V(A.x, A.y + H * 0.55, A.z).addScaledVector(f, 1.8); ctx.say('dash', 1, 0.75); ctx.shake(0.5);
    awk.tunnel(p, m.yaw, L + 4, 3.4, 0.5, SKY); gust(ctx, p, f, L, 1.3); fx.big.impact(p, 7, 0.3, WHITE); mfx.shock(A, 10, 0.3, WHITE); fx.big.dust(A, 8, 2, 12, 3);
    for (const d of near(ctx, a, A, L + 3)) {
      const v = V(d.pos.x - A.x, 0, d.pos.z - A.z), r = v.length() || 1; if ((v.x * f.x + v.z * f.z) / r < 0.55) continue;
      v.divideScalar(r); ctx.hit(d, 7, true, a); thud(ctx, chest(d), v, 1.8, { stop: 0 }); fling(a, d, v.add(f).normalize(), 52, 12, 1.6, ctx);
    }
    ctx.hitstop(0.06);
  }
  a.override = blend(palm(1), REST, ease(seg(t, TS + 0.35, TE)));
  if (t < TE) return false;
  finish(a, m); return true;
}

// ---------- 4: Rising Hook ----------
// Drops low, then an uppercut straight up. They go up so high they're just a twinkle in the sky, then fall back down.
function stepHook(m, a, dt, ctx, once) {
  const { fx, mfx, awk, H } = ctx, t = m.t, A = a.pos, f = m.f, W = mfx.spin, T = m.T, T0 = 0.14, TD = 0.36, TE = 1.45;
  if (t < T0) { const k = out(t / T0); if (T) { A.x = lerp(m.a0.x, m.p0.x - f.x * 2.6, k); A.z = lerp(m.a0.z, m.p0.z - f.z * 2.6, k); } ctx.collide(A); A.y = ctx.ground(A.x, A.z); a.override = blend(REST, sink(0.6), k); if (once('in')) shade(ctx, a, 0.25, SKY, 0.6); if (T) T.override = rocked(0, 0.4); return false; }
  if (t < TD) { a.override = sink(lerp(0.6, 1, ease(seg(t, T0, TD)))); if (once('low')) { fx.glow(a.f.hand.R, 0.35, 2.6); ctx.say('swingBig', 0.6, 1.1); } if (T) T.override = rocked(1, 0.6); return false; }
  if (once('up')) {
    const p = T ? chest(T, 2.2).addScaledVector(f, -0.8) : V(A.x, A.y + H * 0.7, A.z).addScaledVector(f, 1.6); ctx.trail(a, 'armR', 1.6, WHITE);
    awk.fan(A, 9, 0.32, WHITE); fx.ring(A, 8, 0.35, SKY); fx.big.dust(A, 8, 2, 10, 2.8); fx.cracks(A, 0.6);
    for (let i = 0; i < 4; i++) W.wave(V(p.x, A.y + 0.8 + i * 2.2, p.z), UP, 0.6, 3.4 - i * 0.5, 0.36, i % 2 ? SKY : WHITE, { wait: i * 0.05, vel: V(0, 22, 0), thick: 0.24 });
    if (T) { ctx.hit(T, 8, true, a); thud(ctx, p, UP, 2.2); awk.column(T.pos, 1.3, 34, 0.3, WHITE); fling(a, T, V(f.x * 0.06, 0, f.z * 0.06), 3, 86, 2.4, ctx); m.up = T; } else ctx.say('swingBig', 0.7, 1.2);
  }
  // the twinkle once they're right up there
  if (m.up && t > TD + 0.9 && once('star')) { const p = chest(m.up, 2); ctx.awk.star(p, 5, 0.45, WHITE); ctx.brt.spark(p, 2, 0.3, STAR); ctx.say('charge', 0.4, 2); }
  if (t > TD + 0.3 && once('end')) ctx.trailEnd();
  a.override = blend(fistSky(1), REST, ease(seg(t, TD + 0.45, TE)));
  if (t < TE) return false;
  finish(a, m); return true;
}

// ---------- awakening: Serious Gale ----------
// The wind goes still around him. Seen from behind, he turns his head over his shoulder and his eyes catch the light.
// Black: one brush paints his mark, a ring of wind with a slash through it. Black again, his fist, close, squeezing,
// lines rushing off it and two glints running over the knuckles. The air he's been holding goes out at once, then pours back
// into his fist, and he throws one punch: a white frame, and a tunnel of wind rips a trench straight across the arena.
// the fist for the close-up: our fighters have no fingers, so this one is built for the shot. Knuckles face +z
let FIST = null;
function fistModel(ctx) {
  if (FIST && FIST.scene === ctx.fx.scene) return FIST;
  const g = new THREE.Group(), skin = new THREE.MeshLambertMaterial({ color: 0xc58c62 }), cuff = new THREE.MeshLambertMaterial({ color: 0x1d5f9a }), line = new THREE.LineBasicMaterial({ color: 0x0c1822 });
  const box = (w, h, d, x, y, z, mat, ry = 0) => { const geo = new THREE.BoxGeometry(w, h, d), o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); o.rotation.y = ry; o.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo), line)); g.add(o); return o; };
  box(2.15, 1.75, 1.5, 0, 0, 0, skin);                                                  // back of the hand
  for (let i = 0; i < 4; i++) { const x = -0.8 + i * 0.535; box(0.5, 0.66, 0.85, x, 0.43, 1.08, skin); box(0.5, 0.6, 0.72, x, -0.24, 1.02, skin); }   // two rows of knuckles
  box(1.25, 0.56, 0.58, -0.38, -0.52, 1.5, skin, -0.08);                                  // the thumb across the front
  box(1.95, 1.65, 1.3, 0, 0, -1.35, cuff);                                               // his sleeve
  g.visible = false; ctx.fx.scene.add(g); FIST = { scene: ctx.fx.scene, g, skin, cuff, glow: new THREE.Color(SKY) }; return FIST;
}
const dressFist = (F, a) => { const ms = a.f.mats || []; if (ms[0]) F.skin.color.copy(ms[0].color); if (ms[1]) F.cuff.color.copy(ms[1].color); };
// look back over the shoulder: sd says which side the camera is on
const glance = (k, sd) => (P) => { bow(0.3)(P); P.torso.y = lerp(-0.35, 0.12, k) * sd; P.head.y = lerp(-1.05, 0.3, k) * sd; P.head.x = lerp(0.35, -0.05, k); P.armR.x = -0.25 * k; P.armR.b = 0.9 * k; P.armR.z = -0.1; };
function stepFocus(m, a, dt, ctx, once) {
  const { fx, mfx, awk, brt, H } = ctx, t = m.t, A = a.pos, f = m.f, s = side(f), W = mfx.spin, sd = m.side || 1, g = m.g, at = around(m, m.a0, g), low = awk.low;
  const T1 = 0.9, T2 = 2.25, T3 = 3.65, T4 = 5.05, TP = 6.55, TE = 9.5;
  A.copy(m.a0); a.yaw = m.yaw; a.spinX = 0;
  if (once('in')) {
    ctx.hud(false); ctx.say('charge', 1, 0.6); fx.ring(A, 12, 0.5, SKY);
    for (const d of near(ctx, a, A, 26)) { const v = toward(A, d.pos); fling(a, d, v, 40, 16, 1.4, ctx); }
  }
  const face = () => { const h = V(); a.f.j.head.getWorldPosition(h); return h; };
  if (t < T1) {                                // the air rushes in and everything goes still
    const u = seg(t, 0, T1); a.override = blend(REST, bow(1), ease(c01(u * 2))); ctx.dim(0.25 * u);
    if (tk(m, 'pf', low ? 0.12 : 0.06)) { const w = rnd(0, TAU), r = rnd(6, 10); awk.puff(A.x + Math.cos(w) * r, g + rnd(0.2, 2.4), A.z + Math.sin(w) * r, -Math.cos(w) * 9, rnd(0, 1.5), -Math.sin(w) * 9, 0.4, rnd(1.2, 2), 0.5, 5, 0.5, 1); }
    if (tk(m, 'rg', 0.3)) W.wave(V(A.x, g + 0.3, A.z), UP, 10, 1.5, 0.3, SKY, { thick: 0.18 });
    film(ctx, m, 'low', at(lerp(10, 7.5, ease(u)), 1.2, 5 * sd), at(0, lerp(3, 3.6, u)), 52, 0, 0.04 * sd); return false;
  }
  if (t < T2) {                                // from behind him: he turns his head over his shoulder at you, and his eyes light
    const u = seg(t, T1, T2), k = ease(c01((u - 0.2) / 0.35)); a.override = glance(k, sd); ctx.dim(0.35);
    const cam = V(A.x, g + 4.1, A.z).addScaledVector(f, lerp(3.4, 2.6, ease(u))).addScaledVector(s, 1.3 * sd), h = face();
    if (k > 0.85) { const e = cam.clone().sub(h).normalize(), r = V(e.z, 0, -e.x).normalize(); if (once('eyes')) { a.f.auraTarget = 2; ctx.say('charge', 0.8, 1.7); ctx.shake(0.2); ctx.hitstop(0.05); }
      if (tk(m, 'ey', 0.05)) for (const q of [0.2, -0.2]) brt.spark(h.clone().addScaledVector(e, 0.62).addScaledVector(r, q).add(V(0, 0.42, 0)), 0.32 + 0.12 * Math.random(), 0.07, [0x5fd8ff, 0xcff6ff, 0xffffff], { kind: 2 }); }
    if (tk(m, 'wd', low ? 0.1 : 0.05)) awk.puff(h.x + s.x * 5 * sd, h.y + rnd(-1.5, 1), h.z + s.z * 5 * sd, -s.x * 14 * sd, rnd(-1, 1), -s.z * 14 * sd, 0.3, 0.9, 0.35, 5, 0.35, 0);
    film(ctx, m, 'turn', cam, h.clone().add(V(0, 0.3, 0)), lerp(40, 32, ease(u)), 0, 0.05 * sd); return false;
  }
  if (t < T3) {                                // black, and the brush paints his mark
    const u = seg(t, T2, T3); a.override = glance(1, sd);
    if (once('card')) { ctx.say('heavy', 0.8, 0.55); ctx.shake(0.3); }
    ctx.paint(c01(u / 0.72), 1);
    if (once('stroke2') || (u > 0.47 && once('stroke3'))) ctx.say('swing', 0.9, u > 0.47 ? 0.7 : 0.55);
    film(ctx, m, 'turn', V(A.x, g + 4.1, A.z).addScaledVector(f, 2.6).addScaledVector(s, 1.3 * sd), face().add(V(0, 0.3, 0)), 32); return false;
  }
  if (t < T4) {                                // his fist, close, on black: lines rushing off it, two glints running over the knuckles
    const u = seg(t, T3, T4), F = fistModel(ctx), P = V(A.x, g + 320, A.z);       // shot up in the empty sky where nothing else is in frame
    a.override = clench(1);
    if (once('fist')) { ctx.unpaint(); ctx.say('charge', 1, 0.9); ctx.shake(0.25); dressFist(F, a); F.g.visible = true; }
    const q = ease(u); F.g.position.copy(P); F.g.rotation.set(0.05 * Math.sin(t * 61) * c01(u * 3), m.yaw + 0.5 * sd + 0.04 * Math.sin(t * 47), 0.04 * Math.sin(t * 73) * c01(u * 3));
    F.skin.emissive.copy(F.glow).multiplyScalar(0.03 + 0.1 * q * Math.max(0, Math.sin(t * 9)));
    ctx.back(3, P, 60);
    const s2 = side(V(Math.sin(F.g.rotation.y), 0, Math.cos(F.g.rotation.y))), fw = V(Math.sin(F.g.rotation.y), 0, Math.cos(F.g.rotation.y));
    const cam = P.clone().addScaledVector(fw, lerp(5.4, 4.2, q)).addScaledVector(s2, -2.4 * sd).add(V(0, lerp(2.2, 1.6, q), 0)), e = cam.clone().sub(P).normalize(), r = V(e.z, 0, -e.x).normalize(), up = r.clone().cross(e).normalize();
    if (tk(m, 'ln', low ? 0.04 : 0.018)) { const w = rnd(0, TAU), d = r.clone().multiplyScalar(Math.cos(w)).addScaledVector(up, Math.sin(w)); awk.streak(P.clone().addScaledVector(d, rnd(2.2, 3.2)), d, rnd(3, 7), 0.07, 0.13, m._ln % 4 ? WHITE : SKY); }
    for (let i = 0; i < 2; i++) { const v = (u * 1.5 + i * 0.5) % 1; if (tk(m, 'gl' + i, 0.035)) brt.spark(F.g.localToWorld(V(lerp(-0.95, 0.95, v), 0.78, 1.5)), 0.55, 0.06, [0x5fd8ff, 0xe6fbff, 0xffffff], { kind: 2 }); }
    if (u > 0.82 && once('tight')) { ctx.say('heavy', 0.7, 1.2); ctx.shake(0.5); W.wave(F.g.localToWorld(V(0, 0, 1.6)), fw, 0.4, 3, 0.22, WHITE, { thick: 0.16 }); brt.spark(F.g.localToWorld(V(0, 0.3, 1.6)), 2.2, 0.15, STAR); }
    film(ctx, m, 'fist', cam, P.clone().add(V(0, 0.1, 0)), lerp(40, 33, q), 0, -0.09 * sd); return false;
  }
  if (once('burst')) {                         // out it all goes, and the air starts pouring back in to his fist
    ctx.unpaint(); if (FIST) FIST.g.visible = false; ctx.awake(); const p = at(0), c = V(A.x, g + 3, A.z);
    mfx.blast(p, 22, WHITE); mfx.shock(p, 50, 0.7, SKY); awk.dome(c, 12, 0.45, ICE); awk.column(p, 4, 80, 0.6, WHITE);
    fx.cracks(p, 1.6); awk.rocks(p, 10, 26, 0.6); fx.big.dust(p, 12, 5, 20, 5); for (let i = 0; i < 3; i++) W.wave(c, UP, 2 + i, 20 + i * 8, 0.5, i % 2 ? SKY : WHITE, { wait: i * 0.09, thick: 0.3 });
    mfx.gale(a.f.spin, 0.7, 14, ICE); ctx.slam(V(p.x, 0, p.z), 8, 1.2); ctx.flash(0.6); ctx.shake(1.6); ctx.hitstop(0.1); ctx.say('slam', 1, 0.7);
    for (const d of near(ctx, a, A, 8)) { const v = toward(A, d.pos); fling(a, d, v, 30, 12, 1.2, ctx); }
  }
  if (t < T4 + 0.06) ctx.back(2, V(A.x, g + 3, A.z), 60);
  const fist = () => { const h = V(); a.f.hand.R.getWorldPosition(h); return h; };
  if (t < TP) {                                // the fist comes back. Wind pulled in from everywhere, the floor breaking up under him
    const u = seg(t, T4, TP); m.aura = u < 0.3 ? undefined : 0.6; a.override = blend(blend(clench(1), wide(1.1), snap(c01(u * 8))), load(1.2, 0.03 * Math.sin(t * 50) * u), ease(seg(u, 0.25, 0.6)));
    const h = fist();
    if (u > 0.25 && tk(m, 'in', low ? 0.04 : 0.016)) { const w = V(rnd(-1, 1), rnd(-0.5, 1), rnd(-1, 1)).normalize(); awk.streak(h.clone().addScaledVector(w, rnd(7, 14)), w.clone().negate(), rnd(4, 8), 0.28, 0.14, m._in % 3 ? WHITE : SKY); }
    if (u > 0.25 && tk(m, 'pl', low ? 0.1 : 0.05)) { const w = m.yaw + Math.PI / 2 * sd * -1 + rnd(-1.6, 1.6), r = rnd(12, 18); awk.puff(A.x + Math.sin(w) * r, g + rnd(0.3, 2), A.z + Math.cos(w) * r, -Math.sin(w) * 24, rnd(0, 2), -Math.cos(w) * 24, 0.4, 1.1, 0.5, 5, 0.45, 1); }
    if (u > 0.4 && once('crk')) { fx.cracks(A, 1.2); ctx.say('charge', 1, 0.75); awk.plates(A, 4, 0.5, 2); }
    if (u > 0.75 && once('hush')) { ctx.slowmo(0.35, 0.4); ctx.say('heavy', 0.6, 1.4); }
    ctx.dim(0.15 + 0.4 * seg(u, 0.3, 1)); ctx.shake(0.05 + 0.4 * u * u);
    if (u < 0.3) film(ctx, m, 'out', at(lerp(15, 20, out(u * 3)), lerp(3.5, 6, out(u * 3)), 10 * sd), at(0, 4.2), 68, 0, 0);
    else film(ctx, m, 'pull', at(lerp(-1, -2, u), 3.6, lerp(11, 9.5, u) * sd), at(2.5, 3.2), lerp(54, 46, ease(seg(u, 0.3, 1))), 0, -0.04 * sd);
    return false;
  }
  // the punch. one white frame, and a tunnel of wind tears straight across the arena, ripping the floor up as it goes
  const e = t - TP, L = 150, D = L * out(Math.min(1, e / 1.5)), p0 = V(A.x, g + 3.2, A.z).addScaledVector(f, 2); m.aura = 0.5;
  if (once('punch')) {
    ctx.dim(0); ctx.trail(a, 'armR', 2.6, WHITE); ctx.impact(); ctx.grade(4, 1, 60, { snap: true, p: 1 }); ctx.hitstop(0.16); ctx.flash(0.9); ctx.shake(3); ctx.slowmo(0.45, 0.4);
    thud(ctx, p0, f, 4); gust(ctx, p0, f, 70, 4); awk.tunnel(p0, m.yaw, L + 10, 9, 1.4, WHITE); mfx.slash(p0, m.yaw, 18, 0.05, 0.5, WHITE); awk.star(p0, 16, 0.4, WHITE); fx.big.impact(p0, 24, 0.6, WHITE);
    for (let i = 0; i < 8; i++) W.wave(p0.clone().addScaledVector(f, 4 + i * 16), f, 3, 16 - i, 0.5, i % 2 ? SKY : WHITE, { wait: i * 0.05, thick: 0.3 });
    awk.streak(V(A.x, g + 46, A.z).addScaledVector(f, 110), f, 220, 3, 1.6, WHITE); awk.streak(V(A.x, g + 44, A.z).addScaledVector(f, 110), f, 200, 1.4, 1.4, SKY);
    ctx.brt.clouds(V(A.x, g + 120, A.z).addScaledVector(f, 90), 120, 3.5);
    mfx.shock(A, 40, 0.6, WHITE); fx.big.dust(A, 14, 5, 24, 5); awk.billow(A, 10, 5, 26, 5, 1.2, 5, 4); ctx.slam(V(A.x, 0, A.z), 8, 1.4);
    ctx.say('slam', 1, 0.55); ctx.say('heavy', 1, 0.6); ctx.say('dash', 1, 0.5);
  }
  if (e > 0.18 && once('clear')) ctx.grade(0, 0, 60, { snap: true });
  if (e < 1.6 && D > 4 && tk(m, 'tr', low ? 0.1 : 0.05)) {     // the trench it digs, running away from him
    const q = V(A.x, g, A.z).addScaledVector(f, D), w = 4 + D * 0.06; q.y = ctx.ground(q.x, q.z);
    fx.cracks(q, 1.9); awk.rocks(q, low ? 4 : 8, 30, 0.7); for (const sg of [-1, 1]) fx.big.dust(q.clone().addScaledVector(s, sg * w), 3, 3, 12, 4.5);
    if (m._tr % 2 === 0) { awk.plates(q, 5, 0.7, 2.6); ctx.slam(V(q.x, 0, q.z), 7, 1.2); }
    if (tk(m, 'tw', 0.1)) W.wave(V(q.x, g + 3, q.z), f, 2, 10, 0.35, WHITE, { thick: 0.24 });
  }
  if (!m.got) m.got = new Set();
  for (const d of ctx.others) {                // everyone it reaches, once, goes with it
    if (d === a || m.got.has(d) || !open(d, null)) continue;
    const vx = d.pos.x - A.x, vz = d.pos.z - A.z, along = vx * f.x + vz * f.z, lat = Math.abs(vx * s.x + vz * s.z);
    if (along < -2 || along > D + 3 || lat > 7 + along * 0.15 || Math.abs(d.pos.y - A.y) > 14) continue;
    m.got.add(d); ctx.hit(d, 18, true, a); thud(ctx, chest(d), f, 2, { stop: 0 }); fling(a, d, f, 110, 26, 2.6, ctx);
  }
  if (e > 0.5 && once('end')) ctx.trailEnd();
  a.override = blend(punch(1.1), REST, ease(seg(t, TE - 0.7, TE - 0.1)));
  if (e < 0.3) film(ctx, m, 'hit', at(1.5, 3.2, 9 * sd), at(8, 3.2), 64, 0, 0.03 * sd);
  else if (e < 1.55) film(ctx, m, 'chase', at(Math.max(4, D - 26), 10, 16 * sd), at(D + 8, 2), 64, 0.15, 0);
  else if (t < TE - 0.3) {                    // him, from low in front, arm still out, the wind still tearing past him
    if (tk(m, 'wp', low ? 0.06 : 0.03)) awk.streak(V(A.x, g + rnd(0.5, 6), A.z).addScaledVector(f, rnd(2, 10)).addScaledVector(s, rnd(-4, 4)), f, rnd(6, 12), 0.2, 0.2, m._wp % 2 ? WHITE : SKY);
    film(ctx, m, 'hero', at(9, 1.8, 10 * sd), at(0.5, lerp(3.2, 3.5, seg(t, TP + 1.55, TE))), lerp(52, 46, seg(t, TP + 1.55, TE)), 0.2, 0.04 * sd);
  }
  else { if (once('back')) ctx.hud(true); ctx.cine(null); }
  if (t < TE) return false;
  finish(a, m); return true;
}

// ---------- awakened 1: Earth Splitter ----------
// Fist over his head, then straight down into the floor. A crack races away from him, throwing the ground up as it goes.
function stepSplit(m, a, dt, ctx, once) {
  const { fx, mfx, awk, H } = ctx, t = m.t, A = a.pos, f = m.f, W = mfx.spin, TP = 0.42, RUN = 0.55, L = 44, TE = TP + RUN + 0.5, g = m.g;
  A.copy(m.a0); A.y = ctx.ground(A.x, A.z);
  if (t < TP) { a.override = blend(REST, fistSky(1), ease(seg(t, 0, TP * 0.8))); if (once('up')) { fx.glow(a.f.hand.R, TP + 0.1, 3); ctx.say('charge', 0.6, 1.2); } return false; }
  if (once('hit')) { const p = V(A.x, g, A.z).addScaledVector(f, 2.4); quake(ctx, p, 0.9); ctx.say('slam', 1, 0.85); m.got = new Set(); }
  const d = 3 + (L - 3) * seg(t, TP, TP + RUN);
  if (t < TP + RUN && tk(m, 'rn', awk.low ? 0.06 : 0.035)) {
    const p = V(A.x, 0, A.z).addScaledVector(f, d); ctx.collide(p); p.y = ctx.ground(p.x, p.z);
    awk.rocks(p, 3, 18, 0.55); fx.debris(p, 3, 0.8); fx.big.dust(p, 2, 1.4, 6, 2.6); fx.cracks(p, 0.65); awk.fan(p, 5, 0.22, ICE); if (m._rn % 2) W.wave(V(p.x, p.y + 0.4, p.z), UP, 0.6, 4.5, 0.26, WHITE, { thick: 0.2 }); ctx.shake(0.18); if (m._rn % 3 === 0) ctx.say('land', 0.6, rnd(0.7, 0.9));
    for (const v of near(ctx, a, p, 4.6)) if (!m.got.has(v)) { m.got.add(v); ctx.hit(v, 14, true, a); thud(ctx, chest(v), UP, 2, { stop: 0 }); fling(a, v, V(f.x * 0.3, 0, f.z * 0.3), 14, 38, 2, ctx); }
  }
  a.override = blend(ground(1), REST, ease(seg(t, TP + 0.4, TE)));
  if (t < TE) return false;
  finish(a, m); return true;
}

// ---------- awakened 2: Slab Toss ----------
// Digs his fingers into the floor, rips up a whole slab of it, lifts it over his head and throws it.
let slabs = null;
function slab(ctx) {
  if (!slabs) {
    const g = new THREE.BoxGeometry(7, 1, 7), mat = new THREE.MeshLambertMaterial({ color: 0x9fa2ab, flatShading: true });
    slabs = [0, 1].map(() => { const s = new THREE.Mesh(g, mat); s.visible = false; s.castShadow = true; ctx.fx.scene.add(s); return { m: s, busy: false }; });
  }
  const s = slabs.find((x) => !x.busy) || slabs[0]; s.busy = true; return s;
}
function stepFlip(m, a, dt, ctx, once) {
  const { fx, mfx, awk, H } = ctx, t = m.t, A = a.pos, f = m.f, s = side(f), TD = 0.4, TL = 0.85, TT = 1.05, MAX = 2.6, g = m.g;
  A.copy(m.a0); A.y = ctx.ground(A.x, A.z);
  const S = m.S || (m.S = slab(ctx)), o = S.m, home = V(A.x, g, A.z).addScaledVector(f, 4);
  const smash = (p) => {                       // it hits something and comes apart
    if (m.hit) return; m.hit = t; o.visible = false; S.busy = false; p.y = Math.max(p.y, ctx.ground(p.x, p.z));
    quake(ctx, p, 1.1); awk.rocks(p, 18, 30, 0.9); fx.debris(p, 20, 1.2); fx.big.dust(p, 10, 3, 14, 3.4); fx.big.impact(V(p.x, p.y + 1.5, p.z), 10, 0.4, WHITE);
    for (const v of near(ctx, a, p, 8)) { const d = toward(p, v.pos); ctx.hit(v, 18, true, a); thud(ctx, chest(v), d, 2.2, { stop: 0 }); fling(a, v, d.lengthSq() ? d : f, 34, 20, 2, ctx); }
  };
  if (t < TD) {                                // fingers in, the floor cracks round a square in front of him
    a.override = blend(REST, sink(1), ease(t / TD)); if (once('dig')) { fx.cracks(home, 1.3); ctx.say('heavy', 0.6, 0.7); ctx.shake(0.3); }
    if (tk(m, 'cr', 0.12)) fx.debris(home, 3, 0.5); return false;
  }
  if (once('rip')) { o.visible = true; fx.big.dust(home, 10, 3, 10, 3); fx.debris(home, 12, 1); awk.rocks(home, 8, 16, 0.6); ctx.slam(V(home.x, 0, home.z), 4, 0.6); ctx.say('slam', 0.9, 0.7); ctx.shake(0.6); }
  if (t < TT) {                                // up it comes, over his head
    const u = ease(seg(t, TD, TL)), w = seg(t, TL, TT), top = V(A.x, g + H + 2.2, A.z).addScaledVector(f, -0.3 * w);
    o.position.lerpVectors(home, top, u); o.position.y += 0.5; o.rotation.set(0, m.yaw, 0); o.rotateX(-1.2 * Math.sin(Math.PI * u) - 0.25 * w);
    a.override = blend(sink(1), carry(1, 0), u); if (w > 0) a.override = (P) => { carry(1, 0)(P); P.torso.x = -0.35 * w; P.bx = -0.12 * w; P.head.x = -0.3 * w; };
    if (tk(m, 'fl', 0.08)) fx.debris(o.position, 2, 0.3); return false;
  }
  if (once('throw')) { m.sv = f.clone().multiplyScalar(58).add(V(0, 7, 0)); m.p = o.position.clone(); ctx.say('swingBig', 1, 0.6); gust(ctx, V(A.x, g + H, A.z).addScaledVector(f, 2), f, 12, 1); fx.big.dust(A, 6, 2, 9, 2.6); }
  if (!m.hit) {
    m.sv.y -= 40 * dt; m.p.addScaledVector(m.sv, dt); o.position.copy(m.p); o.rotateX(9 * dt);
    if (tk(m, 'tr', 0.05)) ctx.awk.streak(m.p.clone(), m.sv.clone().normalize().negate(), 6, 1, 0.2, ICE);
    const hitBody = near(ctx, a, m.p, 4.5).length > 0, gy = ctx.ground(m.p.x, m.p.z), wall = (() => { const q = m.p.clone(); ctx.collide(q); return Math.hypot(q.x - m.p.x, q.z - m.p.z) > 0.2; })();
    if (hitBody || m.p.y < gy + 0.6 || wall || t > MAX - 0.4) smash(m.p.clone());
  }
  a.override = blend(palm(1), REST, ease(seg(t, TT + 0.3, TT + 0.8)));
  if (t < (m.hit ? Math.max(TT + 0.8, m.hit + 0.3) : MAX)) return false;
  if (!m.hit) smash(o.position.clone());
  finish(a, m); return true;
}

// ---------- awakened 3: Gale Barrage ----------
// Rooted to the spot, so many punches that it's a wall of fists coming at them, then one that sends them flying.
function stepStorm(m, a, dt, ctx, once) {
  const { fx, mfx, awk, brt, H } = ctx, t = m.t, A = a.pos, f = m.f, s = side(f), W = mfx.spin, T = m.T, sd = m.side || 1, T0 = 0.22, TB = 2.05, TC = 2.28, TE = 3.1, low = awk.low;
  if (!T) { if (t < 0.4) { a.override = jab(1, Math.sin(Math.PI * t / 0.4)); return false; } finish(a, m); return true; }
  const X = m.X || (m.X = { a: m.a0.clone(), p: m.p0.clone() }), back = 7 * ease(seg(t, T0, TB)), P0 = V(X.p.x + f.x * back, 0, X.p.z + f.z * back); ctx.collide(P0); P0.y = ctx.ground(P0.x, P0.z);
  if (t < TC + 0.05) { T.pos.copy(P0); A.x = P0.x - f.x * 3.2; A.z = P0.z - f.z * 3.2; if (t < T0) { const k = out(t / T0); A.x = lerp(X.a.x, A.x, k); A.z = lerp(X.a.z, A.z, k); } ctx.collide(A); A.y = ctx.ground(A.x, A.z); }
  const mid = V((A.x + T.pos.x) / 2, A.y, (A.z + T.pos.z) / 2), at = (b, y, q = 0) => V(mid.x + f.x * b + s.x * q, mid.y + y, mid.z + f.z * b + s.z * q);
  if (once('in')) { ctx.hud(false); shade(ctx, a, 0.3, SKY, 0.7); ctx.trail(a, 'armR', 1, WHITE); ctx.trail2(a, 'armL', 1, SKY); }
  if (t < TB) {
    const b = Math.floor(t / 0.04), u = (t / 0.04) % 1; a.override = t < T0 ? blend(REST, jab(1, 0.4), out(t / T0)) : jab(b % 2 ? 1 : -1, Math.sin(Math.PI * u), 0.1); T.override = rocked(Math.floor(t / 0.08), 1.1);
    if (t > T0) {
      ctx.back(0, chest(T), 70, f);
      if (tk(m, 'v', low ? 0.04 : 0.02)) for (let i = 0; i < 2; i++) { const o = V(A.x, A.y + H * rnd(0.4, 0.8), A.z).addScaledVector(s, rnd(-1.2, 1.2)).addScaledVector(f, 1), d = f.clone().add(V(rnd(-0.25, 0.25), rnd(-0.15, 0.2), rnd(-0.25, 0.25))).normalize(); awk.streak(o, d, rnd(5, 8), 0.6, 0.12, (m._v + i) % 3 ? WHITE : SKY); }
      if (tk(m, 'sp', low ? 0.08 : 0.045)) brt.spark(chest(T, rnd(1.6, 3.6)).addScaledVector(f, -0.8).addScaledVector(s, rnd(-1, 1)), rnd(0.8, 1.5), 0.1, STAR);
      if (tk(m, 'd', 0.09)) { ctx.hit(T, 1, false, a); ctx.say('hit', 0.5, rnd(1.1, 1.45)); ctx.shake(0.12); }
      if (tk(m, 'wv', 0.16)) W.wave(chest(T, 2.8).addScaledVector(f, -1), f, 0.6, 4.5, 0.22, m._wv % 2 ? SKY : WHITE, { thick: 0.24 });
      if (tk(m, 'gh', 0.2)) W.ghost(a.f, 0.1, WHITE, 0.22);
    }
    film(ctx, m, 'side', at(lerp(-1.5, 1, t / TB), 3.4, 12 * sd), at(0.5, 3), lerp(58, 50, t / TB), 0, 0.04 * sd); return false;
  }
  if (t < TC) { if (once('cock')) { ctx.trailEnd(); fx.glow(a.f.hand.R, 0.35, 3); ctx.say('swingBig', 0.7, 0.85); } a.override = load(ease(seg(t, TB, TC))); T.override = rocked(1, 1.3); ctx.back(0, chest(T), 70, f); film(ctx, m, 'side', at(1, 3.4, 12 * sd), at(0.5, 3), 50); return false; }
  if (once('last')) {
    const p = chest(T, 2.8).addScaledVector(f, -1); ctx.trail(a, 'armR', 2, WHITE); ctx.hit(T, 8, true, a); thud(ctx, p, f, 3.2); ctx.impact(); fling(a, T, f, 76, 16, 2.3, ctx);
    gust(ctx, p, f, 30, 1.8); awk.tunnel(p, m.yaw, 40, 4, 0.5, WHITE); fx.big.impact(p, 14, 0.45, WHITE); mfx.shock(T.pos, 16, 0.4, WHITE); ctx.slowmo(0.3, 0.35); ctx.shake(1.1); ctx.flash(0.3); ctx.say('heavy', 1, 0.75);
  }
  if (t > TC + 0.25 && once('end')) ctx.trailEnd();
  a.override = blend(punch(1.05), REST, ease(seg(t, TC + 0.3, TE)));
  if (t < TE - 0.3) film(ctx, m, 'after', V(A.x - f.x * 8 + s.x * 3 * sd, A.y + 4.5, A.z - f.z * 8 + s.z * 3 * sd), V(A.x + f.x * 12, A.y + 3, A.z + f.z * 12), 60);
  else { if (once('back')) ctx.hud(true); ctx.cine(null); }
  if (t < TE) return false;
  finish(a, m); return true;
}

// ---------- awakened 4: Sky Fall ----------
// One jump and he's so high you can see the whole map. He punches down at it again and again, the air comes down
// like rain, then he follows it down himself.
function stepSky(m, a, dt, ctx, once) {
  const { fx, mfx, awk, brt, H } = ctx, t = m.t, A = a.pos, f = m.f, s = side(f), W = mfx.spin, sd = m.side || 1, g = m.g, low = awk.low;
  const TL = 0.35, TA = 1.25, TR = 2.35, TD = 3.65, TI = 4.1, TE = 5.3, TOP = 150, R = 34;
  const X = m.X || (m.X = (() => { const p = (m.aim && Math.hypot(m.aim.pos.x - m.a0.x, m.aim.pos.z - m.a0.z) < 40 ? m.aim.pos : m.a0.clone().addScaledVector(f, 12)).clone(); ctx.collide(p); p.y = ctx.ground(p.x, p.z); return p; })());
  const at = (b, y, q = 0) => V(X.x + f.x * b + s.x * q, g + y, X.z + f.z * b + s.z * q);
  if (once('in')) ctx.hud(false);
  if (t < TL) { A.copy(m.a0); a.override = blend(REST, sink(1), ease(t / TL)); film(ctx, m, 'crouch', V(A.x - f.x * 9 + s.x * 5 * sd, g + 2, A.z - f.z * 9 + s.z * 5 * sd), V(A.x, g + 3, A.z), 60); return false; }
  if (once('jump')) { const p = m.a0; mfx.blast(p, 16, WHITE); mfx.shock(p, 26, 0.5, SKY); awk.column(p, 2.4, 60, 0.4, WHITE); fx.big.dust(p, 12, 3, 16, 4); fx.cracks(p, 1.3); awk.rocks(p, 10, 26, 0.6); ctx.slam(V(p.x, 0, p.z), 6, 0.9); ctx.shake(1); ctx.say('slam', 1, 0.9); ctx.trail(a, 'legR', 1.4, WHITE); }
  if (t < TA) {                                // straight up past the trees and the walls
    const u = out(seg(t, TL, TA)); A.set(lerp(m.a0.x, X.x, u), lerp(m.a0.y, g + TOP, u), lerp(m.a0.z, X.z, u)); a.yaw = m.yaw; a.override = tuck; a.spinX = -TAU * ease(seg(t, TL, TA));
    if (tk(m, 'sh', 0.05)) { shade(ctx, a, 0.3, SKY, 0.6); awk.streak(V(A.x + rnd(-3, 3), A.y - 4, A.z + rnd(-3, 3)), UP.clone().negate(), 12, 0.4, 0.25, WHITE); }
    film(ctx, m, 'up', V(m.a0.x - f.x * 7 + s.x * 4 * sd, g + 1.5, m.a0.z - f.z * 7 + s.z * 4 * sd), V(A.x, A.y + 2, A.z), lerp(60, 74, u)); return false;
  }
  a.spinX = 0;
  if (t < TR) {                                // up there: the whole map underneath him. He draws his fist back
    const u = seg(t, TA, TR); A.set(X.x, g + TOP + 1.5 * Math.sin(u * Math.PI), X.z); a.yaw = m.yaw; a.spinX = 1.25 * ease(c01(u * 2));
    a.override = blend(tuck, load(1.1), ease(c01(u * 2.5))); if (once('top')) { ctx.trailEnd(); W.wave(V(A.x, A.y + 2, A.z), UP, 1, 9, 0.45, WHITE, { thick: 0.2 }); ctx.say('charge', 0.8, 1.2); ctx.slowmo(0.3, 0.6); }
    if (u > 0.55 && once('glint')) { fx.glow(a.f.hand.R, TR - t + 0.2, 4); brt.spark(V(A.x, A.y + 2, A.z), 2.5, 0.3, STAR); }
    film(ctx, m, 'aerial', V(X.x - f.x * 14, g + TOP + lerp(26, 18, ease(u)), X.z - f.z * 14), V(X.x + f.x * 10, g + TOP * 0.35, X.z + f.z * 10), 80, 0, 0); return false;
  }
  if (t < TD) {                                // punches down at the map. The air comes down like rain
    const u = seg(t, TR, TD), b = Math.floor(t / 0.06), q = (t / 0.06) % 1; A.set(X.x, g + TOP, X.z); a.spinX = 1.25; a.override = pound(b % 2 ? 1 : -1, Math.sin(Math.PI * q));
    if (once('rain')) { ctx.say('dash', 1, 0.6); ctx.trail(a, 'armR', 1.2, WHITE); ctx.trail2(a, 'armL', 1.2, SKY); m.tickN = 0; }
    if (tk(m, 'rn', low ? 0.045 : 0.022)) for (let i = 0; i < (low ? 1 : 2); i++) { const w = rnd(0, TAU), r = R * Math.sqrt(Math.random()), p = V(X.x + Math.cos(w) * r, 0, X.z + Math.sin(w) * r); p.y = ctx.ground(p.x, p.z); const d = p.clone().sub(A), L = d.length(); d.divideScalar(L); awk.streak(A.clone().addScaledVector(d, rnd(2, L - 10)), d, rnd(22, 38), low ? 0.8 : 1.1, 0.24, (m._rn + i) % 3 ? WHITE : SKY); }
    if (tk(m, 'gd', low ? 0.1 : 0.05)) { const w = rnd(0, TAU), r = R * Math.sqrt(Math.random()), p = V(X.x + Math.cos(w) * r, 0, X.z + Math.sin(w) * r); p.y = ctx.ground(p.x, p.z); fx.big.dust(p, 2, 1.4, 6, 2.6); W.wave(V(p.x, p.y + 0.3, p.z), UP, 0.5, 4, 0.25, WHITE, { thick: 0.2 }); if (m._gd % 2) fx.cracks(p, 0.5); ctx.shake(0.2); if (m._gd % 3 === 0) ctx.say('land', 0.6, rnd(0.8, 1.1)); }
    if (tk(m, 'dm', 0.3)) for (const d of near(ctx, a, X, R + 2)) { ctx.hit(d, 2, false, a); d.hurtT = d.hurtMax = 0.35; d.vel.set(0, 0, 0); thud(ctx, chest(d), UP.clone().negate(), 1, { stop: 0 }); }
    if (u < 0.5) film(ctx, m, 'aerial2', V(X.x - f.x * 18 + s.x * 9 * sd, g + TOP + 8, X.z - f.z * 18 + s.z * 9 * sd), V(X.x + f.x * 4, g + TOP - 26, X.z + f.z * 4), 78);
    else film(ctx, m, 'rain', at(-6, 2.5, 18 * sd), at(4, 34), 78, 0, 0.05 * sd);
    return false;
  }
  if (t < TI) {                                // and he comes down after it, head first
    const u = seg(t, TD, TI), k = u * u; A.set(X.x, g + TOP * (1 - k) + 0.5, X.z); a.spinX = Math.PI * 0.98; a.override = plunge(0.2 * Math.sin(t * 50));
    if (once('dive')) { ctx.trailEnd(); ctx.say('dash', 1, 0.7); ctx.trail(a, 'armR', 2, WHITE); }
    if (tk(m, 'mt', 0.03)) { W.ghost(a.f, 0.2, SKY, 0.6); awk.streak(V(A.x + rnd(-1.5, 1.5), A.y + 4, A.z + rnd(-1.5, 1.5)), UP, 14, 0.6, 0.2, WHITE); }
    if (tk(m, 'mr', 0.07)) W.wave(V(A.x, A.y - 1, A.z), UP, 1, 4.5, 0.25, WHITE, { thick: 0.25 });
    film(ctx, m, 'down', at(-8, 2.5, 14 * sd), V(A.x, Math.max(g + 4, A.y), A.z), lerp(72, 62, u)); return false;
  }
  if (once('crash')) {
    ctx.trailEnd(); const p = V(X.x, g, X.z); A.copy(p);
    mfx.shock(p, 74, 0.8, WHITE); mfx.shock(p, 44, 0.6, SKY); mfx.blast(p, 30, ICE); fx.big.impact(V(p.x, g + 2, p.z), 22, 0.7, WHITE); fx.big.craterRocks(p, 18, 8, 15); fx.debris(p, 30, 1.4); fx.cracks(p, 2.4);
    fx.big.dust(p, 16, 7, 26, 6); fx.big.smoke(p, 12, 6, 8); awk.billow(p, 12, 6, 26, 6, 1.3, 2, 4); awk.rocks(p, 20, 36, 1); awk.plates(p, 7, 0.8, 3); awk.dome(V(p.x, g + 3, p.z), 18, 0.5, WHITE); awk.column(p, 6, 100, 0.6, WHITE);
    ctx.slam(V(p.x, 0, p.z), 10, 2); ctx.flash(0.9); ctx.shake(2.6); ctx.hitstop(0.14); ctx.impact(); ctx.slowmo(0.4, 0.4); ctx.say('slam', 1, 0.6);
    for (const d of near(ctx, a, p, R + 4)) { const v = toward(p, d.pos); ctx.hit(d, 22, true, a); fling(a, d, v.lengthSq() ? v : f, 40, 30, 2.2, ctx); }
  }
  const u = seg(t, TI, TE); A.set(X.x, g, X.z); a.spinX = 0; a.yaw = m.yaw;
  a.override = blend(sink(1.1), REST, ease(seg(u, 0.35, 1)));
  if (u < 0.75) film(ctx, m, 'crater', at(lerp(20, 26, u), lerp(7, 10, u), 14 * sd), at(0, 3), 66); else { if (once('back')) ctx.hud(true); ctx.cine(null); }
  if (t < TE) return false;
  finish(a, m); return true;
}

// ---------- his finisher: Last Gale ----------
// Everything goes quiet. One step in, the fist comes back slowly, a single white frame, and they're gone over the horizon.
export function stepGaleFinish(m, a, dt, ctx, once) {
  const { fx, mfx, awk, H } = ctx, t = m.t, A = a.pos, f = m.f, s = side(f), T = m.T, sd = m.side || 1, T0 = 0.24, TW = 0.95, TE = 2.7;
  const at = (b, y, q = 0) => V(m.p0.x + f.x * b + s.x * q, m.g + y, m.p0.z + f.z * b + s.z * q);
  if (once('touch')) { ctx.hud(false); ctx.trailEnd(); T.f.flash(); ctx.hitstop(0.06); ctx.shake(0.4); ctx.say('heavy', 0.8, 1.1); shade(ctx, a, 0.3, SKY, 0.7); }
  if (t < TW) {
    const k = out(seg(t, 0, T0)), u = seg(t, T0, TW); A.x = lerp(m.a0.x, m.p0.x - f.x * 3.2, k); A.z = lerp(m.a0.z, m.p0.z - f.z * 3.2, k); ctx.collide(A); A.y = ctx.ground(A.x, A.z);
    T.pos.copy(m.p0); T.override = rocked(0, 0.6 + 0.3 * u); a.override = blend(REST, load(1.15), ease(u)); ctx.dim(0.7 * u);
    if (t > T0 && once('pull')) { fx.glow(a.f.hand.R, TW - T0 + 0.1, 3.4); ctx.say('charge', 0.6, 1.4); ctx.slowmo(0.5, 0.55); }
    if (t > T0 && tk(m, 'in', awk.low ? 0.08 : 0.04)) { const h = V(A.x, A.y + H * 0.55, A.z).addScaledVector(f, -1), w = V(rnd(-1, 1), rnd(-0.4, 0.8), rnd(-1, 1)).normalize(); awk.streak(h.clone().addScaledVector(w, 6), w.clone().negate(), 4.5, 0.25, 0.14, m._in % 2 ? WHITE : SKY); }
    film(ctx, m, 'over', at(-3.2 - 6, 5.2, 4.4 * sd), at(0.3, 3.2), lerp(50, 40, ease(u)), 0, -0.04 * sd); return false;
  }
  if (once('hit')) {
    const p = chest(T, 2.8).addScaledVector(f, -1); ctx.trail(a, 'armR', 2.4, WHITE); ctx.hit(T, FIN_DMG, true, a); fling(a, T, f, 120, 20, 2.6, ctx);
    ctx.impact(); ctx.grade(4, 1, 60, { snap: true, p: 1 }); thud(ctx, p, f, 3.4); gust(ctx, p, f, 40, 2); awk.tunnel(p, m.yaw, 70, 4.5, 0.6, WHITE); mfx.slash(p, m.yaw, 12, 0.05, 0.4, WHITE); awk.star(p, 9, 0.35, WHITE);
    fx.big.impact(p, 16, 0.5, WHITE); mfx.shock(V(A.x, A.y, A.z).addScaledVector(f, 3), 22, 0.5, WHITE); fx.big.dust(A, 10, 3, 14, 3.4); ctx.shake(1.4); ctx.hitstop(0.14); ctx.flash(0.4); ctx.say('heavy', 1, 0.7);
  }
  if (t > TW + 0.16 && once('clear')) ctx.grade(0, 0, 60, { snap: true });
  if (t < TW + 0.6 && tk(m, 'sc', 0.05)) fx.big.dust(T.pos, 2, 1, 5, 2.4);
  if (t > TW + 0.3 && once('end')) ctx.trailEnd();
  ctx.dim(0.7 * (1 - seg(t, TW, TW + 0.8)));
  a.override = blend(punch(1.05), REST, ease(seg(t, TW + 0.6, TE - 0.2)));
  if (t < TW + 0.75) film(ctx, m, 'side', at(lerp(2, 6, seg(t, TW, TW + 0.75)), 4.6, 13 * sd), V(T.pos.x, Math.max(m.g + 3, T.pos.y + 2), T.pos.z), 62);
  else if (t < TE - 0.35) film(ctx, m, 'gone', V(A.x - f.x * 6 + s.x * 2 * sd, A.y + 4.6, A.z - f.z * 6 + s.z * 2 * sd), V(A.x + f.x * 40, A.y + 6, A.z + f.z * 40), 58);
  else { if (once('back')) ctx.hud(true); ctx.cine(null); }
  if (t < TE) return false;
  finish(a, m); a.pos.y = ctx.ground(a.pos.x, a.pos.z); return true;
}

// someone else's game cancelled a Slab Toss half way: don't leave the slab hanging in the air
export function dropSlab(m) { if (m && m.S) { m.S.m.visible = false; m.S.busy = false; } if (m && m.kind === 'jabs') hideArms(); if (m && m.kind === 'focus' && FIST) FIST.g.visible = false; }

export const GALE_STEP = { jabs: stepJabs, plain: stepPlain, shove: stepShove, hook: stepHook, focus: stepFocus, split: stepSplit, flip: stepFlip, storm: stepStorm, skyfall: stepSky };
