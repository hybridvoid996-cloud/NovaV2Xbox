// The cosmetics that do something on their own: trails behind you, little pets, KO effects and auras that change color.
// All driven by what a fighter is wearing, so other players' ones show up too.
import * as THREE from '/vendor/three/three.module.min.js';
import { Kit, starPts, glowMat, wings } from './props.mjs?v=6';
import { PARTY } from './fx-show.mjs?v=3';
import { dump } from './emote-fx.mjs?v=7';
import { fireworks } from './emote-fin.mjs?v=11';
import { byId } from './items.mjs?v=9';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0), S = Math.sin, TAU = Math.PI * 2, wrap = (v) => Math.atan2(Math.sin(v), Math.cos(v));
const ICE = [0xffffff, 0x9fe4ff, 0x5cc4ff], PET = [0xff8fb6, 0xffb7d0, 0xffe3ec], FIRE = [0xff3a10, 0xff6a1a, 0xff9a4a];
const BASE = { box: 0.55, flat: 1, life: 0.9 };
// step = how many units you move between two pictures
const TRAIL = {
  l_spark: [['star', { s: 0.42, v: 2, up: 2, g: 6, life: 0.55, c: [0xffffff, 0xff9a5a, 0xffd0b0] }]], l_snow: [['snow', { s: 0.42, sway: 1, g: 0.8, up: 1, spin: 2, life: 1.3, c: ICE }]], l_bubble: [['bubble', { s: 0.55, up: 1.6, sway: 1.2, life: 1.5, grow: 1.4, c: [0xbfeaff, 0xe8d8ff, 0xffffff] }]],
  l_leaf: [['leaf', { s: 0.5, sway: 1.6, up: 1.5, g: 1.8, spin: 4, life: 1.4, c: [0x6fbf4a, 0xd8703c, 0xa8462e, 0x8fcf5a] }]], l_note: [['note', { s: 0.55, up: 2, sway: 1.2, life: 1.1, c: PARTY }], ['note2', { s: 0.55, up: 2, sway: 1.2, life: 1.1, c: PARTY }]], l_heart: [['heart', { s: 0.5, up: 1.8, sway: 0.8, life: 1.1, c: [0xff3d6a, 0xff8fb6, 0xffffff] }]],
  l_petal: [['petal', { s: 0.52, sway: 1.8, up: 1.6, g: 1.2, spin: 4, life: 1.6, c: PET }]], l_star: [['star', { s: 0.6, life: 1.1, up: 0.6, c: [0xffffff, 0xb9a8ff, 0x9ad0ff] }], ['dot', { s: 0.3, life: 1.3, up: 1.2, c: 0xc8b8ff }]], l_feather: [['feather', { s: 0.65, sway: 1.5, up: 1.4, g: 1, spin: 2, life: 1.8, c: 0xffffff }]],
  l_smoke: [['puff', { s: 1.7, up: 1.2, life: 1, grow: 1.7, a: 0.75, c: [0x15101f, 0x2a1d42] }], ['dot', { s: 0.3, up: 2, life: 0.9, c: 0xff3048 }]], l_fire: [['flame', { s: 1.15, up: 3.5, life: 0.65, grow: 0.15, c: FIRE }], ['flame', { s: 0.9, up: 4.5, life: 0.5, grow: 0.15, c: FIRE }], ['dot', { s: 0.16, up: 5, sway: 2, life: 1, c: 0xffa25a }]],
  l_bolt: [['bolt', { s: 0.85, v: 4, up: 1.5, life: 0.28, c: [0xffffff, 0x6ab8ff, 0x3d7bff] }], ['dot', { s: 0.22, v: 4, life: 0.4, c: 0x8fd0ff }]], l_prism: [['star', { s: 0.7, up: 1, life: 1, hue: 1 }], ['dot', { s: 1, up: 0.4, life: 0.8, hue: 1, a: 0.7 }]],
};
const HUE = new THREE.Color();
// picture-only: what the menus draw for a trail or a KO effect
export const trailOf = (id) => TRAIL[id];

