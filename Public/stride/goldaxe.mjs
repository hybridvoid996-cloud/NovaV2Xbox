// The gold Axe of Champions: a winged hexagon crest with a dark lightning mark,
// a laurel, and a feathered foot on a long staff. Shapes are traced from a clip
// the player supplied, in its pixels, and sized at the end.
import * as T from "/vendor/three/three.module.min.js";
import { dressed } from "./champion.mjs?v=5";
import { room } from "./blackout.mjs?v=2";

const unit = .00054, foot = -.78, longer = 480, low = 2183, mid = 580, V = T.Vector2;
// The frame leans three degrees; stand it up, then centre it on the staff.
const up = ([x, y]) => new V(x - mid + (700 - y) * .052, low - (y + (x - mid) * .052));
const flip = (points) => points.map((p) => new V(-p.x, p.y)).reverse();
const trace = (list) => list.map(up);

const crest = trace([[488, 92], [806, 208], [755, 545], [580, 657], [398, 555], [300, 243], [497, 133]]);
const mark = trace([[522, 118], [778, 216], [737, 527], [576, 622], [393, 528], [328, 255], [512, 162], [528, 208], [362, 275], [418, 508], [577, 592], [708, 508], [748, 248], [588, 186],
  [668, 346], [470, 318], [510, 434], [648, 424], [583, 552], [578, 474], [478, 498], [430, 288], [556, 268]]);
// Left wing from the longest feather in: outline, half thickness.
const wing = [
  [[[20, 118], [362, 200], [430, 300], [420, 500], [318, 492], [266, 436], [240, 430], [110, 296]], 13],
  [[[0, 103], [365, 198], [345, 262], [138, 213], [170, 305], [103, 299]], 27],
  [[[143, 219], [180, 231], [213, 319], [174, 307]], 21],
  [[[185, 233], [345, 268], [345, 332], [272, 322], [258, 311], [215, 318]], 23],
  [[[248, 268], [345, 290], [345, 338], [273, 325]], 28],
  [[[135, 307], [265, 329], [250, 347], [270, 389], [310, 404], [312, 416], [235, 436]], 22],
  [[[250, 348], [360, 368], [360, 402], [312, 396], [273, 389]], 25],
  [[[304, 361], [365, 374], [365, 420], [319, 413]], 29],
  [[[262, 439], [372, 412], [378, 492], [312, 499]], 20],
].map(([points, thick]) => [trace(points), thick]);
const under = [
  [[[495, 612], [660, 606], [672, 650], [655, 712], [522, 716], [495, 655]], 30],
  [[[400, 556], [494, 610], [490, 655], [472, 655]], 22],
  [[[755, 546], [661, 606], [670, 650], [685, 648]], 22],
].map(([points, thick]) => [trace(points), thick]);
const leaves = [
  [[232, 38], [285, 112], [362, 88], [335, 138], [284, 156], [238, 122]],
  [[235, 162], [290, 196], [342, 155], [332, 208], [295, 228], [252, 208]],
  [[265, 242], [318, 246], [342, 215], [343, 262], [320, 276], [285, 268]],
  [[300, 294], [350, 294], [357, 250], [380, 292], [360, 325], [328, 322]],
  [[345, 345], [398, 332], [392, 280], [432, 312], [440, 348], [388, 368]],
  [[415, 395], [468, 370], [447, 302], [505, 338], [523, 383], [470, 414]],
].map((points) => trace(points.map(([x, y]) => [x, y + 405])));
const stem = trace([[268, 435], [276, 500], [290, 590], [322, 668], [378, 732], [452, 776], [560, 802]]);

// Grime gathers along the mark and the seams between feathers.
const span = { x: -600, y: 1420, w: 1200, h: 740 };
function grime() {
  const W = 400, H = 246, data = new Uint8Array(W * H * 4);
  const sides = (polys) => polys.flatMap((p) => p.map((a, i) => { const b = p[(i + 1) % p.length], dx = b.x - a.x, dy = b.y - a.y; return [a.x, a.y, dx, dy, 1 / (dx * dx + dy * dy)]; }));
  const near = (list, x, y) => { let d = 1e9; for (const [ax, ay, dx, dy, k] of list) { const t = Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy) * k)), u = x - ax - dx * t, v = y - ay - dy * t; d = Math.min(d, u * u + v * v); } return Math.sqrt(d); };
  const dark = sides([mark]), lip = sides([crest]), seams = sides(wing.slice(2).map(([p]) => p));
  for (let j = 0, o = 0; j < H; j++) for (let i = 0; i < W; i++, o += 4) {
    const x = span.x + (i + .5) / W * span.w, y = span.y + (j + .5) / H * span.h, h = Math.sin(i * 12.99 + j * 78.23) * 43758.5, n = h - Math.floor(h);
    const s = (1 - .62 * Math.exp(-near(dark, x, y) / 11)) * (1 - .72 * Math.exp(-near(seams, -Math.abs(x), y) / 7)) * (1 - .6 * Math.exp(-near(lip, x, y) / 14)) * (.96 + .04 * n);
    data[o] = 255 * s ** .7; data[o + 1] = 255 * s; data[o + 2] = 255 * s ** 1.6; data[o + 3] = 255;
  }
  const t = new T.DataTexture(data, W, H); t.magFilter = t.minFilter = T.LinearFilter; t.needsUpdate = true; return t;
}

