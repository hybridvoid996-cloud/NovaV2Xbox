// Rusty Hook awakened. Deep Haul (the awakening): a storm rolls in, rain comes down, and the floor of the square turns to
// sea where his hook goes into it. He hauls until the Old Anchor, as big as a house, comes up out of the deep on the end
// of his chain, and he brings it down on everyone. After that all four of his moves have the sea in them.
// Works like moves.mjs: each step function returns true when the move is over. All of these are film shots.
import { c01, ease, out, lerp, seg, V, TAU, fling, rocked } from './move-util.mjs?v=3';
import { film, blend, REST, rnd, UP } from './garoku-kit.mjs?v=1';
import { tk, chest, side, around, hand, near, spot, away, grab, caught } from './rift-kit.mjs?v=3';
import { TEAL, FOAM, SEA, cast, home, frames, F0, F1, F2, F3, smack, crash, trail, line, inChest, floorAt, windup, throwOut, reel, twirl, heave, slamDown, plant, hung } from './hook-kit.mjs?v=2';

const DN = V(0, -1, 0);
// everyone it has hold of gets hit and thrown
const blast = (m, a, ctx, from, dmg, push, up, down = 2.5) => { for (const d of caught(m)) { ctx.hit(d, dmg, true, a); fling(a, d, away(from, d.pos), push, up, down, ctx); } m.more = []; };
const storm = (ctx, k, dim = 0.6) => { ctx.sea(k); ctx.dim(dim * k); if (k > 0.05) ctx.wfx.rain(k); };
const AH = 4.3;      // an anchor of size 1 is this tall

