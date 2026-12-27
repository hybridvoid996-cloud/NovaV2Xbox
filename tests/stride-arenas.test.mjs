import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import test from "node:test";
const hooks = registerHooks({ resolve(name, context, next) {
  if (name.startsWith("/vendor/")) return { shortCircuit: true, url: new URL("../Public" + name, import.meta.url).href };
  return next(name.replace(/\?v=.*$/, ""), context);
} });
const T = await import("/vendor/three/three.module.min.js");
const { builder } = await import("../Public/stride/build.mjs");
const { Runner } = await import("../Public/stride/motion.mjs");
const G = await import("../Public/stride/grounds.mjs");
const { sparring, soloRoom } = await import("../Public/stride/sparring.mjs");
const R = await import("../Public/stride/rules.mjs");
hooks.deregister();
const V = T.Vector3, { hypot, abs, max } = Math;
function world(t, mode) {
  const context = new Proxy({}, { get: () => () => ({ addColorStop() {}, width: 10 }), set: () => true });
  globalThis.document = { createElement: () => ({ getContext: () => context }) };
  t.after(() => { delete globalThis.document; });
  const scene = new T.Scene(), runner = new Runner(), builds = builder(scene, runner, { querySelector: () => ({}), querySelectorAll: () => [] }, () => {});
  const field = (mode === "pit" ? G.pitMap : G.duelMap)(scene, builds); runner.limit = field.limit;
  return { scene, runner, builds, field };
}
const put = (r, x, y, z) => { r.pos.set(x, y, z); r.previous.copy(r.pos); r.ground = y; r.vel.set(0, 0, 0); r.vy = 0; r.grounded = true; r.platform = null; };
const walk = (r, w, yaw, seconds, more = {}) => { for (let i = 0; i < seconds * 120; i++) { r.step(1 / 120, { x: 0, z: 1, yaw, fast: true, ...more }, w.builds); w.field.constrain(r); } };

