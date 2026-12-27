// Healing items, ammo and building materials. They keep their own size and sit
// around their own middle; wide along x, the printed side faces z.
import { T, PI, sin, cos, plate, turned, loft, hose, ring, ball, post } from "./shapes.mjs";
const mat = (kind, c, o = {}, c2) => ({ kind, c, c2, o: { rim: .012, ...o } });
const V = T.Vector3, steel = mat("metal", "#7a7f86"), bright = mat("metal", "#a2a6ab"), dark = mat("metal", "#34373d"), brass = mat("metal", "#b98a3c", { wear: .1 }), hole = mat("poly", "#0d0e11", { wear: 0 }), rubber = mat("rubber", "#1f2023");
// A plate that lies in x and y, as thick as `w` along z.
const board = (points, w, o) => plate(points, w, o).rotateY(PI / 2).scale(-1, 1, 1);
const slab = (x0, x1, y0, y1, w, o) => board([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], w, o);
const upright = (points, o) => turned(points, o).rotateX(-PI / 2);
// Skin over a path in space; `radius(t, angle)` may ripple.
function sweep(path, radius, { n = 22, steps = 40 } = {}) {
  const curve = new T.CatmullRomCurve3(path.map((p) => new V(...p))), f = curve.computeFrenetFrames(steps, false), pos = [], idx = [];
  for (let i = 0; i <= steps; i++) { const t = i / steps, p = curve.getPointAt(t); for (let k = 0; k < n; k++) { const a = k / n * PI * 2, r = radius(t, a); const q = p.clone().addScaledVector(f.normals[i], cos(a) * r).addScaledVector(f.binormals[i], sin(a) * r); pos.push(q.x, q.y, q.z); } }
  for (let i = 0; i < steps; i++) for (let k = 0; k < n; k++) { const a = i * n + k, b = i * n + (k + 1) % n; idx.push(a, b, a + n, b, b + n, a + n); }
  for (const i of [0, steps]) { const m = pos.length / 3, p = curve.getPointAt(i / steps); pos.push(p.x, p.y, p.z); for (let k = 0; k < n; k++) { const a = i * n + k, b = i * n + (k + 1) % n; i ? idx.push(a, b, m) : idx.push(b, a, m); } }
  const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); return g;
}
const rivet = (add, m, x, y, z, r = .014) => { for (const s of [1, -1]) add(m, ball(x, y, s * z, r, [1, 1, .6], 10)); };
// Rounds that stand in a box.
const round = (add, x, y, z, r, h, tip, nose, tilt) => { const p = (g) => g.rotateZ(tilt).rotateX(tilt * .6).translate(x, y, z); add(brass, p(upright([[0, r * 1.04], [h * .04, r * 1.06], [h * .06, r * .86], [h * .09, r * .86], [h * .12, r], [h * .64, r * .97], [h * .73, r * .72], [h * .83, r * .72]], { n: 14 }))); add(nose, p(upright([[h * .82, r * .69], [h * .90, r * .66], [h * .90 + tip * .5, r * .42], [h + tip * .9, r * .10]], { n: 14 }))); };
const shell = (add, x, y, z, r, h, tilt, body) => { const p = (g) => g.rotateZ(tilt).rotateX(tilt * .6).translate(x, y, z); add(brass, p(upright([[0, r * 1.08], [h * .05, r * 1.1], [h * .07, r], [h * .27, r]], { n: 18 }))); add(body, p(upright([[h * .26, r * .97], [h * .90, r * .97], [h * .94, r * .93], [h * .95, r * .80], [h * .91, r * .30]], { n: 18 })), { pat: "none", lines: [] }); add(hole, p(upright([[h * .905, r * .28], [h * .915, r * .25]], { n: 12 }))); };
// An open carton with folded flaps and a print on both long sides.
function carton(add, paper, edge, w, d, h, fill) {
  const y0 = -.33, t = .022, y1 = y0 + h; add(edge, slab(-w / 2, w / 2, y0, y0 + t, d, { b: .004 }));
  for (const s of [1, -1]) { add(paper, slab(-w / 2, w / 2, y0, y1, t, { b: .004, r: .004 }).translate(0, 0, s * (d / 2 - t / 2)), { art: 1, face: 1 }); add(paper, plate([[-d / 2 + t, y0], [d / 2 - t, y0], [d / 2 - t, y1], [-d / 2 + t, y1]], t, { b: .004, r: .004, x: s * (w / 2 - t / 2) }));
    add(edge, slab(-w / 2 + .012, w / 2 - .012, 0, .15, .014, { b: .003, r: .02 }).rotateX(s * 1.28).translate(0, y1 - .006, s * (d / 2 - .002))); add(edge, plate([[-d / 2 + .03, 0], [d / 2 - .03, 0], [d / 2 - .06, .12], [-d / 2 + .06, .12]], .014, { b: .003, r: .02 }).rotateZ(-s * 1.38).translate(s * (w / 2 - .002), y1 - .006, 0)); }
  add(hole, slab(-w / 2 + t, w / 2 - t, y0 + t, y0 + t + .02, d - t * 2, { b: .002 })); fill(y0 + t + .02);
}
const grid = (nx, nz, sx, sz, f) => { for (let i = 0; i < nx * nz; i++) f((i % nx - (nx - 1) / 2) * sx, ((i / nx | 0) - (nz - 1) / 2) * sz, sin(i * 5.3) * .05, i); };
const print = (name, sub, ink, band) => (x, a) => { x.fillStyle = band; x.fillRect(-.8, -.33 + .035, 1.6, .035); x.fillRect(-.8, -.33 + .245, 1.6, .012); a.text(name, 0, -.160, .098, ink); a.text(sub, 0, -.235, .036, ink); };
const paper = (c) => mat("cloth", c, { wear: .4 });

