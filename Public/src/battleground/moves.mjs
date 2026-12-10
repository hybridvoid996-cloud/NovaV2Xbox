// Dragon Slayer's four moves, his awakening, and the four stronger moves he has while awakened.
// Each step function returns true when the move is over.
// ctx = { fx, mfx, H, others, say, hit(target, dmg, big, by), shake, hitstop, flash, slowmo, cine, impact, slam, ground, trail, trail2, trailEnd, camRight }
import * as THREE from '/vendor/three/three.module.min.js';
import { PURPLE, PALE } from './fx.mjs?v=13';
import { c01, ease, out, lerp, seg, V, TAU, DOWN, hold, fling, floor, splash, crater, base, finish, look, rocked, limp, dive } from './move-util.mjs?v=1';
import { stepWall, stepClaws, stepMaw, stepAwaken } from './moves-awake.mjs?v=1';
export { DOWN };

// cd = seconds to recharge, miss = recharge when it hits nobody, range = how far it looks for someone
export const MOVES = [
  { kind: 'flurry', name: 'Fang Flurry', cd: 9, miss: 4, range: 8 },
  { kind: 'ghost', name: 'Ghost Kick', cd: 11, miss: 4, range: 30, twice: 3 },
  { kind: 'sling', name: 'Dragon Sling', cd: 12, miss: 3, range: 8, stat: 'slings' },
  { kind: 'drop', name: 'Sky Drop', cd: 18, miss: 3, range: 8 },
];
export const AWAKE_MOVES = [
  { kind: 'wall', name: 'Cliff Breaker', cd: 9, miss: 5, range: 12 },
  { kind: 'claws', name: 'Hundred Fangs', cd: 10, miss: 3, range: 40 },
  { kind: 'maw', name: 'Dragon Maw', cd: 16, miss: 4, range: 12 },
  { kind: 'drop', name: 'Sky Ender', cd: 13, miss: 3, range: 12 },
];
// gain = meter per point of damage dealt, hurt = per point taken. punch and speed are the boosts while it lasts
export const AWAKEN = { max: 100, gain: 0.62, hurt: 0.8, time: 30, punch: 1.6, speed: 1.22, heal: 2 };
// closest fighter in front. Nobody who is down or just got up, so moves can't be chained on someone forever
// (Dragon Sling may still pick someone up off the floor, like before)
export function findTarget(a, list, range, locked, floor = false) {
  let best = null, bd = 1e9; const fx = Math.sin(a.yaw), fz = Math.cos(a.yaw);
  for (const t of list) {
    if (t.ko || t.locked || ((t.down > 0 || t.lie > 0.5) ? !floor : t.guard > 0)) continue;
    const dx = t.pos.x - a.pos.x, dz = t.pos.z - a.pos.z, d = Math.hypot(dx, dz);
    if (d > range || Math.abs(t.pos.y - a.pos.y) > 6 || (d > 3 && (dx * fx + dz * fz) / d < 0.25)) continue;
    const s = d - (t === locked ? 100 : 0); if (s < bd) { bd = s; best = t; }
  }
  return best;
}

export function startMove(kind, a, T, aw, camYaw, extra) {
  if (T) { const dx = T.pos.x - a.pos.x, dz = T.pos.z - a.pos.z; if (Math.hypot(dx, dz) > 0.3) a.yaw = Math.atan2(dx, dz); }
  const m = base(a, kind, T, aw); a.vel.set(0, 0, 0); m.camYaw = camYaw; Object.assign(m, extra);
  m.side = Math.sin(camYaw - a.yaw) >= 0 ? 1 : -1;
  if (T && !(extra && extra.second)) hold(T, a.yaw + Math.PI); else if (T) { T.locked = true; T.tumble = T.spinX = 0; T.vel.set(0, 0, 0); }
  if (T) m.p0 = T.pos.clone();
  return m;
}
const STEP = { flurry: stepFlurry, ghost: stepGhost, sling: stepSling, drop: stepDrop, awaken: stepAwaken, wall: stepWall, claws: stepClaws, maw: stepMaw };
export const stepMove = (m, a, dt, ctx) => { m.t += dt; return STEP[m.kind](m, a, dt, ctx, (k) => (m.done[k] ? false : (m.done[k] = true))); };

