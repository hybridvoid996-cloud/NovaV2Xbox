// Riftbound awakened. Unbound (the awakening), the four awakened moves, and Riftborn: what happens to somebody who takes
// the rift orb that falls out of the sky (rift-orb.mjs).
// Works like moves.mjs: each step function returns true when the move is over. All of these are film shots.
import { c01, ease, out, lerp, seg, V, TAU, fling, finish, rocked } from './move-util.mjs?v=3';
import { film, blend, REST, rnd, UP, punch, palm, fistSky, plunge, sink, heel } from './garoku-kit.mjs?v=1';
import { BLUE, ICE, RED, ROSE, PURP, LILAC, WHITE, COLS, SB, SR, SP, TB, TR, TP, TRI, VOID, tk, chest, side, around, hand, handL, can, near, inLine, spot, away, grab, caught, orb, drop, dropAll, frames, pullFx, pop, boom, blinkFx, smack, point, hold2, float, gun, soar, reach } from './rift-kit.mjs?v=3';

// a colour of the three, taking turns
const col = (i) => COLS[((i % 3) + 3) % 3], tone = (c) => c === BLUE ? TB : c === RED ? TR : TP, spk = (c) => c === BLUE ? SB : c === RED ? SR : SP;
const home = (m, a, ctx, once, t, TE) => { if (t < TE - 0.15) return false; if (once('back')) ctx.hud(true); ctx.cine(null); if (t < TE) return false; a.grounded = true; a.pos.y = ctx.ground(a.pos.x, a.pos.z); finish(a, m); return true; };

// ================= awakening: Unbound =================
// Right up to his eyes: they light. He lifts off with the floor splitting open under him, a blue light and a red one
// tearing round him in wider and wider loops, the sky winding itself up into all three colours. They smash together
// over his head: one orb the size of a house with light spinning round it, and everyone near is dragged in. It caves
// in to a black dot. Everything stops. Then it goes off and takes the whole square with it.
function stepUnbind(m, a, dt, ctx, once) {
  const { fx, mfx, awk, brt, rfx } = ctx, t = m.t, A = a.pos, sd = m.side || 1, g = m.g, at = around(m, m.a0, g), low = awk.low, G = V(m.a0.x, g, m.a0.z);
  const T1 = 1.25, T2 = 3.1, T3 = 3.65, T4 = 5.75, T5 = 6.25, T6 = 8.3, TE = 9.7, LIFT = 5, R = 75;
  A.copy(m.a0); a.yaw = m.yaw; a.spinX = 0; a.grounded = false; A.y = g + LIFT * ease(seg(t, T1, T2)) * (1 - ease(seg(t, T6 - 0.6, T6 + 0.35)));
  m.aura = t < T1 ? 1.2 : t < T3 ? 2 : t < T6 ? 2.8 : 1.6;
  const top = V(m.a0.x, g + 19, m.a0.z);
  if (t > T1) ctx.sky(seg(t, T1, T2 + 0.4) * (1 - seg(t, T6 + 0.4, TE)), t < T4 ? seg(t, T2, T4) : 1 - seg(t, T5, T5 + 0.6));
  if (once('in')) { ctx.hud(false); ctx.say('charge', 0.9, 0.42); fx.ring(A, 10, 0.5, PURP); for (const d of near(ctx, a, A, 20)) fling(a, d, away(A, d.pos), 36, 14, 1.4, ctx); }
  if (t < T1) {                               // his eyes
    const u = seg(t, 0, T1); a.override = blend(REST, hold2(0.35), ease(u)); ctx.dim(0.75 * u);
    if (t > 0.72) { if (once('lit')) { ctx.say('heavy', 1, 1.5); ctx.say('charge', 1, 1.4); ctx.shake(0.5); rfx.shatter(at(0.4, 4.4), 7, 0.4); } frames(ctx, m, 'a', 0.72, at(0.6, 4.35), [1, 4]); }
    film(ctx, m, 'eyes', at(lerp(4.4, 2.9, ease(u)), 4.25, 0.5 * sd), at(0, 4.35), lerp(42, 30, u), 0, 0.02 * sd); return false;
  }
  if (t < T2) {                               // up he goes, the two of them tearing round him
    const u = seg(t, T1, T2), w = (t - T1) * lerp(5, 15, u), r = lerp(2.4, 8, out(u)), c = V(A.x, A.y + 3, A.z);
    if (once('orbs')) { m.o1 = orb(ctx, handL(a), 0.7, BLUE); m.o2 = orb(ctx, hand(a), 0.7, RED); ctx.say('dash', 1, 0.5); ctx.say('slam', 0.9, 0.6); mfx.shock(G, 44, 0.7, LILAC); rfx.scar(G, 20, 7.5); fx.cracks(G, 1.8); fx.big.dust(G, 14, 3, 18, 4); awk.rocks(G, low ? 8 : 16, 12, 0.6); ctx.shake(1.2); }
    a.override = blend(hold2(0.35), float(1.1), ease(c01(u * 1.6)));
    const pos = (q) => V(c.x + Math.cos(w + q) * r, c.y + Math.sin(w * 0.7 + q) * 2.4, c.z + Math.sin(w + q) * r);
    for (const [o, q, cc] of [[m.o1, 0, BLUE], [m.o2, Math.PI, RED]]) { const p0 = o.p.clone(); o.p.copy(pos(q)); o.r = 0.7 + 1 * u; if (tk(m, 'st' + cc, low ? 0.05 : 0.025)) { const d = o.p.clone().sub(p0), L = d.length(); if (L > 0.05) awk.streak(o.p, d.divideScalar(L), 2.6 + 3 * u, 0.5 + 0.4 * u, 0.2, cc); } }
    ctx.dim(0.75); ctx.shake(0.12 + 0.35 * u); if (tk(m, 'sh', low ? 0.3 : 0.14)) rfx.shards(G.clone().add(V(0, 1, 0)), 4, 24, 0.8, COLS, null, 9);
    if (tk(m, 'bt', low ? 0.4 : 0.2)) { const q = rnd(0, TAU), L = rnd(8, 18); brt.bolt(V(G.x + Math.cos(q) * L, g, G.z + Math.sin(q) * L), rnd(22, 40), 5, 0.24, m._bt % 2 ? TB : TR); ctx.say('hit', 0.6, 0.5); }
    if (tk(m, 'rk', low ? 0.2 : 0.1)) awk.rocks(V(A.x + rnd(-12, 12), g, A.z + rnd(-12, 12)), 2, 8, 0.35);
    const cw = m.yaw + sd * (1.3 - 2.5 * ease(u)), cr = lerp(12, 21, u); film(ctx, m, 'rise', V(A.x + Math.sin(cw) * cr, g + lerp(1.4, 5, u), A.z + Math.cos(cw) * cr), V(A.x, A.y + lerp(2.6, 5, u), A.z), 60, 0, 0.05 * sd); return false;
  }
  if (t < T3) {                               // together
    const u = seg(t, T2, T3), k = ease(c01(u * 1.9)); a.override = blend(float(1.1), fistSky(1), ease(c01(u * 2)));
    if (once('go')) { m.q1 = m.o1.p.clone(); m.q2 = m.o2.p.clone(); ctx.say('charge', 1, 1.5); } m.o1.p.lerpVectors(m.q1, top, k); m.o2.p.lerpVectors(m.q2, top, k);
    if (k >= 1 && once('hit')) { ctx.say('heavy', 1, 0.5); ctx.shake(1.8); ctx.say('land', 1, 0.4); }
    frames(ctx, m, 'b', lerp(T2, T3, 0.52), top, [2, 3, 1]);
    film(ctx, m, 'meet', at(9, 2, 8 * sd), V(A.x, A.y + 7, A.z), 70, 0, -0.06 * sd); return false;
  }
  if (once('orb')) {
    ctx.awake(); dropAll(m); m.o3 = orb(ctx, top, 3, TRI); ctx.shake(2); ctx.flash(0.5); awk.star(top, 22, 0.45, LILAC); brt.spark(top, 8, 0.25, SP); rfx.nova(top, 26, 0.7); rfx.shatter(top, 26, 0.6); mfx.shock(G, 70, 0.9, PURP); awk.rays(top, 0.4, PURP); ctx.say('slam', 1, 0.45); ctx.say('dash', 1, 0.4);
  }
  if (t < T4) {                               // it drags everyone in
    const u = seg(t, T3, T4), r = lerp(4, 11, out(u)) + 0.4 * Math.sin(t * 20); m.o3.p.copy(top); m.o3.r = r; a.override = fistSky(1);
    rfx.disc(0, top, r * 2.5, TRI, 0.34, 0.16); rfx.disc(1, top, r * 1.9, PURP, -0.6, 0.5, 0.8);
    grab(m, a, near(ctx, a, A, R));
    for (const d of caught(m)) { const v = V(top.x - d.pos.x, 0, top.z - d.pos.z), L = v.length(), k = 1 - Math.exp(-dt * (1.2 + 3 * u)); if (L > 8) { d.pos.x += v.x * k; d.pos.z += v.z * k; } d.pos.y += (top.y - 8 - d.pos.y) * k * 0.6; d.override = rocked(Math.floor(t * 10), 1.3); }
    if (tk(m, 'ph', 0.25)) for (const d of caught(m)) { ctx.hit(d, 2, false, a); smack(ctx, chest(d), away(d.pos, top), 1.2, col(m._ph), spk(col(m._ph))); }
    pullFx(ctx, m, top, 36, TRI, 0.012); if (tk(m, 'sp', low ? 0.2 : 0.08)) rfx.shards(top, 5, 60, 0.7, COLS, top.clone(), 34);
    if (tk(m, 'fl', low ? 0.14 : 0.06)) { const w = rnd(0, TAU), q = rnd(10, 44); awk.rocks(V(A.x + Math.cos(w) * q, g, A.z + Math.sin(w) * q), 2, 7, 0.35); }
    if (tk(m, 'bt', low ? 0.4 : 0.22)) { const q = rnd(0, TAU), L = rnd(14, 34); brt.bolt(V(G.x + Math.cos(q) * L, g, G.z + Math.sin(q) * L), 40, 6, 0.24, tone(col(m._bt))); }
    ctx.dim(0.7); ctx.shake(0.3 + 0.4 * u);
    if (u < 0.5) film(ctx, m, 'pull', at(-26, 2.5, 18 * sd), V(A.x, g + 14, A.z), 70, 0, 0.04 * sd);
    else film(ctx, m, 'high', at(lerp(-44, -40, u), 40, 26 * sd), V(A.x, g + 10, A.z), 64, 0.7, 0.05 * sd);
    return false;
  }
  if (t < T5) {                               // and it all goes quiet
    const u = seg(t, T4, T5); if (once('hush')) { drop(m.o3, 0.1); m.o3 = orb(ctx, top, 11, VOID); ctx.say('charge', 1, 0.35); rfx.shards(top, 40, 90, 1, COLS, top.clone(), 40); }
    m.o3.p.copy(top); m.o3.r = lerp(11, 0.5, ease(u)); rfx.disc(0, top, lerp(26, 1.2, ease(u)), TRI, 0.34, 0.16); ctx.dim(0.95); ctx.shake(0.15);
    for (const d of caught(m)) d.override = rocked(1, 1.4);
    film(ctx, m, 'dot', at(lerp(-20, -17, u), 8, 6 * sd), V(A.x, g + 15, A.z), 50, 0, 0); return false;
  }
  if (once('blow')) {
    drop(m.o3, 0.05); ctx.shake(3); ctx.slowmo(0.5, 0.45); ctx.dim(0.35); boom(ctx, V(top.x, g + 9, top.z), 2.2, 17); ctx.slam(V(A.x, 0, A.z), 16, 2.4, true); mfx.blast(G, 60, PURP); brt.clouds(V(A.x, g + 150, A.z), 200, 4); ctx.flash(0.6);
    for (const d of caught(m)) { ctx.hit(d, 28, true, a); fling(a, d, away(A, d.pos), 100, 42, 2.6, ctx); } m.more = [];
  }
  if (t < T6) {
    const u = seg(t, T5, T6); a.override = blend(fistSky(1), float(1.2), ease(c01(u * 3))); frames(ctx, m, 'c', T5, V(top.x, g + 9, top.z), [1, 0, 4]);
    if (t > T5 + 0.42 && once('second')) { const p = V(G.x, g + 6, G.z); rfx.nova(p, 120, 1.7); rfx.nova(p, 74, 1.2, PURP); rfx.shatter(V(G.x, g + 24, G.z), 80, 0.8); rfx.shards(p, 60, 90, 2.4); brt.ball(V(G.x, g + 12, G.z), 34, 1.7, TP, 2); awk.billow(G, low ? 8 : 18, 14, 60, 13, 2, 0, 8, 0.9); for (let i = 0; i < 3; i++) { mfx.spin.wave(V(G.x, g + 10 + i * 12, G.z), UP, 8, 70 + i * 26, 1.3, COLS[i], { wait: i * 0.1, thick: 0.14 }); mfx.shock(G, 130 + 20 * i, 1.4, COLS[i]); } ctx.shake(2.4); ctx.say('slam', 1, 0.32); }
    if (t < T5 + 0.5 && tk(m, 'w2', 0.16)) { mfx.shock(G, 60 + 30 * (m._w2 % 3), 0.9, col(m._w2)); ctx.shake(1.5); }
    if (t < T5 + 0.4) film(ctx, m, 'near', at(36, 9, 15 * sd), V(A.x, g + 10, A.z), 74, 0, 0.06 * sd); else film(ctx, m, 'boom', at(lerp(-96, -112, u), lerp(30, 46, u), 66 * sd), V(A.x, g + 14, A.z), 66, 0, 0.03 * sd);
    return false;
  }
  // he comes down out of the smoke
  a.override = blend(float(1.2), REST, ease(seg(t, T6, TE - 0.3)));
  if (t > T6 + 0.3 && once('land')) { mfx.shock(G, 24, 0.5, PURP); rfx.shatter(at(0, 3), 10, 0.4); ctx.say('land', 1, 0.7); ctx.shake(0.5); fx.big.dust(G, 8, 2, 12, 3); }
  if (t < TE - 0.15) { const u = seg(t, T6, TE); film(ctx, m, 'look', at(lerp(8.5, 5.6, ease(u)), lerp(1.4, 2.8, u), 3 * sd), V(A.x, A.y + 3.7, A.z), 50, 0, -0.05 * sd); }
  return home(m, a, ctx, once, t, TE);
}

