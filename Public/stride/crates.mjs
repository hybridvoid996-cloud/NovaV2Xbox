// Treasure chests and ammo boxes: the models, how they open and the light that
// bursts out of them. Everything is built in code. royale.mjs owns the rules.
import * as T from "/vendor/three/three.module.min.js";
const V = T.Vector3, { sin, cos, PI, floor, hypot, abs, min, max, random } = Math;
const UP = new V(0, 1, 0), clamp = (v, a = 0, b = 1) => max(a, min(b, v));

// --- shapes --------------------------------------------------------------------
// A box with cut edges. The cut catches the light, like a painted highlight.
// Returns flat triangles as [x, y, z, how bright, u, v].
export function plank(w, h, d, b = .012) {
  b = min(b, w * .45, h * .45, d * .45);
  const half = [w / 2, h / 2, d / 2], long = half.indexOf(max(...half)), signs = [-1, 1], out = [];
  const corner = (s, face) => half.map((v, i) => s[i] * (i === face ? v : v - b));
  const side = (points, bright) => {
    const [p, q, r] = points, n = new V().subVectors(new V(...q), new V(...p)).cross(new V().subVectors(new V(...r), new V(...p))), mid = new V(...p).add(new V(...r));
    if (n.dot(mid) < 0) points = [...points].reverse();
    const m = [abs(n.x), abs(n.y), abs(n.z)], flat = m.indexOf(max(...m)), axes = [0, 1, 2].filter((i) => i !== flat); if (axes[1] === long) axes.reverse();
    for (let i = 2; i < points.length; i++) for (const c of [points[0], points[i - 1], points[i]]) out.push([...c, bright, c[axes[0]], c[axes[1]]]);
  };
  for (let f = 0; f < 3; f++) for (const s of signs) {
    const [u, v] = [0, 1, 2].filter((i) => i !== f), at = (a, c) => { const k = []; k[f] = s; k[u] = a; k[v] = c; return corner(k, f); };
    side([at(-1, -1), at(1, -1), at(1, 1), at(-1, 1)], 1);
  }
  for (let e = 0; e < 3; e++) { const [f, g] = [0, 1, 2].filter((i) => i !== e); for (const s of signs) for (const t of signs) { const at = (a) => { const k = []; k[e] = a; k[f] = s; k[g] = t; return k; }; side([corner(at(-1), f), corner(at(1), f), corner(at(1), g), corner(at(-1), g)], 1.42); } }
  for (const x of signs) for (const y of signs) for (const z of signs) side([0, 1, 2].map((f) => corner([x, y, z], f)), 1.5);
  return out;
}
const triangles = (shape) => { const g = shape.index ? shape.toNonIndexed() : shape, p = g.attributes.position, uv = g.attributes.uv; return Array.from({ length: p.count }, (_, i) => [p.getX(i), p.getY(i), p.getZ(i), 1, uv ? uv.getX(i) : 0, uv ? uv.getY(i) : 0]); };
// Join parts of [triangles, colour, x, y, z, turn x, turn y, turn z] into one
// shape. low and high: the height over which the colour lightens a little.
function weld(parts, low, high) {
  const pos = [], col = [], uvs = [], tint = new T.Color(), m = new T.Matrix4(), p = new V();
  parts.forEach(([list, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0], n) => {
    m.makeRotationFromEuler(new T.Euler(rx, ry, rz)).setPosition(x, y, z); tint.set(color); const shift = n * .377 % 1;
    for (const [a, b, c, bright, u, v] of list) { p.set(a, b, c).applyMatrix4(m); const k = bright * (.72 + .34 * clamp((p.y - low) / (high - low))); pos.push(p.x, p.y, p.z); col.push(min(1, tint.r * k), min(1, tint.g * k), min(1, tint.b * k)); uvs.push(u + shift, v + shift * 2.3); }
  });
  const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); g.setAttribute("color", new T.Float32BufferAttribute(col, 3)); g.setAttribute("uv", new T.Float32BufferAttribute(uvs, 2)); g.computeVertexNormals(); return g;
}
const stud = (r = .017) => triangles(new T.SphereGeometry(r, 6, 4));
const rod = (r, l, n = 8) => triangles(new T.CylinderGeometry(r, r, l, n));

