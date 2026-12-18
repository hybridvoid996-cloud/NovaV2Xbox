import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as THREE from '../Public/vendor/three/three.module.min.js';
import { byId, dealsFor, onSale, daysLeft, ALL } from '../Public/src/battleground/items.mjs';

const read = (f) => readFile(new URL('../Public/src/battleground/' + f, import.meta.url), 'utf8');
const body = (s) => s.replace(/^import .*;\r?\n/gm, '').replace(/^export /gm, '');
const item = byId.f_shade, DAY = 864e5, end = item.until;

test('it costs 50,000 and leaves the shop after 30 days', () => {
  assert.equal(item.cost, 50000); assert.equal(item.kind, 'Finisher'); const start = Date.UTC(2026, 11, 18, 18);
  assert.equal(onSale(item, start), true); assert.equal(daysLeft(item, start), 30); assert.equal(onSale(item, end - 1), true); assert.equal(daysLeft(item, end - 1), 1); assert.equal(onSale(item, end), false);
  assert.equal(onSale(byId.f_tomb, end + 900 * DAY), true);
});
test('it is never one of the cheaper things of the day', () => {
  for (let i = 0; i < 400; i++) { const d = new Date(Date.UTC(2026, 11, 1) + i * DAY).toISOString().slice(0, 10); assert.ok(!dealsFor(d).some((x) => x && x.until), d); } assert.ok(ALL.filter((x) => x.until).length >= 1);
});