// ================= awakened 1: Singularity =================
// He winds up and shoots a blue orb across the arena. Where it lands it turns inside out: a black hole with light
// spinning round it, and everyone in a huge circle goes in. It shrinks to a dot, and bursts blue.
function stepWell(m, a, dt, ctx, once) {
  const { fx, awk, mfx, brt, rfx } = ctx, t = m.t, A = a.pos, f = m.f, sd = m.side || 1, low = awk.low, TS = 0.55, TL = 0.85, TC = 3, TP2 = 3.3, TE = 4.5, R = 46, CH = 8;
  if (!m.P) { m.P = spot(m, ctx, 70, 26); m.G = m.P.clone(); m.P.y += CH; }
  const P = m.P, at = around(m, m.a0, ctx.ground(m.a0.x, m.a0.z)), o = around(m, m.G, m.G.y); A.copy(m.a0); A.y = ctx.ground(A.x, A.z);
  if (t < TS) {                               // in his hand
    const u = seg(t, 0, TS), q = handL(a); if (once('in')) { ctx.hud(false); m.o1 = orb(ctx, q, 0.3, BLUE); ctx.say('charge', 1, 1.1); } a.override = blend(REST, gun(-1, 1), ease(u));
    m.o1.p.copy(q); m.o1.r = 0.35 + 1.1 * ease(u); pullFx(ctx, m, q, 5, BLUE, 0.02); ctx.dim(0.5 * u); film(ctx, m, 'wind', at(5.4, 2.6, -3.4 * sd), at(0.8, 3.4), 56, 0, 0.06 * sd); return false;
  }
  a.override = blend(gun(-1, 0), point(1, 1.1), ease(seg(t, TL, TL + 0.4))); ctx.sky(0.55 * seg(t, TL, TL + 0.4) * (1 - seg(t, TP2 + 0.2, TE)), seg(t, TL, TC));
  if (t < TL) {                               // shot
    if (once('shoot')) { m.h = handL(a); ctx.say('dash', 1, 0.7); ctx.say('swingBig', 1, 0.8); ctx.shake(0.9); brt.spark(m.h, 4, 0.2, SB); mfx.spin.wave(m.h, f, 0.8, 8, 0.35, BLUE, { thick: 0.24 }); rfx.shatter(m.h, 7, 0.3, BLUE); fx.ring(A, 12, 0.35, ICE); fx.big.dust(A, 8, 2, 12, 3); }
    const u = seg(t, TS, TL), p = m.h.clone().lerp(P, u); m.o1.p.copy(p); m.o1.r = 1.5; const d = P.clone().sub(m.h).normalize(); brt.comet(p, d, 1.9, 1.8, 1, TB); rfx.lance(0, m.h, p, 0.5 * (1 - u * 0.5), BLUE); frames(ctx, m, 'a', TS, m.h, [2]);
    film(ctx, m, 'shot', at(-6, 4.6, 3.2 * sd), p.clone().lerp(at(8, 4), 0.4), 68, 0, -0.04 * sd); return false;
  }
  if (once('open')) { drop(m.o1, 0.08); m.o1 = orb(ctx, P, 1, VOID); mfx.shock(m.G, 60, 0.9, ICE); rfx.nova(P, 20, 0.6, BLUE); rfx.shatter(P, 22, 0.5, BLUE); rfx.scar(m.G, 22, 5, BLUE); awk.rays(P, 0.35, BLUE); ctx.say('slam', 1, 0.5); ctx.say('charge', 1, 0.4); ctx.shake(1.2); ctx.flash(0.2); }
  if (t < TP2) {
    const u = seg(t, TL, TC), z = seg(t, TC, TP2), r = t < TC ? lerp(1, 6.4, out(c01(u * 2))) + 0.2 * Math.sin(t * 24) : lerp(6.4, 0.4, ease(z)); m.o1.p.copy(P); m.o1.r = r; ctx.dim(0.6 + 0.3 * z);
    rfx.disc(0, P, r * 3.1, BLUE, 0.3, 0.14); rfx.disc(1, P, r * 2.2, TRI, 0.36, 0.1, 0.9);
    grab(m, a, near(ctx, a, P, R));
    let n = 0; for (const d of caught(m)) { const w = n++ * 2.1 + t * (3 + 5 * u), k = 1 - Math.exp(-dt * 3.2), rr = lerp(7, 3, u) * (1 - 0.8 * z); d.pos.x += (P.x + Math.cos(w) * rr - d.pos.x) * k; d.pos.z += (P.z + Math.sin(w) * rr - d.pos.z) * k; d.pos.y += (P.y - 2 + Math.sin(w) * 1.5 - d.pos.y) * k; d.override = rocked(Math.floor(t * 14), 1.4); }
    if (t < TC && tk(m, 'ch', 0.15)) for (const d of caught(m)) { ctx.hit(d, 2, false, a); smack(ctx, chest(d, 2.4), away(d.pos, P), 1.1, ICE, SB); }
    if (t < TC) { pullFx(ctx, m, P, 26, BLUE, 0.01); if (tk(m, 'sp', low ? 0.16 : 0.07)) rfx.shards(P, 5, 55, 0.6, [BLUE, ICE], P.clone(), 26); if (tk(m, 'dr', low ? 0.2 : 0.09)) { const w = rnd(0, TAU), q = rnd(8, R * 0.8); awk.rocks(V(P.x + Math.cos(w) * q, m.G.y, P.z + Math.sin(w) * q), 2, 6, 0.4); fx.big.dust(V(P.x + Math.cos(w) * q, m.G.y, P.z + Math.sin(w) * q), 2, 1.5, 6, 2); } ctx.shake(0.25 + 0.3 * u); }
    else if (once('hush')) ctx.say('charge', 1, 0.35);
    const w = sd * (0.9 + 0.5 * u), cr = lerp(34, 30, u); film(ctx, m, 'hole', V(P.x - Math.cos(w) * f.x * cr + Math.sin(w) * f.z * cr, m.G.y + lerp(7, 15, u), P.z - Math.cos(w) * f.z * cr - Math.sin(w) * f.x * cr), P, lerp(66, 58, u), 0, 0.06 * sd); return false;
  }
  if (once('pop')) {
    drop(m.o1, 0.05); ctx.shake(2); ctx.dim(0.2); pop(ctx, P, 3.4, BLUE, TB, SB); rfx.nova(P, 36, 1, BLUE); rfx.nova(P, 22, 0.6, WHITE); rfx.shards(P, 44, 48, 1, [BLUE, ICE, PURP]); awk.star(P, 24, 0.45, ICE); mfx.shock(m.G, 70, 0.9, BLUE); mfx.shock(m.G, 44, 0.6, WHITE); brt.pillar(m.G, 4, 150, 1, BLUE); ctx.slam(V(m.G.x, 0, m.G.z), 9, 1.4); fx.cracks(m.G, 1.8); awk.rocks(m.G, 16, 28, 0.8); ctx.say('heavy', 1, 0.45);
    for (const d of caught(m)) { ctx.hit(d, 20, true, a); fling(a, d, V(rnd(-0.4, 0.4), 1, rnd(-0.4, 0.4)).normalize(), 24, 58, 2.4, ctx); } m.more = [];
  }
  frames(ctx, m, 'b', TP2, P, [1, 0, 2]); if (t < TE - 0.15) { const u = seg(t, TP2, TE); film(ctx, m, 'burst', o(lerp(-42, -50, u), lerp(9, 14, u), 22 * sd), V(P.x, P.y + 2, P.z), 66, 0, 0.05 * sd); }
  a.override = blend(point(1, 1.1), REST, ease(seg(t, TE - 0.6, TE - 0.1))); return home(m, a, ctx, once, t, TE);
}

