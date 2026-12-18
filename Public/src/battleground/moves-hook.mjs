// Rusty Hook: an old fisherman with a big rusty fishing hook on a chain where his right hand should be. He catches people
// like fish, swings the chain round his head, drops anchors on them out of the sky, and reels in whatever he likes.
// Awakened, the square turns into a stormy sea at night and he hauls the Old Anchor up out of the deep.
// This file: his four normal moves. They keep the player's own camera. His finishers are in moves-hook-finish.mjs, the
// awakening and awakened moves in moves-hook-awake.mjs, and what they're all built from is in hook-kit.mjs.
// Works like moves.mjs: each step function returns true when the move is over.
import { c01, ease, out, lerp, seg, V, TAU, fling, rocked } from './move-util.mjs?v=3';
import { blend, REST, UP, punch } from './garoku-kit.mjs?v=1';
import { tk, chest, side, hand, can, near, spot, away, grab, caught } from './rift-kit.mjs?v=3';
import { TEAL, FOAM, cast, smack, crash, trail, line, inChest, done, dropAll, floorAt, windup, throwOut, reel, twirl, heave, slamDown, hung } from './hook-kit.mjs?v=2';
import { stepHookFinish } from './moves-hook-finish.mjs?v=2';
import { HOOK_AWAKE_STEP } from './moves-hook-awake.mjs?v=2';

export { stepHookFinish };
export const HOOK_MOVES = [
  { kind: 'castoff', name: 'Cast Off', cd: 8, miss: 6, range: 34, chase: 34, free: true, full: true },
  { kind: 'reelspin', name: 'Reel Spin', cd: 10, miss: 8, range: 14, chase: 30, free: true, full: true },
  { kind: 'anchordrop', name: 'Anchor Drop', cd: 11, miss: 9, range: 40, chase: 40, free: true, full: true },
  { kind: 'bigcatch', name: 'Big Catch', cd: 12, miss: 8, range: 30, chase: 34, free: true, full: true },
];
export const HOOK_AWAKE = [
  { kind: 'chainstorm', name: 'Chain Storm', cd: 11, miss: 11, range: 60, free: true, full: true },
  { kind: 'anchorfall', name: 'Anchor Fall', cd: 13, miss: 13, range: 80, free: true, full: true },
  { kind: 'whirlpool', name: 'Maelhook', cd: 14, miss: 14, range: 40, free: true, full: true },
  { kind: 'lasthaul', name: 'Last Haul', cd: 22, miss: 22, range: 70, free: true, full: true },
];

// ================= 1: Cast Off =================
// He throws the hook. If it catches someone he yanks them all the way back to him through the air, hits them with his
// other fist on the way in and then swings the hook up into them.
function stepCastoff(m, a, dt, ctx, once) {
  const t = m.t, A = a.pos, f = m.f, T0 = 0.2, PULL = 0.34, TE = 0.62;
  A.copy(m.a0); A.y = ctx.ground(A.x, A.z); a.f.hookHot = 1;
  if (t < T0) { a.override = blend(REST, windup(1), ease(seg(t, 0, T0))); if (once('in')) ctx.say('swing', 1, 0.8); return false; }
  if (!m.at) {
    a.override = throwOut(1); if (once('out')) { ctx.say('swingBig', 1, 0.9); ctx.say('clank', 0.7, 1.1); }
    const v = cast(m, a, dt, ctx, 36, 140); if (v === 'miss') return done(m, a, ctx); if (!v) return false;
    m.at = t; grab(m, a, [v]); m.from = v.pos.clone(); return false;
  }
  const k = t - m.at, L0 = caught(m), v0 = L0[0], end = V(A.x + f.x * 3, A.y, A.z + f.z * 3);
  if (k < PULL) {
    const u = ease(c01(k / PULL)); if (v0) { v0.pos.set(lerp(m.from.x, end.x, u), lerp(m.from.y, end.y, u) + 4 * Math.sin(Math.PI * u), lerp(m.from.z, end.z, u)); v0.override = hung(t); line(ctx, a, 0, inChest(v0, A), V(f.x, -0.7, f.z), 0.42, { sag: 0.05 }); if (tk(m, 'sp', 0.05)) ctx.wfx.drops(chest(v0), 2, 6, 0.14); }
    a.override = blend(throwOut(1), reel(1), ease(c01(k / (PULL * 0.6)))); if (once('yank')) { ctx.say('swingBig', 1, 0.7); ctx.say('clank', 1, 0.7); } return false;
  }
  a.f.hookOut = false;
  if (k < PULL + 0.12) { a.override = blend(reel(1), (P) => { P.armL.x = -1.6; P.armL.b = 0.05; P.torso.y = -0.6; P.bob = -0.6; }, out(c01((k - PULL) / 0.08))); if (v0) { v0.pos.copy(end); v0.override = rocked(1, 1.2); } if (once('jab') && v0) { ctx.hit(v0, 2, false, a); smack(ctx, chest(v0, 2.4), f, 1.2); } return false; }
  a.override = blend(windup(0.4), (P) => { P.armR.x = -2.8; P.armR.b = 0.05; P.torso.x = -0.35; P.bob = -0.3; }, out(c01((k - PULL - 0.12) / 0.12)));
  if (once('up')) { for (const v of L0) { ctx.hit(v, 7, true, a); smack(ctx, chest(v, 2), V(f.x, 1, f.z).normalize(), 2.2); fling(a, v, f, 18, 30, 2, ctx); } m.more = []; ctx.mfx.spin.wave(V(end.x, end.y + 3, end.z), UP, 0.6, 6, 0.3, TEAL, { thick: 0.2 }); }
  if (k < TE) return false; return done(m, a, ctx);
}