// ---------- 1: Fang Flurry ----------
// A storm of jabs, a low wind-up, then a spinning jump kick that rises as it goes and sends them flying.
function stepFlurry(m, a, dt, ctx, once) {
  const { fx, mfx, H } = ctx, t = m.t, A = a.pos, N = 10, T0 = 0.12, TB = 0.9, iv = (TB - T0) / N, f = m.f;
  // missed at first? the punches can still catch someone you walk into
  if (!m.T && t < TB) { const n = ctx.find(6); if (n) { m.T = n; hold(n, a.yaw + Math.PI); m.p0 = n.pos.clone(); } }
  const T = m.T, gap = 3.3;
  if (t < TB) {
    const n = Math.floor((t - T0) / iv), k = seg(t, 0, 0.16);
    if (T) { if (!m.X) m.X = A.clone(); A.x = lerp(m.X.x, m.p0.x - f.x * gap, out(k)); A.z = lerp(m.X.z, m.p0.z - f.z * gap, out(k)); } else { A.x += f.x * 5 * dt; A.z += f.z * 5 * dt; }
    A.y = ctx.ground(A.x, A.z);
    if (n >= 0 && n !== m.n) {
      m.n = n; const s = n % 2 ? 1 : -1, r = V(Math.cos(a.yaw), 0, -Math.sin(a.yaw)), p = V(A.x, A.y + H * (0.58 + ((n * 7) % 5) * 0.045), A.z).addScaledVector(f, 2.7).addScaledVector(r, s * 0.5);
      fx.glow(s > 0 ? a.f.hand.L : a.f.hand.R, 0.12, 1.9); fx.big.spark(p, 1.7, 0x6a4cff); fx.burst(p, 4, 13, 0x7a5cff);
      if (n % 3 === 0) mfx.slash(p, a.yaw, 2.6, (n % 2 ? 1 : -1) * 0.7, 0.16, 0x6a3cff);
      if (T) { ctx.hit(T, 1, false, a); T.pos.x = m.p0.x + f.x * 0.25 * (n % 2); T.pos.z = m.p0.z + f.z * 0.25 * (n % 2); }
      ctx.say(T ? 'hit' : 'swing', T ? 0.6 : 0.4, 1.15 + (n % 4) * 0.07); if (T) ctx.shake(0.14);
    }
    const u = n < 0 ? 0 : ((t - T0) / iv) % 1, s = (m.n || 0) % 2 ? 1 : -1, x = 1 - u * 0.5;
    a.override = (P) => {
      const J = s > 0 ? P.armL : P.armR, K = s > 0 ? P.armR : P.armL, z = s > 0 ? 1 : -1;
      P.bob = -0.35; P.torso.x = 0.22; P.torso.y = -0.6 * s * x; P.head.y = 0.5 * s * x; P.legL.x = -0.55; P.legR.x = 0.6;
      J.x = -1.6; J.pz = 0.55 * x; J.z = -0.12 * z; J.b = 0.06; K.x = -0.5; K.b = 1.75; K.z = -0.25 * z;
    };
    if (T) T.override = rocked(m.n || 0);
    return false;
  }

  // low wind-up
  const TC = 1.08, TK = 1.84, TE = 2.3;
  if (t < TC) {
    const u = ease(seg(t, TB, TC)); a.yaw = m.yaw - 0.9 * u;
    a.override = (P) => { P.bob = -1.15 * u; P.torso.x = 0.6 * u; P.torso.y = -0.7 * u; P.head.y = 0.6 * u; P.armL.x = 0.5 * u; P.armR.x = -0.9 * u; P.armL.z = 0.6; P.armR.z = -0.3; P.armR.b = 0.8; P.legL.x = -1.2 * u; P.legR.x = 0.9 * u; };
    if (T) T.override = rocked(0, 1.1);
    return false;
  }
  // spinning kicks: 3 turns, a hit each time the leg comes round
  if (once('jump')) { ctx.trail(a, 'legR', 2); ctx.trail2(a, 'legL', 1.3); fx.big.dust(A, 6, 1.5, 8, 2.6); fx.ring(A, 5, 0.3, PALE); fx.glow(a.f.spin, 0.5, 2.4); m.y0 = A.y; }
  const u = seg(t, TC, TK), g = ctx.ground(A.x, A.z), up = seg(t, TC, TC + 0.5), fall = seg(t, TK - 0.06, TE - 0.12);
  a.yaw = m.yaw - 0.9 + 0.9 * c01(u * 6) + TAU * 3 * ease(u) ** 0.9;
  A.y = g + 4.6 * out(up) * (1 - fall * fall); if (!T) { A.x += f.x * 7 * dt * (1 - u); A.z += f.z * 7 * dt * (1 - u); }
  const k = Math.min(2, Math.floor(u * 3.2 + 0.15));
  if (u < 1 && k !== m.k) {
    m.k = k; const last = k === 2, p = V(A.x, A.y + H * 0.55, A.z);
    mfx.slash(p, m.yaw, last ? 6.4 : 4.6, last ? 0.5 : (k ? -0.25 : 0.2), last ? 0.34 : 0.24); ctx.say('swingBig', 0.55, 1.1 + k * 0.1);
    if (T && T.locked) {
      ctx.hit(T, last ? 6 : 2, last, a); fx.big.spark(V(T.pos.x, T.pos.y + H * 0.6, T.pos.z), last ? 7 : 4); ctx.say(last ? 'heavy' : 'hit', last ? 1 : 0.8, 1);
      if (last) { fling(a, T, f, 44, 26, 1.8, ctx); fx.big.impact(p.addScaledVector(f, 3), 8, 0.35); ctx.hitstop(0.1); ctx.shake(0.7); ctx.flash(0.18); } else { ctx.hitstop(0.045); ctx.shake(0.3); }
    }
  }
  if (T && T.locked) { T.pos.y = m.p0.y + 3.4 * out(up); T.pos.x = m.p0.x; T.pos.z = m.p0.z; T.spinX = -0.5 * up; T.override = rocked(k + 1, 1.2); }
  if (t > TK + 0.05 && once('end')) ctx.trailEnd();
  if (t > TE - 0.12 && once('land')) { fx.big.dust(A, 5, 1.2, 6, 2.2); }
  const d = seg(t, TK - 0.05, TK + 0.15), st = ease(seg(t, TE - 0.12, TE));
  a.override = (P) => {                        // leg whips out to the side, the other knee up; then float down upright
    P.bz = -0.28 * (1 - d); P.torso.x = 0.15; P.torso.y = 0.4 * (1 - d); P.legR.x = lerp(-1.65, -0.35, d); P.legR.b = lerp(0.02, 0.9, d); P.legL.x = lerp(-0.1, 0.25, d); P.legL.b = lerp(0.9, 0.5, d) * (1 - st);
    P.armL.x = lerp(0.5, -0.3, d); P.armR.x = lerp(0.3, -0.3, d); P.armL.z = lerp(1.2, 1, d) * (1 - st * 0.7); P.armR.z = -lerp(1.1, 1, d) * (1 - st * 0.7); P.armL.b = P.armR.b = 0.5; P.bob = -0.3 * st;
  };
  if (t < TE) return false;
  if (T && T.locked) fling(a, T, f, 20, 10, 1.5, ctx);
  A.y = g; finish(a, m); return true;
}

