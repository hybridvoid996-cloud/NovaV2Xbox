// Wombo Combo: you kick off, charge a ball of light and blast yourself out of the arena with it, out through the stars and past a black hole,
// and come back down on whoever is lying there.
//   COMBO.pose   your body, as key poses with the time each one is reached      play   what everybody in the arena sees (emote-fin.mjs calls it)
//   Combo        the film the two people it's about see instead. While it's out in space the camera only sees layer 1, so the arena isn't
//                drawn at all. How it all looks is in combo-fx.mjs
import * as THREE from '/vendor/three/three.module.min.js';
import { Back, Sprites, Streaks, Lens, Zig, White, Blocks, K } from './combo-fx.mjs?v=3';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), S = Math.sin, TAU = Math.PI * 2, UP = V(0, 1, 0), c01 = (v) => v < 0 ? 0 : v > 1 ? 1 : v, ez = (v) => { v = c01(v); return v * v * (3 - 2 * v); }, out = (v) => 1 - (1 - c01(v)) ** 3, mix = (a, b, k) => a + (b - a) * k, rnd = (a, b) => a + Math.random() * (b - a);
const fr = (v) => v - Math.floor(v), on = (t, a, b, q = 0.1) => ez((t - a) / q) * (1 - ez((t - b) / q)), arm = (A, x, y, z, b) => { A.x = x; A.y = y; A.z = z; A.b = b; };
// when everything happens, in seconds
export const T = { room: 0.5, hit: 1.72, side: 1.86, flash: 3.46, space: 3.62, legs: 4.42, front: 4.86, whip: 5.86, behind: 6.0, hole: 6.5, white: 8.5, far: 9.0, rush: 10.04, face: 10.18, spin: 11.2, volt: 11.6, them: 12.26, gone: 12.5, land: 12.95, film: 13.55, end: 13.8 };
export const COMBO = { id: 'f_combo', near: 4.4, sky: 60 };
const PINK = 0xff5a9a;

