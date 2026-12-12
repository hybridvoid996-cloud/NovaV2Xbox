// Galaxy Garoku: the scene where he takes the gift and turns into the night sky, and his five galaxy moves.
// You get here by putting Death Mark on someone while awakened, then landing Sky Eater on that same person.
// Works like moves.mjs: each step function returns true when the move is over. Effects for all of it are in fx-galaxy.mjs.
import { c01, ease, out, lerp, seg, V, TAU, fling, floor, finish, rocked, limp, hold } from './move-util.mjs?v=3';
import { kit, film, open, shade, blend, REST, snap, pull, rnd, UP, sink, tuck, plunge, kneeUp, carry, fistSky, load, punch, swipe, heel, round, cast, haul, curl, loom, wide, palm, flat } from './garoku-kit.mjs?v=1';

export const GALAXY_MOVES = [
  { kind: 'reap', name: 'Star Reaper', cd: 8, miss: 8, range: 18, free: true, full: true },
  { kind: 'planet', name: 'Planet Fall', cd: 14, miss: 14, range: 60, free: true, full: true },
  { kind: 'hole', name: 'Black Hole', cd: 16, miss: 16, range: 28, free: true, full: true },
  { kind: 'bang', name: 'Big Bang', cd: 30, miss: 4, range: 22 },
  { kind: 'const', name: 'Zodiac', cd: 20, miss: 4, range: 24 },
];
export const GALAXY_TIME = 45;      // how long Galaxy lasts
export const GALAXY_WINDOW = 7;     // seconds you get to press G once it's unlocked

// purple, pink, blue, pale blue. STARS = a hit spark from deep purple to white
const GP = 0x9a5cff, GPINK = 0xff6ad5, GBLUE = 0x4f9dff, GCY = 0xa8ecff, GW = 0xffffff, GOLD = 0xffc24a, FIRE = 0xff8a30, GSTAR = [0x1c0840, 0x9a5cff, 0xffffff];
const VOID = 150;
const K = (m, a, ctx) => m.K && m.K.ctx === ctx ? m.K.k : (m.K = { ctx, k: kit(m, a, ctx) }).k;
const tk = (m, n, iv) => { const i = Math.floor(m.t / iv); if (m['_' + n] === i) return false; m['_' + n] = i; return true; };
const ch = (e, y = 2.9) => V(e.pos.x, e.pos.y + y, e.pos.z);
const wp = (o) => o.getWorldPosition(V());
// arms out holding something in both hands / one arm reaching for it
const offer = (k = 1) => (P) => { P.torso.x = 0.12 * k; P.head.x = 0.28 * k; P.armL.x = P.armR.x = -1.3 * k; P.armL.z = -0.3 * k; P.armR.z = 0.3 * k; P.armL.b = P.armR.b = 0.45 * k; };
const reach = (k = 1) => (P) => { P.torso.x = 0.1 * k; P.torso.y = 0.25 * k; P.head.x = 0.15 * k; P.armR.x = -1.45 * k; P.armR.z = 0.12 * k; P.armR.b = 0.25 * k; P.armL.z = 0.25 * k; P.armL.b = 0.4 * k; };
const hold2 = (k = 1) => (P) => { P.torso.x = -0.05 * k; P.head.x = 0.35 * k; P.armL.x = P.armR.x = -1.05 * k; P.armL.z = -0.45 * k; P.armR.z = 0.45 * k; P.armL.b = P.armR.b = 1.15 * k; };
const flinch = (j) => (P) => { rocked(1, 1)(P); P.head.x = -0.45 + j; P.armL.x = P.armR.x = -1.6; P.armL.b = P.armR.b = 1.6; P.armL.z = -0.4; P.armR.z = 0.4; };

// one galaxy blow landing: a star burst, a pale ring, purple sparks and streaks
function gblow(ctx, p, dir, k = 1, col = GPINK) {
  const { fx, mfx, awk, brt } = ctx; brt.spark(p, 1.1 + 1.05 * k, 0.13 + 0.03 * k, GSTAR); mfx.spin.wave(p, dir, 0.6, 3.6 * k, 0.26, GCY, { thick: 0.24 }); fx.burst(p, Math.round(6 * k), 14 + 3 * k, GP, 2);
  for (let i = 0; i < Math.min(5, 1 + Math.round(k)); i++) { const w = V(rnd(-1, 1), rnd(-0.7, 1), rnd(-1, 1)).addScaledVector(dir, 0.6).normalize(); awk.streak(p.clone().addScaledVector(w, 1.4 * k), w, rnd(3, 6) * k, 0.34 * k, 0.2, i % 2 ? col : GBLUE); }
  ctx.shake(Math.min(1.1, 0.16 * k)); ctx.hitstop(Math.min(0.11, 0.028 * k)); ctx.say(k > 1.7 ? 'heavy' : 'hit', Math.min(1, 0.55 + 0.25 * k), rnd(0.9, 1.1));
}
// something huge hitting the floor, in his colours
function gquake(ctx, p0, s = 1, o = {}) {
  const { fx, mfx, awk, brt } = ctx, p = p0.clone(); p.y = ctx.ground(p.x, p.z);
  ctx.slam(V(p.x, 0, p.z), Math.min(10, 5.2 * s), 1.1 * s); mfx.shock(p, 22 * s, 0.5, GW); mfx.shock(p, 15 * s, 0.42, GP); fx.ring(p, 13 * s, 0.4, GP); awk.fan(p, 8.5 * s, 0.26, 0xd9c8ff);
  fx.cracks(p, 1.5 * s); fx.debris(p, Math.round(14 * s), 1.1); awk.plates(p, 5.4 * s, 0.62 * s, 2.2); awk.rocks(p, Math.round(12 * s), 26 + 9 * s, 0.6 * s); awk.billow(p, 8, 3 * s, 14 * s, 3.8 * s, 0.85, 2, 4, 0.85);
  brt.spark(V(p.x, p.y + 1.4, p.z), 4 * s, 0.2, GSTAR); fx.burst(V(p.x, p.y + 1, p.z), Math.round(18 * s), 24, GP, 10);
  ctx.shake(0.75 + 0.45 * s); ctx.hitstop(0.06 + 0.04 * s); ctx.flash(o.flash === undefined ? 0.2 : o.flash); ctx.say('slam', 1, 1.05 - 0.16 * s);
}
// whoever is in front of him within r (and not behind), for the sweeping moves
function inFront(ctx, a, r, dot = 0.15) {
  const f = V(Math.sin(a.yaw), 0, Math.cos(a.yaw)), L = [];
  for (const d of ctx.others) { if (!open(d, null)) continue; const x = d.pos.x - a.pos.x, z = d.pos.z - a.pos.z, q = Math.hypot(x, z); if (q > r || Math.abs(d.pos.y - a.pos.y) > 6) continue; if (q > 2.5 && (x * f.x + z * f.z) / q < dot) continue; L.push(d); }
  return L;
}
function around(ctx, p, r) { const L = []; for (const d of ctx.others) { if (!open(d, null)) continue; if (Math.hypot(d.pos.x - p.x, d.pos.z - p.z) < r && Math.abs(d.pos.y - p.y) < 14) L.push(d); } return L; }
const gwhiff = (m, a, ctx, once) => {
  const u = c01(m.t / 0.5), k = out(u), A = a.pos; A.copy(m.a0).addScaledVector(m.f, 6 * k); ctx.collide(A); A.y = ctx.ground(A.x, A.z); a.override = blend(swipe(1, k, 0.3), REST, ease(seg(u, 0.7, 1)));
  if (once('g')) { ctx.mfx.slash(V(A.x + m.f.x * 3, A.y + 2.8, A.z + m.f.z * 3), a.yaw, 7, -0.4, 0.3, GP); ctx.brt.spark(V(A.x + m.f.x * 4, A.y + 3, A.z + m.f.z * 4), 2, 0.2, GSTAR); }
  if (m.t < 0.5) return false; finish(a, m); return true;
};

