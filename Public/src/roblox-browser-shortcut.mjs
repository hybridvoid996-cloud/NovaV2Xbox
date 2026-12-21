// Keep Roblox outside Nova's iframe so its shared-memory engine stays isolated.
import {findRobloxBrowser} from './roblox-browser-launch.mjs?v=20261122-launch2';
import {watchRobloxAccess} from './roblox-access-watch.mjs';
import {updateRobloxWelcome} from './roblox-free-day.mjs';
const nav=document.querySelector('header nav');
if(nav){
 const button=document.createElement('button');button.type='button';button.hidden=true;button.style.display='none';let allowed=false,granted=false,currentStatus;
 button.dataset.robloxBrowser='true';button.setAttribute('aria-label','Roblox');button.title='Roblox · opens in a new tab';
 button.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" stroke="none" d="M5.1.7 23.3 5.1 18.9 23.3.7 18.9ZM9.7 8.1l-1.6 6.2 6.2 1.6 1.6-6.2Z"/></svg><span>Roblox</span>';
 {const apps=nav.querySelector('[data-page="apps"]');if(apps)apps.after(button);else nav.append(button)}   // Games, Apps, then Roblox;
 let playerURL=new URL('/roblox.html?gameProxy=1',location.href).href;
 
 const sync=()=>{const previous=window.NovaRobloxAccess;allowed=granted&&window.novaHomeProfile?.role==='owner';window.NovaRobloxAccess=allowed;button.hidden=!allowed;button.style.display=allowed?'':'none';updateRobloxWelcome(button,allowed?currentStatus:null);if(previous!==allowed)dispatchEvent(new Event('nova-roblox-access-changed'))};
 watchRobloxAccess((value,status)=>{granted=value;currentStatus=status;sync()}).then(stop=>addEventListener('pagehide',stop,{once:true})).catch(()=>sync());
 sync();
 button.onclick=()=>{
  if(!playerURL||!allowed)return;
  let opened;try{opened=window.open(playerURL,'_blank')}catch{}
  if(opened){try{opened.opener=null}catch{}button.title='Roblox · opens in a new tab'}
  else{
   const dialog=document.createElement('dialog');dialog.setAttribute('aria-label','Open Roblox');
   dialog.style.cssText='padding:26px;border:1px solid #ffffff30;border-radius:16px;background:#181818;color:#eee;font:14px Segoe UI;max-width:360px';
   const title=document.createElement('h2'),copy=document.createElement('p'),link=document.createElement('a'),close=document.createElement('button');
   title.textContent='Open Roblox';copy.textContent='Your browser blocked the new tab. Use this link to open the player.';
   link.textContent='Open Roblox player';link.href=playerURL;link.target='_blank';link.rel='noopener';link.style.cssText='display:inline-block;padding:12px;background:#eee;color:#111;border-radius:8px;text-decoration:none';
   close.textContent='Close';close.style.cssText='margin-left:12px;background:none;color:#eee;border:0;cursor:pointer';close.onclick=()=>dialog.close();
   dialog.append(title,copy,link,close);dialog.addEventListener('close',()=>dialog.remove(),{once:true});document.body.append(dialog);dialog.showModal();
  }
 };
 window.NovaOpenRoblox=()=>{if(allowed)button.click()};
 addEventListener('nova-profile-changed',sync);
 findRobloxBrowser(location.href).then(url=>{if(url)playerURL=new URL('/roblox.html?gameProxy=1',url).href;sync()});
}
