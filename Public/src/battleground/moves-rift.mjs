// Riftbound: admin-only fighter who bends space. Blue pulls everything in, red throws everything away, and the two
// pushed together make purple, which erases whatever it goes through. He can also blink: step through a rift and
// come out somewhere else. Awakened (Unbound) every one of those gets far bigger.
// Works like moves.mjs: each step function returns true when the move is over.
// His four normal moves keep the player's own camera. The awakening, the big awakened moves and the finisher get film shots.
import * as THREE from '/vendor/three/three.module.min.js';
import { c01, ease, out, lerp, seg, V, TAU, hold, fling, finish, rocked, limp } from './move-util.mjs?v=3';
import { film, blend, REST, rnd, UP, punch, palm, wide, fistSky, load, sink, curl, heel } from './garoku-kit.mjs?v=1';

export const BLUE = 0x2f86ff, ICE = 0xa8dcff, RED = 0xff2238, ROSE = 0xff9aa8, PURP = 0x9b4dff, LILAC = 0xe2ccff, WHITE = 0xffffff;
const SB = [0x0a2a7a, BLUE, WHITE], SR = [0x5a0010, RED, WHITE], SP = [0x2a0a6a, PURP, WHITE], FIN_DMG = 26;
// colours for the shared fire shapes (fx-breath tone) and the puffs (fx-awake): blue, crimson, purple
const TB = -2, TR = -1, TP = 1, PB = 7, PR = 8, PP = 1, SPACE = 16;

export const RIFT_MOVES = [
  { kind: 'undertow', name: 'Undertow', cd: 9, miss: 9, range: 40, free: true, full: true },
  { kind: 'rebound', name: 'Rebound', cd: 10, miss: 10, range: 40, free: true, full: true },
  { kind: 'blink', name: 'Blink', cd: 7, miss: 4, range: 40, free: true },
  { kind: 'erase', name: 'Erasure', cd: 16, miss: 16, range: 70, free: true, full: true },
];
export const RIFT_AWAKE = [
  { kind: 'well', name: 'Singularity', cd: 11, miss: 11, range: 70, free: true, full: true },
  { kind: 'recoil', name: 'Crimson Recoil', cd: 11, miss: 11, range: 80, free: true, full: true },
  { kind: 'riftstorm', name: 'Rift Storm', cd: 13, miss: 13, range: 60, free: true, full: true },
  { kind: 'voidline', name: 'Void Line', cd: 22, miss: 22, range: 160, free: true, full: true },
];

// ---------- little helpers ----------
const tk = (m, n, iv) => { const i = Math.floor(m.t / iv); if (m['_' + n] === i) return false; m['_' + n] = i; return true; };
const chest = (e, y = 2.9) => V(e.pos.x, e.pos.y + y, e.pos.z);
const side = (f) => V(f.z, 0, -f.x);
const around = (m, o, g) => { const f = m.f, s = side(f); return (b, y = 0, q = 0) => V(o.x + f.x * b + s.x * q, g + y, o.z + f.z * b + s.z * q); };
const hand = (a) => { const h = V(); a.f.hand.R.getWorldPosition(h); return h; };
const handL = (a) => { const h = V(); a.f.hand.L.getWorldPosition(h); return h; };
// anyone he can catch: guarding doesn't help against space bending
const can = (d, a) => d !== a && !d.ko && !d.locked;
const near = (ctx, a, p, r) => ctx.others.filter((d) => can(d, a) && Math.hypot(d.pos.x - p.x, d.pos.z - p.z) < r && Math.abs(d.pos.y - p.y) < 14);
const inLine = (ctx, a, p, dir, len, w) => ctx.others.filter((d) => { if (!can(d, a)) return false; const v = V(d.pos.x - p.x, 0, d.pos.z - p.z), al = v.x * dir.x + v.z * dir.z; return al > -1 && al < len && v.lengthSq() - al * al < w * w && Math.abs(d.pos.y - p.y) < 12; });
const spot = (m, ctx, max, def) => { const p = (m.aim && Math.hypot(m.aim.pos.x - m.a0.x, m.aim.pos.z - m.a0.z) < max ? m.aim.pos : m.a0.clone().addScaledVector(m.f, def)).clone(); ctx.collide(p); p.y = ctx.ground(p.x, p.z); return p; };
const away = (A, B) => { const d = V(B.x - A.x, 0, B.z - A.z), n = d.length(); return n > 0.01 ? d.divideScalar(n) : V(1, 0, 0); };
// grab everyone in the list: they hang where the move puts them until it lets go (main.mjs lets go if the move is cut short)
const grab = (m, a, list) => { m.more = m.more || []; for (const d of list) if (!m.more.includes(d) && d !== m.T) { hold(d, Math.atan2(a.pos.x - d.pos.x, a.pos.z - d.pos.z)); m.more.push(d); } };
const caught = (m) => (m.more || []).filter((d) => d.locked);

// ---------- the orbs ----------
// A few glowing balls: a white-hot middle, a coloured edge and a slow swirl. Reused, and nothing to do when none are out.
const ORB_FS = `uniform vec3 c;uniform float a,t;varying vec3 vN,vE,vP;
void main(){vec3 n=normalize(vN),e=normalize(-vE);float f=1.-abs(dot(n,e));float rim=pow(f,1.6),core=pow(1.-f,2.4);
float sw=.5+.5*sin(atan(vP.y,vP.x)*4.+vP.z*5.+t*7.);vec3 col=mix(c,vec3(1.),core*.85)+c*sw*rim*.6;float al=min(1.,rim*1.25+core*.95+.18)*a;gl_FragColor=vec4(min(col,vec3(1.))*al,al);}`;
let ORBS = null;
function orbs(ctx) {
  if (ORBS && ORBS.scene === ctx.fx.scene) return ORBS;
  const geo = new THREE.IcosahedronGeometry(1, 3), list = [];
  for (let i = 0; i < 6; i++) {
    const U = { c: { value: new THREE.Color() }, a: { value: 0 }, t: { value: 0 } }, o = { U, p: V(), r: 1, t0: 0, d: 1, fade: 0.25, live: false };
    o.m = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, premultipliedAlpha: true,      // covers what's behind it, so red stays red against a blue sky
      vertexShader: 'varying vec3 vN,vE,vP;void main(){vP=position;vN=normalMatrix*normal;vec4 p=modelViewMatrix*vec4(position,1.);vE=p.xyz;gl_Position=projectionMatrix*p;}', fragmentShader: ORB_FS }));
    o.m.visible = false; o.m.frustumCulled = false; o.m.renderOrder = 4;
    o.m.onBeforeRender = () => { const e = (performance.now() - o.t0) / 1000; if (!o.live && e > o.d) { o.m.visible = false; return; } const k = Math.min(1, e / 0.12) * (o.live ? 1 : Math.min(1, (o.d - e) / o.fade)); U.a.value = k; U.t.value = e; o.m.position.copy(o.p); o.m.scale.setScalar(o.r * (0.6 + 0.4 * Math.min(1, e / 0.15))); };
    ctx.fx.scene.add(o.m); list.push(o);
  }
  ORBS = { scene: ctx.fx.scene, list, i: 0 }; return ORBS;
}
// a new orb. Move it by changing o.p and o.r every frame; drop(o) lets it fade
function orb(ctx, p, r, color) { const O = orbs(ctx), o = O.list.find((x) => !x.live && !x.m.visible) || O.list[O.i++ % O.list.length]; o.p.copy(p); o.r = r; o.t0 = performance.now(); o.d = 1e6; o.live = true; o.U.c.value.setHex(color, THREE.LinearSRGBColorSpace); o.m.visible = true; return o; }
function drop(o, fade = 0.25) { if (!o || !o.live) return; o.live = false; o.fade = fade; o.d = (performance.now() - o.t0) / 1000 + fade; }
const dropAll = (m) => { for (const k of ['o1', 'o2', 'o3']) { drop(m[k]); m[k] = null; } };

