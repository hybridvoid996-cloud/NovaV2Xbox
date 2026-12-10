// The awakening, and the attacks he only has while it lasts:
//   Cliff Breaker  rips a slab of the square up on end, throws them over his shoulder, and drops it on whoever is left
//   Hundred Fangs  crosses through them again and again, then a spinning slam inside a wheel of light
//   Dragon Maw     bursts out of the ground with them, punches them away, walks them down, and the dragon bites
// ctx.awk = the AwakeFX effects. Everything else works like moves.mjs.
import { PURPLE, PALE } from './fx.mjs?v=13';
import { c01, ease, out, lerp, seg, V, TAU, HOT, fling, floor, splash, crater, finish, look, rocked, limp } from './move-util.mjs?v=1';

const rnd = (a, b) => a + Math.random() * (b - a);
let cutN = 1; const cutId = (m, k) => (m.cuts = m.cuts || {})[k] || (m.cuts[k] = cutN++);      // marks a hard camera cut
const behind = (m) => m.yaw + Math.PI;
// keeps a spot inside the map
const inside = (p, ctx) => { ctx.collide(p); p.y = ctx.ground(p.x, p.z); return p; };
const open = (d, T) => d !== T && !d.ko && !d.locked && !(d.down > 0) && !(d.guard > 0);
const miss = (m, a, ctx, once) => {             // nobody there: a lunge and a claw swipe at the air
  const u = c01(m.t / 0.45), A = a.pos; A.copy(m.a0).addScaledVector(m.f, 8 * out(u)); A.y = ctx.ground(A.x, A.z);
  if (once('g')) ctx.awk.claws(V(A.x + m.f.x * 5, A.y + 3, A.z + m.f.z * 5), -0.6, 8, 0.5, 0.25, 3, 0.9);
  a.override = (P) => { P.bob = -0.5; P.armR.x = lerp(-2.6, -0.8, out(u)); P.armR.z = lerp(-0.4, 0.6, u); P.torso.y = lerp(0.5, -0.5, u); P.torso.x = 0.35; P.legL.x = -0.8; P.legR.x = 0.8; P.armL.x = 0.6; P.armL.z = 0.6; };
  if (m.t < 0.45) return false; finish(a, m); return true;
};

// ---------- awakened 1: Cliff Breaker ----------
export function stepWall(m, a, dt, ctx, once) {
  const { fx, mfx, awk } = ctx, t = m.t, A = a.pos, T = m.T, f = m.f, TW = 0.4, TE = 1.3, g = m.g;
  if (once('charge')) { fx.glow(a.f.hand.R, TW + 0.1, 3); if (T) { m.sx = T.pos.x - f.x * 2.8; m.sz = T.pos.z - f.z * 2.8; } else { m.sx = A.x + f.x * 2; m.sz = A.z + f.z * 2; } }
  if (t < TW) {                                // step in, sink low, fist dragging on the floor
    const u = ease(seg(t, 0, TW * 0.7)), j = Math.sin(t * 80) * 0.02; A.x = lerp(m.a0.x, m.sx, u); A.z = lerp(m.a0.z, m.sz, u); A.y = ctx.ground(A.x, A.z); if (T) T.override = rocked(0, 0.5 * u);
    if (Math.random() < dt * 30) fx.burst(V(A.x, A.y + 0.4, A.z), 2, 6, PURPLE, 8);
    a.override = (P) => { P.bob = -1.35 * u; P.by = -0.5 * u; P.bz = -0.12 * u; P.torso.x = 0.75 * u + j; P.torso.y = -0.6 * u; P.head.x = -0.5 * u; P.head.y = 0.8 * u; P.armR.x = 0.35 * u; P.armR.z = -0.45 * u; P.armR.b = 0.1; P.armL.x = -0.9 * u; P.armL.b = 1; P.legL.x = -1.2 * u; P.legR.x = 0.95 * u; };
    ctx.cine(look(A, g + 4, behind(m), 0.2, 15, 66)); return false;
  }
  if (once('rip')) {
    const p = V(A.x + f.x * 2.2, g, A.z + f.z * 2.2), w = V(A.x + f.x * 9.5, g, A.z + f.z * 9.5);
    awk.fan(p, 21, 0.4); awk.column(p, 2.6, 42, 0.5, 0xe9d8ff); awk.dome(V(p.x, g + 1, p.z), 10, 0.45); awk.wheel(V(p.x, g + 3, p.z), 11, 0.4, 0xffffff, 0.14); mfx.blast(p, 14); mfx.coil(a.f.spin, 0.55, 1.5); fx.big.whirl(p, 17, 0.6);
    fx.ring(p, 14, 0.4, 0xffffff); fx.cracks(p, 1.8); fx.debris(p, 24, 1.4); fx.big.impact(V(p.x, g + 2, p.z), 12, 0.35); fx.burst(V(p.x, g + 2, p.z), 24, 26, PURPLE, 20); awk.billow(p, 8, 5, 13, 5, 0.9, 2, 3, 0.8);
    awk.raiseWall(w, m.yaw, 1.35, (c) => {       // it comes down on its own a moment later
      ctx.slam(V(c.x, 0, c.z), 7, 1); ctx.shake(1.3); fx.debris(c, 26, 1.2); fx.ring(c, 22, 0.5, 0xffffff); mfx.shock(c, 24, 0.5); ctx.say('slam', 1, 0.8, c); splash(a, c, 13, 14, null, ctx);
    });
    if (T) { ctx.hit(T, 18, true, a); fling(a, T, f.clone().negate(), 25, 82, 2.6, ctx); }
    for (const d of ctx.others) if (open(d, T)) { const dx = d.pos.x - A.x, dz = d.pos.z - A.z, al = dx * f.x + dz * f.z; if (al > -2 && al < 14 && Math.abs(dx * f.z - dz * f.x) < 10) { ctx.hit(d, 12, true, a); fling(a, d, f.clone().negate(), 18, 70, 2.2, ctx); } }
    ctx.hitstop(0.1); ctx.shake(1.3); ctx.flash(0.4); ctx.impact();
  }
  const u = out(seg(t, TW, TW + 0.12)), o = 1 - ease(seg(t, TE - 0.3, TE)); A.y = ctx.ground(A.x, A.z);
  a.override = (P) => { P.bob = -0.15 * o; P.bx = -0.12 * u * o; P.torso.x = -0.3 * u * o; P.torso.y = lerp(-0.6, 0.45, u) * o; P.head.x = -0.45 * o; P.armR.x = lerp(0.35, -3, u) * o; P.armR.z = 0.12 * o; P.armR.b = 0.08; P.armR.py = 0.4 * u * o; P.armL.x = 0.6 * o; P.armL.z = 0.6 * o; P.armL.b = 0.6; P.legL.x = -0.55 * o; P.legR.x = 0.5 * o; };
  if (t < TE - 0.2) ctx.cine(look(A, g + 7.5, behind(m), -0.06, 19, 72)); else ctx.cine(null);
  if (t < TE) return false; finish(a, m); return true;
}

