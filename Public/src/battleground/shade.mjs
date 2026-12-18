// Shadow Oath: the finisher that keeps the one you knocked out. Their shadow gets up with a blade made of crystal and fights
// for you until you're knocked out yourself.
//   Shades = every shadow in the game, yours and everybody else's: how they follow, fight, throw, call copies and fall apart
// How it looks (the galaxy in it, the cape, the cuts, black holes) is in shade-fx.mjs.
//   ShadeBar = the three buttons you get while you have one. What you see while it's made (the film) is in shade-film.mjs
// Who decides what: your game decides what your shadow does and tells the others. Whoever it swings at checks on their own
// screen if it reached them, the same way they look after their own health.
import * as THREE from '/vendor/three/three.module.min.js';
import { OathFX, skin } from './shade-fx.mjs?v=1';
import { Film } from './shade-film.mjs?v=2';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0), S = Math.sin, TAU = Math.PI * 2, c01 = (v) => v < 0 ? 0 : v > 1 ? 1 : v, ez = (v) => { v = c01(v); return v * v * (3 - 2 * v); }, rnd = (a, b) => a + Math.random() * (b - a), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const arm = (A, x, y, z, b) => { A.x = x; A.y = y; A.z = z; A.b = b; }, flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export const OATH = { id: 'f_shade', cut: 2, copyCut: 1, sword: 5, every: 1.2, copies: 3, stay: 11, reach: 5.2, seek: 120, throwCd: 8, callCd: 45, bonus: 10 };
const SMOKE = [0x2436ff, 0x6a2cff, 0xb04cff, 0x2a9cff], DARK = [0x05060f, 0x0a0d24, 0x1a1040], STAR = [0xffffff, 0x8fe9ff, 0xff9cf0, 0xb79cff], ICE = 0x46dcff;

// ---------- poses ----------
const KNEEL = (P, k, t) => {
  const b = S(t * 1.9) * 0.02; P.bob = -1.5 * k; P.legL.x = -1.5 * k; P.legL.b = 1.55 * k; P.legR.x = 0.12 * k; P.legR.b = 1.6 * k; P.legL.py = P.legR.py = 0.11 * k;
  P.torso.x = (0.5 + b) * k; P.head.x = (0.5 - b) * k; arm(P.armL, -0.95 * k, 0, 0.12 * k, 0.75 * k); arm(P.armR, -0.45 * k, 0, -0.28 * k, 0.12 * k);
};
const CUT = [(P, t) => {          // down from over the shoulder
  const w = ez(t / 0.16) * (1 - ez((t - 0.18) / 0.07)), h = ez((t - 0.18) / 0.08), o = 1 - ez((t - 0.42) / 0.16);
  arm(P.armR, (-2.8 * w - 0.35 * h) * o, 0, (-0.55 * w + 0.55 * h) * o, (0.7 * w + 0.1) * o); arm(P.armL, 0.4 * o, 0, 0.5 * o, 0.8 * o); P.torso.y = (-0.55 * w + 0.6 * h) * o; P.torso.x = (-0.12 * w + 0.42 * h) * o; P.legL.x = -0.6 * o; P.legL.b = 0.5 * o; P.legR.x = 0.5 * o; P.bob = -0.35 * o;
}, (P, t) => {                    // across
  const w = ez(t / 0.16) * (1 - ez((t - 0.18) / 0.07)), h = ez((t - 0.18) / 0.08), o = 1 - ez((t - 0.42) / 0.16);
  arm(P.armR, (-1.35 * w - 1.5 * h) * o, 0, (1.15 * w - 1.25 * h) * o, 0.6 * w * o); arm(P.armL, 0.3 * o, 0, 0.4 * o, o); P.torso.y = (0.75 * w - 0.75 * h) * o; P.torso.x = 0.15 * o; P.legL.x = -0.4 * o; P.legL.b = 0.5 * o; P.legR.x = 0.45 * o; P.bob = -0.3 * o;
}, (P, t) => {                    // all the way round, sword arm straight out (the body turns in step)
  const k = ez(t / 0.1) * (1 - ez((t - 0.46) / 0.16)); arm(P.armR, -0.15 * k, 0, -1.5 * k, 0.05); arm(P.armL, 0.2 * k, 0, 1.1 * k, 0.5 * k); P.torso.x = 0.28 * k; P.torso.y = -0.3 * k; P.head.x = -0.2 * k; P.legL.x = -0.85 * k; P.legL.b = 1.0 * k; P.legR.x = 0.35 * k; P.legR.b = 0.5 * k; P.bob = -0.7 * k;
}, (P, t) => {                    // gone, and then down on them from above with both hands
  const w = 1 - ez((t - 0.13) / 0.07), h = ez((t - 0.13) / 0.07), o = 1 - ez((t - 0.46) / 0.18); for (const [A, q] of [[P.armR, 1], [P.armL, -1]]) arm(A, (-3 * w - 0.7 * h) * o, 0, 0.14 * q * o, 0.45 * w * o);
  P.torso.x = (-0.35 * w + 0.75 * h) * o; P.head.x = (0.3 * w - 0.2 * h) * o; P.legL.x = (-0.9 * w - 1.1 * h) * o; P.legL.b = (1.5 * w + 1.3 * h) * o; P.legR.x = (0.3 * w + 0.25 * h) * o; P.legR.b = (1.3 * w + 1.1 * h) * o; P.bob = -1 * h * o;
}];
const HURL = (P, t) => {
  const w = ez(t / 0.26) * (1 - ez((t - 0.3) / 0.08)), h = ez((t - 0.3) / 0.09), o = 1 - ez((t - 0.6) / 0.2);
  arm(P.armR, (-2.6 * w - 1.25 * h) * o, 0, (-0.7 * w + 0.2 * h) * o, 1.1 * w * o); arm(P.armL, (-1.2 * w + 0.5 * h) * o, 0, 0.35 * o, 0.3 * o); P.torso.y = (-0.8 * w + 0.7 * h) * o; P.torso.x = (-0.2 * w + 0.35 * h) * o; P.legL.x = -0.7 * o; P.legL.b = 0.4 * o; P.legR.x = 0.55 * o; P.bob = -0.35 * o;
};
const CALL = (P, t) => {          // the blade goes up, then into the floor
  const u = ez(t / 0.35) * (1 - ez((t - 0.5) / 0.1)), d = ez((t - 0.5) / 0.1) * (1 - ez((t - 1.15) / 0.25));
  arm(P.armR, -3 * u - 0.75 * d, 0, 0.12 * d, 0.1 * u + 0.25 * d); arm(P.armL, -3 * u - 0.75 * d, 0, -0.12 * d, 0.1 * u + 0.25 * d); P.torso.x = -0.15 * u + 0.55 * d; P.head.x = -0.35 * u + 0.1 * d; P.legL.x = -0.75 * d; P.legL.b = 0.9 * d; P.legR.x = 0.5 * d; P.legR.b = 0.4 * d; P.bob = -0.6 * d;
};
const TORN = (P, t) => {
  const k = ez(t / 0.22), w = S(t * 40) * 0.06; arm(P.armL, 0.35 * k, 0, (1.35 + w) * k, 0.2); arm(P.armR, 0.35 * k, 0, (-1.35 + w) * k, 0.2);
  P.torso.x = -0.45 * k; P.head.x = -0.75 * k; P.head.z = w; P.legL.x = 0.25 * k; P.legR.x = 0.1 * k; P.legL.b = 0.5 * k; P.legR.b = 0.3 * k;
};
// where each one stands next to you (left, ahead), and which side of somebody it goes for
const BESIDE = [[-3.5, -1.6], [3.6, -2], [-6.4, -4], [6.4, -4.2]], ROUND = [0.5, -0.9, 2.1, -2.2], TELL = { cut: 'c', hurl: 't', call: 's' };