// ================= the scene =================
// He stands alone. Grey: close on his hand, his shoulder, his face. The one he beat holds out a white box. He takes it and it opens onto space.
// Black. A cocoon of smoke. A spiral of fire, red shards, the square in the dark with something breaking out of him.
// Lances of light, his body turning into stars with lines between them, a white and purple blast, and he stands in deep space.
// Then he's back on the square, made of the night sky.
function stepGalaxy(m, a, dt, ctx, once) {
  const { fx, mfx, awk, brt, ink } = ctx, gx = ctx.gfx, t = m.t, A = a.pos, f = m.f, sd = m.side || 1, s = V(f.z, 0, -f.x), o0 = m.a0, g = m.g, W = mfx.spin;
  const at = (b, y = 0, q = 0) => V(o0.x + f.x * b + s.x * q * sd, g + y, o0.z + f.z * b + s.z * q * sd), vat = (b, y = 0, q = 0) => at(b, VOID + y, q);
  const B1 = 1.25, B2 = 1.45, C1 = 2.05, C2 = 2.7, B3 = 3.35, G2 = 4.2, B4 = 5.0, R2 = 5.7, B5 = 6.3, B6 = 7.5, B7 = 8.5, B8 = 9.9, B9 = 10.35, B10 = 10.75, B11 = 11.6, B12 = 12.0, B13 = 12.3, B14 = 15.5, B15 = 18.1, B16 = 18.45, B17 = 19.2, B18 = 21.6, TE = 23.2;
  const here = (p) => { A.copy(p); }, inVoid = (t >= B1 && t < B10) || (t >= B12 && t < B18);
  if (once('in')) { ctx.hud(false); ctx.say('charge', 0.8, 0.45); a.vel.set(0, 0, 0); }
  a.spinX = 0; a.yaw = m.yaw; a.f.root.visible = true;
  if (inVoid) here(vat(0)); else here(at(0));
  const G = ctx.giver ? ctx.giver(t >= B3 - 0.05 && t < B6 ? m.from || null : undefined) : null;
  // ---- on the square, alone ----
  if (t < B1) {
    const u = seg(t, 0, B1); if (once('grey')) { ctx.grade(1, 0.75, 2.5); ctx.say('rise', 0.6, 0.5); }
    ctx.dim(0.55 * u); a.override = blend(REST, loom(0.6), ease(u)); film(ctx, m, 'open', at(lerp(-15, -10, ease(u)), lerp(5.5, 4.2, u), 9), at(0, 3.2), 56);
    return false;
  }
  if (t < B2) { ctx.back(3, vat(0), 60); ctx.dim(0); a.f.root.visible = false; film(ctx, m, 'blk', vat(-6, 3, 0), vat(0, 3), 60); return false; }
  // ---- grey: close on him, white wind behind ----
  if (t < B3) {
    if (once('g1')) { ctx.grade(1, 1, 60, { snap: true }); ctx.say('heavy', 0.5, 0.6); }
    ctx.back(2, vat(0), 60); a.override = loom(1, 0.01 * Math.sin(t * 9)); m.aura = 0.35;
    if (tk(m, 'ws', 0.05)) { const y = rnd(0, 7), q = rnd(-9, 9); awk.streak(vat(rnd(-14, 6), y, q), V(f.x, 0, f.z), rnd(10, 18), rnd(0.08, 0.25), 0.3, 0xe8e8ee); }
    if (tk(m, 'sp', 0.12)) brt.spark(vat(rnd(-3, 3), rnd(1, 6), rnd(-3, 3)), 0.5, 0.25, [0x999999, 0xdddddd, 0xffffff]);
    if (t < C1) film(ctx, m, 'c1', vat(1.7, 1.1, 2.3), vat(0.2, 2.5, 0.5), 50, 0, 0.25);
    else if (t < C2) film(ctx, m, 'c2', vat(-2.4, 5.4, -1.9), vat(0.6, 3.6, 0), 48, 0, -0.2);
    else film(ctx, m, 'c3', vat(lerp(2.9, 2.4, seg(t, C2, B3)), 3.7, 1.1), vat(0, 4.25, 0), 40);
    return false;
  }
  // ---- the one he beat holds out the gift ----
  const gp = vat(4.2), cubeAt = () => (G ? wp(G.f.hand.L).add(wp(G.f.hand.R)).multiplyScalar(0.5).add(V(-f.x * 0.55, 0.15, -f.z * 0.55)) : vat(3.1, 2.9));
  if (G) { G.pos.copy(gp); G.yaw = m.yaw + Math.PI; }
  if (t < B4) {
    ctx.back(2, vat(0), 60); a.override = loom(1); if (G) G.override = offer(1);
    gx.cube(cubeAt(), 0.95, 0, m.yaw + 0.5 * Math.sin(t * 0.7));
    if (tk(m, 'pt', 0.09)) awk.puff(gp.x + rnd(-4, 4), gp.y + rnd(5, 8), gp.z + rnd(-4, 4), rnd(-1, 1), -rnd(1.5, 3), rnd(-1, 1), 0.12, 0.2, 1.6, 2, 0.9, 0);
    if (tk(m, 'ws', 0.07)) awk.streak(vat(rnd(-6, 12), rnd(0, 7), rnd(-9, 9)), V(-f.x, 0, -f.z), rnd(10, 16), rnd(0.06, 0.2), 0.3, 0xe8e8ee);
    if (t < G2) film(ctx, m, 'g1', vat(-1.9, 4.7, 1.9), vat(4.2, 3.3, 0), 46);
    else film(ctx, m, 'g2', vat(lerp(0.6, 1.0, seg(t, G2, B4)), 3.9, -1.4), vat(4.2, 3.3, 0), 46);
    return false;
  }
  // ---- he looks at it, and takes it ----
  if (t < B5) {
    ctx.back(2, vat(0), 60); const u = seg(t, B4, B5), k = ease(seg(t, B4 + 0.5, B5 - 0.15)); a.override = blend(loom(1), reach(1), k); if (G) G.override = blend(offer(1), REST, ease(seg(t, B5 - 0.4, B5)));
    const cp = cubeAt().lerp(wp(a.f.hand.R).add(V(f.x * 0.45, 0, f.z * 0.45)), ease(seg(t, B5 - 0.45, B5)));
    gx.cube(cp, 0.95, 0.12 * u, m.yaw + 0.4);
    if (t > R2 && once('grab')) { ctx.say('heavy', 0.7, 0.8); ctx.shake(0.25); brt.spark(cp, 1.2, 0.2, [0x9a9a9a, 0xffffff, 0xffffff]); }
    if (t < R2) film(ctx, m, 'r1', vat(2.5, 4.0, -1.0), vat(0, 4.3, 0), 38); else film(ctx, m, 'r2', vat(1.5, 3.7, 2.5), vat(2.4, 3.1, 0), 40);
    return false;
  }
  // ---- it opens: the colour comes back and space pours out ----
  if (t < B6) {
    const u = seg(t, B5, B6), cp = wp(a.f.hand.R).add(V(f.x * 0.5, 0.1, f.z * 0.5));
    m.aura = undefined; if (once('open')) { ctx.grade(0, 0, 60, { snap: true }); ctx.say('charge', 1, 0.8); ctx.flash(0.35); W.wave(cp, f, 0.3, 4, 0.4, GPINK); }
    gx.space(vat(0), 70, 0); a.override = reach(1); gx.cube(cp, 0.95, Math.min(1, u * 1.4), m.yaw + 0.4 + u, 1 - seg(u, 0.85, 1));
    gx.sun(0, cp.clone().addScaledVector(f, 0.2), lerp(1.5, 9, out(u)), 1, Math.min(1, u * 4));
    if (tk(m, 'ry', 0.035)) { const w = V(rnd(-1, 1), rnd(-0.6, 1), rnd(-1, 1)).normalize(); awk.streak(cp.clone().addScaledVector(w, 0.6), w, rnd(4, 9), rnd(0.1, 0.3), 0.3, Math.random() < 0.5 ? GPINK : GP); }
    if (tk(m, 'st', 0.08)) brt.spark(cp.clone().add(V(rnd(-2, 2), rnd(-1, 2), rnd(-2, 2))), 0.7, 0.25, GSTAR);
    if (u > 0.82 && once('pour')) { gx.nova(cp, 4, 0.5); ctx.flash(0.5); }
    film(ctx, m, 'op', vat(lerp(1.3, 1.9, u), 3.4, 2.3), cp, lerp(44, 30, ease(u)), 0, 0.05);
    return false;
  }
  // ---- black ----
  if (t < B7) { gx.space(vat(0), 70, 4); a.f.root.visible = false; if (once('blk2')) ctx.say('heavy', 0.45, 0.45); if (t > B6 + 0.5 && once('beat')) ctx.say('heavy', 0.35, 0.4); film(ctx, m, 'blk2', vat(-8, 3, 0), vat(0, 3), 55); return false; }
  // ---- inside a cocoon of smoke ----
  if (t < B8) {
    const u = seg(t, B7, B8), c = vat(0, 3); gx.space(vat(0), 46, 2); a.override = curl(1, 0.04 * Math.sin(t * 40)); a.f.root.visible = true;
    for (let i = 0; i < 2; i++) { const w = t * (3 + i * 2) + i * Math.PI, r = 3.6 + 0.4 * Math.sin(t * 5 + i); ink.ribbon(i, V(c.x + Math.cos(w) * r, c.y - 2 + Math.sin(t * 3 + i) * 1.5, c.z + Math.sin(w) * r), V(c.x + Math.cos(w + 2.5) * r, c.y + 2.2, c.z + Math.sin(w + 2.5) * r), 0.5, 1.2); }
    if (tk(m, 'sh', 0.16)) brt.shell(c, lerp(3.2, 4, u), 0.45, -1); gx.sun(0, c, 1.4 + 0.5 * Math.sin(t * 7), 1, 0.9);
    if (tk(m, 'pf', 0.1)) { const w = rnd(0, TAU), r = rnd(6, 12); awk.puff(c.x + Math.cos(w) * r, c.y + rnd(-3, 3), c.z + Math.sin(w) * r, -Math.cos(w) * 5, rnd(-1, 1), -Math.sin(w) * 5, 1.2, 2.4, 0.9, 2, 0.8, 0); }
    if (once('coc')) ctx.say('roar', 0.5, 0.5);
    film(ctx, m, 'coc', vat(lerp(-11, -7, ease(u)), lerp(5, 3.6, u), lerp(6, 3.5, u)), c, lerp(62, 46, ease(u)), 0, 0.1 * Math.sin(t * 2));
    return false;
  }
  // ---- a spiral of fire ----
  if (t < B9) {
    const c = vat(0, 3); ctx.back(1, vat(0), 60); a.override = curl(1); a.f.root.visible = true;
    if (once('fire')) { ctx.flash(0.7); ctx.shake(1.2); ctx.say('slam', 1, 0.7); for (let i = 0; i < 4; i++) brt.halo(c, 2 + i, 14 + i * 4, 0.42, { tone: 0, tilt: rnd(-0.8, 0.8), thick: 0.7 }); brt.ball(c, 4, 0.45, 0, 1); }
    gx.sun(0, c, 14, 0, 1); film(ctx, m, 'fire', vat(-9, 3.5, 0.5), c, 58, 0, 0.3);
    return false;
  }
  // ---- red and black shards ----
  if (t < B10) {
    const c = vat(0, 3); ctx.back(2, vat(0), 60); a.override = wide(1.1);
    if (once('shard')) { ink.scraps(c, 30, 40, 1.3, UP); fx.burst(c, 30, 34, 0xff1e2c, 6); for (let i = 0; i < 5; i++) awk.claws(c.clone().add(V(rnd(-2, 2), rnd(-1, 2), rnd(-2, 2))), rnd(-1, 1), rnd(8, 12), 0.6, 0.35, 3, 1, i % 2 ? 0x150005 : 0xff1e2c); brt.spark(c, 6, 0.3, [0x150005, 0xff1e2c, 0xffffff]); ctx.shake(1); ctx.hitstop(0.06); }
    film(ctx, m, 'shard', vat(-7, 2.4, -3), c, 64, 0, -0.25);
    return false;
  }
  // ---- the square in the dark, something breaking out of him ----
  if (t < B12) {
    const u = seg(t, B10, B12); ctx.dim(0.85); a.override = blend(wide(1.1), loom(1, 0.03 * Math.sin(t * 30)), ease(c01(u * 3))); ink.pool(A, lerp(3, 16, ease(u)), 0.1);
    if (t < B11) { if (once('sq')) { ctx.say('roar', 0.7, 0.6); ctx.shake(0.4); } film(ctx, m, 'sq', at(-42, 9, 6), at(0, 2), 52); }
    else {
      if (once('spike')) { const p = at(0); awk.fan(p, 20, 0.4, GW); mfx.shock(p, 44, 0.45, GW); mfx.shock(p, 30, 0.4, GOLD); fx.burst(at(0, 3), 26, 40, GOLD, 8); for (let i = 0; i < 10; i++) { const w = i / 10 * TAU; awk.streak(at(0, 2.5 + rnd(-1, 2)), V(Math.cos(w), rnd(-0.1, 0.4), Math.sin(w)), rnd(12, 20), 0.35, 0.35, i % 3 ? GOLD : GW); } ctx.flash(0.4); ctx.shake(1.4); ctx.say('slam', 1, 0.9); fx.cracks(p, 2); }
      film(ctx, m, 'spike', at(-17, 4, 5), at(0, 3), 62, 0, 0.12);
    }
    return false;
  }
  if (t < B13) { gx.space(vat(0), 70, 4); a.f.root.visible = false; film(ctx, m, 'blk3', vat(-8, 3, 0), vat(0, 3), 55); return false; }
  // ---- lances of light: he goes dark and starts to fill with stars ----
  if (t < B14) {
    const u = seg(t, B13, B14), c = vat(0, 3); if (once('lance')) { ctx.dim(0); a.f.gal = true; a.f.galFast = 0.55; ctx.say('rise', 1, 0.6); ctx.trail(a, 'armR', 3, GP); ctx.trail2(a, 'armL', 3, GPINK); }
    gx.space(vat(0), 70, 3); const n = Math.min(5, Math.floor(u * 6)); a.override = n % 2 ? fistSky(1) : wide(1.15); a.yaw = m.yaw + (n % 3) * 0.5;
    if (tk(m, 'ln', 0.03)) { const w = rnd(0, TAU), r = rnd(3, 12); awk.streak(c.clone().add(V(Math.cos(w) * r, rnd(-12, -4), Math.sin(w) * r)), V(rnd(-0.15, 0.15), 1, rnd(-0.15, 0.15)).normalize(), rnd(14, 28), rnd(0.2, 0.7), 0.3, [GP, GPINK, GBLUE, GCY][Math.floor(rnd(0, 4))]); }
    if (n !== m.ln) { m.ln = n; brt.pillar(vat(rnd(-6, 6), -20, rnd(-6, 6)), rnd(0.8, 1.6), 50, 0.5, [GP, GPINK, GBLUE][n % 3]); W.wave(c, UP, 1, 9, 0.3, n % 2 ? GPINK : GCY, { thick: 0.25 }); ctx.say('swingBig', 0.6, 0.9 + n * 0.08); ctx.shake(0.3); }
    const shots = [[vat(5, 1, 6), vat(0, 3.5), 58, 0.4], [vat(-3, 8, 3), vat(0, 2.5), 70, -0.3], [vat(0, 2.5, -7), vat(0, 3.8), 50, 0.6], [vat(7, -1, -2), vat(0, 4.5), 64, -0.5], [vat(-6, 4, -5), vat(0, 3), 56, 0.3], [vat(2.5, 3.6, 2.5), vat(0, 4), 42, -0.15]];
    const S = shots[n]; film(ctx, m, 'ln' + n, S[0], S[1], S[2], 0, S[3]);
    return false;
  }
  // ---- his body is the night sky, with lines between the stars ----
  if (t < B15) {
    const u = seg(t, B14, B15), c = vat(0, 3); if (once('stars')) { ctx.trailEnd(); ctx.say('charge', 0.8, 1.2); }
    gx.space(vat(0), 70, 0); a.override = blend(loom(1), wide(1), ease(seg(u, 0.3, 0.9))); a.yaw = m.yaw;
    const J = a.f.j, hd = wp(J.head).add(V(0, 0.7, 0)), cs = wp(J.torso).add(V(0, 1.1, 0)), sL = wp(J.armL), sR = wp(J.armR), hL = wp(a.f.hand.L), hR = wp(a.f.hand.R), pL = wp(J.legL), pR = wp(J.legR), fL = pL.clone().add(V(0, -2.3, 0)), fR = pR.clone().add(V(0, -2.3, 0));
    gx.web(0, [hd, cs, sL, hL, sR, hR, pL, pR, fL, fR], [[0, 1], [1, 2], [2, 3], [1, 4], [4, 5], [1, 6], [1, 7], [6, 8], [7, 9], [6, 7]], 1, 0.05, 0.75, ease(seg(u, 0, 0.6)));
    const sky = m.sky || (m.sky = Array.from({ length: 12 }, () => V(rnd(-7, 7), rnd(-1, 8), rnd(-7, 7))));
    gx.web(1, sky.map((q) => c.clone().add(q).add(V(0, -3, 0))), [[0, 1], [1, 2], [2, 3], [4, 5], [5, 6], [6, 4], [7, 8], [8, 9], [9, 10], [10, 11]], 0.7, 0.04, 0.9, ease(seg(u, 0.2, 0.9)));
    if (tk(m, 'fl', 0.1)) { const w = rnd(0, TAU), r = rnd(1.4, 2.4); awk.puff(c.x + Math.cos(w) * r, c.y + rnd(-2.5, 0), c.z + Math.sin(w) * r, 0, rnd(3, 5), 0, 0.25, 0.6, 0.6, 0, 0.7, 4); }
    if (u < 0.35) film(ctx, m, 'cb1', vat(3.4, 1.0, 2.0), vat(0, 4.4), 46, 0, 0.12);
    else if (u < 0.7) { const w = seg(u, 0.35, 0.7) * 0.8; film(ctx, m, 'cb2', vat(Math.cos(w) * 8, 3.4, Math.sin(w) * 8 + 1), vat(0, 3.2), 50); }
    else film(ctx, m, 'cb3', vat(2.2, 3.6, -1.6), vat(0, 3.7), 40, 0, -0.1);
    return false;
  }
  if (t < B16) { gx.space(vat(0), 70, 4); a.override = wide(1); if (once('hush')) ctx.say('heavy', 0.4, 0.5); film(ctx, m, 'hush', vat(-9, 3.4, 0), vat(0, 3.2), 54); return false; }
  // ---- a white and purple blast with him in the middle of it ----
  if (t < B17) {
    const u = seg(t, B16, B17), c = vat(0, 3); gx.space(vat(0), 80, 4); a.override = blend(wide(1.15), fistSky(1), ease(u));
    if (once('nova')) { gx.nova(c, 16, 0.9); gx.nova(c, 9, 0.6); brt.ball(c, 6, 0.5, 1, 1); ctx.flash(0.9); ctx.shake(2); ctx.hitstop(0.08); ctx.say('slam', 1, 0.6); fx.burst(c, 40, 46, GP, 6); for (let i = 0; i < 14; i++) { const w = V(rnd(-1, 1), rnd(-0.5, 1), rnd(-1, 1)).normalize(); awk.streak(c.clone().addScaledVector(w, 2), w, rnd(10, 22), 0.5, 0.4, i % 2 ? GW : GPINK); } }
    gx.sun(0, c, lerp(30, 6, out(u)), 1, 1 - u);
    film(ctx, m, 'nova', vat(lerp(-14, -18, u), 4, 1), c, 62, 0, 0.05);
    return false;
  }
  // ---- standing in deep space ----
  if (t < B18) {
    const u = seg(t, B17, B18), c = vat(0, 3), L = V(-f.x + s.x * 0.6, 0.3, -f.z + s.z * 0.6).normalize();
    gx.space(vat(0), 140, 0); gx.planet(0, vat(-85, 16, -62), 27, { light: L.clone().negate(), spin: 0.06, tilt: 0.5 }); gx.planet(1, vat(40, 26, 50), 5, { light: L.clone().negate(), spin: 0.2 }); gx.sun(1, vat(90, 30, -70), 34, 0, 0.9);
    const sky = m.sky2 || (m.sky2 = Array.from({ length: 14 }, (_, i) => { const w = i / 14 * TAU + rnd(-0.2, 0.2), r = rnd(7, 13); return V(Math.cos(w) * r, rnd(-2, 9), Math.sin(w) * r); }));
    gx.web(1, sky.map((q) => c.clone().add(q)), [[0, 1], [1, 2], [2, 3], [3, 4], [5, 6], [6, 7], [7, 5], [8, 9], [9, 10], [10, 11], [11, 12], [12, 13]], 0.8, 0.05, 1.1, ease(seg(u, 0, 0.5)));
    a.override = blend(fistSky(1), loom(1, 0.01 * Math.sin(t * 3)), ease(seg(u, 0, 0.3)));
    if (tk(m, 'fl', 0.09)) { const w = rnd(0, TAU), r = rnd(0.5, 2); awk.puff(c.x + Math.cos(w) * r, c.y + rnd(-2.5, 1), c.z + Math.sin(w) * r, 0, rnd(3, 6), 0, 0.6, 1.4, 0.7, 0, 0.7, 4); }
    if (u < 0.45) { const w = -0.4 + u * 1.4; film(ctx, m, 'deep1', vat(Math.cos(w) * 14, 1.2, Math.sin(w) * 14 * sd), vat(-6, 6), 60); }
    else if (u < 0.75) film(ctx, m, 'deep2', vat(2.6, 3.9, 1.4), vat(0, 4.25), 40, 0, 0.08);
    else film(ctx, m, 'deep3', vat(-7, 5.5, -3), vat(8, 3.5, 2), 58);
    return false;
  }
  // ---- back on the square, made of the night sky ----
  const u = seg(t, B18, TE);
  if (once('back')) { ctx.galaxy(); a.f.galFast = 3; const p = at(0); W.wave(V(p.x, p.y + 0.4, p.z), UP, 1, 22, 0.5, GP, { thick: 0.4 }); W.wave(V(p.x, p.y + 0.4, p.z), UP, 1, 14, 0.5, GCY, { wait: 0.08 }); mfx.shock(p, 34, 0.6, GP); gx.nova(at(0, 3), 7, 0.6); fx.big.dust(p, 10, 3, 18, 5); ctx.shake(1); ctx.say('land', 1, 0.6); }
  a.override = blend(blend(fistSky(1), loom(1), ease(c01(u * 3))), REST, ease(seg(u, 0.75, 1)));
  if (tk(m, 'fl', 0.1) && u < 0.7) { const w = rnd(0, TAU), r = rnd(0.5, 2); awk.puff(A.x + Math.cos(w) * r, A.y + rnd(0.5, 3), A.z + Math.sin(w) * r, 0, rnd(3, 6), 0, 0.6, 1.4, 0.7, 0, 0.7, 4); }
  if (u < 0.62) film(ctx, m, 'home', at(lerp(-8, -12, ease(u)), lerp(2.4, 3.6, u), 5), at(0, 3), 56);
  else { if (once('hud')) ctx.hud(true); ctx.cine(null); }
  if (t < TE) return false; a.f.root.visible = true; finish(a, m); return true;
}

