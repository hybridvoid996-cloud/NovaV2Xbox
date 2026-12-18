// What the first four fighters wear, plus Riftbound's legs. (Water Spirit, Wildstone and Rusty Hook have files of their own.)
//   Dragon Slayer   a dragon-skull helm with swept-back horns, scale armour, a dragon's head on one shoulder, folded wings
//                   that open when he awakens, a spiked tail that sways behind him, claws on his fists and his boots
//   Monster Garoku  wild black hair with red in it, a fanged jaw mask, a torn vest with a fur collar, claw scars that glow,
//                   bandaged arms with spiked bracers
//   Gale Fist       a topknot, a headband and a scarf whose tails stream out in the wind, cloud shoulders, rings of wind
//                   turning round his forearms, wide trousers and sandals
//   Ember Core      (his skin turns to charcoal with lava in the cracks: that's in addAura) a crown of flame, a furnace in his
//                   chest, iron shoulders, heavy gauntlets with glowing grills and iron boots
// Every function gets the same measurements as the others: torso box T, head box Hd, arm(k) for each arm.
import * as THREE from '/vendor/three/three.module.min.js';

const TAU = Math.PI * 2, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UPY = V(0, 1, 0);
const L = (c, o) => new THREE.MeshLambertMaterial({ color: c, flatShading: true, ...o }), B = (c) => new THREE.MeshBasicMaterial({ color: c });
const EDGE = new THREE.LineBasicMaterial({ color: 0x07060a });

// the pieces for one fighter. raw(j, o) adds something that moves by itself (no outline unless asked)
function kit(f, put, who) {
  const box = (j, s, p, m, r) => put(who, j, new THREE.BoxGeometry(...s), p, m, r), cone = (j, r, h, p, m, rot, n = 5) => put(who, j, new THREE.ConeGeometry(r, h, n), p, m, rot);
  const raw = (j, o) => { const g = box(j, [0.01, 0.01, 0.01], [0, 0, 0], B(0)).parent; g.children.pop(); g.add(o); o.traverse((q) => { q.frustumCulled = false; }); return o; };
  const mesh = (geo, m, line = true) => { const o = new THREE.Mesh(geo, m); if (!m.isMeshBasicMaterial) { o.castShadow = true; if (line) o.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo, 20), EDGE)); } return o; };
  const leg = (k) => { const m = f.j['leg' + k].children.find((c) => c.isMesh); m.geometry.computeBoundingBox(); const b = m.geometry.boundingBox; return { w: b.max.x - b.min.x, d: b.max.z - b.min.z, h: b.max.y - b.min.y, x: (b.max.x + b.min.x) / 2, z: (b.max.z + b.min.z) / 2, y0: b.min.y }; };
  return { box, cone, raw, mesh, leg };
}
// a horn or spike that bends along the points given and thins to a tip
function horn(pts, w) {
  const c = new THREE.CatmullRomCurve3(pts.map((q) => V(...q))), t = new THREE.TubeGeometry(c, 8, w, 5), a = t.attributes.position, v = V();
  for (let i = 0; i <= 8; i++) { c.getPointAt(i / 8, v); const k = (1 - i / 8) ** 0.8 + 0.03; for (let j = 0; j <= 5; j++) { const n = i * 6 + j; a.setXYZ(n, v.x + (a.getX(n) - v.x) * k, v.y + (a.getY(n) - v.y) * k, v.z + (a.getZ(n) - v.z) * k); } }
  t.computeVertexNormals(); return t;
}
// a stick from a to b
function rod(a, b, r, m, mesh) { const d = V().subVectors(b, a), o = mesh(new THREE.CylinderGeometry(r * 0.7, r, d.length(), 5), m); o.position.copy(a).addScaledVector(d, 0.5); o.quaternion.setFromUnitVectors(UPY, d.normalize()); return o; }
// a line of pieces each hung off the one before, for tails, scarves and ribbons. Gives back the groups so they can be swung
function chain(n, make) { const L0 = []; let p = null; for (let i = 0; i < n; i++) { const g = new THREE.Group(); make(g, i); if (p) { p.add(g); g.position.z = -p.userData.len; } L0.push(g); p = g; } return L0; }
const ease = (k, to, dt, s) => k + (to - k) * (1 - Math.exp(-dt * s));
const speedOf = (st) => Math.min(1, (st && st.speed || 0) / 30);

