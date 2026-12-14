// What each fighter looks like. Everyone wears the same plain avatar:
//   Dragon Slayer    a purple dragon glow, eyes and fist. His moves are in moves.mjs
//   Monster Garoku   a red one. Awakened he turns black all over and grows horns. His moves are in moves-garoku.mjs
//   Gale Fist        white and sky blue, a boxer whose punches turn into wind. His moves are in moves-gale.mjs
//   Riftbound        admin only. Blue, red and purple: he bends space. His moves are in moves-rift.mjs
//   Ember Core       orange and gold fire, a furnace in his chest and two vents on his back. His moves are in moves-ember.mjs
import * as THREE from '/vendor/three/three.module.min.js';
import { STYLES } from './anims.mjs?v=13';
import { byId } from './items.mjs?v=1';

// img = the picture in the menus, aura = the colours he has until you put an aura on
export const FIGHTERS = {
  dragon: { id: 'dragon', name: 'Dragon Slayer', img: '/Img/battleground/dragon-slayer.png', style: STYLES.dragon, main: 0x9b6bff, pale: 0xe9e0ff, wear: [0x2a2140, 0x16141c], aura: { c: 0x8f5cff, eye: 0xd8c8ff, fist: 0x8a4dff, core: 0xe9dcff } },
  gale: { id: 'gale', name: 'Gale Fist', img: '/Img/battleground/gale-fist.png', style: STYLES.gale, main: 0x5fd8ff, pale: 0xe6fbff, wear: [0xe9eff3, 0x1c5f8a], aura: { c: 0x2fa6e0, eye: 0xeafcff, fist: 0x4fcfff, core: 0xffffff } },
  ember: { id: 'ember', name: 'Ember Core', img: '/Img/battleground/ember-core.png', style: STYLES.ember, main: 0xff7a1c, pale: 0xffe2b0, wear: [0x2b211d, 0x3a2217], aura: { c: 0xff7414, eye: 0xffd27a, fist: 0xff7a1c, core: 0xfff1c8 } },
  rift: { id: 'rift', name: 'Riftbound', admin: true, img: '/Img/battleground/riftbound.svg', style: STYLES.rift, main: 0x7f6bff, pale: 0xe2dcff, wear: [0x161a2e, 0x0e1020], aura: { c: 0x6a4dff, eye: 0xbfe6ff, fist: 0x8a5cff, core: 0xf0e8ff } },
  garoku: { id: 'garoku', name: 'Monster Garoku', img: '/Img/battleground/monster-garoku.png', style: STYLES.garoku, main: 0xff1e2c, pale: 0xffc2bd, wear: [0x161013, 0x3a0a10], aura: { c: 0xff1424, eye: 0xff5a50, fist: 0xff1a28, core: 0xffd9d2 } },
};

export const DRAGON_SLAYER = {
  id: 'dragon-slayer',
  name: 'Dragon Slayer',
  colors: { skin: 0xc68e6a, shirt: 0x33507f, pants: 0x2c2f36 },   // same plain avatar for everyone
};

