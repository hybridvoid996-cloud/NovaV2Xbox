// Boxed Up: toss a little stone cube and it grows. Hit it and it wakes up, red and full of eyes, and swallows whoever is lying there.
// What's left of them is one small block, and it comes down in your hand.
//   BOXED.pose   your body, as key poses with the time each one is reached
//   play         what happens, in the arena, for everybody (emote-fin.mjs calls it)
//   Boxed        the blocks and the rest of it, and the film: the two people it's about see it through a camera of its own
// What it's all made of is in boxed-fx.mjs
import * as THREE from '/vendor/three/three.module.min.js';
import { Dice, Arms, Jaw, Over, Snap, clock } from './boxed-fx.mjs?v=2';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), S = Math.sin, PI = Math.PI, UP = V(0, 1, 0), c01 = (v) => v < 0 ? 0 : v > 1 ? 1 : v, ez = (v) => { v = c01(v); return v * v * (3 - 2 * v); }, out = (v) => 1 - (1 - c01(v)) ** 3, mix = (a, b, k) => a + (b - a) * k, on = (t, a, b, q = 0.1) => ez((t - a) / q) * (1 - ez((t - b) / q)), arm = (A, x, y, z, b) => { A.x = x; A.y = y; A.z = z; A.b = b; };
const back = (u) => { u = c01(u) - 1; return 1 + 2.7 * u * u * u + 1.7 * u * u; }, fr = (v) => v - Math.floor(v), R = (i, q = 0) => fr(S(i * 12.9898 + q * 78.233) * 43758.5453);
// when everything happens, in seconds
export const T = { take: 0.95, toss: 1.9, land: 3.45, panel: 4.0, near: 4.5, hit: 4.62, beast: 4.76, grab: 5.6, shut: 5.96, out: 6.22, dice: 6.64, face: 7.56, dark: 8.72, up: 8.95, grab2: 11.15, pocket: 12.15, film: 12.95, end: 13.2 };
export const BOXED = { id: 'f_boxed', near: 12.5, close: 6.6 };

