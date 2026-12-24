// Turns a downloaded .glb character into a skin the game can use: finds its
// joints, stands it up, sizes it, and writes a small clean file.
import * as T from "/vendor/three/three.module.min.js";
import { Runner, rig } from "./motion.mjs?v=freebuild-140";
const V = T.Vector3, Q = T.Quaternion, M = T.Matrix4;
import { giveSkeleton, lighten } from "./skin-repair.mjs?v=2";
export class SkinError extends Error {}

// ---------- which joint is which ----------
const exact = /^(pelvis|head|spine_0[1-5]|neck_0[12]|(clavicle|upperarm|lowerarm|hand|hand_attach|thigh|calf|foot|ball)_[lr]|(thumb|index|middle|ring|pinky)_0[123]_[lr])$/;
const ignore = /^(twist|roll|ik|fk|end|dyn|helper|pole|target|nub|weapon|socket|attach|jiggle|breast|hair|eye|jaw|tip|ctrl|retarget|top)\d*$/;
const noise = /^(mixamorig\d*|bip\d*|valvebiped|j|c|def|org|mch|b|bone|armature|rig|skeleton|sk|jnt|joint)$/;
const words = [
  [/^(clavicle|shoulder|collar|collarbone)$/, "clavicle"], [/^(upperarm|uparm|arm)$/, "upperarm"],
  [/^(lowerarm|forearm|elbow)$/, "lowerarm"], [/^(hand|wrist)$/, "hand"],
  [/^(thigh|upleg|upperleg)$/, "thigh"], [/^(calf|shin|leg|lowerleg|knee)$/, "calf"],
  [/^(foot|ankle)$/, "foot"], [/^(toes?|toebase|ball|toe0)$/, "ball"],
];
const fingers = ["thumb", "index", "middle", "ring", "pinky"];
export function jointName(name) {
  // Every export can add another number to the end.
  for (let raw = name.toLowerCase(), cut; ; raw = cut) {
    if (exact.test(raw)) return raw;
    if ((cut = raw.replace(/_\d+$/, "")) === raw) break;
  }
  const tokens = name.replace(/(_\d+)*_\d{2,}(_\d+)*$/, "").replace(/([a-z\d])([A-Z])/g, "$1 $2").toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
  if (tokens.some((t) => ignore.test(t))) return null;
  let side = null;
  const word = tokens.filter((t) => {
    if (/^(l|left)$/.test(t)) return (side = "l"), false;
    if (/^(r|right)$/.test(t)) return (side = "r"), false;
    return !noise.test(t);
  }).join("");
  if (!side) {
    if (/^(hips?|pelvis)$/.test(word)) return "pelvis";
    if (/^(spine|chest|upperchest|torso|abdomen)\d*$/.test(word)) return "spine";
    if (/^neck\d*$/.test(word)) return "neck";
    return /^head$/.test(word) ? "head" : null;
  }
  for (const [test, key] of words) if (test.test(word)) return key + "_" + side;
  let m = /^(?:hand|f)?(thumb|index|middle|ring|pinky|little)(?:finger)?(proximal|intermediate|distal|0*\d)$/.exec(word);
  if (m) {
    const n = { proximal: 1, intermediate: 2, distal: 3 }[m[2]] ?? Number(m[2]);
    return n >= 1 && n <= 3 ? (m[1] === "little" ? "pinky" : m[1]) + "_0" + n + "_" + side : null;
  }
  m = /^finger([0-4])([12]?)$/.exec(word);
  return m ? fingers[m[1]] + "_0" + (Number(m[2] || 0) + 1) + "_" + side : null;
}
const label = (o) => o.userData.name || o.name;
function nameJoints(bones) {
  const found = new Map(), spine = [], neck = [];
  const depth = (b) => { let n = 0; for (; b.parent; b = b.parent) n++; return n; };
  for (const b of [...bones].sort((a, c) => depth(a) - depth(c))) {
    const k = jointName(label(b));
    if (k === "spine") spine.push(b); else if (k === "neck") neck.push(b);
    else if (k && !found.has(k)) found.set(k, b);
  }
  // Fewer spine joints are spread out, so the back still bends in the right places.
  const spread = { 1: [1], 2: [1, 5], 3: [1, 3, 5], 4: [1, 2, 3, 5] }[spine.length] ?? [1, 2, 3, 4, 5];
  if (!found.has("spine_01")) spread.forEach((n, i) => found.set("spine_0" + n, spine[i]));
  neck.slice(0, 2).forEach((b, i) => { if (!found.has("neck_0" + (i + 1))) found.set("neck_0" + (i + 1), b); });
  return found;
}
const needed = { pelvis: "hips", head: "head" };
for (const [s, side] of [["l", "left"], ["r", "right"]])
  for (const [k, n] of Object.entries({ upperarm: "upper arm", lowerarm: "forearm", hand: "hand", thigh: "thigh", calf: "shin", foot: "foot" }))
    needed[k + "_" + s] = side + " " + n;