// ---------- look ----------
// Every fighter wears the same plain avatar. What makes Dragon Slayer different is
// the purple glow: a soft rim light around the body plus glowing eyes, which flare
// up during his moves (main.mjs sets f.auraTarget).
export function dressFighter(f, who = 'dragon') { addAura(f, 0x8f5cff, 0xd8c8ff, 0.28); fistFlame(f, 0x8a4dff, 0xe9dcff); horns(f); vents(f); gloves(f); outfit(f); setFighter(f, who); }
// turn this body into somebody else. aura = an aura they picked (a_violet = none, so it keeps the fighter's own colours)
export function setFighter(f, who, aura) {
  const F = FIGHTERS[who] || FIGHTERS.dragon, i = aura && aura !== 'a_violet' && byId[aura] && byId[aura].kind === 'Aura' ? byId[aura] : F.aura;
  f.who = F.id; f.style = { ...F.style, glow: i.fist }; if (F.wear) { f.mats[1].color.setHex(F.wear[0]); f.mats[2].color.setHex(F.wear[1]); } f.auraC.set(i.c); f.auraEye.set(i.eye); f.fist.uC.value.set(i.fist); f.fist.uW.value.set(i.core); f.hornM.emissive.set(i.c).multiplyScalar(0.55);
}
// two jagged horns like the ones on his mark. They push out when he awakens
function horns(f) {
  const hb = f.parts.geos.head.boundingBox, top = hb.max.y - 0.1, mat = f.hornM = new THREE.MeshLambertMaterial({ color: 0x0b0507, emissive: 0x700008, flatShading: true }), g = new THREE.Group();
  const spike = (p, w) => { const c = new THREE.CatmullRomCurve3(p.map((q) => new THREE.Vector3(...q))), t = new THREE.TubeGeometry(c, 7, w, 5), a = t.attributes.position, v = new THREE.Vector3(); for (let i = 0; i <= 7; i++) { c.getPointAt(i / 7, v); const k = (1 - i / 7) ** 0.8 + 0.02; for (let j = 0; j <= 5; j++) { const n = i * 6 + j; a.setXYZ(n, v.x + (a.getX(n) - v.x) * k, v.y + (a.getY(n) - v.y) * k, v.z + (a.getZ(n) - v.z) * k); } } t.computeVertexNormals(); return new THREE.Mesh(t, mat); };
  for (const s of [-1, 1]) g.add(spike([[s * 0.34, 0, 0.12], [s * 0.6, 0.34, 0.2], [s * 0.56, 0.8, 0.02], [s * 0.82, 1.3, -0.12]], 0.15), spike([[s * 0.58, 0.46, 0.1], [s * 0.86, 0.66, 0.12], [s * 1.08, 1, 0]], 0.09));
  g.position.y = top; g.scale.setScalar(0.001); g.visible = false; f.j.head.add(g); f.horn = 0;
  f.extras.push((dt) => { const to = f.who === 'garoku' && f.wild ? 1 : 0; if (!to && !g.visible) return; f.horn += (to - f.horn) * (1 - Math.exp(-dt * 7)); g.visible = f.horn > 0.02; g.scale.setScalar(Math.max(0.001, f.horn)); mat.emissive.setHex(f.gal ? 0x5a2ad8 : 0x700008); f.eyes.forEach((e, i) => { const k = f.horn; e.rotation.z = (i ? -0.5 : 0.5) * k; e.scale.set(1 + 1.1 * k, 1 - 0.15 * k, 1); }); });
}

// Ember Core's furnace: two vents on his back, dark metal with a glowing grill. Only he has them. They burn
// brighter while he's awakened (and moves find them in f.vents to blow fire out of them)
function vents(f) {
  const m0 = f.j.torso.children.find((c) => c.isMesh); if (!m0) return; m0.geometry.computeBoundingBox(); const bb = m0.geometry.boundingBox, w = bb.max.x - bb.min.x, h = bb.max.y - bb.min.y;
  const shell = new THREE.MeshLambertMaterial({ color: 0x1b1716, flatShading: true }), hot = new THREE.MeshBasicMaterial({ color: 0xff6a1a }), line = new THREE.LineBasicMaterial({ color: 0x080505 }), g = new THREE.Group(), list = [];
  for (const s of [-1, 1]) {
    const geo = new THREE.BoxGeometry(w * 0.24, h * 0.44, w * 0.2), box = new THREE.Mesh(geo, shell); box.position.set(s * w * 0.24, bb.min.y + h * 0.6, bb.min.z - w * 0.06); box.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo), line));
    for (let i = 0; i < 3; i++) { const bar = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.17, h * 0.07), hot); bar.position.set(0, (i - 1) * h * 0.12, -w * 0.101); bar.rotation.y = Math.PI; box.add(bar); }
    g.add(box); list.push(box);
  }
  g.visible = false; m0.add(g); f.vents = list; f.ventK = 0;
  f.extras.push((dt, fi) => { const on = fi.who === 'ember'; if (g.visible !== on) g.visible = on; if (!on) return; fi.ventK += ((fi.wild ? 1 : 0) - fi.ventK) * (1 - Math.exp(-dt * 4)); const p = 0.8 + 0.2 * Math.sin(performance.now() * 0.007); hot.color.setRGB(1, (0.22 + 0.5 * fi.ventK) * p, (0.04 + 0.3 * fi.ventK) * p); });
}

