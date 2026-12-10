// Ghost Kick (the run, the kick, the follow-up) and Dragon Sling. Both work without grabbing anybody first:
// you run or jump at them, and it only counts if you actually reach them.
import { PURPLE, PALE } from './fx.mjs?v=13';
import { c01, ease, out, lerp, seg, V, TAU, fling, floor, splash, crater, finish, look, rocked, limp } from './move-util.mjs?v=1';

const UP = V(0, 1, 0), turn = (from, to, max) => { const d = Math.atan2(Math.sin(to - from), Math.cos(to - from)); return from + Math.max(-max, Math.min(max, d)); };
// another player's run or jump: they say where they are, we only play the motion
const follow = (m, A, dt) => { const k = 1 - Math.exp(-dt * 22); A.x += (m.at.x - A.x) * k; A.z += (m.at.z - A.z) * k; };

// ---------- 2: Ghost Kick ----------
// Burst into a full sprint, shift up a gear halfway and run them down. Reach someone in front of you and he leaps into a flying kick;
// reach nobody and he digs his heels in and skids to a stop. m.hit and m.second are the two that follow.
// c = where his feet are in the stride, k = how fast he's going (0 to 1): arms pump to begin with, then stream out behind him
const runPose = (c, k, lean) => { const q = Math.sin(c), z = Math.cos(c), g = (P) => {
  P.bob = -0.42 - 0.3 * k + Math.abs(z) * 0.34; P.bx = 0.12 + 0.1 * k; P.bz = lean; P.torso.x = 0.5 + 0.35 * k; P.torso.y = 0.28 * q * (1 - k * 0.5); P.by = -0.14 * q; P.head.x = -0.55 - 0.2 * k; P.head.y = -0.2 * q * (1 - k * 0.5);
  P.legL.x = -0.35 - q * 1.35; P.legR.x = -0.35 + q * 1.35; P.legL.b = 0.35 + 1.45 * Math.max(0, z) ** 1.4; P.legR.b = 0.35 + 1.45 * Math.max(0, -z) ** 1.4;
  P.armL.x = lerp(q * 1.25, 1.12 + q * 0.14, k); P.armR.x = lerp(-q * 1.25, 1.12 - q * 0.14, k); P.armL.z = lerp(0.12, 0.42, k); P.armR.z = -P.armL.z; P.armL.b = P.armR.b = lerp(1.5, 0.22, k);
}; g.run = true; return g; };
export function stepGhost(m, a, dt, ctx, once) {
  if (m.second) return stepGhost2(m, a, dt, ctx, once); if (m.hit) return stepKick(m, a, dt, ctx, once);
  const { fx, mfx, awk } = ctx, t = m.t, A = a.pos, TV = 0.11, TG = TV + 0.42, TR = TV + 1.42, TE = TR + 0.6, TOP = 72; m.glide = true;
  if (t < TV) {                                // drop low like a sprinter on the blocks
    if (once('set')) { fx.glow(a.f.spin, 0.3, 2.4); mfx.spin.wave(V(A.x, A.y + 0.5, A.z), UP, 7, 1.5, 0.16, 0xb07aff, { thick: 0.2 }); }
    const u = ease(t / TV); a.override = (P) => { P.bob = -1.15 * u; P.bx = 0.12 * u; P.torso.x = 0.85 * u; P.head.x = -0.75 * u; P.legL.x = -1.35 * u; P.legR.x = 0.95 * u; P.armL.x = 0.95 * u; P.armR.x = -0.9 * u; P.armL.b = 0.4; P.armR.b = 0.7; }; return false;
  }
  if (t < TR) {
    const f = m.f, gear = seg(t, TG, TG + 0.12), yaw0 = a.yaw;
    if (once('stomp')) { mfx.blast(A, 11); fx.ring(A, 10, 0.35, 0xffffff); fx.big.dust(A, 9, 2, 15, 3.4); fx.cracks(A, 0.9); ctx.shake(0.4); ctx.trail(a, 'legR', 1.5); ctx.trail2(a, 'legL', 1.5); m.fov = 13; m.c = 0.6; m.ft = 0; m.lean = 0; m.gt = 0; mfx.spin.wave(V(A.x, A.y + 2.8, A.z), f, 1.5, 6.5, 0.34, 0xc9a2ff); }
    if (t > TG && once('gear')) { const p = V(A.x, A.y + 2.8, A.z); m.fov = 24; mfx.blast(A, 13); mfx.shock(A, 15, 0.35); fx.ring(A, 13, 0.35, 0xffffff); fx.cracks(A, 1.1); fx.big.dust(A, 10, 2, 17, 4); mfx.spin.wave(p, f, 1.5, 11, 0.38, 0xffffff, { thick: 0.2 }); mfx.spin.wave(p, f, 1, 7.5, 0.42, 0x9a4dff, { wait: 0.04 }); awk.star(p, 6, 0.22, 0x7a35ff); fx.glow(a.f.spin, 0.9, 3); fx.speedLines(a.f.spin, 0.5); ctx.shake(0.55); }
    if (m.at) { follow(m, A, dt); a.yaw = turn(a.yaw, m.at.yaw, dt * 12); }
    else {
      const T = m.aim, go = T && !T.ko && !T.locked ? Math.atan2(T.pos.x - A.x, T.pos.z - A.z) : null, s = ctx.steer ? ctx.steer() : null;
      if (go !== null && Math.cos(go - a.yaw) > 0.2) a.yaw = turn(a.yaw, go, dt * 3.4); else if (s !== null) a.yaw = turn(a.yaw, s, dt * 2.8);
    }
    f.set(Math.sin(a.yaw), 0, Math.cos(a.yaw)); m.yaw = a.yaw; const v = TOP * (lerp(0.4, 0.68, out(seg(t, TV, TV + 0.2))) + 0.32 * out(gear));
    a.vel.set(f.x * v, 0, f.z * v); if (!m.at) { A.x += f.x * v * dt; A.z += f.z * v * dt; ctx.collide(A); } A.y = ctx.ground(A.x, A.z);
    // the feet keep up with the ground, and he leans into the turns
    const rate = dt > 0 ? Math.atan2(Math.sin(a.yaw - yaw0), Math.cos(a.yaw - yaw0)) / dt : 0; m.lean += (Math.max(-0.5, Math.min(0.5, -rate * 0.16)) - m.lean) * (1 - Math.exp(-dt * 10)); m.c += dt * lerp(17, 25, gear); a.override = runPose(m.c, c01((t - TV) / (TG - TV) * 0.45 + gear * 0.55), m.lean);
    const st = Math.floor(m.c / Math.PI); if (st !== m.ft) { m.ft = st; const i = st % 2 ? 1 : -1, p = V(A.x + f.z * i * 0.7, A.y, A.z - f.x * i * 0.7); fx.ring(p, gear ? 5 : 3.5, 0.25, i > 0 ? 0xb07aff : PALE); fx.big.dust(p, 3, 0.8, 8, 2.8); if (gear && i > 0) fx.cracks(p, 0.5); ctx.say('step', 1, 0.8); if (gear) ctx.shake(0.12); }
    const k = Math.floor((t - TV) / 0.06); if (k !== m.gt) { m.gt = k; mfx.spin.ghost(a.f, gear ? 0.42 : 0.3, k % 2 ? 0x6a2cff : 0xa05cff, 0.5, f.clone().multiplyScalar(-16)); const i = k % 2 ? 1 : -1; awk.streak(V(A.x - f.x * 2 + f.z * i * 1.6, A.y + 1.2 + (k % 3) * 1.5, A.z - f.z * 2 - f.x * i * 1.6), V(-f.x, 0, -f.z), gear ? 17 : 10, 0.3, 0.22, k % 3 ? 0x8a55ff : 0xffffff); }
    if (!m.at && t > TV + 0.05) { const T = ctx.find(6.2); if (T && (T.pos.x - A.x) * f.x + (T.pos.z - A.z) * f.z > 0) { a.vel.set(0, 0, 0); m.next = T; return true; } }
    // from the side and low down, so you see the legs go (aimed ahead of him, because the camera trails behind at this speed)
    { const s = ease(seg(t, TV, TV + 0.3)); const q = s * (v / 7 + 4); ctx.cine(look(V(A.x + f.x * q, 0, A.z + f.z * q), A.y + lerp(4.2, 3, s), a.yaw + Math.PI + m.side * lerp(0.1, 0.92, s), lerp(0.2, 0.1, s), lerp(14, 9.5 + gear, s), 70 + 14 * gear)); }
    return false;
  }
  // nobody there: heels in, lean back, slide to a stop
  if (once('skid')) { ctx.cine(null); ctx.trailEnd(); m.fov = 0; m.v = TOP; fx.ring(A, 6, 0.3, PALE); m.gt = -1; }
  const f = m.f, u = seg(t, TR, TR + 0.36), up = ease(seg(t, TR + 0.32, TE)); m.v = TOP * (1 - out(u)) * 0.85; a.vel.set(0, 0, 0);
  if (m.at) follow(m, A, dt); else { A.x += f.x * m.v * dt; A.z += f.z * m.v * dt; ctx.collide(A); } A.y = ctx.ground(A.x, A.z);
  const k = Math.floor((t - TR) / 0.05); if (u < 0.75 && k !== m.gt) { m.gt = k; fx.big.dust(V(A.x + f.x * 1.6, A.y, A.z + f.z * 1.6), 3, 0.9, 9, 2.8); fx.burst(V(A.x + f.x * 1.8, A.y + 0.3, A.z + f.z * 1.8), 3, 9, PALE, 4); }
  const w = out(seg(t, TR, TR + 0.1)) * (1 - up), sh = Math.sin(t * 46) * 0.03 * (1 - u);
  a.override = (P) => { P.bob = -0.62 * w; P.bx = -0.3 * w; P.by = 0.3 * w; P.sx = sh; P.torso.x = -0.12 * w; P.torso.y = -0.3 * w; P.head.x = 0.3 * w; P.head.y = -0.2 * w; P.legL.x = -1.1 * w; P.legL.b = 0.05; P.legR.x = 0.35 * w; P.legR.b = 0.9 * w; P.armL.x = -0.9 * w; P.armL.z = 0.1 + 0.75 * w; P.armR.x = 0.5 * w; P.armR.z = -0.1 - 1.05 * w; P.armL.b = P.armR.b = 0.35 * w; };
  if (t < TE) return false;
  finish(a, m); return true;
}

