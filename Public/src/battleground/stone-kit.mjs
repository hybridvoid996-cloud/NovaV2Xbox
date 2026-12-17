// What every one of Wildstone's moves is built from: his colours, his hits, the ground breaking, his poses and his
// impact frames. Used by moves-stone.mjs (normal moves), moves-stone-finish.mjs and moves-stone-awake.mjs.
import { V, TAU, finish, lerp } from './move-util.mjs?v=3';
import { rnd } from './garoku-kit.mjs?v=1';
import { GREY, MOSS, LEAFY, PALE } from './fx-stone.mjs?v=1';

export { GREY, MOSS, LEAFY, PALE };
export const WHITE = 0xffffff, SS = [0x1d3a12, 0x6fe03a, 0xffffff], FRAME = 20, STONE_FIN_DMG = 26;

// ---------- putting things away ----------
export const dropAll = (ctx, m) => { for (const k of ['o1', 'o2', 'o3', 'o4']) { if (m[k]) ctx.sfs.drop(m[k]); m[k] = null; } };
// the end of a film shot move: camera and screen back to normal
export const home = (m, a, ctx, once, t, TE) => { if (t < TE - 0.15) return false; if (once('back')) ctx.hud(true); ctx.cine(null); if (t < TE) return false; dropAll(ctx, m); a.grounded = true; a.pos.y = ctx.ground(a.pos.x, a.pos.z); finish(a, m); return true; };
export const floorAt = (ctx, p) => { const q = p.clone(); q.y = ctx.ground(q.x, q.z); return q; };
// the highest bit of floor round p, so nothing ends up buried in a crater
export const top = (ctx, p, r) => { let g = ctx.ground(p.x, p.z); for (let i = 0; i < 6; i++) { const w = i / 6 * TAU; g = Math.max(g, ctx.ground(p.x + Math.sin(w) * r, p.z + Math.cos(w) * r)); } return g; };

// ---------- impact frames ----------
// The screen breaks like rock round the place it happened. list = which drawings: 0 dark green on pale, 1 leaf green on
// black, 2 white on green. Never more than three in a row: fast flashing makes some people ill
export function frames(ctx, m, name, t0, at, list, iv = 0.07) {
  if (m.t < t0) return false; const i = Math.floor((m.t - t0) / iv), k = '_fr' + name;
  if (i < list.length) { if (m[k] !== i) { m[k] = i; ctx.grade(FRAME, 1, 60, { snap: true, p: list[i], w: at, seed: Math.random() * 40 }); ctx.hitstop(0.035); } return true; }
  if (m[k] !== 'end') { m[k] = 'end'; ctx.grade(FRAME, 0, 60, { snap: true }); } return false;
}

