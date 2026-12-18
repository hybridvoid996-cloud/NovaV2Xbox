// Wildstone awakened. Overgrow (the awakening): the arena turns into a forest and Old Grove, a giant of rock with trees
// growing on it, climbs up out of the ground behind him (stone-giant.mjs). After that all four of his moves have it in them.
// Works like moves.mjs: each step function returns true when the move is over. All of these are film shots.
import { c01, ease, out, lerp, seg, V, TAU, fling, rocked } from './move-util.mjs?v=3';
import { film, blend, REST, rnd, UP, punch, fistSky } from './garoku-kit.mjs?v=1';
import { tk, chest, side, around, near, spot, away, grab, caught } from './rift-kit.mjs?v=3';
import { LEAFY, PALE, MOSS, home, frames, smack, crash, burst, gather, ring, lower, face, floorAt, stomp, earth, heave, hurl, clap, yank, stuck } from './stone-kit.mjs?v=4';

const DN = V(0, -1, 0);
// everyone it has hold of gets hit and thrown
const blast = (m, a, ctx, from, dmg, push, up, down = 2.5) => { for (const d of caught(m)) { ctx.hit(d, dmg, true, a); fling(a, d, away(from, d.pos), push, up, down, ctx); } m.more = []; };
const spin = (o, t, k = 3) => face(o, t * k, Math.sin(t * k * 0.7) * 0.6);

