// What the owner's commands do in the square. The same thing runs on every player's screen; anything that changes a fighter
// (health, position, coins) only happens in that player's own game, the same way punches work.
//   run(c)      c = { cmd, arg, by, n } and the fighters it's for
//   update(dt)  everything that's still going on: sizes, ice, meteors, drops, the dance floor
import * as THREE from '/vendor/three/three.module.min.js';
import { PROPS, heartPts, starPts } from './props.mjs?v=6';
import { PARTY } from './fx-show.mjs?v=2';
import { POSES } from './emotes.mjs?v=4';
import { byId } from './items.mjs?v=5';

const TAU = Math.PI * 2, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0), RED = 0xff2346, TEAL = 0x24e0c4, PINK = 0xff5c9a, VIO = 0xb45cff, ICE = 0x9fe4ff, HOT = 0xff6a2a;
const SIZE = { giant: 1.9, tiny: 0.5 }, SIZE_T = 45, ICE_T = 4;
// the same "random" numbers on every screen, worked out from the command's own id
function dice(text) { let h = 2166136261; for (const c of String(text)) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; return () => { h = (h + 0x6d2b79f5) >>> 0; let t = Math.imul(h ^ (h >>> 15), 1 | h); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const DROP = { coins: { n: 30, c: TEAL, word: '+10', at: 10 }, hearts: { n: 12, c: PINK, word: '+25 health', at: 25 }, stars: { n: 12, c: VIO, word: '+20 awakening', at: 20 } };

// a rough block of ice: uneven corners, snow on top and spikes growing out around the feet
function iceBlock() {
  const root = new THREE.Group(), see = new THREE.MeshLambertMaterial({ color: 0xbfeaff, emissive: 0x1d5f92, transparent: true, opacity: 0.34, depthWrite: false, flatShading: true }), hard = new THREE.MeshLambertMaterial({ color: 0xc9efff, emissive: 0x3a86b8, flatShading: true }), snow = new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0x55636f, flatShading: true });
  // eight points a floor, so it reads as a cut crystal instead of a box
  const P = [], X = [], ring = [[0, 1], [1.6, 0.93], [4.6, 1.02], [6.3, 0.72]], K = [[2.5, 1], [1.3, 2.1], [-1.1, 2.2], [-2.4, 1.2], [-2.6, -0.9], [-1.2, -2], [1.2, -2.2], [2.4, -1.1]];
  ring.forEach(([y, s], j) => K.forEach(([x, z], i) => P.push(x * s * (1 + ((i * 7 + j * 5) % 4 - 1.5) * 0.05), y + ((i * 5 + j * 3) % 3 - 1) * (j ? 0.22 : 0), z * s * (1 + ((i * 3 + j) % 4 - 1.5) * 0.05)))); P.push(0.2, 7, -0.1);
  for (let j = 0; j < 3; j++) for (let i = 0; i < 8; i++) { const a = j * 8 + i, b = j * 8 + (i + 1) % 8; X.push(a, a + 8, b, b, a + 8, b + 8); } for (let i = 0; i < 8; i++) X.push(24 + i, 32, 24 + (i + 1) % 8);
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setIndex(X); geo.computeVertexNormals(); const block = new THREE.Mesh(geo, see); see.side = THREE.DoubleSide;
  block.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo, 12), new THREE.LineBasicMaterial({ color: 0xe8f8ff, transparent: true, opacity: 0.75 }))); root.add(block);
  const spikes = new THREE.InstancedMesh(new THREE.ConeGeometry(0.5, 1, 5).translate(0, 0.5, 0), hard, 13), caps = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), snow, 9), o = new THREE.Object3D();
  for (let i = 0; i < 13; i++) { const a = i / 13 * TAU + (i % 3) * 0.16, out = 0.3 + (i % 3) * 0.14; o.position.set(Math.cos(a) * 2.6, -0.1, Math.sin(a) * 2.3); o.rotation.set(Math.sin(a) * out, 0, -Math.cos(a) * out); o.scale.set(0.8 + (i % 2) * 0.5, 1.3 + (i * 5 % 4) * 0.55, 0.8 + (i % 2) * 0.5); o.updateMatrix(); spikes.setMatrixAt(i, o.matrix); }
  for (let i = 0; i < 9; i++) { const a = i / 8 * TAU, r = i < 8 ? 1.35 : 0; o.position.set(Math.cos(a) * r * 1.05, 6.42 + (i < 8 ? (i % 2) * 0.12 : 0.35), Math.sin(a) * r * 0.95); o.rotation.set(0, a, 0); o.scale.set(0.85, 0.3, 0.75); o.updateMatrix(); caps.setMatrixAt(i, o.matrix); }
  spikes.frustumCulled = caps.frustumCulled = false; root.add(spikes, caps); return root;
}

