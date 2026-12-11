export function isProxiedStore(name){return /^https?:\/\/[^/@\s]+@/.test(name)}
export function isProxiedDirectory(name){return /^https?:--[^/\s]+$/.test(name)}
export function isSearchStorageKey(key){
 return /^(nova_search_|nova-search-|nova-devtools-)/.test(key)||/^(?:[a-z0-9-]+\.)*[a-z0-9-]+(?::\d+)?@/i.test(key)||/^\[[0-9a-f:]+\](?::\d+)?@/i.test(key);
}
export function clearSearchSessionStorage(storage){for(const key of Object.keys(storage))if(isSearchStorageKey(key))storage.removeItem(key)}
function removeDatabase(idb,name){return new Promise((resolve,reject)=>{
 const request=idb.deleteDatabase(name),timer=setTimeout(()=>reject(Error('Close other Nova browsing tabs and try again.')),2500);
 request.onsuccess=()=>{clearTimeout(timer);resolve()};request.onerror=()=>{clearTimeout(timer);reject(request.error)};request.onblocked=()=>{clearTimeout(timer);reject(Error('Close other Nova browsing tabs and try again.'))};
})}
// Scramjet's cookie jar is shared across controllers. Write a newer empty state
// rather than deleting its database, so open controllers receive the clear too.
export async function clearProxyCookies(env=globalThis){
 const db=await new Promise((resolve,reject)=>{const r=env.indexedDB.open('__scramjet_controller',1);r.onupgradeneeded=()=>{if(!r.result.objectStoreNames.contains('state'))r.result.createObjectStore('state')};r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)});
 let updatedAt;
 try{await new Promise((resolve,reject)=>{const tx=db.transaction('state','readwrite'),store=tx.objectStore('state'),r=store.get('cookies');r.onsuccess=()=>{updatedAt=Math.max(Date.now(),(r.result?.updatedAt||0)+1);store.put({cookies:'{}',updatedAt},'cookies')};tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error)})}finally{db.close()}
 if(env.BroadcastChannel){const channel=new env.BroadcastChannel('__scramjet_controller_channel');channel.postMessage({updatedAt});channel.close()}
}
export async function clearSearchData(env=globalThis){
 const warnings=[];
 for(const storage of [env.localStorage,env.sessionStorage]){
  for(const key of Object.keys(storage))if(isSearchStorageKey(key))storage.removeItem(key);
 }
 try{await clearProxyCookies(env)}catch{warnings.push('Website cookies could not be cleared. Please retry.')}
 if(env.caches)for(const name of await env.caches.keys())if(isProxiedStore(name))try{await env.caches.delete(name)}catch{warnings.push('Some website caches could not be cleared. Please retry.')}
 if(env.indexedDB.databases){for(const {name}of await env.indexedDB.databases())if(isProxiedStore(name))try{await removeDatabase(env.indexedDB,name)}catch(e){warnings.push(e.message)}}else warnings.push('This browser cannot list all website databases.');
 if(env.navigator?.storage?.getDirectory){try{const root=await env.navigator.storage.getDirectory();for await(const [name]of root.entries())if(isProxiedDirectory(name))try{await root.removeEntry(name,{recursive:true})}catch{warnings.push('Some website files are still open. Close other browsing tabs and try again.')}}catch{warnings.push('Website offline files could not be cleared. Please retry.')}}
 return [...new Set(warnings)];
}