// ================= 1: Star Reaper =================
// A purple ring opens at his feet and he reaps the air in front of him: right, left, then up, three crescents of star light.
// Everyone caught hangs there for a moment, and a spear of light comes down out of the sky through them.
function stepReap(m, a, dt, ctx, once) {
  const { fx, mfx, awk, brt } = ctx, gx = ctx.gfx, t = m.t, A = a.pos, f = m.f, s = V(f.z, 0, -f.x), W = mfx.spin;
  const H = [0.28, 0.6, 0.95], TS = 1.32, TB = 1.5, TE = 2.05;
  if (once('in')) { W.wave(V(A.x, A.y + 0.3, A.z), UP, 1, 10, 0.4, GP, { thick: 0.35 }); W.wave(V(A.x, A.y + 0.3, A.z), UP, 0.6, 6, 0.45, GPINK, { wait: 0.06 }); fx.big.dust(A, 6, 2, 12, 3); ctx.say('charge', 0.6, 1.4); }
  if (t < TB && tk(m, 'rg', 0.13)) W.wave(V(A.x, A.y + 0.2, A.z), UP, 2.6, 4.4, 0.28, t < TS ? GP : GPINK, { thick: 0.5 });
  const C = m.caught || [];
  const n = t < H[0] ? -1 : t < H[1] ? 0 : t < H[2] ? 1 : 2, v = n < 0 ? 0 : (t - H[n]) / 0.3;
  // stepping into each swing
  const go = (n + 1) * 1.6 + (n >= 0 ? 1.6 * out(c01(v * 3)) : 0); A.copy(m.a0).addScaledVector(f, Math.min(go, 6)); ctx.collide(A); A.y = ctx.ground(A.x, A.z); a.yaw = m.yaw;
  if (t < H[0]) a.override = blend(REST, sink(0.5), ease(t / H[0]));
  else if (t < TS) a.override = n < 2 ? blend(swipe(n ? -1 : 1, 0), swipe(n ? -1 : 1, 1), snap(c01(v * 2.6))) : blend(load(1), cast(1), snap(c01(v * 2.6)));
  else a.override = blend(fistSky(out(seg(t, TS, TS + 0.12))), plunge(0), ease(seg(t, TS + 0.12, TB)));
  for (let i = 0; i < 3; i++) if (t >= H[i] && once('s' + i)) {
    const p = V(A.x + f.x * 3.2, A.y + 2.7 + i * 0.25, A.z + f.z * 3.2), q = i === 1 ? -1 : 1;
    mfx.slash(p, a.yaw, i === 2 ? 11 : 9.5, i === 2 ? -1.2 : 0.22 * q, 0.34, i === 1 ? GP : GPINK); mfx.slash(p.clone().add(V(0, 0.25, 0)), a.yaw, i === 2 ? 9 : 7.5, i === 2 ? -1.15 : 0.22 * q, 0.26, GW);
    brt.arc(p, i === 2 ? 9 : 8, 0.4, a.yaw, i === 2 ? -1.1 : 0.35 * q, 0, 1); awk.claws(p.clone().addScaledVector(f, 1), i === 2 ? -1.2 : 0.2 * q, 9, 0.5, 0.3, 3, 0.8, i % 2 ? GBLUE : GPINK);
    ctx.say('swingBig', 0.9, 1.05 + i * 0.1); ctx.shake(0.35); fx.big.dust(A, 3, 1.4, 9, 2.5);
    if (i === 0) { m.caught = inFront(ctx, a, 11, 0.1); for (const d of m.caught) hold(d, a.yaw + Math.PI); if (m.caught.length) { m.T = m.caught[0]; m.more = m.caught.slice(1); m.cap = m.caught.map((d) => d.pos.clone()); } }
    for (const [j, d] of (m.caught || []).entries()) { ctx.hit(d, 4, i === 2, a); gblow(ctx, ch(d), i === 2 ? UP : V(s.x * q, 0, s.z * q), 1.4 + i * 0.4, j % 2 ? GBLUE : GPINK); }
  }
  // held where they were cut, rocked by each one, then lifted
  for (const [j, d] of C.entries()) { const p0 = m.cap[j], lift = t < H[2] ? 0 : t < TS ? 5.5 * out(seg(t, H[2], H[2] + 0.25)) : lerp(5.5, 0, pull(seg(t, TS, TB))); d.pos.set(p0.x + f.x * 1.2 * (n + 1) * 0.5, ctx.ground(p0.x, p0.z) + lift, p0.z + f.z * 1.2 * (n + 1) * 0.5); d.override = t < H[2] ? rocked(n, 1) : limp; d.spinX = t > H[2] && t < TS ? -0.6 : 0; }
  // and the spear comes down out of the sky
  if (t >= TS && t < TB) { const P = C.length ? ch(C[0], 1) : V(A.x + f.x * 8, A.y, A.z + f.z * 8), k = seg(t, TS, TB); if (tk(m, 'sp', 0.02)) awk.streak(P.clone().add(V(0, 60 * (1 - k) + 6, 0)), V(0, -1, 0), 22, 0.9, 0.16, k < 0.5 ? GP : GW); if (once('cue')) ctx.say('dash', 0.9, 0.7); }
  if (t >= TB && once('spear')) {
    const P = C.length ? C[0].pos.clone() : V(A.x + f.x * 8, A.y, A.z + f.z * 8); brt.pillar(P, 1.6, 70, 0.55, GP); brt.pillar(P, 0.7, 70, 0.45, GW); gx.nova(V(P.x, ctx.ground(P.x, P.z) + 1.5, P.z), 6, 0.55); gquake(ctx, P, 1.1, { flash: 0.3 });
    for (const d of C) { ctx.hit(d, 6, true, a); const x = d.pos.x - A.x, z = d.pos.z - A.z, q = Math.hypot(x, z) || 1; if (!d.ko) floor(a, d, ctx); else fling(a, d, V(x / q, 0, z / q), 26, 24, 2.2, ctx); }
  }
  if (t > TB + 0.2) a.override = blend(plunge(0), REST, ease(seg(t, TB + 0.2, TE)));
  if (t < TE) return false; for (const d of C) if (d.locked) { d.locked = false; d.override = null; } finish(a, m); return true;
}

