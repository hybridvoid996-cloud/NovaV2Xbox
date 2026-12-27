import * as T from "/vendor/three/three.module.min.js";
import { clone } from "/vendor/three/addons/utils/SkeletonUtils.js";
import { prepareSkin, prepareTool, restPose, skins, tools } from "./outfits.mjs?v=82";
import { championAxe } from "./champion.mjs?v=5";
import { thornAxe, thornStyles } from "./thorn.mjs?v=4";
import { frostAxe, frostStyles } from "./frost.mjs?v=1";
import { axeStyles } from "./axe-styles.mjs?v=1";
import { dress } from "./blackout.mjs?v=2";
import { galehart } from "./galehart.mjs?v=6";
import { original, originals } from "./originals.mjs?v=141";
import { goods } from "./heist-goods.mjs?v=141";
import { arsenal } from "./arsenal.mjs?v=141";
import { drops, recolours, wrapList } from "./shop-drop.mjs?v=1";
import { emotes, prices } from "./emotes.mjs?v=2";
import { seasonCrew, seasonEmotes, seasonGoods, seasonLooks, seasonWraps } from "./season.mjs?v=1";
import { seasonGood } from "./season-goods.mjs?v=1";
import { travisStyles, styleTravis } from "./travis-styles.mjs?v=1";
import { chunStyles, styleChun } from "./chun-styles.mjs?v=3";
import { goldAxe } from "./goldaxe.mjs?v=1";
import { crew, crewList, dyed } from "./roster.mjs?v=2";
import { stock, madeModel, madePicture } from "./made.mjs?v=3";
export const catalog = new Map();
export const restock = (now) => stock(catalog, now);
export function picture(id) {
  const made = catalog.get(id)?.made;
  return made ? madePicture(made) : "./shop/" + id + ".webp?v=2";
}
function add(type, id, name, file, price, parts) {
  catalog.set(id, { type, id, name, file, price, parts });
}
for (const [id, name] of Object.entries(skins))
  add("skin", id, name, null, id === "ramirez" ? 0 : 800);
for (const [id, name] of Object.entries(tools))
  add("tool", id, name, null, id === "starter" ? 0 : 400);
