// Finishers. Any punch that would knock someone out turns into one of these instead, a different one for every punch:
//   0 M1        Point Blank     fist held in their gut, then the dragon blows them across the square
//   1 M2        Spin Cycle      the hook spins them like a top and a wheel kick sends them off
//   2 M3        Seven Claws     claw marks from every side, one quiet second, then the cross
//   3 M4        Dragon Cannon   the dragon flies out of his fist, takes them with it and blows up
//   4 uppercut  Rising Dragon   it coils up around them into the sky and bursts
//   5 dash      Road Burn       runs them along the floor, then boots them away
//   6 slam      Falling Dragon  up high with them, then down with the dragon on top
// m.v = which one. The knockout only happens on the last hit.
import { PURPLE, PALE } from './fx.mjs?v=13';
import { c01, ease, out, lerp, seg, V, TAU, HOT, fling, floor, splash, crater, finish, look, rocked, limp } from './move-util.mjs?v=1';

export const FIN_DMG = 26;          // more than anyone who can be finished has left
const UP = V(0, 1, 0), rnd = (a, b) => a + Math.random() * (b - a); let cuts = 5000;
const END = [1.5, 1.6, 2.05, 2.35, 2.3, 1.75, 2.3];

// ---------- poses ----------
const jab = (k = 1, low = 0) => (P) => { P.bob = -0.45 * k - low; P.torso.x = 0.25 * k; P.torso.y = 0.75 * k; P.head.y = -0.65 * k; P.sz = 0.3 * k; P.armR.x = -1.5 * k; P.armR.pz = 0.5 * k; P.armR.b = 0.04; P.armL.x = 0.55 * k; P.armL.b = 1.6 * k; P.armL.z = 0.25 * k; P.legL.x = -0.85 * k; P.legL.b = 0.6 * k; P.legR.x = 0.75 * k; };
const wind = (k = 1) => (P) => { P.bob = -0.85 * k; P.torso.x = 0.3 * k; P.torso.y = -0.95 * k; P.head.y = 0.85 * k; P.armR.x = 0.85 * k; P.armR.b = 1.9 * k; P.armR.z = -0.35 * k; P.armL.x = -1.35 * k; P.armL.z = 0.1; P.armL.b = 0.35 * k; P.legL.x = -0.95 * k; P.legL.b = 0.7 * k; P.legR.x = 0.85 * k; P.legR.b = 0.3; };
const fold = (P) => { P.torso.x = 0.95; P.head.x = 0.5; P.armL.x = P.armR.x = -1.35; P.armL.z = 0.25; P.armR.z = -0.25; P.armL.b = P.armR.b = 0.35; P.legL.x = -0.75; P.legR.x = -0.5; P.legL.b = P.legR.b = 0.35; };
const kick = (k) => (P) => { P.bob = -0.1; P.torso.x = -0.55 * k; P.torso.y = 0.35 * k; P.head.x = 0.35 * k; P.legR.x = lerp(0.5, -1.65, k); P.legR.pz = 0.3 * k; P.legR.b = 0.9 * (1 - k); P.legL.x = 0.2 * k; P.armL.x = -0.6; P.armL.z = 0.9 * k; P.armR.z = -0.9 * k; P.armR.x = 0.5 * k; P.armL.b = P.armR.b = 0.5; };
const star = (P) => { P.torso.x = -0.3; P.head.x = -0.35; P.armL.z = 1.5; P.armR.z = -1.5; P.armL.x = P.armR.x = -0.2; P.legL.z = 0.4; P.legR.z = -0.4; P.legL.x = -0.2; P.legR.x = 0.15; };
const slashP = (s) => (P) => { P.bob = -0.5; P.torso.x = 0.4; P.torso.y = 0.8 * s; P.head.y = -0.6 * s; const J = s > 0 ? P.armR : P.armL, K = s > 0 ? P.armL : P.armR; J.x = -1.5; J.z = 0.35 * s; J.pz = 0.4; J.b = 0.1; K.x = 0.7; K.b = 1; P.legL.x = -0.7 * s; P.legR.x = 0.7 * s; };
const fistUp = (k) => (P) => { P.bob = -0.1; P.torso.x = -0.15 * k; P.torso.y = 0.4 * k; P.head.x = -0.5 * k; P.armR.x = -3.0 * k; P.armR.b = 0.05; P.armL.x = 0.45 * k; P.armL.b = 1.2 * k; P.legL.x = -0.9 * k; P.legL.b = 1.4 * k; P.legR.x = 0.15 * k; };
const crouch = (k) => (P) => { P.bob = -1.15 * k; P.torso.x = 0.75 * k; P.head.x = -0.3 * k; P.armR.x = -0.75 * k; P.armL.x = 0.6 * k; P.armL.z = 0.1 + 0.55 * k; P.armR.z = -0.1; P.armL.b = P.armR.b = 0.4 * k; P.legL.x = -1.25 * k; P.legL.b = 1.1 * k; P.legR.x = 0.9 * k; P.legR.b = 0.4 * k; };

const WHITE = 0xffffff, VIO = 0x9a4dff, two = (i) => (i % 2 ? WHITE : VIO);

