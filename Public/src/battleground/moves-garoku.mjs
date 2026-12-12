// Monster Garoku's four moves, his awakening, and the four stronger ones he has while awakened.
// Works like moves.mjs: each step function returns true when the move is over. His finishers are in moves-garoku-finish.mjs.
// The first four keep the player's own camera. The awakened ones get film shots.
import { c01, ease, out, lerp, seg, V, TAU, fling, floor, splash, finish, look, rocked, limp } from './move-util.mjs?v=3';
import { kit, blow, quake, rush, film, open, nose, shade, whiff, blend, keys, REST, snap, pull, rnd, RED, LIT, PINK, WHITE, STAR, UP, hunch, tackle, sink, tuck, plunge, kneeUp, carry, fistSky, load, punch, swipe, heel, round, cast, haul, fours, curl, loom, wide, palm, fold, flat, pinned } from './garoku-kit.mjs?v=1';

// charges = how many times in a row he can use it before it has to recharge
export const GAROKU_MOVES = [
  { kind: 'skull', name: 'Skull Dive', cd: 11, miss: 3, range: 13, floor: true, charges: 3 },
  { kind: 'grave', name: 'Grave Toss', cd: 12, miss: 3, range: 9 },
  { kind: 'heel', name: 'Heel Drop', cd: 14, miss: 3, range: 9 },
  { kind: 'lash', name: 'Blood Lash', cd: 13, miss: 4, range: 36, floor: 2 },
];
export const GAROKU_AWAKE = [
  { kind: 'mark', name: 'Death Mark', cd: 12, miss: 3, range: 20 },
  { kind: 'palm', name: 'Red Palm', cd: 13, miss: 13, range: 60, free: true, full: true },
  { kind: 'barrage', name: 'Thousand Claws', cd: 16, miss: 3, range: 16 },
  { kind: 'eater', name: 'Sky Eater', cd: 24, miss: 4, range: 22 },
];

const K = (m, a, ctx) => m.K && m.K.ctx === ctx ? m.K.k : (m.K = { ctx, k: kit(m, a, ctx) }).k;
const eye = (m, p, dist = 18, ctx) => ctx.cine(look(p, p.y, m.camYaw || 0, 0.1, dist));      // keeps your own view on the middle of it
const mid = (a, T) => V((a.pos.x + T.pos.x) / 2, 0, (a.pos.z + T.pos.z) / 2);

// ---------- 1: Skull Dive ----------
// Grabs them by the head, puts them in the floor, springs off backwards and comes down on top like a comet
function stepSkull(m, a, dt, ctx, once) {
  if (!m.T) return whiff(m, a, ctx, once); const { T, f, g, d0, at, put, tick, chest } = K(m, a, ctx), { fx, mfx, awk, brt, ink } = ctx, t = m.t, A = a.pos, W = mfx.spin, T1 = 0.13, T2 = 0.32, T3 = 0.64, T4 = 0.82, T5 = 1.12, TE = 1.38, TOP = 13;
  if (t < T1) { const u = out(seg(t, 0, T1)); put(a, lerp(-d0, -2.1, u)); a.override = tackle(u); if (m.low) { T.lie = 1; T.override = flat; } else T.override = rocked(0); if (once('go')) { ctx.say('dash', 0.8, 1.1); ctx.trail(a, 'armR', 1.8); fx.big.dust(A, 4, 1.2, 8, 2.4); } return false; }
  if (t < T2) {                                // hand on the face, head into the floor
    const u = seg(t, T1, T2), k = pull(c01(u * 1.15)); put(a, lerp(-2.1, -1.3, u)); a.override = blend(tackle(1), sink(1), ease(u)); put(T, 0.8 * u, 1.6 * Math.sin(Math.PI * u)); T.lie = m.low ? 1 : k; T.override = flat;
    if (u > 0.86 && once('grab')) { ctx.hit(T, 3, false, a); const p = at(0.6, 0.7); blow(ctx, p, UP, 1.5, { rate: 0.8 }); mfx.slash(at(0, 1.2), m.yaw, 6, 0.15, 0.26, RED); fx.ring(p, 8, 0.32, WHITE); fx.cracks(p, 1); fx.debris(p, 8, 0.8); fx.big.dust(p, 7, 1.6, 10, 2.8); }
    return false;
  }
  T.lie = 1; T.override = flat;
  if (t < T3) {                                // back flip up into the air
    const u = seg(t, T2, T3), k = out(u); put(a, lerp(-1.3, -5.6, k), TOP * k); a.spinX = -TAU * ease(u); a.override = blend(tuck, hunch(0.4), ease(seg(u, 0.7, 1))); put(T, 0.8, 0.7 * Math.sin(Math.PI * c01(u * 1.6)));
    if (once('hop')) { ctx.say('jump', 0.9, 0.9); const p = at(-1.2, 0.8); W.wave(p, UP, 1, 8, 0.36, WHITE, { thick: 0.26 }); W.wave(p, UP, 0.6, 5, 0.4, RED, { wait: 0.04 }); brt.spark(p, 4, 0.2, STAR); ink.scraps(p, 8, 15, 0.8, UP); fx.big.dust(p, 5, 1.2, 8, 2.4); }
    if (tick('sh', 0.06)) shade(ctx, a, 0.22); return false;
  }
  if (t < T4) {                                // and down, head first, all red
    const u = seg(t, T3, T4), k = u * u * 0.6 + u * 0.4, dir = V(f.x * 5.4, -TOP, f.z * 5.4).normalize(); put(a, lerp(-5.6, -0.2, k), lerp(TOP, 0.6, k)); put(T, 0.8); a.spinX = nose(5.4, -TOP); a.override = plunge(0.25 * Math.sin(t * 50));
    const p = V(A.x, A.y + 2.4, A.z); brt.comet(p, dir, 2.1, 0.9, 1, -1); if (tick('st', 0.025)) rush(ctx, p, dir, 2, 11, 2.2); if (once('dive')) { ctx.say('dash', 1, 0.75); W.wave(p, dir, 1, 7, 0.3, WHITE); } return false;
  }
  if (once('crash')) { ctx.trailEnd(); quake(ctx, at(0.8), 0.9); ctx.hit(T, 6, true, a); const p = T.pos.clone(); if (!T.ko) floor(a, T, ctx); else fling(a, T, f, 8, 22, 2.2, ctx); splash(a, p, 8, 4, T, ctx); a.spinX = Math.PI; }
  if (t < T5) { const u = seg(t, T4, T5); put(a, lerp(-0.4, -5.4, ease(u)), 5.5 * Math.sin(Math.PI * u)); a.spinX = lerp(nose(5.4, -TOP), 0, ease(u)); a.override = blend(tuck, sink(0.9), ease(seg(u, 0.65, 1))); return false; }
  if (once('land')) { fx.big.dust(A, 5, 1.2, 6, 2.2); ctx.say('land', 0.6, 1); }
  put(a, -5.4); a.spinX = 0; a.override = blend(sink(0.9), REST, ease(seg(t, T5 + 0.05, TE))); if (t < TE) return false; finish(a, m); return true;
}

