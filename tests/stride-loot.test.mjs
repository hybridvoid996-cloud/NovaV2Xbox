import test from "node:test";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
// Resolve the game's browser imports against Nova's shipped Three.js files.
const hooks = registerHooks({ resolve(name, context, next) { return name.startsWith("/vendor/") ? { shortCircuit: true, url: new URL("../Public" + name, import.meta.url).href } : next(name, context); } });
const { chestShapes, tinShapes, swing, HINGE, TIN_HINGE } = await import("../Public/stride/crates.mjs");
const { arc, beside } = await import("../Public/stride/drops.mjs");
hooks.deregister();

const points = (g) => { const p = g.attributes.position, out = []; for (let i = 0; i < p.count; i++) out.push([p.getX(i), p.getY(i), p.getZ(i)]); return out; };
const high = (list, m) => Math.max(...list.map((p) => p[m])), low = (list, m) => Math.min(...list.map((p) => p[m]));
for (const [name, make, hinge] of [["chest", chestShapes, HINGE], ["ammo box", tinShapes, TIN_HINGE]]) {
  test("the " + name + " stands on the floor and its lid turns on a hinge at the back", () => {
    const s = make(), base = points(s.base); for (const part of Object.values(s)) for (const p of points(part)) assert.ok(p.every(Number.isFinite));
    assert.ok(Math.abs(Math.min(...Object.entries(s).filter(([k]) => k.startsWith("base")).map(([, g]) => low(points(g), 1)))) < .03);
    assert.ok(high(base, 1) > .2 && hinge[1] > .2 && hinge[2] < 0);
    assert.ok(high(points(s.lid), 2) > -hinge[2], "the lid reaches forward from the hinge to the front");
  });
}
test("a lid strains, flies past its stop and settles open", () => {
  const wide = 1.9; assert.ok(Math.abs(swing(0, wide)) < .02); assert.ok(Math.abs(Math.abs(swing(4, wide)) - wide) < .03);
  let most = 0; for (let t = 0; t < 4; t += .01) { const a = Math.abs(swing(t, wide)); assert.ok(Number.isFinite(a)); most = Math.max(most, a); } assert.ok(most > wide && most < wide * 1.35);
});
test("loot flies out in an arc and lands where it belongs", () => {
  assert.equal(arc(0).along, 0); assert.ok(Math.abs(arc(0).hop) < 1e-9); assert.equal(arc(1).along, 1); assert.ok(Math.abs(arc(1).hop) < 1e-9);
  for (let k = 0, last = 0; k <= 1; k += .02) { const { along, hop } = arc(k); assert.ok(along >= last - 1e-9 && hop > -1e-9); last = along; }
});
test("the pickup card stays on the screen and clear of the feed", () => {
  for (const [w, h] of [[1920, 1080], [1095, 949], [390, 844]]) for (const px of [-900, 0, w / 2, w, w * 3]) for (const py of [-500, h / 2, h * 2]) for (const behind of [false, true]) {
    const [left, top] = beside(px, py, w, h, 250, behind); assert.ok(left >= (w > 760 ? Math.floor(w * .3) : 12) && left + 250 <= w - 11); assert.ok(top >= Math.floor(h * .2) && top <= Math.ceil(h * .64));
  }
});