// ================= awakening: Deep Haul =================
function stepDeephaul(m, a, dt, ctx, once) {
  const { mfx, awk, wfx, hfx } = ctx, t = m.t, A = a.pos, sd = m.side || 1, g = m.g, at = around(m, m.a0, g), low = awk.low, f = m.f, sl = side(f), G = V(m.a0.x, g, m.a0.z);
  const T1 = 1.1, T2 = 2.1, T3 = 4.1, T4 = 5.6, T5 = 6.4, T6 = 6.75, TE = 9.0, W = floorAt(ctx, at(9)), S = 5, h = hand(a);
  A.copy(m.a0); A.y = g; a.yaw = m.yaw; a.spinX = 0; a.grounded = true; a.f.hookHot = t > T1 ? 1 : 0.5; m.aura = t < T1 ? 1.2 : t < T6 ? 2.4 : 1.6;
  storm(ctx, seg(t, 0.2, T1) * (1 - seg(t, TE - 1, TE)), 0.8 * (1 - 0.45 * seg(t, T6, T6 + 1)));
  if (once('in')) { ctx.hud(false); ctx.say('surge', 0.8, 0.6); ctx.say('rumble', 0.6, 0.8); for (const d of near(ctx, a, A, 16)) fling(a, d, away(A, d.pos), 34, 14, 1.4, ctx); }
  if (t > T2 && t < TE - 0.6) { wfx.flood(V(W.x, g + 0.15, W.z), 30 * out(seg(t, T2, T2 + 0.8)), 1 - seg(t, TE - 1.4, TE - 0.6)); }
  if (t < T1) {                               // the storm comes in. He lifts the hook
    const u = seg(t, 0, T1); a.override = blend(REST, windup(1), ease(seg(u, 0.3, 1))); a.f.hookOut = false;
    if (tk(m, 'th', 0.45) && t > 0.4) { ctx.flash(0.12); ctx.say('rumble', 0.7, 0.9); }
    film(ctx, m, 'face', at(lerp(5.4, 4.4, ease(u)), 3.4, 1.8 * sd), at(0, 3.4), lerp(48, 40, u), 0, 0.04 * sd); return false;
  }
  if (t < T2) {                               // into the floor, which turns to sea
    const u = seg(t, T1, T2), q = out(c01(u / 0.45)), p = V(lerp(h.x, W.x, q), lerp(h.y, g, q) + 6 * Math.sin(Math.PI * q), lerp(h.z, W.z, q)); a.f.hookOut = true; a.override = blend(windup(1), throwOut(1), out(c01(u * 3)));
    line(ctx, a, 0, p, V(f.x, -1, f.z), 0.42, { sag: 0.4 }); trail(ctx, m, p); if (once('throw')) { ctx.say('swingBig', 1, 0.7); ctx.say('clank', 1, 0.9); }
    if (q >= 1 && once('in2')) { wfx.crown(W, 6, 6, 0.9, 19); wfx.splat(V(W.x, g + 2, W.z), 6, 0.35, 13); wfx.drops(V(W.x, g + 1, W.z), 40, 22, 0.3, { dir: UP }); mfx.shock(W, 30, 0.7, TEAL); ctx.say('splash', 1, 0.7); ctx.shake(0.6); }
    film(ctx, m, 'cast', at(-5, 4, 5 * sd), at(7, 1.5), 60, 0, 0.05 * sd); return false;
  }
  const deep = V(W.x, g - 1, W.z);
  if (t < T3) {                               // he hauls on it. Something big is down there
    const u = seg(t, T2, T3); a.override = blend(throwOut(1), plant(1), ease(c01(u * 3))); line(ctx, a, 0, deep, DN, 0.42, { sag: 0.05, wave: 0.15 * Math.sin(t * 20) }); wfx.whirl(0, V(W.x, g + 0.25, W.z), lerp(4, 14, ease(u)), 0.9);
    if (tk(m, 'pl', 0.55)) { ctx.say('heavy', 0.6, 0.6); ctx.say('surge', 0.7, 0.7 + 0.1 * (m._pl % 3)); ctx.shake(0.4 + 0.4 * u); } if (tk(m, 'bb', low ? 0.2 : 0.1)) wfx.drops(V(W.x + rnd(-4, 4), g + 0.4, W.z + rnd(-4, 4)), 3, 8, 0.25, { dir: UP });
    if (u < 0.5) film(ctx, m, 'pull', at(-2.5, 2.8, 7 * sd), at(3, 2.6), 60, 0, -0.06 * sd); else film(ctx, m, 'pool', at(-3, 13, -9 * sd), V(W.x, g, W.z), 64, 0, 0.04 * sd); return false;
  }
  if (!m.o1) { m.o1 = hfx.anchor(V(W.x, g - AH * S, W.z), S); ctx.say('roar', 0.6, 0.45); ctx.say('surge', 1, 0.5); }
  const o = m.o1, hang = V(G.x - f.x * 4 + sl.x * 6 * sd, g + 38, G.z - f.z * 4 + sl.z * 6 * sd);
  if (t < T5) {                               // the Old Anchor comes up out of the deep and rises over him
    const u = seg(t, T3, T5), r1 = out(seg(t, T3, T4)), r2 = ease(seg(t, T4, T5)); o.hot = lerp(0.2, 1, u); o.r = S;
    o.p.set(lerp(W.x, hang.x, r2), lerp(g - AH * S + 2, g + AH * S + 4, r1) * (1 - r2) + hang.y * r2, lerp(W.z, hang.z, r2)); o.q.setFromAxisAngle(V(sl.x, 0, sl.z), 0.15 * Math.sin(t * 2));
    hfx.chain(0, h, o.p, { size: 1.1, sag: 3 }); a.override = blend(plant(1), heave(1), ease(r2));
    if (once('burst')) { wfx.geyser(W, 8, 30, 1.4); wfx.crown(W, 14, 12, 1.2, 21); wfx.drops(V(W.x, g + 6, W.z), 120, 40, 0.5, { dir: UP }); mfx.shock(W, 60, 1, FOAM); crash(ctx, W, 1.6, { ring: false }); ctx.shake(2); ctx.say('splash', 1, 0.5); }
    if (tk(m, 'pour', low ? 0.1 : 0.05)) wfx.drops(V(o.p.x + rnd(-5, 5), o.p.y - AH * S * rnd(0.3, 0.9), o.p.z + rnd(-3, 3)), low ? 3 : 6, 5, 0.4, { dir: DN });
    if (t < T4) film(ctx, m, 'rise', V(W.x + f.x * 26 + sl.x * 16 * sd, g + 6, W.z + f.z * 26 + sl.z * 16 * sd), V(W.x, g + 12 * r1 + 4, W.z), 72, 0, 0.05 * sd); else film(ctx, m, 'over', at(16, 4, -12 * sd), V(lerp(W.x, hang.x, 0.5), g + 22, lerp(W.z, hang.z, 0.5)), 74, 0, -0.04 * sd); return false;
  }
  const P = floorAt(ctx, at(24));
  if (t < T6) {                               // and he brings it down
    const u = seg(t, T5, T6), w = u * u; o.p.set(lerp(hang.x, P.x, ease(u)), lerp(hang.y, P.y + AH * S * 0.75, w), lerp(hang.z, P.z, ease(u))); o.q.setFromAxisAngle(V(sl.x, 0, sl.z), -0.6 * Math.sin(Math.PI * u)); o.hot = 1;
    hfx.chain(0, h, o.p, { size: 1.1, sag: 1 }); a.override = slamDown(ease(u)); if (once('swing')) { ctx.say('swingBig', 1, 0.4); grab(m, a, near(ctx, a, P, 50)); } for (const d of caught(m)) d.override = rocked(0, 1.3);
    film(ctx, m, 'down', at(-12, 9, 14 * sd), at(18, 6), 72, 0, 0.05 * sd); return false;
  }
  if (once('boom')) {
    m.h = V(P.x, P.y + 6, P.z); ctx.awake(); ctx.flash(0.5); ctx.slowmo(0.6, 0.4); ctx.shake(3); crash(ctx, P, 3.2); wfx.geyser(P, 10, 24, 1.2); wfx.crown(P, 30, 10, 1.4, 23); wfx.drops(m.h, 160, 70, 0.6, { dir: UP });
    for (const [r, c, d] of [[60, FOAM, 0.8], [95, TEAL, 1.1], [130, SEA, 1.4]]) mfx.shock(P, r, d, c); ctx.slam(V(P.x, 0, P.z), 15, 2.2, true); ctx.say('slam', 1, 0.35); ctx.say('heavy', 1, 0.45); ctx.say('clank', 1, 0.5); blast(m, a, ctx, P, 28, 90, 44, 2.8);
  }
  frames(ctx, m, 'b', T6, m.h, [F1, F2, F3]);
  const sink = seg(t, T6 + 0.6, T6 + 1.6); o.p.set(P.x, P.y + AH * S * lerp(0.75, -0.3, sink * sink), P.z); o.hot = 1 - sink; if (sink < 1) hfx.chain(0, h, o.p, { size: 1.1, sag: 1, grow: 1 - sink }); else if (once('gone')) { hfx.drop(o); m.o1 = null; a.f.hookOut = false; mfx.shock(G, 24, 0.5, TEAL); ctx.say('bubble', 1, 0.6); }
  a.override = blend(slamDown(1), REST, ease(seg(t, T6 + 1.2, TE - 0.4)));
  if (t < TE - 0.15) { if (t < T6 + 0.7) film(ctx, m, 'boom', at(88, 24, 56 * sd), at(18, 12), 66, 0, 0.03 * sd); else { const u = seg(t, T6 + 0.7, TE); film(ctx, m, 'look', V(G.x + f.x * lerp(8, 6.2, ease(u)) + sl.x * 2.6 * sd, g + lerp(3.8, 3.2, u), G.z + f.z * lerp(8, 6.2, ease(u)) + sl.z * 2.6 * sd), V(A.x, A.y + 3.6, A.z), 52, 0, -0.05 * sd); } } return home(m, a, ctx, once, t, TE);
}

