import test from 'node:test';
import assert from 'node:assert/strict';
import {arenaPoints} from '../server/royale-points.mjs';
test('Ranked totals survive retries and are isolated by Nova account',async()=>{
 const world=JSON.stringify({wx:{kind:'drop',id:17,start:1000,teams:{ut123456:1,vt123456:2}}});
 const data={};
 const db={ref:key=>({get:async()=>({val:()=>world}),child:()=>({get:async()=>({val:()=>data[key]?.points})}),transaction:async fn=>{data[key]=fn(data[key]);return {snapshot:{val:()=>data[key]}}}})};
 const save=(uid,score)=>arenaPoints(db,uid,{room:'RLS00',score,id:17},2000);
 for(const n of [20,20,35,20])await save('u',n);
 await save('v',15);
 assert.equal((await arenaPoints(db,'u',{operation:'load'})).points,35);
 assert.equal((await arenaPoints(db,'v',{operation:'load'})).points,15);
 await assert.rejects(save('x',20));
 await assert.rejects(save('u',999));
});
