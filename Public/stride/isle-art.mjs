// The cartoon look of Stormwake: leafy trees, boulders, painted surfaces and
// all the trim on buildings. Nothing in here can be bumped into.
import * as T from "/vendor/three/three.module.min.js";
import { H, seeded, noise, clamp } from "./isle.mjs?v=140";
const V = T.Vector3, { sin, cos, PI, floor, hypot, abs, min, max, sqrt, atan2 } = Math;

// --- a small sculpting kit ------------------------------------------------------
// Collects triangles with their own normals, colours and leaf picture.
const PLAIN = [.5, .02];
class Clay {
  pos = []; nor = []; uv = []; col = []; tint = new T.Color();
  point(p, n, u, c) { this.pos.push(p.x, p.y, p.z); this.nor.push(n.x, n.y, n.z); this.uv.push(u[0], u[1]); this.col.push(c.r, c.g, c.b); }
  // paint(y) gives a colour for a height, so crowns go from shade to sun.
  solid(geo, at, paint, { smooth = true, scale = 1, turn } = {}) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    if (turn) g.applyMatrix4(new T.Matrix4().makeRotationFromEuler(turn));
    g.scale(...[].concat(scale, scale, scale).slice(0, 3)); g.translate(at.x, at.y, at.z);
    if (!smooth) g.computeVertexNormals(); const p = new V(), n = new V();
    for (let i = 0; i < g.attributes.position.count; i++) {
      p.fromBufferAttribute(g.attributes.position, i);
      if (smooth === "ball") n.copy(p).sub(at).normalize(); else n.fromBufferAttribute(g.attributes.normal, i);
      this.point(p, n, PLAIN, paint(p.y, n));
    }
    return this;
  }
  // A leaf picture. Light falls on it as if it were part of the round crown.
  card(at, facing, size, roll, cell, paint, heart, tall = 1) {
    const z = facing.clone().normalize(), x = new V(cos(roll), 0, sin(roll)).cross(z).normalize(), y = z.clone().cross(x);
    const corner = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => at.clone().addScaledVector(x, a * size / 2).addScaledVector(y, b * size * tall / 2));
    const uv = [[0, 0], [1, 0], [1, 1], [0, 1]].map(([a, b]) => [(cell + .02 + a * .96) / 4, .06 + b * .93]);
    for (const i of [0, 1, 2, 0, 2, 3]) this.point(corner[i], heart ? corner[i].clone().sub(heart).normalize() : new V(0, 1, 0), uv[i], paint(corner[i].y));
    return this;
  }
  done() {
    const g = new T.BufferGeometry();
    for (const [k, list, n] of [["position", this.pos, 3], ["normal", this.nor, 3], ["uv", this.uv, 2], ["color", this.col, 3]]) g.setAttribute(k, new T.Float32BufferAttribute(list, n));
    return g;
  }
}
const ramp = (low, high, y0, y1) => { const a = new T.Color(low), b = new T.Color(high), c = new T.Color(); return (y) => c.copy(a).lerp(b, clamp((y - y0) / (y1 - y0)) ** 1.25); };
const flat = (color) => { const c = new T.Color(color); return () => c; };