// ================= awakened 1: Chain Storm =================
// Chains come shooting up out of the floor round him, each with a hook on the end, and go for everyone in front of him.
// Whoever they catch gets lifted and slammed into the floor three times, and thrown.
function stepChainstorm(m, a, dt, ctx, once) {
  const { wfx, hfx, awk } = ctx, t = m.t, A = a.pos, f = m.f, sd = m.side || 1, g = ctx.ground(m.a0.x, m.a0.z), at = around(m, m.a0, g), s = side(f), low = awk.low, T0 = 0.45, T1 = 0.95, N = 3, IV = 0.42, T2 = T1 + N * IV, T3 = T2 + 0.45, TE = T3 + 1.4, L = 48, K = low ? 5 : 7;
  A.copy(m.a0); A.y = g; a.yaw = m.yaw; storm(ctx, 1, t < T3 ? 0.6 : 0.3); a.f.hookHot = 1;
  if (once('in')) { ctx.hud(false); ctx.say('clank', 1, 0.7); ctx.say('surge', 0.8, 0.9); }
  const dirs = m.dirs || (m.dirs = Array.from({ length: K }, (_, k) => { const w = m.yaw + (k / (K - 1) - 0.5) * 1.3; return V(Math.sin(w), 0, Math.cos(w)); })), base = (k) => V(A.x + dirs[k].x * 3.5 + s.x * (k - K / 2) * 0.4, g - 0.5, A.z + dirs[k].z * 3.5 + s.z * (k - K / 2) * 0.4);
  const chainTo = (k, p, grow = 1) => { hfx.chain(k, base(k), p, { size: 0.8, sag: -0.5, wave: 0.6, grow }); hfx.hook(k, p, V(p.x - base(k).x, 0, p.z - base(k).z).normalize().add(V(0, -0.8, 0)), 0.6, t * 3 + k, 1); };
  if (t < T0) { a.override = blend(REST, plant(1), ease(seg(t, 0, T0 * 0.7))); for (let k = 0; k < K; k++) wfx.pool(base(k), 2.2, 0.1); film(ctx, m, 'in', at(-6, 3.5, 7 * sd), at(8, 1.5), 62, 0, 0.05 * sd); return false; }
  if (once('out')) { ctx.say('clank', 1, 0.5); ctx.say('splash', 1, 0.6); ctx.shake(1); for (let k = 0; k < K; k++) { wfx.crown(base(k), 2, 3, 0.5, 13); wfx.pool(base(k), 3, TE - T0); } }
  if (t < T1) {                               // the chains reach out
    const u = out(seg(t, T0, T1)); for (let k = 0; k < K; k++) { const d = lerp(4, L * (0.85 + 0.15 * Math.sin(k * 2.1)), u), tip = V(A.x + dirs[k].x * d, g + 2 + 4 * Math.sin(Math.PI * u) + k % 2, A.z + dirs[k].z * d); chainTo(k, tip); }
    a.override = plant(1); if (tk(m, 'sw', 0.2)) ctx.say('swingBig', 0.7, 0.8); film(ctx, m, 'fan', at(L * 0.35, 16, 30 * sd), at(L * 0.45, 2), 66, 0, 0.04 * sd); return false;
  }
  if (once('catch')) { grab(m, a, near(ctx, a, at(L * 0.5), L * 0.5 + 4).filter((d) => { const v = V(d.pos.x - A.x, 0, d.pos.z - A.z), l = v.length(); return l < L + 2 && v.dot(f) > l * 0.68; })); m.tip = dirs.map((d, k) => V(A.x + d.x * L * (0.85 + 0.15 * Math.sin(k * 2.1)), g, A.z + d.z * L * (0.85 + 0.15 * Math.sin(k * 2.1)))); m.from = new Map(caught(m).map((d) => [d, d.pos.clone()])); for (const d of caught(m)) { ctx.hit(d, 3, false, a); smack(ctx, chest(d), f, 1.2); } }
  const L0 = caught(m), who = (k) => L0.length ? L0[k % L0.length] : null;
  if (t < T3) {
    const n = Math.min(N - 1, Math.floor((t - T1) / IV)), u = t < T2 ? c01((t - T1 - n * IV) / IV) : 1, fin = t >= T2, hy = fin ? 16 * ease(seg(t, T2, T3)) : 10 * Math.sin(Math.PI * Math.min(1, u * 1.25)), hit = u * 1.25 >= 1 && !fin;
    for (const d of L0) { const s0 = m.from.get(d); d.pos.set(s0.x, ctx.ground(s0.x, s0.z) + hy, s0.z); d.override = hung(t); }
    for (let k = 0; k < K; k++) { const d = who(k); chainTo(k, d ? inChest(d, base(k), 2.4) : V(m.tip[k].x, m.tip[k].y + hy + 1, m.tip[k].z)); }
    if (hit && once('s' + n)) { for (const d of L0) { ctx.hit(d, 5, false, a); smack(ctx, chest(d, 1), DN, 2.2); crash(ctx, d.pos, 0.9, { ring: n === N - 1 }); } if (!L0.length) crash(ctx, at(L * 0.6), 1.2); ctx.shake(1.2); }
    if (u > 0.05 && u < 0.2 && once('w' + n)) { ctx.say('swingBig', 0.9, 0.6); ctx.say('clank', 0.7, 0.8); }
    a.override = fin ? blend(reel(1), heave(1), ease(seg(t, T2, T3))) : blend(plant(1), reel(1, 0.1), Math.sin(Math.PI * u)); const c = L0[0] ? L0[0].pos : at(L * 0.6);
    if (n === 0 && !fin) film(ctx, m, 'lift', V(c.x + f.x * 12 + s.x * 15 * sd, g + 5, c.z + f.z * 12 + s.z * 15 * sd), V(c.x, g + 5, c.z), 64, 0, 0.05 * sd); else if (!fin) film(ctx, m, 'slam', V(c.x + f.x * 12 - s.x * 13 * sd, g + 3, c.z + f.z * 12 - s.z * 13 * sd), V(c.x, g + 4, c.z), 66, 0, -0.06 * sd); else film(ctx, m, 'hold', at(-10, 6, 9 * sd), V(c.x, g + 9, c.z), 66, 0, 0.04 * sd); return false;
  }
  if (once('throw')) { for (const d of L0) { crash(ctx, d.pos, 1.5); smack(ctx, chest(d), f, 2.8); } m.h = L0[0] ? chest(L0[0], 2) : at(L * 0.6, 3); blast(m, a, ctx, A, 18, 56, 22, 2.6); ctx.slowmo(0.3, 0.45); ctx.say('heavy', 1, 0.6); }
  frames(ctx, m, 'a', T3, m.h, [F1, F2, F0]); a.override = blend(heave(1), REST, ease(seg(t, TE - 0.9, TE - 0.3)));
  if (t < TE - 0.15) film(ctx, m, 'end', at(-12, 7, 10 * sd), at(L * 0.4, 3), 64, 0, -0.04 * sd); return home(m, a, ctx, once, t, TE);
}

