// Water Spirit: a fighter made of water. He pushes the tide at people, drops the sea on them, shuts them in bubbles and
// melts into the floor to come up underneath them. Awakened, the Deep One comes up behind him (sea-spirit.mjs).
// This file: his four normal moves. They keep the player's own camera. His finishers are in moves-water-finish.mjs, the
// awakening and awakened moves in moves-water-awake.mjs, and what they're all built from is in water-kit.mjs.
// Works like moves.mjs: each step function returns true when the move is over.
import { c01, ease, out, lerp, seg, V, TAU, hold, fling, finish, rocked } from './move-util.mjs?v=3';
import { blend, REST, rnd, UP, punch, palm, fistSky, sink, round } from './garoku-kit.mjs?v=1';
import { tk, chest, side, hand, handL, can, near, inLine, spot, away, grab, caught } from './rift-kit.mjs?v=3';
import { DEEP, SEA, AQUA, FOAM, SW, smack, crash, melt, gather, cut, dropAll, draw, lift, hammer, drift } from './water-kit.mjs?v=1';
import { stepWaterFinish } from './moves-water-finish.mjs?v=1';
import { WATER_AWAKE_STEP } from './moves-water-awake.mjs?v=1';

export { stepWaterFinish };
export const WATER_MOVES = [
  { kind: 'riptide', name: 'Riptide', cd: 8, miss: 8, range: 34, free: true, full: true },
  { kind: 'cascade', name: 'Cascade', cd: 10, miss: 8, range: 30, free: true, full: true },
  { kind: 'bubble', name: 'Bubble Prison', cd: 11, miss: 7, range: 36, free: true, full: true },
  { kind: 'deeprise', name: 'Deep Rise', cd: 12, miss: 9, range: 40, free: true, full: true },
];
export const WATER_AWAKE = [
  { kind: 'twinfists', name: 'Titan Fists', cd: 11, miss: 11, range: 60, free: true, full: true },
  { kind: 'tidalwave', name: 'Tidal Wave', cd: 13, miss: 13, range: 90, free: true, full: true },
  { kind: 'maelstrom', name: 'Maelstrom', cd: 14, miss: 14, range: 70, free: true, full: true },
  { kind: 'abyss', name: 'Abyss Cannon', cd: 22, miss: 22, range: 160, free: true, full: true },
];

