import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import test from "node:test";
const strip = registerHooks({ resolve(name, context, next) {
  if (name.startsWith("/vendor/")) return { shortCircuit: true, url: new URL("../Public" + name, import.meta.url).href };
  return next(name.replace(/\?v=.*$/, ""), context);
} });
const T = await import("/vendor/three/three.module.min.js"), { builder } = await import("../Public/stride/build.mjs"), { Runner } = await import("../Public/stride/motion.mjs"), R = await import("../Public/stride/rules.mjs"), { herd } = await import("../Public/stride/bots.mjs");
strip.deregister();
function yard(t) {
  const context = new Proxy({}, { get: () => () => ({ addColorStop() {}, width: 10 }), set: () => true });
  globalThis.document = { createElement: () => ({ getContext: () => context }) }; t.after(() => { delete globalThis.document; });
  const runner = new Runner(), builds = builder(new T.Scene(), runner, { querySelector: () => ({}), querySelectorAll: () => [] }, () => {}); runner.limit = 400;
  const camera = new T.PerspectiveCamera(70, 1, .1, 200); camera.position.set(0, 1.5, -3); camera.lookAt(0, 1.5, 2); camera.updateMatrixWorld(); runner.pos.set(0, 0, 0);
  return { runner, builds, camera };
}
const wall = { type: 0, x: 0, y: 0, z: 2, dir: 0, lane: 0, hp: 90, wood: true, mask: [] };
test("only the builder and their team can edit or reset a wall", (t) => {
  const { builds, camera } = yard(t); builds.owner = { id: () => "a", mate: (id) => id === "b" };
  for (const [by, can] of [["a", true], ["b", true], ["c", false], [undefined, false], [7, false]]) {
    builds.reset(); builds.receive({ ...wall, by });
    assert.ok(builds.focus(camera), "it is right in front"); assert.equal(builds.edit(camera), can, "built by " + by);
    if (can) builds.finishEdit(false);
    builds.receive({ ...wall, removed: true }); builds.receive({ ...wall, by, mask: [4] }); assert.equal(builds.edit(camera, true), can, "reset " + by); if (can) builds.finishEdit(false);
  }
});
test("shooting a wall does not make it yours, and a new wall belongs to whoever puts it up", (t) => {
  const { builds, camera } = yard(t); let sent; builds.owner = { id: () => "a", mate: () => false }; builds.listen((p) => sent = p.by);
  builds.receive({ ...wall, by: "c" }); builds.harm(builds.lookup(wall), 20); assert.equal(sent, "c"); assert.equal(builds.edit(camera), false);
  builds.receive({ ...wall, by: "a", hp: 50 }); assert.equal(builds.edit(camera), false, "an update can not change the owner");
  builds.receive({ ...wall, removed: true }); builds.receive({ ...wall, by: "a" }); assert.equal(builds.edit(camera), true);
});
test("three walls and a jump are safe, higher falls hurt more and more", () => {
  const from = (walls) => R.fallHarm(Math.sqrt(40 * 3.05 * walls));
  assert.equal(from(1), 0); assert.equal(from(3.55), 0); assert.ok(from(4) >= 10 && from(4) < 25); assert.ok(from(6) > from(5)); assert.ok(from(7) < 100); assert.equal(from(8), 100);
});
test("the runner reports how hard it landed", () => {
  const land = (y) => { const r = new Runner(); r.pos.y = y; r.previous.copy(r.pos); r.grounded = false; r.ground = 0; for (let i = 0; i < 600 && !r.grounded; i++) r.step(1 / 120, { x: 0, z: 0, yaw: 0 }); return R.fallHarm(r.impact); };
  assert.equal(land(9), 0); assert.ok(land(15.25) > 30); assert.equal(land(30), 100);
});
test("bots take fall damage too, and a short drop is free", () => {
  const out = [], world = { heightAt: () => 0, touch: () => ({ ground: 0, roof: Infinity }), around: () => [], blocked: () => false }, hooks = { zone: () => ({ x: 0, z: 0, r: 999, next: { x: 0, z: 0, r: 999 } }), everyone: () => [], blocked: () => null, out: (b) => out.push([b.id, b.fell]), list: [] };
  const flock = herd(world, hooks, [], true), fall = (b, y) => { Object.assign(b, { state: "roam", y, vy: 0, grounded: false }); };
  for (const [id, high] of [["b0", 9], ["b1", 24.4]]) { const b = flock.add(id, id, 0, 0); fall(b, high); b.x = b.z = 0; b.fresh = 9; b.z = -80; }
  for (let i = 0; i < 80; i++) flock.update(.05);
  assert.deepEqual(out, [["b1", true]]); assert.equal(flock.bots.get("b0").health, 100);
});
test("1v1, The Pit and Playground never use fall damage", async () => {
  const { readFile } = await import("node:fs/promises"); for (const f of ["arena", "sparring", "grounds"]) assert.ok(!/fallHarm|\.impact/.test(await readFile(new URL("../Public/stride/" + f + ".mjs", import.meta.url), "utf8")), f);
});
