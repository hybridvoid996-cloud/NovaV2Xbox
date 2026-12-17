// What every one of Riftbound's moves is built from: his colours, his orbs, who he can catch, his hits, his poses,
// and his impact frames. Used by moves-rift.mjs (normal moves and finishers), moves-rift-awake.mjs and rift-orb.mjs.
import * as THREE from '/vendor/three/three.module.min.js';
import { V, hold } from './move-util.mjs?v=3';
import { rnd, UP } from './garoku-kit.mjs?v=1';
import { TRI, VOID } from './fx-rift.mjs?v=3';

export { TRI, VOID };
export const BLUE = 0x2f86ff, ICE = 0xa8dcff, RED = 0xff2238, ROSE = 0xff9aa8, PURP = 0x9b4dff, LILAC = 0xe2ccff, WHITE = 0xffffff, COLS = [BLUE, RED, PURP];
export const SB = [0x0a2a7a, BLUE, WHITE], SR = [0x5a0010, RED, WHITE], SP = [0x2a0a6a, PURP, WHITE], FIN_DMG = 26;
// colours for the shared fire shapes (fx-breath tone): blue, crimson, purple. SPACE = the deep space picture
export const TB = -2, TR = -1, TP = 1, SPACE = 16;

// ---------- little helpers ----------
export const tk = (m, n, iv) => { const i = Math.floor(m.t / iv); if (m['_' + n] === i) return false; m['_' + n] = i; return true; };
export const chest = (e, y = 2.9) => V(e.pos.x, e.pos.y + y, e.pos.z);
export const side = (f) => V(f.z, 0, -f.x);
export const around = (m, o, g) => { const f = m.f, s = side(f); return (b, y = 0, q = 0) => V(o.x + f.x * b + s.x * q, g + y, o.z + f.z * b + s.z * q); };
export const hand = (a) => { const h = V(); a.f.hand.R.getWorldPosition(h); return h; };
export const handL = (a) => { const h = V(); a.f.hand.L.getWorldPosition(h); return h; };
// anyone he can catch: guarding doesn't help against space bending
export const can = (d, a) => d !== a && !d.ko && !d.locked;
export const near = (ctx, a, p, r) => ctx.others.filter((d) => can(d, a) && Math.hypot(d.pos.x - p.x, d.pos.z - p.z) < r && Math.abs(d.pos.y - p.y) < 14);
export const inLine = (ctx, a, p, dir, len, w) => ctx.others.filter((d) => { if (!can(d, a)) return false; const v = V(d.pos.x - p.x, 0, d.pos.z - p.z), al = v.x * dir.x + v.z * dir.z; return al > -1 && al < len && v.lengthSq() - al * al < w * w && Math.abs(d.pos.y - p.y) < 12; });
export const spot = (m, ctx, max, def) => { const p = (m.aim && Math.hypot(m.aim.pos.x - m.a0.x, m.aim.pos.z - m.a0.z) < max ? m.aim.pos : m.a0.clone().addScaledVector(m.f, def)).clone(); ctx.collide(p); p.y = ctx.ground(p.x, p.z); return p; };
export const away = (A, B) => { const d = V(B.x - A.x, 0, B.z - A.z), n = d.length(); return n > 0.01 ? d.divideScalar(n) : V(1, 0, 0); };
// grab everyone in the list: they hang where the move puts them until it lets go (main.mjs lets go if the move is cut short)
export const grab = (m, a, list) => { m.more = m.more || []; for (const d of list) if (!m.more.includes(d) && d !== m.T) { hold(d, Math.atan2(a.pos.x - d.pos.x, a.pos.z - d.pos.z)); m.more.push(d); } };
export const caught = (m) => (m.more || []).filter((d) => d.locked);

// ---------- the orbs (fx-rift.mjs) ----------
// move one by changing o.p and o.r every frame; drop(o) lets it fade
export const orb = (ctx, p, r, color) => ctx.rfx.orb(p, r, color);
export function drop(o, fade = 0.25) { if (!o || !o.live) return; o.live = false; o.fade = fade; o.d = o.t + fade; }
export const dropAll = (m) => { for (const k of ['o1', 'o2', 'o3']) { drop(m[k]); m[k] = null; } };
// if a move is cut short, put its orbs away
export function dropRift(m) { if (!m) return; dropAll(m); for (const L of [m.shots, m.rain]) if (L) for (const S of L) drop(S.o); }

// ---------- impact frames ----------
// A few hard drawings in a row, each with rays out of the place it happened, and the game held still for a moment on each
// one. list = which drawings: 0 black on white, 1 white on black, 2 blue, 3 red, 4 purple. after = the picture that comes
// next. True while they're still going. Never more than three in a row: fast flashing makes some people ill
export function frames(ctx, m, name, t0, at, list, after = 0, iv = 0.07) {
  if (m.t < t0) return false; const i = Math.floor((m.t - t0) / iv), k = '_fr' + name;
  if (i < list.length) { if (m[k] !== i) { m[k] = i; ctx.grade(17, 1, 60, { snap: true, p: list[i], w: at, seed: Math.random() * 40 }); ctx.hitstop(0.035); } return true; }
  if (m[k] !== 'end') { m[k] = 'end'; ctx.grade(17, 0, 60, { snap: true }); if (after) ctx.grade(after, 1, 60, { snap: true }); } return false;
}

