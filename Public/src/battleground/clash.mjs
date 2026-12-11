// Clash: a rare moment. Now and then a downed fighter on their last bit of health gets the chance
// to press E and get up swinging. The sky goes dark, both
// fighters trade a storm of punches, then lock fists with their energy pouring into one orb.
// Both sides mash the whole time; whoever pushes it through blasts the other one away.
import * as THREE from '/vendor/three/three.module.min.js';

// chance = odds per knockdown, rest = seconds before anyone can clash again
// force = the test button: the next knockdown always clashes
export const CLASH = { maxHp: 25, chance: 0.15, rest: 0, restT: 60, force: false, inT: 0.42, flurry: 1.3, dur: 3.9, outT: 0.8, push: 0.06, dmg: 10, gap: 2.35 };
const BEAT = 0.105;
const c01 = v => v < 0 ? 0 : v > 1 ? 1 : v;
const ease = v => v * v * (3 - 2 * v);
const lerp = (a, b, t) => a + (b - a) * t;

export function canClash(d, other) {
  if (!d || !other || d.remote || other.remote || d.ko || other.ko || d.locked || other.locked || other.move) return false;
  if (!(d.down > 0) || d.brace || d.hp > CLASH.maxHp) return false;
  if (Math.hypot(d.pos.x - other.pos.x, d.pos.z - other.pos.z) >= 30) return false;
  if (CLASH.force) return true;
  if (CLASH.rest > 0) return false;
  if (d.luck === undefined) d.luck = Math.random() < CLASH.chance;        // one roll per knockdown, cleared when they get up
  return d.luck;
}

// def = the downed fighter who started it, att = the one who knocked them down
// colors = [def's energy, att's energy]
export function startClash(def, att, colors) {
  const dir = new THREE.Vector3(att.pos.x - def.pos.x, 0, att.pos.z - def.pos.z);
  if (dir.lengthSq() < 0.25) dir.set(Math.sin(att.yaw + Math.PI), 0, Math.cos(att.yaw + Math.PI));
  dir.normalize();
  const M = new THREE.Vector3((def.pos.x + att.pos.x) / 2, 0, (def.pos.z + att.pos.z) / 2);
  for (const e of [def, att]) {
    e.locked = true; e.attack = null; e.move = null; e.dashT = 0; e.block = false; e.override = null; e.hurtT = 0;
    e.vel.set(0, 0, 0); e.spinX = 0; e.from = e.pos.clone(); e.from.y = 0;
  }
  def.down = 0; def.luck = undefined; CLASH.rest = CLASH.restT; CLASH.force = false;
  return { def, att, t: 0, power: 0, show: 0, M, dir, phase: 'in', winner: null, colors, dust: 0, botT: [0, 0], beat: -1, kick: 0, locked: false };
}

// side: +1 = def (pushes toward att), -1 = att
export function mash(c, side) {
  if (c.phase !== 'clash') return;
  c.power = Math.max(-1, Math.min(1, c.power + side * CLASH.push));
  if (c.t < CLASH.flurry) c.power = Math.max(-0.55, Math.min(0.55, c.power));       // can't be over before the fists lock
  c.kick = 1;
}

