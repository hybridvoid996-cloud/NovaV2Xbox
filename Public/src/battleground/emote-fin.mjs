// Emote finishers: knock somebody out, press X next to them, and one of these plays on them, on everybody's screen.
// Your own half of it is a pose in emotes.mjs. This is the other half: the one on the floor, and whatever lands on them.
import * as THREE from '/vendor/three/three.module.min.js';
import { PROPS } from './props.mjs?v=6';
import { PARTY } from './fx-show.mjs?v=3';
import { sign } from './shade-film.mjs?v=2';
import { play as combo, COMBO, T as COMBO_T } from './combo.mjs?v=3';
import { play as boxed, BOXED, T as BOXED_T } from './boxed.mjs?v=2';
import { dump } from './emote-fx.mjs?v=7';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), S = Math.sin, TAU = Math.PI * 2, UP = V(0, 1, 0), c01 = (v) => v < 0 ? 0 : v > 1 ? 1 : v, ez = (v) => { v = c01(v); return v * v * (3 - 2 * v); };
const ICE = [0xffffff, 0x9fe4ff, 0x5cc4ff], PET = [0xff8fb6, 0xffb7d0, 0xffe3ec], pop = (t) => Math.max(0.01, 1 - Math.exp(-t * 10) * Math.cos(t * 17));
// standing up limp, for the ones where they get picked up
const LIMP = (P, t) => { P.armL.z = 0.5; P.armR.z = -0.5; P.armL.b = P.armR.b = 0.4; P.head.x = 0.45; P.head.z = 0.3; P.legL.z = 0.12; P.legR.z = -0.12; };