// ================= awakened 2: Crimson Recoil =================
// Three red shots, one hand then the other, every one kicking his arm up. Then he plants his feet, pulls both hands
// together, and fires one as tall as he is with a beam behind it.
function stepRecoil(m, a, dt, ctx, once) {
  const { fx, mfx, awk, brt, rfx } = ctx, t = m.t, A = a.pos, f = m.f, sd = m.side || 1, SHOTS = [0.4, 0.8, 1.2], TB0 = 1.5, BIG = 2.35, TE = 4.1, SPD = 130, g = ctx.ground(m.a0.x, m.a0.z), at = around(m, m.a0, g);
  A.copy(m.a0); A.y = g; m.shots = m.shots || []; if (once('in')) { ctx.hud(false); ctx.say('charge', 1, 1.3); } ctx.dim(t < BIG + 0.5 ? 0.45 : 0.15); ctx.sky(0.5 * seg(t, TB0, BIG) * (1 - seg(t, BIG + 0.8, TE)), 0);
  const i = t < SHOTS[1] - 0.16 ? 0 : t < SHOTS[2] - 0.16 ? 1 : 2, s = i % 2 ? -1 : 1, since = t - SHOTS[i];
  for (let n = 0; n < SHOTS.length; n++) if (t > SHOTS[n] && once('s' + n)) {
    const h = n % 2 ? handL(a) : hand(a), tg = ctx.others.filter((d) => can(d, a) && Math.hypot(d.pos.x - A.x, d.pos.z - A.z) < 90 && (d.pos.x - A.x) * f.x + (d.pos.z - A.z) * f.z > 0).sort((x, y) => Math.hypot(x.pos.x - A.x, x.pos.z - A.z) - Math.hypot(y.pos.x - A.x, y.pos.z - A.z))[n % 2] || m.aim;
    const dir = tg ? chest(tg, 2.5).sub(h).normalize() : f.clone(); m.shots.push({ p: h, dir, d: 0, o: orb(ctx, h, 1.1, RED), big: false, n }); m.last = h;
    ctx.say('swingBig', 1, 1.2); ctx.say('heavy', 0.9, 1.4); ctx.shake(0.9); brt.spark(h, 3.4, 0.16, SR); mfx.spin.wave(h, dir, 0.6, 6.5, 0.3, RED, { thick: 0.26 }); mfx.spin.wave(h.clone().addScaledVector(dir, 2.5), dir, 0.4, 4, 0.26, WHITE, { thick: 0.18 }); rfx.shards(h, 5, 18, 0.35, [RED, ROSE]); fx.ring(A, 8, 0.28, RED); fx.big.dust(at(-1.5), 4, 1.2, 8, 2.4);
  }
  if (t > TB0 && t < BIG) {                   // both hands together
    const u = seg(t, TB0, BIG), h = at(2.4, 3.3); if (once('hold')) { m.o1 = orb(ctx, h, 0.3, RED); ctx.say('charge', 1, 0.6); rfx.scar(V(A.x, g, A.z), 10, 4, RED); }
    m.o1.p.copy(h); m.o1.r = lerp(0.3, 2.6, ease(u)) + 0.1 * Math.sin(t * 40); pullFx(ctx, m, h, 11, RED, 0.012); ctx.shake(0.2 + 0.5 * u); if (tk(m, 'rk', awk.low ? 0.16 : 0.07)) awk.rocks(V(A.x + rnd(-7, 7), g, A.z + rnd(-7, 7)), 2, 7, 0.3); if (tk(m, 'bt', 0.2)) brt.bolt(at(rnd(-6, 8), 0, rnd(-9, 9)), 18, 4, 0.2, TR); rfx.disc(1, h, m.o1.r * 1.9, RED, 1.2, 0.3, 0.8);
  }
  if (t > BIG && once('big')) {
    const h = at(3, 3.3); drop(m.o1, 0.05); m.o1 = null; m.b = { p: h, dir: f.clone(), d: 0, o: orb(ctx, h, 3.6, RED), big: true, n: 0 }; m.shots.push(m.b); ctx.say('dash', 1, 0.45); ctx.say('slam', 1, 0.5); ctx.say('heavy', 1, 0.5); ctx.flash(0.3); ctx.shake(2); mfx.shock(A, 44, 0.6, RED); mfx.shock(A, 26, 0.4, WHITE); rfx.shatter(h, 16, 0.4, RED); brt.spark(h, 7, 0.2, SR); fx.cracks(A, 1.3); awk.rocks(A, 10, 16, 0.5); fx.big.dust(at(-3), 12, 2, 20, 4);
  }
  a.override = t < TB0 ? blend(gun(s, 0), gun(s, 1), since < 0 ? 0 : since < 0.07 ? since / 0.07 : 1 - ease(c01((since - 0.07) / 0.28))) : t < BIG ? blend(gun(1, 0), palm(0.85), ease(seg(t, TB0, TB0 + 0.35))) : blend(palm(1.2), REST, ease(seg(t, TE - 0.7, TE - 0.1)));
  if (t > BIG) A.addScaledVector(f, -2.2 * seg(t, BIG, BIG + 0.18) * (1 - seg(t, BIG + 0.2, BIG + 0.9)));
  for (const S of m.shots) {
    if (S.done) { if (S.big && t < S.end + 0.25) rfx.lance(0, S.p, S.at, 2.2 * (1 - (t - S.end) / 0.25), RED); continue; }
    S.d += (S.big ? 150 : SPD) * dt; const p = S.p.clone().addScaledVector(S.dir, S.d); S.o.p.copy(p); if (S.big || m.shots[m.shots.length - 1] === S) brt.comet(p, S.dir, S.big ? 4.2 : 1.7, 1.6, 1, TR); rfx.lance(S.big ? 0 : 1 + S.n % 2, S.big ? S.p : p.clone().addScaledVector(S.dir, -Math.min(S.d, 16)), p, S.big ? 2.2 : 0.4, RED);
    if (S.big && tk(m, 'tr', awk.low ? 0.06 : 0.03)) { const q = V(p.x, ctx.ground(p.x, p.z), p.z); fx.cracks(q, 0.9); awk.rocks(q, 3, 14, 0.5); fx.big.dust(q, 3, 2, 9, 3); }
    const hit = ctx.others.find((d) => can(d, a) && chest(d, 2.5).distanceTo(p) < (S.big ? 7 : 3.8)), end = S.d > (S.big ? 95 : 85) || p.y < ctx.ground(p.x, p.z);
    if (hit || end) {
      S.done = true; S.end = t; S.at = p; drop(S.o, 0.1); pop(ctx, p, S.big ? 3.6 : 1.8, RED, TR, SR);
      if (S.big) { m.hit = { p, t }; const q = V(p.x, ctx.ground(p.x, p.z), p.z); ctx.shake(2.4); ctx.flash(0.3); rfx.nova(p, 34, 1, RED); rfx.nova(p, 20, 0.6, WHITE); rfx.scar(q, 22, 8, RED, 11); rfx.shards(p, 40, 46, 1, [RED, ROSE, PURP]); brt.pillar(q, 4.5, 160, 1.1, RED); mfx.shock(q, 66, 0.9, RED); awk.star(p, 24, 0.45, ROSE); ctx.slam(V(p.x, 0, p.z), 10, 1.6); awk.rocks(q, 16, 28, 0.8); }
      for (const d of near(ctx, a, p, S.big ? 19 : 9)) { ctx.hit(d, S.big ? 24 : 11, true, a); fling(a, d, away(p, d.pos).add(S.dir).normalize(), S.big ? 105 : 22, S.big ? 34 : 18, S.big ? 2.4 : 1.2, ctx); }
    }
  }
  frames(ctx, m, 'a', SHOTS[0], m.last || at(2, 3.4), [3]); frames(ctx, m, 'b', BIG, at(3, 3.3), [1, 3]); if (m.hit) frames(ctx, m, 'c', m.hit.t + 0.01, m.hit.p, [0, 3]);
  if (t < TE - 0.15) {
    if (t < SHOTS[1] - 0.1) film(ctx, m, 'g1', at(5, 2.8, 4.2 * sd), at(0.6, 3.4), 58, 0, 0.08 * sd);
    else if (t < TB0) film(ctx, m, 'g2', at(-6.5, 4.4, -3.6 * sd), at(14, 3), 68, 0, -0.06 * sd);
    else if (t < BIG) { const u = seg(t, TB0, BIG); film(ctx, m, 'both', at(lerp(8.6, 7.2, u), 1.5, -3.6 * sd), at(1.4, 3.3), 60, 0, 0.06 * sd); }
    else if (!m.hit || t < m.hit.t + 0.12) { const p = m.b && !m.b.done ? m.b.o.p : m.hit ? m.hit.p : at(40, 3); film(ctx, m, 'beam', at(-11, 6.5, 8 * sd), p.clone().lerp(at(12, 3), 0.4), 72, 0, -0.05 * sd); }
    else { const q = m.hit.p, s0 = side(f); film(ctx, m, 'bang', V(q.x - f.x * 36 + s0.x * 22 * sd, q.y + 10, q.z - f.z * 36 + s0.z * 22 * sd), V(q.x, q.y + 4, q.z), 66, 0, 0.05 * sd); }
  }
  if (t >= TE - 0.15) for (const S of m.shots) drop(S.o);
  return home(m, a, ctx, once, t, TE);
}

