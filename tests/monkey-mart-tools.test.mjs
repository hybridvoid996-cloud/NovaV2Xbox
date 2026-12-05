import test from 'node:test';import assert from 'node:assert/strict';
import {changeMonkeySave,applyMonkeySave,restoreMonkeySave,readMonkeySave,monkeySaveKey,monkeyBackupKey} from '../Public/src/monkey-mart-save.mjs';
import {settleHackPurchase} from '../server/hack-shop.mjs';
const save=()=>JSON.stringify({numMarket:1,have_places1:[[false,0]],coins1:350,cash1:20,cash2:0,amount_gems:5,have_hats:[[true,0],[false,20]],upgrades1:[[1,1,1]],quests:[{count_now:1}]});
test('cash, gems and hats preserve unrelated progress and reject invalid amounts',()=>{
 const raw=save(),cash=JSON.parse(changeMonkeySave(raw,'money',100000));assert.equal(cash.cash1,100000);assert.equal(cash.cash2,100000);assert.equal(cash.coins1,350);assert.deepEqual(cash.upgrades1,[[1,1,1]]);
 assert.equal(JSON.parse(changeMonkeySave(raw,'gems',1000)).amount_gems,1000);assert.deepEqual(JSON.parse(changeMonkeySave(raw,'hats')).have_hats,[[true,0],[true,20]]);
 for(const n of [-1,Infinity,1.1,1000000000])assert.throws(()=>changeMonkeySave(raw,'money',n));assert.throws(()=>readMonkeySave('{}'));
});
test('reset affects only Monkey Mart and restoration restores the exact previous save',()=>{
 const values=new Map([[monkeySaveKey,save()],['nova-coins','650000']]);const storage={getItem:k=>values.get(k)??null,setItem:(k,v)=>values.set(k,v),removeItem:k=>values.delete(k)};
 applyMonkeySave(storage,'reset');assert.equal(storage.getItem(monkeySaveKey),null);assert.equal(storage.getItem('nova-coins'),'650000');assert.ok(storage.getItem(monkeyBackupKey));restoreMonkeySave(storage);assert.equal(storage.getItem(monkeySaveKey),save());
 assert.throws(()=>applyMonkeySave(storage,'money',-1));assert.equal(storage.getItem(monkeySaveKey),save());
});
test('Monkey Mart pack costs 2.5m exactly once and insufficient funds cannot purchase',()=>{
 const r={progress:{u:{coins:2550000}}};settleHackPurchase(r,'u','monkey-mart',1,()=>({coins:0}));assert.equal(r.progress.u.coins,50000);assert.equal(r.hackPurchases.u['monkey-mart'].role,'MonkeyMartHacks');settleHackPurchase(r,'u','monkey-mart',2,()=>({coins:0}));assert.equal(r.progress.u.coins,50000);
 const poor={progress:{u:{coins:2499999}}};assert.throws(()=>settleHackPurchase(poor,'u','monkey-mart',1,()=>({coins:0})),/2,500,000/);assert.equal(poor.progress.u.coins,2499999);
});
