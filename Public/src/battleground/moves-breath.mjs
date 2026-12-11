// The two biggest awakened attacks.
//   Last Breath     his heart catches fire. He burns a line through the square, sends them into the clouds, goes up after
//                   them through a ring of flame, and brings them back down as a falling star
//   Dragon Extract  he pulls the dragon out of himself. It takes them into the sky, winds round him while he loads
//                   everything into one point, and the three of them come down through the square
// ctx.brt = the BreathFX effects, ctx.grade = redraw this player's own picture (only for whoever is in the move).
import { PALE } from './fx.mjs?v=14';
import { c01, ease, out, lerp, seg, V, TAU, HOT, fling, splash, crater, finish, rocked, limp } from './move-util.mjs?v=3';

const rnd = (a, b) => a + Math.random() * (b - a), UP = V(0, 1, 0), FIRE = 0xff5a14, EMBER = 0xffa040, RED = 0xff2a12;
let cutN = 100000; const cutId = (m, k) => (m.cuts = m.cuts || {})[k] || (m.cuts[k] = cutN++);
const inside = (p, ctx) => { ctx.collide(p); p.y = ctx.ground(p.x, p.z); return p; };
const tick = (m, key, t, iv) => { const n = Math.floor(t / iv); if (n === m[key]) return false; m[key] = n; return true; };
const film = (ctx, m, key, from, to, fov, k, roll = 0) => { const d = from.clone().sub(to), n = d.length() || 1; ctx.cine({ look: to, yaw: Math.atan2(d.x, d.z), pitch: Math.asin(d.y / n), dist: n, fov, roll, cut: cutId(m, key), k, free: true }); };
const around = (o, f) => (b, y = 0, s = 0) => V(o.x + f.x * b + f.z * s, o.y + y, o.z + f.z * b - f.x * s);
const bez = (P, k) => { const q = 1 - k; return P[0].clone().multiplyScalar(q ** 3).addScaledVector(P[1], 3 * q * q * k).addScaledVector(P[2], 3 * q * k * k).addScaledVector(P[3], k ** 3); };
// the spot on his chest where the core sits
const chest = (a, o = 0.55) => a.f.j.torso.localToWorld(V(-0.3, 1.05, o));
// flames thrown off something. n a second
const embers = (ctx, dt, p, n, spread, up, size, tone = 4) => { const { awk } = ctx; if (Math.random() < dt * n * (awk.low ? 0.4 : 1)) awk.puff(p.x + rnd(-spread, spread), p.y + rnd(-spread, spread) * 0.6, p.z + rnd(-spread, spread), rnd(-4, 4), up * rnd(0.6, 1.3), rnd(-4, 4), size * 0.35, size * rnd(0.8, 1.2), 0.5, tone, 0.95, 3); };
const face = (p, q) => Math.atan2(q.x - p.x, q.z - p.z);

// ---- poses ----
const LIMBS = ['torso', 'head', 'armL', 'armR', 'legL', 'legR'], AX = ['x', 'y', 'z', 'b', 'pz'];
// from one pose to another, u = how far
const blend = (A, B, u) => (P) => {
  if (u <= 0) { A(P); return; } if (u >= 1) { B(P); return; }
  A(P); const k = { bob: P.bob, bx: P.bx }, s = LIMBS.map((n) => AX.map((v) => P[n][v])); P.bob = P.bx = 0; for (const n of LIMBS) for (const v of AX) P[n][v] = 0;
  B(P); P.bob = lerp(k.bob, P.bob, u); P.bx = lerp(k.bx, P.bx, u); LIMBS.forEach((n, i) => AX.forEach((v, q) => { P[n][v] = lerp(s[i][q], P[n][v], u); }));
};
const REST = () => {};
const clutch = (j) => (P) => { P.bob = -0.55; P.bx = 0.08; P.torso.x = 0.3 + j; P.torso.y = -0.42; P.head.x = 0.12; P.head.y = 0.42; P.armR.x = 0.75; P.armR.z = -0.75; P.armR.b = 1.5; P.armL.x = -0.35; P.armL.z = 0.55; P.armL.b = 1.25; P.legL.x = -0.75; P.legL.b = 0.55; P.legR.x = 0.65; P.legR.b = 0.25; P.legL.z = 0.16; P.legR.z = -0.2; };
const roarOut = (j) => (P) => { P.bob = -0.35; P.bx = -0.16; P.torso.x = -0.3 + j; P.torso.y = 0.1; P.head.x = -0.35; P.armL.x = 0.5; P.armR.x = 0.5; P.armL.z = 1.15; P.armR.z = -1.15; P.armL.b = P.armR.b = 0.5; P.legL.x = -0.7; P.legR.x = 0.6; P.legL.b = 0.5; P.legR.b = 0.25; P.legL.z = 0.2; P.legR.z = -0.22; };
const spinLow = (P) => { P.bob = -1.05; P.torso.x = 0.55; P.torso.y = 0.5; P.head.x = -0.3; P.armR.x = -0.7; P.armR.z = -1.25; P.armL.x = -0.5; P.armL.z = 1.35; P.armL.b = P.armR.b = 0.15; P.legL.x = -1.15; P.legL.b = 1; P.legR.x = 0.75; P.legR.b = 0.5; P.legR.z = -0.35; };
const glide = (w) => (P) => { P.torso.x = 0.25; P.head.x = -0.75; P.armR.x = 0.95 + w; P.armR.z = -0.5; P.armR.b = 0.25; P.armL.x = 0.8 - w; P.armL.z = 0.55; P.armL.b = 0.3; P.legL.x = 0.35 + w; P.legR.x = 0.1 - w; P.legL.b = 0.5; P.legR.b = 0.9; };
const uppercut = (u) => (P) => { const k = out(u); P.bob = lerp(-1.1, 0.1, k); P.bx = -0.1 * k; P.torso.x = lerp(0.55, -0.25, k); P.torso.y = lerp(-1, 0.75, k); P.head.x = -0.4 * k; P.armR.x = lerp(0.6, -2.95, k); P.armR.z = lerp(-0.3, 0.12, k); P.armR.b = lerp(1.3, 0.05, k); P.armR.pz = 0.3 * k; P.armL.x = lerp(-0.8, 0.7, k); P.armL.z = 0.45; P.armL.b = 1; P.legL.x = lerp(-1, -0.3, k); P.legL.b = lerp(0.9, 0.2, k); P.legR.x = lerp(0.8, 0.35, k); };
const watching = (P) => { P.torso.x = -0.12; P.head.x = -0.75; P.armR.x = -0.2; P.armR.z = -0.3; P.armR.b = 0.5; P.armL.x = 0.15; P.armL.z = 0.35; P.armL.b = 0.4; P.legL.x = -0.3; P.legR.x = 0.35; P.legL.b = 0.2; };
const soar = (w) => (P) => { P.torso.x = -0.18; P.head.x = -0.45; P.armL.z = 1.3 + w; P.armR.z = -1.3 - w; P.armL.x = P.armR.x = 0.15; P.armL.b = P.armR.b = 0.2; P.legL.x = -0.35; P.legL.b = 0.95; P.legR.x = 0.12; P.legR.b = 0.3; };
const fistUp = (w) => (P) => { P.torso.x = -0.1; P.torso.y = 0.35; P.head.x = -0.35; P.armR.x = -3.05; P.armR.b = 0.02; P.armR.pz = 0.3; P.armL.x = 0.6; P.armL.z = 0.6 + w; P.armL.b = 1; P.legL.x = 0.15 + w; P.legR.x = 0.35 - w; P.legL.b = 0.4; P.legR.b = 0.8; };
const spear = (w) => (P) => { P.head.x = -0.6; P.torso.x = 0.06; P.armR.x = -2.95; P.armR.b = 0.02; P.armR.pz = 0.35; P.armL.x = -2.6; P.armL.z = 0.22; P.armL.b = 0.35; P.legL.x = 0.2 + w; P.legR.x = 0.05 - w; P.legL.b = 0.35; P.legR.b = 0.7; };
// one knee down, the fist still in the floor
const planted = (j) => (P) => { P.bob = -1.4; P.bx = 0.1; P.torso.x = 0.72 + j; P.torso.y = 0.3; P.head.x = 0.1; P.armR.x = -1.1; P.armR.z = -0.1; P.armR.b = 0.03; P.armL.x = 0.7; P.armL.z = 0.7; P.armL.b = 0.5; P.legL.x = -1.5; P.legL.b = 1.35; P.legR.x = 1.05; P.legR.b = 0.95; P.legL.z = 0.2; P.legR.z = -0.2; };
// folded up round something he is holding in
const drained = (j) => (P) => { P.bob = -1.35; P.torso.x = 0.85 + j; P.head.x = 0.35; P.armL.x = -0.95; P.armR.x = -0.95; P.armL.z = -0.5; P.armR.z = 0.5; P.armL.b = P.armR.b = 1.75; P.legL.x = -1.35; P.legL.b = 1.3; P.legR.x = 0.95; P.legR.b = 0.95; P.legL.z = 0.2; P.legR.z = -0.2; };
const tucked = (j) => (P) => { drained(j)(P); P.bob = 0; P.torso.x = 0.5 + j; P.head.x = 0.15; P.legL.x = -0.9; P.legR.x = 0.1; };
const point = (P) => { roarOut(0)(P); P.armR.x = -1.65; P.armR.z = 0; P.armR.b = 0.05; P.armR.pz = 0.3; P.torso.y = 0.6; P.torso.x = 0.25; P.head.y = -0.5; P.head.x = -0.1; P.armL.x = 0.7; P.armL.z = 0.6; };

