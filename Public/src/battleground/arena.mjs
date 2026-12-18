// Nova Square: the Nova BattleGround map (world units; a fighter is ~5 tall).
// One huge open plaza of stone tiles, a sunken ring road and four streets around it, raised
// lawns with blocky trees, slate walls on every side. North: stairs up to a terrace with the
// Nova crystal. South-west: training yard. South-east: broken stone lot.
//
// The map reacts to fights:
//   slam(pos, r)   real hole in the ground, trees fall, blocks shatter, everything nearby shakes
//   smash(hit, ..) a launched fighter crashing into a tree, block or the walls
// Damage repairs itself after a while so the arena never runs out of cover.
import * as THREE from '/vendor/three/three.module.min.js';
import { mergeGeometries } from '/vendor/three/addons/utils/BufferGeometryUtils.js';
import { makeTextures, crackDecal, shadowSpot, HORIZON } from './textures.mjs?v=3';
import { buildSky } from './sky.mjs?v=7';

const FLOOR = 580;                                   // how far out the walls stand
const PLAZA = 215, RING = 255, STREET = 17, WALK = 13, CURB = 0.6, TILE = 16;
const TER = { x: 92, z: -430, h: 10, stairX: 48, stairZ: -394, steps: 14 };
const YARD = { x: -300, z: 300, w: 117, d: 117 }, LOT = { x: 300, z: 300, r: 82 };
const TAU = Math.PI * 2;
const HOLES = 6, REPAIR = 26;                        // craters kept at once, seconds until things grow back

export const SUN_DIR = new THREE.Vector3(0.52, 0.78, 0.34).normalize();
export { HORIZON };

const c01 = (v) => Math.max(0, Math.min(1, v));
const outBack = (v) => 1 + 2.7 * (v - 1) ** 3 + 1.7 * (v - 1) ** 2;
function rng(seed) { return () => ((seed = (seed * 16807) % 2147483647) / 2147483647); }

const oct = (x, z) => Math.max(Math.abs(x), Math.abs(z), (Math.abs(x) + Math.abs(z)) * Math.SQRT1_2);
const onTerrace = (x, z, pad = 0) => z < TER.z + pad && Math.abs(x) < TER.x + pad;
const onStairs = (x, z, pad = 0) => z < TER.stairZ + pad && z >= TER.z && Math.abs(x) < TER.stairX + pad;
const inYard = (x, z, pad = 0) => Math.abs(x - YARD.x) < YARD.w / 2 + pad && Math.abs(z - YARD.z) < YARD.d / 2 + pad;
const inLot = (x, z, pad = 0) => Math.hypot(x - LOT.x, z - LOT.z) < LOT.r + pad;
const onRoad = (x, z, pad = 0) => { const o = oct(x, z); return o > PLAZA - pad && (o < RING + pad || Math.min(Math.abs(x), Math.abs(z)) < STREET + pad); };
const onLawn = (x, z, pad = 0) => !onRoad(x, z, WALK + pad) && oct(x, z) > PLAZA && !inYard(x, z, 6 + pad) && !inLot(x, z, 4 + pad) && Math.abs(Math.abs(x) - Math.abs(z)) * Math.SQRT1_2 > 6 + pad
  && !onTerrace(x, z, 4 + pad) && !onStairs(x, z, 6 + pad) && Math.hypot(x, z) < FLOOR - 8 - pad;
// solid ground without any damage
function baseY(x, z) {
  if (onTerrace(x, z)) return TER.h;
  if (onStairs(x, z)) return (Math.ceil((TER.stairZ - z) / (TER.stairZ - TER.z) * TER.steps) / TER.steps * TER.h);
  return onRoad(x, z) ? 0 : CURB;
}

// ---------- geometry helpers ----------
const flat = (g) => g.rotateX(-Math.PI / 2);
function planarUV(g, k) {
  const p = g.attributes.position, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) { uv[i * 2] = p.getX(i) * k; uv[i * 2 + 1] = p.getZ(i) * k; }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return g;
}
// hard-edged faces, with the texture projected straight onto each face
function facet(g, k, color) {
  if (g.index) g = g.toNonIndexed();
  g.computeVertexNormals();
  const p = g.attributes.position, n = g.attributes.normal, uv = new Float32Array(p.count * 2), col = new Float32Array(p.count * 3), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const f = i - (i % 3), ax = Math.abs(n.getX(f)), ay = Math.abs(n.getY(f)), az = Math.abs(n.getZ(f)), x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    uv[i * 2] = (ax > ay && ax > az ? z : x) * k; uv[i * 2 + 1] = (ay >= ax && ay >= az ? z : y) * k;
    c.set(0xffffff); if (color) color(c, x, y, z); c.toArray(col, i * 3);
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}
const hash = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
// a lumpy block: boxy but with knocked-in corners, so it looks carved and not like a cube
function chunk(w, h, d, jit, seed) {
  const g = new THREE.BoxGeometry(w, h, d, 2, 2, 2), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const edges = (x !== 0) + (y !== 0) + (z !== 0), k = edges === 3 ? 0.78 : edges === 2 ? 0.94 : 1.06;
    const a = hash(x + seed, y, z), b = hash(x, y + seed, z), c = hash(x, y, z + seed);
    p.setXYZ(i, x * k + (a - 0.5) * w * jit, y * k + (b - 0.5) * h * jit, z * k + (c - 0.5) * d * jit);
  }
  return g;
}

// ---------- breakable things ----------
const UP = new THREE.Vector3(0, 1, 0);
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _ax = new THREE.Vector3(), _e = new THREE.Euler();

// One instanced batch. Every item can wobble, fall over or shatter, then come back later.
class Props {
  constructor(parent, geo, mats, items, o) {
    this.items = items; this.o = o;
    this.im = new THREE.InstancedMesh(geo, mats, items.length);
    const c = new THREE.Color();
    items.forEach((it, i) => {
      Object.assign(it, { P: this, i, st: 'up', t: 0, ang: 0, av: 0, wob: 0, k: 1, dir: 0, y: it.y || 0 });
      this.write(it);
      this.im.setColorAt(i, c.set(it.tint || 0xffffff));
    });
    this.im.castShadow = !!o.shadow; this.im.receiveShadow = !!o.receive;
    if (o.depth) this.im.customDepthMaterial = o.depth;
    this.im.computeBoundingSphere(); this.im.boundingSphere.radius += 26;     // room to fall over
    parent.add(this.im);
  }
  write(it) {
    const tilt = it.ang + (it.wob > 0 ? Math.sin(it.wob * 22) * it.wob * it.wobA : 0);
    _ax.set(Math.cos(it.dir), 0, -Math.sin(it.dir));                          // falls toward (sin dir, cos dir)
    _q.setFromAxisAngle(_ax, tilt).multiply(_q2.setFromAxisAngle(UP, it.rot));
    const s = Math.max(0.0001, it.s * it.k);
    _m.compose(_p.set(it.x, it.y - (it.sink || 0), it.z), _q, _s.set(s, s, s));
    this.im.setMatrixAt(it.i, _m); this.im.instanceMatrix.needsUpdate = true;
  }
}