// space being sucked into a point: streaks falling inward and a spinning ring
function pullFx(ctx, m, p, r, color, iv = 0.03) {
  const { awk } = ctx; if (tk(m, 'pf', awk.low ? iv * 2 : iv)) { const w = V(rnd(-1, 1), rnd(-0.5, 1), rnd(-1, 1)).normalize(), L = rnd(2, 4) * r / 6; awk.streak(p.clone().addScaledVector(w, r * rnd(0.6, 1.1)), w.clone().negate(), L, 0.14, 0.14, m._pf % 3 ? color : WHITE); }
}
// something blowing up in one of the three colours
function pop(ctx, p, s, c, tone, sc) {
  const { fx, mfx, awk, brt } = ctx, g = ctx.ground(p.x, p.z);
  brt.ball(p, 3 * s, 0.45 + 0.12 * s, tone, 1); brt.spark(p, 2.4 * s, 0.2, sc); awk.star(p, 4 * s, 0.25, c); awk.dome(p, 3.6 * s, 0.35, c);
  mfx.spin.wave(p, UP, 0.7, 6 * s, 0.4, c, { thick: 0.24 }); fx.burst(p, Math.round(8 * s), 22, c, 6);
  if (p.y - g < 5 * s) { mfx.shock(V(p.x, g, p.z), 14 * s, 0.45, c); fx.big.dust(V(p.x, g, p.z), Math.round(5 * s), 2 * s, 9 * s, 3 * s); }
  ctx.shake(0.35 + 0.3 * s); ctx.say('slam', 0.9, Math.max(0.5, 1.15 - 0.12 * s));
}
// stepping through space: a flash where he was and one where he comes out
// quick = many in a row: just the afterimage, a ring and the streak, so you can still see him
function blinkFx(ctx, a, from, to, quick) {
  const { fx, mfx, awk, brt } = ctx; ctx.mfx.spin.ghost(a.f, 0.3, PURP, 0.8);
  for (const p of [from, to]) { const q = V(p.x, p.y + 3, p.z); mfx.spin.wave(q, UP, 0.5, 4.5, 0.26, PURP, { thick: 0.2 }); if (quick) continue; awk.star(q, 5, 0.2, LILAC); brt.spark(q, 1.8, 0.16, SP, { kind: 1 }); fx.ring(p, 4, 0.25, PURP); }
  const d = to.clone().sub(from), L = d.length(); if (L > 1) awk.streak(V((from.x + to.x) / 2, from.y + 3, (from.z + to.z) / 2), d.normalize(), L, 0.25, 0.16, LILAC);
  ctx.say('dash', 0.8, 1.35);
}
// a hit from him: a star in the right colour and a ring
function smack(ctx, p, dir, k, c, sc) { const { fx, mfx, brt } = ctx; brt.spark(p, 1 + 0.9 * k, 0.12 + 0.03 * k, sc, { kind: 1 }); mfx.spin.wave(p, dir, 0.5, 3 * k, 0.22, c, { thick: 0.2 }); fx.burst(p, Math.round(5 * k), 14 + 3 * k, c, 3); ctx.shake(Math.min(1.1, 0.15 * k)); ctx.hitstop(Math.min(0.1, 0.025 * k)); ctx.say(k > 1.7 ? 'heavy' : 'hit', Math.min(1, 0.55 + 0.25 * k), rnd(0.9, 1.1)); }

// ---------- his poses ----------
// one hand out, two fingers up: pointing at a spot
const point = (s = 1, k = 1) => (P) => { const J = s > 0 ? P.armL : P.armR, K = s > 0 ? P.armR : P.armL; P.bob = -0.25 * k; P.torso.y = -0.35 * s * k; P.head.y = 0.25 * s * k; J.x = -1.55 * k; J.z = -0.1 * s * k; J.b = 0.05; K.x = 0.2 * k; K.z = 0.25 * (s > 0 ? -1 : 1) * k; K.b = 0.4 * k; P.legL.x = -0.3 * k; P.legR.x = 0.3 * k; };
// both hands out to the sides, one orb in each
const hold2 = (k = 1, up = 0) => (P) => { P.bob = -0.4 * k; P.torso.x = -0.1 * k; P.head.x = -0.15 * k; P.armL.x = P.armR.x = (-0.9 - up) * k; P.armL.z = 0.75 * k; P.armR.z = -0.75 * k; P.armL.b = P.armR.b = 0.35 * k; P.legL.x = -0.4 * k; P.legR.x = 0.35 * k; P.legL.z = 0.2 * k; P.legR.z = -0.2 * k; };
// floating, arms open, head back
const float = (k = 1) => (P) => { P.bob = 0.2 * k; P.torso.x = -0.25 * k; P.head.x = -0.35 * k; P.armL.x = P.armR.x = 0.15 * k; P.armL.z = 1.05 * k; P.armR.z = -1.05 * k; P.armL.b = P.armR.b = 0.3 * k; P.legL.x = 0.15 * k; P.legR.x = -0.25 * k; P.legR.b = 0.5 * k; P.legL.b = 0.2 * k; };

// ================= 1: Undertow (blue) =================
// He points at a spot, a blue orb opens there and drags everyone near it in, crushing them together, then it pops.
function stepUndertow(m, a, dt, ctx, once) {
  const t = m.t, A = a.pos, f = m.f, T0 = 0.32, TC = 1.55, TE = 2.05, R = 16, CH = 3.2;
  if (!m.P) { m.P = spot(m, ctx, 40, 15); m.P.y += CH; }
  A.copy(m.a0); A.y = ctx.ground(A.x, A.z); a.override = blend(REST, point(1), ease(seg(t, 0, 0.2)));
  if (t < T0) { if (once('in')) { ctx.say('charge', 0.7, 1.3); ctx.fx.glow(a.f.hand.L, 0.5, 2.6); } return false; }
  if (once('open')) { m.o1 = orb(ctx, m.P, 0.5, BLUE); ctx.awk.wheel(m.P, 6, TC - T0, BLUE, 0.18, 3); ctx.say('dash', 0.8, 0.6); ctx.mfx.shock(V(m.P.x, ctx.ground(m.P.x, m.P.z), m.P.z), 18, 0.5, ICE); }
  if (t < TC) {
    const u = seg(t, T0, TC); if (m.o1) m.o1.r = lerp(0.6, 2.2, out(c01(u * 3))) + 0.1 * Math.sin(t * 30);
    grab(m, a, near(ctx, a, m.P, R));
    for (const d of caught(m)) { const v = V(m.P.x - d.pos.x, m.P.y - CH - d.pos.y, m.P.z - d.pos.z), k = 1 - Math.exp(-dt * 6); d.pos.x += v.x * k; d.pos.z += v.z * k; d.pos.y = Math.max(ctx.ground(d.pos.x, d.pos.z), d.pos.y + (m.P.y - 2 - d.pos.y) * k); d.override = rocked(Math.floor(t * 12), 1.2); }
    if (tk(m, 'ch', 0.12)) for (const d of caught(m)) { ctx.hit(d, 1, false, a); smack(ctx, chest(d, 2.4), away(d.pos, m.P), 0.8, ICE, SB); }
    pullFx(ctx, m, m.P, R * 0.7, BLUE); return false;
  }
  if (once('pop')) { drop(m.o1, 0.15); pop(ctx, m.P, 1.5, BLUE, TB, SB); ctx.flash(0.2); for (const d of caught(m)) { ctx.hit(d, 9, true, a); fling(a, d, away(m.P, d.pos), 30, 30, 1.8, ctx); } m.more = []; }
  if (t < TE) return false;
  finish(a, m); return true;
}

// ================= 2: Rebound (red) =================
// A red light gathers on his fingertip, he flicks it, and whatever it touches is thrown halfway across the arena.
function stepRebound(m, a, dt, ctx, once) {
  const { awk } = ctx, t = m.t, A = a.pos, f = m.f, TC = 0.55, TF = 1.15, TE = 1.55, L = 40, SPD = 80;
  A.copy(m.a0); A.y = ctx.ground(A.x, A.z);
  if (t < TC) {
    const u = seg(t, 0, TC), h = hand(a); a.override = blend(REST, load(0.8), ease(c01(u * 2)));
    if (once('in')) { m.o1 = orb(ctx, h, 0.2, RED); ctx.say('charge', 0.8, 1.6); }
    if (m.o1) { m.o1.p.copy(h); m.o1.r = 0.25 + 0.65 * u; } if (tk(m, 'rc', awk.low ? 0.06 : 0.03)) { const w = V(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).normalize(); awk.streak(h.clone().addScaledVector(w, 2.2), w.clone().negate(), 1.8, 0.1, 0.1, m._rc % 2 ? RED : ROSE); }
    return false;
  }
  if (once('flick')) { m.from = hand(a); m.dist = 0; ctx.say('swingBig', 0.9, 1.2); ctx.mfx.spin.wave(m.from, f, 0.6, 3, 0.25, RED, { thick: 0.22 }); }
  a.override = blend(load(0.8), punch(1), ease(seg(t, TC, TC + 0.08)));
  if (!m.hitAt && t < TF) {
    m.dist = Math.min(L, m.dist + SPD * dt); const p = m.from.clone().addScaledVector(f, m.dist); if (m.o1) { m.o1.p.copy(p); m.o1.r = 1.1; }
    ctx.brt.comet(p, f, 1.2, 1.4, 1, TR); if (tk(m, 'tr', 0.03)) awk.streak(p.clone().addScaledVector(f, -2), f, 4, 0.2, 0.12, ROSE);
    const hit = inLine(ctx, a, A, f, m.dist + 2, 3.4)[0];
    if (hit || m.dist >= L) {
      m.hitAt = p; drop(m.o1, 0.1); pop(ctx, p, 1.7, RED, TR, SR); ctx.flash(0.2); ctx.impact();
      for (const d of near(ctx, a, p, 9)) { const main = d === hit; ctx.hit(d, main ? 16 : 8, true, a); smack(ctx, chest(d), f, main ? 2.4 : 1.5, RED, SR); fling(a, d, main ? f : away(p, d.pos).add(f).normalize(), main ? 85 : 50, main ? 24 : 18, 2.2, ctx); }
    }
    return false;
  }
  if (t < TE) return false;
  drop(m.o1); finish(a, m); return true;
}

