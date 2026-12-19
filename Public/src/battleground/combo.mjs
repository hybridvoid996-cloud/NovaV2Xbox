// Wombo Combo: a finisher for two. Your buddy turns up, charges a ball of light and hits you with it, you go up like a comet, out through the
// stars and past a black hole, and come back down on whoever is lying there.
//   COMBO.pose   your own body        play   what everybody in the arena sees (emote-fin.mjs calls it)
//   Combo        your buddy, and the film the two people it's about see instead. While the film is out in space the camera only sees layer 1,
//                so the arena isn't drawn at all. How it all looks is in combo-fx.mjs
import * as THREE from '/vendor/three/three.module.min.js';
import { Back, Sprites, Zig, White, Blocks, K } from './combo-fx.mjs?v=1';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), S = Math.sin, TAU = Math.PI * 2, UP = V(0, 1, 0), c01 = (v) => v < 0 ? 0 : v > 1 ? 1 : v, ez = (v) => { v = c01(v); return v * v * (3 - 2 * v); }, out = (v) => 1 - (1 - c01(v)) ** 3, mix = (a, b, k) => a + (b - a) * k, rnd = (a, b) => a + Math.random() * (b - a);
const arm = (A, x, y, z, b) => { A.x = x; A.y = y; A.z = z; A.b = b; }, fr = (v) => v - Math.floor(v), on = (t, a, b, q = 0.1) => ez((t - a) / q) * (1 - ez((t - b) / q));
// when everything happens, in seconds
export const T = { buddy: 0.5, hit: 1.72, side: 1.86, flash: 3.46, space: 3.62, legs: 4.42, front: 4.86, whip: 5.86, behind: 6.0, hole: 6.5, white: 8.5, far: 9.0, rush: 10.04, face: 10.18, spin: 11.2, volt: 11.6, them: 12.3, gone: 12.5, land: 12.95, film: 13.55, end: 13.8 };
export const COMBO = { id: 'f_combo', near: 4.4, sky: 60 };
const PINK = 0xff5a9a, BLUE = 0x2f7dff;

// ---------- your body ----------
COMBO.pose = (P, t) => {
  t += 0.04; const up = out((t - T.hit) / 0.85), dn = c01((t - T.them) / (T.land - T.them)); P.bob = COMBO.sky * (t < T.them ? up : 1 - dn * dn);
  const stand = on(t, 0, T.hit, 0.14), fly = on(t, T.hit, T.flash), glide = on(t, T.flash, T.front), dive = on(t, T.front, T.whip + 0.06), wide = on(t, T.whip + 0.06, T.white), float = on(t, T.white, T.rush), cool = on(t, T.rush, T.spin + 0.06), turn = on(t, T.spin + 0.06, T.volt), curl = on(t, T.volt, T.them), drop = on(t, T.them, T.land - 0.03, 0.06), low = on(t, T.land - 0.03, 13.35, 0.16), j = S(t * 71) * 0.07;
  const L = P.armL, R = P.armR, put = (k, l, r, ll, lr, tx = 0, hx = 0) => { if (k < 0.001) return; for (const [A, v] of [[L, l], [R, r]]) { A.x += v[0] * k; A.z += v[1] * k; A.b += v[2] * k; } for (const [A, v] of [[P.legL, ll], [P.legR, lr]]) { A.x += v[0] * k; A.b += v[1] * k; A.z += (v[2] || 0) * k; } P.torso.x += tx * k; P.head.x += hx * k; }; L.z = R.z = 0;
  put(stand, [0.12, 0.1, 0.35], [0.18, -0.12, 0.3], [-0.12, 0, 0.05], [0.16, 0, -0.05], -0.05, 0.06); P.head.y += 0.28 * stand;
  put(fly, [0.9, 0.9, 0.2], [0.9, -0.9, 0.2], [0.45, 0.5, 0.1], [0.7, 0.9, -0.1], -0.55, -0.5);
  const o = ez((t - T.legs + 0.25) / 0.4); put(glide, [-0.35 * (1 - o) + 0.3 * o, 0.22 + 0.75 * o, 0.35 - 0.2 * o], [0.5, -0.4 - 0.5 * o, 0.2], [-0.3, 0.35, 0.05], [0.35, 0.5, -0.06], 0.1, 0.02); P.by -= 0.55 * glide; P.head.y += (0.35 - 0.5 * o) * glide; P.torso.z += 0.1 * glide;
  const lift = ez((t - 5.25) / 0.5); put(dive, [0.75, 1.15, 0.12], [0.75, -1.15, 0.12], [0.5, 0.5, 0.08], [0.75, 0.8, -0.08], 0.85 - 0.3 * lift, 0.65 - 1.15 * lift);
  put(wide, [0.1, 0.98, 0.1], [0.1, -0.98, 0.1], [0.1, 0.2, 0.12], [0.35, 0.7, -0.1], 0.08, -0.05);
  put(float, [-0.2, 0.75, 0.5], [0.3, -0.9, 0.2], [-0.5, 0.8, 0.1], [0.25, 0.5, -0.1], -0.2, -0.2); P.bz += 0.25 * float;
  const c = ez((t - 10.75) / 0.35); put(cool, [0.35, 0.3, 0.2], [-2.35 * (0.35 + 0.65 * c), -0.75, 2.2 * c + 0.3], [0.1, 0.1, 0.08], [0.2, 0.2, -0.08], 0.02, -0.16 + 0.34 * c); P.head.z += (0.16 - 0.34 * c) * cool; P.torso.z += 0.1 * cool; P.by += (0.35 - 0.3 * c) * cool;
  put(turn, [0.3, 0.9, 0.15], [0.3, -0.9, 0.15], [0.1, 0.15, 0.1], [0.4, 0.6, -0.1], 0.05, 0); P.by += TAU * ez((t - T.spin) / (T.volt - T.spin + 0.1)) * (t < 12.6 ? 1 : 0);
  put(curl, [-1.15 + j, -0.3, 1.6], [-1.0 - j, 0.35, 1.7], [-1.3 + j, 1.7, 0.1], [-0.9 - j, 1.5, -0.1], 0.6 + j, 0.45); P.bz += j * curl;
  put(drop, [0.9, 0.5, 0.4], [-2.9, -0.1, 0.05], [0.35, 0.3, 0.1], [0.8, 1.2, -0.1], 0.35, -0.5); P.bx += 0.55 * drop;
  put(low, [0.8, 0.55, 0.6], [-1.1, 0.15, 0.2], [-1.15, 1.2, 0.2], [0.75, 0.7, -0.2], 0.6, -0.15); P.bob -= 1.05 * low; if (t > 13.35) { L.z += 0.09; R.z -= 0.09; }
};

