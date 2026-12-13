// Gale Fist: a plain fighter who punches so hard the air itself does the damage. White and sky-blue wind, no fire, no magic.
// Four moves, his awakening, four stronger moves while awakened, and his own finisher.
// Works like moves.mjs: each step function returns true when the move is over.
// The first four keep the player's own camera. The awakening, the awakened ones and the finisher get film shots.
import * as THREE from '/vendor/three/three.module.min.js';
import { c01, ease, out, lerp, seg, V, TAU, hold, fling, finish, rocked, limp } from './move-util.mjs?v=3';
import { film, open, shade, blend, REST, snap, rnd, UP, sink, tuck, plunge, carry, fistSky, load, punch, wide, palm } from './garoku-kit.mjs?v=1';

export const WHITE = 0xffffff, SKY = 0x8fe9ff, DEEP = 0x2bb8e8, ICE = 0xe6fbff;
const STAR = [0x0b3550, 0x5fd8ff, 0xffffff], FIN_DMG = 26;      // FIN_DMG: the same as moves-finish.mjs, more than anyone who can be finished has left

export const GALE_MOVES = [
  { kind: 'jabs', name: 'Hundred Fists', cd: 9, miss: 4, range: 8 },
  { kind: 'plain', name: 'Plain Punch', cd: 12, miss: 4, range: 10 },
  { kind: 'shove', name: 'Gust Shove', cd: 11, miss: 11, range: 20, free: true, full: true },
  { kind: 'hook', name: 'Rising Hook', cd: 13, miss: 4, range: 8 },
];
export const GALE_AWAKE = [
  { kind: 'split', name: 'Earth Splitter', cd: 10, miss: 10, range: 40, free: true, full: true },
  { kind: 'flip', name: 'Slab Toss', cd: 12, miss: 12, range: 40, free: true, full: true },
  { kind: 'storm', name: 'Gale Barrage', cd: 15, miss: 4, range: 14 },
  { kind: 'skyfall', name: 'Sky Fall', cd: 26, miss: 26, range: 40, free: true, full: true },
];

// ---------- little helpers ----------
const tk = (m, n, iv) => { const i = Math.floor(m.t / iv); if (m['_' + n] === i) return false; m['_' + n] = i; return true; };
const chest = (e, y = 2.9) => V(e.pos.x, e.pos.y + y, e.pos.z);
const side = (f) => V(f.z, 0, -f.x);
// positions around where the move started: b = forward, y = up, q = to the side
const around = (m, o, g) => { const f = m.f, s = side(f); return (b, y = 0, q = 0) => V(o.x + f.x * b + s.x * q, g + y, o.z + f.z * b + s.z * q); };
const toward = (A, B) => { const d = V(B.x - A.x, 0, B.z - A.z), n = d.length() || 1; return d.divideScalar(n); };
const near = (ctx, a, p, r, skip) => ctx.others.filter((d) => d !== a && d !== skip && open(d, null) && Math.hypot(d.pos.x - p.x, d.pos.z - p.z) < r && Math.abs(d.pos.y - p.y) < 9);

// one blow landing: a white and blue star, a ring of air and a few streaks thrown off it
function thud(ctx, p, dir, k = 1, o = {}) {
  const { fx, mfx, awk, brt } = ctx; brt.spark(p, 1 + 0.95 * k, 0.12 + 0.03 * k, STAR); mfx.spin.wave(p, dir, 0.5, 3.3 * k, 0.24, o.ring === undefined ? WHITE : o.ring, { thick: 0.22 }); fx.burst(p, Math.round(4 * k), 14 + 3 * k, SKY, 2);
  for (let i = 0; i < Math.min(4, 1 + Math.round(k)); i++) { const w = V(rnd(-1, 1), rnd(-0.6, 1), rnd(-1, 1)).addScaledVector(dir, 0.8).normalize(); awk.streak(p.clone().addScaledVector(w, 1.2 * k), w, rnd(3, 5.5) * k, 0.3 * k, 0.18, i % 2 ? WHITE : SKY); }
  ctx.shake(Math.min(1.1, 0.15 * k)); if (o.stop !== 0) ctx.hitstop(Math.min(0.11, 0.026 * k)); ctx.say(k > 1.7 ? 'heavy' : 'hit', Math.min(1, 0.55 + 0.25 * k), o.rate || rnd(0.9, 1.1));
}
// a punch that tears the air in front of it: rings running ahead and long streaks
function gust(ctx, p, dir, len = 14, k = 1) {
  const W = ctx.mfx.spin; [[0, 0.8, 5 * k, 0.32, WHITE], [len * 0.3, 0.7, 4 * k, 0.32, SKY], [len * 0.6, 0.6, 3.2 * k, 0.3, WHITE], [len * 0.9, 0.5, 2.6 * k, 0.28, SKY]].forEach(([d, r0, r1, s, c], i) => W.wave(p.clone().addScaledVector(dir, d), dir, r0, r1, s, c, { wait: i * 0.035, thick: 0.26 }));
  for (let i = 0; i < 5; i++) ctx.awk.streak(p.clone().add(V(rnd(-1.6, 1.6), rnd(-1.2, 1.2), rnd(-1.6, 1.6))), dir, len * rnd(0.6, 1.1), 0.45, 0.3, i % 2 ? WHITE : SKY, i * 0.02);
}
// someone smashed into the floor by wind: white rings, broken slabs, dust. No red, no ink
function quake(ctx, p0, s = 1, o = {}) {
  const { fx, mfx, awk } = ctx, p = p0.clone(); p.y = ctx.ground(p.x, p.z);
  ctx.slam(V(p.x, 0, p.z), Math.min(10, 5 * s), 1.1 * s); awk.fan(p, 8 * s, 0.28, ICE); mfx.shock(p, 22 * s, 0.5, WHITE); mfx.shock(p, 14 * s, 0.42, SKY); fx.ring(p, 13 * s, 0.4, SKY);
  fx.cracks(p, 1.4 * s); fx.debris(p, Math.round(14 * s), 1.1); awk.plates(p, 5 * s, 0.6 * s, 2.2); awk.rocks(p, Math.round(12 * s), 26 + 9 * s, 0.6 * s); awk.billow(p, 8, 3 * s, 14 * s, 3.6 * s, 0.85, 2, 4, 0.85);
  ctx.shake(0.7 + 0.45 * s); ctx.hitstop(0.06 + 0.04 * s); ctx.flash(o.flash === undefined ? 0.2 : o.flash); ctx.say('slam', 1, 1.05 - 0.16 * s);
}

