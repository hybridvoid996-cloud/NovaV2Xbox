// Nova's crew: 30 outfits designed for the game. scripts/people builds each model
// (clothes, face, hair and its painted pictures); this hangs it on the starter's
// joints and gives its metal, leather and lights their finish.
import * as T from "/vendor/three/three.module.min.js";
import { room } from "./blackout.mjs?v=2";

// Everyone in the crew: name, price and size of body, newest shelf order.
export const crewList = {
  scaleheart: ["Scaleheart", 2000, "mid"],
  lanternronin: ["Lantern Ronin", 2000, "mid"],
  hammerjaw: ["Hammerjaw", 1500, "big"],
  static: ["Static", 1200, "slim"],
  waxwick: ["Lord Waxwick", 1500, "slim"],
  vectornine: ["Vector Nine", 2000, "slim"],
  croaksworth: ["Croaksworth", 1200, "mid"],
  ankhara: ["Ankhara", 2000, "slim"],
  gristle: ["Gristle", 1200, "big"],
  subwoofer: ["Subwoofer", 1500, "slim"],
  rookery: ["Doctor Rookery", 1500, "mid"],
  junostarling: ["Juno Starling", 2000, "slim"],
  varsityfang: ["Varsity Fang", 1500, "mid"],
  dustmarshal: ["Dust Marshal", 1200, "mid"],
  axolottie: ["Axolottie", 1200, "slim"],
  tumbletin: ["Tumbletin", 1500, "mid"],
  nocturne: ["Lady Nocturne", 2000, "slim"],
  halcyon: ["Halcyon", 1200, "slim"],
  polarpaul: ["Polar Paul", 1200, "big"],
  needles: ["Needles", 1200, "mid"],
  torque: ["Torque", 1200, "mid"],
  gumdrop: ["Gumdrop", 1500, "slim"],
  hootsby: ["Professor Hootsby", 1500, "mid"],
  blackbriar: ["Blackbriar", 1200, "slim"],
  saltworth: ["Captain Saltworth", 1200, "big"],
  hoarfrost: ["Hoarfrost", 1200, "mid"],
  sandveil: ["Sandveil", 1200, "slim"],
  embervale: ["Ember Vale", 1200, "mid"],
  bramble: ["Bramble", 1200, "slim"],
  flambe: ["Flambe", 1200, "big"],
};

