// What every one of Monster Garoku's moves is built from: his colours, his hits, his poses.
import { c01, ease, out, lerp, seg, V, TAU, finish } from './move-util.mjs?v=3';

export const RED = 0xff1e2c, LIT = 0xff6a62, PINK = 0xffc2bd, WHITE = 0xffffff, STAR = [0x1a0004, 0xe8101e, 0xffffff], UP = V(0, 1, 0);
export const rnd = (a, b) => a + Math.random() * (b - a), two = (i) => (i % 2 ? WHITE : RED);

// positions measured from where the other person was standing. b = in front (+) or behind (-), y = up, q = to the side
export function kit(m, a, ctx) {
  const T = m.T, f = m.f, X = (T ? m.p0 : m.a0).clone(), s = V(f.z, 0, -f.x), g = m.gx === undefined ? (m.gx = ctx.ground(X.x, X.z)) : m.gx;
  const k = { T, f, s, X, g, d0: Math.hypot(X.x - m.a0.x, X.z - m.a0.z) };
  k.at = (b, y = 0, q = 0) => V(X.x + f.x * b + s.x * q, g + y, X.z + f.z * b + s.z * q);
  // y left out = standing on the ground
  k.put = (e, b, y = null, q = 0) => { e.pos.x = X.x + f.x * b + s.x * q; e.pos.z = X.z + f.z * b + s.z * q; ctx.collide(e.pos); const G = ctx.ground(e.pos.x, e.pos.z); e.pos.y = y === null ? G : Math.max(G, g + y); };
  // true once every iv seconds
  k.tick = (name, iv) => { const n = Math.floor(m.t / iv); if (n === m['_' + name]) return false; m['_' + name] = n; return true; };
  k.chest = (e, y = 2.9) => V(e.pos.x, e.pos.y + y, e.pos.z);
  return k;
}

// ---------- hits ----------
// one blow landing: a black, red and white star, a ring of wind and torn scraps
export function blow(ctx, p, dir, k = 1, o = {}) {
  const { fx, mfx, awk, brt, ink } = ctx; brt.spark(p, 1.1 + 1.05 * k, 0.12 + 0.03 * k, STAR); mfx.spin.wave(p, dir, 0.6, 3.4 * k, 0.26, o.ring === undefined ? WHITE : o.ring, { thick: 0.24 }); fx.burst(p, Math.round(5 * k), 14 + 3 * k, RED, 2); ink.scraps(p, Math.round(3 * k), 13 + 4 * k, 0.5 + 0.16 * k, dir);
  for (let i = 0; i < Math.min(5, 1 + Math.round(k)); i++) { const w = V(rnd(-1, 1), rnd(-0.7, 1), rnd(-1, 1)).addScaledVector(dir, 0.6).normalize(); awk.streak(p.clone().addScaledVector(w, 1.4 * k), w, rnd(3, 5.5) * k, 0.34 * k, 0.18, i % 3 ? RED : PINK); }
  ctx.shake(Math.min(1.1, 0.16 * k)); if (o.stop !== 0) ctx.hitstop(Math.min(0.11, 0.028 * k)); ctx.say(k > 1.7 ? 'heavy' : 'hit', Math.min(1, 0.55 + 0.25 * k), o.rate || rnd(0.86, 1.06));
}
// someone driven into the floor: red blades, broken slabs, dust
export function quake(ctx, p0, s = 1, o = {}) {
  const { fx, mfx, awk, brt, ink } = ctx, p = p0.clone(); p.y = ctx.ground(p.x, p.z);
  ctx.slam(V(p.x, 0, p.z), Math.min(10, 5.2 * s), 1.1 * s); ink.spears(p, 10 * s, 0.46); awk.fan(p, 8.5 * s, 0.26, 0xffd9d5); mfx.shock(p, 21 * s, 0.5, WHITE); mfx.shock(p, 14 * s, 0.42, RED); fx.ring(p, 13 * s, 0.4, RED); brt.spark(V(p.x, p.y + 1.4, p.z), 4 * s, 0.18, STAR);
  fx.cracks(p, 1.5 * s); fx.debris(p, Math.round(14 * s), 1.1); awk.plates(p, 5.4 * s, 0.62 * s, 2.2); awk.rocks(p, Math.round(12 * s), 26 + 9 * s, 0.6 * s); awk.billow(p, 8, 3 * s, 14 * s, 3.8 * s, 0.85, 2, 4, 0.85); ink.scraps(V(p.x, p.y + 1, p.z), Math.round(12 * s), 24 * s, 1, UP); fx.burst(V(p.x, p.y + 1, p.z), Math.round(18 * s), 24, RED, 10);
  ctx.shake(0.75 + 0.45 * s); ctx.hitstop(0.06 + 0.04 * s); ctx.flash(o.flash === undefined ? 0.2 : o.flash); ctx.say('slam', 1, 1.05 - 0.16 * s);
}
// red speed lines rushing the way he is going
export const rush = (ctx, p, dir, n = 2, len = 9, wide = 2.4) => { for (let i = 0; i < n; i++) { const q = p.clone().add(V(rnd(-wide, wide), rnd(-wide, wide), rnd(-wide, wide))); ctx.awk.streak(q.addScaledVector(dir, -len * rnd(0.2, 0.7)), dir, len * rnd(0.6, 1.2), rnd(0.2, 0.5), 0.2, i % 3 ? RED : PINK); } };

