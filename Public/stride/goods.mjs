// Healing items, ammo and building materials, built in code. Every model is
// about one unit across and sits around its own centre.
import * as T from "/vendor/three/three.module.min.js";
const { PI, sin, cos } = Math, V2 = T.Vector2;
const brass = "#f6c044", deep = "#b07a1e", copper = "#ea8648", lead = "#c3cbd9", steel = "#b9c3d1", dark = "#4c5566", white = "#f4f5f2", red = "#e0393e";

// Parts are [shape, color, position, rotation, material]. Parts that share a
// material join into one mesh and keep their smooth edges.
const turned = (points, n = 20) => new T.LatheGeometry(points.map(([r, y]) => new V2(r, y)), n);
const pipe = (a, b, h, n = 16) => new T.CylinderGeometry(a, b, h, n);
const block = (w, h, d) => new T.BoxGeometry(w, h, d);
function slab(w, h, d, r = .06, b = .025, holes = []) {
  const s = new T.Shape(), x = w / 2 - b, y = h / 2 - b;
  s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.quadraticCurveTo(x, -y, x, -y + r); s.lineTo(x, y - r); s.quadraticCurveTo(x, y, x - r, y); s.lineTo(-x + r, y); s.quadraticCurveTo(-x, y, -x, y - r); s.lineTo(-x, -y + r); s.quadraticCurveTo(-x, -y, -x + r, -y);
  for (const [cx, cy, cr] of holes) s.holes.push(new T.Path().absarc(cx, cy, cr, 0, PI * 2, true));
  return new T.ExtrudeGeometry(s, { depth: d - b * 2, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 2, curveSegments: 8 }).translate(0, 0, -d / 2 + b);
}
const round = (r, h, tip, nose, k = .72) => [
  [turned([[0, 0], [r * 1.06, 0], [r * 1.06, h * .05], [r * .9, h * .07], [r * .9, h * .1], [r, h * .12], [r, h * .66], [r * k, h * .74], [r * k, h * .82]]), brass],
  [turned([[r * k * .97, h * .8], [r * k * .9, h * .9], [r * k * .55, h + tip * .6], [0, h + tip]]), nose],
];
const shell = (r, h) => [[turned([[0, 0], [r * 1.1, 0], [r * 1.1, h * .05], [r, h * .07], [r, h * .27]]), brass], [turned([[r * .985, h * .26], [r * .985, h * .95], [r * .9, h], [0, h * .97]]), red], [pipe(r * .995, r * .995, h * .03), "#8f1d24", [0, h * .5, 0]]];
// Stand copies of something in a low open box.
function carton(list, color, edge, spots, w, d, h = .3) {
  const out = [[block(w, .05, d), edge, [0, -.3, 0]]];
  for (const s of [-1, 1]) out.push([block(.045, h, d), color, [s * w / 2, -.32 + h / 2, 0]], [block(w, h, .045), color, [0, -.32 + h / 2, s * d / 2]], [block(.055, .05, d + .05), edge, [s * w / 2, -.32 + h, 0]], [block(w + .05, .05, .055), edge, [0, -.32 + h, s * d / 2]]);
  spots.forEach(([x, z, tilt = 0], i) => list.forEach(([g, c, p = [0, 0, 0]]) => out.push([g.clone().translate(...p).rotateZ(tilt).translate(x, -.28 + (i % 3) * .012, z), c, [0, 0, 0], [0, 0, 0], "shine"])));
  return out;
}
const gridOf = (nx, nz, sx, sz) => Array.from({ length: nx * nz }, (_, i) => [(i % nx - (nx - 1) / 2) * sx, ((i / nx | 0) - (nz - 1) / 2) * sz, sin(i * 5.3) * .05]);
function log(x, y, z, r, l, turn = 0) {
  const at = (g) => g.rotateZ(PI / 2).rotateY(turn).translate(x, y, z), parts = [[at(pipe(r, r * 1.04, l, 11)), "#8a5a34"]];
  for (const s of [-1, 1]) for (const [k, c] of [[.99, "#f0cf95"], [.72, "#d9a866"], [.5, "#f3d7a2"], [.24, "#cf9a57"]]) parts.push([at(pipe(r * k, r * k, .012 + (1 - k) * .012, 14).translate(0, s * (l / 2 + .004), 0)), c]);
  for (const a of [.5, 2.1, 3.9, 5.2]) parts.push([at(block(.02, l * .86, .03).translate(0, 0, r).rotateY(a)), "#6a4124"]);
  return parts;
}
function beam(x, y, z, l, turn, tone = "#9fb0c4") {
  const at = (g) => g.rotateY(turn).translate(x, y, z), out = [[at(block(.3, .05, l).translate(0, .14, 0)), tone], [at(block(.3, .05, l).translate(0, -.14, 0)), tone], [at(block(.055, .26, l)), "#7f90a6"]];
  for (const s of [-1, 1]) for (const k of [-.36, -.12, .12, .36]) out.push([at(new T.SphereGeometry(.018, 6, 4).translate(s * .1, .166, k * l)), "#e4edf8"]);
  return out;
}
// Potion colours run from deep blue at the bottom to teal at the surface.
const juice = (low, high, stops) => { const mix = stops.map((c) => new T.Color(c)), out = new T.Color(); return (p) => { const k = Math.max(0, Math.min(.999, (p.y - low) / (high - low))) * (mix.length - 1), i = Math.floor(k); return out.copy(mix[i]).lerp(mix[i + 1], k - i); }; };
// Air bubbles and little crystals just under the glass.
const bubbles = (n, reach, y0, y1) => Array.from({ length: n }, (_, i) => { const y = y0 + (y1 - y0) * ((i * .4142 + .07 * (i % 3) + .1) % 1), a = i * 2.399, r = reach(y), big = .012 + (i * 7 % 5) * .0045; return [i % 3 ? new T.SphereGeometry(big, 8, 6).scale(1, 1.25, 1) : new T.OctahedronGeometry(big * 1.5), i % 3 ? "#bff0ff" : "#2f6fe8", [cos(a) * r, y, sin(a) * r], [i, i * 2, 0], "spark"]; });
const spiral = () => { const p = []; for (let i = 0; i < 40; i++) { const a = i / 40 * PI * 7, r = .06 + i / 40 * .2; p.push(new T.Vector3(cos(a) * r, sin(a) * r, 0)); } return new T.TubeGeometry(new T.CatmullRomCurve3(p), 80, .008, 4); };
const recipes = {
  bandage: () => [
    [pipe(.29, .29, .4, 28).rotateX(PI / 2), white], [pipe(.09, .09, .42, 14).rotateX(PI / 2), "#b9a781"], [spiral().translate(0, 0, .202), "#c9c3b4"], [spiral().translate(0, 0, -.202), "#c9c3b4"],
    [block(.5, .022, .4), "#e9e6dc", [.24, -.28, 0]], [block(.2, .022, .4), "#f4f1e8", [.55, -.25, 0], [0, 0, .3]],
    [block(.17, .012, .055), red, [0, .293, 0]], [block(.055, .012, .17), red, [0, .293, 0]],
  ],
  kit: () => {
    const out = [[slab(1.06, .7, .36, .12, .035), white], [slab(1.085, .16, .39, .05, .03), red, [0, .02, 0]], [pipe(.215, .215, .42, 28).rotateX(PI / 2), red, [0, .02, 0]], [pipe(.185, .185, .434, 28).rotateX(PI / 2), white, [0, .02, 0]]];
    for (const s of [-1, 1]) {
      out.push([block(.25, .085, .012), red, [0, .02, s * .219]], [block(.085, .25, .012), red, [0, .02, s * .219]], [block(.1, .1, .42), steel, [s * .34, .17, 0], [0, 0, 0], "shine"], [block(.05, .13, .05), dark, [s * .17, .39, 0]]);
      for (const y of [-.27, .27]) out.push([slab(.17, .17, .4, .07, .03), red, [s * .455, y, 0]]);
    }
    return [...out, [slab(.42, .075, .085, .03, .015), dark, [0, .45, 0]]];
  },
  // A little corked vial.
  cell: () => {
    const inner = [[0, -.455], [.07, -.45], [.13, -.42], [.175, -.36], [.21, -.27], [.238, -.14], [.252, .0], [.25, .03]], wide = (y) => .13 + .12 * Math.min(1, Math.max(0, (y + .43) / .42)) ** .6;
    return [
      [turned([[0, -.49], [.08, -.483], [.15, -.45], [.2, -.385], [.238, -.28], [.268, -.14], [.282, .02], [.278, .11], [.25, .185], [.2, .235], [.172, .26], [.168, .3], [.185, .312], [.185, .335], [.165, .345]], 32), "#e8fbff", [0, 0, 0], [0, 0, 0], "glass"],
      [turned(inner, 32), juice(-.45, .03, ["#0b0f6e", "#1226b4", "#1a52d0", "#2e9ccb", "#5fd6c6"]), [0, 0, 0], [0, 0, 0], "juice"],
      [pipe(.25, .25, .012, 32), "#8fe6d4", [0, .032, 0], [0, 0, 0], "spark"], [pipe(.2, .2, .014, 28), "#d3f7ea", [.02, .034, .02], [0, 0, 0], "spark"],
      [turned([[0, .16], [.135, .16], [.155, .3], [.178, .33], [.212, .52], [.205, .545], [.19, .55]], 22), (p) => new T.Color("#8f7a5c").lerp(new T.Color("#b7a07c"), .5 + .5 * sin(p.y * 47 + p.x * 23)), [0, 0, 0]], [pipe(.192, .192, .012, 22), "#d8c5a2", [0, .548, 0]], [pipe(.1, .1, .014, 16), "#c9b48e", [.02, .549, 0]],
      ...bubbles(16, wide, -.4, -.03),
    ];
  },
  // A round jar with a clamped lid and a ribbon.
  tank: () => {
    const ball = (r, from, to, n = 16) => Array.from({ length: n + 1 }, (_, i) => { const a = from + (to - from) * i / n; return [Math.max(0, r * sin(a)), -.08 - r * cos(a)]; }), steelish = (p) => new T.Color("#8e959c").lerp(new T.Color("#e6e9ea"), .5 + .5 * sin(Math.atan2(p.z, p.x) * 5));
    const out = [
      [turned([...ball(.42, 0, 2.42), [.272, .25], [.272, .3]], 40), "#e8fbff", [0, 0, 0], [0, 0, 0], "glass"],
      [turned(ball(.385, 0, 1.78), 40), juice(-.46, .0, ["#1d0a80", "#2114c4", "#173fd2", "#1f8fcb", "#55d2c8"]), [0, 0, 0], [0, 0, 0], "juice"],
      [pipe(.376, .376, .012, 40), "#86e2d2", [0, .002, 0], [0, 0, 0], "spark"], [pipe(.3, .3, .014, 36), "#c6f3e8", [.03, .004, .03], [0, 0, 0], "spark"],
      [pipe(.292, .292, .13, 32), "#4b5a3d", [0, .325, 0]], [new T.TorusGeometry(.297, .016, 8, 40).rotateX(PI / 2), "#dfe4e8", [0, .272, 0], [0, 0, 0], "shine"], [new T.TorusGeometry(.303, .016, 8, 40).rotateX(PI / 2), "#dfe4e8", [0, .378, 0], [0, 0, 0], "shine"],
      [turned([[.28, .385], [.335, .39], [.345, .405], [.345, .455], [.325, .48], [.26, .485], [.255, .474]], 36), steelish, [0, 0, 0], [0, 0, 0], "shine"], [pipe(.258, .258, .012, 32), "#b8a27c", [0, .474, 0]], [new T.TorusGeometry(.17, .008, 6, 32).rotateX(PI / 2), "#8f7b58", [0, .481, 0]],
      ...bubbles(26, (y) => .37 * Math.sqrt(Math.max(.02, 1 - ((y + .08) / .385) ** 2)), -.4, -.05),
    ];
    // The wire clamp on one side.
    const wire = (points, r = .013) => [new T.TubeGeometry(new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p))), 24, r, 6), "#c9d0d6", [0, 0, 0], [0, 0, 0], "shine"];
    for (const z of [-.07, .07]) out.push(wire([[-.3, .28, z], [-.4, .3, z * 1.2], [-.45, .42, z], [-.37, .52, z * .7], [-.28, .5, z * .5]]), wire([[-.31, .34, z], [-.42, .24, z], [-.53, .16, z * .8], [-.57, .06, z * .4]]));
    out.push(wire([[-.45, .42, -.08], [-.47, .43, 0], [-.45, .42, .08]]), wire([[-.57, .06, -.03], [-.6, .03, 0], [-.57, .06, .03]], .017), [block(.035, .1, .1), "#e9edf0", [-.33, .43, 0], [0, 0, .2], "shine"]);
    // The ribbon on the other.
    out.push([new T.TorusGeometry(.312, .02, 6, 40).rotateX(PI / 2), "#4b34c9", [0, .255, 0]], [new T.IcosahedronGeometry(.055, 1), "#5a3fe0", [.335, .25, .02]], [new T.TorusGeometry(.05, .02, 6, 14), "#6a50ee", [.37, .29, .02], [0, .6, .6]], [new T.TorusGeometry(.045, .018, 6, 14), "#4b34c9", [.36, .28, -.05], [.5, .2, .2]], [block(.05, .24, .012), "#5a3fe0", [.395, .12, .05], [0, .5, .28]], [block(.05, .2, .012), "#cfc7ff", [.44, .13, -.02], [.2, -.4, .55]]);
    return out;
  },
  light: () => carton(round(.062, .36, .07, copper, .86), "#e8a53a", "#a86a1c", gridOf(5, 3, .14, .15), .78, .52),
  medium: () => carton(round(.07, .56, .12, copper), "#83c24e", "#467f2b", gridOf(4, 3, .165, .17), .76, .58),
  shells: () => carton(shell(.1, .56), "#e64c3e", "#96211d", gridOf(3, 2, .235, .24), .8, .56),
  heavy: () => carton(round(.11, .78, .17, lead, .66), "#5596ec", "#27529a", gridOf(3, 1, .26, .2), .84, .36),
  wood: () => [...log(0, -.15, -.17, .165, .95), ...log(.03, -.15, .17, .16, .92), ...log(-.02, .13, 0, .16, .94, .07)],
  brick: () => { const g = () => slab(.82, .3, .25, .03, .02, [[-.23, 0, .062], [0, 0, .062], [.23, 0, .062]]).rotateX(-PI / 2); return [[g(), "#b95a3c", [0, -.17, 0]], [g().rotateY(.42), "#cd6f4a", [.02, .085, 0]], [block(.83, .015, .31), "#e6b691", [0, -.04, 0]]]; },
  metal: () => [...beam(0, -.15, 0, 1, PI / 2 + .12), ...beam(.02, .17, 0, .94, PI / 2 - .34, "#b3c3d6")],
};