// ---------- 2: Ghost Kick ----------
// Stomp, sprint them down, rake them across the front, slip behind and kick them back the way you came.
// Press it again while they're still flying to vanish once more and axe-kick them into the floor.
function stepGhost(m, a, dt, ctx, once) {
  if (m.second) return stepGhost2(m, a, dt, ctx, once);
  const { fx, mfx, awk, H } = ctx, t = m.t, A = a.pos, T = m.T, f = m.f, TV = 0.14;
  if (once('stomp')) {
    mfx.blast(A, 12); mfx.beam(a.f.spin, 0.2, 9, true, 0.01); fx.big.dust(A, 8, 2, 15, 3.4); fx.ring(A, 10, 0.35, 0xffffff); ctx.shake(0.4); ctx.flash(0.12);
    m.to = T ? T.pos.clone() : A.clone().addScaledVector(f, 20); m.run = Math.min(0.9, Math.max(0.5, Math.hypot(m.to.x - A.x, m.to.z - A.z) / 34)); m.ph = 0.2; m.step = 0;
  }
  const TA = TV + m.run, TS = TA + 0.22, TC = TS + 0.3, TK = TC + 0.1, TE = TK + 0.5;
  if (t < TV) { const u = seg(t, 0, TV); a.override = (P) => { P.bob = -1 * u; P.torso.x = 0.7 * u; P.legL.x = -1.1 * u; P.legR.x = 0.9 * u; P.armL.x = P.armR.x = 0.8 * u; P.armL.z = 0.3; P.armR.z = -0.3; }; return false; }
  if (t < TA) {                                // flat-out sprint: full strides, chest low, arms swept back
    if (once('go')) { ctx.trail(a, 'legR', 1.5); ctx.trail2(a, 'legL', 1.5); fx.glow(a.f.spin, m.run, 2.2); }
    const u = seg(t, TV, TA), k = lerp(u, u * u, 0.35), ox = A.x, oz = A.z; A.x = lerp(m.a0.x, m.to.x - f.x * 3.1, k); A.z = lerp(m.a0.z, m.to.z - f.z * 3.1, k); A.y = ctx.ground(A.x, A.z);
    m.ph += dt * 5.2; const n = Math.floor(m.ph * 2);
    if (n !== m.step) { m.step = n; fx.big.dust(A, 2, 0.8, 5, 2.4); fx.ring(A, 3.4, 0.2, PALE); ctx.say('step', 0.5, 1.1); for (let i = 0; i < 2; i++) awk.streak(V(A.x - f.x * 3 + f.z * (i ? 1.3 : -1.3), A.y + 1.4 + i * 1.6, A.z - f.z * 3 - f.x * (i ? 1.3 : -1.3)), f.clone().negate(), 9, 0.3, 0.2, 0x7a45ff); }
    const pose = (P) => { a.f.style.move(P, a.f.dims.legTop, m.ph, 34, 1, t); P.bx = 0.3; P.torso.x = 0.5; P.head.x = -0.55; const s = Math.sin(m.ph * TAU); P.armL.x = 1.25 + 0.22 * s; P.armR.x = 1.25 - 0.22 * s; P.armL.z = 0.34; P.armR.z = -0.34; P.armL.b = P.armR.b = 0.25; P.armL.y = P.armR.y = 0; };
    pose.run = true; a.override = pose; if (T) T.override = rocked(0, 0.25); ctx.cine(look(V(A.x + f.x * 2, 0, A.z + f.z * 2), A.y + 3.1, m.yaw + Math.PI + 0.95 * m.side, 0.13, 13, 68)); return false;   // camera runs alongside
  }
  if (t < TS) {                                // skid in and rake across the front
    if (once('rake')) {
      ctx.trailEnd(); ctx.trail(a, 'armR', 2.2); const p = V(m.to.x - f.x * 0.9, A.y + H * 0.58, m.to.z - f.z * 0.9); mfx.slash(p, a.yaw, 8.5, -0.75, 0.34); awk.claws(p, -0.7, 14, 1, 0.3, 4, 1.15, 0x8a3dff); fx.big.dust(A, 5, 1.6, 10, 2.8); ctx.say('swingBig', 0.8, 1.2);
      if (T) { ctx.hit(T, 4, false, a); fx.big.spark(p, 5, 0xd9b0ff); fx.burst(p, 12, 18, PURPLE, 4); ctx.hitstop(0.07); ctx.shake(0.45); ctx.say('hit', 1, 0.9); }
    }
    const u = out(seg(t, TA, TA + 0.11)), e = seg(t, TA + 0.13, TS); A.x = m.to.x - f.x * 3; A.z = m.to.z - f.z * 3; A.y = ctx.ground(A.x, A.z); if (T) T.override = rocked(1, 1.15);
    a.override = (P) => { P.bob = -0.55; P.by = lerp(0.6, -0.65, u); P.torso.x = 0.35; P.torso.y = lerp(0.55, -0.6, u); P.head.y = lerp(-0.8, 0.9, u); P.armR.x = lerp(-2.7, -0.75, u); P.armR.z = lerp(-0.5, 0.65, u); P.armR.b = 0.1; P.armR.pz = 0.4 * u; P.armL.x = 0.7; P.armL.z = 0.7; P.armL.b = 0.6; P.legL.x = -0.95; P.legR.x = 0.95; P.bob -= 0.2 * e; };
    return false;
  }
  if (once('appear')) { ctx.cine(null); ctx.trailEnd(); fx.ring(A, 6, 0.25, PALE); fx.burst(V(A.x, A.y + 2.6, A.z), 10, 12, PURPLE); ctx.say('dash', 0.6, 1.4); }
  // slip around them in a half circle, always facing in
  const w = ease(seg(t, TS, TC)) * Math.PI * m.side, c = Math.cos(w), s = Math.sin(w), q = V(-f.x * c - f.z * s, 0, -f.z * c + f.x * s), r = T ? 3 : 2;
  if (t < TK + 0.05) { A.x = m.to.x + q.x * r; A.z = m.to.z + q.z * r; A.y = ctx.ground(A.x, A.z); a.yaw = Math.atan2(-q.x, -q.z); }
  if (T && T.locked) { T.yaw = m.yaw + Math.PI - w * 0.6; T.override = rocked(t > TS + 0.15 ? 0 : 1, 0.7); }
  if (t < TC) { m.ph += dt * 4.6; const pose = (P) => { a.f.style.move(P, a.f.dims.legTop, m.ph, 30, 0.6, t); P.bz = 0.26 * m.side; P.torso.x = 0.45; P.armL.x = 0.5; P.armR.x = 0.6; P.armL.z = 0.6; P.armR.z = -0.6; P.armL.b = P.armR.b = 0.7; }; pose.run = true; a.override = pose; return false; }
  if (once('wind')) { ctx.trail(a, 'legR', 2.2); fx.glow(a.f.spin, 0.2, 2.6); }
  const kick = V(-q.x, 0, -q.z);
  if (t >= TK && once('kick')) {
    const p = V(m.to.x, A.y + H * 0.5, m.to.z); m.yaw = a.yaw;
    mfx.slash(p, a.yaw, 10.5, 0.42, 0.42); mfx.slash(V(p.x, p.y + 0.6, p.z), a.yaw + 0.5, 8, 0.75, 0.34, 0x5a3cff); fx.burst(p, 26, 24, PURPLE, 6); fx.ring(p, 9, 0.3, PURPLE);
    ctx.say('swingBig', 0.8, 0.9);
    if (T) { ctx.hit(T, 6, true, a); fling(a, T, kick, 40, 30, 2.4, ctx); fx.big.impact(p, 9, 0.35, 0xd9b0ff); ctx.hitstop(0.11); ctx.shake(0.9); ctx.flash(0.2); ctx.say('heavy', 1, 1.05); m.landed = true; }
  }
  const u = seg(t, TC, TK), sp = seg(t, TK - 0.06, TK + 0.22), rec = ease(seg(t, TE - 0.3, TE));
  if (t >= TK) a.yaw = m.yaw + TAU * out(sp);   // carried round by the kick, down into a low crouch
  if (t > TK + 0.12 && once('end')) ctx.trailEnd();
  a.override = (P) => { const o = 1 - rec, k = 1 - sp; P.bob = lerp(-0.6, -1.25, sp) * o; P.bz = -0.3 * k; P.torso.x = lerp(-0.2, 0.75, sp) * o; P.torso.y = lerp(-0.6, 0.5, u) * k; P.legR.x = lerp(lerp(0.9, -1.75, out(u)), 0.95, sp) * o; P.legR.b = 0.02; P.legL.x = lerp(0.1, -1.25, sp) * o; P.armL.x = lerp(0.6, -0.5, sp) * o; P.armR.x = 0.7 * o; P.armL.z = 0.9 * o; P.armR.z = -1 * o; P.armL.b = P.armR.b = 0.4; };
  if (t < TE) return false;
  if (T && T.locked) fling(a, T, kick, 20, 10, 1.4, ctx);
  finish(a, m); return true;
}
function stepGhost2(m, a, dt, ctx, once) {
  const { fx, mfx, H } = ctx, t = m.t, A = a.pos, T = m.T, TA = 0.14, TK = 0.42, TH = 0.5, TE = 0.92;
  if (once('stomp')) { mfx.blast(A, 8); fx.ring(A, 8, 0.3, 0xffffff); m.h = Math.max(5.5, T.pos.y - ctx.ground(T.pos.x, T.pos.z) + 1.5); m.X = T.pos.clone(); m.ty = T.pos.y; }
  const X = m.X, g = ctx.ground(X.x, X.z), f = m.f;
  a.f.root.visible = t >= TA;
  if (t < TA) { T.pos.y = lerp(m.ty, g + m.h, out(t / TA)); T.spinX = 0; T.lie = 0.6; T.override = limp; return false; }
  if (once('appear')) { fx.burst(V(X.x, g + m.h + 4, X.z), 12, 14, PURPLE); mfx.coil(a.f.spin, TK - TA, 0.8); ctx.trail(a, 'legR', 2.4); ctx.say('rise', 0.6, 1.2); }
  if (t < TK) {                                // hang above them, one full front flip, heel up
    const u = seg(t, TA, TK); A.set(X.x - f.x * 1.6, g + m.h + 3.2, X.z - f.z * 1.6); a.spinX = TAU * ease(u); T.pos.set(X.x, g + m.h, X.z); T.lie = 0.8;
    a.override = (P) => { P.legR.x = lerp(-0.8, -2.7, u); P.legR.b = 0.1; P.legL.x = -0.5; P.legL.b = 1.5; P.torso.x = 0.3 - 0.5 * u; P.armL.z = 1; P.armR.z = -1; P.armL.b = P.armR.b = 0.5; }; return false;
  }
  if (t < TH) { const u = seg(t, TK, TH); A.y = g + (m.h + 3.2) * (1 - u * u) + 0.5 * u; T.pos.y = g + m.h * (1 - u * u); T.lie = 1; a.spinX = 0; a.override = (P) => { P.legR.x = lerp(-2.7, -0.8, out(u)); P.legR.pz = 0.35; P.legL.x = 0.4; P.legL.b = 1.1; P.torso.x = lerp(-0.2, 0.4, u); P.armL.z = 1.2; P.armR.z = -1.2; }; return false; }
  if (once('slam')) {
    ctx.trailEnd(); const p = V(X.x, g, X.z); ctx.hit(T, 8, true, a); splash(a, p, 7, 3, T, ctx);
    mfx.slash(V(p.x, g + 3, p.z), m.yaw, 8, Math.PI / 2, 0.3); mfx.shock(p, 15, 0.45); fx.ring(p, 13, 0.4, 0xffffff); fx.big.impact(V(p.x, g + 1, p.z), 11, 0.4); fx.big.whirl(p, 14, 0.4); ctx.slam(p, 4.4, 0.8); fx.big.craterRocks(p, 10, 3.8, 7); fx.debris(p, 16, 0.9); fx.cracks(p, 1.4); fx.big.dust(p, 9, 3, 15, 3.6); fx.burst(V(p.x, g + 1, p.z), 20, 18, PURPLE, 9);
    ctx.shake(0.95); ctx.hitstop(0.11); ctx.flash(0.25);
  }
  const o = 1 - ease(seg(t, TE - 0.28, TE)); A.y = ctx.ground(A.x, A.z); T.lie = 1; T.pos.y = ctx.ground(X.x, X.z) + Math.sin(Math.PI * seg(t, TH, TH + 0.3)) * 0.9;
  a.override = (P) => { P.bob = -0.8 * o; P.torso.x = 0.45 * o; P.legR.x = -0.95 * o; P.legL.x = 0.75 * o; P.armL.z = 0.1 + 0.9 * o; P.armR.z = -0.1 - 0.9 * o; P.armL.b = P.armR.b = 0.5; };
  if (t < TE) return false;
  floor(a, T, ctx); finish(a, m); return true;
}
const whiff = (m, a, ctx, once) => {           // reached for someone and got nobody
  const u = c01(m.t / 0.42); a.pos.copy(m.a0).addScaledVector(m.f, 7 * out(u)); a.pos.y = ctx.ground(a.pos.x, a.pos.z);
  a.override = (P) => { P.armR.x = P.armL.x = -1.6; P.armR.z = 0.25; P.armL.z = -0.25; P.torso.x = 0.3; P.legL.x = -0.4; P.legR.x = 0.5; };
  if (once('g')) ctx.fx.glow(a.f.hand.R, 0.4, 1.2);
  if (m.t < 0.42) return false; finish(a, m); return true;
};
// back flip off a slam, one knee down, stand up
function bounceOff(m, a, t, T1, T2, TE, X, ctx, once) {
  const A = a.pos, f = m.f;
  if (t < T2) {
    const u = seg(t, T1, T2); a.yaw = m.yaw; a.spinX = Math.PI + Math.PI * ease(u); A.x = X.x - f.x * 4.4 * ease(u); A.z = X.z - f.z * 4.4 * ease(u); A.y = ctx.ground(A.x, A.z) + 0.6 * (1 - u) + 6 * Math.sin(Math.PI * u);
    a.override = (P) => { P.legL.x = P.legR.x = -1.2; P.legL.b = P.legR.b = 1.2; P.armL.x = P.armR.x = -0.9; P.armL.z = 0.45; P.armR.z = -0.45; P.torso.x = 0.3; }; return;
  }
  if (once('land')) { ctx.fx.big.dust(A, 6, 1.5, 5, 2.6); ctx.fx.ring(A, 3.5, 0.3, PALE); ctx.shake(0.3); }
  const o = 1 - ease(seg(t, T2 + (TE - T2) * 0.45, TE)); a.spinX = 0; A.y = ctx.ground(A.x, A.z);
  a.override = (P) => { P.bob = -o; P.torso.x = 0.55 * o; P.head.x = -0.35 * o; P.legL.x = -1.45 * o; P.legR.x = 1.25 * o; P.armR.x = -0.35 * o; P.armR.z = 0.15 * o; P.armL.x = -0.6 * o; P.armL.z = 0.5 * o; P.armL.b = 0.5; };
}