const names = [
  "Bonnie",
  "Chica",
  "Drift",
  "Human Tsuki",
  "IKONIK",
  "Chaos Agent",
  "Elite Agent",
  "Wilder",
  "Foxy",
  "Freddy",
  "Huggy Wuggy",
  "Jax",
  "Mira",
  "Raven Team Leader",
  "Rumi",
  "Wildcat",
];
const bodies = {
  16: [3, 5, 6, 8],
  17: Array.from({ length: 14 }, (_, i) => i),
  18: [2, 3, 5, 9, 11],
};
names.forEach((name, i) =>
  add(
    "skin",
    name.toLowerCase().replaceAll(" ", "-"),
    name,
    name === "Jax" ? "jax" : i + 4,
    800,
    bodies[i + 4],
  ),
);
add("skin", "blackout", "Blackout", "blackout", 800);
add("skin", "aura", "Aura", "aura", 800);
// Nova originals, modelled in code with tools/skin-forge.
add("skin", "galehart", "Galehart", "galehart", 1500);
add("skin", "nightlap", "Nightlap", "nightlap", 1500);
add("skin", "brinebell", "Brinebell", "brinebell", 1500);
add("skin", "kilnfist", "Kilnfist", "kilnfist", 1500);
add("skin", "mothilde", "Mothilde", "mothilde", 1500);
// Nova's crew, built in scripts/people. The shop keeps a shelf of them.
for (const [id, [name, price]] of Object.entries(crewList)) {
  if (catalog.has(id)) throw new Error("two items called " + id);
  add("skin", id, name, id, price);
  catalog.get(id).crew = true;
}
// Battle pass outfits. They have no price: pass.mjs hands them out.
for (const [id, name, file = id] of [["channel-zero", "Channel Zero"], ["rascoon", "Rascoon"], ["glub", "Glub"], ["vaultkeeper", "Vaultkeeper"],
  ["channel-zero-gold", "Golden Channel Zero", "channel-zero"], ["rascoon-gold", "Golden Rascoon", "rascoon"], ["glub-gold", "Golden Glub", "glub"]]) {
  add("skin", id, name, file, null);
  catalog.get(id).pass = true;
}
add("tool", "banana", "Banana", 1, 400);
add("tool", "ninja", "Ninja", 2, 400);
add("tool", "tung", "Tung Thunker", 3, 400);
add("tool", "jax-axe", "Jax Hammer", 15, 400, [28]);
add("tool", "mira-axe", "Mira Blade", 16, 400, [0]);
add("tool", "raven-axe", "Raven Claw", 17, 400, [15]);
add("tool", "rumi-axe", "Rumi Blade", 18, 400, [0]);
// Built in code like the admin axes, but sold in the shop.
add("tool", "gold-axe", "Axe of Champions", "gold-axe", 2000);
// Battle pass pickaxes, back bling and gliders, built in heist-goods.mjs.
for (const [type, id, name] of [["tool", "lid-basher", "Lid Basher"], ["tool", "rabbit-ears", "Rabbit Ears"], ["tool", "glub-mallet", "Glub Mallet"], ["tool", "master-key", "Master Key"],
  ["pack", "signal-pack", "Signal Pack"], ["pack", "loot-sack", "Loot Sack"], ["pack", "bubble-tank", "Bubble Tank"], ["pack", "vault-door", "Vault Door"]]) {
  add(type, id, name, null, null);
  catalog.get(id).pass = true;
}
// Built in code, so they have no file or price. Only Nova's owner and admins can
// equip them. Every style is an item of its own, shown as a choice on the first.
export const styles = new Map();
for (const [name, looks] of [["Champion's Axe", axeStyles], ["Nightthorn", thornStyles], ["Frostfang", frostStyles]]) {
  const all = Object.keys(looks);
  styles.set(all[0], all);
  for (const id of all) {
    add("tool", id, name, null, null);
    Object.assign(catalog.get(id), { admin: true, style: looks[id].name, base: id === all[0] ? null : all[0] });
  }
}
// Travis Scott is an admin outfit with styles of its own, all one model.
{
  const all = Object.keys(travisStyles);
  styles.set(all[0], all);
  for (const id of all) {
    add("skin", id, "Travis Scott", "travis", null);
    Object.assign(catalog.get(id), { admin: true, style: travisStyles[id].name, base: id === all[0] ? null : all[0] });
  }
}
// Chun-Li is sold in the shop. One purchase unlocks every style: only the first
// has a price, and the rest belong to whoever owns it.
{
  const all = Object.keys(chunStyles);
  styles.set(all[0], all);
  for (const id of all) {
    add("skin", id, "Chun-Li", "chun-li", id === all[0] ? 5000 : null);
    Object.assign(catalog.get(id), { style: chunStyles[id].name, base: id === all[0] ? null : all[0] });
  }
}
add("glider", "default-glider", "Default Glider", "default-glider", 0);
add("glider", "og-glider", "OG Glider", "og-glider", 0);
add("glider", "chicken-glider", "Chicken Glider", "chicken-glider", 800);
add("glider", "cerberus-glider", "Cerberus Glider", "cerberus-glider", 800);
for (const [id, name] of [["getaway-parasol", "Getaway Parasol"], ["dish-drop", "Dish Drop"]]) {
  add("glider", id, name, null, null);
  catalog.get(id).pass = true;
}
add("pack", "none", "No backpack", null, 0);
// The big shop drop, built in arsenal.mjs.
for (const [type, list] of Object.entries(drops))
  for (const [id, [name, price]] of Object.entries(list)) add(type, id, name, null, price);
for (const [id, [name, price, base]] of Object.entries(recolours)) add("skin", id, name, base, price);
for (const { id, name, price } of wrapList) add("wrap", id, name, null, price);
for (const id in emotes) add("emote", id, emotes[id].name, null, prices[id] ?? null);
// Battle pass levels 31 to 100. season.mjs has the names.
for (const [id, [name]] of Object.entries(seasonCrew)) add("skin", id, name, id, null);
for (const [id, [name, base]] of Object.entries(seasonLooks)) add("skin", id, name, base, null);
for (const [type, list] of Object.entries(seasonGoods)) for (const [id, name] of Object.entries(list)) add(type, id, name, id, null);
for (const { id, name } of seasonWraps) add("wrap", id, name, null, null);
for (const id of [seasonCrew, seasonLooks, ...Object.values(seasonGoods), seasonEmotes].flatMap(Object.keys).concat(seasonWraps.map((w) => w.id))) catalog.get(id).pass = true;
add("pack", "medkit", "Medkit", 0, 250);
add("pack", "jax-pack", "Jax Pack", 15, 250, [27]);
add("pack", "bass", "Bass", 15, 250, [26]);
add("pack", "hunter", "Hunters Pack", 16, 250, [1, 4]);
add("pack", "raven-pack", "Raven Wings", 17, 250, [14]);