// ---------- your buddy's ----------
const BUD = (P, t) => {          // t = since they turned up
  const a = on(t, 0.02, 0.2, 0.08), k = ez((t - 0.18) / 0.12) * (1 - ez((t - 0.72) / 0.14)), o = ez((t - 0.46) / 0.14) * (1 - ez((t - 1.12) / 0.08)), l = ez((t - 0.8) / 0.22) * (1 - ez((t - 1.5) / 0.3)), h = ez((t - 1.1) / 0.1) * (1 - ez((t - 1.55) / 0.25)), w = on(t, 1.9, 3, 0.2);
  arm(P.armR, -1.35 * a + 0.5 * k * (1 - o) - 2.7 * o - 1.75 * h + -Math.PI / 2 * w, 0, 0.5 * a - 0.5 * k - 0.4 * o + 0.15 * h - (1.75 + S(t * 13) * 0.1) * w, 0.1 + 0.9 * o * k + (1.35 + S(t * 11) * 0.45) * w); arm(P.armL, -0.5 * a + 0.75 * k + 0.5 * l, 0, 0.3 * a + 0.5 * k + 0.5 * l, 0.5 * a + 0.7 * k + 0.2);
  P.legR.x = -2.3 * k + 0.45 * l; P.legR.b = 0.1 + 0.15 * k; P.legR.z = -0.05; P.legL.x = 0.12 * k - 0.55 * l; P.legL.b = 0.4 * l; P.torso.x = -0.5 * k + 0.3 * l + 0.2 * h; P.torso.y = -0.7 * a - 0.35 * k * (1 - l) + 0.35 * l * (1 - h) - 0.4 * h; P.torso.z = 0.2 * l; P.head.y = 0.3 * a + 0.25 * k - 0.2 * l; P.head.x = 0.25 * a + 0.2 * k - 0.1 * l; P.head.z = 0.16 * l; P.bob = -0.18 * l; P.by = -1.15 * k * (1 - ez((t - 0.56) / 0.22));
};
const STAND = { speed: 0, rel: 0, lie: 0, grounded: true, vy: 0, attack: null, block: false, dash: false, dashU: 0, stance: false, emote: false, hurt: 0 };
// copper hair and a grin, black jacket over a blue shirt
function buddyBits(f) {
  const hb = f.parts.geos.head.boundingBox, w = hb.max.x - hb.min.x, h = hb.max.y - hb.min.y, d = hb.max.z - hb.min.z, cx = (hb.max.x + hb.min.x) / 2, cz = (hb.max.z + hb.min.z) / 2, hair = [new THREE.MeshLambertMaterial({ color: 0x9a4a17 }), new THREE.MeshLambertMaterial({ color: 0xc46a24 })], box = new THREE.BoxGeometry(1, 1, 1);
  const add = (par, m, x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(box, m); o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.rotation.set(rx, ry, rz); par.add(o); return o; }, H = f.j.head;
  add(H, hair[0], cx, hb.max.y - 0.02 * h, cz - 0.04 * d, w * 1.1, h * 0.26, d * 1.12); add(H, hair[0], cx, hb.min.y + h * 0.62, hb.min.z - 0.02 * d, w * 1.12, h * 0.72, d * 0.2);
  for (let i = 0; i < 6; i++) { const u = i / 5 - 0.5; add(H, hair[i % 2], cx + u * w * 1.02, hb.max.y - h * (0.06 + 0.05 * (i % 3)), hb.max.z + 0.03 * d, w * 0.25, h * (0.28 + 0.09 * (i % 3)), d * 0.16, -0.16, 0, 0.35 - u * 0.25); }
  for (let i = 0; i < 5; i++) { const u = i / 4 - 0.5; add(H, hair[(i + 1) % 2], cx + u * w, hb.max.y + h * 0.13, cz + (i % 2 - 0.5) * d * 0.4, w * 0.3, h * 0.2, d * 0.85, 0.12 * (i % 2 ? 1 : -1), 0.2 * u, 0.3 * u + 0.12); }
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) add(H, hair[i % 2], cx + s * w * 0.55, hb.min.y + h * (0.72 - 0.05 * i), cz + d * (0.34 - 0.3 * i), w * 0.14, h * (0.5 + 0.1 * (i % 2)), d * 0.26, 0, 0, s * 0.12);
  const cv = document.createElement('canvas'); cv.width = 128; cv.height = 64; const g = cv.getContext('2d'); g.strokeStyle = '#15161b'; g.lineWidth = 9; g.lineCap = 'round'; g.beginPath(); g.arc(64, -4, 52, 0.7, Math.PI - 0.7); g.stroke(); const grin = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.56, w * 0.28), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), transparent: true })); grin.position.set(cx, hb.min.y + h * 0.27, hb.max.z + 0.04); H.add(grin);
  const tb = f.parts.geos.torso.boundingBox, tw = tb.max.x - tb.min.x, th = tb.max.y - tb.min.y, blue = new THREE.MeshLambertMaterial({ color: 0x1d7fc4 }), black = new THREE.MeshLambertMaterial({ color: 0x101116 }), M = f.j.torso; add(M, blue, 0, tb.min.y + th * 0.52, tb.max.z + 0.01, tw * 0.34, th * 0.98, 0.06); for (const s of [-1, 1]) add(M, black, s * tw * 0.27, tb.min.y + th * 0.5, tb.max.z + 0.04, tw * 0.24, th, 0.12, 0, 0, s * -0.06);
}

