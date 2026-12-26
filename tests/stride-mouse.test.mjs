import test from "node:test";
import assert from "node:assert/strict";
import { mouseFilter } from "../Public/stride/mouse.mjs";
import { calm, defaults } from "../Public/stride/settings.mjs";

const run = (steps, gap = 8) => { const f = mouseFilter(); let x = 0, y = 0, at = 1000; for (const [a, b = 0] of steps) { const [p, q] = f.step(a, b, at += gap); x += p; y += q; } return [x, y]; };

test("a false jump is dropped while the small moves around it stay", () => {
  assert.deepEqual(run([[3], [4], [900], [5], [4]]), [16, 0]);
  assert.deepEqual(run([[2], [-800], [3]]), [5, 0]);
  assert.deepEqual(run([[1, 1], [0, 640], [1, 2]]), [2, 3]);
});
test("jumps in the middle of a steady turn are dropped at every size and split", () => {
  // From a player's recording: 2 to 5 degrees a frame, then 95 in one.
  for (const scale of [.25, .5, 1, 1.7]) for (const leap of [[855], [430, 425]]) {
    const turn = [14, 20, 27, 34, 30].map(v => v * scale), sum = turn.reduce((p, v) => p + v, 0) * 2;
    const got = run([...turn, ...leap.map(v => v * Math.max(scale, .5)), ...turn].map(v => [v]), 4.35);
    assert.ok(Math.abs(got[0] - sum) < 1e-6, scale + " " + leap + " " + got[0] + " " + sum);
  }
});
test("unevenly timed steps do not hide a jump", () => {
  for (const leap of [[855], [400], [430, 425]]) for (let shift = 0; shift < 12; shift++) {
    const f = mouseFilter(), gaps = [1, 15, 4, 16, 2, 9]; let x = 0, want = 0, at = 1000;
    for (let i = 0; i < 40; i++) {
      at += gaps[(i + shift) % 6]; x += f.step(20, 0, at)[0]; want += 20;
      if (i === 20) for (const v of leap) x += f.step(v, 0, at += gaps[(i + shift + 1) % 6])[0];
    }
    assert.equal(x, want, leap + " " + shift);
  }
});
test("real flicks keep every step", () => {
  for (const gap of [1, 4, 7, 16]) {
    const close = (steps, want) => assert.ok(Math.hypot(...run(steps, gap).map((v, i) => v - want[i])) < 1e-6, gap + " " + run(steps, gap));
    if (gap > 1) close([[-20, 9], [-90, 30], [-220, 44], [-260, 40], [-240, 30], [-150, 12], [-40, 2]], [-1020, 167]);
    // A flick from standstill, sampled finely.
    const flick = Array.from({ length: Math.ceil(120 / gap) }, (_, i) => [Math.sin(Math.PI * (i + .5) / Math.ceil(120 / gap)) * 20 * gap]);
    close(flick, [flick.reduce((p, [v]) => p + v, 0), 0]);
  }
});
test("a slow frame in the middle of a turn loses nothing", () => {
  const f = mouseFilter(); let x = 0, at = 1000;
  for (const [v, gap] of [[40, 4], [40, 4], [40, 4], [700, 70], [40, 4], [40, 4]]) x += f.step(v, 0, at += gap)[0];
  assert.equal(x, 900);
});
test("steps from capturing the cursor do not turn the view", () => {
  const f = mouseFilter(); f.captured(1000);
  assert.deepEqual(f.step(400, 90, 1010), [0, 0]); assert.deepEqual(f.step(6, 1, 1080), [6, 1]);
});
test("only the old untouched mouse speed is calmed, and only once", () => {
  const store = () => { const m = new Map(); return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) }; };
  const a = { sensX: 28, sensY: 28, rawMouse: false }, s = store();
  assert.equal(calm(a, s), true); assert.deepEqual([a.sensX, a.sensY, a.rawMouse], [defaults.sensX, defaults.sensY, true]);
  a.sensX = a.sensY = 28; assert.equal(calm(a, s), false); assert.equal(a.sensX, 28);
  const b = { sensX: 9, sensY: 28, rawMouse: false }; assert.equal(calm(b, store()), false); assert.deepEqual(b, { sensX: 9, sensY: 28, rawMouse: false });
});
// Steps as the browser bundles them: one a frame, with every reading of the mouse inside.
const bundled = (readings, each, rate = 1) => { const f = mouseFilter(); let x = 0, y = 0, at = 1000; for (let i = 0; i < readings.length; i += each) { const parts = readings.slice(i, i + each), sum = parts.reduce(([a, b], [c, d]) => [a + c, b + d], [0, 0]); at += each * rate; const [p, q] = f.step(...sum, at, parts); x += p; y += q; } return [x, y]; };
test("a short quick flick is never lost, up or down", () => {
  for (const each of [4, 7, 16]) for (const ms of [30, 45, 60, 90]) for (const power of [6, 12, 25]) for (const way of [1, -1]) {
    const flick = Array.from({ length: ms }, (_, i) => [0, way * Math.round(Math.sin(Math.PI * (i + .5) / ms) * power)]), want = flick.reduce((s, [, b]) => s + b, 0);
    assert.equal(bundled(flick, each)[1], want, [each, ms, power, way] + "");
  }
});
test("a small false jump down inside a turn is taken out on its own", () => {
  for (const each of [4, 8, 16]) for (const leap of [45, 70, 120, 400]) {
    const turn = Array.from({ length: 160 }, () => [5, 0]); turn[85] = [5, leap]; const [x, y] = bundled(turn, each);
    assert.equal(y, 0, each + " " + leap); assert.ok(x >= 790, "the turn itself goes on: " + x);
  }
});
test("readings that do not add up are ignored", () => {
  const f = mouseFilter(); assert.deepEqual(f.step(12, 3, 1000, [[900, 0], [4, 4]]), [12, 3]);
});
