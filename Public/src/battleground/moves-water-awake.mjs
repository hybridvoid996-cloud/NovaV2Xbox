// Water Spirit awakened. Floodgate (the awakening): the arena floods and the Deep One, a giant made of sea, stands up
// behind him (sea-spirit.mjs). After that all four of his moves have it in them.
// Works like moves.mjs: each step function returns true when the move is over. Film shots, except Tidal Wave and Abyss
// Cannon: those you aim yourself, with the mouse or A and D (ctx.aim).
import { c01, ease, out, lerp, seg, V, TAU, fling, rocked } from './move-util.mjs?v=3';
import { film, blend, REST, rnd, UP, punch, palm, fistSky, sink, curl } from './garoku-kit.mjs?v=1';
import { tk, can, chest, side, around, hand, handL, near, inLine, spot, away, grab, caught } from './rift-kit.mjs?v=3';
import { SEA, AQUA, FOAM, WHITE, SW, home, frames, smack, crash, melt, gather, ring, draw, lift, hammer, surf, drift, jolt, jolts, veer } from './water-kit.mjs?v=4';

// everyone it has hold of gets hit and thrown
const blast = (m, a, ctx, from, dmg, push, up, down = 2.5) => { for (const d of caught(m)) { ctx.hit(d, dmg, true, a); fling(a, d, away(from, d.pos), push, up, down, ctx); } m.more = []; };
const floorAt = (ctx, p) => { const q = p.clone(); q.y = ctx.ground(q.x, q.z); return q; };

const turning = (m, a, ctx, dt, rate) => { const to = m.at ? m.at.yaw : ctx.aim ? ctx.aim(m, dt) : null; if (to !== null) m.yaw = veer(m.yaw, to, dt * (m.at ? 9 : rate)); a.yaw = m.yaw; m.f.set(Math.sin(m.yaw), 0, Math.cos(m.yaw)); };
// walls of the arena: how far you can go from A along f before you hit them
const WALL = 566, room = (A, f, most) => { const b = A.x * f.x + A.z * f.z, c = A.x * A.x + A.z * A.z - WALL * WALL; return Math.min(most, Math.max(20, -b + Math.sqrt(Math.max(0, b * b - c)))); };

