import test from 'node:test';import assert from 'node:assert/strict';
import {hackProducts} from '../Public/src/hack-products.mjs';
import {settleHackPurchase,ownedHackProducts} from '../server/hack-shop.mjs';
test('both tested quiz packs cost 5m and insufficient funds cannot charge a purchase',()=>{
 for(const id of ['kahoot-bots','blooket-bots']){const p=hackProducts.find(p=>p.id===id);assert.equal(p.price,5000000);assert.equal(p.unavailable,undefined);const root={progress:{u:{coins:4999999}}};assert.throws(()=>settleHackPurchase(root,'u',id,1,()=>({coins:0})),/5,000,000/);assert.equal(root.progress.u.coins,4999999);assert.equal(root.hackPurchases?.u?.[id],undefined)}
});

test('legacy quiz-client ownership does not grant the new bot packs',()=>{
 const owned=ownedHackProducts({kahoot:{paid:650000},blooket:{paid:650000}},{KahootHacks:true,BlooketHacks:true,custom:true},'',{custom:{name:'Kahoot hacks'}});assert.equal(owned['kahoot-bots'],undefined);assert.equal(owned['blooket-bots'],undefined);
});

test('verified Blooket controls cost exactly 5m and retain account ownership',()=>{const p=hackProducts.find(p=>p.id==='blooket-bots');assert.equal(p.price,5000000);assert.equal(p.unavailable,undefined);assert.match(p.game,/quiz-bot-tools/);const root={progress:{u:{coins:5100000}}};settleHackPurchase(root,'u',p.id,1,()=>({coins:0}));assert.equal(root.progress.u.coins,100000);settleHackPurchase(root,'u',p.id,2,()=>({coins:0}));assert.equal(root.progress.u.coins,100000)});

test('Kahoot pack has its own purchase and describes the supported question formats',()=>{const p=hackProducts.find(p=>p.id==='kahoot-bots');assert.match(p.game,/product=kahoot-bots/);assert.match(p.description,/Jumble, typed and multi-select questions are not supported/);const root={progress:{u:{coins:5000000}}};settleHackPurchase(root,'u',p.id,1,()=>({coins:0}));assert.equal(root.progress.u.coins,0);assert.equal(root.hackPurchases.u[p.id].role,'KahootBotTools')});
