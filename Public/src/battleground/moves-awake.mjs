// The awakening, and the attacks he only has while it lasts:
//   Cliff Breaker  slams his hand on the floor, a cliff bursts up out of the square in front of him, and he blows it apart
//   Hundred Fangs  walks around inside a storm of slashes. Whoever he reaches gets all of them, then a sideflip into the floor
//   Dragon Maw     beats them up into the air, the dragon rises behind him, bites, carries them off and fires them across the map
// ctx.awk = the AwakeFX effects. Everything else works like moves.mjs.
import { PURPLE, PALE } from './fx.mjs?v=15';
import { c01, ease, out, lerp, seg, V, TAU, HOT, fling, floor, splash, crater, finish, look, rocked, limp } from './move-util.mjs?v=3';

const rnd = (a, b) => a + Math.random() * (b - a), UP = V(0, 1, 0);
let cutN = 1; const cutId = (m, k) => (m.cuts = m.cuts || {})[k] || (m.cuts[k] = cutN++);      // marks a hard camera cut
const behind = (m) => m.yaw + Math.PI;
const turn = (y, to, max) => { const d = Math.atan2(Math.sin(to - y), Math.cos(to - y)); return y + Math.max(-max, Math.min(max, d)); };
// keeps a spot inside the map
const inside = (p, ctx) => { ctx.collide(p); p.y = ctx.ground(p.x, p.z); return p; };
const open = (d, T) => d !== T && !d.ko && !d.locked && !(d.down > 0) && !(d.guard > 0);
// true once every `iv` seconds
const tick = (m, key, t, iv) => { const n = Math.floor(t / iv); if (n === m[key]) return false; m[key] = n; return true; };
// a camera at `from` looking at `to`. key = which shot it belongs to, k = how tightly it follows
const film = (ctx, m, key, from, to, fov, k, roll = 0) => { const d = from.clone().sub(to), n = d.length() || 1; ctx.cine({ look: to, yaw: Math.atan2(d.x, d.z), pitch: Math.asin(d.y / n), dist: n, fov, roll, cut: cutId(m, key), k, free: true }); };
const around = (o, f) => (b, y = 0, s = 0) => V(o.x + f.x * b + f.z * s, o.y + y, o.z + f.z * b - f.x * s);
const miss = (m, a, ctx, once) => {             // nobody there: a lunge and a claw swipe at the air
  const u = c01(m.t / 0.45), A = a.pos; A.copy(m.a0).addScaledVector(m.f, 8 * out(u)); A.y = ctx.ground(A.x, A.z);
  if (once('g')) ctx.awk.claws(V(A.x + m.f.x * 5, A.y + 3, A.z + m.f.z * 5), -0.6, 8, 0.5, 0.25, 3, 0.9);
  a.override = (P) => { P.bob = -0.5; P.armR.x = lerp(-2.6, -0.8, out(u)); P.armR.z = lerp(-0.4, 0.6, u); P.torso.y = lerp(0.5, -0.5, u); P.torso.x = 0.35; P.legL.x = -0.8; P.legR.x = 0.8; P.armL.x = 0.6; P.armL.z = 0.6; };
  if (m.t < 0.45) return false; finish(a, m); return true;
};

// ---------- awakened 1: Cliff Breaker ----------
// Works anywhere: with nobody around it comes up a few steps in front of him.
export function stepWall(m, a, dt, ctx, once) {
  const { fx, mfx, awk, H } = ctx, t = m.t, A = a.pos, f = m.f, g = m.g, TW = 0.44, TR = 0.6, TS = 1.42, TE = 1.95, W = mfx.spin;
  if (!m.C) { const T = m.aim, q = T && !T.ko ? Math.hypot(T.pos.x - A.x, T.pos.z - A.z) : 13; m.d = Math.max(11, Math.min(23, q + 1.5)); m.C = inside(V(A.x + f.x * m.d, 0, A.z + f.z * m.d), ctx); m.got = []; fx.glow(a.f.hand.R, TW + 0.1, 3.4); }
  const C = m.C, at = around(V(A.x, g, A.z), f), zone = (d, b0, b1) => { const dx = d.pos.x - C.x, dz = d.pos.z - C.z, al = dx * f.x + dz * f.z; return al > b0 && al < b1 && Math.abs(dx * f.z - dz * f.x) < 19; };
  const cam = (k) => ctx.cine({ ...look(V(A.x + f.x * m.d * 0.45 * k, 0, A.z + f.z * m.d * 0.45 * k), g + lerp(3.2, 10.5, k), behind(m) + 0.3 * m.side, lerp(0.2, 0.06, k), lerp(13, 27, k), lerp(64, 74, k)), k: 9 });
  if (t < TW) {                                // up off the floor, arm right back, then the palm comes down with all his weight
    const u = t / TW, r = ease(c01(u / 0.6)), s = seg(u, 0.72, 1) ** 2; A.y = g + 4.4 * Math.sin(Math.PI * c01(u)) ** 0.8; if (once('hop')) { fx.big.dust(A, 5, 1.4, 8, 2.8); fx.ring(A, 6, 0.3, PALE); ctx.trail(a, 'armR', 2); }
    if (Math.random() < dt * 40) { const q = a.f.hand.R.getWorldPosition(V()); awk.puff(q.x, q.y, q.z, rnd(-2, 2), rnd(0, 3), rnd(-2, 2), 0.3, rnd(0.9, 1.6), 0.4, Math.random() < 0.4 ? 1 : 0, 0.9, 4); }
    a.override = (P) => { P.bob = -1.65 * s; P.bx = lerp(-0.22 * r, 0.1, s); P.torso.x = lerp(-0.4 * r, 1.1, s); P.torso.y = lerp(-0.75 * r, 0.35, s); P.head.x = lerp(0.3 * r, -0.5, s); P.armR.x = lerp(-3.1 * r, -1.05, s); P.armR.z = -0.25 * r * (1 - s); P.armR.b = lerp(0.5 * r, 0.02, s); P.armL.x = lerp(-0.9 * r, 0.8, s); P.armL.z = lerp(0.3, 0.9, s); P.armL.b = 0.6; P.legL.x = lerp(-1.3 * r, -1.5, s); P.legL.b = 1.5 * r; P.legR.x = lerp(0.3 * r, 1.15, s); P.legR.b = lerp(1.5 * r, 0.6, s); };
    cam(0.25 * ease(u)); return false;
  }
  if (once('palm')) {                          // the hand lands
    ctx.trailEnd(); const p = at(2.4); mfx.blast(p, 14, 0xe6d4ff); mfx.shock(p, 18, 0.4); fx.cracks(p, 1.7); fx.ring(p, 13, 0.35, 0xffffff); fx.debris(p, 16, 1.2); awk.star(V(p.x, g + 1, p.z), 7, 0.26, 0x7a30ff); W.wave(V(p.x, g + 0.6, p.z), UP, 1.5, 12, 0.4, 0xffffff); W.wave(V(p.x, g + 0.8, p.z), UP, 1, 8, 0.45, 0x9a4dff, { wait: 0.05 }); fx.big.dust(p, 8, 2, 14, 3.2);
    ctx.hitstop(0.07); ctx.shake(0.9); ctx.flash(0.2); ctx.say('heavy', 1, 0.75);
  }
  // the crack races away from his hand to where the cliff is about to be
  for (let i = 1; i <= 5; i++) if (t > TW + i * 0.028 && once('run' + i)) { const b = 2.4 + (m.d - 2.4) * i / 5, p = at(b, 0, (i % 2 ? 1 : -1) * 0.7); p.y = ctx.ground(p.x, p.z); fx.cracks(p, 1.1); fx.burst(V(p.x, p.y + 0.4, p.z), 7, 13, i % 2 ? PURPLE : 0xffffff, 13); awk.puff(p.x, p.y + 1, p.z, 0, 6, 0, 1, 3.4, 0.5, 2, 0.8); ctx.shake(0.4); }
  if (t > TR && once('rip')) {
    awk.raiseWall(C, m.yaw, TS - TR, [2.25, 1.5, 1.7]); awk.column(C, 6, 60, 0.5, 0xcaa4ff); awk.dome(V(C.x, g + 1, C.z), 24, 0.5); mfx.shock(C, 34, 0.6); fx.ring(C, 26, 0.5, 0xffffff); fx.cracks(C, 2.2); fx.debris(C, 26, 1.5); fx.big.whirl(C, 26, 0.7); fx.big.craterRocks(C, 14, 12, 15);
    for (let i = -3; i <= 3; i++) { const p = V(C.x + f.z * i * 5, C.y + 1.5, C.z - f.x * i * 5); awk.puff(p.x - f.x * 3, p.y, p.z - f.z * 3, -f.x * 12 + f.z * i * 3, rnd(3, 9), -f.z * 12 - f.x * i * 3, 2.5, rnd(6, 9), 1.1, i % 3 ? 2 : 3, 0.9, 1); }
    for (const d of ctx.others) if (open(d, null) && zone(d, -12, 10) && Math.abs(d.pos.y - C.y) < 14) { m.got.push(d); ctx.hit(d, 16, true, a); fling(a, d, f, 7, 76, 2.8, ctx); fx.big.spark(V(d.pos.x, d.pos.y + H * 0.5, d.pos.z), 7, 0xe6ccff); }
    if (m.got.length) { ctx.hitstop(0.08); ctx.impact(); } ctx.shake(1.6); ctx.flash(0.4);
  }
  if (t > TS && once('break')) {               // he tears his hand up and the whole thing goes
    const c = V(C.x, C.y + 14, C.z); ctx.slam(V(C.x, 0, C.z), 9, 1.2); awk.star(c, 26, 0.36, 0x7a30ff); awk.dome(c, 34, 0.6, 0xe2ccff); awk.wheel(c, 34, 0.5, 0xffffff, 0.14); mfx.shock(C, 46, 0.7); mfx.blast(C, 30, 0xf0e2ff); fx.big.impact(c, 24, 0.5, 0xe6ccff); fx.burst(c, 40, 46, HOT, 6); fx.burst(c, 26, 34, PALE, 10); W.wave(c, f, 4, 26, 0.5, 0xffffff); W.wave(c.clone().addScaledVector(f, 8), f, 3, 20, 0.55, 0x9a4dff, { wait: 0.05 });
    for (const d of ctx.others) { const had = m.got.includes(d); if (had ? d.ko || d.locked : !open(d, null) || !zone(d, -10, 18)) continue; ctx.hit(d, had ? 24 : 16, true, a); fling(a, d, f, 66, 16, 2.6, ctx); d.f.flash(); }
    ctx.shake(2); ctx.hitstop(0.11); ctx.flash(0.6); if (m.got.length) { ctx.impact(); ctx.slowmo(0.35, 0.45); }
  }
  // hand flat on the floor, then ripped up into a fist
  const k = out(seg(t, TS - 0.08, TS + 0.06)), o = 1 - ease(seg(t, TE - 0.28, TE)), sh = Math.sin(t * 88) * 0.025 * (1 - k) * seg(t, TR - 0.1, TR); A.y = ctx.ground(A.x, A.z);
  a.override = (P) => { P.bob = lerp(-1.65, -0.5, k) * o; P.bx = lerp(0.1, -0.12, k) * o; P.torso.x = (lerp(1.1, -0.15, k) + sh) * o; P.torso.y = lerp(0.35, 0.5, k) * o; P.head.x = lerp(-0.75, -0.25, k) * o; P.armR.x = lerp(-1.05, -2.5, k) * o; P.armR.z = lerp(0, -0.3, k) * o; P.armR.b = lerp(0.02, 0.9, k) * o; P.armL.x = lerp(0.8, 0.6, k) * o; P.armL.z = 0.9 * o; P.armL.b = 0.6 * o; P.legL.x = lerp(-1.5, -0.8, k) * o; P.legL.b = 0.9 * o; P.legR.x = lerp(1.15, 0.8, k) * o; P.legR.b = 0.5 * o; };
  if (t < TE - 0.18) cam(ease(seg(t, TW - 0.05, TR + 0.2))); else ctx.cine(null);
  if (t < TE) return false; finish(a, m); return true;
}

