// Wildstone: a fighter made of rock with a forest growing on him. He breaks the floor open under people, ties them up in
// vines, rips boulders out of the ground and throws them, and shuts them in jaws of stone. Awakened, Old Grove, a giant of
// rock and trees, gets up out of the ground behind him (stone-giant.mjs).
// This file: his four normal moves. They keep the player's own camera. His finishers are in moves-stone-finish.mjs, the
// awakening and awakened moves in moves-stone-awake.mjs, and what they're all built from is in stone-kit.mjs.
// Works like moves.mjs: each step function returns true when the move is over.
import * as THREE from '/vendor/three/three.module.min.js';
import { c01, ease, out, lerp, seg, V, TAU, fling, finish, rocked } from './move-util.mjs?v=3';
import { blend, REST, rnd, UP } from './garoku-kit.mjs?v=1';
import { tk, chest, side, hand, handL, can, near, inLine, spot, away, grab, caught } from './rift-kit.mjs?v=3';
import { LEAFY, PALE, MOSS, smack, crash, burst, gather, cut, line, dropAll, floorAt, stomp, earth, heave, hurl, sweep, yank, clap, stuck } from './stone-kit.mjs?v=1';
import { stepStoneFinish } from './moves-stone-finish.mjs?v=1';
import { STONE_AWAKE_STEP } from './moves-stone-awake.mjs?v=1';

export { stepStoneFinish };
export const STONE_MOVES = [
  { kind: 'faultline', name: 'Fault Line', cd: 8, miss: 8, range: 34, free: true, full: true },
  { kind: 'vineslam', name: 'Vine Lash', cd: 10, miss: 7, range: 30, free: true, full: true },
  { kind: 'boulder', name: 'Boulder Toss', cd: 11, miss: 9, range: 38, free: true, full: true },
  { kind: 'rockjaws', name: 'Stone Jaws', cd: 12, miss: 9, range: 36, free: true, full: true },
];
export const STONE_AWAKE = [
  { kind: 'rootstorm', name: 'Root Storm', cd: 11, miss: 11, range: 60, free: true, full: true },
  { kind: 'grovefist', name: 'Grove Fist', cd: 13, miss: 13, range: 80, free: true, full: true },
  { kind: 'thornwood', name: 'Thornwood', cd: 14, miss: 14, range: 70, free: true, full: true },
  { kind: 'mountain', name: 'Mountain Fall', cd: 22, miss: 22, range: 160, free: true, full: true },
];
const E = new THREE.Euler(), Q = new THREE.Quaternion();
const turn = (o, yaw, pitch = 0, roll = 0) => o.q.setFromEuler(E.set(pitch, yaw, roll, 'YXZ'));

// ================= 1: Fault Line =================
// He stamps, and the floor splits open in a straight line in front of him: rock spikes coming up one after another, faster
// than you can run, carrying everyone they catch along on top. At the end one huge spike throws them all up in the air.
function stepFaultline(m, a, dt, ctx, once) {
  const { sfs, mfx } = ctx, t = m.t, A = a.pos, f = m.f, s = side(f), T0 = 0.32, N = 13, GAP = 2.45, IV = 0.045, D0 = 2.4, TB = T0 + N * IV, TE = TB + 0.55;
  A.copy(m.a0); A.y = ctx.ground(A.x, A.z); a.f.stoneHot = 1;
  if (t < T0) { a.override = t < 0.2 ? blend(REST, stomp(0), ease(seg(t, 0, 0.2))) : blend(stomp(0), stomp(1), out(seg(t, 0.2, T0))); if (once('in')) ctx.say('rustle', 0.5, 1.2); return false; }
  if (once('go')) { sfs.patch(A, 3.6, 1.6); sfs.chips(V(A.x, A.y + 0.5, A.z), 12, 15, 0.22, { dir: UP, wide: 1.4 }); mfx.shock(A, 9, 0.35, PALE); ctx.slam(V(A.x, 0, A.z), 3, 0.5); ctx.say('slam', 0.9, 1.25); ctx.say('crack', 1, 0.9); ctx.shake(0.6); }
  a.override = t < TB ? stomp(1) : blend(stomp(1), REST, ease(seg(t, TB, TE)));
  if (t < TB) {
    const u = seg(t, T0, TB), d = D0 + GAP * (N - 1) * u, p = V(A.x + f.x * d, 0, A.z + f.z * d); p.y = ctx.ground(p.x, p.z); m.P = p;
    const i = line(ctx, m, 'a', T0, V(A.x + f.x * D0, 0, A.z + f.z * D0), f, N, GAP, 1, 3.4, IV, { grow: 1.6 });
    grab(m, a, inLine(ctx, a, A, f, d + 1.5, 3.6)); let j = 0; const L = caught(m);
    for (const v of L) { const q = (j++ % 3 - (L.length > 1 ? 1 : 0)) * 2; v.pos.set(p.x + f.x * 0.8 + s.x * q, p.y + 1.6 + 1.4 * Math.abs(Math.sin(t * 17 + j)), p.z + f.z * 0.8 + s.z * q); ctx.collide(v.pos); v.override = rocked(Math.floor(t * 11), 1.3); }
    if (i >= 0 && i % 3 === 0) for (const v of L) { ctx.hit(v, 2, false, a); smack(ctx, chest(v, 1.6), UP, 0.9); }
    return false;
  }
  if (once('end')) {
    const pe = V(A.x + f.x * (D0 + GAP * (N - 1) + 2), 0, A.z + f.z * (D0 + GAP * (N - 1) + 2)); grab(m, a, near(ctx, a, pe, 4.5)); burst(ctx, pe, 2.3, 12, { lean: 0.12, dir: m.yaw, dur: 1.5, up: 0.12 }); crash(ctx, pe, 0.85, { ring: false }); ctx.say('heavy', 1, 0.85);
    for (const v of caught(m)) { ctx.hit(v, 8, true, a); smack(ctx, chest(v, 2.4), UP, 2.2); fling(a, v, f, 24, 44, 2.2, ctx); } m.more = [];
  }
  if (t < TE) return false; finish(a, m); return true;
}