// returns true when finished. ctx = { fx, clashFx, H, hit, shake, hitstop, flash, slowmo, cine, dim, impact, ground, slam }
// bots: { def: rate | 0, att: rate | 0 } mashes per second for computer-controlled sides
export function stepClash(c, dt, ctx, bots) {
  c.t += dt; c.kick = Math.max(0, c.kick - dt * 6);
  const { def, att, dir, M } = c, H = ctx.H, fx = ctx.fx, big = fx.big, gy = (p) => ctx.ground(p.x, p.z);
  c.show += (c.power - c.show) * (1 - Math.exp(-dt * 14));
  const contact = M.clone().addScaledVector(dir, c.show * 1.7);
  const yawDef = Math.atan2(dir.x, dir.z), yawAtt = yawDef + Math.PI;
  const place = (gap) => { def.pos.copy(contact).addScaledVector(dir, -gap); att.pos.copy(contact).addScaledVector(dir, gap); def.pos.y = gy(def.pos); att.pos.y = gy(att.pos); };
  const colD = c.colors[0], colA = c.colors[1];
  const mid = contact.clone(); mid.y = gy(contact) + H * 0.64;
  // the human stays on the left side of the screen
  const side = (bots.att && !bots.def ? yawAtt : yawDef) + Math.PI / 2;
  let view;

  if (c.phase === 'in') {
    const u = c01(c.t / CLASH.inT), k = ease(u);
    def.pos.lerpVectors(def.from, M.clone().addScaledVector(dir, -CLASH.gap), k); att.pos.lerpVectors(att.from, M.clone().addScaledVector(dir, CLASH.gap), k);
    def.pos.y = gy(def.pos) + Math.sin(u * Math.PI) * 1.6; att.pos.y = gy(att.pos);
    def.yaw = yawDef; att.yaw = yawAtt; def.lie = Math.max(0, def.lie - dt * 6);
    def.override = att.override = (P) => {
      P.bob = -0.5 * k; P.by = -0.45 * k; P.torso.y = -0.5 * k; P.torso.x = 0.3; P.head.y = 0.8 * k; P.head.x = -0.15;
      P.armR.x = 1.0 * k; P.armR.z = -0.45; P.armR.py = 0.2 * k; P.armR.pz = -0.3 * k; P.armL.x = -1.3; P.armL.z = -0.1; P.armL.pz = 0.3;
      P.legL.x = -0.7 * k; P.legR.x = 0.7 * k;
    };
    ctx.dim(0.95 * k);
    view = { yaw: side + 0.9 - 0.45 * k, pitch: 0.2, dist: 16 - 4 * k, fov: 58, roll: 0.05 };
    if (u >= 1) {
      c.phase = 'clash'; c.t = 0;
      ctx.flash(0.45); ctx.impact(); ctx.shake(0.8); ctx.hitstop(0.09);
      fx.ring(M, 9, 0.4, 0xffffff); fx.ring(M, 14, 0.55, colA); fx.ring(M, 11, 0.5, colD);
      big.dust(M, 10, 3, 15, 3.4); big.lightning(M, 3, 6);
    }
  } else if (c.phase === 'clash') {
    // computer-controlled sides mash at their own speed
    for (const [i, rate, s] of [[0, bots.def, 1], [1, bots.att, -1]]) if (rate) { c.botT[i] -= dt; while (c.botT[i] <= 0) { c.botT[i] += 1 / (rate * (0.75 + Math.random() * 0.5)); mash(c, s); } }
    const lockT = c.t - CLASH.flurry;

    if (lockT < -0.2) {
      // ---- flurry: fists meet over and over, high, low, left, right ----
      place(CLASH.gap + 0.1);
      const n = Math.floor(c.t / BEAT), f = c.t / BEAT - n, rt = n % 2 === 0, hi = [0, 0.5, -0.45, 0.25, -0.2, 0.6, -0.5][n % 7];
      const out = f < 0.4 ? 1 - (1 - f / 0.4) ** 3 : 1 - ease((f - 0.4) / 0.6) * 0.75;
      const swing = (lead) => (P) => {
        const R = rt ? P.armR : P.armL, O = rt ? P.armL : P.armR, d = rt ? 1 : -1, w = lead * c.show;
        R.x = lerp(-0.6, -1.8 - hi * 0.5, out); R.z = lerp(d * 0.5, d * 0.1, out); R.pz = 0.65 * out; O.x = lerp(-1.4, 0.3, out); O.z = -d * lerp(0.3, -0.45, out); O.pz = -0.25 * out;
        P.torso.y = d * 0.62 * out; P.by = d * 0.22 * out; P.head.y = -d * 0.75 * out; P.torso.x = 0.26 + w * 0.2; P.head.x = -0.2; P.torso.z = hi * 0.1;
        P.legL.x = -0.6 - d * 0.14 * out; P.legR.x = 0.62 - d * 0.14 * out; P.bob = -0.38 - 0.12 * out; P.sz = 0.16 * out;
      };
      def.override = swing(1); att.override = swing(-1);
      if (n !== c.beat) {
        c.beat = n;
        const at = mid.clone(); at.y += hi * 1.1; at.x += dir.z * (rt ? -0.45 : 0.45); at.z -= dir.x * (rt ? -0.45 : 0.45);
        fx.burst(at, ctx.low ? 4 : 8, 17, n % 2 ? colA : colD, 2); fx.burst(at, 3, 11, 0xffffff, 1);
        ctx.shake(0.24 + n * 0.012);
        if (n % 4 === 3) { fx.ring(contact, 8, 0.3, n % 8 === 3 ? colA : colD); big.dust(contact, 4, 1.5, 9, 2.6); }
        const e = n % 2 ? att : def; fx.glow(rt ? e.f.hand.R : e.f.hand.L, 0.12, 1.6);
      }
      const u = c.t / (CLASH.flurry - 0.2);
      view = { yaw: side + 0.45 - 0.95 * ease(u), pitch: 0.12, dist: 11.5 - 1.5 * u, fov: 52, roll: 0.05 - 0.1 * u };
      ctx.clashFx.set(mid, def.pos, att.pos, dir, c.show, colD, colA, false);
    } else if (lockT < 0) {
      // ---- both leap back and wind up the big one ----
      const u = c01((lockT + 0.2) / 0.2), open = u < 0.6 ? ease(u / 0.6) : 1 - ((u - 0.6) / 0.4) ** 3;
      place(CLASH.gap + 2.4 * open);
      def.override = att.override = (P) => {
        P.bob = -0.65 * open; P.by = -0.5 * open; P.torso.y = -0.6 * open; P.head.y = 1 * open; P.torso.x = 0.35; P.head.x = -0.3;
        P.armR.x = lerp(-1.5, 1.2, open); P.armR.z = -0.4 * open; P.armR.pz = -0.35 * open; P.armR.py = 0.2 * open; P.armL.x = -1.2; P.armL.pz = 0.3;
        P.legL.x = -0.8; P.legR.x = 0.8;
      };
      view = { yaw: side - 0.5, pitch: 0.08, dist: 13, fov: 56, roll: -0.05 };
      ctx.clashFx.set(mid, def.pos, att.pos, dir, c.show, colD, colA, false);
    } else {
      // ---- locked: fist on fist, energy pouring in ----
      if (!c.locked) {
        c.locked = true;
        ctx.impact(); ctx.flash(0.6); ctx.shake(1.1); ctx.hitstop(0.13);
        fx.ring(contact, 17, 0.6, 0xffffff); fx.ring(contact, 13, 0.5, colD); fx.ring(contact, 10, 0.42, colA);
        fx.burst(mid, 30, 28, colA, 5); fx.burst(mid, 20, 24, colD, 5);
        big.lightning(contact, 5, 8); big.dust(contact, 8, 4, 17, 3.4); big.craterRocks(contact, 12, 3.4, 5.2);
      }
      place(CLASH.gap);
      const tr = Math.sin(c.t * 71) * 0.035 + Math.sin(c.t * 47) * 0.025, heave = Math.sin(c.t * 9) * 0.04;
      const push = (w, s) => (P) => {                        // w > 0: driving forward. w < 0: being bent back, feet sliding
        const g = Math.max(0, w), b = Math.max(0, -w);
        P.armR.x = -1.84 + tr * s; P.armR.z = 0.12; P.armR.pz = 0.62 - 0.28 * b; P.armL.x = -1.35 - 0.1 * b + tr; P.armL.z = -0.62; P.armL.pz = 0.45;      // off hand braces the arm
        P.torso.y = 0.42; P.by = 0.18; P.head.y = -0.5; P.torso.x = 0.34 + 0.3 * g - 0.42 * b + heave; P.bx = 0.1 * g - 0.2 * b; P.head.x = -0.2 + 0.25 * b; P.head.z = tr;
        P.legL.x = -0.85 - 0.15 * g; P.legR.x = 0.95 + 0.2 * g; P.legR.z = -0.12; P.bob = -0.62 - 0.22 * b + heave * 0.5; P.sx = tr * 0.8;
      };
      def.override = push(c.show, 1); att.override = push(-c.show, -1);
      ctx.shake(0.1 + Math.abs(c.show) * 0.16 + c.kick * 0.1);
      c.dust -= dt;
      if (c.dust <= 0) { c.dust = 0.26; const l = c.show > 0 ? att : def; big.dust(l.pos, 2, 1, 8, 1.7); fx.burst(mid, 5, 20, Math.random() < 0.5 ? colD : colA, 3); if (Math.random() < 0.4) { fx.ring(contact, 12, 0.45, Math.random() < 0.5 ? colD : colA); big.lightning(contact, 1, 9); } }
      const u = c01(lockT / (CLASH.dur - CLASH.flurry));
      view = { yaw: side - 0.5 + 0.62 * ease(u), pitch: 0.07 + 0.05 * u, dist: 11 - 2.6 * ease(u) - c.kick * 0.25, fov: 47, roll: -0.05 + c.show * 0.07 * (bots.att && !bots.def ? 1 : -1) };
      ctx.clashFx.set(mid, def.pos, att.pos, dir, c.show, colD, colA, true);
    }
    ctx.dim(0.95);

    if (c.locked && (Math.abs(c.power) >= 1 || c.t >= CLASH.dur)) {
      const w = c.winner = c.power > 0 ? def : att, loser = c.loser = w === def ? att : def, col = w === def ? colD : colA;       // ties go to the attacker
      c.phase = 'out'; c.t = 0; c.end = contact.clone();
      ctx.clashFx.off();
      const away = c.away = new THREE.Vector3(loser.pos.x - w.pos.x, 0, loser.pos.z - w.pos.z).normalize();
      ctx.hit(loser, CLASH.dmg, true, w);
      loser.locked = false; loser.override = null;
      loser.vel.copy(away).multiplyScalar(58); loser.vel.y = 24; loser.grounded = false;
      loser.down = 1.5; loser.hurtT = loser.hurtMax = 0.9;
      c.wFrom = w.pos.clone();
      ctx.impact(); ctx.flash(0.8); ctx.shake(1.4); ctx.hitstop(0.16); ctx.slowmo(0.5, 0.3);
      fx.ring(contact, 20, 0.6, col); fx.ring(contact, 13, 0.45, 0xffffff); fx.ring(contact, 8, 0.32, col);
      fx.burst(mid, 44, 32, col, 8); fx.burst(mid, 16, 22, 0xffffff, 4);
      const spot = contact.clone().addScaledVector(away, 7.5);       // the blast tears up the ground in front of the winner
      ctx.slam(spot, 5.4, 1.1); big.craterRocks(spot, 10, 3.6, 6.2); fx.debris(spot, 22, 1.2);
      big.dust(contact, 16, 3, 16, 5.5); big.lightning(contact, 4, 7);
    }
    if (c.phase === 'out') return false;
  } else {                                             // out: the winner drives straight through
    const w = c.winner, u = c01(c.t / CLASH.outT), go = 1 - (1 - c01(c.t / 0.3)) ** 3;
    w.pos.copy(c.wFrom).addScaledVector(c.away, 3.2 * go); w.pos.y = gy(w.pos);
    const r = ease(c01((u - 0.5) / 0.5)), k = 1 - r;
    w.override = (P) => {
      P.armR.x = -1.68 * k; P.armR.pz = 0.65 * k; P.armR.z = -0.05 * k; P.armL.x = 0.9 * k; P.armL.z = 0.4 * k; P.armL.pz = -0.2 * k;
      P.torso.y = 0.85 * k; P.by = 0.4 * k; P.head.y = -1.1 * k; P.torso.x = 0.4 * k; P.legL.x = -1 * k; P.legR.x = 1 * k; P.bob = -0.62 * k;
    };
    ctx.dim(0.95 * (1 - ease(c01(c.t / 0.5))));
    const look = c.end.clone().lerp(c.loser.pos, 0.35); look.y = gy(c.end) + H * 0.6;
    ctx.cine({ look, yaw: side + 0.25, pitch: 0.2, dist: 19, fov: 62, roll: 0 });
    if (c.t >= CLASH.outT) { w.locked = false; w.override = null; w.stanceT = 1.2; ctx.dim(0); ctx.cine(null); return true; }
    return false;
  }
  const look = mid.clone(); look.y -= 0.35;
  ctx.cine({ look, ...view });
  return false;
}
