// What the Skin Maker does by itself when a model has problems: gives it a
// skeleton, calms stretching skin and thins out heavy meshes.
import * as T from "/vendor/three/three.module.min.js";
const V = T.Vector3;
const mean = (list) => list.reduce((a, p) => a.add(p), new V()).divideScalar(list.length || 1);

// ---------- a skeleton for models that have none ----------
// Finds the feet, hands and neck from the shape. Returns null when it isn't a
// person standing with the arms away from the body.
export function giveSkeleton(skin) {
  // The resting pose usually has the arms out, which is easier to read. Some files are upside down.
  const skinned = skin.parts.some((p) => p.mesh.isSkinnedMesh);
  for (const rest of skinned ? [true, false] : [false]) for (const over of rest ? [false, true] : [false]) { const made = shape(skin, rest, over); if (made) return made; }
  return null;
}
const middle = (list) => list.sort((a, b) => a - b)[list.length >> 1] ?? 0;
function shape(skin, rest, over) {
  const meshes = [], v = new V();
  skin.gltf.scene.updateMatrixWorld(true);
  for (const part of skin.parts) {
    const { mesh } = part, from = mesh.geometry, geo = from.clone(), pos = geo.attributes.position, flat = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) (rest && mesh.isSkinnedMesh ? v.fromBufferAttribute(pos, i).applyMatrix4(mesh.bindMatrix) : mesh.getVertexPosition(i, v).applyMatrix4(mesh.matrixWorld)).toArray(flat, i * 3);
    geo.setAttribute("position", new T.BufferAttribute(flat, 3)); geo.morphAttributes = {};
    if (mesh.isSkinnedMesh || !geo.attributes.normal) geo.computeVertexNormals(); else geo.applyNormalMatrix?.(mesh.matrixWorld);
    if (!mesh.isSkinnedMesh && from.attributes.normal) {
      const n = new T.Matrix3().getNormalMatrix(mesh.matrixWorld), src = from.attributes.normal, out = new Float32Array(src.count * 3);
      for (let i = 0; i < src.count; i++) v.fromBufferAttribute(src, i).applyMatrix3(n).normalize().toArray(out, i * 3);
      geo.setAttribute("normal", new T.BufferAttribute(out, 3));
    }
    for (const k of ["skinIndex", "skinWeight"]) geo.deleteAttribute(k);
    // A mirrored part would turn inside out once its transform is baked in.
    if (!mesh.isSkinnedMesh && mesh.matrixWorld.determinant() < 0) {
      if (!geo.index) geo.setIndex([...Array(pos.count).keys()]);
      const x = geo.index; for (let i = 0; i < x.count; i += 3) { const a = x.getX(i + 1); x.setX(i + 1, x.getX(i + 2)); x.setX(i + 2, a); }
    }
    meshes.push({ part, geo });
  }
  const body = meshes.filter((m) => !m.part.prop), every = (fn) => { for (const { geo } of body) { const p = geo.attributes.position; for (let i = 0; i < p.count; i++) fn(v.fromBufferAttribute(p, i)); } };
  const box = () => { const b = new T.Box3(); every((p) => b.expandByPoint(p)); return b; };
  const move = (m) => { for (const { geo } of meshes) geo.applyMatrix4(m); };
  if (!body.length) return null;
  let b = box(), s = b.getSize(new V());
  if (s.z > s.y * 1.25 && s.z > s.x * .9) { move(new T.Matrix4().makeRotationX(-Math.PI / 2)); b = box(); s = b.getSize(new V()); }
  if (over) { move(new T.Matrix4().makeRotationX(Math.PI)); b = box(); s = b.getSize(new V()); }
  if (s.z > s.x * 1.2) { move(new T.Matrix4().makeRotationY(Math.PI / 2)); b = box(); s = b.getSize(new V()); }
  if (!(s.y > 0) || s.x > s.y * 1.35 || s.z > s.y * .75 || s.x < s.y * .22) return null;
  move(new T.Matrix4().makeScale(1 / s.y, 1 / s.y, 1 / s.y).multiply(new T.Matrix4().makeTranslation(0, -b.min.y, 0)));
  // Everything below is measured in body heights.
  let points = []; every((p) => points.push(p.clone()));
  const trunk = points.filter((p) => p.y > .5 && p.y < .75).map((p) => p.x).sort((a, c) => a - c), cx = trunk.length ? (trunk[0] + trunk.at(-1)) / 2 : 0;
  const low = points.filter((p) => p.y < .05), midX = Math.abs(cx) < .5 ? cx : 0, cz = middle(points.filter((p) => p.y > .5 && p.y < .7 && Math.abs(p.x - midX) > .035 && Math.abs(p.x - midX) < .08).map((p) => p.z));
  move(new T.Matrix4().makeTranslation(-midX, 0, -cz)); points = []; every((p) => points.push(p.clone()));
  const slice = (y, half, test = () => true) => points.filter((p) => Math.abs(p.y - y) < half && test(p));
  if (low.length < 8) return null;
  // The neck is the narrowest place between the chest and the top.
  let neck = 0, thin = Infinity, widest = 0;
  for (let y = .74; y < .915; y += .01) {
    const xs = slice(y, .012, (p) => Math.abs(p.x) < .16).map((p) => Math.abs(p.x)); if (xs.length < 4) continue;
    // Long hair can hide it, so heights where necks usually are count for more.
    const w = Math.max(...xs) + Math.abs(y - .84) * .7; if (w < thin) { thin = w; neck = y; }
  }
  for (const p of points) if (p.y > neck + .02) widest = Math.max(widest, Math.abs(p.x));
  if (!neck || thin > .13 || widest < .035) return null;
  const J = {}, top = neck - .035;
  for (const [side, k] of [["l", 1], ["r", -1]]) {
    const mine = points.filter((p) => p.x * k > 0), shoulder = new V(k * .098, top, middle(slice(top, .02, (p) => Math.abs(p.x) > .05 && Math.abs(p.x) < .1).map((p) => p.z)));
    const wide = Math.max(...mine.filter((p) => p.y > .33 && p.y < neck + .15).map((p) => p.x * k), 0), out = wide > .2;
    // Arms held away end at the widest point. Hanging arms end at the farthest one above the knees.
    const reach = mine.filter((p) => p.y > (out ? .33 : .4) && p.y < neck + .15 && p.x * k > .125), far = reach.map((p) => p.distanceTo(shoulder)).sort((a, c) => a - c), tip = mean(out ? reach.filter((p) => p.x * k > wide - .025) : reach.filter((p) => p.distanceTo(shoulder) > (far[Math.floor(far.length * .985)] ?? 0) * .97)), length = tip.distanceTo(shoulder);
    if (length < .25 || length > .62) return null;
    const way = tip.clone().sub(shoulder), along = (p) => p.clone().sub(shoulder).dot(way) / way.lengthSq();
    const at = (t) => { const ring = reach.filter((p) => Math.abs(along(p) - t) < .05 && p.clone().sub(shoulder).addScaledVector(way, -along(p)).length() < .09), line = shoulder.clone().addScaledVector(way, t); return ring.length > 3 ? mean([new T.Box3().setFromPoints(ring).getCenter(new V()), line]) : line; };
    J["upperarm_" + side] = shoulder; J["lowerarm_" + side] = at(.4); J["hand_" + side] = at(.755); J["tip_" + side] = tip;
    const foot = mine.filter((p) => p.y < .035), leg = (y) => { const ring = slice(y, .015, (p) => p.x * k > .004 && Math.abs(p.x) < .16); return ring.length > 3 ? new T.Box3().setFromPoints(ring).getCenter(new V()).setY(y) : null; };
    const ankle = leg(.075), knee = leg(.28); if (!ankle || !knee || foot.length < 4) return null;
    J["foot_" + side] = ankle.setY(.05); J["calf_" + side] = knee; J["thigh_" + side] = new V(k * .055, .5, knee.z * .5);
    const f = new T.Box3().setFromPoints(foot); J["toe_" + side] = [f.min.z - ankle.z, f.max.z - ankle.z];
  }
  if (Math.abs(J.tip_l.y - J.tip_r.y) > .22 || J.foot_l.x - J.foot_r.x < .035) return null;
  // Between the legs there has to be air, or it is a box and not a person.
  const legs = slice(.2, .02); if (legs.length && legs.filter((p) => Math.abs(p.x) < .006).length > legs.length * .15) return null;
  const front = J.toe_l[1] + J.toe_r[1], back = -(J.toe_l[0] + J.toe_r[0]), turned = back > front * 1.15;
  if (turned) {
    move(new T.Matrix4().makeRotationY(Math.PI));
    for (const k of ["upperarm", "lowerarm", "hand", "tip", "foot", "calf", "thigh"]) {
      const flip = (p) => new V(-p.x, p.y, -p.z), l = flip(J[k + "_r"]); J[k + "_r"] = flip(J[k + "_l"]); J[k + "_l"] = l;
    }
  }
  // Tails, capes and packs hang in the middle, so measure beside them.
  const spineZ = (y) => { const ring = slice(y, .02, (p) => Math.abs(p.x) > .035 && Math.abs(p.x) < .1).map((p) => p.z); return ring.length > 3 ? middle(ring) * (turned ? -1 : 1) * .7 : 0; };
  const put = (k, y) => (J[k] = new V(0, y, spineZ(y)));
  put("pelvis", .53); [.565, .61, .655, .7, .745].forEach((y, i) => put("spine_0" + (i + 1), y + (neck - .84) * (i + 1) / 6)); put("neck_01", neck - .01); put("head", neck + .035);
  for (const [s, k] of [["l", 1], ["r", -1]]) {
    J["clavicle_" + s] = new V(k * .02, top, J["upperarm_" + s].z);
    J["ball_" + s] = J["foot_" + s].clone().add(new V(0, -.03, .07));
  }
  const parent = { spine_01: "pelvis", neck_01: "spine_05", head: "neck_01" };
  for (let i = 2; i <= 5; i++) parent["spine_0" + i] = "spine_0" + (i - 1);
  for (const s of ["_l", "_r"]) Object.assign(parent, { ["clavicle" + s]: "spine_05", ["upperarm" + s]: "clavicle" + s, ["lowerarm" + s]: "upperarm" + s, ["hand" + s]: "lowerarm" + s, ["thigh" + s]: "pelvis", ["calf" + s]: "thigh" + s, ["foot" + s]: "calf" + s, ["ball" + s]: "foot" + s });
  const keys = ["pelvis", ...Object.keys(parent)].filter((k, i, a) => a.indexOf(k) === i), bones = new Map(keys.map((k) => { const o = new T.Bone(); o.name = k; o.userData.name = k; return [k, o]; }));
  const scene = new T.Group();
  for (const k of keys) { const up = bones.get(parent[k]); (up ?? scene).add(bones.get(k)); bones.get(k).position.copy(J[k]).sub(up ? J[parent[k]] : new V()); }
  scene.updateMatrixWorld(true);
  const list = keys.map((k) => bones.get(k)), skeleton = new T.Skeleton(list), id = (k) => keys.indexOf(k);
  // Each limb pulls on the skin near it. Arms, legs and body stay out of each other's way.
  const pulls = [];
  const pull = (kind, k, a, c) => pulls.push({ kind, side: k.endsWith("_l") ? 1 : k.endsWith("_r") ? -1 : 0, bone: id(k), line: new T.Line3(a, c) });
  ["pelvis", "spine_01", "spine_02", "spine_03", "spine_04", "spine_05", "neck_01", "head"].forEach((k, i, a) => pull("body", k, J[k], a[i + 1] ? J[a[i + 1]] : new V(0, 1, 0)));
  for (const s of ["_l", "_r"]) {
    pull("body", "clavicle" + s, J["clavicle" + s], J["upperarm" + s]);
    pull("arm", "upperarm" + s, J["upperarm" + s], J["lowerarm" + s]); pull("arm", "lowerarm" + s, J["lowerarm" + s], J["hand" + s]); pull("arm", "hand" + s, J["hand" + s], J["tip" + s]);
    pull("leg", "thigh" + s, J["thigh" + s], J["calf" + s]); pull("leg", "calf" + s, J["calf" + s], J["foot" + s]); pull("leg", "foot" + s, J["foot" + s], J["ball" + s]); pull("leg", "ball" + s, J["ball" + s], J["ball" + s].clone().add(new V(0, 0, .05)));
  }
  const near = new V(), parts = [];
  for (const { part, geo } of meshes) {
    const pos = geo.attributes.position, W = Array.from({ length: pos.count }, (_, i) => {
      v.fromBufferAttribute(pos, i); const got = new Map();
      if (v.y > neck + .045) return got.set(id("head"), 1);
      const side = v.x >= 0 ? "l" : "r", k = v.x >= 0 ? 1 : -1, S = J["upperarm_" + side], way = J["tip_" + side].clone().sub(S), t = v.clone().sub(S).dot(way) / way.lengthSq(), off = v.clone().sub(S).addScaledVector(way, -t).length();
      const arm = t > .08 && t < 1.12 && off < .1 && Math.abs(v.x) > .105, leg = v.y < .5 && !(arm && t > .3);
      const scored = [];
      for (const p of pulls) {
        if (p.side && p.kind !== "body" && p.side !== k) continue;
        if (p.kind === "arm" && !arm && !(Math.abs(v.x) > .085 && Math.abs(v.y - top) < .08)) continue;
        if (p.kind === "leg" && (!leg || arm && t > .3)) continue;
        if (p.kind === "body" && (arm && t > .16 || v.y < .44)) continue;
        scored.push([p.bone, p.line.closestPointToPoint(v, true, near).distanceTo(v)]);
      }
      if (!scored.length) return got.set(id("pelvis"), 1);
      const best = Math.min(...scored.map((x) => x[1]));
      for (const [bone, d] of scored) { const w = Math.max(0, 1 - (d - best) / .035) ** 2; if (w) got.set(bone, (got.get(bone) ?? 0) + w); }
      return got;
    });
    even(pos.array, geo.index?.array, W, null, 5);
    const ids = new Uint16Array(pos.count * 4), weights = new Float32Array(ids.length);
    W.forEach((w, i) => strongest(w).forEach(([bone, x], n) => { ids[i * 4 + n] = bone; weights[i * 4 + n] = x; }));
    geo.setAttribute("skinIndex", new T.BufferAttribute(ids, 4)); geo.setAttribute("skinWeight", new T.BufferAttribute(weights, 4));
    const mesh = new T.SkinnedMesh(geo, part.mesh.material); mesh.name = part.mesh.name; scene.add(mesh); mesh.bind(skeleton, new T.Matrix4());
    parts.push({ ...part, mesh, bone: null, loose: false });
  }
  scene.updateMatrixWorld(true);
  return { ...skin, gltf: { ...skin.gltf, scene }, parts, rigged: true };
}