// ---------- his own poses ----------
// one straight punch. s = 1 left hand, -1 right hand. x = how far out it is
const jab = (s, x, lean = 0) => (P) => {
  const J = s > 0 ? P.armL : P.armR, K = s > 0 ? P.armR : P.armL, z = s > 0 ? 1 : -1;
  P.bob = -0.4; P.torso.x = 0.22 + lean; P.torso.y = -0.6 * s * x; P.head.y = 0.45 * s * x; P.head.x = -0.1; P.legL.x = -0.6; P.legR.x = 0.65; P.legL.b = 0.4; P.legR.b = 0.3;
  J.x = -1.58; J.pz = 0.6 * x; J.z = -0.1 * z; J.b = lerp(1.5, 0.05, x); K.x = -1.05; K.b = 1.8; K.z = -0.3 * z; K.pz = 0.05;
};
// both fists punching straight down at once (up in the sky)
const pound = (s, x) => (P) => { jab(s, x, 0.3)(P); P.bob = 0; P.legL.x = -0.4; P.legR.x = 0.2; P.legL.b = 0.8; P.legR.b = 0.5; };
// head down, arms hanging, very still
const bow = (k = 1) => (P) => { P.bob = -0.05 * k; P.torso.x = 0.12 * k; P.head.x = 0.55 * k; P.armL.x = P.armR.x = 0.05; P.armL.z = 0.12; P.armR.z = -0.12; P.armL.b = P.armR.b = 0.15; P.legL.x = -0.05; P.legR.x = 0.05; };
// the right fist held up in front of his face, squeezing
const clench = (k = 1, j = 0) => (P) => { P.bob = -0.2 * k; P.torso.x = 0.05 * k; P.torso.y = 0.3 * k; P.head.x = 0.05 * k; P.head.y = -0.25 * k; P.armR.x = -1.5 * k + j; P.armR.z = 0.22 * k; P.armR.b = 0.95 * k; P.armR.pz = 0.15 * k; P.armL.x = 0.1; P.armL.z = 0.2; P.armL.b = 0.4; P.legL.x = -0.25 * k; P.legR.x = 0.3 * k; };
// a punch down into the floor in front of him
const ground = (k = 1) => (P) => { P.bob = -1.3 * k; P.torso.x = 1.05 * k; P.torso.y = 0.5 * k; P.head.x = -0.6 * k; P.armR.x = -0.75 * k; P.armR.pz = 0.5 * k; P.armR.b = 0.05; P.armL.x = 0.6 * k; P.armL.z = 0.5 * k; P.armL.b = 0.9; P.legL.x = -1.2 * k; P.legR.x = 0.9 * k; P.legL.b = 1.4 * k; P.legR.b = 0.4 * k; };

// ---------- 1: Hundred Fists ----------
// Gets right up close and throws so many punches you only see a blur of fists, then one straight right sends them away.
function stepJabs(m, a, dt, ctx, once) {
  const { fx, mfx, awk, brt, H } = ctx, t = m.t, A = a.pos, f = m.f, s = side(f), W = mfx.spin, T0 = 0.12, TB = 1.32, TC = 1.5, TE = 1.95, BEAT = 0.045, low = awk.low;
  if (!m.T && t < TB) { const n = ctx.find(6.5); if (n) { m.T = n; hold(n, a.yaw + Math.PI); m.p0 = n.pos.clone(); } }
  const T = m.T;
  if (t < TB) {
    if (once('in')) { shade(ctx, a, 0.25, SKY, 0.6); fx.big.dust(A, 4, 1.2, 6, 2.2); ctx.trail(a, 'armR', 0.7, WHITE); ctx.trail2(a, 'armL', 0.7, SKY); }
    if (T) {
      const back = 1.8 * seg(t, T0, TB), n = Math.floor(t / 0.09);
      T.pos.x = m.p0.x + f.x * (back + 0.18 * (n % 2)); T.pos.z = m.p0.z + f.z * (back + 0.18 * (n % 2)); ctx.collide(T.pos); T.pos.y = ctx.ground(T.pos.x, T.pos.z); T.override = rocked(n, 0.9);
      const wx = T.pos.x - f.x * 3.1, wz = T.pos.z - f.z * 3.1, k = 1 - Math.exp(-dt * 20); A.x += (wx - A.x) * k; A.z += (wz - A.z) * k;
    } else { A.x += f.x * 4.5 * dt; A.z += f.z * 4.5 * dt; }
    ctx.collide(A); A.y = ctx.ground(A.x, A.z);
    // the blur: fists everywhere in front of him
    if (t > T0 && tk(m, 'v', low ? 0.07 : 0.035)) {
      const i = m._v, o = V(A.x, A.y + H * rnd(0.48, 0.72), A.z).addScaledVector(s, rnd(-0.9, 0.9)).addScaledVector(f, 1.2), d = f.clone().add(V(rnd(-0.1, 0.1), rnd(-0.08, 0.1), rnd(-0.1, 0.1))).normalize();
      awk.streak(o, d, rnd(3.2, 5), 0.55, 0.11, i % 3 ? WHITE : SKY);
      brt.spark(V(A.x, A.y + H * rnd(0.45, 0.75), A.z).addScaledVector(f, 2.8).addScaledVector(s, rnd(-0.9, 0.9)), rnd(0.7, 1.2), 0.09, STAR);
    }
    if (t > T0 && tk(m, 'gh', 0.22)) W.ghost(a.f, 0.12, WHITE, 0.22);
    if (t > T0 && tk(m, 'd', 0.1)) {
      if (T) { ctx.hit(T, 1, false, a); const p = chest(T, 2.7).addScaledVector(f, -0.9); W.wave(p, f, 0.4, 2.4, 0.16, WHITE, { thick: 0.2 }); ctx.say('hit', 0.5, rnd(1.15, 1.4)); ctx.shake(0.1); if (m._d % 3 === 0) fx.burst(p, 3, 12, SKY, 1); }
      else ctx.say('swing', 0.35, rnd(1.2, 1.5));
    }
    const b = Math.floor(t / BEAT), u = (t / BEAT) % 1; a.override = t < T0 ? blend(REST, jab(1, 0.3), out(t / T0)) : jab(b % 2 ? 1 : -1, Math.sin(Math.PI * u));
    return false;
  }
  if (t < TC) {                                // one breath, right fist back
    if (once('cock')) { ctx.trailEnd(); fx.glow(a.f.hand.R, 0.3, 2.4); ctx.say('swingBig', 0.6, 0.9); }
    a.override = load(ease(seg(t, TB, TC))); if (T) T.override = rocked(1, 1.2); return false;
  }
  if (once('last')) {
    const p = T ? chest(T, 2.8).addScaledVector(f, -1) : V(A.x, A.y + H * 0.6, A.z).addScaledVector(f, 3); ctx.trail(a, 'armR', 1.4, WHITE);
    gust(ctx, p, f, T ? 16 : 10, T ? 1.2 : 0.8); fx.big.impact(p, T ? 8 : 5, 0.3, WHITE);
    if (T) { ctx.hit(T, 6, true, a); thud(ctx, p, f, 2.4); fling(a, T, f, 48, 14, 1.8, ctx); ctx.shake(0.6); } else ctx.say('swingBig', 0.8, 0.8);
  }
  if (t > TC + 0.2 && once('end')) ctx.trailEnd();
  a.override = blend(punch(1), REST, ease(seg(t, TC + 0.18, TE)));
  if (t < TE) return false;
  finish(a, m); return true;
}

