import test from 'node:test';
import assert from 'node:assert/strict';
import {quizSessionControl} from '../server/quiz-session-control.mjs';
function fixture(){
 const rows=new Map([['novaControl/hackPurchases/user',{'blooket-bots':{paid:5000000}}]]);
 const db={ref:path=>({get:async()=>({val:()=>rows.get(path)||null}),set:async value=>{rows.set(path,value);}})};
 const args={db,uid:'user',account:{name:'Player'},owner:false,now:100000,b:{op:'heartbeat',session:'tab',product:'blooket-bots',active:true,bots:3}};
 return {rows,args};
}
test('session controls reject nonowners and unowned packs',async()=>{
 const {args}=fixture();
 for(const op of ['list','pause'])await assert.rejects(quizSessionControl({...args,b:{op,uid:'user',paused:true}}),/Only the owner/);
 await assert.rejects(quizSessionControl({...args,b:{...args.b,product:'kahoot-bots'}}),/not owned/);
});
test('pause survives a new tab, is account scoped, and resume restores permission',async()=>{
 const {rows,args}=fixture();
 assert.equal((await quizSessionControl(args)).paused,false);
 await quizSessionControl({...args,owner:true,b:{op:'pause',uid:'user',paused:true}});
 const paused=await quizSessionControl({...args,b:{...args.b,session:'another-tab'}});
 assert.equal(paused.paused,true);assert.match(paused.message,/paused by the owner/);
 assert.equal(rows.get('novaControl/quizTools/sessions/user_another-tab').state,'Paused');
 assert.equal(rows.has('novaControl/quizTools/paused/other'),false);
 await quizSessionControl({...args,owner:true,b:{op:'pause',uid:'user',paused:false}});
 assert.equal((await quizSessionControl(args)).paused,false);
});
test('owner list hides expired sessions and keeps paused accounts visible',async()=>{
 const {rows,args}=fixture();rows.set('novaControl/quizTools/sessions',{fresh:{uid:'user',at:99999},old:{uid:'other',at:1}});rows.set('novaControl/quizTools/paused',{offline:{at:90000}});
 const result=await quizSessionControl({...args,owner:true,b:{op:'list'}});
 assert.deepEqual(result.sessions.map(s=>s.uid),['user','offline']);
 await assert.rejects(quizSessionControl({...args,owner:true,b:{op:'pause',uid:'../bad',paused:true}}),/valid account/);
});
