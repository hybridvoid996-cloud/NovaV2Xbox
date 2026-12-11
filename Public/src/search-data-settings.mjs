import {coordinateSearchReset} from './search-reset-coordination.mjs';
import {clearSearchData,clearSearchSessionStorage} from './search-data-reset.mjs';
const fresh=()=>{const url=new URL(location.href);url.searchParams.delete('url');url.searchParams.set('fresh',Date.now());location.replace(url.href)};
const reset=coordinateSearchReset({close:async()=>{await window.NovaSearchTools?.closeForReset?.();clearSearchSessionStorage(sessionStorage)},onComplete:fresh});
const pane=document.querySelector('[data-pane="history"]');
if(pane){
 const section=document.createElement('section');section.style.cssText='margin-top:28px;padding-top:20px;border-top:1px solid #ffffff20';
 section.innerHTML='<h3>Start fresh</h3><p>Delete all browsing data saved by Nova Search on this device: history, bookmarks, shortcuts, preferences, website logins and offline files.</p><button type="button" id="clear-search-data">Clear all browsing data</button>';
 pane.append(section);
 const dialog=document.createElement('dialog');dialog.setAttribute('aria-label','Clear all browsing data');dialog.style.cssText='width:min(440px,calc(100vw - 32px));box-sizing:border-box;background:#111;color:#eee;border:1px solid #ffffff26;border-radius:18px;padding:26px;font:14px/1.6 system-ui';
 dialog.innerHTML='<h2 style="margin-top:0">Start fresh in Search?</h2><p>This deletes saved browsing data and closes your Nova Search tabs. Websites using Nova’s shared browsing connection may sign out too.</p><p>Your Nova account, coins and Nova game saves are kept. This does not clear Chrome’s own browsing history or files you downloaded.</p><p data-reset-status role="status"></p><div style="display:flex;justify-content:flex-end;gap:10px"><button type="button" data-cancel>Cancel</button><button type="button" data-confirm>Delete browsing data</button></div>';
 document.body.append(dialog);const status=dialog.querySelector('[data-reset-status]'),confirm=dialog.querySelector('[data-confirm]'),cancel=dialog.querySelector('[data-cancel]');let busy=false;
 for(const b of [confirm,cancel])b.style.cssText='padding:11px 15px;border-radius:10px;border:1px solid #ffffff30;background:#ffffff10;color:inherit;font:600 13px system-ui;cursor:pointer';confirm.style.background='#eee';confirm.style.color='#111';
 section.querySelector('button').onclick=()=>{status.textContent='';dialog.showModal()};cancel.onclick=()=>dialog.close();dialog.addEventListener('cancel',e=>{if(busy)e.preventDefault()});
 confirm.onclick=async()=>{if(busy)return;busy=true;confirm.disabled=cancel.disabled=true;status.textContent='Clearing browsing data…';try{
  await reset.begin();
  const warnings=await clearSearchData();
  if(warnings.length){status.textContent='Some data was cleared. '+warnings.join(' ');confirm.textContent='Try again';return}
  reset.finish();fresh();
 }catch(e){status.textContent='Could not clear all data. '+e.message;confirm.textContent='Try again'}finally{busy=false;confirm.disabled=cancel.disabled=false}};
}
