// The tools every character is made with: bodies, clothes, boots, straps and plates.
// Metres, standing on y = 0, facing +z, left hand at +x.
import { T } from "../forge/shapes.mjs";
import { GLTFLoader } from "/vendor/three/addons/loaders/GLTFLoader.js";
import { prepareSkin } from "/stride/outfits.mjs?v=82";
import { fit } from "/stride/roster.mjs";
import { slim } from "./slim.mjs";
export { T };
export const V = T.Vector3, M4 = T.Matrix4, v3 = (x, y, z) => new V(x, y, z);
export const { sin, cos, abs, min, max, PI, sqrt, hypot, exp, pow, floor, sign, atan2 } = Math;
export const clamp = (x, a = 0, b = 1) => min(b, max(a, x)), mix = (a, b, t) => a + (b - a) * t, smooth = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); }, bell = (x) => exp(-x * x);
export const curve = (...k) => (x) => { if (x <= k[0][0]) return k[0][1]; for (let i = 1; i < k.length; i++) if (x <= k[i][0]) { const a = k[max(0, i - 2)], b = k[i - 1], c = k[i], d = k[min(k.length - 1, i + 1)], h = c[0] - b[0], t = (x - b[0]) / h, m = (c[1] - a[1]) / (c[0] - a[0]) * h, n = (d[1] - b[1]) / (d[0] - b[0]) * h, q = t * t, r = q * t; return (2 * r - 3 * q + 1) * b[1] + (r - 2 * q + t) * m + (3 * q - 2 * r) * c[1] + (r - q) * n; } return k.at(-1)[1]; };
const Hh = (x, y, z) => { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 2147483647) | 0; n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967295; };
export const noise = (x, y = 0, z = 0) => { const a = floor(x), b = floor(y), c = floor(z); x -= a; y -= b; z -= c; const u = x * x * (3 - 2 * x), v = y * y * (3 - 2 * y), w = z * z * (3 - 2 * z), l = mix; return l(l(l(Hh(a, b, c), Hh(a + 1, b, c), u), l(Hh(a, b + 1, c), Hh(a + 1, b + 1, c), u), v), l(l(Hh(a, b, c + 1), Hh(a + 1, b, c + 1), u), l(Hh(a, b + 1, c + 1), Hh(a + 1, b + 1, c + 1), u), v), w) * 2 - 1; };
export const dice = (seed = 1) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
// Distances: capsule with two radii, soft join, soft cut, ellipsoid, rounded box.
export const cap = (p, a, b, ra, rb = ra) => { const bx = b.x - a.x, by = b.y - a.y, bz = b.z - a.z, t = clamp(((p.x - a.x) * bx + (p.y - a.y) * by + (p.z - a.z) * bz) / (bx * bx + by * by + bz * bz)); return hypot(p.x - a.x - bx * t, p.y - a.y - by * t, p.z - a.z - bz * t) - mix(ra, rb, t); };
export const sm = (a, b, k) => { const h = max(0, k - abs(a - b)) / k; return min(a, b) - h * h * k * .25; }, cut = (a, b, k) => -sm(-a, -b, k);
export const oval = (p, cx, cy, cz, rx, ry, rz) => { const x = p.x - cx, y = p.y - cy, z = p.z - cz, a = hypot(x / rx, y / ry, z / rz), b = hypot(x / rx / rx, y / ry / ry, z / rz / rz); return b ? a * (a - 1) / b : -min(rx, ry, rz); };
export const brick = (p, cx, cy, cz, w, h, d, r) => { const x = abs(p.x - cx) - w / 2 + r, y = abs(p.y - cy) - h / 2 + r, z = abs(p.z - cz) - d / 2 + r; return hypot(max(x, 0), max(y, 0), max(z, 0)) + min(max(x, y, z), 0) - r; };
const geo = (pos, ix, tag) => { const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); if (tag) g.setAttribute("tag", new T.Float32BufferAttribute(tag, 2)); g.setIndex(ix); if (!tag) return g; const s = g.toNonIndexed(); return s; };
// The skin of a distance function, as triangles.
export function net(x0, x1, y0, y1, z0, z1, step, sdf, slack = .0013) {
  const X = Math.ceil((x1 - x0) / step) + 1, Y = Math.ceil((y1 - y0) / step) + 1, Z = Math.ceil((z1 - z0) / step) + 1, F = new Float32Array(X * Y * Z), p = new V(), pos = [], ix = [];
  // Look at blocks first: most of them are nowhere near the surface.
  const G = 5, far = G * step * .87 * 1.9 + .010;
  for (let c = 0; c < Z; c += G) for (let b = 0; b < Y; b += G) for (let a = 0; a < X; a += G) { const d = sdf(p.set(x0 + (a + 2) * step, y0 + (b + 2) * step, z0 + (c + 2) * step)), skip = abs(d) > far; for (let k = c; k < min(Z, c + G); k++) for (let j = b; j < min(Y, b + G); j++) for (let i = a; i < min(X, a + G); i++) F[i + j * X + k * X * Y] = skip ? d : sdf(p.set(x0 + i * step, y0 + j * step, z0 + k * step)); }
  const id = new Int32Array(X * Y * Z).fill(-1), off = [0, 1, X, X + 1, X * Y, X * Y + 1, X * Y + X, X * Y + X + 1], E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]], e = step * .4;
  for (let k = 0; k < Z - 1; k++) for (let j = 0; j < Y - 1; j++) for (let i = 0; i < X - 1; i++) {
    const o = i + j * X + k * X * Y; let c = 0, sx = 0, sy = 0, sz = 0, neg = 0; for (const f of off) if (F[o + f] < 0) neg++; if (!neg || neg === 8) continue;
    for (const [a, b] of E) { const A = F[o + off[a]], B = F[o + off[b]]; if (A < 0 === B < 0) continue; const t = A / (A - B); c++; sx += mix(a & 1, b & 1, t); sy += mix(a >> 1 & 1, b >> 1 & 1, t); sz += mix(a >> 2, b >> 2, t); }
    let x = x0 + (i + sx / c) * step, y = y0 + (j + sy / c) * step, z = z0 + (k + sz / c) * step;
    for (let r = 0; r < 2; r++) { const d = sdf(p.set(x, y, z)), gx = sdf(p.set(x + e, y, z)) - sdf(p.set(x - e, y, z)), gy = sdf(p.set(x, y + e, z)) - sdf(p.set(x, y - e, z)), gz = sdf(p.set(x, y, z + e)) - sdf(p.set(x, y, z - e)), l = gx * gx + gy * gy + gz * gz; if (l < 1e-12) break; const m = clamp(d * 2 * e / l, -step / sqrt(l), step / sqrt(l)); x -= gx * m; y -= gy * m; z -= gz * m; }
    id[o] = pos.length / 3; pos.push(x, y, z);
  }
  const D = [1, X, X * Y]; for (let k = 1; k < Z - 1; k++) for (let j = 1; j < Y - 1; j++) for (let i = 1; i < X - 1; i++) { const o = i + j * X + k * X * Y; for (let d = 0; d < 3; d++) { const A = F[o] < 0; if (A === F[o + D[d]] < 0) continue; const a = D[(d + 1) % 3], b = D[(d + 2) % 3], q = [id[o], id[o - a], id[o - a - b], id[o - b]]; if (q.some((n) => n < 0)) continue; A ? ix.push(q[0], q[1], q[2], q[0], q[2], q[3]) : ix.push(q[0], q[2], q[1], q[0], q[3], q[2]); } }
  if (!ix.length) throw new Error("empty shape"); return slack ? geo(...slim(pos, ix, slack)) : geo(pos, ix);
}
// The same shape in both halves of the body, made once.
export const flip = (g) => { const h = (g.index ? g.toNonIndexed() : g.clone()).scale(-1, 1, 1); const p = h.attributes.position.array, t = h.attributes.tag?.array; for (let i = 0; i < p.length; i += 9) for (let k = 0; k < 3; k++) { const s = p[i + 3 + k]; p[i + 3 + k] = p[i + 6 + k]; p[i + 6 + k] = s; } if (t) for (let i = 0; i < t.length; i += 6) for (let k = 0; k < 2; k++) { const s = t[i + 2 + k]; t[i + 2 + k] = t[i + 4 + k]; t[i + 4 + k] = s; } return h; };
// A tube through points. r may change along it; flat squashes it, face sets its broad side.
export function tube(pts, r, { sides = 8, steps, closed = false, flat = 1, face, tip = false } = {}) {
  const c = new T.CatmullRomCurve3(pts, closed, "centripetal"), n = steps ?? (closed ? pts.length : pts.length - 1) * 4, fr = face ? null : c.computeFrenetFrames(n, closed), pos = [], ix = [], tag = [];
  for (let i = 0; i <= n; i++) {
    const u = i / n, p = c.getPointAt(closed && i === n ? 0 : u), R = max(typeof r === "function" ? r(u) : r, 1e-4); let N, B;
    if (face) { const t = c.getTangentAt(closed && i === n ? 0 : u); N = typeof face === "function" ? face(p, u) : face.clone(); N.addScaledVector(t, -N.dot(t)).normalize(); B = new V().crossVectors(t, N); } else { N = fr.normals[i]; B = fr.binormals[i]; }
    for (let k = 0; k <= sides; k++) { const a = k / sides * 2 * PI, q = p.clone().addScaledVector(B, cos(a) * R).addScaledVector(N, sin(a) * R * flat); pos.push(q.x, q.y, q.z); tag.push(k / sides, u); }
  }
  const W = sides + 1; for (let i = 0; i < n; i++) for (let k = 0; k < sides; k++) { const a = i * W + k; ix.push(a, a + W, a + 1, a + 1, a + W, a + W + 1); }
  if (!closed) for (const [i, u] of [[0, 0], [n, 1]]) { const p = c.getPointAt(u), m = pos.length / 3; pos.push(p.x, p.y, p.z); tag.push(.5, u); for (let k = 0; k < sides; k++) { const a = i * W + k; i ? ix.push(a, m, a + 1) : ix.push(a, a + 1, m); } }
  return geo(pos, ix, tag);
}
// A sheet with thickness. f(u, v) is its outer face; closed ones wrap in u.
export function plate(f, { nu = 20, nv = 10, closed = false, th = .007, core } = {}) {
  const W = nu + 1, H = nv + 1, P = [], a = new V(), b = new V(), pos = [], ix = [];
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) P.push(closed && i === nu ? P[j * W].clone() : f(i / nu, j / nv).clone());
  const N = P.map((p, k) => { const i = k % W, j = k / W | 0, l = closed ? (i === 0 ? nu - 1 : i - 1) : max(0, i - 1), r = closed ? (i === nu ? 1 : i + 1) : min(nu, i + 1), d = max(0, j - 1), u = min(nv, j + 1); a.subVectors(P[j * W + r], P[j * W + l]); b.subVectors(P[u * W + i], P[d * W + i]); const n = new V().crossVectors(a, b); if (n.lengthSq() < 1e-14) { const jj = j < nv / 2 ? j + 1 : j - 1; a.subVectors(P[jj * W + r], P[jj * W + l]); n.crossVectors(a, b); } return n.normalize(); });
  let facing = 0; const q = new V(); P.forEach((p, k) => { const j = k / W | 0; if (core) q.copy(core); else if (closed) { q.set(0, 0, 0); for (let i = 0; i < nu; i++) q.add(P[j * W + i]); q.divideScalar(nu); } else q.set(0, p.y, -.02); facing += a.subVectors(p, q).dot(N[k]); }); if (facing < 0) for (const n of N) n.negate();
  P.forEach((p) => pos.push(p.x, p.y, p.z)); const T0 = typeof th === "function" ? th : () => th; P.forEach((p, k) => { q.copy(p).addScaledVector(N[k], -T0((k % W) / nu, (k / W | 0) / nv)); pos.push(q.x, q.y, q.z); });
  const I = P.length, out = facing >= 0, quad = (A, B, C, D, o) => o ? ix.push(A, B, C, B, D, C) : ix.push(A, C, B, B, C, D);
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const o = j * W + i; quad(o, o + 1, o + W, o + W + 1, out); quad(I + o, I + o + 1, I + o + W, I + o + W + 1, !out); }
  for (let i = 0; i < nu; i++) { quad(I + i, I + i + 1, i, i + 1, out); const o = nv * W + i; quad(o, o + 1, I + o, I + o + 1, out); }
  if (!closed) for (let j = 0; j < nv; j++) { const l = j * W, r = l + nu; quad(l, l + W, I + l, I + l + W, out); quad(I + r, I + r + W, r, r + W, out); }
  return geo(pos, ix);
}
// A box with round edges.
export function block(w, h, d, r = .006, s = 5) {
  const g = new T.BoxGeometry(2, 2, 2, s, s, s), p = g.attributes.position, hs = [w / 2, h / 2, d / 2]; r = min(r, w / 2, h / 2, d / 2);
  const at = (t, H) => { const k = abs(t); return sign(t) * (k > .99 ? H : k > .5 ? H - r * .42 : k > .1 ? (H - r) * (s > 4 ? .45 : .5) : 0); }, q = new V(), c = new V();
  for (let i = 0; i < p.count; i++) { q.set(at(p.getX(i), hs[0]), at(p.getY(i), hs[1]), at(p.getZ(i), hs[2])); c.set(clamp(q.x, r - hs[0], hs[0] - r), clamp(q.y, r - hs[1], hs[1] - r), clamp(q.z, r - hs[2], hs[2] - r)); const l = q.distanceTo(c); if (l > 1e-6) q.sub(c).multiplyScalar(r / l).add(c); p.setXYZ(i, q.x, q.y, q.z); }
  g.deleteAttribute("uv"); g.deleteAttribute("normal"); return g;
}
export const lathe = (pts, n = 32) => new T.LatheGeometry(pts.map(([r, y]) => new T.Vector2(max(r, 0), y)), n);
export const ball = (r, n = 18) => new T.SphereGeometry(r, n, max(6, n * .6 | 0));
export const drum = (r0, r1, h, n = 20) => { const c = min(r0, r1, h) * .16; return lathe([[0, -h / 2], [r1 - c, -h / 2], [r1, -h / 2 + c], [r0, h / 2 - c], [r0 - c, h / 2], [0, h / 2]], n); };
export const hoop = (r, t, n = 30, m = 8, arc = 2 * PI) => new T.TorusGeometry(r, t, m, n, arc);
export const cone = (r, h, n = 8) => new T.ConeGeometry(r, h, n);
export const extrude = (pts, d, bevel = .002) => { const s = new T.Shape(); pts.forEach(([x, y], i) => i ? s.lineTo(x, y) : s.moveTo(x, y)); s.closePath(); return new T.ExtrudeGeometry(s, { depth: max(d - bevel * 2, .0004), bevelEnabled: true, bevelSize: bevel, bevelOffset: -bevel, bevelThickness: bevel, bevelSegments: 1, curveSegments: 4 }).translate(0, 0, -d / 2 + bevel); };
export const star = (n, R, r) => Array.from({ length: n * 2 }, (_, i) => { const a = i / n * PI, k = i % 2 ? r : R; return [sin(a) * k, cos(a) * k]; });
// Put a shape somewhere: z of the shape faces n, y stays as upright as it can.
export const seat = (p, n, up = v3(0, 1, 0), turn = 0, s = 1) => { const z = n.clone().normalize(), x = new V().crossVectors(up, z).normalize(), y = new V().crossVectors(z, x); return new M4().makeBasis(x, y, z).multiply(new M4().makeRotationZ(turn)).scale(typeof s === "number" ? v3(s, s, s) : v3(...s)).setPosition(p); };
export const aim = (p, dir, s = [1, 1, 1]) => new M4().compose(p, new T.Quaternion().setFromUnitVectors(v3(0, 1, 0), dir.clone().normalize()), v3(...s));
export const put = (g, m) => g.clone().applyMatrix4(m);

