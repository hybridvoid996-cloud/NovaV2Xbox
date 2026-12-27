// Movement gear: a ball that bounces everyone near it away, a rope that pulls
// you to a wall, a plate that throws you into the sky and a horn that blows you
// forward. Landing after any of them never hurts. Then everything that flies and
// goes off: eggs, flasks, shells and rockets, and a lamp that heals around it.
// Flights are pure numbers, so tests can run them.
import * as T from "/vendor/three/three.module.min.js";
import { soon } from "./forged.mjs?v=149";
import { booms } from "./booms.mjs?v=149";
import { shove, BLAST } from "./rules.mjs?v=149";
const { hypot, min, max, sin, exp, PI, abs } = Math, V = T.Vector3;
export { shove, BLAST };
// speed, drop: how it flies. lob: aimed a little high, like a throw. boom: how far
// it reaches, what it does to a body in the middle and to walls. cure: the same
// for healing.
export const flights = {
  boinger: { speed: 24, drop: 20, life: 2.4, size: .34, lob: true },
  thunderegg: { speed: 24, drop: 20, life: 2.6, size: .28, lob: true, boom: { reach: 4.4, harm: 75, wreck: 150 } },
  splashflask: { speed: 24, drop: 20, life: 2.6, size: .27, lob: true, cure: { reach: 5, fill: 30 } },
  cloudburst: { speed: 38, drop: 15, life: 3, size: .2, gun: true, boom: { reach: 4, harm: 80, wreck: 170 } },
  skyhammer: { speed: 46, drop: 0, life: 5, size: .5, gun: true, boom: { reach: 5.4, harm: 110, wreck: 340 } },
};
export const LAMP = { reach: 4.5, every: .5, fill: 3, seconds: 20 };
// How hard something at `d` metres from the middle of a blast is hit.
export const punch = (boom, d) => d >= boom.reach ? 0 : Math.round(boom.harm * (1 - .62 * d / boom.reach));
export const ROPE = 36, LIFT = 23, MOST = 24, GALE = 25;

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
export function gadgets({ scene, runner, practice, cast, send = () => {}, launched = () => {}, popped = () => {}, touch = () => null, warmed = () => {} }) {
  const balls = [], lamps = [], show = booms(scene), plates = [], rings = [], down = new V(0, -1, 0), step = new V(), probe = new V(), up = new V(0, 1, 0);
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
  // What leaves the two launchers: a stubby shell and a rocket with fins.
  const shapes = {}, parts = { gold: 0xd9a744, pale: 0xe8e0cc, red: 0xc2402f, dark: 0x2c2e35, ember: 0xffa23a };
  function round_(id) {
    if (!shapes[id]) { const g = shapes[id] = new T.Group(), rocket = id === "skyhammer", ink = (c) => c === "ember" ? new T.MeshBasicMaterial({ color: parts[c] }) : new T.MeshLambertMaterial({ color: parts[c] }), turn = (list, c) => g.add(new T.Mesh(new T.LatheGeometry(list.map(([z, r]) => new T.Vector2(r, z)), 18).rotateX(PI / 2), ink(c)));
      if (rocket) { turn([[-.42, 0], [-.42, .085], [.1, .095], [.1, 0]], "red"); turn([[.08, 0], [.08, .13], [.24, .13], [.26, .11], [.26, 0]], "pale"); turn([[.25, .115], [.34, .09], [.46, .03], [.5, 0]], "gold"); turn([[-.5, 0], [-.5, .10], [-.42, .07], [-.42, 0]], "dark"); turn([[-.505, .0], [-.505, .075], [-.49, .075]], "ember"); for (let i = 0; i < 4; i++) { const f = new T.Mesh(new T.ExtrudeGeometry(new T.Shape([[-.42, .08], [-.16, .08], [-.36, .20], [-.46, .20]].map((p) => new T.Vector2(...p))), { depth: .02, bevelEnabled: false }).translate(0, 0, -.01).rotateY(-PI / 2), ink("gold")); f.rotation.z = i * PI / 2; g.add(f); } }
      else { turn([[-.5, 0], [-.5, .30], [-.1, .30], [-.1, .28], [.1, .28], [.35, .18], [.5, 0]], "pale"); turn([[-.12, .30], [-.12, .325], [.0, .325], [.0, .28]], "ember"); turn([[-.52, 0], [-.52, .31], [-.40, .31], [-.40, .29]], "gold"); } }
    return shapes[id].clone();
  }
  function pop(at, mine, id = "boinger") {
    const how = flights[id] || flights.boinger;
    if (how.boom || how.cure) {
      show.blast(at, (how.boom || how.cure).reach, how.boom ? "fire" : "tonic"); sound(how.boom ? "boom" : "splash", at);
      if (mine === true) send({ k: "pop", id, at: round(at) });
      return popped(at, id, mine === true);
    }
    burst(at); const v = mine === "seen" ? null : shove(runner.pos, at);
    if (v && !runner.held) { rope = null; line.visible = false; fling(runner, v); }
    if (mine === true) { send({ k: "pop", at: [at.x, at.y, at.z] }); }
    if (mine !== "seen") popped(at, "boinger", mine === true);
  }
  function ball(from, v, mine, id = "boinger") { const how = flights[id], m = how.gun ? round_(id) : soon(id); m.scale.setScalar(how.size); m.position.copy(from); if (how.gun) m.lookAt(step.copy(from).add(v)); scene.add(m); balls.push({ m, v, t: 0, mine, id, how, puffAt: 0 }); }
  function light(at) { const m = soon("emberlamp"); m.scale.setScalar(.5); m.position.set(at.x, at.y + .27, at.z); scene.add(m); const ring = new T.Mesh(new T.RingGeometry(LAMP.reach - .16, LAMP.reach, 64).rotateX(-PI / 2), new T.MeshBasicMaterial({ color: 0xffb04a, transparent: true, opacity: .4, depthWrite: false, side: T.DoubleSide })), floor = new T.Mesh(new T.CircleGeometry(LAMP.reach, 48).rotateX(-PI / 2), new T.MeshBasicMaterial({ color: 0xffb04a, transparent: true, opacity: .1, depthWrite: false })); ring.position.set(at.x, at.y + .05, at.z); floor.position.set(at.x, at.y + .04, at.z); scene.add(ring, floor); lamps.push({ at: new V(at.x, at.y, at.z), m, ring, floor, t: 0, tick: 0 }); if (lamps.length > 8) snuff(lamps[0]); }
  function snuff(l) { lamps.splice(lamps.indexOf(l), 1); l.m.removeFromParent(); for (const o of [l.ring, l.floor]) { o.removeFromParent(); o.geometry.dispose(); o.material.dispose(); } }
  function lay(at) {
    const m = soon("skyplate"); m.scale.setScalar(1.9); m.position.set(at.x, at.y + .13, at.z); scene.add(m);
    const glow = new T.Mesh(new T.CylinderGeometry(.8, .95, 2.4, 24, 1, true).translate(0, 1.2, 0), new T.MeshBasicMaterial({ color: 0x63f0ff, transparent: true, opacity: .16, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending })); glow.position.copy(m.position); scene.add(glow);
    plates.push({ at: new V(at.x, at.y, at.z), m, glow, t: 0, sprung: 0 }); if (plates.length > MOST) lift(plates[0]);
  }
  function lift(p) { plates.splice(plates.indexOf(p), 1); p.m.removeFromParent(); p.glow.removeFromParent(); p.glow.geometry.dispose(); p.glow.material.dispose(); }
  const span = (m, a, b) => { m.position.copy(a); m.lookAt(b); m.scale.set(1, 1, max(.01, a.distanceTo(b))); m.visible = true; };
  const round = (v) => [v.x, v.y, v.z].map((n) => Math.round(n * 100) / 100);
  const api = {
    get roped() { return !!rope; }, get plates() { return plates; }, get balls() { return balls.length; }, get lamps() { return lamps; }, show,
    // Use one. False means it did nothing and the charge stays.
    fire(id, origin, dir, muzzle) {
      if (flights[id]) {
        // Straight at what the crosshair is on, with a small lob on top.
        const how = flights[id];
        const hit = cast(origin, dir, 40), goal = hit ? hit.point.clone() : origin.clone().addScaledVector(dir, 40), from = new V(runner.pos.x, runner.pos.y + 1.05, runner.pos.z), far = from.distanceTo(goal);
        // A barrel that pokes through a wall must not shoot from the other side.
        if (how.gun && muzzle) { const out = muzzle.clone().sub(from), l = out.length(); if (l < 2.5 && !cast(from, out.divideScalar(l || 1), l + .1)) from.copy(muzzle); }
        const v = goal.sub(from).normalize().multiplyScalar(how.speed); if (how.lob) v.y += min(4, how.drop / 2 * far / how.speed * .9); else if (how.drop) v.y += min(5, how.drop / 2 * far / how.speed);
        ball(from, v, true, id); send({ k: "toss", id, from: round(from), v: round(v) }); if (!how.gun) sound("toss"); return true;
      }
      if (id === "anchorline") {
        const hit = cast(origin, dir, ROPE + 3); probe.set(runner.pos.x, runner.pos.y + 1, runner.pos.z);
        const d = hit ? hit.point.distanceTo(probe) : Infinity;
        if (d > ROPE || d < 2) { sound("miss"); return false; }
        const { x, y, z } = hit.point; rope = { x, y, z, t: 0, idle: 0, best: d + 1, from: muzzle.clone() }; if (runner.grounded) runner.vy = 5;
        send({ k: "rope", to: round(rope) }); sound("rope"); return true;
      }
      if (id === "galehorn") {
        // Where you look, and always a bit off the ground.
        const up_ = max(-.25, min(.85, dir.y)), flat = Math.sqrt(1 - up_ * up_), l = hypot(dir.x, dir.z) || 1, to = { x: dir.x / l * flat, y: up_, z: dir.z / l * flat };
        rope = null; line.visible = false; fling(runner, { x: to.x * GALE, y: max(7.5, to.y * GALE * .8 + 6), z: to.z * GALE }); launched();
        const at = new V(runner.pos.x + to.x * .6, runner.pos.y + 1 + to.y * .6, runner.pos.z + to.z * .6); show.gust(at, to); send({ k: "gust", at: round(at), to: round(to) }); sound("gust"); return true;
      }
      // Flat ground one step ahead.
      const l = hypot(dir.x, dir.z) || 1; let spot = null;
      for (const reach of [1.7, 1.1]) { probe.set(runner.pos.x + dir.x / l * reach, runner.pos.y + 1, runner.pos.z + dir.z / l * reach); step.set(dir.x / l, 0, dir.z / l); if (cast(new V(runner.pos.x, runner.pos.y + 1, runner.pos.z), step, reach + .5)) continue; const hit = cast(probe, down, 2.4); if (hit && (!hit.normal || hit.normal.y > .8)) { spot = hit.point; break; } }
      if (!spot || (id === "emberlamp" ? lamps : plates).some((p) => p.at.distanceTo(spot) < 1.6)) { sound("miss"); return false; }
      if (id === "emberlamp") { light(spot); send({ k: "lamp", at: round(spot) }); sound("lamp"); return true; }
      lay(spot); send({ k: "plate", at: round(spot) }); sound("place"); return true;
    },
    // Messages from other players. `where` finds the thrower's hands for the rope.
    receive(m, who) {
      const ok = (a) => Array.isArray(a) && a.length === 3 && a.every(Number.isFinite), at = (a) => new V(...a);
      if (m.k === "pop" && ok(m.at)) { const p = at(m.at), id = Object.hasOwn(flights, m.id) ? m.id : "boinger", k = balls.findIndex((b) => !b.mine && b.id === id && b.m.position.distanceTo(p) < 12); if (k >= 0) balls.splice(k, 1)[0].m.removeFromParent(); pop(p, m.seen ? "seen" : false, id); }
      else if (m.k === "toss" && ok(m.from) && ok(m.v)) ball(at(m.from), at(m.v), false, Object.hasOwn(flights, m.id) ? m.id : "boinger");
      else if (m.k === "lamp" && ok(m.at)) light(at(m.at));
      else if (m.k === "gust" && ok(m.at) && ok(m.to)) { const p = at(m.at); show.gust(p, at(m.to)); sound("gust", p); }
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
          const d = min(left, .02); b.v.y -= b.how.drop * d; step.copy(b.v).multiplyScalar(d); const far = step.length();
          hit = cast(b.m.position, step.clone().divideScalar(far || 1), far + .16);
          // Your own shot also stops at whoever it meets.
          if (b.mine && b.how.boom) { const body = touch(b.m.position, probe.copy(b.m.position).add(step)); if (body && (!hit || b.m.position.distanceTo(body) < b.m.position.distanceTo(hit.point))) { b.m.position.copy(body); hit = { point: body }; break; } }
          if (!hit) b.m.position.add(step);
        }
        if (b.how.gun) { b.m.lookAt(step.copy(b.m.position).add(b.v)); b.puffAt -= dt; if (b.puffAt < 0) { b.puffAt = b.how.drop ? .05 : .028; show.puff(b.m.position, { x: (Math.random() - .5), y: .3, z: (Math.random() - .5) }, b.how.drop ? .13 : .24, b.how.drop ? .3 : .5); } }
        else { b.m.rotation.x += dt * 9; b.m.rotation.y += dt * 6; }
        if (!hit && b.t < b.how.life) continue;
        balls.splice(i, 1); b.m.removeFromParent(); if (b.mine) pop(b.m.position, true, b.id);
      }
      show.update(dt);
      for (const l of [...lamps]) {
        l.t += dt; l.tick += dt; const left = LAMP.seconds - l.t, on = min(1, l.t * 4, left * 1.5); if (left <= 0) { snuff(l); continue; }
        l.ring.material.opacity = (.34 + .1 * sin(l.t * 5)) * on; l.floor.material.opacity = (.09 + .02 * sin(l.t * 9.1)) * on; const s = .97 + .03 * sin(l.t * 2.4); l.ring.scale.set(s * on, 1, s * on); l.floor.scale.copy(l.ring.scale); l.m.scale.setScalar(.5 * min(1, l.t * 6, left * 3));
        if (l.tick >= LAMP.every) { l.tick -= LAMP.every; warmed(l.at, LAMP.reach, LAMP.fill); }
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
      if (check) for (const l of [...lamps]) if (!cast(probe.copy(l.at).addScaledVector(up, .4), down, .8)) snuff(l);
    },
    cancel() { rope = null; line.visible = false; },
    clear() { api.cancel(); for (const b of balls.splice(0)) b.m.removeFromParent(); for (const p of [...plates]) lift(p); for (const l of [...lamps]) snuff(l); },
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