export class Combo {
  // c = what the other finishers get (main.mjs)
  constructor(c) { this.c = c; this.x = null; this.seen = 0; this.set = null; this.buds = []; this.n = 0; this.arena = null; this.space = false; }
  get on() { return this.x !== null; }
  ready() {
    if (this.set) return; const c = this.c, s = this.set = new THREE.Group(); s.visible = false; c.scene.add(s); this.back = new Back(c.low); this.sp = new Sprites(90, 1); this.zig = new Zig(); this.white = new White(); this.blocks = new Blocks(c.low ? 8 : 14); s.add(this.back.m, this.sp.m, this.zig.m, this.white.m, this.blocks.m); s.traverse((o) => o.layers.set(1));
    // the film has its own two lights. They're always here, but only layer 1 sees them
    this.hemi = new THREE.HemisphereLight(0xffffff, 0x8088a8, 1.6); this.key = new THREE.DirectionalLight(0xffffff, 2.2); this.hemi.layers.set(1); this.key.layers.set(1); this.key.target.position.set(0, 0, 0); c.scene.add(this.hemi, this.key, this.key.target);
    this.arena = new Sprites(70, 0); c.scene.add(this.arena.m); this.buds.push(this.buddy()); this.prep();
  }
  // have the graphics card get the film's materials ready while nothing is going on
  prep() { const r = this.c.renderer; if (!r) return; const cam = new THREE.PerspectiveCamera(); cam.layers.set(1); for (const o of [this.set, this.buds[0].f.root, this.c.me && this.c.me.f.root]) if (o) r.compileAsync(o, cam, this.c.scene).catch(() => {}); r.compileAsync(this.arena.m, this.c.camera, this.c.scene).catch(() => {}); }
  buddy() {
    const c = this.c, b = c.makeBody(); c.dress(b, { who: '', gear: {}, col: [0xe9e4dc, 0x15161b, 0x1b1d25] }); b.f.auraTarget = b.f.auraRest = 0; buddyBits(b.f); b.f.root.visible = false; b.busy = null; b.f.root.traverse((o) => o.layers.enable(1)); c.scene.add(b.f.root); return b;
  }
  call(x) { this.ready(); let b = this.buds.find((q) => !q.busy); if (!b && this.buds.length < 2) this.buds.push(b = this.buddy()); if (b) { b.busy = x; b.f.root.visible = true; } return b || null; }
  // called every frame, whether one is playing or not
  step() {
    for (const b of this.buds) if (b.busy && (b.busy.over || b.busy.bud !== b)) { b.busy = null; b.f.root.visible = false; }
    if (this.x && --this.seen < 0) { const x = this.x, m = this.c.me; x.noFilm = true; this.cut(); if (x.a === m && m.emote && m.emote.id === COMBO.id) m.emote.dur = 0.01; }
    if (this.n && --this.n === 0) { this.arena.clear(); this.arena.done(); }
  }