// ---------- what a shadow is made of ----------
const HIDDEN = new THREE.MeshBasicMaterial({ visible: false }), EDGE = new THREE.LineBasicMaterial({ color: 0x8b8cff });

const nameOf = (d) => String(d.name || (d.remote ? 'Player' : 'Dummy')).slice(0, 18);
class Shade {
  // n = 0 the real one, 1 to 3 = a copy it called
  constructor(st, owner, spec, n, pos, yaw) {
    const b = st.body(spec); Object.assign(this, { st, owner, spec, n, b, f: b.f, u: b.u, pos: pos.clone(), vel: V(), yaw, vy: yaw, doing: 'rise', done: false, t: 0, T: null, go: null, cd: n * 0.35, kn: 1, rest: 0, em: 0, life: n ? OATH.stay : Infinity, dead: false, alt: 3, gust: 0, turn: 0, lift: 0, gh: 0, quick: n > 0, lag: 0, sw: -0.2, serial: 0, demo: false, heard: {} });
    this.sword = b.sword; this.sword.visible = false; this.sword.scale.setScalar(1); this.u.wind.value = this.u.halo.value = this.u.aura.value = 0; this.u.gone.value = 1; this.u.hot.value = 1; b.f.root.visible = true; b.f.root.scale.setScalar(1); b.f.spin.rotation.set(0, 0, 0);
  }
  is(s) { return this.doing === s; }
  act(s) { this.doing = s; this.t = 0; this.done = false; }
  hand() { return this.f.hand.R.getWorldPosition(V()); }
  die(quick) { if (this.is('die')) return; this.act('die'); this.quick = !!quick; this.go = null; const c = this.st.c, p = this.pos; if (quick) { const m = this.st.of(this.owner), to = m && m !== this ? V(m.pos.x - p.x, m.pos.y - p.y + 0.5, m.pos.z - p.z) : UP; for (let i = 0; i < 4; i++) c.awk.streak(V(p.x, p.y + 1 + i * 1.3, p.z), to, 9, 0.3, 0.35, i % 2 ? 0xc77dff : 0x7fe9ff); return; }
    this.st.fx.hole(V(p.x, p.y + 11.5, p.z), 7, 2); this.st.fx.disk(p, 8, 1.8, { open: 0.3 }); c.say('rise', 0.9, 0.6, this.pos); c.say('crack', 0.6, 0.8, this.pos); c.mfx.shock(this.pos, 10, 0.45, 0x5a3cff); }
  step(dt) {
    const o = this.owner; this.t += dt; this.cd -= dt; this.lag -= dt; this.u.t.value += dt; this.u.hot.value *= Math.exp(-dt * 3); let pose = null;
    if (this.is('die')) return this.stepDie(dt);
    if (this.is('rise')) this.stepRise();
    else if (this.is('cut')) {
      const A = this.alt, t = this.t; pose = (P) => CUT[A](P, t); if (A === 3 && !this.went) { this.went = true; this.behind(); } this.lift = A === 3 ? 7 * (1 - c01(t / 0.2) ** 2) : 0; this.turn = A === 2 ? -TAU * ez((t - 0.06) / 0.34) : 0; this.face(dt, 18);
      if (t > 0.2 && !this.done) { this.done = true; this.gust = 1; this.land(); } if (t > (A > 1 ? 0.64 : 0.54)) { this.act('on'); this.went = false; this.turn = this.lift = 0; }
    } else if (this.is('hurl')) {
      pose = (P) => HURL(P, this.t * 0.64); this.face(dt, 18); if (this.t < 0.48 && (this.gh -= dt) <= 0) { this.gh = 0.04; const a = rnd(0, TAU), r = rnd(3, 6), d = V(Math.cos(a) * r, rnd(-2, 3), S(a) * r), q = this.hand(); this.st.c.awk.streak(q.clone().add(d), d.negate(), 4, 0.16, 0.2, Math.random() < 0.5 ? ICE : 0xd07dff); }
      if (this.t > 0.48 && !this.done) { this.done = true; this.gust = 1.4; this.sword.visible = false; this.st.fling(this); }
      if (this.t > 1.15) { if (!this.sword.visible) { this.sword.visible = true; this.u.hot.value = 1; this.st.fx.burst(this.hand(), 5, 6, 0.7); } this.sword.scale.setScalar(0.01 + 0.99 * ez((this.t - 1.15) / 0.2)); } if (this.t > 1.35) { this.sword.scale.setScalar(1); this.act('on'); }
    } else if (this.is('call')) { pose = (P) => CALL(P, this.t); if (this.t < 0.56 && (this.gh -= dt) <= 0) { this.gh = 0.025; const a = rnd(0, TAU), r = rnd(2, 10); this.st.c.show.emit('star', V(this.pos.x + Math.cos(a) * r, this.pos.y + 0.3, this.pos.z + S(a) * r), { s: 0.8, up: 16, life: 0.5, box: 0, c: STAR }); } if (this.t > 0.56 && !this.done) { this.done = true; this.st.rising(this); } if (this.t > 1.4) this.act('on'); }
    this.move(dt, this.is('on'));
    // kneels by your side when nothing has happened for a while
    const go = Math.hypot(this.vel.x, this.vel.z), calm = this.is('on') && !this.T && go < 1 && Math.hypot(o.vel.x, o.vel.z) < 1 && !o.attack && !o.move; this.rest = calm ? this.rest + dt : 0;
    if (!this.is('rise')) { const low = this.rest > 5; this.kn += ((low ? 1 : 0) - this.kn) * (1 - Math.exp(-dt * (low ? 5 : 11))); } if (!pose && this.kn > 0.02) pose = (P) => KNEEL(P, this.kn, this.u.t.value);
    const to = this.is('on') ? this.kn > 0.3 ? -0.1 : go > 8 ? 0.9 : -0.35 : this.is('cut') ? -1.15 : this.is('hurl') ? -1.5 : this.is('call') ? this.t > 0.5 ? -0.1 : -2.6 : -0.2; this.sw += (to - this.sw) * (1 - Math.exp(-dt * 20)); this.sword.rotation.x = this.sw;
    this.paint(dt, pose); this.smoke(dt); this.st.fx.wear(this, dt); if (this.n && (this.life -= dt) <= 0 && this.is('on')) this.die(true);
  }
  // up out of the floor on one knee, then it stands and the blade comes to its hand
  stepRise() {
    const c = this.st.c, q = this.quick, A = q ? 0.35 : 1.1, B = q ? 0.35 : 0.6, s = ez((this.t - A * 0.8) / 0.3); this.u.gone.value = 1 - c01(this.t / (q ? 0.45 : 0.6)); this.kn = 1 - ez((this.t - A) / B); this.sword.visible = s > 0.01; this.sword.scale.setScalar(Math.max(0.01, s));
    if (this.sword.visible && !this.done) { this.done = true; const p = this.hand(); this.gust = q ? 0.4 : 1.2; c.say('clank', q ? 0.3 : 0.7, 1.5, this.pos); this.u.hot.value = q ? 1 : 2; if (q) c.show.emit('star', p, { n: 5, s: 1, v: 6, life: 0.4, c: STAR }); else { const h = V(this.pos.x, this.pos.y + 4.6, this.pos.z); this.st.fx.burst(p, 14, 14, 1); c.mfx.spin.wave(h, V(S(this.yaw), 0, Math.cos(this.yaw)), 0.6, 8, 0.45, 0xb79cff, { thick: 0.12 }); c.mfx.spin.wave(h, UP, 0.6, 9, 0.4, ICE, { thick: 0.14 }); c.gfx.flare(h, 7, 0xbfeaff, 0.5); c.say('charge', 0.6, 1.4, this.pos); } }
    if (this.t > A + B) this.act('on');
  }
  face(dt, k) { const T = this.T; if (T) this.yaw += wrap(Math.atan2(T.pos.x - this.pos.x, T.pos.z - this.pos.z) - this.yaw) * (1 - Math.exp(-dt * k)); }
  // where it wants to be: next to you, or next to whoever it's fighting
  move(dt, run) {
    const c = this.st.c, o = this.owner, p = this.pos, T = this.T; let vx = 0, vz = 0;
    if (run) {
      let x, z; const s = S(o.yaw), k = Math.cos(o.yaw);
      if (T) { const a = Math.atan2(p.x - T.pos.x, p.z - T.pos.z), want = Math.atan2(T.pos.x - o.pos.x, T.pos.z - o.pos.z) + ROUND[this.n], b = a + Math.max(-0.7, Math.min(0.7, wrap(want - a))); x = T.pos.x + S(b) * 3.7; z = T.pos.z + Math.cos(b) * 3.7; }
      else { const [ox, oz] = BESIDE[this.n]; x = o.pos.x + k * ox + s * oz; z = o.pos.z - s * ox + k * oz; }
      const dx = x - p.x, dz = z - p.z, r = Math.hypot(dx, dz), v = r < 0.35 ? 0 : Math.min(T ? 33 : Math.max(17, Math.hypot(o.vel.x, o.vel.z) * 1.25), r * 5.5); if (r > 0.01) { vx = dx / r * v; vz = dz / r * v; }
      if (r > (T ? 90 : 62)) this.blink(x, z);
      if (T) this.face(dt, 12); else this.yaw += wrap((v > 4 ? Math.atan2(dx, dz) : o.yaw) - this.yaw) * (1 - Math.exp(-dt * 10));
    } else if (this.is('cut') && T && this.t < 0.2) { const dx = T.pos.x - p.x, dz = T.pos.z - p.z, r = Math.hypot(dx, dz) || 1, v = Math.min(40, Math.max(0, r - 3.2) * 9); vx = dx / r * v; vz = dz / r * v; }
    const a = 1 - Math.exp(-dt * 11); this.vel.x += (vx - this.vel.x) * a; this.vel.z += (vz - this.vel.z) * a; p.x += this.vel.x * dt; p.z += this.vel.z * dt; c.collide(p);
    const g = c.ground(p.x, p.z); p.y = p.y < g || p.y - g < 1.2 ? g : Math.max(g, p.y - 34 * dt);
    for (const s of this.st.all) if (s !== this && s.owner === o && !s.is('die')) { const dx = p.x - s.pos.x, dz = p.z - s.pos.z, r = Math.hypot(dx, dz); if (r < 2.4 && r > 0.01) { const k = (2.4 - r) / r * 0.3; p.x += dx * k; p.z += dz * k; } }
  }
  // round the back of whoever it's fighting
  behind() { const T = this.T; if (!T) return; const dx = T.pos.x - this.pos.x, dz = T.pos.z - this.pos.z, r = Math.hypot(dx, dz) || 1, q = V(T.pos.x + dx / r * 3, 0, T.pos.z + dz / r * 3); this.st.c.collide(q); this.blink(q.x, q.z); this.yaw = this.vy = Math.atan2(-dx, -dz); }
  blink(x, z) {
    const c = this.st.c, p0 = this.pos.clone(); if (!c.low) c.mfx.spin.ghost(this.f, 0.4, 0x8a4cff, 0.8); c.awk.streak(p0.setY(p0.y + 3), V(x - p0.x, 0, z - p0.z), Math.min(26, Math.hypot(x - p0.x, z - p0.z)), 0.6, 0.28, 0x9fe4ff); c.show.emit('puff', V(this.pos.x, this.pos.y + 2.5, this.pos.z), { n: 8, s: 2.4, box: 1.2, v: 4, life: 0.6, a: 0.8, c: DARK });
    this.pos.set(x, c.ground(x, z), z); this.vel.set(0, 0, 0); this.u.hot.value = 1.5; c.show.emit('puff', V(x, this.pos.y + 2, z), { n: 12, add: 0.8, a: 0.7, s: 1.6, box: 1.2, up: 5, life: 0.5, c: SMOKE });
  }
  paint(dt, pose) {
    const f = this.f, r = f.root; r.position.copy(this.pos); this.vy += wrap(this.yaw - this.vy) * (1 - Math.exp(-dt * 30)); r.rotation.y = this.vy; r.position.y += this.lift; this.u.y0.value = this.pos.y; this.u.o.value.set(this.pos.x, this.pos.y + 3.7 - 1.3 * this.kn + this.lift, this.pos.z);
    f.update(dt, { speed: pose ? 0 : Math.hypot(this.vel.x, this.vel.z), rel: wrap(Math.atan2(this.vel.x, this.vel.z) - this.vy), lie: 0, grounded: true, vy: 0, attack: null, block: false, dash: false, dashU: 0, stance: !!this.T, override: pose, emote: false, hurt: 0 }); f.spin.rotation.y = this.turn;
  }
  smoke(dt) {
    const c = this.st.c; if (dt <= 0 || (this.em -= dt) > 0) return; const far = flat(c.me.pos, this.pos); if (far > 110) { this.em = 0.5; return; } this.em = (c.low ? 0.16 : 0.06) * (this.n ? 2 : 1) * (far > 45 ? 2 : 1);
    const a = rnd(0, TAU), p = V(this.pos.x + Math.cos(a) * 1.05, this.pos.y + Math.max(0.3, rnd(0.4, 5) - this.kn * 1.4), this.pos.z + S(a) * 1.05), back = { x: -this.vel.x * 0.12, y: 0, z: -this.vel.z * 0.12 };
    c.show.emit('puff', p, { s: 1.7, box: 0.25, up: 3.6, life: 0.55, grow: 0.5, a: 0.42, add: 0.8, c: SMOKE, dir: back }); if (Math.random() < 0.5) c.show.emit('puff', p, { s: 1.5, box: 0.3, up: 2.2, life: 0.7, grow: 1.6, a: 0.4, c: DARK, dir: back }); if (Math.random() < 0.6) c.show.emit('star', p, { s: 0.55, box: 0.6, up: 1.6, life: 0.7, sway: 1.5, spin: 2, c: STAR, dir: back });
    if (!this.n && !c.low && far < 60 && Math.hypot(this.vel.x, this.vel.z) > 17 && (this.gh -= 0.06) <= 0) { this.gh = 0.12; c.mfx.spin.ghost(this.f, 0.32, 0x6a3cff, 0.55); }
  }
  land() {
    const c = this.st.c, T = this.T, F = this.st.fx, A = this.alt, y = this.yaw, big = !this.n, k = big ? 1 : 0.72, fx = S(y), fz = Math.cos(y), at = (f, h) => V(this.pos.x + fx * f, this.pos.y + h, this.pos.z + fz * f), near = T && flat(T.pos, this.pos) < OATH.reach, hit = near ? V(T.pos.x, T.pos.y + 3, T.pos.z) : at(3.5, 3);
    if (A === 0) F.arc(at(0.4, 3.2), y, 0.5, 6.6 * k, 0.36); else if (A === 1) F.arc(at(0, 3.3), y, 1.3, 7.2 * k, 0.36, true);
    else if (A === 2) { F.arc(at(0, 2.8), y, 1.45, 8 * k, 0.42, true); F.arc(at(0, 3.5), y + Math.PI, 1.68, 8 * k, 0.42, true); if (big) { c.mfx.spin.wave(at(0, 3), UP, 2, 10, 0.4, 0xb04cff, { thick: 0.12 }); c.show.ring('star', at(0, 2.6), { n: 16, out: 17, s: 0.8, life: 0.45, drag: 3, c: STAR }); } }
    else { F.arc(at(1, 3.2), y, 0.72, 8.6 * k, 0.45); F.arc(at(1, 3.2), y, -0.72, 8.6 * k, 0.45, true); c.mfx.spin.wave(at(2.5, 0.4), UP, 1, 11 * k, 0.4, 0xb04cff, { thick: 0.14 }); c.shake(0.28 * k, this.pos); c.say('slam', 0.6 * k, 1.1, this.pos); if (big) { c.fx.cracks(at(2.5, 0), 0.9); c.fx.big.dust(at(2.5, 0), 6, 1.6, 12, 3); if (near) F.nova(hit, 2.5); else F.disk(at(2.5, 0), 6, 0.9, { open: 0.15 }); } }
    c.say('swing', 0.5, A === 2 ? 0.9 : 1.2, this.pos); if (near) { F.burst(hit, big ? 9 : 5, 12, 0.8); c.awk.streak(hit, V(fz * (A % 2 ? 1 : -1), A === 1 || A === 2 ? 0 : -1, -fx * (A % 2 ? 1 : -1)), 9 * k, 0.45, 0.18, 0xeaffff); if (big) c.gfx.flare(hit, 3.6, 0xcfeaff, 0.28); }
    if (near && Math.abs(T.pos.y - this.pos.y) < 5) this.st.strike(this, T, this.n ? OATH.copyCut : OATH.cut, false, this.pos);
  }
  // pulled out of the world: head back, off the floor, then drawn up into a thread while it comes apart
  stepDie(dt) {
    const c = this.st.c, r = this.f.root, t = this.t, Q = this.quick, D = Q ? 0.55 : 1.7, u = Q ? c01(t / D) : ez((t - 0.55) / 1.05), k = Q ? 0 : u; this.u.hot.value = 1.2; this.u.gone.value = Q ? u : c01((t - 0.75) / 0.85);
    this.paint(dt, (P) => TORN(P, t)); r.position.y += Q ? u * 0.6 : 1.5 * ez(t / 0.5) + 5 * u * u; r.scale.set(1 - 0.82 * k, 1 + 1.5 * k, 1 - 0.82 * k); this.u.y0.value = r.position.y; r.position.x += S(t * 60) * 0.06 * (1 - u); this.f.spin.rotation.y = k * 9; this.u.o.value.set(r.position.x, r.position.y + 3.7, r.position.z); this.st.fx.wear(this, dt);
    if (this.sword.visible && t > (Q ? 0.02 : 0.2)) { const p = this.hand(); this.sword.visible = false; c.show.emit('bit', p, { n: Q ? 5 : 16, s: 0.4, box: 0.8, v: 6, up: 3, g: 16, spin: 9, life: 1, add: 0.6, c: [ICE, 0xffffff, 0x1c7cff] }); c.say('crack', Q ? 0.25 : 0.6, 1.7, this.pos); }
    if ((this.em -= dt) <= 0) {
      this.em = c.low ? 0.07 : 0.03; const a = t * 13 + rnd(-0.4, 0.4), q = 2.6 * (1 - u * 0.8), p = V(this.pos.x + Math.cos(a) * q, this.pos.y + 0.6 + t * 2.5, this.pos.z + S(a) * q); c.show.emit('puff', p, { s: 2, up: 10, life: 0.55, grow: 0.5, a: 0.6, add: 0.8, c: SMOKE }); c.show.emit('puff', p, { s: 2, up: 8, life: 0.8, grow: 1.4, a: 0.6, c: DARK });
      if (!Q && t > 0.5) c.awk.streak(V(this.pos.x + rnd(-1, 1), this.pos.y + rnd(1, 6), this.pos.z + rnd(-1, 1)), UP, 7, 0.2, 0.22, Math.random() < 0.5 ? 0x5a3cff : 0x9fd8ff);
    }
    if (!Q && t > 1.5 && !this.done) { this.done = true; const p = V(this.pos.x, this.pos.y + 11.5, this.pos.z); c.gfx.boom(p, 3, 0.6, 1); this.st.fx.burst(p, 30, 24, 1.3); c.gfx.flare(p, 12, 0xdfeaff, 0.5); for (const n of [UP, V(1, 0.3, 0), V(0, 0.3, 1)]) c.mfx.spin.wave(p, n, 0.6, 12, 0.5, 0xa97cff, { thick: 0.12 }); c.shake(0.3, this.pos); c.say('rise', 0.6, 1.5, this.pos); }
    if (t > D) this.dead = true;
  }
  free() { this.sword.visible = false; this.st.fx.off(this.b); this.f.root.visible = false; this.f.root.scale.setScalar(1); this.f.spin.rotation.y = 0; this.st.pool.push(this.b); }
}