// ================= awakening: Floodgate =================
// One drop falls off his finger. Where it lands the sea comes up through the floor, until the whole arena is under it.
// He goes up on a spout, two hands as big as houses come out of the water either side of him, and then the rest of it.
// It opens its eyes. It roars. It brings both fists down, and turns back into water and pours into him.
// All that time the water pulls: anyone standing in it gets hurt and dragged towards the middle, slowly at first, then
// faster than they can walk, and from T4 the whirlpool has them. The middle is right where the fists come down.
function undertow(m, a, dt, ctx, MID, lvl, r, t0, t1, t2) {
  const { wfx } = ctx, t = m.t, k = seg(t, t0, t1), low = ctx.awk.low, R = lerp(8, 52, ease(k)), hurt = tk(m, 'ut', 0.5); if (!m.ut0) { m.ut0 = true; ctx.say('surge', 1, 0.5); }
  wfx.whirl(1, V(MID.x, lvl + 0.35, MID.z), R, Math.min(1, k * 5)); const n = []; let i = 0;
  for (const d of ctx.others) {
    if (d === a || d.ko > 0 || d.locked) continue; const dx = MID.x - d.pos.x, dz = MID.z - d.pos.z, D = Math.hypot(dx, dz) || 1; if (Math.hypot(d.pos.x - m.a0.x, d.pos.z - m.a0.z) > r || d.pos.y > lvl + 3.5) continue;
    if (t > t1 && D < 50) { n.push(d); continue; } if (hurt) { ctx.hit(d, 3, false, a); wfx.crown(V(d.pos.x, lvl, d.pos.z), 3, 2.4, 0.45, 11); }
    if (!d.remote && D > 3) { const v = lerp(7, 28, k) * dt; d.pos.x += (dx - dz * 0.5) / D * v; d.pos.z += (dz + dx * 0.5) / D * v; ctx.collide(d.pos); }      // everybody's own game moves them, so they can fight it
  }
  if (n.length) { grab(m, a, n); jolt(ctx, m, V(MID.x, lvl + 2, MID.z), 0.8); }
  for (const d of caught(m)) {
    const sp = Math.hypot(d.pos.x - MID.x, d.pos.z - MID.z), w = Math.atan2(d.pos.x - MID.x, d.pos.z - MID.z) + dt * (1.1 + 14 / (sp + 5)), q = sp + (4 + i * 1.5 - sp) * (1 - Math.exp(-dt * 0.8)), Y = lvl - 0.9 + 0.12 * Math.min(20, q) * 0.4 + 0.5 * Math.sin(t * 3 + i);
    d.pos.x = MID.x + Math.sin(w) * q; d.pos.z = MID.z + Math.cos(w) * q; d.pos.y += (Y - d.pos.y) * (1 - Math.exp(-dt * 6)); d.yaw = w + 1.6; d.override = i % 2 ? drift(t + i) : rocked(Math.floor(t * 4 + i), 1); i++;
    if (hurt) { ctx.hit(d, 3, false, a); wfx.crown(V(d.pos.x, lvl, d.pos.z), 3.4, 3, 0.45, 11); wfx.drops(chest(d, 2), low ? 3 : 7, 14, 0.2); }
  }
  if (hurt && i) { ctx.say('splash', 0.7, rnd(0.8, 1)); ctx.shake(0.35); }
  if (tk(m, 'us', low ? 0.12 : 0.05)) { const w = rnd(0, TAU), p = V(MID.x + Math.sin(w) * R * 0.95, lvl + 1, MID.z + Math.cos(w) * R * 0.95); wfx.drops(p, 4, 30, 0.3, { to: V(MID.x, lvl + 1, MID.z), r: 2 }); if (m._us % 4 === 0) wfx.mist(p, 5, 0.9); }
}
function stepFloodgate(m, a, dt, ctx, once) {
  const { fx, mfx, awk, brt, wfx, spirit } = ctx, t = m.t, A = a.pos, sd = m.side || 1, g = m.g, at = around(m, m.a0, g), low = awk.low, f = m.f, G = V(m.a0.x, g, m.a0.z);
  const T1 = 1.35, T2 = 3, T3 = 4.35, T4 = 6.1, T5 = 7.5, T6 = 8.2, T7 = 9.7, TE = 11.2, UPY = 9, S = 7.2, BACK = -24;
  A.copy(m.a0); a.yaw = m.yaw; a.spinX = 0; a.grounded = false; a.f.waterHot = t > T1 ? 1 : 0; m.aura = t < T1 ? 1.2 : t < T6 ? 2.4 : 1.6;
  const high = ease(seg(t, T2 - 0.5, T2 + 0.6)) * (1 - ease(seg(t, T7 - 0.1, T7 + 0.75))); A.y = g + UPY * high;
  const wet = seg(t, T1, T2) * (1 - seg(t, T7 - 0.3, TE - 0.5)), lvl = (m.lv ??= Math.max(g, ...Array.from({ length: 16 }, (_, i) => ctx.ground(m.a0.x + Math.sin(i * 0.785) * (i < 8 ? 16 : 34), m.a0.z + Math.cos(i * 0.785) * (i < 8 ? 16 : 34))))) + 0.25 + 1.1 * seg(t, T1 + 0.3, T3) * (1 - seg(t, T7 - 0.2, TE - 0.5)); ctx.sea(seg(t, 0.3, T1) * (1 - seg(t, TE - 1, TE))); ctx.dim(0.8 * seg(t, 0, 1) * (1 - 0.55 * seg(t, T6, T7)) * (1 - seg(t, TE - 1, TE)));
  if (t > T1 + 0.05) { const r = lerp(3, 130, ease(seg(t, T1, T2 + 0.4))); wfx.flood(V(G.x, lvl, G.z), r, wet); wfx.rain(wet); }
  if (high > 0.03) { wfx.jet(0, V(G.x, g - 1, G.z), V(G.x, A.y + 0.4, G.z), 2.5 + 0.4 * Math.sin(t * 17), 1); if (tk(m, 'sp', 0.14)) wfx.crown(V(G.x, lvl, G.z), 6, 2.2, 0.45, 15); }
  if (once('in')) { ctx.hud(false); ctx.say('surge', 0.5, 0.6); for (const d of near(ctx, a, A, 16)) fling(a, d, away(A, d.pos), 34, 14, 1.4, ctx); }
  if (t > T1 + 0.4 && t < T6 - 0.02) undertow(m, a, dt, ctx, floorAt(ctx, at(26)), lvl, lerp(3, 130, ease(seg(t, T1, T2 + 0.4))), T1 + 0.4, T4 - 0.3, T6); jolts(ctx, m);
  if (t < T1) {                               // one drop
    const u = seg(t, 0, T1), pose = (P) => { P.torso.x = -0.06; P.head.x = 0.28 * (1 - seg(u, 0.6, 0.8)); P.armR.x = -1.35; P.armR.z = -0.12; P.armR.b = 0.12; P.armL.x = 0.1; P.armL.z = 0.2; P.armL.b = 0.2; P.legL.x = -0.12; P.legR.x = 0.12; }; a.override = blend(REST, pose, ease(c01(u * 2.2))); const h = hand(a).add(V(0, -0.5, 0)), k = seg(t, 0.78, T1);
    if (u > 0.3 && k <= 0) { if (!m.o1) { m.o1 = wfx.orb(h, 0.05, false, 0.4); ctx.say('drop', 0.6, 1.3); } m.o1.p.copy(h); m.o1.r = 0.42 * ease(seg(u, 0.3, 0.55)); } if (k > 0 && m.o1) { if (once('let')) m.y0 = h.clone(); m.o1.p.set(m.y0.x, lerp(m.y0.y, g, k * k), m.y0.z); m.hx = m.y0; }
    if (t < 0.78) film(ctx, m, 'face', at(lerp(5.4, 4.2, ease(u)), 3.9, 1.5 * sd), at(0.6, 3.9), lerp(46, 36, u), 0, 0.03 * sd); else film(ctx, m, 'drop', at(6.2, 0.9, 2.6 * sd), at(1.6, 1.6), 46, 0, -0.04 * sd); return false;
  }
  if (t < T2) {                               // the sea comes up
    const u = seg(t, T1, T2), p = floorAt(ctx, m.hx || at(2.4)); if (once('land')) { wfx.drop(m.o1, 0.02); m.o1 = null; ctx.say('drop', 1, 0.8); ctx.say('surge', 1, 0.55); wfx.crown(p, 4, 4, 0.6, 13); for (let i = 0; i < 3; i++) { wfx.crown(p, 9 + 8 * i, 5 - i, 0.8 + 0.2 * i, 21 + i * 6); mfx.shock(p, 22 + 26 * i, 0.7 + 0.2 * i, i % 2 ? AQUA : FOAM); } ctx.shake(0.8); }
    a.override = blend((P) => { P.armR.x = -1.35; P.armR.b = 0.12; P.head.x = 0.1; }, lift(1, 0.5), ease(u)); ctx.shake(0.15 + 0.3 * u); ring(ctx, m, 'a', T1 + 0.45, G, 20, 10, 1.7, 26, 0.09); ring(ctx, m, 'b', T1 + 0.9, G, 36, 12, 2.2, 36, 0.06); if (tk(m, 'sg', 0.5)) ctx.say('surge', 0.9, 0.6 + 0.1 * (m._sg % 3));
    if (t < T1 + 0.55) film(ctx, m, 'ripple', at(17, 5, 9 * sd), at(0, 2.6), 60, 0, 0.05 * sd); else film(ctx, m, 'flood', at(lerp(34, 46, u), lerp(8, 20, ease(u)), 24 * sd), at(0, lerp(4, 10, u)), 66, 0, -0.05 * sd); return false;
  }
  const M = V(G.x + f.x * BACK, lvl, G.z + f.z * BACK), sl = side(f);
  if (t < T3) {                               // two hands
    const u = seg(t, T2, T3); a.override = blend(lift(1, 0.5), lift(1, 1.35), ease(u)); ctx.shake(0.25 + 0.2 * u); wfx.whirl(0, V(M.x, lvl + 0.2, M.z), 0.1 + 30 * ease(c01(u * 1.6)));
    for (const i of [0, 1]) { const q = i ? 1 : -1, w = seg(t, T2 + 0.1 + i * 0.32, T2 + 0.62 + i * 0.32), base = V(G.x + sl.x * 21 * q + f.x * -6, lvl - 14, G.z + sl.z * 21 * q + f.z * -6), dn = ease(seg(t, T2 + 0.72 + i * 0.28, T2 + 0.95 + i * 0.28)); if (w <= 0) continue; const tip = V(base.x - sl.x * 7 * q * dn + f.x * 9 * dn, lvl + lerp(-12, 27, out(w)) - 25.5 * dn, base.z - sl.z * 7 * q * dn + f.z * 9 * dn), el = V(base.x - f.x * 13 * dn, base.y + 17 * dn, base.z - f.z * 13 * dn); spirit.arm(i, el, tip, 5.6, { fist: false, roll: i ? Math.PI : 0 });
      if (once('h' + i)) { const p = V(base.x, lvl, base.z); wfx.crown(p, 13, 13, 0.8, 19); wfx.drops(p, 46, 46, 0.5); wfx.geyser(p, 4, 40, 0.8); ctx.say('splash', 1, 0.5); ctx.shake(1); } if (dn >= 1 && once('s' + i)) { const p = V(tip.x, lvl, tip.z); wfx.crown(p, 17, 8, 0.8, 23); wfx.splat(V(p.x, p.y + 4, p.z), 15, 0.35, 14); mfx.shock(p, 50, 0.7, FOAM); ctx.say('slam', 1, 0.55); ctx.say('splash', 1, 0.55); ctx.shake(1.8); ctx.hitstop(0.04); } }
    film(ctx, m, 'hands', at(lerp(37, 30, u), 6, -7 * sd), at(0, 11), 76, 0, 0.04 * sd); return false;
  }
  const up = ease(seg(t, T3, T4 - 0.35)), roar = seg(t, T5 - 0.45, T5 - 0.15), y = lerp(-44, 3, up), sp = { jaw: 0.08, nod: 0.42 * (1 - seg(t, T4 - 0.2, T4 + 0.4)), eyes: seg(t, T4, T4 + 0.25), hot: 0, lean: 0.08, L: { x: 0.35, z: 0.5, b: 1 }, R: { x: 0.35, z: 0.5, b: 1 } };
  const M2 = V(M.x, lvl + y - 3, M.z);
  if (t < T4) {                               // and the rest of it
    const u = seg(t, T3, T4); if (once('rise')) { ctx.say('roar', 0.8, 0.45); ctx.say('surge', 1, 0.45); ctx.say('slam', 1, 0.35); } wfx.whirl(0, V(M.x, lvl + 0.2, M.z), 30 + 6 * u); spirit.hold(a, M2, m.yaw, S, sp); a.override = lift(1, 1.35); ctx.shake(0.4 + 0.5 * (1 - u)); if (tk(m, 'cr', 0.22)) { wfx.crown(V(M.x, lvl, M.z), 25, 11, 0.7, 25); wfx.drops(V(M.x + rnd(-16, 16), lvl + 8 + 22 * u, M.z + rnd(-8, 8)), low ? 10 : 24, 26, 0.6); ctx.say('splash', 0.8, rnd(0.45, 0.6)); } if (tk(m, 'gy', 0.3)) { const w = rnd(0, TAU); wfx.geyser(V(M.x + Math.sin(w) * 27, lvl, M.z + Math.cos(w) * 27), 2.4, 34, 0.9); }
    if (u < 0.55) film(ctx, m, 'rise1', at(24, 8, 19 * sd), V(lerp(A.x, M.x, 0.7), lvl + lerp(10, 22, u / 0.55), lerp(A.z, M.z, 0.7)), 74, 0, 0.05 * sd); else film(ctx, m, 'rise2', at(lerp(36, 41, u), 6, 21 * sd), V(M.x, lvl + 21, M.z), 70, 0, -0.04 * sd); return false;
  }
  if (t < T6 - 0.35) {                        // it opens its eyes, and roars
    const u = seg(t, T4, T5 - 0.45); sp.nod = lerp(0.3, -0.12, ease(u)) - 0.25 * roar; sp.jaw = 0.08 + 0.92 * roar + 0.06 * roar * Math.sin(t * 50); sp.hot = 0.25 * u + 0.75 * roar; const wide = ease(seg(t, T5 - 0.5, T5 - 0.1)); sp.lean = 0.08 - 0.28 * wide; sp.L = sp.R = { x: 0.35 + 1.1 * wide, z: 0.5 + 0.7 * wide, b: 1 - 0.3 * wide, fist: wide > 0.5 }; spirit.hold(a, M2, m.yaw, S, sp); a.override = blend(lift(1, 1.35), fistSky(1), wide);
    if (once('eyes')) { ctx.say('heavy', 1, 0.7); ctx.say('drop', 1, 0.5); } if (t > T5 - 0.45 && once('breath')) ctx.say('charge', 1, 0.4);
    const head = V(M2.x + f.x * 5, M2.y + 4.8 * S, M2.z + f.z * 5);
    if (t > T5 - 0.2) { if (once('roar')) { ctx.awake(); ctx.say('roar', 1, 0.6); ctx.say('roar', 1, 0.42); ctx.say('slam', 1, 0.5); ctx.shake(2.2); ctx.flash(0.3); m.h = spirit.mouth(); for (let i = 0; i < 3; i++) mfx.spin.wave(m.h, f, 3, 46 + 22 * i, 0.9, [FOAM, AQUA, SEA][i], { wait: i * 0.14, thick: 0.14 }); wfx.drops(m.h, 120, 70, 0.6, { dir: f, wide: 0.7 }); } frames(ctx, m, 'r', T5 - 0.2, m.h, [1, 0, 2]); ctx.shake(0.6); if (tk(m, 'rw', 0.12)) { mfx.spin.wave(m.h, f, 3, 60, 0.6, m._rw % 2 ? AQUA : FOAM, { thick: 0.1 }); } for (let i = 0; i < 3; i++) { const w = m.yaw + (i - 1) * 1.5, r = 12 + 62 * seg(t, T5 - 0.2, T6), D = V(Math.sin(w), 0, Math.cos(w)); wfx.wave(i, V(G.x + D.x * r, lvl - 0.5, G.z + D.z * r), w, 16 + r * 0.35, 9, 0.5, 1 - seg(t, T6 - 0.8, T6 - 0.4)); } }
    if (t < T5 - 0.2) film(ctx, m, 'eye', V(head.x + f.x * lerp(21, 16, u) + sl.x * 8 * sd, head.y - 3, head.z + f.z * lerp(21, 16, u) + sl.z * 8 * sd), V(head.x, head.y + 1, head.z), lerp(58, 50, u), 0, 0.07 * sd); else film(ctx, m, 'roar', at(19, 8.6, -4 * sd), V(M.x, lvl + 27, M.z), 80, 0, -0.05 * sd); return false;
  }
  const D0 = at(26), P = floorAt(ctx, D0);
  if (t < T6) {                               // both fists up
    const u = seg(t, T6 - 0.35, T6); sp.jaw = 0.7; sp.hot = 1; sp.nod = 0.1; sp.lean = lerp(-0.3, 0.55, u * u); const w = u < 0.45 ? lerp(1.45, 3, ease(u / 0.45)) : lerp(3, 1.15, ((u - 0.45) / 0.55) ** 2); sp.L = sp.R = { x: w, z: 0.1, b: 0.3, fist: true }; spirit.hold(a, M2, m.yaw, S, sp); a.override = blend(fistSky(1), hammer(1), u * u); if (once('swing')) { ctx.say('swingBig', 1, 0.4); ctx.say('dash', 1, 0.4); grab(m, a, near(ctx, a, P, 50)); } film(ctx, m, 'fists', at(58, 8, 24 * sd), at(2, 19), 72, 0, 0.06 * sd); return false;
  }
  if (once('boom')) { m.h = V(P.x, lvl + 6, P.z); ctx.flash(0.5); ctx.slowmo(0.6, 0.4); ctx.shake(3); crash(ctx, P, 3.4); wfx.crown(P, 46, 22, 1.3, 31); wfx.crown(P, 26, 34, 1.1, 21); wfx.splat(m.h, 40, 0.5, 17); wfx.mist(m.h, 22, 1.8, 8); wfx.drops(m.h, 180, 90, 0.8, { dur: 1.8 }); brt.pillar(P, 8, 220, 1.3, SEA); awk.column(P, 6, 200, 1, FOAM); for (const [r, c, d] of [[60, FOAM, 0.8], [95, AQUA, 1.1], [130, SEA, 1.4]]) mfx.shock(P, r, d, c); ctx.slam(V(P.x, 0, P.z), 15, 2.2, true); awk.rocks(P, low ? 10 : 22, 40, 1); ctx.say('slam', 1, 0.35); ctx.say('heavy', 1, 0.45); ctx.say('surge', 1, 0.4); blast(m, a, ctx, P, 28, 90, 44, 2.8); }
  frames(ctx, m, 'b', T6, m.h, [1, 0, 2]);
  if (t < T7) {                               // and lets go
    const u = seg(t, T6, T7), q = seg(t, T6 + 0.55, T7 - 0.05); sp.jaw = 0.5 * (1 - u); sp.hot = 1 - u; sp.lean = 0.55 - 0.3 * u; sp.nod = 0.15; sp.gone = q; sp.L = sp.R = { x: 1.15, z: 0.1, b: 0.3, fist: true }; if (q < 1) spirit.hold(a, M2, m.yaw, S, sp); if (q > 0 && tk(m, 'ga', 0.05)) { const c = V(A.x, A.y + 3, A.z); wfx.drops(c, low ? 8 : 16, 60, 0.4, { to: c, r: 26 }); } a.override = blend(hammer(1), lift(1, 0.2), ease(u));
    if (t < T6 + 0.6) film(ctx, m, 'boom', at(98, 26, 62 * sd), at(8, 16), 66, 0, 0.03 * sd); else film(ctx, m, 'pour', at(lerp(17, 12, u), UPY + 1, 8 * sd), V(A.x, A.y + 4.5, A.z), 60, 0, -0.06 * sd); return false;
  }
  a.override = blend(lift(1, 0.2), REST, ease(seg(t, T7 + 0.3, TE - 0.3))); if (t > T7 + 0.75 && once('feet')) { a.grounded = true; wfx.crown(G, 6, 4, 0.6, 15); wfx.drops(G, 22, 18, 0.24); mfx.shock(G, 24, 0.5, AQUA); ctx.say('land', 1, 0.7); ctx.say('splash', 0.9, 0.8); ctx.shake(0.5); }
  if (t < TE - 0.15) { const u = seg(t, T7, TE); film(ctx, m, 'look', V(G.x + f.x * lerp(11.5, 7.6, ease(u)) + sl.x * 3.4 * sd, lvl + lerp(3.4, 2.7, u), G.z + f.z * lerp(11.5, 7.6, ease(u)) + sl.z * 3.4 * sd), V(A.x, A.y + 3.4, A.z), 52, 0, -0.05 * sd); } return home(m, a, ctx, once, t, TE);
}

