import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, statSync } from "node:fs";
import { registerHooks } from "node:module";
registerHooks({ resolve(id, ctx, next) {
  if (id.startsWith("/vendor/")) return { url: new URL("../Public" + id, import.meta.url).href, shortCircuit: true };
  return next(id, ctx);
} });
const base = "../Public/stride/";
const { balance, books, buyPass, claim, hasPass, levelOf, ready, reward, rewards, season, stateOf } = await import(base + "pass.mjs");
const { catalog } = await import(base + "catalog.mjs");
const all = books(catalog), career = (kills, owned = {}) => ({ matches: 1, kills, deaths: 0, owned });

test("all 100 levels give something, and each reward is real", () => {
  assert.equal(season.levels, 100);
  assert.deepEqual([...new Set(rewards.map((r) => r.level))], Array.from({ length: season.levels }, (_, i) => i + 1));
  assert.equal(new Set(rewards.map((r) => r.id)).size, rewards.length);
  for (const r of rewards) {
    const art = new URL(base + "shop/" + (r.kind === "bucks" ? "pass-bucks" : r.id) + ".webp", import.meta.url);
    assert(existsSync(art) && statSync(art).size > 5000, r.id + " has a picture");
    if (r.kind !== "bucks" && !(r.kind === "wrap" && r.level <= 30)) {
      assert.equal(catalog.get(r.id)?.type, r.kind, r.id);
      assert.equal(catalog.get(r.id).name, r.name);
      assert.equal(catalog.get(r.id).price, null, r.id + " can't be bought");
    }
  }
  const passItems = [...catalog].filter(([, i]) => i.pass).map(([id]) => id).sort();
  assert.deepEqual(passItems, rewards.filter((r) => catalog.has(r.id)).map((r) => r.id).sort());
});
test("the account rules accept every name the pass saves", () => {
  const rules = readFileSync(new URL("../firebase-voice.rules.json", import.meta.url), "utf8");
  assert(rules.includes("a-z-"));
  for (const id of [season.id, ...rewards.map((r) => r.id)]) assert.match(id, /^[a-z-]{1,32}$/);
});
test("the first 30 levels never change, so nobody loses a reward", () => {
  const first = rewards.filter((r) => r.level <= 30);
  assert.equal(first.length, 31); assert.equal(first.at(-1).id, "vaultkeeper"); assert.equal(first[0].id, "channel-zero");
  assert.equal(rewards.at(-1).id, "phoenix-regent"); assert.equal(rewards.at(-1).level, 100);
});
test("the later rewards have models, dances and paint of their own", async () => {
  const { seasonCrew, seasonGoods, seasonLooks, seasonRewards } = await import(base + "season.mjs"), { emotes } = await import(base + "emotes.mjs"), { gliderIds } = await import(base + "gliders.mjs");
  const model = (id) => assert(statSync(new URL(base + "shop/" + id + ".glb", import.meta.url)).size > 1e5, id + " has a model");
  Object.keys(seasonCrew).forEach(model); Object.values(seasonGoods).flatMap(Object.keys).forEach(model);
  for (const [, from] of Object.values(seasonLooks)) assert(seasonCrew[from], from);
  for (const id in seasonGoods.glider) assert(gliderIds.includes(id), id);
  for (const [, kind, id, name] of seasonRewards) { if (kind === "emote") assert.equal(emotes[id].name, name); if (kind !== "bucks") assert(catalog.get(id).pass && name, id); }
});
test("levels match the lobby: ten eliminations each", () => {
  assert.deepEqual([0, 9, 10, 290, 5000, undefined].map(levelOf), [1, 1, 2, 30, 501, 1]);
});
test("buying the pass costs 950 once, and only with enough V-Bucks", () => {
  assert.equal(buyPass(catalog, career(18)), undefined);
  assert.equal(buyPass(catalog, null), undefined);
  const got = buyPass(catalog, career(19));
  assert(hasPass(got.owned)); assert.equal(balance(all, got.kills, got.owned), 0);
  assert.equal(buyPass(catalog, { ...got, kills: 900 }), undefined);
});
test("rewards need the level, and the paid ones need the pass", () => {
  const paid = rewards.find((r) => !r.free && r.level === 1), free = rewards.find((r) => r.free && r.level === 1), last = rewards.at(-1);
  assert.equal(claim(career(0), [paid.id]), undefined);
  assert.deepEqual(claim(career(0), [free.id, paid.id, last.id]).owned, { [free.id]: true });
  const holder = career(0, { [season.id]: true });
  assert.equal(claim(holder, [last.id]), undefined);
  assert.equal(stateOf(last, 989, holder.owned), "locked"); assert.equal(stateOf(last, 990, holder.owned), "ready");
  assert.equal(claim(holder, ["blackout"]), undefined, "only pass rewards");
  assert.equal(claim(null, [free.id]), undefined);
});
test("V-Bucks rewards add up once, and claiming never changes anything else", () => {
  const before = career(990, { [season.id]: true, blackout: true }), after = claim(before, ready(990, before.owned).map((r) => r.id));
  assert.equal(ready(990, after.owned).length, 0);
  assert.equal(balance(all, 990, after.owned) - balance(all, 990, before.owned), 1500);
  assert.equal(claim(after, rewards.map((r) => r.id)), undefined);
  assert.equal(after.owned.blackout, true); assert.deepEqual(Object.keys(after), Object.keys(before));
  assert.equal(reward("pass-bucks-a").kind, "bucks");
});
test("pass wraps come after the regular and staff ones", async () => {
  const { finishes, standardCount, passWrap, wrapNumber } = await import(base + "wraps.mjs");
  for (const r of rewards.filter((r) => r.kind === "wrap")) { const i = wrapNumber(r.id); assert(i > standardCount); assert.equal(passWrap(i), r.id); assert.equal(finishes[i][0], r.name); }
  assert.equal(passWrap(0), undefined); assert.equal(passWrap(standardCount), undefined);
});
test("every page of the board has one spot for each of its rewards", async () => {
  const { readFileSync } = await import("node:fs"), P = await import("../Public/stride/pass.mjs"), text = readFileSync(new URL("../Public/stride/pass-view.mjs", import.meta.url), "utf8");
  const maps = [...text.matchAll(/map: '([^']+)'/g)].map((m) => [...m[1].matchAll(/"([^"]+)"/g)].map((r) => r[1].split(" ")));
  assert.equal(maps.length, P.season.levels / P.season.page);
  maps.forEach((rows, n) => {
    const all = P.rewards.filter((r) => Math.floor((r.level - 1) / P.season.page) === n), spots = new Map(); assert.ok(rows.every((r) => r.length === rows[0].length));
    rows.forEach((r, y) => r.forEach((k, x) => { const s = spots.get(k) ?? spots.set(k, { x0: x, x1: x, y0: y, y1: y, n: 0 }).get(k); s.x0 = Math.min(s.x0, x); s.x1 = Math.max(s.x1, x); s.y1 = y; s.n++; }));
    assert.deepEqual([...spots.keys()].sort().join(""), "abcdefghijk".slice(0, all.length)); for (const [k, s] of spots) assert.equal(s.n, (s.x1 - s.x0 + 1) * (s.y1 - s.y0 + 1), k + " is a rectangle");
  });
});