// ---------- 2: Plain Punch ----------
// No tricks. A step in, the fist goes back, everything goes quiet for a moment, and one punch sends them across the map.
function stepPlain(m, a, dt, ctx, once) {
  const { fx, mfx, awk, H } = ctx, t = m.t, A = a.pos, f = m.f, W = mfx.spin, T = m.T, T0 = 0.16, TW = 0.6, TE = 1.3;
  if (t < T0) {
    if (once('in')) { shade(ctx, a, 0.25, SKY, 0.6); fx.big.dust(A, 4, 1.2, 6, 2.2); }
    const k = out(t / T0); if (T) { A.x = lerp(m.a0.x, m.p0.x - f.x * 3.3, k); A.z = lerp(m.a0.z, m.p0.z - f.z * 3.3, k); } else { A.x = m.a0.x + f.x * 3 * k; A.z = m.a0.z + f.z * 3 * k; }
    ctx.collide(A); A.y = ctx.ground(A.x, A.z); a.override = blend(REST, load(0.5), k); if (T) T.override = rocked(0, 0.4); return false;
  }
  if (t < TW) {                                // the wind gets pulled in toward his fist
    const u = seg(t, T0, TW); a.override = load(lerp(0.5, 1.1, ease(u))); if (T) T.override = rocked(0, 0.5);
    if (once('pull')) { fx.glow(a.f.hand.R, TW - T0 + 0.1, 3); ctx.say('charge', 0.55, 1.6); }
    if (tk(m, 'in', awk.low ? 0.09 : 0.05)) { const h = V(A.x, A.y + H * 0.55, A.z).addScaledVector(f, -1), w = V(rnd(-1, 1), rnd(-0.4, 0.8), rnd(-1, 1)).normalize(); awk.streak(h.clone().addScaledVector(w, 5), w.clone().negate(), 3.5, 0.25, 0.14, m._in % 2 ? WHITE : SKY); }
    return false;
  }
  if (once('hit')) {
    const p = T ? chest(T, 2.8).addScaledVector(f, -1) : V(A.x, A.y + H * 0.58, A.z).addScaledVector(f, 3.2); ctx.trail(a, 'armR', 2, WHITE);
    mfx.slash(p, m.yaw, 9, 0.05, 0.32, WHITE); gust(ctx, p, f, T ? 26 : 14, T ? 1.6 : 1); fx.big.impact(p, T ? 12 : 6, 0.4, WHITE); mfx.shock(V(A.x, A.y, A.z).addScaledVector(f, 3), 12, 0.35, WHITE); fx.big.dust(A, 6, 2, 10, 3);
    if (T) { ctx.hit(T, 12, true, a); thud(ctx, p, f, 3); ctx.impact(); fling(a, T, f, 74, 10, 2.2, ctx); ctx.hitstop(0.12); ctx.shake(0.9); ctx.flash(0.22); ctx.say('heavy', 1, 0.8); }
    else ctx.say('swingBig', 0.9, 0.75);
  }
  if (T && t < TW + 0.6 && tk(m, 'sc', 0.05)) fx.big.dust(T.pos, 2, 1, 5, 2.4);       // they scrape along the floor
  if (t > TW + 0.25 && once('end')) ctx.trailEnd();
  a.override = blend(punch(1.05), REST, ease(seg(t, TW + 0.3, TE)));
  if (t < TE) return false;
  finish(a, m); return true;
}

// ---------- 3: Gust Shove ----------
// Both palms out at once. A tunnel of wind runs ahead of him and blows everyone in it away.
function stepShove(m, a, dt, ctx, once) {
  const { fx, mfx, awk, H } = ctx, t = m.t, A = a.pos, f = m.f, W = mfx.spin, TS = 0.3, TE = 1.05, L = 20;
  A.copy(m.a0); A.y = ctx.ground(A.x, A.z);
  if (t < TS) { const u = ease(t / TS); a.override = blend(REST, sink(0.55), u); if (once('pull')) { ctx.say('swing', 0.6, 0.8); fx.glow(a.f.hand.R, 0.4, 2.2); fx.glow(a.f.hand.L, 0.4, 2.2); } return false; }
  if (once('push')) {
    const p = V(A.x, A.y + H * 0.55, A.z).addScaledVector(f, 1.8); ctx.say('dash', 1, 0.75); ctx.shake(0.5);
    awk.tunnel(p, m.yaw, L + 4, 3.4, 0.5, SKY); gust(ctx, p, f, L, 1.3); fx.big.impact(p, 7, 0.3, WHITE); mfx.shock(A, 10, 0.3, WHITE); fx.big.dust(A, 8, 2, 12, 3);
    for (const d of near(ctx, a, A, L + 3)) {
      const v = V(d.pos.x - A.x, 0, d.pos.z - A.z), r = v.length() || 1; if ((v.x * f.x + v.z * f.z) / r < 0.55) continue;
      v.divideScalar(r); ctx.hit(d, 7, true, a); thud(ctx, chest(d), v, 1.8, { stop: 0 }); fling(a, d, v.add(f).normalize(), 52, 12, 1.6, ctx);
    }
    ctx.hitstop(0.06);
  }
  a.override = blend(palm(1), REST, ease(seg(t, TS + 0.35, TE)));
  if (t < TE) return false;
  finish(a, m); return true;
}

// ---------- 4: Rising Hook ----------
// Drops low, then an uppercut straight up. They go up so high they're just a twinkle in the sky, then fall back down.
function stepHook(m, a, dt, ctx, once) {
  const { fx, mfx, awk, H } = ctx, t = m.t, A = a.pos, f = m.f, W = mfx.spin, T = m.T, T0 = 0.14, TD = 0.36, TE = 1.45;
  if (t < T0) { const k = out(t / T0); if (T) { A.x = lerp(m.a0.x, m.p0.x - f.x * 2.6, k); A.z = lerp(m.a0.z, m.p0.z - f.z * 2.6, k); } ctx.collide(A); A.y = ctx.ground(A.x, A.z); a.override = blend(REST, sink(0.6), k); if (once('in')) shade(ctx, a, 0.25, SKY, 0.6); if (T) T.override = rocked(0, 0.4); return false; }
  if (t < TD) { a.override = sink(lerp(0.6, 1, ease(seg(t, T0, TD)))); if (once('low')) { fx.glow(a.f.hand.R, 0.35, 2.6); ctx.say('swingBig', 0.6, 1.1); } if (T) T.override = rocked(1, 0.6); return false; }
  if (once('up')) {
    const p = T ? chest(T, 2.2).addScaledVector(f, -0.8) : V(A.x, A.y + H * 0.7, A.z).addScaledVector(f, 1.6); ctx.trail(a, 'armR', 1.6, WHITE);
    awk.fan(A, 9, 0.32, WHITE); fx.ring(A, 8, 0.35, SKY); fx.big.dust(A, 8, 2, 10, 2.8); fx.cracks(A, 0.6);
    for (let i = 0; i < 4; i++) W.wave(V(p.x, A.y + 0.8 + i * 2.2, p.z), UP, 0.6, 3.4 - i * 0.5, 0.36, i % 2 ? SKY : WHITE, { wait: i * 0.05, vel: V(0, 22, 0), thick: 0.24 });
    if (T) { ctx.hit(T, 8, true, a); thud(ctx, p, UP, 2.2); awk.column(T.pos, 1.3, 34, 0.3, WHITE); fling(a, T, V(f.x * 0.06, 0, f.z * 0.06), 3, 86, 2.4, ctx); m.up = T; } else ctx.say('swingBig', 0.7, 1.2);
  }
  // the twinkle once they're right up there
  if (m.up && t > TD + 0.9 && once('star')) { const p = chest(m.up, 2); ctx.awk.star(p, 5, 0.45, WHITE); ctx.brt.spark(p, 2, 0.3, STAR); ctx.say('charge', 0.4, 2); }
  if (t > TD + 0.3 && once('end')) ctx.trailEnd();
  a.override = blend(fistSky(1), REST, ease(seg(t, TD + 0.45, TE)));
  if (t < TE) return false;
  finish(a, m); return true;
}