// the flying kick, straight through whoever is in front
function stepKick(m, a, dt, ctx, once) {
  const { fx, mfx, awk, H } = ctx, t = m.t, A = a.pos, T = m.T, f = m.f, TK = 0.15, TH = 0.42, TL = 0.6, TE = 0.98;
  if (once('leap')) { ctx.trail(a, 'legR', 2.4); fx.glow(a.f.spin, 0.4, 2.8); fx.big.dust(A, 5, 1.4, 8, 2.6); m.gt = -1; m.gr = ctx.ground(A.x, A.z); m.X = V(m.p0.x - f.x * 3.3, 0, m.p0.z - f.z * 3.3); }
  const X = m.X, u = seg(t, 0, TK), g = ctx.ground(A.x, A.z);
  if (t < TK) { A.x = lerp(m.a0.x, X.x, u); A.z = lerp(m.a0.z, X.z, u); A.y = ctx.ground(A.x, A.z) + 1.5 * out(u); T.override = rocked(0, 0.35); }
  else {
    if (once('kick')) {
      const p = V(m.p0.x - f.x * 0.6, m.p0.y + H * 0.56, m.p0.z - f.z * 0.6), back = V(p.x + f.x * 1.2, p.y, p.z + f.z * 1.2), w = mfx.spin;
      // rings stand in the way he was going, each one further on and opening a beat later
      [[0, 2, 10, 0.5, 0xffffff], [4, 1.5, 8, 0.48, 0xb06bff], [9, 1.2, 6.5, 0.46, 0x8a3dff], [15, 1, 5, 0.44, 0xd9b0ff]].forEach(([d, r0, r1, s, c], i) => w.wave(V(p.x + f.x * d, p.y + d * 0.12, p.z + f.z * d), f, r0, r1, s, c, { wait: i * 0.035, thick: 0.3 + i * 0.05, dir: i % 2 ? -1 : 1 }));
      awk.star(back, 7.5, 0.3, 0x7a35ff); awk.tunnel(p, a.yaw, 34, 3.4, 0.42, 0xa65cff); fx.big.spark(p, 5, 0xe0c2ff); fx.burst(p, 30, 30, PURPLE, 6); fx.burst(p, 10, 22, 0xffffff, 4); fx.ring(A, 11, 0.35, 0xffffff);
      for (let i = 0; i < 9; i++) { const q = i / 9 * TAU, s = V(f.z, 0, -f.x).multiplyScalar(Math.cos(q)).addScaledVector(UP, Math.sin(q)); awk.streak(p.clone().addScaledVector(s, 2.2).addScaledVector(f, 5), f.clone().multiplyScalar(2.2).addScaledVector(s, 0.9), 13, 0.42, 0.28, i % 3 ? 0x9a4dff : 0xe9d6ff, (i % 3) * 0.02); }
      // knocked right out of himself: his ghost flies on ahead of the body
      w.ghost(T.f, 0.6, 0xb98aff, 1.1, f.clone().multiplyScalar(46).addScaledVector(UP, 9)); w.ghost(T.f, 0.42, 0x7a35ff, 0.8, f.clone().multiplyScalar(22).addScaledVector(UP, 4));
      ctx.hit(T, 10, true, a); T.f.flash(0.2); fling(a, T, f, 58, 25, 2.4, ctx); m.landed = true; ctx.hitstop(0.13); ctx.shake(1); ctx.flash(0.28); ctx.impact(); ctx.slowmo(0.22, 0.45);
    }
    const s = seg(t, TK, TL); A.x = X.x + f.x * 5 * out(s); A.z = X.z + f.z * 5 * out(s); ctx.collide(A); A.y = ctx.ground(A.x, A.z) + 1.5 * (1 - ease(seg(t, TK + 0.1, TH)));
    const k = Math.floor((t - TK) / 0.06); if (k !== m.gt && T.tumble && t < 0.8) { m.gt = k; mfx.spin.ghost(T.f, 0.3, 0x6a2cff, 0.55); }
  }
  if (t > TK + 0.2 && once('end')) ctx.trailEnd();
  if (t > TH && once('land')) { fx.big.dust(A, 6, 1.5, 9, 2.8); fx.ring(A, 5, 0.3, PALE); }
  const d = ease(seg(t, TH - 0.12, TH + 0.06)), o = 1 - ease(seg(t, TE - 0.3, TE)), e = out(seg(t, 0.05, TK)); a.yaw = m.yaw;
  a.override = (P) => {                        // knee up, hip turned over, leg snapped out flat; then down onto the front foot
    P.bx = lerp(-0.42 * e, 0, d); P.by = lerp(-0.3 * e, -0.45, d) * o; P.sz = 0.7 * e * (1 - d); P.torso.x = lerp(0.1, 0.6, d) * o; P.torso.y = lerp(0.25, 0.3, d) * o; P.head.x = lerp(0.3, -0.5, d) * o; P.head.y = lerp(0.5, 0.2, d) * o; P.bob = -1.05 * d * o;
    P.legR.x = lerp(lerp(-0.9, -1.42, e), -1.25, d) * o; P.legR.b = lerp(1.7 * (1 - e) + 0.02, 0.3, d) * o; P.legL.x = lerp(0.35, 0.95, d) * o; P.legL.b = lerp(1.5, 0.2, d) * o;
    P.armL.x = lerp(-1.3, -0.6, d) * o; P.armL.b = 1 * o; P.armL.z = 0.1 + 0.2 * o; P.armR.x = lerp(0.9, 0.7, d) * o; P.armR.z = -0.1 - 0.6 * o; P.armR.b = 0.4 * o;
  };
  // swing the camera out to the side a little so you can see the kick land
  if (t < 0.62) ctx.cine({ ...look(V(A.x + f.x * 3, 0, A.z + f.z * 3), g + 3.4, m.camYaw + 0.62 * m.side, 0.14, 13, 70) }); else ctx.cine(null);
  if (t < TE) return false;
  if (T && T.locked) fling(a, T, f, 20, 10, 1.4, ctx);
  A.y = g; finish(a, m); return true;
}

