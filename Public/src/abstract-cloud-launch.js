/* Launch the selected title through Abstract's own visible cloud controls. */
(()=>{
 function attach(doc,item,{signal,onReady=()=>{},onStatus=()=>{},onError=()=>{}}={}){
  if(!item.sourceId||signal?.aborted)return false;
  if(doc.__novaAbstractCloud)return true;
  doc.__novaAbstractCloud=true;const win=doc.defaultView;let selected=false,stopped=false;
  const stop=()=>{if(stopped)return;stopped=true;observer.disconnect();win.clearInterval(poll);win.clearTimeout(timeout);signal?.removeEventListener('abort',stop)};
  const update=()=>{
   if(stopped)return;
   const error=doc.querySelector('.luna__banner--error');if(error?.textContent.trim()){onError(error.textContent.trim().slice(0,220));stop();return}
   const video=doc.querySelector('video.luna__iframe');
   if(video&&video.readyState>=2&&video.videoWidth>0){onReady();stop();return}
   const status=doc.querySelector('.luna__status-text');if(status?.textContent.trim())onStatus(status.textContent.trim().slice(0,180));
   if(selected)return;
   const card=[...doc.querySelectorAll('.luna__card')].find(card=>{const src=card.querySelector('img')?.getAttribute('src')||'';return src.includes('/'+item.sourceId+'_')||src.includes('/'+item.sourceId+'.')||card.querySelector('.luna__card-title')?.textContent.trim()===item.name});
   const play=card?.querySelector('button.luna__play');if(play&&!play.disabled){selected=true;onStatus('Starting '+item.name+' on Abstract…');play.click()}
  };
  const observer=new win.MutationObserver(update);observer.observe(doc.documentElement,{childList:true,subtree:true,attributes:true,attributeFilter:['disabled','class']});
  const poll=win.setInterval(update,250),timeout=win.setTimeout(()=>{onError('Abstract did not start a video stream. Try again or choose another server.');stop()},90000);
  signal?.addEventListener('abort',stop,{once:true});win.addEventListener('pagehide',stop,{once:true});update();return true;
 }
 window.NovaAbstractCloud={attach};
})();
