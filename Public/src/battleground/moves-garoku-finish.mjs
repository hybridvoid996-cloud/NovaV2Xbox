// Monster Garoku's finishers. Same idea as moves-finish.mjs, all his own. In the game they are numbered from 20:
//   20 M1        Dragged         face first along the floor, then torn off it
//   21 M2        Broken          up, caught overhead, down across his knee
//   22 M3        Pinwheel        kicked round and round on the spot until the heel stops them
//   23 M4        Through         one claw, straight through
//   24 uppercut  Yo-yo           tied to the black cloth: up, floor, up, floor
//   25 dash      Run Through     four passes too quick to see, then it all lands
//   26 slam      Stomped         again, again, and once more from the clouds
//   27 move 1    Three Dives     each one from higher up
//   28 move 2    Buzzsaw         spun until it is a storm, then punched out of it
//   29 move 3    Moon Heel       kicked up to the sky, one heel all the way down
//   30 move 4    Ragdoll         the cloth: left, right, left, round and over
//   31 a tree, post or wall close behind them   Nailed To It
import { c01, ease, out, lerp, seg, V, TAU, fling, splash, finish, rocked, limp } from './move-util.mjs?v=3';
import { kit, blow, palm, quake, rush, film, nose, shade, blend, keys, REST, snap, pull, rnd, RED, LIT, PINK, WHITE, STAR, UP, hunch, tackle, sink, tuck, plunge, kneeUp, carry, fistSky, load, punch, swipe, heel, round, cast, haul, loom, wide, fold, flat, pinned } from './garoku-kit.mjs?v=1';

const END = [2.6, 2.6, 2.5, 2.75, 2.9, 2.6, 2.75, 3.1, 4.3, 2.7, 2.95, 3.15, 3.5], DMG = 26, down = V(0, -1, 0);
const run = (c) => (P) => { const q = Math.sin(c), z = Math.cos(c); P.bob = -1 + Math.abs(z) * 0.2; P.torso.x = 0.95; P.torso.y = 0.35; P.head.x = -0.6; P.armR.x = -0.85; P.armR.z = -0.2; P.armR.pz = 0.3; P.armR.b = 0.05; P.armL.x = 1.1; P.armL.z = 0.4; P.armL.b = 0.2; P.legL.x = -0.25 - q * 1.2; P.legR.x = -0.25 + q * 1.2; P.legL.b = 0.5 + 0.8 * Math.max(0, z); P.legR.b = 0.5 + 0.8 * Math.max(0, -z); };
const slamP = (k) => (P) => { carry(1 - k)(P); P.bob = -0.35 - 0.75 * k; P.torso.x = lerp(-0.12, 0.95, k); P.head.x = lerp(-0.3, 0.3, k); P.armL.x = P.armR.x = lerp(-3, -0.9, k); P.armL.z = 0.22 * (1 - k) + 0.1; P.armR.z = -0.22 * (1 - k) - 0.1; P.legL.x = lerp(-0.4, -1, k); P.legL.b = lerp(0.35, 1.2, k); P.legR.x = lerp(0.35, 0.9, k); };

// the last hit: his painted panel, everything slows down, and they are out
function boom(m, a, ctx, k, p, dir, o = {}) {
  const { mfx, awk, brt, ink, fx } = ctx, W = mfx.spin; ctx.hit(k.T, DMG, true, a); ctx.art(o.look === undefined ? m.v - 8 : o.look, o.art || 0.62, [a.f, k.T.f], p, m.f); brt.spark(p, 6.5, 0.2, STAR); brt.ball(p.clone().addScaledVector(dir, (o.ball || 7) * 0.9), (o.ball || 7) * 0.72, 0.5, -1, 1); brt.halo(p, 2, o.halo || 16, 0.5, { tone: -1, dir });
  for (let i = 0; i < 4; i++) W.wave(p.clone().addScaledVector(dir, i * 5), dir, 1.6, 8 + i * 3, 0.5, i % 2 ? RED : WHITE, { wait: i * 0.04 }); ink.scraps(p, 26, 34, 1.2, dir); fx.burst(p, 26, 34, RED, 6); rush(ctx, p.clone().addScaledVector(dir, 8), dir, 8, 22, 4);
  ctx.flash(0.4); ctx.shake(o.shake || 1.7); ctx.hitstop(0.13); ctx.impact(); ctx.slowmo(0.5, 0.35); ctx.say('heavy', 1, 0.7); ctx.say('slam', 0.9, 0.8); W.ghost(k.T.f, 0.6, RED, 0.9, dir.clone().multiplyScalar(10));
}

