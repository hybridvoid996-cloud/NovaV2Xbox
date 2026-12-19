import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as THREE from '../Public/vendor/three/three.module.min.js';
import { byId, onSale } from '../Public/src/battleground/items.mjs';

const body = async (f) => (await readFile(new URL('../Public/src/battleground/' + f, import.meta.url), 'utf8')).replace(/^import .*;\r?\n/gm, '').replace(/^export \{.*\r?\n/gm, '').replace(/^export /gm, '');
const fx = new Function('THREE', await body('boxed-fx.mjs') + '\nreturn { Dice, Arms, Jaw, Over, Snap, clock, dieProp };')(THREE);
const { Boxed, BOXED, T, play } = new Function('THREE', ...Object.keys(fx), await body('boxed.mjs') + '\nreturn { Boxed, BOXED, T, play };')(THREE, ...Object.values(fx));
const any = () => new Proxy(function () {}, { get: (t, k) => k === Symbol.toPrimitive ? () => 0 : any(), apply: () => any() });
const blank = () => { const P = { bob: 0, bx: 0, by: 0, bz: 0, sx: 0, sz: 0 }; for (const k of ['head', 'torso', 'armL', 'armR', 'legL', 'legR']) P[k] = { x: 0, y: 0, z: 0, b: 0, f: 0, px: 0, py: 0, pz: 0 }; return P; };
const sane = (P, w) => { for (const k in P) for (const v of typeof P[k] === 'object' ? Object.values(P[k]) : [P[k]]) assert.ok(Number.isFinite(v), k + ' at ' + w); };

test('it is in the shop for coins and stays there', () => { const i = byId.f_boxed; assert.equal(i.kind, 'Finisher'); assert.equal(i.cost, 18000); assert.equal(onSale(i, Date.UTC(2040, 0, 1)), true); });
test('everything happens in order', () => { const v = Object.values(T); for (let i = 1; i < v.length; i++) assert.ok(v[i] > v[i - 1], Object.keys(T)[i]); });
test('your body never breaks and ends up standing the way it started', () => {
  const at = (t) => { const P = blank(); BOXED.pose(P, t); sane(P, t); return P; }; for (let t = 0; t <= 14; t += 0.02) at(t); const e = at(13.4); assert.ok(Math.abs(e.bob) < 0.05); assert.ok(Math.abs(e.by) < 0.01); assert.equal(e.head.y, 0);
});

const fighter = () => { const f = { root: new THREE.Group(), j: {}, hand: {}, cur: blank() }; for (const k of ['head', 'torso', 'armL', 'armR', 'legL', 'legR']) f.root.add(f.j[k] = new THREE.Group()); for (const k of ['L', 'R']) f.j['arm' + k].add(f.hand[k] = new THREE.Group()); return f; };
const world = () => { const person = () => ({ f: fighter(), pos: new THREE.Vector3(), guard: 0, emote: null }); return { person, c: null }; };
function setup(who, room = false) {
  const { person } = world(), a = person(), d = person(), me = who === 'a' ? a : who === 'd' ? d : person(), hud = []; d.pos.z = BOXED.near; a.emote = { id: 'f_boxed', t: 0, dur: 13.4 };
  const c = { me, camera: new THREE.PerspectiveCamera(60, 1.78), scene: new THREE.Scene(), low: false, show: any(), mfx: any(), awk: any(), fx: any(), combo: { ready() {}, eye: { draw() {} } }, say() {}, shake() {}, ground: () => 0, room: () => room, calm: () => false, hud: (v) => hud.push(v), shot: null, cine(v) { if (v) for (const k of ['yaw', 'pitch', 'dist', 'fov']) assert.ok(Number.isFinite(v[k]), k); c.shot = v; }, turn() {} };
  c.boxed = new Boxed(c); const show = (A, D) => ({ a: A, d: D, p: D.pos.clone(), f: new THREE.Vector3(0, 0, 1), yaw: 0, t: 0, n: {}, over: false, hide: false, size: 1, up: (y) => new THREE.Vector3(D.pos.x, y, D.pos.z), once(k, t) { if (this.n[k] || this.t < t) return false; return this.n[k] = 1; }, every(k, s) { const i = Math.floor(this.t / s); if (this.n[k] === i) return false; this.n[k] = i; return true; } });
  return { c, a, d, me, hud, show, person, x: show(a, d) };
}
function run(who, { until = 99, room = false } = {}) {
  const w = setup(who, room), { c, x } = w; let steps = 0, shots = new Set(), panel = 0, lid = 0;
  while (x.t < T.end && x.t < until) {
    x.t += 1 / 30; play(x, c, x.t); const s = c.boxed.sets.find((q) => q.x === x); if (typeof x.stand === 'function') { const P = blank(); x.stand(P); sane(P, x.t); } assert.ok(Number.isFinite(x.size) && x.size > 0); for (const v of s.dice.m.instanceMatrix.array) assert.ok(Number.isFinite(v), 'blocks at ' + x.t); for (const v of s.arms.p) assert.ok(Number.isFinite(v), 'cords at ' + x.t);
    c.boxed.step(); if (c.shot) shots.add(c.shot.cut); if (c.boxed.look) for (const k in c.boxed.look) assert.ok(Number.isFinite(c.boxed.look[k]), k + ' at ' + x.t); panel = Math.max(panel, c.boxed.over.u.pan.value); lid = Math.max(lid, c.boxed.over.u.lid.value); steps++;
  } return { ...w, steps, shots, panel, lid };
}
test('the two people in it see the film, and get the game back after', () => {
  for (const who of ['a', 'd']) { const r = run(who); assert.equal(r.shots.size, 7); assert.ok(r.panel >= 1); assert.ok(r.lid > 0.99); assert.equal(r.c.boxed.on, false); assert.equal(r.c.shot, null); assert.equal(r.c.boxed.over.m.visible, false); assert.equal(r.hud.at(-1), true); assert.equal(r.x.hide, true); if (who === 'a') assert.ok(r.me.guard > 0); }
});
test('everybody else sees it in the arena, and the shop skips the waiting about', () => {
  const r = run('x'); assert.equal(r.shots.size, 0); assert.equal(r.panel, 0); assert.equal(r.x.hide, true); const s = run('a', { room: true }); assert.equal(s.shots.size, 0); assert.ok(s.steps < r.steps - 20);
});
test('if one of them leaves halfway the camera and the blocks go', () => {
  const r = run('a', { until: 7 }); assert.equal(r.c.boxed.on, true); r.x.over = true; for (let i = 0; i < 6; i++) r.c.boxed.step(); assert.equal(r.c.boxed.on, false); assert.equal(r.c.shot, null); assert.equal(r.c.boxed.look, null); assert.equal(r.c.boxed.sets[0].m.visible, false); assert.ok(r.a.emote.dur < 1);
});
test('two at once have blocks of their own, and they are used again after', () => {
  const w = setup('x'), y = w.show(w.person(), w.person()); for (const x of [w.x, y]) { x.t = 5; play(x, w.c, 5); } const M = w.c.boxed; assert.equal(M.sets.length, 2); assert.notEqual(M.sets[0].x, M.sets[1].x); for (let i = 0; i < 6; i++) M.step(); assert.ok(M.sets.every((s) => !s.x && !s.m.visible)); play(w.show(w.person(), w.person()), w.c, 1); assert.equal(M.sets.length, 2);
});
