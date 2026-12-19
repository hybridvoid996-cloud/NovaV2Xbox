// Little pictures for the menus: the real fighter model, posed or dressed, drawn once off screen and kept.
import * as THREE from '/vendor/three/three.module.min.js';
import { Fighter } from './rig.mjs?v=29';
import { STYLES } from './anims.mjs?v=17';
import { POSES } from './emotes.mjs?v=9';
import { Wear } from './wear.mjs?v=13';
import { byId } from './items.mjs?v=9';
import { propsFor, dump } from './emote-fx.mjs?v=7';
import { PETS3D, trailOf } from './flair.mjs?v=14';
import { PROPS } from './props.mjs?v=6';
import { dieProp } from './boxed-fx.mjs?v=2';
import { stamp, PARTY } from './fx-show.mjs?v=3';

const SIZE = 176, SRGB = new Uint8ClampedArray(256);
for (let i = 0; i < 256; i++) { const v = i / 255; SRGB[i] = 255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055); }
// slot -> [look-at height, distance, turn]
const VIEW = { head: [4.55, 5.2, 0.45], face: [4.5, 4.4, 0.4], neck: [3.7, 7.4, 2.5], back: [2.9, 9.6, 2.6], waist: [2.2, 6.6, 0.4], hands: [2.6, 9.4, 0.5] };
// the ones that stick out further than the rest
const WIDE = { g_angel: 11, g_crystal: 11, g_bat: 10, g_nova: 15, g_blades: 11, g_balloon: 17, g_sword: 12, g_duck: 9, g_ctail: 8, g_tophat: 6.4, g_wizard: 7, g_antler: 6.6, g_party: 6.2, g_vcrown: 6.2, g_santa: 6, g_viking: 6, g_halo: 6 }, FRONT = { g_candy: 1, g_bow: 1, g_medal: 1, g_chain: 1 };
// what stands for a finisher, and for the KO effects and trails which are only little pictures
const FIN = { f_tomb: 'tomb', f_gift: 'gift', f_ice: 'ice', f_piano: 'piano', f_rocket: 'rocket', f_ufo: 'ufo', f_snow: 'snowball', f_dance: 'floor', f_golf: 'club', f_shade: 'oath', f_boxed: 'die' }, FLAT = { f_combo: ['star', [0xffffff, 0xff3a5c, 0x4a8bff, 0xff9ab0]], f_petal: ['petal', [0xff8fb6, 0xffb7d0, 0xffe3ec]], f_bolt: ['bolt', [0xffffff, 0x8fc0ff, 0x3d7bff]], f_hole: ['star', [0xb45cff, 0xffffff, 0x7a5cff]], k_conf: ['bit', PARTY], k_heart: ['heart', [0xff3d6a, 0xff8fb6, 0xffffff]], k_snow: ['snow', [0xffffff, 0x9fe4ff]], k_bubble: ['bubble', [0xbfeaff, 0xe8d8ff]], k_skull: ['skull', [0xffffff, 0xc8b8ff]], k_petal: ['petal', [0xff8fb6, 0xffb7d0]], k_star: ['star', [0xffffff, 0xb9a8ff, 0x9ad0ff]], k_fire: ['flame', [0xff3a10, 0xff6a1a, 0xff9a4a]], k_works: ['star', PARTY], k_bolt: ['bolt', [0xffffff, 0x6ab8ff]], k_nova: ['star', [0x24e0c4, 0xb45cff, 0xffffff]] };
function flat(id, trail) {
  const c = document.createElement('canvas'); c.width = c.height = SIZE; const g = c.getContext('2d'), M = SIZE / 2; let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  if (trail) { for (let i = 11; i >= 0; i--) { const [k, o] = trail[i % trail.length], u = i / 11, C = o.hue ? PARTY : Array.isArray(o.c) ? o.c : [o.c || 0xffffff]; stamp(g, k, 34 + u * 112, 140 - u * 92 + Math.sin(u * 7) * 16, 20 + 34 * u, C[i % C.length], k === 'flame' || k === 'note' || k === 'heart' ? 0.2 : r() * 5, 0.35 + 0.65 * u); } return c; }
  const [k, C] = FLAT[id], N = 16; for (let i = 0; i < N; i++) { const a = i / N * Math.PI * 2 + r(), d = 34 + r() * 40; stamp(g, k, M + Math.cos(a) * d, M + Math.sin(a) * d, 20 + r() * 18, C[i % C.length], r() * 6, 0.95); } stamp(g, k, M, M, 86, C[0], k === 'bit' ? 0.5 : 0); return c;
}

