import test from 'node:test';
import assert from 'node:assert/strict';
import {queueAction,STALE_MS} from '../server/nova-queue.mjs';

// Tiny stand-in for the Admin SDK: one node, transactions run immediately.
function fakeDb(){let data=null;return {get data(){return data},set data(v){data=v},ref(path){if(path==='novaQueueSignal')return {set:async()=>{}};return {transaction:async fn=>{const next=fn(data==null?null:JSON.parse(JSON.stringify(data)));if(next!==undefined)data=next;return {committed:true,snapshot:{val:()=>data}}}}}}}
const acct=n=>({name:n});
const join=(db,uid,{role='member',tab='tab-'+uid+'-0001',now=1e6,hiddenFor=0}={})=>queueAction({db,uid,account:acct(uid),role,action:'queueJoin',b:{tab,hiddenFor},now});

test('admins and moderators cannot inspect or change the owner queue',async()=>{
 for(const role of ['admin','moderator','member']){const db=fakeDb();await assert.rejects(queueAction({db,uid:'not-owner',account:acct('Player'),role,action:'queueAdmin',b:{op:'config',config:{max:500}},now:1e6}),/Only Nova owners/);const state=await join(db,'not-owner',{role});assert.equal(state.staff,false);assert.equal(state.activeList,undefined);assert.equal(state.config,undefined)}
});

test('default capacity is 15 and a saved old default migrates once',async()=>{
 const db=fakeDb();
 for(let i=0;i<15;i++)assert.equal((await join(db,'p'+i)).state,'active');
 assert.equal((await join(db,'overflow')).state,'waiting');
 db.data={config:{max:20}};
 assert.equal((await join(db,'a')).max,15);
 const changed=await queueAction({db,uid:'boss',account:acct('boss'),role:'owner',action:'queueAdmin',b:{op:'config',config:{max:20}},now:1e6});
 assert.equal(changed.max,20);
 assert.equal((await join(db,'b')).max,20);
});

test('lets people in up to the cap, then queues the rest in order',async()=>{
 const db=fakeDb();db.data={config:{max:2}};
 assert.equal((await join(db,'a')).state,'active');
 assert.equal((await join(db,'b')).state,'active');
 const c=await join(db,'c'),d=await join(db,'d');
 assert.equal(c.state,'waiting');assert.equal(c.position,1);
 assert.equal(d.position,2);assert.equal(d.ahead.name,'c');
 assert.equal(c.online,2);assert.equal(c.max,2);
});

test('only owners skip the line and do not take a player slot',async()=>{
 const db=fakeDb();db.data={config:{max:1}};
 await join(db,'a');
 const boss=await join(db,'boss',{role:'owner'});
 assert.equal(boss.state,'active');assert.equal(boss.online,1);
 const mod=await join(db,'adm',{role:'admin'});assert.equal(mod.state,'waiting');assert.equal(mod.staff,false);
 assert.equal((await join(db,'b')).state,'waiting');
});

test('closing the tab frees the slot and the next person is promoted',async()=>{
 const db=fakeDb();db.data={config:{max:1}};
 await join(db,'a');await join(db,'b');
 await queueAction({db,uid:'a',account:acct('a'),role:'member',action:'queueLeave',b:{tab:'tab-a-0001'},now:1e6+10});
 const b=await queueAction({db,uid:'b',account:acct('b'),role:'member',action:'queueBeat',b:{tab:'tab-b-0001'},now:1e6+20});
 assert.equal(b.state,'active');
});

test('a tab that stops heartbeating counts as closed',async()=>{
 const db=fakeDb();db.data={config:{max:1}};
 await join(db,'a',{now:1e6});await join(db,'b',{now:1e6});
 const b=await queueAction({db,uid:'b',account:acct('b'),role:'member',action:'queueBeat',b:{tab:'tab-b-0001'},now:1e6+STALE_MS+1});
 assert.equal(b.state,'active');
});

test('away too long while people wait sends you to the back of the line',async()=>{
 const db=fakeDb();db.data={config:{max:1,idleMinutes:20}};
 await join(db,'a');await join(db,'b');
 const a=await queueAction({db,uid:'a',account:acct('a'),role:'member',action:'queueBeat',b:{tab:'tab-a-0001',hiddenFor:21*60000},now:1e6+5});
 assert.equal(a.state,'waiting');assert.equal(a.notice,'idle');
 const b=await queueAction({db,uid:'b',account:acct('b'),role:'member',action:'queueBeat',b:{tab:'tab-b-0001'},now:1e6+6});
 assert.equal(b.state,'active');
});

test('away is fine when nobody is waiting',async()=>{
 const db=fakeDb();db.data={config:{max:5,idleMinutes:20}};
 await join(db,'a');
 const a=await queueAction({db,uid:'a',account:acct('a'),role:'member',action:'queueBeat',b:{tab:'tab-a-0001',hiddenFor:60*60000},now:1e6+5});
 assert.equal(a.state,'active');
});

test('owner tools: admit, move up, front, send to queue; members cannot use them',async()=>{
 const db=fakeDb();db.data={config:{max:1}};
 for(const u of ['a','b','c','d'])await join(db,u);
 await assert.rejects(queueAction({db,uid:'b',account:acct('b'),role:'member',action:'queueAdmin',b:{op:'admit',uid:'b'},now:1e6}));
 const admin=(op,uid,extra={})=>queueAction({db,uid:'boss',account:acct('boss'),role:'owner',action:'queueAdmin',b:{op,uid,...extra},now:1e6+1});
 let v=await admin('up','d');assert.deepEqual(v.waitingList.map(w=>w.uid),['b','d','c']);
 v=await admin('front','c');assert.deepEqual(v.waitingList.map(w=>w.uid),['c','b','d']);
 v=await admin('admit','b');assert.ok(v.activeList.some(x=>x.uid==='b'));assert.equal(v.online,2);
 v=await admin('toQueue','a');assert.ok(!v.activeList.some(x=>x.uid==='a'));assert.equal(v.waitingList.at(-1).uid,'a');
 v=await admin('config',null,{config:{max:10}});assert.equal(v.config.max,10);assert.equal(v.waiting,0);
});
