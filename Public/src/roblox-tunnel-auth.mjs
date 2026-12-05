const SERVICE='https://nova-relay.gafch90b3s1qp.us-east-2.cs.amazonlightsail.com';
let prepared;
export function prepareGameProxy(){
 if(prepared)return prepared;
 prepared=(async()=>{
  if(typeof BroadcastChannel!=='function')throw Error('This browser cannot share Nova game authorization with the game engine.');
  const {auth}=await import('./account-firebase.js');await auth.authStateReady();
  const channel=new BroadcastChannel('nova-roblox-game-authorization');
  let refresh,credential;
  const update=()=>refresh||(refresh=(async()=>{
   if(!auth.currentUser)throw Error('Sign in to Nova before using the game proxy.');
   const token=await auth.currentUser.getIdToken();
   const access=await fetch('/api/owner-control',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({action:'robloxAccess'}),signal:AbortSignal.timeout(20000)});
   if(!access.ok){const result=await access.json().catch(()=>({}));throw Error(result.error||'Sign in to Nova before using Roblox.');}
   const response=await fetch(SERVICE+'/api/roblox-game',{method:'POST',headers:{Authorization:'Bearer '+token},signal:AbortSignal.timeout(20000)});
   if(!response.ok)throw Error(response.status===401?'The game relay could not verify your approved Nova session.':'The game proxy is not ready. Please try again.');
   credential=await response.json();
  })().finally(()=>refresh=null));
  channel.onmessage=async({data})=>{
   if(data?.type!=='get'||typeof data.id!=='string'||data.id.length>64)return;
   try{if(!credential||credential.expiresAt<Date.now()+15000)await update();
    channel.postMessage({type:'credential',id:data.id,ticket:credential.ticket});
   }catch{channel.postMessage({type:'credential',id:data.id,error:true});}
  };
  await update();
  addEventListener('pagehide',()=>channel.close(),{once:true});
  return channel;
 })().catch(error=>{prepared=null;throw error});
 return prepared;
}
