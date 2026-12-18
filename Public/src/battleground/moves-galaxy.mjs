// Galaxy Garoku: the scene where he takes the gift and turns into the night sky, and his five galaxy moves.
// You get here by putting Death Mark on someone while awakened, then landing Sky Eater on that same person.
// Works like moves.mjs: each step function returns true when the move is over. Effects for all of it are in fx-galaxy.mjs.
import { c01, ease, out, lerp, seg, V, TAU, fling, floor, finish, rocked, limp, hold } from './move-util.mjs?v=3';
import { frames } from './rift-kit.mjs?v=3';
import { kit, film, open, shade, blend, REST, snap, pull, rnd, UP, sink, tuck, plunge, kneeUp, carry, fistSky, load, punch, swipe, heel, round, cast, haul, curl, loom, wide, palm, flat } from './garoku-kit.mjs?v=1';

export const GALAXY_MOVES = [
  { kind: 'reap', name: 'Star Reaper', cd: 9, miss: 6, range: 24 },
  { kind: 'planet', name: 'Planet Fall', cd: 30, miss: 30, range: 70, free: true, full: true },
  { kind: 'hole', name: 'Black Hole', cd: 14, miss: 12, range: 26 },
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
  const { mfx, awk } = ctx, gx = ctx.gfx; gx.boom(p, 0.55 + 0.35 * k, 0.32, 1); gx.burst(p, 3 + Math.round(k * 2), 1.6 * k, 1.1 + 0.3 * k, 0.4); gx.flare(p, 2.4 + k, col, 0.22); mfx.spin.wave(p, dir, 0.6, 3.2 * k, 0.22, GCY, { thick: 0.12 });
  for (let i = 0; i < Math.min(3, Math.round(k)); i++) { const w = V(rnd(-1, 1), rnd(-0.7, 1), rnd(-1, 1)).addScaledVector(dir, 0.6).normalize(); awk.streak(p.clone().addScaledVector(w, 1.4 * k), w, rnd(3, 6) * k, 0.34 * k, 0.2, i % 2 ? col : GBLUE); }
  ctx.shake(Math.min(1.1, 0.16 * k)); ctx.hitstop(Math.min(0.11, 0.028 * k)); ctx.say(k > 1.7 ? 'heavy' : 'hit', Math.min(1, 0.55 + 0.25 * k), rnd(0.9, 1.1));
}
// something huge hitting the floor, in his colours
function gquake(ctx, p0, s = 1, o = {}) {
  const { fx, mfx, awk, brt } = ctx, p = p0.clone(); p.y = ctx.ground(p.x, p.z);
  ctx.slam(V(p.x, 0, p.z), Math.min(10, 5.2 * s), 1.1 * s); mfx.shock(p, 22 * s, 0.5, GW); mfx.shock(p, 15 * s, 0.42, GP); fx.ring(p, 13 * s, 0.4, GP); awk.fan(p, 8.5 * s, 0.26, 0xd9c8ff);
  fx.cracks(p, 1.5 * s); fx.debris(p, Math.round(14 * s), 1.1); awk.plates(p, 5.4 * s, 0.62 * s, 2.2); awk.rocks(p, Math.round(12 * s), 26 + 9 * s, 0.6 * s); awk.billow(p, 8, 3 * s, 14 * s, 3.8 * s, 0.85, 2, 4, 0.85);
  ctx.gfx.cloud(V(p.x, p.y + 1.2 * s, p.z), 2.4 * s, 0.75, 1, 3); ctx.gfx.burst(V(p.x, p.y + 1.5, p.z), 6, 3 * s, 1.8, 0.5);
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
  if (once('g')) { ctx.gfx.crescent(V(A.x, A.y + 2.8, A.z), a.yaw, -0.4, 4.5, 0.3, GPINK); ctx.gfx.burst(V(A.x + m.f.x * 4, A.y + 3, A.z + m.f.z * 4), 4, 2); }
  if (m.t < 0.5) return false; finish(a, m); return true;
};