// ================= awakened 3: Rift Storm =================
// He's gone, and then he's everywhere: a hit on each of them from a new side every time. Then high above them with a
// ring of nine orbs round him, and he throws the lot down, and one big one after it.
function stepStorm(m, a, dt, ctx, once) {
  const { fx, mfx, rfx, brt } = ctx, t = m.t, A = a.pos, f = m.f, sd = m.side || 1, IV = 0.14, N = 9, TS = IV * N + 0.06, TU = TS + 0.6, RN = 9, RI = 0.1, TR1 = TU + RN * RI, TB1 = TR1 + 0.45, TF = TB1 + 0.3, TE = TF + 1.5, HI = 24;
  if (!m.list) { m.list = ctx.others.filter((d) => can(d, a) && Math.hypot(d.pos.x - A.x, d.pos.z - A.z) < 60).slice(0, 6); m.hitN = new Set(); m.rain = []; if (once('in')) ctx.hud(false); }
  const L = m.list; ctx.sky(0.7 * seg(t, TS - 0.2, TU) * (1 - seg(t, TF + 0.5, TE)), 0.5);
  if (t < TS) {
    const n = Math.floor(t / IV); ctx.dim(0.55);
    if (n !== m.n) {
      m.n = n; const T = L.length ? L[n % L.length] : null, from = A.clone(), c = col(n);
      if (T) { if (!T.locked) grab(m, a, [T]); const w = n * 2.1, to = V(T.pos.x + Math.sin(w) * 2.8, ctx.ground(T.pos.x, T.pos.z) + (n % 3) * 1.1, T.pos.z + Math.cos(w) * 2.8); blinkFx(ctx, a, from, to, true); A.copy(to); a.yaw = Math.atan2(T.pos.x - A.x, T.pos.z - A.z); ctx.hit(T, 5, false, a); const q = chest(T); smack(ctx, q, away(A, T.pos), 1.7, c, spk(c)); mfx.slash(q, a.yaw, 7, rnd(-1.3, 1.3), 0.22, c); mfx.slash(q, a.yaw, 5, rnd(-1.3, 1.3), 0.16, WHITE); rfx.shatter(q, 6.5, 0.3, c); rfx.shards(q, 5, 22, 0.4, [c]); m.hitN.add(T); T.pos.y = Math.max(T.pos.y, ctx.ground(T.pos.x, T.pos.z)) + 0.7; T.override = rocked(n, 1.4); }
      else { const to = m.a0.clone().addScaledVector(V(Math.sin(n * 2.4), 0, Math.cos(n * 2.4)), 13); to.y = ctx.ground(to.x, to.z); blinkFx(ctx, a, from, to); A.copy(to); }
    }
    a.override = n % 3 === 1 ? heel(1, 0.6) : n % 3 ? punch(1) : gun(1, 0);
    const c = L.length ? L[0].pos : m.a0, w = t * 2.4 * sd, one = t < TS / 2; film(ctx, m, one ? 'storm1' : 'storm2', one ? V(c.x - f.x * 12 + side(f).x * 8 * sd, c.y + 4, c.z - f.z * 12 + side(f).z * 8 * sd) : V(c.x + Math.sin(w) * 13, c.y + 2, c.z + Math.cos(w) * 13), V((A.x + c.x) / 2, A.y + 3, (A.z + c.z) / 2), 62, 0, 0.07 * sd * (one ? 1 : -1));
    return false;
  }
  const hits = [...m.hitN]; if (!m.mid) { m.mid = hits.length ? hits.reduce((s, d) => s.add(d.pos), V()).divideScalar(hits.length) : A.clone(); m.mid.y = ctx.ground(m.mid.x, m.mid.z); }
  const C = m.mid, air = V(C.x - f.x * 9, C.y + HI, C.z - f.z * 9), ring = (i) => { const w = i / RN * TAU + t * 2.2, r = 5.5 * ease(seg(t, TS, TU)); return V(air.x + f.z * Math.cos(w) * r, air.y + 3 + Math.sin(w) * r, air.z - f.x * Math.cos(w) * r); };
  if (once('above')) { blinkFx(ctx, a, A.clone(), air); rfx.shatter(air.clone().add(V(0, 3, 0)), 12, 0.5); ctx.say('charge', 1, 0.8); a.yaw = m.yaw; for (let i = 0; i < RN; i++) m.rain.push({ o: orb(ctx, air, 1.1, col(i)), i }); }
  if (t < TF) { A.copy(air); a.grounded = false; for (const d of hits) if (d.locked) d.override = rocked(1, 1.4); ctx.dim(0.6); }
  for (const S of m.rain) {                   // each waits in the ring, then goes
    if (S.done) continue; const go = TU + S.i * RI; if (t < go) { S.o.p.copy(ring(S.i)); S.o.r = 1.1 * ease(seg(t, TS, TU)); continue; }
    if (!S.a) { S.a = S.o.p.clone(); const w = S.i * 2.4, r = S.i % 3 ? 5 + S.i : 2; S.b = V(C.x + Math.cos(w) * r, 0, C.z + Math.sin(w) * r); S.b.y = ctx.ground(S.b.x, S.b.z); ctx.say('swingBig', 0.9, 1.4); ctx.shake(0.35); mfx.spin.wave(S.a, S.b.clone().sub(S.a).normalize(), 0.4, 4, 0.22, col(S.i), { thick: 0.22 }); }
    const u = c01((t - go) / 0.2), p = S.a.clone().lerp(S.b, u * u); S.o.p.copy(p); S.o.r = 1.4; rfx.lance(S.i % 3, S.a.clone().lerp(S.b, Math.max(0, u * u - 0.4)), p, 0.55, col(S.i));
    if (u >= 1) { S.done = true; drop(S.o, 0.08); pop(ctx, S.b.clone().add(V(0, 1.2, 0)), 1.5, col(S.i), tone(col(S.i)), spk(col(S.i))); for (const d of hits) if (d.locked && !d.ko) ctx.hit(d, 1, false, a); if (S.i % 3 === 0) fx.cracks(S.b, 0.8); }
  }
  if (t < TU) { const u = seg(t, TS, TU); a.override = blend(REST, float(1.2), ease(u)); film(ctx, m, 'ring', V(air.x + f.x * 15 + side(f).x * 5 * sd, air.y - 4, air.z + f.z * 15 + side(f).z * 5 * sd), V(air.x, air.y + 3.2, air.z), 60, 0, 0.05 * sd); return false; }
  if (t < TR1 + 0.15) { const i = Math.floor((t - TU) / RI); a.override = i % 2 ? gun(1, 0) : gun(-1, 0); film(ctx, m, 'rain', V(air.x - f.x * 11 + side(f).x * 7 * sd, air.y + 7, air.z - f.z * 11 + side(f).z * 7 * sd), V(C.x, C.y + 5, C.z), 70, 0, -0.06 * sd); return false; }
  if (t < TB1) { const u = seg(t, TR1 + 0.15, TB1), p = V(air.x, air.y + 9, air.z); if (once('big')) { m.o3 = orb(ctx, p, 1, TRI); ctx.say('charge', 1, 0.5); } m.o3.p.copy(p); m.o3.r = lerp(1, 5.5, out(u)); rfx.disc(0, p, m.o3.r * 2.4, TRI, 0.3, 0.2); a.override = fistSky(1); pullFx(ctx, m, p, 18, TRI, 0.012); film(ctx, m, 'lift', V(air.x + f.x * 13 + side(f).x * 8 * sd, air.y - 5, air.z + f.z * 13 + side(f).z * 8 * sd), V(air.x, air.y + 5, air.z), 66, 0, 0.05 * sd); return false; }
  if (t < TF) { const u = seg(t, TB1, TF), p0 = V(air.x, air.y + 9, air.z), p = p0.clone().lerp(C, u * u); if (once('drop')) { ctx.say('dash', 1, 0.5); ctx.shake(1); } if (m.o3) { m.o3.p.copy(p); m.o3.r = 5.5; } brt.comet(p, C.clone().sub(p0).normalize(), 6, 1.5, 1, TP); rfx.lance(0, p0, p, 2, PURP); a.override = punch(1); a.spinX = 0.7; film(ctx, m, 'fall', V(C.x + f.x * 24 + side(f).x * 12 * sd, C.y + 2, C.z + f.z * 24 + side(f).z * 12 * sd), p.clone().lerp(C, 0.4), 74, 0, 0.06 * sd); return false; }
  if (once('slam')) { drop(m.o3, 0.05); a.spinX = 0; ctx.flash(0.4); ctx.shake(2.6); ctx.dim(0.15); boom(ctx, V(C.x, C.y + 3, C.z), 1.15, 13); ctx.slam(V(C.x, 0, C.z), 12, 1.8, true); for (const d of hits) { if (!d.locked) continue; ctx.hit(d, 14, true, a); fling(a, d, away(C, d.pos), 40, 36, 2.4, ctx); } m.more = []; for (const d of near(ctx, a, C, 22)) if (!m.hitN.has(d)) { ctx.hit(d, 8, true, a); fling(a, d, away(C, d.pos), 55, 28, 2, ctx); } }
  frames(ctx, m, 'a', TF, V(C.x, C.y + 3, C.z), [1, 0, 4]);
  const w = seg(t, TF + 0.35, TF + 0.85); A.set(air.x, lerp(air.y, ctx.ground(air.x, air.z), w * w), air.z); a.override = blend(punch(1), REST, w); a.grounded = w >= 1; if (w >= 1 && once('land')) { fx.ring(A, 9, 0.3, PURP); ctx.say('land', 0.9, 0.8); }
  if (t < TE - 0.15) film(ctx, m, 'slam', V(C.x - f.x * 38 + side(f).x * 22 * sd, C.y + 13, C.z - f.z * 38 + side(f).z * 22 * sd), V(C.x, C.y + 5, C.z), 66, 0, 0.04 * sd);
  return home(m, a, ctx, once, t, TE);
}

