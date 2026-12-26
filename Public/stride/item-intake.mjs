// Turns a downloaded model into a pickaxe, a back bling or a glider: finds how it
// should be held or worn, sizes it, and hands it to pack() like a skin.
import * as T from "/vendor/three/three.module.min.js";
import { SkinError } from "./skin-intake.mjs?v=141";
import { lighten } from "./skin-repair.mjs?v=2";
const V = T.Vector3, M = T.Matrix4, { PI, abs, max, min, hypot } = Math;
export const kinds = {
  skin: { name: "Skin", what: "skin" },
  tool: { name: "Pickaxe", what: "pickaxe", limit: 2e4 },
  pack: { name: "Back bling", what: "back bling", limit: 2e4 },
  glider: { name: "Glider", what: "glider", limit: 4e4 },
};
// The middle of a pickaxe's handle, and the height between both hands.
const hold = new V(.013, -.359, .07);
const words = [["glider", /\b(glider|umbrella|parachute|paraglider|hang ?glider)\b/], ["tool", /\b(pick ?axe|harvesting|axe|scythe|hammer|crowbar|wand|sword|katana|shovel|mace|staff)\b/], ["pack", /\b(back ?bling|back ?pack|jet ?pack|cape|shield|bag)\b/]];
const sure = [/\bglider\b/, /\b(pick ?axe|harvesting tool)\b/, /\bback ?(bling|pack)\b/];

// person: whether the file has somebody who can walk. Returns a kind.
export function guess(model, file, person) {
  const text = (model.credit.title + " " + file).toLowerCase().replace(/[_\-.]+/g, " ");
  for (const [i, pattern] of sure.entries()) if (pattern.test(text)) return words[i][0];
  if (person) return "skin";
  for (const [kind, pattern] of words) if (pattern.test(text)) return kind;
  // Long and thin is a pickaxe, however it lies in the file.
  const { box, groups } = gather(model, new Set()), points = sample(groups), stand = upright(longest(points)), long = span(points.map((p) => p.clone().applyMatrix4(stand))).getSize(new V());
  const s = box.getSize(new V()), [, b, c] = s.toArray().sort((p, q) => q - p);
  return long.y > max(long.x, long.z) * 1.9 ? "tool" : c < b * .5 && s.y === c ? "glider" : "pack";
}

