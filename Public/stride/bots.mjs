// The drifters' heads. One player's browser (the room host) thinks for all of
// them and sends the result to everyone else. No drawing in here.
import { clamp, places, camp } from "./isle.mjs?v=140";
import { guns, supplies, use, hurt, falloff, lateGuns, ship, chestLoot, landing, bail, inside } from "./rules.mjs?v=140";
const { hypot, atan2, sin, cos, min, max, PI, abs, random, floor } = Math;
const turn = (a, b) => atan2(sin(b - a), cos(b - a));
const EYE = 1.2;
// Way around buildings: a short grid search that knows about doors and stairs.
// Long trips are searched a stretch at a time. Ends at the closest spot found.
export function trail(world, from, to, far = 40, limit = 1100) {
  const d = hypot(to.x - from.x, to.z - from.z), whole = d <= far, k = whole ? 1 : far / d;
  const gx = from.x + (to.x - from.x) * k, gz = from.z + (to.z - from.z) * k, gy = whole ? to.y : undefined;
  const key = (i, j, y) => i * 4194304 + j * 64 + floor(y / 1.5 + .5), guess = (x, z, y) => (hypot(gx - x, gz - z) + (gy === undefined ? 0 : abs(gy - y) * 1.5)) * 1.35;
  const heap = [], seen = new Map();
  // Height you end up at when standing there, or null when you do not fit.
  const stand = (x, z, y) => {
    const p = { x, z }, g = world.touch(p, y, 1.4, .95, .3).ground; if (hypot(p.x - x, p.z - z) > .12 || g - y > .95) return null;
    if (g - y > .25) { world.touch(p, g, 1.4, .3, .3); if (hypot(p.x - x, p.z - z) > .12) return null; }
    return g;
  };
  const push = (n) => { let i = heap.push(n) - 1; while (i) { const p = (i - 1) >> 1; if (heap[p].f <= n.f) break; heap[i] = heap[p]; i = p; } heap[i] = n; };
  const pop = () => { const top = heap[0], n = heap.pop(); if (heap.length) { let i = 0; for (;;) { let c = i * 2 + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1].f < heap[c].f) c++; if (heap[c].f >= n.f) break; heap[i] = heap[c]; i = c; } heap[i] = n; } return top; };
  const first = { x: from.x, z: from.z, y: from.y, g: 0, f: guess(from.x, from.z, from.y), i: 1000, j: 1000 }; first.h = first.f;
  push(first); seen.set(key(1000, 1000, from.y), 0); let best = first, found = false;
  for (let n = 0; heap.length && n < limit; n++) {
    const c = pop(); if (c.h < best.h) best = c;
    if (hypot(gx - c.x, gz - c.z) < (whole ? 1.1 : 4) && (gy === undefined || abs(gy - c.y) < 1.3)) { best = c; found = true; break; }
    for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) {
      if (!a && !b) continue;
      const x = from.x + c.i - 1000 + a, z = from.z + c.j - 1000 + b, y = stand(x, z, c.y);
      if (y === null) continue;
      const g = c.g + hypot(a, b) + max(0, abs(y - c.y) - .3) * .8 + (y < .6 ? 1 : 0), id = key(c.i + a, c.j + b, y); if ((seen.get(id) ?? Infinity) <= g) continue;
      // Walls are thinner than a step, so look halfway too.
      if (stand(x - a / 2, z - b / 2, c.y) === null) continue;
      seen.set(id, g); const h = guess(x, z, y); push({ x, z, y, g, h, f: g + h, i: c.i + a, j: c.j + b, up: c });
    }
  }
  const path = []; for (let c = best; c.up; c = c.up) {
    // Only keep the corners.
    const p = path[0]; if (p && c.up.up && c.i - c.up.i === p.di && c.j - c.up.j === p.dj && abs(c.y - c.up.y) < .25) continue; path.unshift({ x: c.x, z: c.z, y: c.y, di: c.i - c.up.i, dj: c.j - c.up.j });
  }
  return { path, found };
}
// world: the island. hooks: {everyone(), shoot(), opened(i), open(i), wall(), blocked(), out(), down(), revived(), zone()}
// wars: Zone Wars. Open ground, everyone armed from the start, no looting.
export function herd(world, hooks, items, wars = false) {
  const bots = new Map();
  let seed = 1, path = null, clock = 0, searches = 0;
  function add(id, name, team, i) {
    const a = i * 2.4, r = 9 + (i * 7) % 24;
    const b = {
      id, name, team, i, x: camp.x + sin(a) * r, z: camp.z + cos(a) * r, y: 0, vy: 0, yaw: random() * 6, speed: 0, vx: 0, vz: 0, health: 100, shield: 0, gun: -1, clip: 0, bag: [0, 0, 0, 0],
      state: "camp", skill: .25 + random() * .6, down: false, dead: false, fire: 0, aim: null, glide: false, think: random() * .4, goal: null, seen: 0, target: null, cool: 0, busy: 0, stuck: 0, kills: 0, pitch: 0, wallAt: 0, hitBy: null,
    };
    b.y = world.heightAt(b.x, b.z); bots.set(id, b); return b;
  }
  function start(matchSeed, route, lead) {
    seed = matchSeed; path = route;
    for (const b of bots.values()) {
      // Teammates of a real player follow whoever they are with.
      b.lead = lead(b.team); const p = path.poi || landing(seed, b.team, path);
      const a = random() * 6.3, r = random() * p.r * .7;
      b.home = { x: p.x + cos(a) * r, z: p.z + sin(a) * r }; b.exit = clamp(bail(path, p) + (random() - .5) * 2.5, ship.doors + .5, path.seconds * ship.last - .2);
      b.state = "ride"; b.health = 100; b.shield = 0; b.down = false;
      if(path.poi){
        b.kit=lateGuns(seed,b.id);b.skill=.83+random()*.16;b.shield=100;
        b.gun=0;b.clip=24;b.exit=3.1+random()*4.2;
        b.home={x:p.x+cos(a)*(15+r),z:p.z+sin(a)*(15+r)};
      }
    }
  }
  const alive = (p) => p && !p.dead;
  const dist = (a, b) => hypot(a.x - b.x, a.z - b.z);
  function sees(b, p) {
    const hy = (p.y || 0) + (p.down ? .5 : 1);
    if (!world.clear(b.x, b.y + EYE, b.z, p.x, hy, p.z)) return false;
    return !hooks.blocked(b, { x: p.x, y: hy, z: p.z });
  }
  function lookAround(b) {
    let best = null, score = Infinity;
    for (const p of hooks.everyone()) {
      if (p.team === b.team || !alive(p) || p.sky) continue;
      const d = dist(b, p), range = b.gun < 0 ? 5 : guns[b.gun].ammo === "heavy" ? 170 : 95;
      if (d > range) continue;
      const front = abs(turn(b.yaw, atan2(p.x - b.x, p.z - b.z)));
      // Someone behind goes unnoticed unless they are close or shooting.
      if (front > 1.5 && d > 14 && b.hitBy !== p.id) continue;
      const s = d + (p.down ? 60 : 0) + (p.id === b.target ? -18 : 0) - (b.hitBy === p.id ? 30 : 0);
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
      if (clock < (b.search || 0)) { walk(b, x, z, pace, dt); return; }
      if (searches > 0) {
        searches--; b.search = clock + .5; const d = hypot(x - b.x, z - b.z);
        if (d <= 40 && b.sought && hypot(b.sought.x - x, b.sought.z - z) < 1) { if (++b.sought.n > 7) { b.sought = null; b.trail = null; return "stuck"; } } else if (d <= 40) b.sought = { x, z, n: 0 };
        const r = trail(world, b, { x, y, z }); b.trail = { x, z, near: d <= 40, found: d <= 40 && r.found, path: r.path };
      }
      else { b.speed *= .9; b.vx *= .9; b.vz *= .9; return; }
    }
    const p = b.trail.path[0];
    if (!p) { if (b.trail.near) return b.trail.found ? "there" : "stuck"; b.trail = null; return; }
    if (hypot(p.x - b.x, p.z - b.z) < .45) { b.trail.path.shift(); return; }
    walk(b, p.x, p.z, pace, dt, 1);
    if (b.lost > 3) { b.trail = null; b.lost = 0; }
  }
  function nearestLoot(b) {
    let best = null, score = 130;
    const try_ = (c, kind, cost) => { if (abs(c.y - b.y) > 9) return; const d = dist(b, c) + cost + abs(c.y - b.y) * 3; if (d < score && inside(hooks.zone(), c.x, c.z) && !b.skip?.has(kind + c.i)) { score = d; best = { kind, c }; } };
    for (const c of world.chests) if (hooks.unopened(c.i)) try_(c, "chest", b.gun < 0 ? 0 : 20);
    for (const it of hooks.loose(b.x, b.z, 45)) if (it.item.kind === "gun" ? worth(b, it.item.index) : it.item.kind === "supply") try_(it, "item", b.gun < 0 && it.item.kind === "supply" ? 25 : 0);
    return best;
  }
  const value = [7, 6, 5, 8, 5, 7, 8, 5];
  const worth = (b, index) => b.gun < 0 || value[index] > value[b.gun];
  function take(b, item) {
    if (item.kind === "gun" && worth(b, item.index)) { b.gun = item.index; b.clip = 8; }
    if (item.kind === "supply") b.bag[item.index] = min(supplies[item.index].stack, b.bag[item.index] + item.n);
  }
  // Walk towards a point, sliding along walls, hopping and backing out when stuck.
  function walk(b, x, z, pace, dt, guided = 0) {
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
    if (barrier) { b.x = px; b.z = pz; hooks.smash(b, barrier, dt); }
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
    const foot = b.y; b.vy -= 20 * dt; let y = foot + b.vy * dt;
    const f = world.touch(b, foot, 1.4);
    if (y <= f.ground || b.grounded && foot - f.ground < .4 && b.vy <= 0) { y = f.ground; b.vy = 0; b.grounded = true; } else b.grounded = false;
    b.y = y;
  }
  function harm(id, amount, by, stormy = false) {
    const b = bots.get(id); if (!b || b.dead) return null;
    if (b.down) { b.bleed -= amount * 1.6; if (b.bleed <= 0) finish(b, by); return b; }
    Object.assign(b, hurt(b.health, b.shield, amount, stormy));
    if (by) { b.hitBy = by; b.alert = clock + 4; b.heal = 0; }
    if (b.health > 0) return b;
    const mates = hooks.everyone().some((p) => p.team === b.team && p.id !== b.id && alive(p) && !p.down);
    if (mates) { b.down = true; b.bleed = 100; b.health = 1; b.downBy = by; b.goal = null; b.heal = 0; hooks.down(b, by); } else finish(b, by);
    return b;
  }
  function finish(b, by) { if (b.dead) return; b.dead = true; b.health = 0; hooks.out(b, by ?? b.downBy); }
  function fight(b, p, dt) {
    if(b.kit){
      const range=dist(b,p),gun=range<8?b.kit[1]:range>65&&b.kit[2]===7?7:0;
      if(gun!==b.gun&&clock>(b.swap||0)){
        b.clips??={};b.clips[b.gun]=b.clip;b.gun=gun;
        b.clip=b.clips[gun]??(gun===0?24:5);b.swap=clock+.85;b.cool=max(b.cool,.2);
      }
    }
    const d = dist(b, p), want = atan2(p.x - b.x, p.z - b.z), kind = b.gun < 0 ? "fist" : guns[b.gun].ammo;
    b.yaw += turn(b.yaw, want) * min(1, dt * (5 + b.skill * 6)); b.pitch = -atan2(p.y - b.y, max(1, d));
    const ideal = kind === "shells" ? 5 : kind === "light" ? 14 : kind === "heavy" ? 70 : kind === "fist" ? 1.2 : 26;
    if (!b.strafe || clock > b.strafeTill) { b.strafe = random() < .5 ? -1 : 1; b.strafeTill = clock + .6 + random() * 1.4; if (random() < (b.kit?.39:.18) && b.grounded && d < 30) { b.vy = 7.2; b.grounded = false; } }
    const push = clamp((d - ideal) / 6, -1, 1), a = want;
    walk(b, b.x + (sin(a) * push + cos(a) * b.strafe * .8) * 3, b.z + (cos(a) * push - sin(a) * b.strafe * .8) * 3, 4.1, dt);
    b.cool -= dt;
    // Put cover up when shot at, if there is room and a little time.
    if (b.hitBy && clock > b.wallAt && d > 9 && b.grounded && random() < b.skill * dt * 2.2) { b.wallAt = clock + (b.kit?3:5 + random() * 4); hooks.wall(b, want); if(b.cover)b.peekAt=clock+.38; }
    if (b.gun < 0) { if (d < 1.9 && b.cool <= 0) { b.cool = .9; b.swing = (b.swing || 0) + 1; hooks.shoot(b, p, 20, true, null); } return; }
    b.seen += dt;
    if (b.seen < .75 - b.skill * .45 || b.cool > 0 || d > guns[b.gun].reach) return;
    if (abs(turn(b.yaw, want)) > .22) return;
    // Give a knocked player a moment, so teammates have a chance.
    if (p.down && random() > dt * .6) return;
    if (b.clip <= 0) { b.clip = guns[b.gun].ammo === "medium" ? 9 : 6; b.cool = 1.5 + random() * .8; return; }
    const item = items[b.gun]; b.clip--;
    b.cool = b.kit ? item.delay*1.18+random()*.08 : item.delay * (kind === "light" || kind === "medium" ? 1.7 : 1.35) + random() * .22;
    const pace = p.speed || 0, spread = kind === "shells" ? 1.25 : 1;
    const odds = clamp(((wars ? .18 : b.kit?.29:.22) + b.skill * .42) * spread - d / (kind === "heavy" ? 520 : 150) - pace * .022 - (p.low ? .05 : 0), .04, .72);
    const hit = random() < odds, side = hit ? 0 : (random() - .5) * (1.2 + d * .05), up = hit ? 1 : .6 + random() * 1.6;
    const end = { x: p.x + cos(want) * side, y: p.y + (p.down ? .4 : up), z: p.z - sin(want) * side };
    hooks.shoot(b, p, Math.round(item.damage * (wars ? .44 : b.kit?.72:bots.has(p.id) ? .4 : .5) * falloff(b.gun, d)), hit, end);
  }
  const needs = (b) => supplies.findIndex((s, i) => b.bag[i] > 0 && (s.health ? b.health < min(70, s.cap) : b.shield < s.cap - 10));
  function step(b, dt) {
    if (b.dead) return;
    const zone = hooks.zone();
    if (b.state === "camp") {
      if (!b.goal || walk(b, b.goal.x, b.goal.z, 3.4, dt)) if (!b.goal || random() < dt * .8) { const a = random() * 6.3, r = random() * 32; b.goal = { x: camp.x + cos(a) * r, z: camp.z + sin(a) * r }; }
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
    if (b.down) { b.bleed -= dt * 2.2; b.speed = 0; b.vx = b.vz = 0; settle(b, dt); if (b.bleed <= 0) finish(b, b.downBy); return; }
    if(b.cover && clock>=b.peekAt){
      hooks.peek(b,!b.cover.open);
      if(b.cover){b.cover.open=true;b.peekAt=clock+1.2}
    }
    if (wars && b.fresh > 0) {
      // Out of the box first: run clear of the gates before the shooting starts.
      b.fresh = b.z > -56 || b.hitBy && b.z > -70 ? 0 : b.fresh - dt; b.state = "roam";
      walk(b, b.z < -70 ? b.x : b.x * 2.6 + (b.i % 3 - 1) * 4, b.z + 8, 5.9, dt, 1); return settle(b, dt);
    }
    b.think -= dt;
    if (b.think <= 0) {
      b.think = b.kit?.15:.28 + random() * .22;
      const p = lookAround(b);
      if (p) { if (b.target !== p.id) b.seen = 0; b.target = p.id; b.lostAt = clock + 2.4; }
      else if (clock > (b.lostAt || 0)) { b.target = null; if (clock > (b.alert || 0)) b.hitBy = null; }
      b.visible = !!p;
    }
    const foe = b.target && hooks.everyone().find((p) => p.id === b.target), safe = inside({ ...zone, r: zone.r - 6 }, b.x, b.z);
    // The storm comes first, then a fallen friend, then the fight.
    const mate = !safe ? null : hooks.everyone().find((p) => p.team === b.team && p.down && !p.dead && p.id !== b.id && dist(p, b) < 45 && !b.visible);
    if (mate) {
      b.state = "help"; if (dist(b, mate) > 1.5) { b.reviving = 0; go(b, mate.x, mate.z, mate.y, 5.6, dt) === "stuck" && walk(b, mate.x, mate.z, 5.6, dt); }
      else { b.speed = 0; b.yaw += turn(b.yaw, atan2(mate.x - b.x, mate.z - b.z)) * min(1, dt * 8); b.reviving = (b.reviving || 0) + dt; if (b.reviving > 6) { b.reviving = 0; hooks.revived(mate, b); } }
      return settle(b, dt);
    }
    b.reviving = 0;
    if (alive(foe) && b.visible && (safe || dist(b, foe) < 20)) {
      b.state = "fight"; b.heal = 0;
      if (foe.down && hooks.everyone().some((p) => p.team === foe.team && !p.down && alive(p) && dist(p, b) < 40 && p.id !== foe.id) && random() < dt) b.target = null;
      fight(b, foe, dt); return settle(b, dt);
    }
    b.state = "roam"; b.seen = 0; b.pitch *= .9;
    if (!safe || hypot(zone.next.x - b.x, zone.next.z - b.z) > zone.next.r && zone.left < 24) {
      b.heal = 0; const a = atan2(b.x - zone.next.x, b.z - zone.next.z) + (b.i % 5 - 2) * .25 + (b.dodge || 0) * .7, r = zone.next.r * (.25 + (b.i * .37 + (b.dodge || 0) * .13) % .5);
      if (go(b, zone.next.x + sin(a) * r, zone.next.z + cos(a) * r, undefined, 5.9, dt) === "stuck") { b.trail = null; b.dodge = (b.dodge || 0) + 1; } b.goal = null; return settle(b, dt);
    }
    const s = needs(b);
    if (s >= 0 && clock > (b.alert || 0)) {
      b.speed *= .8; b.vx = b.vz = 0; b.heal = (b.heal || 0) + dt;
      if (b.heal > supplies[s].seconds) { const r = use(supplies[s], b.health, b.shield); if (r) { Object.assign(b, r); b.bag[s]--; } b.heal = 0; }
      return settle(b, dt);
    }
    b.heal = 0;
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
      if (b.busy > .9) { b.busy = 0; hooks.open(c.i, b); for (const it of chestLoot(seed, c.i)) take(b, it); b.goal = null; }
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
    bots, add, start, harm, finish,
    remove(id) { bots.delete(id); },
    raise(id) { const b = bots.get(id); if (b?.down && !b.dead) { b.down = false; b.health = 30; b.shield = 0; b.alert = clock + 2; } },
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
    update(dt) { clock += dt; searches = 1; for (const b of bots.values()) step(b, dt); },
  };
}
