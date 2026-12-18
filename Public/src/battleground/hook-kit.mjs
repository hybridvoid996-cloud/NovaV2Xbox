// What every one of Rusty Hook's moves is built from: his colours, his hits (rusty iron and sea spray), throwing the
// hook out on its chain, his poses and his impact frames. Used by moves-hook.mjs, moves-hook-finish.mjs and
// moves-hook-awake.mjs. The water is Water Spirit's (ctx.wfx), the chains, hooks and anchors are his own (ctx.hfx).
import { V, TAU, finish, lerp } from './move-util.mjs?v=3';
import { rnd } from './garoku-kit.mjs?v=1';
import { hand, chest, can } from './rift-kit.mjs?v=3';
import { TEAL, FOAM, SEA, RUST, DEEP } from './fx-hook.mjs?v=1';

export { TEAL, FOAM, SEA, RUST, DEEP };
export const WHITE = 0xffffff, SR = [0x3a1406, RUST, 0xffe2cc], ST = [DEEP, TEAL, WHITE], HOOK_FIN_DMG = 26;
const UPV = V(0, 1, 0);

// ---------- putting things away ----------
export const dropAll = (ctx, m) => { for (const k of ['o1', 'o2', 'o3', 'o4']) { if (m[k]) ctx.hfx.drop(m[k]); m[k] = null; } };
export const home = (m, a, ctx, once, t, TE) => { if (t < TE - 0.15) return false; if (once('back')) ctx.hud(true); ctx.cine(null); if (t < TE) return false; dropAll(ctx, m); a.f.hookOut = false; a.grounded = true; a.pos.y = ctx.ground(a.pos.x, a.pos.z); finish(a, m); return true; };
export const done = (m, a, ctx) => { dropAll(ctx, m); a.f.hookOut = false; finish(a, m); return true; };
export const floorAt = (ctx, p) => { const q = p.clone(); q.y = ctx.ground(q.x, q.z); return q; };

// ---------- impact frames ----------
// The sea's splash frame (Water Spirit's) and the rust-on-black pen lines, one after the other. list = [mode, p] pairs.
// Never more than three in a row: fast flashing makes some people ill
export const F1 = [18, 1], F2 = [4, 2], F3 = [18, 2], F0 = [18, 0];
export function frames(ctx, m, name, t0, at, list, iv = 0.07) {
  if (m.t < t0) return false; const i = Math.floor((m.t - t0) / iv), k = '_fr' + name;
  if (i < list.length) { if (m[k] !== i) { if (m[k] >= 0 && list[m[k]][0] !== list[i][0]) ctx.grade(list[m[k]][0], 0, 60, { snap: true }); m[k] = i; ctx.grade(list[i][0], 1, 60, { snap: true, p: list[i][1], w: at, seed: Math.random() * 40 }); ctx.hitstop(0.035); } return true; }
  if (m[k] !== 'end') { const q = list[list.length - 1][0]; m[k] = 'end'; ctx.grade(q, 0, 60, { snap: true }); } return false;
}

// ---------- hitting things ----------
// one blow landing: rust flying off, sea spray. k = how hard (1 = a jab, 3 = a finisher)
export function smack(ctx, p, dir, k = 1) {
  const { mfx, brt, wfx, awk } = ctx; brt.spark(p, 1 + 0.75 * k, 0.13 + 0.03 * k, SR); wfx.splat(p, 1.4 + 1.1 * k, 0.2 + 0.04 * k, 9 + Math.round(k)); wfx.drops(p, Math.round(4 + 5 * k), 12 + 5 * k, 0.13 + 0.04 * k, { dir, wide: 0.9 }); mfx.spin.wave(p, dir, 0.5, 2.6 * k, 0.22, TEAL, { thick: 0.2 });
  if (k > 1.4) { brt.spark(p, 0.8 * k, 0.16, ST); awk.streak(p.clone().addScaledVector(dir, 1.5 * k), dir, 4 * k, 0.3 * k, 0.16, FOAM); }
  ctx.shake(Math.min(1.1, 0.16 * k)); ctx.hitstop(Math.min(0.1, 0.028 * k)); ctx.say(k > 1.7 ? 'heavy' : 'hit', Math.min(1, 0.5 + 0.22 * k), rnd(0.9, 1.05)); ctx.say('clank', Math.min(1, 0.3 + 0.2 * k), rnd(1.0, 1.15) - 0.06 * k);
}
// something heavy coming down: a wave thrown up all round, the floor cracking. s = 1 is about a car, 3 is the whole square
export function crash(ctx, p0, s = 1, o = {}) {
  const { fx, mfx, awk, wfx, brt } = ctx, low = awk.low, p = floorAt(ctx, p0), c = V(p.x, p.y + 1 + s, p.z);
  ctx.slam(V(p.x, 0, p.z), Math.min(16, 5 * s), Math.min(2.2, 1 * s)); if (o.ring !== false) wfx.crown(p, 2.6 * s + 1.6, 2 + 2.4 * s, 0.7 + 0.15 * s, 15 + Math.round(2 * s)); wfx.pool(p, 4 + 3.4 * s, 1.6 + 0.4 * s);
  wfx.drops(c, Math.round(18 + 14 * s), 20 + 7 * s, 0.2 + 0.08 * s); wfx.splat(c, 3.4 * s, 0.3, 13); brt.spark(c, 2.6 * s, 0.2, SR);
  mfx.shock(p, 18 * s, 0.5, FOAM); mfx.shock(p, 12 * s, 0.45, TEAL); fx.ring(p, 10 * s, 0.4, SEA); fx.cracks(p, Math.min(2.4, 1.1 * s)); fx.debris(p, Math.round(8 * s), 1); awk.rocks(p, low ? 4 : Math.round(6 * s), 16 + 6 * s, 0.4 + 0.15 * s);
  ctx.shake(0.6 + 0.5 * s); ctx.hitstop(0.05 + 0.03 * Math.min(3, s)); ctx.flash(Math.min(0.35, 0.1 * s)); ctx.say('slam', 1, 1.05 - 0.16 * s); ctx.say('splash', 1, 0.95 - 0.12 * s); ctx.say('clank', 0.8, 0.8 - 0.08 * s); if (s > 1.4) ctx.say('surge', 1, 0.8);
}
// rust and spray coming off a chain or hook going fast
export const trail = (ctx, m, p, iv = 0.05) => { const i = Math.floor(m.t / (ctx.awk.low ? iv * 2 : iv)); if (m._tr === i) return; m._tr = i; ctx.wfx.drops(p, 2, 5, 0.12, { dir: UPV }); if (i % 2) ctx.brt.spark(p, 0.5, 0.1, SR); };