// ================= awakened 4: Void Line =================
// Right in on his hands: blue, red. They go together one drawing at a time. What comes out is as big as a building,
// and he shoves it: it crosses the whole arena ripping the floor open behind it, and takes everyone near its path.
function stepVoid(m, a, dt, ctx, once) {
  const { fx, mfx, awk, brt, rfx } = ctx, t = m.t, A = a.pos, f = m.f, s = side(f), sd = m.side || 1, g = m.g, at = around(m, m.a0, g), low = awk.low;
  const T1 = 1.05, T2 = 1.6, T3 = 2.5, TF = 4.5, TX = 6, TE = 7, L = 175, W = 14, RO = 8;
  A.copy(m.a0); A.y = g; a.yaw = m.yaw; ctx.sky(seg(t, 0.2, T2) * (1 - seg(t, TX, TE)), seg(t, T2, T3) * (1 - seg(t, T3, TF)));
  if (once('in')) { ctx.hud(false); m.o1 = orb(ctx, handL(a), 0.4, BLUE); m.o2 = orb(ctx, hand(a), 0.4, RED); ctx.say('charge', 1, 0.6); ctx.dim(0.65); m.got = new Set(); }
  if (t < T1) {
    const u = seg(t, 0, T1); a.override = blend(REST, hold2(1, 0.3), ease(c01(u * 2))); m.o1.p.copy(handL(a)); m.o2.p.copy(hand(a)); m.o1.r = m.o2.r = 0.35 + 0.95 * u;
    pullFx(ctx, m, m._pf % 2 ? m.o1.p : m.o2.p, 6, m._pf % 2 ? BLUE : RED, 0.014); ctx.shake(0.1 + 0.25 * u); ctx.dim(0.65); if (tk(m, 'bt', 0.2)) brt.bolt(at(rnd(-7, 3), 0, rnd(5, 12) * (m._bt % 2 ? 1 : -1)), 24, 4, 0.2, m._bt % 2 ? TB : TR);
    film(ctx, m, 'hands', at(lerp(6.4, 5.2, u), lerp(1.4, 2.4, u), 1.2 * sd), at(0.4, 3.5), 60, 0, 0.05 * sd); return false;
  }
  const mid = at(3, 3.8);
  if (t < T2) {
    const u = c01(seg(t, T1, T2) * 1.6); a.override = blend(hold2(1, 0.3), palm(1.1), ease(u)); m.o1.p.lerpVectors(handL(a), mid, ease(u)); m.o2.p.lerpVectors(hand(a), mid, ease(u)); if (u >= 1 && once('touch')) { ctx.say('heavy', 1, 0.6); ctx.say('land', 1, 0.4); ctx.shake(1.4); }
    frames(ctx, m, 'a', lerp(T1, T2, 0.55), mid, [2, 3, 4]); film(ctx, m, 'meet', at(4.5, 3.2, 7 * sd), mid, 46, 0, -0.04 * sd); return false;
  }
  if (once('purple')) { dropAll(m); m.o3 = orb(ctx, mid, 2, TRI); ctx.flash(0.4); ctx.shake(1.8); ctx.say('slam', 1, 0.5); ctx.say('dash', 1, 0.4); awk.star(mid, 18, 0.4, LILAC); brt.spark(mid, 6, 0.22, SP); rfx.nova(mid, 20, 0.6, PURP); rfx.shatter(mid, 20, 0.5); mfx.shock(V(A.x, g, A.z), 50, 0.7, PURP); rfx.scar(V(A.x, g, A.z), 16, 6); fx.cracks(V(A.x, g, A.z), 1.6); }
  a.override = palm(1.1); const big = V(A.x + f.x * 10, g + RO * 0.85, A.z + f.z * 10);
  if (t < T3) {                               // it grows
    const u = seg(t, T2, T3), p = mid.clone().lerp(big, ease(u)); m.o3.p.copy(p); m.o3.r = lerp(2, RO, out(u)) + 0.2 * Math.sin(t * 30); rfx.disc(0, p, m.o3.r * 2.2, TRI, 0.3, 0.2); rfx.disc(1, p, m.o3.r * 1.8, PURP, 1.1, 0.5, 0.8); pullFx(ctx, m, p, 26, TRI, 0.01); if (tk(m, 'sp', low ? 0.16 : 0.07)) rfx.shards(p, 5, 60, 0.7, COLS, p.clone(), 24); if (tk(m, 'rk', low ? 0.16 : 0.07)) awk.rocks(V(p.x + rnd(-14, 14), g, p.z + rnd(-14, 14)), 2, 8, 0.4); ctx.dim(0.7); ctx.shake(0.3 + 0.5 * u);
    film(ctx, m, 'grow', at(-9, 2.2, 8 * sd), at(5, 6.5), 70, 0, 0.06 * sd); return false;
  }
  if (once('go')) { m.p0 = m.o3.p.clone(); ctx.say('dash', 1, 0.4); ctx.say('slam', 1, 0.45); ctx.say('heavy', 1, 0.5); ctx.shake(2.4); ctx.flash(0.3); rfx.shatter(m.p0, 30, 0.5); mfx.shock(V(A.x, g, A.z), 64, 0.7, WHITE); mfx.spin.wave(m.p0, f, 4, 26, 0.6, PURP, { thick: 0.2 }); mfx.spin.wave(m.p0, f, 3, 18, 0.45, WHITE, { thick: 0.16 }); fx.big.dust(at(-4), 14, 3, 24, 5); }
  if (t < TF) {
    const u = seg(t, T3, TF), d = L * (0.35 * u + 0.65 * u * u), p = m.p0.clone().addScaledVector(f, d); p.y = g + RO * 0.8; m.o3.p.copy(p); m.o3.r = RO + 0.5 * Math.sin(t * 22); frames(ctx, m, 'b', T3, m.p0, [1, 4]); ctx.shake(0.6);
    rfx.lance(0, m.p0, p, RO * 0.42, PURP); rfx.helix(0, m.p0, p, RO * 0.85); rfx.disc(0, p, RO * 2.1, TRI, 1.3, 0.4); brt.comet(p, f, RO * 1.05, 1.3, 1, TP);
    if (tk(m, 'tr', low ? 0.08 : 0.04)) { const q = V(p.x + s.x * rnd(-RO, RO), g, p.z + s.z * rnd(-RO, RO)); fx.cracks(q, 1.2); awk.rocks(q, 4, 22, 0.8); fx.big.dust(q, 3, 2, 12, 4); } if (tk(m, 'sc', 0.5)) rfx.scar(V(p.x, g, p.z), 17, 6);
    if (tk(m, 'bt', low ? 0.2 : 0.1)) brt.bolt(V(p.x + s.x * rnd(-18, 18), g, p.z + s.z * rnd(-18, 18)), 30, 6, 0.24, tone(col(m._bt))); if (tk(m, 'sk', low ? 0.08 : 0.04)) awk.streak(p.clone().addScaledVector(s, rnd(-RO * 1.5, RO * 1.5)).add(V(0, rnd(-4, 7), 0)), f, 14, 0.5, 0.25, col(m._sk));
    for (const v of inLine(ctx, a, V(A.x, g, A.z), f, d + RO + 6, W)) if (!m.got.has(v)) { m.got.add(v); ctx.hit(v, 48, true, a); smack(ctx, chest(v), f, 3, PURP, SP); fling(a, v, V(f.x, 0.4, f.z).normalize(), 110, 45, 2.8, ctx); }
    if (u < 0.4) film(ctx, m, 'behind', at(-13, 6, 6 * sd), p.clone().setY(g + 7), 72, 0, 0.04 * sd); else film(ctx, m, 'side', V(p.x + s.x * 38 * sd + f.x * 22, g + 5, p.z + s.z * 38 * sd + f.z * 22), p, 70, 0, -0.06 * sd);
    return false;
  }
  if (once('end')) { const p = m.p0.clone().addScaledVector(f, L); m.X = V(p.x, ctx.ground(p.x, p.z), p.z); drop(m.o3, 0.1); boom(ctx, V(p.x, m.X.y + 6, p.z), 2, 13); ctx.slam(V(p.x, 0, p.z), 12, 2, true); ctx.flash(0.4); ctx.shake(2.4); ctx.dim(0.3); ctx.slowmo(0.4, 0.5); for (const v of near(ctx, a, p, 34)) if (!m.got.has(v)) { ctx.hit(v, 20, true, a); fling(a, v, away(p, v.pos), 90, 40, 2.6, ctx); } }
  frames(ctx, m, 'c', TF, V(m.X.x, m.X.y + 6, m.X.z), [0, 1, 4]);
  if (t < TX) { const u = seg(t, TF, TX); film(ctx, m, 'bang', V(m.X.x - f.x * 74 + s.x * 34 * sd, m.X.y + lerp(16, 24, u), m.X.z - f.z * 74 + s.z * 34 * sd), V(m.X.x, m.X.y + 14, m.X.z), 66, 0, 0.04 * sd); return false; }
  a.override = blend(palm(1.1), REST, ease(seg(t, TX, TE - 0.2))); if (t < TE - 0.15) film(ctx, m, 'look', at(6.2, 2, 3.2 * sd), at(0, 3.5), 52, 0, -0.04 * sd);
  return home(m, a, ctx, once, t, TE);
}

