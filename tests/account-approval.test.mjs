import test from 'node:test';import assert from 'node:assert/strict';
import {readAccountApproval,manageAccountApprovals} from '../server/account-approval.mjs';
import {applyAccountApprovalRules} from '../server/account-approval-rules.mjs';
import {hasQueueAdmission} from '../server/queue-authority.mjs';
import {createHandler} from '../api/owner-control.js';
function memory(){const data={novaControl:{accountApprovalPolicy:{enabled:true}},novaAccounts:{alice:{name:'Alice'}}};const get=p=>p.split('/').reduce((v,k)=>v?.[k],data);const put=(p,value)=>{const keys=p.split('/'),key=keys.pop();let at=data;for(const k of keys)at=at[k]??={};if(value==null)delete at[key];else at[key]=structuredClone(value)};const snap=v=>({val:()=>v??null,exists:()=>v!=null});return{data,ref(p){let limit=Infinity;return{get:async()=>snap(limit===Infinity?get(p):Object.fromEntries(Object.entries(get(p)||{}).sort().slice(0,limit))),set:async v=>put(p,v),remove:async()=>put(p,null),update:async values=>{for(const [k,v]of Object.entries(values))put(p+'/'+k,v)},transaction:async fn=>{const next=fn(get(p)??null);put(p,next);return{committed:true,snapshot:snap(get(p))}},orderByKey(){return this},limitToFirst(n){limit=n;return this}}}}}
test('all existing accounts require approval while the owner retains access',async()=>{
 const db=memory();const pending=await readAccountApproval({db,uid:'alice',account:{name:'Alice'},register:true,now:100});assert.equal(pending.approved,false);assert.equal(pending.status,'pending');assert.equal(db.data.novaControl.accountApprovalPending.alice.name,'Alice');
 assert.equal((await readAccountApproval({db,uid:'owner',owner:true})).approved,true);
 await assert.rejects(manageAccountApprovals({db,uid:'alice',owner:false,b:{op:'approve',uid:'alice'}}),/Only the owner/);
 const result=await manageAccountApprovals({db,uid:'owner',owner:true,b:{op:'approve',uid:'alice'},now:200});assert.equal(result.requests.length,0);assert.equal((await readAccountApproval({db,uid:'alice',now:300})).approved,true);
});
test('repeated logins cannot undo approval or a declined decision',async()=>{
 const db=memory();await readAccountApproval({db,uid:'alice',register:true,now:100});await manageAccountApprovals({db,uid:'owner',owner:true,b:{op:'deny',uid:'alice'},now:200});
 const denied=await readAccountApproval({db,uid:'alice',register:true,now:300});assert.equal(denied.status,'denied');assert.equal(db.data.novaControl.accountApprovalPending.alice,undefined);
 await manageAccountApprovals({db,uid:'owner',owner:true,b:{op:'approve',uid:'alice'},now:400});assert.equal((await readAccountApproval({db,uid:'alice',register:true,now:500})).approved,true);
});
test('chat rules add approval checks to every grant without modifying unrelated data',()=>{
 const original={rules:{novaAccounts:{'.read':'auth != null'},novaChatV2:{'.read':'auth != null',channels:{$id:{'.write':true}},private:{'.read':false}}}};const next=applyAccountApprovalRules(original);
 assert.equal(next.rules.novaAccounts['.read'],original.rules.novaAccounts['.read']);assert.match(next.rules.novaChatV2['.read'],/accountApprovals/);assert.match(next.rules.novaChatV2.channels.$id['.write'],/accountApprovalPolicy/);assert.equal(next.rules.novaChatV2.private['.read'],false);assert.deepEqual(applyAccountApprovalRules(next),next);
});
test('feature admission requires a live server lease',async()=>{
 const db=memory();db.data.novaQueue={active:{alice:{tabs:{one:1000000}}}};assert.equal(await hasQueueAdmission(db,'alice',1000001),true);assert.equal(await hasQueueAdmission(db,'alice',1200000),false);assert.equal(await hasQueueAdmission(db,'other',1000001),false);
});
test('API blocks pending accounts, restricts approvals to owner and enforces queue admission',async()=>{
 const db=memory();db.data.novaAccounts.boss={name:'Owner'};db.data.novaChatV2={roles:{boss:'owner',alice:'member'}};
 const handler=createHandler(async()=>({db,auth:{verifyIdToken:async token=>({uid:token,firebase:{sign_in_provider:'password'}})}}));
 const call=async(uid,action,body={})=>{let data;const res={setHeader(){},end(text){data=JSON.parse(text)}};await handler({method:'POST',headers:{authorization:'Bearer '+uid},body:{action,...body}},res);return {status:res.statusCode,...data}};
 assert.equal((await call('alice','accountApprovalStatus')).approved,false);assert.equal((await call('alice','queueJoin',{tab:'tab-alice-0001'})).state,'approval');assert.equal((await call('alice','storeStatus')).code,'ACCOUNT_APPROVAL_REQUIRED');
 assert.equal((await call('alice','accountApprovalAdmin',{op:'approve',uid:'alice'})).status,403);
 assert.equal((await call('boss','accountApprovalAdmin',{op:'approve',uid:'alice'})).status,200);assert.equal((await call('alice','accountApprovalStatus')).approved,true);
 assert.equal((await call('alice','storeStatus')).code,'QUEUE_ADMISSION_REQUIRED');assert.equal((await call('alice','queueJoin',{tab:'tab-alice-0001'})).state,'active');
});
