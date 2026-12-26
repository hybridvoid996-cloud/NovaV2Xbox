// Shapes for the workshop. Guns point along +z, up is +y, thickness is x.
import * as T from "/vendor/three/three.module.min.js";
export { T };
export const { PI, sin, cos, abs, min, max, sqrt, atan2 } = Math;
// Round the corners of an outline: [z, y] or [z, y, radius].
function rounded(points, r, Kind = T.Shape) {
  const s = new Kind(), n = points.length;
  points.forEach((p, i) => {
    const a = points[(i + n - 1) % n], b = points[(i + 1) % n], q = p[2] ?? r, la = Math.hypot(a[0] - p[0], a[1] - p[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1]), k = min(q, la * .48, lb * .48);
    const s1 = [p[0] + (a[0] - p[0]) / la * k, p[1] + (a[1] - p[1]) / la * k], s2 = [p[0] + (b[0] - p[0]) / lb * k, p[1] + (b[1] - p[1]) / lb * k];
    if (i) s.lineTo(...s1); else s.moveTo(...s1);
    if (k > 1e-4) s.quadraticCurveTo(p[0], p[1], ...s2);
  });
  s.closePath(); return s;
}
const area = (p) => p.reduce((n, a, i) => { const b = p[(i + 1) % p.length]; return n + a[0] * b[1] - b[0] * a[1]; }, 0);
// A part cut from a side view, with holes. `w` is its full thickness.
export function plate(points, w, { r = .006, b = .004, holes = [], x = 0, seg = 3 } = {}) {
  const shape = rounded(area(points) < 0 ? [...points].reverse() : points, r); b = min(b, w * .45);
  for (const h of holes) shape.holes.push(typeof h[0] === "number" ? new T.Path().absarc(h[0], h[1], h[2], 0, PI * 2, true) : rounded(area(h) > 0 ? [...h].reverse() : h, .004, T.Path));
  return new T.ExtrudeGeometry(shape, { depth: w - b * 2, bevelEnabled: b > 0, bevelSize: b, bevelOffset: -b, bevelThickness: b, bevelSegments: 1, curveSegments: seg }).translate(0, 0, -w / 2 + b).rotateY(-PI / 2).translate(x, 0, 0);
}
export const box = (z0, z1, y0, y1, w, o) => plate([[z0, y0], [z1, y0], [z1, y1], [z0, y1]], w, o);
// Turned on a lathe along z: [z, radius] pairs.
export function turned(points, { y = 0, x = 0, n = 24, open = false } = {}) {
  const p = open ? points : [[points[0][0], 0], ...points, [points.at(-1)[0], 0]];
  return new T.LatheGeometry(p.map(([z, r]) => new T.Vector2(max(r, 0), z)), n).rotateX(PI / 2).translate(x, y, 0);
}
export const rod = (z0, z1, r, o = {}) => { const c = min(r * .25, .004); return turned([[z0, r - c], [z0 + c, r], [z1 - c, r], [z1, r - c]], o); };
// The same, but standing across (x) or up (y).
export const pin = (z, y, r, w, o = {}) => rod(-w / 2, w / 2, r, { n: 16, ...o }).rotateY(PI / 2).translate(o.at || 0, y, z);
export const post = (z, y0, y1, r, o = {}) => rod(y0, y1, r, { n: 16, ...o }).rotateX(-PI / 2).translate(o.at || 0, 0, z);
// Skin over rings: [z, y, half width, half height, angle, squareness]. Angle 0
// for something that runs along z, PI / 2 for something that hangs down.
export function loft(rings, { n = 20, steps = 4 } = {}) {
  const at = (i) => rings[max(0, min(rings.length - 1, i))], full = [], pos = [], idx = [];
  for (let i = 0; i < rings.length - 1; i++) for (let k = 0; k < steps; k++) {
    const t = k / steps, [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    full.push([0, 1, 2, 3, 4, 5].map((j) => { const f = (q) => q[j] ?? (j === 5 ? 2.4 : 0); return .5 * (2 * f(b) + (f(c) - f(a)) * t + (2 * f(a) - 5 * f(b) + 4 * f(c) - f(d)) * t * t + (3 * f(b) - f(a) - 3 * f(c) + f(d)) * t * t * t); }));
  }
  full.push([0, 1, 2, 3, 4, 5].map((j) => at(rings.length - 1)[j] ?? (j === 5 ? 2.4 : 0)));
  const soft = (r, k, push) => { const q = [...r]; q[2] *= k; q[3] *= k; const s = push; q[0] += s * -cos(q[4]) ; q[1] += s * sin(q[4]) * 1; return q; };
  const L = full.length; full[0] = soft(full[0], .92, 0); full[L - 1] = soft(full[L - 1], .92, 0);
  for (const [z, y, w, h, a, p] of full) for (let i = 0; i < n; i++) {
    const t = i / n * PI * 2, c = cos(t), s = sin(t), u = Math.sign(c) * abs(c) ** (2 / p) * w, v = Math.sign(s) * abs(s) ** (2 / p) * h;
    pos.push(u, y + v * cos(a), z + v * sin(a));
  }
  for (let j = 0; j < L - 1; j++) for (let i = 0; i < n; i++) { const a = j * n + i, b = j * n + (i + 1) % n; idx.push(a, b, a + n, b, b + n, a + n); }
  for (const j of [0, L - 1]) { const m = pos.length / 3; pos.push(0, full[j][1], full[j][0]); for (let i = 0; i < n; i++) { const a = j * n + i, b = j * n + (i + 1) % n; j ? idx.push(a, b, m) : idx.push(b, a, m); } }
  const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); return g;
}
// Wire, hose or rope through points [x, y, z].
export const hose = (points, r, { n = 8, steps = points.length * 7, closed = false } = {}) => new T.TubeGeometry(new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)), closed), steps, r, n, closed);
export const ring = (z, r, t, { y = 0, x = 0, n = 28, m = 8 } = {}) => new T.TorusGeometry(r, t, m, n).translate(x, y, z);
export const ball = (x, y, z, r, s = [1, 1, 1], n = 16) => new T.SphereGeometry(r, n, max(6, n * .7 | 0)).scale(...s).translate(x, y, z);
export const mirror = (g) => g.clone().scale(-1, 1, 1);
export const move = (g, x, y, z) => g.clone().translate(x, y, z);
// A cap screw on a side wall: the head and the hex hole in it.
export function screw(add, m, z, y, x, r = .007) {
  for (const s of [1, -1]) { add(m, rod(0, .005, r, { n: 14 }).rotateY(PI / 2 * s).translate(s * x, y, z)); add(m.dark || m, new T.CylinderGeometry(r * .5, r * .5, .001, 6).rotateZ(PI / 2).translate(s * (x + .0052), y, z)); }
}
// A sight rail with its teeth.
export function rail(add, m, z0, z1, y, w = .036, step = .019) {
  add(m, box(z0, z1, y, y + .008, w * .72, { b: .001, r: .001 }));
  for (let z = z0 + .001; z + step * .55 < z1; z += step) add(m, plate([[z, y + .007], [z + step * .55, y + .007], [z + step * .55, y + .017], [z, y + .017]], w, { b: .0025, r: .001 }));
}
export function trigger(add, m, guardMat, z, y, { w = .02, size = 1 } = {}) {
  const k = size, o = [[z - .052 * k, y + .012], [z + .05 * k, y + .012], [z + .052 * k, y - .03 * k, .018], [z + .02 * k, y - .056 * k, .018], [z - .03 * k, y - .056 * k, .018], [z - .055 * k, y - .03 * k, .014]];
  add(guardMat, plate(o, w, { r: .012, b: .003, seg: 5, holes: [[[z - .044 * k, y + .006], [z + .042 * k, y + .006], [z + .043 * k, y - .027 * k, .014], [z + .016 * k, y - .048 * k, .014], [z - .026 * k, y - .048 * k, .014], [z - .046 * k, y - .027 * k, .01]]] }));
  add(m, plate([[z - .012, y + .014], [z + .006, y + .014], [z + .001, y - .008, .01], [z + .009, y - .033 * k, .004], [z + .001, y - .036 * k, .004], [z - .010, y - .012, .012]], w * .5, { b: .002, r: .008, seg: 5 }));
}
export function scope(add, { tube, metal, glass, dark }, z0, z1, y, r) {
  const L = z1 - z0, k = r * 1.55;
  add(tube, turned([[z0, k * .86], [z0 + .008, k * .95], [z0 + L * .16, k * .95], [z0 + L * .24, r], [z0 + L * .68, r], [z0 + L * .8, k], [z1 - .01, k * 1.02], [z1, k * .96]], { y, n: 28 }));
  add(dark, turned([[z0 + .012, k], [z0 + .016, k * 1.04], [z0 + L * .12, k * 1.04], [z0 + L * .13, k]], { y, n: 28 }), { pat: "ribsA", scale: 26 });
  for (const [z, s] of [[z0, -1], [z1, 1]]) { add(dark, ring(z, k * .84, k * .13, { y })); add(glass, new T.SphereGeometry(k * .8, 20, 8, 0, PI * 2, 0, PI / 2).scale(1, .14, 1).rotateX(s * PI / 2).translate(0, y, z - s * .003), { lens: 1 }); }
  const m = z0 + L * .46; add(dark, box(m - .02, m + .02, y - r * 1.1, y + r * 1.15, r * 2.3, { b: .004 }));
  add(metal, post(m, y + r, y + r * 2.1, r * .62, { n: 18 }), { pat: "ribsY", scale: 40 }); add(metal, pin(m, y, r * .6, r * 1.2, { at: r * 1.6, n: 18 }), { pat: "ribsA", scale: 20 }); add(tube, pin(m, y, r * .5, r * .9, { at: -r * 1.5, n: 18 }));
}
export function ringMount(add, m, z, y, r, base) {
  add(m, turned([[z - .012, r * 1.02], [z - .011, r * 1.2], [z + .011, r * 1.2], [z + .012, r * 1.02]], { y, n: 24 })); add(m, box(z - .012, z + .012, base, y - r * .8, r * 1.1, { b: .002 })); screw(add, m, z, y - r * .95, r * .55, .0055);
}