const FIN = [
  // ---------- Dragged ----------
  (m, a, t, ctx, once, K) => {
    const { T, f, g, at, put, tick, chest } = K, { fx, mfx, awk, brt, ink } = ctx, A = a.pos, sd = m.side, T1 = 0.16, T2 = 1, T3 = 1.28, L = 40;
    if (t < T2) {
      const u = seg(t, T1, T2), b = L * (u * u * 0.4 + u * 0.6); if (t < T1) { const w = seg(t, 0, T1); put(a, lerp(-3.2, -1.9, w)); a.override = blend(swipe(1, 0.4), run(0), ease(w)); put(T, 0.5 * w, 1.6 * Math.sin(Math.PI * w)); T.lie = pull(w); T.override = flat; }
      else {
        if (once('down')) { blow(ctx, at(0.8, 0.8), UP, 2.2); fx.cracks(at(0.6), 1.2); fx.debris(at(0.6), 12, 1); mfx.blast(at(0.6), 12, PINK); } put(T, b + 0.6, 0.12 * Math.abs(Math.sin(t * 60))); T.lie = 1; T.yaw = m.yaw + Math.PI; T.override = flat; put(a, b - 1.7); a.override = run(t * 26);
        const p = at(b + 1.2, 0.5); if (tick('gr', 0.04)) { fx.burst(p, 5, 20, m._gr % 2 ? RED : PINK, 12); ink.scraps(p, 2, 20, 0.8, UP); fx.big.dust(at(b - 1), 3, 1.2, 10, 3.4); awk.rocks(p, 2, 18, 0.4); ctx.shake(0.45); } if (tick('ck', 0.1)) { fx.cracks(p, 1.1); ctx.say('hit', 0.6, 0.6 + 0.1 * (m._ck % 3)); } if (tick('ln', 0.03)) rush(ctx, at(b, 2.5), f, 2, 15, 3.5); if (tick('sh', 0.08)) shade(ctx, a, 0.25);
      }
      film(ctx, m, 'drag', at(b + 5, 1.5, 9 * sd), at(b - 0.2, 2), 70, 0, 0.1 * sd); return;
    }
    if (t < T3) { const u = seg(t, T2, T3); T.lie = 1 - out(c01(u * 2)); put(T, L + 1.5 + 1.2 * u, 7 * out(u)); T.override = limp; T.spinX = -0.6 * u; put(a, L - 1.7 + 0.8 * u); a.override = blend(run(T2 * 26), load(1), out(u)); if (once('rip')) { ctx.say('swingBig', 1, 0.7); ctx.trail(a, 'armR', 3); fx.glow(a.f.hand.R, 0.4, 4); } film(ctx, m, 'up', at(L - 4, 1.4, 8.5 * sd), at(L + 1, 4.4), lerp(66, 56, u), 0, -0.08 * sd); return; }
    if (once('end')) { const p = chest(T, 2.4), d = V(f.x, 0.25, f.z).normalize(); ctx.trailEnd(); boom(m, a, ctx, K, p, d); awk.claws(p, 0.7 * sd, 30, 1.7, 0.4, 4, 2.4, RED); T.spinX = 0; fling(a, T, f, 92, 26, 2.6, ctx); }
    const r = 1 - ease(seg(t, 2.1, END[0])); put(a, L - 0.9); a.override = blend(REST, swipe(1, 1, 0.4), r); if (t < 2.2) film(ctx, m, 'end', at(L - 8 - 3 * seg(t, T3, 2.2), 3, 9 * sd), at(L + 8, 6), 72, 0, 0.06 * sd); else ctx.cine(null);
  },
  // ---------- Broken ----------
  (m, a, t, ctx, once, K) => {
    const { T, f, g, at, put, tick, chest } = K, { fx, mfx, awk, brt, ink, H } = ctx, A = a.pos, W = mfx.spin, sd = m.side, T1 = 0.14, T2 = 0.62, T3 = 1, T4 = 1.14, UPY = H * 0.5 + 1.3;
    if (t < T2) {
      const u = seg(t, T1, T2); put(a, lerp(-2.6, 0, ease(u))); a.override = t < T1 ? kneeUp(out(t / T1)) : blend(kneeUp(1), carry(1), ease(u)); put(T, 0, lerp(0.8 * seg(t, 0, T1), UPY, ease(u)) + 9 * Math.sin(Math.PI * u)); T.spinX = -Math.PI / 2 * u - TAU * ease(u); T.yaw = m.yaw + Math.PI + 1.57 * ease(u); T.override = limp;
      if (t > T1 && once('knee')) { blow(ctx, chest(T, 3.4), UP, 2.6); W.wave(at(0, 2), UP, 1, 8, 0.36, RED); fx.cracks(A, 0.9); } if (t > T1 && tick('ln', 0.05)) rush(ctx, chest(T), UP, 1, 10, 2); film(ctx, m, 'up', at(-1, 1.6, 12 * sd), at(-0.5, 4 + 3.4 * Math.sin(Math.PI * u)), 62); return;
    }
    const knee = (P) => { P.bob = -1.35; P.torso.x = 0.25; P.head.x = 0.3; P.legR.x = -1.55; P.legR.b = 1.5; P.legL.x = 0.35; P.legL.b = 1.6; P.armL.x = P.armR.x = -0.95; P.armL.z = 0.75; P.armR.z = -0.75; P.armL.b = P.armR.b = 0.25; };
    if (t < T3) { const u = seg(t, T2, T3); if (once('got')) { blow(ctx, at(0, UPY + H / 2), UP, 1.4, { rate: 1.2 }); ctx.say('charge', 0.8, 0.7); } ink.pool(A, 10 * ease(u), 0.1); put(a, 0); a.override = carry(1 + 0.15 * out(u), 0.03 * Math.sin(t * 60)); put(T, 0, UPY + 0.6 * u); T.spinX = -Math.PI / 2; T.yaw = m.yaw - Math.PI / 2; T.override = flat; ctx.shake(0.15 * u); film(ctx, m, 'hold', at(lerp(9, 7, u), 1.3, 5 * sd), at(0, 5.2), lerp(56, 48, u), 0, 0.1 * sd); return; }
    if (t < T4) { const u = pull(seg(t, T3, T4)); a.override = blend(carry(1.15), knee, u); put(T, 1.5 * u, lerp(UPY + 0.6, 0.1, u)); T.override = blend(flat, fold, u); film(ctx, m, 'snap', at(5, 2, 10 * sd), at(0.6, 3), 58, 0, -0.05 * sd); return; }
    if (once('snap')) { const p = at(1.3, 2.8); boom(m, a, ctx, K, p, UP, { ball: 5 }); ink.spears(at(1), 12, 0.5); ctx.slam(V(A.x, 0, A.z), 7, 1); fx.cracks(A, 2); mfx.blast(A, 22, PINK); mfx.shock(A, 34, 0.6, RED); fx.debris(A, 18, 1.2); ctx.grade(3, 1, 60, { snap: true }); m.off = false; }
    if (t > T4 + 0.1 && once('clr')) ctx.grade(0, 0, 60, { snap: true });
    const TR = 1.7; if (t < TR) { T.locked = true; T.down = 0; T.vel.set(0, 0, 0); put(T, 1.5, 0.1 + 0.02 * Math.sin(t * 60)); T.spinX = -Math.PI / 2; T.override = (P) => { P.torso.x = -0.75; P.head.x = -0.8; P.legL.x = P.legR.x = 0.7; P.legL.b = P.legR.b = 0.7; P.armL.z = 1.5; P.armR.z = -1.5; }; a.override = knee; } else { if (once('off')) { T.spinX = 0; fling(a, T, f, 18, 9, 2.4, ctx); ctx.say('swing', 0.7, 0.7); } a.override = blend(knee, loom(1 - ease(seg(t, 2.3, END[1]))), ease(seg(t, TR, TR + 0.35))); }
    put(a, 0); if (t < 2.3) film(ctx, m, 'snap', at(5 + 1.5 * seg(t, T4, TR), 2, 10 * sd), at(0.6, 3), 58, 0, -0.05 * sd); else ctx.cine(null);
  },
  // ---------- Pinwheel ----------
  (m, a, t, ctx, once, K) => {
    const { T, f, s, g, at, put, tick, chest } = K, { fx, mfx, awk, brt, ink, H } = ctx, A = a.pos, W = mfx.spin, sd = m.side, KT = [0.1, 0.42, 0.68, 0.9, 1.08], TA = 1.22, TH = 1.5;
    const n = KT.findLastIndex((x) => t >= x), y = 3.4 * out(seg(t, 0.1, 0.4)), w = t < KT[0] ? 0 : TAU * (1.1 * seg(t, 0.1, 0.42) + 1.4 * seg(t, 0.42, 0.68) + 1.8 * seg(t, 0.68, 0.9) + 2 * seg(t, 0.9, 1.08) + 4.7 * seg(t, 1.08, TH));
    if (t < TH) {
      put(T, 0.4, y); T.spinX = w; T.override = flat; const p = chest(T, H / 2), side = V(s.x, 0, s.z);
      if (n >= 0 && n !== m.n) { m.n = n; blow(ctx, p.clone().addScaledVector(f, -1.4), f, 1.8 + 0.3 * n, { rate: 0.9 + 0.08 * n }); T.f.flash(); for (let i = 0; i < 2; i++) W.wave(p, side, 2, 8 + n, 0.36, i ? WHITE : RED, { wait: i * 0.04, thick: 0.18 }); ctx.say('swing', 0.9, 1 + 0.1 * n); if (!n) ctx.trail(a, 'legR', 2.4); }
      if (tick('rg', 0.07) && n >= 0) { W.wave(p, side, 4.6, 5.4 + n * 0.5, 0.22, m._rg % 2 ? RED : LIT, { thick: 0.12 }); ink.scraps(p, 2, 14 + 3 * n, 0.6); }
      if (t < TA) { const q = n % 2 ? -1 : 1, z = seg(t, n < 0 ? 0 : KT[n], n < 4 ? KT[n + 1] : TA); put(a, -2.7); a.yaw = m.yaw + TAU * ease(z) * q; a.spinX = 0; a.override = round(q, n < 0 ? z : z < 0.25 ? 1 - z * 4 : ease(seg(z, 0.6, 1))); }
      else { const u = seg(t, TA, TH); a.yaw = m.yaw; put(a, lerp(-2.7, -0.9, u), 11 * out(c01(u * 1.35)) - 3.2 * pull(u)); a.spinX = TAU * ease(c01(u * 1.2)); a.override = blend(tuck, heel(1, 0), ease(seg(u, 0.4, 0.8))); if (once('up')) { ctx.say('jump', 1, 0.8); fx.ring(A, 8, 0.3, RED); } if (tick('sh', 0.05)) shade(ctx, a, 0.25); }
      if (t < TA) film(ctx, m, 'wheel', at(-1 + 1.5 * t, 2 + t, lerp(12, 10, t) * sd), at(-0.6, 4.2), lerp(62, 70, t), 0, 0.05 * sd); else film(ctx, m, 'heel', at(9, 1.4, 8 * sd), at(0, 6), 70, 0, -0.1 * sd); return;
    }
    if (once('stop')) { a.spinX = 0; T.spinX = 0; put(T, 0.8); const p = at(0.8, 2); boom(m, a, ctx, K, p, UP, { ball: 8 }); quake(ctx, at(0.8), 1.5); ctx.trailEnd(); fling(a, T, f, 12, 46, 2.6, ctx); splash(a, at(0), 12, 4, T, ctx); }
    a.yaw = m.yaw; const u = seg(t, TH, TH + 0.1); put(a, -0.9 - 1.4 * seg(t, TH, 1.9), 7.8 * (1 - pull(u))); a.spinX = 0; a.override = t < 1.75 ? heel(1, 1) : blend(sink(1), REST, ease(seg(t, 1.95, END[2]))); if (t < 2.1) film(ctx, m, 'heel', at(9 + 5 * seg(t, TH, 2.1), 1.4, 8 * sd), at(0, 6), 74, 0, -0.1 * sd); else ctx.cine(null);
  },
  // ---------- Through ----------
  (m, a, t, ctx, once, K) => {
    const { T, f, g, at, put, tick, chest } = K, { fx, mfx, awk, brt, ink, H } = ctx, A = a.pos, W = mfx.spin, sd = m.side, T1 = 0.46, T2 = 0.54, T3 = 1.5, T4 = 1.72;
    const spear = (k) => (P) => { punch(1)(P); P.armR.z = 0.05; P.armR.pz = 0.9; P.sz = 0.5; P.head.x = -0.25; P.armR.x = lerp(-1.52, -2.2, k); P.bob = lerp(-0.6, -0.1, k); };
    if (t < T1) { const u = seg(t, 0, T1), j = 0.03 * Math.sin(t * 90) * u; put(T, 0); T.override = rocked(0, 0.8); put(a, lerp(-3, -4.6, ease(u))); a.override = load(ease(c01(u * 1.6)), j); ink.pool(A, 9 * u, 0.1); if (once('wind')) { ctx.say('charge', 1, 0.8); fx.glow(a.f.hand.R, 0.6, 5); } if (tick('li', 0.035)) { const h = a.f.hand.R.getWorldPosition(V()), q = V(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).normalize(); awk.streak(h.addScaledVector(q, 7), q.negate(), 5, 0.22, 0.16, m._li % 2 ? RED : PINK); } film(ctx, m, 'wind', at(lerp(-2, -2.6, u), 2, 7.6 * sd), at(-3.6, 2.7), lerp(56, 44, ease(u)), 0, 0.08 * sd); return; }
    if (t < T2) { const u = seg(t, T1, T2); put(a, lerp(-4.6, -2.1, u)); a.override = blend(load(1), spear(0), pull(u)); ctx.back(3, A, 60); film(ctx, m, 'side', at(0, 3, 12 * sd), at(-0.2, 3), 54); return; }
    if (once('in')) { const p = at(0.6, 3.1); ctx.grade(3, 1, 60, { snap: true }); brt.spark(p, 12, 0.3, STAR); ink.beam(p, f, 1.9, 46, 0.5); for (let i = 0; i < 4; i++) W.wave(at(2 + i * 6, 3), f, 1, 6 + i * 2, 0.5, i % 2 ? WHITE : RED, { wait: i * 0.04 }); ink.scraps(p, 20, 30, 1, f); fx.burst(p, 20, 34, RED, 4); ctx.flash(0.5); ctx.hitstop(0.14); ctx.shake(1.4); ctx.impact(); ctx.say('heavy', 1, 0.55); ctx.say('slam', 0.8, 1.1); fx.cracks(A, 1.4); }
    if (t > T2 + 0.13 && once('clr')) ctx.grade(0, 0, 60, { snap: true });
    if (t < T3) { const u = ease(seg(t, T2 + 0.2, T3 - 0.2)), j = 0.02 * Math.sin(t * 50); put(a, -2.1); a.override = spear(u); put(T, lerp(0.5, 0.1, u), 2.8 * u + j); T.spinX = 0.25 * u; T.override = blend(fold, limp, u); ink.face(at(3.6, 5.6, 0), 4.2, 0.85 * ease(c01(u * 2)), 0); ink.pool(A, 9, 0.1); if (tick('dr', 0.07)) ink.scraps(chest(T), 1, 7, 0.5, down); if (once('low')) ctx.say('roar', 0.7, 0.55); film(ctx, m, 'lift', at(lerp(-4, -6.6, u), lerp(2, 1.6, u), lerp(9, 7, u) * sd), at(-0.6, lerp(3, 4.3, u)), lerp(58, 52, u), 0, -0.07 * sd); return; }
    if (t < T4) { const u = seg(t, T3, T4); put(a, -2.1); a.override = blend(spear(1), load(1), out(u)); put(T, 0.8 + 1 * u, lerp(2.8, 1.4, u)); T.spinX = 0.25 * (1 - u); T.override = limp; if (once('rip')) { ctx.say('swingBig', 1, 0.8); blow(ctx, chest(T), f.clone().negate(), 1.6); } film(ctx, m, 'lift', at(-6.6, 1.6, 7 * sd), at(0, 4), 56, 0, -0.07 * sd); return; }
    if (once('out')) { const p = chest(T, 2.6); boom(m, a, ctx, K, p, f); fling(a, T, f, 84, 20, 2.6, ctx); }
    a.override = blend(REST, punch(1), 1 - ease(seg(t, 2.3, END[3]))); put(a, -1.6); if (t < 2.4) film(ctx, m, 'out', at(-9, 3.5, 8 * sd), at(6, 4.4), 72, 0, 0.05 * sd); else ctx.cine(null);
  },
  // ---------- Yo-yo ----------
  (m, a, t, ctx, once, K) => {
    const { T, f, g, at, put, tick, chest } = K, { fx, mfx, awk, brt, ink } = ctx, A = a.pos, W = mfx.spin, sd = m.side, B = [[0.1, 0.4, 0.55, 14], [0.62, 0.92, 1.05, 22], [1.12, 1.5, 1.72, 32]], h = a.f.hand.R.getWorldPosition(V());
    const i = t < B[1][0] ? 0 : t < B[2][0] ? 1 : 2, [t0, t1, t2, top] = B[i], u = seg(t, t0, t1), v = seg(t, t1, t2), y = v > 0 ? top * (1 - v * v) : top * out(u), bb = i === 2 ? 3 * v : 0; put(a, -4.2); ink.ribbon(0, h, chest(T, 2.6), 0.55, v > 0 ? 0.4 : 1.6);
    if (t < 1.72) {
      put(T, bb, y); T.override = v > 0 ? fold : limp; T.spinX = v > 0 ? Math.PI * v : -TAU * u * (i + 1) * 0.5; a.override = v > 0 ? haul(ease(v)) : blend(haul(1), fistSky(1), out(c01(u * 2.5)));
      if (t > t0 && once('u' + i)) { blow(ctx, chest(T, 2.4), UP, 2 + 0.3 * i); ctx.say('rise', 0.8, 0.9 + 0.1 * i); W.wave(at(0, 1), UP, 1, 8, 0.4, RED); if (!i) W.wave(chest(T), UP, 4, 1, 0.25, WHITE); } if (v > 0 && once('p' + i)) { ctx.say('swingBig', 1, 0.8); ctx.shake(0.3); } if (v > 0 && tick('ln', 0.025)) rush(ctx, chest(T), down, 2, 14, 2.5);
      if (v >= 0.93 && i < 2 && once('d' + i)) { quake(ctx, at(0), 0.8 + 0.2 * i); T.f.flash(); }
      const yy = Math.max(0, y); film(ctx, m, i === 2 && v > 0 ? 'last' : 'yo', i === 2 && v > 0 ? at(11, 1.6, 10 * sd) : at(-8 - 0.2 * yy, 2, (11 + yy * 0.35) * sd), at(-1.5, 2.6 + yy * 0.55), 66, 0, i === 2 && v > 0 ? 0.1 * sd : 0.03 * sd); return;
    }
    if (once('end')) { T.spinX = 0; const p = at(3, 2); boom(m, a, ctx, K, p, UP, { ball: 10 }); quake(ctx, at(3), 1.8); ink.beam(at(3), UP, 2.8, 62, 0.6); fling(a, T, f, 22, 42, 2.6, ctx); splash(a, at(3), 14, 4, T, ctx); }
    a.override = blend(haul(1), REST, ease(seg(t, 2.1, END[4]))); if (t < 2.4) film(ctx, m, 'last', at(11 + 3 * seg(t, 1.72, 2.4), 1.6, 10 * sd), at(0, 5), 72, 0, 0.1 * sd); else ctx.cine(null);
  },
  // ---------- Run Through ----------
  (m, a, t, ctx, once, K) => {
    const { T, f, s, g, at, put, tick, chest } = K, { fx, mfx, awk, brt, ink } = ctx, A = a.pos, W = mfx.spin, sd = m.side, N = 5, IV = 0.17, T1 = 0.08 + N * IV, T2 = T1 + 0.55, R = 12, L = []; for (let i = 0; i <= N; i++) { const w = i === N ? 0 : Math.PI + i * 2.35; L.push([Math.cos(w) * (i ? R : 3), Math.sin(w) * R * (i && i < N ? 1 : 0)]); }
    if (t < T1) {
      const x = Math.max(0, (t - 0.08) / IV), i = Math.min(N - 1, Math.floor(x)), u = t < 0.08 ? 0 : x - i, p = L[i], q = L[i + 1], w = u < 0.5 ? 2 * u * u : 1 - 2 * (1 - u) ** 2; put(a, lerp(p[0], q[0], w), null, lerp(p[1], q[1], w)); const d = V(f.x * (q[0] - p[0]) + s.x * (q[1] - p[1]), 0, f.z * (q[0] - p[0]) + s.z * (q[1] - p[1])).normalize(); a.yaw = Math.atan2(d.x, d.z); a.override = t < 0.08 ? load(1) : run(t * 40); put(T, 0.5 * Math.sin(i * 3), 0.6); T.override = pinned(i, 1.2); T.yaw = a.yaw + Math.PI;
      if (i !== m.i) { m.i = i; m.cutI = false; ctx.say('dash', 0.9, 0.9 + 0.08 * i); fx.big.dust(A, 4, 1.4, 12, 3); } if (u > 0.45 && !m.cutI) { m.cutI = true; const c = chest(T); awk.claws(c, (i % 2 ? 1 : -1) * 0.5, 13, 0.7, 0.24, 3, 1.2, i % 2 ? WHITE : RED); blow(ctx, c, d, 1.4, { stop: 0.03, rate: 1 + 0.08 * i }); } if (tick('sh', 0.03)) shade(ctx, a, 0.3, RED, 0.8); if (tick('ln', 0.014)) awk.streak(V(A.x, A.y + 1.6 + (m._ln % 3), A.z), d, 9, 0.5, 0.4, m._ln % 2 ? RED : PINK);
      film(ctx, m, 'cross', at(-4, 9, 21 * sd), at(0, 2.6), 64, 0, 0.04 * sd); return;
    }
    if (t < T2) { const u = seg(t, T1, T2); if (once('still')) { ctx.trailEnd(); fx.ring(A, 7, 0.3, WHITE); fx.big.dust(A, 8, 2, 12, 3.2); ctx.say('land', 0.8, 0.7); } put(a, R); a.yaw = m.yaw; a.override = blend(run(0), (P) => { hunch(1.1)(P); P.armR.z = -1.2; P.head.x = 0.35; }, out(c01(u * 2))); put(T, 0); T.yaw = m.yaw + Math.PI; T.override = limp; film(ctx, m, 'still', at(R + 6.5, 2, 2.6 * sd), at(R - 2, 3.1), lerp(50, 44, u), 0, -0.05 * sd); return; }
    if (once('land')) { const p = chest(T); for (let i = 0; i < 4; i++) awk.claws(p, -1.1 + i * 0.75, 34, 1.6, 0.45, 3, 2.6, i % 2 ? WHITE : RED); boom(m, a, ctx, K, p, UP, { halo: 8, ball: 6 }); ink.spears(at(0), 13, 0.5); mfx.blast(at(0), 24, PINK); fling(a, T, f.clone().negate(), 26, 36, 2.6, ctx); }
    put(a, R); a.yaw = m.yaw; a.override = blend(REST, (P) => { hunch(1.1)(P); P.armR.z = -1.2; P.head.x = 0.35; }, 1 - ease(seg(t, 2.2, END[5]))); if (t < 2.25) film(ctx, m, 'still', at(R + 6.5 + 1.5 * seg(t, T2, 2.2), 2, 2.6 * sd), at(R - 2, 3.1), 50, 0, -0.05 * sd); else ctx.cine(null);
  },
  // ---------- Stomped ----------
  (m, a, t, ctx, once, K) => {
    const { T, f, g, at, put, tick, chest } = K, { fx, mfx, awk, brt, ink } = ctx, A = a.pos, W = mfx.spin, sd = m.side, J = [[0, 0.26, 7], [0.26, 0.56, 10], [0.56, 0.88, 13]], T1 = 0.88, T2 = 1.36, T3 = 1.62, TOP = 46; T.lie = Math.min(1, t * 8); T.override = flat;
    const st = (k) => (P) => { P.torso.x = 0.3; P.head.x = 0.4; P.legR.x = lerp(-1.9, -0.15, k); P.legR.b = lerp(2, 0.05, k); P.legL.x = lerp(-0.3, -1.3, k); P.legL.b = lerp(0.8, 1.7, k); P.armL.z = 1.2; P.armR.z = -1.2; P.armL.x = P.armR.x = 0.3; P.armL.b = P.armR.b = 0.5; };
    if (t < T1) { const i = t < J[1][0] ? 0 : t < J[2][0] ? 1 : 2, [t0, t1, h] = J[i], u = seg(t, t0, t1), y = u < 0.55 ? h * out(u / 0.55) : h * (1 - ((u - 0.55) / 0.45) ** 2); put(a, i ? 0 : lerp(-2.6, 0, out(u)), y + 1); a.override = st(pull(seg(u, 0.55, 0.95))); put(T, 0, 0.4 * Math.sin(Math.PI * c01(u * 3)) * i); if (u > 0.94 && once('s' + i)) { quake(ctx, at(0), 0.75 + 0.2 * i, { flash: 0.08 }); blow(ctx, at(0, 1.2), UP, 1.8 + 0.3 * i); T.f.flash(); } film(ctx, m, 'st', at(2, 1.6, (11 - i) * sd), at(0, 3 + y * 0.3), 66, 0, 0.06 * sd * (i % 2 ? -1 : 1)); return; }
    if (t < T3) { const u = seg(t, T1, T2), v = seg(t, T2, T3), y = v > 0 ? TOP * (1 - pull(v) * 0.6 - v * 0.4) : TOP * out(u); put(T, 0); put(a, 0, y + 1); a.spinX = v > 0 ? 0 : -TAU * 2 * ease(u); a.override = v > 0 ? st(1) : blend(tuck, st(0.3), ease(seg(u, 0.7, 1))); const p = V(A.x, A.y + 1, A.z); if (once('high')) { ctx.say('jump', 1, 0.6); W.wave(at(0, 1), UP, 1, 12, 0.5, WHITE); ink.beam(at(0), UP, 1.7, 42, 0.4); } if (v > 0) { if (once('dn')) ctx.say('dash', 1, 0.55); brt.comet(p, down, 3, 1.2, 1, -1); if (tick('ln', 0.016)) rush(ctx, p, down, 3, 26, 4); film(ctx, m, 'in', at(8, 1.3, 11 * sd), at(0, Math.max(4, y * 0.5)), 72, 0, 0.08 * sd); } else film(ctx, m, 'top', at(-5, y * 0.75 + 2, 13 * sd), at(0, y + 2), 60); return; }
    if (once('end')) { const p = at(0, 2); T.lie = 0; boom(m, a, ctx, K, p, UP, { ball: 11 }); quake(ctx, at(0), 2); brt.wall(at(0), 8, 9, 0.7, -1); mfx.blast(at(0), 34, PINK); fling(a, T, f, 10, 50, 2.7, ctx); splash(a, at(0), 16, 5, T, ctx); }
    const u = seg(t, T3, 2); put(a, -3.5 * u, 1 + 3 * Math.sin(Math.PI * u) - u); a.spinX = 0; a.override = blend(sink(1), REST, ease(seg(t, 2.2, END[6]))); if (t < 2.3) film(ctx, m, 'in', at(14 + 5 * seg(t, T3, 2.3), 3.5, 17 * sd), at(0, 6), 70, 0, 0.08 * sd); else ctx.cine(null);
  },
  // ---------- Sky Fall (move 1) ----------
  (m, a, t, ctx, once, K) => {
    const { T, f, g, at, put, tick, chest } = K, { fx, mfx, awk, brt, ink } = ctx, A = a.pos, W = mfx.spin, sd = m.side, TOP = 20;
    if (t < 0.18) { const u = seg(t, 0, 0.18); put(a, lerp(-3, -1.3, out(u))); a.override = tackle(out(u)); T.override = rocked(0); film(ctx, m, 'grab', at(-6, 3, 8 * sd), at(-0.6, 2.6), 58); return; }
    if (t < 0.7) {                             // up with them, as high as he went before
      const u = seg(t, 0.18, 0.7), y = TOP * out(u); if (once('up')) { const p = at(-1); brt.ball(V(p.x, p.y + 1.2, p.z), 2.4, 0.32, -1, 1.2); W.wave(V(p.x, p.y + 0.5, p.z), UP, 1, 10, 0.36, WHITE, { thick: 0.3 }); fx.big.dust(p, 8, 2, 12, 3); ctx.say('jump', 1, 0.8); }
      put(a, -1.3, y); a.override = carry(1); a.spinX = 0; T.pos.set(A.x + f.x * 0.6, A.y + 5.6, A.z + f.z * 0.6); T.yaw = m.yaw + Math.PI / 2; T.spinX = -Math.PI / 2; T.override = flat; if (tick('sh', 0.06)) shade(ctx, a, 0.22, RED, 0.6);
      film(ctx, m, 'up', at(-10, 2, 9 * sd), V(A.x, A.y + 4, A.z), 64); return;
    }
    if (t < 0.9) {                             // and down, them first
      const u = seg(t, 0.7, 0.9), k = u * u, y = TOP * (1 - k); put(a, lerp(-1.3, -0.6, u), y + 3.4); a.override = plunge(0); put(T, 0.2, y); T.override = fold; T.spinX = -Math.PI; brt.comet(chest(T, 1), V(0, -1, 0), 2.2, 1, 1, -1);
      if (once('col')) awk.column(at(0.2), 3, 40, 0.5, WHITE); if (tick('ln', 0.02)) rush(ctx, chest(T), V(0, -1, 0), 3, 14, 3); film(ctx, m, 'down', at(-9, 1.5, 8 * sd), chest(T), 66); return;
    }
    if (once('crash')) { const p = at(0.2); quake(ctx, p, 1.3, { flash: 0.25 }); awk.dome(p, 7, 0.32, WHITE); brt.spark(V(p.x, p.y + 1.5, p.z), 6, 0.24, STAR); fx.debris(p, 16, 1.2); fx.big.dust(p, 10, 2.6, 14, 3.4); ink.spears(p, 8, 0.6); ctx.say('slam', 1, 0.7); }
    put(T, 0.2); T.override = flat; T.lie = 1; T.spinX = 0;
    if (t < 1.7) {                             // red crescents round and round them, and his mark over them
      const u = seg(t, 0.9, 1.7), c = at(0.2, 1.2); put(a, -1.4); a.override = blend(sink(1), swipe(t % 0.2 < 0.1 ? 1 : -1, 1), 0.5 + 0.5 * Math.sin(t * 30));
      if (tick('cr', 0.09)) { const w = m._cr * 1.3; W.wave(c, V(Math.cos(w), 0.6, Math.sin(w)).normalize(), 2, 5 + 2 * u, 0.3, m._cr % 3 ? RED : 0x1a0004, { thick: 0.45 }); awk.claws(c, w, 7, 0.55, 0.22, 3, 0.8, RED); fx.burst(c, 6, 14, RED, 4); ctx.say('swing', 0.6, 1 + 0.1 * (m._cr % 3)); }
      brt.sign(at(0.2, 3.5), 2 + 4 * ease(u), Math.min(1, u * 3)); ctx.shake(0.2 + 0.4 * u);
      film(ctx, m, 'mark', at(-6, 6, 7 * sd), at(0.2, 1.5), 56); return;
    }
    if (once('end')) { const p = at(0.2, 1.5), d = V(f.x, 0.35, f.z).normalize(); boom(m, a, ctx, K, p, d, { ball: 8 }); ink.scraps(p, 30, 30, 1.2, d); fling(a, T, f, 40, 24, 2.6, ctx); ctx.grade(1, 1, 30, { snap: true }); }
    if (t > 2.4 && once('grey')) ctx.grade(0, 0, 8);
    const u = seg(t, 1.7, 2.3); put(a, lerp(-1.4, -6, ease(u)), 6 * Math.sin(Math.PI * u)); a.spinX = u < 1 ? -TAU * ease(u) : 0; a.override = u < 1 ? tuck : blend(sink(0.9), REST, ease(seg(t, 2.35, END[7])));
    if (u >= 1 && once('land')) { awk.dome(at(-6), 6, 0.3, WHITE); W.wave(at(-6, 0.6), UP, 1, 10, 0.36, WHITE, { thick: 0.25 }); fx.big.dust(at(-6), 6, 1.6, 9, 2.6); }
    film(ctx, m, 'fly', at(-14, 4, 10 * sd), V((A.x + T.pos.x) / 2, 2.5 + g, (A.z + T.pos.z) / 2), 62);
  },
  // ---------- Run Down (move 2) ----------
  (m, a, t, ctx, once, K) => {
    const { T, f, g, d0, at, put, tick, chest } = K, { fx, mfx, awk, brt, ink } = ctx, A = a.pos, W = mfx.spin, sd = m.side, B = -Math.max(d0, 7), UPY = 6.2, L = 32;
    const over = (y = UPY) => { T.pos.set(A.x, A.y + y, A.z); T.yaw = m.yaw + Math.PI / 2; T.spinX = -Math.PI / 2; T.override = flat; };
    const slam = (p, big) => { quake(ctx, p, big ? 1.4 : 0.9, { flash: 0.12 }); blow(ctx, V(p.x, p.y + 1.4, p.z), UP, big ? 3 : 2.2, { rate: 0.8 }); brt.spark(V(p.x, p.y + 1.4, p.z), big ? 7 : 5, 0.22, STAR); ink.spears(p, big ? 7 : 5, 0.34); fx.burst(V(p.x, p.y + 1.4, p.z), 22, 24, RED, 6); fx.debris(p, 12, 1); fx.big.dust(p, 8, 2.4, 12, 3); ctx.say('slam', 1, big ? 0.7 : 0.85); };
    if (t < 0.3) { const u = t / 0.3; put(a, lerp(B, -2.2, u)); a.override = run(t * 28); if (m.lay) { T.lie = lerp(m.l0, 1, ease(c01(t / 0.15))); T.override = flat; } else T.override = rocked(0); if (tick('wr', 0.1)) W.wave(V(A.x, A.y + 0.4, A.z), UP, 0.8, 3.6, 0.3, WHITE, { thick: 0.18 }); film(ctx, m, 'run', at(B - 4, 3, 9 * sd), at(-1, 2.5), 60); return; }
    if (t < 0.5) { const u = ease(seg(t, 0.3, 0.5)); put(a, lerp(-2.2, -0.6, u)); a.override = blend(run(8), carry(1), u); put(T, -0.6 * u, UPY * u); T.spinX = -Math.PI / 2 * u; if (m.lay) T.lie = 1 - u; T.override = flat; if (once('grab')) { blow(ctx, chest(T), f, 1.6); ctx.say('heavy', 0.7, 1); } film(ctx, m, 'lift', at(-7, 3, 9 * sd), at(-0.6, 4), 58); return; }
    if (m.lay && once('up')) T.lie = 0;
    if (t < 0.65) { const u = seg(t, 0.5, 0.65), k = u * u; put(a, -0.6); a.override = slamP(pull(u)); put(T, lerp(-0.6, 2, k), lerp(UPY, 0.3, k)); T.spinX = -Math.PI / 2; T.override = flat; film(ctx, m, 'lift', at(-7, 3, 9 * sd), at(-0.6, 4), 58); return; }
    if (once('s1')) slam(at(2), false);
    if (t < 0.9) { const u = ease(seg(t, 0.7, 0.9)); put(a, -0.6); a.override = blend(slamP(1), carry(1), u); put(T, lerp(2, -0.6, u), lerp(0.3, UPY, u)); T.spinX = -Math.PI / 2; T.override = flat; film(ctx, m, 'lift', at(-7, 3, 9 * sd), at(-0.6, 4), 58); return; }
    if (t < 1.05) { const u = seg(t, 0.9, 1.05), k = u * u; put(a, -0.6); a.override = slamP(pull(u)); put(T, lerp(-0.6, 2, k), lerp(UPY, 0.3, k)); T.spinX = -Math.PI / 2; T.override = flat; film(ctx, m, 'lift', at(-7, 3, 9 * sd), at(-0.6, 4), 58); return; }
    if (once('s2')) { const p = at(2); slam(p, true); awk.column(p, 2.4, 40, 0.5, RED); brt.ball(V(p.x, p.y + 1.5, p.z), 3, 0.35, -1, 1); }
    if (t < 1.3) { put(a, -0.6); a.override = blend(slamP(1), swipe(1, 1), ease(seg(t, 1.1, 1.25))); put(T, lerp(2, 5, seg(t, 1.12, 1.3)), 0.4); T.override = flat; T.lie = 1; T.spinX = 0; film(ctx, m, 'lift', at(-7, 3, 9 * sd), at(1, 3), 58); return; }
    if (t < 2.5) {                             // dragged face first across the floor
      const u = seg(t, 1.3, 2.5), b = 5 + L * (u * u * 0.4 + u * 0.6); put(a, b - 1.6); a.override = run(t * 26); put(T, b + 0.4, 0.12 * Math.abs(Math.sin(t * 60))); T.lie = 1; T.override = flat; T.yaw = m.yaw + Math.PI; T.spinX = 0;
      const p = at(b + 1, 0.5); if (tick('gr', 0.04)) { fx.burst(p, 5, 20, m._gr % 2 ? RED : PINK, 12); ink.scraps(p, 2, 20, 0.8, UP); fx.big.dust(at(b - 1), 3, 1.2, 10, 3.4); ctx.shake(0.35); } if (tick('gs', 0.12)) ctx.say('swing', 0.4, 0.7);
      film(ctx, m, 'drag', at(b + 6, 1.5, 9 * sd), at(b - 0.2, 2), 70, 0, 0.1 * sd); return;
    }
    const E = 5 + L;
    if (t < 2.85) { const u = seg(t, 2.5, 2.85); if (once('smash')) { slam(at(E + 0.4), true); ctx.hitstop(0.06); } put(a, E - 1.6); a.override = blend(slamP(1), load(1), ease(u)); put(T, E + 0.4, 3 * out(u)); T.lie = 1 - u; T.override = limp; film(ctx, m, 'smash', at(E - 6, 3, 8 * sd), at(E, 2.5), 58); return; }
    if (once('end')) { const p = at(E + 0.4, 3), d = V(f.x, 0.2, f.z).normalize(); boom(m, a, ctx, K, p, d, { ball: 10 }); awk.claws(p, 0.5 * sd, 26, 1.6, 0.4, 4, 2.2, RED); mfx.slash(V(A.x, A.y + 3, A.z), m.yaw, 12, 0.3, 0.4, WHITE); awk.streak(p, d, 40, 2.4, 0.35, RED); fling(a, T, f, 70, 18, 2.6, ctx); }
    put(a, E - 1.6); a.override = blend(swipe(1, 1), REST, ease(seg(t, 3.2, END[8]))); film(ctx, m, 'out', at(E - 9, 3, 10 * sd), at(E + 8, 3), 62);
  },
  // ---------- Blown Away (move 3, on the ground) ----------
  (m, a, t, ctx, once, K) => {
    const { T, f, g, at, put, tick, chest } = K, { fx, mfx, awk, brt, ink } = ctx, A = a.pos, W = mfx.spin, sd = m.side;
    if (t < 0.22) { const u = seg(t, 0, 0.22); put(a, lerp(-3, -2.3, out(u))); a.override = blend(load(1, 0.2), round(1, 1), ease(seg(u, 0.5, 1))); T.override = rocked(0); film(ctx, m, 'kick', at(-4, 3, 10.5 * sd), at(-0.8, 2.8), 56); return; }
    if (once('kick')) { const p = chest(T, 2.6); blow(ctx, p, UP, 2); awk.dome(p, 4, 0.25, WHITE); W.wave(p, f, 1, 8, 0.3, WHITE, { thick: 0.3 }); ctx.say('heavy', 1, 0.9); ctx.trail(a, 'legR', 2); }
    if (t < 0.8) {                             // up off the kick, held there while it all goes red
      const u = seg(t, 0.22, 0.8); put(T, 0.4, 3.4 * out(c01(u * 2))); T.override = limp; T.spinX = -0.4; put(a, -2.3); a.override = blend(round(1, 1), palm(1), ease(seg(u, 0.2, 0.5)));
      if (tick('rd', 0.05)) { const p = chest(T).add(V(rnd(-1.4, 1.4), rnd(-1.6, 1.4), rnd(-1.4, 1.4))); fx.burst(p, 3, 6, RED, 3); } if (tick('au', 0.15)) shade(ctx, a, 0.3, RED, 0.6); ink.pool(at(0), 3 + 4 * u, 0.1); ctx.shake(0.1 + 0.4 * u);
      film(ctx, m, 'hold', at(-5, 3, 10 * sd), at(-0.6, 3.4), lerp(56, 48, u)); return;
    }
    if (once('end')) { const p = chest(T); boom(m, a, ctx, K, p, f, { ball: 7 }); brt.ball(p, 4, 0.4, -1, 1.2); ink.scraps(p, 30, 30, 1.2, f); fling(a, T, f, 72, 6, 2.6, ctx); }
    if (t < 1.5 && tick('tr', 0.03)) { const p = T.pos.clone(); awk.streak(V(p.x, p.y + 2, p.z), f.clone().negate(), 9, 1.2, 0.25, RED); fx.big.dust(V(p.x, ctx.ground(p.x, p.z), p.z), 3, 1.2, 9, 3); }
    put(a, -2.3); a.override = blend(palm(1), REST, ease(seg(t, 1.6, END[9]))); film(ctx, m, 'away', at(-6, 3, 8 * sd), V((A.x + T.pos.x) / 2, g + 2.5, (A.z + T.pos.z) / 2), 62);
  },
  // ---------- Ragdoll ----------
  (m, a, t, ctx, once, K) => {
    const { T, f, s, g, d0, at, put, tick, chest } = K, { fx, mfx, awk, brt, ink } = ctx, A = a.pos, W = mfx.spin, sd = m.side, B = -Math.min(d0, 14), h = a.f.hand.R.getWorldPosition(V()), R = 11, S = [[0.22, 0.46, 0, 1], [0.46, 0.72, 1, -1], [0.72, 0.96, -1, 1]], T1 = 0.96, T2 = 1.62, T3 = 1.94; put(a, B - 0); if (d0 > 14 && t < 0.2) put(a, lerp(-d0, B, ease(t / 0.2)));
    const side = (q, y) => put(T, B + R * Math.cos(q), y, R * Math.sin(q)); if (t < T3) ink.ribbon(0, h, chest(T, 2.6), 0.65, t < 0.2 ? 1.4 : 0.6);
    if (t < 0.22) { const u = seg(t, 0, 0.22); a.override = cast(out(u)); T.override = rocked(0); put(T, lerp(0, B + R, ease(u)), 1.5 * Math.sin(Math.PI * u)); if (once('catch')) { blow(ctx, chest(T), f, 1.6); ctx.say('swingBig', 1, 1.2); } film(ctx, m, 'doll', at(B + 12, 5, 19 * sd), at(B + 5, 4), 66); return; }
    if (t < T1) {                              // floor, floor, floor
      const i = t < S[1][0] ? 0 : t < S[2][0] ? 1 : 2, [t0, t1, q0, q1] = S[i], u = seg(t, t0, t1), k = pull(u) * 0.5 + u * 0.5, w = lerp(q0, q1, k) * 1.25; side(w, 12 * Math.sin(Math.PI * k) ** 0.8); T.override = limp; T.spinX = -1.5 - TAU * k; a.yaw = m.yaw + w * 0.6; a.override = blend(cast(1), haul(1), q1 > 0 ? ease(u) : 1 - ease(u)); if (tick('ln', 0.03)) { const c = chest(T); awk.streak(c, V(s.x * (q1 - q0), k < 0.5 ? 0.7 : -1, s.z * (q1 - q0)), 8, 0.5, 0.22, m._ln % 2 ? RED : WHITE); }
      if (once('w' + i)) ctx.say('swingBig', 1, 0.8 + 0.1 * i); if (u > 0.93 && once('f' + i)) { const p = T.pos.clone(); quake(ctx, p, 0.85 + 0.2 * i, { flash: 0.08 }); T.f.flash(); } film(ctx, m, 'doll', at(B + 12 + i, 5, 19 * sd), at(B + 5, 4), 68, 0, 0.05 * q1); return;
    }
    if (t < T2) { const u = seg(t, T1, T2), w = 1.25 + TAU * (0.8 * u + 1.9 * u * u), y = 3 + 4 * u; side(w, y); T.override = flat; T.spinX = -Math.PI / 2; T.yaw = m.yaw + w; a.yaw = m.yaw + w; a.override = (P) => { haul(0.2)(P); P.armR.x = P.armL.x = -1.6; P.armR.pz = P.armL.pz = 0.5; P.armR.b = P.armL.b = 0.05; P.torso.x = -0.2; P.torso.y = 0; P.head.y = 0; }; ink.pool(A, 12 + 6 * u, 0.1); if (tick('w', 0.07)) { W.wave(V(A.x, g + y, A.z), UP, 7, R + 2, 0.3, m._w % 2 ? RED : WHITE, { thick: 0.12 }); ctx.say('swing', 0.8, 0.7 + u); ink.scraps(V(A.x, g + 1, A.z), 3, 22, 0.8, UP); } ctx.shake(0.2 + 0.3 * u); film(ctx, m, 'round', at(B - 9, 11, 19 * sd), at(B, 3.5), lerp(62, 74, u), 0.2, 0.08 * sd); return; }
    if (t < T3) { const u = seg(t, T2, T3), k = pull(u) * 0.6 + u * 0.4, w = lerp(0.3, Math.PI - 0.1, k); a.yaw = m.yaw; put(T, B - Math.cos(w) * 16, Math.sin(w) * 30); T.yaw = m.yaw + Math.PI; T.spinX = -TAU * k; T.override = limp; a.override = blend(haul(1), cast(1), ease(c01(u * 1.3))); if (once('over')) ctx.say('swingBig', 1, 0.55); if (tick('ln', 0.02)) rush(ctx, chest(T), V(f.x * Math.sin(w), Math.cos(w), f.z * Math.sin(w)), 2, 18, 3); film(ctx, m, 'over', at(B + 30, 2, 12 * sd), at(B + 8, 6 + 12 * Math.sin(w)), 72, 0, -0.08 * sd); return; }
    if (once('end')) { T.spinX = 0; const p = T.pos.clone(); boom(m, a, ctx, K, V(p.x, p.y + 2, p.z), UP, { ball: 11 }); quake(ctx, p, 2); ink.beam(p, UP, 2.8, 62, 0.6); brt.halo(V(p.x, p.y + 2, p.z), 3, 30, 0.6, { tone: -1 }); fling(a, T, f, 26, 42, 2.7, ctx); splash(a, p, 15, 5, T, ctx); }
    a.yaw = m.yaw; a.override = blend(cast(1), REST, ease(seg(t, 2.4, END[10]))); if (t < 2.5) film(ctx, m, 'over', at(B + 30 + 4 * seg(t, T3, 2.5), 2, 12 * sd), at(B + 10, 5), 72, 0, -0.08 * sd); else ctx.cine(null);
  },
  // ---------- Nailed To It: there's a tree, a post or a wall right behind them ----------
  (m, a, t, ctx, once, K) => {
    const { T, f, s, g, at, put, tick, chest } = K, { fx, mfx, awk, brt, ink } = ctx, A = a.pos, W = mfx.spin, sd = m.side, L = m.L, T1 = 0.12, T2 = 0.34, N = 15, T3 = 1.42, T4 = 1.6, T5 = 1.86, T6 = 2.1, T7 = 2.2, B = L - 15, h = a.f.hand.L.getWorldPosition(V());
    const stand = (b, y = 0) => { put(T, b, y); };
    if (t < T2) {                              // picked up and run into it
      const u = seg(t, 0, T1), v = pull(seg(t, T1, T2)), b = L * v; if (t < T1) { A.x = lerp(m.a0.x, at(-2.5).x, ease(u)); A.z = lerp(m.a0.z, at(-2.5).z, ease(u)); } else put(a, b - 2.5); a.override = blend(load(1), tackle(0.8), t < T1 ? 0.5 * u : 0.5 + 0.5 * v); stand(b, 1.2 * seg(t, 0, T2)); T.override = fold; if (once('go')) { blow(ctx, chest(T), f, 2); ctx.say('dash', 1, 0.8); } if (t > T1 && tick('ln', 0.02)) rush(ctx, at(b, 3), f, 2, 12, 3); film(ctx, m, 'run', at(L - 8, 3, 10.5 * sd), at(L - 2, 3), 66, 0, 0.05 * sd); return;
    }
    if (t < T3) {                              // nailed there, both fists, as fast as they go
      const u = seg(t, T2, T3), iv = (T3 - T2) / N, n = Math.floor((t - T2) / iv), w = ((t - T2) / iv) % 1, q = n % 2 ? -1 : 1; if (once('pin')) { ctx.nudge(m.W, 26); const p = chest(T).addScaledVector(f, 1); blow(ctx, p, f, 2.8); fx.debris(at(L), 14, 1); fx.burst(p, 16, 20, 0xb8a48c, 6); mfx.blast(at(L), 14, PINK); }
      stand(L, 1.2); T.override = pinned(n, 1.3); T.spinX = 0; put(a, L - 2.9); a.override = (P) => { const k = 1 - w, J = q > 0 ? P.armR : P.armL, G = q > 0 ? P.armL : P.armR; P.bob = -0.5; P.torso.x = 0.35; P.torso.y = 0.75 * q * k; P.head.y = -0.6 * q * k; J.x = -1.75; J.pz = 0.65 * k; J.b = lerp(1.2, 0.03, k); G.x = -0.6; G.b = 1.9; G.z = 0.2 * q; P.legL.x = -0.9; P.legR.x = 0.85; P.legL.b = 0.7; };
      if (n !== m.n) { m.n = n; const p = chest(T, rnd(2, 4.4)).add(V(s.x * rnd(-1, 1), 0, s.z * rnd(-1, 1))).addScaledVector(f, -0.6); blow(ctx, p, f.clone().negate(), 1.2 + 0.5 * u, { stop: 0, rate: 0.95 + 0.35 * u }); T.f.flash(); ctx.shake(0.35); if (n % 3 === 0) { fx.burst(at(L + 0.6, rnd(2, 6)), 6, 16, 0xb8a48c, 5); ctx.nudge(m.W, 12); } }
      film(ctx, m, 'run', at(L - 8 + 1.5 * u, 3, lerp(10.5, 8, u) * sd), at(L - 1.6, 3.6), lerp(62, 54, u), 0, 0.05 * sd); return;
    }
    if (t < T4) { if (once('star')) { const p = chest(T); blow(ctx, p, f, 3); brt.spark(p, 10, 0.24, [0xffffff, 0xffffff, 0xffc2bd]); ctx.flash(0.35); ctx.slowmo(0.12, 0.5); } stand(L, 1.2); T.override = limp; put(a, lerp(L - 2.9, L - 5, out(seg(t, T3, T4)))); a.override = blend(punch(1), cast(1), ease(seg(t, T3 + 0.06, T4))); film(ctx, m, 'pin', at(L - 9.5, 2, 5.5 * sd), at(L, 4), 56, 0, -0.08 * sd); return; }
    if (t < T6) {                              // pulled off it on the cloth, then he is gone
      const u = seg(t, T4, T5), v = seg(t, T5, T6); put(a, lerp(L - 5, B, out(u))); ink.ribbon(0, h, chest(T, 2.6), 0.6, 0.5 + 0.9 * (1 - u)); stand(lerp(L, L - 4.5, ease(u)), 1.2 + 0.5 * Math.sin(Math.PI * u)); T.override = limp; T.spinX = 0.35 * u; a.override = blend(haul(ease(u)), load(1, 0.03 * Math.sin(t * 90)), ease(seg(u, 0.5, 1))); ink.pool(A, 8 * v, 0.1); if (once('off')) { ctx.say('swingBig', 1, 0.7); fx.burst(at(L, 4), 12, 14, 0xb8a48c, 4); } if (v > 0 && once('ch')) ctx.say('charge', 1, 1.2);
      film(ctx, m, 'line', at(B - 5.5, 2.4, 4 * sd), at(L - 2, 4), lerp(60, 50, u), 0, 0.07 * sd); return;
    }
    if (t < T7) { const u = seg(t, T6, T7); put(a, lerp(B, L - 6, pull(u))); a.override = kneeUp(1); stand(L - 4.5, 1.2); if (once('zip')) { ctx.say('dash', 1, 0.5); for (let i = 0; i < 8; i++) awk.streak(at(B, 1 + i * 0.6, rnd(-1.5, 1.5)), f, 24, 0.5, 0.4, i % 2 ? RED : PINK); } if (tick('sh', 0.02)) shade(ctx, a, 0.35); film(ctx, m, 'line', at(B - 5.5, 2.4, 4 * sd), at(L - 2, 4), 62, 0, 0.07 * sd); return; }
    if (once('end')) {                         // the knee goes through them, and through whatever was behind them
      const p = at(L - 1, 3.6); T.spinX = 0; stand(L - 1, 1.2); boom(m, a, ctx, K, p, f, { ball: 8, shake: 2 }); ink.beam(p, f, 2.2, 40, 0.4); fling(a, T, f, 88, 14, 2.6, ctx); ctx.smash(m.W, T); if (m.W && !m.W.cliff) { T.pos.x = at(L + 4).x; T.pos.z = at(L + 4).z; } fx.debris(at(L), 24, 1.6); fx.burst(at(L, 4), 30, 30, 0xb8a48c, 8); awk.rocks(at(L), 14, 28, 0.8); fx.cracks(at(L), 1.6); mfx.blast(at(L), 24, PINK); awk.billow(at(L), 9, 3, 16, 5, 1, 2, 5); splash(a, at(L), 9, 4, T, ctx);
    }
    const past = m.W && !m.W.cliff ? L + 3 : L - 3, u = seg(t, T7, 2.7); put(a, lerp(L - 4, past, out(u))); a.override = blend(kneeUp(1), blend(sink(0.9), REST, ease(seg(t, 2.75, END[11]))), ease(seg(u, 0.35, 0.8))); if (t < 2.8) film(ctx, m, 'end', at(L - 9 - 3 * u, 4, 11 * sd), at(L + 4, 4), 72, 0, 0.05 * sd); else ctx.cine(null);
  },
  // ---------- Stamped In (move 3, jumping) ----------
  (m, a, t, ctx, once, K) => {
    const { T, f, g, at, put, tick, chest } = K, { fx, mfx, awk, brt, ink } = ctx, A = a.pos, W = mfx.spin, sd = m.side, TOP = 14, KT = [0.66, 0.86, 1.06];
    if (t < 0.6) {                             // a kick from below and a red pillar takes them up, and he goes after them
      const u = seg(t, 0.12, 0.6), y = TOP * out(u); if (t < 0.12) { put(a, lerp(-3, -1.6, out(t / 0.12))); a.override = sink(1); T.override = rocked(0); }
      else { if (once('up')) { const p = at(0); awk.column(p, 1.8, 30, 0.45, RED); blow(ctx, chest(T), UP, 2.4); brt.spark(chest(T), 4, 0.2, STAR); W.wave(V(p.x, p.y + 0.5, p.z), UP, 1, 9, 0.34, WHITE, { thick: 0.3 }); ctx.say('rise', 1, 0.9); ctx.trail(a, 'legR', 2.2); }
        put(T, 0.3, y + 1); T.override = limp; T.spinX = -0.5; put(a, -1.6, Math.max(0, y - 0.6)); a.override = blend(kneeUp(1), tuck, u); }
      film(ctx, m, 'rise', at(-9, 2 + TOP * 0.5 * u, 9 * sd), at(0, 2 + TOP * u), 62); return;
    }
    if (t < 1.25) {                            // three kicks up there, wind round every one
      const n = t < KT[0] ? -1 : t < KT[1] ? 0 : t < KT[2] ? 1 : 2, q = n % 2 ? -1 : 1; put(T, 0.3, TOP + 1 + 0.3 * (n + 1)); T.override = limp; T.spinX = -0.4 - 0.2 * (n + 1); put(a, -1.7, TOP + 0.4);
      const w = seg(t, n < 0 ? 0.6 : KT[n], (n < 0 ? 0.6 : KT[n]) + 0.17); a.yaw = m.yaw + TAU * ease(w) * -q; a.override = round(-q, ease(seg(w, 0.4, 1)));
      if (n >= 0 && n !== m.n) { m.n = n; const p = chest(T, 2.6); blow(ctx, p, V(f.x, 0.3, f.z).normalize(), 1.8 + 0.3 * n); W.wave(V(A.x, A.y + 2.6, A.z), UP, 1.5, 8, 0.3, WHITE, { thick: 0.25 }); mfx.slash(V(A.x, A.y + 2.8, A.z), m.yaw, 6, 0.4 * q, 0.24, n % 2 ? WHITE : RED); ctx.say('swing', 0.8, 0.9 + 0.1 * n); }
      film(ctx, m, 'air', at(-7, TOP + 3, 7 * sd), at(-0.6, TOP + 2.4), 58); return;
    }
    a.yaw = m.yaw;
    if (t < 1.45) { const u = seg(t, 1.25, 1.45); put(T, 0.3, TOP + 2); T.override = limp; put(a, lerp(-1.7, -0.1, u), TOP + 2 + 3 * Math.sin(Math.PI * u * 0.8)); a.spinX = TAU * ease(u); a.override = blend(tuck, heel(1, 0), ease(seg(u, 0.5, 1))); film(ctx, m, 'air', at(-7, TOP + 3, 7 * sd), at(-0.6, TOP + 2.4), 58); return; }
    a.spinX = 0;
    if (t < 1.62) { const v = seg(t, 1.45, 1.62), k = v * v * 0.5 + v * 0.5, yy = lerp(TOP + 2, 0, k); if (once('heel')) { blow(ctx, chest(T, 3.4), down, 2.6); brt.spark(chest(T, 3.4), 5, 0.22, STAR); ctx.say('dash', 0.9, 0.7); }
      put(T, 0.6, yy); T.override = fold; T.spinX = -Math.PI / 2 * v; put(a, 0.2, yy + 2.6); a.override = heel(1, 1); if (tick('ln', 0.02)) rush(ctx, chest(T, 2), down, 3, 14, 3); film(ctx, m, 'fall', at(-10, 2, 9 * sd), chest(T), 64); return; }
    const P = at(1.6);
    if (once('bounce')) { const p = at(0.6); quake(ctx, p, 1.1, { flash: 0.15 }); awk.dome(p, 6, 0.3, WHITE); fx.debris(p, 12, 1); fx.big.dust(p, 8, 2.4, 12, 3); ctx.say('slam', 1, 0.8); awk.raiseMound(P, 1.1, END[12] - 1.6); }
    if (t < 1.95) { const v = seg(t, 1.62, 1.95); put(T, lerp(0.6, 1.6, v), 3.2 * Math.sin(Math.PI * Math.min(1, v * 1.1)) + 1.4 * v); T.override = limp; T.spinX = -Math.PI / 2 - 1.5 * v; put(a, lerp(0.2, 1.2, v), 2.6 + 3 * Math.sin(Math.PI * v)); a.override = blend(heel(1, 1), tuck, Math.sin(Math.PI * v)); film(ctx, m, 'stamp', at(-6, 3.6, 7 * sd), at(1.4, 2), 56); return; }
    if (once('end')) { const p = at(1.6, 2); boom(m, a, ctx, K, p, down, { ball: 7, look: 21 }); ink.spears(P, 6, 0.4); fling(a, T, f, 1, 2, 2.6, ctx); }
    put(T, 1.6, 1.5); T.override = flat; T.lie = 1; T.spinX = 0; put(a, 1.2, 2.8); a.override = blend(sink(1), sink(0.8), 0.5); if (tick('au', 0.25)) shade(ctx, a, 0.3, RED, 0.5);
    film(ctx, m, 'top', at(-5, 4.5, 6 * sd), at(1.4, 2.6), 54);
  },
];

