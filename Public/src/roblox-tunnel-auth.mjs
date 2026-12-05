const SERVICE='https://nova-relay.gafch90b3s1qp.us-east-2.cs.amazonlightsail.com';
let prepared;
export function prepareGameProxy(){
 if(prepared)return prepared;
 prepared=(async()=>{
  if(typeof SharedWorker!=='function')throw Error('This browser cannot share Nova game authorization with the game engine.');
  const {auth}=await import('./account-firebase.js');await auth.authStateReady();
  const worker=new SharedWorker('/src/roblox-tunnel-auth-worker.js',{name:'Nova Roblox game authorization'});
  worker.port.start();let refresh;
  const update=()=>refresh||(refresh=(async()=>{
   if(!auth.currentUser)throw Error('Sign in to Nova before using the game proxy.');
   const token=await auth.currentUser.getIdToken();
   const response=await fetch(SERVICE+'/api/roblox-game',{method:'POST',headers:{Authorization:'Bearer '+token},signal:AbortSignal.timeout(20000)});
   if(!response.ok)throw Error(response.status===401?'This Nova account cannot use Roblox.':'The game proxy is not ready. Please try again.');
   const ticket=await response.json();worker.port.postMessage({type:'install',ticket:ticket.ticket,expiresAt:ticket.expiresAt});
  })().finally(()=>refresh=null));
  worker.port.onmessage=event=>{if(event.data?.type==='refresh')update().catch(()=>worker.port.postMessage({type:'failed'}))};
  await update();
  addEventListener('pagehide',()=>worker.port.close(),{once:true});
  return worker;
 })().catch(error=>{prepared=null;throw error});
 return prepared;
}
