// Water Spirit's finishers: what happens when one of his hits would knock someone out. One for his punches, one for the
// uppercut, one for the slam down and one for each of his four moves. All of them are film shots.
// m.v = 100 + what it was (main.mjs): 0 to 3 = punches, 4 uppercut, 5 dash hit, 6 slam down, 7 to 10 = moves 1 to 4, 12 in the air
import { c01, ease, out, lerp, seg, V, TAU, fling, rocked, limp } from './move-util.mjs?v=3';
import { film, blend, REST, rnd, UP, punch, palm, fistSky, load, sink, round, curl } from './garoku-kit.mjs?v=1';
import { tk, chest, side, around, hand } from './rift-kit.mjs?v=3';
import { SEA, AQUA, FOAM, WHITE, SW, UNDER, WATER_FIN_DMG, home, frames, smack, crash, melt, gather, cut, ring, draw, lift, hammer, surf, swim, drift } from './water-kit.mjs?v=4';

export function stepWaterFinish(m, a, dt, ctx, once) { const v = (m.v || 100) - 100; return (v === 4 || v === 12 ? finSky : v === 6 ? finAnvil : v === 7 ? finTide : v === 8 ? finFalls : v === 9 ? finBead : v === 10 ? finDrown : finDrops)(m, a, dt, ctx, once); }
const DN = V(0, -1, 0);
// the start of every one
const open = (m, a, ctx, once) => { if (!once('in')) return; m.gx = ctx.ground(m.p0.x, m.p0.z); ctx.hud(false); ctx.trailEnd(); m.T.f.flash(); ctx.say('heavy', 0.8, 1.1); ctx.say('surge', 0.8, 1.2); };
const kill = (m, a, ctx) => ctx.hit(m.T, WATER_FIN_DMG, true, a);
const carryUp = (P) => { P.armL.x = P.armR.x = -2.9; P.armL.z = 0.4; P.armR.z = -0.4; P.armL.b = P.armR.b = 0.3; P.head.x = -0.5; P.legL.x = 0.2; P.legR.x = -0.2; };

// ---------- punches: Thousand Drops ----------
// He runs round them as water, a hit from a new side every time with a copy of him left hanging at each one. Then he
// stops in front of them, all that water pours into one fist, and the fist that comes out of it is the size of a car.
function finDrops(m, a, dt, ctx, once) {
  const { wfx, spirit, mfx, brt } = ctx, t = m.t, A = a.pos, f = m.f, T = m.T, sd = m.side || 1, N = 11, IV = 0.135, T0 = 0.42, T1 = T0 + N * IV, T2 = T1 + 0.75, TE = T2 + 1.9;
  open(m, a, ctx, once); const g = m.gx, X = m.p0, at = around(m, X, g); ctx.sea(1); ctx.dim(t < T2 + 0.4 ? 0.5 : 0.2); a.f.waterHot = t < T2 ? 1 : 0;
  if (t < T0) { const u = seg(t, 0, T0); A.lerpVectors(m.a0, at(-4.2), ease(u)); A.y = ctx.ground(A.x, A.z); T.pos.set(X.x, g, X.z); T.override = rocked(0, 0.8); a.override = blend(REST, draw(1), ease(u)); gather(ctx, m, hand(a), 5, 5); film(ctx, m, 'in', at(-7.6, 2.6, 4.2 * sd), at(-2.6, 3.4), 48, 0, 0.07 * sd); return false; }
  if (t < T1) {
    const n = Math.min(N - 1, Math.floor((t - T0) / IV)), u = c01((t - T0 - n * IV) / IV), w = m.yaw + n * 2.2 * sd, D = V(Math.sin(w), 0, Math.cos(w)), y = [0, 1.6, 0.6, 2.4, 0.2, 2, 1, 0, 2.2, 0.8, 1.6][n], lf = 1.6 * seg(t, T0, T1);
    if (n !== m.n) { if (m.n !== undefined) mfx.spin.ghost(a.f, 0.42, n % 2 ? AQUA : SEA, 0.85); m.n = n; m.got = false; ctx.say('dash', 0.5, 1.5); wfx.drops(chest(T), 6, 14, 0.14); }
    A.set(X.x - D.x * lerp(5.4, 2.6, out(u)), g + y + lf * 0.6, X.z - D.z * lerp(5.4, 2.6, out(u))); a.yaw = w; a.grounded = false; a.override = n % 3 === 2 ? round(1, out(u)) : n % 3 ? punch(out(u)) : blend(load(1), punch(1), out(u)); wfx.jet(2, V(A.x - D.x * 5, A.y + 2, A.z - D.z * 5), chest(a, 2.6), 0.7 * (1 - u * 0.5), 0.9);
    T.pos.set(X.x, g + lf, X.z); T.override = rocked(n, 1.35);
    if (u > 0.4 && !m.got) { m.got = true; ctx.hit(T, 1, false, a); smack(ctx, chest(T, 2.2 + (n % 3) * 0.6), D, 1.15 + 0.05 * n); cut(ctx, chest(T, 2.6), w, 4.2, rnd(-1, 1), n % 2 * 3, 0.24); }
    const c = (t - T0) * 2.2 * sd; if (n < 4) film(ctx, m, 'a', V(X.x + Math.sin(m.yaw + 1.2 * sd + c) * 11, g + 2.2, X.z + Math.cos(m.yaw + 1.2 * sd + c) * 11), at(0, 3.4), 58, 0, 0.08 * sd); else if (n < 8) film(ctx, m, 'b', V(X.x + Math.sin(m.yaw - 2 * sd - c) * 10, g + 7.4, X.z + Math.cos(m.yaw - 2 * sd - c) * 10), at(0, 3.6), 60, 0, -0.1 * sd); else film(ctx, m, 'c', V(X.x + Math.sin(m.yaw + c * 0.6) * 12, g + 1.1, X.z + Math.cos(m.yaw + c * 0.6) * 12), at(0, 4.2), 62, 0, 0.06 * sd); return false;
  }
  if (t < T2) {                               // it all goes into one fist
    const u = seg(t, T1, T2); if (once('stop')) { const q = at(-4.6); q.y = ctx.ground(q.x, q.z); melt(ctx, a, A.clone(), q); A.copy(q); a.yaw = m.yaw; a.grounded = true; ctx.say('charge', 1, 0.9); m.o1 = wfx.orb(hand(a), 0.5, false, 0.6); }
    a.override = blend(load(0.6), load(1.1), ease(u)); const h = hand(a); m.o1.p.copy(h); m.o1.r = lerp(0.35, 0.95, ease(u)) + 0.06 * Math.sin(t * 40); gather(ctx, m, h, 9, 7, 0.035); T.pos.set(X.x, g + 1.6 * (1 - 0.4 * u), X.z); T.override = rocked(0, 1.5); ctx.shake(0.1 + 0.25 * u);
    film(ctx, m, 'fist', at(lerp(-2.4, -1.8, u), 2.4, 6.4 * sd), V(h.x, h.y + 0.5, h.z), lerp(56, 46, u), 0, -0.1 * sd); return false;
  }
  if (once('hit')) { wfx.drop(m.o1, 0.04); m.o1 = null; m.h = chest(T, 2.6); kill(m, a, ctx); smack(ctx, m.h, f, 3.4); ctx.say('slam', 1, 0.7); ctx.say('surge', 1, 0.9); ctx.slowmo(0.3, 0.4); fling(a, T, f, 105, 26, 2.8, ctx); brt.pillar(V(X.x, g, X.z), 2.2, 70, 0.6, SEA); for (let i = 1; i < 6; i++) { const p = at(i * 8); p.y = ctx.ground(p.x, p.z); wfx.crown(p, 3 + i * 0.8, 5 + i, 0.6 + i * 0.1); } mfx.spin.wave(m.h, f, 1, 16, 0.5, AQUA, { thick: 0.2 }); mfx.spin.wave(m.h, f, 1, 11, 0.4, WHITE, { thick: 0.14, wait: 0.05 }); ctx.slam(V(X.x, 0, X.z), 6, 1); }
  const u = seg(t, T2, T2 + 0.55); a.override = blend(punch(1.1), REST, ease(seg(t, TE - 0.8, TE - 0.2))); if (u < 1) { const p = at(lerp(1, 30, out(u)), 3.4), b = at(-2.2, 3.4); spirit.arm(0, b, p, 1.9, { fist: true, hot: 0.55 }); wfx.jet(0, b, p.clone().addScaledVector(f, -6), 2.1, 1 - seg(u, 0.75, 1)); wfx.wave(1, at(lerp(0, 27, out(u)), 0), m.yaw, 7, 6, 0.5, 1 - seg(u, 0.7, 1)); }
  else if (once('burst')) { const p = at(34, 3.4); wfx.splat(p, 12, 0.4, 15); crash(ctx, at(32), 1.8); wfx.drops(p, 60, 50, 0.34, { dir: f }); }
  frames(ctx, m, 'a', T2, m.h, [1, 0, 2]);
  if (t < TE - 0.15) { if (t < T2 + 0.3) film(ctx, m, 'side', at(4, 2.6, 15 * sd), at(4, 3.6), 62, 0, 0.05 * sd); else film(ctx, m, 'far', at(lerp(-9, -8, seg(t, T2, TE)), 3.6, 4.4 * sd), at(8, 4), 64, 0, -0.04 * sd); } return home(m, a, ctx, once, t, TE);
}