export class Shades {
  // c = the finishers' helpers (scene, show, mfx, awk, fx, low, say, shake, ground, bolt, here) and: me, collide(p), makeBody(), dress(body, spec), gear(d),
  //     busy(d) = can't be hit now, hit(d, dmg, x, z, big), hurt(by, h, from), send(m), changed(), mark() = who you're fighting, look(far) = who you're looking at,
  //     away() = in the menu, toast(a, b). The film wants a few more: see shade-film.mjs
  constructor(c) { this.c = c; this.all = []; this.pool = []; this.blades = []; this.order = 'with'; this.prey = null; this.cd = { hurl: 0, call: 0 }; this.serial = 0; this.last = null; this.wait = new Map(); this.fx = new OathFX(c); this.racks = []; this.film = new Film(c, OATH.id); }
  of(o) { return this.all.find((s) => s.owner === o && !s.n && !s.demo && !s.dead && !s.is('die')) || null; }
  get mine() { return this.of(this.c.me); }
  crew(o) { return this.all.filter((s) => s.owner === o && !s.dead && !s.is('die')); }
  // what the others need to know about yours
  info() { const m = this.mine; return m ? { i: m.serial, c: m.spec.who, g: m.spec.gear, k: m.spec.col, n: m.spec.name } : undefined; }
  specOf(d) { return { who: d.f.who || '', gear: { ...(this.c.gear(d) || {}) }, col: d.f.mats.map((m) => m.color.getHex()), name: nameOf(d) }; }

