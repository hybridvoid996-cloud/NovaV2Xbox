import {zoneTerrain,zoneWalls} from "./zone.mjs?v=140";
import { skydock } from "./skydock.mjs?v=1";
// Stormwake, the battle royale island. Pure data and maths: no drawing here,
// so the same world drives collision, bots, the map and the tests.
export const H = 3.05, CELL = 4, SPAN = 300, SEA = 1;
// Terrain corners sit on the edges of the building grid.
export const X0 = -602, Z0 = -600, LIMIT = 590;
const { abs, min, max, floor, hypot, sin, cos, sign, PI } = Math;
export const clamp = (v, a = 0, b = 1) => max(a, min(b, v));
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export function seeded(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const speck = (x, y) => {
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
};
export function noise(x, y) {
  const i = floor(x), j = floor(y), u = smooth(0, 1, x - i), v = smooth(0, 1, y - j);
  const a = speck(i, j), b = speck(i + 1, j), c = speck(i, j + 1), d = speck(i + 1, j + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
const fbm = (x, y) => noise(x, y) * .55 + noise(x * 2.1 + 7, y * 2.1 + 3) * .3 + noise(x * 4.3 + 1, y * 4.3 + 9) * .15;

// level: height of the plateau in storeys. kind: what gets built there.
// West is +x and north is +z, so the map shows +x on its left.
export const places = [
  { name: "Crown Central", x: 10, z: -10, r: 84, level: 2, kind: "city" },
  { name: "Lighthouse Cove", x: 390, z: 190, r: 52, level: 1, kind: "harbour" },
  { name: "Copper Depot", x: -262, z: -34, r: 60, level: 2, kind: "yard" },
  { name: "Willowbrook", x: 200, z: 278, r: 50, level: 3, kind: "village" },
  { name: "Amber Orchard", x: -205, z: -235, r: 54, level: 3, kind: "farm" },
  { name: "Frostcrown", x: -172, z: 272, r: 48, level: 12, kind: "summit" },
  { name: "Dustbowl Junction", x: 245, z: -165, r: 56, level: 2, kind: "market" },
  { name: "Skylark Station", x: -50, z: 178, r: 46, level: 5, kind: "dish" },
  { name: "Maple Hollow", x: -80, z: -345, r: 56, level: 2, kind: "suburb" },
  { name: "Glacier Works", x: -322, z: 160, r: 54, level: 4, kind: "yard" },
  { name: "Mirewood", x: 92, z: -236, r: 54, level: 0, kind: "lake" },
  { name: "Ravenhold", x: 172, z: 138, r: 50, level: 6, kind: "castle" },
  { name: "Sandglass Ruins", x: 352, z: -22, r: 56, level: 2, kind: "ruins" },
  { name: "Wishing Crater", x: 52, z: 318, r: 50, level: 1, kind: "crater" },
  { name: "Pinwheel Pier", x: -345, z: -190, r: 58, level: 1, kind: "carnival" },
];
// Places with paved ground instead of grass.
export const paved = places.filter((p) => ["city", "yard", "market", "harbour", "carnival", "castle"].includes(p.kind));
// A separate islet where everyone waits for liftoff.
export const camp = { name: "The Landing", x: -500, z: -490, r: 40, level: 1, kind: "camp" };

// Two rivers cut the island up. Bridges carry the roads over them.
export const rivers = [
  [[-140, 172], [-140, 92], [-120, 10], [-92, -92], [-66, -135], [-4, -135], [48, -190], [92, -236], [112, -300], [112, -350], [132, -500]],
  [[-140, 92], [-60, 100], [66, 100], [150, 62], [250, 66], [320, 78], [500, 96]],
];
// along: the way you walk across.
export const bridges = [
  { x: -130, z: 50, along: "x" }, { x: -104, z: -46, along: "x" }, { x: -35, z: -135, along: "z" },
  { x: 112, z: -325, along: "x" }, { x: 20, z: 100, along: "z" }, { x: 234, z: 66, along: "z" },
];
const over = (i, back) => { const { x, z, along } = bridges[i], a = along === "x" ? [[x - 30, z], [x + 30, z]] : [[x, z - 30], [x, z + 30]]; return back ? a.reverse() : a; };
const spotOf = (i) => [places[i].x, places[i].z];
export const roads = [
  [spotOf(0), ...over(1, true), spotOf(2)], [spotOf(0), ...over(0, true), spotOf(9)], [spotOf(9), [-262, 238], spotOf(5)], [spotOf(9), [-312, 60], spotOf(2)],
  [spotOf(0), ...over(2, true), [-60, -240], spotOf(8)], [spotOf(8), [-150, -300], spotOf(4)], [spotOf(4), [-280, -230], spotOf(14)], [spotOf(14), [-318, -100], spotOf(2)],
  [spotOf(8), ...over(3), [190, -262], spotOf(6)], [spotOf(0), [130, -66], spotOf(6)], [spotOf(6), [318, -110], spotOf(12)], [spotOf(12), [250, 4], ...over(5), spotOf(11)],
  [spotOf(0), ...over(4), [20, 170], spotOf(7)], [[20, 170], [40, 240], spotOf(13)], [[20, 170], [100, 160], spotOf(11)], [spotOf(11), [214, 214], spotOf(3)], [spotOf(3), [300, 262], spotOf(1)], [spotOf(13), [120, 296], spotOf(3)],
];
function toSegment(x, z, [ax, az], [bx, bz]) {
  const t = clamp(((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2));
  return hypot(x - ax - (bx - ax) * t, z - az - (bz - az) * t);
}
const along = (lines) => (x, z) => { let best = Infinity; for (const l of lines) for (let i = 1; i < l.length; i++) best = min(best, toSegment(x, z, l[i - 1], l[i])); return best; };
export const roadAt = along(roads), riverAt = along(rivers);
// Sandy footpaths on the waiting island. How far you are from the nearest one.
const trails = [[0, 20, 0], [0, -21, 0], [24, -4, 0], [22, 10, 1], [-17, -13, 0], [-17, 11, 0], [-44, -.5, 0]].map(([u, v]) => [[camp.x, camp.z], [camp.x + u, camp.z + v]]), trodden = along(trails);
export const pathAt = (x, z) => { const out = hypot(x - camp.x, z - camp.z); return out > 60 ? 99 : min(trodden(x, z) - 1.5, abs(out - 11.5) - 1.1, out - 8.2); };

// How cold, dry, autumnal and swampy it is somewhere, each from 0 to 1.
export function climate(x, z) {
  const n = (fbm(x / 46 + 13, z / 46 + 5) - .5) * 74, near = (cx, cz, a, b, stretch = 1) => 1 - smooth(a, b, hypot(x - cx, (z - cz) * stretch) + n);
  const snow = near(-262, 246, 158, 184), sand = near(345, -122, 172, 194) * (1 - snow), swamp = near(92, -238, 72, 92) * (1 - sand), autumn = near(-210, -292, 190, 214) * (1 - snow) * (1 - swamp);
  return [snow, sand, autumn, swamp];
}
// Flat topped rocks standing in the desert: x, z, radius, storeys.
const buttes = [[178, -88, 15, 5], [330, -232, 20, 6], [288, -258, 11, 4], [432, -96, 17, 6], [408, -158, 12, 4], [296, -70, 9, 3], [186, -206, 10, 3]];
const bays = [[250, 470, 92], [-440, 20, 58], [10, -478, 66], [470, 40, 40]];

// Land rises in flat terraces one storey tall, so anything built on the
// island lines up with the building grid. Slopes join the terraces.
function storeys(x, z) {
  const out = hypot(x - camp.x, z - camp.z);
  if (out < 90) return 1.02 * (1 - smooth(camp.r, camp.r + 22, out));
  const dx = x - 20, dz = z - 10, r = hypot(dx, dz), a = Math.atan2(dz, dx);
  const shore = 452 + 24 * sin(a * 2 + .4) + 20 * sin(a * 5 + 1.3) + 11 * sin(a * 11) + 40 * (fbm(x / 52 + 40, z / 52) - .5);
  let land = smooth(0, 58, shore - r);
  for (const [bx, bz, br] of bays) land = min(land, smooth(br * .72, br * 1.2, hypot(x - bx, z - bz) + 16 * (noise(x / 26, z / 26) - .5)));
  let level = 1.2 + 3.5 * smooth(.32, .72, fbm(x / 150 + 3, z / 150));
  // The Frostcrown massif, with a ragged ridge running towards the coast.
  const peak = hypot(x + 172, z - 272), ridge = toSegment(x, z, [-172, 272], [-330, 300]);
  level += 11.5 * (1 - smooth(24, 150, peak)) + 6 * (1 - smooth(8, 84, ridge)) + 2.4 * (1 - smooth(70, 190, peak)) * noise(x / 21, z / 21);
  level += 3.6 * (1 - smooth(10, 110, hypot(x - 172, z - 138)));
  for (const [bx, bz, br, tall] of buttes) level += tall * (1 - smooth(br, br + 9, hypot(x - bx, z - bz) + 5 * noise(x / 7, z / 7)));
  for (const p of places) {
    const w = 1 - smooth(p.r, p.r * 1.75, hypot(x - p.x, z - p.z));
    level += (p.level + .02 - level) * w;
    land = max(land, w);
  }
  // Something fell here once: a bowl with a raised rim.
  const rim = hypot(x - 52, z - 318); level += 3.4 * smooth(52, 66, rim) * (1 - smooth(74, 104, rim));
  for (const b of bridges) level += (1.02 - level) * (1 - smooth(31, 45, hypot(x - b.x, z - b.z)));
  return level * land * smooth(8.5, 19, riverAt(x, z));
}
const terrace = (v) => { const n = floor(v); return n + smooth(.5, 1, v - n); };

export function isle(zoneWars=false) {
  const side = SPAN + 1, heights = new Float32Array(side * side);
  for (let j = 0; j < side; j++) for (let i = 0; i < side; i++)
    heights[j * side + i] = zoneWars ? zoneTerrain(X0+i*CELL,Z0+j*CELL) : H * terrace(max(0, storeys(X0 + i * CELL, Z0 + j * CELL)));
  function heightAt(x, z) {
    const u = clamp((x - X0) / CELL, 0, SPAN - .001), v = clamp((z - Z0) / CELL, 0, SPAN - .001);
    const i = floor(u), j = floor(v), fx = u - i, fz = v - j, at = j * side + i;
    const b = heights[at + 1], c = heights[at + side];
    if (fx + fz < 1) { const a = heights[at]; return a + (b - a) * fx + (c - a) * fz; }
    const d = heights[at + side + 1];
    return d + (c - d) * (1 - fx) + (b - d) * (1 - fz);
  }

  // --- everything solid -----------------------------------------------------
  // A solid is a box, or a wedge when it has a slope direction (0 +x, 1 -x,
  // 2 +z, 3 -z) that its top surface climbs towards.
  const solids = [], trees = [], chests = [], ammo = [], floorLoot = [], extras = [], homes = [];
  // Things you can break. A unit owns the solids that go down together and
  // falls on its own once everything it needs is gone. Solids made outside
  // begin() and end(), like foundations, never break.
  const units = [], leaning = new Map(); let unit = null;
  function group(needs, stuff = "wood", hp = Infinity) {
    const u = { id: units.length, stuff, hp, max: hp, solids: [], needs: needs?.length ? [...needs] : null, gone: false }; units.push(u);
    if (u.needs) for (const n of u.needs) { if (!leaning.has(n)) leaning.set(n, []); leaning.get(n).push(u.id); }
    return u;
  }
  const begin = (stuff, hp, needs) => (unit = group(needs, stuff, hp)).id, end = () => { unit = null; };
  const keep = (s) => { if (unit) { s.u = unit.id; unit.solids.push(s); } solids.push(s); return s; };
  // skin names the surface to paint: see surfaces() in isle-art.mjs.
  const box = (x0, y0, z0, x1, y1, z1, color, tag, skin) => keep({ x0, y0, z0, x1, y1, z1, color, tag, skin, slope: -1 });
  const wedge = (x0, y0, z0, x1, y1, z1, slope, color, skin) => keep({ x0, y0, z0, x1, y1, z1, color, slope, skin });
  // Extra supplies roll their own dice, so adding more never moves a house.
  const luck = seeded(31337);
  const rand = seeded(90210), pick = (list) => list[floor(rand() * list.length)];
  const snapX = (x) => Math.round(x / 4) * 4, snapZ = (z) => floor(z / 4) * 4 + 2;
  const taken = [];
  const free = (x, z, r) => taken.every((t) => hypot(t[0] - x, t[1] - z) > t[2] + r);
  const flat = (x0, z0, x1, z1) => {
    const h = heightAt(x0, z0);
    if (h < H * .9) return null;
    for (let x = x0; x <= x1; x += 2) for (let z = z0; z <= z1; z += 2) if (abs(heightAt(x, z) - h) > .01) return null;
    return h;
  };
  const styles = {
    plaster: { wall: ["#f3e3c8", "#e8c9a0", "#f0d5cf", "#cfe0da"], trim: "#7a4b33", roof: ["#b5503c", "#8d3f4b", "#3f6b78"], skin: "plaster" },
    brick: { wall: ["#b4614a", "#9c5344", "#c98a63"], trim: "#e9dcc3", roof: ["#4b4f5c", "#5d5148"], skin: "brick" },
    glass: { wall: ["#d9e6ea", "#a9c9d6", "#e8e1d4", "#c5b9d6"], trim: "#33506b", roof: ["#5f7384"], skin: "plaster" },
    timber: { wall: ["#a9784d", "#8c6242", "#bd9061"], trim: "#f1e2c4", roof: ["#4f7a52", "#3d6559", "#7c4a38"], skin: "siding" },
    adobe: { wall: ["#e6b98a", "#dca273", "#efd0a4", "#d98f6a"], trim: "#7d4a35", roof: ["#c98b5e", "#b9774f"], skin: "plaster" },
    lodge: { wall: ["#8a5a3c", "#7a4c34", "#9c6b47"], trim: "#eef3f7", roof: ["#f2f7fb", "#e4eef6"], skin: "siding" },
    maple: { wall: ["#f1dfc0", "#d9b48a", "#c9d6cf", "#e9c6ae"], trim: "#6d3f2d", roof: ["#a63f2c", "#c0602c", "#7c3a3f"], skin: "siding" },
    keep: { wall: ["#a7abb5", "#989dab"], trim: "#6b5a52", roof: ["#59607a"], skin: "stone" },
    metal: { wall: ["#c8794a", "#7f98a3", "#d0a550"], trim: "#394651", roof: ["#69777f"], skin: "ribbed" },
  };
  // w and d count four metre cells, floors count storeys.
  function house(x, z, w, d, floors, look, pitched) {
    x = snapX(x); z = snapZ(z);
    const cold = climate(x, z);
    if (cold[0] > .6 && (look === "timber" || look === "plaster")) look = "lodge"; else if (cold[1] > .6 && look !== "metal" && look !== "keep") { look = "adobe"; pitched = false; } else if (cold[2] > .6 && look !== "metal" && pitched) look = "maple";
    const x0 = x - 2, z0 = z - 2, x1 = x0 + w * 4, z1 = z0 + d * 4;
    const reach = hypot(w, d) * 2 + 2.5;
    if (!free((x0 + x1) / 2, (z0 + z1) / 2, reach)) return false;
    const base = flat(x0 - 2, z0 - 4, x1 + 2, z1 + 2);
    if (base === null) return false;
    taken.push([(x0 + x1) / 2, (z0 + z1) / 2, reach]);
    const style = styles[look], wall = pick(style.wall), trim = style.trim, t = .1;
    const door = floor(rand() * max(1, w - 1)), back = rand() < .6 ? floor(rand() * max(1, w - 1)) : -1;
    box(x0 - .25, base - .6, z0 - .25, x1 + .25, base + .1, z1 + .25, "#a49b8c", undefined, "stone");
    const spans = [], walls = Array.from({ length: floors }, () => []), cells = [], stuff = style.skin === "siding" ? "wood" : style.skin === "ribbed" ? "metal" : "brick", strong = { wood: 200, brick: 300, metal: 400 }[stuff];
    // along: the wall runs on x when true. A span is one cell wide.
    const span = (along, at, line, y, kind) => {
      const u = begin(stuff, strong, f && walls[f - 1]); walls[f].push(u);
      spans.push({ u, along, at, line, y, kind, out: line === (along ? z0 : x0) ? -1 : 1 });
      const put = (a, b, lo, hi, color = wall, fat = t, skin = color === wall ? style.skin : undefined) => along
        ? box(at + a, y + lo, line - fat, at + b, y + hi, line + fat, color, undefined, skin)
        : box(line - fat, y + lo, at + a, line + fat, y + hi, at + b, color, undefined, skin);
      if (kind === "door") {
        put(0, 1.15, 0, H); put(2.85, 4, 0, H); put(1.15, 2.85, 2.4, H);
        put(1.02, 1.15, 0, 2.4, trim, .16); put(2.85, 2.98, 0, 2.4, trim, .16); put(1.02, 2.98, 2.4, 2.54, trim, .16);
      } else if (kind === "window") {
        put(0, 4, 0, .95); put(0, 4, 2.2, H); put(0, .9, .95, 2.2); put(3.1, 4, .95, 2.2);
        put(.78, 3.22, .83, .97, trim, .17);
      } else put(0, 4, 0, H);
      end();
    };
    let f = 0;
    for (; f < floors; f++) {
      const y = base + f * H, hole = rand;
      const glaze = () => hole() < (f ? .62 : .5) ? "window" : "solid";
      for (let i = 0; i < w; i++) {
        span(true, x0 + i * 4, z0, y, !f && i === door ? "door" : glaze());
        span(true, x0 + i * 4, z1, y, !f && i === back ? "door" : glaze());
      }
      for (let j = 0; j < d; j++) { span(false, z0 + j * 4, x0, y, glaze()); span(false, z0 + j * 4, x1, y, glaze()); }
      const climbs = d > 2 && (f < floors - 1 || !pitched), col = f % 2 ? 0 : w - 1;
      if (climbs) {
        const sx = x0 + col * 4 + .25;
        begin("wood", 200, walls[f]); wedge(sx, y + .1, z0 + 4, sx + 3.5, y + H, z0 + 8, 2, "#b58a5c", "planks"); end();
      }
      const top = y + H, last = f === floors - 1, color = last ? pick(style.roof) : "#b58a5c", laid = last ? "stone" : "planks";
      // Floors and flat roofs break one cell at a time.
      for (let i = 0; i < w; i++) for (let j = 0; j < d; j++) {
        if (climbs && i === col && j === 1) continue;
        const u = begin(last ? "brick" : "wood", 200, walls[f]), x = x0 + i * 4, z = z0 + j * 4; box(x, top - .14, z, x + 4, top, z + 4, color, undefined, laid); end();
        cells.push({ u, f, x: x + 2, z: z + 2 });
      }
    }
    const top = base + floors * H, roof = pick(style.roof);
    const home = { x0, z0, x1, z1, base, floors, look, pitched, wall, trim, roof, spans, walls, cells, posts: [], edges: [] }; homes.push(home);
    for (const [a, b] of [[x0, z0], [x1, z0], [x0, z1], [x1, z1]]) { home.posts.push(begin("wood", 250, walls[0])); box(a - .16, base, b - .16, a + .16, top, b + .16, trim); end(); }
    if (pitched) {
      const mid = (x0 + x1) / 2, rise = w * 1.05; home.rise = rise; home.lid = begin("wood", 450, walls[floors - 1]);
      wedge(x0 - .5, top, z0 - .5, mid, top + rise, z1 + .5, 0, roof, "shingle");
      wedge(mid, top, z0 - .5, x1 + .5, top + rise, z1 + .5, 1, roof, "shingle");
      if (rand() < .6) { box(x1 - 2.4, top, z1 - 2, x1 - 1.4, top + rise + .9, z1 - 1, "#a8604a", undefined, "brick"); home.chimney = [x1 - 1.9, top + rise + .9, z1 - 1.5]; }
      end();
    } else {
      for (const [a, b, c, e] of [[x0 - .12, z0 - .12, x1 + .12, z0 + .12], [x0 - .12, z1 - .12, x1 + .12, z1 + .12], [x0 - .12, z0, x0 + .12, z1], [x1 - .12, z0, x1 + .12, z1]]) { home.edges.push(begin("brick", 150, walls[floors - 1])); box(a, top, b, c, top + .7, e, trim); end(); }
    }
    // The way in, so a bot can walk door to chest in two straight lines.
    const dx = x0 + door * 4 + 2, way = [[dx, z0 - 2.4], [dx, z0 + 1.5]];
    chests.push({ x: x0 + 1.5, y: base + .1, z: z1 - 1.1, yaw: PI, odds: .75, way });
    if (w > 2) ammo.push({ x: x0 + 1 + (w - 2) * 4, y: base + .1, z: z1 - .9, yaw: PI, way });
    floorLoot.push({ x: dx + .9, y: base + .1, z: z0 + 2.6, way });
    for (let f = 1; f < floors; f++) {
      const y = base + f * H, cx = f % 2 ? x1 - 1.2 : x0 + 1.2;
      if (rand() < .7) chests.push({ x: cx, y, z: z1 - 1.1, yaw: PI, odds: .6 });
      else ammo.push({ x: cx, y, z: z1 - .9, yaw: PI });
      floorLoot.push({ x: cx, y, z: z0 + 1.5 });
    }
    if (!pitched && d > 2) chests.push({ x: (x0 + x1) / 2, y: top, z: z1 - 1.2, yaw: PI, odds: .5 });
    // A table and a shelf keep rooms from feeling empty.
    if (w > 2) { begin("wood", 80); box(x0 + 3, base + .1, z0 + 5.4, x0 + 4.6, base + .9, z0 + 6.4, "#a8764a", undefined, "planks"); end(); }
    home.shelf = begin("wood", 80); box(x0 + .12, base + .1, z0 + .9, x0 + .5, base + 2, z0 + 2.4, trim); end();
    return true;
  }
  const round50 = (v) => Math.round(v / 50) * 50;
  const spot = (x, z, r) => { if (!free(x, z, r)) return null; const h = flat(x - r, z - r, x + r, z + r); if (h !== null) taken.push([x, z, r]); return h; };
  const things = {
    container(x, z) {
      const h = spot(x, z, 4); if (h === null) return;
      const turned = rand() < .5, a = turned ? 3.1 : 1.3, b = turned ? 1.3 : 3.1;
      const tall = rand() < .35 ? 2 : 1; let under;
      for (let i = 0; i < tall; i++) { under = begin("metal", 400, i && [under]); box(x - a, h + i * 2.6, z - b, x + a, h + 2.55 + i * 2.6, z + b, pick(["#c8553d", "#3b7a8c", "#e0a43a", "#5e8c5a", "#8a5a83"]), "metal", "ribbed"); end(); }
      if (rand() < .5) { chests.push({ x: x + a + 1, y: h, z, yaw: PI / 2, odds: .6 }); ammo.push({ x: x - a - .9, y: h, z, yaw: -PI / 2 }); } else ammo.push({ x: x + a + .9, y: h, z, yaw: PI / 2 });
    },
    stall(x, z) {
      const h = spot(x, z, 3.2); if (h === null) return; begin("wood", 150);
      for (const a of [-2, 2]) for (const b of [-1.5, 1.5]) box(x + a - .08, h, z + b - .08, x + a + .08, h + 2.5, z + b + .08, "#6d4a32");
      box(x - 1.8, h, z + .6, x + 1.8, h + 1, z + 1.3, "#b98450", undefined, "planks");
      wedge(x - 2.5, h + 2.5, z - 2, x + 2.5, h + 3.2, z + 2, 2, pick(["#e2574c", "#f0b53c", "#3aa0a8", "#e88bb0"])); end();
      floorLoot.push({ x, y: h, z: z - .7 }); if (luck() < .4) ammo.push({ x: x + 1.3, y: h, z: z - .5, yaw: PI });
    },
    hay(x, z) { const h = spot(x, z, 2); if (h !== null) { begin("wood", 100); box(x - .9, h, z - .7, x + .9, h + 1.2, z + .7, "#e6c25c", "wood", "siding"); end(); if (rand() < .4) floorLoot.push({ x: x + 1.5, y: h, z }); } },
    crate(x, z) { const h = spot(x, z, 1.8); if (h !== null) { begin("wood", 100); box(x - .7, h, z - .7, x + .7, h + 1.4, z + .7, "#bb8550", "wood", "carton"); end(); if (rand() < .6) ammo.push({ x: x + 1.5, y: h, z, yaw: PI / 2 }); } },
    glasshouse(x, z) {
      const h = spot(x, z, 8); if (h === null) return; begin("metal", 300);
      for (const a of [-4, 4]) box(x + a - .08, h, z - 6, x + a + .08, h + .9, z + 6, "#e8efe9");
      for (let i = 0; i < 5; i++) for (const a of [-4, 4]) box(x + a - .1, h, z - 6 + i * 3 - .1, x + a + .1, h + 3, z - 6 + i * 3 + .1, "#e8efe9");
      wedge(x - 4.2, h + 3, z - 6.2, x, h + 4.6, z + 6.2, 0, "#a9dcd6"); wedge(x, h + 3, z - 6.2, x + 4.2, h + 4.6, z + 6.2, 1, "#a9dcd6"); end();
      for (const a of [-2.4, 0, 2.4]) { begin("wood", 120); box(x + a - .6, h, z - 4.5, x + a + .6, h + .55, z + 3.5, "#6a8f45", "wood"); end(); }
      chests.push({ x: x + 1.2, y: h, z: z + 4.7, yaw: PI, odds: .7 }); ammo.push({ x: x - 1.2, y: h, z: z + 4.7, yaw: PI }); floorLoot.push({ x: x - 1.2, y: h, z: z - 5 });
    },
    tower(x, z) {
      const h = spot(x, z, 4); if (h === null) return; begin("metal", 500);
      for (const a of [-2, 2]) for (const b of [-2, 2]) box(x + a - .15, h, z + b - .15, x + a + .15, h + 9, z + b + .15, "#5d6b74", "metal");
      box(x - 2.6, h + 9, z - 2.6, x + 2.6, h + 9.25, z + 2.6, "#a77c50", undefined, "planks"); box(x - 1.7, h + 9.25, z - 1.7, x + 1.7, h + 12.4, z + 1.7, "#c2694b", "metal", "ribbed"); end();
      chests.push({ x: x + 2.1, y: h + 9.25, z, yaw: PI / 2, odds: .8 }); ammo.push({ x: x - 2.15, y: h + 9.25, z, yaw: -PI / 2 });
    },
    // Broken columns, some of them fallen over.
    pillar(x, z) {
      const h = spot(x, z, 2); if (h === null) return; begin("brick", 200); const tall = 1.4 + rand() * 4.4, tone = pick(["#dcb583", "#cfa273", "#e8c896"]);
      box(x - .95, h, z - .95, x + .95, h + .45, z + .95, "#c2946a", undefined, "stone"); box(x - .62, h + .45, z - .62, x + .62, h + .45 + tall, z + .62, tone, undefined, "stone");
      if (tall > 4) box(x - .9, h + .45 + tall, z - .9, x + .9, h + .95 + tall, z + .9, "#c2946a", undefined, "stone"); end();
    },
    // Striped canvas over a wooden frame, open on two sides.
    tent(x, z) {
      const h = spot(x, z, 6.4); if (h === null) return; const [a, b] = pick([["#e8493f", "#fff3df"], ["#2f86d6", "#fff3df"], ["#8a4fd0", "#ffd95a"], ["#1fa58a", "#fff3df"]]), posts = begin("wood", 200);
      for (const u of [-4, 4]) for (const v of [-5, 0, 5]) box(x + u - .11, h, z + v - .11, x + u + .11, h + 2.9, z + v + .11, "#f4ead3"); end();
      begin("wood", 200, [posts]); for (let i = 0; i < 11; i++) { const z0 = z - 5.5 + i, c = i % 2 ? b : a; wedge(x - 4.5, h + 2.9, z0, x, h + 5.4, z0 + 1, 0, c); wedge(x, h + 2.9, z0, x + 4.5, h + 5.4, z0 + 1, 1, c); } end();
      begin("wood", 100); box(x - 3.2, h, z + 1.4, x + 3.2, h + 1, z + 2.2, "#b98450", undefined, "planks"); end();
      if (rand() < .6) chests.push({ x: x + 1.8, y: h, z: z + 3.6, yaw: PI, odds: .65 }); else ammo.push({ x: x + 1.8, y: h, z: z + 3.6, yaw: PI }); floorLoot.push({ x: x - 1.6, y: h, z: z - 1.6 });
    },
    // A lattice crane with a load hanging from it.
    crane(x, z) {
      const h = spot(x, z, 4); if (h === null) return; const c = "#f0b02e", top = h + 21; begin("metal", 900);
      box(x - 1.6, h, z - 1.6, x + 1.6, h + 1, z + 1.6, "#8d9298", undefined, "stone");
      for (const u of [-.85, .85]) for (const v of [-.85, .85]) box(x + u - .14, h + 1, z + v - .14, x + u + .14, top, z + v + .14, c, "metal");
      for (let y = h + 3; y < top; y += 3) { box(x - .71, y, z - .95, x + .71, y + .2, z - .75, c); box(x - .71, y, z + .75, x + .71, y + .2, z + .95, c); box(x - .95, y + 1.5, z - .71, x - .75, y + 1.7, z + .71, c); box(x + .75, y + 1.5, z - .71, x + .95, y + 1.7, z + .71, c); }
      box(x - 9, top, z - .7, x + 17, top + .35, z + .7, c, "metal", "ribbed"); box(x - 9, top + 1.3, z - .12, x + 17, top + 1.5, z + .12, c); for (let u = -8; u < 17; u += 3) box(x + u - .1, top + .35, z - .1, x + u + .1, top + 1.3, z + .1, c);
      box(x - 8.6, top - 1.7, z - 1, x - 5.8, top, z + 1, "#7d858d", undefined, "stone"); box(x + 1.2, top - 2.2, z - .9, x + 3, top, z + .9, "#dfe8ee", "metal"); 
      box(x + 12.45, top - 8, z - .05, x + 12.55, top, z + .05, "#39414d"); box(x + 9.6, top - 10.6, z - 1.3, x + 15.4, top - 8, z + 1.3, "#3b7a8c", "metal", "ribbed"); end();
      ammo.push({ x: x + 2.6, y: h, z, yaw: PI / 2 });
    },
    snowman(x, z) { const h = spot(x, z, 1.4); if (h !== null) { const u = begin("brick", 60); keep({ x0: x - .6, y0: h, z0: z - .6, x1: x + .6, y1: h + 2, z1: z + .6, slope: -1, hidden: true }); end(); extras.push({ u, kind: "snowman", x, y: h, z, turn: rand() * PI * 2 }); } },
    crystal(x, z, size = 1 + rand() * 1.6) { const h = spot(x, z, size * .8); if (h !== null) { const u = begin("brick", round50(size * 120)), r = size * .42; keep({ x0: x - r, y0: h - .3, z0: z - r, x1: x + r, y1: h + size * 2.5, z1: z + r, slope: -1, tag: "rock", hidden: true }); end(); extras.push({ u, kind: "crystal", x, y: h, z, size, turn: rand() * PI * 2, tone: rand() }); } },
    mill(x, z) {
      const h = spot(x, z, 5); if (h === null) return; const u = begin("wood", 800);
      for (let i = 0; i < 4; i++) { const r = 2.6 - i * .35; box(x - r, h + i * 3, z - r, x + r, h + (i + 1) * 3, z + r, i % 2 ? "#efe6d2" : "#e2d4b6", undefined, i ? "siding" : "stone"); }
      wedge(x - 1.9, h + 12, z - 1.9, x, h + 13.6, z + 1.9, 0, "#a3493f", "shingle"); wedge(x, h + 12, z - 1.9, x + 1.9, h + 13.6, z + 1.9, 1, "#a3493f", "shingle");
      end(); extras.push({ u, kind: "sails", x, y: h + 11, z: z - 2.2 });
      chests.push({ x: x + 3.6, y: h, z, yaw: PI / 2, odds: .9 }); ammo.push({ x: x - 3.6, y: h, z, yaw: -PI / 2 });
    },
  };
  function ring(p, step, fill) {
    const n = floor(p.r / step);
    for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) {
      const x = p.x + i * step + (rand() - .5) * 3, z = p.z + j * step + (rand() - .5) * 3;
      if (hypot(x - p.x, z - p.z) < p.r - 5) fill(x, z, i, j);
    }
  }
  const scatter = (p, n, kinds) => { for (let i = 0; i < n; i++) { const a = rand() * PI * 2, r = p.r * Math.sqrt(rand()) * .95; things[pick(kinds)](p.x + cos(a) * r, p.z + sin(a) * r); } };
  const cars=[], lamps=[];
  // A stepped pyramid with stairs on every side and a room inside.
  function pyramid(x, z) {
    const h = heightAt(x, z), tone = ["#dcb27c", "#d3a56e", "#e2bd8a", "#cc9c66", "#e6c594"], step = 2.44; taken.push([x, z, 27]);
    // The ground floor is a ring of walls around the vault, with a door in the front and the back.
    begin("brick", 1500); const top = h + step * 1.25;
    for (const v of [-1, 1]) { box(x - 18, h - .5, v < 0 ? z - 18 : z + 7, x - 1.6, top, v < 0 ? z - 7 : z + 18, tone[0], undefined, "stone"); box(x + 1.6, h - .5, v < 0 ? z - 18 : z + 7, x + 18, top, v < 0 ? z - 7 : z + 18, tone[0], undefined, "stone"); }
    box(x - 18, h - .5, z - 7, x - 7, top, z + 7, tone[0], undefined, "stone"); box(x + 7, h - .5, z - 7, x + 18, top, z + 7, tone[0], undefined, "stone");
    let y = top + .5; box(x - 18, top, z - 18, x + 18, y, z + 18, "#c1905c", undefined, "stone");
    const layers = [[14, step], [10.4, step], [6.8, step]];
    for (const [i, [r, tall]] of layers.entries()) { box(x - r, y, z - r, x + r, y + tall, z + r, tone[i + 1], undefined, "stone"); y += tall; }
    // Stairs beside the doors, then straight up the middle.
    for (const v of [-1, 1]) wedge(x + v * 9 - 2, h, v < 0 ? z - 24 : z + 18, x + v * 9 + 2, top + .5, v < 0 ? z - 18 : z + 24, v < 0 ? 2 : 3, "#e9cfa2", "planks");
    for (const u of [-1, 1]) wedge(u < 0 ? x - 24 : x + 18, h, z - 2, u < 0 ? x - 18 : x + 24, top + .5, z + 2, u < 0 ? 0 : 1, "#e9cfa2", "planks");
    let from = top + .5; for (const [r, tall] of layers) { for (const v of [-1, 1]) wedge(x - 2, from, v < 0 ? z - r - 3.6 : z + r, x + 2, from + tall, v < 0 ? z - r : z + r + 3.6, v < 0 ? 2 : 3, "#e9cfa2", "planks"); from += tall; }
    // The shrine on top.
    for (const u of [-3.4, 3.4]) for (const v of [-3.4, 3.4]) box(x + u - .45, y, z + v - .45, x + u + .45, y + 3.4, z + v + .45, "#efd9b0", undefined, "stone"); box(x - 4.4, y + 3.4, z - 4.4, x + 4.4, y + 4, z + 4.4, "#c1905c", undefined, "stone"); box(x - 2.6, y + 4, z - 2.6, x + 2.6, y + 4.7, z + 2.6, tone[4], undefined, "stone");
    const u = units.length - 1; end(); extras.push({ u, kind: "gem", x, y: y + 6.4, z, color: "#ffce4a" });
    chests.push({ x, y, z: z + .6, yaw: PI, odds: 1 }, { x: x - 5.4, y: h, z: z + 4.6, yaw: PI, odds: .9, way: [[x, z - 26], [x, z - 5]] }, { x: x + 5.4, y: h, z: z + 4.6, yaw: PI, odds: .9, way: [[x, z - 26], [x, z - 5]] }); ammo.push({ x: x + 5.6, y: h, z: z - 4.6, yaw: PI }); floorLoot.push({ x: x - 5, y: h, z: z - 4.4 });
  }
  // Curtain walls with a walkway, four towers, two gates and a hall.
  function castle(x, z) {
    x = snapX(x) + 2; z = snapZ(z); const h = heightAt(x, z), R = 26, tall = 6.1, wall = "#a3a8b3", dark = "#8b909d", S = "stone";
    const crown = (x0, z0, x1, z1, y, ways) => { const n = (a, b) => max(1, Math.round((b - a) / 2)); for (const w of ways) { const alongX = w === "n" || w === "s", at = { n: z1 - .5, s: z0, e: x0, w: x1 - .5 }[w], a = alongX ? x0 : z0 + .5, b = alongX ? x1 : z1 - .5, k = n(a, b), gap = (b - a) / k; for (let i = 0; i < k; i++) { const p = a + i * gap; alongX ? box(p, y, at, p + gap * .56, y + .95, at + .5, dark, undefined, S) : box(at, y, p, at + .5, y + .95, p + gap * .56, dark, undefined, S); } } };
    for (const v of [-1, 1]) {
      // North and south walls have the gates in them.
      const z0 = v < 0 ? z - R : z + R - 2.4, z1 = z0 + 2.4, side = v < 0 ? "s" : "n";
      for (const u of [-1, 1]) { const x0 = u < 0 ? x - R + 3.5 : x + 3, x1 = u < 0 ? x - 3 : x + R - 3.5; begin("brick", 1000); box(x0, h - .5, z0, x1, h + tall, z1, wall, undefined, S); crown(x0, z0, x1, z1, h + tall, [side]); end(); }
      begin("brick", 700); box(x - 3, h + 4.2, z0, x + 3, h + tall, z1, dark, undefined, S); crown(x - 3, z0, x + 3, z1, h + tall, [side]); end();
      for (const u of [-1, 1]) { const x0 = u < 0 ? x - R : x + R - 2.4; if (v > 0) { begin("brick", 1200); box(x0, h - .5, z - R + 3.5, x0 + 2.4, h + tall, z + R - 3.5, wall, undefined, S); crown(x0, z - R + 3.5, x0 + 2.4, z + R - 3.5, h + tall, [u < 0 ? "e" : "w"]); end(); }
        const cx = x + u * (R - 1), cz = z + v * (R - 1), t = 4.5, hi = h + 10.4; begin("brick", 1200); box(cx - t, h - .5, cz - t, cx + t, hi, cz + t, dark, undefined, S); box(cx - t - .35, hi, cz - t - .35, cx + t + .35, hi + .5, cz + t + .35, wall, undefined, S); crown(cx - t - .35, cz - t - .35, cx + t + .35, cz + t + .35, hi + .5, ["n", "s", "e", "w"]); const id = units.length - 1; end();
        chests.push({ x: cx, y: hi + .5, z: cz, yaw: PI, odds: .7 }); extras.push({ u: id, kind: "pennant", x: cx + 2.6, y: hi + .5, z: cz + 2.6, color: u * v > 0 ? "#7a3fd0" : "#e2574c" });
        // Steps from the walkway up to the tower.
        begin("wood", 200); wedge(u < 0 ? cx + t : cx - t - 6, h + tall, v < 0 ? z0 + .7 : z0, u < 0 ? cx + t + 6 : cx - t, hi + .5, v < 0 ? z1 : z1 - .7, u < 0 ? 1 : 0, "#b58a5c", "planks"); end();
      }
      begin("wood", 300); wedge(v < 0 ? x + 6 : x - 16, h, v < 0 ? z0 + 2.4 : z0 - 2.4, v < 0 ? x + 16 : x - 6, h + tall, v < 0 ? z0 + 4.8 : z0, v < 0 ? 0 : 1, "#b58a5c", "planks"); end();
    }
    house(x - 8, z - 6, 4, 3, 3, "keep", false); taken.push([x, z, R + 5]); for (const u of [-1, 1]) for (const v of [-1, 1]) taken.push([x + u * (R - 1), z + v * (R - 1), 9]);
    for (const [u, v] of [[-17, -14], [17, 13], [16, -13], [-17, 13]]) { const a = x + u, b = z + v; begin("wood", 100); box(a - .8, h, b - .8, a + .8, h + 1.5, b + .8, "#bb8550", "wood", "carton"); box(a + 1.1, h, b - .5, a + 2.2, h + 1.05, b + .6, "#a9753f", "wood", "carton"); end(); floorLoot.push({ x: a, y: h, z: b + 2 }); }
    chests.push({ x: x - 19.5, y: h, z: z + 3, yaw: PI / 2, odds: .8 }, { x: x + 19.5, y: h, z: z - 3, yaw: -PI / 2, odds: .8 }); ammo.push({ x: x + 19.6, y: h, z: z + 4, yaw: -PI / 2 });
  }
  // Boardwalk that runs out over the sea on wooden posts. Returns where it ends.
  function pier(x, z, sign, wide, far) {
    let a = x; while (abs(a) < LIMIT - 60 && heightAt(a, z) > H * .98 && heightAt(a, z - wide / 2) > H * .98 && heightAt(a, z + wide / 2) > H * .98) a += sign * 2;
    a -= sign * 5; const y = H + .08, count = Math.ceil(far / 6);
    for (let i = 0; i < count; i++) { const p = a + sign * i * 6, x0 = min(p, p + sign * 6), x1 = x0 + 6; begin("wood", 400); box(x0, y - .3, z - wide / 2, x1, y, z + wide / 2, i % 2 ? "#b58a5c" : "#ad8154", "wood", "planks");
      if (i > 1) for (const v of [-1, 1]) box(x0 + .1, -1, z + v * (wide / 2 - .4) - .2, x0 + .5, y - .3, z + v * (wide / 2 - .4) + .2, "#6b4a33");
      if (i > 1) for (const v of [-1, 1]) { const e = z + v * (wide / 2 - .1); box(x0 + .05, y, e - .08, x0 + .2, y + 1, e + .08, "#6b4a33"); box(x0, y + 1, e - .1, x1, y + 1.12, e + .1, "#f1e2c4"); } end(); }
    taken.push([a, z, wide]); for (let i = 0; i < count; i++) taken.push([a + sign * i * 6, z, wide / 2 + 2]);
    return [a + sign * count * 6, y];
  }
  function lighthouse(x, z) {
    const h = spot(x, z, 6); if (h === null) return false; const u = begin("brick", 1500); box(x - 4.2, h - .3, z - 4.2, x + 4.2, h + 1.2, z + 4.2, "#b9b4aa", undefined, "stone"); wedge(x - 1.4, h, z - 7, x + 1.4, h + 1.2, z - 4.2, 2, "#a49b8c", "stone");
    for (let i = 0; i < 6; i++) { const r = (3 - i * .22) * .84; keep({ x0: x - r, y0: h + 1.2 + i * 4, z0: z - r, x1: x + r, y1: h + 5.2 + i * 4, z1: z + r, slope: -1, hidden: true }); } keep({ x0: x - 3, y0: h + 25.2, z0: z - 3, x1: x + 3, y1: h + 25.6, z1: z + 3, slope: -1, hidden: true }); end();
    extras.push({ u, kind: "lighthouse", x, y: h + 1.2, z }); chests.push({ x: x + 3.4, y: h + 1.2, z: z - 2.2, yaw: PI, odds: 1 }, { x: x + 2.1, y: h + 25.6, z, yaw: PI, odds: 1 }); return true;
  }
  function wheel(x, z) {
    const h = heightAt(x, z), hub = h + 17; taken.push([x, z, 13]); const u = begin("metal", 1500);
    box(x - 9, h - .3, z - 4, x + 9, h + .9, z + 4, "#3f4f8f", undefined, "stone"); for (const v of [-3, 3]) { for (let i = 0; i < 8; i++) for (const k of [-1, 1]) { const a = x + k * (7 - i * .88); box(a - .5, h + .9 + i * 2, z + v - .3, a + .5, h + 2.9 + i * 2, z + v + .3, i % 2 ? "#f4f1e6" : "#e2574c", "metal"); } box(x - .7, hub - .7, z + v - .4, x + .7, hub + .7, z + v + .4, "#ffd25e", "metal"); }
    wedge(x - 2, h, z - 7, x + 2, h + .9, z - 4, 2, "#a77c50", "planks"); end(); extras.push({ u, kind: "wheel", x, y: hub, z }); chests.push({ x: x + 3.4, y: h + .9, z, yaw: PI, odds: 1 }, { x: x - 3.4, y: h + .9, z, yaw: PI, odds: .7 });
  }
  function bridge({ x, z, along }) {
    // Four pieces of deck on stone piers, with a lamp at each end.
    const y = H + .08, X = along === "x", put = (a0, b0, lo, a1, b1, hi, ...rest) => X ? box(x + a0, lo, z + b0, x + a1, hi, z + b1, ...rest) : box(x + b0, lo, z + a0, x + b1, hi, z + a1, ...rest);
    for (let i = 0; i < 5; i++) { const a = -27.5 + i * 11, pier_ = begin("brick", 900); if (i) put(a - 1, -4.6, -.6, a + 1, 4.6, y - .5, "#8f939c", undefined, "stone"); end(); begin("brick", 700, i ? [pier_] : undefined); put(a, -4, y - .5, a + 11, 4, y, "#b0a897", undefined, "stone");
      for (const v of [-1, 1]) { const e = v * 4.2; put(a, e - .3, y - .6, a + 11, e + .3, y + .85, "#9c978c", undefined, "stone"); put(a + .2, e - .42, y + .85, a + 1.4, e + .42, y + 1.35, "#d8cfbd", undefined, "stone"); } end(); }
    taken.push([x, z, 9]); for (const a of [-24, -16, -8, 8, 16, 24]) taken.push(X ? [x + a, z, 7] : [x, z + a, 7]);
    floorLoot.push({ x: X ? x + 5 : x + 1.5, y, z: X ? z + 1.5 : z + 5 });
    // A chest against one rail and an ammo box against the other.
    chests.push({ x: X ? x : x + 3.1, y, z: X ? z + 3.1 : z, yaw: X ? PI : -PI / 2, odds: .7 }); ammo.push({ x: X ? x - 12 : x - 3.3, y, z: X ? z - 3.3 : z - 12, yaw: X ? 0 : PI / 2 });
  }
  if(zoneWars) zoneWalls(box,heightAt);
  else {
  for (const b of bridges) bridge(b);
  for (const p of places) {
    if (p.kind === "city") {
      house(p.x - 8, p.z - 8, 5, 5, 7, "glass", false); house(p.x + 22, p.z - 10, 4, 4, 6, "glass", false); house(p.x - 34, p.z + 6, 4, 4, 5, "brick", false); house(p.x - 6, p.z + 24, 5, 3, 5, "plaster", false); things.crane(p.x + 34, p.z + 32);
      ring(p, 25, (x, z) => house(x - 6, z - 6, 2 + floor(rand() * 3), 3 + floor(rand() * 2), 2 + floor(rand() * 4), pick(["glass", "brick", "plaster"]), rand() < .25));
      scatter(p, 16, ["crate", "stall", "container"]);
    }
    if (p.kind === "harbour") {
      lighthouse(p.x + 28, p.z + 26) || lighthouse(p.x + 20, p.z + 30); 
      for (const [i, dz] of [-22, 4].entries()) { const [end, y] = pier(p.x + 20, p.z + dz, 1, 7, 54 - i * 12); chests.push({ x: end - 1.6, y, z: p.z + dz, yaw: -PI / 2, odds: .9 }); ammo.push({ x: end - 1.6, y, z: p.z + dz + 2.3, yaw: -PI / 2 }); floorLoot.push({ x: end - 9, y, z: p.z + dz + 1 }); extras.push({ kind: "boat", x: end - 16, y: SEA, z: p.z + dz + 7.5, turn: .1, tone: i }, { kind: "boat", x: end - 30, y: SEA, z: p.z + dz - 7.5, turn: PI - .15, tone: i + 2 }); }
      ring(p, 24, (x, z) => rand() < .75 ? house(x - 5, z - 5, 3, 3, 1 + floor(rand() * 2), pick(["plaster", "timber"]), rand() < .7) : things.container(x, z)); scatter(p, 22, ["crate", "container", "stall", "tower"]); }
    if (p.kind === "yard") { ring(p, 26, (x, z) => house(x - 8, z - 7, 3 + floor(rand() * 2), 3 + floor(rand() * 2), 1 + floor(rand() * 2), pick(["metal", "brick"]), rand() < .3)); things.crane(p.x - 26, p.z + 22); things.crane(p.x + 30, p.z - 24); scatter(p, 34, ["container", "container", "crate", "tower"]); }
    if (p.kind === "village") { ring(p, 22, (x, z) => house(x - 5, z - 5, 3, 3, 1 + floor(rand() * 2), "timber", true)); scatter(p, 20, ["crate", "hay", "stall"]); }
    if (p.kind === "suburb") { ring(p, 26, (x, z) => house(x - 5, z - 5, 3 + floor(rand() * 2), 3, 2, pick(["plaster", "timber"]), true)); scatter(p, 12, ["crate", "stall"]); }
    if (p.kind === "farm") { if (p.kind === "farm") { things.mill(p.x + 20, p.z - 14); things.mill(p.x - 24, p.z + 18); } house(p.x - 6, p.z - 6, 4, 4, 2, "timber", true); ring(p, 27, (x, z) => rand() < .62 ? things.glasshouse(x, z) : house(x - 5, z - 5, 3, 3, 1, "timber", true)); scatter(p, 20, ["hay", "hay", "crate", "tower"]); }
    if (p.kind === "ruins") { pyramid(p.x, p.z); ring(p, 30, (x, z) => rand() < .6 && house(x - 5, z - 5, 3, 3, 1 + floor(rand() * 2), "adobe", false)); scatter(p, 60, ["pillar", "pillar", "pillar", "crate"]); }
    if (p.kind === "castle") { castle(p.x, p.z); scatter(p, 24, ["hay", "crate", "stall"]); }
    if (p.kind === "crater") {
      things.crystal(p.x, p.z, 7);
      for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2; if (i % 2) things.container(p.x + cos(a) * 33, p.z + sin(a) * 33); else house(p.x + cos(a) * 36 - 4, p.z + sin(a) * 36 - 4, 2, 3, 1, "metal", false); } ring(p, 13, (x, z, i, j) => (i || j) && things.crystal(x, z, 1.2 + rand() * 2.6)); scatter(p, 26, ["crystal", "crystal", "crate", "tower"]);
      chests.push({ x: p.x + 5, y: H, z: p.z, yaw: PI / 2, odds: 1 }, { x: p.x - 5, y: H, z: p.z, yaw: -PI / 2, odds: 1 }); for (const v of [-1, 1]) ammo.push({ x: p.x, y: H, z: p.z + v * 5, yaw: v > 0 ? 0 : PI });
    }
    if (p.kind === "carnival") {
      wheel(p.x - 4, p.z + 6); const [end, y] = pier(p.x - 20, p.z - 14, -1, 9, 60); chests.push({ x: end + 1.8, y, z: p.z - 14, yaw: PI / 2, odds: 1 }, { x: end + 20, y, z: p.z - 11, yaw: PI, odds: .7 }); ammo.push({ x: end + 1.8, y, z: p.z - 11.4, yaw: PI / 2 }, { x: end + 32, y, z: p.z - 17.2, yaw: 0 }); extras.push({ kind: "boat", x: end + 22, y: SEA, z: p.z - 24, turn: .2, tone: 4 });
      ring(p, 34, (x, z) => house(x - 5, z - 5, 3, 3, 1 + floor(rand() * 2), "plaster", false)); ring(p, 17, (x, z) => rand() < .62 ? things.tent(x, z) : things.stall(x, z)); scatter(p, 30, ["stall", "stall", "crate", "tent"]);
    }
    if (p.kind === "market") { house(p.x - 8, p.z - 6, 4, 3, 3, "adobe", false); ring(p, 26, (x, z) => rand() < .8 && house(x - 5, z - 5, 3 + floor(rand() * 2), 3, 1 + floor(rand() * 2), "adobe", false)); things.tower(p.x + 30, p.z + 10); ring(p, 10, (x, z) => things[rand() < .7 ? "stall" : "crate"](x, z)); }
    if (p.kind === "summit") { house(p.x - 6, p.z - 6, 4, 4, 2, "metal", false); things.tower(p.x + 22, p.z + 8); things.tower(p.x - 24, p.z - 4); ring(p, 24, (x, z) => house(x - 4, z - 4, 2 + floor(rand() * 2), 3, 1 + floor(rand() * 2), "timber", true)); scatter(p, 20, ["crate", "container", "snowman"]); }
    if (p.kind === "dish") { const h = spot(p.x, p.z, 9); if (h !== null) { const u = begin("metal", 1000); box(p.x - 5, h, p.z - 5, p.x + 5, h + 3, p.z + 5, "#dfe4e8", "metal"); wedge(p.x - 2, h, p.z - 10, p.x + 2, h + 3, p.z - 5, 2, "#aab4bd"); end(); extras.push({ u, kind: "dish", x: p.x, y: h + 3, z: p.z }); chests.push({ x: p.x + 3.8, y: h + 3, z: p.z + 3.8, yaw: PI, odds: 1 }); ammo.push({ x: p.x - 3.8, y: h + 3, z: p.z + 3.8, yaw: PI }); } ring(p, 26, (x, z) => house(x - 5, z - 5, 3, 3, 1 + floor(rand() * 2), "glass", false)); scatter(p, 12, ["container", "crate"]); }
    if (p.kind === "lake") {
      // Boardwalks over waist deep water, with huts on stilts.
      for (let i = 0; i < 7; i++) {
        const a = i / 7 * PI * 2, x = p.x + cos(a) * 25, z = p.z + sin(a) * 25;
        const deck = begin("wood", 400); box(x - 4, 0, z - 4, x + 4, 1.5, z + 4, "#b58a5c", "wood", "planks"); wedge(x - 1.2, 0, z - 6.4, x + 1.2, 1.5, z - 4, 2, "#a77c50", "planks"); begin("wood", 250, [deck]);
        for (const [u, v] of [[-3, -3], [3, -3], [-3, 3], [3, 3]]) box(x + u - .12, 1.5, z + v - .12, x + u + .12, 4.2, z + v + .12, "#6b4a33");
        wedge(x - 4.2, 4.2, z - 4.2, x, 5.8, z + 4.2, 0, "#c99a52", "shingle"); wedge(x, 4.2, z - 4.2, x + 4.2, 5.8, z + 4.2, 1, "#c99a52", "shingle"); end();
        chests.push({ x: x + 2.4, y: 1.5, z: z + 2.4, yaw: PI, odds: .8 }); ammo.push({ x: x - 2.4, y: 1.5, z: z + 2.5, yaw: PI }); floorLoot.push({ x: x - 2, y: 1.5, z }); taken.push([x, z, 6.5]);
      }
      // A big hut in the middle, joined to the ring by plank walks.
      const deck = begin("wood", 600); box(p.x - 7, 0, p.z - 7, p.x + 7, 1.7, p.z + 7, "#a77c50", "wood", "planks"); wedge(p.x - 1.5, 0, p.z - 10, p.x + 1.5, 1.7, p.z - 7, 2, "#b58a5c", "planks"); wedge(p.x - 1.5, 0, p.z + 7, p.x + 1.5, 1.7, p.z + 10, 3, "#b58a5c", "planks"); begin("wood", 400, [deck]);
      for (const [u, v] of [[-6, -6], [6, -6], [-6, 6], [6, 6], [-6, 0], [6, 0]]) box(p.x + u - .2, 1.7, p.z + v - .2, p.x + u + .2, 5.4, p.z + v + .2, "#5a4030");
      box(p.x - 6.1, 1.7, p.z + 5.7, p.x + 6.1, 4.4, p.z + 5.9, "#7a6247", "wood", "siding"); box(p.x - 6.1, 1.7, p.z - 5.9, p.x - 2, 4.4, p.z - 5.7, "#7a6247", "wood", "siding"); box(p.x + 2, 1.7, p.z - 5.9, p.x + 6.1, 4.4, p.z - 5.7, "#7a6247", "wood", "siding");
      wedge(p.x - 7.6, 5.4, p.z - 7.6, p.x, 8.4, p.z + 7.6, 0, "#6f8a4a", "shingle"); wedge(p.x, 5.4, p.z - 7.6, p.x + 7.6, 8.4, p.z + 7.6, 1, "#6f8a4a", "shingle"); end(); taken.push([p.x, p.z, 11]);
      for (const [u, v] of [[-4, 4.4], [4, 4.4], [4.4, -4]]) chests.push({ x: p.x + u, y: 1.7, z: p.z + v, yaw: PI, odds: .8 }); ammo.push({ x: p.x - 4.4, y: 1.7, z: p.z - 4, yaw: PI }); floorLoot.push({ x: p.x, y: 1.7, z: p.z + 2 });
      for (let i = 0; i < 260; i++) { const a = rand() * PI * 2, d = 10 + rand() * (p.r - 6), x = p.x + cos(a) * d, z = p.z + sin(a) * d; if (heightAt(x, z) < .3 && free(x, z, 1)) extras.push({ kind: "lily", x, y: 1.03, z, size: .5 + rand() * .9, turn: rand() * PI * 2, tone: rand() }); }
    }
  }
  // Lone cabins and roadside supplies between the named places.
  for (let i = 0; i < 2400 && taken.length < 900; i++) {
    const x = (rand() - .5) * 920 + 30, z = (rand() - .5) * 920 + 20;
    if (roadAt(x, z) < 11) continue;
    if (i % 6 === 0) house(x, z, 3 + floor(rand() * 1.4), 3, 1 + floor(rand() * 2), pick(["timber", "plaster", "brick"]), true);
    else if (i % 9 < 4) { const c = climate(x, z); things[pick(c[0] > .5 ? ["crate", "snowman", "container"] : c[1] > .5 ? ["crate", "pillar", "pillar", "stall"] : ["crate", "hay", "container", "stall"])](x, z); }
  }
  // Parked cars and street lamps. They have their own dice, so adding more
  // never moves a house.
  const dice = seeded(5150);
  for (const p of places) {
    const want = { city: [9, 16], suburb: [8, 8], market: [5, 10], harbour: [5, 8], yard: [6, 5], village: [2, 6], dish: [3, 4], carnival: [4, 16], castle: [0, 8] }[p.kind]; if (!want) continue;
    for (const [list, n, r] of [[cars, want[0], 3], [lamps, want[1], .9]]) for (let tries = 0, made = 0; tries < n * 14 && made < n; tries++) {
      const a = dice() * PI * 2, d = p.r * Math.sqrt(dice()) * .95, h = spot(p.x + cos(a) * d, p.z + sin(a) * d, r); if (h === null) continue;
      const x = p.x + cos(a) * d, z = p.z + sin(a) * d, quarter = floor(dice() * 4), along = quarter % 2, u = begin("metal", list === cars ? 300 : 150); made++;
      list.push({ u, x, y: h, z, yaw: quarter * PI / 2, tone: dice() });
      const solid = (u, v, lo, hi, at = 0) => keep({ x0: x - (along ? v : u) + (along ? at : 0), x1: x + (along ? v : u) + (along ? at : 0), z0: z - (along ? u : v) + (along ? 0 : at), z1: z + (along ? u : v) + (along ? 0 : at), y0: h + lo, y1: h + hi, slope: -1, tag: "metal", hidden: true });
      if (list === cars) { const back = [-1, -1, 1, 1][quarter] * .35; solid(.95, 2.15, 0, 1.08); solid(.85, 1, 1.08, 1.7, back); } else solid(.14, .14, 0, 4.4);
      end();
    }
  }
  // --- more supplies: outside houses, in every place and out in the wild ------
  const toss = (list) => list[floor(luck() * list.length)];
  // Nothing solid where someone would stand to open it.
  const roomy = (x, y, z, r = .55) => abs(heightAt(x, z) - y) < .02 && solids.every((s) => s.x0 > x + r || s.x1 < x - r || s.z0 > z + r || s.z1 < z - r || s.y0 > y + 1.4 || s.y1 < y + .2);
  for (const h of homes) {
    const mx = (h.x0 + h.x1) / 2, mz = (h.z0 + h.z1) / 2, sides = [[h.x1 + 1.05, mz, PI / 2], [h.x0 - 1.05, mz, -PI / 2]]; if (luck() < .5) sides.reverse();
    const [a, b] = sides, tin = luck() < .7, chest = luck() < .45;
    if (tin && roomy(a[0], h.base, a[1])) ammo.push({ x: a[0], y: h.base, z: a[1], yaw: a[2] });
    if (chest && roomy(b[0], h.base, b[1])) chests.push({ x: b[0], y: h.base, z: b[1], yaw: b[2], odds: .6 });
    if (!h.pitched && luck() < .6) ammo.push({ x: h.x0 + 1.3, y: h.base + h.floors * H, z: h.z1 - 1.1, yaw: PI });
  }
  // A supply camp: a flag you can spot from far off, cover, and something to open.
  function stash(x, z) {
    const h = spot(x, z, 3.2); if (h === null) return false;
    const [snow, sand, autumn, swamp] = climate(x, z), cloth = snow > .5 ? "#2f86d6" : sand > .5 ? "#e2574c" : autumn > .5 ? "#f0b53c" : swamp > .5 ? "#8a4fd0" : toss(["#e2574c", "#1fa58a", "#f0b53c"]), kind = floor(luck() * 3);
    begin("wood", 100); box(x + 2.03, h, z + 2.23, x + 2.17, h + 4.6, z + 2.37, "#5d4a3a"); box(x + .6, h + 3.65, z + 2.27, x + 2.03, h + 4.5, z + 2.33, cloth); end();
    let chest, tin, loot;
    if (kind === 0) {
      begin("wood", 100); box(x - 1.9, h, z + .7, x - .5, h + 1.4, z + 2.1, "#bb8550", "wood", "carton"); box(x - 1.6, h + 1.4, z + .9, x - .7, h + 2.3, z + 1.8, "#a9753f", "wood", "carton"); box(x - .3, h, z + .95, x + .7, h + 1, z + 1.95, "#a9753f", "wood", "carton"); end();
      chest = [-.8, -.2]; tin = [1.4, .9]; loot = [1.2, -1.4];
    } else if (kind === 1) {
      begin("wood", 150); for (const u of [-2, 2]) { box(x + u - .08, h, z - 1.7, x + u + .08, h + 2.2, z - 1.54, "#6d4a32"); box(x + u - .08, h, z + 1.54, x + u + .08, h + 2.2, z + 1.7, "#6d4a32"); } wedge(x - 2.3, h + 2.2, z - 2, x + 2.3, h + 3.1, z + 2, 3, cloth); end();
      chest = [.8, .9]; tin = [-1, 1]; loot = [0, -2.4];
    } else {
      begin("brick", 200); box(x - 2.2, h, z + 1.4, x + 2.2, h + 1.15, z + 2, "#a49b8c", undefined, "stone"); for (const u of [-2.2, 1.6]) box(x + u, h, z - 1, x + u + .6, h + 1.15, z + 1.4, "#a49b8c", undefined, "stone"); end();
      chest = [.6, .7]; tin = [-.9, .85]; loot = [0, -1.6];
    }
    chests.push({ x: x + chest[0], y: h, z: z + chest[1], yaw: PI, odds: .85 }); ammo.push({ x: x + tin[0], y: h, z: z + tin[1], yaw: PI }); floorLoot.push({ x: x + loot[0], y: h, z: z + loot[1] });
    return true;
  }
  // Late Game drops everyone around one place, so none of them may be short of loot.
  for (const p of places) {
    const count = (list) => list.reduce((n, c) => n + (hypot(c.x - p.x, c.z - p.z) < p.r * 1.15), 0); let have = count(chests), tins = count(ammo);
    for (let i = 0; i < 700 && (have < 18 || tins < 18); i++) {
      const a = luck() * PI * 2, d = p.r * 1.1 * Math.sqrt(luck()), x = p.x + cos(a) * d, z = p.z + sin(a) * d;
      if (i < 300) { if (roadAt(x, z) > 4 && stash(x, z)) { have++; tins++; } continue; }
      const h = spot(x, z, 1.3); if (h === null) continue; const yaw = floor(luck() * 4) * PI / 2;
      if (have < tins) { chests.push({ x, y: h, z, yaw, odds: .7 }); have++; } else { ammo.push({ x, y: h, z, yaw }); tins++; }
    }
  }
  // Then every empty stretch between them.
  for (let gx = -500; gx <= 540; gx += 26) for (let gz = -500; gz <= 540; gz += 26) for (let i = 0; i < 30; i++) {
    const x = gx + (luck() - .5) * 26, z = gz + (luck() - .5) * 26;
    if (roadAt(x, z) < 6 || hypot(x - camp.x, z - camp.z) < 90) continue;
    if ([...chests, ...ammo].some((c) => hypot(c.x - x, c.z - z) < 33)) break;
    if (stash(x, z)) break;
  }
  // Trees keep clear of roads, buildings and steep ground.
  const marsh = places.find((p) => p.kind === "lake"), pit = places.find((p) => p.kind === "crater");
  const plant = (x, y, z, size, kind) => {
    const rock = kind === "rock", u = begin(rock ? "brick" : "wood", Math.round(size * 20) * 10), r = rock ? .95 * size : .24 * size;
    trees.push({ u, x, y, z, size, kind, turn: rand() * PI * 2, tone: rand() }); taken.push([x, z, rock ? 1.2 : .6]);
    keep({ x0: x - r, y0: y - .4, z0: z - r, x1: x + r, y1: y + (rock ? 1.15 : 3.6) * size, z1: z + r, slope: -1, tag: rock ? "rock" : "tree", hidden: true }); end();
  };
  // Mossy trees stand right in the swamp, and thick along its banks.
  for (let i = 0, made = 0; i < 900 && made < 130; i++) {
    const a = rand() * PI * 2, d = 14 + rand() * (marsh.r + 26), x = marsh.x + cos(a) * d, z = marsh.z + sin(a) * d, h = heightAt(x, z);
    if (roadAt(x, z) < 8 || !free(x, z, 3.2) || abs(heightAt(x + 1, z) - h) + abs(heightAt(x, z + 1) - h) > .9 || (h > .3 && h < 1.4)) continue;
    plant(x, h, z, 1.3 + rand() * .9, "mire"); made++;
  }
  for (let i = 0; i < 14000 && trees.length < 2700; i++) {
    const x = (rand() - .5) * 940 + 30, z = (rand() - .5) * 940 + 20;
    const h = heightAt(x, z);
    if (h < 2.2 || noise(x / 46 + 80, z / 46) < .36 || roadAt(x, z) < 7 || riverAt(x, z) < 17 || hypot(x - pit.x, z - pit.z) < pit.r + 4 || !free(x, z, 2.2)) continue;
    if (abs(heightAt(x + 1, z) - h) + abs(heightAt(x, z + 1) - h) > .9) continue;
    const roll = rand(), rock = rand() < .13, size = rock ? .8 + roll * .65 : 1.15 + roll * .8;
    const [snow, sand, autumn, swamp] = climate(x, z); if (sand > .4 && roll > (rock ? .7 : .42)) continue;
    const kind = rock ? "rock" : snow > .45 || h > 26 ? "fir" : sand > .4 ? (h < 4.2 ? "palm" : "cactus") : swamp > .4 ? "mire" : autumn > .4 ? "maple" : h < 4 && noise(x / 90, z / 90) > .5 ? "palm" : noise(x / 70 + 9, z / 70) > .54 ? "fir" : "oak";
    plant(x, h, z, size, kind);
  }
  // The waiting island comes last, so nothing on Stormwake moves when it changes.
  // There is nothing to loot there: what the houses put down is taken away again.
  const kept = [chests, ammo, floorLoot].map((list) => [list, list.length]);
  skydock({ seeded, begin, end, box, wedge, keep, house, plant, pier, wheel, lighthouse, things, extras, cars, lamps, taken, free, heightAt }, camp, H);
  for (const [list, n] of kept) list.length = n;
  }
  chests.forEach((c, i) => c.i = i); ammo.forEach((c, i) => c.i = i); floorLoot.forEach((c, i) => c.i = i);

  // --- lookups ----------------------------------------------------------------
  const BIN = 12, wide = 101, bins = Array.from({ length: wide * wide }, () => []);
  const bin = (v) => clamp(floor((v + 606) / BIN), 0, wide - 1);
  let stamp = 0;
  for (const s of solids) {
    s.seen = 0;
    for (let i = bin(s.x0 - .5); i <= bin(s.x1 + .5); i++) for (let j = bin(s.z0 - .5); j <= bin(s.z1 + .5); j++) bins[j * wide + i].push(s);
  }
  // Take a unit out of the world. Returns whatever just lost its last support.
  function fell(id) {
    const u = units[id]; if (!u || u.gone) return []; u.gone = true; u.hp = 0;
    for (const s of u.solids) { s.gone = true; for (let i = bin(s.x0 - .5); i <= bin(s.x1 + .5); i++) for (let j = bin(s.z0 - .5); j <= bin(s.z1 + .5); j++) { const b = bins[j * wide + i], k = b.indexOf(s); if (k >= 0) b.splice(k, 1); } }
    return (leaning.get(id) || []).filter((n) => !units[n].gone && units[n].needs.every((k) => units[k].gone));
  }
  // The highest thing to stand on at or below a height.
  const floorAt = (x, z, y) => { let top = heightAt(x, z); for (const s of around(x, z, .05)) { const h = topOf(s, x, z); if (h <= y + .3 && h > top) top = h; } return top; };
  const near = [];
  function around(x, z, r = .6) {
    near.length = 0; stamp++;
    for (let i = bin(x - r); i <= bin(x + r); i++) for (let j = bin(z - r); j <= bin(z + r); j++)
      for (const s of bins[j * wide + i]) if (!s.open && s.seen !== stamp) { s.seen = stamp; if (s.x1 > x - r && s.x0 < x + r && s.z1 > z - r && s.z0 < z + r) near.push(s); }
    return near;
  }
  function topOf(s, x, z) {
    if (s.slope < 0) return s.y1;
    const t = s.slope < 2 ? (x - s.x0) / (s.x1 - s.x0) : (z - s.z0) / (s.z1 - s.z0);
    return s.y0 + (s.y1 - s.y0) * clamp(s.slope % 2 ? 1 - t : t);
  }
  // Push a body out of walls, then report what it stands on and bumps into.
  // pos changes in place. foot is the height before this step.
  const feel = { ground: 0, roof: Infinity, hit: null };
  function touch(pos, foot, body = 1.39, climb = .46, radius = .3) {
    feel.hit = null;
    const list = around(pos.x, pos.z, 1.2);
    for (const s of list) {
      if (foot + body <= s.y0 || pos.x <= s.x0 - radius || pos.x >= s.x1 + radius || pos.z <= s.z0 - radius || pos.z >= s.z1 + radius) continue;
      if (topOf(s, pos.x, pos.z) <= foot + climb) continue;
      const cx = clamp(pos.x, s.x0, s.x1), cz = clamp(pos.z, s.z0, s.z1), dx = pos.x - cx, dz = pos.z - cz, d = hypot(dx, dz);
      if (d > radius) continue;
      feel.hit = s;
      if (d > .0001) { pos.x = cx + dx / d * radius; pos.z = cz + dz / d * radius; continue; }
      const out = [pos.x - s.x0, s.x1 - pos.x, pos.z - s.z0, s.z1 - pos.z], k = out.indexOf(min(...out));
      if (k === 0) pos.x = s.x0 - radius; else if (k === 1) pos.x = s.x1 + radius; else if (k === 2) pos.z = s.z0 - radius; else pos.z = s.z1 + radius;
    }
    feel.ground = heightAt(pos.x, pos.z); feel.roof = Infinity;
    for (const s of list) {
      if (pos.x < s.x0 - .1 || pos.x > s.x1 + .1 || pos.z < s.z0 - .1 || pos.z > s.z1 + .1) continue;
      const top = topOf(s, pos.x, pos.z);
      if (top <= foot + climb) feel.ground = max(feel.ground, top);
      else if (s.y0 >= foot + body * .6) feel.roof = min(feel.roof, s.y0);
    }
    return feel;
  }
  // Distance along a unit ray to the first solid or the ground.
  const contact = { distance: Infinity, solid: null };
  function ray(ox, oy, oz, dx, dy, dz, far, soil = 2.5) {
    contact.solid = null; let best = far; stamp++;
    let i = bin(ox), j = bin(oz);
    const si = sign(dx), sj = sign(dz), edge = (n, s) => (n + (s > 0 ? 1 : 0)) * BIN - 606;
    let ti = si ? (edge(i, si) - ox) / dx : Infinity, tj = sj ? (edge(j, sj) - oz) / dz : Infinity;
    for (let guard = 0; guard < 240; guard++) {
      for (const s of bins[j * wide + i]) {
        if (s.open || s.seen === stamp) continue; s.seen = stamp;
        let a = 0, b = best;
        const slab = (o, d, lo, hi) => {
          if (abs(d) < 1e-9) { if (o < lo || o > hi) b = -1; return; }
          const p = (lo - o) / d, q = (hi - o) / d; a = max(a, min(p, q)); b = min(b, max(p, q));
        };
        slab(ox, dx, s.x0, s.x1); if (a > b) continue;
        slab(oz, dz, s.z0, s.z1); if (a > b) continue;
        slab(oy, dy, s.y0, s.y1); if (a > b) continue;
        if (s.slope >= 0) {
          const gap = (t) => oy + dy * t - topOf(s, ox + dx * t, oz + dz * t), g0 = gap(a), g1 = gap(b);
          if (g0 > 0) { if (g1 > 0) continue; a += (b - a) * g0 / (g0 - g1); }
        }
        if (a < best) { best = a; contact.solid = s; }
      }
      const next = min(ti, tj);
      if (next >= best || next === Infinity) break;
      if (ti < tj) { i += si; ti += BIN / abs(dx); } else { j += sj; tj += BIN / abs(dz); }
      if (i < 0 || j < 0 || i >= wide || j >= wide) break;
    }
    if (soil) {
      let last = 0;
      for (let t = min(soil, best); ; t = min(t + soil, best)) {
        if (oy + dy * t < heightAt(ox + dx * t, oz + dz * t)) {
          let lo = last, hi = t;
          for (let k = 0; k < 9; k++) { const m = (lo + hi) / 2; if (oy + dy * m < heightAt(ox + dx * m, oz + dz * m)) hi = m; else lo = m; }
          best = lo; contact.solid = null; break;
        }
        last = t; if (t >= best) break;
      }
    }
    contact.distance = best;
    return contact;
  }
  function clear(ax, ay, az, bx, by, bz) {
    const dx = bx - ax, dy = by - ay, dz = bz - az, d = hypot(dx, dy, dz);
    return d < .01 || ray(ax, ay, az, dx / d, dy / d, dz / d, d, 5).distance >= d - .05;
  }
  return { heights, side, heightAt, solids, trees, chests, ammo, floorLoot, extras, homes, cars, lamps, units, group, fell, floorAt, around, topOf, touch, ray, clear, flat };
}
