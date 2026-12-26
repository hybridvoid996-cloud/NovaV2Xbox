// Season 1 battle pass pickaxes, back bling and gliders, all built in code.
// heist.mjs and originals.mjs paint them.
import * as T from "/vendor/three/three.module.min.js";
import { finish } from "./originals.mjs?v=141";
import { tick } from "./galehart.mjs?v=6";

const { PI, sin, cos, sqrt, abs, max } = Math, V = T.Vector3;
const hex = (c) => new T.Color(c);
const at = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1) => new T.Matrix4().compose(new V(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), typeof s === "number" ? new V(s, s, s) : new V(...s));
const cyl = (r0, r1, h, n = 20, open = false) => new T.CylinderGeometry(r0, r1, h, n, 1, open);
const ball = (r, w = 20, h = 14) => new T.SphereGeometry(r, w, h), ring = (r, t, n = 40, m = 10, arc = PI * 2) => new T.TorusGeometry(r, t, m, n, arc);
const lathe = (rows, n = 32) => new T.LatheGeometry(rows.map(([r, y]) => new T.Vector2(r, y)), n);
const pipe = (points, r, n = 24, m = 8) => new T.TubeGeometry(new T.CatmullRomCurve3(points.map((p) => new V(...p))), n, r, m);
// A box with rounded edges.
function block(w, h, d, r = .02) {
  const s = new T.Shape(), x = w / 2 - r, y = h / 2 - r;
  s.absarc(x, y, r, 0, PI / 2); s.absarc(-x, y, r, PI / 2, PI); s.absarc(-x, -y, r, PI, PI * 1.5); s.absarc(x, -y, r, PI * 1.5, PI * 2);
  const b = Math.min(r, d / 2) * .6;
  return new T.ExtrudeGeometry(s, { depth: d - 2 * b, bevelEnabled: true, bevelSize: b, bevelOffset: -b, bevelThickness: b, bevelSegments: 3, curveSegments: 5 }).translate(0, 0, -d / 2 + b);
}
const rough = { gloss: .32, matte: .72, metal: .28, gold: .26, jelly: .12, screen: .14, light: .4, cloth: .85, canopy: .6, dish: .34 };
// Collects shapes and joins the ones that share a surface.
function bench() {
  const bins = new Map();
  return {
    add(kind, color, geometry, matrix = at(), uv = [3, 0]) {
      const g = geometry.index ? geometry.toNonIndexed() : geometry.clone(), n = g.attributes.position.count, c = hex(color), tint = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) tint.set([c.r, c.g, c.b], i * 3);
      if (uv) { const a = new Float32Array(n * 2); for (let i = 0; i < n; i++) a.set(uv, i * 2); g.setAttribute("uv", new T.BufferAttribute(a, 2)); }
      g.setAttribute("color", new T.BufferAttribute(tint, 3)); g.applyMatrix4(matrix);
      if (!bins.has(kind)) bins.set(kind, []);
      bins.get(kind).push(g); return this;
    },
    done() {
      const group = new T.Group();
      for (const [kind, list] of bins) {
        const n = list.reduce((a, g) => a + g.attributes.position.count, 0), out = new T.BufferGeometry();
        for (const [name, size] of [["position", 3], ["normal", 3], ["color", 3], ["uv", 2]]) {
          const a = new Float32Array(n * size); let o = 0;
          for (const g of list) { a.set(g.attributes[name].array, o); o += g.attributes[name].array.length; }
          out.setAttribute(name, new T.BufferAttribute(a, size));
        }
        out.computeBoundingSphere();
        const m = new T.MeshStandardMaterial({ name: kind, vertexColors: true, roughness: rough[kind] ?? .6, metalness: kind === "gold" || kind === "metal" ? .45 : 0, side: kind === "canopy" || kind === "dish" || kind === "leaf" ? T.DoubleSide : T.FrontSide });
        const mesh = new T.Mesh(out, m); mesh.castShadow = true; group.add(mesh);
      }
      return finish("goods", group);
    },
  };
}
// Built once, then every player gets a light copy that shares it.
const made = new Map();
const once = (id, build) => (...a) => { if (!made.has(id)) made.set(id, build(...a)); const g = made.get(id).clone(); g.traverse((o) => { if (o.isMesh) o.onBeforeRender = tick; }); return g; };
export { V, hex, at, cyl, ball, ring, lathe, pipe, block, bench, once, stand, shaft, bulge, taper, back, strap, rigged, bar };
const ink = "#191722", gold = "#ecb03a", pale = "#ffd670", steel = "#8a90a6", tv = "#f48a2a", cream = "#ece0c6", navy = "#27305a", red = "#ce362c", teal = "#3cd6c4", lemon = "#ffd640", orange = "#ff7024";
// The handle stands on one line, and the head turns to face whoever is looking.
const stand = (group) => { const g = new T.Group(); group.rotation.y = 1.35; group.position.set(.013, 0, .07); g.add(group); return g; };
function shaft(b, top, r, { kind = "gloss", color = ink, tape = orange, end = -.74 } = {}) {
  b.add(kind, color, cyl(r * .92, r, top - end, 18), at(0, (top + end) / 2)).add("gloss", tape, lathe([[0, -.02], [r * 1.5, -.018], [r * 1.62, 0], [r * 1.5, .018], [0, .02]]), at(0, end));
  for (let i = 0; i < 9; i++) b.add("matte", i % 2 ? tape : ink, cyl(r * 1.16, r * 1.16, .036, 18), at(0, -.60 + i * .0375));
}
const rabbitEars = once("rabbit-ears", () => {
  const b = bench(), y = .345;
  shaft(b, .22, .019, { kind: "metal", color: steel });
  b.add("gloss", ink, cyl(.045, .026, .07), at(0, y - .165)).add("gloss", tv, block(.34, .27, .17, .036), at(0, y), [1, 0]);
  for (const s of [1, -1]) {
    b.add("gloss", ink, block(.232, .212, .012, .03), at(-.032 * s, y, s * .083)).add("screen", "#0a0e16", bulge(.200, .180), at(-.032 * s, y, s * .090, 0, s > 0 ? 0 : PI), null);
    for (const [k, r] of [[.062, .020], [.006, .016]]) b.add("metal", "#c4c8d4", cyl(r, r, .024), at(.128 * s, y + k, s * .090, PI / 2));
    for (let i = 0; i < 4; i++) b.add("gloss", ink, new T.BoxGeometry(.036, .006, .01), at(.128 * s, y - .040 - i * .016, s * .086));
    // Two aerials bent out and down, sharpened like picks.
    const p = [[.04 * s, y + .13, 0], [.13 * s, y + .235, 0], [.27 * s, y + .235, 0], [.385 * s, y + .10, 0], [.425 * s, y - .06, 0]];
    b.add("metal", "#c4c8d4", taper(p, .025, .006));
    b.add("gloss", tv, ball(.026), at(.13 * s, y + .235, 0));
  }
  b.add("gloss", ink, ball(.062), at(0, y + .125, 0, 0, 0, 0, [1.3, .7, .9]));
  return stand(b.done());
});
function bulge(w, h) {
  const g = new T.PlaneGeometry(2, 2, 14, 12), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setXYZ(i, x * sqrt(1 - y * y * .2) * w / 2, y * sqrt(1 - x * x * .2) * h / 2, .014 * (1 - x * x) * (1 - y * y)); }
  g.computeVertexNormals(); return g;
}
function taper(points, r0, r1, n = 30, m = 10) {
  const g = pipe(points, 1, n, m), p = g.attributes.position, c = new T.CatmullRomCurve3(points.map((q) => new V(...q))), q = new V(), o = new V();
  for (let i = 0; i <= n; i++) { c.getPointAt(i / n, o); for (let j = 0; j <= m; j++) { const k = i * (m + 1) + j; q.fromBufferAttribute(p, k).sub(o).multiplyScalar(r0 + (r1 - r0) * i / n).add(o); p.setXYZ(k, q.x, q.y, q.z); } }
  return g;
}
const lidBasher = once("lid-basher", () => {
  const b = bench(), y = .36, face = at(0, y, 0, PI / 2);
  shaft(b, .52, .021, { kind: "matte", color: "#9a6a3c", tape: red });
  // The lid, a little bent from work.
  const lid = lathe([[0, .040], [.05, .040], [.058, .032], [.120, .030], [.128, .038], [.140, .038], [.148, .028], [.205, .018], [.213, .026], [.226, .024], [.236, .004], [.252, -.006], [.256, -.022], [.244, -.024], [.226, -.012], [.12, .004], [0, .010]], 56), p = lid.attributes.position;
  for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getX(i), p.getZ(i)), r = Math.hypot(p.getX(i), p.getZ(i)); p.setY(i, p.getY(i) + (.022 * sin(a * 2 + .6) + .012 * sin(a * 5)) * (r / .25) ** 3); }
  lid.computeVertexNormals();
  b.add("metal", "#b9c0ce", lid, at(0, y, .026, PI / 2)).add("metal", "#aab1c0", lid, at(0, y, -.026, -PI / 2));
  for (const s of [1, -1]) {
    b.add("metal", "#5c6276", pipe([[-.085, y, s * .06], [-.075, y, s * .125], [.075, y, s * .125], [.085, y, s * .06]], .013)).add("metal", "#5c6276", ring(.134, .008, 56), at(0, y, s * .064)).add("metal", "#5c6276", ring(.222, .009, 56), at(0, y, s * .050));
    b.add("matte", red, cyl(.021, .021, .105, 14), at(0, y, s * .125, 0, 0, PI / 2));
  }
  for (let i = 0; i < 3; i++) b.add("metal", "#5c6276", cyl(.030, .030, .012, 20), at(0, .10 - i * .05));
  // A banana skin that never quite came off.
  for (const [a, l] of [[-.5, .13], [.3, .15], [1.1, .11]]) b.add("matte", lemon, taper([[.13, y + .235, .02], [.13 + sin(a) * l * .6, y + .245, .07], [.13 + sin(a) * l, y + .235 - l * .7, .085]], .024, .006, 12, 6));
  b.add("matte", "#6b4a22", cyl(.008, .012, .04, 8), at(.13, y + .262, .02, .3));
  return stand(b.done());
});
const glubMallet = once("glub-mallet", () => {
  const b = bench(), y = .36;
  shaft(b, .28, .021, { color: navy, tape: orange });
  const drum = lathe([[0, -.21], [.09, -.21], [.122, -.196], [.132, -.17], [.128, 0], [.132, .17], [.122, .196], [.09, .21], [0, .21]], 40);
  b.add("jelly", teal, drum, at(0, y, 0, 0, 0, PI / 2), [1, 0]);
  for (const s of [1, -1]) {
    b.add("gloss", orange, ring(.133, .015, 48), at(s * .165, y, 0, 0, PI / 2)).add("gloss", lemon, lathe([[0, 0], [.088, 0], [.096, .006], [.090, .020], [0, .026]]), at(s * .206, y, 0, 0, 0, -s * PI / 2));
    b.add("gloss", ink, ring(.137, .007, 48), at(s * .030, y, 0, 0, PI / 2));
    // It smiles from both sides.
    for (const e of [1, -1]) b.add("gloss", "#f4f8ff", ball(.028), at(e * .062, y + .022, s * .120, 0, 0, 0, [.9, 1.15, .6])).add("gloss", "#0c1830", ball(.014), at(e * .062 + .006, y + .022, s * .1345, 0, 0, 0, [1, 1.2, .6]));
    b.add("gloss", "#0c1830", ring(.024, .005, 20, 8, PI), at(0, y - .016, s * .130, 0, 0, PI));
  }
  for (const [x, z, r] of [[-.10, .05, .03], [.02, -.06, .036], [.11, .03, .026]]) b.add("jelly", teal, taper([[x, y - .11, z], [x, y - .16, z], [x + .004, y - .215, z]], r, r * .55, 10, 10), at(), [1, 0]).add("jelly", teal, ball(r * .72), at(x + .004, y - .225, z), [1, 0]);
  b.add("gloss", ink, cyl(.046, .036, .07), at(0, y - .150)).add("gloss", orange, ring(.045, .010), at(0, y - .115, 0, PI / 2));
  return stand(b.done());
});
const masterKey = once("master-key", () => {
  const b = bench();
  b.add("gold", gold, cyl(.0205, .0225, 1.06, 20), at(0, -.19));
  for (const y of [-.665, -.385, -.095, .10]) b.add("gold", pale, lathe([[0, -.022], [.030, -.018], [.036, 0], [.030, .018], [0, .022]]), at(0, y));
  for (let i = 0; i < 6; i++) b.add("matte", "#96203a", cyl(.0265, .0265, .034, 18), at(0, -.61 + i * .038));
  // The bow is a vault wheel, down at the foot.
  b.add("gold", gold, ring(.078, .015, 44, 12), at(0, -.775)).add("gold", pale, ring(.030, .008, 28), at(0, -.775));
  for (let i = 0; i < 5; i++) { const a = i / 5 * PI * 2 + PI / 5; b.add("gold", pale, cyl(.0065, .0065, .05, 10), at(sin(a) * .054, -.775 + cos(a) * .054, 0, 0, 0, -a)).add("gold", pale, ball(.014, 14, 10), at(sin(a) * .098, -.775 + cos(a) * .098)); }
  b.add("light", "#ff3a4c", ball(.022), at(0, -.775), [2, 0]);
  // Teeth both ways: three big steps in front, one hooked blade behind.
  const bit = new T.Shape([[.012, .10], [.25, .10], [.25, .165], [.175, .165], [.175, .215], [.285, .215], [.285, .300], [.150, .300], [.150, .350], [.235, .350], [.235, .430], [.012, .430]].map((p) => new T.Vector2(...p)));
  const slot = new T.Path([[.055, .235], [.115, .235], [.115, .285], [.055, .285]].map((p) => new T.Vector2(...p))); bit.holes.push(slot);
  const fang = new T.Shape(); fang.moveTo(-.012, .42); fang.quadraticCurveTo(-.24, .44, -.345, .19); fang.quadraticCurveTo(-.235, .285, -.14, .285); fang.lineTo(-.14, .235); fang.lineTo(-.085, .235); fang.lineTo(-.085, .165); fang.lineTo(-.012, .165);
  const cut = (s, d) => new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: .007, bevelOffset: -.007, bevelThickness: .009, bevelSegments: 2, curveSegments: 16 }).translate(0, 0, -d / 2);
  b.add("gold", gold, cut(bit, .034)).add("gold", gold, cut(fang, .026)).add("light", "#ff3a4c", block(.052, .042, .030, .008), at(.085, .260), [2, 0]);
  b.add("gold", pale, lathe([[0, 0], [.036, 0], [.040, .014], [.026, .030], [.030, .046], [.012, .085], [0, .092]]), at(0, .335 + .10));
  const g = stand(b.done());
  return g;
});