// ================= Dragon Slayer =================
export function dragonOutfit(f, put, { T, Hd, arm, tw, th, td, tx, tz, waist }) {
  const { box, cone, raw, mesh, leg } = kit(f, put, 'dragon');
  const V1 = L(0x3b2a63), V2 = L(0x52398c), D = L(0x15121d), H = L(0x241a38), Cl = L(0xd9ccff), G = B(0x9b6bff), E = B(0xe6dcff), HM = L(0x2a1d45, { emissive: new THREE.Color(0) }), MEM = L(0x4a2a8a, { side: THREE.DoubleSide }), MEM2 = L(0x2c1a55, { side: THREE.DoubleSide });
  const hw = Hd.max.x - Hd.min.x, hh = Hd.max.y - Hd.min.y, hd = Hd.max.z - Hd.min.z, hx = (Hd.max.x + Hd.min.x) / 2, hy = (Hd.max.y + Hd.min.y) / 2, hz = (Hd.max.z + Hd.min.z) / 2, top = Hd.max.y, fz = Hd.max.z;
  // ---- the helm: a dragon's skull worn over the top of his head, his face still showing ----
  box('head', [hw * 1.1, hh * 0.3, hd * 1.1], [hx, top - hh * 0.06, hz], V1);
  box('head', [hw * 1.14, hh * 0.13, hd * 0.22], [hx, hy + hh * 0.27, fz + hd * 0.02], V2, [0.3, 0, 0]);
  cone('head', hw * 0.1, hh * 0.42, [hx, hy + hh * 0.12, fz + 0.1], H, [Math.PI, 0, 0], 4);
  for (let i = 0; i < 4; i++) cone('head', hw * (0.09 - i * 0.012), hh * (0.4 - i * 0.05), [hx, top + hh * 0.06, hz + hd * (0.38 - i * 0.3)], H, [-0.7, 0, 0], 4);
  for (let i = 0; i < 3; i++) cone('head', 0.12 - i * 0.02, 0.55 - i * 0.1, [hx, top - 0.1 - i * 0.34, Hd.min.z - 0.06], H, [-0.75, 0, 0]);
  for (const s of [-1, 1]) {
    box('head', [0.13, hh * 0.62, hd * 0.62], [hx + s * hw * 0.56, hy - hh * 0.04, hz + hd * 0.08], V1);
    cone('head', 0.08, 0.42, [hx + s * hw * 0.66, hy - hh * 0.16, hz - hd * 0.18], H, [-1.2, 0, s * -0.9], 4);
    box('head', [0.1, hh * 0.07, 0.06], [hx + s * hw * 0.3, hy + hh * 0.36, fz + 0.12], G, [0, 0, s * -0.18]);
    raw('head', mesh(horn([[hx + s * hw * 0.34, top - 0.04, hz + hd * 0.12], [hx + s * hw * 0.64, top + hh * 0.22, hz - hd * 0.12], [hx + s * hw * 0.78, top + hh * 0.3, hz - hd * 0.62], [hx + s * hw * 0.72, top + hh * 0.62, hz - hd * 1.1]], hw * 0.11), HM, false));
    raw('head', mesh(horn([[hx + s * hw * 0.5, top - hh * 0.2, hz - hd * 0.1], [hx + s * hw * 0.74, top - hh * 0.12, hz - hd * 0.45], [hx + s * hw * 0.8, top + hh * 0.02, hz - hd * 0.78]], hw * 0.06), HM, false));
  }
  // ---- scale armour on the chest, each row tucked under the one above ----
  for (let r = 0; r < 4; r++) { const n = r % 2 ? 3 : 4; for (let c = 0; c < n; c++) box('torso', [tw * 0.17, tw * 0.17, 0.07], [tx + (c - (n - 1) / 2) * tw * 0.23, T.max.y - th * 0.16 - r * th * 0.16, T.max.z + 0.05 - r * 0.004], r % 2 ? V2 : V1, [0.18, 0, Math.PI / 4]); }
  box('torso', [tw * 1.06, 0.32, td * 1.12], [tx, waist, tz], D); box('torso', [0.34, 0.24, 0.06], [tx, waist, T.max.z + td * 0.07], G);
  for (const s of [-1, 1]) box('torso', [tw * 0.3, 0.75, 0.07], [tx + s * tw * 0.26, waist - 0.48, T.max.z + 0.04], V1, [0.06, 0, s * 0.08]);
  for (let i = 0; i < 5; i++) { const s = 1 - i * 0.15; cone('torso', 0.17 * s, 0.85 * s, [tx, T.max.y - th * 0.02 - i * th * 0.2, T.min.z - 0.1 * s], H, [-0.6, 0, 0]); }
  // ---- the dragon's head on his left shoulder: skull, snout, open jaw with teeth, horns and glowing eyes ----
  { const a = arm('L'), y = a.y1 + 0.02, z = a.z, x = a.x;
    box('armL', [a.w * 1.32, 0.42, a.d * 1.25], [x, y, z], V1); box('armL', [a.w * 0.72, 0.24, 0.5], [x, y + 0.04, z + a.d * 0.62 + 0.22], V2); box('armL', [a.w * 0.62, 0.1, 0.44], [x, y - 0.2, z + a.d * 0.6 + 0.18], H, [0.35, 0, 0]);
    for (const s of [-1, 1]) { cone('armL', 0.04, 0.14, [x + s * a.w * 0.22, y - 0.1, z + a.d * 0.62 + 0.4], Cl, [Math.PI, 0, 0]); box('armL', [0.15, 0.09, 0.04], [x + s * a.w * 0.36, y + 0.12, z + a.d * 0.64], E); cone('armL', 0.11, 0.7, [x + s * a.w * 0.36, y + 0.38, z - a.d * 0.25], H, [-0.7, 0, s * 0.35]); }
    for (let i = 0; i < 3; i++) box('armL', [a.w * 1.18 - i * 0.12, 0.17, a.d * 1.18 - i * 0.1], [x, y - 0.36 - i * 0.2, z], i % 2 ? V2 : V1); }
  { const a = arm('R'); box('armR', [a.w * 1.28, 0.3, a.d * 1.22], [a.x, a.y1 - 0.02, a.z], V1); for (let i = 0; i < 3; i++) cone('armR', 0.09 - i * 0.015, 0.42 - i * 0.06, [a.x, a.y1 + 0.18, a.z - a.d * (0.3 - i * 0.3)], H, [-0.9, 0, 0]); for (let i = 0; i < 2; i++) box('armR', [a.w * 1.16 - i * 0.1, 0.16, a.d * 1.16 - i * 0.1], [a.x, a.y1 - 0.3 - i * 0.2, a.z], i % 2 ? V1 : V2); }
  // ---- scaled bracers with a ridge of spikes, and three claws over each fist ----
  for (const k of ['L', 'R']) { const b = arm(k), j = 'arm' + k; box(j, [b.w * 1.18, 0.62, b.d * 1.18], [b.x, b.y0 + 0.62, b.z], V1); box(j, [b.w * 0.8, 0.06, 0.05], [b.x, b.y0 + 0.9, b.z + b.d * 0.6], G); box(j, [b.w * 0.8, 0.06, 0.05], [b.x, b.y0 + 0.4, b.z + b.d * 0.6], G);
    for (let i = 0; i < 3; i++) cone(j, 0.06, 0.28, [b.x, b.y0 + 0.4 + i * 0.22, b.z - b.d * 0.62], H, [-1.9, 0, 0], 4);
    for (let i = 0; i < 3; i++) cone(j, 0.075, 0.58, [b.x + (i - 1) * b.w * 0.3, b.y0 + 0.08, b.z + b.d * 0.62], Cl, [2.45, 0, 0]); }
  // ---- greaves with a spike at the knee, and claws on the boots ----
  for (const k of ['L', 'R']) { const g = leg(k), j = 'leg' + k; box(j, [g.w * 1.14, g.h * 0.5, g.d * 1.14], [g.x, g.y0 + g.h * 0.27, g.z], V1); box(j, [g.w * 1.2, g.h * 0.08, g.d * 1.2], [g.x, g.y0 + g.h * 0.52, g.z], V2); box(j, [g.w * 0.6, 0.05, 0.05], [g.x, g.y0 + g.h * 0.34, g.z + g.d * 0.58], G);
    cone(j, 0.1, 0.42, [g.x, g.y0 + g.h * 0.56, g.z + g.d * 0.6], H, [1.4, 0, 0], 4); for (let i = 0; i < 3; i++) cone(j, 0.06, 0.34, [g.x + (i - 1) * g.w * 0.32, g.y0 + 0.06, g.z + g.d * 0.62], Cl, [Math.PI / 2 + 0.25, 0, 0], 4); }
  // ---- wings, folded on his back until he awakens ----
  const S = tw * 0.62, sh = new THREE.Shape(); [[0, 0.1], [0.9, 0.75], [2.1, 1.05], [1.85, 0.55], [2.3, 0.25], [1.8, -0.1], [2.0, -0.55], [1.5, -0.5], [1.3, -1.05], [0.6, -0.7], [0.05, -0.25]].forEach(([x, y], i) => (i ? sh.lineTo(x * S, y * S) : sh.moveTo(x * S, y * S)));
  const wingGeo = new THREE.ShapeGeometry(sh), bones = [[[0, 0], [0.9, 0.75]], [[0.9, 0.75], [2.1, 1.05]], [[0.9, 0.75], [2.3, 0.25]], [[0.9, 0.75], [2.0, -0.55]], [[0.9, 0.75], [1.3, -1.05]]], wings = [];
  for (const s of [-1, 1]) { const w = new THREE.Group(), p = new THREE.Group(); raw('torso', p); p.position.set(tx + s * tw * 0.2, T.max.y - th * 0.2, T.min.z - 0.14); p.add(w); w.scale.x = s;
    const m = mesh(wingGeo, s > 0 ? MEM : MEM2); m.position.z = -0.02; w.add(m); for (const [a, b] of bones) w.add(rod(V(a[0] * S, a[1] * S, 0), V(b[0] * S, b[1] * S, 0), 0.07, D, mesh)); const c = mesh(new THREE.ConeGeometry(0.07, 0.34, 4), Cl); c.position.set(2.1 * S + 0.1, 1.05 * S + 0.1, 0); c.rotation.z = -0.9; w.add(c); wings.push({ p, s }); }
  // ---- the tail: a line of scaled pieces with spikes along the top and a blade at the end ----
  const tail = chain(9, (g, i) => { const k = 1 - i / 10, len = 0.48; g.userData.len = len; const b = mesh(new THREE.BoxGeometry(0.42 * k + 0.06, 0.36 * k + 0.05, len + 0.04), i % 2 ? V2 : V1); b.position.z = -len / 2; g.add(b); const sp = mesh(new THREE.ConeGeometry(0.07 * k + 0.02, 0.32 * k + 0.08, 4), H); sp.position.set(0, 0.2 * k + 0.08, -len / 2); sp.rotation.x = -0.6; g.add(sp);
    if (i === 8) { const bl = mesh(new THREE.OctahedronGeometry(0.34).scale(0.9, 0.18, 1.3), G); bl.position.z = -len - 0.3; g.add(bl); } });
  raw('torso', tail[0]); tail[0].position.set(tx, waist - 0.12, T.min.z - 0.05);
  // ---- awakened: the wings open and beat, the horns and every glowing line burn ----
  let k = 0, t = 0; const gC = new THREE.Color(0x9b6bff), gW = new THREE.Color(0xf0e6ff);
  f.extras.push((dt, fi, st) => {
    if (fi.who !== 'dragon') return; const go = speedOf(st); k = ease(k, fi.wild ? 1 : 0, dt, 3.5); t += dt * (1 + go + k);
    const open = Math.max(k, go * 0.35), flap = k * 0.22 * Math.sin(t * 5);
    for (const { p, s } of wings) { p.rotation.set(0.1 * (1 - open), s * lerpN(0.55, 0.28, open), s * (lerpN(-1.05, 0.22, open) + flap)); p.scale.setScalar(lerpN(0.62, 1.12, open)); }
    tail.forEach((g, i) => { g.rotation.set(i ? 0.11 + 0.04 * go : -0.95 + 0.25 * go, Math.sin(t * 2.2 - i * 0.6) * (0.1 + 0.05 * i * 0.2) * (1 + go), 0); });
    HM.emissive.setRGB(0.25 * k, 0.08 * k, 0.6 * k); G.color.copy(gC).lerp(gW, k * (0.5 + 0.5 * Math.sin(t * 6)));
  });
}
const lerpN = (a, b, u) => a + (b - a) * u;

