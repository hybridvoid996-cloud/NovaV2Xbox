// What Rusty Hook wears: an old fisherman. A sou'wester hat with a little hook stuck in the band, white hair, big bushy
// eyebrows, a red nose, a moustache and a long white beard down his chest. A thick knit jumper with a rolled collar,
// braces, a rope belt with a lantern on it, a rusty chain slung across him and tall rubber boots. His right hand is a
// big rusty fishing hook with chain wound round the wrist. When he's awakened the hook grows and glows like the sea at
// night, the lantern burns brighter and a ring of chain turns behind him.
// His moves set f.hookHot (0 to 1, how hard the hook glows; it dies away by itself) and f.hookOut (the hook is off on
// its chain, so his hand is empty).
import * as THREE from '/vendor/three/three.module.min.js';
import { makeHook, rustMat, TEAL } from './fx-hook.mjs?v=1';

const TAU = Math.PI * 2;
export function hookOutfit(f, put, { T, Hd, arm, tw, th, td, tx, tz, waist }) {
  const L = (c) => new THREE.MeshLambertMaterial({ color: c, flatShading: true }), B = (c) => new THREE.MeshBasicMaterial({ color: c });
  const box = (j, s, p, m, r) => put('rusty', j, new THREE.BoxGeometry(...s), p, m, r), raw = (j, o) => { const g = box(j, [0.01, 0.01, 0.01], [0, 0, 0], B(0)).parent; g.children.pop(); g.add(o); o.traverse((q) => { q.frustumCulled = false; }); return o; };
  const HAT = L(0x1f4450), HAT2 = L(0x163540), BAND = L(0x4a2e1a), HAIR = L(0xc9c6be), WHITE = L(0xeeebe3), GREY = L(0xcbc7bc), NOSE = L(0xd2856a), KNIT = L(0x34506a), KNIT2 = L(0x2a4157), STRAP = L(0x4a2f1c), ROPE = L(0x9c7c4c), IRON = L(0x3a3532), BOOT = L(0x2a3a2e), BOOT2 = L(0x3a4d3e), rust = rustMat();
  const hw = Hd.max.x - Hd.min.x, hh = Hd.max.y - Hd.min.y, hd = Hd.max.z - Hd.min.z, hx = (Hd.max.x + Hd.min.x) / 2, hy = (Hd.max.y + Hd.min.y) / 2, hz = (Hd.max.z + Hd.min.z) / 2, top = Hd.max.y, fz = Hd.max.z;
  // ---- the hat: a sou'wester, its brim longer at the back ----
  put('rusty', 'head', new THREE.CylinderGeometry(hw * 0.5, hw * 0.6, hh * 0.4, 10), [hx, top + hh * 0.16, hz], HAT);
  put('rusty', 'head', new THREE.CylinderGeometry(hw * 0.47, hw * 0.5, hh * 0.06, 10), [hx, top + hh * 0.37, hz], HAT2);
  put('rusty', 'head', new THREE.CylinderGeometry(hw * 0.92, hw * 0.92, 0.07, 16).scale(1, 1, 1.15), [hx, top - hh * 0.05, hz - hd * 0.08], HAT, [-0.12, 0, 0]);
  put('rusty', 'head', new THREE.CylinderGeometry(hw * 0.61, hw * 0.62, hh * 0.11, 10), [hx, top + hh * 0.02, hz], BAND);
  { const k = raw('head', makeHook(rust, B(0xd8c2b0))); k.scale.setScalar(0.085); k.position.set(hx + hw * 0.36, top + hh * 0.13, hz + hd * 0.42); k.rotation.set(0, -0.9, 0.3); }
  // ---- white hair, eyebrows, nose, moustache, beard ----
  for (const s of [-1, 1]) { box('head', [0.12, hh * 0.38, hd * 0.62], [hx + s * hw * 0.53, hy - hh * 0.02, hz - hd * 0.1], HAIR); box('head', [hw * 0.3, hh * 0.1, 0.12], [hx + s * hw * 0.21, hy + hh * 0.19, fz + 0.05], WHITE, [0, 0, s * -0.22]); }
  box('head', [hw * 0.92, hh * 0.42, 0.12], [hx, hy - hh * 0.04, Hd.min.z - 0.05], HAIR);
  box('head', [hw * 0.16, hh * 0.2, 0.15], [hx, hy - hh * 0.02, fz + 0.07], NOSE);
  box('head', [hw * 0.62, hh * 0.11, 0.13], [hx, hy - hh * 0.18, fz + 0.08], WHITE);
  for (const s of [-1, 1]) { box('head', [hw * 0.13, hh * 0.24, 0.11], [hx + s * hw * 0.31, hy - hh * 0.28, fz + 0.07], WHITE, [0, 0, s * 0.22]); box('head', [0.12, hh * 0.5, hd * 0.5], [hx + s * hw * 0.49, hy - hh * 0.22, hz + hd * 0.18], GREY); }
  box('head', [hw * 0.98, hh * 0.4, hd * 0.36], [hx, Hd.min.y + hh * 0.12, fz - hd * 0.12], WHITE);
  box('head', [hw * 0.84, hh * 0.36, hd * 0.3], [hx, Hd.min.y - hh * 0.14, fz - hd * 0.08], GREY, [0.12, 0, 0]);
  box('head', [hw * 0.6, hh * 0.3, hd * 0.26], [hx, Hd.min.y - hh * 0.38, fz - hd * 0.02], WHITE, [0.2, 0, 0]);
  put('rusty', 'head', new THREE.ConeGeometry(hw * 0.26, hh * 0.42, 5), [hx, Hd.min.y - hh * 0.62, fz + hd * 0.04], GREY, [Math.PI + 0.25, 0, 0]);
  // ---- the jumper, braces, rope belt, chain and lantern ----
  put('rusty', 'torso', new THREE.TorusGeometry(tw * 0.3, 0.13, 6, 14).scale(1, td / tw * 1.2, 1), [tx, T.max.y - 0.04, tz], KNIT, [Math.PI / 2, 0, 0]);
  for (let i = -1; i <= 1; i++) box('torso', [0.1, th * 0.72, 0.05], [tx + i * tw * 0.2, T.min.y + th * 0.42, T.max.z + 0.025], KNIT2);
  for (const s of [-1, 1]) { box('torso', [0.13, th * 1.02, 0.05], [tx + s * tw * 0.3, T.min.y + th * 0.5, T.max.z + 0.05], STRAP); box('torso', [0.13, th * 1.02, 0.05], [tx + s * tw * 0.3, T.min.y + th * 0.5, T.min.z - 0.05], STRAP); box('torso', [0.13, 0.13, 0.06], [tx + s * tw * 0.3, T.min.y + th * 0.12, T.max.z + 0.08], IRON); }
  put('rusty', 'torso', new THREE.TorusGeometry(tw * 0.56, 0.085, 5, 20).scale(1, td / tw * 1.12, 1), [tx, waist, tz], ROPE, [Math.PI / 2, 0, 0]);
  box('torso', [0.24, 0.2, 0.12], [tx + tw * 0.12, waist, T.max.z + 0.1], ROPE, [0, 0, 0.5]);
  const lg = new THREE.TorusGeometry(0.16, 0.05, 4, 8).scale(0.72, 1, 1), sling = (z, k) => { for (let i = 0; i < 11; i++) { const u = i / 10, l = new THREE.Mesh(lg, rust); l.castShadow = true; raw('torso', l); l.position.set(tx + k * tw * (-0.44 + 0.88 * u), T.max.y - 0.12 - th * 0.74 * u, z); l.rotation.set(i % 2 ? Math.PI / 2 : 0, 0, k * -0.75); } };
  sling(T.max.z + 0.1, 1); sling(T.min.z - 0.1, -1);
  const lamp = B(0x6ff2d6), lx = tx - tw * 0.56, ly = waist - 0.36, lz = tz + td * 0.18;
  box('torso', [0.3, 0.05, 0.3], [lx, ly + 0.24, lz], IRON); box('torso', [0.3, 0.05, 0.3], [lx, ly - 0.24, lz], IRON); for (const [x, z] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) box('torso', [0.04, 0.48, 0.04], [lx + x * 0.13, ly, lz + z * 0.13], IRON);
  const flame = put('rusty', 'torso', new THREE.OctahedronGeometry(0.12).scale(1, 1.5, 1), [lx, ly, lz], lamp); put('rusty', 'torso', new THREE.TorusGeometry(0.1, 0.025, 4, 8), [lx, ly + 0.34, lz], IRON);
  // ---- the hook hand, chain round the wrist, rope round the other ----
  const a = arm('R'), hot = B(0xd8c2b0), hk = raw('armR', makeHook(rust, hot)); hk.position.set(a.x, a.y0 + 0.02, a.z); hk.rotation.set(0, -Math.PI / 2, 0); hk.scale.setScalar(0.56);
  box('armR', [a.w * 1.22, 0.24, a.d * 1.22], [a.x, a.y0 + 0.14, a.z], IRON);
  for (let i = 0; i < 3; i++) { const o = new THREE.Mesh(new THREE.TorusGeometry(a.w * 0.6, 0.06, 4, 12), rust); o.castShadow = true; raw('armR', o); o.position.set(a.x, a.y0 + 0.38 + i * 0.22, a.z); o.rotation.set(Math.PI / 2 + (i % 2 ? 0.25 : -0.25), 0, 0); }
  { const b = arm('L'); for (let i = 0; i < 2; i++) put('rusty', 'armL', new THREE.TorusGeometry(b.w * 0.6, 0.055, 4, 12), [b.x, b.y0 + 0.36 + i * 0.2, b.z], ROPE, [Math.PI / 2, 0, i * 0.3]); }
  // ---- boots ----
  for (const k of ['L', 'R']) { const m = f.j['leg' + k].children.find((c) => c.isMesh); m.geometry.computeBoundingBox(); const b = m.geometry.boundingBox, w = b.max.x - b.min.x, d = b.max.z - b.min.z, h = b.max.y - b.min.y, x = (b.max.x + b.min.x) / 2, z = (b.max.z + b.min.z) / 2;
    box('leg' + k, [w * 1.14, h * 0.5, d * 1.14], [x, b.min.y + h * 0.25, z], BOOT); box('leg' + k, [w * 1.24, h * 0.1, d * 1.24], [x, b.min.y + h * 0.5, z], BOOT2); box('leg' + k, [w * 1.18, h * 0.06, d * 1.3], [x, b.min.y + h * 0.03, z + d * 0.05], IRON); }
  // ---- awakened: a ring of chain turning behind him ----
  const halo = new THREE.Group(); raw('torso', halo); halo.position.set(tx, T.max.y + 0.3, T.min.z - 0.7); const hg = new THREE.TorusGeometry(0.22, 0.065, 4, 8).scale(0.72, 1, 1), hm = rustMat({ emissive: new THREE.Color(0) });
  for (let i = 0; i < 18; i++) { const w = i / 18 * TAU, l = new THREE.Mesh(hg, hm); l.position.set(Math.cos(w) * 1.5, Math.sin(w) * 1.5, 0); l.rotation.set(i % 2 ? 0 : Math.PI / 2, 0, w); halo.add(l); }
  { const k = makeHook(hm, hot); k.scale.setScalar(0.26); k.position.set(0, -1.5, 0); halo.add(k); } halo.visible = false;
  let k = 0, t0 = 0; f.hookHot = 0; f.hookOut = false; const teal = new THREE.Color(TEAL), pale = new THREE.Color(0xd8c2b0), lampC = new THREE.Color(0x6ff2d6), white = new THREE.Color(0xeafffa);
  f.extras.push((dt, fi, st) => {
    if (fi.who !== 'rusty') { if (halo.visible) halo.visible = false; return; } const wild = fi.wild ? 1 : 0, hit = st && st.attack ? 1 : 0; k += (wild - k) * (1 - Math.exp(-dt * 4)); t0 += dt; fi.hookHot = Math.max(0, fi.hookHot - dt * 1.3);
    const glow = Math.min(1, Math.max(k * 0.85, fi.hookHot, hit * 0.35)); hot.color.copy(pale).lerp(teal, glow); hk.visible = !fi.hookOut; hk.scale.setScalar(0.56 * (1 + 0.3 * k + 0.1 * hit + 0.15 * fi.hookHot));
    lamp.color.copy(lampC).lerp(white, k * (0.6 + 0.4 * Math.sin(t0 * 9))); flame.scale.setScalar(1 + 0.6 * k + 0.12 * Math.sin(t0 * 13));
    halo.visible = k > 0.03; if (halo.visible) { halo.rotation.z = t0 * 0.8; halo.scale.setScalar(k * (1 + 0.03 * Math.sin(t0 * 2))); hm.emissive.setRGB(0.02, 0.45 * k, 0.38 * k); }
  });
}