  // ---------- the film ----------
  film(x, t) {
    const c = this.c, me = c.me; if ((x.a !== me && x.d !== me) || x.noFilm || c.room()) return; if (t >= T.film || (x.a === me && (!me.emote || me.emote.id !== COMBO.id))) { x.noFilm = true; this.cut(); return; }
    if (this.x !== x) { this.cut(); this.ready(); this.x = x; x.cutN = (Combo.N = (Combo.N || 0) + 1); c.hud(false); this.mask = c.camera.layers.mask; } this.seen = 3; if (x.a === me) me.guard = Math.max(me.guard, 0.6);
    const calm = c.calm(), f = x.f, W = (o, a, b, k) => V(o.x + f.z * a + f.x * k, o.y + b, o.z - f.x * a + f.z * k), U = this.back.u, asp = c.camera.aspect, s = this.sp, jit = calm ? 0 : 1, R = (i, q = 0) => fr(S(i * 12.9898 + q * 78.233) * 43758.5453), tick = Math.floor(t * 15);
    const shot = (key, from, to, fov, roll = 0) => { const d = from.sub(to), n = d.length() || 1; c.cine({ look: to, yaw: Math.atan2(d.x, d.z), pitch: Math.asin(d.y / n), dist: n, fov, roll, cut: 'combo' + x.cutN + key, k: 60, free: true }); }, J = (k) => V(rnd(-k, k) * jit, rnd(-k, k) * jit, rnd(-k, k) * jit);
    const A = x.a.f.j.torso.getWorldPosition(V()), H = x.a.f.j.head.getWorldPosition(V()); H.y += 0.5; let space = true, who = 1, at = A, white = 0, wc = [1, 1, 1]; s.clear(); s.tick(t * (calm ? 0.6 : 1)); this.zig.m.visible = false; U.t.value = t * (calm ? 0.45 : 1); U.asp.value = this.zig.u.asp.value = this.white.u.asp.value = asp; U.dark.value = 0; U.u.value = 0; U.tilt.value = 0; let lay = null, hemi = [0.95, 0.97, 1, 1.7], key = [1, 1, 1, 2.2], kd = V(0.4, 0.8, 0.9);
    const part = (n, cx, cy, big = 1) => { U.part.value = n; U.c.value.set(cx, cy); U.big.value = big; };

    if (t < T.buddy) {                          // your face, and then straight through it
      space = false; const u = t / T.buddy, r = ez((u - 0.66) / 0.34), k = x.slide ? ez(x.slide.t / x.slide.T) : 1; shot('a', W(H, -2.1 + 1.8 * r, -0.1 - 0.15 * r, mix(3.7 - 0.5 * u, 0.9, r)), W(H, mix(1.15, 0, r), 0.1, 0), 50 - 8 * r, -0.05 - 0.1 * r); if (k < 0.3) c.grade(0, 0, 60, { snap: true });
    } else if (t < T.side) {                    // the red room: your buddy winds up, and here it comes
      const b = x.bud, v = t - T.buddy; who = 0; if (b) {
        const G = b.f.root.position, bh = b.f.j.head.getWorldPosition(V()), n = ez((v - 0.78) / 0.44); at = G; shot(v < 0.74 ? 'b' : 'b2', v < 0.74 ? W(G, 2.2 - v * 0.8, 3.1 - 0.5 * v, 7.6 - v * 0.9) : W(G, 1.5 - 0.8 * n, 4 + 0.35 * n, 7.6 - 4.5 * n).add(J(0.05 * n)), v < 0.74 ? W(G, -0.2, 3, 0) : W(G, -0.35 - 0.75 * n, 4 + 0.5 * n, 0), 46, v < 0.74 ? 0.05 : 0.1 - 0.16 * n);
        part(0, 0.15, 0.05); U.u.value = c01((v - 0.2) / 0.5); hemi = [0.85, 0.78, 1, 1.15]; key = [1, 0.93, 0.92, 1.9]; kd = V(0.8, 1, 0.9);
        const loc = (p) => p.sub(G).applyAxisAngle(UP, -x.yaw), foot = loc(b.f.j.legR.localToWorld(V(0, -2, 0.3))), hand = loc(b.f.hand.R.getWorldPosition(V()));
        if (v > 0.16 && v < 0.62) { const w = 1 - ez((v - 0.4) / 0.22); s.add(K.GLOW, foot.x, foot.y, foot.z - 0.4, 0, 5.5 * w, 5 * w, 0x1438ff, 0.9); for (let i = 0; i < 9; i++) { const a = R(i, tick) * TAU, r = 1 + R(i, tick + 9) * 3.4; s.add(K.SHARD, foot.x + Math.cos(a) * r, foot.y + S(a) * r, foot.z - 0.2, a, 1 + R(i, 3) * 1.6, 0.24 + R(i, 5) * 0.3, BLUE, w, R(i, 7)); } }
        if (v > 0.5 && v < 1.3) { const w = ez((v - 0.5) / 0.3) * 1.9 + ez((v - 0.9) / 0.35) * 2.4; s.add(K.GLOW, hand.x, hand.y, hand.z - 0.3, 0, w * 2.6, w * 2.6, 0x6a2cff, 0.75); s.add(K.ORB, hand.x, hand.y, hand.z + 0.1, 0, w * 1.35, w * 1.35, 0x8a5cff, 1, 1); for (let i = 0; i < 5; i++) { const a = R(i, tick) * TAU; s.add(K.BOLT, hand.x + Math.cos(a) * w * 0.5, hand.y + S(a) * w * 0.5, hand.z + 0.15, a, w * 0.8, w * 0.5, 0xb79cff, 0.9, R(i, tick)); } }
        lay = (i, r) => i < 6 ? [-5 + i * 2 + r[0], -0.1 + r[1] * 0.4, -2.5 - r[2] * 3 + (i % 2) * 3.4, 1 + r[3] * 1.6, 0.8 + r[4], 1.2, r[0], r[1] * 6, r[2]] : null;
      } else part(0, 0, 0);
    } else if (t < T.space) {                   // you, as a comet, going past sideways
      const u = (t - T.side) / (T.flash - T.side); who = 0; part(1, -0.95, 0.05); U.u.value = R(tick, 2) < 0.45 ? 1 : 0.25; shot('c', W(A, 0, 0.4, 11).add(J(0.07)), W(A, 0, 0.4, 0), 50, 0.02 * S(t * 9)); const hx = -5.2 + 0.5 * S(t * 5), hy = 0.35 + 0.15 * S(t * 7);
      for (let i = 0; i < 4; i++) s.add(K.WISP, hx + 6 + i * 1.5, hy + (R(i, 4) - 0.5) * 2.2, -0.4, (R(i, 8) - 0.5) * 0.3, 8, 4.2, 0x07070c, 0.9, R(i, 6)); for (let i = 0; i < 13; i++) s.add(K.SPIKE, hx + 5 + R(i, tick) * 6.5, hy + (R(i, tick + 5) - 0.5) * 2.2, -0.2, Math.PI + (R(i, tick + 3) - 0.5) * 0.1, 5 + R(i, 1) * 6, 0.14 + R(i, 2) * 0.28, i % 3 ? 0x08080d : 0xd0121f, 1, R(i, 9));
      if (tick % 7 < 4) s.add(K.FIRE, hx + 7, hy, -0.1, 0.03, 10, 2.3, 0xff4a1a, 0.75, 0.3); s.add(K.GLOW, hx + 2.6, hy, 0, 0, 11, 5, 0x2a6cff, 0.85);
      for (let i = 0; i < 26; i++) { const q = R(i, tick), side = i % 2 ? 1 : -1, e = R(i, tick + 2), far = i > 21; s.add(K.SHARD, hx + 0.8 + q * 5.6, hy + side * (0.15 + e * (far ? 2.4 : 0.95) * (1.15 - q * 0.55)), 0.1, side * (far ? 0.35 + e * 0.75 : e * 0.34) * (1.15 - q), far ? 3 + e * 2 : 2.3 + e * 2.3, far ? 0.75 : 0.6 + R(i, 3) * 0.6, i % 5 ? 0x3d8bff : 0x1a4dff, 1, R(i, 5)); }
      for (let i = 0; i < 4; i++) s.add(K.SHARD, hx + 3 + R(i, 40) * 9 + fr(t * 1.6 + R(i, 41)) * 5, hy + (i % 2 ? 1 : -1) * (2.2 + R(i, 42) * 1.4), 0.1, (i % 2 ? 1 : -1) * 0.2, 1.8, 0.45, BLUE, 1, R(i, 43)); s.add(K.GLOW, hx + 1.6, hy, 0.2, 0, 6.6, 2.3, 0x9fd4ff, 1); s.add(K.GLOW, hx + 0.3, hy, 0.2, 0, 3.2, 2.6, 0xffffff, 0.9);
      for (let i = 0; i < 6; i++) { const a = Math.PI + (R(i, tick) - 0.5) * 2.6; s.add(K.SPIKE, hx + Math.cos(a) * 0.8, hy + S(a) * 0.9, 0.3, a, 1.3 + R(i, tick + 1) * 1.6, 0.3, i % 2 ? 0xffc04a : 0xfff0b0, 1, R(i, 2)); } s.add(K.GLEAM, hx - 0.1, hy, 0.35, 0, 3.4, 3.4, 0xffa53a, 0.9);
      lay = (i, r) => { const z = -3 + r[2] * 4.5, X = fr(r[0] + t * (0.9 + 0.35 * r[1])) * 26 - 13; return [X, -4.6 - r[1] * 1.2 + (i % 5 === 0 ? 1.2 : 0), z, 1.2 + r[3] * 2.6, 0.9 + r[4] * 1.5, 1.6, r[0] * 2, r[1] * 6, r[2] * 2 + t]; }; hemi = [0.86, 0.78, 0.78, 1.1]; key = [1, 0.84, 0.74, 1]; white = ez((t - T.flash + 0.03) / 0.09);
      if (t > T.flash) { s.add(K.GLEAM, -2.6, 1.2, 2, 0, 11 * ez((t - T.flash) / 0.12), 13, 0x3a4cff, 1); s.add(K.GLEAM, 3.2, -1.2, 2, 0, 8, 9 * ez((t - T.flash - 0.03) / 0.12), 0x3a4cff, 1); }
    } else if (t < T.front) {                   // out among the stars
      const v = t - T.space, l = ez((t - T.legs) / 0.32); part(2, mix(1.12, 0.75, l), mix(-0.05, -0.1, l)); U.dark.value = 0.15; shot('d', W(A, mix(-4.2 + v * 0.5, -1.4, l), mix(0.9, 0.1, l), mix(12.5 - v, 4.6, l)), W(A, mix(0.6, 0.35, l), mix(-0.1, -0.9, l), 0), 48, mix(0.1, -0.04, l)); white = 0.85 * (1 - ez(v / 0.2)); hemi = [0.8, 0.9, 1, 1.5]; key = [0.85, 0.94, 1, 2.6]; kd = V(1.2, 0.6, 0.5);
      s.add(K.RING, 0.15, 0.6, -1.4, 0, 6.6, 7.4, 0xcfe8ff, 0.9, 0.2); if (v < 0.14) { s.add(K.GLEAM, -2.2, 1.5, 2, 0, 9, 11, 0x3a5cff, 1 - v / 0.14); s.add(K.GLEAM, 2.4, -0.8, 2, 0, 7, 8, 0x3a5cff, 1 - v / 0.14); }
      for (let i = 0; i < 5; i++) s.add(K.FIRE, -2.7 + i * 0.35, -4.3 + (i % 2) * 0.5, 1.2 - i * 0.4, 0.5 + 0.12 * S(t * 11 + i * 2), 8.5, 4.6 - i * 0.4, 0xffc55a, 0.95, i * 0.17); s.add(K.GLOW, -0.4, -3, 0.4, 0, 5, 3, 0xffe6a0, 0.8);
      lay = (i, r) => { const z = fr(r[0] + t * 0.42); return [mix(7, -9, z) + r[1] * 2, mix(0, (r[2] - 0.5) * 11, z) - 0.6, mix(-9, 4, z) - 3 * (i % 2), 0.7 + 1.5 * r[3], 0.6 + r[4], 1, r[0] * 5 + t, r[1] * 5 + t * 0.6, r[2] * 5]; };
    } else if (t < T.behind) {                  // head first at you, looking up at the last moment
      const v = t - T.front, w = ez((t - T.whip) / 0.14), k = ez((v - 0.35) / 0.65), a = w * 1.5; part(2, -w * 3.4, mix(0.28, 0.12, k)); U.dark.value = 0.35 + 0.55 * k; const r = mix(10, 7, k) - v * 0.5; shot('e', W(A, S(a) * r, 2.4 - 0.6 * k, Math.cos(a) * r).add(J(0.02)), W(A, -w * 3, 0.7 + 0.85 * k, w), 50, 0.02 - 0.3 * w); white = 0.55 * (1 - ez(v / 0.42)); wc = [0.62, 0.64, 0.74]; hemi = [0.6, 0.68, 0.9, 1.1 - 0.25 * k]; key = [0.8, 0.9, 1, 1.7]; kd = V(0.3, 1.3, -0.5);
      for (let i = 0; i < 5; i++) s.add(K.FIRE, (i - 2) * 0.75, -3.5 + 0.2 * S(t * 9 + i), -1.2, Math.PI / 2 + (i - 2) * -0.16, 4.2, 2.2, 0xffcc4a, 0.95, i * 0.21); s.add(K.GLOW, 0, -3.2, -1.4, 0, 8, 3.4, 0xffe07a, 0.8);
      lay = (i, q) => { const z = fr(q[0] + t * 0.6), g = q[1] * TAU; return i > 8 ? null : [Math.cos(g) * (1.5 + 8 * z), S(g) * (1.5 + 7 * z) - 1, mix(-26, 7, z), 0.8 + q[3], 0.5 + q[4], 0.9, q[0] * 5 + t, q[1] * 5, t]; };
    } else if (t < T.hole) {                    // from behind
      const v = t - T.behind; part(2, 0.04, 0.26 - v * 0.1); U.dark.value = 0.72; shot('f', W(A, 0.2, 2.1 - v * 0.4, -7.4 - v * 1.2).add(J(0.03)), W(A, 0, 0.9, 0), 50, -0.03 + v * 0.08); hemi = [0.7, 0.75, 0.95, 1]; key = [0.9, 0.95, 1, 1.3]; kd = V(-0.4, 1, -0.7); white = 0.3 * (1 - c01(v / 0.1));
      for (let i = 0; i < 4; i++) s.add(K.FIRE, (i - 1.5) * 0.8, -3.6, -0.8, Math.PI / 2 + (i - 1.5) * -0.2, 3.6, 2, 0xffcc4a, 0.95, i * 0.21); const red = ez((v - 0.2) / 0.25); hemi = [mix(0.7, 1, red), mix(0.75, 0.42, red), mix(0.95, 0.5, red), 1.1]; s.add(K.GLEAM, -5.2, 1.2, 2, 0, 3.4, 3.4, 0xffb0d0, red);
    } else if (t < T.far) {                     // the black hole, and a line of pink light all over the place
      const v = t - T.hole, u = v / (T.white - T.hole), m = ez((v - 1.05) / 0.45); who = 0; part(3, mix(-0.08, -1.12, m) + 0.16 * S(v * 2.2) * (1 - m), mix(-0.2, 0.02, c01(v / 1.2)) + 0.04 * S(v * 3), 0.2 + 0.05 * u + 2.6 * ez((v - 1.94) / 0.16)); U.dark.value = 0.2 + 0.35 * S(v * 2.4) ** 2; U.tilt.value = 0.05 * S(v * 1.7) - 0.08 * m; shot('g', W(A, 0, 0, 12), W(A, 0, 0, 0), 46);
      for (let i = 0; i < 5; i++) s.add(K.FIRE, mix(0.1, -3.6, m) + (i - 2) * 0.55, -4.7 + 0.2 * S(t * 11 + i), 0, Math.PI / 2 + (i - 2) * -0.2, 3, 1.7, 0xffd04a, 0.95, i * 0.23);
      lay = (i, r) => { const z = fr(r[0] + t * 0.5), g = r[1] * TAU; return i > 5 ? null : [Math.cos(g) * (1 + 9 * z), -1.5 - Math.abs(S(g)) * 5 * z, mix(-20, 6, z), 0.6 + r[3], 0.5 + r[4] * 0.7, 0.8, r[0] * 5 + t, t, r[2] * 5]; }; hemi = [0.6, 0.55, 0.8, 1]; key = [1, 0.85, 0.7, 1.2];
      const Z = [[0.18, 0.36, [[-0.82, -0.34, 0.05], [0.84, -0.72, 0.08], [1.4, 1.4, 0.14]]], [0.36, 0.56, [[-2.4, 0.62, 0.34], [0.64, 0.86, 0.22], [0.76, -0.42, 0.09]]], [0.56, 1.0, [[-2.5, 0.5, 0.3], [-1.45, 0.2, 0.26], [-1.1, -1.6, 0.34]]], [1.0, 1.22, [[-2.4, -0.42, 0.12], [0.2, -0.86, 0.26], [2.4, -1.0, 0.3]]], [1.22, 2.0, [[-2.5, -0.56, 0.1], [0.22, -0.84, 0.13], [0.95, 0.35, 0.12], [1.7, 1.6, 0.15]]]].find((q) => v >= q[0] && v < q[1]);
      if (Z) { const k = (v - Z[0]) / (Z[1] - Z[0]), g = Z[1] - Z[0]; this.zig.draw(Z[2].map(([a, b, w], i) => [a * (asp / 1.78) + 0.1 * k * (i ? 1 : -1), b + 0.05 * S(v * 8 + i), w * (1 + 0.15 * k)]), 0, Math.min(1.01, (v - Z[0]) / Math.min(0.1, g * 0.4))); }
      white = ez((v - 1.94) / 0.1);
    } else if (t < T.face) {                    // nothing but white, and somebody very small in it
      const v = t - T.far, r = ez((t - T.rush) / 0.1); part(4, mix(-0.25, 0.5, r), -0.22, 2.5 - 0.55 * ez(v / 0.9) + 3 * r); shot('h', W(A, 0, 0, 34 - v * 3), W(A, 10 + v * 0.8 + r * 26, -2.8, 0), 40, 0.1); white = Math.max(1 - ez(v / 0.4), r * 0.85); hemi = [1, 0.35, 0.5, 1.5]; key = [1, 0.3, 0.42, 1.4]; s.add(K.GLOW, 0, 0, -2, 0, 13, 13, 0xff6f9c, 0.35);
    } else if (t < T.them) {                    // right up in your face, then back, round, and the lightning gets into you
      const v = t - T.face, k = ez(v / 0.6), g = ez((t - T.spin + 0.08) / 0.5), q = ez((t - 10.8) / 0.4); at = H; const hd = t < T.spin ? H : A; at = hd;
      if (t < T.spin) shot('i', W(H, mix(0.5, -1.15, k), mix(-0.85, -0.2, k) + 0.5 * q, mix(1.75, 4.1, k) + 0.6 * q), W(H, mix(0.15, 0.75, k) - 0.7 * q, mix(-0.75, -0.35, k) - 0.1 * q, 0), 50, mix(-0.2, 0.12, k) - 0.14 * q); else shot('j', W(A, 0.4 * S(v * 2), 0.9, 8 + 5 * g).add(J(t > T.volt ? 0.08 : 0.02)), W(A, 0, 0.2, 0), 50, 0.05 * S(v * 3));
      part(4, t < T.spin ? mix(1.05, 0.15, q) : 0, t < T.spin ? -0.35 : -0.15, t < T.spin ? 0.75 : 0.72 + 0.1 * S(t * 19)); white = 0.9 * (1 - ez(v / 0.1)); hemi = [0.85, 0.72, 0.85, 1.15]; key = [1, 0.8, 0.86, 1.9]; kd = t < T.spin ? V(-0.7, 0.8, 1) : V(0.3, 1, 1);
      if (t < T.spin) { const e = on(t, 10.42, T.spin, 0.08), hb = x.a.f.parts.geos.head.boundingBox, L = [-0.22, 0.22].map((ex) => { const p = x.a.f.j.head.localToWorld(V(ex, (hb.min.y + hb.max.y) / 2 + 0.08, hb.max.z + 0.04)).sub(H).applyAxisAngle(UP, -x.yaw); p.z += 0.3; return p; }), w = 0.8 + 0.25 * S(t * 23); if (e > 0.01) { const [a, b] = L[0].x < L[1].x ? L : [L[1], L[0]]; s.add(K.GLOW, a.x - 1.1 * e, a.y - 0.05, a.z, 0.06, 3.8 * e, 0.34, PINK, 1); s.add(K.GLOW, (a.x + b.x) / 2, (a.y + b.y) / 2, a.z, 0, 1.6, 0.3, PINK, e); for (const p of [a, b]) s.add(K.GLEAM, p.x, p.y, p.z + 0.1, 0, 1.5 * w * e, 1.7 * w * e, PINK, 1); } }
      else {
        for (let i = 0; i < 6; i++) s.add(K.FIRE, (i - 2.5) * 0.7, -4.2 + 0.2 * S(t * 10 + i), -0.6, Math.PI / 2 + (i - 2.5) * -0.2, 4.4, 2.2, 0xffd04a, 0.95, i * 0.19); s.add(K.GLOW, 0, -4, -0.8, 0, 8, 3.5, 0xffe88a, 0.8);
        const e = ez((t - T.volt + 0.12) / 0.15); if (e > 0) { for (let i = 0; i < 18; i++) { const a = R(i, tick) * TAU, d = i < 10 ? 0.3 + R(i, 3) * 1.4 : 2.6 + R(i, 4) * 2, y = S(a) * d + (i < 10 ? -0.2 : 1.2); s.add(K.BOLT, Math.cos(a) * d * (i < 10 ? 0.8 : 1.3), y, i < 10 ? 1.7 : 0.2, R(i, tick + 4) * TAU, i < 10 ? 3 : 5.6, i < 10 ? 2.4 : 3.2, i % 3 ? 0x3346ff : 0x6a7dff, e, R(i, tick + 2)); } s.add(K.GLOW, 0, 0, -0.5, 0, 8, 8, 0x3a4cff, 0.6 * e); hemi = [0.5, 0.6, 1, 1.7]; key = [0.7, 0.8, 1, 2.4]; }
      }
      lay = null; white = Math.max(white, ez((t - T.them + 0.06) / 0.06) * 0.7);
    } else if (t < T.land) {                    // them. And they can see you coming
      const D = x.d.f.j.head.getWorldPosition(V()), v = t - T.them; D.y += 0.35; at = D; who = 2; part(2, 0.1, -0.15); U.dark.value = 0.1; shot('k', W(D, 0.15, 0.25, -5 + v * 2.4).add(J(0.04)), W(D, 0, -0.15, 0), 48, 0.04); white = Math.max(0.72 * (1 - ez(v / 0.12)), 0.35 + 0.65 * ez((t - T.gone + 0.12) / 0.16)); hemi = [0.95, 0.97, 1, 1.9]; key = [1, 1, 1, 2]; kd = V(0.2, 0.5, -1);
    } else {                                    // back in the arena
      space = false; const v = t - T.land, G = V(x.a.pos.x, x.p.y, x.a.pos.z); shot('l', W(G, -2.4 + v, 3.6, -13.5 - v).add(J(0.35 * (1 - c01(v / 0.35)))), W(G, 0, 3.4, 4), 58, 0.02);
    }
    if (calm) white *= 0.45; if (t >= T.gone && t < T.land) white = 1;
    if (space) {
      const g = this.set; g.position.copy(at); g.rotation.y = x.yaw; this.blocks.m.visible = !!lay; if (lay) this.blocks.lay(lay); s.done(); this.white.set(white, ...wc); this.hemi.color.setRGB(hemi[0], hemi[1], hemi[2]); this.hemi.intensity = hemi[3]; this.key.color.setRGB(key[0], key[1], key[2]); this.key.intensity = key[3]; const L = W(at, kd.x * 10, kd.y * 10, kd.z * 10); this.key.position.copy(L); this.key.target.position.copy(at); this.key.target.updateMatrixWorld(); this.see(x.a, who === 1); this.see(x.d, who === 2);
    }
    this.set.visible = space; this.space = space; c.camera.layers.mask = space ? 2 : this.mask;
    if (t > T.land && x.once('fw', T.land)) c.flash(calm ? 0.3 : 0.9);
    if (!calm) { if (x.once('g1', T.hit - 0.02)) c.grade(17, 1, 60, { snap: true, p: 0, w: x.bud ? x.bud.f.hand.R.getWorldPosition(V()) : H.clone() }); if (x.once('g2', T.side)) c.grade(0, 0, 60, { snap: true }); }
  }
  see(e, yes) { e.f.root.traverse((o) => { if (yes) o.layers.enable(1); else o.layers.disable(1); }); }
  cut() { const x = this.x, c = this.c; if (!x) return; this.x = null; this.set.visible = false; this.space = false; c.camera.layers.mask = this.mask || 1; this.see(x.a, false); this.see(x.d, false); c.grade(0, 0, 60, { snap: true }); c.cine(null); c.hud(true); if (x.a === c.me) c.turn(x.yaw + Math.PI + 0.12); }