const sources = new Map();
async function source(loader, file, load = () => loader.loadAsync(file).then((g) => g.scene)) {
  if (!sources.has(file))
    sources.set(
      file,
      load()
        .catch((e) => {
          sources.delete(file);
          throw e;
        }),
    );
  return clone(await sources.get(file));
}
function extract(model, parts) {
  model.updateMatrixWorld(true);
  const group = new T.Group();
  let index = 0;
  model.traverse((o) => {
    if (!o.isMesh || (parts && !parts.includes(index++))) return;
    const geo = o.geometry.clone();
    if (o.isSkinnedMesh) {
      const v = new T.Vector3(),
        attr = geo.attributes.position;
      for (let i = 0; i < attr.count; i++) {
        o.getVertexPosition(i, v);
        attr.setXYZ(i, v.x, v.y, v.z);
      }
      geo.deleteAttribute("skinIndex");
      geo.deleteAttribute("skinWeight");
    }
    geo.applyMatrix4(o.matrixWorld);
    geo.computeBoundingSphere();
    group.add(new T.Mesh(geo, o.material));
  });
  return group;
}
// Static exports use the starter's joint hierarchy. Weight vertices against the
// two closest limb segments in the rest pose, keeping each side independent.
// Shoulder, elbow, wrist and knuckles of bodies whose arms hang lower than the
// starter's, as [x, y] on the left side once the body is 1.68 tall.
const hangingArms = {
  drift: [[0.155, 1.307], [0.247, 1.092], [0.361, 0.873], [0.375, 0.79]],
  ikonik: [[0.187, 1.307], [0.27, 1.115], [0.329, 0.918], [0.338, 0.83]],
};
async function fitBody(loader, group, id) {
  const template = prepareSkin(
    await source(loader, "./ramirez.glb"),
    "ramirez",
  );
  const root = new T.Group();
  root.add(template);
  root.updateMatrixWorld(true);
  const bones = template.getObjectByProperty("isSkinnedMesh", true).skeleton
    .bones;
  template.traverse((o) => {
    if (o.isMesh) o.visible = false;
  });
  const pos = (b) => b.getWorldPosition(new T.Vector3());
  const joint = (k) => bones.find((b) => b.name.replace(/_0\d+$/, "") === k);
  if (hangingArms[id])
    for (const side of ["l", "r"]) {
      const arm = ["upperarm", "lowerarm", "hand", "middle_01"].map((k) =>
        joint(k + "_" + side),
      );
      const goal = hangingArms[id].map(
        ([x, y], i) => new T.Vector3(side === "l" ? x : -x, y, pos(arm[i]).z),
      );
      for (let i = 0; i < 3; i++) {
        const bone = arm[i],
          turn = new T.Quaternion().setFromUnitVectors(
            pos(arm[i + 1]).sub(pos(bone)).normalize(),
            goal[i + 1].clone().sub(goal[i]).normalize(),
          ),
          world = turn.multiply(bone.getWorldQuaternion(new T.Quaternion()));
        bone.position.copy(bone.parent.worldToLocal(goal[i].clone()));
        bone.quaternion
          .copy(bone.parent.getWorldQuaternion(new T.Quaternion()).invert())
          .multiply(world);
        bone.updateMatrixWorld(true);
      }
    }
  const sk = new T.Skeleton(bones),
    segments = [];
  function chain(...keys) {
    for (let i = 1; i < keys.length; i++) {
      const a = joint(keys[i - 1]),
        b = joint(keys[i]);
      if (a && b)
        segments.push([bones.indexOf(a), new T.Line3(pos(a), pos(b))]);
    }
  }
  chain("pelvis", "spine_01", "spine_02", "spine_03", "neck_01", "head");
  const head = joint("head");
  segments.push([
    bones.indexOf(head),
    new T.Line3(pos(head), new T.Vector3(0, 2, 0)),
  ]);
  for (const s of ["l", "r"]) {
    chain(...["thigh", "calf", "foot", "ball"].map((k) => k + "_" + s));
    chain(
      ...["upperarm", "lowerarm", "hand", "middle_01"].map((k) => k + "_" + s),
    );
  }
  const box = new T.Box3().setFromObject(group, true),
    h = box.max.y - box.min.y;
  const v = new T.Vector3(),
    tmp = new T.Vector3();
  const limb = segments.map(([i]) => /arm_|hand_|thigh_|calf_|foot_/.test(bones[i].name)),
    reachable = segments.map(([i]) => /arm_|hand_/.test(bones[i].name));
  for (const mesh of group.children) {
    // Long hair follows the head and back, never an arm or a leg.
    const hair = /FaceAcc|Hair/.test(mesh.material.name);
    const geo = mesh.geometry
      .translate(0, -box.min.y, 0)
      .scale(1.68 / h, 1.68 / h, 1.68 / h);
    const p = geo.attributes.position,
      ids = new Uint16Array(p.count * 4),
      weights = new Float32Array(ids.length);
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      let first = Infinity,
        second = Infinity,
        a = 0,
        b = 0;
      // Straps and fingers beside the hips belong to whichever they hang from.
      const noArm = v.y < 0.83 && Math.abs(v.x) < 0.22 + (0.83 - v.y) * 0.28,
        armOnly = !noArm && v.y > 0.45 && Math.abs(v.x) > 0.26;
      for (const [k, [id, line]] of segments.entries()) {
        if (hair ? limb[k] : reachable[k] ? noArm : armOnly) continue;
        const d = line.closestPointToPoint(v, true, tmp).distanceToSquared(v);
        if (d < first) {
          second = first;
          b = a;
          first = d;
          a = id;
        } else if (d < second) {
          second = d;
          b = id;
        }
      }
      if (v.y > 1.42) {
        a = b = bones.indexOf(head);
      }
      const blend = 0.5 * Math.max(0, 1 - (second - first) / 0.007);
      ids[i * 4] = a;
      ids[i * 4 + 1] = b;
      weights[i * 4] = 1 - blend;
      weights[i * 4 + 1] = blend;
    }
    geo.setAttribute("skinIndex", new T.BufferAttribute(ids, 4));
    geo.setAttribute("skinWeight", new T.BufferAttribute(weights, 4));
    const body = new T.SkinnedMesh(geo, mesh.material);
    body.bind(sk, new T.Matrix4());
    root.add(body);
  }
  return prepareSkin(root, "custom");
}
// Where both hands close, every tool needs its handle on the same upright line.
// Each entry moves, tilts or shrinks a model whose handle starts elsewhere.
const holds = {
  ninja: { at: [0, 0, 0.134], tilt: -0.329 },
  "jax-axe": { at: [0.082, 0, 0.023] },
  "mira-axe": { at: [0, 0, -0.014] },
  "raven-axe": { at: [-0.04, 0.06, 0.137], size: 0.62 },
  "rumi-axe": { at: [0, 0.18, 0] },
};
function hold(id, model) {
  const grip = new T.Group(),
    { at = [0, 0, 0], tilt = 0, size = 1 } = holds[id] ?? {};
  grip.add(model);
  grip.position.fromArray(at);
  grip.rotation.x = tilt;
  grip.scale.setScalar(size);
  if (id !== "raven-axe") return grip;
  // The claw is a glove with nothing to grab, so mount it on a short shaft.
  const tool = new T.Group(),
    shaft = new T.Mesh(
      new T.CylinderGeometry(0.02, 0.023, 0.56, 12),
      new T.MeshStandardMaterial({ color: 0x3b3157, roughness: 0.7 }),
    );
  shaft.position.set(0.013, -0.4, 0.07);
  shaft.castShadow = true;
  return tool.add(grip, shaft);
}
export async function cosmetic(loader, id) {
  const { file, type, parts, made } = catalog.get(id);
  if (id === "none") return null;
  if (made) return source(loader, made.file, () => madeModel(loader, made));
  if (id in axeStyles) return championAxe(id);
  if (id in thornStyles) return thornAxe(id);
  if (id in frostStyles) return frostAxe(id);
  if (id === "gold-axe") return goldAxe();
  if (id in goods) return goods[id]();
  if (id in arsenal) return arsenal[id]();
  const model = await source(
    loader,
    file === null ? "./" + id + ".glb" : "./shop/" + file + ".glb",
  );
  if (seasonGoods[type]?.[id]) return seasonGood(type, id, model);
  if (type === "skin" && (id in seasonCrew || id in seasonLooks)) {
    const look = seasonLooks[id];
    return crew(prepareSkin(await source(loader, "./ramirez.glb"), "ramirez"), model, seasonCrew[look?.[1] ?? id][1], look && dyed(id, look));
  }
  // Gliders keep their joints, so gliders.mjs can move them.
  if (type === "glider") return model;
  if (file === null)
    return type === "skin" ? prepareSkin(model, id) : prepareTool(id, model);
  if (id === "blackout")
    return dress(prepareSkin(await source(loader, "./ramirez.glb"), "ramirez"), model);
  if (catalog.get(id).crew)
    return crew(prepareSkin(await source(loader, "./ramirez.glb"), "ramirez"), model, crewList[id][2]);
  if (originals.has(id))
    return original(id, prepareSkin(await source(loader, "./ramirez.glb"), "ramirez"), model);
  if (id === "galehart")
    return galehart(prepareSkin(await source(loader, "./ramirez.glb"), "ramirez"), model);
  // Jax is already upright. Resetting the bind pose collapses the right shoulder.
  if (id === "jax") return prepareSkin(model, id);
  if (type === "skin" && ![6, 8, 14, 16, 17, 18].includes(file)) {
    restPose(model);
    if (![11, "chun-li"].includes(file)) model.rotation.x = Math.PI / 2;
    else if (file === 11)
      model.traverse((o) => {
        if (o.isBone) o.name = o.name.replace(/_(\d+)$/, "_0$1");
      });
    model.scale.setScalar(
      { 7: 0.01, 9: 0.0001, 10: 0.0001, 19: 0.0001, travis: 0.000001, "chun-li": 0.96, aura: 0.0001 }[file] || 1,
    );
    if (id === "aura") {
      prepareSkin(model, id);
      // Her brows and lashes are plain black, so they must not glow grey.
      model.traverse((o) => { if (o.isMesh && !o.material.map) o.material.emissive.setScalar(0); });
      return model;
    }
    if (id in chunStyles) return styleChun(prepareSkin(model, id), id);
    return id in travisStyles ? styleTravis(prepareSkin(model, id), id) : prepareSkin(model, id);
  }
  const group = extract(model, parts);
  if (type === "skin") return fitBody(loader, group, id);
  if (type === "tool" && [2, 15, 18].includes(file))
    group.rotation.y = Math.PI / 2;
  if (id === "bass") group.rotation.z = 0.9;
  if (id === "medkit") group.rotation.x = Math.PI / 2;
  const bounds = new T.Box3().setFromObject(group, true),
    size = bounds.getSize(new T.Vector3());
  const scale =
    type === "tool"
      ? 1.17 / size.y
      : (id === "bass" ? 0.72 : 0.44) / Math.max(...size.toArray());
  group.scale.setScalar(scale);
  group.position.copy(bounds.getCenter(new T.Vector3())).multiplyScalar(-scale);
  if (type === "tool") group.position.add(new T.Vector3(0.013, -0.12, 0.07));
  for (const o of group.children) {
    o.castShadow = true;
    // Bare metal renders black here without a reflection map.
    if (o.material.metalness > 0.45) {
      o.material.metalness = 0.3;
      o.material.roughness = Math.min(o.material.roughness, 0.55);
    }
  }
  return type === "tool" ? hold(id, group) : group;
}
export function wear(doll, pack) {
  doll.actor.getObjectByName("novaPack")?.removeFromParent();
  if (!pack) return;
  const pivot = new T.Group();
  pivot.name = "novaPack";
  pivot.add(pack);
  pivot.position.set(0, 1.24, -0.22);
  doll.actor.add(pivot);
  doll.actor.updateMatrixWorld(true);
  let spine;
  doll.actor.traverse((o) => {
    if (o.isBone && /^spine_03_/.test(o.name)) spine = o;
  });
  if (spine) spine.attach(pivot);
}
