import test from "node:test";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
const hooks = registerHooks({ resolve(name, context, next) { return name.startsWith("/vendor/") ? { shortCircuit: true, url: new URL("../Public" + name, import.meta.url).href } : next(name, context); } });
const { shove, fling, reel, mantle, gadgets, BLAST, LIFT } = await import("../Public/stride/gadgets.mjs?v=1");
const { homemade, wares } = await import("../Public/stride/forged.mjs?v=1");
const { propGeometry } = await import("../Public/stride/props.mjs"), { GLTFLoader } = await import("/vendor/three/addons/loaders/GLTFLoader.js"), { readFileSync, statSync } = await import("node:fs");
const { Runner } = await import("../Public/stride/motion.mjs");
const R = await import("../Public/stride/rules.mjs");
const T = await import("/vendor/three/three.module.min.js");
hooks.deregister();
const idle = { x: 0, z: 0, yaw: 0 }, stand = () => { const r = new Runner(); r.limit = 500; r.pos.set(0, 0, 0); return r; };
// A flat floor with one wall at z = 20.
const cast = (o, d, far) => { let t = d.y < 0 ? o.y / -d.y : Infinity; if (d.z > 0) t = Math.min(t, (20 - o.z) / d.z); return t >= 0 && t <= far ? { point: o.clone().addScaledVector(d, t) } : null; };

