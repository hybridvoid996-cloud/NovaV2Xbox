// Blackout, an outfit modelled for Nova. tools/skin-forge builds the mesh, this
// hangs it on the starter's joints and lights its leather and metal.
import * as T from "/vendor/three/three.module.min.js";

// Broader than the starter: shoulder, elbow, wrist and knuckles on the left.
const arm = {
  upperarm: [0.182, 1.335, -0.03],
  lowerarm: [0.362, 1.163, -0.045],
  hand: [0.53, 0.985, 0.005],
  middle_01: [0.588, 0.919, 0.043],
};
const base = (name) => name.replace(/_0\d+$/, "");
export function broaden(bones) {
  const joint = new Map(bones.map((b) => [base(b.name), b])),
    keys = Object.keys(arm);
  const pos = (b) => b.getWorldPosition(new T.Vector3());
  for (const side of ["l", "r"]) {
    const goal = keys.map((k) => new T.Vector3(...arm[k]).multiply(new T.Vector3(side === "l" ? 1 : -1, 1, 1)));
    keys.slice(0, 3).forEach((k, i) => {
      const bone = joint.get(k + "_" + side), next = joint.get(keys[i + 1] + "_" + side);
      const turn = new T.Quaternion().setFromUnitVectors(
        pos(next).sub(pos(bone)).normalize(), goal[i + 1].clone().sub(goal[i]).normalize());
      const world = turn.multiply(bone.getWorldQuaternion(new T.Quaternion()));
      bone.position.copy(bone.parent.worldToLocal(goal[i].clone()));
      bone.quaternion.copy(bone.parent.getWorldQuaternion(new T.Quaternion()).invert()).multiply(world);
      bone.updateMatrixWorld(true);
    });
  }
  return joint;
}
// A small studio to mirror: dark room, soft boxes above and beside.
let studio;
export function room() {
  if (studio) return studio;
  const w = 128, h = 64, data = new Float32Array(w * h * 4);
  const box = (x, y, cx, cy, rx, ry, soft) => {
    let dx = Math.abs(x - cx); dx = Math.min(dx, 1 - dx);
    const d = Math.max(dx / rx, Math.abs(y - cy) / ry);
    return Math.min(1, Math.max(0, (1 + soft - d) / (2 * soft)));
  };
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const x = (i + 0.5) / w, y = (j + 0.5) / h, sky = y, o = (j * w + i) * 4;
    const key = box(x, y, 0.14, 0.71, 0.06, 0.09, 0.25) * 10, side = box(x, y, 0.42, 0.66, 0.035, 0.13, 0.3) * 7,
      back = box(x, y, 0.7, 0.72, 0.07, 0.08, 0.25) * 9, left = box(x, y, 0.9, 0.62, 0.03, 0.13, 0.3) * 6, sum = key + side + back + left;
    data[o] = 0.05 + 0.11 * sky + sum * 0.95;
    data[o + 1] = 0.07 + 0.16 * sky + sum;
    data[o + 2] = 0.10 + 0.23 * sky + sum * 1.03;
    data[o + 3] = 1;
  }
  studio = new T.DataTexture(data, w, h, T.RGBAFormat, T.FloatType);
  studio.mapping = T.EquirectangularReflectionMapping;
  studio.magFilter = studio.minFilter = T.LinearFilter;
  studio.needsUpdate = true;
  return studio;
}
const shine = { leather: 0.55, metal: 1.15, cloth: 0.16, shoe: 0.12, skin: 0.28, glass: 1 };
// template is the starter in its rest pose, model is the mesh from the forge.
export function dress(template, model) {
  const root = new T.Group();
  root.add(template);
  root.updateMatrixWorld(true);
  const bones = template.getObjectByProperty("isSkinnedMesh", true).skeleton.bones;
  template.traverse((o) => { if (o.isMesh) o.visible = false; });
  const joint = broaden(bones);
  let names;
  model.traverse((o) => (names ??= o.userData.joints));
  const order = names.map((name) => joint.get(name));
  const skeleton = new T.Skeleton(order);
  const meshes = [];
  model.traverse((o) => { if (o.isMesh) meshes.push(o); });
  for (const { geometry, material } of meshes) {
    material.envMap = room();
    material.envMapIntensity = shine[material.name] ?? 0.2;
    const body = new T.SkinnedMesh(geometry, material);
    body.bind(skeleton, new T.Matrix4());
    body.castShadow = body.receiveShadow = true;
    body.frustumCulled = false;
    body.name = material.name;
    root.add(body);
  }
  return root;
}