// ================= 3: Blink =================
// Gone, and behind them before they turn round: a kick into the air, then he's above them and drives them back down.
function stepBlink(m, a, dt, ctx, once) {
  const t = m.t, A = a.pos, f = m.f, T = m.T || (m.aim && can(m.aim, a) && Math.hypot(m.aim.pos.x - A.x, m.aim.pos.z - A.z) < 40 ? m.aim : null);
  if (!T) {                                   // nobody there: just step 22 ahead
    if (once('go')) { const to = m.a0.clone().addScaledVector(f, 22); ctx.collide(to); to.y = ctx.ground(to.x, to.z); blinkFx(ctx, a, m.a0, to); A.copy(to); }
    a.override = blend(sink(0.4), REST, ease(seg(t, 0, 0.35))); if (t < 0.4) return false; finish(a, m); return true;
  }
  if (!m.got) { m.got = T; if (!T.locked) hold(T, T.yaw); m.T = T; m.p0 = T.pos.clone(); }
  const P = m.p0, b = away(A, P);
  if (once('in')) { const to = P.clone().addScaledVector(b, 2.6); ctx.collide(to); to.y = ctx.ground(to.x, to.z); blinkFx(ctx, a, A.clone(), to); A.copy(to); a.yaw = Math.atan2(-b.x, -b.z); }
  if (t < 0.42) {                             // spin kick, up they go
    const u = seg(t, 0.05, 0.3); a.override = heel(1, u); T.pos.copy(P); T.override = rocked(0, 0.5);
    if (t > 0.18 && once('kick')) { ctx.hit(T, 6, false, a); smack(ctx, chest(T), UP, 1.8, PURP, SP); ctx.mfx.slash(chest(T), a.yaw, 4.5, 1.2, 0.22, PURP); }
    return false;
  }
  const u = seg(t, 0.42, 0.75), top = P.y + 9;
  if (once('up')) { const to = V(P.x - b.x * 0.5, top + 3.5, P.z - b.z * 0.5); blinkFx(ctx, a, A.clone(), to); A.copy(to); a.grounded = false; }
  if (t < 0.75) { T.pos.set(P.x, lerp(P.y, top, out(u)), P.z); T.override = rocked(1, 1.2); A.set(P.x - b.x * 0.5, top + 3.5, P.z - b.z * 0.5); a.override = curl(1); return false; }
  if (once('down')) { ctx.hit(T, 10, true, a); smack(ctx, chest(T), V(0, -1, 0), 2.4, PURP, SP); ctx.mfx.slash(chest(T), a.yaw, 6, 1.5, 0.28, LILAC); fling(a, T, V(0, -1, 0), 0, -45, 2, ctx); ctx.flash(0.15); }
  const w = seg(t, 0.75, 1.05); A.y = lerp(top + 3.5, ctx.ground(A.x, A.z), w * w); a.override = blend(fistSky(1), REST, w);
  if (w >= 1 && once('land')) { pop(ctx, V(A.x, A.y + 0.5, A.z), 1, PURP, TP, SP); a.grounded = true; }
  if (t < 1.2) return false;
  finish(a, m); A.y = ctx.ground(A.x, A.z); return true;
}

// ================= 4: Erasure (purple) =================
// Blue in one hand, red in the other. He pushes them together: a purple orb, and it rolls away from him erasing a line
// across the floor. Anyone in it takes a huge hit.
function stepErase(m, a, dt, ctx, once) {
  const { fx, awk, brt } = ctx, t = m.t, A = a.pos, f = m.f, s = side(f), T1 = 0.75, T2 = 1.1, TF = 2.1, TE = 2.6, L = 70, W = 6;
  A.copy(m.a0); A.y = ctx.ground(A.x, A.z);
  if (t < T1) {
    const u = seg(t, 0, T1); a.override = blend(REST, hold2(1), ease(c01(u * 2.5)));
    if (once('in')) { m.o1 = orb(ctx, handL(a), 0.3, BLUE); m.o2 = orb(ctx, hand(a), 0.3, RED); ctx.say('charge', 0.9, 0.8); ctx.dim(0.3); }
    m.o1.p.copy(handL(a)); m.o2.p.copy(hand(a)); m.o1.r = m.o2.r = 0.3 + 0.6 * u; pullFx(ctx, m, handL(a), 3, BLUE, 0.05);
    if (tk(m, 'rd', 0.05)) awk.streak(hand(a).add(V(0, 0.5, 0)), UP, 1.5, 0.12, 0.12, RED); return false;
  }
  const mid = V(A.x, A.y + 3.2, A.z).addScaledVector(f, 2);
  if (t < T2) {
    const u = ease(seg(t, T1, T2)); a.override = blend(hold2(1), palm(1), u); m.o1.p.lerpVectors(handL(a), mid, u); m.o2.p.lerpVectors(hand(a), mid, u);
    return false;
  }
  if (once('merge')) {
    dropAll(m); m.o3 = orb(ctx, mid, 2.2, PURP); ctx.flash(0.35); ctx.hitstop(0.08); ctx.shake(0.9); ctx.dim(0); ctx.say('heavy', 1, 0.6); ctx.say('dash', 1, 0.5);
    awk.star(mid, 8, 0.3, LILAC); brt.spark(mid, 3.4, 0.2, SP); ctx.mfx.shock(A, 22, 0.5, PURP); m.got = new Set();
  }
  a.override = palm(1);
  if (t < TF) {
    const u = seg(t, T2, TF), d = L * u, p = mid.clone().addScaledVector(f, d); m.o3.p.copy(p); m.o3.r = 2.6 + 0.3 * Math.sin(t * 25);
    brt.tunnel(mid, p, 2.4, 1 - seg(u, 0.85, 1), TP, 0.4, 1.6);
    if (tk(m, 'cr', awk.low ? 0.12 : 0.06)) { const g = V(p.x, ctx.ground(p.x, p.z), p.z); fx.cracks(g, 0.7); awk.rocks(g, 3, 10, 0.4); awk.streak(p.clone().addScaledVector(s, rnd(-3, 3)), f, 6, 0.3, 0.2, m._cr % 2 ? PURP : LILAC); }
    for (const v of inLine(ctx, a, A, f, d + 2, W)) if (!m.got.has(v)) { m.got.add(v); ctx.hit(v, 24, true, a); smack(ctx, chest(v), f, 2.8, PURP, SP); fling(a, v, f, 70, 26, 2.2, ctx); }
    return false;
  }
  if (once('end')) { const p = mid.clone().addScaledVector(f, L); drop(m.o3, 0.1); pop(ctx, p, 2.2, PURP, TP, SP); }
  a.override = blend(palm(1), REST, ease(seg(t, TF, TE)));
  if (t < TE) return false;
  finish(a, m); return true;
}

