// Wildstone's finishers: what happens when one of his hits would knock someone out. One for his punches, one for the
// uppercut, one for the slam down and one for each of his four moves. All of them are film shots.
// m.v = 120 + what it was (main.mjs): 0 to 3 = punches, 4 uppercut, 5 dash hit, 6 slam down, 7 to 10 = moves 1 to 4, 12 in the air
import { c01, ease, out, lerp, seg, V, TAU, fling, rocked, limp } from './move-util.mjs?v=3';
import { film, blend, REST, rnd, UP, punch, fistSky, load, curl, sink } from './garoku-kit.mjs?v=1';
import { tk, chest, side, around, hand, handL } from './rift-kit.mjs?v=3';
import { LEAFY, PALE, WHITE, STONE_FIN_DMG, home, frames, smack, crash, burst, gather, cut, line, lower, face, floorAt, stomp, earth, heave, hurl, clap, yank, sweep, stuck, spread } from './stone-kit.mjs?v=4';

export function stepStoneFinish(m, a, dt, ctx, once) { const v = (m.v || 120) - 120; return (v === 4 || v === 12 ? finSpire : v === 6 ? finBury : v === 7 ? finClap : v === 8 ? finTree : v === 9 ? finSlide : v === 10 ? finMaw : finBarrage)(m, a, dt, ctx, once); }
const DN = V(0, -1, 0);
// the start of every one
const open = (m, a, ctx, once) => { if (!once('in')) return; m.gx = ctx.ground(m.p0.x, m.p0.z); ctx.hud(false); ctx.trailEnd(); m.T.f.flash(); ctx.say('heavy', 0.8, 1.1); ctx.say('rumble', 0.8, 1.2); };
const kill = (m, a, ctx) => ctx.hit(m.T, STONE_FIN_DMG, true, a);
const mood = (ctx, k) => { ctx.forest(1); ctx.dim(k); };
// how far out of the floor a spike that takes `up` seconds to come out has got (the same curve fx-stone.mjs uses)
const pop = (u) => u >= 1 ? 1 : 1 + 2.2 * (u - 1) ** 3 + 1.2 * (u - 1) ** 2;
const spin = (o, t, k = 3) => face(o, t * k, Math.sin(t * k * 0.7) * 0.6);

// ---------- punches: Rockslide ----------
// Eight blows, and every one brings a spike of rock up out of the floor behind them, leaning in, until they're shut in
// a cage of it. Then a boulder grows over his fist, and the punch goes straight through the cage and splits the floor
// open all the way to where they land.
function finBarrage(m, a, dt, ctx, once) {
  const { sfs, mfx } = ctx, t = m.t, A = a.pos, f = m.f, T = m.T, sd = m.side || 1, N = 8, IV = 0.14, T0 = 0.4, T1 = T0 + N * IV, T2 = T1 + 0.72, TE = T2 + 1.9;
  open(m, a, ctx, once); const g = m.gx, X = m.p0, at = around(m, X, g); mood(ctx, t < T2 + 0.4 ? 0.5 : 0.2); a.f.stoneHot = 1;
  if (t < T0) { const u = seg(t, 0, T0); A.lerpVectors(m.a0, at(-3.3), ease(u)); A.y = ctx.ground(A.x, A.z); T.pos.set(X.x, g, X.z); T.override = rocked(0, 0.8); a.override = blend(REST, load(1), ease(u)); film(ctx, m, 'in', at(-7.6, 2.6, 4.2 * sd), at(-2.4, 3.2), 50, 0, 0.07 * sd); return false; }
  if (t < T1) {
    const n = Math.min(N - 1, Math.floor((t - T0) / IV)), u = c01((t - T0 - n * IV) / IV), q = n % 2 ? 1 : -1;
    if (n !== m.n) { m.n = n; m.got = false; ctx.say('swing', 0.7, 1.1); }
    const p = at(-3.3, 0, 0.45 * q); A.set(p.x, ctx.ground(p.x, p.z), p.z); a.yaw = m.yaw; a.override = n % 3 === 2 ? sweep(q, out(u)) : blend(load(0.8), punch(1), out(u));
    T.pos.set(X.x, g, X.z); T.override = n < 3 ? rocked(n, 1.3) : stuck(t);
    if (u > 0.4 && !m.got) {
      m.got = true; ctx.hit(T, 1, false, a); smack(ctx, chest(T, 2.4 + (n % 3) * 0.5), f, 1.1 + 0.06 * n); cut(ctx, chest(T, 2.8), m.yaw, 4, rnd(-1, 1), n % 2 * 3, 0.22);
      const w = m.yaw + q * (0.35 + 0.24 * n), R = 2.4; (m.sp = m.sp || []).push(burst(ctx, V(X.x + Math.sin(w) * R, 0, X.z + Math.cos(w) * R), 0.85, 5.2 + 0.3 * n, { lean: 0.5, dir: w + Math.PI, dur: 4, up: 0.1 }));
    }
    const c = (t - T0) * 1.5 * sd; if (n < 4) film(ctx, m, 'a', V(X.x + Math.sin(m.yaw + 1.35 * sd + c) * 10.5, g + 2.6, X.z + Math.cos(m.yaw + 1.35 * sd + c) * 10.5), at(-1.2, 3.2), 56, 0, 0.08 * sd); else film(ctx, m, 'b', V(X.x + Math.sin(m.yaw - 1.9 * sd - c) * 12, g + 7.5, X.z + Math.cos(m.yaw - 1.9 * sd - c) * 12), at(-1, 3), 58, 0, -0.1 * sd); return false;
  }
  if (t < T2) {                               // a boulder grows over his fist
    const u = seg(t, T1, T2); if (once('load')) { const q = at(-4.4); A.set(q.x, ctx.ground(q.x, q.z), q.z); ctx.say('rumble', 1, 1.3); ctx.say('charge', 0.8, 0.8); m.o1 = sfs.stone(hand(a), 0.3, 'boulder'); }
    a.override = blend(load(0.7), load(1.15), ease(u)); const h = hand(a); m.o1.p.copy(h); m.o1.r = lerp(0.3, 1.25, out(u)); spin(m.o1, t); gather(ctx, m, h, 6, 4, 0.04); T.pos.set(X.x, g, X.z); T.override = stuck(t); ctx.shake(0.1 + 0.25 * u);
    film(ctx, m, 'fist', at(lerp(-2.7, -2.1, u), 2.6, 6.2 * sd), V(h.x, h.y + 0.4, h.z), lerp(54, 44, u), 0, -0.1 * sd); return false;
  }
  if (once('hit')) {
    sfs.drop(m.o1); m.o1 = null; m.h = chest(T, 2.6); kill(m, a, ctx); smack(ctx, m.h, f, 3.4); for (const o of m.sp || []) lower(o, 0.12); sfs.chips(m.h, 40, 40, 0.5, { dir: f, wide: 0.6 }); sfs.hit(m.h, 7, 0.3, 14);
    ctx.say('slam', 1, 0.7); ctx.say('crack', 1, 0.7); ctx.slowmo(0.3, 0.4); fling(a, T, f, 105, 22, 2.8, ctx); mfx.spin.wave(m.h, f, 1, 15, 0.5, LEAFY, { thick: 0.2 }); mfx.spin.wave(m.h, f, 1, 10, 0.4, WHITE, { thick: 0.14, wait: 0.05 }); ctx.slam(V(X.x, 0, X.z), 5, 0.9);
  }
  line(ctx, m, 'f', T2 + 0.02, at(3), f, 12, 3.4, 0.9, 4, 0.045, { grow: 1.6, dur: 1.6 }); if (t > T2 + 0.6 && once('land')) crash(ctx, at(40), 1.8);
  a.override = blend(punch(1.1), REST, ease(seg(t, TE - 0.8, TE - 0.2)));
  frames(ctx, m, 'a', T2, m.h, [1, 0, 2]);
  if (t < TE - 0.15) { if (t < T2 + 0.3) film(ctx, m, 'side', at(4, 2.6, 15 * sd), at(4, 3.6), 62, 0, 0.05 * sd); else film(ctx, m, 'far', at(lerp(-15, -13, seg(t, T2, TE)), 5.6, 8 * sd), at(16, 3), 60, 0, -0.04 * sd); } return home(m, a, ctx, once, t, TE);
}