// ---------- awakening: Serious Gale ----------
// The wind goes still. His head comes up, his eyes catch the light, a black frame and his fist closing in pen lines,
// then all the air he's been holding in goes out at once.
function stepFocus(m, a, dt, ctx, once) {
  const { fx, mfx, awk, brt, H } = ctx, t = m.t, A = a.pos, f = m.f, W = mfx.spin, sd = m.side || 1, g = m.g, at = around(m, m.a0, g), T1 = 1.1, T2 = 2.0, T3 = 2.55, T4 = 3.1, T5 = 4.6, TE = 5.3, low = awk.low;
  A.copy(m.a0); a.yaw = m.yaw; a.spinX = 0;
  if (once('in')) {
    ctx.hud(false); ctx.say('charge', 1, 0.6); fx.ring(A, 12, 0.5, SKY);
    for (const d of near(ctx, a, A, 26)) { const v = toward(A, d.pos); fling(a, d, v, 40, 16, 1.4, ctx); }
  }
  const face = () => { const h = V(); a.f.j.head.getWorldPosition(h); return h; };
  if (t < T1) {                                // the air rushes in and everything goes still
    const u = seg(t, 0, T1); a.override = blend(REST, bow(1), ease(c01(u * 2))); ctx.dim(0.25 * u);
    if (tk(m, 'pf', low ? 0.12 : 0.06)) { const w = rnd(0, TAU), r = rnd(6, 10); awk.puff(A.x + Math.cos(w) * r, g + rnd(0.2, 2.4), A.z + Math.sin(w) * r, -Math.cos(w) * 9, rnd(0, 1.5), -Math.sin(w) * 9, 0.4, rnd(1.2, 2), 0.5, 5, 0.5, 1); }
    if (tk(m, 'rg', 0.36)) W.wave(V(A.x, g + 0.3, A.z), UP, 10, 1.5, 0.36, SKY, { thick: 0.18 });
    film(ctx, m, 'low', at(lerp(10, 7.5, ease(u)), 1.2, 5 * sd), at(0, lerp(3, 3.6, u)), 52, 0, 0.04 * sd); return false;
  }
  if (t < T2) {                                // close on his face. His head comes up and his eyes light
    const u = seg(t, T1, T2); a.override = blend(bow(1), clench(0), ease(c01(u * 1.8))); ctx.dim(0.3);
    if (u > 0.4 && once('eyes')) { const h = face().addScaledVector(f, 0.55); for (const q of [0.22, -0.22]) awk.streak(h.clone().addScaledVector(side(f), q + 0.6).add(V(0, 0.05, 0)), side(f).negate(), 1.2, 0.07, 0.35, WHITE); a.f.auraTarget = 2; ctx.say('charge', 0.8, 1.6); ctx.shake(0.15); }
    if (tk(m, 'wd', low ? 0.1 : 0.05)) { const h = face(); awk.puff(h.x - sd * side(f).x * 4, h.y + rnd(-1, 1), h.z - sd * side(f).z * 4, sd * side(f).x * 14, rnd(-1, 1), sd * side(f).z * 14, 0.3, 0.9, 0.35, 5, 0.4, 0); }
    film(ctx, m, 'eyes', at(lerp(3.6, 3, ease(u)), 4.4, 0.9 * sd), at(0, lerp(4.1, 4.45, ease(u))), lerp(44, 38, u), 0, 0.05 * sd); return false;
  }
  if (t < T4) {                                // black. His fist closing, drawn in white lines, then the background starts rushing
    const u = seg(t, T2, T4), q = seg(t, T2, T3), j = 0.03 * Math.sin(t * 80) * c01((t - T3) / 0.2), h = V(); a.override = clench(1, j); a.f.hand.R.getWorldPosition(h);
    if (once('black')) { ctx.grade(4, 1, 60, { snap: true, p: 1 }); ctx.say('heavy', 0.6, 0.5); }
    if (t < T3) ctx.back(3, h, 60); else { ctx.back(0, h, 60, f.clone().negate()); if (once('rush')) { ctx.say('dash', 0.8, 0.6); ctx.shake(0.3); } }
    if (t > T3 && tk(m, 'ln', low ? 0.06 : 0.03)) { const w = V(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).normalize(); awk.streak(h.clone().addScaledVector(w, 6), w.clone().negate(), 4.5, 0.18, 0.12, WHITE); }
    const s = side(f), cam = V(A.x, g + 3.5, A.z).addScaledVector(s, 1.1 * sd).addScaledVector(f, t < T3 ? lerp(5.2, 4.4, q) : lerp(4.4, 3.4, ease(seg(t, T3, T4)))), aim = V(A.x, g + 3.4, A.z).addScaledVector(f, 1.1);
    film(ctx, m, t < T3 ? 'fist' : 'fist2', cam, aim, t < T3 ? lerp(46, 40, q) : lerp(40, 32, ease(seg(t, T3, T4))), 0, -0.06 * sd); return false;
  }
  if (once('burst')) {                         // and out it all goes
    ctx.grade(0, 0, 60, { snap: true }); ctx.awake(); const p = at(0), c = V(A.x, g + 3, A.z);
    mfx.blast(p, 26, WHITE); mfx.shock(p, 62, 0.8, SKY); mfx.shock(p, 40, 0.6, WHITE); awk.dome(c, 14, 0.5, ICE); awk.column(p, 4.5, 90, 0.7, WHITE); awk.billow(p, 12, 4, 26, 5, 1.2, 5, 4);
    fx.cracks(p, 1.8); awk.rocks(p, 14, 30, 0.7); awk.plates(p, 6, 0.7, 2.5); fx.big.dust(p, 14, 5, 22, 5); for (let i = 0; i < 3; i++) W.wave(c, UP, 2 + i, 22 + i * 8, 0.5, i % 2 ? SKY : WHITE, { wait: i * 0.08, thick: 0.3 });
    mfx.gale(a.f.spin, T5 - T4, 14, ICE); ctx.slam(V(p.x, 0, p.z), 9, 1.4); ctx.flash(0.8); ctx.shake(2); ctx.hitstop(0.12); ctx.say('slam', 1, 0.7);
    for (const d of near(ctx, a, A, 40)) { const v = toward(A, d.pos); fling(a, d, v, 46, 18, 1.6, ctx); }
  }
  const u = seg(t, T4, TE); ctx.dim(0.3 * (1 - u));
  a.override = blend(blend(clench(1), wide(1.1), snap(c01(u * 5))), REST, ease(seg(t, T5 - 0.4, T5 + 0.2)));
  if (tk(m, 'au', 0.3) && t < T5) W.wave(V(A.x, g + 0.4, A.z), UP, 2, 12, 0.45, m._au % 2 ? SKY : WHITE, { thick: 0.2 });
  if (t < T5) film(ctx, m, 'out', at(lerp(15, 26, out(u * 1.4)), lerp(3.5, 8, out(u * 1.4)), 10 * sd), at(0, lerp(4, 5, u)), lerp(70, 62, u), 0, 0);
  else { if (once('back')) ctx.hud(true); ctx.cine(null); }
  if (t < TE) return false;
  finish(a, m); return true;
}