// ---------- reading ----------
// Things artists leave in the scene that aren't part of the outfit.
const props = /phone|backdrop|background|pickaxe|weapon|sword|rifle|shotgun|pistol|cannon|pedestal|podium|(^|[^a-z])(gun|ground|floor|plane|stage)([^a-z]|$)/i;
const scenery = /backdrop|background|pedestal|podium|(^|[^a-z])(ground|floor|stage)([^a-z]|$)/i;
export const open = async (buffer, loader) => stand(await read(buffer, loader));
// Reads the file and lists its parts, whatever it is a model of.
export async function read(buffer, loader) {
  const head = new DataView(buffer);
  if (buffer.byteLength < 20 || head.getUint32(0, true) !== 0x46546c67)
    throw new SkinError("This isn't a .glb file. On Sketchfab, pick the GLB download, not the zip.");
  let gltf;
  try { gltf = await loader.parseAsync(buffer, ""); }
  catch (e) {
    if (/DRACO|meshopt|KTX2|basisu/i.test(e.message)) throw new SkinError("This file is squeezed in a way the game can't open. Download the normal GLB version.");
    throw new SkinError("This file is damaged and won't open. Try downloading it again.");
  }
  const { json } = gltf.parser, meshes = [];
  gltf.scene.updateMatrixWorld(true);
  gltf.scene.traverse((o) => { if (o.isMesh) meshes.push(o); });
  if (!meshes.length) throw new SkinError("There is no 3D model in this file.");
  let recolored = false;
  // Older downloads keep their colours in an extension three.js has dropped.
  for (const m of meshes) for (const mat of [m.material].flat()) {
    const at = gltf.parser.associations.get(mat)?.materials, old = json.materials?.[at]?.extensions?.KHR_materials_pbrSpecularGlossiness;
    if (!old || mat.map) continue;
    if (old.diffuseFactor) { mat.color.fromArray(old.diffuseFactor); mat.opacity = old.diffuseFactor[3] ?? 1; }
    if (old.diffuseTexture) {
      mat.map = await gltf.parser.getDependency("texture", old.diffuseTexture.index);
      mat.map.colorSpace = T.SRGBColorSpace;
    } else if (old.specularGlossinessTexture && Math.max(mat.color.r, mat.color.g, mat.color.b) < .05) {
      // Painted as if it were bare metal: black, with all its colours in the shine picture.
      mat.map = (await gltf.parser.getDependency("texture", old.specularGlossinessTexture.index)).clone();
      mat.map.colorSpace = T.SRGBColorSpace; mat.color.set(0xffffff); recolored = true;
    }
  }
  const parts = meshes.map((mesh, i) => {
    let bone = mesh.parent;
    while (bone && !bone.isBone) bone = bone.parent;
    const g = mesh.geometry, fixed = !mesh.isSkinnedMesh && !bone;
    const paint = [mesh.material].flat()[0].name, name = label(mesh).replace(/(_\d+)+$/, "").replace(/^(Object|Mesh)$/i, "") || paint || "Part " + (i + 1);
    return { i, mesh, bone, name, prop: props.test(name) || props.test(paint), scenery: scenery.test(name) || scenery.test(paint),
      triangles: Math.floor((g.index?.count ?? g.attributes.position.count) / 3), loose: fixed };
  });
  const e = json.asset?.extras ?? {}, skin = { gltf, parts, recolored, credit: { title: e.title ?? "", author: e.author ?? "", license: e.license ?? "", source: e.source ?? "" } };
  return skin;
}
// Makes sure there is a person in it with joints the game can move.
export function stand(skin) {
  if (skin.parts.some((p) => p.mesh.isSkinnedMesh)) try { build(skin); return skin; } catch (e) { if (!e.skeleton) return skin; skin.trouble = e; }
  // No skeleton, or not one the game can use: build one from the body's shape.
  const made = giveSkeleton(skin);
  if (made) return made;
  throw skin.trouble ?? new SkinError("This model has no skeleton, and I couldn't build one. That only works for a person standing up with the arms away from the body.");
}
export function niceName(title, file = "") {
  const drop = /\b(fortnite|skin|outfit|pickaxe|harvesting tool|back ?bling|glider|pbr|free|rigged|model|3d|download|fbx|glb|game|character|by .*|v\d+)\b/gi;
  const clean = (s) => s.replace(/\.glb$/i, "").replace(/[_]+/g, " ").replace(/\([^)]*\)|\[[^\]]*\]/g, " ").replace(drop, " ").replace(/[^\p{L}\p{N}' -]+/gu, " ").replace(/^[\s-]+|[\s-]+$/g, "").replace(/\s+/g, " ");
  const name = (clean(title) || clean(file) || "New Skin").replace(/^(the|mesh only)\s+/i, "").replace(/([\s-]+(but|in|from|of|for|the|a|with|and|seasonal|season|shop))+$/i, "").replace(/[\s-]+$/, "").replace(/(^|[\s-])\p{L}/gu, (c) => c.toUpperCase());
  return (name.length > 24 ? name.slice(0, 25).replace(/[\s-]+\S*$/, "") : name).slice(0, 24).trim() || "New Skin";
}
export function licence(text) {
  const t = text.toUpperCase();
  if (!t) return { ok: null, text: "The file doesn't say who made it or how it may be used. Check the page you got it from." };
  if (/BY-NC-ND|BY-ND|NODERIV/.test(t)) return { ok: false, text: "The licence doesn't allow changed versions, so it can't go in the game. Pick another model." };
  if (/NC\b|NONCOMMERCIAL/.test(t)) return { ok: null, text: "Free for non-commercial use only. Don't use it if Nova makes money." };
  if (/CC0|PUBLIC DOMAIN/.test(t)) return { ok: true, text: "Free to use, no credit needed." };
  if (/BY-SA/.test(t)) return { ok: true, text: "Free to use with credit. Changed versions keep the same licence." };
  if (/CC[- ]BY/.test(t)) return { ok: true, text: "Free to use with credit. The credit is added for you." };
  return { ok: null, text: "This isn't one of the usual free licences. Read it before you use the model." };
}

// ---------- the rest pose ----------
const split = (m) => { const p = new V(), q = new Q(), s = new V(); m.decompose(p, q, s); return { p, q, s }; };
const join = (b) => new M().compose(b.p, b.q, b.s);
function poses(gltf, parts, asLoaded) {
  const bones = [], loaded = new Map(), pose = new Map(), into = new Map();
  gltf.scene.traverse((o) => { if (o.isBone) { bones.push(o); loaded.set(o, split(o.matrixWorld)); } });
  if (asLoaded) return { bones, pose: loaded, into };
  // Joints that hold skin have a real rest pose, whatever scale they were saved at.
  const holds = new Set(), sizes = [];
  for (const { mesh } of parts) if (mesh.isSkinnedMesh) {
    const { skinIndex: a, skinWeight: w } = mesh.geometry.attributes;
    for (let i = 0; i < a.count; i++) for (let k = 0; k < 4; k++) if (w.getComponent(i, k) > .02) holds.add(mesh.skeleton.bones[a.getComponent(i, k)]);
  }
  const skeletons = [...new Set(parts.filter((p) => p.mesh.isSkinnedMesh).sort((a, b) => b.triangles - a.triangles).map((p) => p.mesh.skeleton))];
  for (const sk of skeletons) {
    const mine = new Map(sk.bones.map((b, i) => [b, split(sk.boneInverses[i].clone().invert())]));
    // Some files store each mesh in its own space. Line them up on a shared joint.
    let shift = new M();
    if (pose.size) {
      const shared = sk.bones.find((b) => pose.has(b) && holds.has(b));
      if (shared) shift = join(pose.get(shared)).multiply(join(mine.get(shared)).invert());
    }
    into.set(sk, shift);
    for (const [b, own] of mine) {
      const at = split(shift.clone().multiply(join(own)));
      if (holds.has(b) && at.s.x > 0) sizes.push(at.s.x);
      if (!(pose.get(b)?.s.x >= at.s.x) && Number.isFinite(at.p.x + at.q.x + at.s.x)) pose.set(b, at);
    }
  }
  // Joints nothing hangs from can have an empty rest pose. Rebuild them from their parent.
  const size = sizes.sort((a, b) => a - b)[sizes.length >> 1] ?? 1;
  for (const [b, at] of [...pose]) if (!(at.s.x > 0) || (!holds.has(b) && !(at.s.x > size * .1 && at.s.x < size * 10))) pose.delete(b);
  let longest = 0, unit = 1;
  for (const [b, at] of pose) {
    if (!pose.has(b.parent)) continue;
    const d = at.p.distanceTo(pose.get(b.parent).p), was = loaded.get(b).p.distanceTo(loaded.get(b.parent).p);
    if (d > longest && was) { longest = d; unit = d / was; }
  }
  for (const b of bones) {
    if (pose.has(b) || !pose.has(b.parent)) continue;
    const was = loaded.get(b), from = loaded.get(b.parent), base = pose.get(b.parent), turn = base.q.clone().multiply(from.q.clone().invert());
    pose.set(b, { p: was.p.clone().sub(from.p).multiplyScalar(unit).applyQuaternion(turn).add(base.p), q: turn.multiply(was.q), s: base.s.clone() });
  }
  return { bones, pose, into };
}

// ---------- building ----------
// fix: { turn: degrees, size: 1, lift: metres, hidden: Set of part numbers, pose: "auto" | "rest" | "loaded" }
export function build(skin, fix = {}) {
  const { turn = 0, size = 1, lift = 0, hidden = new Set(), pose: asLoaded = false } = fix, { gltf, parts } = skin;
  const { bones, pose, into } = poses(gltf, parts, asLoaded), kept = bones.filter((b) => pose.has(b)), joints = nameJoints(kept);
  const missing = Object.keys(needed).filter((k) => !joints.has(k));
  if (missing.length) {
    const list = missing.map((k) => needed[k]);
    throw Object.assign(new SkinError(missing.length > 8 ? "The skeleton isn't a person, or its joints have names I don't know." : "I can't find these joints: " + list.join(", ") + "."), { skeleton: true });
  }
  const at = (k) => pose.get(joints.get(k)).p, mid = (a, b) => at(a).clone().add(at(b)).multiplyScalar(.5);
  // Stand it up: feet to head is up, right arm to left arm is sideways.
  const basis = () => {
    const y = at("head").clone().sub(mid("foot_l", "foot_r")).normalize(), x = at("upperarm_l").clone().sub(at("upperarm_r"));
    x.addScaledVector(y, -x.dot(y)).normalize();
    return [x, y, new V().crossVectors(x, y)];
  };
  let [x, y, z] = basis();
  const toes = joints.has("ball_l") && joints.has("ball_r") ? mid("ball_l", "ball_r").sub(mid("foot_l", "foot_r")) : null;
  const swapped = !!toes && toes.dot(z) < -.3 * toes.length();
  if (swapped) {
    const was = new Map(joints);
    for (const [k, b] of was) if (/_[lr]$/.test(k)) joints.set(k.replace(/_([lr])$/, (_, s) => (s === "l" ? "_r" : "_l")), b);
    [x, y, z] = basis();
  }
  const flat = [x, y, z].map((v) => v.clone().round()), square = flat.every((v, i) => v.length() === 1 && v.dot([x, y, z][i]) > .93) && flat[0].clone().cross(flat[1]).dot(flat[2]) === 1;
  if (square) [x, y, z] = flat;
  const upright = new M().makeBasis(x, y, z).transpose(), level = new M().makeRotationY(turn * Math.PI / 180).multiply(upright);

  // Gather every visible part in the rest pose.
  const used = new Map(), v = new V(), n = new V(), groups = new Map(), place = new Map();
  let lowest = Infinity, highest = -Infinity;
  const heart = at("pelvis").clone(), long = at("head").distanceTo(mid("foot_l", "foot_r")), mainOnes = [...joints.values()], spotOf = new Map(mainOnes.map((b) => [b, b.getWorldPosition(new V())]));
  const heartNow = spotOf.get(joints.get("pelvis")), longNow = spotOf.get(joints.get("head")).distanceTo(spotOf.get(joints.get("foot_l")).clone().lerp(spotOf.get(joints.get("foot_r")), .5));
  const left = [];
  const center = (mesh, fn) => { const n = mesh.geometry.attributes.position.count, step = Math.max(1, n >> 7), c = new V(); let k = 0; for (let i = 0; i < n; i += step, k++) c.add(fn(i)); return c.divideScalar(k); };
  // Hats, hair and glasses are sometimes saved somewhere else and only sit right in the
  // file's own pose. Carry them over from there on the joint they belong to.
  function carry(part) {
    const { mesh } = part, now = (i) => mesh.getVertexPosition(i, v).applyMatrix4(mesh.matrixWorld), c = center(mesh, now);
    if (!(c.distanceTo(heartNow) < longNow * 1.15)) return null;
    let main = null;
    if (mesh.isSkinnedMesh) {
      const g = mesh.geometry, tally = new Map();
      for (let i = 0; i < g.attributes.skinIndex.count; i += 7) { let b = mesh.skeleton.bones[g.attributes.skinIndex.getX(i)]; while (b && !spotOf.has(b)) b = b.parent; if (b) tally.set(b, (tally.get(b) ?? 0) + 1); }
      main = [...tally].sort((a, b) => b[1] - a[1])[0]?.[0];
    }
    main ??= mainOnes.reduce((a, b) => (spotOf.get(b).distanceTo(c) < spotOf.get(a).distanceTo(c) ? b : a));
    const over = asLoaded ? new M() : join(pose.get(main)).multiply(main.matrixWorld.clone().invert());
    return { main, each: (i) => now(i).applyMatrix4(over) };
  }
  const owner = (b) => { while (b && !pose.has(b)) b = b.parent; return b?.isBone ? b : joints.get("pelvis"); };
  for (const part of parts) {
    if (hidden.has(part.i)) continue;
    const { mesh } = part, g = mesh.geometry, pos = g.attributes.position, nor = g.attributes.normal, count = pos.count;
    let move, each = null, stuck = null;
    const off = part.loose || (mesh.isSkinnedMesh && !asLoaded && center(mesh, (i) => v.fromBufferAttribute(pos, i).applyMatrix4(mesh.bindMatrix).applyMatrix4(into.get(mesh.skeleton))).distanceTo(heart) > long * 1.15);
    if (off) {
      const held = carry(part);
      if (!held) { left.push(part.name || mesh.name); continue; }
      stuck = held.main; each = held.each;
    } else if (mesh.isSkinnedMesh && asLoaded) each = (i) => mesh.getVertexPosition(i, v).applyMatrix4(mesh.matrixWorld);
    else if (mesh.isSkinnedMesh) move = into.get(mesh.skeleton).clone().multiply(mesh.bindMatrix);
    else if (asLoaded) move = mesh.matrixWorld.clone();
    else move = join(pose.get(owner(part.bone))).multiply(owner(part.bone).matrixWorld.clone().invert()).multiply(mesh.matrixWorld);
    const P = new Float32Array(count * 3), N = new Float32Array(count * 3), J = new Array(count * 4).fill(null), W = new Float32Array(count * 4);
    const full = level.clone().multiply(move ?? new M()), turnN = new T.Matrix3().getNormalMatrix(full);
    const flip = !each && full.determinant() < 0;
    for (let i = 0; i < count; i++) {
      if (each) each(i).applyMatrix4(level); else v.fromBufferAttribute(pos, i).applyMatrix4(full);
      v.toArray(P, i * 3); lowest = Math.min(lowest, v.y); highest = Math.max(highest, v.y);
      if (nor && !each) n.fromBufferAttribute(nor, i).applyMatrix3(turnN).normalize().toArray(N, i * 3);
      if (stuck || !mesh.isSkinnedMesh) { J[i * 4] = stuck ?? owner(part.bone); W[i * 4] = 1; }
      else {
        let sum = 0;
        for (let k = 0; k < 4; k++) { const w = g.attributes.skinWeight.getComponent(i, k); if (w > .002) { J[i * 4 + k] = owner(mesh.skeleton.bones[g.attributes.skinIndex.getComponent(i, k)]); W[i * 4 + k] = w; sum += w; } }
        if (!sum) { J[i * 4] = joints.get("pelvis"); W[i * 4] = sum = 1; }
        for (let k = 0; k < 4; k++) W[i * 4 + k] /= sum;
      }
      for (let k = 0; k < 4; k++) if (J[i * 4 + k]) used.set(J[i * 4 + k], (used.get(J[i * 4 + k]) ?? 0) + 1);
    }
    const index = g.index ? Array.from(g.index.array) : Array.from({ length: count }, (_, i) => i);
    if (flip) for (let i = 0; i < index.length; i += 3) [index[i + 1], index[i + 2]] = [index[i + 2], index[i + 1]];
    if (!nor || each) {
      const tmp = new T.BufferGeometry(); tmp.setAttribute("position", new T.BufferAttribute(P, 3)); tmp.setIndex(index); tmp.computeVertexNormals(); N.set(tmp.attributes.normal.array);
    }
    const mats = [mesh.material].flat(), runs = mats.length > 1 ? g.groups : [{ start: 0, count: index.length, materialIndex: 0 }];
    for (const run of runs) {
      const material = mats[run.materialIndex];
      if (!groups.has(material)) groups.set(material, { material, P: [], N: [], UV: [], C: [], J: [], W: [], index: [] });
      const o = groups.get(material), base = o.P.length / 3, map = material.map ?? material.emissiveMap, uv = g.attributes[map?.channel ? "uv" + map.channel : "uv"], col = g.attributes.color, t = new T.Vector2();
      if (map) map.updateMatrix();
      for (const q of P) o.P.push(q); for (const q of N) o.N.push(q); for (const q of J) o.J.push(q); for (const q of W) o.W.push(q);
      for (let i = 0; i < count; i++) {
        if (uv) { t.fromBufferAttribute(uv, i); if (map) t.applyMatrix3(map.matrix); }
        o.UV.push(t.x, t.y);
        o.C.push(...(col ? [col.getX(i), col.getY(i), col.getZ(i)] : [1, 1, 1]));
      }
      for (let i = run.start; i < Math.min(index.length, run.start + run.count); i++) o.index.push(index[i] + base);
      o.painted ||= !!col;
    }
  }
  if (!groups.size) throw new SkinError("Every part is hidden. Turn at least one back on.");
  // The starter's head joint is 1.52 m up. Big hats and big heads don't change that.
  for (const b of kept) { const a = pose.get(b), m = split(level.clone().multiply(join(a))); place.set(b, { p: m.p, q: m.q }); }
  const spot = (k) => place.get(joints.get(k)).p, tall = highest - lowest, neckHigh = spot("head").y - lowest;
  let scale = 1.52 / neckHigh; if (tall * scale > 2.05) scale = 2.05 / tall;
  scale *= size;
  const shift = new V(-spot("pelvis").x, -lowest, -spot("pelvis").z), put = (p) => p.add(shift).multiplyScalar(scale).setY(p.y + lift);
  for (const a of place.values()) put(a.p);
  for (const o of groups.values()) for (let i = 0; i < o.P.length; i += 3) put(v.fromArray(o.P, i)).toArray(o.P, i);

  // ---------- skeleton with every joint the game moves ----------
  const list = [], byName = new Map(), names = new Map([...joints].map(([k, b]) => [b, k]));
  const parentOf = (b) => { let p = b.parent; while (p && !place.has(p)) p = p.parent; return p ?? null; };
  const main = new Set(joints.values());
  for (const b of kept) if (used.has(b)) for (let p = parentOf(b); p; p = parentOf(p)) used.set(p, used.get(p) ?? 0);
  let extra = 0;
  const node = new Map();
  for (const b of kept) {
    if (!main.has(b) && !used.has(b)) continue;
    const j = { key: names.get(b) ?? "part" + extra++, p: place.get(b).p, q: place.get(b).q, parent: null };
    node.set(b, j); list.push(j); byName.set(j.key, j);
  }
  for (const [b, j] of node) { let p = parentOf(b); while (p && !node.has(p)) p = parentOf(p); j.parent = node.get(p) ?? null; }
  const added = [];
  const insert = (key, p, parent, children = []) => {
    const j = { key, p, q: new Q(), parent };
    list.push(j); byName.set(key, j); added.push(key);
    for (const c of children) if (c.parent === parent) c.parent = j;
    return j;
  };
  const J = (k) => byName.get(k), P = (k) => J(k).p;
  const inside = (j, up) => { for (; j; j = j.parent) if (j === up) return true; return false; };
  if (!J("spine_01")) insert("spine_01", P("pelvis").clone().lerp(P("head"), .12), J("pelvis"), list.filter((j) => j.parent === J("pelvis") && (inside(J("head"), j) || inside(J("upperarm_l"), j) || inside(J("upperarm_r"), j))));
  for (let i = 2; i <= 5; i++) {
    const key = "spine_0" + i; if (J(key)) continue;
    const from = J("spine_0" + (i - 1)), next = [i + 1, i + 2, i + 3].map((k) => J("spine_0" + k)).find(Boolean), to = next?.p ?? P("upperarm_l").clone().add(P("upperarm_r")).multiplyScalar(.5);
    insert(key, from.p.clone().lerp(to, next ? .5 : .4), from, list.filter((j) => j.parent === from && (inside(J("head"), j) || inside(J("upperarm_l"), j) || inside(J("upperarm_r"), j))));
  }
  if (!J("neck_01")) insert("neck_01", P("spine_05").clone().lerp(P("head"), .65), J("head").parent, [J("head")]);
  for (const s of ["l", "r"]) {
    const way = s === "l" ? 1 : -1;
    if (!J("clavicle_" + s)) insert("clavicle_" + s, P("upperarm_" + s).clone().multiply(new V(.25, 1, 1)), J("upperarm_" + s).parent, [J("upperarm_" + s)]);
    if (!J("ball_" + s)) insert("ball_" + s, P("foot_" + s).clone().add(new V(0, -P("foot_" + s).y * .6, .12)), J("foot_" + s));
    // Mittens and fists still need knuckles, so a handle lands in the palm.
    const hand = J("hand_" + s), out = hand.p.clone().sub(P("lowerarm_" + s)).normalize(), side = new V(0, 0, 1).addScaledVector(out, -out.z).normalize();
    for (const [f, z, d] of [["index", .028, .088], ["middle", .008, .09], ["pinky", -.032, .078], ["thumb", .034, .03]])
      if (!J(f + "_01_" + s) && !(f === "pinky" && J("ring_01_" + s))) insert(f + "_01_" + s, hand.p.clone().addScaledVector(out, d).addScaledVector(side, z).add(new V(0, f === "thumb" ? -.01 : 0, 0)), hand);
  }
  // Parents first, the way the file needs them.
  const order = [], seen = new Set(), visit = (j) => { if (seen.has(j)) return; seen.add(j); if (j.parent) visit(j.parent); order.push(j); };
  list.forEach(visit);
  const number = new Map(order.map((j, i) => [j, i]));
  for (const o of groups.values()) o.J = o.J.map((b) => (b ? number.get(node.get(b)) : 0));
  const triangles = [...groups.values()].reduce((a, o) => a + o.index.length / 3, 0), built = { joints: order, groups: [...groups.values()], triangles, before: triangles, left, height: tall * scale, added, swapped, tilted: !square, spine: [1, 2, 3, 4, 5].filter((i) => !added.includes("spine_0" + i)).length };
  built.lighter = lighten(built, 9e4);
  return built;
}

// ---------- writing ----------
// encode(texture, { size, tint, normal, alpha }) resolves to { bytes, alpha } where alpha
// says whether the picture has see-through parts.
export async function pack(built, encode, extras = {}, size = 1024) {
  const chunks = [], views = [], accessors = [], images = [], textures = [], saved = new Map();
  let length = 0;
  const view = (data, target) => {
    const b = new Uint8Array(data.buffer ?? data, data.byteOffset ?? 0, data.byteLength), pad = -b.length & 3;
    views.push({ buffer: 0, byteOffset: length, byteLength: b.length, ...(target && { target }) });
    chunks.push(b); if (pad) chunks.push(new Uint8Array(pad)); length += b.length + pad;
    return views.length - 1;
  };
  const put = (data, type, componentType, count, more, target) => accessors.push({ bufferView: view(data, target), componentType, count, type, ...more }) - 1;
  const picture = async (map, options) => {
    const key = map.source.uuid + JSON.stringify(options);
    if (!saved.has(key)) saved.set(key, encode(map, options).then(({ bytes, alpha }) => {
      images.push({ mimeType: "image/webp", bufferView: view(bytes) });
      textures.push({ sampler: 0, extensions: { EXT_texture_webp: { source: images.length - 1 } } });
      return { index: textures.length - 1, alpha };
    }));
    return saved.get(key);
  };
  // One broken picture shouldn't stop the skin. Its part gets a plain colour.
  const spoiled = (e) => { if (e instanceof SkinError) throw e; built.lost = (built.lost ?? 0) + 1; return null; };
  const body = built.joints.length > 0, nodes = [{ name: body ? "skin" : "item", children: [], ...(built.extras && { extras: built.extras }) }], { joints } = built, first = 1, local = new M(), spare = new M(), one = new V(1, 1, 1);
  const world = (j) => new M().compose(j.p, j.q, one), num = (a) => a.map((x) => +x.toFixed(6));
  joints.forEach((j, i) => {
    local.copy(world(j)); if (j.parent) local.premultiply(spare.copy(world(j.parent)).invert());
    const a = split(local);
    nodes.push({ name: j.key + "_0" + i, translation: num(a.p.toArray()), rotation: num(a.q.toArray()) });
  });
  joints.forEach((j, i) => { const p = nodes[j.parent ? first + joints.indexOf(j.parent) : 0]; (p.children ??= []).push(first + i); });
  const materials = [], meshes = [];
  for (const o of built.groups) {
    const m = o.material, map = m.map ?? m.emissiveMap, count = o.P.length / 3, out = { name: m.name || "Part " + (materials.length + 1), doubleSided: m.side === T.DoubleSide, pbrMetallicRoughness: { metallicFactor: 0, roughnessFactor: .8 } };
    const tint = m.map ? m.color.getHex() : 0xffffff;
    let clear = false;
    let p = null;
    if (map) p = await picture(map, { size, tint, normal: false, alpha: !!(m.transparent || m.alphaTest) }).catch(spoiled);
    if (p) { out.pbrMetallicRoughness.baseColorTexture = { index: p.index }; clear = p.alpha; }
    else out.pbrMetallicRoughness.baseColorFactor = [...m.color.toArray(), 1];
    const bumps = m.normalMap && await picture(m.normalMap, { size, normal: true }).catch(spoiled);
    if (bumps) out.normalTexture = { index: bumps.index, scale: m.normalScale.x };
    if (m.opacity < .95) { out.alphaMode = "BLEND"; out.pbrMetallicRoughness.baseColorFactor = [...(out.pbrMetallicRoughness.baseColorFactor ?? [1, 1, 1]).slice(0, 3), m.opacity]; }
    // See-through hair and lashes are cut out, so they never sort wrongly.
    else if (clear && (m.transparent || m.alphaTest)) { out.alphaMode = "MASK"; out.alphaCutoff = m.alphaTest || .4; }
    materials.push(out);
    const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity], P = new Float32Array(o.P);
    for (let i = 0; i < P.length; i++) { lo[i % 3] = Math.min(lo[i % 3], P[i]); hi[i % 3] = Math.max(hi[i % 3], P[i]); }
    const W = new Uint8Array(count * 4), wide = joints.length > 255 ? Uint16Array : Uint8Array;
    for (let i = 0; i < count; i++) { let left = 255, best = 0; for (let k = 0; k < 4; k++) { const w = Math.round(o.W[i * 4 + k] * 255); W[i * 4 + k] = w; left -= w; if (w > W[i * 4 + best]) best = k; } W[i * 4 + best] += left; }
    const attributes = { POSITION: put(P, "VEC3", 5126, count, { min: lo, max: hi }, 34962), NORMAL: put(new Float32Array(o.N), "VEC3", 5126, count, {}, 34962),
      ...(body && { JOINTS_0: put(new wide(o.J), "VEC4", wide === Uint8Array ? 5121 : 5123, count, {}, 34962), WEIGHTS_0: put(W, "VEC4", 5121, count, { normalized: true }, 34962) }) };
    if (map || m.normalMap) attributes.TEXCOORD_0 = put(new Float32Array(o.UV), "VEC2", 5126, count, {}, 34962);
    if (!map && o.painted) attributes.COLOR_0 = put(new Float32Array(o.C), "VEC3", 5126, count, {}, 34962);
    const short = count < 65536;
    meshes.push({ name: out.name, primitives: [{ attributes, material: materials.length - 1, indices: put(new (short ? Uint16Array : Uint32Array)(o.index), "SCALAR", short ? 5123 : 5125, o.index.length, {}, 34963) }] });
    nodes.push({ name: out.name, mesh: meshes.length - 1, ...(body && { skin: 0 }) }); nodes[0].children.push(nodes.length - 1);
  }
  const inverse = new Float32Array(joints.length * 16);
  joints.forEach((j, i) => world(j).invert().toArray(inverse, i * 16));
  const doc = { asset: { version: "2.0", generator: "Nova Skin Maker", extras }, scene: 0, scenes: [{ nodes: [0] }], nodes, meshes, materials, accessors, bufferViews: views,
    ...(body && { skins: [{ joints: joints.map((_, i) => first + i), inverseBindMatrices: put(inverse, "MAT4", 5126, joints.length) }] }), buffers: [{ byteLength: length }] };
  doc.buffers[0].byteLength = length;
  if (images.length) Object.assign(doc, { images, textures, samplers: [{ magFilter: 9729, minFilter: 9987, wrapS: 10497, wrapT: 10497 }], extensionsUsed: ["EXT_texture_webp"], extensionsRequired: ["EXT_texture_webp"] });
  const json = new TextEncoder().encode(JSON.stringify(doc)), gap = -json.length & 3, out = new Uint8Array(28 + json.length + gap + length), d = new DataView(out.buffer);
  d.setUint32(0, 0x46546c67, true); d.setUint32(4, 2, true); d.setUint32(8, out.length, true); d.setUint32(12, json.length + gap, true); d.setUint32(16, 0x4e4f534a, true);
  out.fill(32, 20, 20 + json.length + gap); out.set(json, 20);
  let o = 20 + json.length + gap; d.setUint32(o, length, true); d.setUint32(o + 4, 0x4e4942, true); o += 8;
  for (const c of chunks) { out.set(c, o); o += c.length; }
  return out;
}