// ---------- uppercut: The Spire ----------
// The uppercut brings a spike of rock as tall as a tower up under them, and they ride the top of it. He runs up the side
// on steps that come out of it for him, wraps both fists in a boulder over their heads, and smashes them back down
// while the whole spire sinks into the floor under them.
function finSpire(m, a, dt, ctx, once) {
  const { sfs, mfx } = ctx, t = m.t, A = a.pos, f = m.f, T = m.T, sd = m.side || 1, T0 = 0.45, T1 = 1.45, T2 = 2.3, T3 = 2.58, TE = 4.7, TOP = 30, R0 = 0.12;
  open(m, a, ctx, once); const g = m.gx, X = V(m.p0.x, g, m.p0.z), at = around(m, X, g); mood(ctx, t < T3 ? 0.35 + 0.3 * seg(t, T0, T1) : 0.3); a.f.stoneHot = 1;
  const tip = () => g + TOP * pop(c01((t - R0) / (T1 - R0))) * 0.96;
  if (t < T0) {
    const u = seg(t, R0, T0); a.grounded = false; A.copy(at(-3.4)); A.y = g + 1.5 * out(u); a.override = blend(sink(1), fistSky(1), out(seg(t, 0.06, 0.16))); T.pos.set(X.x, Math.max(g + 1.5 * out(u), tip()), X.z); T.override = rocked(1, 1.3);
    if (t > R0 && once('up')) { ctx.hit(T, 4, true, a); smack(ctx, chest(T, 2), UP, 2.6); m.sp = sfs.spike(X, 3.2, TOP, { up: T1 - R0, dur: T3 - R0 - (T1 - R0) + 0.3, lean: 0.03, yaw: m.yaw }); sfs.patch(X, 7, 3); sfs.ring(X, 5.5, 9, 0.8, 4, { lean: 0.7, dur: 2 }); mfx.shock(X, 26, 0.5, PALE); ctx.slam(V(X.x, 0, X.z), 4, 0.9); ctx.say('crack', 1, 0.6); ctx.say('rumble', 1, 0.9); }
    if (t > R0) frames(ctx, m, 'a', R0, chest(T, 2), [0, 1]); film(ctx, m, 'in', at(-6.4, 1.1, 6.4 * sd), at(0, 4.4), 62, 0, 0.14 * sd); return false;
  }
  if (t < T1) {                               // up the side of it
    const u = seg(t, T0, T1), w = m.yaw + Math.PI + sd * u * 4.2, y = g + (TOP - 4) * ease(u); T.pos.set(X.x, tip() + 0.2, X.z); T.override = rocked(Math.floor(t * 8), 1.3);
    A.set(X.x + Math.sin(w) * 4.3, y, X.z + Math.cos(w) * 4.3); a.yaw = w + Math.PI / 2 * sd; a.grounded = false; a.override = curl(0.55 + 0.25 * Math.sin(t * 22));
    if (tk(m, 'st', 0.1)) { sfs.spike(V(X.x + Math.sin(w) * 1.8, 0, X.z + Math.cos(w) * 1.8), 0.55, 3.2, { y: y - 0.6, lean: 1.5, dir: w, dur: 0.5, up: 0.06 }); ctx.say('step', 0.8, 0.8); sfs.chips(V(A.x, y, A.z), 3, 8, 0.2); }
    if (tk(m, 'ch', 0.06)) sfs.chips(V(X.x + rnd(-2, 2), T.pos.y - 1, X.z + rnd(-2, 2)), 2, 6, 0.3, { dir: DN });
    if (u < 0.45) film(ctx, m, 'up1', at(-11, 1.4, 7 * sd), V(X.x, tip() - 2, X.z), 72, 0, 0.1 * sd); else film(ctx, m, 'up2', V(X.x - f.x * 13 + side(f).x * 5 * sd, g + TOP + 6, X.z - f.z * 13 + side(f).z * 5 * sd), V(X.x, g + TOP - 2, X.z), 62, 0, -0.12 * sd); return false;
  }
  const C = V(X.x, g + TOP, X.z);
  if (t < T2) {                               // over their head, with a boulder on both fists
    const u = seg(t, T1, T2), from = (m.c1 ??= A.clone()), to = V(X.x - f.x * 1.2, C.y + 7, X.z - f.z * 1.2); A.lerpVectors(from, to, out(u)); A.y += 2.5 * Math.sin(Math.PI * u); a.yaw = m.yaw; a.override = blend(curl(0.7), heave(1, 0.2), ease(c01(u * 2))); T.pos.set(X.x, C.y + 0.2, X.z); T.override = stuck(t);
    if (once('rock')) { m.o1 = sfs.stone(A, 0.4, 'boulder'); ctx.say('rumble', 1, 1.1); } const h = hand(a).lerp(handL(a), 0.5); m.o1.p.copy(h).add(V(0, 0.8 + m.o1.r * 0.6, 0)); m.o1.r = lerp(0.4, 2.4, out(seg(u, 0.2, 1))); spin(m.o1, t, 2); gather(ctx, m, m.o1.p, 7, 4); ctx.shake(0.1 + 0.2 * u);
    film(ctx, m, 'top', V(C.x + side(f).x * 17 * sd - f.x * 4, C.y + 3, C.z + side(f).z * 17 * sd - f.z * 4), V(C.x, C.y + 4.5, C.z), lerp(56, 50, u), 0, 0.05 * sd); return false;
  }
  if (once('down')) { lower(m.sp, T3 - T2 + 0.05); m.h = chest(T, 3); ctx.hit(T, 4, true, a); smack(ctx, m.h, DN, 3.2); sfs.hit(m.h, 7, 0.3, 13); sfs.chips(m.h, 50, 36, 0.4); ctx.say('swingBig', 1, 0.6); ctx.say('slam', 1, 0.8); }
  frames(ctx, m, 'b', T2, m.h, [1, 0, 2]);
  if (t < T3) { const u = seg(t, T2, T3), y = lerp(TOP, 0, u * u); a.override = hurl(1); A.set(X.x - f.x * 1.2, g + y + 3.5, X.z - f.z * 1.2); m.o1.p.copy(A).addScaledVector(f, 1.6).add(V(0, 1.5, 0)); T.pos.set(X.x, g + y, X.z); T.override = limp; T.spinX = 2.6; if (tk(m, 'fl', 0.04)) sfs.chips(V(X.x, g + y + 2, X.z), 4, 14, 0.35); film(ctx, m, 'fall', at(-15, 3, 10 * sd), V(X.x, g + y * 0.6 + 4, X.z), 70, 0, -0.06 * sd); return false; }
  if (once('land')) { T.spinX = 0; T.pos.set(X.x, g, X.z); sfs.drop(m.o1); m.o1 = null; kill(m, a, ctx); crash(ctx, X, 2.6); sfs.chips(V(X.x, g + 2, X.z), 50, 34, 0.6); fling(a, T, f, 4, 26, 2.8, ctx); ctx.slowmo(0.35, 0.45); for (let i = 0; i < 6; i++) { const w = i / 6 * TAU + 0.3; sfs.tree(V(X.x + Math.sin(w) * 12, 0, X.z + Math.cos(w) * 12), rnd(8, 11), { dur: 2.2, wait: 0.15 + i * 0.05, up: 0.35 }); } sfs.grove(X, 14, 46, { dur: 2.6, wait: 0.1 }); }
  frames(ctx, m, 'c', T3, V(X.x, g + 2, X.z), [2, 1]);
  const u = seg(t, T3, TE - 0.9), q = at(-7); a.spinX = u < 1 ? TAU * 2 * ease(u) : 0; A.set(q.x, lerp(g + 3.5, ctx.ground(q.x, q.z), u * u), q.z); a.yaw = m.yaw; a.override = u < 1 ? curl(1) : blend(sink(0.8), REST, ease(seg(t, TE - 0.9, TE - 0.3))); if (u >= 1 && once('feet')) { a.grounded = true; sfs.chips(A, 8, 10, 0.2); ctx.say('land', 1, 0.8); }
  if (t < TE - 0.15) { if (t < T3 + 0.8) film(ctx, m, 'boom', at(-22, 7, 14 * sd), at(0, 6), 66, 0, 0.04 * sd); else film(ctx, m, 'end', at(-18, 5.5, 7 * sd), at(-6.4, 3), 54, 0, -0.06 * sd); } return home(m, a, ctx, once, t, TE);
}