// ---------- effects ----------
// space being sucked into a point: streaks falling inward
export function pullFx(ctx, m, p, r, color, iv = 0.03) {
  const { awk } = ctx; if (tk(m, 'pf', awk.low ? iv * 2 : iv)) { const w = V(rnd(-1, 1), rnd(-0.5, 1), rnd(-1, 1)).normalize(), L = rnd(2, 4) * r / 6; awk.streak(p.clone().addScaledVector(w, r * rnd(0.6, 1.1)), w.clone().negate(), L, 0.14 + r * 0.006, 0.14, m._pf % 3 ? color === TRI ? COLS[m._pf % 3] : color : WHITE); }
}
// something blowing up in one of the three colours
export function pop(ctx, p, s, c, tone, sc) {
  const { fx, mfx, awk, brt, rfx } = ctx, g = ctx.ground(p.x, p.z);
  brt.ball(p, 3 * s, 0.45 + 0.12 * s, tone, 1); brt.spark(p, 2.4 * s, 0.2, sc); awk.star(p, 4 * s, 0.25, c); awk.dome(p, 3.6 * s, 0.35, c); rfx.shatter(p, 4.5 * s, 0.35 + 0.05 * s, c); rfx.shards(p, Math.round(7 * s), 22 + 5 * s, 0.35 + 0.12 * s, [c]);
  mfx.spin.wave(p, UP, 0.7, 6 * s, 0.4, c, { thick: 0.24 }); fx.burst(p, Math.round(8 * s), 22, c, 6);
  if (p.y - g < 5 * s) { mfx.shock(V(p.x, g, p.z), 14 * s, 0.45, c); fx.big.dust(V(p.x, g, p.z), Math.round(5 * s), 2 * s, 9 * s, 3 * s); }
  ctx.shake(0.35 + 0.3 * s); ctx.say('slam', 0.9, Math.max(0.5, 1.15 - 0.12 * s));
}
// the big one: all three colours at once. s = 1 is about forty across
// pit = how wide a crater is being made there
export function boom(ctx, p, s = 1, pit = 0) {
  const { fx, mfx, awk, brt, rfx } = ctx, g = ctx.ground(p.x, p.z), G = V(p.x, g, p.z), low = awk.low;
  rfx.nova(p, 40 * s, 1.2); rfx.nova(p, 26 * s, 0.8, WHITE); rfx.shatter(p, 34 * s, 0.7); rfx.shards(p, 60, 46 * Math.sqrt(s), 1.1 * Math.sqrt(s)); rfx.scar(G, 24 * s, 9, TRI, pit);
  brt.ball(p, 13 * s, 1, TP, 1.6); brt.spark(p, 10 * s, 0.3, SP); awk.star(p, 26 * s, 0.5, WHITE); brt.pillar(G, 6 * s, 200, 1.5, PURP); awk.column(G, 4.5 * s, 190, 1, WHITE);
  for (const [r, c, d] of [[34, BLUE, 0.7], [58, PURP, 0.9], [84, RED, 1.15]]) mfx.shock(G, r * s, d, c);
  for (let i = 0; i < 3; i++) mfx.spin.wave(p, i ? V(0.6 * (i - 1.5), 1, 0.5) : UP, 2, (22 + i * 9) * s, 0.75, COLS[i], { wait: i * 0.06, thick: 0.2 });
  fx.cracks(G, 2.2 * s); fx.debris(G, low ? 12 : 26, 1.4); fx.big.craterRocks(G, low ? 8 : 18, 6 * s, 13 * s); awk.rocks(G, low ? 10 : 22, 34, 0.9); awk.billow(G, low ? 7 : 14, 8 * s, 30 * s, 6 * s, 1.5, 0, 4, 0.8);
  ctx.say('slam', 1, 0.38); ctx.say('heavy', 1, 0.48); ctx.say('dash', 1, 0.4);
}
// stepping through space: a flash where he was and one where he comes out
// quick = many in a row: just the afterimage, a ring and the streak, so you can still see him
export function blinkFx(ctx, a, from, to, quick) {
  const { fx, mfx, awk, brt } = ctx; mfx.spin.ghost(a.f, 0.3, PURP, 0.8);
  for (const p of [from, to]) { const q = V(p.x, p.y + 3, p.z); mfx.spin.wave(q, UP, 0.5, 4.5, 0.26, PURP, { thick: 0.2 }); if (quick) continue; ctx.rfx.shatter(q, 5, 0.28, LILAC); brt.spark(q, 1.8, 0.16, SP, { kind: 1 }); fx.ring(p, 4, 0.25, PURP); }
  const d = to.clone().sub(from), L = d.length(); if (L > 1) awk.streak(V((from.x + to.x) / 2, from.y + 3, (from.z + to.z) / 2), d.normalize(), L, 0.25, 0.16, LILAC);
  ctx.say('dash', 0.8, 1.35);
}
// a hit from him: a star in the right colour and a ring
export function smack(ctx, p, dir, k, c, sc) { const { fx, mfx, brt } = ctx; brt.spark(p, 1 + 0.9 * k, 0.12 + 0.03 * k, sc, { kind: 1 }); mfx.spin.wave(p, dir, 0.5, 3 * k, 0.22, c, { thick: 0.2 }); if (k > 1.4) ctx.rfx.shatter(p, 2.6 * k, 0.24, c); fx.burst(p, Math.round(5 * k), 14 + 3 * k, c, 3); ctx.shake(Math.min(1.1, 0.15 * k)); ctx.hitstop(Math.min(0.1, 0.025 * k)); ctx.say(k > 1.7 ? 'heavy' : 'hit', Math.min(1, 0.55 + 0.25 * k), rnd(0.9, 1.1)); }

