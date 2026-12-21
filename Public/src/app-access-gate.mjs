import {auth} from './account-firebase.js';
import {waitForAccountApproval} from './account-approval-gate.mjs';
import {waitForQueueAdmission} from './queue-ready.mjs';
async function enter(){
 await auth.authStateReady();if(!auth.currentUser||auth.currentUser.isAnonymous){location.replace('/account.html');return}
 await waitForAccountApproval();
 let admitted=false,lounge=false;
 try{if(parent!==window){admitted=parent.NovaQueue?.canEnter?.()===true;lounge=parent.NovaQueue?.state?.state==='waiting'&&['/ai.html','/ai-screen.html','/hoops.html','/battleground.html','/novaflip.html'].includes(location.pathname)}}catch{}
 if(!admitted&&!lounge){await import('./nova-queue.mjs');await waitForQueueAdmission()}
 document.documentElement.classList.remove('nova-access-checking');
}
enter().catch(error=>{const message=document.createElement('section');message.id='nova-access-error';message.style.cssText='position:fixed;inset:0;z-index:2147483647;display:grid;place-content:center;gap:16px;text-align:center;background:#09090b;color:white;padding:24px;font:16px system-ui';const text=document.createElement('p');text.textContent=error.message||'Nova could not confirm your access.';const retry=document.createElement('button');retry.textContent='Retry connection';retry.onclick=()=>location.reload();message.append(text,retry);document.body.append(message)});