test("The Pit: start on the deck, drop in, and the only way back up is the station", (t) => {
  const w = world(t, "pit"), r = w.runner;
  for (let i = 0; i < 12; i++) {
    const [x, y, z, yaw] = w.field.spawn(i); put(r, x, y, z); assert.ok(w.field.safe(r.pos)); assert.ok(!G.inHole(x, z));
    walk(r, w, yaw, 7); assert.ok(r.grounded && abs(r.pos.y) < .01, "spawn " + i + " lands on the floor"); assert.ok(!w.field.safe(r.pos) && G.inHole(r.pos.x, r.pos.z, .2));
  }
  // Hold forward and jump against every wall: nobody leaves the hole.
  for (let a = 0; a < 6.28; a += .37) { put(r, 0, 0, 0); for (let i = 0; i < 22 * 120; i++) r.step(1 / 120, { x: 0, z: 1, yaw: a, fast: true, jump: i % 90 === 0 }, w.builds); assert.ok(G.inHole(r.pos.x, r.pos.z, .2) && r.pos.y < 3, "angle " + a); }
  assert.ok(w.field.stations.filter((s) => s.kind === "lift").length === 4);
});
test("The Pit: launch pads throw you into the hole and the guns are all on the deck", (t) => {
  const w = world(t, "pit"), r = w.runner;
  for (const [x, y, z] of G.pitPlan.pads) { put(r, x, y, z); walk(r, w, 0, 5, { z: 0 }); assert.ok(r.pos.y < .01 && G.inHole(r.pos.x, r.pos.z), "pad " + [x, z]); }
  const sold = new Set(); for (const q of w.field.racks) { sold.add(q.index); assert.ok(q.y >= G.LEDGE - .01 && !G.inHole(q.x, q.z)); } assert.equal(sold.size, 21); for (const i of sold) assert.ok(!R.guns[i].blast && !R.guns[i].gadget && !R.guns[i].myth);
  for (const q of G.pitPlan.racks.filter((q) => q.y > G.LEDGE + 1)) { const side = Math.sign(q.x); put(r, side * 64, G.LEDGE, Math.sign(q.z) * 85); walk(r, w, side * Math.PI / 2, 3); assert.ok(r.pos.y > G.LEDGE + 3, "ramp up to the heavy guns"); }
});
test("The Pit: no building on the deck or up to it", (t) => {
  const { builds } = world(t, "pit"), wall = (x, y, z) => builds.forbidden({ type: 1, x, y, z });
  assert.equal(wall(0, 0, 2), ""); assert.equal(wall(60, 0, 2), ""); assert.ok(wall(64, 0, 2)); assert.ok(wall(60, 0, 50)); assert.ok(wall(0, 11 * G.H, 2)); assert.equal(wall(0, 8 * G.H, 2), "");
});
test("1v1 is large, both stairs can be run up, and their sides stop you", (t) => {
  const w = world(t, "duel"), r = w.runner, { near, far, high } = G.YARD.ramp;
  assert.ok(G.YARD.x * 2 > 190 && G.YARD.z * 2 >= 200);
  for (const s of [-1, 1]) {
    put(r, 0, 0, G.YARD.mid); let top = 0; for (let i = 0; i < 400; i++) { r.step(1 / 120, { x: 0, z: 1, yaw: s * Math.PI / 2, fast: true }, w.builds); top = max(top, r.pos.y); } assert.ok(top > high - .4, "reaches the top: " + top);
    put(r, s * (far - 1), 0, -12); walk(r, w, 0, 3); assert.ok(r.pos.z < 0 && r.pos.y === 0);
    put(r, s * (far + 6), 0, G.YARD.mid); walk(r, w, -s * Math.PI / 2, 3); assert.ok(abs(r.pos.x) > far && r.pos.y === 0);
  }
  assert.equal(w.field.stations.filter((s) => s.kind === "reset").length, 4); assert.equal(far - near, 4, "as small as the stairs you build"); assert.equal(high, G.H); assert.equal(new Set(w.field.racks.map((q) => q.index)).size, 21);
});
test("shots and the camera stop at the scenery, never inside it", (t) => {
  const w = world(t, "pit"), hit = w.field.trace(new V(0, 1, 0), new V(1, 0, 0), 200);
  assert.ok(abs(hit.point.x - 62) < .01 && hit.normal.x === -1);
  assert.equal(w.field.trace(new V(0, 60, 0), new V(0, 1, 0), 50), null);
  const camera = { position: new V(64, 1.6, 0) }; w.field.protect(camera, new V(61, 1.2, 0)); assert.ok(camera.position.x < 62);
  const d = world(t, "duel"), ramp = d.field.trace(new V(4, 30, 2), new V(0, -1, 0), 60); assert.ok(abs(ramp.point.y - 3.05 * .5) < .01 && ramp.normal.y > .7);
});
for (const mode of ["pit", "duel"]) test("sparring bots in " + mode + " keep moving, fight, build and can be beaten", (t) => {
  const w = world(t, mode), room = soloRoom(), gym = sparring(room, { mode, ...w }), { db } = gym.room, base = "local/rounds/solo";
  let peers = {}, seats = {}, hurt = 0, kos = 0, life = 0, hp = 200; const lives = new Set();
  db.watch("local/seats", (v) => seats = v); db.watch(base + "/pos", (v) => peers = v); db.add(base + "/events", (e) => { if (e.ko) { assert.ok(e.bot); kos++; } else if (e.life === "me" + life) { hurt++; hp -= e.amount; } });
  assert.equal(gym.bots.size, mode === "pit" ? 6 : 1); assert.equal(Object.keys(seats).length, gym.bots.size + 1);
  const track = new Map(); let frozen = 0, worst = 0, checks = 0, wall = 0, shots = new Set();
  const start = performance.now();
  for (let i = 0; i < 60 * 75; i++) {
    const a = i / 400; if (mode === "pit") put(w.runner, 14 * Math.sin(a), 0, 14 * Math.cos(a)); else put(w.runner, 20 * Math.sin(a), 0, -8 + 4 * Math.cos(a)); w.runner.t = i / 60;
    if (hp <= 0) { life++; hp = 200; }
    if (i % 5 === 0) db.set(base + "/pos/me", { at: Date.now(), j: JSON.stringify([w.runner.pos.x, 0, w.runner.pos.z, 0, 0, 0, 0, hp, "me" + life, "", "", "none", 0]) });
    const at = performance.now(); gym.update(1 / 60); worst = max(worst, performance.now() - at); wall = max(wall, w.builds.count);
    if (i % 60 === 59) for (const b of gym.bots.values()) {
      lives.add(b.life); const p = b.body.pos, q = track.get(b.id); assert.ok(p.y > -.1 && p.y < G.LEDGE + 9 && abs(p.x) <= 98 && abs(p.z) <= 100);
      if (q && !b.dead && b.wait <= 0 && q.life === b.life) { checks++; if (hypot(p.x - q.x, p.z - q.z) < .3) frozen++; } track.set(b.id, { x: p.x, z: p.z, life: b.life }); if (b.shot) shots.add(b.shot[0] + b.id);
    }
    // The player fires back now and then.
    if (i % 40 === 0) for (const b of gym.bots.values()) if (!b.dead && b.body.pos.y < 5 && b.body.pos.distanceTo(w.runner.pos) < 30) { db.set(base + "/events/x" + i, { to: b.id, life: b.life, amount: mode === "pit" ? 45 : 30, from: "me" }); break; }
  }
  const took = performance.now() - start;
  t.diagnostic(JSON.stringify({ mode, hurt, life, kos, lives: lives.size, frozen, checks, wall, shots: shots.size, worst: +worst.toFixed(1), average: +(took / 4500).toFixed(2) }));
  assert.ok(hurt > 2, "they land shots"); assert.ok(kos > 0, "they can be beaten"); assert.ok(wall > 0, "they build"); 
  // One duel bot gives only about 55 samples: over 24 games it averaged .10 and ranged from .04 to .20 by luck.
  assert.ok(frozen / checks < (mode === "duel" ? .28 : .15), "they do not stand still: " + frozen + "/" + checks);
});
test("bots step aside as soon as a real player joins, and come back afterwards", (t) => {
  const w = world(t, "duel"); let tell; const room = { ...soloRoom(), local: false, slot: "u1" }; room.db = { ...room.db, watch(path, fn) { if (path.endsWith("/seats")) tell = fn; } };
  const gym = sparring(room, { mode: "duel", ...w }); let seats; gym.room.db.watch("local/seats", (v) => seats = v);
  tell({ u1: { name: "A" } }); assert.equal(gym.bots.size, 1); tell({ u1: { name: "A" }, u2: { name: "B" } }); assert.equal(gym.bots.size, 0); assert.deepEqual(Object.keys(seats), ["u1", "u2"]); tell({ u1: { name: "A" } }); assert.equal(gym.bots.size, 1);
});
test("Zone Wars bots leave their boxes, follow the circle and finish the round", async (t) => {
  const { isle } = await import("../Public/stride/isle.mjs"), { herd } = await import("../Public/stride/bots.mjs"), { bay, zoneStorm } = await import("../Public/stride/zone.mjs");
  for (const seed of [11, 12, 13]) {
    const field = isle(true), items = [31, 18, 22, 99, 52, 84, 112, 145, 28, 29, 62, 15, 98, 0, 0, 0, 118, 58, 19, 92, 35, 124, 14, 58, 24, 80, 56, 110, 29].map((damage, i) => ({ damage, delay: [.15, .085, .105, .79, .4, .62, .91, 1.2, .17, .36, .43, .07, .95, .9, 1.2, .9, .34, .38, .09, .3, .14, .86, .095, .58, .115, .72, .34, .9, .105][i] })); for (const s of field.solids) if (s.tag === "gate") s.open = true;
    let clock = 0, shots = 0, stormed = 0; const out = [], hooks = { list: [], everyone: () => hooks.list, zone: () => zoneStorm(seed, clock), unopened: () => false, loose: () => [], blocked: () => null, smash() {}, wall() {}, peek() {}, open() {}, grab() {}, revived() {}, down() {},
      shoot(b, p, amount, landed) { shots++; if (landed) flock.harm(p.id, amount, b.id); }, out(b, by) { out.push([b.id, by, clock]); if (!by) stormed++; } };
    const flock = herd(field, hooks, items, true);
    for (let i = 0; i < 10; i++) { const b = flock.add("b" + i, "B" + i, i, i); Object.assign(b, bay(i), { state: "roam", health: 100, shield: 100, gun: 0, clip: 22, clips: {}, kit: [0, 3, 1], skill: .36 + (i * 37 % 38) / 100, fresh: 7, lost: 0, veer: 0, bag: [2, 1, 0, 0], alert: 0, wallAt: 0, grounded: true, vx: 0, vz: 0, vy: 0, yaw: 0 }); }
    let worst = 0, still = 0, checks = 0; const was = new Map();
    for (let i = 0; clock < 150 && out.length < 9; i++) {
      hooks.list = [...flock.bots.values()].filter((b) => !b.dead); clock += .05; const at = performance.now(); flock.update(.05); worst = max(worst, performance.now() - at);
      if (i % 20 === 19) { const z = hooks.zone(); for (const b of hooks.list) { if (hypot(b.x - z.x, b.z - z.z) > z.r) flock.harm(b.id, z.harm, null, true); const w = was.get(b.id); if (w && !b.heal) { checks++; if (hypot(b.x - w[0], b.z - w[1]) < .4) still++; } was.set(b.id, [b.x, b.z]); } }
      if (abs(clock - 9) < .026) for (const b of hooks.list) assert.ok(b.z > -72, b.id + " is out of its box: " + b.z);
    }
    t.diagnostic(JSON.stringify({ seed, seconds: +clock.toFixed(0), out: out.length, stormed, shots, still, checks, worst: +worst.toFixed(1) }));
    assert.ok(out.length >= 9, "one fighter left"); assert.ok(stormed <= 5, "most fall in fights, not to the storm"); assert.ok(still / checks < .15);
  }
});
test("no bot ever shoots through a build, however far away or freshly placed", (t) => {
  const { builds, runner, field } = world(t, "duel"), piece = (type, x, z, dir = 0, y = 0, mask = []) => builds.has({ type, x, y, z }) || builds.receive({ type, x, y, z, dir, lane: 0, mask, dx: Math.round(Math.sin(dir * Math.PI / 2)), dz: Math.round(Math.cos(dir * Math.PI / 2)), wood: true, hp: 150 });
  const gone = (type, x, z, dir = 0, y = 0) => builds.receive({ type, x, y, z, dir, lane: 0, mask: [], hp: 1, removed: true }), seen = {};
  // Every kind of piece stops a line from 3 to 90 metres away.
  for (const [type, z] of [[0, 20], [2, 22], [3, 22]]) {
    piece(type, 0, z);
    for (let far = 3; far <= 90; far += 1.7) for (const x of type === 3 ? [0, .2] : [-1.2, 0, .9]) { const a = { x, y: 1.15, z: z - 2 - far }, b = { x, y: .95, z: z + 2.4 }; assert.ok(builds.between(a, b, seen), "type " + type + " from " + far); const at = a.z + (b.z - a.z) * seen.at; assert.ok(at > z - 2.1 && at < z + 2.1); assert.ok(builds.between(b, a)); }
    gone(type, 0, z); assert.equal(builds.count, 0);
  }
  piece(1, 0, 22, 0, G.H); for (let far = 2; far < 80; far += 1.9) assert.ok(builds.between({ x: far, y: G.H + 1 + far * .3, z: 22 }, { x: -1, y: G.H - .9, z: 22 }), "floor from " + far);
  assert.ok(!builds.between({ x: -20, y: 1, z: 22 }, { x: 20, y: 1, z: 22 }), "nothing in the way under a floor");
  gone(1, 0, 22, 0, G.H);
  // A bot fighting a player who puts a wall up again and again.
  const room = soloRoom(), gym = sparring(room, { mode: "duel", runner, builds, field }), { db } = gym.room, base = "local/rounds/solo"; let hits = 0, tries = 0, boxed = false; const me = { x: 0, y: 0, z: 22 };
  db.watch("local/seats", () => {}); db.watch(base + "/pos", () => {}); db.add(base + "/events", (e) => { if (!e.ko) { hits++; const at = gym.bots.values().next().value.body.pos, inside = abs(at.x) < 2.1 && abs(at.z - 22) < 2.1; assert.ok(!boxed || inside, "hit through a closed box"); } });
  const box = (on) => { for (const [x, z, dir] of [[0, 20, 0], [0, 24, 0], [2, 22, 1], [-2, 22, 1]]) on ? piece(0, x, z, dir) : gone(0, x, z, dir); on ? piece(3, 0, 22) : gone(3, 0, 22); boxed = on; };
  for (let i = 0; i < 60 * 40; i++) {
    put(runner, me.x, me.y, me.z); runner.t = i / 60; if (i % 5 === 0) db.set(base + "/pos/me", { at: Date.now(), j: JSON.stringify([0, 0, 22, 0, 0, 0, 0, 200, "me0", "", "", "none", 0]) });
    if (i > 240 && i % 50 === 0) box(true); if (i > 240 && i % 50 === 30) box(false);
    else if (boxed) box(true); const was = gym.bots.values().next().value.shot?.[0]; gym.update(1 / 60); if (gym.bots.values().next().value.shot?.[0] !== was) tries++;
  }
  t.diagnostic(JSON.stringify({ hits, tries })); assert.ok(tries > 5, "it still fights");
});
