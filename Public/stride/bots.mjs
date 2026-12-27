// The drifters' heads. One player's browser (the room host) thinks for all of
// them and sends the result to everyone else. No drawing in here.
import { clamp, places, camp } from "./isle.mjs?v=147";
import { STIM, guns, supplies, use, hurt, fallHarm, falloff, lateGuns, ship, chestLoot, landing, bail, inside, shove } from "./rules.mjs?v=151";
import { mason, H } from "./mason.mjs?v=141";
import { gunAt, soak, regrow, GUARD, LAVA_HARM, summit } from "./modes.mjs?v=1";
const { hypot, atan2, sin, cos, min, max, PI, abs, random, floor } = Math;
const turn = (a, b) => atan2(sin(b - a), cos(b - a));
const EYE = 1.2;
// Way around buildings: a short grid search that knows about doors and stairs.
// Long trips are searched a stretch at a time. Ends at the closest spot found.
export function trail(world, from, to, far, limit) { const s = search(world, from, to, far, limit); while (!s.step(limit || 1100)); return s; }
// The same search a few steps at a time, so planning a route never holds up a frame.
// step(n) looks at n more spots and returns true once path and found are ready.
export function search(world, from, to, far = 40, limit = 1100) {
  from = { x: from.x, y: from.y, z: from.z }; // whoever asked keeps walking
  const d = hypot(to.x - from.x, to.z - from.z), whole = d <= far, k = whole ? 1 : far / d;
  const gx = from.x + (to.x - from.x) * k, gz = from.z + (to.z - from.z) * k, gy = whole ? to.y : undefined;
  const key = (i, j, y) => i * 4194304 + j * 64 + floor(y / 1.5 + .5), guess = (x, z, y) => (hypot(gx - x, gz - z) + (gy === undefined ? 0 : abs(gy - y) * 1.5)) * 1.35;
  const heap = [], seen = new Map(), felt = new Map();
  // Height you end up at when standing there, or null when you do not fit.
  const stand = (x, z, y) => {
    const p = { x, z }, g = world.touch(p, y, 1.4, .95, .3).ground; if (hypot(p.x - x, p.z - z) > .12 || g - y > .95) return null;
    if (g - y > .25) { world.touch(p, g, 1.4, .3, .3); if (hypot(p.x - x, p.z - z) > .12) return null; }
    return g;
  };
  // Neighbours ask about the same spot again and again. h: half steps from the start.
  const at = (i, j, y) => { const id = i * 16777216 + j * 4096 + floor(y * 25) + y % .04; let v = felt.get(id); if (v === undefined) felt.set(id, v = stand(from.x + i / 2 - 1000, from.z + j / 2 - 1000, y)); return v; };
  const push = (n) => { let i = heap.push(n) - 1; while (i) { const p = (i - 1) >> 1; if (heap[p].f <= n.f) break; heap[i] = heap[p]; i = p; } heap[i] = n; };
  const pop = () => { const top = heap[0], n = heap.pop(); if (heap.length) { let i = 0; for (;;) { let c = i * 2 + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1].f < heap[c].f) c++; if (heap[c].f >= n.f) break; heap[i] = heap[c]; i = c; } heap[i] = n; } return top; };
  const first = { x: from.x, z: from.z, y: from.y, g: 0, f: guess(from.x, from.z, from.y), i: 1000, j: 1000 }; first.h = first.f;
  push(first); seen.set(key(1000, 1000, from.y), 0); let best = first, found = false; // found: got all the way there
  let n = 0; const s = { path: null, found: false, step(more) {
  for (const stop = min(limit, n + more); heap.length && n < stop; n++) {
    const c = pop(); if (c.h < best.h) best = c;
    if (hypot(gx - c.x, gz - c.z) < (whole ? 1.1 : 4) && (gy === undefined || abs(gy - c.y) < 1.3)) { best = c; found = true; n = limit; break; }
    for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) {
      if (!a && !b) continue;
      const x = from.x + c.i - 1000 + a, z = from.z + c.j - 1000 + b, y = at((c.i + a) * 2, (c.j + b) * 2, c.y);
      if (y === null) continue;
      const g = c.g + hypot(a, b) + max(0, abs(y - c.y) - .3) * .8 + (y < .6 ? 1 : 0), id = key(c.i + a, c.j + b, y); if ((seen.get(id) ?? Infinity) <= g) continue;
      // Walls are thinner than a step, so look halfway too.
      if (at(c.i * 2 + a, c.j * 2 + b, c.y) === null) continue;
      seen.set(id, g); const h = guess(x, z, y); push({ x, z, y, g, h, f: g + h, i: c.i + a, j: c.j + b, up: c });
    }
  }
  if (heap.length && n < limit) return false;
  const path = []; for (let c = best; c.up; c = c.up) {
    // Only keep the corners.
    const p = path[0]; if (p && c.up.up && c.i - c.up.i === p.di && c.j - c.up.j === p.dj && abs(c.y - c.up.y) < .25) continue; path.unshift({ x: c.x, z: c.z, y: c.y, di: c.i - c.up.i, dj: c.j - c.up.j });
  }
  s.path = path; s.found = found; return true;
  } }; return s;
}
// world: the island. hooks: {everyone(), shoot(), opened(i), open(i), wall(), blocked(), out(), down(), revived(), zone()}
// wars: Zone Wars. Open ground, everyone armed from the start, no looting.
// twist: the rules of a special mode (see twists.mjs), or null.
export function herd(world, hooks, items, wars = false, twist = null) {
  const lava = () => hooks.lava?.() ?? -Infinity, noDown = twist?.back === "all";
  const bots = new Map();
  let seed = 1, path = null, clock = 0;
  // Bots waiting for a route. Everyone shares the same small amount of thinking per frame.
  const hunts = [];
  function hunt(steps) {
    while (hunts.length && steps > 0) {
      const b = hunts[0], h = b.hunt; if (!h || b.dead || b.down) { b.hunt = null; hunts.shift(); continue; }
      const share = min(steps, 40); steps -= share;
      if (h.way.step(share)) { b.trail = { x: h.x, z: h.z, near: h.near, found: h.near && h.way.found, path: h.way.path }; b.hunt = null; hunts.shift(); }
    }
  }
  // Building costs them materials too.
  const crew = hooks.put && !twist?.zero && !twist?.noBuild ? mason(hooks.builds, { now: () => clock, put: (b, d) => b.mats >= 10 && hooks.put(b, d) && (b.mats -= 10, true), show: hooks.show }) : null;
  function add(id, name, team, i) {
    const a = i * 2.4, r = 9 + (i * 7) % 24;
    const b = {
      id, name, team, i, x: camp.x + sin(a) * r, z: camp.z + cos(a) * r, y: 0, vy: 0, yaw: random() * 6, speed: 0, vx: 0, vz: 0, health: 100, shield: 0, gun: -1, clip: 0, bag: [0, 0, 0, 0],
      state: "camp", rest: i % 2 ? 6 + random() * 8 : 0, skill: .25 + random() * .6, down: false, dead: false, fire: 0, aim: null, glide: false, think: random() * .4, goal: null, seen: 0, target: null, cool: 0, busy: 0, stuck: 0, kills: 0, pitch: 0, wallAt: 0, hitBy: null, mats: 60, hand: null,
    };
    if (!wars) for (let n = 1; n < 30 && world.around(b.x, b.z, .5).length; n++) { const w = a + n * .4, d = 9 + (i * 7 + n * 3) % 24; b.x = camp.x + sin(w) * d; b.z = camp.z + cos(w) * d; }
    b.y = world.heightAt(b.x, b.z); bots.set(id, b); return b;
  }
  function start(matchSeed, route, lead) {
    seed = matchSeed; path = route;
    for (const b of bots.values()) {
      // Teammates of a real player follow whoever they are with.
      b.lead = twist?.goal ? undefined : lead(b.team); const p = path.poi || landing(seed, b.team, path);
      const a = random() * 6.3, r = random() * p.r * .7;
      b.home = { x: p.x + cos(a) * r, z: p.z + sin(a) * r }; b.exit = clamp(bail(path, p) + (random() - .5) * 2.5, ship.doors + .5, path.seconds * ship.last - .2);
      b.state = "ride"; b.health = 100; b.shield = 0; b.down = false; b.hand = null; b.mats = path.poi ? 900 : 60; b.guard = twist?.zero ? GUARD : 0; b.burnt = b.fell = false;
      if (twist?.ladder) { grip(b, 0); b.skill = .3 + random() * .5; b.state = "roam"; b.shield = 50; b.grounded = true; Object.assign(b, hooks.spot(b)); continue; }
      if(path.poi){
        b.kit=lateGuns(seed,b.id);b.skill=.83+random()*.16;b.shield=100;
        b.gun=b.kit[0];b.clip=24;b.hops=2;b.exit=3.1+random()*4.2;
        b.home={x:p.x+cos(a)*(15+r),z:p.z+sin(a)*(15+r)};
        // A crowd of thirty that keeps coming back need not all be experts.
        if(twist){b.skill=.3+random()*.5;const w=twist.goal?20+random()*70:0,e=b.i/bots.size*6.3;b.home=twist.lava?{x:p.x+cos(e)*(40+random()*45),z:p.z+sin(e)*(40+random()*45)}:{x:p.x+cos(a)*w,z:p.z+sin(a)*w}}
      }
    }
  }
  // Gun Game: the gun that goes with their step.
  function grip(b, rung) { b.gun = gunAt(rung); b.clip = 12; b.kit = null; b.reload = 0; }
  // Someone who went out drops back in. at: {x, y, z}, high up or on the ground.
  function rejoin(id, at, rung = 0) {
    const b = bots.get(id); if (!b) return; crew?.stop && b.hand?.plan && crew.stop(b); const sky = !twist?.ground, a = random() * 6.3;
    Object.assign(b, { x: at.x, y: at.y, z: at.z, vx: 0, vz: 0, vy: 0, dead: false, down: false, health: 100, shield: twist?.back === "squad" ? 50 : twist?.armed ? 100 : 50, guard: 0, state: sky ? "dive" : "roam", glide: false, grounded: !sky, home: { x: at.x + cos(a) * 12, z: at.z + sin(a) * 12 }, target: null, last: null, goal: null, trail: null, hunt: null, hitBy: null, downBy: null, heal: 0, jab: 0, push: null, through: null, hand: null, seen: 0, visible: false, fell: false, burnt: false, safe: clock + 1.5, mats: twist?.armed ? 600 : 60, bag: twist?.armed ? [0, 0, 2, 0] : [0, 0, 1, 0] });
    if (twist?.ladder) grip(b, rung); else if (twist?.armed) { b.gun = b.kit[0]; b.clip = 24; b.clips = {}; } else { b.gun = 22; b.clip = 18; }
  }
  const alive = (p) => p && !p.dead;
  const dist = (a, b) => hypot(a.x - b.x, a.z - b.z);
  function sees(b, p) {
    const hy = (p.y || 0) + (p.down ? .5 : 1);
    if (!world.clear(b.x, b.y + EYE, b.z, p.x, hy, p.z)) return false;
    return !hooks.blocked({ x: b.x, y: b.y + .35, z: b.z }, { x: p.x, y: hy, z: p.z });
  }
  // A shot nearby: they know where it came from, and some go and have a look.
  function hear(id, x, z, team) {
    let coming = 0; for (const b of bots.values()) if (!b.dead && b.last?.by === id) coming++;
    for (const b of bots.values()) {
      if (b.id === id || b.team === team || b.dead || b.down || b.state !== "roam" || b.gun < 0) continue;
      const d = hypot(b.x - x, b.z - z); if (d > 75) continue;
      b.heard = { id, till: clock + 3 };
      if (d < 48 && !b.last && coming < 2 && clock > (b.curious || 0)) { b.curious = clock + 14; if (random() < .15 + b.skill * .3) coming++, b.last = { by: id, x: x + (random() - .5) * 8, z: z + (random() - .5) * 8, y: undefined, till: clock + 5 }; }
    }
  }
  // How many others are shooting at somebody right now.
  function pile(b) { const n = new Map(); for (const o of bots.values()) if (o !== b && !o.dead && !o.down && o.visible && o.target && o.state === "fight") n.set(o.target, (n.get(o.target) || 0) + 1); return n; }
  function lookAround(b) {
    let best = null, score = Infinity; const busy = pile(b); b.spared = null;
    for (const p of hooks.everyone()) {
      if (p.team === b.team || !alive(p) || p.sky) continue;
      const d = dist(b, p), range = b.gun < 0 ? twist?.ladder ? 60 : 5 : twist?.lava && lava() < 38 ? 24 : guns[b.gun].ammo === "heavy" ? 170 : 115;
      if (d > range) continue;
      const front = abs(turn(b.yaw, atan2(p.x - b.x, p.z - b.z)));
      // Someone behind goes unnoticed unless they are close or shooting.
      if (front > 1.7 && d > 17 && b.hitBy !== p.id && !(b.heard?.id === p.id && clock < b.heard.till)) continue;
      // Nobody gets shot at by everyone at once, real players or bots: two are
      // enough, unless they are close or have just hit this one.
      const others = busy.get(p.id) || 0, stung = b.hitBy === p.id && clock - (b.stung ?? -9) < 4;
      if (others > 1 && d > 18 && !stung) { if (p.id === b.target) b.spared = p.id; continue; }
      const s = d + (p.down ? 60 : 0) + (p.id === b.target ? -18 : 0) - (stung ? 30 : 0) + others * 14 - (200 - (p.health || 0) - (p.shield || 0)) * .06;
      if (s < score && sees(b, p)) { best = p; score = s; }
    }
    return best;
  }
  // Follow a searched route. Returns "there", "stuck" or nothing while walking.
  function go(b, x, z, y, pace, dt) {
    // The course is open ground: head straight there and hop round what is in the way.
    if (wars) return walk(b, x, z, pace, dt, 1) || hypot(x - b.x, z - b.z) < 1.4 ? "there" : b.lost > 5 ? (b.lost = 0, "stuck") : undefined;
    const t = b.trail;
    if (!t || hypot(t.x - x, t.z - z) > 3 || !t.path.length && !t.found) {
      if (t && hypot(t.x - x, t.z - z) <= 3 && t.near && !t.path.length) return "stuck";
      // Searching costs time. Take a breath between searches, and give up on a
      // place that keeps slipping away.
      if (!b.hunt) {
        if (clock < (b.search || 0)) { walk(b, x, z, pace, dt); return; }
        b.search = clock + .5; const d = hypot(x - b.x, z - b.z);
        if (d <= 40 && b.sought && hypot(b.sought.x - x, b.sought.z - z) < 1) { if (++b.sought.n > 7) { b.sought = null; b.trail = null; return "stuck"; } } else if (d <= 40) b.sought = { x, z, n: 0 };
        b.hunt = { x, z, near: d <= 40, way: search(world, b, { x, y, z }) }; hunts.push(b);
      }
      b.speed *= .9; b.vx *= .9; b.vz *= .9; return;
    }
    const p = b.trail.path[0];
    if (!p) { if (b.trail.near) return b.trail.found ? "there" : "stuck"; b.trail = null; return; }
    if (hypot(p.x - b.x, p.z - b.z) < .45) { b.trail.path.shift(); return; }
    walk(b, p.x, p.z, pace, dt, 1);
    if (b.lost > 3) { b.trail = null; b.lost = 0; }
  }
  function nearestLoot(b) {
    if (twist?.bare) return null; const wet = lava() + 2;
    let best = null, score = 130;
    const try_ = (c, kind, cost) => { if (abs(c.y - b.y) > 9 || c.y < wet) return; const d = dist(b, c) + cost + abs(c.y - b.y) * 3; if (d < score && inside(hooks.zone(), c.x, c.z) && !b.skip?.has(kind + c.i)) { score = d; best = { kind, c }; } };
    for (const c of world.chests) if (hooks.unopened(c.i)) try_(c, "chest", b.gun < 0 ? 0 : 20);
    for (const it of hooks.loose(b.x, b.z, 45)) if (it.item.kind === "gun" ? worth(b, it.item.index) || guns[it.item.index].gadget && (b.hops || 0) < 3 : it.item.kind === "supply") try_(it, "item", b.gun < 0 && it.item.kind === "supply" ? 25 : 0);
    return best;
  }
  const value = { ...[7, 6, 5, 8, 5, 7, 8, 5, 3, 7, 6, 8, 7], 16: 6, 17: 5, 18: 6, 19: 4, 20: 10, 21: 10, 22: 4, 23: 6, 24: 7, 26: 8, 28: 10 };
  const worth = (b, index) => index in value && (b.gun < 0 || value[index] > value[b.gun]);
  // Thrown by a bouncing ball. The first part of the flight ignores walking.
  function toss(b, v) { b.vy = v.y; b.push = { x: v.x, z: v.z, t: 0 }; b.grounded = false; b.soft = true; }
  function hop(b, dx, dz) {
    if (!(b.hops > 0) || !b.grounded || clock < (b.hopAt || 0) || !hooks.bounce) return false;
    b.hopAt = clock + 3; const l = hypot(dx, dz) || 1; b.yaw = atan2(dx, dz);
    if (!world.clear(b.x, b.y + 2.6, b.z, b.x + dx / l * 9, b.y + 4, b.z + dz / l * 9) || hooks.blocked({ x: b.x, y: b.y + 1, z: b.z }, { x: b.x, y: b.y + 5, z: b.z }) || !hooks.bounce(b)) return false;
    b.hops--; toss(b, { x: dx / l * 13, y: 12, z: dz / l * 13 }); return true;
  }
  function take(b, item) {
    if (twist?.zero && item.kind === "mats") return;
    if (item.kind === "gun" && guns[item.index].gadget) b.hops = min(6, (b.hops || 0) + 2);
    if (item.kind === "gun" && worth(b, item.index)) { b.gun = item.index; b.clip = 8; }
    if (item.kind === "mats") b.mats = min(400, b.mats + item.n);
    if (item.kind === "supply") b.bag[item.index] = min(supplies[item.index].stack, (b.bag[item.index] || 0) + item.n);
  }
  // Walk towards a point, sliding along walls, hopping and backing out when stuck.
  function walk(b, x, z, pace, dt, guided = 0) {
    if (b.through) {
      // Through the door just cut in an own wall: line up first, then go.
      const g = b.through, past = (b.x - g.x) * g.nx + (b.z - g.z) * g.nz, side = abs((b.x - g.x) * g.nz) + abs((b.z - g.z) * g.nx);
      if (past > .8 || clock > g.till) b.through = null; else { const lead = side > .3 && past > -.9 ? -.7 : 1; x = g.x + g.nx * lead; z = g.z + g.nz * lead; pace = min(pace, 4.5); }
    }
    const dx = x - b.x, dz = z - b.z, d = hypot(dx, dz);
    if (d < .25) { b.speed = 0; b.vx = b.vz = 0; return true; }
    let a = atan2(dx, dz) + (b.veer || 0);
    const water = b.y < .9 ? .62 : 1, v = min(pace * water, d / dt);
    b.vx += (sin(a) * v - b.vx) * min(1, dt * 9); b.vz += (cos(a) * v - b.vz) * min(1, dt * 9);
    const px = b.x, pz = b.z;
    // How far the last step really got, after walls pushed back.
    const moved = clock - (b.walked ?? -9) < .2 ? hypot(px - b.lx, pz - b.lz) / max(.001, clock - b.walked) : pace; b.walked = clock; b.lx = px; b.lz = pz;
    b.x += b.vx * dt; b.z += b.vz * dt;
    const barrier = hooks.blocked({ x: px, y: b.y, z: pz }, { x: b.x + sin(a) * .5, y: b.y + .8, z: b.z + cos(a) * .5 });
    if (barrier) {
      b.x = px; b.z = pz;
      const from = { x: px, y: b.y + .8, z: pz }, spot = !b.through && b.hand && crew?.mine(b, barrier) && crew.door(b, barrier, from, { x: px + sin(a), y: b.y + .8, z: pz + cos(a) });
      if (spot) { const [nx, nz] = barrier.dx ? [Math.sign(barrier.x - px) || 1, 0] : [0, Math.sign(barrier.z - pz) || 1]; b.through = { x: spot.x, z: spot.z, nx, nz, till: clock + 1.1 }; }
      else if (!b.through) hooks.smash(b, barrier, dt);
    }
    if (b.state !== "fight") b.yaw += turn(b.yaw, atan2(b.vx, b.vz)) * min(1, dt * 8);
    b.speed = hypot(b.vx, b.vz);
    if (moved < pace * .35) {
      b.stuck += dt;
      if (b.stuck > .35 && b.grounded) { b.vy = 7.2; b.grounded = false; b.stuck -= .6; b.lost = (b.lost || 0) + 1; if (wars || !guided || b.lost > 1) { b.veer = (random() < .5 ? -1 : 1) * (.7 + random()); b.veerFor = .4 + random() * .5; } }
    } else { b.stuck = max(0, b.stuck - dt); if (moved > pace * .7) b.lost = max(0, (b.lost || 0) - dt * .5); }
    if (b.veerFor > 0 && (b.veerFor -= dt) <= 0) b.veer = 0;
    return false;
  }
  function settle(b, dt) {
    if (b.push) {
      const p = b.push, l = hypot(p.x, p.z) || 1, nx = b.x + p.x * dt, nz = b.z + p.z * dt; p.t += dt;
      if (p.t > .1 && b.grounded || p.t > 2.5 || hooks.blocked({ x: b.x, y: b.y, z: b.z }, { x: nx + p.x / l * .4, y: b.y + .8, z: nz + p.z / l * .4 })) b.push = null; else { b.x = nx; b.z = nz; p.x *= 1 - dt * .25; p.z *= 1 - dt * .25; }
    }
    const foot = b.y; b.vy -= 20 * dt; let y = foot + b.vy * dt;
    const f = world.touch(b, foot, 1.4), deck = hooks.deck ? hooks.deck(b.x, b.z, foot + .5) : -Infinity;
    if (deck > f.ground) f.ground = deck;
    if (y <= f.ground || b.grounded && foot - f.ground < .4 && b.vy <= 0) { const hard = b.vy; y = f.ground; b.vy = 0; b.grounded = true; b.y = y; const soft = b.soft; b.soft = false; if (!soft && hard < -12 && b.state !== "camp" && (wars || f.ground > .6)) { const n = fallHarm(-hard); if (n) { b.fell = b.health <= n; harm(b.id, n, null, true); b.fell &&= b.dead; } } } else b.grounded = false;
    b.y = y;
  }
  function harm(id, amount, by, stormy = false) {
    const b = bots.get(id); if (!b || b.dead) return null;
    if (by && clock < (b.safe || 0)) return b;
    if (b.down) { b.bleed -= amount * 1.6; if (b.bleed <= 0) finish(b, by); return b; }
    b.sore = clock; if (b.guard && !stormy) { const s = soak(b.guard, amount); b.guard = s.guard; amount = s.amount; }
    Object.assign(b, hurt(b.health, b.shield, amount, stormy));
    // Being hit makes them look around at once.
    if (by) { b.hitBy = by; b.alert = clock + 4; if (b.hand?.plan?.kind !== "box") b.heal = 0; b.stung = clock; if (!b.visible) b.think = min(b.think, .12 - b.skill * .08); }
    if (b.health > 0) return b;
    const mates = !noDown && hooks.everyone().some((p) => p.team === b.team && p.id !== b.id && alive(p) && (!p.down || p.stim));
    if (mates || !noDown && b.bag[STIM] > 0) { b.down = true; b.jab = b.calm = 0; b.helped = false; b.bleed = 100; b.health = 1; b.downBy = by; b.goal = null; b.heal = 0; hooks.down(b, by); } else finish(b, by);
    return b;
  }
  function finish(b, by) { if (b.dead) return; b.dead = true; b.health = 0; hooks.out(b, by ?? b.downBy); }
  // What to build next, decided a few times a second while in a fight.
  function scheme(b, p) {
    const d = dist(b, p), up = p.y - b.y, hurting = b.stung !== undefined && clock - b.stung < .7, to = (q) => atan2(q.x - b.x, q.z - b.z), from = hooks.everyone().find((q) => q.id === b.hitBy) || p, low = b.health + b.shield < 70;
    if (!b.grounded || clock < b.wallAt || b.mats < 20 || b.gun < 0 || p.down) return;
    if (hurting && low && d > 3 && clock > (b.boxAt || 0) && b.mats >= 50 && random() < .35 + b.skill * .5) { crew.box(b, b, to(from)); b.boxAt = clock + 14; b.wallAt = clock + 1.5; }
    else if (crew.busy(b)) return;
    else if (hurting && random() < .25 + b.skill * .5) { if (d > 9 && d < 70 && random() < .5) crew.rush(b, b, to(from), 1 + floor(random() * 2)); else crew.cover(b, b, to(from)); b.wallAt = clock + 2 - b.skill; }
    else if (b.reload > clock && d > 6 && random() < b.skill * .4) { crew.cover(b, b, to(p)); b.wallAt = clock + 2; }
    else if (up > 2.2 && up < 14 && d < 26 && d > 2.5) { crew.rush(b, b, to(p), min(4, Math.ceil(up / H))); b.wallAt = clock + 1.2; }
    else if (d > 10 && d < 50 && random() < .03 + b.skill * .05) { crew.rush(b, b, to(p), 1 + floor(random() * 3)); b.wallAt = clock + 3.5 - b.skill * 1.5; }
  }
  // Follow a build: up the stairs, or keep to the middle of the box and patch up.
  function follow(b, way, dt) {
    const d = hypot(way.x - b.x, way.z - b.z);
    if (way.hold && d < .5) { b.speed *= .7; b.vx = b.vz = 0; } else walk(b, way.x, way.z, way.hold ? 3 : 5.9, dt, 1);
    if (b.hand.plan?.kind !== "box") return;
    const s = needs(b); if (s < 0) return; b.heal = (b.heal || 0) + dt; b.remedy = s;
    if (b.heal > supplies[s].seconds) { const r = use(supplies[s], b.health, b.shield); if (r) { Object.assign(b, r); b.bag[s]--; } b.heal = 0; }
  }
  function fight(b, p, dt, way) {
    if(b.kit){
      const range=dist(b,p),gun=range<8?b.kit[1]:range>65&&guns[b.kit[2]].ammo==="heavy"?b.kit[2]:b.kit[0];
      if(gun!==b.gun&&clock>(b.swap||0)){
        b.clips??={};b.clips[b.gun]=b.clip;b.gun=gun;
        b.clip=b.clips[gun]??(gun===b.kit[0]?24:5);b.swap=clock+.85;b.cool=max(b.cool,.2);
      }
    }
    const d = dist(b, p), want = atan2(p.x - b.x, p.z - b.z), kind = b.gun < 0 ? "fist" : guns[b.gun].ammo;
    b.yaw += turn(b.yaw, want) * min(1, dt * (5 + b.skill * 6)); b.pitch = -atan2(p.y - b.y, max(1, d));
    const ideal = kind === "shells" ? 5 : kind === "light" ? 14 : kind === "heavy" ? 70 : kind === "fist" ? 1.2 : 26;
    if (way) follow(b, way, dt);
    if (!b.strafe || clock > b.strafeTill) { b.strafe = random() < .5 ? -1 : 1; b.strafeTill = clock + .6 + random() * 1.4; if (!way && random() < (b.kit?.39:.22) && b.grounded && d < 30) { b.vy = 7.2; b.grounded = false; } }
    const push = clamp((d - ideal) / 6, -1, 1), a = want;
    // In Zone Wars nobody backs up into the boxes they started from.
    const back = b.z + (cos(a) * push - sin(a) * b.strafe * .8) * 3;
    // Gun Game, last step: run right at them with the pickaxe.
    if (twist?.ladder && b.gun < 0) { if (go(b, p.x, p.z, p.y, 6.1, dt) === "stuck") b.trail = null; }
    else if (!way) walk(b, b.x + (sin(a) * push + cos(a) * b.strafe * .8) * 3, wars && b.z < -62 ? max(b.z + 2, back) : back, 4.1, dt);
    b.cool -= dt;
    if (b.gun < 0) { if (d < 1.9 && b.cool <= 0) { b.cool = .9; b.swing = (b.swing || 0) + 1; hooks.shoot(b, p, 20, true, null); } return; }
    b.seen += dt;
    if (b.seen < .6 - b.skill * .36 || b.cool > 0 || d > guns[b.gun].reach) return;
    if (abs(turn(b.yaw, want)) > .22) return;
    // Give a knocked player a moment, so teammates have a chance.
    if (p.down && random() > dt * .6) return;
    if (b.clip <= 0) { b.clip = guns[b.gun].ammo === "medium" ? 9 : 6; b.cool = 1.5 + random() * .6; b.reload = clock + b.cool; return; }
    const item = items[b.gun]; b.clip--;
    const rest = item.delay / (item.burst || 1); b.cool = b.kit ? rest*1.18+random()*.08 : rest * (kind === "light" || kind === "medium" ? 1.7 : 1.35) + random() * .22;
    const pace = p.speed || 0, spread = kind === "shells" ? 1.25 : 1;
    const odds = clamp(((wars ? .2 : b.kit?.32:.26) + b.skill * .42 + min(.1, b.seen * .04)) * spread - d / (kind === "heavy" ? 520 : 150) - pace * .02 - (p.low ? .05 : 0), .04, .72);
    const hit = random() < odds, side = hit ? 0 : (random() - .5) * (1.2 + d * .05), up = hit ? 1 : .6 + random() * 1.6;
    const end = { x: p.x + cos(want) * side, y: p.y + (p.down ? .4 : up), z: p.z - sin(want) * side };
    // Softer on each other than on real players, so a match does not empty itself.
    if (!item.quiet && clock > (b.loud || 0)) { b.loud = clock + 1; hear(b.id, b.x, b.z, b.team); }
    hooks.shoot(b, p, Math.round(item.damage * (bots.has(p.id) ? twist?.soft ?? (wars ? .38 : b.kit ? .3 : .29) : twist?.bite ?? (wars ? .44 : b.kit ? .68 : .5)) * falloff(b.gun, d)), hit, end);
  }
  // The Floor Is Lava. It burns and throws them up. When it comes close they
  // make for the peak, and up there they build stairs into the sky.
  function scald(b, dt) {
    const hot = lava(), b_ = b.y - hot; if (hot === -Infinity) return false; b.mats = min(900, b.mats + dt * 12);
    if (b_ < .15 && clock > (b.singed || 0)) { b.singed = clock + .5; b.vy = 11; b.grounded = false; b.soft = true; b.burnt = b.health <= LAVA_HARM; harm(b.id, LAVA_HARM, null, true); b.burnt &&= b.dead; if (b.dead) return true; }
    if (b_ > 9) return false; const near = hypot(b.x - summit.x, b.z - summit.z), top = b.y > summit.top - 9 || near < 7;
    if (!top) { b.state = "roam"; if (b.hand?.plan) crew.stop(b); if (go(b, summit.x, summit.z, undefined, 5.95, dt) === "stuck") { b.trail = null; walk(b, summit.x, summit.z, 5.95, dt); } return true; }
    if (!crew || b_ > 6.5 && b.visible) return false;
    b.hand ||= (crew.begin(b), b.hand);
    if (b.grounded && b.mats >= 20 && !crew.busy(b)) { const out = near > 14 ? atan2(summit.x - b.x, summit.z - b.z) : (b.climbs = (b.climbs ?? b.i) + (random() < .4 ? 1 : 0)) * PI / 2; crew.rush(b, b, out, 2); }
    const way = crew.work(b, b, b.grounded); if (!way) return false; b.state = "roam"; follow(b, way, dt); return true;
  }
  const needs = (b) => supplies.findIndex((s, i) => b.bag[i] > 0 && !s.passive && !s.revive && (s.fill ? b.health + b.shield < 200 - s.fill * .8 : s.health ? b.health < min(70, s.cap) : b.shield < s.cap - 10));
  function step(b, dt) {
    if (b.dead) return;
    const zone = hooks.zone(); if (twist?.zero && b.state !== "camp") b.guard = regrow(b.guard || 0, clock - (b.sore ?? -99), dt);
    if (b.state === "camp") {
      // Now and then a bot stops for a few seconds, long enough to dance.
      if (b.rest > 0) { b.rest -= dt; b.speed = 0; b.vx = b.vz = 0; return settle(b, dt); }
      // Something in the way: go somewhere else.
      if (b.lost > 1.2) { b.goal = null; b.lost = 0; }
      if (!b.goal || walk(b, b.goal.x, b.goal.z, 3.4, dt)) if (b.goal && random() < .6) { b.rest = 4 + random() * 6; b.goal = null; } else if (random() < .4) b.goal = { x: camp.x + 26 + (random() - .5) * 7, z: camp.z - 4 + (random() - .5) * 8 }; // the dance floor
        else { const a = random() * 6.3, r = 9 + random() * 23; b.goal = { x: camp.x + cos(a) * r, z: camp.z + sin(a) * r }; }
      if (random() < dt * .25 && b.grounded) { b.vy = 7.2; b.grounded = false; }
      return settle(b, dt);
    }
    if (b.state === "ride") return;
    if (b.state === "dive") {
      const floorY = world.heightAt(b.x, b.z), high = b.y - floorY; b.glide = high < 62 || b.glide;
      const v = b.glide ? 13 : 21, d = dist(b, b.home), a = atan2(b.home.x - b.x, b.home.z - b.z);
      b.yaw += turn(b.yaw, a) * min(1, dt * 3); const go = min(v, d / max(dt, .1)); b.vx = sin(b.yaw) * go; b.vz = cos(b.yaw) * go; b.x += b.vx * dt; b.z += b.vz * dt; b.speed = go;
      const foot = b.y; b.y -= (b.glide ? 7 : 27) * dt; const f = world.touch(b, foot, 1.4, .3);
      if (b.y <= f.ground) { b.y = f.ground; b.state = "roam"; b.glide = false; b.grounded = true; b.vy = 0; b.goal = null; }
      return;
    }
    if (b.down) {
      // With a stim they get themselves up, after a moment to take it in.
      if (b.bag[STIM] > 0 && !b.helped) { b.calm = (b.calm || 0) + dt; if (b.calm > 1.4) { b.jab = b.heal = (b.jab || 0) + dt; b.remedy = STIM; if (b.jab >= supplies[STIM].seconds) { b.bag[STIM]--; b.jab = b.heal = 0; b.remedy = -1; hooks.revived(b, b); return settle(b, dt); } } } else b.jab = b.heal = 0;
      if (!b.helped && !b.jab) b.bleed -= dt * 2.2; b.speed = 0; b.vx = b.vz = 0; settle(b, dt); if (b.bleed <= 0) finish(b, b.downBy); return; }
    if (wars && b.fresh > 0) {
      // Out of the box first: run clear of the gates before the shooting starts.
      b.fresh = b.z > -56 || b.hitBy && b.z > -70 ? 0 : b.fresh - dt; b.state = "roam";
      walk(b, b.z < -70 ? b.x : b.x * 2.6 + (b.i % 3 - 1) * 4, b.z + 8, 5.9, dt, 1); return settle(b, dt);
    }
    if (twist?.lava && b.state !== "help" && scald(b, dt)) return settle(b, dt);
    b.think -= dt;
    if (b.think <= 0) {
      b.think = b.kit ? .13 : .18 + random() * .14;
      const p = lookAround(b);
      if (p) { if (b.target !== p.id) b.seen = 0; b.target = p.id; b.lostAt = clock + 3; b.last = { x: p.x, z: p.z, y: p.y, till: clock + 7 }; }
      else if (b.spared) b.target = b.last = b.hitBy = null;
      else if (clock > (b.lostAt || 0)) { b.target = null; if (clock > (b.alert || 0)) b.hitBy = null; }
      b.visible = !!p;
      const mark = p || b.target && hooks.everyone().find((q) => q.id === b.target && alive(q));
      if (crew && mark) {
        b.hand ||= (crew.begin(b), b.hand); scheme(b, mark);
        // Behind an own wall: cut a window and shoot through it.
        const plan = b.hand.plan?.kind;
        if (!p && plan !== "rush" && (plan !== "box" || b.health + b.shield > 90 || needs(b) < 0) && random() < .2 + b.skill * .35) {
          const from = { x: b.x, y: b.y + 1.15, z: b.z }, to = { x: mark.x, y: mark.y + 1, z: mark.z }, wall = hooks.blocked({ x: b.x, y: b.y + .35, z: b.z }, to);
          if (wall && crew.peek(b, wall, from, to)) b.think = .04;
        }
      }
    }
    const way = b.hand ? crew.work(b, b, b.grounded) : null; if (way) b.through = null;
    const foe = b.target && hooks.everyone().find((p) => p.id === b.target), safe = inside({ ...zone, r: zone.r - 6 }, b.x, b.z);
    // The storm comes first, then a fallen friend, then the fight.
    const mate = !safe ? null : hooks.everyone().find((p) => p.team === b.team && p.down && !p.dead && p.id !== b.id && dist(p, b) < 45 && !b.visible);
    if ((mate || !safe) && b.hand?.plan) crew.stop(b);
    if (mate) {
      b.state = "help"; if (dist(b, mate) > 1.5) { b.reviving = 0; go(b, mate.x, mate.z, mate.y, 5.6, dt) === "stuck" && walk(b, mate.x, mate.z, 5.6, dt); }
      else { b.speed = 0; b.yaw += turn(b.yaw, atan2(mate.x - b.x, mate.z - b.z)) * min(1, dt * 8); b.reviving = (b.reviving || 0) + dt; b.helping = mate.id; if (b.reviving > 6) { b.reviving = 0; hooks.revived(mate, b); } }
      return settle(b, dt);
    }
    b.reviving = 0;
    if (alive(foe) && b.visible && (safe || dist(b, foe) < 20)) {
      b.state = "fight"; b.heal = 0;
      if (foe.down && hooks.everyone().some((p) => p.team === foe.team && !p.down && alive(p) && dist(p, b) < 40 && p.id !== foe.id) && random() < dt) b.target = null;
      fight(b, foe, dt, way); return settle(b, dt);
    }
    if (way && safe) { b.state = "roam"; follow(b, way, dt); if (b.last) b.yaw += turn(b.yaw, atan2(b.last.x - b.x, b.last.z - b.z)) * min(1, dt * 8); b.pitch *= .9; return settle(b, dt); }
    b.state = "roam"; b.seen = 0; b.pitch *= .9; if (crew) b.mats = min(max(b.mats, 300), b.mats + dt * 2.5);
    if (!safe && random() < dt * 1.4) hop(b, zone.next.x - b.x, zone.next.z - b.z);
    if (!safe || hypot(zone.next.x - b.x, zone.next.z - b.z) > zone.next.r && zone.left < 24) {
      b.heal = 0; const a = atan2(b.x - zone.next.x, b.z - zone.next.z) + (b.i % 5 - 2) * .25 + (b.dodge || 0) * .7, r = zone.next.r * (.25 + (b.i * .37 + (b.dodge || 0) * .13) % .5);
      if (go(b, zone.next.x + sin(a) * r, zone.next.z + cos(a) * r, undefined, 5.9, dt) === "stuck") { b.trail = null; b.dodge = (b.dodge || 0) + 1; } b.goal = null; return settle(b, dt);
    }
    const s = needs(b);
    if (s >= 0 && clock > (b.alert || 0)) {
      b.speed *= .8; b.vx = b.vz = 0; b.heal = (b.heal || 0) + dt; b.remedy = s;
      if (b.heal > supplies[s].seconds) { const r = use(supplies[s], b.health, b.shield); if (r) { Object.assign(b, r); b.bag[s]--; } b.heal = 0; }
      return settle(b, dt);
    }
    b.heal = 0;
    // Lost sight of somebody, or heard a shot: go to where it was.
    if (b.last && (clock > b.last.till || b.gun < 0 || b.health < 45)) b.last = null;
    if (b.last && wars) b.last.z = max(b.last.z, -60);
    if (b.last) { const l = b.last, r = go(b, l.x, l.z, l.y, 5.7, dt); if (r || dist(b, l) < 2) { b.last = null; b.trail = null; } return settle(b, dt); }
    // Stay close to a real teammate instead of wandering off.
    const lead = b.lead && hooks.everyone().find((p) => p.id === b.lead);
    if (alive(lead) && !lead.sky) {
      const d = dist(b, lead);
      if (d > 26 || d > 9 && b.gun >= 0) { b.goal = null; const a = b.i * 1.9; if (go(b, lead.x + cos(a) * 3, lead.z + sin(a) * 3, lead.y, d > 14 ? 5.95 : 4.6, dt) === "stuck") b.trail = null; return settle(b, dt); }
      if (b.gun >= 0) { b.speed *= .8; b.vx = b.vz = 0; return settle(b, dt); }
    }
    if (!b.goal || b.goal.kind === "chest" && !hooks.unopened(b.goal.c.i)) { b.goal = nearestLoot(b) || wander(b, zone); b.trail = null; }
    const g = b.goal, c = g.c || g, at = g.c && dist(b, c) < 1.8 && abs(c.y - b.y) < 1.5 ? "there" : go(b, c.x, c.z, c.y, 5.4, dt);
    if (at === "stuck") { if (g.c) (b.skip ??= new Set()).add(g.kind + c.i); b.goal = null; }
    else if (at && g.kind === "chest") {
      b.busy += dt; b.speed = 0;
      if (b.busy > .9) { b.busy = 0; hooks.open(c.i, b); for (const it of hooks.loot?.(c.i) ?? chestLoot(seed, c.i)) take(b, it); b.goal = null; }
    } else if (at) { if (g.kind === "item") { const it = hooks.grab(c.i, b); if (it) take(b, it); } b.goal = null; }
    settle(b, dt);
  }
  function wander(b, zone) {
    if (wars) { const a = random() * 6.3, r = Math.sqrt(random()) * max(3, zone.next.r * .62); return { x: clamp(zone.next.x + cos(a) * r, -36, 36), z: zone.next.z + sin(a) * r }; }
    const list = places.filter((p) => hypot(p.x - zone.next.x, p.z - zone.next.z) < zone.next.r + 20 && hypot(p.x - b.x, p.z - b.z) > 30);
    if (list.length && random() < .6) { const p = list[floor(random() * list.length)], a = random() * 6.3; return { x: p.x + cos(a) * p.r * .6, z: p.z + sin(a) * p.r * .6 }; }
    const a = random() * 6.3, r = Math.sqrt(random()) * zone.next.r * .8; return { x: zone.next.x + cos(a) * r, z: zone.next.z + sin(a) * r };
  }
  return {
    bots, add, start, harm, finish, hear, rejoin,
    // Gun Game: they moved a step up or down.
    step(id, rung) { const b = bots.get(id); if (b && !b.dead) grip(b, rung); },
    remove(id) { bots.delete(id); },
    // Everyone close to a bouncing ball flies, bots included.
    shove(at) { for (const b of bots.values()) if (!b.dead && !b.down && b.state !== "ride" && b.state !== "dive" && b.state !== "camp") { const v = shove(b, at); if (v) { toss(b, v); b.hand?.plan && crew.stop(b); } } },
    // Healing that reaches everyone around a spot.
    mend(at, reach, fill) { for (const b of bots.values()) if (!b.dead && !b.down && b.state !== "ride" && b.state !== "dive" && Math.hypot(b.x - at.x, b.y + 1 - at.y, b.z - at.z) < reach) { const r = use({ fill }, b.health, b.shield); if (r) Object.assign(b, r); } },
    raise(id) { const b = bots.get(id); if (b?.down && !b.dead) { b.down = b.helped = false; b.jab = b.heal = b.calm = 0; b.health = 30; b.shield = 0; b.alert = clock + 2; } },
    // Let riders out when the Skyliner reaches their stop, or with their leader.
    ride(t, at) {
      for (const b of bots.values()) if (b.state === "ride") {
        const lead = b.lead && hooks.everyone().find((p) => p.id === b.lead);
        const out = lead ? lead.riding === false && t > ship.doors || t >= path.seconds * ship.last : t >= b.exit;
        if (!out) continue;
        if (lead) b.home = { x: lead.x + sin(lead.yaw || 0) * 60 + (random() - .5) * 14, z: lead.z + cos(lead.yaw || 0) * 60 + (random() - .5) * 14 };
        Object.assign(b, { state: "dive", x: at.x + (random() - .5) * 6, y: at.y - 3, z: at.z + (random() - .5) * 6, yaw: path.yaw, glide: false });
      } else if (b.state === "dive" && b.lead) { const lead = hooks.everyone().find((p) => p.id === b.lead); if (alive(lead) && !lead.riding) b.home = { x: lead.x + cos(b.i * 1.9) * 7, z: lead.z + sin(b.i * 1.9) * 7 }; }
    },
    update(dt) { clock += dt; hunt(max(60, min(1100, dt * 4200))); for (const b of bots.values()) step(b, dt); },
  };
}