// sat up on their knees with nobody home
const SLUMP = (P, t) => { P.bob = -1.55; P.legL.x = P.legR.x = 0.1; P.legL.b = P.legR.b = 1.65; P.legL.py = P.legR.py = 0.11; P.legL.z = 0.12; P.legR.z = -0.12; const up = ez((t - 1.25) / 0.2); P.torso.x = 0.42 - 0.2 * up + S(t * 2) * 0.02; P.head.x = 0.62 - 0.7 * up; P.head.z = 0.12; P.armL.x = 0.12; P.armR.x = 0.16; P.armL.z = 0.12; P.armR.z = -0.1; P.armL.b = P.armR.b = 0.2; };
const DEEP = [0x05060f, 0x0a0d24, 0x141238], GLOW = [0x2436ff, 0x5a3cff, 0x8f7cff];
// t = seconds in. x.off = moves the body, x.lie = 1 flat / 0 upright, x.hide = the body is gone. dur = when it's over, near = how far away you stand
const ACT = {
  f_tomb: { dur: 3, go(x, c, t) {
    if (!x.g) { x.g = x.put('tomb'); x.g.position.copy(x.at(0, -6, 2.4)); x.g.rotation.y = x.yaw + Math.PI; x.fl = x.put('flower', x.a.f.hand.R); x.fl.position.set(0, -0.3, 0.2); x.fl.rotation.x = 1.4; }
    const u = c01((t - 0.4) / 0.35); x.g.position.y = x.p.y - 6.2 * (1 - u) ** 2 + 0.5 * S(Math.PI * c01((t - 0.75) / 0.25)) * -0.3;
    if (x.once('a', 0.42)) { c.fx.big.dust(x.p, 12, 2, 12, 3.4); c.fx.debris(x.p, 12, 0.7); c.fx.cracks(x.p, 0.9); c.say('slam', 0.8, 0.85, x.p); c.say('rumble', 0.5, 1.2, x.p); c.shake(0.35, x.p); }
    x.off.y = -3 * ez((t - 0.45) / 0.3); if (t > 0.72) x.hide = true;
    if (x.once('b', 1.7)) { x.fl.removeFromParent(); x.root.add(x.fl); x.fl.position.copy(x.at(0.5, 0.5, -0.8)); x.fl.rotation.set(0.25, 0, 0.2); c.say('drop', 0.4, 1, x.p); }
    if (t > 1.7 && x.every('s', 0.3)) c.show.emit('dot', x.at(0, 1, 0), { s: 0.3, box: 1.6, flat: 1, up: 1.8, sway: 0.6, life: 1.6, c: 0xd8e6ff });
    if (t > 2.65) x.g.position.y = x.p.y - 7 * ez((t - 2.65) / 0.35); if (t > 2.6) x.fl.visible = false; } },
  f_gift: { dur: 3.1, go(x, c, t) {
    if (!x.g) { x.g = x.put('gift'); x.g.rotation.y = x.yaw + 0.4; x.g.scale.setScalar(1.25); } const u = c01((t - 0.35) / 0.42), L = x.g.userData.lid, v = t - 1.75; x.g.position.copy(x.p); x.g.position.y += 18 * (1 - u * u);
    if (x.once('a', 0.77)) { c.fx.big.dust(x.p, 10, 2, 11, 3); c.fx.ring(x.p, 8, 0.35, 0xffffff); c.say('slam', 0.6, 1.3, x.p); c.shake(0.25, x.p); } if (t > 0.72) x.hide = true;
    if (t > 0.77) { const s = Math.exp(-(t - 0.77) * 8) * S((t - 0.77) * 26); x.g.scale.set(1.25 * (1 + 0.2 * s), 1.25 * (1 - 0.25 * s), 1.25 * (1 + 0.2 * s)); }
    if (v < 0) x.g.rotation.z = t > 1.05 ? S(t * 36) * 0.07 : 0; else { x.g.rotation.z = 0; L.position.set(v * 3, 2.85 + v * 16 - v * v * 14, 0); L.rotation.set(v * 5, 0, -v * 7); L.visible = v < 1.2; }
    if (x.once('b', 1.75)) { const p = x.up(3.6); c.show.emit('bit', p, { n: 70, s: 0.46, v: 12, up: 15, g: 16, drag: 0.9, spin: 10, life: 2.4, c: PARTY }); c.show.emit('star', p, { n: 22, s: 0.9, v: 14, up: 5, drag: 2, life: 0.9, c: PARTY }); c.show.emit('heart', p, { n: 10, s: 0.8, v: 8, up: 9, g: 9, life: 1.5, c: 0xff5c9a }); c.mfx.spin.wave(p, UP, 1, 10, 0.5, 0xffffff, { thick: 0.2 }); c.say('heavy', 0.6, 1.5, x.p); c.say('charge', 0.6, 1.8, x.p); c.shake(0.2, x.p); }
    if (t > 2.75) x.g.scale.setScalar(Math.max(0.01, 1.25 * (1 - (t - 2.75) / 0.3))); } },
  f_ice: { dur: 2.9, go(x, c, t) {
    x.stand = true; x.lie = 1 - ez((t - 0.35) / 0.45); x.off.y = 0.1; if (t > 0.2 && t < 1 && x.every('s', 0.02)) { const h = x.hand('R'), d = x.up(2 * ez((t - 0.3) / 0.4) + 0.6).sub(h).multiplyScalar(2.4); c.show.emit('snow', h, { s: 0.5, box: 0.2, life: 0.42, v: 1.5, spin: 4, grow: 1.6, dir: d, c: ICE }); }
    if (t > 0.75 && !x.g) { x.g = x.put('ice'); x.g.position.copy(x.p); x.g.rotation.y = x.yaw; c.say('drop', 0.8, 0.8, x.p); c.say('charge', 0.4, 1.9, x.p); c.mfx.spin.wave(x.up(0.3), UP, 1, 7, 0.5, 0x9fe4ff, { thick: 0.16 }); } if (x.g && t < 1.75) x.g.scale.setScalar(pop(t - 0.75));
    if (x.g && t < 1.75 && x.every('m', 0.12)) c.show.emit('puff', x.up(0.4), { s: 1.6, box: 1.6, flat: 1, v: 1, life: 1.1, a: 0.35, c: 0xdaf4ff });
    if (x.once('b', 1.78)) { x.hide = true; x.g.visible = false; const p = x.up(3); c.show.emit('bit', p, { n: 60, s: 0.7, box: 1.4, v: 15, up: 6, g: 26, drag: 0.6, spin: 9, life: 1.5, c: ICE, floor: x.p.y + 0.15 }); c.show.emit('snow', p, { n: 30, s: 0.7, v: 12, drag: 2, spin: 3, life: 1.4, c: ICE }); c.fx.debris(x.p, 10, 0.8); c.mfx.spin.wave(p, UP, 1, 12, 0.45, 0xffffff, { thick: 0.18 }); c.mfx.shock(x.p, 14, 0.5, 0x9fe4ff); c.say('crack', 1, 1.5, x.p); c.say('heavy', 0.7, 1.4, x.p); c.shake(0.4, x.p); } } },
  f_golf: { dur: 3.2, near: 3.1, go(x, c, t) {
    if (!x.g) { x.g = x.put('club', x.a.f.hand.R); x.g.rotation.x = -0.35; } x.g.visible = t < 2.9;
    if (x.once('h', 1.22)) { const p = x.up(0.8); c.fx.big.impact(p, 9, 0.3, 0xffffff); c.fx.big.dust(x.p, 8, 1.5, 12, 3); c.show.ring('star', p, { n: 14, s: 0.8, out: 16, drag: 3, life: 0.5, c: 0xffffff }); c.say('heavy', 1, 1.5, x.p); c.say('swingBig', 0.8, 1.3, x.p); c.shake(0.4, x.p); }
    if (t > 1.22) { const u = t - 1.22, d = Math.min(u, 1.15); x.off.copy(x.f).multiplyScalar(d * 62); x.off.y = 46 * d - 26 * d * d; x.spin = -d * 19; x.hide = u > 1.15; if (!x.hide && x.every('tr', 0.025)) c.show.emit('puff', x.body(), { s: 1.4, life: 0.7, grow: 1.8, a: 0.55, c: 0xffffff }); }
    if (x.once('tw', 2.37)) { const p = x.body(); c.show.emit('star', p, { n: 1, s: 7, box: 0, life: 0.5, grow: 0.1, r: 0, c: 0xffffff }); c.show.emit('star', p, { n: 10, s: 1.6, v: 14, drag: 3, life: 0.6, c: [0xffffff, 0x9ad0ff] }); c.say('charge', 0.6, 2, x.a.pos); } } },
  f_petal: { dur: 2.9, go(x, c, t) {
    x.off.y = 1.6 * ez(t / 0.8); x.spin = 0.15 * S(t * 5); if (t < 1 && x.every('s', 0.05)) { const q = t * 12; c.show.emit('petal', x.at(Math.cos(q) * 2.6, 0.5 + t * 2, S(q) * 2.6), { s: 0.5, box: 0.2, spin: 4, life: 0.9, up: 1.5, c: PET }); }
    if (x.once('b', 0.98)) { c.say('rise', 0.9, 0.9, x.p); c.say('rustle', 0.9, 1.1, x.p); c.say('swingBig', 0.5, 1, x.p); c.mfx.spin.wave(x.up(2), x.f, 1.4, 9, 0.45, 0xffd6e4, { thick: 0.14 }); } if (t > 1.15) x.hide = true;
    if (t > 0.95 && t < 1.75 && x.every('p', 0.016)) c.show.emit('petal', x.up(2), { n: 3, s: 0.62, box: 1.7, v: 4, up: 3.5, sway: 5, spin: 5, drag: 0.3, life: 2, dir: { x: x.f.x * 15, y: 3, z: x.f.z * 15 }, c: PET }); } },
  f_piano: { dur: 3, go(x, c, t) {
    if (!x.g) { x.g = x.put('piano'); x.g.rotation.y = x.yaw + Math.PI + 0.5; x.sh = 0; } const u = c01((t - 0.72) / 0.5), v = t - 1.22; x.g.visible = t > 0.72; x.g.position.copy(x.p); x.g.position.y += 46 * (1 - u * u); x.g.rotation.z = 0.25 * (1 - u);
    if (x.once('w', 0.45)) c.say('rise', 0.5, 0.55, x.p); if (x.once('h', 1.22)) { x.hide = true; c.fx.big.impact(x.up(1), 16, 0.45, 0xffffff); c.fx.big.dust(x.p, 18, 3, 18, 4.5); c.fx.cracks(x.p, 1.4); c.fx.debris(x.p, 18, 1.1); c.mfx.shock(x.p, 20, 0.6, 0xffffff); c.show.emit('note', x.up(3), { n: 14, s: 1, v: 12, up: 9, g: 9, life: 1.7, c: PARTY }); c.show.emit('note2', x.up(3), { n: 12, s: 1, v: 12, up: 9, g: 9, life: 1.7, c: PARTY }); c.say('slam', 1, 0.9, x.p); c.say('clank', 1, 0.7, x.p); c.say('drop', 0.9, 0.5, x.p); c.shake(0.7, x.p); }
    if (v > 0) { const s = Math.exp(-v * 9) * S(v * 24); x.g.scale.set(1 + 0.16 * s, 1 - 0.28 * s, 1 + 0.16 * s); x.g.rotation.z = 0.08 * (1 - Math.exp(-v * 9)); if (t > 2.6) x.g.position.y = x.p.y - 5.5 * ez((t - 2.6) / 0.4); } } },
  f_bolt: { dur: 2.8, go(x, c, t) {
    if (t < 1.05 && x.every('c', 0.05)) { const q = t * 9, r = 5 * (1 - t * 0.6); c.show.emit('puff', x.at(Math.cos(q) * r, 13, S(q) * r), { s: 5, life: 0.9, a: 0.6, c: 0x3a4460 }); c.show.emit('bolt', x.hand('R'), { s: 0.6, box: 0.5, v: 4, life: 0.25, c: 0xbcd8ff }); }
    if (x.once('r', 0.35)) c.say('rumble', 0.7, 1.4, x.p); x.off.y = 0.25 * Math.abs(S(t * 40)) * (t < 1.1 ? c01(t) : 0);
    if (x.once('b', 1.1)) { c.bolt(x.p, 60, 7); c.bolt(x.at(1.5, 0, 0.5), 44, 4); c.fx.big.impact(x.up(1), 18, 0.4, 0xdcebff); c.awk.column(x.p, 3.4, 60, 0.45, 0x8fc0ff); c.mfx.shock(x.p, 24, 0.6, 0x8fc0ff); c.fx.cracks(x.p, 1.5); c.fx.debris(x.p, 14, 1.1); c.say('slam', 1, 1.2, x.p); c.say('crack', 1, 0.8, x.p); c.shake(0.7, x.p); } if (x.once('b2', 1.3)) { c.bolt(x.at(-2, 0, -1), 40, 3); c.say('crack', 0.6, 1.3, x.p); }
    if (t > 1.16) x.hide = true; if (t > 1.16 && t < 2.4 && x.every('a', 0.05)) c.show.emit('puff', x.up(0.4), { s: 1.6, box: 1, flat: 1, up: 3.5, sway: 0.7, life: 1.5, grow: 2, a: 0.6, c: 0x1d1f2a }); if (t > 1.16 && t < 2.2 && x.every('e', 0.06)) c.show.emit('bolt', x.up(0.4), { s: 0.5, box: 1.6, flat: 1, up: 2, life: 0.2, c: 0xbcd8ff }); } },
  f_rocket: { dur: 4, go(x, c, t) {
    if (!x.g) { x.g = x.put('rocket'); x.g.rotation.y = x.yaw + Math.PI; } x.stand = true; x.lie = 1 - ez((t - 0.35) / 0.4); const v = Math.max(0, t - 1.95), y = v < 1.4 ? 10 * v + 26 * v * v : 65, sh = t > 1.35 && t < 1.95 ? S(t * 70) * 0.07 : 0; x.g.scale.setScalar(pop(t - 0.3)); x.g.visible = t > 0.3 && v < 1.4; x.g.position.copy(x.p).addScaledVector(x.f, 0.9); x.g.position.x += sh; x.g.position.y += y; x.off.copy(x.f).multiplyScalar(-0.55); x.off.y = y + 1.2 * (1 - x.lie); x.hide = v >= 1.4;
    if (x.once('p', 0.35)) { c.fx.big.dust(x.p, 7, 1.6, 8, 2.6); c.say('land', 0.7, 1, x.p); } if (t > 1.3 && t < 1.95 && x.every('f', 0.03)) c.show.emit('star', x.up(0.5), { n: 2, s: 0.5, v: 6, life: 0.3, c: [0xffffff, 0xff9a5a] }); if (x.once('z', 1.3)) c.say('dash', 0.5, 1.8, x.p);
    if (x.once('go', 1.95)) { c.mfx.shock(x.p, 20, 0.6, 0xff9a5a); c.fx.big.dust(x.p, 18, 3, 20, 4.5); c.fx.cracks(x.p, 1); c.say('slam', 0.9, 1, x.p); c.say('dash', 1, 0.5, x.p); c.shake(0.5, x.p); } if (v > 0 && v < 1.4 && x.every('j', 0.016)) { const p = x.g.position.clone(); p.y += 0.4; c.show.emit('flame', p, { n: 2, s: 2.2, box: 0.3, life: 0.4, grow: 0.2, r: Math.PI, c: [0xff4a1a, 0xff9a5a, 0xffffff], dir: { x: 0, y: -14, z: 0 } }); c.show.emit('puff', p, { s: 2.4, v: 2, life: 1.5, grow: 2, a: 0.6, c: 0xe6ebf2 }); }
    if (x.once('boom', 3.35)) { const p = x.up(66); fireworks(c, p, 1.6); c.say('ko', 0.9, 1.3, x.a.pos); c.say('slam', 0.6, 1.6, x.a.pos); } } },
  f_ufo: { dur: 3.6, go(x, c, t) {
    if (!x.g) { x.g = x.put('ufo'); x.beam = x.g.userData.beam; } const inn = ez(t / 0.95), out = Math.max(0, t - 2.75), u = c01((t - 1.25) / 1.15); x.g.position.copy(x.p); x.g.position.addScaledVector(x.f, 46 * (1 - inn) + out * out * 160); x.g.position.y += 15 + 14 * (1 - inn) + out * 45 + S(t * 3) * 0.3; x.g.rotation.z = 0.35 * (1 - inn); x.g.rotation.x = -out * 0.6; x.g.visible = out < 0.75;
    x.beam.visible = t > 1.05 && t < 2.6; x.beam.scale.set(0.9 + 0.1 * S(t * 30), 14.5 * ez((t - 1.05) / 0.2), 0.9 + 0.1 * S(t * 30)); x.off.y = 13 * u * u * (3 - 2 * u); x.spin = u * 3; x.yawAdd = t * 2.5 * u; x.hide = t > 2.38; x.stand = t > 1.25;
    if (x.once('in', 0.1)) c.say('hum', 0.5, 1.7, x.p); if (x.once('b', 1.05)) { c.say('charge', 0.8, 1.4, x.p); c.mfx.spin.wave(x.up(0.3), UP, 1, 8, 0.6, 0x6affd8, { thick: 0.14 }); } if (t > 1.1 && t < 2.4 && x.every('r', 0.28)) c.mfx.spin.wave(x.up(1 + 12 * (((t - 1.1) / 0.28 | 0) % 4) / 4), UP, 3.4, 2, 0.5, 0xaefff0, { thick: 0.1 }); if (t > 1.1 && t < 2.5 && x.every('s', 0.04)) c.show.emit('star', x.up(0.4), { s: 0.4, box: 3, flat: 1, up: 13, life: 0.9, c: [0x6affd8, 0xffffff] });
    if (x.once('got', 2.4)) c.say('bubble', 0.9, 1, x.p); if (x.once('zip', 2.8)) c.say('rise', 1, 1.5, x.p); if (x.once('tw', 3.45)) c.show.emit('star', x.g.position, { n: 1, s: 9, box: 0, life: 0.45, grow: 0.1, r: 0, c: 0xffffff }); } },
  f_snow: { dur: 3, near: 9, go(x, c, t) {
    if (!x.g) { x.g = x.put('snowball'); x.from = V(); } const k = ez((t - 0.2) / 0.85), v = c01((t - 1.22) / 0.3), h = x.a.pos; if (t < 1.22) x.from.set(h.x, h.y + 5.6 + 4 * k, h.z); x.g.visible = t > 0.2;
    if (t < 1.52) { x.g.position.lerpVectors(x.from, x.up(2.6), v); x.g.position.y += 5 * S(Math.PI * v); x.g.scale.setScalar(Math.max(0.01, k)); x.g.rotation.x = v * 4; if (t < 1.1 && x.every('s', 0.03)) { const q = Math.random() * TAU; c.show.emit('snow', { x: x.from.x + Math.cos(q) * 7, y: x.from.y - 2, z: x.from.z + S(q) * 7 }, { s: 0.5, life: 0.45, spin: 3, c: 0xffffff, dir: { x: -Math.cos(q) * 13, y: 4, z: -S(q) * 13 } }); } }
    else { const w = t - 1.52, s = Math.exp(-w * 8) * Math.cos(w * 20); x.g.scale.set(1.12 + 0.18 * s, 0.72 - 0.24 * s, 1.12 + 0.18 * s); x.g.position.y = x.p.y + 1.2 - 5.4 * ez((t - 2.5) / 0.45); }
    if (x.once('g', 0.25)) c.say('charge', 0.6, 0.9, x.p); if (x.once('th', 1.22)) c.say('swingBig', 0.9, 0.8, x.p); if (x.once('h', 1.52)) { x.hide = true; c.show.emit('snow', x.up(1), { n: 46, s: 0.8, v: 19, up: 9, g: 13, drag: 0.8, spin: 4, life: 1.8, c: ICE }); c.show.emit('puff', x.up(1), { n: 20, s: 4, v: 12, drag: 2, life: 1.1, grow: 1.8, a: 0.7, c: 0xffffff }); c.fx.cracks(x.p, 1.1); c.mfx.shock(x.p, 18, 0.6, 0xffffff); c.say('slam', 0.9, 0.9, x.p); c.shake(0.5, x.p); } } },
  f_hole: { dur: 3.3, go(x, c, t) {
    if (!x.g) x.g = x.put('hole'); const cl = ez((t - 2.1) / 0.16), s = 6.4 * pop((t - 0.2) * 0.8) * (1 - cl); x.g.position.copy(x.p); x.g.scale.set(Math.max(0.01, t > 0.2 ? s : 0), 1, Math.max(0.01, t > 0.2 ? s : 0)); const u = c01((t - 0.75) / 1.15), q = u * u * 11; x.off.set(Math.cos(q) * 2.4 * S(Math.PI * u), 0.7 * S(Math.PI * c01(u * 2)) - 5 * u ** 3, S(q) * 2.4 * S(Math.PI * u)); x.yawAdd = q * 1.4; x.size = 1 - 0.75 * u * u; if (u >= 1) x.hide = true;
    if (x.once('o', 0.2)) { c.say('charge', 0.8, 0.6, x.p); c.mfx.shock(x.p, 11, 0.6, 0xb45cff); } if (t > 0.35 && t < 2.05 && x.every('i', 0.02)) { const a = Math.random() * TAU, r = 9; c.show.emit(Math.random() < 0.5 ? 'star' : 'dot', x.at(Math.cos(a) * r, 0.3 + Math.random() * 2, S(a) * r), { s: 0.5, box: 0, life: 0.6, grow: 0.2, c: [0xb45cff, 0xffffff, 0x7a5cff], dir: { x: -Math.cos(a) * 13 + S(a) * 7, y: -1, z: -S(a) * 13 - Math.cos(a) * 7 } }); } if (t > 0.5 && t < 2 && x.every('r', 0.4)) c.mfx.spin.wave(x.up(0.4), UP, 9, 2, 0.5, 0xb45cff, { thick: 0.1 });
    if (x.once('c', 2.24)) { c.show.emit('star', x.up(0.6), { n: 30, s: 1, v: 18, up: 8, drag: 2, life: 0.9, c: [0xb45cff, 0xffffff, 0x24e0c4] }); c.awk.column(x.p, 1.4, 40, 0.35, 0xb45cff); c.mfx.spin.wave(x.up(0.5), UP, 0.5, 14, 0.5, 0xffffff, { thick: 0.16 }); c.fx.cracks(x.p, 0.9); c.say('slam', 0.9, 1.3, x.p); c.shake(0.45, x.p); } } },
  // Shadow Oath: wave the sign in, push it, and call their shadow up out of them. shade.mjs looks after it from there
  f_shade: { dur: 6.4, near: 6.4, go(x, c, t) {
    if (!x.g) { x.spec = c.shades.specOf(x.d); x.a.oathAt = performance.now(); for (const s of c.shades.crew(x.a)) s.die(true); x.g = sign(x.spec.name); x.root.add(x.g); x.ds.push(x.g); x.g.rotation.y = x.yaw + Math.PI; c.shades.warm(); } x.stand = (P) => SLUMP(P, t); x.lie = 1 - ez((t - 0.05) / 0.4);
    const u = ez((t - 0.28) / 0.26), q = c01((t - 0.86) / 0.12); x.g.visible = t > 0.28 && q < 1; x.g.position.copy(x.at(-3.4 * (1 - u) + 0.15, 3.5 + 0.05 * S(t * 5), -3.3)); x.g.scale.set((0.3 + 0.7 * u) * (1 + 0.3 * q), Math.max(0.01, 1 - q), 1); x.g.material.opacity = u * (t < 0.6 ? 0.65 + 0.35 * S(t * 90) : 1);
    if (x.once('s', 0.28)) { c.say('rise', 0.6, 1.7, x.p); c.say('swing', 0.5, 1.3, x.p); } if (x.once('k', 0.84)) { c.say('clank', 0.6, 1.8, x.p); const p = x.at(0.15, 3.5, -3.3); c.show.emit('star', p, { n: 8, s: 0.6, box: 1.4, v: 7, life: 0.35, c: [0xffffff, 0x7fd8ff] }); c.mfx.spin.wave(p, x.f, 0.6, 4.5, 0.25, 0x7fd8ff, { thick: 0.16 }); }
    const F = c.shades.fx; if (x.a === c.me) for (const k of [1.1, 1.8, 2.1]) if (x.once('e' + k, k)) c.shades.extra(); if (x.once('d1', 0.95)) F.disk(x.p, 7, 3.8, { open: 1.4 }); if (x.once('d2', 2.4)) { F.disk(x.p, 15, 2.6, { open: 1.2 }); F.hole(x.up(16), 11, 2.35); F.burst(x.up(2), 18, 18, 1); } if (t > 3.2 && t < 4.5 && x.every('rk', c.low ? 0.4 : 0.2)) { const a = Math.random() * TAU, r = 6 + Math.random() * 8, q = x.at(Math.cos(a) * r, 0, S(a) * r); q.y = c.ground(q.x, q.z); F.rock(q); }
    if (t > 0.95 && t < 4.6) {      // it comes up out of them, slowly and then all at once
      const v = c01((t - 0.95) / 3.4); if (x.every('b', 0.11)) c.show.emit('bolt', x.up(1.2), { n: 2, s: 0.9, box: 1.5, life: 0.16, c: [0x9fe4ff, 0xffffff, 0x6f8cff] }); if (x.every('f', 0.028)) { const a = t * 9, r = 3.6 - 1.2 * v; for (const k of [0, Math.PI]) c.show.emit('puff', x.at(Math.cos(a + k) * r, 0.3 + (t * 2.1 + k) % 1.6, S(a + k) * r), { s: 2 + v, add: 0.8, up: 5 + 6 * v, life: 0.6, grow: 0.5, a: 0.55, c: GLOW }); }
      if (x.every('p', 0.06)) { const a = -t * 5; c.show.emit('puff', x.at(Math.cos(a) * 2.6, 0.5, S(a) * 2.6), { s: 2.2 + 1.4 * v, up: 5 + 4 * v, sway: 2, life: 0.9, grow: 1.6, a: 0.75, c: DEEP }); } if (x.every('w', 0.34)) c.mfx.spin.wave(x.up(0.5 + 4 * v), UP, 4.6, 1.4, 0.4, x.n.w % 2 ? 0x3a4cff : 0x8f7cff, { thick: 0.2 });
      if (x.every('st', 0.04)) { const a = Math.random() * TAU, r = 2 + Math.random() * 6 * v; c.show.emit('star', x.at(Math.cos(a) * r, 0.3, S(a) * r), { s: 0.8, box: 0, up: 6 + 10 * v, life: 0.9, spin: 2, sway: 2, c: [0xffffff, 0x8fe9ff, 0xff9cf0, 0xb79cff] }); } if (t > 3.6 && x.every('in', 0.05)) { const a = Math.random() * TAU, e = Math.random() * 6; c.awk.streak(x.at(Math.cos(a) * 9, e, S(a) * 9), x.up(3).sub(x.at(Math.cos(a) * 9, e, S(a) * 9)), 7, 0.28, 0.24, Math.random() < 0.5 ? 0x7fe9ff : 0xd07dff); }
      if (t > 2.4 && x.every('y', 0.07)) { const a = Math.random() * TAU; c.awk.streak(x.at(Math.cos(a) * 3, 1 + Math.random() * 4, S(a) * 3), V(S(a), 0.5, Math.cos(a)), 8, 0.3, 0.22, Math.random() < 0.5 ? 0xdfeaff : 0x4a5cff); }
    }
    if (x.once('r', 1)) c.say('rumble', 0.8, 0.9, x.p); if (x.once('r2', 2.4)) { c.say('rumble', 1, 0.7, x.p); c.say('rise', 1, 0.5, x.p); c.shake(0.35, x.p); } if (x.once('r3', 3.5)) { c.say('charge', 0.9, 0.7, x.p); c.shake(0.25, x.p); } if (t > 2.4 && t < 4.6 && x.every('sh', 0.2)) c.shake(0.1 + 0.1 * (t - 2.4), x.p);
    if (x.once('up', 4.64)) { x.hide = true; F.burst(x.up(2.5), 34, 30, 1.4); c.gfx.boom(x.up(2.5), 3.7, 0.5, 1); c.gfx.boom(x.at(2, 4.5, 1), 2.6, 0.6, 1); for (const [n, k] of [[UP, 30], [V(1, 0.4, 0), 18], [V(0, 0.4, 1), 18]]) c.mfx.spin.wave(x.up(3), n, 1, k, 0.6, 0xb04cff, { thick: 0.1 }); if (!(x.a.ko > 0)) c.shades.raise(x.a, x.spec, x.p, x.yaw + Math.PI, { demo: c.demo(x.d) }); c.mfx.shock(x.p, 14, 0.5, 0xffffff); c.awk.column(x.p, 3, 46, 0.5, 0x6a7cff); c.bolt(x.p, 50, 5); c.fx.cracks(x.p, 1.4); c.fx.big.dust(x.p, 14, 2.6, 18, 4); c.show.emit('puff', x.up(1.5), { n: 16, s: 3.4, box: 1.4, v: 7, up: 4, life: 1.2, a: 0.85, drag: 1.5, c: DEEP }); c.show.emit('puff', x.up(1.5), { n: 22, add: 0.8, a: 0.7, s: 2.2, box: 1.6, v: 6, up: 8, life: 0.8, c: GLOW }); c.say('slam', 1, 0.75, x.p); c.say('crack', 1, 0.7, x.p); c.shake(0.8, x.p); }
    c.shades.film.step(x, t); } },
  // Wombo Combo: you blast off into the sky and land on them. All of it is in combo.mjs
  f_combo: { dur: COMBO_T.end, near: COMBO.near, go: combo },
  // Boxed Up: a cube that swallows them. All of it is in boxed.mjs
  f_boxed: { dur: BOXED_T.end, near: BOXED.near, close: BOXED.close, go: boxed },
  f_dance: { dur: 5.4, near: 6, tune: 'dj', go(x, c, t) {
    if (!x.g) { x.g = x.put('floor'); x.g.rotation.y = x.yaw; } const b = t * 128 / 60, en = ez((t - 5) / 0.35); x.g.position.copy(x.p).addScaledVector(x.f, -3); x.g.position.y += -0.3 * (1 - ez(t / 0.25)) - 0.4 * en; x.g.scale.set(pop(t), 1, pop(t));
    x.stand = true; x.lie = 1 - ez((t - 0.3) / 0.4); x.off.y = 0.25 + (t > 0.7 ? 0.45 * Math.abs(S(b * Math.PI)) : 0); x.bz = t > 0.7 ? S(b * Math.PI / 2) * 0.3 : 0; x.yawAdd = t > 0.7 ? S(b * Math.PI / 4) * 0.8 : 0;
    if (x.every('b', 60 / 128) && t < 4.6) { const i = Math.floor(b); c.mfx.spin.wave(x.g.position.clone().setY(x.p.y + 0.4), UP, 2, 10, 0.45, PARTY[i % 5], { thick: 0.14 }); c.show.emit(i % 2 ? 'note' : 'note2', x.at((Math.random() - 0.5) * 8, 4, -3), { s: 0.8, up: 3, sway: 1.5, life: 1.2, c: PARTY }); }
    if (t > 3.3 && t < 4.5 && x.every('f', 0.03)) for (const s of [-6, 6]) c.show.emit('flame', x.at(s, 0.3, -3), { s: 1.4, box: 0.3, up: 13, life: 0.5, grow: 0.3, c: PARTY });
    if (x.once('z', 4.52)) { x.hide = true; const p = x.up(3); fireworks(c, p, 1); c.show.emit('bit', p, { n: 60, s: 0.5, v: 14, up: 13, g: 14, drag: 0.8, spin: 9, life: 2.2, c: PARTY }); c.mfx.shock(x.p, 22, 0.6, 0xffffff); c.awk.column(x.p, 2.4, 50, 0.45, 0xff5c9a); c.say('slam', 0.9, 1.2, x.p); c.say('ko', 0.6, 1.4, x.p); c.shake(0.5, x.p); } } },
};
export function fireworks(c, p, k = 1) {
  const A = PARTY[Math.floor(Math.random() * 5)], B = PARTY[Math.floor(Math.random() * 5)]; c.show.emit('star', p, { n: Math.round(46 * k), s: 1.2 * k, box: 0, v: 24 * k, drag: 1.7, g: 5, life: 1.5, c: [A, 0xffffff] }); c.show.emit('dot', p, { n: Math.round(30 * k), s: 0.8 * k, box: 0, v: 34 * k, drag: 2.2, g: 5, life: 1.7, c: B }); c.mfx.spin.wave(new THREE.Vector3(p.x, p.y, p.z), UP, 1, 9 * k, 0.5, A, { thick: 0.14 });
}