// ================= awakening: Overgrow =================
// He goes down on one knee and puts his hand on the floor. It splits, and the whole arena turns into a forest around him.
// Two hands made of rock come up out of the ground either side of him, and then the rest of it: Old Grove, a hill with a
// face, trees growing out of its shoulders. It opens its eyes. It roars. It brings both fists down, and then it breaks
// apart and all that rock pours into him.
function stepOvergrow(m, a, dt, ctx, once) {
  const { mfx, awk, sfs, giant } = ctx, t = m.t, A = a.pos, sd = m.side || 1, g = m.g, at = around(m, m.a0, g), low = awk.low, f = m.f, sl = side(f), G = V(m.a0.x, g, m.a0.z);
  const T1 = 1.35, T2 = 2.95, T3 = 4.35, T4 = 6.1, T5 = 7.5, T6 = 8.2, T7 = 9.7, TE = 11.2, S = 7.2, BACK = -24;
  A.copy(m.a0); A.y = g; a.yaw = m.yaw; a.spinX = 0; a.grounded = true; a.f.stoneHot = t > T1 ? 1 : 0.5; m.aura = t < T1 ? 1.2 : t < T6 ? 2.4 : 1.6;
  ctx.forest(seg(t, 0.3, T1) * (1 - seg(t, TE - 1, TE))); ctx.dim(0.8 * seg(t, 0, 1) * (1 - 0.55 * seg(t, T6, T7)) * (1 - seg(t, TE - 1, TE)));
  if (once('in')) { ctx.hud(false); ctx.say('rumble', 0.6, 0.7); for (const d of near(ctx, a, A, 16)) fling(a, d, away(A, d.pos), 34, 14, 1.4, ctx); }
  if (tk(m, 'lf', low ? 0.14 : 0.07) && t < T7) sfs.leaves(V(G.x + rnd(-14, 14), g + 0.4, G.z + rnd(-14, 14)), 1, 3, 0.6, { dir: UP, g: -0.06, dur: 2.4 });
  if (t < T1) {                               // one hand on the floor
    const u = seg(t, 0, T1), k = seg(t, 0.72, T1); a.override = blend(REST, earth(1), ease(c01(u * 1.8)));
    if (t > 0.72 && once('touch')) { const p = floorAt(ctx, at(1.6)); sfs.patch(p, 3, 4); sfs.patch(G, 9, TE - 0.7); sfs.chips(V(p.x, g + 0.4, p.z), 10, 8, 0.2, { dir: UP }); mfx.shock(p, 14, 0.5, LEAFY); ctx.say('crack', 1, 0.7); ctx.say('rumble', 1, 0.6); ctx.shake(0.4); }
    if (t < 0.72) film(ctx, m, 'face', at(lerp(5.2, 4.2, ease(u)), 3.2, 1.6 * sd), at(0.6, 2.6), lerp(46, 38, u), 0, 0.03 * sd); else film(ctx, m, 'hand', at(4.6, 0.9, 3 * sd), at(1.2, 0.8), lerp(46, 52, k), 0, -0.04 * sd); return false;
  }
  if (t < T2) {                               // the forest wakes up
    const u = seg(t, T1, T2); a.override = blend(earth(1), heave(0.8), ease(seg(u, 0.25, 0.8)));
    if (once('wake')) {
      ctx.say('rustle', 1, 0.6); ctx.say('rumble', 1, 0.5); sfs.grove(G, 44, 150, { dur: TE - T1 - 0.6, up: 0.3 }); mfx.shock(G, 40, 0.9, LEAFY);
      const n1 = low ? 4 : 8, n2 = low ? 5 : 10; for (let i = 0; i < n1 + n2; i++) { const R = i < n1 ? rnd(13, 18) : rnd(44, 56), w = (i < n1 ? i / n1 : (i - n1) / n2) * TAU + rnd(-0.2, 0.2); sfs.tree(V(G.x + Math.sin(w) * R, 0, G.z + Math.cos(w) * R), rnd(9, 15), { dur: TE - T1 - 0.8 - R * 0.02, wait: 0.1 + R * 0.012, up: 0.5, down: 0.6 }); }
    }
    ring(ctx, m, 'a', T1 + 0.35, G, 11, 10, 1.1, 6, 0.06); ring(ctx, m, 'b', T1 + 0.85, G, 24, 14, 1.6, 9, 0.045, { lean: 0.3 });
    sfs.coil(0, A, 1.25, 5.6, 0.15, { grow: out(seg(u, 0.1, 0.8)), turns: 3 }); sfs.coil(1, A, 1.55, 4.6, 0.12, { grow: out(seg(u, 0.3, 1)), turns: 2.4, yaw: 2 }); if (tk(m, 'sg', 0.5)) ctx.say('rumble', 0.9, 0.6 + 0.1 * (m._sg % 3)); ctx.shake(0.15 + 0.25 * u);
    if (t < T1 + 0.6) film(ctx, m, 'ripple', at(9, 5, 6 * sd), at(0, 2.6), 62, 0, 0.05 * sd); else film(ctx, m, 'forest', at(lerp(24, 30, u), lerp(8, 19, ease(u)), 18 * sd), at(0, lerp(4, 9, u)), 70, 0, -0.05 * sd); return false;
  }
  const M = at(BACK);
  if (t < T3) {                               // two hands
    const u = seg(t, T2, T3); a.override = heave(1, 0.3 * ease(u)); ctx.shake(0.25 + 0.2 * u);
    for (const i of [0, 1]) { const q = i ? 1 : -1, w = seg(t, T2 + 0.1 + i * 0.32, T2 + 0.62 + i * 0.32), base = V(G.x + sl.x * 21 * q + f.x * -6, g - 14, G.z + sl.z * 21 * q + f.z * -6), dn = ease(seg(t, T2 + 0.72 + i * 0.28, T2 + 0.95 + i * 0.28)); if (w <= 0) continue; const tip = V(base.x - sl.x * 7 * q * dn + f.x * 9 * dn, g + lerp(-12, 27, out(w)) - 25.5 * dn, base.z - sl.z * 7 * q * dn + f.z * 9 * dn), el = V(base.x - f.x * 13 * dn, base.y + 17 * dn, base.z - f.z * 13 * dn); giant.arm(i, el, tip, 5.6, { fist: false, roll: i ? Math.PI : 0 });
      if (once('h' + i)) { const p = V(base.x, g, base.z); crash(ctx, p, 1.6, { ring: false }); sfs.ring(p, 9, 10, 1.6, 7, { lean: 0.7, dur: 1.6 }); sfs.chips(V(p.x, g + 4, p.z), 40, 30, 0.6, { dir: UP }); ctx.say('rumble', 1, 0.5); } if (dn >= 1 && once('s' + i)) { const p = floorAt(ctx, tip); crash(ctx, p, 2.2); sfs.leaves(V(p.x, p.y + 4, p.z), 30, 20, 0.7); ctx.say('slam', 1, 0.55); ctx.shake(1.8); ctx.hitstop(0.04); } }
    film(ctx, m, 'hands', at(lerp(33, 28, u), 11, -7 * sd), at(0, 11), 76, 0, 0.04 * sd); return false;
  }
  const up = ease(seg(t, T3, T4 - 0.35)), roar = seg(t, T5 - 0.45, T5 - 0.15), y = lerp(-44, 0, up), sp = { jaw: 0.06, nod: 0.42 * (1 - seg(t, T4 - 0.2, T4 + 0.4)), eyes: seg(t, T4, T4 + 0.25), hot: 0, lean: 0.08, L: { x: 0.35, z: 0.5, b: 1 }, R: { x: 0.35, z: 0.5, b: 1 } }, M2 = V(M.x, g + y - 2, M.z);
  if (t < T4) {                               // and the rest of it
    const u = seg(t, T3, T4); if (once('rise')) { ctx.say('roar', 0.8, 0.4); ctx.say('rumble', 1, 0.4); ctx.say('slam', 1, 0.35); } giant.hold(a, M2, m.yaw, S, sp); a.override = heave(1, 0.3); ctx.shake(0.4 + 0.5 * (1 - u));
    if (tk(m, 'cr', 0.3)) { sfs.ring(V(M.x, g, M.z), 22, low ? 8 : 14, 2, 8, { lean: 0.6, dur: 1.2 }); ctx.say('crack', 0.8, rnd(0.45, 0.6)); } if (tk(m, 'fa', 0.12)) sfs.chips(V(M.x + rnd(-16, 16), g + 8 + 24 * u, M.z + rnd(-8, 8)), low ? 6 : 14, 14, 0.7, { dir: DN, wide: 0.4 });
    if (u < 0.55) film(ctx, m, 'rise1', at(27, 17, 20 * sd), V(lerp(A.x, M.x, 0.7), g + lerp(12, 22, u / 0.55), lerp(A.z, M.z, 0.7)), 74, 0, 0.05 * sd); else film(ctx, m, 'rise2', at(lerp(32, 36, u), 15, 18 * sd), V(M.x, g + 21, M.z), 72, 0, -0.04 * sd); return false;
  }
  if (t < T6 - 0.35) {                        // it opens its eyes, and roars
    const u = seg(t, T4, T5 - 0.45); sp.nod = lerp(0.3, -0.12, ease(u)) - 0.25 * roar; sp.jaw = 0.06 + 0.94 * roar + 0.06 * roar * Math.sin(t * 50); sp.hot = 0.25 * u + 0.75 * roar; const wide = ease(seg(t, T5 - 0.5, T5 - 0.1)); sp.lean = 0.08 - 0.28 * wide; sp.L = sp.R = { x: 0.35 + 1.1 * wide, z: 0.5 + 0.7 * wide, b: 1 - 0.3 * wide, fist: wide > 0.5 }; giant.hold(a, M2, m.yaw, S, sp); a.override = blend(heave(1, 0.3), fistSky(1), wide);
    if (once('eyes')) { ctx.say('heavy', 1, 0.7); ctx.say('crack', 1, 0.5); } if (t > T5 - 0.45 && once('breath')) ctx.say('charge', 1, 0.4);
    const head = V(M2.x + f.x * 5, M2.y + 4.8 * S, M2.z + f.z * 5);
    if (t > T5 - 0.2) {
      if (once('roar')) { ctx.awake(); ctx.say('roar', 1, 0.55); ctx.say('roar', 1, 0.4); ctx.say('slam', 1, 0.5); ctx.shake(2.2); ctx.flash(0.3); m.h = giant.mouth(); for (let i = 0; i < 3; i++) mfx.spin.wave(m.h, f, 3, 46 + 22 * i, 0.9, [PALE, LEAFY, MOSS][i], { wait: i * 0.14, thick: 0.14 }); sfs.leaves(m.h, 120, 60, 0.9, { dir: f, wide: 0.7 }); sfs.chips(m.h, 40, 50, 0.5, { dir: f, wide: 0.6 }); for (const d of near(ctx, a, A, 60)) fling(a, d, away(A, d.pos), 40, 20, 1.6, ctx); }
      frames(ctx, m, 'r', T5 - 0.2, m.h, [1, 0, 2]); ctx.shake(0.6); if (tk(m, 'rw', 0.12)) mfx.spin.wave(m.h, f, 3, 60, 0.6, m._rw % 2 ? LEAFY : PALE, { thick: 0.1 }); if (tk(m, 'rl', low ? 0.1 : 0.05)) sfs.leaves(m.h, low ? 6 : 12, 50, 0.8, { dir: f, wide: 0.8 });
    }
    if (t < T5 - 0.2) film(ctx, m, 'eye', V(head.x + f.x * lerp(21, 16, u) + sl.x * 8 * sd, head.y - 3, head.z + f.z * lerp(21, 16, u) + sl.z * 8 * sd), V(head.x, head.y + 1, head.z), lerp(58, 50, u), 0, 0.07 * sd); else film(ctx, m, 'roar', at(27, 13, -6 * sd), V(M.x, g + 27, M.z), 80, 0, -0.05 * sd); return false;
  }
  const P = floorAt(ctx, at(26));
  if (t < T6) {                               // both fists up
    const u = seg(t, T6 - 0.35, T6); sp.jaw = 0.7; sp.hot = 1; sp.nod = 0.1; sp.lean = lerp(-0.3, 0.55, u * u); const w = u < 0.45 ? lerp(1.45, 3, ease(u / 0.45)) : lerp(3, 1.15, ((u - 0.45) / 0.55) ** 2); sp.L = sp.R = { x: w, z: 0.1, b: 0.3, fist: true }; giant.hold(a, M2, m.yaw, S, sp); a.override = blend(fistSky(1), hurl(1), u * u); if (once('swing')) { ctx.say('swingBig', 1, 0.4); ctx.say('dash', 1, 0.4); grab(m, a, near(ctx, a, P, 50)); } for (const d of caught(m)) d.override = rocked(0, 1.3); film(ctx, m, 'fists', at(58, 14, 24 * sd), at(2, 19), 72, 0, 0.06 * sd); return false;
  }
  if (once('boom')) {
    m.h = V(P.x, g + 6, P.z); ctx.flash(0.5); ctx.slowmo(0.6, 0.4); ctx.shake(3); crash(ctx, P, 3.4); sfs.ring(P, 18, low ? 10 : 20, 2.6, 13, { lean: 0.55, dur: 2 }); sfs.ring(P, 34, low ? 10 : 22, 2, 9, { lean: 0.4, dur: 1.8, wait: 0.15 }); sfs.chips(m.h, 160, 80, 0.9, { dur: 1.8 }); sfs.leaves(m.h, 100, 60, 0.9); sfs.hit(m.h, 26, 0.4, 16);
    for (const [r, c, d] of [[60, PALE, 0.8], [95, LEAFY, 1.1], [130, MOSS, 1.4]]) mfx.shock(P, r, d, c); ctx.slam(V(P.x, 0, P.z), 15, 2.2, true); awk.rocks(P, low ? 10 : 22, 40, 1); ctx.say('slam', 1, 0.35); ctx.say('heavy', 1, 0.45); ctx.say('rumble', 1, 0.4); blast(m, a, ctx, P, 28, 90, 44, 2.8);
  }
  frames(ctx, m, 'b', T6, m.h, [1, 0, 2]);
  if (t < T7) {                               // it breaks apart and pours into him
    const u = seg(t, T6, T7), q = seg(t, T6 + 0.55, T7 - 0.05); sp.jaw = 0.5 * (1 - u); sp.hot = 1 - u; sp.lean = 0.55 - 0.3 * u; sp.nod = 0.15; sp.gone = q; sp.L = sp.R = { x: 1.15, z: 0.1, b: 0.3, fist: true }; if (q < 1) giant.hold(a, M2, m.yaw, S, sp);
    if (q > 0 && tk(m, 'ga', 0.05)) { const c = V(A.x, A.y + 3, A.z); sfs.chips(c, low ? 8 : 16, 60, 0.45, { to: c, r: 26 }); sfs.leaves(c, low ? 3 : 6, 40, 0.7, { to: c, r: 22 }); } a.override = blend(hurl(1), heave(1, 0.2), ease(u));
    if (t < T6 + 0.6) film(ctx, m, 'boom', at(98, 26, 62 * sd), at(8, 16), 66, 0, 0.03 * sd); else film(ctx, m, 'pour', at(lerp(6.5, 5.5, u), 4.2, 4 * sd), V(A.x, A.y + 4.5, A.z), 62, 0, -0.06 * sd); return false;
  }
  a.override = blend(heave(1, 0.2), REST, ease(seg(t, T7 + 0.3, TE - 0.3))); if (once('done')) { sfs.chips(V(A.x, A.y + 3, A.z), 30, 24, 0.4); mfx.shock(G, 24, 0.5, LEAFY); ctx.say('crack', 1, 0.7); ctx.shake(0.5); }
  if (t < TE - 0.15) { const u = seg(t, T7, TE); film(ctx, m, 'look', V(G.x + f.x * lerp(8, 6.4, ease(u)) + sl.x * 2.6 * sd, g + lerp(3.6, 3, u), G.z + f.z * lerp(8, 6.4, ease(u)) + sl.z * 2.6 * sd), V(A.x, A.y + 3.6, A.z), 52, 0, -0.05 * sd); } return home(m, a, ctx, once, t, TE);
}

