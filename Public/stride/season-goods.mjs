// Pickaxes, back bling and gliders of battle pass levels 31 to 100. The models are
// baked by scripts/forge/season.mjs; this hangs them in the hand, on the back or over
// the head, and gives gliders the joints that gliders.mjs moves.
import * as T from "/vendor/three/three.module.min.js";
const { abs, hypot } = Math, smooth = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
// Joints as [name, x, y, z, joint it hangs from], and how much each one moves a point.
// Files are half size, so all of these numbers are too.
const wings = {
  joints: [["body", 0, 0, 0], ["left", .06, .09, .02, 0], ["leftTip", .36, .20, .02, 1], ["right", -.06, .09, .02, 0], ["rightTip", -.36, .20, .02, 3]],
  weigh(x, y) { const side = x > 0 ? 1 : 3, w = y > .03 ? smooth(.05, .14, abs(x)) : 0, tip = smooth(.28, .46, abs(x)); return [[0, 1 - w], [side, w * (1 - tip)], [side + 1, w * tip]]; },
};
const top = (moves) => ({ joints: [["body", 0, 0, 0], ["canopy", 0, .1, 0, 0]], weigh: (x, y, z) => [[y > -.10 && moves(hypot(x, z), y) ? 1 : 0, 1]] });
const kites = {
  "pixel-dragon": wings, "storm-griffin": wings, sunbird: wings,
  "grand-chandelier": top((r, y) => y > .0165 || r > .33 || r < .0301),
  "big-top": top((r, y) => y > .13 || r > .22),
  "moo-saucer": top((r, y) => y > 0 || y > -.015 && r > .1398),
  "paper-dragon": {
    joints: [["body", 0, 0, 0], ["neck", .21, .16, .17, 0], ["tail", -.15, .19, -.22, 0], ["tip", .06, .14, -.44, 2]],
    weigh(x, y, z) { const n = y > .03 ? smooth(.10, .24, z) : 0, k = smooth(-.14, -.30, z), e = smooth(-.38, -.52, z); return z > 0 ? [[0, 1 - n], [1, n]] : [[0, 1 - k], [2, k * (1 - e)], [3, k * e]]; },
  },
};
function finish(m) {
  if (m.userData.season) return m;
  m.userData.season = true;
  Object.assign(m, { metalness: .12, roughness: .55, emissiveMap: m.map });
  m.map.anisotropy = 4;
  if (m.name === "glow") m.emissive.setScalar(.95); else m.emissive.setRGB(.21, .21, .24);
  return m;
}
export function seasonGood(type, id, model) {
  const group = new T.Group(), meshes = [];
  model.updateMatrixWorld(true);
  model.traverse((o) => { if (o.isMesh) { o.castShadow = finish(o.material).name !== "glow"; meshes.push(o); } });
  if (type !== "glider") {
    group.add(model);
    // Pickaxes face the way the hand swings, a little to the front of the palm.
    if (type === "tool") { model.rotation.y = 1.35; model.position.set(.013, 0, .07); }
    return group;
  }
  const { joints, weigh } = kites[id], bones = joints.map(([name]) => Object.assign(new T.Bone(), { name }));
  joints.forEach(([, x, y, z, from], i) => {
    const [, a, b, c] = joints[from] ?? [0, 0, 0, 0];
    bones[i].position.set(x - a, y - b, z - c).multiplyScalar(2);
    (bones[from] ?? group).add(bones[i]);
  });
  group.updateMatrixWorld(true);
  const skeleton = new T.Skeleton(bones), v = new T.Vector3();
  for (const mesh of meshes) {
    const geo = mesh.geometry;
    if (!geo.userData.season) {
      geo.userData.season = true;
      const p = geo.attributes.position, out = new Float32Array(p.count * 3), index = new Uint16Array(p.count * 4), weight = new Float32Array(p.count * 4);
      for (let i = 0; i < p.count; i++) {
        v.fromBufferAttribute(p, i).applyMatrix4(mesh.matrixWorld);
        weigh(v.x, v.y, v.z).forEach(([bone, w], k) => { index[i * 4 + k] = bone; weight[i * 4 + k] = w; });
        v.multiplyScalar(2).toArray(out, i * 3);
      }
      geo.setAttribute("position", new T.BufferAttribute(out, 3));
      geo.setAttribute("skinIndex", new T.BufferAttribute(index, 4));
      geo.setAttribute("skinWeight", new T.BufferAttribute(weight, 4));
      geo.computeBoundingBox(); geo.computeBoundingSphere();
    }
    const skin = new T.SkinnedMesh(geo, mesh.material);
    skin.bind(skeleton, new T.Matrix4());
    skin.castShadow = mesh.castShadow;
    group.add(skin);
  }
  return group;
}