  // ---------- the hit, in the arena ----------
  boom(x, t) {
    const v = t - T.land, s = this.arena, q = this.c.camera.quaternion, r = V(1, 0, 0).applyQuaternion(q), u = V(0, 1, 0).applyQuaternion(q); s.clear(); s.tick(t); if (v < 0 || v > 0.8) { s.done(); return; } const p = x.at(0, 2.6, -1.4), put = (a, d) => V(p.x + (r.x * Math.cos(a) + u.x * S(a)) * d, p.y + (r.y * Math.cos(a) + u.y * S(a)) * d, p.z + (r.z * Math.cos(a) + u.z * S(a)) * d);
    const g = out(v / 0.2), f = 1 - ez((v - 0.22) / 0.26); if (f > 0) { s.add(K.GLOW, p.x, p.y, p.z, 0, 34 * g, 30 * g, 0xff3355, 0.8 * f); for (let i = 0; i < 28; i++) { const a = i / 28 * TAU + 0.4 * S(i * 7.3), l = (11 + 17 * fr(S(i * 4.7) * 43.7)) * (0.25 + 0.75 * g), d = put(a, l * 0.5 + v * 6); s.add(K.TENDRIL, d.x, d.y, d.z, a, l, 8 + 4 * S(i * 3), 0xff2646, f, fr(i * 0.377)); } s.add(K.GLEAM, p.x, p.y, p.z, 0, 24 * (1 - v * 2), 30 * (1 - v * 2), 0xff5a7a, f); }
    const e = ez((v - 0.06) / 0.12) * (1 - ez((v - 0.5) / 0.28)); if (e > 0) for (let i = 0; i < 26; i++) { const a = i / 26 * TAU + v * 3 + (i % 3) * 0.3, R = 2.2 + (i % 4) * 0.55 + v * 2.2, d = put(a, R); s.add(K.LEAF, d.x, d.y + 0.4, d.z, a + Math.PI / 2 + 0.5 * S(i * 5), 2.3 * e, 1.5 * e, i % 3 ? 0xff2342 : 0xff6a80, e, fr(i * 0.31)); }
    s.done(); this.n = 3;
  }
}