// ---------- poses ----------
// k = how far into it he is
export const hunch = (k = 1) => (P) => { P.bob = -0.5 * k; P.torso.x = 0.5 * k; P.head.x = -0.35 * k; P.armL.x = P.armR.x = -0.25 * k; P.armL.z = 0.5 * k; P.armR.z = -0.5 * k; P.armL.b = P.armR.b = 0.6 * k; P.legL.x = -0.55 * k; P.legR.x = 0.5 * k; P.legL.b = 0.6 * k; P.legR.b = 0.35 * k; P.legL.z = 0.16 * k; P.legR.z = -0.16 * k; };
export const tackle = (k = 1) => (P) => { P.bob = -1.15 * k; P.torso.x = 0.95 * k; P.head.x = -0.6 * k; P.armL.x = P.armR.x = -1.7 * k; P.armL.z = 0.35 * k; P.armR.z = -0.35 * k; P.armL.pz = P.armR.pz = 0.35 * k; P.armL.b = P.armR.b = 0.12; P.legL.x = -1.2 * k; P.legL.b = 1.1 * k; P.legR.x = 0.95 * k; P.legR.b = 0.3 * k; };
export const sink = (k = 1) => (P) => { P.bob = -1.55 * k; P.torso.x = 0.7 * k; P.head.x = -0.5 * k; P.armL.x = P.armR.x = 0.75 * k; P.armL.z = 0.7 * k; P.armR.z = -0.7 * k; P.armL.b = P.armR.b = 0.4 * k; P.legL.x = -1.45 * k; P.legR.x = -1.2 * k; P.legL.b = 1.9 * k; P.legR.b = 1.7 * k; P.legL.z = 0.3 * k; P.legR.z = -0.3 * k; };
export const tuck = (P) => { P.torso.x = 0.35; P.head.x = 0.1; P.armL.x = P.armR.x = -0.5; P.armL.z = 0.9; P.armR.z = -0.9; P.armL.b = P.armR.b = 0.7; P.legL.x = P.legR.x = -1.3; P.legL.b = P.legR.b = 1.6; };
// head first, one claw out in front, the other trailing
export const plunge = (w = 0) => (P) => { P.torso.x = 0.12; P.torso.y = 0.35; P.head.x = -0.5; P.armR.x = -2.95; P.armR.pz = 0.35; P.armR.b = 0.03; P.armL.x = 0.85 + w; P.armL.z = 0.6; P.armL.b = 0.35; P.legL.x = 0.25 + w; P.legR.x = 0.02 - w; P.legL.b = 0.35; P.legR.b = 0.85; };
export const kneeUp = (k = 1) => (P) => { P.bob = 0.05 * k; P.torso.x = -0.15 * k; P.head.x = -0.15 * k; P.armL.x = P.armR.x = -0.9 * k; P.armL.z = -0.1; P.armR.z = 0.1; P.armL.b = P.armR.b = 1 * k; P.legR.x = -2 * k; P.legR.b = 2 * k; P.legR.pz = 0.2 * k; P.legL.x = 0.22 * k; P.legL.b = 0.1; };
export const carry = (k = 1, w = 0) => (P) => { P.bob = -0.35 * k; P.torso.x = -0.12 * k; P.head.x = -0.3 * k; P.armL.x = -3 * k; P.armR.x = -3 * k; P.armL.z = 0.22 * k + w; P.armR.z = -0.22 * k + w; P.armL.b = P.armR.b = 0.18; P.legL.x = -0.4 * k; P.legR.x = 0.35 * k; P.legL.z = 0.24 * k; P.legR.z = -0.24 * k; P.legL.b = 0.35 * k; P.legR.b = 0.2 * k; };
export const fistSky = (k = 1) => (P) => { P.bob = -0.1; P.torso.x = -0.2 * k; P.torso.y = 0.55 * k; P.head.x = -0.5 * k; P.armR.x = -3.1 * k; P.armR.py = 0.35 * k; P.armR.b = 0.02; P.armL.x = 0.7 * k; P.armL.z = 0.55 * k; P.armL.b = 1.3 * k; P.legL.x = -0.6 * k; P.legL.b = 0.5 * k; P.legR.x = 0.5 * k; };
export const load = (k = 1, j = 0) => (P) => { P.bob = -1.0 * k; P.torso.x = 0.45 * k + j; P.torso.y = -1.05 * k; P.head.y = 0.95 * k; P.head.x = -0.2 * k; P.armR.x = 0.95 * k; P.armR.z = -0.55 * k; P.armR.b = 1.7 * k; P.armL.x = -1.45 * k; P.armL.z = 0.1; P.armL.b = 0.3 * k; P.legL.x = -1.1 * k; P.legL.b = 0.9 * k; P.legR.x = 0.95 * k; P.legR.b = 0.35 * k; P.legL.z = 0.15; P.legR.z = -0.2; };
export const punch = (k = 1, low = 0) => (P) => { P.bob = -0.6 * k - low; P.torso.x = 0.4 * k; P.torso.y = 0.95 * k; P.head.y = -0.8 * k; P.head.x = -0.2 * k; P.sz = 0.4 * k; P.armR.x = -1.52 * k; P.armR.pz = 0.65 * k; P.armR.b = 0.03; P.armL.x = 0.8 * k; P.armL.z = 0.65 * k; P.armL.b = 0.9 * k; P.legL.x = -1 * k; P.legL.b = 0.75 * k; P.legR.x = 0.95 * k; P.legR.b = 0.1; };
// one claw across. q = which hand, k = how far through, h = how high it goes
export const swipe = (q, k, h = 0) => (P) => { const J = q > 0 ? P.armR : P.armL, G = q > 0 ? P.armL : P.armR; P.bob = -0.5; P.torso.x = 0.3; P.torso.y = lerp(-0.85, 0.95, k) * q; P.torso.z = -0.14 * q * h; P.head.y = lerp(0.6, -0.75, k) * q; P.sz = 0.25 * k; J.x = lerp(-0.6, -1.5 - h, Math.sin(Math.PI * Math.min(1, k * 0.8 + 0.1))); J.z = lerp(-1.15, 0.75, k) * q; J.pz = 0.5 * Math.sin(Math.PI * k); J.b = 0.15; G.x = 0.6; G.z = -0.7 * q; G.b = 0.9; P.legL.x = -0.75 * q; P.legR.x = 0.75 * q; P.legL.b = P.legR.b = 0.45; };
export const heel = (k, d) => (P) => { P.torso.x = lerp(-0.4, 0.8, d) * k; P.head.x = 0.35 * k; P.legR.x = lerp(-2.8, -0.5, d) * k; P.legR.pz = 0.3 * k; P.legR.b = 0.04; P.legL.x = 0.35 * k; P.legL.b = 1.3 * k; P.armL.x = P.armR.x = lerp(-0.6, 1, d) * k; P.armL.z = 1 * k; P.armR.z = -1 * k; P.armL.b = P.armR.b = 0.4; };
export const round = (q, k) => (P) => { const J = q > 0 ? P.legR : P.legL, G = q > 0 ? P.legL : P.legR; P.torso.x = -0.25 * k; P.torso.y = -0.75 * q * k; P.torso.z = 0.3 * q * k; P.head.y = 0.5 * q * k; J.x = lerp(-0.9, -1.7, k); J.z = -0.3 * q; J.b = 1.7 * (1 - k); J.pz = 0.35 * k; G.x = 0.35; G.b = 1; P.armL.x = 0.4; P.armR.x = 0.4; P.armL.z = 1.1; P.armR.z = -1.1; P.armL.b = P.armR.b = 0.5; };
// the cloth leaves his hand / he hauls on it
export const cast = (k) => (P) => { P.bob = -0.7 * k; P.torso.x = 0.3 * k; P.torso.y = lerp(-0.9, 0.8, k); P.head.y = lerp(0.6, -0.65, k); P.armR.x = lerp(0.7, -1.6, k); P.armR.z = lerp(-0.9, 0, k); P.armR.b = lerp(0.9, 0.04, k); P.armR.pz = 0.45 * k; P.armL.x = 0.5; P.armL.z = 0.7; P.armL.b = 0.7; P.legL.x = -0.95 * k; P.legL.b = 0.7 * k; P.legR.x = 0.85 * k; };
export const haul = (k) => (P) => { P.bob = -0.9; P.torso.x = lerp(0.35, -0.25, k); P.torso.y = lerp(0.8, -0.95, k); P.head.y = lerp(-0.6, 0.8, k); P.armR.x = lerp(-1.6, 0.85, k); P.armR.z = -0.6 * k; P.armR.b = lerp(0.05, 1.6, k); P.armL.x = lerp(0.5, -1.2, k); P.armL.b = 0.7; P.armL.z = 0.2; P.legL.x = -1; P.legL.b = 0.9; P.legR.x = 0.9; P.legR.b = 0.4; };
// on all fours like an animal
export const fours = (j = 0) => (P) => { P.bob = -2.05; P.torso.x = 1.28 + j; P.head.x = -0.95; P.armL.x = -1.35; P.armR.x = -1.2; P.armL.z = 0.42; P.armR.z = -0.42; P.armL.b = P.armR.b = 0.18; P.legL.x = -1.75; P.legR.x = -0.95; P.legL.b = 2.1; P.legR.b = 1.75; P.legL.z = 0.4; P.legR.z = -0.4; };
// curled up, fighting what is coming out of him
export const curl = (k, j = 0) => (P) => { P.bob = -1.2 * k; P.torso.x = 1.05 * k + j; P.head.x = 0.45 * k; P.armL.x = P.armR.x = -1.75 * k; P.armL.z = -0.35 * k; P.armR.z = 0.35 * k; P.armL.b = P.armR.b = 1.7 * k; P.legL.x = -1.15 * k; P.legR.x = 0.35 * k; P.legL.b = 1.15 * k; P.legR.b = 0.9 * k; };
// standing over it, arms loose, head tipped back
export const loom = (k = 1, j = 0) => (P) => { P.bob = -0.22 * k; P.bx = -0.06 * k; P.torso.x = -0.1 * k + j; P.head.x = -0.22 * k; P.head.z = 0.2 * k; P.armL.x = 0.12 * k; P.armR.x = 0.12 * k; P.armL.z = 0.5 * k; P.armR.z = -0.5 * k; P.armL.b = P.armR.b = 0.45 * k; P.legL.x = -0.3 * k; P.legR.x = 0.25 * k; P.legL.z = 0.2 * k; P.legR.z = -0.2 * k; P.legL.b = 0.25 * k; };
export const wide = (k = 1) => (P) => { P.bob = -0.5 * k; P.bx = -0.15 * k; P.torso.x = -0.35 * k; P.head.x = -0.5 * k; P.armL.x = P.armR.x = 0.35 * k; P.armL.z = 1.25 * k; P.armR.z = -1.25 * k; P.armL.b = P.armR.b = 0.35 * k; P.legL.x = -0.55 * k; P.legR.x = 0.5 * k; P.legL.z = 0.3 * k; P.legR.z = -0.3 * k; P.legL.b = 0.45 * k; P.legR.b = 0.2 * k; };
export const palm = (k = 1) => (P) => { P.bob = -1.15 * k; P.torso.x = 0.35 * k; P.torso.y = 0.6 * k; P.head.y = -0.5 * k; P.head.x = -0.15 * k; P.sz = 0.45 * k; P.armR.x = P.armL.x = -1.5 * k; P.armR.z = 0.2 * k; P.armL.z = -0.2 * k; P.armR.pz = 0.6 * k; P.armL.pz = 0.5 * k; P.armR.b = P.armL.b = 0.05; P.legL.x = -1.3 * k; P.legL.b = 1.05 * k; P.legR.x = 1.1 * k; P.legR.b = 0.15 * k; };
// what it does to the other person
export const fold = (P) => { P.torso.x = 0.95; P.head.x = 0.5; P.armL.x = P.armR.x = -1.35; P.armL.z = 0.25; P.armR.z = -0.25; P.armL.b = P.armR.b = 0.35; P.legL.x = -0.75; P.legR.x = -0.5; P.legL.b = P.legR.b = 0.35; };
export const flat = (P) => { P.torso.x = -0.3; P.head.x = -0.5; P.armL.x = P.armR.x = -0.3; P.armL.z = 1.4; P.armR.z = -1.4; P.armL.b = P.armR.b = 0.3; P.legL.x = 0.25; P.legR.x = 0.05; P.legL.b = 0.5; P.legR.b = 0.7; P.legL.z = 0.2; P.legR.z = -0.1; };
export const pinned = (n, k = 1) => (P) => { const s = n % 2 ? 1 : -1; P.torso.x = -0.12; P.torso.y = 0.3 * s * k; P.torso.z = 0.1 * s; P.head.y = 0.75 * s * k; P.head.x = -0.2; P.armL.z = 1.05; P.armR.z = -1.05; P.armL.x = P.armR.x = 0.25; P.armL.b = P.armR.b = 0.6; P.legL.x = -0.2; P.legR.x = 0.1; P.legL.b = P.legR.b = 0.3; };

