// Monster Garoku's four moves, his awakening, and the four stronger ones he has while awakened.
// Works like moves.mjs: each step function returns true when the move is over. His finishers are in moves-garoku-finish.mjs.
// The first four keep the player's own camera. The awakened ones get film shots.
import { c01, ease, out, lerp, seg, V, TAU, fling, floor, splash, finish, look, rocked, limp } from './move-util.mjs?v=3';
import { kit, blow, quake, rush, film, open, nose, shade, whiff, blend, keys, REST, snap, pull, rnd, RED, LIT, PINK, WHITE, STAR, UP, hunch, tackle, sink, tuck, plunge, kneeUp, carry, fistSky, load, punch, swipe, heel, round, cast, haul, fours, curl, loom, wide, palm, fold, flat, pinned } from './garoku-kit.mjs?v=1';

// charges = how many times in a row he can use it before it has to recharge. window = how long after he lands the next one has to be pressed
export const GAROKU_MOVES = [
  { kind: 'skull', name: 'Skull Dive', cd: 11, miss: 3, range: 13, floor: true, charges: 3, window: 0.8 },
  { kind: 'grave', name: 'Grave Toss', cd: 12, miss: 3, range: 7, floor: 3, free: true, full: true },
  { kind: 'heel', name: 'Heel Drop', cd: 14, miss: 3, range: 9, air: true },
  { kind: 'lash', name: 'Blood Lash', cd: 13, miss: 4, range: 18, floor: 2 },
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
// Springs way up into the sky off a red burst. Press 1 again up there (or wait) and he comes straight down on them like a red spear,
// throws them across the floor and flips back off them. Three in a row before it recharges, but each one has to be pressed the moment he lands
const turn = (a, b, k) => { const d = ((b - a + Math.PI) % TAU + TAU) % TAU - Math.PI; return a + Math.max(-k, Math.min(k, d)); };
const tk = (m, n, iv) => { const i = Math.floor(m.t / iv); if (m['_' + n] === i) return false; m['_' + n] = i; return true; };
const runP = (c) => (P) => { const q = Math.sin(c), z = Math.cos(c); P.bob = -1 + Math.abs(z) * 0.2; P.torso.x = 0.95; P.torso.y = 0.35; P.head.x = -0.6; P.armR.x = -0.85; P.armR.z = -0.2; P.armR.pz = 0.3; P.armR.b = 0.05; P.armL.x = 1.1; P.armL.z = 0.4; P.armL.b = 0.2; P.legL.x = -0.25 - q * 1.2; P.legR.x = -0.25 + q * 1.2; P.legL.b = 0.5 + 0.8 * Math.max(0, z); P.legR.b = 0.5 + 0.8 * Math.max(0, -z); };
const slamP = (k) => (P) => { carry(1 - k)(P); P.bob = -0.35 - 0.75 * k; P.torso.x = lerp(-0.12, 0.95, k); P.head.x = lerp(-0.3, 0.3, k); P.armL.x = P.armR.x = lerp(-3, -0.9, k); P.armL.z = 0.22 * (1 - k) + 0.1; P.armR.z = -0.22 * (1 - k) - 0.1; P.legL.x = lerp(-0.4, -1, k); P.legL.b = lerp(0.35, 1.2, k); P.legR.x = lerp(0.35, 0.9, k); };
function stepSkull(m, a, dt, ctx, once) {
  const { fx, mfx, awk, brt, ink } = ctx, t = m.t, A = a.pos, W = mfx.spin, f = m.f, T = m.T, TOP = 12, T1 = 0.12, T2 = 0.42, HANG = 0.45, DV = 0.17;
  if (m.re === undefined) m.re = false;
  const g0 = m.a0.y, P = m.P || (m.P = T ? T.pos.clone() : (() => { const p = m.a0.clone().addScaledVector(f, 9); ctx.collide(p); p.y = ctx.ground(p.x, p.z); return p; })());
  const top = m.top || (m.top = V(lerp(m.a0.x, P.x, 0.2) - f.z * 2.5 * (m.side || 1), g0 + TOP, lerp(m.a0.z, P.z, 0.2) + f.x * 2.5 * (m.side || 1)));
  if (T) { if (m.low) { T.lie = 1; T.override = flat; } else if (!m.hitT) T.override = rocked(0); }
  const cam = (d) => eye(m, V((A.x + P.x) / 2, (A.y + P.y) / 2, (A.z + P.z) / 2), d, ctx);
  if (t < T1) { const u = t / T1; A.copy(m.a0); a.override = sink(ease(u)); ink.pool(A, 5 * u, 0.1); cam(17); return false; }
  if (t < T2) {                                // off a red burst, straight up
    if (once('go')) { const p = m.a0.clone(); brt.ball(V(p.x, p.y + 1.2, p.z), 2.4, 0.32, -1, 1.2); W.wave(V(p.x, p.y + 0.5, p.z), UP, 1, 10, 0.36, WHITE, { thick: 0.3 }); W.wave(V(p.x, p.y + 0.5, p.z), UP, 0.6, 7, 0.4, RED, { wait: 0.04 }); fx.big.dust(p, 8, 2, 12, 3); fx.cracks(p, 0.8); fx.debris(p, 8, 0.8); awk.streak(V(p.x, p.y + 1, p.z), UP, 22, 0.9, 0.3, RED); ctx.say('jump', 1, 0.8); ctx.say('rise', 0.8, 1); ctx.shake(0.5); }
    const u = seg(t, T1, T2), k = out(u); A.set(lerp(m.a0.x, top.x, k), lerp(g0, top.y, k), lerp(m.a0.z, top.z, k)); a.spinX = -TAU * ease(u); a.override = tuck; if (tk(m, 'sh', 0.05)) shade(ctx, a, 0.22, RED, 0.6); cam(18 + A.y - g0); return false;
  }
  if (m.dv === undefined) { if (m.re || t > T2 + HANG) { m.dv = t; ctx.say('dash', 1, 0.75); } }
  if (m.dv === undefined) {                    // up there, looking down at them. Press 1 again
    const u = t - T2; A.copy(top); A.y += 0.4 * Math.sin(u * 5) - 0.6 * u; a.spinX = 0; a.yaw = Math.atan2(P.x - A.x, P.z - A.z); a.override = wide(0.7 + 0.15 * Math.sin(u * 6));
    if (tk(m, 'au', 0.14)) shade(ctx, a, 0.25, RED, 0.5); if (tk(m, 'em', 0.08)) fx.burst(V(A.x, A.y + 2.4, A.z), 2, 5, RED, 2); if (once('top')) { W.wave(V(A.x, A.y + 2, A.z), UP, 1, 6, 0.4, WHITE, { thick: 0.15 }); ctx.say('charge', 0.5, 1.4); }
    cam(24); return false;
  }
  const t0 = m.dv, hd = Math.hypot(P.x - top.x, P.z - top.z);
  if (t < t0 + DV) {                           // down like a spear, all red
    const u = seg(t, t0, t0 + DV), k = u * u * 0.7 + u * 0.3, s = V(top.x, top.y, top.z); A.lerpVectors(s, V(P.x, P.y + 0.6, P.z), k); a.spinX = nose(hd, -TOP); a.yaw = Math.atan2(P.x - top.x, P.z - top.z); a.override = plunge(0.2 * Math.sin(t * 50));
    const dir = V(P.x - top.x, P.y - top.y, P.z - top.z).normalize(), p = V(A.x, A.y + 2.4, A.z); brt.comet(p, dir, 2.1, 0.9, 1, -1); if (tk(m, 'st', 0.02)) rush(ctx, p, dir, 2, 12, 2.2);
    if (once('dive')) { W.wave(p, dir, 1, 7, 0.3, WHITE); awk.streak(p, dir, TOP, 1.2, 0.25, RED); } cam(20 + A.y - g0); return false;
  }
  if (once('crash')) {
    m.hitT = t; ctx.trailEnd(); quake(ctx, P, T ? 1.1 : 0.7); const c = V(P.x, P.y + 1.2, P.z); brt.spark(c, 6, 0.24, STAR); fx.burst(c, 26, 26, RED, 6); mfx.blast(P, 12, PINK); fx.ring(P, 10, 0.35, RED); fx.debris(P, 14, 1.1); fx.big.dust(P, 9, 2.4, 13, 3);
    W.wave(V(P.x, P.y + 0.6, P.z), UP, 2, 15, 0.42, WHITE, { thick: 0.35 }); awk.dome(V(P.x, P.y + 1, P.z), 5, 0.25, WHITE);
    if (T) { ctx.hit(T, 9, true, a); blow(ctx, chest(T), f, 2.6); ink.spears(P, 7, 0.4); ink.spears(P, 5, 0.35); awk.plates(P, 3.2, 0.45, 1.6); fling(a, T, f, 22, 18, 2.2, ctx); splash(a, P, 8, 4, T, ctx); ctx.say('slam', 1, 0.8); } else ctx.say('land', 1, 0.8);
  }
  const t1 = t0 + DV, BK = 0.62, TE = t1 + BK + 0.28, B = P.clone().addScaledVector(f, -8); ctx.collide(B); B.y = ctx.ground(B.x, B.z);
  if (t < t1 + BK) { const u = seg(t, t1, t1 + BK); A.set(lerp(P.x, B.x, ease(u)), lerp(P.y, B.y, u) + 9 * Math.sin(Math.PI * u), lerp(P.z, B.z, ease(u))); if (u < 0.6 && tk(m, 'bt', 0.035)) awk.streak(V(A.x, A.y + 0.5, A.z), V(f.x * 0.5, -1, f.z * 0.5).normalize(), 5, 0.3, 0.22, WHITE); a.yaw = Math.atan2(f.x, f.z); a.spinX = lerp(nose(hd, -TOP), -TAU, ease(u)); a.override = blend(tuck, sink(0.9), ease(seg(u, 0.7, 1))); cam(17); return false; }
  if (once('land')) { fx.big.dust(B, 5, 1.2, 6, 2.2); ctx.say('land', 0.6, 1); }
  A.copy(B); a.spinX = 0; a.override = blend(sink(0.9), REST, ease(seg(t, t1 + BK + 0.04, TE))); cam(17); if (t < TE) return false; finish(a, m); return true;
}
const chest = (e, y = 2.9) => V(e.pos.x, e.pos.y + y, e.pos.z);

// ---------- 2: Grave Toss ----------
// Puts his head down and runs them down, wind round his feet. Scoops them up, slams them, picks them up again, jumps and puts them through the floor
function stepGrave(m, a, dt, ctx, once) {
  const { fx, mfx, awk, brt, ink } = ctx, t = m.t, A = a.pos, W = mfx.spin, f = m.f, SP = 46;
  const feet = () => { if (tk(m, 'wr', 0.11)) { W.wave(V(A.x, A.y + 0.4, A.z), UP, 0.8, 3.6, 0.3, WHITE, { thick: 0.18 }); fx.big.dust(A, 2, 1, 7, 2); } if (tk(m, 'gh', 0.06)) shade(ctx, a, 0.2, RED, 0.4); };
  if (!m.hit) {                                // the run: your keys steer it, hands off and it heads for whoever is ahead. Reach someone and he has them
    const TR = 2.6, TE = TR + 0.4, SP = 40; m.glide = true;
    if (once('go')) { W.wave(V(A.x, A.y + 0.5, A.z), UP, 1, 9, 0.35, WHITE, { thick: 0.3 }); W.wave(V(A.x, A.y + 0.5, A.z), UP, 0.6, 6, 0.4, RED, { wait: 0.05 }); fx.big.dust(A, 6, 2, 12, 3); ctx.say('dash', 0.9, 1); ctx.cine(null); }
    if (t < TR) {
      if (m.at) { const k = 1 - Math.exp(-dt * 14); A.x += (m.at.x - A.x) * k; A.z += (m.at.z - A.z) * k; a.yaw = turn(a.yaw, m.at.yaw, dt * 14); }
      else {
        const s = ctx.steer ? ctx.steer() : null; if (s === null && ctx.find && tk(m, 'fd', 0.2)) m.go = ctx.find(40, 3); const G = m.go, go = G && !G.ko && !G.locked ? Math.atan2(G.pos.x - A.x, G.pos.z - A.z) : null;
        if (s !== null) a.yaw = turn(a.yaw, s, dt * 7); else if (go !== null && Math.cos(go - a.yaw) > 0) a.yaw = turn(a.yaw, go, dt * 4);
        const v = SP * out(c01(t / 0.25)); a.vel.set(Math.sin(a.yaw) * v, 0, Math.cos(a.yaw) * v); A.x += a.vel.x * dt; A.z += a.vel.z * dt; ctx.collide(A);
      }
      f.set(Math.sin(a.yaw), 0, Math.cos(a.yaw)); m.yaw = a.yaw; A.y = ctx.ground(A.x, A.z); m.c = (m.c || 0) + dt * 26; a.override = runP(m.c); feet(); if (tk(m, 'ln', 0.04)) rush(ctx, V(A.x, A.y + 2.4, A.z), f, 2, 9, 1.4);
      if (!m.at && t > 0.08 && ctx.find) { const T = ctx.find(3.6, 3); if (T) { a.vel.set(0, 0, 0); m.next = T; return true; } }
      return false;                            // the camera stays yours while you run
    }
    const u = seg(t, TR, TE), v = 14 * (1 - u); A.x += Math.sin(a.yaw) * v * dt; A.z += Math.cos(a.yaw) * v * dt; ctx.collide(A); A.y = ctx.ground(A.x, A.z); a.override = blend(runP(m.c), REST, ease(u)); if (tk(m, 'sk', 0.06)) fx.big.dust(A, 2, 1, 6, 2);
    if (t < TE) return false; a.vel.set(0, 0, 0); finish(a, m); return true;
  }
  if (!m.T) { finish(a, m); return true; }
  const { T, g, d0, at, put, tick, chest: ch } = K(m, a, ctx), UPY = 6.2, TR = Math.max(0.2, (d0 - 2.4) / SP), TL = TR + 0.24, TS = TL + 0.14, TL2 = TS + 0.3, TJ = TL2 + 0.3, TS2 = TJ + 0.16, TE = TS2 + 0.55;
  eye(m, mid(a, T), 17, ctx); if (m.ay === undefined) m.ay = Math.max(0, T.pos.y - g);      // still bouncing: taken from that height
  if (t < TR) { const u = t / TR; put(a, lerp(-d0, -2.2, u)); a.override = runP(t * 28); if (m.lay) { T.lie = lerp(m.l0, 1, ease(c01(t / 0.15))); T.override = flat; } else T.override = rocked(0); feet(); if (once('go')) { ctx.say('dash', 0.9, 1); W.wave(V(A.x, A.y + 0.5, A.z), UP, 1, 6, 0.3, WHITE, { thick: 0.25 }); } if (tick('ln', 0.03)) rush(ctx, ch(a), f, 2, 9, 1.4); return false; }
  if (once('grab')) { ctx.hit(T, 3, false, a); blow(ctx, ch(T), f, 1.6); ctx.say('heavy', 0.7, 1.1); }
  const over = (y = UPY) => { T.pos.set(A.x, A.y + y, A.z); T.yaw = m.yaw + Math.PI / 2; T.spinX = -Math.PI / 2; T.override = flat; };
  if (t < TL) { const u = ease(seg(t, TR, TL)); put(a, lerp(-2.2, -0.6, u)); a.override = blend(runP(TR * 28), carry(1), u); put(T, lerp(0, -0.6, u), lerp(m.ay, UPY, u)); T.spinX = -Math.PI / 2 * u; if (m.lay) T.lie = 1 - u; T.override = flat; return false; }      // off the floor: already flat, so he just lifts them
  if (m.lay && once('up')) T.lie = 0;
  if (t < TS) { const u = seg(t, TL, TS), k = u * u; put(a, -0.6); a.override = slamP(pull(u)); put(T, lerp(-0.6, 2, k), lerp(UPY, 0.3, k)); T.spinX = -Math.PI / 2; T.override = flat; if (once('dn')) ctx.say('swingBig', 1, 0.8); return false; }
  if (once('slam1')) { const p = at(2), c = at(2, 1.4); ctx.hit(T, 5, false, a); quake(ctx, p, 0.9, { flash: 0.1 }); blow(ctx, c, UP, 2.6, { rate: 0.8 }); brt.spark(c, 5, 0.22, STAR); ink.spears(p, 5, 0.3); fx.burst(c, 22, 24, RED, 6); W.wave(V(p.x, p.y + 0.5, p.z), UP, 1, 9, 0.32, WHITE, { thick: 0.3 }); fx.cracks(p, 1); fx.debris(p, 10, 0.9); ctx.say('slam', 0.9, 0.9); }
  if (t < TL2) { const u = ease(seg(t, TS + 0.06, TL2)); put(a, -0.6); a.override = blend(slamP(1), carry(1), u); put(T, lerp(2, -0.6, u), lerp(0.3, UPY, u)); T.spinX = -Math.PI / 2; T.override = flat; return false; }
  if (t < TJ) { const u = seg(t, TL2, TJ); put(a, lerp(-0.6, 0.6, u), 7 * out(u)); a.override = carry(1); over(); if (once('jump')) { ctx.say('jump', 1, 0.8); fx.big.dust(A, 6, 1.6, 9, 2.6); W.wave(V(A.x, A.y + 0.5, A.z), UP, 1, 7, 0.32, RED); } return false; }
  if (t < TS2) { const u = seg(t, TJ, TS2), k = u * u; put(a, lerp(0.6, 1, u), 7 * (1 - k)); a.override = slamP(pull(u)); put(T, lerp(0.6, 3.2, k), lerp(7 + UPY, 0.3, k)); T.spinX = -Math.PI / 2; T.override = flat; if (tick('dl', 0.02)) rush(ctx, ch(T), V(f.x * 0.4, -1, f.z * 0.4).normalize(), 2, 10, 2.4); return false; }
  if (once('slam2')) {
    const p = at(3.2), c = at(3.2, 1.6); T.spinX = 0; ctx.hit(T, 11, true, a); quake(ctx, p, 1.3, { flash: 0.15 }); blow(ctx, c, UP, 3.2, { rate: 0.7 }); awk.plates(p, 3.6, 0.85, 3); fx.ring(p, 13, 0.4, RED); mfx.blast(p, 14, PINK); fx.big.dust(p, 12, 3, 16, 4); fx.debris(p, 18, 1.2); ink.spears(p, 6, 0.36);
    if (!T.ko) fling(a, T, f, 14, 14, 2, ctx); else fling(a, T, f, 18, 22, 2.2, ctx); splash(a, p, 7, 4, T, ctx); ctx.shake(1); ctx.say('slam', 1, 0.75);
  }
  put(a, 1); a.override = blend(slamP(1), REST, ease(seg(t, TS2 + 0.15, TE))); if (t < TE) return false; finish(a, m); return true;
}

// ---------- 3: Heel Drop ----------
// On the ground: one kick, and they go sliding off across the floor in a line of dust.
// In the air (use it while jumping): spinning kicks on the way down, then his heel puts them in the floor
function stepHeel(m, a, dt, ctx, once) {
  if (!m.T) return whiff(m, a, ctx, once); const { T, f, g, d0, at, put, tick, chest: ch } = K(m, a, ctx), { fx, mfx, awk, brt, ink } = ctx, t = m.t, A = a.pos, W = mfx.spin;
  if (!m.air) {
    const T1 = 0.2, T2 = 0.95, TE = 1.2, L = 30; eye(m, t < T1 ? mid(a, T) : V((A.x + T.pos.x) / 2, 0, (A.z + T.pos.z) / 2), 18 + 8 * c01((t - T1) / 0.5), ctx);
    if (t < T1) { const u = seg(t, 0, T1); put(a, lerp(-d0, -2.4, out(c01(u * 1.6)))); a.override = blend(load(1, 0.2), round(1, 0.2), ease(seg(u, 0.5, 1))); T.override = rocked(0); if (once('go')) ctx.say('dash', 0.6, 1.1); return false; }
    if (once('kick')) { const p = ch(T, 2.6); ctx.hit(T, 24, true, a); ctx.hitstop(0.06); blow(ctx, p, f, 2.6); awk.dome(p, 4, 0.25, WHITE); W.wave(p, f, 1, 8, 0.3, WHITE, { thick: 0.3 }); mfx.slash(V(A.x, A.y + 2.6, A.z), m.yaw, 6, 0.2, 0.24, WHITE); brt.spark(p, 4, 0.2, STAR); ctx.shake(0.8); ctx.say('heavy', 1, 0.85); ctx.trail(a, 'legR', 2); }
    put(a, -2.4); a.override = blend(round(1, 1), REST, ease(seg(t, T2 - 0.2, TE)));
    if (t < T2) { const u = seg(t, T1, T2), k = out(u); put(T, L * k, 1.6 * Math.sin(Math.PI * c01(u * 2.2)) * (1 - u)); T.override = limp; T.lie = c01(u * 3); T.spinX = -0.5 - 3 * k; T.yaw = m.yaw + Math.PI;
      if (tick('tr', 0.03)) { const p = at(L * k, 0.3); fx.big.dust(p, 3, 1.2, 8, 2.6); ink.scraps(p, 2, 10, 0.6, UP); if (m._tr % 3 === 0) fx.cracks(p, 0.5); } return false; }
    if (once('stop')) { ctx.trailEnd(); T.spinX = 0; if (!T.ko) floor(a, T, ctx); else fling(a, T, f, 6, 8, 1.5, ctx); fx.big.dust(T.pos, 5, 1.6, 8, 2.6); }
    if (t < TE) return false; finish(a, m); return true;
  }
  // in the air
  const y0 = m.y0a === undefined ? (m.y0a = Math.max(3, A.y - g)) : m.y0a, KT = [0.1, 0.27, 0.44], T2 = 0.6, T3 = 0.78, T4 = 0.92, T5 = 1.25, TE = 1.5, H = y0 + 2.5;
  eye(m, mid(a, T), 18 + 3 * Math.sin(Math.PI * seg(t, 0, T4)), ctx);
  if (t < T2) {
    const n = t < KT[0] ? -1 : t < KT[1] ? 0 : t < KT[2] ? 1 : 2, q = n % 2 ? -1 : 1, u = seg(t, 0, T2), y = lerp(y0, H, out(u));
    put(a, lerp(-Math.min(d0, 4), -1.9, out(c01(u * 3))), y - 0.4); put(T, 0.5 * u, n < 0 ? lerp(0, y, out(seg(t, 0, KT[0]))) : y); T.override = limp; T.spinX = -0.3 - 0.2 * (n + 1);
    const k0 = n < 0 ? 0 : KT[n], w = seg(t, k0, k0 + 0.17); a.yaw = m.yaw + TAU * ease(w) * -q; a.override = round(-q, ease(seg(w, 0.4, 1)));
    if (n >= 0 && n !== m.n) { m.n = n; const p = ch(T, 2.6); ctx.hit(T, 4, false, a); ctx.hitstop(0.04); blow(ctx, p, V(f.x, 0.3, f.z).normalize(), 1.6 + 0.3 * n); W.wave(V(A.x, A.y + 2.6, A.z), UP, 1.5, 7, 0.28, WHITE, { thick: 0.22 }); mfx.slash(V(A.x, A.y + 2.8, A.z), m.yaw, 5.6, 0.4 * q, 0.24, n % 2 ? WHITE : RED); if (n === 0) { brt.spark(p, 3, 0.2, STAR); ctx.trail(a, 'legR', 2.2); } ctx.say('swing', 0.8, 0.9 + 0.1 * n); }
    if (tick('sh', 0.07)) shade(ctx, a, 0.2, RED, 0.6); return false;
  }
  a.yaw = m.yaw;
  if (t < T3) { const u = seg(t, T2, T3); put(T, 0.5, H); T.override = limp; put(a, lerp(-1.9, -0.2, u), H + 3.2 * Math.sin(Math.PI * u * 0.8)); a.spinX = TAU * ease(u); a.override = blend(tuck, heel(1, 0), ease(seg(u, 0.5, 1))); if (once('over')) ctx.say('swingBig', 0.9, 0.8); return false; }
  a.spinX = 0;
  if (t < T4) {                                // the heel, all the way down
    const v = seg(t, T3, T4), k = v * v * 0.5 + v * 0.5, yy = lerp(H, 0, k), d = V(f.x * 0.2, -1, f.z * 0.2).normalize();
    if (once('heel')) { const p = ch(T, 3.4); ctx.hit(T, 4, false, a); blow(ctx, p, d, 2.4); brt.spark(p, 5, 0.22, STAR); mfx.slash(V(A.x, A.y + 1, A.z), m.yaw, 7, 1.5, 0.28, RED); awk.streak(p, d, H, 0.8, 0.22, RED); ctx.say('dash', 0.9, 0.7); }
    put(T, lerp(0.5, 1.2, k), yy); T.spinX = lerp(-0.6, -Math.PI / 2, v); T.override = fold; put(a, lerp(-0.2, 0.6, k), yy + lerp(3, 2.2, k)); a.override = blend(heel(1, 0), heel(1, 1), snap(c01(v * 2.5))); if (tick('ln', 0.02)) rush(ctx, ch(T, 2), d, 3, 14, 3); return false;
  }
  if (once('crash')) { ctx.trailEnd(); const p = at(1.2); quake(ctx, p, 1.1, { flash: 0.12 }); ctx.hit(T, 8, true, a); T.spinX = 0; brt.ball(V(p.x, p.y + 1, p.z), 2.6, 0.3, -1, 1); awk.claws(V(p.x, p.y + 0.4, p.z), 0.4, 7, 0.6, 0.35, 3, 1, RED); ink.spears(p, 5, 0.34); fx.ring(p, 11, 0.36, RED); fx.debris(p, 12, 1); if (!T.ko) floor(a, T, ctx); else fling(a, T, f, 10, 18, 2, ctx); splash(a, p, 8, 4, T, ctx); ctx.say('slam', 1, 0.8); }
  if (t < T5) { const v = seg(t, T4, T5); put(a, lerp(0.6, -2.5, ease(v)), lerp(2.2, 0, v) + 4 * Math.sin(Math.PI * v)); a.spinX = -TAU * ease(v); a.override = blend(tuck, sink(0.9), ease(seg(v, 0.7, 1))); return false; }
  if (once('land')) { fx.big.dust(A, 5, 1.2, 6, 2.2); ctx.say('land', 0.6, 0.95); } a.spinX = 0; put(a, -2.5); a.override = blend(sink(0.9), REST, ease(seg(t, T5 + 0.04, TE))); if (t < TE) return false; finish(a, m); return true;
}

// ---------- 4: Blood Lash ----------
// The black cloth shoots out and wraps them. Yanked in, then swung up over his head into the floor behind him, and back over into the floor in front
function stepLash(m, a, dt, ctx, once) {
  if (!m.T && m.guarded && m.aim) {            // they had their guard up: the cloth smacks into it and whips back
    const t = m.t, h = a.f.hand.R.getWorldPosition(V()), G = m.aim.pos, q = V(G.x - m.f.x * 1.1, G.y + 3, G.z - m.f.z * 1.1), k = out(seg(t, 0.1, 0.2)) * (1 - ease(seg(t, 0.24, 0.46)));
    a.override = blend(cast(c01(t / 0.16)), REST, ease(seg(t, 0.4, 0.65))); if (k > 0.03) { const e = h.clone().lerp(q, k); if (t > 0.22) e.y += 2.6 * Math.sin(Math.PI * seg(t, 0.22, 0.46)); ctx.ink.ribbon(0, h, e, 0.6, t > 0.22 ? 2.2 : 0.8); }
    if (once('go')) ctx.say('swingBig', 0.9, 1.2); if (t > 0.2 && once('guard')) { ctx.mfx.spin.wave(q, m.f, 0.8, 5, 0.26, WHITE); ctx.brt.spark(q, 3, 0.18, STAR); ctx.guarded(m.aim, a); }
    if (t < 0.65) return false; finish(a, m); return true;
  }
  if (!m.T) {                                  // nothing there to catch: the cloth cracks in the air
    const t = m.t, k = out(seg(t, 0.05, 0.2)) * (1 - ease(seg(t, 0.26, 0.5))), h = a.f.hand.R.getWorldPosition(V()); a.override = blend(cast(c01(t / 0.16)), REST, ease(seg(t, 0.35, 0.55))); if (k > 0.03) ctx.ink.ribbon(0, h, V(a.pos.x + m.f.x * (2 + 14 * k), a.pos.y + 3, a.pos.z + m.f.z * (2 + 14 * k)), 0.5, 1.6); if (once('go')) ctx.say('swingBig', 0.8, 1.3); if (t > 0.2 && once('snap')) { const p = V(a.pos.x + m.f.x * 26, a.pos.y + 3, a.pos.z + m.f.z * 26); ctx.brt.spark(p, 2.6, 0.18, STAR); ctx.say('hit', 0.6, 1.4); } if (t < 0.55) return false; finish(a, m); return true;
  }
  const { T, f, g, d0, at, put, tick, chest: ch } = K(m, a, ctx), { fx, mfx, awk, brt, ink } = ctx, t = m.t, A = a.pos, W = mfx.spin, B = -Math.min(d0, 30), T1 = 0.13, T2 = 0.25, T3 = 0.33, T4 = 0.52, TA = 0.94, TB = 1.06, TC = 1.46, TE = 1.95, h = a.f.hand.R.getWorldPosition(V()), R = 8.5;
  eye(m, V(lerp(A.x, T.pos.x, 0.5), (A.y + T.pos.y) / 2, lerp(A.z, T.pos.z, 0.5)), 20, ctx); put(a, B);
  if (m.ay === undefined) { m.ay = m.low ? 0 : Math.max(0, T.pos.y - g); m.air = m.ay > 1; if (T.vel) T.vel.set(0, 0, 0); m.ap = T.pos.clone(); }      // knocked flying: caught where they are, in the air
  if (m.air && t < T3) { T.pos.copy(m.ap); T.pos.y += 0.3 * Math.sin(t * 9); T.override = limp; T.spinX = -0.4; }
  if (t < T3) {
    const k = out(seg(t, T1, T2)), q = m.low ? at(0, 0.7) : ch(T); a.override = cast(ease(seg(t, 0, T2))); if (m.low) { T.lie = 1; T.override = flat; } if (once('go')) ctx.say('swingBig', 0.9, 1.2); if (t > T1) ink.ribbon(0, h, h.clone().lerp(q, k), 0.6, 1.5 * (1 - 0.6 * k));
    if (t > T2) { if (!m.low && !m.air) T.override = rocked(1); if (once('catch')) { ctx.hit(T, 2, false, a); blow(ctx, q, f, 1.2); W.wave(q, f, 3, 0.8, 0.22, RED); brt.spark(q, 2.4, 0.18, STAR); } } return false;
  }
  const sd = m.side || 1, arc = (p0, p1, k) => { const d = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]); return [lerp(p0[0], p1[0], k), Math.sin(Math.PI * k) * (d * 0.45 + 3), lerp(p0[1], p1[1], k)]; }, S0 = [B + 3, 0], S1 = [B + 1.5, -R * sd], S2 = [B + R * 0.85, R * 0.6 * sd];
  if (t < T4) {                                // yanked in through the air
    const u = seg(t, T3, T4), k = pull(u) * 0.7 + u * 0.3; put(T, lerp(0, B + 3, k), 3 * Math.sin(Math.PI * u) + (m.ay + 1) * (1 - k) + 2.2 * k); T.override = fold; T.lie = m.low ? 1 - out(c01(u * 2)) : 0; T.spinX = 0.6 * u; a.override = haul(out(u)); ink.ribbon(0, h, ch(T), 0.6, 0.5);
    if (m.low && once('up')) { const p = at(0); fx.big.dust(p, 8, 2, 10, 3); fx.debris(p, 10, 0.8); fx.cracks(p, 0.8); ctx.say('rise', 0.8, 1); }
    if (once('pull')) ctx.say('dash', 0.9, 1.2); if (tick('ln', 0.03)) rush(ctx, ch(T), f.clone().negate(), 2, 10, 1.8); return false;
  }
  const crash = (p, n) => { const q = T.pos.clone(); quake(ctx, q, 0.85 + 0.3 * n, { flash: 0.1 }); fx.ring(q, 9 + 3 * n, 0.36, RED); fx.big.dust(q, 8 + 4 * n, 2.4, 12, 3); fx.debris(q, 10 + 6 * n, 1); fx.cracks(q, 1); blow(ctx, V(q.x, q.y + 1.2, q.z), UP, 2.2 + n, { rate: 0.8 }); ctx.say('slam', 0.9 + 0.1 * n, 0.85 - 0.1 * n); ctx.shake(0.7 + 0.4 * n); };
  if (t < TA) {                                // up over his head and into the floor behind him
    const u = seg(t, T4, TA), k = pull(u) * 0.75 + u * 0.25, [b, y, q] = arc(S0, S1, k); put(T, b, y, q); a.yaw = m.yaw - 0.9 * sd * k; T.override = flat; T.spinX = -0.6 - Math.PI * k; T.lie = 0; a.override = blend(haul(1), fistSky(1), Math.sin(Math.PI * k));
    ink.ribbon(0, h, ch(T, 2.6), 0.6, 0.4); if (once('sw1')) ctx.say('swingBig', 1, 0.8); if (u > 0.2 && tick('ln', 0.025)) awk.streak(ch(T), V(0, -1, 0), 7, 0.5, 0.22, m._ln % 2 ? RED : WHITE); return false;
  }
  if (once('f1')) { ctx.hit(T, 5, false, a); crash(T.pos, 0); }
  if (t < TB) { put(T, S1[0], 0.3, S1[1]); a.yaw = m.yaw - 0.9 * sd; T.override = flat; T.spinX = -Math.PI / 2; a.override = blend(fistSky(0.5), haul(1), seg(t, TA, TB)); ink.ribbon(0, h, ch(T, 1.2), 0.6, 0.6); return false; }
  if (t < TC) {                                // and back over the top into the floor in front
    const u = seg(t, TB, TC), k = pull(u) * 0.75 + u * 0.25, [b, y, q] = arc(S1, S2, k); put(T, b, y, q); a.yaw = m.yaw + lerp(-0.9, 0.5, ease(k)) * sd; T.override = flat; T.spinX = -Math.PI / 2 + Math.PI * k; a.override = blend(haul(1), fistSky(1), Math.sin(Math.PI * k));
    ink.ribbon(0, h, ch(T, 2.6), 0.6, 0.4); if (once('sw2')) { ctx.say('swingBig', 1, 0.7); ctx.trail(a, 'armR', 2); } if (u > 0.2 && tick('ln', 0.025)) awk.streak(ch(T), V(0, -1, 0), 8, 0.6, 0.24, m._ln % 2 ? RED : WHITE); return false;
  }
  if (once('f2')) { ctx.trailEnd(); const p = T.pos.clone(); T.spinX = 0; ctx.hit(T, 8, true, a); crash(p, 1); awk.plates(p, 3.4, 0.8, 2.6); brt.ball(V(p.x, p.y + 1.4, p.z), 3, 0.35, -1, 1); fling(a, T, f, 12, 14, 2, ctx); splash(a, p, 8, 5, T, ctx); }
  a.yaw = m.yaw + 0.5 * sd * (1 - ease(seg(t, TC + 0.1, TE))); a.override = blend(haul(1), blend(sink(0.6), REST, ease(seg(t, TC + 0.15, TE))), ease(seg(t, TC, TC + 0.14))); if (t < TE) return false; finish(a, m); return true;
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
    if (once('boom')) { ctx.slowmo(0.35, 0.4); const p = at(B); ink.spears(p, 12, 0.6); brt.ball(at(B, 4), 3.2, 0.5, -1, 1.1); quake(ctx, p, 1.2, { flash: 0.3 }); mfx.blast(p, 24, PINK); awk.billow(p, 4, 2, 10, 3, 0.9, 1, 2); ctx.say('slam', 1, 0.7); ctx.shake(1.4); ctx.hitstop(0.1); hit(6, true); if (ctx.gfx) ctx.gfx.mark(T, a, 60); if (!T.ko) floor(a, T, ctx); else fling(a, T, f, 30, 30, 2.4, ctx); splash(a, p, 10, 4, T, ctx); }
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
  if (m.T && ctx.gfx && once('gal') && ctx.gfx.marked(m.T, a)) m.galaxy = m.T;      // Death Mark was on them: this unlocks Galaxy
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