// ---------- awakened 2: Hundred Fangs ----------
const TILT = [-0.7, 0.75, -0.2, 1.1, -1.05, 0.35, -0.5, 0.95];
// one slash of the storm: crescent, claw marks and sparks, all at a slant that changes every time
function slash(ctx, p, yaw, n, size, big) {
  const { fx, mfx, awk } = ctx, w = TILT[n % TILT.length], c = [0x7a2dff, 0xb06bff, 0x5a20e0][n % 3];
  mfx.slash(p, yaw, size, w, 0.2, c); awk.claws(p, w, size * 2.2, big ? 0.95 : 0.6, 0.2, 3, big ? 1.3 : 1, c); if (n % 2 === 0) awk.streak(p, V(Math.cos(yaw) * Math.cos(w), Math.sin(w), -Math.sin(yaw) * Math.cos(w)), size * 3, 0.5, 0.16, 0xffffff); fx.burst(p, big ? 7 : 3, big ? 20 : 12, n % 2 ? PURPLE : PALE, 3);
}
// arms trade places with every slash, each one a full swing from over the shoulder to the far hip
const swipe = (n, u, k = 1) => (P) => {
  const L = n % 2, J = L ? P.armL : P.armR, K = L ? P.armR : P.armL, z = L ? 1 : -1, q = out(c01(u * 1.5)), low = n % 4 > 1;
  P.torso.y = lerp(0.85, -0.85, q) * z * k; P.torso.x = 0.35 + 0.15 * q; P.torso.z = 0.12 * z; P.head.y = -P.torso.y * 0.7; P.head.x = -0.2; J.x = low ? lerp(0.3, -2.1, q) : lerp(-2.7, -0.55, q); J.z = lerp(1.15, -0.55, q) * z; J.b = 0.08; J.pz = 0.35 * q; K.x = lerp(-0.6, 0.75, q); K.z = -lerp(0.2, 1, q) * z; K.b = 0.5;
};
export function stepClaws(m, a, dt, ctx, once) {
  if (m.T) return stepFangs(m, a, dt, ctx, once);
  const { fx, mfx, awk } = ctx, t = m.t, A = a.pos, T0 = 0.14, TR = 3, TE = TR + 0.4, SPEED = 33, iv = 0.1; m.glide = true;
  if (t < T0) { const u = ease(t / T0); if (once('charge')) { fx.big.dust(A, 6, 2, 12, 3); fx.ring(A, 9, 0.3, PALE); fx.glow(a.f.hand.L, TR, 2.2); fx.glow(a.f.hand.R, TR, 2.2); awk.wheel(V(A.x, A.y + 3, A.z), 9, 0.3, 0xb48cff, 0.2); } a.override = (P) => { P.bob = -0.8 * u; P.torso.x = 0.5 * u; P.armL.x = P.armR.x = 0.6 * u; P.armL.z = 1.1 * u; P.armR.z = -1.1 * u; P.legL.x = -0.8 * u; P.legR.x = 0.7 * u; }; return false; }
  if (t < TR) {
    const f = m.f;
    if (m.at) { const k = 1 - Math.exp(-dt * 14); A.x += (m.at.x - A.x) * k; A.z += (m.at.z - A.z) * k; a.yaw = turn(a.yaw, m.at.yaw, dt * 14); }
    else {                                     // your keys steer it. Hands off and it heads for whoever is in front
      const s = ctx.steer ? ctx.steer() : null, T = m.aim, go = T && !T.ko && !T.locked ? Math.atan2(T.pos.x - A.x, T.pos.z - A.z) : null;
      if (s !== null) a.yaw = turn(a.yaw, s, dt * 8); else if (go !== null && Math.cos(go - a.yaw) > 0) a.yaw = turn(a.yaw, go, dt * 5);
      const v = SPEED * out(seg(t, T0, T0 + 0.2)); a.vel.set(Math.sin(a.yaw) * v, 0, Math.cos(a.yaw) * v); A.x += a.vel.x * dt; A.z += a.vel.z * dt; ctx.collide(A);
    }
    f.set(Math.sin(a.yaw), 0, Math.cos(a.yaw)); m.yaw = a.yaw; A.y = ctx.ground(A.x, A.z); m.c = (m.c || 0) + dt * 15;
    const n = Math.floor((t - T0) / iv), u = ((t - T0) / iv) % 1;
    if (n !== m.n) {
      m.n = n; const s = n % 2 ? 1 : -1, p = V(A.x + f.x * 3 + f.z * s * 1.1, A.y + 2.7 + (n % 3) * 0.5, A.z + f.z * 3 - f.x * s * 1.1); slash(ctx, p, a.yaw, n, 6.2, false);
      if (n % 2) { const w = a.yaw + s * 1.9; mfx.slash(V(A.x, A.y + 2.6, A.z), w, 5, TILT[(n + 3) % 8], 0.18, 0x8a4dff); } if (n % 3 === 0) { mfx.spin.ghost(a.f, 0.28, 0x7a35ff, 0.6); mfx.spin.wave(V(A.x, A.y + 0.5, A.z), UP, 2, 7.5, 0.3, n % 2 ? 0xffffff : 0x9a4dff); } if (n % 4 === 0) { fx.cracks(p, 0.7); fx.big.dust(A, 3, 1.4, 9, 2.6); }
      ctx.say('swingBig', 0.5, 1.15 + (n % 4) * 0.1); ctx.shake(0.16);
    }
    const st = Math.sin(m.c), ct = Math.cos(m.c), sw = swipe(n, u, 0.85); a.override = (P) => { sw(P); P.bob = -0.45 + Math.abs(ct) * 0.2; P.legL.x = -0.1 - st * 1.05; P.legR.x = -0.1 + st * 1.05; P.legL.b = 0.25 + 0.95 * Math.max(0, ct); P.legR.b = 0.25 + 0.95 * Math.max(0, -ct); };
    if (!m.at && t > T0 + 0.06) { const T = ctx.find(6.6); if (T) { a.vel.set(0, 0, 0); m.next = T; return true; } }
    return false;                              // the camera stays yours while you walk
  }
  // nobody: one last cross slash and he stops
  const f = m.f, u = seg(t, TR, TE), o = 1 - ease(seg(u, 0.45, 1)); a.vel.set(0, 0, 0); if (once('g')) { slash(ctx, V(A.x + f.x * 3.5, A.y + 3, A.z + f.z * 3.5), a.yaw, 0, 8, true); slash(ctx, V(A.x + f.x * 3.5, A.y + 3, A.z + f.z * 3.5), a.yaw, 1, 8, true); }
  a.override = (P) => { P.bob = -0.7 * o; P.torso.x = 0.45 * o; P.head.x = -0.2 * o; P.armL.x = P.armR.x = 0.5 * o; P.armL.z = 0.9 * o; P.armR.z = -0.9 * o; P.legL.x = -0.9 * o; P.legR.x = 0.8 * o; P.legL.b = 0.5 * o; };
  if (t < TE) return false; finish(a, m); return true;
}
// he has reached someone: the whole storm goes into them, then he takes them over in a sideflip and drops them
function stepFangs(m, a, dt, ctx, once) {
  const { fx, mfx, awk, H } = ctx, t = m.t, A = a.pos, T = m.T, f = m.f, N = 12, iv = 0.105, T0 = 0.07, TS = T0 + N * iv, TU = TS + 0.2, TF = TU + 0.64, TE = TF + 0.62, W = mfx.spin;
  if (!m.X) { m.X = m.p0.clone(); m.Y = inside(m.p0.clone().addScaledVector(f, 15), ctx); m.gx = ctx.ground(m.X.x, m.X.z); ctx.trail(a, 'armR', 2.2); ctx.trail2(a, 'armL', 2.2); }
  const s = V(f.z * m.side, 0, -f.x * m.side);                   // the way the flip goes: across the screen
  if (t < TS) {                                // driven back step by step, a slash landing every step
    const n = Math.max(0, Math.min(N - 1, Math.floor((t - T0) / iv))), u = c01((t - T0) / iv - n), k = c01((n + out(u)) / N), x = lerp(m.X.x, m.Y.x, k), z = lerp(m.X.z, m.Y.z, k), g = ctx.ground(x, z), last = n === N - 1;
    if (t > T0 && n !== m.n) {
      m.n = n; const p = V(x - f.x * 0.7, g + H * 0.56, z - f.z * 0.7); slash(ctx, p, m.yaw, n, last ? 10 : 7.4, true); fx.big.spark(p, last ? 5 : 2.4, 0xc9a2ff); ctx.hit(T, 2, false, a); if (last) T.f.flash(); if (n % 3 === 0) { W.wave(p, f, 1, 6, 0.3, n % 2 ? 0xffffff : 0xa35cff); W.ghost(a.f, 0.28, 0x7a35ff, 0.7); } if (n % 4 === 2) fx.cracks(V(x, g, z), 0.9);
      ctx.say('hit', 0.9, 0.95 + n * 0.035); ctx.say('swingBig', 0.45, 1.3); ctx.shake(last ? 0.7 : 0.3); ctx.hitstop(last ? 0.09 : 0.028);
    }
    const st = n + u, d = 3.1 - 0.5 * Math.sin(Math.PI * u); A.set(x - f.x * d, 0, z - f.z * d); A.y = ctx.ground(A.x, A.z); a.yaw = m.yaw; T.pos.set(x, g + 0.25 * Math.sin(Math.PI * u), z); T.yaw = m.yaw + Math.PI; T.override = rocked(n, 1.15);
    const sw = swipe(n, u); a.override = (P) => { sw(P); P.bob = -0.65; const q = Math.sin(st * Math.PI * 0.5); P.legL.x = -0.95 * q; P.legR.x = 0.95 * q; P.legL.b = 0.35; P.legR.b = 0.35; };
    ctx.cine({ ...look(V(x, 0, z), g + 3, behind(m) + lerp(1.05, 0.7, k) * m.side, 0.12, lerp(12.5, 11, k), 62), k: 10 }); return false;
  }
  if (!m.G) { m.G = V(m.Y.x, ctx.ground(m.Y.x, m.Y.z), m.Y.z); }
  const G = m.G, g = G.y, L = inside(G.clone().addScaledVector(s, 8.5), ctx);
  if (t < TU) {                                // both claws up through them: they come off the floor
    const u = seg(t, TS, TU), k = out(u); if (once('scoop')) { const p = V(G.x, g + 3, G.z); ctx.hit(T, 4, false, a); awk.star(p, 8, 0.3, 0x7a30ff); awk.claws(p, 1.35, 20, 1.1, 0.26, 5, 1.2, 0x9a4dff); W.wave(p, UP, 1, 7, 0.35, 0xffffff); fx.burst(p, 18, 24, HOT, 14); fx.big.dust(G, 6, 2, 10, 3); ctx.say('heavy', 1, 1.15); ctx.shake(0.7); ctx.hitstop(0.07); }
    A.set(G.x - f.x * 2.4, g, G.z - f.z * 2.4); a.yaw = m.yaw; T.pos.set(G.x, g + 3.6 * k, G.z); T.spinX = -0.5 * k; T.override = limp;
    a.override = (P) => { P.bob = lerp(-1.2, 0, k); P.torso.x = lerp(0.6, -0.3, k); P.head.x = -0.3; P.armL.x = P.armR.x = lerp(0.3, -2.8, k); P.armL.z = -0.1; P.armR.z = 0.1; P.armL.pz = P.armR.pz = 0.4; P.legL.x = lerp(-1.2, -0.2, k); P.legL.b = lerp(1, 0.1, k); P.legR.x = lerp(0.8, 0.2, k); };
    ctx.cine({ ...look(G, g + 4, behind(m) + 0.35 * m.side, 0.1, 14, 64), k: 9 }); return false;
  }
  if (t < TF) {                                // one clean sideflip, holding on to them the whole way round
    if (once('flip')) { ctx.say('rise', 1, 0.95); awk.wheel(V(), 9.5, TF - TU, 0x9a3dff, 0.5, -m.side, a.f.spin); awk.wheel(V(), 6, TF - TU, 0xffffff, 0.16, -m.side, a.f.spin); fx.big.dust(A, 6, 2, 10, 3); fx.ring(A, 8, 0.3, 0xffffff); ctx.trailEnd(); ctx.trail(a, 'legR', 2.4); ctx.trail2(a, 'legL', 2); }
    const u = seg(t, TU, TF), q = u * u * 0.45 + u * 0.55, h = 9.5 * Math.sin(Math.PI * Math.min(1, u * 0.98)) ** 0.85, w = TAU * ease(c01(q * 1.02)), th = w + 1.35 * ease(u); if (u > 0.62 && once('down')) ctx.say('dash', 1, 0.75);
    A.set(lerp(G.x - f.x * 2.4, L.x - f.x * 1.2, q), g + h, lerp(G.z - f.z * 2.4, L.z - f.z * 1.2, q)); a.yaw = m.yaw; a.spinZ = w * m.side;                                  // rolls over toward the side he is moving to
    const mid = A.y + H / 2, R = 3.5 * ease(c01(u * 5)), tx = A.x + s.x * Math.sin(th) * R + f.x * 1.3, tz = A.z + s.z * Math.sin(th) * R + f.z * 1.3; T.spinX = 0; T.spinZ = -th * m.side; T.yaw = m.yaw + Math.PI; T.pos.set(tx, Math.max(g, mid + Math.cos(th) * R - H / 2), tz); T.override = limp;
    a.override = (P) => { P.torso.x = 0.15; P.armL.x = P.armR.x = -2.7; P.armL.z = -0.15; P.armR.z = 0.15; P.armL.b = P.armR.b = 0.15; P.legL.z = 0.75; P.legR.z = -0.75; P.legL.x = -0.2; P.legR.x = 0.15; P.legL.b = P.legR.b = 0.2; P.head.x = -0.2; };
    if (tick(m, 'gt', t, 0.05)) { W.ghost(a.f, 0.3, m.gt % 2 ? 0x7a35ff : 0xb06bff, 0.65); awk.streak(V(A.x, mid, A.z), V(s.x * Math.cos(th), -Math.sin(th), s.z * Math.cos(th)), 12, 0.5, 0.2, 0x9a4dff); }
    ctx.cine({ ...look(V(lerp(G.x, L.x, q), 0, lerp(G.z, L.z, q)), g + 3.6 + h * 0.45, behind(m) + 0.15 * m.side, 0.07, 16, 66), k: 10 }); return false;
  }
  if (once('impact')) {
    ctx.trailEnd(); a.spinZ = T.spinZ = 0; const p = m.I = inside(L.clone().addScaledVector(s, 1.6), ctx); ctx.hit(T, 18, true, a); crater(p, p.y, 1.3, ctx, true); awk.plates(p, 7, 1.1, 4); awk.fan(p, 24, 0.36, 0xf0dcff); awk.column(p, 4, 46, 0.45, 0xb46cff); awk.billow(p, 12, 6, 16, 7, 1.4, 3, 4, 0.85); awk.billow(p, 7, 3, 8, 6, 0.9, 0, 5, 0.7); awk.claws(V(p.x, p.y + 2.5, p.z), 0.75, 26, 1.1, 0.3, 4, 1.8); awk.claws(V(p.x, p.y + 2.5, p.z), -0.75, 26, 1.1, 0.3, 4, 1.8, 0xc58aff); W.wave(V(p.x, p.y + 1, p.z), UP, 3, 18, 0.5, 0xffffff); W.wave(V(p.x, p.y + 1.4, p.z), UP, 2, 13, 0.55, 0x9a4dff, { wait: 0.06 });
    splash(a, p, 14, 10, T, ctx); ctx.flash(0.6); ctx.slowmo(0.3, 0.4);
  }
  const I = m.I, o = 1 - ease(seg(t, TE - 0.3, TE)); A.x = L.x - f.x * 1.2 - s.x * 2.2; A.z = L.z - f.z * 1.2 - s.z * 2.2; A.y = ctx.ground(A.x, A.z); a.yaw = m.yaw; T.lie = 1; T.spinX = 0; T.pos.copy(I); T.override = limp;
  a.override = (P) => { P.bob = -1.45 * o; P.torso.x = 0.7 * o; P.torso.y = -0.35 * m.side * o; P.head.x = -0.5 * o; const J = m.side > 0 ? P.armL : P.armR, K = m.side > 0 ? P.armR : P.armL, z = m.side > 0 ? 1 : -1; J.x = -0.5 * o; J.z = 0.75 * z * o; K.x = 0.8 * o; K.z = -1 * z * o; K.b = 0.4 * o; P.legL.x = -1.35 * o; P.legL.b = 0.9 * o; P.legR.x = 0.9 * o; P.legR.b = 0.8 * o; P.legL.z = 0.2 * o; P.legR.z = -0.2 * o; };
  if (t < TE - 0.2) ctx.cine({ ...look(I, I.y + 3, behind(m) + 0.15 * m.side, 0.2, 17, 66), k: 10 }); else ctx.cine(null);
  if (t < TE) return false; floor(a, T, ctx); finish(a, m); return true;
}