// ---------- awakened 1: Earth Splitter ----------
// Fist over his head, then straight down into the floor. A crack races away from him, throwing the ground up as it goes.
function stepSplit(m, a, dt, ctx, once) {
  const { fx, mfx, awk, H } = ctx, t = m.t, A = a.pos, f = m.f, W = mfx.spin, TP = 0.42, RUN = 0.55, L = 44, TE = TP + RUN + 0.5, g = m.g;
  A.copy(m.a0); A.y = ctx.ground(A.x, A.z);
  if (t < TP) { a.override = blend(REST, fistSky(1), ease(seg(t, 0, TP * 0.8))); if (once('up')) { fx.glow(a.f.hand.R, TP + 0.1, 3); ctx.say('charge', 0.6, 1.2); } return false; }
  if (once('hit')) { const p = V(A.x, g, A.z).addScaledVector(f, 2.4); quake(ctx, p, 0.9); ctx.say('slam', 1, 0.85); m.got = new Set(); }
  const d = 3 + (L - 3) * seg(t, TP, TP + RUN);
  if (t < TP + RUN && tk(m, 'rn', awk.low ? 0.06 : 0.035)) {
    const p = V(A.x, 0, A.z).addScaledVector(f, d); ctx.collide(p); p.y = ctx.ground(p.x, p.z);
    awk.rocks(p, 3, 18, 0.55); fx.debris(p, 3, 0.8); fx.big.dust(p, 2, 1.4, 6, 2.6); fx.cracks(p, 0.65); awk.fan(p, 5, 0.22, ICE); if (m._rn % 2) W.wave(V(p.x, p.y + 0.4, p.z), UP, 0.6, 4.5, 0.26, WHITE, { thick: 0.2 }); ctx.shake(0.18); if (m._rn % 3 === 0) ctx.say('land', 0.6, rnd(0.7, 0.9));
    for (const v of near(ctx, a, p, 4.6)) if (!m.got.has(v)) { m.got.add(v); ctx.hit(v, 14, true, a); thud(ctx, chest(v), UP, 2, { stop: 0 }); fling(a, v, V(f.x * 0.3, 0, f.z * 0.3), 14, 38, 2, ctx); }
  }
  a.override = blend(ground(1), REST, ease(seg(t, TP + 0.4, TE)));
  if (t < TE) return false;
  finish(a, m); return true;
}

// ---------- awakened 2: Slab Toss ----------
// Digs his fingers into the floor, rips up a whole slab of it, lifts it over his head and throws it.
let slabs = null;
function slab(ctx) {
  if (!slabs) {
    const g = new THREE.BoxGeometry(7, 1, 7), mat = new THREE.MeshLambertMaterial({ color: 0x9fa2ab, flatShading: true });
    slabs = [0, 1].map(() => { const s = new THREE.Mesh(g, mat); s.visible = false; s.castShadow = true; ctx.fx.scene.add(s); return { m: s, busy: false }; });
  }
  const s = slabs.find((x) => !x.busy) || slabs[0]; s.busy = true; return s;
}
function stepFlip(m, a, dt, ctx, once) {
  const { fx, mfx, awk, H } = ctx, t = m.t, A = a.pos, f = m.f, s = side(f), TD = 0.4, TL = 0.85, TT = 1.05, MAX = 2.6, g = m.g;
  A.copy(m.a0); A.y = ctx.ground(A.x, A.z);
  const S = m.S || (m.S = slab(ctx)), o = S.m, home = V(A.x, g, A.z).addScaledVector(f, 4);
  const smash = (p) => {                       // it hits something and comes apart
    if (m.hit) return; m.hit = t; o.visible = false; S.busy = false; p.y = Math.max(p.y, ctx.ground(p.x, p.z));
    quake(ctx, p, 1.1); awk.rocks(p, 18, 30, 0.9); fx.debris(p, 20, 1.2); fx.big.dust(p, 10, 3, 14, 3.4); fx.big.impact(V(p.x, p.y + 1.5, p.z), 10, 0.4, WHITE);
    for (const v of near(ctx, a, p, 8)) { const d = toward(p, v.pos); ctx.hit(v, 18, true, a); thud(ctx, chest(v), d, 2.2, { stop: 0 }); fling(a, v, d.lengthSq() ? d : f, 34, 20, 2, ctx); }
  };
  if (t < TD) {                                // fingers in, the floor cracks round a square in front of him
    a.override = blend(REST, sink(1), ease(t / TD)); if (once('dig')) { fx.cracks(home, 1.3); ctx.say('heavy', 0.6, 0.7); ctx.shake(0.3); }
    if (tk(m, 'cr', 0.12)) fx.debris(home, 3, 0.5); return false;
  }
  if (once('rip')) { o.visible = true; fx.big.dust(home, 10, 3, 10, 3); fx.debris(home, 12, 1); awk.rocks(home, 8, 16, 0.6); ctx.slam(V(home.x, 0, home.z), 4, 0.6); ctx.say('slam', 0.9, 0.7); ctx.shake(0.6); }
  if (t < TT) {                                // up it comes, over his head
    const u = ease(seg(t, TD, TL)), w = seg(t, TL, TT), top = V(A.x, g + H + 2.2, A.z).addScaledVector(f, -0.3 * w);
    o.position.lerpVectors(home, top, u); o.position.y += 0.5; o.rotation.set(0, m.yaw, 0); o.rotateX(-1.2 * Math.sin(Math.PI * u) - 0.25 * w);
    a.override = blend(sink(1), carry(1, 0), u); if (w > 0) a.override = (P) => { carry(1, 0)(P); P.torso.x = -0.35 * w; P.bx = -0.12 * w; P.head.x = -0.3 * w; };
    if (tk(m, 'fl', 0.08)) fx.debris(o.position, 2, 0.3); return false;
  }
  if (once('throw')) { m.sv = f.clone().multiplyScalar(58).add(V(0, 7, 0)); m.p = o.position.clone(); ctx.say('swingBig', 1, 0.6); gust(ctx, V(A.x, g + H, A.z).addScaledVector(f, 2), f, 12, 1); fx.big.dust(A, 6, 2, 9, 2.6); }
  if (!m.hit) {
    m.sv.y -= 40 * dt; m.p.addScaledVector(m.sv, dt); o.position.copy(m.p); o.rotateX(9 * dt);
    if (tk(m, 'tr', 0.05)) ctx.awk.streak(m.p.clone(), m.sv.clone().normalize().negate(), 6, 1, 0.2, ICE);
    const hitBody = near(ctx, a, m.p, 4.5).length > 0, gy = ctx.ground(m.p.x, m.p.z), wall = (() => { const q = m.p.clone(); ctx.collide(q); return Math.hypot(q.x - m.p.x, q.z - m.p.z) > 0.2; })();
    if (hitBody || m.p.y < gy + 0.6 || wall || t > MAX - 0.4) smash(m.p.clone());
  }
  a.override = blend(palm(1), REST, ease(seg(t, TT + 0.3, TT + 0.8)));
  if (t < (m.hit ? Math.max(TT + 0.8, m.hit + 0.3) : MAX)) return false;
  if (!m.hit) smash(o.position.clone());
  finish(a, m); return true;
}