// ================= 2: Planet Fall =================
// Purple light whips round him while he draws a star into his hand. A ringed planet rises out of a hole in the air above him,
// he throws it, and it comes down on them like the end of the world: a ball of galaxy light, a purple wall and the square in pieces.
function stepPlanet(m, a, dt, ctx, once) {
  const { fx, mfx, awk, brt } = ctx, gx = ctx.gfx, t = m.t, A = a.pos, f = m.f, s = V(f.z, 0, -f.x), W = mfx.spin, sd = m.side || 1;
  const T0 = 0.6, T1 = 1.35, T2 = 2.05, TE = 3.1, aim = m.aim && !m.aim.ko ? m.aim.pos : null;
  const Q = m.Q || (m.Q = aim ? V(aim.x, ctx.ground(aim.x, aim.z), aim.z) : V(A.x + f.x * 34, 0, A.z + f.z * 34).setY(ctx.ground(A.x + f.x * 34, A.z + f.z * 34)));
  const top = V(A.x - f.x * 2.5, A.y + 11, A.z - f.z * 2.5), hand = wp(a.f.hand.R); a.yaw = m.yaw;
  if (once('in')) { ctx.say('charge', 0.8, 1.1); W.wave(V(A.x, A.y + 0.3, A.z), UP, 1, 9, 0.4, GP, { thick: 0.35 }); }
  if (t < T0) {                                  // purple whips round him, a star gathering in his hand
    const u = seg(t, 0, T0); a.override = blend(REST, load(0.8), ease(u)); gx.sun(1, hand, 0.8 + 2 * u, 1, Math.min(1, u * 4));
    if (tk(m, 'wh', 0.09)) brt.arc(V(A.x, A.y + 2.6, A.z), rnd(3, 5), 0.3, rnd(0, TAU), rnd(-0.9, 0.9), rnd(-0.5, 0.5), 1);
    if (tk(m, 'in', 0.04)) { const w = V(rnd(-1, 1), rnd(-0.3, 1), rnd(-1, 1)).normalize(); awk.streak(hand.clone().addScaledVector(w, 5), w.negate(), 4, 0.2, 0.2, Math.random() < 0.5 ? GP : GCY); }
  } else if (t < T1) {                           // it rises out of the air above him
    const u = seg(t, T0, T1); a.override = blend(load(0.8), fistSky(1), snap(c01(u * 2))); if (once('rise')) { ctx.say('rise', 1, 0.7); W.wave(top, UP, 1, 12, 0.5, GP, { thick: 0.5 }); gx.nova(top, 6, 0.5); ctx.shake(0.5); }
    gx.planet(0, top, 5.5 * out(u), { spin: 0.4, tilt: 0.5, light: V(-f.x + f.z * 0.6, 0.8, -f.z - f.x * 0.6) }); gx.sun(1, hand, 2.6, 1, 1 - u);
    if (tk(m, 'pr', 0.12)) W.wave(top.clone().add(V(0, -2, 0)), UP, 4, 9, 0.35, GPINK, { thick: 0.2 });
  } else if (t < T2) {                           // thrown
    const u = seg(t, T1, T2), k = pull(u) * 0.8 + u * 0.2, p = top.clone().lerp(V(Q.x, Q.y + 3, Q.z), k); p.y += 6 * Math.sin(Math.PI * k) * (1 - k); a.override = blend(fistSky(1), cast(1), snap(c01(u * 3)));
    if (once('throw')) { ctx.say('swingBig', 1, 0.7); mfx.slash(V(A.x, A.y + 4, A.z), a.yaw, 12, -1.3, 0.35, GBLUE); mfx.slash(V(A.x, A.y + 4.4, A.z), a.yaw, 10, -1.25, 0.3, GW); ctx.shake(0.6); }
    const dir = V(Q.x - top.x, Q.y + 3 - top.y, Q.z - top.z).normalize(); gx.planet(0, p, 5.5, { spin: 1.6, tilt: 0.5, light: V(-f.x + f.z * 0.6, 0.8, -f.z - f.x * 0.6) }); brt.comet(p.clone().addScaledVector(dir, -2), dir, 6, 2.4, 1, 1);
    if (tk(m, 'tl', 0.03)) awk.streak(p.clone().addScaledVector(dir, -4).add(V(rnd(-3, 3), rnd(-3, 3), rnd(-3, 3))), dir, rnd(10, 16), 0.5, 0.25, Math.random() < 0.5 ? GP : GCY);
  } else {
    if (once('hit')) {                           // the end of the world
      const c = V(Q.x, Q.y + 3, Q.z); gx.nova(c, 18, 1); gx.nova(c, 10, 0.7); brt.ball(c, 9, 0.7, 1, 1.1); brt.wall(Q, 12, 14, 0.9, 1); gquake(ctx, Q, 1.7, { flash: 0.6 }); mfx.shock(Q, 52, 0.7, GP); mfx.blast(Q, 26, GPINK); fx.big.dust(Q, 14, 4, 22, 6); fx.big.craterRocks(Q, 14, 9, 12);
      ctx.slowmo(0.3, 0.45); ctx.shake(2.2); ctx.hitstop(0.1); ctx.say('slam', 1, 0.55);
      for (const d of around(ctx, Q, 17)) { ctx.hit(d, 22, true, a); const x = d.pos.x - Q.x, z = d.pos.z - Q.z, q = Math.hypot(x, z) || 1; fling(a, d, V(x / q, 0, z / q), 30, 28, 2.4, ctx); }
    }
    a.override = blend(cast(1), REST, ease(seg(t, T2 + 0.3, TE)));
  }
  // camera: behind his shoulder for the planet, then down the throw, then wide on the hit
  const back = V(A.x - f.x * 10 + s.x * 5 * sd, A.y + 6, A.z - f.z * 10 + s.z * 5 * sd);
  if (t < T1) film(ctx, m, 'pf', back, V(A.x + f.x * 3, A.y + 6 + 2 * seg(t, T0, T1), A.z + f.z * 3), 62);
  else if (t < T2) film(ctx, m, 'pt', back, V(lerp(A.x, Q.x, 0.6), A.y + 4, lerp(A.z, Q.z, 0.6)), 66, 0.3);
  else if (t < T2 + 0.8) film(ctx, m, 'pb', V(Q.x - f.x * 30 + s.x * 18 * sd, Q.y + 12, Q.z - f.z * 30 + s.z * 18 * sd), V(Q.x, Q.y + 4, Q.z), 66);
  else ctx.cine(null);
  if (t < TE) return false; finish(a, m); return true;
}