// Shoulder, elbow, wrist and knuckles on the left, for each size of body.
const arms = {
  slim: [[0.155, 1.340, -0.034], [0.322, 1.160, -0.046], [0.478, 0.984, 0.006], [0.533, 0.920, 0.044]],
  mid: [[0.182, 1.335, -0.030], [0.362, 1.163, -0.045], [0.530, 0.985, 0.005], [0.588, 0.919, 0.043]],
  big: [[0.215, 1.345, -0.026], [0.405, 1.170, -0.040], [0.578, 0.992, 0.010], [0.638, 0.926, 0.048]],
};
const keys = ["upperarm", "lowerarm", "hand", "middle_01"], base = (name) => name.replace(/_0\d+$/, "");
export function fit(bones, build) {
  const joint = new Map(bones.map((b) => [base(b.name), b])), pos = (b) => b.getWorldPosition(new T.Vector3());
  for (const side of ["l", "r"]) {
    const goal = arms[build].map((p) => new T.Vector3(...p).multiply(new T.Vector3(side === "l" ? 1 : -1, 1, 1)));
    keys.slice(0, 3).forEach((k, i) => {
      const bone = joint.get(k + "_" + side), next = joint.get(keys[i + 1] + "_" + side);
      const turn = new T.Quaternion().setFromUnitVectors(pos(next).sub(pos(bone)).normalize(), goal[i + 1].clone().sub(goal[i]).normalize());
      const world = turn.multiply(bone.getWorldQuaternion(new T.Quaternion()));
      bone.position.copy(bone.parent.worldToLocal(goal[i].clone()));
      bone.quaternion.copy(bone.parent.getWorldQuaternion(new T.Quaternion()).invert()).multiply(world);
      bone.updateMatrixWorld(true);
    });
  }
  return joint;
}
const looks = {
  soft: { roughness: 0.84, metalness: 0, env: 0.07, lit: 0.10 },
  gloss: { roughness: 0.42, metalness: 0, env: 0.22, lit: 0.09 },
  shine: { roughness: 0.34, metalness: 0.55, env: 0.85, lit: 0.08 },
  glow: { roughness: 0.6, metalness: 0, env: 0, lit: 1.15 },
};
// The same outfit in other colours: turn every colour round the wheel, then lean
// towards one tint. Each look has materials of its own.
const vec = (c) => `vec3(${c.map((n) => Number(n).toFixed(3))})`, painted = new Map();
export const dyed = (id, [, , turn, colour, light, tint, much]) => (m) => {
  const key = id + m.uuid;
  if (painted.has(key)) return painted.get(key);
  const look = m.clone();
  painted.set(key, look);
  if (m.name === "glass") return look;
  const swing = (v) => `{vec3 k=vec3(.57735),v=${v};float c=cos(${turn.toFixed(3)}),s=sin(${turn.toFixed(3)}),was=dot(v,vec3(.3,.55,.15));vec3 n=max(v*c+cross(k,v)*s+k*dot(k,v)*(1.-c),0.);float lum=dot(n,vec3(.3,.55,.15));n=max(mix(vec3(lum),n,${colour.toFixed(3)}),0.)*min(3.,(was+.002)/(lum+.002));${v}=mix(n,${vec(tint)}*(was*1.7+.008),${much.toFixed(3)})*${light.toFixed(3)};}`;
  look.customProgramCacheKey = () => "dye-" + id;
  look.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace("#include <map_fragment>", "#include <map_fragment>\n" + swing("diffuseColor.rgb")).replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\n" + swing("totalEmissiveRadiance")); };
  return look;
};
function finish(m) {
  if (m.userData.crew) return m;
  m.userData.crew = true;
  if (m.name === "glass") {
    Object.assign(m, { map: null, transparent: true, opacity: 0.2, depthWrite: false, roughness: 0.05, metalness: 0, envMap: room(), envMapIntensity: 1.5 });
    m.color.set(0xcfe8ff);
    return m;
  }
  const { env, lit, ...rest } = looks[m.name];
  Object.assign(m, rest, { envMap: room(), envMapIntensity: env, emissiveMap: m.map });
  m.emissive.setScalar(lit);
  return m;
}
// template is the starter in its rest pose, model is the file from the workshop.
export function crew(template, model, build, dye = (m) => m) {
  const root = new T.Group();
  root.add(template);
  root.updateMatrixWorld(true);
  const bones = template.getObjectByProperty("isSkinnedMesh", true).skeleton.bones;
  template.traverse((o) => { if (o.isMesh) o.visible = false; });
  const joint = fit(bones, build), meshes = [];
  let names;
  model.traverse((o) => { names ??= o.userData.joints; if (o.isMesh) meshes.push(o); });
  const skeleton = new T.Skeleton(names.map((n) => joint.get(n)));
  for (const { geometry, material } of meshes) {
    if (!geometry.userData.crew) {
      // Files keep points in small numbers around y = 1.
      const p = geometry.attributes.position, out = new Float32Array(p.count * 3);
      for (let i = 0; i < p.count; i++) { out[i * 3] = p.getX(i); out[i * 3 + 1] = p.getY(i) + 1; out[i * 3 + 2] = p.getZ(i); }
      geometry.setAttribute("position", new T.BufferAttribute(out, 3));
      geometry.computeBoundingBox(); geometry.computeBoundingSphere();
      geometry.userData.crew = true;
    }
    const body = new T.SkinnedMesh(geometry, dye(finish(material))), clear = material.name === "glass";
    body.bind(skeleton, new T.Matrix4());
    body.castShadow = body.receiveShadow = !clear;
    if (clear) body.renderOrder = 2;
    body.frustumCulled = false;
    body.name = material.name;
    root.add(body);
  }
  return root;
}