// Four pictures side by side: round leaves, needles, a palm frond, flowers.
function leafSheet() {
  const size = 256, c = document.createElement("canvas"); c.width = size * 4; c.height = size; const g = c.getContext("2d"), r = seeded(77);
  const leaf = (x, y, a, long, wide, shade) => {
    g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = "hsl(0 0% " + shade + "%)"; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(long * .45, -wide, long, 0); g.quadraticCurveTo(long * .45, wide, 0, 0); g.fill();
    g.strokeStyle = "#ffffff55"; g.lineWidth = 1.6; g.beginPath(); g.moveTo(long * .1, 0); g.lineTo(long * .85, 0); g.stroke(); g.restore();
  };
  for (let ring = 3; ring >= 0; ring--) for (let i = 0, n = 6 + ring * 6; i < n; i++) { const a = i / n * PI * 2 + r() * .5, d = ring * 23; leaf(128 + cos(a) * d, 122 + sin(a) * d, a + (r() - .5) * .9, 50 + r() * 12, 17 + r() * 6, 72 + (3 - ring) * 6 + r() * 12); }
  for (let side = -1; side < 2; side += 2) for (let i = 0; i < 15; i++) { const y = 18 + i * 14; leaf(size + 128, y, PI / 2 - side * (1.05 - i * .035), 32 + i * 5.4, 9, 66 + r() * 30); }
  leaf(size + 128, 10, PI / 2, 220, 10, 92);
  for (let side = -1; side < 2; side += 2) for (let i = 0; i < 17; i++) { const y = 12 + i * 12.4; leaf(size * 2 + 128, y, PI / 2 - side * (.95 - i * .01), 44 + sin(i / 16 * PI) * 78, 9, 68 + r() * 28); }
  leaf(size * 2 + 128, 6, PI / 2, 236, 7, 96);
  for (let i = 0; i < 7; i++) { const x = size * 3 + 44 + r() * 168, top = 42 + r() * 90; g.strokeStyle = "#9a9a9a"; g.lineWidth = 5; g.beginPath(); g.moveTo(size * 3 + 128 + (x - size * 3 - 128) * .25, 240); g.quadraticCurveTo(x, 170, x, top); g.stroke(); for (let k = 0; k < 6; k++) leaf(x, top, k / 6 * PI * 2, 27, 12, 96); }
  // The bottom edge stays solid for trunks and stems.
  g.fillStyle = "#fff"; g.fillRect(0, size - 11, size * 4, 11);
  const map = new T.CanvasTexture(c); map.colorSpace = T.SRGBColorSpace; map.anisotropy = 4; return map;
}
export function plants() {
  const r = seeded(4021), out = {};
  const dirs = (n) => Array.from({ length: n }, (_, i) => { const y = 1 - (i + .5) / n * 1.72, s = sqrt(max(0, 1 - y * y)), a = i * 2.39996 + r() * .4; return new V(s * cos(a), y, s * sin(a)); });
  const trunk = (clay, list, paint) => { for (const [ax, ay, az, bx, by, bz, ra, rb] of list) { const a = new V(ax, ay, az), b = new V(bx, by, bz), g = new T.CylinderGeometry(rb, ra, a.distanceTo(b), 7, 1, true); g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new V(0, 1, 0), b.clone().sub(a).normalize())); clay.solid(g, a.add(b).multiplyScalar(.5), paint); } };
  const round = (blobs, low, high, bark, wood, cards = 17) => {
    const y0 = min(...blobs.map((b) => b[1] - b[3])), y1 = max(...blobs.map((b) => b[1] + b[3] * .85)), paint = ramp(low, high, y0, y1), shade = ramp(low, high, y0 + (y1 - y0) * .18, y1 * 1.25);
    const near = new Clay(), far = new Clay(); trunk(near, wood, bark); trunk(far, wood.slice(0, 2), bark);
    for (const [x, y, z, s] of blobs) {
      const heart = new V(x, y, z); near.solid(new T.IcosahedronGeometry(s * .78, 1), heart, shade, { smooth: "ball", scale: [1, .86, 1] });
      far.solid(new T.IcosahedronGeometry(s * 1.04, 1), heart, paint, { smooth: "ball", scale: [1, .88, 1] });
      for (const d of dirs(cards)) near.card(heart.clone().addScaledVector(d, s * .82), d.clone().add(new V(r() - .5, r() * .7, r() - .5).multiplyScalar(.9)), s * (.98 + r() * .25), r() * 6, 0, paint, heart.clone().add(new V(0, -s * .35, 0)));
    }
    return [near.done(), far.done()];
  };
  const oakBark = ramp("#4d3526", "#8a6343", 0, 2.6);
  out.oak = round([[0, 4.1, 0, 1.45], [1.15, 3.45, .35, 1.05], [-1.1, 3.5, -.3, 1.1], [.15, 3.3, -1.15, .95], [-.2, 3.35, 1.15, 1]], "#2a7030", "#9ddc48", oakBark,
    [[0, -.3, 0, .06, 1.3, 0, .36, .21], [.06, 1.25, 0, -.05, 3.4, .05, .21, .13], [.03, 1.7, 0, 1, 3.2, .3, .12, .06], [0, 1.5, 0, -1, 3.2, -.25, .12, .06], [0, -.35, 0, .01, .5, 0, .62, .27]]);
  out.birch = round([[0, 4.6, 0, 1.05], [.6, 3.75, .2, .85], [-.55, 3.6, -.25, .85], [.05, 3.1, .45, .65]], "#8a8f1e", "#ffe25a", (y) => new T.Color(sin(y * 9) > .72 ? "#4a4642" : "#efe9dc"),
    [[0, -.3, 0, .1, 2, 0, .19, .14], [.1, 1.95, 0, 0, 4.4, 0, .14, .07], [.08, 2, 0, .6, 3.5, .2, .07, .03]], 15);
  {
    const near = new Clay(), far = new Clay(), paint = ramp("#12503f", "#5fb35a", .8, 6), bark = flat("#5d4132");
    trunk(near, [[0, -.3, 0, 0, 5.6, 0, .26, .05]], bark); trunk(far, [[0, -.3, 0, 0, 1.8, 0, .26, .2]], bark);
    for (let k = 0; k < 7; k++) {
      const y = 1.25 + k * .72, s = 1.75 * (1 - k / 8.2), core = new T.ConeGeometry(s * .74, 1.25, 8, 1, true), heart = new V(0, y - .5, 0);
      near.solid(core, new V(0, y + .28, 0), ramp("#0d3d33", "#3c8a4c", .8, 6)); if (k % 2 === 0) far.solid(new T.ConeGeometry(s * 1.02, 1.95, 8, 1, true), new V(0, y + .5, 0), paint);
      for (let i = 0, n = 9 - (k > 4 ? 3 : 0); i < n; i++) { const a = i / n * PI * 2 + k * .5 + r() * .25, d = new V(cos(a), 0, sin(a)); near.leafBough(d, y, s, paint, heart); }
    }
    out.fir = [near.done(), far.done()];
  }
  // Red and gold maples, dark swamp trees with hanging moss, firs under snow.
  out.maple = round([[0, 4.2, 0, 1.4], [1.05, 3.5, .4, 1.05], [-1.1, 3.55, -.2, 1.05], [.2, 3.3, -1.1, .95], [-.15, 3.25, 1.1, 1]], "#8f2f1d", "#ffa63a", oakBark,
    [[0, -.3, 0, .05, 1.4, 0, .34, .2], [.05, 1.3, 0, -.04, 3.4, .05, .2, .12], [.03, 1.8, 0, .95, 3.2, .3, .11, .06], [0, 1.6, 0, -.95, 3.2, -.2, .11, .06], [0, -.35, 0, .01, .5, 0, .6, .26]]);
  out.gold = round([[0, 4.3, 0, 1.25], [.8, 3.6, .3, .95], [-.85, 3.5, -.3, .95], [.05, 3.2, .8, .8]], "#a8701a", "#ffe45c", (y) => new T.Color(sin(y * 9) > .72 ? "#4a4642" : "#efe9dc"),
    [[0, -.3, 0, .1, 2, 0, .2, .15], [.1, 1.95, 0, 0, 4.2, 0, .15, .07], [.08, 2, 0, .7, 3.4, .25, .07, .03]], 16);
  out.mire = round([[0, 4.4, 0, 1.3], [1.5, 3.7, .5, 1.05], [-1.45, 3.85, -.4, 1.1], [.3, 3.5, -1.5, 1], [-.4, 3.4, 1.45, 1]], "#1f3d26", "#7f9a45", ramp("#2f2a22", "#5f5644", 0, 3),
    [[0, -.3, 0, .3, 1.6, .1, .42, .22], [.3, 1.5, .1, 0, 3.7, 0, .22, .14], [.2, 2, 0, 1.4, 3.5, .5, .13, .07], [.1, 1.9, 0, -1.4, 3.6, -.4, .13, .07], [.7, -.35, .3, .15, .9, .1, .16, .1], [-.7, -.35, .2, .05, .9, 0, .16, .1], [.1, -.35, -.75, .05, .9, 0, .16, .1]], 15);
  {
    const near = new Clay(), far = new Clay(), needle = ramp("#1d5550", "#5f9d92", .8, 6), snow = ramp("#c9deec", "#ffffff", .8, 5), bark = flat("#54403a");
    trunk(near, [[0, -.3, 0, 0, 5.6, 0, .26, .05]], bark); trunk(far, [[0, -.3, 0, 0, 1.8, 0, .26, .2]], bark);
    for (let k = 0; k < 7; k++) {
      const y = 1.25 + k * .72, s = 1.75 * (1 - k / 8.2), heart = new V(0, y - .5, 0);
      near.solid(new T.ConeGeometry(s * .74, 1.25, 8, 1, true), new V(0, y + .28, 0), ramp("#174540", "#3d7f78", .8, 6)); near.solid(new T.ConeGeometry(s * .52, .82, 9, 1, true), new V(0, y + .55, 0), snow);
      if (k % 2 === 0) { far.solid(new T.ConeGeometry(s * 1.02, 1.95, 8, 1, true), new V(0, y + .5, 0), needle); far.solid(new T.ConeGeometry(s * .68, 1.24, 8, 1, true), new V(0, y + .94, 0), snow); }
      for (let i = 0, n = 9 - (k > 4 ? 3 : 0); i < n; i++) { const a = i / n * PI * 2 + k * .5 + r() * .25, d = new V(cos(a), 0, sin(a)); near.leafBough(d, y, s, needle, heart); if (i % 2) near.leafBough(d, y + .09, s * .82, snow, heart); }
    }
    out.frost = [near.done(), far.done()];
  }
  {
    const make = (n) => {
      const clay = new Clay(), skin = (y, v) => new T.Color("#2f7d4d").lerp(new T.Color("#8fce6a"), clamp((sin(atan2(v.z, v.x) * 7) + 1) * .32 + y * .07));
      const limb = (x0, y0, x1, y1, a) => { const p = new V(x0, y0, 0), q = new V(x1, y1, 0), g = new T.CylinderGeometry(a, a, p.distanceTo(q), n, 1, true); g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new V(0, 1, 0), q.clone().sub(p).normalize())); clay.solid(g, p.clone().add(q).multiplyScalar(.5), skin); for (const e of [p, q]) clay.solid(new T.SphereGeometry(a, n, 5), e, skin); };
      limb(0, -.2, 0, 3.1, .3); limb(.1, 1.2, .82, 1.35, .17); limb(.82, 1.35, .86, 2.35, .19); limb(-.1, 1.65, -.74, 1.75, .15); limb(-.74, 1.75, -.78, 2.6, .17);
      for (const [x, y] of [[0, 3.42], [.86, 2.56], [-.78, 2.79]]) clay.solid(new T.IcosahedronGeometry(.12, 0), new V(x, y, 0), flat("#ff6fa8"));
      return clay.done();
    };
    out.cactus = [make(12), make(6)];
  }
  {
    const near = new Clay(), far = new Clay(), paint = ramp("#2c7a35", "#b7e055", 3.6, 5.1), bark = (y) => new T.Color(sin(y * 13) > .3 ? "#b08c5e" : "#8f6d47");
    const wood = [[0, -.3, 0, .18, 1.5, 0, .24, .17], [.18, 1.45, 0, .5, 3.1, 0, .17, .14], [.5, 3.05, 0, .95, 4.6, 0, .14, .11]]; trunk(near, wood, bark); trunk(far, wood, bark);
    for (let i = 0; i < 9; i++) for (const clay of [near, far]) { const a = i * .698 + r() * .2, d = new V(cos(a), 0, sin(a)); clay.frond(new V(.95, 4.6, 0), d, 2.5, i % 3 * .25, paint, clay === far); }
    for (let i = 0; i < 3; i++) near.solid(new T.IcosahedronGeometry(.15, 1), new V(.95 + cos(i * 2.1) * .2, 4.45, sin(i * 2.1) * .2), flat("#6b4527"));
    out.palm = [near.done(), far.done()];
  }
  {
    const make = (detail, low, high, cap, much = 0) => {
      const clay = new Clay(), paint = (y, n) => new T.Color(low).lerp(new T.Color(high), clamp(n.y * .8 + .25)).lerp(new T.Color(cap), n.y > .88 - much * .4 ? .4 + much * .55 : 0);
      for (const [x, y, z, s, t] of [[0, .45, 0, 1.05, 1], [.85, .15, .35, .6, 2], [-.6, .1, .7, .48, 3]].slice(0, detail ? 3 : 1)) {
        const g = new T.IcosahedronGeometry(1, detail), p = g.attributes.position;
        for (let i = 0; i < p.count; i++) { const a = p.getX(i), b = p.getY(i), c = p.getZ(i), k = .78 + .46 * noise(a * 1.7 + t * 9, b * 1.4 + c * 1.9 + t * 5); p.setXYZ(i, a * k, b * k * 1.12, c * k); }
        clay.solid(g, new V(x, y, z), paint, { smooth: false, scale: s });
      }
      return clay.done();
    };
    for (const [name, ...look] of [["rock", "#6d7b8d", "#b9cbd6", "#8fae52"], ["icerock", "#6f86a3", "#c3d9ea", "#ffffff", 1], ["redrock", "#9a5636", "#e0a067", "#eab980"]]) out[name] = [make(1, ...look), make(0, ...look)];
  }
  out.shrub = round([[0, .42, 0, .55], [.4, .3, .15, .4], [-.36, .32, -.1, .42]], "#2b6a2c", "#9ad04a", oakBark, [[0, -.1, 0, 0, .3, 0, .06, .04], [0, 0, 0, 0, .2, 0, .05, .04]], 10);
  const tuft = (cell, low, high, tall) => { const clay = new Clay(), paint = ramp(low, high, 0, tall); for (let i = 0; i < 3; i++) { const a = i * PI / 3; clay.card(new V(0, tall / 2 - .04, 0), new V(cos(a), 0, sin(a)), tall, 0, cell, paint, null); } const g = clay.done(); return [g, g]; };
  out.fern = tuft(1, "#2a6b2c", "#8fd24c", .62);
  for (const [k, color] of [["daisy", "#fff6d6"], ["poppy", "#ff5d49"], ["bell", "#8e7bff"], ["buttercup", "#ffd23c"]]) out[k] = tuft(3, "#3f8a34", color, .56);
  const map = leafSheet();
  return { shapes: out, map };
}
Clay.prototype.leafBough = function (d, y, s, paint, heart) {
  // Needles slope down and away from the trunk.
  const inner = new V(d.x * s * .12, y + .42, d.z * s * .12), outer = new V(d.x * s, y - .2, d.z * s), side = new V(-d.z, 0, d.x).multiplyScalar(s * .46);
  const corner = [inner.clone().sub(side), outer.clone().sub(side), outer.clone().add(side), inner.clone().add(side)], uv = [[0, 1], [0, 0], [1, 0], [1, 1]].map(([a, b]) => [(1.03 + a * .94) / 4, .07 + b * .92]);
  for (const i of [0, 1, 2, 0, 2, 3]) this.point(corner[i], corner[i].clone().sub(heart).normalize(), uv[i], paint(corner[i].y + (i === 1 || i === 2 ? .35 : -.5)));
};
Clay.prototype.frond = function (from, d, long, lift, paint, short) {
  const side = new V(-d.z, 0, d.x).multiplyScalar(.52), n = short ? 2 : 4, at = (t) => from.clone().addScaledVector(d, long * t).add(new V(0, (lift + .55) * t * 1.6 - 2.1 * t * t, 0));
  for (let i = 0; i < n; i++) {
    const a = at(i / n), b = at((i + 1) / n), corner = [a.clone().sub(side), b.clone().sub(side), b.clone().add(side), a.clone().add(side)], u = (t, k) => [(2.03 + k * .94) / 4, .07 + (1 - t) * .92];
    const uv = [u(i / n, 0), u((i + 1) / n, 0), u((i + 1) / n, 1), u(i / n, 1)]; for (const k of [0, 1, 2, 0, 2, 3]) this.point(corner[k], new V(d.x * .4, 1, d.z * .4).normalize(), uv[k], paint(corner[k].y));
  }
};
// Sways with the wind and ignores which side of a leaf you look at.
export function foliage(map, clock, sway = 1) {
  const m = new T.MeshLambertMaterial({ map, vertexColors: true, alphaTest: .42, side: T.DoubleSide });
  m.onBeforeCompile = (s) => {
    s.uniforms.time = clock;
    s.vertexShader = "uniform float time;\n" + s.vertexShader.replace("#include <begin_vertex>", `#include <begin_vertex>
      #ifdef USE_INSTANCING
      vec2 home=instanceMatrix[3].xz;float bend=max(0.,position.y-.2)*${(.014 * sway).toFixed(4)};
      transformed.x+=bend*sin(time*1.5+home.x*.35+home.y*.2+position.y);transformed.z+=bend*cos(time*1.9+home.y*.4+position.x*2.);
      #endif`);
    s.fragmentShader = s.fragmentShader.replace("#include <normal_fragment_begin>", T.ShaderChunk.normal_fragment_begin.replace("normal *= faceDirection;", ""));
  };
  return m;
}