// Node cannot open pictures, so the painted one is swapped out before loading.
const load = async (id) => { const b = readFileSync(new URL("../Public/stride/gear/" + id + ".glb", import.meta.url)); globalThis.self ??= globalThis; globalThis.Image ??= class{set src(_){queueMicrotask(()=>{this.height=1;this.onload?.()})}}; return (await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset, b.byteOffset + b.length), "")).scene; };
test("every gun and gadget Nova made has a clean model one unit long and a sane size", async () => {
  for (const id of [...homemade, ...wares]) assert.ok(statSync(new URL("../Public/stride/gear/" + id + ".glb", import.meta.url)).size < 620000, id);
  for (const id of homemade) {
    const s = propGeometry(await load(id)), size = new T.Box3().setFromObject(s, true).getSize(new T.Vector3());
    assert.ok(Math.abs(Math.max(size.x, size.z) - 1) < .001, id);
    for (const m of s.children) { for (const n of m.geometry.attributes.position.array) assert.ok(Number.isFinite(n)); assert.ok(m.geometry.attributes.uv); }
  }
});
test("a bounce throws you away from the ball, always up, and never from afar", () => {
  const v = shove({ x: 2, y: 0, z: 0 }, { x: 0, y: .2, z: 0 }); assert.ok(v.x > 8 && v.y >= 10.5 && Math.abs(v.z) < .01);
  assert.equal(shove({ x: BLAST + 1, y: 0, z: 0 }, { x: 0, y: 0, z: 0 }), null);
  const under = shove({ x: 0, y: 0, z: 0 }, { x: 0, y: .9, z: 0 }); assert.ok(Object.values(under).every(Number.isFinite));
});
test("a thrown body flies far and lands without a hard impact, a plain fall still counts", () => {
  const r = stand(); fling(r, { x: 14, y: LIFT, z: 0 }); let top = 0; for (let i = 0; i < 600; i++) { r.step(1 / 120, idle); top = Math.max(top, r.pos.y); }
  assert.ok(top > 11 && r.pos.x > 20); assert.ok(r.grounded); assert.equal(r.impact, 0); assert.equal(r.flung, false);
  r.pos.y = 14; r.grounded = false; for (let i = 0; i < 300; i++) r.step(1 / 120, idle); assert.ok(R.fallHarm(r.impact) > 0);
});
test("the rope pulls you up to where it stuck and lets go", () => {
  const r = stand(), rope = { x: 0, y: 12, z: 20, t: 0, idle: 0, best: 99 }; let n = 0; while (reel(r, rope, 1 / 120) && n++ < 600) r.step(1 / 120, idle);
  assert.ok(n < 220, "quick: " + n); assert.ok(Math.hypot(r.pos.x, r.pos.y + .7 - 12, r.pos.z - 20) < 2.2); assert.ok(r.vy >= 7.4);
});
test("gear only spends a charge when it does something, and tells the others", () => {
  const sent = [], r = stand(), scene = new T.Scene(), g = gadgets({ scene, runner: r, practice: {}, cast, send: (m) => sent.push(m) }), eye = new T.Vector3(0, 1.4, 0), tip = eye.clone();
  assert.equal(g.fire("anchorline", eye, new T.Vector3(0, 1, 0), tip), false); assert.equal(sent.length, 0);
  assert.equal(g.fire("anchorline", eye, new T.Vector3(0, .3, 1).normalize(), tip), true); assert.ok(g.roped); g.cancel();
  assert.equal(g.fire("skyplate", eye, new T.Vector3(0, 0, 1), tip), true); assert.equal(g.plates.length, 1); assert.equal(g.fire("skyplate", eye, new T.Vector3(0, 0, 1), tip), false);
  r.grounded = true; r.vy = 0; r.pos.set(0, 0, 1.7); g.drive(1 / 120, false); assert.equal(r.vy, LIFT); assert.ok(r.flung);
  r.pos.set(0, 0, 0); r.vy = 0; r.flung = false; assert.equal(g.fire("boinger", eye, new T.Vector3(0, -1, .4).normalize(), tip), true); for (let i = 0; i < 60; i++) g.update(1 / 60, tip);
  assert.equal(g.balls, 0); assert.ok(r.flung); assert.deepEqual(sent.map((m) => m.k), ["rope", "plate", "toss", "pop"]);
  assert.equal(g.receive({ k: "plate", at: [1, "x", 2] }), false); assert.equal(g.receive({ k: "plate", at: [9, 0, 9] }), true); assert.equal(g.plates.length, 2); g.clear(); assert.equal(g.plates.length, 0);
});
test("jumping at a ledge pulls you up, walking or a high wall does not", () => {
  const go = (height) => { const r = stand(); r.pos.y = 1; r.grounded = false; r.vy = 1; const input = { ...idle, z: 1 }; let ticks = 0; while (mantle(r, input, 1 / 120, () => height) && ticks++ < 200); return [r, ticks]; };
  const [up, n] = go(2.4); assert.ok(n > 20 && n < 80); assert.equal(up.pos.y, 2.4); assert.ok(up.grounded && up.pos.z > .6);
  assert.equal(go(4)[1], 0); assert.equal(go(null)[1], 0); const r = stand(); assert.equal(mantle(r, { ...idle, z: 1 }, 1 / 120, () => 1), false);
});
test("loot holds every gun and all the movement gear, and gear never comes as a chest's main gun", () => {
  const got = new Set(); for (let i = 0; i < 1500; i++) { const l = R.chestLoot(9, i); assert.ok(!R.guns[l[0].index].gadget); for (const it of l) if (it.kind === "gun") got.add(it.index); const f = R.floorItem(9, i); if (f?.kind === "gun") got.add(f.index); }
  assert.equal(got.size, R.guns.length); for (let i = 0; i < 9; i++) assert.ok(R.guns[R.starterGear(i).index].gadget);
});
test("a bot in the storm bounces towards the circle and is not hurt by the landing", async () => {
  const { isle } = await import("../Public/stride/isle.mjs"), { herd } = await import("../Public/stride/bots.mjs");
  const world = isle(true); let bounces = 0;
  const hooks = { everyone: () => [], zone: () => ({ x: 0, z: 0, r: 8, harm: 0, left: 9, next: { x: 0, z: 0, r: 8 } }), unopened: () => false, open() {}, loose: () => [], grab() {}, blocked: () => null, smash() {}, shoot() {}, revived() {}, down() {}, out() {}, bounce() { bounces++; return true; } };
  const flock = herd(world, hooks, [], true), b = flock.add("b0", "Pip", 1, 0);
  Object.assign(b, { state: "roam", x: 0, z: -48, health: 100, shield: 0, gun: 0, hops: 2, fresh: 0, grounded: true }); b.y = world.heightAt(b.x, b.z);
  let top = 0; for (let i = 0; i < 160; i++) { flock.update(1 / 20); top = Math.max(top, b.y - world.heightAt(b.x, b.z)); }
  assert.ok(bounces >= 1 && b.hops < 2 && top > 2, JSON.stringify([bounces, b.hops, top])); assert.equal(b.health, 100); assert.ok(b.z > -30);
  const at = { x: b.x, y: b.y, z: b.z - 1 }; flock.shove(at); flock.update(1 / 20); assert.ok(b.vy > 5);
});
test("rare healing fills what it says and a Second Sun is never drunk", async () => {
  const R = await import("../Public/stride/rules.mjs"), of = (id) => R.supplies.find((s) => s.id === id);
  assert.deepEqual(R.use(of("melon"), 70, 10), { health: 100, shield: 40 }); assert.deepEqual(R.use(of("melon"), 20, 0), { health: 80, shield: 0 }); assert.equal(R.use(of("melon"), 100, 100), null);
  assert.deepEqual(R.use(of("thermos"), 1, 0), { health: 100, shield: 100 }); assert.deepEqual(R.use(of("pepper"), 100, 30), { health: 100, shield: 30 }); assert.equal(R.use(of("sunheart"), 1, 0), null);
  assert.equal(R.supplies[R.SECOND_SUN].id, "sunheart");
});
test("mythics only come out of Star Chests, and every match has a few", async () => {
  const R = await import("../Public/stride/rules.mjs"), { isle } = await import("../Public/stride/isle.mjs"), chests = isle().chests, myth = (it) => it && (it.kind === "gun" && R.guns[it.index].myth || it.kind === "supply" && it.index === R.SECOND_SUN), seen = new Set(), counts = [];
  for (let m = 1; m <= 60; m++) {
    let n = 0;
    for (const c of chests.filter((c) => R.chestThere(m * 7919, c))) { const loot = R.chestLoot(m * 7919, c.i), star = R.starChest(m * 7919, c.i); n += star; for (const it of loot) { if (it.kind === "gun") { assert.ok(R.guns[it.index]); seen.add(it.index); } if (myth(it)) assert.ok(star); if (it.kind === "supply") assert.ok(R.supplies[it.index]); } }
    for (let i = 0; i < 300; i++) assert.ok(!myth(R.floorItem(m, i))); counts.push(n);
  }
  counts.sort((a, b) => a - b); console.log("chests", chests.length, "stars", counts[0], counts[30], counts[59]); assert.ok(counts[3] >= 1 && counts[59] <= 20); for (const i of [16, 17, 18, 19, 20, 21]) assert.ok(seen.has(i), "gun " + i);
});