// ---------- awakened 4: Last Breath ----------
const BEATS = [0.75, 1.2, 1.55, 1.8, 1.96];
export function stepBreath(m, a, dt, ctx, once) {
  if (!m.T) return breathMiss(m, a, dt, ctx, once);
  const { fx, mfx, awk, brt, H } = ctx, t = m.t, A = a.pos, T = m.T, f = m.f, W = mfx.spin, sd = m.side, D = awk.dragon;
  const TI = 2.1, TS = 2.72, TD = 3.5, TU = 4.45, TK = 5.35, TV = 6.05, TP = 6.8, TF = 7.75, TG = 8.6, TB = 9.05, TX = 10.3, TN = 11.05, TE = 12.5;
  if (!m.Y) { m.X = m.a0.clone(); m.Y = inside(m.X.clone().addScaledVector(f, 34), ctx); m.len = Math.hypot(m.Y.x - m.X.x, m.Y.z - m.X.z); m.gy = m.Y.y; m.G = inside(m.Y.clone().addScaledVector(f, 10), ctx); ctx.hud(false); }
  const X = m.X, Y = m.Y, G = m.G, g = m.g, at = around(V(X.x, g, X.z), f), yt = around(V(Y.x, m.gy, Y.z), f), gt = around(G, f), j = Math.sin(t * 78) * 0.02;

  // ---- his heart stops, the world goes grey, and it catches ----
  if (t < TS) {
    const u = ease(seg(t, 0, 0.4)), ig = out(seg(t, TI, TI + 0.16)), beat = Math.max(0, ...BEATS.map((b) => (t > b ? Math.exp(-(t - b) * 9) : 0))), hot = ease(seg(t, 1.3, TI - 0.05));
    if (once('start')) { ctx.grade(1, 1, 6); ctx.say('charge', 0.7, 0.5); }
    BEATS.forEach((b, i) => { if (t > b && once('beat' + i)) { ctx.say('land', 1, 0.45); ctx.say('hit', 0.35 + i * 0.1, 0.4); ctx.shake(0.12 + i * 0.06); } });
    a.yaw = m.yaw; A.copy(X); A.y = ctx.ground(A.x, A.z); a.override = t < TI ? blend(REST, clutch(j * (0.3 + hot)), u) : blend(clutch(0), roarOut(j), ig);
    if (t < TI + 0.3) brt.core(chest(a), (0.85 + 0.35 * beat + 0.75 * hot) * (1 + 1.6 * ig), hot, u * (1 - ig)); if (hot > 0.2) embers(ctx, dt, chest(a, 0.7), 26 * hot, 0.35, 5, 0.9);
    { const k = out(seg(t, TI, TI + 0.5)), q = m.p0; T.pos.set(lerp(q.x, Y.x, k), 0, lerp(q.z, Y.z, k)); T.pos.y = ctx.ground(T.pos.x, T.pos.z); T.yaw = m.yaw + Math.PI; T.override = rocked(t > TI ? Math.floor(t * 6) : 0, t > TI ? 1.1 * (1 - 0.6 * k) : 0.15); }
    if (t > TI && once('ignite')) {
      ctx.grade(2, 1, 9, { snap: true }); ctx.grade(2, 0, 3.4); ctx.flash(0.5); ctx.shake(1.4); ctx.hitstop(0.07); ctx.say('slam', 1, 0.8); ctx.say('roar', 0.8, 1.25); brt.shell(V(A.x, A.y + 3, A.z), 7, 0.5); brt.wall(A, 9, 9, 0.7); mfx.blast(A, 20, 0xffc890); mfx.shock(A, 36, 0.6, 0xffd9b0); fx.ring(A, 18, 0.5, EMBER); fx.burst(V(A.x, A.y + 3, A.z), 40, 30, FIRE, 10); fx.cracks(A, 1.7); fx.big.dust(A, 8, 3, 18, 4); fx.glow(a.f.spin, TU - TI, 5);
      for (const d of ctx.others) if (d !== T && !d.ko && !d.locked && !(d.down > 0) && !(d.guard > 0)) { const dx = d.pos.x - A.x, dz = d.pos.z - A.z, r = Math.hypot(dx, dz) || 1; if (r < 24) fling(a, d, V(dx / r, 0, dz / r), 40, 20, 1.5, ctx); }
    }
    // round from his back to his chest, then hold on the core while it beats
    if (t < TI + 0.1) { const k = ease(seg(t, 0, 0.62)), z = ease(seg(t, 0.6, TI)), w = lerp(2.4, 0.42, k) * sd, r = lerp(8.5, lerp(4.4, 3.1, z), k), c = chest(a, 0); c.y += lerp(0, 0.42 - 0.2 * z, k); film(ctx, m, 'core', V(A.x + f.x * Math.cos(w) * r + f.z * Math.sin(w) * r, A.y + lerp(3.6, 2.5, k), A.z + f.z * Math.cos(w) * r - f.x * Math.sin(w) * r), c, lerp(60, 50 - 5 * beat, k), t < 0.05 ? 99 : 14, lerp(0, -0.13, k) * sd); }
    else { const k = seg(t, TI + 0.1, TS); film(ctx, m, 'core', at(lerp(4.4, 7.5, k), lerp(1.7, 1.2, k), lerp(1.2, 2.4, k) * sd), V(A.x, A.y + 3.4, A.z), lerp(54, 62, k), 13, -0.1 * sd); }
    return false;
  }
  // ---- it winds up round him ----
  if (t < TD) {
    const u = seg(t, TS, TD), k = u * u; if (once('wind')) { brt.shell(V(), 6.5, TD - TS + 0.25, 0, a.f.spin); ctx.trail(a, 'armR', 2.6, FIRE); ctx.trail2(a, 'armL', 2.2, EMBER); ctx.say('rise', 1, 0.6); ctx.say('charge', 0.9, 0.9); }
    if (u > 0.35 && once('wind2')) { brt.shell(V(), 9.5, (TD - TS) * 0.65 + 0.2, 0, a.f.spin); brt.wall(A, 7, 6, 0.6); ctx.say('rise', 1, 0.9); }
    A.copy(X); A.y = ctx.ground(A.x, A.z); a.yaw = m.yaw + TAU * 4 * (u * 0.3 + k * 0.7); a.override = spinLow; T.pos.copy(Y); T.override = rocked(0, 0.4); ctx.shake(0.25 + 0.4 * u);
    if (tick(m, 'sw', t, 0.085)) { const n = m.sw; mfx.slash(V(A.x, A.y + 2 + (n % 3), A.z), n * 2.1, 6 + 3 * u, [0.4, -0.5, 0.1][n % 3], 0.24, n % 2 ? FIRE : EMBER); W.wave(V(A.x, A.y + 0.6, A.z), UP, 2, 8 + 7 * u, 0.32, n % 2 ? 0xffffff : 0xff6a1e); fx.burst(V(A.x, A.y + 1.5, A.z), 8, 20, n % 2 ? EMBER : FIRE, 8); fx.big.dust(A, 2, 2, 14, 3); }
    embers(ctx, dt, V(A.x, A.y + 2, A.z), 40, 4 + 2 * u, 9, 2.6); film(ctx, m, 'wind', at(lerp(-17, -13, u), lerp(5, 3, u), lerp(4, 1.5, u) * sd), V(A.x + f.x * 4, A.y + 3.2, A.z + f.z * 4), lerp(58, 72, u), 10); return false;
  }
  // ---- straight down the middle, the floor burning behind him ----
  if (t < TU) {
    const u = seg(t, TD, TU - 0.1), k = u * 0.55 + u * u * 0.45, b = lerp(0, m.len - 3.4, Math.min(1, k)), p = at(b); A.set(p.x, ctx.ground(p.x, p.z) + 0.25, p.z); a.yaw = m.yaw; a.spinX = lerp(1.15, 0.55, seg(u, 0.75, 1)); a.override = glide(Math.sin(t * 30) * 0.12); T.pos.copy(Y); T.override = rocked(0, 0.35 + 0.3 * u);
    if (once('dash')) { ctx.say('dash', 1, 0.6); ctx.say('slam', 0.8, 1.2); ctx.shake(1); ctx.flash(0.25); mfx.blast(A, 14, 0xffb060); awk.tunnel(at(-2, 3), m.yaw, m.len + 10, 6, 0.6, 0xff7a2a); brt.ball(at(-1, 2.5), 7, 0.5); fx.debris(A, 14, 1); }
    const c = V(A.x, A.y + 2.4, A.z); brt.comet(c, f, 2.5, 1.5); brt.tunnel(at(b - 22, 3), at(b + 34, 3), 8.5, 0.95, 0, 0.56, 1);
    if (tick(m, 'gr', t, 0.04)) { const s = m.gr % 2 ? 1 : -1, q = at(b - 2, 0, s * rnd(1, 3)); q.y = ctx.ground(q.x, q.z); awk.puff(q.x, q.y + 1, q.z, f.z * s * 9 - f.x * 6, rnd(4, 9), -f.x * s * 9 - f.z * 6, 1.6, rnd(3, 4.6), 0.6, 4, 0.95, 2); fx.burst(q, 5, 16, FIRE, 10); awk.streak(at(b + rnd(-6, 12), rnd(0.5, 7), rnd(-8, 8)), f, rnd(9, 18), rnd(0.15, 0.4), 0.2, m.gr % 3 ? 0xff7a20 : 0xffffff); if (m.gr % 3 === 0) { fx.cracks(q, 0.9); W.wave(c, f, 2, 7, 0.28, m.gr % 2 ? 0xffffff : 0xff7a2a); } } ctx.shake(0.45);
    film(ctx, m, 'dash', at(b - 10.5, 2.7, 1.6 * sd), at(b + 9, 2.9, 0), 80, 26, 0.12 * sd * Math.sin(t * 5)); return false;
  }
  // ---- the uppercut: up through them, and they are gone into the clouds ----
  const CY = m.gy + 128;                         // how high the clouds are
  if (t < TK) {
    const e = t - TU;
    if (once('upper')) {
      ctx.trailEnd(); ctx.trail(a, 'armR', 3.2, FIRE); const p = yt(-0.8, 3); ctx.hit(T, 10, true, a); ctx.hitstop(0.13); ctx.impact(); ctx.flash(0.5); ctx.shake(1.7); ctx.say('heavy', 1, 0.8); ctx.say('slam', 1, 0.9); awk.star(yt(-3, 4), 8, 0.2, RED); brt.ball(yt(-7, 3), 5, 0.45, 0, 1.6); brt.wall(Y, 17, 15, 0.8); W.wave(p, UP, 1.5, 14, 0.45, 0xffffff); W.wave(p, UP, 1, 10, 0.5, 0xff6a1e, { wait: 0.05 }); mfx.slash(p, m.yaw, 10, 1.45 * sd, 0.3, FIRE); awk.column(Y, 4, 120, 0.55, 0xffb070); fx.cracks(Y, 2); fx.debris(Y, 18, 1.2); fx.burst(p, 40, 34, EMBER, 22); mfx.shock(Y, 30, 0.5, 0xffd0a0); awk.billow(Y, 12, 5, 20, 7, 1.2, 5, 7, 0.95); splash(a, Y, 12, 8, T, ctx);
    }
    const p = yt(-2.6); A.set(p.x, ctx.ground(p.x, p.z) + 1.3 * Math.sin(Math.PI * c01(e / 0.5)), p.z); a.spinX = 0; a.yaw = m.yaw - TAU * (1 - out(seg(t, TU, TU + 0.3))); a.override = blend(uppercut(seg(e, -0.02, 0.24)), watching, ease(seg(e, 0.42, 0.62)));
    const r = out(c01(e / 0.85)); T.pos.set(Y.x, m.gy + 1 + (CY - 12 - m.gy) * r, Y.z); T.spinX = -TAU * 2.6 * r; T.override = limp;
    if (e < 0.5) embers(ctx, dt, T.pos, 60, 1.5, -6, 3); if (e > 0.1 && e < 0.55 && tick(m, 'up', t, 0.06)) W.wave(T.pos.clone(), UP, 2, 8, 0.35, m.up % 2 ? 0xffffff : 0xff7a2a);
    if (e > 0.4 && once('hole')) { brt.clouds(V(Y.x, CY, Y.z), 190, 5.2); ctx.say('land', 1, 0.5); }
    if (e > 0.56 && once('flare')) { awk.star(T.pos, 15, 0.34, 0xff8a1e); awk.streak(T.pos, V(f.z, 0, -f.x), 110, 1.1, 0.4, 0xff9a40); awk.streak(T.pos, V(f.z, 0, -f.x), 60, 0.7, 0.35, 0xffffff); W.wave(T.pos.clone(), UP, 4, 34, 0.7, 0xffffff); ctx.say('hit', 0.8, 1.6); }
    if (e < 0.3) film(ctx, m, 'hit', yt(5.2, 1.3, 6.6 * sd), yt(-1.4, lerp(2.6, 5.5, seg(e, 0.05, 0.3))), 66, 18, -0.1 * sd);
    else { const k = ease(seg(e, 0.3, 0.9)); film(ctx, m, 'sky', yt(-7.5, 1.2, 2.6 * sd), V(lerp(A.x, Y.x, 0.6), lerp(m.gy + 16, m.gy + 40, k), lerp(A.z, Y.z, 0.6)), 74, 12, 0.04 * sd); }
    return false;
  }
  // ---- up after them, through a ring of fire, and the dragon comes up out of it with him ----
  if (t < TP) {
    const u = seg(t, TK, TP), k = u * 0.35 + 0.65 * u ** 1.8, y = lerp(m.gy, CY - 16, k), w = t * 5, VY = m.gy + 46;
    if (once('leap')) { ctx.trailEnd(); ctx.say('rise', 1, 0.7); ctx.say('slam', 0.8, 1.1); ctx.shake(1); mfx.blast(A, 16, 0xffc080); fx.debris(A, 14, 1.1); fx.cracks(A, 1.6); awk.billow(A, 9, 4, 18, 6, 1, 5, 3, 0.9); brt.wall(A, 6, 10, 0.6); brt.shell(V(Y.x, VY, Y.z), 24, 1.5); brt.shell(V(Y.x, VY + 4, Y.z), 15, 1.5); m.J = A.clone(); }
    A.set(lerp(m.J.x, Y.x, ease(u)), y, lerp(m.J.z, Y.z, ease(u))); a.yaw = m.yaw; a.spinX = -0.15; a.override = blend(soar(0.1 * Math.sin(w)), fistUp(0.12 * Math.sin(t * 26)), ease(seg(t, TV - 0.1, TV + 0.12)));
    T.pos.set(Y.x, CY - 12 + 0.8 * Math.sin(t * 3), Y.z); T.spinX = -TAU * 2.6 - (t - TK) * 1.2; T.override = limp;
    if (tick(m, 'ri', t, 0.1)) { W.wave(V(A.x, A.y + 3, A.z), UP, 3, 13, 0.4, m.ri % 2 ? 0xffffff : 0xff6a1e, { thick: 0.24 }); awk.streak(V(A.x + rnd(-9, 9), A.y + rnd(-4, 16), A.z + rnd(-9, 9)), UP, rnd(12, 22), rnd(0.15, 0.35), 0.24, m.ri % 2 ? 0xffffff : 0xff8a3a); }
    if (t > TV - 0.12) {
      if (once('drg')) { const tail = []; for (let i = 0; i < 90; i++) { const q = -i * 0.13, r = 6.5 + i * 0.06; tail.push(V(Y.x + Math.cos(q) * r, y - 1 - i * 0.75, Y.z + Math.sin(q) * r)); } D.start(tail); D.fire(1); ctx.say('roar', 1, 0.85); ctx.flash(0.35); ctx.shake(1.2); brt.ball(V(Y.x, y, Y.z), 15, 0.6); W.wave(V(Y.x, y + 2, Y.z), UP, 4, 30, 0.6, 0xffffff); }
      const e = seg(t, TV - 0.12, TP), q = e * 5.2, r = 6.5 * (1 - e * e), p = V(Y.x + Math.cos(q) * r, y + lerp(-1, 9, e), Y.z + Math.sin(q) * r), d = V(-Math.sin(q) * (1 - e), 1.1 + e, Math.cos(q) * (1 - e)).normalize(); D.set(p, d, 2.7, 0.25 + 0.9 * e, 1, 1, 1.2); brt.comet(V(A.x, A.y + 3.4, A.z), UP, 3, 1.1, 0.9); embers(ctx, dt, p, 50, 2.5, -4, 3.4); ctx.shake(0.5);
    }
    if (t < TV - 0.1) { const c = ease(seg(t, TK, TV - 0.1)); film(ctx, m, 'leap', V(A.x - f.x * 6 + f.z * 3.4 * sd, A.y + lerp(1, 6.8, c), A.z - f.z * 6 - f.x * 3.4 * sd), V(A.x + f.x * 1.4, A.y + lerp(7, 9.5, c), A.z + f.z * 1.4), 78, 24, 0.14 * sd); }
    else { const c = seg(t, TV - 0.1, TP); film(ctx, m, 'dragon', V(A.x - f.x * 13 + f.z * 19 * sd, A.y - 5 + 4 * c, A.z - f.z * 13 - f.x * 19 * sd), V(A.x, A.y + lerp(3, 10, c), A.z), lerp(66, 60, c), 22, -0.16 * sd); }
    return false;
  }
  if (t < TP + 0.35) { const k = seg(t, TP, TP + 0.3); D.set(V(Y.x, CY - 8 + 60 * k, Y.z), UP, 2.7 * (1 + 0.2 * k), 1, 1, 1 - k, 2.4); }
  // ---- the fist lands, and keeps going ----
  const TOP = CY + 52;
  if (t < TF) {
    const u = seg(t, TP, TF), y = lerp(CY - 16, TOP, u * 0.8 + 0.2 * u * u), w = Math.sin(t * 34);
    if (once('smash')) { const p = V(Y.x, CY - 12, Y.z); ctx.hit(T, 10, true, a); ctx.hitstop(0.16); ctx.shake(2); ctx.say('heavy', 1, 0.6); ctx.say('slam', 1, 1.05); awk.star(p, 26, 0.36, RED); brt.ball(p, 17, 0.7); brt.shell(p, 24, 0.7); W.wave(p, UP, 3, 34, 0.6, 0xffffff); W.wave(p, UP, 2, 24, 0.65, 0xff5a14, { wait: 0.05 }); fx.burst(p, 50, 46, EMBER, 4); ctx.grade(3, 1, 40, { snap: true, hold: 0.34 }); }
    A.set(Y.x, y, Y.z); a.yaw = m.yaw; a.spinX = 0; a.override = fistUp(0.1 * w); T.pos.set(Y.x + 0.25 * w, y + H * 0.86, Y.z); T.spinX = 1.5; T.yaw = m.yaw + Math.PI / 2; T.override = limp;
    const c = V(Y.x, y + 4.6, Y.z); brt.comet(c, UP, 3.4, 1.7); embers(ctx, dt, c, 70, 2, -14, 3); if (tick(m, 'sk', t, 0.05)) { awk.streak(V(Y.x + rnd(-8, 8), y + rnd(-6, 14), Y.z + rnd(-8, 8)), UP, rnd(12, 26), rnd(0.2, 0.5), 0.18, m.sk % 2 ? 0xff8a30 : 0xffffff); if (m.sk % 3 === 0) W.wave(V(Y.x, y + 7, Y.z), UP, 1.5, 9, 0.3, m.sk % 2 ? 0xffffff : RED); } ctx.shake(0.55);
    if (t > TF - 0.17 && once('pen')) { ctx.grade(4, 1, 60, { snap: true, p: 1, hold: 0.17 }); ctx.say('heavy', 0.9, 1.3); }
    if (t < TF - 0.3) { const w2 = lerp(0.9, -0.5, u) * sd; film(ctx, m, 'push', V(Y.x - f.x * 8.5 * Math.cos(w2) + f.z * 8.5 * Math.sin(w2 + 0.9 * sd), y - 2.4, Y.z - f.z * 8.5 * Math.cos(w2) - f.x * 8.5 * Math.sin(w2 + 0.9 * sd)), V(Y.x, y + 4.8, Y.z), 62, 30, 0.42 * sd); }
    else film(ctx, m, 'grip', V(Y.x + f.x * 3 + f.z * 4.6 * sd, y + 7.2, Y.z + f.z * 3 - f.x * 4.6 * sd), V(Y.x, y + 5.2, Y.z), 60, 40, -0.3 * sd);
    return false;
  }
  // ---- and back down, turning, with them under his fist ----
  if (t < TB) {
    const u = seg(t, TF, TB), k = u * 0.5 + 0.5 * u * u, y = lerp(TOP, G.y + 1, k), x = lerp(Y.x, G.x, k), z = lerp(Y.z, G.z, k), dir = V(G.x - Y.x, G.y - TOP, G.z - Y.z).normalize(), sw = t * 15;
    if (once('turn')) { ctx.say('dash', 1, 0.5); ctx.say('roar', 0.7, 1.3); ctx.trailEnd(); } A.set(x, y, z); a.yaw = m.yaw + sw; a.spinX = Math.PI * 0.94; a.override = spear(0.08 * Math.sin(t * 30)); T.pos.set(x, Math.max(G.y, y - H * 0.78), z); T.yaw = a.yaw; T.spinX = 1.5; T.override = limp;
    const c = V(x, y + 1.6, z); brt.comet(c, dir, 4.4, 1.8); ctx.shake(0.5);
    if (t < TG) { brt.tunnel(c.clone().addScaledVector(dir, -22), c.clone().addScaledVector(dir, 70), 10, 1, 0, 0.36, 2.2); if (tick(m, 'st', t, 0.05)) awk.streak(c.clone().add(V(rnd(-7, 7), rnd(-20, 6), rnd(-7, 7))), dir, rnd(14, 26), rnd(0.2, 0.5), 0.18, m.st % 2 ? 0xffc070 : 0xffffff); film(ctx, m, 'fall', c.clone().addScaledVector(dir, -13).add(V(f.z * 2.2 * sd, 0, -f.x * 2.2 * sd)), c.clone().addScaledVector(dir, 12), lerp(84, 74, u), 40, 2.6 * u * sd); }
    else { if (t > TB - 0.12 && once('touch')) { awk.star(gt(0, 2), 12, 0.2, 0xffd9a0); awk.dome(gt(0, 1), 11, 0.4, 0xffe6c8); W.wave(gt(0, 4), UP, 4, 10, 0.35, 0xffb060); ctx.flash(0.35); ctx.say('hit', 1, 1.5); } embers(ctx, dt, c, 80, 2.5, 8, 4); const s = seg(t, TG, TB); film(ctx, m, 'star', gt(-40, 3, 19 * sd), gt(0, lerp(38, 7, s * s)), lerp(78, 58, s), 22); }
    return false;
  }
  a.yaw = m.yaw; a.spinX = 0; A.copy(gt(-1.6)); A.y = ctx.ground(A.x, A.z) + (t > TX ? 1 - ease(seg(t, TE - 0.5, TE)) : 0);      // up on the broken stone, not down in it
  // ---- dark. Rings, one line of light, and then nothing for a moment ----
  if (t < TX) {
    const u = seg(t, TB, TB + 0.76); a.override = planted(j); T.lie = 0; T.spinX = 1.5; T.yaw = m.yaw; T.pos.copy(gt(0.6, 0.1)); T.override = limp;
    if (once('dark')) { ctx.grade(7, 1, 60, { snap: true, p: 0, at: { x: 0.5, y: 0.3 } }); ctx.say('charge', 1, 0.7); } if (t < TB + 0.76) ctx.grade(7, 1, 60, { p: u });
    [0.15, 0.24, 0.33, 0.42].forEach((b, i) => { if (t > TB + b && once('rg' + i)) ctx.say('rise', 0.5, 0.8 + i * 0.18); });
    if (t > TB + 0.76 && once('line')) { awk.column(A, 2.2, 90, 0.8, 0xffffff); awk.fan(A, 16, 0.5); W.wave(gt(0, 7), UP, 12, 12.5, 0.6, 0xffffff); ctx.grade(4, 1, 60, { snap: true, p: 1 }); ctx.say('heavy', 1, 0.5); }
    if (t > TB + 0.92) { if (once('spark')) { ctx.grade(8, 1, 60, { snap: true, p: 0 }); ctx.say('hit', 0.7, 1.9); } ctx.grade(8, 1, 60, { p: seg(t, TB + 0.92, TX) }); }
    film(ctx, m, 'line', gt(9.5, 1.6, 8 * sd), gt(0, 4.2), 62, 30, 0.05 * sd); return false;
  }
  if (once('blow')) {
    const c = gt(0, 4); ctx.hit(T, 42, true, a); T.pos.copy(gt(2.5, 1)); fling(a, T, f, 92, 44, 3.2, ctx); T.f.flash(); crater(G, G.y, 1.7, ctx, false); ctx.slam(V(G.x, 0, G.z), 10, 1.4); brt.ball(c, 19, 1.5, 0, 2.6); brt.ball(gt(0, 2), 25, 1.25, 0, 1); brt.ball(gt(0, 22), 13, 1.5, 0, 1.6); brt.wall(G, 17, 24, 1.5); brt.wall(G, 28, 15, 1.7); brt.shell(gt(0, 8), 24, 0.9); awk.column(G, 9, 130, 0.9, 0xff8a50); awk.star(gt(0, 8), 42, 0.45, 0xff3a6a); awk.dome(gt(0, 2), 44, 0.8, 0xffd0b0); awk.wheel(gt(0, 6), 46, 0.9, 0xffa060, 0.16); awk.plates(G, 10, 1.6, 5); awk.rocks(G, 40, 46, 1.4, V(-f.x * 0.3 + f.z * sd, 0, -f.z * 0.3 - f.x * sd));
    W.wave(gt(0, 1.2), UP, 4, 40, 0.7, 0xffffff); W.wave(gt(0, 1.6), UP, 3, 30, 0.75, 0xa050ff, { wait: 0.06 }); awk.billow(G, 14, 12, 34, 10, 1.6, 4, 9, 0.95); awk.billow(G, 10, 6, 18, 9, 1.8, 3, 8, 0.8); fx.burst(c, 60, 56, EMBER, 20); mfx.shock(G, 64, 0.9, 0xffd0a0); splash(a, G, 24, 18, T, ctx);
    ctx.grade(2, 0, 30, { snap: true }); ctx.grade(2, 0.95, 5); ctx.flash(1); ctx.shake(2.8); ctx.hitstop(0.1); ctx.slowmo(0.45, 0.45); ctx.say('slam', 1, 0.5); ctx.say('heavy', 1, 0.45); ctx.say('ko', 0.8, 0.55); ctx.say('roar', 0.8, 0.7);
  }
  // ---- alone, on one knee, under a burning sky ----
  a.override = blend(planted(j * (1 - seg(t, TX, TN))), REST, ease(seg(t, TE - 0.5, TE))); if (t < TE - 0.4) { embers(ctx, dt, gt(rnd(-10, 12), 0.5, rnd(-12, 12)), 30, 3, 7, 4); if (t > TN && tick(m, 'fl', t, 0.35)) brt.wall(gt(rnd(-26, -8), 0, rnd(-8, 22)), rnd(3, 6), rnd(4, 8), 1.1); }
  if (t > TN - 0.2 && once('cool')) ctx.grade(2, 0.74, 2);
  if (t < TX + 0.62) film(ctx, m, 'blow', gt(-34, 4, 26 * sd), gt(4, lerp(9, 15, seg(t, TX, TX + 0.6))), 74, 14, 0.04 * sd);
  else if (t < TE - 0.45) { const k = ease(seg(t, TX + 0.62, TE - 0.45)), q = around(A, f); film(ctx, m, 'knee', q(lerp(5.6, 8.6, k), lerp(1.3, 2, k), lerp(-5, -5.6, k)), q(-0.4, lerp(2.1, 2.7, k), lerp(0.3, 0.9, k)), 58, 14); }
  else { ctx.cine(null); if (once('clear')) { ctx.grade(2, 0, 1.5); ctx.hud(true); } }
  if (t < TE) return false; finish(a, m); return true;
}
// nobody in front of him: it still lights, and he burns a short line through the air
function breathMiss(m, a, dt, ctx, once) {
  const { fx, mfx, brt } = ctx, t = m.t, A = a.pos, f = m.f, u = seg(t, 0.2, 0.62), p = m.a0.clone().addScaledVector(f, 24 * out(u)); ctx.collide(p); p.y = ctx.ground(p.x, p.z); A.copy(p); a.yaw = m.yaw;
  if (once('g')) { brt.shell(V(), 5, 0.4, 0, a.f.spin); ctx.trail(a, 'armR', 2.6, FIRE); fx.glow(a.f.hand.R, 0.8, 3); } if (t > 0.2 && once('go')) { ctx.say('dash', 1, 0.75); brt.wall(A, 6, 6, 0.5); mfx.blast(A, 12, 0xffb060); ctx.shake(0.5); }
  const c = V(A.x, A.y + 2.6, A.z); if (t > 0.2 && t < 0.62) { brt.comet(c, f, 2.1, 1.3); embers(ctx, dt, A, 50, 1.2, 5, 2.4); } if (t > 0.6 && once('end')) { ctx.trailEnd(); brt.ball(V(A.x + f.x * 3, A.y + 3, A.z + f.z * 3), 4.5, 0.4); fx.burst(c, 16, 20, FIRE, 6); }
  const k = out(seg(t, 0.45, 0.62)), punch = (P) => { P.bob = -0.5; P.torso.x = 0.4; P.torso.y = lerp(-0.7, 0.7, k); P.head.x = -0.2; P.armR.x = lerp(0.7, -1.7, k); P.armR.b = lerp(1.4, 0.05, k); P.armL.x = 0.7; P.armL.b = 1.1; P.legL.x = -0.9; P.legR.x = 0.85; P.legL.b = 0.6; }; a.override = t < 0.2 ? blend(REST, spinLow, ease(t / 0.2)) : blend(punch, REST, ease(seg(t, 0.8, 1)));
  if (t < 1) return false; finish(a, m); return true;
}