// ================= 2: Reel Spin =================
// The hook goes straight out at whoever he's facing first, even if they're still flying back from a punch, and hooks them.
// Then he swings it round him twice, low over the floor. Everyone it passes gets hooked and dragged round with it, and on
// the last turn he lets them all fly. Nobody there, or too far: he just swings it.
const REEL = { out: 36, speed: 190, spin: 1.07 };
function stepReelspin(m, a, dt, ctx, once) {
  const t = m.t, A = a.pos, T0 = 0.14, R = 10.5, g = m.aim;
  A.copy(m.a0); A.y = ctx.ground(A.x, A.z); a.f.hookHot = 1; a.f.hookOut = t > T0 && !(m.sp && t >= m.sp + REEL.spin);
  const take = (d) => { m.slip = m.slip || new Map(); m.slip.set(d, { at: d.pos.clone(), t }); grab(m, a, [d]); ctx.hit(d, 3, false, a); };
  if (t < T0) { a.override = blend(REST, windup(0.8), ease(seg(t, 0, T0))); if (once('in')) ctx.say('clank', 0.8, 1.1); return false; }
  if (!m.sp) {
    const h = hand(a), c = g && can(g, a) ? chest(g, 2.6) : null, gap = c ? c.distanceTo(h) : 1e9; m.d = (m.d || 0) + REEL.speed * dt;
    if (gap < REEL.out && m.d < gap - 1.5) { const dir = c.sub(h).divideScalar(gap), p = h.clone().addScaledVector(dir, m.d); m.yaw = a.yaw = Math.atan2(dir.x, dir.z); a.override = throwOut(1); line(ctx, a, 0, p, dir, 0.5, { sag: 0.1 }); trail(ctx, m, p, 0.03); if (once('out')) ctx.say('swingBig', 1, 0.9); return false; }
    m.sp = t; m.w0 = m.w = m.yaw; m.r0 = 2;
    if (gap < REEL.out) { m.w0 = m.w = Math.atan2(g.pos.x - A.x, g.pos.z - A.z); m.r0 = Math.max(3, Math.hypot(g.pos.x - A.x, g.pos.z - A.z)); take(g); smack(ctx, chest(g), away(A, g.pos), 1.2); }
  }
  const TS = m.sp + REEL.spin, TE = TS + 0.35;
  if (t < TS) {
    const u = seg(t, m.sp, TS), w = m.w0 + TAU * 2.1 * ease(u), r = lerp(m.r0, R, out(c01(u * 6))) * (u > 0.9 ? lerp(1, 0.75, seg(u, 0.9, 1)) : 1), p = V(A.x + Math.sin(w) * r, A.y + 2.2 + 0.6 * Math.sin(w * 2), A.z + Math.cos(w) * r), dir = V(Math.cos(w), -0.4, -Math.sin(w));
    a.override = twirl(w); line(ctx, a, 0, p, dir, 0.5, { sag: 0.3 }); trail(ctx, m, p, 0.03); if (tk(m, 'sw', 0.32)) ctx.say('swingBig', 0.8, 0.9 + 0.05 * (m._sw % 3));
    if (tk(m, 'wv', ctx.awk.low ? 0.08 : 0.04)) ctx.wfx.splat(V(p.x, A.y + 0.4, p.z), 1.6, 0.25, 8);
    // everyone the chain went over since the last frame, so a slow computer doesn't skip past anybody
    const went = w - m.w; m.w = w;
    for (const d of near(ctx, a, A, Math.max(r, R) + 3.5)) { const vx = d.pos.x - A.x, vz = d.pos.z - A.z, n = Math.hypot(vx, vz), slack = 3.4 / Math.max(n, 1), past = (((w - Math.atan2(vx, vz)) % TAU) + TAU) % TAU; if (n > 4.5 && (n > r + 3.5 || (past > went + slack && past < TAU - slack))) continue; take(d); smack(ctx, chest(d), V(Math.cos(w), 0, -Math.sin(w)), 1.1); }
    // they swing in from where they were caught, instead of jumping onto the end of the chain
    let j = 0; for (const d of caught(m)) { const q = w - (0.25 + 0.3 * j) * c01(u * 8), s = m.slip && m.slip.get(d), k = s ? ease(c01((t - s.t) / 0.14)) : 1; j++; d.pos.set(A.x + Math.sin(q) * (r - 0.6), A.y + 0.8 + 0.6 * Math.abs(Math.sin(t * 9 + j)), A.z + Math.cos(q) * (r - 0.6)); if (k < 1) d.pos.lerp(s.at, 1 - k); ctx.collide(d.pos); d.override = hung(t); }
    if (u > 0.5 && once('half')) for (const d of caught(m)) { ctx.hit(d, 2, false, a); }
    return false;
  }
  if (once('let')) { ctx.say('heavy', 1, 0.9); ctx.say('splash', 1, 0.9); ctx.mfx.shock(A, 22, 0.45, FOAM); ctx.wfx.crown(A, R, 3, 0.6, 19); for (const d of caught(m)) { ctx.hit(d, 8, true, a); smack(ctx, chest(d), away(A, d.pos), 2); fling(a, d, away(A, d.pos), 30, 20, 2.2, ctx); } m.more = []; }
  a.override = blend(twirl(0), REST, ease(seg(t, TS, TE)));
  if (t < TE) return false; return done(m, a, ctx);
}

