import {hianimeIdentity,hianimeEpisodeInfo} from '../Public/src/movie-hianime-identity.mjs';
export {hianimeIdentity,hianimeEpisodeInfo} from '../Public/src/movie-hianime-identity.mjs';
import {animeArtwork,providerAnimeItem,normalizeAnimeFeed} from '../Public/src/movie-anime-catalog.mjs';
export {animeArtwork,isAdultAnimeRow,providerAnimeItem,normalizeAnimeFeed} from '../Public/src/movie-anime-catalog.mjs';
const ANI='https://anipm.pk',HI='https://hianime.ms';
const idOK=value=>/^\d{1,8}$/.test(String(value))&&Number(value)>0;
const text=value=>String(value||'').replace(/<[^>]*>/g,'').trim();
const art=value=>{try{return animeArtwork(new URL(value,ANI).href).href}catch{return ''}};
export function createAnimeProviders(request=fetch,now=Date.now){
 const cache=new Map();
 const read=async(url,json=true)=>{const r=await request(url,{headers:{Accept:json?'application/json':'text/html'},signal:AbortSignal.timeout(3500),redirect:'error'});if(!r.ok)throw Error('Anime provider unavailable');return json?r.json():r.text()};
 const memo=(key,fn,{fresh=false,ttl=60000}={})=>{if(fresh)cache.delete(key);let value=cache.get(key);if(!value||value.until<now()){const promise=Promise.resolve().then(fn).catch(e=>{cache.delete(key);throw e});value={promise,until:now()+ttl};cache.set(key,value);if(cache.size>100)cache.delete(cache.keys().next().value)}return value.promise};
 async function hianime(id,title){return memo('hi:'+id,async()=>{const html=await read(HI+'/search?q='+encodeURIComponent(title),false);const paths=[...new Set([...html.matchAll(/href="(?:https:\/\/hianime\.ms)?(\/details\/[a-z0-9-]+)"/gi)].map(m=>m[1]))].slice(0,4);if(!paths.length)return null;const rows=await Promise.all(paths.map(async path=>{try{return hianimeIdentity(await read(HI+path,false),id)}catch{return null}}));const found=rows.find(Boolean);if(!found)return null;try{return {...found,episodeItems:hianimeEpisodeInfo(await read(HI+found.path.replace('{episode}','1'),false),found)}}catch{return found}})}
 return {
  catalog:(options={})=>memo('catalog',async()=>{const [feed,updates]=await Promise.allSettled([read(ANI+'/api/anime/home-feed?content=3'),read(ANI+'/api/anime/new-episodes')]);let data;if(feed.status==='fulfilled')try{data=normalizeAnimeFeed(feed.value)}catch{}const recent=updates.status==='fulfilled'?(updates.value.items||[]).map(providerAnimeItem).filter(Boolean):[];if(!data&&!recent.length)throw Error('Anime updates could not connect');data||={rails:{},source:'ani.pm'};if(recent.length)data.rails.recently_updated_anime={results:recent};return {...data,fetchedAt:now(),cached:false}},options),
  search:q=>memo('search:'+q,async()=>({results:((await read(ANI+'/api/anime/search?q='+encodeURIComponent(q))).items||[]).map(providerAnimeItem).filter(Boolean)})),
  details:(id,options={})=>memo('detail:'+id,async()=>{if(!idOK(id))throw Error('Invalid anime ID');const m=await read(ANI+'/api/anime/ani/'+id);if(String(m.anilistId)!==String(id))throw Error('Anime provider returned a different title');const row=providerAnimeItem(m);if(!row)throw Error('Anime title unavailable');const canonical=/^[a-z0-9][a-z0-9-]{1,160}$/i.test(String(m.settlarCanonicalRouteId||''));const route=String(canonical?m.settlarCanonicalRouteId:m.routeId||'');const players=/^[a-z0-9][a-z0-9-]{1,160}$/i.test(route)?[{provider:'anipm',id:String(id),path:(canonical?'/anime/':'/ani/')+route}]:[];
   let timer;const hi=await Promise.race([hianime(id,row.title).catch(()=>null),new Promise(resolve=>{timer=setTimeout(()=>resolve(null),1400)})]).finally(()=>clearTimeout(timer));if(hi)players.push({provider:hi.provider,id:hi.id,path:hi.path,episodeCount:hi.episodeCount});
   const episodeItems=(m.episodes?.length?m.episodes:hi?.episodeItems||[]).filter(e=>Number.isInteger(e.number)&&e.number>0).map(e=>({number:e.number,name:text(e.title||e.name)||'Episode '+e.number,still:art(e.thumbnail),overview:text(e.description),sub:typeof e.sub==='boolean'?e.sub:hi?.episodeItems?.find(v=>v.number===e.number)?.sub??null,dub:typeof e.dub==='boolean'?e.dub:hi?.episodeItems?.find(v=>v.number===e.number)?.dub??null,runtime:Number(e.runtime)||Math.round(Number(e.runtimeSeconds||0)/60)||undefined,rating:Number(e.rating)||undefined,airDate:String(e.aired||'')}));
   const count=Math.max(row.episodes,...episodeItems.map(e=>e.number),Number(hi?.episodeCount)||0);return {...row,episodes:count,episodeItems,seasons:count?[{id:String(id),number:1,name:'Season 1',episodeCount:count}]:[],animePlayers:players,source:'ani.pm',fetchedAt:now(),cached:false};
  },options)
 };
}