// ---------- weights ----------
function strongest(w) {
  const four = [...w].sort((a, b) => b[1] - a[1]).slice(0, 4), sum = four.reduce((a, x) => a + x[1], 0) || 1;
  return four.map(([b, x]) => [b, x / sum]);
}
// Neighbours across texture seams, found by position.
function web(P, index) {
  const count = P.length / 3, spot = new Map(), weld = new Uint32Array(count);
  for (let i = 0; i < count; i++) { const k = Math.round(P[i * 3] * 2e4) + "," + Math.round(P[i * 3 + 1] * 2e4) + "," + Math.round(P[i * 3 + 2] * 2e4); if (!spot.has(k)) spot.set(k, i); weld[i] = spot.get(k); }
  const next = new Map(), link = (a, b) => { if (a === b) return; if (!next.has(a)) next.set(a, new Set()); next.get(a).add(b); };
  for (let i = 0, n = index?.length ?? count; i < n; i += 3) { const [a, b, c] = [0, 1, 2].map((k) => weld[index ? index[i + k] : i + k]); link(a, b); link(b, a); link(b, c); link(c, b); link(c, a); link(a, c); }
  return { weld, next };
}
function even(P, index, W, only, rounds, { weld, next } = web(P, index)) {
  for (let r = 0; r < rounds; r++) {
    const fresh = new Map();
    for (const [i, around] of next) {
      if (only && !only.has(i)) continue;
      const sum = new Map(), add = (w, k) => { for (const [b, x] of w) sum.set(b, (sum.get(b) ?? 0) + x * k); };
      add(new Map(strongest(W[i])), 1); for (const j of around) add(new Map(strongest(W[j])), 1.5 / around.size);
      fresh.set(i, new Map(strongest(sum)));
    }
    for (const [i, w] of fresh) W[i] = w;
  }
  for (let i = 0; i < W.length; i++) W[i] = W[weld[i]];
}
// Where the movement test saw stretching: loose bits like buttons follow one joint,
// and skin gets softer steps between joints.
export function calm(built, bad, round = 0) {
  built.groups.forEach((g, n) => {
    if (!bad[n]?.size) return;
    const net = g.web ??= web(g.P, g.index), { weld, next } = net, W = Array.from({ length: g.P.length / 3 }, (_, i) => { const m = new Map(); for (let k = 0; k < 4; k++) if (g.W[i * 4 + k]) m.set(g.J[i * 4 + k], (m.get(g.J[i * 4 + k]) ?? 0) + g.W[i * 4 + k]); return m; });
    const seen = new Set(), soft = new Set();
    for (const first of bad[n]) {
      const start = weld[first]; if (seen.has(start)) continue;
      const piece = [start], box = new T.Box3(), v = new V(); seen.add(start);
      for (let i = 0; i < piece.length; i++) { box.expandByPoint(v.fromArray(g.P, piece[i] * 3)); for (const j of next.get(piece[i]) ?? []) if (!seen.has(j)) { seen.add(j); piece.push(j); } }
      if (box.getSize(v).length() < .3) {
        const sum = new Map(); for (const i of piece) for (const [b, x] of W[i]) sum.set(b, (sum.get(b) ?? 0) + x);
        const joint = new Map([[strongest(sum)[0][0], 1]]); for (const i of piece) W[i] = joint;
      }
    }
    for (const i of bad[n]) soft.add(weld[i]);
    for (let r = 0; r < 3 + round * 2; r++) for (const i of [...soft]) for (const j of next.get(i) ?? []) soft.add(j);
    even(g.P, g.index, W, soft, 8 + round * 8, net);
    W.forEach((w, i) => { const s = strongest(w); for (let k = 0; k < 4; k++) { g.J[i * 4 + k] = s[k]?.[0] ?? 0; g.W[i * 4 + k] = s[k]?.[1] ?? 0; } });
  });
}