test("shells and eggs go off where they land, on whoever they meet, and flasks only heal", async () => {
  const { flights, punch } = await import("../Public/stride/gadgets.mjs?v=1");
  for (const id of ["thunderegg", "splashflask", "cloudburst", "skyhammer"]) {
    const sent = [], went = [], r = stand(), g = gadgets({ scene: new T.Scene(), runner: r, practice: {}, cast, send: (m) => sent.push(m), popped: (at, what, mine) => went.push([at.z, what, mine]) }), eye = new T.Vector3(0, 1.4, 0);
    assert.equal(g.fire(id, eye, new T.Vector3(0, 0, 1), eye.clone()), true); for (let i = 0; i < 240; i++) g.update(1 / 60, eye);
    assert.equal(went.length, 1, id); assert.ok(went[0][0] > 12 && went[0][0] <= 20.1, id + " " + went[0][0]); assert.deepEqual(went[0].slice(1), [id, true]); assert.deepEqual(sent.map((m) => [m.k, m.id]), [["toss", id], ["pop", id]]); assert.equal(r.flung, false);
    assert.equal(g.receive({ k: "pop", id, at: [0, 1, 5] }), true); assert.deepEqual(went[1].slice(1), [id, false], "someone else's blast is theirs to count");
    const { boom } = flights[id]; if (boom) { assert.equal(punch(boom, 0), boom.harm); assert.ok(punch(boom, 1) > punch(boom, 3)); assert.equal(punch(boom, boom.reach), 0); assert.ok(boom.harm < 200, "never a full bar at once"); }
  }
  const went = [], g = gadgets({ scene: new T.Scene(), runner: stand(), practice: {}, cast, touch: (a, b) => b.z >= 8 ? new T.Vector3(0, 1.4, 8) : null, popped: (at) => went.push(at.z) }); g.fire("skyhammer", new T.Vector3(0, 1.4, 0), new T.Vector3(0, 0, 1)); for (let i = 0; i < 60; i++) g.update(1 / 60, new T.Vector3()); assert.deepEqual(went, [8]);
});
test("the lamp warms twenty seconds and the horn throws you forward, softly", () => {
  const warmed = [], r = stand(), g = gadgets({ scene: new T.Scene(), runner: r, practice: {}, cast, warmed: (at, reach, fill) => warmed.push(fill) }), eye = new T.Vector3(0, 1.4, 0), ahead = new T.Vector3(0, 0, 1);
  assert.equal(g.fire("emberlamp", eye, ahead, eye), true); assert.equal(g.fire("emberlamp", eye, ahead, eye), false, "not two in one spot"); for (let i = 0; i < 1300; i++) g.update(1 / 60, eye);
  assert.ok(warmed.length >= 38 && warmed.length <= 41, String(warmed.length)); assert.equal(g.lamps.length, 0);
  assert.equal(g.fire("galehorn", eye, ahead, eye), true); let top = 0; for (let i = 0; i < 400; i++) { r.step(1 / 120, idle); top = Math.max(top, r.pos.y); } assert.ok(r.pos.z > 8 && top > .9 && top < 5, r.pos.z + " " + top); assert.equal(r.impact, 0);
});
test("new healing fills what it says", () => {
  const of = (id) => R.supplies.find((s) => s.id === id); assert.deepEqual(R.use(of("fizz"), 40, 90), { health: 40, shield: 100 }); assert.equal(R.use(of("fizz"), 40, 100), null); assert.deepEqual(R.use(of("honey"), 80, 5), { health: 100, shield: 25 });
});
