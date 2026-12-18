// The big Christmas tree in Nova Square. Two halves: the stump in its planter with the presents round it, and the tree itself,
// which turns on the stump. The map decides when it goes over (addBig in arena.mjs); this file is what it looks like while it does:
//   shook   a hit it can take: it sways, snow slides off, a few baubles drop and the presents hop
//   fell    the trunk gives way with a crack and it tips over slowly, faster and faster
//   landed  it crashes down on its side: snow, needles and baubles everywhere, the lights flicker and die
//   back    a while later a new one grows on the stump
// All the branches are one mesh, all the baubles another, so it stays cheap.
import * as THREE from '/vendor/three/three.module.min.js';
import { mergeGeometries } from '/vendor/three/addons/utils/BufferGeometryUtils.js';

const TAU = Math.PI * 2, c01 = (v) => Math.max(0, Math.min(1, v)), rnd = (a, b) => a + Math.random() * (b - a), V = (x, y, z) => new THREE.Vector3(x, y, z);
const rng = (s) => () => ((s = Math.imul(s ^ (s >>> 15), 1 | s) + 0x6d2b79f5 | 0), ((s ^ (s >>> 14)) >>> 0) / 4294967296);
export const CUT = 5.4, TALL = 54;               // where the trunk breaks, and how much tree is above that
const Y0 = 13, Y1 = 51.5, reach = (t) => 16.4 * (1 - t) ** 0.92 + 1.7, env = (y) => reach(c01((y - Y0) / (Y1 - Y0)));      // how far the branches stick out

