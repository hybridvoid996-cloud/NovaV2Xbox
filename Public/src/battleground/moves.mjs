// Dragon Slayer's four moves, his awakening, and the five stronger moves he has while awakened.
// Each step function returns true when the move is over.
// ctx = { fx, mfx, H, others, say, hit(target, dmg, big, by), shake, hitstop, flash, slowmo, cine, impact, slam, ground, trail, trail2, trailEnd, camRight }
import * as THREE from '/vendor/three/three.module.min.js';
import { PURPLE, PALE } from './fx.mjs?v=15';
import { c01, ease, out, lerp, seg, V, TAU, DOWN, hold, fling, floor, splash, crater, base, finish, look, rocked, limp, dive } from './move-util.mjs?v=3';
import { stepWall, stepClaws, stepMaw, stepAwaken } from './moves-awake.mjs?v=14';
import { stepGhost, stepSling } from './moves-spin.mjs?v=6';
import { stepBreath, stepExtract } from './moves-breath.mjs?v=5';
import { stepFinish, FIN_DMG } from './moves-finish.mjs?v=6';
import { GAROKU_MOVES, GAROKU_AWAKE, GAROKU_STEP } from './moves-garoku.mjs?v=35';
import { GALAXY_STEP } from './moves-galaxy.mjs?v=14';
import { stepGarokuFinish } from './moves-garoku-finish.mjs?v=5';
import { GALE_MOVES, GALE_AWAKE, GALE_STEP, stepGaleFinish } from './moves-gale.mjs?v=30';
import { EMBER_MOVES, EMBER_AWAKE, EMBER_STEP, stepEmberFinish } from './moves-ember.mjs?v=29';
import { RIFT_MOVES, RIFT_AWAKE, RIFT_STEP, stepRiftFinish } from './moves-rift.mjs?v=14';
import { WATER_MOVES, WATER_AWAKE, WATER_STEP, stepWaterFinish } from './moves-water.mjs?v=5';
import { STONE_MOVES, STONE_AWAKE, STONE_STEP, stepStoneFinish } from './moves-stone.mjs?v=4';
import { HOOK_MOVES, HOOK_AWAKE, HOOK_STEP, stepHookFinish } from './moves-hook.mjs?v=4';
export { DOWN, FIN_DMG };

// chase = how far it goes after someone who's knocked down or still flying back (only moves that don't need them standing).
// cd = seconds to recharge, miss = recharge when it hits nobody, range = how far it looks for someone
// floor = also works on someone lying on the ground
// wakes = how many times he has to have awakened before he can use it. Using it starts the count again
// free = he goes for it whether or not anyone is there (aim is only who he heads for). full = always costs the whole recharge
export const MOVES = [
  { kind: 'flurry', name: 'Fang Flurry', cd: 9, miss: 4, range: 8 },
  { kind: 'ghost', name: 'Ghost Kick', cd: 11, miss: 4, range: 70, twice: 3, free: true },
  { kind: 'sling', name: 'Dragon Sling', cd: 12, miss: 12, range: 30, stat: 'slings', free: true, full: true },
  { kind: 'drop', name: 'Sky Drop', cd: 18, miss: 3, range: 8, floor: true },
];
export const AWAKE_MOVES = [
  { kind: 'wall', name: 'Cliff Breaker', cd: 9, miss: 9, range: 24, free: true, full: true },
  { kind: 'claws', name: 'Hundred Fangs', cd: 10, miss: 4, range: 60, free: true },
  { kind: 'maw', name: 'Dragon Maw', cd: 16, miss: 4, range: 15 },
  { kind: 'breath', name: 'Last Breath', cd: 24, miss: 14, range: 34 },
  { kind: 'extract', name: 'Dragon Extract', cd: 30, miss: 4, range: 48, wakes: 3 },
];
// what each fighter has on 1 to 4 (and 5): [normal, awakened]
export const KITS = { dragon: [MOVES, AWAKE_MOVES], garoku: [GAROKU_MOVES, GAROKU_AWAKE], gale: [GALE_MOVES, GALE_AWAKE], ember: [EMBER_MOVES, EMBER_AWAKE], rift: [RIFT_MOVES, RIFT_AWAKE], water: [WATER_MOVES, WATER_AWAKE], stone: [STONE_MOVES, STONE_AWAKE], rusty: [HOOK_MOVES, HOOK_AWAKE] };
// gain = meter per point of damage dealt. Getting hit gives nothing. punch and speed are the boosts while it lasts
export const AWAKEN = { max: 100, gain: 0.62, time: 30, punch: 1.6, speed: 1.22, heal: 2 };
// flat on the ground right now (not still flying, and not already back on their feet)
export const floored = (t) => t.down > 0 && t.lie > 0.5 && t.grounded && !(t.ko > 0);
// closest fighter in front. Nobody who is down or just got up, so moves can't be chained on someone forever. floor = people on the ground are fine too
export function findTarget(a, list, range, locked, floor = false) {
  let best = null, bd = 1e9; const fx = Math.sin(a.yaw), fz = Math.cos(a.yaw);
  for (const t of list) {
    if (t.ko || t.locked || ((t.down > 0 || t.lie > 0.5) ? !(floor === 2 || floor === 4 ? !(t.ko > 0) : floor === 3 ? t.down > 0 && !(t.ko > 0) && t.pos.y - a.pos.y < 4 : floor && floored(t)) : t.guard > 0)) continue;      // floor 2 = anyone knocked down, still flying or not. 4 = the same, and high up too. 3 = the same, but only low down
    const dx = t.pos.x - a.pos.x, dz = t.pos.z - a.pos.z, d = Math.hypot(dx, dz);
    if (d > range || Math.abs(t.pos.y - a.pos.y) > (floor === 4 ? 14 : 6) || (d > 3 && (dx * fx + dz * fz) / d < 0.25)) continue;
    const s = d - (t === locked ? 100 : 0); if (s < bd) { bd = s; best = t; }
  }
  return best;
}