// ================= Monster Garoku =================
export function garokuOutfit(f, put, { T, Hd, arm, tw, th, td, tx, tz, waist }) {
  const { box, cone, raw, mesh, leg } = kit(f, put, 'garoku');
  const R = L(0x8e1520), W1 = L(0xcfc6b8), K = L(0x0d090b), J = L(0x1d1418), J2 = L(0x2a1a20), TE = L(0xf2ece0), FUR = L(0x17110f), RG = B(0xff2a36);
  const hw = Hd.max.x - Hd.min.x, hh = Hd.max.y - Hd.min.y, hd = Hd.max.z - Hd.min.z, hx = (Hd.max.x + Hd.min.x) / 2, hy = (Hd.max.y + Hd.min.y) / 2, hz = (Hd.max.z + Hd.min.z) / 2, top = Hd.max.y, fz = Hd.max.z;
  // ---- wild hair, swept up and back, with streaks of red ----
  box('head', [hw * 1.06, hh * 0.26, hd * 1.06], [hx, top - hh * 0.06, hz - hd * 0.02], K); box('head', [hw * 1.02, hh * 0.55, 0.14], [hx, hy + hh * 0.06, Hd.min.z - 0.06], K);
  for (const [x, z, l, rx, rz, red] of [[0, 0.3, 0.95, -0.35, 0, 0], [-0.3, 0.25, 0.8, -0.4, 0.45, 1], [0.3, 0.25, 0.8, -0.4, -0.45, 0], [-0.15, -0.05, 1.05, -0.85, 0.2, 0], [0.15, -0.05, 1.05, -0.85, -0.2, 1], [-0.42, -0.1, 0.75, -0.9, 0.8, 0], [0.42, -0.1, 0.75, -0.9, -0.8, 0], [0, -0.35, 1.0, -1.3, 0, 1], [-0.3, -0.4, 0.8, -1.4, 0.45, 0], [0.3, -0.4, 0.8, -1.4, -0.45, 0], [0.48, 0.25, 0.55, -0.2, -1.1, 0], [-0.48, 0.25, 0.55, -0.2, 1.1, 0]])
    cone('head', hw * 0.13, hh * l, [hx + x * hw, top + hh * 0.08, hz + z * hd], red ? R : K, [rx, 0, rz], 4);
  // ---- a jaw mask full of teeth, and scars under the eyes ----
  box('head', [hw * 0.86, hh * 0.32, 0.1], [hx, hy - hh * 0.27, fz + 0.04], J2);
  for (let i = 0; i < 5; i++) cone('head', 0.045, 0.17, [hx + (i - 2) * hw * 0.15, hy - hh * 0.16, fz + 0.11], TE, [Math.PI, 0, 0], 4);
  for (let i = 0; i < 4; i++) cone('head', 0.045, 0.15, [hx + (i - 1.5) * hw * 0.16, hy - hh * 0.38, fz + 0.11], TE, [0, 0, 0], 4);
  for (const s of [-1, 1]) { box('head', [0.05, hh * 0.24, 0.03], [hx + s * hw * 0.25, hy - hh * 0.0, fz + 0.03], RG, [0, 0, s * 0.35]); box('head', [0.06, hh * 0.32, 0.1], [hx + s * hw * 0.44, hy - hh * 0.22, fz + 0.02], K, [0, 0, s * -0.2]); }
  // ---- torn vest, open at the front, with claw scars across his chest that glow ----
  for (const s of [-1, 1]) { box('torso', [tw * 0.36, th * 1.02, 0.08], [tx + s * tw * 0.31, T.min.y + th * 0.49, T.max.z + 0.06], J, [0, 0, s * 0.04]); for (let i = 0; i < 2; i++) cone('torso', 0.09, 0.32, [tx + s * tw * (0.22 + i * 0.16), T.min.y - 0.1, T.max.z + 0.06], J, [Math.PI, 0, 0], 4); }
  box('torso', [tw * 1.04, th * 1.02, 0.08], [tx, T.min.y + th * 0.49, T.min.z - 0.06], J);
  for (let i = 0; i < 3; i++) { cone('torso', 0.1, 0.34, [tx + (i - 1) * tw * 0.3, T.min.y - 0.1, T.min.z - 0.06], J, [Math.PI, 0, 0], 4); box('torso', [0.08, th * 0.62, 0.03], [tx + (i - 1) * tw * 0.18, T.min.y + th * 0.55, T.min.z - 0.11], RG, [0, 0, 0.45]); }
  for (let i = 0; i < 3; i++) box('torso', [0.06, th * 0.42, 0.03], [tx + (i - 1) * tw * 0.065, T.min.y + th * 0.6, T.max.z + 0.025], RG, [0, 0, 0.5]);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; cone('torso', 0.15, 0.5, [tx + Math.cos(a) * tw * 0.4, T.max.y + 0.02, tz + Math.sin(a) * td * 0.55], FUR, [Math.sin(a) * 0.9, 0, -Math.cos(a) * 0.9], 4); }
  // ---- the red sash and its tails ----
  box('torso', [tw * 1.07, 0.38, td * 1.13], [tx, waist + 0.04, tz], R); box('torso', [0.44, 0.95, 0.06], [tx - 0.32, T.min.y - 0.3, T.max.z + 0.1], R, [0.08, 0, 0.1]); box('torso', [0.34, 0.7, 0.06], [tx + 0.16, T.min.y - 0.2, T.max.z + 0.1], R, [0.1, 0, -0.14]);
  // ---- bandaged arms, spiked bracers, spikes on his right shoulder ----
  for (const k of ['L', 'R']) { const a = arm(k), j = 'arm' + k; for (const [y, r] of [[0.62, 0.12], [0.86, -0.1], [1.1, 0.07]]) box(j, [a.w * 1.1, 0.15, a.d * 1.1], [a.x, a.y0 + y, a.z], W1, [0, 0, r]);
    box(j, [a.w * 1.2, 0.24, a.d * 1.2], [a.x, a.y0 + 0.32, a.z], K); for (const [dx, dz] of [[1, 0], [0, 1], [0, -1]]) cone(j, 0.06, 0.24, [a.x + dx * a.w * 0.62, a.y0 + 0.32, a.z + dz * a.d * 0.62], TE, [dz * 1.57, 0, -dx * 1.57], 4);
    for (let i = 0; i < 3; i++) box(j, [0.1, 0.1, 0.06], [a.x + (i - 1) * a.w * 0.3, a.y0 + 0.08, a.z + a.d * 0.55], TE); }
  { const a = arm('R'); for (const [x, z, s] of [[0, 0, 1], [0.22, -0.18, 0.75], [-0.18, 0.2, 0.7]]) cone('armR', 0.15 * s, 0.6 * s, [a.x + x, a.y1 + 0.16 * s, a.z + z], K, [x * 1.4, 0, -0.5 - x]); box('armR', [a.w * 1.24, 0.24, a.d * 1.2], [a.x, a.y1 - 0.04, a.z], J2); }
  // ---- shin wraps and red cloth round the ankles ----
  for (const k of ['L', 'R']) { const g = leg(k), j = 'leg' + k; for (const [y, r] of [[0.3, 0.1], [0.42, -0.1]]) box(j, [g.w * 1.1, g.h * 0.08, g.d * 1.1], [g.x, g.y0 + g.h * y, g.z], W1, [0, 0, r]); box(j, [g.w * 1.14, g.h * 0.1, g.d * 1.14], [g.x, g.y0 + g.h * 0.12, g.z], R); }
  // ---- the scars burn brighter while he's awake ----
  let k = 0, t = 0; f.extras.push((dt, fi) => { if (fi.who !== 'garoku') return; k = ease(k, fi.wild ? 1 : 0, dt, 4); t += dt; const p = 0.55 + 0.25 * Math.sin(t * 3) + 0.45 * k * (0.7 + 0.3 * Math.sin(t * 9)); if (fi.gal) RG.color.setRGB(0.55 * p, 0.35 * p, 1); else RG.color.setRGB(Math.min(1, p * 1.2), 0.06 * p + 0.3 * k * p, 0.1 * p); });
}

