// What every one of Water Spirit's moves is built from: his colours, his hits, his splashes, his poses and his impact
// frames. Used by moves-water.mjs (normal moves), moves-water-finish.mjs and moves-water-awake.mjs.
import { V, TAU, finish } from './move-util.mjs?v=3';
import { rnd, UP } from './garoku-kit.mjs?v=1';
import { DEEP, SEA, AQUA, FOAM } from './fx-water.mjs?v=4';

export { DEEP, SEA, AQUA, FOAM };
export const WHITE = 0xffffff, SW = [0x0a3ad0, 0x1ec8ff, 0xffffff], TW = -2, FRAME = 18, UNDER = 19, WATER_FIN_DMG = 26;

// ---------- putting things away ----------
export const dropAll = (ctx, m) => { for (const k of ['o1', 'o2', 'o3']) { if (m[k]) ctx.wfx.drop(m[k], 0.15); m[k] = null; } };
// the end of a film shot move: camera and screen back to normal
export const home = (m, a, ctx, once, t, TE) => { if (t < TE - 0.15) return false; if (once('back')) ctx.hud(true); ctx.cine(null); if (t < TE) return false; dropAll(ctx, m); a.grounded = true; a.pos.y = ctx.ground(a.pos.x, a.pos.z); finish(a, m); return true; };

// ---------- impact frames ----------
// Like Riftbound's (rift-kit.mjs) but with a splash and ripples instead of rays. list = which drawings: 0 blue on white,
// 1 aqua on the deep, 2 white on bright blue. Never more than three in a row: fast flashing makes some people ill
export function frames(ctx, m, name, t0, at, list, iv = 0.07) {
  if (m.t < t0) return false; const i = Math.floor((m.t - t0) / iv), k = '_fr' + name;
  if (i < list.length) { if (m[k] !== i) { m[k] = i; ctx.grade(FRAME, 1, 60, { snap: true, p: list[i], w: at, seed: Math.random() * 40 }); ctx.hitstop(0.035); } return true; }
  if (m[k] !== 'end') { m[k] = 'end'; ctx.grade(FRAME, 0, 60, { snap: true }); } return false;
}

// a jolt the moment something connects: a dark drawing, a light one, and the screen jumps. Safe to call as often as you
// like: never closer together than gap, so it can't turn into a strobe. Call jolts(ctx, m) every frame to play them
export const jolt = (ctx, m, p, k = 1, list = [1, 0], gap = 0.85) => { ctx.shake(0.7 * k); if (m.t - (m.jt === undefined ? -9 : m.jt) < gap) return; m.jt = m.t; m.jn = (m.jn || 0) + 1; m.jp = p.clone(); m.jl = list; };
export const jolts = (ctx, m) => { if (m.jn) frames(ctx, m, 'j' + m.jn, m.jt, m.jp, m.jl); };
// turn from one way to another, no faster than max
export const veer = (a, b, max) => { const d = Math.atan2(Math.sin(b - a), Math.cos(b - a)); return a + Math.max(-max, Math.min(max, d)); };