// ---------- 2: Grave Toss ----------
// Hits them, takes an arm and swings them round himself along the floor, hoists them flat over his head, holds them there, and slams them down in front of him
function stepGrave(m, a, dt, ctx, once) {
  if (!m.T) return whiff(m, a, ctx, once); const { T, f, g, d0, at, put, tick, chest } = K(m, a, ctx), { fx, mfx, awk, brt, ink, H } = ctx, t = m.t, A = a.pos, W = mfx.spin, T1 = 0.14, TW = 0.98, TL = 1.22, TH = 1.86, TS = 2.02, TE = 2.45, UPY = H * 0.5 + 1.4, R = 3.6;
  eye(m, A, 15, ctx);
  if (t < T1) {                                // straight in, one hit
    const u = out(seg(t, 0, T1)); put(a, lerp(-d0, -2.2, u)); a.override = blend(tackle(u), punch(1), seg(t, T1 * 0.6, T1)); T.override = rocked(0); if (once('go')) ctx.say('dash', 0.6, 1.2); return false;
  }
  if (once('hit')) { const p = chest(T, 2.8); ctx.hit(T, 5, false, a); blow(ctx, p, f, 1.8); awk.dome(p, 7, 0.32, WHITE); W.wave(p, f, 1, 6, 0.3, WHITE, { thick: 0.3 }); ctx.say('heavy', 0.7, 1.15); }
  const swing = (k, j = 0) => (P) => { P.bob = -0.85; P.torso.x = 0.32; P.torso.y = -0.55 + j; P.head.x = -0.2; P.head.y = 0.45; P.armR.x = -1.5; P.armR.z = -0.35; P.armR.pz = 0.4; P.armR.b = 0.08; P.armL.x = -1.2; P.armL.z = 0.25; P.armL.pz = 0.3; P.armL.b = 0.2; P.legL.x = -0.75 * k; P.legL.b = 0.85; P.legR.x = 0.8 * k; P.legR.b = 0.35; P.legL.z = 0.25; P.legR.z = -0.25; };
  if (t < TW) {                                // round and round along the floor, faster every turn
    const u = seg(t, T1, TW), w = TAU * (0.55 * u + 1.25 * u * u), q = m.yaw + w; a.yaw = q; put(a, -2.2 * (1 - out(c01(u * 4)))); a.override = swing(1, 0.1 * Math.sin(t * 30));
    const r = lerp(2.4, R, out(c01(u * 3))), yy = 1.1 + 0.6 * u + 0.25 * Math.sin(t * 22); T.pos.set(A.x + Math.sin(q) * r, g + yy, A.z + Math.cos(q) * r); T.yaw = q + Math.PI; T.spinX = -Math.PI / 2 * 0.9; T.spinZ = 0; T.override = flat; T.lie = 0;
    ink.pool(A, 3 + 3 * u, 0.1); if (tick('sw', 0.09 - 0.04 * u)) { const c = V(A.x, g + 0.4, A.z); W.wave(c, UP, R, R + 2, 0.26, m._sw % 2 ? RED : WHITE, { thick: 0.08 }); fx.big.dust(T.pos.clone().setY(g), 3, 1.4, 10, 2.6); ctx.say('swing', 0.35 + 0.4 * u, 0.8 + 0.6 * u); }
    if (tick('sc', 0.05)) ink.scraps(T.pos, 2, 9 + 10 * u, 0.6, UP); if (tick('wh', 0.3)) fx.big.whirl(A, 7, 0.4, 0xff2a36); ctx.shake(0.06 + 0.18 * u); return false;
  }
  if (t < TL) {                                // up over his head
    const u = seg(t, TW, TL), k = ease(u); if (once('lift')) { a.yaw = m.yaw; ctx.say('swingBig', 0.8, 0.8); fx.ring(A, 9, 0.35, RED); fx.cracks(A, 0.7); } a.yaw = m.yaw; put(a, 0); a.override = blend(swing(1), carry(1), k);
    const r = lerp(R, 0, k); T.pos.set(A.x - Math.sin(m.yaw) * r, g + lerp(1.7, UPY, k) + 2.2 * Math.sin(Math.PI * u), A.z - Math.cos(m.yaw) * r); T.yaw = m.yaw + Math.PI / 2 * k; T.spinX = -Math.PI / 2; T.override = flat; return false;
  }
  if (t < TH) {                                // held up there, flat, like a trophy
    const u = seg(t, TL, TH); put(a, 0); a.override = carry(1.05, 0.04 * Math.sin(t * 40) * u); T.pos.set(A.x, g + UPY + 0.1 * Math.sin(t * 9), A.z); T.yaw = m.yaw + Math.PI / 2; T.spinX = -Math.PI / 2; T.override = flat;
    if (once('hold')) { ctx.say('charge', 0.8, 0.8); W.wave(V(A.x, g + UPY + H / 2, A.z), UP, 1.5, 8, 0.36, WHITE); fx.big.dust(A, 6, 1.6, 9, 2.6); } ink.pool(A, 4 + 2 * u, 0.1); if (tick('ha', 0.2)) brt.halo(V(A.x, g + 0.4, A.z), 3, 6, 0.36, { tone: -1, thick: 0.4 }); if (tick('sc', 0.08)) ink.scraps(V(A.x, g + 0.5, A.z), 2, 10, 0.6, UP, -0.2); ctx.shake(0.05 + 0.2 * u); return false;
  }
  const slamP = (k) => (P) => { carry(1 - k)(P); P.bob = -0.35 - 0.75 * k; P.torso.x = lerp(-0.12, 0.95, k); P.head.x = lerp(-0.3, 0.3, k); P.armL.x = P.armR.x = lerp(-3, -0.9, k); P.armL.z = 0.22 * (1 - k) + 0.1; P.armR.z = -0.22 * (1 - k) - 0.1; P.legL.x = lerp(-0.4, -1, k); P.legL.b = lerp(0.35, 1.2, k); P.legR.x = lerp(0.35, 0.9, k); };
  if (t < TS) {                                // and down in front of him
    const u = seg(t, TH, TS), k = u * u; put(a, 0); a.override = slamP(pull(u)); put(T, lerp(0, 3, k), lerp(UPY, 0.3, k) + 1.2 * Math.sin(Math.PI * u)); T.yaw = m.yaw + Math.PI / 2 * (1 - u); T.spinX = -Math.PI / 2; T.override = flat; if (once('down')) { ctx.say('swingBig', 1, 0.7); ctx.trail(a, 'armR', 2); ctx.trail2(a, 'armL', 2); } if (tick('ln', 0.02)) rush(ctx, chest(T), V(f.x * 0.4, -1, f.z * 0.4).normalize(), 2, 10, 2.4); return false;
  }
  if (once('slam')) {
    ctx.trailEnd(); const p = at(3), c = at(3, 1.6); T.spinX = 0; quake(ctx, p, 1.1, { flash: 0.12 }); blow(ctx, c, UP, 3, { rate: 0.75 }); awk.billow(p, 8, 3, 14, 4, 1, 2, 4); fx.big.dust(p, 12, 3.2, 16, 4); fx.debris(p, 16, 1.1); mfx.blast(p, 14, PINK);
    ctx.hit(T, 14, true, a); if (!T.ko) floor(a, T, ctx); else fling(a, T, f, 10, 24, 2.2, ctx); splash(a, p, 6, 4, T, ctx); ctx.shake(0.9); ctx.say('slam', 1, 0.85);
  }
  put(a, 0); a.override = blend(slamP(1), REST, ease(seg(t, TS + 0.15, TE))); if (t < TE) return false; finish(a, m); return true;
}

// ---------- 3: Heel Drop ----------
// The floor kicks them both up, three spinning kicks on the way, then his heel takes them all the way back down
function stepHeel(m, a, dt, ctx, once) {
  if (!m.T) return whiff(m, a, ctx, once); const { T, f, g, d0, at, put, tick, chest } = K(m, a, ctx), { fx, mfx, awk, brt, ink } = ctx, t = m.t, A = a.pos, W = mfx.spin, T1 = 0.17, KT = [0.4, 0.6, 0.8], T2 = 1.06, T3 = 1.26, T4 = 1.56, TE = 1.82, TOP = 17;
  eye(m, mid(a, T), 18 + 5 * Math.sin(Math.PI * seg(t, 0.1, T4)), ctx);
  if (t < T1) { const u = seg(t, 0, T1); put(a, lerp(-d0, -2.2, out(u))); a.override = sink(ease(u)); T.override = rocked(0); ink.pool(at(-1), 6 * u, 0.1); if (once('go')) ctx.say('dash', 0.6, 1.1); return false; }
  const u = seg(t, T1, T2), y = TOP * out(c01(u * 1.1));
  if (t < T2) {
    if (once('jump')) { const p = at(-1); ctx.hit(T, 3, false, a); ctx.say('rise', 1, 0.9); blow(ctx, chest(T, 2.4), UP, 1.6); mfx.blast(p, 12, PINK); fx.ring(p, 12, 0.4, RED); W.wave(V(p.x, g + 0.6, p.z), UP, 1, 10, 0.4, WHITE); ink.spears(p, 6, 0.32); fx.cracks(p, 1.1); fx.debris(p, 10, 0.9); fx.big.dust(p, 8, 2, 11, 3); ctx.trail(a, 'legR', 2.2); }
    const n = t < KT[0] ? -1 : t < KT[1] ? 0 : t < KT[2] ? 1 : 2, q = n % 2 ? -1 : 1, fl = seg(t, KT[2] + 0.08, T2); put(T, lerp(0, 2.4, u), y); T.override = limp; T.spinX = -0.35 - 0.25 * (n + 1);
    if (n >= 0 && n !== m.n) { m.n = n; const p = chest(T, 2.6); ctx.hit(T, 3, false, a); blow(ctx, p, V(f.x, 0.5, f.z).normalize(), 1.5 + 0.3 * n, { rate: 0.95 + 0.1 * n }); mfx.slash(V(A.x, A.y + 2.8, A.z), m.yaw, 5.6, 0.4 * q, 0.24, n % 2 ? WHITE : RED); }
    const k0 = n < 0 ? T1 + 0.05 : KT[n], k1 = n < 2 ? KT[n + 1] : 9, w = seg(t, k0, Math.min(k1, k0 + 0.2));
    if (fl <= 0) { put(a, lerp(-2.2, -0.3, u), Math.max(0, y - 0.8)); a.yaw = m.yaw + TAU * ease(w) * -q; a.override = round(-q, n >= 2 ? 1 - w : ease(seg(w, 0.5, 1))); a.spinX = 0; }
    else { a.yaw = m.yaw; put(a, lerp(-0.3, 0.5, fl), y - 0.8 + 4.6 * ease(fl)); a.spinX = TAU * ease(c01(fl * 1.25)); a.override = blend(tuck, heel(1, 0), ease(seg(fl, 0.45, 0.9))); if (once('over')) ctx.say('swingBig', 0.8, 0.8); }
    if (tick('sh', 0.07)) shade(ctx, a, 0.2, RED, 0.6); return false;
  }
  a.yaw = m.yaw; a.spinX = 0;
  if (t < T3) {                                // heel on the back of the neck, all the way to the floor
    const v = seg(t, T2, T3), k = v * v * 0.5 + v * 0.5, yy = lerp(TOP, 0, k), d = V(f.x * 0.3, -1, f.z * 0.3).normalize(); if (once('heel')) { const p = chest(T, 3.6); ctx.hit(T, 4, false, a); blow(ctx, p, d, 2.5); brt.spark(p, 6, 0.22, STAR); mfx.slash(V(A.x, A.y + 1, A.z), m.yaw, 8, 1.5, 0.3, RED); ctx.say('dash', 0.9, 0.7); }
    put(T, lerp(2.4, 5, k), yy); T.spinX = lerp(-0.9, -Math.PI / 2, v); T.override = fold; put(a, lerp(0.5, 4, k), yy + lerp(4, 2.2, k)); a.override = blend(heel(1, 0), heel(1, 1), snap(c01(v * 2.5))); if (tick('ln', 0.02)) rush(ctx, chest(T, 2), d, 3, 15, 3.2); return false;
  }
  if (once('crash')) { ctx.trailEnd(); const p = at(5); quake(ctx, p, 1.1); ctx.hit(T, 8, true, a); T.spinX = 0; fling(a, T, f, 14, 24, 2, ctx); splash(a, p, 10, 6, T, ctx); }
  if (t < T4) { const v = seg(t, T3, T4); put(a, lerp(4, -1.5, ease(v)), lerp(2, 0, v) + 5 * Math.sin(Math.PI * v)); a.spinX = -TAU * ease(v); a.override = blend(tuck, sink(0.9), ease(seg(v, 0.7, 1))); return false; }
  if (once('land')) { fx.big.dust(A, 5, 1.2, 6, 2.2); ctx.say('land', 0.6, 0.95); } put(a, -1.5); a.override = blend(sink(0.9), REST, ease(seg(t, T4 + 0.04, TE))); if (t < TE) return false; finish(a, m); return true;
}

