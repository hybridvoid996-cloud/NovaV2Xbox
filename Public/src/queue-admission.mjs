// Admission is a short server-confirmed lease, never inferred from an error.
export function createQueueAdmission({now=Date.now,leaseMs=150000}={}){
 let generation=0,snapshot=null,expires=0;
 return {
  get generation(){return generation},
  reset(){generation++;snapshot=null;expires=0;return generation},
  action(){return ['active','waiting'].includes(snapshot?.state)?'queueBeat':'queueJoin'},
  accept(next,requestGeneration){
   if(requestGeneration!==generation||!next||!['active','waiting','none','approval'].includes(next.state))return false;
   if(next.state!=='approval'&&snapshot?.state!=='approval'&&Number(next.revision)<Number(snapshot?.revision))return false;
   snapshot=next;expires=next.state==='active'?now()+leaseMs:0;return true;
  },
  canEnter(){return snapshot?.state==='active'&&now()<expires},
  current(requestGeneration){return generation===requestGeneration}
 };
}
