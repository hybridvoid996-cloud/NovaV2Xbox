// Draws the pictures of battle pass items the way the game builds them: outfits from
// the waist up, dancers head to toe, guns in their wrap and everything else alone.
import * as T from "/vendor/three/three.module.min.js";
import { GLTFLoader } from "/vendor/three/addons/loaders/GLTFLoader.js";
import { cosmetic, catalog } from "/stride/catalog.mjs";
import { Runner, rig } from "/stride/motion.mjs";
import { emotes } from "/stride/emotes.mjs?v=2";
import { paint, wrapNumber } from "/stride/wraps.mjs?v=148";
import { propGeometry } from "/stride/props.mjs";
import * as gliders from "/stride/gliders.mjs?v=148";
const files = new GLTFLoader(), loader = { loadAsync: (f) => files.loadAsync("/stride/" + f.replace(/^\.\//, "")) };
const gl = new T.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true }); gl.setPixelRatio(1); gl.toneMapping = T.ACESFilmicToneMapping; gl.setClearColor(0, 0);
const wait = (ms) => new Promise((f) => setTimeout(f, ms));
export const state = { busy: false, log: [] };
function frame(model, { yaw = 0, pitch = 0, roll = 0, size = 360, margin = 1.06, box } = {}) {
  const stage = new T.Scene(), turn = new T.Group(); turn.add(model); turn.rotation.set(pitch, yaw, roll, "ZXY"); stage.add(turn, new T.HemisphereLight(0xeaf2ff, 0x46507a, 1.9));
  for (const [c, i, x, y, z] of [[0xfff1dc, 3, -2, 3.2, 3.4], [0x9ec4ff, 1.5, 3, 1.6, 1.5], [0xffffff, 3, 2.2, 3, -3], [0xb9a4ff, 2, -2.6, 2, -2.6]]) { const l = new T.DirectionalLight(c, i); l.position.set(x, y, z); stage.add(l); }
  stage.updateMatrixWorld(true); box ??= new T.Box3().setFromObject(turn, true);
  const c = box.getCenter(new T.Vector3()), s = box.getSize(new T.Vector3()), k = Math.max(s.x, s.y) * margin / 2, eye = new T.OrthographicCamera(-k, k, k, -k, .1, 60); eye.position.set(c.x, c.y, c.z + 20);
  gl.setSize(size * 2, size * 2); gl.render(stage, eye); turn.remove(model);
  const out = Object.assign(document.createElement("canvas"), { width: size, height: size }), g = out.getContext("2d"); g.imageSmoothingQuality = "high"; g.drawImage(gl.domElement, 0, 0, size, size); return out;
}
export async function person(id, { emote, t = 0, run = false } = {}) {
  const model = await cosmetic(loader, id), one = rig(model, new T.Group()), still = new Runner();
  if (emote) still.emote = { ...emotes[emote], t };
  for (let i = 0; i < 150; i++) { still.step(1 / 120, { x: 0, z: +run, yaw: 0 }); one.apply(still, 1 / 120); }
  one.wand.visible = false; one.actor.position.set(0, 0, 0); one.actor.updateMatrixWorld(true); return { model, one };
}
// Who dances, and the moment (in beats) that shows the dance best.
const scenes = { "button-masher": ["high-score", 5.2, .5], "insert-coin": ["high-score-glitch", 10.3, .3], "sleepwalker": ["bellamy-boo", 2.6, .9], "room-service": ["bellamy-boo", 2.5, .4], "juggling-act": ["punchline", 3.1, .3], "high-wire": ["punchline", 11.2, .5], "noodle-pull": ["udonis", 9, .3], "chefs-kiss": ["udonis", 1.98, .45], "zero-g": ["major-moo", 10, .5], "milk-shake": ["major-moo", 2.4, .3], "war-drums": ["stormgard", 6.7, .3], "lightning-rod": ["stormgard", 3.6, .4], "fire-dance": ["phoenix-regent", 2.3, .4], "rise-again": ["phoenix-regent", 8.5, .25] };
export const cast = scenes;
export async function picture(id) {
  const type = catalog.get(id).type;
  if (type === "skin") {
    const { model, one } = await person(id); let head; model.traverse((o) => { if (o.isBone && /^head_0\d+$/.test(o.name)) head = o; });
    one.actor.rotation.y = .3; one.actor.updateMatrixWorld(true); const top = new T.Box3().setFromObject(model, true).max.y, h = Math.max(1.02, top - .84), x = head.getWorldPosition(new T.Vector3()).x;
    return frame(one.actor, { margin: 1, box: new T.Box3(new T.Vector3(x - h / 2, top + .02 - h, -1), new T.Vector3(x + h / 2, top + .02, 1)) });
  }
  if (type === "emote") { const [who, beat, yaw] = scenes[id], { one } = await person(who, { emote: id, t: beat * 60 / emotes[id].bpm }); one.actor.rotation.y = 0; return frame(one.actor, { yaw, pitch: .06, margin: 1.04 }); }
  if (type === "wrap") { const gun = propGeometry((await loader.loadAsync("./gear/scar.glb")).scene).clone(); paint(gun, wrapNumber(id)); return frame(gun, { yaw: 1.35, roll: .42, margin: 1.04 }); }
  if (type === "glider") { const g = await gliders.glider(loader, id); g.pose(.35, 1, 0); g.root.position.set(0, 0, 0); return frame(g.root, { yaw: .42, pitch: { "grand-chandelier": .16, "pixel-dragon": .6, "storm-griffin": .75, sunbird: .8 }[id] ?? .3, margin: 1.04 }); }
  const model = await cosmetic(loader, id);
  return type === "tool" ? frame(model, { yaw: -1.35 + .35, roll: -.62, margin: 1.03 }) : frame(model, { yaw: Math.PI + .38, pitch: .08, margin: 1.06 });
}
export function all(ids, save = true, clear = true, size = 170) {
  state.busy = true; state.log = []; if (clear) document.body.replaceChildren();
  (async () => {
    for (const id of ids) {
      await wait(20);
      try { const c = await picture(id); c.title = id; c.style.cssText = `width:${size}px;height:${size}px;background:linear-gradient(#5a8cff,#231a66);margin:1px`; document.body.append(c); if (save) { const b = await new Promise((f) => c.toBlob(f, "image/webp", .92)), a = await fetch("/skin/" + id + ".webp", { method: "POST", body: b }); if (!a.ok) throw new Error("not saved"); if (b.size < 5200) state.log.push(id + " small " + b.size); } } catch (e) { state.log.push(id + " " + e.stack.slice(0, 400)); }
    }
    state.busy = false;
  })();
}