// Braids, tails and coats that hang through the floor get a little shorter.
// Returns false when it is the legs that sink.
const legs = /^(thigh|calf|foot|ball)_/;
export function shorten(built, { low, sink }) {
  const main = (g, i) => { let k = 0; for (let n = 1; n < 4; n++) if (g.W[i * 4 + n] > g.W[i * 4 + k]) k = n; let j = built.joints[g.J[i * 4 + k]]; while (j && !legs.test(j.key) && /^part/.test(j.key)) j = j.parent; return j?.key ?? ""; };
  let leg = 0, all = 0;
  built.groups.forEach((g, n) => { for (const i of low[n]) { all++; leg += legs.test(main(g, i)); } });
  if (!all || leg > all * .5) return false;
  const from = .75, by = sink + .02;
  built.groups.forEach((g, n) => {
    if (!low[n].size) return;
    // Only the hanging piece moves: it is joined to the points that sank.
    const { weld, next } = (g.web ??= web(g.P, g.index)), piece = new Set([...low[n]].map((i) => weld[i])), queue = [...piece];
    for (const i of queue) for (const j of next.get(i) ?? []) if (!piece.has(j) && g.P[j * 3 + 1] < from && !legs.test(main(g, j))) { piece.add(j); queue.push(j); }
    let bottom = from; for (const i of piece) bottom = Math.min(bottom, g.P[i * 3 + 1]);
    for (let i = 0; i < g.P.length / 3; i++) if (piece.has(weld[i]) && g.P[i * 3 + 1] < from) g.P[i * 3 + 1] += by * (from - g.P[i * 3 + 1]) / Math.max(.05, from - bottom);
    g.web = null;
  });
  return true;
}

