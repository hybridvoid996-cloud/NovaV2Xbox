// Slims a Sketchfab rig and joins the parts that share a material:
//   node pack-merged.cjs in.glb out.glb "skip,these,materials" tex0.webp tex1.webp ...
// Unskinned meshes (stands, backdrops) are left out. One texture per source image.
const fs = require("fs"), [, , input, output, skip, ...textures] = process.argv;
const b = fs.readFileSync(input), n = b.readUInt32LE(12), j = JSON.parse(b.slice(20, 20 + n)), start = 28 + n;
const sizes = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };
const kinds = { 5126: [4, "readFloatLE"], 5125: [4, "readUInt32LE"], 5123: [2, "readUInt16LE"], 5121: [1, "readUInt8"] };
function read(i) {
  const a = j.accessors[i], v = j.bufferViews[a.bufferView], k = sizes[a.type], [w, get] = kinds[a.componentType];
  const step = v.byteStride || k * w, out = new Array(a.count * k);
  for (let q = 0, p = start + (v.byteOffset || 0) + (a.byteOffset || 0); q < a.count; q++, p += step)
    for (let c = 0; c < k; c++) out[q * k + c] = b[get](p + c * w);
  return out;
}
const skipped = new Set(skip.split(",")), groups = new Map(), skin = j.skins[0], inverse = read(skin.inverseBindMatrices);
for (const m of j.meshes) for (const p of m.primitives) {
  const name = j.materials[p.material].name;
  if (skipped.has(name) || p.attributes.JOINTS_0 == null) continue;
  if (!groups.has(name)) groups.set(name, { material: p.material, POSITION: [], NORMAL: [], TEXCOORD_0: [], JOINTS_0: [], WEIGHTS_0: [], index: [] });
  const g = groups.get(name), base = g.POSITION.length / 3;
  for (const x of read(p.indices)) g.index.push(x + base);
  for (const key of ["POSITION", "NORMAL", "TEXCOORD_0", "JOINTS_0", "WEIGHTS_0"]) for (const x of read(p.attributes[key])) g[key].push(x);
}
const chunks = [], views = [], accessors = [];
let offset = 0;
const pad = () => { const k = (4 - (offset % 4)) % 4; if (k) { chunks.push(Buffer.alloc(k)); offset += k; } };
function view(buf, target) {
  pad();
  views.push({ buffer: 0, byteOffset: offset, byteLength: buf.length, ...(target ? { target } : {}) });
  chunks.push(buf); offset += buf.length;
  return views.length - 1;
}
function put(list, type, ct, target, extra) {
  const A = { 5126: Float32Array, 5125: Uint32Array, 5123: Uint16Array, 5121: Uint8Array }[ct], t = new A(list);
  accessors.push({ bufferView: view(Buffer.from(t.buffer), target), componentType: ct, count: list.length / sizes[type], type, ...extra });
  return accessors.length - 1;
}
// Joints nothing is attached to only matter while something hangs from them.
const oldNodes = j.nodes, joints = skin.joints, moved = new Set();
for (const g of groups.values()) g.WEIGHTS_0.forEach((w, i) => { if (w > .002) moved.add(g.JOINTS_0[i]); });
const primitives = [...groups.values()].map((g) => {
  const weights = [], min = [1e9, 1e9, 1e9], max = [-1e9, -1e9, -1e9];
  g.POSITION.forEach((x, i) => { min[i % 3] = Math.min(min[i % 3], x); max[i % 3] = Math.max(max[i % 3], x); });
  for (let i = 0; i < g.WEIGHTS_0.length; i += 4) {
    const q = g.WEIGHTS_0.slice(i, i + 4), sum = q.reduce((a, c) => a + c, 0) || 1, r = q.map((x) => Math.round(x / sum * 255));
    r[r.indexOf(Math.max(...r))] += 255 - r.reduce((a, c) => a + c, 0);
    weights.push(...r);
  }
  return {
    material: g.material, mode: 4,
    attributes: {
      POSITION: put(g.POSITION, "VEC3", 5126, 34962, { min: min.map(Math.fround), max: max.map(Math.fround) }),
      NORMAL: put(g.NORMAL, "VEC3", 5126, 34962), TEXCOORD_0: put(g.TEXCOORD_0, "VEC2", 5126, 34962),
      JOINTS_0: put(g.JOINTS_0, "VEC4", 5121, 34962), WEIGHTS_0: put(weights, "VEC4", 5121, 34962, { normalized: true }),
    },
    indices: put(g.index, "SCALAR", g.POSITION.length / 3 < 65536 ? 5123 : 5125, 34963),
  };
});
skin.inverseBindMatrices = put(inverse, "MAT4", 5126);
delete skin.skeleton;
// One node per material sits where the first skinned mesh used to.
const parentOf = new Map(oldNodes.flatMap((x, i) => (x.children || []).map((c) => [c, i])));
const homes = oldNodes.map((x, i) => i).filter((i) => oldNodes[i].skin != null), home = parentOf.get(homes[0]);
for (const x of oldNodes) if (x.mesh != null) { delete x.mesh; delete x.skin; }
const materials = primitives.map((p) => { const m = j.materials[p.material]; delete m.extensions; return m; });
primitives.forEach((p, i) => {
  oldNodes.push({ name: materials[i].name, mesh: i, skin: 0 });
  (oldNodes[home].children ||= []).push(oldNodes.length - 1);
  p.material = i;
});
for (const x of oldNodes) x.name = x.name?.replace(/_(\d+)$/, "_0$1");
const doc = {
  asset: j.asset, scene: 0, scenes: j.scenes, nodes: oldNodes, skins: [skin], materials,
  meshes: primitives.map((p, i) => ({ name: materials[i].name, primitives: [p] })),
  samplers: j.samplers, textures: j.textures.map((t) => ({ sampler: t.sampler, extensions: { EXT_texture_webp: { source: t.source } } })),
  images: textures.map((t) => ({ mimeType: "image/webp", bufferView: view(fs.readFileSync(t)) })),
  extensionsUsed: ["EXT_texture_webp"], extensionsRequired: ["EXT_texture_webp"],
};
pad();
Object.assign(doc, { accessors, bufferViews: views, buffers: [{ byteLength: offset }] });
let text = Buffer.from(JSON.stringify(doc));
text = Buffer.concat([text, Buffer.alloc((4 - text.length % 4) % 4, 32)]);
const head = Buffer.alloc(20), mid = Buffer.alloc(8);
head.write("glTF"); head.writeUInt32LE(2, 4); head.writeUInt32LE(28 + text.length + offset, 8); head.writeUInt32LE(text.length, 12); head.write("JSON", 16);
mid.writeUInt32LE(offset); mid.write("BIN\0", 4, "latin1");
fs.writeFileSync(output, Buffer.concat([head, text, mid, ...chunks]));
console.log(materials.map((m) => m.name).join(), "joints moved", moved.size, "of", joints.length, "bytes", 28 + text.length + offset);