// ---------- awakened 2: Hundred Fangs ----------
const PASS = [0, 2.5, -2.3, 0.5, 3, -0.9, 2.1], TILT = [-0.8, 0.7, -0.35, 1, -1.1, 0.5, -0.7];       // which way each pass runs, and the slant of its claw marks
export function stepClaws(m, a, dt, ctx, once) {
  const { fx, mfx, awk, H } = ctx, t = m.t, A = a.pos, T = m.T, f = m.f; if (!T) return miss(m, a, ctx, once);
  const N = PASS.length, T0 = 0.14, iv = 0.17, TS = T0 + N * iv, TW = TS + 0.5, TD = TW + 0.72, TI = TD + 0.1, TE = TI + 0.62; if (!m.X) { m.X = T.pos.clone(); m.gx = ctx.ground(m.X.x, m.X.z); }
  const X = m.X, g = m.gx;
  if (t < T0) { const u = t / T0; a.override = (P) => { P.bob = -1 * u; P.torso.x = 0.8 * u; P.head.x = -0.5 * u; P.legL.x = -1.2 * u; P.legR.x = 1 * u; P.armL.x = P.armR.x = 1 * u; P.armL.z = 0.5; P.armR.z = -0.5; }; if (once('charge')) { fx.big.dust(A, 6, 2, 12, 3); fx.ring(A, 8, 0.3, PALE); } return false; }
  if (t < TS) {                                // straight through them, turn, and through again
    const n = Math.min(N - 1, Math.floor((t - T0) / iv)), u = ((t - T0) / iv) % 1, w = m.yaw + PASS[n], d = V(Math.sin(w), 0, Math.cos(w)), sd = n % 2 ? 1 : -1;
    if (n !== m.n) {
      m.n = n; m.from = n ? A.clone() : m.a0.clone(); m.to = X.clone().addScaledVector(d, 5.4); m.to.y = g; const p = V(X.x, g + H * 0.55, X.z); ctx.trailEnd(); ctx.trail(a, sd > 0 ? 'armL' : 'armR', 2);
      if (n % 2 === 0) awk.claws(p, 0, 30, 0.42, 0.22, 5, 0.8, 0xa04dff); awk.claws(p, TILT[n], 15, 1.25, 0.28, 3, 1.5, n % 3 ? 0x7a2dff : 0xb04dff); mfx.slash(p, w, 5.5, sd * 0.7, 0.2, 0x6a2cff);
      awk.wheel(V(X.x, g + 1.2, X.z), 4.5, 0.2, 0xffffff, 0.16, sd); fx.big.spark(p, 5, 0xd9b0ff); fx.burst(p, 10, 22, PURPLE, 4);
      ctx.hit(T, 2, false, a); ctx.say('hit', 0.85, 1 + n * 0.05); ctx.say('swingBig', 0.5, 1.3); ctx.shake(0.4); ctx.hitstop(0.03);
    }
    const k = out(c01(u * 1.7)); A.x = lerp(m.from.x, m.to.x, k); A.z = lerp(m.from.z, m.to.z, k); A.y = ctx.ground(A.x, A.z); const dx = m.to.x - m.from.x, dz = m.to.z - m.from.z; a.yaw = Math.atan2(dx, dz) + (u > 0.72 ? Math.PI * (u - 0.72) / 0.28 : 0);
    T.pos.x = X.x; T.pos.z = X.z; T.pos.y = g + 0.3 * Math.sin(Math.PI * u); T.yaw += sd * dt * 7; T.override = rocked(n, 1.15);
    a.override = (P) => { const J = sd > 0 ? P.armL : P.armR, K = sd > 0 ? P.armR : P.armL, z = sd > 0 ? 1 : -1; P.bob = -0.8; P.torso.x = 0.7; P.torso.y = lerp(0.8, -0.8, k) * -z; P.head.x = -0.45; J.x = lerp(-2.2, -0.2, k); J.z = lerp(0.9, -0.5, k) * z; J.b = 0.08; J.pz = 0.3; K.x = 1; K.z = -0.6 * z; K.b = 0.5; P.legL.x = -1.2 * z; P.legR.x = 1.2 * z; };
    ctx.cine(look(X, g + 3.2, behind(m) + 0.35 * m.side, 0.24, 14.5, 66)); return false;
  }
  if (t < TW) {                                // plants a palm in their chest: star burst, and the air starts to turn
    if (once('palm')) {
      ctx.trailEnd(); const p = V(X.x - f.x * 0.8, g + H * 0.58, X.z - f.z * 0.8); ctx.hit(T, 6, false, a); awk.star(p, 8.5, 0.42, 0x7a30ff); awk.wheel(p, 11, 0.5, 0xffffff, 0.1); awk.dome(p, 7, 0.5, 0xe6d4ff); awk.claws(p, 0.2, 18, 0.5, 0.25, 4, 1.4); fx.burst(p, 24, 26, HOT, 6);
      ctx.say('heavy', 1, 1.1); ctx.hitstop(0.09); ctx.shake(0.8); ctx.flash(0.2); mfx.coil(a.f.spin, TW - TS + 0.1, 1.5); awk.wheel(V(), 6.2, TW - TS + 0.05, 0xcfa8ff, 0.12, -1, T.f.spin);
    }
    const u = seg(t, TS, TW), j = Math.sin(t * 90) * 0.04 * u; A.x = X.x - f.x * 2.7; A.z = X.z - f.z * 2.7; A.y = g; a.yaw = m.yaw; T.pos.set(X.x + j, g + 0.5 * ease(u), X.z - j); T.yaw = m.yaw + Math.PI; T.override = limp;
    if (Math.random() < dt * 22) { const w = Math.random() * 6; awk.puff(X.x + Math.cos(w) * 4, g + rnd(0.5, 4), X.z + Math.sin(w) * 4, -Math.cos(w) * 5, 2, -Math.sin(w) * 5, 1, 2.2, 0.5, 0, 0.5); }
    a.override = (P) => { P.bob = -0.7; P.torso.x = 0.25 + j; P.torso.y = 0.35; P.armR.x = -1.6; P.armR.pz = 0.5; P.armR.b = 0.06; P.armL.x = 0.7; P.armL.z = 0.5; P.armL.b = 1.2; P.legL.x = -0.95; P.legR.x = 0.95; P.head.y = -0.3; };
    ctx.cine(look(X, g + 3.4, behind(m) + 0.2 * m.side, 0.12, 11.5, 62)); return false;
  }
  if (t < TI) {                                // both of them whipped head over heels inside a wheel of light
    if (once('wheel')) { awk.wheel(V(), 10.5, TD - TW + 0.06, 0x9a3dff, 0.62, 1, a.f.spin); awk.wheel(V(), 6.4, TD - TW, 0xb45cff, 0.4, 1, a.f.spin); ctx.trail(a, 'legR', 2.4); ctx.trail2(a, 'armR', 2); ctx.say('rise', 1, 0.75); awk.billow(X, 8, 4, 10, 5, 0.9, 0, 4, 0.6); ctx.shake(0.4); }
    const n = Math.floor((t - TW) / 0.24); if (n !== m.w) { m.w = n; ctx.say('swingBig', 0.8, 0.8 + n * 0.15); ctx.hit(T, 2, false, a); }
    const u = seg(t, TW, TD), d = seg(t, TD, TI), h = 7.5 * out(Math.min(1, u * 1.5)) * (1 - d * d), w = TAU * 3 * (u * 0.6 + u * u * 0.4); A.set(X.x - f.x * 1.1, g + h, X.z - f.z * 1.1); a.spinX = w; a.yaw = m.yaw;
    const c = Math.cos(w), s = Math.sin(w); T.pos.set(A.x + f.x * 2.4 * c, Math.max(g, g + h - 2.4 * s * (1 - d)), A.z + f.z * 2.4 * c); T.spinX = w; T.yaw = m.yaw + Math.PI; T.override = limp;
    a.override = (P) => { P.torso.x = 0.45; P.armL.x = P.armR.x = -1.65; P.armL.z = -0.15; P.armR.z = 0.15; P.armL.pz = P.armR.pz = 0.4; P.legL.x = -1; P.legL.b = 1.5; P.legR.x = 0.35; P.legR.b = 0.2; };
    ctx.cine(look(X, g + 3.5 + h * 0.6, behind(m) + 0.1 * m.side, 0.06, 15.5, 66)); return false;
  }
  if (once('impact')) {
    ctx.trailEnd(); const p = m.I = V(X.x + f.x * 1.4, g, X.z + f.z * 1.4); ctx.hit(T, 18, true, a); crater(p, g, 1.25, ctx, false); awk.plates(p, 7, 1.15, 4.2); awk.fan(p, 24, 0.36, 0xf0dcff); awk.column(p, 4, 46, 0.45, 0xb46cff); awk.billow(p, 12, 6, 16, 7, 1.5, 3, 4, 0.85); awk.billow(p, 7, 3, 8, 6, 0.9, 0, 5, 0.7);
    splash(a, p, 14, 8, T, ctx); ctx.flash(0.75); ctx.slowmo(0.25, 0.4);
  }
  const o = 1 - ease(seg(t, TE - 0.3, TE)), lx = m.I.x + f.x, lz = m.I.z + f.z; A.x = X.x - f.x * 1.1; A.z = X.z - f.z * 1.1; A.y = ctx.ground(A.x, A.z); a.spinX = 0; a.yaw = m.yaw; T.spinX = 0; T.lie = 1; T.pos.set(lx, ctx.ground(lx, lz), lz); T.override = limp;
  a.override = (P) => { P.bob = -1.15 * o; P.torso.x = 0.8 * o; P.head.x = -0.5 * o; P.armR.x = -0.75 * o; P.armR.b = 0.05; P.armR.z = 0.1 * o; P.armL.x = 0.7 * o; P.armL.z = 0.8 * o; P.legL.x = -1.35 * o; P.legR.x = 1.1 * o; };
  if (t < TE - 0.2) ctx.cine(look(X, g + 3, behind(m), 0.2, 16, 68)); else ctx.cine(null);
  if (t < TE) return false; floor(a, T, ctx); finish(a, m); return true;
}