// ---------- awakened 3: Dragon Maw ----------
// [when, along, how far T is pushed, limb, camera: ang around, height, distance]
const BEATS = [[0.16, 3, 'armR'], [0.38, -0.9, 'armL'], [0.56, 1.2, 'armR'], [0.8, -1.5, 'legR']];
const gut = (P) => { P.bob = -0.3; P.bx = 0.1; P.torso.x = 0.95; P.head.x = 0.4; P.armL.x = P.armR.x = -1; P.armL.b = P.armR.b = 0.4; P.legL.x = 0.25; P.legR.x = -0.1; };
// the four hits that start it: straight to the body, hook, hook the other way, then a spinning kick
function beat(i, u) {
  const k = out(c01(u * 2.4)), w = ease(c01(u * 1.6));
  return (P) => {
    P.bob = -0.7; P.legL.x = -1; P.legL.b = 0.7; P.legR.x = 0.95; P.legR.b = 0.2; P.head.x = -0.15;
    if (i === 0) { P.torso.y = lerp(-0.9, 0.75, k); P.torso.x = 0.45; P.armR.x = -1.5; P.armR.b = lerp(1.9, 0.03, k); P.armR.pz = 0.8 * k; P.armL.x = 0.7; P.armL.b = 1.1; P.armL.z = 0.35; }
    else if (i === 1) { P.torso.y = lerp(0.95, -0.95, k); P.torso.x = 0.2; P.torso.z = -0.15; P.armL.x = -1.55; P.armL.z = lerp(1.5, -0.6, k); P.armL.b = 0.7; P.armL.pz = 0.4; P.armR.x = 0.6; P.armR.b = 1.2; P.armR.z = -0.4; P.legL.x = 0.7; P.legR.x = -0.9; P.legR.b = 0.7; }
    else if (i === 2) { P.torso.y = lerp(-1.05, 1, k); P.torso.x = lerp(0.5, -0.1, k); P.armR.x = lerp(0.2, -2.3, k); P.armR.z = lerp(-0.9, 0.25, k); P.armR.b = 0.75; P.armR.pz = 0.4; P.armL.x = 0.7; P.armL.b = 1; P.armL.z = 0.5; }
    else { P.bob = -0.2; P.bz = -0.3 * k; P.torso.x = lerp(0.3, -0.35, w); P.legR.x = lerp(0.9, -2.1, k); P.legR.b = lerp(1.6, 0.02, k); P.legL.x = 0.1; P.legL.b = 0.25; P.armL.x = 0.5; P.armR.x = 0.6; P.armL.z = 1.1; P.armR.z = -0.9; P.armL.b = P.armR.b = 0.4; }
  };
}
export function stepMaw(m, a, dt, ctx, once) {
  const t = m.t, { fx, mfx, awk, H } = ctx, A = a.pos, T = m.T, f = m.f, D = awk.dragon, W = mfx.spin; if (!T) return miss(m, a, ctx, once);
  const TK = BEATS[3][0], T5 = 1.12, TL = 2.2, TB = 2.52, TX = 3.36, TE = 4.35, S = 3.1;
  if (!m.X) { m.X = m.p0.clone(); m.gx = ctx.ground(m.X.x, m.X.z); m.F = inside(m.X.clone().addScaledVector(f, 23), ctx); m.F.y = m.gx + 12.5; m.E = inside(m.X.clone().addScaledVector(f, 74), ctx); m.E.y += 7; }
  const X = m.X, g = m.gx, at = around(V(X.x, g, X.z), f), sd = m.side;
  // ---- the beating: four hits, each from its own angle ----
  if (t < T5) {
    let i = 0; while (i < 3 && t >= BEATS[i + 1][0] - 0.1) i++; const th = BEATS[i][0], u = c01((t - th + 0.1) / 0.3), landed = t >= th, push = [0, 1.6, 3.4, 5.4][i], b0 = [-3.2, -1.9, 0.1, 1.9][i], b1 = [-2.9, -1.3, 0.6, 2.6][i];
    if (once('charge')) { fx.glow(a.f.hand.R, 0.5, 3); fx.big.dust(A, 6, 2, 13, 3); fx.ring(A, 8, 0.3, PALE); W.ghost(a.f, 0.3, 0x7a35ff, 0.8); ctx.say('dash', 1, 1); }
    if (i !== m.b) { m.b = i; ctx.trailEnd(); ctx.trail(a, BEATS[i][2], 2); ctx.say('swingBig', 0.6, 1 + i * 0.1); m.from = A.clone(); m.yw = a.yaw; }
    if (landed && once('hit' + i)) {
      const p = at(push - 0.9, i === 3 ? 3.6 : 2.6 + i * 0.5), big = i === 3; ctx.hit(T, big ? 7 : 5, big, a); W.ghost(a.f, 0.35, 0x8a45ff, 0.8, f.clone().multiplyScalar(-6)); fx.big.spark(p, big ? 5 : 3.2, 0xd9b8ff); awk.star(p, big ? 8 : 4.6, big ? 0.26 : 0.17, 0x7a30ff); W.wave(p, big ? V(f.x * 0.5, 1, f.z * 0.5) : f, 1, big ? 12 : 7, 0.36, 0xffffff); W.wave(p.clone().addScaledVector(f, 1.6), big ? UP : f, 0.8, big ? 9 : 5, 0.4, 0x9a4dff, { wait: 0.04 }); mfx.slash(p, m.yaw, big ? 8 : 5, [0.1, 0.05, 0.7, 1.4][i] * sd, 0.24, 0x8a3dff); fx.burst(p, big ? 26 : 12, big ? 30 : 20, i % 2 ? PALE : PURPLE, 5);
      if (big) { fx.big.impact(p, 6, 0.3, 0xb07aff); mfx.blast(at(push), 13); fx.cracks(at(push), 1.4); fx.debris(at(push), 14, 1); ctx.impact(); } ctx.hitstop(big ? 0.14 : 0.085); ctx.shake(big ? 1.1 : 0.55); ctx.flash(big ? 0.15 : 0); ctx.say(big ? 'heavy' : 'hit', 1, big ? 0.85 : 0.85 + i * 0.1);
    }
    const k = out(c01((t - (th - 0.14)) / 0.14)), q = at(lerp(b0, b1, u)); A.x = lerp(m.from.x, q.x, k); A.z = lerp(m.from.z, q.z, k); A.y = ctx.ground(A.x, A.z) + (i === 3 ? 1.2 * Math.sin(Math.PI * u) : 0); a.yaw = i === 3 ? m.yaw - TAU * (1 - ease(c01(u * 2.2))) : m.yaw; a.override = beat(i, u);
    const r = landed ? out(c01((t - th) / 0.2)) : 0, pb = lerp(i ? [0, 0, 1.6, 3.4][i] : 0, push, r);
    if (i < 3 || !landed) { T.pos.copy(at(pb)); T.pos.y = ctx.ground(T.pos.x, T.pos.z) + (i === 0 ? 0.7 * Math.sin(Math.PI * r) : 0); T.yaw = m.yaw + Math.PI + [0, 0.7, -0.6, 0][i] * r * sd; T.override = !landed && !i ? rocked(0, 0.2) : i === 0 ? gut : rocked(i, 1.3); }
    else { const v = out(seg(t, TK, T5 + 0.1)), p = at(push); T.pos.set(lerp(p.x, m.F.x, v), lerp(g, m.F.y, v), lerp(p.z, m.F.z, v)); T.spinX = -TAU * 1.2 * v; T.yaw = m.yaw + Math.PI; T.override = limp; }
    if (i === 0) film(ctx, m, 'b0', at(0.5, 2.6, 8.5 * sd), at(-0.8, 2.9), 52, 14, 0.06 * sd); else if (i === 1) film(ctx, m, 'b1', at(6.6, 2, -4.6 * sd), at(0, 3), 54, 14, -0.08 * sd);
    else if (i === 2) film(ctx, m, 'b2', at(-2.2, 4.6, 8 * sd), at(2, 2.9), 54, 14, 0.07 * sd); else film(ctx, m, 'b3', at(-1.5, 2.4, 11 * sd), at(lerp(3.5, 7, seg(t, TK, T5)), lerp(3, 7, seg(t, TK, T5))), 62, 12);
    return false;
  }
  // ---- them: hanging in the air until it gets there ----
  if (t < TB) { const u = t - T5; T.pos.set(m.F.x, m.F.y + 0.5 * Math.sin(u * 3), m.F.z); T.spinX = -TAU * 1.2 - u * 1.5; T.lie = 0; T.override = limp; }
  // ---- the dragon: up out of the floor behind him, over his head, gone with them ----
  if (t < TX + 0.3) {
    if (once('rise')) { const tail = []; for (let i = 0; i < 110; i++) tail.push(at(-13 + Math.sin(i * 0.12) * 1.5, -9 - i * 0.95, Math.sin(i * 0.1) * 4 * sd)); D.start(tail); const p = at(-13); p.y = ctx.ground(p.x, p.z); ctx.trailEnd(); ctx.hud(false); mfx.shock(p, 30, 0.6, 0xe2ccff); mfx.blast(p, 20, 0xe6d4ff); awk.column(p, 4, 50, 0.35, 0x9a5cff); awk.plates(p, 8, 0.9, 4); fx.debris(p, 24, 1.4); fx.cracks(p, 2); fx.big.craterRocks(p, 12, 7, 11); awk.billow(p, 7, 7, 14, 4, 0.8, 0, 2, 0.8); fx.glow(a.f.spin, 1.4, 5); mfx.coil(a.f.spin, 1.1, 1.2); ctx.shake(1.2); ctx.say('slam', 1, 0.8); ctx.say('rise', 1, 0.6); splash(a, p, 12, 6, T, ctx); }
    let p, d, jaw = 0.1, hot = 0.25, al = 1, s = S;
    if (t < TL) {
      const u = ease(seg(t, T5, T5 + 0.62)), r = seg(t, T5 + 0.55, TL - 0.1), w = (1 - u) * 2.6, back = ease(seg(t, TL - 0.2, TL)); p = at(-13 + 7 * u - 4.5 * back + Math.cos(w) * 3 * (1 - u), lerp(-9, 12.5, u) + 1.2 * back + 0.35 * Math.sin(t * 5), (Math.sin(w) * 8 * (1 - u)) * sd); d = V(f.x * lerp(0.15, 1, u), lerp(1, -0.28, u), f.z * lerp(0.15, 1, u)).normalize(); jaw = 0.1 + 0.95 * Math.sin(Math.PI * c01(r)) ** 0.6 + (r > 0.1 && r < 0.9 ? 0.04 * Math.sin(t * 60) : 0); hot = 0.2 + 0.4 * r;
      if (r > 0.08 && once('roar')) { ctx.say('roar', 1, 0.75); ctx.shake(1.1); ctx.flash(0.2); awk.wheel(at(-2, 11), 22, 0.6, 0xf0e2ff, 0.1); awk.dome(at(-2, 11), 24, 0.6, 0xd9b8ff); fx.big.dust(A, 10, 4, 24, 5); } if (r > 0.1 && r < 0.9) ctx.shake(0.4);
    } else {
      const M = m.M = m.M || at(-10.5, 13.7), bite = m.F.clone().addScaledVector(f, -1.5 * S); bite.y += 1; const z = seg(t, TX - 0.14, TX);
      if (t < TB) { const u = seg(t, TL, TB) ** 1.7; p = M.clone().lerp(bite, u); p.y += 2 * Math.sin(Math.PI * u); d = bite.clone().sub(M).normalize(); jaw = 1.15 * out(c01(seg(t, TL, TB) * 2.2)) * (1 - seg(t, TB - 0.05, TB) ** 2); hot = 0.6; }
      else if (t < TX) { const u = seg(t, TB, TX), q = u * 0.35 + 0.65 * u * u, w = t * 17; p = bite.clone().lerp(V(m.E.x, m.E.y, m.E.z), q); p.y += 5 * Math.sin(Math.PI * q) * (1 - q * 0.6) + Math.sin(w) * 0.7; p.x += f.z * Math.sin(w * 0.7) * 1.1; p.z -= f.x * Math.sin(w * 0.7) * 1.1; d = V(f.x + f.z * 0.25 * Math.sin(w), -0.06 + 0.14 * Math.cos(w), f.z - f.x * 0.25 * Math.sin(w)).normalize(); jaw = 0.3 + 0.08 * Math.sin(t * 34) + 0.7 * z; hot = 0.5 + 2 * z; m.last = p.clone(); m.ld = d.clone(); }
      else { p = m.last; d = m.ld; jaw = 0.95; hot = 3; al = 1 - seg(t, TX, TX + 0.28); s = S * (1 + 0.12 * seg(t, TX, TX + 0.28)); }
    }
    D.set(p, d, s, jaw, 1, al, hot);
    if (t >= TB && t < TX) { T.pos.copy(p).addScaledVector(d, 2.15 * S); T.pos.y -= H / 2 + 0.9; T.lie = 0; T.spinX = 1.45 + 0.2 * Math.sin(t * 30); T.yaw = m.yaw + Math.PI / 2; T.override = limp; }
  }
  if (t > TL && once('go')) { ctx.say('dash', 1, 0.55); awk.tunnel(at(-4, 12), m.yaw, 40, 7, 0.5); fx.big.dust(at(-4), 8, 4, 18, 5); ctx.shake(0.7); W.wave(at(-2, 12), f, 3, 13, 0.4, 0xffffff); }
  if (t > TB && once('bite')) {                // the jaws shut on them
    const p = m.F.clone(); p.y += 2.5; ctx.hit(T, 18, true, a); awk.star(p, 15, 0.22, 0x7a30ff); awk.dome(p, 18, 0.45, 0xe6d4ff); W.wave(p, f, 2, 18, 0.45, 0xffffff); W.wave(p, f, 2, 13, 0.5, 0x9a4dff, { wait: 0.05 }); fx.big.impact(p, 8, 0.3, 0xb07aff); fx.burst(p, 40, 36, HOT, 4); ctx.impact(); ctx.hitstop(0.17); ctx.shake(1.6); ctx.flash(0.45); ctx.say('heavy', 1, 0.65); ctx.say('slam', 0.9, 1.3);
  }
  if (t > TB && t < TX && tick(m, 'gt', t, 0.07)) {          // skimming the square with them in its teeth
    const q = m.last || m.F, y = ctx.ground(q.x, q.z); W.wave(V(q.x, q.y, q.z), f, 2.5, 11, 0.4, m.gt % 2 ? 0xffffff : 0x9a4dff); fx.big.dust(V(q.x, y, q.z), 4, 3, 12, 4); for (const k of [-1, 1]) awk.puff(q.x + f.z * k * 4, y + 1, q.z - f.x * k * 4, f.z * k * 14, rnd(2, 6), -f.x * k * 14, 1.5, rnd(4, 6), 0.8, 2, 0.8, 1); if (m.gt % 3 === 0) { fx.debris(V(q.x, y, q.z), 8, 1); fx.cracks(V(q.x, y, q.z), 1.2); } ctx.shake(0.45);
  }
  if (t > TX - 0.14 && once('burn')) ctx.say('charge', 1, 1.2);
  if (t > TX && once('impact')) {              // and everything in its mouth goes off at once
    const p = m.last.clone().addScaledVector(m.ld, 1.8 * S), B = V(p.x, ctx.ground(p.x, p.z), p.z), far = (b, y = 0) => V(p.x + f.x * b, p.y + y, p.z + f.z * b); ctx.hit(T, 26, true, a); T.pos.copy(far(3, -H / 2)); fling(a, T, f, 140, 30, 3.2, ctx); T.f.flash();
    awk.tunnel(far(-3), m.yaw, 95, 9, 0.9, 0xa65cff); awk.star(p, 30, 0.45, 0x7a30ff); awk.dome(p, 34, 0.75, 0xd9b8ff); awk.wheel(p, 34, 0.7, 0xb48cff, 0.16); awk.wheel(far(16, 2), 18, 0.8, 0xffffff, 0.12); awk.fan(B, 26, 0.45); awk.column(B, 6, 60, 0.6, 0xb48cff); for (let i = 0; i < 5; i++) W.wave(far(i * 10, i), f, 3, 18 - i * 2, 0.5 + i * 0.05, i % 2 ? 0x9a4dff : 0xffffff, { wait: i * 0.035 });
    crater(B, B.y, 1.5, ctx, true); ctx.slam(B, 8, 1.2); awk.rocks(B, 18, 34, 1.2); awk.billow(B, 12, 8, 24, 7, 1.3, 0, 4, 0.85); fx.burst(p, 50, 50, HOT, 6); fx.burst(p, 30, 38, PALE, 8); mfx.shock(B, 46, 0.7); splash(a, B, 20, 16, T, ctx);
    ctx.flash(1); ctx.shake(2.2); ctx.hitstop(0.15); ctx.impact(); ctx.slowmo(0.45, 0.4); ctx.say('slam', 1, 0.6); ctx.say('heavy', 1, 0.55); ctx.say('roar', 0.8, 1.15);
  }
  // ---- him: gathers it up low, throws both hands open like jaws, snaps them shut ----
  const c = ease(seg(t, T5, T5 + 0.3)), op = out(seg(t, TL - 0.22, TL)), sn = seg(t, TB - 0.05, TB) ** 2, o = 1 - ease(seg(t, TE - 0.4, TE)), j = Math.sin(t * 80) * 0.02 * (1 - sn), q = at(2.6 - 2.6 * c); A.set(q.x, 0, q.z); A.y = ctx.ground(A.x, A.z); a.yaw = m.yaw; a.spinX = 0;
  a.override = (P) => {
    P.bob = lerp(-1.15 * c, -0.95, op) * o; P.torso.x = lerp(0.65 * c, 0.3, op) * o + j; P.torso.y = lerp(-0.6 * c, 0, op) * sd * o; P.head.x = lerp(-0.1, -0.4, op) * o; P.head.y = lerp(0.5 * c, 0, op) * sd * o; P.legL.x = -1.05 * c * o; P.legL.b = 0.85 * c * o; P.legR.x = 0.95 * c * o; P.legR.b = 0.3 * o; P.legL.z = 0.15 * o; P.legR.z = -0.15 * o;
    P.armR.x = lerp(lerp(0.6 * c, -2.25, op), -1.5, sn) * o; P.armL.x = lerp(lerp(0.5 * c, -0.65, op), -1.35, sn) * o; P.armR.pz = P.armL.pz = 0.5 * op * o; P.armR.z = lerp(-0.5 * c, 0.2, op) * o; P.armL.z = lerp(0.5 * c, -0.2, op) * o; P.armL.b = P.armR.b = lerp(1.3 * c, 0.2, op) * o;
  };
  if (t < TL && Math.random() < dt * (awk.low ? 12 : 30)) { const w = Math.random() * TAU, r = rnd(2, 5); awk.puff(A.x + Math.cos(w) * r, g + rnd(0, 2), A.z + Math.sin(w) * r, -Math.cos(w) * 4, rnd(5, 12), -Math.sin(w) * 4, 0.6, rnd(1.8, 3), 0.6, Math.random() < 0.35 ? 1 : 0, 0.8, 3); }
  // ---- camera: low in front of him as it rises, in the air with them as it comes, alongside as it flies, then wide ----
  if (t < TL) { const u = ease(seg(t, T5, TL)); film(ctx, m, 'rise', at(lerp(13, 17, u), lerp(3.4, 4.2, u), 5.5 * sd), at(-3, lerp(4.4, 8.2, u)), 62, 12, 0.03 * sd); }
  else if (t < TB + 0.02) film(ctx, m, 'bite', V(m.F.x + f.x * 12 + f.z * 7 * sd, m.F.y + 1.5, m.F.z + f.z * 12 - f.x * 7 * sd), V(m.F.x - f.x * 4, m.F.y + 2.6, m.F.z - f.z * 4), 64, 30, -0.07 * sd);
  else if (t < TX) { const p = m.last || m.F; film(ctx, m, 'carry', V(p.x + f.x * 13 + f.z * 17 * sd, Math.max(p.y + 1, ctx.ground(p.x, p.z) + 3), p.z + f.z * 13 - f.x * 17 * sd), V(p.x + f.x * 2, p.y + 0.5, p.z + f.z * 2), 64, 40, 0.06 * sd); }
  else if (t < TX + 0.62) { const p = m.last; film(ctx, m, 'blow', V(p.x - f.x * 20 + f.z * 21 * sd, p.y + 5, p.z - f.z * 20 - f.x * 21 * sd), V(p.x + f.x * 14, p.y + 1, p.z + f.z * 14), 76, 12); }
  else if (t < TE - 0.2) { ctx.cine({ ...look(A, A.y + 4, behind(m) + 0.35 * sd, 0.1, 13, 70), cut: cutId(m, 'out') }); } else ctx.cine(null);
  if (t > TX + 0.62 && once('hud')) ctx.hud(true);
  if (t < TE) return false; finish(a, m); return true;
}