// ---------- the movement test ----------
// Stands, runs and crouches with a pickaxe, and measures what goes wrong.
export function trial(model) {
  const doll = rig(model, new T.Group()), run = new Runner(), meshes = [], v = new V();
  model.traverse((o) => { if (o.isSkinnedMesh && o.visible) meshes.push(o); });
  const points = (mesh) => {
    const n = mesh.geometry.attributes.position.count, out = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) mesh.getVertexPosition(i, v).applyMatrix4(mesh.matrixWorld).toArray(out, i * 3);
    return out;
  };
  doll.actor.updateMatrixWorld(true);
  const rest = meshes.map(points), result = { stretch: 0, sink: 0, grip: 0, bad: meshes.map(() => new Set()), low: meshes.map(() => new Set()) };
  doll.drawWand();
  const gap = (a, p, q) => Math.hypot(a[p] - a[q], a[p + 1] - a[q + 1], a[p + 2] - a[q + 2]);
  for (const pose of ["stand", "run", "duck"]) {
    for (let i = 0; i < 75; i++) { run.step(1 / 120, { x: 0, z: +(pose === "run"), yaw: 0, low: pose === "duck" }); doll.apply(run, 1 / 120); }
    doll.actor.updateMatrixWorld(true);
    const scale = doll.actor.scale.x;
    meshes.forEach((mesh, m) => {
      const now = points(mesh), index = mesh.geometry.index.array;
      for (let i = 0; i < index.length; i += 3) for (let k = 0; k < 3; k++) {
        const p = index[i + k] * 3, q = index[i + (k + 1) % 3] * 3;
        const more = gap(now, p, q) / scale - gap(rest[m], p, q);
        result.stretch = Math.max(result.stretch, more);
        if (more > .15) result.bad[m].add(p / 3).add(q / 3);
      }
      for (let i = 1; i < now.length; i += 3) { const deep = run.pos.y - now[i]; result.sink = Math.max(result.sink, deep); if (deep > .02) result.low[m].add((i - 1) / 3); }
    });
    if (pose === "stand") for (const [side, step] of [["r", 1], ["l", -1]]) model.traverse((o) => {
      if (o.isBone && o.name.replace(/_0\d+$/, "") === "hand_" + side)
        result.grip = Math.max(result.grip, o.getWorldPosition(new V()).distanceTo(doll.wand.localToWorld(new V(.013, -.359 + step * .151, .07))));
    });
  }
  return { ...result, ok: result.stretch < .2 && result.sink < .06 && result.grip < .15 };
}
