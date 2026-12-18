// Slam Down: the jumping M4 while looking down. A small hop, one fast front flip on the spot, then
// everything comes down on the target. Dragon Slayer uses both fists, Brawler an axe kick.
import * as THREE from '/vendor/three/three.module.min.js';
import { PURPLE, PALE } from './fx.mjs?v=15';

// grab = from here on Monster Garoku can go straight into Grave Toss, while they're still bouncing
export const SLAM = { dmg: 8, splash: 3, splashR: 6, down: 2.2, reach: 7.5, grab: 0.64 };
const T_FLIP = 0.07, T_DIVE = 0.36, T_HIT = 0.43, T_RISE = 0.62, T_END = 0.86;
const c01 = (v) => v < 0 ? 0 : v > 1 ? 1 : v;
const ease = (v) => v * v * (3 - 2 * v);
const out = (v) => 1 - (1 - v) ** 3;
const lerp = (a, b, t) => a + (b - a) * t;
const V = (x, y, z) => new THREE.Vector3(x, y, z);

// whoever is right in front, the locked-on fighter first
export function findSlamTarget(a, list, locked) {
  let best = null, bd = 1e9;
  for (const t of list) {
    if (t.ko || t.locked || t.lie > 0.5 || t.down > 0 || t.guard > 0) continue;
    const dx = t.pos.x - a.pos.x, dz = t.pos.z - a.pos.z, d = Math.hypot(dx, dz);
    if (d > SLAM.reach || Math.abs(t.pos.y - a.pos.y) > 6 || (d > 1 && (dx * Math.sin(a.yaw) + dz * Math.cos(a.yaw)) / d < 0.3)) continue;
    const s = d - (t === locked ? 50 : 0); if (s < bd) { bd = s; best = t; }
  }
  return best;
}

export function startSlam(a, target, others, ground) {
  if (target && Math.hypot(target.pos.x - a.pos.x, target.pos.z - a.pos.z) > 0.3) a.yaw = Math.atan2(target.pos.x - a.pos.x, target.pos.z - a.pos.z);
  const f = V(Math.sin(a.yaw), 0, Math.cos(a.yaw)), X = target ? target.pos.clone() : a.pos.clone().addScaledVector(f, 3), g = ground(X.x, X.z);
  if (target) { target.locked = true; target.vel.set(0, 0, 0); target.tumble = 0; target.spinX = 0; target.hurtT = 0; target.yaw = a.yaw + Math.PI; }
  a.vel.set(0, 0, 0);
  const kick = a.f.style.name === 'Brawler' || a.f.who === 'garoku';
  return { kind: 'slam', t: 0, target, others, X, g, f, kick, a0: a.pos.clone(), yaw: a.yaw, rock: a.f.who === 'stone' && !kick, color: a.f.who === 'garoku' ? 0xff1e2c : a.f.who === 'water' ? 0x1ee6ff : a.f.who === 'stone' ? 0x6fe03a : a.f.who === 'rusty' ? 0x2ee6c0 : kick ? 0xff8a55 : PURPLE, ty: target ? target.pos.y - g : 0, top: Math.max(a.pos.y - g, 2.2) + 1.5, done: {} };
}