// Ember Core's gloves: heavy dark metal gauntlets over his fists with seams that glow. Warm when he's awakened,
// white-hot when a move turns them up (f.gloveHot, 0 to 1, set every frame by the move and dying away by itself)
function gloves(f) {
  const shell = new THREE.MeshLambertMaterial({ color: 0x221c1a, flatShading: true }), plate = new THREE.MeshLambertMaterial({ color: 0x3a2f2a, flatShading: true }), hot = new THREE.MeshBasicMaterial({ color: 0xff6a1a }), line = new THREE.LineBasicMaterial({ color: 0x080505 }), out = {};
  for (const k of ['L', 'R']) {
    const arm = f.j['arm' + k], m0 = arm.children.find((c) => c.isMesh); if (!m0) continue; m0.geometry.computeBoundingBox(); const bb = m0.geometry.boundingBox, w = bb.max.x - bb.min.x, d = bb.max.z - bb.min.z, cx = (bb.max.x + bb.min.x) / 2, cz = (bb.max.z + bb.min.z) / 2, y0 = bb.min.y;
    const g = new THREE.Group(), box = (sx, sy, sz, x, y, z, mat) => { const geo = new THREE.BoxGeometry(sx, sy, sz), b = new THREE.Mesh(geo, mat); b.position.set(x, y, z); if (mat !== hot) b.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo), line)); g.add(b); return b; };
    box(w * 1.2, 0.62, d * 1.2, cx, y0 + 0.3, cz, shell);                     // the fist
    box(w * 1.12, 0.5, d * 1.12, cx, y0 + 0.86, cz, plate);                   // the cuff
    box(w * 1.28, 0.16, d * 1.28, cx, y0 + 0.64, cz, shell);                  // the rim between
    for (let i = 0; i < 3; i++) box(w * 0.22, 0.16, 0.05, cx + (i - 1) * w * 0.34, y0 + 0.2, cz + d * 0.62, hot);      // the knuckles glow
    for (const s of [-1, 1]) box(0.05, 0.36, d * 0.5, cx + s * w * 0.62, y0 + 0.86, cz, hot);                          // seams down the sides
    box(w * 0.7, 0.07, 0.05, cx, y0 + 0.86, cz + d * 0.58, hot);
    g.visible = false; arm.add(g); out[k] = g;
  }
  f.gloves = out; f.gloveHot = 0; f.gloveK = 0;
  f.extras.push((dt, fi) => {
    const on = fi.who === 'ember'; for (const g of Object.values(out)) if (g.visible !== on) g.visible = on; if (!on) return;
    const to = Math.max(fi.wild ? 0.45 : 0.08, fi.gloveHot); fi.gloveK += (to - fi.gloveK) * (1 - Math.exp(-dt * 6)); fi.gloveHot = Math.max(0, fi.gloveHot - dt * 1.5);
    const k = fi.gloveK, p = 0.85 + 0.15 * Math.sin(performance.now() * 0.011); hot.color.setRGB(Math.min(1, 0.55 + k), Math.min(1, (0.12 + 0.95 * k) * p), Math.min(1, (0.02 + 0.85 * k * k) * p));
  });
}