// ---------- 4: Blood Lash ----------
// A black cloth shoots out and catches them, drags them onto his knee, lets them fly, catches them again and swings them over into the floor behind him
function stepLash(m, a, dt, ctx, once) {
  if (!m.T) {                                  // nothing there to catch: the cloth cracks in the air
    const t = m.t, k = out(seg(t, 0.05, 0.2)) * (1 - ease(seg(t, 0.26, 0.5))), h = a.f.hand.R.getWorldPosition(V()); a.override = blend(cast(c01(t / 0.16)), REST, ease(seg(t, 0.35, 0.55))); if (k > 0.03) ctx.ink.ribbon(0, h, V(a.pos.x + m.f.x * (2 + 24 * k), a.pos.y + 3, a.pos.z + m.f.z * (2 + 24 * k)), 0.5, 1.6); if (once('go')) ctx.say('swingBig', 0.8, 1.3); if (t > 0.2 && once('snap')) { const p = V(a.pos.x + m.f.x * 26, a.pos.y + 3, a.pos.z + m.f.z * 26); ctx.brt.spark(p, 2.6, 0.18, STAR); ctx.say('hit', 0.6, 1.4); } if (t < 0.55) return false; finish(a, m); return true;
  }
  const { T, f, g, d0, at, put, tick, chest } = K(m, a, ctx), { fx, mfx, awk, brt, ink } = ctx, t = m.t, A = a.pos, W = mfx.spin, B = -d0, T1 = 0.14, T2 = 0.26, T3 = 0.36, T4 = 0.56, T5 = 0.64, T6 = 0.92, T7 = 1.02, T8 = 1.34, TE = 1.72, h = a.f.hand.R.getWorldPosition(V());
  eye(m, mid(a, T), 19, ctx); put(a, B);
  if (m.ay === undefined) { m.ay = m.low ? 0 : Math.max(0, T.pos.y - g); m.air = m.ay > 1; if (T.vel) T.vel.set(0, 0, 0); m.ap = T.pos.clone(); }      // knocked flying: caught where they are, in the air
  if (m.air && t < T3) { T.pos.copy(m.ap); T.pos.y += 0.3 * Math.sin(t * 9); T.override = limp; T.spinX = -0.4; }
  if (t < T3) {
    const k = out(seg(t, T1, T2)), q = m.low ? at(0, 0.7) : chest(T); a.override = cast(ease(seg(t, 0, T2))); if (m.low) { T.lie = 1; T.override = flat; } if (once('go')) ctx.say('swingBig', 0.9, 1.2); if (t > T1) ink.ribbon(0, h, h.clone().lerp(q, k), 0.55, 1.5 * (1 - 0.6 * k));
    if (t > T2) { if (!m.low) T.override = rocked(1); if (once('catch')) { ctx.hit(T, 2, false, a); blow(ctx, q, f, 1.2); W.wave(q, f, 3, 0.8, 0.22, RED); } } return false;
  }
  if (t < T4) {                                // and in they come
    const u = seg(t, T3, T4), k = pull(u) * 0.7 + u * 0.3; put(T, lerp(0, B + 2.9, k), (m.low ? 3.6 : 2.4) * Math.sin(Math.PI * u) + m.ay * (1 - out(u))); T.override = fold; if (m.low) { T.lie = 1 - out(c01(u * 2)); if (once('up')) { const p = at(0); fx.big.dust(p, 8, 2, 10, 3); fx.debris(p, 10, 0.8); fx.cracks(p, 0.8); ink.scraps(V(p.x, p.y + 0.6, p.z), 8, 14, 0.7, UP); ctx.say('rise', 0.8, 1); } } T.spinX = 0.5 * u; a.override = haul(out(u)); ink.ribbon(0, h, chest(T), 0.55, 0.5); if (once('pull')) ctx.say('dash', 0.9, 1.2); if (tick('ln', 0.03)) rush(ctx, chest(T), f.clone().negate(), 2, 10, 1.8); return false;
  }
  if (t < T6) {
    const u = seg(t, T5, T6), r = lerp(2.9, 13, out(u)); if (t < T5) { a.override = blend(haul(1), kneeUp(1), out(seg(t, T4, T4 + 0.05))); put(T, B + 2.6, 0.6); T.spinX = 0; }
    else { if (once('boot')) { ctx.trail(a, 'legR', 2); mfx.slash(V(A.x, g + 3, A.z), m.yaw, 5.5, 0.5, 0.24, WHITE); ctx.say('swing', 0.8, 0.9); W.wave(chest(T), f, 1, 6, 0.3, WHITE); } put(T, B + r, 0.6 + 7.4 * out(u)); T.override = limp; T.spinX = -1.5 * u; a.yaw = m.yaw + TAU * ease(c01(u * 1.3)); a.override = blend(round(1, 1), cast(1), ease(seg(u, 0.45, 0.95))); if (u > 0.55) ink.ribbon(0, h, h.clone().lerp(chest(T), out(seg(u, 0.55, 0.95))), 0.55, 1.2 * (1 - u)); }
    if (once('knee')) { ctx.hit(T, 6, false, a); blow(ctx, chest(T), UP, 2); brt.spark(chest(T), 5, 0.22, STAR); } return false;
  }
  a.yaw = m.yaw; const over = (u) => { const w = lerp(0.6, Math.PI, u), r = lerp(15, 10, u); return [B + Math.cos(w) * r * 0.9, Math.max(0, Math.sin(w) * r)]; };
  if (t < T8) {                                // over his shoulder, as hard as he can
    const u = seg(t, T7, T8), k = pull(u) * 0.75 + u * 0.25, [b, y] = over(k), s = over(0); ctx.trailEnd(); if (t < T7) { const e = ease(seg(t, T6, T7)); put(T, lerp(B + 13, s[0], e), lerp(8, s[1], e)); if (once('again')) { blow(ctx, chest(T), f, 1.3, { rate: 1.2 }); ctx.say('charge', 0.4, 1.6); } } else put(T, b, y);
    T.override = flat; T.spinX = -1.5 - 2.2 * k; a.yaw = m.yaw + Math.PI * ease(seg(u, 0.35, 1)); a.override = blend(cast(1), haul(1), ease(c01(u * 1.2))); ink.ribbon(0, h, chest(T, 2.6), 0.6, 0.6); if (once('swing')) ctx.say('swingBig', 1, 0.7); if (u > 0.25 && tick('ln', 0.025)) awk.streak(chest(T), V(-f.x * Math.sin(k * 2.6), -Math.sin(k * 2.6 - 1.2), -f.z * Math.sin(k * 2.6)), 9, 0.6, 0.24, m._ln % 2 ? RED : WHITE); return false;
  }
  if (once('crash')) { const p = at(B - 9); p.copy(T.pos); quake(ctx, p, 1); brt.ball(V(p.x, ctx.ground(p.x, p.z) + 1.5, p.z), 4, 0.4, -1, 1); T.spinX = 0; ctx.hit(T, 10, true, a); fling(a, T, f.clone().negate(), 16, 20, 2, ctx); splash(a, p, 9, 5, T, ctx); m.yaw += Math.PI; a.yaw = m.yaw; }
  a.yaw = m.yaw; a.override = blend(haul(1), blend(sink(0.6), REST, ease(seg(t, T8 + 0.12, TE))), ease(seg(t, T8, T8 + 0.14))); if (t < TE) return false; finish(a, m); return true;
}

// ================= awakened =================
// nothing but black, and them in it. A spot far above the floor so nothing else is in the picture
const VOID = 150, voidAt = (k, b = 0, y = 0, q = 0) => k.at(b, VOID + y, q);