// ---------- your body ----------
// [when, how it gets there, body [height, lean, turn, roll], chest, head, left arm, right arm, left leg, right leg]
// arms and legs: [forward is minus, out to the side, bend]. How: s = softly, o = fast and a little too far, i = starting slow, c = a cut
const PI = Math.PI, KEYS = [
  [0, 'c', [-1.5, 0.3, 0.25, 0], [0.75, 0, 0], [0.35, 0.2, 0], [0.5, 0.35, 0.9], [0.4, -0.3, 1], [-1.0, 0.1, 1.5], [0.2, -0.1, 1.3]],
  [0.24, 'o', [0, 0, 0.1, 0], [-0.1, 0.3, 0], [-0.05, 0.25, 0.08], [-0.25, 1.35, 0.15], [0.2, -0.3, 0.35], [-0.12, 0.08, 0], [0.16, -0.08, 0]],
  [0.46, 's', [0, 0, 0.05, 0], [-0.14, 0.4, 0], [-0.02, 0.12, 0.1], [-0.35, 1.5, 0.1], [0.25, -0.35, 0.4], [-0.12, 0.08, 0], [0.16, -0.08, 0]],
  [0.5, 'c', [-0.35, 0.12, -1.25, 0], [0.4, 0.5, 0], [0, -0.1, 0], [-0.5, 0.35, 1.2], [-0.9, -0.25, 1.5], [-0.35, 0.05, 0.6], [0.55, 0, 0.7]],
  [0.64, 's', [-0.6, 0.2, -1.2, 0], [0.55, 0.7, 0], [-0.1, -0.2, 0], [-0.8, 0.3, 1.5], [-1.1, -0.2, 1.8], [-0.5, 0.05, 1.0], [0.8, 0, 1.0]],
  [0.78, 'o', [0.5, -0.8, -1.28, 0.1], [-0.3, 0.1, 0], [0.55, 0.85, 0], [0.45, 0.12, 0.5], [-1.2, -0.4, 1.5], [-1.5, 0.12, 0], [0.75, -0.05, 0.35]],
  [1.04, 's', [0.55, -0.9, -1.16, 0.12], [-0.38, 0.1, 0], [0.65, 0.9, 0], [0.6, 0.16, 0.7], [-2.0, -0.45, 1.1], [-1.6, 0.14, 0.06], [0.88, -0.05, 0.4]],
  [1.17, 'i', [0, -0.5, -0.25, 0.05], [-0.15, -0.2, 0], [0.35, 0.2, 0.1], [0.6, 1.2, 0.4], [-2.6, -0.5, 0.5], [-1.7, 0.1, 0.4], [0.45, -0.1, 0.2]],
  [1.28, 'o', [-0.5, 0.1, 0.15, 0], [0.15, -0.25, 0.15], [-0.1, 0.1, 0.22], [0.35, 1.1, 0.5], [-2.85, -0.55, 0.3], [-0.85, 0.12, 0.75], [0.35, -0.1, 0.5]],
  [1.6, 's', [-0.7, 0.2, 0.25, -0.05], [0.3, -0.4, 0.22], [-0.3, 0.22, 0.32], [0.5, 1.25, 0.6], [-3.0, -0.7, 0.15], [-1.0, 0.12, 1.0], [0.45, -0.12, 0.7]],
  [1.72, 'i', [-0.9, 0.45, 0, 0], [0.7, 0.35, 0], [-0.3, 0, 0], [0.8, 0.9, 0.6], [-1.0, -0.1, 0.1], [-1.1, 0.12, 1.2], [0.4, -0.12, 0.9]],
  [1.86, 'o', [0, -0.1, 0, 0], [-0.4, 0, 0], [-0.5, 0, 0], [0.9, 0.7, 0.2], [0.9, -0.7, 0.2], [0.4, 0.08, 0.4], [0.75, -0.08, 0.8]],
  [3.5, 's', [0, -0.1, 0.3, 0], [-0.3, 0, 0], [-0.5, 0, 0], [1.0, 0.9, 0.2], [1.0, -0.9, 0.2], [0.5, 0.08, 0.5], [0.7, -0.08, 0.7]],
  [3.6, 'c', [0, 0.12, -0.75, 0.22], [0.28, -0.25, 0.08], [0.1, -0.25, 0.05], [0.45, 0.55, 0.6], [-0.95, 0.35, 1.75], [0.35, 0.06, 0.7], [0.6, -0.06, 1.1]],
  [4.3, 's', [0.1, 0.02, -0.55, 0.08], [0.16, -0.15, 0.02], [0.02, -0.1, 0], [0.35, 0.65, 0.5], [-1.0, 0.3, 1.8], [0.2, 0.06, 0.45], [0.5, -0.06, 0.8]],
  [4.56, 'o', [0.15, -0.1, -0.2, -0.06], [-0.1, 0.2, 0], [-0.1, 0.15, 0], [0.1, 1.25, 0.2], [-0.3, -0.75, 0.6], [0.15, 0.06, 0.3], [0.4, -0.06, 0.55]],
  [4.84, 's', [0.2, -0.05, -0.15, 0], [-0.1, 0.1, 0], [0.1, 0.1, 0], [0.1, 1.3, 0.2], [-0.2, -0.9, 0.5], [0.1, 0.06, 0.3], [0.4, -0.06, 0.5]],
  [4.86, 'c', [0, 1.2, 0, 0.1], [0.12, 0, 0], [0.25, 0, 0.06], [0.2, 1.5, 0.25], [0.2, -1.5, 0.25], [0.2, 0.1, 0.2], [0.35, -0.1, 0.5]],
  [5.25, 's', [0, 1.05, 0, -0.06], [0.1, 0, 0], [0.2, 0, -0.04], [0.25, 1.42, 0.3], [0.25, -1.42, 0.3], [0.3, 0.1, 0.3], [0.25, -0.1, 0.35]],
  [5.6, 's', [0, 0.72, 0, 0.02], [0, 0, 0], [-0.62, 0, 0.05], [0.45, 1.35, 0.35], [0.45, -1.35, 0.35], [0.35, 0.1, 0.4], [0.4, -0.1, 0.6]],
  [5.86, 's', [0, 0.6, 0, 0.06], [-0.05, 0, 0], [-0.72, 0, 0.1], [0.55, 1.3, 0.35], [0.55, -1.3, 0.35], [0.35, 0.1, 0.4], [0.4, -0.1, 0.6]],
  [5.96, 'c', [0, 0.32, 0.1, 0.14], [0.1, 0.1, 0], [-0.1, 0, 0], [0.2, 1.0, 0.2], [0.2, -1.0, 0.2], [0.15, 0.1, 0.2], [0.35, -0.1, 0.5]],
  [6.5, 's', [0.1, 0.22, -0.08, -0.06], [0.05, -0.1, 0], [-0.15, 0, 0], [0.1, 1.15, 0.25], [0.1, -1.15, 0.25], [0.3, 0.1, 0.4], [0.2, -0.1, 0.3]],
  [8.6, 'c', [0, -0.25, 0.5, 0.45], [-0.1, 0, 0], [0.1, 0, 0], [-0.3, 0.9, 0.5], [0.2, -1.2, 0.3], [-0.3, 0.1, 0.6], [0.3, -0.1, 0.5]],
  [10.1, 's', [0, -0.1, 0.2, 0.2], [0, 0, 0], [0, 0, 0], [0, 1.2, 0.3], [0.1, -0.9, 0.5], [0.1, 0.1, 0.3], [0.35, -0.1, 0.7]],
  [10.18, 'c', [0, 0, 0.35, 0], [-0.05, 0.15, 0], [-0.12, 0.2, -0.1], [0.3, 0.5, 0.3], [0.25, -0.45, 0.5], [0.1, 0.08, 0.1], [0.2, -0.08, 0.2]],
  [10.62, 's', [0, 0.04, 0.22, 0.02], [-0.02, 0.05, 0], [-0.1, 0.08, -0.14], [0.25, 0.6, 0.35], [-0.1, -0.95, 1.2], [0.1, 0.08, 0.1], [0.2, -0.08, 0.2]],
  [10.9, 'o', [0, 0.16, 0, 0], [0.16, 0, 0], [0.2, 0, 0.06], [-1.9, 1.0, 2.2], [-2.1, -1.0, 2.2], [0.1, 0.08, 0.1], [0.2, -0.08, 0.2]],
  [11.06, 's', [0, 0.2, -0.05, 0], [0.2, 0, 0], [0.14, 0, 0.1], [-1.95, 1.0, 2.25], [-2.15, -1.0, 2.25], [0.1, 0.08, 0.1], [0.2, -0.08, 0.2]],
  [11.34, 's', [0.2, 0.05, PI * 0.95, -0.08], [-0.05, -0.2, 0], [0, -0.3, 0], [0.1, 1.0, 0.4], [0, -1.15, 0.3], [0.1, 0.12, 0.2], [0.35, -0.1, 0.6]],
  [11.62, 's', [0, 0.25, PI * 2 - 0.25, 0.1], [0.35, 0.1, 0], [0.2, 0, 0.1], [0.2, 1.2, 1.0], [0.2, -1.1, 1.1], [-0.3, 0.1, 0.8], [0.3, -0.1, 0.9]],
  [11.78, 'o', [0, 0.35, PI * 2 + 0.1, -0.12], [0.7, 0, 0.1], [0.5, 0, 0.1], [-0.5, 0.4, 1.9], [-0.7, -0.3, 1.9], [-1.2, 0.1, 1.7], [-0.8, -0.1, 1.5]],
  [12.0, 's', [0, 0.1, PI * 2 - 0.2, 0.1], [0.3, 0, -0.1], [-0.3, 0, -0.1], [0.1, 0.9, 1.2], [-0.1, -0.8, 1.3], [-0.8, 0.1, 1.3], [-0.2, -0.1, 1.1]],
  [12.1, 'o', [0, -0.3, PI * 2, 0], [-0.5, 0, 0], [-0.6, 0, 0], [0.7, 1.3, 0.3], [0.7, -1.3, 0.3], [0.2, 0.15, 0.4], [0.6, -0.15, 0.9]],
  [12.3, 's', [0, 0.5, PI * 2, 0], [0.2, -0.3, 0], [-0.5, 0.1, 0], [0.8, 0.7, 0.4], [-2.9, -0.2, 0.4], [0.35, 0.1, 0.4], [0.8, -0.1, 1.2]],
  [12.5, 'c', [0, 0.6, 0, 0], [0.3, -0.35, 0], [-0.6, 0.1, 0], [0.85, 0.7, 0.4], [-2.95, -0.2, 0.3], [0.35, 0.1, 0.4], [0.8, -0.1, 1.2]],      // all the way round, so that's not round at all
  [12.92, 's', [0, 0.75, 0, 0], [0.4, -0.45, 0], [-0.7, 0.1, 0], [0.9, 0.7, 0.4], [-3.0, -0.2, 0.2], [0.35, 0.1, 0.4], [0.8, -0.1, 1.2]],
  [12.99, 'i', [-1.5, 0.2, 0, 0], [0.95, 0.35, 0], [0.1, 0, 0], [0.9, 0.8, 0.6], [-0.9, 0.1, 0.1], [-1.25, 0.2, 1.4], [0.8, -0.2, 0.9]],
  [13.3, 's', [-1.4, 0.18, 0, 0], [0.85, 0.3, 0], [0, 0, 0], [0.85, 0.75, 0.6], [-0.85, 0.1, 0.1], [-1.2, 0.2, 1.4], [0.75, -0.2, 0.9]],
  [13.66, 's', [0, 0, 0, 0], [-0.05, 0.05, 0], [0.04, 0.1, 0], [0.1, 0.14, 0.2], [0.08, -0.14, 0.2], [-0.06, 0.08, 0], [0.1, -0.08, 0]],
  [14, 's', [0, 0, 0, 0], [0, 0, 0], [0, 0, 0], [0.04, 0.1, 0.12], [0.04, -0.1, 0.12], [0, 0.04, 0], [0, -0.04, 0]]];
