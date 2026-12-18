// What each fighter looks like. Everyone wears the same plain avatar:
//   Dragon Slayer    a purple dragon glow, eyes and fist. His moves are in moves.mjs
//   Monster Garoku   a red one. Awakened he turns black all over and grows horns. His moves are in moves-garoku.mjs
//   Gale Fist        white and sky blue, a boxer whose punches turn into wind. His moves are in moves-gale.mjs
//   Riftbound        admin only. Blue, red and purple: he bends space. His moves are in moves-rift.mjs
//   Wildstone        his whole body is rock with moss on it. What he wears is in stone-body.mjs, his moves in moves-stone.mjs
//   Rusty Hook       an old fisherman with a big rusty fishing hook for a hand. What he wears is in hook-body.mjs, his moves in moves-hook.mjs
//   Water Spirit     his whole body is running water. What he wears is in water-body.mjs, his moves in moves-water.mjs
//   Ember Core       orange and gold fire, a furnace in his chest and two vents on his back. His moves are in moves-ember.mjs
import * as THREE from '/vendor/three/three.module.min.js';
import { STYLES } from './anims.mjs?v=17';
import { byId } from './items.mjs?v=1';
import { waterOutfit } from './water-body.mjs?v=3';
import { stoneOutfit } from './stone-body.mjs?v=1';
import { hookOutfit } from './hook-body.mjs?v=1';
import { dragonOutfit, garokuOutfit, galeOutfit, emberOutfit, riftLegs } from './gear-body.mjs?v=4';

