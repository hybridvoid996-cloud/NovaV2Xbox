// Rusty Hook's finishers: what happens when one of his hits would knock someone out. All of them are film shots.
// m.v = 140 + what it was (main.mjs): 0 to 3 = punches, 4 uppercut, 5 dash hit, 6 slam down, 7 to 10 = moves 1 to 4, 12 in the air
//   Line and Sinker   punches, the dash and the slam: reeled in and knocked back out again on the chain, then slammed
//   Hung Out          the uppercut, and anything in the air: hung up high off the hook, and an anchor brings them down
//   Down to the Deep  his moves: the floor turns to sea under them, he drags them under, and the sea throws them out
import { c01, ease, out, lerp, seg, V, TAU, fling, rocked } from './move-util.mjs?v=3';
import { film, blend, REST, rnd, UP, punch, load } from './garoku-kit.mjs?v=1';
import { tk, chest, around } from './rift-kit.mjs?v=3';
import { TEAL, FOAM, SEA, HOOK_FIN_DMG, home, frames, F0, F1, F2, F3, smack, crash, line, inChest, floorAt, windup, throwOut, reel, twirl, heave, slamDown, plant, hung } from './hook-kit.mjs?v=1';

export function stepHookFinish(m, a, dt, ctx, once) { const v = (m.v || 140) - 140; return (v === 4 || v === 12 ? finHang : v >= 7 && v <= 11 ? finDeep : finReel)(m, a, dt, ctx, once); }
const DN = V(0, -1, 0), AH = 4.3;
const open = (m, a, ctx, once) => { if (!once('in')) return; m.gx = ctx.ground(m.p0.x, m.p0.z); ctx.hud(false); ctx.trailEnd(); m.T.f.flash(); ctx.say('heavy', 0.8, 1.1); ctx.say('clank', 0.8, 0.9); };
const kill = (m, a, ctx) => ctx.hit(m.T, HOOK_FIN_DMG, true, a);
const mood = (ctx, k) => { ctx.sea(1); ctx.dim(k); };