// one colour over a whole shape, flat shaded, ready to merge
function tint(g, c, shade) {
  if (g.index) g = g.toNonIndexed(); g.deleteAttribute('uv'); g.computeVertexNormals();
  const p = g.attributes.position, a = new Float32Array(p.count * 3), k = new THREE.Color(c), q = new THREE.Color();
  for (let i = 0; i < p.count; i++) { q.copy(k); if (shade) shade(q, p.getX(i), p.getY(i), p.getZ(i)); a.set([q.r, q.g, q.b], i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g;
}
const join = (l) => mergeGeometries(l), cyl = (a, b, h, n, y = 0) => new THREE.CylinderGeometry(a, b, h, n).translate(0, y + h / 2, 0), box = (w, h, d, x = 0, y = 0, z = 0) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);

// branches: rings of drooping boughs, each a ridge with jagged needles hanging off both sides. Some carry snow
function boughs(R, low) {
  const P = [], C = [], tips = [], c = new THREE.Color(), base = new THREE.Color(0x0b3321), tip = new THREE.Color(0x2c8350), snow = new THREE.Color(1.25, 1.3, 1.4);
  const tri = (a, b, d, ca, cb, cd) => { for (const [v, k] of [[a, ca], [b, cb], [d, cd]]) { P.push(v.x, v.y, v.z); C.push(k.r, k.g, k.b); } };
  const rings = low ? 11 : 15, SEG0 = low ? 4 : 5;
  for (let i = 0; i < rings; i++) {
    const t = i / (rings - 1), y = Y0 + (Y1 - Y0) * t, L0 = reach(t), n = Math.round(6 + 10 * (1 - t)), lift = 2.6 * (1 - t) + 1.1;
    for (let layer = 0, SEG = SEG0; layer < (low ? 1 : 2); layer++, SEG = 2) for (let k = 0; k < n; k++) {
      const a = (k + (i % 2) * 0.5 + layer * 0.5 + (R() - 0.5) * 0.3) / n * TAU, L = L0 * (layer ? 0.8 : 1) * (0.9 + R() * 0.18), W = L0 * TAU / n * 0.52 * (layer ? 1.15 : 1), dx = Math.sin(a), dz = Math.cos(a), drop = L * (0.3 + 0.12 * t + R() * 0.1), y1 = y - layer * 1.3;
      const shade = 0.82 + R() * 0.34, dark = layer ? 0.62 : 1, at = (u, s, up) => { const r = 0.5 + (L - 0.5) * u; return V(dx * r + dz * s, y1 + lift * (1 - u) - drop * u * u + 0.5 * u ** 6 + up, dz * r - dx * s); }, col = (u, m) => c.copy(base).lerp(tip, c01(u * 1.05)).multiplyScalar(shade * dark * m).clone();
      const wide = (u) => W * (0.35 + 0.65 * Math.sin(Math.PI * Math.min(1, 0.16 + u * 0.8))) * (u > 0.97 ? 0 : 1);
      for (let j = 0; j < SEG; j++) {
        const u0 = j / SEG, u1 = (j + 1) / SEG, um = u0 + 0.72 / SEG, r0 = at(u0, 0, 0), r1 = at(u1, 0, 0), w0 = wide(u0) * 0.62, wm = wide(um), hang = 0.34 * W;
        for (const s of [1, -1]) { const e0 = at(u0, s * w0, -hang * 0.6), em = at(um + 0.07, s * wm, -hang), e1 = at(u1, s * wide(u1) * 0.62, -hang * 0.6); tri(r0, s > 0 ? e0 : em, s > 0 ? em : e0, col(u0, 1), col(u0 + 0.2, 0.86), col(u1 + 0.15, 1.12)); tri(r0, s > 0 ? em : r1, s > 0 ? r1 : em, col(u0, 1), col(u1 + 0.15, 1.1), col(u1, 1.05)); tri(r1, s > 0 ? em : e1, s > 0 ? e1 : em, col(u1, 1), col(u1 + 0.1, 1.1), col(u1 + 0.1, 0.9)); }
      }
      if (!layer) {
        tips.push({ p: at(0.97, 0, 0), a, t, u: R() });
        if (R() < 0.74) {                        // a pad of snow along the ridge
          const s0 = 0.28 + R() * 0.2, s1 = 0.82 + R() * 0.14, m = 3, f = 0.44 + R() * 0.26, g = snow.clone().multiplyScalar(0.86);
          for (let j = 0; j < m; j++) { const u0 = s0 + (s1 - s0) * j / m, u1 = s0 + (s1 - s0) * (j + 1) / m, k0 = j ? 1 : 0.2, k1 = j < m - 1 ? 1 : 0.15, r0 = at(u0, 0, 0.42 * k0), r1 = at(u1, 0, 0.42 * k1); for (const s of [1, -1]) { const e0 = at(u0, s * wide(u0) * f * k0, -0.34 * W * f * 0.8), e1 = at(u1, s * wide(u1) * f * k1, -0.34 * W * f * 0.8); tri(r0, s > 0 ? e0 : r1, s > 0 ? r1 : e0, snow, s > 0 ? g : snow, s > 0 ? snow : g); tri(r1, s > 0 ? e0 : e1, s > 0 ? e1 : e0, snow, g, g); } }
        }
      }
    }
  }
  // the leader at the very top
  for (let k = 0; k < 6; k++) { const a = k / 6 * TAU, b = a + TAU / 6; tri(V(0, 57, 0), V(Math.sin(a) * 1.3, 50, Math.cos(a) * 1.3), V(Math.sin(b) * 1.3, 50, Math.cos(b) * 1.3), tip, base, base); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.translate(0, -CUT, 0); g.computeVertexNormals(); return { g, tips };
}

// a five pointed star with a raised middle, so every face catches the light differently
function starGeo(r, r2, d) {
  const P = [], q = []; for (let i = 0; i < 10; i++) { const a = i / 10 * TAU + Math.PI / 2, k = i % 2 ? r2 : r; q.push(V(Math.cos(a) * k, Math.sin(a) * k, 0)); }
  for (let i = 0; i < 10; i++) { const a = q[i], b = q[(i + 1) % 10]; P.push(0, 0, d, a.x, a.y, 0, b.x, b.y, 0, 0, 0, -d, b.x, b.y, 0, a.x, a.y, 0); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); return g;
}
function present(w, h, d, c, rc, round) {
  const l = round ? [tint(cyl(w / 2, w / 2, h, 12), c), tint(cyl(w / 2 + 0.16, w / 2 + 0.16, h * 0.24, 12, h * 0.82), c, (q) => q.multiplyScalar(0.8)), tint(box(w + 0.4, h * 1.07, 0.5, 0, h * 0.535), rc), tint(box(0.5, h * 1.07, w + 0.4, 0, h * 0.535), rc)]
    : [tint(box(w, h, d, 0, h / 2), c), tint(box(w + 0.3, h * 0.24, d + 0.3, 0, h * 0.94), c, (q) => q.multiplyScalar(0.8)), tint(box(w + 0.38, h * 1.07, 0.55, 0, h * 0.535), rc), tint(box(0.55, h * 1.07, d + 0.38, 0, h * 0.535), rc)];
  for (const s of [1, -1]) { l.push(tint(new THREE.TorusGeometry(0.62, 0.2, 4, 7).scale(1, 0.75, 1.5).translate(s * 0.66, h * 1.07 + 0.38, 0).rotateY(0.5), rc)); l.push(tint(box(1.3, 0.1, 0.4).rotateZ(-s * 0.3).translate(s * 0.9, h * 1.07 + 0.12, 0).rotateY(-0.7), rc)); }
  l.push(tint(new THREE.IcosahedronGeometry(0.34, 0).translate(0, h * 1.07 + 0.34, 0), rc)); return join(l);
}

// o: { low, glows(list), bulb colours }. Returns { group, it, setOn(on) }
export function xmasTree(map, x, z, { low, glows }) {
  const R = rng(9041), y0 = map.baseY(x, z), group = new THREE.Group(), top = new THREE.Group(); group.position.set(x, y0, z); group.add(top); top.position.y = CUT;
  const lam = (o) => new THREE.MeshLambertMaterial({ vertexColors: true, ...o }), shiny = (o) => new THREE.MeshPhongMaterial({ shininess: 70, specular: 0x8a8a92, ...o }), solid = lam(), mesh = (g, m, p, cast = true) => { const o = new THREE.Mesh(g, m); o.castShadow = cast; o.receiveShadow = true; p.add(o); return o; };

  // ---------- the planter, the snow in it and the broken stump ----------
  const base = [tint(new THREE.CylinderGeometry(7.4, 6.6, 2.5, 8).translate(0, 1.25, 0), 0x5b2430), tint(new THREE.CylinderGeometry(7.8, 7.8, 0.5, 8).translate(0, 2.5, 0), 0xc9a24a), tint(new THREE.CylinderGeometry(7.1, 7.1, 0.5, 8).translate(0, 0.3, 0), 0xc9a24a), tint(new THREE.ConeGeometry(6.9, 1.5, 9).translate(0, 3.2, 0), 0xe9f0fb)];
  for (let i = 0; i < 8; i++) { const a = (i + 0.5) / 8 * TAU, r = 6.75; base.push(tint(new THREE.OctahedronGeometry(0.62).scale(1, 1.2, 0.4).translate(0, 1.4, r).rotateY(a), 0xe2c06a)); }
  const bark = (q, _x, yy, zz) => q.multiplyScalar(0.72 + 0.28 * Math.abs(Math.sin(_x * 3.1 + zz * 2.3)) + 0.02 * yy);
  base.push(tint(cyl(2.1, 2.9, CUT, 9), 0x5d3d27, bark), tint(new THREE.CircleGeometry(2, 9).rotateX(-Math.PI / 2).translate(0, CUT + 0.02, 0), 0xc79a63));
  for (let i = 0; i < 9; i++) { const a = i / 9 * TAU, h = 0.7 + R() * 1.6; base.push(tint(new THREE.ConeGeometry(0.42, h, 4).translate(Math.sin(a) * 1.6, CUT + h / 2 - 0.1, Math.cos(a) * 1.6), i % 2 ? 0xa97a4a : 0xd0a26a)); }
  mesh(join(base), solid, group);

  // ---------- the tree ----------
  const B = boughs(R, low), green = lam({ side: THREE.DoubleSide });
  mesh(B.g, green, top, false);
  // its shadow comes from a few plain cones nobody sees
  const sh = []; for (let i = 0; i < 4; i++) { const y = 8 + i * 11, r = env(y + 5) + 1; sh.push(new THREE.ConeGeometry(r, 17, 9).translate(0, y + 8.5 - CUT, 0)); } mesh(join(sh), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }), top).receiveShadow = false;
  const core = [tint(cyl(1.5, 2.15, 14, 9), 0x5d3d27, bark)]; for (let i = 0; i < 6; i++) { const y = 10 + i * 7, r = env(y + 1) * 0.6; core.push(tint(new THREE.ConeGeometry(r, 13, 9).translate(0, y + 6.5 - CUT, 0), 0x0b2b1b)); } mesh(join(core), solid, top, false);

  const st = new THREE.Group(); st.position.y = 59.4 - CUT; top.add(st);
  const starM = new THREE.MeshPhongMaterial({ color: 0xffcf52, emissive: 0xb87410, shininess: 90, specular: 0xfff0c0, flatShading: true }), star = mesh(starGeo(4.2, 1.8, 1.5), starM, st); star.receiveShadow = false;
  mesh(join([tint(cyl(0.75, 0.3, 1.7, 7, -4.4), 0xd9ab45), tint(new THREE.TorusGeometry(0.75, 0.16, 4, 9).rotateX(Math.PI / 2).translate(0, -2.8, 0), 0xf0cd74)]), solid, st, false);

  // a tinsel rope and, between its turns, the string of lights
  const spiral = (f, turns, off, dy) => { const a = off + f * TAU * turns, y = 12.5 + f * 39, r = env(y) * 0.74 + 0.3 + 0.35 * Math.sin(a * 9); return V(Math.sin(a) * r, y + dy + 0.5 * Math.sin(a * 9) - CUT, Math.cos(a) * r); };
  const rope = new THREE.CatmullRomCurve3(Array.from({ length: low ? 90 : 150 }, (_, i) => spiral(i / (low ? 89 : 149), 5.5, 0, 0.6))); mesh(new THREE.TubeGeometry(rope, low ? 110 : 170, 0.28, 3), shiny({ color: 0xe8c25a, emissive: 0x3a2806, flatShading: true }), top, false);
  const LC = [0xff3048, 0x3aff7a, 0x4a8cff, 0xffc84a, 0xff6ad8, 0xfff2d8], bulbs = [], NB = low ? 110 : 170; for (let i = 0; i < NB; i++) { const p = spiral(i / (NB - 1), 5.5, Math.PI, 0.3); p.x *= 1.09; p.z *= 1.09; bulbs.push({ p: [p.x, p.y, p.z], c: LC[i % LC.length], ph: i * 0.137 % 1, s: 1 }); }
  bulbs.push({ p: [0, 59.4 - CUT, 0], c: 0xffc860, ph: -2, s: 8 });
  const lights = glows(bulbs), lit = lights.material.uniforms.uOn; top.add(lights);

  // what hangs from the tips: baubles with gold caps, candy canes and bows
  const pick = B.tips.filter((q) => q.t < 0.97).sort((a, b) => a.u - b.u), canes = pick.splice(0, low ? 8 : 16), bows = pick.splice(0, low ? 6 : 12), balls = pick.slice(0, low ? 46 : 84), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = V(1, 1, 1), O = new THREE.Object3D(), UP = V(0, 1, 0);
  const BC = [0xe0263c, 0x2f6dff, 0xf0b93a, 0xe9edf6, 0xa044ff, 0x1fc8b4, 0xff6aa8].map((v) => new THREE.Color(v)), ballG = new THREE.SphereGeometry(1, low ? 7 : 9, low ? 5 : 6), ball = new THREE.InstancedMesh(ballG, shiny({ shininess: 110, specular: 0xffffff }), balls.length), cap = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.28, 0.34, 0.4, 6), shiny({ color: 0xe6bd55 }), balls.length);
  balls.forEach((q, i) => { q.s = 0.75 + R() * 0.55; q.b = q.p.clone().setY(q.p.y - CUT - q.s - 0.25); q.c = BC[i % BC.length]; q.on = true; ball.setColorAt(i, q.c); });
  const hang = () => { balls.forEach((q, i) => { const s = q.on ? q.s : 0; ball.setMatrixAt(i, M.compose(q.b, Q.identity(), S.setScalar(Math.max(1e-4, s)))); cap.setMatrixAt(i, M.compose(O.position.copy(q.b).setY(q.b.y + q.s * 1.08), Q, S.setScalar(s ? 1 : 1e-4))); }); ball.instanceMatrix.needsUpdate = cap.instanceMatrix.needsUpdate = true; }; hang();
  const caneG = tint(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(0, -2.6, 0), V(0, -0.9, 0), V(0, 0.3, 0), V(0.3, 0.95, 0), V(0.85, 1.05, 0), V(1.2, 0.6, 0), V(1.22, 0.1, 0)]), 14, 0.24, 5), 0xffffff), cp = caneG.attributes.position, cc = caneG.attributes.color; for (let i = 0; i < cp.count; i += 3) { const s = (Math.floor(i / 30) % 2) === 0; for (let k = 0; k < 3; k++) if (s) cc.setXYZ(i + k, 0.8, 0.05, 0.09); }
  const bowG = join([1, -1].flatMap((s) => [tint(new THREE.ConeGeometry(0.85, 1.6, 5).scale(1, 1, 0.55).rotateZ(s * Math.PI / 2).translate(s * 0.95, 0, 0), 0xd81f38), tint(box(0.5, 1.9, 0.16).rotateZ(s * 0.35).translate(s * 0.55, -1.2, 0), 0xb0162c)]).concat(tint(new THREE.IcosahedronGeometry(0.46, 0), 0xf04458)));
  const caneM = new THREE.InstancedMesh(caneG, lam(), canes.length), bowM = new THREE.InstancedMesh(bowG, lam(), bows.length);
  canes.forEach((q, i) => { M.compose(O.position.copy(q.p).setY(q.p.y - CUT - 0.2), Q.setFromAxisAngle(UP, q.a - 1.2), S.setScalar(1)); caneM.setMatrixAt(i, M); }); bows.forEach((q, i) => { M.compose(O.position.copy(q.p).multiplyScalar(1.02).setY(q.p.y - CUT + 0.1), Q.setFromAxisAngle(UP, q.a), S.setScalar(1)); bowM.setMatrixAt(i, M); });
  for (const o of [ball, cap, caneM, bowM]) { top.add(o); }

  // baubles that have come loose
  const NL = low ? 14 : 32, loose = new THREE.InstancedMesh(ballG, ball.material, NL), LD = Array.from({ length: NL }, () => ({ p: V(0, 0, 0), v: V(0, 0, 0), s: 0, life: 0 })); let li = 0, rolling = false; loose.frustumCulled = false; loose.count = 0; loose.castShadow = true; for (let i = 0; i < NL; i++) loose.setColorAt(i, BC[i % BC.length]); group.add(loose);
  const shed = (n, f, power) => { for (let k = 0; k < n; k++) { const up = balls.filter((q) => q.on); if (!up.length) break; const q = up[Math.floor(Math.random() * up.length)], i = li++ % NL, d = LD[i]; q.on = false; loose.setColorAt(i, q.c); d.p.copy(q.b).applyMatrix4(top.matrix); d.v.set(rnd(-1, 1) * power + f.x * power, rnd(0.2, 1) * power, rnd(-1, 1) * power + f.z * power); d.s = q.s; d.life = rnd(7, 11); } if (loose.instanceColor) loose.instanceColor.needsUpdate = true; loose.count = NL; rolling = true; hang(); };

  // ---------- the presents ----------
  const gifts = [[9.4, 2.6, 3.6, 3, 3.6, 0xd8283a, 0xf6ead0], [7.2, -6.9, 3, 4.2, 3, 0x2a62e8, 0xe9edf6], [-8.2, 5, 3.8, 2.6, 3, 0x1fa25a, 0xd8283a], [-9.4, -3, 4.4, 2, 3, 0xeeeaf4, 0xd8283a], [2.4, 9.8, 3, 3, 3, 0x8a3cf0, 0xf2c860, true], [-2.4, -9.8, 3.4, 3, 3.2, 0xc81f64, 0xf6ead0], [9.8, -2.4, 2.2, 2.2, 2.2, 0x18b4a6, 0xf6ead0], [-4.6, 9, 2.4, 3.4, 2.4, 0xe9b23a, 0x2a62e8], [5.8, 7.8, 2.4, 1.8, 2.8, 0x2a62e8, 0xf2c860], [-7, -7.2, 2.8, 2.6, 2.8, 0xf07a2a, 0xf6ead0, true]].slice(0, low ? 7 : 10).map(([px, pz, w, h, d, c, rc, round]) => {
    const o = mesh(present(w, h, d, c, rc, round), solid, group), ry = R() * TAU; o.position.set(px, 0, pz); o.rotation.y = ry; return { o, home: V(px, 0, pz), ry, v: V(0, 0, 0), w: V(0, 0, 0), h, out: false, busy: false }; });
  const hop = (f, power, all) => { for (const g of gifts) { const k = (g.home.x * f.x + g.home.z * f.z) / 10; if (!all && Math.random() < 0.4) continue; g.busy = true; g.v.set(0, rnd(0.6, 1) * power, 0); if (all) { g.out = true; const s = power * (0.5 + Math.max(0, k) * 0.9); g.v.x = g.home.x / 10 * s + rnd(-4, 4); g.v.z = g.home.z / 10 * s + rnd(-4, 4); g.w.set(rnd(-5, 5), rnd(-3, 3), rnd(-5, 5)); } else g.w.set(0, 0, 0); } };

  // ---------- moving it ----------
  const ax = V(0, 0, 0), tip = V(0, 0, 0), dirOf = (it) => V(Math.sin(it.dir), 0, Math.cos(it.dir)), along = (it, L, side = 0) => { const f = dirOf(it); return V(x + f.x * L + f.z * side, y0, z + f.z * L - f.x * side); };
  function write(it) {
    const tilt = it.ang + (it.wob > 0 ? Math.sin(it.wob * 13) * it.wob * it.wobA * 0.55 : 0), s = Math.sin(Math.min(it.ang, Math.PI / 2)), c = Math.cos(it.ang), k = Math.max(0.0001, it.k);
    ax.set(Math.cos(it.dir), 0, -Math.sin(it.dir)); top.quaternion.setFromAxisAngle(ax, tilt); top.scale.setScalar(k); top.position.y = CUT + Math.max(0, 13.5 * s - 8 * c) * 0.72 * Math.min(1, k * 1.5); top.visible = it.k > 0.001; top.updateMatrix();      // lying down it rests on its branches, not in the floor
  }
  // the fallen trunk is in the way too: a row of circles that swell once it's down
  const lying = [[9, 10], [18, 8.6], [27, 6.8], [36, 4.8], [45, 2.8]].map(([L, r]) => ({ L, r, c: map.addSolid(1e6, 1e6, 0) })); for (const q of lying) { q.c.low = true; q.c.top = q.r * 2; q.c.it = { st: 'off', fixed: true }; }
  let down = 0, dark = 0;
  const E = { // what the map tells it
    shook(it, power) { const f = dirOf(it); map.leafBurst(x, y0 + rnd(14, 30), z, 14, 12); snowOff(12, 0); shed(low ? 2 : 4, f, 7); hop(f, 5 + 6 * power, false); dark = 0.25; map.sound('rustle', 1, 0.75, group.position); map.sound('crack', 0.5, 0.7, group.position); map.shake(x, z, 0.3); },
    fell(it) { const f = dirOf(it); map.throwRocks(x, y0 + CUT, z, 12, 16, 1, f.x * 0.4, f.z * 0.4); map.leafBurst(x, y0 + 20, z, 30, 14); snowOff(22, 0); shed(low ? 3 : 7, f, 9); hop(f, 9, false); map.sound('crack', 1, 0.55, group.position); map.sound('rumble', 0.8, 0.7, group.position); map.shake(x, z, 0.55); },
    landed(it) {
      const f = dirOf(it), fx = map.fx; down = 0.001; dark = 1.6;
      for (const L of [10, 24, 38]) { const p = along(it, L); map.leafBurst(p.x, y0 + 4, p.z, low ? 12 : 22, 10); map.shake(p.x, p.z, 1); if (fx) { fx.big.dust(p, 9, 8, 14, 6); fx.debris(p, 6, 0.8); } }
      if (fx) { fx.cracks(along(it, 22), 1.4); fx.ring(along(it, 24), 30, 0.6, 0xeaf2ff); } snowOff(low ? 14 : 34, 1, it); shed(low ? 10 : 24, f, 15); hop(f, 17, true);
      map.sound('slam', 1, 0.6, along(it, 22)); map.sound('rumble', 1, 0.8, along(it, 22)); map.sound('rustle', 1, 0.6, along(it, 22));
      for (const q of lying) { const p = along(it, q.L); q.c.x = p.x; q.c.z = p.z; q.c.r = 0; q.c.it.st = 'up'; }
      map.crush([4, 12, 20, 28, 36, 44, 52].map((L) => along(it, L)), 7.5, it);
    },
    going() { clear(); }, back() { for (const q of balls) q.on = true; hang(); for (const g of gifts) { g.out = g.busy = false; g.o.position.copy(g.home); g.o.rotation.set(0, g.ry, 0); } map.sound('rustle', 0.8, 1.2, group.position); },
  };
  const clear = () => { down = 0; for (const q of lying) { q.c.x = q.c.z = 1e6; q.c.r = 0; q.c.it.st = 'off'; } };
  function snowOff(n, flat, it) { const fx = map.fx; if (!fx) return; if (low) n = Math.ceil(n / 2); for (let i = 0; i < n; i++) { if (flat) { const p = along(it, rnd(6, 50), rnd(-11, 11)); fx.big.puff(p.x, y0 + rnd(1, 9), p.z, rnd(-14, 14), rnd(4, 18), rnd(-14, 14), rnd(2.5, 5), rnd(0.9, 1.7), 0xf2f7ff, 0.75, 0.8); } else { const y = rnd(10, 46), a = rnd(0, TAU), r = env(y) * 0.85; fx.big.puff(x + Math.sin(a) * r, y0 + y, z + Math.cos(a) * r, Math.sin(a) * 3, -rnd(5, 11), Math.cos(a) * 3, rnd(1.6, 3), rnd(0.8, 1.4), 0xf4f8ff, 0.8, 0.5); } } }
  const it = map.addBig({ x, z, r: 11.6, top: 60, tall: TALL, end: 1.8, write, ...E }); write(it);
  let on = true;
  return {
    group, it,
    set(v) { if (v === on) return; on = v; group.visible = v; clear(); Object.assign(it, { st: v ? 'up' : 'off', ang: 0, av: 0, k: 1, wob: 0, hurt: 0, hit: false }); if (v) E.back(); write(it); },
    update(dt, t) {
      if (!on) return; st.rotation.y = it.st === 'up' || it.st === 'grow' ? Math.sin(t * 0.6) * 0.55 : st.rotation.y;
      if (down > 0 && down < 1) { down = Math.min(1, down + dt * 2.6); for (const q of lying) q.c.r = q.r * down; }
      dark = Math.max(0, dark - dt); const alive = it.st === 'up' || it.st === 'fall' || it.st === 'grow'; lit.value = (alive ? (dark > 0 ? (Math.sin(t * 47) * Math.sin(t * 31) > -0.1 ? 1 : 0.15) : 1) : dark > 0.5 && Math.sin(t * 53) * Math.sin(t * 29) > 0.1 ? 0.8 : 0) * it.k; starM.emissiveIntensity = alive ? 1 : 0.15;
      if (rolling) { rolling = false; LD.forEach((d, i) => { if (d.life > 0) { rolling = true; d.life -= dt; d.v.y -= 55 * dt; d.p.addScaledVector(d.v, dt); const g = map.groundY(x + d.p.x, z + d.p.z) - y0 + d.s; if (d.p.y < g) { d.p.y = g; d.v.y = d.v.y < -5 ? d.v.y * -0.5 : 0; const k = Math.exp(-dt * 1.4); d.v.x *= k; d.v.z *= k; } } loose.setMatrixAt(i, M.compose(d.p, Q.identity(), S.setScalar(Math.max(1e-4, d.life > 0 ? d.s * Math.min(1, d.life) : 0)))); }); loose.instanceMatrix.needsUpdate = true; if (!rolling) loose.count = 0; }
      for (const g of gifts) if (g.busy) { const o = g.o; g.v.y -= 60 * dt; o.position.addScaledVector(g.v, dt); o.rotation.x += g.w.x * dt; o.rotation.y += g.w.y * dt; o.rotation.z += g.w.z * dt; const f = map.groundY(x + o.position.x, z + o.position.z) - y0; if (o.position.y <= f && g.v.y < 0) { o.position.y = f; if (g.v.y < -14) { g.v.y *= -0.3; g.v.x *= 0.5; g.v.z *= 0.5; g.w.multiplyScalar(0.4); } else { g.busy = false; const q = (a) => Math.round(a / (Math.PI / 2)) * Math.PI / 2; if (g.out) { o.rotation.x = q(o.rotation.x) % TAU; o.rotation.z = q(o.rotation.z) % TAU; const flip = Math.abs(Math.cos(o.rotation.x)) < 0.5 || Math.abs(Math.cos(o.rotation.z)) < 0.5; o.position.y = f + (flip ? 1.5 : Math.cos(o.rotation.x) * Math.cos(o.rotation.z) < 0 ? g.h : 0); } } } }
    },
  };
}