// ---------- his poses ----------
// one hand out, two fingers up: pointing at a spot
export const point = (s = 1, k = 1) => (P) => { const J = s > 0 ? P.armL : P.armR, K = s > 0 ? P.armR : P.armL; P.bob = -0.25 * k; P.torso.y = -0.35 * s * k; P.head.y = 0.25 * s * k; J.x = -1.55 * k; J.z = -0.1 * s * k; J.b = 0.05; K.x = 0.2 * k; K.z = 0.25 * (s > 0 ? -1 : 1) * k; K.b = 0.4 * k; P.legL.x = -0.3 * k; P.legR.x = 0.3 * k; };
// both hands out to the sides, one orb in each
export const hold2 = (k = 1, up = 0) => (P) => { P.bob = -0.4 * k; P.torso.x = -0.1 * k; P.head.x = -0.15 * k; P.armL.x = P.armR.x = (-0.9 - up) * k; P.armL.z = 0.75 * k; P.armR.z = -0.75 * k; P.armL.b = P.armR.b = 0.35 * k; P.legL.x = -0.4 * k; P.legR.x = 0.35 * k; P.legL.z = 0.2 * k; P.legR.z = -0.2 * k; };
// floating, arms open, head back
export const float = (k = 1) => (P) => { P.bob = 0.2 * k; P.torso.x = -0.25 * k; P.head.x = -0.35 * k; P.armL.x = P.armR.x = 0.15 * k; P.armL.z = 1.05 * k; P.armR.z = -1.05 * k; P.armL.b = P.armR.b = 0.3 * k; P.legL.x = 0.15 * k; P.legR.x = -0.25 * k; P.legR.b = 0.5 * k; P.legL.b = 0.2 * k; };
// one arm straight out at something, the other back: shooting. kick = how far the shot throws the arm up
export const gun = (s = 1, kick = 0) => (P) => { const J = s > 0 ? P.armR : P.armL, K = s > 0 ? P.armL : P.armR, q = s > 0 ? 1 : -1; P.bob = -0.55; P.torso.y = 0.75 * q; P.torso.x = 0.12 - 0.3 * kick; P.head.y = -0.65 * q; J.x = -1.5 - 0.75 * kick; J.pz = 0.5 - 0.4 * kick; J.b = 0.02 + 0.5 * kick; K.x = 0.5; K.z = -0.6 * q * -1; K.b = 1; P.legL.x = -0.7 * q; P.legR.x = 0.7 * q; P.legL.b = P.legR.b = 0.3; };
// straight up, arms back along the body
export const soar = (w = 0) => (P) => { P.torso.x = -0.08; P.head.x = -0.55; P.armL.x = P.armR.x = 0.35 + w; P.armL.z = 0.32; P.armR.z = -0.32; P.armL.b = P.armR.b = 0.15; P.legL.x = 0.12 + w; P.legR.x = 0.05 - w; P.legL.b = 0.25; P.legR.b = 0.7; };
// reaching out for it with one hand, leaning in
export const reach = (k = 1, j = 0) => (P) => { P.bob = -0.35 * k; P.torso.x = 0.18 * k + j; P.torso.y = 0.35 * k; P.head.x = -0.3 * k; P.armR.x = (-1.75 + j) * k; P.armR.pz = 0.4 * k; P.armR.b = 0.1; P.armL.x = 0.35 * k; P.armL.z = 0.55 * k; P.armL.b = 0.6 * k; P.legL.x = -0.5 * k; P.legL.b = 0.35 * k; P.legR.x = 0.5 * k; P.legR.b = 0.15 * k; };