// ---------- back bling: centred, with the side people see facing -z ----------
const back = (group) => { const g = new T.Group(); g.add(group); return g; };
const strap = (b, x, h, color = ink) => b.add("matte", color, block(.05, h, .02, .008), at(x, 0, .115));
const signalPack = once("signal-pack", () => {
  const b = bench();
  b.add("gloss", "#7a35c8", block(.34, .38, .17, .045), at(0, -.01, .02), [1, 0]).add("gloss", ink, block(.285, .150, .02, .02), at(0, .075, -.072)).add("light", "#5dffe0", block(.255, .120, .012, .012), at(0, .075, -.080), [4, 0]);
  for (const s of [1, -1]) { b.add("metal", "#c4c8d4", ring(.062, .007, 32), at(.078 * s, -.095, -.074)).add("matte", ink, cyl(.060, .060, .02, 28), at(.078 * s, -.095, -.070, PI / 2), [5, 0]).add("gloss", tv, ball(.022), at(.078 * s, -.095, -.076, 0, 0, 0, [1, 1, .5])); strap(b, .09 * s, .34); }
  b.add("metal", "#c4c8d4", pipe([[-.11, .18, .02], [-.10, .235, .02], [.10, .235, .02], [.11, .18, .02]], .010)).add("metal", "#c4c8d4", taper([[.13, .17, .04], [.17, .30, .04], [.205, .42, .04]], .0065, .003)).add("light", "#ff7a2c", ball(.015), at(.205, .42, .04), [2, 0]);
  return back(b.done());
});
const lootSack = once("loot-sack", () => {
  const b = bench(), sack = lathe([[0, -.20], [.10, -.20], [.155, -.175], [.185, -.11], [.180, -.03], [.145, .06], [.085, .125], [.055, .145], [.072, .175], [.100, .205], [.092, .208], [.045, .165], [0, .160]], 40), p = sack.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(x, z), k = 1 + .035 * sin(a * 3 + y * 9) + .025 * sin(a * 7 - y * 16) + (y > .09 ? .07 * sin(a * 9) : 0); p.setXYZ(i, x * k, y + .008 * sin(a * 5), z * k * .84); }
  sack.computeVertexNormals();
  b.add("cloth", "#b08a56", sack, at(0, -.01, -.02), [1, 0]);
  for (const k of [0, 1]) b.add("matte", "#6b4a2a", ring(.058 + k * .002, .010, 28, 8), at(0, .135 + k * .016, -.02, PI / 2, .1 * k));
  b.add("matte", "#6b4a2a", taper([[.05, .135, -.06], [.09, .10, -.10], [.085, .04, -.145]], .008, .006, 12, 6));
  // A patched-on coin, plus what would not fit.
  b.add("gold", gold, cyl(.062, .062, .014, 36), at(0, -.055, -.186, PI / 2 - .12)).add("gold", pale, ring(.054, .005, 36), at(0, -.055, -.194, -.12));
  for (const x of [-.018, .018]) b.add("gold", pale, new T.BoxGeometry(.010, .058, .006), at(x, -.055, -.196, -.12));
  b.add("gold", pale, new T.BoxGeometry(.010, .064, .006), at(0, -.055, -.196, -.12, 0, -.62));
  for (const [x, z, a, r] of [[-.045, -.05, .5, .036], [.030, -.045, -.4, .038], [.005, .015, 1.1, .036], [.055, .005, .2, .032]]) b.add("gold", gold, cyl(r, r, .009, 24), at(x, .188, z, 1.1, a, .3));
  b.add("metal", "#d6dae6", lathe([[0, 0], [.030, 0], [.026, .008], [.007, .014], [.007, .10], [.018, .108], [.020, .118], [0, .118]]), at(-.03, .17, .01, .1, 0, .35)).add("matte", cream, cyl(.009, .009, .06, 10), at(-.080, .308, .024, .1, 0, .35));
  b.add("light", "#6ff0ff", new T.OctahedronGeometry(.034), at(.072, .225, -.02, .3, .4, .2), [3, 0]);
  return back(b.done());
});
const bubbleTank = once("bubble-tank", () => {
  const b = bench();
  b.add("jelly", teal, lathe([[0, -.15], [.105, -.15], [.112, -.12], [.112, .12], [.105, .15], [0, .15]], 40), at(0, 0, -.03), [1, 0]);
  for (const s of [1, -1]) b.add("gloss", orange, lathe([[0, -.03], [.10, -.03], [.124, -.018], [.126, .02], [.118, .030], [0, .030]], 40), at(0, s * .170, -.03)).add("gloss", ink, ring(.121, .006, 44), at(0, s * .140, -.03, PI / 2)), strap(b, .07 * s, .34, "#22243a");
  for (const s of [1, -1]) b.add("metal", "#c4c8d4", cyl(.007, .007, .30, 10), at(.118 * s, 0, -.05));
  b.add("metal", "#c4c8d4", cyl(.020, .026, .05), at(0, .222, -.03)).add("gloss", red, ring(.030, .008, 24), at(0, .250, -.03, PI / 2)).add("gloss", ink, pipe([[.02, .23, -.03], [.10, .27, -.03], [.17, .20, .02], [.165, .10, .06]], .011));
  // A rubber duck rides on the glass.
  b.add("gloss", lemon, ball(.040), at(0, -.075, -.152, 0, 0, 0, [1.1, .85, .7])).add("gloss", lemon, ball(.028), at(.012, -.032, -.158)).add("gloss", orange, new T.ConeGeometry(.011, .03, 10), at(.044, -.036, -.160, 0, 0, -PI / 2)).add("gloss", ink, ball(.0055, 10, 8), at(.024, -.024, -.183));
  return back(b.done());
});
const vaultDoor = () => {
  const g = vaultFrame(), wheel = vaultWheel(); wheel.name = "vaultWheel"; wheel.position.set(0, 0, -.075);
  wheel.traverse((o) => { if (!o.isMesh) return; const before = o.onBeforeRender; o.onBeforeRender = (...a) => { before.apply(o, a); const t = performance.now() / 1000 % 7; wheel.rotation.z = t < 1.6 ? -PI * 2 * (t / 1.6) ** 2 * (3 - 2 * t / 1.6) : 0; }; });
  g.add(wheel); return g;
};
const vaultFrame = once("vault-door", () => {
  const b = bench(), flat = (z) => at(0, 0, z, PI / 2);
  b.add("metal", "#6a7088", cyl(.200, .186, .085, 56), flat(-.005), [2, 0]).add("gold", gold, ring(.203, .017, 64, 12), at(0, 0, -.040)).add("metal", "#3c4056", cyl(.176, .176, .014, 56), flat(-.050), [2, 0]).add("gold", gold, ring(.128, .005, 56), at(0, 0, -.058));
  for (let i = 0; i < 12; i++) { const a = i / 12 * PI * 2; b.add("gold", pale, cyl(.0115, .0125, .016, 6), at(sin(a) * .152, cos(a) * .152, -.060, PI / 2)); }
  for (let i = 0; i < 8; i++) { const a = (i + .5) / 8 * PI * 2; b.add("metal", steel, cyl(.016, .016, .05, 14), at(sin(a) * .222, cos(a) * .222, .004, 0, 0, -a)); }
  for (const s of [1, -1]) { strap(b, .08 * s, .34); b.add("metal", steel, cyl(.018, .018, .06, 16), at(-.226, s * .072, -.03)).add("gold", gold, block(.055, .034, .018, .006), at(-.198, s * .072, -.044)); }
  return back(b.done());
});
const vaultWheel = once("vault-wheel", () => {
  const b = bench();
  b.add("gold", pale, ring(.074, .0095, 48, 12), at(0, 0, -.030)).add("gold", gold, cyl(.024, .032, .06, 24), at(0, 0, -.010, PI / 2)).add("light", "#ff3a4c", ball(.016), at(0, 0, -.040), [2, 0]);
  for (let i = 0; i < 5; i++) { const a = i / 5 * PI * 2; b.add("gold", gold, cyl(.0075, .0075, .092, 10), at(sin(a) * .050, cos(a) * .050, -.030, 0, 0, -a)).add("gold", pale, ball(.0145, 14, 10), at(sin(a) * .102, cos(a) * .102, -.030)); }
  return b.done();
});

