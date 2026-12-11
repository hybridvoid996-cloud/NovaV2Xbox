export function coordinateSearchReset({win=window,close,onComplete}){
 const channel=win.BroadcastChannel?new win.BroadcastChannel('nova-search-full-reset'):null;
 const key='nova-browser-reset-epoch';let pending=Promise.resolve(),last=win.localStorage.getItem(key);
 const stop=()=>pending=Promise.resolve().then(close).catch(()=>{});
 if(channel)channel.onmessage=e=>{if(e.data?.type==='begin')stop();if(e.data?.type==='complete')complete(e.data.id)};
 async function complete(id){if(!id||last===id)return;last=id;await stop();onComplete()}
 const storage=e=>{if(e.key===key&&e.newValue)complete(e.newValue)};
 win.addEventListener('storage',storage);
 return {
  async begin(){channel?.postMessage({type:'begin'});await close();/* Let other live Search documents release their website connections. */await new Promise(r=>win.setTimeout(r,500))},
  finish(){const id=String(Date.now())+'-'+Math.random().toString(36).slice(2);last=id;win.localStorage.setItem(key,id);channel?.postMessage({type:'complete',id})},
  dispose(){channel?.close();win.removeEventListener('storage',storage)}
 };
}