// ---------- awakened 5: Dragon Extract ----------
export function stepExtract(m, a, dt, ctx, once) {
  if (!m.T) return extractMiss(m, a, dt, ctx, once);
  const { fx, mfx, awk, brt, H } = ctx, t = m.t, A = a.pos, T = m.T, f = m.f, W = mfx.spin, sd = m.side, D = awk.dragon, S = 2.7;
  const TL = 0.4, TO = 1.45, TA = 2.85, TH = 3.75, TS = 4.75, TC = 5.75, TQ = 6.6, Q2 = TQ + 0.3, Q3 = Q2 + 0.42, Q4 = Q3 + 0.5, TD = Q4 + 0.2, TK = TD + 1.05, TX = TK + 0.55, TN = TX + 1.35, TE = TN + 1.5;
  if (!m.X) { m.X = m.p0.clone(); m.X.y = ctx.ground(m.X.x, m.X.z); m.d = Math.hypot(m.X.x - m.a0.x, m.X.z - m.a0.z); m.C = inside(m.a0.clone().addScaledVector(f, Math.max(16, m.d * 0.6)), ctx).setY(m.g + 104); m.E = inside(m.X.clone().addScaledVector(f, 4), ctx); }
  const o0 = m.a0, g = m.g, X = m.X, C = m.C, E = m.E, at = around(V(o0.x, g, o0.z), f), ct = around(C, f), et = around(E, f), j = Math.sin(t * 80) * 0.02;

  // where its head is: round him on the floor, over his shoulder into them, up with them, round him in the sky
  const W1 = 0.6 + TAU * 1.9;
  const path = (q) => {
    if (q < TA) { const u = seg(q, TO, TA), w = lerp(0.6, W1, u), r = lerp(3.5, 17, out(u)); return at(Math.cos(w) * r, lerp(-2, 4.5, c01(u * 2.2)), Math.sin(w) * r * sd); }
    if (q < TH) { const u = seg(q, TA, TH), p = at(Math.cos(W1) * 17, 4.5, Math.sin(W1) * 17 * sd), v = at(Math.cos(W1) * 17 - Math.sin(W1) * 22, 12, (Math.sin(W1) * 17 + Math.cos(W1) * 22) * sd); return bez([p, v, at(-16, 34), V(X.x, g + 3, X.z)], u * 0.6 + 0.4 * u * u); }
    if (q < TS) { const u = seg(q, TH, TS); return bez([V(X.x, g + 3, X.z), at(m.d + 34, 2), ct(14, -36, -12 * sd), ct(14, -10)], u * 0.75 + 0.25 * u * u); }
    const w = (q - TS) * 4.1, r = lerp(14, 11, seg(q, TS, TQ)); return ct(Math.cos(w) * r, -1.5 - 8.5 * Math.cos(w) + 3 * seg(q, TS, TQ), Math.sin(w) * r * sd);      // low in front of him, high behind, so you always see him through it
  };
  if (t > TO && t < TQ) {
    const p = path(t), d = path(t + 0.03).sub(path(t - 0.03)).normalize(); if (once('come')) { const tail = []; for (let i = 0; i < 40; i++) tail.push(at(3.5, -3 - i, 0)); D.start(tail); D.fire(0); }
    const bite = seg(t, TH - 0.35, TH); D.set(p, d, S, t < TH ? 0.15 + bite * 0.95 : 0.34, 1, 1, t > TC ? 1.4 : 0.35 + 0.5 * bite); m.P = p; m.D = d;
    if (t > TH) { T.pos.copy(p).addScaledVector(d, 2.15 * S); T.pos.y -= H / 2 + 0.6; T.yaw = Math.atan2(d.x, d.z) + Math.PI / 2; T.spinX = 1.4; T.spinZ = 0; T.override = limp; }
  }
  if (t < TH) { T.pos.copy(X); T.yaw = face(X, o0); T.override = rocked(0, 0.2 + 0.5 * seg(t, TA, TH)); }

  // ---- he folds up round it, and you leave him there, smaller and smaller ----
  if (t < TA) {
    const b = seg(t, 0.5, TO); A.copy(o0); A.y = ctx.ground(A.x, A.z); a.yaw = m.yaw; const dr = drained(j * (1 + 2 * b)); a.override = t < TO ? blend(REST, dr, ease(seg(t, 0, 0.35))) : blend(dr, roarOut(j * 2), out(seg(t, TO, TO + 0.2)));
    if (once('fold')) { ctx.hud(false); ctx.say('charge', 1, 0.45); fx.cracks(A, 1.2); } ctx.dim(0.45 * b);
    if (t > 0.35 && t < TO) {                    // it comes up out of his chest, and everything is pulled toward it
      const orb = V(A.x, A.y + lerp(3.4, 13, ease(b)), A.z); brt.core(orb, lerp(0.4, 2.6, ease(b)) * (1 + 0.12 * Math.sin(t * 40)), 0.2 + 0.8 * b, c01(b * 5));
      if (tick(m, 'in', t, 0.07)) { const w = Math.random() * TAU, r = rnd(10, 20), c = Math.cos(w), s = Math.sin(w); awk.puff(A.x + c * r, g + rnd(0.5, 3), A.z + s * r, -c * r * 2.6, rnd(4, 10), -s * r * 2.6, 1, rnd(2, 3.4), 0.55, 0, 0.9, 3); awk.streak(V(A.x + c * r * 0.6, orb.y + rnd(-4, 4), A.z + s * r * 0.6), V(-c, 0, -s), rnd(6, 12), 0.22, 0.25, m.in % 2 ? 0xa35cff : 0xffffff); if (m.in % 4 === 0) W.wave(orb, UP, 9, 1.5, 0.35, 0xb88aff); }
    }
    if (t > TO) {
      if (once('burst')) {                       // a white ring, then everything purple at once
        fx.ring(A, 20, 0.4, 0xffffff); mfx.shock(A, 46, 0.7, 0xffffff); mfx.blast(A, 26, 0xc9a8ff); W.wave(V(A.x, g + 1, A.z), UP, 3, 30, 0.6, 0xffffff); W.wave(V(A.x, g + 1.4, A.z), UP, 2, 22, 0.65, 0x8a4dff, { wait: 0.06 }); brt.shell(V(A.x, g + 4, A.z), 20, 0.5, 1); brt.shell(V(A.x, g + 2, A.z), 11, 0.75, 1); brt.ball(V(A.x, g + 3, A.z), 12, 0.6, 1); brt.wall(A, 17, 11, 1.3, 1); awk.star(V(A.x, g + 5, A.z), 24, 0.35, 0x7a30ff); awk.wheel(V(A.x, g + 5, A.z), 30, 0.8, 0x9a5cff, 0.4); awk.billow(A, 16, 6, 30, 8, 1.4, 0, 4, 0.9); crater(A, g, 1.2, ctx, true); awk.rocks(A, 22, 34, 1.2); ctx.flash(0.6); ctx.shake(1.8); ctx.say('slam', 1, 0.6); ctx.say('roar', 1, 0.65); splash(a, A, 14, 8, T, ctx);
      }
      ctx.shake(0.4); if (tick(m, 'cl', t, 0.07)) { const p = m.P; fx.big.dust(V(p.x, g, p.z), 2, 2, 10, 3.4); awk.puff(p.x, g + 1.5, p.z, rnd(-9, 9), rnd(2, 8), rnd(-9, 9), 2, rnd(4, 6.5), 0.8, m.cl % 3 ? 0 : 1, 0.9, 1); if (m.cl % 4 === 0) { fx.cracks(V(p.x, g, p.z), 1.3); W.wave(V(A.x, g + 1 + m.cl % 5, A.z), UP, 4, 20, 0.5, m.cl % 8 ? 0x9a4dff : 0xffffff); } } if (t > TO + 0.5 && once('wall2')) brt.wall(A, 22, 8, 0.9, 1);
    }
    const k = ease(seg(t, TL - 0.25, TO)); film(ctx, m, 'lift', at(lerp(-11, -15, k), lerp(5, 48, k), 2 * sd * (1 - k)), V(A.x + f.x * 3 * k, g + lerp(3, 1, k), A.z + f.z * 3 * k), lerp(62, 66, k), 12); return false;
  }
  ctx.dim(t < TQ - 0.5 ? 0.45 : 0);
  // ---- over his shoulder and straight into them ----
  if (t < TH) {
    if (once('go')) { ctx.say('roar', 1, 0.85); ctx.say('dash', 1, 0.5); } const u = seg(t, TA, TH), q = ease(seg(t, TA, TA + 0.2)); A.copy(o0); A.y = ctx.ground(A.x, A.z); a.yaw = m.yaw; a.override = blend(roarOut(j), point, ease(seg(u, 0.35, 0.6)));
    if (tick(m, 'tr', t, 0.05)) { const p = m.P; awk.puff(p.x, p.y, p.z, rnd(-7, 7), rnd(-3, 5), rnd(-7, 7), 2, rnd(4, 7), 0.7, m.tr % 3 ? 0 : 1, 0.85, 0); if (m.tr % 3 === 0) W.wave(p.clone(), m.D, 3, 11, 0.36, m.tr % 2 ? 0xffffff : 0x9a4dff); } ctx.shake(0.4 + 0.5 * u);
    film(ctx, m, 'over', at(lerp(-21, -15, q), lerp(17, 9.5, u), 6 * sd), at(lerp(4, m.d * 0.8, ease(u)), lerp(7, 4, u)), 72, 12, 0.05 * sd); return false;
  }
  // ---- gone, up, with them in its teeth. He goes after it ----
  if (t < TQ) {
    if (once('snatch')) { const p = V(X.x, g + 3, X.z); ctx.hit(T, 8, true, a); ctx.hitstop(0.14); ctx.impact(); ctx.shake(1.8); ctx.flash(0.4); awk.star(p, 17, 0.28, 0x7a30ff); brt.ball(p, 11, 0.6, 1, 1.6); brt.shell(p, 14, 0.6, 1); brt.wall(X, 11, 13, 0.8, 1); mfx.blast(X, 22, 0xd9c2ff); mfx.shock(X, 40, 0.6, 0xe2ccff); awk.billow(X, 12, 6, 24, 8, 1.2, 0, 8, 0.9); fx.debris(X, 20, 1.4); fx.cracks(X, 2); awk.rocks(X, 18, 36, 1.2); fx.burst(p, 40, 40, HOT, 18); ctx.say('heavy', 1, 0.6); ctx.say('slam', 1, 0.8); splash(a, X, 14, 12, T, ctx); }
    const u = seg(t, TH + 0.25, TS), y = lerp(g, C.y, u * u * 0.5 + u * 0.5); if (u > 0 && once('after')) { mfx.blast(A, 18, 0xd9c2ff); fx.debris(A, 14, 1.2); awk.column(A, 3, 90, 0.5, 0xb48cff); ctx.say('rise', 1, 0.7); }
    if (t < TS) { A.set(lerp(o0.x, C.x, ease(u)), y, lerp(o0.z, C.z, ease(u))); a.yaw = m.yaw; a.override = blend(point, soar(0.1 * Math.sin(t * 9)), ease(seg(t, TH + 0.15, TH + 0.35))); }
    else { A.set(C.x, C.y + 0.7 * Math.sin(t * 2.6), C.z); a.yaw = m.yaw + lerp(0.5, -0.3, seg(t, TS, TQ)) * sd; a.override = blend(soar(0.08 * Math.sin(t * 4)), tucked(j * 2), ease(seg(t, TC - 0.1, TC + 0.2))); }
    const mid = V(A.x, A.y + 3.2, A.z), P = m.P;
    if (t < TQ - 0.5 && tick(m, 'sk', t, 0.06)) { awk.puff(P.x, P.y, P.z, rnd(-5, 5), rnd(-5, 3), rnd(-5, 5), 2, rnd(3.5, 6), 0.8, m.sk % 3 ? 0 : 5, 0.8, 0); if (t < TS) awk.streak(V(P.x + rnd(-9, 9), P.y + rnd(-9, 9), P.z + rnd(-9, 9)), m.D, rnd(14, 26), rnd(0.2, 0.4), 0.22, m.sk % 2 ? 0xa35cff : 0xffffff); }
    if (t > TC) {                                // all of it into one point
      const q = seg(t, TC, TQ); if (once('load')) { ctx.hit(T, 8, true, a); awk.star(mid, 34, 0.4, 0xff8a20); brt.ball(mid, 9, 0.4, 0); brt.shell(mid, 12, 0.45, 0); W.wave(mid, f, 3, 28, 0.6, 0xffffff); fx.burst(mid, 50, 44, EMBER, 0); ctx.flash(0.8); ctx.shake(1.4); ctx.hitstop(0.1); ctx.say('slam', 1, 1.1); ctx.say('charge', 1, 0.6); }
      brt.comet(mid, UP, 2.6 + q, 0.75, 0.9); brt.core(chest(a, 1.1), 2.2 + 1.6 * q, 1, 1); ctx.shake(0.4 + q); if (t < TQ - 0.4) embers(ctx, dt, mid, 60, 3, 4, 3);
      if (tick(m, 'lr', t, 0.09)) { W.wave(mid, V(Math.sin(m.lr * 2.4) * 0.6, 0.9, Math.cos(m.lr * 2.4) * 0.6), 14, 2.5, 0.4, m.lr % 2 ? 0xff5a2a : 0xffffff, { thick: 0.2 }); const w = Math.random() * TAU, n = V(Math.cos(w), rnd(-1, 1), Math.sin(w)).normalize(); awk.streak(mid.clone().addScaledVector(n, 9), n.negate(), 10, 0.35, 0.25, m.lr % 2 ? 0xff7a30 : 0xffffff); }
    }
    if (t < TH + 0.42) film(ctx, m, 'snatch', V(X.x - f.x * 14 + f.z * 17 * sd, g + 2.4, X.z - f.z * 14 - f.x * 17 * sd), V(X.x + f.x * 4, g + lerp(4, 16, seg(t, TH, TH + 0.42)), X.z + f.z * 4), 70, 16, -0.07 * sd);
    else if (t < TS + 0.1) film(ctx, m, 'climb', V(C.x + f.x * 24 + f.z * 12 * sd, Math.max(g + 8, P.y - 24), C.z + f.z * 24 - f.x * 12 * sd), V(P.x, P.y + 2, P.z), 66, 11, 0.12 * sd);
    else { const u2 = seg(t, TS + 0.1, TQ), w = lerp(0.75, -0.25, ease(u2)) * sd, r = lerp(30, 20, ease(seg(t, TC, TQ))); film(ctx, m, 'coil', V(A.x + (f.x * Math.cos(w) + f.z * Math.sin(w)) * r, A.y - lerp(7, 3, u2), A.z + (f.z * Math.cos(w) - f.x * Math.sin(w)) * r), V(A.x, A.y + 3.2, A.z), 60, 14, lerp(-0.1, 0.1, u2) * sd); }
    return false;
  }
  // ---- for a second it is only a drawing ----
  if (t < TD) {
    const hd = ct(0, 26), n = t < Q2 ? 0 : t < Q3 ? 1 : t < Q4 ? 2 : 3; if (once('ink')) { const tail = []; for (let i = 0; i < 90; i++) tail.push(ct(-4 - i * 0.9, 26 + Math.sin(i * 0.13) * 5, Math.sin(i * 0.09) * 9)); D.start(tail); T.f.root.visible = false; }
    const loc = (x, y, z) => V(hd.x + f.x * z * S + f.z * x * S, hd.y + y * S, hd.z + f.z * z * S - f.x * x * S); D.set(hd, f, S, 0.12 + (n < 2 ? 0 : 1.05 * ease(seg(t, Q3 - 0.05, Q3 + 0.28))), 1, 1, n < 2 ? 0.3 : 0.8);
    A.copy(C); a.yaw = m.yaw; a.override = tucked(j); T.pos.copy(ct(-30, 0));
    if (once('ink' + n)) { ctx.say(n === 2 ? 'roar' : 'heavy', 1, [0.7, 1.1, 0.6, 0.9][n]); ctx.shake(0.5); }
    if (n === 0) { ctx.grade(5, 1, 60, { snap: true, p: 0.25 + 1.2 * seg(t, TQ, Q2) }); film(ctx, m, 'i0', V(A.x + f.x * 5 + f.z * 2 * sd, A.y + 2.8, A.z + f.z * 5 - f.x * 2 * sd), V(A.x, A.y + 3.6, A.z), 46, 30, 0.14 * sd); }
    else if (n === 1) { const u = seg(t, Q2, Q3); ctx.grade(5, 1, 60, { p: 0.5 + 1.1 * u, seed: 11 }); film(ctx, m, 'i1', loc(lerp(3.1, 2.6, u) * sd, 0.75, lerp(2.3, 1.9, u)), loc(0.5 * sd, 0.42, 0.75), 42, 20, -0.12 * sd); }
    else if (n === 2) { const u = seg(t, Q3, Q4); ctx.grade(5, 1, 60, { p: 0.8 + 0.9 * u, seed: 23 }); film(ctx, m, 'i2', loc(lerp(1.5, 0.9, u) * sd, -0.1, lerp(5, 3.9, u)), loc(0, 0, 1), 56, 20, 0.1 * sd); }
    else { if (once('pen')) ctx.grade(4, 1, 60, { snap: true, p: 2, seed: 5 }); film(ctx, m, 'i3', loc(0.9 * sd, 0.1, 4.6), loc(0, 0, 1), 62, 30, 0.22 * sd); }
    return false;
  }
  // ---- down. All three of them ----
  if (t < TK) {
    const u = seg(t, TD, TK), k = u * 0.55 + 0.45 * u * u, top = ct(-6, 40), dir = E.clone().sub(top).normalize(), p = top.clone().lerp(E, k), w = t * 9;
    if (once('dive')) { T.f.root.visible = true; ctx.grade(0, 0, 60, { snap: true }); ctx.flash(0.5); ctx.say('dash', 1, 0.45); ctx.say('roar', 1, 1); const tail = []; for (let i = 0; i < 80; i++) tail.push(top.clone().addScaledVector(dir, -14 - i)); D.start(tail); }
    const s = V(f.z, 0, -f.x), n = V().crossVectors(dir, s), off = (r, q) => p.clone().addScaledVector(s, Math.cos(q) * r).addScaledVector(n, Math.sin(q) * r); D.set(off(3.4, w).addScaledVector(dir, 5), dir, S, 0.9, 1, 1, 2); A.copy(p); A.y -= H / 2; a.yaw = m.yaw + t * 6; a.spinX = Math.PI * 0.92; a.override = spear(0.08 * Math.sin(t * 32)); T.pos.copy(p).addScaledVector(dir, 4.6); T.pos.y -= H / 2; T.spinX = 1.5; T.yaw = a.yaw; T.override = limp;
    brt.comet(p.clone().addScaledVector(dir, 3), dir, 4.6, 1.6); brt.tunnel(p.clone().addScaledVector(dir, -26), p.clone().addScaledVector(dir, 80), 12, 1, 0, 0.42, 1.4); if (tick(m, 'dv', t, 0.05)) { awk.streak(off(rnd(4, 9), rnd(0, 6)).addScaledVector(dir, rnd(-8, 16)), dir, rnd(16, 34), rnd(0.25, 0.6), 0.18, [0x3a7aff, 0xffffff, 0xff7a30][m.dv % 3]); if (m.dv % 3 === 0) W.wave(p.clone().addScaledVector(dir, 10), dir, 3, 11, 0.3, m.dv % 2 ? 0xffffff : 0x3a7aff); } if (u > 0.45 && once('rays')) awk.rays(E, (TK - TD) * 0.6, 0xff4a20); ctx.shake(0.5 + 0.7 * u);
    film(ctx, m, 'dive', p.clone().addScaledVector(dir, lerp(-16, -20, u)).addScaledVector(s, 3 * sd), p.clone().addScaledVector(dir, 16), lerp(72, 92, u), 40, 1.5 * u * sd); return false;
  }
  a.spinX = 0; a.yaw = m.yaw; A.copy(et(-2.4)); A.y = ctx.ground(A.x, A.z) + (t > TX ? 0.35 * (1 - ease(seg(t, TE - 0.6, TE - 0.1))) : 0);
  if (t < TX) {                                  // nothing. One red line
    if (once('black')) { ctx.say('charge', 0.9, 0.35); D.hide(); } a.override = planted(0); T.pos.copy(et(0.8, 0.1)); T.spinX = 1.5; T.override = limp;
    if (t < TX - 0.07) ctx.grade(6, 1, 60, { snap: true, p: Math.min(1, seg(t, TK, TK + 0.16) * 1.2) * (1 - seg(t, TX - 0.18, TX - 0.08)) }); else if (once('sil')) { brt.ball(et(6, 4), 14, 0.5); awk.fan(E, 26, 0.5); ctx.grade(4, 1, 60, { snap: true, p: 1 }); }
    film(ctx, m, 'hit', et(-44, 17, 30 * sd), et(2, 10), 72, 30); return false;
  }
  if (once('blow')) {
    const c = et(0, 5); ctx.hit(T, 74, true, a); T.pos.copy(et(3, 1)); fling(a, T, f, 120, 56, 3.4, ctx); T.f.flash(); ctx.slam(V(E.x, 0, E.z), 10, 1.8, true); mfx.shock(E, 40, 0.6, 0xffffff); fx.ring(E, 42, 0.5, 0xffffff); fx.debris(E, 30, 1.6); fx.big.dust(E, 14, 12, 26, 7); ctx.impact(); brt.breakFloor(E, 17, 8.5, A);      // the whole floor comes up, so no hole in it brt.ball(c, 30, 1.35, 0, 1.5); brt.ball(et(0, 14), 21, 1.3, 0, 2.2); brt.ball(et(0, 2), 38, 1.2, 0, 0.7); brt.wall(E, 28, 34, 1.9); brt.wall(E, 42, 20, 2.1); brt.shell(et(0, 10), 40, 1.1); brt.shell(et(0, 14), 26, 1.2, 1); awk.column(E, 12, 150, 1.1, 0xff7a40); awk.star(et(0, 10), 60, 0.5, RED); awk.dome(et(0, 2), 62, 1, 0xffd0b0); awk.dome(et(0, 2), 40, 0.8, 0xffffff); awk.wheel(et(0, 8), 64, 1.1, 0xff9a50, 0.14); awk.rocks(E, 56, 62, 2, V(-f.x + f.z * 0.7 * sd, 0, -f.z - f.x * 0.7 * sd)); W.wave(et(0, 1.5), UP, 5, 60, 0.9, 0xffffff); W.wave(et(0, 2), UP, 4, 46, 0.95, 0xff5a14, { wait: 0.06 }); W.wave(et(0, 2.5), UP, 3, 34, 1, 0x9a4dff, { wait: 0.12 });
    awk.billow(E, 18, 16, 46, 14, 2, 4, 12, 0.95); awk.billow(E, 12, 10, 26, 12, 2.2, 3, 11, 0.85); fx.burst(c, 70, 70, EMBER, 26); fx.burst(c, 40, 50, PALE, 16); mfx.shock(E, 90, 1.1, 0xffd0a0); splash(a, E, 34, 30, T, ctx); ctx.grade(2, 0, 30, { snap: true }); ctx.grade(2, 0.72, 2.2); ctx.flash(1); ctx.shake(3.4); ctx.hitstop(0.12); ctx.slowmo(0.6, 0.4); ctx.say('slam', 1, 0.42); ctx.say('heavy', 1, 0.4); ctx.say('ko', 1, 0.45); ctx.say('roar', 1, 0.55);
  }
  if (t > TX + 0.5 && once('boom2')) { brt.ball(et(27, 5, 17), 14, 1.2, 0, 1.6); ctx.say('slam', 0.8, 0.7); ctx.shake(1.2); } if (t > TX + 0.8 && once('boom3')) { brt.ball(et(-26, 5, 18), 12, 1.1, 0, 1.6); ctx.say('slam', 0.6, 0.85); ctx.shake(0.8); }
  a.override = blend(planted(j * (1 - seg(t, TX, TN))), REST, ease(seg(t, TE - 0.6, TE - 0.1))); if (t < TE - 0.5) embers(ctx, dt, et(rnd(-16, 18), 0.5, rnd(-18, 18)), 34, 4, 8, 5);
  if (t < TN) { const k = ease(seg(t, TX + 0.2, TN)); film(ctx, m, 'hit', et(lerp(-44, -50, k), lerp(17, 24, k), 30 * sd), et(2, lerp(10, 8, k)), 72, 12, 0.03 * sd); }
  else if (t < TE - 0.5) { const k = ease(seg(t, TN, TE - 0.5)); if (once('fade')) ctx.grade(2, 0, 1.3); const q = around(A, f); film(ctx, m, 'after', q(lerp(7, 12.5, k), lerp(2.4, 6.5, k), lerp(-5, -7, k)), q(-1.5, lerp(2.2, 2.8, k)), 64, 12); }
  else { ctx.cine(null); if (once('clear')) ctx.hud(true); }
  if (t < TE) return false; finish(a, m); return true;
}
// nobody near: it still comes out, goes round once and leaves. It stays unlocked for the next try
function extractMiss(m, a, dt, ctx, once) {
  const { fx, mfx, awk, brt } = ctx, t = m.t, A = a.pos, f = m.f, g = m.g, D = awk.dragon, W = mfx.spin, at = around(V(m.a0.x, g, m.a0.z), f), TO = 0.35, TE = 1.5; A.copy(m.a0); A.y = ctx.ground(A.x, A.z); a.yaw = m.yaw;
  if (t > TO) {
    if (once('g')) { const tail = []; for (let i = 0; i < 30; i++) tail.push(at(-3, -3 - i)); D.start(tail); D.fire(0); mfx.blast(A, 18, 0xc9a8ff); brt.shell(V(A.x, g + 3, A.z), 11, 0.7, 1); brt.wall(A, 8, 7, 0.7, 1); W.wave(V(A.x, g + 1, A.z), UP, 2, 16, 0.5, 0xffffff); W.wave(V(A.x, g + 1.4, A.z), UP, 1.5, 11, 0.55, 0x8a4dff, { wait: 0.05 }); fx.cracks(A, 1.5); ctx.say('roar', 0.9, 0.95); ctx.shake(0.8); }
    const path = (q) => { const u = (q - TO) / (TE - TO), w = 3 + u * 6, r = 5 + 4 * u; return at(Math.cos(w) * r + 30 * u * u * u, 1 + 46 * u * u, Math.sin(w) * r); }; D.set(path(t), path(t + 0.03).sub(path(t - 0.03)).normalize(), 2, 0.5, 1, 1 - seg(t, TE - 0.4, TE), 0.4);
  }
  a.override = t < TO ? blend(REST, drained(0), ease(t / TO)) : blend(roarOut(0), REST, ease(seg(t, TE - 0.3, TE)));
  if (t < TE) return false; finish(a, m); return true;
}
