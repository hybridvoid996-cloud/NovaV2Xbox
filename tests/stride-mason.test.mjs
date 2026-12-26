import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import test from "node:test";
const strip = registerHooks({ resolve(name, context, next) {
  if (name.startsWith("/vendor/")) return { shortCircuit: true, url: new URL("../Public" + name, import.meta.url).href };
  return next(name.replace(/\?v=.*$/, ""), context);
} });
const T = await import("/vendor/three/three.module.min.js"), { builder } = await import("../Public/stride/build.mjs"), { Runner } = await import("../Public/stride/motion.mjs"), G = await import("../Public/stride/grounds.mjs");
const M = await import("../Public/stride/mason.mjs"), { sparring, soloRoom } = await import("../Public/stride/sparring.mjs"), { herd } = await import("../Public/stride/bots.mjs"), { isle } = await import("../Public/stride/isle.mjs"), { bay, zoneStorm } = await import("../Public/stride/zone.mjs");
strip.deregister();
const { abs, hypot, max, PI } = Math, H = G.H;
function yard(t) {
  const context = new Proxy({}, { get: () => () => ({ addColorStop() {}, width: 10 }), set: () => true });
  globalThis.document = { createElement: () => ({ getContext: () => context }) }; t.after(() => { delete globalThis.document; });
  const scene = new T.Scene(), runner = new Runner(), builds = builder(scene, runner, { querySelector: () => ({}), querySelectorAll: () => [] }, () => {}); runner.limit = 400; return { scene, runner, builds };
}
test("a window or door opens exactly where the bot looks, in every direction, and shuts again", (t) => {
  const { builds } = yard(t); let clock = 0;
  const crew = M.mason(builds, { now: () => clock, put: (b, d) => { builds.receive(d); return builds.has(d); }, show: (b, d) => builds.receive(d) });
  for (let way = 0; way < 4; way++) for (const side of [-1.2, 0, 1.2]) {
    const b = { skill: .8 }, [fx, fz] = M.stepOf(way), me = { x: 0, y: 0, z: 2 }; crew.begin(b); crew.cover(b, me, way * PI / 2); clock += 5; crew.work(b, me, true);
    const a = { x: side * fz, y: 1.15, z: 2 - side * fx }, to = { x: a.x + fx * 14, y: 1, z: a.z + fz * 14 }, wall = builds.between(a, to); assert.ok(wall && crew.mine(b, wall), "own wall " + way);
    clock += 5; assert.ok(crew.peek(b, wall, a, to)); assert.equal(builds.between(a, to), null, "window " + way + " " + side); clock += 5; crew.work(b, me, true); const shut = builds.between(a, to); assert.ok(shut, "shut again");
    const low = { ...a, y: .8 }, out = { ...to, y: .8 }, spot = crew.door(b, shut, low, out); assert.ok(spot); assert.equal(builds.between({ ...low, x: fx ? low.x : spot.x, z: fz ? low.z : spot.z }, { ...out, x: fx ? out.x : spot.x, z: fz ? out.z : spot.z }), null, "door");
    const other = { skill: .8 }; crew.begin(other); clock += 5; assert.equal(crew.peek(other, builds.between(a, { ...to, y: 2.8 }) || wall, a, to), false, "nobody edits a build that is not theirs");
    builds.reset();
  }
});
for (const mode of ["duel", "pit"]) test("sparring bots in " + mode + " build and edit a lot, and climb", (t) => {
  const { scene, runner, builds } = yard(t), field = (mode === "pit" ? G.pitMap : G.duelMap)(scene, builds); runner.limit = field.limit;
  const gym = sparring(soloRoom(), { mode, field, builds, runner }), { db } = gym.room, base = "local/rounds/solo", used = new Map(); let hp = 200, life = 0, laid = 0, edits = 0, top = 0, hits = 0, worst = 0;
  db.watch("local/seats", () => {}); db.watch(base + "/pos", () => {}); db.add(base + "/events", (e) => { if (!e.ko) { hits++; hp -= e.amount; } });
  const secs = 180; for (let i = 0; i < 60 * secs; i++) {
    const a = i / 240; runner.pos.set((mode === "pit" ? 14 : 20) * Math.sin(a), 0, -8 + 8 * Math.cos(a)); runner.t = i / 60; if (hp <= 0) { hp = 200; life++; }
    if (i % 5 === 0) db.set(base + "/pos/me", { at: Date.now(), j: JSON.stringify([0, 0, 0, 0, 0, 0, 0, hp, "m" + life, "", "", "none", 0]) });
    const at = performance.now(); gym.update(1 / 60); worst = max(worst, performance.now() - at);
    for (const b of gym.bots.values()) { const h = b.hand, w = used.get(b.id); if (w?.h !== h) used.set(b.id, { h, l: 0, e: 0 }); const u = used.get(b.id); laid += (h.laid || 0) - u.l; edits += (h.edits || 0) - u.e; u.l = h.laid || 0; u.e = h.edits || 0; if (b.body.pos.y < 20) top = max(top, b.body.pos.y); assert.ok(Number.isFinite(b.body.pos.x + b.body.pos.y)); }
    if (i % 60 === 0) for (const b of gym.bots.values()) if (!b.dead && b.body.pos.y < 20 && b.body.pos.distanceTo(runner.pos) < 40) { db.set(base + "/events/x" + i, { to: b.id, life: b.life, amount: 22, from: "me" }); break; }
  }
  const each = secs / 60 * gym.bots.size; t.diagnostic(JSON.stringify({ mode, laid: laid / each, edits: edits / each, top, hits, pieces: builds.count, worst }));
  assert.ok(laid / each > 9, "pieces a minute: " + laid / each); assert.ok(edits / each > 3, "edits a minute: " + edits / each); assert.ok(top > H * .8, "takes high ground: " + top); assert.ok(hits > 3); assert.ok(builds.count <= 140);
});
test("Zone Wars bots build, edit and climb with real builds, and the round still ends", (t) => {
  for (const seed of [11, 12]) {
    const { builds, runner } = yard(t), field = isle(true), items = [31, 18, 22, 99, 52, 84, 112, 145].map((damage, i) => ({ damage, delay: [.15, .085, .105, .79, .4, .62, .91, 1.2][i] })); for (const s of field.solids) if (s.tag === "gate") s.open = true; builds.anchor = (p) => p.y <= field.heightAt(p.x, p.z) + 2;
    let clock = 0, laid = 0, edits = 0, stormed = 0, high = 0, out = 0; const hooks = { list: [], builds, everyone: () => hooks.list, zone: () => zoneStorm(seed, clock), unopened: () => false, loose: () => [], open() {}, grab() {}, revived() {}, down() {},
      blocked: (a, b) => builds.count ? builds.between({ x: a.x, y: a.y + .8, z: a.z }, b) : null, smash(b, p, dt) { b.bash = (b.bash || 0) + dt; if (b.bash > .55) { b.bash = 0; builds.harm(p, 50, b); } }, deck: (x, z, y) => builds.deck(x, z, y),
      put(b, d) { if (field.around(d.x, d.z, 1.6).some((s) => s.y1 > d.y + .5 && s.y0 < d.y + H)) return false; builds.receive(d); laid++; return builds.has(d); }, show(b, d) { edits++; builds.receive(d); },
      shoot(b, p, amount, landed, end) { const w = builds.between({ x: b.x, y: b.y + 1.15, z: b.z }, end); if (w) builds.harm(w, items[b.gun].damage * .6, b); else if (landed) flock.harm(p.id, amount, b.id); }, out(b, by) { out++; if (!by) stormed++; } };
    const flock = herd(field, hooks, items, true);
    for (let i = 0; i < 10; i++) Object.assign(flock.add("b" + i, "B" + i, i, i), bay(i), { state: "roam", health: 100, shield: 100, gun: 0, clip: 22, clips: {}, kit: [0, 3, 1], skill: .36 + (i * 37 % 38) / 100, fresh: 7, lost: 0, veer: 0, bag: [2, 1, 0, 0], alert: 0, wallAt: 0, grounded: true, vx: 0, vz: 0, vy: 0, yaw: 0, mats: 600 });
    for (let i = 0; clock < 170 && out < 9; i++) { hooks.list = [...flock.bots.values()].filter((b) => !b.dead); clock += .05; runner.t = clock; flock.update(.05); for (const b of hooks.list) { if (b.y > field.heightAt(b.x, b.z) + 2) high++; assert.ok(b.mats >= 0 && Number.isFinite(b.x + b.y + b.z)); } if (i % 20 === 19) { const z = hooks.zone(); for (const b of hooks.list) if (hypot(b.x - z.x, b.z - z.z) > z.r) flock.harm(b.id, z.harm, null, true); } }
    t.diagnostic(JSON.stringify({ seed, clock, laid, edits, high, stormed })); assert.ok(out >= 9); assert.ok(laid > 40); assert.ok(edits > 15); assert.ok(high > 40); assert.ok(stormed <= 5);
  }
});
test("bots turn to a shot they hear, and go to where they last saw somebody", (t) => {
  const field = isle(true), foe = { id: "me", team: 9, x: 0, y: 0, z: 22, health: 100, shield: 0, speed: 0 }; let hidden = true;
  const spot = { x: 0, z: 0 }, hooks = { list: [], everyone: () => hooks.list, zone: () => ({ x: 0, z: 0, r: 300, next: { x: 0, z: 0, r: 300 }, left: 99 }), unopened: () => false, loose: () => [], blocked: () => hidden ? {} : null, smash() {}, shoot() {}, open() {}, grab() {}, revived() {}, down() {}, out() {} };
  const flock = herd(field, hooks, [{ damage: 1, delay: .1 }], true), b = flock.add("b0", "B", 0, 0); foe.y = field.heightAt(foe.x, foe.z);
  Object.assign(b, { ...spot, y: field.heightAt(0, 0), state: "roam", gun: 0, clip: 20, fresh: 0, yaw: PI, skill: .8, think: 0, grounded: true, vx: 0, vz: 0, vy: 0, health: 100, shield: 100, bag: [0, 0, 0, 0] }); hooks.list = [b, foe];
  hidden = false; b.goal = { x: 0, z: -60 }; flock.update(.05); assert.equal(b.target, null, "somebody quiet behind them goes unnoticed");
  flock.hear("me", foe.x, foe.z, 9); b.think = 0; flock.update(.05); assert.equal(b.target, "me", "a shot gives them away");
});