// Each fighter's own outfit: their shirt and trouser colours (set in setFighter) plus a few pieces only they wear.
//   Dragon Slayer   dragon scales on his chest, a dragon head on his left shoulder, spines, small horns and claws
//   Monster Garoku  a torn crimson wrap round the waist, bandages on his forearms, black spikes on the right shoulder
//   Gale Fist       a sky blue headband with two tails, white hand wraps, a blue belt tied at the side
//   Ember Core      a furnace plate on his chest with a glowing core, a metal belt with a hot buckle (plus his gloves and vents)
function outfit(f) {
  const line = new THREE.LineBasicMaterial({ color: 0x07060a }), L = (c, o) => new THREE.MeshLambertMaterial({ color: c, flatShading: true, ...o }), B = (c) => new THREE.MeshBasicMaterial({ color: c });
  const bbOf = (j) => { const m = j.children.find((c) => c.isMesh); m.geometry.computeBoundingBox(); return m.geometry.boundingBox; };
  const T = bbOf(f.j.torso), Hd = f.parts.geos.head.boundingBox, tw = T.max.x - T.min.x, th = T.max.y - T.min.y, td = T.max.z - T.min.z, tx = (T.max.x + T.min.x) / 2, tz = (T.max.z + T.min.z) / 2, waist = T.min.y + 0.2;
  const arm = (k) => { const b = bbOf(f.j['arm' + k]); return { w: b.max.x - b.min.x, d: b.max.z - b.min.z, x: (b.max.x + b.min.x) / 2, z: (b.max.z + b.min.z) / 2, y0: b.min.y, y1: b.max.y }; };
  const sets = {};
  const put = (who, joint, geo, [x, y, z], mat, rot) => {
    const b = new THREE.Mesh(geo, mat); b.position.set(x, y, z); if (rot) b.rotation.set(...rot); if (!mat.isMeshBasicMaterial) { b.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo), line)); b.castShadow = true; }
    const S = sets[who] || (sets[who] = {}); let g = S[joint]; if (!g) { g = S[joint] = new THREE.Group(); g.visible = false; f.j[joint].add(g); } g.add(b); return b;
  };
  const box = (who, joint, sx, sy, sz, p, mat, rot) => put(who, joint, new THREE.BoxGeometry(sx, sy, sz), p, mat, rot);
  const belt = (who, mat) => box(who, 'torso', tw * 1.06, 0.32, td * 1.12, [tx, waist, tz], mat);
  // Dragon Slayer: dressed like a dragon but still a person. Scale armour on the chest, a dragon's head on his left shoulder,
  // a ridge of spines down his back and up the back of his head, two small horns swept back, claws over his knuckles
  { const V1 = L(0x3b2a63), V2 = L(0x52398c), D = L(0x15121d), H = L(0x241a38), Cl = L(0xd9ccff), G = B(0x9b6bff), E = B(0xe6dcff), hw = Hd.max.x - Hd.min.x, hd = Hd.max.z - Hd.min.z;
    const cone = (j, r, h, p, mat, rot) => put('dragon', j, new THREE.ConeGeometry(r, h, 5), p, mat, rot);
    // scales: rows of diamonds over the chest, each row tucked under the one above
    for (let r = 0; r < 4; r++) { const n = r % 2 ? 3 : 4; for (let c = 0; c < n; c++) box('dragon', 'torso', tw * 0.17, tw * 0.17, 0.07, [tx + (c - (n - 1) / 2) * tw * 0.23, T.max.y - th * 0.16 - r * th * 0.16, T.max.z + 0.05 - r * 0.004], r % 2 ? V2 : V1, [0.18, 0, Math.PI / 4]); }
    belt('dragon', D); box('dragon', 'torso', 0.34, 0.24, 0.06, [tx, waist, T.max.z + td * 0.07], G);
    // spines down the back, biggest at the shoulders
    for (let i = 0; i < 5; i++) { const s = 1 - i * 0.15; cone('torso', 0.17 * s, 0.85 * s, [tx, T.max.y - th * 0.02 - i * th * 0.2, T.min.z - 0.1 * s], H, [-0.6, 0, 0]); }
    // and up the back of the head, plus two small horns swept back
    for (let i = 0; i < 3; i++) cone('head', 0.12 - i * 0.02, 0.55 - i * 0.1, [0, Hd.max.y - 0.05 - i * 0.34, Hd.min.z - 0.04], H, [-0.75, 0, 0]);
    for (const s of [-1, 1]) cone('head', 0.12, 0.8, [s * hw * 0.4, Hd.max.y + 0.05, Hd.min.z + hd * 0.35], H, [-0.95, 0, s * 0.5]);
    // the dragon's head on his left shoulder: skull, snout, open jaw with teeth, horns and glowing eyes
    { const a = arm('L'), y = a.y1 + 0.02, z = a.z, x = a.x;
      box('dragon', 'armL', a.w * 1.32, 0.42, a.d * 1.25, [x, y, z], V1);
      box('dragon', 'armL', a.w * 0.72, 0.24, 0.5, [x, y + 0.04, z + a.d * 0.62 + 0.22], V2);
      box('dragon', 'armL', a.w * 0.62, 0.1, 0.44, [x, y - 0.2, z + a.d * 0.6 + 0.18], H, [0.35, 0, 0]);
      for (const s of [-1, 1]) { cone('armL', 0.04, 0.14, [x + s * a.w * 0.22, y - 0.1, z + a.d * 0.62 + 0.4], Cl, [Math.PI, 0, 0]); box('dragon', 'armL', 0.15, 0.09, 0.04, [x + s * a.w * 0.36, y + 0.12, z + a.d * 0.64], E); cone('armL', 0.11, 0.7, [x + s * a.w * 0.36, y + 0.38, z - a.d * 0.25], H, [-0.7, 0, s * 0.35]); }
      for (let i = 0; i < 3; i++) box('dragon', 'armL', a.w * 1.18 - i * 0.12, 0.17, a.d * 1.18 - i * 0.1, [x, y - 0.36 - i * 0.2, z], i % 2 ? V2 : V1);
    }
    // a scale plate on the right shoulder so it doesn't look bare
    { const a = arm('R'); box('dragon', 'armR', a.w * 1.28, 0.3, a.d * 1.22, [a.x, a.y1 - 0.02, a.z], V1); cone('armR', 0.09, 0.4, [a.x, a.y1 + 0.2, a.z - a.d * 0.2], H, [-0.9, 0, 0]); }
    // wrist bands and three claws over each fist
    for (const k of ['L', 'R']) { const b = arm(k); box('dragon', 'arm' + k, b.w * 1.16, 0.24, b.d * 1.16, [b.x, b.y0 + 0.78, b.z], D); box('dragon', 'arm' + k, b.w * 0.8, 0.06, 0.05, [b.x, b.y0 + 0.78, b.z + b.d * 0.6], G);
      for (let i = 0; i < 3; i++) cone('arm' + k, 0.075, 0.58, [b.x + (i - 1) * b.w * 0.3, b.y0 + 0.08, b.z + b.d * 0.62], Cl, [2.45, 0, 0]); }
  }
  // Monster Garoku
  { const R = L(0x8e1520), W1 = L(0xcfc6b8), K = L(0x0d090b);
    box('garoku', 'torso', tw * 1.07, 0.38, td * 1.13, [tx, waist + 0.04, tz], R); box('garoku', 'torso', 0.44, 0.95, 0.06, [tx - 0.32, T.min.y - 0.3, T.max.z + 0.06], R, [0.08, 0, 0.1]); box('garoku', 'torso', 0.34, 0.7, 0.06, [tx + 0.16, T.min.y - 0.2, T.max.z + 0.06], R, [0.1, 0, -0.14]);
    for (const k of ['L', 'R']) { const a = arm(k); for (const [y, r] of [[0.62, 0.12], [0.86, -0.1], [1.1, 0.07]]) box('garoku', 'arm' + k, a.w * 1.1, 0.15, a.d * 1.1, [a.x, a.y0 + y, a.z], W1, [0, 0, r]); }
    const a = arm('R'); for (const [x, z, s] of [[0, 0, 1], [0.22, -0.18, 0.75], [-0.18, 0.2, 0.7]]) put('garoku', 'armR', new THREE.ConeGeometry(0.15 * s, 0.6 * s, 5), [a.x + x, a.y1 + 0.16 * s, a.z + z], K, [x * 1.4, 0, -0.5 - x]); }
  // Gale Fist
  { const W1 = L(0xf2f6f8), Bl = L(0x2bb8e8), Bd = L(0x1680b8), hw = Hd.max.x - Hd.min.x, hd = Hd.max.z - Hd.min.z, hy = Hd.min.y + (Hd.max.y - Hd.min.y) * 0.72;
    put('gale', 'head', new THREE.CylinderGeometry(hw / 2 + 0.04, hw / 2 + 0.04, 0.22, 18, 1, true).scale(1, 1, hd / hw), [0, hy, 0], L(0x2bb8e8, { side: THREE.DoubleSide }));
    box('gale', 'head', 0.15, 0.85, 0.04, [-0.12, hy - 0.38, Hd.min.z - 0.05], Bl, [0.32, 0, 0.2]); box('gale', 'head', 0.13, 0.68, 0.04, [0.1, hy - 0.32, Hd.min.z - 0.05], Bl, [0.38, 0, -0.26]);
    for (const k of ['L', 'R']) { const a = arm(k); box('gale', 'arm' + k, a.w * 1.12, 0.18, a.d * 1.12, [a.x, a.y0 + 0.18, a.z], W1, [0.07, 0, 0]); box('gale', 'arm' + k, a.w * 1.12, 0.18, a.d * 1.12, [a.x, a.y0 + 0.42, a.z], W1, [-0.05, 0, 0]); box('gale', 'arm' + k, a.w * 1.13, 0.1, a.d * 1.13, [a.x, a.y0 + 0.6, a.z], Bl); }
    belt('gale', Bd); box('gale', 'torso', 0.3, 0.3, 0.12, [tx + tw * 0.3, waist, T.max.z + 0.07], W1); box('gale', 'torso', 0.16, 0.62, 0.05, [tx + tw * 0.34, waist - 0.42, T.max.z + 0.08], Bl, [0.08, 0, 0.16]); }
  // Ember Core
  const hot = B(0xff6a1a);
  { const M1 = L(0x221c1a), P1 = L(0x3a2f2a), cy = T.min.y + th * 0.64;
    box('ember', 'torso', tw * 0.5, th * 0.4, 0.12, [tx, cy, T.max.z + 0.05], M1); put('ember', 'torso', new THREE.CylinderGeometry(0.27, 0.27, 0.06, 12).rotateX(Math.PI / 2), [tx, cy, T.max.z + 0.13], hot);
    for (const s of [-1, 1]) box('ember', 'torso', 0.2, th * 0.42, 0.07, [tx + s * tw * 0.2, cy + th * 0.3, T.max.z + 0.03], P1);
    belt('ember', M1); box('ember', 'torso', 0.34, 0.2, 0.05, [tx, waist, T.max.z + td * 0.07], hot); }
  // Riftbound: a long dark coat with a high collar and a purple edge, a blue band on his left wrist and a red one on his
  // right, a thin purple ring floating behind his head, and two small orbs (blue and red) circling his hands
  const rb = B(0x2f86ff), rr = B(0xff2238), rp = B(0x9b4dff);
  { const C1 = L(0x161a2e), C2 = L(0x0e1020), cl = T.max.y - 0.1, low = T.min.y;
    for (const s of [-1, 1]) { box('rift', 'torso', tw * 0.46, 1.5, 0.1, [tx + s * tw * 0.26, low - 0.6, T.max.z + 0.02], C1, [-0.06, 0, 0]); box('rift', 'torso', 0.07, 1.5, 0.12, [tx + s * tw * 0.04, low - 0.6, T.max.z + 0.05], rp, [-0.06, 0, 0]); }
    box('rift', 'torso', tw * 1.02, 1.6, 0.1, [tx, low - 0.65, T.min.z - 0.03], C1, [0.08, 0, 0]);
    box('rift', 'torso', tw * 1.08, 0.5, 0.14, [tx, cl + 0.2, T.max.z + 0.02], C2, [0.2, 0, 0]); box('rift', 'torso', tw * 1.08, 0.6, 0.14, [tx, cl + 0.25, T.min.z - 0.02], C2, [-0.25, 0, 0]);
    for (const s of [-1, 1]) box('rift', 'torso', 0.14, 0.55, td * 1.05, [tx + s * tw * 0.52, cl + 0.22, tz], C2);
    box('rift', 'torso', tw * 1.06, 0.22, td * 1.12, [tx, waist, tz], C2); box('rift', 'torso', 0.3, 0.16, 0.05, [tx, waist, T.max.z + td * 0.07], rp);
    for (const [k, m] of [['L', rb], ['R', rr]]) { const a = arm(k); box('rift', 'arm' + k, a.w * 1.14, 0.14, a.d * 1.14, [a.x, a.y0 + 0.7, a.z], m); box('rift', 'arm' + k, a.w * 1.12, 0.3, a.d * 1.12, [a.x, a.y0 + 0.92, a.z], C2); }
    const hy = (Hd.min.y + Hd.max.y) / 2 + 0.1, ring = put('rift', 'head', new THREE.TorusGeometry(1.05, 0.045, 6, 40), [0, hy, Hd.min.z - 0.35], rp); ring.castShadow = false; f.riftRing = ring;
    const ball = (m, s) => { const g = new THREE.Group(), o = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 8), m), h = new THREE.Mesh(new THREE.SphereGeometry(0.36, 12, 8), new THREE.MeshBasicMaterial({ color: m.color, transparent: true, opacity: 0.28, depthWrite: false })); g.add(o, h); g.visible = false; f.hand[s].add(g); return g; };
    f.riftOrbs = [ball(rb, 'L'), ball(rr, 'R')]; }
  f.extras.push((dt, fi) => {
    for (const who in sets) { const on = fi.who === who; for (const g of Object.values(sets[who])) if (g.visible !== on) g.visible = on; }
    if (f.riftOrbs) { const on = fi.who === 'rift', T = performance.now() / 1000, big = fi.wild ? 1.6 : 1; f.riftOrbs.forEach((o, i) => { if (o.visible !== on) o.visible = on; if (on) { const w = T * (fi.wild ? 6 : 3) + i * Math.PI; o.position.set(Math.cos(w) * 0.75, -0.2 + Math.sin(w * 1.7) * 0.2, Math.sin(w) * 0.75); o.scale.setScalar(big * (0.9 + 0.1 * Math.sin(T * 9 + i))); } }); if (on) f.riftRing.rotation.z = T * 0.6; }
    if (fi.who === 'ember') { const k = fi.ventK || 0, p = 0.8 + 0.2 * Math.sin(performance.now() * 0.006); hot.color.setRGB(1, (0.3 + 0.5 * k) * p, (0.06 + 0.3 * k) * p); }
  });
}