const kinds = { face: [], edge: [], rim: [], ink: [], well: [], staff: [], band: [] };
function put(kind, geometry) {
  const g = geometry.index ? geometry.toNonIndexed() : geometry;
  kinds[kind].push(g);
}
// A plate with sloped edges, its two faces and its sides in different paints.
function plate(points, thick, cap, rim, bevel = 6, z = 0) {
  const g = new T.ExtrudeGeometry(new T.Shape(points), { depth: thick * 2 - bevel * 2, bevelEnabled: true, bevelSize: bevel, bevelOffset: -bevel, bevelThickness: bevel, bevelSegments: 1 });
  g.translate(0, 0, z - thick + bevel);
  for (const { start, count, materialIndex } of g.groups) {
    const part = new T.BufferGeometry();
    for (const k of ["position", "normal"]) part.setAttribute(k, new T.BufferAttribute(g.attributes[k].array.slice(start * 3, (start + count) * 3), 3));
    put(materialIndex ? rim : cap, part);
  }
}
const turn = (kind, rows, sides = 28) => put(kind, new T.LatheGeometry(rows.map(([r, y]) => new V(r, low - y)), sides));
function merge(list) {
  const n = list.reduce((a, g) => a + g.attributes.position.count, 0), out = new T.BufferGeometry();
  const position = new Float32Array(n * 3), normal = new Float32Array(n * 3), uv = new Float32Array(n * 2);
  let at = 0;
  for (const g of list) { position.set(g.attributes.position.array, at * 3); normal.set(g.attributes.normal.array, at * 3); at += g.attributes.position.count; }
  for (let i = 0; i < n; i++) { uv[i * 2] = (position[i * 3] - span.x) / span.w; uv[i * 2 + 1] = (position[i * 3 + 1] - span.y) / span.h; }
  // The staff is stretched below its collar, longer than in the clip.
  for (let i = 1; i < position.length; i += 3) if (position[i] > low - 1100) position[i] += longer;
  out.setAttribute("position", new T.BufferAttribute(position, 3)); out.setAttribute("normal", new T.BufferAttribute(normal, 3)); out.setAttribute("uv", new T.BufferAttribute(uv, 2));
  // Turned on its handle so the crest, not its edge, faces whoever is looking.
  return out.scale(unit, unit, unit).rotateY(1.35).translate(.013, foot, .07);
}

let parts;
function build() {
  // Crest: a gold floor, a raised gold rim and the dark mark standing on it.
  plate(crest, 34, "face", "edge", 5);
  const hole = trace([[518, 116], [787, 209], [743, 533], [577, 632], [386, 535], [320, 250], [508, 152]]);
  crest.forEach((p, i) => {
    const n = (i + 1) % crest.length, side = new T.Shape([p, crest[n], hole[n], hole[i]]);
    put("rim", new T.ExtrudeGeometry(side, { depth: 92, bevelEnabled: false }).translate(0, 0, -46));
  });
  plate(mark, 44, "ink", "well", 8);
  for (const [points, thick] of wing) { plate(points, thick, "face", "edge"); plate(flip(points), thick, "face", "edge"); }
  for (const [points, thick] of under) plate(points, thick, "face", "edge");
  for (const points of leaves) { plate(points, 22, "face", "edge", 6); plate(flip(points), 22, "face", "edge", 6); }
  for (const side of [1, -1]) put("edge", new T.TubeGeometry(new T.CatmullRomCurve3(stem.map((p) => new T.Vector3(p.x * side, p.y, 0))), 40, 12, 8));
  // Collar, staff and the foot.
  turn("band", [[0, 700], [46, 712], [46, 748], [0, 748]]);
  turn("staff", [[0, 742], [48, 742], [52, 748], [52, 768], [48, 775], [38, 778], [37, 990], [34, 1002], [29, 1885], [36, 1887], [41, 1893], [55, 1978], [57, 1990], [50, 2002], [0, 2002]]);
  turn("band", [[0, 1998], [50, 1998], [51, 2032], [0, 2034]]);
  for (let i = 0; i < 3; i++) {
    const y = 2026 + i * 36, w = 82 - i * 5, tip = [148, 126, 98][i];
    const p = [[0, y], [w, y + 44], [w - 2, y + 62 + (i === 2 ? 0 : 6)], [w - 14, y + (i === 2 ? 85 : tip * .62)], [0, y + 24]];
    const right = p.map(([x, v]) => new V(x, low - v));
    plate([...right, ...right.slice(1, 4).reverse().map((q) => new V(-q.x, q.y))], 30 - i * 4, "edge", "edge", 5);
  }
  const map = grime(), envMap = room();
  const paint = (color, o) => new T.MeshStandardMaterial({ color, metalness: .45, roughness: .38, envMap, envMapIntensity: .55, emissive: color, emissiveIntensity: .14, side: T.DoubleSide, ...o });
  const paints = {
    face: paint(0xffd336, { map, emissiveMap: map, emissiveIntensity: .3 }),
    edge: paint(0xc98a14, { emissiveIntensity: .12 }),
    rim: paint(0xffd336, { emissiveIntensity: .24 }),
    ink: paint(0x57534e, { metalness: .1, roughness: .6, envMapIntensity: .2 }),
    well: paint(0x15120f, { metalness: .1, roughness: .7, envMapIntensity: .15 }),
    staff: paint(0xd99a18, { roughness: .3, envMapIntensity: .75 }),
    band: paint(0x35333a, { metalness: .3, roughness: .4, envMapIntensity: .4 }),
  };
  return Object.entries(kinds).map(([k, list]) => [merge(list), paints[k]]);
}

export function goldAxe() {
  parts ??= build();
  const g = new T.Group(), [main, ...rest] = parts.map(([geometry, paint]) => new T.Mesh(geometry, paint));
  dressed(g, main, null, { hit: ["#fff6cf", "#ffd84a", "#ffab1f", "#ffffff"], sound: "goldaxe", trail: [.32, .59] });
  for (const m of rest) { m.castShadow = true; m.frustumCulled = false; g.add(m); }
  return g;
}
