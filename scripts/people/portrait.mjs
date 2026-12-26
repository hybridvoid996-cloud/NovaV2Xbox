// Shop pictures: head and chest, standing still, on nothing.
import * as T from "/vendor/three/three.module.min.js";
import { GLTFLoader } from "/vendor/three/addons/loaders/GLTFLoader.js";
import { cosmetic } from "/stride/catalog.mjs";
import { Runner, rig } from "/stride/motion.mjs";
import { crewList } from "/stride/roster.mjs?v=1";
const files = new GLTFLoader(), loader = { loadAsync: (f) => files.loadAsync("/stride/" + f.replace(/^\.\//, "")) };
const canvas = document.createElement("canvas"), gl = new T.WebGLRenderer({ canvas, alpha: true, antialias: true, preserveDrawingBuffer: true }); gl.toneMapping = T.ACESFilmicToneMapping; gl.setClearColor(0, 0);
function lights(stage) { stage.add(new T.HemisphereLight(0xeaf2ff, 0x46507a, 1.9)); for (const [c, i, x, y, z] of [[0xfff1dc, 3.0, -2, 3.2, 3.4], [0x9ec4ff, 1.5, 3, 1.6, 1.5], [0xffffff, 3.2, 2.2, 3, -3], [0xb9a4ff, 2.2, -2.6, 2, -2.6]]) { const l = new T.DirectionalLight(c, i); l.position.set(x, y, z); stage.add(l); } }
export async function stand(id, { run = false, steps = 150 } = {}) { const model = await cosmetic(loader, id), one = rig(model, new T.Group()), still = new Runner(); for (let i = 0; i < steps; i++) { still.step(1 / 120, { x: 0, z: +run, yaw: 0 }); one.apply(still, 1 / 120); } one.wand.visible = false; one.actor.position.set(0, 0, 0); one.actor.updateMatrixWorld(true); return { model, one }; }
export function draw(actor, { yaw = -.3, y = 1.0, span = 2, w = 720, h = 720 } = {}) { const stage = new T.Scene(), eye = new T.PerspectiveCamera(24, w / h, .05, 50), d = span / 2 / Math.tan(12 * Math.PI / 180); lights(stage); stage.add(actor); eye.position.set(Math.sin(yaw) * d, y + .05, Math.cos(yaw) * d); eye.lookAt(0, y, 0); eye.updateMatrixWorld(); gl.setSize(w, h, false); gl.render(stage, eye); return canvas; }
export async function picture(id) {
  const { model, one } = await stand(id); let head; model.traverse((o) => { if (o.isBone && /^head_0\d+$/.test(o.name)) head = o; });
  const top = new T.Box3().setFromObject(model, true).max.y, y = head.getWorldPosition(new T.Vector3()).y, span = Math.max(.86, Math.min(1.15, (top - y) * 1.55 + .5));
  draw(one.actor, { y: top + span * .05 - span / 2, span }); const out = Object.assign(document.createElement("canvas"), { width: 360, height: 360 }), g = out.getContext("2d"); g.imageSmoothingQuality = "high"; g.drawImage(canvas, 0, 0, 360, 360); return out;
}
export const state = { busy: false, log: [] };
export function all(ids = Object.keys(crewList), save = true) { state.busy = true; state.log = []; (async () => { for (const id of ids) { try { const c = await picture(id); c.style.cssText = "width:178px;height:178px;background:linear-gradient(#5a6cff,#231a66);margin:1px"; document.body.append(c); if (save) { const b = await new Promise((f) => c.toBlob(f, "image/webp", .92)), a = await fetch("/skin/" + id + ".webp", { method: "POST", body: b }); if (!a.ok) throw new Error("not saved"); } } catch (e) { state.log.push(id + " " + e.stack.slice(0, 300)); } } state.busy = false; })(); }
