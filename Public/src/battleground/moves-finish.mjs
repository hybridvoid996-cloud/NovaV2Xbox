// Finishers. Any punch that would knock someone out turns into one of these instead, a different one for every punch:
//   0 M1        Beatdown        boxes them across the square, stands them up, then one straight
//   1 M2        Air Juggle      sweep, three kicks up into the sky, then an axe kick into the floor
//   2 M3        Dragon Claws    cuts them from spot to spot at a sprint, stops with his back turned, then it lands
//   3 M4        Dragon Cannon   the dragon flies out of his fist, takes them with it and blows up
//   4 uppercut  Rising Dragon   it coils up around them into the sky and bursts
//   5 dash      Road Burn       runs them along the floor, then boots them away
//   6 slam      Falling Dragon  up high with them, then down with the dragon on top
// m.v = which one. The knockout only happens on the last hit.
import { PURPLE, PALE } from './fx.mjs?v=13';
import { c01, ease, out, lerp, seg, V, TAU, HOT, fling, floor, splash, crater, finish, look, rocked, limp } from './move-util.mjs?v=1';

export const FIN_DMG = 26;          // more than anyone who can be finished has left
const UP = V(0, 1, 0), rnd = (a, b) => a + Math.random() * (b - a); let cuts = 5000;
const END = [2.45, 2.65, 2.75, 2.35, 2.3, 1.75, 2.3];