// ---------- uppercut: Moonwater ----------
// The uppercut sends them up on a column of water that just keeps going. At the top it opens into a ball of water with
// the two of them in it, everything goes quiet, and then he knocks them straight back down through the middle of it.
function finSky(m, a, dt, ctx, once) {
  const { wfx, mfx } = ctx, t = m.t, A = a.pos, f = m.f, T = m.T, sd = m.side || 1, T0 = 0.5, T1 = 1.5, T2 = 2.45, T3 = 2.72, TE = 4.6, TOP = 46;
  open(m, a, ctx, once); const g = m.gx, X = V(m.p0.x, g, m.p0.z), at = around(m, X, g); ctx.sea(1); ctx.dim(t < T3 ? 0.35 + 0.3 * seg(t, T0, T1) : 0.3); a.f.waterHot = 1;
  if (t < T0) {
    const u = seg(t, 0.12, T0); a.grounded = false; A.copy(at(-1.8)); A.y = g + 3 * out(u); a.override = blend(sink(1), fistSky(1), out(seg(t, 0.06, 0.16))); T.pos.set(X.x, g + 2 + 4 * out(u), X.z); T.override = rocked(1, 1.3);
    if (t > 0.12 && once('up')) { ctx.hit(T, 4, true, a); smack(ctx, chest(T, 2), UP, 2.6); wfx.geyser(X, 1.7, TOP, 1.35); wfx.crown(X, 4.2, 4, 0.6, 15); wfx.drops(X, 40, 44, 0.3); mfx.shock(X, 30, 0.5, AQUA); ctx.slam(V(X.x, 0, X.z), 5, 1); ctx.say('splash', 1, 0.6); ctx.say('surge', 1, 0.9); }
    if (t > 0.12) frames(ctx, m, 'a', 0.12, chest(T, 2), [0, 1]); film(ctx, m, 'in', at(-3.4, 0.9, 6.4 * sd), at(0, 4.4), 62, 0, 0.14 * sd); return false;
  }
  if (t < T1) {                               // up and up
    const u = seg(t, T0, T1), y = lerp(6, TOP, ease(u)), w = u * 14; T.pos.set(X.x, g + y, X.z); T.override = rocked(Math.floor(t * 8), 1.3); T.spinX = -u * TAU; A.set(X.x + Math.sin(w) * 3.4, g + y - 3, X.z + Math.cos(w) * 3.4); a.yaw = w + 1.57; a.override = swim(0.4 * Math.sin(t * 20)); wfx.jet(0, V(X.x, g, X.z), V(X.x, g + y - 1.5, X.z), 1.7); wfx.jet(1, A.clone().add(V(-Math.cos(w) * 3, 0, Math.sin(w) * 3)), V(A.x, A.y + 2, A.z), 0.7); if (tk(m, 'd', 0.05)) wfx.drops(V(X.x, g + y, X.z), 6, 18, 0.24);
    if (u < 0.45) film(ctx, m, 'up1', at(-8, 1.2, 5 * sd), V(X.x, g + y, X.z), 74, 0, 0.1 * sd); else film(ctx, m, 'up2', V(X.x - f.x * 11, g + y + 7, X.z - f.z * 11), V(X.x, g + y - 1, X.z), 62, 0, -0.12 * sd); return false;
  }
  const C = V(X.x, g + TOP + 4, X.z);
  if (t < T2) {                               // a moon made of water
    const u = seg(t, T1, T2); T.spinX = 0; if (once('moon')) { m.o1 = wfx.orb(C, 2, true, 0.35); m.o2 = wfx.orb(C, 1, false, 0.5); ctx.say('bubble', 1, 0.4); ctx.say('surge', 0.8, 0.6); mfx.spin.wave(C, UP, 2, 20, 0.7, FOAM, { thick: 0.12 }); } m.o1.r = lerp(2, 8.5, out(c01(u * 2.2))) + 0.15 * Math.sin(t * 9); T.pos.set(C.x, C.y - 4 - 0.4 * u, C.z); T.override = drift(t * 1.4);
    A.set(C.x - f.x * 1.2, C.y + lerp(-2, 2.4, ease(u)), C.z - f.z * 1.2); a.yaw = m.yaw; a.override = blend(swim(0), hammer(0), ease(seg(u, 0.3, 0.8))); const h = V(A.x, A.y + 5.2, A.z); m.o2.p.copy(h); m.o2.r = 0.3 + 1.7 * ease(seg(u, 0.4, 1)); gather(ctx, m, h, 8, 4); ctx.dim(0.75);
    film(ctx, m, 'moon', V(C.x + f.z * 19 * sd - f.x * lerp(7, 3, u), C.y - 3, C.z - f.x * 19 * sd - f.z * lerp(7, 3, u)), V(C.x, C.y, C.z), lerp(58, 50, u), 0, 0.05 * sd); return false;
  }
  if (once('down')) { wfx.drop(m.o1, 0.04); wfx.drop(m.o2, 0.04); m.o1 = m.o2 = null; m.h = chest(T, 3); ctx.hit(T, 4, true, a); smack(ctx, m.h, DN, 3.2); wfx.splat(C, 15, 0.4, 16); wfx.drops(C, 80, 40, 0.34); mfx.spin.wave(C, UP, 2, 34, 0.6, AQUA, { thick: 0.14 }); wfx.geyser(X, 3.6, TOP + 6, 1, true); ctx.say('swingBig', 1, 0.6); }
  frames(ctx, m, 'b', T2, m.h, [1, 0, 2]);
  if (t < T3) { const u = seg(t, T2, T3), y = lerp(TOP, 0, u * u); a.override = hammer(1); A.set(C.x - f.x * 1.2, C.y + 2.4 - 5 * u, C.z - f.z * 1.2); T.pos.set(X.x, g + y, X.z); T.override = limp; T.spinX = 2.6; wfx.jet(0, V(X.x, g + TOP, X.z), V(X.x, g + y, X.z), 2.4); film(ctx, m, 'fall', at(-13, 2, 9 * sd), V(X.x, g + y * 0.6 + 4, X.z), 70, 0, -0.06 * sd); return false; }
  if (once('land')) { T.spinX = 0; T.pos.set(X.x, g, X.z); kill(m, a, ctx); crash(ctx, X, 2.6); fling(a, T, f, 4, 26, 2.8, ctx); ctx.slowmo(0.35, 0.45); for (let i = 0; i < 6; i++) { const w = i / 6 * TAU; wfx.geyser(V(X.x + Math.sin(w) * 11, g, X.z + Math.cos(w) * 11), 1.4, 16, 0.9); } }
  frames(ctx, m, 'c', T3, V(X.x, g + 2, X.z), [2, 1]);
  const u = seg(t, T3, TE - 0.9), q = at(-7); a.spinX = u < 1 ? TAU * 2 * ease(u) : 0; A.set(q.x, lerp(C.y - 2, ctx.ground(q.x, q.z), u * u), q.z); a.yaw = m.yaw; a.override = u < 1 ? curl(1) : blend(sink(0.8), REST, ease(seg(t, TE - 0.9, TE - 0.3))); wfx.rain(0.9 * (1 - seg(t, TE - 0.8, TE))); if (u >= 1 && once('feet')) { a.grounded = true; wfx.crown(A, 4, 3, 0.5); wfx.drops(A, 14, 16, 0.2); ctx.say('land', 1, 0.8); }
  if (t < TE - 0.15) { if (t < T3 + 0.8) film(ctx, m, 'boom', at(-22, 7, 14 * sd), at(0, 6), 66, 0, 0.04 * sd); else film(ctx, m, 'end', at(-13.5, 4.2, 4.6 * sd), at(-6.4, 3), 54, 0, -0.06 * sd); } return home(m, a, ctx, once, t, TE);
}

