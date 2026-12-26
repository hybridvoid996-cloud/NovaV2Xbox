// Movement gear: a ball that bounces everyone near it away, a rope that pulls
// you to a wall, and a plate that throws you into the sky. Landing after any
// of them never hurts. Flights are pure numbers, so tests can run them.
import * as T from "/vendor/three/three.module.min.js";
import { soon } from "./forged.mjs?v=1";
import { shove, BLAST } from "./rules.mjs?v=143";
const { hypot, min, max, sin, exp, PI, abs } = Math, V = T.Vector3;
export { shove, BLAST };
export const ROPE = 36, LIFT = 23, MOST = 24;

export function fling(r, v) {
  r.vel.set(v.x, 0, v.z); r.vy = v.y; r.grounded = false; r.platform = r.catchSurface = null; r.coyote = r.jumpTime = r.slide = 0; r.flung = true;
}
// One tick on the rope. Returns true while it still pulls.
export function reel(r, rope, dt) {
  const x = rope.x - r.pos.x, y = rope.y - r.pos.y - .7, z = rope.z - r.pos.z, d = hypot(x, y, z); rope.t += dt;
  // Caught behind something: no closer for a moment means let go.
  if (d < rope.best - .05) { rope.best = d; rope.idle = 0; } else rope.idle += dt;
  if (d < 1.5 || rope.t > 2.4 || rope.idle > .3) {
    // A last hop carries you over the edge you hooked.
    r.vel.multiplyScalar(.55); r.vy = max(7.4, min(r.vy, 9)); return false;
  }
  const k = 1 - exp(-dt * 9), pace = 23 / d;
  r.grounded = false; r.platform = r.catchSurface = null; r.coyote = r.jumpTime = r.slide = 0; r.flung = true;
  r.vel.x += (x * pace - r.vel.x) * k; r.vel.z += (z * pace - r.vel.z) * k; r.vy += (y * pace - r.vy) * k + 20 * dt;
  return true;
}