// a live flame around the right fist: always smouldering, roars when he swings
function fistFlame(f, color, core) {
  const u = { uT: { value: 0 }, uK: { value: 0.5 }, uC: { value: new THREE.Color(color) }, uW: { value: new THREE.Color(core) } };
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `varying vec2 vUv; uniform float uK; void main() { vUv = uv; vec4 p = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0); float s = 2.3 + uK * 0.9; p.xy += vec2(position.x * s, (position.y + 0.14) * s * 1.2); p.z += 0.7; gl_Position = projectionMatrix * p; }`,
    fragmentShader: `varying vec2 vUv; uniform float uT, uK; uniform vec3 uC, uW;
float h(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + 1.0), f.x), f.y); }
void main() { vec2 q = vUv - vec2(0.5, 0.36); float up = max(q.y, 0.0);
	q.x += (n(vec2(q.x * 5.0, q.y * 5.0 - uT * 4.0)) - 0.5) * 0.45 * up * 2.0; float r = length(q * vec2(1.0 + up * 2.2, q.y > 0.0 ? 0.62 : 1.25));
	float f = smoothstep(0.34, 0.06, r + (n(q * 9.0 - vec2(0.0, uT * 6.0)) - 0.5) * 0.2);
	gl_FragColor = vec4((uC * f + uW * pow(f, 4.0) * 0.8) * min(1.0, 0.1 + uK * 1.2) * (0.35 + 0.65 * uK), 1.0); }` }));
  m.frustumCulled = false; f.hand.R.add(m); f.fist = u;
  f.extras.push((dt, fi, s) => { u.uT.value += dt; const to = s.emote ? 0 : s.attack || s.override ? 1 : s.stance ? 0.7 : 0.42; u.uK.value += (to - u.uK.value) * (1 - Math.exp(-dt * 14));
    if (fi.gal && u.g === undefined) { u.g = u.uC.value.getHex(); u.uC.value.setHex(0x6a52ff); } else if (!fi.gal && u.g !== undefined) { u.uC.value.setHex(u.g); u.g = undefined; } });      // Galaxy: the fist burns violet
}

