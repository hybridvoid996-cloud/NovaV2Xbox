// Riftbound: admin-only fighter who bends space. Blue pulls everything in, red throws everything away, and the two
// pushed together make purple, which erases whatever it goes through. He can also blink: step through a rift and
// come out somewhere else. Awakened (Unbound) every one of those gets far bigger.
// This file: his four normal moves (they keep the player's own camera) and his finishers. The awakening and the awakened
// moves are in moves-rift-awake.mjs, and what they're all built from is in rift-kit.mjs.
// Works like moves.mjs: each step function returns true when the move is over.
import { c01, ease, out, lerp, seg, V, TAU, hold, fling, finish, rocked, limp } from './move-util.mjs?v=3';
import { film, blend, REST, rnd, UP, punch, palm, fistSky, load, sink, curl, heel } from './garoku-kit.mjs?v=1';
import { BLUE, ICE, RED, ROSE, PURP, LILAC, WHITE, SB, SR, SP, FIN_DMG, TB, TR, TP, TRI, tk, chest, side, around, hand, handL, can, near, inLine, spot, away, grab, caught, orb, drop, dropAll, dropRift, frames, pullFx, pop, blinkFx, smack, point, hold2, float } from './rift-kit.mjs?v=3';
import { RIFT_AWAKE_STEP } from './moves-rift-awake.mjs?v=7';

export const RIFT_MOVES = [
  { kind: 'undertow', name: 'Undertow', cd: 9, miss: 9, range: 40, free: true, full: true },
  { kind: 'rebound', name: 'Rebound', cd: 10, miss: 10, range: 40, free: true, full: true },
  { kind: 'blink', name: 'Blink', cd: 7, miss: 4, range: 40, free: true },
  { kind: 'erase', name: 'Erasure', cd: 16, miss: 16, range: 70, free: true, full: true },
];
export const RIFT_AWAKE = [
  { kind: 'well', name: 'Singularity', cd: 11, miss: 11, range: 70, free: true, full: true },
  { kind: 'recoil', name: 'Crimson Recoil', cd: 11, miss: 11, range: 80, free: true, full: true },
  { kind: 'riftstorm', name: 'Rift Storm', cd: 13, miss: 13, range: 60, free: true, full: true },
  { kind: 'voidline', name: 'Void Line', cd: 22, miss: 22, range: 160, free: true, full: true },
];

// ================= 1: Undertow (blue) =================
// He points at a spot, a blue orb opens there and drags everyone near it in, crushing them together, then it pops.
function stepUndertow(m, a, dt, ctx, once) {
  const t = m.t, A = a.pos, f = m.f, T0 = 0.32, TC = 1.55, TE = 2.05, R = 16, CH = 3.2;
  if (!m.P) { m.P = spot(m, ctx, 40, 15); m.P.y += CH; }
  A.copy(m.a0); A.y = ctx.ground(A.x, A.z); a.override = blend(REST, point(1), ease(seg(t, 0, 0.2)));
  if (t < T0) { if (once('in')) { ctx.say('charge', 0.7, 1.3); ctx.fx.glow(a.f.hand.L, 0.5, 2.6); } return false; }
  if (once('open')) { m.o1 = orb(ctx, m.P, 0.5, BLUE); ctx.awk.wheel(m.P, 6, TC - T0, BLUE, 0.18, 3); ctx.say('dash', 0.8, 0.6); ctx.mfx.shock(V(m.P.x, ctx.ground(m.P.x, m.P.z), m.P.z), 18, 0.5, ICE); }
  if (t < TC) {
    const u = seg(t, T0, TC); if (m.o1) m.o1.r = lerp(0.6, 2.2, out(c01(u * 3))) + 0.1 * Math.sin(t * 30);
    grab(m, a, near(ctx, a, m.P, R));
    for (const d of caught(m)) { const v = V(m.P.x - d.pos.x, m.P.y - CH - d.pos.y, m.P.z - d.pos.z), k = 1 - Math.exp(-dt * 6); d.pos.x += v.x * k; d.pos.z += v.z * k; d.pos.y = Math.max(ctx.ground(d.pos.x, d.pos.z), d.pos.y + (m.P.y - 2 - d.pos.y) * k); d.override = rocked(Math.floor(t * 12), 1.2); }
    if (tk(m, 'ch', 0.12)) for (const d of caught(m)) { ctx.hit(d, 1, false, a); smack(ctx, chest(d, 2.4), away(d.pos, m.P), 0.8, ICE, SB); }
    pullFx(ctx, m, m.P, R * 0.7, BLUE); return false;
  }
  if (once('pop')) { drop(m.o1, 0.15); pop(ctx, m.P, 1.5, BLUE, TB, SB); ctx.flash(0.2); for (const d of caught(m)) { ctx.hit(d, 9, true, a); fling(a, d, away(m.P, d.pos), 30, 30, 1.8, ctx); } m.more = []; }
  if (t < TE) return false;
  finish(a, m); return true;
}