// ---------- water hitting things ----------
// one blow landing. k = how hard (1 = a jab, 3 = a finisher)
export function smack(ctx, p, dir, k = 1) {
  const { mfx, brt, wfx, awk } = ctx; wfx.splat(p, 1.7 + 1.35 * k, 0.2 + 0.05 * k, 9 + Math.round(k)); wfx.drops(p, Math.round(5 + 7 * k), 15 + 6 * k, 0.12 + 0.05 * k, { dir, wide: 0.8 }); mfx.spin.wave(p, dir, 0.5, 2.8 * k, 0.24, AQUA, { thick: 0.2 });
  if (k > 1.4) { brt.spark(p, 1 + 0.7 * k, 0.14, SW); awk.streak(p.clone().addScaledVector(dir, 1.5 * k), dir, 4 * k, 0.3 * k, 0.16, FOAM); }
  ctx.shake(Math.min(1.1, 0.16 * k)); ctx.hitstop(Math.min(0.1, 0.026 * k)); ctx.say(k > 1.7 ? 'heavy' : 'hit', Math.min(1, 0.5 + 0.22 * k), rnd(0.95, 1.12)); ctx.say('splash', Math.min(1, 0.35 + 0.2 * k), rnd(1.05, 1.3) - 0.1 * k);
}
// something heavy going into the floor with a lot of water. s = 1 is about a car, 3 is the whole square
export function crash(ctx, p0, s = 1, o = {}) {
  const { fx, mfx, awk, wfx, brt } = ctx, low = awk.low, p = p0.clone(); p.y = ctx.ground(p.x, p.z); const c = V(p.x, p.y + 1 + s, p.z);
  ctx.slam(V(p.x, 0, p.z), Math.min(16, 5 * s), Math.min(2.2, 1 * s)); wfx.crown(p, 5.5 * s, 5.5 * s, 0.6 + 0.16 * s, 15); wfx.crown(p, 9 * s, 2.6 * s, 0.8 + 0.18 * s, 25); wfx.pool(p, 8 * s, 1.6 + s * 0.8); wfx.drops(c, Math.round(26 * s), 20 + 9 * s, 0.22 + 0.1 * s, { dur: 0.9 + 0.3 * s }); wfx.splat(c, 4.5 * s, 0.3, 13);
  if (o.geyser !== false) wfx.geyser(p, 1.3 * s, 12 * s, 0.6 + 0.2 * s); brt.spark(c, 3 * s, 0.2, SW); mfx.shock(p, 20 * s, 0.5, FOAM); mfx.shock(p, 14 * s, 0.45, SEA); fx.ring(p, 11 * s, 0.4, AQUA); fx.cracks(p, Math.min(2.4, 1.1 * s)); fx.debris(p, Math.round(8 * s), 1); awk.rocks(p, low ? 5 : Math.round(8 * s), 18 + 6 * s, 0.4 + 0.15 * s); awk.billow(p, low ? 5 : 8, 3 * s, 12 * s, 3 * s, 0.9, 2, 3, 0.6);
  ctx.shake(0.6 + 0.5 * s); ctx.hitstop(0.05 + 0.03 * Math.min(3, s)); ctx.flash(Math.min(0.35, 0.1 * s)); ctx.say('slam', 1, 1.05 - 0.16 * s); ctx.say('splash', 1, 0.95 - 0.14 * s); if (s > 1.4) ctx.say('surge', 1, 1);
}
// him turning into water in one place, and out of it in another
export function melt(ctx, a, from, to) { const { wfx, mfx } = ctx; for (const p of [from, to]) if (p) { const q = V(p.x, p.y + 2.6, p.z); wfx.splat(q, 3.4, 0.24, 9); wfx.drops(q, 10, 11, 0.16); } mfx.spin.ghost(a.f, 0.26, AQUA, 0.7); if (from && to) { const d = to.clone().sub(from), L = d.length(); if (L > 1) ctx.awk.streak(V((from.x + to.x) / 2, (from.y + to.y) / 2 + 3, (from.z + to.z) / 2), d.normalize(), L, 0.4, 0.16, AQUA); } ctx.say('splash', 0.45, 1.4); ctx.say('dash', 0.5, 1.3); }
// water rushing in to a point
export const gather = (ctx, m, p, r, n = 4, iv = 0.05) => { const i = Math.floor(m.t / (ctx.awk.low ? iv * 2 : iv)); if (m._ga === i) return; m._ga = i; ctx.wfx.drops(p, n, r * 3.2, 0.1 + r * 0.012, { to: p.clone(), r }); };
export const cut = (ctx, p, yaw, r, tilt, flip = 0, dur = 0.3) => ctx.wfx.cut(p, r, dur, tilt, yaw, flip);
// columns going off in a ring, one after the other
export const ring = (ctx, m, name, t0, C, R, n, r, h, iv = 0.06) => { const i = Math.floor((m.t - t0) / iv), k = '_rg' + name; if (m.t < t0 || i >= n || m[k] === i) return; m[k] = i; const w = i / n * TAU + m.yaw, p = V(C.x + Math.sin(w) * R, C.y, C.z + Math.cos(w) * R); ctx.wfx.geyser(p, r, h, 0.9); ctx.wfx.crown(V(p.x, ctx.ground(p.x, p.z), p.z), r * 2, r * 1.8, 0.6, 11); ctx.shake(0.4); ctx.say('splash', 0.6, rnd(0.7, 0.9)); };