// img = the picture in the menus, aura = the colours he has until you put an aura on
export const FIGHTERS = {
  dragon: { id: 'dragon', name: 'Dragon Slayer', img: '/Img/battleground/dragon-slayer.png', style: STYLES.dragon, main: 0x9b6bff, pale: 0xe9e0ff, wear: [0x2a2140, 0x16141c], aura: { c: 0x8f5cff, eye: 0xd8c8ff, fist: 0x8a4dff, core: 0xe9dcff } },
  gale: { id: 'gale', name: 'Gale Fist', img: '/Img/battleground/gale-fist.png', style: STYLES.gale, main: 0x5fd8ff, pale: 0xe6fbff, wear: [0xe9eff3, 0x1c5f8a], aura: { c: 0x2fa6e0, eye: 0xeafcff, fist: 0x4fcfff, core: 0xffffff } },
  ember: { id: 'ember', name: 'Ember Core', img: '/Img/battleground/ember-core.png', style: STYLES.ember, main: 0xff7a1c, pale: 0xffe2b0, wear: [0x2b211d, 0x3a2217], aura: { c: 0xff7414, eye: 0xffd27a, fist: 0xff7a1c, core: 0xfff1c8 } },
  water: { id: 'water', name: 'Water Spirit', img: '/Img/battleground/water-spirit.svg', style: STYLES.water, main: 0x1ec8ff, pale: 0xd6fbff, wear: [0x0a6ae0, 0x0a3ad0], aura: { c: 0x1ee6ff, eye: 0xe8ffff, fist: 0x0a9bff, core: 0xd6fbff } },
  stone: { id: 'stone', name: 'Wildstone', img: '/Img/battleground/wildstone.svg', style: STYLES.stone, main: 0x6fe03a, pale: 0xe6ffc8, wear: [0x5a6468, 0x3b3a34], aura: { c: 0x6fe03a, eye: 0xf0ffd8, fist: 0x5fd02c, core: 0xe6ffc8 } },
  rusty: { id: 'rusty', name: 'Rusty Hook', img: '/Img/battleground/rusty-hook.svg', style: STYLES.rusty, main: 0x2ee6c0, pale: 0xd8fff4, wear: [0x2e4560, 0x3d3529], aura: { c: 0x2ee6c0, eye: 0xe0fff8, fist: 0x2ee6c0, core: 0xd8fff4 } },
  rift: { id: 'rift', name: 'Riftbound', admin: true, img: '/Img/battleground/riftbound.svg', style: STYLES.rift, main: 0x7f6bff, pale: 0xe2dcff, wear: [0x12162a, 0x0a0c18], aura: { c: 0x6a4dff, eye: 0xbfe6ff, fist: 0x8a5cff, core: 0xf0e8ff } },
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
    const b = new THREE.Mesh(geo, mat); b.position.set(x, y, z); if (rot) b.rotation.set(...rot); if (!mat.isMeshBasicMaterial && !mat.isShaderMaterial) { b.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo), line)); b.castShadow = true; }
    const S = sets[who] || (sets[who] = {}); let g = S[joint]; if (!g) { g = S[joint] = new THREE.Group(); g.visible = false; f.j[joint].add(g); } g.add(b); return b;
  };
  const box = (who, joint, sx, sy, sz, p, mat, rot) => put(who, joint, new THREE.BoxGeometry(sx, sy, sz), p, mat, rot);
  const belt = (who, mat) => box(who, 'torso', tw * 1.06, 0.32, td * 1.12, [tx, waist, tz], mat);
  const G = { T, Hd, arm, tw, th, td, tx, tz, waist };
  dragonOutfit(f, put, G); garokuOutfit(f, put, G); galeOutfit(f, put, G); emberOutfit(f, put, G);
  // Riftbound: a deep hood with one blue eye and one red one, half a pale mask that has cracked open, a torn cape made of
  // night sky (dark on the inside), armour split down the chest with light coming through, three crystals floating at each
  // shoulder (blue on his left, red on his right), and a broken double ring turning behind his head
  const rb = B(0x2f86ff), rr = B(0xff2238), rp = B(0x9b4dff), rw = B(0xe9e2ff);
  { const C1 = L(0x1a1f3a), C2 = L(0x0b0d1b), C3 = L(0x2a2f55), Mk = L(0xd9d6ea), hw = Hd.max.x - Hd.min.x, hh = Hd.max.y - Hd.min.y, hd = Hd.max.z - Hd.min.z, hx = (Hd.max.x + Hd.min.x) / 2, hy = (Hd.min.y + Hd.max.y) / 2, hz = (Hd.max.z + Hd.min.z) / 2, cy = T.max.y - th * 0.5, zf = T.max.z, bx = (...q) => box('rift', ...q), L1 = f.j.armL.position.x >= 0 ? 1 : -1;
    // white hair that sticks up and back in spikes, a few strands falling over his forehead
    { const WH = new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0x6a7288 }), WI = new THREE.MeshLambertMaterial({ color: 0xdfe8ff, emissive: 0x4a5a80 }), top = Hd.max.y;
      bx('head', hw * 1.1, hh * 0.3, hd * 1.1, [hx, top - hh * 0.06, hz - 0.02], WH); bx('head', hw * 1.1, hh * 0.72, 0.2, [hx, hy + hh * 0.12, Hd.min.z - 0.06], WH); for (const q of [-1, 1]) bx('head', 0.16, hh * 0.5, hd * 0.9, [hx + q * hw * 0.55, hy + hh * 0.2, hz - 0.1], WH);
      for (const [x, z, l, rx, rz, w] of [[0, 0.3, 0.95, -0.35, 0, 0.3], [-0.3, 0.25, 0.85, -0.3, 0.55, 0.27], [0.3, 0.25, 0.85, -0.3, -0.55, 0.27], [-0.15, 0, 1.15, -0.7, 0.25, 0.3], [0.15, 0, 1.15, -0.7, -0.25, 0.3], [-0.42, -0.05, 0.9, -0.6, 0.9, 0.26], [0.42, -0.05, 0.9, -0.6, -0.9, 0.26], [0, -0.3, 1.05, -1.2, 0, 0.3], [-0.3, -0.35, 0.85, -1.3, 0.5, 0.26], [0.3, -0.35, 0.85, -1.3, -0.5, 0.26], [-0.5, -0.2, 0.7, -1.0, 1.25, 0.22], [0.5, -0.2, 0.7, -1.0, -1.25, 0.22]])
        put('rift', 'head', new THREE.ConeGeometry(w, l, 5).translate(0, l / 2, 0), [hx + x * hw, top - 0.05, hz + z * hd], Math.abs(x) > 0.35 ? WI : WH, [rx, 0, rz]);
      for (const [x, l, rz] of [[-0.34, 0.3, 0.3], [-0.05, 0.34, -0.15], [0.2, 0.32, 0.25], [0.4, 0.26, -0.35]]) put('rift', 'head', new THREE.ConeGeometry(0.11, l, 4).translate(0, -l / 2, 0), [hx + x * hw, top - 0.02, Hd.max.z + 0.05], WH, [-0.5, 0, rz]); }
    // a pale face and bright blue eyes that glow
    bx('head', hw * 0.96, hh * 0.92, 0.03, [hx, hy - 0.01, Hd.max.z + 0.015], new THREE.MeshLambertMaterial({ color: 0xffe6d8, emissive: 0x5a4038 }));
    { const ey = B(0x5fd0ff), ec = B(0xeafaff); for (const q of [-1, 1]) { bx('head', 0.3, 0.13, 0.04, [hx + q * 0.24, hy + 0.1, Hd.max.z + 0.04], ey, [0, 0, q * -0.08]); bx('head', 0.12, 0.09, 0.05, [hx + q * 0.22, hy + 0.1, Hd.max.z + 0.05], ec); bx('head', 0.32, 0.05, 0.05, [hx + q * 0.25, hy + 0.23, Hd.max.z + 0.05], L(0xe6ecff), [0, 0, q * 0.12]); } }
    // the coat's tall collar, zipped right up over his mouth
    { const yc = hy - hh * 0.33, H = hh * 0.5; bx('head', hw * 1.14, H, 0.14, [hx, yc, Hd.max.z + 0.09], C2, [-0.06, 0, 0]); bx('head', hw * 1.14, H, 0.14, [hx, yc, Hd.min.z - 0.12], C2); for (const q of [-1, 1]) bx('head', 0.14, H, hd * 1.22, [hx + q * hw * 0.6, yc, hz], C2);
      bx('head', hw * 1.2, 0.06, hd * 1.3, [hx, yc + H / 2, hz], C1); bx('head', 0.05, H * 0.95, 0.04, [hx, yc, Hd.max.z + 0.17], rw); }
    // ---- a long dark coat: zipped up the front, thin red and blue light down its edges (blue on his left, red on his right),
    // full sleeves with lit cuffs, and tails down past his knees that swing out behind him when he runs ----
    { const CO = L(0x141726), CF = L(0x222842), ZP = L(0xc9cde0), SK = new THREE.MeshLambertMaterial({ color: 0xffe6d8, emissive: 0x8a7064 }), zb = T.min.z, sx = tw * 0.53;
      bx('torso', tw * 1.06, th * 1.02, 0.1, [tx, cy, zf + 0.03], CO); bx('torso', tw * 1.06, th * 1.02, 0.1, [tx, cy, zb - 0.03], CO); for (const q of [-1, 1]) bx('torso', 0.1, th * 1.02, td * 1.08, [tx + q * sx, cy, tz], CO);
      bx('torso', tw * 1.12, 0.16, td * 1.16, [tx, T.max.y - 0.04, tz], CO);
      bx('torso', 0.05, th * 1.02, 0.04, [tx, cy, zf + 0.1], ZP); bx('torso', 0.1, 0.14, 0.05, [tx, T.max.y - th * 0.12, zf + 0.12], ZP);
      for (const q of [-1, 1]) { bx('torso', 0.04, th * 0.8, 0.03, [tx + q * tw * 0.22, cy - th * 0.06, zf + 0.09], CF, [0, 0, q * 0.04]); bx('torso', tw * 0.3, 0.05, 0.03, [tx + q * tw * 0.27, cy - th * 0.18, zf + 0.09], CF);
        bx('torso', 0.035, th * 1.0, 0.035, [tx + q * (sx + 0.055), cy, zf + 0.02], q === L1 ? rb : rr); bx('torso', 0.035, th * 1.0, 0.035, [tx + q * (sx + 0.055), cy, zb - 0.02], q === L1 ? rb : rr); }
      // the tails: hung from the waist so they can swing
      const tail = (w, l, x, z, d, side) => { const o = put('rift', 'torso', new THREE.BoxGeometry(w, l, d).translate(0, -l / 2, 0), [x, waist + 0.1, z], CO); o.userData.side = side; return o; };
      f.riftTails = [tail(tw * 0.5, 1.75, tx - tw * 0.27, zf + 0.05, 0.08, 1), tail(tw * 0.5, 1.75, tx + tw * 0.27, zf + 0.05, 0.08, 1), tail(tw * 1.06, 2.05, tx, zb - 0.06, 0.08, -1)];
      for (const q of [-1, 1]) f.riftTails.push(tail(0.08, 1.85, tx + q * (sx + 0.02), tz, td, 0));
      // lining you can see where the coat splits at the front, and the light running down the edges of the split
      for (const q of [-1, 1]) { const o = put('rift', 'torso', new THREE.BoxGeometry(0.06, 1.6, 0.04).translate(0, -0.8, 0), [tx + q * 0.03, waist + 0.08, zf + 0.1], q === L1 ? rb : rr); f.riftTails.push(Object.assign(o, { userData: { side: 1, edge: true } })); }
      bx('torso', tw * 1.1, 0.12, td * 1.14, [tx, waist + 0.05, tz], CF);
      // sleeves: plain and dark, a lit band round each cuff
      for (const k of ['L', 'R']) { const A = arm(k), q = k === 'L' ? L1 : -L1, m = k === 'L' ? rb : rr;
        bx('arm' + k, A.w * 1.14, 0.36, A.d * 1.14, [A.x + q * 0.02, A.y1 - 0.12, A.z], CO); bx('arm' + k, A.w * 1.08, A.y1 - A.y0 - 0.5, A.d * 1.08, [A.x, (A.y1 + A.y0 + 0.5) / 2, A.z], CO);
        bx('arm' + k, A.w * 1.18, 0.2, A.d * 1.18, [A.x, A.y0 + 0.46, A.z], CF); bx('arm' + k, A.w * 1.2, 0.045, A.d * 1.2, [A.x, A.y0 + 0.38, A.z], m); bx('arm' + k, 0.04, (A.y1 - A.y0) * 0.6, 0.04, [A.x + q * A.w * 0.56, (A.y1 + A.y0) / 2 + 0.1, A.z], m); bx('arm' + k, A.w * 1.03, 0.4, A.d * 1.03, [A.x, A.y0 + 0.18, A.z], SK); } }
    // a purple orb floating over his right hand, lightning rings spinning round it
    { const g = new THREE.Group(), core = new THREE.Mesh(new THREE.SphereGeometry(0.26, 16, 12), rp), hot = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 8), rw), halo = new THREE.Mesh(new THREE.SphereGeometry(0.46, 16, 12), new THREE.MeshBasicMaterial({ color: 0xa35cff, transparent: true, opacity: 0.22, depthWrite: false }));
      g.add(core, hot, halo); const rings = [0.5, 0.62, 0.42].map((r, i) => { const o = new THREE.Mesh(new THREE.TorusGeometry(r, 0.018, 4, 40), new THREE.MeshBasicMaterial({ color: [0xc9a0ff, 0x6fb0ff, 0xff6a8a][i] })); o.rotation.set(1.2 + i * 0.7, i * 1.3, 0); g.add(o); return o; });
      for (const o of [core, hot, halo, ...rings]) o.castShadow = false; g.position.set(0, -0.15, 0.55); g.visible = false; f.hand.R.add(g); f.riftHeld = { g, rings, halo }; }
    f.riftU = { t: { value: 0 }, k: { value: 0 } };
    // what floats round him: two glowing orbits, blue and red, circling his body with a star riding each one and a tail behind it,
    // a purple halo behind his head with marks round it like a dial, and sparks drifting up around him. Awakened, it all grows and speeds up
    { const glow = (c, o) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false });
      const hold = (j, p) => { const h = put('rift', j, new THREE.BoxGeometry(0.001, 0.001, 0.001), [0, 0, 0], rw), g = new THREE.Group(); h.parent.add(g); h.parent.remove(h); g.position.set(...p); return g; };
      const body = hold('torso', [tx, cy + 0.15, tz]), R = tw * 1.15, orbits = [];
      for (const [i, c, tx0, tz0] of [[0, 0x3a90ff, 0.42, 0.18], [1, 0xff2a44, -0.36, -0.22]]) {
        const pv = new THREE.Group(); pv.rotation.set(Math.PI / 2 + tx0, 0, tz0); body.add(pv);
        const line = new THREE.Mesh(new THREE.TorusGeometry(R, 0.022, 4, 72), glow(c, 0.9)), soft = new THREE.Mesh(new THREE.TorusGeometry(R, 0.09, 4, 72), glow(c, 0.22));
        const star = new THREE.Group(), core = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), B(0xffffff)), shine = new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 8), glow(c, 0.55)); star.add(core, shine);
        const trail = Array.from({ length: 6 }, (_, j) => { const o = new THREE.Mesh(new THREE.SphereGeometry(0.12 * (1 - j * 0.14), 8, 6), glow(c, 0.5 - j * 0.07)); pv.add(o); return o; });
        pv.add(line, soft, star); orbits.push({ pv, line, soft, star, trail, a: i * Math.PI, dir: i ? -1 : 1 }); }
      const head = hold('head', [hx, hy + 0.15, Hd.min.z - 0.45]), halo = new THREE.Group(); head.add(halo);
      halo.add(new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.03, 4, 60), glow(0xb67cff, 0.95)), new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.11, 4, 60), glow(0x8a4dff, 0.25)), new THREE.Mesh(new THREE.CircleGeometry(1.0, 40), glow(0x5a2aa8, 0.12)));
      for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2, big = i % 3 === 0, o = new THREE.Mesh(new THREE.BoxGeometry(0.05, big ? 0.26 : 0.14, 0.02), glow(big ? 0xffffff : 0xc9a8ff, 0.9)); o.position.set(Math.cos(a) * 1.25, Math.sin(a) * 1.25, 0); o.rotation.z = a - Math.PI / 2; halo.add(o); }
      const inner = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.018, 4, 48, Math.PI * 1.4), glow(0x7ab8ff, 0.8)); halo.add(inner);
      const motes = Array.from({ length: 12 }, (_, i) => { const o = new THREE.Mesh(new THREE.OctahedronGeometry(0.07, 0), glow([0x3a90ff, 0xff2a44, 0xb67cff, 0xffffff][i % 4], 0.9)); body.add(o); return { o, y: -2.4 + (i / 12) * 5, a: i * 2.4, r: R * (0.7 + 0.35 * ((i * 7) % 5) / 5), v: 0.7 + ((i * 3) % 4) * 0.18 }; });
      body.traverse((o) => { o.castShadow = false; o.frustumCulled = false; }); head.traverse((o) => { o.castShadow = false; });
      f.riftFx = { orbits, halo, inner, motes, body }; }
    f.riftK = 0; f.riftAt = { x: tx, y: T.max.y + 0.75, z: T.min.z - 0.35, w: tw }; }
  riftLegs(f, put, f.j.armL.position.x >= 0 ? 1 : -1);
  waterOutfit(f, put, { T, Hd, arm, tw, th, td, tx, tz, waist }); stoneOutfit(f, put, { T, Hd, arm, tw, th, td, tx, tz, waist }); hookOutfit(f, put, { T, Hd, arm, tw, th, td, tx, tz, waist });
  f.extras.push((dt, fi, st) => {
    { const own = fi.who === 'water' || fi.who === 'garoku' || fi.who === 'rift'; for (const e of fi.eyes || []) if (e.visible === own) e.visible = !own; }
    for (const who in sets) { const on = fi.who === who; for (const g of Object.values(sets[who])) if (g.visible !== on) g.visible = on; }
    if (f.riftHeld && f.riftHeld.g.visible !== (fi.who === 'rift')) f.riftHeld.g.visible = fi.who === 'rift';
    if (f.riftFx && fi.who === 'rift') { const T = performance.now() / 1000; {
        const k = f.riftK += ((fi.wild ? 1 : 0) - f.riftK) * (1 - Math.exp(-dt * 4)), P = f.riftAt, go = Math.min(1, (st && st.speed || 0) / 30); f.riftU.t.value += dt * (1 + go * 1.4 + k); f.riftU.k.value += (Math.max(go * 0.8, k * 0.45) - f.riftU.k.value) * (1 - Math.exp(-dt * 6));
        { const X = f.riftFx, sp = 1 + 1.8 * k, R = X.orbits[0].line.geometry.parameters.radius;
          for (const o of X.orbits) { o.a += dt * 1.1 * sp * o.dir; o.pv.scale.setScalar(1 + 0.35 * k + 0.02 * Math.sin(T * 2 + o.a)); o.star.position.set(Math.cos(o.a) * R, Math.sin(o.a) * R, 0); o.star.scale.setScalar(1 + 0.6 * k + 0.12 * Math.sin(T * 11)); o.soft.material.opacity = 0.2 + 0.25 * k; o.trail.forEach((t, j) => { const b = o.a - o.dir * (j + 1) * 0.11; t.position.set(Math.cos(b) * R, Math.sin(b) * R, 0); }); }
          X.halo.rotation.z += dt * 0.35 * sp; X.inner.rotation.z -= dt * 1.2 * sp; X.halo.scale.setScalar(1 + 0.45 * k + 0.03 * Math.sin(T * 3));
          for (const m of X.motes) { m.y += dt * m.v * (1 + 1.5 * k); m.a += dt * 0.5 * sp; if (m.y > 2.8) { m.y = -2.4; m.r = R * (0.6 + 0.5 * Math.random()); } const u = (m.y + 2.4) / 5.2; m.o.position.set(Math.cos(m.a) * m.r, m.y, Math.sin(m.a) * m.r); m.o.scale.setScalar(Math.sin(Math.PI * u) * (1 + 0.8 * k)); m.o.rotation.y += dt * 3; } }
        if (f.riftHeld) { const H = f.riftHeld, b = 1 + 0.5 * k; H.g.scale.setScalar(b * (1 + 0.05 * Math.sin(T * 7))); H.rings.forEach((r, i) => { r.rotation.x += dt * (2.2 + i * 0.9) * (1 + k); r.rotation.y += dt * (1.4 - i * 0.6); }); H.halo.material.opacity = 0.18 + 0.1 * Math.sin(T * 5) + 0.15 * k; }
        if (f.riftTails) for (const o of f.riftTails) { const sd = o.userData.side, sw = 0.04 * Math.sin(T * 2.3 + (sd + 1) * 1.3); o.rotation.x = sd > 0 ? -(0.06 + 0.35 * go + 0.2 * k) + sw : sd < 0 ? 0.1 + 0.85 * go + 0.35 * k + sw : 0; if (!sd) o.rotation.z = (o.position.x > P.x ? -1 : 1) * (0.05 + 0.25 * go + 0.15 * k); }
      } }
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
  m.frustumCulled = false; f.hand.R.add(m); f.fist = u; f.extras.push((dt, fi) => { const on = fi.who !== 'water' && fi.who !== 'stone' && fi.who !== 'rusty'; if (m.visible !== on) m.visible = on; });      // Water Spirit's fists carry water instead, and Wildstone's are stone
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
  const uDark = { value: 0 }, uAura = { value: rest }, uAuraC = { value: new THREE.Color(color) }, uGal = { value: 0 }, uT = { value: 0 }, uRift = { value: 0 }, uWater = { value: 0 }, uStone = { value: 0 }, uEmber = { value: 0 }, uMonster = { value: 0 }, uSide = { value: f.j.armL.position.x >= 0 ? 1 : -1 };
  for (const m of f.mats) {
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uDark = uDark; sh.uniforms.uAura = uAura; sh.uniforms.uAuraC = uAuraC; sh.uniforms.uGal = uGal; sh.uniforms.uT = uT; sh.uniforms.uRift = uRift; sh.uniforms.uWater = uWater; sh.uniforms.uStone = uStone; sh.uniforms.uEmber = uEmber; sh.uniforms.uMonster = uMonster; sh.uniforms.uSide = uSide;
      sh.vertexShader = 'varying vec3 nbgP;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n\tnbgP = position;');
      sh.fragmentShader = 'uniform float uAura, uDark, uGal, uT, uRift, uSide, uWater, uStone, uEmber, uMonster;\nuniform vec3 uAuraC;\nvarying vec3 nbgP;\n' + SPACE + sh.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
	float nbgRim = pow(1.0 - abs(dot(normalize(normal), normalize(vViewPosition))), 2.2);
	diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.016, 0.008, 0.011), uDark);
	totalEmissiveRadiance += uAuraC * nbgRim * uAura * (1.0 - uGal * 0.75);
	if (uRift > 0.002) { float nbgV = nbgF(nbgP * 1.15 + 3.0), nbgL = abs(nbgV - 0.5), nbgI = smoothstep(0.016, 0.003, nbgL), nbgO = exp(-nbgL * 34.0) * 0.5, nbgX = nbgP.x * uSide; vec3 nbgK = nbgX > 0.0 ? mix(vec3(0.58, 0.24, 1.0), vec3(0.12, 0.46, 1.0), smoothstep(0.0, 0.7, nbgX)) : mix(vec3(0.58, 0.24, 1.0), vec3(1.0, 0.09, 0.2), smoothstep(0.0, 0.7, -nbgX)); totalEmissiveRadiance += (nbgK * (nbgO + nbgI) + vec3(0.7) * nbgI) * uRift * (0.75 + 0.25 * sin(uT * 4.0 + nbgP.y * 3.0)); diffuseColor.rgb *= 1.0 - 0.5 * uRift; }      // Riftbound awakened: light through cracks all over him
	if (uWater > 0.002) {      // Water Spirit: all of him is water, running down
		float nbgW = nbgF(vec3(nbgP.x * 2.4, nbgP.y * 0.8 + uT * 1.5, nbgP.z * 2.4)), nbgQ = nbgN(vec3(nbgP.x * 8.0, nbgP.y * 2.4 + uT * 3.4, nbgP.z * 8.0)), nbgR = pow(1.0 - abs(nbgN(nbgP * 2.3 + vec3(0.0, uT * 0.9, 4.0)) * 2.0 - 1.0), 6.0);
		float nbgLt = dot(normalize(normal), normalize(vec3(0.3, 0.75, 0.6))) * 0.5 + 0.5, nbgK = 0.13 + 0.38 * nbgLt + (nbgW - 0.5) * 0.26 + (nbgQ - 0.5) * 0.07 + nbgR * 0.2 + smoothstep(0.3, 0.9, nbgRim) * 0.34 + 0.1 * (uWater - 1.0);
		nbgK = max(nbgK, smoothstep(0.975, 0.99, dot(normalize(normal), normalize(vec3(0.25, 0.5, 0.83))) + (nbgQ - 0.5) * 0.02));
		vec3 nbgS = mix(vec3(0.01, 0.06, 0.36), vec3(0.0, 0.26, 0.86), smoothstep(0.1, 0.24, nbgK)); nbgS = mix(nbgS, vec3(0.0, 0.56, 1.0), smoothstep(0.28, 0.46, nbgK)); nbgS = mix(nbgS, vec3(0.1, 0.88, 1.0), smoothstep(0.5, 0.68, nbgK)); nbgS = mix(nbgS, vec3(0.93, 1.0, 1.0), smoothstep(0.8, 0.88, nbgK));
		diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.0), min(1.0, uWater)); totalEmissiveRadiance = mix(totalEmissiveRadiance, pow(nbgS, vec3(2.2)), min(1.0, uWater)); }
	if (uStone > 0.002) {      // Wildstone: rock, with moss wherever it faces up, and light in the cracks when he's awakened
		vec3 nbgD = normalize((vec4(normalize(normal), 0.0) * viewMatrix).xyz); float nbgW = nbgF(nbgP * 1.9 + 2.0), nbgQ = nbgN(nbgP * 8.0), nbgC = pow((1.0 - abs(nbgN(nbgP * 1.5 + 5.0) * 2.0 - 1.0)) * 0.6 + (1.0 - abs(nbgN(nbgP * 2.9 + 9.0) * 2.0 - 1.0)) * 0.4, 5.0);
		float nbgK = 0.08 + 0.7 * (dot(nbgD, normalize(vec3(0.35, 0.8, 0.45))) * 0.5 + 0.5) + (nbgW - 0.5) * 0.18 + (nbgQ - 0.5) * 0.06;
		vec3 nbgS = mix(vec3(0.14, 0.17, 0.21), vec3(0.24, 0.29, 0.32), smoothstep(0.2, 0.25, nbgK)); nbgS = mix(nbgS, vec3(0.37, 0.42, 0.43), smoothstep(0.43, 0.48, nbgK)); nbgS = mix(nbgS, vec3(0.6, 0.66, 0.62), smoothstep(0.69, 0.74, nbgK));
		vec3 nbgM = mix(vec3(0.01, 0.17, 0.08), vec3(0.05, 0.37, 0.1), smoothstep(0.2, 0.25, nbgK)); nbgM = mix(nbgM, vec3(0.22, 0.63, 0.12), smoothstep(0.48, 0.53, nbgK));
		nbgS = mix(nbgS, nbgM, smoothstep(0.54, 0.59, nbgD.y * 0.42 + nbgW * 0.78 - 0.02 + (nbgQ - 0.5) * 0.12)); nbgS = mix(nbgS, vec3(0.04, 0.06, 0.08), smoothstep(0.36, 0.5, nbgC) * 0.85); nbgS = mix(nbgS, mix(vec3(0.25, 0.95, 0.18), vec3(0.96, 1.0, 0.8), smoothstep(0.45, 0.75, nbgC)), smoothstep(0.28, 0.4, nbgC) * (uStone - 1.0));
		diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.0), min(1.0, uStone)); totalEmissiveRadiance = mix(totalEmissiveRadiance, pow(nbgS, vec3(2.2)), min(1.0, uStone)); }
	if (uEmber > 0.002) {      // Ember Core: charcoal, with lava running in the cracks
		vec3 nbgD = normalize((vec4(normalize(normal), 0.0) * viewMatrix).xyz); float nbgW = nbgF(nbgP * 2.1 + 1.0), nbgC = pow((1.0 - abs(nbgN(nbgP * 1.8 + 3.0) * 2.0 - 1.0)) * 0.6 + (1.0 - abs(nbgN(nbgP * 3.6 + 7.0) * 2.0 - 1.0)) * 0.4, 5.0);
		float nbgL = dot(nbgD, normalize(vec3(0.35, 0.8, 0.45))) * 0.5 + 0.5; vec3 nbgS = mix(vec3(0.07, 0.055, 0.05), vec3(0.2, 0.16, 0.14), smoothstep(0.44, 0.5, nbgL * 0.75 + nbgW * 0.35)); nbgS = mix(nbgS, vec3(0.3, 0.25, 0.22), smoothstep(0.7, 0.75, nbgL * 0.75 + nbgW * 0.35));
		float nbgG = smoothstep(0.3, 0.5, nbgC) * (0.8 + 0.2 * sin(uT * 4.0 + nbgP.y * 3.0)); nbgS = mix(nbgS, mix(vec3(0.95, 0.22, 0.03), vec3(1.0, 0.82, 0.4), smoothstep(0.5, 0.8, nbgC) * (0.5 + 0.5 * (uEmber - 1.0))), nbgG); nbgS += vec3(1.0, 0.4, 0.08) * pow(nbgRim, 3.0) * 0.4 * (uEmber - 0.6);
		diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.0), min(1.0, uEmber)); totalEmissiveRadiance = mix(totalEmissiveRadiance, pow(nbgS, vec3(2.2)), min(1.0, uEmber)); }
	if (uMonster > 0.002) {      // Monster Garoku: dark red armour, grooves between the plates, light coming through the cracks
		vec3 nbgD = normalize((vec4(normalize(normal), 0.0) * viewMatrix).xyz); float nbgW = nbgF(nbgP * 2.4 + 5.0), nbgB = abs(fract(nbgP.y * 2.2 + nbgW * 0.9) - 0.5), nbgC = pow((1.0 - abs(nbgN(nbgP * 2.0 + 11.0) * 2.0 - 1.0)) * 0.6 + (1.0 - abs(nbgN(nbgP * 4.2 + 2.0) * 2.0 - 1.0)) * 0.4, 6.0);
		float nbgL = dot(nbgD, normalize(vec3(0.35, 0.8, 0.45))) * 0.5 + 0.5; vec3 nbgS = mix(vec3(0.06, 0.01, 0.014), vec3(0.22, 0.035, 0.04), smoothstep(0.42, 0.5, nbgL * 0.8 + nbgW * 0.25)); nbgS = mix(nbgS, vec3(0.4, 0.08, 0.07), smoothstep(0.72, 0.78, nbgL * 0.8 + nbgW * 0.25));
		nbgS = mix(nbgS, vec3(0.04, 0.0, 0.01), smoothstep(0.07, 0.0, nbgB) * 0.85); float nbgG = max(smoothstep(0.28, 0.46, nbgC), smoothstep(0.03, 0.0, nbgB) * 0.65) * (0.75 + 0.25 * sin(uT * 3.0 + nbgP.y * 5.0));
		nbgS = mix(nbgS, mix(vec3(0.95, 0.12, 0.04), vec3(1.0, 0.62, 0.28), smoothstep(0.5, 0.85, nbgC) * (0.2 + 0.8 * (uMonster - 1.0))), nbgG * (0.6 + 0.4 * (uMonster - 1.0))); nbgS += vec3(1.0, 0.15, 0.05) * pow(nbgRim, 3.0) * 0.45;
		diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.0), min(1.0, uMonster)); totalEmissiveRadiance = mix(totalEmissiveRadiance, pow(nbgS, vec3(2.2)), min(1.0, uMonster)); }
	if (uGal > 0.002) { vec2 nbgS = gl_FragCoord.xy / 430.0; float nbgA = nbgF(vec3(nbgS * 3.0, uT * 0.04)), nbgB = nbgF(vec3(nbgS * 6.5 + 4.0, uT * 0.06)); vec3 nbgC = vec3(0.006, 0.01, 0.035) + vec3(0.03, 0.06, 0.24) * smoothstep(0.45, 0.8, nbgA) + vec3(0.02, 0.2, 0.24) * smoothstep(0.62, 0.85, nbgB) * smoothstep(0.4, 0.7, nbgA) + vec3(0.22, 0.04, 0.26) * smoothstep(0.7, 0.9, nbgB); nbgC += vec3(0.85, 0.9, 1.0) * (nbgStar(vec3(nbgS * 70.0, 1.0)) * 0.9 + nbgStar(vec3(nbgS * 150.0, 4.0)) * 0.5); nbgC += nbgFlare(nbgS * 7.0 + vec2(0.0, uT * 0.02)) * 1.4 + nbgFlare(nbgS * 13.0 + vec2(5.0, uT * 0.03)) * 0.8; float nbgEdge = pow(nbgRim, 1.6); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.004, 0.006, 0.02), uGal); totalEmissiveRadiance = mix(totalEmissiveRadiance, nbgC + vec3(0.3, 0.4, 1.0) * pow(nbgRim, 3.5) * 0.45 + vec3(0.6, 0.25, 1.0) * pow(nbgRim, 7.0) * 0.6, uGal); }`);
    };
    m.customProgramCacheKey = () => 'nbg-aura';
    m.needsUpdate = true;
  }
  const eyeDark = new THREE.Color(0x15171c), eyeGlow = new THREE.Color(eye), eyeGal = new THREE.Color(0xbfeaff);
  f.auraTarget = f.auraRest = rest; f.auraC = uAuraC.value; f.auraEye = eyeGlow;      // so aura colors can be swapped
  f.extras.push((dt, fi) => {
    uDark.value += ((fi.who === 'garoku' && (fi.wild || fi.gal) ? 1 : 0) - uDark.value) * (1 - Math.exp(-dt * 5)); uGal.value += ((fi.gal ? 1 : 0) - uGal.value) * (1 - Math.exp(-dt * (fi.galFast || 3))); uT.value += dt; uRift.value += ((fi.who === 'rift' && fi.wild ? 1 : 0) - uRift.value) * (1 - Math.exp(-dt * 4)); uWater.value = fi.who === 'water' ? uWater.value < 1 ? 1 : uWater.value + ((fi.wild ? 1.6 : 1) - uWater.value) * (1 - Math.exp(-dt * 4)) : 0; uMonster.value = fi.who === 'garoku' ? uMonster.value < 1 ? 1 : uMonster.value + ((fi.wild ? 1.9 : 1) - uMonster.value) * (1 - Math.exp(-dt * 4)) : 0; uEmber.value = fi.who === 'ember' ? 1 + 0.9 * (fi.ventK || 0) : 0; uStone.value = fi.who === 'stone' ? uStone.value < 1 ? 1 : uStone.value + ((fi.wild ? 1.9 : 1 + 0.6 * (fi.stoneHot || 0)) - uStone.value) * (1 - Math.exp(-dt * 6)) : 0;      // black all over
    uAura.value += (fi.auraTarget - uAura.value) * (1 - Math.exp(-dt * 8));
    fi.eyeMat.color.copy(eyeDark).lerp(eyeGlow, Math.min(1, uAura.value * 0.9)); if (uGal.value > 0.01) fi.eyeMat.color.lerp(eyeGal, uGal.value);
  });
}