// ================= Gale Fist =================
export function galeOutfit(f, put, { T, Hd, arm, tw, th, td, tx, tz, waist }) {
  const { box, cone, raw, mesh, leg } = kit(f, put, 'gale');
  const W1 = L(0xf2f6f8), Bl = L(0x2bb8e8), Bd = L(0x1680b8), HAIR = L(0x2a2f3a), SOLE = L(0x5a3f2a), WR = B(0x8fe9ff);
  const hw = Hd.max.x - Hd.min.x, hh = Hd.max.y - Hd.min.y, hd = Hd.max.z - Hd.min.z, hx = (Hd.max.x + Hd.min.x) / 2, hz = (Hd.max.z + Hd.min.z) / 2, top = Hd.max.y, hy = Hd.min.y + hh * 0.72;
  // ---- hair tied up in a knot, a headband with tails that blow behind him ----
  box('head', [hw * 1.04, hh * 0.2, hd * 1.04], [hx, top - hh * 0.04, hz], HAIR); box('head', [hw * 1.0, hh * 0.5, 0.12], [hx, hy - hh * 0.06, Hd.min.z - 0.05], HAIR);
  put('gale', 'head', new THREE.IcosahedronGeometry(hw * 0.2, 0), [hx, top + hh * 0.16, hz - hd * 0.18], HAIR); box('head', [hw * 0.24, hh * 0.07, hw * 0.24], [hx, top + hh * 0.04, hz - hd * 0.18], Bl);
  put('gale', 'head', new THREE.CylinderGeometry(hw / 2 + 0.04, hw / 2 + 0.04, 0.22, 18, 1, true).scale(1, 1, hd / hw), [hx, hy, hz], L(0x2bb8e8, { side: THREE.DoubleSide }));
  box('head', [0.2, 0.2, 0.1], [hx, hy, Hd.min.z - 0.06], Bd);
  const ribbon = (n, w, m1, m2) => chain(n, (g, i) => { const len = 0.32; g.userData.len = len; const b = mesh(new THREE.BoxGeometry(w * (1 - i * 0.08), 0.04, len + 0.03), i % 2 ? m2 : m1); b.position.z = -len / 2; g.add(b); });
  const bands = [-1, 1].map((s) => { const r = ribbon(4, 0.15, Bl, Bd); raw('head', r[0]); r[0].position.set(hx + s * 0.08, hy - 0.02, Hd.min.z - 0.1); Object.assign(r, { s, dn: -1, x0: 0.2, hang: 1.1, y0: 0 }); return r; });
  // ---- scarf round his neck, its two tails streaming back ----
  put('gale', 'torso', new THREE.TorusGeometry(tw * 0.3, 0.13, 6, 14).scale(1, td / tw * 1.25, 1), [tx, T.max.y - 0.02, tz], Bl, [Math.PI / 2, 0, 0]);
  const scarf = [-1, 1].map((s) => { const r = ribbon(6, 0.44, Bl, Bd); raw('torso', r[0]); r[0].position.set(tx + s * tw * 0.12, T.max.y - 0.08, T.min.z - 0.12); Object.assign(r, { s, dn: -1, x0: 0.25, hang: 1.0, y0: 0 }); return r; });
  // ---- the gi: crossed lapels, a sash with tails ----
  for (const s of [-1, 1]) box('torso', [0.22, th * 0.98, 0.05], [tx + s * tw * 0.15, T.min.y + th * 0.52, T.max.z + 0.03 + (s > 0 ? 0.02 : 0)], Bd, [0, 0, s * 0.42]);
  box('torso', [tw * 1.06, 0.32, td * 1.12], [tx, waist, tz], Bd); box('torso', [0.3, 0.3, 0.12], [tx + tw * 0.3, waist, T.max.z + 0.07], W1);
  const sash = [0.05, -0.05].map((r0, i) => { const r = ribbon(3, 0.18, W1, Bl); raw('torso', r[0]); r[0].position.set(tx + tw * (0.3 + i * 0.08), waist - 0.1, T.max.z + 0.1); Object.assign(r, { s: i ? -1 : 1, dn: 1, x0: 1.0 + r0, hang: 0.4, y0: Math.PI }); return r; });
  // ---- clouds on his shoulders, wraps and rings of wind round his forearms ----
  const rings = [];
  for (const k of ['L', 'R']) { const a = arm(k), j = 'arm' + k;
    for (const [x, y, z, r] of [[0, 0.08, 0, 0.3], [0.22, -0.04, 0.16, 0.22], [-0.2, -0.02, -0.16, 0.24], [0.06, -0.12, -0.22, 0.2], [-0.08, -0.1, 0.22, 0.2]]) put('gale', j, new THREE.IcosahedronGeometry(r * a.w * 1.6, 0), [a.x + x * a.w, a.y1 + y, a.z + z * a.d], W1);
    box(j, [a.w * 1.18, 0.08, a.d * 1.18], [a.x, a.y1 - 0.2, a.z], Bl);
    box(j, [a.w * 1.12, 0.18, a.d * 1.12], [a.x, a.y0 + 0.18, a.z], W1, [0.07, 0, 0]); box(j, [a.w * 1.12, 0.18, a.d * 1.12], [a.x, a.y0 + 0.42, a.z], W1, [-0.05, 0, 0]); box(j, [a.w * 1.13, 0.1, a.d * 1.13], [a.x, a.y0 + 0.6, a.z], Bl);
    for (let i = 0; i < 2; i++) { const o = new THREE.Mesh(new THREE.TorusGeometry(a.w * (0.95 + i * 0.18), 0.03, 3, 22, TAU * 0.78), WR); raw(j, o); o.position.set(a.x, a.y0 + 0.5 + i * 0.32, a.z); o.userData = { i, y: o.position.y }; rings.push(o); } }
  // ---- wide trousers gathered at the ankle, sandals ----
  for (const k of ['L', 'R']) { const g = leg(k), j = 'leg' + k; box(j, [g.w * 1.3, g.h * 0.36, g.d * 1.3], [g.x, g.y0 + g.h * 0.34, g.z], Bd); box(j, [g.w * 1.12, g.h * 0.1, g.d * 1.12], [g.x, g.y0 + g.h * 0.12, g.z], W1); box(j, [g.w * 1.16, g.h * 0.04, g.d * 1.28], [g.x, g.y0 + 0.02, g.z + g.d * 0.06], SOLE); }
  // ---- the wind: tails stream out further the faster he goes, and the rings spin; harder when he's awake ----
  let k = 0, t = 0;
  f.extras.push((dt, fi, st) => {
    if (fi.who !== 'gale') return; const go = speedOf(st); k = ease(k, fi.wild ? 1 : 0, dt, 4); t += dt * (1 + go * 0.8 + k); const blow = Math.min(1, 0.25 + go * 0.7 + k * 0.5);
    const flow = (r, amp) => r.forEach((g, i) => { const w = Math.sin(t * 6 - i * 0.9) * amp * blow; if (!i) g.rotation.set(r.dn * (r.x0 + r.hang * (1 - blow)) + w * 0.5, r.y0 + r.s * 0.2 * blow + Math.sin(t * 4.4 + r.s) * amp * 0.4, 0); else g.rotation.set(-0.14 * (1 - 0.6 * blow) + w, Math.sin(t * 4.4 - i * 0.7 + r.s) * amp * (0.6 + blow), Math.sin(t * 5 - i) * 0.2 * blow); });
    for (const r of bands) flow(r, 0.25); for (const r of scarf) flow(r, 0.3); for (const r of sash) flow(r, 0.2);
    for (const o of rings) { o.rotation.set(Math.PI / 2 + 0.25 * Math.sin(t * 2 + o.userData.i), 0, t * (o.userData.i ? -5 : 7) * (1 + 1.5 * k)); o.scale.setScalar(1 + 0.35 * k + 0.05 * Math.sin(t * 8)); }
    WR.color.setRGB(0.56 + 0.44 * k, 0.91 + 0.09 * k, 1);
  });
}