// ---------- awakened 3: Dragon Maw ----------
const HOPS = [[30, 0], [19, 2.2], [9.5, -1.6], [3.1, 0]];
export function stepMaw(m, a, dt, ctx, once) {
  let t = m.t; const { fx, mfx, awk } = ctx, A = a.pos, T = m.T, f = m.f; if (!T) return miss(m, a, ctx, once);
  const T1 = 0.36, T2 = 1.12, T3 = 1.3, T4 = 2.25, T5 = 2.85, T6 = 3.6, TB = T6 + 2.74, TE = TB + 1.15;
  if (!m.X) { m.X = m.a0.clone().lerp(T.pos, 0.5); m.gx = ctx.ground(m.X.x, m.X.z); m.E = inside(m.X.clone().addScaledVector(f, 36), ctx); }
  const X = m.X, g = m.gx, E = m.E;
  if (t < T1) {                                // sinks down, the floor starts to crack
    if (once('charge')) { fx.glow(a.f.spin, T1, 4); mfx.coil(a.f.spin, T1 + 0.1, 1.1); fx.cracks(A, 1.2); }
    const u = ease(t / T1), j = Math.sin(t * 90) * 0.03 * u; T.override = rocked(0, 0.4 * u);
    a.override = (P) => { P.bob = -1.35 * u; P.torso.x = 0.85 * u + j; P.head.x = -0.4 * u; P.armL.x = P.armR.x = 0.4 * u; P.armL.z = 0.7 * u; P.armR.z = -0.7 * u; P.armL.b = P.armR.b = 0.5; P.legL.x = -1.25 * u; P.legR.x = 1.05 * u; P.legL.z = 0.2; P.legR.z = -0.2; };
    ctx.shake(0.12); ctx.cine(look(A, g + 3.6, behind(m), 0.22, 14, 64)); return false;
  }
  if (t < T3) {                                // the ground bursts up under both of them and he snatches them out of the air
    if (once('burst')) {
      awk.raiseMound(X, 6.5, 2.2); awk.fan(X, 26, 0.42); awk.column(X, 4.2, 60, 0.7, 0xffffff); for (const [r, d] of [[9, 0.35], [14, 0.5], [20, 0.65]]) awk.dome(V(X.x, g + 1, X.z), r, d);
      mfx.blast(X, 20); mfx.shock(X, 26, 0.6); fx.big.whirl(X, 24, 0.7); fx.debris(X, 26, 1.5); fx.big.craterRocks(X, 14, 7, 11); awk.billow(X, 10, 7, 18, 6, 1.1, 2, 3, 0.8);
      ctx.hit(T, 6, false, a); ctx.flash(0.8); ctx.shake(1.4); ctx.hitstop(0.08); ctx.impact(); splash(a, X, 14, 8, T, ctx); m.ta = A.clone(); m.tt = T.pos.clone();
    }
    if (t > T1 + 0.28 && once('flip')) { awk.wheel(V(), 7.5, 0.5, 0xffffff, 0.14, 1, a.f.spin); ctx.trail(a, 'legR', 2); ctx.say('rise', 0.8, 0.9); }
    const u = seg(t, T1, T2), h = 6 + 6.5 * Math.sin(Math.PI * Math.min(1, u * 1.06)) + 1.2 * u, k = out(c01(u * 3)), gr = ease(seg(u, 0.25, 0.6)), w = ease(seg(t, T2 - 0.08, T3));
    A.set(lerp(m.ta.x, X.x - f.x * 1.3, k), g + h * k, lerp(m.ta.z, X.z - f.z * 1.3, k)); a.yaw = m.yaw; a.spinX = TAU * ease(seg(u, 0.22, 0.95));
    T.pos.set(lerp(lerp(m.tt.x, X.x + f.x * 2.6, k), X.x + f.x * 0.9, gr), g + lerp(h * 1.15 * k, h + 0.3, gr), lerp(lerp(m.tt.z, X.z + f.z * 2.6, k), X.z + f.z * 0.9, gr)); T.yaw = m.yaw + Math.PI; T.spinX = -1.2 * k * (1 - gr); T.lie = 0; T.override = limp;
    a.override = (P) => { P.torso.x = lerp(-0.2, 0.3, gr); P.armL.x = lerp(-2.4, -1.55, gr); P.armL.pz = 0.4 * gr; P.armL.b = 0.1; P.armR.x = lerp(-2.4, 0.9, Math.max(w, gr * 0.5)); P.armR.b = 1.3 * w; P.armR.z = -0.4 * w; P.torso.y = -0.7 * w; P.legL.x = -1.1; P.legL.b = 1.3; P.legR.x = 0.4; P.legR.b = 0.9; };
    ctx.cine(look(X, g + 6.5 + 2 * u, behind(m) + 0.25 * m.side, 0.14, 19, 68)); return false;
  }
  if (t < T4) {                                // one punch. The camera goes with them, tumbling through the dust
    if (once('punch')) {
      ctx.trailEnd(); a.spinX = 0; m.fl = T.pos.clone(); m.ay = A.y; const p = V(T.pos.x, T.pos.y + 2.4, T.pos.z); ctx.hit(T, 10, true, a); awk.rays(p, 0.34, 0x8a2dff); awk.star(p, 10, 0.4, 0x7a30ff); awk.dome(p, 9, 0.4); awk.tunnel(p, m.yaw, 30, 4, 0.5); fx.big.impact(p, 14, 0.4, 0xd9b0ff);
      ctx.say('heavy', 1, 0.85); ctx.say('slam', 0.8, 1.1); ctx.hitstop(0.14); ctx.shake(1.2); ctx.flash(0.3);
    }
    const F = m.fl, u = seg(t, T3, T4), k = 1 - (1 - u) ** 2.2, x = lerp(F.x, E.x, k), z = lerp(F.z, E.z, k), y = ctx.ground(x, z), v = Math.max(0, (u - 0.3) / 0.7) * 2.5;
    T.pos.set(x, u < 0.3 ? lerp(F.y, y + 0.2, (u / 0.3) ** 1.6) : y + Math.abs(Math.sin(Math.PI * v)) * 3.2 * (1 - u) ** 0.8, z); T.spinX = -TAU * 2.5 * (1 - (1 - u) ** 1.6); T.lie = 0.5; T.yaw = m.yaw + Math.PI + u * 1.2; T.override = limp;
    if (Math.random() < dt * 34 && u < 0.9) awk.puff(x + rnd(-2, 2) - f.x * 2, y + rnd(0.5, 4), z + rnd(-2, 2) - f.z * 2, f.x * 8 + rnd(-4, 4), rnd(1, 4), f.z * 8 + rnd(-4, 4), 1.6, rnd(3.5, 6), 1.1, Math.random() < 0.5 ? 2 : 3, 0.75);
    const sk = Math.floor(v); if (u > 0.3 && sk !== m.sk) { m.sk = sk; fx.debris(T.pos, 10, 0.8); fx.ring(T.pos, 7, 0.3, 0xffffff); fx.big.dust(T.pos, 6, 2, 10, 3.4); ctx.shake(0.45); ctx.say('land', 1, 0.8); }
    A.y = Math.max(ctx.ground(A.x, A.z), m.ay - 120 * Math.max(0, t - T3 - 0.1) ** 2);
    a.override = (P) => { P.torso.y = 0.8; P.torso.x = 0.3; P.armR.x = -1.75; P.armR.pz = 0.6; P.armR.b = 0.05; P.armL.x = 0.8; P.armL.z = 0.6; P.legL.x = -1; P.legR.x = 0.8; P.legL.b = 0.9; };
    if (t < T3 + 0.2) ctx.cine(look(X, g + 8, behind(m) + 0.25 * m.side, 0.1, 17, 68)); else ctx.cine({ ...look(T.pos, T.pos.y + 1.6, m.yaw + 0.75 * m.side, 0.1, 10.5, 64), cut: cutId(m, 'fly'), roll: 0.12 * m.side * (1 - u) });
    return false;
  }
  if (m.bit && !awk.ink.on && t < TB) m.t = t = TB; else if (m.bit && awk.ink.on && t >= TB) m.t = t = TB - 0.001;      // blast exactly when the art scene ends
  if (t < TB) {                                // they end up on one knee, facing back the way they came
    T.pos.copy(E); T.spinX = 0; T.lie = 0; T.yaw = m.yaw + Math.PI; const br = Math.sin(t * 7) * 0.04;
    T.override = (P) => { P.bob = -1.15; P.torso.x = 0.45 + br; P.head.x = -0.25; P.legL.x = -1.35; P.legR.x = 0.85; P.armL.x = -0.5; P.armR.x = -0.2; P.armL.b = 0.7; P.armR.b = 0.4; P.armL.z = 0.2; P.armR.z = -0.3; };
  }
  if (t < T5) {                                // over their shoulder: he is far off, then closer, then right there
    const n = Math.min(3, Math.floor(seg(t, T4 + 0.12, T5 - 0.02) * 3.4)), [d, sd] = HOPS[n], st = t * 9;
    if (n !== m.hop) { m.hop = n; A.set(E.x - f.x * d + f.z * sd, 0, E.z - f.z * d - f.x * sd); A.y = ctx.ground(A.x, A.z); if (n) { const p = V(A.x, A.y + 2.6, A.z); awk.star(p, 4.5, 0.22, 0x8a3dff); awk.claws(p, 0, 12, 0.35, 0.18, 4, 0.9); fx.burst(p, 10, 14, PURPLE); ctx.say('dash', 0.9, 1 + n * 0.15); ctx.shake(0.2 * n); } }
    a.yaw = m.yaw; a.spinX = 0; a.override = (P) => { P.torso.x = 0.12; P.head.x = 0.12; P.legL.x = -0.35 * Math.sin(st); P.legR.x = 0.35 * Math.sin(st); P.armL.z = 0.25; P.armR.z = -0.35; P.armR.x = -0.2; P.armL.b = 0.3; P.armR.b = 0.4; };
    ctx.cine({ ...look(V(E.x - f.x * 5, 0, E.z - f.z * 5), E.y + 3.2, m.yaw + 0.2 * m.side, 0.07, 11.5, 48), cut: cutId(m, 'walk') }); return false;
  }
  if (t < TB) {                                // right in their face. The fist catches fire, and everything goes purple
    if (once('wind')) { fx.glow(a.f.hand.R, T6 - T5 + 0.05, 3.4); ctx.say('charge', 1, 0.8); mfx.coil(a.f.hand.R, T6 - T5, 0.45); ctx.trail(a, 'armR', 1.6); }
    if (t >= T6 && once('bite')) { if (ctx.watching) { m.bit = true; awk.ink.play(); } ctx.say('heavy', 1, 0.7); ctx.say('roar', 1, 0.8); ctx.trailEnd(); ctx.hud(false); }
    if (t >= T6 + 0.64 && once('open')) ctx.say('roar', 1, 0.6); if (t >= T6 + 1.5 && once('stare')) ctx.say('charge', 0.8, 0.6); if (t >= T6 + 2.24 && once('snap')) { ctx.say('slam', 1, 1.2); ctx.say('ko', 0.8, 1.2); }
    const u = ease(seg(t, T5, T6 - 0.14)), s = seg(t, T6 - 0.12, T6), j = Math.sin(t * 95) * 0.025 * u; A.set(E.x - f.x * 3.1, 0, E.z - f.z * 3.1); A.y = ctx.ground(A.x, A.z); a.yaw = m.yaw;
    if (t < T6 && Math.random() < dt * (awk.low ? 14 : 30)) { const q = a.f.hand.R.getWorldPosition(V()); awk.puff(q.x, q.y, q.z, rnd(-2, 2), rnd(1, 4), rnd(-2, 2), 0.3, rnd(0.8, 1.5), 0.45, Math.random() < 0.4 ? 1 : 0, 0.8, 5); }
    a.override = (P) => { P.bob = -0.85 * u; P.by = -0.35 * u * (1 - s); P.torso.x = 0.35 + j; P.torso.y = lerp(-0.85 * u, 0.7, s); P.head.x = -0.15; P.head.y = lerp(0.9 * u, -0.4, s); P.armR.x = lerp(0.75 * u, -1.15, s); P.armR.b = lerp(1.7 * u, 0.05, s); P.armR.z = -0.25 * (1 - s); P.armR.pz = 0.7 * s; P.armL.x = -1 * u; P.armL.b = 0.9; P.armL.z = 0.1; P.legL.x = -1 * u; P.legR.x = 0.95 * u; };
    ctx.cine({ ...look(V(A.x + f.x * 0.9, 0, A.z + f.z * 0.9), A.y + 3.3 - 0.5 * u, m.yaw + lerp(0.95, 0.6, u) * m.side, 0.04, lerp(7.6, 5.4, u), 50), cut: cutId(m, 'face'), roll: 0.08 * m.side * u }); return false;
  }
  if (once('impact')) {                        // and they are gone
    const p = V(E.x, E.y + 2.6, E.z), B = V(E.x, 0, E.z), far = (q, y) => V(p.x + f.x * q, p.y + y, p.z + f.z * q); ctx.hud(true); ctx.hit(T, 30, true, a); m.road = [12, 26, 42].map((q) => inside(B.clone().addScaledVector(f, q), ctx));
    awk.tunnel(far(-2, 0), m.yaw, 75, 8, 1, 0xa65cff); awk.rays(far(40, 2), 0.3, 0xc7a0ff); awk.star(p, 13, 0.4, 0x7a30ff); awk.fan(B, 18, 0.35); awk.wheel(far(8, 1), 10, 0.6, 0xffffff, 0.12); awk.wheel(far(26, 2), 13, 0.8, 0xffffff, 0.1);
    mfx.blast(A, 18); mfx.shock(B, 26, 0.6); mfx.gale(a.f.spin, 0.5, 13, 0xffffff); fx.big.whirl(B, 24, 0.7); fx.debris(B, 26, 1.4); fx.cracks(B, 2); awk.billow(B, 8, 8, 26, 4.5, 0.8, 2, 2, 0.6); ctx.slam(B, 5, 1); fling(a, T, f, 105, 16, 3, ctx);
    for (const d of ctx.others) if (open(d, T)) { const dx = d.pos.x - E.x, dz = d.pos.z - E.z, al = dx * f.x + dz * f.z; if (al > -4 && al < 60 && Math.abs(dx * f.z - dz * f.x) < 8) { ctx.hit(d, 20, true, a); fling(a, d, f, 70, 22, 2.4, ctx); } }
    ctx.flash(1); ctx.shake(1.7); ctx.hitstop(0.1); ctx.say('slam', 1, 0.75);
  }
  m.road.forEach((q, i) => { if (t > TB + 0.06 + i * 0.09 && once('road' + i)) { ctx.slam(V(q.x, 0, q.z), 4.4, 0.8); fx.debris(q, 12, 1); fx.big.impact(V(q.x, q.y + 1, q.z), 8, 0.3); awk.billow(q, 5, 4, 12, 3.6, 0.9, 2, 3, 0.6); ctx.shake(0.8); } });
  const o = 1 - ease(seg(t, TE - 0.35, TE)); a.spinX = 0; A.y = ctx.ground(A.x, A.z);
  a.override = (P) => { P.bob = -0.8 * o; P.torso.x = 0.4 * o; P.torso.y = 0.75 * o; P.head.y = -0.6 * o; P.armR.x = -1.7 * o; P.armR.pz = 0.6 * o; P.armR.b = 0.05; P.armL.x = 0.85 * o; P.armL.z = 0.5 * o; P.armL.b = 0.5; P.legL.x = -1.05 * o; P.legR.x = 1 * o; };
  if (t < TE - 0.25) ctx.cine({ ...look(A, A.y + 4, behind(m) + 0.12 * m.side, 0.13, 13, 76), cut: cutId(m, 'out') }); else ctx.cine(null);
  if (t < TE) return false; finish(a, m); return true;
}