// ================= awakened 1: Titan Fists =================
// The Deep One stands up behind him and throws what he throws: five punches, each one a house, then both fists at once.
function stepTwinfists(m, a, dt, ctx, once) {
  const { wfx, spirit, mfx, brt, awk } = ctx, t = m.t, A = a.pos, f = m.f, sd = m.side || 1, g = ctx.ground(m.a0.x, m.a0.z), T0 = 0.65, IV = 0.27, N = 5, T1 = T0 + IV * N, T2 = T1 + 0.62, TE = T2 + 1.7, S = 4.4;
  if (!m.P) { m.P = spot(m, ctx, 60, 24); const d = Math.hypot(m.P.x - m.a0.x, m.P.z - m.a0.z); if (d < 15) { m.P.copy(m.a0).addScaledVector(f, 15); m.P.y = ctx.ground(m.P.x, m.P.z); } m.dist = Math.max(15, d); }
  const P = m.P, at = around(m, m.a0, g), s = side(f), M = at(-12), low = awk.low; M.y = g - 2; A.copy(m.a0); A.y = g; ctx.sea(1); ctx.dim(t < T2 + 0.5 ? 0.6 : 0.3); a.f.waterHot = 1; wfx.rain(t < TE - 0.6 ? 0.8 : 0);
  const n = Math.min(N - 1, Math.max(0, Math.floor((t - T0) / IV))), q = n % 2 ? -1 : 1, u = c01((t - T0 - n * IV) / IV), hit = t > T0 && t < T1 ? Math.sin(Math.PI * Math.min(1, u * 1.1 + 0.1)) : 0, sh = (k) => V(M.x + s.x * 7.4 * k + f.x * 2, M.y + 3.1 * S, M.z + s.z * 7.4 * k + f.z * 2);
  const gone = seg(t, T2 + 0.45, T2 + 1.1), rise = ease(seg(t, 0.05, T0)), sp = { arms: false, jaw: t < T0 ? 0.2 : 0.75, hot: 0.4 + 0.6 * seg(t, T1, T2), nod: 0.15, twist: t > T0 && t < T1 ? -0.42 * q * hit : 0, lean: t < T1 ? 0.12 : t < T2 ? -0.25 : 0.4, gone }; if (gone < 1) spirit.hold(a, V(M.x, M.y - 30 * (1 - rise), M.z), m.yaw, S, sp);
  if (t < T0) { if (once('in')) { ctx.hud(false); ctx.say('roar', 0.8, 0.6); ctx.say('surge', 1, 0.7); wfx.crown(V(M.x, g, M.z), 15, 10, 0.8, 21); wfx.geyser(M, 5, 40, 0.8); wfx.pool(M, 20, 4); } ctx.shake(0.4); a.override = blend(REST, draw(1), ease(seg(t, 0, 0.3))); film(ctx, m, 'in', at(16, 1.8, 7.5 * sd), at(-5, 4 + 9 * rise), 72, 0, 0.07 * sd); return false; }
  if (t < T2) grab(m, a, near(ctx, a, P, 13)); let i = 0; for (const d of caught(m)) { const w = i++ * 2.1, k = 1 - Math.exp(-dt * 12), c = Math.min(4, i * 1.2) - 1.2, lift0 = t > T1 ? 5 * ease(seg(t, T1, T2 - 0.15)) : 0.6; d.pos.x += (P.x + Math.cos(w) * c - d.pos.x) * k; d.pos.z += (P.z + Math.sin(w) * c - d.pos.z) * k; d.pos.y += (P.y + lift0 - d.pos.y) * k; d.override = rocked(n, 1.5); }
  const arm = (k, to) => { const b = sh(k), d = to.clone().sub(b), L = d.length(); d.divideScalar(L || 1); spirit.arm(k > 0 ? 0 : 1, b, to, S * 0.98, { fist: true, gone }); if (gone < 0.5) wfx.jet(k > 0 ? 0 : 1, b, b.clone().addScaledVector(d, Math.max(0.5, L - 3.2 * S)), 2.3 - 2 * gone); };
  if (t < T1) {                               // left, right, left, right
    const tgt = V(P.x, P.y + 4.4, P.z).addScaledVector(f, -2), guard = (k) => V(M.x + s.x * 9 * k + f.x * 17, M.y + 3.1 * S + 2, M.z + s.z * 9 * k + f.z * 17), e = u < 0.3 ? out(u / 0.3) : 1 - ease(seg(u, 0.45, 1)); arm(q, guard(q).lerp(tgt, e)); arm(-q, guard(-q)); a.override = q > 0 ? blend(draw(0.8), punch(1.1), out(c01(u * 3.4))) : (Pz) => { const k = out(c01(u * 3.4)); Pz.bob = -0.6; Pz.torso.x = 0.35 * k; Pz.torso.y = -0.95 * k; Pz.head.y = 0.8 * k; Pz.armL.x = -1.52 * k; Pz.armL.pz = 0.65 * k; Pz.armR.x = 0.8 * k; Pz.armR.z = -0.65; Pz.armR.b = 0.9; Pz.legL.x = -0.9; Pz.legL.b = 0.7; Pz.legR.x = 0.9; };
    if (n !== m.n) { m.n = n; m.got = false; ctx.say('swingBig', 0.9, 0.6); } if (u > 0.28 && !m.got) { m.got = true; const c = V(P.x, P.y + 3, P.z); for (const d of caught(m)) ctx.hit(d, 5, false, a); smack(ctx, c, f, 2.8); wfx.splat(c, 11, 0.26, 13); wfx.crown(P, 11, 6, 0.5, 19); mfx.spin.wave(c, f, 1, 15, 0.35, n % 2 ? AQUA : FOAM, { thick: 0.18 }); ctx.slam(V(P.x, 0, P.z), 5, 0.7); ctx.shake(1.3); ctx.say('slam', 1, 0.8 + 0.05 * n); if (n === 0) m.h0 = c; }
    if (m.h0) frames(ctx, m, 'a', T0 + IV * 0.28, m.h0, [0, 2]);
    const c = P.clone(); if (n < 2) film(ctx, m, 'p1', V(c.x + f.x * 15 + s.x * 13 * sd, c.y + 3, c.z + f.z * 15 + s.z * 13 * sd), V(c.x - f.x * 6, c.y + 7, c.z - f.z * 6), 72, 0, 0.08 * sd); else if (n < 4) film(ctx, m, 'p2', V(c.x - f.x * 4 - s.x * 25 * sd, c.y + 6, c.z - f.z * 4 - s.z * 25 * sd), V(c.x - f.x * 8, c.y + 7, c.z - f.z * 8), 68, 0, -0.07 * sd); else film(ctx, m, 'p3', V(c.x + f.x * 20 + s.x * 5 * sd, c.y + 8, c.z + f.z * 20 + s.z * 5 * sd), V(c.x - f.x * 8, c.y + 8, c.z - f.z * 8), 72, 0, 0.12 * sd); return false;
  }
  if (t < T2) {                               // both
    const w = seg(t, T1, T2), upK = ease(seg(w, 0, 0.6)), dn = seg(w, 0.74, 1) ** 2, hi = (k) => V(P.x + s.x * 3.4 * k - f.x * 8 * (1 - dn), P.y + lerp(lerp(8, 33, upK), 2.6, dn), P.z + s.z * 3.4 * k - f.z * 8 * (1 - dn)); for (const k of [1, -1]) arm(k, hi(k)); a.override = blend(blend(draw(1), hammer(0), ease(c01(w * 2))), hammer(1), dn); ctx.shake(0.3 + 0.4 * w); gather(ctx, m, V(P.x, P.y + 30, P.z), 18, 7); if (once('up')) { ctx.say('charge', 1, 0.5); ctx.say('surge', 1, 0.7); } if (w > 0.72 && once('dn')) ctx.say('swingBig', 1, 0.45); film(ctx, m, 'both', V(P.x + f.x * 21 + s.x * 17 * sd, P.y + 2, P.z + f.z * 21 + s.z * 17 * sd), V(P.x - f.x * 6, P.y + lerp(8, 16, upK) - 6 * dn, P.z - f.z * 6), 78, 0, -0.08 * sd); return false;
  }
  if (once('boom')) { crash(ctx, P, 2.8); wfx.geyser(P, 5, 55, 1.2); brt.pillar(P, 5, 150, 1, AQUA); ctx.slowmo(0.35, 0.45); grab(m, a, near(ctx, a, P, 18)); blast(m, a, ctx, P, 22, 60, 46); mfx.shock(P, 75, 0.9, AQUA); } frames(ctx, m, 'b', T2, V(P.x, P.y + 4, P.z), [1, 0, 2]); if (t < T2 + 1.1) for (const k of [1, -1]) arm(k, V(P.x + s.x * 3.4 * k, P.y + 2.6, P.z + s.z * 3.4 * k));
  a.override = blend(hammer(1), REST, ease(seg(t, TE - 0.8, TE - 0.2))); if (t < TE - 0.15) film(ctx, m, 'boom', V(P.x + f.x * 24 + s.x * 33 * sd, P.y + 12, P.z + f.z * 24 + s.z * 33 * sd), V(P.x - f.x * 6, P.y + 9, P.z - f.z * 6), 68, 0, 0.05 * sd); return home(m, a, ctx, once, t, TE);
}