// ---------- awakened 3: Gale Barrage ----------
// Rooted to the spot, so many punches that it's a wall of fists coming at them, then one that sends them flying.
function stepStorm(m, a, dt, ctx, once) {
  const { fx, mfx, awk, brt, H } = ctx, t = m.t, A = a.pos, f = m.f, s = side(f), W = mfx.spin, T = m.T, sd = m.side || 1, T0 = 0.22, TB = 2.05, TC = 2.28, TE = 3.1, low = awk.low;
  if (!T) { if (t < 0.4) { a.override = jab(1, Math.sin(Math.PI * t / 0.4)); return false; } finish(a, m); return true; }
  const X = m.X || (m.X = { a: m.a0.clone(), p: m.p0.clone() }), back = 7 * ease(seg(t, T0, TB)), P0 = V(X.p.x + f.x * back, 0, X.p.z + f.z * back); ctx.collide(P0); P0.y = ctx.ground(P0.x, P0.z);
  if (t < TC + 0.05) { T.pos.copy(P0); A.x = P0.x - f.x * 3.2; A.z = P0.z - f.z * 3.2; if (t < T0) { const k = out(t / T0); A.x = lerp(X.a.x, A.x, k); A.z = lerp(X.a.z, A.z, k); } ctx.collide(A); A.y = ctx.ground(A.x, A.z); }
  const mid = V((A.x + T.pos.x) / 2, A.y, (A.z + T.pos.z) / 2), at = (b, y, q = 0) => V(mid.x + f.x * b + s.x * q, mid.y + y, mid.z + f.z * b + s.z * q);
  if (once('in')) { ctx.hud(false); shade(ctx, a, 0.3, SKY, 0.7); ctx.trail(a, 'armR', 1, WHITE); ctx.trail2(a, 'armL', 1, SKY); }
  if (t < TB) {
    const b = Math.floor(t / 0.04), u = (t / 0.04) % 1; a.override = t < T0 ? blend(REST, jab(1, 0.4), out(t / T0)) : jab(b % 2 ? 1 : -1, Math.sin(Math.PI * u), 0.1); T.override = rocked(Math.floor(t / 0.08), 1.1);
    if (t > T0) {
      ctx.back(0, chest(T), 70, f);
      if (tk(m, 'v', low ? 0.04 : 0.02)) for (let i = 0; i < 2; i++) { const o = V(A.x, A.y + H * rnd(0.4, 0.8), A.z).addScaledVector(s, rnd(-1.2, 1.2)).addScaledVector(f, 1), d = f.clone().add(V(rnd(-0.25, 0.25), rnd(-0.15, 0.2), rnd(-0.25, 0.25))).normalize(); awk.streak(o, d, rnd(5, 8), 0.6, 0.12, (m._v + i) % 3 ? WHITE : SKY); }
      if (tk(m, 'sp', low ? 0.08 : 0.045)) brt.spark(chest(T, rnd(1.6, 3.6)).addScaledVector(f, -0.8).addScaledVector(s, rnd(-1, 1)), rnd(0.8, 1.5), 0.1, STAR);
      if (tk(m, 'd', 0.09)) { ctx.hit(T, 1, false, a); ctx.say('hit', 0.5, rnd(1.1, 1.45)); ctx.shake(0.12); }
      if (tk(m, 'wv', 0.16)) W.wave(chest(T, 2.8).addScaledVector(f, -1), f, 0.6, 4.5, 0.22, m._wv % 2 ? SKY : WHITE, { thick: 0.24 });
      if (tk(m, 'gh', 0.2)) W.ghost(a.f, 0.1, WHITE, 0.22);
    }
    film(ctx, m, 'side', at(lerp(-1.5, 1, t / TB), 3.4, 12 * sd), at(0.5, 3), lerp(58, 50, t / TB), 0, 0.04 * sd); return false;
  }
  if (t < TC) { if (once('cock')) { ctx.trailEnd(); fx.glow(a.f.hand.R, 0.35, 3); ctx.say('swingBig', 0.7, 0.85); } a.override = load(ease(seg(t, TB, TC))); T.override = rocked(1, 1.3); ctx.back(0, chest(T), 70, f); film(ctx, m, 'side', at(1, 3.4, 12 * sd), at(0.5, 3), 50); return false; }
  if (once('last')) {
    const p = chest(T, 2.8).addScaledVector(f, -1); ctx.trail(a, 'armR', 2, WHITE); ctx.hit(T, 8, true, a); thud(ctx, p, f, 3.2); ctx.impact(); fling(a, T, f, 76, 16, 2.3, ctx);
    gust(ctx, p, f, 30, 1.8); awk.tunnel(p, m.yaw, 40, 4, 0.5, WHITE); fx.big.impact(p, 14, 0.45, WHITE); mfx.shock(T.pos, 16, 0.4, WHITE); ctx.slowmo(0.3, 0.35); ctx.shake(1.1); ctx.flash(0.3); ctx.say('heavy', 1, 0.75);
  }
  if (t > TC + 0.25 && once('end')) ctx.trailEnd();
  a.override = blend(punch(1.05), REST, ease(seg(t, TC + 0.3, TE)));
  if (t < TE - 0.3) film(ctx, m, 'after', V(A.x - f.x * 8 + s.x * 3 * sd, A.y + 4.5, A.z - f.z * 8 + s.z * 3 * sd), V(A.x + f.x * 12, A.y + 3, A.z + f.z * 12), 60);
  else { if (once('back')) ctx.hud(true); ctx.cine(null); }
  if (t < TE) return false;
  finish(a, m); return true;
}