// ================= 3: Anchor Drop =================
// He swings the hook round over his head and throws it straight up. It comes back down on the end of the chain hooked
// through the ring of a ship's anchor, right on top of them.
function stepAnchordrop(m, a, dt, ctx, once) {
  const { hfx } = ctx, t = m.t, A = a.pos, f = m.f, T0 = 0.42, T1 = 0.72, TH = 1.12, TE = TH + 0.55, R = 1.55, TOP = 34;
  // somebody knocked back: he watches where they land until he lets go of the chain. On their feet, they can still run out of it
  if (!m.P) { m.P = spot(m, ctx, 46, 20); m.fly = !!(m.aim && m.aim.down > 0); } else if (m.fly && t < T1 && can(m.aim, a)) m.P.copy(spot(m, ctx, 60, 20)); const P = m.P, sky = V(P.x - f.x * 3, P.y + TOP, P.z - f.z * 3), h = hand(a);
  A.copy(m.a0); A.y = ctx.ground(A.x, A.z); a.f.hookHot = 1;
  if (t < T0) { const w = t * 16; a.override = twirl(w); const p = V(h.x + Math.sin(w) * 3, h.y + 1.2, h.z + Math.cos(w) * 3); a.f.hookOut = true; line(ctx, a, 0, p, V(Math.cos(w), -0.3, -Math.sin(w)), 0.42, { sag: 0.2 }); if (tk(m, 'sw', 0.2)) ctx.say('swing', 0.8, 1); if (!m.fly && once('in')) ctx.wfx.pool(P, 5, TH + 0.3); return false; }
  if (t < T1) { const u = out(seg(t, T0, T1)), p = h.clone().lerp(sky, u); a.override = blend(twirl(0), (Pq) => { Pq.armR.x = -3.1; Pq.armR.b = 0.02; Pq.torso.x = -0.3; Pq.head.x = -0.6; Pq.bob = -0.2; }, ease(c01(u * 3))); line(ctx, a, 0, p, UP, 0.42, { sag: 0 }); trail(ctx, m, p); if (once('up')) { ctx.say('swingBig', 1, 0.7); ctx.say('clank', 1, 1); } return false; }
  if (m.fly && once('in')) ctx.wfx.pool(P, 5, TH - T1 + 0.3);
  if (!m.o1) { m.o1 = hfx.anchor(sky, R); ctx.say('clank', 1, 0.6); ctx.say('rise', 0.8, 0.6); }
  const o = m.o1;
  if (t < TH) {
    const u = seg(t, T1, TH), y = lerp(sky.y, P.y + 4.3 * R * 0.95, u * u); o.p.set(lerp(sky.x, P.x, ease(u)), y, lerp(sky.z, P.z, ease(u))); o.q.setFromAxisAngle(V(f.z, 0, -f.x), 0.25 * (1 - u) * Math.sin(t * 9)); o.hot = 0.3;
    ctx.hfx.chain(0, h, o.p, { size: 0.75, sag: 1 }); a.override = blend((Pq) => { Pq.armR.x = -3.1; Pq.armR.b = 0.02; Pq.torso.x = -0.3; Pq.bob = -0.2; }, slamDown(1), ease(u)); if (tk(m, 'tr', 0.05)) ctx.wfx.drops(V(o.p.x, o.p.y - 3 * R, o.p.z), 2, 6, 0.2, { dir: UP });
    if (u > 0.5) ctx.shake(0.15); return false;
  }
  if (once('hit')) { o.p.y = P.y + 4.3 * R * 0.62; crash(ctx, P, 1.45); ctx.impact(); for (const v of near(ctx, a, P, 7.5)) { ctx.hit(v, 16, true, a); smack(ctx, chest(v), away(P, v.pos), 1.8); fling(a, v, away(P, v.pos), 30, 22, 2.2, ctx); } }
  const k = seg(t, TH + 0.15, TE); o.p.y = P.y + 4.3 * R * lerp(0.62, -0.2, k * k); o.hot = 0.3 * (1 - k); ctx.hfx.chain(0, h, o.p, { size: 0.75, sag: 2 * (1 - k), grow: 1 - k });
  if (k > 0.4 && once('sink')) { ctx.wfx.crown(P, 3, 3, 0.5, 13); ctx.say('bubble', 0.8, 0.8); }
  a.override = blend(slamDown(1), REST, ease(seg(t, TH + 0.1, TE)));
  if (t < TE) return false; a.f.hookOut = false; return done(m, a, ctx);
}