const KO = {
  k_conf(c, p) { c.show.emit('bit', p, { n: 60, s: 0.45, v: 12, up: 13, g: 15, drag: 0.9, spin: 10, life: 2.2, c: PARTY }); },
  k_heart(c, p) { c.show.emit('heart', p, { n: 22, s: 0.85, v: 9, up: 7, g: 7, drag: 0.6, life: 1.7, c: [0xff3d6a, 0xff8fb6, 0x8a1030] }); c.mfx.spin.wave(p, UP, 1, 8, 0.5, 0xff3d6a, { thick: 0.14 }); },
  k_snow(c, p) { c.show.emit('snow', p, { n: 44, s: 0.75, v: 14, up: 3, drag: 1.6, g: 2, spin: 4, life: 2, c: ICE }); c.mfx.spin.wave(p, UP, 1, 11, 0.6, 0x9fe4ff, { thick: 0.16 }); c.say('crack', 0.4, 1.7, p); },
  k_bubble(c, p) { c.show.emit('bubble', p, { n: 32, s: 1.1, v: 8, up: 5, drag: 1.6, sway: 1.4, life: 2.2, grow: 1.5, c: [0xbfeaff, 0xe8d8ff, 0xffffff] }); c.say('bubble', 0.9, 0.8, p); },
  k_skull(c, p) { c.show.emit('skull', p, { n: 1, s: 4.2, box: 0, up: 5, life: 1.4, grow: 1.5, r: 0, c: 0xffffff }); c.show.emit('skull', p, { n: 14, s: 0.9, v: 10, up: 5, drag: 1, life: 1.5, c: [0xffffff, 0xc8b8ff] }); c.show.emit('puff', p, { n: 14, s: 2.4, v: 7, drag: 1.5, life: 1.2, grow: 1.8, a: 0.7, c: 0x1a1226 }); },
  k_petal(c, p) { c.show.ring('petal', p, { n: 26, s: 0.9, out: 14, drag: 2, spin: 4, life: 1.6, c: PET }); c.show.emit('petal', p, { n: 44, s: 0.7, v: 9, up: 8, g: 4, sway: 3, drag: 0.8, spin: 5, life: 2.6, c: PET }); },
  k_star(c, p) { c.show.emit('star', { x: p.x, y: p.y + 16, z: p.z }, { n: 34, s: 1.2, box: 6, life: 0.95, grow: 0.5, c: [0xffffff, 0xb9a8ff, 0x9ad0ff], dir: { x: 5, y: -24, z: 0 } }); c.show.ring('star', p, { n: 18, s: 0.8, out: 13, drag: 2, life: 0.9, c: 0xffffff }); },
  k_fire(c, p) { c.awk.column(p, 2.6, 34, 0.6, 0xff6a2a); c.show.emit('flame', p, { n: 50, s: 1.8, box: 1.6, v: 5, up: 14, life: 0.9, grow: 0.2, c: FIRE }); c.show.emit('dot', p, { n: 26, s: 0.26, v: 9, up: 10, sway: 3, life: 1.8, c: 0xffa25a }); c.mfx.shock(p, 16, 0.5, 0xff6a2a); c.say('slam', 0.4, 1.4, p); },
  k_works(c, p) { c.later(0.05, () => fireworks(c, V(p.x, p.y + 7, p.z), 0.9)); c.later(0.35, () => { fireworks(c, V(p.x + 5, p.y + 12, p.z - 2), 0.8); c.say('land', 0.6, 1.5, p); }); c.later(0.65, () => { fireworks(c, V(p.x - 5, p.y + 14, p.z + 2), 0.9); c.say('land', 0.6, 1.3, p); }); },
  k_bolt(c, p) { const g = V(p.x, p.y - 2, p.z); c.bolt(g, 54, 6); c.mfx.shock(g, 20, 0.55, 0x8fc0ff); c.fx.cracks(g, 1.1); c.show.emit('bolt', p, { n: 18, s: 1, v: 13, life: 0.4, c: [0xffffff, 0x6ab8ff] }); c.later(0.18, () => { c.bolt(V(g.x + 3, g.y, g.z - 2), 40, 3.4); c.say('crack', 0.6, 1.2, p); }); c.say('crack', 0.9, 0.8, p); c.shake(0.35, p); },
  k_nova(c, p) { const T = [0x24e0c4, 0xb45cff, 0xffffff]; c.mfx.spin.wave(p, UP, 12, 1, 0.35, 0xb45cff, { thick: 0.16 }); for (let i = 0; i < 30; i++) { const a = Math.random() * TAU, h = Math.random() * 2 - 1, r = 9, d = V(Math.cos(a) * r, h * 6, S(a) * r); c.show.emit('star', { x: p.x + d.x, y: p.y + d.y, z: p.z + d.z }, { s: 0.7, box: 0, life: 0.36, grow: 0.3, dir: d.multiplyScalar(-3), c: T }); } c.later(0.34, () => { c.show.emit('star', p, { n: 54, s: 1.3, v: 26, drag: 2, life: 1.4, c: T }); c.show.emit('dot', p, { n: 34, s: 0.7, v: 16, drag: 1, life: 1.8, c: T }); c.mfx.spin.wave(p, UP, 1, 17, 0.7, 0x24e0c4, { thick: 0.14 }); c.mfx.spin.wave(p, V(0.7, 0.5, 0.5).normalize(), 1, 15, 0.7, 0xb45cff, { thick: 0.14, wait: 0.06 }); c.awk.dome(p, 13, 0.5, 0xb45cff); c.say('slam', 0.7, 1.2, p); c.shake(0.4, p); }); },
};

