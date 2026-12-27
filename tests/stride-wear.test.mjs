import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import test from "node:test";
const strip = registerHooks({ resolve(name, context, next) {
  if (name.startsWith("/vendor/")) return { shortCircuit: true, url: new URL("../Public" + name, import.meta.url).href };
  return next(name.replace(/\?v=.*$/, ""), context);
} });
const T = await import("/vendor/three/three.module.min.js"), { builder } = await import("../Public/stride/build.mjs"), { Runner } = await import("../Public/stride/motion.mjs"), { newWear, addMark, spread, MARKS } = await import("../Public/stride/wear.mjs");
strip.deregister();
function yard(t) {
  const context = new Proxy({}, { get: () => () => ({ addColorStop() {}, width: 10 }), set: () => true });
  globalThis.document = { createElement: () => ({ getContext: () => context }) }; t.after(() => { delete globalThis.document; });
  const states = {}, hud = { querySelector: () => ({}), querySelectorAll: () => [], classList: { toggle: (name, on) => { states[name] = on; } } };
  const scene = new T.Scene(), runner = new Runner(), builds = builder(scene, runner, hud, () => {}); runner.limit = 400; runner.pos.set(0, 0, 0);
  const camera = new T.PerspectiveCamera(70, 1, .1, 200); camera.position.set(0, 1.5, -3); camera.lookAt(0, 1.5, 2); camera.updateMatrixWorld();
  const wait = (s) => { for (let i = 0; i < s * 60; i++) { runner.t += 1 / 60; builds.update(0, camera, 0, 0); } };
  const skin = (p) => p.root.children[0].material;
  return { scene, runner, builds, camera, wait, skin, states };
}
const wall = { type: 0, x: 0, y: 0, z: 2, dir: 0, lane: 0, wood: true, mask: [], by: "me" };

test("every material and shape shows its damage bit by bit and never heals", (t) => {
  const { builds, wait, skin } = yard(t);
  for (const stuff of [{ wood: true }, { wood: false }, { wood: false, metal: true }]) for (const type of [0, 1, 2, 3]) {
    builds.reset(); builds.receive({ ...wall, ...stuff, type, z: type ? 6 : 2, hp: 500 });
    const p = builds.lookup({ ...wall, type, z: type ? 6 : 2, dx: 0, dz: 1 }), clean = skin(p); let was = 0;
    assert.equal(clean.wear, undefined, "a new piece wears the shared surface");
    for (let i = 0; i < 4; i++) {
      builds.harm(p, p.maxHp / 5, { x: 0, y: 1, z: -5 });
      const before = skin(p).wear.harm.value; assert.ok(before < p.wear.harm, "it spreads instead of popping up"); wait(1.2);
      const now = skin(p).wear.harm.value; assert.ok(now > was + .1, "worse than before"); was = now;
    }
    assert.ok(Math.abs(was - .8) < .02); assert.ok(p.wear.marks.some((m) => m.w > .3)); assert.notEqual(skin(p), clean);
  }
});
test("hardening is not damage, and one wall's marks stay off the next", (t) => {
  const { builds, wait, skin } = yard(t);
  builds.receive({ ...wall, hp: 90 }); builds.receive({ ...wall, x: 4, hp: 90 });
  const a = builds.lookup({ ...wall, dx: 0, dz: 1 }), b = builds.lookup({ ...wall, x: 4, dx: 0, dz: 1 }); wait(1);
  assert.equal(a.wear, undefined); builds.harm(a, 40); wait(5); assert.ok(a.hp > 100); assert.ok(a.wear.harm > .3); assert.equal(b.wear, undefined); assert.equal(skin(b).wear, undefined);
  builds.harm(a, 500); builds.harm(b, 10); wait(1); assert.ok(skin(b).wear.harm.value < .15, "a reused surface starts clean");
});
test("other players see it too, and it survives an edit and an update", (t) => {
  const { builds, wait, skin, camera } = yard(t);
  builds.receive({ ...wall, hp: 150 }); builds.receive({ ...wall, hp: 60 }); let p = builds.lookup({ ...wall, dx: 0, dz: 1 }); wait(1);
  assert.ok(Math.abs(p.wear.harm - .6) < .01); const { wear } = p;
  builds.receive({ ...wall, hp: 60, mask: [4] }); p = builds.lookup({ ...wall, dx: 0, dz: 1 }); assert.equal(p.wear, wear); assert.ok(skin(p).wear.harm.value > .55);
  assert.ok(builds.edit(camera)); builds.finishEdit(false); wait(3); assert.ok(skin(p).wear.harm.value > .55);
  builds.receive({ ...wall, hp: 300, wood: false }); p = builds.lookup({ ...wall, dx: 0, dz: 1 }); assert.equal(p.wear, undefined, "another material is a new wall");
});
test("a damaged wall is still cut open for the camera", (t) => {
  const { builds, wait, skin } = yard(t);
  builds.receive({ ...wall, hp: 150 }); const p = builds.lookup({ ...wall, dx: 0, dz: 1 }); builds.harm(p, 50); wait(1);
  const plane = skin(p).clippingPlanes[0]; assert.ok(plane.constant > 1000);
  builds.clearView(new T.Vector3(0, 1.4, 4), new T.Vector3(0, 2, 0), new T.Vector3(0, 0, 1)); assert.ok(plane.constant < 1000);
  builds.clearView(new T.Vector3(0, 1.4, 8), new T.Vector3(0, 2, 5), new T.Vector3(0, 0, 1)); assert.ok(plane.constant > 1000);
});
test("only as many marks as there is room for", () => {
  const w = newWear(); for (let i = 0; i < 40; i++) addMark(w, new T.Vector3(Math.sin(i) * 2, i % 3, 0), .1, i / 40);
  assert.equal(w.marks.length, MARKS); assert.ok(w.goal.every((g) => g > 0 && g <= 1)); for (let i = 0; i < 200 && spread(w, 1 / 60); i++); assert.equal(w.shown, w.harm);
});
test("the plan is red without materials and blue again with them", (t) => {
  const { scene, builds, wait, states } = yard(t); let n = 0; const shown = () => { const out = []; scene.traverse((o) => { if (o.isMesh && o.material.transparent && o.material.color) out.push(o.material.color); }); return out; };
  builds.select(0); wait(.1); assert.equal(builds.broke, false); assert.ok(shown().some((c) => c.b > c.r) && !shown().some((c) => c.r > c.b * 1.5), "free building stays blue");
  builds.purse = () => n >= 10; builds.pay = () => null; wait(.1); assert.equal(states.broke, true); assert.ok(shown().length && shown().every((c) => c.r > c.b), "red"); builds.place(0, 0, 0); assert.equal(builds.count, 0);
  n = 10; wait(.1); assert.equal(states.broke, false); assert.ok(shown().every((c) => c.b > c.r), "blue");
});