export function stepGarokuFinish(m, a, dt, ctx, once) {
  const n = m.v - 20, t = m.t;
  if (!m.K && n === 11) {                      // turn it all to face whatever is behind them
    const p = m.p0, W = m.W = ctx.near(p, 18); let x = m.f.x, z = m.f.z, d = 9; if (W) { const r = Math.hypot(W.x - p.x, W.z - p.z) || 1; x = (W.x - p.x) / r; z = (W.z - p.z) / r; d = Math.max(1, r - W.r - 1); } m.L = d; m.f.set(x, 0, z); m.yaw = Math.atan2(x, z); a.yaw = m.yaw; m.T.yaw = m.yaw + Math.PI;
  }
  const K = m.K && m.K.ctx === ctx ? m.K.k : (m.K = { ctx, k: kit(m, a, ctx) }).k, T = m.T;
  if (once('touch')) { ctx.hud(false); ctx.trailEnd(); T.f.flash(); ctx.hitstop(0.07); ctx.shake(0.45); ctx.say('heavy', 0.9, 1.1); ctx.brt.spark(K.at(-1, 3.2), 3, 0.14, STAR); }
  FIN[n](m, a, t, ctx, once, K);
  if (t > END[n] - 0.35 && once('back')) ctx.hud(true); if (t < END[n]) return false;
  finish(a, m); a.pos.y = ctx.ground(a.pos.x, a.pos.z); return true;
}