class Fin {
  constructor(st, a, d, id, yaw) {
    const D = ACT[id]; Object.assign(this, { st, a, d, id, D, t: 0, n: {}, ds: [], yaw, p: d.pos.clone(), off: V(), lie: 1, spin: 0, bz: 0, yawAdd: 0, size: 1, hide: false, stand: false, over: false, after: 0 }); this.f = V(S(yaw), 0, Math.cos(yaw)); this.p.y = st.c.ground(d.pos.x, d.pos.z);
    this.root = new THREE.Group(); st.c.scene.add(this.root); d.show = this; d.locked = true; d.override = null; d.move = null; d.attack = null; d.brace = undefined; d.tumble = d.spinX = 0; d.spinZ = 0; d.vel.set(0, 0, 0); d.pos.y = this.p.y; d.lie = 1; d.f.rag.stop(); d.yaw = d.vyaw = yaw + Math.PI; d.shown = true;
    if (D.tune) this.beat = st.c.beats.start(D.tune);
  }
  put(name, par) { const o = PROPS[name](); (par || this.root).add(o); this.ds.push(o); return o; }
  at(x = 0, y = 0, z = 0) { return V(this.p.x + this.f.z * x + this.f.x * z, this.p.y + y, this.p.z - this.f.x * x + this.f.z * z); }      // z = away from whoever is doing it
  up(y) { return V(this.p.x, this.p.y + y, this.p.z); }
  body() { return V(this.p.x + this.off.x, this.p.y + this.off.y + 1, this.p.z + this.off.z); }
  hand(k) { return this.a.f.hand[k].getWorldPosition(V()); }
  every(k, s) { const i = Math.floor(this.t / s); if (this.n[k] === i) return false; this.n[k] = i; return true; }
  once(k, at) { if (this.n[k] || this.t < at) return false; this.n[k] = 1; return true; }
  step(dt) {
    const c = this.st.c; this.t += dt; this.D.go(this, c, this.t); const d = this.d; d.lie = this.lie; d.override = this.stand === true ? LIMP : this.stand || null; d.vel.set(0, 0, 0);
    for (const o of this.ds) if (o.userData.tick) o.userData.tick(this.t, 0); if (this.beat) c.beats.near(this.beat, this.p, c.ear());
  }
  // called after the body has been posed for this frame
  paint() { const r = this.d.f.root; if (this.over) { r.visible = false; return; } r.position.add(this.off); r.rotation.y += this.yawAdd; this.d.f.spin.rotation.x += this.spin; this.d.f.spin.rotation.z += this.bz; r.scale.setScalar(this.size); r.visible = !this.hide; }
  clean() { for (const o of this.ds) dump(o); this.ds = []; this.root.removeFromParent(); this.st.c.beats.stop(this.beat); this.beat = null; }
  // the show is over: they stay out of sight until they're back in the fight
  finish() { if (this.over) return; this.over = true; this.clean(); const d = this.d; d.locked = false; d.override = null; d.lie = 1; d.f.root.scale.setScalar(1); if (!d.remote) d.ko = Math.min(d.ko, 0.4); }
  drop() { this.over = true; this.clean(); const d = this.d; if (d.show === this) { d.show = null; d.locked = false; d.override = null; d.f.root.scale.setScalar(1); d.f.root.visible = true; } }
}