// ---------- slam down: Buried ----------
// He drives them into the floor up to the chest and the stone closes over them like a fist. A tree grows out of the top
// of it. Then he stamps once, and the whole thing goes off with them in it.
function finBury(m, a, dt, ctx, once) {
  const { sfs, mfx } = ctx, t = m.t, A = a.pos, f = m.f, T = m.T, sd = m.side || 1, T0 = 0.36, T1 = 1.05, T2 = 2.45, T3 = 2.82, TE = 4.7;
  open(m, a, ctx, once); const g = m.gx, X = V(m.p0.x, g, m.p0.z), at = around(m, X, g); mood(ctx, t < T3 ? 0.4 + 0.3 * seg(t, T0, T2) : 0.25); a.f.stoneHot = 1;
  if (t < T0) { const u = seg(t, 0, T0); A.copy(at(-2.4)); A.y = g + 5.5 * Math.sin(Math.PI * Math.min(1, u * 0.85 + 0.15)); a.grounded = false; a.override = hurl(ease(seg(u, 0.5, 1))); T.pos.set(X.x, g + 1.6 * (1 - u), X.z); T.override = rocked(0, 1.2); film(ctx, m, 'in', at(-5, 1.2, 7.6 * sd), at(-0.6, 3), 58, 0, 0.1 * sd); return false; }
  if (once('one')) { const q = at(-2.6); A.set(q.x, ctx.ground(q.x, q.z), q.z); a.grounded = true; ctx.hit(T, 4, true, a); crash(ctx, X, 1.2, { ring: false }); m.h = chest(T, 1.5); }
  frames(ctx, m, 'a', T0, m.h, [0, 1]);
  if (t < T1) {                               // into the floor, and the stone closes over them
    const u = seg(t, T0, T1); T.pos.set(X.x, g - 2.8 * ease(u), X.z); T.override = stuck(t); a.override = blend(hurl(1), earth(1), ease(u));
    if (once('close')) { ctx.say('crack', 1, 0.7); ctx.say('rumble', 1, 1); m.sp = []; for (let i = 0; i < 10; i++) { const w = i / 10 * TAU + m.yaw + 0.31, q = V(X.x + Math.sin(w) * 4.2, 0, X.z + Math.cos(w) * 4.2); m.sp.push(sfs.spike(q, 1.1, 5.6, { block: i % 2 === 0, lean: 0.72, dir: w + Math.PI, dur: T3 - T0 + 0.2, wait: 0.12 + i * 0.03, up: 0.14 })); } }
    if (tk(m, 'ch', 0.08)) sfs.chips(V(X.x, g + 1, X.z), 4, 10, 0.25, { dir: UP });
    film(ctx, m, 'press', at(-7.5, 10.5, 3.5 * sd), at(0.5, 1), 56, 0, 0.05 * sd); return false;
  }
  if (t < T2) {                               // a tree comes up out of them
    const u = seg(t, T1, T2); T.pos.set(X.x, g - 2.8, X.z); T.override = stuck(t);
    if (once('tree')) { m.tr = sfs.tree(X, 13, { dur: T3 - T1 + 0.25, up: 0.9 }); sfs.grove(X, 11, 40, { dur: T3 - T1 + 1, up: 0.3 }); sfs.leaves(V(X.x, g + 6, X.z), 30, 10, 0.7); ctx.say('rustle', 1, 0.8); ctx.say('rumble', 0.8, 0.8); }
    const q = at(lerp(-2.6, -4.6, ease(seg(u, 0, 0.4)))); A.set(q.x, ctx.ground(q.x, q.z), q.z); a.override = blend(earth(1), stomp(0), ease(seg(u, 0.5, 1))); if (tk(m, 'lf', 0.2)) sfs.leaves(V(X.x + rnd(-3, 3), g + 11, X.z + rnd(-3, 3)), 2, 3, 0.6);
    film(ctx, m, 'grow', at(lerp(-15, -12, u), lerp(1.5, 2.6, u), 9.5 * sd), at(0, lerp(4, 8.5, ease(u))), 60, 0, 0.04 * sd); return false;
  }
  if (t < T3) { a.override = blend(stomp(0), stomp(1), out(seg(t, T2 + 0.15, T3))); T.override = stuck(t); film(ctx, m, 'stomp', at(-8.5, 1.4, 5 * sd), at(-3.6, 3.2), 52, 0, -0.06 * sd); return false; }
  if (once('burst')) {
    kill(m, a, ctx); lower(m.tr, 0.3); for (const o of m.sp || []) lower(o, 0.12); T.pos.y = g; crash(ctx, X, 2.4); sfs.ring(X, 8, 12, 1.4, 7.5, { lean: 0.6, dur: 1.6 }); sfs.chips(V(X.x, g + 3, X.z), 60, 40, 0.6); sfs.leaves(V(X.x, g + 6, X.z), 50, 30, 0.8); sfs.hit(V(X.x, g + 3, X.z), 9, 0.3, 14);
    fling(a, T, f, 30, 34, 2.8, ctx); ctx.slowmo(0.3, 0.45); mfx.spin.wave(V(X.x, g + 2, X.z), UP, 1.5, 18, 0.5, LEAFY, { thick: 0.16 });
  }
  frames(ctx, m, 'b', T3, V(X.x, g + 3, X.z), [2, 1, 0]);
  a.override = blend(stomp(1), REST, ease(seg(t, TE - 0.9, TE - 0.3)));
  if (t < TE - 0.15) { if (t < T3 + 0.9) film(ctx, m, 'boom', at(-19, 6, 12 * sd), at(2, 7), 64, 0, 0.04 * sd); else film(ctx, m, 'end', at(-17, 6, 7.5 * sd), at(-3, 3.4), 56, 0, -0.05 * sd); } return home(m, a, ctx, once, t, TE);
}