  // a fighter to dress up, black all over. They're kept for the next one
  body(spec, fresh) {
    let b = fresh ? null : this.pool.pop(); if (!b) { b = this.c.makeBody(); b.u = { t: { value: rnd(0, 50) }, gone: { value: 0 }, y0: { value: 0 }, hot: { value: 0 }, o: { value: V() }, wind: { value: 0 }, halo: { value: 0 }, aura: { value: 0 } }; b.eye = new THREE.MeshBasicMaterial({ color: 0x9fe6ff }); b.skins = new Map(); this.fx.fit(b); this.c.scene.add(b.f.root); }
    const f = b.f, own = new Set(b.skins.values()); this.c.dress(b, spec); f.auraTarget = f.auraRest = 0; f.wild = f.gal = false;
    f.root.traverse((m) => {
      if (m.userData.oath) return;
      if (m.isLine) { m.material = this.c.low ? HIDDEN : EDGE; return; } if (!m.isMesh || own.has(m.material)) return; if (f.eyes.includes(m)) { m.material = b.eye; m.scale.set(1.5, 0.85, 1); return; }
      const k = m.material; if (k === HIDDEN || k.transparent || k.isShaderMaterial) { m.material = HIDDEN; return; }
      const l = k.color ? Math.round((k.color.r + k.color.g + k.color.b) * 2.6) / 8 : 0.2; if (!b.skins.has(l)) b.skins.set(l, skin(b.u, l, this.c.low)); m.material = b.skins.get(l); own.add(m.material);
    }); return b;
  }
  // get one ready while there's time, so it doesn't hitch when it stands up
  warm() { const first = this.fx.make(); if (!this.pool.length) { const b = this.body({ who: '', gear: {}, col: null }); b.f.root.visible = false; this.pool.push(b); } if (first && this.c.prep) this.c.prep(); }
  // the three it can call, made one at a time while you're watching the film
  extra() { if (this.pool.length < OATH.copies + 1) { const b = this.body({ who: '', gear: {}, col: null }, true); b.f.root.visible = false; this.pool.push(b); } }
  // everything it needs, before you use it for the first time
  ready() { this.film.make(); this.warm(); }
  raise(o, spec, pos, yaw, x = {}) {
    const me = o === this.c.me; for (const s of this.crew(o)) s.die(true); if (!me && (this.all.length > 20 || this.all.filter((s) => !s.n).length >= (this.c.low ? 5 : 9))) return null;
    const s = new Shade(this, o, spec, 0, pos, yaw); s.demo = !!x.demo; s.serial = x.i || 0; if (x.quick) s.quick = true; this.all.push(s); if (!x.quick) this.fx.disk(pos, 10, 3, { open: 0.5 }); if (!me || s.demo) return s;
    s.serial = ++this.serial; this.order = 'with'; this.prey = null; this.cd.hurl = 1; this.cd.call = 4; this.c.changed(); this.c.toast(spec.name + '\'s shadow is yours', 'It fights next to you until you are knocked out'); return s;
  }
  // what another player's game says about theirs
  claim(o, h) {
    this.wait.delete(o); const m = this.of(o), i = h && typeof h === 'object' ? Math.max(0, Math.min(9999, h.i | 0)) : 0; if (!i) { if (m && m.serial) for (const s of this.crew(o)) s.die(s.n > 0); return; } if (o.ko > 0) return; if (m && (m.serial === i || !m.serial)) { m.serial = i; return; }
    if (performance.now() - (o.oathAt || -1e9) < 5600) { this.wait.set(o, h); return; }      // you're still watching them do it
    this.raise(o, { who: String(h.c || ''), gear: h.g && typeof h.g === 'object' ? h.g : {}, col: Array.isArray(h.k) && h.k.length === 3 && h.k.every(Number.isInteger) ? h.k : null, name: String(h.n || 'Player').slice(0, 18) }, V(o.pos.x - 3, o.pos.y, o.pos.z), o.yaw, { i, quick: true });
  }
  // somebody left
  gone(o) { this.wait.delete(o); o.oathAt = 0; for (const s of this.all) { if (s.owner === o && o !== this.c.me) s.dead = true; if (s.T === o) s.T = null; if (s.go === o) s.go = null; } if (this.prey === o) this.back(true); }

