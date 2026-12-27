import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { registerHooks } from "node:module";
import test from "node:test";
const root = new URL("../Public/stride/", import.meta.url), hooks = registerHooks({ resolve(name, context, next) {
  if (name.startsWith("/vendor/")) return { shortCircuit: true, url: new URL("../Public" + name, import.meta.url).href };
  return next(name.replace(/\?v=.*$/, ""), context);
} });
const T = await import("/vendor/three/three.module.min.js"), M = await import("../Public/stride/mend.mjs"), R = await import("../Public/stride/rules.mjs"), { vitals } = await import("../Public/stride/vitals.mjs");
hooks.deregister();
const files = readdirSync(root).filter((f) => f.endsWith(".mjs")).map((f) => [f, readFileSync(new URL(f, root), "utf8")]);
test("every sound the game asks for exists", () => {
  const all = files.map(([, t]) => t).join("\n"), stars = files.find(([f]) => f === "stars.mjs")[1];
  for (const [file, text] of files) for (const [, name] of text.matchAll(/practice\.(\w+)\(/g)) assert.ok(new RegExp("\\b" + name + "\\s*[(:,]").test(stars) || new RegExp("practice\\." + name + "\\s*(\\?\\?)?=[^=]").test(all), file + " calls practice." + name);
});
const active = R.supplies.filter((s) => !s.passive && !s.revive), flat = (p) => [p.up, p.tilt, p.yaw, p.roll, p.lean, p.turn, p.drop, p.cap, p.level, p.flip, ...p.head, ...p.lip, ...p.chest, ...p.right.at, ...(p.left?.at ?? [0, 0, 0])];
test("every healing item has its own animation and it never jumps", () => {
  const seen = new Set();
  for (const s of active) {
    let last = null; const steps = Math.round(s.seconds * 60);
    for (let i = 0; i <= steps; i++) { const now = flat(M.mendPose(s.id, i / steps, i / 60)); assert.ok(now.every(Number.isFinite), s.id); if (last) now.forEach((v, j) => assert.ok(Math.abs(v - last[j]) < (j === 9 ? .8 : .5), s.id + " jumps at " + i / steps + " in " + j + " by " + (v - last[j]))); last = now; }
    seen.add(flat(M.mendPose(s.id, .5, 0)).map((v) => v.toFixed(2)).join());
  }
  assert.equal(seen.size, active.length);
});
test("bottles are full at the start and empty at the end, and food gets eaten", () => {
  for (const id of ["cell", "fizz", "tank", "thermos"]) { let last = 1; assert.equal(M.mendPose(id, .01).level, 1); for (let k = 0; k <= 1; k += .01) { const { level } = M.mendPose(id, k); assert.ok(level <= last + 1e-9); last = level; } assert.equal(last, 0); assert.ok(M.mendPose(id, .5).up > .9); assert.ok(M.mendPose(id, 1).up < .01); }
  for (const id of ["pepper", "honey", "melon"]) { assert.ok(M.mendPose(id, .02).bites.every((b) => b[3] < .001)); assert.ok(M.mendPose(id, .8).bites.slice(0, 2).every((b) => b[3] > .1)); assert.ok(M.mendPose(id, .98).gone); }
  assert.ok(M.mendPose("bandage", .9).wrap.far > .97); assert.ok(M.mendPose("kit", .5).flip > 1.5); assert.equal(M.mendPose("kit", 1).flip, 0);
});
test("the glow fits what you heal and cleans up after itself", () => {
  assert.deepEqual(active.map(M.kindOf), ["health", "health", "shield", "shield", "health", "shield", "both", "both", "both"]);
  const scene = new T.Scene(), glow = M.mendFx(scene), me = { x: 1, y: 2, z: 3, yaw: 0 }, parts = scene.children.length;
  for (let i = 0; i < 200; i++) { glow.during(me, "both", i / 200, 1 / 60); glow.update(1 / 60); } assert.ok(glow.count > 4 && glow.count <= 120); for (let i = 0; i < 9; i++) glow.burst(me, "both", true); assert.ok(glow.count <= 120);
  for (let i = 0; i < 180; i++) glow.update(1 / 60); assert.equal(glow.count, 0); assert.equal(scene.children.length, parts); assert.ok(scene.children.every((o) => !o.visible));
});
test("the bars show the right numbers, where healing will end and what you gained", (t) => {
  const node = () => { const kids = [], set = new Set(), style = {}; return { children: kids, style: { setProperty: (k, v) => { style[k] = v; }, all: style }, classList: { add: (c) => set.add(c), remove: (c) => set.delete(c), toggle: (c, on) => { on ? set.add(c) : set.delete(c); }, has: (c) => set.has(c) }, setAttribute() {}, append: (e) => kids.push(e), remove() {}, textContent: "", get lastChild() { return kids.at(-1); }, querySelectorAll: () => [], offsetWidth: 0 }; };
  t.mock.timers.enable({ apis: ["setTimeout"] }); let now = 0; const queue = []; globalThis.document = { createElement: node }; globalThis.requestAnimationFrame = (f) => { queue.push(f); return f; }; globalThis.cancelAnimationFrame = (f) => { const i = queue.indexOf(f); if (i >= 0) queue.splice(i, 1); }; t.after(() => { delete globalThis.document; delete globalThis.requestAnimationFrame; delete globalThis.cancelAnimationFrame; });
  const box = node(), rows = [node(), node()]; for (const r of rows) { r.append(node()); box.append(r); } const text = rows.map((r) => r.lastChild), bars = vitals(box), run = () => { now = performance.now(); for (let i = 0; i < 60; i++) for (const f of queue.splice(0)) f(now += 16); };
  bars.show(0, 100); assert.deepEqual(text.map((n) => n.textContent), ["0", "100"]); bars.soon(50, 100); assert.ok(rows[0].classList.has("soon") && !rows[1].classList.has("soon")); assert.equal(rows[0].style.all["--soon"], "50%");
  bars.show(50, 100); bars.soon(); run(); assert.equal(text[0].textContent, "50"); assert.equal(rows[0].style.all["--fill"], "50%"); assert.ok(rows[0].classList.has("gain") && !rows[0].classList.has("soon")); assert.equal(rows[0].lastChild.textContent, "+50");
  bars.show(50, 99.4); assert.equal(text[1].textContent, "100"); bars.show(0, 41); run(); assert.deepEqual(text.map((n) => n.textContent), ["0", "41"]);
});
