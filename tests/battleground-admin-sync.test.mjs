import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

const source = (await readFile(new URL('../Public/src/battleground/online.mjs', import.meta.url), 'utf8'))
  .replace(/^import .*;\r?\n/gm, '').replace('export class Online', 'class Online').replace('export { AWAKEN };', 'globalThis.Online = Online;');
function setup() {
  const started = [];
  const context = vm.createContext({ AWAKEN: {}, FIN_DMG: 26, held: () => [],
    startMove: (kind, actor, target, aw, cam, extra) => { started.push(kind); return { kind, T: target, ...extra }; },
  });
  vm.runInContext(source, context);
  const vector = () => ({ x:0,y:0,z:0,set(x,y,z) { this.x=x;this.y=y;this.z=z;return this; } });
  const me = { id: 'viewer' }, g = { me, dummies: [], vec: vector, map: { groundY: () => 0 } };
  const online = new context.Online(g);
  online.mode = 'net'; online.net = { id: 'viewer', now: () => 1000, send() {} };
  const remote = { id: 'owner', pos: vector(), vel: vector(), off: vector(), ctx: { begin() {} } };
  return { online, remote, me, started };
}
test('all admin moves and awakening replay on another player', () => {
  for (const kind of ['undertow', 'rebound', 'blink', 'erase', 'unbind', 'well', 'recoil', 'riftstorm', 'voidline']) {
    const { online, remote, started } = setup();
    online.event(remote, { k: 'mv', m: kind, p: [0, 0, 0], at: 1000, n: 1 });
    assert.deepEqual(started, [kind]);
  }
});
test('admin finisher variants replay for a spectator', () => {
  for (let variant = 80; variant <= 92; variant++) {
    const { online, remote, started } = setup();
    online.all.set('target', {});
    online.event(remote, { k: 'mv', m: 'fin', s: variant, T: 'target', p: [0, 0, 0], at: 1000 });
    assert.deepEqual(started, ['fin']);
    assert.equal(remote.move.v, variant);
  }
});
test('aim target is transmitted separately from a grabbed target and resolved by viewer', () => {
  const { online, remote, me } = setup();
  let packet;
  online.net.send = p => { packet = p; };
  online.sendMove({ kind: 'blink', aim: me, a0: { x: 0, y: 0, z: 0 }, yaw: 0 });
  assert.equal(packet.A, 'viewer');
  assert.equal(packet.T, 0);
  online.event(remote, { ...packet, at: 1000 });
  assert.equal(remote.move.aim, me);
});
test('unknown moves and unsupported finisher variants remain rejected', () => {
  const { online, remote, started } = setup();
  online.all.set('target', {});
  for (const e of [{ m: 'unknown' }, { m: 'fin', s: 93, T: 'target' }])
    online.event(remote, { k: 'mv', p: [0, 0, 0], at: 1000, ...e });
  assert.deepEqual(started, []);
});
test('a connecting run kick uses its published hit position, not the old interpolated run',()=>{
 const {online,remote}=setup();
 remote.move={glide:true};remote.pos.set(-30,0,0);
 online.cancel=actor=>{actor.move=null};
 online.event(remote,{k:'mv',m:'ghost',s:2,p:[12,0,8],at:1000,i:5,n:2});
 assert.equal(remote.pos.x,12);assert.equal(remote.pos.z,8);
 assert.equal(remote.move.hit,true);
});
test('late move starts cannot replace a newer attack',()=>{
 const {online,remote,started}=setup();
 online.event(remote,{k:'mv',m:'rebound',p:[0,0,0],at:1000,i:12});
 online.event(remote,{k:'mv',m:'undertow',p:[0,0,0],at:1000,i:11});
 assert.deepEqual(started,['rebound']);
});