// ---------- the hook on its chain ----------
// the hook out at p on the end of chain i from his hand, pointing the way it's going. roll turns it
export function line(ctx, a, i, p, dir, s = 0.42, o = {}) { const h = hand(a); ctx.hfx.chain(i, h, p, { size: 0.55 + s * 0.4, sag: o.sag, wave: o.wave, grow: o.grow }); return ctx.hfx.hook(i, p, dir, s, o.roll || 0, o.hot === undefined ? a.f.hookHot : o.hot); }
// where the hook sits when it's stuck in somebody: in their chest, from the side facing him
export const inChest = (d, from, y = 2.6) => { const v = V(from.x - d.pos.x, 0, from.z - d.pos.z).normalize(); return V(d.pos.x + v.x * 0.7, d.pos.y + y, d.pos.z + v.z * 0.7); };

// how far p is from the line a to b
const toLine = (p, a, b) => { const d = b.clone().sub(a), k = d.lengthSq(); return p.distanceTo(a.clone().addScaledVector(d, k ? Math.max(0, Math.min(1, p.clone().sub(a).dot(d) / k)) : 0)); };
// The hook flying out from his hand towards whoever he's aiming at, and the chain behind it. Gives back who it stuck in
// once it does, 'miss' once it has come all the way back empty, or null while it's still going
export function cast(m, a, dt, ctx, L, SPD, i = 0) {
  const hR = hand(a); a.f.hookOut = true; m.d = Math.max(0, (m.d || 0) + (m.back ? -SPD * 1.5 : SPD) * dt); const g = m.aim && can(m.aim, a) ? chest(m.aim, 2.6).sub(hR) : null;
  if (!m.dir) m.dir = g && g.length() < L + 4 ? g.normalize() : m.f.clone().add(V(0, 0.05, 0)).normalize(); else if (g && !m.back && g.length() < L + 4) m.dir.lerp(g.normalize(), 1 - Math.exp(-dt * (m.aim.down > 0 ? 40 : 9))).normalize();      // someone flying back can't dodge it
  const tip = hR.clone().addScaledVector(m.dir, m.d); line(ctx, a, i, tip, m.dir.clone().add(V(0, -0.6, 0)), 0.42, { sag: m.back ? 0.6 : 0.15, roll: m.t * 14 }); trail(ctx, m, tip); const was = m.tip || hR; m.tip = tip;
  if (m.back) return m.d > 0 ? null : 'miss';
  const v = ctx.others.find((d) => can(d, a) && toLine(chest(d, 2.6), was, tip) < 2.9);      // anywhere along the way since the last frame
  if (v) { ctx.say('clank', 1, 0.8); ctx.hit(v, 3, false, a); smack(ctx, chest(v), m.dir, 1); return v; }
  if (m.d > L || tip.y < ctx.ground(tip.x, tip.z) + 0.3) { m.back = true; ctx.say('clank', 0.6, 1.2); } return null;
}