// ---------- awakened 4: Sky Fall ----------
// One jump and he's so high you can see the whole map. He punches down at it again and again, the air comes down
// like rain, then he follows it down himself.
function stepSky(m, a, dt, ctx, once) {
  const { fx, mfx, awk, brt, H } = ctx, t = m.t, A = a.pos, f = m.f, s = side(f), W = mfx.spin, sd = m.side || 1, g = m.g, low = awk.low;
  const TL = 0.35, TA = 1.25, TR = 2.35, TD = 3.65, TI = 4.1, TE = 5.3, TOP = 150, R = 34;
  const X = m.X || (m.X = (() => { const p = (m.aim && Math.hypot(m.aim.pos.x - m.a0.x, m.aim.pos.z - m.a0.z) < 40 ? m.aim.pos : m.a0.clone().addScaledVector(f, 12)).clone(); ctx.collide(p); p.y = ctx.ground(p.x, p.z); return p; })());
  const at = (b, y, q = 0) => V(X.x + f.x * b + s.x * q, g + y, X.z + f.z * b + s.z * q);
  if (once('in')) ctx.hud(false);
  if (t < TL) { A.copy(m.a0); a.override = blend(REST, sink(1), ease(t / TL)); film(ctx, m, 'crouch', V(A.x - f.x * 9 + s.x * 5 * sd, g + 2, A.z - f.z * 9 + s.z * 5 * sd), V(A.x, g + 3, A.z), 60); return false; }
  if (once('jump')) { const p = m.a0; mfx.blast(p, 16, WHITE); mfx.shock(p, 26, 0.5, SKY); awk.column(p, 2.4, 60, 0.4, WHITE); fx.big.dust(p, 12, 3, 16, 4); fx.cracks(p, 1.3); awk.rocks(p, 10, 26, 0.6); ctx.slam(V(p.x, 0, p.z), 6, 0.9); ctx.shake(1); ctx.say('slam', 1, 0.9); ctx.trail(a, 'legR', 1.4, WHITE); }
  if (t < TA) {                                // straight up past the trees and the walls
    const u = out(seg(t, TL, TA)); A.set(lerp(m.a0.x, X.x, u), lerp(m.a0.y, g + TOP, u), lerp(m.a0.z, X.z, u)); a.yaw = m.yaw; a.override = tuck; a.spinX = -TAU * ease(seg(t, TL, TA));
    if (tk(m, 'sh', 0.05)) { shade(ctx, a, 0.3, SKY, 0.6); awk.streak(V(A.x + rnd(-3, 3), A.y - 4, A.z + rnd(-3, 3)), UP.clone().negate(), 12, 0.4, 0.25, WHITE); }
    film(ctx, m, 'up', V(m.a0.x - f.x * 7 + s.x * 4 * sd, g + 1.5, m.a0.z - f.z * 7 + s.z * 4 * sd), V(A.x, A.y + 2, A.z), lerp(60, 74, u)); return false;
  }
  a.spinX = 0;
  if (t < TR) {                                // up there: the whole map underneath him. He draws his fist back
    const u = seg(t, TA, TR); A.set(X.x, g + TOP + 1.5 * Math.sin(u * Math.PI), X.z); a.yaw = m.yaw; a.spinX = 1.25 * ease(c01(u * 2));
    a.override = blend(tuck, load(1.1), ease(c01(u * 2.5))); if (once('top')) { ctx.trailEnd(); W.wave(V(A.x, A.y + 2, A.z), UP, 1, 9, 0.45, WHITE, { thick: 0.2 }); ctx.say('charge', 0.8, 1.2); ctx.slowmo(0.3, 0.6); }
    if (u > 0.55 && once('glint')) { fx.glow(a.f.hand.R, TR - t + 0.2, 4); brt.spark(V(A.x, A.y + 2, A.z), 2.5, 0.3, STAR); }
    film(ctx, m, 'aerial', V(X.x - f.x * 14, g + TOP + lerp(26, 18, ease(u)), X.z - f.z * 14), V(X.x + f.x * 10, g + TOP * 0.35, X.z + f.z * 10), 80, 0, 0); return false;
  }
  if (t < TD) {                                // punches down at the map. The air comes down like rain
    const u = seg(t, TR, TD), b = Math.floor(t / 0.06), q = (t / 0.06) % 1; A.set(X.x, g + TOP, X.z); a.spinX = 1.25; a.override = pound(b % 2 ? 1 : -1, Math.sin(Math.PI * q));
    if (once('rain')) { ctx.say('dash', 1, 0.6); ctx.trail(a, 'armR', 1.2, WHITE); ctx.trail2(a, 'armL', 1.2, SKY); m.tickN = 0; }
    if (tk(m, 'rn', low ? 0.045 : 0.022)) for (let i = 0; i < (low ? 1 : 2); i++) { const w = rnd(0, TAU), r = R * Math.sqrt(Math.random()), p = V(X.x + Math.cos(w) * r, 0, X.z + Math.sin(w) * r); p.y = ctx.ground(p.x, p.z); const d = p.clone().sub(A), L = d.length(); d.divideScalar(L); awk.streak(A.clone().addScaledVector(d, rnd(2, L - 10)), d, rnd(22, 38), low ? 0.8 : 1.1, 0.24, (m._rn + i) % 3 ? WHITE : SKY); }
    if (tk(m, 'gd', low ? 0.1 : 0.05)) { const w = rnd(0, TAU), r = R * Math.sqrt(Math.random()), p = V(X.x + Math.cos(w) * r, 0, X.z + Math.sin(w) * r); p.y = ctx.ground(p.x, p.z); fx.big.dust(p, 2, 1.4, 6, 2.6); W.wave(V(p.x, p.y + 0.3, p.z), UP, 0.5, 4, 0.25, WHITE, { thick: 0.2 }); if (m._gd % 2) fx.cracks(p, 0.5); ctx.shake(0.2); if (m._gd % 3 === 0) ctx.say('land', 0.6, rnd(0.8, 1.1)); }
    if (tk(m, 'dm', 0.3)) for (const d of near(ctx, a, X, R + 2)) { ctx.hit(d, 2, false, a); d.hurtT = d.hurtMax = 0.35; d.vel.set(0, 0, 0); thud(ctx, chest(d), UP.clone().negate(), 1, { stop: 0 }); }
    if (u < 0.5) film(ctx, m, 'aerial2', V(X.x - f.x * 18 + s.x * 9 * sd, g + TOP + 8, X.z - f.z * 18 + s.z * 9 * sd), V(X.x + f.x * 4, g + TOP - 26, X.z + f.z * 4), 78);
    else film(ctx, m, 'rain', at(-6, 2.5, 18 * sd), at(4, 34), 78, 0, 0.05 * sd);
    return false;
  }
  if (t < TI) {                                // and he comes down after it, head first
    const u = seg(t, TD, TI), k = u * u; A.set(X.x, g + TOP * (1 - k) + 0.5, X.z); a.spinX = Math.PI * 0.98; a.override = plunge(0.2 * Math.sin(t * 50));
    if (once('dive')) { ctx.trailEnd(); ctx.say('dash', 1, 0.7); ctx.trail(a, 'armR', 2, WHITE); }
    if (tk(m, 'mt', 0.03)) { W.ghost(a.f, 0.2, SKY, 0.6); awk.streak(V(A.x + rnd(-1.5, 1.5), A.y + 4, A.z + rnd(-1.5, 1.5)), UP, 14, 0.6, 0.2, WHITE); }
    if (tk(m, 'mr', 0.07)) W.wave(V(A.x, A.y - 1, A.z), UP, 1, 4.5, 0.25, WHITE, { thick: 0.25 });
    film(ctx, m, 'down', at(-8, 2.5, 14 * sd), V(A.x, Math.max(g + 4, A.y), A.z), lerp(72, 62, u)); return false;
  }
  if (once('crash')) {
    ctx.trailEnd(); const p = V(X.x, g, X.z); A.copy(p);
    mfx.shock(p, 74, 0.8, WHITE); mfx.shock(p, 44, 0.6, SKY); mfx.blast(p, 30, ICE); fx.big.impact(V(p.x, g + 2, p.z), 22, 0.7, WHITE); fx.big.craterRocks(p, 18, 8, 15); fx.debris(p, 30, 1.4); fx.cracks(p, 2.4);
    fx.big.dust(p, 16, 7, 26, 6); fx.big.smoke(p, 12, 6, 8); awk.billow(p, 12, 6, 26, 6, 1.3, 2, 4); awk.rocks(p, 20, 36, 1); awk.plates(p, 7, 0.8, 3); awk.dome(V(p.x, g + 3, p.z), 18, 0.5, WHITE); awk.column(p, 6, 100, 0.6, WHITE);
    ctx.slam(V(p.x, 0, p.z), 10, 2); ctx.flash(0.9); ctx.shake(2.6); ctx.hitstop(0.14); ctx.impact(); ctx.slowmo(0.4, 0.4); ctx.say('slam', 1, 0.6);
    for (const d of near(ctx, a, p, R + 4)) { const v = toward(p, d.pos); ctx.hit(d, 22, true, a); fling(a, d, v.lengthSq() ? v : f, 40, 30, 2.2, ctx); }
  }
  const u = seg(t, TI, TE); A.set(X.x, g, X.z); a.spinX = 0; a.yaw = m.yaw;
  a.override = blend(sink(1.1), REST, ease(seg(u, 0.35, 1)));
  if (u < 0.75) film(ctx, m, 'crater', at(lerp(20, 26, u), lerp(7, 10, u), 14 * sd), at(0, 3), 66); else { if (once('back')) ctx.hud(true); ctx.cine(null); }
  if (t < TE) return false;
  finish(a, m); return true;
}

