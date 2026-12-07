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

// Observe headers only. Keep streaming responses intact; never buffer the engine
// or copy URLs, query strings, response bodies, or credentials into diagnostics.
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
 try{
  const response=await fetch(event.request);
  const html=/text\\/html/i.test(response.headers.get('content-type')||'');
  if(!response.ok||html)report(html?'unexpected-html':'http-error',response.status);
  else if(known.includes(file))report('loaded',response.status);
  return response;
 }catch(error){report('network-error');throw error}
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
