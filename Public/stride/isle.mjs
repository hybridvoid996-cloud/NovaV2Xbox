import {zoneTerrain,zoneWalls} from "./zone.mjs?v=120";
// Driftmoor, the battle royale island. Pure data and maths: no drawing here,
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
export const places = [
  { name: "Compass Square", x: 40, z: 20, r: 78, level: 2, kind: "city" },
  { name: "Lantern Quay", x: -330, z: 60, r: 62, level: 1, kind: "harbour" },
  { name: "Copperline", x: 150, z: -250, r: 66, level: 2, kind: "yard" },
  { name: "Mossgate", x: -150, z: -140, r: 52, level: 3, kind: "village" },
  { name: "Glasshouse Row", x: 270, z: -80, r: 56, level: 2, kind: "farm" },
  { name: "Highwire", x: -150, z: 250, r: 46, level: 12, kind: "summit" },
  { name: "Saltpan Market", x: 350, z: 120, r: 54, level: 1, kind: "market" },
  { name: "Old Orbit", x: 120, z: 300, r: 50, level: 6, kind: "dish" },
  { name: "Windmere", x: -70, z: -320, r: 60, level: 2, kind: "suburb" },
  { name: "Pinwheel Farm", x: 250, z: 230, r: 52, level: 3, kind: "farm" },
  { name: "Brickyard Nine", x: -280, z: -190, r: 50, level: 2, kind: "yard" },
  { name: "Echo Basin", x: -110, z: 60, r: 50, level: 0, kind: "lake" },
];
// A separate islet where everyone waits for liftoff.
export const camp = { name: "The Landing", x: -500, z: -490, r: 40, level: 1, kind: "camp" };
const links = [[0, 1], [0, 2], [0, 3], [0, 4], [0, 7], [0, 11], [1, 11], [1, 10], [3, 10], [3, 8], [2, 8], [2, 4], [4, 6], [6, 9], [7, 9], [5, 7], [5, 11]];
export const roads = links.map(([a, b]) => {
  const p = places[a], q = places[b], bend = (speck(a, b) - .5) * 70, d = hypot(q.x - p.x, q.z - p.z);
  return [[p.x, p.z], [(p.x + q.x) / 2 - (q.z - p.z) / d * bend, (p.z + q.z) / 2 + (q.x - p.x) / d * bend], [q.x, q.z]];
});
function toSegment(x, z, [ax, az], [bx, bz]) {
  const t = clamp(((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2));
  return hypot(x - ax - (bx - ax) * t, z - az - (bz - az) * t);
}
export const roadAt = (x, z) => {
  let best = Infinity;
  for (const [a, b, c] of roads) best = min(best, toSegment(x, z, a, b), toSegment(x, z, b, c));
  return best;
};

// Land rises in flat terraces one storey tall, so anything built on the
// island lines up with the building grid. Slopes join the terraces.
function storeys(x, z) {
  const out = hypot(x - camp.x, z - camp.z);
  if (out < 90) return 1.02 * (1 - smooth(camp.r, camp.r + 22, out));
  const dx = x - 30, dz = z - 20, r = hypot(dx, dz), a = Math.atan2(dz, dx);
  const shore = 432 + 34 * sin(a * 3 + 1) + 20 * sin(a * 7 + 2) + 26 * (fbm(x / 60 + 40, z / 60) - .5);
  let land = smooth(0, 70, shore - r);
  let level = 1.15 + 3.4 * smooth(.34, .74, fbm(x / 170, z / 170));
  const peak = hypot(x + 150, z - 250);
  level += 12.5 * (1 - smooth(20, 165, peak)) + 1.6 * (1 - smooth(60, 200, peak)) * noise(x / 24, z / 24);
  level += 4 * (1 - smooth(10, 130, hypot(x - 120, z - 300)));
  for (const p of places) {
    const w = 1 - smooth(p.r, p.r * 1.75, hypot(x - p.x, z - p.z));
    level += (p.level + .02 - level) * w;
    land = max(land, w);
  }
  return level * land;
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
    metal: { wall: ["#c8794a", "#7f98a3", "#d0a550"], trim: "#394651", roof: ["#69777f"], skin: "ribbed" },
  };
  // w and d count four metre cells, floors count storeys.
  function house(x, z, w, d, floors, look, pitched) {
    x = snapX(x); z = snapZ(z);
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
  const spot = (x, z, r) => { if (!free(x, z, r)) return null; const h = flat(x - r, z - r, x + r, z + r); if (h !== null) taken.push([x, z, r]); return h; };
  const things = {
    container(x, z) {
      const h = spot(x, z, 4); if (h === null) return;
      const turned = rand() < .5, a = turned ? 3.1 : 1.3, b = turned ? 1.3 : 3.1;
      const tall = rand() < .35 ? 2 : 1; let under;
      for (let i = 0; i < tall; i++) { under = begin("metal", 400, i && [under]); box(x - a, h + i * 2.6, z - b, x + a, h + 2.55 + i * 2.6, z + b, pick(["#c8553d", "#3b7a8c", "#e0a43a", "#5e8c5a", "#8a5a83"]), "metal", "ribbed"); end(); }
      if (rand() < .5) chests.push({ x: x + a + 1, y: h, z, yaw: PI / 2, odds: .6 }); else ammo.push({ x: x + a + .9, y: h, z, yaw: PI / 2 });
    },
    stall(x, z) {
      const h = spot(x, z, 3.2); if (h === null) return; begin("wood", 150);
      for (const a of [-2, 2]) for (const b of [-1.5, 1.5]) box(x + a - .08, h, z + b - .08, x + a + .08, h + 2.5, z + b + .08, "#6d4a32");
      box(x - 1.8, h, z + .6, x + 1.8, h + 1, z + 1.3, "#b98450", undefined, "planks");
      wedge(x - 2.5, h + 2.5, z - 2, x + 2.5, h + 3.2, z + 2, 2, pick(["#e2574c", "#f0b53c", "#3aa0a8", "#e88bb0"])); end();
      floorLoot.push({ x, y: h, z: z - .7 });
    },
    hay(x, z) { const h = spot(x, z, 2); if (h !== null) { begin("wood", 100); box(x - .9, h, z - .7, x + .9, h + 1.2, z + .7, "#e6c25c", "wood", "siding"); end(); if (rand() < .4) floorLoot.push({ x: x + 1.5, y: h, z }); } },
    crate(x, z) { const h = spot(x, z, 1.8); if (h !== null) { begin("wood", 100); box(x - .7, h, z - .7, x + .7, h + 1.4, z + .7, "#bb8550", "wood", "carton"); end(); if (rand() < .35) ammo.push({ x: x + 1.5, y: h, z, yaw: PI / 2 }); } },
    glasshouse(x, z) {
      const h = spot(x, z, 8); if (h === null) return; begin("metal", 300);
      for (const a of [-4, 4]) box(x + a - .08, h, z - 6, x + a + .08, h + .9, z + 6, "#e8efe9");
      for (let i = 0; i < 5; i++) for (const a of [-4, 4]) box(x + a - .1, h, z - 6 + i * 3 - .1, x + a + .1, h + 3, z - 6 + i * 3 + .1, "#e8efe9");
      wedge(x - 4.2, h + 3, z - 6.2, x, h + 4.6, z + 6.2, 0, "#a9dcd6"); wedge(x, h + 3, z - 6.2, x + 4.2, h + 4.6, z + 6.2, 1, "#a9dcd6"); end();
      for (const a of [-2.4, 0, 2.4]) { begin("wood", 120); box(x + a - .6, h, z - 4.5, x + a + .6, h + .55, z + 3.5, "#6a8f45", "wood"); end(); }
      chests.push({ x: x + 1.2, y: h, z: z + 4.7, yaw: PI, odds: .7 }); floorLoot.push({ x: x - 1.2, y: h, z: z - 5 });
    },
    tower(x, z) {
      const h = spot(x, z, 4); if (h === null) return; begin("metal", 500);
      for (const a of [-2, 2]) for (const b of [-2, 2]) box(x + a - .15, h, z + b - .15, x + a + .15, h + 9, z + b + .15, "#5d6b74", "metal");
      box(x - 2.6, h + 9, z - 2.6, x + 2.6, h + 9.25, z + 2.6, "#a77c50", undefined, "planks"); box(x - 1.7, h + 9.25, z - 1.7, x + 1.7, h + 12.4, z + 1.7, "#c2694b", "metal", "ribbed"); end();
      chests.push({ x: x + 2.1, y: h + 9.25, z, yaw: PI / 2, odds: .8 });
    },
    mill(x, z) {
      const h = spot(x, z, 5); if (h === null) return; const u = begin("wood", 800);
      for (let i = 0; i < 4; i++) { const r = 2.6 - i * .35; box(x - r, h + i * 3, z - r, x + r, h + (i + 1) * 3, z + r, i % 2 ? "#efe6d2" : "#e2d4b6", undefined, i ? "siding" : "stone"); }
      wedge(x - 1.9, h + 12, z - 1.9, x, h + 13.6, z + 1.9, 0, "#a3493f", "shingle"); wedge(x, h + 12, z - 1.9, x + 1.9, h + 13.6, z + 1.9, 1, "#a3493f", "shingle");
      end(); extras.push({ u, kind: "sails", x, y: h + 11, z: z - 2.2 });
      chests.push({ x: x + 3.6, y: h, z, yaw: PI / 2, odds: .9 });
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
  if(zoneWars) zoneWalls(box,heightAt);
  else {
  for (const p of places) {
    if (p.kind === "city") {
      house(p.x - 8, p.z - 8, 4, 4, 4, "glass", false);
      ring(p, 25, (x, z) => house(x - 6, z - 6, 2 + floor(rand() * 3), 3 + floor(rand() * 2), 2 + floor(rand() * 3), pick(["glass", "brick", "plaster"]), rand() < .25));
      scatter(p, 16, ["crate", "stall", "container"]);
    }
    if (p.kind === "harbour") { ring(p, 24, (x, z) => rand() < .75 ? house(x - 5, z - 5, 3, 3, 1 + floor(rand() * 2), pick(["plaster", "timber"]), rand() < .7) : things.container(x, z)); scatter(p, 22, ["crate", "container", "stall", "tower"]); }
    if (p.kind === "yard") { ring(p, 26, (x, z) => house(x - 8, z - 7, 3 + floor(rand() * 2), 3 + floor(rand() * 2), 1 + floor(rand() * 2), pick(["metal", "brick"]), rand() < .3)); scatter(p, 34, ["container", "container", "crate", "tower"]); }
    if (p.kind === "village") { ring(p, 23, (x, z) => house(x - 5, z - 5, 3, 3, 1 + floor(rand() * 2), "timber", true)); scatter(p, 14, ["crate", "hay", "stall"]); }
    if (p.kind === "suburb") { ring(p, 26, (x, z) => house(x - 5, z - 5, 3 + floor(rand() * 2), 3, 2, pick(["plaster", "timber"]), true)); scatter(p, 12, ["crate", "stall"]); }
    if (p.kind === "farm") { if (p.name.startsWith("Pin")) { things.mill(p.x + 20, p.z - 14); things.mill(p.x - 24, p.z + 18); } house(p.x - 6, p.z - 6, 4, 4, 2, "timber", true); ring(p, 27, (x, z) => rand() < .62 ? things.glasshouse(x, z) : house(x - 5, z - 5, 3, 3, 1, "timber", true)); scatter(p, 20, ["hay", "hay", "crate", "tower"]); }
    if (p.kind === "market") { ring(p, 27, (x, z) => rand() < .7 && house(x - 5, z - 5, 3, 3, 1 + floor(rand() * 2), "plaster", false)); ring(p, 10, (x, z) => things[rand() < .7 ? "stall" : "crate"](x, z)); }
    if (p.kind === "summit") { house(p.x - 6, p.z - 6, 4, 4, 2, "metal", false); things.tower(p.x + 22, p.z + 8); things.tower(p.x - 24, p.z - 4); ring(p, 24, (x, z) => house(x - 4, z - 4, 2, 3, 1, "timber", true)); scatter(p, 10, ["crate", "container"]); }
    if (p.kind === "dish") { const h = spot(p.x, p.z, 9); if (h !== null) { const u = begin("metal", 1000); box(p.x - 5, h, p.z - 5, p.x + 5, h + 3, p.z + 5, "#dfe4e8", "metal"); wedge(p.x - 2, h, p.z - 10, p.x + 2, h + 3, p.z - 5, 2, "#aab4bd"); end(); extras.push({ u, kind: "dish", x: p.x, y: h + 3, z: p.z }); chests.push({ x: p.x + 3.8, y: h + 3, z: p.z + 3.8, yaw: PI, odds: 1 }); } ring(p, 26, (x, z) => house(x - 5, z - 5, 3, 3, 1 + floor(rand() * 2), "glass", false)); scatter(p, 12, ["container", "crate"]); }
    if (p.kind === "lake") {
      // Boardwalks over waist deep water, with huts on stilts.
      for (let i = 0; i < 7; i++) {
        const a = i / 7 * PI * 2, x = p.x + cos(a) * 25, z = p.z + sin(a) * 25;
        const deck = begin("wood", 400); box(x - 4, 0, z - 4, x + 4, 1.5, z + 4, "#b58a5c", "wood", "planks"); wedge(x - 1.2, 0, z - 6.4, x + 1.2, 1.5, z - 4, 2, "#a77c50", "planks"); begin("wood", 250, [deck]);
        for (const [u, v] of [[-3, -3], [3, -3], [-3, 3], [3, 3]]) box(x + u - .12, 1.5, z + v - .12, x + u + .12, 4.2, z + v + .12, "#6b4a33");
        wedge(x - 4.2, 4.2, z - 4.2, x, 5.8, z + 4.2, 0, "#c99a52", "shingle"); wedge(x, 4.2, z - 4.2, x + 4.2, 5.8, z + 4.2, 1, "#c99a52", "shingle"); end();
        chests.push({ x: x + 2.4, y: 1.5, z: z + 2.4, yaw: PI, odds: .6 }); floorLoot.push({ x: x - 2, y: 1.5, z });
      }
    }
  }
  // Lone cabins and roadside supplies between the named places.
  for (let i = 0; i < 900 && taken.length < 420; i++) {
    const x = (rand() - .5) * 920 + 30, z = (rand() - .5) * 920 + 20;
    if (roadAt(x, z) < 11) continue;
    if (i % 9 === 0) house(x, z, 3, 3, 1 + floor(rand() * 2), pick(["timber", "plaster", "brick"]), true);
    else if (i % 9 < 4) things[pick(["crate", "hay", "container", "stall"])](x, z);
  }
  // The landing: a ring of platforms and ramps to mess about on.
  {
    const h = H, { x, z } = camp;
    for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2, u = x + cos(a) * 21, v = z + sin(a) * 21; begin("brick", 250); box(u - 2, h, v - 2, u + 2, h + 1.2 + i % 3 * .8, v + 2, ["#e2574c", "#f0b53c", "#3aa0a8"][i % 3], undefined, "brick"); end(); }
    const u = begin("brick", 600); box(x - 4, h, z - 4, x + 4, h + 2.4, z + 4, "#e7dcc6", undefined, "stone"); wedge(x - 2, h, z - 9, x + 2, h + 2.4, z - 4, 2, "#c08a58", "planks"); wedge(x - 2, h, z + 4, x + 2, h + 2.4, z + 9, 3, "#c08a58", "planks");
    box(x - .2, h + 2.4, z - .2, x + .2, h + 11, z + .2, "#5d6b74"); end(); extras.push({ u, kind: "flag", x, y: h + 10.5, z });
  }
  // Parked cars and street lamps. They have their own dice, so adding more
  // never moves a house.
  const dice = seeded(5150);
  for (const p of places) {
    const want = { city: [9, 16], suburb: [8, 8], market: [5, 10], harbour: [5, 8], yard: [6, 5], village: [2, 6], dish: [3, 4] }[p.kind]; if (!want) continue;
    for (const [list, n, r] of [[cars, want[0], 3], [lamps, want[1], .9]]) for (let tries = 0, made = 0; tries < n * 14 && made < n; tries++) {
      const a = dice() * PI * 2, d = p.r * Math.sqrt(dice()) * .95, h = spot(p.x + cos(a) * d, p.z + sin(a) * d, r); if (h === null) continue;
      const x = p.x + cos(a) * d, z = p.z + sin(a) * d, quarter = floor(dice() * 4), along = quarter % 2, u = begin("metal", list === cars ? 300 : 150); made++;
      list.push({ u, x, y: h, z, yaw: quarter * PI / 2, tone: dice() });
      const solid = (u, v, lo, hi, at = 0) => keep({ x0: x - (along ? v : u) + (along ? at : 0), x1: x + (along ? v : u) + (along ? at : 0), z0: z - (along ? u : v) + (along ? 0 : at), z1: z + (along ? u : v) + (along ? 0 : at), y0: h + lo, y1: h + hi, slope: -1, tag: "metal", hidden: true });
      if (list === cars) { const back = [-1, -1, 1, 1][quarter] * .35; solid(.95, 2.15, 0, 1.08); solid(.85, 1, 1.08, 1.7, back); } else solid(.14, .14, 0, 4.4);
      end();
    }
  }
  // Trees keep clear of roads, buildings and steep ground.
  for (let i = 0; i < 9000 && trees.length < 2300; i++) {
    const x = (rand() - .5) * 940 + 30, z = (rand() - .5) * 940 + 20;
    const h = heightAt(x, z);
    if (h < 2.2 || noise(x / 46 + 80, z / 46) < .44 || roadAt(x, z) < 7 || !free(x, z, 2.2)) continue;
    if (abs(heightAt(x + 1, z) - h) + abs(heightAt(x, z + 1) - h) > .9) continue;
    const roll = rand(), rock = rand() < .13, size = rock ? .8 + roll * .65 : 1.15 + roll * .8;
    const kind = rock ? "rock" : h > 24 ? "fir" : h < 4 && noise(x / 90, z / 90) > .55 ? "palm" : noise(x / 70 + 9, z / 70) > .5 ? "fir" : "oak";
    const u = begin(rock ? "brick" : "wood", Math.round(size * 20) * 10);
    trees.push({ u, x, y: h, z, size, kind, turn: rand() * PI * 2, tone: rand() });
    taken.push([x, z, rock ? 1.2 : .6]);
    const r = rock ? .95 * size : .24 * size;
    keep({ x0: x - r, y0: h - .4, z0: z - r, x1: x + r, y1: h + (rock ? 1.15 : 3.6) * size, z1: z + r, slope: -1, tag: rock ? "rock" : "tree", hidden: true }); end();
  }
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