// rim glow + lit eyes for any fighter. rest = how strong it is while standing around
// Galaxy Garoku: the body turns into a window onto space, with its own stars and clouds
const SPACE = `
float nbgH(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float nbgN(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(nbgH(i),nbgH(i+vec3(1,0,0)),f.x),mix(nbgH(i+vec3(0,1,0)),nbgH(i+vec3(1,1,0)),f.x),f.y),mix(mix(nbgH(i+vec3(0,0,1)),nbgH(i+vec3(1,0,1)),f.x),mix(nbgH(i+vec3(0,1,1)),nbgH(i+vec3(1,1,1)),f.x),f.y),f.z);}
float nbgF(vec3 p){return nbgN(p)*.56+nbgN(p*2.1+3.7)*.29+nbgN(p*4.4+9.1)*.15;}
vec3 nbgNeb(vec3 p){float a=nbgF(p),b=nbgF(p*2.1+5.),c=nbgF(p*4.3+11.);vec3 o=vec3(.01,.008,.04);o=mix(o,vec3(.17,.035,.36),smoothstep(.34,.68,a));o=mix(o,vec3(.7,.15,.68),smoothstep(.5,.76,b)*smoothstep(.4,.7,a));o=mix(o,vec3(.12,.42,1.),smoothstep(.56,.82,c)*.8);return o;}
vec3 nbgFlare(vec2 p){vec2 i=floor(p),f=fract(p)-.5;float h=nbgH(vec3(i,7.3));if(h<.8)return vec3(0.);vec2 o=(vec2(nbgH(vec3(i,1.1)),nbgH(vec3(i,2.9)))-.5)*.5,d=f-o;float tw=.7+.3*sin(uT*(1.5+h*4.)+h*60.);float k=(exp(-abs(d.y)*90.)*exp(-abs(d.x)*7.)+exp(-abs(d.x)*90.)*exp(-abs(d.y)*7.))*.9+exp(-dot(d,d)*900.)*1.6+exp(-dot(d,d)*120.)*.35;float c=nbgH(vec3(i,4.4));vec3 col=c<.4?vec3(.45,.95,1.):c<.62?vec3(1.,.5,.9):c<.8?vec3(1.):c<.9?vec3(.5,1.,.6):vec3(1.,.4,.35);return col*k*tw;}
float nbgStar(vec3 p){vec3 i=floor(p),f=fract(p)-.5;float h=nbgH(i*1.7+.3);vec3 o=(vec3(nbgH(i+1.3),nbgH(i+7.1),nbgH(i+3.7))-.5)*.6;return smoothstep(.12,.0,length(f-o))*smoothstep(.86,1.,h)*(.65+.35*sin(uT*(2.+h*6.)+h*40.));}
`;
export function addAura(f, color, eye, rest) {
  const uDark = { value: 0 }, uAura = { value: rest }, uAuraC = { value: new THREE.Color(color) }, uGal = { value: 0 }, uT = { value: 0 };
  for (const m of f.mats) {
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uDark = uDark; sh.uniforms.uAura = uAura; sh.uniforms.uAuraC = uAuraC; sh.uniforms.uGal = uGal; sh.uniforms.uT = uT;
      sh.fragmentShader = 'uniform float uAura, uDark, uGal, uT;\nuniform vec3 uAuraC;\n' + SPACE + sh.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
	float nbgRim = pow(1.0 - abs(dot(normalize(normal), normalize(vViewPosition))), 2.2);
	diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.016, 0.008, 0.011), uDark);
	totalEmissiveRadiance += uAuraC * nbgRim * uAura * (1.0 - uGal * 0.75);
	if (uGal > 0.002) { vec2 nbgS = gl_FragCoord.xy / 430.0; float nbgA = nbgF(vec3(nbgS * 3.0, uT * 0.04)), nbgB = nbgF(vec3(nbgS * 6.5 + 4.0, uT * 0.06)); vec3 nbgC = vec3(0.006, 0.01, 0.035) + vec3(0.03, 0.06, 0.24) * smoothstep(0.45, 0.8, nbgA) + vec3(0.02, 0.2, 0.24) * smoothstep(0.62, 0.85, nbgB) * smoothstep(0.4, 0.7, nbgA) + vec3(0.22, 0.04, 0.26) * smoothstep(0.7, 0.9, nbgB); nbgC += vec3(0.85, 0.9, 1.0) * (nbgStar(vec3(nbgS * 70.0, 1.0)) * 0.9 + nbgStar(vec3(nbgS * 150.0, 4.0)) * 0.5); nbgC += nbgFlare(nbgS * 7.0 + vec2(0.0, uT * 0.02)) * 1.4 + nbgFlare(nbgS * 13.0 + vec2(5.0, uT * 0.03)) * 0.8; float nbgEdge = pow(nbgRim, 1.6); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.004, 0.006, 0.02), uGal); totalEmissiveRadiance = mix(totalEmissiveRadiance, nbgC + vec3(0.3, 0.4, 1.0) * pow(nbgRim, 3.5) * 0.45 + vec3(0.6, 0.25, 1.0) * pow(nbgRim, 7.0) * 0.6, uGal); }`);
    };
    m.customProgramCacheKey = () => 'nbg-aura';
    m.needsUpdate = true;
  }
  const eyeDark = new THREE.Color(0x15171c), eyeGlow = new THREE.Color(eye), eyeGal = new THREE.Color(0xbfeaff);
  f.auraTarget = f.auraRest = rest; f.auraC = uAuraC.value; f.auraEye = eyeGlow;      // so aura colors can be swapped
  f.extras.push((dt, fi) => {
    uDark.value += ((fi.who === 'garoku' && (fi.wild || fi.gal) ? 1 : 0) - uDark.value) * (1 - Math.exp(-dt * 5)); uGal.value += ((fi.gal ? 1 : 0) - uGal.value) * (1 - Math.exp(-dt * (fi.galFast || 3))); uT.value += dt;      // black all over
    uAura.value += (fi.auraTarget - uAura.value) * (1 - Math.exp(-dt * 8));
    fi.eyeMat.color.copy(eyeDark).lerp(eyeGlow, Math.min(1, uAura.value * 0.9)); if (uGal.value > 0.01) fi.eyeMat.color.lerp(eyeGal, uGal.value);
  });
}