// ---------- heavy meshes ----------
// Merges points that sit in the same tiny cell and face the same way.
export function lighten(built, limit) {
  const size = (g) => g.reduce((a, o) => a + o.index.length / 3, 0);
  if (size(built.groups) <= limit) return false;
  const whole = built.groups; let low = .0004, high = .03, best = null;
  for (let i = 0; i < 9; i++) { const cell = Math.sqrt(low * high), next = whole.map((o) => merge(o, cell)); if (size(next) <= limit) { best = next; high = cell; } else low = cell; }
  built.groups = best ?? whole.map((o) => merge(o, .03)); built.triangles = size(built.groups);
  return true;
}
function merge(o, cell) {
  const to = new Map(), map = new Uint32Array(o.P.length / 3), out = { ...o, web: undefined, P: [], N: [], UV: [], C: [], J: [], W: [], index: [] };
  for (let i = 0; i < map.length; i++) {
    const p = i * 3, u = i * 2, k = [o.P[p] / cell, o.P[p + 1] / cell, o.P[p + 2] / cell, o.N[p] * 1.4, o.N[p + 1] * 1.4, o.N[p + 2] * 1.4, o.UV[u] * 24, o.UV[u + 1] * 24].map(Math.round).join();
    if (!to.has(k)) { to.set(k, out.P.length / 3); for (const [a, n] of [["P", 3], ["N", 3], ["UV", 2], ["C", 3], ["J", 4], ["W", 4]]) for (let j = 0; j < n; j++) out[a].push(o[a][i * n + j]); }
    map[i] = to.get(k);
  }
  const had = new Set();
  for (let i = 0; i < o.index.length; i += 3) {
    const [a, b, c] = [map[o.index[i]], map[o.index[i + 1]], map[o.index[i + 2]]]; if (a === b || b === c || a === c) continue;
    const k = a < b && a < c ? a + "," + b + "," + c : b < c ? b + "," + c + "," + a : c + "," + a + "," + b; if (had.has(k)) continue;
    had.add(k); out.index.push(a, b, c);
  }
  return out;
}