// ================= 2: Vine Lash =================
// Two vines whip out of his fists. Whoever they catch gets wound up in them, swung over his head and slammed into the
// floor on one side, then the other, then right in front of him hard enough to bounce.
function stepVineslam(m, a, dt, ctx, once) {
  const { sfs } = ctx, t = m.t, A = a.pos, f = m.f, s = side(f), T0 = 0.17, L = 30, SPD = 100;
  A.copy(m.a0); A.y = ctx.ground(A.x, A.z); a.f.stoneHot = 1;
  if (t < T0) { a.override = blend(REST, yank(0), ease(seg(t, 0, T0))); if (once('in')) ctx.say('rustle', 0.8, 1.15); return false; }
  const hR = hand(a), hL = handL(a);
  if (!m.at) {                                // the vines on their way out (or back, if they missed)
    if (once('out')) { ctx.say('swing', 1, 0.8); ctx.say('rustle', 1, 0.9); }
    a.override = yank(0); m.d = Math.max(0, (m.d || 0) + (m.back ? -SPD * 1.4 : SPD) * dt); const g = m.aim && can(m.aim, a) ? chest(m.aim, 2.6).sub(hR) : null;
    if (!m.dir) m.dir = g && g.length() < L + 4 ? g.normalize() : f.clone(); else if (g && !m.back && g.length() < L + 4) m.dir.lerp(g.normalize(), 1 - Math.exp(-dt * 8)).normalize();
    const tip = hR.clone().addScaledVector(m.dir, m.d); sfs.vine(0, hR, tip, 0.2, { tip: 0.55, amp: 0.35 }); sfs.vine(1, hL, tip.clone().add(V(0, 0.4, 0)), 0.2, { tip: 0.55, amp: 0.45 }); if (tk(m, 'lv', 0.07)) sfs.leaves(tip, 1, 4, 0.4);
    if (m.back) { if (m.d > 0) return false; finish(a, m); return true; }
    const v = ctx.others.find((d) => can(d, a) && chest(d, 2.6).distanceTo(tip) < 2.8);
    if (v) { m.at = t; grab(m, a, [v, ...near(ctx, a, v.pos, 4)]); m.from = v.pos.clone(); ctx.say('rustle', 1, 0.7); ctx.hit(v, 2, false, a); smack(ctx, chest(v), m.dir, 0.8); sfs.leaves(chest(v), 10, 10, 0.5); }
    else if (m.d > L || tip.y < ctx.ground(tip.x, tip.z)) m.back = true; return false;
  }
  const k = t - m.at, SL = 0.34, P = [V(A.x + f.x * 6 - s.x * 6.5, 0, A.z + f.z * 6 - s.z * 6.5), V(A.x + f.x * 6 + s.x * 6.5, 0, A.z + f.z * 6 + s.z * 6.5), V(A.x + f.x * 7.5, 0, A.z + f.z * 7.5)], n = Math.min(2, Math.floor(k / SL)), u = c01((k - n * SL) / (SL * 0.75)), TE = SL * 3 + 0.4;
  for (const p of P) { ctx.collide(p); p.y = ctx.ground(p.x, p.z); }
  const L0 = caught(m), from = n ? P[n - 1] : m.from, to = P[n], hy = n === 2 ? 11 : 7.5, c = V(lerp(from.x, to.x, u), lerp(from.y, to.y, u) + hy * Math.sin(Math.PI * u) + 0.2, lerp(from.z, to.z, u));
  if (k < SL * 3) {
    let j = 0; for (const v of L0) { const w = j * 2.3, o = j++ ? 1.5 : 0; v.pos.set(c.x + Math.cos(w) * o, c.y, c.z + Math.sin(w) * o); v.override = stuck(t); v.spinX = n === 2 ? -TAU * u : 0; }
    const v0 = L0[0]; if (v0) { const q = chest(v0, 2.4); sfs.vine(0, hR, q, 0.2, { amp: 0.3, tip: 0.3 }); sfs.vine(1, hL, q.clone().add(V(0, 0.3, 0)), 0.2, { amp: 0.35, tip: 0.3 }); sfs.coil(2, V(v0.pos.x, v0.pos.y + 0.6, v0.pos.z), 1.05, 3.4, 0.13, { turns: 4, grow: out(c01(k / 0.2)), yaw: t * 0.5 }); if (L0[1]) sfs.vine(3, hR, chest(L0[1], 2.4), 0.16, { amp: 0.3 }); if (L0[2]) sfs.vine(4, hL, chest(L0[2], 2.4), 0.16, { amp: 0.3 }); }
    a.override = n === 2 ? hurl(ease(u)) : sweep(n ? 1 : -1, ease(u)); a.yaw = m.yaw + (n === 2 ? 0 : (n ? 0.5 : -0.5) * Math.sin(Math.PI * u));
    if (u >= 1 && once('s' + n)) {
      const big = n === 2; crash(ctx, to, big ? 1.25 : 0.7, { ring: big }); for (const v of L0) { v.pos.y = ctx.ground(v.pos.x, v.pos.z); v.spinX = 0; ctx.hit(v, big ? 10 : 3, big, a); smack(ctx, chest(v, 1), V(0, -1, 0), big ? 2.2 : 1.2); }
      if (big) { for (const v of L0) fling(a, v, f, 26, 24, 2.2, ctx); m.more = []; sfs.leaves(V(to.x, to.y + 2, to.z), 24, 18, 0.6); }
    }
    if (u > 0.2 && u < 0.3 && once('w' + n)) { ctx.say('swingBig', 0.9, 0.8 + 0.1 * n); ctx.say('rustle', 0.6, 1); }
    return false;
  }
  a.override = blend(hurl(1), REST, ease(seg(k, SL * 3, TE))); a.yaw = m.yaw;
  if (k < TE) return false; finish(a, m); return true;
}