function gather({ parts }, hidden) {
  const groups = new Map(), v = new V(), n = new V(), box = new T.Box3();
  for (const { i: id, mesh } of parts) {
    if (hidden.has(id)) continue;
    const g = mesh.geometry, count = g.attributes.position.count, nor = !mesh.isSkinnedMesh && g.attributes.normal, P = new Float32Array(count * 3), N = new Float32Array(count * 3), turn = new T.Matrix3().getNormalMatrix(mesh.matrixWorld);
    for (let i = 0; i < count; i++) {
      mesh.getVertexPosition(i, v).applyMatrix4(mesh.matrixWorld).toArray(P, i * 3); box.expandByPoint(v);
      if (nor) n.fromBufferAttribute(nor, i).applyMatrix3(turn).normalize().toArray(N, i * 3);
    }
    const index = g.index ? Array.from(g.index.array) : Array.from({ length: count }, (_, i) => i);
    if (mesh.matrixWorld.determinant() < 0) for (let i = 0; i < index.length; i += 3) [index[i + 1], index[i + 2]] = [index[i + 2], index[i + 1]];
    if (!nor) { const t = new T.BufferGeometry(); t.setAttribute("position", new T.BufferAttribute(P, 3)); t.setIndex(index); t.computeVertexNormals(); N.set(t.attributes.normal.array); }
    const mats = [mesh.material].flat(), runs = mats.length > 1 ? g.groups : [{ start: 0, count: index.length, materialIndex: 0 }], t = new T.Vector2();
    for (const run of runs) {
      const material = mats[run.materialIndex]; if (!material) continue;
      if (!groups.has(material)) groups.set(material, { material, P: [], N: [], UV: [], C: [], J: [], W: [], index: [] });
      const o = groups.get(material), base = o.P.length / 3, map = material.map ?? material.emissiveMap, uv = g.attributes[map?.channel ? "uv" + map.channel : "uv"], col = g.attributes.color;
      map?.updateMatrix();
      for (const q of P) o.P.push(q); for (const q of N) o.N.push(q);
      for (let i = 0; i < count; i++) {
        if (uv) { t.fromBufferAttribute(uv, i); if (map) t.applyMatrix3(map.matrix); }
        o.UV.push(t.x, t.y); o.J.push(0, 0, 0, 0); o.W.push(1, 0, 0, 0);
        o.C.push(...(col ? [col.getX(i), col.getY(i), col.getZ(i)] : [1, 1, 1]));
      }
      for (let i = run.start; i < min(index.length, run.start + run.count); i++) o.index.push(index[i] + base);
      o.painted ||= !!col;
    }
  }
  if (!groups.size) throw new SkinError("Every part is hidden. Turn at least one back on.");
  return { groups: [...groups.values()], box };
}
// Points spread evenly over the surface, so detailed spots don't count double.
function sample(groups) {
  const tris = [], a = new V(), b = new V(), c = new V(); let area = 0;
  for (const g of groups) for (let i = 0; i < g.index.length; i += 3) {
    a.fromArray(g.P, g.index[i] * 3); b.fromArray(g.P, g.index[i + 1] * 3); c.fromArray(g.P, g.index[i + 2] * 3);
    const size = b.clone().sub(a).cross(c.clone().sub(a)).length(); if (size > 0) { area += size; tris.push([a.clone(), b.clone(), c.clone(), size]); }
  }
  if (!area) throw new SkinError("There is no surface to show in this file.");
  const out = []; let owed = 0, s = 1;
  const random = () => ((s = Math.imul(s, 48271) % 2147483647), abs(s) / 2147483647);
  for (const [p, q, r, size] of tris) for (owed += size / area * 6000; owed >= 1; owed--) { let u = random(), w = random(); if (u + w > 1) { u = 1 - u; w = 1 - w; } out.push(p.clone().addScaledVector(q.clone().sub(p), u).addScaledVector(r.clone().sub(p), w)); }
  return out;
}
const middle = (list) => list.sort((a, b) => a - b)[list.length >> 1] ?? 0;
function longest(points) {
  const m = points.reduce((a, p) => a.add(p), new V()).divideScalar(points.length), k = [0, 0, 0, 0, 0, 0];
  for (const p of points) { const x = p.x - m.x, y = p.y - m.y, z = p.z - m.z; k[0] += x * x; k[1] += x * y; k[2] += x * z; k[3] += y * y; k[4] += y * z; k[5] += z * z; }
  let d = new V(.3, 1, .2); for (let i = 0; i < 60; i++) d = new V(k[0] * d.x + k[1] * d.y + k[2] * d.z, k[1] * d.x + k[3] * d.y + k[4] * d.z, k[2] * d.x + k[4] * d.y + k[5] * d.z).normalize();
  return d;
}
const upright = (axis) => new M().makeRotationFromQuaternion(new T.Quaternion().setFromUnitVectors(axis, new V(0, 1, 0)));
const span = (points) => new T.Box3().setFromPoints(points);

// Which way up and around a pickaxe goes. The handle ends up on the y axis with
// its end at 0, and the blade points at +z.
function grip(points, flip) {
  let turn = upright(longest(points)), list = points.map((p) => p.clone().applyMatrix4(turn)), b = span(list), tall = b.max.y - b.min.y;
  // The blade is the wider end.
  const wide = (from, to) => { const part = list.filter((p) => p.y >= b.min.y + tall * from && p.y <= b.min.y + tall * to); if (!part.length) return 0; const x = middle(part.map((p) => p.x)), z = middle(part.map((p) => p.z)); return part.reduce((a, p) => a + hypot(p.x - x, p.z - z), 0) / part.length * Math.sqrt(part.length); };
  if ((wide(0, .35) > wide(.65, 1)) !== !!flip) { turn = new M().makeRotationX(PI).multiply(turn); list = points.map((p) => p.clone().applyMatrix4(turn)); b = span(list); }
  // Follow the handle itself: a heavy blade pulls the long line off it.
  let handle = null;
  for (let round = 0; round < 4; round++) {
    tall = b.max.y - b.min.y;
    const at = (from, to) => { const part = list.filter((p) => p.y >= b.min.y + tall * from && p.y <= b.min.y + tall * to); if (part.length < 8) return null; const c = new V(middle(part.map((p) => p.x)), middle(part.map((p) => p.y)), middle(part.map((p) => p.z))); c.slim = middle(part.map((p) => hypot(p.x - c.x, p.z - c.z))) / tall; return c; };
    const low = at(.04, .24), high = at(.26, .48);
    if (!low || !high || low.slim > .07 || high.slim > .07) break;
    handle = low;
    const lean = high.clone().sub(low).normalize(); if (lean.y < .8) break;
    turn = upright(lean).multiply(turn); list = points.map((p) => p.clone().applyMatrix4(turn)); b = span(list);
    handle = at(.1, .48) ?? low; tall = b.max.y - b.min.y;
  }
  const c = handle ?? b.getCenter(new V()), top = list.filter((p) => p.y > b.min.y + (b.max.y - b.min.y) * .55);
  let xx = 0, xz = 0, zz = 0; for (const p of top) { const x = p.x - c.x, z = p.z - c.z; xx += x * x; xz += x * z; zz += z * z; }
  let way = -.5 * Math.atan2(2 * xz, xx - zz) + PI / 2;
  const spin = (a) => new M().makeRotationY(a), reach = (a) => { let lo = 0, hi = 0; for (const p of top) { const z = -(p.x - c.x) * Math.sin(a) + (p.z - c.z) * Math.cos(a); lo = min(lo, z); hi = max(hi, z); } return [lo, hi]; };
  let [lo, hi] = reach(way), [l2, h2] = reach(way + PI / 2); if (h2 - l2 > hi - lo) { way += PI / 2; [lo, hi] = [l2, h2]; }
  if (-lo > hi) way += PI;
  return { matrix: spin(way).multiply(new M().makeTranslation(-c.x, -b.min.y, -c.z)).multiply(turn), length: b.max.y - b.min.y, slim: !!handle };
}