// ================= 3: Black Hole =================
// He crushes the light between his hands and pushes it out: a black hole opens in front of him and swallows everyone near it,
// round and round and in. Then it collapses into a star going off.
function stepHole(m, a, dt, ctx, once) {
  const { fx, mfx, awk, brt } = ctx, gx = ctx.gfx, t = m.t, A = a.pos, f = m.f, s = V(f.z, 0, -f.x), W = mfx.spin, sd = m.side || 1;
  const T0 = 0.5, T1 = 0.95, T2 = 2.35, T3 = 2.6, TE = 3.5, aim = m.aim && !m.aim.ko && m.aim.pos.distanceTo(A) < 28 ? m.aim.pos : null;
  const Hc = m.Hc || (m.Hc = aim ? V(aim.x, ctx.ground(aim.x, aim.z) + 3.4, aim.z) : V(A.x + f.x * 13, ctx.ground(A.x + f.x * 13, A.z + f.z * 13) + 3.4, A.z + f.z * 13)); a.yaw = m.yaw;
  const hands = wp(a.f.hand.L).add(wp(a.f.hand.R)).multiplyScalar(0.5);
  if (once('in')) ctx.say('charge', 0.8, 0.8);
  if (t < T0) {                                  // the light crushed between his hands
    const u = seg(t, 0, T0); a.override = blend(REST, hold2(1), ease(u)); gx.sun(1, hands, 0.6 + 1.6 * u, 1, Math.min(1, u * 3));
    if (tk(m, 'in', 0.03)) { const w = V(rnd(-1, 1), rnd(-0.4, 1), rnd(-1, 1)).normalize(); awk.streak(hands.clone().addScaledVector(w, 5), w.clone().negate(), 4, 0.18, 0.18, Math.random() < 0.5 ? GP : GPINK); }
  } else if (t < T3) {
    a.override = t < T1 ? blend(hold2(1), palm(1), snap(seg(t, T0, T0 + 0.15))) : palm(1);
    if (once('open')) {
      ctx.say('heavy', 1, 0.6); ctx.shake(0.8); W.wave(Hc, f, 1, 12, 0.4, GP, { thick: 0.4 }); mfx.slash(V(A.x + f.x * 2, A.y + 3, A.z + f.z * 2), a.yaw, 6, 0, 0.25, GPINK);
      m.caught = around(ctx, Hc, 24); for (const d of m.caught) hold(d, Math.atan2(Hc.x - d.pos.x, Hc.z - d.pos.z)); if (m.caught.length) { m.T = m.caught[0]; m.more = m.caught.slice(1); }
      m.orb = m.caught.map((d) => ({ w: Math.atan2(d.pos.z - Hc.z, d.pos.x - Hc.x), r: Math.max(2.5, Math.hypot(d.pos.x - Hc.x, d.pos.z - Hc.z)), y: d.pos.y - Hc.y }));
    }
    const grow = out(seg(t, T0, T1)), shrink = t < T2 ? 1 : 1 - pull(seg(t, T2, T3)); gx.hole(Hc, 4.4 * grow * shrink + 0.01, 1, 0.35 + 0.1 * Math.sin(t * 2));
    if (t < T2) {
      const u = seg(t, T0, T2);
      for (const [i, d] of m.caught.entries()) { const o = m.orb[i]; o.w += dt * (2 + 5 * u); const r = lerp(o.r, 1.6, ease(u)); d.pos.set(Hc.x + Math.cos(o.w) * r, Hc.y + lerp(o.y, -1.4, ease(u)) + Math.sin(t * 6 + i) * 0.4, Hc.z + Math.sin(o.w) * r); d.override = limp; d.spinX += dt * (3 + 6 * u); d.yaw = o.w; }
      if (tk(m, 'dm', 0.22)) for (const d of m.caught) { ctx.hit(d, 1, false, a); ctx.brt.spark(ch(d, 1.5), 0.9, 0.12, GSTAR); }
      if (tk(m, 'sk', 0.03)) { const w = rnd(0, TAU), r = rnd(8, 18), p = V(Hc.x + Math.cos(w) * r, Hc.y + rnd(-3, 4), Hc.z + Math.sin(w) * r); awk.streak(p, Hc.clone().sub(p).normalize(), rnd(4, 8), rnd(0.15, 0.4), 0.22, [GP, GPINK, GCY, GW][Math.floor(rnd(0, 4))]); }
      if (tk(m, 'pf', 0.06)) { const w = rnd(0, TAU), r = rnd(9, 16); awk.puff(Hc.x + Math.cos(w) * r, ctx.ground(Hc.x, Hc.z) + rnd(0.5, 3), Hc.z + Math.sin(w) * r, -Math.cos(w) * 9 - Math.sin(w) * 6, rnd(1, 3), -Math.sin(w) * 9 + Math.cos(w) * 6, 1, 2.4, 0.9, 2, 0.8, 0); }
      if (tk(m, 'rg', 0.25)) W.wave(Hc, UP, 9, 4, 0.3, GP, { thick: 0.18 });
      if (tk(m, 'gr', 0.18)) fx.big.dust(V(Hc.x, ctx.ground(Hc.x, Hc.z), Hc.z), 3, 4, -8, 3);
      if (once('hum')) ctx.say('roar', 0.6, 0.5);
    } else { if (once('fold')) { ctx.slowmo(0.25, 0.35); ctx.say('rise', 1, 1.4); } for (const [i, d] of m.caught.entries()) { const o = m.orb[i]; o.w += dt * 9; d.pos.set(Hc.x + Math.cos(o.w) * 1.2, Hc.y - 1.2, Hc.z + Math.sin(o.w) * 1.2); d.spinX += dt * 10; } }
  } else {
    if (once('nova')) {                          // and the star goes off
      gx.nova(Hc, 18, 1); gx.nova(Hc, 9, 0.6); brt.ball(Hc, 8, 0.7, 1, 1); mfx.shock(V(Hc.x, 0, Hc.z), 44, 0.6, GW); mfx.shock(V(Hc.x, 0, Hc.z), 30, 0.55, GP); W.wave(Hc, UP, 2, 22, 0.5, GCY, { thick: 0.4 }); fx.big.dust(V(Hc.x, 0, Hc.z), 12, 4, 20, 5);
      for (let i = 0; i < 16; i++) { const w = V(rnd(-1, 1), rnd(-0.4, 1), rnd(-1, 1)).normalize(); awk.streak(Hc.clone().addScaledVector(w, 2), w, rnd(10, 20), 0.5, 0.4, i % 2 ? GW : GPINK); }
      ctx.flash(0.55); ctx.shake(1.8); ctx.hitstop(0.1); ctx.say('slam', 1, 0.6);
      for (const d of m.caught) { ctx.hit(d, 16, true, a); const x = d.pos.x - Hc.x, z = d.pos.z - Hc.z, q = Math.hypot(x, z) || 1; fling(a, d, V(x / q, 0, z / q), 34, 26, 2.4, ctx); }
    }
    gx.sun(0, Hc, lerp(26, 0, out(seg(t, T3, T3 + 0.5))), 1, 1 - seg(t, T3, T3 + 0.5)); a.override = blend(palm(1), REST, ease(seg(t, T3 + 0.3, TE)));
  }
  const mid = A.clone().lerp(Hc, 0.55);
  if (t < T0) film(ctx, m, 'h0', V(A.x - f.x * 6 + s.x * 6 * sd, A.y + 4, A.z - f.z * 6 + s.z * 6 * sd), V(A.x + f.x * 2, A.y + 3, A.z + f.z * 2), 56);
  else if (t < T3) { const w = seg(t, T0, T3) * 0.5; film(ctx, m, 'h1', V(A.x - f.x * (10 - 3 * w) + s.x * (9 + 4 * w) * sd, A.y + 6, A.z - f.z * (10 - 3 * w) + s.z * (9 + 4 * w) * sd), V(mid.x, Hc.y, mid.z), 64); }
  else if (t < T3 + 0.7) film(ctx, m, 'h2', V(Hc.x - f.x * 26 + s.x * 14 * sd, Hc.y + 8, Hc.z - f.z * 26 + s.z * 14 * sd), Hc, 66);
  else ctx.cine(null);
  if (t < TE) return false; for (const d of m.caught || []) if (d.locked) { d.locked = false; d.override = null; } finish(a, m); return true;
}

