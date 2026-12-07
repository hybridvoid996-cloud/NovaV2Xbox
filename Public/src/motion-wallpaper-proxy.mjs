// Public MotionBgs media only. Catalogue, thumbnails and video share Nova's
// existing encrypted transport. Saved preferences retain stable original URLs.
import {musicConnection} from './nova-music-connection.mjs';
let controller;const mediaCache=new Map();let active=0;const waiting=[];
async function mediaSlot(job){if(active>=4)await new Promise(resolve=>waiting.push(resolve));active++;try{return await job()}finally{active--;waiting.shift()?.()}}
if(typeof addEventListener==='function')addEventListener('pagehide',()=>{for(const job of mediaCache.values())job.then(URL.revokeObjectURL).catch(()=>{});mediaCache.clear()},{once:true});
export function motionTarget(value){const u=new URL(value);if(u.origin!=='https://motionbgs.com'||u.username||u.password||u.search||u.hash||!/^\/(?:tag:(?:nature|space|games|car|animal|japan)(?:\/\d+)?\/?|[a-z0-9][a-z0-9-]{0,150}|media\/\d+\/[\w.-]+\.mp4|i\/c\/\d+x\d+\/media\/\d+\/[\w.-]+|dl\/(?:hd|4k)\/\d+\/?)$/.test(u.pathname))throw Error('Unsupported wallpaper address.');return u;}
async function connection(){const next=await musicConnection();await next.transport.init();if(next!==controller)controller=next;return controller;}
export async function motionText(value,signal){const target=motionTarget(value),c=await connection();signal=signal?AbortSignal.any([signal,AbortSignal.timeout(20000)]):AbortSignal.timeout(20000);const r=await c.transport.request(target,'GET',null,[['Accept','text/html'],['User-Agent',navigator.userAgent]],signal);const response=new Response(r.body,{status:r.status,headers:r.headers});if(!response.ok)throw Error('MotionBgs returned HTTP '+response.status+' through the wallpaper connection.');const html=await response.text();if(html.length>2000000)throw Error('Wallpaper response is too large.');return html;}
export async function motionMediaURL(value){
 const target=motionTarget(value);if(mediaCache.has(target.href))return mediaCache.get(target.href);
 const job=mediaSlot(async()=>{const c=await connection();let url=target;
  for(let redirects=0;redirects<4;redirects++){
   const raw=await c.transport.request(url,'GET',null,[['Accept','image/*,video/*'],['User-Agent',navigator.userAgent]],AbortSignal.timeout(45000));
   const response=new Response(raw.body,{status:raw.status,headers:raw.headers});
   if([301,302,303,307,308].includes(response.status)){const location=response.headers.get('location');await response.body?.cancel();url=motionTarget(new URL(location,url).href);continue}
   if(!response.ok||!/^image\/|^video\/|^application\/octet-stream/i.test(response.headers.get('content-type')||'')){await response.body?.cancel();throw Error('Wallpaper media could not load through Nova.')}
   if(Number(response.headers.get('content-length'))>100*1024*1024){await response.body?.cancel();throw Error('This background is too large. Choose another.')}const blob=await response.blob();if(blob.size>100*1024*1024)throw Error('This background is too large. Choose another.');return URL.createObjectURL(blob);
  }throw Error('Wallpaper media redirected too many times.');
 });mediaCache.set(target.href,job);job.then(()=>{if(mediaCache.size<=64)return;for(const [key,entry]of mediaCache){if(key===target.href)continue;entry.then(blob=>{if(![...document.querySelectorAll('img,video')].some(el=>el.src===blob||el.poster===blob)){URL.revokeObjectURL(blob);if(mediaCache.get(key)===entry)mediaCache.delete(key)}}).catch(()=>{});if(mediaCache.size<=48)break}}).catch(()=>{});job.catch(()=>mediaCache.delete(target.href));return job;
}
export function routeMotionMedia(root=document){
 const seen=new WeakMap();let queued=false;
 const scan=()=>{queued=false;for(const el of root.querySelectorAll('img,video'))for(const attr of ['src','poster']){const raw=el.getAttribute(attr);if(!raw?.startsWith('https://motionbgs.com/')||seen.get(el)?.[attr]===raw)continue;seen.set(el,{...seen.get(el),[attr]:raw});motionMediaURL(raw).then(url=>{if(el.isConnected&&el.getAttribute(attr)===raw){if(attr==='src')el.dataset.novaMotionSource=raw;el.setAttribute(attr,url)}}).catch(()=>{seen.delete(el)})}};
 const observer=new MutationObserver(()=>{if(!queued){queued=true;queueMicrotask(scan)}});observer.observe(root.documentElement||root,{childList:true,subtree:true,attributes:true,attributeFilter:['src','poster']});scan();return ()=>observer.disconnect();
}