export function startMove(kind, a, T, aw, camYaw, extra) {
  if (T) { const dx = T.pos.x - a.pos.x, dz = T.pos.z - a.pos.z; if (Math.hypot(dx, dz) > 0.3) a.yaw = Math.atan2(dx, dz); }
  else if (extra && extra.aim) { const dx = extra.aim.pos.x - a.pos.x, dz = extra.aim.pos.z - a.pos.z; if (Math.hypot(dx, dz) > 0.3) a.yaw = Math.atan2(dx, dz); }
  const m = base(a, kind, T, aw); a.vel.set(0, 0, 0); m.camYaw = camYaw; Object.assign(m, extra);
  m.side = Math.sin(camYaw - a.yaw) >= 0 ? 1 : -1;
  if (T && extra && extra.low) m.y0 = T.yaw;
  if (T) { m.lay = T.lie > 0.5 || T.down > 0; m.l0 = T.lie; }      // they were down when he got to them (hold stands them up)
  if (T && !(extra && extra.second)) hold(T, a.yaw + Math.PI); else if (T) { T.locked = true; T.tumble = T.spinX = 0; T.vel.set(0, 0, 0); }
  if (m.lay && (kind === 'grave' || (kind === 'fin' && m.v === 28))) T.lie = m.l0;      // Grave Toss takes them as they lie
  if (T) m.p0 = T.pos.clone(); if (m.more) for (const o of m.more) hold(o, a.yaw + Math.PI);
  return m;
}
// everybody a move has hold of. Most only ever hold one person
export const held = (m) => { const T = m.T || m.target; return T ? m.more ? [T, ...m.more] : [T] : []; };
const STEP = { flurry: stepFlurry, ghost: stepGhost, sling: stepSling, drop: stepDrop, awaken: stepAwaken, wall: stepWall, claws: stepClaws, maw: stepMaw, breath: stepBreath, extract: stepExtract, ...GAROKU_STEP, ...GALAXY_STEP, ...GALE_STEP, ...EMBER_STEP, ...RIFT_STEP, ...WATER_STEP, ...STONE_STEP, ...HOOK_STEP, fin: (m, ...q) => (m.v >= 140 ? stepHookFinish : m.v >= 120 ? stepStoneFinish : m.v >= 100 ? stepWaterFinish : m.v >= 80 ? stepRiftFinish : m.v >= 60 ? stepEmberFinish : m.v >= 40 ? stepGaleFinish : m.v >= 20 ? stepGarokuFinish : stepFinish)(m, ...q) };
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