// ---------- slam down: The Sea Falls ----------
// Into the floor with both fists, up off the bounce, and while they hang there the sky over them fills with water. It
// closes into one enormous fist. He swings, and it comes down.
function finAnvil(m, a, dt, ctx, once) {
  const { wfx, spirit, mfx, brt } = ctx, t = m.t, A = a.pos, f = m.f, T = m.T, sd = m.side || 1, T0 = 0.34, T1 = 0.95, T2 = 2.15, T3 = 2.42, TE = 4.5, HY = 34;
  open(m, a, ctx, once); const g = m.gx, X = V(m.p0.x, g, m.p0.z), at = around(m, X, g); ctx.sea(1); ctx.dim(t < T3 ? 0.35 + 0.35 * seg(t, T0, T2) : 0.25); a.f.waterHot = 1;
  if (t < T0) { const u = seg(t, 0, T0); A.copy(at(-2.4)); A.y = g + 5.5 * Math.sin(Math.PI * Math.min(1, u * 0.85 + 0.15)); a.grounded = false; a.override = hammer(ease(seg(u, 0.5, 1))); T.pos.set(X.x, g + 1.6 * (1 - u), X.z); T.override = rocked(0, 1.2); film(ctx, m, 'in', at(-5, 1.2, 7.6 * sd), at(-0.6, 3), 58, 0, 0.1 * sd); return false; }
  if (once('one')) { A.y = ctx.ground(A.x, A.z); ctx.hit(T, 4, true, a); crash(ctx, X, 1.2); m.h = chest(T, 1.5); }
  frames(ctx, m, 'a', T0, m.h, [0, 1]);
  if (t < T1) {                               // off the bounce
    const u = seg(t, T0, T1); T.pos.set(X.x, g + 9 * out(u), X.z); T.override = limp; T.spinX = -u * 4; a.override = blend(hammer(1), sink(0.8), ease(u)); film(ctx, m, 'bounce', at(-15, 5, 9 * sd), V(X.x, g + 5 + 4 * u, X.z), 62, 0, -0.08 * sd); if (u > 0.5 && tk(m, 'r', 0.1)) wfx.drops(X, 6, 20, 0.2); return false;
  }
  const O = V(X.x, g + HY, X.z);
  if (t < T2) {                               // the sky fills with it
    const u = seg(t, T1, T2), q = at(-6.5); q.y = ctx.ground(q.x, q.z); if (once('leap')) { ctx.say('charge', 1, 0.6); ctx.say('surge', 1, 0.7); melt(ctx, a, A.clone(), q); A.copy(q); a.grounded = true; m.o1 = wfx.orb(O, 1, false, 0.5); } a.override = blend(lift(1, 0), lift(1, 1.4), ease(u));
    T.pos.set(X.x, g + 9 + 0.5 * Math.sin(t * 4), X.z); T.spinX = -4 - u; T.override = drift(t); m.o1.r = Math.max(0.1, lerp(1, 9.5, ease(c01(u * 1.5))) * (1 - seg(u, 0.78, 0.92))); gather(ctx, m, O, 22, 8, 0.04);
    if (u > 0.74) { if (once('fist')) { wfx.splat(O, 20, 0.35, 15); ctx.say('heavy', 1, 0.6); ctx.say('splash', 1, 0.6); ctx.shake(1); mfx.spin.wave(O, UP, 3, 30, 0.6, AQUA, { thick: 0.14 }); } spirit.arm(0, V(O.x, O.y + 40, O.z), V(O.x, O.y - 4 + 3 * seg(u, 0.74, 1), O.z), 11, { fist: true, hot: 0.55 }); wfx.jet(0, V(O.x, O.y + 60, O.z), V(O.x, O.y + 16, O.z), 6.6); }
    wfx.rain(u); ctx.shake(0.1 + 0.3 * u); if (u < 0.5) film(ctx, m, 'sky', at(-11, 1.2, 4 * sd), V(X.x, g + lerp(8, 22, u * 2), X.z), 72, 0, 0.05 * sd); else film(ctx, m, 'look', at(-33, 5, -25 * sd), V(X.x, g + 22, X.z), 70, 0, -0.08 * sd); return false;
  }
  if (t < T3) { const u = seg(t, T2, T3), y = lerp(HY - 1, 3.6, u * u); if (once('drop')) { wfx.drop(m.o1, 0.05); m.o1 = null; ctx.say('swingBig', 1, 0.5); ctx.say('dash', 1, 0.4); } a.override = blend(lift(1, 1.4), hammer(1), ease(u)); spirit.arm(0, V(O.x, O.y + 40, O.z), V(O.x, g + y, O.z), 11, { fist: true, hot: 0.55 }); wfx.jet(0, V(O.x, O.y + 60, O.z), V(O.x, g + y + 22, O.z), 6.6); T.pos.y = Math.min(T.pos.y, Math.max(g, g + y - 4)); ctx.shake(0.5); film(ctx, m, 'down', at(-33, 5, -25 * sd), V(X.x, g + lerp(22, 14, u), X.z), 70, 0, -0.08 * sd); return false; }
  if (once('boom')) { T.spinX = 0; T.pos.set(X.x, g, X.z); kill(m, a, ctx); crash(ctx, X, 3.2); wfx.geyser(X, 5, 60, 1.3); brt.pillar(X, 5, 160, 1, SEA); ctx.slowmo(0.4, 0.4); fling(a, T, f, 6, 24, 3, ctx); mfx.shock(X, 80, 1, AQUA); }
  frames(ctx, m, 'b', T3, V(X.x, g + 3, X.z), [1, 0, 2]);
  const u = seg(t, T3, T3 + 0.9); if (u < 1) { for (let i = 0; i < 3; i++) { const w = m.yaw + i * TAU / 3 + 0.5, D = V(Math.sin(w), 0, Math.cos(w)), p = V(X.x + D.x * (6 + 34 * u), g, X.z + D.z * (6 + 34 * u)); p.y = ctx.ground(p.x, p.z); wfx.wave(i, p, w, 12 + 12 * u, 9 * (1 - u * 0.7), 0.5, 1 - seg(u, 0.75, 1)); } spirit.arm(0, V(O.x, O.y + 40, O.z), V(O.x, g + 3.6, O.z), 11, { fist: true, hot: 0.55, gone: c01(u * 2.4) }); }
  a.override = blend(hammer(1), REST, ease(seg(t, TE - 1, TE - 0.3))); wfx.rain(1 - seg(t, TE - 1, TE)); if (t < TE - 0.15) { if (t < T3 + 1) film(ctx, m, 'boom', at(-34, 12, -18 * sd), at(0, 8), 66, 0, 0.04 * sd); else film(ctx, m, 'end', at(-13.5, 4.4, 4.4 * sd), V(A.x, A.y + 3.6, A.z), 54, 0, 0.06 * sd); } return home(m, a, ctx, once, t, TE);
}