const AX = ['x', 'y', 'z', 'b', 'px', 'py', 'pz'], LIMBS = ['torso', 'head', 'armL', 'armR', 'legL', 'legR'], BODY = ['bob', 'bx', 'by', 'bz', 'sx', 'sz'];
// from one pose to another, u = how far
export const blend = (A, B, u) => (P) => {
  if (u <= 0) { A(P); return; } if (u >= 1) { B(P); return; }
  A(P); const k = BODY.map((n) => P[n]), s = LIMBS.map((n) => AX.map((v) => P[n][v])); for (const n of BODY) P[n] = 0; for (const n of LIMBS) for (const v of AX) P[n][v] = 0;
  B(P); BODY.forEach((n, i) => { P[n] = lerp(k[i], P[n], u); }); LIMBS.forEach((n, i) => AX.forEach((v, q) => { P[n][v] = lerp(s[i][q], P[n][v], u); }));
};
// a chain of poses that run into each other. L = [[when, pose, how it gets there], ...]
export const keys = (t, L) => { let i = 0; while (i < L.length - 1 && t >= L[i + 1][0]) i++; if (i === L.length - 1) return L[i][1]; const [a, A] = L[i], [b, B, e] = L[i + 1]; return blend(A, B, (e || ease)(c01((t - a) / (b - a)))); };
export const REST = () => {}, snap = (u) => 1 - (1 - u) ** 4, pull = (u) => u * u * u;

