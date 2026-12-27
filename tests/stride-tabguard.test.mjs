import test from "node:test";
import assert from "node:assert/strict";
import { tabGuard, taken } from "../Public/stride/tabguard.mjs";
function page({ lock = true, saved = null, framed = false } = {}) {
  const log = [], on = {}, store = { "royale.window": saved };
  const hear = (host) => Object.assign(host, { addEventListener: (k, f) => (on[k] ??= new Set()).add(f), removeEventListener: (k, f) => on[k]?.delete(f) });
  const fire = (k, e = {}) => { const event = { stopped: false, preventDefault() { this.stopped = true; }, ...e }; [...(on[k] || [])].forEach((f) => f(event)); return event; };
  const fill = (el, word) => { log.push(word); document.fullscreenElement = el; fire("fullscreenchange"); };
  const document = hear({ fullscreenElement: null, documentElement: { requestFullscreen: async () => fill({}, "full") }, exitFullscreen: async () => fill(null, "window") });
  const keyboard = lock ? { async lock(keys) { log.push("keys"); this.keys = keys; }, unlock() { log.push("free"); } } : undefined;
  const win = hear({ document, navigator: { keyboard: framed ? undefined : keyboard }, localStorage: { getItem: (k) => store[k], setItem: (k, v) => { store[k] = v; } } });
  win.top = framed ? { document: { fullscreenElement: null }, navigator: { keyboard } } : win;
  return { win, log, fire, store, keyboard };
}
test("taking the mouse goes fullscreen and takes Ctrl + W until fullscreen ends", async () => {
  for (const framed of [false, true]) {
    const p = page({ framed }), g = tabGuard({ win: p.win });
    await g.captured(); assert.equal(p.log[0], "full"); assert.ok(p.log.includes("keys"));
    for (const k of ["ControlLeft", "KeyW", "KeyT", "KeyN", "Escape"]) assert.ok(p.keyboard.keys.includes(k), k);
    await p.win.document.exitFullscreen(); assert.equal(p.log.at(-1), "free");
  }
  assert.ok(!taken.some((k) => /Alt|Meta|Tab/.test(k)), "switching windows still works");
});
test("it stays in a window when you chose that, when Ctrl is not crouch or when it would not help", async () => {
  for (const [options, crouch] of [[{ saved: "window" }, "ControlLeft"], [{}, "KeyC"], [{ lock: false }, "ControlLeft"]]) { const p = page(options), g = tabGuard({ win: p.win, crouch: () => crouch }); await g.captured(); assert.deepEqual(p.log, []); }
  const p = page(), g = tabGuard({ win: p.win });
  await g.choose(false); assert.equal(p.store["royale.window"], "window"); assert.equal(g.wanted, false);
  await g.choose(true); assert.equal(g.wanted, true); assert.equal(p.log[0], "full");
});
test("closing with Ctrl down asks first, any other way out does not", () => {
  const p = page(); let playing = true; const g = tabGuard({ win: p.win, playing: () => playing });
  assert.equal(p.fire("beforeunload").stopped, false);
  p.fire("keydown", { code: "ControlLeft", ctrlKey: true }); assert.equal(p.fire("beforeunload").stopped, true);
  p.fire("keyup", { code: "KeyW", ctrlKey: true }); assert.equal(g.armed, true);
  p.fire("keyup", { code: "ControlLeft", ctrlKey: false }); assert.equal(p.fire("beforeunload").stopped, false);
  p.fire("keydown", { code: "ControlLeft", ctrlKey: true }); p.fire("blur"); assert.equal(g.armed, false);
  playing = false; p.fire("keydown", { code: "ControlLeft", ctrlKey: true }); assert.equal(g.armed, false);
});