// The chest is 1.16 wide and stands on the floor with its front towards +z.
export const HINGE = [0, .47, -.36];
const WIDE = 1.16, DEEP = .74, RIM = .47;
export function chestShapes() {
  const wood = ["#dd9c3c", "#c98a35", "#e5ab4c", "#d1923a"], gold = "#f0b440", bronze = "#a9691f", deep = "#6d3f16", inside = "#3a2112";
  const wall = [], trim = [], top = [], topTrim = [];
  // Planks on all four sides, dark on the inside.
  for (let i = 0; i < 3; i++) for (const s of [-1, 1]) {
    const y = .115 + i * .134;
    wall.push([plank(WIDE - .06, .13, .05, .014), wood[(i + (s > 0 ? 0 : 2)) % 4], 0, y, s * (DEEP / 2 - .035)], [plank(.05, .13, DEEP - .06, .014), wood[(i + 1) % 4], s * (WIDE / 2 - .035), y, 0]);
  }
  for (const s of [-1, 1]) wall.push([plank(WIDE - .15, .39, .012, .002), inside, 0, .26, s * (DEEP / 2 - .068)], [plank(.012, .39, DEEP - .15, .002), inside, s * (WIDE / 2 - .068), .26, 0]);
  wall.push([plank(WIDE - .06, .05, DEEP - .06), deep, 0, .06, 0]);
  // Corner posts, a skirt, a rim and two straps.
  for (const u of [-1, 1]) for (const v of [-1, 1]) {
    trim.push([plank(.15, .43, .04, .013), gold, u * (WIDE / 2 - .075), .245, v * (DEEP / 2 + .002)], [plank(.04, .43, .15, .013), gold, u * (WIDE / 2 + .002), .245, v * (DEEP / 2 - .075)], [plank(.17, .09, .17, .025), bronze, u * (WIDE / 2 - .07), .045, v * (DEEP / 2 - .07)]);
    for (const y of [.13, .37]) trim.push([stud(), "#ffcf5e", u * (WIDE / 2 - .075), y, v * (DEEP / 2 + .024)], [stud(), "#ffcf5e", u * (WIDE / 2 + .024), y, v * (DEEP / 2 - .075)]);
    trim.push([plank(.1, .31, .03, .011), gold, u * .27, .243, v * (DEEP / 2 + .004)]); for (const y of [.15, .33]) trim.push([stud(), "#ffcf5e", u * .27, y, v * (DEEP / 2 + .02)]);
  }
  for (const s of [-1, 1]) {
    trim.push([plank(WIDE - .1, .065, .05, .014), bronze, 0, RIM - .036, s * (DEEP / 2 - .006)], [plank(.05, .065, DEEP - .1, .014), bronze, s * (WIDE / 2 - .006), RIM - .036, 0], [plank(WIDE - .1, .06, .045, .012), bronze, 0, .065, s * (DEEP / 2 - .004)], [plank(.045, .06, DEEP - .1, .012), bronze, s * (WIDE / 2 - .004), .065, 0]);
    // A ring to carry it by on each end.
    trim.push([plank(.035, .09, .2, .012), bronze, s * (WIDE / 2 + .004), .3, 0], [triangles(new T.TorusGeometry(.085, .017, 6, 14)), gold, s * (WIDE / 2 + .036), .245, 0, 0, PI / 2 - s * .24, 0]);
  }
  trim.push([plank(.2, .13, .04, .014), bronze, 0, .335, DEEP / 2 + .006]);
  // The lid: eight slats over an arch, with bands that follow it.
  const N = 8, arch = (a, k = 0) => [(DEEP / 2 - .012 + k) * cos(a), RIM + .02 + (.27 + k) * sin(a)];
  for (let i = 0; i < N; i++) {
    const [z0, y0] = arch(i / N * PI), [z1, y1] = arch((i + 1) / N * PI), l = hypot(z1 - z0, y1 - y0), n = [(y1 - y0) / l, -(z1 - z0) / l], turn = Math.atan2(-n[1], n[0]), z = (z0 + z1) / 2, y = (y0 + y1) / 2;
    top.push([plank(WIDE - .07, l + .004, .045, .013), wood[(i * 3 + 1) % 4], 0, y, z, turn], [plank(WIDE - .15, l + .002, .01, .002), inside, 0, y - n[1] * .03, z - n[0] * .03, turn]);
    const oy = n[1] * .014, oz = n[0] * .014;
    for (const u of [-1, 1]) { topTrim.push([plank(.13, l + .016, .058, .013), gold, u * (WIDE / 2 - .062), y + oy, z + oz, turn], [plank(.1, l + .014, .052, .011), gold, u * .27, y + oy, z + oz, turn]); if (i % 2) topTrim.push([stud(), "#ffcf5e", u * (WIDE / 2 - .062), y + n[1] * .044, z + n[0] * .044], [stud(), "#ffcf5e", u * .27, y + n[1] * .04, z + n[0] * .04]); }
  }
  // Rounded ends.
  const end = new T.Shape(); for (let i = 0; i <= N; i++) { const [z, y] = arch(i / N * PI, -.012); i ? end.lineTo(z, y) : end.moveTo(z, y); }
  const cap = triangles(new T.ExtrudeGeometry(end, { depth: .035, bevelEnabled: false })), ring = new T.Shape(); for (let i = 0; i <= N; i++) { const [z, y] = arch(i / N * PI, .016); i ? ring.lineTo(z, y) : ring.moveTo(z, y); } for (let i = N; i >= 0; i--) { const [z, y] = arch(i / N * PI, -.055); ring.lineTo(z, y); }
  const hoop = triangles(new T.ExtrudeGeometry(ring, { depth: .03, bevelEnabled: false }));
  for (const s of [-1, 1]) { top.push([cap, wood[1], s * (WIDE / 2 - .045) + .0175, 0, 0, 0, -PI / 2, 0]); topTrim.push([hoop, bronze, s * (WIDE / 2 - .008) + .015, 0, 0, 0, -PI / 2, 0], [plank(WIDE - .06, .06, .05, .014), bronze, 0, RIM + .034, s * (DEEP / 2 - .004)]); }
  // The lock hangs from the lid over the front.
  topTrim.push([plank(.25, .23, .055, .022), gold, 0, RIM - .012, DEEP / 2 + .034], [plank(.17, .15, .03, .014), "#ffd36b", 0, RIM - .012, DEEP / 2 + .062], [rod(.026, .016, 10), "#2a160a", 0, RIM + .012, DEEP / 2 + .077, PI / 2], [plank(.022, .065, .014, .003), "#2a160a", 0, RIM - .03, DEEP / 2 + .077]);
  for (const u of [-1, 1]) for (const v of [-1, 1]) topTrim.push([stud(.014), "#fff0b8", u * .102, RIM - .012 + v * .09, DEEP / 2 + .062]);
  return { base: weld(wall, 0, .5), baseTrim: weld(trim, 0, .5), lid: weld(top, .3, .8), lidTrim: weld(topTrim, .3, .8) };
}

