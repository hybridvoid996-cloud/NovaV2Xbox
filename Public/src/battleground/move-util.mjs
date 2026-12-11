// Small pieces every move uses: easing, holding and throwing people, splash damage, craters, shared poses.
import * as THREE from '/vendor/three/three.module.min.js';
import { PURPLE, PALE } from './fx.mjs?v=14';

export const c01 = (v) => v < 0 ? 0 : v > 1 ? 1 : v;
export const ease = (v) => v * v * (3 - 2 * v);
export const out = (v) => 1 - (1 - v) ** 3;
export const lerp = (a, b, t) => a + (b - a) * t;
export const seg = (t, a, b) => c01((t - a) / (b - a));
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const TAU = Math.PI * 2, HOT = 0xb45cff;

export const DOWN = 2.8;

export const hold = (T, yaw) => { T.locked = true; T.vel.set(0, 0, 0); T.lie = T.down = T.tumble = T.spinX = T.hurtT = 0; T.brace = undefined; T.yaw = yaw; };
// let go of someone and send them flying
export function fling(a, T, f, push, lift, down, ctx) {
  T.override = null; T.locked = false; T.spinX = T.spinZ = T.lie = 0; T.vel.set(f.x * push, lift, f.z * push); T.pos.y = Math.max(T.pos.y, ctx.ground(T.pos.x, T.pos.z)) + 0.12;
  T.grounded = false; T.down = down; T.tumble = 1; T.brace = undefined; T.hurtMax = T.hurtT = 0.6; T.lastHitBy = a;
}
export function floor(a, T, ctx) { T.override = null; T.locked = false; T.spinX = T.spinZ = 0; T.lie = 1; T.down = DOWN; T.vel.set(0, 0, 0); T.grounded = true; T.pos.y = ctx.ground(T.pos.x, T.pos.z); T.lastHitBy = a; }
// everyone else near a big hit gets thrown back
export function splash(a, p, r, dmg, skip, ctx) {
  for (const d of ctx.others) {
    if (d === skip || d.ko || d.locked || d.down > 0 || d.guard > 0) continue;
    const dx = d.pos.x - p.x, dz = d.pos.z - p.z, q = Math.hypot(dx, dz) || 1; if (q > r || Math.abs(d.pos.y - ctx.ground(p.x, p.z)) > 6) continue;
    ctx.hit(d, dmg, false, a); fling(a, d, V(dx / q, 0, dz / q), 22, 20, 1.4, ctx);
  }
}
export function crater(p, g, s, ctx, hot) {
  const { fx, mfx } = ctx, big = fx.big;
  mfx.shock(p, 20 * s, 0.55, hot ? 0xe4ccff : 0xffffff); fx.ring(p, 22 * s, 0.5, 0xffffff); fx.ring(p, 12 * s, 0.4, hot ? HOT : PALE);
  big.impact(V(p.x, g + 1.6, p.z), 16 * s, 0.6, hot ? 0xd9b0ff : 0xffffff); big.whirl(p, 20 * s, 0.6);
  ctx.slam(p, Math.min(10, 6.6 * s), 1.2 * s); big.craterRocks(p, 15, 5.4 * s, 11 * s); fx.debris(p, 26, 1.3); fx.cracks(p, 2 * s);
  big.dust(p, 12, 5 * s, 22, 5); big.smoke(p, 10, 4 * s, 7); fx.burst(V(p.x, g + 1, p.z), 40, 26, PURPLE, 12);
  if (hot) big.lightning(p, 5, 9 * s);
  ctx.shake(1.1 + 0.4 * s); ctx.hitstop(0.12); ctx.flash(0.55); ctx.impact();
}
export const base = (a, kind, T, aw) => ({ kind, t: 0, T, aw, done: {}, a0: a.pos.clone(), g: a.pos.y, yaw: a.yaw, f: V(Math.sin(a.yaw), 0, Math.cos(a.yaw)) });
export const finish = (a, m) => { a.override = null; a.spinX = a.spinZ = 0; a.yaw = m.yaw; a.f.root.visible = true; };
export const look = (p, y, yaw, pitch, dist, fov = 66) => ({ look: V(p.x, y, p.z), yaw, pitch, dist, fov });


// getting rocked by fast hits: the body snaps the other way each time
export const rocked = (n, k = 1) => (P) => {
  const s = n % 2 ? 1 : -1; P.bx = -0.12 * k; P.bob = -0.2 * k; P.torso.x = -0.35 * k; P.torso.y = 0.55 * s * k; P.torso.z = 0.16 * s; P.head.x = -0.4 * k; P.head.y = 0.5 * s * k;
  P.armL.x = -0.5; P.armR.x = -0.35; P.armL.z = 0.8; P.armR.z = -0.8; P.armL.b = P.armR.b = 0.7; P.legL.x = -0.4; P.legR.x = 0.45;
};
export const limp = (P) => { P.torso.x = -0.4; P.head.x = -0.4; P.armL.z = 1.1; P.armR.z = -1.1; P.armL.x = P.armR.x = -0.5; P.armL.b = P.armR.b = 0.5; P.legL.x = -0.35; P.legR.x = 0.3; P.legL.b = 0.6; P.legR.b = 0.4; };
// upside down, legs together, arms wrapped around whoever is underneath
export const dive = (P) => { P.armL.x = P.armR.x = -2.85; P.armL.z = -0.2; P.armR.z = 0.2; P.armL.b = P.armR.b = 0.45; P.legL.x = 0.08; P.legR.x = -0.08; P.legR.b = 0.3; P.head.x = 0.35; P.torso.x = 0.1; };