  // ---------- orders ----------
  back(quiet) { if (this.order === 'with') return; this.order = 'with'; this.prey = null; this.tell('o', 0, null); if (!quiet) this.c.say('rustle', 0.6, 0.8); }
  command(k) {
    const c = this.c, m = this.mine; if (!m || c.me.ko > 0) return false;
    if (k === 'go') {
      if (this.order === 'go') { this.back(); return true; } const d = c.mark() || c.look(OATH.seek); if (!d) { c.toast('Nobody to send it after', 'Look at somebody, then press Z'); return false; }
      this.order = 'go'; this.prey = d; m.u.hot.value = 2; c.say('charge', 0.5, 1.5, m.pos); this.tell('o', 0, d); return true;
    }
    if (!m.is('on') || this.cd[k] > 0) return false;
    if (k === 'hurl') { const d = this.prey || c.mark() || c.look(75); if (!d || flat(d.pos, m.pos) > 85) { c.toast('Nobody to throw at', 'Look at somebody, then press H'); return false; } this.cd.hurl = OATH.throwCd; this.start(m, 'hurl', d); return true; }
    if (k === 'call') { this.cd.call = OATH.callCd; this.start(m, 'call', this.prey || c.mark()); return true; } return false;
  }
  start(s, what, T) { if (T) s.T = T; s.act(what); if (what === 'cut') { s.alt = (s.alt + 1) % 4; s.went = false; } if (what === 'hurl' && s.T) this.rack(s); if (what === 'call') { this.fx.disk(s.pos, 17, 2.8, { open: 0.6 }); this.fx.hole(V(s.pos.x + S(s.yaw) * 13, s.pos.y + 15, s.pos.z + Math.cos(s.yaw) * 13), 11, 2.6); this.c.say('rumble', 0.7, 1.1, s.pos); } if (what === 'hurl') this.c.say('charge', 0.4, 1.8, s.pos); if (s.owner === this.c.me && !s.demo) this.tell(TELL[what], s.n, T, s.pos); }
  tell(a, n, T, p) { this.c.send({ k: 'sh', a, n, T: T && T.id || 0, ...(p ? { p: [Math.round(p.x * 10) / 10, Math.round(p.z * 10) / 10] } : {}) }); }
  // another player's shadow did something. T = who to, already looked up
  hear(o, e, T) {
    const s = this.crew(o).find((x) => x.n === (e.n | 0) && !x.demo); if (!s || T === o) return; if (e.a === 'o') { for (const x of this.crew(o)) { x.go = T; x.T = T; } return; }
    const gap = Object.hasOwn(GAPS, e.a) ? GAPS[e.a] : 0, now = performance.now(); if (!gap || s.heard[e.a] > now - gap || s.is('rise') || (e.a !== 's' && !T) || (e.a !== 'c' && s.n)) return; s.heard[e.a] = now;
    const p = e.p; if (Array.isArray(p) && Number.isFinite(p[0]) && Number.isFinite(p[1]) && Math.hypot(p[0] - o.pos.x, p[1] - o.pos.z) < 260 && Math.hypot(p[0] - s.pos.x, p[1] - s.pos.z) > 2) { s.pos.x = p[0]; s.pos.z = p[1]; }
    s.lag = 3; this.start(s, { c: 'cut', t: 'hurl', s: 'call' }[e.a], T);
  }

