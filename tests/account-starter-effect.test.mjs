import test from 'node:test';import assert from 'node:assert/strict';
import {claimStarterEffect,accountStarterEffect,claimStarterInventory} from '../server/account-starter-effect.mjs';
import {readFile} from 'node:fs/promises';
import {setup} from './helpers/account-support-fixture.mjs';
import {starterEffectPool} from '../Public/src/starter-effect-pool.mjs';
const fresh=()=>({starterEffects:{user:{offers:['a','b','c','d']}},progress:{user:{coins:123}}});
test('welcome claims avoid the global store transaction, keep one receipt and recover interrupted finalization',()=>{const gift={offers:['a','b']},inventory=claimStarterInventory(null,gift,'a',1);assert.equal(inventory.a.count,1);assert.equal(claimStarterInventory(inventory,gift,'a',2).a.count,1);assert.throws(()=>claimStarterInventory(inventory,gift,'b',2),/already been chosen/);inventory.a.count=0;assert.throws(()=>claimStarterInventory(inventory,gift,'a',3),/no longer/);assert.throws(()=>claimStarterInventory({}, {...gift,claimed:'a'},'a',3),/no longer/)});
test('a cold Firebase transaction retries with the saved welcome offer instead of aborting',async()=>{const s=setup(),pool=starterEffectPool(JSON.parse(await readFile(new URL('../Public/profile-assets/catalog.json',import.meta.url),'utf8'))),id=pool[0].id;s.set('novaControl/starterEffects/one',{offers:pool.slice(0,4).map(p=>p.id),version:2});const result=await accountStarterEffect({db:s.db,uid:'one',account:{},b:{op:'claim',item:id},now:1});assert.equal(result.claimed,id);assert.equal(s.get('novaControl/inventory/one/'+id+'/count'),1);assert.equal(s.get('novaChatV2/profiles/one/effect'),id)});
test('welcome choices exclude static artwork, banners, decorations and paid rarities',()=>{
 const animated={id:'animated',kind:'effect',rarity:'common',renderMode:'primary-animated-layer'};
 assert.deepEqual(starterEffectPool([animated,{...animated,id:'background',renderMode:undefined},{...animated,id:'banner',kind:'banner'},{...animated,id:'avatar-frame',kind:'decoration'},{...animated,id:'rare',rarity:'rare'}]),[animated]);
});
test('welcome gift grants only one offered effect without charging coins',()=>{
 const root=fresh();claimStarterEffect(root,'user','b',1);
 assert.equal(root.inventory.user.b.count,1);assert.equal(root.starterEffects.user.claimed,'b');assert.equal(root.progress.user.coins,123);
 assert.throws(()=>claimStarterEffect(root,'user','c',2),/already been chosen/);
});
test('unoffered effects and another account cannot claim a gift',()=>{
 assert.throws(()=>claimStarterEffect(fresh(),'user','rare-paid-item',1),/four welcome/);
 assert.throws(()=>claimStarterEffect(fresh(),'someone-else','b',1),/four welcome/);
});
test('retry is idempotent and cannot replace a transferred gift',()=>{
 const root=fresh();claimStarterEffect(root,'user','a',1);claimStarterEffect(root,'user','a',2);
 assert.equal(root.inventory.user.a.count,1);root.inventory.user.a.count=0;
 claimStarterEffect(root,'user','a',3);assert.equal(root.inventory.user.a.count,0);
});