// ================= 2: Rebound (red) =================
// A red light gathers on his fingertip, he flicks it, and whatever it touches is thrown halfway across the arena.
function stepRebound(m, a, dt, ctx, once) {
  const { awk } = ctx, t = m.t, A = a.pos, f = m.f, TC = 0.55, TF = 1.15, TE = 1.55, L = 40, SPD = 80;
  A.copy(m.a0); A.y = ctx.ground(A.x, A.z);
  if (t < TC) {
    const u = seg(t, 0, TC), h = hand(a); a.override = blend(REST, load(0.8), ease(c01(u * 2)));
    if (once('in')) { m.o1 = orb(ctx, h, 0.2, RED); ctx.say('charge', 0.8, 1.6); }
    if (m.o1) { m.o1.p.copy(h); m.o1.r = 0.25 + 0.65 * u; } if (tk(m, 'rc', awk.low ? 0.06 : 0.03)) { const w = V(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).normalize(); awk.streak(h.clone().addScaledVector(w, 2.2), w.clone().negate(), 1.8, 0.1, 0.1, m._rc % 2 ? RED : ROSE); }
    return false;
  }
  if (once('flick')) { m.from = hand(a); m.dist = 0; ctx.say('swingBig', 0.9, 1.2); ctx.mfx.spin.wave(m.from, f, 0.6, 3, 0.25, RED, { thick: 0.22 }); }
  a.override = blend(load(0.8), punch(1), ease(seg(t, TC, TC + 0.08)));
  if (!m.hitAt && t < TF) {
    m.dist = Math.min(L, m.dist + SPD * dt); const p = m.from.clone().addScaledVector(f, m.dist); if (m.o1) { m.o1.p.copy(p); m.o1.r = 1.1; }
    ctx.brt.comet(p, f, 1.2, 1.4, 1, TR); if (tk(m, 'tr', 0.03)) awk.streak(p.clone().addScaledVector(f, -2), f, 4, 0.2, 0.12, ROSE);
    const hit = inLine(ctx, a, A, f, m.dist + 2, 3.4)[0];
    if (hit || m.dist >= L) {
      m.hitAt = p; drop(m.o1, 0.1); pop(ctx, p, 1.7, RED, TR, SR); ctx.flash(0.2); ctx.impact();
      for (const d of near(ctx, a, p, 9)) { const main = d === hit; ctx.hit(d, main ? 16 : 8, true, a); smack(ctx, chest(d), f, main ? 2.4 : 1.5, RED, SR); fling(a, d, main ? f : away(p, d.pos).add(f).normalize(), main ? 85 : 50, main ? 24 : 18, 2.2, ctx); }
    }
    return false;
  }
  if (t < TE) return false;
  drop(m.o1); finish(a, m); return true;
}