// the save, with only as much of a browser as it needs
async function makeSave(now, coins) {
  const data = { v: 1, coins }; const ls = { getItem: (k) => k === 'nbg.save' ? JSON.stringify(data) : null, setItem() {} }; class D extends Date { static now() { return now; } }
  const items = await import('../Public/src/battleground/items.mjs'), src = await read('save.mjs'), names = src.match(/import \{([^}]*)\} from '\.\/items/)[1];
  const all = { ...items, onSale: (i) => items.onSale(i, now) }, rest = [...src.matchAll(/^import \{([^}]*)\} from (?!'\.\/items)/gm)].flatMap((m) => m[1].split(',').map((x) => x.trim().split(' as ').pop()));
  const Save = new Function('items', 'localStorage', 'addEventListener', 'document', 'Date', ...rest, 'const {' + names + '} = items;\n' + body(src) + '\nreturn Save;')(all, ls, () => {}, { addEventListener() {}, hidden: false }, D, ...rest.map(() => ({})));
  return new Save();
}
test('you can buy it while it is there, and not after', async () => {
  const a = await makeSave(end - DAY, 60000); a.buy('f_shade'); assert.equal(a.has('f_shade'), true); assert.equal(a.coins, 10000);
  const b = await makeSave(end + 1, 60000); assert.equal(b.buy('f_shade'), 'It left the shop'); assert.equal(b.has('f_shade'), false); assert.equal(b.coins, 60000);
  const c = await makeSave(end - DAY, 49999); c.buy('f_shade'); assert.equal(c.has('f_shade'), false); assert.equal(c.coins, 49999);
});

// ---------- the shadow itself ----------
// something that takes any call and does nothing, except for what a shadow really needs from its drawings
const real = { fit: (b) => { b.sword = new THREE.Group(); b.f.hand.R.add(b.sword); }, sword: () => new THREE.Group(), tail: () => new THREE.Group(), make: () => false };
const any = () => new Proxy(function () {}, { get: (t, k) => k === Symbol.toPrimitive ? () => 0 : Object.hasOwn(real, k) ? real[k] : any(), apply: () => any() });
let time = 1e6; const clock = { now: () => time };
const { Shades, OATH } = new Function('THREE', 'OathFX', 'skin', 'Film', 'performance', 'document', body(await read('shade.mjs')) + '\nreturn { Shades, OATH };')(THREE, class { constructor() { return Object.assign(any(), {}); } }, () => new THREE.MeshBasicMaterial(), class { check() {} make() {} }, clock, {});
const vec = (x = 0, z = 0) => new THREE.Vector3(x, 0, z);
const person = (id, x, z) => ({ id, name: id, pos: vec(x, z), vel: vec(), yaw: 0, ko: 0, hp: 100, f: { who: 'dragon', mats: [], flash() {}, root: { visible: true } } });
function setup() {
  const me = person('me', 0, 0), him = person('him', 10, 0), log = { hurt: [], hit: [], sent: [], toast: [] };
  const joint = () => { const g = new THREE.Group(); return g; }, makeBody = () => ({ f: { root: new THREE.Group(), spin: new THREE.Group(), eyes: [], mats: [], hand: { R: joint(), L: joint() }, j: new Proxy({}, { get: (t, k) => t[k] || (t[k] = joint()) }), update() {}, flash() {} }, wear: {} });
  const c = { me, scene: new THREE.Scene(), show: any(), mfx: any(), awk: any(), fx: any(), gfx: any(), low: true, say() {}, shake() {}, ground: () => 0, bolt() {}, here: () => true, collide() {}, makeBody, dress() {}, gear: () => ({}), busy: () => false, hit: (d, n, x, z, big) => log.hit.push([d.id, n, big]), hurt: (by, h) => log.hurt.push([by.id, h.d]), send: (m) => log.sent.push(m), changed() {}, mark: () => null, look: () => him, away: () => false, toast: (t) => log.toast.push(t) };
  const s = new Shades(c), run = (sec) => { for (let t = 0; t < sec; t += 1 / 30) { time += 1000 / 30; s.step(1 / 30); } }; return { s, c, me, him, log, run };
}
const SPEC = { who: 'dragon', gear: {}, col: null, name: 'Sam' };

test('yours gets up, goes after who you send it at, and comes back when you say so', () => {
  const { s, me, him, log, run } = setup(); s.raise(me, SPEC, vec(3, 0), 0); run(5); assert.equal(s.mine.is('on'), true);
  s.command('go'); assert.equal(s.order, 'go'); run(4); assert.ok(log.hit.length >= 1 && log.hit.length <= 5, 'cuts ' + log.hit.length); assert.ok(log.hit.every((h) => h[0] === 'him' && h[1] === OATH.cut));
  s.command('go'); assert.equal(s.order, 'with'); const n = log.hit.length; run(4); assert.equal(log.hit.length, n); assert.equal(him.hp, 100);
});
test('the sword throw and the three copies, each with a wait', () => {
  const { s, me, log, run } = setup(); s.raise(me, SPEC, vec(3, 0), 0); run(9); assert.equal(s.command('hurl'), true); run(2); assert.ok(log.hit.some((h) => h[1] === OATH.sword && h[2])); assert.equal(s.command('hurl'), false);
  assert.equal(s.command('call'), true); run(1.6); assert.equal(s.crew(me).length, 1 + OATH.copies); run(1); assert.equal(s.command('call'), false); run(OATH.stay + 2); assert.equal(s.crew(me).length, 1);
});
test('it goes when you are knocked out, and a KO counts as its own only right after its hit', () => {
  const { s, me, him, run } = setup(); s.raise(me, SPEC, vec(3, 0), 0); run(5); s.last = { d: him, at: time }; assert.equal(s.gotKo(him), true); assert.equal(s.gotKo(him), false); s.last = { d: him, at: time - 5000 }; assert.equal(s.gotKo(him), false);
  me.ko = 4.5; run(0.1); assert.equal(s.mine, null); assert.equal(s.command('go'), false); run(3); assert.equal(s.all.length, 0);
});
test('another player\'s shadow only hurts you as often as a real one could', () => {
  const { s, me, him, log, run } = setup(); const cut = (x) => s.hear(him, { k: 'sh', a: 'c', n: 0, p: [2, 0], ...x }, me); cut(); run(1); assert.equal(log.hurt.length, 0);       // they haven't got one
  s.claim(him, { i: 1, c: '__proto__', g: 'x', k: [1], n: 5 }); run(3); for (let i = 0; i < 20; i++) cut(); run(0.8); assert.deepEqual(log.hurt, [['him', OATH.cut]]);
  for (let i = 0; i < 20; i++) s.hear(him, { k: 'sh', a: 't', n: 0 }, me); run(2.5); assert.deepEqual(log.hurt[1], ['him', OATH.sword]); assert.equal(log.hurt.length, 2);
  for (const a of ['constructor', '__proto__', 7, null]) s.hear(him, { k: 'sh', a, n: 0 }, me); run(1); assert.equal(log.hurt.length, 2);
  s.claim(him, undefined); run(3); assert.equal(s.all.length, 0);
});
test('when somebody leaves their shadow leaves too', () => { const { s, him, run } = setup(); s.claim(him, { i: 2, n: 'Sam' }); run(1); s.gone(him); assert.equal(s.of(him), null); run(0.1); assert.equal(s.all.length, 0); });