// ---------- gliders: hung from a joint each, so gliders.mjs can move them ----------
function rigged(id, parts) {
  const g = new T.Group();
  for (const [name, model, y = 0] of parts) { const bone = new T.Bone(); bone.name = name; bone.position.y = y; model.position.y -= y; bone.add(model); g.add(bone); }
  return g;
}
const bar = (b, y, color, grip) => {
  b.add("metal", color, cyl(.016, .016, 1.06, 14), at(0, y, .1, 0, 0, PI / 2));
  for (const s of [1, -1]) b.add("matte", grip, cyl(.025, .025, .15, 16), at(.46 * s, y, .1, 0, 0, PI / 2)).add("metal", color, ball(.024), at(.535 * s, y, .1));
};
const parasolTop = once("parasol-top", () => {
  const b = bench(), N = 12, R = 1.18, M = 12, pos = [], col = [], c = new T.Color();
  // Twelve ribbed panels that sag between their ribs and scallop at the hem.
  const pt = (i, k, j) => { const a = (i + k) / N * PI * 2, v = j / M, sag = 4 * k * (1 - k), r = R * sin(v * PI * .5) * (1 - .055 * sag * v), y = .52 * cos(v * PI * .5) - .035 * sag * sin(v * PI) + (j === M ? .075 * sag : 0); return [sin(a) * r, y, cos(a) * r]; };
  for (let i = 0; i < N; i++) { c.set(i % 2 ? "#1d1a26" : gold); for (let k = 0; k < 6; k++) for (let j = 0; j < M; j++) { const q = [pt(i, k / 6, j), pt(i, (k + 1) / 6, j), pt(i, k / 6, j + 1), pt(i, (k + 1) / 6, j + 1)]; for (const n of [0, 2, 1, 1, 2, 3]) { pos.push(...q[n]); col.push(c.r, c.g, c.b); } } }
  const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
  b.add("canopy", "#ffffff", g, at(), [1, 0]);
  for (let i = 0; i < N; i++) { const rib = []; for (let j = 0; j <= 6; j++) { const p = pt(i, 0, j * 2); rib.push([p[0] * .995, p[1] - .006, p[2] * .995]); } b.add("gold", pale, pipe(rib, .008, 16, 6)); const e = pt(i, 0, M); b.add("gold", gold, ball(.026, 14, 10), at(...e)); const m = pt(i, .5, M); b.add("gold", pale, cyl(.036, .036, .008, 20), at(m[0], m[1] - .055, m[2], PI / 2, 0, (i + .5) / N * PI * 2)); }
  b.add("gold", gold, lathe([[0, 0], [.05, 0], [.058, .02], [.030, .045], [.036, .070], [.012, .150], [0, .165]]), at(0, .515));
  const out = b.done(); out.children[0].geometry.setAttribute("color", new T.Float32BufferAttribute(col, 3)); return out;
});
const parasolBar = once("parasol-bar", () => {
  const b = bench(); bar(b, -.26, gold, "#96203a");
  b.add("gold", gold, cyl(.018, .018, .74, 16), at(0, .14, .02));
  for (const s of [1, -1]) b.add("gold", pale, pipe([[.40 * s, -.26, .1], [.30 * s, -.10, .06], [.02 * s, .06, .02]], .011, 16, 8));
  return b.done();
});
const parasol = () => rigged("getaway-parasol", [["canopy", parasolTop(), .1], ["handle", parasolBar()]]);
const dishTop = once("dish-top", () => {
  const b = bench(), rows = []; for (let i = 0; i <= 16; i++) { const v = i / 16; rows.push([.98 * v, .34 * (1 - v * v)]); }
  b.add("dish", "#e6e2da", lathe(rows, 64), at(0, .16), [1, 0]).add("gloss", "#7a35c8", ring(.98, .028, 72, 10), at(0, .16, 0, PI / 2)).add("gloss", ink, lathe([[0, 0], [.13, 0], [.15, .05], [.10, .12], [0, .14]]), at(0, .47));
  for (let i = 0; i < 16; i++) { const a = i / 16 * PI * 2; b.add("light", i % 2 ? "#5dffe0" : "#ff7a2c", ball(.024, 12, 8), at(sin(a) * 1.0, .16, cos(a) * 1.0), [6, i / 16]); }
  for (const s of [1, -1]) b.add("metal", "#c4c8d4", taper([[.05 * s, .58, 0], [.22 * s, .80, 0], [.40 * s, 1.02, -.04]], .015, .006)).add("light", "#ff7a2c", ball(.036), at(.40 * s, 1.02, -.04), [2, 0]);
  return b.done();
});
const dishFeed = once("dish-feed", () => {
  const b = bench(); for (let i = 0; i < 3; i++) { const a = i / 3 * PI * 2; b.add("metal", "#8a90a6", cyl(.010, .010, .52, 10), at(sin(a) * .20, .20, cos(a) * .20, -cos(a) * .85, 0, sin(a) * .85)); }
  b.add("gloss", tv, cyl(.075, .060, .13, 28), at(0, .03)).add("light", "#5dffe0", ball(.05), at(0, .10), [2, 0]); return b.done();
});
const dishBar = once("dish-bar", () => { const b = bench(); bar(b, -.26, "#c4c8d4", tv); for (const s of [1, -1]) b.add("metal", "#8a90a6", pipe([[.40 * s, -.26, .1], [.52 * s, .0, .05], [.60 * s, .33, 0]], .013, 16, 8)); b.add("gloss", tv, block(.22, .17, .12, .024), at(0, -.18, .1), [1, 0]).add("screen", "#0a0e16", bulge(.17, .125), at(0, -.18, .164), null); return b.done(); });
const dish = () => rigged("dish-drop", [["canopy", dishTop(), .2], ["feed", dishFeed()], ["handle", dishBar()]]);

export const goods = {
  "rabbit-ears": rabbitEars, "lid-basher": lidBasher, "glub-mallet": glubMallet,
  "master-key": () => { const g = masterKey(), inner = g.children[0]; g.name = "adminAxe"; g.userData = { hit: ["#fff6cf", "#ffd84a", "#ff5a4a", "#ffffff"], sound: "goldaxe", trail: [.20, .46] }; inner.traverse((o) => { if (o.isMesh) o.frustumCulled = false; }); return g; },
  "signal-pack": signalPack, "loot-sack": lootSack, "bubble-tank": bubbleTank, "vault-door": vaultDoor,
  "getaway-parasol": parasol, "dish-drop": dish,
};