// ---------- awakened 1: Death Mark ----------
// Walks them backwards with both claws, a spin, his shoulder. Everything goes black, his face burns on their chest, and he comes down the tunnel for it
function stepMark(m, a, dt, ctx, once) {
  if (!m.T) return whiff(m, a, ctx, once); const k0 = K(m, a, ctx), { T, f, s, g, d0, at, put, tick, chest } = k0, { fx, mfx, awk, brt, ink } = ctx, t = m.t, A = a.pos, W = mfx.spin, sd = m.side, T0 = 0.14, N = 7, IV = 0.105, TS = T0 + N * IV, TB = TS + 0.24, TV = TB + 0.4, TU = TV + 0.8, TP = TU + 0.62, TX = TP + 0.09, TE = TX + 1.5, L = 9, FAR = 34;
  if (once('in')) { ctx.hud(false); ctx.say('dash', 1, 0.9); ctx.trail(a, 'armR', 2.4); ctx.trail2(a, 'armL', 2.4); }
  if (t < TB) {
    const b = L * seg(t, T0, TS), n = Math.floor((t - T0) / IV), u = ((t - T0) / IV) % 1, q = n % 2 ? -1 : 1; put(T, b); T.override = rocked(n + 1, 1.2);
    if (t < T0) { const w = out(t / T0); put(a, lerp(-d0, -2.6, w)); a.override = hunch(1); if (tick('sh', 0.04)) shade(ctx, a); }
    else if (t < TS) { put(a, b - 2.7); a.override = swipe(q, out(c01(u * 1.4)), n % 3 === 1 ? 0.5 : -0.2); if (n !== m.n) { m.n = n; ctx.hit(T, 2, false, a); const p = chest(T).addScaledVector(f, -0.6); blow(ctx, p, f, 1.5, { rate: 0.9 + n * 0.05, stop: 0 }); awk.claws(p, 0.7 * q, 9, 0.6, 0.22, 3, 1, n % 2 ? WHITE : RED); } }
    else { const w = seg(t, TS, TB); put(a, L - 2.7 + 0.6 * w); a.yaw = m.yaw + TAU * ease(w) * sd; a.override = blend(hunch(1.3), tackle(0.7), ease(w)); if (once('spin')) { ctx.say('swingBig', 1, 0.8); W.wave(V(A.x, g + 2, A.z), UP, 1, 8, 0.35, RED); W.wave(V(A.x, g + 3, A.z), UP, 1, 6, 0.35, WHITE, { wait: 0.04 }); } }
    film(ctx, m, 'walk', at(b - 1 + 4 * sd * 0, 4.2, 12 * sd), at(b - 1, 2.9), 60, 0, 0.04 * sd); return false;
  }
  if (t < TV) {                                // shoulder
    if (once('ram')) { ctx.trailEnd(); ctx.hit(T, 5, true, a); const p = chest(T); blow(ctx, p, f, 3.4); mfx.blast(at(L - 1), 20, PINK); mfx.shock(at(L), 30, 0.5, RED); fx.cracks(A, 1.5); fx.debris(A, 16, 1.2); awk.billow(at(L - 1), 8, 3, 15, 4, 0.8, 2, 4); for (let i = 0; i < 4; i++) W.wave(at(L + i * 6, 3), f, 2, 8 + 2 * i, 0.42, i % 2 ? RED : WHITE, { wait: i * 0.04 }); ctx.flash(0.35); ctx.slowmo(0.25, 0.5); }
    const u = seg(t, TB, TV), b = lerp(L, FAR, out(u)); put(T, b, 4 * Math.sin(Math.PI * u)); T.override = fold; T.spinX = -1.1 * u; a.yaw = m.yaw; put(a, L - 1.6); a.override = tackle(0.9); if (tick('ln', 0.03)) { rush(ctx, chest(T), f, 3, 14, 3); fx.big.dust(at(b, 0), 2, 1, 8, 2.8); }
    film(ctx, m, 'walk', at(L - 1 + 5 * u, 4.2, 12 * sd), at(lerp(L - 1, b - 6, 0.6 * ease(u)), 3), lerp(60, 72, u), 0, 0.04 * sd); return false;
  }
  if (t < TU) {                                // black. His face burning on their chest
    if (once('dark')) { ctx.say('charge', 1, 0.55); ctx.flash(0.2); } const u = seg(t, TV, TU), p = voidAt(k0, 0), j = 0.05 * Math.sin(t * 60); T.pos.copy(p); T.spinX = -0.15 + 0.04 * Math.sin(t * 5); T.yaw = m.yaw + Math.PI; T.override = limp; A.copy(voidAt(k0, -40)); a.override = load(1);
    ctx.back(3, p, 90); const c = voidAt(k0, -1.3, 2.9), al = c01(u * 5), z = lerp(5.4, 2.5, snap(c01(u * 2.6))) * (1 + 0.04 * Math.sin(t * 44)); ink.face(c, z, al); if (u > 0.06 && once('burn')) { ctx.hit(T, 3, false, a); blow(ctx, c, f, 1.6); ctx.say('heavy', 1, 0.6); W.wave(c, f, 1, 9, 0.5, RED); W.wave(c, f, 5, 1, 0.4, WHITE, { wait: 0.1 }); }
    if (tick('em', 0.05)) ink.scraps(c, 2, 8, 0.6, UP, -0.4); film(ctx, m, 'mark', voidAt(k0, -11 + 1.6 * u, 3.2 + j, 1.6 * sd), voidAt(k0, 0, 2.8), lerp(58, 50, u), 0, 0.08 * sd * (1 - u)); return false;
  }
  if (t < TP) {                                // down the tunnel, fist right back
    const u = seg(t, TU, TP), b = lerp(-46, -7, u * u * 0.6 + u * 0.4), p = voidAt(k0, b); A.copy(p); a.yaw = m.yaw; a.spinX = 0.75; a.override = (P) => { load(1, 0.03 * Math.sin(t * 90))(P); P.bob = 0; P.head.x = -0.8; P.legL.x = 0.2; P.legR.x = 0.5; }; T.pos.copy(voidAt(k0, 0)); if (once('come')) { ctx.say('dash', 1, 0.55); ctx.say('roar', 0.9, 0.8); fx.glow(a.f.hand.R, 0.7, 5); }
    ctx.back(5, p, 110); brt.tunnel(voidAt(k0, -70, 3), voidAt(k0, 40, 3), 9, 1, -1, 0.4, 2.4); if (tick('ln', 0.025)) { const w = rnd(0, TAU), q = p.clone().add(V(s.x * Math.cos(w) * 6, 3 + Math.sin(w) * 6, s.z * Math.cos(w) * 6)); awk.streak(q.addScaledVector(f, rnd(0, 16)), f, 18, 0.4, 0.2, m._ln % 2 ? WHITE : RED); } if (tick('sh', 0.06)) shade(ctx, a, 0.24);
    film(ctx, m, 'tun', voidAt(k0, b + 8.5, 3.6, 1.5 * sd), voidAt(k0, b, 3.2), lerp(70, 92, u), 0, lerp(-0.15, 0.2, u) * sd); ctx.shake(0.25); return false;
  }
  if (t < TX) { ctx.back(3, voidAt(k0, 0), 90); brt.spark(voidAt(k0, 0, 2.8), 16, 0.1, STAR); ctx.grade(3, 1, 60, { snap: true }); film(ctx, m, 'hit', voidAt(k0, -4, 2.8, 15 * sd), voidAt(k0, -1, 2.8), 60); a.override = punch(1); a.spinX = 0; A.copy(voidAt(k0, -3)); return false; }
  if (once('boom')) {                          // and it goes off
    ctx.grade(0, 0, 60, { snap: true }); put(T, FAR); put(a, FAR - 3.2); a.yaw = m.yaw; a.spinX = 0; T.spinX = 0; const p = at(FAR + 1, 2.8); p.y = T.pos.y + 2.8; quake(ctx, at(FAR + 2), 1.9, { flash: 0.7 }); blow(ctx, p, f, 4.5); brt.ball(p.clone().addScaledVector(f, 4), 11, 0.75, -1, 1); brt.ball(p, 7, 0.5, -1, 0.8); brt.halo(p, 3, 20, 0.6, { tone: -1, dir: f }); mfx.blast(at(FAR), 34, PINK); awk.star(p, 18, 0.35, RED); for (let i = 0; i < 5; i++) W.wave(p.clone().addScaledVector(f, i * 6), f, 2, 11 + i * 3, 0.5, i % 2 ? RED : WHITE, { wait: i * 0.04 }); awk.billow(at(FAR + 3), 12, 5, 24, 6, 1.3, 6, 6);
    ctx.hit(T, 20, true, a); fling(a, T, f, 88, 16, 2.8, ctx); splash(a, at(FAR + 4), 17, 12, T, ctx); ctx.shake(2.2); ctx.impact(); ctx.slowmo(0.5, 0.35); ctx.say('slam', 1, 0.6);
  }
  const r = 1 - ease(seg(t, TX + 0.9, TE)); put(a, FAR - 3.2 + 1.4 * snap(seg(t, TX, TX + 0.12))); a.override = blend(REST, punch(1), r); if (t > TE - 0.6 && once('back')) ctx.hud(true);
  if (t < TE - 0.45) film(ctx, m, 'boom', at(FAR - 10 - 2 * seg(t, TX, TE), 5, 11 * sd), at(FAR + 3, 4), lerp(74, 64, out(seg(t, TX, TX + 0.8))), 0, -0.05 * sd); else ctx.cine(null); if (t < TE) return false; finish(a, m); return true;
}