// Half widths and depths of the trunk, per size of body.
const trunks = {
  slim: { w: [[.86, .140], [.93, .150], [1.00, .134], [1.07, .118], [1.13, .121], [1.20, .136], [1.28, .146], [1.34, .140], [1.40, .106], [1.44, .074], [1.48, .058]], d: [[.86, .104], [.93, .110], [1.00, .098], [1.07, .088], [1.13, .095], [1.20, .112], [1.26, .117], [1.34, .100], [1.40, .082], [1.44, .066], [1.48, .056]], arm: [.053, .042, .030], leg: [.088, .062, .034], neck: .046 },
  mid: { w: [[.86, .134], [.95, .143], [1.02, .134], [1.08, .136], [1.18, .160], [1.28, .177], [1.34, .168], [1.40, .126], [1.44, .090], [1.48, .070]], d: [[.86, .104], [.95, .108], [1.02, .102], [1.08, .104], [1.18, .122], [1.28, .135], [1.34, .124], [1.40, .100], [1.44, .080], [1.48, .066]], arm: [.062, .049, .034], leg: [.086, .062, .036], neck: .055 },
  big: { w: [[.86, .152], [.95, .168], [1.02, .172], [1.08, .176], [1.18, .196], [1.28, .212], [1.34, .200], [1.40, .150], [1.44, .108], [1.48, .084]], d: [[.86, .122], [.95, .136], [1.02, .142], [1.08, .144], [1.18, .150], [1.28, .158], [1.34, .144], [1.40, .116], [1.44, .092], [1.48, .078]], arm: [.080, .064, .043], leg: [.104, .076, .044], neck: .068 },
};
// Cloth behind the shins is pushed along when a foot kicks back.
export const kick = (p, w, most = .45) => { const s = smooth(.64, .34, p.y) * smooth(.03, -.10, p.z) * most, l = smooth(-.09, .09, p.x); return s < .01 ? w : [...w.map(([n, x]) => [n, x * (1 - s)]), ["calf_l", s * l], ["calf_r", s * (1 - l)]]; };
let rigged;
export async function body(add, build = "mid") {
  rigged ||= prepareSkin((await new GLTFLoader().loadAsync("/stride/ramirez.glb")).scene, "ramirez");
  const hold = new T.Group(), { clone } = await import("/vendor/three/addons/utils/SkeletonUtils.js"); hold.add(clone(rigged)); hold.updateMatrixWorld(true);
  const J = fit(hold.getObjectByProperty("isSkinnedMesh", true).skeleton.bones, build), at = (n) => J.get(n).getWorldPosition(new V()), K = trunks[build], cw = curve(...K.w), cd = curve(...K.d), cz = curve([.88, -.006], [1.1, -.012], [1.3, -.024], [1.48, -.026]);
  const one = (...n) => { const w = n.length === 1 ? [[n[0], 1]] : n; return () => w; };
  const limb = (A, B, s) => { const d = B.clone().sub(A), L = d.length(); d.normalize(); const Z = v3(0, 0, 1).addScaledVector(d, -d.z).normalize(), X = new V().crossVectors(d, Z).normalize(); if (X.x * s < 0) X.negate(); return { A, B, L, d, X, Z, out: (a) => X.clone().multiplyScalar(sin(a)).addScaledVector(Z, cos(a)), at: (t, a = 0, r = 0) => A.clone().addScaledVector(d, t * L).addScaledVector(X, sin(a) * r).addScaledVector(Z, cos(a) * r) }; };
  const sides = ["l", "r"].map((k) => { const s = k === "l" ? 1 : -1, A = at("upperarm_" + k), E = at("lowerarm_" + k), W = at("hand_" + k), H = at("thigh_" + k), N = at("calf_" + k), F = at("foot_" + k), Bl = at("ball_" + k); return { k, s, A, E, W, H, N, F, Bl, T: H.clone().lerp(N, .2), ua: limb(A, E, s), la: limb(E, W, s), th: limb(H, N, s), ca: limb(N, F, s) }; });
  const seg = [["pelvis", "pelvis", "spine_01", .10], ["spine_01", "spine_01", "spine_02", .10], ["spine_02", "spine_02", "spine_03", .10], ["spine_03", "spine_03", "spine_04", .10], ["spine_04", "spine_04", "spine_05", .10], ["spine_05", "spine_05", "neck_01", .10], ["neck_01", "neck_01", "head", .04]];
  for (const k of ["l", "r"]) seg.push(["clavicle_" + k, "clavicle_" + k, "upperarm_" + k, .04], ["upperarm_" + k, "upperarm_" + k, "lowerarm_" + k, .05], ["lowerarm_" + k, "lowerarm_" + k, "hand_" + k, .04], ["thigh_" + k, "thigh_" + k, "calf_" + k, .08], ["calf_" + k, "calf_" + k, "foot_" + k, .05], ["foot_" + k, "foot_" + k, "ball_" + k, .04]);
  const S = seg.map(([n, a, b, r]) => [n, at(a), at(b), r]);
  // Every point follows the bones it is closest to.
  const bodyW = (p) => { const w = S.filter(([n]) => !(p.x > .03 && n.endsWith("_r")) && !(p.x < -.03 && n.endsWith("_l"))).map(([n, a, b, r]) => [n, cap(p, a, b, r, r)]), lo = min(...w.map((q) => q[1])); return w.map(([n, d]) => [n, exp(-(d - lo) / .016)]); };
  // A spot on the trunk: height, angle from the front, metres outside the skin.
  const ring = (y, a, o = 0) => { const x = sin(a), z = cos(a), n = 2.4, k = pow(pow(abs(x), n) + pow(abs(z), n), -1 / n); return v3((cw(y) + o) * x * k, y, cz(y) + (cd(y) + o) * z * k); };
  const ringN = (y, a) => { const t = ring(y, a + .02).sub(ring(y, a - .02)); return v3(t.z, 0, -t.x).normalize().multiplyScalar(-1).multiplyScalar(-1); };
  const torso = (p, g = 0, y0 = .87, y1 = 1.46) => { const y = clamp(p.y, .86, 1.48), q = typeof g === "function" ? g(y, p) : g, w = cw(y) + q, d = cd(y) + q, zz = p.z - cz(y), n = 2.4, k = pow(pow(abs(p.x) / w, n) + pow(abs(zz) / d, n), 1 / n); return max((k - 1) * min(w, d) * 1.02, p.y - y1, y0 - p.y); };
  const B = { build, K, at, one, limb, sides, bodyW, ring, ringN, torso, cw, cd, cz };
  // Creases gather at elbows, knees and wherever cloth is bunched.
  const bunch = (p, A, L, k = 1) => { const t = p.clone().sub(A).dot(L.d); return .0050 * k * sin(t * 135 + 2.2 * noise(p.x * 30, p.y * 30, p.z * 30)) * bell(t / .075); };
  const ripple = (p, k) => k * .0042 * noise(p.x * 21 + 3, p.y * 13, p.z * 21);
  B.pants = (m, { hip = .006, thigh = 0, knee = .012, hem = .012, end = .9, top = 1.0, folds = 1, step = .0125, low, o } = {}) => { const [a, b, c] = K.leg, g = net(-.32, .32, low ?? (end < .5 ? .28 : .05), top + .03, -.25, .24, step, (p) => { let d = torso(p, hip, .855, top); for (const q of sides) { if (p.x * q.s < -.06) continue; d = sm(d, cap(p, q.T, q.N, a + thigh, b + knee) - folds * bunch(p, q.N, q.th), .05); if (end > 0) d = sm(d, cap(p, q.N, q.N.clone().lerp(q.F, end), b + knee, c + hem + .014) - folds * (bunch(p, q.N, q.ca) + bunch(p, q.N.clone().lerp(q.F, end), q.ca, .9)), .02); } return d - ripple(p, folds); }); add(m, g, bodyW, o); return g; };
  B.top = (m, { g = .010, y0 = .93, y1 = 1.45, upper = .012, elbow = .012, cuff = .012, sleeve = 1.9, folds = 1, step = .0115, puff = 0, cutaway, neck = .02, o } = {}) => {
    const [a, b, c] = K.arm, gg = typeof g === "function" ? g : (y) => g + puff * sqrt(abs(sin(y * PI / .078))), W = sides[0].W.x + .12;
    const shape = net(-W, W, min(y0 - .03, sleeve > 1 ? sides[0].W.y - .05 : sleeve > .6 ? 1.06 : 9), y1 + .05, -.29, .27, step, (p) => { let d = torso(p, gg, y0, y1); if (sleeve > 0) for (const q of sides) { if (p.x * q.s < 0) continue; const e = min(sleeve, 1), t = q.A.clone().lerp(q.E, e), u = p.clone().sub(q.A).dot(q.ua.d), pf = puff ? puff * 1.1 * sqrt(abs(sin(u * PI / .072))) : 0; d = sm(d, cap(p, q.A, t, a + upper + pf, mix(a, b, e) + mix(upper, elbow, e) + pf) - folds * bunch(p, q.E, q.ua), .035); if (sleeve > 1) { const f = sleeve - 1, x = p.clone().sub(q.E).dot(q.la.d), pg = puff ? puff * sqrt(abs(sin(x * PI / .066))) : 0; d = sm(d, cap(p, q.E, q.E.clone().lerp(q.W, f), b + elbow + pg, mix(b, c, f) + cuff + pg) - folds * (bunch(p, q.E, q.la) + bunch(p, q.E.clone().lerp(q.W, f), q.la, .7)), .02); } } d -= ripple(p, folds); if (neck) d = max(d, neck - cap(p, v3(0, 1.36, -.02), v3(0, 1.6, -.02), K.neck - .004)); if (cutaway) d = max(d, cutaway(p)); return d; });
    add(m, shape, bodyW, o); return shape; };
  B.skin = (m, { arms = true, neck = true, chest = false } = {}) => { const [a, b, c] = K.arm;
    if (chest) add(m, net(-.24, .24, 1.0, 1.47, -.20, .18, .0125, (p) => { let d = torso(p, -.003, 1.02, 1.45); for (const q of sides) if (p.x * q.s > 0) d = sm(d, cap(p, q.A, q.A.clone().lerp(q.E, .3), a, a), .03); for (const s of [1, -1]) d = sm(d, oval(p, s * cw(1.27) * .46, 1.270, cd(1.27) * .58 - .02, cw(1.27) * .44, .056, .058), .02); return d; }), bodyW);
    if (arms) for (const q of sides) { const mus = (t, x, k) => .008 * k * bell((t - x) / .22); add(m, plate((u, v) => { const t = v * 1.0, L = q.ua, g = u * 2 * PI; return L.at(t, g * q.s, mix(a, b, t) + mus(t, .5, 1) * (.4 + .9 * max(0, cos(g)))); }, { nu: 18, nv: 12, closed: true, th: .012 }), bodyW); add(m, plate((u, v) => { const t = v * 1.02, g = u * 2 * PI; return q.la.at(t, g * q.s, mix(b, c, smooth(0, 1, t)) + mus(t, .28, .9)); }, { nu: 18, nv: 12, closed: true, th: .012 }), bodyW); add(m, put(ball(b * .99, 16), new M4().setPosition(q.E)), bodyW); }
    if (neck) add(m, plate((u, v) => { const g = u * 2 * PI, r = K.neck * mix(1.32, 1, smooth(0, .4, v)) * (1 + .03 * cos(g * 2)); return v3(sin(g) * r, mix(1.385, 1.545, v), mix(-.034, -.016, v) + cos(g) * r); }, { nu: 24, nv: 10, closed: true, th: .02 }), (p) => { const t = smooth(1.42, 1.53, p.y), l = smooth(1.40, 1.44, p.y); return [["spine_05", 1 - l], ["neck_01", l * (1 - t)], ["head", t]]; }); };
  // Hands, bare or gloved. fingers = false leaves out the glove's finger tips.
  B.hands = (m, { fat = 1, only, o, step = .0068, claws } = {}) => { for (const q of sides) { if (only && only !== q.k) continue; const { k, W } = q, hb = "hand_" + k, F = ["index", "middle", "ring", "pinky", "thumb"].map((n, i) => { const j = [1, 2, 3].map((x) => at(n + "_0" + x + "_" + k)); return { n, r: [.0110, .0114, .0109, .0096, .0128][i] * fat, j: [...j, j[2].clone().add(j[2].clone().sub(j[1]).normalize().multiplyScalar(.020))] }; }), meta = ["index", "middle", "ring", "pinky"].map((n) => [at(n + "_metacarpal_" + k), at(n + "_01_" + k)]), w0 = W.clone().addScaledVector(q.la.d, -.045);
      const box = new T.Box3().setFromPoints([w0, W, ...F.flatMap((f) => f.j)]).expandByScalar(.034 * fat), fs = F.flatMap(({ n, j }) => [1, 2, 3].map((i) => [n + "_0" + i + "_" + k, j[i - 1], j[i]]));
      add(m, net(box.min.x, box.max.x, box.min.y, box.max.y, box.min.z, box.max.z, step, (p) => { let d = cap(p, w0, W, .029 * fat, .028 * fat); for (const [a, b] of meta) d = sm(d, cap(p, a, b, .0168 * fat, .0148 * fat), .016); d = sm(d, cap(p, W, F[4].j[1], .0185 * fat, .0138 * fat), .016); for (const { r, j } of F) d = sm(d, min(cap(p, j[0], j[1], r * 1.1, r), cap(p, j[1], j[2], r * 1.06, r * .95), cap(p, j[2], j[3], r * .98, r * .74)), .005); return d; }, .0007), (p) => { let h = cap(p, w0, W, .02, .02); for (const [a, b] of meta) h = min(h, cap(p, a, b, .01, .008)); const w = [[hb, h], ...fs.map(([n, a, b]) => [n, cap(p, a, b, .008, .008)])], lo = min(...w.map((x) => x[1])); return w.map(([n, d]) => [n, exp(-(d - lo) / .003)]); }, { sharp: 1.2, ...o });
      if (claws) for (const { n, j, r } of F) { const d = j[3].clone().sub(j[2]).normalize(); add(claws, put(cone(r * .62, .026, 7), aim(j[3].clone().addScaledVector(d, .008), d)), one(n + "_03_" + k)); } } };
  // Plates over the back of the hand and knuckles.
  B.back = (q) => { const { k, s, W } = q, across = at("index_01_" + k).sub(at("pinky_01_" + k)).normalize(), n = new V().crossVectors(across, q.la.d).normalize().multiplyScalar(s); return { across, n, mid: W.clone().lerp(at("middle_01_" + k), .55), knuckle: at("middle_01_" + k) }; };
  // Boots: shaft, foot, sole with tread, toe cap, laces.
  B.boots = (m, sole, { fat = 1, shaft = .30, wide = .010, lace, toe, cuff, step = .0092, o, tread = true, tongue } = {}) => { for (const q of sides) { const { k, s, F, Bl, ca } = q, f = fat, c = K.leg[2], heel = v3(F.x, .052 * f, F.z - .026), tip = v3(Bl.x + .010 * s, .040 * f, Bl.z + .070), mid = v3(Bl.x, .050 * f, Bl.z + .004), ank = v3(F.x, F.y + .03, F.z + .004), w = (p) => { const t = smooth(Bl.z - .02, Bl.z + .03, p.z), u = smooth(.13, .20, p.y); return [["ball_" + k, t * (1 - u)], ["foot_" + k, (1 - t) * (1 - u)], ["calf_" + k, u]]; }, high = ca.at(1 - shaft / ca.L, 0, 0);
      const foot = (p) => { let d = sm(cap(p, heel, mid, .045 * f, .048 * f), cap(p, mid, tip, .046 * f, .031 * f), .02); d = sm(d, cap(p, ank, mid, .050 * f, .036 * f), .035); return d; };
      const upper = (p) => { let d = foot(p); if (shaft > .02) d = sm(d, max(cap(p, F, high, c + wide + .006, mix(c, K.leg[1], shaft / ca.L) + wide), p.clone().sub(high).dot(ca.d) * -1), .03) - .0022 * sin(p.y * 150 + noise(p.x * 40, p.y * 20, p.z * 40)) * bell((p.y - .15) / .05); return max(d, .020 - p.y); };
      add(m, net(F.x - .10 * f, F.x + .11 * f, 0, max(.20, high.y + .06), F.z - .11 * f, Bl.z + .13 * f, step, upper), w, o);
      add(sole, net(F.x - .10 * f, F.x + .11 * f, -.012, .06, F.z - .11 * f, Bl.z + .13 * f, .0082, (p) => { let d = foot(v3(p.x, max(p.y, .046), p.z)) - .0065; const y = tread ? .0025 + .0045 * smooth(-.2, .2, sin(p.z * 260)) * (abs(p.z - F.z - .045) < .02 ? 0 : 1) + (abs(p.z - F.z - .05) < .022 ? .008 : 0) : .002; return max(d, p.y - .030, y - p.y); }), w);
      const top = (z, x) => { const p = v3(Bl.x * smooth(F.z, Bl.z, z) + F.x * (1 - smooth(F.z, Bl.z, z)) + x, .20, z); for (let i = 0; i < 30; i++) { const d = upper(p); if (d < .0005) break; p.y -= max(d * .7, .0006); } return p; };
      if (toe) add(toe, net(Bl.x - .07 * f, Bl.x + .08 * f, .02, .10 * f, Bl.z + .02, Bl.z + .13 * f, .0078, (p) => max(foot(p) - .0045, Bl.z + .052 + .10 * pow(p.x - Bl.x, 2) / .06 - p.z, .029 - p.y)), w);
      if (lace) { const rows = 5; for (let i = 0; i < rows; i++) { const z = Bl.z + .020 - i * .0165, wd = .019 * f, pts = [-1, -.5, 0, .5, 1].map((t) => top(z + (i % 2 ? .003 : -.003) * t, t * wd).add(v3(0, .0022, .001))); add(lace, tube(pts, .0030, { sides: 6, steps: 8, flat: .7 }), w); } const b = top(Bl.z - .052, 0).add(v3(0, .005, .003)); for (const x of [1, -1]) add(lace, tube([b, b.clone().add(v3(.020 * x, .010, .008)), b.clone().add(v3(.027 * x, -.004, .012)), b], .0024, { sides: 5, steps: 10 }), w); }
      if (cuff) add(cuff, plate((u, v) => ca.at(1 - shaft / ca.L + mix(-.02, .075, v), u * 2 * PI * s, mix(c, K.leg[1], shaft / ca.L) + wide + .010 + .004 * sin(v * PI)), { nu: 24, nv: 5, closed: true, th: .010 }), one("calf_" + k)); } };
  // Things worn round the trunk.
  B.belt = (m, { y = .985, w = .040, o = .018, buckle, th = .007, tilt = 0, a0 = 0 } = {}) => { const W = one(["pelvis", .8], ["spine_01", .2]); add(m, plate((u, v) => { const a = u * 2 * PI + PI; return ring(y + (v - .5) * w + tilt * sin(a), a, o + .0025 * sin(v * PI)); }, { nu: 48, nv: 4, closed: true, th }), W); if (buckle) { const p = ring(y + tilt * sin(a0), a0, o + .006), n = v3(sin(a0), 0, cos(a0)); add(buckle, put(block(w * 1.35, w * 1.22, .010, .004), seat(p, n)), W); add(m, put(block(w * .85, w * .72, .004, .002), seat(p.clone().addScaledVector(n, .0055), n)), W); add(buckle, put(block(w * .12, w * .62, .006, .002), seat(p.clone().addScaledVector(n, .008), n)), W); } };
  B.spot = (y, a, o = .02) => { const p = ring(y, a, o), n = v3(sin(a) * cd(y), 0, cos(a) * cw(y)).normalize(); return { p, n }; };
  B.pouch = (m, { y = .95, a = 1, w = .06, h = .07, d = .034, o = .022, stud, flap = true, weigh } = {}) => { const { p, n } = B.spot(y, a, o + d / 2), W = weigh || one(["pelvis", .85], [a > 0 ? "thigh_l" : "thigh_r", .15]), m4 = seat(p, n); add(m, put(block(w, h, d, .009), m4), W); if (flap) add(m, put(block(w * 1.07, h * .44, d * 1.12, .008), m4.clone().multiply(new M4().makeTranslation(0, h * .30, .002))), W); if (stud) add(stud, put(ball(.0052, 10), m4.clone().multiply(new M4().makeTranslation(0, h * .14, d * .56 + .002))), W); };
  // A strap that lies on the trunk through [height, angle] points.
  B.strap = (m, pts, { w = .03, o = .018, th = .006, weigh = bodyW, closed = false, n = 36 } = {}) => { const c = new T.CatmullRomCurve3(pts.map(([y, a]) => v3(y * 4, a, 0)), closed, "centripetal"); add(m, plate((u, v) => { const p = c.getPointAt(closed && u === 1 ? 0 : u), t = c.getTangentAt(closed && u === 1 ? 0 : u), y = p.x / 4, dy = t.x / 4, da = t.y * .15, l = hypot(dy, da) || 1, k = (v - .5) * w; return ring(clamp(y - k * da / l, .86, 1.48), p.y + k * dy / l / .15, o + .002 * sin(v * PI)); }, { nu: n, nv: 3, th, closed }), weigh); };
  // A wrap round an arm or leg: L is the limb, t0..t1 along it.
  B.band = (m, L, t0, t1, r, { th = .007, nu = 26, nv = 5, a0 = 0, a1 = 2 * PI, bulge = 0, weigh, shape, o } = {}) => { const closed = a1 - a0 > 6.2, s = L.X.x > 0 ? 1 : -1; add(m, plate((u, v) => { const a = mix(a0, a1, u), rr = typeof r === "function" ? r(v, a) : r; return L.at(mix(t0, t1, v), a, rr + bulge * sin(v * PI) + (shape ? shape(u, v) : 0)); }, { nu, nv, closed, th, core: closed ? undefined : L.at((t0 + t1) / 2) }), weigh, o); };
  // Skirts, coat tails and aprons. a0..a1 is the part they cover.
  B.skirt = (m, { y0 = .99, y1 = .60, flare = .08, o = .018, a0 = 0, a1 = 2 * PI, th = .007, waves = 0, wave = .012, nv = 14, nu = 44, back = 0, hip = 0, k = .55, hem, w } = {}) => { const closed = a1 - a0 > 6.2, hang = w || ((p) => { const rear = smooth(.02, -.08, p.z), t = smooth(y0 - .03, mix(.62, .74, rear), p.y) * mix(k, Math.max(k, .8), rear), e = mix(.07, .10, rear), l = smooth(-e, e, p.x); return kick(p, [["pelvis", 1 - t], ["thigh_l", t * l], ["thigh_r", t * (1 - l)]]); }); add(m, plate((u, v) => { const a = mix(a0, a1, u), y = mix(y0, y1 + (hem ? hem(a) : 0), v), p = ring(max(y, .88), a, o + hip * smooth(0, .16, v) * smooth(.75, .3, v) + flare * pow(v, 1.15) + wave * waves * 0 + (waves ? wave * v * sin(a * waves) : 0)); p.y = y; p.z -= back * v * v; return p; }, { nu, nv, closed, th, core: closed ? undefined : v3(0, (y0 + y1) / 2, -.02) }), hang); return hang; };
  // Knee pads, elbow pads and shin guards share one curved shape.
  B.pad = (m, L, t, r, { w = 1.0, h = .13, bulge = .022, th = .010, a = 0, weigh, pinch = .25, o } = {}) => add(m, plate((u, v) => { const x = (u - .5) * 2, y = (v - .5) * 2, k = 1 - pinch * y * y; return L.at(t + y * h / 2 / L.L, a + x * w * k, r + bulge * (1 - .55 * x * x) * (1 - .6 * y * y)); }, { nu: 14, nv: 10, th, core: L.at(t) }), weigh, o);
  B.shoulder = (m, q, { size = 1, layers = 1, th = .010, len = .13, drop = .055, tilt = 0, flareUp = 0, o } = {}) => { const W = one(["clavicle_" + q.k, .4], ["upperarm_" + q.k, .6]); for (let i = layers - 1; i >= 0; i--) add(m, plate((u, v) => { const x = (u - .5) * 2, a = PI / 2 + x * (1.45 - .12 * i), t0 = (-.05 + i * drop) , r = (K.arm[0] + .030 + i * .007) * size; const k = v * PI * .5; return q.A.clone().addScaledVector(q.ua.d, -r * .55 * cos(k) + t0 * 0 + i * drop + sin(k) * len * .62 - .010).addScaledVector(q.ua.X, sin(a) * r * sin(k * .92 + .10) * 1.0).addScaledVector(q.ua.Z, cos(a) * r * 1.12 * sin(k * .92 + .10)).add(v3(0, tilt + flareUp * v * v * (1 - x * x), 0)); }, { nu: 20, nv: 9, th, core: q.A.clone().addScaledVector(q.ua.d, .02) }), W, o); };
  return B;
}