const CUTS = KEYS.filter((k) => k[1] === 'c').map((k) => k[0]);
const EASE = { s: ez, o: (u) => { u = c01(u) - 1; return 1 + 2.1 * u * u * u + 1.1 * u * u; }, i: (u) => c01(u) ** 2.4, c: (u) => u >= 1 ? 1 : 0 };
COMBO.pose = (P, t) => {
  t = Math.max(0, t); let i = 1; while (i < KEYS.length - 1 && KEYS[i][0] < t) i++; const A = KEYS[i - 1], B = KEYS[i], u = EASE[B[1]]((t - A[0]) / (B[0] - A[0])), g = (k, n) => A[k][n] + (B[k][n] - A[k][n]) * u;
  // nothing is ever completely still: wind while you fly, shaking while the lightning is in you
  const air = on(t, 1.9, 12.9, 0.1), w = air * 0.05, z = on(t, T.volt, T.them, 0.08) * 0.07, up = out((t - T.side + 0.02) / 0.75), dn = c01((t - T.them) / (T.land - T.them));
  P.bob = g(2, 0) + COMBO.sky * (t < T.them ? up : 1 - dn * dn); P.bx = g(2, 1) + w * S(t * 2.3); P.by = g(2, 2) + w * S(t * 1.7 + 1) + z * S(t * 47); P.bz = g(2, 3) + w * S(t * 2.9 + 2) + z * S(t * 61);
  P.torso.x = g(3, 0) + w * S(t * 6.1); P.torso.y = g(3, 1); P.torso.z = g(3, 2); P.head.x = g(4, 0) + w * S(t * 7.3 + 1) + z * S(t * 53); P.head.y = g(4, 1); P.head.z = g(4, 2);
  for (const [a, k, q] of [[P.armL, 5, 0], [P.armR, 6, 2], [P.legL, 7, 4], [P.legR, 8, 5]]) arm(a, g(k, 0) + w * 1.6 * S(t * 9.7 + q) + z * S(t * 57 + q), 0, g(k, 1) + w * S(t * 8.3 + q), Math.max(0, g(k, 2) + w * 2 * S(t * 10.9 + q)));
};

export class Combo {
  // c = what the other finishers get (main.mjs)
  constructor(c) { this.c = c; this.x = null; this.seen = 0; this.set = null; this.n = 0; this.arena = null; this.space = false; this.look = null; }
  get on() { return this.x !== null; }
  ready() {
    if (this.set) return; const c = this.c, s = this.set = new THREE.Group(); s.visible = false; c.scene.add(s); this.back = new Back(c.low); this.str = new Streaks(c.low); this.sp = new Sprites(110, 1); this.zig = new Zig(); this.white = new White(); this.blocks = new Blocks(c.low ? 8 : 14); this.eye = new Lens(c.low); s.add(this.back.m, this.str.m, this.sp.m, this.zig.m, this.white.m, this.blocks.m); s.traverse((o) => o.layers.set(1));
    // the film has its own three lights. They're always here, but only layer 1 sees them
    this.hemi = new THREE.HemisphereLight(0xffffff, 0x8088a8, 1.6); this.key = new THREE.DirectionalLight(0xffffff, 2.2); this.rim = new THREE.DirectionalLight(0xffffff, 2); for (const l of [this.hemi, this.key, this.rim]) { l.layers.set(1); c.scene.add(l); if (l.target) c.scene.add(l.target); }
    this.arena = new Sprites(60, 0); this.ink = new Sprites(8, 0, true); c.scene.add(this.arena.m, this.ink.m); this.prep();
  }
  // have the graphics card get the film's materials ready while nothing is going on
  prep() { const r = this.c.renderer; if (!r) return; const cam = new THREE.PerspectiveCamera(); cam.layers.set(1); for (const o of [this.set, this.c.me && this.c.me.f.root]) if (o) r.compileAsync(o, cam, this.c.scene).catch(() => {}); for (const o of [this.arena, this.ink]) r.compileAsync(o.m, this.c.camera, this.c.scene).catch(() => {}); this.eye.warm(r); }
  // called every frame, whether one is playing or not
  step() {
    if (this.x && --this.seen < 0) { const x = this.x, m = this.c.me; x.noFilm = true; this.cut(); if (x.a === m && m.emote && m.emote.id === COMBO.id) m.emote.dur = 0.01; }
    if (this.n && --this.n === 0) for (const s of [this.arena, this.ink]) { s.clear(); s.done(); }
  }
  // right after the picture is drawn
  lens(r) { if (this.x && this.look) this.eye.draw(r, this.look, this.time); }