// ================= awakening: Unbound =================
// Close on his eyes lighting up. He lifts off the ground with a blue orb circling one hand and a red one the other,
// faster and faster, the world going dark. Black and white: the two meet over his head. A purple orb the size of a
// house drags in everyone around him, holds them there, then goes off and throws them all over the horizon.
function stepUnbind(m, a, dt, ctx, once) {
  const { fx, mfx, awk, brt } = ctx, t = m.t, A = a.pos, f = m.f, sd = m.side || 1, g = m.g, at = around(m, m.a0, g), low = awk.low;
  const T1 = 1.3, T2 = 3.1, T3 = 3.7, T4 = 6.0, T5 = 7.6, TE = 9.0, LIFT = 4, R = 70;
  A.copy(m.a0); a.yaw = m.yaw; a.spinX = 0; a.grounded = false;
  const lift = g + LIFT * ease(seg(t, T1, T2)) * (1 - ease(seg(t, T5, TE - 0.3))); A.y = lift;
  m.aura = t < T1 ? 1.2 : t < T3 ? 1.8 : t < T5 ? 2.6 : 1.4;
  const top = V(A.x, A.y + 11, A.z);
  if (once('in')) { ctx.hud(false); ctx.say('charge', 0.8, 0.45); fx.ring(A, 10, 0.5, PURP); for (const d of near(ctx, a, A, 20)) fling(a, d, away(A, d.pos), 36, 14, 1.4, ctx); }
  if (t < T1) {                               // his eyes
    const u = seg(t, 0, T1); a.override = blend(REST, hold2(0.4), ease(u)); ctx.dim(0.4 * u);
    film(ctx, m, 'eyes', at(lerp(4.2, 3.2, ease(u)), 4.4, 0.6 * sd), at(0, 4.4), lerp(40, 30, u), 0, 0); return false;
  }
  if (t < T2) {                               // rising, orbs circling his hands
    const u = seg(t, T1, T2), w = t * lerp(4, 16, u);
    if (once('orbs')) { m.o1 = orb(ctx, handL(a), 0.4, BLUE); m.o2 = orb(ctx, hand(a), 0.4, RED); ctx.say('dash', 0.9, 0.5); mfx.shock(V(A.x, g, A.z), 30, 0.6, LILAC); fx.big.dust(V(A.x, g, A.z), 10, 3, 14, 3); }
    a.override = blend(hold2(0.4), hold2(1, 0.5), ease(c01(u * 2)));
    const hl = handL(a), hr = hand(a); m.o1.p.copy(hl).add(V(Math.cos(w) * 0.9, Math.sin(w * 1.3) * 0.5, Math.sin(w) * 0.9)); m.o2.p.copy(hr).add(V(Math.cos(-w) * 0.9, Math.sin(w * 1.1) * 0.5, Math.sin(-w) * 0.9)); m.o1.r = m.o2.r = 0.4 + 0.8 * u;
    ctx.dim(0.4 + 0.25 * u); ctx.shake(0.1 + 0.3 * u); pullFx(ctx, m, V(A.x, A.y + 3, A.z), 10, u > 0.5 ? PURP : BLUE, 0.025);
    if (tk(m, 'rk', low ? 0.2 : 0.1)) awk.rocks(V(A.x + rnd(-10, 10), g, A.z + rnd(-10, 10)), 2, 8, 0.3);
    const cw = m.yaw + sd * (1.2 - 2.2 * ease(u)); film(ctx, m, 'rise', V(A.x + Math.sin(cw) * 11, g + lerp(2, 6, u), A.z + Math.cos(cw) * 11), V(A.x, A.y + 3, A.z), 58, 0, 0.04 * sd); return false;
  }
  if (t < T3) {                               // black and white: the orbs meet over his head
    const u = ease(seg(t, T2, T3));
    if (once('bw')) { ctx.grade(4, 1, 60, { snap: true, p: 0 }); ctx.say('land', 1, 0.4); ctx.hitstop(0.1); }
    a.override = blend(hold2(1, 0.5), fistSky(1), u); m.o1.p.lerpVectors(handL(a), top, u); m.o2.p.lerpVectors(hand(a), top, u);
    film(ctx, m, 'meet', at(4.5, 2.4, 5 * sd), V(A.x, A.y + 6, A.z), 66, 0, -0.05 * sd); return false;
  }
  if (once('purple')) {
    ctx.grade(SPACE, 1, 60, { snap: true }); ctx.awake(); dropAll(m); m.o3 = orb(ctx, top, 3, PURP); ctx.impact(); ctx.flash(0.8); ctx.hitstop(0.14); ctx.shake(2); ctx.slowmo(0.6, 0.3); ctx.dim(0.5);
    awk.star(top, 16, 0.4, LILAC); brt.spark(top, 6, 0.25, SP); mfx.shock(V(A.x, g, A.z), 60, 0.8, PURP); awk.rays(top, 0.7, PURP); ctx.say('heavy', 1, 0.5); ctx.say('slam', 1, 0.5);
  }
  if (t < T4) {                               // the pull
    const u = seg(t, T3, T4); m.o3.p.copy(top); m.o3.r = lerp(3, 10, out(u)) + 0.4 * Math.sin(t * 20);
    grab(m, a, near(ctx, a, A, R));
    for (const d of caught(m)) { const v = V(top.x - d.pos.x, 0, top.z - d.pos.z), r = v.length(), k = 1 - Math.exp(-dt * (1.2 + 3 * u)); if (r > 6) { d.pos.x += v.x * k; d.pos.z += v.z * k; } d.pos.y += (top.y - 6 - d.pos.y) * k * 0.6; d.override = rocked(Math.floor(t * 10), 1.3); }
    if (tk(m, 'ph', 0.25)) for (const d of caught(m)) { ctx.hit(d, 2, false, a); smack(ctx, chest(d), away(d.pos, top), 1.2, LILAC, SP); }
    pullFx(ctx, m, top, 30, PURP, 0.015); if (tk(m, 'wh', 0.5)) awk.wheel(top, 16, 0.6, PURP, 0.15, 2);
    if (tk(m, 'fl', low ? 0.14 : 0.07)) { const w = rnd(0, TAU), r = rnd(10, 40); awk.rocks(V(A.x + Math.cos(w) * r, g, A.z + Math.sin(w) * r), 2, 6, 0.3); }
    ctx.back(3, top, 400);
    if (u < 0.5) film(ctx, m, 'pull', at(-22, 6, 16 * sd), V(A.x, A.y + 8, A.z), 66, 0, 0.03 * sd);
    else film(ctx, m, 'high', at(-34, 30, 20 * sd), V(A.x, A.y + 4, A.z), 64, 0.6, 0.04 * sd);
    return false;
  }
  if (once('blow')) {
    drop(m.o3, 0.15); ctx.impact(); ctx.flash(1); ctx.hitstop(0.18); ctx.shake(2.6); ctx.grade(SPACE, 1, 60, { snap: true }); ctx.dim(0);
    for (const r of [24, 46, 80]) mfx.shock(V(A.x, g, A.z), r, 0.7 + r / 120, r > 40 ? LILAC : PURP); awk.dome(top, 30, 0.8, PURP); awk.dome(top, 18, 0.5, LILAC); awk.star(top, 26, 0.5, WHITE);
    brt.ball(top, 14, 0.9, TP, 1.4); brt.spark(top, 9, 0.3, SP); mfx.blast(V(A.x, g, A.z), 40, PURP); fx.cracks(V(A.x, g, A.z), 2.2); awk.rocks(V(A.x, g, A.z), 14, 30, 0.7); ctx.slam(V(A.x, 0, A.z), 14, 2, true);
    ctx.say('slam', 1, 0.4); ctx.say('heavy', 1, 0.5); ctx.say('dash', 1, 0.4);
    for (const d of caught(m)) { ctx.hit(d, 26, true, a); fling(a, d, away(A, d.pos), 95, 40, 2.6, ctx); } m.more = [];
  }
  if (t > T5 && once('ungrade')) ctx.grade(SPACE, 0, 2.5);
  if (t < T5) { const u = seg(t, T4, T5); a.override = wide(1.15); film(ctx, m, 'boom', at(-48, lerp(18, 26, u), 30 * sd), V(A.x, A.y + 6, A.z), 70, 0, 0.03 * sd); return false; }
  a.override = blend(wide(1.15), REST, ease(seg(t, T5, TE - 0.3)));
  if (t < TE - 0.15) { const u = seg(t, T5, TE); film(ctx, m, 'look', at(lerp(5.5, 4.8, u), lerp(3.2, 3.6, u), 2.6 * sd), V(A.x, A.y + 3.6, A.z), 46, 0, -0.03 * sd); }
  else { if (once('back')) ctx.hud(true); ctx.cine(null); }
  if (t < TE) return false;
  a.grounded = true; A.y = g; finish(a, m); return true;
}

// ================= awakened 1: Singularity (blue) =================
// A blue orb the size of a car. Everyone in a huge circle is pulled into it and crushed, then it caves in on itself.
function stepWell(m, a, dt, ctx, once) {
  const { awk, mfx } = ctx, t = m.t, A = a.pos, T0 = 0.35, TC = 2.6, TE = 3.2, R = 42, CH = 6;
  if (!m.P) { m.P = spot(m, ctx, 70, 22); m.P.y += CH; }
  A.copy(m.a0); A.y = ctx.ground(A.x, A.z); a.override = blend(REST, point(1, 1.1), ease(seg(t, 0, 0.2)));
  if (t < T0) { if (once('in')) { ctx.say('charge', 0.9, 0.9); ctx.dim(0.35); } return false; }
  if (once('open')) { m.o1 = orb(ctx, m.P, 1, BLUE); mfx.shock(V(m.P.x, ctx.ground(m.P.x, m.P.z), m.P.z), 50, 0.8, ICE); ctx.say('dash', 1, 0.4); ctx.shake(0.8); awk.rays(m.P, TC - T0, BLUE); }
  if (t < TC) {
    const u = seg(t, T0, TC); m.o1.r = lerp(1, 6, out(c01(u * 2))) + 0.25 * Math.sin(t * 24);
    grab(m, a, near(ctx, a, m.P, R));
    for (const d of caught(m)) { const v = V(m.P.x - d.pos.x, 0, m.P.z - d.pos.z), k = 1 - Math.exp(-dt * 3.5); d.pos.x += v.x * k; d.pos.z += v.z * k; d.pos.y += (m.P.y - 1 - d.pos.y) * k; d.override = rocked(Math.floor(t * 14), 1.4); }
    if (tk(m, 'ch', 0.15)) for (const d of caught(m)) { ctx.hit(d, 2, false, a); smack(ctx, chest(d, 2.4), away(d.pos, m.P), 1.1, ICE, SB); }
    pullFx(ctx, m, m.P, 22, BLUE, 0.012); if (tk(m, 'wh', 0.4)) awk.wheel(m.P, 14, 0.5, BLUE, 0.16, 3);
    if (tk(m, 'dr', awk.low ? 0.2 : 0.1)) { const w = rnd(0, TAU), r = rnd(8, R); ctx.fx.big.dust(V(m.P.x + Math.cos(w) * r, ctx.ground(m.P.x, m.P.z), m.P.z + Math.sin(w) * r), 2, 1.5, 6, 2); }
    return false;
  }
  if (once('pop')) { drop(m.o1, 0.12); pop(ctx, m.P, 3.2, BLUE, TB, SB); awk.dome(m.P, 16, 0.6, ICE); ctx.flash(0.5); ctx.impact(); ctx.dim(0); for (const d of caught(m)) { ctx.hit(d, 18, true, a); fling(a, d, V(rnd(-0.3, 0.3), 1, rnd(-0.3, 0.3)).normalize(), 20, 55, 2.4, ctx); } m.more = []; }
  if (t < TE) return false;
  finish(a, m); return true;
}

