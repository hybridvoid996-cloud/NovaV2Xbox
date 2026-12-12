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
  if (!m.T) return whiff(m, a, ctx, once);
  const { T, f, g, d0, at, put, tick, chest } = K(m, a, ctx), { fx, mfx, awk, brt, ink } = ctx, t = m.t, A = a.pos, W = mfx.spin, sd = m.side || 1;
  const T1 = 0.32, TL = 1, TS = 1.6, TO = 1.9, TC = 2.3, TD = 3.6, TR = 3.9, TB = 4.25, TW = 4.25, TV = 4.55, TU = 6.95, TX = 7.25, TE = 8.7;
  // how far down the square they have been knocked
  const B = t < TO ? 0 : t < TC ? 9 * out(seg(t, TO, TC)) : t < TD ? 9 + 13 * seg(t, TC, TD) : 22, hit = (n, big) => ctx.hit(T, n, !!big, a);
  if (once('in')) { ctx.hud(false); ctx.say('dash', 1, 1); }
  a.spinX = 0; T.spinX = 0; T.lie = 0;
  if (t < T1) { const u = out(seg(t, 0, T1)); put(a, lerp(-d0, -2.2, u)); a.yaw = m.yaw; a.override = tackle(u); T.override = rocked(0); }
  else if (t < TL) {                            // takes hold, goes up and over them and drives them into the floor
    if (once('grab')) { hit(2); ctx.hitstop(0.05); blow(ctx, chest(T), f, 1.2); ctx.say('heavy', 0.7, 1.1); }
    const u = seg(t, T1, TL); put(a, lerp(-2.2, 0.4, ease(u)), 5 * Math.sin(Math.PI * u)); a.yaw = m.yaw; a.spinX = -TAU * ease(u); a.override = tuck; put(T, 0, 0); T.override = u < 0.5 ? rocked(1) : flat; T.lie = u < 0.5 ? 0 : 1; if (tick('tr', 0.04)) shade(ctx, a, 0.25, RED, 0.6);
  } else if (t < TO) {                          // on top of them, spinning, the air tearing round him
    if (once('land')) { hit(3); ctx.hitstop(0.07); quake(ctx, at(0), 0.6); ink.scraps(at(0, 0.5), 10, 14, 0.7, UP); ctx.say('slam', 0.8, 1.1); }
    const u = seg(t, TL, TO); put(a, 0.4, 0.9); put(T, 0, 0); T.lie = 1; T.override = flat; a.yaw = m.yaw + TAU * 3 * ease(u); a.override = t < TS ? wide(1) : swipe(1, 1);
    if (t < TS) { if (tick('wh', 0.12)) { fx.big.whirl(at(0), 8, 0.35, 0xffffff); W.wave(at(0, 1.5), UP, 1, 7, 0.3, WHITE, { thick: 0.2 }); ctx.say('swing', 0.5, 1.2); } }
    else if (once('slash')) { hit(3); ctx.hitstop(0.05); const p = chest(T, 2); awk.claws(p, 1.1, 10, 0.5, 0.3, 4, 0.9, RED); awk.claws(p, -0.4, 8, 0.4, 0.3, 3, 0.9, 0xffc2bd); ctx.say('swingBig', 0.9, 1.1); ctx.shake(0.4); }
  } else if (t < TC) {                          // a burst on them, and they go skidding down the square
    if (once('orb')) { hit(5, true); const p = at(0, 1.5); brt.ball(p, 1.8, 0.32, -1, 1); awk.dome(p, 8, 0.3, WHITE); mfx.shock(at(0), 30, 0.4, 0xffffff); ctx.shake(0.9); ctx.hitstop(0.08); ctx.slowmo(0.3, 0.35); ctx.say('heavy', 1, 0.8); }
    const u = seg(t, TO, TC); put(a, lerp(0.4, -1, u)); a.yaw = m.yaw; a.override = blend(palm(1), REST, u); put(T, B, 0.3); T.override = rocked(2, 1.2); if (tick('sk', 0.05)) fx.big.dust(at(B), 2, 1.2, 8, 2);
  } else if (t < TD) {                          // he's on them again and again
    const q = (t - TC) / ((TD - TC) / 3), n = Math.min(2, Math.floor(q)), v = q - n; put(a, B - 2.6 - 1.5 * (1 - c01(v * 3))); a.yaw = m.yaw; a.override = blend(n === 1 ? cast(0) : load(0), n === 1 ? swipe(-1, 1) : punch(1), snap(c01(v * 2.5))); put(T, B, 0.3); T.override = rocked(n, 1);
    if (v > 0.35 && once('c' + n)) { hit(2); ctx.hitstop(0.05); const p = chest(T); blow(ctx, p, f, 1.4); fx.big.whirl(at(B), 9, 0.3, 0xff2a36); W.wave(p, f, 1, 9, 0.3, WHITE, { thick: 0.2 }); ctx.say(n % 2 ? 'hit' : 'heavy', 0.8, 1 + n * 0.08); ctx.shake(0.5); }
    if (tick('gh', 0.06)) shade(ctx, a, 0.22, RED, 0.6);
  } else if (t < TR) {                          // straight through them in a red line
    const u = seg(t, TD, TR); put(a, lerp(B - 2.6, B + 7, ease(u)), 0.4); a.yaw = m.yaw; a.override = plunge(0); put(T, B, 0.3); T.override = rocked(0, 1.3);
    if (once('thru')) { ctx.say('dash', 1, 0.7); ctx.trail(a, 'armR', 3); } if (tick('rl', 0.016)) rush(ctx, chest(a), f, 2, 12, 1.2); if (u > 0.5 && once('cut')) { fx.burst(chest(T), 20, 26, RED, 6); ctx.say('swingBig', 1, 0.8); }
  } else if (t < TV) {                          // and everything stops: red, then black, then white
    put(a, B - 2.3, 0.6); a.yaw = m.yaw; a.override = punch(1); put(T, B, 1.2); T.override = rocked(1, 1.2);
    if (once('red')) { ctx.trailEnd(); ctx.grade(3, 1, 60, { snap: true }); ctx.say('heavy', 1, 0.5); ctx.shake(0.6); }
    if (t > TW && once('white')) { ctx.grade(4, 1, 60, { snap: true, p: 0 }); ctx.say('hit', 1, 1.6); ctx.hitstop(0.08); }
  } else if (t < TU) {                          // inside the storm: blow after blow while they hang there
    if (once('storm')) { ctx.grade(0, 0, 60, { snap: true }); ctx.say('roar', 0.8, 0.8); }
    ctx.back(5, at(B, 3), 60); ctx.dim(0.35); const q = (t - TV) / 0.3, n = Math.floor(q), v = q - n; put(T, B, 3 + 0.3 * Math.sin(t * 9)); T.override = limp; T.spinX = -0.3 * Math.sin(t * 7);
    const ang = n * 2.35 + 0.4, r = 2.5 + 0.8 * (1 - c01(v * 4)), ap = at(B + Math.cos(ang) * r, 3.1, Math.sin(ang) * r * sd); if (m.sn !== n) { if (m.sp) awk.streak(m.sp, ap.clone().sub(m.sp).normalize(), m.sp.distanceTo(ap), 0.3, 0.18, RED); shade(ctx, a, 0.25, RED, 0.7); m.sn = n; } A.copy(ap); m.sp = ap.clone().setY(ap.y + 2.4); const tp = at(B, 3); a.yaw = Math.atan2(tp.x - ap.x, tp.z - ap.z); a.override = blend(n % 2 ? cast(0) : load(0), n % 2 ? swipe(1, 1) : punch(1), snap(c01(v * 3)));
    if (v > 0.3 && once('s' + n)) { if (n < 5) hit(1); ctx.hitstop(0.03); const p = chest(T); blow(ctx, p, V(p.x - A.x, 0, p.z - A.z).normalize(), 1); awk.claws(p, n % 2 ? 1 : -0.6, 7, 0.4, 0.22, 3, 0.9, n % 2 ? RED : 0xffc2bd); ctx.say(n % 2 ? 'hit' : 'heavy', 0.7, 1.1 + 0.04 * n); ctx.shake(0.35); }
    if (tick('st', 0.05)) awk.streak(at(B + rnd(-8, 8), rnd(0, 8), rnd(-8, 8)), f.clone().negate(), rnd(8, 14), 0.2, 0.25, Math.random() < 0.5 ? RED : WHITE);
  } else if (t < TX) {                          // one up through them
    const u = seg(t, TU, TX); put(a, B - 1.8, lerp(3.2, 0.2, u)); a.yaw = m.yaw; a.override = fistSky(out(u)); put(T, B, lerp(3, 9, out(u))); T.override = limp; T.spinX = -TAU * u;
    if (once('up')) { ctx.say('rise', 1, 0.8); W.wave(at(B, 2), UP, 1, 10, 0.4, WHITE); }
  } else {                                      // the ground comes up in red spikes under them, and the whole lot goes off
    if (once('boom')) { ctx.slowmo(0.35, 0.4); const p = at(B); ink.spears(p, 12, 0.6); brt.ball(at(B, 4), 3.2, 0.5, -1, 1.1); quake(ctx, p, 1.2, { flash: 0.3 }); mfx.blast(p, 24, PINK); awk.billow(p, 4, 2, 10, 3, 0.9, 1, 2); ctx.say('slam', 1, 0.7); ctx.shake(1.4); ctx.hitstop(0.1); hit(6, true); if (!T.ko) floor(a, T, ctx); else fling(a, T, f, 30, 30, 2.4, ctx); splash(a, p, 10, 4, T, ctx); }
    put(a, B - 2.2); a.yaw = m.yaw; a.override = blend(fistSky(1), REST, ease(seg(t, TX + 0.3, TE - 0.3)));
  }
  // camera
  if (t < TL) film(ctx, m, 'grab', at(-8, 5, 10 * sd), at(-0.5, 3.6), 62);
  else if (t < TC) film(ctx, m, 'spin', at(5, 7, 7 * sd), at(0, 1.5), 60, 0.35, 0.05 * sd);
  else if (t < TR) film(ctx, m, 'chase', at(B - 9, 4, 8 * sd), at(B + 1, 2), 62, 0.3, -0.04 * sd);
  else if (t < TV) film(ctx, m, 'still', at(B - 4, 3.2, 6 * sd), at(B - 1, 2.6), 50);
  else if (t < TX) { const w = (t - TV) * 0.9; film(ctx, m, 'storm', at(B - 1 + Math.cos(w) * 9, 4.5, Math.sin(w) * 9 * sd), at(B - 1, 3.5), 62); }
  else if (t < TE - 0.5) film(ctx, m, 'boom', at(B - 16, 6, 11 * sd), at(B, 3), 66, 0.35);
  else { if (once('back')) ctx.hud(true); ctx.cine(null); }
  if (t < TE) return false; finish(a, m); return true;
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
  if (!m.T) return whiff(m, a, ctx, once);
  const { T, f, d0, at, put, tick, chest } = K(m, a, ctx), { fx, mfx, awk, brt, ink } = ctx, O = awk.orbs, t = m.t, A = a.pos, W = mfx.spin, sd = m.side || 1, hit = (n, big) => ctx.hit(T, n, !!big, a);
  const TC = 0.4, TJ = 0.75, TD = 1.0, TW = 2.4, TF = 3.4, TS = 3.7, TO = 4.7, TQ = 5.9, TX = 6.3, TH = 6.65, TL = 7.05, TG = 9.4, TA = 9.9, TM = 10.55, TK = 11.4, TE = 14.8;
  const GOLD = 0xffb020, BLUE = 0x3a6aff, GRN = 0x30e070, MAG = 0xd040ff, YEL = 0xffd030, ORB = [RED, BLUE, WHITE, YEL, GRN, MAG];
  const SK = at(0, 140), side = V(f.z * sd, 0, -f.x * sd), sk = (b, y = 0, q = 0) => SK.clone().addScaledVector(f, b).add(V(0, y, 0)).addScaledVector(side, q * sd);
  const CR = at(3, 0), SKYH = 44;
  // anime impact frames: a flash of white-on-black, then black-on-white, then back
  const imp = (n = 2, red = false) => { m.ifA = t; m.ifN = n; m.ifR = red; ctx.grade(red ? 3 : 4, 1, 60, { snap: true, p: 1 }); };
  if (m.ifA !== undefined) { const k = Math.floor((t - m.ifA) / 0.05); if (k >= m.ifN) { ctx.grade(0, 0, 60, { snap: true }); m.ifA = undefined; } else if (!m.ifR) ctx.grade(4, 1, 60, { snap: true, p: k % 2 ? 0 : 1 }); }
  const hide = () => { put(a, 0, -60); a.override = REST; };
  a.spinX = 0; T.spinX = 0; T.lie = 0;
  if (once('in')) { ctx.hud(false); ctx.say('charge', 0.9, 0.7); }

  if (t < TC) {                                 // he loads up: the ground cracks red under him, stones lift
    const u = t / TC; put(a, -d0); a.yaw = m.yaw; a.override = sink(ease(u)); T.override = rocked(0);
    ink.pool(at(-d0), 2 + 6 * u, 0.1); ctx.shake(0.2 + 0.5 * u); if (tick('ra', 0.08)) shade(ctx, a, 0.2, RED, 0.5); if (tick('st', 0.06)) fx.burst(at(-d0 + rnd(-3, 3), 0.3, rnd(-3, 3)), 2, 6, 0x777777, 2);
  } else if (t < TD) {                          // launch, flip at the top with red eyes, then he comes down as a meteor
    const u = seg(t, TC, TJ), v = seg(t, TJ, TD);
    if (once('launch')) { imp(2); quake(ctx, at(-d0), 0.9, { flash: 0.2 }); mfx.shock(at(-d0, 0.5), 18, 0.5, RED); fx.big.whirl(at(-d0), 12, 0.5, 0xff2a36); awk.billow(at(-d0), 8, 3, 16, 4, 1, 2, 3); awk.column(at(-d0), 2.2, 50, 0.45, RED); ctx.say('dash', 1, 0.7); ctx.say('slam', 0.7, 0.9); }
    if (t < TJ) { put(a, lerp(-d0, -d0 * 0.4, u), SKYH * 0.55 * out(u)); a.override = tuck; a.spinX = -TAU * ease(u); if (tick('gh', 0.03)) shade(ctx, a, 0.22, RED, 0.6); }
    else { const y = SKYH * 0.55 * (1 - v * v); put(a, lerp(-d0 * 0.4, -1.2, v), y); a.override = plunge(0); brt.meteor(chest(a, 1), V(0, -1, 0).addScaledVector(f, 0.25).normalize(), 2.4, 3 + 5 * v); if (tick('ml', 0.02)) rush(ctx, chest(a), V(0, -1, 0), 2, 12, 1.6); }
    if (t > TJ && once('eyes')) { ctx.slowmo(0.3, 0.22); brt.spark(chest(a, 4.3), 3, 0.3, STAR); awk.rays(chest(a, 3), 0.3, RED); ctx.say('rise', 0.8, 1.3); }
    T.override = rocked(0); a.yaw = m.yaw;
  } else if (t < TF) {
    put(a, -1.3); a.yaw = m.yaw; put(T, 0, 0);
    if (t < TW) {                               // the ground explodes
      if (once('impact')) {
        hit(5); imp(3); ctx.hitstop(0.1); quake(ctx, at(0), 1.6, { flash: 0.4 }); ctx.shake(1.6);
        brt.ball(at(0, 1), 5, 0.5, -1, 1); awk.dome(at(0), 9, 0.35, RED); mfx.shock(at(0, 0.5), 30, 0.7, 0xffffff); mfx.shock(at(0, 0.5), 20, 0.55, RED);
        fx.big.whirl(at(0), 18, 0.7, 0xffffff); fx.big.whirl(at(0), 12, 0.6, 0xff2a36); ink.spears(at(0), 10, 0.6); awk.billow(at(0), 9, 4, 22, 4.5, 1.2, 2, 3);
        awk.plates(at(0), 8, 0.8, 1.4); fx.debris(at(0), 22, 1.4); fx.burst(at(0, 2), 40, 34, RED, 7); awk.rays(at(0, 2), 0.45, RED); ctx.say('slam', 1, 0.6); ctx.say('heavy', 1, 0.8);
      }
      if (tick('wr', 0.3)) W.wave(at(0, 1 + (m._wr % 3)), UP, 4, 16, 0.5, WHITE, { thick: 0.25 });
      T.override = t < 1.5 ? rocked(2, 1.3) : fold; a.override = t < 1.8 ? plunge(0) : t < 2.05 ? blend(plunge(0), cast(0), ease(seg(t, 1.8, 2.05))) : haul(1);
      if (t > 2.05 && once('cut')) { hit(4); imp(2, true); ctx.hitstop(0.07); awk.claws(chest(T), 1.2, 12, 0.7, 0.35, 4, 0.9, RED); brt.spark(chest(T), 5, 0.25, STAR); awk.rays(chest(T), 0.3, RED); ctx.shake(1); ctx.say('swingBig', 1, 0.9); }
    } else {                                    // three to the face, every one hits like a truck
      put(a, -1.5); put(T, 0, 0.25); T.override = rocked(1, 1);
      const q = Math.min(2.999, Math.max(0, (t - 2.55) / 0.27)), n = Math.floor(q), v = q - n;
      a.override = t < 2.55 ? haul(1) : blend(load(0), n === 1 ? swipe(-1, 1) : punch(1), snap(c01(v * 3)));
      if (t > 2.55 && v > 0.3 && once('b' + n)) { hit(n === 2 ? 1 : 2); imp(n === 2 ? 3 : 2); ctx.hitstop(0.07); blow(ctx, chest(T), f, 1.2); awk.rays(chest(T), 0.25, n === 2 ? WHITE : RED); brt.spark(chest(T), 2.4, 0.2, STAR); ctx.shake(1.1); ctx.say(n === 2 ? 'slam' : 'heavy', 1, 0.9 + n * 0.1); if (n === 2) { awk.dome(chest(T), 5, 0.25, WHITE); ctx.flash(0.6); } }
    }
  } else if (t < TH) {                          // gone. Black, comets everywhere, a blue beam, six lights round them, and they meet
    hide(); T.pos.copy(sk(0, -2.6)); T.override = limp; T.yaw = m.yaw + Math.PI; ctx.back(3, SK, 45);
    const SL = [[TF + 0.05, RED, [5, -22], [2, 22]], [3.6, WHITE, [-11, -20], [3, 18]], [3.72, BLUE, [-12, 9], [9, -16]], [3.84, YEL, [10, -19], [-7, 16]], [3.96, RED, [-5, 22], [9, -12]], [4.06, GRN, [12, 7], [-12, -5]], [4.16, MAG, [-14, -3], [14, 6]], [4.26, WHITE, [9, 20], [-6, -20]]];
    SL.forEach(([t0, c, p0, p1], i) => { const u = (t - t0) / 0.38; if (u >= 0 && u <= 1) { const k = out(u); O.set(i, sk(0, lerp(p0[0], p1[0], k), lerp(p0[1], p1[1], k)), c, 1); if (once('sw' + i)) ctx.say('swing', 0.5, 1.2 + i * 0.06); } });
    if (t > 4.3 && once('blue')) { const d = side.clone().multiplyScalar(sd).add(V(0, 0.4, 0)).normalize(), p = sk(0, -9, -20); ink.beam(p, d, 2, 46, 0.32); awk.streak(p, d, 46, 2.2, 0.35, BLUE); ctx.shake(0.6); ctx.say('rise', 0.9, 1.3); }
    if (t > TO && t < TX) {
      const fly = 1 - out(seg(t, TO, TO + 0.3)), cv = seg(t, TQ, TX), R = (7 + 12 * fly) * (1 - ease(cv)), w0 = (t - TO) * 2.8 + cv * cv * 6;
      ORB.forEach((c, i) => { const w = w0 + i * TAU / 6; O.set(i, sk(0, Math.sin(w) * R, Math.cos(w) * R), c, 1.2 - 0.3 * cv); });
      if (t > TQ && once('close')) { W.wave(sk(0), f, 10, 0.5, 0.4, GRN, { thick: 0.35 }); W.wave(sk(0), f, 8, 0.5, 0.34, MAG, { thick: 0.35, wait: 0.06 }); ctx.say('charge', 0.8, 1.4); }
      if (tick('os', 0.3)) ctx.say('swing', 0.35, 1.5);
    }
    if (t > TX && once('star')) { hit(4); imp(2); const c = sk(0); brt.spark(c, 14, 0.4, [0xffd030, 0xfff0a0, 0xffffff], { kind: 2, roll: 0.785, wide: 5.5 }); brt.spark(c, 8, 0.32, [0xffd030, 0xffe070, 0xffffff]); awk.star(c, 10, 0.35, GOLD); brt.halo(c, 2, 14, 0.4, { tone: 0, dir: f }); ctx.say('hit', 1, 1.5); ctx.say('slam', 0.8, 1.2); ctx.shake(1); }
  } else if (t < TL) {                          // black, then a white page
    hide(); T.pos.copy(sk(0, 0)); T.override = limp; T.yaw = m.yaw + Math.PI;
    if (t < 6.85) ctx.back(3, SK, 45); else { ctx.back(2, SK, 45); if (once('page')) { ctx.flash(0.6); ctx.say('rise', 0.6, 1.5); } }
  } else if (t < TA) {
    T.pos.copy(sk(0, 0)); T.yaw = m.yaw + Math.PI; A.copy(sk(-2.3, 0)); a.yaw = m.yaw; const ctr = chest(T), o = lerp(1.95, 1.15, ease(seg(t, TL, TA))), cam = sk(-1.2 + Math.cos(o) * 7, 3.3, Math.sin(o) * 7);
    if (t < TG) {                               // in the ring of light he pours fists into them
      ctx.back(6, ctr, 45, ctr.clone().sub(cam));
      if (once('go')) { mfx.shock(ctr, 16, 0.6, 0x6aa8ff); ctx.flash(0.4); ctx.trail(a, 'armR', 2.6, RED); ctx.trail2(a, 'armL', 2.6, WHITE); ctx.say('heavy', 0.8, 1.3); }
      const iv = 0.11, n = Math.floor((t - TL) / iv), w = ((t - TL) / iv) % 1, q = n % 2 ? -1 : 1;
      a.override = (P) => { swipe(q, out(c01(w * 1.3)), [0.2, -0.3, 0.5][n % 3])(P); P.bob = 0; P.torso.x = 0.3; }; T.override = pinned(n, 1.2); T.spinX = -0.2;
      if (n !== m.n) {
        m.n = n; const p = ctr.clone().add(V(rnd(-0.6, 0.6), rnd(-1.2, 1), rnd(-0.6, 0.6))).addScaledVector(f, -0.5);
        if (n % 2) { blow(ctx, p, f, 1, { stop: 0, rate: 1.1 }); brt.spark(p, 1.6, 0.18, [0xffffff, 0xd8ecff, 0xffffff]); } else awk.claws(p, rnd(-1.2, 1.2), 7, 0.4, 0.22, 3, 0.8, n % 4 ? RED : 0x8a0012);
        if (n % 3 === 0 && n <= 21) hit(1); if (n % 6 === 5) { imp(1); ctx.shake(0.8); } ctx.say(n % 2 ? 'hit' : 'swing', 0.6, 1 + (n % 4) * 0.08);
      }
      if (tick('rr', 0.4)) W.wave(ctr, ctr.clone().sub(cam).normalize(), 3, 9, 0.5, m._rr % 2 ? 0x6aa8ff : WHITE, { thick: 0.22 });
      if (tick('sl', 0.03)) awk.streak(ctr.clone().add(V(rnd(-5, 5), rnd(-4, 4), rnd(-5, 5))), f, rnd(6, 10), 0.18, 0.15, m._sl % 3 ? WHITE : 0x8ab8ff);
    } else {                                    // last fist: it all goes up in gold fire
      if (once('fire')) { ctx.trailEnd(); hit(4); imp(3); ctx.hitstop(0.1); brt.ball(ctr, 4, 0.5, 0, 1); brt.spark(ctr, 9, 0.4, [0xff7a10, 0xffd030, 0xfff0b0], { kind: 2, roll: 0, wide: 4 }); awk.star(ctr, 12, 0.4, GOLD); ctx.flash(0.6); ctx.shake(1.2); ctx.say('roar', 0.9, 1.3); ctx.say('slam', 0.9, 1); }
      ctx.back(1, ctr, 45); a.override = punch(1); T.override = limp; T.spinX = -0.6;
      if (tick('gf', 0.04)) { const p = ctr.clone().add(V(rnd(-1.8, 1.8), rnd(-2, 2), rnd(-1.8, 1.8))); brt.spark(p, rnd(1.6, 3.2), 0.18, [0xff9a10, 0xffd030, 0xfff0b0]); }
    }
  } else if (t < TK) {                          // fired up into the sky burning. He is already above them. Then down they go
    const ctr = () => chest(T);
    if (t < TM) {
      const u = seg(t, TA, TM); put(T, 0, 2 + (SKYH - 2) * out(u)); T.override = limp; T.spinX = -t * 7; O.set(0, ctr(), GOLD, 3.2); O.set(1, ctr(), 0xfff0b0, 1.4);
      if (once('up')) { quake(ctx, at(0), 0.8); mfx.shock(at(0, 0.5), 18, 0.5, GOLD); awk.column(at(0), 2.6, 60, 0.4, YEL); ctx.say('rise', 1, 1); }
      if (t < 10.2) { put(a, -2, 0); a.override = fistSky(1); } else { if (once('blink')) { awk.streak(at(-2, 3), V(0.1, 1, 0).normalize(), SKYH, 0.6, 0.25, RED); shade(ctx, a, 0.3, RED, 0.8); } put(a, -0.8, SKYH + 3.5); a.override = blend(cast(0), load(0), 0.5); a.spinX = -0.3; }
      if (tick('gt', 0.05)) { const p = ctr(); brt.spark(p.add(V(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1))), rnd(1.4, 2.4), 0.18, [0xff9a10, 0xffd030, 0xfff0b0]); }
    } else {
      const u = seg(t, TM, TK), k = u * u, y = SKYH * (1 - k);
      if (once('smash')) { hit(3); imp(3, true); ctx.hitstop(0.1); const p = ctr(); brt.spark(p, 12, 0.35, STAR); awk.star(p, 14, 0.35, RED); brt.ball(p, 4, 0.4, -1, 1); mfx.shock(p, 22, 0.5, RED); awk.rays(p, 0.4, RED); ctx.shake(1.5); ctx.say('slam', 1, 0.8); ctx.say('heavy', 1, 1); }
      put(T, lerp(0, 3, u), y); T.override = limp; T.spinX = -t * 10; put(a, lerp(-0.8, 2.4, u), y + 3.5); a.override = plunge(0);
      brt.meteor(chest(T, 1.5), V(0, -1, 0), 3 + 1.5 * u, 4 + 8 * u); O.set(0, ctr(), RED, 3); if (tick('fl', 0.02)) rush(ctx, chest(T), V(0, -1, 0), 3, 16, 2);
    }
  } else {                                      // the crash: a red pillar into the sky, a wall of dust, and he lands in front of it
    put(T, 3, 0); T.override = limp;
    if (once('crash')) {
      hit(7, true); imp(4); ctx.hitstop(0.12); ctx.slowmo(0.35, 0.5); quake(ctx, CR, 2, { flash: 0.5 }); ctx.shake(2);
      brt.ball(CR.clone().setY(CR.y + 1), 9, 0.7, -1, 1.2); awk.dome(CR, 14, 0.4, WHITE); mfx.shock(CR.clone().setY(CR.y + 0.5), 46, 0.9, 0xffffff); mfx.shock(CR.clone().setY(CR.y + 0.5), 32, 0.7, RED);
      awk.column(CR, 6, 90, 2.8, RED); ink.spears(CR, 16, 0.9); fx.big.whirl(CR, 26, 0.9, 0xffffff); fx.big.whirl(CR, 18, 0.8, 0xff2a36);
      fx.big.craterRocks(CR, 16, 9, 13); awk.billow(CR, 14, 6, 28, 8, 2.2, 2, 6); fx.debris(CR, 30, 1.8); fx.burst(CR.clone().setY(CR.y + 2), 50, 40, RED, 8); awk.rays(CR.clone().setY(CR.y + 3), 0.6, RED);
      ctx.say('slam', 1, 0.5); ctx.say('heavy', 1, 0.7); if (!T.ko) floor(a, T, ctx);
    }
    const u = seg(t, TK, TK + 0.3); put(a, lerp(2.4, -4, u), 3.5 * (1 - u)); a.yaw = m.yaw;
    a.override = u < 1 ? tuck : blend(sink(1), REST, ease(seg(t, TK + 0.5, TE - 0.4)));
    if (u >= 1 && once('land')) { quake(ctx, at(-4), 0.6); fx.big.dust(at(-4), 6, 2, 10, 3); brt.halo(at(-4, 0.15), 0.6, 4, 0.7, { tone: -1, dir: UP }); shade(ctx, a, 0.4, RED, 0.8); }
    if (t < TK + 1.6 && tick('dc', 0.1)) awk.puff(CR.x + rnd(-8, 8), CR.y + rnd(1, 5), CR.z + rnd(-8, 8), rnd(-3, 3), rnd(2, 5), rnd(-3, 3), 4, 9, 2.4, 2, 0.85, 1);
    if (tick('em', 0.12)) fx.burst(CR.clone().add(V(rnd(-6, 6), rnd(4, 12), rnd(-6, 6))), 3, 4, m._em % 2 ? RED : 0xff8a30, 2);
  }
  // camera
  if (t < TC) film(ctx, m, 'load', at(-d0 - 6, 1.4, 5 * sd), at(-d0, 2.6), 54);
  else if (t < TJ) film(ctx, m, 'up', at(-d0 - 10, 2, 9 * sd), chest(a), 62);
  else if (t < TD) film(ctx, m, 'down', at(-6, 1.2, 8 * sd), chest(a), 70);
  else if (t < TW) { const o = 1.1 + (t - TD) * 0.35; film(ctx, m, 'boom', at(Math.cos(o) * -16, 7, Math.sin(o) * 16 * sd), at(0, 2), 64); }
  else if (t < TF) film(ctx, m, 'face', at(-0.9, 3.9, 7 * sd), at(-0.8, 3.2), 40 + 4 * Math.sin(Math.min(1, (t - 2.55) / 0.81) * 9));
  else if (t < TH) film(ctx, m, 'void', sk(-17, 0, 0), sk(0), 60);
  else if (t < TL) film(ctx, m, 'page', sk(-7, 3, 1.5), sk(0, 2.6), 48);
  else if (t < TA) { const o = lerp(1.95, 1.15, ease(seg(t, TL, TA))); film(ctx, m, 'fists', sk(-1.2 + Math.cos(o) * 7, 3.3, Math.sin(o) * 7), sk(-1, 3), 52); }
  else if (t < TM) { if (t < 10.2) film(ctx, m, 'shoot', at(-10, 1.5, 8 * sd), chest(T), 64); else film(ctx, m, 'above', at(-7, SKYH + 2, 7 * sd), at(-0.4, SKYH + 3), 58); }
  else if (t < TK) film(ctx, m, 'fall', at(-15, 1.5, 12 * sd), chest(T), 66);
  else if (t < TE - 0.5) { const u = ease(seg(t, TK, TE)); film(ctx, m, 'after', at(lerp(-13, -24, u), lerp(2.5, 5, u), lerp(9, 16, u) * sd), at(0, lerp(4, 12, u)), 64); }
  else { if (once('back')) ctx.hud(true); ctx.cine(null); }
  if (t < TE) return false; ctx.trailEnd(); finish(a, m); return true;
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