export const goods = {
  kit: { make(add) {
    const shellM = mat("paint", "#d9d6cc", { art: 2, face: 1 }, "#8d8c86"), red = mat("paint", "#a8302d", {}, "#7d7b78"), gasket = mat("rubber", "#2a2b2e");
    add(shellM, slab(-.53, .53, -.35, .012, .36, { r: .085, b: .035, seg: 6 }), { lines: [["x", -.30], ["x", .30]] }); add(shellM, slab(-.53, .53, .040, .33, .36, { r: .085, b: .035, seg: 6 })); add(gasket, slab(-.512, .512, .006, .046, .335, { r: .02, b: .004 }));
    for (const s of [1, -1]) { for (const y of [-.255, .235]) add(red, slab(s > 0 ? .385 : -.548, s > 0 ? .548 : -.385, y - .115, y + .115, .388, { r: .07, b: .03, seg: 5 })), rivet(add, steel, s * .455, y, .194, .016);
      // Steel latches and hinges.
      for (const z of [1, -1]) { add(steel, slab(-.045, .045, -.075, .105, .018, { r: .015, b: .005 }).translate(s * .275, 0, z * .185)); add(dark, slab(-.030, .030, -.020, .060, .016, { r: .008, b: .005 }).translate(s * .275, 0, z * .196)); add(bright, hose([[s * .275 - .028, .066, z * .196], [s * .275 - .024, .094, z * .206], [s * .275 + .024, .094, z * .206], [s * .275 + .028, .066, z * .196]], .0065)); }
      add(dark, slab(-.030, .030, .315, .405, .070, { r: .012, b: .008 }).translate(s * .190, 0, 0)); }
    add(rubber, hose([[-.190, .385, 0], [-.182, .432, 0], [-.140, .452, 0], [.140, .452, 0], [.182, .432, 0], [.190, .385, 0]], .030, { n: 12, steps: 30 })); add(rubber, hose([[-.115, .453, 0], [.115, .453, 0]], .037, { n: 14, steps: 6 }), { pat: "ribsX", scale: 34 });
    // A raised badge with the cross on both faces.
    for (const s of [1, -1]) { add(red, turned([[0, .205], [.010, .215], [.022, .210], [.026, .200]], { n: 40 }).scale(1, 1, s).translate(0, -.045, s * .176)); add(mat("paint", "#e4e1d6", {}, "#9a9890"), turned([[.018, .180], [.030, .178], [.033, .172]], { n: 40 }).scale(1, 1, s).translate(0, -.045, s * .176)); add(red, board([[-.042, -.125], [.042, -.125], [.042, -.042], [.125, -.042], [.125, .042], [.042, .042], [.042, .125], [-.042, .125], [-.042, .042], [-.125, .042], [-.125, -.042], [-.042, -.042]], .022, { r: .012, b: .006 }).translate(0, -.045, s * .216)); }
  }, art(x, a) { a.text("MED KIT", 0, .245, .062, "#8f2a27"); a.text("NOVA FIELD SUPPLY", 0, -.300, .026, "#6d6a63"); for (const z of [-.30, .30]) { x.fillStyle = "#8f2a27"; x.fillRect(z - .05, -.318, .10, .008); } } },

  bandage: { make(add) {
    const gauze = mat("cloth", "#d8d2c0", { rim: .008 }), under = mat("cloth", "#bcb49e"), red = mat("cloth", "#a8322e"), core = mat("cloth", "#8d7650");
    // A roll wound from many turns, each a little askew.
    const turns = []; for (let i = 0; i <= 150; i++) { const a = i / 150 * PI * 2 * 7, r = .095 + i / 150 * .190; turns.push([a, r]); }
    for (let k = 0; k < 8; k++) { const r = .118 + k * .0245, w = .400 + sin(k * 2.4) * .014; add(k % 2 ? gauze : under, turned([[-w / 2, r - .0235], [-w / 2 - .004, r - .012], [-w / 2, r], [w / 2, r], [w / 2 + .004, r - .012], [w / 2, r - .0235]], { n: 48, open: true }), { open: 1 }); }
    add(core, turned([[-.215, .070], [-.215, .096], [.215, .096], [.215, .070]], { n: 30, open: true }), { open: 1 }); add(hole, turned([[-.18, .07], [.18, .07]], { n: 24 }));
    add(gauze, sweep([[-.02, .30, 0], [.0, .30, 0], [.0, .30, 0]].map((p, i) => [i * .01, .2985, 0]), () => .0001, { n: 4, steps: 2 }));
    // The loose end trailing off, with a frayed hem.
    const strip = (pts, w, m) => { const c = new T.CatmullRomCurve3(pts.map(([x, y]) => new V(x, y, 0))), pos = [], idx = [], N = 30; for (let i = 0; i <= N; i++) { const p = c.getPointAt(i / N), d = c.getTangentAt(i / N), u = new V(-d.y, d.x, 0), wob = sin(i * .8) * .005; for (const [s, k] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) pos.push(p.x + u.x * k * .012, p.y + u.y * k * .012 + wob * s, s * (w / 2 + sin(i * 1.7) * .004)); } for (let i = 0; i < N; i++) for (let j = 0; j < 4; j++) { const a = i * 4 + j, b = i * 4 + (j + 1) % 4; idx.push(a, b, a + 4, b, b + 4, a + 4); } idx.push(0, 2, 1, 0, 3, 2, N * 4, N * 4 + 1, N * 4 + 2, N * 4, N * 4 + 2, N * 4 + 3); const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); add(m, g); };
    strip([[.0, -.292], [.12, -.296], [.26, -.302], [.38, -.285], [.50, -.292], [.62, -.255], [.70, -.262]], .395, gauze); for (let i = 0; i < 9; i++) add(under, hose([[.695, -.257, -.175 + i * .044], [.725, -.258 + sin(i * 3) * .010, -.172 + i * .044], [.748, -.270, -.168 + i * .044 + sin(i * 5) * .010]], .0035, { n: 5 }));
    // A steel clip and a red cross patch.
    add(red, new T.CylinderGeometry(.2895, .2895, .062, 12, 1, false, -.30, .60).rotateX(PI / 2).translate(0, .0025, 0), { open: 1 }); add(red, new T.CylinderGeometry(.2905, .2905, .190, 8, 1, false, -.105, .21).rotateX(PI / 2).translate(0, .0025, 0), { open: 1 });
    for (const z of [-.11, .11]) add(steel, slab(-.055, .055, -.012, .012, .036, { r: .006, b: .004 }).rotateZ(-1.05).translate(.252, .148, z)); add(steel, slab(-.055, -.040, -.010, .014, .25, { b: .003 }).rotateZ(-1.05).translate(.252, .148, 0)); add(steel, slab(.040, .055, -.010, .014, .25, { b: .003 }).rotateZ(-1.05).translate(.252, .148, 0));
  } },

  pepper: { make(add) {
    const skin = mat("skin", "#a8201a", { rim: .004, fade: [0, -1, 0, .42], hot: -.05, fadeC: "#e29a2a" }, "#c43a20"), green = mat("skin", "#3f6a2c", {}, "#5f8a38"), stem = mat("wood", "#5b7a38", {}, "#38502a"), ember = mat("glow", "#ffb03a"), lava = mat("glow", "#ff7a28");
    const path = [[-.055, .335, 0], [.0, .27, 0], [.062, .15, .005], [.082, -.02, .02], [.020, -.20, .035], [-.105, -.335, .020], [-.235, -.415, 0]];
    add(skin, sweep(path, (t, a) => { const s = Math.sqrt(1 - (1 - Math.min(1, (t + .012) / .15)) ** 2), r = .182 * s * (1 - t ** 1.7 * .93); return r * (1 + .075 * cos(a * 3 + 1.2) * (1 - t) + .020 * sin(t * 24 + a * 2) * (1 - t * .4)); }, { n: 34, steps: 60 }));
    // Cap, curled sepals and a bent stem.
    add(green, sweep([[-.090, .375, 0], [-.058, .335, 0], [-.030, .300, 0]], (t) => .060 + .075 * Math.sin(t * 1.5), { n: 20, steps: 8 })); for (let i = 0; i < 6; i++) { const a = i / 6 * PI * 2 + .2; add(green, loft([[0, 0, .034, .010, 0, 2.2], [.060, -.006, .042, .010, 0, 2.2], [.125, -.050, .030, .008, 0, 2.2], [.185, -.075, .003, .003, 0, 2.2]], { n: 12, steps: 4 }).rotateY(a).rotateZ(.42).translate(-.040, .338, 0)); }
    add(stem, sweep([[-.075, .350, 0], [-.105, .425, .005], [-.112, .490, .015], [-.075, .555, .020]], (t, a) => (.036 - .010 * t + .012 * t ** 6) * (1 + .10 * cos(a * 5)), { n: 18, steps: 18 })); add(mat("wood", "#a9a36a", {}, "#7d7a4a"), ball(-.071, .560, .021, .026, [1, .35, 1], 12));
    // Embers coming off the tip.
    add(ember, new T.OctahedronGeometry(.036).scale(.8, 1.3, .8).translate(-.262, -.452, 0)); for (const [x, y, z, r] of [[-.330, -.385, .04, .014], [-.305, -.500, -.03, .011], [-.195, -.500, .03, .012], [-.365, -.455, -.01, .008]]) add(ember, new T.OctahedronGeometry(r).translate(x, y, z));
  } },

  melon: { make(add) {
    const rind = mat("skin", "#23594c", { rim: .006 }, "#3c8069"), white = mat("skin", "#d7e6cb", {}, "#c3dcb6"), flesh = mat("skin", "#86d3bb", { rim: .006 }, "#a5e6cd"), seed = mat("poly", "#1e2246"), moon = mat("glow", "#c8fff0");
    // Half a slice with two bites out of the top edge.
    const arc = (r, bites, y = .16) => { const p = []; for (let i = 0; i <= 26; i++) { const a = PI + i / 26 * PI; p.push([cos(a) * r, y + sin(a) * r, 0]); } if (bites) for (const [cx, br] of [[.235, .085], [.085, .078]]) for (let i = 0; i <= 7; i++) { const a = i / 7 * PI; p.push([cx + cos(a) * br, y - sin(a) * br * .85, 0]); } return p; };
    const skinOf = (r0, r1, w, b) => { const p = []; for (let i = 0; i <= 26; i++) { const a = PI + i / 26 * PI; p.push([cos(a) * r1, .16 + sin(a) * r1, 0]); } for (let i = 26; i >= 0; i--) { const a = PI + i / 26 * PI; p.push([cos(a) * r0, .16 + sin(a) * r0, 0]); } return board(p, w, { r: .002, b, seg: 2 }); };
    const half = (r, w, bites, b) => board(arc(r, bites), w, { r: .002, b, seg: 2 }); add(rind, skinOf(.474, .522, .318, .012), { pat: "none" }); add(white, skinOf(.432, .480, .326, .006)); add(flesh, half(.440, .330, 1, .016), { pat: "stipple", scale: 5, deep: .5 });
    for (const s of [1, -1]) { for (let i = 0; i < 15; i++) { const ringN = i % 3, a = PI + PI * (.10 + .80 * (i / 14)), r = [.355, .255, .160][ringN]; if (ringN === 2 && i > 10) continue; const x = cos(a) * r, y = .16 + sin(a) * r; add(seed, ball(0, 0, 0, .021, [.62, 1.15, .42], 10).rotateZ(a + PI / 2).translate(x, y - .02, s * .164)); }
      // A small crescent glowing in the flesh, and drops of juice.
      add(moon, board(Array.from({ length: 20 }, (_, i) => { const t = i < 10 ? .9 + i / 9 * 4.4 : 5.3 - (i - 10) / 9 * 4.4, r = i < 10 ? .050 : .041; return [-.215 + cos(t) * r + (i < 10 ? 0 : .017), .062 + sin(t) * r]; }), .008, { r: .001, b: .002 }).translate(0, 0, s * .163)); }
  } },

  thermos: { make(add) {
    const navy = mat("paint", "#23365c", { art: 2, wear: .2 }, "#8a8f95"), copper = mat("metal", "#a8683a"), cup = mat("paint", "#d6cdb6", {}, "#8b8d90"), strap = mat("cloth", "#6b4327"), star = mat("glow", "#ffd878");
    add(navy, upright([[-.400, .236], [-.380, .252], [.120, .246], [.165, .238], [.205, .205]], { n: 48 }), { lines: [["y", -.335], ["y", .105]], face: 1 }); add(rubber, upright([[-.485, .235], [-.475, .262], [-.400, .268], [-.378, .260], [-.374, .248]], { n: 48 }), { pat: "ribsY", scale: 38 }); add(steel, upright([[.195, .212], [.200, .220], [.225, .220], [.232, .210]], { n: 44 })); for (let i = 0; i < 3; i++) add(bright, ring(0, .196, .006, { n: 40 }).rotateX(PI / 2).translate(0, .243 + i * .015, 0));
    // A cup for a lid, turned from one piece with a rolled lip.
    add(cup, upright([[.284, .205], [.290, .214], [.305, .214], [.315, .206], [.480, .172], [.500, .160], [.512, .130]], { n: 44 }), { lines: [["y", .330]] }); add(copper, upright([[.505, .134], [.518, .128], [.524, .070], [.540, .050], [.560, .050], [.568, .040]], { n: 32 })); add(cup, hose([[.196, .440, 0], [.255, .445, 0], [.275, .395, 0], [.255, .335, 0], [.205, .325, 0]], .014, { n: 10, steps: 28 }));
    // Handle on two copper bands.
    for (const y of [.075, -.265]) { add(copper, upright([[y - .026, .249], [y - .022, .257], [y + .022, .257], [y + .026, .249]], { n: 48 })); add(copper, slab(.235, .305, y - .024, y + .024, .070, { r: .008, b: .006 })); for (const z of [.037, -.037]) add(steel, ball(.285, y, z, .010, [1, 1, .6], 8)); } add(steel, hose([[.290, .075, 0], [.375, .070, 0], [.405, .010, 0], [.405, -.200, 0], [.375, -.260, 0], [.290, -.265, 0]], .020, { n: 12, steps: 36 })); add(strap, hose([[.405, .000, 0], [.406, -.190, 0]], .029, { n: 14, steps: 8 }), { pat: "ribsY", scale: 45 });
    // A comet inlay that wraps round the front and the back.
    for (const s of [1, -1]) { const p = (a, y, r = .2475) => [sin(a) * r, y, s * cos(a) * r]; for (let k = 0; k < 3; k++) add(k === 1 ? star : copper, hose(Array.from({ length: 9 }, (_, i) => p(-.95 + i * .19, -.235 + i * .012 + k * .018 - i * k * .0008 - .018)), .0052, { n: 6, steps: 24 })); add(star, new T.OctahedronGeometry(.042, 1).scale(1, 1, .4).rotateY(.66).translate(...p(.66, -.140, .247)).scale(1, 1, 1)); }
  }, art(x, a) { x.fillStyle = "#d9dff0"; for (let i = 0; i < 44; i++) { const u = (i * .7549 % 1 - .5) * .46, v = -.31 + (i * .5698 % 1) * .40, r = .0025 + (i % 4) * .0012; x.beginPath(); x.arc(u, v, r, 0, 7); x.fill(); } a.text("COMET", 0, .008, .056, "#e0c28c"); a.text("KEEPS HOT 1000 YEARS", 0, -.310, .017, "#aeb8d4"); } },

  // A cold can: cream on the neck, a berry on the front, beads of water.
  fizz: { make(add) {
    const can = mat("paint", "#7b3fa0", { art: 2, face: 1, wear: .25, rim: .010 }, "#b4b8bd"), alu = mat("metal", "#a9adb2"), lid = mat("metal", "#bfc3c7"), drop = mat("glow", "#d9f3ff"), pink = mat("paint", "#e0527f", {}, "#b4b8bd");
    add(can, upright([[-.400, .218], [-.385, .235], [.300, .235], [.330, .228]], { n: 56 }), { lines: [["y", -.360], ["y", .285]] }); add(alu, upright([[-.462, .165], [-.455, .180], [-.420, .200], [-.398, .222]], { n: 52 })); add(alu, upright([[.325, .230], [.374, .197]], { n: 52, open: true }), { open: 1 }); add(alu, upright([[.372, .194], [.386, .206], [.402, .208], [.410, .200], [.404, .190], [.376, .184]], { n: 52, open: true }), { open: 1 });
    add(lid, upright([[.360, .190], [.376, .188], [.378, .172]], { n: 48 }), { pat: "none" });
    // The ring pull with its rivet, and the mouth it opens.
    add(alu, board([[-.040, -.075], [.040, -.075], [.052, .020], [.038, .070], [-.038, .070], [-.052, .020]], .012, { r: .030, b: .004, seg: 6, holes: [[[-.024, -.055], [.024, -.055], [.026, -.010], [-.026, -.010]]] }).rotateX(-PI / 2).translate(0, .392, -.020)); add(steel, ball(0, .398, .035, .014, [1, .6, 1], 12)); add(hole, upright([[0, .044], [.002, .044]], { n: 26 }).scale(1, 1, .82).translate(0, .3785, .108)); add(steel, ring(0, .048, .005, { n: 30 }).scale(1, .82, 1).rotateX(PI / 2).translate(0, .379, .108));
    for (const s of [1, -1]) for (let i = 0; i < 26; i++) { const n = (k) => { const q = sin(i * 12.9898 + k * 78.233 + s) * 43758.5453; return q - Math.floor(q); }, a = (n(1) - .5) * 2.7, y = -.34 + n(2) * .60, r = .0065 + (i * .29 % 1) * .0095; add(drop, ball(sin(a) * .2365, y, s * cos(a) * .2365, r, [1, 1.25, .55], 9)); } add(pink, upright([[-.372, .2355], [-.370, .2385], [-.352, .2385], [-.350, .2355]], { n: 56 })); add(pink, upright([[.262, .2355], [.264, .2385], [.276, .2385], [.278, .2355]], { n: 56 }));
  }, art(x, a) {
    const g = x.createLinearGradient(0, -.38, 0, .30); g.addColorStop(0, "#4b2380"); g.addColorStop(.55, "#8a3fae"); g.addColorStop(1, "#d8568e"); x.fillStyle = g; x.fillRect(-.3, -.40, .6, .70); x.fillStyle = "#ffffff22"; for (let i = 0; i < 40; i++) { x.beginPath(); x.arc((i * .754 % 1 - .5) * .46, -.36 + (i * .569 % 1) * .62, .004 + (i % 5) * .003, 0, 7); x.fill(); }
    for (const [u, v] of [[-.045, -.155], [.045, -.155], [0, -.215], [-.022, -.105], [.055, -.225], [-.060, -.220]]) { x.fillStyle = "#2c3f9e"; x.beginPath(); x.arc(u, v, .040, 0, 7); x.fill(); x.fillStyle = "#6f8df0"; x.beginPath(); x.arc(u - .010, v + .012, .014, 0, 7); x.fill(); } x.fillStyle = "#5fbf6a"; x.beginPath(); x.ellipse(.045, -.075, .045, .018, .6, 0, 7); x.fill(); x.beginPath(); x.ellipse(-.040, -.068, .042, .017, 2.6, 0, 7); x.fill();
    a.text("BERRY", 0, .135, .108, "#ffffff", "900 italic 100px Impact,sans-serif"); a.text("FIZZ", 0, .040, .108, "#ffe27a", "900 italic 100px Impact,sans-serif"); a.text("20 SHIELD · ONE GULP", 0, -.310, .026, "#ffffff");
  } },

  // The Comeback Stim: a green tube in a cage, a fat button and a capped needle.
  stim: { make(add) {
    const shellM = mat("paint", "#dfe3e2", { art: 2, face: 1, wear: .35, rim: .010 }, "#8b9094"), teal = mat("paint", "#17705f", { wear: .55, rim: .010 }, "#9aa3a6"), cap = mat("paint", "#f0b429", { wear: .4, rim: .010 }, "#8d7430"), knob = mat("rubber", "#e2532b", { rim: .014 }), serum = mat("glow", "#4dff86"), core = mat("metal", "#263530", { wear: 0 });
    add(core, upright([[-.150, .070], [.235, .070]], { n: 30 })); add(serum, upright([[-.150, .112], [-.145, .118], [.225, .118], [.230, .112]], { n: 46 }));
    // Marks around the tube that show how much is left.
    for (let i = 0; i < 6; i++) add(steel, upright([[-.110 + i * .060, .1185], [-.108 + i * .060, .1215], [-.102 + i * .060, .1215], [-.100 + i * .060, .1185]], { n: 46 }));
    add(shellM, upright([[-.268, .104], [-.262, .122], [-.215, .150], [-.150, .158], [-.138, .150]], { n: 52 }), { lines: [["y", -.205]] }); add(rubber, upright([[-.252, .131], [-.246, .142], [-.222, .152], [-.214, .149]], { n: 52 }), { pat: "ribsA", scale: 40 });
    add(shellM, upright([[.212, .150], [.224, .160], [.330, .160], [.352, .140], [.356, .090]], { n: 52 }), { lines: [["y", .240], ["y", .318]] }); add(teal, upright([[.250, .1605], [.253, .1645], [.305, .1645], [.308, .1605]], { n: 52 })); add(teal, upright([[-.188, .1555], [-.184, .1625], [-.160, .1625], [-.156, .1585]], { n: 52 }));
    for (let i = 0; i < 4; i++) { const turn = i * PI / 2 + PI / 4, at = (g) => g.rotateY(turn); add(teal, at(slab(-.021, .021, -.165, .235, .020, { r: .008, b: .005 }).translate(0, 0, .142))); add(steel, at(ball(0, -.150, .152, .010, [1, 1, .6], 10))); add(steel, at(ball(0, .218, .152, .010, [1, 1, .6], 10))); }
    // Wings for two fingers.
    for (const s of [1, -1]) { add(teal, board([[s * .130, .225], [s * .235, .205], [s * .275, .235], [s * .262, .268], [s * .220, .262], [s * .130, .290]], .070, { r: .018, b: .010, seg: 5 })); add(rubber, hose([[s * .150, .2150, 0], [s * .205, .203, 0], [s * .245, .207, 0]], .020, { n: 12 }), { pat: "ribsX", scale: 34 }); }
    // The button on its steel stem.
    add(steel, upright([[.340, .066], [.440, .066]], { n: 32 }), { pat: "ribsA", scale: 30 }); add(knob, upright([[.432, .096], [.438, .116], [.452, .124], [.482, .122], [.500, .104], [.508, .070]], { n: 48 })); add(steel, upright([[.426, .100], [.434, .104], [.440, .098]], { n: 40 })); for (let i = 0; i < 12; i++) add(knob, ball(cos(i * PI / 6) * .1215, .466, sin(i * PI / 6) * .1215, .011, [1, 1.6, 1], 8));
    // A thin pressure line down one side, with brass ends.
    add(rubber, hose([[.112, .285, -.112], [.142, .270, -.142], [.150, .120, -.150], [.146, -.040, -.146], [.128, -.190, -.128], [.104, -.200, -.104]], .0125, { n: 10, steps: 46 })); add(brass, ball(.120, .283, -.120, .022, [1, 1, 1], 6)); add(brass, ball(.112, -.198, -.112, .022, [1, 1, 1], 6));
    // The cap: ribbed, with a loop to pull.
    add(cap, upright([[-.500, .052], [-.494, .070], [-.470, .080], [-.330, .098], [-.300, .116], [-.276, .118], [-.270, .108]], { n: 48 })); for (let i = 0; i < 14; i++) { const a = i / 14 * PI * 2; add(cap, hose([[sin(a) * .0815, -.462, cos(a) * .0815], [sin(a) * .097, -.336, cos(a) * .097]], .0062, { n: 7, steps: 4 })); }
    add(cap, hose([[-.030, -.492, 0], [-.036, -.532, 0], [0, -.556, 0], [.036, -.532, 0], [.030, -.492, 0]], .0125, { n: 10 }));
    // The badge.
    add(teal, turned([[0, .058], [.010, .064], [.018, .060]], { n: 36 }).translate(0, .045, .118)); add(mat("paint", "#f3f5f2", {}, "#b9bebb"), slab(-.013, .013, .008, .082, .010, { r: .004, b: .003 }).translate(0, 0, .139)); add(mat("paint", "#f3f5f2", {}, "#b9bebb"), slab(-.037, .037, .032, .058, .010, { r: .004, b: .003 }).translate(0, 0, .139));
  }, art(x, a) { a.text("COMEBACK", 0, .2785, .034, "#f4fff8"); a.text("PRESS HARD", 0, -.232, .018, "#5b6664"); } },

  // Honeycomb on a stick, still dripping.
  honey: { make(add) {
    const wax = mat("bone", "#d99a2e", { rim: .012 }), rim = mat("bone", "#efb94a", { rim: .008 }), honey = mat("glow", "#ffb52e"), deep = mat("glow", "#f08f1c"), stick = mat("wood", "#c79b62", {}, "#8a6236"), bee = mat("cloth", "#2b2420"), stripe = mat("cloth", "#f2c23a"), wing = mat("bone", "#eaf4f7", { wear: 0 });
    const hexes = []; for (let q = -2; q <= 2; q++) for (let r = -2; r <= 2; r++) if (Math.abs(q + r) <= 2) hexes.push([(q + r / 2) * .150, .130 + r * .130, q, r]);
    const six = (x, y, r, n = 6) => Array.from({ length: n }, (_, i) => { const a = i / n * PI * 2 + PI / 6; return [x + cos(a) * r, y + sin(a) * r]; });
    // Every cell has a wall, and most are full to a different height.
    hexes.forEach(([x, y, q, r], i) => { const far = Math.max(Math.abs(q), Math.abs(r), Math.abs(q + r)), d = .150 - far * .012; add(i % 3 ? wax : rim, board(six(x, y, .0885), d, { r: .010, b: .010, holes: [six(x, y, .062)] })); const fill = i % 7 === 3 ? .25 : .62 + (i * .37 % 1) * .30; add(i % 4 === 1 ? deep : honey, board(six(x, y, .066), d * fill, { r: .008, b: .008 })); });
    add(stick, post(0, -.480, -.140, .030, { n: 16 }), { pat: "none" }); add(stick, ball(0, -.480, 0, .031, [1, .6, 1], 14)); add(mat("cloth", "#b8482f"), upright([[-.262, .034], [-.256, .042], [-.222, .042], [-.216, .034]], { n: 22 }), { pat: "ribsY", scale: 40 }); for (const s of [1, -1]) add(mat("cloth", "#b8482f"), board([[s * .020, -.235], [s * .100, -.200], [s * .092, -.240], [s * .108, -.272]], .016, { r: .006, b: .004 }).translate(0, 0, .040));
    // Honey running over the edges.
    for (const [x, y, l, z, r] of [[-.225, .010, .165, .030, .021], [-.080, -.120, .150, .050, .019], [.085, -.110, .205, .036, .024], [.235, .030, .120, .020, .018], [.020, .060, .130, .086, .015], [-.150, .180, .120, .084, .014], [.150, .230, .150, -.084, .016]]) { add(honey, hose([[x, y + .030, z * .8], [x + .004, y - l * .4, z], [x, y - l, z]], r * .72, { n: 10 })); add(honey, ball(x, y - l, z, r, [1, 1.35, 1], 14)); }
    // A small bee that will not leave.
    for (const [k, m] of [[0, bee], [1, stripe], [2, bee], [3, stripe], [4, bee]]) add(m, ball(-.115 + k * .026, .300 + Math.sin(k * .8) * .010, .112, .036 - Math.abs(k - 2) * .0055, [.62, 1, 1], 14)); add(bee, ball(.022, .302, .112, .025, [1, 1, 1], 14)); for (const s of [1, -1]) { add(wing, ball(-.070, .350, .112 + s * .034, .040, [.60, 1, .10], 12)); add(bee, hose([[.034, .318, .112 + s * .008], [.054, .338, .112 + s * .016], [.066, .336, .112 + s * .020]], .0035, { n: 5 })); add(wing, ball(.038, .306, .112 + s * .015, .0055, [1, 1, 1], 8)); }
  } },

  sunheart: { make(add) {
    const gold = mat("metal", "#c0923f", { wear: .25, rim: .007 }), old = mat("metal", "#80602c"), pale = mat("bone", "#e2d3a8"), sun = mat("glow", "#ffbf45"), hot = mat("glow", "#fff0b8"), ruby = mat("glow", "#e0473f");
    add(sun, ball(0, 0, 0, .205, [1, 1, .72], 34)); for (const s of [1, -1]) { add(gold, turned([[.030, .200], [.040, .232], [.070, .236], [.090, .216], [.082, .196]], { n: 52, open: true }).scale(1, 1, s), { open: 1 }); for (let i = 0; i < 24; i++) add(old, ball(sin(i / 24 * PI * 2) * .220, cos(i / 24 * PI * 2) * .220, s * .086, .0085, [1, 1, 1], 8));
      // Wrought bars across the glass, meeting in a gem.
      for (let i = 0; i < 6; i++) { const a = i / 6 * PI * 2, q = (r, t, z) => [sin(a + t) * r, cos(a + t) * r, s * z]; add(gold, hose([q(.205, 0, .085), q(.150, .26, .128), q(.085, .12, .150), q(.040, 0, .158)], .0095, { n: 7, steps: 16 })); } add(old, turned([[.150, .052], [.160, .056], [.170, .050]], { n: 26 }).scale(1, 1, s)); add(ruby, new T.IcosahedronGeometry(.040, 1).scale(1, 1, .7).translate(0, 0, s * .172)); }
    add(old, turned([[-.045, .228], [-.040, .246], [.040, .246], [.045, .228]], { n: 52 })); for (let i = 0; i < 16; i++) { const a = i / 16 * PI * 2, long = i % 2 === 0, r = long ? .395 : .325; add(long ? gold : old, new T.ConeGeometry(long ? .040 : .034, r - .225, 4).scale(1, 1, .62).translate(0, (r + .225) / 2, 0).rotateZ(-a)); }
    // Wings of three rows of feathers, each with its quill.
    for (const s of [1, -1]) for (const [row, count, len, m, z] of [[0, 6, .46, gold, -.040], [1, 5, .33, pale, .000], [2, 4, .22, gold, .034]]) for (let i = 0; i < count; i++) { const t = i / (count - 1), a = .72 - t * (1.15 - row * .1), l = len * (1 - t * .42), w = .046 - row * .005, at = (g) => g.rotateZ(a).scale(s, 1, 1).translate(s * (.205 - t * .02), .035 - t * .125 + row * .012, z + i * .005); add(m, at(loft([[0, 0, w * .50, .010, 0, 2.2], [l * .25, 0, w * .80, .013, 0, 2.2], [l * .6, -w * .12, w * .95, .012, 0, 2.2], [l * .88, -w * .06, w * .62, .009, 0, 2.2], [l, 0, w * .10, .004, 0, 2.2]], { n: 14, steps: 3 }).applyMatrix4(new T.Matrix4().set(0, 0, 1, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1)))); add(old, at(hose([[.02, 0, .010], [l * .5, .004, .013], [l * .93, 0, .010]], .0042, { n: 5, steps: 8 }))); }
  } },

  light: { make(add) { const nose = mat("metal", "#a4643f", { wear: .1 }); carton(add, paper("#b98a3d"), paper("#7c5a27"), .78, .52, .30, (y) => grid(5, 3, .142, .155, (x, z, t) => round(add, x, y, z, .058, .36, .07, nose, t))); }, art: print("LIGHT", "9 MM · 60 ROUNDS", "#3a2a12", "#8b2f25") },
  medium: { make(add) { const nose = mat("metal", "#a4643f", { wear: .1 }); carton(add, paper("#6c7f4c"), paper("#445230"), .76, .58, .30, (y) => grid(4, 3, .165, .172, (x, z, t) => round(add, x, y, z, .066, .55, .13, nose, t))); }, art: print("MEDIUM", "5.56 · 90 ROUNDS", "#1f2714", "#c9b26a") },
  shells: { make(add) { const body = mat("poly", "#a33229"); carton(add, paper("#93403a"), paper("#5b2623"), .80, .56, .30, (y) => grid(3, 2, .238, .245, (x, z, t) => shell(add, x, y, z, .098, .55, t, body))); }, art: print("SHELLS", "12 GAUGE · 24", "#f0e2c6", "#d8b05c") },
  heavy: { make(add) { const nose = mat("metal", "#565b62"); carton(add, paper("#4d6a94"), paper("#2c405f"), .84, .36, .30, (y) => grid(3, 1, .258, .2, (x, z, t) => round(add, x, y, z, .104, .76, .18, nose, t))); }, art: print("HEAVY", ".50 · 12 ROUNDS", "#e6ebf2", "#c8803a") },

  wood: { make(add) {
    const bark = mat("wood", "#5a3e2a", { rim: .004 }, "#38261a"), end = mat("bone", "#c39a66", { art: 2 }), rope = mat("cloth", "#b59c6c");
    for (const [x, y, z, r, l, turn, k] of LOGS) { const at = (g) => g.rotateY(turn).translate(x, y, z), side = Array.from({ length: 26 }, (_, i) => { const a = i / 26 * PI * 2, q = r * (1 + .035 * sin(a * 3 + k) + (i % 2 ? .035 : -.012)); return [cos(a) * q, sin(a) * q]; });
      add(bark, at(plate(side, l, { r: .002, b: .006, seg: 1 })), { pat: "none", flow: k }); add(end, at(plate(Array.from({ length: 24 }, (_, i) => { const a = i / 24 * PI * 2; return [cos(a) * r * .90, sin(a) * r * .90]; }), l + .010, { r: .002, b: .003, seg: 1 }))); add(bark, at(turned([[0, r * .26], [r * .32, r * .22], [r * .36, r * .15]], { n: 12 }).rotateX(-1.0 - k * .5).translate(-l * .2 + k * .16, r * .55, r * .72))); }
    for (const x of [-.24, .24]) add(rope, hose([[x, .295, 0], [x + .01, .20, .20], [x, -.02, .335], [x - .01, -.22, .335], [x, -.325, .17], [x, -.330, -.17], [x + .01, -.22, -.345], [x, -.02, -.340], [x, .20, -.20]], .017, { closed: true, steps: 70, n: 9 }), { pat: "twist", scale: 34 }); add(rope, ball(.25, .200, .215, .036, [1, .8, .9], 12), { pat: "twist", scale: 34 });
  }, art(x) { for (const [, y, z, r] of LOGS) { x.strokeStyle = "#8a6238"; for (let i = 1; i < 8; i++) { x.lineWidth = .003 + i % 3 * .002; x.beginPath(); for (let k = 0; k <= 40; k++) { const a = k / 40 * PI * 2, q = r * .88 * i / 8 * (1 + .05 * sin(a * 3 + i)); x.lineTo(z + cos(a) * q, y + sin(a) * q); } x.stroke(); } x.lineWidth = .004; for (const a of [.4, 2.3, 4.4]) { x.beginPath(); x.moveTo(z, y); x.lineTo(z + cos(a) * r * .7, y + sin(a) * r * .7); x.stroke(); } } } },

  brick: { make(add) {
    const clay = (c) => mat("rubber", c, { rim: .010, pat: "stipple", scale: 9, deep: .9 }), mortar = mat("rubber", "#a59c8c"), tones = ["#8a4630", "#9a5238", "#7c3d2b"];
    const block = (at, c) => { const hs = []; for (const x of [-.245, 0, .245]) hs.push([[x - .072, -.055], [x + .072, -.055], [x + .072, .055], [x - .072, .055]]); add(clay(c), at(board([[-.41, -.19], [.41, -.19], [.41, .19], [-.41, .19]], .250, { r: .014, b: .010, holes: hs }).rotateX(-PI / 2))); add(hole, at(slab(-.36, .36, -.10, .06, .17, { b: .002 }))); };
    block((g) => g.translate(0, -.205, 0), tones[0]); add(mortar, slab(-.37, .36, -.012, .012, .32, { r: .05, b: .008 }).translate(0, -.068, 0)); block((g) => g.rotateY(.38).translate(.02, .070, 0), tones[1]); block((g) => g.rotateY(-.22).rotateZ(.05).translate(-.05, .335, .01), tones[2]);
    for (const [x, y, z, r] of [[.42, -.30, .16, .040], [-.44, -.305, -.10, .032], [.36, -.31, -.20, .025]]) add(clay(tones[0]), new T.DodecahedronGeometry(r).translate(x, y, z)); for (const [x, z] of [[.28, .19], [-.20, .185]]) add(mortar, ball(x, -.085, z, .030, [1.6, 1, .6], 10));
  } },

  metal: { make(add) {
    const beam = mat("paint", "#66737f", { wear: 1, art: 2 }, "#7c5b44"), cut = mat("metal", "#8c9196"), rust = mat("metal", "#7d4f36");
    for (const [y, turn, l, m] of [[-.150, .12, 1.0, beam], [.170, -.34, .94, beam]]) { const at = (g) => g.rotateY(PI / 2).rotateY(PI / 2 + turn).translate(0, y, 0); const h = l / 2; const hs = [-.32, 0, .32].map((z) => [z * l, 0, .052]); add(m, at(slab(-h, h, .122, .160, .300, { r: .003, b: .006 }).rotateY(0))); add(m, at(slab(-h, h, -.160, -.122, .300, { r: .003, b: .006 }))); add(m, at(board([[-h, -.13], [h, -.13], [h, .13], [-h, .13]], .046, { r: .002, b: .004, holes: hs, seg: 8 })), { lines: [] });
      for (const z of [1, -1]) for (const s of [-1, 1]) { add(m, at(board([[0, 0], [.075, 0], [0, .075]], .014, { r: .002, b: .003 }).rotateY(PI / 2).translate(s * l * .17, -.122, z * .028).scale(1, 1, 1))); } for (const s of [-1, 1]) for (const k of [-.40, -.14, .14, .40]) { add(cut, at(post(0, .156, .176, .020, { n: 6 }).translate(k * l, 0, s * .098))); add(rust, at(post(0, .156, .162, .028, { n: 14 }).translate(k * l, 0, s * .098))); } }
    add(cut, hose([[-.10, .345, -.05], [.04, .350, -.02], [.14, .346, .06]], .014, { n: 8 }));
  } },
};
const LOGS = [[0, -.15, -.172, .165, .95, 0, 0], [.03, -.15, .172, .160, .92, 0, 1], [-.02, .128, 0, .160, .94, .07, 2]];