// cast(origin, direction, range) -> {point, normal?} or null.
export function gadgets({ scene, runner, practice, cast, send = () => {}, launched = () => {}, popped = () => {} }) {
  const balls = [], plates = [], rings = [], down = new V(0, -1, 0), step = new V(), probe = new V(), up = new V(0, 1, 0);
  let rope = null, checkAt = 0, turn = 0, wanted = null;
  const cord = () => { const m = new T.Mesh(new T.CylinderGeometry(.022, .022, 1, 6).rotateX(PI / 2).translate(0, 0, .5), new T.MeshBasicMaterial({ color: 0xffe9b0 })); m.frustumCulled = false; m.visible = false; scene.add(m); return m; };
  const line = cord(), lent = [];
  const wave = new T.SphereGeometry(1, 24, 16), hoop = new T.TorusGeometry(1, .035, 8, 48).rotateX(PI / 2);
  for (let i = 0; i < 4; i++) {
    const g = new T.Group(), a = new T.Mesh(wave, new T.MeshBasicMaterial({ color: 0xff8ec2, transparent: true, opacity: 0, depthWrite: false, side: T.BackSide })), b = new T.Mesh(hoop, new T.MeshBasicMaterial({ color: 0xffe06a, transparent: true, opacity: 0, depthWrite: false }));
    g.add(a, b); g.visible = false; scene.add(g); rings.push({ g, a, b, t: 1 });
  }
  const sound = (kind, at) => { const far = at ? hypot(at.x - runner.pos.x, at.z - runner.pos.z) : 0; if (far < 60) practice.gadget?.(kind, far); };
  function burst(at) {
    const r = rings[turn++ % rings.length]; r.t = 0; r.g.position.set(at.x, at.y, at.z); r.g.visible = true; sound("pop", at);
  }
  function pop(at, mine) {
    burst(at); const v = mine === "seen" ? null : shove(runner.pos, at);
    if (v && !runner.held) { rope = null; line.visible = false; fling(runner, v); }
    if (mine === true) { send({ k: "pop", at: [at.x, at.y, at.z] }); }
    if (mine !== "seen") popped(at);
  }
  function ball(from, v, mine) { const m = soon("boinger"); m.scale.setScalar(.34); m.position.copy(from); scene.add(m); balls.push({ m, v, t: 0, mine }); }
  function lay(at) {
    const m = soon("skyplate"); m.scale.setScalar(1.9); m.position.set(at.x, at.y + .13, at.z); scene.add(m);
    const glow = new T.Mesh(new T.CylinderGeometry(.8, .95, 2.4, 24, 1, true).translate(0, 1.2, 0), new T.MeshBasicMaterial({ color: 0x63f0ff, transparent: true, opacity: .16, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending })); glow.position.copy(m.position); scene.add(glow);
    plates.push({ at: new V(at.x, at.y, at.z), m, glow, t: 0, sprung: 0 }); if (plates.length > MOST) lift(plates[0]);
  }
  function lift(p) { plates.splice(plates.indexOf(p), 1); p.m.removeFromParent(); p.glow.removeFromParent(); p.glow.geometry.dispose(); p.glow.material.dispose(); }
  const span = (m, a, b) => { m.position.copy(a); m.lookAt(b); m.scale.set(1, 1, max(.01, a.distanceTo(b))); m.visible = true; };
  const round = (v) => [v.x, v.y, v.z].map((n) => Math.round(n * 100) / 100);
  const api = {
    get roped() { return !!rope; }, get plates() { return plates; }, get balls() { return balls.length; },
    // Use one. False means it did nothing and the charge stays.
    fire(id, origin, dir, muzzle) {
      if (id === "boinger") {
        // Straight at what the crosshair is on, with a small lob on top.
        const hit = cast(origin, dir, 40), goal = hit ? hit.point.clone() : origin.clone().addScaledVector(dir, 40), from = new V(runner.pos.x, runner.pos.y + 1.05, runner.pos.z), far = from.distanceTo(goal);
        const v = goal.sub(from).normalize().multiplyScalar(24); v.y += min(4, 10 * far / 24 * .9);
        ball(from, v, true); send({ k: "toss", from: round(from), v: round(v) }); sound("toss"); return true;
      }
      if (id === "anchorline") {
        const hit = cast(origin, dir, ROPE + 3); probe.set(runner.pos.x, runner.pos.y + 1, runner.pos.z);
        const d = hit ? hit.point.distanceTo(probe) : Infinity;
        if (d > ROPE || d < 2) { sound("miss"); return false; }
        const { x, y, z } = hit.point; rope = { x, y, z, t: 0, idle: 0, best: d + 1, from: muzzle.clone() }; if (runner.grounded) runner.vy = 5;
        send({ k: "rope", to: round(rope) }); sound("rope"); return true;
      }
      // Flat ground one step ahead.
      const l = hypot(dir.x, dir.z) || 1; let spot = null;
      for (const reach of [1.7, 1.1]) { probe.set(runner.pos.x + dir.x / l * reach, runner.pos.y + 1, runner.pos.z + dir.z / l * reach); step.set(dir.x / l, 0, dir.z / l); if (cast(new V(runner.pos.x, runner.pos.y + 1, runner.pos.z), step, reach + .5)) continue; const hit = cast(probe, down, 2.4); if (hit && (!hit.normal || hit.normal.y > .8)) { spot = hit.point; break; } }
      if (!spot || plates.some((p) => p.at.distanceTo(spot) < 1.6)) { sound("miss"); return false; }
      lay(spot); send({ k: "plate", at: round(spot) }); sound("place"); return true;
    },
    // Messages from other players. `where` finds the thrower's hands for the rope.
    receive(m, who) {
      const ok = (a) => Array.isArray(a) && a.length === 3 && a.every(Number.isFinite), at = (a) => new V(...a);
      if (m.k === "pop" && ok(m.at)) { const p = at(m.at), k = balls.findIndex((b) => !b.mine && b.m.position.distanceTo(p) < 9); if (k >= 0) balls.splice(k, 1)[0].m.removeFromParent(); pop(p, m.seen ? "seen" : false); }
      else if (m.k === "toss" && ok(m.from) && ok(m.v)) ball(at(m.from), at(m.v), false);
      else if (m.k === "plate" && ok(m.at)) lay(at(m.at));
      else if (m.k === "rope" && ok(m.to) && who) { let l = lent.find((l) => l.t > 1); if (!l) { if (lent.length > 6) return; lent.push(l = { m: cord(), t: 2 }); } Object.assign(l, { t: 0, who, to: at(m.to) }); sound("rope", l.to); }
      else return false; return true;
    },
    // Right before every physics tick.
    drive(dt, jump) {
      if (runner.held) { rope = null; return; }
      if (rope && (jump && rope.t > .12 ? (runner.vel.multiplyScalar(.8), runner.vy = max(runner.vy, 7.4), true) : !reel(runner, rope, dt))) { rope = null; line.visible = false; }
      if (!runner.grounded) return;
      for (const p of plates) if (hypot(p.at.x - runner.pos.x, p.at.z - runner.pos.z) < .95 && abs(p.at.y - runner.pos.y) < .35) {
        fling(runner, { x: runner.vel.x * 1.25, y: LIFT, z: runner.vel.z * 1.25 }); p.sprung = 1; sound("spring"); launched(); break;
      }
    },
    update(dt, muzzle) {
      for (let i = balls.length - 1; i >= 0; i--) {
        const b = balls[i]; let left = min(dt, .1), hit = null; b.t += left;
        for (; left > 1e-5 && !hit; left -= .02) {
          const d = min(left, .02); b.v.y -= 20 * d; step.copy(b.v).multiplyScalar(d); const far = step.length();
          hit = cast(b.m.position, step.clone().divideScalar(far || 1), far + .16); if (!hit) b.m.position.add(step);
        }
        b.m.rotation.x += dt * 9; b.m.rotation.y += dt * 6;
        if (!hit && b.t < 2.4) continue;
        balls.splice(i, 1); b.m.removeFromParent(); if (b.mine) pop(b.m.position, true);
      }
      for (const r of rings) if (r.g.visible) { r.t += dt / .42; if (r.t >= 1) { r.g.visible = false; continue; } const k = 1 - (1 - r.t) ** 3; r.a.scale.setScalar(.3 + BLAST * .8 * k); r.b.scale.setScalar(.4 + BLAST * k); r.a.material.opacity = .34 * (1 - r.t); r.b.material.opacity = .95 * (1 - r.t); }
      if (rope && muzzle) span(line, muzzle, wanted ? wanted.set(rope.x, rope.y, rope.z) : wanted = new V(rope.x, rope.y, rope.z)); else line.visible = false;
      for (const l of lent) { l.t += dt; const p = l.t < 1 && l.who(); if (p) span(l.m, p, l.to); else l.m.visible = false; }
      checkAt -= dt; const check = checkAt < 0; if (check) checkAt = .4;
      for (const p of [...plates]) {
        p.t += dt; p.sprung = max(0, p.sprung - dt * 2.6); p.m.position.y = p.at.y + .13 + .34 * sin(p.sprung * PI) * p.sprung; p.m.rotation.y = p.t * .5; p.glow.material.opacity = .13 + .05 * sin(p.t * 3) + .4 * p.sprung;
        // A plate goes when the floor under it does.
        if (check && !cast(probe.copy(p.at).addScaledVector(up, .4), down, .8)) lift(p);
      }
    },
    cancel() { rope = null; line.visible = false; },
    clear() { api.cancel(); for (const b of balls.splice(0)) b.m.removeFromParent(); for (const p of [...plates]) lift(p); },
  };
  return api;
}