// ---------- your body ----------
// [when, how it gets there, body [height, lean, turn, roll], chest, head, left arm, right arm, left leg, right leg], the same as in combo.mjs
const KEYS = [
  [0, 'c', [0, 0, 0, 0], [0, 0.05, 0], [0.05, 0, 0], [0.08, 0.16, 0.25], [0.05, -0.16, 0.25], [-0.1, 0.08, 0], [0.14, -0.08, 0.05]],
  [0.7, 's', [-0.04, 0, 0.1, 0.02], [0.04, -0.1, 0], [0.1, 0.1, 0.03], [0.12, 0.2, 0.3], [0.1, -0.2, 0.35], [-0.2, 0.09, 0.05], [0.2, -0.09, 0.1]],
  [1.0, 's', [-0.05, 0, 0.05, -0.02], [0.06, 0.16, -0.03], [0.2, -0.25, 0], [0.1, 0.22, 0.3], [0.4, -0.12, 0.75], [-0.2, 0.09, 0.05], [0.2, -0.09, 0.1]],
  [1.28, 's', [-0.03, 0, 0, 0], [0.03, 0.05, 0], [0.22, -0.4, 0], [0.1, 0.24, 0.3], [-0.5, -0.38, 0.55], [-0.2, 0.09, 0.05], [0.2, -0.09, 0.1]],
  [1.42, 's', [-0.04, 0, 0, 0.02], [0.03, 0.02, 0], [0.22, -0.42, 0], [0.1, 0.25, 0.35], [-0.58, -0.42, 0.6], [-0.2, 0.09, 0.05], [0.2, -0.09, 0.1]],
  [1.64, 'o', [0, -0.06, 0.12, 0.03], [-0.16, 0.5, 0], [0, -0.25, 0.06], [0.35, 0.4, 0.4], [-2.35, -0.25, 1.45], [-0.45, 0.08, 0.35], [0.25, -0.08, 0.1]],
  [1.78, 's', [0.02, -0.08, 0.16, 0.04], [-0.2, 0.6, 0], [-0.02, -0.3, 0.06], [0.4, 0.45, 0.4], [-2.5, -0.28, 1.5], [-0.55, 0.08, 0.5], [0.25, -0.08, 0.1]],
  [1.94, 'i', [-0.16, 0.06, -0.1, 0], [0.38, -0.35, 0], [0.2, 0.2, 0], [0.5, 0.5, 0.4], [-0.75, 0.1, 0.1], [-0.4, 0.1, 0.3], [0.4, -0.1, 0.25]],
  [2.2, 's', [-0.1, 0, -0.05, 0], [0.16, -0.15, 0], [0.3, 0.1, 0], [0.25, 0.34, 0.35], [-0.1, -0.25, 0.3], [-0.3, 0.12, 0.2], [0.3, -0.12, 0.15]],
  [2.9, 's', [-0.06, 0, 0.03, 0.02], [0.1, 0.05, 0.02], [0.3, -0.05, 0.04], [0.2, 0.3, 0.4], [0.12, -0.3, 0.4], [-0.24, 0.12, 0.12], [0.24, -0.12, 0.12]],
  [3.5, 's', [-0.08, 0, -0.02, -0.02], [0.14, -0.04, -0.02], [0.28, 0.06, -0.04], [0.16, 0.34, 0.42], [0.16, -0.34, 0.42], [-0.24, 0.13, 0.14], [0.24, -0.13, 0.14]],
  [4.02, 's', [-0.03, 0, 0.03, 0.01], [0.06, 0.04, 0.02], [0.2, 0, 0.02], [0.2, 0.36, 0.4], [0.1, -0.38, 0.5], [-0.24, 0.13, 0.12], [0.24, -0.13, 0.12]],
  [4.34, 'o', [0.04, -0.1, 0.3, 0.03], [-0.2, 0.5, 0], [0.12, -0.6, 0.06], [-0.35, 0.45, 0.5], [-2.2, -0.75, 1.0], [-0.4, 0.14, 0.3], [0.34, -0.12, 0.1]],
  [4.52, 's', [0.07, -0.13, 0.36, 0.04], [-0.27, 0.6, 0], [0.1, -0.7, 0.08], [-0.4, 0.5, 0.5], [-2.45, -0.8, 0.95], [-0.5, 0.14, 0.4], [0.36, -0.12, 0.1]],
  [4.62, 'i', [-0.45, 0.14, -0.1, 0], [0.6, -0.4, 0], [-0.15, 0.2, 0], [0.7, 0.5, 0.4], [-1.05, 0.1, 0.05], [-0.75, 0.14, 0.75], [0.55, -0.12, 0.5]],
  [5.2, 's', [-0.4, 0.12, -0.08, 0], [0.5, -0.35, 0], [-0.3, 0.2, 0], [0.6, 0.5, 0.5], [-1.0, 0.05, 0.1], [-0.7, 0.14, 0.7], [0.5, -0.12, 0.45]],
  [6.2, 's', [-0.05, 0, 0.1, 0], [0.05, 0.1, 0], [0, -0.05, 0], [0.1, 0.25, 0.3], [0.1, -0.25, 0.3], [-0.2, 0.1, 0.1], [0.22, -0.1, 0.12]],
  [7.54, 's', [-0.05, 0, 0.1, 0], [0.05, 0.1, 0], [0, -0.05, 0], [0.1, 0.25, 0.3], [0.1, -0.25, 0.3], [-0.2, 0.1, 0.1], [0.22, -0.1, 0.12]],
  [7.56, 'c', [0, 0, 0.3, 0.02], [0.05, 0.18, 0], [0.14, -0.1, 0.1], [-1.5, -0.35, 1.75], [0.1, -0.3, 0.4], [-0.16, 0.1, 0.1], [0.2, -0.1, 0.1]],
  [8.7, 's', [0, 0, 0.26, 0], [0.08, 0.14, 0], [0.2, -0.04, 0.06], [-1.54, -0.37, 1.78], [0.12, -0.28, 0.4], [-0.16, 0.1, 0.1], [0.2, -0.1, 0.1]],
  [8.72, 'c', [0, 0, 0.1, 0], [0.04, 0.05, 0], [0.05, 0, 0.04], [-1.3, -0.25, 1.7], [0.15, -0.2, 0.3], [-0.25, 0.12, 0.1], [0.25, -0.12, 0.1]],
  [9.3, 's', [0, -0.04, 0.05, 0], [-0.08, 0, 0], [-0.4, 0, 0], [-0.5, 0.2, 1.1], [0.15, -0.25, 0.35], [-0.25, 0.12, 0.1], [0.25, -0.12, 0.1]],
  [9.9, 's', [0, -0.02, 0.15, 0.02], [-0.06, 0.15, 0], [-0.45, 0.1, 0.05], [0.1, 0.35, 0.9], [0.3, -0.5, 1.2], [-0.2, 0.12, 0.05], [0.28, -0.12, 0.15]],
  [10.6, 's', [-0.02, -0.02, 0.35, -0.02], [-0.04, 0.2, 0], [-0.42, 0.2, 0], [0.1, 0.4, 0.6], [0.3, -0.5, 1.25], [-0.2, 0.12, 0.05], [0.28, -0.12, 0.15]],
  [10.98, 's', [0.02, -0.02, 0.5, 0.04], [-0.06, 0.2, 0], [-0.35, 0.5, 0], [-0.3, 1.45, 0.1], [0.3, -0.4, 0.9], [-0.25, 0.14, 0.1], [0.35, -0.14, 0.2]],
  [11.15, 's', [0.03, -0.02, 0.52, 0.05], [-0.06, 0.2, 0], [-0.2, 0.6, 0], [-0.35, 1.55, 0.05], [0.3, -0.4, 0.8], [-0.25, 0.14, 0.1], [0.35, -0.14, 0.2]],
  [11.25, 'o', [-0.14, 0.02, 0.5, 0.02], [0.04, 0.25, 0.05], [0.05, 0.7, 0], [-0.25, 1.2, 0.2], [0.3, -0.4, 0.7], [-0.4, 0.14, 0.35], [0.4, -0.14, 0.35]],
  [11.6, 's', [0, 0, 0.35, 0], [0.04, 0.1, 0], [0.2, 0.45, 0.05], [-1.0, 0.45, 0.7], [0.2, -0.3, 0.5], [-0.25, 0.12, 0.1], [0.3, -0.12, 0.1]],
  [11.95, 's', [0, 0, 0.28, 0], [0.04, 0.06, 0], [0.26, 0.4, 0.08], [-1.02, 0.42, 0.85], [0.15, -0.26, 0.4], [-0.22, 0.12, 0.1], [0.26, -0.12, 0.1]],
  [12.25, 's', [-0.04, 0, 0.12, 0], [0.05, -0.14, 0], [0.16, 0.25, 0], [0.42, 0.14, 0.8], [0.1, -0.22, 0.3], [-0.16, 0.1, 0.05], [0.2, -0.1, 0.05]],
  [12.55, 's', [0, 0, 0.05, 0], [0, 0, 0], [0, -0.45, 0.04], [0.3, 0.14, 0.6], [0.08, -0.18, 0.25], [-0.1, 0.09, 0], [0.12, -0.09, 0]],
  [13.1, 's', [0, 0, 0, 0], [0, 0, 0], [0, 0, 0], [0.05, 0.1, 0.12], [0.04, -0.1, 0.12], [0, 0.05, 0], [0, -0.05, 0]],
  [13.4, 's', [0, 0, 0, 0], [0, 0, 0], [0, 0, 0], [0.04, 0.1, 0.12], [0.04, -0.1, 0.12], [0, 0.04, 0], [0, -0.04, 0]]];