// ================= 3: Boulder Toss =================
// He puts both hands on the floor and pulls a boulder up out of it, lifts it over his head and throws it. Where it comes
// down the ground breaks open in a ring of spikes, and it smashes.
function stepBoulder(m, a, dt, ctx, once) {
  const { sfs, mfx } = ctx, t = m.t, A = a.pos, f = m.f, T0 = 0.24, T1 = 0.66, R = 2.6;
  if (!m.P) { m.P = spot(m, ctx, 38, 22); m.D = Math.hypot(m.P.x - m.a0.x, m.P.z - m.a0.z); m.TF = 0.22 + m.D / 95; }
  const TH = T1 + m.TF, TE = TH + 0.45, B0 = floorAt(ctx, V(m.a0.x + m.f.x * 2.8, 0, m.a0.z + m.f.z * 2.8)), over = V(m.a0.x - f.x * 0.3, m.a0.y + 7.6, m.a0.z - f.z * 0.3);
  A.copy(m.a0); A.y = ctx.ground(A.x, A.z); a.f.stoneHot = 1;
  if (t < T0) { a.override = blend(REST, earth(0.8), ease(seg(t, 0, T0 * 0.7))); if (once('in')) { sfs.patch(B0, 3.4, 1.4); ctx.say('rumble', 0.6, 1.5); } if (tk(m, 'ch', 0.06)) sfs.chips(B0, 3, 8, 0.18, { dir: UP }); return false; }
  if (once('rip')) { m.o1 = sfs.stone(V(B0.x, B0.y - R, B0.z), R, 'boulder'); ctx.say('crack', 1, 0.8); ctx.say('heavy', 0.6, 1.3); sfs.chips(V(B0.x, B0.y + 0.5, B0.z), 16, 17, 0.3, { dir: UP, wide: 1.2 }); sfs.leaves(B0, 6, 9, 0.5); ctx.slam(V(B0.x, 0, B0.z), 2.5, 0.5); ctx.shake(0.45); }
  const o = m.o1; if (o) turn(o, m.yaw + t * 2.2, t < T1 ? 0.3 * Math.sin(t * 3) : -(t - T1) * 9);
  if (t < T1) {
    const u = seg(t, T0, T1), up = out(seg(u, 0, 0.32)), q = V(B0.x, B0.y - R + (R + 0.4) * up, B0.z); o.p.lerpVectors(q, over, ease(seg(u, 0.32, 1)));
    a.override = u < 0.32 ? earth(0.8) : blend(earth(0.8), heave(1), ease(seg(u, 0.32, 0.85))); if (u > 0.6) ctx.shake(0.12); return false;
  }
  if (t < TH) {
    const u = seg(t, T1, TH), to = V(m.P.x, m.P.y + R * 0.7, m.P.z); o.p.lerpVectors(over, to, u); o.p.y += (3 + m.D * 0.16) * Math.sin(Math.PI * u) * (1 - u * 0.4);
    a.override = blend(heave(1, 0.3), hurl(1), out(seg(t, T1, T1 + 0.14))); if (once('throw')) { ctx.say('swingBig', 1, 0.6); ctx.say('dash', 0.7, 0.7); mfx.spin.wave(over, f, 0.5, 4, 0.25, PALE, { thick: 0.16 }); }
    if (tk(m, 'tr', ctx.awk.low ? 0.08 : 0.04)) { sfs.chips(o.p, 2, 4, 0.22, { g: 0.6 }); if (m._tr % 3 === 0) sfs.leaves(o.p, 1, 3, 0.45); } return false;
  }
  if (once('hit')) {
    const P = m.P; sfs.drop(o); m.o1 = null; crash(ctx, P, 1.45); sfs.chips(V(P.x, P.y + 2, P.z), 26, 26, 0.6, { dur: 1.4 }); sfs.hit(V(P.x, P.y + 2.4, P.z), 6, 0.32, 13); ctx.impact();
    for (const v of near(ctx, a, P, 7.5)) { ctx.hit(v, 16, true, a); smack(ctx, chest(v), away(P, v.pos), 1.8); fling(a, v, away(P, v.pos), 34, 22, 2.2, ctx); }
  }
  a.override = blend(hurl(1), REST, ease(seg(t, TH, TE)));
  if (t < TE) return false; dropAll(ctx, m); finish(a, m); return true;
}