// ================= 3: Blink =================
// Gone, and behind them before they turn round: a kick into the air, then he's above them and drives them back down.
function stepBlink(m, a, dt, ctx, once) {
  const t = m.t, A = a.pos, f = m.f, T = m.T || (m.aim && can(m.aim, a) && Math.hypot(m.aim.pos.x - A.x, m.aim.pos.z - A.z) < 40 ? m.aim : null);
  if (!T) {                                   // nobody there: just step 22 ahead
    if (once('go')) { const to = m.a0.clone().addScaledVector(f, 22); ctx.collide(to); to.y = ctx.ground(to.x, to.z); blinkFx(ctx, a, m.a0, to); A.copy(to); }
    a.override = blend(sink(0.4), REST, ease(seg(t, 0, 0.35))); if (t < 0.4) return false; finish(a, m); return true;
  }
  if (!m.got) { m.got = T; if (!T.locked) hold(T, T.yaw); m.T = T; m.p0 = T.pos.clone(); }
  const P = m.p0, b = away(A, P);
  if (once('in')) { const to = P.clone().addScaledVector(b, 2.6); ctx.collide(to); to.y = ctx.ground(to.x, to.z); blinkFx(ctx, a, A.clone(), to); A.copy(to); a.yaw = Math.atan2(-b.x, -b.z); }
  if (t < 0.42) {                             // spin kick, up they go
    const u = seg(t, 0.05, 0.3); a.override = heel(1, u); T.pos.copy(P); T.override = rocked(0, 0.5);
    if (t > 0.18 && once('kick')) { ctx.hit(T, 6, false, a); smack(ctx, chest(T), UP, 1.8, PURP, SP); ctx.mfx.slash(chest(T), a.yaw, 4.5, 1.2, 0.22, PURP); }
    return false;
  }
  const u = seg(t, 0.42, 0.75), top = P.y + 9;
  if (once('up')) { const to = V(P.x - b.x * 0.5, top + 3.5, P.z - b.z * 0.5); blinkFx(ctx, a, A.clone(), to); A.copy(to); a.grounded = false; }
  if (t < 0.75) { T.pos.set(P.x, lerp(P.y, top, out(u)), P.z); T.override = rocked(1, 1.2); A.set(P.x - b.x * 0.5, top + 3.5, P.z - b.z * 0.5); a.override = curl(1); return false; }
  if (once('down')) { ctx.hit(T, 10, true, a); smack(ctx, chest(T), V(0, -1, 0), 2.4, PURP, SP); ctx.mfx.slash(chest(T), a.yaw, 6, 1.5, 0.28, LILAC); fling(a, T, V(0, -1, 0), 0, -45, 2, ctx); ctx.flash(0.15); }
  const w = seg(t, 0.75, 1.05); A.y = lerp(top + 3.5, ctx.ground(A.x, A.z), w * w); a.override = blend(fistSky(1), REST, w);
  if (w >= 1 && once('land')) { pop(ctx, V(A.x, A.y + 0.5, A.z), 1, PURP, TP, SP); a.grounded = true; }
  if (t < 1.2) return false;
  finish(a, m); A.y = ctx.ground(A.x, A.z); return true;
}

// ================= 4: Erasure (purple) =================
// Blue in one hand, red in the other. He pushes them together: a purple orb, and it rolls away from him erasing a line
// across the floor. Anyone in it takes a huge hit.
function stepErase(m, a, dt, ctx, once) {
  const { fx, awk, brt } = ctx, t = m.t, A = a.pos, f = m.f, s = side(f), T1 = 0.75, T2 = 1.1, TF = 2.1, TE = 2.6, L = 70, W = 6;
  A.copy(m.a0); A.y = ctx.ground(A.x, A.z);
  if (t < T1) {
    const u = seg(t, 0, T1); a.override = blend(REST, hold2(1), ease(c01(u * 2.5)));
    if (once('in')) { m.o1 = orb(ctx, handL(a), 0.3, BLUE); m.o2 = orb(ctx, hand(a), 0.3, RED); ctx.say('charge', 0.9, 0.8); ctx.dim(0.3); }
    m.o1.p.copy(handL(a)); m.o2.p.copy(hand(a)); m.o1.r = m.o2.r = 0.3 + 0.6 * u; pullFx(ctx, m, handL(a), 3, BLUE, 0.05);
    if (tk(m, 'rd', 0.05)) awk.streak(hand(a).add(V(0, 0.5, 0)), UP, 1.5, 0.12, 0.12, RED); return false;
  }
  const mid = V(A.x, A.y + 3.2, A.z).addScaledVector(f, 2);
  if (t < T2) {
    const u = ease(seg(t, T1, T2)); a.override = blend(hold2(1), palm(1), u); m.o1.p.lerpVectors(handL(a), mid, u); m.o2.p.lerpVectors(hand(a), mid, u);
    return false;
  }
  if (once('merge')) {
    dropAll(m); m.o3 = orb(ctx, mid, 2.2, PURP); ctx.flash(0.35); ctx.hitstop(0.08); ctx.shake(0.9); ctx.dim(0); ctx.say('heavy', 1, 0.6); ctx.say('dash', 1, 0.5);
    awk.star(mid, 8, 0.3, LILAC); brt.spark(mid, 3.4, 0.2, SP); ctx.mfx.shock(A, 22, 0.5, PURP); m.got = new Set();
  }
  a.override = palm(1);
  if (t < TF) {
    const u = seg(t, T2, TF), d = L * u, p = mid.clone().addScaledVector(f, d); m.o3.p.copy(p); m.o3.r = 2.6 + 0.3 * Math.sin(t * 25);
    brt.tunnel(mid, p, 2.4, 1 - seg(u, 0.85, 1), TP, 0.4, 1.6);
    if (tk(m, 'cr', awk.low ? 0.12 : 0.06)) { const g = V(p.x, ctx.ground(p.x, p.z), p.z); fx.cracks(g, 0.7); awk.rocks(g, 3, 10, 0.4); awk.streak(p.clone().addScaledVector(s, rnd(-3, 3)), f, 6, 0.3, 0.2, m._cr % 2 ? PURP : LILAC); }
    for (const v of inLine(ctx, a, A, f, d + 2, W)) if (!m.got.has(v)) { m.got.add(v); ctx.hit(v, 24, true, a); smack(ctx, chest(v), f, 2.8, PURP, SP); fling(a, v, f, 70, 26, 2.2, ctx); }
    return false;
  }
  if (once('end')) { const p = mid.clone().addScaledVector(f, L); drop(m.o3, 0.1); pop(ctx, p, 2.2, PURP, TP, SP); }
  a.override = blend(palm(1), REST, ease(seg(t, TF, TE)));
  if (t < TE) return false;
  finish(a, m); return true;
}

