import {auth} from './account-firebase.js';
import {control} from './control-client.js';
let pending,account;
export function waitForAccountApproval(){
 const uid=auth.currentUser?.uid;if(!uid)return Promise.reject(Error('Sign in to Nova first.'));
 if(pending&&account===uid)return pending;account=uid;
 pending=new Promise((resolve,reject)=>{
  let layer,timer,busy=false,ended=false;
  const close=()=>{clearTimeout(timer);layer?.remove();document.removeEventListener('visibilitychange',visible)};
  const check=async()=>{
   if(busy||ended)return;clearTimeout(timer);busy=true;
   try{
    if(auth.currentUser?.uid!==uid){ended=true;close();reject(Error('Your account changed. Reload Nova.'));return}
    const status=await control('accountApprovalStatus');
    if(status.approved){const reload=!!layer;ended=true;close();if(account===uid)pending=null;resolve(true);if(reload)location.reload();return}
    if(!layer){layer=document.createElement('section');layer.id='nova-account-approval';layer.setAttribute('role','dialog');layer.setAttribute('aria-modal','true');layer.style.cssText='position:fixed;inset:0;z-index:2147483647;display:grid;place-items:center;padding:24px;background:#080809;color:#fff;font:15px/1.6 system-ui;box-sizing:border-box';layer.innerHTML='<div style="width:min(440px,100%);padding:32px;border:1px solid #ffffff25;border-radius:22px;background:#111113;box-sizing:border-box"><img src="/Nova12.png" alt="Nova" width="42"><h1 style="font-size:27px;line-height:1.2"></h1><p class="approval-copy" style="color:#b9b9c1"></p><p class="approval-state" role="status" style="color:#b9b9c1"></p><button type="button" style="padding:12px 18px;border:0;border-radius:10px;font:inherit;font-weight:600;cursor:pointer">Check approval</button><a href="/account.html?logout=1" style="color:#aaa;margin-left:18px">Sign out</a></div>';layer.querySelector('button').onclick=check;document.body.append(layer);window.NovaHomeBoot?.hide()}
    layer.querySelector('h1').textContent='Hi, '+(status.name||'Nova player');layer.querySelector('.approval-copy').textContent=status.status==='denied'?'The owner has not approved this account. You can contact account support for help.':'Your account is waiting for the owner’s approval. You’ll enter Nova automatically once approved.';layer.querySelector('.approval-state').textContent=status.status==='denied'?'Not approved':'Waiting for approval';
   }catch{if(layer)layer.querySelector('.approval-state').textContent='Connection interrupted. Retrying…'}
   finally{busy=false;if(!ended)timer=setTimeout(check,document.hidden?30000:12000)}
  };
  const visible=()=>{if(!document.hidden){clearTimeout(timer);check()}};document.addEventListener('visibilitychange',visible);check();
 }).catch(error=>{if(account===uid)pending=null;throw error});return pending;
}