const CUTS = [T.face, T.dark], EASE = { s: ez, o: back, i: (u) => c01(u) ** 2.4, c: (u) => u >= 1 ? 1 : 0 };
BOXED.pose = (P, t) => {
  t = Math.max(0, t); let i = 1; while (i < KEYS.length - 1 && KEYS[i][0] < t) i++; const A = KEYS[i - 1], B = KEYS[i], u = EASE[B[1]]((t - A[0]) / (B[0] - A[0])), g = (k, n) => A[k][n] + (B[k][n] - A[k][n]) * u, br = S(t * 2.1) * 0.02, q = on(t, T.hit, 5.3, 0.06) * 0.03 * S(t * 61);
  P.bob = g(2, 0) + br * 0.5; P.bx = g(2, 1); P.by = g(2, 2); P.bz = g(2, 3); P.torso.x = g(3, 0) + br + q; P.torso.y = g(3, 1); P.torso.z = g(3, 2); P.head.x = g(4, 0) - br; P.head.y = g(4, 1); P.head.z = g(4, 2); for (const [a, k] of [[P.armL, 5], [P.armR, 6], [P.legL, 7], [P.legR, 8]]) arm(a, g(k, 0) + br + q, 0, g(k, 1), Math.max(0, g(k, 2)));
};
// and theirs: pulled up off the floor, then bent over with a hand on their head
const THEM = (P, t) => {
  const g = ez((t - 4.9) / 0.2), h = ez((t - T.shut) / 0.1), j = h * 0.035, k = ez((t - T.dice + 0.08) / 0.1) * (1 - 0.6 * ez((t - T.dice - 0.25) / 0.5)), z = S(t * 2.6);
  P.bob = mix(0.5 * g, -0.12 - 0.1 * k, h); P.torso.x = mix(-0.35 * g, 0.34 + 0.06 * z - 0.6 * k, h) + j * S(t * 57); P.torso.y = mix(0.1, -0.16, h); P.torso.z = h * (0.1 + j * S(t * 43)); P.head.x = mix(-0.4 * g, 0.36 - 0.8 * k, h) + j * S(t * 71); P.head.y = h * -0.15; P.head.z = h * 0.22;
  arm(P.armL, mix(-2.5 * g, -2.75, h) + j * S(t * 49), 0, mix(0.7 * g, 0.2, h), mix(0.4, 1.95, h)); arm(P.armR, mix(-0.5 * g, 0.2 + 0.4 * k, h), 0, mix(-1.2 * g, -0.3 - 0.4 * k, h), 0.5); P.legL.x = mix(-0.4 * g, -0.22, h); P.legR.x = mix(0.35 * g, 0.2, h); P.legL.z = 0.16; P.legR.z = -0.16; P.legL.b = 0.25 * h; P.legR.b = 0.2 * h;
};
// the cube on its way to being big: [when it touches the floor, how big it is, how far out, how far to the side]
const HOPS = [[2.08, 0.8, 2.3, 0.8], [2.5, 1.05, 2.4, 0.5], [2.95, 1.45, 2.4, 0.25], [T.land, 1.95, 2.4, 0.05]];
// what comes out of them: [to the side, up, towards you, how big]
const BURST = [[3.3, 1.5, 1.0, 1.3], [3.7, -0.7, 1.5, 1.2], [-2.3, -0.1, 2.5, 1.85], [-3.4, 2.9, 1.2, 1.8], [-1.9, 1.5, -0.6, 0.95], [1.9, 3.3, -0.8, 1.0], [1.5, -1.5, -1.3, 0.9]];
const REDS = [0x3a0208, 0x7a0612, 0xb01020];