// ================= awakened 2: Crimson Recoil (red) =================
// Three red shots one after another at whoever's closest, each one a blast, then one big one with both hands.
function stepRecoil(m, a, dt, ctx, once) {
  const t = m.t, A = a.pos, f = m.f, SHOTS = [0.25, 0.55, 0.85], BIG = 1.45, TE = 2.4, SPD = 110;
  A.copy(m.a0); A.y = ctx.ground(A.x, A.z); m.shots = m.shots || [];
  for (let i = 0; i < SHOTS.length; i++) if (t > SHOTS[i] && once('s' + i)) {
    const h = hand(a), tg = ctx.others.filter((d) => can(d, a) && Math.hypot(d.pos.x - A.x, d.pos.z - A.z) < 80).sort((x, y) => Math.hypot(x.pos.x - A.x, x.pos.z - A.z) - Math.hypot(y.pos.x - A.x, y.pos.z - A.z))[i % 2] || m.aim;
    const dir = tg ? chest(tg, 2.5).sub(h).normalize() : f.clone(); m.shots.push({ p: h, dir, d: 0, o: orb(ctx, h, 0.9, RED), big: false }); ctx.say('swingBig', 0.9, 1.3); ctx.shake(0.4);
  }
  if (t > BIG && once('big')) { const h = V(A.x, A.y + 3, A.z).addScaledVector(f, 2); m.shots.push({ p: h, dir: f.clone(), d: 0, o: orb(ctx, h, 2.4, RED), big: true }); ctx.say('dash', 1, 0.5); ctx.flash(0.2); ctx.mfx.shock(A, 20, 0.4, RED); }
  a.override = t < BIG - 0.2 ? punch(1) : blend(punch(1), palm(1.05), ease(seg(t, BIG - 0.2, BIG)));
  for (const S of m.shots) {
    if (S.done) continue; S.d += SPD * dt; const p = S.p.clone().addScaledVector(S.dir, S.d); S.o.p.copy(p); ctx.brt.comet(p, S.dir, S.big ? 3 : 1.3, 1.4, 1, TR);
    const hit = ctx.others.find((d) => can(d, a) && chest(d, 2.5).distanceTo(p) < (S.big ? 6 : 3.5)), end = S.d > (S.big ? 90 : 80) || p.y < ctx.ground(p.x, p.z);
    if (hit || end) {
      S.done = true; drop(S.o, 0.1); pop(ctx, p, S.big ? 3 : 1.6, RED, TR, SR); if (S.big) { ctx.impact(); ctx.flash(0.4); }
      for (const d of near(ctx, a, p, S.big ? 16 : 8)) { ctx.hit(d, S.big ? 22 : 10, true, a); fling(a, d, away(p, d.pos).add(S.dir).normalize(), S.big ? 100 : 55, S.big ? 30 : 20, 2.2, ctx); }
    }
  }
  if (t < TE && !(t > BIG + 0.2 && m.shots.every((S) => S.done))) return false;
  for (const S of m.shots) drop(S.o); finish(a, m); return true;
}

// ================= awakened 3: Rift Storm =================
// He blinks from one person to the next, hitting each of them, faster than the camera can follow, then he's above
// all of them and everyone he touched gets slammed into the floor at once.
function stepStorm(m, a, dt, ctx, once) {
  const t = m.t, A = a.pos, f = m.f, sd = m.side || 1, IV = 0.16, N = 8, TS = IV * N + 0.1, TE = TS + 1.1;
  if (!m.list) { m.list = ctx.others.filter((d) => can(d, a) && Math.hypot(d.pos.x - A.x, d.pos.z - A.z) < 60).slice(0, 6); m.hitN = new Set(); if (once('in')) ctx.hud(false); }
  const L = m.list;
  if (t < TS) {
    const n = Math.floor(t / IV);
    if (n !== m.n) {
      m.n = n; const T = L.length ? L[n % L.length] : null, from = A.clone();
      if (T) { if (!T.locked) { grab(m, a, [T]); } const w = n * 2.1, to = V(T.pos.x + Math.sin(w) * 2.8, ctx.ground(T.pos.x, T.pos.z), T.pos.z + Math.cos(w) * 2.8); blinkFx(ctx, a, from, to, true); A.copy(to); a.yaw = Math.atan2(T.pos.x - A.x, T.pos.z - A.z); ctx.hit(T, 5, false, a); smack(ctx, chest(T), away(A, T.pos), 1.6, n % 2 ? PURP : LILAC, SP); ctx.mfx.slash(chest(T), a.yaw, 5, rnd(-1.2, 1.2), 0.18, n % 3 ? PURP : WHITE); m.hitN.add(T); T.pos.y = Math.max(T.pos.y, ctx.ground(T.pos.x, T.pos.z)) + 0.6; T.override = rocked(n, 1.4); }
      else { const to = m.a0.clone().addScaledVector(V(Math.sin(n * 2.4), 0, Math.cos(n * 2.4)), 12); to.y = ctx.ground(to.x, to.z); blinkFx(ctx, a, from, to); A.copy(to); }
    }
    a.override = n % 2 ? punch(1) : heel(1, 0.6);
    const c = m.a0; film(ctx, m, 'storm', V(c.x - f.x * 13 + side(f).x * 9 * sd, c.y + 7, c.z - f.z * 13 + side(f).z * 9 * sd), V(A.x, A.y + 2.5, A.z), 60, 0.12, 0.03 * sd);
    return false;
  }
  const hits = [...m.hitN], mid = hits.length ? hits.reduce((s, d) => s.add(d.pos), V()).divideScalar(hits.length) : A.clone();
  if (once('above')) { const to = V(mid.x, mid.y + 14, mid.z); blinkFx(ctx, a, A.clone(), to); A.copy(to); a.grounded = false; ctx.say('charge', 1, 0.7); ctx.dim(0.4); }
  if (t < TS + 0.4) { A.set(mid.x, mid.y + 14, mid.z); a.override = blend(REST, fistSky(1), ease(seg(t, TS, TS + 0.3))); for (const d of hits) if (d.locked) d.override = rocked(1, 1.4); film(ctx, m, 'up', V(mid.x - f.x * 18, mid.y + 6, mid.z - f.z * 18), V(A.x, A.y, A.z), 58); return false; }
  if (once('slam')) { ctx.impact(); ctx.flash(0.5); ctx.shake(1.6); ctx.dim(0); ctx.grade(4, 1, 60, { snap: true, p: 1 }); pop(ctx, V(mid.x, ctx.ground(mid.x, mid.z) + 1, mid.z), 2.6, PURP, TP, SP); ctx.fx.cracks(V(mid.x, ctx.ground(mid.x, mid.z), mid.z), 1.6); for (const d of hits) { ctx.hit(d, 12, true, a); fling(a, d, V(0, -1, 0), 0, -60, 2.4, ctx); } m.more = []; }
  if (t > TS + 0.55 && once('ungrade')) ctx.grade(4, 0, 30);
  const w = seg(t, TS + 0.4, TS + 0.7); A.y = lerp(mid.y + 14, ctx.ground(A.x, A.z), w * w); a.override = blend(fistSky(1), REST, w);
  if (t < TE - 0.1) film(ctx, m, 'slam', V(mid.x - f.x * 24 + side(f).x * 10 * sd, mid.y + 10, mid.z - f.z * 24 + side(f).z * 10 * sd), V(mid.x, mid.y + 3, mid.z), 62);
  else { if (once('back')) ctx.hud(true); ctx.cine(null); }
  if (t < TE) return false;
  a.grounded = true; A.y = ctx.ground(A.x, A.z); finish(a, m); return true;
}