// ---------- 1 Riptide: Two Seas ----------
// The wave carries them off across the arena with him riding on top of it. A second one is coming the other way.
function finTide(m, a, dt, ctx, once) {
  const { wfx, mfx, brt } = ctx, t = m.t, A = a.pos, f = m.f, T = m.T, sd = m.side || 1, T0 = 0.45, T1 = 2, T2 = 2.3, TE = 4.2, L = 34;
  open(m, a, ctx, once); const g = m.gx, X = m.p0, at = around(m, X, g), s = side(f); ctx.sea(1); ctx.dim(0.45);
  if (t < T0) { const u = seg(t, 0, T0); A.lerpVectors(m.a0, at(-6), ease(u)); A.y = ctx.ground(A.x, A.z); a.override = blend(REST, lift(1, 0.6), ease(u)); T.pos.set(X.x, g, X.z); T.override = rocked(1, 0.7); wfx.wave(0, at(-9), m.yaw, 9, 0.2 + 11 * ease(u), 0.15); if (once('rise')) { ctx.say('surge', 1, 0.8); ctx.say('splash', 0.9, 0.7); } film(ctx, m, 'in', at(6, 1, 4 * sd), at(-5, 5 * u + 2.5), 64, 0, 0.07 * sd); return false; }
  // stop short of anything solid
  if (!m.end) { let d = 0; for (; d < L; d += 2) { const p = at(d + 2), q = p.clone(); ctx.collide(q); if (q.distanceTo(p) > 0.8) break; } m.D = Math.max(6, d); m.end = at(m.D); m.end.y = ctx.ground(m.end.x, m.end.z); }
  const put = (d) => { const p = at(d); p.y = ctx.ground(p.x, p.z); return p; };
  if (t < T1) {
    const u = seg(t, T0, T1), d = lerp(-4, m.D, 1 - (1 - u) ** 1.4), p = put(d), j = Math.sin(t * 6); wfx.wave(0, p, m.yaw, 10, 11, 0.45 + 0.2 * u); T.pos.set(p.x + f.x * 4, p.y + 3.4 + 1.4 * Math.sin(t * 5), p.z + f.z * 4); T.spinX = -t * 5; T.override = rocked(Math.floor(t * 7), 1.3); A.set(p.x + f.x * 0.4, p.y + 10.2 + 0.4 * j, p.z + f.z * 0.4); a.grounded = false; a.override = surf(j); ctx.shake(0.18);
    if (tk(m, 'h', 0.22)) { ctx.hit(T, 1, false, a); smack(ctx, chest(T), f, 1.1); } if (tk(m, 'd', 0.05)) { wfx.drops(V(p.x, p.y + 10, p.z), 6, 18, 0.24, { dir: f }); wfx.pool(p, 8, 1.2); }
    if (u > 0.45) { const q = seg(u, 0.45, 1), b = put(m.D + lerp(34, 6, q)); wfx.wave(1, b, m.yaw + Math.PI, 12, 0.2 + 12 * ease(c01(q * 3)), 0.3 + 0.3 * q); if (once('two')) ctx.say('surge', 1, 0.65); }
    if (u < 0.5) film(ctx, m, 'ride', V(p.x + f.x * 13 + s.x * 9 * sd, p.y + 2.4, p.z + f.z * 13 + s.z * 9 * sd), V(p.x, p.y + 6.4, p.z), 64, 0, 0.1 * sd); else film(ctx, m, 'two', V(m.end.x + s.x * 30 * sd, m.end.y + 8, m.end.z + s.z * 30 * sd), V(m.end.x, m.end.y + 6, m.end.z), 62, 0, -0.03 * sd); return false;
  }
  const E = m.end;
  if (t < T2) { const u = seg(t, T1, T2); if (once('meet')) { T.spinX = 0; ctx.hit(T, 2, true, a); m.h = V(E.x, E.y + 4.5, E.z); smack(ctx, m.h, UP, 2.8); wfx.splat(m.h, 13, 0.4, 15); ctx.say('slam', 1, 0.7); ctx.shake(1.4); const q = put(m.D - 13); A.copy(q); a.grounded = true; melt(ctx, a, null, q); } T.pos.set(E.x, E.y + 3 + 5 * u, E.z); T.override = rocked(0, 1.5); wfx.wave(0, put(m.D - 2.4), m.yaw, 11, 12 + 4 * u, 0.85); wfx.wave(1, put(m.D + 2.4), m.yaw + Math.PI, 12, 12 + 4 * u, 0.85); a.override = blend(palm(1), lift(1, 1), ease(u)); frames(ctx, m, 'a', T1, m.h, [0, 2]); film(ctx, m, 'meet', V(E.x + s.x * 27 * sd, E.y + 6, E.z + s.z * 27 * sd), V(E.x, E.y + 8, E.z), 62, 0, 0.04 * sd); return false; }
  if (once('boom')) { kill(m, a, ctx); crash(ctx, E, 2.6); wfx.geyser(E, 4.4, 62, 1.4); wfx.geyser(V(E.x + s.x * 8, E.y, E.z + s.z * 8), 2, 30, 1.1); wfx.geyser(V(E.x - s.x * 8, E.y, E.z - s.z * 8), 2, 30, 1.1); brt.pillar(E, 3.6, 120, 0.9, AQUA); fling(a, T, f, 16, 74, 3, ctx); ctx.slowmo(0.35, 0.45); mfx.shock(E, 70, 0.9, AQUA); }
  frames(ctx, m, 'b', T2, V(E.x, E.y + 6, E.z), [1, 0, 2]); a.override = blend(lift(1, 1.4), REST, ease(seg(t, TE - 0.9, TE - 0.3))); wfx.rain(1 - seg(t, TE - 1, TE));
  if (t < TE - 0.15) { if (t < T2 + 0.75) film(ctx, m, 'boom', V(E.x + s.x * 34 * sd - f.x * 18, E.y + 5, E.z + s.z * 34 * sd - f.z * 18), V(E.x, E.y + 14, E.z), 68, 0, 0.05 * sd); else film(ctx, m, 'end', V(A.x - f.x * 5.5 + s.x * 3 * sd, A.y + 1.7, A.z - f.z * 5.5 + s.z * 3 * sd), V(A.x + f.x * 5, A.y + 5.5, A.z + f.z * 5), 60, 0, -0.05 * sd); } return home(m, a, ctx, once, t, TE);
}

