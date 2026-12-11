// The two biggest awakened attacks.
//   Last Breath     his heart catches fire. He is on them in a blink, tears them down the square in a storm of fire, sends
//                   them into the clouds, goes up after them, the mark lights up, and he drives them back into the floor
//   Dragon Extract  he pulls the dragon out of himself. It is big enough to go round the whole square. It takes them into
//                   the sky, winds round him while he loads everything into one point, and the ground comes apart
// ctx.brt = the BreathFX effects. ctx.grade = redraw this player's own picture, ctx.back = swap what is behind the fighters
// (both only for whoever is in the move).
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
// a chain of poses. L = [[when, pose, how it gets there], ...]. Every one eases into the next, so nothing ever snaps
const keys = (t, L) => { let i = 0; while (i < L.length - 1 && t >= L[i + 1][0]) i++; if (i === L.length - 1) return L[i][1]; const [a, A] = L[i], [b, B, e] = L[i + 1]; return blend(A, B, (e || ease)((t - a) / (b - a))); };
const snap = (u) => 1 - (1 - u) ** 4, pull = (u) => u * u * u;      // fast then settle, slow then fast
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

// the arm goes up and over, across his body, then both arms fly open with his chest out
const reach = (P) => { P.bob = -0.15; P.torso.x = -0.12; P.torso.y = -0.55; P.head.x = -0.15; P.head.y = 0.4; P.armR.x = -2.5; P.armR.z = -0.5; P.armR.b = 0.9; P.armL.x = 0.5; P.armL.z = 0.5; P.armL.b = 0.9; P.legL.x = -0.35; P.legR.x = 0.35; P.legR.b = 0.2; };
const across = (P) => { P.bob = -0.7; P.torso.x = 0.35; P.torso.y = 0.75; P.head.x = 0.1; P.head.y = -0.6; P.armR.x = -1.25; P.armR.z = 0.75; P.armR.b = 1.35; P.armL.x = 0.4; P.armL.z = 0.8; P.armL.b = 1; P.legL.x = -0.75; P.legL.b = 0.7; P.legR.x = 0.6; P.legR.b = 0.3; P.legL.z = 0.15; P.legR.z = -0.2; };
const bare = (j) => (P) => { P.bob = -0.62; P.bx = 0.1; P.torso.x = 0.24 + j; P.torso.y = -0.22; P.head.x = 0.16; P.head.y = 0.2; P.head.z = 0.1; P.armR.x = -0.55; P.armR.z = -1.15; P.armR.b = 0.35; P.armL.x = -0.75; P.armL.z = 0.85; P.armL.b = 0.45; P.legL.x = -0.85; P.legL.b = 0.7; P.legR.x = 0.65; P.legR.b = 0.3; P.legL.z = 0.22; P.legR.z = -0.28; };
const twist = (P) => { P.bob = -1.25; P.torso.x = 0.95; P.torso.y = -0.95; P.head.x = -0.3; P.head.y = 0.7; P.armR.x = 1; P.armR.z = -0.9; P.armR.b = 0.4; P.armL.x = -1.1; P.armL.z = 0.2; P.armL.b = 1.2; P.legL.x = -1.35; P.legL.b = 1.2; P.legR.x = 0.95; P.legR.b = 0.7; P.legR.z = -0.3; };
const hookR = (P) => { P.bob = -0.5; P.torso.x = 0.35; P.torso.y = 1.05; P.head.y = -0.7; P.armR.x = -1.55; P.armR.z = 0.5; P.armR.b = 0.55; P.armR.pz = 0.3; P.armL.x = 0.8; P.armL.z = 0.9; P.armL.b = 0.9; P.legL.x = -0.8; P.legL.b = 0.5; P.legR.x = 0.9; P.legR.b = 0.5; };
const kickL = (P) => { P.bob = -0.2; P.torso.x = -0.35; P.torso.y = -0.7; P.torso.z = 0.35; P.head.y = 0.5; P.armR.x = 0.9; P.armR.z = -1.1; P.armL.x = -0.4; P.armL.z = 1.2; P.armL.b = P.armR.b = 0.5; P.legL.x = -1.75; P.legL.z = 0.35; P.legL.b = 0.1; P.legR.x = 0.35; P.legR.b = 0.45; };
const coilUp = (P) => { P.bob = -1.5; P.torso.x = 0.75; P.torso.y = -0.7; P.head.x = -0.75; P.head.y = 0.5; P.armR.x = 1.15; P.armR.z = -0.45; P.armR.b = 0.7; P.armL.x = -0.9; P.armL.z = 0.35; P.armL.b = 1.1; P.legL.x = -1.45; P.legL.b = 1.35; P.legR.x = 0.6; P.legR.b = 1; P.legL.z = 0.2; P.legR.z = -0.25; };
const overhead = (P) => { P.torso.x = -0.35; P.torso.y = -0.6; P.head.x = 0.15; P.head.y = 0.45; P.armR.x = -2.7; P.armR.z = -0.35; P.armR.b = 1.1; P.armL.x = -1.1; P.armL.z = 0.35; P.armL.b = 0.5; P.legL.x = -0.6; P.legL.b = 1.1; P.legR.x = 0.45; P.legR.b = 0.9; };
const smash = (w) => (P) => { P.torso.x = 0.4; P.torso.y = 0.75; P.head.x = -0.35; P.head.y = -0.45; P.armR.x = -2.35; P.armR.b = 0.02; P.armR.pz = 0.4; P.armL.x = 0.95 + w; P.armL.z = 0.75; P.armL.b = 1; P.legL.x = 0.5 + w; P.legL.b = 0.8; P.legR.x = -0.25 - w; P.legR.b = 1; };
// side-on: one fist and one knee in the floor, the other leg straight out behind
const spent = (j) => (P) => { P.bob = -1.55; P.bx = 0.12; P.torso.x = 0.82 + j; P.torso.y = 0.12; P.head.x = 0.35; P.armR.x = -1.0; P.armR.z = -0.12; P.armR.b = 0.02; P.armL.x = -0.75; P.armL.z = 0.3; P.armL.b = 0.5; P.legL.x = -1.45; P.legL.b = 1.5; P.legR.x = 1.15; P.legR.b = 0.1; P.legL.z = 0.15; P.legR.z = -0.12; };
const hand = (a, o = V()) => a.f.hand.R.getWorldPosition(o);

