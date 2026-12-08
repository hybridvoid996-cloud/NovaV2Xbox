import {rememberAnimeRoute} from './movie-anime-resolution.mjs?v=20261208-artwork2';
import {normalizeAnimeFeed,providerAnimeItem,normalizeAnimeDetails} from './movie-anime-catalog.mjs';
import {hianimeIdentity,hianimeEpisodeInfo} from './movie-hianime-identity.mjs';

export function mergeAnimePlayers(id,...lists){return [...new Map(lists.flatMap(list=>Array.isArray(list)?list:[]).filter(p=>String(p.id)===String(id)&&((p.provider==='anipm'&&/^\/(?:anime|ani)\/[a-z0-9][a-z0-9-]{1,160}$/i.test(p.path))||(p.provider==='hianime'&&/^\/watch-[a-z0-9-]+-episode-\{episode\}-[a-z0-9]+$/i.test(p.path)))).map(p=>[p.provider,p])).values()]}
export async function refreshHiAnime(transport,item){
 const read=async path=>{const raw=await transport.request(new URL('https://hianime.ms'+path),'GET',null,[['Accept','text/html']],AbortSignal.timeout(5000));const response=new Response(raw.body,{status:raw.status,headers:raw.headers});if(!response.ok)throw Error('HiAnime unavailable');const text=await response.text();if(text.length>3000000)throw Error('Invalid HiAnime page');return text};
 const html=await read('/search?q='+encodeURIComponent(String(item.title||'').slice(0,200)));
 const paths=[...new Set([...html.matchAll(/href="(?:https:\/\/hianime\.ms)?(\/details\/[a-z0-9-]+)"/gi)].map(m=>m[1]))].slice(0,4);
 const identities=await Promise.all(paths.map(async path=>{try{return hianimeIdentity(await read(path),item.id)}catch{return null}}));const identity=identities.find(Boolean);if(!identity)return null;
 try{return {...identity,episodeItems:hianimeEpisodeInfo(await read(identity.path.replace('{episode}','1')),identity)}}catch{return identity}
}

export async function loadAnimeDetailsWithRefresh(request,url,item,connect){
 let saved,error;
 try{const response=await request(url);const data=await response.json();if(!response.ok)throw Error(data.error||'Anime details unavailable');saved=data;if(!data.cached&&data.source==='ani.pm'&&data.animePlayers?.some(p=>p.provider==='hianime')){rememberAnimeRoute(data);return data}}catch(e){error=e}
 try{
  if(!/^\d{1,8}$/.test(String(item.id)))throw Error('Invalid anime ID');
  const controller=await connect(),transport=controller.transport;await transport.init();
  let result=saved;
  if(!saved||saved.cached||saved.source!=='ani.pm'||!saved.animePlayers?.length){
   const raw=await transport.request(new URL('https://anipm.pk/api/anime/ani/'+item.id),'GET',null,[['Accept','application/json']],AbortSignal.timeout(15000));
   const response=new Response(raw.body,{status:raw.status,headers:raw.headers});
   if(!response.ok)throw Error('Anime episode details could not connect.');
   const text=await response.text();if(text.length>4000000)throw Error('Invalid anime response');
   const fresh=normalizeAnimeDetails(JSON.parse(text),item.id);
   result={...saved,...fresh,animePlayers:mergeAnimePlayers(item.id,saved?.animePlayers,item.animePlayers,fresh.animePlayers),source:'ani.pm',cached:false,fetchedAt:Date.now()};
  }
  rememberAnimeRoute(result);
  if(!result.animePlayers?.some(p=>p.provider==='hianime')){
   const hi=await refreshHiAnime(transport,{...item,...result}).catch(()=>null);
   if(hi)result={...result,animePlayers:mergeAnimePlayers(item.id,result.animePlayers,[hi])};
  }
  return result;
 }catch(e){if(saved?.animePlayers?.length)return saved;throw error||e}
}

export async function refreshAnimeThroughProxy(transport){
 await transport.init();
 const read=async path=>{
  const raw=await transport.request(new URL('https://anipm.pk'+path),'GET',null,[['Accept','application/json']],AbortSignal.timeout(12000));
  const response=new Response(raw.body,{status:raw.status,headers:raw.headers});
  if(!response.ok)throw Error('Anime provider is temporarily unavailable.');
  const text=await response.text();if(text.length>4000000)throw Error('Invalid anime feed.');return JSON.parse(text);
 };
 const [feed,updates]=await Promise.allSettled([read('/api/anime/home-feed?content=3'),read('/api/anime/new-episodes')]);
 let data;if(feed.status==='fulfilled')try{data=normalizeAnimeFeed(feed.value)}catch{}
 const recent=updates.status==='fulfilled'?(updates.value.items||[]).map(providerAnimeItem).filter(Boolean):[];
 if(!data&&!recent.length)throw Error('Anime provider is temporarily unavailable.');
 data||={rails:{},source:'anipm.pk'};
 if(recent.length)data.rails.recently_updated_anime={results:recent};
 return {...data,cached:false,fetchedAt:Date.now()};
}

export async function loadAnimeWithProxy(request,fresh=false,connect){
 let saved,error;
 try{const response=await request('/api/movies?op=anime'+(fresh?'&fresh=1':''),{cache:'no-store'});const data=await response.json();if(!response.ok)throw Error(data.error||'Anime refresh failed.');saved=data;if(!data.cached)return data}catch(e){error=e}
 try{const controller=await connect();return await refreshAnimeThroughProxy(controller.transport)}catch(e){if(saved)return saved;throw error||e}
}