// ---------- 1: Fault Line: Earth Clap ----------
// Three lines of spikes race in at them from three sides and meet under them, and the last one throws them high. Two
// slabs of floor as big as walls tear up out of the ground either side, and he claps, and so do they.
function finClap(m, a, dt, ctx, once) {
  const { sfs, mfx } = ctx, t = m.t, A = a.pos, f = m.f, T = m.T, sd = m.side || 1, s = side(f), T0 = 0.3, T1 = 0.95, T2 = 1.75, T3 = 1.98, T4 = 2.6, TE = 4.4, UPY = 15, SL = 6;
  open(m, a, ctx, once); const g = m.gx, X = V(m.p0.x, g, m.p0.z), at = around(m, X, g), D = Math.max(6, Math.hypot(X.x - m.a0.x, X.z - m.a0.z)); mood(ctx, t < T3 ? 0.4 + 0.3 * seg(t, T0, T2) : 0.25); a.f.stoneHot = 1;
  A.copy(m.a0); A.y = ctx.ground(A.x, A.z); a.yaw = m.yaw;
  if (t < T1) {
    a.override = t < T0 ? blend(REST, stomp(0), ease(seg(t, 0, T0 * 0.7))) : stomp(1); T.pos.set(X.x, g, X.z); T.override = rocked(Math.floor(t * 9), 0.9);
    if (t >= T0) { if (once('stamp')) { sfs.patch(A, 4, 1.6); ctx.slam(V(A.x, 0, A.z), 3, 0.5); ctx.say('slam', 0.9, 1.2); ctx.say('rumble', 1, 1); ctx.shake(0.6); } for (const i of [-1, 0, 1]) { const st = V(A.x + s.x * 5 * i + f.x * 1.5, 0, A.z + s.z * 5 * i + f.z * 1.5), d = V(X.x - st.x, 0, X.z - st.z), L = d.length(); d.normalize(); line(ctx, m, 'L' + i, T0, st, d, 9, (L - 1.5) / 8, 0.9, 3.2, (T1 - T0) / 9, { grow: 1.5, dur: 1 }); } }
    film(ctx, m, 'race', V(A.x - f.x * 8 + s.x * 6 * sd, A.y + 7.5, A.z - f.z * 8 + s.z * 6 * sd), V(lerp(A.x, X.x, 0.55), g + 1.5, lerp(A.z, X.z, 0.55)), 58, 0, 0.04 * sd); return false;
  }
  if (once('launch')) { m.sp = sfs.spike(X, 2.2, UPY - 2, { up: 0.22, dur: 1.2 }); ctx.hit(T, 4, true, a); smack(ctx, chest(T, 2), UP, 2.4); crash(ctx, X, 1, { ring: false }); m.h = chest(T, 3); }
  frames(ctx, m, 'a', T1, m.h, [0, 1]);
  const hy = g + UPY + 1.2 * Math.sin(t * 3);
  if (t < T3) {
    const u = seg(t, T1, T1 + 0.4); T.pos.set(X.x, t < T1 + 0.4 ? lerp(g + 2, hy, out(u)) : hy, X.z); T.override = rocked(Math.floor(t * 6), 1.2);
    const up = out(seg(t, T1 + 0.15, T2 - 0.15)), cl = seg(t, T2, T3) ** 2; a.override = t < T2 ? blend(stomp(1), clap(0), ease(seg(t, T1, T1 + 0.3))) : clap(cl);
    if (once('walls')) { m.o1 = sfs.stone(X, SL, 'slab'); m.o2 = sfs.stone(X, SL, 'slab'); ctx.say('crack', 1, 0.5); ctx.say('rumble', 1, 0.7); for (const q of [-1, 1]) { const p = V(X.x + s.x * 11 * q, 0, X.z + s.z * 11 * q); crash(ctx, p, 1, { ring: false }); } }
    [m.o1, m.o2].forEach((o, i) => { const q = i ? 1 : -1, d = lerp(11, 1.6, cl); o.p.set(X.x + s.x * q * d, lerp(g - SL * 1.3, hy + 1, up), X.z + s.z * q * d); face(o, Math.atan2(s.x * q, s.z * q), -Math.PI / 2 + 0.04 * Math.sin(t * 7 + i)); });
    if (tk(m, 'ch', 0.07)) for (const o of [m.o1, m.o2]) sfs.chips(V(o.p.x, o.p.y - SL * 0.8, o.p.z), 3, 6, 0.4, { dir: DN });
    if (t < T2) film(ctx, m, 'rise', at(-17, 3, 3 * sd), V(X.x, g + UPY * 0.7, X.z), 70, 0, 0.05 * sd); else film(ctx, m, 'clap', at(-12, UPY - 1, 2.5 * sd), V(X.x, hy + 1, X.z), 64, 0, -0.04 * sd); return false;
  }
  if (once('clap')) { m.h = chest(T, 2.6); ctx.hit(T, 4, true, a); smack(ctx, m.h, s, 3.2); sfs.hit(m.h, 9, 0.32, 14); sfs.chips(m.h, 60, 34, 0.5); sfs.leaves(m.h, 30, 20, 0.7); mfx.spin.wave(m.h, f, 1.2, 20, 0.5, PALE, { thick: 0.14 }); mfx.spin.wave(m.h, UP, 1.2, 14, 0.4, LEAFY, { thick: 0.18 }); ctx.say('slam', 1, 0.6); ctx.say('crack', 1, 0.5); ctx.flash(0.25); ctx.shake(1.4); ctx.slowmo(0.25, 0.4); lower(m.sp, 0.3); }
  frames(ctx, m, 'b', T3, m.h, [1, 0, 2]);
  a.override = blend(clap(1), REST, ease(seg(t, TE - 0.9, TE - 0.3)));
  if (t < T4) {
    const u = seg(t, T3 + 0.25, T4); if (u > 0 && once('crumble')) { for (const o of [m.o1, m.o2]) { sfs.chips(o.p, 40, 18, 0.7, { r: SL * 0.8, dur: 1.5 }); sfs.drop(o); } m.o1 = m.o2 = null; ctx.say('crack', 1, 0.45); }
    if (m.o1) for (const o of [m.o1, m.o2]) o.p.y -= dt * 0.5; T.pos.set(X.x, lerp(hy, g, u * u), X.z); T.override = u > 0 ? limp : stuck(t); film(ctx, m, 'fall', at(-16, 4, 11 * sd), V(X.x, lerp(hy, g + 3, u), X.z), 64, 0, 0.05 * sd); return false;
  }
  if (once('land')) { T.pos.y = g; kill(m, a, ctx); crash(ctx, X, 1.9); fling(a, T, f, 8, 12, 2.6, ctx); }
  frames(ctx, m, 'c', T4, V(X.x, g + 2, X.z), [2]);
  if (t < TE - 0.15) film(ctx, m, 'end', V(A.x - f.x * 7 + s.x * 5 * sd, A.y + 4.4, A.z - f.z * 7 + s.z * 5 * sd), V(lerp(A.x, X.x, 0.5), g + 2.5, lerp(A.z, X.z, 0.5)), 60, 0, -0.04 * sd); return home(m, a, ctx, once, t, TE);
}

