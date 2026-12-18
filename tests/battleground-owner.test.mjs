import test from 'node:test';
import assert from 'node:assert/strict';
import { battlegroundGift } from '../server/battleground-gifts.mjs';
import { createTrust } from '../Public/src/battleground/owner-trust.mjs';

// a database that fits in a Map
function fakeDb(start = {}) {
  const m = new Map(Object.entries(start));
  return { m, ref: p => ({ get: async () => ({ exists: () => m.has(p), val: () => m.get(p) ?? null }), set: async v => { m.set(p, v); }, update: async v => { m.set(p, { ...m.get(p), ...v }); },
    transaction: async f => { const v = f(m.get(p) ?? null); if (v === undefined) return { committed: false }; m.set(p, v); return { committed: true, snapshot: { val: () => v } }; } }) };
}
const BOSS = 'bossbossbossbossboss', KID = 'kidkidkidkidkidkidki', ME = BOSS + 'tabc123', KIDME = KID + 'tabc123', T0 = 1_800_000_000_000;
function setup() {
  const db = fakeDb({ ['novaChatV2/roles/' + BOSS]: 'owner', ['novaChatV2/roles/' + KID]: 'admin' }), t = { now: T0 };
  const call = (uid, b) => battlegroundGift({ db, uid, account: { name: uid === BOSS ? 'Boss' : 'Kid' }, b, now: t.now });
  const trust = createTrust({ ask: b => call(KID, b), now: () => t.now });
  return { db, t, call, trust };
}
const b64 = o => Buffer.from(JSON.stringify(o)).toString('base64url');

test('a signed owner command works for the players it reaches, once', async () => {
  const { call, trust } = setup(), r = await call(BOSS, { op: 'ownerCmd', from: ME, cmd: 'coins', to: KIDME, arg: { n: 500, extra: 'x' } });
  const c = await trust.cmd(r.token, ME); assert.equal(c.cmd, 'coins'); assert.equal(c.to, KIDME); assert.deepEqual(c.arg, { n: 500 }); assert.equal(c.by, 'Boss');
  assert.equal(await trust.cmd(r.token, ME), null);
});
test('nobody but an owner can get one signed', async () => {
  const { call } = setup();
  for (const b of [{ op: 'ownerCmd', from: KIDME, cmd: 'coins', to: KIDME, arg: { n: 5 } }, { op: 'ownerPass', from: KIDME }, { op: 'ownerCmd', from: ME, cmd: 'ko', to: 'all' }]) await assert.rejects(call(KID, b), /Only Nova owners/);
  await assert.rejects(call(BOSS, { op: 'ownerPass', from: KIDME }), /Join the server/);
});
test('faked, changed, borrowed and old commands do nothing', async () => {
  const { call, trust, t } = setup(), r = await call(BOSS, { op: 'ownerCmd', from: ME, cmd: 'coins', to: 'all', arg: { n: 100 } }), [p, s] = r.token.split('.');
  const body = JSON.parse(Buffer.from(p, 'base64url')); body.arg.n = 50000;
  assert.equal(await trust.cmd(b64(body) + '.' + s, ME), null);                                                     // changed
  assert.equal(await trust.cmd(p + '.' + Buffer.alloc(64, 7).toString('base64url'), ME), null);                     // made up signature
  for (const junk of [undefined, null, {}, '', 'a', 'a.b', '..', '%.%', 'x'.repeat(9000)]) assert.equal(await trust.cmd(junk, ME), null);
  assert.equal(await trust.cmd(r.token, KIDME), null);                                                              // sent on by somebody else
  assert.equal(await trust.pass(r.token, ME), null);                                                                // a command isn't a pass
  t.now += 21000; assert.equal(await trust.cmd(r.token, ME), null);                                                 // too old
});
test('someone else signing with their own key is refused', async () => {
  const a = setup(), b = setup(), r = await b.call(BOSS, { op: 'ownerCmd', from: ME, cmd: 'ko', to: 'all' }); assert.equal(await a.trust.cmd(r.token, ME), null);
});
test('the crown only shows for a real owner', async () => {
  const { call, trust, t } = setup(), r = await call(BOSS, { op: 'ownerPass', from: ME });
  assert.ok(await trust.pass(r.token, ME)); assert.ok(await trust.pass(r.token, ME)); assert.equal(await trust.pass(r.token, KIDME), null); assert.equal(await trust.cmd(r.token, ME), null);
  t.now += 13 * 3600000; assert.equal(await trust.pass(r.token, ME), null);
});
test('bad commands and values are refused', async () => {
  const { call } = setup(), go = (cmd, arg, to = 'all') => call(BOSS, { op: 'ownerCmd', from: ME, cmd, to, arg });
  for (const [cmd, arg] of [['nope'], ['constructor'], ['__proto__'], ['coins', { n: -5 }], ['coins', { n: 1.5 }], ['coins', { n: 1e9 }], ['coins', {}], ['xp', { n: 'lots' }], ['item', { id: 'nope' }], ['item', { id: 'constructor' }], ['item', { id: 't_owner' }], ['dance', { id: 'a_violet' }], ['say', { text: '  ' }], ['sky', { to: 'purple' }], ['drop', { what: 'bombs', x: 0, z: 0 }], ['meteors', { x: NaN, z: 0 }], ['meteors', { x: 1e9, z: 0 }]]) await assert.rejects(go(cmd, arg), undefined, cmd + JSON.stringify(arg));
  await assert.rejects(go('ko', null, 'not a player!'));
  assert.equal((await go('say', { text: 'hi\u0000\n  there\u202e ' + 'x'.repeat(200) })).arg.text.length, 80);
  assert.equal((await go('say', { text: 'hi\u0000\n  there\u202e' })).arg.text, 'hi there');
});
test('the private key stays on the server', async () => {
  const { call, db } = setup(), r = await call(KID, { op: 'ownerKey' }); assert.deepEqual(Object.keys(r.key).sort(), ['crv', 'kty', 'x', 'y']); assert.ok(db.m.get('novaControl/battlegroundKey').priv.includes('PRIVATE KEY'));
});