// ================= finishers =================
// One for each of his moves. A move that would knock someone out turns into its own one; punches take turns.
// m.v = 80 + what it was (main.mjs): 0 to 6 = punches, 7 to 10 = moves 1 to 4
export function stepRiftFinish(m, a, dt, ctx, once) { const v = (m.v || 80) - 80, i = v >= 7 && v <= 10 ? v - 7 : v % 4; return [finCollapse, finRedSky, finDoors, finErased][i](m, a, dt, ctx, once); }
// step through a rift to somewhere, facing them
function jump(ctx, a, to, X, air, quick) { if (!air) { ctx.collide(to); to.y = ctx.ground(to.x, to.z); } blinkFx(ctx, a, a.pos.clone(), to, quick); a.pos.copy(to); a.vel.set(0, 0, 0); a.grounded = !air; a.yaw = Math.atan2(X.x - to.x, X.z - to.z); }
// the end of every one: camera and screen back to normal
function wrap(m, a, ctx, once, t, TE) { if (t < TE - 0.15) return false; if (once('back')) ctx.hud(true); ctx.cine(null); if (t < TE) return false; finish(a, m); a.grounded = true; a.pos.y = ctx.ground(a.pos.x, a.pos.z); return true; }

// ---------- finisher 1: Collapse (Undertow) ----------
// He points up. A blue orb opens high over them and the ground lets go of them: they drift up into it with chunks of
// the floor. It swells until it has swallowed them, shrinks to a dot, everything stops, and then it goes off.
function finCollapse(m, a, dt, ctx, once) {
  const { fx, mfx, awk, brt } = ctx, t = m.t, A = a.pos, f = m.f, T = m.T, sd = m.side || 1, g = m.g, low = awk.low, X = m.p0, at = around(m, X, g);
  const T0 = 0.35, TU = 1.6, TS = 2.15, TC = 2.4, TE = 4, TOP = 15, O = V(X.x, g + TOP, X.z);
  if (once('in')) { ctx.hud(false); ctx.trailEnd(); T.f.flash(); jump(ctx, a, at(-9), X); ctx.say('heavy', 0.8, 1.1); }
  a.override = blend(REST, point(1, 1.15), ease(seg(t, 0, 0.25)));
  if (t < T0) { T.pos.copy(X); T.override = rocked(0, 0.7); ctx.dim(0.35 * c01(t / T0)); film(ctx, m, 'in', at(-13.5, 4.6, 4 * sd), at(0, 4), 54); return false; }
  if (once('open')) { m.o1 = orb(ctx, O, 0.6, BLUE); mfx.shock(V(X.x, g, X.z), 24, 0.6, ICE); fx.cracks(V(X.x, g, X.z), 1.2); ctx.say('dash', 1, 0.45); ctx.shake(0.6); awk.star(O, 6, 0.3, ICE); }
  if (t < TC) {
    const u = seg(t, T0, TU); T.pos.set(X.x + Math.sin(t * 5) * 0.5 * u, g + (TOP - 2.6) * ease(u), X.z + Math.cos(t * 5) * 0.5 * u); T.spinX = -TAU * ease(u); T.override = limp;
    m.o1.r = t < TU ? lerp(0.8, 3, ease(u)) + 0.1 * Math.sin(t * 28) : t < TS ? lerp(3, 7, out(seg(t, TU, TS))) + 0.2 * Math.sin(t * 34) : lerp(7, 0.25, ease(seg(t, TS, TC)));
    if (t < TS) { pullFx(ctx, m, O, 16, BLUE, 0.016); if (tk(m, 'rk', low ? 0.24 : 0.12)) { const w = rnd(0, TAU), r = rnd(2, 11); awk.rocks(V(X.x + Math.cos(w) * r, g, X.z + Math.sin(w) * r), 2, 16, 0.5); } if (tk(m, 'wh', 0.4)) awk.wheel(O, 11, 0.5, m._wh % 2 ? ICE : BLUE, 0.14, 3); ctx.shake(0.15 + 0.25 * u); }
    if (tk(m, 'ch', 0.3)) ctx.say('charge', 0.6, 0.6 + 0.5 * u);
    if (t > TS && once('still')) { T.f.root.visible = false; ctx.grade(4, 1, 60, { snap: true, p: 1 }); ctx.say('land', 1, 0.4); }
    if (t < TU) film(ctx, m, 'rise', at(-12, 1.6, 8 * sd), V(X.x, T.pos.y + 2.5, X.z), lerp(64, 56, u), 0, 0.04 * sd);
    else film(ctx, m, 'orb', V(O.x - f.x * 15 + side(f).x * 9 * sd, O.y - 5, O.z - f.z * 15 + side(f).z * 9 * sd), O, 60, 0, -0.05 * sd);
    return false;
  }
  if (once('hit')) {
    T.f.root.visible = true; T.spinX = 0; drop(m.o1, 0.08); ctx.grade(4, 0, 60, { snap: true }); ctx.hit(T, FIN_DMG, true, a); fling(a, T, f, 75, 26, 2.8, ctx);
    ctx.impact(); ctx.flash(0.8); ctx.hitstop(0.16); ctx.shake(2); ctx.dim(0); ctx.say('heavy', 1, 0.5); ctx.say('slam', 1, 0.45);
    pop(ctx, O, 3.6, BLUE, TB, SB); awk.dome(O, 20, 0.7, ICE); awk.star(O, 18, 0.4, WHITE); brt.spark(O, 8, 0.28, SB); mfx.shock(V(X.x, g, X.z), 60, 0.9, BLUE); mfx.shock(V(X.x, g, X.z), 34, 0.6, ICE); awk.rocks(V(X.x, g, X.z), low ? 8 : 16, 26, 0.7);
    for (let i = 0; i < 3; i++) mfx.spin.wave(O, i ? V(0.5 * (i - 1.5), 1, 0.4) : UP, 2, 16 + i * 5, 0.6, i % 2 ? WHITE : BLUE, { wait: i * 0.05, thick: 0.2 });
  }
  a.override = blend(point(1, 1.15), REST, ease(seg(t, TC + 0.6, TE - 0.2)));
  if (t < TC + 0.75) film(ctx, m, 'boom', at(-27, 5, 13 * sd), V(X.x, g + 11, X.z), 66, 0, 0.03 * sd);
  else if (t < TE - 0.15) film(ctx, m, 'after', V(A.x + f.x * 5.5 + side(f).x * 2.4 * sd, A.y + 3.4, A.z + f.z * 5.5 + side(f).z * 2.4 * sd), V(A.x, A.y + 3.6, A.z), 46, 0, -0.03 * sd);
  return wrap(m, a, ctx, once, t, TE);
}