  // ---------- the two abilities ----------
  blade() { const l = this.racks; let g = l.pop(); if (!g) { g = new THREE.Group(); g.add(this.fx.sword(), this.fx.tail()); this.c.scene.add(g); } g.visible = true; g.children[1].visible = false; return g; }
  // four more swords light up behind it, and gates open along the way it's going to throw
  rack(s) {
    const T = s.T, c = this.c, n = c.low ? 2 : 4, d = V(T.pos.x - s.pos.x, T.pos.y - s.pos.y, T.pos.z - s.pos.z), r = d.length(); d.normalize(); for (let i = 0; i < 3; i++) { const k = 3.4 + i * 3.2; if (k < r - 2) this.fx.disk(V(s.pos.x + d.x * k, s.pos.y + 3.8 + d.y * k, s.pos.z + d.z * k), 3.4 - i * 0.6, 0.95 - i * 0.07, { n: d, gate: true, open: 0.22 + i * 0.1 }); }
    for (let i = 0; i < n; i++) this.blades.push({ g: this.blade(), d: d.clone(), p: V(), t: 0, s, T, em: 0, end: 0, wait: 0.54 + i * 0.07, side: i - (n - 1) / 2, age: 0 });
  }
  fling(s) {
    const T = s.T, c = this.c; if (!T) return; const p = V(s.pos.x + S(s.yaw) * 1.5, s.pos.y + 4, s.pos.z + Math.cos(s.yaw) * 1.5), g = this.blade(), to = V(T.pos.x, T.pos.y + 2.6, T.pos.z), k = to.distanceTo(p) / 95 * 0.6; g.scale.setScalar(1.45); g.children[1].visible = true; g.position.copy(p);
    to.x += T.vel.x * k; to.z += T.vel.z * k; const d = to.sub(p).normalize(); this.blades.push({ g, d, p, t: 0, s, T, em: 0, end: 0, wait: 0, main: true }); c.say('swingBig', 0.9, 1.2, p); c.say('rise', 0.5, 1.8, p); c.mfx.spin.wave(p.clone(), d, 0.6, 8, 0.32, ICE, { thick: 0.16 }); c.gfx.flare(p, 5, 0xdff6ff, 0.3); this.fx.burst(p, 10, 14, 0.9); c.mfx.shock(s.pos, 9, 0.35, 0x8a5cff); c.shake(0.2, s.pos);
  }
  stepBlades(dt) {
    const c = this.c; for (let i = this.blades.length - 1; i >= 0; i--) {
      const b = this.blades[i], T = b.T, p = b.p, drop = () => { this.blades.splice(i, 1); b.g.visible = false; this.racks.push(b.g); };
      if (b.wait > 0) {        // hanging in the air behind it
        const s = b.s; if (s.dead || s.is('die')) { drop(); continue; } b.wait -= dt; b.age += dt; const a = s.yaw, x = b.side * 2.1; p.set(s.pos.x + Math.cos(a) * x - S(a) * 1.5, s.pos.y + 7.4 - Math.abs(b.side) * 0.9, s.pos.z - S(a) * x - Math.cos(a) * 1.5); b.d.set(T.pos.x - p.x, T.pos.y + 2.6 - p.y, T.pos.z - p.z).normalize();
        b.g.position.copy(p); b.g.quaternion.setFromUnitVectors(V(0, -1, 0), b.d); b.g.scale.setScalar(0.01 + 0.74 * ez(b.age / 0.22)); if (b.wait <= 0) { b.g.children[1].visible = true; c.say('swing', 0.4, 1.5, p); c.mfx.spin.wave(p.clone(), b.d, 0.4, 3, 0.2, 0xc77dff, { thick: 0.2 }); } continue;
      }
      b.t += dt; if (b.end) { b.g.scale.setScalar(Math.max(0.01, 1.25 * c01(b.end * 5))); if ((b.end -= dt) <= 0) drop(); continue; }
      // leans a little towards them. Stepping aside at the last moment still works (the four behind it are only for show)
      const w = V(T.pos.x, T.pos.y + 2.6, T.pos.z).sub(p), r = w.length(); if ((r > 6 || !b.main) && !(T.ko > 0)) b.d.lerp(w.divideScalar(r || 1), 1 - Math.exp(-dt * (b.main ? 2.2 : 6))).normalize(); p.addScaledVector(b.d, 95 * dt); b.g.position.copy(p); b.g.quaternion.setFromUnitVectors(V(0, -1, 0), b.d); b.g.rotateY(b.t * (b.main ? 24 : 12));
      if ((b.em -= dt) <= 0) { b.em = b.main ? 0.016 : 0.04; c.show.emit('star', p, { s: b.main ? 1 : 0.6, box: 0.8, v: 2, life: 0.5, c: STAR }); if (b.main) c.show.emit('puff', p, { s: 2.2, life: 0.4, a: 0.55, add: 0.8, grow: 1.3, c: SMOKE }); }
      const floor = p.y < c.ground(p.x, p.z) + 0.3, near = !(T.ko > 0) && flat(T.pos, p) < 2.5 && Math.abs(T.pos.y + 2.6 - p.y) < 3.4; if (!near && !floor && b.t < 1.6) continue;
      if (near || floor) { const at = p.clone(), y = Math.atan2(b.d.x, b.d.z); if (b.main) { this.fx.nova(at, near ? 4.2 : 3); c.fx.big.spark(p.clone(), 5, ICE); c.say('crack', 0.9, 1.2, p); c.shake(0.3, p); if (!near) c.fx.cracks(p, 0.9); } else { this.fx.arc(at, y + rnd(-0.5, 0.5), rnd(-1.2, 1.2), 4, 0.28, Math.random() < 0.5); this.fx.burst(at, 5, 11, 0.7); c.gfx.boom(at, 1, 0.35, 1); c.say('hit', 0.4, 1.4, p); } }
      if (near && b.main) this.strike(b.s, T, OATH.sword, true, V(T.pos.x - b.d.x * 4, 0, T.pos.z - b.d.z * 4)); b.end = near ? 0.05 : 0.6;
    }
  }
  // the blade goes into the floor and three more climb out of it
  rising(s) {
    const c = this.c, p = s.pos, F = this.fx; for (let i = 0; i < (c.low ? 4 : 8); i++) { const a = rnd(0, TAU), r = rnd(7, 17), q = V(p.x + S(a) * r, 0, p.z + Math.cos(a) * r); q.y = c.ground(q.x, q.z); F.rock(q, 0.1 + i * 0.13); }
    F.burst(V(p.x, p.y + 1.5, p.z), 24, 26, 1.2); c.gfx.flare(V(p.x, p.y + 3, p.z), 9, 0xcfeaff, 0.45); for (const [n, k] of [[UP, 24], [V(1, 0.5, 0), 14], [V(0, 0.5, 1), 14]]) c.mfx.spin.wave(V(p.x, p.y + 2.5, p.z), n, 1, k, 0.55, 0xb04cff, { thick: 0.1 }); s.gust = 1.8; c.mfx.shock(p, 12, 0.45, ICE); c.fx.cracks(p, 1.1); c.fx.big.dust(p, 8, 2, 14, 3); c.awk.column(p, 2.6, 26, 0.5, 0x4a5cff); c.say('slam', 0.9, 0.8, p); c.say('rise', 0.9, 0.7, p); c.shake(0.4, p);
    for (const x of this.crew(s.owner)) if (x.n) x.die(true); if (this.all.length > 18) return;
    for (let i = 1; i <= OATH.copies; i++) {
      const a = s.yaw + Math.PI + (i - 2) * 1.25, q = V(p.x + S(a) * 5.5, 0, p.z + Math.cos(a) * 5.5); c.collide(q); q.y = c.ground(q.x, q.z); const k = new Shade(this, s.owner, c.low ? { ...s.spec, who: '', gear: {} } : s.spec, i, q, s.yaw); k.demo = s.demo; k.T = s.T; k.go = s.go; k.lag = s.lag; this.all.push(k);
      c.show.emit('puff', V(q.x, q.y + 0.5, q.z), { n: 7, s: 2.6, box: 1, up: 5, life: 0.8, a: 0.85, c: DARK }); c.show.emit('puff', V(q.x, q.y + 0.6, q.z), { n: 12, add: 0.8, a: 0.7, s: 1.9, box: 1.1, up: 9, life: 0.6, c: SMOKE }); c.mfx.shock(q, 6, 0.4, 0x5a3cff); F.disk(V(q.x, q.y + 3.3, q.z), 3.7, 1.15, { n: V(S(s.yaw), 0, Math.cos(s.yaw)), gate: true, open: 0.2 }); F.burst(V(q.x, q.y + 3, q.z), 8, 11, 0.8); if (!c.low) c.bolt(q, 26, 1.8);
    }
  }
  // a swing or a throw got there. Everybody looks after their own health, so on your screen only what hits you really counts
  strike(s, T, dmg, big, from) {
    const c = this.c; if (s.demo || T.ko > 0 || c.busy(T)) return; const dx = T.pos.x - from.x, dz = T.pos.z - from.z, r = Math.hypot(dx, dz) || 1, x = dx / r, z = dz / r;
    if (T === c.me) { if (s.owner !== c.me) c.hurt(s.owner, { d: dmg, x, z, p: big ? 16 : 3, l: 0, w: 0 }, V(from.x, 0, from.z)); return; }
    if (s.owner === c.me) { c.hit(T, dmg, x, z, big); this.last = { d: T, at: performance.now() }; } else { T.f.flash(); c.fx.big.spark(V(T.pos.x, T.pos.y + 3.2, T.pos.z), 2.4, ICE); }
  }
  // you got a KO. Was it your shadow that did it?
  gotKo(d) { const l = this.last; this.last = null; return !!l && l.d === d && performance.now() - l.at < 4000; }

