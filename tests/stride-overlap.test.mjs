import test from "node:test";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
// Resolve the game's browser imports against Nova's shipped Three.js files.
const hooks = registerHooks({ resolve(name, context, next) { return name.startsWith("/vendor/") ? { shortCircuit: true, url: new URL("../Public" + name, import.meta.url).href } : next(name, context); } });
const { trimmings, layer, LAYER } = await import("../Public/stride/isle-art.mjs");
const { isle, places } = await import("../Public/stride/isle.mjs");
hooks.deregister();

// Finds visible faces of different colours lying in the same plane, which would
// flicker. gap: how close counts as the same plane, after layers are applied.
function clashes(world, places, gap = .0006) {
  const B = [], add = (x0, y0, z0, x1, y1, z1, color, skin, src, g = layer(color, skin && String(skin).replace(/^t/, ''), src === 'far' ? 1 : src === 'near' ? 2 : 0) * LAYER) => B.push({ a: [x0 - g, y0 - g, z0 - g], b: [x1 + g, y1 + g, z1 + g], look: color + "/" + (skin || 0), src });
  for (const s of world.solids) if (!s.hidden && !(s.slope >= 0)) add(s.x0, s.y0, s.z0, s.x1, s.y1, s.z1, s.color, s.skin, "solid:" + (s.tag || ""));
  const t = trimmings(world);
  for (const [name, list] of [["far", t.far], ["near", t.near]]) for (const [x, y, z, w, h, d, color, skin, yaw, pitch, roll] of list) {
    if (pitch || roll || !w || !h || !d) continue; const q = Math.round(yaw / (Math.PI / 2)); if (Math.abs(yaw - q * Math.PI / 2) > .001) continue;
    const [W, D] = q % 2 ? [d, w] : [w, d]; add(x - W / 2, y - h / 2, z - D / 2, x + W / 2, y + h / 2, z + D / 2, color, "t" + (skin || 0), name);
  }
  const grid = new Map(), C = 8, key = (i, j) => i * 4096 + j;
  B.forEach((b, n) => { for (let i = Math.floor((b.a[0] + 700) / C); i <= Math.floor((b.b[0] + 700) / C); i++) for (let j = Math.floor((b.a[2] + 700) / C); j <= Math.floor((b.b[2] + 700) / C); j++) { const k = key(i, j); if (!grid.has(k)) grid.set(k, []); grid.get(k).push(n); } });
  const covered = (p, cell, i, j) => cell.some((n) => n !== i && n !== j && B[n].a.every((v, m) => v - .001 < p[m] && p[m] < B[n].b[m] + .001));
  const seen = new Set(), out = [];
  for (const [, cell] of grid) for (let i = 0; i < cell.length; i++) for (let j = i + 1; j < cell.length; j++) {
    const p = B[cell[i]], q = B[cell[j]]; if (p.look === q.look) continue;
    for (let m = 0; m < 3; m++) for (const side of ["a", "b"]) {
      if (Math.abs(p[side][m] - q[side][m]) > gap) continue; const [u, v] = [0, 1, 2].filter((x) => x !== m);
      const u0 = Math.max(p.a[u], q.a[u]), u1 = Math.min(p.b[u], q.b[u]), v0 = Math.max(p.a[v], q.a[v]), v1 = Math.min(p.b[v], q.b[v]); if (u1 - u0 < .04 || v1 - v0 < .04) continue;
      const id = cell[i] + "|" + cell[j] + m + side; if (seen.has(id)) continue; seen.add(id);
      const at = [0, 0, 0]; at[m] = (side === "a" ? Math.min(p.a[m], q.a[m]) - .03 : Math.max(p.b[m], q.b[m]) + .03); at[u] = (u0 + u1) / 2; at[v] = (v0 + v1) / 2;
      if (covered(at, cell, cell[i], cell[j]) || at[1] < world.heightAt(at[0], at[2])) continue;
      out.push({ kind: "xyz"[m] + (side === "a" ? "-" : "+"), one: p.src, two: q.src, looks: p.look + " " + q.look, area: (u1 - u0) * (v1 - v0), at });
    }
  }
  // Flat tops lying in the ground or in the water.
  for (const b of B) { const y = b.b[1], w = b.b[0] - b.a[0], d = b.b[2] - b.a[2]; let n = 0; for (const f of [.15, .5, .85]) for (const g of [.15, .5, .85]) if (Math.abs(world.heightAt(b.a[0] + w * f, b.a[2] + d * g) - y) < .03) n++;
    if (n > 1) out.push({ kind: "ground", one: b.src, two: "ground", looks: b.look, area: w * d, at: [(b.a[0] + b.b[0]) / 2, y, (b.a[2] + b.b[2]) / 2] });
    if (Math.abs(y - 1) < .04 && world.heightAt((b.a[0] + b.b[0]) / 2, (b.a[2] + b.b[2]) / 2) < 1) out.push({ kind: "water", one: b.src, two: "water", looks: b.look, area: w * d, at: [(b.a[0] + b.b[0]) / 2, y, (b.a[2] + b.b[2]) / 2] }); }
  const sum = new Map(); for (const c of out) { const k = [c.kind, c.one, c.two, c.looks].join(" "), s = sum.get(k) || { n: 0, area: 0, at: c.at.map((v) => +v.toFixed(2)), near: places.slice().sort((p, q) => Math.hypot(p.x - c.at[0], p.z - c.at[2]) - Math.hypot(q.x - c.at[0], q.z - c.at[2]))[0].name }; s.n++; s.area += c.area; sum.set(k, s); }
  return { boxes: B.length, total: out.length, list: [...sum].sort((a, b) => b[1].area - a[1].area).map(([k, s]) => `${s.n}x ${s.area.toFixed(1)}m2 ${k} @${s.at} ${s.near}`) };
}

test("no two colours on Stormwake fight over the same surface", () => {
  const r = clashes(isle(), places);
  assert.ok(r.boxes > 30000, "checked " + r.boxes);
  assert.equal(r.total, 0, r.list.slice(0, 10).join("\n"));
});

test("no bush, vent or air conditioner sits on top of a chest or an ammo box", () => {
  const world = isle(), t = trimmings(world), loot = [...world.chests.map((c) => ({ ...c, r: .45, h: .7 })), ...world.ammo.map((c) => ({ ...c, r: .38, h: .5 }))], bad = [];
  for (const [x, y, z, w, h, d, color, , yaw = 0] of [...t.far, ...t.near]) {
    const q = Math.abs(Math.sin(yaw)), c = Math.abs(Math.cos(yaw)), W = w * c + d * q, D = w * q + d * c;
    for (const a of loot) if (y - h / 2 < a.y + a.h && y + h / 2 > a.y + .06 && Math.min(x + W / 2, a.x + a.r) - Math.max(x - W / 2, a.x - a.r) > .12 && Math.min(z + D / 2, a.z + a.r) - Math.max(z - D / 2, a.z - a.r) > .12) bad.push([color, a.x, a.y, a.z].join(" "));
  }
  for (const [x, y, z, size] of t.shrubs) for (const a of loot) if (Math.abs(a.y - y) < 1.2 && Math.hypot(a.x - x, a.z - z) < .5 + size * .5) bad.push(["bush", a.x, a.y, a.z].join(" "));
  assert.ok(t.shrubs.length > 300); assert.deepEqual(bad, []);
});