// ---------- the awakening ----------
// He powers up where he stands until the ground can't take it, and blasts straight up into the sky. Up there a
// purple portal tears open and the dragon comes roaring out of it. His power runs out and he falls; the dragon
// loops round under him and catches him on its head. Riding it, he soaks up its power, then sends it into a dive.
// It hits the square like a meteor, he is thrown off, skids to a stop on one hand, gets up, and it all comes out.
const bez3 = (A0, A1, A2, A3, k) => { const q = 1 - k; return A0.clone().multiplyScalar(q ** 3).addScaledVector(A1, 3 * q * q * k).addScaledVector(A2, 3 * q * k * k).addScaledVector(A3, k ** 3); };
const bez = (P, k) => { const q = 1 - k; return P[0] * q ** 3 + 3 * P[1] * q * q * k + 3 * P[2] * q * k * k + P[3] * k ** 3; };
// poses as flat lists, so they can be blended
const KEYS = ['bob', 'bx', 'bz', 'torso.x', 'torso.y', 'head.x', 'armL.x', 'armL.z', 'armL.b', 'armR.x', 'armR.z', 'armR.b', 'legL.x', 'legL.z', 'legL.b', 'legR.x', 'legR.z', 'legR.b'];
const PZ = (o) => KEYS.map((k) => o[k] || 0);
const POSE = {
  charge: PZ({ bob: -1.05, 'torso.x': -0.22, 'head.x': -0.5, 'armL.x': 0.3, 'armL.z': 0.62, 'armL.b': 1.35, 'armR.x': 0.3, 'armR.z': -0.62, 'armR.b': 1.35, 'legL.x': -0.35, 'legL.z': 0.5, 'legL.b': 1, 'legR.x': 0.3, 'legR.z': -0.5, 'legR.b': 1 }),
  fly: PZ({ 'torso.x': -0.08, 'head.x': -0.45, 'armL.x': 0.25, 'armL.z': 0.12, 'armL.b': 0.15, 'armR.x': -3, 'armR.z': -0.05, 'armR.b': 0.05, 'legL.x': 0.05, 'legL.b': 0.25, 'legR.x': 0.3, 'legR.b': 0.75 }),
  hover: PZ({ 'torso.x': 0.05, 'head.x': -0.28, 'armL.x': -0.25, 'armL.z': 0.55, 'armL.b': 0.5, 'armR.x': -0.25, 'armR.z': -0.55, 'armR.b': 0.5, 'legL.x': -0.25, 'legL.b': 0.4, 'legR.x': 0.2, 'legR.b': 0.6 }),
  land: PZ({ bob: -1.15, 'torso.x': 0.75, 'torso.y': -0.25, 'head.x': -0.55, 'armL.x': -1.15, 'armL.z': 0.12, 'armL.b': 0.25, 'armR.x': 0.75, 'armR.z': -0.65, 'armR.b': 0.2, 'legL.x': -1.25, 'legL.z': 0.16, 'legL.b': 1.1, 'legR.x': 0.75, 'legR.z': -0.16, 'legR.b': 0.9 }),
  ride: PZ({ bob: -0.25, 'torso.x': 0.12, 'torso.y': 0.12, 'head.x': 0.05, 'armL.x': -0.85, 'armL.z': -0.5, 'armL.b': 1.75, 'armR.x': -0.7, 'armR.z': 0.5, 'armR.b': 1.75, 'legL.x': -0.42, 'legL.z': 0.16, 'legL.b': 0.35, 'legR.x': 0.45, 'legR.z': -0.16, 'legR.b': 0.3 }),
  soak: PZ({ bob: -0.45, 'torso.x': -0.32, 'head.x': -0.6, 'armL.x': -0.45, 'armL.z': 1.25, 'armL.b': 0.35, 'armR.x': -0.45, 'armR.z': -1.25, 'armR.b': 0.35, 'legL.x': -0.5, 'legL.z': 0.22, 'legL.b': 0.5, 'legR.x': 0.45, 'legR.z': -0.22, 'legR.b': 0.4 }),
  point: PZ({ bob: -1.15, 'torso.x': 0.75, 'torso.y': -0.25, 'head.x': -0.55, 'armL.x': -1.15, 'armL.z': 0.12, 'armL.b': 0.25, 'armR.x': -1.75, 'armR.z': 0, 'armR.b': 0.2, 'legL.x': -1.25, 'legL.z': 0.16, 'legL.b': 1.1, 'legR.x': 0.75, 'legR.z': -0.16, 'legR.b': 0.9 }),
};
const mixP = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
const putP = (P, L, jit = 0) => { KEYS.forEach((k, i) => { const d = k.indexOf('.'); if (d < 0) P[k] = L[i]; else P[k.slice(0, d)][k.slice(d + 1)] = L[i]; }); P.torso.x += jit; };

