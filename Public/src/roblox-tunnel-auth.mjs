const SERVICE='https://nova-relay.gafch90b3s1qp.us-east-2.cs.amazonlightsail.com';
let prepared;
export function prepareGameProxy(){
 if(prepared)return prepared;
 prepared=(async()=>{
  if(typeof BroadcastChannel!=='function')throw Error('This browser cannot share Nova game authorization with the game engine.');
  const channel=new BroadcastChannel('nova-roblox-game-authorization');
  const diagnostics=new BroadcastChannel('nova-roblox-game-diagnostics');
  const line=document.createElement('small');line.id='nova-game-tunnel-status';line.textContent='Checking Nova game authorization…';line.style.cssText='display:block;margin-top:12px;max-width:32em;color:#bbb;font:12px system-ui';
  document.querySelector('.loading-card')?.append(line);
  const stages=[];
  diagnostics.onmessage=({data})=>{if(typeof data==='string'){stages.push(data.slice(0,160));if(stages.length>8)stages.shift();line.textContent=stages.join(' · ')}};
  line.textContent='Updating game connection…';
  await (await import('./roblox-worker-ready.mjs')).refreshRobloxWorker();
  line.textContent='Checking Nova game authorization…';
  let authTimer;
  const {auth}=await Promise.race([import('./account-firebase.js'),new Promise((_,reject)=>{authTimer=setTimeout(()=>reject(Error('Nova sign-in did not finish loading. Reopen Nova and sign in again.')),20000)})]).finally(()=>clearTimeout(authTimer));
  await auth.authStateReady();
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
  line.textContent='Game proxy authorized · waiting for engine';
  addEventListener('pagehide',()=>{channel.close();diagnostics.close()},{once:true});
  return channel;
 })().catch(error=>{prepared=null;throw error});
 return prepared;
}