  // ---------- the film ----------
  film(x, t) {
    const c = this.c, me = c.me; if ((x.a !== me && x.d !== me) || x.noFilm || c.room()) return; if (t >= T.film || (x.a === me && (!me.emote || me.emote.id !== COMBO.id))) { x.noFilm = true; this.cut(); return; }
    if (this.x !== x) { this.cut(); this.ready(); this.x = x; x.cutN = (Combo.N = (Combo.N || 0) + 1); c.hud(false); this.mask = c.camera.layers.mask; } this.seen = 3; this.time = t; if (x.a === me) me.guard = Math.max(me.guard, 0.6);
    const calm = c.calm(), f = x.f, W = (o, a, b, k) => V(o.x + f.z * a + f.x * k, o.y + b, o.z - f.x * a + f.z * k), U = this.back.u, asp = c.camera.aspect, s = this.sp, jit = calm ? 0.15 : 1, R = (i, q = 0) => fr(S(i * 12.9898 + q * 78.233) * 43758.5453), mv = t * (calm ? 0.5 : 1);
    const shot = (key, from, to, fov, roll = 0) => { const d = from.sub(to), n = d.length() || 1; c.cine({ look: to, yaw: Math.atan2(d.x, d.z), pitch: Math.asin(d.y / n), dist: n, fov, roll, cut: 'combo' + x.cutN + key, k: 60, free: true }); };
    // a hand holding the camera, and how hard it's being shaken: h drifts, q rattles
    const J = (h, q = 0) => V((S(t * 1.9) + 0.6 * S(t * 3.7 + 1)) * h + (S(t * 47) + S(t * 71 + 2)) * 0.5 * q, (S(t * 2.3 + 2) + 0.6 * S(t * 4.1)) * h + (S(t * 53 + 1) + S(t * 79)) * 0.5 * q, S(t * 1.3 + 4) * h).multiplyScalar(jit);
    const A = x.a.f.j.torso.getWorldPosition(V()), H = x.a.f.j.head.getWorldPosition(V()), G = V(x.a.pos.x, x.p.y, x.a.pos.z); H.y += 0.45; let space = true, who = 1, at = A, white = 0, wc = [1, 1, 1]; s.clear(); s.tick(mv); this.zig.m.visible = false; U.t.value = mv; U.asp.value = this.zig.u.asp.value = this.white.u.asp.value = asp; U.dark.value = 0; U.u.value = 0; U.tilt.value = 0;
    let lay = null, hemi = [0.95, 0.97, 1, 1.5], key = [1, 1, 1, 2], kd = V(0.4, 0.8, 0.9), rim = [0.6, 0.8, 1, 3], rd = V(-0.7, 0.6, -1), L = this.look = { glow: 0.75 };
    const part = (n, cx, cy, big = 1) => { U.part.value = n; U.c.value.set(cx, cy); U.big.value = big; }, Q = this.str.u; this.str.m.visible = false;
    const rush = (spd, len, hot = 0, k = 1, wid = 1) => { this.str.m.visible = true; Q.d.value = mv * spd; Q.len.value = len; Q.hot.value = hot; Q.k.value = k; Q.wid.value = wid; Q.asp.value = asp; Q.t.value = mv; Q.c.value.copy(U.c.value); Q.roll.value = 0.06 * mv; Q.hole.value = 0.02; };
    // flames: a bunch of long tongues that all start at (px, py, pz) and go off towards a
    const fire = (px, py, pz, a, len, wid, n = 8, hue = 0xffd23c) => { s.add(K.GLOW, px + Math.cos(a) * len * 0.35, py + S(a) * len * 0.35, pz - 0.3, a, len * 1.5, wid * 3, 0xff8a2a, 0.75); for (let i = 0; i < n; i++) { const q = fr(R(i, 61) + mv * 3.2), e = i / (n - 1) - 0.5, l = len * (0.55 + 0.75 * q) * (1 - 0.5 * Math.abs(e)), r = a + e * 0.75 + 0.1 * S(mv * 13 + i * 2); s.add(K.FIRE, px + Math.cos(r) * l * 0.42 - S(a) * e * wid, py + S(r) * l * 0.42 + Math.cos(a) * e * wid, pz + R(i, 5) * 0.4, r, l, wid * (0.75 + 0.5 * R(i, 8)), hue, 1 - 0.75 * q, R(i, 3)); } s.add(K.GLOW, px, py, pz + 0.4, 0, wid * 2.4, wid * 1.9, 0xffe9a8, 0.9); };
    // lumps of floor: n of them, big and slow or small and quick, out of the distance and past you
    const rocks = (n, size, spd, from, spread) => { lay = (i, r) => { if (i >= n) return null; const z = fr(r[0] + mv * spd), g = (i / n + r[1] * 0.12) * TAU, d = spread * (0.5 + r[2] * 0.6), k = size * (0.5 + r[3] * 0.8) * ez(z / 0.15); return [from[0] * (1 - z) + Math.cos(g) * d, from[1] * (1 - z) + S(g) * d * 0.72 - 0.5, mix(from[2], 7, z), k * 1.5, k * 0.45, k * 1.2, r[0] * 6 + mv * 0.9, r[1] * 6 + mv * 0.6, r[2] * 6 + mv * 0.4]; }; };

    if (t < T.room) {                           // you come up into the picture, and then it goes straight through your face
      space = false; const u = t / T.room, r = ez((u - 0.7) / 0.3), k = x.slide ? ez(x.slide.t / x.slide.T) : 1; shot('a', W(G, mix(-1.5, -0.6, u), mix(3.4, 4.9, r), mix(6.2, 4.9, ez(u * 1.4)) - 3.7 * r).add(J(0.02)), W(G, mix(0.35, 0.1, u), mix(4.7, 5.1, u), 0), mix(60, 46, r), mix(0.12, -0.06, u)); if (k < 0.3) c.grade(0, 0, 60, { snap: true }); L = this.look = { glow: 0.25, th: 0.82, rad: 0.05 + 0.5 * r * jit, vig: 0.35 };
    } else if (t < T.side) {                    // the red room: a kick, a ball of light, and here it comes
      const v = t - T.room, n = ez((v - 0.6) / 0.2), p = ez((v - 0.82) / 0.42); at = G.clone(); part(0, 0.1, 0.1); U.u.value = on(v, 0.2, 0.7, 0.12);
      shot('b', W(G, mix(0.7, -0.3, n) + 0.5 * p, mix(1.9, 3.2, n), mix(9.6 - v * 1.2, 8.4, n) - 3.6 * p).add(J(0.04, 0.03 + 0.08 * p)), W(G, mix(0.2, -0.35, n) - 0.4 * p, mix(2.5, 3.5, n) + 0.9 * p, 0), mix(44, 52, n), mix(0.1 - 0.12 * v, 0.1, n) - 0.2 * p);
      hemi = [0.72, 0.6, 0.85, 0.9]; key = [1, 0.88, 0.9, 2.1]; kd = V(0.9, 0.8, 0.7); rim = v < 0.6 ? [0.35, 0.55, 1, 11] : [0.75, 0.45, 1, 4 + 4 * p]; rd = V(-1, 0.5, -0.7); L.glow = 0.85; L.vig = 0.55; L.rad = (0.06 + 0.14 * p) * jit;
      const loc = (q) => q.sub(G).applyAxisAngle(UP, -x.yaw), foot = loc(x.a.f.j.legL.localToWorld(V(0, -2, 0.3))), hand = loc(x.a.f.hand.R.getWorldPosition(V()));
      for (let i = 0; i < 7; i++) { const q = fr(R(i, 2) + mv * 0.22); s.add(K.PUFF, mix(-9, 9, q), -0.1 + R(i, 3) * 1.1, i < 3 ? 2.2 : -2, R(i, 6) * 6 + mv * 0.2, 7 + R(i, 4) * 4, 3.4 + R(i, 5) * 1.6, 0x6e6674, 0.42 * S(q * PI), R(i, 7)); }
      const kk = v - 0.17; if (kk > 0 && kk < 0.5) { const w = 1 - ez((kk - 0.22) / 0.28), g = out(kk / 0.16); s.add(K.GLOW, foot.x, foot.y, foot.z - 0.8, 0, 8 * w, 7 * w, 0x0f32ff, 1); s.add(K.WISP, foot.x + 0.4, foot.y - 0.2, foot.z - 0.9, 0.5, 7, 6, 0x101c5a, w, 0.3); s.add(K.WISP, foot.x + 0.6, foot.y - 0.3, foot.z - 0.7, 2.1, 6, 5, 0x2a62ff, w, 0.7); for (let i = 0; i < 13; i++) { const a = 1.2 + R(i, 1) * 4.4, r = (0.8 + 3.6 * R(i, 9)) * g + kk * 4; s.add(K.SHARD, foot.x + Math.cos(a) * r, foot.y + S(a) * r * 0.8, foot.z - 0.2, a + 0.5, (0.9 + R(i, 3) * 1.8) * w, (0.26 + R(i, 5) * 0.4) * w, 0x1d8bff, 1, R(i, 7)); } }
      if (v > 0.5) { const w = t > T.hit ? 0.5 : ez((v - 0.5) / 0.22) * 1.9 + p * 1.5, z = hand.z + 0.15; s.add(K.GLOW, hand.x, hand.y, hand.z - 0.5, 0, w * 5, w * 5, 0x4a1cff, 0.95); s.add(K.ORB, hand.x, hand.y, z, 0, w * 1.5, w * 1.5, 0x7a48ff, 1, 1); for (let i = 0; i < 9; i++) { const q = fr(R(i, 1) + mv * 2.4), a = R(i, 2) * TAU + q * 1.6, r = w * (0.25 + 0.65 * q); s.add(K.SHARD, hand.x + Math.cos(a) * r, hand.y + S(a) * r, z + 0.1, a + 1.1, w * 0.5 * (1 - q), w * 0.09, 0x9a6cff, 1 - q, R(i, 4)); } s.add(K.GLEAM, hand.x, hand.y, z + 0.2, 0.15, w * 1.6, w * 1.6, 0xb89cff, 0.8 * p); }
      lay = (i, r) => i < 8 ? [-8 + i * 2.3 + r[0], -0.5 + r[1] * 0.4 + 0.1 * S(t * 3 + i), -3 - r[2] * 4, 1 + r[3] * 1.8, 0.7 + r[4], 1.2, r[0], r[1] * 6, r[2]] : null;
      if (t > T.hit) { L.ink = calm ? 0 : 1; L.rad = 0.3 * jit; key = [1, 1, 1, 7]; kd = V(-1, 0.7, 0.5); } white = calm ? 0 : 0.7 * on(t, T.hit - 0.02, T.hit + 0.01, 0.02);
    } else if (t < T.space) {                   // you, as a comet, going past sideways
      const u = (t - T.side) / (T.flash - T.side), en = ez((t - T.side) / 0.2), b = 0.5 + 0.5 * S(t * 9) * S(t * 5.3); who = 0; part(1, -0.9, 0.05); U.u.value = 0.35 + 0.65 * b; shot('c', W(A, -0.6, 0.35, 8.4).add(J(0.12, 0.1)), W(A, -0.6, 0.35, 0).add(J(0.1, 0.06)), 50, 0.03 * S(t * 3.1) - 0.03); const hx = mix(1.5, -4.9, en) + 0.45 * S(t * 3.3) - 1.2 * ez((u - 0.85) / 0.15), hy = 0.45 + 0.22 * S(t * 4.1); L.dx = -0.016 * jit; L.glow = 0.8; L.vig = 0.25;
      for (let i = 0; i < 6; i++) { const q = fr(R(i, 4) + mv * 1.1); s.add(K.WISP, hx + 4 + q * 9, hy + (R(i, 5) - 0.5) * 2.2, -0.6, (R(i, 8) - 0.5) * 0.4, 6 + 3 * q, 3 + 2 * q, 0x0b0608, 0.85 * (1 - q), R(i, 6)); }
      for (let i = 0; i < 3; i++) { const q = fr(R(i, 14) + mv * 1.7); s.add(K.FIRE, hx + 3.5 + q * 5, hy + (R(i, 15) - 0.5) * 1.6, -0.3, 0.1 * (i - 1), 7, 1.7, 0xff6a1e, (0.35 + 0.5 * b) * S(q * PI), R(i, 16)); }
      for (let i = 0; i < 18; i++) { const q = fr(R(i, 24) + mv * (2 + R(i, 22))); s.add(K.SPIKE, hx + 2 + q * 8, hy + (R(i, 25) - 0.5) * 2.5 * (1 - 0.4 * q), -0.2, PI + (R(i, 23) - 0.5) * 0.14, 4 + R(i, 21) * 6, 0.09 + R(i, 20) * 0.22, i % 6 ? 0x06060b : 0xd0121f, S(q * PI), R(i, 9)); }
      s.add(K.GLOW, hx + 2.6, hy, -0.1, 0, 13, 5.4, 0x1450ff, 0.9); for (let i = 0; i < 30; i++) { const q = fr(R(i, 34) + mv * (2.1 + R(i, 32))), side = i % 2 ? 1 : -1, e = R(i, 33), k = S(q * PI) ** 0.6, sp = (0.1 + e * 0.95) * (0.45 + 0.9 * q) * (1.25 - 0.5 * q); s.add(K.SHARD, hx + 0.4 + q * 6.2, hy + side * sp, 0.1 + R(i, 36) * 0.1, side * (0.06 + 0.3 * e) * (1.1 - q * 0.6), (2.2 + e * 2.4) * k, (0.5 + R(i, 35) * 0.65) * k, i % 4 ? 0x2f86ff : 0x0f3cff, 1, R(i, 37)); }
      // two pairs of long blades swept back from the front
      for (let i = 0; i < 4; i++) { const side = i % 2 ? 1 : -1, g = 0.7 + 0.3 * S(mv * 17 + i * 2), a = side * (0.62 + 0.22 * (i >> 1) + 0.08 * S(mv * 8 + i)); s.add(K.SHARD, hx + 0.5 + Math.cos(a) * 1.7 * g, hy + S(a) * 1.9 * g, 0.2, a, 4.4 * g, 0.8, 0x3a92ff, 1, 0.2 + i * 0.17); }
      for (let i = 0; i < 6; i++) { const side = i % 2 ? 1 : -1, g = 0.75 + 0.25 * S(mv * 13 + i * 3), a = side * (0.2 + 0.16 * (i >> 1)); s.add(K.SPIKE, hx + 1 + Math.cos(a) * 3.2 * g, hy + S(a) * 2.6 * g, -0.1, PI + a * 0.8, 7 * g, 0.34, 0x05050a, 0.95, 0.1 + i * 0.13); }
      for (let i = 0; i < 6; i++) { const q = fr(R(i, 41) + mv * 1.3); s.add(K.SHARD, mix(-9, 11, q), hy + (i % 2 ? 1 : -1) * (2.3 + R(i, 42) * 1.8), 0.1, (i % 2 ? 1 : -1) * 0.12, 1.6, 0.34, 0x2f7dff, S(q * PI), R(i, 43)); } s.add(K.GLOW, hx + 1.7, hy, 0.2, 0, 7.5, 2.1, 0x8fd0ff, 1); s.add(K.GLOW, hx + 0.3, hy, 0.2, 0, 3.6, 2.4, 0xffffff, 1);
      for (let i = 0; i < 9; i++) { const q = fr(R(i, 51) + mv * 3.1), a = PI + (R(i, 52) - 0.5) * 2.9; s.add(K.SPIKE, hx + Math.cos(a) * (0.5 + q * 1.7), hy + S(a) * (0.5 + q * 1.9), 0.3, a, 1.5 * (1 - q * 0.6), 0.2, i % 2 ? 0xffb03a : 0xfff0b0, 1 - q, R(i, 2)); } s.add(K.GLEAM, hx - 0.1, hy, 0.35, 0, 4.4, 3.4, 0xffa53a, 0.55 + 0.45 * b);
      lay = (i, r) => { const z = -4 + r[2] * 5, X = fr(r[0] + mv * (0.8 + 0.3 * r[1])) * 30 - 15; return [X, -4.2 - r[1] * 1 + (i % 5 === 0 ? 0.9 : 0), z, 1.6 + r[3] * 3, 1.1 + r[4] * 1.6, 2, r[0] * 0.7, r[1] * 6, r[2] * 0.6 + mv * 0.5]; }; hemi = [0.8, 0.72, 0.72, 0.9]; key = [1, 0.82, 0.72, 1]; white = ez((t - T.flash + 0.05) / 0.1); L.dx -= 0.1 * ez((t - T.flash + 0.2) / 0.2) * jit;
    } else if (t < T.front) {                   // out among the stars
      const v = t - T.space, l = ez((t - 4.36) / 0.34); part(2, mix(1.02, 0.9, l), mix(-0.02, -0.12, l)); U.dark.value = 0.12 + 0.18 * v; rush(44, 1.5, 0, 1, 1.2); shot('d', W(A, mix(-1.9 + v * 0.7, -0.4, l), mix(1.6, -0.9, l), mix(13 - v * 1.2, 4.6 - v * 0.4, l)).add(J(0.12, 0.02)), W(A, mix(0.5, 0.5, l), mix(1.0, -0.55, l), 0).add(J(0.08)), mix(52, 62, l), mix(0.13 - 0.05 * v, -0.06, l)); L.rad = 0.12 * jit; L.glow = 0.85; L.vig = 0.15;
      white = 1 - ez((v - 0.02) / 0.28); hemi = [0.62, 0.74, 1, 1.15]; key = [0.85, 0.95, 1, 2.3]; kd = V(1.2, 0.6, 0.35); rim = [0.75, 0.9, 1, 6]; rd = V(1.2, 0.2, -0.8);
      const rg = out(v / 0.35); s.add(K.RING, 0.35, 0.5, -1.4, -0.2, 7 * rg + v, 8 * rg + v, 0xd8ecff, 1 - 0.5 * c01(v), 0.2); s.add(K.RING, 0.7, 0.4, -1.8, 0.6, 5.6 * rg + v * 2, 6.6 * rg + v * 2, 0x9fd0ff, 0.5 * (1 - c01(v)), 0.7); if (v < 0.22) { const e = 1 - v / 0.22; s.add(K.GLEAM, -1.2, 1.9, 2, 0, 12 * e, 15 * e, 0x2a48ff, 1); s.add(K.GLEAM, 2.9, 0.4, 2, 0.1, 8 * e, 10 * e, 0x2a48ff, 1); }
      fire(0.1, -2.6, 0.5, -2.62 + 0.45 * l, 8.5, 1.8, 10, 0xffe27a); rocks(9, 1.7, 0.2, [10, 1, -18], 8.5);
    } else if (t < T.behind) {                  // head first at you, looking up at the last moment
      const v = t - T.front, w = ez((t - T.whip + 0.04) / 0.18), k = ez((v - 0.25) / 0.6), a = w * 1.7, r = mix(8.2, 5.2, ez(v / 0.95)); part(2, -w * 3.6, mix(0.34, 0.2, k)); U.dark.value = 0.35 + 0.5 * k; rush(40, 1.5, 0, 1, 1.1);
      shot('e', W(A, S(a) * r, mix(2.3, 1.7, k), Math.cos(a) * r).add(J(0.08, 0.02)), W(A, -w * 3.4, mix(0.5, 0.95, k), 0.4 + w).add(J(0.05)), mix(60, 66, k), 0.03 * S(t * 2) - 0.34 * w); L.rad = 0.14 * jit; L.dx = 0.16 * w * jit; L.glow = 0.9; L.vig = 0.3;
      white = 0.5 * (1 - ez(v / 0.5)); wc = [0.6, 0.62, 0.74]; hemi = [0.42, 0.5, 0.78, 0.75]; key = [0.8, 0.88, 1, 1.5 - 0.5 * k]; kd = V(0.5, 1, 0.6); rim = [0.55, 0.78, 1, 6]; rd = V(0, 1.1, -0.9); fire(-1.3, -2.6, -2, -2.1, 5, 1.5, 6); fire(1.3, -2.6, -2, -1.04, 5, 1.5, 6); rocks(6, 0.9, 0.42, [0, 2, -30], 9.5);
    } else if (t < T.hole) {                    // from behind
      const v = t - T.behind, red = ez((v - 0.16) / 0.2); part(2, 0.05, 0.12 - v * 0.1); U.dark.value = 0.6 + 0.2 * v; rush(46, 1.6, 0, 1, 1.25); shot('f', W(A, 0.6 - v, 1.3 - v * 0.3, -5.4 - v * 4.4).add(J(0.07, 0.03)), W(A, 0, 0.75, 0).add(J(0.05)), 64, -0.12 + v * 0.24); L.rad = 0.14 * jit; L.dx = 0.12 * (1 - ez(v / 0.12)) * jit; L.glow = 0.9; L.vig = 0.3;
      hemi = [mix(0.4, 0.95, red), mix(0.5, 0.2, red), mix(0.8, 0.26, red), 0.9]; key = [mix(0.75, 1, red), mix(0.85, 0.3, red), mix(1, 0.34, red), 1.1]; kd = V(-0.5, 1, -0.8); rim = [mix(0.5, 1, red), mix(0.8, 0.6, red), mix(1, 0.6, red), 5]; rd = V(0.2, 0.8, 1); fire(-0.7, -2.9, 0.8, -1.9, 4.6, 1.5, 6); fire(0.8, -2.9, 0.8, -1.2, 4.6, 1.5, 6); s.add(K.GLEAM, -5.4, 1.3, 2, 0.2, 4.4 * red, 4.4 * red, 0xffb0d0, 1);
    } else if (t < T.far) {                     // the black hole, and a line of pink light all over the place
      const v = t - T.hole, u = v / (T.white - T.hole), m = ez((v - 0.95) / 0.7), go = c01((v - 1.82) / 0.2) ** 2; who = 0; part(3, mix(-0.02 + 0.12 * S(v * 3), -1.0 + 0.25 * S((v - 1.6) * 2.2), m) * (1 - go), mix(-0.24, 0.05, ez(v / 1.1)) * (1 - go) + 0.05 * S(v * 3.1), 0.26 + 0.04 * u + 2.8 * go); U.u.value = ez((v - 0.75) / 0.5); U.dark.value = 0.1 + 0.6 * ez((v - 0.7) / 0.6); U.tilt.value = 0.1 * S(v * 1.9) - 0.1 * m; rush(52, 2.2, 0, 1 - go, 1.35); Q.hole.value = U.big.value * 1.45; shot('g', W(A, 0, 0, 12), W(A, 0, 0, 0), 46); L.rad = (0.07 + 0.4 * go) * jit; L.glow = 0.8; L.vig = 0.28;
      const bx = U.c.value.x * 5.1; fire(bx * 0.95, -5.3, 0, PI / 2, 3.4 + 0.8 * S(v * 5), 1.1, 6); s.add(K.GLEAM, bx + 0.2, U.c.value.y * 5.1 + 1.3, 0, 0, 2.2 + S(t * 9) * 0.6, 2.2, 0xffd9a0, 0.5 * U.u.value * (1 - go)); if (v < 0.3) s.add(K.GLEAM, bx, U.c.value.y * 5, 1, 0, 8 * (1 - v / 0.3), 7 * (1 - v / 0.3), 0xffd0ff, 1); rocks(6, 0.8, 0.4, [0, 0, -26], 5.5); hemi = [0.5, 0.45, 0.75, 1]; key = [1, 0.8, 0.6, 1.4];
      const Z = [[0.18, 0.36, [[-0.82, -0.34, 0.05], [0.84, -0.72, 0.08], [1.4, 1.4, 0.14]]], [0.36, 0.56, [[-2.4, 0.62, 0.34], [0.64, 0.86, 0.22], [0.76, -0.42, 0.09]]], [0.56, 1.0, [[-2.5, 0.5, 0.3], [-1.45, 0.2, 0.26], [-1.1, -1.6, 0.34]]], [1.0, 1.22, [[-2.4, -0.42, 0.12], [0.2, -0.86, 0.26], [2.4, -1.0, 0.3]]], [1.22, 2.0, [[-2.5, -0.56, 0.1], [0.22, -0.84, 0.13], [0.95, 0.35, 0.12], [1.7, 1.6, 0.15]]]].find((q) => v >= q[0] && v < q[1]);
      if (Z) { const k = (v - Z[0]) / (Z[1] - Z[0]), g = Z[1] - Z[0]; this.zig.draw(Z[2].map(([a, b, w], i) => [a * (asp / 1.78) + 0.14 * k * (i ? 1 : -1), b + 0.07 * S(v * 6 + i), w * (1 + 0.2 * k)]), 0, Math.min(1.01, out((v - Z[0]) / Math.min(0.14, g * 0.5)) * 1.02)); }
      white = ez((v - 1.94) / 0.1);
    } else if (t < T.face) {                    // nothing but white, and somebody very small in it
      const v = t - T.far, r = ez((t - T.rush + 0.04) / 0.14), k = ez(v / 1.05); part(4, mix(-0.12, 0.6, r), mix(-0.35, -0.2, k), mix(2.5, 1.75, k) + 2.4 * r); U.tilt.value = -0.12 + 0.06 * v; rush(60, 1.7, 1, 1, 1.5); shot('h', W(A, 0, 0, 33 - v * 5).add(J(0.2)), W(A, 9 + v * 0.6 + r * 30, -3.2, 0), 40, 0.14 - 0.05 * v); white = Math.max(1 - ez(v / 0.5), r * 0.6); hemi = [0.95, 0.3, 0.5, 1.2]; key = [1, 0.35, 0.5, 1.2]; rim = [1, 0.6, 0.75, 4]; s.add(K.GLOW, 0, 0.5, 2, 0, 9, 10, 0xff3f78, 0.5); L.rad = (0.08 + 0.3 * r) * jit; L.dx = -0.3 * r * jit; L.glow = 0.8; L.vig = 0;
    } else if (t < T.them) {                    // right up in your face, then back, round, and the lightning gets into you
      const v = t - T.face, near = t < T.spin, q = ez((t - 10.68) / 0.3), g = out((t - T.spin) / 0.5), hd = near ? H : A; at = hd;
      if (near) shot('i', W(H, mix(-1.2 + v * 0.7, 0.05, q), mix(-0.9 + v * 0.35, 0.5, q), mix(3.1 + v * 0.4, 3.9, q) + 0.8 * ez((t - 11.02) / 0.2)).add(J(0.04, 0.01)), W(H, mix(-0.95 + v * 0.4, 0.05, q), mix(-0.3 + v * 0.1, -0.12, q), 0).add(J(0.03)), 56, mix(0.16 - v * 0.2, -0.06, q)); else { const o = 0.5 * S((t - T.spin) * 2.4); shot('j', W(A, S(o) * 8.4, 0.7 + 0.5 * g, Math.cos(o) * (5 + 4.2 * g)).add(J(0.1, t > T.volt ? 0.14 : 0.03)), W(A, 0, 0.1, 0), 56, 0.16 * S(v * 2.6)); }
      part(4, near ? mix(1.0 - v * 0.4, 0.1, q) : 0.02, near ? mix(-0.5, -0.25, q) : -0.22, near ? mix(0.85, 1.1, q) : 1.2 + 0.12 * g + 0.06 * S(t * 23)); U.tilt.value = near ? 0.1 - v * 0.15 : 0.1 * S(v * 2.6); rush(56, 1.7, 1, 1, 1.4); L.rad = 0.14 * jit; L.glow = 0.85; L.vig = 0.22; L.dx = (0.16 * (1 - ez(v / 0.12)) + 0.06 * on(t, 11.12, 11.26, 0.07)) * jit;
      white = 0.8 * (1 - ez(v / 0.08)); hemi = [0.62, 0.5, 0.72, 0.85]; key = [1, 0.84, 0.86, 1.5]; kd = near ? V(-0.5, 0.7, 1) : V(0.3, 1, 1); rim = [1, 0.35, 0.6, 7]; rd = V(0.9, 0.4, -0.9);
      if (near) { const e = on(t, 10.5, T.spin - 0.02, 0.1), hb = x.a.f.parts.geos.head.boundingBox, P2 = [-0.24, 0.24].map((ex) => { const p = x.a.f.j.head.localToWorld(V(ex, (hb.min.y + hb.max.y) / 2 + 0.06, hb.max.z + 0.05)).sub(H).applyAxisAngle(UP, -x.yaw); p.z += 0.3; return p; }), w = 0.85 + 0.2 * S(t * 19); if (e > 0.01) { const [a, b] = P2[0].x < P2[1].x ? P2 : [P2[1], P2[0]], an = Math.atan2(b.y - a.y, b.x - a.x); s.add(K.GLOW, a.x - 1.2 * e, a.y - 0.04, a.z, an, 4 * e, 0.2, PINK, 1); s.add(K.GLOW, b.x + 0.7 * e, b.y, b.z, an, 2.4 * e, 0.16, PINK, 1); s.add(K.GLEAM, a.x, a.y, a.z + 0.1, an, 1.25 * w * e, 1.25 * w * e, PINK, 1); s.add(K.GLEAM, b.x, b.y, b.z + 0.1, an, 1.05 * w * e, 1.05 * w * e, PINK, 1); } }
      else {
        fire(0, -3.1, -0.8, -PI / 2, 4.6, 2.4, 10); const e = ez((t - T.volt + 0.22) / 0.2), tk = Math.floor(t * 18); if (e > 0) { for (let i = 0; i < 13; i++) { const inb = i < 7, a = R(i, tk) * TAU, d = inb ? 0.2 + R(i, 3) * 1.1 : 2.8 + R(i, 4) * 1.6, y = S(a) * d + (inb ? -0.2 : 1.4); s.add(K.BOLT, Math.cos(a) * d * (inb ? 0.8 : 1.2), y, inb ? 1.6 : -0.4, a + (inb ? R(i, tk + 4) * 3 : 1.4), inb ? 2.4 : 4.6, inb ? 1.5 : 2.2, i % 3 ? 0x3a48ff : 0x9a6cff, e * (0.5 + 0.5 * R(i, tk + 7)), R(i, tk + 2)); } s.add(K.GLOW, 0, 0, -0.6, 0, 9, 9, 0x3a3cff, 0.55 * e); rim = [0.5, 0.5, 1, 9]; hemi = [0.45, 0.5, 0.95, 1]; }
      }
      white = Math.max(white, ez((t - T.them + 0.05) / 0.05) * 0.5);
    } else if (t < T.land) {                    // them. And they can see you coming
      const D = x.d.f.j.head.getWorldPosition(V()), v = t - T.them, k = ez(v / 0.13); D.y += 0.35; at = D; who = 2; part(2, mix(-1.2, 0.05, k), mix(0.05, -0.2, k)); U.dark.value = 1 - 0.6 * k; rush(60, 2, v < 0.05 ? 1 : 0, 1, 1.3); shot('k', W(D, 0.3 - 0.3 * k, mix(0.4, -0.9, k), -5.6 + 2 * k).add(J(0.05, 0.06)), W(D, mix(2.6, 0, k), mix(-0.3, -0.45, k), 0), 58, mix(-0.1, 0.05, k)); L.rad = 0.12 * jit; L.dx = 0.14 * (1 - k) * jit; L.glow = 1; white = Math.max(0.5 * (1 - ez(v / 0.08)), ez((v + 0.01) / 0.22)); hemi = [0.6, 0.65, 0.9, 1.1]; key = [1, 1, 1, 1.6]; kd = V(0.2, 0.6, -1); rim = [1, 0.5, 0.7, 5]; rd = V(-1, 0.4, 0.8);
    } else {                                    // back in the arena
      space = false; const v = t - T.land; shot('l', W(G, -1.6 + v * 1.2, 3.1 + 0.4 * v, -12.4 - v * 1.4).add(J(0.03, 0.5 * Math.exp(-v * 7))), W(G, 0, 3.5, 4).add(J(0, 0.12 * Math.exp(-v * 7))), 56 - 3 * ez(v / 0.5), 0.03 * (1 - v)); L = this.look = { glow: 0.35 + 0.5 * Math.exp(-v * 6), th: 0.72, rad: 0.5 * Math.exp(-v * 9) * jit, cy: -0.1, vig: 0.3, wash: (1 - ez(v / 0.3)) * (calm ? 0.4 : 0.85) };
    }
    L.glow *= 0.55; if (calm) { white *= 0.45; L.ink = 0; } if (t >= T.gone && t < T.land) white = 1;
    if (space) {
      const g = this.set; g.position.copy(at); g.rotation.y = x.yaw; this.blocks.m.visible = !!lay; if (lay) this.blocks.lay(lay); s.done(); this.white.set(white, ...wc); this.hemi.color.setRGB(hemi[0], hemi[1], hemi[2]); this.hemi.intensity = hemi[3]; for (const [l, q, d] of [[this.key, key, kd], [this.rim, rim, rd]]) { l.color.setRGB(q[0], q[1], q[2]); l.intensity = q[3]; l.position.copy(W(at, d.x * 10, d.y * 10, d.z * 10)); l.target.position.copy(at); l.target.updateMatrixWorld(); } this.see(x.a, who === 1); this.see(x.d, who === 2);
    }
    this.set.visible = space; this.space = space; c.camera.layers.mask = space ? 2 : this.mask;
  }
  see(e, yes) { e.f.root.traverse((o) => { if (yes) o.layers.enable(1); else o.layers.disable(1); }); }
  cut() { const x = this.x, c = this.c; if (!x) return; this.x = null; this.look = null; this.set.visible = false; this.space = false; c.camera.layers.mask = this.mask || 1; this.see(x.a, false); this.see(x.d, false); c.grade(0, 0, 60, { snap: true }); c.cine(null); c.hud(true); if (x.a === c.me) c.turn(x.yaw + Math.PI + 0.12); }

