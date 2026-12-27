import test from "node:test";
import assert from "node:assert/strict";

import { registerHooks } from "node:module";
const hooks_ = registerHooks({ resolve(name, context, next) { return name.startsWith("/vendor/") ? { shortCircuit: true, url: new URL("../Public" + name, import.meta.url).href } : next(name.replace(/\?v=.*$/, ""), context); } });
const R = await import("../Public/stride/rules.mjs"), H = await import("../Public/stride/hurt.mjs"), { herd } = await import("../Public/stride/bots.mjs"), { isle } = await import("../Public/stride/isle.mjs"), { rescue } = await import("../Public/stride/downed.mjs"), { items } = await import("../Public/stride/loadout.mjs");
hooks_.deregister();
const stim = R.supplies[R.STIM];
const numbers = (v) => typeof v === "number" ? [v] : typeof v === "object" && v ? Object.values(v).flatMap(numbers) : [];

test("the stim takes five seconds, and never works as a normal heal", () => {
  assert.equal(stim.id, "stim"); assert.equal(stim.seconds, 5); assert.ok(R.STIM > R.SECOND_SUN); assert.equal(R.use(stim, 1, 0), null); assert.equal(R.use(stim, 100, 100), null);
  let found = 0; for (let m = 1; m < 40; m++) for (let c = 0; c < 60; c++) for (const it of R.chestLoot(m * 7919, c)) if (it.kind === "supply" && it.index === R.STIM) { found++; assert.equal(it.n, 1); }
  assert.ok(found > 40, "chests hold some: " + found);
});
test("falling, crawling, the jab and getting up never jump", () => {
  const h = H.hurtState(), dt = 1 / 120; let last = null, t = 0;
  const run = (s, state) => { for (let i = 0; i < s / dt; i++) { t += dt; H.hurtStep(h, typeof state === "function" ? state(i * dt) : state, dt); if (!H.hurting(h)) { last = null; continue; } const p = H.hurtPose(h, t), all = numbers([p.w, p.z, p.lean, p.neck, p.head, p.legs, p.floor, p.step || 0, p.turn]); assert.ok(all.every(Number.isFinite)); if (last && last.length === all.length) all.forEach((v, j) => assert.ok(Math.abs(v - last[j]) < .2, `${t.toFixed(2)} s, number ${j}: ${last[j]} to ${v}`)); last = all; } };
  run(1.2, { down: true }); assert.equal(h.down, 1); run(2, { down: true, pace: 1 }); assert.ok(h.pace > .9);
  run(5, (s) => ({ down: true, stim: Math.max(.0001, s / 5), pace: 1 })); assert.ok(h.pace < .01, "stands still for the jab"); assert.equal(h.sit, 1);
  run(1, { down: false }); assert.equal(H.hurting(h), false); run(1, { aiding: true }); assert.equal(h.aid, 1); assert.equal(h.down, 0);
});
test("the stim: cap off, jab, press, empty, gone, in that order", () => {
  const at = (k) => H.stimPose(k), b = H.beats; assert.ok(b.draw < b.cap && b.cap < b.drop && b.drop < b.wind && b.wind < b.jab && b.jab < b.empty && b.empty < b.out && b.out < b.toss && b.toss < 1);
  assert.equal(at(.4).capless, true); assert.equal(at(.4).level, 1); assert.equal(at(b.jab).thigh, 1); assert.ok(at(.6).press > .99); assert.ok(at(.6).level > 0 && at(.6).level < 1); assert.equal(at(b.empty).level, 0); assert.equal(at(.95).gone, true);
});
test("the closest teammate who is up is the one who can help", () => {
  const me = { x: 0, y: 0, z: 0 }; assert.equal(rescue([], me), null);
  const list = [{ id: "a", x: 9, y: 0, z: 0 }, { id: "b", x: 3, y: 0, z: 0, down: true }, { id: "c", x: 5, y: 0, z: 0 }, { id: "d", x: 1, y: 0, z: 0, dead: true }];
  const r = rescue(list, me); assert.equal(r.p.id, "c"); assert.equal(r.d, 5);
});
const world = isle();
function flock(bots) {
  const log = { up: [], out: [], down: [] };
  const hooks = { list: [], everyone: () => hooks.list, zone: () => ({ x: 0, z: 0, r: 500, harm: 0, left: 99, next: { x: 0, z: 0, r: 500 } }), unopened: () => false, open() {}, loose: () => [], grab() {}, blocked: () => null, smash() {}, shoot() {}, wall() {}, revived: (m) => { log.up.push(m.id); f.raise(m.id); }, down: (b) => log.down.push(b.id), out: (b) => log.out.push(b.id) };
  const f = herd(world, hooks, items); bots.forEach(([id, team], i) => f.add(id, id, team, i)); return { f, hooks, log };
}
test("a bot with a stim gets back up on its own, one without is out", () => {
  for (const has of [1, 0]) {
    const { f, log } = flock([["b0", 0]]), b = f.bots.get("b0"); b.state = "roam"; b.bag[R.STIM] = has; b.shield = 0; f.harm("b0", 500, null);
    if (!has) { assert.deepEqual(log.out, ["b0"]); continue; }
    assert.equal(b.down, true); assert.deepEqual(log.out, []); let t = 0; for (; t < 12 && b.down; t += 1 / 30) f.update(1 / 30);
    assert.deepEqual(log.up, ["b0"]); assert.ok(t > 5 && t < 8, "took " + t); assert.equal(b.bag[R.STIM], 0); assert.equal(b.health, 30);
    f.harm("b0", 500, null); assert.deepEqual(log.out, ["b0"], "only once");
  }
});