// ---------- Line and Sinker ----------
function finReel(m, a, dt, ctx, once) {
  const t = m.t, A = a.pos, f = m.f, T = m.T, sd = m.side || 1, N = 6, IV = 0.26, T0 = 0.35, T1 = T0 + N * IV, T2 = T1 + 0.55, T3 = T2 + 0.32, TE = T3 + 1.7;
  open(m, a, ctx, once); const g = m.gx, X = m.p0, at = around(m, X, g); mood(ctx, t < T3 + 0.3 ? 0.55 : 0.25); a.f.hookHot = 1; const S0 = at(-3.4), near0 = at(-2.1), far0 = at(4.5);
  if (t < T0) { const u = seg(t, 0, T0); A.lerpVectors(m.a0, S0, ease(u)); A.y = ctx.ground(A.x, A.z); a.yaw = m.yaw; T.pos.set(X.x, g, X.z); T.override = rocked(0, 0.8); a.override = blend(REST, windup(1), ease(u)); film(ctx, m, 'in', at(-7.6, 2.8, 4.2 * sd), at(-1.6, 3.2), 50, 0, 0.07 * sd); return false; }
  A.copy(S0); A.y = ctx.ground(A.x, A.z); a.yaw = m.yaw; a.f.hookOut = t < T3;
  if (t < T1) {                               // out on the chain, in to his fist, out again
    const n = Math.min(N - 1, Math.floor((t - T0) / IV)), u = c01((t - T0 - n * IV) / IV), inn = u < 0.5 ? ease(u * 2) : 1 - ease((u - 0.5) * 2), p = V().lerpVectors(far0, near0, inn); p.y = g + 0.4 * Math.sin(Math.PI * inn);
    T.pos.copy(p); T.override = n % 2 ? hung(t) : rocked(n, 1.3); line(ctx, a, 0, inChest(T, A), V(f.x, -0.6, f.z), 0.42, { sag: 0.6 * (1 - inn) });
    a.override = u < 0.5 ? blend(reel(0), reel(1), inn) : n % 2 ? punch(1 - u) : blend(reel(1), (P) => { P.armL.x = -1.6; P.armL.b = 0.05; P.torso.y = -0.7; P.bob = -0.6; }, Math.sin(Math.PI * c01((u - 0.4) * 3)));
    if (u > 0.45 && once('h' + n)) { ctx.hit(T, 1, false, a); smack(ctx, chest(T, 2.4), f, 1.1 + 0.08 * n); ctx.say('clank', 0.6, 1.1); }
    const c = (t - T0) * 1.2 * sd; film(ctx, m, n < 3 ? 'a' : 'b', V(A.x + Math.sin(m.yaw + 1.5 * sd + c) * 10, g + 3 + n * 0.4, A.z + Math.cos(m.yaw + 1.5 * sd + c) * 10), at(-0.5, 3), 58, 0, 0.07 * sd); return false;
  }
  if (t < T2) {                               // up over his head
    const u = ease(seg(t, T1, T2)), p = V(lerp(near0.x, A.x - f.x * 1, u), g + lerp(0, 13, Math.sin(Math.PI * 0.5 * u)), lerp(near0.z, A.z - f.z * 1, u)); T.pos.copy(p); T.override = hung(t); T.spinX = -Math.PI * u; line(ctx, a, 0, inChest(T, A), DN, 0.42, { sag: 0.05 });
    a.override = heave(u); if (once('lift')) { ctx.say('swingBig', 1, 0.7); ctx.say('surge', 0.8, 1); } if (ctx.wfx) ctx.wfx.drops(chest(T), 1, 6, 0.18); film(ctx, m, 'up', at(-9, 1.6, 7 * sd), V(A.x, g + 8, A.z), 62, 0, 0.05 * sd); return false;
  }
  const P = floorAt(ctx, at(2));
  if (t < T3) { const u = seg(t, T2, T3), w = u * u; T.pos.set(lerp(A.x - f.x, P.x, u), lerp(g + 13, P.y, w), lerp(A.z - f.z, P.z, u)); T.spinX = -Math.PI * (1 + u); line(ctx, a, 0, inChest(T, A), DN, 0.42, { sag: 0 }); a.override = slamDown(ease(u)); film(ctx, m, 'down', at(-1, 2, 11 * sd), at(-1, 5), 64, 0, -0.05 * sd); return false; }
  if (once('hit')) { T.spinX = 0; T.pos.y = P.y; m.h = chest(T, 1.4); kill(m, a, ctx); crash(ctx, P, 1.6); smack(ctx, m.h, DN, 3.2); ctx.slowmo(0.35, 0.45); fling(a, T, f, 40, 26, 2.8, ctx); ctx.say('heavy', 1, 0.7); }
  frames(ctx, m, 'a', T3, m.h, [F1, F2, F3]); a.override = blend(slamDown(1), REST, ease(seg(t, TE - 0.9, TE - 0.3)));
  if (t < TE - 0.15) film(ctx, m, 'far', at(lerp(-12, -11, seg(t, T3, TE)), 4.5, 10 * sd), at(8, 3), 62, 0, -0.04 * sd); return home(m, a, ctx, once, t, TE);
}