const lively = (m, code) => { m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\n" + code); }; m.customProgramCacheKey = () => code; return m; };
let inks;
const materials = () => inks ??= {
  solid: new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }),
  shine: new T.MeshPhongMaterial({ vertexColors: true, specular: 0xffe9b5, shininess: 46, side: T.DoubleSide }),
  // Lit from inside, so the blues stay rich in the shade.
  juice: lively(new T.MeshPhongMaterial({ vertexColors: true, specular: 0x9fe8ff, shininess: 70 }), "totalEmissiveRadiance+=diffuseColor.rgb*.2;"),
  spark: new T.MeshBasicMaterial({ vertexColors: true }),
  // Clear in the middle, bright around the edge.
  glass: lively(new T.MeshPhongMaterial({ vertexColors: true, specular: 0xffffff, shininess: 160, transparent: true, depthWrite: false }), "float rim=1.-abs(dot(normalize(vViewPosition),normal));diffuseColor.a=.1+.85*rim*rim*rim;totalEmissiveRadiance+=vec3(.55,.8,.9)*rim*rim;"),
};
const made = new Map();
function shapesOf(id) {
  if (made.has(id)) return made.get(id);
  const bins = {}, tint = new T.Color(), m = new T.Matrix4(), q = new T.Quaternion(), one = new T.Vector3(1, 1, 1);
  for (const [shape, color, at = [0, 0, 0], spin = [0, 0, 0], kind = "solid"] of recipes[id]()) {
    const g = shape.index ? shape.toNonIndexed() : shape.clone(), bin = bins[kind] ??= { position: [], normal: [], color: [] };
    const own = g.attributes.position.array.slice(), spot = new T.Vector3(), live = typeof color === "function";
    g.applyMatrix4(m.compose(new T.Vector3(...at), q.setFromEuler(new T.Euler(...spin)), one)); if (!live) tint.set(color);
    bin.position.push(...g.attributes.position.array); bin.normal.push(...g.attributes.normal.array);
    for (let i = 0; i < g.attributes.position.count; i++) { if (live) tint.copy(color(spot.fromArray(own, i * 3))); bin.color.push(tint.r, tint.g, tint.b); }
  }
  const list = Object.entries(bins).map(([kind, bin]) => { const g = new T.BufferGeometry(); for (const k in bin) g.setAttribute(k, new T.Float32BufferAttribute(bin[k], 3)); return [kind, g]; });
  made.set(id, list); return list;
}
export const goodIds = Object.keys(recipes);
// The same model lies on the ground, sits in your hand and poses for its icon.
export function trinket(id) {
  const g = new T.Group();
  for (const [kind, shape] of shapesOf(id)) { const m = new T.Mesh(shape, materials()[kind]); m.castShadow = kind !== "glass"; if (kind === "glass") m.renderOrder = 2; g.add(m); }
  return g;
}
export const iconOf = (id) => "./gear/" + id + ".webp";