// A steel ammo can. One bullet standing up is .26 tall.
export const TIN_HINGE = [0, .345, -.215];
const bullet = (k = 1) => [[triangles(new T.LatheGeometry([[0, 0], [.036, 0], [.036, .012], [.031, .018], [.033, .16], [.024, .19]].map(([r, y]) => new T.Vector2(r * k, y * k)), 9)), "#f3b63c"], [triangles(new T.LatheGeometry([[.024, .185], [.021, .225], [.011, .262], [0, .272]].map(([r, y]) => new T.Vector2(r * k, y * k)), 9)), "#d9763a"]];
export function tinShapes() {
  const green = "#5f9a4c", light = "#74b25a", dark = "#35602f", tan = "#f0c25a", steel = "#d6dee0", hole = "#16210f", body = [], lid = [], fill = [];
  body.push([plank(.76, .05, .46, .016), dark, 0, .03, 0], [plank(.7, .012, .4, .002), hole, 0, .07, 0]);
  for (const s of [-1, 1]) {
    body.push([plank(.76, .3, .04, .014), green, 0, .19, s * .21], [plank(.04, .3, .4, .014), green, s * .36, .19, 0], [plank(.68, .27, .008, .002), hole, 0, .195, s * .186], [plank(.008, .27, .36, .002), hole, s * .336, .195, 0]);
    // Pressed ribs, bands and corner guards.
    body.push([plank(.79, .045, .022, .009), dark, 0, .32, s * .228], [plank(.022, .045, .47, .009), dark, s * .384, .32, 0], [plank(.785, .05, .02, .008), tan, 0, .085, s * .228], [plank(.02, .05, .465, .008), tan, s * .381, .085, 0]);
    for (const v of [-1, 1]) body.push([plank(.075, .31, .075, .022), light, s * .353, .185, v * .203]);
    body.push([plank(.025, .15, .2, .01), light, s * .384, .2, 0], [plank(.05, .03, .17, .01), steel, s * .405, .245, 0], [plank(.05, .1, .03, .008), steel, s * .245, .3, .236]);
    lid.push([plank(.06, .11, .035, .01), steel, s * .245, .375, .243]);
  }
  // Three bullets on a plate tell you what is inside.
  body.push([plank(.29, .19, .02, .01), dark, 0, .2, .232]); for (const k of [-1, 0, 1]) for (const [g, c] of bullet(.6)) body.push([g, c, k * .075, .12, .246]);
  lid.push([plank(.81, .075, .51, .024), green, 0, .383, 0], [plank(.64, .035, .36, .014), light, 0, .426, 0], [plank(.825, .028, .525, .01), dark, 0, .352, 0], [plank(.66, .03, .37, .004), hole, 0, .34, 0]);
  for (const s of [-1, 1]) lid.push([plank(.045, .075, .05, .012), steel, s * .14, .465, 0], [plank(.075, .02, .4, .007), tan, s * .27, .437, 0]);
  lid.push([plank(.33, .04, .065, .014), steel, 0, .51, 0]);
  for (let i = 0; i < 7; i++) for (let j = 0; j < 4; j++) for (const [g, c] of bullet()) fill.push([g, c, -.27 + i * .09, .08 + (i * 7 + j * 3) % 4 * .004, -.135 + j * .09]);
  return { base: weld(body, 0, .4), lid: weld(lid, .3, .5), fill: weld(fill, 0, .3) };
}