// --- surfaces ------------------------------------------------------------------------
export const skins = { plain: 0, brick: 1, siding: 2, shingle: 3, stone: 4, ribbed: 5, plaster: 6, planks: 7, glass: 8, carton: 9 };
// Two boxes often share a wall or a floor line. Each look gets its own layer:
// it is drawn a few millimetres bigger and wins the depth test, so nothing
// flickers between two colours, close up or far away.
export const LAYER = .005;
export function layer(color, skin, trim = 0) {
  let n = 0; for (let i = 0; i < color.length; i++) n = (n * 31 + color.charCodeAt(i)) % 9973;
  return (trim ? 2 + trim : !skin ? 2 : ["stone", "planks", "shingle"].includes(skin) ? 1 : 0) + n % 5 * .2;
}
export function surfaces() {
  const m = new T.MeshLambertMaterial();
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace("#include <project_vertex>", "#include <project_vertex>\ngl_Position.z-=rank*5e-7*gl_Position.w;").replace("#include <common>", "#include <common>\nattribute float skin;attribute float rank;varying vec3 spot;varying vec3 face;varying float coat;varying vec3 inside;varying vec3 big;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nspot=(instanceMatrix*vec4(position,1.)).xyz;face=normalize(mat3(instanceMatrix)*normal);coat=skin;inside=position;big=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>
      varying vec3 spot;varying vec3 face;varying float coat;varying vec3 inside;varying vec3 big;
      float h3(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
      float n3(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h3(i),h3(i+vec2(1,0)),f.x),mix(h3(i+vec2(0,1)),h3(i+1.),f.x),f.y);}
      // x: distance into a tile from its joints, y: a random number for the tile.
      vec2 tile(vec2 p,vec2 size,float shift){p/=size;float row=floor(p.y);p.x+=row*shift;vec2 f=fract(p),e=min(f,1.-f)*size;return vec2(min(e.x,e.y),h3(vec2(floor(p.x),row)));}`)
      .replace("#include <color_fragment>", `#include <color_fragment>
      vec3 fa=abs(face);vec2 q=fa.y>.6?spot.xz:vec2(fa.x>fa.z?spot.z:spot.x,spot.y);int kind=int(coat+.5);
      float near=1.-smoothstep(45.,150.,length(vViewPosition)),px=max(.004,fwidth(q.x)+fwidth(q.y))*.8;vec3 paint=diffuseColor.rgb;
      // Boxes are lighter at the top and their painted edges catch the light.
      paint*=mix(.86,1.07,clamp(inside.y+.5,0.,1.));
      if(kind==1){vec2 b=tile(q,vec2(.62,.24),.5);float joint=1.-smoothstep(.012,.03+px,b.x);paint*=mix(1.,.8+b.y*.42,near);paint=mix(paint,paint*1.3+.1,joint*.65*near);}
      else if(kind==2){float y=fract(q.y/.3);paint*=1.+near*(.13*(y-.5)-.36*(1.-smoothstep(.0,.1+px,y))+(h3(vec2(floor(q.y/.3),floor(q.x/2.4+floor(q.y/.3)*.37)))-.5)*.12);}
      else if(kind==3){vec2 p=fa.x>.2&&fa.y>.2?vec2(spot.z,spot.y*1.5):fa.z>.2&&fa.y>.2?vec2(spot.x,spot.y*1.5):q;vec2 size=vec2(.6,.46);vec2 b=tile(p,size,.5);float y=fract(p.y/size.y),x=fract(p.x/size.x+floor(p.y/size.y)*.5);
        float scallop=smoothstep(.0,.16,y-.22*pow(abs(x-.5)*2.,2.));paint*=mix(1.,(.8+b.y*.36)*mix(.5,1.08,scallop),near);}
      else if(kind==4){vec2 b=tile(q,vec2(1.1,.5),.43);paint*=mix(1.,(.84+b.y*.3)*mix(.66,1.04,smoothstep(.015,.07+px,b.x)),near);}
      else if(kind==5){float w=sin(q.x*(fa.y>.6?1.:1.)*20.);paint*=1.+near*.17*w*smoothstep(.25,.0,px);paint=mix(paint,vec3(.36,.2,.12),.35*smoothstep(.62,.8,n3(q*1.3)+.16*n3(q*7.)));}
      else if(kind==6){float a=n3(q*.8),b=n3(q*3.1);paint*=1.+near*((a-.5)*.14+(b-.5)*.08);float chip=smoothstep(.79,.83,n3(q*.62+31.)+.07*n3(q*6.));vec2 k=tile(q,vec2(.62,.24),.5);paint=mix(paint,vec3(.55,.24,.16)*(.8+k.y*.4)*mix(1.5,1.,smoothstep(.01,.03,k.x)),chip*near);}
      else if(kind==7){vec2 p=q.yx;vec2 b=tile(vec2(p.x,p.y),vec2(2.6,.3),.37);float grain=n3(vec2(p.x*1.6,p.y*26.));paint*=1.+near*((b.y-.5)*.28+(grain-.5)*.14-.4*(1.-smoothstep(.006,.02+px,b.x)));}
      else if(kind==8){float s=fract((q.x+q.y)*.42);paint=mix(paint,vec3(.75,.95,1.),.5*smoothstep(.0,.04,s)*(1.-smoothstep(.16,.2,s))+.35*smoothstep(.27,.29,s)*(1.-smoothstep(.32,.34,s)));paint*=1.+.35*clamp(inside.y+.5,0.,1.);}
      else if(kind==9){vec2 e=(.5-abs(fa.y>.6?inside.xz:vec2(fa.x>fa.z?inside.z:inside.x,inside.y)))*(fa.y>.6?big.xz:vec2(fa.x>fa.z?big.z:big.x,big.y));float rim=step(min(e.x,e.y),.14);vec2 b=tile(q.yx,vec2(3.,.24),.5);paint*=mix(.78+b.y*.22-.3*(1.-smoothstep(.006,.02,b.x)),1.16,rim);}
      else{vec2 e=(.5-abs(fa.y>.6?inside.xz:vec2(fa.x>fa.z?inside.z:inside.x,inside.y)))*(fa.y>.6?big.xz:vec2(fa.x>fa.z?big.z:big.x,big.y));paint*=1.+near*(.22*(1.-smoothstep(.012,.03+px,min(e.x,e.y)))+(n3(q*6.)-.5)*.07);}
      diffuseColor.rgb=paint;`);
  };
  return m;
}

// --- trim on every building ------------------------------------------------------------
// Returns boxes [x, y, z, w, h, d, colour, skin, yaw, pitch, roll] in two lists.
// far pieces shape the outline, near pieces only matter up close.
export function trimmings(world) {
  const far = [], near = [], shrubs = [], r = seeded(6161), pick = (list) => list[floor(r() * list.length)];
  const S = skins, white = "#f4eee0", glass = "#4aa6d6", iron = "#39414d";
  const accents = ["#e2574c", "#2f8f9d", "#f0b53c", "#6a5acd", "#4f9a56", "#e07bb0"], blooms = ["#ff6b6b", "#ffd84d", "#ff9ede", "#b58cff", "#ffffff"];
  // Every box remembers which breakable unit it belongs to, so it goes down
  // with its wall, floor cell or roof.
  let nf = 0, nn = 0, owner; const own = (next) => { for (; nf < far.length; nf++) far[nf][11] = owner; for (; nn < near.length; nn++) near[nn][11] = owner; owner = next; };
  for (const b of world.homes) {
    const cell = (f, x, z) => b.cells.filter((c) => c.f === f).sort((p, q) => hypot(p.x - x, p.z - z) - hypot(q.x - x, q.z - z))[0]?.u;
    const side = (f, k) => b.spans.filter((s) => (k < 2 ? s.along && s.line === (k ? b.z1 : b.z0) : !s.along && s.line === (k > 2 ? b.x1 : b.x0)) && Math.abs(s.y - b.base - f * H) < .1).map((s) => s.u);
    const { x0, z0, x1, z1, base, floors, look, pitched, wall, trim, roof } = b, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, wide = x1 - x0, deep = z1 - z0, accent = pick(accents), cosy = ["timber", "plaster", "lodge", "maple", "adobe"].includes(look), bare = look === "keep", shop = !cosy && !bare && look !== "metal";
    const frame = trim === white ? "#e6dcc6" : shop ? "#eef3f5" : trim;
    for (const s of b.spans) {
      own(s.u); const out = s.out, low = s.y < base + .1;
      // u runs along the wall, e sticks out of it.
      const put = (list, u, y, e, w, h, d, color, skin = 0, tilt = 0) => s.along
        ? list.push([s.at + u, s.y + y, s.line + out * e, w, h, d, color, skin, 0, tilt * out, 0])
        : list.push([s.line + out * e, s.y + y, s.at + u, w, h, d, color, skin, PI / 2, tilt * out, 0]);
      if (s.kind === "door") {
        put(near, 2, 2.66, .16, 2.3, .22, .16, frame); put(near, .98, 1.22, .16, .16, 2.5, .14, frame); put(near, 3.02, 1.22, .16, .16, 2.5, .14, frame);
        put(near, 3.02, 1.25, .78, .07, 2.26, 1.36, accent, S.planks); put(near, 2.96, 1.2, 1.3, .06, .16, .08, "#ffd25e");
        put(far, 2, 2.95, .72, 2.9, .1, 1.5, accent, shop ? 0 : S.shingle, .32); for (const u of [.72, 3.28]) put(near, u, 2.5, .34, .09, .09, .72, frame, 0, -.7);
        put(near, .5, 2.05, .2, .2, .34, .2, iron); put(near, .5, 2.02, .26, .13, .2, .13, "#ffe9a0"); put(near, 2, .04, .85, 1.9, .08, 1.1, "#a89f90", S.stone); put(near, 2, .1, .72, 1.3, .03, .7, pick(["#a5523f", "#5d7a4d", "#3f5f86"]), S.siding);
        if (cosy) { shrubs.push([s.along ? s.at + .35 : s.line + out * .8, s.y, s.along ? s.line + out * .8 : s.at + .35, .75], [s.along ? s.at + 3.7 : s.line + out * .8, s.y, s.along ? s.line + out * .8 : s.at + 3.7, .75]); }
        continue;
      }
      if (low) { put(near, 2, .24, .14, 4.06, .5, .1, "#9b958b", S.stone); if (r() < .42) { const u = .6 + r() * 2.8, e = .65 + r() * .25; shrubs.push([s.along ? s.at + u : s.line + out * e, s.y, s.along ? s.line + out * e : s.at + u, .7 + r() * .55]); } }
      const open = s.kind === "window", sham = !open && r() < .58;
      if (open || sham) {
        const half = open ? 1.1 : .78, y = 1.575, tall = open ? 1.25 : 1.3, deepAt = .13;
        if (sham) { put(far, 2, y, .105, half * 2, tall, .05, glass, S.glass); }
        for (const a of [-1, 1]) put(sham ? far : near, 2 + a * (half + .06), y, deepAt, .15, tall + .16, .13, frame); put(sham ? far : near, 2, y + tall / 2 + .1, deepAt + .02, half * 2 + .5, .2, .19, frame); put(near, 2, y - tall / 2 - .06, deepAt + .06, half * 2 + .46, .12, .3, frame);
        if (sham) { put(near, 2, y, .15, .06, tall, .05, frame); put(near, 2, y, .15, half * 2, .06, .05, frame); }
        if (cosy) for (const a of [-1, 1]) { put(near, 2 + a * (half + .4), y, .13, .52, tall + .08, .07, accent, S.siding); }
        if (cosy && r() < .5) { put(near, 2, y - tall / 2 - .24, .3, half * 1.8, .26, .32, "#8a5a38", S.planks); for (let i = 0; i < 6; i++) { const u = 2 + (i - 2.5) * half * .31; put(near, u, y - tall / 2 - .04, .3 + (r() - .5) * .06, .26, .24, .22, "#4e9a3e"); put(near, u + .05, y - tall / 2 + .1 + r() * .05, .4, .13, .13, .13, pick(blooms)); } }
        if (shop && low) { const n = 7, w = (half * 2 + 1) / n; for (let i = 0; i < n; i++) put(far, 2 + (i - (n - 1) / 2) * w, 2.62, .6, w, .07, 1.1, i % 2 ? white : accent, 0, .42); }
        else if (look === "brick") put(near, 2, y + tall / 2 + .24, .14, .34, .34, .2, "#f2e6cd");
      } else if (shop && low && r() < .5) { put(far, 2, 1.6, .12, 1.5, 1.9, .06, pick(["#24365c", "#7a2f5c", "#1f6a5c"])); put(near, 2, 1.95, .16, 1.1, .5, .03, accent); put(near, 2, 1.3, .16, 1.1, .14, .03, white); put(near, 2, 1.05, .16, .8, .1, .03, white); }
      else if (look === "metal") { put(near, 2, 1.7, .14, .9, .7, .1, "#4a545e"); for (let i = 0; i < 4; i++) put(near, 2, 1.45 + i * .17, .2, .8, .05, .06, "#9aa6ae"); }
      // Something on the inside wall too.
      if (!open && r() < .3) put(near, 1.4 + r(), 1.65, -.13, .9, .65, .05, pick(accents)), put(near, 2, 1.65, -.115, 0, 0, 0, white);
    }
    // A band marks every storey, the corners get stone blocks.
    for (let f = 1; f <= floors - (pitched ? 0 : 1); f++) {
      const y = base + f * H; for (const [x, z, w, d, k] of [[cx, z0 - .17, wide + .5, .16], [cx, z1 + .17, wide + .5, .16], [x0 - .17, cz, .16, deep + .5], [x1 + .17, cz, .16, deep + .5]].map((v, k) => [...v, k])) { own(world.group([...side(f - 1, k), ...(f < floors ? side(f, k) : [])]).id); far.push([x, y, z, w, .24, d, frame, 0, 0, 0, 0]); }
    }
    if (look === "brick") for (const x of [x0, x1]) for (const z of [z0, z1]) for (let y = base + .3; y < base + floors * H; y += .62) own(b.posts[(x === x1 ? 1 : 0) + (z === z1 ? 2 : 0)]), near.push([x, y, z, floor(y / .62) % 2 ? .56 : .46, .3, floor(y / .62) % 2 ? .46 : .56, "#efe2c6", 0, 0, 0, 0]);
    const top = base + floors * H; own(b.lid);
    if (pitched) {
      const run = wide / 2 + .5, rise = b.rise, long = hypot(run, rise), a = atan2(rise, run), tint = new T.Color(roof).multiplyScalar(.62).getStyle();
      for (const side of [-1, 1]) {
        for (const z of [z0 - .56, z1 + .56]) far.push([cx - side * run / 2, top + rise / 2 - .02, z, long + .2, .3, .14, frame, 0, 0, 0, side * a]);
        far.push([cx + side * (run + .04), top + .02, cz, .14, .26, deep + 1.2, frame, 0, 0, 0, 0]);
        for (let z = z0; z <= z1; z += 1) near.push([cx + side * (run - .26), top - .12, z, .5, .14, .12, "#7c5a3e", S.planks, 0, 0, 0]);
      }
      far.push([cx, top + rise + .05, cz, .42, .2, deep + 1.2, tint, 0, 0, 0, 0]);
      for (const [z, e] of [[z0 - .5, -1], [z1 + .5, 1]]) { far.push([cx, top + rise * .42, z + e * .04, 1.1, 1.1, .08, frame, 0, 0, 0, PI / 4], [cx, top + rise * .42, z + e * .07, .86, .86, .08, glass, S.glass, 0, 0, PI / 4], [cx, top + rise * .42, z + e * .12, .07, 1.2, .05, frame, 0, 0, 0, 0], [cx, top + rise * .42, z + e * .12, 1.2, .07, .05, frame, 0, 0, 0, 0]); }
      if (b.chimney) { const [x, y, z] = b.chimney; far.push([x, y + .08, z, 1.3, .22, 1.3, "#d8cbb4", S.stone, 0, 0, 0]); for (const k of [-.25, .25]) near.push([x + k, y + .4, z, .3, .5, .3, "#b5603f", 0, 0, 0, 0]); }
    } else {
      for (const [x, z, w, d, k] of [[cx, z0 - .24, wide + .9, .34], [cx, z1 + .24, wide + .9, .34], [x0 - .24, cz, .34, deep + .9], [x1 + .24, cz, .34, deep + .9]].map((v, k) => [...v, k])) own(b.edges[k]), far.push([x, top + .72, z, w, .18, d, frame, 0, 0, 0, 0], [x, top + .02, z, w - .2, .14, d - .08, frame, 0, 0, 0, 0]);
      for (let x = x0 + .4; x < x1; x += .8) for (const z of [z0 - .24, z1 + .24]) own(b.edges[z < cz ? 0 : 1]), near.push([x, top + .5, z, .2, .26, .22, frame, 0, 0, 0, 0]);
      for (let z = z0 + .4; z < z1; z += .8) for (const x of [x0 - .24, x1 + .24]) own(b.edges[x < cx ? 2 : 3]), near.push([x, top + .5, z, .22, .26, .2, frame, 0, 0, 0, 0]);
      // Low rooftop clutter stays under the parapet height.
      for (let i = 0; i < 2 + wide / 8; i++) { const x = x0 + 1 + r() * (wide - 2), z = z0 + 1 + r() * 2.2; own(cell(floors - 1, x, z)); if (r() < .6) { near.push([x, top + .24, z, 1.1, .48, .8, "#c9d2d6", S.ribbed, 0, 0, 0], [x, top + .5, z, .6, .04, .6, iron, 0, 0, 0, 0]); } else near.push([x, top + .3, z, .22, .6, .22, "#8c979e", 0, 0, 0, 0], [x, top + .62, z, .34, .08, .34, "#8c979e", 0, 0, 0, 0]); }
      if (r() < .6) { const x = x0 + .4, z = z1 - .4; own(cell(floors - 1, x, z)); far.push([x, top + 2.2, z, .07, 4.4, .07, iron, 0, 0, 0, 0]); for (let i = 0; i < 4; i++) near.push([x, top + 2.8 + i * .4, z, 1.1 - i * .2, .05, .05, iron, 0, 0, 0, 0]); far.push([x, top + 4.45, z, .16, .16, .16, "#ff4d4d", 0, 0, 0, 0]); }
      if (shop && floors > 1 && r() < .7) { const x = cx, y = top + 1.5; own(b.edges[0]); far.push([x, y, z0 - .1, min(6, wide - 1), 1.2, .18, accent, 0, 0, 0, 0], [x, y, z0 - .22, min(6, wide - 1) - .3, .9, .04, "#1b2746", 0, 0, 0, 0]); for (let i = 0; i < 5; i++) far.push([x + (i - 2) * .72, y, z0 - .26, .42, .42, .05, i % 2 ? white : "#ffd84d", 0, 0, 0, i % 2 ? 0 : PI / 4]); for (const k of [-1, 1]) far.push([x + k * 1.6, top + .6, z0 + .1, .1, 1.3, .1, iron, 0, 0, 0, 0]); }
      if (shop) { own(b.posts[1]); for (let i = 0; i < floors * 2 + 1; i++) near.push([x1 + .2, base + .9 + i * 1.5, z0 + .5, .12, 1.46, .12, "#8c979e", 0, 0, 0, 0], [x1 + .16, base + 1.6 + i * 1.5, z0 + .5, .16, .1, .22, "#6b757c", 0, 0, 0, 0]); }
    }
    // Rooms: rugs, hanging lamps and books.
    for (let f = 0; f < floors; f++) {
      const y = base + f * H + (f ? 0 : .1); own(f ? cell(f - 1, cx - .6, z0 + 3) : undefined); near.push([cx - .6, y + .015, z0 + 3, 2.6, .03, 1.7, accent, 0, 0, 0, 0], [cx - .6, y + .025, z0 + 3, 2.2, .03, 1.3, white, 0, 0, 0, 0]); own(cell(f, cx, cz)); near.push([cx, y + 2.6, cz, .04, .6, .04, iron, 0, 0, 0, 0], [cx, y + 2.25, cz, .5, .22, .5, "#ffe3a1", 0, PI / 4, 0, 0]);
    }
    own(b.shelf); for (let k = 0; k < 3; k++) for (let i = 0; i < 6; i++) near.push([x0 + .53, base + .55 + k * .55, z0 + 1.02 + i * .22, .12, .3 + r() * .1, .16, pick(accents), 0, 0, 0, 0]);
  }
  own();
  // No bush grows over a chest or an ammo box.
  const loot = [...world.chests, ...world.ammo], clear = ([x, y, z, size]) => !loot.some((c) => abs(c.y - y) < 1.2 && hypot(c.x - x, c.z - z) < .55 + size * .55);
  return { far: far.filter((b) => b[3]), near: near.filter((b) => b[3]), shrubs: shrubs.filter(clear) };
}

// --- street furniture ---------------------------------------------------------------------
export function carShape(fuse) {
  const cube = (w, h, d) => new T.BoxGeometry(w, h, d), wheel = new T.CylinderGeometry(.4, .4, .3, 12), hub = new T.CylinderGeometry(.2, .2, .32, 8), parts = [];
  parts.push([cube(1.9, .5, 4.3), "#ffffff", 0, .72, 0], [cube(1.8, .18, 1.35), "#ffffff", 0, 1.02, 1.35], [cube(1.8, .18, .8), "#ffffff", 0, 1.02, -1.7], [cube(1.62, .62, 2), "#22354d", 0, 1.3, -.35], [cube(1.7, .12, 1.8), "#ffffff", 0, 1.64, -.4], [cube(2, .2, .24), "#c9d2d8", 0, .56, 2.2], [cube(2, .2, .24), "#c9d2d8", 0, .56, -2.2], [cube(1.1, .2, .06), "#39414d", 0, .82, 2.17]);
  for (const x of [-1, 1]) { parts.push([cube(.34, .22, .08), "#fff6c9", x * .7, .84, 2.17], [cube(.34, .18, .08), "#ff4d4d", x * .7, .84, -2.17], [cube(.1, .6, .12), "#ffffff", x * .78, 1.32, .62, -.4], [cube(.1, .6, .12), "#ffffff", x * .78, 1.32, -.35], [cube(.24, .16, .14), "#ffffff", x * 1.04, 1.16, .75]); for (const z of [-1.35, 1.35]) parts.push([wheel, "#23262c", x * .86, .4, z, 0, 0, PI / 2], [hub, "#dfe6ea", x * .87, .4, z, 0, 0, PI / 2], [cube(.12, .14, 1.02), "#ffffff", x * .95, .88, z]); }
  return fuse(parts);
}
export function lampShape(fuse) {
  const tube = (a, b, h) => new T.CylinderGeometry(a, b, h, 8);
  return fuse([[tube(.2, .26, .5), "#2d3b4d", 0, .25], [tube(.06, .09, 4.2), "#2d3b4d", 0, 2.5], [tube(.14, .14, .12), "#46586d", 0, 1.1], [new T.BoxGeometry(1.1, .08, .08), "#2d3b4d", .45, 4.5], [tube(.1, .32, .3), "#2d3b4d", .95, 4.38], [new T.SphereGeometry(.2, 10, 8), "#fff0b8", .95, 4.2]]);
}
