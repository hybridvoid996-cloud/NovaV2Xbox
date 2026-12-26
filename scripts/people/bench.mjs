// A bench to look at characters on: go("crew-a", ["torque"]) bakes and shows them.
// keep(id, build) saves the file; it needs a server that takes POST /skin/<id>.glb.
import { bake } from "./bake.mjs";
import { open, shoot } from "./view.mjs";
export const views = [{ yaw: -.35, w: 200, h: 316 }, { yaw: Math.PI - .4, w: 165, h: 316, span: 2 }, { w: 182, h: 316, yaw: -.25, y: 1.57, span: .56 }];
export const made = {};
export const state = { log: [], busy: false };
export function go(file, ids, list = views, clear = true) {
  state.busy = true; state.log = []; if (clear) document.body.replaceChildren();
  (async () => {
    const crew = Object.values(await import("/people/" + file + ".mjs"))[0];
    for (const id of ids) {
      await new Promise((f) => setTimeout(f, 30));
      try { const t = performance.now(), m = await bake(crew[id]), g = await open(m.file, crew[id].build); made[id] = { file: m.file, model: g, build: crew[id].build, pic: m.pic }; for (const v of list) document.body.append(shoot(g, v.w, v.h, v)); state.log.push([id, m.stats.all, m.stats.kb, Math.round(performance.now() - t), m.stats.times]); }
      catch (e) { state.log.push(id + " " + e.stack.slice(0, 500)); }
    }
    state.busy = false;
  })();
}
export async function wait(ms = 25000) { const t = performance.now(); while (state.busy && performance.now() - t < ms) await new Promise((f) => setTimeout(f, 100)); return JSON.stringify([state.busy, ...state.log]); }
// Bakes and saves everyone in a file, one after another.
export function keepAll(files, only) {
  state.busy = true; state.log = [];
  (async () => {
    for (const file of files) for (const [id, r] of Object.entries(Object.values(await import("/people/" + file + ".mjs"))[0])) {
      if (only && !only.includes(id)) continue;
      await new Promise((f) => setTimeout(f, 30));
      try { const m = await bake(r), a = await fetch("/skin/" + id + ".glb", { method: "POST", body: m.file }); if (!a.ok) throw new Error("not saved " + a.status); state.log.push([id, r.build, m.stats.all, m.stats.kb]); }
      catch (e) { state.log.push(id + " " + e.stack.slice(0, 300)); }
    }
    state.busy = false;
  })();
}