// ---------- 3: Dragon Sling ----------
// Low sweep into a grab, spiral up with them inside purple and white rings, flip upside down at the top,
// feet trailing dragon fire, and drop.
function stepSling(m, a, dt, ctx, once) {
  const { fx, mfx, H } = ctx, t = m.t, A = a.pos, T = m.T, f = m.f; if (!T) return whiff(m, a, ctx, once);
  const TG = 0.2, TU = 0.74, TF = TU + 0.12, TI = TF + (0.15), TL = TI + 0.36, TE = TL + 0.36, top = 13;
  if (!m.X) { m.X = m.a0.clone().addScaledVector(f, 3); m.X.y = 0; }
  const X = m.X, g = m.gx === undefined ? (m.gx = ctx.ground(X.x, X.z)) : m.gx;
  if (t < TG) {                                // sweep in, purple foot
    if (once('charge')) { ctx.trail(a, 'legR', 1.8); fx.glow(a.f.spin, 0.2, 2); fx.big.dust(A, 4, 1.2, 6, 2); }
    const u = t / TG; A.x = lerp(m.a0.x, X.x, ease(u)); A.z = lerp(m.a0.z, X.z, ease(u)); A.y = g; a.yaw = m.yaw + TAU * ease(u);
    const k = 1 - Math.exp(-dt * 20); T.pos.x = lerp(T.pos.x, X.x + f.x * 1.6, k); T.pos.z = lerp(T.pos.z, X.z + f.z * 1.6, k); T.override = rocked(0, 0.7);
    a.override = (P) => { P.bob = -1 * Math.sin(Math.PI * u); P.torso.x = 0.6; P.legR.x = -1.5; P.legR.b = 0.05; P.legL.x = 0.3; P.armL.z = 0.9; P.armR.z = -0.9; P.armL.x = -0.8; P.armR.x = -0.8; };
  } else if (t < TU) {                         // spiral up together
    if (once('launch')) { ctx.hit(T, 5, false, a); mfx.coil(a.f.spin, TF - TG, 1); fx.ring(X, 7, 0.32, PALE); fx.big.whirl(X, 9, 0.4); fx.big.dust(X, 7, 2, 9, 3); ctx.shake(0.4); ctx.hitstop(0.05); }
    const u = seg(t, TG, TU), h = top * (lerp(u, out(u), 0.5)); a.yaw = m.yaw + u * TAU * (3);
    A.set(X.x, g + h + 1.6 * c01(u * 4), X.z); T.pos.set(X.x + Math.sin(a.yaw) * 1.1, g + h, X.z + Math.cos(a.yaw) * 1.1); T.yaw = a.yaw + Math.PI; T.spinX = Math.PI * ease(c01(u * 1.8)); T.lie = 0; T.override = limp;
    a.override = (P) => { P.bx = 0.2; P.torso.x = 0.5; P.armL.x = P.armR.x = -1.1; P.armL.z = -0.4; P.armR.z = 0.4; P.armL.b = P.armR.b = 0.9; P.legL.x = -1.25; P.legR.x = -0.2; P.legL.b = 1.2; P.legR.b = 0.7; P.legL.z = 0.3; P.legR.z = -0.35; };
    if (u > 0.5 && once('end')) ctx.trailEnd();
  } else if (t < TI) {                         // over the top, then down head first
    if (once('hang')) { mfx.beam(a.f.spin, TI - TU + 0.03, 7, false, 2.2); ctx.slowmo(0.1, 0.5); }
    if (t > TF && once('dive')) { mfx.beam(a.f.spin, TI - TF + 0.06, 20, true, 2.8); fx.speedLines(a.f.spin, 0.2); }
    const u = ease(seg(t, TU, TF)), d = seg(t, TF, TI), h = lerp(top, 0, d ** 1.7); a.spinX = Math.PI * u; a.yaw = m.yaw;
    A.set(X.x, g + h + lerp(1.6, 1.1, d), X.z); T.pos.set(X.x + f.x * 0.9, g + h, X.z + f.z * 0.9); T.yaw = m.yaw + Math.PI; T.spinX = Math.PI; T.lie = 0; T.override = limp; a.override = dive;
  } else {
    if (once('impact')) {
      const p = V(X.x, g, X.z); ctx.hit(T, 15, true, a); crater(p, g, 1.05, ctx, false); splash(a, p, 9, 4, T, ctx); ctx.slowmo(0.35, 0.35);
    }
    T.spinX = 0; T.lie = 1; T.pos.set(X.x, ctx.ground(X.x, X.z), X.z); T.override = limp; bounceOff(m, a, t, TI, TL, TE, X, ctx, once);
  }
  // behind and above him, the way the player sees it
  if (t < TE - 0.14) { const after = t > TI, h = A.y - g; ctx.cine(look(X, after ? g + 2.4 : g + h * 0.95 + 2.6, m.camYaw, after ? 0.42 : t < TG ? 0.4 : 0.62 - 0.25 * seg(t, TF, TI), after ? (20) : 15 + h * 0.16, after ? 66 : 64)); } else ctx.cine(null);
  if (t < TE) return false;
  floor(a, T, ctx); finish(a, m); return true;
}

