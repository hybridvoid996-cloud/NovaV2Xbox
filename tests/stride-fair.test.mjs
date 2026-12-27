import test from "node:test";
import assert from "node:assert/strict";
import { herd } from "../Public/stride/bots.mjs";
const field = { heightAt: () => 0, clear: () => true, touch: () => ({ ground: 0 }), around: () => [], chests: [] }, wide = { x: 0, z: 0, r: 300, next: { x: 0, z: 0, r: 300 }, left: 99 };
// Six bots of one team in the open, and one player for them to shoot at.
function ring(far, more = {}) {
  const foe = { id: "me", team: 9, x: 0, z: 0, health: 100, shield: 100, speed: 0 }; foe.y = field.heightAt(0, 0);
  const hooks = { list: [], everyone: () => hooks.list, zone: () => wide, unopened: () => false, loose: () => [], blocked: () => null, smash() {}, shoot() {}, open() {}, grab() {}, revived() {}, down() {}, out() {} };
  const flock = herd(field, hooks, [{ damage: 1, delay: .1 }], true);
  for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3, x = Math.sin(a) * far, z = Math.cos(a) * far; Object.assign(flock.add("b" + i, "B" + i, 1, i), { x, z, y: field.heightAt(x, z), state: "roam", gun: 0, clip: 20, fresh: 0, yaw: a + Math.PI, skill: .8, think: i * .02, grounded: true, vx: 0, vz: 0, vy: 0, health: 100, shield: 100, bag: [0, 0, 0, 0], ...more }); }
  hooks.list = [...flock.bots.values(), foe]; return { flock, foe, on: () => [...flock.bots.values()].filter((b) => b.visible && b.target === "me" && b.state === "fight").length };
}
test("no more than two or three bots shoot at one person from a distance", () => {
  const r = ring(34); let most = 0, some = 0;
  for (let i = 0; i < 40; i++) { r.flock.update(.05); for (const b of r.flock.bots.values()) { const l = Math.hypot(b.x, b.z); if (l < 30) { b.x *= 34 / l; b.z *= 34 / l; b.y = field.heightAt(b.x, b.z); } } most = Math.max(most, r.on()); if (r.on() > 0) some++; }
  assert.ok(some > 25, "somebody always fights"); assert.ok(most <= 3, "at once: " + most);
});
test("whoever you shoot, or stand next to, still fights back", () => {
  const r = ring(34); for (let i = 0; i < 12; i++) r.flock.update(.05); const calm = [...r.flock.bots.values()].find((b) => b.target !== "me"); assert.ok(calm); calm.yaw = Math.atan2(-calm.x, -calm.z);
  r.flock.harm(calm.id, 10, "me"); for (let i = 0; i < 8; i++) r.flock.update(.05); assert.equal(calm.target, "me");
  const near = ring(9); for (let i = 0; i < 12; i++) near.flock.update(.05); assert.ok(near.on() >= 5, "close by: " + near.on());
});
test("a loud shot brings two of them at most", () => {
  const r = ring(30, { yaw: 0 }); for (const b of r.flock.bots.values()) { b.think = 99; b.skill = 5; } r.flock.update(.01); r.flock.hear("me", 0, 0, 9); r.flock.hear("me", 0, 0, 9);
  assert.equal([...r.flock.bots.values()].filter((b) => b.last?.by === "me").length, 2);
});