// ================= the scene =================
// Still and grey on the square, crouched, his heart going. Close on his face and his eyes go white. Three flashes.
// The square is gone and he hangs in deep space, arms out, his body filling up with stars while it turns round him.
// He throws his head back and space goes off around him. Then he comes down on the square like a comet, made of the night sky.
function stepGalaxy(m, a, dt, ctx, once) {
  const { fx, mfx, awk, brt } = ctx, gx = ctx.gfx, t = m.t, A = a.pos, f = m.f, sd = m.side || 1, s = V(f.z, 0, -f.x), o0 = m.a0, g = m.g, W = mfx.spin;
  const at = (b, y = 0, q = 0) => V(o0.x + f.x * b + s.x * q * sd, g + y, o0.z + f.z * b + s.z * q * sd), vat = (b, y = 0, q = 0) => at(b, VOID + y, q);
  const S1 = 1.1, S2 = 2.0, S3 = 2.4, S4 = 4.4, S5 = 5.4, S6 = 6.1, TE = 8.0, L = V(f.x * 0.6 + s.x * 0.7, 0.35, f.z * 0.6 + s.z * 0.7).normalize(), up = c01(seg(t, S3, S4) * 1.4);
  if (once('in')) { ctx.hud(false); ctx.say('charge', 0.8, 0.45); a.vel.set(0, 0, 0); if (ctx.giver) ctx.giver(undefined); }
  a.spinX = 0; a.yaw = m.yaw; a.f.root.visible = true;
  if (t < S1) {                                   // still, grey, crouched, his heart going
    const u = seg(t, 0, S1); A.copy(at(0)); a.override = blend(REST, sink(1), ease(c01(u * 2.5))); if (once('grey')) ctx.grade(1, 0.8, 3);
    if (once('h1')) ctx.say('heavy', 0.5, 0.5); if (t > 0.6 && once('h2')) { ctx.say('heavy', 0.6, 0.5); ctx.shake(0.25); }
    if (tk(m, 'mo', 0.06)) gx.flare(at(rnd(-1.2, 1.2), rnd(0.5, 4), rnd(-1.2, 1.2)), rnd(0.5, 1.1), Math.random() < 0.5 ? GCY : GP, 0.6, V(0, rnd(2, 5), 0));
    film(ctx, m, 'still', at(lerp(-6.5, -4.6, ease(u)), 1.3, 2.6), at(0, 2.6), 54); return false;
  }
  if (t < S2) {                                   // close on his face: the eyes go white and the stars start coming through
    const u = seg(t, S1, S2); A.copy(at(0)); a.override = blend(sink(1), loom(1), ease(c01(u * 2))); const eye = at(0.45, 4.25);
    if (t > S1 + 0.18 && once('eyes')) { a.f.gal = true; a.f.galFast = 0.9; ctx.grade(0, 0, 60, { snap: true }); ctx.say('roar', 0.7, 0.55); ctx.shake(0.6); gx.flare(at(0.5, 4.3, 0.25), 2.6, GW, 0.5); gx.flare(at(0.5, 4.3, -0.25), 2.6, GW, 0.5); gx.burst(eye, 5, 1.4, 1, 0.4); }
    if (tk(m, 'ey', 0.05) && t > S1 + 0.2) awk.streak(eye.clone().add(V(rnd(-0.5, 0.5), rnd(-0.3, 0.3), rnd(-0.5, 0.5))), V(rnd(-1, 1), rnd(0, 1), rnd(-1, 1)).normalize(), rnd(1.5, 3), 0.12, 0.18, Math.random() < 0.5 ? GCY : GPINK);
    film(ctx, m, 'face', at(lerp(2.0, 1.6, u), 4.3, 0.25 * sd), at(0, 4.15), 34, 0, 0.04 * sd); return false;
  }
  if (t < S3) {                                   // three flashes
    A.copy(at(0)); a.override = loom(1); frames(ctx, m, 'a', S2, at(0, 3), [0, 4, 1]); if (once('crack')) { ctx.say('slam', 1, 0.6); ctx.flash(0.4); ctx.shake(1.4); gx.burst(at(0, 3), 10, 3, 1.4, 0.5); }
    film(ctx, m, 'fl', at(-5, 2, 4), at(0, 3), 50); return false;
  }
  if (t < S5) {                                   // the square is gone: deep space, and he rises in it, arms out, filling with stars
    const u = seg(t, S3, S5), c = vat(0, 4 + 3 * ease(c01(u * 1.6))); A.copy(c).y -= 3; a.override = blend(loom(1), wide(1), ease(c01(u * 2.4)));
    gx.space(vat(0, 4), 160, 0, L); gx.sun(0, vat(0, 4).addScaledVector(L, 150), 26, 0, 1); gx.planet(1, vat(-40, -10, -55), 22, { light: L, spin: 0.05, tilt: 0.4 }); ctx.dim(0);
    if (once('space')) { a.f.galFast = 1.3; ctx.say('rise', 1, 0.55); W.wave(c, UP, 1, 18, 0.7, GP, { thick: 0.4 }); gx.nova(c, 8, 0.6); }
    if (tk(m, 'rg', 0.45)) W.wave(c.clone().setY(c.y - 2.6), UP, 2, 13, 0.7, [GP, GBLUE, GPINK][m._rg % 3], { thick: 0.25 });
    if (tk(m, 'in', 0.03)) { const w = V(rnd(-1, 1), rnd(-0.6, 1), rnd(-1, 1)).normalize(); awk.streak(c.clone().addScaledVector(w, rnd(9, 16)), w.negate(), rnd(5, 9), 0.25, 0.22, [GCY, GP, GPINK, GW][m._in % 4]); }
    if (tk(m, 'st', 0.09)) gx.flare(c.clone().add(V(rnd(-2, 2), rnd(-3, 3), rnd(-2, 2))), rnd(1, 2.2), null, 0.5);
    if (t > S4 - 0.05 && once('roar')) {                   // he throws his head back and space goes off round him
      ctx.say('roar', 1, 0.6); ctx.say('slam', 1, 0.5); ctx.flash(0.8); ctx.shake(2.2); ctx.slowmo(0.45, 0.45); a.f.galFast = 6; gx.nova(c, 9, 1.1); gx.cloud(c, 4, 0.9, 1, 4); gx.burst(c, 16, 6, 2, 0.7);
      W.wave(c, UP, 2, 40, 0.9, GW, { thick: 0.35 }); W.wave(c, V(0.3, 1, 0.2), 2, 30, 0.8, GPINK, { thick: 0.3 }); W.wave(c, V(-0.4, 1, -0.1), 2, 26, 0.8, GBLUE, { thick: 0.3 }); for (let i = 0; i < 16; i++) { const w = V(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).normalize(); awk.streak(c.clone().addScaledVector(w, 2), w, rnd(14, 26), 0.5, 0.3, [GW, GCY, GPINK, GP][i % 4]); }
    }
    if (t >= S4) { a.override = blend(wide(1), fistSky(1), ease(c01((t - S4) * 5))); frames(ctx, m, 'b', S4 + 0.04, c, [1, 4]); film(ctx, m, 'roar', vat(-15, 0.5, 8), c.clone().setY(c.y + 2), 68, 0, 0.06 * sd); }
    else { const w = u * 2.6 + 0.6; film(ctx, m, 'orbit', vat(Math.cos(w) * lerp(13, 9, u), 3 + 3 * u, Math.sin(w) * lerp(13, 9, u)), c.clone().setY(c.y + 0.6), 56); }
    return false;
  }
  if (t < S6) {                                   // back on the square, coming down like a comet
    const u = seg(t, S5, S5 + 0.35), y = lerp(7, 0, u * u); A.copy(at(0, y)); a.override = u < 1 ? blend(fistSky(1), plunge(0), ease(u)) : sink(1);
    if (u < 1 && tk(m, 'cm', 0.02)) awk.streak(at(rnd(-1, 1), y + 3 + rnd(0, 2), rnd(-1, 1)), UP, rnd(8, 14), 0.7, 0.2, Math.random() < 0.5 ? GP : GCY);
    if (u >= 1 && once('back')) { ctx.galaxy(); a.f.galFast = 3; const p = at(0); gquake(ctx, p, 1.3, { flash: 0.4 }); W.wave(V(p.x, p.y + 0.4, p.z), UP, 1, 24, 0.55, GP, { thick: 0.4 }); W.wave(V(p.x, p.y + 0.4, p.z), UP, 1, 15, 0.5, GCY, { wait: 0.08 }); mfx.shock(p, 60, 0.7, GP); gx.burst(at(0, 3), 14, 4, 1.8, 0.6); ctx.say('land', 1, 0.6); }
    film(ctx, m, 'land', at(-13, 2.2, 7), at(0, 2.8), 60); return false;
  }
  const u = seg(t, S6, TE); A.copy(at(0)); a.override = blend(sink(1), blend(loom(1), REST, ease(seg(u, 0.6, 1))), ease(c01(u * 3)));
  if (tk(m, 'af', 0.25) && u < 0.7) gx.flare(at(rnd(-1.5, 1.5), rnd(1, 5), rnd(-1.5, 1.5)), rnd(0.8, 1.6), null, 0.6, V(0, 3, 0));
  if (u < 0.72) film(ctx, m, 'home', at(lerp(-9, -6.2, ease(u)), lerp(2, 3.2, u), 4 * sd), at(0, 3.6), 52);
  else { if (once('hud')) ctx.hud(true); ctx.cine(null); }
  if (t < TE) return false; a.f.root.visible = true; finish(a, m); return true;
}