// ---------- pets ----------
const K = () => new Kit(), eyes = (k, x, y, z, r = 0.1) => { for (const s of [-1, 1]) k.ball(0x0d0d14, r, [s * x, y, z], { d: 1 }); return k; };
const flap = (g, w, amp, hz) => { g.add(w[0], w[1]); g.userData.tick = (t) => { const a = S(t * hz) * amp; w[0].rotation.z = a; w[1].rotation.z = -a; }; return g; };
const wing = (c, s, pts) => { const g = K().cut(c, pts.map(([x, y]) => [x * s, y]), 0.06, [0, 0, 0]).done(false); return g; };
export const PETS3D = {
  p_slime() { const g = new THREE.Group(), b = eyes(K().ball(0x3ddc84, 0.62, [0, 0.1, 0], { s: [1, 0.82, 1], d: 2 }).ball(0xd8ffe6, 0.14, [-0.24, 0.42, 0.34]), 0.2, 0.14, 0.55).done(); g.add(b); g.userData.tick = (t) => { const s = S(t * 5); b.scale.set(1 - s * 0.1, 1 + s * 0.14, 1 - s * 0.1); }; return g; },
  p_snow() { return eyes(K().ball(0xf4f8ff, 0.56, [0, -0.2, 0], { d: 2 }).ball(0xf4f8ff, 0.4, [0, 0.5, 0], { d: 2 }).cone(0xff7a2a, 0.08, 0.36, [0, 0.5, 0.5], { r: [Math.PI / 2, 0, 0], n: 6 }).tube(0x22252f, 0.4, 0.4, 0.06, [0, 0.82, 0], { n: 14 }).tube(0x22252f, 0.26, 0.28, 0.36, [0, 1.02, 0], { n: 14 }).box(0xd8263c, [0.86, 0.14, 0.86], [0, 0.22, 0]), 0.14, 0.6, 0.34, 0.06).done(); },
  p_duck() { const g = new THREE.Group(); g.add(eyes(K().ball(0xf7f7f2, 0.5, [0, -0.1, -0.1], { s: [1, 0.85, 1.25], d: 2 }).ball(0xf7f7f2, 0.36, [0, 0.48, 0.3], { d: 2 }).box(0xff7a2a, [0.34, 0.1, 0.36], [0, 0.4, 0.72]), 0.19, 0.58, 0.54, 0.06).done()); const L = wing(0xe3e3da, 1, [[0, 0.2], [0.55, 0.1], [0.5, -0.2], [0, -0.25]]), R = wing(0xe3e3da, -1, [[0, 0.2], [0.55, 0.1], [0.5, -0.2], [0, -0.25]]); L.position.set(0.4, 0, -0.1); R.position.set(-0.4, 0, -0.1); return flap(g, [L, R], 0.5, 11); },
  p_ghost() { const g = new THREE.Group(), k = K().ball(0xf1f4ff, 0.52, [0, 0.2, 0], { d: 2, glow: 0.25 }).tube(0xf1f4ff, 0.52, 0.6, 0.6, [0, -0.1, 0], { n: 14, line: false, glow: 0.25 }); for (let i = 0; i < 5; i++) k.cone(0xf1f4ff, 0.2, 0.4, [Math.cos(i / 5 * TAU) * 0.4, -0.52, S(i / 5 * TAU) * 0.4], { r: [Math.PI, 0, 0], line: false, glow: 0.25 }); eyes(k, 0.18, 0.26, 0.46, 0.1).ball(0x0d0d14, 0.09, [0, 0.02, 0.5]); g.add(k.done()); g.userData.tick = (t) => { g.children[0].rotation.z = S(t * 2) * 0.14; }; return g; },
  p_bat() { const g = new THREE.Group(); g.add(eyes(K().ball(0x4a2f6a, 0.42, [0, 0, 0], { d: 2 }).cone(0x4a2f6a, 0.15, 0.4, [-0.22, 0.44, 0], { n: 4 }).cone(0x4a2f6a, 0.15, 0.4, [0.22, 0.44, 0], { n: 4 }).cone(0xffffff, 0.05, 0.16, [-0.1, -0.16, 0.38], { r: [Math.PI, 0, 0], n: 4, line: false }).cone(0xffffff, 0.05, 0.16, [0.1, -0.16, 0.38], { r: [Math.PI, 0, 0], n: 4, line: false }), 0.15, 0.08, 0.36, 0.08).done()); const P = [[0, 0.16], [0.6, 0.5], [1.15, 0.2], [0.95, -0.2], [0.7, -0.05], [0.5, -0.32], [0.25, -0.1], [0, -0.2]], L = wing(0x6b3fa0, 1, P), R = wing(0x6b3fa0, -1, P); L.position.x = 0.32; R.position.x = -0.32; return flap(g, [L, R], 0.65, 14); },
  p_bot() { const g = new THREE.Group(); g.add(K().box(0xc4ccda, [0.95, 0.8, 0.8], [0, 0, 0]).box(0x10131c, [0.76, 0.46, 0.06], [0, 0.04, 0.42]).box(0x24e0c4, [0.14, 0.2, 0.05], [-0.18, 0.06, 0.46], { glow: 1, line: false }).box(0x24e0c4, [0.14, 0.2, 0.05], [0.18, 0.06, 0.46], { glow: 1, line: false }).tube(0x8a90a0, 0.04, 0.04, 0.36, [0, 0.56, 0], { line: false }).ball(0xff3d6a, 0.11, [0, 0.78, 0], { glow: 0.9 }).box(0x8a90a0, [0.16, 0.36, 0.3], [-0.56, -0.05, 0]).box(0x8a90a0, [0.16, 0.36, 0.3], [0.56, -0.05, 0]).cone(0x24e0c4, 0.24, 0.4, [0, -0.6, 0], { r: [Math.PI, 0, 0], glow: 0.8, line: false }).done()); g.userData.tick = (t) => { g.children[0].rotation.z = S(t * 3) * 0.08; }; return g; },
  p_ember() { const g = new THREE.Group(); g.add(eyes(K().ball(0xff6a2a, 0.46, [0, 0, 0], { d: 1, glow: 0.7 }).cone(0xff3a1a, 0.34, 0.95, [0, 0.55, 0], { n: 6, glow: 0.7, line: false }).cone(0xffb27a, 0.2, 0.6, [0, 0.42, 0.14], { n: 6, glow: 1, line: false }), 0.16, 0.04, 0.4, 0.08).done(false)); g.userData.tick = (t) => { const s = S(t * 13) * 0.06; g.children[0].scale.set(1 - s, 1 + s * 1.6, 1 - s); }; g.userData.puff = ['flame', { s: 0.5, up: 3, life: 0.45, grow: 0.15, box: 0.2, c: FIRE }, 0.09]; return g; },
  p_ufo() { const g = new THREE.Group(), k = K().tube(0xaeb6c6, 0.8, 0.4, 0.2, [0, 0, 0], { n: 16 }).tube(0x6d7588, 0.4, 0.76, 0.16, [0, 0.17, 0], { n: 16 }).ball(0x3ddc84, 0.2, [0, 0.36, 0], { d: 1 }); eyes(k, 0.08, 0.4, 0.17, 0.05); for (let i = 0; i < 6; i++) k.ball(i % 2 ? 0xff3d8a : 0x24e0c4, 0.08, [Math.cos(i / 6 * TAU) * 0.68, 0.02, S(i / 6 * TAU) * 0.68], { glow: 1 }); g.add(k.done()); const d = new THREE.Mesh(new THREE.SphereGeometry(0.42, 14, 8, 0, TAU, 0, Math.PI / 2), glowMat(0x7ff0ff, 0.35)); d.position.y = 0.22; g.add(d); g.userData.tick = (t) => { g.children[0].rotation.y = S(t * 1.4) * 0.8; g.children[0].rotation.z = S(t * 2.2) * 0.12; }; return g; },
  p_drake() { const g = new THREE.Group(), C = 0xd02a3c, D = 0x7a1424, k = K().ball(C, 0.42, [0, -0.05, -0.1], { s: [0.9, 0.9, 1.3], d: 1, line: 24 }).box(C, [0.46, 0.4, 0.56], [0, 0.44, 0.46]).box(D, [0.32, 0.18, 0.28], [0, 0.34, 0.82]).cone(0xe8dccb, 0.07, 0.34, [-0.15, 0.76, 0.3], { r: [-0.5, 0, 0], n: 5 }).cone(0xe8dccb, 0.07, 0.34, [0.15, 0.76, 0.3], { r: [-0.5, 0, 0], n: 5 }).cone(C, 0.2, 1, [0, -0.1, -0.95], { r: [-Math.PI / 2 - 0.2, 0, 0], n: 5 }).cone(0xff8a5a, 0.14, 0.3, [0, 0.12, -1.45], { r: [-Math.PI / 2, 0, 0], n: 4 }); for (const s of [-1, 1]) k.box(0xffe0b0, [0.05, 0.12, 0.12], [s * 0.24, 0.5, 0.56], { glow: 0.8, line: false }).box(D, [0.16, 0.28, 0.2], [s * 0.2, -0.42, 0.12]); g.add(k.done()); const P = [[0, 0.1], [0.5, 0.75], [1.25, 0.62], [1.05, 0.12], [0.8, 0.22], [0.6, -0.12], [0.3, 0], [0, -0.16]], L = wing(0xff6a4a, 1, P), R = wing(0xff6a4a, -1, P); L.position.set(0.28, 0.14, -0.1); R.position.set(-0.28, 0.14, -0.1); g.userData.puff = ['flame', { s: 0.3, up: 1, life: 0.35, grow: 0.2, box: 0.05, c: FIRE }, 0.9]; return flap(g, [L, R], 0.6, 9); },
  p_star() { const g = new THREE.Group(); g.add(K().cut(0x24e0c4, starPts(0.7), 0.3, [0, 0, 0], { glow: 0.55 }).done(false)); const o = new THREE.Mesh(new THREE.TorusGeometry(1, 0.035, 6, 40), glowMat(0xb45cff, 0.9)), o2 = new THREE.Mesh(new THREE.TorusGeometry(0.84, 0.03, 6, 40), glowMat(0xffffff, 0.8)); g.add(o, o2); g.userData.tick = (t) => { g.children[0].rotation.y = t * 1.8; o.rotation.set(t * 1.3, t, 0); o2.rotation.set(1.4 - t, 0, t * 1.7); }; g.userData.puff = ['star', { s: 0.36, v: 1.5, life: 0.8, box: 0.4, c: [0x24e0c4, 0xb45cff, 0xffffff] }, 0.12]; return g; },
};
class Pet {
  constructor(id, e, scene) { this.id = id; this.o = PETS3D[id](); this.o.scale.setScalar(0.9); scene.add(this.o); this.p = V(); this.t = Math.random() * 9; this.pt = 0; this.yaw = e.yaw; this.put(e, 1); }
  put(e, k) { const y = e.vyaw === undefined ? e.yaw : e.vyaw, c = Math.cos(y), s = S(y), w = V(e.pos.x + c * 1.9 - s * 1.3, e.pos.y + (e.lie > 0.5 ? 2.4 : 4.7) + S(this.t * 2.2) * 0.24, e.pos.z - s * 1.9 - c * 1.3); if (this.p.distanceTo(w) > 26) k = 1; this.p.lerp(w, k); this.yaw += wrap(y - this.yaw) * k; }
  step(e, dt, c) {
    this.t += dt; this.put(e, 1 - Math.exp(-dt * 7)); const o = this.o, party = e.emote ? Math.abs(S(this.t * 7)) * 0.5 : 0; o.visible = e.f.root.visible || !!e.show; o.position.copy(this.p); o.position.y += party; o.rotation.y = this.yaw + (e.emote ? S(this.t * 3.5) * 0.7 : 0); if (o.userData.tick) o.userData.tick(this.t, 0);
    const q = o.userData.puff; if (q && o.visible && (this.pt += dt) > q[2]) { this.pt = 0; c.show.emit(q[0], { x: o.position.x, y: o.position.y + 0.3, z: o.position.z }, q[1]); }
  }
}