  // ---------- the hit, in the arena ----------
  boom(x, t) {
    const v = t - T.land, s = this.arena, k = this.ink, cam = this.c.camera; for (const q of [s, k]) { q.clear(); q.tick(t); } this.n = 3; if (v < 0 || v > 0.95) { s.done(); k.done(); return; }
    const p = V(x.a.pos.x, x.p.y + 2.5, x.a.pos.z), to = cam.position.clone().sub(p).normalize(), q = cam.quaternion, r = V(1, 0, 0).applyQuaternion(q), u = UP.clone().applyQuaternion(q), put = (a, d, f = 0) => V(p.x + (r.x * Math.cos(a) + u.x * S(a)) * d + to.x * f, p.y + (r.y * Math.cos(a) + u.y * S(a)) * d + to.y * f, p.z + (r.z * Math.cos(a) + u.z * S(a)) * d + to.z * f), hue = (w) => Math.round(c01(w) * 255) << 16; k.m.material.depthTest = this.x !== x;
    const f = 1 - ez((v - 0.17) / 0.17), pr = v / 0.38, b = v / 0.85, a = put(0, 0, 2.6);
    if (f > 0) { s.add(K.GLOW, p.x, p.y, p.z, 0, 40, 34, 0xff2a4c, 0.7 * f); k.add(K.INK, p.x, p.y, p.z, 0, 46, 46, hue(pr), f, 0.31); k.add(K.INK, p.x, p.y, p.z, 1.3, 30 + 30 * v, 30 + 30 * v, hue(pr * 0.8), f, 0.77); k.add(K.GLEAM, p.x, p.y, p.z, 0, 30 * (1 - v * 2.2), 36 * (1 - v * 2.2), 0xff5a7a, c01(1 - v * 2.2)); }
    if (b < 1) { const z = 6.6 + 2.2 * out(b); k.add(K.BALL, a.x, a.y, a.z, v * 0.8, z, z, hue(b * 1.05), 1 - ez((b - 0.8) / 0.2), 0.4); k.add(K.BALL, a.x, a.y + 0.3, a.z, 2 - v, z * 0.8, z * 0.8, hue(b * 1.25), 1 - ez((b - 0.6) / 0.2), 0.9); }
    for (let i = 0; i < 9; i++) { const e = fr(S(i * 12.7) * 437.5), l = c01((v - 0.1 - e * 0.15) / 0.65); if (l <= 0 || l >= 1) continue; const d = put(i / 9 * TAU + e * 2 + l * 0.7, 3 + l * (4 + 4 * e), 1); s.add(K.LEAF, d.x, d.y + l * 1.5, d.z, i * 2 + l * 4, 1.7 * (1 - l), 1.1 * (1 - l), 0xff2342, 1, e); }
    s.done(); k.done();
  }
}