// Pulling yourself onto a ledge you can just about reach. `reach(p, dx, dz)`
// gives the height of the top of what is in front, or null.
export function mantle(r, input, dt, reach) {
  const m = r.mantle;
  if (m) {
    m.t = min(1, m.t + dt / m.seconds); r.previous.copy(r.pos); r.t += dt;
    const rise = min(1, m.t / .62), over = max(0, (m.t - .45) / .55), e = (k) => k * k * (3 - 2 * k);
    r.pos.set(m.x + m.dx * .72 * e(over), m.y + (m.top - m.y) * e(rise), m.z + m.dz * .72 * e(over));
    r.vy = 0; r.air = 1 - over; r.duck = .75 * sin(PI * m.t); r.speed = 0; r.label = "Climbing";
    if (m.t < 1) return true;
    r.mantle = null; r.ground = m.top; r.grounded = true; r.duck = 0; r.vel.set(m.dx * 3.4, 0, m.dz * 3.4); r.flung = false; r.coyote = 0; return true;
  }
  if (r.grounded || r.vy > 4.2 || r.vy < -13 || input.z < .2 || input.low) return false;
  const l = max(1, hypot(input.x, input.z)), x = input.x / l, z = input.z / l, dx = Math.cos(input.yaw) * x + sin(input.yaw) * z, dz = Math.cos(input.yaw) * z - sin(input.yaw) * x, n = hypot(dx, dz) || 1;
  const top = reach(r.pos, dx / n, dz / n), up = top - r.pos.y; if (top === null || !(up > .5 && up < 1.75)) return false;
  r.mantle = { x: r.pos.x, y: r.pos.y, z: r.pos.z, dx: dx / n, dz: dz / n, top, t: 0, seconds: .24 + .13 * up }; r.vel.set(0, 0, 0); r.vy = 0; return true;
}