// ---------- 2: Vine Lash: The Hanging Tree ----------
// The vines catch them and he swings them round himself twice and over his head into the floor. A tree comes up under
// them and lifts them in its branches, wound up in vine, then throws them out.
function finTree(m, a, dt, ctx, once) {
  const { sfs, mfx } = ctx, t = m.t, A = a.pos, f = m.f, T = m.T, sd = m.side || 1, s = side(f), T0 = 0.28, T1 = 1.75, T2 = 2.12, T3 = 2.6, T4 = 3.25, TE = 5;
  open(m, a, ctx, once); const g = m.gx, X = V(m.p0.x, g, m.p0.z), at = around(m, X, g), G = ctx.ground(m.a0.x, m.a0.z), F = floorAt(ctx, V(m.a0.x + f.x * 7.5, 0, m.a0.z + f.z * 7.5)), R0 = Math.max(4, Math.hypot(X.x - m.a0.x, X.z - m.a0.z)); mood(ctx, t < T4 ? 0.45 : 0.25); a.f.stoneHot = 1;
  A.copy(m.a0); A.y = G; const hR = hand(a), hL = handL(a), w0 = m.yaw;
  if (t < T0) { const u = seg(t, 0, T0); a.override = blend(REST, yank(0), ease(u)); T.pos.set(X.x, g, X.z); T.override = rocked(0, 1); const tp = hR.clone().lerp(chest(T, 2.4), out(u)); sfs.vine(0, hR, tp, 0.22, { amp: 0.3 }); sfs.vine(1, hL, tp.clone().add(V(0, 0.3, 0)), 0.22, { amp: 0.4 }); if (once('lash')) { ctx.say('rustle', 1, 0.9); ctx.say('swing', 1, 0.8); } film(ctx, m, 'in', V(A.x - f.x * 6 + s.x * 2.5 * sd, A.y + 3.6, A.z - f.z * 6 + s.z * 2.5 * sd), V(lerp(A.x, X.x, 0.6), g + 2.6, lerp(A.z, X.z, 0.6)), 56, 0, 0.05 * sd); return false; }
  if (once('caught')) { ctx.hit(T, 2, false, a); smack(ctx, chest(T), f, 1); sfs.leaves(chest(T), 12, 10, 0.5); }
  let p;
  if (t < T1) {                               // round and round
    const u = seg(t, T0, T1), w = w0 + sd * TAU * 1.5 * ease(u), R = lerp(R0, 8, ease(c01(u * 3))); p = V(A.x + Math.sin(w) * R, G + 1 + 5.5 * Math.sin(Math.PI * Math.min(1, u * 2)) ** 0.6 + 2 * u, A.z + Math.cos(w) * R); a.yaw = w; a.override = blend(yank(0.4), heave(0.8), ease(u));
    T.pos.copy(p); T.override = stuck(t); T.spinX = 0; if (tk(m, 'lf', 0.05)) sfs.leaves(chest(T, 2), 2, 6, 0.55); if (tk(m, 'sw', 0.32)) ctx.say('swingBig', 0.8, 0.9);
    const c = -w * 0.25; film(ctx, m, 'spin', V(A.x + Math.sin(m.yaw + 2.2 * sd + c) * 21, A.y + 11, A.z + Math.cos(m.yaw + 2.2 * sd + c) * 21), V(A.x, A.y + 3, A.z), 64, 0, 0.04 * sd);
  } else if (t < T2) {                        // over the top and down
    const v = ease(seg(t, T1, T2)), k = Math.PI * (1 - v); p = V(A.x - f.x * 7.5 * -Math.cos(k), G + 1.5 + 11 * Math.sin(k), A.z - f.z * 7.5 * -Math.cos(k)); if (v >= 1) p.copy(F); a.yaw = m.yaw; a.override = hurl(v); T.pos.copy(p); T.override = stuck(t); T.spinX = -Math.PI * v;
    if (once('over')) ctx.say('swingBig', 1, 0.6); film(ctx, m, 'over', V(A.x + s.x * 15 * sd - f.x * 3, A.y + 5, A.z + s.z * 15 * sd - f.z * 3), V(A.x + f.x * 2, A.y + 5, A.z + f.z * 2), 64, 0, 0.04 * sd);
  } else p = F.clone();
  if (t < T2) { const q = chest(T, 2.4); sfs.vine(0, hR, q, 0.22, { amp: 0.25, tip: 0.3 }); sfs.vine(1, hL, q.clone().add(V(0, 0.3, 0)), 0.22, { amp: 0.3, tip: 0.3 }); sfs.coil(2, V(T.pos.x, T.pos.y + 0.4, T.pos.z), 1.05, 3.6, 0.13, { turns: 4, grow: out(c01((t - T0) / 0.25)), yaw: t }); return false; }
  if (once('slam')) { T.spinX = 0; crash(ctx, F, 1.5); ctx.hit(T, 3, true, a); smack(ctx, chest(T, 1), DN, 2.4); m.h = chest(T, 1.2); }
  frames(ctx, m, 'a', T2, m.h, [0, 1]);
  if (t < T4) {                               // a tree comes up under them
    const u = seg(t, T2 + 0.3, T3); if (u > 0 && once('tree')) { m.tr = sfs.tree(F, 16, { up: T3 - T2 - 0.3, dur: T4 - T3 + 0.25 }); sfs.grove(F, 10, 34, { dur: 2.6 }); sfs.patch(F, 6, 2.6); sfs.leaves(V(F.x, F.y + 5, F.z), 40, 14, 0.7); ctx.say('rustle', 1, 0.7); ctx.say('rumble', 1, 0.8); ctx.say('crack', 0.8, 0.8); }
    T.pos.set(F.x - f.x * 2.4 * out(u), F.y + 8.5 * out(u), F.z - f.z * 2.4 * out(u)); T.override = u > 0 ? spread(t) : limp; if (u > 0) sfs.coil(3, V(T.pos.x, T.pos.y + 0.3, T.pos.z), 1.0, 4.2, 0.14, { turns: 5, grow: out(u), yaw: -t }); for (const i of [0, 1]) if (u > 0.4) { const q = i ? 1 : -1; sfs.vine(4 + i, V(F.x + s.x * q * 0.6, F.y + 10, F.z + s.z * q * 0.6), chest(T, 2.6).addScaledVector(s, q * 1.6), 0.16, { grow: out(seg(u, 0.4, 1)), amp: 0.4 }); }
    a.override = blend(hurl(1), REST, ease(seg(t, T2, T3))); if (tk(m, 'lf', 0.15) && u > 0) sfs.leaves(V(F.x + rnd(-4, 4), F.y + 13, F.z + rnd(-4, 4)), 2, 3, 0.6);
    if (t < T3) film(ctx, m, 'root', V(F.x + s.x * 13 * sd - f.x * 6, F.y + 1.2, F.z + s.z * 13 * sd - f.z * 6), V(F.x, F.y + 4 + 4 * u, F.z), 66, 0, 0.06 * sd); else film(ctx, m, 'hang', V(F.x - f.x * 14 + s.x * 8 * sd, F.y + 6.5, F.z - f.z * 14 + s.z * 8 * sd), V(F.x - f.x * 2, F.y + 8.5, F.z - f.z * 2), lerp(54, 48, seg(t, T3, T4)), 0, -0.04 * sd); return false;
  }
  if (once('throw')) { lower(m.tr, 0.4); kill(m, a, ctx); m.h = chest(T, 2.4); smack(ctx, m.h, f, 3); sfs.leaves(m.h, 60, 26, 0.8); sfs.chips(m.h, 30, 30, 0.4); fling(a, T, f, 46, 24, 2.6, ctx); ctx.slowmo(0.3, 0.4); mfx.spin.wave(m.h, f, 1, 14, 0.45, LEAFY, { thick: 0.18 }); ctx.say('heavy', 1, 0.7); ctx.say('rustle', 1, 1.1); }
  frames(ctx, m, 'b', T4, m.h, [2, 1]);
  if (t < TE - 0.15) film(ctx, m, 'end', V(A.x - f.x * 9 + s.x * 6 * sd, A.y + 4.6, A.z - f.z * 9 + s.z * 6 * sd), V(F.x, F.y + 4, F.z), 60, 0, -0.04 * sd); return home(m, a, ctx, once, t, TE);
}