// ---------- his poses ----------
// the hook arm back over his shoulder, ready to throw. k = how far
export const windup = (k = 1) => (P) => { P.bob = -0.5 * k; P.torso.x = -0.2 * k; P.torso.y = -0.7 * k; P.head.y = 0.45 * k; P.armR.x = -2.6 * k; P.armR.z = -0.35 * k; P.armR.b = 1.2 * k; P.armL.x = -1.2 * k; P.armL.z = 0.35 * k; P.armL.b = 0.3 * k; P.legL.x = -0.7 * k; P.legL.b = 0.5 * k; P.legR.x = 0.55 * k; P.legR.b = 0.3 * k; };
// thrown: hook arm out straight in front of him
export const throwOut = (k = 1) => (P) => { P.bob = -0.7 * k; P.torso.x = 0.35 * k; P.torso.y = 0.55 * k; P.head.y = -0.4 * k; P.armR.x = -1.55 * k; P.armR.pz = 0.5 * k; P.armR.b = 0.05; P.armL.x = 0.6 * k; P.armL.z = 0.55 * k; P.armL.b = 0.7 * k; P.legL.x = -1.0 * k; P.legL.b = 0.9 * k; P.legR.x = 0.75 * k; P.legR.b = 0.35 * k; };
// pulling on the chain with both hands, leaning back. k = how far back
export const reel = (k = 1, j = 0) => (P) => { P.bob = -0.85; P.torso.x = lerp(0.2, -0.45, k) + j; P.torso.y = 0.25; P.head.x = -0.15; P.armR.x = lerp(-1.5, -0.55, k); P.armL.x = lerp(-1.4, -0.7, k); P.armR.z = -0.2; P.armL.z = 0.35; P.armR.b = lerp(0.1, 1.5, k); P.armL.b = lerp(0.2, 1.7, k); P.legL.x = lerp(-0.9, -0.2, k); P.legR.x = lerp(0.6, 1.1, k); P.legL.b = 0.8; P.legR.b = 0.5; };
// swinging the chain round his head, hook arm up. w = where round it is
export const twirl = (w = 0) => (P) => { P.bob = -0.55; P.torso.x = 0.05; P.torso.y = 0.4 * Math.sin(w); P.head.x = -0.25; P.armR.x = -2.75 + 0.2 * Math.sin(w); P.armR.z = -0.5 - 0.3 * Math.cos(w); P.armR.b = 0.25; P.armL.x = -0.4; P.armL.z = 0.8; P.armL.b = 0.9; P.legL.x = -0.6; P.legR.x = 0.55; P.legL.b = 0.7; P.legR.b = 0.4; };
// heaving something over his head on the chain, from in front of him to behind. d = how far
export const heave = (d = 0) => (P) => { P.bob = lerp(-0.9, -0.5, d); P.torso.x = lerp(0.4, -0.5, d); P.head.x = lerp(-0.1, -0.45, d); P.armL.x = P.armR.x = lerp(-1.3, -2.9, d); P.armL.z = 0.3; P.armR.z = -0.3; P.armL.b = P.armR.b = lerp(0.3, 0.6, d); P.legL.x = lerp(-0.9, -0.4, d); P.legR.x = lerp(0.6, 0.8, d); P.legL.b = 0.8; P.legR.b = 0.4; };
// bringing it down from over his head to in front of him. d = how far
export const slamDown = (d = 0) => (P) => { const q = (a, b) => a + (b - a) * d; P.bob = q(-0.45, -1.0); P.torso.x = q(-0.5, 0.8); P.head.x = q(-0.3, -0.35); P.armL.x = P.armR.x = q(-3.0, -1.1); P.armL.z = q(0.45, 0.12); P.armR.z = q(-0.45, -0.12); P.armL.b = P.armR.b = q(0.5, 0.05); P.legL.x = q(-0.6, -1.1); P.legR.x = q(0.55, 0.85); P.legL.b = q(0.6, 1.0); P.legR.b = 0.4; };
// feet planted wide, both hands low on the chain, hauling something up out of the ground
export const plant = (k = 1) => (P) => { P.bob = -1.3 * k; P.torso.x = 0.55 * k - 0.9 * k * k * 0.5; P.head.x = -0.4 * k; P.armL.x = P.armR.x = -0.9 * k; P.armL.z = 0.25; P.armR.z = -0.25; P.armL.b = P.armR.b = 0.4 * k; P.legL.x = -1.2 * k; P.legR.x = 0.9 * k; P.legL.b = 1.3 * k; P.legR.b = 0.5 * k; P.legL.z = 0.25 * k; P.legR.z = -0.25 * k; };
// somebody hanging off a hook by the chest, arms and legs dangling
export const hung = (t) => (P) => { P.torso.x = 0.35; P.head.x = 0.5 + 0.1 * Math.sin(t * 5); P.armL.x = P.armR.x = -0.3 + 0.2 * Math.sin(t * 4); P.armL.z = 0.35; P.armR.z = -0.35; P.armL.b = P.armR.b = 0.3; P.legL.x = 0.25 + 0.15 * Math.sin(t * 3.4); P.legR.x = -0.1; P.legL.b = 0.5; P.legR.b = 0.8; };