// ================= Ember Core =================
export function emberOutfit(f, put, { T, Hd, arm, tw, th, td, tx, tz, waist }) {
  const { box, cone, raw, mesh, leg } = kit(f, put, 'ember');
  const M1 = L(0x221c1a), P1 = L(0x3a2f2a), M2 = L(0x2e2622), hot = B(0xff6a1a), F1 = B(0xff7a1c), F2 = B(0xffd27a);
  const hw = Hd.max.x - Hd.min.x, hh = Hd.max.y - Hd.min.y, hd = Hd.max.z - Hd.min.z, hx = (Hd.max.x + Hd.min.x) / 2, hy = (Hd.max.y + Hd.min.y) / 2, hz = (Hd.max.z + Hd.min.z) / 2, top = Hd.max.y, fz = Hd.max.z, cy = T.min.y + th * 0.64;
  // ---- a crown of flame, an iron band under it, an iron jaw ----
  box('head', [hw * 1.06, hh * 0.12, hd * 1.06], [hx, top - hh * 0.12, hz], M1); for (let i = 0; i < 6; i++) box('head', [0.08, 0.08, 0.04], [hx + Math.cos(i / 6 * TAU) * hw * 0.53, top - hh * 0.12, hz + Math.sin(i / 6 * TAU) * hd * 0.53], P1);
  const flames = [];
  for (const [x, z, h, r] of [[0, 0, 1.0, 0.2], [-0.3, 0.1, 0.7, 0.15], [0.3, 0.1, 0.7, 0.15], [-0.18, -0.25, 0.8, 0.16], [0.18, -0.25, 0.8, 0.16], [0, 0.3, 0.55, 0.13]]) {
    for (const [m, s] of [[F1, 1], [F2, 0.55]]) { const o = new THREE.Mesh(new THREE.ConeGeometry(hw * r * s, hh * h * s, 5), m); raw('head', o); o.position.set(hx + x * hw, top + hh * h * s * 0.5 - 0.04, hz + z * hd + (s < 1 ? hd * 0.04 : 0)); o.userData = { h: hh * h * s, y: top - 0.04, ph: x * 7 + z * 5 }; flames.push(o); } }
  box('head', [hw * 0.84, hh * 0.24, 0.1], [hx, hy - hh * 0.3, fz + 0.04], M1); for (let i = 0; i < 3; i++) box('head', [hw * 0.62, 0.035, 0.04], [hx, hy - hh * (0.24 + i * 0.07), fz + 0.1], hot);
  // ---- the furnace in his chest ----
  box('torso', [tw * 0.5, th * 0.4, 0.12], [tx, cy, T.max.z + 0.05], M1); put('ember', 'torso', new THREE.CylinderGeometry(0.27, 0.27, 0.06, 12).rotateX(Math.PI / 2), [tx, cy, T.max.z + 0.13], hot);
  put('ember', 'torso', new THREE.TorusGeometry(0.32, 0.06, 4, 12), [tx, cy, T.max.z + 0.13], P1); for (let i = 0; i < 4; i++) box('torso', [0.08, 0.08, 0.04], [tx + (i % 2 ? 1 : -1) * tw * 0.2, cy + (i < 2 ? 1 : -1) * th * 0.15, T.max.z + 0.12], P1);
  for (const s of [-1, 1]) box('torso', [0.2, th * 0.42, 0.07], [tx + s * tw * 0.2, cy + th * 0.3, T.max.z + 0.03], P1);
  box('torso', [tw * 1.08, 0.3, td * 1.14], [tx, waist, tz], M1); box('torso', [0.34, 0.2, 0.05], [tx, waist, T.max.z + td * 0.08], hot); for (const s of [-1, 1]) box('torso', [tw * 0.3, 0.6, 0.07], [tx + s * tw * 0.28, waist - 0.42, T.max.z + 0.04], M2, [0.05, 0, s * 0.06]);
  // ---- iron shoulders with a glowing seam, heavy gauntlets with grills, knuckle plates ----
  for (const k of ['L', 'R']) { const a = arm(k), j = 'arm' + k;
    box(j, [a.w * 1.26, 0.34, a.d * 1.28], [a.x, a.y1 + 0.02, a.z], M1); box(j, [a.w * 1.18, 0.2, a.d * 1.2], [a.x, a.y1 - 0.24, a.z], M2); box(j, [a.w * 1.28, 0.05, a.d * 1.3], [a.x, a.y1 - 0.14, a.z], hot); box(j, [0.1, 0.1, 0.05], [a.x, a.y1 + 0.02, a.z + a.d * 0.7], P1);
  }
  // ---- iron boots and knee plates ----
  for (const k of ['L', 'R']) { const g = leg(k), j = 'leg' + k; box(j, [g.w * 1.18, g.h * 0.3, g.d * 1.2], [g.x, g.y0 + g.h * 0.15, g.z + g.d * 0.03], M1); box(j, [g.w * 0.8, 0.05, 0.04], [g.x, g.y0 + g.h * 0.06, g.z + g.d * 0.64], hot); box(j, [g.w * 0.9, g.h * 0.14, 0.12], [g.x, g.y0 + g.h * 0.55, g.z + g.d * 0.56], M2); box(j, [g.w * 1.2, g.h * 0.05, g.d * 1.22], [g.x, g.y0 + g.h * 0.3, g.z], P1); }
  // ---- everything burns hotter when he's awake ----
  let t = 0;
  f.extras.push((dt, fi) => {
    if (fi.who !== 'ember') return; const k = fi.ventK || 0; t += dt; const p = 0.8 + 0.2 * Math.sin(t * 6); hot.color.setRGB(1, (0.3 + 0.5 * k) * p, (0.06 + 0.3 * k) * p);
    for (const o of flames) { const u = o.userData, s = (1 + 0.6 * k) * (0.85 + 0.18 * Math.sin(t * 11 + u.ph) + 0.08 * Math.sin(t * 23 + u.ph * 2)); o.scale.set(1 + 0.2 * k, s, 1 + 0.2 * k); o.position.y = u.y + u.h * s * 0.5; o.rotation.z = 0.08 * Math.sin(t * 7 + u.ph); }
    F2.color.setRGB(1, 0.82 + 0.18 * k, 0.48 + 0.4 * k);
  });
}

