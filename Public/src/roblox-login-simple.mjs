export function mountRobloxLogin(dialog,{poolStatus,claimPool}={}){
 const back=dialog.querySelector('#rb-login-back'),title=dialog.querySelector('#rb-login-title'),description=dialog.querySelector('#rb-login-description');
 const views={home:['Connect to Roblox','Choose how you want to sign in.'],roblox:['Log in with Roblox','Your account. Your games.'],token:['Enter Roblox token','Connect securely with your own session token.'],nova:['Nova Roblox account','An account reserved for your Nova profile.']};
 let poolBusy=false,poolReady=false,poolAssigned=null;
 const poolButton=dialog.querySelector('#rb-pool-claim'),poolCount=dialog.querySelector('#rb-pool-count'),poolState=dialog.querySelector('#rb-pool-state'),poolChoice=dialog.querySelector('[data-login-view="nova"] small');
 async function refreshPool(){if(!poolStatus||poolBusy){if(!poolStatus){poolCount.textContent='—';poolState.textContent='Pool not connected';poolButton.textContent='Currently unavailable'}return}poolBusy=true;try{const result=await poolStatus();poolReady=result.ready&&(result.assigned||result.available>0);poolAssigned=result.assigned;poolCount.textContent=String(result.available);poolState.textContent=result.assigned?'Reserved for you · @'+result.assigned.name:result.ready?'Ready to claim':'Pool unavailable';poolChoice.textContent=result.assigned?'Continue as @'+result.assigned.name:result.ready?result.available+' accounts available':'Pool unavailable';poolButton.textContent=result.assigned?'Continue as @'+result.assigned.name:result.available?'Claim my Nova Roblox account':'No accounts available';poolButton.disabled=!poolReady}catch(e){poolState.textContent=e.message;poolButton.textContent='Retry availability';poolButton.disabled=false;poolReady=false}finally{poolBusy=false}}
 poolButton.onclick=async()=>{if(poolBusy)return;if(!poolReady){await refreshPool();return}if(!poolAssigned&&!confirm('Reserve one Roblox account for this Nova profile? It stays reserved while you use it and returns to the pool when you sign out in Nova.'))return;poolBusy=true;poolButton.disabled=true;poolButton.textContent='Connecting…';try{await claimPool()}catch(e){dialog.querySelector('#rb-login-status').textContent=e.message}finally{poolBusy=false;void refreshPool()}};
 function show(view){
  for(const panel of dialog.querySelectorAll('[data-login-panel]'))panel.hidden=panel.dataset.loginPanel!==view;
  back.hidden=view==='home';title.textContent=views[view][0];description.textContent=views[view][1];dialog.querySelector('#rb-login-status').textContent='';
  if(view==='nova')void refreshPool();
  const panel=dialog.querySelector('[data-login-panel="'+view+'"]');
  if(!matchMedia('(prefers-reduced-motion:reduce)').matches&&!document.documentElement.classList.contains('rb-low-effects'))panel.animate([{opacity:0,transform:'translateY(7px)'},{opacity:1,transform:'translateY(0)'}],{duration:220,easing:'cubic-bezier(.2,.8,.2,1)'});
  (view==='home'?dialog.querySelector('[data-login-view]'):back).focus({preventScroll:true});
 }
 for(const button of dialog.querySelectorAll('[data-login-view]'))button.addEventListener('click',()=>show(button.dataset.loginView));
 back.onclick=()=>show('home');dialog.addEventListener('close',()=>show('home'));
 if(poolStatus)void refreshPool();
 return {show};
}