// press it again while they're still flying: vanish, and axe-kick them into the floor
function stepGhost2(m, a, dt, ctx, once) {
  const { fx, mfx } = ctx, t = m.t, A = a.pos, T = m.T, TA = 0.14, TK = 0.42, TH = 0.5, TE = 0.92;
  if (once('stomp')) { mfx.spin.ghost(a.f, 0.5, 0x9a5cff, 1); mfx.blast(A, 8); fx.ring(A, 8, 0.3, 0xffffff); m.h = Math.max(5.5, T.pos.y - ctx.ground(T.pos.x, T.pos.z) + 1.5); m.X = T.pos.clone(); m.ty = T.pos.y; }
  const X = m.X, g = ctx.ground(X.x, X.z), f = m.f;
  a.f.root.visible = t >= TA;
  if (t < TA) { T.pos.y = lerp(m.ty, g + m.h, out(t / TA)); T.spinX = 0; T.lie = 0.6; T.override = limp; return false; }
  if (once('appear')) { fx.burst(V(X.x, g + m.h + 4, X.z), 12, 14, PURPLE); mfx.coil(a.f.spin, TK - TA, 0.8); mfx.spin.wave(V(X.x, g + m.h + 5, X.z), V(f.z, 0, -f.x), 1.5, 6.5, 0.34, 0xb06bff); ctx.trail(a, 'legR', 2.4); ctx.say('rise', 0.6, 1.2); }
  if (t < TK) {                                // hang above them, one full front flip, heel up
    const u = seg(t, TA, TK); A.set(X.x - f.x * 1.6, g + m.h + 3.2, X.z - f.z * 1.6); a.spinX = TAU * ease(u); T.pos.set(X.x, g + m.h, X.z); T.lie = 0.8;
    a.override = (P) => { P.legR.x = lerp(-0.8, -2.7, u); P.legR.b = 0.1; P.legL.x = -0.5; P.legL.b = 1.5; P.torso.x = 0.3 - 0.5 * u; P.armL.z = 1; P.armR.z = -1; P.armL.b = P.armR.b = 0.5; }; return false;
  }
  if (t < TH) { const u = seg(t, TK, TH); A.y = g + (m.h + 3.2) * (1 - u * u) + 0.5 * u; T.pos.y = g + m.h * (1 - u * u); T.lie = 1; a.spinX = 0; a.override = (P) => { P.legR.x = lerp(-2.7, -0.8, out(u)); P.legR.pz = 0.35; P.legL.x = 0.4; P.legL.b = 1.1; P.torso.x = lerp(-0.2, 0.4, u); P.armL.z = 1.2; P.armR.z = -1.2; }; return false; }
  if (once('slam')) {
    ctx.trailEnd(); const p = V(X.x, g, X.z); ctx.hit(T, 8, true, a); splash(a, p, 7, 3, T, ctx);
    mfx.slash(V(p.x, g + 3, p.z), m.yaw, 8, Math.PI / 2, 0.3); mfx.shock(p, 15, 0.45); fx.ring(p, 13, 0.4, 0xffffff); fx.big.impact(V(p.x, g + 1, p.z), 11, 0.4); fx.big.whirl(p, 14, 0.4); ctx.slam(p, 4.4, 0.8); fx.big.craterRocks(p, 10, 3.8, 7); fx.debris(p, 16, 0.9); fx.cracks(p, 1.4); fx.big.dust(p, 9, 3, 15, 3.6); fx.burst(V(p.x, g + 1, p.z), 20, 18, PURPLE, 9);
    ctx.shake(0.95); ctx.hitstop(0.11); ctx.flash(0.25);
  }
  const o = 1 - ease(seg(t, TE - 0.28, TE)); A.y = ctx.ground(A.x, A.z); T.lie = 1; T.pos.y = ctx.ground(X.x, X.z) + Math.sin(Math.PI * seg(t, TH, TH + 0.3)) * 0.9;
  a.override = (P) => { P.bob = -0.8 * o; P.torso.x = 0.45 * o; P.legR.x = -0.95 * o; P.legL.x = 0.75 * o; P.armL.z = 0.1 + 0.9 * o; P.armR.z = -0.1 - 0.9 * o; P.armL.b = P.armR.b = 0.5; };
  if (t < TE) return false;
  floor(a, T, ctx); finish(a, m); return true;
}