// ================= 1: Riptide =================
// He pulls the tide back, then shoves it: a wave rolls out of his hands, takes everyone in front of it along, and breaks.
function stepRiptide(m, a, dt, ctx, once) {
  const { wfx, awk, mfx } = ctx, t = m.t, A = a.pos, f = m.f, T0 = 0.3, TB = 1.05, TE = 1.45, L = 32, W = 6;
  A.copy(m.a0); A.y = ctx.ground(A.x, A.z); a.f.waterHot = 1;
  if (t < T0) { const h = chest(a, 3).addScaledVector(side(f), -1.4); a.override = blend(REST, draw(1), ease(seg(t, 0, 0.2))); if (once('in')) { ctx.say('surge', 0.6, 1.5); } gather(ctx, m, h, 6, 5); return false; }
  if (once('go')) { const h = chest(a, 3.2).addScaledVector(f, 2); wfx.splat(h, 5, 0.26, 12); wfx.drops(h, 26, 38, 0.24, { dir: f, wide: 0.5 }); mfx.spin.wave(h, f, 0.8, 7, 0.3, AQUA, { thick: 0.24 }); wfx.crown(V(A.x, A.y, A.z), 4, 3, 0.5); ctx.say('splash', 1, 0.8); ctx.say('swingBig', 1, 0.8); ctx.shake(0.6); }
  a.override = t < TB ? blend(draw(1), palm(1), ease(seg(t, T0, T0 + 0.09))) : blend(palm(1), REST, ease(seg(t, TB + 0.1, TE)));
  if (t < TB) {
    const u = seg(t, T0, TB), d = 3 + (L - 3) * (1 - (1 - u) ** 1.5), p = V(A.x + f.x * d, 0, A.z + f.z * d); p.y = ctx.ground(p.x, p.z); m.P = p;
    wfx.wave(0, p, m.yaw, 5 + 2.4 * u, lerp(3.4, 7.2, ease(c01(u * 1.6))), 0.25 + 0.45 * u); wfx.jet(0, hand(a).lerp(handL(a), 0.5), V(p.x - f.x * 2, p.y + 2.2, p.z - f.z * 2), 1.15, 1 - seg(u, 0.6, 0.9));
    grab(m, a, inLine(ctx, a, A, f, d + 2, W + 1)); let i = 0; for (const v of caught(m)) { const q = (i++ % 3 - (caught(m).length > 1 ? 1 : 0)) * 2.2, s = side(f); v.pos.set(p.x + f.x * 1.6 + s.x * q, p.y + 1.6 + 0.8 * Math.sin(t * 14), p.z + f.z * 1.6 + s.z * q); ctx.collide(v.pos); v.override = rocked(Math.floor(t * 10), 1.3); }
    if (tk(m, 'h', 0.17)) for (const v of caught(m)) { ctx.hit(v, 2, false, a); smack(ctx, chest(v), f, 0.9); }
    if (tk(m, 's', awk.low ? 0.12 : 0.06)) { wfx.drops(V(p.x, p.y + 5, p.z), 5, 14, 0.2, { dir: f }); fx2(ctx, p); } return false;
  }
  if (once('break')) { const p = m.P; crash(ctx, p, 1.15, { geyser: false }); wfx.drops(V(p.x, p.y + 3, p.z), 30, 40, 0.28, { dir: f.clone().add(V(0, 0.5, 0)) }); for (const v of caught(m)) { ctx.hit(v, 10, true, a); fling(a, v, f, 72, 24, 2.1, ctx); } m.more = []; }
  if (t < TB + 0.28) wfx.wave(0, m.P.clone().addScaledVector(f, 8 * (t - TB)), m.yaw, 7.4, 7.2 * (1 - seg(t, TB, TB + 0.28)), 0.7 + 0.3 * seg(t, TB, TB + 0.2));
  if (t < TE) return false; finish(a, m); return true;
}
const fx2 = (ctx, p) => { ctx.fx.ring(p, 5, 0.3, FOAM); ctx.wfx.pool(p, 3.4, 0.9); };

// ================= 2: Cascade =================
// The floor throws them up on a spout, he's already above them with the sea in his fists, and he drops it on them.
function stepCascade(m, a, dt, ctx, once) {
  const { wfx, mfx, awk } = ctx, t = m.t, A = a.pos, f = m.f, T0 = 0.2, TU = 0.55, TH = 0.75, TD = 0.87, TE = 1.4, UPY = 9;
  if (!m.P) m.P = spot(m, ctx, 30, 9); const P = m.P, X = V(P.x - f.x * 1.6, 0, P.z - f.z * 1.6); a.f.waterHot = 1;
  if (t < T0) { const u = seg(t, 0, T0); a.override = blend(REST, sink(0.7), ease(u)); if (once('in')) { wfx.pool(P, 6, 1.2); ctx.say('surge', 0.6, 1.6); } return false; }
  if (once('up')) { wfx.geyser(P, 2.4, UPY + 6, 0.8); wfx.crown(P, 4.6, 4, 0.6); wfx.drops(P, 22, 28, 0.24); mfx.shock(P, 14, 0.4, AQUA); ctx.say('splash', 1, 0.75); ctx.say('rise', 0.9, 0.9); ctx.shake(0.6); melt(ctx, a, A.clone(), null); grab(m, a, near(ctx, a, P, 7.5)); for (const v of caught(m)) { ctx.hit(v, 4, false, a); m.y = m.y || new Map(); m.y.set(v, v.pos.clone()); } }
  if (t < TD) {
    const u = out(seg(t, T0, TU)), d = seg(t, TH, TD); A.set(lerp(m.a0.x, X.x, u), 0, lerp(m.a0.z, X.z, u)); A.y = P.y + (UPY + 5) * u * (1 - d * d); a.grounded = false; a.spinX = t < TH ? TAU * ease(seg(t, T0 + 0.05, TH)) : 0; a.override = t < TH ? hammer(0) : hammer(ease(d));
    let i = 0; for (const v of caught(m)) { const s = m.y.get(v), w = i++ * 2.4; v.pos.set(lerp(s.x, P.x + Math.cos(w) * 1.6 * (i > 1), u), P.y + UPY * u * (1 - d * d), lerp(s.z, P.z + Math.sin(w) * 1.6 * (i > 1), u)); v.override = rocked(Math.floor(t * 9), 1.2); }
    if (t > TU - 0.1 && t < TH) { if (!m.o1) m.o1 = wfx.orb(A, 0.5, false, 0.5); m.o1.p.set(A.x, A.y + 6, A.z); m.o1.r = 0.6 + 2.4 * ease(seg(t, TU - 0.1, TH)); gather(ctx, m, m.o1.p, 7, 5); }
    if (d > 0) { if (once('down')) { wfx.drop(m.o1, 0.08); m.o1 = null; wfx.geyser(P, 3.4, 24, 0.7, true); ctx.say('swingBig', 1, 0.7); cut(ctx, V(A.x, A.y + 3, A.z), m.yaw, 5, 1.5, 1.5, 0.28); } } return false;
  }
  if (once('hit')) { a.spinX = 0; crash(ctx, P, 1.35); for (const v of caught(m)) { v.pos.y = ctx.ground(v.pos.x, v.pos.z); ctx.hit(v, 14, true, a); smack(ctx, chest(v, 1.2), V(0, -1, 0), 2.2); fling(a, v, away(P, v.pos), 8, 22, 2.4, ctx); } m.more = []; ctx.impact(); }
  A.set(X.x, ctx.ground(X.x, X.z), X.z); ctx.collide(A); a.grounded = true; a.override = blend(hammer(1), REST, ease(seg(t, TD + 0.2, TE)));
  if (t < TE) return false; dropAll(ctx, m); finish(a, m); return true;
}