// ---------- poses ----------
const jab = (k = 1, low = 0) => (P) => { P.bob = -0.45 * k - low; P.torso.x = 0.25 * k; P.torso.y = 0.75 * k; P.head.y = -0.65 * k; P.sz = 0.3 * k; P.armR.x = -1.5 * k; P.armR.pz = 0.5 * k; P.armR.b = 0.04; P.armL.x = 0.55 * k; P.armL.b = 1.6 * k; P.armL.z = 0.25 * k; P.legL.x = -0.85 * k; P.legL.b = 0.6 * k; P.legR.x = 0.75 * k; };
const wind = (k = 1) => (P) => { P.bob = -0.85 * k; P.torso.x = 0.3 * k; P.torso.y = -0.95 * k; P.head.y = 0.85 * k; P.armR.x = 0.85 * k; P.armR.b = 1.9 * k; P.armR.z = -0.35 * k; P.armL.x = -1.35 * k; P.armL.z = 0.1; P.armL.b = 0.35 * k; P.legL.x = -0.95 * k; P.legL.b = 0.7 * k; P.legR.x = 0.85 * k; P.legR.b = 0.3; };
const fold = (P) => { P.torso.x = 0.95; P.head.x = 0.5; P.armL.x = P.armR.x = -1.35; P.armL.z = 0.25; P.armR.z = -0.25; P.armL.b = P.armR.b = 0.35; P.legL.x = -0.75; P.legR.x = -0.5; P.legL.b = P.legR.b = 0.35; };
const kick = (k) => (P) => { P.bob = -0.1; P.torso.x = -0.55 * k; P.torso.y = 0.35 * k; P.head.x = 0.35 * k; P.legR.x = lerp(0.5, -1.65, k); P.legR.pz = 0.3 * k; P.legR.b = 0.9 * (1 - k); P.legL.x = 0.2 * k; P.armL.x = -0.6; P.armL.z = 0.9 * k; P.armR.z = -0.9 * k; P.armR.x = 0.5 * k; P.armL.b = P.armR.b = 0.5; };
const star = (P) => { P.torso.x = -0.3; P.head.x = -0.35; P.armL.z = 1.5; P.armR.z = -1.5; P.armL.x = P.armR.x = -0.2; P.legL.z = 0.4; P.legR.z = -0.4; P.legL.x = -0.2; P.legR.x = 0.15; };
const slashP = (s) => (P) => { P.bob = -0.5; P.torso.x = 0.4; P.torso.y = 0.8 * s; P.head.y = -0.6 * s; const J = s > 0 ? P.armR : P.armL, K = s > 0 ? P.armL : P.armR; J.x = -1.5; J.z = 0.35 * s; J.pz = 0.4; J.b = 0.1; K.x = 0.7; K.b = 1; P.legL.x = -0.7 * s; P.legR.x = 0.7 * s; };
const fistUp = (k) => (P) => { P.bob = -0.1; P.torso.x = -0.15 * k; P.torso.y = 0.4 * k; P.head.x = -0.5 * k; P.armR.x = -3.0 * k; P.armR.b = 0.05; P.armL.x = 0.45 * k; P.armL.b = 1.2 * k; P.legL.x = -0.9 * k; P.legL.b = 1.4 * k; P.legR.x = 0.15 * k; };
// boxing: q = which fist, k = how far out it is, c keeps the feet moving
const box = (q, k, c) => (P) => { const J = q > 0 ? P.armR : P.armL, G = q > 0 ? P.armL : P.armR; P.bob = -0.5; P.torso.x = 0.3; P.torso.y = 0.85 * q * k; P.torso.z = -0.12 * q; P.head.y = -0.7 * q * k; P.head.x = 0.1; P.sz = 0.25 * k; J.x = lerp(-0.9, -1.55, k); J.pz = 0.6 * k; J.b = lerp(1.9, 0.03, k); G.x = -0.95; G.b = 2; G.z = 0.15 * q; const w = Math.sin(c); P.legL.x = -0.45 + w * 0.5; P.legR.x = 0.35 - w * 0.5; P.legL.b = 0.55; P.legR.b = 0.45; };
const upKick = (k) => (P) => { P.bob = -0.1; P.torso.x = -0.75 * k; P.head.x = 0.4 * k; P.legR.x = -2.6 * k; P.legR.pz = 0.2 * k; P.legR.b = 0.05; P.legL.x = 0.3 * k; P.armL.x = P.armR.x = 0.6 * k; P.armL.z = 0.7; P.armR.z = -0.7; };
// heel over the head (k), then down (d)
const axe = (k, d) => (P) => { P.torso.x = lerp(-0.35, 0.75, d) * k; P.head.x = 0.4 * k; P.legR.x = lerp(-2.75, -0.55, d) * k; P.legR.pz = 0.25 * k; P.legR.b = 0.05; P.legL.x = 0.35 * k; P.legL.b = 1.2; P.armL.x = P.armR.x = lerp(-0.8, 0.9, d) * k; P.armL.z = 0.9 * k; P.armR.z = -0.9 * k; P.armL.b = P.armR.b = 0.5; };
// flat out, arms streaming behind him
const sprint = (c) => (P) => { const q = Math.sin(c), z = Math.cos(c); P.bob = -0.6 + Math.abs(z) * 0.25; P.torso.x = 0.95; P.head.x = -0.65; P.armL.x = P.armR.x = 1.15; P.armL.z = 0.35; P.armR.z = -0.35; P.armL.b = P.armR.b = 0.15; P.legL.x = -0.25 - q * 1.25; P.legR.x = -0.25 + q * 1.25; P.legL.b = 0.5 + 0.8 * Math.max(0, z); P.legR.b = 0.5 + 0.8 * Math.max(0, -z); };
// low, claws out to both sides, not looking back
const stance = (k) => (P) => { P.bob = -1.1 * k; P.torso.x = 0.5 * k; P.torso.y = -0.35 * k; P.head.x = 0.15 * k; P.head.y = 0.2 * k; P.armR.x = -0.35 * k; P.armR.z = -1.35 * k; P.armL.x = 0.5 * k; P.armL.z = 1.05 * k; P.armL.b = P.armR.b = 0.2 * k; P.legL.x = -1.15 * k; P.legL.b = 1 * k; P.legR.x = 0.95 * k; P.legR.b = 0.25 * k; };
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
  // ---------- Beatdown: fists, all the way across the square ----------
  (m, a, t, ctx, once, K) => {
    const { fx, mfx, awk } = ctx, { T, f, g, at, put, shot, W } = K, A = a.pos, TA = 0.22, N = 13, iv = 0.078, TC = TA + N * iv, TB = TC + 0.4, L = 10;
    if (t < TA) {                              // one in the gut
      const k = out(seg(t, 0, 0.07)); put(a, lerp(-3.2, -2.3, k)); put(T, 0.6 * k, 1.3 * Math.sin(Math.PI * 0.75 * seg(t, 0, TA))); T.override = fold; a.override = jab(k, 0.4);
      if (once('gut')) { const p = at(-0.4, 2.7); fx.big.spark(p, 5, 0xd9b8ff); W.wave(p, f, 1, 5, 0.28, WHITE, { thick: 0.25 }); fx.big.dust(A, 6, 2, 9, 3); ctx.say('hit', 1, 0.7); }
      shot(at(-1, 0), g + 3, 1.3, 0.05, 9.5, 54); return;
    }
    if (t < TC) {                              // left, right, left, right, walking them backwards
      const n = Math.min(N - 1, Math.floor((t - TA) / iv)), u = c01((t - TA) / iv - n), q = n % 2 ? 1 : -1, x = 0.6 + L * (n + out(u)) / N, big = n % 4 === 3;
      put(T, x, 0.2 + (big ? 0.9 : 0.35) * Math.sin(Math.PI * u)); T.yaw = m.yaw + Math.PI + 0.45 * q; T.override = n % 3 === 1 ? fold : rocked(n, big ? 1.5 : 1.2); put(a, x - 2.75 + 0.35 * out(u), null, -0.35 * q); a.override = box(q, out(c01(u * 2.2)), t * 22);
      if (n !== m.n) {
        m.n = n; const p = at(x - 0.5, [4.5, 2.5, 3.7][n % 3], 0.35 * q); fx.big.spark(p, big ? 3.6 : 1.9, n % 2 ? 0xb48cff : 0xe6d4ff); W.wave(p, f, 0.5, big ? 6 : 3, 0.22, two(n), { thick: 0.22 }); fx.burst(p, big ? 12 : 5, 18, n % 2 ? PALE : PURPLE); if (big) T.f.flash(); ctx.shake(big ? 0.55 : 0.28); ctx.say('hit', 0.9, 0.9 + n * 0.035); ctx.say('swing', 0.4, 1.3);
        for (let i = 0; i < 3; i++) awk.streak(at(x - 2.2, rnd(1.6, 5), rnd(-1.6, 1.6)), f, rnd(3, 5), 0.3, 0.14, i ? 0xb48cff : WHITE); if (n % 2) W.ghost(a.f, 0.2, 0x8a4dff, 0.6);
        if (big) { const b = at(x - 2, 0); fx.cracks(b, 0.8); fx.big.dust(b, 6, 1.5, 11, 3.4); ctx.hitstop(0.045); }
      }
      if (n < 7) shot(at(x - 1, 0), g + 3.2, lerp(1.35, 1.6, seg(t, TA, TC)), 0.07, 10.5, 60, null, 0.04); else shot(at(x - 1.2, 0), g + 3.3, 0.62, 0.02, 9.5, 62, 'front', -0.06); return;
    }
    if (t < TB) {                              // uppercut stands them up, then he loads the last one
      const k = out(seg(t, TC, TC + 0.16)), w = ease(seg(t, TC + 0.12, TC + 0.26)), j = Math.sin(t * 95) * 0.05 * w; put(T, L + 0.8 + 1.6 * k, 1.5 * Math.sin(Math.PI * 0.5 * k) * (1 - 0.35 * w)); T.yaw = m.yaw + Math.PI; T.override = (P) => { limp(P); P.torso.x = -0.5; P.head.x = -0.75; }; put(a, lerp(L - 1.8, L - 2.6, w) + j); a.override = w > 0 ? wind(w) : fistUp(k);
      if (once('upper')) { const p = at(L + 0.6, 4.6); fx.big.spark(p, 6, 0xe6d4ff); W.wave(p, UP, 1, 6, 0.3, WHITE, { thick: 0.25 }); ctx.say('heavy', 0.8, 1.25); ctx.shake(0.6); ctx.hitstop(0.06); ctx.trailEnd(); }
      if (w > 0) { if (once('charge')) { ctx.say('charge', 1, 1.25); fx.glow(a.f.hand.R, 0.35, 5.5); fx.ring(A, 8, 0.35, PALE); } if (K.tick(20 + t / 0.05)) W.wave(K.chest(a), UP, 6, 0.8, 0.2, two(m.n), { thick: 0.2 }); ctx.shake(0.22); }
      shot(at(L - 0.6, 0), g + 3.1, 2.2, -0.04, lerp(10, 8.5, seg(t, TC, TB)), 58, 'load', 0.05); return;
    }
    if (once('blast')) {
      const p = at(L + 1.8, 3.6); put(a, L - 0.6); K.boom(p, 1.7, 0.46); K.ko(92, 15); awk.tunnel(at(L + 1, 3.4), m.yaw, 62, 3.6, 0.6); awk.star(p, 10, 0.35); mfx.blast(A, 17, 0xe6d4ff); mfx.shock(A, 26, 0.6, WHITE); fx.cracks(A, 1.5); fx.debris(A, 16, 1.1); awk.billow(at(L - 3, 0), 7, 2, 12, 3.6, 0.7, 0);
      mfx.spirit(at(L + 2, 4.5), at(L + 36, 6), 0.9, 7, 19, ctx.camRight(f)); K.fly(L + 2, 3.5, 6, 0, f); K.soul(0xb58aff, f.clone().multiplyScalar(12));
    }
    const r = 1 - ease(seg(t, 2.15, END[0])); put(a, lerp(L - 0.6, L - 1.6, out(seg(t, TB, TB + 0.35)))); a.override = jab(r, 0.35 * r);
    if (t < 2.2) shot(at(L + 3, 0), g + 3.8, lerp(1.5, 2.5, ease(seg(t, TB + 0.05, TB + 0.45))), 0.08, lerp(9.5, 17, out(seg(t, TB, TB + 0.35))), 74, 'hit'); else ctx.cine(null);
  },
  // ---------- Air Juggle: swept off their feet, kicked up into the sky, axe kicked back down ----------
  (m, a, t, ctx, once, K) => {
    const { fx, mfx, awk } = ctx, { T, f, g, at, put, shot, W } = K, A = a.pos, HT = [0.22, 0.5, 0.74, 0.98], XY = [[0.4, 0.8], [2.2, 8.5], [4, 13], [6, 18], [7, 19.5]], TX = 1.36, TG = 1.6, LX = 17;
    if (t < HT[0]) {                           // sweep
      const u = seg(t, 0, HT[0]), k = out(seg(t, 0.08, HT[0])); put(a, -2.8); a.yaw = m.yaw + TAU * ease(u) * m.side; a.override = (P) => { P.bob = -1.5; P.torso.x = 0.5; P.armL.x = 0.4; P.armL.z = 0.9; P.armR.z = -0.9; P.legL.x = -1.3; P.legL.b = 1.9; P.legR.x = -1.25; P.legR.pz = 0.2; P.legR.b = 0; };
      put(T, 0.4 * k, 1.6 * Math.sin(Math.PI * 0.7 * k)); T.spinX = -1.35 * k; T.override = star;
      if (once('sweep')) { ctx.say('swing', 1, 0.8); ctx.trail(a, 'legR', 2.4); W.wave(at(-2, 0.7), UP, 1.5, 6, 0.32, VIO, { thick: 0.3 }); fx.big.dust(A, 10, 2.5, 13, 3.4); }
      shot(at(-1, 0), g + 2.4, 1.35, 0.02, 11, 58); return;
    }
    if (t < TX) {
      const n = t < HT[1] ? 0 : t < HT[2] ? 1 : t < HT[3] ? 2 : 3, t0 = HT[n], t1 = n < 3 ? HT[n + 1] : TX, u = seg(t, t0, t1), v = out(u), S = XY[n], E = XY[n + 1], x = lerp(S[0], E[0], v), y = lerp(S[1], E[1], v), q = n % 2 ? 1 : -1; m.top = y;
      put(T, x, y); T.override = n < 3 ? limp : star; T.spinX = n < 3 ? -1.35 - TAU * (n + v) : lerp(-1.35, -Math.PI / 2, u); T.yaw = m.yaw + Math.PI + (n < 3 ? 0.5 * q * v : 0);
      // he chases each kick up, turning the whole way, and the foot comes round just as he gets there
      const ay = n ? S[1] - 0.6 : 0, by = n < 3 ? E[1] - 0.6 : E[1] + 3.4, ax = n ? S[0] - 2.7 : -2.8, bx = n < 3 ? E[0] - 2.7 : E[0] - 1.5, w = ease(u); put(a, lerp(ax, bx, w), lerp(ay, by, w));
      if (n < 3) { a.spinX = 0; a.yaw = m.yaw + TAU * w * -q; const k = u < 0.22 && n ? 1 - u / 0.22 : ease(seg(u, 0.62, 1)); a.override = u < 0.2 && !n ? upKick(1 - u * 2) : (P) => { kick(k)(P); P.bob = 0; P.legL.b = 1.1 * (1 - k); }; }
      else { a.yaw = m.yaw; const z = ease(seg(u, 0, 0.72)); a.spinX = TAU * z; a.override = axe(ease(seg(u, 0.2, 0.75)), 0); }
      if (n !== m.n) {                         // a kick lands
        m.n = n; const p = K.chest(T); p.y -= 1.4; ctx.say(n ? 'hit' : 'rise', 1, 0.85 + n * 0.14); if (n) ctx.say('heavy', 0.6, 1 + n * 0.12); T.f.flash(); ctx.shake(0.5 + n * 0.08); ctx.hitstop(0.05); fx.big.spark(p, 5.5, 0xe6d4ff); awk.star(p, 5, 0.22); mfx.slash(V(A.x, A.y + 3, A.z), m.yaw, 6.5, 0.5 * q, 0.3, n % 2 ? 0xd9b8ff : VIO);
        for (let i = 0; i < 2; i++) W.wave(p, V(rnd(-0.3, 0.3), 1, rnd(-0.3, 0.3)), 1.5, 6 + i * 3, 0.4, two(n + i), { wait: i * 0.04, dir: q }); fx.burst(p, 12, 20, n % 2 ? PALE : PURPLE, 3);
        if (!n) { fx.cracks(A, 1.1); fx.debris(A, 10, 1); fx.big.dust(A, 10, 2, 13, 3.6); mfx.shock(A, 15, 0.4, WHITE); ctx.trail(a, 'legR', 2.4); } if (n === 3) { ctx.trailEnd(); ctx.say('charge', 0.7, 1.6); fx.glow(a.f.spin, 0.4, 3); }
      }
      if (Math.floor(t / 0.05) !== m.gh) { m.gh = Math.floor(t / 0.05); W.ghost(a.f, 0.24, 0x8a4dff, 0.6); awk.streak(at(x + rnd(-4, 3), y + rnd(-4, 3), rnd(-3, 3)), UP, rnd(4, 8), 0.22, 0.2, m.gh % 2 ? 0xb48cff : WHITE); }
      if (n < 3) shot(at(x - 1.2, 0), g + y + 2.4, lerp(1.5, 1.9, seg(t, HT[0], HT[3])), lerp(0, -0.22, seg(t, HT[0], HT[2])), lerp(13, 15, seg(t, HT[0], HT[2])), 66, null, 0.05 * q); else shot(at(x - 0.5, 0), g + y + 3.2, 0.75, -0.3, lerp(13, 11, u), 60, 'axe', -0.08); return;
    }
    const S = XY[4], d = V(f.x * (LX - S[0]), -S[1], f.z * (LX - S[0])).normalize();
    if (once('blast')) { const p = at(S[0], S[1] + 1.4); a.spinX = 0; K.boom(p, 1.5, 0.42); ctx.trailEnd(); awk.star(p, 11, 0.34); awk.wheel(p, 14, 0.5, 0xb48cff, 0.45, m.side); fx.big.impact(p, 12, 0.5, 0xd9b0ff); mfx.slash(at(S[0] - 1, S[1] + 2.6), m.yaw, 10, 1.5, 0.4); for (let i = 0; i < 5; i++) W.wave(at(lerp(S[0], LX, i / 5), S[1] * (1 - i / 5) + 1), d, 1.5, 6 + i, 0.5, two(i), { wait: i * 0.03, thick: 0.28 }); }
    if (t < TG) { const u = seg(t, TX, TG); put(T, lerp(S[0], LX, u), S[1] * (1 - u)); T.spinX = -Math.PI / 2; T.override = fold; if (Math.floor(t / 0.03) !== m.gh) { m.gh = Math.floor(t / 0.03); W.ghost(T.f, 0.4, 0x9a4dff, 0.9); awk.streak(K.chest(T), d, 12, 0.6, 0.3, WHITE); } }
    else if (once('crash')) {                  // and straight into the floor
      const p = at(LX, 0); p.x = T.pos.x; p.z = T.pos.z; p.y = ctx.ground(p.x, p.z); ctx.say('slam', 1, 0.85); crater(p, p.y, 1.15, ctx, true); K.ko(26, 32); awk.fan(p, 18, 0.4); awk.billow(p, 12, 4, 18, 6, 1, 0, 5); awk.plates(p, 7, 0.7, 2.6); awk.star(V(p.x, p.y + 2, p.z), 12, 0.35); mfx.spirit(V(p.x, p.y + 3, p.z), V(p.x, p.y + 20, p.z), 0.9, 8, 18, ctx.camRight(f)); K.soul(0xb58aff, V(0, 10, 0)); splash(a, p, 10, 3, T, ctx);
    }
    const q = seg(t, TX + 0.12, 2.02), r = 1 - ease(seg(t, 2.3, END[1])); put(a, lerp(5.5, 3, q), 22.9 * (1 - q * q)); a.spinX = 0; a.override = q < 0.25 ? axe(1, out(seg(t, TX, TX + 0.05))) : q < 1 ? (P) => { P.armL.z = 1.2; P.armR.z = -1.2; P.armL.x = P.armR.x = -0.4; P.torso.x = 0.15; P.legL.x = -0.9; P.legL.b = 1.4; P.legR.x = 0.2; P.legR.b = 0.7; } : crouch(r);
    if (q >= 1 && once('land')) { ctx.say('land', 0.9, 0.85); fx.big.dust(A, 10, 2.4, 12, 3.4); fx.ring(A, 10, 0.4, PALE); fx.cracks(A, 0.9); ctx.shake(0.45); }
    const e = ease(seg(t, TX + 0.04, TG)); if (t < 2.4) shot(at(lerp(S[0] + 0.5, 10, e), 0), g + lerp(S[1] + 1, 6, e), lerp(1.3, 1.85, e), lerp(-0.1, 0.12, e), lerp(13, 27, e), 70, 'down'); else ctx.cine(null);
  },
  // ---------- Dragon Claws: knocked from claw to claw at full speed, and it all lands once he has stopped ----------
  (m, a, t, ctx, once, K) => {
    const { fx, mfx, awk } = ctx, { T, f, g, at, put, shot, W } = K, A = a.pos, H = [0.1, 0.36, 0.6, 0.82], B = [[0, 0], [10, 6], [19, -6], [27, 2]], TO = 1.06, TP = 1.22, TX = 1.74, N = 3, px = A.x, pz = A.z;
    const face = () => { const x = A.x - px, z = A.z - pz; if (x * x + z * z > 0.004) a.yaw = Math.atan2(x, z); };
    const cut = (p, n, big) => { const q = n % 2 ? 1 : -1; awk.claws(p, q * rnd(0.3, 0.9), big ? 16 : 11, 0.95, 0.34, 3, 1.1, n % 2 ? VIO : 0xd58bff); fx.big.spark(p, 4.5, 0xd9b8ff); fx.burst(p, 10, 22, PURPLE); W.wave(p, V(A.x - px, 0.2, A.z - pz), 1, 6, 0.3, two(n), { thick: 0.22 }); T.f.flash(); ctx.shake(0.5); ctx.hitstop(0.035); ctx.say('hit', 0.9, 1 + n * 0.1); ctx.say('swing', 0.8, 1.1 + n * 0.08); };
    if (t < H[0]) { const k = out(seg(t, 0, H[0])); put(a, lerp(-3.2, -1.4, k)); a.override = slashP(1); put(T, 0); T.override = rocked(0, 1); shot(at(-0.5, 0), g + 3, 1.9, 0.12, 12, 62); return; }
    if (t < TP) {
      const n = t < H[1] ? 0 : t < H[2] ? 1 : t < H[3] ? 2 : 3, q = n % 2 ? 1 : -1;
      if (n < 3) {                             // he swings out wide, overtakes them and cuts again
        const u = seg(t, H[n], H[n + 1]), v = out(u), w = ease(u), S = B[n], E = B[n + 1], dx = E[0] - S[0], dz = E[1] - S[1], l = Math.hypot(dx, dz), o = 5 * Math.sin(Math.PI * u) * -q;
        put(T, lerp(S[0], E[0], v), 0.3 + 2.6 * Math.sin(Math.PI * u), lerp(S[1], E[1], v)); T.yaw = m.yaw + Math.PI + TAU * v * q; T.override = rocked(n, 1.4); put(a, lerp(S[0], E[0], w) - dz / l * o, null, lerp(S[1], E[1], w) + dx / l * o); face(); a.override = u < 0.26 || u > 0.88 ? slashP(q) : sprint(t * 34);
      } else if (t < TO) {                     // out past them and round
        const u = seg(t, H[3], TO), i = 1 - u; put(a, i * i * 27 + 2 * i * u * 41 + u * u * 37, null, i * i * 2 + 2 * i * u * 8); face(); a.override = sprint(t * 34); put(T, 27, 0.3 + 2.4 * out(u), 2 * i); T.yaw = m.yaw + Math.PI; T.override = limp;
      } else { const u = seg(t, TO, TP); put(a, lerp(37, 14, u)); a.yaw = m.yaw + Math.PI; a.override = slashP(1); put(T, 27, 2.7); if (u > 0.4 && once('pass')) { cut(K.chest(T), 4, true); for (let i = 0; i < 5; i++) awk.streak(at(rnd(16, 30), rnd(1, 5), rnd(-1.5, 1.5)), f, 16, 0.4, 0.3, i % 2 ? WHITE : 0xb48cff); } }
      if (n !== m.n) { m.n = n; cut(K.chest(T), n); const b = at(B[n][0], 0, B[n][1]); b.y = ctx.ground(b.x, b.z); fx.big.dust(b, 6, 1.6, 12, 3.4); fx.cracks(b, 0.7); if (!n) ctx.say('dash', 1, 1.2); }
      if (Math.floor(t / 0.035) !== m.gh) { m.gh = Math.floor(t / 0.035); W.ghost(a.f, 0.34, m.gh % 2 ? 0x8a4dff : 0xd58bff, 0.9); fx.big.dust(A, 2, 0.8, 7, 2.4); awk.streak(V(A.x, g + rnd(1, 4.4), A.z), V(A.x - px, 0.01, A.z - pz), 8, 0.3, 0.2, m.gh % 2 ? WHITE : 0xb48cff); }
      const c = V((A.x + T.pos.x * 2) / 3, 0, (A.z + T.pos.z * 2) / 3); if (t < H[3]) shot(c, g + 2.6, lerp(1.9, 2.35, seg(t, H[0], H[3])), 0.2, 17, 70, null, 0.06 * q); else shot(at(21, 0), g + 2.8, 2.75, 0.06, 18, 62, 'pass'); return;
    }
    if (t < TX) {                              // he has already gone past. it's quiet
      const s = out(seg(t, TP, TP + 0.26)), k = ease(seg(t, TP + 0.22, TX)); put(a, lerp(14, 9.5, s)); a.yaw = m.yaw + Math.PI; a.override = stance(1 - 0.35 * k); put(T, 27, 2.7 + 0.5 * seg(t, TP, TX)); T.override = (P) => { limp(P); P.head.x = -0.6; };
      if (t < TP + 0.22 && K.tick(40 + t / 0.04)) { fx.big.dust(A, 3, 1, 8, 3); awk.streak(at(lerp(14, 9.5, s) + 2, 0.4, rnd(-1, 1)), f, 6, 0.3, 0.25, 0xb48cff); }
      if (t > TP + 0.24 && K.tick(80 + t / 0.055)) { const p = K.chest(T); awk.streak(p.add(V(0, rnd(-1.5, 1.5), 0)), V(rnd(-1, 1) * K.s.x, rnd(-1, 1), rnd(-1, 1) * K.s.z), rnd(9, 15), 0.2, 0.2, m.n % 2 ? WHITE : 0xd58bff); ctx.say('swing', 0.5, 1.7); T.f.flash(); } if (t > TP + 0.2 && once('charge')) ctx.say('charge', 0.9, 1.5);
      shot(at(13, 0, 1.2), g + 3, 2.85, 0.02, lerp(12.5, 10.5, seg(t, TP, TX)), 58, 'still'); return;
    }
    if (once('blast')) {
      const p = K.chest(T), b = V(T.pos.x, ctx.ground(T.pos.x, T.pos.z), T.pos.z); awk.claws(p, 0.75, 34, 2.4, 0.65, 3, 2.6, VIO); awk.claws(p, -0.75, 34, 2.4, 0.65, 3, 2.6, 0xd58bff); K.boom(p, 1.7, 0.5); K.ko(44, 40); K.soul(0xd9b8ff, f.clone().multiplyScalar(8).setY(8)); awk.star(p, 11, 0.4); awk.dome(p, 13, 0.6, 0xd9b8ff); awk.billow(b, 10, 3, 17, 5, 0.9, 0, 4); mfx.shock(b, 28, 0.6, WHITE); fx.cracks(b, 1.8); fx.debris(b, 18, 1.2); fx.burst(p, 34, 30, HOT, 8); fx.big.lightning(b, 4, 8); ctx.say('slam', 0.8, 1.2);
    }
    const r = 1 - ease(seg(t, 2.4, 2.7)); put(a, 9.5); a.yaw = m.yaw + Math.PI * (1 - ease(seg(t, 2.42, 2.72))); a.override = stance(0.65 * r);
    if (t < 2.4) shot(at(14, 0, 1.2), g + 3.6, 2.85, 0.04, lerp(11, 14.5, out(seg(t, TX, TX + 0.4))), 64); else ctx.cine(null);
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
