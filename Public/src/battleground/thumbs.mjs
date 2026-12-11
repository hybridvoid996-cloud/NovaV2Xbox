// Little pictures for the menus: the real fighter model, posed or dressed, drawn once off screen and kept.
import * as THREE from '/vendor/three/three.module.min.js';
import { Fighter } from './rig.mjs?v=21';
import { STYLES } from './anims.mjs?v=10';
import { POSES } from './emotes.mjs?v=1';
import { Wear } from './wear.mjs?v=1';
import { byId } from './items.mjs?v=1';

const SIZE = 176, SRGB = new Uint8ClampedArray(256);
for (let i = 0; i < 256; i++) { const v = i / 255; SRGB[i] = 255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055); }
// slot -> [look-at height, distance, turn]
const VIEW = { head: [4.55, 5.2, 0.45], face: [4.5, 4.4, 0.4], neck: [3.7, 7.4, 2.5], back: [2.9, 9.6, 2.6], waist: [2.2, 6.6, 0.4], hands: [2.6, 9.4, 0.5] };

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
    if (!this.f) this.setup();
    const it = byId[id], f = this.f, r = this.r, pose = POSES[id];
    let y = 2.5, dist = 11.5, turn = 0.42, z = 0;
    if (it.kind === 'Accessory') { [y, dist, turn] = VIEW[it.slot]; this.wear.set({ [it.slot]: id }); } else this.wear.set({});
    f.guard = 0; f.time = 1;
    f.update(3, { speed: 0, rel: 0, lie: 0, grounded: true, vy: 0, attack: null, hurt: 0, override: pose ? (P) => pose.f(P, pose.snap) : null });
    if (id === 'e_push') { turn = 1.2; y = 1.2; z = 2.4; }
    if (id === 'e_sit') y = 1.7;
    if (id === 'e_fist') { y = 3; dist = 13; }
    this.cam.position.set(Math.sin(turn) * dist, y + dist * 0.1, Math.cos(turn) * dist + z); this.cam.lookAt(0, y, z);
    const a = r.getClearAlpha(), rt = r.getRenderTarget(), px = new Uint8Array(SIZE * SIZE * 4);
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