// ================= awakened 4: Void Line (purple) =================
// Close on his hands: blue and red. Black and white as they meet. Then a purple orb as big as a building goes out
// across the whole arena, tearing a trench in the floor, and everyone anywhere near its path is erased.
function stepVoid(m, a, dt, ctx, once) {
  const { fx, mfx, awk, brt } = ctx, t = m.t, A = a.pos, f = m.f, s = side(f), sd = m.side || 1, g = m.g, at = around(m, m.a0, g);
  const T1 = 1.1, T2 = 1.6, T3 = 2.0, TF = 4.2, TE = 5.4, L = 170, W = 13, RO = 7;
  A.copy(m.a0); A.y = g; a.yaw = m.yaw;
  if (once('in')) { ctx.hud(false); m.o1 = orb(ctx, handL(a), 0.4, BLUE); m.o2 = orb(ctx, hand(a), 0.4, RED); ctx.say('charge', 1, 0.6); ctx.dim(0.5); m.got = new Set(); }
  if (t < T1) {
    const u = seg(t, 0, T1); a.override = blend(REST, hold2(1, 0.3), ease(c01(u * 2))); m.o1.p.copy(handL(a)); m.o2.p.copy(hand(a)); m.o1.r = m.o2.r = 0.4 + 1 * u;
    pullFx(ctx, m, handL(a), 4, BLUE, 0.03); ctx.shake(0.15 * u);
    film(ctx, m, 'hands', at(4.5, 3.4, 3.5 * sd), at(0.6, 3.2), 50, 0, 0.03 * sd); return false;
  }
  const mid = at(3, 3.6);
  if (t < T2) {
    const u = ease(seg(t, T1, T2)); if (once('bw')) { ctx.grade(4, 1, 60, { snap: true, p: 1 }); ctx.say('land', 1, 0.4); ctx.hitstop(0.08); }
    a.override = blend(hold2(1, 0.3), palm(1.1), u); m.o1.p.lerpVectors(handL(a), mid, u); m.o2.p.lerpVectors(hand(a), mid, u);
    film(ctx, m, 'meet', at(3, 3.4, 6 * sd), mid, 44, 0, 0); return false;
  }
  if (once('purple')) { ctx.grade(4, 0, 60, { snap: true }); dropAll(m); m.o3 = orb(ctx, mid, 3, PURP); ctx.flash(0.6); ctx.impact(); ctx.shake(1.4); ctx.say('heavy', 1, 0.5); awk.star(mid, 12, 0.35, LILAC); brt.spark(mid, 5, 0.22, SP); mfx.shock(V(A.x, g, A.z), 34, 0.6, PURP); }
  a.override = palm(1.1);
  if (t < T3) { m.o3.p.copy(mid); m.o3.r = lerp(3, RO, out(seg(t, T2, T3))); film(ctx, m, 'grow', at(-9, 4.5, 6 * sd), mid, 60); return false; }
  if (once('go')) { ctx.say('dash', 1, 0.4); ctx.say('slam', 1, 0.5); ctx.grade(SPACE, 1, 40, { snap: true }); ctx.dim(0.2); }
  if (t < TF) {
    const u = seg(t, T3, TF), d = L * ease(u), p = mid.clone().addScaledVector(f, d); p.y = g + RO * 0.6; m.o3.p.copy(p); m.o3.r = RO + 0.5 * Math.sin(t * 22);
    brt.tunnel(mid, p, RO * 0.6, 1 - seg(u, 0.85, 1), TP, 0.4, 1.4);
    if (tk(m, 'tr', awk.low ? 0.08 : 0.04)) { const q = V(p.x + s.x * rnd(-RO, RO), g, p.z + s.z * rnd(-RO, RO)); fx.cracks(q, 1); awk.rocks(q, 3, 18, 0.6); fx.big.dust(q, 3, 2, 10, 3); }
    if (tk(m, 'sk', awk.low ? 0.1 : 0.05)) awk.streak(p.clone().addScaledVector(s, rnd(-RO * 1.4, RO * 1.4)).add(V(0, rnd(-3, 4), 0)), f, 10, 0.4, 0.25, m._sk % 2 ? PURP : LILAC);
    for (const v of inLine(ctx, a, V(A.x, g, A.z), f, d + RO, W)) if (!m.got.has(v)) { m.got.add(v); ctx.hit(v, 48, true, a); smack(ctx, chest(v), f, 3, PURP, SP); fling(a, v, V(f.x, 0.4, f.z).normalize(), 110, 45, 2.8, ctx); }
    if (u < 0.35) film(ctx, m, 'behind', at(-14, 7, 5 * sd), p, 66, 0.3);
    else film(ctx, m, 'side', V(p.x + s.x * 40 * sd - f.x * 14, g + 14, p.z + s.z * 40 * sd - f.z * 14), p, 64, 0.4);
    return false;
  }
  if (once('end')) { const p = mid.clone().addScaledVector(f, L); p.y = g + 4; drop(m.o3, 0.15); pop(ctx, p, 5, PURP, TP, SP); awk.dome(p, 26, 0.7, PURP); ctx.flash(0.6); ctx.grade(SPACE, 0, 2.5); ctx.dim(0); }
  a.override = blend(palm(1.1), REST, ease(seg(t, TF, TE - 0.3)));
  if (t < TE - 0.15) film(ctx, m, 'trench', at(-8, 5.5, 4 * sd), at(60, 2), 62, 0.4, -0.02 * sd);
  else { if (once('back')) ctx.hud(true); ctx.cine(null); }
  if (t < TE) return false;
  finish(a, m); return true;
}

// ================= finishers =================
// One for each of his moves. A move that would knock someone out turns into its own one; punches take turns.
// m.v = 80 + what it was (main.mjs): 0 to 6 = punches, 7 to 10 = moves 1 to 4
export function stepRiftFinish(m, a, dt, ctx, once) { const v = (m.v || 80) - 80, i = v >= 7 && v <= 10 ? v - 7 : v % 4; return [finCollapse, finRedSky, finDoors, finErased][i](m, a, dt, ctx, once); }
// step through a rift to somewhere, facing them
function jump(ctx, a, to, X, air, quick) { if (!air) { ctx.collide(to); to.y = ctx.ground(to.x, to.z); } blinkFx(ctx, a, a.pos.clone(), to, quick); a.pos.copy(to); a.vel.set(0, 0, 0); a.grounded = !air; a.yaw = Math.atan2(X.x - to.x, X.z - to.z); }
// the end of every one: camera and screen back to normal
function wrap(m, a, ctx, once, t, TE) { if (t < TE - 0.15) return false; if (once('back')) ctx.hud(true); ctx.cine(null); if (t < TE) return false; finish(a, m); a.grounded = true; a.pos.y = ctx.ground(a.pos.x, a.pos.z); return true; }