// --- paint ---------------------------------------------------------------------
const sheet = (size, paint) => { const c = document.createElement("canvas"); c.width = c.height = size; paint(c.getContext("2d"), size); return c; };
function tiled(canvas, times) { const t = new T.CanvasTexture(canvas); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(times, times); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; }
// Soft brush strokes that run along the plank.
const grain = () => tiled(sheet(256, (c, n) => {
  c.fillStyle = "#f3ece2"; c.fillRect(0, 0, n, n); c.lineCap = "round";
  for (let i = 0; i < 70; i++) { const y = random() * n, a = random() * 5, dark = random() < .62; c.strokeStyle = dark ? `rgba(120,62,18,${.08 + random() * .2})` : `rgba(255,255,255,${.12 + random() * .3})`; c.lineWidth = .8 + random() * (dark ? 3.4 : 5); const x0 = random() * n * .6 - 20, l = n * (.3 + random() * .7); c.beginPath(); for (let x = 0; x <= l; x += 8) c.lineTo(x0 + x, y + sin((x0 + x) / n * PI * 2 + a) * 3.5); c.stroke(); }
}), 2.1);
const worn = () => tiled(sheet(256, (c, n) => {
  c.fillStyle = "#ece9e4"; c.fillRect(0, 0, n, n);
  for (let i = 0; i < 60; i++) { const x = random() * n, y = random() * n, r = 10 + random() * 34, f = c.createRadialGradient(x, y, 0, x, y, r), v = random() < .5 ? "255,255,255" : "96,70,40"; f.addColorStop(0, `rgba(${v},${.06 + random() * .12})`); f.addColorStop(1, `rgba(${v},0)`); c.fillStyle = f; c.fillRect(x - r, y - r, r * 2, r * 2); }
  for (let i = 0; i < 26; i++) { c.strokeStyle = `rgba(255,255,255,${.2 + random() * .4})`; c.lineWidth = .6 + random(); const x = random() * n, y = random() * n, a = random() * 6.3, l = 6 + random() * 22; c.beginPath(); c.moveTo(x, y); c.lineTo(x + cos(a) * l, y + sin(a) * l); c.stroke(); }
}), 2.6);
const softSpot = (stops) => new T.CanvasTexture(sheet(128, (c) => { const f = c.createRadialGradient(64, 64, 0, 64, 64, 64); for (const [at, v] of stops) f.addColorStop(at, v); c.fillStyle = f; c.fillRect(0, 0, 128, 128); }));
// Long thin rays that fan out from the middle.
const fan = () => new T.CanvasTexture(sheet(256, (c) => {
  c.translate(128, 128); for (let i = 0; i < 26; i++) { const a = i / 26 * PI * 2 + random() * .2, l = 60 + random() * 66, w = .025 + random() * .07, f = c.createRadialGradient(0, 0, 4, 0, 0, l); f.addColorStop(0, "rgba(255,255,255,.85)"); f.addColorStop(1, "rgba(255,255,255,0)"); c.fillStyle = f; c.beginPath(); c.moveTo(0, 0); c.lineTo(cos(a - w) * l, sin(a - w) * l); c.lineTo(cos(a + w) * l, sin(a + w) * l); c.fill(); }
}));
const glowing = (o) => ({ transparent: true, blending: T.AdditiveBlending, depthWrite: false, fog: false, ...o });