// ================= 4: Stone Jaws =================
// Two walls of rock full of teeth come up either side of them and bite shut. While they're stuck he jumps, wraps both
// fists in a boulder on the way up, and brings it down on top of them, jaws and all.
function stepRockjaws(m, a, dt, ctx, once) {
  const { sfs, mfx } = ctx, t = m.t, A = a.pos, f = m.f, s = side(f), T0 = 0.2, T1 = 0.4, T2 = 0.55, TU = 1.0, TD = 1.16, TE = 1.7, J = 3.5, TOP = 12;
  if (!m.P) m.P = spot(m, ctx, 36, 16); const P = m.P, X = floorAt(ctx, V(P.x - f.x * 2.2, 0, P.z - f.z * 2.2)); a.f.stoneHot = 1;
  if (t < T0) { A.copy(m.a0); a.override = blend(REST, clap(0), ease(seg(t, 0, T0))); if (once('in')) { sfs.patch(P, 5, 2.2); ctx.say('rumble', 0.8, 1.2); } if (tk(m, 'ch', 0.05)) sfs.chips(V(P.x + rnd(-3, 3), P.y + 0.3, P.z + rnd(-3, 3)), 2, 8, 0.2, { dir: UP }); return false; }
  if (once('up')) { m.o1 = sfs.stone(P, J, 'jaw'); m.o2 = sfs.stone(P, J, 'jaw'); grab(m, a, near(ctx, a, P, 5.5)); for (const v of caught(m)) { ctx.hit(v, 3, false, a); } ctx.say('crack', 1, 0.75); ctx.say('slam', 0.7, 1.3); sfs.chips(V(P.x, P.y + 1, P.z), 18, 18, 0.28, { dir: UP, wide: 1.3 }); ctx.shake(0.5); }
  const rise = out(seg(t, T0, T1)), cl = seg(t, T1, T2) ** 2;
  if (m.o1) [m.o1, m.o2].forEach((o, i) => { const q = i ? 1 : -1, d = lerp(6, 1.5, cl); o.p.set(P.x + s.x * q * d, P.y - J * 1.4 * (1 - rise) - 0.2, P.z + s.z * q * d); turn(o, Math.atan2(-s.x * q, -s.z * q), -lerp(0.55, 0.02, cl) + (cl >= 1 ? 0.04 * Math.sin(t * 40) : 0)); o.hot = cl >= 1 ? 0.6 : 0; });
  for (const v of caught(m)) { v.pos.set(P.x, P.y + 0.3 * rise, P.z); v.override = cl >= 1 ? stuck(t) : rocked(Math.floor(t * 9), 1); }
  if (cl >= 1 && once('bite')) { ctx.say('crack', 1, 0.6); ctx.say('heavy', 0.9, 1); ctx.shake(0.7); ctx.hitstop(0.05); sfs.hit(V(P.x, P.y + 3.4, P.z), 3, 0.22, 10); sfs.chips(V(P.x, P.y + 3, P.z), 14, 14, 0.24); for (const v of caught(m)) { ctx.hit(v, 5, false, a); } }
  if (t < TU) {                               // up into the air
    const u = seg(t, T0 + 0.1, TU); A.set(lerp(m.a0.x, X.x, ease(u)), lerp(m.a0.y, X.y, u) + TOP * Math.sin(Math.PI * 0.5 * out(u)), lerp(m.a0.z, X.z, ease(u))); a.grounded = false; a.yaw = m.yaw; a.spinX = t > T1 ? -TAU * ease(seg(t, T1, TU - 0.12)) : 0;
    a.override = t < T0 + 0.1 ? clap(0) : blend(clap(0), heave(1, 0.2), ease(seg(t, T0 + 0.1, T1 + 0.15))); if (once('jump')) { ctx.say('jump', 1, 0.8); ctx.say('dash', 0.8, 0.8); mfx.shock(m.a0, 6, 0.3, PALE); }
    if (t > T1 + 0.05) { const h = hand(a).lerp(handL(a), 0.5); if (!m.o3) { m.o3 = sfs.stone(h, 0.4, 'boulder'); ctx.say('crack', 0.8, 1.1); } m.o3.p.copy(h).add(V(0, 0.6, 0)); m.o3.r = lerp(0.4, 1.7, out(seg(t, T1 + 0.05, TU - 0.1))); turn(m.o3, m.yaw + t * 4); gather(ctx, m, m.o3.p, 4, 3); } return false;
  }
  if (t < TD) {                               // and down
    const u = seg(t, TU, TD); A.set(X.x, X.y + TOP * (1 - u * u), X.z); a.spinX = 0; a.override = hurl(ease(u)); const h = hand(a).lerp(handL(a), 0.5); m.o3.p.copy(h).addScaledVector(f, 1); m.o3.r = 1.8; turn(m.o3, m.yaw, -u * 2);
    if (once('down')) { ctx.say('swingBig', 1, 0.6); cut(ctx, V(A.x, A.y + 3, A.z), m.yaw, 5, 1.5, 1.5, 0.26); } return false;
  }
  if (once('smash')) {
    sfs.drop(m.o1); sfs.drop(m.o2); sfs.drop(m.o3); m.o1 = m.o2 = m.o3 = null; crash(ctx, P, 1.5); sfs.chips(V(P.x, P.y + 2, P.z), 30, 28, 0.55, { dur: 1.4 }); sfs.hit(V(P.x, P.y + 2.6, P.z), 6.4, 0.32, 13); ctx.impact();
    for (const v of caught(m)) { v.pos.y = ctx.ground(v.pos.x, v.pos.z); ctx.hit(v, 10, true, a); smack(ctx, chest(v, 1.2), V(0, -1, 0), 2.4); fling(a, v, away(X, v.pos), 10, 26, 2.4, ctx); } m.more = [];
  }
  A.copy(X); ctx.collide(A); A.y = ctx.ground(A.x, A.z); a.grounded = true; a.override = blend(hurl(1), REST, ease(seg(t, TD + 0.2, TE)));
  if (t < TE) return false; dropAll(ctx, m); finish(a, m); return true;
}

export const STONE_STEP = { faultline: stepFaultline, vineslam: stepVineslam, boulder: stepBoulder, rockjaws: stepRockjaws, ...STONE_AWAKE_STEP };