// reached for someone and got nobody: one claw at the air
export const whiff = (m, a, ctx, once) => {
  const u = c01(m.t / 0.42), k = out(u), A = a.pos; A.copy(m.a0).addScaledVector(m.f, 7 * k); ctx.collide(A); A.y = ctx.ground(A.x, A.z); a.override = blend(swipe(1, k, 0.3), REST, ease(seg(u, 0.7, 1)));
  if (once('g')) ctx.awk.claws(V(A.x + m.f.x * 5, A.y + 3, A.z + m.f.z * 5), -0.6, 6, 0.4, 0.24, 3, 0.8, RED);
  if (m.t < 0.42) return false; finish(a, m); return true;
};

// ---------- film shots ----------
// While key stays the same the camera goes exactly from/to. A new key is a new shot: join = 0 cuts to it, more = it glides there over that many seconds
let cutN = 9000;
export const film = (ctx, m, key, from, to, fov = 62, join = 0, roll = 0) => {
  const t = m.t, s = m.cam || (m.cam = { n: 0, t0: t, d: 0, k: 0 });
  if (s.key !== key) { if (s.key === undefined) s.k = t; else if (join) { s.df = s.f.clone().sub(from); s.dt = s.to.clone().sub(to); s.dv = s.fov - fov; s.dr = s.roll - roll; s.t0 = t; s.d = join; } else { s.d = 0; s.n = cutN++; } s.key = key; }
  if (s.d && t < s.t0 + s.d) { const u = (t - s.t0) / s.d, w = 1 - u * u * u * (u * (u * 6 - 15) + 10); from = from.clone().addScaledVector(s.df, w); to = to.clone().addScaledVector(s.dt, w); fov += s.dv * w; roll += s.dr * w; }
  s.f = from.clone(); s.to = to.clone(); s.fov = fov; s.roll = roll; const d = from.clone().sub(to), n = d.length() || 1, e = t - s.k;
  ctx.cine({ look: to, yaw: Math.atan2(d.x, d.z), pitch: Math.asin(d.y / n), dist: n, fov, roll, cut: s.n || undefined, k: s.n || e > 0.6 ? 1e4 : 6 + 90 * (e / 0.6) ** 3, free: true });
};
// who can be caught by something big going off near them
export const open = (d, skip) => d !== skip && !d.ko && !d.locked && !(d.down > 0) && !(d.guard > 0);
// the body's own up axis along a direction, for flying head first (v = how fast up, h = how fast forward)
export const nose = (h, v) => Math.atan2(h, v);
// him somewhere he isn't, for one moment: what is left when he moves too fast to see
export const shade = (ctx, a, dur = 0.28, c = RED, al = 0.75, vel = null) => ctx.mfx.spin.ghost(a.f, dur, c, al, vel);