// ================= awakened 2: Anchor Fall =================
// He points the hook at the sky. Small anchors start coming down round them first, and then the Old Anchor.
function stepAnchorfall(m, a, dt, ctx, once) {
  const { wfx, hfx, mfx, awk } = ctx, t = m.t, A = a.pos, f = m.f, sd = m.side || 1, g = ctx.ground(m.a0.x, m.a0.z), s = side(f), low = awk.low, T0 = 0.5, T1 = 1.6, T2 = 2.25, TE = T2 + 1.7, S = 3.4;
  if (!m.P) { m.P = spot(m, ctx, 80, 30); const d = Math.hypot(m.P.x - m.a0.x, m.P.z - m.a0.z); if (d < 16) { m.P.copy(m.a0).addScaledVector(f, 16); m.P.y = ctx.ground(m.P.x, m.P.z); } }
  const P = m.P; A.copy(m.a0); A.y = g; a.yaw = m.yaw; storm(ctx, 1, t < T2 + 0.4 ? 0.65 : 0.3); a.f.hookHot = 1;
  if (t < T2) grab(m, a, near(ctx, a, P, 12)); let i = 0; for (const d of caught(m)) { const w = i++ * 2.1, k = 1 - Math.exp(-dt * 6), c = Math.min(3, i) * 1.2; d.pos.x += (P.x + Math.cos(w) * c - d.pos.x) * k; d.pos.z += (P.z + Math.sin(w) * c - d.pos.z) * k; d.pos.y = ctx.ground(d.pos.x, d.pos.z); d.override = rocked(Math.floor(t * 6), 1.2); }
  if (t < T0) { if (once('in')) { ctx.hud(false); ctx.say('rumble', 1, 0.7); wfx.pool(P, 14, TE); } a.override = blend(REST, (Pq) => { Pq.armR.x = -3.1; Pq.armR.b = 0.02; Pq.torso.x = -0.3; Pq.head.x = -0.6; Pq.bob = -0.2; }, ease(seg(t, 0, T0))); film(ctx, m, 'in', at3(A, f, s, -6, 2.5, 4 * sd, g), V(A.x, g + 6, A.z), 58, 0, 0.05 * sd); return false; }
  if (t < T1) {                               // little ones first
    a.override = (Pq) => { Pq.armR.x = -3.1; Pq.armR.b = 0.02; Pq.torso.x = -0.3; Pq.head.x = -0.6; Pq.bob = -0.2; };
    const n = low ? 3 : 5; for (let j = 0; j < n; j++) { const t0 = T0 + j * 0.2, u = seg(t, t0, t0 + 0.45), w = j * 2.4 + 0.7, p = V(P.x + Math.sin(w) * 9, 0, P.z + Math.cos(w) * 9); if (u <= 0 || u >= 1) { if (u >= 1 && once('l' + j)) { const o = m['s' + j]; if (o) { hfx.drop(o); m['s' + j] = null; } crash(ctx, p, 0.7); for (const d of near(ctx, a, p, 5)) ctx.hit(d, 3, false, a); } continue; } const o = m['s' + j] || (m['s' + j] = hfx.anchor(p, 0.9)); o.p.set(p.x, ctx.ground(p.x, p.z) + lerp(40, AH * 0.9 * 0.6, u * u), p.z); o.hot = 0.6; }
    film(ctx, m, 'rain', V(P.x - f.x * 30 + s.x * 22 * sd, g + 10, P.z - f.z * 30 + s.z * 22 * sd), V(P.x, g + 8, P.z), 66, 0, 0.04 * sd); return false;
  }
  if (!m.o1) { m.o1 = hfx.anchor(V(P.x, g + 70, P.z), S); ctx.say('rise', 1, 0.4); ctx.say('surge', 1, 0.6); for (let j = 0; j < 5; j++) if (m['s' + j]) { hfx.drop(m['s' + j]); m['s' + j] = null; } }
  const o = m.o1;
  if (t < T2) { const u = seg(t, T1, T2); o.p.set(P.x, lerp(g + 70, P.y + AH * S * 0.7, u * u), P.z); o.q.setFromAxisAngle(V(s.x, 0, s.z), 0.3 * (1 - u)); o.hot = 1; a.override = blend((Pq) => { Pq.armR.x = -3.1; Pq.armR.b = 0.02; Pq.torso.x = -0.3; Pq.bob = -0.2; }, slamDown(1), ease(u)); if (tk(m, 'dr', 0.05)) wfx.drops(V(o.p.x, o.p.y - AH * S * 0.6, o.p.z), 4, 6, 0.4, { dir: UP }); ctx.shake(0.2 + 0.4 * u); film(ctx, m, 'fall', V(P.x + f.x * 20 + s.x * 26 * sd, g + 4, P.z + f.z * 20 + s.z * 26 * sd), V(P.x, lerp(g + 30, g + 10, u), P.z), 72, 0, -0.05 * sd); return false; }
  if (once('boom')) { m.h = V(P.x, P.y + 4, P.z); crash(ctx, P, 2.8); wfx.geyser(P, 8, 20, 1); wfx.crown(P, 18, 9, 1.1, 21); mfx.shock(P, 75, 0.9, FOAM); mfx.shock(P, 50, 0.8, TEAL); ctx.slowmo(0.35, 0.45); grab(m, a, near(ctx, a, P, 18)); blast(m, a, ctx, P, 22, 60, 46); }
  frames(ctx, m, 'b', T2, m.h, [F1, F2, F3]); const k = seg(t, T2 + 0.5, TE - 0.4); o.p.set(P.x, P.y + AH * S * lerp(0.7, -0.4, k * k), P.z); o.hot = 1 - k; if (k >= 1 && once('gone')) { hfx.drop(o); m.o1 = null; }
  a.override = blend(slamDown(1), REST, ease(seg(t, TE - 0.8, TE - 0.2))); if (t < TE - 0.15) film(ctx, m, 'boom', V(P.x + f.x * 24 + s.x * 33 * sd, P.y + 12, P.z + f.z * 24 + s.z * 33 * sd), V(P.x - f.x * 6, P.y + 9, P.z - f.z * 6), 68, 0, 0.05 * sd); return home(m, a, ctx, once, t, TE);
}
const at3 = (A, f, s, b, y, q, g) => V(A.x + f.x * b + s.x * q, g + y, A.z + f.z * b + s.z * q);