// ---------- what everybody sees ----------
const DUST = [0xffffff, 0x9fd4ff, 0x4a8bff], RED = [0xff2342, 0xff7a90, 0xffffff];
export function play(x, c, t) {
  const M = c.combo, A = x.a, me = A === c.me; if (!x.go) { x.go = true; M.ready(); } if (A.remote && A.emoteId === COMBO.id) A.emT = t;
  if (me && c.room() && !x.skip && t > 2.75) { x.skip = true; const d = T.volt + 0.2 - t; x.t += d; t += d; if (A.emote) A.emote.t += d; }          // trying it on in the shop: straight to the landing
  const hi = V(A.pos.x, x.p.y + COMBO.sky, A.pos.z);
  // your buddy
  if (x.once('b', 0.3)) { x.bud = M.call(x); const p = x.at(0.5, 0.5, -COMBO.near - 3.6); if (x.bud) c.show.emit('puff', p.setY(p.y + 2), { n: 10, s: 2.6, box: 1.2, v: 4, life: 0.5, grow: 1.6, a: 0.7, c: 0xffffff }); c.say('rise', 0.7, 1.3, x.p); }
  const b = x.bud; if (b) { const p = x.at(0.5, 0, -COMBO.near - 3.6); p.y = c.ground(p.x, p.z); const v = t - T.buddy, r = b.f.root; r.position.copy(p); r.rotation.y = x.yaw; r.scale.setScalar(Math.max(0.01, ez((t - 0.28) / 0.12) * (1 - ez((t - 3.4) / 0.15)))); b.f.update(Math.min(0.05, t - (x.bt || t)), { ...STAND, override: (P) => BUD(P, Math.max(0, v)) }); x.bt = t; if (t > 3.55) { b.busy = null; r.visible = false; x.bud = null; c.show.emit('star', p.setY(p.y + 3), { n: 8, s: 0.8, v: 7, life: 0.4, c: DUST }); } }
  if (b && t > 1 && t < T.hit && x.every('o', 0.03)) { const h = b.f.hand.R.getWorldPosition(V()); c.show.emit('dot', h, { s: 1 + (t - 1) * 2.4, box: 0.1, life: 0.14, grow: 1.3, c: [0xffffff, 0x8a5cff, 0xb79cff] }); }
  if (x.once('k1', 0.72)) { c.say('swingBig', 0.9, 1.1, x.p); c.say('dash', 0.5, 1.5, x.p); } if (x.once('k2', 1.02)) c.say('charge', 0.9, 1.1, x.p); if (x.once('k3', 1.42)) c.say('charge', 1, 1.7, x.p);
  if (x.once('h', T.hit)) { const p = V(A.pos.x, x.p.y + 2.6, A.pos.z); c.fx.big.impact(p, 15, 0.4, 0xcfe0ff); c.fx.big.dust(V(A.pos.x, x.p.y, A.pos.z), 16, 2.6, 18, 4); c.mfx.shock(V(A.pos.x, x.p.y, A.pos.z), 18, 0.5, 0x7fb4ff); c.mfx.spin.wave(p, UP, 1, 13, 0.45, 0x9a7bff, { thick: 0.16 }); c.fx.cracks(V(A.pos.x, x.p.y, A.pos.z), 1.1); c.awk.streak(p, UP, 60, 1.6, 0.4, 0x9fd4ff); c.say('slam', 1, 1.25, x.p); c.say('crack', 0.9, 1, x.p); c.shake(0.6, x.p); }
  if (t > T.hit && t < 2.9 && x.every('tr', 0.02)) { const p = A.f.j.torso.getWorldPosition(V()); c.show.emit('puff', p, { s: 2.6, box: 0.4, life: 0.7, grow: 1.7, a: 0.6, c: 0xffffff }); c.show.emit('star', p, { n: 2, s: 1.3, box: 1, v: 5, life: 0.6, c: DUST }); }
  // what the others see overhead while the two of them are out in the stars
  if (t > T.space && t < T.them) {
    if (x.every('sk', 0.75)) { const p = V(hi.x + rnd(-14, 14), hi.y + rnd(-6, 8), hi.z + rnd(-14, 14)); c.mfx.spin.wave(p, UP, 1, 16, 0.6, [0x7fd4ff, PINK, 0xb79cff][x.n.sk % 3], { thick: 0.12 }); c.show.emit('star', p, { n: 10, s: 2, v: 20, drag: 2, life: 0.8, c: DUST }); }
    if (x.every('pk', 0.4)) { const p = V(hi.x + rnd(-18, 18), hi.y + rnd(-8, 8), hi.z + rnd(-18, 18)); c.awk.streak(p, V(rnd(-1, 1), rnd(-0.4, 0.4), rnd(-1, 1)), 26, 1, 0.3, x.n.pk % 2 ? PINK : 0x9fd4ff); }
    if (x.once('bh', T.hole - 0.2) && c.shades) c.shades.fx.hole(V(hi.x, hi.y + 6, hi.z), 15, 2.4); if (t > 9 && x.every('rr', 0.4)) c.mfx.spin.wave(x.up(0.3), UP, 8 - (t - 9) * 1.6, 1, 0.45, 0xff2342, { thick: 0.12 });
  }
  if (t > T.them && t < T.land && x.every('dn', 0.016)) { const p = A.f.j.torso.getWorldPosition(V()); c.show.emit('flame', p, { n: 2, s: 2.6, box: 0.5, life: 0.4, grow: 0.3, c: RED }); c.awk.streak(p, UP, 9, 0.7, 0.16, 0xff4a66); }
  // sounds that go with the film
  const say = (k, at, n, v, r) => { if (x.once(k, at)) c.say(n, v, r, x.p); }; say('s0', 0.36, 'swing', 0.8, 1.2); say('s1', 1.9, 'rumble', 0.9, 1.3); if (t > T.side && t < T.flash && x.every('cs', 0.38)) c.say('dash', 0.7, 0.8 + 0.1 * (x.n.cs % 3), x.p); say('s2', T.flash, 'heavy', 1, 1.3); say('s3', T.flash + 0.05, 'rise', 1, 0.6); say('s4', T.legs, 'dash', 0.8, 0.7); say('s5', T.front + 0.05, 'surge', 0.6, 1.2); say('s6', 5.5, 'charge', 0.7, 0.8); say('s7', T.whip, 'swingBig', 1, 0.8); say('s8', T.hole, 'rumble', 1, 0.6); for (const [i, v] of [0.18, 0.36, 0.56, 1, 1.22].entries()) say('z' + i, T.hole + v, 'swingBig', 0.9, 1.5 + 0.12 * i); say('s9', 8.3, 'charge', 1, 0.6); say('t0', T.white, 'slam', 1, 0.7); say('t1', T.far, 'rumble', 0.8, 1); say('t2', T.rush, 'dash', 1, 1.1); say('t3', 10.46, 'drop', 0.8, 1.6); say('t4', 10.8, 'charge', 0.8, 1); say('t5', T.spin, 'swingBig', 0.9, 1); if (t > T.volt - 0.1 && t < T.them && x.every('vz', 0.13)) c.say('crack', 0.55, 1.5 + 0.2 * (x.n.vz % 3), x.p); say('t6', T.them, 'drop', 0.9, 0.6); say('t7', 12.6, 'rise', 1, 1.2);
  if (x.once('m1', T.side)) x.beat = c.beats.start('combo'); if (x.once('m2', T.white)) { c.beats.stop(x.beat); x.beat = null; } if (x.once('m3', T.face)) x.beat = c.beats.start('combo'); if (x.once('m4', T.them)) { c.beats.stop(x.beat); x.beat = null; }
  // down they come
  x.stand = t > 11.9 ? (P, f) => { P.head.x = -0.35; P.torso.x = -0.12; arm(P.armL, -0.3, 0, 0.6, 0.7); arm(P.armR, -0.3, 0, -0.6, 0.7); P.legL.x = -0.2; P.legR.x = 0.2; } : false; x.lie = 1 - ez((t - 11.9) / 0.25);
  if (x.once('L', T.land)) { x.hide = true; const p = x.up(2.4); c.fx.big.impact(p, 22, 0.5, 0xff5a70); c.fx.big.dust(x.p, 22, 3, 24, 5); c.fx.cracks(x.p, 2); c.fx.debris(x.p, 22, 1.2); c.mfx.spin.wave(x.up(0.4), UP, 1, 30, 0.6, 0xff6a80, { thick: 0.1 }); c.awk.column(x.p, 2.6, 60, 0.4, 0xff3a58); c.show.emit('star', p, { n: 26, s: 1.2, v: 24, up: 6, drag: 1.8, life: 0.9, c: RED }); c.say('slam', 1, 0.7, x.p); c.say('ko', 1, 0.9, x.p); c.say('crack', 1, 0.8, x.p); c.shake(0.95, x.p); }
  if (t > T.land - 0.05) M.boom(x, t); M.film(x, t);
}
