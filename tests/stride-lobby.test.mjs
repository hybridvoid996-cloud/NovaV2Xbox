import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, statSync } from "node:fs";
const at = (p) => new URL("../Public/stride/" + p, import.meta.url), text = (p) => readFileSync(at(p), "utf8");

test("the first models stay small enough to load quickly", () => {
  assert.ok(statSync(at("ramirez.glb")).size < 7e6);
  assert.ok(statSync(at("starter.glb")).size < 1e6);
});
test("the loading screen keeps the parts the game fills in", () => {
  const page = text("index.html"), boot = page.slice(page.indexOf('<div id="boot"'), page.indexOf("<script>", page.indexOf('<div id="boot"')));
  for (const id of ["bootPlace", "pct", "loadBar", "bootTip"]) assert.match(boot, new RegExp(`id="${id}"`));
  assert.match(boot, /<span>/);
});
test("lobby news and buttons point at things that exist", async () => {
  const { news, dayOf } = await import(at("home.mjs")), page = text("index.html");
  for (const item of news) { assert.ok(page.includes(`id="${item.open}"`), item.open); assert.ok(existsSync(at(item.art.match(/url\((.+?)\)/)[1]))); }
  for (const [, file] of text("lobby.css").matchAll(/url\((.+?)\)/g)) assert.ok(existsSync(at(file)), file);
  assert.equal(dayOf(Date.UTC(2026, 11, 24, 23)), "2026-12-24");
});