export class Boxed {
  // c = what the other finishers get (main.mjs)
  constructor(c) { this.c = c; this.x = null; this.seen = 0; this.sets = []; this.look = null; this.over = null; }
  get on() { return this.x !== null; }
  make() { const c = this.c, s = { x: null, seen: 0, m: new THREE.Group(), dice: new Dice(16, c.low), arms: new Arms(BURST.length, c.low), jaw: new Jaw(c.low) }; s.m.add(s.dice.m, s.arms.m, s.jaw.m); s.m.visible = false; c.scene.add(s.m); this.sets.push(s); return s; }
  // everything made and known to the graphics card before the first one
  ready() {
    if (this.over) return; const c = this.c; c.combo.ready(); this.over = new Over(); this.snap = new Snap(c.low); this.over.u.pic.value = this.snap.rt.texture; c.scene.add(this.over.m, this.snap.m); const s = this.make(), r = c.renderer; if (!r) return;
    s.m.visible = s.dice.m.visible = s.arms.m.visible = s.jaw.m.visible = true; r.compileAsync(s.m, c.camera, c.scene).catch(() => {}); s.m.visible = false; s.jaw.m.visible = false; r.compileAsync(this.over.m, c.camera, c.scene).catch(() => {}); this.warm(c.me);
  }
  // built for the panel's own picture: drawing into a texture needs other shaders than drawing on the screen
  warm(e) { const r = this.c.renderer; if (!r) return; const was = r.getRenderTarget(); r.setRenderTarget(this.snap.rt); for (const o of [this.snap.m, e && e.f.root]) if (o) r.compileAsync(o, this.snap.cam, this.c.scene).catch(() => {}); r.setRenderTarget(was); }
  // every one that's playing has blocks of its own
  set(x) { let s = this.sets.find((q) => q.x === x) || this.sets.find((q) => !q.x); if (!s) s = this.make(); s.x = x; s.seen = 3; s.m.visible = true; return s; }
  step() {
    for (const s of this.sets) if (s.x && (s.x.over || --s.seen < 0)) { s.x = null; s.m.visible = false; s.jaw.m.visible = false; }
    if (this.x && (this.x.over || --this.seen < 0)) { const x = this.x, m = this.c.me; x.noFilm = true; this.cut(); if (x.a === m && m.emote && m.emote.id === BOXED.id) m.emote.dur = 0.01; }
  }
  lens(r) { if (this.x && this.look) this.c.combo.eye.draw(r, this.look, this.time); }
  cut() { const x = this.x, c = this.c; if (!x) return; this.x = null; this.look = null; this.over.set(0, 0, 0, 1); c.cine(null); c.hud(true); if (x.a === c.me) c.turn(x.yaw + PI + 0.12); }

