// Shows a baked model the way the game lights it, and draws the item pictures.
import { T } from "./shapes.mjs";
import { GLTFLoader } from "/vendor/three/addons/loaders/GLTFLoader.js";
import { propGeometry } from "/stride/props.mjs";
const r = new T.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true }); r.setPixelRatio(1);
export async function open(file, gun = true) {
  const scene = (await new GLTFLoader().parseAsync(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength), "")).scene, g = gun ? propGeometry(scene) : scene;
  for (const m of g.children) { if (!gun) { m.material.emissiveMap = m.material.map; m.material.emissive.setRGB(.21, .21, .24); m.material.metalness = .1; } if (m.material.name === "glow") m.material.emissive.setScalar(.95); m.material.map.anisotropy = 8; }
  return g;
}
export function shoot(model, w, h, { yaw = 0, pitch = 0, roll = 0, zoom = 1, at = [0, 0], over = 2, margin = 1.05 } = {}) {
  const s = new T.Scene(), p = new T.Group(); p.add(model); p.rotation.set(pitch, yaw, roll, "ZXY"); s.add(p, new T.HemisphereLight(0xffffff, 0x8a8fa8, 1.7)); const l = new T.DirectionalLight(0xfff4e2, 2.3); l.position.set(2.5, 4, 5); s.add(l); const b2 = new T.DirectionalLight(0xbcd0ff, .9); b2.position.set(-4, 2, -3); s.add(b2);
  p.updateMatrixWorld(true); const b = new T.Box3().setFromObject(p, true), c = b.getCenter(new T.Vector3()), z = b.getSize(new T.Vector3()), k = Math.max(z.x / w, z.y / h) * margin / zoom, cam = new T.OrthographicCamera(-w * k / 2, w * k / 2, h * k / 2, -h * k / 2, .1, 50);
  cam.position.set(c.x + at[0] * z.x, c.y + at[1] * z.y, c.z + 10); r.setSize(w * over, h * over); r.render(s, cam); const o = document.createElement("canvas"); o.width = w; o.height = h; const x = o.getContext("2d"); x.imageSmoothingQuality = "high"; x.drawImage(r.domElement, 0, 0, w, h); return o;
}
