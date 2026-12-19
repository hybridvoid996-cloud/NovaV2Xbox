import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as THREE from '../Public/vendor/three/three.module.min.js';
import { byId, onSale } from '../Public/src/battleground/items.mjs';

const body = async (f) => (await readFile(new URL('../Public/src/battleground/' + f, import.meta.url), 'utf8')).replace(/^import .*;\r?\n/gm, '').replace(/^export \{.*\r?\n/gm, '').replace(/^export /gm, '');
const fx = new Function('THREE', 'SKY', await body('combo-fx.mjs') + '\nreturn { Back, Sprites, Streaks, Lens, Zig, White, Blocks, K };')(THREE, () => '');
const ctx2d = new Proxy({}, { get: () => () => {}, set: () => true }), doc = { createElement: () => ({ getContext: () => ctx2d }) };
const { Combo, COMBO, T, play } = new Function('THREE', ...Object.keys(fx), 'document', await body('combo.mjs') + '\nreturn { Combo, COMBO, T, play };')(THREE, ...Object.values(fx), doc);
const any = () => new Proxy(function () {}, { get: (t, k) => k === Symbol.toPrimitive ? () => 0 : any(), apply: () => any() });
const blank = () => { const P = { bob: 0, bx: 0, by: 0, bz: 0, sx: 0, sz: 0 }; for (const k of ['head', 'torso', 'armL', 'armR', 'legL', 'legR']) P[k] = { x: 0, y: 0, z: 0, b: 0, f: 0, px: 0, py: 0, pz: 0 }; return P; };

test('it is in the shop for coins and stays there', () => { const i = byId.f_combo; assert.equal(i.kind, 'Finisher'); assert.equal(i.cost, 15000); assert.equal(onSale(i, Date.UTC(2040, 0, 1)), true); });
test('the shots are in order and it is over before the emote is', () => { const v = Object.values(T); for (let i = 1; i < v.length; i++) assert.ok(v[i] > v[i - 1], Object.keys(T)[i]); });
test('your body never breaks, goes up into the sky and is back on the floor at the end', () => {
  const at = (t) => { const P = blank(); COMBO.pose(P, t); for (const k in P) for (const v of typeof P[k] === 'object' ? Object.values(P[k]) : [P[k]]) assert.ok(Number.isFinite(v), k + ' at ' + t); return P; };
  for (let t = 0; t <= 14; t += 0.02) at(t); assert.ok(Math.abs(at(1).bob) < 0.7, 'a hop with the kick, no more'); assert.ok(at(6).bob > COMBO.sky - 1); assert.ok(Math.abs(at(13.7).bob) < 0.1); assert.ok(Math.abs(at(13.9).by) < 0.01, 'facing the way it started');
});

const geo = new THREE.BoxGeometry(1, 1, 1); geo.computeBoundingBox();
const fighter = () => { const f = { root: new THREE.Group(), j: {}, hand: {}, eyes: [], mats: [], parts: { geos: { head: geo, torso: geo } }, update(dt, s) { s.override(blank(), f); } }; for (const k of ['head', 'torso', 'armL', 'armR', 'legL', 'legR']) f.root.add(f.j[k] = new THREE.Group()); for (const k of ['L', 'R']) f.j['arm' + k].add(f.hand[k] = new THREE.Group()); return f; };
// one playing from start to finish. who = which of the two you are, or somebody else
function run(who, { until = 99, room = false } = {}) {
  const person = () => ({ f: fighter(), pos: new THREE.Vector3(), guard: 0, emote: null }), a = person(), d = person(), me = who === 'a' ? a : who === 'd' ? d : person(), hud = []; d.pos.z = COMBO.near; a.emote = { id: 'f_combo', t: 0, dur: 14 };
  const camera = new THREE.PerspectiveCamera(60, 1.78), c = { me, camera, scene: new THREE.Scene(), low: false, show: any(), mfx: any(), awk: any(), fx: any(), shades: any(), beats: { start: () => ({}), stop() {} }, say() {}, shake() {}, ground: () => 0, room: () => room, calm: () => false, hud: (v) => hud.push(v), flash() {}, grade() {}, shot: null, cine(v) { if (v) for (const k of ['yaw', 'pitch', 'dist', 'fov']) assert.ok(Number.isFinite(v[k]), k); c.shot = v; }, turn() {} };
  c.combo = new Combo(c); const seen = new Set(), x = { a, d, p: d.pos.clone(), f: new THREE.Vector3(0, 0, 1), yaw: 0, t: 0, n: {}, over: false, hide: false, at: (q = 0, y = 0, z = 0) => new THREE.Vector3(d.pos.x + q, y, d.pos.z + z), up: (y) => new THREE.Vector3(d.pos.x, y, d.pos.z), once(k, t) { if (this.n[k] || this.t < t) return false; return this.n[k] = 1; }, every(k, s) { const i = Math.floor(this.t / s); if (this.n[k] === i) return false; this.n[k] = i; return true; } };
  let steps = 0; while (x.t < T.end && x.t < until) { x.t += 1 / 30; play(x, c, x.t); c.combo.step(); if (c.combo.look) for (const k in c.combo.look) assert.ok(Number.isFinite(c.combo.look[k]), k + ' at ' + x.t); seen.add(camera.layers.mask); steps++; } return { x, c, me, a, d, hud, seen, camera, steps };
}
test('the two people in it see the film, and get the game back after', () => {
  for (const who of ['a', 'd']) { const r = run(who); assert.deepEqual([...r.seen].sort(), [1, 2]); assert.equal(r.camera.layers.mask, 1); assert.equal(r.c.combo.on, false); assert.equal(r.c.shot, null); assert.equal(r.hud.at(-1), true); assert.equal(r.x.hide, true); if (who === 'a') assert.ok(r.me.guard > 0); }
});
test('everybody else only sees the arena, and the shop skips the part in space', () => {
  const r = run('x'); assert.deepEqual([...r.seen], [1]); assert.equal(r.c.shot, null); assert.equal(r.x.hide, true); const s = run('a', { room: true }); assert.deepEqual([...s.seen], [1]); assert.ok(s.steps < r.steps / 2);
});
test('if one of them leaves halfway the camera and the picture go back to normal', () => {
  const r = run('a', { until: 6 }); assert.equal(r.camera.layers.mask, 2); r.x.over = true; for (let i = 0; i < 6; i++) r.c.combo.step(); assert.equal(r.c.combo.on, false); assert.equal(r.camera.layers.mask, 1); assert.equal(r.c.shot, null); assert.equal(r.c.combo.look, null); assert.ok(r.a.emote.dur < 1);
});