  // ---------- the film ----------
  film(x, t, W, G) {
    const c = this.c, me = c.me; if ((x.a !== me && x.d !== me) || x.noFilm || c.room()) return; if (t >= T.film || (x.a === me && (!me.emote || me.emote.id !== BOXED.id))) { x.noFilm = true; this.cut(); return; }
    if (this.x !== x) { this.cut(); this.x = x; x.cutN = 'boxed' + (Boxed.N = (Boxed.N || 0) + 1); c.hud(false); } this.seen = 3; this.time = t; if (x.a === me) me.guard = Math.max(me.guard, 0.6);
    const jit = c.calm() ? 0.15 : 1, near = BOXED.near, D = x.p, H = x.a.f.j.head.getWorldPosition(V()), U = (o, a, b, k) => V(o.x + x.f.z * a + x.f.x * k, o.y + b, o.z - x.f.x * a + x.f.z * k); H.y += 0.45;
    const J = (h, q = 0) => V((S(t * 1.9) + 0.6 * S(t * 3.7 + 1)) * h + (S(t * 47) + S(t * 71 + 2)) * 0.5 * q, (S(t * 2.3 + 2) + 0.6 * S(t * 4.1)) * h + (S(t * 53 + 1) + S(t * 79)) * 0.5 * q, S(t * 1.3 + 4) * h).multiplyScalar(jit);
    const shot = (key, from, to, fov, roll = 0) => { const d = from.sub(to), n = d.length() || 1; c.cine({ look: to, yaw: Math.atan2(d.x, d.z), pitch: Math.asin(d.y / n), dist: n, fov, roll, cut: x.cutN + key, k: 60, free: true }); };
    const L = this.look = { glow: 0.3, th: 0.8, vig: 0.4, ca: 0.2 }; let pan = 0, lid = 0;
    if (t > 3.3 && !x.pic) { x.pic = true; if (c.renderer) this.snap.take(c.renderer, c.scene, x.a, (a, b, k) => U(G, a, b, k), c.combo); }
    if (t < T.near) {                           // from down on the floor, waiting to see what that thing does
      const u = ez(t / T.near), th = Math.exp(-Math.max(0, t - T.land) * 9) * (t > T.land ? 1 : 0); shot('a', W(mix(2.2, 1.5, u), 0.72, mix(9.6, 8.4, u)).add(J(0.035, 0.12 * th)), W(mix(0.95, 0.5, u), mix(3.5, 3.0, u), 0).add(J(0.02, 0.08 * th)), mix(62, 60, u), mix(0.03, -0.07, ez(t / 3.4)) + 0.05 * ez((t - 3.5) / 1)); pan = out((t - T.panel) / 0.3); L.vig = 0.3;
    } else if (t < T.beast) {                   // the hand comes down
      const v = t - T.near, h = ez((t - T.hit) / 0.05); shot('b', W(mix(1.0, 0.8, v * 4), 3.1 + 0.4 * h, 6.8 - v * 3).add(J(0.03, 0.22 * h)), W(0.3, 3.5 - 1.3 * h, 0.6), 54, -0.05 - 0.07 * h); pan = 1; L.rad = (0.08 + 0.4 * h * (1 - ez((t - T.hit) / 0.16))) * jit; L.dim = 0.5 * h; L.dx = 0.2 * ez((t - T.beast + 0.07) / 0.07) * jit;
    } else if (t < T.grab) {                    // over their shoulder, and it's a lot bigger than it was
      const v = t - T.beast, k = out(v / 0.3); shot('c', U(D, 2.75, 1.5, 1.7 - v * 0.7).add(J(0.05, 0.07)), U(D, mix(-6, 1.5, k), mix(2, 4.9, k), -near + 5), 62, mix(0.22, 0.09, k) + v * 0.04); pan = 1; L.dx = 0.22 * (1 - ez(v / 0.16)) * jit; L.rad = 0.06 * jit; L.vig = 0.5; L.dim = 0.6;
    } else if (t < T.out + 0.1) {               // open wide
      const v = t - T.grab, k = ez((t - T.shut + 0.2) / 0.24), g = Math.exp(-Math.max(0, t - T.shut) * 11) * (t > T.shut ? 1 : 0); shot('d', U(D, -1.5 + 0.8 * v, 2.2, -8.2 + 1.0 * k + 0.8 * g).add(J(0.04, 0.04 + 0.3 * g)), U(D, 0, 3.25, 0).add(J(0.03, 0.1 * g)), 56, -0.08 + 0.12 * v); L.rad = (0.08 * k + 0.22 * g) * jit; L.vig = 0.5; L.dim = 0.6; L.dx = 0.12 * (1 - ez(v / 0.1)) * jit;
    } else if (t < T.face) {                    // they don't look well
      const v = t - T.out - 0.1, b = t - T.dice - 0.1, k = out(b / 0.35), g = b > 0 ? Math.exp(-b * 8) : 0; shot('e', U(D, 1.0 - 0.5 * v, 2.0 - 0.2 * k, mix(-5.1, -7.6, k) - 0.3 * Math.max(0, b)).add(J(0.04, 0.02 + 0.22 * g)), U(D, 0.15, mix(3.5, 3.1, k), 0).add(J(0.02, 0.08 * g)), 54, mix(-0.05, 0.12, ez(v / 1.2))); L.rad = (0.04 + 0.22 * g) * jit; L.vig = 0.45; L.dim = 0.6;
    } else if (t < T.dark) {                    // and you're enjoying it far too much
      const v = t - T.face; shot('f', U(H, -1.35 + 0.3 * v, -0.1, 3.7 - 0.35 * v).add(J(0.02)), U(H, 0.12, -0.28, 0).add(J(0.012)), 47, 0.1); L.vig = 0.4; L.dim = 0.5; L.dx = 0.1 * (1 - ez(v / 0.1)) * jit; lid = Math.max(0.6 * back((v - 0.1) / 0.18) + 0.12 * ez((v - 0.2) / 0.6), v > 0.75 ? mix(0.72, 1, ez((v - 0.75) / 0.36)) : 0);
    } else {                                    // behind you, then round to the front while it's up there
      const v = t - T.dark, a = PI + 0.1 - (PI - 0.35) * ez((t - 9.5) / 2.0), r = mix(15.5, 9.6, ez((t - 10.2) / 1.3)), w = ez((t - 8.9) / 0.5) * (1 - ez((t - 10.5) / 0.6)); shot('g', W(S(a) * r, mix(6.6, 3.6, ez((t - 10) / 1.4)) - 2.4 * w, Math.cos(a) * r).add(J(0.05)), W(0.1, 2.9 + 2.6 * w, 0.4 * (1 - ez((t - 9.6) / 1))).add(J(0.03)), 52); L.vig = 0.25; L.glow = 0.25; lid = 1 - ez(v / 0.12);
    }
    this.over.set(pan, lid, t, c.camera.aspect);
  }
}