// ================= 1 (nobody in reach): the star crescents =================
// A purple ring opens at his feet and he reaps the air in front of him: right, left, then up, three crescents of star light.
// Everyone caught hangs there for a moment, and a spear of light comes down out of the sky through them.
function reapAll(m, a, dt, ctx, once) {
  const { fx, mfx, awk, brt } = ctx, gx = ctx.gfx, t = m.t, A = a.pos, f = m.f, s = V(f.z, 0, -f.x), W = mfx.spin;
  const H = [0.28, 0.6, 0.95], TS = 1.32, TB = 1.5, TE = 2.05;
  if (once('in')) { W.wave(V(A.x, A.y + 0.3, A.z), UP, 1, 10, 0.4, GP, { thick: 0.35 }); W.wave(V(A.x, A.y + 0.3, A.z), UP, 0.6, 6, 0.45, GPINK, { wait: 0.06 }); fx.big.dust(A, 6, 2, 12, 3); ctx.say('charge', 0.6, 1.4); }
  if (t < TB + 0.3) gx.portal(m.cap && m.cap.length ? m.cap[0] : V(m.a0.x + f.x * 8, m.a0.y, m.a0.z + f.z * 8), 3.6 * out(c01(t * 4)) * (1 - seg(t, TB, TB + 0.3)));
  const C = m.caught || [];
  const n = t < H[0] ? -1 : t < H[1] ? 0 : t < H[2] ? 1 : 2, v = n < 0 ? 0 : (t - H[n]) / 0.3;
  // stepping into each swing
  const go = (n + 1) * 1.6 + (n >= 0 ? 1.6 * out(c01(v * 3)) : 0); A.copy(m.a0).addScaledVector(f, Math.min(go, 6)); ctx.collide(A); A.y = ctx.ground(A.x, A.z); a.yaw = m.yaw;
  if (t < H[0]) a.override = blend(REST, sink(0.5), ease(t / H[0]));
  else if (t < TS) a.override = n < 2 ? blend(swipe(n ? -1 : 1, 0), swipe(n ? -1 : 1, 1), snap(c01(v * 2.6))) : blend(load(1), cast(1), snap(c01(v * 2.6)));
  else a.override = blend(fistSky(out(seg(t, TS, TS + 0.12))), plunge(0), ease(seg(t, TS + 0.12, TB)));
  for (let i = 0; i < 3; i++) if (t >= H[i] && once('s' + i)) {
    const p = V(A.x + f.x * 3.2, A.y + 2.7 + i * 0.25, A.z + f.z * 3.2), q = i === 1 ? -1 : 1;
    const o = V(A.x + f.x * 6.5, A.y + 3, A.z + f.z * 6.5), tl = i === 2 ? 1.45 : 0.85 * q; gx.crescent(o, a.yaw + Math.PI, tl, i === 2 ? 4.6 : 4.2, 0.5, i === 1 ? GP : GPINK, { side: -q, spin: 1.3 }); gx.crescent(o.clone().addScaledVector(f, -0.3), a.yaw + Math.PI, tl, i === 2 ? 3.9 : 3.5, 0.42, GW, { side: -q, spin: 1.4 }); gx.crescent(V(A.x, A.y + 0.5, A.z), a.yaw + q * 0.4, 0, 4.6, 0.55, GP, { dark: true, side: -q, spin: 1.4, flat: true });
    ctx.say('swingBig', 0.9, 1.05 + i * 0.1); ctx.shake(0.35); fx.big.dust(A, 3, 1.4, 9, 2.5);
    if (i === 0) { m.caught = inFront(ctx, a, 11, 0.1); for (const d of m.caught) hold(d, a.yaw + Math.PI); if (m.caught.length) { m.T = m.caught[0]; m.more = m.caught.slice(1); m.cap = m.caught.map((d) => d.pos.clone()); } }
    for (const [j, d] of (m.caught || []).entries()) { ctx.hit(d, 4, i === 2, a); gblow(ctx, ch(d), i === 2 ? UP : V(s.x * q, 0, s.z * q), 1.4 + i * 0.4, j % 2 ? GBLUE : GPINK); }
  }
  // held where they were cut, rocked by each one, then lifted
  for (const [j, d] of C.entries()) { const p0 = m.cap[j], lift = t < H[2] ? 0 : t < TS ? 5.5 * out(seg(t, H[2], H[2] + 0.25)) : lerp(5.5, 0, pull(seg(t, TS, TB))); d.pos.set(p0.x + f.x * 1.2 * (n + 1) * 0.5, ctx.ground(p0.x, p0.z) + lift, p0.z + f.z * 1.2 * (n + 1) * 0.5); d.override = t < H[2] ? rocked(n, 1) : limp; d.spinX = t > H[2] && t < TS ? -0.6 : 0; }
  // and the spear comes down out of the sky
  if (t >= TS && t < TB) { const P = C.length ? ch(C[0], 1) : V(A.x + f.x * 8, A.y, A.z + f.z * 8), k = seg(t, TS, TB); if (tk(m, 'sp', 0.02)) awk.streak(P.clone().add(V(0, 60 * (1 - k) + 6, 0)), V(0, -1, 0), 22, 0.9, 0.16, k < 0.5 ? GP : GW); if (once('cue')) ctx.say('dash', 0.9, 0.7); }
  if (t >= TB && once('spear')) {
    const P = C.length ? C[0].pos.clone() : V(A.x + f.x * 8, A.y, A.z + f.z * 8); brt.pillar(P, 0.9, 70, 0.45, GP); brt.pillar(P, 0.35, 70, 0.4, GW); gx.cloud(V(P.x, ctx.ground(P.x, P.z) + 1.5, P.z), 3, 0.7, 1, 3); gquake(ctx, P, 1.1, { flash: 0.3 });
    for (const d of C) { ctx.hit(d, 6, true, a); const x = d.pos.x - A.x, z = d.pos.z - A.z, q = Math.hypot(x, z) || 1; if (!d.ko) floor(a, d, ctx); else fling(a, d, V(x / q, 0, z / q), 26, 24, 2.2, ctx); }
  }
  if (t > TB + 0.2) a.override = blend(plunge(0), REST, ease(seg(t, TB + 0.2, TE)));
  if (t < TE) return false; for (const d of C) if (d.locked) { d.locked = false; d.override = null; } finish(a, m); return true;
}

