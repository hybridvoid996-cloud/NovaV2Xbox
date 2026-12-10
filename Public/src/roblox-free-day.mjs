import {shouldAnnounceRoblox} from './roblox-announcement-policy.mjs';
let active=null;
export function updateRobloxWelcome(button,status){
 if(!document.getElementById('nova-roblox-day-style')){const link=document.createElement('link');link.id='nova-roblox-day-style';link.rel='stylesheet';link.href='/src/roblox-free-day.css';document.head.append(link)}
 const open=!!status?.publicOpen&&!status.paused;
 if(status)button.dataset.publicOpen=String(open);else delete button.dataset.publicOpen;
 button.setAttribute('aria-label',status?`Roblox · ${open?'open to everyone':'public access closed'}`:'Roblox · checking access');
 button.title=button.getAttribute('aria-label');
 if(!shouldAnnounceRoblox(status)){if(active?.open)active.close();else if(active){active.remove();active=null}return}
 const key='nova-roblox-free-day:'+status.uid+':'+status.publicSince;
 let seen=false;try{seen=localStorage.getItem(key)==='1'}catch{}
 if(seen||active)return;
 const until=status.publicUntil;
 const today=until&&new Intl.DateTimeFormat('en-CA',{timeZone:'America/New_York',month:'numeric',day:'numeric'}).format(new Date(until-1))===new Intl.DateTimeFormat('en-CA',{timeZone:'America/New_York',month:'numeric',day:'numeric'}).format(new Date());
 const dialog=document.createElement('dialog');dialog.className='nova-roblox-day';dialog.setAttribute('aria-labelledby','nova-roblox-day-title');
 dialog.innerHTML='<button class="nrd-close" aria-label="Close announcement">×</button><span class="nrd-label"><i></i> EVERYONE’S INVITED</span><div class="nrd-icon" aria-hidden="true">◇</div><h2 id="nova-roblox-day-title"></h2><p></p><div class="nrd-actions"><button class="nrd-play">Play Roblox <span aria-hidden="true">↗</span></button><button class="nrd-later">Maybe later</button></div><small></small>';
 dialog.querySelector('h2').textContent=today?'Roblox. Free today.':'Roblox is open to everyone.';
 dialog.querySelector('p').textContent='Your next adventure is on Nova. Jump into Roblox with free access while the event is open.';
 dialog.querySelector('small').textContent=until?'Free access ends '+new Intl.DateTimeFormat('en-US',{timeZone:'America/New_York',month:'short',day:'numeric',hour:'numeric',minute:'2-digit',timeZoneName:'short'}).format(new Date(until))+'. Roblox sign-in required.':'Free access is open until the owner closes it. Roblox sign-in required.';
 const dismiss=()=>dialog.close();dialog.querySelector('.nrd-close').onclick=dismiss;dialog.querySelector('.nrd-later').onclick=dismiss;dialog.querySelector('.nrd-play').onclick=()=>{dismiss();button.click()};
 dialog.addEventListener('close',()=>{dialog.remove();active=null;try{localStorage.setItem(key,'1')}catch{}},{once:true});
 // Wait for startup and other welcome dialogs so announcements never stack.
 active=dialog;document.body.append(dialog);
 const show=()=>{if(!dialog.isConnected)return;if(document.hidden||document.querySelector('dialog[open],#nova-home-boot:not([hidden])')){setTimeout(show,1000);return}dialog.showModal()};show();
}
