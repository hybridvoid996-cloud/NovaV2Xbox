import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const { recoilState, recoilPush, recoilStep, kicks } = await import("../Public/stride/recoil.mjs"), { scoped, scopeState, scopeStep, eyeTo, drawMarks } = await import("../Public/stride/scope.mjs"), { tossPose, throwKinds, WIND, OVER } = await import("../Public/stride/throws.mjs");
const source = readFileSync(new URL("../Public/stride/loadout.mjs", import.meta.url), "utf8"), list = source.slice(source.indexOf("export const items"), source.indexOf("].map(([id")), ids = [...list.matchAll(/\[\s*"([a-z]+)",\s*"[A-Z]/g)].map((m) => m[1]);
const gear = ["boinger", "anchorline", "skyplate", "thunderegg", "splashflask", "emberlamp", "galehorn"];

test("every gun kicks, and nothing else does", () => {
  assert.equal(ids.length, 33); for (const id of ids) assert.equal(!!kicks[id], !gear.includes(id), id); assert.equal(Object.keys(kicks).length, ids.length - gear.length);
});
test("the view climbs while firing, stays under its limit and comes all the way back", () => {
  for (const [id, kick] of Object.entries(kicks)) for (const fps of [30, 60, 240]) {
    const s = recoilState(), dt = 1 / fps; let up = 0, side = 0, high = 0, jump = 0;
    const run = (time, every) => { let next = 0; for (let t = 0; t < time; t += dt) { if (every && t >= next) { recoilPush(s, id); next += every; } const [a, b] = recoilStep(s, 0, 0, dt); up -= b; side += a; high = Math.max(high, up); jump = Math.max(jump, Math.abs(b)); } };
    run(3, .11); assert.ok(high > .5 * Math.PI / 180, id + " climbs"); assert.ok(high < (kick.most + kick.up * 1.5 + 1) * Math.PI / 180, id + " climbs " + high * 57); run(2, 0); assert.ok(Math.abs(up) < .001 && Math.abs(side) < .001, `${id} at ${fps}: ${up} ${side}`);
  }
});
test("pulling down against it is not undone afterwards", () => {
  const s = recoilState(), dt = 1 / 60; let pitch = 0, pulled = 0;
  for (let i = 0; i < 90; i++) { if (i % 7 === 0) recoilPush(s, "scar"); const mine = Math.max(0, -pitch); pitch += mine; pulled += mine; pitch += recoilStep(s, 0, mine, dt)[1]; }
  assert.ok(pulled > .03); const before = pitch; for (let i = 0; i < 120; i++) pitch += recoilStep(s, 0, 0, dt)[1]; assert.ok(pitch - before < .012, "dropped " + (pitch - before)); assert.ok(Math.abs(pitch) < .012);
});
test("aiming, a scope and crouching make it easier to hold", () => {
  const one = (how) => { const s = recoilState(); recoilPush(s, "ironside", how); return s.owedUp; }; assert.ok(one({ scoped: true }) < one({ aimed: true })); assert.ok(one({ aimed: true }) < one()); assert.ok(one({ low: true }) < one()); const s = recoilState(); recoilPush(s, "boinger"); assert.equal(s.owedUp, 0);
});
test("each gun with a scope has its own marks, and the eye gets there in the dark", () => {
  const flags = [...source.match(/scope: ([^\n]+)/)[1].matchAll(/"([a-z]+)"/g)].map((m) => m[1]); assert.deepEqual(flags.sort(), Object.keys(scoped).sort()); assert.equal(new Set(flags.map(drawMarks)).size, 2); assert.ok(!flags.includes("hunting"), "the Hunting Rifle aims over the shoulder"); for (const id of flags) assert.ok(!/NaN|undefined/.test(drawMarks(id)));
  assert.equal(eyeTo(0), 0); assert.equal(eyeTo(1), 1); const s = scopeState(); let n = 0; while (s.open < 1) { scopeStep(s, true, .02, -.01, false, 1 / 60); n++; } assert.ok(n < 14);
  for (let i = 0; i < 300; i++) { scopeStep(s, true, .3, -.3, i % 20 === 0, 1 / 60); assert.ok(Math.abs(s.x) <= 1 && Math.abs(s.y) <= 1); } for (let i = 0; i < 90; i++) scopeStep(s, true, 0, 0, false, 1 / 60); assert.ok(Math.abs(s.x) < .02 && Math.abs(s.y) < .02); for (let i = 0; i < 12; i++) scopeStep(s, false, 0, 0, false, 1 / 60); assert.equal(s.open, 0);
});
test("a throw swings back, lets go in front and never jumps", () => {
  for (const id in throwKinds) assert.ok(gear.includes(id)); const flat = (p) => [...p.right, ...p.left, p.turn, p.lean, p.w];
  for (const kind of ["lob", "place"]) { let last = null; for (let t = 0; t <= OVER; t += 1 / 240) { const now = flat(tossPose(t, kind)); if (last) now.forEach((v, i) => assert.ok(Math.abs(v - last[i]) < .09, `${kind} ${t.toFixed(2)} number ${i}`)); last = now; } assert.equal(tossPose(0, kind).w, 0); assert.equal(tossPose(OVER, kind).w, 0); }
  assert.ok(tossPose(.13).right[2] < -.2, "behind the head"); assert.ok(tossPose(WIND).right[1] > .4 && tossPose(WIND).right[2] > 0, "high and in front"); assert.equal(tossPose(WIND - .01).holding, true); assert.equal(tossPose(WIND).holding, false);
});