// ---------- 2 Cascade: Under the Falls ----------
// A waterfall comes out of the sky and pins them where they stand. He walks up to it like it's nothing, and punches
// straight through.
const walk = (s) => (P) => { P.torso.x = 0.06; P.legL.x = 0.5 * s; P.legR.x = -0.5 * s; P.legL.b = 0.3 + 0.2 * s; P.legR.b = 0.3 - 0.2 * s; P.armL.x = -0.3 * s; P.armR.x = 0.3 * s; P.armL.z = 0.18; P.armR.z = -0.18; P.armL.b = P.armR.b = 0.25; };
function finFalls(m, a, dt, ctx, once) {
  const { wfx, mfx } = ctx, t = m.t, A = a.pos, f = m.f, T = m.T, sd = m.side || 1, T0 = 0.5, T1 = 2.1, T2 = 2.35, TE = 4.1;
  open(m, a, ctx, once); const g = m.gx, X = V(m.p0.x, g, m.p0.z), at = around(m, X, g); ctx.sea(1); ctx.dim(0.5); a.grounded = true; wfx.rain(t < T2 ? seg(t, 0, T0) : 1 - seg(t, T2 + 0.4, TE));
  if (t < T0) { const u = seg(t, 0, T0), q = at(-11); A.lerpVectors(m.a0, q, ease(u)); A.y = ctx.ground(A.x, A.z); a.override = blend(REST, fistSky(1), ease(u)); T.pos.set(X.x, g, X.z); T.override = rocked(0, 0.8); film(ctx, m, 'in', at(-14.6, 1.6, 3.2 * sd), at(-6, 6.5), 62, 0, -0.06 * sd); return false; }
  const thin = 1 - seg(t, T2, T2 + 0.35), top = V(X.x, g + 85, X.z); if (thin > 0) { const r = 4.6 + 0.5 * Math.sin(t * 22); wfx.jet(0, top, V(X.x, g - 0.5, X.z), r, thin); wfx.jet(1, top, V(X.x, g - 0.5, X.z), r * 0.62, thin); }
  if (t < T2) {
    if (once('fall')) { ctx.hit(T, 4, true, a); crash(ctx, X, 1.8, { geyser: false }); } if (tk(m, 'c', 0.16)) { wfx.crown(X, 9, 3.6, 0.45, 19); wfx.drops(V(X.x, g + 1, X.z), 14, 26, 0.28); ctx.shake(0.45); ctx.say('splash', 0.7, rnd(0.6, 0.8)); } if (tk(m, 'h', 0.3)) { ctx.hit(T, 1, false, a); wfx.pool(X, 13, 1); }
    const j = Math.sin(t * 34) * 0.06, u = seg(t, T0 + 0.2, T1 - 0.1); T.pos.set(X.x + j, g, X.z); T.override = sink(0.95 + j); A.copy(at(lerp(-11, -4.8, u))); A.y = ctx.ground(A.x, A.z);
    if (t < T1) a.override = t < T1 - 0.35 ? walk(Math.sin(t * 7)) : blend(REST, load(1.1), ease(seg(t, T1 - 0.35, T1 - 0.1))); else a.override = blend(load(1.1), punch(1.15), out(seg(t, T1 + 0.1, T1 + 0.2)));
    if (t < T0 + 0.6) film(ctx, m, 'fall', at(-20, 5, 13 * sd), at(0, 11), 70, 0, 0.05 * sd); else if (t < T1 - 0.35) film(ctx, m, 'walk', at(lerp(-18, -13.5, u), 4, 3.4 * sd), at(0, 4.4), 52, 0, 0); else film(ctx, m, 'load', at(-9.6, 3.6, 7 * sd), at(-3, 3.4), 50, 0, 0.1 * sd); return false;
  }
  if (once('hit')) { m.h = chest(T, 2.8); kill(m, a, ctx); smack(ctx, m.h, f, 3.6); wfx.splat(m.h, 13, 0.42, 16); wfx.drops(m.h, 90, 60, 0.36, { dir: f, wide: 0.7 }); mfx.spin.wave(m.h, f, 2, 24, 0.55, AQUA, { thick: 0.18 }); mfx.spin.wave(m.h, f, 1, 15, 0.45, WHITE, { thick: 0.12, wait: 0.06 }); fling(a, T, f, 110, 30, 3, ctx); ctx.slowmo(0.3, 0.4); ctx.slam(V(X.x, 0, X.z), 6, 1.1); ctx.say('slam', 1, 0.7); for (let i = 1; i < 4; i++) for (const q of [-1, 1]) { const p = at(i * 8, 0, q * (2 + i * 1.8)); p.y = ctx.ground(p.x, p.z); wfx.geyser(p, 1.2, 15 - i * 2, 0.7 + i * 0.1); } }
  const w = seg(t, T2, T2 + 0.6); if (w < 1) wfx.wave(0, at(lerp(2, 30, out(w))), m.yaw, 8 + 6 * w, 10 * (1 - 0.6 * w), 0.6, 1 - seg(w, 0.7, 1)); frames(ctx, m, 'a', T2, m.h, [0, 1, 2]); a.override = blend(punch(1.15), REST, ease(seg(t, TE - 0.8, TE - 0.2)));
  if (t < TE - 0.15) { if (t < T2 + 0.5) film(ctx, m, 'side', at(3, 4.4, 16 * sd), at(3, 4), 62, 0, -0.06 * sd); else film(ctx, m, 'end', at(-10.5, 2.4, -3.6 * sd), at(2, 4.6), 60, 0, 0.04 * sd); } return home(m, a, ctx, once, t, TE);
}