// returns true when it's over
export function stepSlam(m, a, dt, ctx) {
  m.t += dt;
  const t = m.t, T = m.target, A = a.pos, fx = ctx.fx, big = fx.big, once = (k) => (m.done[k] ? false : (m.done[k] = true));
  const k = ease(c01(t / T_DIVE)); A.x = lerp(m.a0.x, m.X.x - m.f.x * 2.7, k); A.z = lerp(m.a0.z, m.X.z - m.f.z * 2.7, k);

  if (t < T_DIVE) {                            // pop up and flip
    if (once('hop')) { big.dust(m.a0, 4, 1.2, 6, 2); fx.glow(m.kick ? a.f.spin : a.f.hand.R, 0.4, 1.9); if (!m.kick) fx.glow(a.f.hand.L, 0.4, 1.9); }
    if (t > T_FLIP && once('swing')) ctx.trail(a, m.kick ? 'legR' : 'armR', 1.5);
    const u = c01((t - T_FLIP) / (T_DIVE - T_FLIP));
    A.y = m.g + lerp(m.a0.y - m.g, m.top, out(c01(t / 0.24))); a.spinX = Math.PI * 2 * (0.25 * u + 0.75 * ease(u));
    if (m.rock) { a.spinX = 0; A.y += 1.2 * out(c01(t / 0.3)); }      // Wildstone doesn't flip: he goes straight up with both fists locked together over his head
    a.override = m.rock
      ? (P) => { const e = out(c01(t / 0.2)); P.armL.x = P.armR.x = lerp(-1.4, -3.05, e); P.armL.z = -0.42; P.armR.z = 0.42; P.armL.b = P.armR.b = 0.45; P.armL.pz = P.armR.pz = 0.1; P.torso.x = lerp(0.35, -0.22, e); P.head.x = 0.2 * e; P.legL.x = -1.35; P.legL.b = 2; P.legR.x = -0.45; P.legR.b = 1.7; P.bob = 0.1; }
      : m.kick
      ? (P) => { P.legR.x = lerp(-0.6, -2.7, u); P.legR.b = 0.15; P.legL.x = -0.5; P.legL.b = 1.5; P.torso.x = 0.35 - 0.6 * u; P.armL.x = P.armR.x = 0.2; P.armL.z = 0.9; P.armR.z = -0.9; P.armL.b = P.armR.b = 0.6; }
      : (P) => { P.armL.x = P.armR.x = -2.95; P.armL.z = -0.16; P.armR.z = 0.16; P.armL.b = P.armR.b = 0.3; P.torso.x = 0.5 - 0.85 * u; P.head.x = 0.25; P.legL.x = -1.1; P.legR.x = -0.7; P.legL.b = 1.6; P.legR.b = 1.5; };
  } else if (t < T_HIT) {                      // straight down
    const u = c01((t - T_DIVE) / (T_HIT - T_DIVE)), s = out(c01(u * 1.5));
    A.y = m.g + (m.top + (m.rock ? 1.2 : 0)) * (1 - u * u); a.spinX = 0;
    a.override = m.rock      // and brings them down like a hammer, his front knee driving at the floor
      ? (P) => { P.armL.x = P.armR.x = lerp(-3.05, -0.55, s); P.armL.z = -0.4; P.armR.z = 0.4; P.armL.b = P.armR.b = lerp(0.45, 0.1, s); P.armL.pz = P.armR.pz = 0.25 * s; P.torso.x = lerp(-0.22, 1.05, s); P.head.x = lerp(0.2, -0.4, s); P.legL.x = -1.2; P.legL.b = 1.7; P.legR.x = lerp(-0.45, 0.6, s); P.legR.b = 1.2; }
      : m.kick
      ? (P) => { P.legR.x = lerp(-2.7, -0.75, s); P.legR.pz = 0.35; P.legL.x = 0.4; P.legL.b = 1.1; P.torso.x = lerp(-0.25, 0.35, s); P.armL.z = 1.2; P.armR.z = -1.2; P.armL.x = P.armR.x = 0.3; }
      : (P) => { P.armL.x = P.armR.x = lerp(-3.1, -0.95, s); P.armL.z = -0.26; P.armR.z = 0.26; P.armL.pz = P.armR.pz = 0.3; P.torso.x = lerp(-0.35, 0.8, s); P.head.x = -0.2; P.legL.x = -0.7; P.legL.b = 1.3; P.legR.x = 0.4; P.legR.b = 0.9; };
  } else {                                     // impact, hold it, stand up
    if (once('hit')) {
      const p = V(m.X.x, m.g, m.X.z);
      ctx.trailEnd();
      if (T) ctx.hit(T, SLAM.dmg, true, a);
      for (const d of m.others) {
        if (d === T || d.ko || d.locked || d.down > 0 || d.guard > 0) continue;
        const dx = d.pos.x - p.x, dz = d.pos.z - p.z, r = Math.hypot(dx, dz) || 1;
        if (r > SLAM.splashR || Math.abs(d.pos.y - m.g) > 3) continue;
        ctx.hit(d, SLAM.splash, false, a); d.vel.set(dx / r * 20, 14, dz / r * 20); d.pos.y += 0.1; d.grounded = false; d.hurtMax = d.hurtT = 0.5;
      }
      if (T) ctx.slam(p, 3.6, 0.7);
      big.impact(V(p.x, m.g + 1, p.z), T ? 9 : 6, 0.34); big.whirl(p, T ? 13 : 9, 0.3, a.f.who === 'garoku' ? 0xff2a36 : a.f.who === 'water' ? 0x1ec8ff : a.f.who === 'stone' ? 0x6fe03a : a.f.who === 'rusty' ? 0x2ee6c0 : undefined); if (a.f.who === 'rusty' && ctx.wfx) { const w = ctx.wfx, s = T ? 1 : 0.7; w.crown(p, 8 * s, 6 * s, 0.7, 17); w.drops(p, 36 * s, 30, 0.3); w.pool(p, 8 * s, 1.8); ctx.say('clank', 1, 0.7); ctx.say('splash', 0.8, 0.9); } if (a.f.who === 'stone' && ctx.sfs) { const w = ctx.sfs, s = T ? 1 : 0.7; w.ring(p, 4.5 * s, 9, 0.7 * s + 0.2, 3.6 * s, { lean: 0.55, dur: 1.5 }); w.patch(p, 7 * s, 2); w.chips(V(p.x, m.g + 1.5, p.z), 30 * s, 26, 0.32); w.leaves(V(p.x, m.g + 2, p.z), 14 * s, 16, 0.6); w.hit(V(p.x, m.g + 2, p.z), 6 * s, 0.28, 12); ctx.say('crack', 1, 0.75); } if (a.f.who === 'water' && ctx.wfx) { const w = ctx.wfx, s = T ? 1 : 0.7; w.crown(p, 10 * s, 8 * s, 0.75, 19); w.crown(p, 5 * s, 12 * s, 0.6, 13); w.drops(p, 46 * s, 34, 0.32); w.pool(p, 9 * s, 1.8); w.splat(V(p.x, m.g + 2, p.z), 8 * s, 0.32, 14); ctx.say('splash', 1, 0.75); }
      fx.ring(p, T ? 12 : 8, 0.4, 0xffffff); fx.ring(p, T ? 7 : 5, 0.32, m.color);
      big.craterRocks(p, T ? 8 : 5, 3.4, 6); fx.debris(p, T ? 14 : 7, 0.8); fx.cracks(p, T ? 1.2 : 0.8); big.dust(p, 8, 2.5, 13, 3.2);
      fx.burst(V(p.x, m.g + 1, p.z), 18, 17, m.color, 9);
      ctx.shake(T ? 0.75 : 0.4); ctx.hitstop(T ? 0.1 : 0.04); if (T) ctx.flash(0.16);
    }
    const hold = 1 - ease(c01((t - T_RISE) / (T_END - T_RISE)));
    A.y = ctx.ground(A.x, A.z); a.spinX = 0;
    a.override = m.rock      // lands down on one knee with both fists buried in the floor, shaking, then pushes himself up
      ? (P) => { const j = 0.03 * hold * Math.sin(t * 70); P.bob = -1.25 * hold; P.bx = 0.15 * hold; P.torso.x = 1.05 * hold + j; P.torso.y = 0.1 * hold; P.head.x = -0.6 * hold; P.armL.x = P.armR.x = -0.45 * hold; P.armL.z = -0.38 * hold; P.armR.z = 0.38 * hold; P.armL.pz = P.armR.pz = 0.3 * hold; P.armL.b = P.armR.b = 0.15 + 0.4 * (1 - hold); P.legL.x = -1.05 * hold; P.legL.b = 1.75 * hold; P.legR.x = 0.55 * hold; P.legR.b = 2.1 * hold; }
      : m.kick
      ? (P) => { P.bob = -0.75 * hold; P.torso.x = 0.4 * hold; P.legR.x = -0.95 * hold; P.legL.x = 0.7 * hold; P.armL.z = 0.1 + 0.8 * hold; P.armR.z = -0.1 - 0.8 * hold; P.armL.x = 0.4 * hold; P.armL.b = P.armR.b = 0.6; P.head.x = -0.2 * hold; }
      : (P) => { P.bob = -0.95 * hold; P.torso.x = 0.85 * hold; P.head.x = -0.45 * hold; P.legL.x = -0.8 * hold; P.legR.x = 0.75 * hold; P.armL.x = P.armR.x = -1.0 * hold; P.armL.z = -0.22 * hold; P.armR.z = 0.22 * hold; P.armL.pz = P.armR.pz = 0.25 * hold; P.armL.b = P.armR.b = 0.5 * (1 - hold); };
  }

  // the one getting slammed: still rocked from M3, then flattened, with a bounce
  if (T) {
    T.pos.x = m.X.x; T.pos.z = m.X.z;
    if (t < T_DIVE) { T.pos.y = m.g + m.ty * (1 - c01(t / 0.2) ** 2); T.lie = 0; }
    else if (t < T_HIT) T.lie = c01((t - T_DIVE) / (T_HIT - T_DIVE) * 1.6 - 0.6);
    else { const b = c01((t - T_HIT) / 0.34); T.lie = 1; T.pos.y = ctx.ground(T.pos.x, T.pos.z) + 1.1 * Math.sin(Math.PI * b) * (1 - b * 0.5); }
    const down = t >= T_HIT;
    T.override = (P) => {
      if (!down) { P.bx = -0.1; P.torso.x = 0.35; P.head.x = -0.35; P.torso.y = 0.3; P.armL.x = -0.4; P.armR.x = -0.2; P.armL.z = 0.35; P.armR.z = -0.35; P.armL.b = P.armR.b = 0.8; P.bob = -0.3; P.legL.x = -0.35; P.legR.x = 0.4; }
      else { P.torso.x = -0.35; P.head.x = -0.35; P.armL.z = 1.3; P.armR.z = -1.2; P.armL.b = P.armR.b = 0.6; P.legL.x = -0.6; P.legL.b = 0.8; P.legR.x = -0.2; P.legR.b = 0.5; P.legL.z = 0.2; P.legR.z = -0.2; }
    };
  }
  if (t < T_END) return false;
  a.override = null; a.spinX = 0;
  if (T) { T.override = null; T.locked = false; T.vel.set(0, 0, 0); T.down = SLAM.down; T.lastHitBy = a; T.grounded = true; T.pos.y = ctx.ground(T.pos.x, T.pos.z); }
  return true;
}