// ================= 3 (nobody in reach): the black hole in front of him =================
// He crushes the light between his hands and pushes it out: a black hole opens in front of him and swallows everyone near it,
// round and round and in. Then it collapses into a star going off.
function holeAll(m, a, dt, ctx, once) {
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
      if (tk(m, 'dm', 0.22)) for (const d of m.caught) { ctx.hit(d, 1, false, a); gx.flare(ch(d, 1.5), 1.6, GPINK, 0.2); }
      if (tk(m, 'sk', 0.03)) { const w = rnd(0, TAU), r = rnd(8, 18), p = V(Hc.x + Math.cos(w) * r, Hc.y + rnd(-3, 4), Hc.z + Math.sin(w) * r); awk.streak(p, Hc.clone().sub(p).normalize(), rnd(4, 8), rnd(0.15, 0.4), 0.22, [GP, GPINK, GCY, GW][Math.floor(rnd(0, 4))]); }
      if (tk(m, 'pf', 0.06)) { const w = rnd(0, TAU), r = rnd(9, 16); awk.puff(Hc.x + Math.cos(w) * r, ctx.ground(Hc.x, Hc.z) + rnd(0.5, 3), Hc.z + Math.sin(w) * r, -Math.cos(w) * 9 - Math.sin(w) * 6, rnd(1, 3), -Math.sin(w) * 9 + Math.cos(w) * 6, 1, 2.4, 0.9, 2, 0.8, 0); }
      if (tk(m, 'rg', 0.25)) W.wave(Hc, UP, 9, 4, 0.3, GP, { thick: 0.18 });
      if (tk(m, 'gr', 0.18)) fx.big.dust(V(Hc.x, ctx.ground(Hc.x, Hc.z), Hc.z), 3, 4, -8, 3);
      if (once('hum')) ctx.say('roar', 0.6, 0.5);
    } else { if (once('fold')) { ctx.slowmo(0.25, 0.35); ctx.say('rise', 1, 1.4); } for (const [i, d] of m.caught.entries()) { const o = m.orb[i]; o.w += dt * 9; d.pos.set(Hc.x + Math.cos(o.w) * 1.2, Hc.y - 1.2, Hc.z + Math.sin(o.w) * 1.2); d.spinX += dt * 10; } }
  } else {
    if (once('nova')) {                          // and the star goes off
      gx.cloud(Hc, 7, 1, 1, 5); gx.burst(Hc, 12, 6, 2.2, 0.6); mfx.shock(V(Hc.x, 0, Hc.z), 44, 0.6, GW); mfx.shock(V(Hc.x, 0, Hc.z), 30, 0.55, GP); W.wave(Hc, UP, 2, 22, 0.5, GCY, { thick: 0.4 }); fx.big.dust(V(Hc.x, 0, Hc.z), 12, 4, 20, 5);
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

// ================= the space combo, shared by the galaxy moves =================
// deep space round c: the backdrop, a burning star off to one side, a planet below and stars streaking past
function deep(ctx, m, c, f, s) {
  const gx = ctx.gfx, L = V(f.x * 0.8 + s.x * 0.5, 0.25, f.z * 0.8 + s.z * 0.5).normalize(); gx.space(c, 160, 0, L); gx.sun(0, c.clone().addScaledVector(L, 150), 30, 0, 1);
  gx.planet(1, c.clone().add(V(-f.x * 30 + s.x * 40, -16, -f.z * 30 + s.z * 40)), 16, { light: L, spin: 0.06, tilt: 0.4 }); ctx.dim(0);
  if (tk(m, 'dst', 0.05)) ctx.awk.streak(c.clone().add(V(rnd(-14, 14), rnd(-8, 8), rnd(-14, 14))), f.clone().negate(), rnd(8, 14), 0.15, 0.3, Math.random() < 0.5 ? GW : GCY);
}
// they hang at c and he comes out of the dark round them n times, iv seconds apart: a streak of light from where he was,
// a flash where he comes out, and a hit. Every other hit flashes the impact frames. Gives back which hit it's on, -1 when it's done
const WARP_POSE = [[load(0.6), punch(1)], [swipe(1, 0), swipe(1, 1)], [plunge(0), punch(1)], [swipe(1, 1), swipe(1, 0)]];
function warp(m, a, T, ctx, once, c, t0, n, iv, dmg, key = 'w') {
  const { mfx, awk } = ctx, gx = ctx.gfx, t = m.t, A = a.pos, q = (t - t0) / iv, i = Math.floor(q), v = q - i;
  T.pos.copy(c).y -= 2.9; T.override = limp; T.spinX = 0.5 * Math.sin(t * 2.3); T.lie = 0;
  if (q < 0 || i >= n) return -1;
  const ang = i * 2.39 + 0.4, el = ((i * 3) % 5 - 2) * 0.3, r = 2.5 + 1.4 * (1 - c01(v * 5)), d = V(Math.cos(ang) * Math.cos(el), Math.sin(el), Math.sin(ang) * Math.cos(el)), ap = c.clone().addScaledVector(d, r); ap.y -= 2.8;
  if (m[key + 'n'] !== i) {
    const p0 = m[key + 'p'], p1 = ap.clone().setY(ap.y + 2.6); if (p0) { awk.streak(p0, p1.clone().sub(p0).normalize(), p0.distanceTo(p1), 0.45, 0.2, i % 2 ? GPINK : GCY); gx.burst(p0, 3, 1.2, 1.1, 0.3); }
    shade(ctx, a, 0.25, GP, 0.7); gx.flare(p1, 3.2, GW, 0.18); ctx.say('dash', 0.5, 1.2 + (i % 3) * 0.1); m[key + 'n'] = i;
  }
  A.copy(ap); m[key + 'p'] = ap.clone().setY(ap.y + 2.6); a.yaw = Math.atan2(c.x - ap.x, c.z - ap.z); a.spinX = 0;
  const P = WARP_POSE[i % 4]; a.override = blend(P[0], P[1], snap(c01(v * 3)));
  if (v > 0.3 && once(key + i)) { ctx.hit(T, dmg, i === n - 1, a); gblow(ctx, c, d.clone().negate(), 1.5 + 0.2 * (i % 3), i % 2 ? GPINK : GBLUE); if (i % 2) mfx.slash(c, a.yaw, 6, i % 4 === 1 ? 0.5 : -0.5, 0.25, GPINK); }
  if (i % 2 === 1) frames(ctx, m, key + 'f' + i, t0 + (i + 0.3) * iv, c, [1, 4]);
  return i;
}
// he goes to them in a flash, gets hold, and the two of them break up into stars
function grabOut(m, a, T, ctx, once, u, at, put, d0) {
  const gx = ctx.gfx, A = a.pos, k = ease(c01(u * 2.2)); put(T, 0); T.override = rocked(0); put(a, lerp(-d0, -2.2, k)); a.yaw = m.yaw; a.override = blend(load(0.7), palm(1), snap(c01(u * 2.5)));
  if (u < 0.45 && tk(m, 'gs', 0.02)) ctx.awk.streak(V(A.x, A.y + 2.8, A.z), m.f, 4, 0.3, 0.16, GP);
  if (u > 0.45 && once('grab')) { gblow(ctx, ch(T), m.f, 2, GP); gx.nova(ch(T), 5, 0.45); ctx.flash(0.3); ctx.say('heavy', 1, 0.7); }
  if (u > 0.8 && once('gone')) { gx.burst(ch(T), 12, 3, 1.5, 0.5); gx.burst(ch(a), 10, 3, 1.4, 0.5); ctx.say('dash', 1, 0.5); }
}
// he stamps them back down out of the sky: they fall onto the square like a meteor and the floor goes
function sendDown(m, a, T, ctx, once, u, at, put, dmg) {
  const gx = ctx.gfx; a.f.root.visible = false; put(a, -6); put(T, 0, lerp(VOID - 10, 0, u * u)); T.override = limp; T.spinX = -TAU * 1.5 * u;
  if (u < 1 && tk(m, 'mt', 0.02)) ctx.awk.streak(ch(T), UP, 16, 1.3, 0.2, Math.random() < 0.5 ? GP : GPINK);
  if (u >= 1 && once('crash')) { gquake(ctx, at(0), 1.5, { flash: 0.45 }); gx.cloud(at(0, 2), 4, 0.8, 0, 3); ctx.hit(T, dmg, true, a); T.spinX = 0; }
  if (u >= 1) { T.lie = 1; T.override = flat; }
}
// he lands next to them, the galaxy light coming off him
function comeHome(m, a, T, ctx, once, u, at, put, end) {
  const { fx, mfx } = ctx, gx = ctx.gfx; a.f.root.visible = true; put(T, 0); T.lie = 1; T.override = flat; put(a, -2.4); a.yaw = m.yaw;
  if (once('home')) { gx.burst(at(-2.4, 3), 10, 4, 1.8, 0.6); mfx.spin.wave(at(-2.4, 0.4), UP, 1, 16, 0.5, GP, { thick: 0.4 }); fx.big.dust(at(0), 10, 5, 12, 5); ctx.say('land', 0.9, 0.7); }
  a.override = blend(blend(plunge(0), loom(1), ease(c01(u * 4))), REST, ease(seg(u, 0.6, 1)));
  if (u > 0.85 && once('rel')) { if (!T.ko) floor(a, T, ctx); else fling(a, T, m.f, 18, 26, 2.4, ctx); }
  if (u < 0.75) film(ctx, m, 'end', at(-9, 1.4, 6), at(-2, 3), 58); else { if (once('hud')) ctx.hud(true); ctx.cine(null); }
}

// ================= 1: Star Reaper =================
// He's on them in a flash, takes hold and they're gone: out in deep space he comes out of the dark round them six times,
// then hammers them back down onto the square like a falling star. Nobody in reach: the three star crescents instead
function stepReap(m, a, dt, ctx, once) {
  if (!m.T) return reapAll(m, a, dt, ctx, once);
  const { T, f, s, at, put, d0 } = K(m, a, ctx), t = m.t, A = a.pos, sd = m.side || 1, vat = (b, y = 0, q = 0) => at(b, VOID + y, q * sd);
  const G1 = 0.6, W0 = 0.85, N = 6, IV = 0.32, WE = W0 + N * IV, DN = WE + 0.45, FL = DN + 0.55, TE = FL + 1.0, c = vat(0, 3);
  if (once('in')) { ctx.hud(false); ctx.say('charge', 0.8, 1.2); }
  a.spinX = 0; a.f.root.visible = true;
  if (t < G1) { grabOut(m, a, T, ctx, once, t / G1, at, put, d0); film(ctx, m, 'gr', at(-d0 * 0.5 - 6, 3, 8 * sd), at(-1, 3), 60); }
  else if (t < WE) { deep(ctx, m, c, f, s); if (warp(m, a, T, ctx, once, c, W0, N, IV, 4) < 0) { A.copy(c).add(V(-f.x * 4, -2.9, -f.z * 4)); a.override = REST; a.yaw = m.yaw; T.pos.copy(c).y -= 2.9; T.override = limp; }
    const w = (t - G1) * 1.3; film(ctx, m, 'orbit', c.clone().add(V(Math.cos(w) * 10, 2.5, Math.sin(w) * 10)), c, 56); }
  else if (t < DN) {                               // over them, and down
    const u = seg(t, WE, DN); deep(ctx, m, c, f, s); T.pos.copy(c).y -= 2.9; T.override = limp; A.copy(c).add(V(-f.x * 1.2, 3.4 - 2.9, -f.z * 1.2)); a.yaw = m.yaw; a.override = blend(fistSky(1), plunge(0), snap(c01(u * 2.4)));
    if (u > 0.4 && once('down')) { ctx.hit(T, 8, true, a); gblow(ctx, ch(T), V(0, -1, 0), 2.6, GW); ctx.gfx.nova(ch(T), 8, 0.6); ctx.flash(0.5); ctx.say('slam', 1, 0.8); }
    if (u > 0.4) frames(ctx, m, 'dn', WE + 0.18, ch(T), [0, 4, 1]);
    film(ctx, m, 'over', c.clone().add(V(-f.x * 6 + s.x * 5 * sd, 7, -f.z * 6 + s.z * 5 * sd)), c, 60);
  } else if (t < FL) { sendDown(m, a, T, ctx, once, seg(t, DN, FL - 0.1), at, put, 10); film(ctx, m, 'fall', at(-16, 1.4, 10 * sd), at(0, Math.max(2, T.pos.y - m.g + 2)), 66); }
  else comeHome(m, a, T, ctx, once, seg(t, FL, TE), at, put);
  if (t < TE) return false; a.f.root.visible = true; finish(a, m); return true;
}

// ================= 2: Planet Fall =================
// He raises a hand and the sky goes dark. A planet, a real one, comes through a hole in the sky over them,
// he brings his hand down and it falls on the square. Everyone near where it lands is finished; further out it still hurts.
const PLANET = { r: 56, kill: 75, far: 115 };
function stepPlanet(m, a, dt, ctx, once) {
  const { fx, mfx, awk, brt } = ctx, gx = ctx.gfx, t = m.t, A = a.pos, f = m.f, s = V(f.z, 0, -f.x), W = mfx.spin, sd = m.side || 1;
  const T0 = 0.7, T1 = 2.1, T2 = 4.0, TE = 6.4, aim = m.aim && !m.aim.ko ? m.aim.pos : null;
  const Q = m.Q || (m.Q = aim ? V(aim.x, ctx.ground(aim.x, aim.z), aim.z) : V(A.x + f.x * 40, 0, A.z + f.z * 40).setY(ctx.ground(A.x + f.x * 40, A.z + f.z * 40)));
  const P0 = V(Q.x - f.x * 30, Q.y + 175, Q.z - f.z * 30), hand = wp(a.f.hand.R), Lt = V(-f.x + s.x * 0.6, 0.8, -f.z + s.z * 0.6).normalize(); a.yaw = m.yaw;
  if (once('in')) { ctx.hud(false); ctx.say('charge', 0.8, 1.1); W.wave(V(A.x, A.y + 0.3, A.z), UP, 1, 12, 0.5, GP, { thick: 0.35 }); }
  ctx.sky(0.95 * seg(t, T0 - 0.3, T1) * (1 - seg(t, T2 + 0.8, TE)), seg(t, T0, T1));
  if (t < T0) {                                    // purple whips round him, a star in his hand
    const u = seg(t, 0, T0); a.override = blend(REST, load(0.8), ease(u)); gx.sun(1, hand, 0.8 + 2 * u, 1, Math.min(1, u * 4));
    if (tk(m, 'wh', 0.1)) gx.crescent(V(A.x, A.y + rnd(0.4, 1.5), A.z), rnd(0, TAU), 0, rnd(2.5, 4), 0.35, Math.random() < 0.5 ? GP : GPINK, { dark: Math.random() < 0.4, flat: true, spin: 2 });
    film(ctx, m, 'p0', V(A.x - f.x * 7 + s.x * 4 * sd, A.y + 3, A.z - f.z * 7 + s.z * 4 * sd), V(A.x, A.y + 3.5, A.z), 58);
  } else if (t < T2) {
    const k = seg(t, T0, T1), u = seg(t, T1 + 0.25, T2), fall = u * u * u, P = P0.clone().lerp(V(Q.x, Q.y + PLANET.r * 0.55, Q.z), fall), r = PLANET.r * ease(c01(k * 1.3));
    a.override = t < T1 + 0.25 ? blend(load(0.8), fistSky(1), snap(c01(k * 3))) : blend(fistSky(1), cast(1), snap(c01((t - T1 - 0.25) * 4)));
    if (once('open')) { ctx.say('rise', 1, 0.5); ctx.say('roar', 0.6, 0.4); gx.nova(P0, 40, 1.4); gx.cloud(P0, 30, 1.6, 1, 5); W.wave(P0, UP, 10, 90, 1.2, GP, { thick: 0.5 }); ctx.shake(0.8); }
    gx.planet(0, P, r, { spin: 0.25, tilt: 0.45, light: Lt }); gx.sun(1, hand, 2.4, 1, 1 - k);
    if (t > T1 + 0.25 && once('drop')) { ctx.say('swingBig', 1, 0.6); gx.crescent(V(A.x, A.y + 3.5, A.z), a.yaw, 1.3, 6, 0.35, GBLUE); ctx.shake(0.8); }
    if (u > 0 && tk(m, 'tl', 0.025)) { const w = V(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).normalize(); awk.streak(P.clone().addScaledVector(w, r * 0.9).add(V(0, r * 0.6, 0)), V(0, 1, 0), rnd(30, 60) * (0.4 + u), 1.4, 0.25, [GP, GCY, GPINK][m._tl % 3]); }
    if (u > 0 && tk(m, 'fl', 0.06)) gx.flare(P.clone().add(V(rnd(-1, 1) * r, -r * 0.8, rnd(-1, 1) * r)), rnd(3, 6), null, 0.4);
    if (u > 0) { ctx.shake(0.2 + 1.2 * u); if (tk(m, 'rm', 0.4)) ctx.say('heavy', 0.4 + 0.5 * u, 0.4); if (tk(m, 'dq', 0.12)) brt.bolt(V(Q.x + rnd(-40, 40), 0, Q.z + rnd(-40, 40)), rnd(20, 50), 5, 0.2, 2); }
    if (t < T1 + 0.25) film(ctx, m, 'up', V(A.x - f.x * 8 + s.x * 3 * sd, A.y + 1.2, A.z - f.z * 8 + s.z * 3 * sd), P0.clone().lerp(V(A.x, A.y + 6, A.z), 0.25), 66);
    else if (u < 0.55) film(ctx, m, 'under', V(Q.x - f.x * 105 + s.x * 45 * sd, Q.y + 4, Q.z - f.z * 105 + s.z * 45 * sd), P.clone().setY(P.y - PLANET.r * 0.3), 72, 0, 0.05 * sd);
    else film(ctx, m, 'wide', V(Q.x - f.x * 190 + s.x * 110 * sd, Q.y + 30, Q.z - f.z * 190 + s.z * 110 * sd), V(Q.x, Q.y + 40, Q.z), 64);
  } else {
    const u = seg(t, T2, TE);
    if (once('hit')) {                             // it lands
      const c = V(Q.x, Q.y + 8, Q.z); gx.cloud(c, 30, 2.0, 1, 7); gx.boom(c, 50, 2.2, 2); gx.burst(c, 30, 30, 4, 1);
      mfx.shock(Q, 170, 1.5, GW); mfx.shock(Q, 125, 1.3, GP); mfx.shock(Q, 85, 1.1, GPINK); W.wave(c, UP, 10, 120, 1.4, GCY, { thick: 0.4 }); gquake(ctx, Q, 3.2, { flash: 1 });
      fx.big.craterRocks(Q, 22, 12, 16); awk.billow(Q, 16, 22, 50, 14, 1.8, 0, 6, 1); brt.pillar(Q, 14, 300, 1.4, GP); ctx.slowmo(0.5, 0.35); ctx.shake(3); ctx.hitstop(0.12); ctx.say('slam', 1, 0.4); ctx.say('heavy', 1, 0.35);
      for (const d of around(ctx, Q, PLANET.far)) { const x = d.pos.x - Q.x, z = d.pos.z - Q.z, q = Math.hypot(x, z) || 1; ctx.hit(d, q < PLANET.kill ? 100 : 45, true, a); fling(a, d, V(x / q, 0, z / q), q < PLANET.kill ? 60 : 36, 34, 2.6, ctx); }
    }
    frames(ctx, m, 'pl', T2 + 0.02, Q, [0, 4, 1]); gx.sun(1, V(Q.x, Q.y + 10, Q.z), lerp(70, 0, ease(c01(u * 1.6))), 1, 1 - c01(u * 1.6));
    a.override = blend(cast(1), REST, ease(seg(t, T2 + 0.6, TE)));
    if (u < 0.55) film(ctx, m, 'boom', V(Q.x - f.x * 160 + s.x * 80 * sd, Q.y + 90, Q.z - f.z * 160 + s.z * 80 * sd), V(Q.x, Q.y + 15, Q.z), 64, 0, 0.04);
    else if (u < 0.85) film(ctx, m, 'him', V(A.x - f.x * 7 + s.x * 4 * sd, A.y + 2.6, A.z - f.z * 7 + s.z * 4 * sd), V(A.x + f.x * 20, A.y + 6, A.z + f.z * 20), 60);
    else { if (once('hud')) ctx.hud(true); ctx.cine(null); }
  }
  if (t < TE) return false; finish(a, m); return true;
}

// ================= 3: Black Hole =================
// He's behind them in a flash and they're out in space with a black hole opening at their back. He hits them five times
// from the dark while it drags at them, then palms them into it. It folds up into a star going off, and spits them out
// over the square. Nobody in reach: the black hole opens in front of him and swallows whoever's near, like before
function stepHole(m, a, dt, ctx, once) {
  if (!m.T) return holeAll(m, a, dt, ctx, once);
  const { T, f, s, at, put, d0 } = K(m, a, ctx), gx = ctx.gfx, t = m.t, A = a.pos, sd = m.side || 1, vat = (b, y = 0, q = 0) => at(b, VOID + y, q * sd);
  const G1 = 0.6, W0 = 1.0, N = 5, IV = 0.34, WE = W0 + N * IV, PU = WE + 0.55, CL = PU + 0.6, FL = CL + 0.6, TE = FL + 1.0, H = vat(10, 4), c0 = vat(0, 3);
  if (once('in')) { ctx.hud(false); ctx.say('charge', 0.8, 0.8); }
  a.spinX = 0; a.f.root.visible = true;
  const hr = 7 * ease(seg(t, G1, W0 + 0.4)) * (1 - seg(t, PU + 0.15, CL)), c = c0.clone().lerp(H, 0.3 * seg(t, W0, WE));
  if (t >= G1 && t < CL) { gx.hole(H, hr + 0.3 * Math.sin(t * 9), 1, 0.3); if (tk(m, 'hp', 0.04)) { const w = V(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).normalize(); ctx.awk.streak(H.clone().addScaledVector(w, hr * 3), w.negate(), hr * 1.8, 0.3, 0.2, Math.random() < 0.5 ? GP : GCY); } }
  if (t < G1) { grabOut(m, a, T, ctx, once, t / G1, at, put, d0); film(ctx, m, 'gr', at(-d0 * 0.5 - 6, 3, -8 * sd), at(-1, 3), 60); }
  else if (t < WE) { deep(ctx, m, c, f, s); if (warp(m, a, T, ctx, once, c, W0, N, IV, 5, 'h') < 0) { A.copy(c).add(V(-f.x * 4, -2.9, -f.z * 4)); a.override = REST; a.yaw = m.yaw; T.pos.copy(c).y -= 2.9; T.override = limp; }
    const w = (t - G1) * 1.1 + 2; film(ctx, m, 'orbit', c.clone().add(V(Math.cos(w) * 11, 3, Math.sin(w) * 11)), c.clone().lerp(H, 0.3), 58); }
  else if (t < PU) {                               // palmed into it
    const u = seg(t, WE, PU), k = ease(c01((u - 0.3) * 1.6)); deep(ctx, m, c, f, s); A.copy(c).add(V(-f.x * 2.6, -2.9, -f.z * 2.6)); a.yaw = m.yaw; a.override = blend(load(0.7), palm(1), snap(c01(u * 3)));
    T.pos.copy(c.clone().lerp(H, k)).y -= 2.9; T.override = limp; T.spinX = TAU * 2 * k;
    if (u > 0.3 && once('palm')) { ctx.hit(T, 10, true, a); gblow(ctx, c, f, 2.6, GP); ctx.flash(0.4); ctx.say('slam', 1, 0.7); }
    if (u > 0.3) frames(ctx, m, 'pm', WE + 0.17, c, [4, 1, 0]);
    film(ctx, m, 'palm', c.clone().add(V(-f.x * 7 + s.x * 4 * sd, 2, -f.z * 7 + s.z * 4 * sd)), c.clone().lerp(H, 0.5), 58);
  } else if (t < CL) {                             // it folds up into a star going off
    deep(ctx, m, c, f, s); A.copy(c).add(V(-f.x * 2.6, -2.9, -f.z * 2.6)); a.override = palm(1); T.pos.copy(H).y -= 2.9;
    if (t > PU + 0.25 && once('nova')) { gx.nova(H, 22, 1); gx.cloud(H, 9, 0.9, 1, 5); gx.burst(H, 18, 8, 2, 0.6); ctx.flash(0.8); ctx.shake(1.8); ctx.say('slam', 1, 0.5); ctx.hit(T, 8, true, a); }
    film(ctx, m, 'nova', c.clone().add(V(-f.x * 12 + s.x * 6 * sd, 3, -f.z * 12 + s.z * 6 * sd)), H, 62);
  } else if (t < FL) { if (once('spit')) gx.portal(at(0), 6); gx.portal(at(0), 6 * (1 - seg(t, FL - 0.2, FL))); sendDown(m, a, T, ctx, once, seg(t, CL, FL - 0.05), at, put, 12); film(ctx, m, 'fall', at(-15, 1.4, -10 * sd), at(0, Math.max(2, T.pos.y - m.g + 2)), 66); }
  else comeHome(m, a, T, ctx, once, seg(t, FL, TE), at, put);
  if (t < TE) return false; a.f.root.visible = true; finish(a, m); return true;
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
    if (u > 0.65 && once('spear')) { brt.pillar(T.pos, 0.9, 70, 0.45, GP); brt.pillar(T.pos, 0.35, 70, 0.4, GW); gblow(ctx, ch(T), UP, 2.2, GP); gx.portal(T.pos, 3); hit(3); ctx.say('slam', 0.9, 1.1); }
    film(ctx, m, 'sp', at(-d0 - 9, 3, 8), at(-d0 / 2, 5 + 4 * u), 62);
  } else if (t < T3) {                            // blue planets round them, tighter and tighter
    const u = seg(t, T1, T3), k = seg(t, T1, T2); put(a, -d0); a.override = palm(1); put(T, 0, 2.5 * ease(k)); T.override = t < T2 ? rocked(Math.floor(t * 6) % 2, 1) : flinch(0.06 * Math.sin(t * 50));
    for (let i = 0; i < 5; i++) { const w = t * (3 + i * 0.5) + i * TAU / 5, r = lerp(6.5, 2.4, ease(u)), y = 2.8 + Math.sin(w * 1.3 + i) * 1.2; awk.orbs.set(i, at(Math.cos(w) * r, T.pos.y - m.g + y, Math.sin(w) * r), [GBLUE, GCY, GP, GBLUE, GCY][i], 0.9 + 0.3 * (i % 2), 1); }
    if (tk(m, 'ob', 0.28) && t < T2) { hit(1); gx.flare(ch(T), 2, GCY, 0.2); ctx.say('hit', 0.5, 1.3); }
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
      if (n % 2) frames(ctx, m, 'bf' + n, T3 + 0.4 + (n + 0.3) * 0.65, c, [1, 4]);
      if (v > 0.3 && once('s' + n)) { hit(5); gblow(ctx, c, V(c.x - A.x, 0, c.z - A.z).normalize(), 1.6, n % 2 ? GPINK : GBLUE); if (n % 2) mfx.slash(c, a.yaw, 6, n % 4 ? 0.5 : -0.5, 0.25, GPINK); }
    } else { A.copy(c).add(V(-f.x * 3, -2.9, -f.z * 3)); a.override = REST; a.yaw = m.yaw; }
    if (tk(m, 'st', 0.05)) awk.streak(c.clone().add(V(rnd(-14, 14), rnd(-8, 8), rnd(-14, 14))), f.clone().negate(), rnd(8, 14), 0.15, 0.3, Math.random() < 0.5 ? GW : GCY);
    if (u < 0.36) { const w = u * 0.6; film(ctx, m, 'sp1', c.clone().add(V(s.x * 18 * sd - f.x * 10, 4 + 6 * w, s.z * 18 * sd - f.z * 10)), c.clone().add(V(-f.x * 8, -2, -f.z * 8)), 64); }
    else if (u < 0.72) { const w = (u - 0.36) * 2.2; film(ctx, m, 'sp2', c.clone().add(V(Math.cos(w) * 9, 2, Math.sin(w) * 9)), c, 54); }
    else film(ctx, m, 'sp3', c.clone().addScaledVector(L, -11).add(V(0, 2, 0)), c.clone().addScaledVector(L, 30), 60);
  } else if (t < T5) {                            // it all goes white
    const c = vat(9, 5); gx.space(vat(0), 160, 4); T.pos.copy(c).y -= 2.9; T.override = limp; A.copy(c).add(V(-f.x * 3, -2.9, -f.z * 3)); a.override = punch(1);
    frames(ctx, m, 'bw', T4, c, [0, 4, 1]); if (once('white')) { gx.cloud(c, 6, 0.7, 2, 4); hit(6, true); ctx.flash(1); ctx.shake(1.4); ctx.hitstop(0.1); ctx.say('slam', 1, 1.2); }
    gx.sun(1, c, lerp(40, 10, seg(t, T4, T5)), 1, 1 - seg(t, T4, T5)); film(ctx, m, 'wh', c.clone().add(V(-f.x * 10 + s.x * 4, 2, -f.z * 10 + s.z * 4)), c, 60);
  } else if (t < T6) {                            // and they come down on the square like a meteor
    const u = seg(t, T5, T5 + 0.45); a.f.root.visible = false; put(a, -6); put(T, 0, lerp(46, 0, u * u)); T.override = limp; T.spinX = -TAU * u;
    if (u < 1 && tk(m, 'mt', 0.02)) awk.streak(ch(T), UP, 14, 1.2, 0.2, GP);
    if (u >= 1 && once('crash')) { gquake(ctx, at(0), 1.4, { flash: 0.4 }); gx.cloud(at(0, 2), 3.5, 0.8, 0, 3); hit(4, true); T.spinX = 0; }
    if (u >= 1) { T.lie = 1; T.override = flat; }
    film(ctx, m, 'fall', at(-14, 1.2, 9), at(0, u < 1 ? T.pos.y - m.g + 2 : 2), 66);
  } else if (t < T7) {                            // he comes down on them with the fire behind him
    const u = seg(t, T6, T7); a.f.root.visible = true; put(T, 0); T.lie = 1; T.override = flat; const y = lerp(10, 0.8, out(c01(u * 2))); put(a, lerp(-3, -1.6, u), y); a.yaw = m.yaw; a.override = blend(plunge(0), punch(1), snap(c01(u * 2.2 - 0.6)));
    if (u > 0.5 && once('pf')) { hit(4); gx.cloud(at(0, 1.5), 3, 0.7, 0, 4); ctx.shake(1); ctx.hitstop(0.06); ctx.say('heavy', 1, 0.8); }
    film(ctx, m, 'pn', at(-6, 2, 6), at(-1, 2.2), 60, 0, 0.1);
  } else if (t < T8) {                            // the fire goes up
    put(a, -1.6); a.override = punch(1); put(T, 0); T.lie = 1; T.override = flat;
    if (once('bomb')) { gx.cloud(at(0, 3), 7, 1.3, 0, 6); hit(4, true); ctx.flash(0.6); ctx.shake(2); ctx.hitstop(0.08); ctx.say('slam', 1, 0.7); }
    film(ctx, m, 'bomb', at(-22, 3, 12), at(0, 5), 62, 0, 0.05);
  } else if (t < T9) {                            // white
    ctx.back(2, at(0), 90); put(a, -1.6); put(T, 0); T.lie = 1; film(ctx, m, 'wo', at(-20, 6, 10), at(0, 4), 60);
  } else if (t < T10) {                           // from high above the whole place goes off
    const u = seg(t, T9, T10); put(a, -1.6); a.override = REST; put(T, 0); T.lie = 1; T.override = flat;
    if (once('boom')) { gx.cloud(at(0, 6), 22, 1.7, 0, 7); gx.boom(at(0, 4), 34, 1.9, 2); mfx.shock(at(0), 95, 1.2, GW); mfx.shock(at(0), 70, 1.1, FIRE); awk.billow(at(0), 14, 18, 40, 12, 1.6, 0, 6, 1); fx.big.craterRocks(at(0), 18, 10, 14); ctx.shake(2.4); ctx.say('slam', 1, 0.45); hit(14, true); }
    film(ctx, m, 'high', at(-40 - 10 * u, 150, 20), at(0, 0), 60, 0, 0.1);
  } else {                                        // a last burst of galaxy light round him as the dust comes down
    put(a, -2.4); a.yaw = m.yaw; put(T, 0); if (once('end')) { gx.burst(at(-2.4, 3), 10, 4, 1.8, 0.6); W.wave(at(-2.4, 0.4), UP, 1, 16, 0.5, GP, { thick: 0.4 }); fx.big.dust(at(0), 12, 6, 14, 6); if (!T.ko) floor(a, T, ctx); else fling(a, T, f, 18, 26, 2.4, ctx); }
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
    if (t > 0.18 && once('gone')) { a.f.root.visible = false; gx.burst(ch(a, 2.5), 10, 3, 1.6, 0.5); for (let i = 0; i < 10; i++) { const w = V(rnd(-1, 1), rnd(0, 1), rnd(-1, 1)).normalize(); awk.streak(ch(a, 2.5), w, rnd(3, 6), 0.2, 0.3, i % 2 ? GW : GCY); } ctx.say('swing', 0.7, 1.4); }
  } else if (t < T1) {                            // seven times out of the dark
    const q = (t - T0) / IV, n = Math.min(N - 1, Math.floor(q)), v = q - n, p = star(n), dir = P0.clone().sub(p).normalize();
    a.f.root.visible = v < 0.62; A.copy(p).addScaledVector(dir, -0.3 * (1 - snap(c01(v * 3)))); A.y -= 2.4; a.yaw = Math.atan2(dir.x, dir.z);
    const pose = [[load(0.6), punch(1)], [swipe(1, 0), swipe(1, 1)], [kneeUp(0.4), round(1, 1)], [swipe(-1, 0), swipe(-1, 1)], [load(0.6), punch(1)], [kneeUp(0.4), heel(1, 1)], [swipe(1, 0), cast(1)]][n];
    a.override = blend(pose[0], pose[1], snap(c01(v * 3)));
    if (m.sn !== n) { m.sn = n; gx.flare(p, 3, GW, 0.3); W.wave(p, dir, 0.4, 2.6, 0.22, GCY); ctx.say('dash', 0.4, 1.4 + n * 0.05); }
    if (v > 0.3 && once('h' + n)) { hit(2); gblow(ctx, P0, dir, 1.3, n % 2 ? GPINK : GBLUE); T.override = rocked(n, 1.1); }
    
    const k = (n + c01(v * 2)) / N; gx.web(0, Array.from({ length: n + 1 }, (_, i) => star(i)), null, 1, 0.09, 1.6, n ? (n - 1 + c01(v * 2)) / n : 0);
    void k; const w = (t - T0) * 0.7; film(ctx, m, 'orb', at(Math.cos(w) * 13 - 3, 5, Math.sin(w) * 13 * sd), at(0, 3.4), 60);
  } else if (t < T2) {                            // the lines close, he turns his back and closes his hand
    const u = seg(t, T1, T2); a.f.root.visible = true; put(a, -6.5); a.yaw = m.yaw + Math.PI; a.override = blend(REST, fistSky(1), ease(c01(u * 2.5))); T.override = limp;
    if (once('turn')) { ctx.slowmo(0.5, 0.35); ctx.say('charge', 0.9, 1.3); shade(ctx, a, 0.3, GP, 0.7); }
    const P = DIRS.map((_, i) => star(i)); gx.web(0, P, [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 0], [0, 3], [2, 5]], 1, 0.09 + 0.05 * u, 1.6 + u, ease(c01(u * 2.2)));
    
    film(ctx, m, 'back', at(-11, 2.2, 3.5 * sd), at(-3, 3.6), 54);
  } else {                                        // every star goes off at once
    const u = seg(t, T2, TE); put(a, -6.5); a.yaw = m.yaw + Math.PI; a.override = blend(fistSky(1), REST, ease(seg(u, 0.4, 1)));
    if (once('boom')) {
      const P = DIRS.map((_, i) => star(i)); for (const p of P) { gx.boom(p, 1.5, 0.5, 1); gx.flare(p, 4, GW, 0.4); W.wave(p, UP, 0.5, 4, 0.3, GPINK, { thick: 0.12 }); }
      gx.cloud(P0, 4, 0.8, 1, 3); hit(16, true); ctx.flash(0.5); ctx.shake(1.6); ctx.hitstop(0.1); ctx.say('slam', 1, 0.8); mfx.shock(at(0), 30, 0.5, GP);
      fling(a, T, V(f.x, 0, f.z), 30, 22, 2.4, ctx);
    }
    if (u < 0.6) film(ctx, m, 'boom', at(-16, 4, 9 * sd), at(-1, 3.5), 62); else { if (once('hud')) ctx.hud(true); ctx.cine(null); }
  }
  if (t < TE) return false; a.f.root.visible = true; finish(a, m); return true;
}

export const GALAXY_STEP = { galaxy: stepGalaxy, reap: stepReap, planet: stepPlanet, hole: stepHole, bang: stepBang, const: stepConst };