// ---------- finisher 2: Red Sky (Rebound) ----------
// He's gone, and then he's up over them with one hand in the air and a red star growing on the end of it, until it's
// bigger than he is. One frame in red ink, and he drops it on them.
function finRedSky(m, a, dt, ctx, once) {
  const { fx, mfx, awk, brt } = ctx, t = m.t, A = a.pos, f = m.f, s = side(f), T = m.T, sd = m.side || 1, g = m.g, low = awk.low, X = m.p0, at = around(m, X, g), c = V(X.x, g + 2.5, X.z);
  const T0 = 0.3, TG = 1.5, TT = 1.7, TH = 2.05, TL = 2.7, TE = 4, UPY = 17, R = 6.5;
  if (once('in')) { ctx.hud(false); ctx.trailEnd(); T.f.flash(); ctx.hitstop(0.05); ctx.say('heavy', 0.8, 1.1); }
  if (t < TH) { T.pos.copy(X); T.override = rocked(0, 0.5 + 0.4 * seg(t, T0, TG)); }
  if (t < T0) { a.override = blend(REST, sink(0.5), c01(t / T0)); film(ctx, m, 'in', at(-9, 3.8, 6 * sd), at(-1, 3), 54); return false; }
  if (once('up')) { jump(ctx, a, at(-9, UPY), X, true); m.o1 = orb(ctx, hand(a), 0.3, RED); ctx.say('charge', 1, 0.7); }
  const high = at(-9, UPY), sky = high.clone().add(V(0, 7 + R * 0.9, 0)); if (t < TL) { A.copy(high); a.grounded = false; }
  if (t < TT) {                               // it grows
    const u = seg(t, T0, TG); a.override = blend(REST, fistSky(1), ease(c01(u * 3))); m.o1.r = lerp(0.4, R, ease(u)) + 0.12 * Math.sin(t * 30); m.o1.p.lerpVectors(hand(a), sky, ease(u)); ctx.dim(0.55 * u); ctx.shake(0.08 + 0.3 * u);
    if (tk(m, 'rs', low ? 0.04 : 0.018)) { const w = V(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).normalize(), r = m.o1.r + rnd(5, 9); awk.streak(m.o1.p.clone().addScaledVector(w, r), w.clone().negate(), 4, 0.18, 0.14, m._rs % 3 ? RED : ROSE); }
    if (tk(m, 'wv', 0.28)) { mfx.spin.wave(m.o1.p, V(rnd(-0.4, 0.4), 1, rnd(-0.4, 0.4)), m.o1.r, m.o1.r + 5, 0.35, m._wv % 2 ? RED : ROSE, { thick: 0.16 }); ctx.say('charge', 0.6, 0.7 + 0.6 * u); }
    if (t > TG && once('ink')) { ctx.grade(3, 1, 60, { snap: true }); ctx.hitstop(0.08); ctx.say('land', 1, 0.4); }
    film(ctx, m, 'under', at(7.5, 1.5, 5 * sd), V(lerp(X.x, A.x, 0.7), g + lerp(11, 19, ease(u)), lerp(X.z, A.z, 0.7)), lerp(58, 72, u), 0, 0.05 * sd); return false;
  }
  if (t < TH) {                               // and he drops it
    const u = seg(t, TT, TH), p = sky.clone().lerp(c, u * u), d = c.clone().sub(sky).normalize(); if (once('throw')) { ctx.grade(3, 0, 60, { snap: true }); ctx.say('dash', 1, 0.45); ctx.say('swingBig', 1, 0.7); }
    a.override = blend(fistSky(1), punch(1, 0.6), ease(c01(u * 3))); m.o1.p.copy(p); m.o1.r = R; brt.comet(p, d, 5.5, 1.5, 1, TR); if (tk(m, 'dr', 0.02)) awk.streak(p.clone().add(V(rnd(-5, 5), rnd(2, 8), rnd(-5, 5))), d, 12, 0.4, 0.16, m._dr % 2 ? RED : WHITE);
    film(ctx, m, 'drop', at(-4, 5, 27 * sd), at(-3, 12), 66, 0, 0.04 * sd); return false;
  }
  if (once('hit')) {
    const G = V(X.x, g, X.z); drop(m.o1, 0.1); ctx.hit(T, FIN_DMG, true, a); fling(a, T, f, 90, 48, 2.8, ctx); ctx.impact(); ctx.flash(0.9); ctx.hitstop(0.16); ctx.shake(2.6); ctx.dim(0); ctx.slowmo(0.4, 0.4); ctx.say('slam', 1, 0.45); ctx.say('heavy', 1, 0.5);
    pop(ctx, c, 4.4, RED, TR, SR); brt.pillar(G, 6, 120, 1.2, RED); awk.column(G, 5, 130, 0.9, ROSE); awk.dome(c, 22, 0.7, RED); brt.spark(c, 9, 0.3, SR); mfx.blast(G, 32, RED); mfx.shock(G, 80, 1, RED); mfx.shock(G, 44, 0.7, ROSE);
    fx.cracks(G, 2.2); fx.big.craterRocks(G, low ? 8 : 16, 6, 12); fx.debris(G, low ? 12 : 24, 1.3); awk.rocks(G, low ? 10 : 20, 34, 0.9); awk.billow(G, 10, 6, 24, 6, 1.4, 3, 4, 0.8); ctx.slam(V(X.x, 0, X.z), 11, 2, true);
  }
  if (t < TL) { a.override = punch(1, 0.6); film(ctx, m, 'boom', at(-34, 6, 18 * sd), V(X.x, g + 12, X.z), 68, 0, 0.03 * sd); return false; }
  const w = seg(t, TL, TL + 0.55); A.x = high.x; A.z = high.z; A.y = lerp(high.y, ctx.ground(A.x, A.z), w * w); a.override = blend(punch(1, 0.6), w < 1 ? float(1) : REST, ease(w < 1 ? c01(w * 2) : seg(t, TL + 0.55, TE - 0.2)));
  if (w >= 1 && once('land')) { a.grounded = true; fx.big.dust(A, 6, 2, 9, 2.4); mfx.shock(A, 12, 0.35, ROSE); ctx.say('land', 1, 0.8); ctx.shake(0.4); }
  if (t < TE - 0.15) film(ctx, m, 'down', V(high.x - f.x * 9 + s.x * 5 * sd, g + 3, high.z - f.z * 9 + s.z * 5 * sd), V(high.x + f.x * 4, g + lerp(9, 4.2, ease(w)), high.z + f.z * 4), 60);
  return wrap(m, a, ctx, once, t, TE);
}