// ================= awakened 2: Tidal Wave =================
// The sea stands up under him, higher than the roofs, and he rides it. You steer: the wave goes where you look (mouse, or
// A and D), the camera stays yours. It takes everybody it touches along, flattens what's in the way, and breaks on top of
// them at the end, or on the arena wall if you get there first.
function stepTidalwave(m, a, dt, ctx, once) {
  const { wfx, mfx, awk, brt } = ctx, t = m.t, A = a.pos, f = m.f, low = awk.low, T0 = 0.6, T1 = m.hitWall || 4.3, T2 = T1 + 0.36, TE = T2 + 1.5, W = 27, H = 22, SP = 50;
  ctx.sea(1); ctx.dim(t < T2 + 0.6 ? 0.85 : 0.3); wfx.rain(t < TE - 0.6 ? 1 : 0); a.f.waterHot = 1; if (!m.P) { m.P = m.a0.clone().addScaledVector(f, -2); m.P.y = ctx.ground(m.P.x, m.P.z); m.gy = m.P.y; }
  if (t < T1) turning(m, a, ctx, dt, 2.5); const P = m.P, s = side(f), up = H * ease(seg(t, 0.05, T0)), j = Math.sin(t * 5); jolts(ctx, m);
  const off = (d, q = 0, y = 0) => { const p = V(P.x + f.x * d + s.x * q, 0, P.z + f.z * d + s.z * q); p.y = ctx.ground(p.x, p.z) + y; return p; };
  if (t < T1) {
    const v = SP * ease(seg(t, T0 * 0.5, T0 + 0.35)), u = seg(t, T0, T1);
    if (m.at) { const k = 1 - Math.exp(-dt * 11); P.x += (m.at.x - f.x * 1.5 - P.x) * k; P.z += (m.at.z - f.z * 1.5 - P.z) * k; } else { P.x += f.x * v * dt; P.z += f.z * v * dt; a.vel.set(f.x * v, 0, f.z * v); }
    const R = Math.hypot(P.x, P.z); if (R > WALL - 12) { P.x *= (WALL - 12) / R; P.z *= (WALL - 12) / R; if (t > T0 + 0.5 && !m.hitWall && (P.x * f.x + P.z * f.z) / R > 0.35) m.hitWall = t; }
    m.gy += (ctx.ground(P.x, P.z) - m.gy) * (1 - Math.exp(-dt * 8)); P.y = m.gy;
    if (once('in')) { ctx.say('surge', 1, 0.55); ctx.say('charge', 1, 0.6); ctx.say('roar', 0.6, 0.6); wfx.pool(m.a0, 20, 2); wfx.crown(m.a0, 20, 12, 0.8, 23); wfx.mist(m.a0, 12, 1, 5); ctx.shake(1); }
    if (t > T0 && once('go')) { ctx.say('roar', 0.8, 0.8); ctx.say('slam', 1, 0.6); mfx.shock(off(8), 50, 0.6, FOAM); ctx.shake(1.2); }
    wfx.wave(0, P, m.yaw, lerp(8, W, ease(seg(t, 0, T0))), 0.3 + up, 0.2 + 0.42 * u + 0.05 * j); if (t > T0) { wfx.wave(1, off(-13), m.yaw, W * 0.86, H * 0.6, 0.35, 0.95); wfx.wave(2, off(7), m.yaw, W * 0.66, H * 0.27, 0.75, 0.95); }
    A.set(P.x + f.x * 1.5, P.y + up * 0.94 + 0.5 * j, P.z + f.z * 1.5); a.grounded = false; a.override = t < T0 ? blend(lift(1, 0.8), surf(0), ease(seg(t, 0.2, T0))) : surf(j); ctx.shake(0.3 + 0.15 * u);
    // whoever is in front of it goes with it
    if (t > T0 * 0.6) { const L = ctx.others.filter((d) => { if (!can(d, a) || Math.abs(d.pos.y - P.y) > 16) return false; const x = d.pos.x - P.x, z = d.pos.z - P.z, al = x * f.x + z * f.z; return al > -9 && al < 11 && Math.abs(x * s.x + z * s.z) < W - 2; }); if (L.length) { grab(m, a, L); for (const d of L) { ctx.hit(d, 5, false, a); const c = chest(d); smack(ctx, c, f, 2.6); wfx.splat(c, 13, 0.3, 14); wfx.mist(c, 7, 0.7, 3); jolt(ctx, m, c, 1.6); } } }
    const C = caught(m); C.forEach((d, i) => { const w = t * 5 + i * 1.9, q = C.length > 1 ? ((i % 3) - 1) * 6 : 0, to = V(P.x + f.x * 12 + s.x * q, P.y + 17 + 3.6 * Math.sin(w), P.z + f.z * 12 + s.z * q); d.pos.lerp(to, 1 - Math.exp(-dt * 12)); d.spinX = -t * 5; d.override = rocked(Math.floor(t * 7), 1.4); });
    if (tk(m, 'h', 0.34)) C.forEach((d) => { ctx.hit(d, 2, false, a); smack(ctx, chest(d), f, 1.5); if (m._h % 3 === 0) jolt(ctx, m, chest(d), 1, [1]); });
    if (t > T0) {
      if (tk(m, 'c', 0.15)) { const q = off(8); wfx.pool(q, 17, 1.5); ctx.fx.cracks(q, 1.4); for (const k of [-1, 1]) { const e = off(2, W * 0.82 * k); wfx.crown(e, 10, 10, 0.6, 13); wfx.mist(V(e.x, e.y + 5, e.z), 7, 0.7, 1, V(s.x * k * 12, 6, s.z * k * 12)); } ctx.say('surge', 0.7, rnd(0.6, 0.75)); if (ctx.sweep) ctx.sweep([off(9), off(9, -15), off(9, 15)], 9, m.yaw); }
      if (tk(m, 'd', low ? 0.1 : 0.04)) { const p = off(3, rnd(-20, 20), H * 0.98); wfx.drops(p, 9, 30, 0.42, { dir: f }); if (m._d % 3 === 0) wfx.mist(p, 4.5, 0.6, 1, V(-f.x * 14, 5, -f.z * 14)); } if (tk(m, 'm', low ? 0.16 : 0.08)) wfx.mist(off(10, rnd(-18, 18), 2), 6, 0.7, 1, V(f.x * 22, 4, f.z * 22));
    }
    return false;
  }
  const E = m.E || (m.E = off(11));
  if (t < T2) {                               // and over it goes
    const w = seg(t, T1, T2); wfx.wave(0, off(8 * w), m.yaw, W, H * (1 - 0.25 * w), 0.65 + 0.35 * w); A.set(P.x + f.x * (2 + 6 * w), P.y + H * 0.94 + 6 * Math.sin(Math.PI * 0.5 * w), P.z + f.z * (2 + 6 * w)); a.vel.set(0, 0, 0); a.override = blend(surf(0), hammer(0), ease(w)); for (const v of caught(m)) { v.pos.lerp(V(E.x, E.y + 1, E.z), 1 - Math.exp(-dt * 9)); v.spinX = 0; v.override = rocked(0, 1.5); } if (once('over')) { ctx.say('swingBig', 1, 0.45); ctx.say('dash', 1, 0.4); } return false;
  }
  if (once('boom')) { crash(ctx, E, 3.4); wfx.crown(E, 42, 20, 1.2, 29); wfx.crown(E, 24, 32, 1.1, 19); wfx.mist(V(E.x, E.y + 8, E.z), 16, 1.6, 8); wfx.drops(V(E.x, E.y + 8, E.z), 150, 70, 0.6, { dir: f.clone().add(V(0, 0.6, 0)), wide: 0.9 }); brt.pillar(E, 6, 180, 1.1, SEA); mfx.shock(E, 100, 1.1, AQUA); mfx.shock(E, 64, 0.8, FOAM); ctx.slowmo(0.35, 0.45); ctx.shake(2.8); if (ctx.sweep) ctx.sweep([E], 24, m.yaw); grab(m, a, near(ctx, a, E, 28)); for (const v of caught(m)) { ctx.hit(v, 26, true, a); fling(a, v, f, 88, 40, 2.7, ctx); } m.more = []; } frames(ctx, m, 'a', T2, V(E.x, E.y + 6, E.z), [1, 0, 2]); ring(ctx, m, 'r', T2 + 0.1, E, 24, 9, 2.6, 38, 0.05);
  const v = seg(t, T2, TE - 0.6), q = m.Q || (m.Q = off(-9)); if (once('mk')) m.s = A.clone(); A.set(lerp(m.s.x, q.x, ease(v)), lerp(m.s.y, q.y, v * v), lerp(m.s.z, q.z, ease(v))); ctx.collide(A); a.spinX = v < 1 ? -TAU * ease(v) : 0; a.override = v < 1 ? curl(0.9) : blend(sink(0.9), REST, ease(seg(t, TE - 0.6, TE - 0.15))); if (v >= 1 && once('feet')) { a.grounded = true; crash(ctx, A, 0.6, { geyser: false }); }
  return home(m, a, ctx, once, t, TE);
}

