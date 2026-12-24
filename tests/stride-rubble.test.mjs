import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, writeFileSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import * as T from "../Public/vendor/three/three.module.min.js";

const three = new URL("../Public/vendor/three/three.module.min.js", import.meta.url).href;
const file = join(mkdtempSync(join(tmpdir(), "rubble-")), "rubble.mjs");
writeFileSync(file, readFileSync(new URL("../Public/stride/rubble.mjs", import.meta.url), "utf8").replace("/vendor/three/three.module.min.js", three));
const pen = new Proxy({}, { get: () => () => ({ addColorStop() {} }), set: () => true });
globalThis.document = { createElement: () => ({ getContext: () => pen }) };
const { rubble, rubbleLife } = await import(pathToFileURL(file));
const V = T.Vector3;
const spots = () => Array.from({ length: 12 }, (_, i) => ({ at: new V(i % 4 - 1.5, .5 + Math.floor(i / 4), 0), right: new V(1, 0, 0), up: new V(0, 1, 0), out: new V(0, 0, 1), w: 1, h: 1 }));
const make = () => { const scene = new T.Scene(), map = new T.Texture(); return { scene, ruins: rubble(scene, { wood: map, brick: map, metal: map }) }; };

test("each material breaks into its own parts, only metal throws sparks", () => {
  for (const stuff of ["wood", "brick", "metal"]) {
    const { ruins } = make(); ruins.update(0);
    ruins.burst(stuff, spots(), { blow: { point: new V(0, 1.5, 0), dir: new V(0, 0, 1) } });
    for (const kind of ["wood", "brick", "metal"]) assert.equal(ruins.pools[kind].list.length > 0, kind === stuff);
    assert.equal(ruins.pools.spark.list.length > 0, stuff === "metal");
    assert.ok(ruins.pools.dust.list.length > 0);
  }
});
test("parts start in place, fly away from the blow, stay above ground and clear", () => {
  const { scene, ruins } = make(); ruins.update(0);
  ruins.burst("brick", spots(), { ground: 0, blow: { point: new V(0, 1.5, 0), dir: new V(0, 0, 1) } });
  ruins.update(0);
  const parts = [...ruins.pools.brick.list];
  assert.ok(parts.every(b => Math.abs(b.at.z) < .01) && ruins.pools.brick.mesh.count === parts.length);
  for (let t = 1 / 60; t < 1; t += 1 / 60) { ruins.update(t); assert.ok(parts.every(b => b.at.y > 0 && Number.isFinite(b.at.x))); }
  assert.ok(parts.reduce((s, b) => s + b.at.z, 0) / parts.length > .3);
  ruins.update(rubbleLife + .3);
  assert.equal(scene.children.length, 0);
});
test("a falling city never outgrows the pools", () => {
  const { ruins } = make(); ruins.update(0);
  for (let i = 0; i < 200; i++) for (const stuff of ["wood", "brick", "metal"]) ruins.burst(stuff, spots(), {});
  ruins.update(.02);
  for (const { list, cap, mesh } of Object.values(ruins.pools)) assert.ok(list.length <= cap && mesh.count <= cap);
});