// ---------- what everybody sees ----------
const DUST = [0xffffff, 0x9fd4ff, 0x4a8bff], RED = [0xff2342, 0xff7a90, 0xffffff];
export function play(x, c, t) {
  const M = c.combo, A = x.a, me = A === c.me; if (!x.go) { x.go = true; M.ready(); } if (A.remote && A.emoteId === COMBO.id) A.emT = t; if (A.f.cur) for (const k of CUTS) if (k && x.once('cut' + k, k)) COMBO.pose(A.f.cur, t);      // where the film cuts, the body is in its new place at once
  if (me && c.room() && !x.skip && t > 2.75) { x.skip = true; const d = T.volt + 0.2 - t; x.t += d; t += d; if (A.emote) A.emote.t += d; }          // trying it on in the shop: straight to the landing
  const hi = V(A.pos.x, x.p.y + COMBO.sky, A.pos.z);
  // a kick, and then a ball of light in your hand
  if (t > 0.68 && t < 1 && x.every('kk', 0.016)) c.show.emit('star', A.f.j.legL.localToWorld(V(0, -2, 0.3)), { n: 2, s: 1, box: 0.4, v: 7, life: 0.35, c: [0xffffff, 0x3d8bff, 0x1a4dff] });
  if (t > 1 && t < T.hit && x.every('o', 0.03)) { const h = A.f.hand.R.getWorldPosition(V()); c.show.emit('dot', h, { s: 1 + (t - 1) * 2.6, box: 0.1, life: 0.14, grow: 1.3, c: [0xffffff, 0x8a5cff, 0xb79cff] }); if (x.every('o2', 0.05)) c.show.emit('star', h, { n: 2, s: 0.6, box: 1.6, v: 3, life: 0.3, c: [0xffffff, 0x8a5cff] }); }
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