// ================= 4: Big Catch =================
// The hook goes out, catches them, and he hauls them up out of the "water" like the biggest fish of his life: up over
// his head and down behind him, then back over again and down in front hard enough to throw spray all round.
function stepBigcatch(m, a, dt, ctx, once) {
  const t = m.t, A = a.pos, f = m.f, s = side(f), T0 = 0.16, SL = 0.5;
  A.copy(m.a0); A.y = ctx.ground(A.x, A.z); a.f.hookHot = 1;
  if (t < T0) { a.override = blend(REST, windup(1), ease(seg(t, 0, T0))); return false; }
  if (!m.at) {
    a.override = throwOut(1); if (once('out')) ctx.say('swingBig', 1, 1);
    const v = cast(m, a, dt, ctx, 34, 140); if (v === 'miss') return done(m, a, ctx); if (!v) return false;
    m.at = t; grab(m, a, [v, ...near(ctx, a, v.pos, 3.5)]); m.from = v.pos.clone(); ctx.say('surge', 0.8, 1.2); return false;
  }
  const k = t - m.at, n = Math.min(1, Math.floor(k / SL)), u = c01((k - n * SL) / (SL * 0.82)), back = floorAt(ctx, V(A.x - f.x * 5.5 + s.x * 1.5, 0, A.z - f.z * 5.5 + s.z * 1.5)), front = floorAt(ctx, V(A.x + f.x * 6, 0, A.z + f.z * 6)), TE = SL * 2 + 0.5;
  ctx.collide(back); ctx.collide(front); const from = n ? back : m.from, to = n ? front : back, L0 = caught(m), hy = n ? 12 : 10;
  if (k < SL * 2) {
    const c = V(lerp(from.x, to.x, u), lerp(from.y, to.y, u) + hy * Math.sin(Math.PI * u) + 0.2, lerp(from.z, to.z, u)); let j = 0;
    for (const v of L0) { const o = j++ ? 1.4 : 0; v.pos.set(c.x + s.x * o, c.y, c.z + s.z * o); v.override = hung(t); v.spinX = (n ? -1 : 1) * Math.PI * u; }
    if (L0[0]) { line(ctx, a, 0, inChest(L0[0], A), V(f.x, -0.6, f.z), 0.42, { sag: 0.1 }); if (tk(m, 'sp', 0.04)) ctx.wfx.drops(chest(L0[0], 2), 3, 8, 0.18); }
    a.override = n ? slamDown(ease(u)) : heave(ease(u)); if (u > 0.15 && once('w' + n)) { ctx.say('swingBig', 1, 0.75 + 0.1 * n); ctx.say('clank', 0.7, 0.9); }
    if (u >= 1 && once('s' + n)) { const big = n === 1; crash(ctx, to, big ? 1.15 : 0.6, { ring: big }); for (const v of L0) { v.pos.y = ctx.ground(v.pos.x, v.pos.z); v.spinX = 0; ctx.hit(v, big ? 10 : 4, big, a); smack(ctx, chest(v, 1), V(0, -1, 0), big ? 2.2 : 1.3); } if (big) { for (const v of L0) fling(a, v, f, 26, 22, 2.2, ctx); m.more = []; a.f.hookOut = false; } }
    return false;
  }
  a.f.hookOut = false; a.override = blend(slamDown(1), REST, ease(seg(k, SL * 2, TE)));
  if (k < TE) return false; return done(m, a, ctx);
}

export const HOOK_STEP = { castoff: stepCastoff, reelspin: stepReelspin, anchordrop: stepAnchordrop, bigcatch: stepBigcatch, ...HOOK_AWAKE_STEP };