// ---------- awakened 2: Red Palm ----------
// Sinks down while the floor boils red round him, then both hands: a red blast across the whole square
function stepPalm(m, a, dt, ctx, once) {
  const { fx, mfx, awk, brt, ink, H } = ctx, t = m.t, A = a.pos, f = m.f, W = mfx.spin, sd = m.side, T1 = 0.8, T2 = 0.92, T3 = 1.75, TE = 2.2, LEN = 74, g = m.g, s = V(f.z, 0, -f.x), at = (b, y = 0, q = 0) => V(m.a0.x + f.x * b + s.x * q, g + y, m.a0.z + f.z * b + s.z * q), tick = (n, iv) => { const k = Math.floor(t / iv); if (k === m['_' + n]) return false; m['_' + n] = k; return true; };
  if (once('in')) { ctx.hud(false); ctx.say('charge', 1, 0.7); m.got = []; }
  if (t < T1) {
    const u = seg(t, 0, T1), k = ease(c01(u * 1.6)), j = 0.03 * Math.sin(t * 85) * u; a.override = blend(sink(k), load(k, j), ease(seg(u, 0.35, 0.9))); ink.pool(A, 5 + 11 * k, 0.1); ctx.shake(0.12 + 0.3 * u);
    // thin cloths whipping round him
    for (let i = 0; i < 2; i++) { const w = t * (9 + i * 3) + i * 3, r = 5.5 - 2 * u; ink.ribbon(i, V(A.x + Math.cos(w) * r, g + 0.6 + i, A.z + Math.sin(w) * r), V(A.x + Math.cos(w + 2.4) * r * 0.7, g + 5.5 + i, A.z + Math.sin(w + 2.4) * r * 0.7), 0.34, 1.6, k); }
    if (tick('in', 0.045)) { const w = rnd(0, TAU), q = V(Math.cos(w), rnd(0.05, 0.6), Math.sin(w)); awk.streak(V(A.x + q.x * 13, g + 2.6 + q.y * 13, A.z + q.z * 13), q.clone().negate(), 9, 0.3, 0.22, m._in % 2 ? RED : PINK); ink.scraps(V(A.x + q.x * 5, g + 0.4, A.z + q.z * 5), 2, 12, 0.7, UP, 0.3); } if (tick('ring', 0.2)) { W.wave(V(A.x, g + 0.6, A.z), UP, 13, 2, 0.4, m._ring % 2 ? RED : WHITE); fx.glow(a.f.hand.R, 0.3, 3 + 3 * u); }
    if (u > 0.4 && once('crack')) { fx.cracks(A, 1.6); fx.debris(A, 12, 0.8); awk.rocks(A, 10, 16, 0.5); } film(ctx, m, 'load', at(lerp(8, 6.4, ease(u)), 1.8, 4.6 * sd), at(0, lerp(3, 2.3, u)), lerp(60, 50, ease(u)), 0, 0.07 * sd); return false;
  }
  if (t < T2) { const u = seg(t, T1, T2); a.override = blend(load(1), palm(1), pull(u)); ctx.back(3, A, 70); film(ctx, m, 'side', at(2, 3, 15 * sd), at(3, 3), 56, 0, -0.05 * sd); return false; }
  if (once('fire')) {
    const p = at(3.6, 2.9); ink.beam(p, f, 4.8, LEN, T3 - T2); brt.spark(p, 12, 0.24, STAR); brt.ball(p, 6, 0.4, -1, 0.7); brt.halo(p, 2, 13, 0.5, { tone: -1, dir: f }); mfx.blast(A, 24, PINK); mfx.shock(A, 36, 0.6, RED); fx.cracks(A, 2); fx.debris(A, 22, 1.4); awk.billow(at(-2), 10, 4, 22, 5, 1, 2, 5); for (let i = 0; i < 7; i++) W.wave(at(4 + i * 9, 3), f, 3, 11 + i, 0.5, i % 2 ? RED : WHITE, { wait: i * 0.035, thick: 0.26 }); for (const q of [-1, 1]) awk.streak(at(2, 0.4, 5.5 * q), f, LEN, 1, 0.55, RED);
    ctx.flash(0.55); ctx.shake(2); ctx.hitstop(0.08); ctx.impact(); ctx.say('slam', 1, 0.7); ctx.say('rise', 1, 0.5); ctx.say('roar', 0.8, 0.7);
  }
  // it travels: the floor tears open and whoever it reaches is gone
  const reach = LEN * c01(seg(t, T2, T2 + 0.26)); if (t < T3) ctx.shake(0.5 * (1 - seg(t, T2, T3)));
  for (const d of ctx.others) { if (m.got.includes(d) || d.ko || d.locked || d.guard > 0 || (m.done.out && t > T2 + 0.5)) continue; const x = d.pos.x - m.a0.x, z = d.pos.z - m.a0.z, b = x * f.x + z * f.z, q = x * f.z - z * f.x; if (b < 0 || b > reach || Math.abs(q) > 7.5 || Math.abs(d.pos.y - g) > 9) continue; m.got.push(d); ctx.hit(d, 30, true, a); fling(a, d, V(f.x + s.x * Math.sign(q) * 0.15, 0, f.z + s.z * Math.sign(q) * 0.15), 84, 20, 2.8, ctx); blow(ctx, V(d.pos.x, d.pos.y + H * 0.55, d.pos.z), f, 3); brt.ball(V(d.pos.x, d.pos.y + 3, d.pos.z), 6, 0.5, -1, 1); }
  for (let i = 1; i <= 6; i++) if (reach >= i * 11.5 && once('rip' + i)) { const p = at(i * 11.5, 0, (i % 2 ? 1 : -1) * 1.2); p.y = ctx.ground(p.x, p.z); fx.cracks(p, 1.8); fx.debris(p, 9, 1.2); ink.spears(p, 7, 0.4); awk.billow(p, 5, 3, 14, 4.2, 0.9, i % 2 ? 2 : 6, 5); if (i % 2) ctx.slam(V(p.x, 0, p.z), 5, 0.8); }
  const r = 1 - ease(seg(t, T3, TE)), j = 0.03 * Math.sin(t * 90) * (1 - seg(t, T2, T3)); A.copy(m.a0).addScaledVector(f, -1.6 * out(seg(t, T2, T2 + 0.4))); ctx.collide(A); A.y = ctx.ground(A.x, A.z); a.override = blend(REST, (P) => { palm(1)(P); P.torso.x += j; }, r); if (t > TE - 0.4 && once('back')) ctx.hud(true);
  if (t < T3 + 0.1) film(ctx, m, 'beam', at(lerp(-9, -12, out(seg(t, T2, T3))), 6, 7.5 * sd), at(18, 3), lerp(84, 70, out(seg(t, T2, T3))), 0, 0.05 * sd); else ctx.cine(null); if (t < TE) return false; finish(a, m); return true;
}