// everything one finisher needs, worked out from where it started
function kit(m, a, ctx) {
  const { mfx } = ctx, T = m.T, f = m.f, s = V(f.z, 0, -f.x), g = m.g, X = m.p0, W = mfx.spin;
  const k = { T, f, s, g, X, W };
  k.at = (b, y, q = 0) => V(X.x + f.x * b + s.x * q, g + y, X.z + f.z * b + s.z * q);                         // around where they were standing
  k.put = (e, b, y = null, q = 0) => { e.pos.x = X.x + f.x * b + s.x * q; e.pos.z = X.z + f.z * b + s.z * q; ctx.collide(e.pos); const G = ctx.ground(e.pos.x, e.pos.z); e.pos.y = y === null ? G : Math.max(G, g + y); };
  // ang: 0 = in front of him, PI = behind. cut = jump there instead of gliding
  k.shot = (p, y, ang, pitch, dist, fov, cut, roll = 0) => { let id; if (cut) { m.cut = m.cut || {}; id = m.cut[cut] = m.cut[cut] || ++cuts; } ctx.cine({ ...look(p, y, m.yaw + ang * m.side, pitch, dist, fov), cut: id, roll: roll * m.side }); };
  k.chest = (e) => V(e.pos.x, e.pos.y + 2.9, e.pos.z);
  k.ko = (push, lift) => { ctx.hit(T, FIN_DMG, true, a); if (push !== undefined) fling(a, T, f, push, lift, 2.4, ctx); };
  k.boom = (p, sh, art) => { ctx.say('heavy', 1, 0.85); ctx.shake(sh); ctx.hitstop(0.13); ctx.art(m.v, art, [a.f, T.f], p, f); ctx.slowmo(0.5, 0.35); };
  // something that happens every `iv` seconds
  k.tick = (u) => { const n = Math.floor(u); if (n === m.n) return false; m.n = n; return true; };
  k.fly = (b0, y0, gap, dy, dir) => { for (let i = 0; i < 5; i++) W.wave(k.at(b0 + i * gap, y0 + i * dy), dir, 1.4, 6 + i * 2, 0.5 + i * 0.06, two(i), { wait: i * 0.04, thick: 0.3, dir: i % 2 ? 1 : -1 }); };
  k.soul = (c, v) => W.ghost(T.f, 0.65, c, 1, v);
  return k;
}