// ---------- his finisher: Last Gale ----------
// Everything goes quiet. One step in, the fist comes back slowly, a single white frame, and they're gone over the horizon.
export function stepGaleFinish(m, a, dt, ctx, once) {
  const { fx, mfx, awk, H } = ctx, t = m.t, A = a.pos, f = m.f, s = side(f), T = m.T, sd = m.side || 1, T0 = 0.24, TW = 0.95, TE = 2.7;
  const at = (b, y, q = 0) => V(m.p0.x + f.x * b + s.x * q, m.g + y, m.p0.z + f.z * b + s.z * q);
  if (once('touch')) { ctx.hud(false); ctx.trailEnd(); T.f.flash(); ctx.hitstop(0.06); ctx.shake(0.4); ctx.say('heavy', 0.8, 1.1); shade(ctx, a, 0.3, SKY, 0.7); }
  if (t < TW) {
    const k = out(seg(t, 0, T0)), u = seg(t, T0, TW); A.x = lerp(m.a0.x, m.p0.x - f.x * 3.2, k); A.z = lerp(m.a0.z, m.p0.z - f.z * 3.2, k); ctx.collide(A); A.y = ctx.ground(A.x, A.z);
    T.pos.copy(m.p0); T.override = rocked(0, 0.6 + 0.3 * u); a.override = blend(REST, load(1.15), ease(u)); ctx.dim(0.7 * u);
    if (t > T0 && once('pull')) { fx.glow(a.f.hand.R, TW - T0 + 0.1, 3.4); ctx.say('charge', 0.6, 1.4); ctx.slowmo(0.5, 0.55); }
    if (t > T0 && tk(m, 'in', awk.low ? 0.08 : 0.04)) { const h = V(A.x, A.y + H * 0.55, A.z).addScaledVector(f, -1), w = V(rnd(-1, 1), rnd(-0.4, 0.8), rnd(-1, 1)).normalize(); awk.streak(h.clone().addScaledVector(w, 6), w.clone().negate(), 4.5, 0.25, 0.14, m._in % 2 ? WHITE : SKY); }
    film(ctx, m, 'over', at(-3.2 - 6, 5.2, 4.4 * sd), at(0.3, 3.2), lerp(50, 40, ease(u)), 0, -0.04 * sd); return false;
  }
  if (once('hit')) {
    const p = chest(T, 2.8).addScaledVector(f, -1); ctx.trail(a, 'armR', 2.4, WHITE); ctx.hit(T, FIN_DMG, true, a); fling(a, T, f, 120, 20, 2.6, ctx);
    ctx.impact(); ctx.grade(4, 1, 60, { snap: true, p: 1 }); thud(ctx, p, f, 3.4); gust(ctx, p, f, 40, 2); awk.tunnel(p, m.yaw, 70, 4.5, 0.6, WHITE); mfx.slash(p, m.yaw, 12, 0.05, 0.4, WHITE); awk.star(p, 9, 0.35, WHITE);
    fx.big.impact(p, 16, 0.5, WHITE); mfx.shock(V(A.x, A.y, A.z).addScaledVector(f, 3), 22, 0.5, WHITE); fx.big.dust(A, 10, 3, 14, 3.4); ctx.shake(1.4); ctx.hitstop(0.14); ctx.flash(0.4); ctx.say('heavy', 1, 0.7);
  }
  if (t > TW + 0.16 && once('clear')) ctx.grade(0, 0, 60, { snap: true });
  if (t < TW + 0.6 && tk(m, 'sc', 0.05)) fx.big.dust(T.pos, 2, 1, 5, 2.4);
  if (t > TW + 0.3 && once('end')) ctx.trailEnd();
  ctx.dim(0.7 * (1 - seg(t, TW, TW + 0.8)));
  a.override = blend(punch(1.05), REST, ease(seg(t, TW + 0.6, TE - 0.2)));
  if (t < TW + 0.75) film(ctx, m, 'side', at(lerp(2, 6, seg(t, TW, TW + 0.75)), 4.6, 13 * sd), V(T.pos.x, Math.max(m.g + 3, T.pos.y + 2), T.pos.z), 62);
  else if (t < TE - 0.35) film(ctx, m, 'gone', V(A.x - f.x * 6 + s.x * 2 * sd, A.y + 4.6, A.z - f.z * 6 + s.z * 2 * sd), V(A.x + f.x * 40, A.y + 6, A.z + f.z * 40), 58);
  else { if (once('back')) ctx.hud(true); ctx.cine(null); }
  if (t < TE) return false;
  finish(a, m); a.pos.y = ctx.ground(a.pos.x, a.pos.z); return true;
}

// someone else's game cancelled a Slab Toss half way: don't leave the slab hanging in the air
export function dropSlab(m) { if (m && m.S) { m.S.m.visible = false; m.S.busy = false; } }

export const GALE_STEP = { jabs: stepJabs, plain: stepPlain, shove: stepShove, hook: stepHook, focus: stepFocus, split: stepSplit, flip: stepFlip, storm: stepStorm, skyfall: stepSky };