// ---------- stone hitting things ----------
// one blow landing. k = how hard (1 = a jab, 3 = a finisher)
export function smack(ctx, p, dir, k = 1) {
  const { mfx, brt, sfs, awk } = ctx; sfs.hit(p, 1.4 + 1.2 * k, 0.2 + 0.05 * k, 8 + Math.round(k)); sfs.chips(p, Math.round(4 + 5 * k), 13 + 5 * k, 0.16 + 0.06 * k, { dir, wide: 0.9 }); mfx.spin.wave(p, dir, 0.5, 2.6 * k, 0.22, LEAFY, { thick: 0.2 });
  if (k > 1.2) sfs.leaves(p, Math.round(3 + 3 * k), 9 + 3 * k, 0.55); if (k > 1.4) { brt.spark(p, 1 + 0.7 * k, 0.14, SS); awk.streak(p.clone().addScaledVector(dir, 1.5 * k), dir, 4 * k, 0.3 * k, 0.16, PALE); }
  ctx.shake(Math.min(1.1, 0.16 * k)); ctx.hitstop(Math.min(0.1, 0.028 * k)); ctx.say(k > 1.7 ? 'heavy' : 'hit', Math.min(1, 0.5 + 0.22 * k), rnd(0.9, 1.05)); ctx.say('crack', Math.min(1, 0.35 + 0.2 * k), rnd(1.05, 1.25) - 0.1 * k);
}
// something heavy breaking the floor open. s = 1 is about a car, 3 is the whole square
export function crash(ctx, p0, s = 1, o = {}) {
  const { fx, mfx, awk, sfs, brt } = ctx, low = awk.low, p = floorAt(ctx, p0), c = V(p.x, p.y + 1 + s, p.z);
  ctx.slam(V(p.x, 0, p.z), Math.min(16, 5 * s), Math.min(2.2, 1 * s)); if (o.ring !== false) sfs.ring(p, 2.6 * s + 1.4, Math.round(7 + 3 * s), 0.55 + 0.3 * s, 2 + 2.2 * s, { lean: 0.55, dur: 1.1 + 0.3 * s, up: 0.1 }); sfs.patch(p, 4 + 3.4 * s, 2.2 + 0.4 * s);
  sfs.chips(c, Math.round(16 + 14 * s), 20 + 7 * s, 0.26 + 0.12 * s, { dur: 1 + 0.3 * s }); sfs.leaves(c, Math.round(10 * s), 14 + 4 * s, 0.7); sfs.hit(c, 3.6 * s, 0.3, 12);
  brt.spark(c, 3 * s, 0.2, SS); mfx.shock(p, 18 * s, 0.5, PALE); mfx.shock(p, 12 * s, 0.45, LEAFY); fx.ring(p, 10 * s, 0.4, MOSS); fx.cracks(p, Math.min(2.4, 1.1 * s)); fx.debris(p, Math.round(8 * s), 1); awk.rocks(p, low ? 5 : Math.round(8 * s), 18 + 6 * s, 0.45 + 0.15 * s); awk.billow(p, low ? 5 : 8, 3 * s, 12 * s, 3 * s, 0.9, 2, 3, 0.6);
  ctx.shake(0.6 + 0.5 * s); ctx.hitstop(0.05 + 0.03 * Math.min(3, s)); ctx.flash(Math.min(0.35, 0.1 * s)); ctx.say('slam', 1, 1.05 - 0.16 * s); ctx.say('crack', 1, 0.9 - 0.12 * s); if (s > 1.4) ctx.say('rumble', 1, 1);
}
// one spike coming up out of the floor with a puff of grit round it. Gives back the spike, so it can be put away early
export function burst(ctx, p0, r, h, o = {}) { const { sfs } = ctx, p = floorAt(ctx, p0), it = sfs.spike(p, r, h, o); if (!o.quiet) { sfs.chips(V(p.x, p.y + 0.6, p.z), Math.round(3 + r * 3), 10 + h, 0.16 + 0.05 * r, { dir: V(0, 1, 0), wide: 1.2 }); ctx.awk.billow(p, ctx.awk.low ? 2 : 3, r * 1.3, 2.4 * r, r, 0.6, 1.2, 1.6, 0.5); } return it; }
// a spike (or tree) going back into the floor now, d seconds to get there
export const lower = (o, d = 0.25) => { if (o && o.t >= 0) { o.d = Math.min(o.d, o.t); o.down = d; } };
// a held stone standing at p turned to face yaw, tipped by pitch
export const face = (o, yaw, pitch = 0) => { const cy = Math.cos(yaw / 2), sy = Math.sin(yaw / 2), cx = Math.cos(pitch / 2), sx = Math.sin(pitch / 2); o.q.set(cy * sx, sy * cx, -sy * sx, cy * cx); };
// bits of rock and leaves being pulled in to a point
export const gather = (ctx, m, p, r, n = 3, iv = 0.05) => { const i = Math.floor(m.t / (ctx.awk.low ? iv * 2 : iv)); if (m._ga === i) return; m._ga = i; ctx.sfs.chips(p, n, r * 3, 0.1 + r * 0.014, { to: p.clone(), r }); if (i % 2) ctx.sfs.leaves(p, 1, r * 2, 0.45, { to: p.clone(), r }); };
export const cut = (ctx, p, yaw, r, tilt, flip = 0, dur = 0.3) => ctx.sfs.cut(p, r, dur, tilt, yaw, flip);
// spikes going off one after another along a line from p, dir, every gap apart
export const line = (ctx, m, name, t0, p, dir, n, gap, r, h, iv = 0.04, o = {}) => { const i = Math.floor((m.t - t0) / iv), k = '_ln' + name; if (m.t < t0 || m[k] === i) return -1; m[k] = Math.min(i, n); if (i >= n) return -1; const s = V(dir.z, 0, -dir.x), w = (i % 2 ? 1 : -1) * (0.4 + 0.5 * Math.random()), q = V(p.x + dir.x * gap * i + s.x * w, 0, p.z + dir.z * gap * i + s.z * w), u = n > 1 ? i / (n - 1) : 1; burst(ctx, q, lerp(r, r * (o.grow || 1.6), u), lerp(h, h * (o.grow || 1.6), u), { lean: 0.35, dir: Math.atan2(dir.x, dir.z), dur: o.dur || 0.9, quiet: i % 2 === 1 && ctx.awk.low }); if (i % 2 === 0) ctx.say('crack', 0.55, rnd(0.9, 1.2)); ctx.shake(0.22); return i; };
// spikes going off round a circle, one after the other
export const ring = (ctx, m, name, t0, C, R, n, r, h, iv = 0.05, o = {}) => { const i = Math.floor((m.t - t0) / iv), k = '_rg' + name; if (m.t < t0 || i >= n || m[k] === i) return; m[k] = i; const w = i / n * TAU + m.yaw, p = V(C.x + Math.sin(w) * R, 0, C.z + Math.cos(w) * R); burst(ctx, p, r, h, { lean: o.lean === undefined ? 0.45 : o.lean, dir: w, dur: o.dur || 1.4, block: o.block }); ctx.shake(0.3); if (i % 2 === 0) ctx.say('crack', 0.6, rnd(0.75, 0.95)); };