// ---------- 3 Bubble Prison: Last Breath ----------
// The bubble lifts them up over his hand. He starts to close it. The bubble gets smaller and smaller, down to one bright
// bead, and for a moment there's no sound at all.
const palmUp = (k) => (P) => { lift(0.5, 0.6)(P); P.armR.x = -2.15; P.armR.z = -0.25; P.armR.b = 0.25 + 0.5 * k; P.armL.x = 0.1; P.armL.z = 0.35; P.armL.b = 0.4; P.head.x = -0.4; };
function finBead(m, a, dt, ctx, once) {
  const { wfx, mfx, awk, brt } = ctx, t = m.t, A = a.pos, f = m.f, T = m.T, sd = m.side || 1, T0 = 0.4, T1 = 1.25, T2 = 2.25, T3 = 2.65, TE = 4.4;
  open(m, a, ctx, once); const g = m.gx, X = m.p0, at = around(m, X, g), C = at(0, 11.5); ctx.sea(1); ctx.dim(t < T3 ? 0.4 + 0.45 * seg(t, T1, T2) : 0.25); const q = at(-7.5); q.y = ctx.ground(q.x, q.z);
  if (t < T0) { const u = seg(t, 0, T0); if (once('to')) { melt(ctx, a, A.clone(), q); A.copy(q); a.yaw = m.yaw; a.grounded = true; m.o1 = wfx.orb(at(0, 3), 1.2, true, 0.45); ctx.say('bubble', 1, 0.6); } a.override = blend(REST, palm(0.5), ease(u)); m.o1.r = lerp(1.2, 5, out(u)); T.pos.set(X.x, g, X.z); T.override = drift(t); film(ctx, m, 'in', at(-11.5, 2.2, 4 * sd), at(0, 3.4), 56, 0, 0.06 * sd); return false; }
  A.copy(q);
  if (t < T1) { const u = seg(t, T0, T1); a.override = blend(palm(0.5), palmUp(0), ease(u)); const c = at(0, lerp(3, 11.5, ease(u))); m.o1.p.copy(c); m.o1.r = 5 + 0.2 * Math.sin(t * 12); T.pos.set(c.x, c.y - 2.8, c.z); T.override = drift(t); T.spinX = 0.3 * Math.sin(t * 2); if (tk(m, 'b', 0.08)) wfx.drops(V(c.x, g, c.z), 4, 9, 0.16, { g: -0.1, r: 5 }); film(ctx, m, 'up', at(-12.5, 1.2, -3.8 * sd), V(c.x, c.y - 1, c.z), 62, 0, -0.05 * sd); return false; }
  if (t < T2) {                               // smaller and smaller
    const u = seg(t, T1, T2), r = lerp(5, 0.7, ease(u)), k = c01(r / 4.2); a.override = palmUp(u); if (once('close')) { ctx.say('charge', 1, 0.5); m.o2 = wfx.orb(C, 0.4, false, 0.6); } m.o1.p.copy(C); m.o1.r = r; m.o2.p.copy(C); m.o2.r = 0.3 + 0.35 * u; T.pos.set(C.x, C.y - 2.6 * Math.max(0.3, k), C.z); T.override = curl(1, 0.1 * Math.sin(t * 40)); T.f.root.visible = r > 2.1; if (!T.f.root.visible && once('in2')) { wfx.splat(C, 5, 0.3, 11); ctx.say('bubble', 1, 1.3); } gather(ctx, m, C, 16, 7, 0.04); wfx.whirl(0, V(C.x, C.y - 0.5, C.z), r * 2.4, 0.85); ctx.shake(0.1 + 0.35 * u); if (tk(m, 'h', 0.25)) ctx.hit(T, 1, false, a);
    if (u < 0.55) film(ctx, m, 'press', V(C.x + f.z * 13 * sd, C.y - 1, C.z - f.x * 13 * sd), C, lerp(58, 50, u), 0, 0.08 * sd); else film(ctx, m, 'hand', at(-9.8, 5, -1.7 * sd), V(C.x, C.y - 0.6, C.z), 44, 0, -0.04 * sd); return false;
  }
  if (t < T3) { if (once('hush')) { wfx.drop(m.o1, 0.04); m.o1 = null; ctx.say('drop', 1, 1); awk.star(C, 4, 0.35, FOAM); } m.o2.p.copy(C); m.o2.r = 0.55 + 0.05 * Math.sin(t * 50); a.override = palmUp(1.6); ctx.dim(0.95); film(ctx, m, 'bead', V(C.x - f.x * 5 + f.z * 3 * sd, C.y - 0.4, C.z - f.z * 5 - f.x * 3 * sd), C, lerp(52, 40, seg(t, T2, T3)), 0, 0); return false; }
  if (once('boom')) { wfx.drop(m.o2, 0.03); m.o2 = null; T.f.root.visible = true; T.pos.set(C.x, C.y - 2, C.z); T.spinX = 0; kill(m, a, ctx); fling(a, T, f, 30, 20, 3, ctx); wfx.splat(C, 22, 0.5, 17); wfx.splat(C, 14, 0.36, 11); wfx.drops(C, 150, 56, 0.4); for (let i = 0; i < 3; i++) mfx.spin.wave(C, i ? V(0.7 * (i - 1.5), 1, 0.5) : UP, 2, 26 + i * 8, 0.7, [AQUA, SEA, FOAM][i], { wait: i * 0.06, thick: 0.16 }); brt.spark(C, 8, 0.26, SW); crash(ctx, V(X.x, g, X.z), 2.2); ctx.slowmo(0.4, 0.4); awk.star(C, 18, 0.4, WHITE); }
  frames(ctx, m, 'a', T3, C, [1, 0, 2]);
  a.override = blend(palmUp(1.6), REST, ease(seg(t, TE - 0.9, TE - 0.3))); wfx.rain(1 - seg(t, TE - 0.9, TE)); if (t < TE - 0.15) { if (t < T3 + 0.85) film(ctx, m, 'boom', at(-23, 6, 15 * sd), at(0, 9), 66, 0, 0.05 * sd); else film(ctx, m, 'end', at(-14, 4.4, 4 * sd), V(A.x, A.y + 3.6, A.z), 52, 0, -0.06 * sd); } return home(m, a, ctx, once, t, TE);
}