// ---------- awakened 3: Thousand Claws ----------
// One hand on the collar. He looks up, it all goes black and the light pours into him. Then so many hits you stop counting them
function stepBarrage(m, a, dt, ctx, once) {
  if (!m.T) return whiff(m, a, ctx, once); const k0 = K(m, a, ctx), { T, f, s, g, d0, at, put, tick, chest } = k0, { fx, mfx, awk, brt, ink, H } = ctx, t = m.t, A = a.pos, W = mfx.spin, sd = m.side, T1 = 0.16, T2 = 0.6, T3 = 1.45, N = 26, TF = T3 + 1.55, TK = TF + 0.28, TD = TK + 0.5, TE = TD + 0.5, TOP = 30;
  const grip = (P) => { P.bob = -0.3; P.torso.y = 0.5; P.armL.x = -1.75; P.armL.pz = 0.5; P.armL.b = 0.05; P.armL.z = -0.1; P.armR.x = 0.3; P.armR.z = -0.5; P.armR.b = 0.7; P.legL.x = -0.7; P.legR.x = 0.6; P.legL.b = 0.5; };
  if (t < T2) {
    const u = out(seg(t, 0, T1)), v = ease(seg(t, T1 + 0.05, T2)); put(a, lerp(-d0, -2.7, u)); a.override = (P) => { blend(tackle(1), grip, u)(P); P.head.x = -0.9 * v; }; put(T, 0.4, 1.5 * v); T.override = limp; T.spinX = -0.2 * v; if (once('in')) { ctx.hud(false); ctx.say('dash', 1, 1); } if (t > T1 && once('grab')) { ctx.hit(T, 2, false, a); blow(ctx, chest(T, 3.6), f, 1.6); fx.cracks(A, 1); fx.ring(A, 9, 0.3, RED); }
    if (t > T1) ink.pool(A, 8 * v, 0.1); film(ctx, m, 'grab', at(lerp(2, -0.5, v), 2, 9.5 * sd), at(-1, lerp(3, 3.8, v)), lerp(58, 50, v), 0, -0.05 * sd); return false;
  }
  if (t < T3) {                                // the light comes in
    const u = seg(t, T2, T3), p = voidAt(k0, -2.7), c = voidAt(k0, -2.2, 3), hot = ease(u); A.copy(p); T.pos.copy(voidAt(k0, 0.4, 1.5)); T.override = limp; a.override = (P) => { grip(P); P.head.x = -0.95; P.torso.x = -0.12 + 0.02 * Math.sin(t * 70) * u; P.armR.z = lerp(-0.5, -1.2, u); }; ctx.back(3, p, 100); if (once('dark')) { ctx.say('charge', 1, 0.5); ctx.say('rise', 0.6, 0.5); }
    if (tick('li', awk.low ? 0.05 : 0.026)) { const w = rnd(0, TAU), e = rnd(-0.7, 1), q = V(Math.cos(w), e, Math.sin(w)).normalize(); awk.streak(c.clone().addScaledVector(q, 16 * (1 - 0.3 * u)), q.negate(), rnd(8, 15), rnd(0.2, 0.5), 0.26, [RED, WHITE, LIT, 0xff8a1e][m._li % 4]); }
    if (tick('ha', 0.17)) brt.halo(c, 12, 2.4, 0.42, { tone: -1, tilt: rnd(-0.6, 0.6), thick: 0.6 }); ink.face(c.clone().addScaledVector(f, -0.2).add(V(0, 0.1, 0)), 1 + 1.4 * hot, hot); brt.spark(c, 1.5 + 2.5 * hot, 0.06, STAR); ctx.shake(0.2 + 0.4 * u); if (u > 0.82 && once('ring')) { brt.halo(c, 2, 24, 0.5, { tone: -1 }); ink.beam(at(-2.7), UP, 2.2, 140, 0.5); ctx.flash(0.6); ctx.say('roar', 1, 0.75); }
    film(ctx, m, 'light', voidAt(k0, lerp(-9, -6, u), lerp(0.8, 1.6, u), lerp(9, 5.6, ease(u)) * sd), voidAt(k0, -1.6, 3.2), lerp(62, 54, u), 0, 0.12 * sd * (1 - u)); return false;
  }
  if (t < TF) {                                // every hit carries them higher
    const u = seg(t, T3, TF), iv = (TF - T3) / N, n = Math.floor((t - T3) / iv), w = ((t - T3) / iv) % 1, q = n % 2 ? -1 : 1, y = TOP * (0.25 * u + 0.75 * u * u); if (once('go')) { ctx.grade(0, 0, 60, { snap: true }); ctx.trail(a, 'armR', 2.6); ctx.trail2(a, 'armL', 2.6); quake(ctx, at(-1), 0.8); }
    put(T, 0.4 + 0.3 * q, y + 1); T.override = pinned(n, 1.2); T.spinX = -0.25; put(a, -2.4, y); a.override = (P) => { swipe(q, out(c01(w * 1.3)), [0.2, -0.3, 0.5][n % 3])(P); P.bob = 0; P.torso.x = 0.3; };
    if (n !== m.n) { m.n = n; const p = chest(T, rnd(1.6, 4.2)).add(V(s.x * rnd(-1, 1), 0, s.z * rnd(-1, 1))).addScaledVector(f, -0.5); ctx.hit(T, 1, false, a); if (n % 2) blow(ctx, p, f, 1.3 + u, { stop: 0, rate: 0.95 + 0.4 * u }); else { awk.claws(p, rnd(-1.2, 1.2), 10 + 5 * u, 0.6, 0.2, 3, 1, n % 4 ? WHITE : RED); brt.spark(p, 2.4 + u, 0.14, STAR); ctx.say('hit', 0.7, 1 + 0.5 * u); } T.f.flash(); ctx.shake(0.25 + 0.2 * u); if (n % 3 === 0) { W.wave(V(A.x, A.y + 1, A.z), UP, 2, 8, 0.3, n % 2 ? WHITE : RED); shade(ctx, a, 0.2, RED, 0.5, V(s.x * q * 14, 0, s.z * q * 14)); } }
    if (tick('ln', 0.04)) rush(ctx, at(-1, y + 2), UP, 2, 14, 6); const o = lerp(1.4, 2.5, ease(u)) * sd; film(ctx, m, 'fists', at(-1 + Math.cos(o) * 11, y + lerp(2, 4.5, u), Math.sin(o) * 11), at(-0.8, y + 3), lerp(62, 74, u), 0.18, 0.1 * Math.sin(u * 5) * sd); return false;
  }
  if (t < TK) { const u = seg(t, TF, TK); put(T, 0.8 * u, TOP + 1 + 1.6 * u); T.override = limp; put(a, -2.6, TOP + 0.6 * u); a.override = blend(swipe(1, 1), load(1), out(u)); if (once('wait')) { ctx.trailEnd(); ctx.slowmo(0.2, 0.4); ctx.say('charge', 0.9, 1.2); fx.glow(a.f.hand.R, 0.5, 6); } ctx.back(5, at(0, TOP), 120); film(ctx, m, 'last', at(-7, TOP + 2.4, 3 * sd), at(0.6, TOP + 3.4), lerp(66, 54, u)); return false; }
  if (once('last')) { const p = chest(T, 2.8); ctx.hit(T, 12, true, a); blow(ctx, p, f, 4.4); brt.spark(p, 16, 0.3, STAR); brt.ball(p.clone().addScaledVector(f, 2), 8, 0.6, -1, 0.9); awk.star(p, 16, 0.3, RED); awk.tunnel(p, m.yaw, 70, 5, 0.6, RED); for (let i = 0; i < 5; i++) W.wave(p.clone().addScaledVector(f, i * 6), f, 2, 9 + i * 3, 0.5, i % 2 ? RED : WHITE, { wait: i * 0.035 }); fling(a, T, f, 92, 6, 2.8, ctx); ctx.flash(0.5); ctx.shake(1.9); ctx.impact(); ctx.slowmo(0.35, 0.4); ctx.say('slam', 1, 0.7); }
  if (t < TD) { const u = seg(t, TK, TD), k = u * u; put(a, -2.6 - 2 * u, TOP * (1 - k)); a.override = u < 0.35 ? punch(1) : blend(punch(1), sink(1), ease(seg(u, 0.35, 0.9))); film(ctx, m, 'out', at(-13, Math.max(3, TOP * (1 - k) + 4), 9 * sd), at(4, TOP * (1 - k) + 3), 74, 0); return false; }
  if (once('land')) { quake(ctx, A.clone(), 0.7, { flash: 0 }); } const r = 1 - ease(seg(t, TD + 0.12, TE)); put(a, -4.6); a.override = blend(REST, sink(1), r); if (once('back')) ctx.hud(true); ctx.cine(null); if (t < TE) return false; finish(a, m); return true;
}