// ---------- the awakening ----------
// Purple smoke swallows him, a dragon's face forms in it, it roars at the camera, climbs into the sky,
// turns over and dives back into him.
const DIVE = [[-7.8, 31.8], [-6, 42], [5, 38], [0, 2]];          // [along, up] points of the curve the dive follows
const bez = (k, i) => { const q = 1 - k; return q ** 3 * DIVE[0][i] + 3 * q * q * k * DIVE[1][i] + 3 * q * k * k * DIVE[2][i] + k ** 3 * DIVE[3][i]; };
const bezDir = (k, i) => { const q = 1 - k; return 3 * q * q * (DIVE[1][i] - DIVE[0][i]) + 6 * q * k * (DIVE[2][i] - DIVE[1][i]) + 3 * k * k * (DIVE[3][i] - DIVE[2][i]); };
export function stepAwaken(m, a, dt, ctx, once) {
  const { fx, mfx, awk } = ctx, t = m.t, A = a.pos, f = m.f, g = m.g, S1 = 0.85, S2 = 1.5, S3 = 2.15, S4 = 3, S5 = 3.95, TB = 4.6, TE = 6.75, D = awk.dragon, low = awk.low, at = (b, y, s = 0) => V(A.x + f.x * b + f.z * s, g + y, A.z + f.z * b - f.x * s);
  const every = (rate, fn) => { m.sm = (m.sm || 0) + dt * rate; while (m.sm > 1) { m.sm--; fn(); } };
  if (once('gather')) { ctx.hud(false); mfx.coil(a.f.spin, 0.5, 1.2); fx.glow(a.f.spin, 0.8, 5); fx.ring(A, 9, 0.5, PURPLE); mfx.blast(A, 12, 0xd9c2ff); ctx.say('charge', 1, 0.6);
    for (const d of ctx.others) if (open(d, null)) { const dx = d.pos.x - A.x, dz = d.pos.z - A.z, al = dx * f.x + dz * f.z, sd = dx * f.z - dz * f.x; if (Math.hypot(dx, dz) < 34 && al > -6) fling(a, d, V(f.z * (sd < 0 ? -1 : 1), 0, -f.x * (sd < 0 ? -1 : 1)), 46, 20, 1.6, ctx); }   // the first gust clears the front of him
  }
  // smoke: pours out around him, then hangs behind the dragon's head like a mane
  if (t < S1) {
    every(low ? 24 : 52, () => { const w = Math.random() * TAU, q = rnd(0.5, 4), c = Math.cos(w), s = Math.sin(w), k = rnd(6, 24); awk.puff(A.x + c * q, g + 1 + rnd(0, 5), A.z + s * q, c * k, rnd(2, 16), s * k, 1.6, rnd(6, 10.5), rnd(0.75, 1.15), Math.random() < 0.22 ? 1 : 0, 1, 3); });
    if (Math.random() < dt * 40) fx.burst(V(A.x, g + rnd(1, 7), A.z), 4, 14, PALE, 6); ctx.shake(0.25);
  } else if (t < S4) every(low ? 8 : 20, () => { const s = (Math.random() < 0.5 ? -1 : 1) * rnd(3, 9), b = at(-9 + rnd(-3, 2), rnd(1, 13), s); awk.puff(b.x, b.y, b.z, f.z * s * 0.7, rnd(0, 3), -f.x * s * 0.7, 2, rnd(4, 6.5), rnd(0.7, 1.1), Math.random() < 0.15 ? 1 : 0, 0.85, 1); });
  if (t > S1 - 0.15 && t < TB) {
    if (once('form')) { const tail = []; for (let i = 0; i < 62; i++) tail.push(at(-4 - i * 1.35, 5.5 - i * 0.85)); D.start(tail); }
    let p, d, s, jaw = 0, eye = 1, al = 1, hot = 0;
    if (t < S3) { const u = ease(seg(t, S1 - 0.15, S2)), k = ease(seg(t, S2, S3)); p = at(lerp(-4, -6.5, u) + 0.5 * k, lerp(4.6, 6.8, u) + 1.4 * k); d = f.clone().setY(lerp(-0.12, -0.2, k)); s = lerp(2.1, 3.7, u) + 0.7 * k; al = seg(t, S1 - 0.15, S1 + 0.35); eye = t < S1 + 0.3 ? 0 : Math.min(1, (t - S1 - 0.3) * 6) * (0.8 + 0.2 * Math.sin(t * 20)); hot = 0.5 * (1 - u); }
    else if (t < S4) { const u = seg(t, S3, S4), o = out(c01(u * 5)); p = at(-6 + 3.2 * o, 8.2 + 2.6 * o); d = f.clone().setY(-0.2 + 0.1 * o); s = 4.4 + 0.5 * o; jaw = (o + Math.sin(t * 46) * 0.04) * (1 - 0.5 * ease(seg(u, 0.82, 1))); hot = 0.35 * (1 - u); }
    else if (t < S5) { const u = ease(seg(t, S4, S5)); p = at(-2.8 - 5 * u, 10.8 + 21 * u); d = f.clone().multiplyScalar(1 - 0.8 * u).setY(-0.1 + 1.4 * u); s = 4.9; jaw = 0.5 + 0.35 * Math.sin(Math.PI * u); }
    else { const u = seg(t, S5, TB), k = u * u * 0.6 + u * 0.4; p = at(bez(k, 0), bez(k, 1)); d = f.clone().multiplyScalar(bezDir(k, 0)).setY(bezDir(k, 1)).normalize(); s = 4.9 - 1.2 * u; jaw = 0.3 + 0.6 * u; hot = u * 0.6; }
    p.x += Math.sin(t * 31) * 0.08; p.y += Math.cos(t * 27) * 0.08; D.set(p, d, s, jaw, eye, al, hot);
  }
  if (t > S1 + 0.35 && once('eyes')) { ctx.say('charge', 0.7, 1.5); ctx.shake(0.3); }
  if (t > S3 && once('roar')) { ctx.say('roar', 1, 0.8); ctx.shake(1); ctx.flash(0.25); fx.big.dust(A, 14, 5, 30, 6); mfx.shock(A, 34, 0.8, 0xffffff); splash(a, A, 15, 2, null, ctx); }
  if (t > S3 && t < S4 - 0.1) {                // rings of wind and dust blown at the camera
    const n = Math.floor((t - S3) / 0.2); if (n !== m.rn) { m.rn = n; awk.wheel(at(6, 8), 22, 0.7, 0xf3efe4, 0.12, n % 2 ? 1 : -1); if (n % 2 === 0) awk.dome(at(0, 8), 26, 0.6); }
    if (Math.random() < dt * 40) { const s = rnd(-12, 12), b = at(2, rnd(0.5, 3), s); awk.puff(b.x, b.y, b.z, f.x * 18 + f.z * s * 2, rnd(0, 3), f.z * 18 - f.x * s * 2, 1, rnd(2.5, 4.5), 0.8, 2, 0.6); } ctx.shake(0.45);
  }
  if (t > S4 && once('climb')) { ctx.say('rise', 1, 0.6); fx.big.dust(at(-8, 0), 10, 4, 14, 5); }
  if (t > S5 && once('dive')) { ctx.say('dash', 1, 0.5); ctx.say('roar', 0.8, 1.2); }
  if (t > TB && once('land')) {
    D.hide(); ctx.awake(); mfx.gale(a.f.spin, 0.75, 30, 0xb48cff); mfx.blast(A, 26, 0xf0e2ff); mfx.shock(A, 40, 0.8, 0xe2ccff); awk.dome(V(A.x, g + 1, A.z), 24, 0.7, 0xe2ccff); awk.fan(A, 24, 0.4); awk.wheel(V(A.x, g + 3, A.z), 40, 0.95, 0xcdb2ff, 0.94); awk.wheel(V(A.x, g + 5, A.z), 26, 0.8, 0xffffff, 0.5); awk.wheel(V(A.x, g + 4, A.z), 46, 1, 0xa87cff, 0.35); fx.big.whirl(A, 28, 0.8); fx.ring(A, 30, 0.6, 0xffffff); fx.big.impact(V(A.x, g + 2, A.z), 20, 0.6, 0xe6ccff); fx.cracks(A, 2); fx.burst(V(A.x, g + 2, A.z), 40, 30, HOT, 10);
    const n = low ? 14 : 34; for (let i = 0; i < n; i++) { const w = i / n * TAU * 2 + rnd(-0.2, 0.2), q = i % 2 ? rnd(12, 18) : rnd(20, 30), c = Math.cos(w), s = Math.sin(w); awk.puff(A.x + c * q * 0.5, g + rnd(0, 4), A.z + s * q * 0.5, c * q * 1.5, rnd(0.5, 3), s * q * 1.5, 3, rnd(6, 11), i % 2 ? rnd(0.7, 1.1) : rnd(1.7, 2.5), i % 5 ? 0 : 1, 0.75, 0.6); }
    ctx.flash(1); ctx.shake(1.8); ctx.hitstop(0.12); ctx.impact(); ctx.say('slam', 1, 0.7); ctx.say('heavy', 1, 0.6); splash(a, A, 18, 4, null, ctx); fx.glow(a.f.spin, 1.2, 6);
  }
  // him: braced under it, then down on one knee as it hits, then up with fists clenched
  const j = Math.sin(t * 70) * 0.02; A.y = g; a.yaw = m.yaw;
  if (t < TB) { const u = ease(seg(t, 0, 0.4)), k = ease(seg(t, S3 - 0.2, S3 + 0.1)); a.override = (P) => { P.bob = lerp(-1 * u, -0.25, k); P.torso.x = lerp(0.6 * u, -0.25, k) + j; P.head.x = lerp(0.3 * u, -0.4, k); P.armL.x = P.armR.x = lerp(-0.9 * u, 0.35, k); P.armL.z = lerp(-0.4 * u, 0.85, k); P.armR.z = -P.armL.z; P.armL.b = P.armR.b = lerp(1.6 * u, 0.6, k); P.legL.x = -0.6 * u; P.legR.x = 0.5 * u; P.legL.z = 0.18; P.legR.z = -0.18; }; }
  else { const u = 1 - ease(seg(t, TB + 0.45, TB + 0.95)), o = 1 - ease(seg(t, TE - 0.35, TE)), n = 0.28 * (1 - u); a.override = (P) => { P.bob = -1.2 * u - 0.12 * o; P.torso.x = 0.8 * u - 0.08 * o * (1 - u) + j * 0.6; P.head.x = 0.35 * u + 0.1 * (1 - u) * o; P.armR.x = -0.5 * u; P.armL.x = 0.4 * u; P.armL.z = 0.1 + (0.5 * u + n) * o; P.armR.z = -0.1 - (0.2 * u + n) * o; P.armL.b = P.armR.b = 0.25 + 0.2 * o; P.legL.x = -1.35 * u - 0.12 * o; P.legR.x = 1.05 * u + 0.14 * o; P.legL.z = 0.13 * o; P.legR.z = -0.13 * o; }; }
  // camera: in front of him, up with the dragon, high above for the dive, then low and close on him
  const yw = m.yaw + 0.16 * m.side, shot = (y, yaw, pitch, dist, fov, roll = 0) => ctx.cine({ ...look(A, g + y, yaw, pitch, dist, fov), cut: cutId(m, 'front'), roll });
  if (t < S1) shot(3.6, yw, 0.06, lerp(13, 19, t / S1), 60);
  else if (t < S3) shot(5.5, yw, 0.03, lerp(24, 28, seg(t, S1, S3)), 58);
  else if (t < S4) shot(8.4, yw, 0, 29, 60, Math.sin(t * 40) * 0.008);
  else if (t < S5 - 0.12) shot(lerp(12, 22, seg(t, S4, S5)), yw + 0.35 * m.side, -0.36, 34, 68);
  else if (t < TB + 0.12) shot(lerp(16, 3, ease(seg(t, S5, TB))), yw + 0.55 * m.side, lerp(0.5, 1.12, seg(t, S5, TB)), 50, 62);
  else if (t < TB + 0.9) shot(3, yw, lerp(1.12, 0.07, ease(seg(t, TB + 0.12, TB + 0.75))), lerp(34, 12, seg(t, TB + 0.12, TB + 0.8)), 62);
  else if (t < TE - 0.45) shot(3.1, yw, 0.04, 10.5, 54); else ctx.cine(null);
  if (t > TE - 0.5 && once('hud')) ctx.hud(true);
  if (t < TE) return false; finish(a, m); return true;
}