// ================= awakened 3: Maelhook =================
// The sea comes up round him in a whirlpool. He swings the hook round on a long chain, everyone gets dragged round and
// in towards him, and when they get there the hook comes up under them with a column of water behind it.
function stepWhirlpool(m, a, dt, ctx, once) {
  const { wfx, mfx, awk } = ctx, t = m.t, A = a.pos, f = m.f, sd = m.side || 1, g = ctx.ground(m.a0.x, m.a0.z), at = around(m, m.a0, g), low = awk.low, T0 = 0.4, TS = 2.4, TU = TS + 0.35, TE = TU + 1.6, R = 30;
  A.copy(m.a0); A.y = g; a.yaw = m.yaw; storm(ctx, 1, t < TU ? 0.6 : 0.3); a.f.hookHot = 1; a.f.hookOut = t > T0 && t < TS;
  if (t < TS) wfx.whirl(0, V(A.x, g + 0.25, A.z), lerp(6, R, out(seg(t, 0, 0.8))), 1); if (t < TS + 0.5) wfx.flood(V(A.x, g + 0.12, A.z), R + 4, 1 - seg(t, TS, TS + 0.5));
  if (once('in')) { ctx.hud(false); ctx.say('surge', 1, 0.6); grab(m, a, near(ctx, a, A, R)); m.from = new Map(caught(m).map((d) => [d, { r: Math.hypot(d.pos.x - A.x, d.pos.z - A.z), w: Math.atan2(d.pos.x - A.x, d.pos.z - A.z) }])); }
  const L0 = caught(m);
  if (t < T0) { a.override = blend(REST, twirl(0), ease(seg(t, 0, T0))); film(ctx, m, 'in', at(5, 3.6, 3 * sd), at(0, 3.4), 50, 0, 0.04 * sd); return false; }
  if (t < TS) {
    const u = seg(t, T0, TS), w = m.yaw + TAU * 3 * ease(u), r = lerp(6, R * 0.8, out(c01(u * 3))) * lerp(1, 0.3, seg(u, 0.6, 1)), p = V(A.x + Math.sin(w) * r, g + 2.6, A.z + Math.cos(w) * r);
    a.override = twirl(w); line(ctx, a, 0, p, V(Math.cos(w), -0.4, -Math.sin(w)), 1.1, { sag: 0.6, hot: 1 }); trail(ctx, m, p, 0.03); if (tk(m, 'sw', 0.3)) ctx.say('swingBig', 0.9, 0.7);
    if (tk(m, 'sp', low ? 0.08 : 0.04)) wfx.splat(V(p.x, g + 0.5, p.z), 2.4, 0.3, 9);
    for (const d of L0) { const s0 = m.from.get(d), rr = lerp(s0.r, 3.2, ease(u)), ww = s0.w + TAU * 1.6 * ease(u); d.pos.set(A.x + Math.sin(ww) * rr, g + 0.6 + 0.5 * Math.abs(Math.sin(t * 7 + s0.w)), A.z + Math.cos(ww) * rr); d.override = rocked(Math.floor(t * 7), 1.2); if (tk(m, 'h' + s0.w.toFixed(2), 0.45)) { ctx.hit(d, 3, false, a); smack(ctx, chest(d), V(Math.cos(ww), 0, -Math.sin(ww)), 1); } }
    if (u < 0.5) film(ctx, m, 'spin', at(-14, 18, 10 * sd), at(0, 1), 74, 0, 0.06 * sd); else film(ctx, m, 'close', V(A.x + Math.sin(-w * 0.2) * 14, g + 6, A.z + Math.cos(-w * 0.2) * 14), V(A.x, g + 3, A.z), 66, 0, -0.05 * sd); return false;
  }
  if (t < TU) { const u = seg(t, TS, TU); a.override = blend(twirl(0), windup(1), ease(u)); for (const d of L0) { const v = V(d.pos.x - A.x, 0, d.pos.z - A.z).normalize(); d.pos.set(A.x + v.x * 3, g, A.z + v.z * 3); d.override = rocked(2, 1); } film(ctx, m, 'load', at(6, 2, 6 * sd), at(0, 4), 58, 0, 0.05 * sd); return false; }
  if (once('up')) { m.h = V(A.x + f.x * 3, g + 5, A.z + f.z * 3); wfx.geyser(V(A.x, g, A.z), 6, 26, 1.2); wfx.crown(A, 12, 8, 1, 21); mfx.shock(A, 50, 0.8, FOAM); mfx.spin.wave(m.h, UP, 1, 14, 0.5, TEAL, { thick: 0.2 }); for (const d of L0) { smack(ctx, chest(d), UP, 2.8); ctx.hit(d, 20, true, a); fling(a, d, away(A, d.pos), 10, 60, 2.6, ctx); } m.more = []; ctx.slowmo(0.35, 0.4); ctx.say('heavy', 1, 0.6); ctx.say('splash', 1, 0.5); ctx.shake(2); }
  frames(ctx, m, 'a', TU, m.h, [F3, F2, F1]); a.override = blend((P) => { P.armR.x = -3; P.armR.b = 0.02; P.torso.x = -0.4; P.bob = -0.1; }, REST, ease(seg(t, TE - 0.9, TE - 0.3)));
  if (t < TE - 0.15) film(ctx, m, 'end', at(-10, 4, 10 * sd), at(0, 12), 70, 0, -0.04 * sd); return home(m, a, ctx, once, t, TE);
}

