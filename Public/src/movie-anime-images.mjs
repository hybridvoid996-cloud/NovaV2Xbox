import {animeArtwork} from './movie-anime-catalog.mjs';
const cache=new Map();let active=0;const queue=[];
async function limited(work){if(active>=4)await new Promise(resolve=>queue.push(resolve));active++;try{return await work()}finally{active--;queue.shift()?.()}}
export async function readAnimeImage(transport,value){
 let url=animeArtwork(value);await transport.init();
 for(let hop=0;hop<4;hop++){
  const raw=await transport.request(url,'GET',null,[['Accept','image/avif,image/webp,image/*']],AbortSignal.timeout(12000));
  const response=new Response(raw.body,{status:raw.status,headers:raw.headers});
  if([301,302,303,307,308].includes(response.status)){const next=response.headers.get('location');await response.body?.cancel();if(!next)throw Error('Missing artwork redirect');url=animeArtwork(new URL(next,url).href);continue}
  if(!response.ok||!/^image\/(?:jpeg|png|webp|avif)(?:;|$)/i.test(response.headers.get('content-type')||'')||Number(response.headers.get('content-length'))>3000000){await response.body?.cancel();throw Error('Anime artwork unavailable')}
  const blob=await response.blob();if(blob.size>3000000)throw Error('Anime artwork too large');return blob;
 }throw Error('Too many artwork redirects');
}
export function bindAnimeImageFallback(image,value,{connect,onFailure=()=>{}}){
 let attempted=false,objectURL;
 const release=()=>{if(objectURL){URL.revokeObjectURL(objectURL);objectURL=null}};
 image.addEventListener('load',release);
 image.onerror=async()=>{
  if(attempted){release();onFailure();return}attempted=true;
  try{
   const key=animeArtwork(value).href;
   let job=cache.get(key);if(!job){job=limited(async()=>readAnimeImage((await connect()).transport,key));cache.set(key,job);if(cache.size>24)cache.delete(cache.keys().next().value);job.catch(()=>{if(cache.get(key)===job)cache.delete(key)})}
   const blob=await job;if(!image.isConnected)return;objectURL=URL.createObjectURL(blob);image.src=objectURL;
  }catch{if(image.isConnected)onFailure()}
 };
 return ()=>{release();image.onerror=null;image.removeEventListener('load',release)};
}