// ================= 4: Big Bang =================
// A spear of light out of the sky, then blue planets circling them, tighter and tighter. They know what's coming.
// Out past a ringed planet and a burning star he hits them over and over, it all goes white, and they fall back to the square like a meteor.
// He comes down on them, the fire goes up, and from high above you see the whole place go off.
function stepBang(m, a, dt, ctx, once) {
  if (!m.T) return gwhiff(m, a, ctx, once);
  const { T, f, s, at, put, d0 } = K(m, a, ctx), { fx, mfx, awk, brt } = ctx, gx = ctx.gfx, t = m.t, A = a.pos, W = mfx.spin, sd = m.side || 1;
  const T1 = 0.55, T2 = 1.7, T3 = 2.5, T4 = 7.5, T5 = 8.0, T6 = 8.8, T7 = 9.6, T8 = 10.6, T9 = 11.1, T10 = 12.4, TE = 13.4;
  const hit = (n, big) => ctx.hit(T, n, !!big, a), vat = (b, y = 0, q = 0) => at(b, VOID + y, q * sd);
  if (once('in')) { ctx.hud(false); ctx.say('rise', 0.9, 0.9); }
  a.spinX = 0; T.lie = 0; a.f.root.visible = true;
  if (t < T1) {                                   // a spear of light out of the sky
    const u = seg(t, 0, T1); put(a, -d0); a.yaw = m.yaw; a.override = blend(REST, fistSky(1), snap(c01(u * 3))); put(T, 0); T.override = rocked(0);
    if (tk(m, 'sp', 0.02) && u < 0.65) awk.streak(at(0, 60 * (1 - u / 0.65) + 8), V(0, -1, 0), 24, 0.9, 0.16, GP);
    if (u > 0.65 && once('spear')) { brt.pillar(T.pos, 2, 70, 0.5, GP); brt.pillar(T.pos, 0.8, 70, 0.4, GW); gblow(ctx, ch(T), UP, 2.2, GP); gx.nova(at(0, 1.5), 4, 0.4); hit(3); ctx.say('slam', 0.9, 1.1); }
    film(ctx, m, 'sp', at(-d0 - 9, 3, 8), at(-d0 / 2, 5 + 4 * u), 62);
  } else if (t < T3) {                            // blue planets round them, tighter and tighter
    const u = seg(t, T1, T3), k = seg(t, T1, T2); put(a, -d0); a.override = palm(1); put(T, 0, 2.5 * ease(k)); T.override = t < T2 ? rocked(Math.floor(t * 6) % 2, 1) : flinch(0.06 * Math.sin(t * 50));
    for (let i = 0; i < 5; i++) { const w = t * (3 + i * 0.5) + i * TAU / 5, r = lerp(6.5, 2.4, ease(u)), y = 2.8 + Math.sin(w * 1.3 + i) * 1.2; awk.orbs.set(i, at(Math.cos(w) * r, T.pos.y - m.g + y, Math.sin(w) * r), [GBLUE, GCY, GP, GBLUE, GCY][i], 0.9 + 0.3 * (i % 2), 1); }
    if (tk(m, 'ob', 0.28) && t < T2) { hit(1); brt.spark(ch(T), 1, 0.14, [0x0a1a40, GBLUE, GW]); ctx.say('hit', 0.5, 1.3); }
    if (tk(m, 'ri', 0.3)) W.wave(ch(T), UP, 2, 7, 0.3, GBLUE, { thick: 0.2 });
    if (t < T2) film(ctx, m, 'orb', at(-d0 - 7, 4, 9), at(-0.5, 3.6), 58);
    else { if (once('fear')) { ctx.say('heavy', 0.6, 0.7); ctx.shake(0.4); } const j = 0.05 * Math.sin(t * 40); film(ctx, m, 'face', at(1.9, T.pos.y - m.g + 4.4 + j, 0.4), at(0, T.pos.y - m.g + 4.3), 38, 0, 0.06); }
  } else if (t < T4) {                            // out in space, past a ringed planet and a burning star
    const u = seg(t, T3, T4), L = V(f.x * 0.8 + s.x * 0.5, 0.25, f.z * 0.8 + s.z * 0.5).normalize(), c = vat(lerp(0, 9, u), 3 + u * 2);
    if (once('space')) { ctx.say('dash', 1, 0.5); ctx.flash(0.4); awk.orbs.clear && awk.orbs.clear(); }
    gx.space(vat(0), 160, 1, L); gx.sun(0, vat(0).addScaledVector(L, 120), 70, 0, 1); gx.planet(0, vat(-26, -16, -40), 30, { light: L, spin: 0.04, tilt: 0.5 }); gx.planet(1, vat(70, 18, 55), 7, { light: L, spin: 0.2 });
    T.pos.copy(c).y -= 2.9; T.override = limp; T.spinX = -0.6 * Math.sin(t * 1.3); T.yaw = m.yaw + Math.PI + t * 0.4;
    const q = (t - T3 - 0.4) / 0.65, n = Math.floor(q), v = q - n;
    if (q >= 0 && n < 6) {
      const ang = n * 2.4 + 0.5, r = 2.4 + 0.8 * (1 - c01(v * 4)), ap = c.clone().add(V(Math.cos(ang) * r * f.x - Math.sin(ang) * r * s.x, -2.6 + (n % 3) * 0.6, Math.cos(ang) * r * f.z - Math.sin(ang) * r * s.z));
      if (m.sn !== n) { if (m.sp) awk.streak(m.sp, ap.clone().sub(m.sp).normalize(), m.sp.distanceTo(ap), 0.35, 0.2, n % 2 ? GPINK : GP); shade(ctx, a, 0.3, GP, 0.7); m.sn = n; }
      A.copy(ap); m.sp = ap.clone().setY(ap.y + 2.4); a.yaw = Math.atan2(c.x - ap.x, c.z - ap.z); a.override = blend(n % 2 ? load(0.5) : swipe(1, 0), n % 2 ? punch(1) : swipe(1, 1), snap(c01(v * 3)));
      if (v > 0.3 && once('s' + n)) { hit(3); gblow(ctx, c, V(c.x - A.x, 0, c.z - A.z).normalize(), 1.6, n % 2 ? GPINK : GBLUE); if (n % 2) mfx.slash(c, a.yaw, 6, n % 4 ? 0.5 : -0.5, 0.25, GPINK); }
    } else { A.copy(c).add(V(-f.x * 3, -2.9, -f.z * 3)); a.override = REST; a.yaw = m.yaw; }
    if (tk(m, 'st', 0.05)) awk.streak(c.clone().add(V(rnd(-14, 14), rnd(-8, 8), rnd(-14, 14))), f.clone().negate(), rnd(8, 14), 0.15, 0.3, Math.random() < 0.5 ? GW : GCY);
    if (u < 0.36) { const w = u * 0.6; film(ctx, m, 'sp1', c.clone().add(V(s.x * 18 * sd - f.x * 10, 4 + 6 * w, s.z * 18 * sd - f.z * 10)), c.clone().add(V(-f.x * 8, -2, -f.z * 8)), 64); }
    else if (u < 0.72) { const w = (u - 0.36) * 2.2; film(ctx, m, 'sp2', c.clone().add(V(Math.cos(w) * 9, 2, Math.sin(w) * 9)), c, 54); }
    else film(ctx, m, 'sp3', c.clone().addScaledVector(L, -11).add(V(0, 2, 0)), c.clone().addScaledVector(L, 30), 60);
  } else if (t < T5) {                            // it all goes white
    const c = vat(9, 5); gx.space(vat(0), 160, 4); T.pos.copy(c).y -= 2.9; T.override = limp; A.copy(c).add(V(-f.x * 3, -2.9, -f.z * 3)); a.override = punch(1);
    if (once('white')) { gx.nova(c, 14, 0.6); gx.nova(c, 7, 0.4); hit(3, true); ctx.flash(1); ctx.shake(1.4); ctx.hitstop(0.1); ctx.say('slam', 1, 1.2); }
    gx.sun(1, c, lerp(40, 10, seg(t, T4, T5)), 1, 1 - seg(t, T4, T5)); film(ctx, m, 'wh', c.clone().add(V(-f.x * 10 + s.x * 4, 2, -f.z * 10 + s.z * 4)), c, 60);
  } else if (t < T6) {                            // and they come down on the square like a meteor
    const u = seg(t, T5, T5 + 0.45); a.f.root.visible = false; put(a, -6); put(T, 0, lerp(46, 0, u * u)); T.override = limp; T.spinX = -TAU * u;
    if (u < 1 && tk(m, 'mt', 0.02)) awk.streak(ch(T), UP, 14, 1.2, 0.2, GP);
    if (u >= 1 && once('crash')) { gquake(ctx, at(0), 1.4, { flash: 0.4 }); gx.nova(at(0, 1.5), 7, 0.5); hit(4, true); T.spinX = 0; }
    if (u >= 1) { T.lie = 1; T.override = flat; }
    film(ctx, m, 'fall', at(-14, 1.2, 9), at(0, u < 1 ? T.pos.y - m.g + 2 : 2), 66);
  } else if (t < T7) {                            // he comes down on them with the fire behind him
    const u = seg(t, T6, T7); a.f.root.visible = true; put(T, 0); T.lie = 1; T.override = flat; const y = lerp(10, 0.8, out(c01(u * 2))); put(a, lerp(-3, -1.6, u), y); a.yaw = m.yaw; a.override = blend(plunge(0), punch(1), snap(c01(u * 2.2 - 0.6)));
    if (u > 0.5 && once('pf')) { hit(4); brt.ball(at(0, 1.5), 4, 0.5, 0, 1); fx.burst(at(0, 1.5), 24, 30, FIRE, 6); for (let i = 0; i < 4; i++) brt.ball(at(rnd(-3, 3), rnd(1, 3), rnd(-3, 3)), rnd(1.5, 3), 0.4, 0, 1); ctx.shake(1); ctx.hitstop(0.06); ctx.say('heavy', 1, 0.8); }
    film(ctx, m, 'pn', at(-6, 2, 6), at(-1, 2.2), 60, 0, 0.1);
  } else if (t < T8) {                            // the fire goes up
    put(a, -1.6); a.override = punch(1); put(T, 0); T.lie = 1; T.override = flat;
    if (once('bomb')) { brt.ball(at(0, 2), 10, 0.9, 0, 1.1); awk.dome(at(0, 2), 14, 0.5, 0xffb060); mfx.blast(at(0), 30, FIRE); hit(4, true); ctx.flash(0.6); ctx.shake(2); ctx.hitstop(0.08); ctx.say('slam', 1, 0.7); }
    film(ctx, m, 'bomb', at(-22, 3, 12), at(0, 5), 62, 0, 0.05);
  } else if (t < T9) {                            // white
    ctx.back(2, at(0), 90); put(a, -1.6); put(T, 0); T.lie = 1; film(ctx, m, 'wo', at(-20, 6, 10), at(0, 4), 60);
  } else if (t < T10) {                           // from high above the whole place goes off
    const u = seg(t, T9, T10); put(a, -1.6); a.override = REST; put(T, 0); T.lie = 1; T.override = flat;
    if (once('boom')) { brt.ball(at(0, 4), 36, 1.4, 0, 1); gx.nova(at(0, 6), 46, 1.3); mfx.shock(at(0), 95, 1.2, GW); mfx.shock(at(0), 70, 1.1, FIRE); awk.billow(at(0), 14, 18, 40, 12, 1.6, 0, 6, 1); fx.big.craterRocks(at(0), 18, 10, 14); ctx.shake(2.4); ctx.say('slam', 1, 0.45); hit(8, true); }
    film(ctx, m, 'high', at(-40 - 10 * u, 150, 20), at(0, 0), 60, 0, 0.1);
  } else {                                        // a last burst of galaxy light round him as the dust comes down
    put(a, -2.4); a.yaw = m.yaw; put(T, 0); if (once('end')) { gx.nova(at(-2.4, 3), 8, 0.7); W.wave(at(-2.4, 0.4), UP, 1, 16, 0.5, GP, { thick: 0.4 }); fx.big.dust(at(0), 12, 6, 14, 6); if (!T.ko) floor(a, T, ctx); else fling(a, T, f, 18, 26, 2.4, ctx); }
    a.override = blend(loom(1), REST, ease(seg(t, T10 + 0.4, TE)));
    if (t < TE - 0.4) film(ctx, m, 'end', at(-9, 1.4, 6), at(-2.4, 3.2), 58); else { if (once('hud')) ctx.hud(true); ctx.cine(null); }
  }
  if (t < TE) return false; a.f.root.visible = true; finish(a, m); return true;
}