// ================= awakened 4: Last Haul =================
// The hook goes out a very long way and catches one of them. He hauls them up into the sky, swings them round over his
// head on the chain, twice, as fast as he can, and brings them down with the Old Anchor following them into the floor.
function stepLasthaul(m, a, dt, ctx, once) {
  const { wfx, hfx, mfx } = ctx, t = m.t, A = a.pos, f = m.f, sd = m.side || 1, g = ctx.ground(m.a0.x, m.a0.z), at = around(m, m.a0, g), s = side(f), T0 = 0.3, TU = 0.75, TW = 2.1, TD = 2.45, TE = TD + 2, S = 3, h = hand(a);
  A.copy(m.a0); A.y = g; storm(ctx, 1, t < TD + 0.5 ? 0.7 : 0.35); a.f.hookHot = 1;
  if (t < T0) { if (once('in')) ctx.hud(false); a.override = blend(REST, windup(1), ease(seg(t, 0, T0))); film(ctx, m, 'in', at(-5, 3.6, 3 * sd), at(8, 3), 56, 0, 0.04 * sd); return false; }
  if (!m.at) {
    a.override = throwOut(1); if (once('out')) { ctx.say('swingBig', 1, 0.6); ctx.say('clank', 1, 0.7); }
    const v = cast(m, a, dt, ctx, 70, 170); if (v === 'miss' || (!v && t > 2)) { m.at = -1; } else if (v) { m.at = t; m.v0 = v; grab(m, a, [v]); m.from = v.pos.clone(); ctx.say('surge', 1, 0.8); }
    film(ctx, m, 'cast', at(-6, 4, 5 * sd), (m.tip || at(10, 3)).clone(), 60, 0, 0.04 * sd); if (m.at !== -1) return false;
  }
  if (m.at === -1) { a.f.hookOut = false; a.override = blend(throwOut(1), REST, ease(seg(t, 0, 0.6))); m.cut = m.cut || t; return home(m, a, ctx, once, t - m.cut + 0.6, 0.9); }
  const k = t - m.at, v0 = m.v0, top = V(A.x, g + 30, A.z);
  if (!v0) { a.f.hookOut = false; m.cut = m.cut || t; return home(m, a, ctx, once, t - m.cut + 0.6, 0.9); }
  if (k < TU - T0) {                          // up into the sky
    const u = ease(c01(k / (TU - T0))); v0.pos.set(lerp(m.from.x, A.x + f.x * 6, u), lerp(m.from.y, top.y, u) + 6 * Math.sin(Math.PI * u), lerp(m.from.z, A.z + f.z * 6, u)); v0.override = hung(t);
    line(ctx, a, 0, inChest(v0, A), DN, 0.6, { sag: 0.1 }); a.override = blend(throwOut(1), heave(1), u); if (tk(m, 'sp', 0.04)) wfx.drops(chest(v0), 3, 8, 0.2); film(ctx, m, 'up', at(-8, 2, 9 * sd), chest(v0), 66, 0, 0.05 * sd); return false;
  }
  const w0 = k - (TU - T0), SW = TW - TU;
  if (w0 < SW) {                               // round and round over his head
    const u = w0 / SW, w = m.yaw + TAU * 2 * ease(u), r = 18 + 4 * Math.sin(Math.PI * u), p = V(A.x + Math.sin(w) * r, g + 14 + 10 * Math.sin(w * 0.5 + 1), A.z + Math.cos(w) * r);
    v0.pos.copy(p); v0.override = hung(t); v0.spinX = -w; line(ctx, a, 0, inChest(v0, A), V(Math.cos(w), -0.3, -Math.sin(w)), 0.6, { sag: 0.4 }); a.override = twirl(w); trail(ctx, m, chest(v0), 0.03); if (tk(m, 'sw', 0.28)) ctx.say('swingBig', 1, 0.6 + 0.05 * (m._sw % 4));
    if (tk(m, 'wv', 0.06)) mfx.spin.wave(chest(v0), V(Math.cos(w), 0, -Math.sin(w)), 0.6, 4, 0.25, FOAM, { thick: 0.16 });
    film(ctx, m, 'spin', at(-11, 3, 15 * sd), V(A.x, g + 12, A.z), 78, 0, 0.06 * sd); return false;
  }
  const P = floorAt(ctx, at(14));
  if (!m.o1) { m.o1 = hfx.anchor(V(P.x, g + 60, P.z), S); m.hi = v0.pos.clone(); ctx.say('swingBig', 1, 0.4); }
  const o = m.o1;
  if (k < TD - T0) {                          // and down, with the Old Anchor after them
    const u = seg(k, SW + TU - T0, TD - T0), w = u * u; v0.pos.set(lerp(m.hi.x, P.x, ease(u)), lerp(m.hi.y, P.y, w), lerp(m.hi.z, P.z, ease(u))); v0.spinX = 0; v0.override = hung(t); line(ctx, a, 0, inChest(v0, A), DN, 0.6, { sag: 0.2 });
    o.p.set(P.x, lerp(g + 60, P.y + AH * S * 0.9, w), P.z); o.hot = 1; a.override = slamDown(ease(u)); film(ctx, m, 'down', V(P.x + s.x * 26 * sd - f.x * 6, g + 5, P.z + s.z * 26 * sd - f.z * 6), V(P.x, g + 8, P.z), 72, 0, -0.05 * sd); return false;
  }
  if (once('boom')) { a.f.hookOut = false; v0.pos.y = P.y; m.h = V(P.x, P.y + 4, P.z); crash(ctx, P, 2.6); wfx.geyser(P, 8, 22, 1.1); wfx.crown(P, 20, 9, 1.1, 21); mfx.shock(P, 80, 1, FOAM); smack(ctx, chest(v0, 1), DN, 3.2); ctx.slowmo(0.4, 0.45); grab(m, a, near(ctx, a, P, 16)); for (const d of caught(m)) { ctx.hit(d, d === v0 ? 30 : 16, true, a); fling(a, d, d === v0 ? f : away(P, d.pos), d === v0 ? 20 : 50, d === v0 ? 30 : 30, 2.8, ctx); } m.more = []; ctx.say('heavy', 1, 0.4); ctx.say('clank', 1, 0.5); }
  const e = k - (TD - T0), E = TE - TD; frames(ctx, m, 'a', m.at + TD - T0, m.h, [F1, F2, F3]); const q = seg(e, 0.5, E - 0.4); o.p.set(P.x, P.y + AH * S * lerp(0.6, -0.4, q * q), P.z); o.hot = 1 - q; if (q >= 1 && once('gone')) { hfx.drop(o); m.o1 = null; }
  a.override = blend(slamDown(1), REST, ease(seg(e, E - 0.9, E - 0.3))); if (e < E - 0.15) film(ctx, m, 'end', V(P.x + f.x * 22 + s.x * 30 * sd, g + 10, P.z + f.z * 22 + s.z * 30 * sd), V(P.x, g + 6, P.z), 66, 0, 0.04 * sd); return home(m, a, ctx, once, e, E);
}
export const HOOK_AWAKE_STEP = { deephaul: stepDeephaul, chainstorm: stepChainstorm, anchorfall: stepAnchorfall, whirlpool: stepWhirlpool, lasthaul: stepLasthaul };
