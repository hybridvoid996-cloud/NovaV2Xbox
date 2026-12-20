import test from "node:test";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
const hooks = registerHooks({ resolve(id, context, next) {
  if (id.startsWith("/vendor/")) return { url: new URL("../Public" + id, import.meta.url).href, shortCircuit: true };
  return next(id, context);
} });
const { blow, toneOf } = await import("../Public/stride/combat.mjs");
const { hurt } = await import("../Public/stride/rules.mjs");
hooks.deregister();

test("a shield soaks damage first and breaks only once", () => {
  assert.deepEqual(blow(100, 75, 32), { health: 100, shield: 43, kind: "shield", broke: false });
  assert.deepEqual(blow(100, 11, 32), { health: 79, shield: 0, kind: "shield", broke: true });
  assert.deepEqual(blow(79, 0, 32), { health: 47, shield: 0, kind: "health", broke: false });
  assert.equal(blow(20, 0, 84).health, 0);
});

test("what a hit shows always matches the damage the match rules deal", () => {
  for (const shield of [0, 11, 50, 100]) for (const amount of [1, 32, 84, 180]) {
    const { health, shield: left } = blow(100, shield, amount);
    assert.deepEqual({ health, shield: left }, hurt(100, shield, amount));
  }
});

test("numbers are blue on shield, yellow on the head and white on the body", () => {
  assert.equal(toneOf({ ...blow(100, 50, 10), head: true }), "shield");
  assert.equal(toneOf({ ...blow(100, 0, 10), head: true }), "head");
  assert.equal(toneOf({ ...blow(100, 0, 10), head: false }), "body");
});