// ---------- awakened 4: Last Breath ----------
const BEATS = [0.95, 1.3, 1.6, 1.82, 1.96];
export function stepBreath(m, a, dt, ctx, once) {
  if (!m.T) return breathMiss(m, a, dt, ctx, once);
  const { fx, mfx, awk, brt, H } = ctx, t = m.t, A = a.pos, T = m.T, f = m.f, W = mfx.spin, sd = m.side, D = awk.dragon;
  const TO = 2, TC = 2.45, TD = 3.2, TG = 3.45, TR = 3.6, TS = 4.95, TU = 5.22, TL = 6, TV = 6.5, TE = 6.95, TP = 7.8, TF = 8.25, TT = 9.3, TM = 10.1, TB = 10.68, TX = 12, TK = 12.5, TN = 13.35, END = 14.2;
  if (!m.Y) {
    m.X = m.a0.clone(); m.Y = inside(m.X.clone().addScaledVector(f, 30), ctx); m.len = Math.hypot(m.Y.x - m.X.x, m.Y.z - m.X.z); m.Z = inside(m.Y.clone().addScaledVector(f, 36), ctx); m.run = Math.hypot(m.Z.x - m.Y.x, m.Z.z - m.Y.z); m.gy = m.Z.y; m.G = inside(m.Z.clone().addScaledVector(f, 6), ctx); ctx.hud(false);
  }
  const X = m.X, Y = m.Y, Z = m.Z, G = m.G, g = m.g, at = around(V(X.x, g, X.z), f), zt = around(V(Z.x, m.gy, Z.z), f), gt = around(G, f), j = Math.sin(t * 78) * 0.02, side = V(f.z * sd, 0, -f.x * sd);

  // ---- the colour goes, and his heart is the only thing left ----
  if (t < TD) {
    const beat = Math.max(0, ...BEATS.map((b) => (t > b ? Math.exp(-(t - b) * 9) : 0))), hot = t < TO ? ease(seg(t, 1.3, 1.9)) : t < TC ? 0 : 1;
    a.yaw = m.yaw; A.copy(X); A.y = ctx.ground(A.x, A.z); a.override = keys(t, [[0, REST], [0.3, reach], [0.68, across], [1, bare(j * (0.4 + hot)), snap], [2.9, bare(j * 1.4)], [3.12, twist]]);
    if (once('start')) ctx.say('charge', 0.7, 0.5); if (t > 0.5 && t < TC) ctx.grade(1, 1, 5);
    BEATS.forEach((b, i) => { if (t > b && once('beat' + i)) { ctx.say('land', 1, 0.45); ctx.say('hit', 0.35 + i * 0.1, 0.4); ctx.shake(0.12 + i * 0.06); } });
    const c = chest(a, 0.62); if (t > 0.72) brt.core(c, (0.8 + 0.26 * beat + 0.1 * hot) * (t > TC ? 1.15 : 1), hot, seg(t, 0.72, 0.95)); if (hot > 0.2) embers(ctx, dt, c, 34 * hot, 0.35, 5, 0.9);
    if (t > TO && once('pop')) { brt.spark(chest(a, 0.9), 2.7, 0.17, [0xff7a10, 0xff8c12, 0xffa41e], { kind: 1, grow: 0.6 }); ctx.say('heavy', 0.9, 0.7); ctx.say('rise', 0.8, 1.4); ctx.shake(0.5); }
    if (t > TC - 0.11 && once('white')) { ctx.grade(4, 1, 60, { snap: true, p: 0 }); ctx.say('hit', 0.8, 1.7); }
    if (t > TC && once('ignite')) {            // back to colour, all at once
      ctx.grade(0, 0, 60, { snap: true }); ctx.flash(0.35); ctx.shake(1.5); ctx.hitstop(0.06); ctx.say('slam', 1, 0.8); ctx.say('roar', 0.8, 1.25); const b = V(A.x - f.x * 3.5, A.y + 3.6, A.z - f.z * 3.5); brt.spark(b, 11, 0.5, [0xff8c0a, 0xffc814, 0xffee7a], { behind: true, roll: 0.3, grow: 0.7 }); brt.wall(A, 10, 10, 0.75); mfx.blast(A, 20, 0xffc890); mfx.shock(A, 40, 0.6, 0xffd9b0); fx.ring(A, 20, 0.5, EMBER); fx.burst(V(A.x, A.y + 3, A.z), 40, 30, FIRE, 10); fx.cracks(A, 1.9); fx.glow(a.f.spin, TS - TC, 5);
      for (const d of ctx.others) if (d !== T && !d.ko && !d.locked && !(d.down > 0) && !(d.guard > 0)) { const dx = d.pos.x - A.x, dz = d.pos.z - A.z, r = Math.hypot(dx, dz) || 1; if (r < 24) fling(a, d, V(dx / r, 0, dz / r), 40, 20, 1.5, ctx); }
    }
    if (t > TC + 0.22 && once('burst2')) brt.spark(V(A.x - f.x * 4, A.y + 4, A.z - f.z * 4), 15, 0.3, [0xffa010, 0xffd21e, 0xfff09a], { behind: true, roll: 1.1 });
    if (t > 2.86 && once('flare')) { brt.spark(chest(a, 1), 5.5, 0.28, [0xff6a10, 0xff8a20, 0xffd070], { kind: 2, roll: -0.16, wide: 1.3 }); ctx.say('hit', 0.8, 1.5); }
    { const k = out(seg(t, TC, TC + 0.5)), q = m.p0; T.pos.set(lerp(q.x, Y.x, k), 0, lerp(q.z, Y.z, k)); T.pos.y = ctx.ground(T.pos.x, T.pos.z); T.yaw = m.yaw + Math.PI; T.override = rocked(t > TC ? Math.floor(t * 6) : 0, t > TC ? 1.1 * (1 - 0.6 * k) : 0.15); }
    // round from his back to his front, then right down into his chest with his face over it
    const k = ease(seg(t, 0, 1)), z = ease(seg(t, 0.85, TO)), w = lerp(Math.PI, 0.3, k) * sd, r = lerp(lerp(14, 8.5, k), 4.3, z), y = lerp(lerp(5, 2.6, k), 2.3, z); film(ctx, m, 'core', V(A.x + f.x * Math.cos(w) * r + f.z * Math.sin(w) * r, A.y + y, A.z + f.z * Math.cos(w) * r - f.x * Math.sin(w) * r), V(lerp(A.x, c.x, z * 0.75), A.y + lerp(3, 3.55, z), lerp(A.z, c.z, z * 0.75)), lerp(62, 56 - 4 * beat, k), t < 0.05 ? 99 : 14, -0.12 * z * sd);
    return false;
  }
  // ---- one breath. Then he is gone ----
  if (t < TR) {
    const u = pull(seg(t, TG, TR)), p = at(lerp(0, m.len - 3, u)); A.set(p.x, ctx.ground(p.x, p.z), p.z); a.yaw = m.yaw; a.spinX = 1.1 * Math.min(1, u * 3); a.override = t < TG ? keys(t, [[TD, twist], [TG, coilUp]]) : glide(0); T.pos.copy(Y); T.override = rocked(0, 0.3);
    if (t < TG) embers(ctx, dt, V(A.x, A.y + 2, A.z), 50, 1.4, 6, 2);
    if (t > TG && once('go')) { const o = at(3, 4); W.wave(o, f, 4, 17, 0.4, 0xffffff, { thick: 0.42 }); W.wave(at(9, 4), f, 3, 12, 0.45, 0xffffff, { thick: 0.3, wait: 0.04 }); W.wave(at(16, 4), f, 2, 9, 0.5, 0xffffff, { thick: 0.22, wait: 0.07 }); brt.ball(at(6, 3), 5, 0.4); mfx.blast(X, 18, 0xffffff); mfx.shock(X, 46, 0.5, 0xffffff); fx.debris(X, 18, 1.2); fx.cracks(X, 1.6); fx.big.dust(X, 9, 3, 22, 4); ctx.say('dash', 1, 0.55); ctx.say('slam', 1, 1.2); ctx.shake(1.4); ctx.flash(0.3); }
    if (t > TG) { brt.wind(at(-14, 4), at(m.len + 20, 4), 13, 0.9, 0.58, 2.6); brt.comet(V(A.x, A.y + 2.5, A.z), f, 2.6, 2); }
    film(ctx, m, 'wide', at(-17, 2.6, 1.2 * sd), at(20, 4.2), 62, 12); return false;
  }
  // ---- he takes them with him down the square, hitting from every side ----
  if (t < TS) {
    const u = seg(t, TR, TS), b = m.len + m.run * (u * 0.75 + 0.25 * ease(u)), cen = at(b); cen.y = ctx.ground(cen.x, cen.z); const w = t * 15, lift = ease(seg(u, 0.12, 0.8));
    if (once('first')) { ctx.trail(a, 'armR', 3, FIRE); ctx.trail2(a, 'legL', 2.8, EMBER); ctx.hit(T, 8, true, a); ctx.hitstop(0.09); ctx.impact(); brt.spark(V(cen.x, cen.y + 3, cen.z), 7, 0.22); ctx.say('heavy', 1, 1); }
    const q = around(cen, f)(Math.cos(w) * 2.9, 0.4 + 3.2 * lift + 1.1 * Math.sin(w * 0.5), Math.sin(w) * 2.9); ctx.collide(q); A.copy(q); a.spinX = 0.25 * Math.sin(w); a.yaw = m.yaw + t * 17; const n = Math.floor(t / 0.16) % 3; a.override = keys(t, [[Math.floor(t / 0.16) * 0.16, [hookR, kickL, spinLow][n]], [Math.floor(t / 0.16) * 0.16 + 0.16, [kickL, spinLow, hookR][n], snap]]);
    T.pos.set(cen.x + f.x * 3 * u, cen.y + 1 + 11 * lift, cen.z + f.z * 3 * u); T.yaw = m.yaw + Math.PI - t * 9; T.spinX = -TAU * 1.5 * u; T.override = limp;
    const mid = V(cen.x, cen.y + 3 + 3 * lift, cen.z); brt.wind(at(b - 20, 5), at(b + 34, 5), 12, 0.8 * (1 - 0.4 * u), 0.6, 2.4); if (u < 0.8) embers(ctx, dt, mid, 46, 4, 5, 1.9);
    if (tick(m, 'ar', t, 0.05)) { const i = m.ar, go = V(f.x * 22, 0, f.z * 22), th = u > 0.72; brt.arc(mid.clone().add(V(rnd(-2, 2), rnd(-2, 2), rnd(-2, 2))), (th ? 11 : 7) + rnd(0, 4), th ? 0.34 : 0.42, i * 2.1, rnd(-0.9, 0.9), rnd(-0.9, 0.9), i % 3 === 1 ? 2 : 0, go); if (i % 3 === 0) { fx.burst(mid, 8, 26, EMBER, 8); fx.cracks(cen, 1); } if (i % 4 === 0) { ctx.say('swingBig', 0.7, 0.9 + rnd(0, 0.4)); ctx.say('hit', 0.6, 0.8 + rnd(0, 0.4)); ctx.shake(0.7); } if (i % 5 === 0 && !th) brt.spark(T.pos.clone().setY(T.pos.y + 2.5), 4.5, 0.12); const p = at(b - 3, 0, rnd(-5, 5)); p.y = ctx.ground(p.x, p.z); if (i % 3 === 0) awk.puff(p.x, p.y + 0.4, p.z, -f.x * 4, rnd(1, 3), -f.z * 4, 0.8, rnd(1.8, 3), 0.35, 4, 0.8, 1); }
    ctx.shake(0.35); film(ctx, m, 'rush', at(b - lerp(15, 12, u), lerp(2.8, 1.8, u), lerp(1.5, 4, u) * sd), at(b + 7, 3.8 + 3.5 * lift, 0), 84, 20, (0.1 * Math.sin(t * 7) - 0.08) * sd); return false;
  }
  // ---- low slide, and up through them ----
  const CY = m.gy + 130, up0 = m.gy + 12;
  if (t < TL) {
    const e = t - TU, p = zt(-2.6 + 1.4 * out(seg(t, TS, TU)) - 3 * (1 - out(seg(t, TS, TU)))); ctx.collide(p); A.set(p.x, ctx.ground(p.x, p.z) + 1.6 * Math.sin(Math.PI * c01(e / 0.45)), p.z); a.spinX = 0; a.yaw = m.yaw + lerp(-1.2 * sd, 0, out(seg(t, TS, TU)));
    a.override = keys(t, [[TS, spinLow], [TS + 0.1, coilUp], [TU - 0.07, coilUp], [TU + 0.1, uppercut(1), snap], [TU + 0.32, uppercut(1)], [TU + 0.5, watching], [TL - 0.12, coilUp], [TL, coilUp]]); const fist = hand(a);
    if (e < 0.3) { brt.comet(fist, V(0, 1, 0).addScaledVector(f, e < 0 ? 1 : 0.1), 1.7, 0.8); embers(ctx, dt, fist, 70, 0.8, 4, 2.4); }
    if (once('slide')) { ctx.trailEnd(); ctx.trail(a, 'armR', 3.2, FIRE); ctx.say('dash', 1, 0.8); embers(ctx, 1, V(A.x, A.y + 2.5, A.z), 26, 2, 9, 2.2); ctx.grade(14, 1, 60, { snap: true, hold: 0.13 }); }
    if (e > 0 && once('upper')) {
      const h = V(Z.x, up0 - 4, Z.z); ctx.hit(T, 10, true, a); ctx.hitstop(0.14); ctx.impact(); ctx.flash(0.45); ctx.shake(1.9); ctx.say('heavy', 1, 0.8); ctx.say('slam', 1, 0.9); brt.spark(h, 8, 0.2, undefined, { behind: true }); brt.arc(zt(0, 5), 11, 0.45, m.yaw + Math.PI / 2, Math.PI / 2 * sd, 0); brt.arc(zt(0, 4), 8, 0.4, m.yaw + Math.PI / 2, Math.PI / 2 * sd, 0.4); W.wave(h, UP, 1.5, 18, 0.5, 0xffffff); W.wave(h, UP, 1, 12, 0.55, 0xff6a1e, { wait: 0.05 }); awk.column(Z, 3.4, 130, 0.5, 0xffb070); fx.cracks(Z, 2.2); fx.debris(Z, 24, 1.4); fx.burst(h, 40, 34, EMBER, 22); mfx.shock(Z, 40, 0.6, 0xffffff); splash(a, Z, 12, 8, T, ctx);
    }
    if (e > 0.12 && once('smoke')) { awk.billow(Z, 16, 7, 30, 10, 1.1, 5, 12, 0.95); fx.big.dust(Z, 10, 5, 26, 6); }
    const r = e < 0 ? 0 : out(c01(e / 0.8)); T.pos.set(Z.x, e < 0 ? up0 - 3 * seg(t, TS, TU) : lerp(up0 - 3, CY - 10, r), Z.z); T.spinX = -TAU * (1.5 + 2.6 * r); T.yaw = m.yaw + Math.PI; T.override = limp;
    if (e > 0) brt.wind(V(Z.x, m.gy - 4, Z.z), V(Z.x, m.gy + 80, Z.z), 15, 0.8 * (1 - seg(e, 0.4, 0.75)), 0.56, 3); if (e > 0.22 && once('hole')) { brt.clouds(V(Z.x, CY, Z.z), 210, 5.4); ctx.say('land', 1, 0.5); }
    if (e > 0.45 && tick(m, 'gl', t, 0.06)) embers(ctx, 1, V(A.x, A.y + 1, A.z), 20, 2, 5, 2.4);
    if (e < 0) film(ctx, m, 'slide', zt(2.2, 1.1, 5.6 * sd), V(A.x, A.y + 2.4, A.z), 66, 18, 0.2 * sd);
    else if (e < 0.26) film(ctx, m, 'rise', zt(1.2, 0.8, 5.2 * sd), zt(-0.8, lerp(5.5, 11, seg(e, 0, 0.26))), 82, 20, -0.12 * sd);
    else { const k = ease(seg(e, 0.26, 0.7)); film(ctx, m, 'sky', zt(-8.5, 1.1, 3.4 * sd), V(lerp(A.x, Z.x, 0.6), lerp(m.gy + 8, m.gy + 13, k), lerp(A.z, Z.z, 0.6)), 78, 12, 0.05 * sd); }
    return false;
  }
  // ---- straight up after them ----
  if (t < TE) {
    const u = seg(t, TL, TV), y = t < TV ? lerp(m.gy, CY - 34, u ** 0.8) : lerp(CY - 34, CY, seg(t, TV, TE)); A.set(lerp(zt(-1.2).x, Z.x, u), y, lerp(zt(-1.2).z, Z.z, u)); a.yaw = m.yaw; a.spinX = -0.1; a.override = keys(t, [[TL, coilUp], [TL + 0.12, fistUp(0), snap], [TV - 0.05, fistUp(0)], [TV + 0.2, soar(0.06 * Math.sin(t * 20)), out]]);
    T.pos.set(Z.x + f.x * 5, CY + 16 + Math.sin(t * 3), Z.z + f.z * 5); T.spinX = -t * 2; T.override = limp;
    if (once('leap')) { brt.spark(V(A.x, A.y + 1, A.z), 6.5, 0.26, [0xff5a14, 0xffa01e, 0xfff0a0], { roll: 0.2 }); ctx.say('rise', 1, 0.7); ctx.say('slam', 1, 1.1); ctx.shake(1.3); mfx.blast(A, 20, 0xffc080); mfx.shock(A, 50, 0.5, 0xffffff); fx.debris(A, 18, 1.3); fx.cracks(A, 2); awk.billow(A, 12, 5, 24, 7, 1, 5, 5, 0.9); brt.wall(A, 4.5, 12, 0.5); ctx.flash(0.25); }
    const c = V(A.x, A.y + 3.5, A.z); brt.comet(c, UP, t < TV ? 3.2 : 1.6, 1.4, t < TV ? 1 : 0.5); if (t < TV && tick(m, 'ri', t, 0.07)) W.wave(c.clone(), UP, 2, 12, 0.45, m.ri % 2 ? 0xffffff : 0xff6a1e, { thick: 0.22 });
    if (t > TV - 0.18 && once('glint')) { brt.spark(c, 13, 0.3, [0xff2a10, 0xff5a20, 0xffe0c0], { kind: 2, roll: 0, wide: 5.5 }); brt.spark(c, 7, 0.22, [0xff3a10, 0xff9a30, 0xffffff]); ctx.say('hit', 0.9, 1.6); }
    if (t < TV) film(ctx, m, 'sky', zt(-8.5, 1.1, 3.4 * sd), V(Z.x, lerp(m.gy + 13, m.gy + 58, ease(seg(u, 0.05, 0.6))), Z.z), lerp(78, 70, u), 13, 0.05 * sd);
    else { const k = seg(t, TV, TE); if (tick(m, 'sp', t, 0.045)) awk.streak(V(A.x + rnd(-8, 8), A.y + rnd(-6, 10), A.z + rnd(-8, 8)), UP, rnd(9, 18), rnd(0.12, 0.3), 0.2, 0xffffff); if (t > TE - 0.14 && once('wedge')) { ctx.flash(0.75); brt.spark(V(A.x, A.y + 6, A.z), 20, 0.2, [0xff8a14, 0xffffff, 0xffffff], { behind: true }); } film(ctx, m, 'above', V(A.x + f.x * 2.5, A.y + lerp(15, 10, k), A.z + f.z * 2.5), V(A.x, A.y + 2.5, A.z), 66, 24, lerp(-0.25, 0.1, k) * sd); }
    return false;
  }
  // ---- the mark lights up over him, and the dragon comes out of it, round him, to his fist ----
  const st = around(V(Z.x, CY, Z.z), f);
  if (t < TF) {
    const u = seg(t, TE, TP), e = t - TP, R = 1.5; A.copy(st(0, 0.5 * Math.sin(t * 5))); a.yaw = m.yaw; a.spinX = 0; a.override = keys(t, [[TE, soar(0)], [TE + 0.3, soar(0.05 * Math.sin(t * 9))], [TP - 0.22, overhead], [TP - 0.06, overhead], [TP + 0.07, smash(0.05 * Math.sin(t * 40)), snap], [TF, smash(0.05)]]);
    if (once('mark')) { ctx.say('roar', 1, 0.8); ctx.say('charge', 1, 0.8); ctx.flash(0.2); W.wave(st(7, 8.5), f, 4, 22, 0.6, 0xffffff); m.run2 = [[8, 8.5, 0], [5, 7, -6 * sd], [-0.5, 3.4, -8.5 * sd], [-4.6, -1.6, -5 * sd], [-5, -2.4, 1 * sd], [-1.5, 1.6, 6.6 * sd], [2.6, 4.4, 5.8 * sd]].map((q) => st(...q)); }
    const s = ease(seg(t, TE, TE + 0.25)); brt.sign(st(8, 8.5 + 0.2 * Math.sin(t * 9)), 9 * (0.7 + 0.3 * s) * (1 + 0.12 * beatOf(t)), s * (1 - 0.65 * ease(seg(t, TP - 0.2, TP + 0.2))));
    if (u > 0.1) { const q = ease(seg(u, 0.1, 0.98)), C = m.curve || (m.curve = curveOf(m.run2)), p = C(q), d = C(Math.min(1, q + 0.02)).sub(C(Math.max(0, q - 0.02))).normalize(); if (once('out')) { const tail = []; for (let i = 0; i < 70; i++) tail.push(st(9 + i, 8.5 + i * 0.12, 0)); D.start(tail); D.drawn(2); ctx.say('rise', 1, 0.5); } if (q > 0.97) d.copy(f).multiplyScalar(0.5).addScaledVector(side, 0.8).normalize(); D.set(p, d, R, 0.15 + 0.85 * seg(u, 0.75, 1), 1, 1, 1.2); if (tick(m, 'dr', t, 0.04)) awk.puff(p.x, p.y, p.z, rnd(-4, 4), rnd(-1, 5), rnd(-4, 4), 1.2, rnd(2.6, 4.4), 0.5, 4, 0.8, 2); }
    T.pos.copy(st(lerp(6, 3.6, ease(u)), lerp(17, 0.2, pull(u)), -1.2 * sd * u)); T.spinX = lerp(-9, 0.4, u); T.yaw = m.yaw + Math.PI; T.override = limp; const fist = hand(a);
    if (t > TP - 0.35) embers(ctx, dt, fist, 60, 0.5, 3, 1.8);
    if (e > 0) {
      if (once('smash')) { ctx.hit(T, 10, true, a); ctx.hitstop(0.12); ctx.shake(2.2); ctx.flash(0.4); ctx.say('heavy', 1, 0.6); ctx.say('slam', 1, 1.05); ctx.say('ko', 0.6, 0.8); W.wave(fist, f, 3, 38, 0.6, 0xffffff); W.wave(fist, f, 2, 26, 0.65, 0xff5a14, { wait: 0.05 }); fx.burst(fist, 50, 46, EMBER, 4); ctx.slowmo(0.2, 0.5); }
      if (tick(m, 'bs', t, 0.11)) brt.spark(fist, lerp(9, 15, seg(e, 0, 0.3)), 0.16, [0xff2a0c, 0xff7a26, 0xffdc9a], { grow: 0.15 });
      if (e > 0.28 && once('page')) { ctx.grade(12, 1, 60, { snap: true }); ctx.say('heavy', 1, 1.2); }
    }
    const k = ease(u), w = lerp(0.25, 0.6, k) * sd; film(ctx, m, 'mark', st(-15.5 * Math.cos(w) + 0.04 * Math.sin(t * 60) * (e > 0 ? 4 : 0), lerp(0.6, 2.4, k), 15.5 * Math.sin(w)), st(1.5, lerp(5.6, 4.6, k), 0.6 * sd), lerp(70, 62, k), 16, 0.06 * sd); return false;
  }
  // ---- and drives it down ----
  const dir = V(f.x * 0.5, -1, f.z * 0.5).normalize(), TOP = gt(0, 4).addScaledVector(dir, -170);
  if (t < TM) {
    const v = seg(t, TF, TM), c = TOP.clone().addScaledVector(dir, 150 * (v * 0.6 + 0.4 * v * v)), w = Math.sin(t * 36); if (once('down')) { ctx.grade(0, 0, 60, { snap: true }); D.hide(); ctx.say('dash', 1, 0.5); ctx.say('roar', 0.8, 1.3); ctx.trailEnd(); }
    A.copy(c); A.y -= H / 2; a.yaw = m.yaw; a.spinX = 2.55; a.override = smash(0.09 * w); T.pos.copy(c).addScaledVector(dir, 4.4); T.pos.y -= H / 2; T.spinX = 0.9; T.yaw = m.yaw + Math.PI; T.override = limp; const fist = hand(a), fl = fist.clone().addScaledVector(dir, 0.8); ctx.shake(0.55);
    if (t < TT - 0.28) {                       // close, tilted, the sky gone to lines
      ctx.back(0, c, 34, dir); brt.comet(fist, dir, 2, 1.15); embers(ctx, dt, c, 60, 1.6, 10, 3); if (tick(m, 'bs', t, 0.09)) brt.spark(fl, rnd(4.6, 6), 0.13, [0xff2a0c, 0xff7a26, 0xffdc9a], { grow: 0.1 });
      const k = seg(t, TF, TT - 0.4); if (t < TT - 0.4) film(ctx, m, 'drive', c.clone().addScaledVector(side, lerp(8.6, 7.2, k)).addScaledVector(dir, 3.2).add(V(0, 1.2, 0)), c.clone().addScaledVector(dir, 1.2), 60, 40, lerp(0.5, 0.62, k) * sd); else film(ctx, m, 'near', c.clone().addScaledVector(side, 3.4).addScaledVector(dir, 2.6), c.clone().addScaledVector(dir, 0.8), 58, 40, 0.75 * sd);
    } else if (t < TT) {                       // two drawn frames: light on black, then black on white
      if (t < TT - 0.14) { ctx.back(3, c, 34); if (once('cross')) { ctx.grade(10, 1, 60, { snap: true, at: { x: 0.36, y: 0.36 } }); ctx.say('heavy', 1, 0.6); ctx.say('slam', 1, 1.3); } } else { ctx.back(2, c, 34); brt.comet(fist, dir, 2.6, 1.2); if (once('cut')) { ctx.grade(4, 1, 60, { snap: true, p: 3 }); ctx.say('hit', 1, 0.6); } }
      film(ctx, m, 'frame', c.clone().addScaledVector(side, 9.5).addScaledVector(dir, 2.5), c.clone().addScaledVector(dir, 1.5), 60, 40, 0.45 * sd);
    } else {                                   // coming straight at you down a throat of fire
      if (once('throat')) { ctx.grade(0, 0, 60, { snap: true }); ctx.flash(0.3); ctx.say('dash', 1, 0.45); ctx.say('roar', 1, 1); } brt.hoops(c.clone().addScaledVector(dir, 16), c.clone().addScaledVector(dir, -92), 13, 15, 0.7); brt.comet(fl, dir, 2.5, 1.5); if (tick(m, 'st', t, 0.05)) awk.streak(c.clone().add(V(rnd(-9, 9), rnd(-12, 12), rnd(-9, 9))), dir, rnd(14, 26), rnd(0.2, 0.5), 0.18, m.st % 2 ? 0xffc070 : 0xffffff);
      const k = seg(t, TT, TM); film(ctx, m, 'throat', c.clone().addScaledVector(dir, lerp(14, 10.5, k)).addScaledVector(side, 3.6).add(V(f.x * 2, 2.2, f.z * 2)), c.clone().addScaledVector(dir, -3), 82, 40, lerp(0.35, -0.25, k) * sd);
    }
    return false;
  }
  a.spinX = 0; a.yaw = m.yaw; A.copy(gt(-1.6)); A.y = ctx.ground(A.x, A.z) + (t > TK && t < TN ? 4.6 : t > TX ? 0.9 * (1 - ease(seg(t, END - 0.6, END - 0.1))) : 0);
  // ---- a falling star, seen from the floor ----
  if (t < TB) {
    const u = seg(t, TM, TM + 0.2), tip = G.clone().addScaledVector(dir, lerp(-74, -1, u)); if (u < 1) { a.f.root.visible = false; T.f.root.visible = false; } A.copy(gt(0)); a.override = spent(0); T.pos.copy(gt(0.6, 0.1)); T.spinX = 1.5; T.override = limp; brt.meteor(tip, dir, 30, 150, 1 - seg(t, TM + 0.34, TB - 0.06)); ctx.shake(0.6);
    if (u >= 1 && once('touch')) { awk.dome(gt(0, 1), 34, 0.36, 0xff4a7a); awk.dome(gt(0, 1), 22, 0.3, 0xff86a8); W.wave(gt(0, 1), UP, 4, 48, 0.4, 0xff6a90); W.wave(gt(0, 6), UP, 4, 30, 0.35, 0xff6a90); ctx.dim(0.6); ctx.say('slam', 1, 0.9); ctx.say('hit', 1, 0.5); ctx.shake(1.8); fx.debris(G, 20, 1.2); }
    if (t > TM + 0.36 && once('beam')) { awk.column(G, 1.3, 160, 0.45, 0xffb070); awk.dome(gt(0, 1), 12, 0.36, 0xffdca8); awk.fan(G, 26, 0.36, 0xffa050); brt.spark(gt(0, 1.4), 13, 0.36, [0xff6a1a, 0xffa040, 0xffffff], { kind: 2, roll: 0, wide: 4 }); ctx.say('charge', 1, 1.3); ctx.flash(0.2); }
    film(ctx, m, 'star', gt(-9, 1.6, 46 * sd), gt(-5, 17), 68, 30); return false;
  }
  // ---- dark. One beam, the hoops, and then it is only ink and light ----
  if (t < TX) {
    const e = t - TB; a.f.root.visible = T.f.root.visible = true; a.override = spent(j); T.lie = 0; T.spinX = 1.5; T.yaw = m.yaw; T.pos.copy(gt(0.6, 0.1)); T.override = limp;
    if (once('dark')) { ctx.dim(0); ctx.grade(7, 1, 60, { snap: true, p: 0, at: { x: 0.5, y: 0.28 } }); ctx.say('heavy', 1, 0.5); } if (e < 0.62) ctx.grade(7, 1, 60, { p: e < 0.16 ? 0.29 * e / 0.16 : lerp(0.3, 1, seg(e, 0.16, 0.6)) }); [0.17, 0.27, 0.38, 0.49].forEach((b, i) => { if (e > b && once('rg' + i)) ctx.say('rise', 0.6, 0.7 + i * 0.2); });
    if (e > 0.62 && once('spikes')) { ctx.grade(9, 1, 60, { snap: true, at: { x: 0.52, y: 0.3 } }); ctx.say('slam', 1, 1.3); awk.rocks(G, 24, 30, 2.2); awk.plates(G, 12, 2, 1.5); } if (e > 0.75) { if (e < 0.87) ctx.back(2, G, 90); if (once('rocks')) { ctx.grade(4, 1, 60, { snap: true, p: 0 }); ctx.say('heavy', 0.8, 1.2); } }
    if (e > 0.87) { if (once('spark')) ctx.grade(8, 1, 60, { snap: true, p: 0 }); [0.87, 1.01, 1.15].forEach((b, i) => { if (e > b && once('sp' + i)) ctx.say('hit', 0.8, 1.5 + i * 0.25); }); ctx.grade(8, 1, 60, { p: seg(e, 0.87, TX - TB) }); }
    film(ctx, m, 'line', gt(13, 1.3, 11 * sd), gt(0, 4), 62, 30, 0.05 * sd); return false;
  }
  if (once('blow')) {
    const c = gt(0, 4); ctx.grade(0, 0, 60, { snap: true }); ctx.hit(T, 34, true, a); T.pos.copy(gt(2.5, 1)); fling(a, T, f, 92, 44, 3.2, ctx); T.f.flash(); crater(G, G.y, 1.7, ctx, false); ctx.slam(V(G.x, 0, G.z), 10, 1.6); brt.pillar(G, 19, 170, 0.62, 0xff4a84); brt.pillar(G, 11, 200, 0.6, 0xff9a3a); awk.star(gt(0, 8), 60, 0.35, 0xff5a9a); brt.spark(gt(-6, 14, -20 * sd), 22, 0.4, [0xff7a50, 0xffb090, 0xffffff], { kind: 2, roll: 0 }); brt.spark(gt(8, 5, 26 * sd), 12, 0.35, [0xff7ad0, 0xffb0e0, 0xffffff], { kind: 2, roll: 0 });
    awk.rocks(G, 40, 50, 2, V(-f.x * 0.3 + f.z * sd, 0, -f.z * 0.3 - f.x * sd)); W.wave(gt(0, 1.2), UP, 5, 62, 0.8, 0xffffff); W.wave(gt(0, 1.6), UP, 4, 46, 0.85, 0xff6ab0, { wait: 0.06 }); fx.burst(c, 60, 60, EMBER, 22); mfx.shock(G, 90, 0.9, 0xffd0a0); splash(a, G, 26, 18, T, ctx); ctx.flash(0.8); ctx.shake(3); ctx.hitstop(0.08); ctx.say('slam', 1, 0.5); ctx.say('heavy', 1, 0.45); ctx.say('ko', 0.8, 0.55); ctx.say('roar', 0.8, 0.7);
  }
  if (t > TX + 0.17 && once('dome')) { brt.ball(gt(0, 3), 30, 0.5, 0, 1.2); awk.dome(gt(0, 2), 52, 0.5, 0xff2a2a); brt.wall(G, 30, 30, 1.6); brt.wall(G, 18, 22, 1.5); awk.billow(G, 16, 14, 40, 12, 0.7, 4, 9, 0.95); ctx.say('slam', 1, 0.7); ctx.shake(2); }
  if (t > TK - 0.08 && once('white2')) ctx.flash(1);
  a.override = keys(t, [[TX, spent(j)], [TN + 0.1, spent(j * 0.5)], [END - 0.1, REST]]);
  if (t < TX + 0.22) film(ctx, m, 'blow', gt(-26, 1.8, 32 * sd), gt(2, 20), 80, 14, 0.03 * sd);
  else if (t < TK) film(ctx, m, 'dome', gt(-15, 3, 21 * sd), gt(2, 8), 84, 14, -0.03 * sd);
  // ---- side on, on one knee, with the whole sky burning behind him ----
  else if (t < TN) { const k = seg(t, TK, TN); if (once('cool')) { ctx.grade(14, 1, 60, { snap: true }); for (const P of [...awk.puffs, ...fx.big.puffs]) P.t = Math.min(P.t, 0.02); } ctx.back(1, A, 62); embers(ctx, dt, gt(rnd(-9, 9), 0.5, rnd(-3, -16) * sd), 26, 3, 7, 3); film(ctx, m, 'knee', around(A, f)(lerp(0.4, -0.2, k), 0.7, lerp(6.4, 8, k) * sd), around(A, f)(-0.9, 2.6), 62, 20); }
  else { if (once('dust')) ctx.grade(13, 0.95, 60, { snap: true }); if (t > TN + 0.35 && once('thin')) ctx.grade(13, 0, 1.6); if (t < END - 0.35) film(ctx, m, 'back', gt(lerp(-17, -15, seg(t, TN, END)), 6.5, 2 * sd), V(A.x + f.x * 3, A.y + 3, A.z + f.z * 3), 66, 14); else ctx.cine(null); if (once('clear')) ctx.hud(true); }
  if (t < END) return false; ctx.hud(true); finish(a, m); return true;
}
const beatOf = (t) => Math.max(0, Math.sin(t * 16)) ** 6;
// a smooth line through points, walked at an even speed
function curveOf(P) { const L = [], at = (k) => { const n = P.length - 1, x = Math.min(n - 1e-4, Math.max(0, k * n)), i = Math.floor(x), u = x - i, p = P[Math.max(0, i - 1)], a = P[i], b = P[i + 1], q = P[Math.min(n, i + 2)], h = (A, B, C, D) => 0.5 * (2 * B + (C - A) * u + (2 * A - 5 * B + 4 * C - D) * u * u + (3 * B - A - 3 * C + D) * u ** 3); return V(h(p.x, a.x, b.x, q.x), h(p.y, a.y, b.y, q.y), h(p.z, a.z, b.z, q.z)); }; let d = 0, o = at(0); for (let i = 0; i <= 60; i++) { const q = at(i / 60); d += q.distanceTo(o); L.push(d); o = q; } return (k) => { const w = c01(k) * d; let i = 1; while (i < 60 && L[i] < w) i++; return at((i - 1 + (w - L[i - 1]) / (L[i] - L[i - 1] || 1)) / 60); }; }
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
  const { fx, mfx, awk, brt, H } = ctx, t = m.t, A = a.pos, T = m.T, f = m.f, W = mfx.spin, sd = m.side, D = awk.dragon, S = 8;      // S = how big the dragon is. It fills the square
  const TO = 1.55, TA = 3.1, TH = 3.55, TU = 4.1, TF = 4.5, TS = 4.95, TC = 6.05, TJ = 6.8, TI = 7.1, I1 = TI + 0.2, I2 = I1 + 0.2, I3 = I2 + 0.2, I4 = I3 + 0.2, I5 = I4 + 0.2, TW = I5 + 0.16, TD = TW + 0.45, TK = TD + 0.95, TX = TK + 0.6, TN = TX + 1.5, TE = TN + 1.9;
  if (!m.X) { m.X = m.p0.clone(); m.X.y = ctx.ground(m.X.x, m.X.z); m.d = Math.hypot(m.X.x - m.a0.x, m.X.z - m.a0.z); m.C = inside(m.a0.clone().addScaledVector(f, Math.max(10, m.d * 0.6)), ctx).setY(m.g + 150); m.E = inside(m.X.clone().addScaledVector(f, 3), ctx); }
  const o0 = m.a0, g = m.g, X = m.X, C = m.C, E = m.E, at = around(V(o0.x, g, o0.z), f), ct = around(C, f), et = around(E, f), j = Math.sin(t * 80) * 0.02;
  // the camera under him in the sky, and the ring the dragon makes behind him as seen from there
  const look0 = ct(-13, -22, 9 * sd).sub(C).normalize(), ringX = V().crossVectors(UP, look0).normalize(), ringY = V().crossVectors(look0, ringX);

  // where its head is: out of the floor, round the whole square, away behind you, then in under the camera and into them
  const path = (q) => {
    if (q < TA) { const u = seg(q, TO, TA), w = lerp(1.2, 9.2, u * 0.85 + 0.15 * u * u), r = u < 0.85 ? lerp(5, 43, out(Math.min(1, u * 2.6))) : lerp(43, 86, ease((u - 0.85) / 0.15)), y = u < 0.85 ? lerp(-6, 21, out(Math.min(1, u * 2.2))) + 6 * Math.sin(w) : lerp(21 + 6 * Math.sin(w), 62, ease((u - 0.85) / 0.15)); return at(Math.cos(w) * r, y, Math.sin(w) * r * sd); }
    if (q < TH) { const u = seg(q, TA, TH), w = 9.2, p = at(Math.cos(w) * 86, 62 + 6 * Math.sin(w) * 0, Math.sin(w) * 86 * sd); return bez([p, at(-96, 58, 6 * sd), at(-44, 34), V(X.x, g + 3, X.z)], u * 0.45 + 0.55 * u * u); }
    if (q < TS) { const u = seg(q, TU - 0.1, TS); return bez([V(X.x, g + 2, X.z), V(X.x, g + 60, X.z), ct(-10, -60, -40 * sd), C.clone().addScaledVector(look0, -14).addScaledVector(ringX, 27)], u); }
    const w = (q - TS) * 2.5, r = lerp(27, 21, seg(q, TS, TC)); return C.clone().addScaledVector(look0, -13 + 3 * Math.sin(w * 1.7)).addScaledVector(ringX, Math.cos(w) * r).addScaledVector(ringY, Math.sin(w) * r * 0.82 + 2);
  };
  if (t > TO && t < TJ) {
    const p = path(t), d = path(t + 0.02).sub(path(t - 0.02)).normalize(); if (once('come')) { const tail = []; for (let i = 0; i < 60; i++) tail.push(at(4, -8 - i * 2, 0)); D.start(tail); D.drawn(1); } const bite = seg(t, TH - 0.3, TH);
    if (t > TH && t < TU - 0.1) D.set(V(X.x, g - 14, X.z), V(f.x * 0.6, -0.8, f.z * 0.6), S, 1, 1, 1, 0.5); else D.set(p, d, t > TS - 0.5 ? S * 0.86 : S, t < TH ? 0.12 + bite : 0.32, 1, 1, 0.4); if (t > TF - 0.08 && t < TS) D.root.visible = false; m.P = p; m.D = d;
    if (t > TH) { T.f.root.visible = false; T.pos.copy(p); T.pos.y = Math.max(T.pos.y, g); T.override = limp; }
  }
  if (t < TH) { T.pos.copy(X); T.yaw = face(X, o0); T.spinX = 0; T.override = rocked(0, 0.2 + 0.7 * seg(t, TO, TH)); }
  // one wide shot from high up behind him. It never moves, the dragon does
  const wide = (k) => film(ctx, m, 'lift', at(lerp(-15, -70, k), lerp(14, 84, k), 8 * sd * k), at(lerp(0, 6, k), lerp(3, 0, k)), lerp(62, 54, k), t < 0.06 ? 99 : 15);

  // ---- he folds up round it, and you leave him there, a dot in the middle of the square ----
  if (t < TU) {
    A.copy(o0); A.y = ctx.ground(A.x, A.z); a.yaw = m.yaw; const b = seg(t, 0.7, TO), dr = drained(j * (1 + 2 * b)); a.override = keys(t, [[0, REST], [0.28, dr], [TO, dr], [TO + 0.16, roarOut(j * 2), snap], [TA + 0.1, roarOut(j * 2)], [TH - 0.12, point], [TU, point]]);
    if (once('fold')) { ctx.hud(false); ctx.say('charge', 1, 0.45); fx.cracks(A, 1.2); } ctx.dim(0.42 * b * (1 - seg(t, TH, TU)));
    if (t > 0.8 && t < TO) { const o = V(A.x, A.y + 3.4, A.z); if (tick(m, 'in', t, 0.05)) { const w = Math.random() * TAU, r = rnd(16, 34), c = Math.cos(w), s = Math.sin(w); awk.puff(A.x + c * r, g + rnd(1, 4), A.z + s * r, -c * r * 2.4, rnd(2, 8), -s * r * 2.4, 2, rnd(4, 7), 0.55, 0, 0.9, 2); awk.streak(V(A.x + c * r * 0.6, g + rnd(1, 8), A.z + s * r * 0.6), V(-c, 0, -s), rnd(12, 24), 0.6, 0.22, m.in % 2 ? 0xa35cff : 0xffffff); if (m.in % 4 === 0) W.wave(V(A.x, g + 1, A.z), UP, 22, 2, 0.4, 0xb88aff); } awk.puff(o.x + rnd(-1, 1), o.y, o.z + rnd(-1, 1), 0, 5, 0, 1.4, 3, 0.35, 0, 0.5, 2); }
    if (t > TO && once('burst')) {               // a white ring, a purple burst, and it is loose
      const c = V(A.x, g + 5, A.z); brt.spark(c, 30, 0.34, [0x7a3cff, 0xb48cff, 0xffffff], { grow: 0.6 }); W.wave(V(A.x, g + 2, A.z), UP, 5, 30, 0.5, 0xffffff, { thick: 0.34 }); W.wave(V(A.x, g + 4, A.z), UP, 4, 58, 0.8, 0xffffff); W.wave(V(A.x, g + 3, A.z), UP, 3, 46, 0.85, 0x6a4dff, { wait: 0.08, thick: 0.3 }); fx.ring(A, 44, 0.5, 0xffffff); mfx.shock(A, 110, 1, 0xd9ccff); mfx.blast(A, 46, 0xc9a8ff); brt.ball(c, 15, 0.5, 1); brt.floorLight(A, 46, TU - TO + 0.5); awk.billow(A, 18, 10, 52, 15, 1.5, 0, 8, 0.9); awk.billow(A, 12, 6, 30, 12, 1.2, 1, 12, 0.8); awk.rocks(A, 30, 46, 2); fx.debris(A, 24, 1.6); fx.cracks(A, 3); ctx.flash(0.5); ctx.shake(2); ctx.say('slam', 1, 0.6); ctx.say('roar', 1, 0.6); splash(a, A, 18, 8, T, ctx);
    }
    if (t > TO && t < TH) {                      // smoke pours off it, light runs round the pit
      ctx.shake(0.45); if (tick(m, 'cl', t, 0.035)) { const p = m.P, i = m.cl; awk.puff(p.x + rnd(-5, 5), p.y + rnd(-5, 3), p.z + rnd(-5, 5), -m.D.x * 12 + rnd(-8, 8), rnd(-2, 8), -m.D.z * 12 + rnd(-8, 8), 6, rnd(11, 18), 0.8, i % 4 ? 0 : 1, 0.75, 1); if (i % 7 === 0) { W.wave(V(A.x, g + 2 + i % 5, A.z), UP, 20, 48, 0.6, i % 2 ? 0x5a50ff : 0xffffff, { thick: 0.16 }); brt.arc(V(A.x, g + 4, A.z), rnd(26, 44), 0.5, i, rnd(-0.15, 0.15), rnd(-0.15, 0.15), i % 3 ? 1 : 2); } if (i % 5 === 0) { const w = i; fx.burst(at(Math.cos(w) * 12, 2, Math.sin(w) * 12), 6, 30, 0xb48cff, 18); } } if (t > TA - 0.2 && once('in2')) { ctx.say('roar', 1, 0.8); ctx.say('dash', 1, 0.4); }
      if (t > TA && tick(m, 'fly', t, 0.05)) { awk.streak(V(m.P.x + rnd(-16, 16), m.P.y + rnd(-10, 14), m.P.z + rnd(-16, 16)), m.D, rnd(30, 56), rnd(0.4, 0.9), 0.2, m.fly % 2 ? 0xffffff : 0xa35cff); }
    }
    if (t > TH && once('snatch')) {
      const p = V(X.x, g + 5, X.z); ctx.hit(T, 8, true, a); ctx.hitstop(0.16); ctx.impact(); ctx.shake(2.6); ctx.flash(0.5); brt.spark(p, 34, 0.34, [0x6a2cff, 0xb48cff, 0xffffff]); brt.ball(p, 24, 0.75, 1, 1.5); brt.shell(p, 30, 0.5, 1); brt.wall(X, 30, 26, 0.9, 1); awk.dome(p, 42, 0.8, 0xe8e0ff); mfx.blast(X, 40, 0xd9c2ff); mfx.shock(X, 110, 0.9, 0xe2ccff); W.wave(p, UP, 6, 60, 0.7, 0xffffff, { thick: 0.3 }); awk.billow(X, 20, 14, 56, 17, 1.5, 0, 14, 0.9); awk.billow(X, 12, 8, 30, 12, 1.4, 2, 12, 0.9); fx.debris(X, 34, 2); fx.cracks(X, 3.4); awk.rocks(X, 50, 60, 2.6); fx.burst(p, 60, 60, HOT, 24); ctx.say('heavy', 1, 0.5); ctx.say('slam', 1, 0.6); ctx.say('ko', 0.8, 0.6); splash(a, X, 18, 12, T, ctx);
    }
    wide(ease(seg(t, 0.3, 1.05))); return false;
  }
  // ---- it goes up like a spear, and he goes after it ----
  if (t < TS) {
    ctx.dim(0); T.f.root.visible = false; const u = seg(t, TF + 0.18, TS); if (once('spear')) { const p = V(X.x, g + 4, X.z); awk.column(X, 5, 190, 0.5, 0x7a3cff); brt.spark(p, 20, 0.25, [0x5a1cff, 0xc8a8ff, 0xffffff]); W.wave(p, UP, 5, 50, 0.6, 0xb48cff); ctx.say('rise', 1, 0.5); ctx.say('dash', 1, 0.5); ctx.shake(1.4); }
    A.copy(o0); A.y = lerp(ctx.ground(o0.x, o0.z), C.y * 0.6, pull(u)); a.yaw = m.yaw; a.override = keys(t, [[TU, point], [TU + 0.25, coilUp], [TF + 0.16, coilUp], [TF + 0.26, fistUp(0), snap]]);
    if (u > 0 && once('after')) { mfx.blast(A, 30, 0xffffff); mfx.shock(A, 60, 0.6, 0xffffff); fx.debris(A, 18, 1.5); awk.column(A, 4, 150, 0.5, 0xffffff); awk.billow(A, 12, 5, 26, 8, 1, 5, 6, 0.9); ctx.say('rise', 1, 0.8); ctx.say('slam', 0.9, 1.2); ctx.flash(0.5); ctx.shake(1.4); } if (u > 0) brt.wind(V(A.x, A.y - 30, A.z), V(A.x, A.y + 50, A.z), 9, 1, 0.5, 2);
    if (t < TF - 0.06) wide(1); else if (t < TF + 0.2) { const c = chest(a, 0.4); film(ctx, m, 'face', V(c.x + f.x * 2.6 + f.z * 1.1 * sd, c.y + 0.6, c.z + f.z * 2.6 - f.x * 1.1 * sd), V(c.x, c.y + 1, c.z), 58, 18, -0.3 * sd); } else film(ctx, m, 'gone', V(A.x + f.x * 5, A.y - 2.5, A.z + f.z * 5), V(A.x, A.y + 5, A.z), 78, 30, -0.2 * sd); return false;
  }
  // ---- up there. He just hangs, and it winds round behind him ----
  if (t < TJ) {
    const c1 = ease(seg(t, TC - 0.05, TC + 0.25)), mid = V(C.x, C.y + 3.2, C.z), P = m.P; A.set(C.x, C.y + 0.7 * Math.sin(t * 2.6), C.z); a.spinX = 0; a.yaw = face(C, C.clone().add(look0)) + lerp(1.1, 0.15, ease(seg(t, TS, TC))); a.override = blend(soar(0.1 * Math.sin(t * 4)), tucked(j * 2), c1);
    if (once('sky')) { ctx.flash(0.25); ctx.say('roar', 0.9, 0.7); } if (tick(m, 'sk', t, 0.05) && t < TC) awk.puff(P.x, P.y, P.z, rnd(-5, 5), rnd(-5, 3), rnd(-5, 5), 4, rnd(8, 12), 0.7, m.sk % 3 ? 0 : 5, 0.6, 0);
    if (t > TC) {                                // all of it into one point
      const q = seg(t, TC, TJ), bh = mid.clone().addScaledVector(look0, -5); if (once('load')) { ctx.hit(T, 8, true, a); brt.spark(bh, 34, 0.3, [0xff8a14, 0xffffff, 0xffffff], { behind: true }); brt.spark(bh, 46, 0.2, [0xffb030, 0xffe9b0, 0xffffff], { behind: true, roll: 2 }); W.wave(mid, look0, 3, 34, 0.6, 0xffffff); fx.burst(mid, 50, 44, EMBER, 0); ctx.flash(0.75); ctx.shake(1.8); ctx.hitstop(0.1); ctx.say('slam', 1, 1.1); ctx.say('charge', 1, 0.6); }
      if (t > TC + 0.15) brt.sign(mid.clone().addScaledVector(look0, -4).add(V(0, 5, 0)), 7, 0.9 * seg(t, TC + 0.15, TC + 0.4)); if (t > TC + 0.1 && t < TC + 0.5 && once('orb')) brt.shell(mid, 6.5, 0.5); brt.core(chest(a, 1), 1.7 + q, 1, 1); ctx.shake(0.4 + q); embers(ctx, dt, mid, 60, 2.4, 4, 2.6);
      if (t < TJ - 0.25 && tick(m, 'lr', t, 0.07)) { const w = m.lr * 2.4, v = V(Math.cos(w), Math.sin(w), 0), p = mid.clone().addScaledVector(look0, -7).addScaledVector(ringX, v.x * 5).addScaledVector(ringY, v.y * 5); awk.puff(p.x, p.y, p.z, ringX.x * v.x * 14, v.y * 12, ringX.z * v.x * 14, 5, rnd(10, 15), 0.6, 3, 0.95, 0); W.wave(mid, look0, 14, 3, 0.4, m.lr % 3 ? 0xffffff : 0xff5a2a, { thick: 0.12 }); }
    }
    const k = ease(seg(t, TS, TC)), r = t < TC ? lerp(42, 14, k) : lerp(16, 13, seg(t, TC, TJ)); film(ctx, m, 'coil', mid.clone().addScaledVector(look0, r).addScaledVector(ringX, 2 * sd * (1 - k)), mid.clone().add(V(0, lerp(4, 0.6, k), 0)), lerp(66, 62, k), t < TS + 0.06 ? 99 : 11, lerp(-0.2, 0.06, k) * sd); return false;
  }
  // ---- its jaws close over him, and for a second it is only ink ----
  if (t < TW) {
    const n = t < TI ? -1 : t < I1 ? 0 : t < I2 ? 1 : t < I3 ? 2 : t < I4 ? 3 : t < I5 ? 4 : 5, R = 5, hd = ct(0, 14), dd = f, mid = V(C.x, C.y + 3.2, C.z); T.f.root.visible = false; T.pos.copy(ct(-30, 0));
    const loc = (x, y, z) => V(hd.x + f.x * z * R + f.z * x * R, hd.y + y * R, hd.z + f.z * z * R - f.x * x * R);
    if (once('jaws')) { const tail = []; for (let i = 0; i < 70; i++) tail.push(ct(-6 - i * 2, 14 + Math.sin(i * 0.2) * 9 + i * 0.5, Math.sin(i * 0.16) * 16)); D.start(tail); D.drawn(1); ctx.say('roar', 1, 0.6); ctx.shake(1.5); }
    const open = n < 0 ? ease(seg(t, TJ, TI)) : n === 2 ? 0.3 : n === 3 ? 0.18 : 0.3 + 0.9 * ease(seg(t, n === 0 ? TI : I4, (n === 0 ? TI : I4) + 0.16));
    if (n < 0) { D.set(ct(-5.5, 11.5), V(f.x, -0.5, f.z).normalize(), 5.4, open, 1, 1, 0.8); A.copy(C); a.yaw = m.yaw; a.override = keys(t, [[TJ, tucked(j)], [TI - 0.12, overhead], [TI, smash(0), snap]]); const h = hand(a); if (tick(m, 'bs', t, 0.09)) brt.spark(h, lerp(2, 6.5, seg(t, TJ, TI)), 0.14, [0xff3a10, 0xff9a26, 0xfff0c0]); film(ctx, m, 'jaws', ct(16, -1, 6 * sd), ct(-1, 7), 68, 18, 0.12 * sd); return false; }
    D.set(hd, dd, R, open, 1, 1, 0); A.copy(ct(-60, -40)); a.override = tucked(0); if (n === 1) ctx.back(2, C, 400); else ctx.back(n === 5 ? 3 : 2, hd, 150);
    if (once('ink' + n)) { ctx.say(['heavy', 'slam', 'hit', 'heavy', 'roar', 'heavy'][n], 1, [0.7, 1.2, 0.6, 1, 0.65, 0.5][n]); ctx.shake(0.6); if (n === 1) ctx.grade(11, 1, 60, { snap: true, p: 0, at: { x: 0.5, y: 0.5 } }); else if (n === 5) ctx.grade(4, 1, 60, { snap: true, p: 2, seed: 5 }); else ctx.grade(5, 1, 60, { snap: true, p: 1.9, seed: [4, 0, 17, 23, 31][n] }); }
    if (n === 1) ctx.grade(11, 1, 60, { p: out(seg(t, I1, I1 + 0.14)) }); const z = (p0, p1) => lerp(p0, p1, seg(t, TI + n * 0.2, TI + n * 0.2 + 0.2));
    if (n === 0) film(ctx, m, 'i0', loc(2.9 * sd, 1, z(5, 4.5)), loc(0.2 * sd, 0.2, 1), 48, 40, 0.5 * sd);
    else if (n === 2) film(ctx, m, 'i2', loc(5.5 * sd, 2.2, z(6.8, 6)), loc(-0.4 * sd, 0.4, 0), 44, 40, 0.35 * sd);
    else if (n === 3) film(ctx, m, 'i3', loc(z(3.1, 2.8) * sd, 0.9, 2.5), loc(0.2 * sd, 0.3, 1.1), 50, 40, -0.22 * sd);
    else if (n === 4) film(ctx, m, 'i4', loc(z(1.7, 1.3) * sd, -0.1, z(4.6, 3.9)), loc(0, 0, 1.2), 58, 40, 0.1 * sd);
    else if (n === 5) film(ctx, m, 'i5', loc(4.4 * sd, 1, 4.6), loc(0, 0.1, 0.6), 48, 40, 0.3 * sd);
    return false;
  }
  // ---- down. First you can't tell which way is up ----
  const dir = V(f.x * 0.45, -1, f.z * 0.45).normalize(), side = V(f.z * sd, 0, -f.x * sd), TOP = E.clone().addScaledVector(dir, -190);
  if (t < TK) {
    const v = seg(t, TW, TK), c = TOP.clone().addScaledVector(dir, 180 * (v * 0.65 + 0.35 * v * v)), w = t * 13, fire = t < TD; if (once('fall')) { D.hide(); T.f.root.visible = true; ctx.grade(14, 1, 60, { snap: true }); ctx.flash(0.4); ctx.say('dash', 1, 0.45); ctx.say('roar', 1, 1); }
    A.copy(c); A.y -= H / 2; T.pos.copy(c).addScaledVector(dir, 4.6); T.pos.y -= H / 2; T.yaw = m.yaw + Math.PI; T.override = limp; ctx.shake(0.6 + 0.6 * v); a.yaw = m.yaw;
    if (fire) { a.spinX = w; T.spinX = -w * 0.8; a.override = tucked(0.3 * Math.sin(w)); T.pos.addScaledVector(side, 4); brt.tunnel(c.clone().addScaledVector(dir, -30), c.clone().addScaledVector(dir, 44), 11, 1, 0, 0.3, 2.6);  const k = seg(t, TW, TD); film(ctx, m, 'tumble', c.clone().addScaledVector(side, lerp(9, 7, k)).addScaledVector(dir, lerp(-4, 5, k)), c, 72, 40, lerp(-0.6, 1, k) * sd); return false; }
    if (once('red')) { ctx.grade(15, 1, 60, { snap: true, p: 0 }); ctx.say('dash', 1, 0.7); } const k = seg(t, TD, TK); ctx.grade(15, 1, 60, { p: ease(seg(k, 0.3, 0.85)) }); a.spinX = 2.6; T.spinX = 0.9; a.override = smash(0.08 * Math.sin(t * 36)); const fl = hand(a).addScaledVector(dir, 0.8); brt.comet(fl, dir, 2.2, 1.5); if (tick(m, 'bs', t, 0.09)) brt.spark(fl, rnd(4, 6), 0.12, [0xff3a10, 0xff9a26, 0xfff0c0]);
    brt.tunnel(c.clone().addScaledVector(dir, 26), c.clone().addScaledVector(dir, -110), 15, 1, 0, 0.36, 0.5); brt.wind(c.clone().addScaledVector(dir, 26), c.clone().addScaledVector(dir, -110), 12, 1, 0.6, 0.3); if (tick(m, 'dv', t, 0.03)) { const q = Math.random() * TAU, r = rnd(5, 11), n = V().crossVectors(dir, side); awk.streak(c.clone().addScaledVector(side, Math.cos(q) * r).addScaledVector(n, Math.sin(q) * r).addScaledVector(dir, rnd(-22, 14)), dir, rnd(22, 46), rnd(0.25, 0.7), 0.16, [0xffffff, 0xff5a2a, 0xff3a4a, 0xb48cff][m.dv % 4]); }
    film(ctx, m, 'dive', c.clone().addScaledVector(dir, lerp(24, 11, k)).addScaledVector(side, 2.4).add(V(f.x * 3, 3, f.z * 3)), c.clone().addScaledVector(dir, -2), lerp(70, 78, k), 40, lerp(0.3, -0.15, k) * sd); return false;
  }
  a.spinX = 0; a.yaw = m.yaw; A.copy(et(-2.4)); A.y = ctx.ground(A.x, A.z) + (t > TX ? 0.35 * (1 - ease(seg(t, TE - 0.6, TE - 0.1))) : 0);
  if (t < TX) {                                  // nothing. One red line, and something coming down
    if (once('black')) ctx.say('charge', 0.9, 0.35); a.override = spent(0); T.pos.copy(et(0.8, 0.1)); T.spinX = 1.5; T.override = limp;
    if (t >= TX - 0.12) ctx.back(1, E, 190);
    if (t < TX - 0.12) ctx.grade(6, 1, 60, { snap: true, p: Math.min(1, seg(t, TK, TK + 0.1) * 1.2) }); else if (once('sil')) { awk.rocks(E, 50, 90, 8); brt.ball(et(0, 6), 18, 0.3); ctx.grade(14, 1, 60, { snap: true }); ctx.say('hit', 1, 0.5); }
    film(ctx, m, 'hit', et(-60, 44, 46 * sd), et(2, 10), 64, 30, 0.04 * sd); return false;
  }
  if (once('blow')) {
    const c = et(0, 6); ctx.grade(0, 0, 60, { snap: true }); ctx.hit(T, 74, true, a); T.pos.copy(et(3, 1)); fling(a, T, f, 120, 56, 3.4, ctx); T.f.flash(); ctx.slam(V(E.x, 0, E.z), 10, 2.4, true); brt.breakFloor(E, 10, m.yaw + 0.4); brt.spark(et(0, 12), 70, 0.35, [0xff5a14, 0xffb050, 0xffffff], { grow: 0.6 }); brt.pillar(E, 27, 92, 1.5, 0xffa02a); brt.pillar(E, 18, 130, 1.3, 0xffd24a); brt.wall(E, 44, 34, 1.7); brt.wall(E, 62, 24, 1.9); brt.ball(et(-10, 8, -34 * sd), 17, 0.8, 0, 1.5); brt.ball(et(32, 7, 4 * sd), 17, 0.9, 0, 1.4);
    awk.column(E, 12, 220, 1, 0xffe0b0); awk.star(et(0, 10), 80, 0.45, RED); awk.dome(et(0, 2), 80, 1, 0xffd0b0); awk.wheel(et(0, 5), 90, 1.3, 0xffffff, 0.1); awk.rocks(E, 60, 78, 9); fx.debris(E, 40, 2.2); for (const [r, w, c2] of [[70, 0, 0xffffff], [54, 0.07, 0xffffff], [100, 0.12, 0xffb070], [40, 0.2, 0xffffff]]) W.wave(et(0, 2), UP, 8, r, 1, c2, { wait: w, thick: 0.14 });
    awk.billow(E, 20, 24, 60, 22, 2.2, 4, 16, 0.95); awk.billow(E, 14, 12, 34, 18, 2.4, 3, 18, 0.85); fx.burst(c, 70, 80, EMBER, 30); fx.burst(c, 40, 60, PALE, 20); mfx.shock(E, 150, 1.3, 0xffd0a0); splash(a, E, 44, 30, T, ctx); ctx.flash(1); ctx.shake(3.8); ctx.hitstop(0.12); ctx.slowmo(0.5, 0.45); ctx.say('slam', 1, 0.42); ctx.say('heavy', 1, 0.4); ctx.say('ko', 1, 0.45); ctx.say('roar', 1, 0.55);
  }
  if (t > TX + 0.25 && once('fog')) ctx.grade(13, 0.8, 3); for (const [i, b, r, q] of [[0, 0.45, 13, [44, 6, 14 * sd]], [1, 0.75, 12, [36, 5, -30 * sd]], [2, 1.05, 14, [2, 5, -46 * sd]]]) if (t > TX + b && once('boom' + i)) { brt.ball(et(...q), r, 0.7, 0, 1.5); brt.wall(et(...q), r * 0.8, 16, 0.9); ctx.say('slam', 0.8 - i * 0.15, 0.6 + i * 0.12); ctx.shake(1.4 - i * 0.3); }
  a.override = keys(t, [[TX, spent(j)], [TE - 0.7, spent(0)], [TE - 0.1, REST]]); if (t < TE - 0.8) embers(ctx, dt, et(rnd(-26, 26), 1, rnd(-26, 26)), 26, 6, 9, 2.6);
  if (t < TN) { const k = ease(seg(t, TX + 0.1, TN)); if (t > TN - 0.16 && once('chunk')) ctx.flash(0.6); film(ctx, m, 'hit', et(lerp(-60, -68, k), lerp(44, 50, k), 46 * sd), et(2, 10), lerp(64, 68, k), 12, 0.04 * sd); }
  else if (t < TE - 0.55) { const k = ease(seg(t, TN, TE - 0.55)); if (t > TN + 0.3 && once('fade')) ctx.grade(13, 0, 1.1); film(ctx, m, 'after', et(lerp(-40, -34, k), lerp(17, 14, k), lerp(16, 10, k) * sd), V(A.x + f.x * 6, A.y + 2, A.z + f.z * 6), 66, 10); }
  else { ctx.cine(null); if (once('clear')) ctx.hud(true); }
  if (t < TE) return false; ctx.hud(true); finish(a, m); return true;
}
// nobody near: it still comes out, goes round once and leaves. It stays unlocked for the next try
function extractMiss(m, a, dt, ctx, once) {
  const { fx, mfx, awk, brt } = ctx, t = m.t, A = a.pos, f = m.f, g = m.g, D = awk.dragon, W = mfx.spin, at = around(V(m.a0.x, g, m.a0.z), f), TO = 0.35, TE = 1.5; A.copy(m.a0); A.y = ctx.ground(A.x, A.z); a.yaw = m.yaw;
  if (t > TO) {
    if (once('g')) { const tail = []; for (let i = 0; i < 30; i++) tail.push(at(-3, -3 - i)); D.start(tail); D.drawn(1); mfx.blast(A, 18, 0xc9a8ff); brt.shell(V(A.x, g + 3, A.z), 11, 0.7, 1); brt.wall(A, 8, 7, 0.7, 1); W.wave(V(A.x, g + 1, A.z), UP, 2, 16, 0.5, 0xffffff); W.wave(V(A.x, g + 1.4, A.z), UP, 1.5, 11, 0.55, 0x8a4dff, { wait: 0.05 }); fx.cracks(A, 1.5); ctx.say('roar', 0.9, 0.95); ctx.shake(0.8); }
    const path = (q) => { const u = (q - TO) / (TE - TO), w = 3 + u * 6, r = 5 + 4 * u; return at(Math.cos(w) * r + 30 * u * u * u, 1 + 46 * u * u, Math.sin(w) * r); }; D.set(path(t), path(t + 0.03).sub(path(t - 0.03)).normalize(), 2, 0.5, 1, 1 - seg(t, TE - 0.4, TE), 0.4);
  }
  a.override = t < TO ? blend(REST, drained(0), ease(t / TO)) : blend(roarOut(0), REST, ease(seg(t, TE - 0.3, TE)));
  if (t < TE) return false; finish(a, m); return true;
}