// ---------- finisher 1: Collapse (Undertow) ----------
// He points up. A blue orb opens high over them and the ground lets go of them: they drift up into it with chunks of
// the floor. It swells until it has swallowed them, shrinks to a dot, everything stops, and then it goes off.
function finCollapse(m, a, dt, ctx, once) {
  const { fx, mfx, awk, brt } = ctx, t = m.t, A = a.pos, f = m.f, T = m.T, sd = m.side || 1, g = m.g, low = awk.low, X = m.p0, at = around(m, X, g);
  const T0 = 0.35, TU = 1.6, TS = 2.15, TC = 2.4, TE = 4, TOP = 15, O = V(X.x, g + TOP, X.z);
  if (once('in')) { ctx.hud(false); ctx.trailEnd(); T.f.flash(); jump(ctx, a, at(-9), X); ctx.say('heavy', 0.8, 1.1); }
  a.override = blend(REST, point(1, 1.15), ease(seg(t, 0, 0.25)));
  if (t < T0) { T.pos.copy(X); T.override = rocked(0, 0.7); ctx.dim(0.35 * c01(t / T0)); film(ctx, m, 'in', at(-13.5, 4.6, 4 * sd), at(0, 4), 54); return false; }
  if (once('open')) { m.o1 = orb(ctx, O, 0.6, BLUE); mfx.shock(V(X.x, g, X.z), 24, 0.6, ICE); fx.cracks(V(X.x, g, X.z), 1.2); ctx.say('dash', 1, 0.45); ctx.shake(0.6); awk.star(O, 6, 0.3, ICE); }
  if (t < TC) {
    const u = seg(t, T0, TU); T.pos.set(X.x + Math.sin(t * 5) * 0.5 * u, g + (TOP - 2.6) * ease(u), X.z + Math.cos(t * 5) * 0.5 * u); T.spinX = -TAU * ease(u); T.override = limp;
    m.o1.r = t < TU ? lerp(0.8, 3, ease(u)) + 0.1 * Math.sin(t * 28) : t < TS ? lerp(3, 7, out(seg(t, TU, TS))) + 0.2 * Math.sin(t * 34) : lerp(7, 0.25, ease(seg(t, TS, TC)));
    if (t < TS) { pullFx(ctx, m, O, 16, BLUE, 0.016); if (tk(m, 'rk', low ? 0.24 : 0.12)) { const w = rnd(0, TAU), r = rnd(2, 11); awk.rocks(V(X.x + Math.cos(w) * r, g, X.z + Math.sin(w) * r), 2, 16, 0.5); } if (tk(m, 'wh', 0.4)) awk.wheel(O, 11, 0.5, m._wh % 2 ? ICE : BLUE, 0.14, 3); ctx.shake(0.15 + 0.25 * u); }
    if (tk(m, 'ch', 0.3)) ctx.say('charge', 0.6, 0.6 + 0.5 * u);
    if (t > TS && once('still')) { T.f.root.visible = false; ctx.grade(4, 1, 60, { snap: true, p: 1 }); ctx.say('land', 1, 0.4); }
    if (t < TU) film(ctx, m, 'rise', at(-12, 1.6, 8 * sd), V(X.x, T.pos.y + 2.5, X.z), lerp(64, 56, u), 0, 0.04 * sd);
    else film(ctx, m, 'orb', V(O.x - f.x * 15 + side(f).x * 9 * sd, O.y - 5, O.z - f.z * 15 + side(f).z * 9 * sd), O, 60, 0, -0.05 * sd);
    return false;
  }
  if (once('hit')) {
    T.f.root.visible = true; T.spinX = 0; drop(m.o1, 0.08); ctx.grade(4, 0, 60, { snap: true }); ctx.hit(T, FIN_DMG, true, a); fling(a, T, f, 75, 26, 2.8, ctx);
    ctx.impact(); ctx.flash(0.8); ctx.hitstop(0.16); ctx.shake(2); ctx.dim(0); ctx.say('heavy', 1, 0.5); ctx.say('slam', 1, 0.45);
    pop(ctx, O, 3.6, BLUE, TB, SB); awk.dome(O, 20, 0.7, ICE); awk.star(O, 18, 0.4, WHITE); brt.spark(O, 8, 0.28, SB); mfx.shock(V(X.x, g, X.z), 60, 0.9, BLUE); mfx.shock(V(X.x, g, X.z), 34, 0.6, ICE); awk.rocks(V(X.x, g, X.z), low ? 8 : 16, 26, 0.7);
    for (let i = 0; i < 3; i++) mfx.spin.wave(O, i ? V(0.5 * (i - 1.5), 1, 0.4) : UP, 2, 16 + i * 5, 0.6, i % 2 ? WHITE : BLUE, { wait: i * 0.05, thick: 0.2 });
  }
  a.override = blend(point(1, 1.15), REST, ease(seg(t, TC + 0.6, TE - 0.2)));
  if (t < TC + 0.75) film(ctx, m, 'boom', at(-27, 5, 13 * sd), V(X.x, g + 11, X.z), 66, 0, 0.03 * sd);
  else if (t < TE - 0.15) film(ctx, m, 'after', V(A.x + f.x * 5.5 + side(f).x * 2.4 * sd, A.y + 3.4, A.z + f.z * 5.5 + side(f).z * 2.4 * sd), V(A.x, A.y + 3.6, A.z), 46, 0, -0.03 * sd);
  return wrap(m, a, ctx, once, t, TE);
}

// ---------- finisher 2: Red Sky (Rebound) ----------
// He's gone, and then he's up over them with one hand in the air and a red star growing on the end of it, until it's
// bigger than he is. One frame in red ink, and he drops it on them.
function finRedSky(m, a, dt, ctx, once) {
  const { fx, mfx, awk, brt } = ctx, t = m.t, A = a.pos, f = m.f, s = side(f), T = m.T, sd = m.side || 1, g = m.g, low = awk.low, X = m.p0, at = around(m, X, g), c = V(X.x, g + 2.5, X.z);
  const T0 = 0.3, TG = 1.5, TT = 1.7, TH = 2.05, TL = 2.7, TE = 4, UPY = 17, R = 6.5;
  if (once('in')) { ctx.hud(false); ctx.trailEnd(); T.f.flash(); ctx.hitstop(0.05); ctx.say('heavy', 0.8, 1.1); }
  if (t < TH) { T.pos.copy(X); T.override = rocked(0, 0.5 + 0.4 * seg(t, T0, TG)); }
  if (t < T0) { a.override = blend(REST, sink(0.5), c01(t / T0)); film(ctx, m, 'in', at(-9, 3.8, 6 * sd), at(-1, 3), 54); return false; }
  if (once('up')) { jump(ctx, a, at(-9, UPY), X, true); m.o1 = orb(ctx, hand(a), 0.3, RED); ctx.say('charge', 1, 0.7); }
  const high = at(-9, UPY), sky = high.clone().add(V(0, 7 + R * 0.9, 0)); if (t < TL) { A.copy(high); a.grounded = false; }
  if (t < TT) {                               // it grows
    const u = seg(t, T0, TG); a.override = blend(REST, fistSky(1), ease(c01(u * 3))); m.o1.r = lerp(0.4, R, ease(u)) + 0.12 * Math.sin(t * 30); m.o1.p.lerpVectors(hand(a), sky, ease(u)); ctx.dim(0.55 * u); ctx.shake(0.08 + 0.3 * u);
    if (tk(m, 'rs', low ? 0.04 : 0.018)) { const w = V(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).normalize(), r = m.o1.r + rnd(5, 9); awk.streak(m.o1.p.clone().addScaledVector(w, r), w.clone().negate(), 4, 0.18, 0.14, m._rs % 3 ? RED : ROSE); }
    if (tk(m, 'wv', 0.28)) { mfx.spin.wave(m.o1.p, V(rnd(-0.4, 0.4), 1, rnd(-0.4, 0.4)), m.o1.r, m.o1.r + 5, 0.35, m._wv % 2 ? RED : ROSE, { thick: 0.16 }); ctx.say('charge', 0.6, 0.7 + 0.6 * u); }
    if (t > TG && once('ink')) { ctx.grade(3, 1, 60, { snap: true }); ctx.hitstop(0.08); ctx.say('land', 1, 0.4); }
    film(ctx, m, 'under', at(7.5, 1.5, 5 * sd), V(lerp(X.x, A.x, 0.7), g + lerp(11, 19, ease(u)), lerp(X.z, A.z, 0.7)), lerp(58, 72, u), 0, 0.05 * sd); return false;
  }
  if (t < TH) {                               // and he drops it
    const u = seg(t, TT, TH), p = sky.clone().lerp(c, u * u), d = c.clone().sub(sky).normalize(); if (once('throw')) { ctx.grade(3, 0, 60, { snap: true }); ctx.say('dash', 1, 0.45); ctx.say('swingBig', 1, 0.7); }
    a.override = blend(fistSky(1), punch(1, 0.6), ease(c01(u * 3))); m.o1.p.copy(p); m.o1.r = R; brt.comet(p, d, 5.5, 1.5, 1, TR); if (tk(m, 'dr', 0.02)) awk.streak(p.clone().add(V(rnd(-5, 5), rnd(2, 8), rnd(-5, 5))), d, 12, 0.4, 0.16, m._dr % 2 ? RED : WHITE);
    film(ctx, m, 'drop', at(-4, 5, 27 * sd), at(-3, 12), 66, 0, 0.04 * sd); return false;
  }
  if (once('hit')) {
    const G = V(X.x, g, X.z); drop(m.o1, 0.1); ctx.hit(T, FIN_DMG, true, a); fling(a, T, f, 90, 48, 2.8, ctx); ctx.impact(); ctx.flash(0.9); ctx.hitstop(0.16); ctx.shake(2.6); ctx.dim(0); ctx.slowmo(0.4, 0.4); ctx.say('slam', 1, 0.45); ctx.say('heavy', 1, 0.5);
    pop(ctx, c, 4.4, RED, TR, SR); brt.pillar(G, 6, 120, 1.2, RED); awk.column(G, 5, 130, 0.9, ROSE); awk.dome(c, 22, 0.7, RED); brt.spark(c, 9, 0.3, SR); mfx.blast(G, 32, RED); mfx.shock(G, 80, 1, RED); mfx.shock(G, 44, 0.7, ROSE);
    fx.cracks(G, 2.2); fx.big.craterRocks(G, low ? 8 : 16, 6, 12); fx.debris(G, low ? 12 : 24, 1.3); awk.rocks(G, low ? 10 : 20, 34, 0.9); awk.billow(G, 10, 6, 24, 6, 1.4, 3, 4, 0.8); ctx.slam(V(X.x, 0, X.z), 11, 2, true);
  }
  if (t < TL) { a.override = punch(1, 0.6); film(ctx, m, 'boom', at(-34, 6, 18 * sd), V(X.x, g + 12, X.z), 68, 0, 0.03 * sd); return false; }
  const w = seg(t, TL, TL + 0.55); A.x = high.x; A.z = high.z; A.y = lerp(high.y, ctx.ground(A.x, A.z), w * w); a.override = blend(punch(1, 0.6), w < 1 ? float(1) : REST, ease(w < 1 ? c01(w * 2) : seg(t, TL + 0.55, TE - 0.2)));
  if (w >= 1 && once('land')) { a.grounded = true; fx.big.dust(A, 6, 2, 9, 2.4); mfx.shock(A, 12, 0.35, ROSE); ctx.say('land', 1, 0.8); ctx.shake(0.4); }
  if (t < TE - 0.15) film(ctx, m, 'down', V(high.x - f.x * 9 + s.x * 5 * sd, g + 3, high.z - f.z * 9 + s.z * 5 * sd), V(high.x + f.x * 4, g + lerp(9, 4.2, ease(w)), high.z + f.z * 4), 60);
  return wrap(m, a, ctx, once, t, TE);
}