  // ---------- every frame ----------
  think(s) {
    const c = this.c, o = s.owner, fine = (d) => !!d && d !== o && !(d.ko > 0) && c.here(d) && d.f.root.visible;
    if (o !== c.me) { const T = s.go || (s.lag > 0 ? s.T : null); s.T = fine(T) ? T : null; if (s.go && !s.T) s.go = null; return; }
    const hunt = this.order === 'go'; let T = hunt ? this.prey : c.mark(); if (T && (!fine(T) || flat(T.pos, o.pos) > (hunt ? 230 : 60))) { T = null; if (hunt) this.back(true); } if (s.is('on') || s.is('rise')) s.T = T;
    if (T && s.is('on') && s.cd <= 0 && !c.busy(T) && flat(T.pos, s.pos) < OATH.reach && Math.abs(T.pos.y - s.pos.y) < 4) { s.cd = OATH.every + rnd(0, 0.25) + (s.n ? 0.5 : 0); this.start(s, 'cut', T); }
  }
  step(dt) {
    const c = this.c; if (dt <= 0) return; this.film.check(); for (const k in this.cd) this.cd[k] = Math.max(0, this.cd[k] - dt); const away = c.away();
    for (let i = this.all.length - 1; i >= 0; i--) {
      const s = this.all[i], o = s.owner; if (!s.is('die') && !s.demo && o.ko > 0) { const mine = o === c.me && !s.n; s.die(s.n > 0); if (mine) { this.order = 'with'; this.prey = null; c.changed(); } }
      if (!s.dead) try {
        s.f.root.visible = true; if (s.demo && s.is('on') && s.t > 0.5) s.die(false); if (!s.is('die') && !s.demo) this.think(s);
        if (away && !s.demo) { s.f.root.visible = false; s.T = null; s.pos.set(o.pos.x - 3, o.pos.y, o.pos.z); } else s.step(dt);
      } catch (e) { console.warn('Shadow stopped', e); s.dead = true; }
      if (s.dead) { s.free(); this.all.splice(i, 1); }
    }
    for (const [o, h] of this.wait) if (performance.now() - (o.oathAt || 0) >= 5600) { this.wait.delete(o); this.claim(o, h); }
    this.stepBlades(dt); this.fx.step(dt);
  }
  // the dressing room changed its mind
  endDemo() { for (const s of this.all) if (s.demo) s.dead = true; }
}
// how soon after the last one another player's shadow may do the same thing again, in ms
const GAPS = { c: 900, t: 6000, s: 35000 };