// ================= awakened 3: Maelstrom =================
// The floor turns into a whirlpool and everyone near goes round and down. There's something at the bottom of it.
function stepMaelstrom(m, a, dt, ctx, once) {
  const { wfx, mfx, awk, brt, spirit } = ctx, t = m.t, A = a.pos, f = m.f, sd = m.side || 1, T0 = 0.5, T1 = 2.35, T2 = 2.75, T3 = 3.25, TE = 5, R = 34, HS = 10; if (!m.P) m.P = spot(m, ctx, 70, 28);
  const P = m.P;
  if (!m.lv) { m.lv = P.y; for (let i = 0; i < 16; i++) m.lv = Math.max(m.lv, ctx.ground(P.x + Math.sin(i * 0.785) * (i < 8 ? 7 : 16), P.z + Math.cos(i * 0.785) * (i < 8 ? 7 : 16))); }
  const o = around(m, P, P.y), at = around(m, m.a0, ctx.ground(m.a0.x, m.a0.z)), low = awk.low; A.copy(m.a0); A.y = ctx.ground(A.x, A.z); ctx.sea(1); ctx.dim(t < T3 ? 0.65 : 0.35); a.f.waterHot = 1; wfx.rain(t < TE - 0.7 ? 1 : 0);
  if (t < T0) { const u = seg(t, 0, T0); if (once('in')) { ctx.hud(false); ctx.say('surge', 1, 0.7); ctx.say('charge', 1, 0.7); } a.override = blend(REST, hammer(1), ease(u)); gather(ctx, m, chest(a, 2), 9, 7); if (u > 0.8 && once('touch')) { wfx.crown(V(A.x, A.y, A.z), 8, 4, 0.5, 17); ctx.shake(0.8); ctx.say('splash', 1, 0.7); } film(ctx, m, 'in', at(6.5, 1.3, 4.6 * sd), at(0, 2.4), 60, 0, 0.1 * sd); return false; }
  a.override = blend(hammer(1), lift(1, t > T2 ? 1.2 : 0.2), ease(seg(t, T0, T0 + 0.4))); const spin = t < T3 ? 1 : 1 - seg(t, T3, T3 + 0.5);
  if (spin > 0) wfx.whirl(0, V(P.x, m.lv + 0.3, P.z), Math.max(0.1, R * out(seg(t, T0, T0 + 0.7))), spin);
  if (t < T2) {
    const u = seg(t, T0, T1), z = seg(t, T1, T2); if (once('open')) { wfx.crown(P, R, 8, 0.9, 31); mfx.shock(P, 80, 0.9, AQUA); ctx.say('surge', 1, 0.5); ctx.shake(1.2); } grab(m, a, near(ctx, a, P, R + 8)); let i = 0;
    for (const d of caught(m)) { if (d.mw === undefined || d.mm !== m) { d.mm = m; d.mw = Math.atan2(d.pos.x - P.x, d.pos.z - P.z); d.mr = Math.hypot(d.pos.x - P.x, d.pos.z - P.z); } d.mw += dt * (2.6 + 5 * u); d.mr += (lerp(20, 3 + i, u) - d.mr) * (1 - Math.exp(-dt * 3)); i++; d.pos.set(P.x + Math.sin(d.mw) * d.mr, P.y + 0.6 + 0.12 * d.mr + 0.4 * Math.sin(t * 8 + i), P.z + Math.cos(d.mw) * d.mr); d.override = rocked(Math.floor(t * 8 + i), 1.3); }
    if (tk(m, 'h', 0.2)) for (const d of caught(m)) { ctx.hit(d, 2, false, a); smack(ctx, chest(d, 2), UP, 0.9); } if (tk(m, 'd', low ? 0.1 : 0.05)) { const w = rnd(0, TAU); wfx.drops(V(P.x + Math.sin(w) * R * 0.9, P.y + 6, P.z + Math.cos(w) * R * 0.9), 6, 22, 0.4); } ring(ctx, m, 'g', T0 + 0.4, P, R + 2, 12, 2, 30, 0.14); ctx.shake(0.3 + 0.3 * u);
    if (z > 0) { if (once('eyes')) { ctx.say('roar', 0.9, 0.5); ctx.say('drop', 1, 0.5); } spirit.hold(a, V(P.x, P.y + lerp(-17, -9, ease(z)), P.z), m.yaw + Math.PI, HS, { only: 'head', nod: -1.25, jaw: 0.95, hot: 0.8, eyes: z }); }
    if (t < T0 + 0.85) film(ctx, m, 'open', at(-13, 8, 8 * sd), V(P.x, P.y, P.z), 72, 0, 0.06 * sd); else if (t < T1) { const w = m.yaw + 1.2 * sd + t * 0.35 * sd; film(ctx, m, 'round', V(P.x + Math.sin(w) * 34, P.y + lerp(21, 27, u), P.z + Math.cos(w) * 34), V(P.x, P.y + 1, P.z), 62, 0, -0.07 * sd); } else film(ctx, m, 'under', V(P.x + f.x * 5, P.y + 33, P.z + f.z * 5), V(P.x, P.y, P.z), lerp(66, 58, z), 0, 0.16 * sd); return false;
  }
  const up = seg(t, T2, T3), ht = lerp(-9, 23, out(up)), bite = up > 0.42;
  if (t < T3) {                               // it comes up
    if (once('up')) { ctx.say('roar', 1, 0.55); ctx.say('splash', 1, 0.45); ctx.say('slam', 1, 0.5); wfx.crown(P, 24, 24, 1, 23); wfx.drops(P, 120, 70, 0.6); ctx.shake(2); } spirit.hold(a, V(P.x, P.y + ht, P.z), m.yaw + Math.PI, HS, { only: 'head', nod: -1.25, jaw: bite ? lerp(0.95, 0.02, ease(seg(up, 0.42, 0.56))) : 0.95, hot: 1 }); wfx.jet(0, V(P.x, P.y - 2, P.z), V(P.x, P.y + ht - 3, P.z), 4); const c = V(P.x, P.y + ht + HS * 1.5, P.z); for (const d of caught(m)) { d.pos.lerp(V(c.x, c.y - 1.5, c.z), 1 - Math.exp(-dt * 22)); d.override = rocked(1, 1.4); if (bite) d.f.root.visible = false; }
    if (bite && up > 0.54 && once('bite')) { m.h = c.clone(); for (const d of caught(m)) ctx.hit(d, 8, true, a); wfx.splat(c, 26, 0.4, 16); mfx.spin.wave(c, UP, 4, 40, 0.6, FOAM, { thick: 0.16 }); ctx.say('heavy', 1, 0.5); ctx.say('slam', 1, 0.6); ctx.shake(2); } if (m.h) frames(ctx, m, 'a', T2 + 0.54 * (T3 - T2), m.h, [1, 0, 2]); film(ctx, m, 'rise', o(-38, 17, 30 * sd), V(P.x, P.y + lerp(10, 25, up), P.z), 72, 0, 0.08 * sd); return false;
  }
  const C = V(P.x, P.y + 36, P.z); if (once('boom')) { for (const d of caught(m)) { d.f.root.visible = true; d.pos.copy(C); } wfx.splat(C, 34, 0.5, 17); wfx.drops(C, 180, 66, 0.65, { dur: 1.6 }); wfx.geyser(P, 8, 95, 1.6); brt.pillar(P, 7, 220, 1.2, AQUA); for (let i = 0; i < 3; i++) mfx.spin.wave(C, i ? V(0.6 * (i - 1.5), 1, 0.5) : UP, 4, 44 + 14 * i, 0.9, [FOAM, AQUA, SEA][i], { wait: i * 0.07, thick: 0.14 }); brt.spark(C, 14, 0.3, SW); crash(ctx, P, 2.6, { geyser: false }); ctx.slowmo(0.4, 0.45); blast(m, a, ctx, P, 24, 54, 30, 2.8); }
  const k = seg(t, T3, T3 + 0.5); if (k < 1) spirit.hold(a, V(P.x, P.y + ht, P.z), m.yaw + Math.PI, HS, { only: 'head', nod: -1.25, jaw: 0.3 + 0.6 * k, hot: 1, gone: k }); if (t < TE - 0.15) film(ctx, m, 'boom', o(-58, 14, 36 * sd), V(P.x, P.y + 24, P.z), 70, 0, -0.04 * sd); a.override = blend(lift(1, 1.2), REST, ease(seg(t, TE - 0.8, TE - 0.2))); return home(m, a, ctx, once, t, TE);
}