// ---------- finisher 3: Every Door (Blink) ----------
// Rifts all round them. He goes in one and out of another, hitting them on the way through, quicker every time, until
// there are ten of him. Then he's standing with his back to them, he closes his hand, and every hit lands again at once.
function finDoors(m, a, dt, ctx, once) {
  const { mfx, awk, brt, fx } = ctx, t = m.t, A = a.pos, f = m.f, T = m.T, sd = m.side || 1, g = m.g, X = m.p0, at = around(m, X, g);
  const N = 10, T0 = 0.3, TN = 1.75, TP = 2.35, TE = 3.9, cols = [BLUE, RED, PURP], stars = [SB, SR, SP], rise = 5 * ease(seg(t, T0, TN)), C = V(X.x, g + rise + 3, X.z);
  if (once('in')) { ctx.hud(false); ctx.trailEnd(); T.f.flash(); ctx.say('heavy', 0.8, 1.1); ctx.hitstop(0.05); m.n = -1; m.cuts = []; }
  if (t < T0) { T.pos.copy(X); T.override = rocked(0, 0.7); a.override = blend(REST, sink(0.8), ease(c01(t / T0))); ctx.dim(0.35 * c01(t / T0)); film(ctx, m, 'in', at(-9, 3, 7 * sd), at(-1.5, 3), 54); return false; }
  if (t < TP) { T.pos.set(X.x, g + rise, X.z); }
  if (t < TN) {
    const u = seg(t, T0, TN), n = Math.min(N - 1, Math.floor(N * Math.pow(u, 0.75)));      // the first few you can follow
    if (n !== m.n) {
      m.n = n; const w = m.yaw + Math.PI + n * 2.4, d = V(Math.sin(w), 0, Math.cos(w)), to = V(X.x + d.x * 3, g + rise + (n % 3) * 1.1 - 0.6, X.z + d.z * 3), k = n % 3; to.y = Math.max(to.y, g); jump(ctx, a, to, X, true, true);
      awk.portal(V(X.x + d.x * 5.5, to.y + 3, X.z + d.z * 5.5), d.clone().negate(), 3, 0.3); smack(ctx, C, d.clone().negate(), 0.55 + n * 0.05, cols[k], stars[k]); mfx.slash(C, a.yaw, 5.5, rnd(-1.3, 1.3), 0.2, cols[k]); m.cuts.push([w, cols[k]]); T.override = rocked(n, 1.2);
    }
    a.override = n % 3 === 0 ? punch(1) : n % 3 === 1 ? heel(1, 0.6) : punch(1, 0.5); const cw = m.yaw + Math.PI + sd * (0.9 + 1.5 * u); film(ctx, m, 'doors', V(X.x + Math.sin(cw) * 13, g + 3.4 + rise * 0.6, X.z + Math.cos(cw) * 13), C, lerp(60, 52, u), 0, 0.04 * sd); return false;
  }
  if (once('turn')) { jump(ctx, a, at(8), X); a.yaw = m.yaw; ctx.grade(4, 1, 60, { snap: true, p: 1 }); ctx.say('land', 1, 0.5); T.override = rocked(1, 1.3); }
  if (t < TP) {                               // his back to them. The hand closes
    a.override = blend(REST, hold2(0.5), ease(seg(t, TN, TN + 0.2))); film(ctx, m, 'back', at(14, 2.6, 2.6 * sd), at(6, 4.4), 42, 0, -0.04 * sd); return false;
  }
  if (once('hit')) {
    ctx.grade(4, 0, 60, { snap: true }); ctx.hit(T, FIN_DMG, true, a); fling(a, T, V(-f.x, 0, -f.z), 95, 34, 2.8, ctx); ctx.impact(); ctx.flash(0.7); ctx.hitstop(0.14); ctx.shake(1.9); ctx.dim(0); ctx.say('heavy', 1, 0.55); ctx.say('slam', 1, 0.6);
    pop(ctx, C, 3, PURP, 1, SP); for (const [w, col] of m.cuts) { const d = V(Math.sin(w), 0.25 * Math.sin(w * 3), Math.cos(w)); awk.streak(C.clone().addScaledVector(d, 9), d, 18, 0.5, 0.35, col); }
    for (let i = 0; i < 3; i++) mfx.slash(C, m.yaw + i, 11, -0.9 + i * 0.9, 0.35, cols[i]); awk.star(C, 14, 0.4, WHITE); mfx.shock(V(X.x, g, X.z), 46, 0.8, PURP); fx.cracks(V(X.x, g, X.z), 1.5);
  }
  a.override = blend(hold2(0.5), REST, ease(seg(t, TP + 0.5, TE - 0.3)));
  if (t < TE - 0.15) film(ctx, m, 'walk', at(19, 2.8, 4.5 * sd), at(6, 5.2), 50, 0, 0.02 * sd);
  return wrap(m, a, ctx, once, t, TE);
}

// ---------- finisher 4: Erased (Erasure) ----------
// He's behind them. Blue and red together point-blank in their back: purple, and they're gone over the horizon.
function finErased(m, a, dt, ctx, once) {
  const { mfx, awk, brt } = ctx, t = m.t, A = a.pos, T = m.T, sd = m.side || 1, TM = 0.9, TE = 2.6;
  if (once('in')) { ctx.hud(false); ctx.trailEnd(); m.b = away(A, T.pos); const to = T.pos.clone().addScaledVector(m.b, 3); to.y = ctx.ground(to.x, to.z); blinkFx(ctx, a, A.clone(), to); A.copy(to); a.yaw = Math.atan2(-m.b.x, -m.b.z); T.f.flash(); ctx.slowmo(0.5, 0.6); }
  const b = m.b, P = T.pos, mid = V(A.x, A.y + 3, A.z).addScaledVector(b, -1.6);
  if (t < TM) {
    T.override = rocked(0, 0.8);
    const u = seg(t, 0, TM); a.override = blend(REST, palm(1), ease(u)); ctx.dim(0.6 * u);
    if (once('orbs')) { m.o1 = orb(ctx, handL(a), 0.3, BLUE); m.o2 = orb(ctx, hand(a), 0.3, RED); }
    m.o1.p.lerpVectors(handL(a), mid, ease(u)); m.o2.p.lerpVectors(hand(a), mid, ease(u)); m.o1.r = m.o2.r = 0.3 + 0.6 * u;
    film(ctx, m, 'back', V(A.x + b.x * 3 + side(b).x * 5 * sd, A.y + 3.4, A.z + b.z * 3 + side(b).z * 5 * sd), mid, 46, 0, 0.03 * sd); return false;
  }
  if (once('hit')) {
    dropAll(m); ctx.hit(T, FIN_DMG, true, a); fling(a, T, V(-b.x, 0.25, -b.z).normalize(), 130, 24, 2.8, ctx); ctx.impact(); ctx.flash(0.8); ctx.grade(4, 1, 60, { snap: true, p: 1 }); ctx.hitstop(0.16); ctx.shake(1.8); ctx.dim(0);
    pop(ctx, mid, 2.6, PURP, TP, SP); awk.star(mid, 12, 0.4, WHITE); mfx.shock(V(A.x, A.y, A.z), 30, 0.6, PURP); ctx.say('heavy', 1, 0.5);
  }
  if (t > TM + 0.25 && once('col')) ctx.grade(4, 0, 30);
  a.override = blend(palm(1), REST, ease(seg(t, TM + 0.4, TE - 0.2)));
  if (t < TE - 0.15) { brt.tunnel(mid, P.clone().setY(P.y + 2), 2.4, 1 - seg(t, TM, TE - 0.4), TP, 0.4, 1.5); film(ctx, m, 'gone', V(A.x + b.x * 6, A.y + 4, A.z + b.z * 6), V(P.x, P.y + 2, P.z), 58, 0.3); }
  else { if (once('back')) ctx.hud(true); ctx.cine(null); }
  if (t < TE) return false;
  finish(a, m); return true;
}

// if a move is cut short, put its orbs away
export function dropRift(m) { if (m) dropAll(m); if (m && m.shots) for (const S of m.shots) drop(S.o); }

export const RIFT_STEP = { undertow: stepUndertow, rebound: stepRebound, blink: stepBlink, erase: stepErase, unbind: stepUnbind, well: stepWell, recoil: stepRecoil, riftstorm: stepStorm, voidline: stepVoid };