// ---------- awakened 4: Sky Eater ----------
// Boots them off the planet, meets them up there, tears them apart from rock to rock above the clouds, and brings them all the way back down on his fist
function stepEater(m, a, dt, ctx, once) {
  if (!m.T) return whiff(m, a, ctx, once); const k0 = K(m, a, ctx), { T, f, s, g, d0, at, put, tick, chest } = k0, { fx, mfx, awk, brt, ink, H } = ctx, t = m.t, A = a.pos, W = mfx.spin, sd = m.side, T1 = 0.24, T2 = 0.78, T3 = 1.14, HN = 5, HV = 0.27, T4 = T3 + HN * HV, T5 = T4 + 0.5, T6 = T5 + 0.62, T7 = T6 + 0.95, TE = T7 + 1.15, SKY = 150;
  const sky = (b, y = 0, q = 0) => at(b, SKY + y, q), ROCK = [[-13, -3, 5], [12, 1, -8], [-9, 6, -12], [14, 4, 9]], rocks = () => ROCK.forEach((r, i) => ink.stone(i, sky(r[0], r[1] - 2.2 + 0.4 * Math.sin(t * 2 + i), r[2]), 3.2 + (i % 2)));
  if (t < T2) {
    if (once('in')) { ctx.hud(false); ctx.say('dash', 0.8, 0.8); W.wave(at(-0.5, 0.5), UP, 12, 1.5, T1, RED); }
    if (t < T1) { const u = seg(t, 0, T1); put(a, lerp(-d0, -2.2, out(c01(u * 1.5)))); a.override = sink(ease(u)); T.override = rocked(0); ink.pool(at(-1), 9 * u, 0.1); film(ctx, m, 'kick', at(-3, 1.2, 10 * sd), at(-0.5, 3), 60); return false; }
    if (once('kick')) { const p = chest(T, 2.4); ctx.hit(T, 5, false, a); blow(ctx, p, UP, 3); quake(ctx, at(-0.6), 1.2); ink.beam(at(0), UP, 2.2, 91, 0.6); ctx.say('rise', 1, 0.7); ctx.trail(a, 'legR', 2.6); }
    const u = seg(t, T1, T2), y = 70 * (out(u) * 0.75 + u * 0.25); put(T, 0, y); T.override = limp; T.spinX = -TAU * 1.5 * u; put(a, -2.2); a.override = u < 0.4 ? (P) => { P.torso.x = -0.8; P.head.x = -0.1; P.legR.x = -2.7; P.legR.b = 0.03; P.legR.pz = 0.3; P.legL.x = 0.3; P.armL.z = 1; P.armR.z = -1; P.armL.x = P.armR.x = 0.6; } : sink(ease(seg(u, 0.4, 0.75)));
    if (tick('ln', 0.03)) rush(ctx, chest(T), UP, 2, 20, 2); if (u > 0.9 && once('gone')) { shade(ctx, a, 0.5, RED, 1, V(0, 30, 0)); ink.scraps(at(-2, 3), 14, 24, 1, UP); ctx.say('jump', 1, 0.7); }
    film(ctx, m, 'kick', at(-5 - 3 * u, 1.2, 11 * sd), at(-0.5, lerp(3, 26, ease(u))), lerp(60, 78, u)); return false;
  }
  const inSky = t < T5 + 0.14; if (inSky) { ctx.back(5, sky(0), 150); rocks(); brt.clouds(sky(0, -26), 90, 0.1); }
  if (t < T3) {                                // he is already there
    const u = seg(t, T2, T3), w = out(u); T.pos.copy(sky(0, lerp(-9, 0, w))); T.spinX = -0.5; T.override = limp; A.copy(sky(-2.6, 0.4)); a.yaw = m.yaw; a.override = blend(hunch(0.8), load(1), ease(u)); if (once('there')) { ctx.trailEnd(); ink.scraps(sky(-2.6, 3), 16, 18, 1); W.wave(sky(-2.6, 3), f, 1, 9, 0.4, WHITE); ctx.say('heavy', 0.7, 1.3); } film(ctx, m, 'top', sky(-8, 2.2, 8 * sd), sky(-1, 3), lerp(70, 58, w), 0, 0.1 * sd); return false;
  }
  if (t < T4) {                                // rock to rock, straight through them every time
    const n = Math.floor((t - T3) / HV), u = ((t - T3) / HV) % 1, P0 = n ? ROCK[(n - 1) % 4] : [-2.6, 0, 0], P1 = ROCK[n % 4], p0 = sky(...P0), p1 = sky(...P1), w = ease(u); A.copy(p0).lerp(p1, w); A.y += 2.4 * Math.sin(Math.PI * w); const d = p1.clone().sub(p0).normalize(); a.yaw = Math.atan2(d.x, d.z); a.spinX = u < 0.75 ? 0.9 : 0; a.override = u < 0.75 ? swipe(n % 2 ? 1 : -1, c01(u * 1.5), 0.2) : fours(); T.pos.copy(sky(0.6 * Math.sin(n * 2.4), 0.7 * (n % 2), 0.6 * Math.cos(n * 2.4))); T.yaw = a.yaw + Math.PI; T.override = pinned(n, 1.3); T.spinX = 0;
    if (n !== m.n) { m.n = n; m.hitN = false; ctx.say('dash', 0.9, 1 + n * 0.08); } if (u > 0.42 && !m.hitN) { m.hitN = true; const p = chest(T); ctx.hit(T, 4, false, a); blow(ctx, p, d, 2.2, { rate: 0.9 + 0.08 * n }); awk.claws(p, (n % 2 ? 1 : -1) * rnd(0.4, 1), 30, 1.5, 0.3, 4, 2.2, n % 2 ? WHITE : RED); W.wave(p, d, 2, 13, 0.36, RED); T.f.flash(); }
    if (tick('sh', 0.045)) shade(ctx, a, 0.3); if (tick('ln', 0.03)) rush(ctx, V(A.x, A.y + 2.5, A.z), d, 2, 16, 1.6); if (u > 0.85 && once('st' + n)) { fx.burst(p1, 8, 14, PINK, 4); ctx.shake(0.4); } film(ctx, m, 'rocks', sky(-20, 3 + 2 * Math.sin(n), 17 * sd), sky(0, 2.5), lerp(66, 58, seg(t, T3, T4)), 0.25, 0.06 * (n % 2 ? 1 : -1)); return false;
  }
  if (t < T5) {                                // black against a burning sky, above them
    const u = seg(t, T4, T5); T.pos.copy(sky(0)); T.override = flat; T.spinX = -Math.PI / 2 * ease(c01(u * 2)); T.yaw = m.yaw + Math.PI; A.copy(sky(-3 + 2.4 * u, lerp(8, 13, out(u)))); a.yaw = m.yaw; a.spinX = 0; a.override = (P) => { fistSky(1)(P); P.bob = 0; P.legL.x = -1.2; P.legL.b = 1.5; P.legR.b = 1; }; if (once('sil')) { ctx.say('roar', 1, 0.6); ctx.slowmo(0.3, 0.55); fx.glow(a.f.hand.R, 0.9, 6); ctx.grade(14, 1, 60, { snap: true }); } film(ctx, m, 'sil', sky(-4, 3, 17 * sd), sky(-1, 9.4), lerp(62, 52, u), 0, -0.1 * sd); return false;
  }
  if (t < T6) {                                // all the way down
    const u = seg(t, T5, T6), k = u * u * 0.45 + u * 0.55, y = lerp(SKY, 0, k), dn = V(0, -1, 0); if (once('fall')) { ctx.grade(0, 0, 60, { snap: true }); const p = chest(T); ctx.hit(T, 5, false, a); blow(ctx, p, dn, 4); brt.spark(p, 16, 0.25, STAR); ctx.flash(0.5); ctx.say('dash', 1, 0.5); }
    put(T, 0, y); T.spinX = -Math.PI / 2; T.override = fold; put(a, -0.4, y + 3.4); a.spinX = Math.PI * 0.96; a.override = plunge(0.15 * Math.sin(t * 60)); const p = V(A.x, g + y + 2, A.z); brt.comet(p, dn, 4.6, 1.5, 1, -1); if (tick('ln', 0.016)) rush(ctx, p, UP, 3, 36, 7); if (tick('wv', 0.07)) W.wave(p, UP, 3, 12, 0.4, m._wv % 2 ? RED : WHITE); ctx.shake(0.5);
    if (u < 0.6) film(ctx, m, 'down', at(-12, y + 15, 9 * sd), at(0, y - 3), 80, 0, 0.12 * sd); else film(ctx, m, 'up', at(-24, 2, 18 * sd), at(0, Math.max(5, y * 0.5)), 74, 0); return false;
  }
  if (once('crash')) {
    const p = at(0), c = at(0, 3); quake(ctx, p, 2.1, { flash: 0.9 }); ctx.slam(V(p.x, 0, p.z), 10, 1.6); brt.ball(c, 17, 1, -1, 1.5); brt.ball(at(0, 8), 10, 0.8, -1, 2); brt.wall(p, 14, 16, 0.9, -1); brt.halo(c, 4, 40, 0.8, { tone: -1 }); brt.halo(c, 3, 28, 0.9, { tone: -1, wait: 0.07 }); ink.beam(p, UP, 4.4, 118, 0.7); awk.dome(c, 34, 0.6, PINK); mfx.blast(p, 44, PINK); mfx.shock(p, 74, 0.9, WHITE); mfx.shock(p, 52, 0.8, RED); awk.plates(p, 11, 1.6, 5); awk.rocks(p, 40, 46, 1.5); awk.billow(p, 14, 9, 34, 8, 1.8, 2, 7); awk.billow(p, 10, 5, 18, 7, 1.5, 6, 11); ink.scraps(c, 40, 46, 1.6, UP); fx.big.craterRocks(p, 18, 11, 15);
    ctx.hit(T, 26, true, a); T.spinX = 0; fling(a, T, f, 30, 44, 2.8, ctx); splash(a, p, 26, 18, T, ctx); ctx.shake(3); ctx.hitstop(0.16); ctx.impact(); ctx.slowmo(0.55, 0.35); ctx.say('slam', 1, 0.45); ctx.say('heavy', 1, 0.5); ctx.say('ko', 0.6, 0.6); a.spinX = 0;
  }
  put(a, -0.4); const u = seg(t, T7, TE), r = 1 - ease(seg(t, TE - 0.4, TE)); a.yaw = m.yaw; a.override = t < T7 ? sink(1) : blend(REST, blend(sink(1), loom(1, 0.02 * Math.sin(t * 8)), ease(c01(u * 2.2))), r);
  if (t < T7) film(ctx, m, 'boom', at(-26 - 4 * seg(t, T6, T7), 9, 17 * sd), at(0, 7), 72); else { if (once('face')) { ctx.say('charge', 0.6, 0.6); } if (u < 0.65) { ink.pool(A, 9, 0.1); if (tick('em', 0.05)) ink.scraps(at(rnd(-3, 3), 0.5, rnd(-3, 3)), 2, 9, 0.6, UP, -0.3); film(ctx, m, 'face', at(5.2, 3.2, 2 * sd), at(-0.4, lerp(3.2, 4.4, ease(c01(u * 2)))), 44, 0, 0.1 * sd); } else { if (once('back')) ctx.hud(true); ctx.cine(null); } }
  if (t < TE) return false; finish(a, m); return true;
}