export class OwnerPowers {
  // g = what the game lends us: scene, me, show, fx, mfx, awk, bolt, beats, ground, collide, say, shake, popup, hurl, knock, sky, toast, banner, save, dance, kick, low, calm()
  constructor(g) { this.g = g; this.sized = new Map(); this.iced = new Map(); this.jobs = []; this.drops = []; this.meteors = []; this.packs = {}; this.floor = null; }

  run(c, who) {
    const g = this.g, f = this['do_' + c.cmd]; if (!f) return; const me = who.includes(g.me);
    if (who.length) for (const e of who) f.call(this, e, c, e === g.me); else f.call(this, c);
    if (me && SAY[c.cmd]) { const [a, b] = SAY[c.cmd](c); g.toast(a, b); }
  }

  // ---------- giving things ----------
  sparkle(e, colour, word) { const g = this.g, p = e.pos, q = V(p.x, p.y + 3, p.z); g.mfx.spin.wave(V(p.x, p.y + 0.3, p.z), UP, 1, 7, 0.6, colour, { thick: 0.16 }); g.show.emit('star', q, { n: 16, s: 0.7, v: 9, up: 5, drag: 2, life: 0.9, c: [colour, 0xffffff] }); g.say('charge', 0.4, 1.8, p); if (word) g.popup(word, V(p.x, p.y + 6.4, p.z)); }
  do_coins(e, c, me) { this.sparkle(e, TEAL, '+' + c.arg.n.toLocaleString() + ' coins'); if (me) this.g.save.earn(c.arg.n, ''); }
  do_xp(e, c, me) { this.sparkle(e, VIO, '+' + c.arg.n.toLocaleString() + ' XP'); if (me) { this.g.save.xp += c.arg.n; this.g.save.check(); this.g.save.soon(); } }
  do_item(e, c, me) { const i = byId[c.arg.id]; if (!i || i.own) return; this.sparkle(e, PINK, i.name); if (me && !this.g.save.give(i.id, 'From ' + c.by)) this.g.toast('You already had ' + i.name); }
  do_heal(e, c, me) { this.sparkle(e, 0x57e08a, 'Healed'); this.g.show.emit('heart', V(e.pos.x, e.pos.y + 2.5, e.pos.z), { n: 10, s: 0.5, box: 1.2, up: 5, sway: 1, life: 1.2, c: [0x57e08a, 0xffffff] }); if (!e.remote && !(e.ko > 0)) e.hp = 100; }
  do_awaken(e, c, me) { this.sparkle(e, RED, 'Awakening ready'); if (me) this.g.fill(100); }

