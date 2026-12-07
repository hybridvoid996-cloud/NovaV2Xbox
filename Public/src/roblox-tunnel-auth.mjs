const deadline=(promise,ms,message)=>{let timer;return Promise.race([promise,new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error(message)),ms)})]).finally(()=>clearTimeout(timer))};
const SERVICE='https://nova-relay.gafch90b3s1qp.us-east-2.cs.amazonlightsail.com';
let prepared;
export function prepareGameProxy(){
 if(prepared)return prepared;
 prepared=(async()=>{
  if(typeof BroadcastChannel!=='function')throw Error('This browser cannot share Nova game authorization with the game engine.');
  const channel=new BroadcastChannel('nova-roblox-game-authorization');
  const line=document.getElementById('nova-game-tunnel-status')||document.createElement('small');line.id='nova-game-tunnel-status';if(!line.isConnected)document.querySelector('.loading-card')?.append(line);
  const stage=(id,message)=>{line.textContent=message;window.NovaRobloxDiagnostics?.record(id,message)};
  stage('worker-update','Updating game connection…');
  await deadline((await import('./roblox-worker-ready.mjs')).refreshRobloxWorker(),30000,'The connection worker did not finish updating.');
  stage('worker-controlled','Roblox connection worker controls this game tab');
  stage('authorization','Checking Nova game authorization…');
  let authTimer;
  const {auth}=await Promise.race([import('./account-firebase.js'),new Promise((_,reject)=>{authTimer=setTimeout(()=>reject(Error('Nova sign-in did not finish loading. Reopen Nova and sign in again.')),20000)})]).finally(()=>clearTimeout(authTimer));
  await deadline(auth.authStateReady(),20000,'Nova sign-in restoration timed out. Reopen Nova and sign in again.');
  let refresh,credential;
  const update=()=>refresh||(refresh=(async()=>{
   if(!auth.currentUser)throw Error('Sign in to Nova before using the game proxy.');
   const token=await deadline(auth.currentUser.getIdToken(),20000,'Nova sign-in refresh timed out. Reopen Nova and sign in again.');
   const access=await fetch('/api/owner-control',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({action:'robloxAccess'}),signal:AbortSignal.timeout(20000)});
   if(!access.ok){stage('access-denied','Nova access denied (HTTP '+access.status+')');const result=await access.json().catch(()=>({}));throw Error(result.error||'Sign in to Nova before using Roblox.');}
   const response=await fetch(SERVICE+'/api/roblox-game',{method:'POST',headers:{Authorization:'Bearer '+token},signal:AbortSignal.timeout(20000)});
   if(!response.ok){stage('relay-denied','Game relay authorization failed (HTTP '+response.status+')');throw Error(response.status===401?'The game relay could not verify your approved Nova session.':'The game proxy is not ready. Please try again.');}
   credential=await response.json();
  })().finally(()=>refresh=null));
  channel.onmessage=async({data})=>{
   if(data?.type!=='get'||typeof data.id!=='string'||data.id.length>64)return;
   try{if(!credential||credential.expiresAt<Date.now()+15000)await update();
    channel.postMessage({type:'credential',id:data.id,ticket:credential.ticket});
   }catch{channel.postMessage({type:'credential',id:data.id,error:true});}
  };
  await update();
  stage('authorized','Game proxy authorized · waiting for engine');
  addEventListener('pagehide',()=>{channel.close()},{once:true});
  return channel;
 })().catch(error=>{prepared=null;throw error});
 return prepared;
}
