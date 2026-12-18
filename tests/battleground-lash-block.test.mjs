import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

const read = f => readFile(new URL('../Public/src/battleground/' + f, import.meta.url), 'utf8');
const source = (await read('online.mjs')).replace(/^import .*;\r?\n/gm, '').replace('export class Online', 'class Online').replace('export { AWAKEN };', 'globalThis.Online = Online;');
// the real rule, taken out of main.mjs
const rule = (await read('main.mjs')).match(/const LASH_LOW = [^\n]*/)[0] + '\nglobalThis.guards = guards;';
function setup(me0) {
  const started = [], sent = [], log = [], context = vm.createContext({ AWAKEN: {}, FIN_DMG: 26, held: m => m.T ? [m.T] : [], finish() {}, startMove: (kind, a, T, aw, cam, extra) => { const m = { kind, T, t: 0, ...extra }; started.push(m); if (T) T.locked = true; return m; } });
  vm.runInContext(source + '\n' + rule, context); const vector = (x = 0, y = 0, z = 0) => ({ x, y, z, set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; } });
  const me = { id: 'me', hp: 100, yaw: 0, ko: 0, down: 0, guard: 0, pos: vector(), vel: vector(), ...me0 };       // the attacker stands at z 10, and yaw 0 looks that way
  const g = { me, dummies: [], vec: vector, map: { groundY: () => 0 }, guards: context.guards, guarded: () => log.push('guarded'), grabbed: () => log.push('grabbed'), popup: t => log.push(t), softCd: () => log.push('cd'), endShot() {} };
  const online = new context.Online(g); online.mode = 'net'; online.net = { id: 'me', now: () => 1000, send: p => sent.push(p) };
  const him = { id: 'him', pos: vector(0, 0, 10), vel: vector(), off: vector(), f: { root: {} }, ctx: { begin() {} } }; online.ease = () => {}; online.all.set('him', him);
  return { online, him, me, started, sent, log, lash: (x = {}) => online.event(him, { k: 'mv', m: 'lash', T: 'me', s: 0, p: [0, 0, 10], y: Math.PI, n: 7, i: 1, at: 1000, ...x }) };
}
test('a guard facing Blood Lash stops it', () => {
  const s = setup({ block: true }); s.lash(); assert.equal(s.me.locked, undefined); assert.deepEqual({ ...s.sent[0] }, { k: 'no', to: 'him', n: 7, b: 1 });
  assert.equal(s.started[0].guarded, true); assert.equal(s.started[0].T, null); assert.equal(s.started[0].aim, s.me);
});
test('the finisher version is blocked too, when you have more health than they thought', () => { const s = setup({ block: true, hp: 25 }); s.lash({ m: 'fin', s: 30 }); assert.equal(s.sent[0].b, 1); assert.equal(s.started.length, 0); assert.deepEqual(s.log, ['guarded']); });
for (const [name, me, x] of [['very low health', { block: true, hp: 20 }], ['no guard', {}], ['looking the other way', { block: true, yaw: Math.PI }], ['very low, the finisher', { block: true, hp: 12 }, { m: 'fin', s: 30 }]])
  test('Blood Lash still lands: ' + name, () => { const s = setup(me); s.lash(x); assert.equal(s.sent.length, 0); assert.equal(s.started[0].T, s.me); assert.deepEqual(s.log, ['grabbed']); });
test('other grabs still go through a guard', () => { const s = setup({ block: true }); s.lash({ m: 'grave', s: 2 }); assert.equal(s.started[0].T, s.me); });
test('the attacker lets go when the other side blocked it', () => {
  const s = setup({}), T = { id: 'kid', locked: true, pos: s.me.pos, vel: s.me.vel, f: { root: {} } }; s.me.move = { kind: 'lash', nid: 3, T };
  s.online.event(T, { k: 'no', to: 'me', n: 3, b: 1 }); assert.equal(T.locked, false); assert.equal(s.me.move.T, null); assert.equal(s.me.move.aim, T); assert.equal(s.me.move.guarded, true); assert.deepEqual(s.log, ['cd']);
});
test('a blocked Blood Lash is sent so everyone sees it bounce off', () => { const s = setup({}); s.online.sendMove({ kind: 'lash', guarded: true, aim: s.him, a0: { x: 0, y: 0, z: 0 }, yaw: 0 }); assert.equal(s.sent[0].s, 5); assert.equal(s.sent[0].A, 'him'); assert.equal(s.sent[0].T, 0); });