// ---------- his awakening ----------
// It fights its way out of him, bursts, and what is left goes over the trees on all fours and comes down somewhere else
function stepTurn(m, a, dt, ctx, once) {
  const { fx, mfx, awk, brt, ink, H } = ctx, t = m.t, A = a.pos, f = m.f, o0 = m.a0, W = mfx.spin, sd = m.side, s = V(f.z, 0, -f.x), g = m.g, low = awk.low, T1 = 1.5, T2 = 2.35, T3 = 2.95, T4 = 3.7, T5 = 4.95, T6 = 5.5, TE = 7.1, at = (b, y = 0, q = 0) => V(o0.x + f.x * b + s.x * q, g + y, o0.z + f.z * b + s.z * q), tick = (n, iv) => { const k = Math.floor(t / iv); if (k === m['_' + n]) return false; m['_' + n] = k; return true; }, c = V(A.x, A.y + 2.6, A.z);
  if (once('in')) { ctx.hud(false); ctx.say('charge', 1, 0.5); for (const d of ctx.others) if (open(d, null)) { const x = d.pos.x - A.x, z = d.pos.z - A.z, r = Math.hypot(x, z) || 1; if (r < 30) fling(a, d, V(x / r, 0, z / r), 44, 20, 1.6, ctx); } fx.ring(A, 12, 0.5, RED); fx.cracks(A, 1.4); ctx.shake(0.6); }
  // black cloths whipping round him, tighter and tighter
  const wrap = (k, r0) => { for (let i = 0; i < 2; i++) { const w = t * (8 + i * 4) + i * Math.PI, r = r0 * (1 + 0.2 * Math.sin(t * 13 + i)); ink.ribbon(i, V(A.x + Math.cos(w) * r, g + 0.8 + 1.4 * Math.sin(t * 5 + i), A.z + Math.sin(w) * r), V(A.x + Math.cos(w + 2.7) * r, g + 5 + Math.sin(t * 7 + i), A.z + Math.sin(w + 2.7) * r), 0.5, 2.2, k); } };
  if (t < T1) {                                // doubled over, shaking
    const u = seg(t, 0, T1), k = ease(c01(u * 2.4)), j = 0.05 * Math.sin(t * 70) * k, hb = Math.max(0, Math.sin(t * 9)) ** 6; ctx.dim(0.75 * k); a.override = curl(k, j); ink.pool(A, 4 + 3 * u, 0.1); wrap(c01(u * 3 - 1), 4.6 - u); if (hb > 0.9 && tick('hb', 0.3)) { W.wave(c, UP, 1, 8, 0.4, RED); ctx.say('heavy', 0.45, 0.5); ctx.shake(0.5); }
    if (tick('hz', low ? 0.16 : 0.08)) { const w = rnd(0, TAU), r = rnd(4, 7); awk.puff(A.x + Math.cos(w) * r, g + rnd(0, 2), A.z + Math.sin(w) * r, -Math.cos(w) * 6, rnd(1, 3), -Math.sin(w) * 6, 0.5, rnd(1.2, 2), 0.5, 6, 0.7, 3); }      // a few wisps drawn in, not a cloud if (tick('sc', 0.09)) ink.scraps(c, 2, 12, 0.8, UP, -0.2); film(ctx, m, 'curl', at(lerp(11, 6.5, ease(u)), lerp(2.6, 2, u), lerp(6, 3, u) * sd), at(0, 2.2), lerp(56, 46, u), 0, 0.05 * sd + 0.02 * Math.sin(t * 40) * u); return false;
  }
  if (t < T2) {                                // a black and red ball closes over him
    const u = seg(t, T1, T2), r = lerp(3.2, 4.6, ease(u)); ctx.dim(0.9); a.override = curl(1, 0.07 * Math.sin(t * 90)); wrap(1, 4.4); ink.pool(A, 7, 0.1); if (tick('or', 0.16)) brt.shell(c, r, 0.4, -1); if (tick('ha', 0.15)) brt.halo(c, 15, 3.5, 0.4, { tone: -1, tilt: rnd(-0.7, 0.7), thick: 0.55 }); ink.face(V(c.x, c.y + 0.3, c.z), 2.5 + 1.6 * u, c01(u * 2 - 0.5)); if (tick('li', 0.04)) { const w = rnd(0, TAU), q = V(Math.cos(w), rnd(-0.2, 0.9), Math.sin(w)).normalize(); awk.streak(c.clone().addScaledVector(q, 18), q.negate(), 13, 0.4, 0.24, m._li % 2 ? RED : PINK); } ctx.shake(0.3 + 0.5 * u); if (once('rise')) { ctx.say('rise', 0.9, 0.45); ctx.say('charge', 1, 0.8); }
    film(ctx, m, 'orb', at(17, 5, -9 * sd), at(0, 3.4), lerp(62, 48, ease(u)), 0, -0.06 * sd); return false;
  }
  if (once('burst')) {                         // and out it comes
    ctx.awake(); const p = at(0); quake(ctx, p, 1.8, { flash: 0.9 }); brt.ball(c, 8, 0.7, -1, 1.2); brt.halo(c, 3, 34, 0.7, { tone: -1 }); ink.beam(p, UP, 3, 105, 0.8); awk.dome(c, 16, 0.5, PINK); mfx.shock(p, 60, 0.8, RED); awk.billow(p, 10, 4, 22, 5, 1.2, 4, 5); ink.scraps(c, 30, 40, 1.3, UP); ctx.shake(2.2); ctx.hitstop(0.14); ctx.impact(); ctx.slowmo(0.4, 0.45); ctx.say('roar', 1, 0.55); ctx.say('slam', 1, 0.5); splash(a, p, 22, 12, null, ctx);
  }
  if (t < T3) { const u = seg(t, T2, T3); a.override = blend(curl(1), wide(1.15), snap(c01(u * 1.6))); ctx.dim(0.85); ink.pool(A, 7, 0.1); if (tick('wv', 0.2)) W.wave(c, UP, 2, 16, 0.45, m._wv % 2 ? WHITE : RED, { thick: 0.25 }); film(ctx, m, 'out', at(lerp(24, 31, out(u)), lerp(5, 7, u), 12 * sd), at(0, lerp(4, 7, u)), lerp(78, 62, out(u)), 0, 0.08 * sd); return false; }
  if (t < T4) {                                // down on all fours, right in your face
    const u = seg(t, T3, T4), j = 0.02 * Math.sin(t * 55); ctx.dim(0.85); a.override = blend(wide(1.15), fours(j), ease(c01(u * 2.6))); ink.pool(A, 7, 0.1); if (once('four')) { ctx.say('land', 1, 0.6); } if (u > 0.3 && once('claw')) { fx.cracks(at(1.5), 1.2); fx.debris(at(1.5), 8, 0.7); ctx.shake(0.5); ctx.say('heavy', 0.6, 0.7); } if (tick('sc', 0.06)) ink.scraps(at(0, 2), 2, 10, 0.7, UP, -0.3); if (u > 0.72) ctx.grade(3, 1, 60, { snap: true }); film(ctx, m, 'face', at(lerp(8.5, 6, ease(u)), 1.5, 1.4 * sd), at(0.8, 2.2), lerp(50, 40, ease(u)), 0, -0.12 * sd); return false;
  }
  // a run over the rooftops of the trees and back down in front of where he started
  const PT = [[0, 0, 0], [26, 24, 20], [48, 17, -18], [34, 34, -46], [4, 46, -24], [-6, 0, 0]], path = (k) => { const v = c01(k) * 5, i = Math.min(4, Math.floor(v)), w = v - i, p = PT[i], q = PT[i + 1], e = i === 4 ? w * w : ease(w); return at(lerp(p[0], q[0], e), lerp(p[1], q[1], i === 4 ? w * w : w) + (i === 4 ? 0 : 7 * Math.sin(Math.PI * w)), lerp(p[2], q[2], e) * sd); };
  if (t < T5) {
    const u = seg(t, T4, T5), p = path(u), q = path(u + 0.012), d = q.clone().sub(p); ctx.dim(0.5); if (once('dash')) { ctx.grade(0, 0, 60, { snap: true }); quake(ctx, at(0), 1); ctx.say('dash', 1, 0.6); ctx.trail(a, 'armR', 3); ctx.trail2(a, 'armL', 3); } A.copy(p); if (d.lengthSq() > 1e-4) { a.yaw = Math.atan2(d.x, d.z); d.normalize(); } a.spinX = -d.y * 0.6; a.override = (P) => { fours(0.2 * Math.sin(t * 30))(P); P.bob = 0; P.legL.x = -1 + Math.sin(t * 26); P.legR.x = -1 - Math.sin(t * 26); P.legL.b = P.legR.b = 1.2; };
    if (tick('sh', 0.04)) shade(ctx, a, 0.4, RED, 0.85); const b = V(A.x, A.y + 2.4, A.z); if (tick('ln', 0.03)) for (const w of [-0.6, 0.6]) awk.streak(b.clone().add(V(s.x * w, w * 0.4, s.z * w)), d, 9, 0.3, 0.4, w > 0 ? RED : LIT); const i = Math.min(4, Math.floor(u * 5)); if (i !== m.i) { m.i = i; if (i) { fx.burst(b, 14, 22, RED, 6); ink.scraps(b, 10, 20, 1); W.wave(b, d, 1.5, 9, 0.36, WHITE); ctx.say('swingBig', 0.9, 1 + 0.08 * i); ctx.shake(0.5); } }
    if (u > 0.82) film(ctx, m, 'down', at(13, 2, 10 * sd), at(-6, Math.max(4, (A.y - g) * 0.6)), 72); else { const cv = m.cv || (m.cv = b.clone().addScaledVector(d, -12).add(V(s.x * 6 * sd, 5, s.z * 6 * sd))), want = b.clone().addScaledVector(d, -11).add(V(s.x * 5 * sd, 4, s.z * 5 * sd)); cv.lerp(want, 1 - Math.exp(-dt * 14)); film(ctx, m, 'run', cv.clone(), b, 66, 0.3, 0.05 * sd); } return false;      // right behind him the whole way, so you can see him run
  }
  put0(m, a, ctx, at(-6)); a.yaw = m.yaw; a.spinX = 0; const u = seg(t, T6, TE);
  if (once('crash')) { ctx.trailEnd(); const p = at(-6); quake(ctx, p, 2, { flash: 0.8 }); brt.ball(V(p.x, g + 3, p.z), 7, 0.6, -1, 1.1); mfx.blast(p, 22, PINK); awk.billow(p, 10, 5, 22, 6, 1.3, 2, 5); fx.big.craterRocks(p, 16, 9, 13); ctx.shake(2.6); ctx.impact(); ctx.slowmo(0.35, 0.45); ctx.grade(3, 1, 60, { snap: true }); splash(a, p, 18, 10, null, ctx); }
  if (t > T5 + 0.12 && once('clear')) ctx.grade(0, 0, 8); ctx.dim(lerp(0.7, 0, u));
  a.override = t < T6 ? fours(0) : blend(blend(fours(0), loom(1, 0.02 * Math.sin(t * 7)), ease(c01(u * 1.8))), REST, ease(seg(u, 0.82, 1))); if (t > T6) { ink.pool(A, 10 * (1 - u), 0.1); if (tick('em', 0.06)) ink.scraps(at(-6 + rnd(-3, 3), 0.5, rnd(-3, 3)), 2, 10, 0.7, UP, -0.3); if (u < 0.75) ink.face(at(-9.5, 7.2 + u, 0), 7.5, 0.8 * Math.sin(Math.PI * c01(u / 0.75)) ** 0.6, 0); if (once('stand')) { ctx.say('charge', 0.8, 0.6); ctx.say('roar', 0.8, 0.65); } }
  if (t < T6) film(ctx, m, 'down', at(13, 2, 10 * sd), at(-6, 4), 72); else if (u < 0.78) film(ctx, m, 'stand', at(lerp(5, 3.6, ease(u)), 1.6, 3.4 * sd), at(-6.4, lerp(2.4, 4.6, ease(c01(u * 1.6)))), 58, 0, 0.06 * sd); else { if (once('back')) ctx.hud(true); ctx.cine(null); }
  if (t < TE) return false; finish(a, m); return true;
}
function put0(m, a, ctx, p) { a.pos.set(p.x, 0, p.z); ctx.collide(a.pos); a.pos.y = ctx.ground(a.pos.x, a.pos.z); }

export const GAROKU_STEP = { skull: stepSkull, grave: stepGrave, heel: stepHeel, lash: stepLash, mark: stepMark, palm: stepPalm, barrage: stepBarrage, eater: stepEater, turn: stepTurn };