// ================= 3: Bubble Prison =================
// A bubble floats out, swallows whoever it touches and lifts them off the floor. He goes through it as a streak of water
// from three sides, then closes his hand and it bursts.
function stepBubble(m, a, dt, ctx, once) {
  const { wfx, mfx, awk } = ctx, t = m.t, A = a.pos, f = m.f, T0 = 0.22, L = 36, SPD = 78, IV = 0.17;
  if (t < T0) { a.override = blend(REST, draw(0.8), ease(c01(t / 0.12))); A.copy(m.a0); gather(ctx, m, hand(a), 3, 3); return false; }
  if (once('go')) { m.h = chest(a, 3.2).addScaledVector(f, 2); m.d = 0; m.o1 = wfx.orb(m.h, 1.1, true, 0.5); ctx.say('bubble', 1, 0.9); ctx.say('swing', 0.8, 0.8); wfx.splat(m.h, 2.4, 0.2, 8); }
  if (!m.at) {                                // on its way
    a.override = blend(draw(0.8), palm(0.8), ease(seg(t, T0, T0 + 0.08))); A.copy(m.a0); m.d += SPD * dt; const g = m.aim && can(m.aim, a) ? chest(m.aim, 2.8).sub(m.h) : null, dir = g && g.length() < L ? g.normalize() : f, p = m.h.clone().addScaledVector(dir, m.d); m.o1.p.copy(p); m.o1.r = 1.1 + m.d * 0.02; if (tk(m, 'tr', 0.04)) wfx.drops(p, 2, 4, 0.12, { g: 0.2 });
    const v = ctx.others.find((d) => can(d, a) && chest(d, 2.8).distanceTo(p) < 3.4);
    if (v) { m.at = t; m.C = V(v.pos.x, ctx.ground(v.pos.x, v.pos.z), v.pos.z); grab(m, a, [v, ...near(ctx, a, v.pos, 5)]); ctx.say('bubble', 1, 0.6); wfx.splat(p, 4, 0.22, 9); mfx.shock(m.C, 12, 0.4, AQUA); }
    else if (m.d > L || p.y < ctx.ground(p.x, p.z)) { wfx.drop(m.o1, 0.05); m.o1 = null; wfx.splat(p, 3.4, 0.26, 9); wfx.drops(p, 14, 14, 0.18); ctx.say('bubble', 1, 1.4); finish(a, m); return true; } return false;
  }
  const s = t - m.at, N = 3, TS = 0.28, TC = TS + IV * N + 0.1, TP = TC + 0.18, TE = TP + 0.4, up = 4.2 * out(c01(s / 0.35)), c = V(m.C.x, m.C.y + 3 + up, m.C.z);
  if (s < TP) { m.o1.p.copy(c); m.o1.r = s < TC ? lerp(1.5, 4.2, out(c01(s / 0.2))) + 0.12 * Math.sin(s * 30) : lerp(4.2, 2.2, ease(seg(s, TC, TP))); let i = 0; for (const v of caught(m)) { const w = i++ * 2.1; v.pos.set(c.x + (i > 1 ? Math.cos(w) * 1.5 : 0), c.y - 2.6 + 0.2 * Math.sin(t * 5 + w), c.z + (i > 1 ? Math.sin(w) * 1.5 : 0)); v.override = drift(t * 2 + w); } }
  if (s < TS) { a.override = palm(0.8); return false; }
  if (s < TC) {                               // through it, three times
    const n = Math.min(N - 1, Math.floor((s - TS) / IV)), u = c01((s - TS - n * IV) / (IV * 0.8)), w = m.yaw + n * 2.35, D = V(Math.sin(w), [0.1, 0.35, -0.25][n], Math.cos(w)), R = 9, from = n ? null : A.clone(); if (n !== m.n) { m.n = n; melt(ctx, a, from, null); ctx.say('dash', 0.8, 1.2); m.hitN = false; }
    A.copy(c).addScaledVector(D, lerp(-R, R, u)); A.y = Math.max(ctx.ground(A.x, A.z), A.y - 2.6); a.yaw = w; a.grounded = false; a.override = n % 2 ? round(1, 1) : punch(1);
    if (u > 0.45 && !m.hitN) { m.hitN = true; for (const v of caught(m)) { ctx.hit(v, 3, false, a); smack(ctx, chest(v, 2.6), D, 1.3); } cut(ctx, c, w, 5, [0.3, -0.9, 1.2][n], n, 0.26); wfx.drops(c, 10, 22, 0.18, { dir: D }); } return false;
  }
  if (once('land')) { const q = V(m.C.x - f.x * 8, 0, m.C.z - f.z * 8); ctx.collide(q); q.y = ctx.ground(q.x, q.z); melt(ctx, a, null, q); A.copy(q); a.yaw = m.yaw; a.grounded = true; }
  a.override = s < TP ? palm(0.6) : blend(fistSky(0.6), REST, ease(seg(s, TP + 0.1, TE)));
  if (s < TP) return false;
  if (once('pop')) { wfx.drop(m.o1, 0.03); m.o1 = null; wfx.splat(c, 8, 0.36, 14); wfx.drops(c, 50, 36, 0.26); mfx.spin.wave(c, UP, 1, 13, 0.4, AQUA, { thick: 0.22 }); mfx.spin.wave(c, f, 1, 10, 0.35, FOAM, { thick: 0.16 }); awk.star(c, 7, 0.25, FOAM); ctx.say('bubble', 1, 0.45); ctx.say('splash', 1, 0.8); ctx.say('heavy', 1, 0.9); ctx.shake(0.9); ctx.hitstop(0.07); ctx.flash(0.14); for (const v of caught(m)) { ctx.hit(v, 10, true, a); fling(a, v, f, 42, 26, 2, ctx); } m.more = []; }
  if (s < TE) return false; finish(a, m); return true;
}