// ================= awakened 1: Root Storm =================
// He sinks both hands into the floor and roots as thick as trees burst out in front of him, catch everyone they reach,
// and slam them into the ground three times before throwing them.
function stepRootstorm(m, a, dt, ctx, once) {
  const { sfs, mfx, awk } = ctx, t = m.t, A = a.pos, f = m.f, sd = m.side || 1, g = ctx.ground(m.a0.x, m.a0.z), at = around(m, m.a0, g), s = side(f), low = awk.low, T0 = 0.5, T1 = 1.0, N = 3, IV = 0.44, T2 = T1 + N * IV, T3 = T2 + 0.5, TE = T3 + 1.5, L = 46, K = low ? 5 : 7;
  A.copy(m.a0); A.y = g; a.yaw = m.yaw; ctx.forest(1); ctx.dim(t < T3 ? 0.6 : 0.3); a.f.stoneHot = 1;
  if (once('in')) { ctx.hud(false); ctx.say('rumble', 1, 0.8); ctx.say('rustle', 1, 0.7); sfs.patch(at(3), 8, TE); }
  const dirs = m.dirs || (m.dirs = Array.from({ length: K }, (_, k) => { const w = m.yaw + (k / (K - 1) - 0.5) * 1.3; return V(Math.sin(w), 0, Math.cos(w)); })), base = (k) => V(A.x + dirs[k].x * 3.5, g - 0.5, A.z + dirs[k].z * 3.5);
  if (t < T0) { a.override = blend(REST, earth(1), ease(seg(t, 0, T0 * 0.7))); if (tk(m, 'ch', 0.05)) sfs.chips(at(rnd(2, 6), 0.3, rnd(-3, 3)), 3, 9, 0.25, { dir: UP }); film(ctx, m, 'in', at(-6, 3.5, 7 * sd), at(8, 1.5), 62, 0, 0.05 * sd); return false; }
  if (once('out')) { ctx.say('crack', 1, 0.5); ctx.say('rustle', 1, 0.5); ctx.shake(1); for (let k = 0; k < K; k++) burst(ctx, base(k), 1.4, 4, { lean: 0.6, dir: Math.atan2(dirs[k].x, dirs[k].z), dur: TE - T0 - 0.4 }); }
  if (t < T1) {                               // the roots reach out
    const u = out(seg(t, T0, T1)); for (let k = 0; k < K; k++) { const d = lerp(4, L * (0.85 + 0.15 * Math.sin(k * 2.1)), u), tip = V(A.x + dirs[k].x * d, g + 2 + 3 * Math.sin(Math.PI * u) + k % 2, A.z + dirs[k].z * d); sfs.vine(k, base(k), tip, 0.7, { amp: 1.2, tip: 0.7, sag: -0.4 }); if (tk(m, 'r' + k, low ? 0.12 : 0.06)) sfs.chips(floorAt(ctx, tip), 2, 8, 0.35, { dir: UP }); }
    a.override = earth(1); if (tk(m, 'sw', 0.2)) ctx.say('swingBig', 0.7, 0.6); film(ctx, m, 'fan', at(L * 0.35, 16, 30 * sd), at(L * 0.45, 2), 66, 0, 0.04 * sd); return false;
  }
  if (once('catch')) { const c = at(L * 0.5); grab(m, a, near(ctx, a, c, L * 0.5 + 4).filter((d) => { const v = V(d.pos.x - A.x, 0, d.pos.z - A.z), l = v.length(); return l < L + 2 && v.dot(f) > l * 0.68; })); m.tip = dirs.map((d, k) => V(A.x + d.x * L * (0.85 + 0.15 * Math.sin(k * 2.1)), g, A.z + d.z * L * (0.85 + 0.15 * Math.sin(k * 2.1)))); m.from = new Map(caught(m).map((d) => [d, d.pos.clone()])); for (const d of caught(m)) { ctx.hit(d, 3, false, a); smack(ctx, chest(d), f, 1.2); } }
  const L0 = caught(m), who = (k) => L0.length ? L0[k % L0.length] : null;
  if (t < T3) {
    const n = Math.min(N - 1, Math.floor((t - T1) / IV)), u = t < T2 ? c01((t - T1 - n * IV) / IV) : 1, fin = t >= T2, hy = fin ? 16 * ease(seg(t, T2, T3)) : 10 * Math.sin(Math.PI * Math.min(1, u * 1.25)), hit = u * 1.25 >= 1 && !fin;
    for (const d of L0) { const s0 = m.from.get(d); d.pos.set(s0.x, ctx.ground(s0.x, s0.z) + hy, s0.z); d.override = stuck(t); }
    for (let k = 0; k < K; k++) { const d = who(k), tp = d ? chest(d, 2.4) : V(m.tip[k].x, m.tip[k].y + hy, m.tip[k].z); sfs.vine(k, base(k), tp, 0.7, { amp: 0.9, tip: 0.3, sag: -1.2 }); }
    if (hit && once('s' + n)) { for (const d of L0) { ctx.hit(d, 5, false, a); smack(ctx, chest(d, 1), DN, 2.2); crash(ctx, d.pos, 0.9, { ring: n === N - 1 }); } for (let k = 0; k < K; k++) if (!who(k)) { sfs.chips(m.tip[k], 8, 14, 0.4); sfs.patch(m.tip[k], 3, 1.6); } if (!L0.length) crash(ctx, at(L * 0.6), 1.2); ctx.say('slam', 1, 0.8 + 0.08 * n); ctx.shake(1.2); }
    if (u > 0.05 && u < 0.2 && once('w' + n)) ctx.say('swingBig', 0.9, 0.6);
    a.override = fin ? blend(yank(1), heave(1), ease(seg(t, T2, T3))) : blend(earth(1), yank(1, n % 2 ? 1 : -1), Math.sin(Math.PI * u)); const c = L0[0] ? L0[0].pos : at(L * 0.6);
    if (n === 0 && !fin) film(ctx, m, 'lift', V(c.x + f.x * 12 + s.x * 15 * sd, g + 5, c.z + f.z * 12 + s.z * 15 * sd), V(c.x, g + 5, c.z), 64, 0, 0.05 * sd); else if (!fin) film(ctx, m, 'slam', V(c.x + f.x * 12 - s.x * 13 * sd, g + 3, c.z + f.z * 12 - s.z * 13 * sd), V(c.x, g + 4, c.z), 66, 0, -0.06 * sd); else film(ctx, m, 'hold', at(-10, 6, 9 * sd), V(c.x, g + 9, c.z), 66, 0, 0.04 * sd); return false;
  }
  if (once('throw')) { for (const d of L0) { crash(ctx, d.pos, 1.6); smack(ctx, chest(d), f, 2.8); } m.h = L0[0] ? chest(L0[0], 2) : at(L * 0.6, 3); blast(m, a, ctx, A, 18, 56, 22, 2.6); ctx.slowmo(0.3, 0.45); ctx.say('heavy', 1, 0.6); ctx.say('rustle', 1, 0.6); }
  frames(ctx, m, 'a', T3, m.h, [1, 0, 2]); a.override = blend(heave(1), REST, ease(seg(t, TE - 0.9, TE - 0.3)));
  if (t < TE - 0.15) film(ctx, m, 'end', at(-12, 7, 10 * sd), at(L * 0.4, 3), 64, 0, -0.04 * sd); return home(m, a, ctx, once, t, TE);
}