export function buildMap(scene, low) {
  const R = rng(1337), T = makeTextures(low), time = { value: 0 };
  const group = new THREE.Group(); scene.add(group);
  const lam = (o) => new THREE.MeshLambertMaterial(o);
  const layer = (n) => ({ polygonOffset: true, polygonOffsetFactor: -n, polygonOffsetUnits: -n * 3 });
  const add = (geo, mat, y = 0, cast = false, recv = true) => { const m = new THREE.Mesh(geo, mat); m.position.y = y; m.castShadow = cast; m.receiveShadow = recv; group.add(m); return m; };

  const sky = buildSky(SUN_DIR, low); group.add(sky.mesh);
  let leafPts = null, cloudsOn = true, cloudT = 0; const lampList = [];      // settings: falling leaves, moving clouds

  // ---------- craters cut real holes through every ground layer ----------
  const holes = { value: Array.from({ length: HOLES }, () => new THREE.Vector4(0, 0, 0, 0)) };
  const ground = (o, tile = 0) => {
    const m = lam(o);
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uHoles = holes;
      sh.vertexShader = 'varying vec2 vGp;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n\tvGp = (modelMatrix * vec4(position, 1.0)).xz;');
      sh.fragmentShader = `uniform vec4 uHoles[${HOLES}];\nvarying vec2 vGp;\n` + sh.fragmentShader.replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
	for (int i = 0; i < ${HOLES}; i++) {
		vec2 d = vGp - uHoles[i].xy; float l = length(d);
		if (l < uHoles[i].z * 1.1) {
			float a = atan(d.y, d.x);
			if (l < uHoles[i].z * (0.97 + 0.06 * sin(a * 5.0 + uHoles[i].w) + 0.045 * sin(a * 13.0 - uHoles[i].w))) discard;
		}
	}`).replace('#include <map_fragment>', `#include <map_fragment>
	diffuseColor.rgb *= 0.95 + 0.05 * sin(vGp.x * 0.035 + 1.9 * sin(vGp.y * 0.027)) + 0.04 * sin(vGp.y * 0.061 - vGp.x * 0.023);${tile ? `
	{ vec2 c = floor(vGp / ${tile.toFixed(1)}); float h = fract(sin(dot(c, vec2(12.9898, 78.233))) * 43758.5453); diffuseColor.rgb *= 0.965 + 0.06 * h - 0.14 * step(0.975, h); }` : ''}`);
    };
    m.customProgramCacheKey = () => 'nbg-ground' + tile;
    return m;
  };

  // ---------- roads, plaza, lawns ----------
  const slab = (pts, y0, h) => { const s = new THREE.Shape(); pts.forEach(([x, z], i) => s[i ? 'lineTo' : 'moveTo'](x, -z)); return new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, y0, 0); };
  const octPts = (r) => Array.from({ length: 8 }, (_, i) => { const a = (i + 0.5) / 8 * TAU, k = r / Math.cos(Math.PI / 8); return [Math.sin(a) * k, Math.cos(a) * k]; });
  const octRing = (a, b) => { const A = octPts(a), B = octPts(b), s = new THREE.Shape(), h = new THREE.Path(); B.forEach(([x, z], i) => s[i ? 'lineTo' : 'moveTo'](x, -z)); A.forEach(([x, z], i) => h[i ? 'lineTo' : 'moveTo'](x, -z)); s.holes.push(h); return flat(new THREE.ShapeGeometry(s)); };
  const quarters = (f) => mergeGeometries([0, 1, 2, 3].map((i) => f().rotateY(i * Math.PI / 2)));
  // one corner block between two streets, shrunk by "inset"
  const corner = (inset, out) => {
    const s = STREET + inset, r = RING + inset, t = r * Math.tan(Math.PI / 8), p = [[s, r], [t, r], [r, t], [r, s]], a0 = Math.asin(s / out);
    for (let i = 0; i <= 14; i++) { const a = Math.PI / 2 - a0 - (Math.PI / 2 - 2 * a0) * i / 14; p.push([Math.sin(a) * out, Math.cos(a) * out]); }
    return p;
  };
  {
    add(planarUV(flat(new THREE.CircleGeometry(FLOOR + 24, 64)), 1 / 24), ground({ map: T.asphalt }));
    add(facet(slab(octPts(PLAZA), -0.4, CURB + 0.4), 1 / (TILE * 2)), ground({ map: T.tile }, TILE));
    add(planarUV(octRing(PLAZA - 7, PLAZA + 0.1), 1 / 18), ground({ map: T.concrete, ...layer(1) }), CURB + 0.03);
    add(planarUV(octRing(PLAZA - 8, PLAZA - 7), 1 / 18), ground({ map: T.asphalt, color: 0x9a96a6, ...layer(2) }), CURB + 0.04);
    add(quarters(() => facet(slab(corner(0, FLOOR + 14), -0.4, CURB + 0.4), 1 / 18)), ground({ map: T.concrete }));
    add(quarters(() => planarUV(flat(new THREE.ShapeGeometry(new THREE.Shape(corner(WALK, FLOOR + 14).map(([x, z]) => new THREE.Vector2(x, -z))))), 1 / 20)), ground({ map: T.grass, ...layer(1) }), CURB + 0.04);
    // low stone edge around each lawn
    const edge = [];
    for (let q = 0; q < 4; q++) {
      const p = corner(WALK, FLOOR + 14).slice(0, 5); p.unshift([STREET + WALK, FLOOR - 4]);
      for (let i = 0; i < 5; i++) {
        const [ax, az] = p[i], [bx, bz] = i === 4 ? [FLOOR - 4, STREET + WALK] : p[i + 1], L = Math.hypot(bx - ax, bz - az);
        edge.push(facet(new THREE.BoxGeometry(L + 0.9, 0.55, 0.9).rotateY(-Math.atan2(bz - az, bx - ax)).translate((ax + bx) / 2, CURB + 0.2, (az + bz) / 2).rotateY(q * Math.PI / 2), 1 / 9));
      }
    }
    add(mergeGeometries(edge), ground({ map: T.concrete, vertexColors: true, color: 0xf2f0f2 }));
    // footpath through the middle of every lawn
    add(quarters(() => planarUV(flat(new THREE.PlaneGeometry(13, FLOOR - RING)).translate(0, 0, (FLOOR + RING) / 2), 1 / 18).rotateY(Math.PI / 4)), ground({ map: T.concrete, ...layer(2) }), CURB + 0.06);
    // faded dashes down the streets
    const dash = [];
    for (let k = 0; k < 4; k++) for (let i = 0; i < 16; i++) { const d = RING + 14 + i * 19; if (k === 2 && d > -TER.stairZ - 8) continue; dash.push(flat(new THREE.PlaneGeometry(0.9, 8)).translate(0, 0, d).rotateY(k * Math.PI / 2)); }
    add(planarUV(mergeGeometries(dash), 1 / 9), ground({ map: T.concrete, color: 0xd8d6da, ...layer(2) }), 0.04);
    // eight-point Nova star laid into the plaza, only a shade darker than the tiles
    const pts = [];
    for (let i = 0; i < 8; i++) { const s = new THREE.Shape(), L = i % 2 ? 36 : 62; s.moveTo(0, 0); s.lineTo(6.5, 15.7); s.lineTo(0, L); s.lineTo(-6.5, 15.7); pts.push(flat(new THREE.ShapeGeometry(s)).rotateY(i / 8 * TAU)); }
    add(planarUV(mergeGeometries(pts), 1 / 18), ground({ map: T.concrete, color: 0xbdb7c8, ...layer(2) }), CURB + 0.04);
    add(planarUV(flat(new THREE.PlaneGeometry(YARD.w, YARD.d)).translate(YARD.x, 0, YARD.z), 1 / 16), ground({ map: T.sand, ...layer(3) }), CURB + 0.08);
    add(planarUV(flat(new THREE.CircleGeometry(LOT.r, 9)).translate(LOT.x, 0, LOT.z), 1 / (TILE * 2)), ground({ map: T.tile, ...layer(3) }, TILE), CURB + 0.08);
  }

  const solid = [];                // circles fighters can't walk through: { x, z, r, it? }

  // ---------- terrace, stairs, crystal, boards ----------
  let crystal, halo; const boards = [];
  {
    const depth = FLOOR + 10 + TER.z, geos = [facet(new THREE.BoxGeometry(TER.x * 2, TER.h + 1, depth).translate(0, (TER.h - 1) / 2, TER.z - depth / 2), 1 / (TILE * 2))], trim = [];
    add(geos[0], ground({ map: T.tile }, TILE), 0, true);
    const run = (TER.stairZ - TER.z) / TER.steps;
    for (let i = 0; i < TER.steps; i++) { const h = (i + 1) / TER.steps * TER.h; trim.push(facet(new THREE.BoxGeometry(TER.stairX * 2, h, run + 0.02).translate(0, h / 2, TER.stairZ - (i + 0.5) * run), 1 / 18, (c) => c.multiplyScalar(i % 2 ? 0.94 : 1.04))); }
    for (const s of [-1, 1]) {
      trim.push(facet(new THREE.BoxGeometry(4, TER.h + 2.4, TER.stairZ - TER.z + 4).translate(s * (TER.stairX + 2), (TER.h + 2.4) / 2, (TER.stairZ + TER.z) / 2 + 1), 1 / 18));
      trim.push(facet(new THREE.BoxGeometry(TER.x - TER.stairX - 4, 1.6, 2).translate(s * (TER.x + TER.stairX + 4) / 2, TER.h + 0.8, TER.z - 1), 1 / 18));
    }
    add(mergeGeometries(trim), lam({ map: T.concrete, vertexColors: true }), 0, true);

    const cz = TER.z - 70;
    add(mergeGeometries([facet(new THREE.CylinderGeometry(15, 16.5, 1.6, 8).translate(0, TER.h + 0.8, cz), 1 / 18), facet(new THREE.CylinderGeometry(8, 10, 2.2, 8).translate(0, TER.h + 2.4, cz), 1 / 18)]), lam({ map: T.concrete, vertexColors: true }), 0, true);
    crystal = add(facet(new THREE.OctahedronGeometry(9, 0).scale(1, 2, 1), 1 / 8), lam({ color: 0x8a78ea, emissive: 0x4a32c8 }), TER.h + 29, true, false); crystal.position.z = cz;
    halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: 0x7a5cff, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0.45 }));
    halo.scale.setScalar(66); halo.position.set(0, TER.h + 29, cz); group.add(halo);
    solid.push({ x: 0, z: cz, r: 16 });

    const frame = lam({ color: 0x1c1e26 });
    for (const [x, col, ry] of [[-62, 0x7a56e0, 0.35], [62, 0x3b78d8, -0.35]]) {
      const b = new THREE.Group();
      for (const s of [-1, 1]) { const post = new THREE.Mesh(new THREE.BoxGeometry(1.4, 12, 1.4), frame); post.position.set(s * 10, 6, 0); post.castShadow = true; b.add(post); }
      // the face is a canvas main.mjs draws the scores on (tops.mjs). A glowing edge in the board's colour all the way round
      const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 640; const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; boards.push({ cv, tex });
      const board = new THREE.Mesh(new THREE.BoxGeometry(25, 15.6, 0.8), [frame, frame, frame, frame, new THREE.MeshBasicMaterial({ map: tex }), frame]);
      board.position.set(0, 13.5, 0.6); board.castShadow = true; b.add(board);
      const neon = new THREE.MeshBasicMaterial({ color: col }), bar = (w, h, px, py, pz, m = neon) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.3), m); o.position.set(px, py, pz); b.add(o); return o; };
      bar(25.7, 0.35, 0, 21.48, 1.08); bar(25.7, 0.35, 0, 5.52, 1.08); bar(0.35, 16.3, -12.68, 13.5, 1.08); bar(0.35, 16.3, 12.68, 13.5, 1.08);
      const cap = bar(27.4, 1.3, 0, 22.4, 0.6, frame); cap.scale.z = 5; cap.castShadow = true; bar(27.4, 0.22, 0, 21.8, 1.42);
      b.position.set(x, TER.h, TER.z - 34); b.scale.setScalar(1.6); b.rotation.y = ry; group.add(b);
      for (const s of [-1, 1]) solid.push({ x: x + Math.cos(ry) * s * 16, z: TER.z - 34 - Math.sin(ry) * s * 16, r: 1.9 });
    }
  }
  function glowTex() {
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.3, 'rgba(255,255,255,.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c);
  }

  // ---------- slate walls: tall flat faces at different depths, stepped along the top ----------
  let cliffs;
  {
    const geos = [], base = new THREE.Color();
    for (let tier = 0; tier < 2; tier++) for (let i = 0, N = 46; i < N; i++) {
      const a = (i + tier * 0.5) / N * TAU, north = Math.abs(Math.atan2(Math.sin(a - Math.PI), Math.cos(a - Math.PI))) < 0.3;
      const h = [50 + R() * 34 + (north ? 46 : 0), 84 + R() * 46][tier], dep = 44, rin = FLOOR + tier * 38 + R() * 10, w = TAU * (rin + 8) / N * 1.1;
      base.setHSL(0.615 + R() * 0.02, 0.1 + R() * 0.05, (tier ? 0.78 : 0.74) + R() * 0.2); const bc = base.clone();
      const put = (g, rr, da = 0) => geos.push(facet(g.rotateY(a + da).translate(Math.sin(a) * rr, 0, Math.cos(a) * rr), 1 / 74, (c, x, y) => { c.copy(bc).multiplyScalar(0.72 + 0.36 * c01(y / 80)); }));
      put(new THREE.BoxGeometry(w, h, dep).translate(0, h / 2 - 2, 0), rin + dep / 2, (R() - 0.5) * 0.3);
      if (R() < 0.75) { const h2 = h * (0.35 + R() * 0.4), w2 = w * (0.3 + R() * 0.3); put(new THREE.BoxGeometry(w2, h2, 16).rotateY((R() - 0.5) * 0.5).translate((R() - 0.5) * (w - w2), h2 / 2 - 2, 0), rin + 1.5, 0); }   // buttress
      if (R() < 0.6) { const w2 = w * (0.3 + R() * 0.35); put(new THREE.BoxGeometry(w2, 30, dep * 0.8).translate((R() - 0.5) * (w - w2), h + 9, 0), rin + dep / 2 + 3, 0); }
    }
    cliffs = add(mergeGeometries(geos), lam({ map: T.rock, vertexColors: true }));
  }

  // ---------- arches: one behind the crystal, two closed ones at the street ends ----------
  {
    const geos = [], dark = [];
    for (const [a, s, y] of [[Math.PI, 2.5, TER.h], [Math.PI / 2, 1.6, 0], [-Math.PI / 2, 1.6, 0], [0, 1.6, 0]]) {
      const put = (g) => g.scale(s, s, 1).rotateY(a + Math.PI).translate(Math.sin(a) * (FLOOR - 1), y, Math.cos(a) * (FLOOR - 1));
      const W = 11;
      for (const k of [-1, 1]) geos.push(facet(put(new THREE.BoxGeometry(4.4, 20, 8).translate(k * (W + 2.2), 10, 0)), 1 / 18));
      for (let i = 0; i < 7; i++) { const b = (i + 0.5) / 7 * Math.PI, r = W + 2.4; geos.push(facet(put(new THREE.BoxGeometry(4.8, 6.4, 8.4).rotateZ(b - 0).translate(Math.cos(b) * r, 20 + Math.sin(b) * r, 0)), 1 / 18, (c) => c.multiplyScalar(i % 2 ? 0.92 : 1.05))); }
      const sh = new THREE.Shape(); sh.moveTo(-W, 0); sh.lineTo(W, 0); sh.lineTo(W, 20); sh.absarc(0, 20, W, 0, Math.PI); sh.lineTo(-W, 0);
      dark.push(put(new THREE.ShapeGeometry(sh, 10).translate(0, 0, 1.5)));
      for (const k of [-1, 1]) solid.push({ x: Math.sin(a) * (FLOOR - 2) + Math.cos(a) * k * (W + 2) * s, z: Math.cos(a) * (FLOOR - 2) - Math.sin(a) * k * (W + 2) * s, r: 4 * s });
    }
    add(mergeGeometries(geos), lam({ map: T.concrete, vertexColors: true, color: 0xd6d6de }), 0, true);
    add(mergeGeometries(dark), new THREE.MeshBasicMaterial({ color: 0x0e1117 }), 0, false, false);
  }

  // ---------- wind: bends trees, grass ----------
  const focusV = { value: new THREE.Vector3(0, 0, -20) };          // the player, in camera space
  const wind = (m, bend, key) => {
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uT = time; sh.uniforms.uHoles = holes;
      sh.vertexShader = `uniform float uT;\nuniform vec4 uHoles[${HOLES}];\n` + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
	{
		vec3 o = instanceMatrix[3].xyz; float ss = max(0.0004, dot(instanceMatrix[0].xyz, instanceMatrix[0].xyz));
		float gust = 0.6 + 0.4 * sin(uT * 0.5 + o.x * 0.012 + o.z * 0.009);
		${bend}
		transformed += transpose(mat3(instanceMatrix)) * w / ss;
	}`);
      // trees between the camera and the player turn see-through (screen-door pattern, so no sorting cost)
      if (key === 'tree' && m.isMeshLambertMaterial) {
        sh.uniforms.uFocus = focusV;
        sh.fragmentShader = 'uniform vec3 uFocus;\n' + sh.fragmentShader.replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
	{
		vec3 p = -vViewPosition; float k = dot(p, uFocus) / dot(uFocus, uFocus);
		if (k < 0.97) {
			float off = length(p - uFocus * max(k, 0.0)), see = max(1.0 - smoothstep(3.2, 7.0, off), 1.0 - smoothstep(5.0, 11.0, length(p)));
			vec2 c = floor(mod(gl_FragCoord.xy, 4.0)); float th = fract((c.x * 5.0 + c.y * 7.0 + c.x * c.y * 3.0) / 16.0 + 0.03);
			if (see * 0.9 > th) discard;
		}
	}`);
      }
    };
    m.customProgramCacheKey = () => 'nbg-wind-' + key + (m.isMeshLambertMaterial ? '' : '-depth');
    return m;
  };
  const TREE_BEND = `float y = max(position.y, 0.0) / 18.0; float ph = uT * 1.5 + o.x * 0.05 + o.z * 0.07;
		vec3 w = vec3(0.95 * sin(ph) + 0.45, 0.0, 0.55 * cos(ph * 0.8)) * gust * y * y * 0.7;
		w += vec3(sin(uT * 4.2 + position.x * 1.4 + o.z), sin(uT * 3.6 + position.z * 1.7 + o.x), cos(uT * 4.7 + position.y * 1.2)) * 0.09 * step(9.5, position.y) * gust;`;
  const depthMat = () => wind(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }), TREE_BEND, 'tree');

  // ---------- trees: dark trunks, stacked chunky leaf blocks ----------
  const props = [], boulders = [];
  {
    const trees = [], want = low ? 170 : 340;
    const tryTree = (x, z, gap) => {
      if (!onLawn(x, z, 4)) return;
      for (const t of trees) if ((t.x - x) ** 2 + (t.z - z) ** 2 < gap * gap) return;
      trees.push({ x, z, y: CURB, s: 1.05 + R() * 0.55, rot: R() * TAU, tint: new THREE.Color().setHSL(0.36 + R() * 0.05, 0.12, 0.8 + R() * 0.2) });
    };
    // lines of trees along the streets first, then scattered ones
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (let d = RING + 30; d < FLOOR - 20; d += 33) { tryTree(sx * (STREET + 24 + R() * 4), sz * d, 22); tryTree(sx * d, sz * (STREET + 24 + R() * 4), 22); }
    for (let i = 0; i < 92; i++) { const a = i / 92 * TAU, k = (RING + 25 + R() * 5) / oct(Math.sin(a), Math.cos(a)); tryTree(Math.sin(a) * k, Math.cos(a) * k, 24); }
    for (let i = 0; i < 9000 && trees.length < want; i++) { const a = R() * TAU, r = RING + 25 + Math.sqrt(R()) * (FLOOR - RING - 38); tryTree(Math.sin(a) * r, Math.cos(a) * r, 17); }

    const makeTree = (v) => {
      const limb = (r0, r1, L, tilt, turn, y) => new THREE.CylinderGeometry(r0, r1, L, 5).translate(0, L / 2, 0).rotateZ(tilt).rotateY(turn).translate(0, y, 0);
      const bark = facet(mergeGeometries([new THREE.CylinderGeometry(0.75, 1.25, 9.4, 6).translate(0, 4.7, 0), limb(0.36, 0.6, 6, 0.75, v, 8), limb(0.36, 0.6, 5.6, -0.8, v + 0.9, 7.6), limb(0.3, 0.5, 5, 0.65, v + 2.4, 8.4), new THREE.ConeGeometry(2.1, 1.8, 6).translate(0, 0.7, 0)]), 1 / 4, (c, x, y) => c.multiplyScalar(0.65 + 0.35 * c01(y / 6)));
      const B = [[[0, 14.6, 0, 10.5, 6, 9.6], [5.4, 12.2, 1.6, 7.4, 5, 7], [-5, 12.6, 2.4, 7.6, 5, 7.4], [0.8, 12.4, -5.4, 8, 4.8, 6.4], [1, 18.2, 0.6, 7, 4, 6.6]],
        [[0.6, 13.6, 0.4, 11, 6.4, 10], [4.6, 16.8, -1.6, 7.4, 4.8, 7.4], [-4.8, 15.8, 1.4, 7.4, 5.2, 7.2], [-2, 12, -5.2, 7, 4.4, 6], [3.4, 11.8, 5, 7, 4.4, 5.8]],
        [[0, 13.2, 0, 9.6, 5.6, 10.4], [-0.6, 17.4, 0.4, 8.6, 5.2, 8], [5.4, 13.6, -2, 6.6, 5, 6.8], [-5.2, 13, -1.4, 6.8, 5, 6.6], [0.6, 12.4, 5.4, 7, 4.6, 5.6]]][v];
      const leaves = mergeGeometries(B.map(([x, y, z, w, h, d], i) => {
        const g = new THREE.BoxGeometry(w, h, d, 1, 1, 1), p = g.attributes.position;       // a box with every corner pushed in or out a little
        for (let k = 0; k < p.count; k++) { const a = p.getX(k), b = p.getY(k), c = p.getZ(k), up = b > 0 ? 0.8 : 0.92; p.setXYZ(k, a * up * (0.84 + 0.3 * hash(a + i, b, c + v)), b * (0.84 + 0.36 * hash(a, b + i, c + v)), c * up * (0.84 + 0.3 * hash(a + v, b, c + i))); }
        return facet(g.rotateY(i * 1.3 + v).rotateZ((hash(i, v, 3) - 0.5) * 0.3).translate(x, y, z), 1 / 11, (c, _x, yy) => c.multiplyScalar(0.6 + 0.5 * c01((yy - y) / h + 0.5)));
      }));
      return mergeGeometries([bark, leaves], true);
    };
    const mats = [wind(lam({ map: T.bark, vertexColors: true }), TREE_BEND, 'tree'), wind(lam({ map: T.leaf, vertexColors: true }), TREE_BEND, 'tree')], depth = depthMat();
    const geo = [0, 1, 2].map(makeTree);
    // split around the circle so trees behind the camera cost nothing
    const SECT = 15, o = { kind: 'fall', tall: 19, shadow: true, depth, leaves: true, receive: !low };
    for (let s = 0; s < SECT; s++) {
      const items = trees.filter((t) => Math.floor((Math.atan2(t.x, t.z) / TAU + 0.5) * SECT) % SECT === s);
      if (items.length) props.push(new Props(group, geo[s % 3], mats, items, o));
    }
    for (const t of trees) { t.c = { x: t.x, z: t.z, r: 1.3 * t.s, it: t, tree: true }; solid.push(t.c); }
    spots(trees.map((t) => [t.x, t.z, 9.5 * t.s]));
  }
  function spots(list) {
    const im = new THREE.InstancedMesh(flat(new THREE.PlaneGeometry(2, 2)), new THREE.MeshBasicMaterial({ map: shadowSpot(), transparent: true, depthWrite: false, ...layer(6) }), list.length);
    list.forEach(([x, z, r], i) => im.setMatrixAt(i, _m.compose(_p.set(x, CURB + 0.12, z), _q.identity(), _s.set(r, 1, r))));
    group.add(im);
  }

  // ---------- broken stone blocks ----------
  {
    const list = [], put = (x, z, s) => {
      if (onRoad(x, z, s + 2) || solid.some((c) => (c.x - x) ** 2 + (c.z - z) ** 2 < (c.r + s + 3) ** 2)) return;
      const b = { x, z, s, y: CURB + s * 0.4, rot: R() * TAU, tint: new THREE.Color().setHSL(0.7, 0.03, 0.82 + R() * 0.16) };
      b.c = { x, z, r: s * 0.95, it: b }; solid.push(b.c); list.push(b);
    };
    for (let i = 0; i < 400 && list.length < 26; i++) { const a = R() * TAU, r = Math.sqrt(R()) * (LOT.r - 8); put(LOT.x + Math.sin(a) * r, LOT.z + Math.cos(a) * r, 3.5 + R() * R() * 9); }
    for (const [x, z, s] of [[-165, -110, 6], [-176, -97, 3.4], [158, 130, 6.5], [171, 112, 3.8], [-126, 164, 5], [134, -156, 5.5], [-188, 40, 4], [190, -36, 4.5]]) put(x, z, s);      // a little cover at the plaza's edge
    const g = facet(mergeGeometries([chunk(2, 1.5, 1.8, 0.07, 5), chunk(1.3, 0.8, 1.2, 0.07, 8).rotateY(0.6).rotateZ(0.35).translate(0.95, -0.35, 0.6), chunk(0.7, 0.5, 0.8, 0.07, 12).rotateY(1.2).translate(-1, -0.5, 0.7)]), 0.3, (c, x, y) => c.multiplyScalar(0.7 + 0.32 * c01(y + 0.6)));
    props.push(new Props(group, g, lam({ map: T.concrete, vertexColors: true }), list, { kind: 'shatter', shadow: true, receive: true }));
    boulders.push(...list); spots(list.map((b) => [b.x, b.z, b.s * 1.7]));
  }

  // ---------- fence, lamp posts, benches (also breakable) ----------
  {
    const fence = [], L = 13;
    for (const s of [-1, 1]) for (let k = -YARD.w / 2 + L / 2; k < YARD.w / 2; k += L) {
      if (!(s < 0 && Math.abs(k) < 8)) fence.push({ x: YARD.x + k, z: YARD.z + s * YARD.d / 2, y: CURB, s: 1, rot: 0 });
      if (!(s > 0 && Math.abs(k) < 8)) fence.push({ x: YARD.x + s * YARD.w / 2, z: YARD.z + k, y: CURB, s: 1, rot: Math.PI / 2 });
    }
    const wood = facet(mergeGeometries([new THREE.BoxGeometry(0.9, 4.4, 0.9).translate(-6, 2.2, 0), new THREE.BoxGeometry(0.9, 4.4, 0.9).translate(6, 2.2, 0), new THREE.BoxGeometry(13, 0.6, 0.4).translate(0, 3.3, 0), new THREE.BoxGeometry(13, 0.6, 0.4).translate(0, 1.7, 0)]), 1 / 4);
    props.push(new Props(group, wood, lam({ map: T.bark, color: 0xffe2c0 }), fence, { kind: 'fall', tall: 4, shadow: true, receive: true, light: true }));

    const free = (x, z, r) => !solid.some((c) => (c.x - x) ** 2 + (c.z - z) ** 2 < (c.r + r) ** 2);
    const lamps = lampList, benches = [];
    for (let i = 0; i < 32; i++) {
      const a = (i + 0.5) / 32 * TAU, k = (PLAZA - 3.4) / oct(Math.sin(a), Math.cos(a)), x = Math.sin(a) * k, z = Math.cos(a) * k;
      if (!free(x, z, 3)) continue;
      const l = { x, z, y: CURB, s: 1, rot: a }; l.c = { x, z, r: 0.7, it: l }; solid.push(l.c); lamps.push(l);
    }
    for (let q = 0; q < 4; q++) for (const d of [290, 336, 382, 428, 474, 520]) for (const s of [-1, 1]) {
      const a = q * Math.PI / 2, lx = s * (STREET + 5), x = Math.cos(a) * lx + Math.sin(a) * d, z = -Math.sin(a) * lx + Math.cos(a) * d;
      if (onTerrace(x, z, 4) || onStairs(x, z, 12) || !free(x, z, 3)) continue;
      const b = { x, z, y: CURB, s: 1, rot: a + (s > 0 ? -1 : 1) * Math.PI / 2 }; b.c = { x, z, r: 1.6, it: b, low: true }; solid.push(b.c); benches.push(b);
    }
    const metal = facet(mergeGeometries([new THREE.BoxGeometry(1.5, 1, 1.5).translate(0, 0.5, 0), new THREE.BoxGeometry(0.5, 13, 0.5).translate(0, 7, 0), new THREE.BoxGeometry(1.9, 0.4, 1.9).translate(0, 15.2, 0)]), 1 / 6);
    const bulb = facet(new THREE.BoxGeometry(1.3, 1.5, 1.3).translate(0, 14.2, 0), 1);
    props.push(new Props(group, mergeGeometries([metal, bulb], true), [lam({ color: 0x2a2d35 }), new THREE.MeshBasicMaterial({ color: 0xe6e2f4 })], lamps, { kind: 'fall', tall: 15, shadow: true }));
    const bench = facet(mergeGeometries([new THREE.BoxGeometry(7, 0.35, 2).translate(0, 1.7, 0), new THREE.BoxGeometry(7, 1.3, 0.35).rotateX(-0.2).translate(0, 2.9, -1), new THREE.BoxGeometry(0.5, 1.7, 1.8).translate(-2.8, 0.85, 0), new THREE.BoxGeometry(0.5, 1.7, 1.8).translate(2.8, 0.85, 0)]), 1 / 4);
    props.push(new Props(group, bench, lam({ map: T.bark, color: 0xe8b48c }), benches, { kind: 'shatter', shadow: true, receive: true }));
  }

  // ---------- leaves drifting on the wind around the player ----------
  const drift = { uT: time, uC: { value: new THREE.Vector3() } };
  if (!low) {
    const N = 60, p = new Float32Array(N * 3); for (let i = 0; i < p.length; i++) p[i] = Math.random() * 120;
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    const pts = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: drift, transparent: true, depthWrite: false,
      vertexShader: `uniform float uT; uniform vec3 uC; varying float vR; varying float vF;
        void main() { float h = position.x * 0.37 + position.z; vec3 q = position + vec3(uT * 5.0 + 3.0 * sin(uT * 0.7 + h), -uT * 2.4, uT * 1.6 + 3.0 * cos(uT * 0.6 + h));
          q.xz = mod(q.xz - uC.xz + 60.0, 120.0) - 60.0 + uC.xz; q.y = mod(q.y, 34.0);
          vR = uT * 2.5 + h; vF = min(1.0, q.y * 0.4) * step(0.0, 1.0); vec4 m = viewMatrix * vec4(q, 1.0); gl_PointSize = clamp(260.0 / -m.z, 1.0, 16.0); gl_Position = projectionMatrix * m; }`,
      fragmentShader: `varying float vR; varying float vF; void main() { vec2 p = gl_PointCoord - 0.5; float c = cos(vR), s = sin(vR); p = mat2(c, -s, s, c) * p; p.y *= 1.6 + sin(vR * 1.7);
          if (abs(p.x) + abs(p.y) > 0.42) discard; gl_FragColor = vec4(mix(vec3(0.30, 0.47, 0.16), vec3(0.55, 0.60, 0.22), fract(vR * 0.1)), vF * 0.95); }` }));
    pts.frustumCulled = false; group.add(pts); leafPts = pts;
  }

  // ---------- craters ----------
  const craters = [];
  {
    // bowl: 1 unit wide, shaped down to -1 in the middle (scaled per crater)
    const bowl = flat(new THREE.RingGeometry(0.001, 1.14, 22, 6)), p = bowl.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i), r = Math.hypot(x, z), j = r > 0.1 && r < 0.95 ? (hash(x, r, z) - 0.5) * 0.16 : 0;
      p.setY(i, r < 1 ? -(1 - r * r) + j : 0);
    }
    const bg = facet(bowl, 1.1, (c, x, y, z) => c.multiplyScalar(0.36 + 0.64 * c01(Math.hypot(x, z))));
    const rim = [];
    for (let i = 0; i < 15; i++) {
      const a = i / 15 * TAU + R() * 0.2, w = 0.3 + R() * 0.2;
      rim.push(facet(chunk(w, 0.13 + R() * 0.07, 0.3 + R() * 0.16, 0.12, i).rotateX(-(0.35 + R() * 0.55)).translate(0, 0.07 + R() * 0.05, 1.06 + R() * 0.12).rotateY(a), 1.3));
      if (i % 2) rim.push(facet(chunk(0.1, 0.09, 0.1, 0.3, i + 30).translate(0, 0.04, 1.38 + R() * 0.4).rotateY(a + 0.2), 1.3));
    }
    const rimG = mergeGeometries(rim), bowlM = lam({ map: T.dirt, vertexColors: true }), rimM = lam({ map: T.concrete, color: 0xe4e2e6 });
    for (let i = 0; i < HOLES; i++) {
      const g = new THREE.Group(), b = new THREE.Mesh(bg, bowlM), r = new THREE.Mesh(rimG, rimM);
      b.receiveShadow = r.receiveShadow = r.castShadow = true; g.add(b, r); g.visible = false; group.add(g);
      craters.push({ g, b, r, x: 0, z: 0, R: 0, dep: 0, k: 0, t: 0, life: 0 });
    }
  }
  function dentY(x, z) {
    let y = 0;
    for (const c of craters) if (c.life > 0) { const d2 = ((x - c.x) ** 2 + (z - c.z) ** 2) / (c.R * c.R); if (d2 < 1) y = Math.min(y, -c.dep * c.k * (1 - d2)); }
    return y;
  }
  function addCrater(x, z, r) {
    let c = craters.find((k) => k.life > 1 && Math.hypot(k.x - x, k.z - z) < k.R * 0.8);
    if (c) { c.R = Math.min(13, Math.max(c.R, r) * 1.14); x = c.x; z = c.z; }             // same spot again: the hole gets bigger
    else { c = craters.reduce((o, k) => (k.life < o.life ? k : o)); c.R = r; c.g.rotation.y = Math.random() * TAU; }
    c.x = x; c.z = z; c.dep = c.R * 0.2; c.t = 0; c.life = REPAIR + 4; c.g.visible = true;
  }

  // ---------- flying rock chunks + leaf bursts ----------
  const NC = low ? 24 : 60, NL = low ? 40 : 130;
  const rocks = new THREE.InstancedMesh(facet(chunk(1, 0.7, 0.9, 0.06, 2), 0.5), lam({ map: T.concrete, color: 0xd9d7dc }), NC), bits = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.75, 0.5), lam({ color: 0xffffff, side: THREE.DoubleSide, emissive: 0x16240f }), NL);
  const mk = (n) => Array.from({ length: n }, () => ({ p: new THREE.Vector3(), v: new THREE.Vector3(), r: new THREE.Euler(), w: new THREE.Vector3(), s: 0, life: 0, g: 0 }));
  const rockD = mk(NC), leafD = mk(NL); let ri = 0, li = 0, rockOn = false, leafOn = false;
  { const c = new THREE.Color(); for (let i = 0; i < NL; i++) bits.setColorAt(i, c.setHSL(0.24 + Math.random() * 0.08, 0.5, 0.3 + Math.random() * 0.14)); }
  for (const m of [rocks, bits]) { m.frustumCulled = false; m.count = 0; group.add(m); } rocks.castShadow = true;
  function throwRocks(x, y, z, n, speed, size, dx = 0, dz = 0) {
    if (low) n = Math.ceil(n / 2);
    for (let k = 0; k < n; k++) {
      const d = rockD[ri++ % NC], a = Math.random() * TAU, sp = speed * (0.4 + Math.random() * 0.8);
      d.p.set(x + Math.cos(a) * size, y + Math.random() * size, z + Math.sin(a) * size);
      d.v.set(Math.cos(a) * sp + dx * speed, sp * (0.7 + Math.random()), Math.sin(a) * sp + dz * speed);
      d.w.set(Math.random() * 14 - 7, Math.random() * 14 - 7, 0); d.r.set(Math.random() * 6, Math.random() * 6, 0);
      d.s = size * (0.25 + Math.random() * Math.random() * 0.8); d.life = 5 + Math.random() * 3;
    }
    rocks.count = NC; rockOn = true;
  }
  function leafBurst(x, y, z, n, spread) {
    if (low) n = Math.ceil(n / 3);
    for (let k = 0; k < n; k++) {
      const d = leafD[li++ % NL], a = Math.random() * TAU, r = Math.random() * spread;
      d.p.set(x + Math.cos(a) * r, y + (Math.random() - 0.5) * spread, z + Math.sin(a) * r);
      d.v.set(Math.cos(a) * (4 + Math.random() * 12), 3 + Math.random() * 10, Math.sin(a) * (4 + Math.random() * 12)); d.w.set(Math.random() * 8 - 4, Math.random() * 8 - 4, 0);
      d.r.set(Math.random() * 6, Math.random() * 6, 0); d.s = 0.8 + Math.random() * 0.8; d.life = 2.6 + Math.random() * 2.4;
    }
    bits.count = NL; leafOn = true;
  }

  // ---------- cracks left on the cliffs ----------
  const decals = Array.from({ length: 4 }, () => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: crackDecal.t || (crackDecal.t = crackDecal()), transparent: true, depthWrite: false, ...layer(8) })); m.visible = false; m.t = 0; group.add(m); return m; });
  let di = 0;
  const ray = new THREE.Raycaster();

  // ---------- breaking things ----------
  const active = new Set();
  function wobble(it, a) { if (it.st === 'up') { it.wob = 1; it.wobA = a; active.add(it); } }
  function knock(it, dir, power) {
    if (it.st !== 'up' || it.fixed) return;
    if (it.P.o.big) { hitBig(it, dir, power); return; }
    if (it.P.o.kind === 'shatter') {
      it.st = 'gone'; it.t = 0; it.k = 0; it.P.write(it);
      throwRocks(it.x, 0.5, it.z, 8 + it.s * 1.6, 20 + power * 8, it.s * 0.5, Math.sin(dir) * 0.5, Math.cos(dir) * 0.5);
      if (fx) fx.big.dust(_v.set(it.x, 0, it.z), 8, it.s, 9, 3 + it.s * 0.8);
    } else {
      it.st = 'fall'; it.t = 0; it.ang = 0.04; it.av = 0.7 + power * 0.8; it.dir = dir; it.wob = 0;
      if (it.P.o.leaves) leafBurst(it.x, 12 * it.s, it.z, 26, 6);
    }
    active.add(it);
  }
  const _v = new THREE.Vector3();
  let fx = null, shakeCb = null, soundCb = null;
  // something huge (the Christmas tree) takes one really big hit, or two or three smaller ones close together. It falls slowly and looks after its own pieces
  function hitBig(it, dir, power) {
    const o = it.P.o, t = time.value; if (t - it.hurtAt < 0.25) return; if (t - it.hurtAt > 14) it.hurt = 0;
    it.hurtAt = t; it.hurt += power; it.dir = dir; active.add(it);
    if (it.hurt >= 1) { it.st = 'fall'; it.t = 0; it.ang = 0.02; it.av = 0.12; it.wob = 0; it.hit = false; it.hurt = 0; o.fell(it); } else { it.wob = 1; it.wobA = 0.06 + 0.12 * power; o.shook(it, power); }
  }
  function stepBig(it, dt) {
    const o = it.P.o; it.t += dt; if (it.wob > 0) { it.wob -= dt * 0.7; if (it.wob <= 0) { it.wob = 0; if (it.st === 'up') active.delete(it); } }
    if (it.st === 'fall') {
      it.av += Math.sin(it.ang + 0.12) * 2.1 * dt; it.ang += it.av * dt;
      if (it.ang > o.end) { it.ang = o.end; if (!it.hit) { it.hit = true; o.landed(it); } if (it.av > 0.5) it.av *= -0.16; else { it.st = 'down'; it.t = 0; } }
    } else if (it.st === 'down') { if (it.t > REPAIR) { if (it.k === 1) o.going(it); it.k = Math.max(0, it.k - dt * 1.4); if (it.k === 0) { it.st = 'gone'; it.t = 0; it.ang = 0; it.av = 0; } } }
    else if (it.st === 'gone') { if (it.t > 1.2) { it.st = 'grow'; it.t = 0; o.back(it); } }
    else if (it.st === 'grow') { const u = Math.min(1, it.t / 1.3); it.k = Math.max(0, outBack(u)); if (u === 1) { it.k = 1; it.st = 'up'; active.delete(it); } }
    o.write(it);
  }

  function stepProp(it, dt) {
    if (it.P.o.big) { stepBig(it, dt); return; }
    const o = it.P.o; it.t += dt;
    if (it.wob > 0) { it.wob -= dt * 0.9; if (it.wob <= 0) { it.wob = 0; if (it.st === 'up') active.delete(it); } }
    if (it.st === 'fall') {
      it.av += Math.sin(it.ang + 0.1) * (o.tall > 10 ? 3.6 : 9) * dt; it.ang += it.av * dt;
      const end = o.leaves ? 1.36 : 1.5;
      if (it.ang > end) {
        it.ang = end;
        if (it.av > 0.7) {
          if (!it.hit && fx) {
            const L = o.tall * it.s * 0.75, x = it.x + Math.sin(it.dir) * L, z = it.z + Math.cos(it.dir) * L;
            if (o.leaves) { leafBurst(x, 3, z, 30, 7); fx.big.dust(_v.set(x, 0, z), 7, 5, 8, 5); if (shakeCb) shakeCb(x, z, 0.5); }
          }
          it.hit = true; it.av *= -0.22;
        } else { it.st = 'down'; it.t = 0; }
      }
    } else if (it.st === 'down') {
      if (it.t > REPAIR) { it.k = Math.max(0, it.k - dt * 1.6); if (it.k === 0) { it.st = 'gone'; it.t = REPAIR; it.ang = 0; it.hit = false; } }
    } else if (it.st === 'gone') {
      if (it.t > REPAIR + 1) { it.st = 'grow'; it.t = 0; }
    } else if (it.st === 'grow') {
      const u = Math.min(1, it.t / 0.9); it.k = Math.max(0, outBack(u));
      if (u === 1) { it.k = 1; it.st = 'up'; active.delete(it); }
    }
    it.P.write(it);
  }

  // whole = shake and break everything but leave the floor in one piece
  function slam(pos, r = 6.4, power = 1, whole = false) {
    const { x, z } = pos, hard = onTerrace(x, z, r) || onStairs(x, z, r);
    if (!hard && !whole && Math.hypot(x, z) < FLOOR - r) addCrater(x, z, r);
    throwRocks(x, baseY(x, z) + 0.5, z, 14, 24 * power, r * 0.2);
    for (const P of props) for (const it of P.items) {
      const dx = it.x - x, dz = it.z - z, d = Math.hypot(dx, dz) - it.s * (P.o.kind === 'shatter' ? 0.9 : 0);
      if (P.o.big) { if (d - P.o.r < r * 1.9 * power) knock(it, Math.atan2(dx, dz), Math.min(1.2, r * power / 4.5)); continue; }
      if (d < r * 1.9 * power) knock(it, Math.atan2(dx, dz), 1 - d / (r * 2.4));
      else if (d < r * 8 && P.o.kind === 'fall') { wobble(it, 0.16 * (1 - d / (r * 8))); if (P.o.leaves && d < r * 4.5) leafBurst(it.x, 12 * it.s, it.z, 7, 5); }
    }
  }

  // a launched fighter hit something solid. returns what it was
  function smash(hit, e, speed) {
    const a = Math.atan2(e.vel.x, e.vel.z), y = e.pos.y + 2.6;
    if (hit === 'cliff') {
      const l = Math.hypot(e.pos.x, e.pos.z) || 1, nx = e.pos.x / l, nz = e.pos.z / l;
      ray.set(_v.set(nx * (FLOOR - 16), y, nz * (FLOOR - 16)), _ax.set(nx, 0, nz)); ray.far = 60;
      const h = ray.intersectObject(cliffs)[0], p = h ? h.point : new THREE.Vector3(nx * FLOOR, y, nz * FLOOR);
      const d = decals[di++ % decals.length]; d.position.copy(p).addScaledVector(_ax, -0.35); d.lookAt(d.position.x - nx * 9, d.position.y, d.position.z - nz * 9);
      d.rotateZ(Math.random() * 6); d.scale.setScalar(13 + speed * 0.12); d.t = REPAIR; d.visible = true;
      throwRocks(p.x - nx * 2, p.y, p.z - nz * 2, 16, 17, 1.7, -nx * 0.7, -nz * 0.7);
      if (fx) { fx.big.dust(_v.set(p.x - nx * 3, 0, p.z - nz * 3), 10, 4, 10, 5); fx.burst(_v.copy(p), 18, 18, 0xe8e4f5); }
    } else if (hit.it) {
      knock(hit.it, a, hit.it.P && hit.it.P.o.big ? speed / 42 : 1);
      if (fx) fx.burst(_v.set(hit.x, y, hit.z), 14, 16, 0xe8e4f5);
    } else return null;
    return hit;
  }

  return {
    group, spawn: [0, 60], dummySpots: [[-15, 26], [15, 26]], size: FLOOR, boards, statueAt: { x: 0, y: TER.h, z: TER.z - 24 }, addSolid(x, z, r) { const c = { x, z, r }; solid.push(c); return c; },
    // one big thing that can be knocked over. o: x, z, r (how wide it is to walk into), top (how high that goes), end (how far it tips), write(it), and shook / fell / landed / going / back to dress it up
    addBig(o) { const it = { x: o.x, z: o.z, s: 1, st: 'up', t: 0, ang: 0, av: 0, wob: 0, wobA: 0, k: 1, dir: 0, hurt: 0, hurtAt: -99 }; it.P = { o: { kind: 'fall', big: true, ...o }, items: [it], write: o.write }; it.c = { x: o.x, z: o.z, r: o.r, it, top: o.top }; solid.push(it.c); props.push(it.P); return it; },
    // it lands on things: everything near these points breaks
    crush(pts, r, not) { for (const P of props) for (const it of P.items) if (it !== not && !P.o.big) for (const p of pts) if (Math.hypot(it.x - p.x, it.z - p.z) < r + it.s) { knock(it, Math.atan2(it.x - p.x, it.z - p.z), 0.8); break; } },
    // a heavy punch into something big
    bash(p, yaw, power) { for (const P of props) if (P.o.big) for (const it of P.items) { const dx = it.x - p.x, dz = it.z - p.z, d = Math.hypot(dx, dz); if (d - P.o.r < 5 && (dx * Math.sin(yaw) + dz * Math.cos(yaw)) / d > 0.5) knock(it, yaw, power); } },
    leafBurst, throwRocks, get fx() { return fx; }, shake(x, z, v) { if (shakeCb) shakeCb(x, z, v); }, sound(n, v, r, p) { if (soundCb) soundCb(n, v, r, p); }, set onSound(f) { soundCb = f; }, get lamps() { return lampList; }, seasonSky(n, d, c) { sky.season(n, d, c); },
    set dim(v) { sky.dim = v; }, riftSky(v, pull) { sky.rift(v, pull); }, seaSky(v) { sky.sea(v); }, forestSky(v) { sky.forest(v); }, set leaves(v) { if (leafPts) leafPts.visible = v; }, set clouds(v) { cloudsOn = v; }, set fx(v) { fx = v; }, set onShake(f) { shakeCb = f; },
    baseY, groundY: (x, z) => baseY(x, z) + dentY(x, z), slam, smash,
    // nudge everything near a hard hit
    rattle(pos, r) { for (const P of props) if (P.o.kind === 'fall') for (const it of P.items) { const d = Math.hypot(it.x - pos.x, it.z - pos.z) - (P.o.big ? P.o.r : 0); if (d < r) wobble(it, 0.07 * (1 - d / r)); } },
    // the closest thing you could put somebody's back against, within r. tree = only trees
    near(p, r, tree) {
      let best = null, bd = r; for (const c of solid) { if (c.low || (c.it && c.it.st !== 'up') || (tree && !c.tree)) continue; const d = Math.hypot(c.x - p.x, c.z - p.z) - c.r; if (d < bd) { bd = d; best = c; } }
      const l = Math.hypot(p.x, p.z) || 1; if (!tree && FLOOR - l < bd) best = { x: p.x / l * FLOOR, z: p.z / l * FLOOR, r: 2, cliff: true }; return best;
    },
    // push a fighter out of trees/rocks and keep them in the crater. Returns what they hit, if anything
    collide(p, rad = 1) {
      let hit = null;
      for (const c of solid) {
        if ((c.it && c.it.st !== 'up') || (c.top && p.y > c.top)) continue;
        const dx = p.x - c.x, dz = p.z - c.z, rr = c.r + rad, d2 = dx * dx + dz * dz;
        if (d2 < rr * rr && d2 > 1e-6) { const d = Math.sqrt(d2), k = (rr - d) / d; p.x += dx * k; p.z += dz * k; hit = c; }
      }
      if (p.y < TER.h - 1.5 && onTerrace(p.x, p.z, rad) && !(Math.abs(p.x) < TER.stairX && p.y > TER.h - 2.5)) {
        const dz = TER.z + rad - p.z, dx = TER.x + rad - Math.abs(p.x);
        if (dz < dx) p.z += dz; else p.x += Math.sign(p.x) * dx;
        hit = hit || 'ledge';
      } else if (p.y < TER.h + 2 && p.z < TER.stairZ + 3 && p.z > TER.z && Math.abs(p.x) > TER.stairX - rad && Math.abs(p.x) < TER.stairX + 4 + rad) {
        p.x = Math.sign(p.x) * (Math.abs(p.x) < TER.stairX + 2 ? TER.stairX - rad : TER.stairX + 4 + rad);      // the walls beside the stairs
      }
      const r = Math.hypot(p.x, p.z), max = FLOOR - 3;
      if (r > max) { p.x *= max / r; p.z *= max / r; hit = 'cliff'; }
      return hit;
    },
    // keep the camera out of the cliffs and above the ground
    clampCamera(p) { const r = Math.hypot(p.x, p.z), max = FLOOR - 1.5; if (r > max) { p.x *= max / r; p.z *= max / r; } p.y = Math.max(p.y, baseY(p.x, p.z) + 0.6); },
    // call after the camera has moved
    see(camera, p) { camera.updateMatrixWorld(); focusV.value.set(p.x, p.y + 3, p.z).applyMatrix4(camera.matrixWorldInverse); },
    update(dt, focus) {
      time.value += dt;
      const t = time.value;
      crystal.rotation.y += dt * 0.6; crystal.position.y = halo.position.y = TER.h + 29 + Math.sin(t * 1.4) * 0.9;
      halo.material.opacity = 0.4 + 0.1 * Math.sin(t * 2.1);
      if (cloudsOn) cloudT = t; sky.update(cloudT, focus);
      if (focus) { drift.uC.value.copy(focus); }
      for (const it of active) stepProp(it, dt);
      craters.forEach((c, i) => {
        const h = holes.value[i];
        if (c.life <= 0) return;
        c.t += dt; c.life -= dt;
        if (c.life <= 0) { c.g.visible = false; h.z = 0; return; }
        c.k = c.life < 3 ? c.life / 3 : c.t < 0.14 ? 0.6 + 0.4 * c.t / 0.14 : 1;
        const wide = c.R * Math.min(1, c.k * 2.5);
        h.set(c.x, c.z, wide, i * 2.1);
        c.g.position.set(c.x, baseY(c.x, c.z) - 0.03, c.z);
        c.b.scale.set(wide, Math.max(0.001, c.dep * c.k), wide); c.r.scale.set(wide, c.R * 0.6 * Math.max(0.001, c.k), wide);
      });
      if (rockOn) {
        rockOn = false;
        rockD.forEach((d, i) => {
          if (d.life > 0) {
            rockOn = true; d.life -= dt; d.v.y -= 62 * dt; d.p.addScaledVector(d.v, dt);
            const g = baseY(d.p.x, d.p.z) + dentY(d.p.x, d.p.z) + d.s * 0.35;
            if (d.p.y < g) { d.p.y = g; d.v.y *= -0.32; if (Math.abs(d.v.y) < 2) d.v.y = 0; d.v.x *= 0.62; d.v.z *= 0.62; d.w.multiplyScalar(0.5); }
            d.r.x += d.w.x * dt; d.r.y += d.w.y * dt;
          }
          const s = d.life > 0 ? d.s * Math.min(1, d.life * 1.5) : 0;
          rocks.setMatrixAt(i, _m.compose(d.p, _q.setFromEuler(d.r), _s.set(s, s, s)));
        });
        rocks.instanceMatrix.needsUpdate = true; if (!rockOn) rocks.count = 0;
      }
      if (leafOn) {
        leafOn = false; const dr = Math.exp(-dt * 2.2);
        leafD.forEach((d, i) => {
          if (d.life > 0) {
            leafOn = true; d.life -= dt; d.v.x = d.v.x * dr + dt * 5; d.v.z *= dr; d.v.y = Math.max(-5.5, d.v.y - 16 * dt); d.p.addScaledVector(d.v, dt);
            if (d.p.y < 0.75) { d.p.y = 0.75; d.v.set(0, 0, 0); d.w.set(0, 0, 0); } else { d.p.x += Math.sin(t * 4 + i) * dt * 2.4; d.r.x += d.w.x * dt; d.r.y += d.w.y * dt; }
          }
          const s = d.life > 0 ? d.s * Math.min(1, d.life * 2) : 0;
          bits.setMatrixAt(i, _m.compose(d.p, _q.setFromEuler(d.r), _s.set(s, s, s)));
        });
        bits.instanceMatrix.needsUpdate = true; if (!leafOn) bits.count = 0;
      }
      for (const d of decals) if (d.visible) { d.t -= dt; d.material.opacity = Math.min(1, d.t); if (d.t <= 0) d.visible = false; }
    },
  };
}
