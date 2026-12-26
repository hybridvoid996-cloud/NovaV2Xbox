import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import test from "node:test";
const hooks = registerHooks({ resolve(name, context, next) {
  if (name.startsWith("/vendor/")) return { shortCircuit: true, url: new URL("../Public" + name, import.meta.url).href };
  return next(name.replace(/\?v=.*$/, ""), context);
} });
const T = await import("/vendor/three/three.module.min.js");
const { score } = await import("../Public/stride/duel.mjs");
const { builder } = await import("../Public/stride/build.mjs");
const { Runner } = await import("../Public/stride/motion.mjs");
const { sparring, soloRoom } = await import("../Public/stride/sparring.mjs");
const { duelArt } = await import("../Public/stride/duel-art.mjs");
const G = await import("../Public/stride/grounds.mjs");
hooks.deregister();
const { hypot } = Math;
function world(t, art) {
  const context = new Proxy({}, { get: () => () => ({ addColorStop() {}, width: 10 }), set: () => true });
  globalThis.document = { createElement: () => ({ getContext: () => context }) }; t.after(() => { delete globalThis.document; });
  const scene = new T.Scene(), runner = new Runner(), builds = builder(scene, runner, { querySelector: () => ({}), querySelectorAll: () => [] }, () => {}), field = G.duelMap(scene, builds, art); runner.limit = field.limit;
  return { scene, runner, builds, field };
}
test("1v1 never ends: every elimination counts and nothing stops the fight", () => {
  const d = score(), s = d.state; assert.equal(d.point(1), false, "nobody to play against yet"); assert.ok(d.rival("bot")); assert.equal(d.rival("bot"), false);
  for (let i = 0; i < 40; i++) assert.ok(d.point(i % 4 ? 1 : -1)); assert.deepEqual([s.mine, s.theirs], [30, 10]);
  assert.ok(d.rival("person")); assert.deepEqual([s.mine, s.theirs], [0, 0], "a new opponent starts at nothing"); d.point(-1); assert.equal(s.theirs, 1); d.rival(null); assert.equal(s.theirs, 0);
});
test("nothing holds you in your base and nobody is protected", (t) => {
  const { runner: r, field } = world(t);
  for (const i of [0, 1]) { const [x, y, z] = field.spawn(i); r.pos.set(x, y, z); assert.ok(!field.safe(r.pos)); r.pos.set(0, 0, 0); field.constrain(r); assert.deepEqual([r.pos.x, r.pos.z], [0, 0]); }
});
test("the bot starts at the other base, comes for you, and comes back after it goes down", (t) => {
  for (const mine of [0, 1]) {
    const { runner, builds, field } = world(t), gym = sparring({ ...soloRoom(), spawn: mine }, { mode: "duel", field, builds, runner }); gym.room.db.watch("local/seats", () => {}); gym.room.db.watch("local/pos", () => {});
    const [b] = gym.bots.values(), [x, , z] = field.spawn(1 - mine), away = () => hypot(b.body.pos.x - x, b.body.pos.z - z); assert.ok(away() < .1);
    for (let i = 0; i < 300; i++) gym.update(1 / 60); assert.ok(away() > 3, "comes for you");
    const life = b.life; b.hp = 0; b.dead = 1e-9; gym.update(1 / 20); assert.equal(b.hp, 200); assert.notEqual(b.life, life); assert.ok(away() < 1);
  }
});
test("the arena is drawn in few, light pieces", (t) => {
  const { scene, field } = world(t, (s, plan) => duelArt(s, plan)); let calls = 0, faces = 0; scene.updateMatrixWorld(true);
  scene.traverse((o) => { if (!o.isMesh && !o.isSprite && !o.isLine) return; calls++; if (o.isMesh) { const g = o.geometry; faces += (g.index?.count ?? g.attributes.position.count) / 3 * (o.isInstancedMesh ? o.count : 1); for (const v of [0, g.attributes.position.count - 1]) assert.ok(Number.isFinite(g.attributes.position.getX(v))); } });
  t.diagnostic(calls + " parts, " + Math.round(faces) + " triangles"); assert.ok(calls < 190, "parts: " + calls); assert.ok(faces < 620000, "triangles: " + faces);
  for (let i = 0; i < 30; i++) field.look.update(1 / 60); field.look.quality({ effects: "Low" }); field.look.score({ title: "NOVA ARENA", names: ["A", "B"], points: [12, 9], big: "VS", small: "" });
});