// ================= awakened 2: Grove Fist =================
// Old Grove stands up behind him and throws what he throws: four punches, each one a hill, then both fists at once.
function stepGrovefist(m, a, dt, ctx, once) {
  const { sfs, giant, mfx, awk } = ctx, t = m.t, A = a.pos, f = m.f, sd = m.side || 1, g = ctx.ground(m.a0.x, m.a0.z), T0 = 0.65, IV = 0.3, N = 4, T1 = T0 + IV * N, T2 = T1 + 0.62, TE = T2 + 1.7, S = 4.4;
  if (!m.P) { m.P = spot(m, ctx, 70, 26); const d = Math.hypot(m.P.x - m.a0.x, m.P.z - m.a0.z); if (d < 15) { m.P.copy(m.a0).addScaledVector(f, 15); m.P.y = ctx.ground(m.P.x, m.P.z); } }
  const P = m.P, at = around(m, m.a0, g), s = side(f), M = at(-12), low = awk.low; M.y = g - 1; A.copy(m.a0); A.y = g; ctx.forest(1); ctx.dim(t < T2 + 0.5 ? 0.6 : 0.3); a.f.stoneHot = 1;
  const n = Math.min(N - 1, Math.max(0, Math.floor((t - T0) / IV))), q = n % 2 ? -1 : 1, u = c01((t - T0 - n * IV) / IV), hit = t > T0 && t < T1 ? Math.sin(Math.PI * Math.min(1, u * 1.1 + 0.1)) : 0, sh = (k) => V(M.x + s.x * 7.4 * k + f.x * 2, M.y + 3.3 * S, M.z + s.z * 7.4 * k + f.z * 2);
  const gone = seg(t, T2 + 0.45, T2 + 1.1), rise = ease(seg(t, 0.05, T0)), sp = { arms: false, jaw: t < T0 ? 0.2 : 0.75, hot: 0.4 + 0.6 * seg(t, T1, T2), nod: 0.15, twist: t > T0 && t < T1 ? -0.42 * q * hit : 0, lean: t < T1 ? 0.12 : t < T2 ? -0.25 : 0.4, gone }; if (gone < 1) giant.hold(a, V(M.x, M.y - 30 * (1 - rise), M.z), m.yaw, S, sp);
  if (t < T0) { if (once('in')) { ctx.hud(false); ctx.say('roar', 0.8, 0.6); ctx.say('rumble', 1, 0.7); sfs.ring(V(M.x, g, M.z), 13, 12, 1.8, 7, { lean: 0.6, dur: 1.4 }); sfs.chips(V(M.x, g + 4, M.z), 40, 30, 0.6, { dir: UP }); sfs.patch(M, 18, TE); } ctx.shake(0.4); a.override = blend(REST, clap(0), ease(seg(t, 0, 0.3))); film(ctx, m, 'in', at(16, 1.8, 7.5 * sd), at(-5, 4 + 9 * rise), 72, 0, 0.07 * sd); return false; }
  if (t < T2) grab(m, a, near(ctx, a, P, 13)); let i = 0; for (const d of caught(m)) { const w = i++ * 2.1, k = 1 - Math.exp(-dt * 12), c = Math.min(4, i * 1.2) - 1.2, lift0 = t > T1 ? 5 * ease(seg(t, T1, T2 - 0.15)) : 0.6; d.pos.x += (P.x + Math.cos(w) * c - d.pos.x) * k; d.pos.z += (P.z + Math.sin(w) * c - d.pos.z) * k; d.pos.y += (P.y + lift0 - d.pos.y) * k; d.override = rocked(n, 1.5); }
  const arm = (k, to) => { const b = sh(k); giant.arm(k > 0 ? 0 : 1, b, to, S * 0.98, { fist: true, gone }); if (gone < 0.5 && tk(m, 'ar' + k, low ? 0.1 : 0.05)) sfs.chips(to, 2, 6, 0.5, { dir: DN }); };
  if (t < T1) {                               // left, right, left, right
    const tgt = V(P.x, P.y + 4.4, P.z).addScaledVector(f, -2), guard = (k) => V(M.x + s.x * 9 * k + f.x * 17, M.y + 3.3 * S + 2, M.z + s.z * 9 * k + f.z * 17), e = u < 0.3 ? out(u / 0.3) : 1 - ease(seg(u, 0.45, 1)); arm(q, guard(q).lerp(tgt, e)); arm(-q, guard(-q)); a.override = q > 0 ? punch(out(c01(u * 3.4))) : (Pz) => { const k = out(c01(u * 3.4)); Pz.bob = -0.6; Pz.torso.x = 0.35 * k; Pz.torso.y = -0.95 * k; Pz.head.y = 0.8 * k; Pz.armL.x = -1.52 * k; Pz.armL.pz = 0.65 * k; Pz.armR.x = 0.8 * k; Pz.armR.z = -0.65; Pz.armR.b = 0.9; Pz.legL.x = -0.9; Pz.legL.b = 0.7; Pz.legR.x = 0.9; };
    if (n !== m.n) { m.n = n; m.got = false; ctx.say('swingBig', 0.9, 0.6); } if (u > 0.28 && !m.got) { m.got = true; const c = V(P.x, P.y + 3, P.z); for (const d of caught(m)) ctx.hit(d, 5, false, a); smack(ctx, c, f, 2.8); crash(ctx, P, 0.9, { ring: n % 2 === 0 }); mfx.spin.wave(c, f, 1, 15, 0.35, n % 2 ? LEAFY : PALE, { thick: 0.18 }); ctx.shake(1.3); ctx.say('slam', 1, 0.8 + 0.05 * n); if (n === 0) m.h0 = c; }
    if (m.h0) frames(ctx, m, 'a', T0 + IV * 0.28, m.h0, [0, 2]);
    const c = P.clone(); if (n < 2) film(ctx, m, 'p1', V(c.x + f.x * 15 + s.x * 13 * sd, c.y + 3, c.z + f.z * 15 + s.z * 13 * sd), V(c.x - f.x * 6, c.y + 7, c.z - f.z * 6), 72, 0, 0.08 * sd); else film(ctx, m, 'p2', V(c.x - f.x * 4 - s.x * 25 * sd, c.y + 6, c.z - f.z * 4 - s.z * 25 * sd), V(c.x - f.x * 8, c.y + 7, c.z - f.z * 8), 68, 0, -0.07 * sd); return false;
  }
  if (t < T2) {                               // both
    const w = seg(t, T1, T2), upK = ease(seg(w, 0, 0.6)), dn = seg(w, 0.74, 1) ** 2, hi = (k) => V(P.x + s.x * 3.4 * k - f.x * 8 * (1 - dn), P.y + lerp(lerp(8, 33, upK), 2.6, dn), P.z + s.z * 3.4 * k - f.z * 8 * (1 - dn)); for (const k of [1, -1]) arm(k, hi(k)); a.override = blend(clap(0), w < 0.74 ? heave(1) : hurl(1), w < 0.74 ? ease(c01(w * 2)) : 1); ctx.shake(0.3 + 0.4 * w); gather(ctx, m, V(P.x, P.y + 30, P.z), 16, 6); if (once('up')) { ctx.say('charge', 1, 0.5); ctx.say('rumble', 1, 0.7); } if (w > 0.72 && once('dn')) ctx.say('swingBig', 1, 0.45); film(ctx, m, 'both', V(P.x + f.x * 21 + s.x * 17 * sd, P.y + 2, P.z + f.z * 21 + s.z * 17 * sd), V(P.x - f.x * 6, P.y + lerp(8, 16, upK) - 6 * dn, P.z - f.z * 6), 78, 0, -0.08 * sd); return false;
  }
  if (once('boom')) { crash(ctx, P, 2.8); sfs.ring(P, 12, low ? 8 : 14, 2.2, 10, { lean: 0.6, dur: 1.6 }); for (let i = 0; i < (low ? 3 : 6); i++) { const w = i / 6 * TAU; sfs.tree(V(P.x + Math.sin(w) * 20, 0, P.z + Math.cos(w) * 20), rnd(9, 12), { dur: 1.8, wait: 0.15, up: 0.35 }); } ctx.slowmo(0.35, 0.45); grab(m, a, near(ctx, a, P, 18)); blast(m, a, ctx, P, 22, 60, 46); mfx.shock(P, 75, 0.9, LEAFY); }
  frames(ctx, m, 'b', T2, V(P.x, P.y + 4, P.z), [1, 0, 2]); if (t < T2 + 1.1) for (const k of [1, -1]) arm(k, V(P.x + s.x * 3.4 * k, P.y + 2.6, P.z + s.z * 3.4 * k));
  a.override = blend(hurl(1), REST, ease(seg(t, TE - 0.8, TE - 0.2))); if (t < TE - 0.15) film(ctx, m, 'boom', V(P.x + f.x * 24 + s.x * 33 * sd, P.y + 12, P.z + f.z * 24 + s.z * 33 * sd), V(P.x - f.x * 6, P.y + 9, P.z - f.z * 6), 68, 0, 0.05 * sd); return home(m, a, ctx, once, t, TE);
}