// ---------- Hung Out ----------
function finHang(m, a, dt, ctx, once) {
  const { hfx, wfx } = ctx, t = m.t, A = a.pos, f = m.f, T = m.T, sd = m.side || 1, T0 = 0.3, T1 = 1.0, T2 = 2.1, T3 = 2.55, TE = T3 + 1.8, TOP = 24, S = 2.2;
  open(m, a, ctx, once); const g = m.gx, X = m.p0, at = around(m, X, g); mood(ctx, t < T3 + 0.3 ? 0.6 : 0.25); a.f.hookHot = 1; const S0 = at(-2.6), hi = at(0, TOP);
  A.copy(t < T0 ? A.lerpVectors(m.a0, S0, ease(seg(t, 0, T0))) : S0); A.y = ctx.ground(A.x, A.z); a.yaw = m.yaw; a.f.hookOut = t > T0 && t < T3;
  if (t < T0) { T.pos.set(X.x, g, X.z); T.override = rocked(0, 0.8); a.override = blend(REST, windup(0.6), ease(seg(t, 0, T0))); film(ctx, m, 'in', at(-7, 2.2, 5 * sd), at(-1, 3), 54, 0, 0.06 * sd); return false; }
  if (t < T1) {                               // the hook goes up under their chin and takes them with it
    const u = out(seg(t, T0, T1)); T.pos.set(X.x, lerp(g, hi.y, u), X.z); T.override = hung(t); line(ctx, a, 0, inChest(T, A, 2.9), UP, 0.42, { sag: 0.1 }); a.override = (P) => { P.armR.x = -3.0 * Math.min(1, u * 3); P.armR.b = 0.02; P.torso.x = -0.35; P.bob = -0.2; P.head.x = -0.5; };
    if (once('up')) { smack(ctx, chest(T, 2), UP, 2); ctx.hit(T, 1, false, a); ctx.say('swingBig', 1, 0.8); wfx.geyser(V(X.x, g, X.z), 3, 10, 0.7); } film(ctx, m, 'up', at(-6, 1.2, 6 * sd), chest(T), 66, 0, 0.06 * sd); return false;
  }
  if (!m.o1) { m.o1 = hfx.anchor(V(X.x, hi.y + 30, X.z), S); ctx.say('rise', 1, 0.5); }
  const o = m.o1;
  if (t < T2) {                               // hanging up there, swinging, while something big comes out of the clouds above them
    const u = seg(t, T1, T2); T.pos.set(X.x + Math.sin(t * 4) * 1.4, hi.y + Math.sin(t * 3) * 0.4, X.z); T.override = hung(t); line(ctx, a, 0, inChest(T, A, 2.9), DN, 0.42, { sag: 0.3 }); o.p.set(X.x, lerp(hi.y + 34, hi.y + 4 + AH * S, ease(u)), X.z); o.hot = u;
    a.override = reel(0.4); if (tk(m, 'cl', 0.5)) ctx.say('clank', 0.6, 1); film(ctx, m, 'hang', V(X.x + f.x * 12 + 9 * sd * f.z, hi.y - 4, X.z + f.z * 12 - 9 * sd * f.x), V(X.x, hi.y + 4, X.z), 64, 0, -0.05 * sd); return false;
  }
  const P = floorAt(ctx, V(X.x, 0, X.z));
  if (t < T3) { const u = seg(t, T2, T3), w = u * u; T.pos.set(X.x, lerp(hi.y, P.y, w), X.z); o.p.set(X.x, lerp(hi.y + 4 + AH * S, P.y + AH * S * 1.15, w), X.z); o.hot = 1; line(ctx, a, 0, inChest(T, A, 2.9), DN, 0.42, { sag: 0 }); a.override = slamDown(ease(u)); film(ctx, m, 'fall', at(-9, 3, 11 * sd), at(0, 8), 70, 0, 0.05 * sd); return false; }
  if (once('hit')) { m.h = V(P.x, P.y + 3, P.z); T.pos.y = P.y; kill(m, a, ctx); crash(ctx, P, 2); smack(ctx, m.h, DN, 3.2); wfx.crown(P, 12, 8, 1, 21); ctx.slowmo(0.35, 0.45); fling(a, T, f, 30, 16, 2.8, ctx); }
  frames(ctx, m, 'a', T3, m.h, [F3, F2, F1]); const q = seg(t, T3 + 0.5, TE - 0.5); o.p.set(P.x, P.y + AH * S * lerp(1.15, -0.2, q * q), P.z); o.hot = 1 - q; if (q >= 1 && once('gone')) { hfx.drop(o); m.o1 = null; }
  a.override = blend(slamDown(1), REST, ease(seg(t, TE - 0.9, TE - 0.3))); if (t < TE - 0.15) film(ctx, m, 'end', at(-13, 5, 9 * sd), at(0, 4), 64, 0, -0.04 * sd); return home(m, a, ctx, once, t, TE);
}

