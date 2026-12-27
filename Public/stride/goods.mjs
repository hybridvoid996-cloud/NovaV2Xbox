// Healing items, ammo and building materials. The two glass potions are built
// here, everything else comes out of the workshop. Every model is about one unit
// across and sits around its own centre.
import * as T from "/vendor/three/three.module.min.js";
import { soon } from "./forged.mjs?v=151";
export { stocked } from "./forged.mjs?v=151";
const { PI, sin, cos } = Math, V2 = T.Vector2;

// Parts are [shape, color, position, rotation, material]. Parts that share a
// material join into one mesh and keep their smooth edges.
const turned = (points, n = 20) => new T.LatheGeometry(points.map(([r, y]) => new V2(r, y)), n);
const pipe = (a, b, h, n = 16) => new T.CylinderGeometry(a, b, h, n);
const block = (w, h, d) => new T.BoxGeometry(w, h, d);
// Potion colours run from deep blue at the bottom to teal at the surface.
const juice = (low, high, stops) => { const mix = stops.map((c) => new T.Color(c)), out = new T.Color(); return (p) => { const k = Math.max(0, Math.min(.999, (p.y - low) / (high - low))) * (mix.length - 1), i = Math.floor(k); return out.copy(mix[i]).lerp(mix[i + 1], k - i); }; };
// Air bubbles and little crystals just under the glass.
const bubbles = (n, reach, y0, y1) => Array.from({ length: n }, (_, i) => { const y = y0 + (y1 - y0) * ((i * .4142 + .07 * (i % 3) + .1) % 1), a = i * 2.399, r = reach(y), big = .012 + (i * 7 % 5) * .0045; return [i % 3 ? new T.SphereGeometry(big, 8, 6).scale(1, 1.25, 1) : new T.OctahedronGeometry(big * 1.5), i % 3 ? "#bff0ff" : "#2f6fe8", [cos(a) * r, y, sin(a) * r], [i, i * 2, 0], "spark"]; });
const recipes = {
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
// The same model lies on the ground, sits in your hand and poses for its icon.
export function trinket(id) {
  if (!recipes[id]) return soon(id);
  const g = new T.Group();
  for (const [kind, shape] of shapesOf(id)) { const m = new T.Mesh(shape, materials()[kind]); m.castShadow = kind !== "glass"; if (kind === "glass") m.renderOrder = 2; g.add(m); }
  return g;
}
export const iconOf = (id) => "./gear/" + id + ".webp?v=2";
