const POLICY='novaControl/accountApprovalPolicy';
const APPROVALS='novaControl/accountApprovals';
const PENDING='novaControl/accountApprovalPending';
const policies=new WeakMap();
export async function approvalPolicy(db,now=Date.now()){
 const saved=policies.get(db);if(saved&&saved.until>now)return saved.value;
 const value=(await db.ref(POLICY).get()).val()||{};policies.set(db,{value,until:now+5000});return value;
}
export async function readAccountApproval({db,uid,account={},owner=false,now=Date.now(),register=false}){
 if(owner)return {approved:true,status:'approved',owner:true,name:account.name||'Owner'};
 const policy=await approvalPolicy(db,now);if(policy.enabled!==true)return {approved:true,status:'approved',required:false};
 const path=APPROVALS+'/'+uid;let record=(await db.ref(path).get()).val();
 if(!record&&register){
  const result=await db.ref(path).transaction(old=>old||{status:'pending',requestedAt:now});record=result.snapshot.val();
 }
 if(register&&record?.status==='pending'){
  const pending=db.ref(PENDING+'/'+uid);
  if(!(await pending.get()).exists()){
   await pending.set({uid,name:String(account.name||account.username||'Nova player').slice(0,80),photo:typeof account.photo==='string'?account.photo.slice(0,1000):'',requestedAt:record.requestedAt||now});
   if((await db.ref(path).get()).val()?.status!=='pending')await pending.remove();
  }
 }
 return {approved:record?.status==='approved',status:record?.status||'pending',required:true,name:account.name||account.username||'Nova player',requestedAt:record?.requestedAt||null};
}
export async function manageAccountApprovals({db,uid,owner,b={},now=Date.now()}){
 if(!owner)throw Error('Only the owner can approve accounts.');
 if(b.op==='approve'||b.op==='deny'){
  const target=String(b.uid||'');if(!target||target.length>128||/[.#$\[\]/]/.test(target))throw Error('Choose an account.');
  if(!(await db.ref('novaAccounts/'+target).get()).exists())throw Error('This account no longer exists.');
  await db.ref(APPROVALS+'/'+target).update({status:b.op==='approve'?'approved':'denied',reviewedAt:now,reviewedBy:uid});await db.ref(PENDING+'/'+target).remove();
 }
 const rows=(await db.ref(PENDING).orderByKey().limitToFirst(101).get()).val()||{};
 return {requests:Object.values(rows).sort((a,b)=>a.requestedAt-b.requestedAt).slice(0,100),hasMore:Object.keys(rows).length>100};
}
