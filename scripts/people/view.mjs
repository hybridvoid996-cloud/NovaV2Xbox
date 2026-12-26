// Looks at finished characters the way the locker lights them.
import { T } from "../forge/shapes.mjs";
import { GLTFLoader } from "/vendor/three/addons/loaders/GLTFLoader.js";
import { clone } from "/vendor/three/addons/utils/SkeletonUtils.js";
import { prepareSkin } from "/stride/outfits.mjs?v=82";
import { crew } from "/stride/roster.mjs";
const loader = new GLTFLoader(); let base;
export async function open(file, build) {
  base ||= prepareSkin((await loader.loadAsync("/stride/ramirez.glb")).scene, "ramirez");
  return crew(clone(base), (await loader.parseAsync(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength), "")).scene, build);
}
const r = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); r.setPixelRatio(1); r.toneMapping = T.ACESFilmicToneMapping;
export function shoot(model, w, h, { yaw = 0, y = .92, span = 1.95, pitch = .06, back = "#4a5a6e", over = 2 } = {}) {
  const s = new T.Scene(), eye = new T.PerspectiveCamera(24, w / h, .05, 50), d = span / 2 / Math.tan(12 * Math.PI / 180);
  if (back) s.background = new T.Color(back);
  s.add(model, new T.HemisphereLight(0xe6f4ff, 0xedc2ee, 1.6)); for (const [c, i, x, yy, z] of [[0xfff8dd, 2.25, -3, 5, 5], [0xb1faff, 3, 3, 3, -4], [0x98bcff, .85, 4, 1, 2]]) { const l = new T.DirectionalLight(c, i); l.position.set(x, yy, z); s.add(l); }
  eye.position.set(Math.sin(yaw) * d * Math.cos(pitch), y + Math.sin(pitch) * d, Math.cos(yaw) * d * Math.cos(pitch)); eye.lookAt(0, y, 0);
  r.setSize(w * over, h * over, false); r.render(s, eye); const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d"); g.imageSmoothingQuality = "high"; g.drawImage(r.domElement, 0, 0, w, h); s.remove(model); return c;
}
