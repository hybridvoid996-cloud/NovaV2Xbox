import {animeArtwork} from './movie-anime-catalog.mjs';
const cache=new Map();let active=0;const queue=[];
export function animeRecoveryArtwork(value){
 try{return animeArtwork(value)}catch{}
 const url=new URL(value);if(url.protocol!=='https:'||url.username||url.password||url.port)throw Error('Unsupported anime artwork');
 if(url.hostname==='s4.anilist.co'&&/^\/file\/anilistcdn\/media\/anime\/(?:cover\/(?:large|medium)|banner)\/[A-Za-z0-9_.-]+$/.test(url.pathname)||url.hostname==='img1.ak.crunchyroll.com'&&/^\/i\/spire[0-9]+-tmb\/[A-Za-z0-9_.-]+$/.test(url.pathname))return url;
 throw Error('Unsupported anime artwork');
}
async function limited(work){if(active>=4)await new Promise(resolve=>queue.push(resolve));active++;try{return await work()}finally{active--;queue.shift()?.()}}
export async function readAnimeImage(transport,value){
 let url=animeRecoveryArtwork(value);await transport.init();
 for(let hop=0;hop<4;hop++){
  const raw=await transport.request(url,'GET',null,[['Accept','image/avif,image/webp,image/*']],AbortSignal.timeout(12000));
  const response=new Response(raw.body,{status:raw.status,headers:raw.headers});
  if([301,302,303,307,308].includes(response.status)){const next=response.headers.get('location');await response.body?.cancel();if(!next)throw Error('Missing artwork redirect');url=animeRecoveryArtwork(new URL(next,url).href);continue}
  if(!response.ok||!/^image\/(?:jpeg|png|webp|avif)(?:;|$)/i.test(response.headers.get('content-type')||'')||Number(response.headers.get('content-length'))>3000000){await response.body?.cancel();throw Error('Anime artwork unavailable')}
  const blob=await response.blob();if(blob.size>3000000)throw Error('Anime artwork too large');return blob;
 }throw Error('Too many artwork redirects');
}
export function bindAnimeImageFallback(image,value,{connect,onFailure=()=>{}}){
 const original=image.src;image.dataset.novaAnimeImageRecovery=original;
 let attempted=false,objectURL;const fallback=async()=>{const id=image.dataset.novaAnimeId,episode=image.dataset.novaAnimeEpisode;if(!/^[1-9]\d{0,7}$/.test(id||''))throw Error('No alternate artwork');const url=new URL('/api/movies',original);url.search=new URLSearchParams({op:'anime-artwork',id,...(episode?{episode}: {})});const response=await fetch(url,{signal:AbortSignal.timeout(15000)});if(!response.ok||!/^image\//.test(response.headers.get('content-type')||''))throw Error('Alternate artwork unavailable');const blob=await response.blob();if(blob.size>3000000)throw Error('Artwork too large');return blob;};
 const release=()=>{if(objectURL){URL.revokeObjectURL(objectURL);objectURL=null}};
 image.addEventListener('load',release);
 image.onerror=async()=>{
  if(attempted){release();onFailure();return}attempted=true;
  try{
   const key=animeRecoveryArtwork(value).href;
   let job=cache.get(key);if(!job){job=limited(async()=>readAnimeImage((await connect()).transport,key));cache.set(key,job);if(cache.size>24)cache.delete(cache.keys().next().value);job.catch(()=>{if(cache.get(key)===job)cache.delete(key)})}
   const blob=await job.catch(fallback);if(!image.isConnected||image.src!==original)return;objectURL=URL.createObjectURL(blob);image.src=objectURL;
  }catch{if(image.isConnected&&image.src===original)onFailure()}
 };
 return ()=>{release();image.onerror=null;image.removeEventListener('load',release)};
}

// Covers, hero artwork, hover previews and episode stills use the same recovery.
export function installAnimeImageRecovery(root,{connect}){
 const failed=event=>{
  const image=event.target;if(image?.tagName!=='IMG'||image.dataset.novaAnimeImageRecovery===image.src)return;
  let source;try{const url=new URL(image.src,location.href);source=animeRecoveryArtwork(url.pathname==='/api/movies'&&url.searchParams.get('op')==='image'?url.searchParams.get('url'):url.href).href}catch{return}
  bindAnimeImageFallback(image,source,{connect});image.onerror();
 };
 root.addEventListener('error',failed,true);return ()=>root.removeEventListener('error',failed,true);
}