// ================= 5: Constellation =================
// He breaks into stars and comes out of the dark around them seven times, a star left wherever he hits.
// Lines join the stars into his constellation, he turns his back and closes his hand, and every star goes off at once.
function stepConst(m, a, dt, ctx, once) {
  if (!m.T) return gwhiff(m, a, ctx, once);
  const { T, f, s, at, put, d0 } = K(m, a, ctx), { fx, mfx, awk, brt } = ctx, gx = ctx.gfx, t = m.t, A = a.pos, W = mfx.spin, sd = m.side || 1;
  const T0 = 0.3, N = 7, IV = 0.28, T1 = T0 + N * IV, T2 = T1 + 0.75, TE = T2 + 0.85, P0 = at(0, 3.2);
  const hit = (n, big) => ctx.hit(T, n, !!big, a);
  const DIRS = [[-0.9, 0.3, 0.5], [0.8, 0.7, -0.4], [0.2, -0.2, 1], [-0.4, 1.1, -0.8], [1, -0.1, 0.6], [-0.9, 0.9, -0.2], [0.1, 1.4, 0.3]].map(([x, y, q]) => V(x, y, q).normalize());
  const star = (i) => { const d = DIRS[i]; return at(d.x * 4.4, 3.2 + d.y * 3, d.z * 4.4 * sd); };
  if (once('in')) { ctx.hud(false); ctx.say('dash', 0.8, 1.3); }
  a.spinX = 0; T.lie = 0; put(T, 0, 2.6 * out(seg(t, 0, 0.4))); T.yaw = m.yaw + Math.PI;
  if (t < T0) {                                   // breaking into stars
    put(a, -d0); a.yaw = m.yaw; a.override = blend(REST, sink(0.5), ease(t / T0)); T.override = rocked(0);
    if (t > 0.18 && once('gone')) { a.f.root.visible = false; brt.spark(ch(a), 3, 0.3, GSTAR); gx.nova(ch(a, 2.5), 3, 0.35); for (let i = 0; i < 10; i++) { const w = V(rnd(-1, 1), rnd(0, 1), rnd(-1, 1)).normalize(); awk.streak(ch(a, 2.5), w, rnd(3, 6), 0.2, 0.3, i % 2 ? GW : GCY); } ctx.say('swing', 0.7, 1.4); }
  } else if (t < T1) {                            // seven times out of the dark
    const q = (t - T0) / IV, n = Math.min(N - 1, Math.floor(q)), v = q - n, p = star(n), dir = P0.clone().sub(p).normalize();
    a.f.root.visible = v < 0.62; A.copy(p).addScaledVector(dir, -0.3 * (1 - snap(c01(v * 3)))); A.y -= 2.4; a.yaw = Math.atan2(dir.x, dir.z);
    const pose = [[load(0.6), punch(1)], [swipe(1, 0), swipe(1, 1)], [kneeUp(0.4), round(1, 1)], [swipe(-1, 0), swipe(-1, 1)], [load(0.6), punch(1)], [kneeUp(0.4), heel(1, 1)], [swipe(1, 0), cast(1)]][n];
    a.override = blend(pose[0], pose[1], snap(c01(v * 3)));
    if (m.sn !== n) { m.sn = n; brt.spark(p, 1.6, 0.2, GSTAR); W.wave(p, dir, 0.4, 2.6, 0.22, GCY); ctx.say('dash', 0.4, 1.4 + n * 0.05); }
    if (v > 0.3 && once('h' + n)) { hit(2); gblow(ctx, P0, dir, 1.3, n % 2 ? GPINK : GBLUE); T.override = rocked(n, 1.1); }
    if (v > 0.62 && once('o' + n)) brt.spark(p, 1.1, 0.25, [0x0a1a40, GCY, GW]);
    const k = (n + c01(v * 2)) / N; gx.web(0, Array.from({ length: n + 1 }, (_, i) => star(i)), null, 1, 0.09, 1.6, n ? (n - 1 + c01(v * 2)) / n : 0);
    void k; const w = (t - T0) * 0.7; film(ctx, m, 'orb', at(Math.cos(w) * 13 - 3, 5, Math.sin(w) * 13 * sd), at(0, 3.4), 60);
  } else if (t < T2) {                            // the lines close, he turns his back and closes his hand
    const u = seg(t, T1, T2); a.f.root.visible = true; put(a, -6.5); a.yaw = m.yaw + Math.PI; a.override = blend(REST, fistSky(1), ease(c01(u * 2.5))); T.override = limp;
    if (once('turn')) { ctx.slowmo(0.5, 0.35); ctx.say('charge', 0.9, 1.3); shade(ctx, a, 0.3, GP, 0.7); }
    const P = DIRS.map((_, i) => star(i)); gx.web(0, P, [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 0], [0, 3], [2, 5]], 1, 0.09 + 0.05 * u, 1.6 + u, ease(c01(u * 2.2)));
    for (const p of P) if (tk(m, 'tw' + P.indexOf(p), 0.25)) brt.spark(p, 0.8, 0.2, [0x0a1a40, GCY, GW]);
    film(ctx, m, 'back', at(-11, 2.2, 3.5 * sd), at(-3, 3.6), 54);
  } else {                                        // every star goes off at once
    const u = seg(t, T2, TE); put(a, -6.5); a.yaw = m.yaw + Math.PI; a.override = blend(fistSky(1), REST, ease(seg(u, 0.4, 1)));
    if (once('boom')) {
      const P = DIRS.map((_, i) => star(i)); for (const p of P) { brt.spark(p, 3, 0.35, GSTAR); W.wave(p, UP, 0.5, 5, 0.3, GPINK); brt.ball(p, 1.6, 0.4, 1, 1); }
      gx.nova(P0, 9, 0.8); gx.nova(P0, 5, 0.5); hit(16, true); ctx.flash(0.5); ctx.shake(1.6); ctx.hitstop(0.1); ctx.say('slam', 1, 0.8); mfx.shock(at(0), 30, 0.5, GP);
      fling(a, T, V(f.x, 0, f.z), 30, 22, 2.4, ctx);
    }
    if (u < 0.6) film(ctx, m, 'boom', at(-16, 4, 9 * sd), at(-1, 3.5), 62); else { if (once('hud')) ctx.hud(true); ctx.cine(null); }
  }
  if (t < TE) return false; a.f.root.visible = true; finish(a, m); return true;
}

export const GALAXY_STEP = { galaxy: stepGalaxy, reap: stepReap, planet: stepPlanet, hole: stepHole, bang: stepBang, const: stepConst };