  // ---------- messing with people ----------
  // somebody in the middle of a move can't be moved: wait for it to be over
  soon(fn, n = 0) { if (!fn() && n < 30) this.at(0.15, () => this.soon(fn, n + 1)); }
  do_launch(e) { const g = this.g, p = e.pos; g.fx.big.dust(p, 10, 1.6, 12, 3); g.mfx.shock(p, 12, 0.45, 0xffffff); g.awk.column(p, 1.8, 18, 0.35, 0xffffff); g.say('slam', 0.6, 1.3, p); g.shake(0.3, p); if (!e.remote) this.soon(() => e.ko > 0 || g.hurl(e, 78)); }
  do_strike(e) { const g = this.g, p = e.pos; g.bolt(p, 46, 10); g.awk.column(p, 1.1, 46, 0.28, 0xbcd8ff); g.mfx.shock(p, 14, 0.5, 0x8fc0ff); g.fx.cracks(p, 0.8); g.fx.debris(p, 10, 0.6); g.show.emit('bolt', V(p.x, p.y + 2.5, p.z), { n: 14, s: 0.8, v: 10, life: 0.4, c: [0xffffff, 0x8fc0ff] }); g.say('crack', 0.9, 1, p); g.say('slam', 0.8, 0.9, p); g.shake(0.5, p); if (!e.remote && !(e.ko > 0)) e.hp = Math.max(1, e.hp - 30); if (!e.remote) g.hurl(e, 34); }
  do_ko(e) { const g = this.g, p = e.pos; g.mfx.shock(p, 16, 0.5, RED); g.fx.big.dust(p, 8, 1.6, 10, 3); g.say('heavy', 0.9, 0.8, p); g.shake(0.4, p); if (!e.remote) this.soon(() => e.ko > 0 || g.knock(e)); }
  do_freeze(e) {
    const g = this.g, old = this.iced.get(e); if (old) old.t = ICE_T; else {
      const m = iceBlock(); m.scale.setScalar(e.f.root.scale.y || 1); g.scene.add(m); this.iced.set(e, { m, t: ICE_T, in: 0, s: m.scale.x });
    }
    e.hold = ICE_T; if (e === g.me) { e.stun = Math.max(e.stun || 0, ICE_T); e.vel.x = e.vel.z = 0; g.calmDown(); } g.show.emit('snow', V(e.pos.x, e.pos.y + 3, e.pos.z), { n: 18, s: 0.6, box: 1.6, v: 5, life: 1.2, c: [0xffffff, ICE] }); g.say('crack', 0.5, 1.9, e.pos);
  }
  thaw(e, o) { const g = this.g; this.iced.delete(e); o.m.removeFromParent(); o.m.traverse((q) => { if (q.geometry) { q.geometry.dispose(); q.material.dispose(); } }); if (e.hold > 0) e.hold = 0; g.show.emit('bit', V(e.pos.x, e.pos.y + 3, e.pos.z), { n: 26, s: 0.6, box: 1.6, v: 11, up: 5, g: 22, spin: 8, life: 1, add: 0.3, c: [0xffffff, ICE] }); g.say('crack', 0.6, 1.5, e.pos); }
  do_dance(e, c, me) { if (!POSES[c.arg.id]) return; if (!e.remote) this.soon(() => e.ko > 0 || this.g.dance(e, c.arg.id)); this.g.show.ring('note', V(e.pos.x, e.pos.y + 1, e.pos.z), { n: 8, s: 0.7, out: 6, drag: 2, lift: 3, life: 0.9, c: PARTY }); }
  size(e, k, head) { const o = this.sized.get(e) || { k: 1, head: 1 }; o.to = k; o.headTo = head; o.t = SIZE_T; this.sized.set(e, o); const p = e.pos; this.g.show.emit('puff', V(p.x, p.y + 3, p.z), { n: 14, s: 2.4, box: 1.6, v: 5, life: 0.6, grow: 1.6, a: 0.8, c: 0xffffff }); this.g.say('charge', 0.5, k > 1 || head > 1 ? 0.7 : 1.9, p); }
  do_giant(e) { this.size(e, SIZE.giant, 1); } do_tiny(e) { this.size(e, SIZE.tiny, 1); } do_bighead(e) { const o = this.sized.get(e); this.size(e, o ? o.to : 1, 2.3); } do_normal(e) { if (this.sized.has(e)) this.size(e, 1, 1); if (this.iced.has(e)) { this.thaw(e, this.iced.get(e)); if (e === this.g.me) e.stun = 0; } }
  do_bring(e, c, me) {
    const g = this.g, from = V(e.pos.x, e.pos.y + 3, e.pos.z), puff = (p) => { g.show.emit('star', p, { n: 18, s: 0.8, v: 10, drag: 2, life: 0.7, c: [RED, 0xffffff] }); g.mfx.spin.wave(V(p.x, p.y - 2.7, p.z), UP, 1, 8, 0.5, RED, { thick: 0.18 }); };
    puff(from); if (e.remote) return; const a = Math.random() * TAU; this.soon(() => { if (e.ko > 0) return true; if (!g.place(e, c.arg.x + Math.sin(a) * 7, c.arg.z + Math.cos(a) * 7, a + Math.PI)) return false; puff(V(e.pos.x, e.pos.y + 3, e.pos.z)); g.say('dash', 0.7, 1.3, e.pos); return true; });
  }
  do_kick(e, c, me) { if (me) this.g.kick(c.by); else { const p = e.pos; this.g.show.emit('puff', V(p.x, p.y + 3, p.z), { n: 16, s: 2.6, box: 1.4, v: 6, life: 0.7, grow: 1.8, a: 0.9, c: 0xffffff }); this.g.say('dash', 0.8, 0.8, p); } }

