import {createAnimeProviders} from './movie-anime-providers.mjs';
import {animeSnapshot} from './movie-anime-snapshot.mjs';
import {createShuttleCatalog} from './movie-shuttle.mjs';
import {createMovyCatalog} from './movie-movy.mjs';
import {createAchcromaCatalog} from './movie-achcroma.mjs';
import {mergeMovieShelves} from './movie-shelf-merge.mjs';
import {resolveAnimeBackup} from './movie-anime-backup.mjs';
const bounded=(promise,ms)=>new Promise(resolve=>{const timer=setTimeout(()=>resolve(null),ms);promise.then(value=>{clearTimeout(timer);resolve(value)},()=>{clearTimeout(timer);resolve(null)})});
export function mergeFreshAnimeEpisodes(base=[],fresh=[]){return fresh.map(e=>{const fallback=base.find(v=>v.number===e.number)||{};return {...fallback,...e,still:e.still||fallback.still||'',name:/^Episode \d+$/.test(e.name||'')?fallback.name||e.name:e.name}})}
export function withMovieBackup(primary,{request=fetch,now=Date.now}={}){const animeProviders=createAnimeProviders(request,now),backup=createAchcromaCatalog(request),movy=createMovyCatalog(request),shuttle=createShuttleCatalog(request),cache=new Map();return async(req,res)=>{
 const p=new URL(req.url,'http://nova.local').searchParams,op=p.get('op')||'home',type=p.get('type')||'movie',id=p.get('id')||'',q=(p.get('q')||'').trim();
 if(!['GET','HEAD'].includes(req.method)||!['home','browse','anime','search','details','season','achcromaList'].includes(op)||op==='search'&&(!q||q.length>120)||['details','season'].includes(op)&&(!/^\d{1,9}$/.test(id)||!['movie','tv','anime'].includes(type))||op==='season'&&!/^\d{1,3}$/.test(p.get('season')||'1')||op==='browse'&&!['movie','tv'].includes(type))return primary(req,res);
 const reply=(code,data)=>{res.statusCode=code;res.setHeader('Content-Type','application/json');res.setHeader('Cache-Control','no-store');res.end(JSON.stringify(data))};
 const fresh=p.get('fresh')==='1';const stable=new URLSearchParams(p);stable.delete('fresh');const key=stable.toString(),old=cache.get(key);if(!fresh&&old&&old.until>now())return reply(200,old.data);
 if(op==='achcromaList'){try{const data=await backup(op,p);return reply(200,data)}catch(e){return reply(400,{error:e.message})}}
 const snapshot=(op==='search'||op==='details'&&type==='tv'?animeSnapshot():Promise.resolve(null)).then(d=>Object.values(d?.rails||{}).flatMap(r=>r.results||[])).catch(()=>[]);
 const animeSearch=op==='search'?bounded(animeProviders.search(q),3800):Promise.resolve(null);
 const original=(async()=>{let status=200,body;await primary(req,{set statusCode(v){status=v},get statusCode(){return status},setHeader(){},end(v){body=v}});if(status!==200)throw Error('Primary catalog unavailable');const data=JSON.parse(body);return data})();
 original.catch(()=>{});
 if(op==='anime'){
  const live=animeProviders.catalog({fresh});
  // If the first response must use a snapshot, a slower live result still refreshes the cache.
  live.then(result=>{cache.set(key,{data:result,until:now()+60000})},()=>{});
  const result=await bounded(live,2800)||old?.data||await animeSnapshot()||await bounded(original,200);
  if(!result)return reply(502,{error:'Anime updates could not connect. Please retry.'});
  if(!result.cached)cache.set(key,{data:result,until:now()+60000});
  return reply(200,result);
 }
 if(op==='details'&&type==='anime'){
  const provider=animeProviders.details(id,{fresh});
  const live=await bounded(provider,4500),base=await bounded(original,live?100:500);
  const data=live?{...(base||{}),...live,episodeItems:mergeFreshAnimeEpisodes(base?.episodeItems,live.episodeItems)}:base||old?.data||await animeSnapshot(id);
  if(!data)return reply(502,{error:'This anime could not connect. Please retry.'});
  const mapped=await bounded(resolveAnimeBackup(data,backup),1200);let result={...(mapped?{...data,playbackBackup:mapped}:data),...(!live?{cached:true}: {})};
  if(!result.animePlayers?.length){const saved=await animeSnapshot(id);if(saved?.animePlayers?.length)result={...result,animePlayers:saved.animePlayers};}
  if(mapped?.type==='tv'){const segment=mapped.segments?.[0];if(segment){const seasonData=await bounded(backup('season',new URLSearchParams({id:String(mapped.id),type:'tv',season:String(segment.season)})),1600);if(seasonData?.episodes){result={...result,episodeItems:Array.from({length:data.episodes},(_,i)=>{const original=(data.episodeItems||[]).find(e=>e.number===i+1)||{number:i+1},extra=seasonData.episodes.find(e=>(e.number||e.episode)===i+1)||{};return {...original,name:extra.name||extra.title||original.name,overview:original.overview||extra.overview||'',still:original.still||extra.still||extra.still_path||'',runtime:original.runtime||extra.runtime}})}}}}

  cache.set(key,{data:result,until:now()+(result.cached?15000:60000)});
  provider.then(value=>{cache.set(key,{data:{...result,...value,episodeItems:mergeFreshAnimeEpisodes(result.episodeItems,value.episodeItems)},until:now()+60000})},()=>{});
  if(cache.size>100)cache.delete(cache.keys().next().value);return reply(200,result);
 }
 // AniList IDs are never sent to a TMDB player or title endpoint.
 const extra=type==='anime'&&op==='details'?Promise.reject(Error('AniList identifier')):(async()=>{const attempts=[backup(op,p),movy(op,p),...(['home','browse','search'].includes(op)?[shuttle(op,p)]:[])];const results=await Promise.all(attempts.map(task=>bounded(task,1200)));const available=results.filter(Boolean);if(!available.length)return Promise.any(attempts);if(['home','browse'].includes(op))return mergeMovieShelves(available);if(op==='search'){const map=new Map();for(const data of available)for(const item of data.results||[])map.set(item.type+':'+item.id,item);return {results:[...map.values()]}}return available[0]})();
 const [base,add]=await Promise.all([bounded(original,1800),bounded(extra,1800)]);
 let data;if(p.get('source')==='achcroma'&&add)data=add;else if(op==='search'&&base&&add){const map=new Map();for(const item of [...add.results,...base.results])map.set((item.type||'movie')+':'+item.id,item);data={...base,results:[...map.values()]}}
 else if(['home','browse','anime'].includes(op)&&base&&add)data=mergeMovieShelves([base,add]);else data=base||add;
 if(!data)data=await bounded(Promise.any([original,extra]),6500);
 if(!data&&op==='search')data=await animeSearch;
 if(!data)return reply(502,{error:'The movie catalogs could not connect. Please retry shortly.'});
 if(op==='details'&&type==='anime'){const mapped=await bounded(resolveAnimeBackup(data,backup),2500);if(mapped)data={...data,playbackBackup:mapped}}
 if(op==='details'&&type==='tv'){const match=verifiedAnimeMatch(data,await snapshot);if(match)data={...data,animeAlternative:match};}
 if(op==='search'){const saved=(await snapshot).filter(v=>v.title?.toLowerCase().includes(q.toLowerCase()));const live=await animeSearch;const anime={results:[...saved,...(live?.results||[])]};if(anime?.results?.length){const merged=new Map();for(const item of [...(data.results||[]),...anime.results])merged.set((item.type||'movie')+':'+item.id,item);data={...data,results:[...merged.values()]}}}
 if(op==='search')data={...data,results:data.results.map(v=>verifiedAnimeMatch(v,data.results)||v).filter((v,i,a)=>a.findIndex(x=>x.type===v.type&&String(x.id)===String(v.id))===i)};
 cache.set(key,{data,until:now()+(op==='search'?30000:120000)});if(cache.size>100)cache.delete(cache.keys().next().value);return reply(200,data);
 };
}

export function verifiedAnimeMatch(item,candidates){if(item?.type!=='tv'||!(item.genres||[]).some(g=>(typeof g==='string'?g:g.name)==='Animation'))return null;const normalize=v=>String(v||'').normalize('NFKC').toLowerCase().replace(/[^a-z0-9]/g,'');if(!normalize(item.title)||!Number(item.year))return null;const matches=candidates.filter(v=>v.type==='anime'&&v.animePlayers?.length&&normalize(v.title)===normalize(item.title)&&Number(v.year)===Number(item.year));const ids=new Set(matches.map(v=>String(v.id)));return ids.size===1?matches[0]:null}