// ---------- the repair loop ----------
// tools: { build(changes), test(built), hold } where build makes the skin with some
// settings changed and test measures how it moves. Stops at the first good result.
export async function repair(settings, tools, free = true) {
  const fixes = [], score = (r) => Math.max(0, r.stretch - .2) * 3 + Math.max(0, r.sink - .06) * 4 + Math.max(0, r.grip - .15) * 4;
  const attempt = async (change) => { const set = { ...settings, ...change }, built = await tools.build(set); return { set, built, result: await tools.test(built) }; };
  let best = await attempt({});
  const better = (next) => next && (next.result.ok || score(next.result) < score(best.result) * .8);
  const soften = async (one) => {
    let done = false;
    for (let round = 0; round < 4 && one.result.stretch >= .2; round++) {
      const before = one.result.stretch; calm(one.built, one.result.bad, round); one.result = await tools.test(one.built); done = true;
      if (one.result.stretch > before * .97 && round > 1) break;
    }
    return done;
  };
  // The person's own settings are only changed the first time, never after they move a slider.
  if (free && !best.result.ok) {
    const other = await attempt({ pose: !best.set.pose }).catch(() => null);
    if (better(other)) { best = other; fixes.push(best.set.pose ? "Used the pose saved in the file, because it moves better." : "Used the skeleton's resting pose, because it moves better."); }
  }
  const was = best.result.stretch;
  if (await soften(best) && best.result.stretch < was) fixes.push(best.result.stretch < .2 ? "Fixed skin that stretched when it moved." : "Calmed some of the stretching, but not all of it.");
  const deep = best.result.sink;
  for (let round = 0; round < 4 && best.result.sink >= .06 && shorten(best.built, best.result); round++) best.result = await tools.test(best.built);
  if (best.result.sink < deep) { await soften(best); fixes.push("Shortened a part that hung through the floor."); }
  if (free && best.result.sink >= .06) {
    const up = Math.min(.12, Math.ceil(best.result.sink * 100) / 100 - .04), next = await attempt({ pose: best.set.pose, lift: (best.set.lift ?? 0) + up });
    await soften(next); if (better(next)) { best = next; fixes.push("Raised it " + Math.round(up * 100) + " cm, because it sank into the floor."); }
  }
  if (free && best.result.grip >= .15) for (const k of [1.08, .92, 1.16]) {
    const next = await attempt({ pose: best.set.pose, lift: best.set.lift, size: (settings.size ?? 1) * k }); await soften(next);
    if (next.result.grip < .15 && better(next)) { best = next; fixes.push("Made it " + (k > 1 ? "bigger" : "smaller") + ", so the hands reach the pickaxe."); break; }
  }
  return { ...best, fixes };
}
