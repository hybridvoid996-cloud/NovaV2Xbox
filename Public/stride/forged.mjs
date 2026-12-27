// Models Nova made itself (see scripts/forge). Ask for one and you get a group
// straight away; its parts appear as soon as the file is in.
import * as T from "/vendor/three/three.module.min.js";
import { GLTFLoader } from "/vendor/three/addons/loaders/GLTFLoader.js";
import { propGeometry } from "./props.mjs";
export const homemade = ["sidekick", "drumline", "pathfinder", "whirlwind", "skyrail", "boinger", "anchorline", "skyplate", "doorknocker", "longhorn", "nightcap", "thornbow", "sunspear", "kingsroar", "rattletrap", "switchback", "ironside", "cloudburst", "haymaker", "skyhammer", "stormcaller", "thunderegg", "splashflask", "emberlamp", "galehorn"];
export const wares = ["bandage", "kit", "pepper", "melon", "thermos", "sunheart", "fizz", "honey", "stim", "light", "medium", "shells", "heavy", "wood", "brick", "metal"];
const file = (id) => "./gear/" + id + ".glb?v=3", loader = new GLTFLoader(), going = new Map(), done = new Map();
// Lamps and crystals shine by themselves and cast no shadow.
export function lit(shape) { for (const m of shape.children) { m.material.map.anisotropy = 4; if (m.material.name === "glow") { m.material.emissive.setScalar(.95); m.castShadow = false; } } return shape; }
function ware(scene) {
  const g = new T.Group();
  for (const m of [...scene.children]) { const k = m.material; k.metalness = .12; k.roughness = .58; k.emissiveMap = k.map; k.emissive.setRGB(.21, .21, .24); m.castShadow = true; g.add(m); }
  return g;
}
// Guns and gear come back one unit long, wares in the size they were made.
export function forged(id) {
  if (!going.has(id)) going.set(id, loader.loadAsync(file(id)).then((a) => { const s = lit(wares.includes(id) ? ware(a.scene) : propGeometry(a.scene)); done.set(id, s); return s; }).catch((e) => { going.delete(id); throw e; }));
  return going.get(id);
}
export function soon(id) {
  const g = new T.Group(), fill = (s) => { for (const m of s.children) g.add(m.clone()); };
  if (done.has(id)) fill(done.get(id)); else forged(id).then(fill).catch(() => {});
  return g;
}
export const stocked = () => Promise.allSettled(wares.map(forged));