// ---------- Down to the Deep ----------
function finDeep(m, a, dt, ctx, once) {
  const { wfx } = ctx, t = m.t, A = a.pos, f = m.f, T = m.T, sd = m.side || 1, T0 = 0.6, T1 = 1.6, T2 = 2.3, T3 = 2.6, TE = T3 + 1.9;
  open(m, a, ctx, once); const g = m.gx, X = m.p0, at = around(m, X, g); mood(ctx, t < T3 + 0.3 ? 0.65 : 0.25); a.f.hookHot = 1; const S0 = at(-6);
  A.copy(t < 0.3 ? A.lerpVectors(m.a0, S0, ease(seg(t, 0, 0.3))) : S0); A.y = ctx.ground(A.x, A.z); a.yaw = m.yaw; a.f.hookOut = t > 0.3 && t < T2 + 0.2;
  if (t < T3 + 0.4) { wfx.flood(V(X.x, g + 0.15, X.z), 9 * out(seg(t, 0, T0)), 1); wfx.whirl(0, V(X.x, g + 0.25, X.z), lerp(2, 8, seg(t, 0, T1)), t < T2 ? 1 : 0.4); }
  if (t < T0) { T.pos.set(X.x, g, X.z); T.override = rocked(Math.floor(t * 8), 1.2); a.override = blend(REST, throwOut(1), ease(seg(t, 0.1, 0.4))); if (t > 0.3) line(ctx, a, 0, inChest(T, A), V(f.x, -0.7, f.z), 0.42, { sag: 0.3 }); if (once('pool')) { ctx.say('surge', 1, 0.8); wfx.crown(X, 5, 3, 0.6, 15); } film(ctx, m, 'in', at(-10, 3, 6 * sd), at(-2, 2), 56, 0, 0.05 * sd); return false; }
  if (t < T1) {                               // dragged under
    const u = seg(t, T0, T1), d = ease(u) * 2.6; T.pos.set(X.x + Math.sin(t * 6) * 0.3, g - d, X.z + Math.cos(t * 5) * 0.3); T.override = hung(t); line(ctx, a, 0, V(X.x, g + 0.3, X.z), DN, 0.42, { sag: 0.5 }); a.override = blend(throwOut(1), plant(1), ease(c01(u * 3)));
    if (tk(m, 'bb', 0.12)) wfx.drops(V(X.x, g + 0.4, X.z), 4, 9, 0.25, { dir: UP }); if (tk(m, 'bu', 0.4)) ctx.say('bubble', 0.8, rnd(0.7, 1)); film(ctx, m, 'pull', at(4, 6, 7 * sd), at(0, 0), 60, 0, -0.05 * sd); return false;
  }
  if (t < T2) { T.pos.set(X.x, g - 4, X.z); T.override = hung(t); a.override = plant(1); line(ctx, a, 0, V(X.x, g + 0.3, X.z), DN, 0.42, { sag: 0.1, wave: 0.2 * Math.sin(t * 30) }); ctx.shake(0.4); if (once('rum')) ctx.say('rumble', 1, 0.7); film(ctx, m, 'wait', at(-3, 10, -8 * sd), at(0, 0), 64, 0, 0.04 * sd); return false; }
  if (t < T3) { const u = seg(t, T2, T3); a.override = blend(plant(1), heave(1), ease(u)); T.pos.set(X.x, lerp(g - 4, g + 2, u), X.z); film(ctx, m, 'heave', at(-10, 2, 8 * sd), at(0, 6), 66, 0, 0.05 * sd); return false; }
  if (once('hit')) { m.h = V(X.x, g + 4, X.z); kill(m, a, ctx); wfx.geyser(V(X.x, g, X.z), 6, 30, 1.3); wfx.crown(X, 12, 10, 1.1, 21); crash(ctx, X, 1.8, { ring: false }); smack(ctx, m.h, UP, 3); ctx.mfx.shock(X, 40, 0.7, FOAM); ctx.slowmo(0.35, 0.45); fling(a, T, f, 18, 62, 2.8, ctx); ctx.say('splash', 1, 0.5); ctx.say('heavy', 1, 0.6); }
  frames(ctx, m, 'a', T3, m.h, [F0, F2, F1]); a.override = blend(heave(1), REST, ease(seg(t, TE - 0.9, TE - 0.3)));
  if (t < TE - 0.15) film(ctx, m, 'end', at(-14, 3, 10 * sd), at(0, 14), 70, 0, -0.04 * sd); return home(m, a, ctx, once, t, TE);
}