// A glow that is not cut off where it dips into the floor: it counts as being
// a little closer to you than it is.
const nearer = (m) => { m.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace("#include <fog_vertex>", "#include <fog_vertex>\nvec4 lifted=projectionMatrix*vec4(mvPosition.xy,min(mvPosition.z+1.5,-.2),1.);gl_Position.z=lifted.z/lifted.w*gl_Position.w;"); }; m.customProgramCacheKey = () => "nearer"; return m; };

// How far a lid is open, t seconds after someone pulled it: it strains for a
// moment, flies past its stop, drops back and settles.
export const STRAIN = .17;
export function swing(t, wide) {
  if (t < 0) return 0; if (t < STRAIN) return .05 * abs(sin(t * 62)) * (t / STRAIN);
  const k = t - STRAIN, up = 1 - Math.exp(-k * 15) * (cos(k * 15) + .75 * sin(k * 15));
  return wide * up;
}

// --- the burst when something opens ---------------------------------------------
function bursts(group, spot) {
  const MANY = 46, rays = fan(), hoop = softSpot([[0, "#ffffff00"], [.62, "#ffffff00"], [.8, "#ffffffcc"], [.88, "#ffffff55"], [1, "#ffffff00"]]);
  const pool = Array.from({ length: 4 }, () => {
    const g = new T.Group(), flash = new T.Sprite(nearer(new T.SpriteMaterial(glowing({ map: spot })))), star = new T.Sprite(nearer(new T.SpriteMaterial(glowing({ map: rays })))), wave = new T.Mesh(new T.PlaneGeometry(2, 2).rotateX(-PI / 2), new T.MeshBasicMaterial(glowing({ map: hoop, side: T.DoubleSide })));
    const shape = new T.BufferGeometry(); shape.setAttribute("position", new T.BufferAttribute(new Float32Array(MANY * 3), 3)); shape.setAttribute("color", new T.BufferAttribute(new Float32Array(MANY * 3), 3));
    const dust = new T.Points(shape, new T.PointsMaterial(glowing({ map: spot, size: .17, vertexColors: true }))); for (const o of [flash, star, wave, dust]) { o.frustumCulled = false; g.add(o); } wave.position.y = .05; g.visible = false; group.add(g);
    return { g, flash, star, wave, dust, t: 9, fly: [], size: 1, high: .5 };
  });
  const tint = new T.Color();
  return {
    fire(x, y, z, yaw, { size = 1, high = .5, color = 0xffc845, hot = 0xfff3c4 }) {
      const b = pool.reduce((p, q) => q.t > p.t ? q : p); b.t = 0; b.size = size; b.high = high; b.g.position.set(x, y, z); b.g.visible = true;
      b.flash.material.color.set(hot); b.star.material.color.set(color); b.wave.material.color.set(color); b.star.material.rotation = random() * PI; b.flash.position.y = b.star.position.y = high;
      // Sparks spray up and towards whoever opened it.
      b.fly = Array.from({ length: MANY }, (_, i) => { const a = yaw + (random() - .5) * (i % 3 ? 2.6 : 6.3), out = (.5 + random() * 2.3) * size, c = tint.set(random() < .4 ? hot : color); b.dust.geometry.attributes.color.setXYZ(i, c.r, c.g, c.b); return [sin(a) * out, (2.2 + random() * 3.6) * size, cos(a) * out, (random() - .5) * .6 * size, (random() - .5) * .3 * size, .7 + random() * .6]; }); b.dust.geometry.attributes.color.needsUpdate = true;
    },
    update(dt) {
      for (const b of pool) {
        if (!b.g.visible) continue; b.t += dt; const t = b.t, s = b.size; if (t > 1.5) { b.g.visible = false; continue; }
        const pop = min(1, t / .07) * Math.exp(-max(0, t - .07) * 7), shine = min(1, t / .12) * clamp((1.25 - t) / .9), w = clamp(t / .55);
        b.flash.scale.setScalar((1 + pop * 1.5) * s); b.flash.material.opacity = pop; b.star.scale.setScalar((1.5 + 2 * (1 - Math.exp(-t * 6))) * s); b.star.material.rotation += dt * .5; b.star.material.opacity = shine * .55;
        b.wave.scale.setScalar((.3 + 1.7 * (1 - (1 - w) ** 3)) * s); b.wave.material.opacity = (1 - w) * .85;
        const p = b.dust.geometry.attributes.position; b.fly.forEach(([vx, vy, vz, x, z, life], i) => { const k = min(t, life), drag = (1 - Math.exp(-k * 1.8)) / 1.8, y = b.high * .8 + vy * drag - 4.6 * k * k; p.setXYZ(i, x + vx * drag, t > life ? -50 : max(.04, y), z + vz * drag); }); p.needsUpdate = true;
        b.dust.material.opacity = clamp((1.4 - t) / .5); b.dust.material.size = .17 * s;
      }
    },
  };
}