const FIN = [
  // ---------- Point Blank ----------
  (m, a, t, ctx, once, K) => {
    const { fx, mfx, awk } = ctx, { T, f, g, at, put, shot, W } = K, A = a.pos, TB = 0.5;
    if (t < TB) {
      const k = out(seg(t, 0, 0.12)), j = Math.sin(t * 90) * 0.05 * seg(t, 0.1, TB); put(a, lerp(-3.2, -2.5, k)); put(T, 0.35 * k + j, 0.75 * k); T.override = fold; a.override = jab(1, 0.25);
      if (t > 0.12 && K.tick((t - 0.12) / 0.09)) { W.wave(at(-0.9, 3.1), f, 6 - m.n * 0.6, 0.6, 0.2, two(m.n), { thick: 0.22 }); fx.glow(a.f.hand.R, 0.2, 2 + m.n * 0.7); }
      if (once('charge')) { ctx.say('charge', 1, 1.1); fx.big.dust(A, 8, 2, 9, 3); fx.ring(A, 8, 0.4, PALE); } ctx.shake(0.12 + 0.3 * seg(t, 0.1, TB));
      shot(at(-1, 0), g + 3.1, 1.25, 0.06, lerp(11, 8.5, t / TB), 52); return;
    }
    if (once('blast')) {
      const p = at(1, 3.2); K.boom(p, 1.5, 0.5); K.ko(86, 15); awk.tunnel(at(0.5, 3.2), m.yaw, 62, 3.6, 0.6); awk.star(p, 10, 0.35); fx.big.lightning(A, 4, 6); mfx.blast(A, 17, 0xe6d4ff); mfx.shock(A, 26, 0.6, WHITE); fx.cracks(A, 1.4); fx.debris(A, 16, 1.1); awk.billow(A, 9, 2, 14, 4, 0.8, 0);
      mfx.spirit(at(2, 4.5), at(34, 6), 0.9, 7, 19, ctx.camRight(f)); K.fly(2, 3.4, 6, 0, f); K.soul(0xb58aff, f.clone().multiplyScalar(12));
    }
    const r = 1 - ease(seg(t, 1.1, END[0])); put(a, -2.5 - 1.6 * out(seg(t, TB, TB + 0.35))); a.override = (P) => { jab(r, 0.25 * r)(P); P.torso.x -= 0.25 * r * (1 - seg(t, TB, TB + 0.2)); };
    if (t < 1.25) shot(at(3, 0), g + 3.8, lerp(1.25, 2.5, ease(seg(t, TB + 0.05, TB + 0.4))), 0.1, lerp(9, 17, out(seg(t, TB, TB + 0.35))), 74); else ctx.cine(null);
  },
  // ---------- Spin Cycle ----------
  (m, a, t, ctx, once, K) => {
    const { fx, mfx, awk } = ctx, { T, f, g, at, put, shot, W } = K, A = a.pos, TK = 0.68;
    if (t < TK) {
      const u = seg(t, 0, TK), q = ease(seg(t, 0.36, TK)); put(T, 0.8 * out(u), 2 * Math.sin(Math.PI * Math.min(0.62, u))); T.yaw = m.yaw + Math.PI + TAU * 3 * (1 - (1 - u) ** 1.5); T.override = star; put(a, lerp(-3.2, -3.4, u), 1.6 * Math.sin(Math.PI * 0.5 * q)); a.yaw = m.yaw + TAU * q * m.side;
      a.override = t < 0.36 ? (P) => { const k = ease(seg(t, 0, 0.3)); P.bob = -0.9 * k; P.torso.y = -1 * m.side * k; P.torso.x = 0.35 * k; P.armL.x = -1; P.armR.x = -0.6; P.armL.b = P.armR.b = 1.4; P.legL.x = -0.6; P.legR.x = 0.7; P.legR.b = 0.6; } : kick(q * q);
      if (K.tick(t / 0.065)) { const c = K.chest(T); W.wave(c.setY(c.y + rnd(-1.8, 1.4)), V(rnd(-0.25, 0.25), 1, rnd(-0.25, 0.25)), 1.6, rnd(3.6, 6.2), 0.36, two(m.n), { dir: m.n % 2 ? 1 : -1 }); if (m.n % 3 === 0) { W.ghost(T.f, 0.25, 0x7a35ff, 0.6); ctx.say('swing', 0.5, 0.9 + u * 0.7); } if (q > 0) W.ghost(a.f, 0.28, 0x8a4dff, 0.7); }
      if (t > 0.34 && once('charge')) { ctx.say('rise', 0.9, 1.1); ctx.trail(a, 'legR', 2.4); fx.glow(a.f.spin, 0.4, 2.6); fx.big.dust(A, 6, 2, 9, 3); }
      shot(at(-1, 0), g + 3.6, lerp(1.1, 0.75, u), 0.1, lerp(13, 11, u), 58, null, 0.05); return;
    }
    if (once('blast')) {
      const p = at(0.6, 4.4); a.yaw = m.yaw; K.boom(p, 1.5, 0.48); K.ko(70, 30); ctx.trailEnd(); mfx.slash(at(-1.2, 4), m.yaw, 10, 0.25 * m.side, 0.42); mfx.slash(at(-1.2, 4.4), m.yaw, 7, -0.5 * m.side, 0.36, 0xd9b8ff); awk.star(p, 10, 0.36); awk.wheel(p, 15, 0.6, 0xb48cff, 0.5, m.side); fx.big.impact(p, 12, 0.5, 0xd9b0ff); mfx.shock(A, 22, 0.5, WHITE); K.soul(0xb58aff, f.clone().multiplyScalar(10)); K.fly(2, 4.6, 4.5, 1.5, f.clone().setY(0.35));
    }
    const u = seg(t, TK, TK + 0.4), r = 1 - ease(seg(t, 1.2, END[1])); put(a, -3.4, 1.6 * (1 - u * u)); a.override = t < TK + 0.32 ? kick(1 - 0.25 * u) : crouch(0.6 * r); if (u >= 1 && once('land')) { ctx.say('land', 0.7); fx.big.dust(A, 8, 2, 10, 3); }
    if (t < 1.35) shot(at(3, 0), g + 4.2, lerp(0.75, 2.3, ease(seg(t, TK + 0.06, TK + 0.45))), 0.08, lerp(11, 17, out(seg(t, TK, TK + 0.4))), 74); else ctx.cine(null);
  },
  // ---------- Seven Claws ----------
  (m, a, t, ctx, once, K) => {
    const { fx, mfx, awk } = ctx, { T, f, g, X, at, put, shot, W } = K, A = a.pos, N = 7, T0 = 0.1, iv = 0.1, TQ = T0 + N * iv, TX = 1.16;
    if (t < TQ) {
      const n = Math.max(0, Math.floor((t - T0) / iv)), q = n % 2 ? 1 : -1, u = c01((t - T0) / iv - n), w = q * lerp(-1, 1, out(u)) * 1.15, r = 3.5;      // back and forth across the front of them, never behind
      put(a, -r * Math.cos(w), null, r * Math.sin(w)); a.yaw = Math.atan2(X.x - A.x, X.z - A.z); a.override = slashP(q); put(T, 0.12 * q, 0.35 + 0.25 * (n % 2)); T.override = rocked(n, 1.15);
      if (t > T0 && n !== m.n) { m.n = n; const p = at(-0.4, 2.2 + (n * 5 % 4) * 0.6); awk.claws(p, q * rnd(0.35, 1.1), rnd(8, 11), 0.75, 0.3, 3, 1, n % 2 ? VIO : 0xd58bff); W.ghost(a.f, 0.4, 0x8a4dff, 0.9); fx.big.spark(p, 4, 0xd9b8ff); fx.burst(p, 7, 18, PURPLE); T.f.flash(); ctx.shake(0.35); ctx.say('hit', 0.9, 1 + n * 0.06); ctx.say('swing', 0.6, 1.2 + n * 0.05); }
      shot(at(-0.6, 0), g + 3, lerp(2.1, 1.5, seg(t, 0, TQ)), 0.12, 13, 60); return;
    }
    if (t < TX) {                              // everything stops
      const u = out(seg(t, TQ, TQ + 0.2)), k = ease(seg(t, TQ, TQ + 0.25)); put(a, lerp(-3.4, -5.2, u)); a.yaw = m.yaw; put(T, 0, 0.5 * (1 - u)); T.override = (P) => { limp(P); P.bob = -0.4 * u; P.torso.x = 0.35 * u; P.head.x = 0.5 * u; };
      a.override = (P) => { P.bob = -1.15 * k; P.torso.x = 0.6 * k; P.head.x = -0.45 * k; P.armL.x = P.armR.x = -1.5 * k; P.armL.z = -0.75 * k; P.armR.z = 0.75 * k; P.armL.b = P.armR.b = 0.7 * k; P.legL.x = -1.15 * k; P.legL.b = 0.9 * k; P.legR.x = 0.95 * k; };
      if (once('quiet')) { fx.big.dust(A, 8, 1.6, 8, 3); ctx.say('land', 0.6); } if (t > TQ + 0.1 && once('charge')) { ctx.say('charge', 0.9, 1.5); fx.glow(a.f.hand.R, 0.3, 4); fx.glow(a.f.hand.L, 0.3, 4); W.wave(K.chest(a), UP, 9, 1, 0.25, 0xb48cff, { thick: 0.2 }); }
      shot(at(-2.6, 0), g + 2.8, 1.45, 0.02, lerp(13, 10, seg(t, TQ, TX)), 50); return;
    }
    const u = out(seg(t, TX, TX + 0.1)), r = 1 - ease(seg(t, 1.7, END[2])); put(a, lerp(-5.2, -2.6, u)); a.override = (P) => { P.bob = -0.7 * r; P.torso.x = 0.35 * r; P.head.x = -0.2 * r; P.armL.x = P.armR.x = -0.7 * r; P.armL.z = 0.1 + 1.25 * r; P.armR.z = -0.1 - 1.25 * r; P.armL.b = P.armR.b = 0.15; P.legL.x = -1.1 * r; P.legL.b = 0.7 * r; P.legR.x = 0.9 * r; };
    if (once('blast')) {
      const p = at(0, 3.2); awk.claws(p, 0.8, 30, 2.1, 0.6, 3, 2.4, VIO); awk.claws(p, -0.8, 30, 2.1, 0.6, 3, 2.4, 0xd58bff); K.boom(p, 1.6, 0.52); K.ko(52, 34); W.ghost(a.f, 0.5, 0x8a4dff, 1); K.soul(0xd9b8ff, f.clone().multiplyScalar(8).setY(6)); awk.star(p, 11, 0.35); awk.billow(at(3, 0), 6, 2, 13, 3, 0.7, 0); mfx.shock(at(0, 0), 26, 0.55, WHITE); fx.cracks(at(0, 0), 1.6); fx.debris(at(0, 0), 14, 1); fx.burst(p, 30, 26, HOT, 8); ctx.say('slam', 0.6, 1.4);
    }
    if (t < 1.75) shot(at(0.5, 0), g + 3.6, lerp(1.45, 2.4, ease(seg(t, TX + 0.12, TX + 0.45))), 0.07, lerp(11, 16, out(seg(t, TX, TX + 0.4))), 70); else ctx.cine(null);
  },
  // ---------- Dragon Cannon ----------
  (m, a, t, ctx, once, K) => {
    const { fx, mfx, awk } = ctx, { T, f, g, at, put, shot, W } = K, A = a.pos, TP = 0.62, TH = TP + 0.16, TE = 1.42, L = 46, D = awk.dragon;
    if (t < TP) {
      put(a, -4.2); put(T, 2.6 * out(seg(t, 0, 0.2))); T.override = (P) => { rocked(1, 0.8)(P); P.head.x = 0.3; }; a.override = wind(ease(seg(t, 0, 0.3)));
      if (once('charge')) { ctx.say('charge', 1, 0.75); ctx.say('roar', 0.5, 1.3); mfx.coil(a.f.spin, TP, 1.15); fx.glow(a.f.hand.R, TP, 5); mfx.blast(A, 12, 0xd9c2ff); fx.cracks(A, 1.1); }
      if (K.tick(t / 0.07)) { const b = at(-6.5 + rnd(-1, 1), 0.6, rnd(-3.5, 3.5)); awk.puff(b.x, b.y, b.z, f.x * 2, 5, f.z * 2, 1, rnd(1.6, 2.8), 0.55, m.n % 4 ? 0 : 1, 0.8, 4); W.wave(K.chest(a), V(rnd(-0.3, 0.3), 1, rnd(-0.3, 0.3)), 7, 1, 0.24, two(m.n), { thick: 0.18 }); } ctx.shake(0.2);
      shot(at(-2.6, 0), g + 2.9, lerp(1.35, 0.95, seg(t, 0, TP)), 0.02, lerp(13, 10.5, seg(t, 0, TP)), 56); return;
    }
    const r = 1 - ease(seg(t, 1.95, END[3])); put(a, lerp(-4.2, -2.6, out(seg(t, TP, TP + 0.07)))); a.override = jab(r, 0.3 * r);
    if (t < TE) {
      if (once('punch')) { const tail = []; for (let i = 0; i < 40; i++) tail.push(at(-2 - i * 0.12, 3.1 - i * 0.02)); D.start(tail); ctx.say('roar', 1, 1.05); ctx.say('heavy', 1, 0.8); ctx.shake(1.1); ctx.hitstop(0.08); awk.star(at(-0.4, 3.2), 9, 0.3); mfx.blast(A, 20, 0xe6d4ff); awk.tunnel(at(-0.5, 3.4), m.yaw, 50, 7, 0.75); K.fly(0, 3.4, 4, 0, f); T.f.flash(); }
      const u = seg(t, TP, TE), x = lerp(-1.4, L, u * (0.55 + 0.45 * u)), sc = lerp(0.7, 2.5, out(c01(u * 3))), p = at(x, 3.3 + 1.3 * out(c01(u * 2)) + Math.sin(u * 9) * 0.4, Math.sin(u * 7) * 1.1 * c01(u * 3));
      D.set(p, V(f.x, Math.sin(u * 9) * 0.06, f.z), sc, 0.55 + 0.1 * Math.sin(t * 40), 1, c01(u * 9), 0.45);
      if (t < TH) put(T, 2.6, 0.2); else { T.pos.copy(p).addScaledVector(f, sc * 2.5); T.pos.y -= 3; ctx.collide(T.pos); T.pos.y = Math.max(T.pos.y, ctx.ground(T.pos.x, T.pos.z)); } T.override = (P) => { star(P); P.torso.x = 0.5; P.armL.x = P.armR.x = -1.1; P.legL.x = P.legR.x = -0.9; };
      const q = Math.floor(x / 4); if (q !== m.q) { m.q = q; const b = at(x - 2, 0); b.y = ctx.ground(b.x, b.z); fx.big.dust(b, 5, 2, 12, 4); if (q % 2) { fx.cracks(b, 0.9); fx.debris(b, 5, 0.8); } awk.billow(b, 4, 1.5, 9, 3.4, 0.7, 0); ctx.shake(0.4); }
      // low beside him, then swing out and chase it
      shot(at(lerp(-1, x + 2, ease(c01(u * 2.2))), 0), g + lerp(3, 5.5, u), lerp(0.5, 1.75, ease(c01(u * 2.4))), 0.1, lerp(9, 27, out(c01(u * 1.6))), 70, null, -0.05); return;
    }
    if (once('blast')) {
      const p = V(T.pos.x, T.pos.y + 3, T.pos.z), b = m.E = V(T.pos.x, ctx.ground(T.pos.x, T.pos.z), T.pos.z); D.hide(); K.boom(p, 1.8, 0.55); ctx.say('slam', 1, 0.85); crater(b, b.y, 1.15, ctx, true); K.ko(16, 46); awk.star(p, 15, 0.4); awk.dome(p, 20, 0.7, 0xd9b8ff); awk.fan(b, 18, 0.4); awk.billow(b, 16, 4, 24, 8, 1.2, 0, 6); awk.plates(b, 7, 0.7, 2.6);
      for (let i = 0; i < 4; i++) W.wave(V(p.x, b.y + 1 + i * 2.4, p.z), UP, 3, 13 + i * 4, 0.6 + i * 0.06, two(i), { wait: i * 0.05 }); splash(a, b, 11, 3, T, ctx);
    }
    if (t < 2) shot(m.E, m.E.y + lerp(5, 8, seg(t, TE, 2)), lerp(1.75, 2.2, seg(t, TE, 2)), 0.16, lerp(27, 32, seg(t, TE, 2)), 68); else ctx.cine(null);
  },
  // ---------- Rising Dragon ----------
  (m, a, t, ctx, once, K) => {
    const { fx, mfx, awk } = ctx, { T, s, g, at, put, shot, W } = K, A = a.pos, T0 = 0.1, TB = 1.16, top = 32, D = awk.dragon, u = seg(t, T0, TB), climb = u * (0.45 + 0.55 * u);
    if (t < TB) {
      if (once('charge')) { const tail = []; for (let i = 0; i < 40; i++) tail.push(at(Math.cos(-i * 0.25) * 6, -1 - i * 0.7, Math.sin(-i * 0.25) * 6)); D.start(tail); ctx.say('roar', 0.9, 1.15); ctx.say('rise', 1, 0.7); fx.cracks(at(0, 0), 1.6); fx.debris(at(0, 0), 16, 1.2); mfx.blast(at(0, 0), 16, 0xe6d4ff); awk.column(at(0, 0), 1.7, 36, 0.5, 0xb48cff); awk.billow(at(0, 0), 10, 3, 13, 4.5, 0.9, 0); fx.glow(a.f.hand.R, 0.7, 4); }
      const w = u * TAU * 2.1, r = lerp(6.5, 3.4, u), y = 1 + (top + 6) * climb, w2 = w + 0.2, p = at(Math.cos(w) * r, y, Math.sin(w) * r), d = at(Math.cos(w2) * r, y + 2.4, Math.sin(w2) * r).sub(p).normalize(); D.set(p, d, lerp(1.1, 1.9, out(u)), 0.35 + 0.4 * u, 1, c01(u * 8), 0.3);
      put(T, 0, 0.5 + top * climb); T.yaw = m.yaw + Math.PI + w * 1.4; T.override = limp; put(a, -2.6, 5.5 * Math.sin(Math.PI * 0.5 * ease(seg(t, 0.04, 0.5)))); a.override = fistUp(out(seg(t, 0, 0.1)));
      if (K.tick(t / 0.075)) { W.wave(V(T.pos.x, T.pos.y + 1, T.pos.z), V(rnd(-0.2, 0.2), 1, rnd(-0.2, 0.2)), 2, rnd(6, 9), 0.45, two(m.n), { dir: m.n % 2 ? 1 : -1 }); if (m.n % 2) W.ghost(T.f, 0.3, 0x7a35ff, 0.5); } ctx.shake(0.22);
      shot(at(-1, 0), g + 3 + (top * 0.96) * climb, lerp(2.3, 2.7, u), lerp(0.02, -0.5, ease(c01(u * 1.5))), lerp(14, 25, ease(u)), 72, null, 0.06); return;
    }
    if (once('blast')) {
      const p = K.chest(T); m.y0 = A.y; D.hide(); K.boom(p, 1.6, 0.52); K.ko(13, 20); ctx.say('slam', 0.8, 1.2); awk.star(p, 17, 0.45); awk.dome(p, 17, 0.7, 0xd9b8ff); awk.wheel(p, 24, 0.7, 0xb48cff, 0.4); fx.big.impact(p, 20, 0.6, 0xd9b0ff); fx.burst(p, 40, 34, HOT, 4); fx.burst(p, 26, 22, PALE, 4); K.soul(0xd9b8ff, V(0, 9, 0));
      const n = awk.low ? 8 : 18; for (let i = 0; i < n; i++) { const w = i / n * TAU, q = rnd(14, 24); awk.puff(p.x, p.y, p.z, Math.cos(w) * q * s.x, Math.sin(w) * q, Math.cos(w) * q * s.z, 2, rnd(3.5, 6), rnd(0.6, 1), i % 4 ? 0 : 1, 0.9, -5); } for (let i = 0; i < 4; i++) W.wave(p, V(rnd(-0.5, 0.5), 1, rnd(-0.5, 0.5)), 2, 10 + i * 4, 0.6, two(i), { wait: i * 0.04 });
    }
    const q = seg(t, TB, TB + 0.42), r = 1 - ease(seg(t, 1.95, END[4])); put(a, -2.6, (m.y0 - g) * (1 - q * q)); a.override = q < 1 ? fistUp(1 - 0.5 * q) : (P) => { P.bob = -0.5 * r * (1 - seg(t, 1.6, 1.8)); P.armR.x = -2.9 * r; P.armR.z = -0.1; P.torso.y = 0.25 * r; P.head.x = -0.2 * r; P.armL.b = 0.5 * r; P.legL.x = -0.4 * r; P.legR.x = 0.35 * r; };
    if (q >= 1 && once('land')) { ctx.say('land', 0.8, 0.8); fx.big.dust(A, 10, 2.4, 12, 3.4); fx.ring(A, 10, 0.4, PALE); ctx.shake(0.4); }
    if (t < TB + 0.4) shot(at(-1, 0), g + 3 + top * 0.96, 2.7, -0.5, 27, 72); else if (t < 2) shot(A, g + 3.6, 0.55, -0.04, lerp(13, 11, seg(t, TB + 0.4, 2)), 58, 'him'); else ctx.cine(null);
  },
  // ---------- Road Burn ----------
  (m, a, t, ctx, once, K) => {
    const { fx, mfx, awk } = ctx, { T, f, s, g, at, put, shot, W } = K, A = a.pos, TG = 0.12, TR = 0.78, TK = 1, L = 34, x = L * seg(t, TG, TR) ** 1.15;
    if (t < TR) {
      put(T, x + 0.4, 0); T.lie = out(seg(t, 0.02, TG + 0.05)); T.override = (P) => { P.head.x = -0.3; P.armL.z = 1.5; P.armR.z = -1.4; P.armL.x = P.armR.x = -0.4 + Math.sin(t * 60) * 0.15; P.legL.x = -0.6 + Math.sin(t * 50) * 0.2; P.legR.x = -0.35; P.legL.b = 0.7; }; put(a, x - 1.5);
      const c = t * 26; a.override = (P) => { const q = Math.sin(c), z = Math.cos(c); P.bob = -1.05 + Math.abs(z) * 0.2; P.torso.x = 1.05; P.head.x = -0.75; P.armR.x = -1.15; P.armR.pz = 0.4; P.armR.b = 0.1; P.armL.x = 1; P.armL.b = 0.7; P.legL.x = -0.3 - q * 1.15; P.legR.x = -0.3 + q * 1.15; P.legL.b = 0.6 + 0.7 * Math.max(0, z); P.legR.b = 0.6 + 0.7 * Math.max(0, -z); };
      if (once('charge')) { ctx.say('dash', 1, 0.7); ctx.say('slam', 0.7, 1.3); fx.glow(a.f.hand.R, 0.8, 3.4); fx.cracks(T.pos, 1.4); mfx.blast(A, 13, 0xd9c2ff); }
      if (K.tick(x / 2.6)) { const b = at(x - 1.5, 0); b.y = ctx.ground(b.x, b.z); fx.debris(b, 5, 0.9); fx.big.dust(b, 4, 1.4, 13, 3.6); fx.burst(V(b.x, b.y + 0.6, b.z), 6, 20, PURPLE, 8); W.ghost(a.f, 0.3, 0x8a4dff, 0.8); if (m.n % 2) { fx.cracks(b, 0.85); awk.streak(V(b.x, b.y + rnd(0.6, 4), b.z).addScaledVector(s, rnd(-3, 3)), f, 13, 0.3, 0.22, 0xd9b8ff); } } ctx.shake(0.42);
      shot(at(x - 0.5, 0), g + 2.6, 1.35, 0.06, lerp(12, 13.5, seg(t, 0, TR)), 74, null, -0.06); return;
    }
    const u = out(seg(t, TR, TK)), r = 1 - ease(seg(t, 1.45, END[5]));
    if (t < TK) {
      put(T, L + 0.4 + 1.2 * u, 4.2 * u); T.lie = 0; T.spinX = -Math.PI / 2 - TAU * 0.7 * u; T.override = limp; put(a, L - 1.5 + 0.2 * u); a.override = (P) => { const q = ease(seg(t, TR + 0.04, TK)); P.bob = -0.9 * (1 - q); P.torso.x = 0.5 * (1 - q) - 0.2 * q; P.torso.y = -0.7 * q; P.armL.z = 0.6; P.armR.z = -0.6; P.armL.b = P.armR.b = 0.8; P.legR.x = 0.95 * q; P.legR.b = 1.2 * q; P.legL.x = -0.2; };
      if (once('toss')) { ctx.say('rise', 0.9, 1.2); fx.ring(T.pos, 9, 0.35, PALE); fx.big.dust(A, 10, 2.5, 14, 4); }
    } else {
      if (once('blast')) { const p = at(L + 1.6, 4.6); K.boom(p, 1.5, 0.48); K.ko(74, 24); mfx.slash(at(L - 0.5, 4), m.yaw, 9, 1.35, 0.4); awk.star(p, 10, 0.35); awk.tunnel(p, m.yaw, 50, 6, 0.6); fx.big.impact(p, 12, 0.5, 0xd9b0ff); mfx.shock(A, 24, 0.5, WHITE); fx.cracks(A, 1.3); K.soul(0xb58aff, f.clone().multiplyScalar(12)); K.fly(L + 2, 4.8, 5, 1.2, f.clone().setY(0.25)); }
      put(a, L - 1.3); a.override = t < TK + 0.28 ? kick(1) : crouch(0.5 * r);
    }
    if (t < 1.5) shot(at(L + 1, 0), g + 3.8, lerp(1.35, 2.35, ease(seg(t, TK + 0.05, TK + 0.4))), 0.06, lerp(12.5, 17, out(seg(t, TK, TK + 0.4))), 74); else ctx.cine(null);
  },
  // ---------- Falling Dragon ----------
  (m, a, t, ctx, once, K) => {
    const { fx, mfx, awk } = ctx, { T, f, g, at, put, shot, W } = K, A = a.pos, TU = 0.6, TH = 0.98, TI = 1.2, top = 24, D = awk.dragon, TE = END[6];
    if (t < TI) {
      const u = out(seg(t, 0.06, TU)), k = seg(t, TH, TI), y = t < TH ? top * u + 0.6 * Math.sin(seg(t, TU, TH) * Math.PI) : top * (1 - k * k); put(T, 0, y); put(a, t < TU ? lerp(-2.6, -1.4, u) : lerp(-1.4, -0.2, seg(t, TU, TH)), t < TH ? y + 3 * seg(t, TU, TH) : y + 3 * (1 - k * 0.6));
      T.override = t < TU ? limp : (P) => { star(P); P.torso.x = -0.5; }; T.spinX = t < TU ? 0 : -Math.PI / 2 * ease(seg(t, TU, TH)); a.spinX = t < TU ? TAU * ease(seg(t, 0.1, TU)) : 0;
      if (t < TU) a.override = (P) => { P.armL.x = P.armR.x = -1.5; P.armL.b = P.armR.b = 0.4; P.legL.x = -1; P.legR.x = -0.8; P.legL.b = 1.5; P.legR.b = 1.4; };
      else { const q = ease(seg(t, TU, TH)), z = out(seg(t, TH, TH + 0.09)); a.override = (P) => { P.armL.x = P.armR.x = lerp(-3 * q, -0.75, z); P.armL.z = -0.2; P.armR.z = 0.2; P.armL.b = P.armR.b = 0.25; P.torso.x = lerp(-0.45 * q, 0.75, z); P.head.x = 0.35 * q; P.legL.x = -0.9; P.legL.b = 1.5; P.legR.x = 0.3; P.legR.b = 1.2; }; }
      if (once('charge')) { ctx.say('dash', 1, 0.8); fx.cracks(A, 1.3); fx.debris(A, 14, 1.1); mfx.blast(A, 15, 0xe6d4ff); fx.big.dust(A, 10, 2.5, 14, 4); }
      if (t < TU && K.tick(t / 0.07)) { W.wave(K.chest(a), V(rnd(-0.3, 0.3), 1, rnd(-0.3, 0.3)), 2, rnd(6, 8), 0.42, two(m.n), { dir: m.n % 2 ? 1 : -1 }); W.ghost(a.f, 0.3, 0x7a35ff, 0.6); }
      if (t > TU - 0.12) {                     // it rears up over them, then comes down with him
        if (once('form')) { const tail = []; for (let i = 0; i < 46; i++) tail.push(at(16 + i * 0.9, top - 4 - i * 0.7, Math.sin(i * 0.3) * 3)); D.start(tail); ctx.say('roar', 1, 0.95); }
        const q = ease(seg(t, TU - 0.12, TH - 0.1)), p = t < TH ? at(lerp(15, 11, q), top + lerp(0, 8.5, q)) : at(lerp(11, 2, k ** 0.6), y + lerp(8.5, 12, k)), d = t < TH ? V(-f.x, lerp(0.2, -0.35, q), -f.z) : V(-f.x * 0.25, -1, -f.z * 0.25); D.set(p, d.normalize(), lerp(2, 3.2, q), t < TH ? 0.9 * q : 0.75, 1, q, 0.35 + 0.3 * k);
      }
      if (t > TH && once('dive')) { ctx.say('dash', 1, 0.6); mfx.beam(a.f.spin, TI - TH, 22, false, 3); } ctx.shake(t > TH ? 0.5 : 0.18);
      if (t < TH) shot(at(0, 0), g + 3.4 + y, lerp(2.2, 2.75, seg(t, 0, TH)), lerp(0.1, -0.12, seg(t, 0.1, TU)), lerp(14, 23, ease(seg(t, 0, TH))), 70, null, 0.05); else shot(at(0, 0), g + 3 + y * 0.85, 2.4, lerp(0.05, 0.35, k), 24, 80, 'dive');
      return;
    }
    if (once('blast')) {
      const p = at(0, 0); p.y = ctx.ground(p.x, p.z); D.hide(); a.spinX = T.spinX = 0; K.boom(V(p.x, p.y + 2, p.z), 2, 0.52); ctx.say('slam', 1, 0.75); crater(p, p.y, 1.45, ctx, true); K.ko(); awk.fan(p, 24, 0.45); awk.star(V(p.x, p.y + 3, p.z), 16, 0.4); awk.column(p, 3.4, 46, 0.6, 0xb48cff); awk.dome(p, 22, 0.7, 0xd9b8ff); awk.billow(p, 12, 6, 12, 4.6, 0.75, 0, 3); awk.plates(p, 8, 0.8, 2.6);
      for (let i = 0; i < 4; i++) W.wave(V(p.x, p.y + 1 + i * 1.8, p.z), UP, 3, 10 + i * 2.6, 0.55 + i * 0.06, two(i), { wait: i * 0.04 }); splash(a, p, 12, 3, T, ctx);
    }
    const r = 1 - ease(seg(t, 1.8, TE - 0.1)), b = seg(t, TI, TI + 0.36), h = seg(t, TI + 0.05, TI + 0.4); put(a, lerp(-0.2, -2.8, out(h)), 1.6 * Math.sin(Math.PI * h)); a.override = crouch(r);
    if (!m.done.end) { put(T, 0.8, 1.5 * Math.sin(Math.PI * b) * (1 - b * 0.4)); T.lie = 1; T.override = star; } if (t > TI + 0.4 && once('end')) floor(a, T, ctx);
    if (t < 1.95) shot(at(-0.6, 0), g + lerp(3, 3.6, seg(t, TI, 1.9)), lerp(2.4, 1.9, ease(seg(t, TI + 0.1, 1.9))), lerp(0.35, 0.14, ease(seg(t, TI, 1.9))), lerp(24, 18, seg(t, TI, 1.9)), 70); else ctx.cine(null);
  },
];

export function stepFinish(m, a, dt, ctx, once) {
  const { fx } = ctx, t = m.t, K = m.K && m.K.ctx === ctx ? m.K.k : (m.K = { ctx, k: kit(m, a, ctx) }).k, T = m.T;
  if (once('touch')) { ctx.hud(false); ctx.trailEnd(); T.f.flash(); ctx.hitstop(0.07); ctx.shake(0.45); ctx.say('heavy', 0.9, 1.25); fx.big.spark(K.at(-1, 3.2), 5); }
  FIN[m.v](m, a, t, ctx, once, K);
  if (t > END[m.v] - 0.35 && once('back')) ctx.hud(true);
  if (t < END[m.v]) return false;
  finish(a, m); a.pos.y = ctx.ground(a.pos.x, a.pos.z); return true;
}