// ================= awakened 3: Thornwood =================
// A ring of thorns as tall as houses comes up round them and leans in, so nobody gets out. Three more rings close in on
// them from the outside, a spike the size of a tower throws them all up out of it, and Old Grove's hand comes down out of
// the sky and swats them back into the floor.
function stepThornwood(m, a, dt, ctx, once) {
  const { sfs, giant, mfx, awk } = ctx, t = m.t, A = a.pos, f = m.f, sd = m.side || 1, g = ctx.ground(m.a0.x, m.a0.z), s = side(f), low = awk.low, T0 = 0.45, T1 = 1.75, T2 = 2.55, T3 = 2.85, TE = T3 + 1.7, R = 15, UPY = 26;
  if (!m.P) { m.P = spot(m, ctx, 70, 26); m.P.y = ctx.ground(m.P.x, m.P.z); } const P = m.P, at = around(m, P, P.y); A.copy(m.a0); A.y = g; a.yaw = m.yaw; ctx.forest(1); ctx.dim(t < T3 ? 0.6 : 0.3); a.f.stoneHot = 1;
  if (t < T0) { if (once('in')) { ctx.hud(false); ctx.say('rumble', 1, 0.7); sfs.patch(P, R + 2, TE); } a.override = t < 0.3 ? blend(REST, stomp(0), ease(seg(t, 0, 0.3))) : stomp(out(seg(t, 0.3, T0))); if (tk(m, 'ch', 0.04)) { const w = rnd(0, TAU); sfs.chips(V(P.x + Math.sin(w) * R, P.y + 0.3, P.z + Math.cos(w) * R), 3, 9, 0.3, { dir: UP }); } film(ctx, m, 'in', V(A.x - f.x * 7 + s.x * 5 * sd, g + 4, A.z - f.z * 7 + s.z * 5 * sd), V(P.x, P.y + 3, P.z), 62, 0, 0.05 * sd); return false; }
  if (once('cage')) { ctx.say('crack', 1, 0.45); ctx.say('slam', 1, 0.6); ctx.shake(1.2); const n = low ? 12 : 20; m.sp = []; for (let i = 0; i < n; i++) { const w = i / n * TAU, q = V(P.x + Math.sin(w) * R, 0, P.z + Math.cos(w) * R); m.sp.push(burst(ctx, q, 1.9, 15, { lean: 0.5, dir: w + Math.PI, dur: TE - T0, wait: i * 0.012, up: 0.14, quiet: i % 2 === 1 })); } grab(m, a, near(ctx, a, P, R)); m.from = new Map(caught(m).map((d) => [d, d.pos.clone()])); for (const d of caught(m)) ctx.hit(d, 2, false, a); }
  const L0 = caught(m), pull = (k) => { for (const d of L0) { const s0 = m.from.get(d); d.pos.set(lerp(s0.x, P.x + (s0.x - P.x) * 0.15, k), d.pos.y, lerp(s0.z, P.z + (s0.z - P.z) * 0.15, k)); } };
  if (t < T1) {                               // three more rings, closing in
    a.override = blend(stomp(1), clap(1), ease(seg(t, T0, T0 + 0.4))); for (let j = 0; j < 3; j++) { const t0 = T0 + 0.3 + j * 0.38, r = [11, 7, 3.4][j]; if (t > t0 && once('w' + j)) { const n = low ? 6 : [12, 9, 6][j]; for (let i = 0; i < n; i++) { const w = i / n * TAU + j, q = V(P.x + Math.sin(w) * r, 0, P.z + Math.cos(w) * r); burst(ctx, q, 1.1 + 0.3 * j, 6 + 2 * j, { lean: 0.55, dir: w + Math.PI, dur: 0.9, up: 0.1, quiet: i % 2 === 1 }); } for (const d of L0) { ctx.hit(d, 4, false, a); smack(ctx, chest(d), UP, 1.6); } ctx.say('crack', 1, 0.6 + 0.1 * j); ctx.shake(0.8); } }
    pull(ease(seg(t, T0 + 0.3, T1 - 0.2))); for (const d of L0) { d.pos.y = ctx.ground(d.pos.x, d.pos.z) + 0.8 * Math.abs(Math.sin(t * 9)); d.override = rocked(Math.floor(t * 8), 1.3); }
    film(ctx, m, 'cage', V(P.x - f.x * 30 + s.x * 18 * sd, P.y + 22, P.z - f.z * 30 + s.z * 18 * sd), V(P.x, P.y + 2, P.z), 60, 0, 0.04 * sd); return false;
  }
  if (once('up')) { m.tw = sfs.spike(P, 4.4, UPY + 2, { up: 0.24, dur: T3 - T1 + 0.2 }); crash(ctx, P, 1.4, { ring: false }); for (const d of L0) { ctx.hit(d, 6, true, a); smack(ctx, chest(d), UP, 2.4); } m.h = V(P.x, P.y + 4, P.z); ctx.say('heavy', 1, 0.6); }
  frames(ctx, m, 'a', T1, m.h, [0, 1]);
  const hy = P.y + UPY * out(seg(t, T1, T1 + 0.35)) + 1.5 * Math.sin(t * 3);
  if (t < T3) for (const d of L0) { d.pos.y = t < T2 ? hy : lerp(hy, ctx.ground(d.pos.x, d.pos.z), seg(t, T2, T3) ** 2); d.override = t < T2 ? rocked(Math.floor(t * 6), 1.2) : stuck(t); }
  const sky = V(P.x - s.x * 34 * sd + f.x * 8, P.y + 90, P.z - s.z * 34 * sd + f.z * 8), palm = (k) => V(P.x, lerp(P.y + UPY + 30, hy + 4, k), P.z);
  if (t < T2) { const u = seg(t, T1 + 0.25, T2); a.override = blend(clap(1), fistSky(1), ease(c01(u * 3))); if (u > 0) giant.arm(0, sky, palm(ease(u)), 5, { fist: false }); if (u > 0 && once('hand')) { ctx.say('roar', 0.8, 0.6); ctx.say('rumble', 1, 0.5); } if (t < T1 + 0.45) film(ctx, m, 'launch', V(P.x - f.x * 20 + s.x * 10 * sd, P.y + 3, P.z - f.z * 20 + s.z * 10 * sd), V(P.x, P.y + UPY * 0.6, P.z), 72, 0, 0.05 * sd); else film(ctx, m, 'sky', V(P.x + s.x * 26 * sd - f.x * 6, hy + 4, P.z + s.z * 26 * sd - f.z * 6), V(P.x, hy + 10, P.z), 70, 0, -0.04 * sd); return false; }
  if (t < T3) { const u = seg(t, T2, T3); a.override = hurl(1); giant.arm(0, sky, V(P.x, lerp(hy + 4, P.y + 4, u * u), P.z), 5, { fist: false }); if (once('swat')) { lower(m.tw, T3 - T2); ctx.say('swingBig', 1, 0.4); for (const d of L0) smack(ctx, chest(d), DN, 3); } film(ctx, m, 'swat', V(P.x + s.x * 30 * sd - f.x * 10, P.y + 12, P.z + s.z * 30 * sd - f.z * 10), V(P.x, P.y + 10, P.z), 70, 0, -0.04 * sd); return false; }
  if (once('boom')) { m.h = V(P.x, P.y + 3, P.z); for (const o of m.sp || []) lower(o, 0.3); crash(ctx, P, 3); sfs.chips(m.h, 120, 60, 0.8, { dur: 1.6 }); sfs.leaves(m.h, 60, 40, 0.8); mfx.shock(P, 60, 0.9, LEAFY); ctx.slam(V(P.x, 0, P.z), 12, 2); ctx.slowmo(0.4, 0.45); ctx.flash(0.35); blast(m, a, ctx, P, 20, 40, 30, 2.8); }
  frames(ctx, m, 'b', T3, m.h, [1, 0, 2]); if (t < T3 + 0.5) giant.arm(0, sky, V(P.x, P.y + 4, P.z), 5, { fist: false, gone: seg(t, T3 + 0.1, T3 + 0.5) });
  a.override = blend(hurl(1), REST, ease(seg(t, TE - 0.9, TE - 0.3))); if (t < TE - 0.15) film(ctx, m, 'boom', V(P.x - f.x * 34 + s.x * 30 * sd, P.y + 14, P.z - f.z * 34 + s.z * 30 * sd), V(P.x, P.y + 6, P.z), 64, 0, 0.04 * sd); return home(m, a, ctx, once, t, TE);
}