// ---------- finisher 3: Every Door (Blink) ----------
// Rifts all round them. He goes in one and out of another, hitting them on the way through, quicker every time, until
// there are ten of him. Then he's standing with his back to them, he closes his hand, and every hit lands again at once.
function finDoors(m, a, dt, ctx, once) {
  const { mfx, awk, brt, fx } = ctx, t = m.t, A = a.pos, f = m.f, T = m.T, sd = m.side || 1, g = m.g, X = m.p0, at = around(m, X, g);
  const N = 10, T0 = 0.3, TN = 1.75, TP = 2.35, TE = 3.9, cols = [BLUE, RED, PURP], stars = [SB, SR, SP], rise = 5 * ease(seg(t, T0, TN)), C = V(X.x, g + rise + 3, X.z);
  if (once('in')) { ctx.hud(false); ctx.trailEnd(); T.f.flash(); ctx.say('heavy', 0.8, 1.1); ctx.hitstop(0.05); m.n = -1; m.cuts = []; }
  if (t < T0) { T.pos.copy(X); T.override = rocked(0, 0.7); a.override = blend(REST, sink(0.8), ease(c01(t / T0))); ctx.dim(0.35 * c01(t / T0)); film(ctx, m, 'in', at(-9, 3, 7 * sd), at(-1.5, 3), 54); return false; }
  if (t < TP) { T.pos.set(X.x, g + rise, X.z); }
  if (t < TN) {
    const u = seg(t, T0, TN), n = Math.min(N - 1, Math.floor(N * Math.pow(u, 0.75)));      // the first few you can follow
    if (n !== m.n) {
      m.n = n; const w = m.yaw + Math.PI + n * 2.4, d = V(Math.sin(w), 0, Math.cos(w)), to = V(X.x + d.x * 3, g + rise + (n % 3) * 1.1 - 0.6, X.z + d.z * 3), k = n % 3; to.y = Math.max(to.y, g); jump(ctx, a, to, X, true, true);
      awk.portal(V(X.x + d.x * 5.5, to.y + 3, X.z + d.z * 5.5), d.clone().negate(), 3, 0.3); smack(ctx, C, d.clone().negate(), 0.55 + n * 0.05, cols[k], stars[k]); mfx.slash(C, a.yaw, 5.5, rnd(-1.3, 1.3), 0.2, cols[k]); m.cuts.push([w, cols[k]]); T.override = rocked(n, 1.2);
    }
    a.override = n % 3 === 0 ? punch(1) : n % 3 === 1 ? heel(1, 0.6) : punch(1, 0.5); const cw = m.yaw + Math.PI + sd * (0.9 + 1.5 * u); film(ctx, m, 'doors', V(X.x + Math.sin(cw) * 13, g + 3.4 + rise * 0.6, X.z + Math.cos(cw) * 13), C, lerp(60, 52, u), 0, 0.04 * sd); return false;
  }
  if (once('turn')) { jump(ctx, a, at(8), X); a.yaw = m.yaw; ctx.grade(4, 1, 60, { snap: true, p: 1 }); ctx.say('land', 1, 0.5); T.override = rocked(1, 1.3); }
  if (t < TP) {                               // his back to them. The hand closes
    a.override = blend(REST, hold2(0.5), ease(seg(t, TN, TN + 0.2))); film(ctx, m, 'back', at(14, 2.6, 2.6 * sd), at(6, 4.4), 42, 0, -0.04 * sd); return false;
  }
  if (once('hit')) {
    ctx.grade(4, 0, 60, { snap: true }); ctx.hit(T, FIN_DMG, true, a); fling(a, T, V(-f.x, 0, -f.z), 95, 34, 2.8, ctx); ctx.impact(); ctx.flash(0.7); ctx.hitstop(0.14); ctx.shake(1.9); ctx.dim(0); ctx.say('heavy', 1, 0.55); ctx.say('slam', 1, 0.6);
    pop(ctx, C, 3, PURP, 1, SP); for (const [w, col] of m.cuts) { const d = V(Math.sin(w), 0.25 * Math.sin(w * 3), Math.cos(w)); awk.streak(C.clone().addScaledVector(d, 9), d, 18, 0.5, 0.35, col); }
    for (let i = 0; i < 3; i++) mfx.slash(C, m.yaw + i, 11, -0.9 + i * 0.9, 0.35, cols[i]); awk.star(C, 14, 0.4, WHITE); mfx.shock(V(X.x, g, X.z), 46, 0.8, PURP); fx.cracks(V(X.x, g, X.z), 1.5);
  }
  a.override = blend(hold2(0.5), REST, ease(seg(t, TP + 0.5, TE - 0.3)));
  if (t < TE - 0.15) film(ctx, m, 'walk', at(19, 2.8, 4.5 * sd), at(6, 5.2), 50, 0, 0.02 * sd);
  return wrap(m, a, ctx, once, t, TE);
}