// ---------- your buttons ----------
export class ShadeBar {
  constructor(st, press) {
    this.st = st; const el = this.el = document.createElement('div'); el.id = 'oath'; el.hidden = true; el.innerHTML = '<p><b></b><span></span></p><div></div>'; this.name = el.querySelector('b'); this.now = el.querySelector('span');
    this.b = [['go', 'Z', 'Go fight'], ['hurl', 'H', 'Throw sword'], ['call', 'N', 'Call 3 more']].map(([k, key, text]) => {
      const b = document.createElement('button'); b.type = 'button'; b.tabIndex = -1; b.innerHTML = '<i></i><kbd>' + key + '</kbd><span>' + text + '</span><em></em>'; b.addEventListener('click', () => { b.blur(); press(k); }); el.lastChild.append(b);
      return { k, b, fill: b.querySelector('i'), text: b.querySelector('span'), time: b.querySelector('em') };
    }); document.body.append(el);
  }
  update(hide) {
    const s = this.st, m = s.mine, on = !!m && !hide; if (this.el.hidden === on) this.el.hidden = !on; if (!on) return; const put = (e, v) => { if (e.textContent !== v) e.textContent = v; };
    put(this.name, m.spec.name + '\'s shadow'); put(this.now, m.is('rise') ? 'Getting up' : s.order === 'go' && s.prey ? 'Hunting ' + nameOf(s.prey) : m.T ? 'Fighting with you' : 'With you');
    for (const q of this.b) {
      if (q.k === 'go') { const g = s.order === 'go'; put(q.text, g ? 'Fight with me' : 'Go fight'); q.b.classList.toggle('lit', g); continue; }
      const l = s.cd[q.k]; q.fill.style.transform = 'scaleY(' + Math.min(1, l / (q.k === 'call' ? OATH.callCd : OATH.throwCd)).toFixed(3) + ')'; put(q.time, l > 0 ? String(Math.ceil(l)) : '');
    }
  }
}