// ---------- his poses ----------
// arms drawn back to one side like he's pulling the tide in
export const draw = (k = 1) => (P) => { P.bob = -0.8 * k; P.torso.y = -0.9 * k; P.torso.x = 0.15 * k; P.head.y = 0.8 * k; P.armR.x = 0.4 * k; P.armR.z = -0.95 * k; P.armR.b = 1.1 * k; P.armL.x = -0.9 * k; P.armL.z = -0.65 * k; P.armL.b = 1.1 * k; P.legL.x = -0.75 * k; P.legR.x = 0.8 * k; P.legL.b = 0.7 * k; P.legR.b = 0.4 * k; };
// both arms lifting the sea
export const lift = (k = 1, up = 0) => (P) => { P.bob = -0.3 * k; P.torso.x = -0.22 * k; P.head.x = -0.35 * k; P.armL.x = P.armR.x = (-1.5 - up) * k; P.armL.z = 0.75 * k; P.armR.z = -0.75 * k; P.armL.b = P.armR.b = 0.45 * k; P.legL.x = -0.45 * k; P.legR.x = 0.4 * k; P.legL.z = 0.2 * k; P.legR.z = -0.2 * k; P.legL.b = 0.35 * k; };
// both fists over his head, then brought down. d = how far down
export const hammer = (d = 0) => (P) => { const q = (a, b) => a + (b - a) * d; P.armL.x = P.armR.x = q(-3.05, -0.9); P.armL.z = -0.2; P.armR.z = 0.2; P.armL.b = P.armR.b = q(0.45, 0.05); P.armL.pz = P.armR.pz = 0.3 * d; P.torso.x = q(-0.4, 0.8); P.head.x = q(0.2, -0.25); P.bob = -0.8 * d; P.legL.x = q(-1.0, -0.8); P.legR.x = q(-0.6, 0.6); P.legL.b = q(1.5, 1.1); P.legR.b = q(1.4, 0.5); };
// riding a wave, side on, arms out for balance
export const surf = (j = 0) => (P) => { P.bob = -0.75; P.torso.y = -0.95; P.torso.x = 0.22; P.torso.z = 0.12 * j; P.head.y = 0.9; P.armL.x = -0.3; P.armL.z = 1.25 + 0.15 * j; P.armR.z = -1.15 + 0.15 * j; P.armR.x = 0.2; P.armL.b = P.armR.b = 0.3; P.legL.x = -0.95; P.legR.x = 0.75; P.legL.b = 0.95; P.legR.b = 0.7; P.legL.z = 0.2; P.legR.z = -0.2; };
// swimming: stretched out flat, one arm ahead
export const swim = (w = 0) => (P) => { P.torso.x = 0.1; P.head.x = -0.6; P.armR.x = -3.0; P.armR.b = 0.05; P.armL.x = 0.5; P.armL.z = 0.35; P.armL.b = 0.2; P.legL.x = 0.1 + w; P.legR.x = 0.1 - w; P.legL.b = P.legR.b = 0.3; };
// someone under water: drifting, limbs loose
export const drift = (t) => (P) => { P.torso.x = -0.25 + 0.1 * Math.sin(t * 2); P.head.x = -0.4; P.head.y = 0.2 * Math.sin(t * 1.3); P.armL.z = 1.15 + 0.2 * Math.sin(t * 2.3); P.armR.z = -1.15 - 0.2 * Math.sin(t * 2.6); P.armL.x = P.armR.x = -0.6; P.armL.b = P.armR.b = 0.6; P.legL.x = -0.5 + 0.2 * Math.sin(t * 2.1); P.legR.x = 0.2; P.legL.b = 0.8; P.legR.b = 0.5; };