// --- what the island draws ------------------------------------------------------
export function cratesView(root, world) {
  const wood = new T.MeshLambertMaterial({ vertexColors: true, map: grain() }), metal = new T.MeshPhongMaterial({ vertexColors: true, map: worn(), specular: 0xffdc9a, shininess: 38 }), paint = new T.MeshPhongMaterial({ vertexColors: true, map: metal.map, specular: 0x3f4a3a, shininess: 34 });
  // A little of their own light keeps them readable in dark rooms.
  for (const [m, k] of [[wood, .16], [metal, .2], [paint, .13]]) { m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*${k};`); }; m.customProgramCacheKey = () => "crate" + k; }
  const spot = softSpot([[0, "#ffffffff"], [.22, "#ffffffb8"], [.55, "#ffffff40"], [1, "#ffffff00"]]), group = new T.Group(); root.add(group); const pops = bursts(group, spot);
  const many = (shape, material, count, shadow = true, tinted = false) => { const m = new T.InstancedMesh(shape, material, count); m.castShadow = m.receiveShadow = shadow; m.frustumCulled = false; m.count = 0; if (tinted) m.setColorAt(0, new T.Color("#fff")); group.add(m); return m; };
  const nearest = (list, state, p, far, most) => list.filter((c) => state[c.i].here && hypot(c.x - p.x, c.z - p.z) < far).map((c) => [hypot(c.x - p.x, c.z - p.z, (c.y - p.y) * 2), c]).sort((m, n) => m[0] - n[0]).slice(0, most).map((r) => r[1]);
  const body = new T.Matrix4(), turn = new T.Matrix4(), a = new T.Matrix4(), b = new T.Matrix4(), q = new T.Quaternion(), at = new V(), size = new V(), gone = new T.Matrix4().makeScale(0, 0, 0);
  const hinged = (hinge, angle) => turn.copy(body).multiply(a.makeTranslation(...hinge)).multiply(b.makeRotationX(-angle)).multiply(a.makeTranslation(-hinge[0], -hinge[1], -hinge[2]));
  const trunks = chests(), tins = boxes();
  return { trunks, tins, update(t, dt, p) { trunks.update(t, dt, p); tins.update(t, dt, p); pops.update(dt); }, stock(full, cans) { trunks.stock(full); tins.stock(cans); pops.fire(0, -70, 0, 0, {}); } };

  function chests() {
    const MOST = 26, SIZE = 1.04, shapes = chestShapes(), base = [many(shapes.base, wood, MOST), many(shapes.baseTrim, metal, MOST)], lid = [many(shapes.lid, wood, MOST), many(shapes.lidTrim, metal, MOST)];
    const state = world.chests.map((c) => ({ here: false, t: -1, y: c.y, v: 0 }));
    // Light fills the box, and leaks out under the lid while it is shut.
    const glow = many(new T.PlaneGeometry(WIDE - .16, DEEP - .16).rotateX(-PI / 2), new T.MeshBasicMaterial({ map: softSpot([[0, "#ffffff"], [.5, "#fff1c0"], [1, "#e39a2c"]]), toneMapped: false }), MOST, false, true);
    const seam = many(new T.BoxGeometry(WIDE + .012, .016, DEEP + .05).translate(0, RIM - .001, 0), new T.MeshBasicMaterial({ toneMapped: false }), MOST, false, true);
    const cone = new T.CylinderGeometry(1.25, .48, 2.7, 28, 1, true).scale(1, 1, .72).translate(0, 1.35, 0), beam = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { power: { value: 0 }, time: { value: 0 } }, vertexShader: "varying vec2 at;void main(){at=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}", fragmentShader: "varying vec2 at;uniform float power;uniform float time;void main(){float rays=.5+.5*sin(at.x*50.+time*1.3)*sin(at.x*31.-time*.9);gl_FragColor=vec4(mix(vec3(1.,.66,.16),vec3(1.,.93,.66),rays)*rays,power*pow(1.-at.y,1.5));}" });
    const GLOWS = 7, glows = Array.from({ length: GLOWS }, () => {
      const g = new T.Group(), halo = new T.Sprite(nearer(new T.SpriteMaterial(glowing({ map: spot, color: 0xffc23c })))), pool = new T.Mesh(new T.PlaneGeometry(3.3, 2.9).rotateX(-PI / 2), new T.MeshBasicMaterial(glowing({ map: spot, color: 0xffb52e, side: T.DoubleSide }))), ray = new T.Mesh(cone, beam.clone()), dust = new T.Points(new T.BufferGeometry().setAttribute("position", new T.Float32BufferAttribute(new Float32Array(42), 3)), new T.PointsMaterial(glowing({ map: spot, color: 0xffe08a, size: .11 })));
      dust.frustumCulled = false; pool.position.y = .035; halo.position.y = .45; ray.position.y = .4; g.add(halo, pool, ray, dust); g.visible = false; group.add(g); return { g, halo, pool, ray, dust };
    });
    const lamp = new T.PointLight(0xffb93c, 0, 8, 1.5), tone = new T.Color(); root.add(lamp); let sorted = -9, close = [];
    return {
      state, get near() { return close; },
      stock(full) { state.forEach((s, i) => Object.assign(s, { here: full.has(i), t: -1, y: world.chests[i].y, v: 0 })); sorted = -9; },
      open(i) { state[i].t = 0; state[i].burst = false; },
      update(t, dt, p) {
        if (t - sorted > .3 || t < sorted) { sorted = t; close = nearest(world.chests, state, p, 95, MOST); }
        close.forEach((c, k) => {
          const s = state[c.i];
          // The floor may have been broken from under it.
          if (s.y > c.y + .001) { s.v += 18 * dt; s.y = max(c.y, s.y - s.v * dt); } else { s.y = c.y; s.v = 0; }
          if (s.t >= 0) s.t += dt; const o = s.t, freed = o - STRAIN;
          if (freed >= 0 && !s.burst) { s.burst = true; pops.fire(c.x, s.y, c.z, c.yaw, { size: 1.05, high: .55 }); }
          // It rattles every now and then, as if something wants out. Pulling
          // the lid makes it strain, squash and jump.
          const rest = o < 0 ? max(0, sin(t * 1.15 + c.i) - .93) * 14 : 0, strain = o >= 0 && freed < 0 ? o / STRAIN : 0, jump = freed >= 0 ? sin(clamp(freed / .26) * PI) * .13 : abs(sin(t * 30)) * rest * .018;
          const press = strain ? -.09 * strain : freed >= 0 ? .13 * Math.exp(-freed * 7) * cos(freed * 21) : 0, shake = rest * .02 + strain * .035;
          body.compose(at.set(c.x, s.y + jump, c.z), q.setFromAxisAngle(UP, c.yaw + sin(t * (strain ? 70 : 34)) * shake), size.set(SIZE * (1 - press * .5), SIZE * (1 + press), SIZE * (1 - press * .5)));
          hinged(HINGE, swing(o, 1.92) + rest * .045); for (const m of base) m.setMatrixAt(k, body); for (const m of lid) m.setMatrixAt(k, turn);
          const left = o < 0 ? 1 : freed < 0 ? 1.6 : clamp(1.5 - freed / 1.3, 0, 1.25), pulse = .8 + .2 * sin(t * 2.6 + c.i);
          glow.setMatrixAt(k, turn.copy(body).multiply(a.makeTranslation(0, .1 + .28 * min(1, left), 0))); glow.setColorAt(k, tone.setRGB(.13 + 1.35 * left, .075 + .95 * left, .035 + .42 * left));
          if (freed < 0) { seam.setMatrixAt(k, body); const f = pulse * (1 + strain * 1.4); seam.setColorAt(k, tone.setRGB(1.5 * f, 1.02 * f, .36 * f)); } else seam.setMatrixAt(k, gone);
        });
        for (const m of [...base, ...lid, glow, seam]) { m.count = close.length; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
        let brightest = null, n = 0;
        for (const c of close) {
          const s = state[c.i], freed = s.t - STRAIN, burst = s.t < 0 ? 0 : freed < 1.8 ? min(1, max(0, freed) / .1) * clamp((1.8 - freed) / 1.2) : -1; if (burst < 0) continue; if (n >= GLOWS) break; const w = glows[n++], shut = freed < 0, pulse = .8 + .2 * sin(t * 2.6 + c.i);
          w.g.visible = true; w.g.position.set(c.x, s.y, c.z); w.g.rotation.y = c.yaw; w.halo.scale.setScalar(1.9 + burst * 1.7); w.halo.material.opacity = shut ? .42 * pulse : .42 * burst; w.pool.material.opacity = shut ? .5 * pulse : .55 * burst; w.pool.scale.setScalar(1 + burst * .7);
          w.ray.visible = burst > 0; w.ray.scale.y = .5 + .5 * min(1, max(0, freed) / .22); w.ray.material.uniforms.power.value = burst * .7; w.ray.material.uniforms.time.value = t * 3;
          const d = w.dust.geometry.attributes.position; for (let i = 0; i < 14; i++) { const u = (t * (.28 + i % 4 * .05) + i * .618) % 1, r = .38 + (i * 7 % 5) * .13, g = i * 2.4 + t * .6; d.setXYZ(i, cos(g) * r, .2 + u * 1.15, sin(g) * r); } d.needsUpdate = true; w.dust.material.opacity = shut ? .9 : burst;
          if (!brightest) { brightest = c; lamp.position.set(c.x, s.y + 1, c.z); lamp.intensity = shut ? 4.5 * pulse : 3 + 5 * burst; }
        }
        for (; n < GLOWS; n++) glows[n].g.visible = false; if (!brightest || hypot(brightest.x - p.x, brightest.z - p.z) > 22) lamp.intensity = 0;
      },
    };
  }

  // Opened boxes stay behind, open and empty.
  function boxes() {
    const MOST = 48, SIZE = 1.06, shapes = tinShapes(), base = many(shapes.base, paint, MOST), lid = many(shapes.lid, paint, MOST), filling = many(shapes.fill, metal, MOST, false), state = world.ammo.map(() => ({ here: false, t: -1 }));
    let sorted = -9, close = [], busy = true;
    return {
      state, meshes: [base, lid, filling],
      stock(full) { state.forEach((s, i) => Object.assign(s, { here: full.has(i), t: -1 })); sorted = -9; },
      open(i) { state[i].t = 0; state[i].burst = false; busy = true; }, moved() { busy = true; },
      update(t, dt, p) {
        if (t - sorted > .3 || t < sorted) { sorted = t; busy = true; close = nearest(world.ammo, state, p, 90, MOST); }
        if (!busy) return; busy = false;
        close.forEach((c, k) => {
          const s = state[c.i]; if (s.t >= 0 && s.t < 1.4) { s.t += dt; busy = true; } const o = s.t, freed = o - STRAIN;
          if (freed >= 0 && !s.burst) { s.burst = true; pops.fire(c.x, c.y, c.z, c.yaw, { size: .6, high: .4, color: 0xffb84a, hot: 0xfff0cf }); }
          const strain = o >= 0 && freed < 0 ? o / STRAIN : 0, press = strain ? -.08 * strain : freed >= 0 ? .1 * Math.exp(-freed * 8) * cos(freed * 23) : 0;
          body.compose(at.set(c.x, c.y + (freed >= 0 ? sin(clamp(freed / .22) * PI) * .08 : 0), c.z), q.setFromAxisAngle(UP, c.yaw + sin(t * 70) * strain * .03), size.set(SIZE * (1 - press * .5), SIZE * (1 + press), SIZE * (1 - press * .5)));
          base.setMatrixAt(k, body); lid.setMatrixAt(k, hinged(TIN_HINGE, swing(o, 1.98)));
          // The rounds sink as they jump out.
          const left = freed < 0 ? 1 : clamp(1 - freed / .3); filling.setMatrixAt(k, left ? turn.copy(body).multiply(a.makeScale(1, max(.01, left), 1)) : gone);
        });
        for (const m of [base, lid, filling]) { m.count = close.length; m.instanceMatrix.needsUpdate = true; }
      },
    };
  }
}