// ---------- 3: Dragon Sling ----------
// He winds up, whips himself high into the air spinning with rings of wind rolling off him, curls into a
// wheel at the top and comes down like a saw. Everyone near where he lands is blown away.
export function stepSling(m, a, dt, ctx, once) {
  const { fx, mfx, awk } = ctx, t = m.t, A = a.pos, f = m.f, w = mfx.spin, top = 33, TG = 0.28, TU = 1.02, TF = 1.2, TI = 1.52, TE = 2.24; m.glide = true;
  if (!m.X) { m.X = m.a0.clone(); if (m.aim) m.X.set(m.aim.pos.x, 0, m.aim.pos.z); else m.X.addScaledVector(f, 10); ctx.collide(m.X); m.gt = -1; }
  const X = m.X, T = m.aim;
  if (T && !m.at && t < TF) { if (!T.ko) { const dx = T.pos.x - X.x, dz = T.pos.z - X.z, d = Math.hypot(dx, dz), s = Math.min(d, 24 * dt); if (d > 0.01 && Math.hypot(T.pos.x - m.a0.x, T.pos.z - m.a0.z) < 34) { X.x += dx / d * s; X.z += dz / d * s; } } }
  if (t < TI) { if (m.at) { follow(m, A, dt); X.x = A.x; X.z = A.z; } else { const u = ease(seg(t, TG, TF)); A.x = lerp(m.a0.x, X.x, u); A.z = lerp(m.a0.z, X.z, u); } }
  const g = ctx.ground(A.x, A.z), mid = () => V(A.x, A.y + 2.9, A.z);
  if (t < TG) {                                // wind up: coil away from the spin, air pulled in
    if (once('charge')) { fx.glow(a.f.spin, TG, 2.6); fx.glow(a.f.hand.R, TG, 2.4); for (let i = 0; i < 3; i++) w.wave(V(A.x, g + 0.6 + i * 1.7, A.z), UP, 9 - i, 1.6, 0.22, i % 2 ? 0xffffff : 0x9a4dff, { wait: i * 0.04, thick: 0.18 }); fx.big.whirl(A, 9, 0.3); }
    const u = ease(t / TG); A.y = g; a.yaw = m.yaw - 1.2 * u;
    a.override = (P) => { P.bob = -1.35 * u; P.torso.x = 0.5 * u; P.torso.y = -0.75 * u; P.head.y = 0.8 * u; P.head.x = -0.4 * u; P.legL.x = -0.95 * u; P.legR.x = 0.75 * u; P.armL.x = -0.7 * u; P.armL.z = -0.35 * u; P.armL.b = 0.9 * u; P.armR.x = 0.7 * u; P.armR.z = -0.8 * u; P.armR.b = 0.3; }; return false;
  }
  if (t < TU) {                                // up, spinning, a ring of wind thrown off every half turn
    if (once('launch')) { mfx.blast(m.a0, 14); mfx.shock(m.a0, 17, 0.45); fx.ring(m.a0, 12, 0.4, 0xffffff); fx.big.dust(m.a0, 11, 2.5, 17, 4); ctx.slam(V(m.a0.x, 0, m.a0.z), 3, 0.5); fx.debris(m.a0, 10, 0.8); mfx.coil(a.f.spin, TU - TG + 0.1, 1.25); ctx.trail(a, 'armR', 1.8); ctx.trail2(a, 'armL', 1.8); ctx.shake(0.75); ctx.flash(0.2); ctx.hitstop(0.04); }
    const u = seg(t, TG, TU); A.y = g + top * out(u) ; a.yaw = m.yaw - 1.2 + (TAU * 6 + 1.2) * (u * 0.45 + out(u) * 0.55);
    const k = Math.floor((t - TG) / 0.062); if (k !== m.gt) { m.gt = k; const c = [0xffffff, 0x9a4dff, 0xd2a6ff][k % 3]; w.wave(mid(), V((k % 2 ? 1 : -1) * 0.16, 1, ((k >> 1) % 2 ? 1 : -1) * 0.14), 2.2, 6 + (k % 3) * 1.3, 0.5, c, { dir: -1, thick: 0.26 + (k % 3) * 0.08, alpha: 0.95 }); }
    const s = ease(c01(u * 5));
    a.override = (P) => { P.torso.x = 0.06; P.armL.z = lerp(0.2, 1.5, s); P.armR.z = -lerp(0.2, 1.5, s); P.armL.b = P.armR.b = 0.12; P.legL.x = -1.25 * s; P.legL.b = 1.75 * s; P.legR.x = 0.12; P.legR.b = 0.25 * s; P.head.x = -0.25; };
  } else if (t < TF) {                         // top of the arc: a still moment, then he curls up
    if (once('hang')) { ctx.trailEnd(); w.wave(mid(), UP, 3, 13, 0.5, 0xffffff, { thick: 0.16 }); fx.glow(a.f.spin, 0.5, 4.2); ctx.slowmo(0.16, 0.45); fx.ring(X, 12, 0.5, 0xb06bff); }
    const u = seg(t, TU, TF); A.y = g + top + Math.sin(Math.PI * u) * 1.2; a.yaw = m.yaw; a.spinX = 0.9 * ease(u);
    a.override = (P) => { P.torso.x = 0.75 * u; P.head.x = 0.35 * u; P.legL.x = lerp(-1.25, -1.7, u); P.legR.x = lerp(0.1, -1.5, u); P.legL.b = lerp(1.75, 1.6, u); P.legR.b = lerp(0.25, 1.5, u); P.armL.x = P.armR.x = lerp(0, -2.3, u); P.armL.z = lerp(1.5, 0.25, u); P.armR.z = -lerp(1.5, 0.25, u); P.armL.b = P.armR.b = 0.5 * u; };
    if (!m.at && u > 0.6 && ctx.last) { let b = 7.5, n = null; const low = ctx.others.filter((d) => { const q = Math.hypot(d.pos.x - A.x, d.pos.z - A.z); return q < 15 && !d.ko && !d.locked && !(d.down > 0) && !(d.guard > 0) && d.pos.y - ctx.ground(d.pos.x, d.pos.z) < 5 && ctx.last(11, d, 20); }).slice(0, 4);
      if (low.length > 1) { m.next = low[0]; m.more = low.slice(1); m.fin = 11; return true; }      // two or more nearly out: one for the dragon
      for (const d of ctx.others) { const q = Math.hypot(d.pos.x - A.x, d.pos.z - A.z); if (q < b && !d.ko && !d.locked && !(d.down > 0) && !(d.guard > 0) && d.pos.y - ctx.ground(d.pos.x, d.pos.z) < 5 && ctx.last(9, d, 20)) { b = q; n = d; } } if (n) { m.next = n; m.fin = 9; return true; } }
  } else if (t < TI) {                         // and down, rolling over and over like a blade
    if (once('dive')) { awk.wheel(A, 6.4, TI - TF + 0.02, 0x9a3dff, 0.5, -1, a.f.spin); mfx.beam(a.f.spin, TI - TF + 0.05, 20, false, 2.8); m.side3 = V(f.z, 0, -f.x); fx.speedLines(a.f.spin, 0.25); m.gt = -1; }
    const u = seg(t, TF, TI); A.y = g + top * (1 - u ** 1.9); a.yaw = m.yaw; a.spinX = 0.9 + (TAU * 4 - 0.9) * u;
    const k = Math.floor((t - TF) / 0.045); if (k !== m.gt) { m.gt = k; w.wave(mid(), m.side3, 3, 6.5, 0.36, k % 2 ? 0xffffff : 0x8a3dff, { thick: 0.4, dir: -1 }); w.ghost(a.f, 0.22, 0x7a35ff, 0.6); }
    a.override = (P) => { const o = ease(seg(u, 0.72, 1)); P.torso.x = 0.75; P.legL.x = lerp(-1.7, -1.3, o); P.legR.x = lerp(-1.5, 0.6, o); P.legL.b = lerp(1.6, 1.3, o); P.legR.b = lerp(1.5, 0.9, o); P.armL.x = lerp(-2.3, 0.4, o); P.armR.x = lerp(-2.3, -2.9, o); P.armL.z = 0.3 + 0.5 * o; P.armR.z = -0.2; P.armR.b = 0.2; };
  } else {                                     // fist through the floor
    if (once('impact')) {
      const p = V(A.x, g, A.z); m.L = p; a.spinX = 0; crater(p, g, 1.3, ctx, false); mfx.blast(p, 22, 0xe4ccff); awk.fan(p, 15, 0.4, 0xf0e4ff); awk.dome(p, 16, 0.5, 0xd9b0ff);
      [[2, 20, 0.6, 0xffffff], [2, 15, 0.7, 0x9a4dff], [2, 24, 0.8, 0xc99aff]].forEach(([r0, r1, d, c], i) => w.wave(V(p.x, g + 1 + i * 0.7, p.z), UP, r0, r1, d, c, { wait: i * 0.07, thick: 0.2 }));
      for (const d of ctx.others) {
        if (d.ko || d.locked || d.guard > 0 || d.pos.y - ctx.ground(d.pos.x, d.pos.z) > 9) continue; const dx = d.pos.x - p.x, dz = d.pos.z - p.z, q = Math.hypot(dx, dz); if (q > 14) continue;
        const n = q > 0.4 ? V(dx / q, 0, dz / q) : f.clone(), near = q < 7; ctx.hit(d, near ? 20 : 11, true, a); w.ghost(d.f, 0.45, 0xb98aff, 0.9, V(n.x * 16, 22, n.z * 16)); fling(a, d, n, near ? 30 : 24, near ? 44 : 26, 2, ctx);
      }
      ctx.slowmo(0.35, 0.35);
    }
    A.copy(m.L); A.y = ctx.ground(A.x, A.z); a.spinX = 0; a.yaw = m.yaw; const o = 1 - ease(seg(t, TI + 0.36, TE)), s = Math.sin(t * 60) * 0.03 * (1 - seg(t, TI, TI + 0.25));
    a.override = (P) => { P.bob = -1.45 * o; P.sx = s; P.torso.x = 0.95 * o; P.torso.y = -0.35 * o; P.head.x = -0.55 * o; P.legL.x = -1.5 * o; P.legR.x = 1.15 * o; P.armR.x = -0.75 * o; P.armR.z = -0.1 + 0.2 * o; P.armR.b = 0.02; P.armL.x = 0.9 * o; P.armL.z = 0.1 + 0.85 * o; P.armL.b = 0.25 * o; };
    if (t > TI + 0.36 && once('land')) fx.big.dust(A, 4, 1.4, 5, 2.4);
  }
  // behind him: up with him, then pulled back and tipped over to watch him come down
  // (the camera aims a little ahead of him, or he'd leave the top of the screen)
  const h = A.y - g, hL = top * out(seg(t + 0.15, TG, TU)); if (t < TU) ctx.cine(look(A, g + hL * 0.97 + 3.4, m.camYaw, lerp(0.3, 0.16, seg(t, TG, TU)), 17 + h * 0.04, 72)); else if (t < TI) ctx.cine(look(A, g + h * 0.8 + 2.6, m.camYaw, lerp(0.2, 0.5, seg(t, TU, TI)), 21, 72)); else if (t < TE - 0.2) ctx.cine(look(A, g + 2.4, m.camYaw, 0.4, 24, 68)); else ctx.cine(null);
  if (t < TE) return false;
  finish(a, m); return true;
}