// ================= awakened 4: Mountain Fall =================
// Old Grove climbs up out of the ground, the two of them tear a whole hill out of the arena floor, trees and all, and
// throw it. It comes down a hundred and fifty steps away and the ground there goes up in a forest of spikes.
function stepMountain(m, a, dt, ctx, once) {
  const { sfs, giant, mfx, awk } = ctx, t = m.t, A = a.pos, f = m.f, sd = m.side || 1, g = ctx.ground(m.a0.x, m.a0.z), at = around(m, m.a0, g), s = side(f), low = awk.low, S = 6, IR = 10, T0 = 0.9, T1 = 2.5, T2 = 2.85, TE0 = 2.2;
  if (!m.P) { m.P = spot(m, ctx, 160, 95); const d = Math.hypot(m.P.x - m.a0.x, m.P.z - m.a0.z); if (d < 30) { m.P.copy(m.a0).addScaledVector(f, 30); ctx.collide(m.P); m.P.y = ctx.ground(m.P.x, m.P.z); } m.D = Math.max(30, d); m.TF = 0.55 + m.D / 240; }
  const P = m.P, T3 = T2 + m.TF, TE = T3 + TE0, M = at(-17), H0 = at(16), over = V(M.x + f.x * 4, g + 52, M.z + f.z * 4), rise = ease(seg(t, 0, T0)), gone = seg(t, T3 + 0.4, T3 + 1.2);
  A.copy(m.a0); A.y = g; a.yaw = m.yaw; ctx.forest(1); ctx.dim(t < T3 ? 0.6 + 0.25 * seg(t, T0, T2) : 0.3); a.f.stoneHot = 1;
  const lift = seg(t, T0 + 0.3, T1), throwK = seg(t, T2 - 0.1, T2 + 0.25), sp = { jaw: t < T1 ? 0.3 : 0.8, hot: lerp(0.2, 1, seg(t, T0, T2)) * (1 - seg(t, T3, T3 + 0.6)), nod: 0.25 - 0.4 * lift, lean: lerp(0.5, -0.35, ease(lift)) + 0.7 * throwK, L: { x: lerp(0.6, 2.9, ease(lift)) - 1.8 * throwK, z: 0.3, b: 0.3, fist: false }, R: { x: lerp(0.6, 2.9, ease(lift)) - 1.8 * throwK, z: 0.3, b: 0.3, fist: false }, gone };
  if (gone < 1) giant.hold(a, V(M.x, g - 2 - 36 * (1 - rise), M.z), m.yaw, S, sp);
  if (t < T0) { if (once('in')) { ctx.hud(false); ctx.say('roar', 0.8, 0.5); ctx.say('rumble', 1, 0.5); sfs.ring(V(M.x, g, M.z), 16, low ? 8 : 16, 2.2, 9, { lean: 0.6, dur: 1.6 }); sfs.chips(V(M.x, g + 4, M.z), 60, 36, 0.7, { dir: UP }); sfs.patch(M, 22, TE); } ctx.shake(0.5); a.override = blend(REST, earth(1), ease(seg(t, 0.1, 0.5))); film(ctx, m, 'in', at(24, 2, 12 * sd), at(-8, 4 + 14 * rise), 74, 0, -0.06 * sd); return false; }
  if (t < T2) {                               // the hill comes out of the floor
    if (once('rip')) { m.o1 = sfs.stone(V(H0.x, g - IR * 1.5, H0.z), IR, 'isle'); ctx.say('crack', 1, 0.4); ctx.say('heavy', 1, 0.45); ctx.say('rumble', 1, 0.4); crash(ctx, H0, 2.6); sfs.ring(H0, IR + 2, low ? 10 : 18, 2, 8, { lean: 0.8, dur: 2 }); }
    const o = m.o1, up = out(seg(t, T0, T0 + 0.6)), hold = ease(lift); o.p.set(lerp(H0.x, over.x, hold), lerp(g - IR * 1.5, g + IR * 1.2, up) + (over.y - g - IR * 1.2) * hold - 6 * seg(t, T1, T2), lerp(H0.z, over.z, hold)); face(o, m.yaw + 0.3 * t, 0.06 * Math.sin(t * 2)); ctx.shake(0.4 + 0.4 * (1 - hold));
    if (tk(m, 'fa', low ? 0.08 : 0.04)) sfs.chips(V(o.p.x + rnd(-IR, IR) * 0.7, o.p.y - IR * 0.6, o.p.z + rnd(-IR, IR) * 0.7), low ? 3 : 6, 6, 0.6, { dir: DN, wide: 0.3 }); if (tk(m, 'rm', 0.6)) ctx.say('rumble', 0.9, 0.5);
    a.override = blend(earth(1), heave(1, 0.2), ease(seg(t, T0, T0 + 0.6)));
    if (t < T0 + 0.75) film(ctx, m, 'rip', at(34, 4, 26 * sd), V(H0.x, g + 6, H0.z), 70, 0, 0.04 * sd); else if (t < T1) film(ctx, m, 'lift', at(lerp(30, 22, lift), 3, -24 * sd), V(o.p.x, o.p.y - 6, o.p.z), 76, 0, -0.04 * sd); else film(ctx, m, 'wind', at(16, 10, 40 * sd), V(over.x, over.y - 14, over.z), 72, 0, 0.04 * sd); return false;
  }
  const o = m.o1;
  if (t < T3) {                               // thrown
    const u = seg(t, T2, T3), to = V(P.x, P.y + IR * 0.6, P.z); if (once('throw')) { ctx.say('roar', 1, 0.5); ctx.say('swingBig', 1, 0.35); ctx.say('dash', 1, 0.35); mfx.shock(m.a0, 50, 0.6, PALE); } o.p.lerpVectors(over, to, u); o.p.y += (24 + m.D * 0.12) * Math.sin(Math.PI * u) * (1 - u * 0.3); face(o, m.yaw + 0.3 * t, -u * 1.2); a.override = blend(heave(1, 0.2), hurl(1), out(seg(t, T2, T2 + 0.2)));
    if (tk(m, 'tr', low ? 0.1 : 0.05)) { sfs.chips(V(o.p.x, o.p.y - IR * 0.5, o.p.z), low ? 3 : 6, 8, 0.6, { g: 0.7 }); sfs.leaves(o.p, 2, 6, 0.7); }
    if (u < 0.5) film(ctx, m, 'fly', V(A.x + f.x * 10 + s.x * 34 * sd, g + 12, A.z + f.z * 10 + s.z * 34 * sd), o.p.clone(), 72, 0.15, 0.04 * sd); else film(ctx, m, 'come', V(P.x + f.x * 40 + s.x * 34 * sd, P.y + 10, P.z + f.z * 40 + s.z * 34 * sd), V(lerp(o.p.x, P.x, 0.5), lerp(o.p.y, P.y + 6, 0.5), lerp(o.p.z, P.z, 0.5)), 68, 0, -0.04 * sd); return false;
  }
  if (once('boom')) {
    m.h = V(P.x, P.y + 8, P.z); sfs.drop(o); m.o1 = null; ctx.flash(0.5); ctx.slowmo(0.6, 0.4); ctx.shake(3); crash(ctx, P, 3.4); sfs.ring(P, 22, low ? 12 : 22, 2.8, 15, { lean: 0.5, dur: 2.2 }); sfs.ring(P, 38, low ? 10 : 22, 2.2, 10, { lean: 0.4, dur: 2, wait: 0.15 }); for (let i = 0; i < (low ? 4 : 10); i++) { const w = i / 10 * TAU + 0.2; sfs.tree(V(P.x + Math.sin(w) * 30, 0, P.z + Math.cos(w) * 30), rnd(10, 15), { dur: 2.2, wait: 0.2 + i * 0.03, up: 0.4 }); } sfs.grove(P, 36, 120, { dur: 2.4, wait: 0.1 });
    sfs.chips(m.h, 200, 90, 1, { dur: 2 }); sfs.leaves(m.h, 120, 60, 0.9); sfs.hit(m.h, 30, 0.42, 16); for (const [r, c, d] of [[70, PALE, 0.8], [110, LEAFY, 1.1], [150, MOSS, 1.4]]) mfx.shock(P, r, d, c); ctx.slam(V(P.x, 0, P.z), 16, 2.4, true); awk.rocks(P, low ? 10 : 22, 44, 1.1); ctx.say('slam', 1, 0.34); ctx.say('heavy', 1, 0.4); ctx.say('rumble', 1, 0.35); grab(m, a, near(ctx, a, P, 32)); blast(m, a, ctx, P, 34, 80, 56, 3);
  }
  frames(ctx, m, 'b', T3, m.h, [1, 0, 2]); a.override = blend(hurl(1), REST, ease(seg(t, TE - 1, TE - 0.2)));
  if (t < TE - 0.15) { if (t < T3 + 1.1) film(ctx, m, 'boom', V(P.x - f.x * 62 + s.x * 74 * sd, P.y + 30, P.z - f.z * 62 + s.z * 74 * sd), V(P.x, P.y + 20, P.z), 66, 0, 0.04 * sd); else film(ctx, m, 'end', at(-12, 5, 6 * sd), at(6, 5), 60, 0, -0.05 * sd); } return home(m, a, ctx, once, t, TE);
}

export const STONE_AWAKE_STEP = { overgrow: stepOvergrow, rootstorm: stepRootstorm, grovefist: stepGrovefist, thornwood: stepThornwood, mountain: stepMountain };