// ---------- finisher 4: Erased (Erasure) ----------
// He's behind them. Blue and red together point-blank in their back: purple, and they're gone over the horizon.
function finErased(m, a, dt, ctx, once) {
  const { mfx, awk, brt } = ctx, t = m.t, A = a.pos, T = m.T, sd = m.side || 1, TM = 0.9, TE = 2.6;
  if (once('in')) { ctx.hud(false); ctx.trailEnd(); m.b = away(A, T.pos); const to = T.pos.clone().addScaledVector(m.b, 3); to.y = ctx.ground(to.x, to.z); blinkFx(ctx, a, A.clone(), to); A.copy(to); a.yaw = Math.atan2(-m.b.x, -m.b.z); T.f.flash(); ctx.slowmo(0.5, 0.6); }
  const b = m.b, P = T.pos, mid = V(A.x, A.y + 3, A.z).addScaledVector(b, -1.6);
  if (t < TM) {
    T.override = rocked(0, 0.8);
    const u = seg(t, 0, TM); a.override = blend(REST, palm(1), ease(u)); ctx.dim(0.6 * u);
    if (once('orbs')) { m.o1 = orb(ctx, handL(a), 0.3, BLUE); m.o2 = orb(ctx, hand(a), 0.3, RED); }
    m.o1.p.lerpVectors(handL(a), mid, ease(u)); m.o2.p.lerpVectors(hand(a), mid, ease(u)); m.o1.r = m.o2.r = 0.3 + 0.6 * u;
    film(ctx, m, 'back', V(A.x + b.x * 3 + side(b).x * 5 * sd, A.y + 3.4, A.z + b.z * 3 + side(b).z * 5 * sd), mid, 46, 0, 0.03 * sd); return false;
  }
  if (once('hit')) {
    dropAll(m); ctx.hit(T, FIN_DMG, true, a); fling(a, T, V(-b.x, 0.25, -b.z).normalize(), 130, 24, 2.8, ctx); ctx.impact(); ctx.flash(0.8); ctx.grade(4, 1, 60, { snap: true, p: 1 }); ctx.hitstop(0.16); ctx.shake(1.8); ctx.dim(0);
    pop(ctx, mid, 2.6, PURP, TP, SP); awk.star(mid, 12, 0.4, WHITE); mfx.shock(V(A.x, A.y, A.z), 30, 0.6, PURP); ctx.say('heavy', 1, 0.5);
  }
  if (t > TM + 0.25 && once('col')) ctx.grade(4, 0, 30);
  a.override = blend(palm(1), REST, ease(seg(t, TM + 0.4, TE - 0.2)));
  if (t < TE - 0.15) { brt.tunnel(mid, P.clone().setY(P.y + 2), 2.4, 1 - seg(t, TM, TE - 0.4), TP, 0.4, 1.5); film(ctx, m, 'gone', V(A.x + b.x * 6, A.y + 4, A.z + b.z * 6), V(P.x, P.y + 2, P.z), 58, 0.3); }
  else { if (once('back')) ctx.hud(true); ctx.cine(null); }
  if (t < TE) return false;
  finish(a, m); return true;
}

export const RIFT_STEP = { undertow: stepUndertow, rebound: stepRebound, blink: stepBlink, erase: stepErase, ...RIFT_AWAKE_STEP };
export { dropRift };