// ================= Riftbound's legs =================
// armour down his legs to match the rest of him: dark plates, a blue line down one and a red one down the other
export function riftLegs(f, put, side) {
  const { box, cone, leg } = kit(f, put, 'rift'), C1 = L(0x1a1f3a), C2 = L(0x0b0d1b), C3 = L(0x2a2f55), rb = B(0x2f86ff), rr = B(0xff2238);
  for (const k of ['L', 'R']) { const g = leg(k), j = 'leg' + k, m = (k === 'L') === (side > 0) ? rb : rr;
    box(j, [g.w * 1.14, g.h * 0.42, g.d * 1.16], [g.x, g.y0 + g.h * 0.22, g.z], C2); box(j, [g.w * 0.92, g.h * 0.16, 0.12], [g.x, g.y0 + g.h * 0.55, g.z + g.d * 0.56], C1); cone(j, 0.1, 0.36, [g.x, g.y0 + g.h * 0.55, g.z + g.d * 0.66], C3, [1.4, 0, 0], 4);
    box(j, [0.06, g.h * 0.4, 0.04], [g.x, g.y0 + g.h * 0.24, g.z + g.d * 0.6], m); box(j, [g.w * 1.2, g.h * 0.05, g.d * 1.32], [g.x, g.y0 + 0.02, g.z + g.d * 0.06], C1); }
}