// ---------- his poses ----------
// one knee up, ready to stamp. d = how far through the stamp
export const stomp = (d = 0) => (P) => { const q = (a, b) => a + (b - a) * d; P.bob = q(0.1, -0.9); P.torso.x = q(-0.25, 0.45); P.head.x = q(0.1, -0.2); P.legR.x = q(-1.7, -0.3); P.legR.b = q(1.8, 0.3); P.legL.x = q(0.05, -0.7); P.legL.b = q(0.2, 1.1); P.armL.x = P.armR.x = q(-0.5, 0.3); P.armL.z = q(1.0, 0.6); P.armR.z = q(-1.0, -0.6); P.armL.b = P.armR.b = q(1.3, 0.5); };
// both hands flat on the floor, crouched over them
export const earth = (k = 1) => (P) => { P.bob = -1.5 * k; P.torso.x = 0.95 * k; P.head.x = -0.6 * k; P.armL.x = P.armR.x = -0.75 * k; P.armL.z = 0.32 * k; P.armR.z = -0.32 * k; P.armL.b = P.armR.b = 0.1; P.legL.x = -1.55 * k; P.legR.x = -0.45 * k; P.legL.b = 2.1 * k; P.legR.b = 1.2 * k; };
// something big held over his head in both hands
export const heave = (k = 1, w = 0) => (P) => { P.bob = -0.45 * k; P.torso.x = -0.28 * k - w; P.head.x = -0.35 * k; P.armL.x = P.armR.x = (-2.75 - w) * k; P.armL.z = 0.55 * k; P.armR.z = -0.55 * k; P.armL.b = P.armR.b = 0.55 * k; P.legL.x = -0.55 * k; P.legR.x = 0.5 * k; P.legL.b = 0.6 * k; P.legR.b = 0.35 * k; };
// throwing it: from over his head down and forward. d = how far through
export const hurl = (d = 0) => (P) => { const q = (a, b) => a + (b - a) * d; P.bob = q(-0.45, -0.9); P.torso.x = q(-0.45, 0.75); P.head.x = q(-0.3, -0.35); P.armL.x = P.armR.x = q(-3.05, -1.25); P.armL.z = q(0.5, 0.15); P.armR.z = q(-0.5, -0.15); P.armL.b = P.armR.b = q(0.5, 0.06); P.legL.x = q(-0.6, -1.05); P.legR.x = q(0.55, 0.8); P.legL.b = q(0.6, 0.9); P.legR.b = 0.35; };
// both arms out wide (k = 0) to slammed together in front of him (k = 1)
export const clap = (k = 0) => (P) => { P.bob = -0.55; P.torso.x = 0.2 + 0.2 * k; P.head.x = -0.2; P.armL.x = P.armR.x = lerp(-0.6, -1.5, k); P.armL.z = lerp(1.35, -0.35, k); P.armR.z = lerp(-1.35, 0.35, k); P.armL.b = P.armR.b = lerp(0.55, 0.1, k); P.legL.x = -0.6; P.legR.x = 0.55; P.legL.b = 0.7; P.legR.b = 0.4; };
// both arms reaching out, then yanked back to his chest. k: 0 out, 1 pulled in
export const yank = (k = 0, s = 1) => (P) => { P.bob = -0.7; P.torso.x = lerp(0.35, -0.2, k); P.torso.y = 0.7 * s * k; P.head.x = -0.25; P.armL.x = P.armR.x = lerp(-1.5, -0.6, k); P.armL.z = lerp(0.15, 0.5, k); P.armR.z = lerp(-0.15, -0.5, k); P.armL.b = P.armR.b = lerp(0.1, 1.9, k); P.legL.x = lerp(-0.7, 0.4, k); P.legR.x = lerp(0.6, -0.6, k); P.legL.b = 0.7; P.legR.b = 0.6; };
// one arm swung across, the other braced. s = which way, k = how far
export const sweep = (s = 1, k = 0) => (P) => { const J = s > 0 ? P.armR : P.armL, K = s > 0 ? P.armL : P.armR; P.bob = -0.8; P.torso.y = lerp(-1.1, 1.0, k) * s; P.torso.x = 0.3; P.head.y = lerp(0.8, -0.7, k) * s; J.x = -1.45; J.z = lerp(-1.3, 0.6, k) * s; J.b = 0.1; K.x = -0.4; K.z = 0.8 * s; K.b = 1.4; P.legL.x = -0.75; P.legR.x = 0.7; P.legL.b = 0.9; P.legR.b = 0.5; };
// someone stuck fast in rock or vines, only the head moving
export const stuck = (t) => (P) => { P.torso.x = -0.05; P.head.x = -0.25 + 0.1 * Math.sin(t * 6); P.head.y = 0.35 * Math.sin(t * 4.3); P.armL.z = 0.25; P.armR.z = -0.25; P.armL.x = P.armR.x = 0.05; P.armL.b = P.armR.b = 0.15; P.legL.x = 0.05; P.legR.x = -0.05; };
// somebody held up by the arms, being pulled apart a bit
export const spread = (t) => (P) => { P.torso.x = -0.2; P.head.x = -0.4 + 0.15 * Math.sin(t * 5); P.armL.z = 1.45; P.armR.z = -1.45; P.armL.x = P.armR.x = -0.2; P.armL.b = P.armR.b = 0.1; P.legL.x = -0.2; P.legR.x = 0.25; P.legL.b = 0.5; P.legR.b = 0.3; };