// ================= 4: Deep Rise =================
// He melts into a puddle, the puddle races along the floor to them, and he comes up out of it fist first on a column of
// water. At the top he kicks them away.
function stepDeeprise(m, a, dt, ctx, once) {
  const { wfx, mfx, awk } = ctx, t = m.t, A = a.pos, f = m.f, T0 = 0.26;
  if (!m.P) { m.P = spot(m, ctx, 40, 22); m.D = Math.hypot(m.P.x - m.a0.x, m.P.z - m.a0.z); m.TR = T0 + Math.max(0.16, m.D / 85); m.dir = m.D > 0.5 ? away(m.a0, m.P) : f.clone(); }
  const TR = m.TR, TU = TR + 0.42, TK = TU + 0.16, TE = TK + 0.5, TOP = 11;
  if (t < T0) { const u = seg(t, 0, T0); a.override = blend(REST, sink(1.1), out(u)); A.copy(m.a0); A.y = m.a0.y - 4.6 * u * u; if (once('in')) { wfx.pool(m.a0, 4, 0.7); wfx.crown(m.a0, 3, 2.4, 0.45); wfx.drops(m.a0, 14, 14, 0.18); ctx.say('splash', 0.8, 1.1); } return false; }
  if (t < TR) {                               // along the floor, just a bow wave
    a.f.root.visible = false; if (m.aim && can(m.aim, a) && Math.hypot(m.aim.pos.x - m.P.x, m.aim.pos.z - m.P.z) < 8) m.P.lerp(V(m.aim.pos.x, ctx.ground(m.aim.pos.x, m.aim.pos.z), m.aim.pos.z), 1 - Math.exp(-dt * 10));
    const u = seg(t, T0, TR); A.lerpVectors(m.a0, m.P, u); A.y = ctx.ground(A.x, A.z); wfx.wave(0, A, Math.atan2(m.dir.x, m.dir.z), 2.6, 2.3, 0.5); if (tk(m, 'tr', awk.low ? 0.07 : 0.035)) { wfx.pool(A, 2.2, 0.6); wfx.drops(A, 5, 13, 0.18); } if (once('run')) ctx.say('surge', 0.7, 1.7); return false;
  }
  if (once('up')) { a.f.root.visible = true; A.copy(m.P); wfx.geyser(m.P, 2.7, TOP + 8, 0.95); wfx.crown(m.P, 6, 5.5, 0.65); wfx.crown(m.P, 9, 2, 0.7, 23); wfx.drops(m.P, 34, 34, 0.26); mfx.shock(m.P, 20, 0.45, AQUA); ctx.slam(V(m.P.x, 0, m.P.z), 4.4, 0.8); ctx.fx.cracks(m.P, 1); ctx.say('splash', 1, 0.65); ctx.say('slam', 0.9, 1.1); ctx.shake(1); ctx.hitstop(0.06); grab(m, a, near(ctx, a, m.P, 7)); for (const v of caught(m)) { ctx.hit(v, 9, false, a); smack(ctx, chest(v), UP, 2); } }
  const P = m.P;
  if (t < TK) {
    const u = out(seg(t, TR, TU)); A.set(P.x - m.dir.x * 1.2, P.y + (TOP - 1.5) * u, P.z - m.dir.z * 1.2); a.grounded = false; a.yaw = Math.atan2(m.dir.x, m.dir.z) + TAU * ease(seg(t, TR, TU)); a.override = t < TU ? fistSky(1) : round(1, ease(seg(t, TU, TK))); if (u < 0.9) wfx.jet(1, V(A.x, P.y, A.z), V(A.x, A.y + 1, A.z), 1, 0.9);
    let i = 0; for (const v of caught(m)) { const w = i++ * 2.2; v.pos.set(P.x + m.dir.x * 1 + (i > 1 ? Math.cos(w) * 2 : 0), P.y + TOP * u, P.z + m.dir.z * 1 + (i > 1 ? Math.sin(w) * 2 : 0)); v.override = rocked(Math.floor(t * 8), 1.2); } return false;
  }
  if (once('kick')) { const d = m.dir; for (const v of caught(m)) { ctx.hit(v, 10, true, a); smack(ctx, chest(v), d, 2.6); fling(a, v, d, 62, 4, 2.2, ctx); } m.more = []; cut(ctx, chest(a, 3).addScaledVector(d, 1.5), Math.atan2(d.x, d.z), 5.5, 0.1, 0.2, 0.32); }
  const u = seg(t, TK, TE - 0.12); A.y = lerp(P.y + TOP - 1.5, ctx.ground(A.x, A.z), u * u); a.override = blend(round(1, 1), REST, ease(u)); if (u >= 1 && once('land')) { a.grounded = true; wfx.crown(A, 2.6, 1.8, 0.45); wfx.drops(A, 10, 12, 0.16); ctx.say('land', 0.8, 0.9); }
  if (t < TE) return false; A.y = ctx.ground(A.x, A.z); m.yaw = Math.atan2(m.dir.x, m.dir.z); finish(a, m); return true;
}

export const WATER_STEP = { riptide: stepRiptide, cascade: stepCascade, bubble: stepBubble, deeprise: stepDeeprise, ...WATER_AWAKE_STEP };