// ================= Riftborn =================
// Somebody has held on to the fallen orb long enough. It pulls itself out of the floor and shoots back up into the sky,
// and they go after it: a spiral of all three colours round them, up through the clouds. It's waiting up there, as big as
// a building. They put a hand on it, and the sky turns blue, purple and red. Then they come back down, and they aren't
// the same person. m.at = where the orb was.
const TOP = 175, T = { touch: 1.15, crouch: 1.75, up: 4.4, near: 5.75, in: 7.9, dive: 9, end: 11.2 };
// the moment somebody gets the orb, the ground goes off around them. It's in the move, so everyone on the server sees it
function claimWave(ctx, m, G, O, g, at, low) {
  const { fx, mfx, awk, brt, rfx } = ctx, out = ctx.watching === false;          // out: watching someone else get it, from the ground
  ctx.say('slam', 1, 0.5); ctx.say('heavy', 1, 0.5); ctx.flash(0.45); ctx.shake(1.6); ctx.slam(V(G.x, 0, G.z), 7, 1.2);
  mfx.shock(G, 100, 0.9, WHITE); mfx.blast(G, 20, LILAC); mfx.spin.wave(V(G.x, g + 0.8, G.z), UP, 2, 48, 0.75, PURP, { thick: 0.32 }); mfx.spin.wave(V(G.x, g + 0.8, G.z), UP, 1, 30, 0.55, WHITE, { thick: 0.2 });
  rfx.nova(O, 28, 0.7); rfx.nova(O, 14, 0.5, WHITE); rfx.shatter(O, 18, 0.45); rfx.shards(O, low ? 16 : 34, 46, 1, COLS); awk.star(O, out ? 42 : 20, 0.45, WHITE); rfx.scar(G, 16, 6);
  if (out) brt.pillar(V(G.x, g, G.z), 3.2, 240, 0.9, PURP); brt.halo(V(G.x, g + 2, G.z), 2, 26, 0.6, { tone: TP });
  for (let i = 0; i < (low ? 4 : 8); i++) { const w = i / (low ? 4 : 8) * TAU + rnd(-0.2, 0.2), r = rnd(9, 18); brt.bolt(V(G.x + Math.cos(w) * r, 0, G.z + Math.sin(w) * r), rnd(18, 34), 5, 0.3, tone(col(i))); }
  awk.rocks(G, 14, 22, 0.6); fx.big.dust(G, 16, 4, 24, 6); fx.debris(G, 18, 1.2);
}
// while he's up in the sky, for everyone else: a beam from where he left up to him, a ring turning on the ground and sparks at its foot
function beacon(ctx, m, G, A, g, t, k, low) {
  // only for people on the ground: the one who has it gets their own film
  if (k <= 0.01 || ctx.watching !== false) return; const { rfx, brt, mfx } = ctx, base = V(G.x, g + 0.4, G.z), top = V(A.x, Math.max(g + 10, A.y), A.z);
  rfx.lance(2, base, top, 0.8 + 0.25 * Math.sin(t * 17), PURP, 0.85 * k); rfx.disc(2, base, 13 + 1.2 * Math.sin(t * 3), TRI, 0, 0, 0.85 * k); rfx.light(base, 2.6, 220, 0.55 * k);
  if (tk(m, 'bw', low ? 0.9 : 0.5)) mfx.spin.wave(base, UP, 3, 26, 0.8, col(m._bw), { thick: 0.22 });
  if (tk(m, 'bb', low ? 0.5 : 0.24)) { const w = rnd(0, TAU), r = rnd(5, 15); brt.bolt(V(G.x + Math.cos(w) * r, 0, G.z + Math.sin(w) * r), 22, 4, 0.2, tone(col(m._bb))); }
}
function stepRiftborn(m, a, dt, ctx, once) {
  const { fx, mfx, awk, brt, rfx } = ctx, t = m.t, A = a.pos, f = m.f, sd = m.side || 1, g = m.g, at = around(m, m.a0, g), low = awk.low, G = V(m.a0.x, g, m.a0.z), O = m.at ? V(m.at[0], m.at[1], m.at[2]) : at(4, 5);
  const { touch: T1, crouch: T2, up: T3, near: T4, in: T5, dive: T6, end: TE } = T, F = V(m.a0.x, g + TOP, m.a0.z), big = V(F.x + f.x * 26, F.y + 10, F.z + f.z * 26), BR = 20, up = (b, y = 0, q = 0) => around(m, A, A.y)(b, y, q), sky = around(m, F, F.y);
  a.yaw = m.yaw; a.grounded = false; m.aura = t < T2 ? 1.6 : 2.8;
  if (once('in')) { ctx.hud(false); ctx.say('charge', 1, 0.5); m.o3 = orb(ctx, O, 2.4, TRI); for (const d of near(ctx, a, A, 18)) fling(a, d, away(A, d.pos), 40, 16, 1.4, ctx); claimWave(ctx, m, G, O, g, at, low); }
  if (t < 0.5) { if (t > 0.13 && once('w2')) { mfx.shock(G, 72, 0.65, RED); ctx.say('heavy', 0.7, 0.7); } if (t > 0.26 && once('w3')) mfx.shock(G, 52, 0.55, BLUE); }
  if (t < T1) {                               // it wakes up
    const u = seg(t, 0, T1); A.copy(G); a.override = blend(REST, reach(1, 0.02 * Math.sin(t * 50)), ease(c01(u * 3))); m.o3.p.copy(O); m.o3.r = 2.4 + 0.9 * u + 0.15 * Math.sin(t * 40); pullFx(ctx, m, O, 14, TRI, 0.016); ctx.dim(0.7 * u); ctx.shake(0.15 + 0.4 * u); rfx.disc(0, O, m.o3.r * 2.3, TRI, 0.3, 0.2, u);
    if (tk(m, 'bt', low ? 0.3 : 0.15)) brt.bolt(at(rnd(-12, 12), 0, rnd(-12, 12)), 26, 5, 0.22, tone(col(m._bt))); film(ctx, m, 'wake', at(-6.5, 3.2, 4.6 * sd), O.clone().lerp(at(0, 3.5), 0.45), 58, 0, 0.04 * sd); return false;
  }
  if (t < T2) {                               // and leaves
    const u = seg(t, T1, T2); A.copy(G);
    if (once('off')) { ctx.say('dash', 1, 0.5); ctx.say('slam', 1, 0.6); ctx.shake(1.8); ctx.flash(0.35); rfx.nova(O, 22, 0.6); rfx.shatter(O, 20, 0.5); mfx.shock(G, 54, 0.7, LILAC); brt.pillar(V(O.x, g, O.z), 2.4, 220, 0.9, PURP); awk.rocks(G, 14, 22, 0.6); rfx.scar(G, 20, 7); fx.cracks(G, 1.6); }
    m.o3.p.set(O.x, O.y + 260 * u * u, O.z); rfx.helix(1, V(O.x, g, O.z), m.o3.p, 2.2); a.override = blend(reach(1), sink(1), ease(c01(u * 1.5))); frames(ctx, m, 'a', T1, O, [1]); ctx.shake(0.4); if (tk(m, 'rk', low ? 0.14 : 0.06)) awk.rocks(V(A.x + rnd(-10, 10), g, A.z + rnd(-10, 10)), 2, 9, 0.35);
    film(ctx, m, 'crouch', at(8, 1.2, 4.4 * sd), at(0, lerp(3, 5.5, u)), 66, 0, -0.06 * sd); return false;
  }
  if (t < T4) ctx.sky(0.35 * seg(t, T3 - 0.6, T4), seg(t, T3, T4));
  if (t < T6) beacon(ctx, m, G, A, g, t, seg(t, T2, T2 + 0.4) * (1 - seg(t, T5 + 0.3, T6 - 0.1)), low);
  if (t < T3) {                               // up
    const u = seg(t, T2, T3), k = 1 - (1 - u) ** 1.9; A.set(m.a0.x, g + (TOP - 3) * k, m.a0.z); a.override = soar(0.08 * Math.sin(t * 24)); const p = V(A.x, A.y + 3.4, A.z), tail = V(A.x, Math.max(g, A.y - 46), A.z);
    if (once('jump')) { drop(m.o3, 0.1); m.o3 = orb(ctx, big, 2, TRI); ctx.shake(2.4); ctx.say('slam', 1, 0.5); ctx.say('dash', 1, 0.6); ctx.slam(V(G.x, 0, G.z), 9, 1.5); mfx.shock(G, 70, 0.8, WHITE); mfx.shock(G, 46, 0.6, PURP); fx.big.dust(G, 18, 4, 26, 6); awk.billow(G, 10, 5, 26, 7, 1.2, 0, 4, 0.9); fx.debris(G, 22, 1.4); brt.clouds(V(G.x, g + 110, G.z), 160, 3.4); }
    m.o3.p.copy(big); m.o3.r = BR * 0.8; frames(ctx, m, 'b', T2, V(G.x, g + 2, G.z), [0, 4]);
    rfx.helix(0, tail, V(A.x, A.y + 14, A.z), 5.4 + 0.5 * Math.sin(t * 9)); rfx.helix(1, tail, V(A.x, A.y + 9, A.z), 3); brt.comet(p, UP, 3.4, 2.2, 0.95, TP); brt.wind(tail, V(A.x, A.y + 26, A.z), 10, 0.7, 0.58, 2.6); ctx.dim(0.45); ctx.shake(0.35);
    if (tk(m, 'ha', low ? 0.16 : 0.08)) mfx.spin.wave(p, UP, 1.5, 12, 0.5, col(m._ha), { thick: 0.18 }); if (tk(m, 'sk', low ? 0.05 : 0.02)) { const w = rnd(0, TAU), r = rnd(4, 15); awk.streak(V(A.x + Math.cos(w) * r, A.y + rnd(0, 34), A.z + Math.sin(w) * r), UP, rnd(8, 20), 0.35, 0.22, m._sk % 4 ? col(m._sk) : WHITE); } if (tk(m, 'sn', 0.3)) { ctx.say('dash', 0.8, 0.9 + u * 0.5); rfx.shards(p, 4, 14, 0.5); }
    if (u < 0.26) film(ctx, m, 'under', at(lerp(13, 15, u), 1.4, 6 * sd), V(A.x, A.y + 5, A.z), 74, 0, 0.08 * sd);
    else if (u < 0.64) { const w = t * 1.5 * sd; film(ctx, m, 'round', V(A.x + Math.sin(w) * 13, A.y + 1.5, A.z + Math.cos(w) * 13), V(A.x, A.y + 4.5, A.z), 66, 0, 0.1 * sd); }
    else film(ctx, m, 'over', V(A.x - f.x * 7 + side(f).x * 6 * sd, A.y + 20, A.z - f.z * 7 + side(f).z * 6 * sd), V(A.x, A.y, A.z), 70, 0, -0.12 * sd);
    return false;
  }
  if (t < T4) {                               // face to face with it
    const u = seg(t, T3, T4), k = ease(u); A.set(F.x + f.x * 7.2 * k, F.y - 3 + 8 * k + 0.4 * Math.sin(t * 2.2) * k, F.z + f.z * 7.2 * k); a.override = blend(float(1), reach(1, 0.015 * Math.sin(t * 40)), ease(c01(u * 1.6 - 0.35))); m.o3.p.copy(big); m.o3.r = BR + 0.4 * Math.sin(t * 6); ctx.dim(0.6);
    rfx.disc(0, big, BR * 2, TRI, 0.35, 0.18); rfx.disc(1, big, BR * 1.6, PURP, -0.5, 0.4, 0.7); pullFx(ctx, m, big, 56, TRI, 0.02); ctx.shake(0.1 + 0.2 * u); if (once('hum')) { ctx.say('charge', 1, 0.4); ctx.say('rise', 0.8, 0.6); }
    if (u < 0.55) film(ctx, m, 'face', sky(lerp(-25, -21, u), lerp(-4, 0, u), 15 * sd), big.clone().lerp(A, 0.35), 64, 0, 0.04 * sd); else film(ctx, m, 'palm', up(1.5, 3.2, 8.5 * sd), up(4.6, 4), 52, 0, -0.03 * sd);
    return false;
  }
  if (once('touch')) {
    brt.bolt(V(G.x, 0, G.z), TOP + 20, 16, 0.45, TP); brt.bolt(V(G.x + 3, 0, G.z - 2), TOP, 7, 0.35, TB); mfx.shock(G, 84, 0.8, LILAC); mfx.shock(G, 56, 0.6, WHITE); rfx.nova(V(G.x, g + 3, G.z), 24, 0.7); awk.rocks(G, 10, 18, 0.5);
    ctx.become(); ctx.say('slam', 1, 0.4); ctx.say('heavy', 1, 0.45); ctx.say('roar', 0.8, 1.2); ctx.shake(3); ctx.flash(0.7); drop(m.o3, 0.35); ctx.slowmo(0.5, 0.45); rfx.nova(big, 70, 1.5); rfx.nova(big, 40, 0.9, WHITE); rfx.shatter(big, 60, 0.9); rfx.shards(big, 70, 60, 1.6, COLS); awk.star(big, 46, 0.6, WHITE); awk.rays(big, 0.5, PURP); brt.ball(big, 20, 1.2, TP, 1); brt.spark(big, 16, 0.35, SP); for (let i = 0; i < 4; i++) mfx.spin.wave(big, i % 2 ? V(0.5, 1, 0.3 * i) : UP, 4, 50 + i * 16, 1.1, col(i), { wait: i * 0.08, thick: 0.16 });
  }
  ctx.sky(1 - seg(t, TE - 1.2, TE) * 0.6, 1 - seg(t, T4, T4 + 1.5));
  if (t < T5) {                               // it goes into them
    const u = seg(t, T4, T5), p = up(0, 3); A.set(F.x + f.x * 7.2 * (1 - ease(u)), F.y + 5 + 1.5 * Math.sin(u * 3), F.z + f.z * 7.2 * (1 - ease(u))); frames(ctx, m, 'c', T4, big, [2, 3, 4]); ctx.dim(0.35);
    a.override = blend(reach(1), float(1.25), ease(c01(u * 2.2))); if (u < 0.6) { pullFx(ctx, m, p, 22, TRI, 0.01); if (tk(m, 'sp', low ? 0.14 : 0.06)) rfx.shards(p, 6, 46, 0.6, COLS, p.clone(), 22); } if (t > T4 + 1.15 && once('new')) { ctx.shake(1.2); ctx.say('charge', 1, 1.2); ctx.say('dash', 1, 0.6); rfx.nova(p, 18, 0.6, PURP); rfx.shatter(p, 18, 0.5); for (let i = 0; i < 3; i++) brt.halo(p, 2, 13, 0.7, { tone: [TB, TP, TR][i], wait: i * 0.1 }); }
    rfx.helix(0, V(p.x, p.y - 12, p.z), V(p.x, p.y + 14, p.z), 5 * (1 - 0.3 * u), 1 - seg(u, 0.7, 1));
    if (u < 0.34) film(ctx, m, 'sky', sky(-44, -14, 30 * sd), V(F.x + f.x * 12, F.y + 14, F.z + f.z * 12), 78, 0, 0.05 * sd); else film(ctx, m, 'hero', up(lerp(11, 6.4, u), lerp(-1, 2.2, u), 3.2 * sd), up(0, 3.6), 58, 0, -0.05 * sd);
    return false;
  }
  if (t < T6) {                               // down
    const u = seg(t, T5, T6), w = seg(t, T5 + 0.22, T6); if (once('turn')) { ctx.say('dash', 1, 0.5); m.y0 = A.y; } A.set(F.x, lerp(m.y0, g + 0.5, w ** 1.8), F.z); a.override = w > 0 ? plunge(0.06 * Math.sin(t * 30)) : sink(0.6); a.spinX = Math.PI * ease(seg(t, T5 + 0.05, T5 + 0.3)); const p = V(A.x, A.y + 3, A.z), D = V(0, -1, 0);
    if (w > 0) { brt.comet(p, D, 5, 2.6, 1, TP); rfx.helix(0, V(A.x, A.y + 60, A.z), p, 6); rfx.helix(1, V(A.x, A.y + 44, A.z), p, 3.4); rfx.lance(0, V(A.x, A.y + 90, A.z), p, 1.4, PURP, 0.8); brt.wind(V(A.x, A.y + 50, A.z), V(A.x, A.y - 30, A.z), 13, 0.8, 0.55, 2.6); ctx.shake(0.5); if (tk(m, 'ha', low ? 0.12 : 0.06)) mfx.spin.wave(p, UP, 2, 15, 0.45, col(m._ha), { thick: 0.18 }); if (tk(m, 'sk', 0.02)) { const q = rnd(0, TAU), r = rnd(5, 16); awk.streak(V(A.x + Math.cos(q) * r, A.y - rnd(0, 40), A.z + Math.sin(q) * r), D, 18, 0.4, 0.2, m._sk % 3 ? col(m._sk) : WHITE); } }
    if (u < 0.62) film(ctx, m, 'fall', V(A.x + f.x * 12 + side(f).x * 7 * sd, A.y + 13, A.z + f.z * 12 + side(f).z * 7 * sd), V(A.x, A.y - 4, A.z), 76, 0, 0.14 * sd); else film(ctx, m, 'ground', at(30, 2, 17 * sd), V(A.x, Math.min(A.y + 2, g + 60), A.z), 72, 0, -0.04 * sd);
    return false;
  }
  if (once('crash')) { a.spinX = 0; A.copy(G); ctx.flash(0.6); ctx.shake(3); ctx.dim(0.2); boom(ctx, V(G.x, g + 3, G.z), 1.7, 15); ctx.slam(V(G.x, 0, G.z), 14, 2.2, true); for (const d of near(ctx, a, G, 34)) fling(a, d, away(G, d.pos), 60, 30, 1.8, ctx); }
  frames(ctx, m, 'd', T6, V(G.x, g + 3, G.z), [1, 0, 4]);
  const u = seg(t, T6, TE); A.copy(G); A.y = ctx.ground(G.x, G.z); const b = around(m, G, A.y); a.override = blend(sink(1.1), REST, ease(seg(t, T6 + 1.05, TE - 0.3))); if (u > 0.5 && once('stand')) { ctx.say('charge', 0.9, 1); rfx.shatter(b(0, 3.4), 11, 0.45); brt.halo(b(0, 3), 2, 14, 0.7, { tone: TP }); mfx.shock(G, 30, 0.5, LILAC); }
  if (t < TE - 0.15) { if (u < 0.42) film(ctx, m, 'bang', at(46, 12, 27 * sd), V(G.x, g + 8, G.z), 68, 0, 0.04 * sd); else film(ctx, m, 'end', b(lerp(9.5, 6.4, ease(u)), lerp(1.2, 2.6, u), 3 * sd), b(0, 3.5), 54, 0, -0.05 * sd); }
  return home(m, a, ctx, once, t, TE);
}

export const RIFT_AWAKE_STEP = { unbind: stepUnbind, well: stepWell, recoil: stepRecoil, riftstorm: stepStorm, voidline: stepVoid, riftborn: stepRiftborn };