export class Thumbs {
  constructor(renderer, parts) { this.r = renderer; this.parts = parts; this.done = {}; this.todo = []; }
  // a canvas element that fills in with the item's picture as soon as it's ready
  into(id) {
    const el = document.createElement('canvas'); el.width = el.height = SIZE; el.setAttribute('aria-hidden', 'true');
    if (this.done[id]) el.getContext('2d').drawImage(this.done[id], 0, 0, SIZE, SIZE); else this.todo.push([id, el]);
    if (!this.busy && this.todo.length) { this.busy = true; setTimeout(() => this.next(), 0); }
    return el;
  }
  next() {
    const job = this.todo.shift(); if (!job) { this.busy = false; return; }
    const [id, el] = job;
    if (!this.done[id]) {
      try { this.done[id] = this.draw(id); } catch (e) { console.warn('No picture for', id, e); this.done[id] = document.createElement('canvas'); this.done[id].width = this.done[id].height = 1; }
    }
    el.getContext('2d').drawImage(this.done[id], 0, 0, SIZE, SIZE);
    setTimeout(() => this.next(), 12);          // about one a frame, so opening a menu never stutters
  }
  setup() {
    this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(32, 1, 0.1, 60);
    const k = new THREE.DirectionalLight(0xffffff, 2.6); k.position.set(3, 7, 8); this.scene.add(new THREE.HemisphereLight(0xdfe6ff, 0x57506a, 1.7), k);
    this.f = new Fighter(this.parts, { skin: 0xc68e6a, shirt: 0x33507f, pants: 0x3a3e48 }, STYLES.dragon); this.scene.add(this.f.root); this.wear = new Wear(this.f);
    this.rt = new THREE.WebGLRenderTarget(SIZE, SIZE, { samples: 4 });
  }
  draw(id) {
    const tr = trailOf(id); if (tr || FLAT[id]) return flat(id, tr); if (!this.f) this.setup();
    const it = byId[id], f = this.f, r = this.r, pose = POSES[id];
    let y = 2.5, dist = 11.5, turn = 0.42, z = 0, sx = 0;
    if (it.slot === 'pet' || FIN[id]) return this.object(it.slot === 'pet' ? PETS3D[id]() : id === 'f_boxed' ? dieProp() : PROPS[FIN[id]](), id);
    if (it.kind === 'Accessory') { [y, dist, turn] = VIEW[it.slot]; if (WIDE[id]) dist = WIDE[id]; if (FRONT[id]) turn = 0.4; if (id === 'g_balloon') y = 4.6; if (id === 'g_duck') turn = 0.6; this.wear.set({ [it.slot]: id }); } else this.wear.set({});
    f.guard = 0; f.time = 1;
    f.update(3, { speed: 0, rel: 0, lie: 0, grounded: true, vy: 0, attack: null, hurt: 0, override: pose ? (P) => pose.f(P, pose.snap) : null });
    // emotes: fit the picture round the fighter and whatever the emote brings along
    const extra = pose ? propsFor(id, f, f.root) : []; if (pose) { f.root.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(f.j.torso); for (const k of ['legL', 'legR']) b.expandByObject(f.j[k]); for (const o of extra) b.expandByObject(o); b.max.y = Math.min(b.max.y, 9); const s = b.getSize(new THREE.Vector3()), c = b.getCenter(new THREE.Vector3()); y = c.y; z = c.z; sx = c.x; dist = Math.max(7.6, Math.max(s.y, s.x, s.z * 0.8) * 1.7 + 1.1); if (s.y < s.z * 0.8) turn = 1.1; }
    this.cam.position.set(Math.sin(turn) * dist + sx, y + dist * 0.1, Math.cos(turn) * dist + z); this.cam.lookAt(sx, y, z);
    const c = this.shoot(); for (const o of extra) dump(o); return c;
  }
  // just a thing on its own
  object(o, id) {
    if (o.userData.tick) o.userData.tick(0.4, 0); if (id === 'f_golf') o.rotation.z = 0.6; if (id === 'f_shade') o.rotation.z = 2.5; this.f.root.visible = false; this.scene.add(o); o.updateMatrixWorld(true); const b = new THREE.Box3(); o.traverse((m) => { if (m.isMesh && m.visible && !(m.material.transparent && id === 'f_ufo')) b.expandByObject(m, true); }); if (id === 'f_ufo') for (const m of o.children) if (m.material && m.material.transparent) m.visible = false;
    const s = b.getBoundingSphere(new THREE.Sphere()), d = s.radius * (id === 'f_golf' || id === 'f_shade' ? 2.9 : 3.3), up = id === 'f_dance' ? 0.75 : 0.28; this.cam.position.set(s.center.x + d * 0.5, s.center.y + d * up, s.center.z + d * 0.85); this.cam.lookAt(s.center); const c = this.shoot(); dump(o); this.f.root.visible = true; return c;
  }
  shoot() {
    const r = this.r, a = r.getClearAlpha(), rt = r.getRenderTarget(), px = new Uint8Array(SIZE * SIZE * 4);
    r.setClearAlpha(0); r.setRenderTarget(this.rt); r.clear(); r.render(this.scene, this.cam);
    r.readRenderTargetPixels(this.rt, 0, 0, SIZE, SIZE, px); r.setRenderTarget(rt); r.setClearAlpha(a);
    const c = document.createElement('canvas'); c.width = c.height = SIZE;
    const g = c.getContext('2d'), im = g.createImageData(SIZE, SIZE);
    for (let row = 0; row < SIZE; row++) for (let i = 0; i < SIZE; i++) {
      const s = ((SIZE - 1 - row) * SIZE + i) * 4, d = (row * SIZE + i) * 4;
      im.data[d] = SRGB[px[s]]; im.data[d + 1] = SRGB[px[s + 1]]; im.data[d + 2] = SRGB[px[s + 2]]; im.data[d + 3] = px[s + 3];
    }
    g.putImageData(im, 0, 0); return c;
  }
}