export class Flair {
  constructor(c) { this.c = c; this.pets = new Map(); this.was = new Map(); this.q = []; c.later = (t, fn) => this.q.push([t, fn]); this.t = 0; }
  // e's gear and aura, once a frame
  step(e, gear, aura, dt) {
    const pid = gear && gear.pet, have = this.pets.get(e); if (have && have.id !== pid) { dump(have.o); this.pets.delete(e); } if (pid && PETS3D[pid]) { if (!this.pets.has(e)) this.pets.set(e, new Pet(pid, e, this.c.scene)); this.pets.get(e).step(e, dt, this.c); }
    const w = this.was.get(e) || this.was.set(e, { p: e.pos.clone(), d: 0, i: 0 }).get(e), mv = Math.hypot(e.pos.x - w.p.x, e.pos.z - w.p.z), tr = TRAIL[gear && gear.trail]; w.p.copy(e.pos);
    if (tr && dt > 0 && mv < 9 && mv / dt > 9 && e.f.root.visible && !(e.lie > 0.5)) { w.d += mv; const st = e.dashT > 0 ? 0.6 : 1.25; while (w.d > st) { w.d -= st; const [k, o] = tr[w.i++ % tr.length]; this.puff(k, o, { x: e.pos.x, y: e.pos.y + 0.5 + (e.dashT > 0 || !e.grounded ? Math.random() * 2.6 : 0.2), z: e.pos.z }); } }
    const A = byId[aura]; if (A && (A.hue || A.beat) && e.f.auraC) { const C = e.f.auraC, u = this.t * (A.hue || 0); if (A.hue) { if (A.beat) C.set(A.c).lerp(HUE.set(A.fist), 0.5 + 0.5 * S(this.t * 1.6)); else C.setHSL(u % 1, 0.85, 0.6); if (e.f.fist) e.f.fist.uC.value.copy(C); } if (A.beat && e.f.fist) { const b = (this.t * 1.2) % 1, k = Math.exp(-b * 6) + 0.6 * Math.exp(-Math.abs(b - 0.22) * 22); e.f.fist.uC.value.copy(C).lerp(HUE.set(0xffffff), k * 0.6); } }
  }
  puff(k, o, p) { const q = { ...BASE, ...o }; if (o.hue) { HUE.setHSL((this.t * 0.35 + Math.random() * 0.12) % 1, 0.9, 0.62); q.c = HUE.getHex(); } this.c.show.emit(k, p, q); }
  ko(gear, p) { const f = KO[gear && gear.kofx]; if (f) f(this.c, V(p.x, p.y + 2.4, p.z)); }
  update(dt, list) {
    this.t += dt; for (let i = this.q.length - 1; i >= 0; i--) if ((this.q[i][0] -= dt) <= 0) { const [, fn] = this.q.splice(i, 1)[0]; fn(); }
    for (const e of this.pets.keys()) if (!list.has(e)) { dump(this.pets.get(e).o); this.pets.delete(e); } for (const e of this.was.keys()) if (!list.has(e)) this.was.delete(e);
  }
}
export { wings };