export function stepAwaken(m, a, dt, ctx, once) {
  const { fx, mfx, awk, brt, H } = ctx, t = m.t, A = a.pos, f = m.f, g = m.g, low = awk.low, D = awk.dragon, W = mfx.spin, sd = m.side, S = 3.7, o0 = m.a0, at = around(V(o0.x, g, o0.z), f), side = V(f.z, 0, -f.x);
  const TL = 1.55, TA = 2.3, TP = 2.1, TO = 2.85, TF = 3.2, TC = 4.15, TB = 5.95, TT = TB + 0.6, TS = TT + 0.4, TW = TS + 0.35, TE = TW + 1.1, Y0 = 88;
  const yF = (q) => Y0 - 30 * Math.max(0, q - TF) ** 2, YC = yF(TC);
  const PC = at(34, Y0 + 16, 0), N = at(0, Y0 + 4).sub(PC).normalize();
  // where the dragon's head is at any moment: out of the portal, over him, down and round, up under him, then the ride and the dive
  const Q = [PC.clone().addScaledVector(N, -3), at(-2, Y0 + 26, 11 * sd), at(-36, YC - 24, 15 * sd), at(0, YC - 4.2, 0)];
  const path = (q) => {
    if (q < TC) { const u = c01((q - TO) / (TC - TO)); return bez3(Q[0], Q[1], Q[2], Q[3], 0.12 * out(u) + 0.88 * u); }
    if (q < TB) { const u = (q - TC) / (TB - TC), k = u * 0.62 + 0.38 * u ** 2.2; return at(bez([0, 36, 14, -22], k), bez([YC - 4.2, YC + 30, YC + 40, 0], k), 10 * sd * Math.sin(Math.PI * k)); }
    const n = (q - TB) * 190; return at(-22 - n * 0.34, -n * 0.94);
  };
  const film2 = (key, from, to, fov, k, roll = 0) => film(ctx, m, key, from, to, fov, k, roll);
  a.spinX = 0;

  // ---- 1. the power-up ----
  if (t < TL) {
    if (once('in')) {
      ctx.hud(false); ctx.say('charge', 1, 0.5); mfx.coil(a.f.spin, 0.9, 1); fx.glow(a.f.spin, TL + 0.2, 5); fx.cracks(A, 1); fx.ring(A, 10, 0.5, PURPLE);
      for (const d of ctx.others) if (open(d, null)) { const dx = d.pos.x - A.x, dz = d.pos.z - A.z, r = Math.hypot(dx, dz) || 1; if (r < 30) fling(a, d, V(dx / r, 0, dz / r), 44, 20, 1.6, ctx); }          // the first gust clears the space around him
    }
    const u = ease(c01(t / 0.35)), k = c01(t / TL), j = Math.sin(t * 90) * 0.035 * k;
    A.set(o0.x, g, o0.z); a.yaw = m.yaw; ctx.dim(0.6 * u); ctx.shake(0.12 + 0.5 * k * k);
    a.override = (P) => putP(P, mixP(POSE.ride.map((v, i) => v * 0.2), POSE.charge, u), j);
    // dust dragged in, sparks and grit climbing, the air thumping faster and faster
    if (tick(m, 'du', t, low ? 0.06 : 0.025)) { const w = rnd(0, TAU), r = rnd(6, 11), c = Math.cos(w), s = Math.sin(w); awk.puff(A.x + c * r, g + rnd(0.2, 1.6), A.z + s * r, -c * r * 2.6, rnd(0.5, 2), -s * r * 2.6, 0.4, rnd(0.9, 1.6), 0.45, Math.random() < 0.6 ? 0 : 1, 0.8, 1); }
    if (tick(m, 'up', t, low ? 0.06 : 0.03)) { const w = rnd(0, TAU), r = rnd(1.5, 6); awk.streak(V(A.x + Math.cos(w) * r, g + rnd(0, 4), A.z + Math.sin(w) * r), UP, rnd(5, 12) * (0.5 + k), rnd(0.12, 0.3), 0.3, Math.random() < 0.5 ? 0xffffff : 0x9a4dff); }
    [0.35, 0.7, 0.95, 1.13, 1.27, 1.38, 1.47].forEach((b, i) => { if (t > b && once('beat' + i)) { brt.halo(V(A.x, g + 0.2, A.z), 2 + i * 0.4, 10 + i * 2, 0.45, { tone: 1, dir: UP, thick: 0.25 + i * 0.04 }); ctx.say('land', 0.5 + i * 0.07, 0.4 + i * 0.04); if (i % 2) fx.cracks(A, 1 + i * 0.15); } });
    if (t > 0.55 && tick(m, 'bo', t, low ? 0.32 : 0.2)) { const w = rnd(0, TAU), r = rnd(4, 9); brt.bolt(V(A.x + Math.cos(w) * r, g, A.z + Math.sin(w) * r), 34, 2, 0.2, 1); if (m.bo % 2) fx.debris(V(A.x + Math.cos(w) * r, g, A.z + Math.sin(w) * r), 3, 0.4); }
    if (t > 0.95 && once('col')) { fx.ring(A, 14, 0.4, 0xffffff); ctx.say('rise', 0.8, 0.45); fx.cracks(A, 1.8); }
    // camera: low and circling in, then a hard cut to right under his face
    if (t < 0.95) { const c = ease(t / 0.95), w = lerp(0.9, 0.35, c) * sd, r = lerp(13, 8.5, c); film2('chg', V(A.x + f.x * Math.cos(w) * r + side.x * Math.sin(w) * r, g + lerp(1.4, 1.1, c), A.z + f.z * Math.cos(w) * r + side.z * Math.sin(w) * r), at(0, 3.2), 56, 12); }
    else { const c = ease(seg(t, 0.95, TL)); film2('face', at(lerp(7.5, 6.3, c), 2.4, 2.4 * sd), at(0, 3.5), lerp(48, 42, c), 18, 0.06 * sd); }
    return false;
  }
  // ---- 2. straight up ----
  if (once('launch')) {
    mfx.blast(o0, 24, 0xf0e2ff); mfx.shock(o0, 40, 0.6, 0xe2ccff); awk.column(o0, 2.6, 120, 0.4, 0xcaa4ff); awk.fan(o0, 26, 0.4); awk.billow(o0, 14, 4, 22, 6, 1.1, 0, 5); fx.debris(o0, 22, 1.4); fx.cracks(o0, 2.2);
    mfx.beam(a.f.spin, 0.25, 16, false, 2.4); ctx.trail(a, 'armR', 2); ctx.flash(0.6); ctx.shake(1.6); ctx.hitstop(0.06); ctx.say('rise', 1, 0.7); ctx.say('slam', 0.9, 1); ctx.grade(4, 1, 60, { snap: true, p: 1 });
  }
  if (t > TL + 0.07 && once('ungrade')) ctx.grade(0, 0, 60, { snap: true });
  if (t < TF) {
    const k = seg(t, TL, TA), y = Y0 * (1 - (1 - k) ** 2.4), hov = seg(t, TA - 0.2, TA + 0.3), bob = 0.5 * Math.sin((t - TA) * 3) * hov;
    A.set(o0.x, g + y + bob, o0.z); a.yaw = m.yaw; ctx.dim(lerp(0.3, 0.62, seg(t, TP, TO)));
    a.override = (P) => putP(P, mixP(POSE.fly, POSE.hover, ease(hov)), 0);
    if (k < 1 && tick(m, 'gh', t, 0.05)) W.ghost(a.f, 0.3, 0x8a45ff, 0.6);
    if (k < 0.9 && tick(m, 'ws', t, low ? 0.05 : 0.025)) { const w = rnd(0, TAU), r = rnd(2, 7); awk.streak(V(A.x + Math.cos(w) * r, A.y + rnd(-6, 10), A.z + Math.sin(w) * r), V(0, -1, 0), rnd(10, 24), rnd(0.1, 0.25), 0.25, Math.random() < 0.6 ? 0xffffff : 0xa35cff); }
    if (k > 0.55 && k < 1 && once('cloud')) for (let i = 0; i < (low ? 5 : 10); i++) { const w = rnd(0, TAU), r = rnd(9, 22); awk.puff(A.x + Math.cos(w) * r, g + Y0 + rnd(-14, -2), A.z + Math.sin(w) * r, 0, -rnd(4, 10), 0, rnd(5, 8), rnd(9, 14), rnd(1.1, 1.6), 5, 0.55); }
    if (k >= 1 && once('top')) { ctx.trailEnd(); fx.glow(a.f.spin, 0.8, 3); }
    // the portal tears open in front of him
    if (t > TP && once('gate')) { awk.portal(PC, N, 17, TC + 0.4 - TP); awk.star(PC, 36, 0.4, 0x7a30ff); W.wave(PC, N, 3, 26, 0.55, 0xffffff, { thick: 0.25 }); ctx.flash(0.25); ctx.shake(1); ctx.say('heavy', 1, 0.45); ctx.say('charge', 0.8, 0.35); }
    if (t > TP && tick(m, 'su', t, low ? 0.06 : 0.028)) { const w = rnd(0, TAU), r = rnd(22, 34), q = PC.clone().addScaledVector(side, Math.cos(w) * r); q.y += Math.sin(w) * r; awk.streak(q, PC.clone().sub(q), r * 0.6, rnd(0.2, 0.45), 0.3, Math.random() < 0.5 ? 0xffffff : 0x9a4dff); }
    if (t > TO && once('out')) { const tail = []; for (let i = 0; i < 150; i++) tail.push(Q[0].clone().addScaledVector(N, -i * 0.7)); D.start(tail); awk.wheel(PC, 34, 0.6, 0xffffff, 0.16); ctx.say('roar', 1, 0.8); ctx.say('roar', 0.7, 1.15); ctx.shake(1.4); ctx.flash(0.3); }
    // camera: from the ground as he goes, from above as he arrives, then past him at the portal and the dragon coming
    if (t < TL + 0.35) film2('go', at(20, 2.5, 11 * sd), V(A.x, A.y + 3, A.z), 64, 40);
    else if (t < TP) film2('top', at(-5, Y0 + 15, 9 * sd), V(A.x, A.y + 2, A.z), 60, 40, -0.04 * sd);
    else if (t < TO + 0.15) { const c = ease(seg(t, TP, TO + 0.15)); film2('gate', at(lerp(-8, -6.5, c), Y0 + lerp(-3, -2, c), 5 * sd), at(lerp(16, 20, c), Y0 + 8, -2 * sd), 60, 10, 0.05 * sd); }
    else { const p = path(t), c = ease(seg(t, TO + 0.15, TF + 0.2)); film2('come', at(-5, Y0 + 2.5, -10 * sd), V(lerp(A.x, p.x, 0.45), lerp(A.y + 3, p.y, 0.45), lerp(A.z, p.z, 0.45)), lerp(66, 58, c), 14, -0.05 * sd); }
  } else if (t < TC) {
    // ---- 3. out of power, falling ----
    const u = seg(t, TF, TC), w = Math.sin(t * 17) * 0.4;
    A.set(o0.x - f.x * 3 * u, g + yF(t), o0.z - f.z * 3 * u); a.yaw = m.yaw; a.spinX = -1.3 * ease(c01(u * 1.6)); ctx.dim(0.5);
    a.override = (P) => { P.torso.x = -0.25; P.head.x = -0.4; P.armL.x = -1.6 + w; P.armR.x = -1.1 - w; P.armL.z = 1.1; P.armR.z = -1.1; P.armL.b = P.armR.b = 0.35; P.legL.x = -0.7 - w * 0.6; P.legR.x = 0.4 + w * 0.6; P.legL.b = 0.9; P.legR.b = 0.6; };
    if (once('drop')) { ctx.say('dash', 0.7, 0.6); fx.glow(a.f.spin, 0.2, 1); }
    if (tick(m, 'fs', t, low ? 0.05 : 0.025)) { const w2 = rnd(0, TAU), r = rnd(2, 8); awk.streak(V(A.x + Math.cos(w2) * r, A.y + rnd(-10, 4), A.z + Math.sin(w2) * r), UP, rnd(12, 26), rnd(0.1, 0.22), 0.22, 0xffffff); }
    // camera falls with him from above: he drops away into the dragon coming up under him
    const c = ease(u); film2('fall', V(A.x - f.x * 5 - side.x * 20 * sd, A.y - 3, A.z - f.z * 5 - side.z * 20 * sd), V(A.x, A.y - lerp(1, 5, c), A.z), lerp(56, 64, c), 30, 0.06 * sd);
  }
  // ---- the dragon ----
  if (t > TO && t < TB + 0.5) {
    const p = path(t), d = path(t + 0.03).sub(path(t - 0.03)).normalize(), roar = Math.sin(Math.PI * seg(t, TO - 0.1, TO + 0.7)) ** 0.6, bite = Math.sin(Math.PI * seg(t, TC - 0.15, TC + 0.4)) ** 0.7, soak = Math.sin(Math.PI * seg(t, TC + 0.45, TB - 0.75)), dive = seg(t, TB - 0.55, TB), z = seg(t, TB, TB + 0.5); m.P = p; m.D = d;
    D.set(p, d, S, 0.12 + 0.95 * Math.max(roar, bite) + 0.9 * dive * (1 - z) + 0.04 * Math.sin(t * 50) * (roar + dive), 1, 1 - z * z, 0.15 + 0.5 * roar + 0.9 * soak + 1.1 * dive * dive + 2 * z);
    if (t < TC && tick(m, 'dst', t, low ? 0.07 : 0.035)) { const q = p.clone().addScaledVector(d, rnd(-20, 4)).add(V(rnd(-6, 6), rnd(-6, 6), rnd(-6, 6))); awk.streak(q, d, rnd(14, 30), rnd(0.12, 0.3), 0.22, Math.random() < 0.6 ? 0xffffff : 0xa35cff); }
  }
  if (t > TB + 0.5 && once('gone')) D.hide();
  if (t >= TC && t < TB) {
    // ---- 4. caught, riding it, soaking up its power, then the dive ----
    const p = V(), [z, y] = D.seat(p), n = Math.hypot(z.x, z.z); p.addScaledVector(y, H / 2); p.y -= H / 2;
    const b = ease(seg(t, TC, TC + 0.14)); if (b < 1) { const q = V(o0.x - f.x * 3, g + YC, o0.z - f.z * 3); A.lerpVectors(q, p, b); } else A.copy(p);
    a.yaw = n > 0.12 ? Math.atan2(z.x, z.z) : m.yaw; a.spinX = -Math.atan2(z.y, n) * 0.92 * b;
    const land = 1 - ease(seg(t, TC + 0.12, TC + 0.5)), sk = ease(seg(t, TC + 0.5, TC + 0.75)) * (1 - ease(seg(t, TB - 1.0, TB - 0.8))), dv = ease(seg(t, TB - 0.95, TB - 0.7)), pt = Math.sin(Math.PI * seg(t, TB - 0.9, TB - 0.35)) ** 0.6, j = sk ? Math.sin(t * 70) * 0.03 * sk : 0;
    a.override = (P) => { let L = mixP(POSE.ride, POSE.land, Math.max(land, dv)); L = mixP(L, POSE.soak, sk); L = mixP(L, POSE.point, pt * dv); putP(P, L, j); P.bz = 0.1 * Math.sin(t * 3.1) * (1 - dv); };
    ctx.dim(lerp(0.5, 0.25, seg(t, TC, TC + 0.5)) + 0.3 * sk);
    if (once('catch')) {
      ctx.grade(4, 1, 60, { snap: true, p: 1 }); ctx.flash(0.45); ctx.shake(1.6); ctx.hitstop(0.09); ctx.say('land', 1, 0.6); ctx.say('heavy', 1, 0.7); ctx.say('roar', 0.9, 0.9);
      awk.wheel(V(A.x, A.y + 1.5, A.z), 26, 0.5, 0xcdb2ff, 0.3); mfx.blast(A, 16, 0xe2ccff); W.wave(V(A.x, A.y + 0.5, A.z), UP, 2, 18, 0.5, 0xffffff, { thick: 0.25 }); awk.star(V(A.x, A.y + 2, A.z), 18, 0.25, 0x7a30ff);
      for (let i = 0; i < (low ? 6 : 12); i++) { const w = rnd(0, TAU), r = rnd(3, 6); awk.puff(A.x + Math.cos(w) * r, A.y + rnd(-1, 2), A.z + Math.sin(w) * r, Math.cos(w) * 22, rnd(-2, 6), Math.sin(w) * 22, 2, rnd(4, 6), 0.8, i % 3 ? 5 : 1, 0.7); }
    }
    if (t > TC + 0.07 && once('ungrade2')) ctx.grade(0, 0, 60, { snap: true });
    // its power pours up the length of it and into him
    if (t > TC + 0.5 && t < TB - 0.8) {
      if (once('surge')) { ctx.say('charge', 1, 0.55); mfx.gale(a.f.spin, TB - 0.8 - t, 16, 0x9a5cff); fx.glow(a.f.spin, TB - 0.6 - t, 5); fx.glow(a.f.hand.R, TB - t, 3); fx.glow(a.f.hand.L, TB - t, 3); }
      if (tick(m, 'pw', t, low ? 0.045 : 0.02)) { const q = path(t - rnd(0.06, 0.6)).add(V(rnd(-2.5, 2.5), rnd(-2.5, 2.5), rnd(-2.5, 2.5))), e = V(A.x, A.y + 2.6, A.z).sub(q); awk.streak(q, e, e.length() * rnd(0.5, 0.95), rnd(0.15, 0.4), 0.28, Math.random() < 0.55 ? 0xffffff : 0x9a4dff); }
      if (tick(m, 'pb', t, 0.17)) { brt.halo(V(A.x, A.y + 2.6, A.z), 6, 1.2, 0.3, { tone: 1, dir: m.D, thick: 0.25 }); ctx.shake(0.4); }
      if (t > TB - 1.05 && once('full')) { awk.wheel(V(A.x, A.y + 2.6, A.z), 30, 0.55, 0xffffff, 0.2); awk.star(V(A.x, A.y + 2.6, A.z), 22, 0.3, 0x7a30ff); ctx.flash(0.3); ctx.shake(1.2); ctx.say('roar', 1, 0.7); ctx.say('slam', 0.6, 1.3); }
    }
    if (t > TB - 0.9 && once('turn')) { ctx.say('rise', 0.9, 0.6); ctx.trail(a, 'armR', 1.8); }
    if (t > TB - 0.55 && once('dive')) { ctx.say('dash', 1, 0.5); ctx.say('roar', 1, 1.1); }
    if (t > TB - 0.55) { if (tick(m, 'dw', t, 0.07)) { const e = m.D, q = m.P.clone().addScaledVector(e, 8); W.wave(q, e, 3, 10, 0.36, m.dw % 2 ? 0xffffff : 0x9a4dff, { thick: 0.22 }); } ctx.shake(0.35); }
    if (tick(m, 'cl', t, low ? 0.12 : 0.06)) { const q = path(t + rnd(0.15, 0.6)), s = (Math.random() < 0.5 ? -1 : 1) * rnd(12, 30); awk.puff(q.x + side.x * s, q.y + rnd(-12, 6), q.z + side.z * s, -f.x * 6, 0, -f.z * 6, rnd(4, 7), rnd(7, 12), rnd(0.7, 1.1), 5, 0.4); }
    // camera: wide on the catch, round him as he soaks it up, over his shoulder for the dive, then the ground
    const P = m.P, e = m.D, R = V(A.x, A.y + 2.6, A.z);
    if (t < TC + 0.55) film2('catch', R.clone().addScaledVector(e, -8).addScaledVector(side, 13 * sd).add(V(0, 7, 0)), R, 60, 30, -0.06 * sd);
    else if (t < TB - 0.9) { const u = ease(seg(t, TC + 0.55, TB - 0.9)), w = lerp(1.25, 2.35, u) * sd, r = lerp(15, 12.5, u), fw = V(e.x, 0, e.z).normalize(), sw = V(fw.z, 0, -fw.x); film2('ride', R.clone().addScaledVector(fw, Math.cos(w) * r).addScaledVector(sw, Math.sin(w) * r).add(V(0, lerp(6.5, 4, u), 0)), V(R.x, R.y - 0.2, R.z), 58, 40, -0.05 * sd); }
    else if (t < TB - 0.12) { const u = seg(t, TB - 0.9, TB - 0.12), q = R.clone().addScaledVector(e, -15); q.y += lerp(10, 12, u); q.addScaledVector(side, 9 * sd); film2('over', q, R.clone().addScaledVector(e, 12), lerp(64, 80, u), 26, 0.16 * sd * Math.sin(Math.PI * u)); }
    else film2('fall2', at(15, 2.2, 9 * sd), P.clone().lerp(at(-14, 4), 0.3), 68, 18, -0.04 * sd);
    return false;
  }
  if (t < TB) return false;
  // ---- 5. the crash and the ending ----
  const C = m.C || (m.C = inside(at(-22), ctx));
  if (once('crash')) {
    crater(C, C.y, 1.9, ctx, true); ctx.slam(V(C.x, 0, C.z), 10, 1.6); mfx.blast(C, 32, 0xf0e2ff); mfx.shock(C, 60, 0.9, 0xe2ccff); awk.dome(V(C.x, C.y + 1, C.z), 30, 0.5, 0xe2ccff); awk.fan(C, 38, 0.5); awk.column(C, 6, 120, 0.6, 0xcaa4ff); awk.star(V(C.x, C.y + 6, C.z), 30, 0.4, 0x7a30ff); awk.wheel(V(C.x, C.y + 5, C.z), 44, 0.8, 0xffffff, 0.14); awk.plates(C, 9.5, 1.5, 5); awk.rocks(C, 40, 44, 1.5, f); fx.big.craterRocks(C, 18, 11, 14); fx.burst(V(C.x, C.y + 3, C.z), 60, 50, HOT, 16); awk.billow(C, 14, 8, 20, 8, 1.6, 2, 7, 0.9); awk.billow(C, 10, 5, 12, 7, 1.4, 0, 10, 0.9);
    ctx.flash(1); ctx.shake(2.6); ctx.hitstop(0.16); ctx.impact(); ctx.slowmo(0.4, 0.45); ctx.say('slam', 1, 0.55); ctx.say('heavy', 1, 0.5); ctx.say('ko', 0.7, 0.6); splash(a, C, 24, 12, null, ctx); m.J = A.clone(); ctx.trailEnd();
  }
  if (t < TT) {                                // thrown clean off it, head over heels
    const u = seg(t, TB, TT), p = m.J, e = at(-8.5); A.x = lerp(p.x, e.x, out(u) * 0.35 + u * 0.65); A.z = lerp(p.z, e.z, out(u) * 0.35 + u * 0.65); const y1 = ctx.ground(A.x, A.z); A.y = Math.max(y1, lerp(Math.min(p.y, C.y + 15), y1, u * u) + 12 * Math.sin(Math.PI * u)); a.yaw = m.yaw; a.spinX = lerp(1.1, TAU * 3, u); const w = Math.sin(t * 26) * 0.35;
    a.override = (P) => { P.torso.x = -0.3; P.head.x = -0.3; P.armL.x = -1.7 + w; P.armR.x = -1.2 - w; P.armL.z = 1.1; P.armR.z = -1.1; P.armL.b = P.armR.b = 0.35; P.legL.x = -0.75 - w; P.legR.x = 0.4 + w; P.legL.b = 1; P.legR.b = 0.7; }; if (tick(m, 'gt', t, 0.06)) W.ghost(a.f, 0.3, 0x8a45ff, 0.6);
  } else if (t < TW) {                         // lands on three points and tears a line through the floor
    if (once('land')) { fx.big.dust(A, 10, 2, 14, 4); fx.ring(A, 12, 0.35, 0xffffff); fx.cracks(A, 1.6); fx.debris(A, 14, 1); mfx.blast(A, 12); ctx.shake(0.9); ctx.say('land', 1, 0.6); ctx.say('heavy', 0.7, 0.9); ctx.trail(a, 'armR', 1.8); }
    const u = seg(t, TT, TS), q = at(lerp(-8.5, 0, out(u))); A.x = q.x; A.z = q.z; A.y = ctx.ground(q.x, q.z); a.spinX = 0; a.yaw = m.yaw; const j = Math.sin(t * 60) * 0.03 * (1 - u); if (u < 0.9 && tick(m, 'gt', t, 0.045)) { fx.big.dust(V(A.x - f.x * 1.5, A.y, A.z - f.z * 1.5), 3, 1.2, 9, 3.2); fx.burst(V(A.x, A.y + 0.4, A.z), 4, 12, PALE, 6); if (m.gt % 3 === 0) fx.cracks(A, 0.8); }
    if (u > 0.9 && once('stop')) ctx.trailEnd();
    a.override = (P) => { P.bob = -1.55; P.torso.x = 0.75 + j; P.torso.y = 0.35; P.head.x = lerp(-0.5, 0.15, seg(t, TS, TW)); P.armR.x = -0.85; P.armR.z = -0.35; P.armR.b = 0.04; P.armL.x = 0.85; P.armL.z = 0.95; P.armL.b = 0.3; P.legL.x = -1.5; P.legL.b = 1.2; P.legR.x = 1.05; P.legR.b = 0.5; P.legL.z = 0.25; P.legR.z = -0.3; };
    ctx.dim(0.5);
  } else {                                     // and it all comes out
    if (once('wake')) {
      A.copy(at(0)); ctx.awake(); ctx.dim(0); mfx.gale(a.f.spin, 0.6, 26, 0x9a5cff); mfx.blast(A, 22, 0xcaa4ff); mfx.shock(A, 44, 0.8, 0xe2ccff); awk.dome(V(A.x, g + 1, A.z), 26, 0.7, 0xe2ccff); awk.fan(A, 26, 0.4); awk.column(A, 3, 90, 0.26, 0x9a5cff); awk.wheel(V(A.x, g + 4, A.z), 40, 0.9, 0xcdb2ff, 0.5); awk.wheel(V(A.x, g + 5, A.z), 26, 0.6, 0x9a5cff, 0.2); W.wave(V(A.x, g + 0.8, A.z), UP, 3, 24, 0.6, 0xffffff); W.wave(V(A.x, g + 1.2, A.z), UP, 2, 17, 0.65, 0x9a4dff, { wait: 0.06 }); fx.big.whirl(A, 28, 0.8); fx.ring(A, 30, 0.6, 0xffffff); fx.cracks(A, 2); fx.burst(V(A.x, g + 2, A.z), 40, 30, HOT, 12); awk.billow(A, low ? 8 : 10, 16, 34, 4.5, 0.8, 0, 2, 0.7); fx.glow(a.f.spin, 1.2, 2.5);
      ctx.flash(0.15); ctx.shake(1.8); ctx.hitstop(0.1); ctx.say('slam', 1, 0.75); ctx.say('roar', 1, 0.95); splash(a, A, 18, 4, null, ctx);
    }
    const u = out(seg(t, TW, TW + 0.16)), o = 1 - ease(seg(t, TE - 0.32, TE)), j = Math.sin(t * 74) * 0.02 * (1 - seg(t, TW, TE - 0.4)); A.x = o0.x; A.z = o0.z; A.y = ctx.ground(A.x, A.z); a.yaw = m.yaw; a.spinX = 0;
    a.override = (P) => { P.bob = lerp(-1.55, -0.4, u) * o; P.bx = -0.12 * u * o; P.torso.x = (lerp(0.75, -0.3, u) + j) * o; P.torso.y = lerp(0.35, 0, u) * o; P.head.x = lerp(0.15, -0.55, u) * o; P.armL.x = lerp(0.85, 0.35, u) * o; P.armR.x = lerp(-0.85, 0.35, u) * o; P.armL.z = lerp(0.95, 0.95, u) * o; P.armR.z = -lerp(0.35, 0.95, u) * o; P.armL.b = P.armR.b = lerp(0.2, 0.75, u) * o; P.legL.x = lerp(-1.5, -0.35, u) * o; P.legR.x = lerp(1.05, 0.35, u) * o; P.legL.b = lerp(1.2, 0.3, u) * o; P.legR.b = lerp(0.5, 0.25, u) * o; P.legL.z = 0.22 * o; P.legR.z = -0.22 * o; };
  }
  // camera: the crash from the ground, round to him as he slides in, close when he gets up
  if (t < TT + 0.1) film2('fall2', at(15, 2.2, 9 * sd), V(lerp(C.x, A.x, 0.8), lerp(g + 5, A.y + 2.5, 0.85), lerp(C.z, A.z, 0.8)), 68, 7, -0.04 * sd);
  else if (t < TW) { const u = ease(seg(t, TT, TW)); film2('fall2', at(lerp(15, 9.5, u), lerp(2.2, 1.5, u), lerp(9, 3.6, u) * sd), V(A.x, A.y + 2.2, A.z), lerp(68, 56, u), 9); }
  else if (t < TE - 0.42) { const u = out(seg(t, TW, TW + 0.5)); film2('fall2', at(lerp(9.5, 15, u), lerp(1.5, 2.2, u), lerp(3.6, 5, u) * sd), V(A.x, A.y + lerp(2.2, 4.4, u), A.z), lerp(56, 66, u), 14); } else ctx.cine(null);
  if (t > TE - 0.45 && once('hud')) ctx.hud(true);
  if (t < TE) return false; finish(a, m); return true;
}