// ---------- 4: Sky Drop ----------
// Elbow, slip past them, low sweep, kick up from a handstand, spring off your hands into the sky,
// catch them, and come down head first inside a whirlwind.
function stepDrop(m, a, dt, ctx, once) {
  const { fx, mfx, H } = ctx, t = m.t, A = a.pos, T = m.T, f = m.f, aw = m.aw; if (!T) return whiff(m, a, ctx, once);
  const T1 = 0.16, T2 = 0.46, T3 = 0.8, T4 = 1.3, T5 = 1.95, T6 = 2.3, TI = aw ? 3.25 : 3.1, TL = TI + 0.38, TE = TL + 0.36, top = aw ? 78 : 52;
  if (!m.X) { m.X = m.p0.clone(); m.X.y = 0; m.gx = ctx.ground(m.X.x, m.X.z); }
  const X = m.X, g = m.gx, r = V(f.z, 0, -f.x).multiplyScalar(m.side);
  if (t < T1) {                                // step in, elbow across the body
    const u = out(t / T1); A.x = lerp(m.a0.x, X.x - f.x * 2.7, u); A.z = lerp(m.a0.z, X.z - f.z * 2.7, u); A.y = ctx.ground(A.x, A.z); T.override = rocked(0, 0.3);
    if (once('charge')) fx.glow(a.f.hand.R, 0.3, 2.6);
    a.override = (P) => { P.torso.y = lerp(-0.7, 0.75, u); P.torso.x = 0.3; P.armR.x = -1.35; P.armR.b = 1.5 * (1 - u * 0.4); P.armR.z = 0.5 * u; P.armL.x = 0.4; P.armL.b = 1; P.legL.x = -0.7; P.legR.x = 0.6; P.bob = -0.35; };
  } else if (t < T2) {                         // the hit turns them; slip past on one side
    if (once('elbow')) { ctx.hit(T, aw ? 6 : 3, false, a); const p = V(X.x - f.x, g + H * 0.62, X.z - f.z); fx.big.spark(p, 4.5, 0xc59cff); mfx.slash(p, m.yaw, 3.4, 0.3, 0.2); ctx.hitstop(0.06); ctx.shake(0.3); ctx.say('hit', 0.9, 0.85); }
    const u = ease(seg(t, T1, T2)), w = Math.PI * u, c = Math.cos(w), s = Math.sin(w); A.x = X.x - f.x * 2.7 * c + r.x * 2.4 * s; A.z = X.z - f.z * 2.7 * c + r.z * 2.4 * s; A.y = ctx.ground(A.x, A.z);
    a.yaw = m.yaw + Math.PI * u * -m.side; T.yaw = m.yaw + Math.PI + 0.9 * u; T.override = rocked(1, 1);
    a.override = (P) => { P.bob = -0.5 - 0.3 * u; P.torso.x = 0.45; P.torso.y = 0.5 * (1 - u); P.legL.x = -0.8; P.legR.x = 0.7; P.armL.z = 0.6; P.armR.z = -0.6; P.armL.b = P.armR.b = 0.9; };
  } else if (t < T3) {                         // crouch and sweep the floor, foot on fire
    if (once('sweep')) { ctx.trail(a, 'legR', 2); ctx.say('swingBig', 0.5, 0.9); }
    const u = seg(t, T2, T3); a.yaw = m.yaw + Math.PI + TAU * ease(u); T.override = rocked(1, 0.8); if (u > 0.4 && once('low')) mfx.slash(V(A.x, A.y + 0.9, A.z), a.yaw, 4.4, 0, 0.26);
    a.override = (P) => { P.bob = -1.5; P.torso.x = 0.75; P.legL.x = -1.5; P.legR.x = -1.45; P.legR.b = 0.02; P.legR.z = -0.5; P.armL.x = -0.5; P.armR.x = 0.6; P.armL.z = 0.6; P.armR.z = -0.8; P.head.x = -0.4; };
  } else if (t < T4) {                         // drop onto the hands and kick straight up
    if (once('up')) {
      ctx.trailEnd(); ctx.hit(T, aw ? 8 : 4, true, a); const p = V(X.x, g + 4.6, X.z); fx.big.impact(p, 9, 0.45, 0x9a7cff); fx.big.spark(p, 8, 0xffffff); mfx.beam(a.f.spin, 0.4, 11, false, 2.6); fx.burst(p, 24, 20, 0x7a5cff, 12); fx.ring(X, 8, 0.35, PALE); fx.big.dust(X, 6, 2, 9, 2.6);
      ctx.hitstop(0.09); ctx.shake(0.7); ctx.flash(0.2); ctx.say('heavy', 0.9, 1.2);
    }
    const u = seg(t, T3, T4), k = out(c01(u * 3)); A.x = lerp(A.x, X.x - f.x * 0.3, 1 - Math.exp(-dt * 18)); A.z = lerp(A.z, X.z - f.z * 0.3, 1 - Math.exp(-dt * 18)); A.y = g - 0.35; a.yaw = m.yaw; a.spinX = -Math.PI * k;
    T.pos.set(X.x, g + 2.4 + 5.6 * out(c01(u * 1.7)), X.z); T.lie = 0.7 * k; T.spinX = 0; T.override = limp;
    a.override = (P) => { const c = ease(seg(t, T4 - 0.2, T4 - 0.02)); P.armL.x = P.armR.x = -2.9; P.armL.z = 0.35; P.armR.z = -0.35; P.armL.b = P.armR.b = 0.25 + 0.5 * c; P.legR.x = lerp(0, -0.9, c) - 0.15; P.legL.x = lerp(-0.9 * (1 - k), -0.9, c); P.legL.b = P.legR.b = 1.4 * c; P.head.x = 0.35; };
  } else if (t < T5) {                         // spring off the hands: both of them into the sky
    if (once('spring')) {
      const p = V(X.x, g + 5, X.z); ctx.hit(T, aw ? 8 : 4, true, a); fx.big.impact(p, 16, 0.55); mfx.blast(X, 13); mfx.shock(X, 16, 0.4); mfx.beam(a.f.spin, 0.5, 4, false, 1.4); fx.big.dust(X, 10, 3, 16, 4); ctx.flash(0.85); ctx.shake(1); ctx.hitstop(0.08); ctx.slam(V(X.x, 0, X.z), 3.4, 0.6); if (aw) fx.big.lightning(X, 4, 6);
      mfx.coil(T.f.spin, 0.5, 0.9);
    }
    const u = seg(t, T4, T5), e = out(u); T.pos.y = g + 8 + (top - 8) * e; T.spinX = -TAU * 2 * e; T.lie = 0; A.set(X.x - f.x * 1.2 * e, g + (top + 1.5) * ease(c01(u * 1.15)) , X.z - f.z * 1.2 * e); a.spinX = -Math.PI - Math.PI * ease(c01(u * 1.6));
    a.override = (P) => { P.armL.x = P.armR.x = lerp(-2.9, 0.5, c01(u * 3)); P.armL.z = 0.35; P.armR.z = -0.35; P.legL.x = 0.15; P.legR.x = 0.05; P.legR.b = 0.5; P.torso.x = -0.1; P.head.x = -0.3; };
  } else if (t < TI) {
    if (t < T6) {                              // catch them and roll over
      if (once('hang')) { fx.glow(a.f.hand.L, 0.35, 3); fx.glow(a.f.hand.R, 0.35, 3); fx.ring(X, 0.1, 0.01, PALE); ctx.slowmo(0.14, 0.5); if (aw) mfx.spirit(V(X.x, g + top + 9, X.z), V(X.x, g + top + 3, X.z), 0.9, 9, 20, ctx.camRight(f)); }
      const u = ease(seg(t, T5, T6)); A.set(X.x - f.x * 1.2 * (1 - u * 0.6), g + top + 1.5 + Math.sin(Math.PI * u) * 1.2, X.z - f.z * 1.2 * (1 - u * 0.6)); a.spinX = Math.PI * u; T.pos.set(X.x + f.x * 0.5, g + top, X.z + f.z * 0.5); T.spinX = Math.PI * u; T.yaw = m.yaw;
    } else {                                   // the whirlwind
      if (once('gale')) { mfx.gale(a.f.spin, TI - T6 + 0.04, aw ? 24 : 16, aw ? 0xc79bff : 0xe9e6f2); ctx.say('rise', 0.9, 0.7); }
      if (t > TI - 0.3 && once('gale2')) { ctx.say('dash', 1, 0.7); mfx.beam(a.f.spin, 0.32, 22, true, aw ? 4.4 : 3); }
      const u = seg(t, T6, TI), h = top * (1 - u ** 1.75); a.yaw = m.yaw + u * 30; a.spinX = Math.PI; A.set(X.x, g + h + 1.2, X.z); T.pos.set(X.x + Math.sin(a.yaw) * 0.7, g + h, X.z + Math.cos(a.yaw) * 0.7); T.yaw = a.yaw; T.spinX = Math.PI;
    }
    T.lie = 0; T.override = limp; a.override = dive;
  } else {
    if (once('impact')) { const p = V(X.x, g, X.z); ctx.hit(T, aw ? 34 : 16, true, a); crater(p, g, aw ? 1.8 : 1.25, ctx, aw); mfx.blast(p, aw ? 26 : 17, aw ? 0xe4ccff : 0xffffff); splash(a, p, aw ? 24 : 12, aw ? 14 : 5, T, ctx); ctx.slowmo(0.45, 0.35); }
    T.spinX = 0; T.lie = 1; T.yaw = m.yaw + Math.PI; T.pos.set(X.x, ctx.ground(X.x, X.z), X.z); T.override = limp; bounceOff(m, a, t, TI, TL, TE, X, ctx, once);
  }
  // on the floor: your own camera. In the sky: looking down on them with the ground rushing up
  const h = A.y - g;
  if (t < T4) ctx.cine(look(X, g + 3.6, m.camYaw, 0.3, 14.5, 66));
  else if (t < T5) ctx.cine(look(X, g + h * 0.9 + 3, m.camYaw, lerp(0.25, 0.75, seg(t, T4, T5)), 17, 70));
  else if (t < TI) ctx.cine(look(X, g + h + 1, m.camYaw, lerp(0.8, 1.12, seg(t, T5, T6 + 0.2)), aw ? 25 : 19, 72));
  else if (t < TE - 0.14) ctx.cine(look(X, g + 2, m.camYaw, 0.6, aw ? 32 : 25, 68)); else ctx.cine(null);
  if (t < TE) return false;
  floor(a, T, ctx); finish(a, m); return true;
}
