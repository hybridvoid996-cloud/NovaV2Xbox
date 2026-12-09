export function prepareRobloxServiceWorker(source){
 const marker='if (!/^https?:/.test(request.url) || new URL(request.url).origin === self.location.origin) return;';
 if(!source.includes(marker))throw Error('Roblox service worker integration changed.');
 const prepared=source.replace(marker,`const target = new URL(request.url);
  if (!/^https?:/.test(target.protocol)) return;
  if (target.origin === self.location.origin) {
    if (request.method === 'GET' && target.pathname.startsWith(SCOPE.pathname + 'engine/')) event.respondWith(novaEngineResource(event));
    return;
  }
  // Nova/Firebase authentication and the game relay must never wait on the
  // Roblox page's HTTP relay, which only starts after authentication finishes.
  if (!['roblox.com', 'rbxcdn.com', 'robloxusercontent.com', 'rbx.com'].some(domain => target.hostname === domain || target.hostname.endsWith('.' + domain))) return;`);
 return prepared+robloxEngineResourceHandler+(prepared.includes('nova-blox-claim')?'':robloxWorkerClaimHandler);
}

// Keep engine streams intact. Only the fixed, bundled startup model fallback is
// buffered for integrity verification. No private URLs enter diagnostics.
export const robloxEngineResourceHandler=`
async function novaEngineResource(event){
 const path=new URL(event.request.url).pathname;
 const file=path.split('/').pop();
 const relative=path.slice((SCOPE.pathname+'engine/').length);
 const assetPath=/^[A-Za-z0-9_@ .()+%/-]{1,220}$/.test(relative)?relative:'';
 const known=['WasmPlayer.js','WebClient-proxy.js','WebClient.js','WebClient.wasm','WebClient.fsindex.txt','PinnedFlags.json','shaders_glsles3_web.pack','shaders_webgpu.pack'];
 const label=known.includes(file)?file:(/\\.pack$/.test(file)?'engine pack':/\\.(?:ttf|otf)$/.test(file)?'engine font':'engine asset');
 const report=(result,status=0)=>{
  event.waitUntil((async()=>{try{const page=await relayPage(event.clientId);page.postMessage({type:'nova-engine-resource',label,result,status,assetPath})}catch{}})());
 };
 const recover=async()=>{
  const fallback={
   'ExtraContent/models/InExperience/InExperience.rbxm':{file:'InExperience.bin',size:15714082,hash:'2ce41ba662748e2622765f666b862327faa3c4c96cdd330995c37c4f97119bed'},
   'ExtraContent/models/AvatarContextMenu/AvatarContextArrow.rbxm':{file:'AvatarContextArrow.bin',size:5220,hash:'0a69decf50c83fb9caeec3f7e9c26a0c4a5ef3338ca1a275a208df890a27787b'}
  }[relative];if(!fallback)return null;
  try{
   const backup=await fetch(new URL('startup/'+fallback.file,SCOPE).href,{cache:'no-cache',credentials:'same-origin'});
   if(!backup.ok||/text\\/html/i.test(backup.headers.get('content-type')||''))return null;
   const bytes=await backup.arrayBuffer();
   if(bytes.byteLength!==fallback.size)return null;
   const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),x=>x.toString(16).padStart(2,'0')).join('');
   if(hash!==fallback.hash)return null;
   report('recovered',200);
   return new Response(bytes,{status:200,headers:{'content-type':'application/octet-stream','content-length':String(bytes.byteLength),'cross-origin-resource-policy':'same-origin'}});
  }catch{return null}
 };
 try{
  const response=await fetch(event.request);
  const html=/text\\/html/i.test(response.headers.get('content-type')||'');
  if(!response.ok||html){const replacement=await recover();if(replacement){response.body?.cancel().catch(()=>{});return replacement}report(html?'unexpected-html':'http-error',response.status);}
  else if(known.includes(file))report('loaded',response.status);
  return response;
 }catch(error){const replacement=await recover();if(replacement)return replacement;report('network-error');throw error}
}
`;

export const robloxWorkerClaimHandler=`
self.addEventListener('message',event=>{
 if(event.data?.type!=='nova-blox-claim'||event.source?.type!=='window')return;
 let client;try{client=new URL(event.source.url)}catch{return}
 if(client.origin!==self.location.origin||!client.pathname.startsWith(SCOPE.pathname))return;
 event.waitUntil(self.clients.claim());
});
`;