// ---------- 3: Boulder Toss: Avalanche ----------
// He tears a boulder the size of a house out of the floor and throws it. It takes them along the ground ahead of it, the
// floor ripping up behind, into a wall of spikes that comes up to meet them.
function finSlide(m, a, dt, ctx, once) {
  const { sfs, mfx } = ctx, t = m.t, A = a.pos, f = m.f, T = m.T, sd = m.side || 1, s = side(f), R = 4.4, T0 = 0.25, T1 = 1.15, TF = 0.42, TH = T1 + TF, T2 = TH + 0.75, TE = T2 + 2;
  open(m, a, ctx, once); const g = m.gx, X = V(m.p0.x, g, m.p0.z), at = around(m, X, g), G = ctx.ground(m.a0.x, m.a0.z), B0 = floorAt(ctx, V(m.a0.x + f.x * 5, 0, m.a0.z + f.z * 5)), over = V(m.a0.x - f.x * 0.5, G + 9.5 + R * 0.3, m.a0.z - f.z * 0.5), W = at(26); mood(ctx, t < T2 ? 0.45 : 0.25); a.f.stoneHot = 1;
  A.copy(m.a0); A.y = G; a.yaw = m.yaw;
  if (t < TH) T.pos.set(X.x, g, X.z), T.override = rocked(Math.floor(t * 4), 0.8);
  if (t < T0) { a.override = blend(REST, earth(1), ease(seg(t, 0, T0))); if (once('feel')) { sfs.patch(B0, 6, 3); ctx.say('rumble', 1, 0.9); } if (tk(m, 'ch', 0.05)) sfs.chips(B0, 3, 9, 0.25, { dir: UP }); film(ctx, m, 'in', V(A.x - f.x * 5 + s.x * 6 * sd, G + 1.6, A.z - f.z * 5 + s.z * 6 * sd), V(B0.x, G + 1.6, B0.z), 58, 0, 0.06 * sd); return false; }
  if (once('rip')) { m.o1 = sfs.stone(V(B0.x, G - R, B0.z), R, 'boulder'); ctx.say('crack', 1, 0.5); ctx.say('heavy', 1, 0.6); sfs.chips(V(B0.x, G + 1, B0.z), 40, 24, 0.5, { dir: UP, wide: 1.2 }); sfs.leaves(B0, 20, 14, 0.6); ctx.slam(V(B0.x, 0, B0.z), 5, 0.9); ctx.shake(1); sfs.ring(B0, R + 1, 10, 0.9, 4, { lean: 0.7, dur: 1.4 }); }
  const o = m.o1;
  if (t < T1) {                               // up and over his head
    const u = seg(t, T0, T1), up = out(seg(u, 0, 0.35)); o.p.lerpVectors(V(B0.x, G - R + (R + 1) * up, B0.z), over, ease(seg(u, 0.35, 1))); spin(o, t, 0.8); a.override = u < 0.35 ? earth(1) : blend(earth(1), heave(1), ease(seg(u, 0.35, 0.85))); ctx.shake(0.2 + 0.2 * u); if (tk(m, 'dr', 0.06)) sfs.chips(V(o.p.x + rnd(-R, R) * 0.6, o.p.y - R * 0.7, o.p.z + rnd(-R, R) * 0.6), 2, 3, 0.35, { dir: DN });
    film(ctx, m, 'lift', V(A.x + f.x * 10 + s.x * 12 * sd, G + 3.4, A.z + f.z * 10 + s.z * 12 * sd), V(A.x, G + 4 + 5 * ease(u), A.z), lerp(62, 70, u), 0, -0.05 * sd); return false;
  }
  if (t < TH) {                               // thrown
    const u = seg(t, T1, TH), to = V(X.x - f.x * (R - 0.5), g + R * 0.8, X.z - f.z * (R - 0.5)); o.p.lerpVectors(over, to, u); o.p.y += 3 * Math.sin(Math.PI * u); face(o, m.yaw, -t * 6); a.override = blend(heave(1, 0.3), hurl(1), out(seg(t, T1, T1 + 0.14))); if (once('throw')) { ctx.say('swingBig', 1, 0.5); ctx.say('dash', 1, 0.6); }
    film(ctx, m, 'throw', V(A.x - f.x * 6 + s.x * 4 * sd, G + 6, A.z - f.z * 6 + s.z * 4 * sd), o.p.clone(), 60, 0.12, 0.04 * sd); return false;
  }
  if (once('hit')) { m.h = chest(T, 2.4); ctx.hit(T, 4, true, a); smack(ctx, m.h, f, 3); ctx.say('slam', 1, 0.7); ctx.slowmo(0.2, 0.45); for (let i = 0; i < 9; i++) { const q = at(R + 22 + rnd(-1, 1), 0, (i - 4) * 2.4); sfs.spike(q, 1.3, 7 + rnd(0, 3), { lean: 0.45, dir: m.yaw + Math.PI, dur: 1.6, wait: 0.3 + Math.abs(i - 4) * 0.03, up: 0.12 }); } }
  frames(ctx, m, 'a', TH, m.h, [1, 0, 2]);
  if (t < T2) {                               // along the ground, them in front of it
    const u = seg(t, TH, T2), d = 21 * (1 - (1 - u) ** 1.6); o.p.set(X.x - f.x * (R - 0.5) + f.x * d, 0, X.z - f.z * (R - 0.5) + f.z * d); o.p.y = ctx.ground(o.p.x, o.p.z) + R * 0.85; face(o, m.yaw, -t * 9); const q = V(o.p.x + f.x * (R + 0.6), 0, o.p.z + f.z * (R + 0.6)); ctx.collide(q); o.p.x = q.x - f.x * (R + 0.6); o.p.z = q.z - f.z * (R + 0.6); T.pos.set(q.x, ctx.ground(q.x, q.z) + 0.3, q.z); T.override = stuck(t); T.spinX = 0;
    if (tk(m, 'tr', ctx.awk.low ? 0.08 : 0.045)) { const b = V(o.p.x - f.x * R * 0.6, 0, o.p.z - f.z * R * 0.6); sfs.patch(b, R * 0.9, 1.6); sfs.chips(V(b.x, ctx.ground(b.x, b.z) + 0.6, b.z), 5, 14, 0.3, { dir: UP }); if (m._tr % 3 === 0) sfs.leaves(o.p, 2, 6, 0.5); } ctx.shake(0.5);
    film(ctx, m, 'roll', V(o.p.x + s.x * 15 * sd - f.x * 4, g + 3, o.p.z + s.z * 15 * sd - f.z * 4), V(o.p.x + f.x * 3, g + 3.4, o.p.z + f.z * 3), 64, 0, 0.04 * sd); return false;
  }
  if (once('wall')) { kill(m, a, ctx); m.h = chest(T, 2.4); sfs.drop(o); m.o1 = null; crash(ctx, T.pos, 2.4); sfs.chips(m.h, 90, 44, 0.75, { dur: 1.6 }); sfs.hit(m.h, 10, 0.34, 14); sfs.leaves(m.h, 40, 24, 0.8); fling(a, T, UP.clone().addScaledVector(f, -0.4).normalize(), 20, 32, 2.8, ctx); ctx.slowmo(0.3, 0.45); ctx.say('heavy', 1, 0.5); }
  frames(ctx, m, 'b', T2, m.h, [2, 1]);
  a.override = blend(hurl(1), REST, ease(seg(t, TE - 0.9, TE - 0.3)));
  const P = m.h || W; if (t < TE - 0.15) { if (t < T2 + 0.9) film(ctx, m, 'boom', V(P.x - f.x * 18 + s.x * 12 * sd, g + 6, P.z - f.z * 18 + s.z * 12 * sd), V(P.x, g + 5, P.z), 64, 0, 0.04 * sd); else film(ctx, m, 'end', V(A.x - f.x * 8 + s.x * 5 * sd, A.y + 4.4, A.z - f.z * 8 + s.z * 5 * sd), V(lerp(A.x, P.x, 0.4), g + 3, lerp(A.z, P.z, 0.4)), 58, 0, -0.04 * sd); } return home(m, a, ctx, once, t, TE);
}

