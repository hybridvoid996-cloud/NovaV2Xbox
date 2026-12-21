import {createPublicSearchCache} from './public-search-cache.mjs';
const provider='https://cirrusbk6l.planet35.com';
const caches=new WeakMap();
export async function musicSearchRelay(req,res,request=fetch){
 const reply=(status,data)=>{res.statusCode=status;res.setHeader('Content-Type','application/json');res.setHeader('Cache-Control','no-store');res.end(JSON.stringify(data))};
 if(req.method!=='GET')return reply(405,{error:'Use GET.'});
 const q=String(req.query?.q||new URL(req.url,'http://nova.local').searchParams.get('q')||'').trim();if(!q||q.length>160)return reply(400,{error:'Enter a song or artist, up to 160 characters.'});
 let cache=caches.get(request);if(!cache){cache=createPublicSearchCache();caches.set(request,cache)}
 try{
  const items=await cache(q,async()=>{
   let response;
   for(let attempt=0;attempt<2;attempt++){
    response=await request(provider+'/_o/m/search?q='+encodeURIComponent(q),{headers:{Accept:'application/json'},cache:'no-store',signal:AbortSignal.timeout(12000)});
    if(response.ok)break;
    const status=response.status;await response.body?.cancel();
    if(![404,408,500,502,503,504].includes(status)||attempt===1)throw Error('Music search is temporarily unavailable. Try again shortly.');
   }
   const data=await response.json(),rows=Array.isArray(data)?data:data?.results;
   if(!Array.isArray(rows))throw Error('The music service returned an invalid response.');
   return rows.slice(0,40);
  });
  return reply(200,items);
 }catch{return reply(502,{error:'Could not reach music search. Try again shortly.'})}
}