// ================= awakened 4: Abyss Cannon =================
// It comes up behind him with its mouth already filling. One breath, and it lets go: a river as wide as a street that
// comes out of its mouth, hits the floor in front of him and runs all the way to the arena wall. You aim it the whole time
// (mouse, or A and D), it and the river swing round with you, and whoever it touches gets swept along with it.
function stepAbyss(m, a, dt, ctx, once) {
  const { wfx, spirit, mfx, awk, brt } = ctx, t = m.t, A = a.pos, f = m.f, sd = m.side || 1, T0 = 0.42, T1 = 0.95, T2 = 1.1, T3 = 4.3, TE = 6, S = 6, W = 13, low = awk.low;
  if (t < T3) turning(m, a, ctx, dt, t < T2 ? 6 : 1.9); jolts(ctx, m);
  const g = ctx.ground(m.a0.x, m.a0.z), at = around(m, m.a0, g), s = side(f), L = room(m.a0, f, 330); A.copy(m.a0); A.y = g; ctx.sea(1); ctx.dim(t < T3 ? 0.9 : 0.35); a.f.waterHot = 1; wfx.rain(t < TE - 0.8 ? 1 : 0);
  const M = at(-17), rise = ease(seg(t, 0, T0)), gone = seg(t, T3 + 0.45, T3 + 1.15), ch = seg(t, 0.15, T1), fire = t >= T2 && t < T3, sh = fire ? Math.sin(t * 47) * 0.02 : 0;
  const sp = { jaw: t < T1 ? lerp(0.2, 0.85, ch) : t < T2 ? 0.4 : 1, hot: t < T2 ? ch : 1 - seg(t, T3, T3 + 0.5), nod: lerp(0, 0.42, rise) + sh, lean: lerp(0, 0.34, rise) - 0.16 * seg(t, T1, T2) + (fire ? 0.14 : 0) + sh, L: { x: 0.9, z: 0.7, b: 0.9 }, R: { x: 0.9, z: 0.7, b: 0.9 }, gone }; if (gone < 1) { spirit.hold(a, V(M.x, g - 3 - 38 * (1 - rise), M.z), m.yaw, S, sp); m.mouth = spirit.mouth(m.mouth || V()); } const Q = m.mouth, H = V(A.x + f.x * 2.6, g + 3.3, A.z + f.z * 2.6);
  // from over its shoulder, so you can see what you're pointing at
  const aimCam = (k, join) => film(ctx, m, k, at(-9, 31, -27 * sd), at(58, 2, 5 * sd), 72, join, 0);
  if (t < T2) {
    if (once('in')) { ctx.say('roar', 0.9, 0.6); ctx.say('surge', 1, 0.7); ctx.say('charge', 1, 0.6); wfx.crown(V(M.x, g, M.z), 22, 13, 0.8, 25); wfx.geyser(M, 7, 48, 0.8); wfx.pool(M, 26, 6); wfx.mist(V(M.x, g + 4, M.z), 13, 1, 5); m.o1 = wfx.orb(Q, 0.5, false, 0.35); m.o2 = wfx.orb(H, 0.2, false, 0.5); }
    m.o1.p.copy(Q).addScaledVector(f, 3); m.o2.p.copy(H); const z = seg(t, T1, T2); m.o1.r = lerp(lerp(0.8, 6.4, ease(ch)), 2, z) + 0.2 * Math.sin(t * 34); m.o2.r = lerp(0.2, 1, ease(ch)); if (t < T1) { gather(ctx, m, m.o1.p, 34, 12, 0.03); if (t > 0.5 && tk(m, 'gy', 0.12)) { wfx.geyser(at(rnd(-8, 34), 0, rnd(14, 30) * sd * (m._gy % 3 ? 1 : 0.8)), 1.8, 34, 0.7); } if (tk(m, 'rk', 0.1)) awk.rocks(V(A.x + rnd(-12, 12), g, A.z + rnd(-12, 12)), 2, 8, 0.4); } else if (once('hush')) ctx.say('drop', 1, 0.6);
    ctx.shake(0.3 + 0.8 * ch); a.override = blend(blend(REST, draw(1), ease(seg(t, 0, 0.25))), palm(0.6), ease(seg(t, T0, T1))); if (t < 0.5) film(ctx, m, 'in', at(22, 3, 13 * sd), at(-8, 6 + 15 * rise), 74, 0, -0.06 * sd); else aimCam('aim', 0); return false;
  }
  const C = at(27, 0); C.y = ctx.ground(C.x, C.z) + 4; const k = out(seg(t, T2, T2 + 0.4)), off = seg(t, T3 - 0.05, T3 + 0.35), from = V(Q.x + f.x * 3, Q.y, Q.z + f.z * 3), far = 27 + (L - 27) * k, end = floorAt(ctx, at(far)), tip = V(end.x, end.y + 5, end.z);
  if (once('fire')) { wfx.drop(m.o1, 0.05); wfx.drop(m.o2, 0.05); m.o1 = m.o2 = null; ctx.say('roar', 1, 0.6); ctx.say('slam', 1, 0.4); ctx.say('surge', 1, 0.4); ctx.say('dash', 1, 0.35); ctx.flash(0.4); ctx.shake(3.4); ctx.hitstop(0.06); wfx.splat(from, 30, 0.4, 17); wfx.splat(H, 9, 0.3, 12); wfx.crown(C, 30, 20, 0.9, 25); wfx.mist(C, 14, 1, 6); mfx.spin.wave(from, f, 3, 40, 0.6, FOAM, { thick: 0.16 }); mfx.shock(m.a0, 80, 0.8, AQUA); mfx.shock(C, 60, 0.6, FOAM); ctx.fx.cracks(m.a0, 2); m.hp = from.clone(); }
  if (off < 1) { const al = 1 - off, r = (6.6 + 0.6 * Math.sin(t * 41)) * (1 - 0.6 * off); wfx.jet(0, from, C, r, al); wfx.jet(1, from, C, r * 0.62, al); wfx.jet(2, H, C, 2.2 * (1 - 0.6 * off), al); const b = V(C.x - f.x * 5, C.y, C.z - f.z * 5); wfx.jet(3, b, tip, r * 1.65, al); wfx.jet(4, b, tip, r * 1.05, al); }
  frames(ctx, m, 'a', T2, m.hp, [1, 0, 2]); a.override = t < T3 ? (Pz) => { palm(1.15)(Pz); Pz.torso.x += sh * 3; } : blend(palm(1.15), REST, ease(seg(t, TE - 1, TE - 0.2)));
  if (t < T3) {
    ctx.shake(1); const N = inLine(ctx, a, A, f, far + 4, W); if (N.length) { grab(m, a, N); for (const d of N) { const c = chest(d); ctx.hit(d, 6, false, a); smack(ctx, c, f, 2.8); wfx.splat(c, 15, 0.32, 15); wfx.mist(c, 8, 0.8, 3); jolt(ctx, m, c, 2); } }
    const G = caught(m); G.forEach((d, i) => { const x = d.pos.x - A.x, z = d.pos.z - A.z, al = Math.min(L - 22, Math.max(24, Math.hypot(x, z)) + 34 * dt), q = G.length > 1 ? ((i % 3) - 1) * 5 : 0, e = 1 - Math.exp(-dt * 10), tx = A.x + f.x * al + s.x * q, tz = A.z + f.z * al + s.z * q; d.pos.x += (tx - d.pos.x) * e; d.pos.z += (tz - d.pos.z) * e; d.pos.y += (ctx.ground(d.pos.x, d.pos.z) + 6 + 1.8 * Math.sin(t * 9 + i) - d.pos.y) * (1 - Math.exp(-dt * 8)); d.spinX = -t * 6; d.override = rocked(Math.floor(t * 12 + i), 1.5); });
    if (tk(m, 'h', 0.26)) for (const d of G) { ctx.hit(d, 3, false, a); smack(ctx, chest(d), f, 1.8); if (m._h % 5 === 0) jolt(ctx, m, chest(d), 1.2, [1]); }
    if (tk(m, 'fl', low ? 0.14 : 0.06)) { const p = floorAt(ctx, at(rnd(26, far * 0.95), 0, rnd(-10, 10))); wfx.crown(p, 9, 9, 0.5, 13); ctx.fx.cracks(p, 1.3); awk.rocks(p, 3, 24, 0.6); wfx.drops(p, 8, 40, 0.45); } if (tk(m, 'ms', low ? 0.12 : 0.06)) { const q = m._ms % 2 ? 1 : -1, d = rnd(24, Math.min(150, far)); wfx.mist(at(d, 4, 10 * q), 8, 0.7, 1, V(f.x * 26 + s.x * 14 * q, 5, f.z * 26 + s.z * 14 * q)); }
    if (tk(m, 'cc', 0.18)) { wfx.crown(V(C.x, C.y - 4, C.z), 18, 12, 0.5, 19); wfx.mist(C, 9, 0.6, 2); wfx.crown(end, 16, 16, 0.6, 17); if (ctx.sweep) { const l = []; for (let d = 24; d < far; d += 15) l.push(at(d)); ctx.sweep(l, 10, m.yaw); } }
    if (tk(m, 'rg', 0.1)) mfx.spin.wave(at(30 + (m._rg % 6) * 22, 5), f, 6, 15, 0.32, m._rg % 2 ? AQUA : FOAM, { thick: 0.2 }); if (tk(m, 'su', 0.35)) { ctx.say('surge', 1, 0.6); ctx.say('splash', 0.8, 0.5); } if (tk(m, 'sl', 0.8)) ctx.say('slam', 0.7, 0.5); aimCam('aim', 0); return false;
  }
  const B = m.B || (m.B = (() => { const l = caught(m); return l.length ? floorAt(ctx, l.reduce((v, d) => v.add(d.pos), V()).divideScalar(l.length)) : floorAt(ctx, at(Math.min(95, L - 10))); })());
  if (once('boom')) { crash(ctx, B, 3.4); wfx.crown(B, 46, 26, 1.3, 31); wfx.geyser(B, 9, 130, 1.8); wfx.mist(V(B.x, B.y + 8, B.z), 20, 1.8, 9); brt.pillar(B, 9, 260, 1.4, SEA); awk.column(B, 6, 220, 1.1, FOAM); wfx.drops(V(B.x, B.y + 8, B.z), 180, 95, 0.8, { dur: 1.9 }); for (const [r, c, d] of [[70, FOAM, 0.8], [110, AQUA, 1.1], [150, SEA, 1.4]]) mfx.shock(B, r, d, c); ctx.slam(V(B.x, 0, B.z), 16, 2.4, true); ctx.slowmo(0.5, 0.4); ctx.shake(3.4); ctx.say('slam', 1, 0.34); for (const d of caught(m)) d.spinX = 0; blast(m, a, ctx, at(Math.max(0, Math.hypot(B.x - A.x, B.z - A.z) - 30)), 34, 80, 60, 3); } frames(ctx, m, 'b', T3, V(B.x, B.y + 8, B.z), [1, 0, 2]); ring(ctx, m, 'r', T3 + 0.15, B, 30, 12, 3.4, 46, 0.05);
  if (t < TE - 0.15) { const D = Math.hypot(B.x - A.x, B.z - A.z); if (t < T3 + 1) film(ctx, m, 'boom', V(B.x - f.x * Math.min(70, D * 0.8) + s.x * 74 * sd, B.y + 30, B.z - f.z * Math.min(70, D * 0.8) + s.z * 74 * sd), V(B.x, B.y + 24, B.z), 66, 0, 0.04 * sd); else film(ctx, m, 'end', at(-11, 4.6, 4.4 * sd), at(6, 5), 60, 0, -0.05 * sd); } return home(m, a, ctx, once, t, TE);
}

export const WATER_AWAKE_STEP = { floodgate: stepFloodgate, twinfists: stepTwinfists, tidalwave: stepTidalwave, maelstrom: stepMaelstrom, abyss: stepAbyss };