// ---------- 4: Sky Drop ----------
// Elbow, knee, low sweep, kick up from a handstand, then chase them into the sky: three hits flying circles
// round them at the top, catch them, and come down head first inside a whirlwind. He stays in front the whole way.
function stepDrop(m, a, dt, ctx, once) {
  const { fx, mfx, awk, H } = ctx, t = m.t, A = a.pos, T = m.T, f = m.f, aw = m.aw, w3 = mfx.spin, UP = V(0, 1, 0); if (!T) return whiff(m, a, ctx, once);
  const T1 = 0.18, T2 = 0.46, T3 = 0.82, T4 = 1.3, T5 = 1.95, TA = 2.5, T6 = 2.84, TI = aw ? 3.78 : 3.6, TL = TI + 0.38, TE = TL + 0.36, top = aw ? 78 : 52;
  if (!m.X) { m.X = m.p0.clone(); m.X.y = 0; m.gx = ctx.ground(m.X.x, m.X.z); m.gt = -1; }
  const X = m.X, g = m.gx, every = (d) => { const k = Math.floor(t / d); if (k === m.gt) return false; m.gt = k; return true; };
  if (m.low && t < T3) {                       // they're on the ground: grab them by the chest, haul them up, drive a knee in and duck under
    const TG = 0.2, TU = 0.58, near = out(seg(t, 0, TG)), u = ease(seg(t, TG, TU)), w = seg(t, TU, T3), d = t < TG ? 0.9 : lerp(lerp(0.9, 2.3, u), 2.8, ease(w));
    if (once('charge')) { fx.glow(a.f.hand.R, 0.8, 3); fx.glow(a.f.hand.L, 0.8, 2.4); w3.ghost(a.f, 0.3, 0x7a35ff, 0.7); }
    if (t > TG && once('haul')) { const p = V(X.x, g + 0.6, X.z); fx.big.dust(p, 8, 2, 10, 2.8); fx.ring(p, 8, 0.35, 0xffffff); fx.cracks(p, 0.9); w3.wave(p, UP, 1, 6.5, 0.4, 0xb06bff); w3.wave(V(p.x, g + 1.4, p.z), UP, 5, 1.5, 0.34, 0xffffff, { wait: 0.06, vel: V(0, 12, 0) }); mfx.coil(T.f.spin, 0.45, 0.8); fx.debris(p, 8, 0.6); ctx.trail(a, 'armR', 1.8); ctx.shake(0.35); ctx.say('swingBig', 0.8, 0.8); }
    A.x = t < TG ? lerp(m.a0.x, X.x - f.x * d, near) : X.x - f.x * d; A.z = t < TG ? lerp(m.a0.z, X.z - f.z * d, near) : X.z - f.z * d; A.y = ctx.ground(A.x, A.z); a.yaw = m.yaw; a.spinX = 0;
    const want = m.yaw + Math.PI, turnBy = Math.atan2(Math.sin(want - m.y0), Math.cos(want - m.y0)); T.yaw = m.y0 + turnBy * ease(seg(t, TG * 0.5, TU)); T.lie = 1 - u; T.spinX = -0.95 * ease(w);
    T.pos.set(X.x, m.fin ? g : g + 1.15 * u + (1.42 - 1.15) * w + 0.9 * Math.sin(Math.PI * w), X.z);
    T.override = (P) => { const s = Math.sin(t * 38) * 0.05 * u; P.torso.x = lerp(-0.4, 0.25, u) - 0.6 * w; P.head.x = lerp(-0.4, 0.55, u) - 0.9 * w; P.armL.z = lerp(1.1, 0.35, u) + 0.8 * w; P.armR.z = -P.armL.z; P.armL.x = P.armR.x = lerp(-0.5, -0.15, u) + s; P.armL.b = P.armR.b = 0.5; P.legL.x = lerp(-0.35, 0.25, u) - s; P.legR.x = lerp(0.3, -0.1, u) + s; P.legL.b = 0.6; P.legR.b = 0.4; };
    const c = near * (1 - u), k = Math.sin(Math.PI * seg(t, TU - 0.08, TU + 0.1)), q = ease(seg(t, TU + 0.08, T3));       // c = bent over them, k = the knee, q = dropping low for the handstand
    a.override = (P) => { P.bob = -1.15 * c - 1.4 * q; P.torso.x = 1.0 * c - 0.12 * u * (1 - q) + 0.6 * q; P.torso.y = 0.15 * c; P.head.x = -0.35 * c - 0.3 * q; P.armR.x = lerp(-0.75 * near, -1.5, u) + 0.2 * q; P.armL.x = lerp(-0.6 * near, -1.35, u) + 0.2 * q; P.armR.z = 0.18; P.armL.z = -0.18; P.armR.b = 0.1 + 0.5 * k; P.armL.b = 0.15 + 0.5 * k; P.legL.x = -0.9 * c - 1.7 * k - 1.2 * q; P.legL.b = 0.9 * c + 1.8 * k + 0.7 * q; P.legR.x = 0.65 * c + 0.2 * u * (1 - q) - 1.2 * q; P.legR.b = 0.5 * c + 0.7 * q; P.legL.z = 0.22 * c; P.legR.z = -0.22 * c; };
    if (t > TU && once('knee')) {
      if (m.fin) { T.lie = T.spinX = 0; T.pos.y = g; ctx.trailEnd(); m.next = T; return true; }                             // nearly out: straight into the finisher, now that they're on their feet
      ctx.hit(T, 3, false, a); const p = V(X.x - f.x * 0.8, g + 1.1 + H * 0.45, X.z - f.z * 0.8); fx.big.spark(p, 4.5, 0xd9b8ff); w3.wave(p, f, 0.8, 5, 0.3, 0xb06bff); fx.burst(p, 10, 14, PURPLE, 5); ctx.hitstop(0.06); ctx.shake(0.4); ctx.say('hit', 1, 0.75); ctx.trailEnd();
    }
  } else if (t < T1) {                         // step in, elbow across the body
    const u = out(t / T1); A.x = lerp(m.a0.x, X.x - f.x * 2.7, u); A.z = lerp(m.a0.z, X.z - f.z * 2.7, u); A.y = ctx.ground(A.x, A.z); T.override = rocked(0, 0.3);
    if (once('charge')) { fx.glow(a.f.hand.R, 0.3, 2.6); mfx.spin.ghost(a.f, 0.3, 0x7a35ff, 0.7); }
    a.override = (P) => { P.torso.y = lerp(-0.7, 0.75, u); P.torso.x = 0.3; P.armR.x = -1.35; P.armR.b = 1.5 * (1 - u * 0.4); P.armR.z = 0.5 * u; P.armL.x = 0.4; P.armL.b = 1; P.legL.x = -0.7; P.legR.x = 0.6; P.bob = -0.35; };
  } else if (t < T2) {                         // the elbow lands, and the same step carries a knee into the ribs
    if (once('elbow')) { ctx.hit(T, aw ? 4 : 2, false, a); const p = V(X.x - f.x, g + H * 0.62, X.z - f.z); fx.big.spark(p, 4.5, 0xc59cff); mfx.slash(p, m.yaw, 3.4, 0.3, 0.2); ctx.hitstop(0.05); ctx.shake(0.3); ctx.say('hit', 0.9, 0.85); ctx.trail(a, 'legL', 1.8); }
    const u = seg(t, T1, T2), k = Math.sin(Math.PI * c01(u * 1.15)), K = ease(c01(u * 2.2)); if (u > 0.4 && once('knee')) { ctx.hit(T, aw ? 4 : 1, false, a); const p = V(X.x - f.x * 0.8, g + H * 0.5, X.z - f.z * 0.8); fx.big.spark(p, 5, 0xffffff); w3.wave(p, f, 0.8, 4, 0.28, 0xb06bff); ctx.hitstop(0.045); ctx.shake(0.3); ctx.say('hit', 1, 0.75); }
    A.x = X.x - f.x * lerp(2.7, 2.2, k); A.z = X.z - f.z * lerp(2.7, 2.2, k); A.y = ctx.ground(A.x, A.z) + 0.3 * k; a.yaw = m.yaw;
    T.override = u > 0.4 ? (P) => { P.bob = -0.3; P.torso.x = 0.75; P.head.x = 0.45; P.armL.x = P.armR.x = -0.9; P.armL.b = P.armR.b = 1.1; P.legL.x = 0.3; P.legR.x = -0.15; } : rocked(1, 1);
    a.override = (P) => { P.bob = -0.2; P.bx = -0.14 * K * k; P.torso.x = lerp(0.3, 0.2, K); P.torso.y = lerp(0.75, -0.35, K); P.head.y = 0.3 * K; P.legL.x = lerp(-0.7, -1.65, k); P.legL.b = lerp(0.4, 1.9, k); P.legR.x = 0.25; P.armL.x = lerp(0.4, 0.6, K); P.armR.x = lerp(-1.35, -1.2, K); P.armL.b = 1; P.armR.b = lerp(0.9, 1.3, K); P.armL.z = 0.4; P.armR.z = -0.3; };
  } else if (t < T3) {                         // drop under their guard and sweep both feet away
    if (once('sweep')) { ctx.trail(a, 'legR', 2.2); ctx.say('swingBig', 0.5, 0.9); fx.big.dust(A, 4, 1.5, 7, 2.4); }
    const u = seg(t, T2, T3), e = ease(u), q = c01(u * 4) * 1; a.yaw = m.yaw + TAU * e; A.x = X.x - f.x * 2.8; A.z = X.z - f.z * 2.8; A.y = ctx.ground(A.x, A.z);
    if (u > 0.5 && once('low')) { mfx.slash(V(A.x, A.y + 0.9, A.z), m.yaw, 5.2, 0, 0.3); w3.wave(V(A.x, A.y + 0.5, A.z), UP, 2, 6.5, 0.4, 0xb06bff, { dir: -1 }); fx.big.dust(X, 5, 1.2, 8, 2.4); ctx.shake(0.25); ctx.say('hit', 0.7, 1); }
    const l = ease(seg(u, 0.5, 1)); T.pos.set(X.x, g + 1.5 * Math.sin(Math.PI * 0.6 * l), X.z); T.spinX = -0.95 * l; T.override = (P) => { P.torso.x = lerp(0.75, -0.2, l); P.head.x = 0.4 - 0.7 * l; P.armL.z = 1.2 * l; P.armR.z = -1.2 * l; P.armL.x = P.armR.x = lerp(-0.9, -0.4, l); P.legL.x = lerp(0.3, -0.7, l); P.legR.x = lerp(-0.15, -0.5, l); P.legL.b = P.legR.b = 0.5 * l; };
    a.override = (P) => { P.bob = -1.5 * q; P.torso.x = 0.75 * q; P.legL.x = -1.5 * q; P.legR.x = -1.45 * q; P.legR.b = 0.02; P.legR.z = -0.5 * q; P.armL.x = -0.5; P.armR.x = 0.6; P.armL.z = 0.6; P.armR.z = -0.8; P.head.x = -0.4; };
  } else if (t < T4) {                         // out of the sweep onto the hands, and both feet straight up into them
    const u = seg(t, T3, T4), k = ease(c01(u / 0.42)), hit = u > 0.3, v = out(seg(u, 0.3, 0.85));
    if (hit && once('up')) {
      ctx.trailEnd(); ctx.hit(T, aw ? 6 : 3, true, a); const p = V(X.x, g + 4.6, X.z); fx.big.impact(p, 9, 0.45, 0x9a7cff); fx.big.spark(p, 8, 0xffffff); mfx.beam(a.f.spin, 0.4, 11, false, 2.6); fx.burst(p, 24, 20, 0x7a5cff, 12); fx.ring(X, 8, 0.35, PALE); fx.big.dust(X, 6, 2, 9, 2.6); w3.wave(p, UP, 1.5, 8, 0.4, 0xffffff); w3.wave(V(p.x, p.y + 2, p.z), UP, 1, 5.5, 0.42, 0x9a4dff, { wait: 0.05, vel: V(0, 14, 0) });
      ctx.hitstop(0.09); ctx.shake(0.7); ctx.flash(0.2); ctx.say('heavy', 0.9, 1.2);
    }
    const d = lerp(2.8, 0.5, k); A.x = X.x - f.x * d; A.z = X.z - f.z * d; A.y = g - 0.35 * k; a.yaw = m.yaw; a.spinX = -Math.PI * k;
    T.pos.set(X.x, g + 1.42 + 6.6 * v, X.z); T.lie = 0.7 * v; T.spinX = -0.95 * (1 - v); T.override = limp;
    a.override = (P) => { const c = ease(seg(t, T4 - 0.17, T4 - 0.02)), n = 1 - k; P.bob = -1.2 * n * (1 - u * 2.3); P.torso.x = 0.5 * n; P.armL.x = P.armR.x = lerp(-1.2, -2.9, k); P.armL.z = 0.35; P.armR.z = -0.35; P.armL.b = P.armR.b = 0.25 + 0.5 * c; P.legR.x = lerp(lerp(-1.4, -0.15, k), -1.05, c); P.legL.x = lerp(lerp(-1.5, -0.1, k), -1, c); P.legL.b = P.legR.b = lerp(0.9 * n, 1.4, c); P.head.x = 0.35; };
  } else if (t < T5) {                         // spring off the hands: both of them into the sky
    if (once('spring')) {
      const p = V(X.x, g + 5, X.z); ctx.hit(T, aw ? 6 : 2, true, a); fx.big.impact(p, 16, 0.55); mfx.blast(X, 13); mfx.shock(X, 16, 0.4); mfx.beam(a.f.spin, 0.5, 4, false, 1.4); fx.big.dust(X, 10, 3, 16, 4); ctx.flash(0.7); ctx.shake(1); ctx.hitstop(0.08); ctx.slam(V(X.x, 0, X.z), 3.4, 0.6); if (aw) fx.big.lightning(X, 4, 6);
      mfx.coil(T.f.spin, 0.5, 0.9); ctx.trail(a, 'legR', 1.6); ctx.trail2(a, 'legL', 1.6);
    }
    const u = seg(t, T4, T5), e = out(u), c = ease(c01(u * 1.15)); T.pos.y = g + 8 + (top - 8) * e; T.spinX = -TAU * 2 * e; T.lie = 0.7 * (1 - c01(u * 3)); A.set(X.x - f.x * lerp(0.5, 3, c), g + (top - 0.4) * c, X.z - f.z * lerp(0.5, 3, c)); a.spinX = -Math.PI - Math.PI * ease(c01(u * 1.5)); a.yaw = m.yaw + TAU * 2 * ease(u);
    if (every(0.07)) { w3.wave(V(A.x, A.y + 2, A.z), UP, 1.6, 6.5, 0.45, m.gt % 2 ? 0xffffff : 0x9a4dff, { thick: 0.28 }); w3.ghost(a.f, 0.3, 0x7a35ff, 0.6); }
    const z = c01(u * 3); a.override = (P) => { P.armL.x = P.armR.x = lerp(-2.9, 0.5, z); P.armL.z = 0.35; P.armR.z = -0.35; P.armL.b = P.armR.b = 0.4; P.legL.x = lerp(-1, 0.2, z); P.legL.b = lerp(1.4, 0.15, z); P.legR.x = lerp(-1.05, -0.75, z); P.legR.b = lerp(1.4, 1.3, z); P.torso.x = 0.1 * z; P.head.x = -0.35; };
  } else if (t < TA) {                         // circles round them in the air, a hit on every side
    const u = seg(t, T5, TA), s3 = u * 3, n = Math.min(2, Math.floor(s3)), q = s3 - n, w = TAU * (n + ease(c01(q * 1.5))) / 3, c = Math.cos(w), s = Math.sin(w), d = V(-f.x * c - f.z * s, 0, -f.z * c + f.x * s), p = V(X.x + d.x, g + top + 2.8, X.z + d.z);
    A.set(X.x + d.x * 3, g + top - 0.4 + Math.sin(w * 1.5) * 1.1, X.z + d.z * 3); a.spinX = 0; a.yaw = Math.atan2(-d.x, -d.z); T.spinX = -TAU * 2; T.lie = 0; T.pos.set(X.x - d.x * 0.35 * Math.sin(Math.PI * q), g + top + 0.5 * u, X.z - d.z * 0.35 * Math.sin(Math.PI * q)); T.override = rocked(n, 1.1);
    if (q > 0.5 && once('air' + n)) { ctx.hit(T, aw ? 2 : 1, false, a); mfx.slash(p, a.yaw, 5.4, [0.5, -0.6, 1.2][n], 0.26); w3.wave(p, d, 0.8, 5.5, 0.32, n % 2 ? 0xffffff : 0xa35cff); fx.big.spark(p, 5, 0xe6ccff); fx.burst(p, 8, 16, PURPLE); ctx.hitstop(0.04); ctx.shake(0.35); ctx.say('hit', 1, 1 + n * 0.12); }
    if (every(0.05)) w3.ghost(a.f, 0.26, 0x7a35ff, 0.7);
    const h = out(c01((q - 0.3) * 4)), L = n === 1; a.override = (P) => { P.torso.x = 0.15; P.torso.y = (L ? 0.5 : -0.5) * h; const K = L ? P.legL : P.legR, B = L ? P.legR : P.legL; K.x = lerp(-1.2, -1.6, h); K.b = 1.8 * (1 - h); B.x = 0.35; B.b = 1.4; P.armL.x = 0.4; P.armR.x = 0.4; P.armL.z = 0.9; P.armR.z = -0.9; P.armL.b = P.armR.b = 0.5; P.bx = -0.25 * h; };
    if (u > 0.95 && once('end')) ctx.trailEnd();
  } else if (t < TI) {
    if (t < T6) {                              // catch them and roll over
      if (once('hang')) { fx.glow(a.f.hand.L, 0.35, 3); fx.glow(a.f.hand.R, 0.35, 3); fx.ring(X, 0.1, 0.01, PALE); ctx.slowmo(0.14, 0.5); if (aw) mfx.spirit(V(X.x, g + top + 9, X.z), V(X.x, g + top + 3, X.z), 0.9, 9, 20, ctx.camRight(f)); }
      const u = ease(seg(t, TA, T6)), d = lerp(3, 0, u); A.set(X.x - f.x * d, g + top - 0.4 + 1.6 * u + Math.sin(Math.PI * u) * 2.6, X.z - f.z * d); a.yaw = m.yaw; a.spinX = Math.PI * u; T.pos.set(X.x + f.x * 0.5 * (1 - u), g + top + 0.5 * (1 - u), X.z + f.z * 0.5 * (1 - u)); T.spinX = Math.PI * u; T.yaw = m.yaw; m.mix = ease(c01(u * 1.6));
    } else {                                   // the whirlwind
      if (once('gale')) { mfx.gale(a.f.spin, TI - T6 + 0.04, aw ? 24 : 16, aw ? 0xc79bff : 0xe9e6f2); ctx.say('rise', 0.9, 0.7); }
      if (t > TI - 0.3 && once('gale2')) { ctx.say('dash', 1, 0.7); mfx.beam(a.f.spin, 0.32, 22, true, aw ? 4.4 : 3); }
      const u = seg(t, T6, TI), h = top * (1 - u ** 1.75); if (every(0.06)) w3.wave(V(A.x, A.y + 3, A.z), UP, 2, aw ? 11 : 8, 0.5, m.gt % 2 ? 0xffffff : 0x9a4dff, { thick: 0.3 });
      a.yaw = m.yaw + u * TAU * 5; a.spinX = Math.PI; A.set(X.x, g + h + 1.2, X.z); const o = 0.7 * c01(u * 6); T.pos.set(X.x + Math.sin(a.yaw) * o, g + h, X.z + Math.cos(a.yaw) * o); T.yaw = a.yaw; T.spinX = Math.PI;
    }
    T.lie = 0; T.override = limp; a.override = dive;
  } else {
    if (once('impact')) { const p = V(X.x, g, X.z); ctx.hit(T, aw ? 34 : 17, true, a); crater(p, g, aw ? 1.8 : 1.25, ctx, aw); mfx.blast(p, aw ? 26 : 17, aw ? 0xe4ccff : 0xffffff); splash(a, p, aw ? 24 : 12, aw ? 14 : 5, T, ctx); ctx.slowmo(0.45, 0.35); }
    T.spinX = 0; T.lie = 1; T.yaw = m.yaw + Math.PI; T.pos.set(X.x, ctx.ground(X.x, X.z), X.z); T.override = limp; bounceOff(m, a, t, TI, TL, TE, X, ctx, once);
  }
  // on the floor: your own camera. In the sky: looking down on them with the ground rushing up
  const h = A.y - g;
  if (t < T4) ctx.cine(look(X, g + 3.6, m.camYaw, 0.3, 14.5, 66));
  else if (t < T5) ctx.cine(look(X, g + top * ease(c01(seg(t + 0.16, T4, T5) * 1.15)) + 3, m.camYaw, lerp(0.25, 0.6, seg(t, T4, T5)), 18, 72));
  else if (t < TI) ctx.cine(look(X, g + h + 1, m.camYaw, t < TA ? lerp(0.75, 0.3, ease(seg(t, T5, T5 + 0.25))) : lerp(0.3, 1.12, ease(seg(t, TA, T6 + 0.2))), t < TA ? 16 : aw ? 25 : 19, 72));
  else if (t < TE - 0.14) ctx.cine(look(X, g + 2, m.camYaw, 0.6, aw ? 32 : 25, 68)); else ctx.cine(null);
  if (t < TE) return false;
  floor(a, T, ctx); finish(a, m); return true;
}