export class Finishers {
  // c = the same helpers emote-fx.mjs gets, and: ground(x, z), here(d) = are they still in the game
  constructor(c) { this.c = c; this.on = []; }
  near(id) { const A = ACT[id]; return this.c.room() && A.close || A.near || 7; }      // close = for the shop, where they both have to fit in the window
  // may this one be shown off on right now?
  ok(d) { return d && d.ko > 0 && !d.shown && !d.show && !d.locked && !d.move && d.f.root.visible; }
  start(a, d, id, yaw) { if (!ACT[id] || d.show || this.on.length >= 4) return null; const x = new Fin(this, a, d, id, yaw); this.on.push(x); return x; }
  update(dt) {
    for (let i = this.on.length - 1; i >= 0; i--) {
      const x = this.on[i]; if (!this.c.here(x.d) || !x.d.f.root.parent) { x.drop(); this.on.splice(i, 1); continue; }
      if (!x.over) { try { x.step(dt); } catch (e) { console.warn('Finisher stopped', e); x.finish(); } if (x.t >= x.D.dur) x.finish(); }
      else if ((x.after += dt) > 8 || !(x.d.ko > 0)) { x.drop(); this.on.splice(i, 1); }
    }
  }
  clear() { for (const x of this.on) x.drop(); this.on.length = 0; }
}