export function buildItem(model, kind, fix = {}) {
  const { turn = 0, tilt = 0, size = 1, lift = 0, out = 0, flip = false, ride = false, hidden = new Set() } = fix, { groups } = gather(model, hidden);
  const points = sample(groups), rad = PI / 180, spin = new M().makeRotationY(turn * rad), lean = new M().makeRotationX(tilt * rad), whole = new M(), info = {};
  if (kind === "tool") {
    const g = grip(points, flip), k = 1.2 / g.length;
    info.slim = g.slim;
    // Turns and leans happen around the hands, so the handle stays in them.
    whole.makeTranslation(hold.x, hold.y + lift, hold.z + out).multiply(spin).multiply(lean).multiply(new M().makeScale(size, size, size)).multiply(new M().makeTranslation(0, -.72 - hold.y, 0)).multiply(new M().makeScale(k, k, k)).multiply(g.matrix);
  } else {
    // Back bling shows its front to whoever is behind you, and glider files face backwards.
    const set = new M().makeRotationY(PI).multiply(spin).multiply(lean).multiply(new M().makeRotationZ(flip ? PI : 0));
    const b = span(points.map((p) => p.clone().applyMatrix4(set))), s = b.getSize(new V()), c = b.getCenter(new V());
    let k, spot;
    if (kind === "pack") {
      k = (s.x > s.y * 1.5 ? .8 : s.y > s.x * 1.6 ? .62 : .46) / max(s.x, s.y, s.z) * size;
      // Its inside rests against the back, however thick it is.
      spot = new V(-c.x * k, -c.y * k + lift, .1 - b.max.z * k - out);
    } else {
      k = min(2.4 / max(s.x, s.z), 1.7 / s.y) * size;
      // Hands close around the lowest bar, or the legs go around the top.
      spot = ride ? new V(-c.x * k, .86 - b.max.y * k - .5 + lift, -c.z * k + out) : new V(-c.x * k, -b.min.y * k + 1.84 - 2.1 + lift, -c.z * k + .1 + out);
    }
    whole.makeTranslation(spot.x, spot.y, spot.z).multiply(new M().makeScale(k, k, k)).multiply(set);
  }
  const v = new V(), nm = new T.Matrix3().getNormalMatrix(whole), box = new T.Box3();
  for (const g of groups) for (let i = 0; i < g.P.length; i += 3) {
    v.fromArray(g.P, i).applyMatrix4(whole).toArray(g.P, i); box.expandByPoint(v);
    v.fromArray(g.N, i).applyMatrix3(nm).normalize().toArray(g.N, i);
  }
  const triangles = groups.reduce((n, g) => n + g.index.length / 3, 0), built = { kind, joints: [], groups, triangles, before: triangles, left: [], added: [], box, extras: kind === "glider" ? { ride } : {}, ...info };
  built.lighter = lighten(built, kinds[kind].limit);
  if (kind === "tool") built.grip = held(groups);
  return built;
}
// How far the hands are from something to hold on to.
function held(groups) {
  let worst = 0;
  for (const y of [hold.y - .151, hold.y + .151]) {
    let near = Infinity;
    for (const p of sample(groups)) if (abs(p.y - y) < .05) near = min(near, hypot(p.x - hold.x, p.z - hold.z));
    worst = max(worst, near);
  }
  return worst;
}