// ---------- 4: Stone Jaws: The Mountain's Mouth ----------
// The jaws come up twice as big, on a column of rock that lifts them and whoever is between them into the air, and bite.
// He goes up after them, higher, and comes down on top of the whole thing with a boulder on his fists.
function finMaw(m, a, dt, ctx, once) {
  const { sfs, mfx } = ctx, t = m.t, A = a.pos, f = m.f, T = m.T, sd = m.side || 1, s = side(f), J = 6.4, H = 13, T0 = 0.3, T1 = 1.05, T2 = 1.32, T3 = 2.2, T4 = 2.44, T5 = 2.85, TE = 4.6;
  open(m, a, ctx, once); const g = m.gx, X = V(m.p0.x, g, m.p0.z), at = around(m, X, g); mood(ctx, t < T5 ? 0.45 + 0.25 * seg(t, T0, T3) : 0.25); a.f.stoneHot = 1;
  const lift = H * out(seg(t, T0, T1)), fall = seg(t, T4, T5), y = g + lift * (1 - fall * fall), cl = seg(t, T1, T2) ** 2;
  if (t < T0) { A.copy(m.a0); a.override = blend(REST, clap(0), ease(seg(t, 0, T0))); T.pos.set(X.x, g, X.z); T.override = rocked(0, 1); if (once('feel')) { sfs.patch(X, 8, 3); ctx.say('rumble', 1, 0.8); } if (tk(m, 'ch', 0.05)) sfs.chips(V(X.x + rnd(-5, 5), g + 0.3, X.z + rnd(-5, 5)), 2, 9, 0.25, { dir: UP }); film(ctx, m, 'in', at(-4, 3, 12 * sd), at(0, 2.6), 58, 0, 0.06 * sd); return false; }
  if (once('up')) { m.o1 = sfs.stone(X, J, 'jaw'); m.o2 = sfs.stone(X, J, 'jaw'); m.sp = sfs.spike(X, 3.4, H + 1, { block: true, up: T1 - T0, dur: T5 - T1 - 0.4 }); ctx.hit(T, 2, false, a); ctx.say('crack', 1, 0.5); ctx.say('heavy', 1, 0.7); sfs.chips(V(X.x, g + 1, X.z), 40, 26, 0.5, { dir: UP, wide: 1.2 }); ctx.slam(V(X.x, 0, X.z), 6, 1); ctx.shake(1); }
  if (m.o1) [m.o1, m.o2].forEach((o, i) => { const q = i ? 1 : -1, d = lerp(10, 2.4, cl); o.p.set(X.x + s.x * q * d, y - J * 1.2 * (1 - out(seg(t, T0, T0 + 0.4))) - 0.6, X.z + s.z * q * d); face(o, Math.atan2(-s.x * q, -s.z * q), -lerp(0.55, 0.02, cl) + (cl >= 1 ? 0.03 * Math.sin(t * 40) : 0)); o.hot = cl >= 1 ? 0.7 : 0; });
  if (t < T4 || fall < 1) { T.pos.set(X.x, y + 0.2, X.z); T.override = cl >= 1 ? stuck(t) : rocked(Math.floor(t * 8), 1.1); }
  if (cl >= 1 && once('bite')) { m.h = chest(T, 2.6); ctx.hit(T, 4, true, a); smack(ctx, m.h, s, 2.4); sfs.hit(m.h, 6, 0.26, 12); sfs.chips(m.h, 24, 18, 0.3); ctx.say('crack', 1, 0.45); ctx.say('heavy', 1, 0.8); ctx.shake(1.1); }
  frames(ctx, m, 'a', T2, m.h, [0, 1]);
  if (t < T2) { A.copy(m.a0); a.override = clap(cl); film(ctx, m, 'rise', at(-16, 2, 9 * sd), V(X.x, y + 1, X.z), 66, 0, 0.05 * sd); return false; }
  if (t < T4) {                               // up after them
    const u = seg(t, T2, T3), top = g + H + 13; if (t < T3) { A.set(lerp(m.a0.x, X.x - f.x * 1.4, ease(u)), lerp(m.a0.y, top, out(u)), lerp(m.a0.z, X.z - f.z * 1.4, ease(u))); a.spinX = -TAU * ease(u); a.override = blend(clap(1), heave(1, 0.2), ease(c01(u * 2))); } else { const v = seg(t, T3, T4); A.set(X.x - f.x * 1.4, lerp(top, y + 4, v * v), X.z - f.z * 1.4); a.spinX = 0; a.override = hurl(ease(v)); if (once('down')) { ctx.say('swingBig', 1, 0.5); cut(ctx, V(A.x, A.y + 3, A.z), m.yaw, 6, 1.5, 1.5, 0.26); } }
    a.grounded = false; a.yaw = m.yaw; if (once('jump')) { ctx.say('jump', 1, 0.7); ctx.say('dash', 1, 0.7); m.o3 = sfs.stone(A, 0.4, 'boulder'); }
    const h = hand(a).lerp(handL(a), 0.5); m.o3.p.copy(h).add(V(0, 0.6, 0)).addScaledVector(f, t < T3 ? 0 : 1); m.o3.r = lerp(0.4, 2.6, out(seg(t, T2, T3 - 0.1))); spin(m.o3, t, t < T3 ? 3 : 0); gather(ctx, m, m.o3.p, 6, 3);
    if (t < T3) film(ctx, m, 'leap', V(X.x - f.x * 20 + s.x * 9 * sd, g + H + 4, X.z - f.z * 20 + s.z * 9 * sd), V(X.x, lerp(g + H, A.y, 0.6), X.z), 66, 0, 0.04 * sd); else film(ctx, m, 'drop', V(X.x + s.x * 15 * sd, g + H + 5, X.z + s.z * 15 * sd), V(X.x, g + H + 2, X.z), 62, 0, -0.04 * sd); return false;
  }
  if (once('smash')) { m.h = chest(T, 3); ctx.hit(T, 2, true, a); for (const o of [m.o1, m.o2]) { sfs.chips(o.p, 40, 26, 0.7, { r: J * 0.8 }); sfs.drop(o); } m.o1 = m.o2 = null; lower(m.sp, T5 - T4); sfs.hit(m.h, 10, 0.3, 14); smack(ctx, m.h, DN, 3.4); ctx.flash(0.25); ctx.say('slam', 1, 0.6); ctx.say('crack', 1, 0.4); }
  frames(ctx, m, 'b', T4, m.h, [1, 2]);
  if (t < T5) { A.set(X.x - f.x * 1.4, y + 4, X.z - f.z * 1.4); a.override = hurl(1); if (m.o3) m.o3.p.copy(A).addScaledVector(f, 1.6).add(V(0, 1.2, 0)); if (tk(m, 'fl', 0.04)) sfs.chips(V(X.x, y + 1, X.z), 4, 14, 0.4); film(ctx, m, 'fall', at(-17, 4, 11 * sd), V(X.x, y + 2, X.z), 66, 0, 0.05 * sd); return false; }
  if (once('land')) { sfs.drop(m.o3); m.o3 = null; T.pos.set(X.x, g, X.z); kill(m, a, ctx); crash(ctx, X, 2.8); sfs.chips(V(X.x, g + 2, X.z), 60, 40, 0.7); fling(a, T, f, 6, 22, 2.8, ctx); ctx.slowmo(0.35, 0.45); for (let i = 0; i < 7; i++) { const w = i / 7 * TAU; sfs.tree(V(X.x + Math.sin(w) * 13, 0, X.z + Math.cos(w) * 13), rnd(8, 11), { dur: 2, wait: 0.12 + i * 0.04, up: 0.3 }); } }
  frames(ctx, m, 'c', T5 + 0.2, V(X.x, g + 2, X.z), [2]);
  const u = seg(t, T5, TE - 1), q = at(-6); a.spinX = u < 1 ? TAU * ease(u) : 0; A.set(lerp(X.x - f.x * 1.4, q.x, u), lerp(g + 4, ctx.ground(q.x, q.z), u * u), lerp(X.z - f.z * 1.4, q.z, u)); a.override = u < 1 ? curl(1) : blend(sink(0.8), REST, ease(seg(t, TE - 1, TE - 0.4))); if (u >= 1 && once('feet')) { a.grounded = true; ctx.say('land', 1, 0.8); }
  if (t < TE - 0.15) { if (t < T5 + 0.8) film(ctx, m, 'boom', at(-23, 7, 14 * sd), at(0, 6), 66, 0, 0.04 * sd); else film(ctx, m, 'end', at(-18, 5.5, 7 * sd), at(-5.5, 3), 54, 0, -0.06 * sd); } return home(m, a, ctx, once, t, TE);
}