  // ---------- the whole square ----------
  at(sec, fn) { this.jobs.push({ t: sec, fn }); if (this.jobs.length > 160) this.jobs.shift(); }
  do_say(c) { this.g.banner(c.arg.text, c.by); this.g.say('charge', 0.7, 1.2); }
  do_sky(c) { this.g.sky(c.arg.to); }
  do_meteors(c) {
    const g = this.g, r = dice(c.n), N = g.low ? 9 : 14; g.say('rumble', 0.8, 0.8);
    for (let i = 0; i < N; i++) { const a = r() * TAU, d = 7 + Math.sqrt(r()) * 29, x = c.arg.x + Math.cos(a) * d, z = c.arg.z + Math.sin(a) * d, lean = r() * TAU, s = 2 + r() * 1.5; this.at(0.4 + i * 0.5, () => this.meteor(x, z, lean, s)); }
  }
  meteor(x, z, lean, s) {
    const g = this.g, y = g.ground(x, z); let o = this.meteors.find((q) => !q.on); if (!o) { if (this.meteors.length >= 4) return; const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshLambertMaterial({ color: 0x3a2622, emissive: 0x8a2408, flatShading: true })); m.frustumCulled = false; g.scene.add(m); o = { m }; this.meteors.push(o); }
    Object.assign(o, { on: true, t: 0, d: 1.15, s, to: V(x, y, z), from: V(x + Math.cos(lean) * 34, y + 62, z + Math.sin(lean) * 34) }); o.m.scale.setScalar(s); o.m.visible = true; g.fx.ring(V(x, y, z), 9, 1.1, HOT);
  }
  land(o) {
    const g = this.g, p = o.to; o.on = false; o.m.visible = false; g.mfx.shock(p, 18, 0.55, HOT); g.fx.big.dust(p, 14, 2, 15, 3.6); g.fx.cracks(p, 1.1); g.fx.debris(p, g.low ? 8 : 18, 0.9); g.show.emit('flame', V(p.x, p.y + 1, p.z), { n: 26, s: 1.6, box: 1, v: 12, up: 8, drag: 1.5, life: 0.7, grow: 0.2, c: [0xff3a10, HOT, 0xff9a4a] }); g.say('slam', 1, 0.75, p); g.shake(0.6, p); this.blast(p, 10, 52, 15);
  }
  // anybody standing too close goes flying. It can't knock you out
  blast(p, r, up, dmg) { for (const e of this.g.fighters()) { if (e.remote || this.g.safe(e)) continue; const x = e.pos.x - p.x, z = e.pos.z - p.z, d = Math.hypot(x, z); if (d > r || e.ko > 0) continue; const k = d || 1; if (this.g.hurl(e, up, x / k * 26, z / k * 26)) e.hp = Math.max(1, e.hp - dmg); } }
  do_storm(c) {
    const g = this.g, r = dice(c.n); g.say('rumble', 0.8, 1);
    for (let i = 0; i < 12; i++) { const a = r() * TAU, d = 5 + Math.sqrt(r()) * 30, x = c.arg.x + Math.cos(a) * d, z = c.arg.z + Math.sin(a) * d; this.at(0.3 + i * 0.65 + r() * 0.2, () => { const p = V(x, g.ground(x, z), z); g.bolt(p, 46, 9); g.mfx.shock(p, 11, 0.45, 0x8fc0ff); g.fx.cracks(p, 0.6); g.fx.debris(p, 6, 0.5); g.show.emit('bolt', V(x, p.y + 1, z), { n: 8, s: 0.8, v: 8, life: 0.35, c: [0xffffff, 0x8fc0ff] }); g.say('crack', 0.8, 0.9 + (i % 3) * 0.15, p); g.shake(0.3, p); this.blast(p, 6, 40, 10); }); }
  }
  do_fireworks(c) {
    const g = this.g, r = dice(c.n), N = g.low ? 10 : 18;
    for (let i = 0; i < N; i++) {
      const a = r() * TAU, d = 8 + r() * 26, x = c.arg.x + Math.cos(a) * d, z = c.arg.z + Math.sin(a) * d, h = 15 + r() * 10, A = PARTY[Math.floor(r() * PARTY.length)], B = PARTY[Math.floor(r() * PARTY.length)], kind = r() < 0.2 ? 'heart' : 'star', t = i * 0.5;
      this.at(t, () => { const y = g.ground(x, z); g.say('dash', 0.35, 1.7, V(x, y, z)); for (let j = 0; j < 12; j++) this.at(j * 0.05, () => g.show.emit('dot', V(x, y + h * Math.sin(j / 11 * Math.PI / 2), z), { n: 2, s: 0.5, box: 0.15, life: 0.5, g: 3, c: [0xffffff, A] })); });
      this.at(t + 0.62, () => { const p = V(x, g.ground(x, z) + h, z); g.show.emit(kind, p, { n: 50, s: 1.9, v: 24, drag: 1.5, g: 5, life: 1.8, grow: 0.35, c: [A, B, 0xffffff] }); g.show.emit('dot', p, { n: 34, s: 0.8, v: 15, drag: 1.1, g: 7, life: 2.1, c: [A, B] }); g.mfx.spin.wave(p, UP, 1, 13, 0.5, A, { thick: 0.1 }); g.say('heavy', 0.5, 1.5, p); });
    }
  }
  do_party(c) {
    const g = this.g, x = c.arg.x, z = c.arg.z, p = V(x, g.ground(x, z) + 0.06, z); this.endParty(); const root = new THREE.Group(), fl = PROPS.floor(), ball = PROPS.disco(); ball.position.y = 13; ball.scale.setScalar(1.5); root.add(fl, ball); root.position.copy(p); g.scene.add(root);
    const b = new THREE.Box3().setFromObject(fl), w = b.max.x - b.min.x || 1; fl.scale.set(24 / w, 1, 24 / w); this.floor = { root, parts: [fl, ball], t: 0, p, beat: g.beats.start('disco') }; g.fx.ring(p, 16, 0.6, PINK); g.say('charge', 0.8, 1.1, p); g.show.emit('bit', V(x, p.y + 8, z), { n: 50, s: 0.45, v: 14, up: 8, g: 9, drag: 1, spin: 8, life: 2.6, c: PARTY });
  }
  endParty() { const F = this.floor; if (!F) return; this.floor = null; this.g.beats.stop(F.beat); F.root.removeFromParent(); F.root.traverse((o) => { if (o.isInstancedMesh) o.dispose(); if (o.geometry) o.geometry.dispose(); if (o.material && !o.material.isLineBasicMaterial) o.material.dispose(); }); }

  // things that fall out of the sky. Everybody sees them and can pick up their own
  pack(what) {
    if (this.packs[what]) return this.packs[what]; const D = DROP[what], flat = (pts, d) => new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y))), { depth: d, bevelEnabled: false }).translate(0, 0, -d / 2);
    const geo = what === 'coins' ? new THREE.CylinderGeometry(0.75, 0.75, 0.24, 6).rotateX(Math.PI / 2) : what === 'hearts' ? flat(heartPts(0.85), 0.35) : flat(starPts(1), 0.35), N = 64, C = new THREE.Color(D.c), m = new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial({ color: C, emissive: C.clone().multiplyScalar(0.4), flatShading: true }), N);
    m.frustumCulled = false; m.castShadow = !this.g.low; m.count = 0; this.g.scene.add(m); return this.packs[what] = m;
  }
  do_drop(c) {
    const what = c.arg.what, D = DROP[what]; if (!D) return; const g = this.g, r = dice(c.n); this.pack(what); g.say('charge', 0.7, 1.4);
    for (let i = 0; i < D.n; i++) { if (this.drops.length >= 120) this.drops.shift(); const a = r() * TAU, d = 3 + Math.sqrt(r()) * 25, x = c.arg.x + Math.cos(a) * d, z = c.arg.z + Math.sin(a) * d; this.drops.push({ what, x, z, y: g.ground(x, z) + 26 + r() * 16, vy: 0, t: 0, in: r() * 1.6, ph: r() * TAU, down: false }); }
  }
  take(o) {
    const g = this.g, D = DROP[o.what], me = g.me, p = V(o.x, o.y, o.z); if (o.what === 'hearts') me.hp = Math.min(100, me.hp + D.at); else if (o.what === 'stars') g.fill(D.at); else g.save.earn(D.at, '');
    g.show.emit('star', p, { n: 7, s: 0.5, v: 6, up: 3, life: 0.5, c: [D.c, 0xffffff] }); g.popup(D.word, V(o.x, o.y + 1.6, o.z)); g.say('hit', 0.3, 2.3, p);
  }

  update(dt) {
    const g = this.g, me = g.me, all = g.fighters();
    for (let i = this.jobs.length - 1; i >= 0; i--) { const j = this.jobs[i]; if ((j.t -= dt) <= 0) { this.jobs.splice(i, 1); j.fn(); } }
    for (const [e, o] of this.sized) {
      if (!all.includes(e)) { e.f.root.scale.setScalar(1); e.f.j.head.scale.setScalar(1); this.sized.delete(e); continue; }
      if ((o.t -= dt) <= 0) o.to = o.headTo = 1; const k = 1 - Math.exp(-dt * 9); o.k += (o.to - o.k) * k; o.head += (o.headTo - o.head) * k;
      const done = o.to === 1 && o.headTo === 1 && Math.abs(o.k - 1) < 0.01 && Math.abs(o.head - 1) < 0.01; if (!e.show) e.f.root.scale.setScalar(done ? 1 : o.k); e.f.j.head.scale.setScalar(done ? 1 : o.head); if (done) this.sized.delete(e);
    }
    for (const [e, o] of this.iced) { o.t -= dt; if (!all.includes(e) || e.ko > 0 || o.t <= 0 || (e === me && !(e.stun > 0))) { this.thaw(e, o); continue; } o.in = Math.min(1, o.in + dt * 7); o.m.scale.set(o.s, o.s * (0.2 + 0.8 * o.in), o.s); o.m.position.set(e.pos.x, e.pos.y, e.pos.z); o.m.rotation.y = e.yaw; }
    for (const o of this.meteors) if (o.on) { o.t += dt; const u = Math.min(1, o.t / o.d); o.m.position.lerpVectors(o.from, o.to, u * u * 0.6 + u * 0.4); o.m.rotation.x += dt * 7; o.m.rotation.y += dt * 4; if (dt > 0) { g.show.emit('flame', o.m.position, { n: 3, s: 2.6 * o.s, box: 0.5 * o.s, v: 2, life: 0.55, grow: 0.15, c: [0xff3a10, HOT, 0xff9a4a] }); g.show.emit('puff', o.m.position, { s: 1.8 * o.s, box: 0.4, life: 0.9, grow: 1.7, a: 0.45, c: 0x4a4040 }); } if (u >= 1) this.land(o); }
    if (this.floor) { const F = this.floor; F.t += dt; for (const o of F.parts) if (o.userData.tick) o.userData.tick(F.t, 0); g.beats.near(F.beat, F.p, me.pos); const n = Math.floor(F.t * 4); if (n !== F.n) { F.n = n; g.show.emit('star', V(F.p.x, F.p.y + 12, F.p.z), { n: 2, s: 0.6, box: 1.4, v: 8, life: 0.9, c: PARTY }); } F.root.scale.setScalar(Math.max(0.01, Math.min(1, F.t * 4, (30 - F.t) * 3))); if (F.t > 30) this.endParty(); }
    if (this.drops.length || this.had) {
      const n = { coins: 0, hearts: 0, stars: 0 }, M = this.M || (this.M = new THREE.Matrix4()), Q = this.Q || (this.Q = new THREE.Quaternion()), P = this.P || (this.P = V()), Z = this.Z || (this.Z = V());
      for (let i = this.drops.length - 1; i >= 0; i--) {
        const o = this.drops[i]; if ((o.in -= dt) > 0) continue; o.t += dt; const gy = g.ground(o.x, o.z) + 1.5;
        if (!o.down) { o.vy -= 42 * dt; o.y += o.vy * dt; if (o.y <= gy) { o.y = gy; if (o.vy < -9) o.vy *= -0.4; else o.down = true; } }
        if (o.t > 24 || (o.t > 0.3 && !(me.ko > 0) && Math.hypot(me.pos.x - o.x, me.pos.z - o.z) < 3 && Math.abs(me.pos.y + 2.5 - o.y) < 4.5)) { if (o.t <= 24) this.take(o); this.drops.splice(i, 1); continue; }
        const m = this.packs[o.what], s = Math.min(1, (24 - o.t) * 1.2); if (n[o.what] < 64) m.setMatrixAt(n[o.what]++, M.compose(P.set(o.x, o.y + (o.down ? 0.25 * Math.sin(o.t * 3 + o.ph) : 0), o.z), Q.setFromAxisAngle(UP, o.t * 2.6 + o.ph), Z.setScalar(s)));
      }
      for (const k in this.packs) { this.packs[k].count = n[k]; this.packs[k].instanceMatrix.needsUpdate = true; } this.had = this.drops.length > 0;
    }
  }
  // left the server or went back to the menu: nothing of it stays behind
  clear() { this.jobs.length = 0; this.drops.length = 0; this.had = true; this.endParty(); for (const o of this.meteors) { o.on = false; o.m.visible = false; } for (const [e, o] of [...this.iced]) this.thaw(e, o); for (const o of this.sized.values()) o.t = 0; if (this.g.me.stun > 0.7) this.g.me.stun = 0; this.g.sky('auto'); }
}
const SAY = {
  coins: (c) => ['+' + c.arg.n.toLocaleString() + ' Battle Coins', 'From ' + c.by], xp: (c) => ['+' + c.arg.n.toLocaleString() + ' XP', 'From ' + c.by], heal: (c) => ['Healed', c.by + ' gave you full health'], awaken: (c) => ['Awakening ready', c.by + ' filled your bar. Press G'],
  launch: (c) => ['Up you go', c.by + ' launched you'], freeze: (c) => ['Frozen', c.by + ' turned you into an ice cube'], strike: (c) => ['Struck by lightning', 'That was ' + c.by], ko: (c) => ['Knocked out', 'That was ' + c.by], bring: (c) => ['Teleported', c.by + ' wanted you over here'], dance: (c) => ['Dance time', c.by + ' picked the dance'],
  giant: (c) => ['You are giant', 'For 45 seconds, from ' + c.by], tiny: (c) => ['You are tiny', 'For 45 seconds, from ' + c.by], bighead: (c) => ['Big head', 'For 45 seconds, from ' + c.by],
};