// ---------- 4 Deep Rise: Drowned ----------
// The puddle opens under them and swallows them both. Under water he's faster than anything: four hits out of the blue,
// then he comes up from the bottom and carries them out through the top.
function finDrown(m, a, dt, ctx, once) {
  const { wfx, mfx, brt } = ctx, t = m.t, A = a.pos, f = m.f, T = m.T, sd = m.side || 1, T0 = 0.55, T1 = 2.35, T2 = 2.75, T3 = 3.0, TE = 4.8, R = 15;
  open(m, a, ctx, once); const g = m.gx, X = V(m.p0.x, g, m.p0.z), at = around(m, X, g), C = V(X.x, g + 14, X.z); ctx.sea(1); ctx.dim(0.55);
  if (t < T0) { const u = seg(t, 0, T0); wfx.whirl(0, V(X.x, g + 0.1, X.z), 0.1 + 9 * out(u)); A.copy(at(-5)); A.y = g; a.override = blend(REST, hammer(1), out(u)); T.pos.set(X.x, g - 5.2 * u * u, X.z); T.yaw += dt * 9 * u; T.override = blend(rocked(0, 1), carryUp, u); if (once('open')) { wfx.crown(X, 8, 4, 0.6, 21); wfx.pool(X, 11, 1.4); ctx.say('surge', 1, 0.8); ctx.say('splash', 1, 0.7); } film(ctx, m, 'in', at(-8, 4.6, 6 * sd), at(0, 1), 60, 0, 0.1 * sd); return false; }
  if (t < T2) {                               // under water. It's a ball of it, with the camera inside
    if (once('under')) { m.o1 = wfx.orb(C, R, true, 0.12); ctx.say('drop', 1, 0.7); ctx.say('surge', 0.7, 0.5); m.n = -1; ctx.grade(UNDER, 1, 60, { snap: true, p: 0.5 }); }
    m.o1.p.copy(C); a.grounded = false; const N = 4, IV = 0.4, n = Math.min(N - 1, Math.floor((t - T0 - 0.2) / IV)); T.pos.set(C.x, C.y - 2.6, C.z); T.override = drift(t); if (tk(m, 'bb', 0.06)) wfx.drops(V(C.x + rnd(-8, 8), C.y - 7, C.z + rnd(-8, 8)), 2, 6, 0.16, { g: -0.25, dur: 1.4 });
    if (t < T1) {
      const u = c01((t - T0 - 0.2 - n * IV) / (IV * 0.75)), w = m.yaw + 0.6 + n * 2.4, D = V(Math.sin(w), [0.25, -0.35, 0.4, -0.2][Math.max(0, n)], Math.cos(w)).normalize();
      if (t > T0 + 0.2) { if (n !== m.n) { m.n = n; m.got = false; ctx.say('dash', 0.8, 0.7); } A.copy(C).addScaledVector(D, lerp(-R * 0.9, R * 0.9, u)); A.y -= 2.6; a.yaw = w; a.spinX = 1.35 - D.y; a.override = swim(0.3 * Math.sin(t * 24)); wfx.jet(0, chest(a, 2.5).addScaledVector(D, -8), chest(a, 2.5), 0.9); if (u > 0.5 && !m.got) { m.got = true; ctx.hit(T, 1, false, a); smack(ctx, chest(T), D, 1.7); ctx.hitstop(0.06); } if (u > 0.5) { T.pos.addScaledVector(D, 1.6 * Math.sin(Math.PI * seg(u, 0.5, 1))); T.override = rocked(n, 1.4); } }
      else { a.spinX = 1.35; A.copy(C).addScaledVector(f, -R); a.yaw = m.yaw; a.override = swim(0); }
      const c = m.yaw + 2.2 * sd + (t - T0) * 0.7 * sd, two = n > 1; film(ctx, m, two ? 'under2' : 'under1', V(C.x + Math.sin(c) * 10.5, C.y + (two ? -5 : 2.5), C.z + Math.cos(c) * 10.5), V(C.x, C.y + 0.4, C.z), 64, 0, (two ? -0.1 : 0.08) * sd); return false;
    }
    a.spinX = 0; a.yaw = m.yaw; A.set(C.x, lerp(C.y - 15, C.y - 5.5, ease(seg(t, T1, T2))), C.z); a.override = blend(sink(1), fistSky(1), seg(t, T1 + 0.15, T2)); wfx.jet(0, V(C.x, A.y - 12, C.z), V(C.x, A.y + 1, C.z), 1.5); gather(ctx, m, hand(a), 7, 6); if (once('from')) ctx.say('charge', 1, 1); film(ctx, m, 'below', V(C.x + f.z * 5 * sd - f.x * 4, C.y + 6.5, C.z - f.x * 5 * sd - f.z * 4), V(C.x, C.y - 5, C.z), 66, 0, 0.1 * sd); return false;
  }
  if (once('out')) { ctx.grade(UNDER, 0, 60, { snap: true }); wfx.drop(m.o1, 0.05); m.o1 = null; m.h = chest(T, 2); kill(m, a, ctx); smack(ctx, m.h, UP, 3.6); wfx.splat(C, 24, 0.5, 17); wfx.drops(C, 140, 52, 0.4); wfx.geyser(X, 5.2, 70, 1.5); wfx.crown(C, 16, 12, 0.8, 23); mfx.spin.wave(C, UP, 4, 40, 0.8, AQUA, { thick: 0.14 }); brt.pillar(X, 4, 150, 1, AQUA); ctx.say('slam', 1, 0.6); ctx.say('splash', 1, 0.5); ctx.slowmo(0.35, 0.4); fling(a, T, f, 14, 88, 3, ctx); ctx.shake(2); }
  frames(ctx, m, 'a', T2, m.h, [1, 0, 2]); const u = seg(t, T2, T3 + 0.5), q = at(-6), v = seg(t, T3 + 0.5, TE - 0.9);
  if (u < 1) { A.set(C.x, C.y - 5.5 + 20 * out(u), C.z); a.override = fistSky(1); a.yaw = m.yaw + 9 * u; wfx.jet(0, V(C.x, g, C.z), V(C.x, A.y + 1, C.z), 2.6, 1 - seg(u, 0.8, 1)); } else { a.yaw = m.yaw; A.set(lerp(C.x, q.x, v), lerp(C.y + 14.5, ctx.ground(q.x, q.z), v * v), lerp(C.z, q.z, v)); a.override = v < 1 ? curl(1 - v) : REST; if (v >= 1 && once('feet')) { a.grounded = true; crash(ctx, A, 0.6, { geyser: false }); } }
  wfx.rain(1 - seg(t, TE - 0.9, TE)); if (t < TE - 0.15) { if (t < T3 + 1) film(ctx, m, 'out', at(-27, 4, 17 * sd), at(0, 17), 72, 0, 0.06 * sd); else film(ctx, m, 'end', at(-13.5, 4.2, 5 * sd), at(-5.6, 3), 56, 0, -0.06 * sd); } return home(m, a, ctx, once, t, TE);
}