// ---------- what happens ----------
const QA = new THREE.Quaternion(), QB = new THREE.Quaternion(), EU = new THREE.Euler();
export function play(x, c, t) {
  const M = c.boxed, A = x.a, me = A === c.me; if (!x.go) { x.go = true; M.ready(); if (A === c.me || x.d === c.me) M.warm(A); } if (A.remote && A.emoteId === BOXED.id) A.emT = t; if (A.f.cur) for (const k of CUTS) if (x.once('cut' + k, k)) BOXED.pose(A.f.cur, t);
  if (me && c.room() && !x.skip && t > 9.5) { x.skip = true; const d = 10.8 - t; x.t += d; t += d; if (A.emote) A.emote.t += d; }      // trying it on in the shop: no standing about
  const s = M.set(x), G = V(A.pos.x, x.p.y, A.pos.z), W = (a, b, k) => V(G.x + x.f.z * a + x.f.x * k, G.y + b, G.z - x.f.x * a + x.f.z * k), D = (a, b, k) => V(x.p.x + x.f.z * a + x.f.x * k, x.p.y + b, x.p.z - x.f.x * a + x.f.z * k), { dice, arms, jaw } = s, yaw = x.yaw, hand = (k) => A.f.hand[k].localToWorld(V(0, -0.42, 0.1)), say = (k, at, n, v, r) => { if (x.once(k, at)) c.say(n, v, r, x.p); };
  clock(t, t < T.beast ? 0 : 0.3 * S(t * 2.1) * (S(t * 5.3) > 0 ? 1 : -0.6), 0.14 * S(t * 3.3)); dice.clear(); arms.clear(); jaw.m.visible = false;
  // ---------- the cube ----------
  if (t > T.take && t < T.toss) { const h = hand('R'); dice.put(0, h, 0.55 * ez((t - T.take - 0.1) / 0.3) * (1 + 0.35 * ez((t - 1.35) / 0.3)), [t * 0.8, yaw + t * 1.5, 0.4]); x.h0 = h; }
  else if (t >= T.toss && t < T.hit) {
    let i = 0; while (i < HOPS.length && t >= HOPS[i][0]) i++; const b = HOPS[Math.min(i, HOPS.length - 1)], at = (h) => { const p = W(h[3], 0, h[2]); p.y = c.ground(p.x, p.z) + h[1] / 2; return p; };
    if (!x.h0) x.h0 = hand('R');
    if (i < HOPS.length) { const a = HOPS[i - 1], u = c01((t - (a ? a[0] : T.toss)) / (b[0] - (a ? a[0] : T.toss))), p = (a ? at(a) : x.h0.clone()).lerp(at(b), u); p.y += a ? S(PI * u) * (0.55 + 0.35 * i) : 0.4 * S(PI * u); const z = mix(a ? a[1] : 0.74, b[1], ez(u)); EU.set(0, yaw + 0.25 * (HOPS.length - i), 0); QA.setFromEuler(EU); QB.setFromAxisAngle(i % 2 ? V(x.f.z, 0, -x.f.x) : V(x.f.x, 0, x.f.z), (1 - u) * -PI / 2 * (a ? 1 : 3)); dice.put(0, p, z, QB.multiply(QA)); }
    else { const q = Math.exp(-(t - T.land) * 11) * S((t - T.land) * 30), p = at(b); p.y -= 0.1 * Math.abs(q); dice.put(0, p, b[1], [0, yaw, 0], 0, 0, on(t, 3.74, 4.0, 0.12) * 0.12 + 0.1 * ez((t - 4.2) / 0.3), 0.2 * q); }
    HOPS.forEach((h, n) => { if (x.once('hop' + n, h[0])) { const p = at(h); p.y -= h[1] / 2; c.fx.big.dust(p, 3 + n * 3, 0.8 + n * 0.5, 4 + n * 3, 1.2 + n * 0.8); c.say(n < 3 ? 'land' : 'slam', 0.5 + n * 0.14, 1.5 - n * 0.25, x.p); if (n === 3) { c.fx.cracks(p, 0.8); c.shake(0.35, x.p); } } });
    if (x.once('gl', 3.78)) { for (const a of [-0.9, 0.85]) c.show.emit('star', W(a * 0.85, 0.6, 2.4 + 1.05), { n: 1, s: 1.5, box: 0, life: 0.4, grow: 0.2, r: 0, c: 0xfff0c8 }); c.say('charge', 0.4, 1.9, x.p); }
  }
  // ---------- the hit. It wakes up ----------
  const crate = W(0.05, 0, 2.4); crate.y = c.ground(crate.x, crate.z);
  if (x.once('hit', T.hit)) { const p = crate.clone(); p.y += 2.2; c.fx.big.impact(p, 3.2, 0.2, 0xff5060); c.fx.big.dust(crate, 14, 2.4, 15, 3.6); c.fx.cracks(crate, 1.5); c.fx.debris(crate, 12, 0.8); c.mfx.shock(crate, 16, 0.5, 0xc01828); c.mfx.spin.wave(p, UP, 1, 11, 0.4, 0xff3040, { thick: 0.16 }); c.show.emit('puff', p, { n: 14, s: 2.6, box: 1.4, v: 7, up: 4, life: 0.8, a: 0.8, drag: 1.4, c: REDS }); c.say('slam', 1, 0.8, x.p); c.say('crack', 0.9, 0.8, x.p); c.shake(0.7, x.p); }
  const gap = Math.max(1, x.p.distanceTo(crate)), red = ez((t - T.hit + 0.02) / 0.12), g = t - T.hit;
  if (g > 0 && t < T.grab + 0.35) {
    const up = back((t - T.beast + 0.06) / 0.3), go = ez((t - 5.42) / 0.24), q = crate.clone(); q.y += mix(0.97 - 0.3 * Math.exp(-g * 20), 4.9 + 0.25 * S(t * 4), up); q.addScaledVector(x.f, gap * ((0.16 + 0.32 * ez((t - T.beast) / 0.7)) * up + 0.63 * go)); q.y += 1.6 * S(PI * go); const size = mix(1.95, 3.2, up) * (1 - ez((t - T.grab + 0.06) / 0.1)), sh = 0.05 * S(t * 37); dice.put(0, q, size, [-0.1 + sh - 0.35 * go, yaw - 0.3 * (1 - up) + 0.16 * S(t * 1.6), 0.14 + sh], red, ez((t - T.beast) / 0.14), 0, 0.3 * Math.exp(-g * 14));
    // two arms of blocks: out of the floor, over the top and down on them
    for (let i = 0; i < 8; i++) { const l = i < 4 ? -1 : 1, n = i % 4, e = back((t - T.hit - 0.08 - n * 0.05) / 0.3), f = 1 - ez((t - 5.66 - 0.04 * n) / 0.2), u = (n + 0.6) / 4, r = ez((t - 5.15) / 0.35), p = crate.clone().lerp(x.p, u * (0.62 + 0.5 * r)); p.y = x.p.y + (S(PI * mix(0.12, 0.95, u)) * 3.6 + 0.6) * e * (1 - 0.35 * r * u) - 0.6 * (1 - e) + 0.12 * S(t * 5 + i); const w = l * (2.7 + 0.5 * S(u * PI) - 1.1 * u * r) * e; p.x += x.f.z * w; p.z -= x.f.x * w; dice.put(8 + i, p, (1.75 - n * 0.24) * e * f, [0.5 * u - 0.3 + 0.06 * S(t * 7 + i), yaw + l * 0.35 + i, l * (0.3 + 0.25 * n)], 1, ez((t - T.beast - 0.1 - n * 0.05) / 0.16)); }
    if (t < 5 && x.every('dr', 0.05)) c.show.emit('puff', crate, { s: 1.8, box: 2, flat: 1, up: 4, life: 0.7, a: 0.7, grow: 0.5, c: REDS });
  }
  say('s0', 0.98, 'rustle', 0.6, 1.2); say('s1', 1.5, 'swing', 0.6, 1.3); say('s2', T.toss - 0.04, 'swingBig', 0.7, 1.2); say('s3', 4.06, 'rise', 0.7, 1.3); say('s4', 4.5, 'swingBig', 0.9, 0.9); say('s5', T.beast, 'surge', 0.9, 0.6); say('s6', 4.9, 'rumble', 1, 0.8); say('s7', 5.5, 'rise', 1, 0.6);
  // ---------- them ----------
  x.lie = 1 - ez((t - 4.86) / 0.24); x.stand = t > 4.8 ? (P) => THEM(P, t) : false; x.hide = (t > T.shut && t < T.out - 0.02) || t > T.up - 0.1; x.size = t > T.dark ? 1 - 0.75 * ez((t - T.dark - 0.04) / 0.16) : 1;
  if (t > T.grab - 0.12 && t < T.out + 0.2) {   // it rears up behind them, and shuts
    const r = out((t - T.grab + 0.12) / 0.2), k = ez((t - T.shut + 0.22) / 0.22) ** 1.5, w = Math.max(0, t - T.shut), gulp = Math.exp(-w * 7) * S(w * 38) * (w > 0 ? 1 : 0), d = ez((t - T.out + 0.02) / 0.2); jaw.put(D(0.1 * d, mix(2.75, 3.1, d) + 0.1 * gulp, mix(2.5, 0, k)), yaw + PI + 0.12 * S(t * 3) * (1 - k), mix(3.0, 3.25, k) * r * (1 - 0.13 * gulp) * (1 - d), (1.02 + 0.24 * gulp) * mix(1, 0.8, d), 1.2 * (1 - k) + 0.04 * S(t * 23) * (1 - k), 0.95 * (1 - 0.8 * k));
    if (x.once('sh', T.shut)) { const p = x.up(2.7); c.fx.big.dust(x.p, 7, 1.6, 13, 2.4); c.show.emit('puff', p, { n: 12, s: 1.6, box: 4, v: 12, up: 2, life: 0.4, a: 0.7, drag: 2, c: REDS }); c.mfx.shock(x.p, 13, 0.45, 0xc01828); c.say('slam', 1, 0.65, x.p); c.say('bubble', 1, 0.6, x.p); c.shake(0.6, x.p); } if (x.once('gu', T.shut + 0.13)) c.say('bubble', 1, 0.45, x.p);
    if (x.once('ou', T.out)) c.say('drop', 0.8, 0.6, x.p);
  }
  // ---------- and out of them again ----------
  if (t > T.dice - 0.12 && t < T.up + 0.12) {
    const v = t - T.dice, pop = ez((v + 0.12) / 0.1), in_ = ez((t - T.dark - 0.02) / 0.2); BURST.forEach(([a, b, k, z], i) => {
      const e = back((v - 0.14 - 0.025 * i) / 0.26) * (1 - in_), far = 1 + 0.13 * Math.max(0, v - 0.3) + 0.03 * S(t * 2.2 + i * 2), h = D(0.12 * S(i * 2.4), 3.15 + 0.25 * S(i * 1.7), -0.45), p = D(mix(0.5 * S(i * 2.4), a * far, e), 3.05 + mix(0.55 * S(i * 1.7), b * far + 0.12 * S(t * 2.7 + i), e), mix(-0.75, -k * far, e)); p.y = Math.max(p.y, x.p.y + 0.5);
      dice.put(1 + i, p, mix(0.62, z * (1 + 0.1 * Math.max(0, v - 0.4)), e) * pop * (1 - ez((t - T.up) / 0.1)), [0.3 * S(i * 4 + t * 0.7) + e * 0.2, yaw + PI + 0.45 * S(i * 2.2) + 0.2 * S(t * 0.9 + i) + (1 - e) * i, 0.35 * S(i * 3.3) + 0.1 * S(t * 1.3 + i)], 1, ez((v - 0.3 - 0.05 * i) / 0.18)); const m = h.clone().lerp(p, 0.5); m.y += (i % 2 ? -0.9 : 0.7) * e; m.add(D(a * 0.1, 0, -0.5).sub(x.p)); arms.put(i, h, m, p, (0.2 + 0.085 * z) * e, t); });
    if (x.once('di', T.dice)) { c.say('bubble', 0.9, 1.1, x.p); c.say('crack', 0.5, 1.4, x.p); } if (x.once('bu', T.dice + 0.14)) { const p = x.up(3); c.mfx.spin.wave(p, x.f, 1, 9, 0.4, 0xff4050, { thick: 0.14 }); c.show.emit('puff', p, { n: 8, s: 1.3, box: 0.8, v: 14, life: 0.35, a: 0.7, drag: 1, c: REDS }); c.say('heavy', 1, 0.8, x.p); c.say('surge', 0.8, 0.8, x.p); c.shake(0.5, x.p); }
    if (t > 7 && t < T.dark && x.every('cr', 0.42)) c.say('rustle', 0.5, 0.6 + 0.15 * (x.n.cr % 3), x.p);
  }
  // ---------- one little block ----------
  if (x.once('one', T.dark + 0.08)) { const p = x.up(3); c.show.emit('puff', p, { n: 14, s: 2.2, box: 1.2, v: 6, life: 0.5, a: 0.8, drag: 2, c: REDS }); c.mfx.spin.wave(p, UP, 6, 0.6, 0.25, 0xff4050, { thick: 0.16 }); c.say('bubble', 1, 1.2, x.p); c.say('drop', 0.8, 1.5, x.p); }
  if (t > T.up - 0.12 && t < T.grab2) { const u = c01((t - T.up) / (T.grab2 - T.up)), from = D(0, 3.1, 0), to = hand('L'), p = from.clone().lerp(to, u ** 1.3); p.y += 4 * 15 * u * (1 - u); dice.put(0, p, 0.95 * ez((t - T.up + 0.12) / 0.1) * (1 - 0.35 * ez(u * 3)), [t * 9, t * 6, t * 4], 1, 1); if (t > T.up && x.once('fly', T.up)) { c.say('swing', 0.8, 1.5, x.p); c.show.emit('star', from, { n: 8, s: 0.7, v: 8, life: 0.4, c: [0xff4050, 0xffffff] }); } }
  if (x.once('ca', T.grab2)) { const p = hand('L'); c.show.emit('star', p, { n: 6, s: 0.5, v: 5, life: 0.3, c: 0xffffff }); c.say('clank', 0.6, 1.6, x.p); c.say('land', 0.5, 1.6, x.p); } say('sp', T.pocket + 0.1, 'rustle', 0.7, 1);
  if (t >= T.grab2 && t < T.pocket + 0.2) dice.put(0, hand('L'), 0.62 * (1 - ez((t - T.pocket) / 0.18)), [0.2 + 1.2 * ez((t - 11.3) / 0.4), yaw + 0.5, 0.2], 1, 1 - 0.95 * ez((t - 11.8) / 0.12));
  dice.done(); arms.done(); M.film(x, t, W, G);
}
